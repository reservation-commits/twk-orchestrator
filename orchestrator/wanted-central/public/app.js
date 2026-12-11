/* Central Wanted · página inicial: quem está logado e um número por área. Sessão por cookie; 401 → /login. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR'));
  async function api(caminho, init) {
    const r = await fetch(caminho, { ...(init || {}), headers: { 'x-requested-with': 'fetch', ...((init && init.headers) || {}) } });
    if (r.status === 401) { location.href = '/login?volta=' + encodeURIComponent(location.pathname); throw new Error('login'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 403 && j.trocar_senha) { location.href = '/login?trocar=1'; throw new Error('trocar'); }
    if (!r.ok) throw new Error(j.error || j.erro || `HTTP ${r.status}`);
    return j;
  }
  async function carregar() {
    try {
      const eu = await api('/api/eu');
      if (!eu.usuario) { location.href = '/login'; return; }
      $('#quem').textContent = eu.usuario.nome;
      $('#rodape').textContent = `Central Wanted ${eu.build || ''} · ${eu.endereco_publico || location.origin}`;
    } catch (e) { return; }
    try { const h = await api('/api/chauffeur/hoje'); const el = $('#n-site'); el.textContent = `hoje: ${n(h.corridas.length)} corrida(s) · ${n(h.parados.length)} parado(s) · ${n(h.a_responder)} a responder`; el.classList.toggle('ruim', h.parados.length > 0); } catch { try { const s = await api('/api/chauffeur/leads?dias=30'); const t = s.totais || s.resumo || {}; $('#n-site').textContent = `${n(t.total ?? (s.pedidos || []).length)} pedido(s) em 30 dias`; } catch { $('#n-site').textContent = 'indisponível'; } }
    try { const s = await api('/api/estudio/saude'); $('#n-studio').textContent = s.ultimo_pacote || s.dia ? `último pacote: ${s.ultimo_pacote || s.dia}` : (s.ia === false || s.modelo === 'off' ? 'IA desligada (ANTHROPIC_API_KEY)' : 'sem pacote ainda'); } catch (e) { $('#n-studio').textContent = e.message; }
    try { const s = await api('/api/redes'); const ig = s.redes.find((r) => r.id === 'instagram'); const vivas = s.redes.filter((r) => r.situacao === 'ligada').length; $('#n-redes').textContent = ig && ig.estado && ig.estado.resumo ? `@wantedchauffeur · ${n(ig.estado.resumo.seguidores)} seguidores · ${n(ig.estado.resumo.comentarios_esperando)} comentários esperando` : `${vivas} de ${s.redes.length} redes ligadas`; } catch (e) { $('#n-redes').textContent = e.message; }
    try { const s = await api('/api/sistema'); const ab = s.acoes && s.acoes.abertas; const el = $('#n-sistema'); el.textContent = `${n(ab)} ação(ões) abertas · ${(s.faltam || []).length} variável(is) faltando`; el.classList.toggle('ruim', !!ab); } catch (e) { $('#n-sistema').textContent = e.message; }
  }
  $('#sair').addEventListener('click', async () => { try { await api('/api/logout', { method: 'POST' }); } catch { /* já saiu */ } location.href = '/login'; });
  carregar();
})();
