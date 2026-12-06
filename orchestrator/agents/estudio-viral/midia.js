'use strict';
/**
 * Biblioteca de mídia do Estúdio (06/12/2026): as fotos reais do carro, da porta, do interior, de Toulouse à noite e do
 * Julien, que o navegador usa como fundo das peças em vez do gradiente da marca. Fica no volume, em
 * <stateDir>/midia/ (um arquivo por foto + midia.json com o índice). Sem rede, sem biblioteca de imagem: o arquivo é
 * guardado como veio (JPEG, PNG ou WebP, até 6 MB); quem redimensiona é o Canvas na hora de desenhar.
 *
 * Regras: etiqueta de uma lista fechada (pecas.ETIQUETAS_FOTO); nenhuma foto de passageiro sem termo de imagem
 * (`autorisation_image: true` declara que o termo existe; o painel avisa); a remoção apaga o arquivo e a linha do índice.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MIMES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 6 * 1024 * 1024;
const ETIQUETAS = ['porte', 'interieur', 'nuit', 'ville', 'julien', 'detail', 'autre'];
const txt = (v, max) => String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, max);

function abrir(stateDir) {
  const dir = path.join(stateDir, 'midia');
  const indice = path.join(dir, 'midia.json');
  const lerIndice = () => { try { const j = JSON.parse(fs.readFileSync(indice, 'utf8')); return Array.isArray(j.fotos) ? j : { fotos: [] }; } catch { return { fotos: [] }; } };
  const gravar = (j) => { fs.mkdirSync(dir, { recursive: true }); const tmp = `${indice}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(j, null, 1), 'utf8'); fs.renameSync(tmp, indice); };

  /** Lista sem o binário: id, etiqueta, legenda, tamanho, dimensões (se o cliente mandou), data. A mais recente primeiro. */
  function listar() { return lerIndice().fotos.slice().sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em))); }

  /** Guarda um dataURL. Devolve a linha do índice ou lança com a razão (tipo, tamanho, etiqueta). */
  function guardar({ dataUrl, etiqueta, legenda = '', autorisation_image = false, largura = null, altura = null, por = 'painel' }) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
    if (!m) throw new Error('envie uma imagem JPEG, PNG ou WebP (dataURL)');
    if (!ETIQUETAS.includes(etiqueta)) throw new Error(`etiqueta: ${ETIQUETAS.join(', ')}`);
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length) throw new Error('imagem vazia');
    if (buf.length > MAX_BYTES) throw new Error(`imagem maior que ${Math.round(MAX_BYTES / 1024 / 1024)} MB`);
    const id = `${etiqueta}-${crypto.randomBytes(5).toString('hex')}`;
    const arquivo = `${id}.${MIMES[m[1]]}`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, arquivo), buf);
    const linha = { id, arquivo, mime: m[1], etiqueta, legenda: txt(legenda, 160), autorisation_image: !!autorisation_image, bytes: buf.length, largura: Number(largura) || null, altura: Number(altura) || null, criado_em: new Date().toISOString(), por: txt(por, 20) };
    const j = lerIndice(); j.fotos.push(linha); gravar(j);
    return linha;
  }

  /** Caminho e mime de uma foto, ou null. O id vem de fora: só o que está no índice é servido (nunca um caminho). */
  function caminho(id) {
    const f = lerIndice().fotos.find((x) => x.id === String(id || '')); if (!f) return null;
    const p = path.join(dir, f.arquivo); return fs.existsSync(p) ? { caminho: p, mime: f.mime, bytes: f.bytes, id: f.id } : null;
  }

  function remover(id) {
    const j = lerIndice(); const i = j.fotos.findIndex((x) => x.id === String(id || '')); if (i < 0) return false;
    const [f] = j.fotos.splice(i, 1); gravar(j);
    try { fs.unlinkSync(path.join(dir, f.arquivo)); } catch { /* já não existia */ }
    return true;
  }

  /** A foto mais recente com a etiqueta pedida (ou qualquer uma, se a etiqueta não tiver foto). */
  /** A foto mais recente da etiqueta; sem nenhuma dela, a mais recente de todas (qualquer=true) ou null. */
  function escolher(etiqueta, { qualquer = true } = {}) {
    const todas = listar(); if (!todas.length) return null;
    return todas.find((f) => f.etiqueta === etiqueta) || (qualquer ? todas[0] : null);
  }

  return { dir, listar, guardar, caminho, remover, escolher, ETIQUETAS, MAX_BYTES };
}

module.exports = { abrir, ETIQUETAS, MIMES, MAX_BYTES };
