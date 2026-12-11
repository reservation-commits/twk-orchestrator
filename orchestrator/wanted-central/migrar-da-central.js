#!/usr/bin/env node
'use strict';
/**
 * Central Wanted · migração do estado que vivia na Central TWK (um comando, uma vez).
 *
 *   node migrar-da-central.js --de https://theworldkeys-maestro.xis4ee.easypanel.host --chave <CENTER_TOKEN>            ensaio
 *   node migrar-da-central.js --de <url> --chave <CENTER_TOKEN> --apply                                                   grava
 *   node migrar-da-central.js --arquivo export.json [--apply]                                                             a partir de um JSON já baixado
 *
 * Lê GET /api/wanted/exportar da Central TWK (chave X-Center-Key): todos os arquivos de state/agents/{wanted-chauffeur,
 * estudio-viral,olheiro-instagram}, olheiro-conta.json, olheiro-vigia.json e chauffeur-leads*.jsonl, em texto ou base64.
 * Grava em STATE_DIR só o que NÃO existe aqui (nunca sobrescreve dado vivo): rodar duas vezes não duplica nada.
 * Confere a contagem de reservas antes e depois e imprime o resumo. Saída 0 ok · 1 falhou · 2 argumentos.
 */
const fs = require('node:fs');
const path = require('node:path');

const PASTAS = ['agents/wanted-chauffeur', 'agents/estudio-viral', 'agents/olheiro-instagram'];
const SOLTOS = ['olheiro-conta.json', 'olheiro-vigia.json', 'chauffeur-leads.jsonl', 'chauffeur-leads-resultados.jsonl'];
const RE_REL = /^(agents\/(wanted-chauffeur|estudio-viral|olheiro-instagram)\/[A-Za-z0-9._\/-]+|olheiro-conta\.json|olheiro-vigia\.json|chauffeur-leads(-resultados)?\.jsonl)$/;

/** O que a Central TWK exporta (usado lá, em server.js): { gerado_em, build, arquivos: [{ caminho, codificacao: 'utf8'|'base64', conteudo, bytes }] } */
function exportar(stateDir, { log = () => {} } = {}) {
  const arquivos = [];
  const andar = (dir, base) => {
    if (!fs.existsSync(dir)) return;
    for (const nome of fs.readdirSync(dir)) {
      const f = path.join(dir, nome); const rel = `${base}/${nome}`;
      const st = fs.statSync(f);
      if (st.isDirectory()) { andar(f, rel); continue; }
      if (st.size > 25 * 1024 * 1024) { log(`[exportar] pulado (>25 MB): ${rel}`); continue; }
      const buf = fs.readFileSync(f);
      const texto = /\.(json|jsonl|md|txt|csv|srt|log)$/i.test(nome);
      arquivos.push({ caminho: rel, codificacao: texto ? 'utf8' : 'base64', conteudo: texto ? buf.toString('utf8') : buf.toString('base64'), bytes: st.size });
    }
  };
  for (const p of PASTAS) andar(path.join(stateDir, p), p);
  for (const s of SOLTOS) { const f = path.join(stateDir, s); if (fs.existsSync(f)) arquivos.push({ caminho: s, codificacao: 'utf8', conteudo: fs.readFileSync(f, 'utf8'), bytes: fs.statSync(f).size }); }
  return { gerado_em: new Date().toISOString(), arquivos };
}

const contarLinhas = (f) => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).length; } catch { return 0; } };
const contarReservas = (stateDir) => contarLinhas(path.join(stateDir, 'agents', 'wanted-chauffeur', 'reservas.jsonl'));

/** Grava o que não existe. Devolve { gravados, pulados, recusados, reservas_antes, reservas_depois }. */
function importar(pacote, { stateDir, apply = false, log = () => {} }) {
  if (!pacote || !Array.isArray(pacote.arquivos)) throw new Error('pacote sem lista de arquivos');
  const r = { gravados: [], pulados: [], recusados: [], reservas_antes: contarReservas(stateDir), reservas_no_pacote: 0 };
  for (const a of pacote.arquivos) {
    const rel = String(a.caminho || '').replace(/\\/g, '/');
    if (!RE_REL.test(rel) || rel.includes('..')) { r.recusados.push(rel || '?'); continue; }
    if (rel === 'agents/wanted-chauffeur/reservas.jsonl') r.reservas_no_pacote = String(a.conteudo || '').split(/\r?\n/).filter(Boolean).length;
    const destino = path.join(stateDir, rel);
    if (fs.existsSync(destino)) { r.pulados.push(rel); continue; }
    if (apply) {
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.writeFileSync(destino, a.codificacao === 'base64' ? Buffer.from(String(a.conteudo || ''), 'base64') : String(a.conteudo || ''));
    }
    r.gravados.push(rel);
  }
  r.reservas_depois = contarReservas(stateDir);
  log(`[migrar] ${apply ? 'gravados' : 'a gravar'}: ${r.gravados.length} · já existiam: ${r.pulados.length} · recusados: ${r.recusados.length} · reservas: antes ${r.reservas_antes}, no pacote ${r.reservas_no_pacote}, depois ${r.reservas_depois}`);
  return r;
}

async function baixar({ de, chave, fetchImpl = globalThis.fetch }) {
  const r = await fetchImpl(`${String(de).replace(/\/+$/, '')}/api/wanted/exportar`, { headers: { 'x-center-key': chave, accept: 'application/json' }, signal: AbortSignal.timeout(120_000) });
  if (!r.ok) throw new Error(`Central TWK respondeu HTTP ${r.status}`);
  return r.json();
}

module.exports = { exportar, importar, baixar, PASTAS, SOLTOS };

if (require.main === module) {
  (async () => {
    const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
    const apply = process.argv.includes('--apply');
    const stateDir = path.resolve(process.env.STATE_DIR || path.join(__dirname, 'state'));
    let pacote;
    if (arg('--arquivo')) pacote = JSON.parse(fs.readFileSync(arg('--arquivo'), 'utf8'));
    else if (arg('--de') && arg('--chave')) pacote = await baixar({ de: arg('--de'), chave: arg('--chave') });
    else { console.log('uso: node migrar-da-central.js --de <url da Central TWK> --chave <CENTER_TOKEN> [--apply]  |  --arquivo export.json [--apply]'); process.exit(2); }
    console.log(`[migrar] pacote de ${pacote.gerado_em || '?'} com ${pacote.arquivos.length} arquivo(s) → ${stateDir} (${apply ? 'GRAVANDO' : 'ensaio, nada gravado'})`);
    const r = importar(pacote, { stateDir, apply, log: console.log });
    for (const g of r.gravados.slice(0, 40)) console.log(`   + ${g}`);
    if (r.gravados.length > 40) console.log(`   … e mais ${r.gravados.length - 40}`);
    if (r.recusados.length) console.log(`   recusados (fora das pastas do Wanted): ${r.recusados.join(', ')}`);
    if (apply && r.reservas_no_pacote && r.reservas_depois < r.reservas_no_pacote) { console.error(`[migrar] ATENÇÃO: ${r.reservas_no_pacote} reservas no pacote, ${r.reservas_depois} aqui — o arquivo já existia e não foi tocado. Conferir à mão.`); process.exitCode = 1; }
  })().catch((e) => { console.error('[migrar] falhou:', e.message); process.exit(1); });
}
