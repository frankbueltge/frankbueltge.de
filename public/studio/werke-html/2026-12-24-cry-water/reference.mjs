/* CRY WATER — the numbers behind the two walls, drawn once and committed.
   node reference.mjs limits            the limits of the 2014 test (95 % of white noise) for every length of record
   node reference.mjs worlds 600        600 made Atlantics a side, read once a year from 2014 to 2070 with the page's code
   node reference.mjs hand 600          the hand: 600 oceans a side pushed to zero flow, let go, and timed until two thirds are back
   node reference.mjs silence 600       the seat: every silence in 600 oceans a side with days and weather, and how many were the end
   All write into reference.json, the last two also into numbers.js for the page; with a fourth word, show, they only print. Seeds are fixed: anyone can draw them again. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
require('./ocean.js'); require('./tests.js');
const { ocean, tests } = globalThis.CRY;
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
function oneOcean(world, i, limits) {
  const set = world === 'set', seed = (set ? 500000 : 100000) + i;
  const f = ocean.asFlow(ocean.made(seed, set, MONTHS), 16.97, 3.2, 240), rows = [];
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
  const { D } = record(), out = { oceans: N, note: 'pushed to zero flow and let go; back when 65 in 100 of the fall are; months', years: [] };
  for (const y of [2026, 2032, 2038, 2044, 2050]) {
    const m0 = Math.round((y - 2004.25) * 12), W = [false, true].map(set => Array.from({ length: N }, (_, i) => held(D, set, i, m0)).filter(Boolean));
    const half = W.map(w => quant(w.map(o => o.back), 0.5)), by = W.map(w => w.filter(o => o.back === Infinity && !o.own).length);
    let later = 0, tie = 0; for (const a of W[1]) for (const b of W[0]) { if (a.back > b.back) later++; else if (a.back === b.back) tie++; }
    const walls = W.map(w => { const g = []; for (let k = 0; k + 60 <= w.length; k += 60) g.push(quant(w.slice(k, k + 60).map(o => o.back), 0.5)); return g; }); let right = 0; for (const a of walls[1]) for (const b of walls[0]) if (a > b) right++;
    out.years.push({ year: y, running: W.map(w => w.length), half_back: half.map(v => +v.toFixed(1)), ended_by_hand: by, one_fall_later: +((later + tie / 2) / (W[0].length * W[1].length)).toFixed(3), walls: { pairs: walls[0].length * walls[1].length, right } });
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

if (process.send) {
  process.on('message', m => {
    if (m.job === 'limit') process.send({ n: m.n, v: limitFor(m.n) });
    if (m.job === 'ocean') process.send(oneOcean(m.world, m.i, m.limits));
    if (m.job === 'end') process.exit(0);
  });
} else {
  const mode = process.argv[2], jobs = [], done = [];
  if (mode === 'hand' || mode === 'silence') {
    const o = load(); o[mode] = (mode === 'hand' ? handNumbers : silenceNumbers)(+(process.argv[3] || 600)); console.log(JSON.stringify(o[mode])); if (process.argv[4] === 'show') process.exit(0);
    save(o);
    if (o.hand && o.silence) writeFileSync(join(here, 'numbers.js'), '/* CRY WATER — written by reference.mjs: what a hand and a silence are worth. */\n(typeof self !== \'undefined\' ? self : globalThis).CRYNUMBERS = ' + JSON.stringify({ hand: o.hand, silence: o.silence }) + ';\n');
    process.exit(0);
  }
  if (mode === 'limits') for (const n of [...LENGTHS].reverse()) jobs.push({ job: 'limit', n });
  if (mode === 'worlds') { const limits = load().limits; const N = +(process.argv[3] || 600); for (let i = 0; i < N; i++) for (const world of ['held', 'set']) jobs.push({ job: 'ocean', world, i, limits }); }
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
  save(o); console.log('written', OUT);
}
