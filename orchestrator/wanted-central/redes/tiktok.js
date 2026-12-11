'use strict';
/** TikTok — em preparo. Entra quando houver app aprovado na TikTok for Developers (Display API: perfil e vídeos, só leitura). */
const { definirRede } = require('./contrato.js');

module.exports = definirRede({
  id: 'tiktok', nome: 'TikTok', letra: 'T',
  variaveis: ['TIKTOK_ACCESS_TOKEN', 'TIKTOK_OPEN_ID'],
  capacidades: { ler_conta: false, ler_posts: false, ler_comentarios: false, publicar: false },
  fase: 'em_preparo',
  nota: 'Ainda sem adaptador: a Central só mostra o link de origem (letra T) e os pedidos que chegam por ele. Para ligar: app na TikTok for Developers com o escopo user.info.basic + video.list, depois escrever redes/tiktok.js lendo a Display API.',
});
