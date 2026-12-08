/* Wanted Chauffeur · idioma da página (fr ou en), sem serviço externo, sem cookie.
   Ordem: ?lang=en|fr na URL → escolha guardada (localStorage) → idioma do navegador (fr* = francês; o resto, inglês).
   O francês é o texto do HTML; o inglês é o dicionário en.js aplicado aos nós de texto e aos atributos.
   As funções `t` e `T` servem aos módulos que escrevem texto (formulário, datas, atalho). */
import { EN, EN_AVISO_LEGAL, EN_JS } from './en.js';

const CHAVE = 'wc_lang';

const FR_JS = {
  jours: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  mois: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  moisCourt: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  dateAPreciser: 'la date à préciser',
  indisponible: 'Indisponible',
  complet: 'complet',
  parPersonne: (v, pax, plus) => `${v} € par personne à ${pax}${plus ? ', hors dîner' : ''}`,
  montant: (m, plus) => `${m} €${plus ? ' + dîner' : ''}`,
  produits: { transfer: 'Transfer', mad: 'Mise à disposition', night: 'Night Ride', game: 'Game Night', soiree: 'Soirée' },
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
  troca: 'EN',
  trocaLabel: 'Read in English',
};

function detectar() {
  if (typeof location === 'undefined' || typeof navigator === 'undefined') return 'fr'; // Node (testes): francês
  const url = new URLSearchParams(location.search).get('lang');
  if (url === 'en' || url === 'fr') return url;
  let guardado = null; try { guardado = localStorage.getItem(CHAVE); } catch { /* navegação privada */ }
  if (guardado === 'en' || guardado === 'fr') return guardado;
  const linguas = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'fr'];
  return /^fr\b/i.test(linguas[0] || '') ? 'fr' : 'en';
}

export const LANG = detectar();
/** Textos do JavaScript no idioma da página: T.erreurs.semNome, T.msg.bonjour(ref)… */
export const T = LANG === 'en' ? EN_JS : FR_JS;
/** Textos que vão para o Julien, sempre em francês, seja qual for o idioma da tela (decisão do fundador, 8/12/2026). */
export const FR = FR_JS;

const normalizar = (s) => s.replace(/\s+/g, ' ').trim();
const ATRIBUTOS = ['placeholder', 'aria-label', 'alt', 'title'];

/** Troca o texto da página para o inglês (se LANG === 'en'); com ?debug, lista no console o que ficou sem tradução. */
export function aplicarIdioma() {
  document.documentElement.lang = LANG;
  if (LANG !== 'en') return;
  const debug = new URLSearchParams(location.search).has('debug'); const faltam = new Set();
  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && /^(SCRIPT|STYLE)$/.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nos = []; while (andar.nextNode()) nos.push(andar.currentNode);
  for (const n of nos) {
    const fr = normalizar(n.nodeValue); if (!fr || !/[A-Za-zÀ-ÿ]/.test(fr)) continue;
    const en = EN[fr];
    if (en === undefined) { if (debug) faltam.add(fr); continue; }
    n.nodeValue = n.nodeValue.replace(/^\s*[\s\S]*?\s*$/, (m) => m.replace(/^(\s*)[\s\S]*?(\s*)$/, `$1${en.replace(/\$/g, '$$$$')}$2`));
  }
  for (const el of document.querySelectorAll('[placeholder],[aria-label],[alt],[title]')) {
    for (const a of ATRIBUTOS) { const v = el.getAttribute(a); if (v && EN[normalizar(v)] !== undefined) el.setAttribute(a, EN[normalizar(v)]); else if (debug && v && /[A-Za-zÀ-ÿ]{3}/.test(v)) faltam.add('[' + a + '] ' + v); }
  }
  const titulo = normalizar(document.title); if (EN[titulo]) document.title = EN[titulo];
  for (const m of document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[property="og:image:alt"]')) {
    const v = m.getAttribute('content'); if (v && EN[normalizar(v)]) m.setAttribute('content', EN[normalizar(v)]);
  }
  const og = document.querySelector('meta[property="og:locale"]'); if (og) og.setAttribute('content', 'en_GB');
  const legal = document.querySelector('main.legal');
  if (legal) { const p = document.createElement('p'); p.className = 'maj'; p.textContent = EN_AVISO_LEGAL; legal.appendChild(p); }
  if (debug && faltam.size) console.warn('[idioma] sem tradução:', [...faltam]);
}

/** Botão FR/EN: guarda a escolha e recarrega a página sem o ?lang (a escolha vale para as três páginas). */
export function iniciarTroca() {
  const b = document.getElementById('lang');
  if (!b) return;
  b.textContent = T.troca; b.setAttribute('aria-label', T.trocaLabel); b.title = T.trocaLabel; b.hidden = false;
  b.addEventListener('click', () => {
    const novo = LANG === 'en' ? 'fr' : 'en';
    try { localStorage.setItem(CHAVE, novo); } catch { /* sem localStorage: vai pela URL */ }
    const u = new URL(location.href); u.searchParams.set('lang', novo); u.hash = ''; location.href = u.toString();
  });
}
