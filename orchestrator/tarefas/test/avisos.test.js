'use strict';
/** 1.3.0: avisos à equipe pelo WhatsApp da Aria — resumo do dia por pessoa e idioma, card passado, menção, opt-out, uma vez por dia. Sem rede. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.TAREFAS_SEM_BANCO = '1';
const store = require('../store.js');
const { criarAvisador, montarResumo, avisosDaMudanca, MAX } = require('../avisos.js');

const dia = '2026-12-04';
const T = (n, extra) => ({ id: `T-20261201-${String(n).padStart(4, '0')}`, titulo: `Tarefa ${n} com um título razoavelmente comprido para caber`, dono: 'marlon', estado: 'todo', prioridade: 'normal', etapas: [], comentarios: [], ...extra });
const foco = (tarefas, pessoa) => store.nucleo.foco(tarefas, pessoa, dia);

test('resumo do dia: uma linha, até 300 caracteres, em português para o Márlon e em francês para o Julien', () => {
  const tarefas = [T(1, { vence_em: '2026-12-01' }), T(2, { estado: 'wait', cobrar_em: dia, aguardando_quem: 'hotel' }), T(3, { vence_em: dia }), T(4, { estado: 'doing' }), T(5, { dono: 'julien', vence_em: '2026-11-30' })];
  const m = montarResumo({ pessoa: 'marlon', foco: foco(tarefas, 'marlon'), dia });
  assert.ok(m.startsWith('Seu dia 04/12 · agora 1: Tarefa 1'), m);
  assert.match(m, /cobrar 1: Tarefa 2/); assert.match(m, /hoje 1/); assert.match(m, /em andamento 1/); assert.match(m, /atrasados 1/); assert.match(m, /abertos 4\./);
  assert.match(m, /Para parar estes avisos: COMPASSO › Hoje › desligar avisos\.$/);
  assert.ok(!m.includes('\n') && m.length <= MAX);
  const j = montarResumo({ pessoa: 'julien', foco: foco(tarefas, 'julien'), dia });
  assert.ok(j.startsWith('Ta journée du 04/12 · maintenant 1: Tarefa 5'), j);
  assert.match(j, /en retard 1 · ouvertes 1\. Pour arrêter ces messages : COMPASSO › Aujourd'hui › désactiver les avis\.$/);
});

test('sem tarefa: o Julien recebe, em francês, o convite a criar pelo chat do Claude; o Márlon em português', () => {
  const j = montarResumo({ pessoa: 'julien', foco: foco([], 'julien'), dia });
  assert.equal(j, "Tu n'as pas encore de tâche dans COMPASSO. Tu peux en ajouter directement depuis le chat Claude, et je te les rappelle chaque matin. Pour arrêter ces messages : COMPASSO › Aujourd'hui › désactiver les avis.");
  const m = montarResumo({ pessoa: 'marlon', foco: foco([], 'marlon'), dia });
  assert.match(m, /^Nenhuma tarefa aberta para você hoje\./);
  assert.ok(j.length <= MAX && m.length <= MAX);
});

test('resumo com muitas tarefas e títulos longos cabe sempre em 300 caracteres', () => {
  const tarefas = Array.from({ length: 40 }, (_, i) => T(i + 1, { vence_em: '2026-11-20', prioridade: 'alta', titulo: 'Um título enorme '.repeat(12) }));
  const m = montarResumo({ pessoa: 'marlon', foco: foco(tarefas, 'marlon'), dia });
  assert.ok(m.length <= MAX, `${m.length}`); assert.match(m, /agora 40/);
});

test('mudanças do livro: card passado a alguém e menção avisam o destinatário, nunca o autor; dono trocado também', () => {
  const t = T(9, { dono: 'lucas', vence_em: '2026-12-06' });
  const criada = avisosDaMudanca({ tipo: 'criada', quem: 'marlon via Claude', tarefa: t });
  assert.equal(criada.length, 1); assert.equal(criada[0].para, 'lucas'); assert.match(criada[0].texto, /^Márlon te passou: Tarefa 9 .* \(até 06\/12\)\.$/); assert.equal(criada[0].evento, 'compasso:card:T-20261201-0009:lucas');
  assert.deepEqual(avisosDaMudanca({ tipo: 'criada', quem: 'lucas', tarefa: t }), []); // para si mesmo: nada
  const trocou = avisosDaMudanca({ tipo: 'atualizada', quem: 'marlon', tarefa: { ...t, dono: 'julien' }, mudou: { dono: { de: 'lucas', para: 'julien' } } });
  assert.equal(trocou[0].para, 'julien'); assert.match(trocou[0].texto, /^Márlon t'a confié : /);
  assert.deepEqual(avisosDaMudanca({ tipo: 'atualizada', quem: 'marlon', tarefa: t, mudou: { titulo: {} } }), []);
  const com = avisosDaMudanca({ tipo: 'comentario', quem: 'lucas', seq: 77, mencoes: ['julien', 'lucas', 'admin'], tarefa: { ...t, comentarios: [{ texto: 'Julien, tu peux confirmer ?' }] } });
  assert.equal(com.length, 1); assert.equal(com[0].para, 'julien'); assert.match(com[0].texto, /^Lucas t'a mentionné dans « Tarefa 9 .* » : Julien, tu peux confirmer \?$/);
});

test('avisador: desligado sem as variáveis; ligado manda o dia uma vez, respeita quem desligou e não repete no mesmo dia', async () => {
  const dirA = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-avisos-'));
  const tarefas = [T(1, { vence_em: '2026-12-01' }), T(2, { dono: 'lucas', estado: 'doing' })];
  const db = { listar: async () => tarefas };
  const off = criarAvisador({ db, store, stateDir: dirA, env: {}, fetchImpl: async () => { throw new Error('não devia chamar'); }, log: () => {} });
  assert.equal(off.ligado(), false); assert.match(off.saude().avisos_equipe, /^off — TAREFAS_AVISO/);
  assert.deepEqual(await off.rodarDiario(true), { enviados: 0, motivo: 'TAREFAS_AVISO não é on' });

  const chamadas = []; const auditados = [];
  const fetchImpl = async (url, init) => { chamadas.push({ url, corpo: JSON.parse(init.body), segredo: init.headers['x-aria-secret'] }); return { ok: true, status: 200, json: async () => ({ ok: true, desfecho: 'enviado' }) }; };
  let relogio = new Date('2026-12-04T06:30:00Z'); // 7:30 AM em Paris (inverno): antes da hora
  const av = criarAvisador({ db, store, stateDir: dirA, env: { TAREFAS_AVISO: 'on', ARIA_URL: 'https://aria.test/', ARIA_TEAM_ALERT_SECRET: 'seg', TAREFAS_AVISO_HORA: '8' }, fetchImpl, agora: () => relogio, log: () => {}, auditar: (e) => auditados.push(e) });
  assert.equal(av.ligado(), true); assert.match(av.saude().avisos_equipe, /^on \(8:00 Paris\)/);
  assert.deepEqual(await av.rodarDiario(), { enviados: 0, motivo: 'antes da hora' });
  av.definir('lucas', false, 'lucas');
  assert.equal(av.preferencia('lucas').ligado, false); assert.equal(av.preferencia('marlon').ligado, true);
  relogio = new Date('2026-12-04T07:05:00Z'); // 8:05 AM Paris
  const r = await av.rodarDiario();
  assert.equal(r.enviados, 2); // marlon e julien; lucas desligou
  assert.deepEqual(chamadas.map((c) => c.corpo.destinatario).sort(), ['julien', 'marlon']);
  const m = chamadas.find((c) => c.corpo.destinatario === 'marlon');
  assert.equal(m.url, 'https://aria.test/webhook/alerta-equipe'); assert.equal(m.segredo, 'seg'); assert.equal(m.corpo.sistema, 'COMPASSO'); assert.equal(m.corpo.evento, 'compasso:dia:2026-12-04:marlon');
  assert.match(m.corpo.situacao, /^Seu dia 04\/12 · agora 1: Tarefa 1/);
  const j = chamadas.find((c) => c.corpo.destinatario === 'julien');
  assert.match(j.corpo.situacao, /^Tu n'as pas encore de tâche dans COMPASSO/);
  relogio = new Date('2026-12-04T10:00:00Z');
  assert.equal((await av.rodarDiario()).enviados, 0); // mesmo dia: não repete
  assert.equal(chamadas.length, 2);
  // a preferência e o envio do dia sobrevivem a um reinício (avisos.json)
  const av2 = criarAvisador({ db, store, stateDir: dirA, env: { TAREFAS_AVISO: 'on', ARIA_URL: 'https://aria.test', ARIA_TEAM_ALERT_SECRET: 'seg' }, fetchImpl, agora: () => relogio, log: () => {} });
  assert.equal(av2.preferencia('lucas').ligado, false); assert.ok(av2.preferencia('marlon').ultimo_envio);
  assert.equal((await av2.rodarDiario()).enviados, 0);
  // card passado ao Lucas, que desligou: nada sai; passado ao Julien: sai
  av.aoMudar({ tipo: 'criada', quem: 'marlon', tarefa: T(3, { dono: 'lucas' }) });
  av.aoMudar({ tipo: 'criada', quem: 'marlon', tarefa: T(4, { dono: 'julien' }) });
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(chamadas.length, 3); assert.equal(chamadas[2].corpo.destinatario, 'julien'); assert.match(chamadas[2].corpo.situacao, /^Márlon t'a confié : Tarefa 4/);
  assert.ok(auditados.some((e) => e.tipo === 'avisos' && e.pessoa === 'lucas' && e.ligado === false));
  assert.ok(auditados.filter((e) => e.tipo === 'aviso_whatsapp' && e.ok).length === 3);
});

test('a Aria recusa (destinatário desconhecido) ou a rede cai: o avisador não lança e registra o desfecho', async () => {
  const dirA = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-avisos-'));
  const registros = [];
  const av = criarAvisador({ db: { listar: async () => [] }, store, stateDir: dirA, env: { TAREFAS_AVISO: 'on', ARIA_URL: 'https://aria.test', ARIA_TEAM_ALERT_SECRET: 's' }, fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ ok: false, motivo: 'destinatario_desconhecido' }) }), log: () => {}, auditar: (e) => registros.push(e) });
  assert.deepEqual(await av.enviar('julien', 'oi', 'x'), { ok: false, desfecho: 'destinatario_desconhecido' });
  const av2 = criarAvisador({ db: { listar: async () => [] }, store, stateDir: dirA, env: { TAREFAS_AVISO: 'on', ARIA_URL: 'https://aria.test', ARIA_TEAM_ALERT_SECRET: 's' }, fetchImpl: async () => { throw new Error('ECONNRESET'); }, log: () => {} });
  assert.deepEqual(await av2.enviar('julien', 'oi', 'x'), { ok: false, desfecho: 'ECONNRESET' });
  assert.ok(registros.some((e) => e.tipo === 'aviso_whatsapp' && e.desfecho === 'destinatario_desconhecido'));
});
