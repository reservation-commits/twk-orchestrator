'use strict';
/**
 * Central Wanted · as redes, no mesmo painel. `listar` devolve o estado de cada adaptador sem falar com nenhuma API:
 * só ambiente (nomes de variáveis) e o que já está no volume. Rede nova = um arquivo em redes/ e uma linha aqui.
 */
const REDES = [require('./instagram.js'), require('./tiktok.js'), require('./youtube.js'), require('./facebook.js')];

function listar({ stateDir, env = process.env } = {}) {
  return REDES.map((r) => {
    const faltando = r.faltando(env);
    const ligada = r.ligada(env);
    let estado = null; let erro = null;
    try { estado = stateDir ? r.estado({ stateDir, env }) : null; } catch (e) { erro = String(e && e.message || e).slice(0, 160); }
    const situacao = r.fase !== 'viva' ? 'em_preparo' : !ligada ? 'falta_chave' : !estado ? 'ligada_sem_leitura' : 'ligada';
    return { id: r.id, nome: r.nome, letra: r.letra, fase: r.fase, situacao, ligada, faltando, variaveis: r.variaveis, capacidades: r.capacidades, nota: r.nota, estado, erro };
  });
}

/** Linha curta para o /health: "instagram:ligada · tiktok:em_preparo …" */
function saude({ stateDir, env = process.env } = {}) {
  return Object.fromEntries(listar({ stateDir, env }).map((r) => [r.id, r.situacao + (r.estado && r.estado.lida_em ? ` (lida ${r.estado.lida_em})` : '')]));
}

const porId = (id) => REDES.find((r) => r.id === id) || null;

module.exports = { REDES, listar, saude, porId };
