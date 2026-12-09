'use strict';
/** Vigia 4.19: quando o Márlon não está na lista da Aria, o aviso de pedido parado vai ao Julien e não repete a cada 5 min. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { abrirArquivo, validar } = require('../reservas.js');
const vigia = require('../vigia-reservas.js');

test('destinatário desconhecido na Aria → aviso ao Julien, evento pendente gravado, sem segunda tentativa', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-vigia-'));
  let relogio = Date.parse('2026-12-09T10:00:00Z');
  const store = abrirArquivo({ dir, agora: () => relogio });
  const v = validar({ codigo: 'WTD-S-AB23', produto: 'transfer', data: '2026-12-15', hora: '7:00 AM', nome: 'M. Da Silva' }, { exigirPessoa: true });
  await store.criar(v.reserva);
  relogio += 45 * 60_000;
  const chamadas = [];
  const fetchImpl = async (_url, init) => {
    const corpo = JSON.parse(init.body); chamadas.push(corpo);
    if (corpo.destinatario === 'marlon') return { ok: false, status: 400, json: async () => ({ ok: false, motivo: 'destinatario_desconhecido: use um de julien' }) };
    return { ok: true, status: 200, json: async () => ({ ok: true, desfecho: 'enviado' }) };
  };
  const env = { ARIA_TEAM_ALERT_SECRET: 'seg', AGENT_ARIA_URL: 'https://aria.test', WC_WA_TOKEN: '', };
  const r1 = await vigia.rodar({ store, env, fetchImpl, agora: () => relogio, estado: { anonimizado_em: '2026-12-09' } });
  assert.equal(r1.pendentes, 1); assert.deepEqual(r1.avisados, ['WTD-S-AB23']); assert.equal(r1.falhas.length, 0);
  assert.equal(chamadas.length, 2); assert.equal(chamadas[1].destinatario, 'julien');
  assert.match(chamadas[1].situacao, /^Demande WTD-S-AB23 \(Transfer, mardi 15 décembre 7:00 AM, M\. Da Silva\) sans réponse depuis 45 min/);
  const ficha = await store.obter('WTD-S-AB23');
  assert.ok(ficha.avisos.includes('pendente'));
  // a passada seguinte não avisa de novo
  const r2 = await vigia.rodar({ store, env, fetchImpl, agora: () => relogio + 5 * 60_000, estado: { anonimizado_em: '2026-12-09' } });
  assert.equal(r2.pendentes, 0); assert.equal(chamadas.length, 2);
});

test('nem Márlon nem Julien na lista → falha registrada como evento e não repete', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-vigia-'));
  let relogio = Date.parse('2026-12-09T10:00:00Z');
  const store = abrirArquivo({ dir, agora: () => relogio });
  await store.criar(validar({ codigo: 'WTD-S-CD45', produto: 'game', data: '2026-12-15', hora: '8:00 PM', nome: 'Karim' }, { exigirPessoa: true }).reserva);
  relogio += 40 * 60_000;
  let n = 0;
  const fetchImpl = async () => { n++; return { ok: false, status: 400, json: async () => ({ ok: false, motivo: 'destinatario_desconhecido: use um de (nenhum configurado)' }) }; };
  const env = { ARIA_TEAM_ALERT_SECRET: 'seg', AGENT_ARIA_URL: 'https://aria.test' };
  const r1 = await vigia.rodar({ store, env, fetchImpl, agora: () => relogio, estado: { anonimizado_em: '2026-12-09' } });
  assert.equal(r1.falhas.length, 1); assert.match(r1.falhas[0].motivo, /TEAM_ALERT_WHATSAPP/);
  assert.equal(n, 2);
  const r2 = await vigia.rodar({ store, env, fetchImpl, agora: () => relogio + 5 * 60_000, estado: { anonimizado_em: '2026-12-09' } });
  assert.equal(r2.pendentes, 0, 'o evento pendente gravado impede a repetição infinita'); assert.equal(n, 2);
});
