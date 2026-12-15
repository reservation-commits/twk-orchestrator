'use strict';
/** Central · Instagram: rotas de leitura com chave, anotação validada, diário refeito na hora. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-ig-'));
const dirIg = path.join(raiz, 'agents', 'olheiro-instagram');
const AGENTS = path.join(__dirname, '..', '..', 'agents');
const { criar } = require('../instagram.js');
const cerebro = require(path.join(AGENTS, 'olheiro-instagram', 'cerebro.js'));

const estado = { atualizado_em: '2026-11-14T08:00:00Z', conta: { username: 'wantedchauffeur', seguidores: 1240 }, posts: { 17900000001: { id: '17900000001', tipo: 'REELS', media_type: 'VIDEO', permalink: 'https://www.instagram.com/reel/X/', timestamp: '2026-11-13T19:00:00Z', legenda: 'Minuit à Monaco. Le Vice au volant.', metricas: { views: 4200, reach: 3000 }, historico: [] } }, comentarios: [{ id: 'c1', media_id: '17900000001', texto: 'Combien pour samedi ?', ts: '2026-11-14T02:00:00Z', respondido: false, classe: 'reserva' }, { id: 'c2', media_id: '17900000001', texto: 'Top', ts: '2026-11-14T03:00:00Z', respondido: false, classe: 'elogio' }], conta_historico: [] };
fs.mkdirSync(dirIg, { recursive: true });
fs.writeFileSync(path.join(dirIg, 'estado.json'), JSON.stringify(estado));
fs.writeFileSync(path.join(dirIg, 'resumo.json'), JSON.stringify(cerebro.resumo(estado, { agora: Date.parse('2026-11-14T08:00:00Z') })));
fs.writeFileSync(path.join(dirIg, 'journal.jsonl'), cerebro.diario(estado).map((l) => JSON.stringify(l)).join('\n') + '\n');

const ig = criar({ stateDir: raiz, agentsDir: AGENTS });
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
const server = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); if (!ig.tratar(req, res, u, json)) json(res, 404, {}); });
let base = '';
test.before(async () => { await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => server.close());
const get = async (r) => { const x = await fetch(base + r); return { status: x.status, j: await x.json() }; };
const post = async (r, corpo) => { const x = await fetch(base + r, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); return { status: x.status, j: await x.json() }; };

test('resumo sem a fila inteira; comentários filtráveis por classe', async () => {
  const r = await get('/api/instagram');
  assert.equal(r.status, 200); assert.equal(r.j.conta.username, 'wantedchauffeur'); assert.equal(r.j.fila_comentarios, undefined); assert.equal(r.j.comentarios_na_fila, 2);
  const c = await get('/api/instagram/comentarios?classe=reserva');
  assert.deepEqual(c.j.comentarios.map((x) => x.id), ['c1']);
});

test('anotação: valida pilar e personagem, e o diário muda na hora', async () => {
  assert.equal((await post('/api/instagram/anotar', { id: 'IG-17900000001', pilier: 'praia' })).status, 400);
  assert.equal((await post('/api/instagram/anotar', { id: 'IG-123456789', pilier: 'nuit' })).status, 404);
  assert.equal((await post('/api/instagram/anotar', { id: '../../etc', pilier: 'nuit' })).status, 400);
  const ok = await post('/api/instagram/anotar', { id: 'IG-17900000001', pilier: 'nuit', ecran: 'MONACO · minuit' });
  assert.equal(ok.status, 200);
  const d = await get('/api/instagram/diario');
  const l = d.j.posts.find((x) => x.id === 'IG-17900000001');
  assert.equal(l.pilier, 'nuit'); assert.equal(l.ecran, 'MONACO · minuit');
  assert.equal(l.ville, 'Monaco', 'cidade inferida da legenda'); assert.equal(l.personnage, 'Le Vice', 'personagem inferido da legenda');
});

test('« Ler agora » (15/12, assíncrono): sem chave recusa; com chave responde 202 na hora e a leitura corre em segundo plano; ocupado = 202 já rodando; dentro de 2 min = 200 com a última', async () => {
  assert.equal((await post('/api/instagram/ler', {})).status, 409, 'esta instância nasceu sem lerAgora: recusa com explicação');
  const chamadas = [];
  const antes = process.env.IG_ACCESS_TOKEN; process.env.IG_ACCESS_TOKEN = 'teste';
  // simula rotinas.lerInstagramAgora: síncrono, nunca espera a Meta
  let rodando = false; let ultima = null;
  const lerAgora = () => {
    chamadas.push(1);
    if (rodando) return { ocupado: true, id: 'L-1', inicio: '2026-12-15T00:00:00.000Z' };
    if (ultima && ultima.exit === 0 && Date.now() - Date.parse(ultima.em) < 120_000) return { ...ultima, recente: true };
    rodando = true; setTimeout(() => { rodando = false; ultima = { em: new Date().toISOString(), exit: 0, ms: 1500, id: 'L-1' }; }, 1500); // a leitura simulada leva 1,5 s: a resposta tem de chegar bem antes
    return { iniciada: true, id: 'L-1', inicio: '2026-12-15T00:00:00.000Z' };
  };
  const estadoLeitura = () => ({ ligado: true, a_cada_min: 60, rodando, id: rodando ? 'L-1' : null, inicio: rodando ? '2026-12-15T00:00:00.000Z' : null, ultima: ultima ? { ...ultima, situacao: 'concluida', motivo: null } : null, proxima_automatica_em: '2026-12-15T01:00:00.000Z' });
  const comLeitura = criar({ stateDir: raiz, agentsDir: AGENTS, lerAgora, estadoLeitura });
  const s3 = http.createServer((req, res) => { comLeitura.tratar(req, res, new URL(req.url, 'http://x'), json); });
  await new Promise((ok) => s3.listen(0, '127.0.0.1', ok));
  const base3 = `http://127.0.0.1:${s3.address().port}`;
  try {
  const t0 = Date.now();
  const r1 = await fetch(`${base3}/api/instagram/ler`, { method: 'POST' }); const j1 = await r1.json();
  assert.equal(r1.status, 202, 'responde na hora, sem esperar a leitura'); assert.equal(j1.iniciada, true); assert.equal(j1.id, 'L-1'); assert.ok(Date.now() - t0 < 1000, 'não esperou a leitura terminar (1,5 s)');
  assert.equal(j1.estado.rodando, true);
  const r2 = await fetch(`${base3}/api/instagram/ler`, { method: 'POST' }); const j2 = await r2.json();
  assert.equal(r2.status, 202); assert.equal(j2.ja_rodando, true, 'segundo clique durante a leitura: não é erro, é "já rodando"');
  const e1 = await (await fetch(`${base3}/api/instagram/leitura`)).json();
  assert.equal(e1.rodando, true); assert.equal(e1.tem_resumo, true); assert.equal(e1.proxima_automatica_em, '2026-12-15T01:00:00.000Z');
  await new Promise((ok) => setTimeout(ok, 1700));
  const e2 = await (await fetch(`${base3}/api/instagram/leitura`)).json();
  assert.equal(e2.rodando, false); assert.equal(e2.ultima.situacao, 'concluida'); assert.equal(e2.ultima.exit, 0);
  const r3 = await fetch(`${base3}/api/instagram/ler`, { method: 'POST' }); const j3 = await r3.json();
  assert.equal(r3.status, 200); assert.equal(j3.recente, true); assert.equal(j3.resumo.conta.username, 'wantedchauffeur'); assert.equal(j3.resumo.fila_comentarios, undefined);
  assert.equal(chamadas.length, 3);
  } finally { s3.close(); }
  if (antes === undefined) delete process.env.IG_ACCESS_TOKEN; else process.env.IG_ACCESS_TOKEN = antes;
});

test('estado da leitura sem Olheiro ligado: explica, nunca vazio', async () => {
  const r = await get('/api/instagram/leitura');
  assert.equal(r.status, 200); assert.equal(r.j.rodando, false); assert.equal(r.j.tem_resumo, true); assert.equal(r.j.ultima, null);
});

test('rotinas.lerInstagramAgora sem chave devolve erro na hora; o estado diz que o Olheiro está desligado', async () => {
  const st = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-leitura-'));
  const antes = { st: process.env.STATE_DIR, tok: process.env.IG_ACCESS_TOKEN };
  process.env.STATE_DIR = st; delete process.env.IG_ACCESS_TOKEN;
  delete require.cache[require.resolve('../rotinas.js')];
  const rot = require('../rotinas.js');
  assert.deepEqual(rot.lerInstagramAgora(), { erro: 'sem_chave' });
  const e = rot.estadoLeituraInstagram();
  assert.equal(e.ligado, false); assert.equal(e.rodando, false); assert.equal(e.ultima, null); assert.equal(e.proxima_automatica_em, null);
  if (antes.st === undefined) delete process.env.STATE_DIR; else process.env.STATE_DIR = antes.st;
  if (antes.tok !== undefined) process.env.IG_ACCESS_TOKEN = antes.tok;
  delete require.cache[require.resolve('../rotinas.js')];
});

test('sem leitura ainda: 404 com explicação, nunca vazio silencioso', async () => {
  const vazio = criar({ stateDir: fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-ig-vazio-')), agentsDir: AGENTS });
  const s2 = http.createServer((req, res) => { vazio.tratar(req, res, new URL(req.url, 'http://x'), json); });
  await new Promise((ok) => s2.listen(0, '127.0.0.1', ok));
  const r = await fetch(`http://127.0.0.1:${s2.address().port}/api/instagram`);
  assert.equal(r.status, 404); assert.match((await r.json()).erro, /ainda não leu/);
  s2.close();
});

test('vigia de comentários na Central: roda o Olheiro com --comentarios e grava o resultado', async () => {
  const st = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-vigia-'));
  const antes = { st: process.env.STATE_DIR, tok: process.env.IG_ACCESS_TOKEN };
  process.env.STATE_DIR = st; delete process.env.IG_ACCESS_TOKEN;
  delete require.cache[require.resolve('../rotinas.js')];
  const rot = require('../rotinas.js');
  const e = await rot.vigiarInstagram();
  assert.equal(e.exit, 0, 'sem chave a vigia sai 0 (nada a fazer), sem derrubar nada');
  assert.match(e.ultima_linha, /sem chave do Instagram/);
  assert.ok(fs.existsSync(path.join(st, 'olheiro-vigia.json')));
  if (antes.st === undefined) delete process.env.STATE_DIR; else process.env.STATE_DIR = antes.st;
  if (antes.tok !== undefined) process.env.IG_ACCESS_TOKEN = antes.tok;
  delete require.cache[require.resolve('../rotinas.js')];
});
