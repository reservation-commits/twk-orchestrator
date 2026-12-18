'use strict';
/**
 * 4.20.1 (18/12/2026) — POST /api/relatos autentica por Bearer INGEST_TOKEN e NÃO pela chave `x-center-key`.
 *
 * Regressão: de 11/12 a 18/12 a rota ficava atrás da porta dos /api/* e devolvia 401 a todo relato empurrado pela Central
 * Wanted (Olheiro, Estúdio), fosse qual fosse o token. Este teste sobe o server.js de verdade, num processo à parte, com
 * estado em pasta temporária, e confere os três caminhos: sem Bearer → 401; Bearer certo e corpo fora do contrato → 400;
 * Bearer certo e relato válido → 200 com arquivo em STATE_DIR/relatos/<dia>/.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

const SERVER = path.join(__dirname, '..', '..', 'server.js');

function portaLivre() {
  return new Promise((resolve, reject) => {
    const s = net.createServer(); s.unref();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

async function esperarHealth(base, ms = 15000) {
  const fim = Date.now() + ms;
  let ultimo = null;
  while (Date.now() < fim) {
    try { const r = await fetch(base + '/health'); if (r.ok) return await r.json(); ultimo = r.status; } catch (e) { ultimo = e.message; }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`server.js não respondeu /health em ${ms} ms (${ultimo})`);
}

test('POST /api/relatos: Bearer INGEST_TOKEN passa antes da porta x-center-key; sem Bearer 401; contrato errado 400; relato válido 200 e gravado', async (t) => {
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-relato-push-'));
  const port = await portaLivre();
  const env = { ...process.env, PORT: String(port), STATE_DIR: stateDir, CENTER_TOKEN: 'chave-central', INGEST_TOKEN: 'token-ingest', NODE_ENV: 'test', MAESTRO_ANALYST: 'off', ROTINAS_HOSPEDADAS: 'off' };
  const proc = spawn(process.execPath, [SERVER], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let saida = '';
  proc.stdout.on('data', (c) => { saida += c; }); proc.stderr.on('data', (c) => { saida += c; });
  t.after(() => { try { proc.kill(); } catch {} try { fs.rmSync(stateDir, { recursive: true, force: true }); } catch {} });
  const base = `http://127.0.0.1:${port}`;
  try { await esperarHealth(base); } catch (e) { throw new Error(`${e.message}\n--- saída do servidor ---\n${saida.slice(-2000)}`); }

  // 1. sem Bearer (e sem x-center-key): 401 — e a mensagem é a do Bearer, não a da porta
  const r1 = await fetch(base + '/api/relatos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(r1.status, 401);

  // 2. Bearer certo, corpo fora do contrato: 400 — prova que a rota foi alcançada SEM x-center-key
  const r2 = await fetch(base + '/api/relatos', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer token-ingest' }, body: '{}' });
  assert.equal(r2.status, 400);
  assert.match((await r2.json()).error, /contrato/);

  // 3. Bearer errado: 401 mesmo com a chave da central
  const r3 = await fetch(base + '/api/relatos', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer errado', 'x-center-key': 'chave-central' }, body: '{}' });
  assert.equal(r3.status, 401);

  // 4. relato válido (contrato mínimo): 200, arquivo em relatos/<dia>/ com origem push
  const relato = { agente: 'olheiro-instagram', ts: new Date().toISOString(), achados: [], cobertura: { periodo: 'dia' } };
  const r4 = await fetch(base + '/api/relatos', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer token-ingest' }, body: JSON.stringify(relato) });
  assert.equal(r4.status, 200);
  const j4 = await r4.json();
  assert.equal(j4.ok, true); assert.match(j4.arquivo, /^olheiro-instagram-push-\d{4}\.json$/);
  const dia = new Date().toISOString().slice(0, 10);
  const gravado = JSON.parse(fs.readFileSync(path.join(stateDir, 'relatos', dia, j4.arquivo), 'utf8'));
  assert.equal(gravado.origem, 'push'); assert.equal(gravado.agente, 'olheiro-instagram');

  // 5. o GET continua atrás da porta: sem chave 401, com chave lista o relato recebido
  assert.equal((await fetch(base + `/api/relatos?date=${dia}`)).status, 401);
  const lista = await (await fetch(base + `/api/relatos?date=${dia}`, { headers: { 'x-center-key': 'chave-central' } })).json();
  assert.equal(lista.relatos.length, 1);
});
