'use strict';
/* Ponte da Central TWK para a Central Wanted (11/12/2026): público repassado/redirecionado, máquinas 410 ou repasse, exportação do estado antigo. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { criar, exportar } = require('../../wanted-ponte.js');

function fake(method, pathname, headers = {}) {
  const u = new URL('http://x' + pathname);
  const chunks = [];
  const res = new (require('node:stream').Writable)({ write(c, e, cb) { chunks.push(c); cb(); } });
  res.headersSent = false; res.cabecalhos = {}; res.codigo = 0;
  res.setHeader = (k, v) => { res.cabecalhos[k.toLowerCase()] = v; };
  res.writeHead = (c, h) => { res.codigo = c; Object.assign(res.cabecalhos, Object.fromEntries(Object.entries(h || {}).map(([k, v]) => [k.toLowerCase(), v]))); res.headersSent = true; };
  const req = new (require('node:stream').Readable)({ read() { this.push(null); } });
  req.method = method; req.headers = { host: 'central', ...headers }; req.socket = { remoteAddress: '127.0.0.1' };
  res.corpo = () => Buffer.concat(chunks).toString('utf8');
  res.fim = () => new Promise((ok) => { if (res.writableFinished) return ok(); res.on('finish', ok); });
  return { req, res, u };
}

test('sem WANTED_URL: reserva pública responde 503 com CORS da origem permitida; página assinada 404; máquina 410', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-ponte-'));
  const p = criar({ stateDir: dir, env: {}, log: () => {} });
  let f = fake('POST', '/api/chauffeur/reserva', { origin: 'https://ride.theworldkeys.com' });
  assert.equal(p.tratarPublico(f.req, f.res, f.u), true); await f.res.fim();
  assert.equal(f.res.codigo, 503); assert.equal(f.res.cabecalhos['access-control-allow-origin'], 'https://ride.theworldkeys.com');
  f = fake('OPTIONS', '/api/chauffeur/disponibilidade', { origin: 'https://malicioso.example' });
  assert.equal(p.tratarPublico(f.req, f.res, f.u), true); await f.res.fim(); assert.equal(f.res.codigo, 403);
  f = fake('GET', '/c/WTD-R-AB12?t=xyz');
  assert.equal(p.tratarPublico(f.req, f.res, f.u), true); await f.res.fim(); assert.equal(f.res.codigo, 404);
  f = fake('GET', '/api/chauffeur/leads?dias=30');
  assert.equal(p.tratarPublico(f.req, f.res, f.u), false, 'rota com chave não é pública');
  assert.equal(p.tratar(f.req, f.res, f.u), true); await f.res.fim(); assert.equal(f.res.codigo, 410);
  assert.match(p.saude().wanted_url, /^off/);
  // o que não é do Wanted passa reto
  f = fake('GET', '/api/health-x');
  assert.equal(p.tratarPublico(f.req, f.res, f.u), false); assert.equal(p.tratar(f.req, f.res, f.u), false);
});

test('com WANTED_URL: API pública e de máquina são repassadas (método, corpo, Origin e chave), páginas redirecionam 307 com a query', async () => {
  const recebidas = [];
  const alvo = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { recebidas.push({ m: req.method, url: req.url, origin: req.headers.origin, chave: req.headers['x-center-key'], corpo: b }); res.writeHead(201, { 'content-type': 'application/json', 'access-control-allow-origin': req.headers.origin || '*' }); res.end('{"ok":true}'); }); });
  await new Promise((ok) => alvo.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${alvo.address().port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-ponte-'));
  const p = criar({ stateDir: dir, env: { WANTED_URL: base + '/' }, log: () => {} });
  try {
    const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); if (p.tratarPublico(req, res, u)) return; if (p.tratar(req, res, u)) return; res.writeHead(404); res.end(); });
    await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
    const ponte = `http://127.0.0.1:${srv.address().port}`;
    try {
      let r = await fetch(ponte + '/api/chauffeur/reserva', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ride.theworldkeys.com' }, body: '{"produto":"night"}' });
      assert.equal(r.status, 201); assert.equal(r.headers.get('access-control-allow-origin'), 'https://ride.theworldkeys.com');
      assert.deepEqual(recebidas[0], { m: 'POST', url: '/api/chauffeur/reserva', origin: 'https://ride.theworldkeys.com', chave: undefined, corpo: '{"produto":"night"}' });
      r = await fetch(ponte + '/api/chauffeur/dia?dia=2026-12-11', { headers: { 'x-center-key': 'segredo' } });
      assert.equal(r.status, 201); assert.equal(recebidas[1].url, '/api/chauffeur/dia?dia=2026-12-11'); assert.equal(recebidas[1].chave, 'segredo');
      r = await fetch(ponte + '/studio/2026-12-11?t=abc', { redirect: 'manual' });
      assert.equal(r.status, 307); assert.equal(r.headers.get('location'), base + '/studio/2026-12-11?t=abc');
      r = await fetch(ponte + '/c/WTD-R-AB12?t=1', { redirect: 'manual' });
      assert.equal(r.status, 307);
      assert.match(p.saude().wanted_url, /^on/);
    } finally { srv.close(); }
  } finally { alvo.close(); }
});

test('exportar: só as pastas e arquivos do Wanted, texto em utf8 e binário em base64; /api/wanted/exportar devolve o contrato', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-ponte-'));
  fs.mkdirSync(path.join(dir, 'agents', 'wanted-chauffeur'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'agents', 'estudio-viral', 'fotos'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'agents', 'guardiao-reserva'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'agents', 'wanted-chauffeur', 'reservas.jsonl'), '{"codigo":"WTD-R-AAAA"}\n');
  fs.writeFileSync(path.join(dir, 'agents', 'estudio-viral', 'fotos', 'a.webp'), Buffer.from([1, 2, 3]));
  fs.writeFileSync(path.join(dir, 'agents', 'guardiao-reserva', 'x.json'), '{}');
  fs.writeFileSync(path.join(dir, 'olheiro-conta.json'), '{"seguidores":1}');
  const e = exportar(dir);
  const caminhos = e.arquivos.map((a) => a.caminho).sort();
  assert.deepEqual(caminhos, ['agents/estudio-viral/fotos/a.webp', 'agents/wanted-chauffeur/reservas.jsonl', 'olheiro-conta.json']);
  assert.equal(e.arquivos.find((a) => a.caminho.endsWith('.webp')).codificacao, 'base64');
  assert.equal(e.arquivos.find((a) => a.caminho.endsWith('.webp')).conteudo, Buffer.from([1, 2, 3]).toString('base64'));
  assert.equal(e.arquivos.find((a) => a.caminho.endsWith('.jsonl')).conteudo, '{"codigo":"WTD-R-AAAA"}\n');
  const p = criar({ stateDir: dir, env: {}, build: 'teste', log: () => {} });
  const f = fake('GET', '/api/wanted/exportar');
  let saida = null;
  assert.equal(p.tratar(f.req, f.res, f.u, (res, code, obj) => { saida = { code, obj }; }), true);
  assert.equal(saida.code, 200); assert.equal(saida.obj.build, 'teste'); assert.equal(saida.obj.arquivos.length, 3); assert.ok(saida.obj.gerado_em);
  assert.match(p.saude().estado_antigo_no_volume, /^3 arquivo/);
});
