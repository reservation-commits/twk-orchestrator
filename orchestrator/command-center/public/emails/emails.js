/* Cliques dos e-mails enviados — front (sem framework). Lê /api/emails; registra e-mails e marca enviado/respondeu. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const S = { token: localStorage.getItem('mc_key') || '', snap: null, periodo: 90, campanha: '', carregando: false };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => Number(v || 0).toLocaleString('pt-BR');
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const headers = () => (S.token ? { 'x-center-key': S.token } : {});
  const quandoBr = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) : '—');
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2600); };

  function pulso(s) {
    $('#pulso-lede').textContent = `${n(s.total)} e-mail(s) registrado(s) em ${s.dias} dias · ${n(s.enviados)} enviados · lido em ${quandoBr(s.gerado_em)} (hora de Paris)`;
    const cls = !s.enviados ? '' : s.clicaram ? 'bom' : 'atencao';
    const topo = Object.entries(s.por_link || {}).sort((a, b) => b[1] - a[1]);
    $('#pulso-body').className = '';
    $('#pulso-body').innerHTML = `
      <div class="kpis">
        <div class="kpi destaque"><b>${n(s.enviados)}</b><span>enviados</span><span class="s">${n(s.total - s.enviados)} registrados e ainda não marcados como enviados</span></div>
        <div class="kpi ${cls}"><b>${n(s.clicaram)}</b><span>clicaram</span><span class="s">${pct(s.clicaram, s.enviados)}% dos enviados · ${n(s.cliques)} clique(s) de gente${s.cliques_robo ? ` · ${n(s.cliques_robo)} de robô, fora da conta` : ''}</span></div>
        <div class="kpi ${s.responderam ? 'bom' : ''}"><b>${n(s.responderam)}</b><span>responderam</span><span class="s">marcado à mão, lendo o Gmail</span></div>
        <div class="kpi"><b>${topo.length ? esc(topo[0][0]) : '—'}</b><span>link mais tocado</span><span class="s">${topo.map(([k, v]) => `${esc(k)} ${n(v)}`).join(' · ') || 'nenhum clique ainda'}</span></div>
      </div>
      ${(s.lacunas || []).map((l) => `<p class="aviso">${esc(l)}</p>`).join('')}`;
  }
  function campanhas(s) {
    $('#campanhas-body').className = '';
    if (!s.campanhas.length) { $('#campanhas-body').innerHTML = '<p class="vazio">Nenhuma campanha registrada no período.</p>'; return; }
    $('#campanhas-body').innerHTML = `<div class="campanhas">${s.campanhas.map((c) => `<div class="carta campanha"><h3>${esc(c.campanha)}</h3>
      <div class="linha"><span>e-mails</span><b>${n(c.emails)}</b></div>
      <div class="linha"><span>enviados</span><b>${n(c.enviados)}</b></div>
      <div class="linha"><span>clicaram</span><b>${n(c.clicaram)} · ${pct(c.clicaram, c.enviados)}%</b></div>
      <div class="linha"><span>responderam</span><b>${n(c.responderam)}</b></div>
      <div>${Object.entries(c.por_link).map(([k, v]) => `<span class="pl ${v ? 'quente' : 'zero'}">${esc(k)} <b>${n(v)}</b></span>`).join('') || '<span class="mudo-txt">sem links</span>'}</div>
    </div>`).join('')}</div>`;
  }
  function lista(s) {
    $('#lista-body').className = '';
    if (!s.emails.length) { $('#lista-body').innerHTML = '<p class="vazio">Nenhum e-mail registrado no período. Use « Registrar » abaixo ou a ferramenta email-rastreado.js.</p>'; return; }
    const porLink = (e) => Object.entries(e.por_link).map(([k, v]) => `<span class="pl ${v ? 'quente' : 'zero'}" title="${esc(e.links[k])}">${esc(k)} <b>${n(v)}</b></span>`).join('');
    const acoes = (e) => `<span class="acao">${e.enviado_em ? '' : `<button class="btn mini" type="button" data-enviado="${e.id}">marcar enviado</button>`}${e.respondeu_em ? '' : `<button class="btn mini" type="button" data-respondeu="${e.id}">respondeu</button>`}<button class="btn mini" type="button" data-links="${e.id}">links</button></span>`;
    $('#lista-body').innerHTML = `<div class="scroll"><table class="ped"><thead><tr><th>Quem</th><th>Campanha</th><th>Enviado</th><th>Assunto</th><th>Cliques por link</th><th>Último clique</th><th>Respondeu</th><th></th></tr></thead><tbody>
      ${s.emails.map((e) => `<tr id="e-${esc(e.id)}"><td class="para">${esc(e.nome || '—')}<small>${esc(e.para)}</small></td><td class="cod">${esc(e.campanha)}</td><td>${e.enviado_em ? quandoBr(e.enviado_em) : '<span class="mudo-txt">não marcado</span>'}</td><td><small>${esc(e.assunto || '—')}</small></td><td>${porLink(e)}${e.aparelhos && e.cliques ? `<br><small>${Object.entries(e.aparelhos).map(([k, v]) => `${esc(k)} ${n(v)}`).join(' · ')}</small>` : ''}</td><td>${e.ultimo_clique ? quandoBr(e.ultimo_clique) : '<span class="mudo-txt">—</span>'}</td><td>${e.respondeu_em ? `<span class="ok-txt">${quandoBr(e.respondeu_em)}</span>${e.nota ? `<br><small>${esc(e.nota)}</small>` : ''}` : '<span class="mudo-txt">—</span>'}</td><td>${acoes(e)}</td></tr>
      <tr class="links-row" id="l-${esc(e.id)}" hidden><td colspan="8">${Object.entries(e.links_marcados).map(([k, u]) => `<div class="linkrow"><span class="pill">${esc(k)}</span><code>${esc(u)}</code><button class="btn mini" type="button" data-copy="${esc(u)}">Copiar</button><span class="uso">→ ${esc(e.links[k])}</span></div>`).join('')}</td></tr>`).join('')}
    </tbody></table></div>`;
    ligarAcoes($('#lista-body'));
  }
  function ligarAcoes(raiz) {
    raiz.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 1500); } catch { prompt('Copie o link:', b.dataset.copy); } }));
    raiz.querySelectorAll('[data-links]').forEach((b) => b.addEventListener('click', () => { const r = $(`#l-${b.dataset.links}`); if (r) r.hidden = !r.hidden; }));
    raiz.querySelectorAll('[data-enviado]').forEach((b) => b.addEventListener('click', () => marcar(b.dataset.enviado, 'enviado', {})));
    raiz.querySelectorAll('[data-respondeu]').forEach((b) => b.addEventListener('click', () => { const nota = prompt('O que respondeu? (opcional, até 300 caracteres)') ?? null; if (nota === null) return; marcar(b.dataset.respondeu, 'respondeu', { nota }); }));
  }
  async function marcar(id, acao, corpo) {
    const r = await fetch(`/api/emails/${encodeURIComponent(id)}/${acao}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers() }, body: JSON.stringify(corpo) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); toast(`Não marcou: ${j.error || r.status}`); return; }
    toast(acao === 'enviado' ? 'Marcado como enviado.' : 'Resposta anotada.');
    await carregar(true);
  }
  function campanhaSelect(s) {
    const sel = $('#campanha'); const atual = S.campanha;
    const nomes = [...new Set((s.campanhas || []).map((c) => c.campanha))];
    if (atual && !nomes.includes(atual)) nomes.unshift(atual);
    sel.innerHTML = `<option value="">todas as campanhas</option>${nomes.map((c) => `<option value="${esc(c)}" ${c === atual ? 'selected' : ''}>${esc(c)}</option>`).join('')}`;
  }
  function render(s) {
    pulso(s); campanhas(s); lista(s); campanhaSelect(s);
    $('#rodape').textContent = `Base dos links marcados: ${s.base || 'SEM ENDEREÇO (defina EMAILS_RASTREIO_URL na Central)'} · estado em state/emails/ · cliques sem IP nem user-agent gravados.`;
    $('#live').dataset.s = 'ok'; $('#live-t').textContent = `ao vivo · ${quandoBr(s.gerado_em)}`;
  }
  async function carregar(fresco) {
    if (S.carregando) return; S.carregando = true;
    try {
      const q = new URLSearchParams({ dias: String(S.periodo) }); if (S.campanha) q.set('campanha', S.campanha);
      const r = await fetch(`/api/emails?${q}`, { headers: headers() });
      if (r.status === 401) return gate(true);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      S.snap = await r.json();
      gate(false); render(S.snap);
    } catch (e) { $('#live').dataset.s = 'bad'; $('#live-t').textContent = `sem leitura: ${e.message}`; }
    finally { S.carregando = false; }
  }
  function gate(on) { $('#gate').hidden = !on; $('#app').style.visibility = on ? 'hidden' : 'visible'; }

  // registrar à mão
  $('#reg-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const links = {};
    for (const linha of String(fd.get('links') || '').split(/\r?\n/)) { const m = /^\s*([a-z][a-z0-9_-]*)\s*=\s*(\S+)\s*$/i.exec(linha); if (m) links[m[1].toLowerCase()] = m[2]; }
    if (!Object.keys(links).length) { $('#reg-msg').textContent = 'Escreva ao menos um link no formato « chave = url ».'; return; }
    const corpo = { campanha: fd.get('campanha'), para: fd.get('para'), nome: fd.get('nome'), assunto: fd.get('assunto'), links };
    const r = await fetch('/api/emails/registrar', { method: 'POST', headers: { 'content-type': 'application/json', ...headers() }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { $('#reg-msg').textContent = `Não registrou: ${j.error || r.status}`; return; }
    $('#reg-msg').textContent = `Registrado como ${j.id}. Cole estes links no e-mail no lugar dos originais; depois de enviar, marque « enviado » na lista.`;
    $('#reg-body').innerHTML = `<div class="carta gerado"><h3>Links marcados · ${esc(j.id)}</h3>${Object.entries(j.links_marcados).map(([k, u]) => `<div class="linkrow"><span class="pill">${esc(k)}</span><code>${esc(u)}</code><button class="btn mini" type="button" data-copy="${esc(u)}">Copiar</button><span class="uso">→ ${esc(links[k])}</span></div>`).join('')}${(j.lacunas || []).map((l) => `<p class="aviso">${esc(l)}</p>`).join('')}</div>`;
    ligarAcoes($('#reg-body'));
    e.target.reset();
    await carregar(true);
  });

  // navegação e controles
  document.querySelectorAll('#nav a').forEach((a) => a.addEventListener('click', () => { document.querySelectorAll('#nav a').forEach((x) => x.classList.remove('on')); a.classList.add('on'); $('#topo-t').textContent = a.querySelector('span').textContent; }));
  $('#atualizar').addEventListener('click', () => carregar(true));
  $('#periodo').addEventListener('click', (e) => { const ord = [30, 90, 365]; const i = (ord.indexOf(S.periodo) + 1) % ord.length; S.periodo = ord[i]; e.currentTarget.textContent = `${S.periodo} dias`; carregar(true); });
  $('#campanha').addEventListener('change', (e) => { S.campanha = e.target.value; carregar(true); });
  $('#gate form').addEventListener('submit', (e) => { e.preventDefault(); S.token = $('#gate input').value.trim(); localStorage.setItem('mc_key', S.token); carregar(true); });
  carregar(true);
  setInterval(() => { if (document.visibilityState === 'visible') carregar(false); }, 60_000);
})();
