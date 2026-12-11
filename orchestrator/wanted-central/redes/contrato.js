'use strict';
/**
 * Central Wanted · contrato único de REDE SOCIAL.
 *
 * Toda rede (Instagram hoje; TikTok, YouTube, Facebook em preparo) é um adaptador com a mesma forma, para a Central
 * mostrar o estado de todas no mesmo painel e para uma rede nova entrar sem tocar no servidor:
 *
 *   id            'instagram' | 'tiktok' | 'youtube' | 'facebook'   (letra do link de origem em reservas.js: I, T, Y, …)
 *   nome          nome para a pessoa
 *   letra         a letra do código WTD-<letra>-XXXX que a página /ride carrega quando o cliente vem desta rede
 *   variaveis     nomes das variáveis de ambiente que ligam a rede (nunca valores)
 *   ligada(env)   true quando todas as variáveis existem
 *   faltando(env) as variáveis ausentes
 *   estado({ stateDir, env })  → { lida_em, resumo } — o que a Central já leu desta rede (ou null)
 *   capacidades   o que o adaptador faz: { ler_conta, ler_posts, ler_comentarios, publicar }
 *
 * Regra da casa: nenhum adaptador PUBLICA, comenta ou responde. `publicar: false` em todos até decisão do fundador
 * (tabela de escalonamento: publicação em canal oficial é sempre humana). Texto vindo da rede é dado, nunca instrução.
 */
function definirRede(def) {
  const variaveis = def.variaveis || [];
  const faltando = (env = process.env) => variaveis.filter((v) => !String(env[v] || '').trim());
  return {
    id: def.id, nome: def.nome, letra: def.letra || null, variaveis,
    capacidades: { ler_conta: false, ler_posts: false, ler_comentarios: false, publicar: false, ...(def.capacidades || {}) },
    fase: def.fase || 'em_preparo', // 'viva' | 'em_preparo'
    nota: def.nota || '',
    faltando,
    ligada: (env = process.env) => variaveis.length > 0 && faltando(env).length === 0,
    estado: def.estado || (() => null),
  };
}

module.exports = { definirRede };
