/* Studio · Wanted Chauffeur — painel da Central (sem framework).
   Lê /api/estudio/*; toda medida vem do servidor (a mesma ferramenta da skill), nada é calculado "de olho" aqui. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = { token: '', rota: 'hoje', saude: null, dias: [], dia: null, dados: null, sel: null, aba: 'roteiro', rascunho: null, medida: null, sujo: false, formulas: null, controles: null, player: null, minis: [], labTexto: '', iaGanchos: null, quadro: null, timerProg: 0, timerMedir: 0, periodo: 30, leitura: null, rotinas: null, timerLeitura: 0, timerEstado: 0, estadoEm: null };
  try { S.labTexto = localStorage.getItem('wc_lab') || ''; } catch { /* armazenamento bloqueado */ }
  try { const p = Number(localStorage.getItem('wc_periodo')); if ([7, 30, 90].includes(p)) S.periodo = p; } catch { /* sem armazenamento */ }

  const STATUS = { a_filmer: 'A filmar', filme: 'Filmado', publie: 'Publicado', ecarte: 'Descartado' };
  const PILAR = { entree: 'A entrada', nuit: 'O carro à noite', 'a-bord': 'A bordo', coulisses: 'Bastidores', toulouse: 'A noite em Toulouse' };
  const TITULOS = { criar: 'Criar uma peça', hoje: 'Pacote do dia', lab: 'Laboratório de ganchos', radar: 'Radar', desempenho: 'Desempenho', arquivo: 'Arquivo', sistema: 'Sistema' };
  const SUBTITULOS = { criar: 'Post, carrossel, story ou Reel prontos para publicar', hoje: 'Os 3 Reels do dia e a bancada de edição', lab: 'Mede ganchos e legendas na hora, sem IA', radar: 'O que dá para surfar nos próximos 21 dias', desempenho: 'Seguidores, vistas e o que cada roteiro rendeu', arquivo: 'Todos os pacotes já escritos', sistema: 'O que está ligado, o que falta e as últimas rodadas' };
  const ETAPAS = [['veille', 'Pesquisa na web'], ['escrita', 'Escrita'], ['medida', 'Medida'], ['correcao', 'Correção'], ['pronto', 'Pronto']];
  const cor = (n) => (n == null ? 'var(--mudo)' : n >= 75 ? 'var(--bom)' : n >= 50 ? 'var(--atencao)' : 'var(--ruim)');
  const veredito = (n) => (n == null ? 'SEM VOZ' : n >= 75 ? 'FORTE' : n >= 50 ? 'CORRETO' : 'FRACO');
  const diaLongo = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(window.WCIdioma.locale(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/-/g, '‑');
  const diaCurto = (d) => { const s = new Date(`${d}T12:00:00Z`).toLocaleDateString(window.WCIdioma.locale(), { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'UTC' }).replace(/\./g, ''); return s.charAt(0).toUpperCase() + s.slice(1); };
  const quando = (iso) => (iso ? new Date(iso).toLocaleString(window.WCIdioma.locale(), { day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/Paris' }) : '—');
  // hora de Paris em AM/PM (regra da casa: sempre AM/PM onde o Julien lê); se for de outro dia, vai com o dia
  const hora = (iso) => { if (!iso) return '—'; const d = new Date(iso); const f = { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/Paris' }; const hojeP = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); const diaP = d.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); return diaP === hojeP ? d.toLocaleTimeString('en-US', f) : `${d.toLocaleDateString(window.WCIdioma.locale(), { day: '2-digit', month: '2-digit', timeZone: 'Europe/Paris' })} ${d.toLocaleTimeString('en-US', f)}`; };
  const ddmm = (dia) => (dia ? `${String(dia).slice(8, 10)}/${String(dia).slice(5, 7)}` : '—');
  const hojeParis = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  const diaMenos = (dias) => new Date(Date.now() - dias * 86400000).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  const n = (v) => (v == null ? '—' : Number(v).toLocaleString(window.WCIdioma.locale()));
  const sinal = (v) => (v == null ? '—' : `${v > 0 ? '+' : ''}${n(v)}`);
  const seg = (v) => String(v).replace('.', ',');
  const formulaNome = (id) => { const f = (S.formulas || []).find((x) => x.id === id); return f ? f.nom : id || '—'; };

  // ------------------------------------------------------------------ utilidades
  async function api(caminho, { method = 'GET', body } = {}) {
    const r = await fetch(caminho, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) { portao(true); const e = new Error('chave da Central'); e.status = 401; throw e; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || `HTTP ${r.status}`); e.status = r.status; e.dados = j; throw e; }
    return j;
  }
  let tToast = 0;
  function toast(msg, ruim = false) { const t = $('#toast'); t.textContent = msg; t.className = `toast on${ruim ? ' ruim' : ''}`; clearTimeout(tToast); tToast = setTimeout(() => { t.className = 'toast'; }, ruim ? 5200 : 2600); }
  async function copiar(texto, ok = 'Copiado') {
    try { await navigator.clipboard.writeText(texto); toast(ok); }
    catch { const ta = document.createElement('textarea'); ta.value = texto; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(ok); } catch { toast('Não consegui copiar: selecione o texto à mão', true); } ta.remove(); }
  }
  function portao(on) { if (on) location.href = '/login?volta=' + encodeURIComponent(location.pathname + location.hash); } // sessão por cookie: sem ela, a Central Wanted manda ao login
  function anel(nota, grande = false) {
    const C = 163.36; const off = nota == null ? C : C * (1 - Math.max(0, Math.min(100, nota)) / 100);
    return `<div class="anel${grande ? ' g' : ''}" style="--c:${cor(nota)}" title="nota do gancho, de 0 a 100"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="tr" cx="30" cy="30" r="26"/><circle class="va" cx="30" cy="30" r="26" stroke-dasharray="${C}" stroke-dashoffset="${off}"/></svg><b>${nota == null ? '—' : nota}</b></div>`;
  }
  const medidaDe = (id) => ((S.dados && S.dados.pacote._verificacao && S.dados.pacote._verificacao.medidas) || {})[id] || {};
  const problemasDe = (id) => ((S.dados && S.dados.pacote._verificacao && S.dados.pacote._verificacao.problemas) || []).filter((p) => p.reel === id);
  const reelDe = (id) => (S.dados.pacote.reels || []).find((r) => r.id === id);
  const estadoDe = (id) => (S.dados.estado[id] || { status: 'a_filmer' });

  // ------------------------------------------------------------------ cabeçalho, rotas, progresso
  function pintarTopo() {
    $('#topo-t').textContent = TITULOS[S.rota] || ''; $('#topo-s').textContent = SUBTITULOS[S.rota] || '';
    $$('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === S.rota));
    const comDia = S.rota === 'hoje' && S.dia; $('#dia-nav').hidden = !comDia; $('#btn-link').hidden = !(S.rota === 'hoje' && S.dados);
    if (comDia) { const i = S.dias.findIndex((d) => d.dia === S.dia); $('#dia-t').textContent = diaCurto(S.dia); $('#dia-s').textContent = S.saude && S.dia === S.saude.hoje ? 'hoje' : S.saude && S.dia > S.saude.hoje ? 'para publicar' : 'arquivo'; $('#dia-ant').disabled = i < 0 || i >= S.dias.length - 1; $('#dia-prox').disabled = i <= 0; }
    $('#btn-gerar').disabled = !!(S.saude && S.saude.progresso && S.saude.progresso.rodando);
    $('#btn-gerar').hidden = S.rota === 'desempenho' || S.rota === 'sistema';
    $('#periodo').hidden = S.rota !== 'desempenho'; $$('#periodo button').forEach((b) => b.classList.toggle('on', Number(b.dataset.periodo) === S.periodo));
    $('#btn-ler').hidden = S.rota !== 'desempenho';
    pintarBotaoLer();
  }
  /** « Ler agora » no cabeçalho: mostra a hora da última leitura; vira « Lendo… » com o tempo decorrido enquanto o Olheiro roda. */
  function pintarBotaoLer() {
    const b = $('#btn-ler'); const t = $('#btn-ler-t'); const L = S.leitura;
    if (!L || !L.ligado) { b.classList.remove('lendo'); b.disabled = true; t.textContent = 'Olheiro desligado'; b.title = 'Falta IG_ACCESS_TOKEN no EasyPanel: veja Sistema'; return; }
    if (L.rodando) { b.classList.add('lendo'); b.disabled = true; const s = L.inicio ? Math.max(0, Math.round((Date.now() - Date.parse(L.inicio)) / 1000)) : 0; t.textContent = `Lendo… ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; b.title = 'A leitura leva de 2 a 4 minutos; a página se atualiza sozinha'; return; }
    b.classList.remove('lendo'); b.disabled = false;
    const lida = (L.ultima && L.ultima.situacao === 'concluida' && L.ultima.em) || L.resumo_em;
    t.textContent = lida ? `Ler agora · lido ${hora(lida)}` : 'Ler agora';
    b.title = L.proxima_automatica_em ? `Próxima leitura automática às ${hora(L.proxima_automatica_em)}` : 'Pede ao Olheiro uma leitura da conta agora';
  }
  // ---- barra de estado do sistema: IA · Olheiro · chave da Meta · rotina diária (lida a cada 60 s e durante a leitura)
  async function carregarEstado() {
    const [leitura, rot] = await Promise.all([api('/api/instagram/leitura').catch(() => null), api('/api/rotinas').catch(() => null)]);
    if (leitura) S.leitura = leitura; if (rot) S.rotinas = rot; S.estadoEm = new Date().toISOString();
    pintarEstado(); pintarBotaoLer();
    clearTimeout(S.timerEstado); S.timerEstado = setTimeout(carregarEstado, 60_000);
  }
  function pintarEstado() {
    const el = $('#barra-estado'); const s = S.saude; const L = S.leitura; const R = S.rotinas && S.rotinas.saude;
    const item = (st, nome, valor, href, title) => `<a class="estado-item" data-s="${st}" href="${href || '#sistema'}" ${title ? `title="${esc(title)}"` : ''}><i></i><b>${esc(nome)}</b><small>·</small><span>${valor}</span></a>`;
    const itens = [];
    itens.push(s ? (s.ia_disponivel ? item('ok', 'IA', esc(String(s.modelo || '').replace('claude-', '')), '#sistema', 'Modelo que escreve as peças') : item('atencao', 'IA', 'sem chave', '#sistema', 'Falta ANTHROPIC_API_KEY no EasyPanel')) : item('?', 'IA', '…'));
    if (!L) itens.push(item('?', 'Olheiro', '…'));
    else if (!L.ligado) itens.push(item('atencao', 'Olheiro', 'desligado', '#sistema', 'Falta IG_ACCESS_TOKEN: nada é lido da conta'));
    else if (L.rodando) itens.push(item('rodando', 'Olheiro', `lendo a conta desde ${hora(L.inicio)}`, '#desempenho', 'Leitura em curso: leva de 2 a 4 minutos'));
    else if (L.ultima && L.ultima.situacao === 'falhou') itens.push(item('ruim', 'Olheiro', `falhou ${hora(L.ultima.em)}`, '#sistema', `Motivo: ${L.ultima.motivo || 'ver o log em Sistema'}`));
    else if (L.ultima && L.ultima.situacao === 'sem_credencial') itens.push(item('ruim', 'Olheiro', `chave recusada ${hora(L.ultima.em)}`, '#sistema', `A Meta recusou a chave: ${L.ultima.motivo || ''}. Renovar com renovar-chave.js e trocar IG_ACCESS_TOKEN no EasyPanel.`));
    else if (L.ultima || L.resumo_em) itens.push(item('ok', 'Olheiro', `lido ${hora((L.ultima && L.ultima.em) || L.resumo_em)}`, '#desempenho', L.proxima_automatica_em ? `Próxima leitura automática às ${hora(L.proxima_automatica_em)}` : ''));
    else itens.push(item('atencao', 'Olheiro', L.proxima_automatica_em ? `1ª leitura às ${hora(L.proxima_automatica_em)}` : 'sem leitura ainda', '#desempenho', 'Ainda não leu a conta nesta Central'));
    if (L) {
      if (!L.ligado) itens.push(item('atencao', 'Chave da Meta', 'ausente', '#sistema', 'IG_ACCESS_TOKEN não está no EasyPanel'));
      else if (L.ultima && L.ultima.situacao === 'sem_credencial') itens.push(item('ruim', 'Chave da Meta', 'recusada pela Meta', '#sistema', 'Trocar IG_ACCESS_TOKEN no EasyPanel (renovar-chave.js)'));
      else if (L.chave_vence_em) { const dias = Math.round((Date.parse(`${L.chave_vence_em}T12:00:00Z`) - Date.now()) / 86400000); itens.push(item(dias <= 3 ? 'ruim' : dias <= 10 ? 'atencao' : 'ok', 'Chave da Meta', dias < 0 ? `venceu ${ddmm(L.chave_vence_em)}` : `vence em ${dias} dia(s)`, '#sistema', `IG_TOKEN_EXPIRA_EM=${L.chave_vence_em}; renovar com renovar-chave.js`)); }
      else itens.push(item('ok', 'Chave da Meta', 'presente', '#sistema', 'Sem data de validade declarada (IG_TOKEN_EXPIRA_EM)'));
    }
    if (R) {
      if (!R.ligado) itens.push(item('atencao', 'Rotinas', 'desligadas', '#sistema', R.aviso || ''));
      else if (R.erro) itens.push(item('ruim', 'Rotinas', 'erro', '#sistema', R.erro));
      else if (!R.ultima) itens.push(item('atencao', 'Rotina diária', `ainda não rodou · ${R.hora_paris}:00 AM`, '#sistema', 'Olheiro e Estúdio rodam todo dia nessa hora (Paris)'));
      else itens.push(item(R.ok ? 'ok' : 'ruim', 'Rotina diária', `${ddmm(R.ultima)} ${R.ok ? 'ok' : 'com falha'}`, '#sistema', (R.jobs || []).join(' · ')));
    }
    el.innerHTML = `${itens.join('')}<span class="agora" title="hora de Paris">atualizado ${hora(S.estadoEm)}</span>`;
  }
  /** « Ler agora »: pede a leitura (o servidor responde na hora) e acompanha o estado a cada 2,5 s até terminar. */
  async function lerAgora() {
    const b = $('#btn-ler'); if (b.disabled && !(S.leitura && S.leitura.rodando)) return;
    try {
      const r = await api('/api/instagram/ler', { method: 'POST', body: {} });
      if (r.estado) S.leitura = r.estado;
      if (r.recente) { toast('Lida há menos de 2 minutos: os números já são os mais recentes'); pintarBotaoLer(); pintarEstado(); return; }
      toast(r.ja_rodando ? 'Já há uma leitura em curso: a página se atualiza quando terminar' : 'Leitura iniciada: leva de 2 a 4 minutos, a página se atualiza sozinha');
      S._lendoDesde = (S.leitura && S.leitura.ultima && S.leitura.ultima.em) || null; S._resumoAntes = (S.leitura && S.leitura.resumo_em) || null;
      pintarBotaoLer(); pintarEstado(); vigiarLeitura();
    } catch (e) { toast((e.dados && e.dados.erro) || e.message, true); }
  }
  async function vigiarLeitura() {
    clearTimeout(S.timerLeitura);
    try { S.leitura = await api('/api/instagram/leitura'); } catch { S.timerLeitura = setTimeout(vigiarLeitura, 5000); return; }
    pintarBotaoLer(); pintarEstado();
    if (S.leitura.rodando) { S.timerLeitura = setTimeout(vigiarLeitura, 2500); return; }
    const u = S.leitura.ultima;
    if (u && u.em !== S._lendoDesde) {
      if (u.situacao === 'falhou') toast(`A leitura falhou: ${u.motivo || 'veja o log em Sistema'}. Os números na tela são da leitura anterior.`, true);
      else if (u.situacao === 'sem_credencial') toast(`A Meta recusou a chave: ${u.motivo || ''}. Trocar IG_ACCESS_TOKEN no EasyPanel.`, true);
      else if (!S.leitura.resumo_em || S.leitura.resumo_em === S._resumoAntes) toast(`A leitura terminou sem números novos${u.ultima_linha ? `: ${u.ultima_linha}` : ''}`, true);
      else { toast(`Conta lida às ${hora(u.em)}`); if (S.rota === 'desempenho' || S.rota === 'sistema') await rota(); }
    }
    S._lendoDesde = null; S._resumoAntes = null;
  }
  function pintarProgresso(p) {
    const el = $('#progresso');
    if (!p || (!p.rodando && !p.erro && !(p.fim && Date.now() - Date.parse(p.fim) < 20000))) { el.hidden = true; return; }
    const feitas = new Set((p.etapas || []).map((e) => e.id)); const ultima = (p.etapas || [])[p.etapas.length - 1];
    el.hidden = false;
    el.innerHTML = `<ol>${ETAPAS.map(([id, nome]) => `<li class="${ultima && ultima.id === id && p.rodando ? 'agora' : feitas.has(id) ? 'feito' : ''}">${esc(nome)}</li>`).join('')}</ol>
      <p>${p.erro ? `A rodada falhou: ${esc(p.erro)}` : p.rodando ? esc((ultima && ultima.detalhe) || 'começando…') : `Rodada de ${esc(p.dia)} terminou (${esc(p.status || '')}). ${esc((ultima && ultima.detalhe) || '')}`}</p>`;
  }
  async function vigiarProgresso() {
    clearTimeout(S.timerProg);
    try { const p = await api('/api/estudio/progresso'); if (S.saude) S.saude.progresso = p; pintarProgresso(p); pintarTopo();
      if (p.rodando) { S.timerProg = setTimeout(vigiarProgresso, 1500); return; }
      if (p.fim && !p.erro && S._esperando) { S._esperando = false; S.dia = p.dia; await carregarBase(); location.hash === '#hoje' ? rota() : (location.hash = '#hoje'); toast('Pacote novo pronto'); }
      else if (p.erro && S._esperando) { S._esperando = false; toast(`A rodada falhou: ${p.erro}`, true); }
    } catch { /* tenta de novo no próximo clique */ }
  }
  async function gerar() {
    if (!S.saude) return;
    if (!S.saude.ia_disponivel) { toast('Falta a chave da IA na Central (ANTHROPIC_API_KEY). Veja a área Sistema.', true); location.hash = '#sistema'; return; }
    const hoje = S.saude.hoje; const existe = S.dias.some((d) => d.dia === hoje);
    if (existe && !window.confirm(`Já existe um pacote para ${diaLongo(hoje)}. Gerar outro substitui o atual (o anterior fica guardado em arquivo). Continuar?`)) return;
    try { await api('/api/estudio/gerar', { method: 'POST', body: { dia: hoje } }); S._esperando = true; toast('Rodada iniciada: leva de 1 a 3 minutos'); vigiarProgresso(); }
    catch (e) { toast(e.message, true); }
  }
  async function carregarBase() {
    const [saude, dias, formulas] = await Promise.all([api('/api/estudio/saude'), api('/api/estudio/dias'), S.formulas ? null : api('/api/estudio/formulas')]);
    S.saude = saude; S.dias = dias.dias; if (formulas) { S.formulas = formulas.formulas; S.controles = formulas.controles; }
    if (!S.dia || !S.dias.some((d) => d.dia === S.dia)) S.dia = (S.dias[0] || {}).dia || null;
    pintarProgresso(saude.progresso); if (saude.progresso && saude.progresso.rodando) vigiarProgresso();
    if (!S.leitura) carregarEstado(); else pintarEstado();
    if (S.leitura && S.leitura.rodando && !S.timerLeitura) vigiarLeitura();
  }
  /** Estado vazio padronizado: o que vai aparecer, quando, e um passo acionável. */
  function vazio({ titulo, texto, quando: q, passos = [], acoes = [], icone = 'relogio', compacto = false }) {
    const ICONES = { relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', grafico: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M7 15l4-5 3 3 5-7"/></svg>', reel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M10 9l5 3-5 3z"/></svg>', chave: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M15 12v2"/></svg>', radar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6-6"/></svg>' };
    return `<div class="vazio${compacto ? ' compacto' : ''}"><span class="icone">${ICONES[icone] || ICONES.relogio}</span><h3>${esc(titulo)}</h3>${texto ? `<p>${esc(texto)}</p>` : ''}${q ? `<span class="quando">${esc(q)}</span>` : ''}${passos.length ? `<ol class="passos">${passos.map((p, i) => `<li><span>${i + 1}</span><div>${p}</div></li>`).join('')}</ol>` : ''}${acoes.length ? `<div class="acoes">${acoes.join('')}</div>` : ''}</div>`;
  }
  /** Tabela ordenável: clique no cabeçalho `data-sort` ordena pela célula (número em data-v quando houver). */
  function ordenarTabela(th) {
    const tabela = th.closest('table'); const idx = [...th.parentNode.children].indexOf(th); const tbody = tabela.tBodies[0]; if (!tbody) return;
    const dir = th.getAttribute('aria-sort') === 'descending' ? 'ascending' : 'descending';
    $$('th', th.parentNode).forEach((x) => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir);
    const val = (tr) => { const td = tr.children[idx]; if (!td) return ''; if (td.dataset.v !== undefined) { const v = Number(td.dataset.v); return Number.isFinite(v) ? v : td.dataset.v; } return td.textContent.trim(); };
    const linhas = [...tbody.rows].filter((tr) => tr.children.length > 1);
    linhas.sort((a, b) => { const x = val(a), y = val(b); const nx = typeof x === 'number', ny = typeof y === 'number'; if (nx && ny) return x - y; if (nx) return -1; if (ny) return 1; return String(x).localeCompare(String(y), window.WCIdioma.locale()); });
    if (dir === 'descending') linhas.reverse();
    for (const tr of linhas) tbody.appendChild(tr);
  }
  async function rota() {
    const r = (location.hash || '#hoje').slice(1); S.rota = TITULOS[r] ? r : 'hoje';
    destruirPlayers(); pintarTopo();
    const v = $('#view'); v.innerHTML = '<div class="skel"></div><div class="skel" style="height:320px"></div>';
    try { await ({ criar: vCriar, hoje: vHoje, lab: vLab, radar: vRadar, desempenho: vDesempenho, arquivo: vArquivo, sistema: vSistema })[S.rota](v); }
    catch (e) { if (e.status !== 401) v.innerHTML = `<div class="vazio"><h3>Não consegui ler esta área</h3><p>${esc(e.message)}</p><button class="btn" type="button" data-a="recarregar">Tentar de novo</button></div>`; }
    pintarTopo(); window.scrollTo(0, 0);
  }
  function destruirPlayers() { for (const p of S.minis) p.destruir(); S.minis = []; if (S.player) { S.player.destruir(); S.player = null; } }

  // ------------------------------------------------------------------ HOJE
  async function vCriar(v) { if (!S.saude) await carregarBase(); window.WCCriar.ligar({ api, S, toast, copiar, cor, textoJulien }); await window.WCCriar.vista(v); }
  function guiaHtml() {
    let visto = false; try { visto = localStorage.getItem('wc_guia') === '1'; } catch { /* sem armazenamento */ }
    return `<details class="guia" ${visto ? '' : 'open'}><summary><b>Como usar o Studio</b><span>em 1 minuto</span></summary><ol>
      <li><b>Quer algo pronto para postar agora?</b> Vá em <a href="#criar">Criar</a>, escolha Post, Carrossel ou Story, escreva a ideia em uma frase e clique em « Criar com IA ». Baixe a imagem, copie a legenda e poste.</li>
      <li><b>Quer um Reel?</b> Em Criar, escolha Reel. O Studio escreve o roteiro completo; o vídeo quem filma é o Julien. Copie o roteiro para ele, ou mande o link da página dele (botão « Link do Julien »).</li>
      <li><b>Pacote do dia.</b> « Gerar pacote » pesquisa o que está acontecendo hoje e escreve 3 Reels. Toque num cartão para abrir a bancada: tocar a prévia, editar o texto, ver a nota do gancho.</li>
      <li><b>Testar um gancho seu?</b> Laboratório mede na hora, sem gastar IA.</li>
      <li><b>Marque o que foi publicado</b> (botões no cartão). Com o link do post, Desempenho mostra o que cada peça rendeu.</li></ol>
      <button class="btn mini" type="button" data-a="guia-ok">Entendi, pode fechar</button></details>`;
  }
  async function vHoje(v) {
    if (!S.dia) { S.dados = null; v.innerHTML = vazioSemPacote(); return; }
    if (!S.dados || S.dados.dia !== S.dia) { S.dados = await api(`/api/estudio/pacote?dia=${S.dia}`); S.sel = null; S.rascunho = null; S.sujo = false; }
    const p = S.dados.pacote; const ver = p._verificacao || {};
    if (!(p.reels || []).length && (p.pecas || []).length) { window.WCCriar.ligar({ api, S, toast, copiar, cor, textoJulien }); v.innerHTML = `${guiaHtml()}<section class="abre"><p class="eyebrow">@wantedchauffeur · Toulouse</p><h2>Peças de <em>${esc(diaLongo(S.dia))}</em></h2><p class="pt">Ainda sem pacote de Reels neste dia: só as peças pedidas na área Criar. « Gerar pacote » escreve os 3 Reels.</p></section>${window.WCCriar.pecasHtml(p.pecas, S.dia)}`; window.WCCriar.previas(v); return; }
    if (!(p.reels || []).length) { v.innerHTML = `<div class="vazio"><h3>Nenhum Reel passou pelas travas neste dia</h3><p>O modelo escreveu, a medida barrou tudo. Veja o motivo em Sistema, ou gere de novo.</p></div>`; return; }
    if (!S.sel || !reelDe(S.sel)) S.sel = p.reels[0].id;
    const avisos = (ver.problemas || []).filter((x) => x.tipo === 'aviso').length;
    v.innerHTML = `${guiaHtml()}
      <section class="abre">
        <p class="eyebrow">@wantedchauffeur · Toulouse · publicar às 7:00 PM</p>
        <h2>Pacote de <em>${esc(diaLongo(S.dia))}</em></h2>
        ${p.resume_pt ? `<p class="pt">${esc(p.resume_pt)}</p>` : ''}
        ${p.tendance_du_jour ? `<p class="frase" lang="fr">${esc(p.tendance_du_jour)}</p>` : ''}
        <div class="linha">
          <span class="chip ${p._modelo ? 'v' : 'atencao'}">${p._modelo ? `escrito por ${esc(String(p._modelo).replace('claude-', ''))}` : 'escrito à mão (gabarito)'}</span>
          <span class="chip ${avisos ? 'atencao' : 'bom'}">${avisos ? `${avisos} ponto(s) a conferir` : 'travas: tudo passou'}</span>
          ${(ver.removidos || []).length ? `<span class="chip ruim">${ver.removidos.length} peça(s) barrada(s)</span>` : ''}
          ${p._editado_em ? `<span class="chip">editado ${esc(quando(p._editado_em))}</span>` : ''}
          <span class="chip">${p._gerado_em ? `gerado ${esc(quando(p._gerado_em))}` : ''}</span>
        </div>
      </section>
      <section class="bloco"><header><h2>Os Reels do dia</h2><p>Toque num cartão para abrir a bancada. A prévia toca os planos, a tela e a voz no tempo certo.</p></header>
        <div class="reels" id="reels">${p.reels.map(cartaoReel).join('')}</div></section>
      <section id="bancada"></section>
      <section class="bloco"><header><h2>O resto do pacote</h2><p>Em francês, pronto para copiar.</p></header><div class="pecas">${pecas(p)}</div></section>
      ${window.WCCriar.pecasHtml(p.pecas, S.dia)}
      ${(p._lacunas || []).length ? `<section class="bloco"><header><h2>O que faltou nesta rodada</h2></header>${p._lacunas.map((l) => `<p class="aviso">${esc(l)}</p>`).join('')}</section>` : ''}`;
    window.WCCriar.ligar({ api, S, toast, copiar, cor, textoJulien }); window.WCCriar.previas(v);
    p.reels.forEach((r) => { const el = $(`#mini-${r.id}`); if (el) S.minis.push(window.WCPlayer.criar(el, S.dados.timeline[r.id], { rotulos: { tocar: 'Tocar a prévia', plano: 'PLANO' } })); });
    pintarBancada();
  }
  function vazioSemPacote() {
    const ia = S.saude && S.saude.ia_disponivel; const rotina = S.saude && S.saude.rotina_ligada;
    return `${guiaHtml()}${vazio({ icone: 'reel', titulo: 'Ainda não há pacote', texto: 'O Studio escreve três Reels por dia para o Julien filmar: pesquisa o que está acontecendo, escreve em francês e mede cada peça pelas travas do projeto.',
      quando: rotina ? 'o pacote de amanhã nasce sozinho às 9:00 AM (Paris)' : ia ? 'leva de 1 a 3 minutos' : 'precisa da chave da IA',
      passos: ia ? ['<b>Gerar o pacote</b>: pesquisa na web, escrita e medida, com progresso aqui em cima.', '<b>Tocar um cartão</b> abre a bancada: prévia, ganchos, legenda e lista de filmagem.', '<b>Link do Julien</b> manda a página dele, no celular, em francês.'] : ['<b>Ligar a IA</b>: ANTHROPIC_API_KEY no EasyPanel (serviço wanted-central, aba Environment).', '<b>Enquanto isso</b>, o Laboratório mede os ganchos que você mesmo escrever.'],
      acoes: ia ? ['<button class="btn pri" type="button" data-a="gerar">Gerar o primeiro pacote</button>', '<a class="btn" href="#lab">Abrir o Laboratório</a>'] : ['<a class="btn" href="#sistema">Ver o que falta ligar</a>', '<a class="btn" href="#lab">Abrir o Laboratório</a>'] })}`;
  }
  function cartaoReel(r, i) {
    const m = medidaDe(r.id); const nota = m.accroche ? m.accroche.note : null; const e = estadoDe(r.id);
    return `<article class="reel${S.sel === r.id ? ' sel' : ''}" data-reel="${esc(r.id)}">
      <div id="mini-${esc(r.id)}"></div>
      <div class="reel-info">
        <div class="reel-topo"><div><span class="n">REEL ${i + 1} · ${seg(m.duree_s ?? '—')} s</span><h3 lang="fr">${esc(r.titre)}</h3></div>${anel(nota)}</div>
        <div class="reel-chips"><span class="chip v" title="fórmula do gancho">${esc(formulaNome(r.formule))}</span><span class="chip c">${esc(PILAR[r.pilier] || r.pilier)}</span>${(r.voix_off || []).length ? '' : '<span class="chip">sem voz</span>'}</div>
        <p class="gancho" lang="fr">${r.accroche_voix ? `« <b>${esc(r.accroche_voix)}</b> »` : `<b>${esc(r.accroche_ecran)}</b>`}</p>
        <div class="seg" role="group" aria-label="Estado do Reel">${Object.entries(STATUS).map(([k, t]) => `<button type="button" data-status="${k}" data-s="${k}" class="${e.status === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      </div></article>`;
  }
  function pecas(p) {
    const st = p.story; const ca = p.carrousel;
    return `${st ? `<div class="carta bloco"><p class="eyebrow">Story${st.sticker ? ` · figurinha de ${esc(st.sticker)}` : ''}</p><div class="copiavel com-btn" lang="fr">${esc(st.texte)}<button class="btn mini" type="button" data-copiar="${esc(st.texte)}">Copiar</button></div>${(p.pecas || []).some((x) => x.origem === 'pacote-story') ? '<p class="eyebrow">Já desenhada em « Peças prontas »</p>' : `<button class="btn mini" type="button" data-a="desenhar-pacote" data-tipo="story" data-dia="${esc(S.dia)}">Desenhar como story pronta</button>`}</div>` : ''}
      ${ca && (ca.slides || []).length ? `<div class="carta bloco"><p class="eyebrow">Carrossel · ${esc(ca.titre)}</p><div class="slides" lang="fr">${ca.slides.map((s, i) => `<div class="slide"><span>${i + 1}/${ca.slides.length}</span>${esc(s)}</div>`).join('')}</div><button class="btn mini" type="button" data-copiar="${esc(ca.slides.map((s, i) => `${i + 1}. ${s}`).join('\n'))}" style="width:fit-content">Copiar os ${ca.slides.length} textos</button>${(p.pecas || []).some((x) => x.origem === 'pacote-carrousel') ? '<p class="eyebrow">Já desenhado em « Peças prontas »</p>' : `<button class="btn mini pri" type="button" data-a="desenhar-pacote" data-tipo="carrousel" data-dia="${esc(S.dia)}">Desenhar como carrossel pronto</button>`}</div>` : ''}
      ${(p.reponses_commentaires || []).length ? `<div class="carta bloco"><p class="eyebrow">Respostas a comentários</p><div class="resp" lang="fr">${p.reponses_commentaires.map((c) => `<article><h4>${esc(c.situation)}</h4><p>${esc(c.reponse)}</p><button class="btn mini" type="button" data-copiar="${esc(c.reponse)}">Copiar</button></article>`).join('')}</div></div>` : ''}
      ${(p.a_eviter || []).length ? `<div class="carta bloco"><p class="eyebrow">A evitar hoje</p><ul class="evitar" lang="fr">${p.a_eviter.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}`;
  }

  // ------------------------------------------------------------------ bancada
  function pintarBancada() {
    const b = $('#bancada'); if (!b) return; const orig = reelDe(S.sel); if (!orig) { b.innerHTML = ''; return; }
    if (!S.rascunho || S.rascunho.id !== S.sel) { S.rascunho = JSON.parse(JSON.stringify(orig)); S.sujo = false; S.medida = { medidas: medidaDe(S.sel), problemas: problemasDe(S.sel), timeline: S.dados.timeline[S.sel], ok: true }; S.iaGanchos = null; S.quadro = null; }
    if (S.player) { S.player.destruir(); S.player = null; }
    b.className = 'bancada';
    b.innerHTML = `<div class="bancada-esq"><div id="big"></div>
        <div class="transporte"><button class="btn mini" type="button" data-a="tocar">Tocar</button><button class="btn mini" type="button" data-a="voz" aria-pressed="false">Ouvir a voz</button><button class="btn mini" type="button" data-a="srt">Baixar .srt</button></div>
        <p class="eyebrow">A prévia é desenho, não vídeo: serve para conferir ritmo, tela e fala.</p></div>
      <div class="bancada-dir"><div class="bancada-cab" id="b-cab"></div>
        <div class="abas" role="tablist">${[['roteiro', 'Roteiro'], ['ganchos', 'Ganchos'], ['legenda', 'Legenda'], ['filmagem', 'Filmagem'], ['ia', 'IA']].map(([k, t]) => `<button type="button" role="tab" data-aba="${k}" class="${S.aba === k ? 'on' : ''}" aria-selected="${S.aba === k}">${t}</button>`).join('')}</div>
        <div class="painel" id="b-painel"></div>
        <div class="rodape-ed" id="b-rodape"></div></div>`;
    S.player = window.WCPlayer.criar($('#big'), S.medida.timeline, { rotulos: { tocar: 'Tocar a prévia', plano: 'PLANO' } });
    S.player.aoTempo((t, total) => { const p = $('#pistas'); if (p) p.style.setProperty('--x', total ? t / total : 0); });
    if (!S.player.temVoz()) { const bv = $('[data-a="voz"]'); if (bv) bv.hidden = true; }
    pintarCab(); pintarAba(); pintarRodape();
  }
  function pintarCab() {
    const c = $('#b-cab'); if (!c) return; const m = (S.medida && S.medida.medidas) || {}; const nota = m.accroche ? m.accroche.note : null; const r = S.rascunho;
    c.innerHTML = `${anel(nota, true)}<div><p class="eyebrow">${esc(formulaNome(r.formule))} · ${esc(PILAR[r.pilier] || r.pilier)}</p><h2 lang="fr">${esc(r.titre)}</h2></div>
      <div class="veredito"><b style="color:${cor(nota)}">${veredito(nota)}</b><span>${m.accroche ? `primeira fala em ${seg(m.accroche.secondes)} s · ponto mais fraco: ${esc(((S.controles || {})[m.accroche.plus_faible] || [m.accroche.plus_faible])[0])}` : 'a tela carrega o gancho'} · vídeo de ${seg(m.duree_s ?? '—')} s</span></div>`;
  }
  function pintarRodape() {
    const el = $('#b-rodape'); if (!el) return; const bloqueios = ((S.medida && S.medida.problemas) || []).filter((p) => p.tipo === 'bloqueia').length;
    el.innerHTML = `<span class="estado">${S.sujo ? (bloqueios ? `${bloqueios} trava(s) impedem salvar` : 'Alterações não salvas') : 'Sem alterações'}</span>
      <button class="btn fantasma" type="button" data-a="descartar" ${S.sujo ? '' : 'disabled'}>Descartar</button>
      <button class="btn" type="button" data-a="copiar-julien">Copiar para o Julien</button>
      <button class="btn pri" type="button" data-a="salvar" ${S.sujo && !bloqueios ? '' : 'disabled'}>Salvar no pacote</button>`;
  }
  function pistas() {
    const tl = S.medida.timeline; const T = tl.total || 1; const bl = (x) => `left:${(x.debut / T) * 100}%;width:${Math.max(1.5, ((x.fin - x.debut) / T) * 100)}%`;
    return `<div class="pistas" id="pistas" title="clique para ir a um ponto do vídeo"><div class="agulha"></div>
      <div class="pista p"><span>Planos</span><div>${tl.plans.map((p) => `<i style="${bl(p)}" title="${esc(p.description)}">${p.i + 1} · ${esc(p.description)}</i>`).join('')}</div></div>
      <div class="pista e"><span>Tela</span><div>${tl.ecran.map((e) => `<i style="${bl(e)}" title="${esc(e.texte)}">${esc(e.texte)}</i>`).join('')}</div></div>
      <div class="pista v"><span>Voz</span><div>${tl.voix.map((e) => `<i style="${bl(e)}" title="${esc(e.texte)}">${esc(e.texte)}</i>`).join('') || ''}</div></div>
      <div class="regua"><span></span><div><span>0 s</span><span>${seg((T / 2).toFixed(1))} s</span><span>${seg(T)} s</span></div></div></div>
      ${tl.voix_comprimee ? `<p class="aviso">A voz não cabe nos ${seg(T)} s de imagem: na prévia ela foi acelerada para ${Math.round(tl.voix_comprimee * 100)}% do ritmo. Corte palavras ou alongue um plano.</p>` : ''}`;
  }
  function listaProblemas() {
    const ps = (S.medida && S.medida.problemas) || []; const m = (S.medida && S.medida.medidas) || {};
    const dicas = (m.minutage_avisos || []).filter((a) => !/abaixo do alvo/.test(a));
    if (!ps.length && !dicas.length) return '<p class="chip bom" style="width:fit-content">Nenhuma trava, nenhum aviso</p>';
    return `<ul class="lista-prob">${ps.map((p) => `<li class="${p.tipo === 'bloqueia' ? 'bloqueia' : 'aviso-l'}"><b>${p.tipo === 'bloqueia' ? 'BARRADO' : 'CONFERIR'}</b>${esc(p.detalhe)}</li>`).join('')}${dicas.map((d) => `<li><b>DICA</b>${esc(d)}</li>`).join('')}</ul>`;
  }
  function pintarAba() {
    const el = $('#b-painel'); if (!el) return; const r = S.rascunho; const ia = S.saude && S.saude.ia_disponivel;
    if (S.aba === 'roteiro') {
      el.innerHTML = `<div id="pistas-wrap">${pistas()}</div>
        <div class="campo"><span class="rot">Planos (duração em segundos e o que a câmera fixa vê)</span><div class="linhas" id="ed-plans">${(r.plans || []).map((p) => `<div class="linha-ed plano"><input type="number" min="0.3" max="30" step="0.1" data-k="d" value="${esc(p.duree_s)}" aria-label="duração em segundos"><textarea rows="2" data-k="t" lang="fr" aria-label="descrição do plano">${esc(p.description)}</textarea><button class="x" type="button" data-rem aria-label="remover plano">×</button></div>`).join('')}</div><button class="btn mini" type="button" data-add="plano" style="width:fit-content">+ plano</button></div>
        <div class="campo"><span class="rot">Texto de tela (início, fim, texto). O primeiro começa por TOULOUSE.</span><div class="linhas" id="ed-telas">${(r.texte_ecran || []).map((t, i) => { const j = S.medida.timeline.ecran[i] || {}; return `<div class="linha-ed tela" data-quand="${esc(t.quand || '')}"><input type="number" min="0" max="120" step="0.1" data-k="a" value="${esc(t.debut_s ?? j.debut ?? 0)}" aria-label="início"><input type="number" min="0" max="120" step="0.1" data-k="b" value="${esc(t.fin_s ?? j.fin ?? 1)}" aria-label="fim"><input type="text" data-k="t" lang="fr" value="${esc(t.texte)}" aria-label="texto de tela"><button class="x" type="button" data-rem aria-label="remover texto">×</button></div>`; }).join('')}</div><button class="btn mini" type="button" data-add="tela" style="width:fit-content">+ texto de tela</button></div>
        <div class="campo"><span class="rot">Voz off (a primeira frase é o gancho: até 3 segundos)</span><div class="linhas" id="ed-voz">${(r.voix_off || []).map((v) => `<div class="linha-ed voz"><textarea rows="2" lang="fr" aria-label="fala">${esc(v)}</textarea><button class="x" type="button" data-rem aria-label="remover fala">×</button></div>`).join('')}</div><button class="btn mini" type="button" data-add="voz" style="width:fit-content">+ fala</button></div>
        <div id="b-prob">${listaProblemas()}</div>
        ${r.traduction_pt ? `<div class="campo"><span class="rot">Tradução (o que o original dizia)</span><p class="pt">${esc(r.traduction_pt.voix || '')}</p><p class="pt mono" style="font-size:12.5px">${esc(r.traduction_pt.ecran || '')}</p></div>` : ''}
        <div class="campo"><span class="rot">Por que este roteiro</span><p class="pt" lang="fr">${esc(r.pourquoi || '')}</p></div>`;
    } else if (S.aba === 'ganchos') {
      const alt = ((S.medida.medidas || {}).alternatives || []);
      el.innerHTML = `<div class="campo"><span class="rot">O gancho atual, controle por controle</span><div id="g-atual" class="skel" style="height:120px"></div></div>
        <div class="campo"><span class="rot">Ganchos alternativos (para testar como Trial Reel)</span>${alt.length ? alt.map((a) => { const [vz, tela] = a.texte.split(/\s+\|\s+/); return `<div class="alt"><span class="nota" style="color:${cor(a.note)}">${a.note}</span><p lang="fr">${esc(vz)}<small>${esc(tela || '')}</small></p><button class="btn mini" type="button" data-usar="${esc(a.texte)}">Usar</button></div>`; }).join('') : '<p class="pt">Este Reel não tem alternativas escritas.</p>'}</div>
        <div class="campo"><span class="rot">Mais opções escritas pela IA para esta ideia</span>
          ${ia ? `<button class="btn" type="button" data-a="ia-ganchos" style="width:fit-content">Escrever 10 ganchos e medir</button>` : '<p class="aviso">Precisa da chave da IA na Central. O Laboratório mede os ganchos que você mesmo escrever.</p>'}
          <div id="g-ia" class="resultado">${S.iaGanchos ? S.iaGanchos.map((g) => cartaoGancho(g, true)).join('') : ''}</div></div>`;
      medirGanchoAtual();
    } else if (S.aba === 'legenda') {
      el.innerHTML = `<div class="grade2"><div class="campo"><label for="ed-leg">Legenda</label><textarea id="ed-leg" rows="9" lang="fr">${esc(r.legende || '')}</textarea><label for="ed-tags">Hashtags (até 5, separadas por espaço)</label><input type="text" id="ed-tags" lang="fr" value="${esc((r.hashtags || []).join(' '))}"><button class="btn" type="button" data-a="copiar-legenda" style="width:fit-content">Copiar legenda e hashtags</button></div>
        <div class="campo"><span class="rot">Verificações</span><div id="leg-check" class="skel" style="height:160px"></div></div></div>
        ${r.traduction_pt && r.traduction_pt.legende ? `<div class="campo"><span class="rot">Tradução (do texto original)</span><p class="pt">${esc(r.traduction_pt.legende)}</p></div>` : ''}`;
      medirLegenda();
    } else if (S.aba === 'filmagem') {
      const tg = r.tournage || {}; const e = estadoDe(r.id);
      el.innerHTML = `<div class="grade2"><div class="campo"><span class="rot">Antes de gravar</span><ul class="check">
          <li><input type="checkbox" id="c1"><label for="c1" style="font-size:14px;color:var(--texto)">Câmera: ${esc(tg.camera || 'fixa')}</label></li>
          <li><input type="checkbox" id="c2"><label for="c2" style="font-size:14px;color:var(--texto)">${tg.voiture_arret === false ? 'Carro em movimento: LEDs apagados' : 'Carro parado (LEDs só com o carro parado)'}</label></li>
          <li><input type="checkbox" id="c3"><label for="c3" style="font-size:14px;color:var(--texto)">${tg.personnes_a_bord ? `${tg.personnes_a_bord} pessoa(s) a bordo${tg.autorisation_image ? ': termo de imagem assinado' : ': de costas ou desfocadas'}` : 'Ninguém a bordo: sem termo de imagem'}</label></li>
          <li><input type="checkbox" id="c4"><label for="c4" style="font-size:14px;color:var(--texto)">Música: ${esc(tg.musique || 'tema original ou biblioteca da rede')}</label></li>
          <li><input type="checkbox" id="c5"><label for="c5" style="font-size:14px;color:var(--texto)">Nenhuma caixa, logo ou nome do jogo no quadro</label></li></ul></div>
        <div class="campo"><span class="rot">Lista de planos</span><ul class="check" lang="fr">${(r.plans || []).map((p, i) => `<li><input type="checkbox" id="pl${i}"><label for="pl${i}" style="font-size:14px;color:var(--texto)"><span class="mono" style="color:var(--mudo)">${seg(p.duree_s)} s</span> ${esc(p.description)}</label></li>`).join('')}</ul></div></div>
        <div class="campo"><span class="rot">Depois de publicar: o link do post fecha o ciclo com os números da conta</span>
          <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px"><input type="url" id="ed-link" placeholder="https://www.instagram.com/reel/…" value="${esc(e.lien || '')}"><button class="btn" type="button" data-a="publicado">Marcar como publicado</button></div>
          <p class="pt" style="font-size:13px">Estado atual: <b>${esc(STATUS[e.status])}</b>${e.ts ? ` · marcado por ${e.por === 'julien' ? 'Julien' : 'você'} em ${esc(quando(e.ts))}` : ''}</p></div>
        <div class="transporte"><button class="btn" type="button" data-a="srt">Baixar legendas .srt (CapCut)</button><button class="btn" type="button" data-a="copiar-julien">Copiar o roteiro para o Julien</button></div>`;
    } else {
      el.innerHTML = `${ia ? '' : '<p class="aviso">Estas duas ferramentas usam o modelo e precisam da chave da IA na Central (ANTHROPIC_API_KEY). Veja a área Sistema.</p>'}
        <div class="campo"><label for="ia-inst">Reescrever este Reel com IA</label><textarea id="ia-inst" rows="3" placeholder="Diga em português o que mudar. Ex.: troque o Capitole pelo Pont-Neuf e deixe sem voz."></textarea>
          <div class="reel-chips">${['mais curto, 9 segundos', 'sem voz, só texto de tela', 'gancho com pergunta', 'trocar o lugar por Saint-Cyprien', 'tom mais seco e direto'].map((s) => `<button class="chip" type="button" data-sug="${esc(s)}" style="cursor:pointer;background:transparent">${esc(s)}</button>`).join('')}</div>
          <button class="btn pri" type="button" data-a="ia-reescrever" style="width:fit-content" ${ia ? '' : 'disabled'}>Reescrever e medir</button>
          <p class="pt" style="font-size:13px">A proposta volta para a bancada como rascunho. Nada é salvo até você clicar em Salvar, e nada passa se as travas barrarem.</p></div>
        <div class="campo"><span class="rot">Juiz do primeiro quadro (visão)</span>
          <label class="solta" id="solta" for="q-arq"><input type="file" id="q-arq" accept="image/jpeg,image/png,image/webp" hidden>${S.quadro && S.quadro.url ? `<img src="${S.quadro.url}" alt="quadro enviado">` : '<b style="color:var(--texto)">Solte aqui o primeiro quadro do vídeo ou a capa</b><span>ou clique para escolher. JPEG, PNG ou WebP. A imagem não fica gravada.</span>'}</label>
          <div id="q-res">${S.quadro && S.quadro.res ? cartaoQuadro(S.quadro.res) : ''}</div></div>`;
    }
  }
  function cartaoGancho(g, comUsar = false) {
    return `<div class="res"><div class="nota"><b style="color:${cor(g.note)}">${g.note}</b><span class="chip ${g.verdict === 'FORTE' ? 'bom' : g.verdict === 'CORRETA' ? 'atencao' : 'ruim'}">${g.verdict === 'CORRETA' ? 'CORRETO' : g.verdict === 'FRACA' ? 'FRACO' : g.verdict === 'BLOQUEADA' ? 'BARRADO' : g.verdict}</span></div>
      <div class="txt"><p lang="fr">${esc(g.voix)}${g.ecran ? `<small>${esc(g.ecran)}</small>` : ''}</p>
        <div class="mini-ctl">${g.controles.map((c) => `<div title="${esc(c.explique)}">${esc(c.nom)} ${c.valeur}<i style="--w:${c.valeur}%;--c:${cor(c.valeur)}"></i></div>`).join('')}</div>
        <p class="dica">${seg(g.secondes)} s de fala · ${g.mots} palavras${g.formule ? ` · fórmula ${esc(g.formule.nom)}` : ''}${g.pourquoi ? ` · ${esc(g.pourquoi)}` : ''}</p>
        ${g.conseils.map((c) => `<p class="dica">→ ${esc(c)}</p>`).join('')}${g.travas.map((t) => `<p class="dica" style="color:${t.niveau === 'bloquant' ? 'var(--ruim)' : 'var(--atencao)'}">${t.niveau === 'bloquant' ? 'BARRADO' : 'CONFERIR'}: ${esc(t.message)}</p>`).join('')}
        ${comUsar && g.verdict !== 'BLOQUEADA' ? `<button class="btn mini" type="button" data-usar="${esc(`${g.voix} | ${g.ecran || ''}`)}" style="width:fit-content">Usar neste Reel</button>` : ''}</div></div>`;
  }
  function cartaoQuadro(q) {
    const sim = (v, bom) => `<b style="color:${v === bom ? 'var(--bom)' : 'var(--ruim)'}">${v ? 'sim' : 'não'}</b>`;
    return `<div class="juiz"><div><b style="color:${q.verdict === 'publier' ? 'var(--bom)' : q.verdict === 'corriger' ? 'var(--atencao)' : 'var(--ruim)'}">${esc({ publier: 'publicar', corriger: 'corrigir', refaire: 'refazer' }[q.verdict] || q.verdict || '—')}</b><span>veredito</span></div>
      <div>${sim(!!q.toulouse_lisible, true)}<span>« TOULOUSE » se lê</span></div><div>${sim(!!q.marque_du_jeu_visible, false)}<span>marca do jogo à vista</span></div><div>${sim(!!q.visage_passager_visible, false)}<span>rosto de passageiro</span></div>
      <div><b style="color:${cor(q.arret_du_pouce)}">${esc(q.arret_du_pouce ?? '—')}</b><span>para o dedo (0 a 100)</span></div><div><b style="color:${cor(q.lisible_sur_telephone)}">${esc(q.lisible_sur_telephone ?? '—')}</b><span>leitura no celular</span></div></div>
      ${q.resume_pt ? `<p class="pt">${esc(q.resume_pt)}</p>` : ''}${(q.bloqueia || []).map((b) => `<p class="aviso ruim">${esc(b)}</p>`).join('')}
      ${(q.a_corriger || []).length ? `<ul class="evitar" lang="fr">${q.a_corriger.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}`;
  }

  // ---- edição ao vivo
  function colher() {
    const r = S.rascunho; const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : undefined; };
    if ($('#ed-plans')) {
      r.plans = $$('#ed-plans .linha-ed').map((l) => ({ duree_s: num($('[data-k="d"]', l).value) || 1, description: $('[data-k="t"]', l).value }));
      r.texte_ecran = $$('#ed-telas .linha-ed').map((l) => ({ quand: l.dataset.quand || '', debut_s: num($('[data-k="a"]', l).value) ?? 0, fin_s: num($('[data-k="b"]', l).value) ?? 1, texte: $('[data-k="t"]', l).value }));
      r.voix_off = $$('#ed-voz textarea').map((t) => t.value);
      r.accroche_voix = (r.voix_off.find((v) => v.trim()) || ''); r.accroche_ecran = (r.texte_ecran[0] || {}).texte || '';
    }
    if ($('#ed-leg')) { r.legende = $('#ed-leg').value; r.hashtags = $('#ed-tags').value.split(/\s+/).filter(Boolean).map((h) => (h.startsWith('#') ? h : `#${h}`)); }
  }
  function mexeu(agora = false) {
    colher(); S.sujo = true; pintarRodape(); clearTimeout(S.timerMedir);
    S.timerMedir = setTimeout(async () => {
      const id = S.rascunho.id; const vez = (S._vez = (S._vez || 0) + 1); // resposta atrasada de uma medida antiga não sobrescreve a mais nova
      try { const m = await api('/api/estudio/medir', { method: 'POST', body: { tipo: 'reel', dia: S.dia, reel: { ...S.rascunho, voix_off: (S.rascunho.voix_off || []).filter((v) => v.trim()) } } });
        if (!S.rascunho || S.rascunho.id !== id || vez !== S._vez) return;
        S.medida = m; pintarCab(); pintarRodape(); if (S.player) S.player.trocar(m.timeline);
        const w = $('#pistas-wrap'); if (w) w.innerHTML = pistas(); const pb = $('#b-prob'); if (pb) pb.innerHTML = listaProblemas();
        if (S.aba === 'ganchos') medirGanchoAtual(); if (S.aba === 'legenda') medirLegenda();
      } catch (e) { if (e.status !== 401) toast(e.message, true); }
    }, agora ? 0 : 380);
  }
  async function medirGanchoAtual() {
    const el = $('#g-atual'); if (!el) return; const r = S.rascunho; const voz = (r.voix_off || []).find((v) => v.trim());
    if (!voz) { el.removeAttribute('style'); el.className = ''; el.innerHTML = `<p class="pt">Reel sem voz: o gancho é o texto de tela « <b lang="fr">${esc((r.texte_ecran[0] || {}).texte || '')}</b> ».</p>`; return; }
    try { const j = await api('/api/estudio/medir', { method: 'POST', body: { tipo: 'ganchos', texto: `${voz} | ${(r.texte_ecran[0] || {}).texte || ''}` } }); el.removeAttribute('style'); el.className = 'resultado'; el.innerHTML = j.ganchos.map((g) => cartaoGancho(g)).join(''); } catch (e) { el.removeAttribute('style'); el.className = ''; el.innerHTML = `<p class="aviso ruim">${esc(e.message)}</p>`; }
  }
  async function medirLegenda() {
    const el = $('#leg-check'); if (!el) return; const r = S.rascunho;
    try { const j = await api('/api/estudio/medir', { method: 'POST', body: { tipo: 'legenda', texto: `${r.legende || ''}\n${(r.hashtags || []).join(' ')}`.trim() } });
      el.removeAttribute('style'); el.className = ''; el.innerHTML = `<ul class="lista-prob">${j.linhas.map((l) => `<li class="${l.estado === 'falha' ? 'bloqueia' : l.estado === 'aviso' ? 'aviso-l' : ''}"><b style="color:${l.estado === 'ok' ? 'var(--bom)' : l.estado === 'aviso' ? 'var(--atencao)' : 'var(--ruim)'}">${esc(l.nome)}</b>${esc(l.detalhe)}</li>`).join('')}${j.travas.filter((t) => !/batem com a tabela/.test(t.message)).map((t) => `<li class="${t.niveau === 'bloquant' ? 'bloqueia' : 'aviso-l'}"><b>${t.niveau === 'bloquant' ? 'BARRADO' : 'CONFERIR'}</b>${esc(t.message)}</li>`).join('')}</ul>
        ${j.fenetre ? `<p class="rot" style="margin-top:10px">Como aparece antes do « … plus »</p><p class="copiavel" lang="fr">${esc(j.fenetre)}${j.coupe ? ' <span style="color:var(--mudo)">… plus</span>' : ''}</p>` : ''}`;
    } catch (e) { el.removeAttribute('style'); el.className = ''; el.innerHTML = `<p class="aviso ruim">${esc(e.message)}</p>`; }
  }
  function textoJulien(r) {
    const tg = r.tournage || {};
    return [`*Reel · ${r.titre}*`, '', `L'idée : ${r.idee}`, '', 'Les plans :', ...(r.plans || []).map((p, i) => `${i + 1}. (${seg(p.duree_s)} s) ${p.description}`), '', 'Texte à l\'écran :', ...(r.texte_ecran || []).map((t) => `- ${t.quand || `${seg(t.debut_s)}–${seg(t.fin_s)} s`} : ${t.texte}`), '',
      (r.voix_off || []).filter(Boolean).length ? `Voix off : ${(r.voix_off || []).filter(Boolean).map((v) => `« ${v} »`).join(' … ')}` : 'Sans voix : l\'écran porte tout.', '', 'Légende :', r.legende, (r.hashtags || []).join(' '), '',
      `Tournage : ${tg.camera || 'caméra fixe'} · ${tg.voiture_arret === false ? 'voiture en mouvement, pas de LED' : 'voiture à l\'arrêt'} · musique : ${tg.musique || 'thème original ou bibliothèque'}`].join('\n');
  }
  async function baixarSrt() {
    try { const r = await fetch(`/api/estudio/srt?dia=${S.dia}&reel=${encodeURIComponent(S.sel)}`, {}); if (!r.ok) throw new Error('não achei o Reel salvo');
      const url = URL.createObjectURL(new Blob([await r.text()], { type: 'application/x-subrip' })); const a = document.createElement('a'); a.href = url; a.download = `wanted-chauffeur-${S.dia}-${S.sel}.srt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(S.sujo ? 'Baixei as legendas da versão salva (há alterações não salvas)' : 'Legendas baixadas: no CapCut, Texto → Legendas → Importar'); } catch (e) { toast(e.message, true); }
  }
  async function marcar(reel, status, lien = null) {
    try { const j = await api('/api/estudio/estado', { method: 'POST', body: { dia: S.dia, reel, status, ...(lien ? { lien } : {}) } }); S.dados.estado = j.estado;
      $$(`.reel[data-reel="${reel}"] .seg button`).forEach((b) => b.classList.toggle('on', b.dataset.status === status));
      const d = S.dias.find((x) => x.dia === S.dia); if (d) { const rr = d.reels.find((x) => x.id === reel); if (rr) rr.status = status; }
      toast(status === 'publie' && !lien ? 'Marcado. Cole o link do post na aba Filmagem para medir o resultado.' : `Marcado: ${STATUS[status]}`); if (S.aba === 'filmagem' && S.sel === reel) pintarAba();
    } catch (e) { toast(e.message, true); }
  }
  function usarGancho(texto) {
    const [voz, tela] = texto.split(/\s+\|\s+/); const r = S.rascunho;
    r.voix_off = r.voix_off && r.voix_off.length ? [voz, ...r.voix_off.slice(1)] : [voz]; if (tela && r.texte_ecran && r.texte_ecran[0]) r.texte_ecran[0].texte = tela;
    r.accroche_voix = voz; if (tela) r.accroche_ecran = tela; S.sujo = true; S.aba = 'roteiro'; $$('.abas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === 'roteiro')); pintarAba(); mexeu(true); toast('Gancho trocado no rascunho. Confira a prévia e salve.');
  }
  function lerImagem(arq) {
    if (!arq || !/^image\/(jpeg|png|webp)$/.test(arq.type)) { toast('Envie JPEG, PNG ou WebP', true); return; }
    const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = async () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      const url = cv.toDataURL('image/jpeg', 0.86); S.quadro = { url, res: null }; pintarAba(); $('#q-res').innerHTML = '<div class="skel" style="height:110px"></div>';
      try { const res = await api('/api/estudio/quadro', { method: 'POST', body: { imagem: url, dia: S.dia, reel: S.sel } }); S.quadro.res = res; if ($('#q-res')) $('#q-res').innerHTML = cartaoQuadro(res); }
      catch (e) { if ($('#q-res')) $('#q-res').innerHTML = `<p class="aviso ruim">${esc(e.message)}</p>`; }
    }; img.src = fr.result; };
    fr.readAsDataURL(arq);
  }

  // ------------------------------------------------------------------ LABORATÓRIO
  async function vLab(v) {
    if (!S.formulas) await carregarBase();
    v.innerHTML = `<section class="abre"><p class="eyebrow">Sem modelo, resposta na hora</p><h2>Laboratório de <em>ganchos</em></h2><p class="pt">Escreva um gancho por linha, no formato <span class="mono">fala | texto de tela</span>. A nota elimina o fraco; quem escolhe o vencedor são os números da conta.</p></section>
      <section class="lab"><div class="bloco">
          <div class="campo"><label for="lab-t">Ganchos em francês</label><textarea id="lab-t" rows="8" lang="fr" placeholder="Ce soir, Toulouse joue dans son salon. Sauf ces 2 manettes. | TOULOUSE · ce soir">${esc(S.labTexto)}</textarea></div>
          <div class="campo"><label for="lab-ideia">Ou peça à IA: a ideia do Reel em uma frase</label><div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px"><input type="text" id="lab-ideia" placeholder="ex.: o carro passa em frente ao Marché de Noël do Capitole"><button class="btn" type="button" data-a="lab-ia" ${S.saude && S.saude.ia_disponivel ? '' : 'disabled title="precisa da chave da IA na Central"'}>Escrever 10</button></div></div>
          <div class="campo"><label for="lab-leg">Conferir uma legenda</label><textarea id="lab-leg" rows="5" lang="fr" placeholder="cole a legenda com as hashtags"></textarea><div id="lab-leg-res"></div></div>
        </div>
        <div class="bloco"><header><h2>Resultado</h2><p id="lab-cont"></p></header><div class="resultado" id="lab-res"><p class="pt">Os ganchos medidos aparecem aqui, do mais forte ao mais fraco.</p></div></div></section>
      <section class="bloco"><header><h2>As ${S.formulas.length} fórmulas</h2><p>Cada uma com o modelo, um exemplo e como costuma ser estragada. Toque em « Usar » para levar o modelo ao campo.</p></header>
        <div class="formulas">${S.formulas.map((f) => `<article class="formula"><h3>${esc(f.nom)}</h3><p class="modelo" lang="fr">${esc(f.modele)}</p><p class="ex" lang="fr">${esc(f.exemple)}</p><p class="rate">Estraga quando: ${esc(f.rate)}</p><button class="btn mini" type="button" data-modelo="${esc(`${f.exemple} | ${f.ecran || ''}`)}" style="width:fit-content">Usar</button></article>`).join('')}</div></section>`;
    if (S.labTexto.trim()) medirLab();
  }
  let tLab = 0;
  function medirLab() {
    clearTimeout(tLab); tLab = setTimeout(async () => {
      const t = $('#lab-t'); if (!t) return; S.labTexto = t.value; try { localStorage.setItem('wc_lab', S.labTexto); } catch { /* sem armazenamento */ }
      if (!S.labTexto.trim()) { $('#lab-res').innerHTML = '<p class="pt">Os ganchos medidos aparecem aqui, do mais forte ao mais fraco.</p>'; $('#lab-cont').textContent = ''; return; }
      try { const j = await api('/api/estudio/medir', { method: 'POST', body: { tipo: 'ganchos', texto: S.labTexto } }); if (!$('#lab-res')) return; $('#lab-res').innerHTML = j.ganchos.map((g) => cartaoGancho(g)).join(''); $('#lab-cont').textContent = `${j.ganchos.length} medido(s) · ${j.ganchos.filter((g) => g.verdict === 'FORTE').length} forte(s)`; } catch (e) { if (e.status !== 401) toast(e.message, true); }
    }, 320);
  }
  let tLeg = 0;
  function medirLabLegenda() {
    clearTimeout(tLeg); tLeg = setTimeout(async () => { const t = $('#lab-leg'); if (!t) return; const el = $('#lab-leg-res'); if (!t.value.trim()) { el.innerHTML = ''; return; }
      try { const j = await api('/api/estudio/medir', { method: 'POST', body: { tipo: 'legenda', texto: t.value } }); el.innerHTML = `<ul class="lista-prob">${j.linhas.map((l) => `<li class="${l.estado === 'falha' ? 'bloqueia' : l.estado === 'aviso' ? 'aviso-l' : ''}"><b style="color:${l.estado === 'ok' ? 'var(--bom)' : l.estado === 'aviso' ? 'var(--atencao)' : 'var(--ruim)'}">${esc(l.nome)}</b>${esc(l.detalhe)}</li>`).join('')}${j.travas.map((x) => `<li class="${x.niveau === 'bloquant' ? 'bloqueia' : 'aviso-l'}"><b>${x.niveau === 'bloquant' ? 'BARRADO' : 'CONFERIR'}</b>${esc(x.message)}</li>`).join('')}</ul>`; } catch (e) { if (e.status !== 401) el.innerHTML = `<p class="aviso ruim">${esc(e.message)}</p>`; } }, 350);
  }

  // ------------------------------------------------------------------ RADAR
  async function vRadar(v) {
    const dia = S.dia || (S.saude && S.saude.hoje); const r = await api(`/api/estudio/radar${dia ? `?dia=${dia}` : ''}`);
    const t0 = Date.parse(`${r.dia}T12:00:00Z`); const DIA = 86400000; const col = (iso) => Math.round((Date.parse(`${iso}T12:00:00Z`) - t0) / DIA) + 1;
    const diasCal = Array.from({ length: 22 }, (_, i) => new Date(t0 + i * DIA));
    const cestos = { jeu: 'Jogo e gaming', reels: 'Formatos da semana', toulouse: 'Toulouse' };
    v.innerHTML = `<section class="abre"><p class="eyebrow">O que dá para surfar · ${esc(diaLongo(r.dia))}</p><h2>Radar de <em>Toulouse</em> e das redes</h2><p class="pt">O calendário vem do plano aprovado e de fontes conferidas. As novidades vêm da pesquisa que o modelo faz na web a cada pacote, sempre com a fonte.</p></section>
      <section class="bloco"><header><h2>Os próximos 21 dias</h2><p>Pilar de hoje: ${esc(PILAR[r.calendario.pilier] || r.calendario.pilier)}. Tracejado = data a confirmar na véspera.</p></header>
        <div class="carta cal"><div class="cal-dias">${diasCal.map((d, i) => `<span class="${i === 0 ? 'hoje' : [0, 6].includes(d.getUTCDay()) ? 'fds' : ''}">${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getUTCDay()]}<br>${d.getUTCDate()}</span>`).join('')}</div>
          ${r.calendario.eventos.map((e) => `<div class="cal-ev"><div class="${e.statut === 'FATO' ? '' : 'conf'}" style="--a:${Math.max(1, col(e.de))};--b:${Math.min(23, col(e.ate) + 1)}" title="${esc(e.titre)} · ${esc(e.angle)} · fonte: ${esc(e.source)}" lang="fr">${esc(e.titre)}</div></div>`).join('')}</div>
        <div class="novas">${r.calendario.eventos.map((e) => `<article class="nova"><p class="eyebrow">${esc(diaCurto(e.de))}${e.ate !== e.de ? ` → ${esc(diaCurto(e.ate))}` : ''} · ${e.statut === 'FATO' ? 'confirmado' : 'a confirmar'}</p><h3 lang="fr">${esc(e.titre)}</h3><p class="angulo" lang="fr">${esc(e.angle)}</p><footer><span>${esc(e.source)}</span></footer></article>`).join('')}</div></section>
      <section class="bloco"><header><h2>Novidades do dia</h2><p>${r.veille ? `${r.veille.novidades.length} com fonte · ${r.veille.buscas || 0} busca(s)${r.veille.descartadas_sem_fonte ? ` · ${r.veille.descartadas_sem_fonte} descartada(s) por não ter fonte` : ''}` : ''}</p></header>
        ${r.veille && r.veille.novidades.length ? `<div class="novas">${r.veille.novidades.map((x) => `<article class="nova"><p class="eyebrow">${esc(cestos[x.panier] || x.panier)} · ${esc(x.date || '')}</p><h3 lang="fr">${esc(x.titre)}</h3><p lang="fr" style="font-size:13.5px">${esc(x.fait)}</p><p class="angulo" lang="fr">${esc(x.angle_pour_nous || '')}</p><footer><a href="${esc(x.source_url)}" target="_blank" rel="noopener noreferrer">${esc(String(x.source_url).replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a></footer></article>`).join('')}</div>${(r.veille.a_eviter || []).length ? `<div class="carta bloco"><p class="eyebrow">A evitar</p><ul class="evitar" lang="fr">${r.veille.a_eviter.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}`
          : vazio({ icone: 'radar', compacto: true, titulo: 'Sem pesquisa na web para este dia', texto: 'A pesquisa roda junto com a geração do pacote: cada novidade vem com a fonte e um ângulo para o Wanted.', quando: S.saude && S.saude.rotina_ligada ? 'a próxima roda sozinha às 9:00 AM (Paris)' : S.saude && S.saude.ia_disponivel ? 'leva de 1 a 3 minutos' : 'precisa da chave da IA', acoes: [S.saude && S.saude.ia_disponivel ? '<button class="btn pri" type="button" data-a="gerar">Gerar o pacote de hoje com pesquisa</button>' : '<a class="btn" href="#sistema">Ver o que falta ligar</a>'] })}</section>`;
  }

  // ------------------------------------------------------------------ DESEMPENHO
  const DIAS_DO_PERIODO = () => diaMenos(S.periodo);
  const chaveLink = (l) => { const m = /(?:instagram\.com)\/(?:[^/]+\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i.exec(String(l || '')); return m ? m[1] : String(l || '').split('?')[0].replace(/\/+$/, ''); };
  const SETA = { sobe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>', desce: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg>', igual: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>' };
  /** Variação com seta, cor e texto (a cor nunca é a única informação). `v` nulo = ainda sem comparação. */
  function delta(v, rotulo, { sufixo = '', semd = 'sem comparação ainda' } = {}) {
    if (v == null || !Number.isFinite(v)) return `<span class="delta semd">${esc(semd)}</span>`;
    const cls = v > 0 ? 'sobe' : v < 0 ? 'desce' : 'igual';
    return `<span class="delta ${cls}">${SETA[cls]}${sinal(v)}${sufixo} <small>${esc(rotulo)}</small></span>`;
  }
  /** Cartão de KPI: rótulo, número grande, variação, fonte com hora. Sem número → diz o que vai aparecer e quando. */
  function kpi({ rotulo, ajuda, valor, variacao, fonte, destaque = false, espera, quando: q }) {
    if (valor == null) return `<div class="kpi vazio-kpi"><div class="rotulo"><span>${esc(rotulo)}</span>${ajuda ? `<span class="ajuda">${esc(ajuda)}</span>` : ''}</div><p class="espera">${espera || ''}</p>${q ? `<span class="fonte">${esc(q)}</span>` : ''}</div>`;
    return `<div class="kpi${destaque ? ' destaque' : ''}"><div class="rotulo"><span>${esc(rotulo)}</span>${ajuda ? `<span class="ajuda">${esc(ajuda)}</span>` : ''}</div><b class="num">${valor}</b>${variacao || ''}<span class="fonte">${esc(fonte || '')}</span></div>`;
  }
  const kpiSkel = () => `<div class="kpi"><div class="rotulo"><span>&nbsp;</span></div><div class="skel-num"></div><span class="fonte">&nbsp;</span></div>`;
  /** Esqueleto animado de gráfico (barras cinza) enquanto a API responde. */
  const skelGrafico = () => `<div class="skel-grafico" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="left:${4 + i * 5.2}%;height:${30 + ((i * 37) % 60)}%"></i>`).join('')}</div>`;
  /** Faixa discreta de « sem dados »: o que vai aparecer, quando, e o passo que adianta. */
  function faixaSem({ titulo, texto, quando: q, acao }) {
    return `<div class="faixa-sem"><b>${esc(titulo)}</b>${texto ? `<span>${esc(texto)}</span>` : ''}${q ? `<span class="passo"><svg viewBox="0 0 24 24" style="width:14px;height:14px" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${esc(q)}</span>` : ''}${acao || ''}</div>`;
  }

  /** Linha do total de seguidores por dia (leituras da Central). Precisa de 2 pontos. */
  function graficoLinha(hist) {
    const W = 760, H = 220, p = { l: 48, r: 14, t: 16, b: 28 }; const vs = hist.map((h) => h.seguidores); const mn = Math.min(...vs), mx = Math.max(...vs); const span = Math.max(1, mx - mn);
    const x = (i) => p.l + (i / Math.max(1, hist.length - 1)) * (W - p.l - p.r); const y = (v) => p.t + (1 - (v - mn) / span) * (H - p.t - p.b);
    const linha = hist.map((h, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(h.seguidores).toFixed(1)}`).join(' ');
    const passo = Math.max(1, Math.ceil(hist.length / 8));
    return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="seguidores por dia"><defs><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset=".55" stop-color="#ff4fa3"/><stop offset="1" stop-color="#6fd3ff"/></linearGradient><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff4fa3" stop-opacity=".28"/><stop offset="1" stop-color="#ff4fa3" stop-opacity="0"/></linearGradient></defs>
      ${[0, 0.5, 1].map((g) => { const v = mn + span * g; return `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#2c2147" stroke-width="1"/><text x="${p.l - 8}" y="${y(v) + 3}" text-anchor="end">${n(Math.round(v))}</text>`; }).join('')}
      <path d="${linha} L${x(hist.length - 1)} ${H - p.b} L${p.l} ${H - p.b} Z" fill="url(#ga)" stroke="none"/><path d="${linha}" stroke="url(#gl)" stroke-width="2.5" fill="none"/>
      ${hist.map((h, i) => `<circle class="ponto" cx="${x(i).toFixed(1)}" cy="${y(h.seguidores).toFixed(1)}" r="${i === hist.length - 1 ? 4.5 : 2.5}"><title>${ddmm(h.dia)}: ${n(h.seguidores)} seguidores</title></circle>`).join('')}
      ${hist.map((h, i) => (i % passo === 0 || i === hist.length - 1 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === hist.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}">${ddmm(h.dia)}</text>` : '')).join('')}</svg>`;
  }
  /** Barras genéricas: `serie` = [{ rotulo, valor, titulo, destaque? }]. */
  function graficoBarras(serie, { aria = '', prefixo = '' } = {}) {
    const W = 760, H = 220, p = { l: 48, r: 14, t: 16, b: 28 }; const mx = Math.max(1, ...serie.map((x) => x.valor));
    const larg = (W - p.l - p.r) / serie.length; const y = (v) => p.t + (1 - v / mx) * (H - p.t - p.b);
    const passo = Math.max(1, Math.ceil(serie.length / 8));
    return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}"><defs><linearGradient id="gb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff4fa3"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient><linearGradient id="gc" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6fd3ff"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs>
      ${[0, 0.5, 1].map((g) => { const v = mx * g; return `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#2c2147" stroke-width="1"/><text x="${p.l - 8}" y="${y(v) + 3}" text-anchor="end">${n(Math.round(v))}</text>`; }).join('')}
      ${serie.map((x, i) => `<rect class="barra" x="${(p.l + i * larg + larg * 0.15).toFixed(1)}" y="${y(x.valor).toFixed(1)}" width="${(larg * 0.7).toFixed(1)}" height="${Math.max(0, H - p.b - y(x.valor)).toFixed(1)}" rx="2" fill="url(#${x.destaque ? 'gc' : 'gb'})"><title>${esc(x.titulo || `${x.rotulo}: ${prefixo}${n(x.valor)}`)}</title></rect>`).join('')}
      ${serie.map((x, i) => (i % passo === 0 || i === serie.length - 1 ? `<text x="${(p.l + i * larg + larg / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(x.rotulo)}</text>` : '')).join('')}</svg>`;
  }

  async function vDesempenho(v) {
    // esqueleto primeiro: a API do desempenho lê vários arquivos e o diário pode ser grande
    v.innerHTML = `<section class="kpis">${kpiSkel()}${kpiSkel()}${kpiSkel()}${kpiSkel()}</section><section class="bloco"><header><h2>Seguidores por dia</h2></header><div class="carta">${skelGrafico()}</div></section><section class="bloco"><header><h2>Vistas por Reel</h2></header><div class="carta">${skelGrafico()}</div></section>`;
    const [d, diario, leitura] = await Promise.all([api('/api/estudio/desempenho'), api('/api/instagram/diario').catch(() => ({ posts: [] })), api('/api/instagram/leitura').catch(() => null)]);
    if (leitura) { S.leitura = leitura; pintarBotaoLer(); pintarEstado(); }
    const L = S.leitura || {}; const f = d.funil; const c = d.conta || {}; const desde = DIAS_DO_PERIODO(); const hoje = hojeParis();
    const lidoEm = (L.ultima && L.ultima.situacao === 'concluida' && L.ultima.em) || c.atualizado_em || L.resumo_em || null;
    const fonteOlheiro = lidoEm ? `Olheiro · lido ${hora(lidoEm)}` : 'Olheiro · sem leitura';
    const proxima = L.proxima_automatica_em ? `próxima leitura automática às ${hora(L.proxima_automatica_em)}` : L.ligado ? 'leitura automática de hora em hora' : null;
    const btnLer = L.ligado && !L.rodando ? '<button class="btn mini" type="button" data-a="ler-agora">Ler agora</button>' : L.rodando ? '<span class="chip c">lendo a conta…</span>' : '<a class="btn mini" href="#sistema">Ver o que falta ligar</a>';
    const esperaOlheiro = L.rodando ? '<b>Lendo a conta agora.</b> O número aparece em 2 a 4 minutos.' : d.olheiro_ligado ? '<b>A última leitura não trouxe este número.</b> Aparece numa leitura nova.' : !L.ligado ? '<b>Aparece quando o Olheiro estiver ligado.</b> Falta a chave da Meta (IG_ACCESS_TOKEN) no EasyPanel.' : '<b>Aparece na primeira leitura.</b> O Olheiro lê a conta de hora em hora; « Ler agora » adianta.';

    // séries no período escolhido (7 / 30 / 90 dias)
    const hist = (d.seguidores_historico || []).filter((h) => h.dia >= desde);
    const novos = (d.novos_por_dia || []).filter((x) => x.dia >= desde);
    const novosTodos = d.novos_por_dia || [];
    const somaNovos = (de, ate) => { const l = novosTodos.filter((x) => x.dia >= de && x.dia < ate); return l.length ? l.reduce((s, x) => s + x.novos, 0) : null; };
    // « novos em 7 dias » comparado com os 7 anteriores: só quando a série da Meta cobre os 14 dias
    const cobre14 = novosTodos.length && novosTodos[0].dia <= diaMenos(14);
    const novos7 = c.seguidores_7d_fonte === 'meta_novos' ? c.seguidores_7d : somaNovos(diaMenos(7), hoje);
    const novos7ant = cobre14 ? somaNovos(diaMenos(14), diaMenos(7)) : null;
    const histTodo = d.seguidores_historico || [];
    const h7 = histTodo.find((h) => h.dia === diaMenos(7)); const h14 = histTodo.find((h) => h.dia === diaMenos(14));
    const varSeg7 = c.seguidores_7d != null ? c.seguidores_7d : null;
    const varSeg7Ant = h7 && h14 ? h7.seguidores - h14.seguidores : null;

    const linhaChave = (titulo, lista, rot) => `<div class="carta bloco"><div class="carta-cab"><p class="eyebrow">${titulo}</p><span class="eyebrow">${lista.length ? `${lista.length} grupo(s)` : ''}</span></div>${lista.length
      ? `<div class="tab-wrap"><table class="tab" style="min-width:420px"><thead><tr><th data-sort>${rot}</th><th class="n" data-sort>Reels</th><th class="n" data-sort>Seguidores</th><th class="n" data-sort>Vistas (mediana)</th><th class="n" data-sort>× mediana</th></tr></thead><tbody>${lista.map((g) => `<tr><td>${esc(rot === 'Fórmula' ? formulaNome(g.valor) : PILAR[g.valor] || g.valor)}</td><td class="n" data-v="${g.n}">${g.n}</td><td class="n" data-v="${g.abonnes_total ?? ''}">${n(g.abonnes_total)}</td><td class="n" data-v="${g.vues_mediane ?? ''}">${n(g.vues_mediane)}</td><td class="n" data-v="${g.multiple_mediane ?? ''}">${g.multiple_mediane == null ? '—' : `${seg(g.multiple_mediane)}×`}</td></tr>`).join('')}</tbody></table></div>`
      : `<p class="lista-vazia">Aparece quando houver Reel publicado, com o link do post, lido pelo Olheiro. Hoje: ${f.publicados} publicado(s), ${f.medidos} com números.</p>`}</div>`;

    // gráfico 1: seguidores por dia
    let g1;
    if (!L.ligado && !d.olheiro_ligado) g1 = faixaSem({ titulo: 'O Olheiro está desligado', texto: 'Sem a chave da Meta nada é lido da conta. O gráfico nasce na primeira leitura.', acao: '<a class="btn mini" href="#sistema">Ver o que falta ligar</a>' });
    else if (hist.length >= 2) g1 = `<div class="grafico-cab"><span class="leg"><i style="--c:#ff4fa3"></i>total de seguidores, lido pela Central</span><span class="eyebrow">${hist.length} dia(s) lidos${hist.length < S.periodo ? ` · o período pedido tem ${S.periodo}` : ''}</span></div>${graficoLinha(hist)}`;
    else if (novos.length) g1 = `<div class="grafico-cab"><span class="leg"><i style="--c:#ff4fa3"></i>novos seguidores por dia, contados pela Meta</span><span class="eyebrow">${novos.length} dia(s)</span></div>${graficoBarras(novos.map((x) => ({ rotulo: ddmm(x.dia), valor: x.novos, titulo: `${ddmm(x.dia)}: +${n(x.novos)} novo(s)` })), { aria: 'novos seguidores por dia', prefixo: '+' })}<p class="grafico-pe"><span>quem passou a seguir, sem descontar quem saiu</span><span>a linha do total aparece com ${Math.max(0, 2 - histTodo.length)} leitura(s) a mais da Central</span></p>`;
    else if (histTodo.length === 1) g1 = faixaSem({ titulo: `1 dia lido: ${n(histTodo[0].seguidores)} seguidores em ${ddmm(histTodo[0].dia)}`, texto: 'A linha precisa de 2 dias de leitura. Amanhã ela aparece sozinha.', quando: proxima });
    else if (L.rodando) g1 = `<div class="skel-grafico" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="left:${4 + i * 5.2}%;height:${30 + ((i * 37) % 60)}%"></i>`).join('')}</div><p class="grafico-pe"><span>lendo a conta desde ${hora(L.inicio)}…</span></p>`;
    else g1 = faixaSem({ titulo: 'Sem leitura da conta ainda', texto: 'O gráfico aparece na primeira leitura do Olheiro. Com 2 dias, vira a linha do total.', quando: proxima, acao: btnLer });

    // gráfico 2: vistas por Reel (diário do Olheiro), com os Reels do Studio em destaque
    const linksStudio = new Set((d.reels || []).filter((r) => r.lien).map((r) => chaveLink(r.lien)));
    const reelsDiario = (diario.posts || []).filter((p) => p.format === 'reel' && Number.isFinite(p.vues) && p.date >= desde).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    let g2;
    if (reelsDiario.length) g2 = `<div class="grafico-cab"><span class="leg"><i style="--c:#ff4fa3"></i>Reel da conta<i style="--c:#6fd3ff;margin-left:14px"></i>Reel escrito no Studio</span><span class="eyebrow">${reelsDiario.length} Reel(s) · mediana ${n(c.mediana_views_reels_30d)}</span></div>${graficoBarras(reelsDiario.map((p) => ({ rotulo: ddmm(p.date), valor: p.vues, destaque: linksStudio.has(chaveLink(p.lien)), titulo: `${ddmm(p.date)} · ${n(p.vues)} vistas${p.accroche ? ` · ${p.accroche}` : ''}` })), { aria: 'vistas por Reel' })}<p class="grafico-pe"><span>passe o mouse numa barra para ver o gancho</span><span>${fonteOlheiro}</span></p>`;
    else if (!L.ligado && !d.olheiro_ligado) g2 = faixaSem({ titulo: 'Aparece com o Olheiro ligado', texto: 'Cada barra é um Reel da conta com as vistas que a Meta informa.' });
    else if ((diario.posts || []).length) g2 = faixaSem({ titulo: `Nenhum Reel nos últimos ${S.periodo} dias`, texto: `O diário tem ${diario.posts.length} post(s), mas nenhum Reel com vistas neste período. Troque o período no topo.` });
    else g2 = faixaSem({ titulo: 'Sem Reel lido ainda', texto: 'Cada barra será um Reel da conta com as vistas que a Meta informa; os escritos no Studio ficam em azul.', quando: proxima, acao: btnLer });

    // tabela Reel por Reel, no período
    const reelsPeriodo = (d.reels || []).filter((r) => r.dia >= desde);
    const linhaReel = (r) => `<tr><td class="mono" data-v="${esc(r.dia)}">${ddmm(r.dia)}</td><td lang="fr">${r.lien ? `<a href="${esc(r.lien)}" target="_blank" rel="noopener noreferrer">${esc(r.titre)}</a>` : esc(r.titre)}</td><td>${esc(formulaNome(r.formule))}</td><td class="n" data-v="${r.note ?? ''}" style="color:${cor(r.note)}">${r.note ?? '—'}</td><td data-v="${esc(STATUS[r.status])}"><span class="chip ${r.status === 'publie' ? 'bom' : r.status === 'filme' ? 'atencao' : ''}">${esc(STATUS[r.status])}</span></td><td class="n${r.vues == null ? ' mudo' : ''}" data-v="${r.vues ?? ''}">${n(r.vues)}</td><td class="n${r.abonnes == null ? ' mudo' : ''}" data-v="${r.abonnes ?? ''}">${r.abonnes == null ? '—' : `+${n(r.abonnes)}`}</td><td class="n${r.multiple == null ? ' mudo' : ''}" data-v="${r.multiple ?? ''}">${r.multiple == null ? '—' : `${seg(r.multiple)}×`}</td></tr>`;
    const medidosMeta = 8; const progCal = Math.min(100, Math.round((f.medidos / medidosMeta) * 100));

    v.innerHTML = `${d.demo ? '<p class="aviso info"><b>Dados de ensaio.</b> Estes números foram gerados para testar a tela neste computador. Não são da conta real.</p>' : ''}
      ${d.lacunas.filter((l) => !/ainda não leu a conta/.test(l)).map((l) => `<p class="aviso">${esc(l)}</p>`).join('')}
      <section class="kpis">
        ${kpi({ rotulo: 'Seguidores', ajuda: c.username ? `@${c.username}` : '', valor: c.seguidores == null ? null : n(c.seguidores), destaque: true, variacao: delta(varSeg7, c.seguidores_7d_fonte === 'meta_novos' ? 'novos em 7 dias (Meta)' : 'em 7 dias', { semd: 'variação de 7 dias aparece com uma semana de leituras' }), fonte: fonteOlheiro, espera: esperaOlheiro, quando: proxima })}
        ${kpi({ rotulo: 'Novos em 7 dias', ajuda: 'Meta', valor: novos7 == null ? null : sinal(novos7), variacao: delta(novos7 != null && novos7ant != null ? novos7 - novos7ant : null, 'vs 7 dias anteriores', { semd: cobre14 ? 'sem base nos 7 anteriores' : 'comparação com os 7 dias anteriores aparece com 14 dias de série' }), fonte: fonteOlheiro, espera: esperaOlheiro, quando: proxima })}
        ${kpi({ rotulo: 'Por dia', ajuda: 'mediana', valor: d.ganho_mediano == null ? null : sinal(d.ganho_mediano), variacao: delta(varSeg7Ant != null && varSeg7 != null ? varSeg7 - varSeg7Ant : null, 'semana vs semana anterior', { semd: d.ganho_mediano_fonte === 'meta_novos' ? `mediana de ${novosTodos.length} dia(s) da Meta` : d.ganho_mediano_fonte === 'leituras' ? `mediana de ${histTodo.length} leitura(s) da Central` : '' }), fonte: fonteOlheiro, espera: esperaOlheiro, quando: proxima })}
        ${kpi({ rotulo: 'Vistas por Reel', ajuda: 'mediana · 30 dias', valor: c.mediana_views_reels_30d == null ? null : n(c.mediana_views_reels_30d), variacao: `<span class="delta semd">${reelsDiario.length ? `${reelsDiario.length} Reel(s) no período` : 'metade dos Reels fica acima deste número'}</span>`, fonte: fonteOlheiro, espera: esperaOlheiro, quando: proxima })}
      </section>
      <section class="bloco"><header><h2>Seguidores por dia</h2><p>${hist.length >= 2 ? 'total lido pela Central, uma vez por hora' : 'a linha do total nasce com 2 dias de leitura'}</p></header><div class="carta">${g1}</div></section>
      <section class="bloco"><header><h2>Vistas por Reel</h2><p>cada barra é um Reel publicado na conta</p></header><div class="carta">${g2}</div></section>
      <section class="grade2">
        <div class="carta bloco"><div class="carta-cab"><p class="eyebrow">Do roteiro ao resultado</p><span class="eyebrow">${f.escritos} escrito(s)</span></div>
          ${f.escritos ? `<div class="funil">${[['Escritos', f.escritos, 'o Studio escreveu'], ['Filmados', f.filmados, 'o Julien marcou como filmado'], ['Publicados', f.publicados, 'marcados como publicados'], ['Com números', f.medidos, 'publicados com link e lidos pelo Olheiro']].map(([t, q, ex], i) => `<div title="${esc(ex)}"><span>${t}</span><i style="--w:${(q / Math.max(1, f.escritos)) * 100}%;--o:${1 - i * 0.18}"></i><b>${q}</b></div>`).join('')}</div><p class="pt" style="font-size:13px">${f.descartados} descartado(s) pelo Julien. O que ele descarta, o Studio evita nos próximos pacotes.</p>`
            : vazio({ icone: 'reel', compacto: true, titulo: 'Nenhum roteiro escrito ainda', texto: 'Este funil conta cada Reel do Studio: escrito, filmado, publicado e com números da conta.', passos: ['<b>Gerar o pacote</b> em Hoje: 3 Reels em francês, medidos pelas travas.', '<b>Marcar</b> no cartão o que foi filmado e publicado, com o link do post.'], acoes: [S.saude && S.saude.ia_disponivel ? '<button class="btn mini pri" type="button" data-a="gerar">Gerar o primeiro pacote</button>' : '<a class="btn mini" href="#sistema">Ligar a IA</a>'] })}</div>
        <div class="carta bloco"><div class="carta-cab"><p class="eyebrow">A nota do gancho prevê resultado nesta conta?</p><span class="eyebrow">${f.medidos}/${medidosMeta}</span></div>
          ${d.calibragem.pronta ? `<p class="pt">${esc(d.calibragem.message)}</p><div class="funil"><div><span>Gancho forte</span><i style="--w:100%"></i><b>${n(d.calibragem.alto.vues_mediane)}</b></div><div><span>Demais</span><i style="--w:${d.calibragem.alto.vues_mediane ? Math.min(100, (d.calibragem.baixo.vues_mediane / d.calibragem.alto.vues_mediane) * 100) : 0}%;--o:.6"></i><b>${n(d.calibragem.baixo.vues_mediane)}</b></div></div>`
            : `<div class="progresso-meta"><div class="trilho"><i style="--w:${progCal}%"></i></div><small>${f.medidos} de ${medidosMeta} Reels publicados com link e lidos</small></div><p class="pt" style="font-size:13.5px">Com ${medidosMeta} Reels medidos o Studio compara as vistas dos ganchos FORTES (nota ≥ 75) com as dos demais. Antes disso seria horóscopo.</p>`}</div>
      </section>
      <section class="grade2">${linhaChave('Por fórmula de gancho', d.por_formule, 'Fórmula')}${linhaChave('Por pilar', d.por_pilier, 'Pilar')}</section>
      <section class="bloco"><header><h2>Reel por Reel</h2><p>${reelsPeriodo.length} de ${(d.reels || []).length} roteiro(s) nos últimos ${S.periodo} dias · clique no cabeçalho para ordenar</p></header>
        ${reelsPeriodo.length ? `<div class="carta tab-wrap"><table class="tab"><thead><tr><th data-sort aria-sort="descending">Dia</th><th data-sort>Reel</th><th data-sort>Fórmula</th><th class="n" data-sort>Gancho</th><th data-sort>Estado</th><th class="n" data-sort>Vistas</th><th class="n" data-sort>Seguidores</th><th class="n" data-sort>× mediana</th></tr></thead><tbody>${reelsPeriodo.map(linhaReel).join('')}</tbody></table></div>`
          : (d.reels || []).length ? `<div class="carta">${faixaSem({ titulo: `Nenhum roteiro nos últimos ${S.periodo} dias`, texto: `Há ${d.reels.length} roteiro(s) mais antigos. Troque o período no topo.` })}</div>` : `<div class="carta">${faixaSem({ titulo: 'Nenhum roteiro ainda', texto: 'Cada Reel escrito pelo Studio aparece aqui com nota do gancho, estado e, depois de publicado com link, as vistas e os seguidores que trouxe.' })}</div>`}</section>
      <p class="grafico-pe"><span>${fonteOlheiro}${proxima ? ` · ${proxima}` : ''}</span><span>Studio calculado às ${hora(d.gerado_em)}</span></p>`;
  }

  // ------------------------------------------------------------------ ARQUIVO e SISTEMA
  async function vArquivo(v) {
    await carregarBase();
    const tot = S.dias.reduce((a, d) => { for (const k of Object.keys(a)) a[k] += (d.contagem || {})[k] || 0; return a; }, { a_filmer: 0, filme: 0, publie: 0, ecarte: 0 });
    v.innerHTML = `<section class="abre"><p class="eyebrow">${S.dias.length} dia(s) com pacote${S.dias.length ? ` · ${tot.publie} publicado(s) · ${tot.filme} filmado(s) · ${tot.a_filmer} a filmar` : ''}</p><h2>Arquivo dos <em>pacotes</em></h2></section>
      ${S.dias.length ? `<div class="dias">${S.dias.map((d) => `<button class="dia-linha" type="button" data-dia="${esc(d.dia)}"><span><b>${esc(diaCurto(d.dia))}</b><br><span class="eyebrow">${d.modelo ? esc(String(d.modelo).replace('claude-', '')) : 'à mão'}</span></span><p lang="fr">${esc(d.tendance || d.reels.map((r) => r.titre).join(' · '))}</p><span class="pontos">${d.reels.map((r) => `<span class="chip ${r.status === 'publie' ? 'bom' : r.status === 'filme' ? 'atencao' : r.status === 'ecarte' ? '' : 'c'}" title="${esc(STATUS[r.status])}" lang="fr">${esc(r.titre)}${r.note != null ? ` · ${r.note}` : ''}</span>`).join('')}</span></button>`).join('')}</div>` : vazioSemPacote()}`;
  }
  function cartaoLeitura() {
    const L = S.leitura;
    if (!L) return '<p class="pt">lendo o estado…</p>';
    if (!L.ligado) return '<p class="aviso">Olheiro desligado: falta IG_ACCESS_TOKEN no EasyPanel. Sem ele nada é lido da conta.</p>';
    const u = L.ultima;
    return `<ul class="lista-prob">
      <li><b>${L.rodando ? 'AGORA' : 'ESTADO'}</b>${L.rodando ? `lendo a conta desde ${esc(hora(L.inicio))} (${esc(L.origem === 'botao' ? 'pedida pelo botão' : 'leitura automática')})` : u ? (u.situacao === 'concluida' ? `concluída às ${esc(hora(u.em))} em ${Math.round((u.ms || 0) / 1000)} s` : u.situacao === 'sem_credencial' ? `chave recusada pela Meta às ${esc(hora(u.em))}: ${esc(u.motivo || '')}` : `falhou às ${esc(hora(u.em))}: ${esc(u.motivo || 'ver o log')}`) : 'nenhuma leitura concluída nesta Central ainda'}</li>
      ${u && u.falhas_seguidas ? `<li class="aviso-l"><b>FALHAS</b>${u.falhas_seguidas} seguida(s) · log: ${esc(u.log || '')}</li>` : ''}
      <li><b>PRÓXIMA</b>${L.proxima_automatica_em ? `automática às ${esc(hora(L.proxima_automatica_em))} (a cada ${L.a_cada_min} min)` : 'sem hora prevista'}</li>
      ${L.resumo_em ? `<li><b>RESUMO</b>em disco, lido ${esc(quando(L.resumo_em))}</li>` : '<li><b>RESUMO</b>ainda não há resumo em disco</li>'}
      ${L.chave_vence_em ? `<li><b>CHAVE</b>vence em ${esc(ddmm(L.chave_vence_em))}</li>` : ''}
    </ul><div class="transporte">${L.rodando ? '' : '<button class="btn mini" type="button" data-a="ler-agora">Ler agora</button>'}<a class="btn mini" href="/sistema">Log das rotinas</a></div>`;
  }
  async function vSistema(v) {
    await carregarBase(); if (!S.leitura) await carregarEstado(); const s = S.saude; const p = s.progresso || {};
    const luz = (on, t, sub) => `<div class="luz${on ? ' on' : ''}"><i></i><div>${t}<small>${sub}</small></div></div>`;
    v.innerHTML = `<section class="abre"><p class="eyebrow">O que está ligado e o que falta</p><h2>Sistema do <em>Studio</em></h2><p class="pt">O Studio nunca publica, comenta ou responde. Ele escreve e mede; o Julien filma e publica. Ligar a rotina diária é decisão do fundador.</p></section>
      <section class="sis"><div class="carta">
          ${luz(s.ia_disponivel, 'Modelo de IA', s.ia_disponivel ? `${esc(s.modelo)} · esforço ${esc(s.effort)}` : 'falta ANTHROPIC_API_KEY na Central')}
          ${luz(s.rotina_ligada, 'Rotina diária', s.rotina_ligada ? 'o pacote nasce sozinho todo dia' : 'ESTUDIO_VIRAL=on liga; até lá, só pelo botão « Gerar pacote »')}
          ${luz(s.link_disponivel, 'Página do Julien', s.link_disponivel ? 'link assinado por dia, sem chave' : 'falta CHAUFFEUR_CONFIRMA_URL (e o segredo do link)')}
          ${luz(s.aviso_ligado, 'Aviso no WhatsApp do Julien', s.aviso_ligado ? 'uma linha com o link, pela Aria' : 'ESTUDIO_AVISAR=on + ARIA_TEAM_ALERT_SECRET')}
          ${luz(s.olheiro_leu, 'Números da conta (Olheiro)', s.olheiro_leu ? 'o pacote aprende com o que rendeu' : 'sem leitura: falta a chave da Meta (IG_ACCESS_TOKEN)')}
          ${luz(s.skill_em_dia !== false, 'Travas e voz da marca', s.skill_em_dia === false ? 'a cópia da skill está velha: rodar sincronizar-skill.js' : 'as mesmas regras da skill Wanted Chauffeur Studio')}</div>
        <div class="carta bloco"><p class="eyebrow">Leitura da conta (Olheiro)</p>${cartaoLeitura()}</div>
        <div class="carta bloco"><p class="eyebrow">Última rodada pelo painel</p>${p.inicio ? `<p>${esc(p.dia)} · começou ${esc(quando(p.inicio))}${p.fim ? ` · terminou ${esc(quando(p.fim))}` : ' · em curso'}</p><ul class="lista-prob">${(p.etapas || []).map((e) => `<li><b>${esc((ETAPAS.find((x) => x[0] === e.id) || [0, e.id])[1]).toUpperCase()}</b>${esc(e.detalhe)}</li>`).join('')}</ul>${p.erro ? `<p class="aviso ruim">${esc(p.erro)}</p>` : ''}${(p.lacunas || []).map((l) => `<p class="aviso">${esc(l)}</p>`).join('')}` : '<p class="pt">Nenhuma rodada disparada pelo painel desde que a Central subiu.</p>'}
          <p class="pt" style="font-size:13px">${s.dias} dia(s) com pacote · último: ${s.ultimo ? esc(diaLongo(s.ultimo)) : '—'} · hoje em Paris: ${esc(diaLongo(s.hoje))}</p></div></section>
      ${s.falta.length ? `<section class="bloco"><header><h2>Para ligar tudo</h2><p>No Easypanel, serviço da Central, aba Environment. Passo a passo em docs/runbooks/estudio-viral.md.</p></header>${s.falta.map((f) => `<p class="aviso">${esc(f)}</p>`).join('')}</section>` : '<p class="chip bom" style="width:fit-content">Tudo ligado</p>'}`;
  }

  // ------------------------------------------------------------------ eventos
  document.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button, a, .reel, label.solta, th[data-sort]'); if (!t) return;
    if (t.dataset.copiar !== undefined) { ev.stopPropagation(); return copiar(t.dataset.copiar); }
    if (t.dataset.status) { ev.stopPropagation(); return marcar(t.closest('.reel').dataset.reel, t.dataset.status); }
    if (t.classList.contains('reel')) { if (ev.target.closest('.ph')) return; const id = t.dataset.reel; if (id === S.sel) return; if (S.sujo && !window.confirm('Há alterações não salvas neste Reel. Descartar?')) return; S.sel = id; S.rascunho = null; $$('.reel').forEach((x) => x.classList.toggle('sel', x.dataset.reel === id)); pintarBancada(); $('#bancada').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.dataset.aba) { colher(); S.aba = t.dataset.aba; $$('.abas button').forEach((b) => { b.classList.toggle('on', b === t); b.setAttribute('aria-selected', b === t); }); return pintarAba(); }
    if (t.dataset.rem !== undefined) { t.closest('.linha-ed').remove(); return mexeu(true); }
    if (t.dataset.add) { colher(); const r = S.rascunho; const T = (S.medida.timeline.total || 10); if (t.dataset.add === 'plano') r.plans.push({ duree_s: 2, description: '' }); if (t.dataset.add === 'tela') r.texte_ecran.push({ quand: '', debut_s: Math.max(0, T - 3), fin_s: Math.max(1, T - 1), texte: '' }); if (t.dataset.add === 'voz') r.voix_off.push(''); pintarAba(); const ult = $$(`#ed-${{ plano: 'plans', tela: 'telas', voz: 'voz' }[t.dataset.add]} .linha-ed`).pop(); if (ult) (ult.querySelector('textarea, input[type="text"]') || ult.querySelector('input')).focus(); return; }
    if (t.dataset.usar) return usarGancho(t.dataset.usar);
    if (t.dataset.sug) { const i = $('#ia-inst'); i.value = i.value ? `${i.value.trim()}; ${t.dataset.sug}` : t.dataset.sug; return i.focus(); }
    if (t.dataset.modelo) { const a = $('#lab-t'); a.value = `${a.value.trim() ? `${a.value.trim()}\n` : ''}${t.dataset.modelo}`; a.scrollIntoView({ behavior: 'smooth', block: 'center' }); a.focus(); return medirLab(); }
    if (t.dataset.dia) { S.dia = t.dataset.dia; S.dados = null; location.hash = '#hoje'; return; }
    const a = t.dataset.a;
    if (a === 'guia-ok') { try { localStorage.setItem('wc_guia', '1'); } catch { /* sem armazenamento */ } const d = t.closest('details'); if (d) d.open = false; return; }
    if (a === 'recarregar') return rota();
    if (a === 'gerar') return gerar();
    if (a === 'ler-agora') return lerAgora();
    if (t.matches('th[data-sort]')) return ordenarTabela(t);
    if (t.dataset.periodo) { S.periodo = Number(t.dataset.periodo); try { localStorage.setItem('wc_periodo', String(S.periodo)); } catch { /* sem armazenamento */ } $$('#periodo button').forEach((b) => b.classList.toggle('on', b === t)); return S.rota === 'desempenho' ? rota() : null; }
    if (a === 'tocar') return S.player && S.player.alternar();
    if (a === 'voz') { const on = t.getAttribute('aria-pressed') !== 'true'; const ok = S.player.voz(on); t.setAttribute('aria-pressed', ok); t.textContent = ok ? 'Voz ligada' : 'Ouvir a voz'; if (ok) { S.player.ir(0); S.player.tocar(); } return; }
    if (a === 'srt') return baixarSrt();
    if (a === 'copiar-julien') { colher(); return copiar(textoJulien(S.rascunho), 'Roteiro copiado, em francês, pronto para o WhatsApp'); }
    if (a === 'copiar-legenda') { colher(); return copiar(`${S.rascunho.legende}\n${(S.rascunho.hashtags || []).join(' ')}`, 'Legenda copiada'); }
    if (a === 'descartar') { S.rascunho = null; pintarBancada(); return toast('Alterações descartadas'); }
    if (a === 'publicado') { const l = $('#ed-link').value.trim(); return marcar(S.sel, 'publie', l || null); }
    if (a === 'salvar') { colher(); t.disabled = true;
      try { const j = await api('/api/estudio/reel', { method: 'POST', body: { dia: S.dia, reel: { ...S.rascunho, voix_off: (S.rascunho.voix_off || []).filter((x) => x.trim()) }, motivo: S._viaIa ? 'ia' : 'edicao' } });
        const i = S.dados.pacote.reels.findIndex((x) => x.id === j.reel.id); S.dados.pacote.reels[i] = j.reel; S.dados.timeline[j.reel.id] = j.timeline; const ver = S.dados.pacote._verificacao; ver.medidas[j.reel.id] = j.medidas; ver.problemas = ver.problemas.filter((x) => x.reel !== j.reel.id).concat(j.problemas); S._viaIa = false;
        S.rascunho = null; S.sujo = false; destruirPlayers(); await vHoje($('#view')); toast('Salvo no pacote. A página do Julien já mostra a versão nova.'); }
      catch (e) { if (e.dados && e.dados.problemas) { S.medida = { ...S.medida, problemas: e.dados.problemas, medidas: e.dados.medidas || S.medida.medidas }; pintarRodape(); const pb = $('#b-prob'); if (pb) pb.innerHTML = listaProblemas(); } toast(e.message, true); t.disabled = false; }
      return; }
    if (a === 'ia-ganchos' || a === 'lab-ia') {
      const ideia = a === 'lab-ia' ? $('#lab-ideia').value.trim() : `${S.rascunho.idee} (titre : ${S.rascunho.titre})`; if (!ideia) return toast('Escreva a ideia do Reel em uma frase', true);
      const rot = t.textContent; t.disabled = true; t.textContent = 'Escrevendo e medindo…';
      try { const j = await api('/api/estudio/ganchos', { method: 'POST', body: { ideia, pilier: a === 'lab-ia' ? null : S.rascunho.pilier } });
        if (a === 'lab-ia') { const ta = $('#lab-t'); ta.value = `${ta.value.trim() ? `${ta.value.trim()}\n` : ''}${j.accroches.map((g) => `${g.voix} | ${g.ecran || ''}`).join('\n')}`; medirLab(); }
        else { S.iaGanchos = j.accroches; const el = $('#g-ia'); if (el) el.innerHTML = j.accroches.map((g) => cartaoGancho(g, true)).join(''); }
        toast(`${j.accroches.length} ganchos medidos${j.barrados ? ` · ${j.barrados} barrado(s) pelas travas` : ''}`); }
      catch (e) { toast(e.message, true); } finally { t.disabled = false; t.textContent = rot; }
      return; }
    if (a === 'ia-reescrever') {
      const inst = $('#ia-inst').value.trim(); if (!inst) return toast('Diga o que mudar', true);
      if (S.sujo && !window.confirm('A proposta substitui o rascunho atual, que tem alterações não salvas. Continuar?')) return;
      t.disabled = true; t.textContent = 'Reescrevendo e medindo…';
      try { const j = await api('/api/estudio/reescrever', { method: 'POST', body: { dia: S.dia, reel: S.sel, instrucao: inst } });
        if (!j.ok) { toast('A proposta do modelo foi barrada pelas travas e não foi carregada', true); const el = $('#b-painel'); el.insertAdjacentHTML('beforeend', `<ul class="lista-prob">${j.problemas.filter((x) => x.tipo === 'bloqueia').map((x) => `<li class="bloqueia"><b>BARRADO</b>${esc(x.detalhe)}</li>`).join('')}</ul>`); }
        else { S.rascunho = j.reel; S.medida = { medidas: j.medidas, problemas: j.problemas, timeline: j.timeline, ok: true }; S.sujo = true; S._viaIa = true; S.aba = 'roteiro'; const sel = S.sel; pintarBancada(); S.sel = sel; toast('Proposta carregada como rascunho. Confira a prévia e salve se gostar.'); } }
      catch (e) { toast(e.message, true); } finally { const b = $('[data-a="ia-reescrever"]'); if (b) { b.disabled = false; b.textContent = 'Reescrever e medir'; } }
      return; }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'lab-t') return medirLab();
    if (t.id === 'lab-leg') return medirLabLegenda();
    if (t.closest && t.closest('#b-painel') && (t.closest('.linha-ed') || t.id === 'ed-leg' || t.id === 'ed-tags')) mexeu();
  });
  document.addEventListener('change', (ev) => { if (ev.target.id === 'q-arq') lerImagem(ev.target.files[0]); });
  document.addEventListener('dragover', (ev) => { const s = ev.target.closest && ev.target.closest('#solta'); if (s) { ev.preventDefault(); s.classList.add('sobre'); } });
  document.addEventListener('dragleave', (ev) => { const s = ev.target.closest && ev.target.closest('#solta'); if (s) s.classList.remove('sobre'); });
  document.addEventListener('drop', (ev) => { const s = ev.target.closest && ev.target.closest('#solta'); if (s) { ev.preventDefault(); s.classList.remove('sobre'); lerImagem(ev.dataTransfer.files[0]); } });
  document.addEventListener('click', (ev) => { const p = ev.target.closest('#pistas'); if (!p || !S.player) return; const faixa = p.querySelector('.pista > div').getBoundingClientRect(); const f = Math.max(0, Math.min(1, (ev.clientX - faixa.left) / faixa.width)); S.player.ir(f * (S.medida.timeline.total || 0)); });
  $('#btn-gerar').addEventListener('click', gerar);
  $('#btn-ler').addEventListener('click', lerAgora);
  setInterval(() => { if (S.leitura && S.leitura.rodando) pintarBotaoLer(); }, 1000);
  $('#btn-link').addEventListener('click', () => { if (S.dados && S.dados.link) copiar(S.dados.link, 'Link da página do Julien copiado'); else { toast('Sem link: falta CHAUFFEUR_CONFIRMA_URL na Central. Veja Sistema.', true); } });
  $('#dia-ant').addEventListener('click', () => trocarDia(1)); $('#dia-prox').addEventListener('click', () => trocarDia(-1));
  function trocarDia(passo) { const i = S.dias.findIndex((d) => d.dia === S.dia); const alvo = S.dias[i + passo]; if (!alvo) return; if (S.sujo && !window.confirm('Há alterações não salvas. Descartar?')) return; S.dia = alvo.dia; S.dados = null; rota(); }
  document.addEventListener('wc:idioma', () => { if (!S.sujo) window.dispatchEvent(new HashChangeEvent('hashchange')); });
  window.addEventListener('hashchange', rota);
  window.addEventListener('beforeunload', (e) => { if (S.sujo) { e.preventDefault(); e.returnValue = ''; } });

  async function iniciar() { try { await carregarBase(); await rota(); } catch (e) { if (e.status !== 401) $('#view').innerHTML = `<div class="vazio"><h3>A Central não respondeu</h3><p>${esc(e.message)}</p><button class="btn" type="button" data-a="recarregar">Tentar de novo</button></div>`; } }
  iniciar();
})();
