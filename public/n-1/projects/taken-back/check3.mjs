#!/usr/bin/env node
// Project 30, session 3: the check. Written after count3.py had run; own reader of the original XML, own formula for the sun, no shared code.
// Usage: node check3.mjs <folder of *.jsonl.gz> <pairs.json> <county gazetteer .txt>   writes check3.json (minutes and degrees only)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), [dir, pf, gf] = process.argv.slice(2), pairs = JSON.parse(fs.readFileSync(pf)), CUT = Date.UTC(2026, 11, 24);
const ent = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const all = (x, t) => [...x.matchAll(new RegExp(`<(?:[\\w.-]+:)?${t}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${t}>`, 'g'))].map((m) => ent(m[1]).trim());
const named = (x, t) => all(x.replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, ''), t).map((p) => [all(p, 'valueName')[0] ?? '', all(p, 'value')[0] ?? '']);
const TEST = new Set(['RWT', 'RMT', 'NPT', 'NAT', 'NST', 'DMO']);
function says_test(t) { // the phrases of the registered rule, word by word
  const w = t.toLowerCase().replace(/\b(?:not|no)\s+(?:an?\s+)?(?:test|drill|exercise)\b/g, ' ').split(/[^a-z\u00e0-\u00ff-]+/).filter(Boolean), T = new Set(['test', 'drill', 'exercise']);
  for (let i = 0; i < w.length; i++) {
    if (w[i] === 'this' && w[i + 1] === 'is') { let j = i + 2; if (w[j] === 'only' || w[j] === 'just') j++; if (w[j] === 'a' || w[j] === 'an') for (let k = 1; k <= 5; k++) if (T.has(w[j + k])) return true; }
    if (w[i] === 'test' && (['message', 'alert', 'only', 'test'].includes(w[i + 1]) || (w[i + 1] === 'of' && w[i + 2] === 'the'))) return true;
    if (w[i] === 'only' && w[i + 1] === 'a' && w[i + 2] === 'test') return true;
    if (w[i] === 'esto' && w[i + 1] === 'es' && ((w[i + 2] === 'una' && w[i + 3] === 'prueba') || (w[i + 3] === 'una' && w[i + 4] === 'prueba'))) return true;
  }
  return w[0] === 'test';
}
const ids = new Set(pairs.flat()), M = new Map(), phones = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl.gz')).sort()) for (const line of zlib.gunzipSync(fs.readFileSync(path.join(dir, f))).toString('utf8').split('\n')) {
  if (!line) continue; const r = JSON.parse(line), id = r.identifier.trim(); if (r.status !== 'Actual' || r.sender.includes('noaa.gov')) continue;
  const mine = ids.has(id), type = r.msgType, sent = Date.parse(r.sent); if (sent >= CUT || (!mine && type === 'Cancel')) continue;
  const x = r.xml, par = named(x, 'parameter'), txt = par.filter(([n, v]) => /^cmam(long)?text$/i.test(n) && v).map((p) => p[1]).join(' \n '), blocked = par.some(([n, v]) => /^blockchannel$/i.test(n) && v.toUpperCase() === 'CMAS');
  if (mine) M.set(id, { sent, cog: r.cogId, exp: Math.max(0, ...all(x, 'expires').map((e) => Date.parse(e) || 0)), geo: named(x, 'geocode').filter(([n]) => n === 'SAME').map((p) => p[1]) });
  if (type === 'Cancel' || !txt || blocked) continue;
  const own = [...all(x, 'note'), ...all(x, 'headline'), ...all(x, 'description'), ...all(x, 'instruction')].join(' \n '), codes = named(x, 'eventCode').map((p) => p[1].toUpperCase());
  if (codes.some((c) => TEST.has(c)) || par.some(([n, v]) => /^weahandling$/i.test(n) && /test/i.test(v)) || says_test(txt) || says_test(own)) continue;
  phones.push({ sent, cog: r.cogId });
}
const gaz = new Map(fs.readFileSync(gf, 'utf8').split('\n').slice(1).filter(Boolean).map((l) => { const c = l.split('\t').map((s) => s.trim()); return [c[1], [+c[8], +c[9]]]; }));
function sun(ms, lat, lon) { // equation of time and declination from the fractional year (NOAA's short solar formula)
  const d = new Date(ms), y0 = Date.UTC(d.getUTCFullYear(), 0, 1), len = (Date.UTC(d.getUTCFullYear() + 1, 0, 1) - y0) / 864e5, g = 2 * Math.PI / len * ((ms - y0) / 864e5 - .5), { sin, cos } = Math;
  const eq = 229.18 * (.000075 + .001868 * cos(g) - .032077 * sin(g) - .014615 * cos(2 * g) - .040849 * sin(2 * g)), dec = .006918 - .399912 * cos(g) + .070257 * sin(g) - .006758 * cos(2 * g) + .000907 * sin(2 * g) - .002697 * cos(3 * g) + .00148 * sin(3 * g);
  const min = (ms % 864e5) / 6e4 + eq + 4 * lon, h = (min / 4 - 180) * Math.PI / 180, p = lat * Math.PI / 180; return Math.asin(sin(p) * sin(dec) + cos(p) * cos(dec) * cos(h)) * 180 / Math.PI;
}
const S = JSON.parse(fs.readFileSync(path.join(here, 'session3.json'))).twelve; let ok = 0, n = 0; const rows = [];
pairs.forEach(([a, b], i) => {
  const w = M.get(a), c = M.get(b), pt = w.geo.map((g) => gaz.get(g.slice(1))).filter(Boolean), mid = [0, 1].map((k) => pt.reduce((s, p) => s + p[k], 0) / pt.length), later = phones.filter((m) => m.cog === c.cog && m.sent > c.sent).map((m) => m.sent);
  const mine = [(c.sent - w.sent) / 6e4, (w.exp - c.sent) / 6e4, later.length ? (Math.min(...later) - c.sent) / 6e4 : null, sun(w.sent, ...mid)], s = S[i], theirs = [s.minutes_to_the_word, s.minutes_it_would_have_run_on, s.next ? s.next.minutes : null, s.sun_at_the_order];
  const eq = mine.map((v, k) => (v === null || theirs[k] === null ? v === theirs[k] : Math.abs(v - theirs[k]) <= (k === 3 ? 1 : .051))); n += 4; ok += eq.filter(Boolean).length; rows.push({ order: i + 1, mine: mine.map((v) => v === null ? null : +v.toFixed(1)), equal: eq });
});
fs.writeFileSync(path.join(here, 'check3.json'), JSON.stringify({ equal: ok, of: n, rows }, null, 1)); console.log(ok, 'of', n, JSON.stringify(rows.filter((r) => r.equal.includes(false))));
