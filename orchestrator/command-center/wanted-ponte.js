'use strict';
/**
 * Central TWK · ponte para a Central Wanted Chauffeur (separação de 10–11/12/2026).
 *
 * Desde 10/12 o Wanted Chauffeur tem app próprio (orchestrator/wanted-central). Esta Central deixou de carregar
 * chauffeur.js, estudio.js e instagram.js. O que fica aqui é só o necessário para a troca de endereço não derrubar nada:
 *
 *   1. PÚBLICO (sem chave) — a página ride.theworldkeys.com ainda chama /api/chauffeur/reserva, /lead e /disponibilidade
 *      neste endereço, e os links assinados antigos (/c/<codigo>?t=, /studio/<dia>?t=) continuam em caixas de WhatsApp.
 *      Com WANTED_URL definida: a API é REPASSADA (proxy, mesmo método, corpo e Origin; a resposta volta inteira, CORS
 *      incluído) e as páginas são REDIRECIONADAS (307, preservando a query). Sem WANTED_URL: 503 em JSON com CORS (a
 *      página mostra o erro em vez de travar) e 404 nas páginas. Nunca grava nada aqui.
 *   2. MÁQUINAS (com X-Center-Key, conferida pelo server) — a Aria em modo Wanted e o conector do COMPASSO chamam
 *      /api/chauffeur/*, /api/estudio/* e /api/instagram/* aqui até trocarem CENTER_URL pela WANTED_URL. Com WANTED_URL,
 *      repassa com a chave que veio (a Central Wanted aceita `x-center-key` com o MESMO valor de WANTED_TOKEN, por
 *      desenho). Sem WANTED_URL: 410 dizendo para onde mudou.
 *   3. EXPORTAÇÃO — GET /api/wanted/exportar (chave): o estado que o Wanted deixou no volume desta Central (reservas,
 *      pacotes do Estúdio, leituras do Olheiro, leads antigos), para `wanted-central/migrar-da-central.js` puxar uma vez.
 *      Mesmo contrato do lado de lá: { gerado_em, build, arquivos: [{ caminho, codificacao, conteudo, bytes }] }.
 *
 * Quando o site e os clientes apontarem direto para a Central Wanted, este arquivo pode sair. Até lá, /health diz o estado.
 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');

const RE_PUBLICO_API = /^\/api\/chauffeur\/(reserva|lead|disponibilidade)\/?$/;
const RE_PUBLICO_PAGINA = /^\/(c\/[A-Za-z0-9-]{10,12}|studio\/\d{4}-\d{2}-\d{2}(?:\/[A-Za-z0-9_\/-]*)?)\/?$/;
const RE_MAQUINA_API = /^\/api\/(chauffeur|estudio|instagram)(\/|$)/;

const PASTAS = ['agents/wanted-chauffeur', 'agents/estudio-viral', 'agents/olheiro-instagram'];
const SOLTOS = ['olheiro-conta.json', 'olheiro-vigia.json', 'chauffeur-leads.jsonl', 'chauffeur-leads-resultados.jsonl'];

function criar({ stateDir, env = process.env, build = '', log = console.log } = {}) {
  const url = () => String(env.WANTED_URL || '').trim().replace(/\/+$/, '');
  const origens = String(env.CHAUFFEUR_ORIGINS || 'https://ride.theworldkeys.com,https://theworldkeys.com,https://www.theworldkeys.com').split(',').map((s) => s.trim()).filter(Boolean);

  function cors(req, res) {
    const o = String(req.headers.origin || '');
    const ok = origens.includes(o);
    if (ok) { res.setHeader('access-control-allow-origin', o); res.setHeader('vary', 'Origin'); res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS'); res.setHeader('access-control-allow-headers', 'content-type'); }
    return ok;
  }
  const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };

  /** Repassa a requisição como veio para a Central Wanted e devolve a resposta inteira. */
  function repassar(req, res, u) {
    const alvo = new URL(url() + u.pathname + u.search);
    const mod = alvo.protocol === 'https:' ? https : http;
    const cab = {};
    for (const k of ['content-type', 'content-length', 'origin', 'accept', 'accept-language', 'user-agent', 'x-center-key', 'x-wanted-key', 'authorization']) if (req.headers[k]) cab[k] = req.headers[k];
    cab['x-forwarded-for'] = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '');
    cab['x-forwarded-host'] = String(req.headers.host || '');
    cab['x-twk-ponte'] = 'central-twk';
    const p = mod.request(alvo, { method: req.method, headers: cab, timeout: 15_000 }, (r) => {
      const h = { ...r.headers }; delete h['transfer-encoding']; delete h.connection;
      res.writeHead(r.statusCode || 502, h);
      r.pipe(res);
    });
    p.on('timeout', () => { p.destroy(new Error('timeout')); });
    p.on('error', (e) => { log(`[wanted-ponte] repasse falhou ${req.method} ${u.pathname}: ${e.message}`); if (!res.headersSent) json(res, 502, { error: 'serviço de reservas indisponível no momento' }); else res.end(); });
    req.pipe(p);
  }

  /** Rotas públicas do Wanted. Devolve true se tratou. Chamar ANTES da chave. */
  function tratarPublico(req, res, u) {
    if (RE_PUBLICO_API.test(u.pathname)) {
      const permitido = cors(req, res);
      if (req.method === 'OPTIONS') { res.writeHead(permitido ? 204 : 403); res.end(); return true; }
      if (!url()) { json(res, 503, { error: 'serviço de reservas em mudança de endereço; tente de novo em alguns minutos' }); return true; }
      repassar(req, res, u); return true;
    }
    if (RE_PUBLICO_PAGINA.test(u.pathname)) {
      if (!url()) { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Introuvable</title><p style="font-family:system-ui;padding:24px">Page introuvable.</p></html>'); return true; }
      res.writeHead(307, { location: url() + u.pathname + u.search, 'cache-control': 'no-store' }); res.end(); return true;
    }
    return false;
  }

  /** Rotas com chave (o server já conferiu X-Center-Key). Devolve true se tratou. */
  function tratar(req, res, u, jsonFn) {
    const j = jsonFn || json;
    if (u.pathname === '/api/wanted/exportar' && req.method === 'GET') { j(res, 200, { gerado_em: new Date().toISOString(), build, ...exportar(stateDir, { log }) }); return true; }
    if (u.pathname === '/api/wanted/ponte' && req.method === 'GET') { j(res, 200, saude()); return true; }
    if (RE_MAQUINA_API.test(u.pathname)) {
      if (!url()) { j(res, 410, { error: 'esta rota mudou para a Central Wanted Chauffeur; defina WANTED_URL nesta Central (repasse) ou aponte CENTER_URL do cliente para lá' }); return true; }
      repassar(req, res, u); return true;
    }
    return false;
  }

  function saude() {
    const resto = exportar(stateDir, { apenasContar: true });
    return { wanted_url: url() ? 'on (repasse e redirecionamento)' : 'off — público recebe 503/404, máquinas 410; defina WANTED_URL', estado_antigo_no_volume: resto.arquivos.length ? `${resto.arquivos.length} arquivo(s) à espera de migrar-da-central.js` : 'nada (já migrado ou nunca houve)' };
  }

  return { tratarPublico, tratar, saude, exportar: () => exportar(stateDir, { log }) };
}

/** O que esta Central exporta para a Central Wanted (mesmo contrato de wanted-central/migrar-da-central.js). */
function exportar(stateDir, { log = () => {}, apenasContar = false } = {}) {
  const arquivos = [];
  const andar = (dir, base) => {
    if (!fs.existsSync(dir)) return;
    for (const nome of fs.readdirSync(dir)) {
      const f = path.join(dir, nome); const rel = `${base}/${nome}`;
      const st = fs.statSync(f);
      if (st.isDirectory()) { andar(f, rel); continue; }
      if (st.size > 25 * 1024 * 1024) { log(`[exportar] pulado (>25 MB): ${rel}`); continue; }
      if (apenasContar) { arquivos.push({ caminho: rel, bytes: st.size }); continue; }
      const buf = fs.readFileSync(f);
      const texto = /\.(json|jsonl|md|txt|csv|srt|log)$/i.test(nome);
      arquivos.push({ caminho: rel, codificacao: texto ? 'utf8' : 'base64', conteudo: texto ? buf.toString('utf8') : buf.toString('base64'), bytes: st.size });
    }
  };
  for (const p of PASTAS) andar(path.join(stateDir, p), p);
  for (const s of SOLTOS) { const f = path.join(stateDir, s); if (fs.existsSync(f)) arquivos.push(apenasContar ? { caminho: s, bytes: fs.statSync(f).size } : { caminho: s, codificacao: 'utf8', conteudo: fs.readFileSync(f, 'utf8'), bytes: fs.statSync(f).size }); }
  return { arquivos };
}

module.exports = { criar, exportar, RE_PUBLICO_API, RE_PUBLICO_PAGINA, RE_MAQUINA_API };
