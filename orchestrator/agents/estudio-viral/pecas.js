'use strict';
/**
 * Peças sob medida (19/11, pedido do Márlon; v2 em 06/12/2026: « posts perfeitos »): a pessoa dá a direção (formato + ideia),
 * o modelo cria a peça inteira e o painel entrega pronta para baixar e postar, com legenda, texto alternativo e primeiro
 * comentário. Formatos: reel (roteiro + capa), post (uma imagem), carrossel (3 a 10 imagens), story (1 a 5 quadros).
 * A imagem é desenhada no navegador (render-canvas.js) a partir dos campos daqui, sobre uma foto da biblioteca de mídia
 * quando há uma; o modelo nunca gera pixel, só texto e direção visual (layout, fundo, foto preferida).
 *
 * Toda peça passa pelas mesmas travas do pacote (wc.js da skill): texto de imagem = contexto `ecran`, legenda = `legende`.
 * `prevoo()` é a lista de conferência de publicação: cada item com ok/falha e o motivo, sem modelo, sem rede.
 */
const pacoteMod = require('./pacote.js');

const FORMATOS = ['reel', 'post', 'carrossel', 'story'];
const FUNDOS = ['nuit', 'led', 'ciel', 'interieur', 'noir'];
/** Layouts que o navegador sabe desenhar. `titre` é o padrão; os outros mudam a hierarquia, não a identidade. */
const LAYOUTS = ['titre', 'prix', 'avis', 'citation', 'liste', 'comparatif'];
/** Etiquetas da biblioteca de mídia (o modelo pede uma; o painel escolhe a foto mais recente com essa etiqueta). */
const ETIQUETAS_FOTO = ['porte', 'interieur', 'nuit', 'ville', 'julien', 'detail', 'autre'];
const STORY_MAX = 5; const CARROSSEL_MAX = 10;
const MAX_PALAVRAS_TITRE = 6; const MAX_PALAVRAS_SOUS_TITRE = 14; const MAX_PALAVRAS_LINHA = 12;

const txt = (v, max) => String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, max);
const fundo = (f) => (FUNDOS.includes(f) ? f : 'nuit');
const layout = (l, padrao = 'titre') => (LAYOUTS.includes(l) ? l : padrao);
const etiqueta = (e) => (ETIQUETAS_FOTO.includes(e) ? e : null);
const idFoto = (v) => (/^[a-z0-9-]{4,40}$/i.test(String(v || '')) ? String(v) : null);
const palavras = (s) => String(s || '').split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
const lista = (a, n, f) => (Array.isArray(a) ? a.slice(0, n).map(f).filter(Boolean) : []);

/** Um quadro de imagem (post, story ou slide de carrossel): o que o navegador desenha. */
function quadro(b, { padraoLayout = 'titre', maxSous = 140 } = {}) {
  const q = b && typeof b === 'object' ? b : {};
  return {
    fond: fundo(q.fond), layout: layout(q.layout, padraoLayout),
    titre: txt(q.titre, 60), sous_titre: txt(q.sous_titre != null ? q.sous_titre : q.texte, maxSous), bas: txt(q.bas, 60),
    lignes: lista(q.lignes, 6, (l) => txt(l, 70) || null),
    photo_tag: etiqueta(q.photo_tag), photo: idFoto(q.photo),
  };
}

/** Normaliza o que veio do modelo (ou da edição) para o formato pedido; descarta o resto. */
/** Tradução PT-BR por campo. Aceita a string antiga (vira { legende }) ou o objeto { ecran, legende, alt_text, premier_commentaire }. */
function traducao(t) {
  if (!t) return null;
  if (typeof t === 'string') return { ecran: '', legende: txt(t, 2400), alt_text: '', premier_commentaire: '' };
  if (typeof t !== 'object') return null;
  const o = { ecran: txt(t.ecran, 1200), legende: txt(t.legende, 2400), alt_text: txt(t.alt_text, 500), premier_commentaire: txt(t.premier_commentaire, 600) };
  return Object.values(o).some(Boolean) ? o : null;
}
function limpar(formato, bruto) {
  const b = bruto && typeof bruto === 'object' ? bruto : {};
  const base = {
    formato, titre: txt(b.titre, 80), legende: txt(b.legende, 2200),
    hashtags: (Array.isArray(b.hashtags) ? b.hashtags : []).map((h) => txt(h, 40)).filter((h) => /^#[\p{L}\p{N}_]+$/u.test(h)).slice(0, 8),
    alt_text: txt(b.alt_text, 500), premier_commentaire: txt(b.premier_commentaire, 600),
    pourquoi: txt(b.pourquoi, 500), traduction_pt: traducao(b.traduction_pt),
  };
  if (formato === 'post') return { ...base, image: quadro(b.image, { maxSous: 110 }) };
  if (formato === 'story') {
    // v1 tinha `image` + `sticker`; v2 tem `frames` (1 a 5 quadros, cada um com o próprio sticker). Os dois entram.
    const brutos = Array.isArray(b.frames) && b.frames.length ? b.frames : (b.image ? [{ ...b.image, sticker: b.sticker }] : []);
    const frames = brutos.slice(0, STORY_MAX).map((f) => ({ ...quadro(f), sticker: txt(f && f.sticker, 80) })).filter((f) => f.titre || f.sous_titre);
    if (frames[0] && typeof b.sticker === 'string' && b.sticker.trim() && b.sticker !== frames[0].sticker) frames[0].sticker = txt(b.sticker, 80); // sticker solto sobre frames: vale para o primeiro quadro
    return { ...base, frames, image: frames[0] ? { fond: frames[0].fond, layout: frames[0].layout, titre: frames[0].titre, sous_titre: frames[0].sous_titre, bas: frames[0].bas, photo_tag: frames[0].photo_tag, photo: frames[0].photo } : quadro(null), sticker: frames[0] ? frames[0].sticker : '' };
  }
  if (formato === 'carrossel') {
    const slides = lista(b.slides, CARROSSEL_MAX, (s) => { const q = quadro(s, { maxSous: 180 }); return q.titre || q.sous_titre ? q : null; });
    return { ...base, slides };
  }
  // reel: o Reel em si fica em `reel`, no formato do pacote; a capa é um quadro 9:16 com o gancho
  return { ...base, capa: b.capa ? quadro(b.capa) : null };
}

const okPreco = (g) => !(g.id === 'prix' && /batem com a tabela/i.test(g.message));
const temToulouse = (s) => /toulouse/i.test(String(s || ''));
const temCta = (s) => /lien (en|dans la) bio|lien dans le profil|whatsapp|réserve|reserve/i.test(String(s || ''));

/** Mede a peça com as travas da skill. Devolve { ok, problemas: [{tipo, detalhe}], medidas }. */
function verificar(peca, wc) {
  const problemas = []; const medidas = {};
  const bloqueia = (d) => problemas.push({ tipo: 'bloqueia', detalhe: d }); const aviso = (d) => problemas.push({ tipo: 'aviso', detalhe: d });
  if (peca.formato === 'reel') {
    const v = pacoteMod.verificarReel(peca.reel || {}, wc); problemas.push(...v.problemas); Object.assign(medidas, v.medidas);
    if (peca.capa) { for (const t of [peca.capa.titre, peca.capa.sous_titre]) if (t) for (const g of wc.travas(t, 'ecran').filter(okPreco)) (g.niveau === 'bloquant' ? bloqueia : aviso)(`capa « ${t} »: ${g.message}`); if (!temToulouse(`${peca.capa.titre} ${peca.capa.sous_titre}`)) aviso('TOULOUSE não aparece na capa do Reel'); if (palavras(peca.capa.titre) > MAX_PALAVRAS_TITRE) aviso(`capa com ${palavras(peca.capa.titre)} palavras no título (máximo ${MAX_PALAVRAS_TITRE})`); }
    else aviso('Reel sem capa: a grade do perfil mostra o primeiro quadro do vídeo');
    verificarTextosExtras(peca, wc, bloqueia, aviso);
    return { ok: !problemas.some((p) => p.tipo === 'bloqueia'), problemas, medidas };
  }
  const quadros = peca.formato === 'carrossel' ? (peca.slides || []).map((s, i) => [`slide ${i + 1}`, s]) : peca.formato === 'story' ? (peca.frames || []).map((f, i) => [`quadro ${i + 1}`, f]) : [['imagem', peca.image || {}]];
  for (const [onde, q] of quadros) {
    for (const t of [q.titre, q.sous_titre, q.bas, ...(q.lignes || [])]) if (t) for (const g of wc.travas(t, 'ecran').filter(okPreco)) (g.niveau === 'bloquant' ? bloqueia : aviso)(`${onde} « ${t} »: ${g.message}`);
    if (palavras(q.titre) > MAX_PALAVRAS_TITRE) aviso(`${onde}: título com ${palavras(q.titre)} palavras (máximo ${MAX_PALAVRAS_TITRE}, para ler no celular)`);
    if (palavras(q.sous_titre) > MAX_PALAVRAS_SOUS_TITRE + (peca.formato === 'carrossel' ? 11 : 0)) aviso(`${onde}: subtítulo com ${palavras(q.sous_titre)} palavras, longo para uma imagem`);
    for (const l of q.lignes || []) if (palavras(l) > MAX_PALAVRAS_LINHA) aviso(`${onde}: linha « ${l} » longa demais para a lista`);
    if (q.layout === 'liste' && (q.lignes || []).length < 2) aviso(`${onde}: layout de lista com menos de 2 linhas`);
    if (q.layout === 'comparatif' && (q.lignes || []).length < 2) aviso(`${onde}: layout comparativo precisa de 2 linhas (um lado cada)`);
    if (q.sticker) for (const g of wc.travas(q.sticker, 'ecran').filter(okPreco)) if (g.niveau === 'bloquant') bloqueia(`${onde} sticker: ${g.message}`);
  }
  if (peca.formato === 'carrossel') {
    if (quadros.length < 3) bloqueia('carrossel com menos de 3 slides');
    if (quadros.length > 8) aviso(`carrossel com ${quadros.length} slides: de 5 a 8 é o que se lê até o fim`);
    const primeiro = quadros[0] && quadros[0][1]; const ultimo = quadros[quadros.length - 1] && quadros[quadros.length - 1][1];
    if (primeiro && !temToulouse(`${primeiro.titre} ${primeiro.sous_titre}`)) aviso('TOULOUSE não aparece no primeiro slide');
    if (primeiro && primeiro.titre) { const a = wc.noterAccroche(`${primeiro.titre} | ${primeiro.titre}`); medidas.capa = { note: a.note, verdict: a.verdict }; if (a.verdict === 'FRACA') aviso(`capa do carrossel FRACA (${a.note}): a capa vale um gancho`); }
    if (ultimo && quadros.length >= 3 && !temCta(`${ultimo.titre} ${ultimo.sous_titre} ${ultimo.bas}`) && !/€/.test(`${ultimo.titre} ${ultimo.sous_titre} ${ultimo.bas}`)) aviso('último slide sem o caminho (« lien en bio ») nem o preço: o carrossel termina sem entregar');
  } else if (peca.formato === 'story') {
    if (!quadros.length) bloqueia('story sem quadro');
    if (quadros[0] && !temToulouse(`${quadros[0][1].titre} ${quadros[0][1].sous_titre}`)) aviso('TOULOUSE não aparece no primeiro quadro da story');
    if (quadros.length > 1 && !quadros.some(([, q]) => q.sticker)) aviso('sequência de story sem nenhum sticker (enquete, pergunta ou link)');
  } else if (!temToulouse(`${(peca.image || {}).titre} ${(peca.image || {}).sous_titre}`)) aviso('TOULOUSE não aparece na imagem');
  if (peca.formato !== 'story' || peca.legende) {
    const l = wc.legende(`${peca.legende || ''}\n${(peca.hashtags || []).join(' ')}`.trim());
    medidas.legende = { linhas: l.linhas.filter((x) => x.estado !== 'ok').map((x) => `${x.nome}: ${x.detalhe}`), coupe: l.coupe };
    for (const x of l.linhas) if (x.estado === 'falha') bloqueia(`legenda: ${x.nome} — ${x.detalhe}`);
    for (const g of l.garde_fous.filter(okPreco)) { if (g.niveau === 'bloquant' || /fora da tabela/i.test(g.message)) bloqueia(`legenda: ${g.message}`); else aviso(`legenda: ${g.message}`); }
    for (const c of l.cliches || []) aviso(`clichê na legenda: « ${c.terme} »`);
    if (!(peca.hashtags || []).some((h) => /^#toulouse$/i.test(h))) aviso('falta #Toulouse nos hashtags');
  }
  verificarTextosExtras(peca, wc, bloqueia, aviso);
  return { ok: !problemas.some((p) => p.tipo === 'bloqueia'), problemas, medidas };
}

/** Texto alternativo e primeiro comentário: passam pelas travas de legenda; o alt não leva hashtag nem pedido. */
function verificarTextosExtras(peca, wc, bloqueia, aviso) {
  if (peca.alt_text) {
    for (const g of wc.travas(peca.alt_text, 'legende').filter(okPreco)) (g.niveau === 'bloquant' ? bloqueia : aviso)(`texto alternativo: ${g.message}`);
    if (/#/.test(peca.alt_text)) aviso('texto alternativo com hashtag: ele descreve a imagem para quem não a vê, não vende');
    if (palavras(peca.alt_text) < 6) aviso('texto alternativo curto demais para descrever a imagem');
  } else if (peca.formato !== 'reel') aviso('sem texto alternativo: o Instagram pede um por imagem (acessibilidade e busca)');
  if (peca.premier_commentaire) for (const g of wc.travas(peca.premier_commentaire, 'legende').filter(okPreco)) (g.niveau === 'bloquant' ? bloqueia : aviso)(`primeiro comentário: ${g.message}`);
}

/**
 * Lista de conferência de publicação (« pré-voo »): o que a pessoa olha antes de apertar Publicar. Determinística.
 * Cada item: { id, rotulo, ok, detalhe }. `pronto` = nenhum item obrigatório falhou. Itens opcionais têm `opcional: true`.
 */
function prevoo(peca, wc, { fotosDisponiveis = null } = {}) {
  if (Array.isArray(fotosDisponiveis)) fotosDisponiveis = fotosDisponiveis.length; // aceita a lista ou a contagem
  const v = verificar(peca, wc);
  const itens = []; const item = (id, rotulo, ok, detalhe = '', opcional = false) => itens.push({ id, rotulo, ok: !!ok, detalhe, ...(opcional ? { opcional: true } : {}) });
  item('travas', 'Travas do projeto', v.ok, v.ok ? 'nenhum bloqueio' : v.problemas.filter((p) => p.tipo === 'bloqueia').map((p) => p.detalhe).join(' · '));
  const quadros = peca.formato === 'carrossel' ? peca.slides || [] : peca.formato === 'story' ? peca.frames || [] : peca.formato === 'post' ? [peca.image || {}] : peca.capa ? [peca.capa] : [];
  const primeiro = quadros[0] || {};
  item('toulouse', 'TOULOUSE na primeira imagem', temToulouse(`${primeiro.titre} ${primeiro.sous_titre}`) || (peca.formato === 'reel' && temToulouse(((peca.reel || {}).texte_ecran || [{}])[0].texte)), '', peca.formato === 'reel' && !peca.capa);
  if (quadros.length) { const longos = quadros.filter((q) => palavras(q.titre) > MAX_PALAVRAS_TITRE).length; item('legivel', 'Título legível no celular (até 6 palavras)', longos === 0, longos ? `${longos} imagem(ns) com título longo` : ''); }
  if (peca.formato !== 'story' || peca.legende) {
    const l = wc.legende(`${peca.legende || ''}\n${(peca.hashtags || []).join(' ')}`.trim());
    const primeira = (l.linhas || []).find((x) => /primeira linha/i.test(x.nome));
    item('legenda', 'Legenda: primeira linha inteira antes do « … plus »', !primeira || primeira.estado === 'ok', primeira ? primeira.detalhe : '');
    const n = (peca.hashtags || []).length;
    item('hashtags', 'Hashtags: de 3 a 5, com #Toulouse e #WantedChauffeur', n >= 3 && n <= 5 && (peca.hashtags || []).some((h) => /^#toulouse$/i.test(h)) && (peca.hashtags || []).some((h) => /^#wantedchauffeur$/i.test(h)), `${n} hashtag(s)`);
    const ctas = (String(peca.legende || '').match(/lien (en|dans la) bio|lien dans le profil|whatsapp/gi) || []).length;
    item('cta', 'Um pedido só na legenda', ctas === 1, ctas === 0 ? 'nenhum caminho (« Lien en bio. »)' : ctas > 1 ? `${ctas} pedidos` : '');
  }
  if (peca.formato !== 'reel') item('alt', 'Texto alternativo escrito', !!peca.alt_text, peca.alt_text ? `${palavras(peca.alt_text)} palavras` : 'o Instagram pede um por imagem');
  item('comentario', 'Primeiro comentário pronto', !!peca.premier_commentaire, '', true);
  // a trava `prix` da skill já compara cada valor em euros com a tabela aprovada (garde-fous.json); aqui só se lê o veredito
  const precos = (JSON.stringify(peca).match(/\d+(?:[.,]\d+)? ?€/g) || []).length;
  const foraTabela = v.problemas.filter((p) => /fora da tabela/i.test(p.detalhe));
  item('precos', 'Preços só da tabela aprovada', foraTabela.length === 0, foraTabela.length ? foraTabela.map((p) => p.detalhe).join(' · ') : precos ? `${precos} preço(s) conferido(s) com a tabela` : 'sem preço');
  if (peca.formato === 'story') { item('frames', 'Story em sequência (1 a 5 quadros)', quadros.length >= 1 && quadros.length <= STORY_MAX, `${quadros.length} quadro(s)`); item('sticker', 'Sticker em pelo menos um quadro', quadros.some((q) => q.sticker), '', true); }
  if (peca.formato === 'carrossel') { item('slides', 'De 5 a 8 slides', quadros.length >= 5 && quadros.length <= 8, `${quadros.length} slides`, true); const u = quadros[quadros.length - 1] || {}; item('fecho', 'Último slide entrega (preço ou caminho)', temCta(`${u.titre} ${u.sous_titre} ${u.bas}`) || /€/.test(`${u.titre} ${u.sous_titre} ${u.bas}`)); }
  if (peca.formato === 'reel') {
    const m = v.medidas || {}; const r = peca.reel || {};
    item('duracao', 'Duração entre 10 e 15 s', m.duree_s == null || (m.duree_s >= 10 && m.duree_s <= 15), m.duree_s != null ? `${m.duree_s} s` : '');
    item('assinatura', 'Assinatura « Vous jouez. On conduit. » no fim', (r.texte_ecran || []).some((t) => /vous jouez/i.test(t.texte)));
    item('capa', 'Capa do Reel com o gancho', !!peca.capa, '', true);
    item('tournage', 'Lista de filmagem: LED só parado, câmera fixa', !(r.tournage && r.tournage.voiture_arret === false && /led/i.test(JSON.stringify(r.plans || []))));
  }
  const comFoto = quadros.some((q) => q.photo || q.photo_tag);
  item('foto', 'Foto real da biblioteca (em vez de só fundo)', comFoto && (fotosDisponiveis === null || fotosDisponiveis > 0), comFoto ? (fotosDisponiveis === 0 ? 'a biblioteca está vazia: o desenho usa o fundo' : '') : 'o desenho usa só o fundo da marca', true);
  item('horario', 'Publicar às 7:00 PM (horário de Paris)', true, 'regra do plano; story a qualquer hora', true);
  const pronto = itens.filter((i) => !i.opcional).every((i) => i.ok);
  return { pronto, itens, problemas: v.problemas, medidas: v.medidas };
}

/** Transforma o carrossel ou a story do pacote diário (texto puro) numa peça desenhável. Sem modelo: corte e etiqueta. */
function doPacote(pacote, tipo) {
  const corta = (s, n) => { const w = String(s || '').trim().split(/\s+/); return w.length <= n ? w.join(' ') : `${w.slice(0, n).join(' ')}…`; };
  const legende = (pacote.reels || [])[0] ? (pacote.reels[0].legende || '') : '';
  const hashtags = (pacote.reels || [])[0] ? (pacote.reels[0].hashtags || []).slice(0, 5) : ['#Toulouse', '#WantedChauffeur'];
  if (tipo === 'carrousel' && pacote.carrousel && Array.isArray(pacote.carrousel.slides) && pacote.carrousel.slides.length) {
    const sl = pacote.carrousel.slides.map((s, i) => { const t = typeof s === 'string' ? s : `${(s && s.titre) || ''} ${(s && s.texte) || ''}`.trim(); const frase = t.split(/(?<=[.!?…])\s+/); return { fond: FUNDOS[i % FUNDOS.length], layout: i === 0 ? 'avis' : 'titre', titre: i === 0 ? `TOULOUSE · ${corta(pacote.carrousel.titre, 4)}` : corta(frase[0], MAX_PALAVRAS_TITRE), sous_titre: i === 0 ? corta(t, 20) : corta(frase.slice(1).join(' ') || '', 25), bas: i === pacote.carrousel.slides.length - 1 ? 'lien en bio' : '' }; });
    return { ...limpar('carrossel', { titre: pacote.carrousel.titre, slides: sl, legende: legende || `${pacote.carrousel.titre}\nLien en bio.`, hashtags, alt_text: `Carrousel de ${sl.length} images sur fond de nuit à Toulouse : ${corta(pacote.carrousel.titre, 12)}.`, pourquoi: 'Carrossel do pacote do dia, desenhado para publicar.' }), origem: 'pacote-carrousel' };
  }
  if (tipo === 'story' && pacote.story && pacote.story.texte) {
    const frases = String(pacote.story.texte).split(/(?<=[.!?…])\s+|\n+/).filter(Boolean).slice(0, 3);
    const frames = frases.map((f, i) => ({ fond: ['nuit', 'ciel', 'led'][i % 3], layout: i === frases.length - 1 && /\?/.test(f) ? 'citation' : 'titre', titre: i === 0 ? `TOULOUSE · ${corta(f, 4)}` : corta(f, MAX_PALAVRAS_TITRE), sous_titre: i === 0 ? '' : corta(f, MAX_PALAVRAS_SOUS_TITRE), sticker: i === frases.length - 1 ? (pacote.story.sticker || '') : '' }));
    return { ...limpar('story', { titre: 'Story du jour', frames, legende: '', hashtags: [], alt_text: `Story en ${frames.length} écran(s), nuit à Toulouse : ${corta(pacote.story.texte, 14)}.`, pourquoi: 'Story do pacote do dia, desenhada para publicar.' }), origem: 'pacote-story' };
  }
  return null;
}

module.exports = { FORMATOS, FUNDOS, LAYOUTS, ETIQUETAS_FOTO, STORY_MAX, CARROSSEL_MAX, limpar, quadro, verificar, prevoo, doPacote };
