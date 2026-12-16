'use strict';
/**
 * Calendário iCal da agenda do Wanted (Central Wanted 1.3.0, 16/12/2026).
 *
 * O Julien (ou o Márlon) assina UMA vez o link no calendário do celular e as corridas confirmadas (e as feitas dos últimos
 * 30 dias) e os bloqueios aparecem no iPhone, no relógio e no painel do carro, com alerta nativo. Leitura, nunca escrita.
 * O link é público, protegido por um token HMAC por pessoa (os apps de calendário não mandam cabeçalho): quem tem o link
 * vê a agenda. Sem telefone de cliente no calendário, nunca.
 */
const crypto = require('node:crypto');

const PRODUTO_NOME = { transfer: 'Transfer', mad: 'Mise à disposition', night: 'Night Ride', game: 'Game Night', soiree: 'Soirée' };
const RE_HORA = /^(1[0-2]|[1-9]):([0-5]\d) (AM|PM)$/;

function segredo(env = process.env) { return String(env.WANTED_SECRET || env.CHAUFFEUR_CONFIRMA_SECRET || env.WANTED_TOKEN || env.CENTER_TOKEN || '').trim(); }
function token(usuario, env = process.env) {
  const s = segredo(env); if (!s) return null;
  return crypto.createHmac('sha256', s).update(`calendario:${String(usuario).toLowerCase()}`).digest('base64url').slice(0, 20);
}
function tokenValido(usuario, t, env = process.env) {
  const e = token(usuario, env); if (!e || !t || String(t).length !== e.length) return false;
  return crypto.timingSafeEqual(Buffer.from(e), Buffer.from(String(t)));
}
/** O link de assinatura (base pública em WANTED_URL ou CHAUFFEUR_CONFIRMA_URL). Sem base ou segredo → null. */
function link(usuario, env = process.env) {
  const base = String(env.WANTED_URL || env.CHAUFFEUR_CONFIRMA_URL || '').trim().replace(/\/+$/, '');
  const t = token(usuario, env);
  if (!base || !t) return null;
  return `${base}/calendario/${encodeURIComponent(String(usuario).toLowerCase())}.ics?t=${t}`;
}

// ---------------------------------------------------------------- iCal
const esc = (s) => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const dobrar = (linha) => { // RFC 5545: linhas de no máximo 75 octetos, continuação com espaço
  const out = []; let s = linha;
  while (Buffer.byteLength(s, 'utf8') > 75) { let i = 75; while (Buffer.byteLength(s.slice(0, i), 'utf8') > 75) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); }
  out.push(s); return out.join('\r\n');
};
const paraLocal = (data, hora) => { // "2026-12-16" + "8:00 PM" → "20261216T200000" (hora local de Paris, com TZID)
  const m = RE_HORA.exec(hora || ''); if (!m) return null;
  let h = Number(m[1]) % 12; if (m[3] === 'PM') h += 12;
  return `${data.replace(/-/g, '')}T${String(h).padStart(2, '0')}${m[2]}00`;
};
const somarMin = (local, min) => { // soma minutos a um "AAAAMMDDTHHMMSS" local (sem fuso: a hora de Paris é tratada como relógio de parede)
  const y = +local.slice(0, 4), mo = +local.slice(4, 6) - 1, d = +local.slice(6, 8), h = +local.slice(9, 11), mi = +local.slice(11, 13);
  const t = new Date(Date.UTC(y, mo, d, h, mi)); t.setUTCMinutes(t.getUTCMinutes() + min);
  return `${t.getUTCFullYear()}${String(t.getUTCMonth() + 1).padStart(2, '0')}${String(t.getUTCDate()).padStart(2, '0')}T${String(t.getUTCHours()).padStart(2, '0')}${String(t.getUTCMinutes()).padStart(2, '0')}00`;
};
const diaMais = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const VTIMEZONE = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
];

/**
 * Monta o .ics. `reservas`: fichas apresentadas (status confirmado ou feito); `bloqueios`: do agenda.js; `duracao(produto, horas)` em min.
 * Alerta 45 min antes de cada corrida (o tempo de sair de casa em Toulouse); nada nos bloqueios.
 */
function ics({ reservas = [], bloqueios = [], duracao = () => 60, agora = Date.now(), nome = 'Wanted Chauffeur', alertaMin = 45 } = {}) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The World Keys//Central Wanted//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(nome)}`, 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M', ...VTIMEZONE];
  const agoraStamp = stamp(agora);
  for (const r of reservas) {
    const ini = paraLocal(r.data, r.hora); if (!ini) continue;
    const dur = duracao(r.produto, r.horas);
    const titulo = [PRODUTO_NOME[r.produto] || r.produto, r.nome || 'Client', r.pessoas ? `${r.pessoas} pers.` : null].filter(Boolean).join(' · ');
    const desc = [`Code ${r.codigo}`, r.status === 'feito' ? 'Course faite' : 'Course confirmée', r.destino ? `Destination : ${r.destino}` : null, r.valor_cent != null ? `${Math.round(r.valor_cent / 100)} €` : null, r.recado ? `Note : ${r.recado}` : null, r.origem_nome ? `Via ${r.origem_nome}` : null].filter(Boolean).join('\n');
    L.push('BEGIN:VEVENT', `UID:${r.codigo}@wanted.theworldkeys.com`, `DTSTAMP:${agoraStamp}`, `DTSTART;TZID=Europe/Paris:${ini}`, `DTEND;TZID=Europe/Paris:${somarMin(ini, dur)}`,
      `SUMMARY:${esc((r.status === 'feito' ? '✓ ' : '') + titulo)}`, r.partida ? `LOCATION:${esc(r.partida)}` : null, `DESCRIPTION:${esc(desc)}`, `STATUS:${r.status === 'feito' ? 'CONFIRMED' : 'CONFIRMED'}`, `CATEGORIES:${esc(PRODUTO_NOME[r.produto] || 'Course')}`);
    if (r.status !== 'feito' && alertaMin > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(titulo)}`, `TRIGGER:-PT${alertaMin}M`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  for (const b of bloqueios) {
    if (!b || !b.data) continue;
    const titulo = b.motivo ? `Indisponible · ${b.motivo}` : 'Indisponible';
    L.push('BEGIN:VEVENT', `UID:${b.id || b.data + (b.de || '')}@wanted.theworldkeys.com`, `DTSTAMP:${agoraStamp}`);
    if (b.de && b.ate) { const i = paraLocal(b.data, b.de), f = paraLocal(b.data, b.ate); if (!i || !f) { L.pop(); L.pop(); L.pop(); continue; } L.push(`DTSTART;TZID=Europe/Paris:${i}`, `DTEND;TZID=Europe/Paris:${f}`); }
    else L.push(`DTSTART;VALUE=DATE:${b.data.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${diaMais(b.ate_data || b.data, 1).replace(/-/g, '')}`);
    L.push(`SUMMARY:${esc(titulo)}`, 'TRANSP:OPAQUE', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.filter(Boolean).map(dobrar).join('\r\n') + '\r\n';
}

module.exports = { ics, token, tokenValido, link, segredo };
