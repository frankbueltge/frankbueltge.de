/* CROSSED POLARS, the calculated part, step 4 of 4: from 48 sets to years.js (what the page needs) and given.json (what comes out).
       node calc/given.js <s.json from series.py> <sets.json from pick.py> <folder of this work>
   1. Runs every set through the readings, 1998 to 2025, in the first hole (begun anew after gaps) and in the second, which no set has
      seen, and notes for every winter how many close it, on which day, and what the thermometers say.
   2. Sets the start: 30 September 2025 as read in the first hole down to 13 m; below that the ice as the second hole finds it, moved by
      the difference between the two at 13 m, which fades within a few metres; the crest as each set has run it up to that day.
   3. Gives the mountain one of its years again and again until the gap closes, for all 22 years with at most 60 unread days; and a few
      rows of years in their order. */
'use strict';
const fs = require('fs'), path = require('path'), [, , IN, SETS, OUT] = process.argv;
require(path.join(OUT, 'rock.js')); require(path.join(OUT, 'again.js'));
const R = globalThis.Rock, Q = JSON.parse(fs.readFileSync(IN)), sets = JSON.parse(fs.readFileSync(SETS)), MS = 864e5, day0 = Date.parse(Q.day0);
const D = s => Math.round((Date.parse(s) - day0) / MS), iso = d => new Date(day0 + d * MS).toISOString().slice(0, 10), read = r => r.filter(x => x != null).length;
const at = (s, z) => { const { Z, N } = R; if (z <= Z[0]) return s.T[0]; let i = 1; while (i < N - 1 && Z[i] < z) i++; const f = (z - Z[i - 1]) / (Z[i] - Z[i - 1]); return s.T[i - 1] + (s.T[i] - s.T[i - 1]) * f; };
const gapOf = (s, foot) => { let g = 0; for (let r = 5; r <= Math.round(foot * 10); r++) if (at(s, r / 10) >= 0) g++; return g / 10; };
const summary = JSON.parse(fs.readFileSync(path.join(OUT, 'summary.json'))), mid = globalThis.Again.mid;
/* a day's readings as a profile; below the last thermometer the calculation so far, or the hole of 100 m, moved to meet it */
function profile(zz, row, below) { const xs = [], ys = []; row.forEach((v, j) => { if (v != null) { xs.push(zz[j]); ys.push(v); } }); const lz = xs[xs.length - 1], lv = ys[ys.length - 1], g = below ? z => at(below, z) : z => R.lerp(Q.zd, Q.vd, z), l = below ? 8 : 15, r = g(lz); for (let z = lz + 1.5; z < 98; z += 3) { xs.push(z); ys.push(g(z) + (lv - r) * Math.exp(-(z - lz) / l)); } return [xs, ys]; }

const closings = { left: {}, right: {} }, winterOf = d => { const t = new Date(day0 + d * MS); return t.getUTCFullYear() + (t.getUTCMonth() >= 9 ? 1 : 0); };
const side = sets.map((p, n) => {
  let k = 0; while (read(Q.L[k]) < 10) k++; let [xs, ys] = profile(Q.zl, Q.L[k]); const m = R.column(p, xs, ys), s = R.column(p, xs, ys.map(v => v + p.ds)), before = new Float64Array(R.N); let un = 0, r = null; const best = { left: {}, right: {} };
  const note = (h, d, g) => { const y = winterOf(d), b = best[h][y] = best[h][y] || { min: 99, on: null, days: 0 }; b.days++; if (g < b.min) { b.min = g; if (g === 0) b.on = d; } };
  for (let d = k; d < Q.n - 1; d++) {
    const gone = Q.seg[d] || Q.seg[d + 1], a = Q.tl[d], b = Q.tl[d + 1]; if (!gone && un && read(Q.L[d]) >= 10) { [xs, ys] = profile(Q.zl, Q.L[d], m); R.set(m, p, xs, ys); un = 0; } if (gone) un = 1;
    before.set(s.T); R.day(s, p, a < 0 ? a * p.fw : a * p.fs, b < 0 ? b * p.fw : b * p.fs, null); R.day(m, p, a, b, before); note('left', d + 1, gapOf(m, 13));
    if (d >= Q.first + 2) { if (!r) { [xs, ys] = profile(Q.zr, Q.R[d], m); r = R.column(p, xs, ys); } R.day(r, p, Q.tr[d], Q.tr[d + 1], before); note('right', d + 1, gapOf(r, 22.5)); }
  }
  for (const h of ['left', 'right']) for (const y in best[h]) if (best[h][y].days > 200) (closings[h][y] = closings[h][y] || []).push(best[h][y]);
  if (n % 12 === 11) console.log('through the readings:', n + 1); return Array.from(s.T);
});
const held = {}; for (const h of ['left', 'right']) held[h] = Object.keys(closings[h]).filter(y => summary[h].winters.find(w => w.winter === +y && w.state !== 'not read')).map(y => { const c = closings[h][y], on = c.filter(b => b.on != null).map(b => b.on), w = summary[h].winters.find(v => v.winter === +y), open = c.filter(b => b.on == null).map(b => b.min);
  return { winter: +y, read: w.state === 'closed' ? w.closed : 'open, ' + w.smallest_gap_m + ' m', closes_in: on.length, of: c.length, median_day: on.length ? iso(Math.round(mid(on))) : null, median_smallest_gap_where_open: open.length ? +mid(open).toFixed(1) : null }; });

/* the start */
const a = Q.L[Q.n - 1], b = Q.R[Q.n - 1], xs = [], ys = [], xb = [], yb = []; a.forEach((v, j) => { if (v != null) { xs.push(Q.zl[j]); ys.push(v); } }); b.forEach((v, j) => { if (v != null) { xb.push(Q.zr[j]); yb.push(v); } });
const dif = ys[ys.length - 1] - R.lerp(xb, yb, 13); for (const z of [14, 15, 16, 17, 17.5, 20, 22.5]) { xs.push(z); ys.push(+(R.lerp(xb, yb, z) + dif * Math.exp(-(z - 13) / 3)).toFixed(3)); } for (const [z, v] of [[32, -.151], [42, -.136], [62, -.053], [82, -.05], [99, 0]]) { xs.push(z); ys.push(v); }
const b64 = v => { const o = new Int16Array(v.map(x => Math.round(x * 1000))); return Buffer.from(o.buffer).toString('base64'); };
const years = [], unread = {}; for (let y = 2000; y <= 2025; y++) { const f = D(`${y - 1}-10-01`), t = D(`${y}-09-30`); let u = 0; for (let d = f; d <= t; d++) u += Q.seg[d]; unread[y] = u; if (u <= 60) years.push({ y, t: b64(Q.tl.slice(f, t + 1)) }); }
const data = o => ({ start: [xs, ys], sets: o.map(i => { const { ds, cost, ...p } = sets[i]; return p; }), side: b64(o.flatMap(i => side[i])), years });

/* which calculation stands where in the window: neighbours close about equally easily, so that the edge of the frost is a line and not a comb */
const first = globalThis.Again(R, data(sets.map((_, i) => i))); const ease = new Float64Array(sets.length); for (const y of [2000, 2005, 2005, 2022]) { first.run(y); first.min.forEach((g, c) => ease[c] += g); }
const P = sets.length, hill = Array.from({ length: P }, (_, i) => ({ i, h: Math.sin(i * .31 + .7) + .62 * Math.sin(i * .73 + 2.1) + .35 * Math.sin(i * 1.57 + .4) })).sort((p, q) => p.h - q.h), order = new Array(P); Array.from(ease, (e, c) => ({ e, c })).sort((p, q) => p.e - q.e).forEach((v, r) => { order[hill[r].i] = v.c; });
const G = data(order);

/* one year again and again */
const quart = v => { const s = v.slice().sort((x, y) => x - y); return [s[0], s[Math.floor(P / 4)], s[Math.floor(P / 2)], s[Math.floor(P * 3 / 4)], s[P - 1]]; }, LIMIT = 14, again = {};
for (const { y } of years) { const A = globalThis.Again(R, G), n = new Array(P).fill(null); let once = null; for (let k = 1; k <= LIMIT && n.includes(null); k++) { A.run(y); if (k === 1) once = { smallest_gap: +mid(A.min).toFixed(1), deepest_frost: +mid(A.deep).toFixed(1) }; A.hit.forEach((h, c) => { if (h && n[c] === null) n[c] = k; }); }
  const v = n.map(x => x === null ? 99 : x); again[y] = { ...once, never_within_14: v.filter(x => x === 99).length, winters_until_closed: quart(v), each: v }; console.log(y, 'once: gap', once.smallest_gap, '| winters until closed, quartiles', quart(v).join(' '), '| never', again[y].never_within_14); }
/* for the page: in how many of the 48 a year, given again and again, closes the mountain within 14 winters, and after how many at most */
G.closes = {}; for (const y in again) { const v = again[y].each.filter(n => n < 99); G.closes[y] = [v.length, v.length ? Math.max(...v) : 0]; }
fs.writeFileSync(path.join(OUT, 'years.js'), '/* made by calc/given.js: 48 sets of rock, the state of the crest on 30 September 2025, and 22 years of temperature 0.4 m down in the first hole of the\n   Schilthorn, thousandths of a degree, 1 October to 30 September. From PERMOS 2026: PERMOS Database. DOI:10.13093/permos-2026-01 (CC BY 4.0). */\nwindow.YEARS_AGAIN = ' + JSON.stringify(G) + ';\n');

const rows = {}; for (const [name, list] of Object.entries({ 'the readable years from 2000 to 2009, in their order': [2000, 2001, 2004, 2005, 2006, 2007, 2008, 2009], 'the years since 2018, in their order': [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025], '2005 twice, then the years since 2018, twice over': [2005, 2005, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] })) { const A = globalThis.Again(R, G); rows[name] = list.map(y => { A.run(y); return { year: y, closed_in: A.count(), median_smallest_gap: +mid(A.min).toFixed(1) }; }); console.log(name, rows[name].map(r => r.year + ':' + r.closed_in).join(' ')); }
fs.writeFileSync(path.join(OUT, 'given.json'), JSON.stringify({ what: 'Calculated, not measured: 48 sets of rock that fit the first hole about equally well, each begun on 30 September 2025 and given years of the readings again. 99 stands for: not within 14.', of: P, unread_days_filled: unread, gaps_filled: Q.filled, mean_at_40_cm: Object.fromEntries(years.map(v => { const f = D(`${v.y - 1}-10-01`), t = D(`${v.y}-09-30`); return [v.y, +(Q.tl.slice(f, t + 1).reduce((a, x) => a + x, 0) / (t - f + 1)).toFixed(3)]; })), held_against_the_readings: held, a_year_again_and_again: again, in_a_row: rows }, null, 1));
for (const h of ['left', 'right']) for (const w of held[h]) if (w.winter > 2018) console.log(h, w.winter, 'read', w.read, '| closes in', w.closes_in, 'of', w.of, w.median_day, w.median_smallest_gap_where_open);
