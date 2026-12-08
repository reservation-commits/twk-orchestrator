/* Wanted Chauffeur · atalho « WhatsApp direct » do topo: abre a conversa com uma mensagem curta já escrita,
   para quem decide na hora e não quer o formulário. A referência nasce quando o Julien responde. */
import { CONFIG } from './config.js';
import { T } from './idioma.js';
export function iniciarAtalho() {
  const a = document.getElementById('wa-direct');
  if (!a) return;
  const texto = T.atalho;
  a.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
}
