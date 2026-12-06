/* Área « Criar » (v2, 06/12/2026): biblioteca de fotos → briefing (formato + direção) → a IA cria a peça inteira → prévia
   desenhada sobre a foto → pré-voo (lista de conferência) → kit de publicação (.zip) ou imagens soltas.
   Também desenha as peças guardadas no pacote do dia (Hoje) e transforma o carrossel/story do pacote em peça.
   Depende de estudio.js (api, toast…) via WCCriar.ligar(), de WCRender, WCKit e WCZip. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let H = null; // { api, S, toast, copiar, cor, textoJulien }
  const FORMATOS = [['reel', 'Reel', 'Roteiro de 12 s para o Julien filmar, com capa, textos de tela em PNG, legenda e .srt.'], ['post', 'Post', 'Uma imagem 4:5 pronta, com legenda, texto alternativo e primeiro comentário.'], ['carrossel', 'Carrossel', 'De 5 a 8 imagens 4:5, capa que promete e último slide que entrega.'], ['story', 'Story', 'Sequência de 1 a 5 quadros 9:16, com o sticker de cada um.']];
  const SUGESTOES = { reel: ['a porta Falcon abrindo no Pont-Neuf à meia-noite, sem voz', 'reação de quem descobre a PS5 no banco de trás (sem rosto)', 'o Marché de Noël do Capitole visto de dentro do carro'], post: ['o preço da Game Night explicado em uma imagem, layout de preço', 'cartaz « RECHERCHÉ » anunciando a Noël Ride até 27/12', 'o teto estrelado, com a frase « Vous jouez. On conduit. »'], carrossel: ['tudo o que tem na banquette arrière, um item por slide', 'as 5 regras de bordo, com humor, uma por slide', 'Transfer, Night Ride, Game Night, Soirée: um slide por produto, com preço'], story: ['enquete: ce soir tu joues où ? salon / banquette', 'contagem regressiva para a Game Night de terça, 3 quadros', 'pergunta: qual jogo você levaria para 3 h no banco de trás?'] };
  const ETIQUETA_NOME = { porte: 'A porta', interieur: 'Interior', nuit: 'Noite', ville: 'Toulouse', julien: 'Julien', detail: 'Detalhe', autre: 'Outra' };
  const LAYOUT_NOME = { titre: 'título', prix: 'preço', avis: 'cartaz', citation: 'citação', liste: 'lista', comparatif: 'comparativo' };
  // idioma de leitura das peças: FR = o original que vai ao Instagram; PT = tradução da IA, só para ler
  const lerIdioma = () => { try { return localStorage.getItem('wc_idioma_peca') === 'pt' ? 'pt' : 'fr'; } catch { return 'fr'; } };
  let idioma = lerIdioma();
  const tr = (p) => (p.traduction_pt && typeof p.traduction_pt === 'object' ? p.traduction_pt : p.traduction_pt ? { legende: p.traduction_pt } : {});
  /** Bloco de texto com botão de copiar: em PT mostra a tradução (se houver) e o botão copia sempre o FRANCÊS, que é o que se publica. */
  function textoBloco(p, campo, rotulo, fr) {
    if (!fr) return '';
    const pt = tr(p)[campo]; const mostraPt = idioma === 'pt' && pt;
    return `<div class="copiavel com-btn${mostraPt ? ' pt-view' : ''}" lang="${mostraPt ? 'pt-BR' : 'fr'}" style="font-size:${campo === 'legende' ? '13.5px' : '12.5px'}${campo === 'legende' ? '' : ';color:var(--texto-2)'}">${rotulo ? `<span class="eyebrow">${rotulo}${mostraPt ? ' · tradução' : ''}</span><br>` : ''}${esc(mostraPt ? pt : fr)}${idioma === 'pt' && !pt ? '<br><span class="eyebrow">sem tradução desta parte</span>' : ''}<button class="btn mini" type="button" data-copiar="${esc(fr)}" title="Copia o original em francês">Copiar${mostraPt ? ' FR' : ''}</button></div>`;
  }
  let fontesOk = false;
  async function fontes() { if (!fontesOk) { await window.WCRender.prontas(); fontesOk = true; } }

  // ---- fotos: no painel a API exige a chave no cabeçalho, e a CSP só deixa img-src 'self' e data:, então cada foto
  // é buscada com a chave e guardada aqui como data URL (nunca blob:, que a CSP barra)
  const fotoUrl = new Map();
  const comoDataUrl = (blob) => new Promise((ok, erro) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => erro(new Error('leitura da foto')); fr.readAsDataURL(blob); });
  async function garantirFotos(ids) {
    const faltam = [...new Set(ids.filter((id) => id && !fotoUrl.has(id)))];
    await Promise.all(faltam.map(async (id) => { try { const r = await fetch(`/api/estudio/midia/arquivo?id=${encodeURIComponent(id)}`, { headers: H.S.token ? { 'x-center-key': H.S.token } : {} }); if (!r.ok) throw new Error(); fotoUrl.set(id, await comoDataUrl(await r.blob())); } catch { fotoUrl.set(id, null); } }));
  }
  const idsDe = (p) => window.WCKit.quadrosDe(p).map((q) => q.photo).filter(Boolean);
  const urlFoto = (id) => fotoUrl.get(id) || null;
  async function desenhar(p) { await fontes(); await garantirFotos(idsDe(p)); return window.WCKit.desenharPeca(p, urlFoto); }

  async function baixarImagens(dia, p) {
    const cvs = await desenhar(p); const n = window.WCKit.quadrosDe(p).length;
    for (let i = 0; i < cvs.length; i++) await window.WCRender.baixar(cvs[i], p.formato === 'reel' ? (i === 0 && p.capa ? `wanted-chauffeur-${dia}-${p.id}-capa.png` : `wanted-chauffeur-${dia}-${p.id}-ecran-${String(i + 1 - (p.capa ? 1 : 0)).padStart(2, '0')}.png`) : `wanted-chauffeur-${dia}-${p.id || 'peca'}-${p.formato}${n > 1 ? `-${String(i + 1).padStart(2, '0')}` : ''}.png`);
    H.toast(cvs.length === 1 ? 'Imagem baixada' : `${cvs.length} imagens baixadas`);
  }
  async function baixarKit(dia, p) {
    let srt = null;
    if (p.formato === 'reel') { try { const r = await fetch(`/api/estudio/srt?dia=${dia}&reel=${encodeURIComponent(p.id)}`, { headers: H.S.token ? { 'x-center-key': H.S.token } : {} }); if (r.ok) srt = await r.text(); } catch { /* sem srt */ } }
    await fontes(); await garantirFotos(idsDe(p));
    await window.WCKit.baixar({ dia, peca: p, urlFoto, srt, prevoo: p.prevoo, idioma: 'pt', aoAvisar: (n) => H.toast(`Kit baixado: ${n} arquivo(s). Abra o LEIA-ME.`) });
  }
  async function previas(raiz = document) {
    const alvos = $$('[data-previa]', raiz); if (!alvos.length) return;
    for (const el of alvos) {
      if (el.dataset.feito) continue; el.dataset.feito = '1';
      const p = completa(JSON.parse(el.dataset.previa).id) || JSON.parse(el.dataset.previa); const cvs = await desenhar(p);
      el.innerHTML = ''; for (const cv of cvs) { const img = document.createElement('img'); img.src = cv.toDataURL('image/jpeg', .82); img.alt = p.alt_text || p.titre || ''; img.className = cv.height > cv.width * 1.5 ? 'prev-9x16' : 'prev-4x5'; el.appendChild(img); }
      if (p.formato === 'reel') el.insertAdjacentHTML('beforeend', `<p class="eyebrow" style="width:100%">${p.capa ? 'Capa 9:16 e textos' : 'Textos'} de tela em PNG (para o CapCut)</p>`);
    }
  }
  const dadosPrevia = (p) => esc(JSON.stringify({ id: p.id, formato: p.formato }));
  const cachePecas = new Map(); // toda peça já desenhada num card, por id (vale depois de recarregar a página)
  function completa(id) { const S = H.S; const r = S.criar && S.criar.resultado && S.criar.resultado.peca.id === id && S.criar.resultado.peca; return r || ((S.dados && S.dados.pacote.pecas) || []).find((x) => x.id === id) || cachePecas.get(id) || null; }

  // ---- pré-voo
  function prevooHtml(pv) {
    if (!pv || !pv.itens) return '';
    const falhas = pv.itens.filter((i) => !i.ok && !i.opcional); const avisos = pv.itens.filter((i) => !i.ok && i.opcional);
    return `<details class="prevoo ${pv.pronto ? 'ok' : 'nao'}"><summary><span class="chip ${pv.pronto ? 'bom' : 'ruim'}">${pv.pronto ? 'PRONTO PARA POSTAR' : `A CORRIGIR · ${falhas.length}`}</span><span class="eyebrow">${pv.itens.filter((i) => i.ok).length}/${pv.itens.length} conferências${avisos.length ? ` · ${avisos.length} opcional(is) em aberto` : ''}</span></summary>
      <ul class="lista-prob">${pv.itens.map((i) => `<li class="${i.ok ? '' : i.opcional ? 'aviso-l' : 'bloqueia'}"><b style="color:${i.ok ? 'var(--bom)' : i.opcional ? 'var(--atencao)' : 'var(--ruim)'}">${i.ok ? 'OK' : i.opcional ? 'OPCIONAL' : 'FALTA'}</b>${esc(i.rotulo)}${i.detalhe ? ` <span style="color:var(--mudo)">— ${esc(i.detalhe)}</span>` : ''}</li>`).join('')}</ul></details>`;
  }
  function cartaoPeca(p, dia, { comRemover = true } = {}) {
    cachePecas.set(p.id, p);
    const legenda = `${p.legende || ''}\n${(p.hashtags || []).join(' ')}`.trim();
    if (typeof p.traduction_pt === 'string') p.traduction_pt = { legende: p.traduction_pt }; // peças antigas: tradução em texto corrido
    if (tr(p).legende && !/#/.test(tr(p).legende) && (p.hashtags || []).length) p.traduction_pt.legende = `${tr(p).legende.trim()}\n${p.hashtags.join(' ')}`;
    const qs = window.WCKit.quadrosDe(p); const layouts = [...new Set(qs.map((q) => q.layout).filter(Boolean))]; const comFoto = qs.filter((q) => q.photo).length;
    return `<article class="peca-c" data-peca="${esc(p.id)}">
      <div class="peca-prev" data-previa="${dadosPrevia(p)}"><div class="skel" style="height:220px;width:100%"></div></div>
      <div class="peca-info">
        <div class="peca-topo"><p class="eyebrow">${esc(p.formato)}${qs.length > 1 ? ` · ${qs.length} ${p.formato === 'story' ? 'quadros' : 'imagens'}` : ''}${p.criado_em ? ` · ${esc(new Date(p.criado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/Paris' }))}` : ''}${p.modelo ? ` · ${esc(String(p.modelo).replace('claude-', ''))}` : ''}</p><div class="seg idioma" role="group" aria-label="Idioma de leitura"><button type="button" data-a="idioma" data-idioma="pt" class="${idioma === 'pt' ? 'on' : ''}" aria-pressed="${idioma === 'pt'}">PT</button><button type="button" data-a="idioma" data-idioma="fr" class="${idioma === 'fr' ? 'on' : ''}" aria-pressed="${idioma === 'fr'}">FR</button></div></div>
        <h3 lang="fr">${esc(p.titre || (p.reel && p.reel.titre) || 'Sem título')}</h3>
        ${p.direcao ? `<p class="pt" style="font-size:13px">Direção: ${esc(p.direcao)}</p>` : ''}
        <div class="linha">${layouts.map((l) => `<span class="chip v">${esc(LAYOUT_NOME[l] || l)}</span>`).join('')}<span class="chip ${comFoto ? 'c' : ''}">${comFoto ? `${comFoto} com foto real` : 'fundo da marca'}</span></div>
        ${prevooHtml(p.prevoo)}
        ${p.formato === 'reel' && p.reel ? `<p class="gancho" lang="fr">« <b>${esc(p.reel.accroche_voix || p.reel.accroche_ecran)}</b> »</p>` : ''}
        ${p.formato === 'story' ? `<p class="pt" style="font-size:13px"><b>Stickers:</b> ${qs.map((q, i) => `${i + 1}. ${esc(q.sticker || 'sem')}`).join(' · ')}</p>` : ''}
        ${idioma === 'pt' && tr(p).ecran ? `<p class="pt" style="font-size:13px"><span class="eyebrow">Na imagem · tradução</span><br>${esc(tr(p).ecran)}</p>` : ''}
        ${textoBloco(p, 'legende', '', legenda)}
        ${textoBloco(p, 'alt_text', 'Texto alternativo', p.alt_text)}
        ${textoBloco(p, 'premier_commentaire', 'Primeiro comentário', p.premier_commentaire)}
        <div class="transporte">
          <button class="btn pri" type="button" data-a="kit" data-dia="${esc(dia)}">Baixar o kit (.zip)</button>
          <button class="btn" type="button" data-a="baixar-peca" data-dia="${esc(dia)}">${p.formato === 'reel' ? 'Só os PNG' : qs.length > 1 ? `Só as ${qs.length} imagens` : 'Só a imagem'}</button>
          ${p.formato === 'reel' ? `<a class="btn" href="/api/estudio/srt?dia=${esc(dia)}&reel=${esc(p.id)}" data-srt>.srt</a><button class="btn" type="button" data-a="copiar-roteiro-peca">Copiar roteiro</button>` : ''}
          ${comRemover ? `<button class="btn fantasma" type="button" data-a="remover-peca" data-dia="${esc(dia)}">Remover</button>` : ''}
        </div></div></article>`;
  }
  function pecasHtml(pecas, dia) {
    if (!pecas || !pecas.length) return '';
    const prontas = pecas.filter((p) => p.prevoo && p.prevoo.pronto).length;
    return `<section class="bloco"><header><h2>Peças prontas para publicar</h2><p>${pecas.length} peça(s) · ${prontas} com o pré-voo verde. O kit traz imagens, legenda, texto alternativo, primeiro comentário e a conferência.</p></header><div class="pecas-grid">${pecas.map((p) => cartaoPeca(p, dia)).join('')}</div></section>`;
  }

  // ---- biblioteca de fotos
  function midiaHtml(fotos, etiquetas) {
    const lista = (fotos || []).map((f) => `<figure class="foto" data-foto="${esc(f.id)}"><div class="foto-img" data-src="${esc(f.id)}"><div class="skel" style="height:100%"></div></div><figcaption><span class="chip c">${esc(ETIQUETA_NOME[f.etiqueta] || f.etiqueta)}</span>${f.legenda ? `<span>${esc(f.legenda)}</span>` : ''}${f.autorisation_image ? '<span class="chip bom">termo</span>' : ''}<button class="btn mini fantasma" type="button" data-a="remover-foto">Remover</button></figcaption></figure>`).join('');
    return `<section class="carta bloco midia" id="midia"><header><h2>Fotos reais do carro</h2><p>${(fotos || []).length ? `${fotos.length} foto(s). ` : 'Ainda nenhuma. '}A peça pede uma etiqueta e o Studio põe a foto mais recente dela por baixo do texto. Sem foto, usa o fundo da marca.</p></header>
      <form class="midia-form" id="f-midia">
        <label class="btn" for="m-arq">Escolher fotos<input id="m-arq" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label>
        <select id="m-tag" aria-label="O que a foto mostra">${(etiquetas || Object.keys(ETIQUETA_NOME)).map((e) => `<option value="${e}">${esc(ETIQUETA_NOME[e] || e)}</option>`).join('')}</select>
        <input id="m-leg" type="text" maxlength="160" placeholder="legenda curta (opcional): porta Falcon no Capitole">
        <label class="chk"><input id="m-aut" type="checkbox"> tem gente reconhecível e o termo de imagem está assinado</label>
        <span class="estado" id="m-estado"></span>
      </form>
      <p class="aviso info">Fotos do Julien: carro, porta aberta, interior, Toulouse à noite. Nunca passageiro reconhecível sem termo assinado. A foto é redimensionada aqui (até 2160 px) e os metadados do telefone não vão junto.</p>
      <div class="fotos">${lista || ''}</div></section>`;
  }
  async function pintarFotos(raiz = document) {
    const els = $$('.foto-img[data-src]', raiz); await garantirFotos(els.map((e) => e.dataset.src));
    for (const el of els) { const u = fotoUrl.get(el.dataset.src); el.innerHTML = u ? `<img src="${u}" alt="">` : '<span class="eyebrow">sem imagem</span>'; }
  }
  /** Redimensiona para até 2160 px e reencoda em JPEG (perde EXIF, inclusive localização). PNG pequeno fica PNG. */
  function preparar(file) {
    return new Promise((ok, erro) => {
      const url = URL.createObjectURL(file); const im = new Image();
      im.onload = () => { const max = 2160; const r = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); const png = file.type === 'image/png' && file.size < 1_500_000 && r === 1; ok({ dataUrl: cv.toDataURL(png ? 'image/png' : 'image/jpeg', .9), largura: cv.width, altura: cv.height }); };
      im.onerror = () => { URL.revokeObjectURL(url); erro(new Error(`não consegui ler ${file.name}`)); }; im.src = url;
    });
  }
  async function enviarFotos(files) {
    const est = $('#m-estado'); const tag = $('#m-tag').value; const leg = $('#m-leg').value.trim(); const aut = $('#m-aut').checked; let n = 0;
    for (const f of files) {
      est.textContent = `Enviando ${f.name}…`;
      try { const p = await preparar(f); const j = await H.api('/api/estudio/midia', { method: 'POST', body: { dataUrl: p.dataUrl, etiqueta: tag, legenda: leg, autorisation_image: aut, largura: p.largura, altura: p.altura } }); H.S.midia = j.fotos; n += 1; }
      catch (e) { H.toast(`${f.name}: ${e.message}`, true); }
    }
    est.textContent = n ? `${n} foto(s) guardada(s)` : '';
    const sec = $('#midia'); if (sec) { sec.outerHTML = midiaHtml(H.S.midia, H.S.etiquetas); pintarFotos(); }
  }

  async function vista(v) {
    const S = H.S; const ia = S.saude && S.saude.ia_disponivel; const f = S.criar || (S.criar = { formato: 'post', direcao: '', resultado: null });
    try { const m = await H.api('/api/estudio/midia'); S.midia = m.fotos; S.etiquetas = m.etiquetas; } catch { S.midia = S.midia || []; }
    v.innerHTML = `<section class="abre"><p class="eyebrow">Você dá a direção, a IA entrega pronto para postar</p><h2>Criar uma <em>peça</em></h2><p class="pt">Escolha o formato, diga em uma ou duas frases o que seria legal, e o Studio escreve tudo: texto da imagem com layout, legenda, hashtags, texto alternativo, primeiro comentário e tradução. Desenha sobre uma foto real quando a biblioteca tem uma, passa pelas travas e pelo pré-voo, e entrega o kit em um .zip.</p></section>
      ${ia ? '' : '<p class="aviso">A Central está sem a chave da IA (ANTHROPIC_API_KEY): sem ela esta área não cria. Veja Sistema.</p>'}
      ${midiaHtml(S.midia, S.etiquetas)}
      <section class="criar">
        <form class="carta bloco" id="f-criar">
          <div class="campo"><span class="rot">Formato</span><div class="formatos">${FORMATOS.map(([k, n, d]) => `<label class="fmt${f.formato === k ? ' on' : ''}"><input type="radio" name="formato" value="${k}" ${f.formato === k ? 'checked' : ''}><b>${n}</b><span>${d}</span></label>`).join('')}</div></div>
          <div class="campo"><label for="c-dir">Direção de arte (português ou francês)</label><textarea id="c-dir" rows="4" placeholder="Ex.: um post anunciando a Game Night de terça às 9:00 PM, clima de noite em Toulouse, tom seco, com o preço por pessoa.">${esc(f.direcao)}</textarea>
            <div class="reel-chips" id="c-sug">${SUGESTOES[f.formato].map((s) => `<button class="chip" type="button" data-sug="${esc(s)}" style="cursor:pointer;background:transparent">${esc(s)}</button>`).join('')}</div></div>
          <div class="rodape-ed"><span class="estado" id="c-estado">${ia ? 'Leva de 20 a 60 segundos.' : ''}</span><button class="btn pri" type="submit" id="c-go" ${ia ? '' : 'disabled'}>Criar com IA</button></div>
        </form>
        <div class="bloco" id="c-res">${f.resultado ? cartaoPeca(f.resultado.peca, f.resultado.dia, { comRemover: false }) : `<div class="vazio"><h3>A peça aparece aqui</h3><p>Desenhada na identidade do Wanted Chauffeur, sobre a foto real, com o pré-voo e o kit para baixar. Ela também fica guardada no pacote do dia, na área Hoje e na página do Julien.</p></div>`}</div>
      </section>`;
    pintarFotos(v); previas(v);
  }
  async function criar(form) {
    const S = H.S; const f = S.criar; const go = $('#c-go', form); const est = $('#c-estado', form);
    f.formato = (form.querySelector('input[name="formato"]:checked') || {}).value || 'post'; f.direcao = $('#c-dir', form).value.trim();
    if (f.direcao.length < 8) return H.toast('Diga a direção da peça: a ideia, o clima, o que mostrar', true);
    go.disabled = true; go.textContent = 'Criando e medindo…'; est.textContent = 'O modelo escreve, a ferramenta mede as travas e o pré-voo, e se algo barrar ele corrige uma vez.';
    try {
      const j = await H.api('/api/estudio/criar', { method: 'POST', body: { formato: f.formato, direcao: f.direcao, dia: S.saude.hoje } });
      f.resultado = { peca: j.peca, dia: j.dia }; S.dados = null; S.dia = j.dia;
      const res = $('#c-res'); res.innerHTML = cartaoPeca(j.peca, j.dia, { comRemover: false }); previas(res); res.scrollIntoView({ block: 'start' });
      H.toast(j.peca.prevoo && j.peca.prevoo.pronto ? 'Peça pronta: pré-voo verde' : 'Peça criada: veja o que o pré-voo pede'); est.textContent = 'Pronto. Baixe o kit e poste. A peça também está na área Hoje e na página do Julien.';
    } catch (e) { est.textContent = ''; if (e.dados && e.dados.problemas) { $('#c-res').innerHTML = `<div class="carta bloco"><p class="aviso ruim">${esc(e.message)}</p><ul class="lista-prob">${e.dados.problemas.filter((x) => x.tipo === 'bloqueia').map((x) => `<li class="bloqueia"><b>BARRADO</b>${esc(x.detalhe)}</li>`).join('')}</ul></div>`; } H.toast(e.message, true); }
    finally { go.disabled = false; go.textContent = 'Criar com IA'; }
  }
  async function desenharDoPacote(dia, tipo, botao) {
    botao.disabled = true;
    try { const j = await H.api('/api/estudio/peca/do-pacote', { method: 'POST', body: { dia, tipo } }); H.S.dados = null; H.toast(`${tipo === 'story' ? 'Story' : 'Carrossel'} do pacote virou peça desenhada`); location.hash = '#hoje'; window.dispatchEvent(new HashChangeEvent('hashchange')); }
    catch (e) { H.toast(e.message, true); botao.disabled = false; }
  }

  document.addEventListener('submit', (ev) => { if (ev.target.id === 'f-criar') { ev.preventDefault(); criar(ev.target); } if (ev.target.id === 'f-midia') ev.preventDefault(); });
  document.addEventListener('change', (ev) => {
    if (ev.target.name === 'formato') { $$('.fmt').forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); const sug = $('#c-sug'); if (sug) sug.innerHTML = SUGESTOES[ev.target.value].map((s) => `<button class="chip" type="button" data-sug="${esc(s)}" style="cursor:pointer;background:transparent">${esc(s)}</button>`).join(''); }
    if (ev.target.id === 'm-arq' && ev.target.files && ev.target.files.length) { enviarFotos([...ev.target.files]); ev.target.value = ''; }
  });
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button, a'); if (!b || !H) return;
    if (b.dataset.sug !== undefined && $('#c-dir')) { const t = $('#c-dir'); t.value = t.value.trim() ? `${t.value.trim()}; ${b.dataset.sug}` : b.dataset.sug; t.focus(); return; }
    if (b.dataset.srt !== undefined) { ev.preventDefault(); try { const r = await fetch(b.getAttribute('href'), { headers: H.S.token ? { 'x-center-key': H.S.token } : {} }); if (!r.ok) throw new Error('não achei o Reel'); const url = URL.createObjectURL(new Blob([await r.text()], { type: 'application/x-subrip' })); const a = document.createElement('a'); a.href = url; a.download = `${b.getAttribute('href').split('reel=')[1]}.srt`; document.body.appendChild(a); a.click(); a.remove(); H.toast('Legendas baixadas'); } catch (e) { H.toast(e.message, true); } return; }
    if (b.dataset.a === 'idioma') { idioma = b.dataset.idioma === 'pt' ? 'pt' : 'fr'; try { localStorage.setItem('wc_idioma_peca', idioma); } catch { /* sem storage */ } for (const card of $$('.peca-c')) { const p = completa(card.dataset.peca); if (!p) continue; const dia = (card.querySelector('[data-a="kit"]') || {}).dataset ? card.querySelector('[data-a="kit"]').dataset.dia : ''; const comRemover = !!card.querySelector('[data-a="remover-peca"]'); const prev = card.querySelector('.peca-prev'); const html = cartaoPeca(p, dia, { comRemover }); const tmp = document.createElement('div'); tmp.innerHTML = html; const novo = tmp.firstElementChild; if (prev && prev.dataset.feito) { novo.querySelector('.peca-prev').replaceWith(prev); } card.replaceWith(novo); } return; }
    if (b.dataset.a === 'desenhar-pacote') return desenharDoPacote(b.dataset.dia, b.dataset.tipo, b);
    if (b.dataset.a === 'remover-foto') { const fig = b.closest('.foto'); if (!window.confirm('Remover esta foto da biblioteca? As peças que a usam passam a desenhar o fundo.')) return; try { const j = await H.api('/api/estudio/midia/remover', { method: 'POST', body: { id: fig.dataset.foto } }); H.S.midia = j.fotos; fig.remove(); H.toast('Foto removida'); } catch (e) { H.toast(e.message, true); } return; }
    const card = b.closest('.peca-c'); if (!card) return; const p = completa(card.dataset.peca); if (!p) return; const a = b.dataset.a;
    if (a === 'kit') { b.disabled = true; try { await baixarKit(b.dataset.dia, p); } catch (e) { H.toast(e.message, true); } finally { b.disabled = false; } return; }
    if (a === 'baixar-peca') { b.disabled = true; try { await baixarImagens(b.dataset.dia, p); } finally { b.disabled = false; } return; }
    if (a === 'copiar-roteiro-peca') { if (p.reel) return H.copiar(H.textoJulien(p.reel), 'Roteiro copiado, em francês'); return; }
    if (a === 'remover-peca') { if (!window.confirm('Remover esta peça do pacote?')) return; try { await H.api('/api/estudio/peca/remover', { method: 'POST', body: { dia: b.dataset.dia, id: p.id } }); card.remove(); H.S.dados = null; H.toast('Peça removida'); } catch (e) { H.toast(e.message, true); } }
  });

  window.WCCriar = { ligar: (h) => { H = h; }, vista, pecasHtml, previas, cartaoPeca };
})();
