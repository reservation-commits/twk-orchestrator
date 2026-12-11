/* Kit de publicação de uma peça: um .zip com as imagens em PNG, a legenda, o texto alternativo, o primeiro comentário,
   a lista de conferência e (num Reel) o roteiro e as legendas .srt. Serve o painel (/estudio) e a página do Julien
   (/studio/<dia>). Depende de WCRender (desenho) e WCZip (zip). Nada aqui publica: o zip vai para o telefone ou o
   computador de quem posta.
   window.WCKit.desenharPeca(peca, urlFoto) → [canvas]   · window.WCKit.baixar({ dia, peca, urlFoto, srt, idioma }) */
(() => {
  'use strict';
  const quadrosDe = (p) => (p.formato === 'carrossel' ? p.slides || [] : p.formato === 'story' ? (p.frames && p.frames.length ? p.frames : (p.image ? [p.image] : [])) : p.formato === 'reel' ? (p.capa ? [p.capa] : []) : [p.image || {}]);
  const formatoQuadro = (p) => (p.formato === 'reel' ? 'capa' : p.formato);

  /** Desenha todos os quadros de uma peça, com as fotos da biblioteca por baixo quando a peça as pede. `urlFoto(id)` dá a URL. */
  async function desenharPeca(p, urlFoto) {
    await window.WCRender.prontas();
    const qs = quadrosDe(p); const saida = [];
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i]; const im = q.photo && urlFoto ? await window.WCRender.carregarFoto(urlFoto(q.photo)) : null;
      saida.push(window.WCRender.imagem({ ...q, formato: formatoQuadro(p), contador: p.formato === 'carrossel' ? `${i + 1}/${qs.length}` : '', seed: i + 3, foto: im }));
    }
    if (p.formato === 'reel') for (const t of (p.reel && p.reel.texte_ecran) || []) saida.push(window.WCRender.overlay({ texte: t.texte }));
    return saida;
  }
  const nomeImagem = (dia, p, i, total) => `wanted-chauffeur-${dia}-${p.id || 'peca'}-${p.formato}${total > 1 ? `-${String(i + 1).padStart(2, '0')}` : ''}.png`;

  const TX = {
    pt: { leia: 'LEIA-ME', ordem: 'Ordem de publicação', legenda: 'legenda.txt', alt: 'texto-alternativo.txt', com: 'primeiro-comentario.txt', lista: 'conferencia.txt', roteiro: 'roteiro.txt', ok: 'OK', nao: 'FALTA', opc: '(opcional)',
      passos: (p) => [`1. Abra o Instagram e crie ${p.formato === 'story' ? 'uma story' : p.formato === 'reel' ? 'um Reel' : 'um post'}${p.formato === 'carrossel' ? ' com as imagens na ordem dos números' : ''}.`, p.formato === 'story' ? '2. Um quadro por story, na ordem; adicione o sticker indicado em cada um.' : '2. Cole a legenda (legenda.txt). Hashtags já estão no fim.', '3. Em « Acessibilidade », cole o texto alternativo (texto-alternativo.txt) em cada imagem.', '4. Publique. Depois, poste você mesmo o primeiro comentário (primeiro-comentario.txt).', p.formato === 'reel' ? '5. No CapCut: importe o .srt em Texto → Legendas; use a capa.png como miniatura.' : '5. Horário do plano: 7:00 PM (Paris). Story: a qualquer hora.'] },
    fr: { leia: 'LISEZ-MOI', ordem: 'Ordre de publication', legenda: 'legende.txt', alt: 'texte-alternatif.txt', com: 'premier-commentaire.txt', lista: 'verification.txt', roteiro: 'scenario.txt', ok: 'OK', nao: 'À CORRIGER', opc: '(facultatif)',
      passos: (p) => [`1. Ouvre Instagram et crée ${p.formato === 'story' ? 'une story' : p.formato === 'reel' ? 'un Reel' : 'un post'}${p.formato === 'carrossel' ? ' avec les images dans l’ordre des numéros' : ''}.`, p.formato === 'story' ? '2. Un écran par story, dans l’ordre ; ajoute le sticker indiqué sur chacun.' : '2. Colle la légende (legende.txt). Les hashtags sont déjà à la fin.', '3. Dans « Accessibilité », colle le texte alternatif (texte-alternatif.txt) sur chaque image.', '4. Publie. Puis poste toi-même le premier commentaire (premier-commentaire.txt).', p.formato === 'reel' ? '5. Dans CapCut : importe le .srt (Texte → Sous-titres) ; utilise capa.png comme couverture.' : '5. Heure du plan : 7:00 PM. Story : à toute heure.'] },
  };
  const ROTULO_FR = { travas: 'Règles du projet', toulouse: 'TOULOUSE sur la première image', legivel: 'Titre lisible (6 mots max)', legenda: 'Légende : première ligne entière', hashtags: 'Hashtags : 3 à 5, #Toulouse et #WantedChauffeur', cta: 'Un seul appel : « Lien en bio »', alt: 'Texte alternatif écrit', comentario: 'Premier commentaire prêt', precos: 'Prix de la grille seulement', frames: 'Story en séquence (1 à 5)', sticker: 'Un sticker au moins', slides: '5 à 8 slides', fecho: 'Dernier slide : prix ou chemin', duracao: 'Durée entre 10 et 15 s', assinatura: 'Signature « Vous jouez. On conduit. »', capa: 'Couverture du Reel', tournage: 'Tournage : LED à l’arrêt, caméra fixe', foto: 'Photo réelle de la bibliothèque', horario: 'Publier à 7:00 PM' };

  function textoLista(prevoo, idioma) {
    const t = TX[idioma]; if (!prevoo || !prevoo.itens) return '';
    return [`${idioma === 'fr' ? 'VÉRIFICATION AVANT DE PUBLIER' : 'CONFERÊNCIA ANTES DE PUBLICAR'} · ${prevoo.pronto ? (idioma === 'fr' ? 'PRÊT' : 'PRONTO') : (idioma === 'fr' ? 'À CORRIGER' : 'A CORRIGIR')}`, '', ...prevoo.itens.map((i) => `[${i.ok ? t.ok : t.nao}] ${idioma === 'fr' ? ROTULO_FR[i.id] || i.rotulo : i.rotulo}${i.opcional ? ` ${t.opc}` : ''}${i.detalhe ? ` — ${i.detalhe}` : ''}`)].join('\n');
  }
  function roteiro(r) {
    if (!r) return '';
    return [`Reel · ${r.titre || ''}`, '', `L'idée : ${r.idee || ''}`, '', 'Les plans :', ...(r.plans || []).map((p, i) => `${i + 1}. (${String(p.duree_s).replace('.', ',')} s) ${p.description}`), '', 'Texte à l\'écran :', ...(r.texte_ecran || []).map((t) => `- ${t.quand || ''} : ${t.texte}`), '', (r.voix_off || []).filter(Boolean).length ? `Voix off : ${(r.voix_off || []).filter(Boolean).map((v) => `« ${v} »`).join(' … ')}` : 'Sans voix : l\'écran porte tout.'].join('\n');
  }

  /** Monta e baixa o zip. `srt`: texto .srt já obtido (Reel), ou null. `prevoo`: a lista vinda do servidor. */
  async function baixar({ dia, peca, urlFoto = null, srt = null, prevoo = null, idioma = 'pt', aoAvisar = () => {} }) {
    const t = TX[idioma] || TX.pt; const cvs = await desenharPeca(peca, urlFoto); const arquivos = [];
    const qs = quadrosDe(peca); const nImg = qs.length;
    for (let i = 0; i < cvs.length; i++) {
      const b = await window.WCRender.blob(cvs[i]); const u8 = new Uint8Array(await b.arrayBuffer());
      const nome = peca.formato === 'reel' ? (i === 0 && peca.capa ? 'capa.png' : `texte-ecran-${String(i + 1 - (peca.capa ? 1 : 0)).padStart(2, '0')}.png`) : nomeImagem(dia, peca, i, nImg);
      arquivos.push({ nome, dados: u8 });
    }
    const legenda = `${peca.legende || ''}\n${(peca.hashtags || []).join(' ')}`.trim();
    if (legenda) arquivos.push({ nome: t.legenda, dados: legenda });
    if (peca.alt_text) arquivos.push({ nome: t.alt, dados: peca.alt_text });
    if (peca.premier_commentaire) arquivos.push({ nome: t.com, dados: peca.premier_commentaire });
    if (peca.formato === 'story') arquivos.push({ nome: idioma === 'fr' ? 'stickers.txt' : 'stickers.txt', dados: qs.map((q, i) => `${i + 1}. ${q.sticker || (idioma === 'fr' ? '(sans sticker)' : '(sem sticker)')}`).join('\n') });
    if (peca.formato === 'reel') { arquivos.push({ nome: t.roteiro, dados: roteiro(peca.reel) }); if (srt) arquivos.push({ nome: `wanted-chauffeur-${dia}-${peca.id}.srt`, dados: srt }); }
    const lista = textoLista(prevoo || peca.prevoo, idioma); if (lista) arquivos.push({ nome: t.lista, dados: lista });
    arquivos.unshift({ nome: `${t.leia}.txt`, dados: [`Wanted Chauffeur · ${dia} · ${peca.titre || peca.id}`, '', t.ordem, ...t.passos(peca), '', 'Vous jouez. On conduit. · @wantedchauffeur'].join('\n') });
    const zip = window.WCZip.criar(arquivos);
    const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' })); const a = document.createElement('a'); a.href = url; a.download = `wanted-chauffeur-${dia}-${peca.id || 'peca'}-kit.zip`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    aoAvisar(arquivos.length);
    return arquivos.length;
  }

  window.WCKit = { desenharPeca, baixar, textoLista, quadrosDe, ROTULO_FR };
})();
