'use strict';
/**
 * Central Wanted · rotinas hospedadas — só as do Wanted Chauffeur (extraídas de command-center/rotinas.js em 10/12/2026).
 *
 * O mesmo código dos agentes (copiado para a imagem pelo Dockerfile: /app/agents) roda aqui num cron interno, grava no
 * VOLUME e deixa o rastro logs/tarefas/<job>-<YYYYMMDD>.log. Cada job é um processo filho com TWK_STATE_ROOT=STATE_DIR.
 *
 * DIÁRIAS, às ROTINAS_HORA (Paris, padrão 9), em sequência:
 *   olheiro-instagram  run.js --relato            (com IG_ACCESS_TOKEN)
 *   estudio-viral      run.js --relato [--avisar] (com ESTUDIO_VIRAL=on e ANTHROPIC_API_KEY)
 *   → o relato de cada um vai para STATE_DIR/relatos/<dia>/ e é EMPURRADO à Central TWK (relato.js).
 * CONTÍNUAS:
 *   vigia de comentários do Instagram  a cada OLHEIRO_VIGIA_MIN (5) · leitura da conta a cada OLHEIRO_CONTA_MIN (60)
 *   vigia das reservas                 a cada 5 min (pedido parado → aviso; anonimização anual)
 *   agenda do Julien                   às CHAUFFEUR_AGENDA_HORA (9) com CHAUFFEUR_AGENDA=on
 *
 * ROTINAS_ENABLED: padrão ON nesta Central (é a razão de ela existir); 'off' desliga tudo (dev-local, testes).
 * Estado: STATE_DIR/rotinas.json (última rodada) — o /health mostra; POST /api/rotinas/run dispara à mão.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const STATE_DIR = path.resolve(process.env.STATE_DIR || path.join(__dirname, 'state'));
const AGENTS_DIR = path.resolve(process.env.TWK_AGENTS_DIR || path.join(__dirname, '..', 'agents'));
const HORA = Number(process.env.ROTINAS_HORA || 9);
const ESPERAS_MS = (process.env.ROTINAS_RETRY_MS || '0,600000,1800000').split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x >= 0);
const LIMITE_JOB_MS = Number(process.env.ROTINAS_JOB_TIMEOUT_MS || 20 * 60_000);

let acoes = null; try { acoes = require('./acoes.js'); } catch { /* sem fila de ações */ }
const relato = require('./relato.js');

const hojeIso = () => new Date().toISOString().slice(0, 10);
const diaCompacto = () => hojeIso().replace(/-/g, '');
const horaParis = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).format(new Date()));
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const upsert = (achado) => { if (!acoes) return; try { acoes.upsert(STATE_DIR, { origem: 'vigia', ...achado }); } catch { /* fila */ } };

function enabled() { return (process.env.ROTINAS_ENABLED || 'on') === 'on'; }

function jobs() {
  return [
    ...(process.env.IG_ACCESS_TOKEN ? [{ job: 'olheiro-instagram', script: path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'), args: ['--relato'], relato: ['olheiro-instagram', 'olheiro-instagram.json'] }] : []),
    ...(process.env.ESTUDIO_VIRAL === 'on' && process.env.ANTHROPIC_API_KEY ? [{ job: 'estudio-viral', script: path.join(AGENTS_DIR, 'estudio-viral', 'run.js'), args: ['--relato', ...(process.env.ESTUDIO_AVISAR === 'on' ? ['--avisar'] : [])], relato: ['estudio-viral', 'estudio-viral.json'] }] : []),
  ];
}

const transitorio = (saida) => /timeout|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|Connection terminated/i.test(saida);

function rodarUmaVez(j, logFile) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const env = { ...process.env, TWK_STATE_ROOT: STATE_DIR };
    const p = spawn(process.execPath, [j.script, ...j.args], { cwd: AGENTS_DIR, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '';
    const colher = (d) => { const s = String(d); saida += s; try { fs.appendFileSync(logFile, s, 'utf8'); } catch { /* disco */ } };
    p.stdout.on('data', colher); p.stderr.on('data', colher);
    const limite = setTimeout(() => { try { p.kill('SIGKILL'); } catch { /* já saiu */ } colher(`\n[rotinas] ${j.job}: limite de ${Math.round(LIMITE_JOB_MS / 60000)} min atingido — processo encerrado\n`); }, LIMITE_JOB_MS);
    p.on('error', (e) => { clearTimeout(limite); colher(`\n[rotinas] ${j.job}: não iniciou (${e.message})\n`); resolve({ ok: false, exit: null, ms: Date.now() - t0, saida }); });
    p.on('close', (code) => { clearTimeout(limite); resolve({ ok: code === 0, exit: code, ms: Date.now() - t0, saida }); });
  });
}

const logDe = (nome) => { const logDir = path.join(STATE_DIR, 'logs', 'tarefas'); fs.mkdirSync(logDir, { recursive: true }); return path.join(logDir, `${nome}-${diaCompacto()}.log`); };

async function rodarJob(j) {
  const logFile = logDe(j.job);
  let ultimo = null;
  for (let i = 0; i < ESPERAS_MS.length; i++) {
    if (ESPERAS_MS[i] > 0) await dormir(ESPERAS_MS[i]);
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · ${j.job} · tentativa ${i + 1}/${ESPERAS_MS.length} · ${path.basename(j.script)} ${j.args.join(' ')}\n`, 'utf8');
    ultimo = await rodarUmaVez(j, logFile);
    if (ultimo.ok) return { job: j.job, ok: true, exit: 0, ms: ultimo.ms, tentativas: i + 1, modo: 'vigia', log: path.relative(STATE_DIR, logFile) };
    // Vigias saem com 1 quando há achado crítico: o relato foi gravado; é sinal, não falha. Falha é 2+ ou não iniciou.
    if (j.relato && ultimo.exit === 1) return { job: j.job, ok: true, exit: 1, achados_criticos: true, ms: ultimo.ms, tentativas: i + 1, log: path.relative(STATE_DIR, logFile) };
    if (!transitorio(ultimo.saida)) break;
  }
  return { job: j.job, ok: false, exit: ultimo ? ultimo.exit : null, ms: ultimo ? ultimo.ms : 0, tentativas: Math.min(ESPERAS_MS.length, 3), log: path.relative(STATE_DIR, logFile), erro: (ultimo ? ultimo.saida : '').split(/\r?\n/).filter(Boolean).slice(-3).join(' | ').slice(0, 300) };
}

/** Relato do job: cópia local em STATE_DIR/relatos/<dia>/ e push à Central TWK. */
async function publicarRelato(j) {
  if (!j.relato) return null;
  const [agente, nome] = j.relato;
  const r = await relato.publicar({ stateDir: STATE_DIR, agente, nome, log: console.log });
  relato.registrar(STATE_DIR, agente, r);
  if (!r.ok && relato.ligado() && r.motivo !== 'sem relato do dia') upsert({ agente, regra: 'relato_nao_chegou_ao_maestro', severidade: 'media', titulo: `O relato de ${agente} não chegou à Central TWK`, detalhe: `${r.motivo} · conferir CENTRAL_TWK_URL e CENTRAL_TWK_INGEST_TOKEN`, evidencia: [{ metrica: 'http', antes: '', depois: String(r.status) }] });
  return r;
}

let rodando = false;
async function executar(opts = {}) {
  if (rodando) return { ok: false, erro: 'já em execução' };
  rodando = true;
  const t0 = Date.now();
  const resultados = [];
  try {
    for (const j of jobs()) {
      if (opts.so && opts.so !== j.job) continue;
      const r = await rodarJob(j);
      try { r.relato_maestro = await publicarRelato(j); } catch (e) { r.relato_maestro = { ok: false, motivo: String(e && e.message || e).slice(0, 160) }; }
      resultados.push(r);
      if (!r.ok) upsert({ agente: j.job, regra: `rotina_falhou.${j.job}`, severidade: 'alta', titulo: `Rotina "${j.job}" falhou ${r.tentativas} vez(es)`, detalhe: `${r.erro || 'sem saída'} · log: ${r.log}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] });
    }
    const estado = { dia: hojeIso(), rodou_em: new Date(t0).toISOString(), duracao_s: Math.round((Date.now() - t0) / 1000), ok: resultados.every((r) => r.ok), jobs: resultados };
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(path.join(STATE_DIR, 'rotinas.json'), JSON.stringify(estado, null, 1), 'utf8');
    return estado;
  } finally { rodando = false; }
}

function estado() { try { return JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'rotinas.json'), 'utf8')); } catch { return null; } }

/** Resumo para o /health: o que está ligado, a última rodada, o que falta no ambiente (nomes, nunca valores). */
function saude() {
  if (!enabled()) return { ligado: false, aviso: 'ROTINAS_ENABLED=off — nada roda sozinho nesta Central' };
  const e = estado();
  if (!fs.existsSync(AGENTS_DIR)) return { ligado: true, erro: `pasta de agentes ausente (${AGENTS_DIR}) — Dockerfile precisa copiar orchestrator/agents` };
  return {
    ligado: true, hora_paris: HORA, ultima: e ? e.dia : null, ok: e ? e.ok : null,
    jobs: e ? e.jobs.map((j) => `${j.job}:${j.ok ? 'ok' : 'FALHOU'}`) : jobs().map((j) => `${j.job}:ainda não rodou`),
    relato_maestro: relato.ligado() ? { ligado: true, ultimo: relato.estado(STATE_DIR) } : { ligado: false, aviso: 'sem CENTRAL_TWK_URL/CENTRAL_TWK_INGEST_TOKEN: o MAESTRO não recebe os relatos do Olheiro e do Estúdio' },
    vigia_instagram: process.env.IG_ACCESS_TOKEN ? { a_cada_min: VIGIA_MIN, aviso_ligado: !!process.env.ARIA_TEAM_ALERT_SECRET, ultima: estadoVigia() } : null,
    leitura_instagram: process.env.IG_ACCESS_TOKEN ? estadoLeituraInstagram() : null,
    vigia_reservas: process.env.CHAUFFEUR_VIGIA === 'off' ? null : { a_cada_min: 5, pendente_min: Number(process.env.CHAUFFEUR_PENDENTE_MIN || 30), aviso_ligado: !!process.env.ARIA_TEAM_ALERT_SECRET, ultima: estadoVigiaReservas.ultima, falhas_seguidas: estadoVigiaReservas.falhas_seguidas },
    agenda_julien: process.env.CHAUFFEUR_AGENDA === 'on' ? { hora_paris: AGENDA_HORA, fonte: process.env.CHAUFFEUR_AGENDA_FONTE === 'planilha' ? 'planilha' : 'reservas', enviada_hoje: agendaEnviadaHoje() } : null,
    faltam: [
      ...(process.env.IG_ACCESS_TOKEN ? [] : ['IG_ACCESS_TOKEN (Olheiro do Instagram desligado)']),
      ...(process.env.ESTUDIO_VIRAL === 'on' ? [] : ['ESTUDIO_VIRAL=on (Estúdio Viral desligado)']),
      ...(process.env.ANTHROPIC_API_KEY ? [] : ['ANTHROPIC_API_KEY (Estúdio e IA do Studio desligados)']),
      ...(process.env.ARIA_TEAM_ALERT_SECRET ? [] : ['ARIA_TEAM_ALERT_SECRET (nenhum aviso ao Julien ou ao Márlon sai)']),
      ...(process.env.CHAUFFEUR_AGENDA === 'on' ? [] : ['CHAUFFEUR_AGENDA=on (agenda das 9:00 AM desligada)']),
      ...(relato.ligado() ? [] : ['CENTRAL_TWK_URL + CENTRAL_TWK_INGEST_TOKEN (relato ao MAESTRO)']),
    ],
  };
}

/** No arranque: uma trava do Olheiro deixada por um processo que morreu (reinício do serviço) travaria todo « Ler agora » por 20 min. */
function limparTravaOlheiro() {
  const dir = path.join(STATE_DIR, 'agents', 'olheiro-instagram');
  try {
    const { limparTravaOrfa } = require(path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'));
    if (limparTravaOrfa(dir)) console.log(`[rotinas] trava órfã do Olheiro removida em ${dir}`);
  } catch (e) { console.error('[rotinas] não deu para conferir a trava do Olheiro:', String(e && e.message || e)); }
}

function start() {
  if (!enabled()) { console.log('[rotinas] desligadas (ROTINAS_ENABLED=off)'); return; }
  if (!fs.existsSync(AGENTS_DIR)) { console.error(`[rotinas] pasta de agentes ausente: ${AGENTS_DIR} — nada vai rodar`); return; }
  limparTravaOlheiro();
  let ultimoDia = (estado() || {}).dia || null;
  setInterval(() => {
    if (horaParis() === HORA && ultimoDia !== hojeIso() && !rodando) {
      ultimoDia = hojeIso();
      executar().then((e) => console.log(`[rotinas] ${e.dia}: ${e.jobs.map((j) => `${j.job}=${j.ok ? 'ok' : 'FALHOU'}`).join(' · ') || 'nenhum job ligado'} · ${e.duracao_s}s`)).catch((err) => console.error('[rotinas]', String(err && err.message || err)));
    }
    if (jobs().length && horaParis() > HORA + 2 && (estado() || {}).dia !== hojeIso()) upsert({ agente: 'central-wanted', regra: 'rotinas_nao_rodaram', severidade: 'alta', titulo: 'Rotinas diárias de hoje não rodaram', detalhe: `ROTINAS_HORA=${HORA} (Paris); sem rotinas.json de ${hojeIso()}`, evidencia: [] });
  }, 5 * 60_000).unref();
  console.log(`[rotinas] diárias às ${HORA}h Paris: ${jobs().map((j) => j.job).join(', ') || 'nenhuma ligada (sem IG_ACCESS_TOKEN / ESTUDIO_VIRAL)'} · agentes em ${AGENTS_DIR}`);
  startVigiaInstagram();
  startAgendaJulien();
  startVigiaReservas();
}

// ---------------------------------------------------------------- vigia das reservas (19/11)
const estadoVigiaReservas = { anonimizado_em: null, ultima: null, falhas_seguidas: 0 };
let vigiandoReservas = false;
let storeReservas = null;
async function vigiarReservas() {
  if (vigiandoReservas) return null;
  vigiandoReservas = true;
  try {
    if (!storeReservas) {
      const reservasMod = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'reservas.js'));
      storeReservas = await reservasMod.abrir({ dir: path.join(STATE_DIR, 'agents', 'wanted-chauffeur'), log: console.log });
    }
    const vigia = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'vigia-reservas.js'));
    const r = await vigia.rodar({ store: storeReservas, log: console.log, hojeIso, estado: estadoVigiaReservas });
    estadoVigiaReservas.ultima = { em: new Date().toISOString(), pendentes: r.pendentes, avisados: r.avisados.length, falhas: r.falhas.length, anonimizadas: r.anonimizadas, ultima_falha: r.falhas.length ? `${r.falhas[0].codigo}: ${r.falhas[0].motivo}`.slice(0, 200) : null };
    estadoVigiaReservas.falhas_seguidas = r.falhas.length ? estadoVigiaReservas.falhas_seguidas + 1 : 0;
    if (r.falhas.length && estadoVigiaReservas.falhas_seguidas >= 2) upsert({ agente: 'wanted-chauffeur', regra: 'aviso_pendente_falhou', severidade: 'alta', titulo: 'Pedido de corrida parado e o aviso ao Márlon não saiu', detalhe: r.falhas.map((f) => `${f.codigo}: ${f.motivo}`).join(' · ').slice(0, 400), evidencia: [{ metrica: 'falhas', antes: '', depois: String(r.falhas.length) }] });
    return r;
  } catch (err) {
    estadoVigiaReservas.falhas_seguidas++;
    console.error('[vigia-reservas]', String(err && err.message || err));
    return null;
  } finally { vigiandoReservas = false; }
}
function startVigiaReservas() {
  if (process.env.CHAUFFEUR_VIGIA === 'off') { console.log('[rotinas] vigia das reservas desligada (CHAUFFEUR_VIGIA=off)'); return; }
  setInterval(() => { vigiarReservas().catch((err) => console.error('[vigia-reservas]', String(err && err.message || err))); }, 5 * 60_000).unref();
  setTimeout(() => { vigiarReservas().catch(() => {}); }, 60_000).unref();
  console.log(`[rotinas] vigia das reservas a cada 5 min (pedido parado ≥ ${process.env.CHAUFFEUR_PENDENTE_MIN || 30} min → aviso ao ${process.env.CHAUFFEUR_PENDENTE_PARA || 'marlon'} pela Aria${process.env.ARIA_TEAM_ALERT_SECRET ? '' : ' — SEM SEGREDO: falta ARIA_TEAM_ALERT_SECRET'})`);
}

// ---------------------------------------------------------------- vigia de comentários do Instagram (14/11)
const VIGIA_MIN = Math.max(2, Number(process.env.OLHEIRO_VIGIA_MIN) || 5);
let vigiando = false;
function estadoVigia() { try { return JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'olheiro-vigia.json'), 'utf8')); } catch { return null; } }
async function vigiarInstagram() {
  if (vigiando || rodando) return null;
  vigiando = true;
  try {
    const logFile = logDe('olheiro-vigia');
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · vigia de comentários\n`, 'utf8');
    const r = await rodarUmaVez({ job: 'olheiro-vigia', script: path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'), args: ['--comentarios'] }, logFile);
    const antes = estadoVigia() || {};
    const falhasSeguidas = r.exit === 0 ? 0 : (antes.falhas_seguidas || 0) + 1;
    const e = { em: new Date().toISOString(), exit: r.exit, ms: r.ms, falhas_seguidas: falhasSeguidas, ultima_linha: r.saida.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '', log: path.relative(STATE_DIR, logFile) };
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(path.join(STATE_DIR, 'olheiro-vigia.json'), JSON.stringify(e, null, 1), 'utf8');
    if (falhasSeguidas === 3) upsert({ agente: 'olheiro-instagram', regra: 'olheiro_vigia_falhando', severidade: 'alta', titulo: 'Vigia de comentários do Instagram falhou 3 vezes seguidas: avisos de reserva ao Julien podem não estar saindo', detalhe: `${e.ultima_linha} · log: ${e.log}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] });
    return e;
  } finally { vigiando = false; }
}
function startVigiaInstagram() {
  if (!process.env.IG_ACCESS_TOKEN) { console.log('[rotinas] vigia do Instagram desligada (sem IG_ACCESS_TOKEN)'); return; }
  setInterval(() => { vigiarInstagram().catch((err) => console.error('[olheiro-vigia]', String(err && err.message || err))); }, VIGIA_MIN * 60_000).unref();
  console.log(`[rotinas] vigia do Instagram a cada ${VIGIA_MIN} min (aviso ao ${process.env.OLHEIRO_AVISAR || 'julien'} pela Aria${process.env.ARIA_TEAM_ALERT_SECRET ? '' : ' — DESLIGADO: falta ARIA_TEAM_ALERT_SECRET'})`);
  startLeituraInstagram();
}

// ---------------------------------------------------------------- leitura da conta de hora em hora (07/12)
const LEITURA_MIN = Math.max(15, Number(process.env.OLHEIRO_CONTA_MIN) || 60);
const LEITURA_MANUAL_INTERVALO_MS = 2 * 60_000;
let lendo = false;
// Leitura em curso (15/12): o botão « Ler agora » não espera mais a leitura (ela leva mais de 2 min e o proxy do
// EasyPanel cortava a resposta aos 120 s com HTTP 502). O servidor responde na hora e o painel pergunta por este estado.
const emCurso = { rodando: false, id: null, origem: null, inicio: null };
let proximaAutomaticaEm = null;
function estadoLeitura() { try { return JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'olheiro-conta.json'), 'utf8')); } catch { return null; } }
/** Estado completo para o painel: o que está rodando agora, a última leitura gravada e a próxima automática. */
function estadoLeituraInstagram() {
  const ultima = estadoLeitura();
  return {
    ligado: !!process.env.IG_ACCESS_TOKEN, a_cada_min: LEITURA_MIN,
    rodando: emCurso.rodando, id: emCurso.id, origem: emCurso.origem, inicio: emCurso.inicio,
    // o Olheiro sai com 0 também quando a Meta recusa a chave (status sem_credencial): para o painel isso é chave recusada, não leitura
    ultima: ultima ? (() => { const semCred = ultima.exit === 0 && /sem_credencial/.test(String(ultima.ultima_linha || '')); const situacao = ultima.exit !== 0 ? 'falhou' : semCred ? 'sem_credencial' : 'concluida'; return { ...ultima, situacao, motivo: situacao === 'concluida' ? null : (String(ultima.ultima_linha || '').replace(/^Olheiro do Instagram · (sem_credencial|falhou): /, '') || `saída ${ultima.exit}`) }; })() : null,
    proxima_automatica_em: process.env.IG_ACCESS_TOKEN && proximaAutomaticaEm ? new Date(proximaAutomaticaEm).toISOString() : null,
  };
}
async function lerInstagram({ origem = 'hora', id = null } = {}) {
  if (lendo || rodando) return { ocupado: true };
  lendo = true;
  Object.assign(emCurso, { rodando: true, id: id || `L-${Date.now().toString(36)}`, origem, inicio: new Date().toISOString() });
  try {
    const logFile = logDe('olheiro-conta');
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · leitura da conta (${origem}) · ${emCurso.id}\n`, 'utf8');
    const r = await rodarUmaVez({ job: 'olheiro-conta', script: path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'), args: [] }, logFile);
    const antes = estadoLeitura() || {};
    const falhasSeguidas = r.exit === 0 ? 0 : (antes.falhas_seguidas || 0) + 1;
    const e = { em: new Date().toISOString(), id: emCurso.id, inicio: emCurso.inicio, origem, exit: r.exit, ms: r.ms, falhas_seguidas: falhasSeguidas, ultima_linha: r.saida.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '', log: path.relative(STATE_DIR, logFile) };
    fs.writeFileSync(path.join(STATE_DIR, 'olheiro-conta.json'), JSON.stringify(e, null, 1), 'utf8');
    if (falhasSeguidas === 3) upsert({ agente: 'olheiro-instagram', regra: 'olheiro_conta_falhando', severidade: 'media', titulo: 'Leitura de hora em hora do Instagram falhou 3 vezes seguidas: o Studio mostra números velhos', detalhe: `${e.ultima_linha} · log: ${e.log}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] });
    return e;
  } finally { lendo = false; Object.assign(emCurso, { rodando: false }); }
}
/**
 * Leitura pedida por uma pessoa (botão « Ler agora »). Responde NA HORA, sem esperar a Meta:
 *   { recente: true, ...ultima }      lida há menos de 2 min: os números já são os mais recentes
 *   { ocupado: true, id, inicio }     já há uma leitura rodando (da hora ou de outro clique): acompanhar pelo estado
 *   { iniciada: true, id, inicio }    começou agora, em segundo plano; o resultado vai para olheiro-conta.json
 *   { erro: 'sem_chave' }             sem IG_ACCESS_TOKEN
 */
function lerInstagramAgora() {
  if (!process.env.IG_ACCESS_TOKEN) return { erro: 'sem_chave' };
  if (lendo || rodando) return { ocupado: true, id: emCurso.id, inicio: emCurso.inicio, origem: emCurso.origem };
  const ultima = estadoLeitura();
  if (ultima && ultima.exit === 0 && Date.now() - Date.parse(ultima.em) < LEITURA_MANUAL_INTERVALO_MS) return { ...ultima, recente: true };
  const id = `L-${Date.now().toString(36)}`;
  lerInstagram({ origem: 'botao', id }).catch((err) => console.error('[olheiro-conta]', String(err && err.message || err)));
  return { iniciada: true, id, inicio: emCurso.inicio };
}
function startLeituraInstagram() {
  proximaAutomaticaEm = Date.now() + LEITURA_MIN * 60_000;
  setInterval(() => { proximaAutomaticaEm = Date.now() + LEITURA_MIN * 60_000; lerInstagram().catch((err) => console.error('[olheiro-conta]', String(err && err.message || err))); }, LEITURA_MIN * 60_000).unref();
  console.log(`[rotinas] leitura da conta do Instagram a cada ${LEITURA_MIN} min (OLHEIRO_CONTA_MIN)`);
}

// ---------------------------------------------------------------- agenda do Julien às 9:00 AM (18/11)
const AGENDA_HORA = Number(process.env.CHAUFFEUR_AGENDA_HORA || 9);
let agendando = false;
function agendaEnviadaHoje() { try { return !!JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'agents', 'wanted-chauffeur', `agenda-${hojeIso()}.json`), 'utf8')).enviado; } catch { return false; } }
async function agendaJulien() {
  if (agendando) return null;
  agendando = true;
  try {
    const logFile = logDe('agenda-julien');
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · agenda do Julien\n`, 'utf8');
    const r = await rodarUmaVez({ job: 'agenda-julien', script: path.join(AGENTS_DIR, 'wanted-chauffeur', 'agenda-run.js'), args: [] }, logFile);
    if (r.exit !== 0) upsert({ agente: 'wanted-chauffeur', regra: 'agenda_julien_falhou', severidade: 'alta', titulo: 'A agenda do dia não chegou ao Julien', detalhe: `${r.saida.split(/\r?\n/).filter(Boolean).slice(-1)[0] || ''} · log: ${path.relative(STATE_DIR, logFile)}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] });
    return r;
  } finally { agendando = false; }
}
function startAgendaJulien() {
  if (process.env.CHAUFFEUR_AGENDA !== 'on') { console.log('[rotinas] agenda do Julien desligada (CHAUFFEUR_AGENDA=off)'); return; }
  let tentativas = 0;
  setInterval(() => {
    const h = horaParis();
    if (h !== AGENDA_HORA) { tentativas = 0; return; }
    if (agendaEnviadaHoje() || tentativas >= 3) return;
    tentativas++;
    agendaJulien().catch((err) => console.error('[agenda-julien]', String(err && err.message || err)));
  }, 5 * 60_000).unref();
  const fonte = process.env.CHAUFFEUR_AGENDA_FONTE === 'planilha' ? (process.env.CHAUFFEUR_AGENDA_CSV_URL ? 'planilha' : 'planilha — SEM URL: falta CHAUFFEUR_AGENDA_CSV_URL') : 'reservas desta Central';
  console.log(`[rotinas] agenda do Julien às ${AGENDA_HORA}h Paris pela Aria (fonte: ${fonte})${process.env.ARIA_TEAM_ALERT_SECRET ? '' : ' — SEM SEGREDO: falta ARIA_TEAM_ALERT_SECRET'}`);
}

module.exports = { start, limparTravaOlheiro, executar, estado, saude, enabled, jobs, AGENTS_DIR, STATE_DIR, vigiarInstagram, lerInstagram, lerInstagramAgora, estadoLeituraInstagram, agendaJulien, vigiarReservas };

if (require.main === module) {
  const i = process.argv.indexOf('--so');
  executar({ so: i >= 0 ? process.argv[i + 1] : null }).then((e) => { console.log(JSON.stringify(e, null, 1)); process.exitCode = e.ok ? 0 : 1; });
}
