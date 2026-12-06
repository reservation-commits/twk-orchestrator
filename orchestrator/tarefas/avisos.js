'use strict';
/**
 * COMPASSO Tarefas · avisos à EQUIPE pelo WhatsApp (1.3.0, 4/12/2026, decisão do Márlon).
 *
 * Princípio: o COMPASSO só manda mensagem para Márlon, Lucas e Julien — nunca para casa, cliente ou hotel. O canal é o
 * alerta à equipe da Aria (POST /webhook/alerta-equipe, template twk_team_alert): o COMPASSO manda o NOME da pessoa e
 * um texto de uma linha; a Aria conhece os números (TEAM_ALERT_WHATSAPP) e tem o próprio teto por pessoa e por hora.
 *
 * Três avisos, e só estes:
 *   1. O dia, uma vez por dia, à hora de Paris configurada (padrão 8:00 AM): o que está atrasado, para cobrar, para hoje.
 *   2. Te passaram um card (criado para você por outra pessoa, ou o dono mudou para você).
 *   3. Te mencionaram num comentário (@nome).
 *
 * Cada pessoa pode desligar os avisos no próprio app (Hoje › avisos) ou pelo conector; a preferência fica em
 * state/avisos.json. Com TAREFAS_AVISO diferente de "on", ou sem ARIA_URL e ARIA_TEAM_ALERT_SECRET, nada sai.
 * Idioma: julien recebe em francês; os demais em português. Texto de uma linha, até 300 caracteres (limite da Aria).
 */
const fs = require('node:fs');
const path = require('node:path');

const PESSOAS = ['marlon', 'lucas', 'julien'];
const IDIOMA = { marlon: 'pt', lucas: 'pt', julien: 'fr' };
const NOME = { marlon: 'Márlon', lucas: 'Lucas', julien: 'Julien' };
const MAX = 300;

const umaLinha = (s) => String(s || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
const corta = (s, n) => { s = umaLinha(s); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };
const diaCurto = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');

const T = {
  pt: {
    dia: (d) => `Seu dia ${diaCurto(d)}`,
    agora: 'agora', cobrar: 'cobrar', hoje: 'hoje', andamento: 'em andamento', atrasados: 'atrasados', total: 'abertos',
    vazio: 'Nenhuma tarefa aberta para você hoje. Para criar uma, escreva no chat do Claude ou no COMPASSO.',
    parar: 'Para parar estes avisos: COMPASSO › Hoje › desligar avisos.',
    passaram: (quem, titulo, venc) => `${quem} te passou: ${titulo}${venc ? ` (até ${diaCurto(venc)})` : ''}.`,
    mencao: (quem, titulo, texto) => `${quem} te mencionou em "${titulo}": ${texto}`,
  },
  fr: {
    dia: (d) => `Ta journée du ${diaCurto(d)}`,
    agora: 'maintenant', cobrar: 'à relancer', hoje: "aujourd'hui", andamento: 'en cours', atrasados: 'en retard', total: 'ouvertes',
    vazio: "Tu n'as pas encore de tâche dans COMPASSO. Tu peux en ajouter directement depuis le chat Claude, et je te les rappelle chaque matin.",
    parar: "Pour arrêter ces messages : COMPASSO › Aujourd'hui › désactiver les avis.",
    passaram: (quem, titulo, venc) => `${quem} t'a confié : ${titulo}${venc ? ` (pour le ${diaCurto(venc)})` : ''}.`,
    mencao: (quem, titulo, texto) => `${quem} t'a mentionné dans « ${titulo} » : ${texto}`,
  },
};

const idiomaDe = (pessoa) => IDIOMA[pessoa] || 'pt';
const nomeDe = (id) => NOME[String(id || '').split(' ')[0]] || String(id || '').split(' ')[0] || '—';

/** O resumo do dia de uma pessoa, em uma linha de até 300 caracteres. `foco` é o que nucleo.foco devolve para ela. */
function montarResumo({ pessoa, foco, dia }) {
  const L = T[idiomaDe(pessoa)];
  const atrasadas = foco.agora.filter((t) => t.vence_em && t.vence_em < dia).length;
  if (!foco.total) return corta(`${L.vazio} ${L.parar}`, MAX);
  const nomes = (lista) => lista.slice(0, 2).map((t) => corta(t.titulo, 36)).join('; ');
  const partes = [];
  if (foco.agora.length) partes.push(`${L.agora} ${foco.agora.length}: ${nomes(foco.agora)}`);
  if (foco.cobrar.length) partes.push(`${L.cobrar} ${foco.cobrar.length}: ${nomes(foco.cobrar)}`);
  if (foco.hoje.length) partes.push(`${L.hoje} ${foco.hoje.length}`);
  if (foco.andamento.length) partes.push(`${L.andamento} ${foco.andamento.length}`);
  if (atrasadas) partes.push(`${L.atrasados} ${atrasadas}`);
  partes.push(`${L.total} ${foco.total}`);
  let texto = `${L.dia(dia)} · ${partes.join(' · ')}. ${L.parar}`;
  if (texto.length > MAX) {
    // Cabe sempre: tira os títulos, depois o rodapé.
    const curtas = [];
    if (foco.agora.length) curtas.push(`${L.agora} ${foco.agora.length}`);
    if (foco.cobrar.length) curtas.push(`${L.cobrar} ${foco.cobrar.length}`);
    if (foco.hoje.length) curtas.push(`${L.hoje} ${foco.hoje.length}`);
    if (foco.andamento.length) curtas.push(`${L.andamento} ${foco.andamento.length}`);
    if (atrasadas) curtas.push(`${L.atrasados} ${atrasadas}`);
    curtas.push(`${L.total} ${foco.total}`);
    texto = `${L.dia(dia)} · ${curtas.join(' · ')}. ${L.parar}`;
    if (texto.length > MAX) texto = corta(`${L.dia(dia)} · ${curtas.join(' · ')}.`, MAX);
  }
  return texto;
}

/**
 * A partir de uma mudança do livro (o que db.assinar entrega), os avisos a mandar: [{ para, texto, evento }].
 * Só para quem não foi o autor. Card criado para alguém, dono trocado, menção em comentário.
 */
function avisosDaMudanca(m) {
  const autor = String(m.quem || '').split(' ')[0];
  const t = m.tarefa; const saida = [];
  if (!t) return saida;
  const passou = (para) => {
    if (!PESSOAS.includes(para) || para === autor) return;
    const L = T[idiomaDe(para)];
    saida.push({ para, texto: corta(L.passaram(nomeDe(m.quem), t.titulo, t.vence_em), MAX), evento: `compasso:card:${t.id}:${para}` });
  };
  if (m.tipo === 'criada') passou(t.dono);
  else if ((m.tipo === 'atualizada' || m.tipo === 'estado') && m.mudou && m.mudou.dono) passou(t.dono);
  if (m.tipo === 'comentario' && Array.isArray(m.mencoes)) {
    for (const para of m.mencoes) {
      if (!PESSOAS.includes(para) || para === autor) continue;
      const L = T[idiomaDe(para)];
      const ultimo = (t.comentarios || [])[t.comentarios.length - 1];
      saida.push({ para, texto: corta(L.mencao(nomeDe(m.quem), corta(t.titulo, 60), ultimo ? ultimo.texto : ''), MAX), evento: `compasso:mencao:${t.id}:${m.seq || Date.now()}:${para}` });
    }
  }
  return saida;
}

function horaParis(agora, fuso) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: fuso, hour: 'numeric', hour12: false }).formatToParts(agora);
  return Number((p.find((x) => x.type === 'hour') || {}).value || 0) % 24;
}

/**
 * O avisador: preferências por pessoa, envio pela Aria, o dia uma vez por dia, e a reação às mudanças do livro.
 * `db` precisa de listar(); `store` de hoje(), FUSO e nucleo.foco; `fetchImpl` é trocável nos testes.
 */
function criarAvisador({ db, store, stateDir, env = process.env, fetchImpl = globalThis.fetch, agora = () => new Date(), log = console.log, auditar = () => {} }) {
  const F = path.join(stateDir, 'avisos.json');
  const ariaUrl = String(env.ARIA_URL || '').replace(/\/+$/, '');
  const segredo = String(env.ARIA_TEAM_ALERT_SECRET || '');
  const chave = String(env.TAREFAS_AVISO || '').toLowerCase() === 'on';
  const HORA = Math.min(23, Math.max(0, Number(env.TAREFAS_AVISO_HORA || 8)));
  const permitidas = String(env.TAREFAS_AVISO_PESSOAS || PESSOAS.join(',')).split(',').map((s) => s.trim().toLowerCase()).filter((s) => PESSOAS.includes(s));
  let estado = { pessoas: {}, enviados: {} };
  try { estado = { ...estado, ...JSON.parse(fs.readFileSync(F, 'utf8')) }; } catch { /* primeiro uso */ }
  const gravar = () => { try { fs.mkdirSync(stateDir, { recursive: true }); const tmp = `${F}.tmp`; fs.writeFileSync(tmp, JSON.stringify(estado, null, 2)); fs.renameSync(tmp, F); } catch (e) { log(`[avisos] não gravou avisos.json: ${e.message}`); } };

  const ligado = () => chave && !!ariaUrl && !!segredo;
  const motivoDesligado = () => (!chave ? 'TAREFAS_AVISO não é on' : !ariaUrl ? 'ARIA_URL ausente' : !segredo ? 'ARIA_TEAM_ALERT_SECRET ausente' : null);
  const pessoaLigada = (p) => permitidas.includes(p) && (estado.pessoas[p] ? estado.pessoas[p].ligado !== false : true);

  function definir(pessoa, ligada, por) {
    if (!PESSOAS.includes(pessoa)) throw new Error('pessoa desconhecida');
    estado.pessoas[pessoa] = { ligado: !!ligada, mudado_em: agora().toISOString(), por: String(por || pessoa) };
    gravar();
    auditar({ tipo: 'avisos', pessoa, ligado: !!ligada, por });
    return preferencia(pessoa);
  }
  const preferencia = (pessoa) => ({ pessoa, ligado: pessoaLigada(pessoa), canal_ligado: ligado(), motivo: motivoDesligado(), hora: HORA, ultimo_envio: (estado.enviados[store.hoje(agora())] || {})[pessoa] || null });

  /** Manda um aviso a uma pessoa. Nunca lança; devolve o desfecho. */
  async function enviar(para, texto, evento) {
    if (!ligado()) return { ok: false, desfecho: `desligado: ${motivoDesligado()}` };
    if (!pessoaLigada(para)) return { ok: false, desfecho: 'pessoa_desligou' };
    try {
      const r = await fetchImpl(`${ariaUrl}/webhook/alerta-equipe`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-aria-secret': segredo },
        body: JSON.stringify({ destinatario: para, sistema: 'COMPASSO', situacao: corta(texto, MAX), evento: String(evento).slice(0, 120) }),
      });
      let j = null; try { j = await r.json(); } catch { /* sem corpo */ }
      const desfecho = (j && (j.desfecho || j.motivo)) || `http_${r.status}`;
      const ok = r.ok && !!(j && j.ok);
      auditar({ tipo: 'aviso_whatsapp', para, evento, ok, desfecho });
      log(`[avisos] ${para} · ${evento} → ${desfecho}`);
      return { ok, desfecho };
    } catch (e) {
      auditar({ tipo: 'aviso_whatsapp', para, evento, ok: false, desfecho: e.message });
      log(`[avisos] ${para} · ${evento} falhou: ${e.message}`);
      return { ok: false, desfecho: e.message };
    }
  }

  /** O dia de cada pessoa ligada, uma vez por dia, a partir da hora configurada (Paris). Idempotente. */
  async function rodarDiario(forcar = false) {
    if (!ligado()) return { enviados: 0, motivo: motivoDesligado() };
    const dia = store.hoje(agora()); // o dia vem do mesmo relógio da hora (testes injetam agora())
    if (!forcar && horaParis(agora(), store.FUSO) < HORA) return { enviados: 0, motivo: 'antes da hora' };
    const feitos = estado.enviados[dia] || (estado.enviados[dia] = {});
    for (const d of Object.keys(estado.enviados)) if (d < dia) delete estado.enviados[d]; // guarda só o dia corrente
    const tarefas = await db.listar();
    let enviados = 0;
    for (const p of PESSOAS) {
      if (!pessoaLigada(p) || (feitos[p] && !forcar)) continue;
      const foco = store.nucleo.foco(tarefas, p, dia);
      const r = await enviar(p, montarResumo({ pessoa: p, foco, dia }), `compasso:dia:${dia}:${p}`);
      if (r.ok || r.desfecho === 'ja_enviado') { feitos[p] = agora().toISOString(); enviados += 1; }
    }
    gravar();
    return { enviados, dia };
  }

  /** Reação às mudanças do livro: card passado a alguém, menção. */
  function aoMudar(m) {
    if (!ligado()) return;
    for (const a of avisosDaMudanca(m)) void enviar(a.para, a.texto, a.evento);
  }

  const saude = () => ({ avisos_equipe: ligado() ? `on (${HORA}:00 Paris)` : `off — ${motivoDesligado()}`, pessoas: Object.fromEntries(PESSOAS.map((p) => [p, pessoaLigada(p)])) });

  return { ligado, definir, preferencia, enviar, rodarDiario, aoMudar, saude, PESSOAS };
}

module.exports = { criarAvisador, montarResumo, avisosDaMudanca, horaParis, MAX, PESSOAS };
