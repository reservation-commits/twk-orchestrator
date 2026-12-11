/* Idioma da página inteira do Studio: PT (nós, no Brasil) ou FR (o Julien). Seletor no topo à direita.
   Como funciona: a interface é escrita em português nos scripts; este arquivo observa o DOM e, em FR, troca cada texto
   visível pelo francês do dicionário (idioma-fr.js), inclusive placeholder, title e aria-label. Em PT, devolve o original.
   O conteúdo das peças (francês do modelo) e os dados nunca são tocados: só o que está no dicionário muda.
   window.WCIdioma = { lang, set(l), locale(), t(texto), faltam() } · evento 'wc:idioma' no document a cada troca. */
(() => {
  'use strict';
  const CHAVE = 'wc_idioma';
  const dic = () => window.WC_FR || { textos: {}, regras: [] };
  let lang = 'pt';
  try { const s = localStorage.getItem(CHAVE); if (s === 'fr' || s === 'pt') lang = s; else if (/^fr/i.test(navigator.language || '')) lang = 'fr'; } catch { /* sem armazenamento */ }
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const faltantes = new Set();

  /** Traduz um texto PT para FR pelo dicionário (exato, depois regras). Devolve o próprio texto se não souber. */
  function t(texto) {
    if (lang !== 'fr') return texto;
    const d = dic(); const n = norm(texto); if (!n) return texto;
    if (d.textos[n] != null) return preservar(texto, d.textos[n]);
    let out = n; for (const [re, sub] of d.regras) { if (re.test(out)) out = out.replace(re, sub); }
    if (out !== n) return preservar(texto, out);
    if (/[a-zà-ú]{3,}/i.test(n) && !/^[\d\s.,:;%€$×·—–/()+-]+$/.test(n)) faltantes.add(n);
    return texto;
  }
  // mantém os espaços de borda do original (muitos textos são pedaços entre tags)
  const preservar = (orig, novo) => { const a = /^\s*/.exec(orig)[0]; const z = /\s*$/.exec(orig)[0]; return a + novo + z; };

  const ATRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const escrito = new WeakMap(); // nó → último valor que ESTE arquivo escreveu (o observador é assíncrono)
  function traduzirTexto(no) {
    if (!no.parentNode || ['SCRIPT', 'STYLE', 'TEXTAREA'].includes(no.parentNode.nodeName)) return;
    if (no.__orig == null) no.__orig = no.data;
    const alvo = lang === 'fr' ? t(no.__orig) : no.__orig;
    if (alvo !== no.data) { escrito.set(no, alvo); no.data = alvo; }
  }
  function traduzirAtributos(el) {
    if (!el.__origAtr) el.__origAtr = {};
    for (const a of ATRS) {
      if (!el.hasAttribute(a)) continue;
      if (el.__origAtr[a] == null) el.__origAtr[a] = el.getAttribute(a);
      const alvo = lang === 'fr' ? t(el.__origAtr[a]) : el.__origAtr[a];
      if (alvo !== el.getAttribute(a)) { const m = escrito.get(el) || {}; m[a] = alvo; escrito.set(el, m); el.setAttribute(a, alvo); }
    }
  }
  function varrer(raiz) {
    if (raiz.nodeType === 3) return traduzirTexto(raiz);
    if (raiz.nodeType !== 1 && raiz.nodeType !== 11) return;
    if (raiz.nodeType === 1) traduzirAtributos(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) traduzirTexto(n); else traduzirAtributos(n); }
  }
  const obs = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') { if (escrito.get(m.target) === m.target.data) continue; m.target.__orig = m.target.data; traduzirTexto(m.target); }
      else if (m.type === 'attributes') { const e = escrito.get(m.target); const v = m.target.getAttribute(m.attributeName); if (e && e[m.attributeName] === v) continue; if (m.target.__origAtr) m.target.__origAtr[m.attributeName] = v; traduzirAtributos(m.target); }
      else for (const n of m.addedNodes) varrer(n);
    }
  });

  function aplicar() {
    document.documentElement.lang = lang === 'fr' ? 'fr' : 'pt-BR';
    varrer(document.body);
    for (const b of document.querySelectorAll('[data-idioma-pagina]')) { const on = b.dataset.idiomaPagina === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    document.dispatchEvent(new CustomEvent('wc:idioma', { detail: { lang } }));
  }
  function set(l) {
    if (l !== 'fr' && l !== 'pt') return; if (l === lang) return;
    lang = l; try { localStorage.setItem(CHAVE, l); } catch { /* sem armazenamento */ }
    aplicar();
  }
  function iniciar() {
    varrer(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRS });
    document.documentElement.lang = lang === 'fr' ? 'fr' : 'pt-BR';
    for (const b of document.querySelectorAll('[data-idioma-pagina]')) { const on = b.dataset.idiomaPagina === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-idioma-pagina]'); if (b) set(b.dataset.idiomaPagina); });
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);

  window.WCIdioma = { get lang() { return lang; }, set, locale: () => (lang === 'fr' ? 'fr-FR' : 'pt-BR'), t, faltam: () => [...faltantes].sort() };
})();
