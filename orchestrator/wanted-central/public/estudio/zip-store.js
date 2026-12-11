/* Escritor de .zip sem compressão (método "store"), em JavaScript puro: serve no navegador (kit de publicação) e no Node
   (testes). Um PNG já é comprimido; o zip aqui só junta imagens e textos num arquivo só, com nomes em UTF-8.
   WCZip.criar([{ nome, dados }]) → Uint8Array. `dados`: Uint8Array ou string (gravada em UTF-8). */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.WCZip = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TABELA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = TABELA[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const utf8 = (s) => new TextEncoder().encode(String(s));
  function dosData(d = new Date()) { const ano = Math.max(1980, d.getFullYear()); return { data: ((ano - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), hora: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1) }; }
  function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
  function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }

  /** Cria o zip. Nomes repetidos ganham sufixo; pastas são permitidas no nome (a/b.png). */
  function criar(arquivos, { quando = new Date() } = {}) {
    const { data, hora } = dosData(quando); const locais = []; const centrais = []; let offset = 0; const vistos = new Set();
    for (const a of arquivos || []) {
      let nome = String(a.nome || 'arquivo').replace(/\\/g, '/').replace(/^\/+/, ''); let k = 1; const base = nome;
      while (vistos.has(nome)) { nome = base.replace(/(\.[^./]+)?$/, `-${++k}$1`); } vistos.add(nome);
      const dados = a.dados instanceof Uint8Array ? a.dados : utf8(a.dados == null ? '' : a.dados);
      const nomeU8 = utf8(nome); const crc = crc32(dados);
      const local = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(hora), ...u16(data), ...u32(crc), ...u32(dados.length), ...u32(dados.length), ...u16(nomeU8.length), ...u16(0), ...nomeU8]);
      const central = new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(hora), ...u16(data), ...u32(crc), ...u32(dados.length), ...u32(dados.length), ...u16(nomeU8.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...nomeU8]);
      locais.push(local, dados); centrais.push(central); offset += local.length + dados.length;
    }
    const tamCentral = centrais.reduce((s, c) => s + c.length, 0);
    const fim = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(centrais.length), ...u16(centrais.length), ...u32(tamCentral), ...u32(offset), ...u16(0)]);
    const total = offset + tamCentral + fim.length; const saida = new Uint8Array(total); let p = 0;
    for (const parte of [...locais, ...centrais, fim]) { saida.set(parte, p); p += parte.length; }
    return saida;
  }
  return { criar, crc32 };
});
