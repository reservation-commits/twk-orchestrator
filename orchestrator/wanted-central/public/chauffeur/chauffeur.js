/* Pedidos de corrida do Wanted Chauffeur — front (sem framework). Lê /api/chauffeur/leads e /api/chauffeur/links; marca resultados por código. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const S = { snap: null, links: null, periodo: 30, carregando: false, hoje: null, dia: null };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => Number(v || 0).toLocaleString('pt-BR');
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const headers = () => ({}); // sessão por cookie (login da Central Wanted); 401 → /login
  const dataBr = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Paris' }) : '—');
  const quandoBr = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) : '—');
  const RES = { pedido: 'pedido', orcado: 'orçado', confirmado: 'confirmado', feito: 'feito', perdido: 'perdido', cancelado: 'cancelado' };
  const eur = (cent) => (Math.round(Number(cent || 0) / 100)).toLocaleString('pt-BR') + ' €';

  function barras(obj, total) {
    const ent = Object.entries(obj).sort((a, b) => b[1] - a[1]);
    if (!ent.length) return '<p class="vazio">Nenhum pedido no período.</p>';
    return `<div class="barras">${ent.map(([k, v]) => `<div class="barra"><span class="t" title="${esc(k)}">${esc(k)}</span><span class="b"><i style="width:${pct(v, total)}%"></i></span><span class="n">${n(v)} · ${pct(v, total)}%</span></div>`).join('')}</div>`;
  }
  function serieDias(por_dia) {
    if (!por_dia.length) return '';
    const W = 720, H = 120, p = { l: 28, r: 8, t: 10, b: 22 }; const max = Math.max(1, ...por_dia.map((d) => d.n)); const bw = (W - p.l - p.r) / por_dia.length;
    const y = (v) => p.t + (H - p.t - p.b) * (1 - v / max);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="pedidos por dia">`;
    for (const g of [0, 0.5, 1]) { const yy = p.t + (H - p.t - p.b) * (1 - g); s += `<line x1="${p.l}" x2="${W - p.r}" y1="${yy}" y2="${yy}" stroke="var(--grid)"/><text x="0" y="${yy + 4}">${Math.round(max * g)}</text>`; }
    por_dia.forEach((d, i) => { const x = p.l + i * bw + 3; const w = Math.max(2, bw - 6); s += `<rect x="${x}" y="${y(d.n)}" width="${w}" height="${y(0) - y(d.n)}" fill="var(--gold)" rx="1"><title>${d.dia}: ${d.n}</title></rect>`; if (i % 2 === 0 || por_dia.length <= 7) s += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${d.dia.slice(8)}/${d.dia.slice(5, 7)}</text>`; });
    return s + '</svg>';
  }

  function pulso(s) {
    $('#pulso-lede').textContent = `${n(s.total)} pedido(s) em ${s.dias} dias · ${n(s.total_historico)} desde o início · lido em ${quandoBr(s.gerado_em)} (hora de Paris)`;
    const r = s.por_resultado || {};
    const cls = s.total === 0 ? 'ruim' : s.taxa_conversao_pct >= 30 ? 'bom' : 'atencao';
    $('#pulso-body').className = '';
    $('#pulso-body').innerHTML = `
      <div class="kpis">
        <div class="kpi destaque"><b>${n(s.total)}</b><span>pedidos</span><span class="s">reservas gravadas pela página /ride</span></div>
        <div class="kpi ${cls}"><b>${n(s.viraram_corrida)}</b><span>viraram corrida</span><span class="s">confirmados ou feitos · ${s.taxa_conversao_pct}% dos pedidos · ${eur(s.valor_confirmado_cent)}</span></div>
        <div class="kpi"><b>${n(r.pedido)}</b><span>sem resultado marcado</span><span class="s">${n(r.orcado)} orçados · ${n(r.perdido)} perdidos · ${n(r.cancelado)} cancelados</span></div>
        <div class="kpi"><b>${Object.keys(s.por_origem).length}</b><span>redes trazendo pedido</span><span class="s">${Object.entries(s.por_origem).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${esc(k)} ${n(v)}`).join(' · ') || '—'}</span></div>
      </div>
      ${serieDias(s.por_dia)}
      ${(s.lacunas || []).map((l) => `<p class="aviso">${esc(l)}</p>`).join('')}`;
  }
  function origem(s) { $('#origem-body').className = ''; $('#origem-body').innerHTML = barras(s.por_origem, s.total); }
  function produto(s) { $('#produto-body').className = ''; $('#produto-body').innerHTML = barras(s.por_produto, s.total); }
  function pedidos(s) {
    $('#pedidos-body').className = '';
    if (!s.pedidos.length) { $('#pedidos-body').innerHTML = '<p class="vazio">Nenhum pedido no período.</p>'; return; }
    const sel = (p) => `<select data-codigo="${esc(p.codigo)}" aria-label="resultado de ${esc(p.codigo)}">${Object.entries(RES).filter(([k]) => k !== 'pedido' || p.status === 'pedido').map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
    const PILLS = [['nova_reserva', 'ok', 'J', 'Julien avisado pela Aria'], ['nova_reserva_falhou', 'bad', 'J', 'aviso ao Julien falhou'], ['confirmacao_cliente', 'ok', 'C', 'cliente recebeu a confirmação no WhatsApp'], ['confirmacao_cliente_falhou', 'bad', 'C', 'confirmação ao cliente recusada pela Meta'], ['lembrete_vespera', 'ok', 'V', 'lembrete da véspera enviado'], ['lembrete_2h', 'ok', '2h', 'lembrete de 2 h enviado'], ['sem_canal', 'bad', '—', 'mensagens ao cliente desligadas (sem canal da Meta)'], ['nao_contatar', 'bad', '⊘', 'cliente pediu para não ser contatado'], ['sem_whatsapp', 'bad', '?', 'reserva sem WhatsApp']];
    const aviso = (p) => PILLS.filter(([k]) => (p.avisos || []).includes(k)).map(([, cls, txt, tit]) => `<span class="pill ${cls}" title="${esc(tit)}">${esc(txt)}</span>`).join('');
    const pessoa = (p) => p.anonimizado_em ? '<i>apagado</i>' : `<button class="nome" type="button" data-ficha="${esc(p.codigo)}" title="Abrir a ficha do cliente">${esc(p.nome || '—')}</button>${p.whatsapp_mascarado ? `<br><small>${esc(p.whatsapp_mascarado)}</small>` : ''}`;
    const trajeto = (p) => p.partida ? `${esc(p.partida)}${p.destino ? ` → ${esc(p.destino)}` : ''}${p.recado ? `<br><small title="${esc(p.recado)}">“${esc(p.recado.slice(0, 60))}${p.recado.length > 60 ? '…' : ''}”</small>` : ''}` : '—';
    $('#pedidos-body').innerHTML = `<div class="scroll"><table class="ped"><thead><tr><th>Código</th><th>Origem</th><th>Produto</th><th>Para quando</th><th>Quem embarca</th><th>Trajeto</th><th>Valor</th><th>Chegou</th><th>Resultado</th></tr></thead><tbody>
      ${s.pedidos.map((p) => `<tr><td class="cod">${esc(p.codigo)} ${aviso(p)}</td><td>${esc(p.origem_nome)}</td><td>${esc(p.produto_nome)}${p.horas ? ` · ${p.horas} h` : ''}${p.pessoas ? ` · ${p.pessoas} pess.` : ''}${p.imagens === 'ok' ? ' · 📷' : ''}</td><td>${p.data ? dataBr(p.data + 'T12:00:00') : '—'}${p.hora ? ` · ${esc(p.hora)}` : ''}</td><td>${pessoa(p)}</td><td>${trajeto(p)}</td><td>${eur(p.valor_cent)}${p.produto === 'soiree' ? ' + dîner' : ''}</td><td>${quandoBr(p.criado_em)}</td><td class="res-${esc(p.status)}">${sel(p)}</td></tr>`).join('')}
    </tbody></table></div>`;
    document.querySelectorAll('#pedidos-body select').forEach((el) => el.addEventListener('change', async () => {
      const codigo = el.dataset.codigo, resultado = el.value;
      if (resultado === 'pedido') return;
      el.disabled = true;
      try {
        const r = await fetch('/api/chauffeur/lead/resultado', { method: 'POST', headers: { 'content-type': 'application/json', ...headers() }, body: JSON.stringify({ codigo, resultado }) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); alert(`Não marcou: ${j.erro || r.status}`); }
        await carregar(true);
      } finally { el.disabled = false; }
    }));
  }
  function links() {
    $('#links-body').className = '';
    if (!S.links) { $('#links-body').innerHTML = '<p class="vazio">Sem links.</p>'; return; }
    $('#links-body').innerHTML = S.links.links.map((l) => `<div class="linkrow"><span class="pill">${esc(l.origem)} · ${esc(l.rede)}</span><code>${esc(l.url)}</code><button class="btn mini" type="button" data-copy="${esc(l.url)}">Copiar</button><span class="uso">${esc(l.uso)}</span></div>`).join('') +
      `<p class="nota" style="margin-top:12px">A página é ${esc(S.links.pagina)}. Trocar o endereço: variável CHAUFFEUR_PAGINA na Central.</p>`;
    document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 1500); } catch { prompt('Copie o link:', b.dataset.copy); } }));
  }
  // ---------------------------------------------------------------- agenda (22/11): ocupação dos próximos 14 dias e bloqueios
  const hm = (min) => { const h = Math.floor(min / 60) % 24, m = min % 60; return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const diaFr = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  function agenda() {
    const a = S.agenda; const alvo = $('#agenda-body');
    alvo.className = '';
    if (!a) { alvo.innerHTML = '<p class="vazio">Agenda indisponível.</p>'; return; }
    const linhas = a.dias.map((d) => {
      const faixas = d.fechado ? '<b>indisponível o dia todo</b>' : (d.ocupado.length ? d.ocupado.map(([x, y]) => `${hm(x)}–${y >= 1440 ? 'meia-noite' : hm(y)}`).join(' · ') : '<span class="livre">livre</span>');
      const det = (d.detalhes || []).map((x) => x.tipo === 'corrida' ? `<span class="pill ok" title="corrida confirmada">${esc(x.codigo)} ${esc(x.hora)}</span>` : `<span class="pill bad" title="${esc(x.motivo || 'bloqueio')}">${x.de ? esc(x.de) + '–' + esc(x.ate) : 'dia'} ${esc(x.motivo || '')}</span>`).join(' ');
      return `<tr><td>${esc(diaFr(d.data))}</td><td>${faixas}</td><td>${det}</td></tr>`;
    }).join('');
    const bloq = (a.bloqueios || []).slice().sort((x, y) => (x.data < y.data ? -1 : 1)).map((b) => `<div class="linkrow"><span class="pill">${esc(b.data)}${b.ate_data && b.ate_data !== b.data ? ' → ' + esc(b.ate_data) : ''}</span><code>${b.de ? esc(b.de) + ' – ' + esc(b.ate) : 'dia inteiro'} · ${esc(b.motivo || 'sem motivo')}</code><button class="btn mini" type="button" data-del="${esc(b.id)}">Retirar</button></div>`).join('');
    alvo.innerHTML = `<div class="scroll"><table class="ped"><thead><tr><th>Dia</th><th>Ocupado (hora de Paris)</th><th>Por quê</th></tr></thead><tbody>${linhas}</tbody></table></div>
      <h3 class="eyebrow" style="margin-top:18px">Bloqueios</h3>${bloq || '<p class="vazio">Nenhum bloqueio.</p>'}
      <p class="nota" style="margin-top:12px">Antecedência mínima ${a.antecedencia_min} min · folga ${a.folga_min} min entre corridas · pedidos até ${esc(a.horizonte)}.</p>`;
    alvo.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async () => {
      if (!confirm('Retirar este bloqueio? O horário volta a aparecer livre na página.')) return;
      btn.disabled = true;
      const r = await fetch(`/api/chauffeur/bloqueios/${encodeURIComponent(btn.dataset.del)}`, { method: 'DELETE', headers: headers() });
      if (!r.ok) alert('Não retirou: ' + ((await r.json().catch(() => ({}))).error || r.status));
      await carregarAgenda();
    }));
  }
  async function carregarAgenda() {
    try { const r = await fetch('/api/chauffeur/agenda?dias=14', { headers: headers() }); S.agenda = r.ok ? await r.json() : null; } catch { S.agenda = null; }
    agenda();
  }
  $('#bloq-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target); const corpo = {};
    for (const [k, v] of f.entries()) if (String(v).trim()) corpo[k] = String(v).trim().toUpperCase().replace(/^(\d{1,2}:\d{2})\s*(AM|PM)$/, '$1 $2');
    if (corpo.motivo) corpo.motivo = f.get('motivo').trim();
    const r = await fetch('/api/chauffeur/bloqueios', { method: 'POST', headers: { 'content-type': 'application/json', ...headers() }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    $('#bloq-msg').textContent = r.ok ? `Bloqueado: ${j.data}${j.de ? ' ' + j.de + '–' + j.ate : ' (dia inteiro)'}.` : `Não bloqueou: ${j.error || r.status}`;
    if (r.ok) e.target.reset();
    await carregarAgenda();
  });

  // ---------------------------------------------------------------- Hoje (camada 1, 11/12): a operação do dia e a ficha do cliente
  const ACOES = { pedido: [['confirmado', 'Confirmar', 'pri'], ['orcado', 'Orçado', ''], ['perdido', 'Recusar', 'perigo']], orcado: [['confirmado', 'Confirmar', 'pri'], ['perdido', 'Recusar', 'perigo']], confirmado: [['feito', 'Feita', 'pri'], ['cancelado', 'Cancelar', 'perigo']], feito: [], perdido: [], cancelado: [] };
  const PERGUNTA = { perdido: 'Recusar este pedido? O cliente NÃO é avisado automaticamente: a Aria ou o Julien respondem a ele.', cancelado: 'Cancelar esta corrida confirmada? O cliente NÃO é avisado automaticamente.' };
  const pessoaLink = (p) => p.anonimizado_em ? '<i>apagado</i>' : `<button class="nome" type="button" data-ficha="${esc(p.codigo)}" title="Abrir a ficha do cliente">${esc(p.nome || '—')}</button>${p.whatsapp_mascarado ? `<small>${esc(p.whatsapp_mascarado)}</small>` : ''}`;
  const botoes = (p) => (ACOES[p.status] || []).map(([st, rot, cls]) => `<button class="btn mini ${cls}" type="button" data-status="${st}" data-codigo="${esc(p.codigo)}">${rot}</button>`).join('');
  const idiomaFlag = { fr: 'FR', en: 'EN', pt: 'PT' };
  function linhaCorrida(p, { parado = false } = {}) {
    return `<article class="corrida st-${esc(p.status)}${parado ? ' parada' : ''}" data-codigo="${esc(p.codigo)}">
      <div class="hora"><b>${esc(p.hora || '—')}</b><span>${parado ? esc(dataBr(p.data ? p.data + 'T12:00:00Z' : null)) : esc(p.produto_nome)}</span></div>
      <div class="quem">${pessoaLink(p)}<span class="meta">${parado ? esc(p.produto_nome) + ' · ' : ''}${p.pessoas ? p.pessoas + ' pess. · ' : ''}${p.idioma ? (idiomaFlag[p.idioma] || p.idioma) + ' · ' : ''}${esc(p.origem_nome)}${p.horas ? ` · ${p.horas} h` : ''}</span></div>
      <div class="rota">${p.partida ? esc(p.partida) : '<i>partida não informada</i>'}${p.destino ? ` → ${esc(p.destino)}` : ''}${p.recado ? `<small title="${esc(p.recado)}">“${esc(p.recado.slice(0, 90))}${p.recado.length > 90 ? '…' : ''}”</small>` : ''}</div>
      <div class="estado"><span class="pill st">${esc(RES[p.status] || p.status)}</span>${parado ? `<span class="pill bad">parado ${p.parado_min >= 60 ? Math.floor(p.parado_min / 60) + ' h' : p.parado_min + ' min'}</span>` : ''}<span class="valor">${eur(p.valor_cent)}</span></div>
      <div class="acoes">${botoes(p)}<code>${esc(p.codigo)}</code></div>
    </article>`;
  }
  function hoje() {
    const h = S.hoje; const alvo = $('#hoje-body'); alvo.className = '';
    if (!h) { alvo.innerHTML = '<p class="vazio">Não consegui ler o dia.</p>'; return; }
    const ehHoje = h.dia === h.hoje;
    $('#hoje-lede').textContent = `${ehHoje ? 'Hoje' : diaFr(h.dia)} · ${h.corridas.length} corrida(s) · ${h.a_responder} pedido(s) esperando resposta · ${h.amanha.total} amanhã (${h.amanha.confirmadas} confirmada(s)) · agora ${h.agora_paris} em Paris`;
    const prox = h.proxima ? `${h.proxima.hora} · ${esc(h.proxima.produto_nome)} · ${esc(h.proxima.nome || '')}${h.proxima.partida ? ' · ' + esc(h.proxima.partida) : ''}` : (ehHoje ? 'nada mais hoje' : '—');
    alvo.innerHTML = `
      <div class="kpis hoje-kpis">
        <div class="kpi destaque"><b>${h.proxima ? esc(h.proxima.hora) : '—'}</b><span>próxima corrida</span><span class="s">${prox}</span></div>
        <div class="kpi ${h.totais.por_responder ? 'atencao' : 'bom'}"><b>${n(h.totais.confirmadas + h.totais.feitas)}</b><span>confirmadas ou feitas</span><span class="s">${n(h.totais.por_responder)} do dia sem resposta · ${eur(h.totais.valor_confirmado_cent)} confirmados</span></div>
        <div class="kpi ${h.parados.length ? 'ruim' : 'bom'}"><b>${n(h.parados.length)}</b><span>pedidos parados</span><span class="s">mais de ${h.pendente_min} min sem resposta, de qualquer dia</span></div>
        <div class="kpi"><b>${n(h.amanha.total)}</b><span>amanhã</span><span class="s">${n(h.amanha.confirmadas)} confirmada(s) · ${esc(diaFr(h.amanha.dia))}</span></div>
      </div>
      ${h.bloqueios.length ? `<p class="aviso">Bloqueio neste dia: ${h.bloqueios.map((b) => esc(b.de ? `${b.de}–${b.ate}` : 'dia inteiro') + (b.motivo ? ` (${esc(b.motivo)})` : '')).join(' · ')}.</p>` : ''}
      ${h.parados.length ? `<h3 class="eyebrow ruim">Parados · responder agora</h3><div class="corridas">${h.parados.map((p) => linhaCorrida(p, { parado: true })).join('')}</div>` : ''}
      <h3 class="eyebrow">${ehHoje ? 'As corridas de hoje' : 'As corridas do dia'}</h3>
      ${h.corridas.length ? `<div class="corridas">${h.corridas.map((p) => linhaCorrida(p)).join('')}</div>` : '<p class="vazio">Nenhuma corrida neste dia.</p>'}
      ${h.encerradas.length ? `<p class="nota">Encerradas neste dia: ${h.encerradas.map((p) => `${esc(p.codigo)} (${esc(RES[p.status])})`).join(' · ')}.</p>` : ''}
      <p class="nota">Confirmar manda a confirmação ao cliente pela Meta quando o canal está ligado (uma vez). Recusar e Cancelar só mudam o status aqui: a resposta ao cliente é da Aria ou do Julien.</p>`;
    alvo.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => mudar(b.dataset.codigo, b.dataset.status, b)));
  }
  async function mudar(codigo, status, btn) {
    if (PERGUNTA[status] && !confirm(PERGUNTA[status])) return;
    if (btn) btn.disabled = true;
    try {
      const r = await fetch('/api/chauffeur/lead/resultado', { method: 'POST', headers: { 'content-type': 'application/json', ...headers() }, body: JSON.stringify({ codigo, resultado: status, por: 'painel' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast(`Não marcou ${codigo}: ${j.erro || j.error || r.status}`); return; }
      toast(status === 'confirmado' ? (j.cliente && j.cliente.enviado ? `${codigo} confirmada · cliente avisado` : `${codigo} confirmada${j.cliente && j.cliente.motivo ? ' · cliente não avisado: ' + j.cliente.motivo : ''}`) : `${codigo}: ${RES[status]}`);
      await Promise.all([carregarHoje(), carregar(true)]);
    } finally { if (btn) btn.disabled = false; }
  }
  async function carregarHoje() {
    const q = S.dia ? `?dia=${encodeURIComponent(S.dia)}` : '';
    try { const r = await fetch('/api/chauffeur/hoje' + q, { headers: headers() }); if (r.status === 401) return gate(true); S.hoje = r.ok ? await r.json() : null; } catch { S.hoje = null; }
    hoje();
  }
  let toastT = null;
  function toast(msg) { const t = $('#toast'); if (!t) return alert(msg); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); }
  // Ficha do cliente: abre num <dialog> a partir de qualquer nome clicável (Hoje e Pedidos).
  async function abrirFicha(codigo) {
    const d = $('#ficha'); const corpo = $('#ficha-body');
    corpo.innerHTML = '<p class="vazio">Lendo a ficha…</p>'; if (!d.open) d.showModal();
    const r = await fetch(`/api/chauffeur/cliente?codigo=${encodeURIComponent(codigo)}`, { headers: headers() });
    const f = await r.json().catch(() => ({}));
    if (!r.ok) { corpo.innerHTML = `<p class="vazio">${esc(f.error || 'ficha indisponível')}</p>`; return; }
    const c = f.cliente, s = f.resumo;
    corpo.innerHTML = `
      <header class="ficha-topo"><h2>${esc(c.nome || 'Cliente')}</h2><p>${c.whatsapp ? `<code>${esc(c.whatsapp)}</code> · ` : ''}${c.idioma ? `fala ${esc(idiomaFlag[c.idioma] || c.idioma)} · ` : ''}${c.origem_habitual ? `chega por ${esc(c.origem_habitual)}` : ''}${c.partida_habitual ? ` · costuma partir de ${esc(c.partida_habitual)}` : ''}</p></header>
      <div class="kpis ficha-kpis">
        <div class="kpi"><b>${n(s.corridas)}</b><span>corridas</span><span class="s">${n(s.feitas)} feitas · ${n(s.confirmadas)} confirmadas</span></div>
        <div class="kpi"><b>${eur(s.valor_feito_cent)}</b><span>já pagos em corridas feitas</span><span class="s">tabela aprovada em 16/11</span></div>
        <div class="kpi ${s.canceladas + s.perdidas ? 'atencao' : ''}"><b>${n(s.canceladas + s.perdidas)}</b><span>canceladas ou perdidas</span><span class="s">primeira ${esc(s.primeira)} · última ${esc(s.ultima)}</span></div>
      </div>
      ${s.produtos.length ? `<p class="nota">O que pede: ${s.produtos.map(esc).join(' · ')}.</p>` : ''}
      ${f.recados.length ? `<h3 class="eyebrow">Recados que deixou</h3><ul class="recados">${f.recados.map((x) => `<li><code>${esc(x.codigo)}</code> ${esc(x.data || '')} — “${esc(x.recado)}”</li>`).join('')}</ul>` : ''}
      <h3 class="eyebrow">Corridas</h3>
      <div class="scroll"><table class="ped"><thead><tr><th>Quando</th><th>Produto</th><th>Trajeto</th><th>Status</th><th>Valor</th><th>Código</th></tr></thead><tbody>
        ${f.corridas.map((r) => `<tr><td>${esc(r.data || dataBr(r.criado_em))}${r.hora ? ' ' + esc(r.hora) : ''}</td><td>${esc(r.produto_nome)}${r.pessoas ? ` · ${r.pessoas} pess.` : ''}</td><td>${esc(r.partida || '—')}${r.destino ? ' → ' + esc(r.destino) : ''}</td><td class="res-${esc(r.status)}">${esc(RES[r.status] || r.status)}</td><td>${eur(r.valor_cent)}</td><td class="cod">${esc(r.codigo)}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="nota">Leitura para quem está logado. Nada daqui é enviado ao cliente; a Aria só recebe o que a conversa pede.</p>`;
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ficha]'); if (b) abrirFicha(b.dataset.ficha); });
  $('#ficha-fechar').addEventListener('click', () => $('#ficha').close());
  $('#ficha').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $('#hoje-dia').addEventListener('change', (e) => { S.dia = e.target.value || null; carregarHoje(); });
  $('#hoje-volta').addEventListener('click', () => { S.dia = null; $('#hoje-dia').value = ''; carregarHoje(); });

  function render(s) {
    $('#live').dataset.s = 'ok'; $('#live-t').textContent = 'ao vivo';
    pulso(s); origem(s); produto(s); pedidos(s); links();
    $('#rodape').textContent = s.modo === 'banco'
      ? 'Reservas nas tabelas chauffeur_reservas do banco da plataforma. Status marcado à mão, pelo código; ✓ = Julien avisado pela Aria.'
      : 'Reservas no volume da Central (agents/wanted-chauffeur/reservas.jsonl) até a DDL chauffeur-reservas.sql rodar com a frase do fundador. Status marcado à mão, pelo código; ✓ = Julien avisado pela Aria.';
  }

  async function carregar(fresco) {
    if (S.carregando) return; S.carregando = true;
    try {
      const r = await fetch(`/api/chauffeur/leads?dias=${S.periodo}`, { headers: headers() });
      if (r.status === 401) return gate(true); // sem sessão: a Central Wanted manda ao login
      S.snap = await r.json();
      if (!S.links || fresco) { const l = await fetch('/api/chauffeur/links', { headers: headers() }); if (l.ok) S.links = await l.json(); }
      if (!S.agenda || fresco) carregarAgenda();
      if (!S.hoje || fresco) carregarHoje();
      gate(false); render(S.snap);
    } catch (e) { $('#live').dataset.s = 'erro'; $('#live-t').textContent = 'falha: ' + e.message; }
    finally { S.carregando = false; }
  }
  function gate(on) { if (on) location.href = '/login?volta=' + encodeURIComponent(location.pathname + location.hash); }
    $('#atualizar').addEventListener('click', () => carregar(true));
  $('#periodo').addEventListener('click', () => { S.periodo = S.periodo === 30 ? 7 : 30; $('#periodo').textContent = `${S.periodo} dias`; carregar(true); });
  document.querySelectorAll('#nav a').forEach((a) => a.addEventListener('click', () => { document.querySelectorAll('#nav a').forEach((x) => x.classList.toggle('on', x === a)); }));
  const obs = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting) { $('#topo-t').textContent = x.target.querySelector('h2').textContent; document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id)); } }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('.sec').forEach((s) => obs.observe(s));
  carregar(false);
  setInterval(() => { if (!document.hidden) { carregar(false); carregarHoje(); } }, 60_000);
})();
