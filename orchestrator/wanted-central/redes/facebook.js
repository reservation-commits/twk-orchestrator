'use strict';
/** Facebook (Página) — em preparo. Mesma Graph API da Meta que o Olheiro já usa; o token de Página sai do mesmo app. */
const { definirRede } = require('./contrato.js');

module.exports = definirRede({
  id: 'facebook', nome: 'Facebook', letra: 'F',
  variaveis: ['FB_PAGE_ACCESS_TOKEN', 'FB_PAGE_ID'],
  capacidades: { ler_conta: false, ler_posts: false, ler_comentarios: false, publicar: false },
  fase: 'em_preparo',
  nota: 'Ainda sem adaptador. Para ligar: token de Página do mesmo app da Meta (pages_read_engagement) e o id da Página; redes/facebook.js pode reaproveitar agents/olheiro-instagram/api.js (mesma Graph API).',
});
