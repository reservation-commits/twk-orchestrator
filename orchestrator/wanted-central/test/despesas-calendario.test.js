'use strict';
/** Central Wanted 1.3.0: « terminé » com caixa, despesas (recibo por foto) e o calendário iCal assinável. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-caixa-'));
const { criar } = require('../chauffeur.js');
const despesasMod = require('../../agents/wanted-chauffeur/despesas.js');
const calendario = require('../../agents/wanted-chauffeur/calendario.js');
let relogio = Date.parse('2026-12-16T15:00:00Z');
const env = { CHAUFFEUR_ORIGINS: 'https://theworldkeys.com', WANTED_SECRET: 'segredo-de-teste', WANTED_URL: 'https://wanted.test' };
const ch = criar({ stateDir: raiz, env, agora: () => relogio, fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }), log: () => {} });
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (ch.tratarPublico(req, res, u, json)) return;
  if (u.pathname.startsWith('/api/')) {
    if (req.headers['x-center-key'] !== 'chave') return json(res, 401, { error: 'nao autorizado' });
    if (ch.tratar(req, res, u, json)) return;
  }
  json(res, 404, {});
});
let base = '';
test.before(async () => { await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); base = `http://127.0.0.1:${server.address().port}`; await ch.armazem(); });
test.after(() => server.close());
const k = { 'x-center-key': 'chave', 'content-type': 'application/json' };
const post = async (r, corpo) => { const x = await fetch(base + r, { method: 'POST', headers: k, body: JSON.stringify(corpo) }); return { status: x.status, j: await x.json() }; };
const get = async (r) => { const x = await fetch(base + r, { headers: k }); return { status: x.status, j: await x.json() }; };

test('validação pura: despesa e pagamento só em centavos inteiros, categoria e forma fechadas, sem telefone na descrição', () => {
  assert.equal(despesasMod.validarDespesa({ data: '2026-12-16', categoria: 'supercharge', valor_cent: 23.5 }).erro, 'valor_cent inteiro em centavos (1 a 1.000.000)');
  assert.equal(despesasMod.validarDespesa({ data: '2026-12-16', categoria: 'essence', valor_cent: 2350 }).erro, `categoria: ${despesasMod.CATEGORIAS.join(', ')}`);
  assert.match(despesasMod.validarDespesa({ data: '2026-12-16', categoria: 'peage', valor_cent: 1200, descricao: 'appeler 06 12 34 56 78' }).erro, /telefone/);
  assert.deepEqual(despesasMod.validarDespesa({ data: '2026-12-16', categoria: 'peage', valor_cent: 1200, codigo: 'wtd-r-7k2q', por: 'julien' }).despesa, { data: '2026-12-16', categoria: 'peage', valor_cent: 1200, descricao: null, codigo: 'WTD-R-7K2Q', por: 'julien', origem: 'texto', chave: null });
  assert.equal(despesasMod.validarPagamento({ valor_cent: 25000, forma: 'cheque' }).erro, `pagamento.forma: ${despesasMod.FORMAS.join(', ')}`);
  assert.deepEqual(despesasMod.validarPagamento({ valor_cent: 25000, forma: 'carte' }).pagamento, { valor_cent: 25000, forma: 'carte' });
});

test('« terminé »: status feito grava o recebido; pagamento com outro status é recusado antes do evento; o resumo soma caixa, despesas e margem', async () => {
  const r0 = await post('/api/chauffeur/reserva/equipe', { produto: 'night', data: '2026-12-16', hora: '9:00 PM', nome: 'Mme Lefèvre', pessoas: 4, partida: 'Grand Balcon', por: 'julien', status: 'confirmado', chave_idempotencia: 'teste:1' });
  assert.equal(r0.status, 201); const codigo = r0.j.codigo;
  const ruim = await post('/api/chauffeur/lead/resultado', { codigo, resultado: 'confirmado', por: 'julien', pagamento: { valor_cent: 250.5, forma: 'carte' } });
  assert.equal(ruim.status, 400); assert.equal(ruim.j.error, 'pagamento só com status feito');
  const ruim2 = await post('/api/chauffeur/lead/resultado', { codigo, resultado: 'feito', por: 'julien', pagamento: { valor_cent: 250.5, forma: 'carte' } });
  assert.equal(ruim2.status, 400); assert.match(ruim2.j.error, /centavos/);
  assert.equal((await get(`/api/chauffeur/reserva/${codigo}`)).j.status, 'confirmado', 'nada mudou com o pagamento inválido');
  const ok = await post('/api/chauffeur/lead/resultado', { codigo, resultado: 'feito', por: 'julien', pagamento: { valor_cent: 25000, forma: 'carte' } });
  assert.equal(ok.status, 200, JSON.stringify(ok.j)); assert.equal(ok.j.pagamento.forma_nome, 'carte'); assert.equal(ok.j.pagamento.valor_cent, 25000);
  assert.equal((await get(`/api/chauffeur/pagamento?codigo=${codigo}`)).j.pagamento.valor_cent, 25000);
  // despesa do dia, com idempotência pela chave (a Aria pode repetir a chamada)
  const d1 = await post('/api/chauffeur/despesas', { data: '2026-12-16', categoria: 'supercharge', valor_cent: 2350, descricao: 'Tesla Supercharger Toulouse Blagnac', codigo, por: 'julien', origem: 'foto', chave_idempotencia: 'aria:chat:abc' });
  assert.equal(d1.status, 201); assert.match(d1.j.despesa.id, /^DEP-/); assert.equal(d1.j.despesa.origem, 'foto');
  const d2 = await post('/api/chauffeur/despesas', { data: '2026-12-16', categoria: 'supercharge', valor_cent: 2350, por: 'julien', chave_idempotencia: 'aria:chat:abc' });
  assert.equal(d2.status, 200); assert.equal(d2.j.repetida, true); assert.equal(d2.j.despesa.id, d1.j.despesa.id);
  const d3 = await post('/api/chauffeur/despesas', { data: '2026-12-16', categoria: 'peage', valor_cent: 1200, por: 'julien' });
  assert.equal(d3.status, 201);
  const lista = await get('/api/chauffeur/despesas?de=2026-12-01&ate=2026-12-31');
  assert.equal(lista.j.total, 2); assert.equal(lista.j.despesas_cent, 3550); assert.deepEqual(lista.j.por_categoria, { supercharge: 2350, peage: 1200 });
  const res = await get('/api/chauffeur/resumo?de=2026-12-01&ate=2026-12-31');
  assert.equal(res.j.recebido_cent, 25000); assert.deepEqual(res.j.recebido_por_forma, { carte: 25000 });
  assert.equal(res.j.despesas_cent, 3550); assert.equal(res.j.margem_cent, 21450);
  // apagar deixa lápide: some da lista, o arquivo não é reescrito
  const del = await fetch(`${base}/api/chauffeur/despesas/${d3.j.despesa.id}?por=julien`, { method: 'DELETE', headers: k });
  assert.equal(del.status, 200);
  assert.equal((await get('/api/chauffeur/despesas')).j.total, 1);
  assert.equal(fs.readFileSync(path.join(raiz, 'agents', 'wanted-chauffeur', 'despesas.jsonl'), 'utf8').split('\n').filter(Boolean).length, 3, 'duas despesas + uma lápide');
  assert.equal((await fetch(`${base}/api/chauffeur/despesas/DEP-naoexiste?por=x`, { method: 'DELETE', headers: k })).status, 404);
});

test('calendário: link por pessoa com token HMAC; .ics público só com o token certo; corridas confirmadas e feitas com alarme, bloqueio de dia inteiro', async () => {
  const l = await get('/api/chauffeur/calendario/link?usuario=julien');
  assert.equal(l.status, 200); assert.match(l.j.link, /^https:\/\/wanted\.test\/calendario\/julien\.ics\?t=[A-Za-z0-9_-]{20}$/);
  assert.ok(!l.j.link.includes('segredo'), 'o segredo nunca aparece');
  assert.equal((await get('/api/chauffeur/calendario/link?usuario=Jul%20ien')).status, 400);
  // sem token / token errado → 404 (não revela que existe)
  assert.equal((await fetch(`${base}/calendario/julien.ics`)).status, 404);
  assert.equal((await fetch(`${base}/calendario/julien.ics?t=AAAAAAAAAAAAAAAAAAAA`)).status, 404);
  // o token do Márlon não abre o do Julien
  const tm = calendario.token('marlon', env);
  assert.equal((await fetch(`${base}/calendario/julien.ics?t=${tm}`)).status, 404);
  // uma corrida confirmada amanhã + um bloqueio
  const r = await post('/api/chauffeur/reserva/equipe', { produto: 'transfer', data: '2026-12-17', hora: '7:30 AM', nome: 'M. Dupont', partida: 'Hôtel La Cour des Consuls', destino: 'Aéroport Toulouse-Blagnac', por: 'julien', status: 'confirmado', chave_idempotencia: 'teste:2' });
  assert.equal(r.status, 201);
  assert.equal((await post('/api/chauffeur/bloqueios', { data: '2026-12-20', ate_data: '2026-12-21', motivo: 'Famille', por: 'julien' })).status, 201);
  const x = await fetch(l.j.link.replace('https://wanted.test', base));
  assert.equal(x.status, 200); assert.match(x.headers.get('content-type'), /text\/calendar/);
  const ics = await x.text();
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/); assert.match(ics, /X-WR-CALNAME:Wanted Chauffeur/); assert.match(ics, /TZID:Europe\/Paris/);
  assert.match(ics, /SUMMARY:Transfer · M\. Dupont/); assert.match(ics, /DTSTART;TZID=Europe\/Paris:20261217T073000/); assert.match(ics, /DTEND;TZID=Europe\/Paris:20261217T090000/, 'transfer = 90 min (DURACOES_PADRAO)');
  assert.match(ics, /LOCATION:Hôtel La Cour des Consuls/); assert.match(ics, /TRIGGER:-PT45M/);
  assert.match(ics, /SUMMARY:✓ Night Ride · Mme Lefèvre · 4 pers\./, 'a corrida feita de hoje aparece marcada');
  assert.match(ics, /SUMMARY:Indisponible · Famille/); assert.match(ics, /DTSTART;VALUE=DATE:20261220/); assert.match(ics, /DTEND;VALUE=DATE:20261222/);
  assert.ok(!/\d{2} \d{2} \d{2} \d{2}/.test(ics), 'nenhum telefone no calendário');
  // toda linha com no máximo 75 octetos (RFC 5545)
  for (const linha of ics.split('\r\n')) assert.ok(Buffer.byteLength(linha, 'utf8') <= 75, `linha longa: ${linha.slice(0, 40)}`);
  assert.equal(ch.saude().calendario, 'on');
});
