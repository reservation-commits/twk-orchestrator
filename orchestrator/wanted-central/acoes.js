'use strict';
/**
 * Central Wanted · fila de Ações (o que precisa de uma pessoa) — o equivalente local do vigia da Central TWK.
 *
 * Mesma interface que chauffeur.js e rotinas.js já usavam (`upsert(stateDir, achado)`), para o código movido da
 * Central TWK continuar igual. Achado é deduplicado por (agente, regra) enquanto aberto; fechar exige motivo.
 * Estado: STATE_DIR/acoes.jsonl (uma linha por ação) e STATE_DIR/logs/audit-<dia>.jsonl (quem fez o quê).
 *
 * Aviso: achado `alta`/`critica` novo (não repetição) vira UMA linha ao Márlon pela Aria (webhook /webhook/alerta-equipe),
 * no máximo uma por regra a cada 24 h, se `configurarAviso` tiver sido chamado com o avisador. Sem segredo da Aria,
 * fica só na fila e o /health diz.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const file = (stateDir) => path.join(stateDir, 'acoes.jsonl');
const SEV = { critica: 3, alta: 2, media: 1 };

function readActions(stateDir) {
  try {
    return fs.readFileSync(file(stateDir), 'utf8').split(/\r?\n/).filter(Boolean)
      .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch { return []; }
}
function writeActions(stateDir, items) {
  try {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(file(stateDir), items.map((i) => JSON.stringify(i)).join('\n') + (items.length ? '\n' : ''), 'utf8');
  } catch { /* disco */ }
}
function appendAudit(stateDir, ev) {
  try {
    const d = new Date().toISOString();
    const ldir = path.join(stateDir, 'logs');
    fs.mkdirSync(ldir, { recursive: true });
    fs.appendFileSync(path.join(ldir, `audit-${d.slice(0, 10)}.jsonl`), JSON.stringify({ ts: d, ...ev }) + '\n', 'utf8');
  } catch { /* disco */ }
}

let avisador = null; // { enviar({ regra, titulo, detalhe, severidade }) } — opcional
const avisados = new Map(); // regra → instante do último aviso
function configurarAviso(a) { avisador = a; }

/** Cria ou atualiza um achado. Dedup por (agente, regra) enquanto aberto/adiado. */
function upsert(stateDir, finding) {
  const items = readActions(stateDir);
  const now = new Date().toISOString();
  const open = items.find((a) => a.agente === finding.agente && a.regra === finding.regra && (a.status === 'aberta' || a.status === 'adiada'));
  if (open) {
    open.atualizado_em = now;
    open.ocorrencias = (open.ocorrencias || 1) + 1;
    open.detalhe = finding.detalhe;
    open.evidencia = finding.evidencia;
    if ((SEV[finding.severidade] || 0) > (SEV[open.severidade] || 0)) open.severidade = finding.severidade;
    writeActions(stateDir, items);
    return open;
  }
  const item = { id: 'AC-' + now.replace(/[-:TZ.]/g, '').slice(0, 14) + '-' + crypto.randomBytes(2).toString('hex'), status: 'aberta', criado_em: now, atualizado_em: now, ocorrencias: 1, ...finding };
  items.push(item);
  writeActions(stateDir, items);
  appendAudit(stateDir, { evento: 'acao_criada', acao_id: item.id, agente: item.agente, regra: item.regra, severidade: item.severidade, origem: item.origem });
  if (avisador && (item.severidade === 'alta' || item.severidade === 'critica')) {
    const ultimo = avisados.get(item.regra) || 0;
    if (Date.now() - ultimo > 24 * 3600_000) {
      avisados.set(item.regra, Date.now());
      Promise.resolve().then(() => avisador.enviar(item)).then((r) => appendAudit(stateDir, { evento: 'acao_aviso', acao_id: item.id, ok: !!(r && r.ok), desfecho: r && r.desfecho })).catch((e) => appendAudit(stateDir, { evento: 'acao_aviso', acao_id: item.id, ok: false, desfecho: String(e && e.message || e).slice(0, 160) }));
    }
  }
  return item;
}

/** Fecha uma ação (resolvida ou descartada) com motivo obrigatório. Devolve { status, acao|erro }. */
function fechar(stateDir, { id, decisao, motivo, por }) {
  const items = readActions(stateDir);
  const a = items.find((x) => x.id === id);
  if (!a) return { status: 404, erro: 'ação não encontrada' };
  if (a.status !== 'aberta' && a.status !== 'adiada') return { status: 409, erro: `ação já está "${a.status}"` };
  if (!['resolvida', 'descartada', 'adiada'].includes(decisao)) return { status: 400, erro: 'decisao: resolvida, descartada ou adiada' };
  const m = String(motivo || '').trim();
  if (decisao !== 'adiada' && m.length < 5) return { status: 400, erro: 'fechar exige motivo (mín. 5 caracteres)' };
  const now = new Date().toISOString();
  a.status = decisao; a.decidido_em = now; a.atualizado_em = now; a.por = String(por || '').slice(0, 40);
  if (decisao === 'adiada') a.adiada_ate = new Date(Date.now() + 7 * 86_400_000).toISOString(); else a.motivo_fechamento = m.slice(0, 300);
  writeActions(stateDir, items);
  appendAudit(stateDir, { evento: 'acao_decisao', acao_id: a.id, decisao, motivo: m || undefined, por: a.por });
  return { status: 200, acao: a };
}

const abertas = (stateDir) => readActions(stateDir).filter((a) => a.status === 'aberta' || a.status === 'adiada');

module.exports = { readActions, writeActions, appendAudit, upsert, fechar, abertas, configurarAviso };
