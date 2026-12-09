'use strict';
/**
 * Rotinas hospedadas (plano A1, 2026-10-22) — os agentes locais rodam DENTRO da Central, todo dia, sem notebook.
 *
 * POR QUE EXISTE
 * Até 21/10 o Guardião, o Ciclo do Cliente, a Sentinela e o Zelador só rodavam como tarefas agendadas do
 * Windows num notebook de 4 GB: morreram por falta de memória (0xC000013A, 24/09) e por "timeout expired"
 * ao ligar antes do Wi-Fi (19 e 20/10); os vigias ficaram quatro semanas calados. Aqui, o mesmo código
 * (copiado para a imagem pelo Dockerfile: /app/agents) roda num cron interno, grava no VOLUME e deixa o
 * mesmo rastro que as tarefas do Windows deixavam (logs/tarefas/<job>-<YYYYMMDD>.log), para a Sentinela
 * continuar lendo a mesma cadência.
 *
 * LIGAR: ROTINAS_ENABLED=on · ROTINAS_HORA=9 (hora local Europe/Paris, padrão 9) · DATABASE_URL_RO (twk_ro)
 *        CICLO_APROVACAO="<frase do fundador>" → o Ciclo do Cliente envia (sem ela: dry-run, nada sai)
 *        GUARDIAO_CANARIO="Paris,Athens,Marrakech" · GUARDIAO_MAX_EMAILS=20 → o portão do Guardião (nunca envia:
 *        só registra o lote em aprovacoes.jsonl; o envio exige run.js --apply --aprovacao <APR-id>)
 *        EMAIL_WEBHOOK_URL/EMAIL_WEBHOOK_TOKEN já existem para o Despacho — o Ciclo usa os mesmos.
 *
 * O QUE RODA, EM SEQUÊNCIA (cada job é um processo filho, com TWK_STATE_ROOT=STATE_DIR):
 *   1. guardiao-reserva  run.js --gate [--canario … --max-emails N]
 *   2. ciclo-cliente     run.js [--apply --aprovacao "…"]
 *   3. sentinela-silencio verificar.js --relato
 *   4. zelador-privilegios verificar.js --relato
 * Nova tentativa em falha transitória (saída ≠ 0 com "timeout"/rede no log): 3 vezes (0, 10 min, 30 min),
 * além das 3 tentativas de conexão internas de cada agente. Falhou nas 3: Ação "rotina_falhou" na Central.
 * Depois dos jobs: os relatos da Sentinela e do Zelador vão para STATE_DIR/relatos/<dia>/ (formato da Regência)
 * e o instantâneo do Guardião é exportado para STATE_DIR/guardiao-sincronizado.json — o mesmo arquivo que o
 * push-state.ps1 mandaria, agora gerado no lugar (A3: uma origem para cada número).
 *
 * Estado: STATE_DIR/rotinas.json (última rodada, por job) — o /health mostra; /api/rotinas/run dispara à mão.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const STATE_DIR = path.resolve(process.env.STATE_DIR || path.join(__dirname, 'state'));
const AGENTS_DIR = path.resolve(process.env.TWK_AGENTS_DIR || path.join(__dirname, '..', 'agents'));
const HORA = Number(process.env.ROTINAS_HORA || 9);
const ESPERAS_MS = (process.env.ROTINAS_RETRY_MS || '0,600000,1800000').split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x >= 0);
const LIMITE_JOB_MS = Number(process.env.ROTINAS_JOB_TIMEOUT_MS || 20 * 60_000);

let sentinels = null; try { sentinels = require('./sentinels.js'); } catch { /* sem fila de ações */ }
let guardiaoAdaptador = null; try { guardiaoAdaptador = require('./guardiao.js'); } catch { /* sem adaptador */ }

const hojeIso = () => new Date().toISOString().slice(0, 10);
const diaCompacto = () => hojeIso().replace(/-/g, '');
const horaParis = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).format(new Date()));
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function enabled() { return (process.env.ROTINAS_ENABLED || 'off') === 'on'; }

function jobs() {
  // ADR-019 (2026-10-28): com GUARDIAO_AUTONOMO=on e o canal de e-mail, o degrau 1 sai sozinho (--apply --autonomo);
  // sem isso, continua no portão (cartão de aprovação na Central).
  const emailOk = (process.env.N8N_MAESTRO_EMAIL_URL || process.env.EMAIL_WEBHOOK_URL) && (process.env.N8N_MAESTRO_EMAIL_TOKEN || process.env.EMAIL_WEBHOOK_TOKEN);
  const guardiaoArgs = process.env.GUARDIAO_AUTONOMO === 'on' && emailOk ? ['--apply', '--autonomo'] : ['--gate'];
  if (process.env.GUARDIAO_CANARIO) guardiaoArgs.push('--canario', process.env.GUARDIAO_CANARIO);
  if (process.env.GUARDIAO_MAX_EMAILS) guardiaoArgs.push('--max-emails', String(process.env.GUARDIAO_MAX_EMAILS));
  const cicloArgs = [];
  if (process.env.CICLO_APROVACAO && process.env.CICLO_APROVACAO.length >= 10) cicloArgs.push('--apply', '--aprovacao', process.env.CICLO_APROVACAO);
  return [
    { job: 'guardiao-gate', script: path.join(AGENTS_DIR, 'guardiao-reserva', 'run.js'), args: guardiaoArgs },
    { job: 'ciclo-cliente', script: path.join(AGENTS_DIR, 'ciclo-cliente', 'run.js'), args: cicloArgs },
    // ADR-018: pedidos de remoção — carta de retenção, decisão da casa ou prazo de 48 h, exclusão autônoma.
    // Só age de verdade com o canal de e-mail (EMAIL_WEBHOOK_URL) e a porta única (TWK_DBA_URL); sem eles, dry-run.
    { job: 'retencao', script: path.join(AGENTS_DIR, 'maestro-atendimento', 'retencao-run.js'), args: process.env.EMAIL_WEBHOOK_URL && process.env.TWK_DBA_URL ? ['--apply'] : [] },
    { job: 'sentinela', script: path.join(AGENTS_DIR, 'sentinela-silencio', 'verificar.js'), args: ['--relato'], relato: ['sentinela-silencio', 'sentinela-silencio.json'] },
    { job: 'zelador', script: path.join(AGENTS_DIR, 'zelador-privilegios', 'verificar.js'), args: ['--relato'], relato: ['zelador-privilegios', 'zelador-privilegios.json'] },
    // Olheiro do Instagram (14/11): lê a conta do @wantedchauffeur pela API oficial, só leitura. Entra quando a chave
    // existe no ambiente (IG_ACCESS_TOKEN + IG_USER_ID); sem ela não roda, e o coletor da Regência declara a lacuna.
    // Estúdio Viral (19/11): o pacote de conteúdo do dia (3 Reels medidos) para o Julien. Entra com ESTUDIO_VIRAL=on e a chave da
    // Anthropic no ambiente; --avisar manda ao Julien UMA linha com o link assinado (exige o segredo da Aria e CHAUFFEUR_CONFIRMA_URL).
    ...(process.env.ESTUDIO_VIRAL === 'on' && process.env.ANTHROPIC_API_KEY ? [{ job: 'estudio-viral', script: path.join(AGENTS_DIR, 'estudio-viral', 'run.js'), args: ['--relato', ...(process.env.ESTUDIO_AVISAR === 'on' ? ['--avisar'] : [])], relato: ['estudio-viral', 'estudio-viral.json'] }] : []),
    ...(process.env.IG_ACCESS_TOKEN ? [{ job: 'olheiro-instagram', script: path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'), args: ['--relato'], relato: ['olheiro-instagram', 'olheiro-instagram.json'] }] : []),
  ];
}

const transitorio = (saida) => /timeout|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|conexão read-only falhou|Connection terminated/i.test(saida);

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

async function rodarJob(j) {
  const logDir = path.join(STATE_DIR, 'logs', 'tarefas');
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, `${j.job}-${diaCompacto()}.log`);
  let ultimo = null;
  for (let i = 0; i < ESPERAS_MS.length; i++) {
    if (ESPERAS_MS[i] > 0) await dormir(ESPERAS_MS[i]);
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · ${j.job} · tentativa ${i + 1}/${ESPERAS_MS.length} · ${path.basename(j.script)} ${j.args.join(' ')}\n`, 'utf8');
    ultimo = await rodarUmaVez(j, logFile);
    // `modo` diz se o job agiu de verdade ou só ensaiou — visível no /health e em GET /api/rotinas, sem abrir o log do container.
    if (ultimo.ok) return { job: j.job, ok: true, exit: 0, ms: ultimo.ms, tentativas: i + 1, modo: j.relato ? 'vigia' : j.args.includes('--apply') ? 'real' : j.args.includes('--gate') ? 'portao' : 'ensaio', log: path.relative(STATE_DIR, logFile) };
    // Vigias (Sentinela, Zelador) saem com 1 quando há achado CRÍTICO — o relato foi gravado; isso é
    // sinal, não falha da rotina. Falha de verdade é 2+ (exceção) ou processo que não iniciou.
    if (j.relato && ultimo.exit === 1) return { job: j.job, ok: true, exit: 1, achados_criticos: true, ms: ultimo.ms, tentativas: i + 1, log: path.relative(STATE_DIR, logFile) };
    if (!transitorio(ultimo.saida)) break; // erro de lógica: repetir não ajuda, e o log diz o porquê
  }
  return { job: j.job, ok: false, exit: ultimo ? ultimo.exit : null, ms: ultimo ? ultimo.ms : 0, tentativas: Math.min(ESPERAS_MS.length, 3), log: path.relative(STATE_DIR, logFile), erro: (ultimo ? ultimo.saida : '').split(/\r?\n/).filter(Boolean).slice(-3).join(' | ').slice(0, 300) };
}

/** Relatos da Sentinela e do Zelador no formato da Regência (STATE_DIR/relatos/<dia>/<agente>.json). */
function publicarRelato(j) {
  if (!j.relato) return;
  const [pasta, nome] = j.relato;
  const origem = path.join(STATE_DIR, 'agents', pasta, `relato-${hojeIso()}.json`);
  if (!fs.existsSync(origem)) return;
  const destino = path.join(STATE_DIR, 'relatos', hojeIso(), nome);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(origem, destino);
}

/** Instantâneo do Guardião no lugar do push-state (A3). */
function exportarGuardiao() {
  if (!guardiaoAdaptador || typeof guardiaoAdaptador.exportar !== 'function') return false;
  try {
    const p = guardiaoAdaptador.exportar();
    if (!p) return false;
    fs.writeFileSync(path.join(STATE_DIR, guardiaoAdaptador.ARQ_SINC || 'guardiao-sincronizado.json'), JSON.stringify(p), 'utf8');
    return true;
  } catch { return false; }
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
      resultados.push(r);
      try { publicarRelato(j); } catch { /* relato opcional */ }
      if (!r.ok && sentinels) {
        try { sentinels.upsert(STATE_DIR, { origem: 'vigia', agente: 'orquestrador', regra: `rotina_falhou.${j.job}`, severidade: j.job === 'guardiao-gate' || j.job === 'ciclo-cliente' ? 'critica' : 'alta', titulo: `Rotina hospedada "${j.job}" falhou ${r.tentativas} vez(es)`, detalhe: `${r.erro || 'sem saída'} · log: ${r.log}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] }); } catch { /* fila indisponível */ }
      }
    }
    const guardiaoExportado = exportarGuardiao();
    // ADR-021: depois dos jobs, o Zelador de Ações fecha o que já não faz sentido continuar aberto (cartões vencidos,
    // ações repetidas ou estagnadas). Nunca aprova nada. Falha dele não derruba a rodada: vira linha no estado.
    let zeladorAcoes = null;
    if (!opts.so) { try { zeladorAcoes = require('./zelador-acoes.js').aplicar(STATE_DIR); console.log(`[rotinas] zelador de ações: ${zeladorAcoes.aprovacoes_negadas} aprovação(ões) negada(s), ${zeladorAcoes.acoes_descartadas} ação(ões) descartada(s)`); } catch (e) { zeladorAcoes = { erro: String(e && e.message || e).slice(0, 200) }; console.error('[rotinas] zelador de ações falhou:', zeladorAcoes.erro); } }
    const estado = { dia: hojeIso(), rodou_em: new Date(t0).toISOString(), duracao_s: Math.round((Date.now() - t0) / 1000), ok: resultados.every((r) => r.ok), jobs: resultados, guardiao_exportado: guardiaoExportado, zelador_acoes: zeladorAcoes };
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(path.join(STATE_DIR, 'rotinas.json'), JSON.stringify(estado, null, 1), 'utf8');
    return estado;
  } finally { rodando = false; }
}

function estado() {
  try { return JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'rotinas.json'), 'utf8')); } catch { return null; }
}

/** Resumo para o /health: ligado? última rodada? tudo verde? */
function saude() {
  if (!enabled()) return { ligado: false, aviso: 'ROTINAS_ENABLED=off — Guardião, Ciclo, Sentinela e Zelador dependem das tarefas do Windows' };
  const e = estado();
  const agentes = fs.existsSync(AGENTS_DIR);
  if (!agentes) return { ligado: true, erro: `pasta de agentes ausente (${AGENTS_DIR}) — Dockerfile precisa copiar orchestrator/agents` };
  if (!e) return { ligado: true, hora_paris: HORA, ultima: null, aviso: 'ainda não rodou neste container' };
  return {
    ligado: true, hora_paris: HORA, ultima: e.dia, ok: e.ok,
    jobs: e.jobs.map((j) => `${j.job}:${j.ok ? 'ok' : 'FALHOU'}${j.modo ? ':' + j.modo : ''}`),
    guardiao_exportado: e.guardiao_exportado,
    zelador_acoes: (() => { try { const z = require('./zelador-acoes.js').ultimo(STATE_DIR); return z ? { em: z.em, aprovacoes_negadas: z.aprovacoes_negadas, acoes_descartadas: z.acoes_descartadas } : null; } catch { return null; } })(),
    vigia_instagram: process.env.IG_ACCESS_TOKEN ? { a_cada_min: VIGIA_MIN, aviso_ligado: !!process.env.ARIA_TEAM_ALERT_SECRET, ultima: estadoVigia() } : null,
    leitura_instagram: process.env.IG_ACCESS_TOKEN ? { a_cada_min: LEITURA_MIN, ultima: estadoLeitura() } : null,
    vigia_reservas: process.env.CHAUFFEUR_VIGIA === 'off' ? null : { a_cada_min: 5, pendente_min: Number(process.env.CHAUFFEUR_PENDENTE_MIN || 30), aviso_ligado: !!process.env.ARIA_TEAM_ALERT_SECRET, ultima: estadoVigiaReservas.ultima, falhas_seguidas: estadoVigiaReservas.falhas_seguidas },
    agenda_julien: process.env.CHAUFFEUR_AGENDA === 'on' ? { hora_paris: AGENDA_HORA, fonte: process.env.CHAUFFEUR_AGENDA_FONTE === 'planilha' ? 'planilha' : 'reservas', enviada_hoje: agendaEnviadaHoje() } : null,
    // O que falta no ambiente para cada job agir de verdade (nomes de variáveis, nunca valores).
    faltam: [
      ...(process.env.CICLO_APROVACAO ? [] : ['CICLO_APROVACAO (Ciclo do Cliente em ensaio)']),
      ...(process.env.GUARDIAO_AUTONOMO === 'on' ? [] : ['GUARDIAO_AUTONOMO=on (Guardião só no portão — ADR-019)']),
      ...(process.env.EMAIL_WEBHOOK_URL ? [] : ['EMAIL_WEBHOOK_URL (retenção em ensaio)']),
      ...(process.env.TWK_DBA_URL ? [] : ['TWK_DBA_URL (retenção em ensaio)']),
      ...(process.env.DATABASE_URL_RO ? [] : ['DATABASE_URL_RO (nenhum job lê o banco)']),
    ],
  };
}

function start() {
  if (!enabled()) { console.log('[rotinas] desligadas (ROTINAS_ENABLED=off)'); return; }
  if (!fs.existsSync(AGENTS_DIR)) { console.error(`[rotinas] pasta de agentes ausente: ${AGENTS_DIR} — nada vai rodar`); return; }
  let ultimoDia = (estado() || {}).dia || null;
  setInterval(() => {
    if (horaParis() === HORA && ultimoDia !== hojeIso() && !rodando) {
      ultimoDia = hojeIso();
      executar().then((e) => console.log(`[rotinas] ${e.dia}: ${e.jobs.map((j) => `${j.job}=${j.ok ? 'ok' : 'FALHOU'}`).join(' · ')} · ${e.duracao_s}s`)).catch((err) => console.error('[rotinas]', String(err && err.message || err)));
    }
    // Falhar alto: 2 h depois da hora marcada sem rodada do dia → Ação na Central.
    if (horaParis() > HORA + 2 && (estado() || {}).dia !== hojeIso() && sentinels) {
      try { sentinels.upsert(STATE_DIR, { origem: 'vigia', agente: 'orquestrador', regra: 'rotinas_nao_rodaram', severidade: 'alta', titulo: 'Rotinas hospedadas de hoje não rodaram', detalhe: `ROTINAS_HORA=${HORA} (Paris); sem rotinas.json de ${hojeIso()}`, evidencia: [] }); } catch { /* fila */ }
    }
  }, 5 * 60_000).unref();
  console.log(`[rotinas] ligadas: Guardião (gate), Ciclo do Cliente${process.env.CICLO_APROVACAO ? ' (envio aprovado)' : ' (dry-run)'}, Sentinela e Zelador às ${HORA}h Paris · agentes em ${AGENTS_DIR}`);
  startVigiaInstagram();
  startAgendaJulien();
  startVigiaReservas();
}

// ---------------------------------------------------------------- vigia das reservas do Wanted Chauffeur (19/11)
// A cada 5 min: reserva parada em `pedido` há 30 min (CHAUFFEUR_PENDENTE_MIN) → um aviso ao Márlon pela Aria; uma vez por
// dia, anonimiza reservas com mais de 365 dias. Mesmo armazém da Central (agents/wanted-chauffeur/reservas.js).
// Desliga com CHAUFFEUR_VIGIA=off. Sem ARIA_TEAM_ALERT_SECRET, só anonimiza e o /health diz.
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
    if (r.falhas.length && sentinels && estadoVigiaReservas.falhas_seguidas >= 2) {
      try { sentinels.upsert(STATE_DIR, { origem: 'vigia', agente: 'wanted-chauffeur', regra: 'aviso_pendente_falhou', severidade: 'alta', titulo: 'Pedido de corrida parado e o aviso ao Márlon não saiu', detalhe: r.falhas.map((f) => `${f.codigo}: ${f.motivo}`).join(' · ').slice(0, 400), evidencia: [{ metrica: 'falhas', antes: '', depois: String(r.falhas.length) }] }); } catch { /* fila */ }
    }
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
  setTimeout(() => { vigiarReservas().catch(() => {}); }, 60_000).unref(); // primeira passada 1 min após subir
  console.log(`[rotinas] vigia das reservas a cada 5 min (pedido parado ≥ ${process.env.CHAUFFEUR_PENDENTE_MIN || 30} min → aviso ao ${process.env.CHAUFFEUR_PENDENTE_PARA || 'marlon'} pela Aria${process.env.ARIA_TEAM_ALERT_SECRET ? '' : ' — SEM SEGREDO: falta ARIA_TEAM_ALERT_SECRET'})`);
}

// ---------------------------------------------------------------- vigia de comentários do Instagram (14/11)
// Pedido de reserva num post do @wantedchauffeur sem resposta há 30 min → a Aria avisa o Julien no WhatsApp.
// Uma leitura por dia não chega a 30 min: esta vigia curta roda a cada OLHEIRO_VIGIA_MIN minutos (padrão 5).
const VIGIA_MIN = Math.max(2, Number(process.env.OLHEIRO_VIGIA_MIN) || 5);
let vigiando = false;
function estadoVigia() { try { return JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'olheiro-vigia.json'), 'utf8')); } catch { return null; } }
async function vigiarInstagram() {
  if (vigiando || rodando) return null;
  vigiando = true;
  try {
    const logDir = path.join(STATE_DIR, 'logs', 'tarefas');
    fs.mkdirSync(logDir, { recursive: true });
    const logFile = path.join(logDir, `olheiro-vigia-${diaCompacto()}.log`);
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · vigia de comentários\n`, 'utf8');
    const r = await rodarUmaVez({ job: 'olheiro-vigia', script: path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'), args: ['--comentarios'] }, logFile);
    const antes = estadoVigia() || {};
    // exit 1 = rodou, mas algum aviso ao Julien não saiu (tenta de novo na próxima); 2+ = a vigia falhou.
    const falhasSeguidas = r.exit === 0 ? 0 : (antes.falhas_seguidas || 0) + 1;
    const e = { em: new Date().toISOString(), exit: r.exit, ms: r.ms, falhas_seguidas: falhasSeguidas, ultima_linha: r.saida.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '', log: path.relative(STATE_DIR, logFile) };
    fs.writeFileSync(path.join(STATE_DIR, 'olheiro-vigia.json'), JSON.stringify(e, null, 1), 'utf8');
    if (falhasSeguidas === 3 && sentinels) {
      try { sentinels.upsert(STATE_DIR, { origem: 'vigia', agente: 'olheiro-instagram', regra: 'olheiro_vigia_falhando', severidade: 'alta', titulo: 'Vigia de comentários do Instagram falhou 3 vezes seguidas: avisos de reserva ao Julien podem não estar saindo', detalhe: `${e.ultima_linha} · log: ${e.log}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] }); } catch { /* fila */ }
    }
    return e;
  } finally { vigiando = false; }
}
// ---------------------------------------------------------------- agenda do Julien às 9:00 AM (18/11)
// Lê a planilha de clientes e pede à Aria a agenda do dia no WhatsApp do Julien. Horário próprio (CHAUFFEUR_AGENDA_HORA,
// padrão 9 Paris), para não esperar o Guardião e o Ciclo terminarem. Ligada só com CHAUFFEUR_AGENDA=on; o script
// decide o resto (planilha, segredo, 1 envio por dia). Estado em STATE_DIR/agents/wanted-chauffeur/agenda-<dia>.json.
const AGENDA_HORA = Number(process.env.CHAUFFEUR_AGENDA_HORA || 9);
let agendando = false;
function agendaEnviadaHoje() { try { return !!JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'agents', 'wanted-chauffeur', `agenda-${hojeIso()}.json`), 'utf8')).enviado; } catch { return false; } }
async function agendaJulien() {
  if (agendando) return null;
  agendando = true;
  try {
    const logDir = path.join(STATE_DIR, 'logs', 'tarefas');
    fs.mkdirSync(logDir, { recursive: true });
    const logFile = path.join(logDir, `agenda-julien-${diaCompacto()}.log`);
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · agenda do Julien\n`, 'utf8');
    const r = await rodarUmaVez({ job: 'agenda-julien', script: path.join(AGENTS_DIR, 'wanted-chauffeur', 'agenda-run.js'), args: [] }, logFile);
    if (r.exit !== 0 && sentinels) {
      try { sentinels.upsert(STATE_DIR, { origem: 'vigia', agente: 'wanted-chauffeur', regra: 'agenda_julien_falhou', severidade: 'alta', titulo: 'A agenda do dia não chegou ao Julien', detalhe: `${r.saida.split(/\r?\n/).filter(Boolean).slice(-1)[0] || ''} · log: ${path.relative(STATE_DIR, logFile)}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] }); } catch { /* fila */ }
    }
    return r;
  } finally { agendando = false; }
}
function startAgendaJulien() {
  if (process.env.CHAUFFEUR_AGENDA !== 'on') { console.log('[rotinas] agenda do Julien desligada (CHAUFFEUR_AGENDA=off)'); return; }
  let tentativas = 0;
  setInterval(() => {
    const h = horaParis();
    if (h !== AGENDA_HORA) { tentativas = 0; return; }
    if (agendaEnviadaHoje() || tentativas >= 3) return; // 3 tentativas na hora marcada (planilha fora do ar, Aria lenta); depois a Ação na Central avisa
    tentativas++;
    agendaJulien().catch((err) => console.error('[agenda-julien]', String(err && err.message || err)));
  }, 5 * 60_000).unref();
  const fonte = process.env.CHAUFFEUR_AGENDA_FONTE === 'planilha' ? (process.env.CHAUFFEUR_AGENDA_CSV_URL ? 'planilha' : 'planilha — SEM URL: falta CHAUFFEUR_AGENDA_CSV_URL') : 'reservas da Central';
  console.log(`[rotinas] agenda do Julien às ${AGENDA_HORA}h Paris pela Aria (fonte: ${fonte})${process.env.ARIA_TEAM_ALERT_SECRET ? '' : ' — SEM SEGREDO: falta ARIA_TEAM_ALERT_SECRET'}`);
}
function startVigiaInstagram() {
  if (!process.env.IG_ACCESS_TOKEN) { console.log('[rotinas] vigia do Instagram desligada (sem IG_ACCESS_TOKEN)'); return; }
  setInterval(() => { vigiarInstagram().catch((err) => console.error('[olheiro-vigia]', String(err && err.message || err))); }, VIGIA_MIN * 60_000).unref();
  console.log(`[rotinas] vigia do Instagram a cada ${VIGIA_MIN} min (aviso ao ${process.env.OLHEIRO_AVISAR || 'julien'} pela Aria${process.env.ARIA_TEAM_ALERT_SECRET ? '' : ' — DESLIGADO: falta ARIA_TEAM_ALERT_SECRET'})`);
  startLeituraInstagram();
}

// ---------------------------------------------------------------- leitura da conta do Instagram de hora em hora (07/12)
// A rotina das 9h continua sendo a leitura com relato ao MAESTRO. Esta aqui é a mesma leitura, sem relato, a cada
// OLHEIRO_CONTA_MIN minutos (padrão 60, mínimo 15), para o Studio mostrar seguidores e visualizações com atraso de
// no máximo uma hora. O botão « Ler agora » do Studio chama `lerInstagramAgora` (teto: uma leitura a cada 2 min).
const LEITURA_MIN = Math.max(15, Number(process.env.OLHEIRO_CONTA_MIN) || 60);
const LEITURA_MANUAL_INTERVALO_MS = 2 * 60_000;
let lendo = false;
function estadoLeitura() { try { return JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'olheiro-conta.json'), 'utf8')); } catch { return null; } }
async function lerInstagram({ origem = 'hora' } = {}) {
  if (lendo || rodando) return { ocupado: true };
  lendo = true;
  try {
    const logDir = path.join(STATE_DIR, 'logs', 'tarefas');
    fs.mkdirSync(logDir, { recursive: true });
    const logFile = path.join(logDir, `olheiro-conta-${diaCompacto()}.log`);
    fs.appendFileSync(logFile, `\n=== ${new Date().toISOString()} · leitura da conta (${origem})\n`, 'utf8');
    const r = await rodarUmaVez({ job: 'olheiro-conta', script: path.join(AGENTS_DIR, 'olheiro-instagram', 'run.js'), args: [] }, logFile);
    const antes = estadoLeitura() || {};
    const falhasSeguidas = r.exit === 0 ? 0 : (antes.falhas_seguidas || 0) + 1;
    const e = { em: new Date().toISOString(), origem, exit: r.exit, ms: r.ms, falhas_seguidas: falhasSeguidas, ultima_linha: r.saida.split(/\r?\n/).filter(Boolean).slice(-1)[0] || '', log: path.relative(STATE_DIR, logFile) };
    fs.writeFileSync(path.join(STATE_DIR, 'olheiro-conta.json'), JSON.stringify(e, null, 1), 'utf8');
    if (falhasSeguidas === 3 && sentinels) {
      try { sentinels.upsert(STATE_DIR, { origem: 'vigia', agente: 'olheiro-instagram', regra: 'olheiro_conta_falhando', severidade: 'media', titulo: 'Leitura de hora em hora do Instagram falhou 3 vezes seguidas: o Studio mostra números velhos', detalhe: `${e.ultima_linha} · log: ${e.log}`, evidencia: [{ metrica: 'exit', antes: '', depois: String(r.exit) }] }); } catch { /* fila */ }
    }
    return e;
  } finally { lendo = false; }
}
/** Leitura pedida por uma pessoa (botão do Studio). Dentro de 2 min da última, devolve a última sem ir à Meta. */
async function lerInstagramAgora() {
  if (!process.env.IG_ACCESS_TOKEN) return { erro: 'sem_chave' };
  const ultima = estadoLeitura();
  if (ultima && ultima.exit === 0 && Date.now() - Date.parse(ultima.em) < LEITURA_MANUAL_INTERVALO_MS) return { ...ultima, recente: true };
  const e = await lerInstagram({ origem: 'botao' });
  if (e.ocupado) return { erro: 'ocupado' };
  return e;
}
function startLeituraInstagram() {
  setInterval(() => { lerInstagram().catch((err) => console.error('[olheiro-conta]', String(err && err.message || err))); }, LEITURA_MIN * 60_000).unref();
  console.log(`[rotinas] leitura da conta do Instagram a cada ${LEITURA_MIN} min (OLHEIRO_CONTA_MIN)`);
}

module.exports = { start, executar, estado, saude, enabled, jobs, AGENTS_DIR, vigiarInstagram, lerInstagram, lerInstagramAgora, agendaJulien, vigiarReservas };

if (require.main === module) {
  // Execução manual (local ou dentro do container): node rotinas.js [--so <job>]
  const i = process.argv.indexOf('--so');
  executar({ so: i >= 0 ? process.argv[i + 1] : null }).then((e) => { console.log(JSON.stringify(e, null, 1)); process.exitCode = e.ok ? 0 : 1; });
}
