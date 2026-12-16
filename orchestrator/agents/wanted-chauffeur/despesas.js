'use strict';
/**
 * Despesas do carro e caixa das corridas (Central Wanted 1.3.0, 16/12/2026).
 *
 * Duas listas em arquivo, no mesmo diretório das reservas (como bloqueios.json): valem em modo arquivo e em modo banco.
 *   despesas.jsonl — Supercharge, péage, lavage, parking… (a Aria lê o recibo por foto e grava depois do OUI)
 *   caixa.jsonl    — o que foi RECEBIDO por corrida quando o Julien diz « terminé » (valor e forma de pagamento)
 * Dinheiro sempre em centavos inteiros. Apagar uma despesa deixa uma lápide (removida_em), nunca reescreve o arquivo.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const CATEGORIAS = ['supercharge', 'carburant', 'peage', 'parking', 'lavage', 'entretien', 'assurance', 'autre'];
const CATEGORIA_NOME = { supercharge: 'Supercharge', carburant: 'Carburant', peage: 'Péage', parking: 'Parking', lavage: 'Lavage', entretien: 'Entretien', assurance: 'Assurance', autre: 'Autre' };
const FORMAS = ['especes', 'carte', 'virement', 'lien', 'non_paye'];
const FORMA_NOME = { especes: 'espèces', carte: 'carte', virement: 'virement', lien: 'lien de paiement', non_paye: 'non payé' };
const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_CODIGO = /^WTD-[A-Z]-[A-Z0-9]{4}$/;
const limpar = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

function validarDespesa(corpo) {
  if (!corpo || typeof corpo !== 'object') return { erro: 'corpo inválido' };
  const data = limpar(corpo.data, 10);
  if (!RE_DATA.test(data)) return { erro: 'data AAAA-MM-DD' };
  const categoria = limpar(corpo.categoria, 20).toLowerCase();
  if (!CATEGORIAS.includes(categoria)) return { erro: `categoria: ${CATEGORIAS.join(', ')}` };
  const valor = Number(corpo.valor_cent);
  if (!(Number.isInteger(valor) && valor > 0 && valor <= 1_000_000)) return { erro: 'valor_cent inteiro em centavos (1 a 1.000.000)' };
  const codigo = corpo.codigo ? limpar(corpo.codigo, 12).toUpperCase() : null;
  if (codigo && !RE_CODIGO.test(codigo)) return { erro: 'codigo no formato WTD-X-XXXX' };
  const descricao = limpar(corpo.descricao, 160) || null;
  if (descricao && /\+?\d[\d .-]{7,}\d/.test(descricao)) return { erro: 'a descrição não pode ter telefone' };
  return { despesa: { data, categoria, valor_cent: valor, descricao, codigo, por: limpar(corpo.por, 40) || null, origem: corpo.origem === 'foto' ? 'foto' : 'texto', chave: limpar(corpo.chave_idempotencia, 80) || null } };
}

function validarPagamento(corpo) {
  if (!corpo || typeof corpo !== 'object') return { erro: 'pagamento inválido' };
  const valor = Number(corpo.valor_cent);
  if (!(Number.isInteger(valor) && valor >= 0 && valor <= 5_000_000)) return { erro: 'pagamento.valor_cent inteiro em centavos (0 a 5.000.000)' };
  const forma = limpar(corpo.forma, 12).toLowerCase();
  if (!FORMAS.includes(forma)) return { erro: `pagamento.forma: ${FORMAS.join(', ')}` };
  return { pagamento: { valor_cent: valor, forma } };
}

function abrir({ dir, agora = () => Date.now() }) {
  const arqD = path.join(dir, 'despesas.jsonl');
  const arqC = path.join(dir, 'caixa.jsonl');
  const ler = (f) => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
  const anexar = (f, o) => { fs.mkdirSync(dir, { recursive: true }); fs.appendFileSync(f, JSON.stringify(o) + '\n', 'utf8'); };
  const iso = () => new Date(agora()).toISOString();
  const novoId = (p) => `${p}-${crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 8)}`;

  /** Despesas vivas (sem lápide), opcionalmente entre `de` e `ate` (datas da despesa, inclusivas). */
  function listarDespesas({ de = null, ate = null } = {}) {
    const linhas = ler(arqD); const removidas = new Set(linhas.filter((l) => l.removida_em).map((l) => l.id));
    return linhas.filter((l) => !l.removida_em && !removidas.has(l.id) && (!de || l.data >= de) && (!ate || l.data <= ate))
      .map((l) => ({ ...l, categoria_nome: CATEGORIA_NOME[l.categoria] || l.categoria })).sort((a, b) => (a.data === b.data ? (a.em < b.em ? 1 : -1) : a.data < b.data ? 1 : -1));
  }
  function criarDespesa(corpo) {
    const v = validarDespesa(corpo); if (v.erro) return { status: 400, erro: v.erro };
    if (v.despesa.chave) { const ja = listarDespesas().find((d) => d.chave === v.despesa.chave); if (ja) return { status: 200, ok: true, repetida: true, despesa: ja }; }
    const d = { id: novoId('DEP'), ...v.despesa, em: iso() };
    anexar(arqD, d);
    return { status: 201, ok: true, despesa: { ...d, categoria_nome: CATEGORIA_NOME[d.categoria] } };
  }
  function removerDespesa(id, por) {
    const d = listarDespesas().find((x) => x.id === id);
    if (!d) return { status: 404, erro: `${id} não está nas despesas` };
    anexar(arqD, { id, removida_em: iso(), removida_por: limpar(por, 40) || null });
    return { status: 200, ok: true, id, despesa: d };
  }
  /** O que foi recebido por corrida. Uma linha por « terminé »; a última vale. */
  function registrarPagamento({ codigo, valor_cent, forma, por }) {
    const v = validarPagamento({ valor_cent, forma }); if (v.erro) return { status: 400, erro: v.erro };
    const c = limpar(codigo, 12).toUpperCase(); if (!RE_CODIGO.test(c)) return { status: 400, erro: 'codigo no formato WTD-X-XXXX' };
    const p = { codigo: c, ...v.pagamento, forma_nome: FORMA_NOME[v.pagamento.forma], por: limpar(por, 40) || null, em: iso() };
    anexar(arqC, p);
    return { status: 201, ok: true, pagamento: p };
  }
  function pagamentoDe(codigo) { const l = ler(arqC).filter((p) => p.codigo === codigo); return l.length ? l[l.length - 1] : null; }
  /** Soma do recebido das corridas de uma lista (a última linha de cada código). */
  function recebidoDe(codigos) { let t = 0; const por = {}; for (const c of codigos) { const p = pagamentoDe(c); if (p && p.forma !== 'non_paye') { t += p.valor_cent; por[p.forma] = (por[p.forma] || 0) + p.valor_cent; } } return { recebido_cent: t, por_forma: por }; }
  function totalDespesas({ de = null, ate = null } = {}) { const l = listarDespesas({ de, ate }); const por = {}; let t = 0; for (const d of l) { t += d.valor_cent; por[d.categoria] = (por[d.categoria] || 0) + d.valor_cent; } return { despesas_cent: t, por_categoria: por, n: l.length }; }
  return { listarDespesas, criarDespesa, removerDespesa, registrarPagamento, pagamentoDe, recebidoDe, totalDespesas, arquivos: { despesas: arqD, caixa: arqC } };
}

module.exports = { abrir, validarDespesa, validarPagamento, CATEGORIAS, CATEGORIA_NOME, FORMAS, FORMA_NOME };
