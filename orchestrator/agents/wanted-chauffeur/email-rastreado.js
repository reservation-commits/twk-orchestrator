#!/usr/bin/env node
'use strict';
/**
 * Wanted Chauffeur · prepara UM e-mail aos hotéis com os links marcados para contar cliques (1/12/2026).
 *
 * Lê o template (docs/estrategia/wanted-chauffeur/email-hotels-template-2026-11-30.html), preenche {{HOTEL}} e
 * {{HOTEL_URL}}, registra o e-mail na Central (POST /api/emails/registrar, com a chave) e troca os links do e-mail
 * pelos marcados (/r/<id>/<chave>). Grava o HTML pronto para enviar. NÃO envia nada: o envio continua sendo pelo
 * Gmail (conector) ou pelo n8n, com a aprovação de sempre. Depois de enviar: POST /api/emails/<id>/enviado.
 *
 *   node email-rastreado.js --hotel "La Cour des Consuls" --para HA086@accor.com --campanha hoteis-toulouse \
 *        --central https://theworldkeys-maestro.xis4ee.easypanel.host --chave "$CENTER_TOKEN" \
 *        [--template <html>] [--saida <html>] [--assunto "…"] [--json]
 *
 * Sem --central: não registra; só mostra o que registraria (ensaio). A chave vem de --chave ou de CENTER_TOKEN.
 */
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '..', '..', '..');
const TEMPLATE_PADRAO = path.join(RAIZ, 'docs', 'estrategia', 'wanted-chauffeur', 'email-hotels-template-2026-11-30.html');
const ASSUNTO_PADRAO = 'Une voiture avec chauffeur pour vos clients, dès cette semaine — The World Keys';

function args(argv) {
  const a = {}; for (let i = 0; i < argv.length; i++) { const k = argv[i]; if (!k.startsWith('--')) continue; const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) a[k.slice(2)] = true; else { a[k.slice(2)] = v; i++; } }
  return a;
}

/** Os links do template que contam: chave → URL exatamente como está no HTML preenchido. */
function linksDoHtml(html) {
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((u) => /^https?:/.test(u));
  const unicos = [...new Set(hrefs)];
  const links = {};
  for (const u of unicos) {
    if (/wa\.me\//.test(u)) links.whatsapp = u;
    else if (/instagram\.com/.test(u)) links.instagram = u;
    else if (/theworldkeys\.com\/?$/.test(u)) links.site = u;
    else links[`link${Object.keys(links).length + 1}`] = u;
  }
  return links;
}

function preencher(template, { hotel }) {
  return template.split('{{HOTEL}}').join(hotel).split('{{HOTEL_URL}}').join(encodeURIComponent(hotel));
}

async function registrar({ central, chave, corpo }) {
  const r = await fetch(`${central.replace(/\/+$/, '')}/api/emails/registrar`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-center-key': chave }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Central respondeu ${r.status}: ${j.error || 'sem detalhe'}`);
  return j;
}

async function main() {
  const a = args(process.argv.slice(2));
  const hotel = String(a.hotel || '').trim(); const para = String(a.para || '').trim();
  if (!hotel || !para) { console.error('Uso: --hotel "Nome" --para e-mail [--campanha hoteis-toulouse] [--central URL --chave X] [--template f] [--saida f]'); process.exit(2); }
  const campanha = String(a.campanha || 'hoteis-toulouse');
  const templatePath = a.template ? path.resolve(a.template) : TEMPLATE_PADRAO;
  const template = fs.readFileSync(templatePath, 'utf8');
  const html = preencher(template, { hotel });
  const links = linksDoHtml(html);
  const assunto = String(a.assunto || ASSUNTO_PADRAO);
  const central = a.central ? String(a.central) : '';
  const chave = String(a.chave || process.env.CENTER_TOKEN || '');
  const saida = a.saida ? path.resolve(a.saida) : path.join(path.dirname(templatePath), `email-${campanha}-${hotel.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.html`);
  const corpo = { campanha, para, nome: hotel, assunto, links };

  if (!central) {
    const out = { ensaio: true, corpo, saida, aviso: 'Sem --central: nada foi registrado e o HTML não foi gravado. Passe --central e --chave para registrar.' };
    console.log(a.json ? JSON.stringify(out, null, 2) : `ENSAIO · ${hotel} <${para}> · campanha ${campanha}\nLinks que seriam marcados: ${Object.keys(links).join(', ')}\n${out.aviso}`);
    return;
  }
  if (!chave) { console.error('FALHA: sem chave da Central (--chave ou CENTER_TOKEN).'); process.exit(2); }
  const { marcarHtml } = require(path.join(RAIZ, 'orchestrator', 'command-center', 'emails.js'));
  const reg = await registrar({ central, chave, corpo });
  const pronto = marcarHtml(html, links, reg.links_marcados);
  const trocados = Object.keys(reg.links_marcados).filter((k) => pronto.includes(reg.links_marcados[k]));
  if (trocados.length !== Object.keys(links).length) { console.error(`FALHA: ${Object.keys(links).length - trocados.length} link(s) não foram trocados no HTML; nada gravado.`); process.exit(1); }
  fs.writeFileSync(saida, pronto, 'utf8');
  const out = { id: reg.id, hotel, para, campanha, assunto, links_marcados: reg.links_marcados, saida, lacunas: reg.lacunas || [], proximo_passo: `enviar ${path.basename(saida)} e depois POST ${central.replace(/\/+$/, '')}/api/emails/${reg.id}/enviado` };
  console.log(a.json ? JSON.stringify(out, null, 2) : `Registrado ${reg.id} · ${hotel} <${para}> · ${campanha}\nHTML pronto: ${saida}\nLinks marcados: ${Object.entries(reg.links_marcados).map(([k, u]) => `${k} → ${u}`).join(' · ')}\n${out.lacunas.join('\n')}\nDepois de enviar: POST /api/emails/${reg.id}/enviado`);
}

module.exports = { linksDoHtml, preencher, args };
if (require.main === module) main().catch((e) => { console.error(`FALHA: ${e.message}`); process.exit(1); });
