/* Central Wanted · Sistema: ações abertas, rotinas, ambiente e log. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/Paris' }) : '—');
  let tToast = 0; const toast = (m, ruim) => { const t = $('#toast'); t.textContent = m; t.className = `toast on${ruim ? ' ruim' : ''}`; clearTimeout(tToast); tToast = setTimeout(() => { t.className = 'toast'; }, ruim ? 5000 : 2500); };
  async function api(caminho, init) {
    const r = await fetch(caminho, { ...(init || {}), headers: { 'x-requested-with': 'fetch', ...((init && init.headers) || {}) } });
    if (r.status === 401) { location.href = '/login?volta=' + encodeURIComponent(location.pathname); throw new Error('login'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || j.erro || `HTTP ${r.status}`);
    return j;
  }
  const post = (c, corpo) => api(c, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo || {}) });

  function acoes(lista) {
    const el = $('#acoes'); el.classList.remove('skel');
    const abertas = lista.filter((a) => a.status === 'aberta' || a.status === 'adiada');
    if (!abertas.length) { el.innerHTML = `<p class="vazio">Nenhuma ação aberta.${lista.length ? ` ${lista.length} fechada(s) na auditoria.` : ''}</p>`; return; }
    el.innerHTML = `<table class="tabela"><thead><tr><th>Quando</th><th>Agente</th><th>O que aconteceu</th><th></th></tr></thead><tbody>${abertas.map((a) => `<tr><td class="mono">${esc(quando(a.atualizado_em))}<br><span class="tag ${esc(a.severidade)}">${esc(a.severidade)}</span>${a.ocorrencias > 1 ? `<br><span class="nota">${a.ocorrencias}×</span>` : ''}</td><td class="mono">${esc(a.agente)}<br><span class="nota">${esc(a.regra)}</span></td><td><b>${esc(a.titulo)}</b><br><span class="nota">${esc(a.detalhe || '')}</span></td><td><button class="btn mini" type="button" data-fechar="${esc(a.id)}">Resolvida</button> <button class="btn mini" type="button" data-descartar="${esc(a.id)}">Descartar</button></td></tr>`).join('')}</tbody></table>`;
    el.querySelectorAll('[data-fechar],[data-descartar]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.fechar || b.dataset.descartar; const decisao = b.dataset.fechar ? 'resolvida' : 'descartada';
      const motivo = prompt(`Motivo (fica na auditoria) para marcar como ${decisao}:`); if (!motivo) return;
      try { await post('/api/acoes/fechar', { id, decisao, motivo }); toast('Ação fechada'); carregar(); } catch (e) { toast(e.message, true); }
    }));
  }
  function rotinas(r) {
    const el = $('#rotinas'); el.classList.remove('skel');
    const s = r.saude || {}; const u = r.ultima;
    const linha = (k, v) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`;
    const vig = (x, nome) => (x ? `${nome}: a cada ${x.a_cada_min} min${x.ultima && x.ultima.em ? ` · última ${esc(quando(x.ultima.em))}${x.ultima.exit != null ? ` (saída ${x.ultima.exit})` : ''}` : ' · ainda não rodou'}${x.aviso_ligado === false ? ' · <span style="color:var(--atencao)">aviso desligado (ARIA_TEAM_ALERT_SECRET)</span>' : ''}` : `${nome}: desligada`);
    el.innerHTML = `<table class="tabela"><tbody>
      ${linha('Diárias', s.ligado ? `às ${s.hora_paris}h Paris · ${u ? `última rodada ${esc(u.dia)} (${u.ok ? 'ok' : 'com falha'}, ${u.duracao_s}s)` : 'ainda não rodaram'}<br><span class="mono">${esc((s.jobs || []).join(' · ') || 'nenhum job ligado')}</span>` : esc(s.aviso || 'desligadas'))}
      ${linha('Relato ao MAESTRO', s.relato_maestro && s.relato_maestro.ligado ? `ligado${s.relato_maestro.ultimo ? '<br><span class="mono">' + esc(Object.entries(s.relato_maestro.ultimo).map(([a, x]) => `${a}: ${x.ok ? 'ok' : x.motivo} (${quando(x.em)})`).join(' · ')) + '</span>' : ''}` : `<span style="color:var(--atencao)">${esc((s.relato_maestro && s.relato_maestro.aviso) || 'desligado')}</span>`)}
      ${linha('Instagram', `${vig(s.vigia_instagram, 'vigia de comentários')}<br>${vig(s.leitura_instagram, 'leitura da conta')}`)}
      ${linha('Reservas', s.vigia_reservas ? `vigia a cada 5 min · pedido parado ≥ ${s.vigia_reservas.pendente_min} min${s.vigia_reservas.ultima ? ` · última ${esc(quando(s.vigia_reservas.ultima.em))}: ${s.vigia_reservas.ultima.pendentes} pendente(s), ${s.vigia_reservas.ultima.avisados} avisado(s)` : ''}${s.vigia_reservas.aviso_ligado ? '' : ' · <span style="color:var(--atencao)">aviso desligado</span>'}` : 'vigia desligada (CHAUFFEUR_VIGIA=off)')}
      ${linha('Agenda do Julien', s.agenda_julien ? `às ${s.agenda_julien.hora_paris}h Paris · fonte ${esc(s.agenda_julien.fonte)} · ${s.agenda_julien.enviada_hoje ? 'enviada hoje' : 'ainda não enviada hoje'}` : 'desligada (CHAUFFEUR_AGENDA=on para ligar)')}
    </tbody></table>`;
  }
  function ambiente(s) {
    const el = $('#ambiente'); el.classList.remove('skel');
    const faltam = s.faltam || [];
    el.innerHTML = `<table class="tabela"><tbody>
      <tr><th>Build</th><td class="mono">${esc(s.build)}</td></tr>
      <tr><th>Endereço público</th><td class="mono">${esc(s.endereco_publico || '— (WANTED_URL ausente: sem links assinados para o Julien)')}</td></tr>
      <tr><th>Entrada</th><td>pessoas: ${esc(s.auth.pessoas)} · máquinas: ${esc(s.auth.maquinas)}</td></tr>
      <tr><th>Reservas</th><td class="mono">${esc(JSON.stringify(s.wanted_chauffeur))}</td></tr>
      <tr><th>Estado</th><td class="mono">${esc(s.estado_dir)} · gravável: ${esc(s.state_writable)} · volume montado: ${s.volume_montado === null ? 'não verificável' : s.volume_montado ? 'sim' : '<span style="color:var(--ruim)">NÃO — some no deploy</span>'}</td></tr>
      <tr><th>IA</th><td>${esc(s.ia)}</td></tr>
      <tr><th>Faltam</th><td>${faltam.length ? faltam.map((f) => `<span class="tag falta_chave">${esc(f)}</span>`).join(' ') : 'nada: tudo o que está previsto está ligado'}</td></tr>
    </tbody></table>`;
  }
  async function carregar() {
    try {
      const [s, r, a] = await Promise.all([api('/api/sistema'), api('/api/rotinas'), api('/api/acoes')]);
      ambiente(s); rotinas(r); acoes(a.acoes || []);
      $('#rodape').textContent = `Central Wanted ${s.build} · ${quando(new Date().toISOString())} (Paris)`;
    } catch (e) { if (e.message !== 'login') toast(e.message, true); }
  }
  $('#atualizar').addEventListener('click', carregar);
  $('#rodar').addEventListener('click', async () => { const b = $('#rodar'); b.disabled = true; $('#rodar-msg').textContent = 'Rodando… pode levar alguns minutos.'; try { const e = await post('/api/rotinas/run'); $('#rodar-msg').textContent = e.erro ? e.erro : `${(e.jobs || []).map((j) => `${j.job}: ${j.ok ? 'ok' : 'falhou'}`).join(' · ') || 'nenhum job ligado'} (${e.duracao_s}s)`; carregar(); } catch (err) { $('#rodar-msg').textContent = err.message; } finally { b.disabled = false; } });
  $('#log-ver').addEventListener('click', async () => { const job = $('#log-job').value.trim() || 'olheiro-instagram'; const dia = $('#log-dia').value.trim(); try { const l = await api(`/api/rotinas/log?job=${encodeURIComponent(job)}${dia ? `&dia=${encodeURIComponent(dia)}` : ''}`); const p = $('#log'); p.hidden = false; p.textContent = `${l.job} · ${l.dia} · ${l.linhas} de ${l.linhas_total} linhas\n\n${l.texto}`; } catch (e) { toast(e.message, true); } });
  carregar();
})();
