/* Central Wanted · entrar e, no primeiro acesso, escolher a própria senha. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const volta = (() => { const v = q.get('volta') || '/'; return v.startsWith('/') && !v.startsWith('//') ? v : '/'; })();
  const post = async (caminho, corpo) => { const r = await fetch(caminho, { method: 'POST', headers: { 'content-type': 'application/json', 'x-requested-with': 'fetch' }, body: JSON.stringify(corpo) }); const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, j }; };

  async function preparar() {
    try {
      const r = await fetch('/api/eu', { headers: { 'x-requested-with': 'fetch' } }); const eu = await r.json();
      const sel = $('#usuario'); sel.innerHTML = '';
      for (const u of (eu.usuarios && eu.usuarios.length ? eu.usuarios : eu.pessoas)) { const o = document.createElement('option'); o.value = u.id; o.textContent = u.nome; sel.appendChild(o); }
      if (!eu.operacional) $('#erro').textContent = 'A Central ainda não está configurada (faltam usuários, WANTED_SECRET ou WANTED_TOKEN no Easypanel).';
      if (eu.usuario && eu.usuario.trocar) mostrarTroca(eu.usuario);
      else if (eu.usuario) location.href = volta;
    } catch { $('#erro').textContent = 'Não consegui falar com o servidor.'; }
  }
  function mostrarTroca(u) { $('#entrar').hidden = true; $('#trocar').hidden = false; $('#trocar-nota').textContent = `${u.nome}, a senha provisória vale só para esta tela. Escolha uma senha sua, com pelo menos 10 caracteres.`; $('#t-atual').focus(); }

  $('#entrar').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#erro').textContent = '';
    const r = await post('/api/login', { usuario: $('#usuario').value, senha: $('#senha').value });
    if (!r.ok) { $('#erro').textContent = r.j.erro || r.j.error || 'Não deu para entrar.'; return; }
    if (r.j.usuario && r.j.usuario.trocar) { $('#t-atual').value = $('#senha').value; return mostrarTroca(r.j.usuario); }
    location.href = volta;
  });
  $('#trocar').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#t-erro').textContent = '';
    if ($('#t-nova').value !== $('#t-conf').value) { $('#t-erro').textContent = 'As duas senhas novas não são iguais.'; return; }
    const r = await post('/api/senha', { atual: $('#t-atual').value, nova: $('#t-nova').value });
    if (!r.ok) { $('#t-erro').textContent = r.j.erro || r.j.error || 'Não deu para trocar.'; return; }
    location.href = volta;
  });
  preparar();
})();
