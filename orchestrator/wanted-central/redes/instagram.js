'use strict';
/** Instagram do @wantedchauffeur — a única rede viva. O adaptador lê o que o Olheiro (agents/olheiro-instagram) gravou no volume. */
const fs = require('node:fs');
const path = require('node:path');
const { definirRede } = require('./contrato.js');

const lerJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

module.exports = definirRede({
  id: 'instagram', nome: 'Instagram', letra: 'I',
  variaveis: ['IG_ACCESS_TOKEN', 'IG_USER_ID'],
  capacidades: { ler_conta: true, ler_posts: true, ler_comentarios: true, publicar: false },
  fase: 'viva',
  nota: 'Leitura pela API oficial da Meta (Olheiro): diária com relato ao MAESTRO, de hora em hora para o Studio, vigia de comentários a cada 5 min. Chave de 60 dias: renovar com agents/olheiro-instagram/renovar-chave.js.',
  estado({ stateDir, env = process.env }) {
    const dir = path.join(stateDir, 'agents', 'olheiro-instagram');
    const resumo = lerJson(path.join(dir, 'resumo.json'));
    if (!resumo) return null;
    const k = resumo.kpis || {};
    return {
      lida_em: resumo.atualizado_em || null,
      conta: resumo.conta ? { username: resumo.conta.username, seguidores: resumo.conta.seguidores } : null,
      resumo: { seguidores: k.seguidores ?? null, seguidores_7d: k.seguidores_7d ?? null, posts_30d: k.posts_30d ?? null, reels_30d: k.reels_30d ?? null, mediana_views_reels_30d: k.mediana_views_reels_30d ?? null, comentarios_esperando: k.comentarios_esperando ?? null, pedidos_reserva_esperando: k.pedidos_reserva_esperando ?? null },
      alertas: (resumo.alertas || []).length,
      lacunas: (resumo.lacunas || []).slice(0, 5),
      chave_vence_em: /^\d{4}-\d{2}-\d{2}$/.test(env.IG_TOKEN_EXPIRA_EM || '') ? env.IG_TOKEN_EXPIRA_EM : null,
    };
  },
});
