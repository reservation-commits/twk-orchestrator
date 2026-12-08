'use strict';
/** O site /ride (orchestrator/sites/wanted-chauffeur-ride): arquivos citados existem, nada de script embutido, preços batem com o servidor. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { PRECO_CENT } = require('../reservas.js');

const SITE = path.join(__dirname, '..', '..', '..', 'sites', 'wanted-chauffeur-ride', 'public');
const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');

test('index.html: todo arquivo local citado existe, por caminho relativo (raiz de ride.theworldkeys.com ou /ride/ na Central); sem script embutido; sem dados de exemplo', () => {
  const refs = [...html.matchAll(/(?:href|src)="((?:css|js|img)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length >= 8, 'esperava css, js e imagens por caminho relativo');
  assert.ok(!/(?:href|src)="\/(?:ride|css|js|img)\//.test(html), 'caminho absoluto quebra na raiz do subdomínio ou em /ride/');
  assert.ok(html.includes('href="https://ride.theworldkeys.com/"'), 'canonical no subdomínio');
  for (const r of refs) assert.ok(fs.existsSync(path.join(SITE, r)), `falta public/${r}`);
  assert.ok(!/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/.test(html), 'script embutido não roda com a CSP da Central (só JSON-LD, que não executa)');
  assert.ok(!/\sstyle="[^"]*"/.test(html), 'estilo fica nos arquivos css');
  assert.ok(!/value="Léa Martin"|value="Place du Capitole"|value="2026-/.test(html), 'nada preenchido de exemplo');
  for (const id of ['form', 'produit', 'heures', 'date', 'heure', 'seg', 'jours', 'dispo', 'depart', 'arrivee', 'nom', 'tel', 'msg', 'img', 'total', 'submit', 'bubble', 'wa', 'copy', 'refout', 'numout', 'toast', 'avis', 'wa-form', 'menu', 'menubtn']) {
    assert.ok(html.includes(`id="${id}"`), `index.html precisa do id ${id} (formulario.js usa)`);
  }
});

test('módulos: todo import relativo aponta para um arquivo que existe', () => {
  const js = path.join(SITE, 'js');
  for (const f of fs.readdirSync(js)) {
    for (const m of fs.readFileSync(path.join(js, f), 'utf8').matchAll(/from '(\.\/[^']+)'/g)) assert.ok(fs.existsSync(path.join(js, m[1])), `${f} importa ${m[1]}, que não existe`);
  }
});

test('preços da página = preços que o servidor grava (reservas.js)', async () => {
  const { PRODUTOS, montante } = await import(pathToFileURL(path.join(SITE, 'js', 'precos.js')).href);
  assert.deepEqual(Object.keys(PRODUTOS).sort(), Object.keys(PRECO_CENT).sort());
  for (const [k, p] of Object.entries(PRODUTOS)) assert.equal(p.preco * 100, PRECO_CENT[k], `${k}: página ${p.preco} € × servidor ${PRECO_CENT[k] / 100} €`);
  assert.equal(montante('mad', 3), 270); assert.equal(montante('mad', 1), 180); assert.equal(montante('game'), 350);
});

test('datas da página: AM/PM e dia por extenso iguais aos do servidor', async () => {
  const D = await import(pathToFileURL(path.join(SITE, 'js', 'datas.js')).href);
  const A = require('../agenda.js');
  for (const h of ['12:00 AM', '12:30 PM', '9:00 PM', '11:55 PM', '1:05 AM']) assert.equal(D.horaParaMin(h), A.horaParaMin(h), h);
  assert.equal(D.horarios(5).length, 288); assert.equal(D.horarios(5)[252], '9:00 PM');
  assert.equal(D.dataLonga('2026-11-24'), 'mardi 24 novembre');
  assert.deepEqual(D.rotuloDia('2026-11-24'), { semana: 'mar.', dia: '24', mes: 'nov.' });
});

test('compartilhamento, carte e páginas legais (7/12): og:image JPG 1200×630 que existe; eventos com data-fin; rodapé com páginas reais', () => {
  const og = html.match(/property="og:image" content="([^"]+)"/);
  assert.ok(og && /^https:\/\/[^"]+\/img\/partage\.jpg$/.test(og[1]), 'og:image absoluta apontando para img/partage.jpg');
  assert.ok(fs.existsSync(path.join(SITE, 'img', 'partage.jpg')), 'falta public/img/partage.jpg');
  assert.ok(html.includes('og:image:width" content="1200"') && html.includes('og:image:height" content="630"'));
  const evs = [...html.matchAll(/<div class="ev"([^>]*)>/g)];
  assert.ok(evs.length >= 1, 'carte com ao menos um evento');
  for (const ev of evs) assert.match(ev[1], /data-fin="\d{4}-\d{2}-\d{2}"/, 'todo evento da carte tem data-fin (eventos.js esconde o passado)');
  assert.ok(html.includes('id="map-vide"') && html.includes('id="wa-direct"'));
  for (const p of ['mentions-legales.html', 'conditions.html']) {
    assert.ok(html.includes(`href="${p}"`), `rodapé aponta para ${p}`);
    const legal = fs.readFileSync(path.join(SITE, p), 'utf8');
    assert.ok(!/href="#"/.test(legal), `${p} sem link morto`);
    assert.equal(legal.includes('901 268 326'), p === 'mentions-legales.html');
    assert.ok(!/<script(?![^>]*\ssrc="js\/)/.test(legal), `${p} sem script embutido (só módulos locais, pela CSP)`);
    assert.ok(legal.includes('src="js/legal.js"') && legal.includes('id="lang"'), `${p} com idioma e botão FR/EN`);
  }
  assert.ok(!/href="#">(Mentions|Conditions)/.test(html), 'rodapé sem link morto');
});

test('eventos.js: esconde o que já passou no fuso de Paris', async () => {
  const E = await import(pathToFileURL(path.join(SITE, 'js', 'eventos.js')).href);
  assert.equal(E.hojeParis(new Date('2026-12-07T23:30:00Z')), '2026-12-08');
  assert.equal(E.hojeParis(new Date('2026-12-07T12:00:00Z')), '2026-12-07');
});

test('idiomas: todo texto em francês tem tradução em cada dicionário (a página nunca mistura idiomas); as legais só em inglês', async () => {
  const dicionarios = { en: 'EN', es: 'ES', pt: 'PT', de: 'DE', it: 'IT' };
  const semTraducao = ['Wanted Chauffeur', 'EN', 'P5', 'REC', '@wantedchauffeur', 'The World Keys', 'The World Keys SAS', 'support@theworldkeys.com', 'Julien', 'Toulouse', 'Transfer', 'Night Ride', 'Game Night', 'Soirée', 'Missions', 'Questions', 'Date', 'Mission', 'Destination', 'Ernest-Wallon', 'Stade Toulousain × Toulon', 'Confirmation', 'Menu'];
  const faltam = [];
  for (const [codigo, nome] of Object.entries(dicionarios)) {
    const mod = await import(pathToFileURL(path.join(SITE, 'js', codigo + '.js')).href);
    const EN = mod[nome]; const JS = mod[nome + '_JS'];
    assert.ok(EN && JS, `${codigo}.js exporta ${nome} e ${nome}_JS`);
    for (const campo of ['jours', 'joursCourt', 'mois', 'moisCourt', 'dataLonga', 'dateAPreciser', 'indisponible', 'complet', 'parPersonne', 'montant', 'msg', 'erreurs', 'trocaLabel']) assert.ok(campo in JS, `${codigo}.js: ${nome}_JS.${campo}`);
    assert.equal(JS.jours.length, 7); assert.equal(JS.joursCourt.length, 7); assert.equal(JS.mois.length, 12); assert.equal(JS.moisCourt.length, 12);
    for (const campo of ['semNome', 'semTel', 'telInvalide', 'nomInvalide', 'gravando', 'gravada', 'rede', 'ocupado', 'diaFechado', 'antecedencia', 'passado', 'horizonte', 'plusDeCreneau', 'heureAjustee', 'copie', 'selection']) assert.ok(campo in JS.erreurs, `${codigo}.js: erreurs.${campo}`);
    for (const campo of ['maintenant', 'reponse', 'exemple']) assert.ok(campo in JS.msg, `${codigo}.js: msg.${campo}`);
  for (const f of codigo === 'en' ? ['index.html', 'mentions-legales.html', 'conditions.html'] : ['index.html']) {
    const h = fs.readFileSync(path.join(SITE, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    h.replace(/>([^<]+)</g, (m, x) => { const s = x.replace(/\s+/g, ' ').trim(); if (s && /[A-Za-z\u00C0-\u00FF]{2}/.test(s) && !(s in EN) && !semTraducao.includes(s) && !/^[+\d\s\u20AC%\u00B7:\u2192\u2190.,/-]+$/.test(s)) faltam.push(f + ': ' + s); });
    h.replace(/\b(placeholder|aria-label|alt|title)="([^"]+)"/g, (m, a, v) => { if (!(v in EN) && !semTraducao.includes(v) && /[A-Za-z]{2}/.test(v)) faltam.push(codigo + ' ' + f + ' [' + a + ']: ' + v); });
  }
    for (const [fr, tr] of Object.entries(EN)) assert.ok(typeof tr === 'string' && tr.trim(), codigo + ': tradução vazia para: ' + fr);
  }
  assert.deepEqual(faltam, []);
  const idioma = fs.readFileSync(path.join(SITE, 'js', 'idioma.js'), 'utf8');
  for (const c of Object.keys(dicionarios)) assert.ok(idioma.includes(`'./${c}.js'`), `idioma.js importa ${c}.js`);
  assert.ok(html.includes('hreflang="pt"') && html.includes('hreflang="de"') && html.includes('hreflang="it"') && html.includes('hreflang="es"'), 'hreflang das seis línguas');
});
