'use strict';
/** Central 4.19 · a assistente do Julien: registro pela equipe, alteração com agenda, resumo, busca por nome e dia. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-assistente-'));
const { criar } = require('../../chauffeur.js');
let relogio = Date.parse('2026-12-09T10:00:00Z'); // 11:00 AM Paris, quarta
const metaEnvios = [];
const fetchImpl = async (url, init) => {
  if (String(url).includes('graph.facebook.com')) { metaEnvios.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.x' }] }) }; }
  return { ok: true, status: 200, json: async () => ({ ok: true, desfecho: 'alerta_equipe_enviado' }) };
};
const ch = criar({ stateDir: raiz, env: { CHAUFFEUR_ORIGINS: 'https://theworldkeys.com', ARIA_TEAM_ALERT_SECRET: 'seg', AGENT_ARIA_URL: 'https://aria.test', WC_WA_TOKEN: 't', WC_WA_PHONE_NUMBER_ID: '1', WC_TEMPLATE_CONFIRMED: 'wc_ride_confirmed', WC_TEMPLATE_REMINDER: 'wc_ride_reminder' }, agora: () => relogio, fetchImpl, log: () => {} });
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
const call = async (method, r, corpo) => { const x = await fetch(base + r, { method, headers: k, body: corpo ? JSON.stringify(corpo) : undefined }); return { status: x.status, j: await x.json() }; };

let codigo = '';

test('registro pela equipe: código WTD-R gerado, já confirmada por julien, agenda conferida, cliente avisado quando há WhatsApp', async () => {
  const r = await call('POST', '/api/chauffeur/reserva/equipe', { produto: 'night', data: '2026-12-10', hora: '9:00 PM', pessoas: 5, nome: 'Mme Lefèvre', partida: 'Grand Balcon', origem: 'H', whatsapp: '06 12 34 56 78', por: 'julien' });
  assert.equal(r.status, 201, JSON.stringify(r.j));
  assert.match(r.j.codigo, /^WTD-H-[A-Z2-9]{4}$/);
  codigo = r.j.codigo;
  assert.equal(r.j.reserva.status, 'confirmado'); assert.equal(r.j.reserva.valor_cent, 25000); assert.equal(r.j.reserva.whatsapp, '+33612345678');
  assert.deepEqual(r.j.reserva.avisos.sort(), ['confirmacao_cliente', 'registro_equipe'].sort());
  assert.equal(r.j.preco_ajustado, null);
  assert.equal(metaEnvios.length, 1, 'a confirmação ao cliente saiu pelo template');
  // sem chave não entra
  const semChave = await fetch(base + '/api/chauffeur/reserva/equipe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(semChave.status, 401);
});

test('registro sem data/hora ou sem nome é recusado; horário ocupado responde 409', async () => {
  const semData = await call('POST', '/api/chauffeur/reserva/equipe', { produto: 'game', nome: 'Karim' });
  assert.equal(semData.status, 400);
  const semNome = await call('POST', '/api/chauffeur/reserva/equipe', { produto: 'game', data: '2026-12-12', hora: '8:00 PM' });
  assert.equal(semNome.status, 400);
  // Night Ride dura 3 h (padrão) + folga: 10:00 PM do mesmo dia choca com a de 9:00 PM
  const choca = await call('POST', '/api/chauffeur/reserva/equipe', { produto: 'transfer', data: '2026-12-10', hora: '10:00 PM', nome: 'M. Da Silva' });
  assert.equal(choca.status, 409); assert.equal(choca.j.motivo, 'ocupado');
});

test('preço dito pelo Julien diferente da tabela fica gravado como ajuste dele, com a tabela ao lado', async () => {
  const r = await call('POST', '/api/chauffeur/reserva/equipe', { produto: 'game', data: '2026-12-12', hora: '8:00 PM', pessoas: 6, nome: 'Karim', partida: 'Jean-Jaurès', valor_cent: 30000 });
  assert.equal(r.status, 201, JSON.stringify(r.j));
  assert.equal(r.j.reserva.valor_cent, 30000);
  assert.deepEqual(r.j.preco_ajustado, { tabela_cent: 35000, dito_cent: 30000 });
  assert.ok(r.j.reserva.avisos.includes('preco_ajustado'));
  assert.equal(r.j.reserva.whatsapp, null); assert.equal(r.j.cliente && r.j.cliente.enviado, false, 'sem WhatsApp, nada sai ao cliente');
});

test('alterar: hora nova passa pela agenda ignorando a própria corrida; evento alterado registrado; status final não se altera', async () => {
  const ok = await call('PATCH', `/api/chauffeur/reserva/${codigo}`, { hora: '10:00 PM', por: 'julien' });
  assert.equal(ok.status, 200, JSON.stringify(ok.j));
  assert.equal(ok.j.reserva.hora, '10:00 PM'); assert.equal(ok.j.reserva.status, 'confirmado');
  assert.ok(ok.j.reserva.avisos.includes('alterado'));
  const ficha = await call('GET', `/api/chauffeur/reserva/${codigo}`);
  assert.equal(ficha.j.hora, '10:00 PM'); assert.equal(ficha.j.nome, 'Mme Lefèvre');
  // para cima de outra corrida: 409
  const choca = await call('PATCH', `/api/chauffeur/reserva/${codigo}`, { data: '2026-12-12', hora: '8:30 PM' });
  assert.equal(choca.status, 409);
  // campo inválido: 400
  const ruim = await call('PATCH', `/api/chauffeur/reserva/${codigo}`, { pessoas: 9 });
  assert.equal(ruim.status, 400);
  // encerrada: não se altera
  await call('POST', '/api/chauffeur/lead/resultado', { codigo, resultado: 'feito', por: 'julien' });
  const fechada = await call('PATCH', `/api/chauffeur/reserva/${codigo}`, { hora: '9:00 PM' });
  assert.equal(fechada.status, 409);
});

test('resumo por período: corridas e euros por status, produto e porta, sem telefone', async () => {
  const r = await call('GET', '/api/chauffeur/resumo?de=2026-12-01&ate=2026-12-31');
  assert.equal(r.status, 200);
  assert.equal(r.j.total, 2);
  assert.equal(r.j.por_status.feito, 1); assert.equal(r.j.por_status.confirmado, 1);
  assert.equal(r.j.feitas_cent, 25000); assert.equal(r.j.confirmadas_cent, 30000); assert.equal(r.j.feitas_e_confirmadas_cent, 55000);
  assert.equal(r.j.por_produto['Night Ride'].corridas, 1); assert.equal(r.j.por_origem.Hotel.valor_cent, 25000);
  assert.deepEqual(r.j.pagas_por_origem, { Hotel: 1 });
  assert.ok(!JSON.stringify(r.j).includes('+33612345678'));
});

test('buscar por nome sem acento e dia: só reservas vivas', async () => {
  const b = await call('GET', '/api/chauffeur/buscar?nome=karim');
  assert.equal(b.j.total, 1); assert.equal(b.j.reservas[0].nome, 'Karim');
  const feita = await call('GET', '/api/chauffeur/buscar?nome=lefevre');
  assert.equal(feita.j.total, 0, 'a corrida feita não aparece como viva');
  const curto = await call('GET', '/api/chauffeur/buscar?nome=k');
  assert.equal(curto.status, 400);
  const dia = await call('GET', '/api/chauffeur/dia?dia=2026-12-12');
  assert.equal(dia.j.reservas.length, 1); assert.equal(dia.j.reservas[0].codigo, (await call('GET', '/api/chauffeur/buscar?nome=karim')).j.reservas[0].codigo);
});
