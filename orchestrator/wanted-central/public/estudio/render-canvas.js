/* Imagens prontas para postar, desenhadas no navegador (Canvas), na identidade do Wanted Chauffeur. v2 (06/12/2026):
   fotos reais por baixo (biblioteca de mídia), seis layouts, zona segura do Instagram, capa de Reel.
   window.WCRender.imagem({ fond, layout, titre, sous_titre, bas, lignes, contador, formato, seed, foto }) → <canvas>
     formato post|carrossel → 1080×1350 · story|capa → 1080×1920 (texto dentro da zona que a interface não cobre e que a
     grade do perfil mostra: y de 285 a 1580)
   window.WCRender.overlay({ texte }) → <canvas> 1080×1920 transparente (texto de tela de um Reel, para o CapCut)
   window.WCRender.carregarFoto(url) → Promise<Image|null> (com cache) · blob(canvas) · baixar(canvas, nome) · prontas()
   O modelo nunca gera pixel: só texto e direção (layout, fundo, etiqueta da foto). Nada aqui publica. */
(() => {
  'use strict';
  const C = { violet: '#8b5cf6', rose: '#ff4fa3', ciel: '#6fd3ff', branco: '#ffffff', sun: '#ffd15c', ink: '#07030f', pinkBd: '#ff2e97', orange: '#ff7a2f' };
  const FONTES = ['800 100px Unbounded', '700 60px Unbounded', '600 44px Manrope', '500 36px "JetBrains Mono"', '400 90px Yellowtail'];
  const fotos = new Map();
  async function prontas() { try { await Promise.all(FONTES.map((f) => document.fonts.load(f))); } catch { /* fallback do sistema */ } }
  function carregarFoto(url) {
    if (!url) return Promise.resolve(null);
    if (fotos.has(url)) return fotos.get(url);
    const p = new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = url; });
    fotos.set(url, p); return p;
  }
  /** Foto como objeto (blob URL ou dataURL) já carregada: `foto` pode ser Image ou a URL. */
  async function resolverFoto(foto) { if (!foto) return null; if (typeof foto === 'string') return carregarFoto(foto); return foto; }

  // ------------------------------------------------------------------ fundos
  function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function fundo(ctx, W, H, fond, seed = 1) {
    const rnd = rng(seed);
    ctx.fillStyle = '#0b0714'; ctx.fillRect(0, 0, W, H);
    if (fond === 'noir') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return; }
    if (fond === 'nuit') {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0520'); g.addColorStop(.36, '#1d0f47'); g.addColorStop(.6, '#4a1a7a'); g.addColorStop(.67, '#0a0616'); g.addColorStop(1, '#05030b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const h = ctx.createRadialGradient(W / 2, H * .66, 10, W / 2, H * .66, W * .7); h.addColorStop(0, 'rgba(255,79,163,.55)'); h.addColorStop(1, 'rgba(255,79,163,0)'); ctx.fillStyle = h; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { const x = rnd() * W, y = H * (.56 + rnd() * .08), r = 8 + rnd() * 22; const b = ctx.createRadialGradient(x, y, 0, x, y, r); const cor = ['255,209,102', '111,211,255', '255,79,163', '255,255,255'][i % 4]; b.addColorStop(0, `rgba(${cor},.85)`); b.addColorStop(1, `rgba(${cor},0)`); ctx.fillStyle = b; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
      ctx.strokeStyle = 'rgba(255,79,163,.16)'; ctx.lineWidth = 2; for (let y = H * .68; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      return;
    }
    if (fond === 'led') {
      const g = ctx.createRadialGradient(W / 2, H * .7, 10, W / 2, H * .7, W); g.addColorStop(0, '#1a0c36'); g.addColorStop(1, '#05030b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const l = ctx.createLinearGradient(0, H * .2, W, H * .8); l.addColorStop(.15, 'rgba(139,92,246,0)'); l.addColorStop(.35, 'rgba(139,92,246,.8)'); l.addColorStop(.5, 'rgba(255,79,163,.85)'); l.addColorStop(.65, 'rgba(111,211,255,.8)'); l.addColorStop(.85, 'rgba(111,211,255,0)');
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.filter = 'blur(40px)'; ctx.fillStyle = l; ctx.fillRect(0, 0, W, H); ctx.restore();
      const bar = ctx.createLinearGradient(W * .12, 0, W * .88, 0); bar.addColorStop(0, C.violet); bar.addColorStop(.5, C.rose); bar.addColorStop(1, C.ciel); ctx.fillStyle = bar; ctx.shadowColor = 'rgba(255,79,163,.7)'; ctx.shadowBlur = 50; ctx.fillRect(W * .12, H * .84, W * .76, 14); ctx.shadowBlur = 0;
      return;
    }
    if (fond === 'ciel') {
      const g = ctx.createRadialGradient(W / 2, H * .3, 10, W / 2, H * .3, H * .9); g.addColorStop(0, '#1d1147'); g.addColorStop(1, '#05030b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const v = ctx.createRadialGradient(W * .3, H * .34, 10, W * .3, H * .34, W * .6); v.addColorStop(0, 'rgba(139,92,246,.42)'); v.addColorStop(1, 'rgba(139,92,246,0)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 140; i++) { const x = rnd() * W, y = rnd() * H, r = .8 + rnd() * 2.6; ctx.fillStyle = ['#fff', '#cfe9ff', '#ffd9ec'][i % 3]; ctx.globalAlpha = .4 + rnd() * .6; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07040f'); g.addColorStop(.6, '#0d0820'); g.addColorStop(1, '#130b2b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const e = ctx.createLinearGradient(0, H * .46, 0, H * .7); e.addColorStop(0, 'rgba(111,211,255,.45)'); e.addColorStop(1, 'rgba(139,92,246,.3)'); ctx.save(); ctx.filter = 'blur(30px)'; ctx.fillStyle = e; ctx.fillRect(W * .18, H * .46, W * .64, H * .24); ctx.restore();
  }
  /** Foto por baixo: cobre o quadro (cover), escurece em degradê para o texto ler, e recebe o tom da marca por cima. */
  function fotoFundo(ctx, W, H, im) {
    const r = Math.max(W / im.width, H / im.height); const w = im.width * r, h = im.height * r;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(7,3,15,.55)'); g.addColorStop(.35, 'rgba(7,3,15,.25)'); g.addColorStop(.62, 'rgba(7,3,15,.45)'); g.addColorStop(1, 'rgba(7,3,15,.88)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(139,92,246,.22)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  function vinheta(ctx, W, H) { const v = ctx.createRadialGradient(W / 2, H / 2, W * .35, W / 2, H / 2, W * .95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }

  // ------------------------------------------------------------------ texto
  function linhas(ctx, texto, largura) {
    const out = []; for (const par of String(texto || '').split(/\n/)) { let l = ''; for (const w of par.split(/\s+/)) { const t = l ? `${l} ${w}` : w; if (ctx.measureText(t).width > largura && l) { out.push(l); l = w; } else l = t; } out.push(l); } return out;
  }
  function altura(ctx, texto, { fonte, largura, entre = 1.12 }) { ctx.font = fonte; const tam = parseInt(fonte.match(/(\d+)px/)[1], 10); return linhas(ctx, texto, largura).length * tam * entre; }
  function escrever(ctx, texto, x, y, { fonte, cor = C.branco, largura, alinhar = 'center', entre = 1.12, sombra = true }) {
    ctx.font = fonte; ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'alphabetic';
    const tam = parseInt(fonte.match(/(\d+)px/)[1], 10); const ls = linhas(ctx, texto, largura);
    if (sombra) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6; }
    ls.forEach((l, i) => ctx.fillText(l, x, y + i * tam * entre));
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    return ls.length * tam * entre;
  }
  const gradTexto = (ctx, W) => { const g = ctx.createLinearGradient(W * .2, 0, W * .8, 0); g.addColorStop(0, C.violet); g.addColorStop(.55, C.rose); g.addColorStop(1, C.ciel); return g; };
  /** Separa « TOULOUSE · resto » : a cidade vira a linha pequena em degradê, o resto é o título. */
  function partirTitulo(texto) { const partes = String(texto || '').split(/\s+·\s+/); const cidade = /^toulouse$/i.test(partes[0]) && partes.length > 1 ? partes.shift() : null; return { cidade, resto: partes.join(' · ') }; }
  function tituloComCidade(ctx, texto, W, y, tam) {
    const { cidade, resto } = partirTitulo(texto); let dy = 0;
    if (cidade) dy += escrever(ctx, cidade.toUpperCase(), W / 2, y, { fonte: `800 ${Math.round(tam * .62)}px Unbounded`, cor: gradTexto(ctx, W), largura: W * .86 }) + 10;
    dy += escrever(ctx, resto, W / 2, y + dy, { fonte: `800 ${tam}px Unbounded`, largura: W * .86 });
    return dy;
  }
  function pilula(ctx, texto, W, yb, { fonte = '500 34px "JetBrains Mono"', cor = C.branco, fundoCor = 'rgba(0,0,0,.45)' } = {}) {
    ctx.font = fonte; const w = Math.min(W * .9, ctx.measureText(texto).width + 60);
    ctx.fillStyle = fundoCor; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect((W - w) / 2, yb - 36, w, 66, 33); ctx.fill(); ctx.stroke();
    escrever(ctx, texto, W / 2, yb + 10, { fonte, cor, largura: w - 40, sombra: false }); return 66;
  }
  function marca(ctx, W, H, contador, yBase) {
    const g = ctx.createLinearGradient(0, yBase - 160, 0, yBase + 60); g.addColorStop(0, 'rgba(11,7,20,0)'); g.addColorStop(1, 'rgba(11,7,20,.85)'); ctx.fillStyle = g; ctx.fillRect(0, yBase - 160, W, Math.max(60, H - yBase + 160));
    escrever(ctx, 'WANTED CHAUFFEUR', 70, yBase - 42, { fonte: '800 26px Unbounded', largura: W, alinhar: 'left', sombra: false });
    escrever(ctx, 'Vous jouez. On conduit. · @wantedchauffeur', 70, yBase, { fonte: '500 26px "JetBrains Mono"', cor: 'rgba(255,255,255,.72)', largura: W, alinhar: 'left', sombra: false });
    if (contador) escrever(ctx, contador, W - 70, yBase, { fonte: '500 26px "JetBrains Mono"', cor: 'rgba(255,255,255,.72)', largura: W, alinhar: 'right', sombra: false });
    const b = ctx.createLinearGradient(0, 0, W, 0); b.addColorStop(0, C.violet); b.addColorStop(.55, C.rose); b.addColorStop(1, C.ciel); ctx.fillStyle = b; ctx.fillRect(0, H - 10, W, 10);
  }

  // ------------------------------------------------------------------ layouts (cada um desenha dentro da zona segura [top, bottom])
  const L = {};
  L.titre = (ctx, q, W, { top, bottom, story }) => {
    const tam = story ? 92 : 84; const alt1 = altura(ctx, partirTitulo(q.titre).resto, { fonte: `800 ${tam}px Unbounded`, largura: W * .86 }) + (partirTitulo(q.titre).cidade ? tam * .62 * 1.12 + 10 : 0);
    const alt2 = q.sous_titre ? altura(ctx, q.sous_titre, { fonte: '600 44px Manrope', largura: W * .8, entre: 1.25 }) + 46 : 0; const alt3 = q.bas ? 110 : 0;
    let y = top + Math.max(40, ((bottom - top) - (alt1 + alt2 + alt3)) / 2) + tam * .7;
    y += tituloComCidade(ctx, q.titre, W, y, tam) + 26;
    if (q.sous_titre) y += escrever(ctx, q.sous_titre, W / 2, y + 20, { fonte: '600 44px Manrope', cor: 'rgba(255,255,255,.92)', largura: W * .8, entre: 1.25 }) + 20;
    if (q.bas) pilula(ctx, q.bas, W, y + 50);
  };
  L.prix = (ctx, q, W, { top, bottom }) => {
    const { cidade, resto } = partirTitulo(q.titre); const m = /(\d+(?:[.,]\d+)?)\s?€/.exec(q.bas || q.sous_titre || ''); const preco = m ? `${m[1]} €` : null;
    const resto_bas = preco ? String(q.bas || '').replace(m[0], '').replace(/^[\s·,:-]+|[\s·,:-]+$/g, '') : q.bas;
    let y = top + 120;
    if (cidade) y += escrever(ctx, cidade.toUpperCase(), W / 2, y, { fonte: '800 40px Unbounded', cor: gradTexto(ctx, W), largura: W * .86 }) + 14;
    y += escrever(ctx, resto, W / 2, y + 10, { fonte: '700 58px Unbounded', largura: W * .86 }) + 30;
    if (preco) { y += 150; escrever(ctx, preco, W / 2, y, { fonte: '800 190px Unbounded', cor: C.branco, largura: W }); y += 54; }
    if (resto_bas) y += escrever(ctx, resto_bas, W / 2, y + 30, { fonte: '500 40px "JetBrains Mono"', cor: 'rgba(255,255,255,.85)', largura: W * .86, entre: 1.3 }) + 20;
    if (q.sous_titre && q.sous_titre !== q.bas) { const yb = Math.min(bottom - 60, y + 70); escrever(ctx, q.sous_titre, W / 2, yb, { fonte: '600 40px Manrope', cor: 'rgba(255,255,255,.88)', largura: W * .8, entre: 1.25 }); }
  };
  L.avis = (ctx, q, W, { top, bottom }) => {
    // cartaz « RECHERCHÉ » em quadro de HQ: papel amarelo, borda preta grossa, sombra dura, trama de pontos, levemente torto
    const { cidade, resto } = partirTitulo(q.titre); const pw = W * .82, ph = Math.min(bottom - top - 40, 980); const px = (W - pw) / 2, py = top + ((bottom - top) - ph) / 2;
    ctx.save(); ctx.translate(W / 2, py + ph / 2); ctx.rotate(-0.025); ctx.translate(-W / 2, -(py + ph / 2));
    ctx.fillStyle = C.ink; ctx.fillRect(px + 16, py + 16, pw, ph);
    ctx.fillStyle = '#f6e7b8'; ctx.fillRect(px, py, pw, ph); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = py + 20; yy < py + ph - 20; yy += 14) for (let xx = px + 20 + ((yy / 14) % 2) * 7; xx < px + pw - 20; xx += 14) { ctx.beginPath(); ctx.arc(xx, yy, 1.4, 0, 7); ctx.fill(); }
    ctx.fillStyle = C.ink; ctx.fillRect(px, py, pw, 118);
    escrever(ctx, 'RECHERCHÉ', W / 2, py + 86, { fonte: '800 68px Unbounded', cor: C.sun, largura: pw - 40, sombra: false });
    let y = py + 118 + 100;
    if (cidade) y += escrever(ctx, cidade.toUpperCase(), W / 2, y, { fonte: '800 34px Unbounded', cor: C.pinkBd, largura: pw - 80, sombra: false }) + 6;
    y += escrever(ctx, resto, W / 2, y + 16, { fonte: '800 74px Unbounded', cor: C.ink, largura: pw - 100, sombra: false }) + 26;
    if (q.sous_titre) y += escrever(ctx, q.sous_titre, W / 2, y + 16, { fonte: '600 40px Manrope', cor: '#2a1a3a', largura: pw - 120, entre: 1.3, sombra: false });
    if (q.bas) { const yb = py + ph - 70; ctx.fillStyle = C.pinkBd; ctx.fillRect(px + 40, yb - 46, pw - 80, 76); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.strokeRect(px + 40, yb - 46, pw - 80, 76); escrever(ctx, `PRIME : ${q.bas}`.toUpperCase(), W / 2, yb + 8, { fonte: '800 30px Unbounded', cor: '#fff', largura: pw - 120, sombra: false }); }
    ctx.restore();
  };
  L.citation = (ctx, q, W, { top, bottom }) => {
    const { cidade, resto } = partirTitulo(q.titre); const alt = altura(ctx, resto, { fonte: '700 72px Manrope', largura: W * .78, entre: 1.2 });
    let y = top + ((bottom - top) - alt) / 2 - 40;
    escrever(ctx, '«', W * .12, y - 10, { fonte: '400 220px Yellowtail', cor: C.rose, largura: W, alinhar: 'left' });
    if (cidade) escrever(ctx, cidade.toUpperCase(), W / 2, y - 60, { fonte: '800 30px Unbounded', cor: gradTexto(ctx, W), largura: W * .8 });
    y += escrever(ctx, resto, W / 2, y + 60, { fonte: '700 72px Manrope', largura: W * .78, entre: 1.2 }) + 40;
    escrever(ctx, '»', W * .88, y + 120, { fonte: '400 220px Yellowtail', cor: C.rose, largura: W, alinhar: 'right' });
    if (q.sous_titre) escrever(ctx, `— ${q.sous_titre}`, W / 2, y + 60, { fonte: '500 34px "JetBrains Mono"', cor: 'rgba(255,255,255,.8)', largura: W * .8 });
    if (q.bas) pilula(ctx, q.bas, W, Math.min(bottom - 50, y + 170));
  };
  L.liste = (ctx, q, W, { top, bottom }) => {
    const ls = (q.lignes || []).slice(0, 6); let y = top + 110;
    y += tituloComCidade(ctx, q.titre, W, y, 64) + 50;
    if (q.sous_titre) y += escrever(ctx, q.sous_titre, W / 2, y, { fonte: '600 38px Manrope', cor: 'rgba(255,255,255,.85)', largura: W * .8, entre: 1.25 }) + 30;
    const passo = Math.min(118, (bottom - 120 - y) / Math.max(1, ls.length));
    ls.forEach((l, i) => { const yy = y + i * passo + 40; ctx.fillStyle = C.rose; ctx.beginPath(); ctx.arc(W * .14, yy - 14, 30, 0, 7); ctx.fill(); escrever(ctx, String(i + 1), W * .14, yy, { fonte: '800 32px Unbounded', cor: C.ink, largura: 60, sombra: false }); escrever(ctx, l, W * .22, yy, { fonte: '600 40px Manrope', largura: W * .68, alinhar: 'left', entre: 1.2 }); });
    if (q.bas) pilula(ctx, q.bas, W, bottom - 50);
  };
  L.comparatif = (ctx, q, W, { top, bottom }) => {
    const [a = '', b = ''] = q.lignes || []; let y = top + 110;
    y += tituloComCidade(ctx, q.titre, W, y, 64) + 60;
    const colW = W * .42; const xa = W * .06, xb = W * .52; const h = Math.min(560, bottom - 120 - y);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.roundRect(xa, y, colW, h, 28); ctx.fill();
    const g = ctx.createLinearGradient(xb, y, xb + colW, y + h); g.addColorStop(0, 'rgba(139,92,246,.35)'); g.addColorStop(1, 'rgba(255,79,163,.35)'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(xb, y, colW, h, 28); ctx.fill(); ctx.strokeStyle = C.rose; ctx.lineWidth = 4; ctx.stroke();
    const rot = (t) => String(t).split(/\s*:\s*/)[0]; const corpo = (t) => String(t).split(/\s*:\s*/).slice(1).join(' : ') || t;
    escrever(ctx, rot(a).toUpperCase(), xa + colW / 2, y + 80, { fonte: '800 34px Unbounded', cor: 'rgba(255,255,255,.55)', largura: colW - 40, sombra: false });
    escrever(ctx, rot(b).toUpperCase(), xb + colW / 2, y + 80, { fonte: '800 34px Unbounded', cor: C.rose, largura: colW - 40, sombra: false });
    escrever(ctx, corpo(a), xa + colW / 2, y + 170, { fonte: '600 40px Manrope', cor: 'rgba(255,255,255,.75)', largura: colW - 60, entre: 1.25 });
    escrever(ctx, corpo(b), xb + colW / 2, y + 170, { fonte: '700 42px Manrope', largura: colW - 60, entre: 1.25 });
    if (q.sous_titre) escrever(ctx, q.sous_titre, W / 2, y + h + 70, { fonte: '600 36px Manrope', cor: 'rgba(255,255,255,.85)', largura: W * .8 });
    if (q.bas) pilula(ctx, q.bas, W, bottom - 50);
  };

  /** Desenha um quadro. `foto`: Image, blob URL ou dataURL (opcional). Síncrono quando `foto` já é Image ou vazio. */
  function imagem({ fond = 'nuit', layout = 'titre', titre = '', sous_titre = '', bas = '', lignes = [], contador = '', formato = 'post', seed = 1, foto = null }) {
    const vertical = formato === 'story' || formato === 'capa' || formato === 'reel'; const W = 1080, H = vertical ? 1920 : 1350;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const im = foto && typeof foto === 'object' && foto.width ? foto : null;
    if (im) fotoFundo(ctx, W, H, im); else fundo(ctx, W, H, fond, seed);
    vinheta(ctx, W, H);
    // zona segura: na vertical, a interface cobre o alto e o pé, e a grade do perfil corta para 4:5 (y 285–1635)
    const zona = vertical ? { top: 300, bottom: 1560, story: true } : { top: 90, bottom: H - 230, story: false };
    (L[layout] || L.titre)(ctx, { titre, sous_titre, bas, lignes }, W, zona);
    marca(ctx, W, H, contador, vertical ? H - 300 : H - 44);
    return cv;
  }
  /** Versão assíncrona: resolve a foto (URL) antes de desenhar. */
  async function imagemAsync(q) { const im = await resolverFoto(q.foto); return imagem({ ...q, foto: im }); }
  function overlay({ texte = '', assinatura = false }) {
    const W = 1080, H = 1920; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const [a, b] = String(texte).split(/\s+·\s+@/);
    if (assinatura || b) { escrever(ctx, a, W / 2, H * .66, { fonte: '800 64px Unbounded', largura: W * .86 }); if (b) escrever(ctx, `@${b}`, W / 2, H * .66 + 90, { fonte: '500 36px "JetBrains Mono"', cor: C.ciel, largura: W }); }
    else tituloComCidade(ctx, texte, W, H * .3, 92);
    return cv;
  }
  function blob(cv, tipo = 'image/png') { return new Promise((ok) => cv.toBlob((b) => ok(b), tipo)); }
  function baixar(cv, nome) { return new Promise((ok) => cv.toBlob((b) => { const url = URL.createObjectURL(b); const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { URL.revokeObjectURL(url); ok(); }, 400); }, 'image/png')); }

  window.WCRender = { imagem, imagemAsync, overlay, blob, baixar, prontas, carregarFoto, LAYOUTS: Object.keys(L) };
})();
