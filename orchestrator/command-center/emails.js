'use strict';
/**
 * Central · Rastreio de CLIQUES dos e-mails que enviamos (1/12/2026, pedido do Márlon: « foque nos cliques »).
 *
 * Como funciona: antes de enviar, o e-mail é REGISTRADO aqui (destinatário, campanha, assunto e os links que ele leva).
 * A Central devolve um link marcado por destino, do tipo https://<central>/r/<id>/<chave>. Quem toca no link passa
 * pela Central, que grava o clique (id, chave, hora, tipo de aparelho) e redireciona na hora para o destino real.
 * Não há pixel de abertura: abertura mente (Apple Mail, proxy do Gmail, bloqueio de imagem nas empresas) e a CNIL
 * trata o pixel como rastreador. O clique é o sinal que vale, e é o que o painel /emails mostra.
 *
 * O que fica gravado por clique: id do e-mail, chave do link, hora, aparelho (celular/computador) e se parece robô
 * (filtro de links de antivírus e de prévia de link). NUNCA o IP nem o user-agent inteiro.
 *
 * Estado em arquivo, no volume da Central: state/emails/envios.jsonl (um e-mail por linha; a linha mais recente de um
 * id vence) e state/emails/cliques.jsonl (um clique por linha).
 *
 * Rotas:
 *   GET  /r/<id>/<chave>                 público: grava o clique e redireciona (302). Id desconhecido → site da TWK.
 *   POST /api/emails/registrar           {campanha, para, nome, assunto, links:{chave:url}, enviado_em?} → {id, links_marcados}
 *   POST /api/emails/<id>/enviado        {enviado_em?, gmail_id?}   marca a hora do envio
 *   POST /api/emails/<id>/respondeu      {nota?}                    marca a resposta (lida à mão no Gmail)
 *   GET  /api/emails?campanha=&dias=     painel: e-mails com os cliques contados, totais por campanha e por link
 *   GET  /api/emails/<id>                a ficha de um e-mail com a lista de cliques
 * Base dos links marcados: EMAILS_RASTREIO_URL, senão CHAUFFEUR_CONFIRMA_URL (o endereço público da Central).
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DESTINO_PADRAO = 'https://theworldkeys.com/';
const RE_ID = /^[a-z0-9]{8}$/;
const RE_CHAVE = /^[a-z][a-z0-9_-]{0,31}$/;
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RE_CAMPANHA = /^[a-z0-9][a-z0-9_-]{1,59}$/;
// Varredores de link (antivírus de e-mail, prévia de link dos apps). Não são gente: contam à parte, mas são redirecionados.
const RE_ROBO = /bot|crawl|spider|preview|scan|fetch|curl|wget|python|java\/|okhttp|go-http|headless|proofpoint|mimecast|barracuda|forcepoint|symantec|trendmicro|safelinks|office|outlook|microsoft|google-safety|facebookexternalhit|whatsapp|telegram|slack|skype|linkedin|twitterbot|discord/i;

const agoraIso = (agora) => new Date(agora()).toISOString();
const ler = (arq) => { try { return fs.readFileSync(arq, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
const anexar = (arq, obj) => { fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.appendFileSync(arq, `${JSON.stringify(obj)}\n`, 'utf8'); };

/** Aparelho a partir do user-agent, sem guardar o user-agent. */
function aparelho(ua) {
  const s = String(ua || '');
  if (!s) return 'desconhecido';
  if (/Mobile|Android|iPhone|iPad|iPod/i.test(s)) return 'celular';
  return 'computador';
}
const pareceRobo = (ua, metodo) => metodo === 'HEAD' || !ua || RE_ROBO.test(String(ua));

/** Valida o pedido de registro. Devolve { erro } ou { envio }. */
function validarRegistro(c) {
  if (!c || typeof c !== 'object') return { erro: 'JSON inválido' };
  const campanha = String(c.campanha || '').trim().toLowerCase();
  if (!RE_CAMPANHA.test(campanha)) return { erro: 'campanha: letras minúsculas, números, - ou _ (2 a 60)' };
  const para = String(c.para || '').trim().toLowerCase();
  if (!RE_EMAIL.test(para)) return { erro: 'para: e-mail inválido' };
  const links = c.links && typeof c.links === 'object' ? c.links : null;
  if (!links || !Object.keys(links).length) return { erro: 'links: objeto {chave: url} com pelo menos um link' };
  const limpos = {};
  for (const [k, v] of Object.entries(links)) {
    if (!RE_CHAVE.test(k)) return { erro: `links: chave "${k}" inválida (letras minúsculas, números, - ou _)` };
    let u; try { u = new URL(String(v)); } catch { return { erro: `links.${k}: URL inválida` }; }
    if (!/^https?:$/.test(u.protocol)) return { erro: `links.${k}: só http(s)` };
    limpos[k] = u.href;
  }
  if (Object.keys(limpos).length > 20) return { erro: 'links: no máximo 20 por e-mail' };
  let enviadoEm = null;
  if (c.enviado_em) { const t = Date.parse(c.enviado_em); if (Number.isNaN(t)) return { erro: 'enviado_em: data inválida' }; enviadoEm = new Date(t).toISOString(); }
  return { envio: { campanha, para, nome: String(c.nome || '').trim().slice(0, 120), assunto: String(c.assunto || '').trim().slice(0, 200), links: limpos, enviado_em: enviadoEm, gmail_id: c.gmail_id ? String(c.gmail_id).slice(0, 40) : undefined } };
}

/** Troca os href do HTML pelos links marcados. Só os destinos registrados; mailto e o resto ficam como estão. */
function marcarHtml(html, links, marcados) {
  let saida = String(html);
  for (const [chave, url] of Object.entries(links)) {
    const marcado = marcados[chave]; if (!marcado) continue;
    const alvo = `href="${url}"`;
    // também aceita a URL sem a barra final que a normalização pode ter acrescentado
    const alt = url.endsWith('/') ? `href="${url.slice(0, -1)}"` : null;
    saida = saida.split(alvo).join(`href="${marcado}"`);
    if (alt) saida = saida.split(alt).join(`href="${marcado}"`);
  }
  return saida;
}

function criar({ stateDir, env = process.env, agora = () => Date.now(), log = console.log } = {}) {
  const dir = path.join(stateDir, 'emails');
  const ARQ_ENVIOS = path.join(dir, 'envios.jsonl');
  const ARQ_CLIQUES = path.join(dir, 'cliques.jsonl');
  const base = () => String(env.EMAILS_RASTREIO_URL || env.CHAUFFEUR_CONFIRMA_URL || '').replace(/\/+$/, '');
  const TETO_CLIQUES_POR_ID = Number(env.EMAILS_TETO_CLIQUES || 500);

  /** Mapa id → envio (a última linha de cada id vence). */
  function envios() {
    const m = new Map();
    for (const e of ler(ARQ_ENVIOS)) if (e && RE_ID.test(e.id)) m.set(e.id, { ...(m.get(e.id) || {}), ...e });
    return m;
  }
  const cliques = () => ler(ARQ_CLIQUES);

  function novoId(existentes) {
    for (let i = 0; i < 20; i++) { const id = crypto.randomBytes(6).toString('base64url').replace(/[^a-z0-9]/g, '').slice(0, 8); if (RE_ID.test(id) && !existentes.has(id)) return id; }
    return crypto.randomBytes(16).toString('hex').slice(0, 8);
  }
  const linkMarcado = (id, chave) => `${base()}/r/${id}/${chave}`;
  const linksMarcados = (e) => Object.fromEntries(Object.keys(e.links).map((k) => [k, linkMarcado(e.id, k)]));

  function registrar(corpo) {
    const v = validarRegistro(corpo);
    if (v.erro) return { status: 400, erro: v.erro };
    const todos = envios();
    const id = novoId(todos);
    const e = { id, ...v.envio, criado_em: agoraIso(agora) };
    anexar(ARQ_ENVIOS, e);
    const lacunas = base() ? [] : ['Sem EMAILS_RASTREIO_URL nem CHAUFFEUR_CONFIRMA_URL: os links marcados saem sem o endereço da Central.'];
    return { status: 201, id, links_marcados: linksMarcados(e), lacunas };
  }

  function marcar(id, campos) {
    const e = envios().get(id);
    if (!e) return { status: 404, erro: `${id} não está nos envios` };
    const linha = { id, ...campos };
    anexar(ARQ_ENVIOS, linha);
    return { status: 200, ...e, ...linha };
  }

  /** Clique: grava e devolve o destino. Id ou chave desconhecidos → destino padrão, sem gravar. */
  function clicar(id, chave, { ua, metodo } = {}) {
    if (!RE_ID.test(id) || !RE_CHAVE.test(chave)) return { destino: DESTINO_PADRAO, gravado: false };
    const e = envios().get(id);
    const destino = e && e.links && e.links[chave];
    if (!destino) return { destino: DESTINO_PADRAO, gravado: false };
    const robo = pareceRobo(ua, metodo);
    const ja = cliques().filter((c) => c.id === id).length;
    if (ja >= TETO_CLIQUES_POR_ID) return { destino, gravado: false };
    anexar(ARQ_CLIQUES, { id, chave, ts: agoraIso(agora), aparelho: aparelho(ua), robo });
    return { destino, gravado: true, robo };
  }

  /** Painel: cada e-mail com os cliques contados; totais por campanha e por link. */
  function painel({ campanha = '', dias = 90 } = {}) {
    const t0 = agora() - Math.max(1, Math.min(3650, Number(dias) || 90)) * 86_400_000;
    const todos = [...envios().values()].filter((e) => (!campanha || e.campanha === campanha) && Date.parse(e.criado_em) >= t0);
    const porId = new Map();
    for (const c of cliques()) { if (!porId.has(c.id)) porId.set(c.id, []); porId.get(c.id).push(c); }
    const linhas = todos.map((e) => {
      const cs = porId.get(e.id) || [];
      const humanos = cs.filter((c) => !c.robo);
      const porLink = {}; for (const k of Object.keys(e.links)) porLink[k] = humanos.filter((c) => c.chave === k).length;
      const ultimo = humanos.map((c) => c.ts).sort().pop() || null;
      return { id: e.id, campanha: e.campanha, para: e.para, nome: e.nome || '', assunto: e.assunto || '', criado_em: e.criado_em, enviado_em: e.enviado_em || null, gmail_id: e.gmail_id || null, respondeu_em: e.respondeu_em || null, nota: e.nota || '', links: e.links, links_marcados: linksMarcados(e), cliques: humanos.length, cliques_robo: cs.length - humanos.length, por_link: porLink, primeiro_clique: humanos.map((c) => c.ts).sort()[0] || null, ultimo_clique: ultimo, aparelhos: humanos.reduce((a, c) => { a[c.aparelho] = (a[c.aparelho] || 0) + 1; return a; }, {}) };
    }).sort((a, b) => String(b.enviado_em || b.criado_em).localeCompare(String(a.enviado_em || a.criado_em)));
    const campanhas = {};
    for (const l of linhas) {
      const c = campanhas[l.campanha] || (campanhas[l.campanha] = { campanha: l.campanha, emails: 0, enviados: 0, clicaram: 0, cliques: 0, responderam: 0, por_link: {} });
      c.emails += 1; if (l.enviado_em) c.enviados += 1; if (l.cliques) c.clicaram += 1; c.cliques += l.cliques; if (l.respondeu_em) c.responderam += 1;
      for (const [k, n] of Object.entries(l.por_link)) c.por_link[k] = (c.por_link[k] || 0) + n;
    }
    const porLink = {}; for (const l of linhas) for (const [k, n] of Object.entries(l.por_link)) porLink[k] = (porLink[k] || 0) + n;
    const lacunas = [];
    if (!base()) lacunas.push('Sem EMAILS_RASTREIO_URL nem CHAUFFEUR_CONFIRMA_URL na Central: os links marcados não têm endereço e nenhum clique chega aqui.');
    lacunas.push('Só conta o que passou por link marcado. Os 4 e-mails de 30/11 aos hotéis saíram sem marca e não aparecem.');
    lacunas.push('Abertura não é medida, de propósito: o número mente e a CNIL trata o pixel como rastreador. O sinal é clique e resposta.');
    return { gerado_em: agoraIso(agora), dias: Number(dias) || 90, base: base() || null, total: linhas.length, enviados: linhas.filter((l) => l.enviado_em).length, clicaram: linhas.filter((l) => l.cliques).length, cliques: linhas.reduce((a, l) => a + l.cliques, 0), cliques_robo: linhas.reduce((a, l) => a + l.cliques_robo, 0), responderam: linhas.filter((l) => l.respondeu_em).length, por_link: porLink, campanhas: Object.values(campanhas).sort((a, b) => b.emails - a.emails), emails: linhas, lacunas };
  }

  function ficha(id) {
    const e = envios().get(id); if (!e) return null;
    const cs = cliques().filter((c) => c.id === id);
    return { ...e, links_marcados: linksMarcados(e), cliques: cs };
  }

  const lerCorpo = (req, max = 20_000) => new Promise((ok) => { let body = ''; req.on('data', (c) => { body += c; if (body.length > max) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(body)); } catch { ok(null); } }); });

  /** Público: /r/<id>/<chave>. Sempre redireciona; nunca mostra erro a quem clicou. */
  function tratarPublico(req, res) {
    const m = /^\/r\/([a-z0-9]{8})\/([a-z][a-z0-9_-]{0,31})\/?$/.exec(req.url.split('?')[0]);
    if (!m) return false;
    let r;
    try { r = clicar(m[1], m[2], { ua: req.headers['user-agent'], metodo: req.method }); } catch (e) { log(`[emails] clique não gravado: ${e.message}`); r = { destino: DESTINO_PADRAO, gravado: false }; }
    res.writeHead(302, { location: r.destino, 'cache-control': 'no-store, private', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow' });
    res.end();
    return true;
  }

  /** Protegido pela chave da Central (o server só chama depois de conferir X-Center-Key). */
  function tratar(req, res, u, json) {
    if (!u.pathname.startsWith('/api/emails')) return false;
    (async () => {
      if (u.pathname === '/api/emails' && req.method === 'GET') return json(res, 200, painel({ campanha: String(u.searchParams.get('campanha') || '').toLowerCase(), dias: u.searchParams.get('dias') || 90 }));
      if (u.pathname === '/api/emails/registrar' && req.method === 'POST') { const r = registrar(await lerCorpo(req)); return json(res, r.status, r.erro ? { error: r.erro } : r); }
      const m = /^\/api\/emails\/([a-z0-9]{8})(?:\/(enviado|respondeu))?$/.exec(u.pathname);
      if (m && !m[2] && req.method === 'GET') { const f = ficha(m[1]); return f ? json(res, 200, f) : json(res, 404, { error: `${m[1]} não está nos envios` }); }
      if (m && m[2] === 'enviado' && req.method === 'POST') {
        const c = (await lerCorpo(req)) || {};
        let quando = agoraIso(agora); if (c.enviado_em) { const t = Date.parse(c.enviado_em); if (Number.isNaN(t)) return json(res, 400, { error: 'enviado_em: data inválida' }); quando = new Date(t).toISOString(); }
        const r = marcar(m[1], { enviado_em: quando, ...(c.gmail_id ? { gmail_id: String(c.gmail_id).slice(0, 40) } : {}) }); return json(res, r.status, r.erro ? { error: r.erro } : r);
      }
      if (m && m[2] === 'respondeu' && req.method === 'POST') {
        const c = (await lerCorpo(req)) || {};
        const r = marcar(m[1], { respondeu_em: agoraIso(agora), nota: String(c.nota || '').slice(0, 300) }); return json(res, r.status, r.erro ? { error: r.erro } : r);
      }
      json(res, 404, { error: 'rota desconhecida em /api/emails' });
    })().catch((e) => { log(`[emails] erro: ${e.message}`); try { json(res, 500, { error: 'erro interno' }); } catch { /* resposta já enviada */ } });
    return true;
  }

  function saude() {
    const n = envios().size;
    return { rastreio_cliques: base() ? 'on' : 'off — defina EMAILS_RASTREIO_URL (ou CHAUFFEUR_CONFIRMA_URL)', base: base() || null, emails_registrados: n, cliques: cliques().filter((c) => !c.robo).length };
  }

  return { tratarPublico, tratar, registrar, clicar, marcar, painel, ficha, saude, marcarHtml, linksMarcados: (id, links) => Object.fromEntries(Object.keys(links).map((k) => [k, linkMarcado(id, k)])) };
}

module.exports = { criar, validarRegistro, marcarHtml, aparelho, pareceRobo, DESTINO_PADRAO };
