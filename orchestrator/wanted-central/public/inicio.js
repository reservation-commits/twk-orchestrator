/* Central Wanted · Início como sala de comando.
   Lê as APIs que já existem (hoje, leads, redes, estudio/saude, sistema, instagram/leitura, agenda) e monta o cockpit:
   próxima corrida com contagem, números do dia, linha do dia, parados, pulso de 30 dias, produtos, Instagram, Studio,
   Sistema, amanhã e agenda. Atualiza sozinho a cada 60 s (anel no botão). Paleta de comandos: Ctrl+K ou « / ».
   Sem framework; sessão por cookie; 401 → /login. */
(() => {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v) => (v == null || Number.isNaN(Number(v)) ? '—' : Number(v).toLocaleString('pt-BR'));
  const eur = (cent) => (cent == null ? '—' : `${Math.round(cent / 100).toLocaleString('pt-BR')} €`);
  const plural = (q, um, muitos) => `${n(q)} ${q === 1 ? um : muitos}`;
  const PARIS = 'Europe/Paris';
  const REFRESH_S = 60;
  const reduzMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- rede
  async function api(caminho, init) {
    const r = await fetch(caminho, { ...(init || {}), headers: { 'x-requested-with': 'fetch', ...((init && init.headers) || {}) } });
    if (r.status === 401) { location.href = '/login?volta=' + encodeURIComponent(location.pathname); throw new Error('login'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 403 && j.trocar_senha) { location.href = '/login?trocar=1'; throw new Error('trocar'); }
    if (!r.ok) { const e = new Error(j.error || j.erro || `HTTP ${r.status}`); e.status = r.status; e.corpo = j; throw e; }
    return j;
  }
  const tenta = (p) => p.then((v) => ({ ok: true, v })).catch((e) => ({ ok: false, e }));

  let toastT; function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

  // ---------- hora de Paris
  function parisAgora() {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: PARIS, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' });
    const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { h: Number(p.hour) % 24, m: Number(p.minute), s: Number(p.second), data: `${p.year}-${p.month}-${p.day}` };
  }
  const horaAmPm = (h, m) => `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  function horaParaMin(txt) { const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(txt || '').trim()); if (!m) return null; let h = Number(m[1]) % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + Number(m[2]); }
  function diaLongo(iso) { const d = new Date(`${iso}T12:00:00Z`); return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(d); }
  function diaCurto(iso) { const d = new Date(`${iso}T12:00:00Z`); return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'short', day: 'numeric' }).format(d).replace('.', ''); }
  function somaDias(iso, k) { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
  function haQuanto(iso) { if (!iso) return '—'; const ms = Date.now() - Date.parse(iso); const m = Math.round(ms / 60000); if (m < 1) return 'agora'; if (m < 60) return `${m} min`; const h = Math.floor(m / 60); if (h < 24) return `${h} h ${m % 60} min`; return `${Math.floor(h / 24)} d`; }
  function horaDe(iso) { if (!iso) return '—'; const f = new Intl.DateTimeFormat('en-GB', { timeZone: PARIS, hour12: false, hour: '2-digit', minute: '2-digit' }); const [h, m] = f.format(new Date(iso)).split(':').map(Number); return horaAmPm(h % 24, m); }

  function relogio() {
    const p = parisAgora();
    $('#relogio').textContent = horaAmPm(p.h, p.m);
    $('#relogio-dia').textContent = diaLongo(p.data);
    const sauda = p.h < 6 ? 'Boa madrugada' : p.h < 12 ? 'Bom dia' : p.h < 19 ? 'Boa tarde' : 'Boa noite';
    const quem = estado.quem ? `, ${estado.quem.split(' ')[0]}` : '';
    $('#saudacao').textContent = `${sauda}${quem}.`;
    atualizaContagem();
  }

  // ---------- números com contagem
  function contaAte(el, alvo, fmt) {
    const fim = Number(alvo) || 0; fmt = fmt || n;
    if (reduzMovimento) { el.textContent = fmt(fim); return; }
    const ini = performance.now(); const dur = 700;
    const passo = (t) => { const k = Math.min(1, (t - ini) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(fim * e)); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }

  // ---------- estado
  const estado = { quem: null, hoje: null, leads: null, redes: null, studio: null, sistema: null, leitura: null, agenda: null, lidoEm: null, proxima: null };

  // ---------- hero: a próxima corrida
  const PRODUTO_COR = { 'Night Ride': 'var(--violet)', 'Game Night': 'var(--rose)', 'Soirée': 'var(--gold, #e3b04b)', 'Transfer': 'var(--ciel)', 'Mise à disposition': 'var(--bom)' };
  function montaHero(h) {
    const hero = $('#hero'); const corpo = $('#hero-corpo'); const pe = $('#hero-pe'); const chip = $('#hero-chip');
    const prox = h && h.proxima;
    estado.proxima = prox;
    hero.classList.toggle('livre', !prox);
    if (!prox) {
      $('#hero-eyebrow').textContent = h.dia === h.hoje ? 'Agora' : diaLongo(h.dia);
      const feitas = h.totais.feitas; const amanha = h.amanha;
      const titulo = feitas ? `Dia feito. ${plural(feitas, 'corrida concluída', 'corridas concluídas')}.` : (h.corridas.length ? 'Nada mais por hoje.' : 'Noite livre em Toulouse.');
      chip.className = 'chip'; chip.textContent = `${h.agora_paris} · Paris`;
      corpo.innerHTML = `<div><div class="hero-nome">${esc(titulo)}</div><div class="hero-meta">${amanha.total ? `<span>Amanhã: <b>${plural(amanha.total, 'corrida', 'corridas')}</b>, ${amanha.confirmadas} confirmada(s)</span>` : '<span>Amanhã ainda sem corrida marcada.</span>'}${h.a_responder ? `<span><b>${plural(h.a_responder, 'pedido', 'pedidos')}</b> esperando resposta</span>` : ''}</div></div>`;
      pe.innerHTML = `<a class="btn mini" href="/chauffeur#pedidos">Pedidos</a><a class="btn mini fantasma" href="/estudio#criar">Criar uma peça para hoje</a><span>O carro está disponível na página /ride.</span>`;
      return;
    }
    $('#hero-eyebrow').textContent = 'Próxima corrida';
    const s = prox.status; chip.className = `chip ${s === 'confirmado' ? 'bom' : 'atencao'}`; chip.textContent = s === 'confirmado' ? 'confirmada' : s === 'orcado' ? 'orçada · esperando o cliente' : 'pedido · esperando o Julien';
    const cor = PRODUTO_COR[prox.produto_nome] || 'var(--violet)';
    corpo.innerHTML = `<div><div class="hero-nome">${esc(prox.nome || 'Cliente')}</div><div class="hero-meta"><span class="produto" style="background:${cor};color:#14081f">${esc(prox.produto_nome || prox.produto)}</span><span><b>${esc(prox.hora)}</b></span>${prox.pessoas ? `<span>${plural(prox.pessoas, 'pessoa', 'pessoas')}</span>` : ''}${prox.partida ? `<span>de <b>${esc(prox.partida)}</b></span>` : ''}${prox.destino ? `<span>para <b>${esc(prox.destino)}</b></span>` : ''}<span><b>${eur(prox.valor_cent)}</b></span></div></div><div class="conta" id="conta"><b>—</b><small>para a partida</small></div>`;
    pe.innerHTML = `<span class="mono">${esc(prox.codigo)}</span>${prox.origem_nome ? `<span>· veio do ${esc(prox.origem_nome)}</span>` : ''}${prox.recado ? `<span>· « ${esc(prox.recado)} »</span>` : ''}<a class="btn mini" href="/chauffeur#pedidos">Abrir o pedido</a>`;
    atualizaContagem();
  }
  function atualizaContagem() {
    const el = $('#conta'); const prox = estado.proxima; if (!el || !prox) return;
    const p = parisAgora(); const alvo = horaParaMin(prox.hora); if (alvo == null) { el.firstElementChild.textContent = prox.hora; return; }
    let seg = (alvo * 60) - (p.h * 3600 + p.m * 60 + p.s);
    if (prox.data && prox.data > p.data) seg += 86400 * Math.round((Date.parse(prox.data) - Date.parse(p.data)) / 86400000);
    el.classList.toggle('breve', seg > 0 && seg <= 1800); el.classList.toggle('agora', seg <= 0);
    if (seg <= 0) { el.firstElementChild.textContent = 'agora'; el.lastElementChild.textContent = `partida às ${prox.hora}`; return; }
    const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    el.firstElementChild.textContent = h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${String(m).padStart(2, '0')}m` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    el.lastElementChild.textContent = `para a partida · ${prox.hora}`;
  }

  // ---------- KPIs do dia
  function montaKpis(h) {
    const k = (nome) => $(`.kpi[data-k="${nome}"]`);
    contaAte($('.kpi-n', k('confirmadas')), h.totais.confirmadas);
    $('.kpi-s', k('confirmadas')).textContent = h.totais.feitas ? `${plural(h.totais.feitas, 'já feita', 'já feitas')} · ${h.corridas.length} no dia` : (h.corridas.length ? `${h.corridas.length} no dia` : 'nenhuma corrida marcada para hoje');
    contaAte($('.kpi-n', k('valor')), Math.round(h.totais.valor_confirmado_cent / 100), (v) => `${n(v)} €`);
    $('.kpi-s', k('valor')).textContent = h.totais.valor_confirmado_cent ? 'confirmado e feito, tabela de 16/11' : 'nada confirmado ainda';
    contaAte($('.kpi-n', k('responder')), h.a_responder);
    k('responder').classList.toggle('alerta', h.a_responder > 0);
    $('.kpi-s', k('responder')).textContent = h.parados.length ? `${plural(h.parados.length, 'parado', 'parados')} há mais de ${h.pendente_min} min` : (h.a_responder ? 'nenhum passou do prazo' : 'caixa limpa');
  }

  // ---------- linha do dia
  function montaLinha(h) {
    const ol = $('#timeline'); const agoraMin = horaParaMin(h.agora_paris);
    $('#linha-s').textContent = h.dia === h.hoje ? `${diaLongo(h.dia)} · ${h.agora_paris}` : diaLongo(h.dia);
    const itens = [...h.corridas].sort((a, b) => (horaParaMin(a.hora) ?? 9e9) - (horaParaMin(b.hora) ?? 9e9));
    if (!itens.length) { ol.innerHTML = `<li class="vazio"><b>Nenhuma corrida hoje.</b><span>Quando um pedido for confirmado, ele aparece aqui na ordem da hora, com o cliente, o produto e o valor.</span><small>Os pedidos chegam pela página /ride e pelos links de cada rede.</small><a class="btn mini" href="/chauffeur#links">Ver os links por rede</a></li>`; return; }
    ol.innerHTML = itens.map((r) => { const min = horaParaMin(r.hora); const passado = min != null && agoraMin != null && min < agoraMin && r.status !== 'confirmado' ? ' passado' : (r.status === 'feito' ? ' passado' : ''); const prox = estado.proxima && estado.proxima.codigo === r.codigo ? ' proxima' : '';
      return `<li class="tl-item${passado}${prox}" data-s="${esc(r.status)}"><span class="tl-hora">${esc(r.hora || '—')}</span><span class="tl-ponto"></span><span><span class="tl-nome">${esc(r.nome || 'Cliente')}</span><span class="tl-sub">${esc(r.produto_nome || r.produto)}${r.pessoas ? ` · ${plural(r.pessoas, 'pessoa', 'pessoas')}` : ''}${r.partida ? ` · ${esc(r.partida)}` : ''}</span></span><span class="tl-valor">${eur(r.valor_cent)}<small>${esc(r.status)}</small></span></li>`; }).join('');
  }

  // ---------- parados
  function montaParados(h) {
    const ul = $('#parados-lista'); const chip = $('#parados-chip');
    const lista = h.parados || [];
    chip.className = `chip ${lista.length ? 'ruim vivo' : 'bom'}`; chip.innerHTML = lista.length ? `<i></i>${plural(lista.length, 'parado', 'parados')}` : 'nenhum parado';
    if (!lista.length) { ul.innerHTML = `<li class="vazio"><b>Nenhum pedido esperando.</b><span>Um pedido fica « parado » quando passa ${h.pendente_min} min sem o Julien marcar orçado ou confirmado. A Aria avisa o Márlon na hora.</span></li>`; return; }
    ul.innerHTML = lista.map((r) => { const min = Math.round((Date.now() - Date.parse(r.criado_em)) / 60000); return `<li class="pedido${min >= 120 ? ' urgente' : ''}"><b>${esc(r.nome || 'Cliente')} · ${esc(r.produto_nome || r.produto)}</b><span class="tempo">${min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`}</span><small>${esc(r.data || '')} ${esc(r.hora || '')} · ${esc(r.codigo)}${r.origem_nome ? ` · ${esc(r.origem_nome)}` : ''}</small></li>`; }).join('');
  }

  // ---------- pulso 30 dias
  function montaPulso(l) {
    const funil = $('#funil'); const origens = $('#origens'); const spark = $('#spark-pedidos');
    if (!l || !l.total) { funil.innerHTML = ''; origens.innerHTML = `<div class="vazio"><b>Ainda sem pedidos em 30 dias.</b><span>Assim que chegar o primeiro, este painel mostra de onde ele veio (Instagram, TikTok, site, hotel) e quantos viraram corrida.</span></div>`; spark.innerHTML = ''; return; }
    funil.innerHTML = `<div class="ck-degrau"><b>${n(l.total)}</b><small>pedidos</small><i style="width:100%"></i></div><div class="ck-degrau"><b>${n(l.viraram_corrida)}</b><small>viraram corrida</small><i style="width:${Math.max(6, Math.round(100 * l.viraram_corrida / l.total))}%"></i></div><div class="ck-taxa"><b>${n(l.taxa_conversao_pct)}%</b><small>conversão · ${eur(l.valor_confirmado_cent)} confirmados</small></div>`;
    const LETRA = { Instagram: 'I', TikTok: 'T', YouTube: 'Y', Twitch: 'W', Hotel: 'H', Site: 'S' };
    const pares = Object.entries(l.por_origem || {}).sort((a, b) => b[1] - a[1]); const max = Math.max(1, ...pares.map((p) => p[1]));
    origens.innerHTML = pares.map(([nome, q]) => `<div class="origem"><span class="letra" data-l="${esc(LETRA[nome] || nome[0])}">${esc(LETRA[nome] || nome[0])}</span><span class="barra"><span>${esc(nome)}<em class="mono">${Math.round(100 * q / l.total)}%</em></span><i><b style="width:${Math.round(100 * q / max)}%"></b></i></span><span class="n">${n(q)}</span></div>`).join('');
    // sparkline dos pedidos por dia, 30 dias preenchidos
    const hoje = parisAgora().data; const dias = []; for (let i = 29; i >= 0; i--) dias.push(somaDias(hoje, -i));
    const mapa = Object.fromEntries((l.por_dia || []).map((d) => [d.dia, d.n])); const serie = dias.map((d) => mapa[d] || 0); const top = Math.max(1, ...serie);
    const W = 300, H = 50; const pts = serie.map((v, i) => [i * (W / 29), H - (v / top) * (H - 6) - 3]);
    const linha = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const area = `${linha} L${W},${H} L0,${H} Z`;
    spark.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Pedidos por dia, 30 dias"><defs><linearGradient id="gs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff4fa3" stop-opacity=".45"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></linearGradient><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset=".6" stop-color="#ff4fa3"/><stop offset="1" stop-color="#6fd3ff"/></linearGradient></defs><path d="${area}" fill="url(#gs)" stroke="none"/><path d="${linha}" stroke="url(#gl)" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/><circle cx="${pts[29][0]}" cy="${pts[29][1]}" r="3" fill="#6fd3ff" stroke="none"/></svg><div class="leg"><b>${n(serie.slice(-7).reduce((a, b) => a + b, 0))}</b>pedidos<br>nos últimos 7 dias</div>`;
  }

  // ---------- produtos (donut)
  function montaDonut(l) {
    const wrap = $('#donut'); const dados = Object.entries((l && l.por_produto) || {}).sort((a, b) => b[1] - a[1]);
    const total = dados.reduce((t, d) => t + d[1], 0);
    if (!total) { wrap.innerHTML = `<div class="vazio"><b>Sem pedidos ainda.</b><span>Os cinco produtos da tabela: Transfer, Mise à disposition, Night Ride, Game Night e Soirée.</span></div>`; return; }
    const CORES = { 'Night Ride': '#8b5cf6', 'Game Night': '#ff4fa3', 'Soirée': '#e3b04b', 'Transfer': '#6fd3ff', 'Mise à disposition': '#5ef2b0' };
    const R = 60, r = 42, cx = 75, cy = 75; let ang = -Math.PI / 2; const fatias = [];
    for (const [nome, q] of dados) { const a2 = ang + (q / total) * Math.PI * 2 - 0.02; const grande = a2 - ang > Math.PI ? 1 : 0; const p = (a, rr) => `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`; fatias.push(`<path d="M${p(ang, R)} A${R},${R} 0 ${grande} 1 ${p(a2, R)} L${p(a2, r)} A${r},${r} 0 ${grande} 0 ${p(ang, r)} Z" fill="${CORES[nome] || '#9a8cbd'}" stroke="none"><title>${esc(nome)}: ${q}</title></path>`); ang = a2 + 0.02; }
    wrap.innerHTML = `<svg viewBox="0 0 150 150" role="img" aria-label="Pedidos por produto">${fatias.join('')}<text x="75" y="72" text-anchor="middle" class="centro">${n(total)}</text><text x="75" y="88" text-anchor="middle" class="centro-s">pedidos</text></svg><ul class="legenda">${dados.map(([nome, q]) => `<li><i style="background:${CORES[nome] || '#9a8cbd'}"></i><span>${esc(nome)}</span><b>${Math.round(100 * q / total)}%</b></li>`).join('')}</ul>`;
  }

  // ---------- instagram
  function montaInstagram(redes, leitura) {
    const corpo = $('#ig-corpo'); const chip = $('#ig-chip'); const btn = $('#ig-ler'); const btnT = $('#ig-ler-t');
    const ig = redes && redes.redes ? redes.redes.find((x) => x.id === 'instagram') : null;
    const rodando = leitura && leitura.rodando;
    btn.classList.toggle('lendo', !!rodando); btn.disabled = !!rodando || (ig && ig.situacao === 'falta_chave');
    btnT.textContent = rodando ? 'Lendo…' : (leitura && leitura.ultima && leitura.ultima.em ? `Ler agora · lido ${horaDe(leitura.ultima.em)}` : 'Ler agora');
    if (!ig || ig.situacao === 'falta_chave') { chip.className = 'chip ruim'; chip.textContent = 'sem chave'; corpo.innerHTML = `<div class="vazio"><b>A chave da Meta não está no ambiente.</b><span>Com IG_ACCESS_TOKEN e IG_USER_ID, o Olheiro lê a conta de hora em hora e os comentários a cada 5 min.</span><a class="btn mini" href="/sistema">Ver o que falta</a></div>`; return; }
    const r = (ig.estado && ig.estado.resumo) || {};
    if (r.seguidores == null) { chip.className = 'chip atencao'; chip.textContent = rodando ? 'lendo…' : 'sem leitura ainda'; corpo.innerHTML = `<div class="vazio"><b>Primeira leitura a caminho.</b><span>Seguidores, Reels dos últimos 30 dias e comentários esperando aparecem aqui depois da primeira leitura do Olheiro.</span><small>Automática de hora em hora, ou pelo botão « Ler agora ».</small></div>`; return; }
    chip.className = `chip ${rodando ? 'atencao vivo' : 'bom'}`; chip.innerHTML = rodando ? '<i></i>lendo' : 'ligada';
    const d7 = r.seguidores_7d; const delta = d7 == null ? '' : `<span class="delta ${d7 > 0 ? 'up' : d7 < 0 ? 'down' : 'flat'}">${d7 > 0 ? '▲' : d7 < 0 ? '▼' : '·'} ${n(Math.abs(d7))} em 7 dias</span>`;
    corpo.innerHTML = `<div class="ig-grande"><b id="ig-seg">0</b><small>seguidores</small>${delta}</div><div class="ig-mini"><div><b>${n(r.reels_30d ?? r.posts_30d)}</b><small>Reels · 30 dias</small></div><div><b>${n(r.mediana_views_reels_30d)}</b><small>vistas por Reel</small></div><div class="${r.comentarios_esperando ? 'alerta' : ''}"><b>${n(r.comentarios_esperando)}</b><small>comentários esperando${r.pedidos_reserva_esperando ? ` · ${r.pedidos_reserva_esperando} pedem reserva` : ''}</small></div></div><span class="fonte">Olheiro · lido ${horaDe(ig.estado.lida_em)} · há ${haQuanto(ig.estado.lida_em)}${ig.estado.chave_vence_em ? ` · chave vence ${esc(String(ig.estado.chave_vence_em).slice(0, 10))}` : ''}</span>`;
    contaAte($('#ig-seg'), r.seguidores);
  }
  async function lerInstagramAgora() {
    const btn = $('#ig-ler'); if (btn.disabled) return;
    btn.classList.add('lendo'); btn.disabled = true; $('#ig-ler-t').textContent = 'Lendo…';
    try { const r = await api('/api/instagram/ler', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); toast(r.mensagem || r.estado || 'Leitura iniciada'); }
    catch (e) { toast(e.corpo && (e.corpo.mensagem || e.corpo.erro) || e.message); btn.classList.remove('lendo'); btn.disabled = false; $('#ig-ler-t').textContent = 'Ler agora'; return; }
    const ini = Date.now(); const poll = async () => { if (Date.now() - ini > 180000) { btn.classList.remove('lendo'); btn.disabled = false; return; } try { const s = await api('/api/instagram/leitura'); if (s.rodando) { $('#ig-ler-t').textContent = `Lendo… ${Math.round((Date.now() - ini) / 1000)}s`; setTimeout(poll, 2000); return; } btn.classList.remove('lendo'); btn.disabled = false; await carregar(true); toast(s.ultima && s.ultima.exit === 0 ? 'Conta lida.' : (s.ultima && s.ultima.ultima_linha) || 'Leitura terminou.'); } catch { setTimeout(poll, 3000); } }; setTimeout(poll, 1500);
  }

  // ---------- studio
  function montaStudio(s) {
    const corpo = $('#studio-corpo'); const chip = $('#studio-chip');
    if (!s) { chip.className = 'chip'; chip.textContent = 'indisponível'; corpo.innerHTML = `<div class="vazio"><b>Studio não respondeu.</b></div>`; return; }
    const rodando = s.progresso && s.progresso.rodando;
    chip.className = `chip ${rodando ? 'atencao vivo' : s.ia_disponivel ? 'bom' : 'ruim'}`; chip.innerHTML = rodando ? '<i></i>gerando o pacote' : s.ia_disponivel ? `IA · ${esc(s.modelo || 'ligada')}` : 'IA desligada';
    const dia = s.ultimo ? `<div class="studio-dia"><b>${s.ultimo === s.hoje ? 'Pacote de hoje pronto' : `Último pacote: ${esc(diaCurto(s.ultimo))}`}</b><small>${s.dias ? `${plural(s.dias, 'dia', 'dias')} de pacotes` : ''}</small></div>` : `<div class="vazio"><b>Nenhum pacote ainda.</b><span>Cada manhã o Studio prepara 3 Reels medidos, legenda e capa. Também dá para gerar agora pelo botão.</span></div>`;
    const linhas = [[`Rotina diária`, s.rotina_ligada ? 'ligada' : 'desligada'], [`Aviso ao Julien`, s.aviso_ligado ? 'ligado' : 'desligado'], [`Olheiro já leu a conta`, s.olheiro_leu ? 'sim' : 'ainda não'], [`Skill em dia`, s.skill_em_dia ? 'sim' : 'desatualizada']];
    corpo.innerHTML = `${dia}${rodando ? '<div class="ck-progresso"><i></i></div>' : ''}<ul class="studio-linhas">${linhas.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>${(s.falta || []).length ? `<small class="fonte" style="color:var(--mudo);font-size:11.5px">Para ligar: ${esc(s.falta.map((f) => f.split(' (')[0]).join(' · '))}</small>` : ''}`;
  }

  // ---------- sistema
  function montaSistema(s) {
    const ul = $('#sistema-lista'); const chip = $('#sistema-chip');
    if (!s) { chip.className = 'chip ruim'; chip.textContent = 'sem resposta'; ul.innerHTML = ''; return; }
    const ok = (txt) => /^(on|ok|ligad|login|chave|arquivo|banco)/i.test(String(txt));
    const r = s.rotinas || {};
    const itens = [
      ['Rotinas diárias (9:00 AM)', r.ligado ? (r.ok === false ? 'ruim' : r.ultima ? 'ok' : 'atencao') : 'ruim', r.ligado ? (r.ultima ? `última ${esc(r.ultima)}${r.ok === false ? ' · falhou' : ''}` : 'ainda não rodou') : 'desligadas'],
      ['Aviso ao Julien pela Aria', ok(s.wanted_chauffeur && s.wanted_chauffeur.aviso_julien) ? 'ok' : 'atencao', String((s.wanted_chauffeur && s.wanted_chauffeur.aviso_julien) || '—').split(' (')[0]],
      ['Confirmação ao cliente (Meta)', ok(s.wanted_chauffeur && s.wanted_chauffeur.cliente) && !/mas sem/.test(s.wanted_chauffeur.cliente) ? 'ok' : 'atencao', String((s.wanted_chauffeur && s.wanted_chauffeur.cliente) || '—').split(' (')[0].replace(', mas sem', ' · sem')],
      ['Relato ao MAESTRO', ok(s.relato_maestro) ? 'ok' : 'atencao', String(s.relato_maestro || '—').split(' (')[0]],
      ['Volume do estado', s.state_writable === 'ok' ? 'ok' : 'ruim', s.volume_montado === false ? 'sem volume!' : s.state_writable === 'ok' ? 'gravável' : String(s.state_writable)],
      ['Ações que precisam de uma pessoa', (s.acoes && s.acoes.abertas) ? 'atencao' : 'ok', (s.acoes && s.acoes.abertas) ? plural(s.acoes.abertas, 'aberta', 'abertas') : 'nenhuma'],
    ];
    const ruins = itens.filter((i) => i[1] === 'ruim').length; const aten = itens.filter((i) => i[1] === 'atencao').length;
    chip.className = `chip ${ruins ? 'ruim' : aten ? 'atencao' : 'bom'}`; chip.textContent = ruins ? `${ruins} com problema` : aten ? `${aten} para ligar` : 'tudo ligado';
    ul.innerHTML = itens.map(([k, st, v]) => `<li data-s="${st}"><i></i><span>${esc(k)}</span><small>${esc(v)}</small></li>`).join('') + ((s.faltam || []).length ? `<li data-s="atencao"><i></i><span>Variáveis faltando</span><small>${esc(s.faltam.slice(0, 2).join(', '))}${s.faltam.length > 2 ? ` +${s.faltam.length - 2}` : ''}</small></li>` : '');
  }

  // ---------- amanhã e agenda de 14 dias
  function montaAmanha(h, agenda) {
    const corpo = $('#amanha-corpo'); const grade = $('#agenda-14');
    $('#amanha-s').textContent = diaLongo(h.amanha.dia);
    corpo.innerHTML = h.amanha.total ? `<div class="amanha-grande"><b>${n(h.amanha.total)}</b><span>${h.amanha.total === 1 ? 'corrida' : 'corridas'} · ${h.amanha.confirmadas} confirmada(s)</span></div>` : `<div class="amanha-grande"><b>0</b><span>corridas amanhã · o dia está aberto na /ride</span></div>`;
    const hoje = h.hoje; const dias = []; for (let i = 0; i < 14; i++) dias.push(somaDias(hoje, i));
    const ocup = new Set(); const bloq = new Set();
    if (agenda) { for (const d of (agenda.dias || agenda.ocupacao || [])) { const dia = d.dia || d.data; if (!dia) continue; const nc = Array.isArray(d.corridas) ? d.corridas.length : Number(d.corridas || 0); if ((Array.isArray(d.ocupado) && d.ocupado.length) || nc > 0) ocup.add(dia); if (d.fechado || d.bloqueado) bloq.add(dia); } for (const b of (agenda.bloqueios || [])) { const de = b.data || b.de; const ate = b.ate_data || b.ate || de; if (!de) continue; for (let d = de; d <= ate; d = somaDias(d, 1)) bloq.add(d); } }
    for (const b of (h.bloqueios || [])) { const de = b.data; const ate = b.ate_data || de; if (!de) continue; for (let d = de; d <= ate; d = somaDias(d, 1)) bloq.add(d); }
    if (h.amanha.total) ocup.add(h.amanha.dia); if (h.corridas.length) ocup.add(hoje);
    grade.innerHTML = dias.map((d) => { const dt = new Date(`${d}T12:00:00Z`); const fds = [0, 6].includes(dt.getUTCDay()); return `<span class="dia${d === hoje ? ' hoje' : ''}${ocup.has(d) ? ' com' : ''}${bloq.has(d) ? ' bloq' : ''}${fds ? ' fds' : ''}" title="${esc(diaLongo(d))}"><i></i>${dt.getUTCDate()}</span>`; }).join('') + `<span class="agenda-leg" style="grid-column:1/-1"><span><i style="background:linear-gradient(135deg,var(--violet),var(--rose))"></i>com corrida</span><span><i style="background:repeating-linear-gradient(45deg,rgba(255,107,122,.5) 0 3px,transparent 3px 6px)"></i>bloqueado</span><span><i style="border:1px solid var(--ciel)"></i>hoje</span></span>`;
  }

  // ---------- barra de estado
  function montaBarra(s, redes, leitura, studio) {
    const itens = $$('.estado-item'); const set = (i, st, txt) => { itens[i].dataset.s = st; $('small', itens[i]).textContent = txt; };
    const aj = s && s.wanted_chauffeur && s.wanted_chauffeur.aviso_julien; set(0, /^on/.test(String(aj)) ? 'ok' : 'atencao', /^on/.test(String(aj)) ? 'avisa o Julien' : 'sem aviso');
    const ig = redes && redes.redes && redes.redes.find((x) => x.id === 'instagram');
    set(1, leitura && leitura.rodando ? 'rodando' : ig && ig.situacao === 'ligada' ? 'ok' : ig && ig.situacao === 'ligada_sem_leitura' ? 'atencao' : 'ruim', leitura && leitura.rodando ? 'lendo a conta' : ig && ig.estado && ig.estado.lida_em ? `lido há ${haQuanto(ig.estado.lida_em)}` : 'sem leitura');
    set(2, ig && ig.situacao !== 'falta_chave' ? (ig.estado && ig.estado.chave_vence_em && (Date.parse(ig.estado.chave_vence_em) - Date.now()) < 7 * 86400000 ? 'atencao' : 'ok') : 'ruim', ig && ig.situacao !== 'falta_chave' ? (ig.estado && ig.estado.chave_vence_em ? `vence ${String(ig.estado.chave_vence_em).slice(0, 10)}` : 'válida') : 'ausente');
    const r = s && s.rotinas; set(3, r && r.ligado ? (r.ok === false ? 'ruim' : 'ok') : 'ruim', r && r.ligado ? (r.ultima ? `última ${r.ultima.slice(5)}` : 'ligadas') : 'desligadas');
    set(4, studio && studio.ia_disponivel ? 'ok' : 'ruim', studio && studio.ia_disponivel ? (studio.modelo || 'ligada') : 'desligada');
  }

  // ---------- carregamento
  let refreshT, anelT, restante = REFRESH_S; let carregando = false;
  function anel() { const c = $('#anel-prog'); const k = restante / REFRESH_S; c.style.strokeDashoffset = String(97.4 * k); $('#atualizar-t').textContent = carregando ? 'lendo…' : `${restante}s`; }
  async function carregar(silencioso) {
    if (carregando) return; carregando = true; $('#atualizar').classList.add('lendo'); anel();
    try {
      const eu = await api('/api/eu'); if (!eu.usuario) { location.href = '/login'; return; }
      estado.quem = eu.usuario.nome; $('#quem').textContent = eu.usuario.nome; $('#quem-ini').textContent = eu.usuario.nome.slice(0, 1).toUpperCase(); $('#build').textContent = `Central Wanted ${(eu.build || '').split('-')[0]}`;
      $('#rodape').textContent = `Central Wanted ${eu.build || ''} · ${eu.endereco_publico || location.origin} · atualização automática a cada ${REFRESH_S} s`;
    } catch (e) { carregando = false; return; }
    const [hoje, leads, redes, studio, sistema, leitura, agenda] = await Promise.all([
      tenta(api('/api/chauffeur/hoje')), tenta(api('/api/chauffeur/leads?dias=30')), tenta(api('/api/redes')), tenta(api('/api/estudio/saude')), tenta(api('/api/sistema')), tenta(api('/api/instagram/leitura')), tenta(api('/api/chauffeur/agenda?dias=14')),
    ]);
    if (leads.ok) estado.leads = leads.v;
    if (hoje.ok) { estado.hoje = hoje.v; montaHero(hoje.v); montaKpis(hoje.v); montaLinha(hoje.v); montaParados(hoje.v); montaAmanha(hoje.v, agenda.ok ? agenda.v : null); $('#topo-s').textContent = `${diaLongo(hoje.v.hoje)} · ${plural(hoje.v.corridas.length, 'corrida hoje', 'corridas hoje')} · ${plural(hoje.v.a_responder, 'pedido a responder', 'pedidos a responder')}`; }
    else { $('#hero-corpo').innerHTML = `<div class="vazio"><b>Não consegui ler o dia.</b><span>${esc(hoje.e.message)}</span></div>`; $('#topo-s').textContent = 'A operação do dia não respondeu.'; }
    montaPulso(leads.ok ? leads.v : null); montaDonut(leads.ok ? leads.v : null);
    montaInstagram(redes.ok ? redes.v : null, leitura.ok ? leitura.v : null);
    montaStudio(studio.ok ? studio.v : null); montaSistema(sistema.ok ? sistema.v : null);
    montaBarra(sistema.ok ? sistema.v : null, redes.ok ? redes.v : null, leitura.ok ? leitura.v : null, studio.ok ? studio.v : null);
    estado.lidoEm = Date.now(); $('#agora').textContent = `atualizado ${horaAmPm(parisAgora().h, parisAgora().m)}`;
    carregando = false; $('#atualizar').classList.remove('lendo'); restante = REFRESH_S; anel();
    if (!silencioso && document.visibilityState === 'visible') { /* sem toast no primeiro carregamento */ }
  }
  function agendar() { clearInterval(anelT); anelT = setInterval(() => { if (document.visibilityState !== 'visible') return; restante -= 1; if (restante <= 0) { restante = REFRESH_S; carregar(true); } anel(); }, 1000); }

  // ---------- paleta de comandos
  const AREAS = [
    { t: 'Início', s: 'a sala de comando', href: '/', k: 'g i', ic: 'I' },
    { t: 'Hoje · Corridas e pedidos', s: 'a operação do dia, a agenda e os bloqueios', href: '/chauffeur', k: 'g h', ic: 'H' },
    { t: 'Pedidos', s: 'todos os pedidos, com status por código', href: '/chauffeur#pedidos', ic: 'P' },
    { t: 'Agenda · bloquear um dia', s: 'folga, garagem, viagem: o cliente vê « indisponible »', href: '/chauffeur#agenda', ic: 'A' },
    { t: 'Studio', s: 'o pacote do dia, Criar, Laboratório, Desempenho', href: '/estudio', k: 'g s', ic: 'S' },
    { t: 'Studio · Criar uma peça', s: 'Reel, post, carrossel ou story com fotos reais', href: '/estudio#criar', ic: 'C' },
    { t: 'Studio · Desempenho', s: 'seguidores e pedidos por roteiro', href: '/estudio#desempenho', ic: 'D' },
    { t: 'Redes', s: 'Instagram pela API oficial e as próximas redes', href: '/redes', k: 'g r', ic: 'R' },
    { t: 'Sistema', s: 'rotinas, ambiente, ações que precisam de uma pessoa', href: '/sistema', k: 'g t', ic: 'T' },
    { t: 'Ler a conta do Instagram agora', s: 'pede ao Olheiro uma leitura imediata', acao: 'ler', ic: '↻' },
    { t: 'Atualizar o cockpit', s: 'relê todas as áreas', acao: 'atualizar', ic: 'r' },
  ];
  const dlg = $('#busca'); const inp = $('#busca-input'); const lista = $('#busca-lista'); let sel = 0; let buscaT; let resultados = [];
  function abrirBusca() { if (dlg.open) return; dlg.showModal(); inp.value = ''; montaBusca(''); setTimeout(() => inp.focus(), 30); }
  function montaBusca(q, clientes) {
    const qq = q.trim().toLowerCase(); const areas = AREAS.filter((a) => !qq || `${a.t} ${a.s}`.toLowerCase().includes(qq));
    resultados = [];
    let html = '';
    if (clientes && clientes.length) { html += `<li class="grupo">Clientes e pedidos</li>`; for (const c of clientes) { resultados.push({ href: `/chauffeur#pedidos`, cliente: c }); html += `<li data-i="${resultados.length - 1}"><span class="ic">${esc((c.nome || '?').slice(0, 1).toUpperCase())}</span><span><b>${esc(c.nome || 'Cliente')}${c.codigo ? ` · <span class="mono">${esc(c.codigo)}</span>` : ''}</b><small>${esc([c.produto_nome, c.data, c.hora, c.status, c.whatsapp_mascarado].filter(Boolean).join(' · '))}</small></span><kbd>↵</kbd></li>`; } }
    if (areas.length) { html += `<li class="grupo">Ir para</li>`; for (const a of areas) { resultados.push(a); html += `<li data-i="${resultados.length - 1}"><span class="ic">${esc(a.ic)}</span><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span>${a.k ? `<kbd>${esc(a.k)}</kbd>` : ''}</li>`; } }
    if (!resultados.length) html = `<li class="grupo">Nada encontrado para « ${esc(q)} ». Tente o nome do cliente ou o código WTD-…</li>`;
    lista.innerHTML = html; sel = 0; marcaSel();
  }
  function marcaSel() { const itens = $$('li[data-i]', lista); itens.forEach((li, i) => li.classList.toggle('on', i === sel)); const on = itens[sel]; if (on) on.scrollIntoView({ block: 'nearest' }); }
  function executa(r) { if (!r) return; dlg.close(); if (r.acao === 'ler') { lerInstagramAgora(); return; } if (r.acao === 'atualizar') { carregar(true); toast('Atualizando…'); return; } location.href = r.href; }
  inp.addEventListener('input', () => { const q = inp.value; const qq = q.trim().toLowerCase(); clearTimeout(buscaT);
    const locais = qq.length >= 2 && estado.leads && estado.leads.pedidos ? estado.leads.pedidos.filter((c) => `${c.nome || ''} ${c.codigo || ''} ${c.partida || ''}`.toLowerCase().includes(qq)).slice(0, 6) : [];
    montaBusca(q, locais);
    if (!/^wtd-[a-z]-[a-z0-9]{3,}$/i.test(qq) || locais.length) return;
    buscaT = setTimeout(async () => { try { const r = await api(`/api/chauffeur/cliente?codigo=${encodeURIComponent(qq.toUpperCase())}`); const achados = (r.corridas || []).slice(0, 6).map((c) => ({ ...c, nome: c.nome || (r.cliente && r.cliente.nome) })); if (inp.value === q && achados.length) montaBusca(q, achados); } catch { /* código desconhecido */ } }, 200); });
  inp.addEventListener('keydown', (e) => { const itens = $$('li[data-i]', lista); if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(itens.length - 1, sel + 1); marcaSel(); } else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); marcaSel(); } else if (e.key === 'Enter') { e.preventDefault(); executa(resultados[Number((itens[sel] || {}).dataset?.i)]); } });
  lista.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) executa(resultados[Number(li.dataset.i)]); });
  $('#busca-form').addEventListener('submit', (e) => e.preventDefault());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  $('#abrir-busca').addEventListener('click', abrirBusca);

  // atalhos: Ctrl/Cmd+K ou « / » abre a busca; « g » + letra vai a uma área; « r » atualiza
  let gPend = false, gT;
  document.addEventListener('keydown', (e) => {
    const emCampo = /^(input|textarea|select)$/i.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirBusca(); return; }
    if (emCampo || dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); abrirBusca(); return; }
    if (e.key === 'r') { carregar(true); toast('Atualizando…'); return; }
    if (gPend) { gPend = false; clearTimeout(gT); const a = $(`.rail nav a[data-tecla="${e.key.toLowerCase()}"]`); if (a) { e.preventDefault(); location.href = a.getAttribute('href'); } return; }
    if (e.key === 'g') { gPend = true; clearTimeout(gT); gT = setTimeout(() => { gPend = false; }, 900); }
  });

  $('#atualizar').addEventListener('click', () => { carregar(true); });
  $('#ig-ler').addEventListener('click', lerInstagramAgora);
  $('#sair').addEventListener('click', async () => { try { await api('/api/logout', { method: 'POST' }); } catch { /* já saiu */ } location.href = '/login'; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && estado.lidoEm && Date.now() - estado.lidoEm > 30000) carregar(true); });

  relogio(); setInterval(relogio, 1000);
  carregar().then(agendar);
})();
