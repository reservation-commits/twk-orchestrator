/* Central Wanted · Redes: estado de cada adaptador (/api/redes), resumo do Instagram (/api/instagram) e links por rede. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR'));
  const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/Paris' }) : '—');
  const SIT = { ligada: 'ligada', falta_chave: 'falta a chave', ligada_sem_leitura: 'ligada, ainda sem leitura', em_preparo: 'em preparo' };
  let tToast = 0; const toast = (m, ruim) => { const t = $('#toast'); t.textContent = m; t.className = `toast on${ruim ? ' ruim' : ''}`; clearTimeout(tToast); tToast = setTimeout(() => { t.className = 'toast'; }, ruim ? 5000 : 2500); };
  async function api(caminho, init) {
    const r = await fetch(caminho, { ...(init || {}), headers: { 'x-requested-with': 'fetch', ...((init && init.headers) || {}) } });
    if (r.status === 401) { location.href = '/login?volta=' + encodeURIComponent(location.pathname); throw new Error('login'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || j.erro || `HTTP ${r.status}`);
    return j;
  }
  function instagram(ig, rede) {
    const el = $('#instagram'); el.classList.remove('skel');
    if (!ig || ig.erro) { el.innerHTML = `<p class="vazio">${esc((ig && ig.erro) || 'Sem leitura ainda.')}${rede && rede.faltando.length ? ` Faltam no Easypanel: <span class="mono">${esc(rede.faltando.join(', '))}</span>.` : ''}</p>`; return; }
    const k = ig.kpis || {};
    const card = (t, v, s) => `<div class="carta"><p class="nota">${esc(t)}</p><p style="font-family:'Unbounded',sans-serif;font-size:22px;margin:4px 0">${v}</p>${s ? `<p class="nota">${esc(s)}</p>` : ''}</div>`;
    el.innerHTML = `<div class="cartoes" style="margin-bottom:14px">${card('Seguidores', n(k.seguidores), k.seguidores_7d != null ? `${k.seguidores_7d >= 0 ? '+' : ''}${n(k.seguidores_7d)} em 7 dias` : '')}${card('Reels em 30 dias', n(k.reels_30d), k.mediana_views_reels_30d != null ? `mediana ${n(k.mediana_views_reels_30d)} visualizações` : '')}${card('Comentários esperando', n(k.comentarios_esperando), k.pedidos_reserva_esperando ? `${n(k.pedidos_reserva_esperando)} pedem reserva ou preço` : '')}${card('Lida em', quando(ig.atualizado_em), rede && rede.estado && rede.estado.chave_vence_em ? `chave vence em ${rede.estado.chave_vence_em}` : '')}</div>
      <div class="linha-acoes"><button class="btn mini" id="ler-agora" type="button">Ler agora</button><a class="btn mini" href="/estudio#desempenho">Desempenho no Studio</a>${(ig.lacunas || []).length ? `<span class="nota">Lacunas: ${esc(ig.lacunas.slice(0, 3).join(' · '))}</span>` : ''}</div>`;
    // 15/12: o servidor responde na hora (202) e a leitura corre em segundo plano; aqui só acompanhamos o estado
    $('#ler-agora').addEventListener('click', async () => {
      const b = $('#ler-agora'); b.disabled = true; b.textContent = 'Lendo…';
      try {
        const r = await api('/api/instagram/ler', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        if (r.recente) { toast('Lida há menos de 2 minutos: os números já são os mais recentes'); b.disabled = false; b.textContent = 'Ler agora'; return; }
        toast(r.ja_rodando ? 'Já há uma leitura em curso' : 'Leitura iniciada: leva de 2 a 4 minutos');
        const t0 = Date.now();
        const esperar = async () => { let e; try { e = await api('/api/instagram/leitura'); } catch { setTimeout(esperar, 5000); return; } if (e.rodando) { const s = Math.round((Date.now() - t0) / 1000); b.textContent = `Lendo… ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; setTimeout(esperar, 2500); return; } b.disabled = false; b.textContent = 'Ler agora'; if (e.ultima && e.ultima.exit !== 0) toast(`A leitura falhou: ${e.ultima.motivo || 'ver o log em Sistema'}`, true); else toast('Conta lida'); await carregar(); };
        setTimeout(esperar, 2500);
      } catch (e) { toast(e.message, true); b.disabled = false; b.textContent = 'Ler agora'; }
    });
  }
  function redes(lista) {
    const el = $('#redes'); el.classList.remove('skel');
    el.innerHTML = `<table class="tabela"><thead><tr><th>Rede</th><th>Letra</th><th>Situação</th><th>Lê</th><th>O que falta / nota</th></tr></thead><tbody>${lista.map((r) => `<tr><td><b>${esc(r.nome)}</b></td><td class="mono">${esc(r.letra || '—')}</td><td><span class="tag ${esc(r.situacao)}">${esc(SIT[r.situacao] || r.situacao)}</span>${r.estado && r.estado.lida_em ? `<br><span class="nota">lida ${esc(quando(r.estado.lida_em))}</span>` : ''}</td><td class="mono">${['ler_conta', 'ler_posts', 'ler_comentarios'].filter((c) => r.capacidades[c]).map((c) => c.replace('ler_', '')).join(', ') || '—'}<br>publicar: humano</td><td>${r.faltando.length ? `<span class="mono">${esc(r.faltando.join(', '))}</span><br>` : ''}<span class="nota">${esc(r.nota)}</span>${r.erro ? `<br><span class="nota" style="color:var(--ruim)">${esc(r.erro)}</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
  }
  function links(l) {
    const el = $('#links'); el.classList.remove('skel');
    const lista = l && (l.links || l.lista || (Array.isArray(l) ? l : Object.entries(l).map(([k, v]) => ({ rede: k, ...(typeof v === 'string' ? { url: v } : v) }))));
    if (!lista || !lista.length) { el.innerHTML = '<p class="vazio">Sem links.</p>'; return; }
    el.innerHTML = `<table class="tabela"><tbody>${lista.map((x) => `<tr><td><b>${esc(x.nome || x.rede || x.origem || '')}</b> <span class="mono">${esc(x.letra || x.origem || '')}</span></td><td class="mono">${esc(x.url || x.link || '')}</td><td><button class="btn mini" type="button" data-copy="${esc(x.url || x.link || '')}">Copiar</button></td></tr>`).join('')}</tbody></table>`;
    el.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('Copiado'); } catch { prompt('Copie o link:', b.dataset.copy); } }));
  }
  async function carregar() {
    try {
      const r = await api('/api/redes');
      redes(r.redes); links(r.links);
      const igRede = r.redes.find((x) => x.id === 'instagram');
      let ig = null; try { ig = await api('/api/instagram'); } catch (e) { ig = { erro: e.message }; }
      instagram(ig, igRede);
      $('#rodape').textContent = `Atualizado ${quando(r.atualizado_em)} (hora de Paris)`;
    } catch (e) { if (e.message !== 'login') toast(e.message, true); }
  }
  $('#atualizar').addEventListener('click', carregar);
  carregar();
})();
