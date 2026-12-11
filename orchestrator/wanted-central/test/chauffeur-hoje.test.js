'use strict';
/** Central Wanted · camada 1 (11/12/2026): a operação do dia (/api/chauffeur/hoje) e a ficha do cliente (/api/chauffeur/cliente). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-wanted-hoje-'));
const { criar } = require('../chauffeur.js');
const reservasMod = require(path.join('..', '..', 'agents', 'wanted-chauffeur', 'reservas.js'));
// 11/12/2026 às 3:00 PM em Paris (14:00Z no horário de inverno).
let relogio = Date.parse('2026-12-11T14:00:00Z');
const ch = criar({ stateDir: raiz, env: { CHAUFFEUR_PENDENTE_MIN: '30' }, agora: () => relogio, fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }), log: () => {}, sentinels: null });

async function gravar(corpo, criadoEm) {
  const s = await ch.armazem();
  const v = reservasMod.validar(corpo, { exigirPessoa: true });
  if (v.erro) throw new Error(v.erro);
  const antes = relogio; relogio = Date.parse(criadoEm);
  await s.criar(v.reserva);
  relogio = antes;
  return v.reserva.codigo;
}

test.before(async () => {
  await ch.armazem();
  // Hoje: uma feita de manhã, uma confirmada à noite, um pedido novo para hoje, um cancelado.
  await gravar({ codigo: 'WTD-H-AAAA', produto: 'transfer', data: '2026-12-11', hora: '9:00 AM', pessoas: 2, nome: 'Ana Souza', whatsapp: '+33600000001', partida: 'Hôtel Lux', idioma: 'pt' }, '2026-12-09T10:00:00Z');
  await gravar({ codigo: 'WTD-S-BBBB', produto: 'night', data: '2026-12-11', hora: '9:00 PM', pessoas: 4, nome: 'Marc Dupont', whatsapp: '+33600000002', partida: 'Capitole', idioma: 'fr' }, '2026-12-10T10:00:00Z');
  await gravar({ codigo: 'WTD-I-CCCC', produto: 'game', data: '2026-12-11', hora: '6:00 PM', pessoas: 3, nome: 'Léa Martin', whatsapp: '+33600000003', partida: 'Gare Matabiau', idioma: 'fr' }, '2026-12-11T13:50:00Z');
  await gravar({ codigo: 'WTD-S-DDDD', produto: 'transfer', data: '2026-12-11', hora: '11:00 AM', pessoas: 1, nome: 'Zoé Petit', whatsapp: '+33600000004', partida: 'Blagnac', idioma: 'fr' }, '2026-12-08T10:00:00Z');
  // Parado: pedido de 2 h atrás para depois de amanhã. Pedido antigo para uma data já passada: não é mais parado.
  await gravar({ codigo: 'WTD-T-EEEE', produto: 'soiree', data: '2026-12-13', hora: '8:00 PM', pessoas: 2, nome: 'Paul Roux', whatsapp: '+33600000005', partida: 'Hôtel Lux', idioma: 'en' }, '2026-12-11T12:00:00Z');
  await gravar({ codigo: 'WTD-T-FFFF', produto: 'transfer', data: '2026-12-01', hora: '8:00 PM', pessoas: 2, nome: 'Velho Pedido', whatsapp: '+33600000006', partida: 'X', idioma: 'fr' }, '2026-11-30T12:00:00Z');
  // Amanhã: uma confirmada.
  await gravar({ codigo: 'WTD-H-GGGG', produto: 'transfer', data: '2026-12-12', hora: '7:00 AM', pessoas: 2, nome: 'Ana Souza', whatsapp: '+33600000001', partida: 'Hôtel Lux', idioma: 'pt', recado: 'Mala grande' }, '2026-12-10T09:00:00Z');
  // Segunda corrida da Ana, já feita, em novembro.
  await gravar({ codigo: 'WTD-H-HHHH', produto: 'night', data: '2026-11-20', hora: '10:00 PM', pessoas: 2, nome: 'Ana Souza', whatsapp: '+33 6 00 00 00 01', partida: 'Hôtel Lux', idioma: 'pt' }, '2026-11-18T09:00:00Z');
  for (const [c, st] of [['WTD-H-AAAA', 'feito'], ['WTD-S-BBBB', 'confirmado'], ['WTD-S-DDDD', 'cancelado'], ['WTD-H-GGGG', 'confirmado'], ['WTD-H-HHHH', 'feito']]) {
    const r = await ch.mudarStatus({ codigo: c, status: st, por: 'teste' });
    assert.equal(r.status, 200, `${c} → ${st}`);
  }
});

test('hoje: corridas do dia em ordem de hora sem as encerradas, a próxima a partir da hora de Paris, os parados por tempo parado, amanhã e totais em centavos', async () => {
  const h = await ch.hoje();
  assert.equal(h.status, 200); assert.equal(h.dia, '2026-12-11'); assert.equal(h.agora_paris, '3:00 PM');
  assert.deepEqual(h.corridas.map((r) => r.codigo), ['WTD-H-AAAA', 'WTD-I-CCCC', 'WTD-S-BBBB']);
  assert.deepEqual(h.encerradas.map((r) => r.codigo), ['WTD-S-DDDD']);
  assert.equal(h.proxima.codigo, 'WTD-I-CCCC', 'a feita das 9:00 AM já passou; a próxima é a das 6:00 PM');
  assert.deepEqual(h.parados.map((r) => r.codigo), ['WTD-T-EEEE'], 'o pedido de 10 min atrás ainda não está parado; o de data passada não conta');
  assert.equal(h.parados[0].parado_min, 120);
  assert.equal(h.pendente_min, 30);
  assert.equal(h.a_responder, 2, 'CCCC (hoje) e EEEE (sábado) esperam resposta');
  assert.deepEqual(h.amanha, { dia: '2026-12-12', total: 1, confirmadas: 1 });
  assert.equal(h.totais.confirmadas, 1); assert.equal(h.totais.feitas, 1); assert.equal(h.totais.por_responder, 1);
  assert.equal(h.totais.valor_confirmado_cent, reservasMod.PRECO_CENT.transfer + reservasMod.PRECO_CENT.night);
  assert.ok(h.corridas.every((r) => r.whatsapp_mascarado), 'o telefone vai mascarado na lista');
});

test('hoje de outro dia: só o que é daquele dia; sem próxima (não é hoje); dia inválido é 400', async () => {
  const h = await ch.hoje({ dia: '2026-12-12' });
  assert.deepEqual(h.corridas.map((r) => r.codigo), ['WTD-H-GGGG']);
  assert.equal(h.proxima, null);
  assert.equal(h.hoje, '2026-12-11');
  assert.equal((await ch.hoje({ dia: '12/12/2026' })).status, 400);
});

test('ficha do cliente: pelo WhatsApp (em qualquer grafia), pelo código ou pelo nome; resumo, recados e corridas do mais recente ao mais antigo', async () => {
  const f = await ch.fichaCliente({ whatsapp: '+33 6 00 00 00 01' });
  assert.equal(f.status, 200);
  assert.equal(f.cliente.nome, 'Ana Souza'); assert.equal(f.cliente.idioma, 'pt'); assert.equal(f.cliente.partida_habitual, 'Hôtel Lux'); assert.equal(f.cliente.origem_habitual, 'Hotel');
  assert.equal(f.resumo.corridas, 3); assert.equal(f.resumo.feitas, 2); assert.equal(f.resumo.confirmadas, 1);
  assert.equal(f.resumo.valor_feito_cent, reservasMod.PRECO_CENT.transfer + reservasMod.PRECO_CENT.night);
  assert.equal(f.resumo.primeira, '2026-11-20'); assert.equal(f.resumo.ultima, '2026-12-12');
  assert.deepEqual(f.corridas.map((r) => r.codigo), ['WTD-H-GGGG', 'WTD-H-AAAA', 'WTD-H-HHHH']);
  assert.deepEqual(f.recados, [{ codigo: 'WTD-H-GGGG', data: '2026-12-12', recado: 'Mala grande' }]);
  const porCodigo = await ch.fichaCliente({ codigo: 'wtd-h-hhhh' });
  assert.equal(porCodigo.resumo.corridas, 3);
  const porNome = await ch.fichaCliente({ nome: 'ana souza' });
  assert.equal(porNome.resumo.corridas, 3);
  assert.equal((await ch.fichaCliente({})).status, 400);
  assert.equal((await ch.fichaCliente({ whatsapp: '+33699999999' })).status, 404);
  assert.equal((await ch.fichaCliente({ whatsapp: 'abc' })).status, 400);
});
