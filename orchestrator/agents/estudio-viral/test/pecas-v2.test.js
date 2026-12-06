'use strict';
/** Estúdio 2.0 (06/12/2026): quadros com layout e foto, story em sequência, capa do Reel, alt text, primeiro comentário,
 *  pré-voo determinístico, peça tirada do pacote, biblioteca de fotos e o zip do kit. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const contexto = require('../contexto.js');
const pecas = require('../pecas.js');
const midia = require('../midia.js');
const zip = require('../../../command-center/public/estudio/zip-store.js');
const skill = contexto.carregarSkill();
const fixture = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'pacote-2026-11-20.json'), 'utf8'));

const POST = { titre: 'Game Night mardi', image: { fond: 'nuit', layout: 'prix', photo_tag: 'porte', titre: 'TOULOUSE · Game Night', sous_titre: '3 h à bord, 2 manettes, 6 amis.', bas: '350 € la voiture · 58 € chacun à six' }, legende: 'Mardi 9:00 PM, première Game Night à Toulouse : 3 h à bord. 350 € la voiture, 58 € chacun à six.\nLien en bio.', hashtags: ['#Toulouse', '#WantedChauffeur', '#GameNight'], alt_text: 'Tesla Model X garée de nuit à Toulouse, porte ouverte vers le ciel, texte lisible.', premier_commentaire: 'Et vous, vous jouez à quoi en premier sur la banquette arrière ?' };

test('limpar v2: layout, photo_tag, alt text e primeiro comentário ficam; story vira frames com compatibilidade; reel ganha capa', () => {
  const p = pecas.limpar('post', POST);
  assert.equal(p.image.layout, 'prix'); assert.equal(p.image.photo_tag, 'porte'); assert.ok(p.alt_text.length > 20); assert.ok(p.premier_commentaire);
  assert.equal(pecas.limpar('post', { image: { layout: 'neon' } }).image.layout, 'titre', 'layout desconhecido vira título');
  assert.ok(!pecas.limpar('post', { image: { photo_tag: 'piscina' } }).image.photo_tag, 'etiqueta desconhecida é descartada');
  const st = pecas.limpar('story', { frames: Array.from({ length: 7 }, (_, i) => ({ fond: 'ciel', titre: `écran ${i}`, sticker: i === 6 ? 'Sondage' : '' })) });
  assert.equal(st.frames.length, pecas.STORY_MAX); assert.equal(st.image.titre, 'écran 0', 'image = primeiro quadro, para quem lê o formato antigo');
  const velho = pecas.limpar('story', { image: { fond: 'ciel', titre: 'TOULOUSE · ce soir' }, sticker: 'Sondage' });
  assert.equal(velho.frames.length, 1); assert.equal(velho.frames[0].sticker, 'Sondage');
  const r = pecas.limpar('reel', { capa: { fond: 'led', layout: 'titre', titre: 'TOULOUSE · 11:00 PM' }, alt_text: 'x' });
  assert.equal(r.capa.titre, 'TOULOUSE · 11:00 PM');
  assert.deepEqual(pecas.LAYOUTS, ['titre', 'prix', 'avis', 'citation', 'liste', 'comparatif']);
});

test('verificar v2: lista precisa de linhas, carrossel fecha com preço ou caminho, story longa precisa de sticker, alt text sem hashtag', () => {
  const ok = pecas.verificar(pecas.limpar('post', POST), skill.wc); assert.equal(ok.ok, true, JSON.stringify(ok.problemas));
  const semLinhas = pecas.limpar('post', { ...POST, image: { fond: 'nuit', layout: 'liste', titre: 'TOULOUSE · à bord', lignes: ['PS5'] } });
  assert.ok(pecas.verificar(semLinhas, skill.wc).problemas.some((p) => /lignes|linhas/i.test(p.detalhe)), 'liste com 1 linha é problema');
  const semFecho = pecas.limpar('carrossel', { slides: [{ fond: 'nuit', titre: 'TOULOUSE · à bord', sous_titre: 'Tout ce qu’il y a.' }, { titre: 'Une PS5', sous_titre: 'Deux manettes.' }, { titre: 'Un ciel', sous_titre: 'Au plafond.' }], legende: 'Toulouse, à bord. Lien en bio.', hashtags: ['#Toulouse', '#WantedChauffeur'], alt_text: 'Carrousel de trois images de nuit à Toulouse.' });
  assert.ok(pecas.verificar(semFecho, skill.wc).problemas.some((p) => /dernier|último|fecho|prix|preço/i.test(p.detalhe)), 'último slide sem preço nem caminho é apontado');
  const semSticker = pecas.limpar('story', { frames: [{ fond: 'ciel', titre: 'TOULOUSE · ce soir' }, { fond: 'led', titre: 'Tu joues où ?' }], alt_text: 'Deux écrans de story, nuit à Toulouse.' });
  assert.ok(pecas.verificar(semSticker, skill.wc).problemas.some((p) => /sticker/i.test(p.detalhe)));
  const altRuim = pecas.limpar('post', { ...POST, alt_text: 'Photo #Toulouse #GameNight' });
  assert.ok(pecas.verificar(altRuim, skill.wc).problemas.some((p) => /alt/i.test(p.detalhe)));
});

test('prevoo: peça boa fica pronta; GTA, preço fora da tabela e TOULOUSE ausente derrubam; foto é opcional', () => {
  const bom = pecas.prevoo(pecas.limpar('post', POST), skill.wc, { fotosDisponiveis: ['porte'] });
  assert.equal(bom.pronto, true, JSON.stringify(bom.itens.filter((i) => !i.ok)));
  assert.ok(bom.itens.find((i) => i.id === 'foto').ok);
  const semFoto = pecas.prevoo(pecas.limpar('post', POST), skill.wc, { fotosDisponiveis: [] });
  assert.equal(semFoto.pronto, true, 'foto é opcional: não derruba'); assert.equal(semFoto.itens.find((i) => i.id === 'foto').ok, false);
  const gta = pecas.prevoo(pecas.limpar('post', { ...POST, image: { ...POST.image, titre: 'GTA 6 à Toulouse' } }), skill.wc, {});
  assert.equal(gta.pronto, false); assert.equal(gta.itens.find((i) => i.id === 'travas').ok, false);
  const caro = pecas.prevoo(pecas.limpar('post', { ...POST, legende: 'Game Night à Toulouse : 199 € la voiture.\nLien en bio.' }), skill.wc, {});
  assert.equal(caro.itens.find((i) => i.id === 'precos').ok, false);
  const semToulouse = pecas.prevoo(pecas.limpar('post', { ...POST, image: { ...POST.image, titre: 'Game Night mardi' } }), skill.wc, {});
  assert.equal(semToulouse.itens.find((i) => i.id === 'toulouse').ok, false);
  const story = pecas.prevoo(pecas.limpar('story', { frames: [{ fond: 'ciel', titre: 'TOULOUSE · ce soir', sticker: 'Sondage' }], alt_text: 'Un écran de story, nuit à Toulouse, texte lisible.' }), skill.wc, {});
  assert.ok(story.itens.some((i) => i.id === 'frames') && story.itens.some((i) => i.id === 'sticker'));
  const reel = pecas.prevoo(pecas.limpar('reel', { ...fixture().reels[0], capa: { fond: 'led', titre: 'TOULOUSE · 11:00 PM' }, alt_text: 'Couverture du Reel : porte Falcon ouverte, nuit à Toulouse.' }), skill.wc, {});
  assert.ok(reel.itens.some((i) => i.id === 'duracao') && reel.itens.some((i) => i.id === 'capa'));
});

test('doPacote: carrossel e story do pacote viram peças desenháveis, marcadas pela origem, e passam nas travas', () => {
  const p = fixture();
  const c = pecas.doPacote(p, 'carrousel'); assert.equal(c.formato, 'carrossel'); assert.equal(c.origem, 'pacote-carrousel'); assert.ok(c.slides.length >= 3); assert.match(c.slides[0].titre, /^TOULOUSE/);
  assert.equal(pecas.verificar(c, skill.wc).ok, true);
  const s = pecas.doPacote(p, 'story'); assert.equal(s.formato, 'story'); assert.equal(s.origem, 'pacote-story'); assert.ok(s.frames.length >= 1 && s.frames.length <= 3); assert.match(s.frames[0].titre, /^TOULOUSE/);
  assert.equal(pecas.verificar(s, skill.wc).ok, true);
  assert.equal(pecas.doPacote(p, 'reel'), null); assert.equal(pecas.doPacote({ reels: [] }, 'story'), null);
});

test('midia: guarda JPEG/PNG como arquivo, lista, escolhe a mais recente da etiqueta, remove; recusa tipo, tamanho e etiqueta errados', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twk-midia-')); const m = midia.abrir(dir);
  const png1x1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const a = m.guardar({ dataUrl: png1x1, etiqueta: 'porte', legenda: 'porta no Capitole', por: 'teste' });
  assert.match(a.id, /^porte-[0-9a-f]{10}$/); assert.ok(fs.existsSync(m.caminho(a.id).caminho)); assert.equal(m.caminho(a.id).mime, 'image/png');
  const b = m.guardar({ dataUrl: png1x1, etiqueta: 'porte', autorisation_image: true });
  assert.equal(m.listar().length, 2); assert.equal(m.escolher('porte').id, b.id, 'a mais recente da etiqueta'); assert.equal(m.escolher('nuit', { qualquer: false }), null); assert.equal(m.escolher('nuit').id, b.id, 'sem foto da etiqueta, a mais recente de todas');
  assert.throws(() => m.guardar({ dataUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', etiqueta: 'porte' }), /jpeg|png|webp|tipo/i);
  assert.throws(() => m.guardar({ dataUrl: png1x1, etiqueta: 'piscina' }), /etiqueta/i);
  assert.throws(() => m.guardar({ dataUrl: `data:image/png;base64,${'A'.repeat(Math.ceil(m.MAX_BYTES * 4 / 3) + 8)}`, etiqueta: 'porte' }), /tamanho|MB|grande/i);
  assert.equal(m.remover(a.id), true); assert.equal(m.caminho(a.id), null); assert.equal(m.listar().length, 1);
  assert.equal(m.remover('../../etc/passwd'), false, 'id fora do padrão nunca toca o disco');
});

test('zip-store: CRC32 de referência, cabeçalhos locais e central, nomes repetidos ganham sufixo, UTF-8', () => {
  assert.equal(zip.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
  const u8 = zip.criar([{ nome: 'LEIA-ME.txt', dados: 'Olá' }, { nome: 'a.png', dados: new Uint8Array([1, 2, 3]) }, { nome: 'a.png', dados: 'x' }], { quando: new Date('2026-12-06T19:00:00') });
  const le32 = (o) => u8[o] | (u8[o + 1] << 8) | (u8[o + 2] << 16) | (u8[o + 3] << 24);
  assert.equal(le32(0) >>> 0, 0x04034b50, 'assinatura do cabeçalho local');
  assert.equal(le32(u8.length - 22) >>> 0, 0x06054b50, 'fim do diretório central');
  assert.equal(u8[u8.length - 22 + 10] | (u8[u8.length - 22 + 11] << 8), 3, 'três entradas');
  const txt = Buffer.from(u8).toString('latin1');
  assert.ok(txt.includes('LEIA-ME.txt') && txt.includes('a.png') && txt.includes('a-2.png'));
  assert.ok(Buffer.from(u8).includes(Buffer.from('Olá', 'utf8')));
});

test('traduction_pt: string antiga vira { legende }; objeto por campo é mantido com teto; vazio vira null', () => {
  const velha = pecas.limpar('post', { ...POST, traduction_pt: 'Terça, Game Night em Toulouse.' });
  assert.deepEqual(velha.traduction_pt, { ecran: '', legende: 'Terça, Game Night em Toulouse.', alt_text: '', premier_commentaire: '' });
  const nova = pecas.limpar('post', { ...POST, traduction_pt: { ecran: 'TOULOUSE · Game Night', legende: 'Terça 9:00 PM.', alt_text: 'Tesla à noite.', premier_commentaire: 'E você?', extra: 'x' } });
  assert.deepEqual(nova.traduction_pt, { ecran: 'TOULOUSE · Game Night', legende: 'Terça 9:00 PM.', alt_text: 'Tesla à noite.', premier_commentaire: 'E você?' });
  assert.equal(pecas.limpar('post', { ...POST, traduction_pt: {} }).traduction_pt, null);
  assert.equal(pecas.limpar('post', { ...POST, traduction_pt: 42 }).traduction_pt, null);
});
