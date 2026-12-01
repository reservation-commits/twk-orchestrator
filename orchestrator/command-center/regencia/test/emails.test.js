'use strict';
/** Central · rastreio de cliques dos e-mails: registro com chave, links marcados, clique público que redireciona e conta, robô à parte, painel, enviado/respondeu, sem IP nem user-agent gravados. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-central-emails-'));
const { criar, validarRegistro, marcarHtml } = require('../../emails.js');
const { linksDoHtml, preencher } = require('../../../agents/wanted-chauffeur/email-rastreado.js');
let relogio = Date.parse('2026-12-01T10:00:00Z');
const em = criar({ stateDir: raiz, env: { EMAILS_RASTREIO_URL: 'https://central.test/' }, agora: () => relogio, log: () => {} });
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
// Mesma ordem do server.js: /r/ público antes da chave; /api/emails só com chave.
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (em.tratarPublico(req, res)) return;
  if (u.pathname.startsWith('/api/')) {
    if (req.headers['x-center-key'] !== 'chave') return json(res, 401, { error: 'nao autorizado' });
    if (em.tratar(req, res, u, json)) return;
  }
  json(res, 404, {});
});
let base = '';
test.before(async () => { await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => server.close());
const k = { 'x-center-key': 'chave' };
const post = async (r, corpo, headers = {}) => { const x = await fetch(base + r, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(corpo) }); return { status: x.status, j: await x.json() }; };
const get = async (r, headers = {}) => { const x = await fetch(base + r, { headers, redirect: 'manual' }); return { status: x.status, h: x.headers, j: x.headers.get('content-type')?.includes('json') ? await x.json() : null }; };

// Destinatários de ensaio (documentação do RFC 2606), não os hotéis reais.
const LINKS = { whatsapp: 'https://wa.me/33781937270?text=Bonjour%2C%20r%C3%A9ception%20de%20Hotel%20Un', site: 'https://theworldkeys.com/', instagram: 'https://www.instagram.com/wantedchauffeur' };
let id = '';

test('registrar exige a chave, valida o corpo e devolve um link marcado por destino', async () => {
  const semChave = await post('/api/emails/registrar', { campanha: 'hoteis-toulouse', para: 'x@example.com', links: LINKS });
  assert.equal(semChave.status, 401);
  const ruim = await post('/api/emails/registrar', { campanha: 'Hotéis Toulouse', para: 'x@example.com', links: LINKS }, k);
  assert.equal(ruim.status, 400); assert.match(ruim.j.error, /campanha/);
  const semLink = await post('/api/emails/registrar', { campanha: 'hoteis-toulouse', para: 'x@example.com', links: {} }, k);
  assert.equal(semLink.status, 400);
  const r = await post('/api/emails/registrar', { campanha: 'hoteis-toulouse', para: 'Reception@Hotel-Un.example', nome: 'Hôtel Un', assunto: 'Une voiture avec chauffeur', links: LINKS }, k);
  assert.equal(r.status, 201); assert.match(r.j.id, /^[a-z0-9]{8}$/); id = r.j.id;
  assert.deepEqual(Object.keys(r.j.links_marcados), ['whatsapp', 'site', 'instagram']);
  assert.equal(r.j.links_marcados.whatsapp, `https://central.test/r/${id}/whatsapp`);
  assert.deepEqual(r.j.lacunas, []);
  const g = JSON.parse(fs.readFileSync(path.join(raiz, 'emails', 'envios.jsonl'), 'utf8').trim());
  assert.equal(g.para, 'reception@hotel-un.example'); assert.equal(g.nome, 'Hôtel Un'); assert.equal(g.enviado_em, null);
});

test('clique público: redireciona ao destino real, conta o clique, não grava IP nem user-agent; robô conta à parte', async () => {
  const c1 = await get(`/r/${id}/whatsapp`, { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', 'x-forwarded-for': '203.0.113.9' });
  assert.equal(c1.status, 302); assert.equal(c1.h.get('location'), LINKS.whatsapp); assert.equal(c1.h.get('cache-control'), 'no-store, private');
  const c2 = await get(`/r/${id}/site`, { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36' });
  assert.equal(c2.status, 302); assert.equal(c2.h.get('location'), LINKS.site);
  // varredor de link de antivírus (Microsoft Safe Links) e pedido HEAD: redirecionados, mas fora da conta de gente
  const robo = await get(`/r/${id}/site`, { 'user-agent': 'Mozilla/5.0 (compatible; Microsoft Office Protocol Discovery)' });
  assert.equal(robo.status, 302);
  const head = await fetch(`${base}/r/${id}/instagram`, { method: 'HEAD', redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 Chrome/120' } });
  assert.equal(head.status, 302);
  const linhas = fs.readFileSync(path.join(raiz, 'emails', 'cliques.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(linhas.length, 4);
  assert.deepEqual(linhas.map((l) => l.robo), [false, false, true, true]);
  assert.equal(linhas[0].aparelho, 'celular'); assert.equal(linhas[1].aparelho, 'computador');
  for (const l of linhas) { assert.deepEqual(Object.keys(l).sort(), ['aparelho', 'chave', 'id', 'robo', 'ts']); assert.ok(!JSON.stringify(l).includes('203.0.113')); assert.ok(!JSON.stringify(l).includes('Mozilla')); }
});

test('id ou chave desconhecidos: redireciona ao site da TWK sem gravar; /r/ fora do formato não é tratado', async () => {
  const antes = fs.readFileSync(path.join(raiz, 'emails', 'cliques.jsonl'), 'utf8').trim().split('\n').length;
  const x = await get('/r/zzzzzzzz/whatsapp', { 'user-agent': 'Mozilla/5.0 Chrome/120' });
  assert.equal(x.status, 302); assert.equal(x.h.get('location'), 'https://theworldkeys.com/');
  const y = await get(`/r/${id}/naoexiste`, { 'user-agent': 'Mozilla/5.0 Chrome/120' });
  assert.equal(y.status, 302); assert.equal(y.h.get('location'), 'https://theworldkeys.com/');
  assert.equal(fs.readFileSync(path.join(raiz, 'emails', 'cliques.jsonl'), 'utf8').trim().split('\n').length, antes);
  const z = await get('/r/abc', {}); assert.equal(z.status, 404);
});

test('painel: cliques de gente por link, robô fora, campanha somada; enviado e respondeu marcados; ficha com a lista', async () => {
  relogio += 60_000;
  const e = await post(`/api/emails/${id}/enviado`, { enviado_em: '2026-12-01T09:30:00Z', gmail_id: '1a22cd27f0000000' }, k);
  assert.equal(e.status, 200); assert.equal(e.j.enviado_em, '2026-12-01T09:30:00.000Z');
  const r2 = await post('/api/emails/registrar', { campanha: 'hoteis-toulouse', para: 'info@hotel-deux.example', nome: 'Hôtel Deux', links: LINKS }, k);
  assert.equal(r2.status, 201);
  const outra = await post('/api/emails/registrar', { campanha: 'segunda-leva', para: 'bonjour@hotel-trois.example', nome: 'Hôtel Trois', links: { site: LINKS.site } }, k);
  assert.equal(outra.status, 201);
  const p = (await get('/api/emails?dias=30', k)).j;
  assert.equal(p.total, 3); assert.equal(p.enviados, 1); assert.equal(p.clicaram, 1); assert.equal(p.cliques, 2); assert.equal(p.cliques_robo, 2); assert.equal(p.responderam, 0);
  assert.deepEqual(p.por_link, { whatsapp: 1, site: 1, instagram: 0 }); // toda chave registrada aparece, mesmo com zero
  const um = p.emails.find((x) => x.id === id);
  assert.deepEqual(um.por_link, { whatsapp: 1, site: 1, instagram: 0 }); assert.equal(um.cliques_robo, 2); assert.equal(um.gmail_id, '1a22cd27f0000000');
  assert.deepEqual(um.aparelhos, { celular: 1, computador: 1 });
  assert.equal(p.campanhas[0].campanha, 'hoteis-toulouse'); assert.equal(p.campanhas[0].emails, 2); assert.equal(p.campanhas[0].clicaram, 1);
  assert.ok(p.lacunas.some((l) => /30\/11/.test(l)) && p.lacunas.some((l) => /Abertura/.test(l)));
  const so = (await get('/api/emails?campanha=segunda-leva', k)).j;
  assert.equal(so.total, 1); assert.equal(so.emails[0].nome, 'Hôtel Trois');
  const resp = await post(`/api/emails/${id}/respondeu`, { nota: 'Concierge pediu a tabela em PDF' }, k);
  assert.equal(resp.status, 200);
  const f = (await get(`/api/emails/${id}`, k)).j;
  assert.equal(f.respondeu_em, new Date(relogio).toISOString()); assert.equal(f.nota, 'Concierge pediu a tabela em PDF'); assert.equal(f.cliques.length, 4);
  assert.equal((await get('/api/emails/zzzzzzzz', k)).status, 404);
  assert.equal((await post('/api/emails/zzzzzzzz/enviado', {}, k)).status, 404);
  const s = em.saude(); assert.equal(s.rastreio_cliques, 'on'); assert.equal(s.emails_registrados, 3); assert.equal(s.cliques, 2);
});

test('sem endereço público da Central: registra, mas avisa a lacuna e a saúde diz off', () => {
  const sem = criar({ stateDir: fs.mkdtempSync(path.join(os.tmpdir(), 'twk-emails-sem-')), env: {}, agora: () => relogio, log: () => {} });
  const r = sem.registrar({ campanha: 'teste', para: 'a@example.com', links: { site: 'https://theworldkeys.com/' } });
  assert.equal(r.status, 201); assert.equal(r.links_marcados.site, `/r/${r.id}/site`); assert.equal(r.lacunas.length, 1);
  assert.match(sem.saude().rastreio_cliques, /^off/);
  assert.ok(sem.painel().lacunas.some((l) => /EMAILS_RASTREIO_URL/.test(l)));
});

test('validação: só http(s), até 20 links, chave em minúsculas; enviado_em inválido recusado', () => {
  assert.match(validarRegistro({ campanha: 'x1', para: 'a@example.com', links: { site: 'javascript:alert(1)' } }).erro, /URL inválida|só http/);
  assert.match(validarRegistro({ campanha: 'x1', para: 'a@example.com', links: { Site: 'https://a.example' } }).erro, /chave/);
  assert.match(validarRegistro({ campanha: 'x1', para: 'a@example.com', links: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`l${i}`, 'https://a.example/'])) }).erro, /20/);
  assert.match(validarRegistro({ campanha: 'x1', para: 'a@example.com', links: { site: 'https://a.example' }, enviado_em: 'ontem' }).erro, /enviado_em/);
  assert.equal(validarRegistro({ campanha: 'x1', para: 'A@EXAMPLE.COM', links: { site: 'https://a.example' } }).envio.para, 'a@example.com');
});

test('template dos hotéis: preenchido, os 3 links contam (whatsapp, site, instagram), o mailto fica, e a troca no HTML pega todos', () => {
  const tpl = fs.readFileSync(path.join(__dirname, '..', '..', '..', '..', 'docs', 'estrategia', 'wanted-chauffeur', 'email-hotels-template-2026-11-30.html'), 'utf8');
  const html = preencher(tpl, { hotel: 'Hôtel Un' });
  assert.ok(!html.includes('{{HOTEL')); assert.ok(html.includes('H%C3%B4tel%20Un'));
  const links = linksDoHtml(html);
  assert.deepEqual(Object.keys(links).sort(), ['instagram', 'site', 'whatsapp']);
  assert.match(links.whatsapp, /^https:\/\/wa\.me\/33781937270\?text=/);
  const marcados = em.linksMarcados('abcdefgh', links);
  const pronto = marcarHtml(html, links, marcados);
  for (const u of Object.values(links)) assert.ok(!pronto.includes(`href="${u}"`), `link não trocado: ${u}`);
  for (const m of Object.values(marcados)) assert.ok(pronto.includes(`href="${m}"`));
  assert.equal((pronto.match(/href="mailto:/g) || []).length, (html.match(/href="mailto:/g) || []).length);
  // o site aparece 2 vezes no template (logo e rodapé): as duas trocadas
  assert.equal(pronto.split(marcados.site).length - 1, 2);
});
