'use strict';
/**
 * Central Wanted · relato ao MAESTRO.
 *
 * O Olheiro do Instagram e o Estúdio Viral continuam agentes da frota: gravam `relato-<dia>.json` no volume daqui e
 * este módulo EMPURRA o relato para a Central TWK (`POST /api/relatos`, Bearer INGEST_TOKEN — a rota que já existia
 * para agentes-serviço). A Regência da TWK lê o relato como antes; só a origem muda (push, não arquivo local).
 *
 * Variáveis: CENTRAL_TWK_URL (ex.: https://theworldkeys-maestro.xis4ee.easypanel.host) e CENTRAL_TWK_INGEST_TOKEN.
 * Sem elas: nada sai, o /health diz, e o relato fica em STATE_DIR/relatos/<dia>/ para auditoria local.
 */
const fs = require('node:fs');
const path = require('node:path');

function config(env = process.env) {
  return { url: String(env.CENTRAL_TWK_URL || '').trim().replace(/\/+$/, ''), token: String(env.CENTRAL_TWK_INGEST_TOKEN || '').trim() };
}
const ligado = (env = process.env) => { const c = config(env); return !!(c.url && c.token); };

/** Guarda a cópia local (STATE_DIR/relatos/<dia>/<nome>) e devolve o relato lido, ou null. */
function guardarLocal({ stateDir, agente, nome, dia }) {
  const d = dia || new Date().toISOString().slice(0, 10);
  const origem = path.join(stateDir, 'agents', agente, `relato-${d}.json`);
  if (!fs.existsSync(origem)) return null;
  const destino = path.join(stateDir, 'relatos', d, nome);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(origem, destino);
  try { return JSON.parse(fs.readFileSync(origem, 'utf8')); } catch { return null; }
}

/** POST do relato na Central TWK. Nunca lança: devolve { ok, status, motivo }. */
async function enviar(relato, { env = process.env, fetchImpl = globalThis.fetch, log = () => {} } = {}) {
  const c = config(env);
  if (!c.url || !c.token) return { ok: false, status: 0, motivo: 'sem CENTRAL_TWK_URL/CENTRAL_TWK_INGEST_TOKEN' };
  if (!relato || typeof relato.agente !== 'string' || !Array.isArray(relato.achados) || !relato.cobertura) return { ok: false, status: 0, motivo: 'relato fora do contrato' };
  try {
    const r = await fetchImpl(`${c.url}/api/relatos`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${c.token}` }, body: JSON.stringify(relato), signal: AbortSignal.timeout(15_000) });
    let j = null; try { j = await r.json(); } catch { /* sem corpo */ }
    const ok = r.ok && j && j.ok === true;
    log(`[relato] ${relato.agente} → Central TWK: ${ok ? 'ok' : `HTTP ${r.status}`}${j && j.arquivo ? ` (${j.arquivo})` : ''}`);
    return { ok, status: r.status, motivo: ok ? null : (j && j.error) || `HTTP ${r.status}`, arquivo: j && j.arquivo };
  } catch (e) {
    const motivo = String(e && e.message || e).slice(0, 160);
    log(`[relato] ${relato.agente} → Central TWK falhou: ${motivo}`);
    return { ok: false, status: 0, motivo };
  }
}

/** Depois de um job: guarda local e empurra. Devolve o resultado do envio (ou { ok:false, motivo:'sem relato' }). */
async function publicar({ stateDir, agente, nome, dia, env, fetchImpl, log }) {
  const rel = guardarLocal({ stateDir, agente, nome, dia });
  if (!rel) return { ok: false, status: 0, motivo: 'sem relato do dia' };
  return enviar(rel, { env, fetchImpl, log });
}

const estadoArquivo = (stateDir) => path.join(stateDir, 'relato-envio.json');
function registrar(stateDir, agente, resultado) {
  let e = {}; try { e = JSON.parse(fs.readFileSync(estadoArquivo(stateDir), 'utf8')); } catch { /* primeiro */ }
  e[agente] = { em: new Date().toISOString(), ...resultado };
  try { fs.writeFileSync(estadoArquivo(stateDir), JSON.stringify(e, null, 1), 'utf8'); } catch { /* disco */ }
  return e;
}
function estado(stateDir) { try { return JSON.parse(fs.readFileSync(estadoArquivo(stateDir), 'utf8')); } catch { return null; } }

module.exports = { config, ligado, guardarLocal, enviar, publicar, registrar, estado };
