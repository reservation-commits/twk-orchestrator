'use strict';
/**
 * Central · Wanted Chauffeur — a página /ride, as reservas e o painel (Fase 1, 19/11/2026).
 *
 * A reserva mora em agents/wanted-chauffeur/reservas.js (arquivo no volume hoje; Postgres quando a DDL rodar).
 *
 *   POST /api/chauffeur/reserva         ← a página /ride, ao clicar em "Préparer le message": a reserva inteira
 *                                          (código, produto, data, hora, pessoas, partida, destino, NOME de quem embarca,
 *                                          WhatsApp, recado, caixa de imagens). SEM chave: a página roda no navegador do
 *                                          cliente. Protegida por origem permitida, formato estrito e teto por endereço.
 *                                          Grava e avisa o Julien pela Aria (evento reserva:<codigo>), sem bloquear a resposta.
 *   POST /api/chauffeur/lead            ← compatibilidade com o protótipo de 18/11 (sem pessoa). Mesmas proteções.
 *   GET  /api/chauffeur/leads?dias=30   → painel: lista com status, contagens por origem, produto, dia e resultado (chave)
 *   POST /api/chauffeur/lead/resultado  → { codigo, resultado: orcado|confirmado|feito|perdido|cancelado, nota? } (chave)
 *   GET  /api/chauffeur/reserva/:codigo → uma reserva, com a linha do tempo (chave)
 *   GET  /api/chauffeur/links           → os links por rede, cada um com a sua letra (chave)
 *   GET/POST /c/<codigo>?t=<token>      ← Fase 2: a página do Julien (do link no aviso): ficha + "Confirmer"/"Refuser".
 *                                          Confirmar manda ao cliente o template wc_ride_confirmed (cliente.js), uma vez.
 *                                          Marcar `confirmado` no painel tem o mesmo efeito (mudarStatus).
 *
 * A página pública é servida pelo server.js em /ride (public/ride/). Em produção o front de theworldkeys.com faz
 * rewrite de /ride para a Central, ou ride.theworldkeys.com aponta direto para cá.
 */
const fs = require('node:fs');
const path = require('node:path');

const AGENTS_DIR = process.env.TWK_AGENTS_DIR ? path.resolve(process.env.TWK_AGENTS_DIR) : path.join(__dirname, '..', 'agents');
const reservasMod = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'reservas.js'));
const avisar = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'avisar.js'));
const confirmar = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'confirmar.js')); // Fase 2: link de confirmação do Julien (/c/<codigo>?t=…)
const agendaMod = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'agenda.js')); // 22/11: datas e horários livres (corridas confirmadas + bloqueios)
const cliente = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'cliente.js')); // Fase 2: confirmação e lembretes ao cliente pela Meta
const despesasMod = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'despesas.js')); // 1.3.0 (16/12): despesas do carro e caixa por corrida (« terminé »)
const calendario = require(path.join(AGENTS_DIR, 'wanted-chauffeur', 'calendario.js')); // 1.3.0: agenda em iCal para o calendário do celular

const { ORIGENS, PRODUTOS, PRODUTO_NOME, STATUS, STATUS_FINAL, RE_CODIGO } = reservasMod;
const RESULTADOS = STATUS.filter((s) => s !== 'pedido');
const PAGINA = 'https://ride.theworldkeys.com/'; // 23/11: subdomínio hospedado pelo dev junto da plataforma

function criar({ stateDir, env = process.env, agora = () => Date.now(), fetchImpl = globalThis.fetch, log = console.log, sentinels = null }) {
  const dir = path.join(stateDir, 'agents', 'wanted-chauffeur');
  const origensPermitidas = String(env.CHAUFFEUR_ORIGINS || 'https://ride.theworldkeys.com,https://theworldkeys.com,https://www.theworldkeys.com')
    .split(',').map((s) => s.trim()).filter(Boolean);
  const TETO_POR_IP = Number(env.CHAUFFEUR_TETO_HORA || 30);
  const porIp = new Map(); // ip → [timestamps da última hora]
  const cfgAviso = avisar.config(env);

  // O armazém abre uma vez (banco ou arquivo) e as rotas esperam por ele.
  let store = null;
  const pronto = reservasMod.abrir({ dir, env, agora, log }).then(async (s) => {
    store = s;
    if (s.modo === 'arquivo') {
      try { const r = await s.importarLeadsAntigos(path.join(stateDir, 'chauffeur-leads.jsonl'), path.join(stateDir, 'chauffeur-leads-resultados.jsonl')); if (r.importados) log(`[chauffeur] ${r.importados} pedido(s) do plano B importados para as reservas`); } catch (e) { log(`[chauffeur] importação do plano B falhou: ${e.message}`); }
    }
    return s;
  });
  const armazem = () => pronto;
  const caixa = despesasMod.abrir({ dir, agora }); // arquivos no mesmo diretório das reservas (vale em modo arquivo e banco)

  function excedeuTeto(ip) {
    const t = agora(); const lista = (porIp.get(ip) || []).filter((x) => t - x < 3_600_000);
    lista.push(t); porIp.set(ip, lista);
    if (porIp.size > 5000) porIp.clear(); // memória limitada: zera e recomeça
    return lista.length > TETO_POR_IP;
  }

  function cors(req, res) {
    const origem = req.headers.origin || '';
    // Mesma origem (a página servida pela própria Central) não manda Origin em POST simples: aceita quando não há Origin
    // e o Host bate, ou quando a origem está na lista.
    if (!origem) return true;
    if (!origensPermitidas.includes(origem) && !mesmaOrigem(req, origem)) return false;
    res.setHeader('access-control-allow-origin', origem);
    res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
    res.setHeader('access-control-allow-headers', 'content-type');
    res.setHeader('access-control-max-age', '600');
    res.setHeader('vary', 'origin');
    return true;
  }
  function mesmaOrigem(req, origem) {
    try { const h = String(req.headers['x-forwarded-host'] || req.headers.host || ''); return !!h && new URL(origem).host === h; } catch { return false; }
  }

  const lerCorpo = (req, max) => new Promise((ok) => { let body = ''; req.on('data', (c) => { body += c; if (body.length > max) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(body)); } catch { ok(null); } }); });

  /** Aviso ao Julien pela Aria; nunca atrasa a resposta à página. Falha vira evento + Ação na Central. */
  async function avisarNova(reserva) {
    if (!cfgAviso.novaReserva) return;
    const s = await armazem();
    try {
      const link = confirmar.link(reserva.codigo, env); // null sem CHAUFFEUR_CONFIRMA_URL + segredo: o aviso sai sem botão
      const r = await avisar.avisarEquipe({ ...cfgAviso, para: cfgAviso.julien, sistema: 'Wanted Chauffeur · nouvelle demande', situacao: avisar.textoNovaReserva(reserva, link), evento: `reserva:${reserva.codigo}`, fetchImpl });
      if (r.ok) { await s.evento({ codigo: reserva.codigo, tipo: 'aviso', valor: 'nova_reserva', nota: r.desfecho, por: 'central' }); log(`[chauffeur] ${reserva.codigo}: Julien avisado (${r.desfecho})`); return; }
      throw new Error(r.desfecho);
    } catch (e) {
      const motivo = String(e && e.message || e).slice(0, 160);
      log(`[chauffeur] ${reserva.codigo}: aviso ao Julien NÃO saiu (${motivo})`);
      try { await s.evento({ codigo: reserva.codigo, tipo: 'aviso', valor: 'nova_reserva_falhou', nota: motivo.replace(/(\+|\b0)\d(?:[ .-]?\d){8,}/g, '…'), por: 'central' }); } catch { /* registro */ }
      if (sentinels) { try { sentinels.upsert(stateDir, { origem: 'vigia', agente: 'wanted-chauffeur', regra: 'aviso_nova_reserva_falhou', severidade: 'alta', titulo: 'Pedido de corrida chegou e o Julien não foi avisado', detalhe: `${reserva.codigo}: ${motivo}. Conferir ARIA_TEAM_ALERT_SECRET e a lista TEAM_ALERT_TO da Aria.`, evidencia: [{ metrica: 'codigo', antes: '', depois: reserva.codigo }] }); } catch { /* fila */ } }
    }
  }

  /** Mudança de status com os efeitos: confirmado → confirmação ao cliente (uma vez). Devolve o evento + `cliente`. */
  async function mudarStatus({ codigo, status, nota, por, pagamento = null }) {
    const s = await armazem();
    const v = reservasMod.validarEvento({ codigo, status, nota, por });
    if (v.erro) return { status: 400, erro: v.erro };
    if (v.evento.valor === 'pedido') return { status: 400, erro: `resultado: ${RESULTADOS.join(', ')}` };
    // 1.3.0: « terminé » traz o que foi recebido (centavos inteiros + forma). Só com status feito; validado ANTES do evento.
    if (pagamento != null && v.evento.valor !== 'feito') return { status: 400, erro: 'pagamento só com status feito' };
    if (pagamento != null) { const vp = despesasMod.validarPagamento(pagamento); if (vp.erro) return { status: 400, erro: vp.erro }; }
    const r = await s.evento(v.evento);
    if (r.status !== 200) return r;
    if (pagamento != null) { const p = caixa.registrarPagamento({ codigo: v.evento.codigo, ...pagamento, por }); if (p.ok) r.pagamento = p.pagamento; }
    cacheAgenda.clear(); // confirmar ou cancelar (pelo painel ou pelo link do Julien) muda a agenda pública
    if (v.evento.valor === 'confirmado') {
      const reserva = await s.obter(v.evento.codigo);
      const c = await cliente.enviar({ store: s, reserva, tipo: 'confirmacao_cliente', env, fetchImpl, log });
      return { ...r, cliente: c };
    }
    return r;
  }

  /** Página e decisão do Julien pelo link do aviso (público, protegido pelo token). Devolve true se tratou. */
  function tratarConfirmacao(req, res, u) {
    const m = /^\/c\/([A-Za-z0-9-]{10,12})\/?$/.exec(u.pathname);
    if (!m) return false;
    const codigo = m[1].toUpperCase(); const t = u.searchParams.get('t') || '';
    const html = (code, body) => { res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(body); };
    (async () => {
      if (!RE_CODIGO.test(codigo) || !confirmar.tokenValido(codigo, t, env)) return html(404, confirmar.paginaErro());
      const s = await armazem();
      const r = await s.obter(codigo);
      if (!r) return html(404, confirmar.paginaErro());
      if (req.method === 'GET') return html(200, confirmar.pagina(r, { t }));
      if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
      const corpo = await new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 2_000) req.destroy(); }); req.on('end', () => ok(b)); });
      const decisao = new URLSearchParams(corpo).get('decision');
      if (decisao !== 'confirmer' && decisao !== 'refuser') return html(400, confirmar.pagina(r, { t, mensagem: 'Choix inconnu.' }));
      if (r.status !== 'pedido' && r.status !== 'orcado') return html(200, confirmar.pagina(r, { t, mensagem: 'Cette demande a déjà une réponse.' }));
      const novo = decisao === 'confirmer' ? 'confirmado' : 'perdido';
      const x = await mudarStatus({ codigo, status: novo, por: 'julien', nota: decisao === 'refuser' ? 'refusée par Julien (lien)' : 'confirmée par Julien (lien)' });
      if (x.status !== 200) return html(500, confirmar.pagina(r, { t, mensagem: `Erreur : ${x.erro || x.status}` }));
      const depois = await s.obter(codigo);
      log(`[chauffeur] ${codigo}: Julien ${decisao === 'confirmer' ? 'confirmou' : 'recusou'} pelo link${x.cliente ? ` · cliente: ${x.cliente.enviado ? 'confirmação enviada' : x.cliente.motivo}` : ''}`);
      return html(200, confirmar.pagina(depois, { t, mensagem: decisao === 'confirmer' ? 'Course confirmée.' : 'Demande refusée.', envioCliente: decisao === 'confirmer' ? !!(x.cliente && x.cliente.enviado) : null }));
    })().catch((e) => { log(`[chauffeur] /c erro: ${e.message}`); try { html(500, confirmar.paginaErro()); } catch { /* já respondido */ } });
    return true;
  }

  // ---------------------------------------------------------------- camada 1 (11/12/2026): a operação do dia e a ficha do cliente
  /** O que o Julien abre de manhã: as corridas do dia em ordem de hora, os pedidos parados (qualquer dia, ainda por responder),
   *  o que vem amanhã e os bloqueios do dia. Nunca envia nada; cada decisão continua passando por mudarStatus. */
  async function hoje({ dia } = {}) {
    const s = await armazem();
    const ref = agendaMod.paris(agora());
    const d = dia || ref.data;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { status: 400, erro: 'dia AAAA-MM-DD' };
    const amanha = agendaMod.somarDias(d, 1);
    const [doDia, deAmanha, vivas] = await Promise.all([s.doDia(d), s.doDia(amanha), s.listar({ dias: 90 })]);
    const corridas = doDia.filter((r) => !['perdido', 'cancelado'].includes(r.status));
    const encerradas = doDia.filter((r) => ['perdido', 'cancelado'].includes(r.status));
    const limite = agora() - cfgAviso.pendenteMin * 60_000;
    // Parado = ainda `pedido`, chegou há mais de pendente_min e a corrida ainda não passou (data ≥ hoje, ou sem data).
    const parados = vivas.filter((r) => r.status === 'pedido' && Date.parse(r.criado_em) <= limite && (!r.data || r.data >= ref.data))
      .map((r) => ({ ...r, parado_min: Math.round((agora() - Date.parse(r.criado_em)) / 60_000) }))
      .sort((a, b) => b.parado_min - a.parado_min);
    const aResponder = vivas.filter((r) => ['pedido', 'orcado'].includes(r.status) && (!r.data || r.data >= ref.data)).length;
    const minAgora = d === ref.data ? ref.min : null;
    const proxima = minAgora == null ? null : corridas.find((r) => ['confirmado', 'orcado', 'pedido'].includes(r.status) && agendaMod.horaParaMin(r.hora) != null && agendaMod.horaParaMin(r.hora) >= minAgora) || null;
    const bloqueios = agendaMod.lerBloqueios(dir).filter((b) => b.data <= d && (b.ate_data || b.data) >= d);
    return {
      status: 200, dia: d, hoje: ref.data, agora_paris: agendaMod.minParaHora(ref.min), gerado_em: new Date(agora()).toISOString(),
      corridas, encerradas, proxima, parados, pendente_min: cfgAviso.pendenteMin,
      amanha: { dia: amanha, total: deAmanha.filter((r) => !['perdido', 'cancelado'].includes(r.status)).length, confirmadas: deAmanha.filter((r) => r.status === 'confirmado').length },
      a_responder: aResponder, bloqueios,
      totais: { confirmadas: corridas.filter((r) => r.status === 'confirmado').length, feitas: corridas.filter((r) => r.status === 'feito').length, por_responder: corridas.filter((r) => ['pedido', 'orcado'].includes(r.status)).length, valor_confirmado_cent: corridas.filter((r) => ['confirmado', 'feito'].includes(r.status)).reduce((t, r) => t + (r.valor_cent || 0), 0) },
      modo: s.modo,
    };
  }

  /** A ficha de um cliente: todas as corridas de um WhatsApp (ou de um nome, quando não há WhatsApp), do mais recente ao mais antigo,
   *  com o resumo que faz a segunda corrida parecer serviço de hotel: idioma, de onde costuma partir, produtos, última corrida.
   *  Nunca sai daqui: é leitura para quem está logado. */
  async function fichaCliente({ whatsapp, nome, codigo } = {}) {
    const s = await armazem();
    let w = whatsapp ? reservasMod.normalizarWhatsapp(String(whatsapp)) : null;
    if (w && w.erro) return { status: 400, erro: w.erro };
    w = w && w.valor ? w.valor : (typeof w === 'string' ? w : null);
    if (codigo) { const r = await s.obter(String(codigo).toUpperCase()); if (!r) return { status: 404, erro: `${codigo} não está nas reservas` }; w = r.whatsapp || null; nome = nome || r.nome; }
    const k = nome ? reservasMod.chaveNome(nome) : '';
    if (!w && k.length < 2) return { status: 400, erro: 'informe o WhatsApp, o nome ou o código' };
    const todas = (await s.listar({ dias: 365 })).filter((r) => !r.anonimizado_em && (w ? r.whatsapp === w : (r.nome && reservasMod.chaveNome(r.nome) === k)));
    if (!todas.length) return { status: 404, erro: 'nenhuma corrida deste cliente nos últimos 365 dias' };
    const porData = todas.slice().sort((a, b) => ((a.data || a.criado_em) < (b.data || b.criado_em) ? 1 : -1));
    const contar = (chave) => { const c = {}; for (const r of todas) { const v = r[chave]; if (v) c[v] = (c[v] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]); };
    const feitas = todas.filter((r) => r.status === 'feito');
    const ultima = porData.find((r) => ['feito', 'confirmado'].includes(r.status)) || porData[0];
    return {
      status: 200,
      cliente: { nome: ultima.nome || porData[0].nome || null, whatsapp: w, whatsapp_mascarado: porData[0].whatsapp_mascarado, idioma: (contar('idioma')[0] || [null])[0], partida_habitual: (contar('partida')[0] || [null])[0], origem_habitual: (contar('origem_nome')[0] || [null])[0] },
      resumo: { corridas: todas.length, feitas: feitas.length, confirmadas: todas.filter((r) => r.status === 'confirmado').length, canceladas: todas.filter((r) => r.status === 'cancelado').length, perdidas: todas.filter((r) => r.status === 'perdido').length, valor_feito_cent: feitas.reduce((t, r) => t + (r.valor_cent || 0), 0), primeira: porData[porData.length - 1].data || porData[porData.length - 1].criado_em.slice(0, 10), ultima: ultima.data || ultima.criado_em.slice(0, 10), produtos: contar('produto_nome').map(([p, n]) => `${p} ×${n}`) },
      recados: todas.filter((r) => r.recado).map((r) => ({ codigo: r.codigo, data: r.data, recado: r.recado })).slice(0, 10),
      corridas: porData,
    };
  }

  /** Lista e contagens para o painel. `dias` conta pela data de criação. */
  async function painel({ dias = 30 } = {}) {
    const s = await armazem();
    const reservas = await s.listar({ dias });
    const contar = (chave) => { const c = {}; for (const r of reservas) { const k = r[chave] || '—'; c[k] = (c[k] || 0) + 1; } return c; };
    const porDia = {}; for (const r of reservas) { const d = r.criado_em.slice(0, 10); porDia[d] = (porDia[d] || 0) + 1; }
    const resultados = contar('status');
    const viraram = (resultados.confirmado || 0) + (resultados.feito || 0);
    const semAviso = reservas.filter((r) => r.status === 'pedido' && !r.avisos.includes('nova_reserva')).length;
    const lacunas = [];
    if (!reservas.length) lacunas.push('Nenhum pedido no período: ou a página /ride ainda não está no ar, ou ninguém pediu.');
    if (s.aviso) lacunas.push(s.aviso);
    if (!cfgAviso.segredo) lacunas.push('ARIA_TEAM_ALERT_SECRET ausente na Central: o Julien não recebe o aviso de pedido novo.');
    if (semAviso) lacunas.push(`${semAviso} pedido(s) sem o aviso ao Julien registrado.`);
    if (!confirmar.link('WTD-R-AAAA', env)) lacunas.push('Sem CHAUFFEUR_CONFIRMA_URL (+ segredo): o aviso ao Julien sai sem o link de confirmar; o status é marcado aqui.');
    const cl = cliente.statusLinha(cliente.config(env));
    if (cl !== 'on') lacunas.push(`Mensagens ao cliente: ${cl}. Confirmação e lembretes não saem.`);
    return {
      gerado_em: new Date(agora()).toISOString(), dias: Number(dias) || 30, modo: s.modo, total_historico: await s.total(),
      total: reservas.length, viraram_corrida: viraram, taxa_conversao_pct: reservas.length ? Math.round((viraram / reservas.length) * 100) : 0,
      valor_confirmado_cent: reservas.filter((r) => r.status === 'confirmado' || r.status === 'feito').reduce((a, r) => a + (r.valor_cent || 0), 0),
      por_origem: Object.fromEntries(Object.entries(contar('origem')).map(([k, v]) => [ORIGENS[k] || k, v])),
      por_produto: Object.fromEntries(Object.entries(contar('produto')).map(([k, v]) => [PRODUTO_NOME[k] || k, v])),
      por_dia: Object.entries(porDia).sort().map(([dia, n]) => ({ dia, n })),
      por_resultado: resultados,
      // o painel fica atrás da chave; o WhatsApp vai mascarado e o número inteiro só na ficha da reserva
      pedidos: reservas.slice(0, 500).map((r) => ({ ...r, whatsapp: undefined })),
      origens: ORIGENS, resultados_possiveis: RESULTADOS, lacunas,
    };
  }

  function links() {
    const base = env.CHAUFFEUR_PAGINA || PAGINA;
    return { pagina: base, links: Object.entries(ORIGENS).filter(([k]) => k !== 'R').map(([k, nome]) => ({ origem: k, rede: nome, url: `${base}?o=${k}`, uso: k === 'H' ? 'cartão e QR entregues aos hotéis' : k === 'S' ? 'botões do site theworldkeys.com' : `link na bio do @wantedchauffeur no ${nome}` })) };
  }

  /** Consulta pública da agenda (a página pinta dias e horários). Cache de 30 s por faixa; sem nomes, sem motivos. */
  const cacheAgenda = new Map();
  async function disponibilidadePublica(de, dias) {
    const chave = `${de || ''}|${dias || ''}`; const t = agora(); const c = cacheAgenda.get(chave);
    if (c && t - c.em < 30_000) return c.valor;
    const valor = await agendaMod.ocupacao({ store: await armazem(), dir, de, dias, agora: t, env });
    if (cacheAgenda.size > 200) cacheAgenda.clear();
    cacheAgenda.set(chave, { em: t, valor });
    return valor;
  }

  /** Rotas PÚBLICAS (antes da chave): a agenda, o POST da reserva e o POST do lead antigo. Devolve true se tratou. */
  /** 1.3.0: GET /calendario/<usuario>.ics?t=<token> — a agenda assinável. Público por natureza (os apps de calendário não mandam cabeçalho), protegido pelo token HMAC por pessoa. */
  function tratarCalendario(req, res, u) {
    const m = /^\/calendario\/([a-z0-9_-]{2,24})\.ics$/.exec(u.pathname);
    if (!m) return false;
    const usuario = m[1]; const t = u.searchParams.get('t') || '';
    (async () => {
      if (!calendario.tokenValido(usuario, t, env)) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('introuvable'); }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      const s = await armazem();
      const hoje = agendaMod.paris(agora()).data;
      const [confirmadas, feitas] = await Promise.all([s.porStatus('confirmado'), s.porStatus('feito', { desde: agendaMod.somarDias(hoje, -30) })]);
      const cfg = agendaMod.config(env);
      const corpo = calendario.ics({ reservas: [...confirmadas, ...feitas], bloqueios: agendaMod.lerBloqueios(dir), duracao: (p, h) => agendaMod.duracao(p, h, cfg), agora: agora() });
      res.writeHead(200, { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="wanted.ics"', 'cache-control': 'private, max-age=300' });
      res.end(req.method === 'HEAD' ? undefined : corpo);
    })().catch((e) => { log(`[chauffeur] calendário falhou: ${e.message}`); try { res.writeHead(500); res.end(); } catch { /* já respondido */ } });
    return true;
  }

  function tratarPublico(req, res, u, json) {
    if (tratarConfirmacao(req, res, u)) return true;
    if (tratarCalendario(req, res, u)) return true;
    if (u.pathname === '/api/chauffeur/disponibilidade') {
      const permitido = cors(req, res);
      if (req.method === 'OPTIONS') { res.writeHead(permitido ? 204 : 403); res.end(); return true; }
      if (req.method !== 'GET') { json(res, 405, { error: 'GET' }); return true; }
      if (!permitido) { json(res, 403, { error: 'origem não permitida' }); return true; }
      const de = u.searchParams.get('de'); const dias = u.searchParams.get('dias');
      if (de && !/^\d{4}-\d{2}-\d{2}$/.test(de)) { json(res, 400, { error: 'de no formato AAAA-MM-DD' }); return true; }
      disponibilidadePublica(de, dias).then((v) => json(res, 200, v))
        .catch((e) => { log(`[chauffeur] agenda falhou: ${e.message}`); json(res, 500, { error: 'agenda indisponível' }); });
      return true;
    }
    const rota = u.pathname === '/api/chauffeur/reserva' ? 'reserva' : u.pathname === '/api/chauffeur/lead' ? 'lead' : null;
    if (!rota) return false;
    const permitido = cors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(permitido ? 204 : 403); res.end(); return true; }
    if (req.method !== 'POST') { json(res, 405, { error: 'POST' }); return true; }
    if (!permitido) { json(res, 403, { error: 'origem não permitida' }); return true; }
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (excedeuTeto(ip)) { json(res, 429, { error: 'muitos pedidos deste endereço; tente mais tarde' }); return true; }
    lerCorpo(req, 4_000).then(async (corpo) => {
      if (!corpo) return json(res, 400, { error: 'JSON inválido' });
      const v = reservasMod.validar(corpo, { exigirPessoa: rota === 'reserva' });
      if (v.erro) return json(res, 400, { error: v.erro });
      try {
        const s = await armazem();
        // Conferência da agenda só na rota nova (a página manda data e hora). Erro ao calcular não perde o pedido: registra e grava.
        if (rota === 'reserva') {
          let barrado = null;
          try { barrado = await agendaMod.conferir({ store: s, dir, reserva: v.reserva, agora: agora(), env }); }
          catch (e) { log(`[chauffeur] conferência da agenda falhou (${e.message}); pedido gravado sem conferir`); }
          if (barrado) return json(res, 409, { error: barrado.mensagem, motivo: barrado.motivo });
        }
        const r = await s.criar(v.reserva);
        if (r.status === 201) cacheAgenda.clear();
        json(res, r.status, { ok: true, codigo: r.codigo, repetido: !!r.repetido });
        if (r.status === 201 && rota === 'reserva') avisarNova(v.reserva).catch(() => {});
      } catch (e) { log(`[chauffeur] gravação falhou: ${e.message}`); json(res, 500, { error: 'não foi possível gravar a reserva' }); }
    });
    return true;
  }

  // ---------------------------------------------------------------- v4.19 (09/12/2026): a assistente do Julien (Aria v29)
  // A Aria, no modo Wanted, chama estas rotas com a chave da Central. O Julien dita; a Aria lê de volta; só então grava aqui.

  /** Registro pela equipe: reserva já confirmada (ou orçada), origem R/H, autor Julien, sem teto por endereço. */
  async function registrarPelaEquipe(corpo) {
    if (!corpo || typeof corpo !== 'object') return { status: 400, erro: 'corpo inválido' };
    const origem = /^[HR]$/.test(String(corpo.origem || '').toUpperCase()) ? String(corpo.origem).toUpperCase() : 'R';
    const statusInicial = corpo.status === 'orcado' ? 'orcado' : 'confirmado';
    const por = String(corpo.por || 'julien').slice(0, 40);
    const s = await armazem();
    let codigo = reservasMod.gerarCodigo(origem);
    for (let i = 0; i < 5 && (await s.obter(codigo)); i++) codigo = reservasMod.gerarCodigo(origem); // colisão é raríssima (32^4)
    const v = reservasMod.validar({ ...corpo, codigo, origem }, { exigirPessoa: true });
    if (v.erro) return { status: 400, erro: v.erro };
    if (!v.reserva.data || !v.reserva.hora) return { status: 400, erro: 'data e hora são obrigatórias no registro pela equipe' };
    const barrado = await agendaMod.conferir({ store: s, dir, reserva: v.reserva, agora: agora(), env });
    if (barrado) return { status: 409, erro: barrado.mensagem, motivo: barrado.motivo };
    // preço dito pelo Julien diferente da tabela: fica o dele, com a tabela ao lado no evento (decisão dele, registrada; a Aria nunca propõe)
    const tabela = v.reserva.valor_cent; let ajuste = null;
    if (corpo.valor_cent != null && corpo.valor_cent !== '') {
      const n = Number(corpo.valor_cent);
      if (!(Number.isInteger(n) && n >= 0 && n <= 5_000_000)) return { status: 400, erro: 'valor_cent inteiro em centavos' };
      if (n !== tabela) { v.reserva.valor_cent = n; ajuste = { tabela_cent: tabela, dito_cent: n }; }
    }
    const r = await s.criar(v.reserva);
    if (r.status !== 201) return { status: 500, erro: 'não foi possível gravar' };
    cacheAgenda.clear();
    await s.evento({ codigo, tipo: 'aviso', valor: 'registro_equipe', nota: `enregistrée par ${por} (assistante)`, por });
    if (ajuste) await s.evento({ codigo, tipo: 'aviso', valor: 'preco_ajustado', nota: `tabela ${ajuste.tabela_cent} → dito ${ajuste.dito_cent} (centavos)`, por });
    const x = await mudarStatus({ codigo, status: statusInicial, por, nota: statusInicial === 'confirmado' ? `confirmée par ${por} (assistante)` : `devis par ${por} (assistante)` });
    if (x.status !== 200) return { status: 500, erro: x.erro || 'status não gravado', codigo };
    const reserva = await s.obter(codigo);
    log(`[chauffeur] ${codigo}: registrada pela equipe (${por}, ${statusInicial})${x.cliente ? ` · cliente: ${x.cliente.enviado ? 'confirmação enviada' : x.cliente.motivo}` : ''}`);
    return { status: 201, ok: true, codigo, reserva, preco_ajustado: ajuste, cliente: x.cliente || null };
  }

  /** Alteração de campos de uma reserva viva; data/hora passam pela agenda (ignorando a própria corrida). */
  async function alterar(codigo, corpo) {
    const s = await armazem();
    const atual = await s.obter(codigo);
    if (!atual) return { status: 404, erro: `${codigo} não está nas reservas` };
    if (STATUS_FINAL.includes(atual.status)) return { status: 409, erro: `reserva ${atual.status}: não se altera; registre uma nova` };
    const v = reservasMod.validarAtualizacao(corpo);
    if (v.erro) return { status: 400, erro: v.erro };
    const campos = v.campos;
    if (campos.produto) delete campos.produto;
    if (campos.horas != null && atual.produto !== 'mad') delete campos.horas;
    if (campos.horas != null && campos.valor_cent == null) campos.valor_cent = reservasMod.valorCent('mad', campos.horas);
    const nova = { ...atual, ...campos };
    if (campos.data || campos.hora) {
      const barrado = await agendaMod.conferir({ store: s, dir, reserva: nova, agora: agora(), env, ignorar: codigo });
      if (barrado) return { status: 409, erro: barrado.mensagem, motivo: barrado.motivo };
    }
    const r = await s.atualizar(codigo, campos);
    if (r.status !== 200) return r;
    cacheAgenda.clear();
    const por = String((corpo && corpo.por) || 'julien').slice(0, 40);
    const mudou = Object.keys(campos).filter((k) => k !== 'whatsapp').map((k) => `${k}: ${atual[k] == null ? '—' : atual[k]} → ${campos[k] == null ? '—' : campos[k]}`).join(' · ');
    await s.evento({ codigo, tipo: 'aviso', valor: 'alterado', nota: (campos.whatsapp !== undefined ? (mudou ? mudou + ' · ' : '') + 'whatsapp alterado' : mudou).slice(0, 200), por });
    return { status: 200, ok: true, codigo, reserva: await s.obter(codigo), antes: { data: atual.data, hora: atual.hora, pessoas: atual.pessoas, partida: atual.partida, destino: atual.destino, valor_cent: atual.valor_cent }, campos };
  }

  /** Resumo por período (datas da corrida): corridas e euros por status, produto e porta. Sem telefone. */
  async function resumo({ de, ate }) {
    const s = await armazem();
    const hoje = agendaMod.paris(agora()).data;
    const d0 = /^\d{4}-\d{2}-\d{2}$/.test(de || '') ? de : hoje.slice(0, 8) + '01';
    const d1 = /^\d{4}-\d{2}-\d{2}$/.test(ate || '') ? ate : agendaMod.somarDias(d0, 31);
    if (d1 < d0) return { status: 400, erro: 'ate antes de de' };
    const lista = await s.entreDatas(d0, d1);
    const soma = (cond) => lista.filter(cond).reduce((a, r) => a + (r.valor_cent || 0), 0);
    const contar = (chave, nomes) => { const c = {}; for (const r of lista) { const k = (nomes && nomes[r[chave]]) || r[chave] || '—'; c[k] = c[k] || { corridas: 0, valor_cent: 0 }; c[k].corridas++; c[k].valor_cent += (r.valor_cent || 0); } return c; };
    const pagas = lista.filter((r) => r.status === 'feito');
    // 1.3.0: o caixa de verdade (recebido nas feitas, pela forma) e as despesas do período → margem
    const recebido = caixa.recebidoDe(pagas.map((r) => r.codigo));
    const desp = caixa.totalDespesas({ de: d0, ate: d1 });
    return {
      status: 200, de: d0, ate: d1, hoje, moeda: 'EUR',
      total: lista.length,
      recebido_cent: recebido.recebido_cent, recebido_por_forma: recebido.por_forma, despesas_cent: desp.despesas_cent, despesas_por_categoria: desp.por_categoria, despesas_n: desp.n,
      margem_cent: recebido.recebido_cent - desp.despesas_cent,
      por_status: Object.fromEntries(STATUS.map((st) => [st, lista.filter((r) => r.status === st).length])),
      feitas_cent: soma((r) => r.status === 'feito'), confirmadas_cent: soma((r) => r.status === 'confirmado'),
      feitas_e_confirmadas_cent: soma((r) => r.status === 'feito' || r.status === 'confirmado'),
      por_produto: contar('produto', PRODUTO_NOME), por_origem: contar('origem', ORIGENS),
      pagas_por_origem: pagas.reduce((c, r) => { const k = ORIGENS[r.origem] || r.origem; c[k] = (c[k] || 0) + 1; return c; }, {}),
      corridas: lista.map((r) => ({ codigo: r.codigo, data: r.data, hora: r.hora, produto: r.produto_nome, nome: r.nome, pessoas: r.pessoas, partida: r.partida, destino: r.destino, valor_cent: r.valor_cent, status: r.status, origem: r.origem_nome })),
    };
  }

  /** Rotas COM chave da Central (o servidor já conferiu). Devolve true se tratou. */
  function tratar(req, res, u, json) {
    if (!u.pathname.startsWith('/api/chauffeur')) return false;
    (async () => {
      // v4.19: a assistente do Julien
      if (u.pathname === '/api/chauffeur/reserva/equipe' && req.method === 'POST') {
        const corpo = await lerCorpo(req, 6_000);
        if (!corpo) return json(res, 400, { error: 'JSON inválido' });
        const r = await registrarPelaEquipe(corpo);
        return json(res, r.status, r.erro ? { error: r.erro, motivo: r.motivo, codigo: r.codigo } : r);
      }
      const ma = /^\/api\/chauffeur\/reserva\/([A-Z0-9-]{10,12})$/i.exec(u.pathname);
      if (ma && req.method === 'PATCH') {
        const codigo = ma[1].toUpperCase();
        if (!RE_CODIGO.test(codigo)) return json(res, 400, { error: 'codigo no formato WTD-<letra>-XXXX' });
        const corpo = await lerCorpo(req, 6_000);
        if (!corpo) return json(res, 400, { error: 'JSON inválido' });
        const r = await alterar(codigo, corpo);
        return json(res, r.status, r.erro ? { error: r.erro, motivo: r.motivo } : r);
      }
      if (u.pathname === '/api/chauffeur/resumo' && req.method === 'GET') { const r = await resumo({ de: u.searchParams.get('de'), ate: u.searchParams.get('ate') }); return json(res, r.status, r.erro ? { error: r.erro } : r); }
      if (u.pathname === '/api/chauffeur/buscar' && req.method === 'GET') {
        const nome = String(u.searchParams.get('nome') || '').trim();
        if (nome.length < 2) return json(res, 400, { error: 'nome com pelo menos 2 letras' });
        const lista = await (await armazem()).buscarPorNome(nome, { dias: Number(u.searchParams.get('dias')) || 120 });
        return json(res, 200, { nome, total: lista.length, reservas: lista.slice(0, 20) });
      }
      // camada 1 (11/12): a operação do dia e a ficha do cliente
      if (u.pathname === '/api/chauffeur/hoje' && req.method === 'GET') { const r = await hoje({ dia: u.searchParams.get('dia') || undefined }); return json(res, r.status, r.erro ? { error: r.erro } : r); }
      if (u.pathname === '/api/chauffeur/cliente' && req.method === 'GET') { const r = await fichaCliente({ whatsapp: u.searchParams.get('whatsapp') || undefined, nome: u.searchParams.get('nome') || undefined, codigo: u.searchParams.get('codigo') || undefined }); return json(res, r.status, r.erro ? { error: r.erro } : r); }
      if (u.pathname === '/api/chauffeur/dia' && req.method === 'GET') {
        const dia = u.searchParams.get('dia') || agendaMod.paris(agora()).data;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return json(res, 400, { error: 'dia AAAA-MM-DD' });
        return json(res, 200, { dia, reservas: await (await armazem()).doDia(dia) });
      }
      if (u.pathname === '/api/chauffeur/leads' && req.method === 'GET') return json(res, 200, await painel({ dias: u.searchParams.get('dias') || 30 }));
      if (u.pathname === '/api/chauffeur/links' && req.method === 'GET') return json(res, 200, links());
      // Agenda com detalhe (códigos e motivos) e bloqueios do Julien — só com a chave da Central.
      // 1.3.1 (17/12): `ignorar=<código>` tira a própria corrida da ocupação — a Aria já mandava o parâmetro ao modificar a hora (wc_modifier); até aqui só o PATCH o honrava.
      if (u.pathname === '/api/chauffeur/agenda' && req.method === 'GET') return json(res, 200, { ...(await agendaMod.ocupacao({ store: await armazem(), dir, de: u.searchParams.get('de'), dias: u.searchParams.get('dias') || 14, agora: agora(), env, interno: true, ignorar: String(u.searchParams.get('ignorar') || '').trim().toUpperCase() || null })), bloqueios: agendaMod.lerBloqueios(dir) });
      if (u.pathname === '/api/chauffeur/bloqueios' && req.method === 'GET') return json(res, 200, { bloqueios: agendaMod.lerBloqueios(dir) });
      if (u.pathname === '/api/chauffeur/bloqueios' && req.method === 'POST') {
        const corpo = await lerCorpo(req, 2_000);
        if (!corpo) return json(res, 400, { error: 'JSON inválido' });
        const r = agendaMod.adicionarBloqueio(dir, corpo, { agora: agora(), por: corpo.por || 'painel' });
        if (r.status === 201) cacheAgenda.clear();
        return json(res, r.status, r.erro ? { error: r.erro } : r.bloqueio);
      }
      const mb = /^\/api\/chauffeur\/bloqueios\/(BLQ-[0-9a-f]{8})$/.exec(u.pathname);
      if (mb && req.method === 'DELETE') { const r = agendaMod.removerBloqueio(dir, mb[1]); if (r.status === 200) cacheAgenda.clear(); return json(res, r.status, r.erro ? { error: r.erro } : r); }
      const m = /^\/api\/chauffeur\/reserva\/([A-Z0-9-]{10,12})$/i.exec(u.pathname);
      if (m && req.method === 'GET') {
        const codigo = m[1].toUpperCase();
        if (!RE_CODIGO.test(codigo)) return json(res, 400, { error: 'codigo no formato WTD-<letra>-XXXX' });
        const r = await (await armazem()).obter(codigo);
        return r ? json(res, 200, r) : json(res, 404, { error: `${codigo} não está nas reservas` });
      }
      if (u.pathname === '/api/chauffeur/lead/resultado' && req.method === 'POST') {
        const corpo = await lerCorpo(req, 4_000);
        if (!corpo) return json(res, 400, { error: 'JSON inválido' });
        const r = await mudarStatus({ codigo: corpo.codigo, status: corpo.resultado, nota: corpo.nota, por: corpo.por || 'painel', pagamento: corpo.pagamento ?? null });
        return json(res, r.status, r.erro ? { error: r.erro, ...r } : r);
      }
      // 1.3.0: despesas do carro (recibo por foto lido pela Aria, ou digitado no painel) e caixa
      if (u.pathname === '/api/chauffeur/despesas' && req.method === 'GET') {
        const de = u.searchParams.get('de'), ate = u.searchParams.get('ate');
        if ((de && !/^\d{4}-\d{2}-\d{2}$/.test(de)) || (ate && !/^\d{4}-\d{2}-\d{2}$/.test(ate))) return json(res, 400, { error: 'de/ate AAAA-MM-DD' });
        const lista = caixa.listarDespesas({ de, ate }); const tot = caixa.totalDespesas({ de, ate });
        return json(res, 200, { de: de || null, ate: ate || null, total: tot.n, despesas_cent: tot.despesas_cent, por_categoria: tot.por_categoria, despesas: lista.slice(0, 200), categorias: despesasMod.CATEGORIAS });
      }
      if (u.pathname === '/api/chauffeur/despesas' && req.method === 'POST') {
        const corpo = await lerCorpo(req, 4_000);
        if (!corpo) return json(res, 400, { error: 'JSON inválido' });
        const r = caixa.criarDespesa({ ...corpo, por: corpo.por || 'painel' });
        return json(res, r.status, r.erro ? { error: r.erro } : r);
      }
      const md = /^\/api\/chauffeur\/despesas\/(DEP-[A-Za-z0-9]{8})$/.exec(u.pathname);
      if (md && req.method === 'DELETE') { const r = caixa.removerDespesa(md[1], u.searchParams.get('por') || 'painel'); return json(res, r.status, r.erro ? { error: r.erro } : r); }
      if (u.pathname === '/api/chauffeur/pagamento' && req.method === 'GET') {
        const codigo = String(u.searchParams.get('codigo') || '').toUpperCase();
        if (!RE_CODIGO.test(codigo)) return json(res, 400, { error: 'codigo no formato WTD-<letra>-XXXX' });
        return json(res, 200, { codigo, pagamento: caixa.pagamentoDe(codigo) });
      }
      // 1.3.0: o link de assinatura do calendário, por pessoa (nunca o segredo)
      if (u.pathname === '/api/chauffeur/calendario/link' && req.method === 'GET') {
        const usuario = String(u.searchParams.get('usuario') || '').toLowerCase();
        if (!/^[a-z0-9_-]{2,24}$/.test(usuario)) return json(res, 400, { error: 'usuario inválido' });
        const l = calendario.link(usuario, env);
        return l ? json(res, 200, { usuario, link: l, instrucoes: 'iPhone : Réglages → Calendrier → Comptes → Ajouter un compte → Autre → Ajouter un cal. avec abonnement. Google : Autres agendas → À partir de l’URL.' }) : json(res, 503, { error: 'calendário indisponível (sem WANTED_URL ou segredo)' });
      }
      json(res, 404, { error: 'rota desconhecida em /api/chauffeur' });
    })().catch((e) => { log(`[chauffeur] erro: ${e.message}`); try { json(res, 500, { error: 'erro interno' }); } catch { /* resposta já enviada */ } });
    return true;
  }

  /** Para o /health: onde as reservas estão e se o aviso ao Julien pode sair. */
  function saude() {
    return {
      reservas: store ? store.modo + (store.aviso ? ` (${store.aviso})` : '') : 'abrindo',
      aviso_julien: cfgAviso.segredo ? `on (${cfgAviso.julien})` : 'off (sem ARIA_TEAM_ALERT_SECRET)', pendente_min: cfgAviso.pendenteMin,
      link_confirmar: confirmar.link('WTD-R-AAAA', env) ? 'on' : 'off (sem CHAUFFEUR_CONFIRMA_URL ou segredo)',
      cliente: cliente.statusLinha(cliente.config(env)),
      calendario: calendario.link('julien', env) ? 'on' : 'off (sem WANTED_URL ou segredo)',
    };
  }

  return { tratarPublico, tratar, painel, links, saude, armazem, avisarNova, mudarStatus, registrarPelaEquipe, alterar, resumo, hoje, fichaCliente, ORIGENS, PRODUTOS, RESULTADOS };
}

module.exports = { criar, ORIGENS, PRODUTOS, RE_CODIGO };
