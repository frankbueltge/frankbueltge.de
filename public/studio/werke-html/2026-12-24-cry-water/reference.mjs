/* CRY WATER — the numbers behind the two walls, drawn once and committed.
   node reference.mjs limits            the limits of the 2014 test (95 % of white noise) for every length of record
   node reference.mjs worlds 600        600 made Atlantics a side, read once a year from 2014 to 2070 with the page's code
   Both write into reference.json. Seeds are fixed: anyone can draw them again. */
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

if (process.send) {
  process.on('message', m => {
    if (m.job === 'limit') process.send({ n: m.n, v: limitFor(m.n) });
    if (m.job === 'ocean') process.send(oneOcean(m.world, m.i, m.limits));
    if (m.job === 'end') process.exit(0);
  });
} else {
  const mode = process.argv[2], jobs = [], done = [];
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
