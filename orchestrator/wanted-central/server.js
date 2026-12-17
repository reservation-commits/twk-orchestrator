'use strict';
/**
 * Central Wanted Chauffeur — servidor. Zero dependências além do SDK (e pg opcional). Node >= 18.
 *
 * O que é (10/12/2026, decisão do Márlon): o app PRÓPRIO do Wanted Chauffeur, separado da Central TWK. Reúne o que
 * antes vivia em orchestrator/command-center: o Site (/chauffeur: reservas, agenda, bloqueios, links por rede), o
 * Instagram (o que o Olheiro leu, anotações), o Studio (/estudio: Estúdio Viral) e as Redes (um contrato por rede
 * social, Instagram viva, TikTok/YouTube/Facebook em preparo). As rotinas do Wanted rodam aqui (rotinas.js).
 *
 * Quem entra:
 *   - PESSOAS (Julien, Márlon, admin): login por usuário e senha (auth.js, modelo do COMPASSO), sessão em cookie
 *     HttpOnly assinado. Páginas e /api/* do navegador exigem sessão; sem ela, /login.
 *   - MÁQUINAS (Aria modo Wanted, conector do COMPASSO): header `x-wanted-key` = WANTED_TOKEN. `x-center-key` com o
 *     mesmo valor também vale, para a Aria e o COMPASSO só trocarem URL e chave, sem mudar código.
 *   - PÚBLICO, sem chave (como sempre foi): o POST da reserva e a agenda da página /ride (CORS por CHAUFFEUR_ORIGINS,
 *     teto por endereço), a página do Julien /c/<codigo>?t= e /studio/<dia>?t= (links assinados por HMAC).
 *
 * Fail-closed: produção sem WANTED_SECRET, sem usuários ou sem WANTED_TOKEN → 503 em tudo menos /health e o público.
 * Nenhuma rota publica em rede social, comenta ou escreve a cliente; o único envio é o aviso à equipe pela Aria.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const BUILD = '1.3.1-central-wanted-20261217';
const PORT = Number(process.env.PORT || 8791);
const IS_PROD = process.env.NODE_ENV === 'production';
const STATE_DIR = path.resolve(process.env.STATE_DIR || path.join(__dirname, 'state'));
const PUBLIC_DIR = path.join(__dirname, 'public');
const WANTED_TOKEN = String(process.env.WANTED_TOKEN || '').trim();
const WANTED_URL = String(process.env.WANTED_URL || '').trim().replace(/\/+$/, '');

// Os agentes (chauffeur, estúdio, olheiro) leem o estado por TWK_STATE_ROOT e os links assinados por CHAUFFEUR_CONFIRMA_*.
// Aqui a Central é uma só, então os padrões vêm dela: estado = volume; base dos links = endereço público; segredo = a chave.
process.env.STATE_DIR = STATE_DIR;
process.env.TWK_STATE_ROOT = process.env.TWK_STATE_ROOT || STATE_DIR;
if (!process.env.CHAUFFEUR_CONFIRMA_URL && WANTED_URL) process.env.CHAUFFEUR_CONFIRMA_URL = WANTED_URL;
if (!process.env.CHAUFFEUR_CONFIRMA_SECRET && WANTED_TOKEN) process.env.CHAUFFEUR_CONFIRMA_SECRET = WANTED_TOKEN;
fs.mkdirSync(path.join(STATE_DIR, 'logs'), { recursive: true });

const authMod = require('./auth.js');
const acoes = require('./acoes.js');
const rotinas = require('./rotinas.js');
const relato = require('./relato.js');
const redes = require('./redes/index.js');
const chauffeurMod = require('./chauffeur.js');
const estudioMod = require('./estudio.js');
const instagramMod = require('./instagram.js');
const AGENTS_DIR = rotinas.AGENTS_DIR;
process.env.TWK_AGENTS_DIR = process.env.TWK_AGENTS_DIR || AGENTS_DIR;

let auth;
try { auth = authMod.criar({ stateDir: STATE_DIR, isProd: IS_PROD, segredo: process.env.WANTED_SECRET || '' }); }
catch (e) { console.error('[auth]', e.message); auth = { operacional: false, usuarios: [], ignorados: [], sessaoDe: () => null }; }
const operacional = () => auth.operacional && (!IS_PROD || !!WANTED_TOKEN);
if (!auth.operacional) console.error('[wanted] NÃO OPERACIONAL: faltam usuários (WANTED_USUARIOS ou state/usuarios.json) ou WANTED_SECRET — a API responde 503.');
if (IS_PROD && !WANTED_TOKEN) console.error('[wanted] NÃO OPERACIONAL: falta WANTED_TOKEN (chave da Aria e do COMPASSO) — a API responde 503.');

// Ação alta/crítica nova → uma linha ao Márlon pela Aria (acoes.js limita a 1 por regra a cada 24 h).
try {
  const avisar = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'avisar.js'));
  const cfg = avisar.config(process.env);
  if (cfg.segredo) acoes.configurarAviso({ enviar: (item) => avisar.avisarEquipe({ ...cfg, para: cfg.marlon, sistema: 'Central Wanted · ação', situacao: `${item.titulo}. ${String(item.detalhe || '').slice(0, 160)}`, evento: `acao:${item.id}` }) });
} catch (e) { console.error('[acoes] aviso pela Aria indisponível:', e.message); }

const chauffeur = chauffeurMod.criar({ stateDir: STATE_DIR, sentinels: acoes });
const estudio = estudioMod.criar({ stateDir: STATE_DIR });
const instagram = instagramMod.criar({ stateDir: STATE_DIR, agentsDir: AGENTS_DIR, lerAgora: rotinas.lerInstagramAgora, estadoLeitura: rotinas.estadoLeituraInstagram });

// ---------- util ----------
function json(res, code, obj, extra) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(extra || {}) });
  res.end(JSON.stringify(obj));
}
const erro = (res, code, msg, extra) => json(res, code, { error: msg, erro: msg, ...(extra || {}) });
function timingSafeEq(a, b) { const ha = crypto.createHash('sha256').update(String(a)).digest(); const hb = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(ha, hb); }
function ipDe(req) { const x = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean); return x[x.length - 1] || req.socket.remoteAddress || ''; }
function seguro(req) { return IS_PROD || String(req.headers['x-forwarded-proto'] || '').includes('https'); }
function lerCorpo(req, max = 64 * 1024) {
  return new Promise((resolve) => {
    let tam = 0; const partes = [];
    req.on('data', (c) => { tam += c.length; if (tam > max) { req.destroy(); resolve(null); } else partes.push(c); });
    req.on('end', () => { if (!partes.length) return resolve({}); try { const v = JSON.parse(Buffer.concat(partes).toString('utf8')); resolve(v && typeof v === 'object' ? v : null); } catch { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}
function auditar(ev) { acoes.appendAudit(STATE_DIR, ev); }
const freioLogin = authMod.criarFreio({ max: (c) => (c.startsWith('u:') ? 50 : 8), janelaMs: 15 * 60 * 1000 });

// ---------- auth ----------
const chaveMaquinaOk = (req) => { if (!WANTED_TOKEN) return false; const k = req.headers['x-wanted-key'] || req.headers['x-center-key'] || ''; return !!k && timingSafeEq(k, WANTED_TOKEN); };
/** Mutação por sessão só da própria origem: Sec-Fetch-Site do navegador, ou Origin igual ao host, ou o header do fetch da página. */
function mesmaOrigem(req) {
  const sfs = String(req.headers['sec-fetch-site'] || '');
  if (sfs) return sfs === 'same-origin' || sfs === 'none';
  const origem = String(req.headers.origin || '');
  if (origem) { try { return new URL(origem).host === String(req.headers['x-forwarded-host'] || req.headers.host || ''); } catch { return false; } }
  return req.headers['x-requested-with'] === 'fetch' || true; // sem Origin e sem Sec-Fetch-Site não é um navegador moderno enviando cross-site
}
/** Quem está chamando: { tipo: 'maquina' } | { tipo: 'sessao', usuario } | null (já respondeu). */
function autorizar(req, res, { permitirTrocar = false } = {}) {
  if (!operacional()) { if (IS_PROD || !auth.operacional) { erro(res, 503, 'serviço não configurado: faltam WANTED_SECRET, WANTED_USUARIOS ou WANTED_TOKEN'); return null; } }
  if (chaveMaquinaOk(req)) return { tipo: 'maquina', usuario: { id: 'maquina', nome: 'máquina' } };
  const s = auth.sessaoDe(req);
  if (!s) { erro(res, 401, 'entre com o seu usuário', { login: '/login' }); return null; }
  if (req.method !== 'GET' && req.method !== 'HEAD' && !mesmaOrigem(req)) { erro(res, 403, 'origem não reconhecida'); return null; }
  if (s.trocar && !permitirTrocar) { erro(res, 403, 'Escolha a sua senha antes de continuar.', { trocar_senha: true }); return null; }
  return { tipo: 'sessao', usuario: s };
}

// ---------- static ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const PAGINAS = { '/': 'index.html', '/chauffeur': 'chauffeur/index.html', '/estudio': 'estudio/index.html', '/redes': 'redes/index.html', '/sistema': 'sistema/index.html', '/login': 'login.html' };
function enviarArquivo(res, file, { cache = 'no-cache' } = {}) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('não encontrado'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': cache });
    res.end(data);
  });
}
function paraLogin(req, res, u) {
  const volta = encodeURIComponent(u.pathname + u.search);
  res.writeHead(302, { location: `/login?volta=${volta}`, 'cache-control': 'no-store' }); res.end();
}
function servirPaginaOuAtivo(req, res, u) {
  const p = u.pathname.replace(/\/+$/, '') || '/';
  const sessao = auth.sessaoDe(req);
  if (p === '/login') { if (sessao && !sessao.trocar) { res.writeHead(302, { location: '/' }); return res.end(); } return enviarArquivo(res, path.join(PUBLIC_DIR, 'login.html')); }
  if (PAGINAS[p]) { if (!sessao) return paraLogin(req, res, u); return enviarArquivo(res, path.join(PUBLIC_DIR, PAGINAS[p])); }
  // Ativos (css, js, imagens): públicos — não carregam dado; o dado vem da API, que exige sessão ou chave.
  // Páginas .html pedidas pelo caminho inteiro continuam atrás do login.
  let rel; try { rel = decodeURIComponent(u.pathname); } catch { res.writeHead(400); return res.end(); }
  const file = path.resolve(PUBLIC_DIR, '.' + path.posix.normalize('/' + rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  const ext = path.extname(file);
  if (!MIME[ext]) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('não encontrado'); }
  if (ext === '.html' && !sessao) return paraLogin(req, res, u);
  return enviarArquivo(res, file, { cache: ext === '.html' ? 'no-cache' : 'public, max-age=300' });
}

// ---------- health ----------
function health() {
  let writable = 'ok';
  try { const probe = path.join(STATE_DIR, '.write-probe'); fs.writeFileSync(probe, 'x'); fs.unlinkSync(probe); } catch (e) { writable = `FALHA (${(e && e.code) || 'ERR'})`; }
  let volume = null; try { volume = fs.readFileSync('/proc/mounts', 'utf8').split('\n').some((l) => l.split(' ')[1] === STATE_DIR); } catch { /* fora do Linux */ }
  return {
    ok: true, service: 'central-wanted-chauffeur', build: BUILD,
    operacional: operacional(), logins: auth.usuarios.length, ...(auth.ignorados && auth.ignorados.length ? { logins_ignorados: auth.ignorados.length } : {}),
    auth: { pessoas: auth.operacional ? 'login' : 'FALTAM usuários ou WANTED_SECRET', maquinas: WANTED_TOKEN ? 'chave (x-wanted-key ou x-center-key)' : (IS_PROD ? 'FAIL-CLOSED (sem WANTED_TOKEN)' : 'dev-aberto') },
    endereco_publico: WANTED_URL || null,
    state_writable: writable, volume_montado: volume,
    wanted_chauffeur: chauffeur.saude(),
    redes: redes.saude({ stateDir: STATE_DIR }),
    rotinas: rotinas.saude(),
    relato_maestro: relato.ligado() ? 'on' : 'off (CENTRAL_TWK_URL + CENTRAL_TWK_INGEST_TOKEN)',
    ia: process.env.ANTHROPIC_API_KEY ? 'on' : 'off (ANTHROPIC_API_KEY)',
    acoes: { abertas: acoes.abertas(STATE_DIR).length },
  };
}

// ---------- rotas /api ----------
async function api(req, res, u) {
  const rota = u.pathname.replace(/\/+$/, '');
  if (rota === '/api/eu' && req.method === 'GET') {
    const s = auth.sessaoDe(req);
    const publico = { usuario: s, pessoas: Object.entries(authMod.PESSOAS).map(([id, nome]) => ({ id, nome })), usuarios: auth.usuarios, operacional: operacional() };
    return json(res, 200, s ? { ...publico, build: BUILD, endereco_publico: WANTED_URL || null } : publico);
  }
  if (rota === '/api/login' && req.method === 'POST') {
    if (!auth.operacional) return erro(res, 503, 'serviço não configurado: faltam usuários ou WANTED_SECRET');
    const b = await lerCorpo(req); if (!b) return erro(res, 400, 'JSON inválido');
    const usuario = String(b.usuario || '').slice(0, 20).toLowerCase();
    const chaves = [`ip:${ipDe(req)}`, `u:${usuario}`];
    const espera = freioLogin.bloqueado(chaves);
    if (espera) { auditar({ tipo: 'login_bloqueado', usuario }); return erro(res, 429, `Muitas tentativas. Espere ${Math.ceil(espera / 60)} min.`, { espera_s: espera }); }
    freioLogin.falhou(chaves);
    const r = await auth.entrarAsync(usuario, b.senha);
    auditar({ tipo: 'login', usuario, ok: !!r });
    if (!r) return erro(res, 401, 'usuário ou senha não conferem');
    freioLogin.acertou(chaves);
    return json(res, 200, { usuario: r.usuario }, { 'set-cookie': auth.cookie(r.token, seguro(req)) });
  }
  const quem = autorizar(req, res, { permitirTrocar: rota === '/api/senha' || rota === '/api/logout' });
  if (!quem) return;
  if (rota === '/api/logout' && req.method === 'POST') { auditar({ tipo: 'logout', quem: quem.usuario.id }); return json(res, 200, { ok: true }, { 'set-cookie': auth.cookieSair(seguro(req)) }); }
  if (rota === '/api/senha' && req.method === 'POST') {
    if (quem.tipo !== 'sessao') return erro(res, 403, 'só uma pessoa troca a própria senha');
    const b = await lerCorpo(req); if (!b) return erro(res, 400, 'JSON inválido');
    const id = quem.usuario.id; const chaves = [`ip:${ipDe(req)}`, `u:${id}`];
    const espera = freioLogin.bloqueado(chaves);
    if (espera) return erro(res, 429, `Muitas tentativas. Espere ${Math.ceil(espera / 60)} min.`, { espera_s: espera });
    freioLogin.falhou(chaves);
    const r = await auth.trocarSenha(id, b.atual, b.nova);
    if (r.erro) { if (!r.senha_atual) freioLogin.acertou(chaves); auditar({ tipo: 'senha_recusada', quem: id, motivo: r.senha_atual ? 'atual' : 'regra' }); return erro(res, 400, r.erro, { senha_atual: !!r.senha_atual }); }
    freioLogin.acertou(chaves); auditar({ tipo: 'senha_trocada', quem: id });
    return json(res, 200, { usuario: r.usuario }, { 'set-cookie': auth.cookie(r.token, seguro(req)) });
  }
  // Módulos movidos da Central TWK (mesmas rotas, mesmos contratos): Instagram, Site (reservas), Studio.
  if (instagram.tratar(req, res, u, json)) return;
  if (chauffeur.tratar(req, res, u, json)) return;
  if (estudio.tratar(req, res, u, json)) return;
  // Redes: o estado de cada adaptador (sem falar com API nenhuma) + os links de origem por rede.
  if (rota === '/api/redes' && req.method === 'GET') {
    const lista = redes.listar({ stateDir: STATE_DIR });
    const links = (() => { try { return chauffeur.links(); } catch { return null; } })();
    return json(res, 200, { redes: lista, links, atualizado_em: new Date().toISOString() });
  }
  if (rota === '/api/rotinas' && req.method === 'GET') return json(res, 200, { saude: rotinas.saude(), ultima: rotinas.estado() });
  if (rota === '/api/rotinas/log' && req.method === 'GET') {
    const job = String(u.searchParams.get('job') || ''); const dia = String(u.searchParams.get('dia') || new Date().toISOString().slice(0, 10).replace(/-/g, ''));
    const linhas = Math.max(10, Math.min(2000, Number(u.searchParams.get('linhas')) || 200));
    if (!/^[a-z0-9-]{2,40}$/.test(job) || !/^\d{8}$/.test(dia)) return erro(res, 400, 'job ([a-z0-9-]) e dia (AAAAMMDD)');
    const file = path.join(STATE_DIR, 'logs', 'tarefas', `${job}-${dia}.log`);
    let texto; try { texto = fs.readFileSync(file, 'utf8'); } catch { return erro(res, 404, `sem log de ${job} em ${dia}`); }
    const todas = texto.split(/\r?\n/); const cauda = todas.slice(-linhas);
    return json(res, 200, { job, dia, linhas_total: todas.length, linhas: cauda.length, texto: cauda.join('\n') });
  }
  if (rota === '/api/rotinas/run' && req.method === 'POST') {
    const so = u.searchParams.get('so') || null;
    auditar({ tipo: 'rotinas_run', quem: quem.usuario.id, so });
    const e = await rotinas.executar({ so });
    return json(res, e && e.erro ? 409 : 200, e);
  }
  if (rota === '/api/acoes' && req.method === 'GET') return json(res, 200, { acoes: acoes.readActions(STATE_DIR).slice(-200).reverse() });
  if (rota === '/api/acoes/fechar' && req.method === 'POST') {
    const b = await lerCorpo(req); if (!b) return erro(res, 400, 'JSON inválido');
    const r = acoes.fechar(STATE_DIR, { id: String(b.id || ''), decisao: String(b.decisao || 'resolvida'), motivo: b.motivo, por: quem.usuario.id });
    return json(res, r.status, r.erro ? { error: r.erro } : r);
  }
  if (rota === '/api/sistema' && req.method === 'GET') return json(res, 200, { ...health(), faltam: rotinas.saude().faltam || [], estado_dir: STATE_DIR, agentes_dir: AGENTS_DIR, quem: quem.usuario });
  return erro(res, 404, 'rota desconhecida');
}

// ---------- servidor ----------
const server = http.createServer((req, res) => {
  atender(req, res).catch((e) => {
    console.error('[http]', String(req.url).slice(0, 200), e && e.message);
    try { if (!res.headersSent) erro(res, 500, 'falha interna'); else res.end(); } catch { /* conexão já foi */ }
  });
});
async function atender(req, res) {
  let u; try { u = new URL(req.url, 'http://localhost'); } catch { res.writeHead(400); return res.end('endereço inválido'); }
  res.setHeader('x-frame-options', 'DENY');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'same-origin');
  if (seguro(req)) res.setHeader('strict-transport-security', 'max-age=15552000');
  // Mesma política da Central TWK (as páginas do Studio e dos pedidos nasceram com ela): fontes da marca liberadas, o resto só daqui.
  res.setHeader('content-security-policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");

  if (u.pathname === '/health') return json(res, 200, health());
  // Público (sem chave): a página /ride (reserva, agenda), o link do Julien (/c/<codigo>), a página do Julien (/studio/<dia>).
  if (chauffeur.tratarPublico(req, res, u, json)) return;
  if (estudio.tratarPublico(req, res, u, json)) return;
  if (u.pathname.startsWith('/api/')) return api(req, res, u);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  return servirPaginaOuAtivo(req, res, u);
}

function iniciar() {
  server.listen(PORT, () => {
    console.log(`[wanted] Central Wanted Chauffeur ${BUILD} em http://localhost:${PORT} · estado ${STATE_DIR} · agentes ${AGENTS_DIR} · ${operacional() ? 'operacional' : 'NÃO OPERACIONAL'} · público ${WANTED_URL || '(WANTED_URL ausente: sem links assinados)'}`);
    rotinas.start();
  });
}
if (require.main === module) {
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
  process.on('SIGINT', () => server.close(() => process.exit(0)));
  process.on('unhandledRejection', (e) => console.error('[wanted] promessa sem tratamento:', e && e.stack || e));
  process.on('uncaughtException', (e) => console.error('[wanted] exceção sem tratamento:', e && e.stack || e));
  iniciar();
}

module.exports = { server, api, health, BUILD, iniciar, STATE_DIR, auth: () => auth };
