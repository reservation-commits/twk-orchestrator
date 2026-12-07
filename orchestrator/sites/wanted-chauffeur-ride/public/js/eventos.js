/* Wanted Chauffeur · a carte das datas esconde sozinha o que já passou.
   Cada <div class="ev" data-fin="AAAA-MM-DD"> some no dia seguinte ao fim, no fuso de Toulouse (Europe/Paris).
   Sem data-fin o evento fica sempre. Sem nenhum evento restante, a frase #map-vide aparece. */
export function hojeParis(agora = new Date()) {
  const p = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(agora);
  const g = (t) => p.find((x) => x.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}
export function iniciarEventos() {
  const hoje = hojeParis();
  const eventos = [...document.querySelectorAll('.ev[data-fin]')];
  let visiveis = document.querySelectorAll('.ev:not([data-fin])').length;
  for (const ev of eventos) {
    const passou = /^\d{4}-\d{2}-\d{2}$/.test(ev.dataset.fin) && ev.dataset.fin < hoje;
    ev.hidden = passou;
    if (!passou) visiveis++;
  }
  const vazio = document.getElementById('map-vide');
  if (vazio) vazio.hidden = visiveis > 0;
}
