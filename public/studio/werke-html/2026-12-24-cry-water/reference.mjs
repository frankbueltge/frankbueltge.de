/* CRY WATER — the numbers behind the two walls, drawn once and committed.
   node reference.mjs limits            the limits of the 2014 test (95 % of white noise) for every length of record
   node reference.mjs worlds 600        600 made Atlantics a side, read once a year from 2014 to 2070 with the page's code
   node reference.mjs hand 600          the hand: 600 oceans a side pushed to zero flow, let go, and timed until two thirds are back
   node reference.mjs silence 600       the seat: every silence in 600 oceans a side with days and weather, and how many were the end
   node reference.mjs thin 600          the 600 oceans with nothing coming once more, thinned by 24 to 39 in 100 to 2100, under the seven tests
   node reference.mjs rest 600          three kinds of ocean, one of whose ends leaves two to six million cubic metres a second: what terms of 6, 14 and 30 days are worth
   node reference.mjs dates 600         the Field's dating method on twenty years of months from each of the three kinds
   All write into reference.json, and what the page needs into numbers.js; with a fourth word, show, they only print. Seeds are fixed: anyone can draw them again. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
require('./ocean.js'); require('./tests.js'); require('./date112.js');
const { ocean, tests } = globalThis.CRY, { DATE112 } = globalThis;
const OUT = join(here, 'reference.json');
const load = () => existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const save = o => writeFileSync(OUT, JSON.stringify(o));
const MONTHS = 792, LENGTHS = []; for (let n = 120; n <= MONTHS; n += 12) LENGTHS.push(n);
const DRAWS = 20000, PROCS = 3;

function limitFor(n) {
  const r = ocean.rng(777000 + n), w = tests.settings(n).b14_window, a = [], b = [];
  for (let i = 0; i < DRAWS; i++) {
    const x = new Float64Array(n); for (let k = 0; k < n; k++) x[k] = r.normal();
    const [v, c] = tests.varianceAc1(x, w); a.push(tests.tau(v)); b.push(tests.tau(c));
  }
  a.sort((p, q) => p - q); b.sort((p, q) => p - q);
  const at = Math.floor(0.95 * DRAWS);
  return [+a[at].toFixed(4), +b[at].toFixed(4)];
}
/* the UN climate panel's sixth report, chapter 9: the weakening by 2100 against 1995 to 2014, its middle estimates for the lowest and the highest path */
const WEAKER = [0.24, 0.39], shareOf = seed => WEAKER[0] + ocean.rng(seed * 7 + 1).u() * (WEAKER[1] - WEAKER[0]);
function oneOcean(world, i, limits) {
  const set = world === 'set', seed = (set ? 500000 : 100000) + i, rows = [];
  let f = ocean.asFlow(ocean.made(seed, set, MONTHS), 16.97, 3.2, 240); if (world === 'thin') f = ocean.thin(f, 16.97, shareOf(seed));
  for (const n of LENGTHS) {                         // the post listens to its fall: the flow, and nothing after it is dry
    const o = tests.run(f.flow.subarray(0, n), { rng: ocean.rng(seed * 31 + n), copies: 99, limits });
    rows.push(o.sounds.map(Number).join(''));
  }
  return { world, i, dry: f.dry, rows };
}

/* what the page needs of the measured record: its half-days and months */
function record() { const raw = readFileSync(join(here, 'data.js'), 'utf8'), D = JSON.parse(raw.slice(raw.indexOf('=', raw.indexOf('CRYDATA')) + 1).trim().replace(/;$/, '')), b = Buffer.from(D.moc, 'base64'); return { D, moc: new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }; }
const DAY = 864e5, SINCE = Date.UTC(2004, 3, 1), OPEN = (Date.UTC(2024, 2, 22) - SINCE) / DAY, END = (Date.UTC(2070, 3, 1) - SINCE) / DAY;
const quant = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
/* the same hold as somebody at the fall has to time it, with no second ocean beside it that was not pushed: months until the water,
   weather and all, first stands at two thirds of its mean over the ten years before */
function timed(D, set, i, m0) {
  const x = ocean.made((set ? 500000 : 100000) + i, set, MONTHS), f = ocean.asFlow(x, D.monthly_mean, D.monthly_sd, 240), zero = ocean.atZero(f, D.monthly_mean, D.monthly_sd), step = 1 / 25;
  if (f.dry >= 0 && f.dry <= m0) return null;
  let usual = 0; for (let k = m0 - 120; k < m0; k++) usual += (x[k] - zero) / 120;
  const at = m => { const a = Math.floor(m), b = Math.min(MONTHS - 1, a + 1); return x[a] + (x[b] - x[a]) * (m - a); };
  for (let e = zero - at(m0), k = m0; k < MONTHS - 1;) {
    for (let s = 0; s < 25; s++) { e = ocean.push(e, at(k + s * step), step / 12); if (e === -Infinity) return { back: Infinity, own: false }; }
    k++; if (f.dry >= 0 && k >= f.dry) return { back: Infinity, own: true };
    if (x[k] + e - zero >= 0.65 * usual) return { back: k - m0, own: false };
  }
  return { back: Infinity, own: true };
}
const pairs = (a, b) => { let l = 0, t = 0; for (const p of a) for (const q of b) { if (p.back > q.back) l++; else if (p.back === q.back) t++; } return +((l + t / 2) / (a.length * b.length)).toFixed(3); };
/* one hold: from the state at zero flow in month m0; months until two thirds are back, Infinity if the hand ended it, null if the fall was dry */
function held(D, set, i, m0) {
  const x = ocean.made((set ? 500000 : 100000) + i, set, MONTHS), f = ocean.asFlow(x, D.monthly_mean, D.monthly_sd, 240), zero = ocean.atZero(f, D.monthly_mean, D.monthly_sd), step = 1 / 25;
  if (f.dry >= 0 && f.dry <= m0) return null;
  const at = m => { const a = Math.floor(m), b = Math.min(MONTHS - 1, a + 1); return x[a] + (x[b] - x[a]) * (m - a); };
  for (let e = zero - at(m0), m = m0; m < MONTHS - 1; m += step) {
    if (f.dry >= 0 && m >= f.dry) return { back: Infinity, own: true };
    e = ocean.push(e, at(m), step / 12); if (e === -Infinity) return { back: Infinity, own: false };
    if (e > -0.35 * (at(m) - zero)) return { back: m - m0 + step, own: false };
  }
  return { back: Infinity, own: true };
}
function handNumbers(N) {
  const { D } = record(), out = { oceans: N, note: 'pushed to zero flow and let go; back when 65 in 100 of the fall are; months. as_seen: timed on the water as it runs, against its mean of the ten years before. beside_an_unpushed_twin: against the same ocean under the same weather without the push, which nobody has', years: [] };
  for (const y of [2026, 2032, 2038, 2044, 2050]) {
    const m0 = Math.round((y - 2004.25) * 12), W = [false, true].map(set => Array.from({ length: N }, (_, i) => held(D, set, i, m0)).filter(Boolean));
    const half = W.map(w => quant(w.map(o => o.back), 0.5)), by = W.map(w => w.filter(o => o.back === Infinity && !o.own).length);
    let later = 0, tie = 0; for (const a of W[1]) for (const b of W[0]) { if (a.back > b.back) later++; else if (a.back === b.back) tie++; }
    const walls = W.map(w => { const g = []; for (let k = 0; k + 60 <= w.length; k += 60) g.push(quant(w.slice(k, k + 60).map(o => o.back), 0.5)); return g; }); let right = 0; for (const a of walls[1]) for (const b of walls[0]) if (a > b) right++;
    const V = [false, true].map(set => Array.from({ length: N }, (_, i) => timed(D, set, i, m0)).filter(Boolean)), hv = V.map(w => quant(w.map(o => o.back), 0.5));
    out.years.push({ year: y, running: W.map(w => w.length), ended_by_hand: by, as_seen: { half_back: hv, one_fall_later: pairs(V[1], V[0]) },
      beside_an_unpushed_twin: { half_back: half.map(v => +v.toFixed(1)), one_fall_later: +((later + tie / 2) / (W[0].length * W[1].length)).toFixed(3), walls: { pairs: walls[0].length * walls[1].length, right } } });
  }
  return out;
}
function silenceNumbers(N) {
  const { D, moc } = record(), sky = ocean.weather(moc, D.first_day, D.monthly), all = [], per = [[], []], T = [0.5, 1, 1.5, 2, 3, 4, 5, 5.5, 6, 7, 8, 9, 10, 12, 14, 17, 20, 25, 30, 45, 60, 90]; let ran = [0, 0], ends = 0;
  [false, true].forEach((set, w) => { for (let i = 0; i < N; i++) {
    const seed = (set ? 500000 : 100000) + i, f = ocean.asFlow(ocean.made(seed, set, MONTHS), D.monthly_mean, D.monthly_sd, 240); if (f.dry >= 0 && f.dry * END / MONTHS < OPEN + 365) continue; ran[w]++;
    const s = ocean.stops(ocean.days(f, sky, seed, OPEN, OPEN + Math.floor((END - 1 - OPEN) * 2) / 2)), end = f.dry >= 0 && s.length && !s[s.length - 1].back; if (end) ends++;
    s.forEach((q, k) => { const last = end && k === s.length - 1; if (last || q.back) all.push({ days: q.half / 2, end: last }); }); per[w].push(s.filter(q => q.back).length);
  } });
  return { oceans: ran, ended: ends, note: 'both walls together, from 22 March 2024 to 2070; a silence is a stretch of half-days at or below zero', came_back_per_ocean: per.map(p => ({ median: quant(p, .5), p10: quant(p, .1), p90: quant(p, .9) })), longest_that_came_back: Math.max(...all.filter(q => !q.end).map(q => q.days)),
    lasted: T.map(d => { const l = all.filter(q => q.days >= d); return { days: d, stops: l.length, end: l.filter(q => q.end).length }; }) };
}

function forPage(o) { const n = {}; for (const k of ['hand', 'silence', 'thin', 'rest', 'dates']) if (o[k]) n[k] = o[k]; writeFileSync(join(here, 'numbers.js'), '/* CRY WATER — written by reference.mjs: what a hand, a silence, a thinning and a date are worth. */\n(typeof self !== \'undefined\' ? self : globalThis).CRYNUMBERS = ' + JSON.stringify(n) + ';\n'); }
/* Three kinds of ocean, listened to for one rule: call it at the first silence that has lasted so many days. Nothing coming; an end that
   runs dry; an end that leaves two to six million cubic metres a second. From 22 March 2024 to 2070, by the half-day. */
function restNumbers(N) {
  const { D, moc } = record(), sky = ocean.weather(moc, D.first_day, D.monthly), year = ocean.swings(moc), T = [6, 14, 30], PER = END / MONTHS, YEARS = 10, out = { oceans: N, note: 'a call at the first silence that has lasted so many days; the end: from then on under six million cubic metres a second, weather aside; early: before the end, on: at or after it, never: ended and never called; wait: days from the end to the call, median', kinds: {} };
  for (const kind of ['held', 'dry', 'rest']) {
    let ran = 0, ended = 0; const called = T.map(() => ({ early: 0, on: 0, never: 0, wait: [], returned: 0 })), longest = [], many = [];
    for (let i = 0; i < N; i++) {
      const seed = (kind === 'held' ? 100000 : 500000) + i; let f = ocean.asFlow(ocean.made(seed, kind !== 'held', MONTHS), D.monthly_mean, D.monthly_sd, 240);
      const at = ocean.under(f); if (kind === 'rest') f = ocean.leave(f, 2 + 4 * ocean.rng(seed * 11 + 3).u());
      if (at >= 0 && at * PER < OPEN + 365) continue; ran++; if (at >= 0) ended++;
      const s = ocean.stops(ocean.days(f, sky, seed, OPEN, OPEN + Math.floor((END - 1 - OPEN) * 2) / 2, year)), end = at >= 0 ? at * PER - OPEN : Infinity;
      if (kind === 'rest' && at * PER < END - 1 - YEARS * 365.25) { const l = s.filter(q => q.from / 2 >= end && q.from / 2 < end + YEARS * 365.25 && q.back); longest.push(Math.max(...l.map(q => q.half / 2))); many.push(l.length); }
      T.forEach((d, k) => { const q = s.find(q => q.half / 2 >= d), c = called[k]; if (!q) { if (at >= 0) c.never++; return; } const day = q.from / 2 + d; if (day >= end) { c.on++; c.wait.push(day - end); if (q.back) c.returned++; } else c.early++; });
    }
    out.kinds[kind] = { ran, ended, terms: called.map((c, k) => ({ days: T[k], early: c.early, on: c.on, never: c.never, wait: c.wait.length ? Math.round(quant(c.wait, .5)) : null, came_back_after_a_right_call: c.returned })) };
    if (longest.length) out.after = { oceans: longest.length, years: YEARS, silences: quant(many, .5), longest: quant(longest, .5), longest_of_all: Math.max(...longest) };
  }
  return out;
}
/* the Field's method, as published and as the Field runs it: June 2011 as the beginning, the penalty at the weight that returns the published range */
function dateNumbers(N) {
  const { D } = record(), opt = { penalty: 0.002, a_min: 0.1, a_max: 30, sd_there: Math.sqrt(0.3 / (4 * Math.sqrt(2.34))), start: 2004.25 }, out = { oceans: N, months: 240, begins: 'June 2011', note: 'date112.js of the Field on April 2004 to March 2024' };
  for (const world of ['held', 'thin', 'set']) {
    const set = world === 'set', y = []; for (let i = 0; i < N; i++) {
      const seed = (set ? 500000 : 100000) + i; let f = ocean.asFlow(ocean.made(seed, set, MONTHS), D.monthly_mean, D.monthly_sd, 240); if (world === 'thin') f = ocean.thin(f, D.monthly_mean, shareOf(seed));
      const r = DATE112.fit(Float64Array.from(f.flow.subarray(0, 240)), 86, opt); y.push(r ? r.year : NaN); }
    out[world] = { before_2100: y.filter(v => v < 2100).length, in_2055_to_2075: y.filter(v => v >= 2055 && v < 2075).length, none: y.filter(v => v === Infinity).length, unreadable: y.filter(v => v !== v).length };
  }
  return out;
}

if (process.send) {
  process.on('message', m => {
    if (m.job === 'limit') process.send({ n: m.n, v: limitFor(m.n) });
    if (m.job === 'ocean') process.send(oneOcean(m.world, m.i, m.limits));
    if (m.job === 'end') process.exit(0);
  });
} else {
  const mode = process.argv[2], jobs = [], done = [];
  const COUNTS = { hand: handNumbers, silence: silenceNumbers, rest: restNumbers, dates: dateNumbers };
  if (COUNTS[mode]) {
    const o = load(); o[mode] = COUNTS[mode](+(process.argv[3] || 600)); console.log(JSON.stringify(o[mode])); if (process.argv[4] === 'show') process.exit(0);
    save(o); forPage(o); process.exit(0);
  }
  if (mode === 'limits') for (const n of [...LENGTHS].reverse()) jobs.push({ job: 'limit', n });
  if (mode === 'worlds') { const limits = load().limits; const N = +(process.argv[3] || 600); for (let i = 0; i < N; i++) for (const world of ['held', 'set']) jobs.push({ job: 'ocean', world, i, limits }); }
  if (mode === 'thin') { const limits = load().limits; for (let i = 0; i < +(process.argv[3] || 600); i++) jobs.push({ job: 'ocean', world: 'thin', i, limits }); }
  const total = jobs.length;
  await Promise.all(Array.from({ length: PROCS }, () => new Promise(res => {
    const c = fork(fileURLToPath(import.meta.url));
    const next = () => { const j = jobs.shift(); if (!j) { c.send({ job: 'end' }); return; } c.send(j); };
    c.on('message', m => { done.push(m); if (done.length % 100 === 0) console.log(done.length, 'of', total); next(); });
    c.on('exit', res); next();
  })));
  const o = load();
  if (mode === 'limits') { o.limits = LENGTHS.map(n => done.find(d => d.n === n).v); o.limits_note = '95 % limits of Kendall\'s tau for the two indicators of the 2014 test on white noise, ' + DRAWS + ' draws at each length from 120 months, in steps of twelve'; }
  if (mode === 'worlds') {
    const w = {};
    for (const world of ['held', 'set']) {
      const all = done.filter(d => d.world === world).sort((a, b) => a.i - b.i), any = s => s.includes('1');
      const wet = (d, k) => d.dry < 0 || d.dry >= LENGTHS[k];           // still running at reading k
      const year = LENGTHS.map((n, k) => {
        const on = all.filter(d => wet(d, k)), off = all.filter(d => !wet(d, k));
        return { year: 2004 + n / 12, running: on.length, sounding: on.filter(d => any(d.rows[k])).length, dry: off.length, dry_sounding: off.filter(d => any(d.rows[k])).length };
      });
      const dry = all.filter(d => d.dry >= 0), s = dry.map(d => 2004.25 + d.dry / 12).sort((a, b) => a - b), at = p => s.length ? +s[Math.floor(p * s.length)].toFixed(1) : null;
      const last = d => { let k = -1; while (k + 1 < LENGTHS.length && wet(d, k + 1)) k++; return k; };          // the last reading while water ran
      const read = dry.filter(d => last(d) >= 0), next = read.filter(d => last(d) + 1 < LENGTHS.length);
      w[world] = { oceans: all.length, year, dry: dry.length, dry_quantiles: { p05: at(.05), p25: at(.25), p50: at(.5), p75: at(.75), p95: at(.95) },
        sounded_by_2024: all.filter(d => d.rows.slice(0, 11).some((r, k) => wet(d, k) && any(r))).length,
        sounded_by_2070: all.filter(d => d.rows.some((r, k) => wet(d, k) && any(r))).length,
        last_reading_before_dry: { read: read.length, sounding: read.filter(d => any(d.rows[last(d)])).length },
        first_reading_after_dry: { read: next.length, sounding: next.filter(d => any(d.rows[last(d) + 1])).length },
        each_2024: tests.NAMES.map((_, q) => all.filter(d => d.rows[10][q] === '1').length) };
    }
    o.worlds = w; o.worlds_note = 'made Atlantics read once a year, each March from 2014 to 2070, with the code of the page (99 copies); a reading sounds when at least one of the seven tests does; a fall is dry from the month its flow reaches zero for good, and its post goes on reading';
  }
  if (mode === 'thin') {
    const any = s => s.includes('1'), at = k => done.filter(d => any(d.rows[k])).length;
    o.thin = { oceans: done.length, weaker_by_2100: WEAKER, note: 'the oceans with nothing coming, thinned in a straight line; a reading sounds when at least one of the seven tests does', year: LENGTHS.map((n, k) => ({ year: 2004 + n / 12, sounding: at(k) })), sounded_by_2024: done.filter(d => d.rows.slice(0, 11).some(any)).length, each_2024: tests.NAMES.map((_, q) => done.filter(d => d.rows[10][q] === '1').length) }; forPage(o);
  }
  save(o); console.log('written', OUT);
}
