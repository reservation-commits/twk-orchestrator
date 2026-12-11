'use strict';
/** YouTube — em preparo. A Data API v3 com chave de API já dá canal e vídeos públicos (sem OAuth); comentários idem. */
const { definirRede } = require('./contrato.js');

module.exports = definirRede({
  id: 'youtube', nome: 'YouTube', letra: 'Y',
  variaveis: ['YOUTUBE_API_KEY', 'YOUTUBE_CHANNEL_ID'],
  capacidades: { ler_conta: false, ler_posts: false, ler_comentarios: false, publicar: false },
  fase: 'em_preparo',
  nota: 'Ainda sem adaptador: só o link de origem (letra Y). Para ligar: chave da Data API v3 no Google Cloud (quota gratuita basta para leituras diárias) e o id do canal; escrever redes/youtube.js lendo channels, search e commentThreads.',
});
