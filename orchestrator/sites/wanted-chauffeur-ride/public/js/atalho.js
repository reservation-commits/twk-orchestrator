/* Wanted Chauffeur · atalho « WhatsApp direct » do topo: abre a conversa com uma mensagem curta já escrita,
   para quem decide na hora e não quer o formulário. A referência nasce quando o Julien responde. */
import { CONFIG } from './config.js';
export function iniciarAtalho() {
  const a = document.getElementById('wa-direct');
  if (!a) return;
  const texto = 'Bonjour Julien, je voudrais réserver une course à Toulouse.\nMission : \nDate et heure : \nPassagers : \nAu nom de : ';
  a.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
}
