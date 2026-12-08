/* Wanted Chauffeur · idioma da página, sem serviço externo, sem cookie.
   Seis línguas: fr (o HTML), en, es, pt, de, it (dicionários en.js, es.js, pt.js, de.js, it.js, chave = texto em francês).
   Ordem: ?lang= na URL → escolha guardada (seletor do cabeçalho, localStorage) → idiomas do navegador, na ordem de
   preferência, o primeiro que a página tem → inglês para o resto do mundo.
   As páginas legais só existem em francês e inglês: qualquer outra língua as lê em inglês, com a frase de que o francês vale.
   `T` = textos do JavaScript no idioma da tela; `FR` = os que vão ao Julien, sempre em francês. */
import { EN, EN_AVISO_LEGAL, EN_JS } from './en.js';
import { ES, ES_JS } from './es.js';
import { PT, PT_JS } from './pt.js';
import { DE, DE_JS } from './de.js';
import { IT, IT_JS } from './it.js';

const CHAVE = 'wc_lang';
export const IDIOMAS = { fr: 'Français', en: 'English', es: 'Español', pt: 'Português', de: 'Deutsch', it: 'Italiano' };
const DIC = { en: { texto: EN, js: EN_JS }, es: { texto: ES, js: ES_JS }, pt: { texto: PT, js: PT_JS }, de: { texto: DE, js: DE_JS }, it: { texto: IT, js: IT_JS } };

const FR_JS = {
  jours: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  joursCourt: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
  mois: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  moisCourt: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  dataLonga: (semana, dia, mes) => `${semana} ${dia} ${mes}`,
  dateAPreciser: 'la date à préciser',
  indisponible: 'Indisponible',
  complet: 'complet',
  parPersonne: (v, pax, plus) => `${v} € par personne à ${pax}${plus ? ', hors dîner' : ''}`,
  montant: (m, plus) => `${m} €${plus ? ' + dîner' : ''}`,
  msg: {
    bonjour: (ref) => `Bonjour, [Réf ${ref}]`,
    ligne: (produit, horas, data, hora, pax) => `${produit}${horas ? ' ' + horas + ' h' : ''}, ${data}, ${hora}, ${pax} personne${pax > 1 ? 's' : ''}.`,
    depart: (de, para) => `Départ : ${de || 'à préciser'}${para ? ' → ' + para : ''}.`,
    nom: (n) => `Réservation au nom de ${n || '…'}.`,
    images: (ok) => `Images à bord : ${ok ? 'ok pour publication' : 'privées'}.`,
    maintenant: 'maintenant',
    reponse: (data, hora, nom, montant, ref) => `Bonjour, c'est confirmé pour ${data} ${hora}, au nom de ${nom || '…'}. ${montant} pour la voiture. Réf ${ref}. Portes ouvertes à l'heure dite.`,
    exemple: 'exemple de réponse de Julien',
  },
  erreurs: {
    semNome: 'Pas de nom, pas de mission : écrivez qui monte à bord.',
    semTel: "Écrivez votre numéro WhatsApp (ex. +33 6 12 34 56 78) : c'est là que Julien confirme.",
    telInvalide: 'Vérifiez le numéro WhatsApp (format +33 6 12 34 56 78).',
    nomInvalide: 'Écrivez le prénom et le nom de la personne qui monte à bord.',
    gravando: 'Un instant, on enregistre la demande…',
    gravada: (ref) => `Demande enregistrée (réf ${ref}). Dernier geste : envoyez le message à Julien sur WhatsApp.`,
    rede: (ref) => `Le message est prêt. Envoyez-le sur WhatsApp : Julien reçoit la demande avec la référence ${ref}.`,
    ocupado: "Ce créneau vient d'être pris. Choisissez une autre heure : les horaires libres sont à jour.",
    diaFechado: "Julien n'est pas disponible ce jour-là. Choisissez un autre jour.",
    antecedencia: "Réservation au moins 2 heures à l'avance. Choisissez une heure plus tard.",
    passado: 'Cette date est déjà passée.',
    horizonte: 'Cette date est trop loin : choisissez une date plus proche.',
    plusDeCreneau: 'Plus de créneau libre ce jour-là. Choisissez un autre jour.',
    heureAjustee: (h) => `Heure ajustée à ${h} : le créneau choisi est déjà pris.`,
    copie: 'Message copié.',
    selection: 'Texte sélectionné : copiez-le avec Ctrl+C.',
  },
  atalho: 'Bonjour Julien, je voudrais réserver une course à Toulouse.\nMission : \nDate et heure : \nPassagers : \nAu nom de : ',
  trocaLabel: 'Langue',
};

const conhecido = (s) => { const c = String(s || '').toLowerCase().slice(0, 2); return c in IDIOMAS ? c : null; };

function detectar() {
  if (typeof location === 'undefined' || typeof navigator === 'undefined') return 'fr'; // Node (testes): francês
  const url = conhecido(new URLSearchParams(location.search).get('lang'));
  if (url) return url;
  let guardado = null; try { guardado = conhecido(localStorage.getItem(CHAVE)); } catch { /* navegação privada */ }
  if (guardado) return guardado;
  const linguas = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'fr'];
  for (const l of linguas) { const c = conhecido(l); if (c) return c; }
  return 'en';
}

export const LANG = detectar();
/** Textos do JavaScript no idioma da tela: T.erreurs.semNome, T.msg.reponse(…)… */
export const T = LANG === 'fr' ? FR_JS : DIC[LANG].js;
/** Textos que vão para o Julien, sempre em francês, seja qual for o idioma da tela (decisão do fundador, 8/12/2026). */
export const FR = FR_JS;

const normalizar = (s) => s.replace(/\s+/g, ' ').trim();
const ATRIBUTOS = ['placeholder', 'aria-label', 'alt', 'title'];

/** Troca o texto da página para o idioma da tela; com ?debug, lista no console o que ficou sem tradução. */
export function aplicarIdioma() {
  document.documentElement.lang = LANG;
  if (LANG === 'fr') return;
  const legal = document.querySelector('main.legal');
  const dic = legal ? EN : DIC[LANG].texto; // páginas legais: só francês e inglês
  if (legal) document.documentElement.lang = 'en';
  const debug = new URLSearchParams(location.search).has('debug'); const faltam = new Set();
  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && /^(SCRIPT|STYLE)$/.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nos = []; while (andar.nextNode()) nos.push(andar.currentNode);
  for (const n of nos) {
    const fr = normalizar(n.nodeValue); if (!fr || !/[A-Za-zÀ-ÿ]/.test(fr)) continue;
    const tr = dic[fr];
    if (tr === undefined) { if (debug) faltam.add(fr); continue; }
    n.nodeValue = n.nodeValue.replace(/^(\s*)[\s\S]*?(\s*)$/, (m, a, z) => a + tr + z);
  }
  for (const el of document.querySelectorAll('[placeholder],[aria-label],[alt],[title]')) {
    for (const a of ATRIBUTOS) { const v = el.getAttribute(a); if (v && dic[normalizar(v)] !== undefined) el.setAttribute(a, dic[normalizar(v)]); else if (debug && v && /[A-Za-zÀ-ÿ]{3}/.test(v)) faltam.add('[' + a + '] ' + v); }
  }
  const titulo = normalizar(document.title); if (dic[titulo]) document.title = dic[titulo];
  for (const m of document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[property="og:image:alt"]')) {
    const v = m.getAttribute('content'); if (v && dic[normalizar(v)]) m.setAttribute('content', dic[normalizar(v)]);
  }
  const og = document.querySelector('meta[property="og:locale"]'); if (og) og.setAttribute('content', { en: 'en_GB', es: 'es_ES', pt: 'pt_BR', de: 'de_DE', it: 'it_IT' }[legal ? 'en' : LANG]);
  if (legal) { const p = document.createElement('p'); p.className = 'maj'; p.textContent = EN_AVISO_LEGAL; legal.appendChild(p); }
  if (debug && faltam.size) console.warn('[idioma] sem tradução:', [...faltam]);
}

/** Seletor de idioma: guarda a escolha e recarrega a página (a escolha vale para as três páginas). */
export function iniciarTroca() {
  const s = document.getElementById('lang');
  if (!s) return;
  s.textContent = '';
  for (const [c, nome] of Object.entries(IDIOMAS)) { const o = document.createElement('option'); o.value = c; o.textContent = c.toUpperCase(); o.title = nome; o.selected = c === LANG; s.appendChild(o); }
  s.setAttribute('aria-label', T.trocaLabel); s.title = T.trocaLabel; s.hidden = false;
  s.addEventListener('change', () => {
    const novo = conhecido(s.value) || 'fr';
    try { localStorage.setItem(CHAVE, novo); } catch { /* sem localStorage: vai pela URL */ }
    const u = new URL(location.href); u.searchParams.set('lang', novo); u.hash = ''; location.href = u.toString();
  });
}
