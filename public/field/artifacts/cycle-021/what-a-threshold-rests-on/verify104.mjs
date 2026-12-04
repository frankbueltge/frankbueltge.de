// Study 104 -- read every figure of state 1 from the rendered page at two widths and recount it, independently of
// build104.py's totals: the counts from the conductor's codes (codes104.json), the positions from the thresholds and
// the measures, the measures from the series as carried (data104.json), the predictions under PREDICTIONS104.md.
// With the cached ERA5 file (sources104.json gives its hash) it also recomputes the twelve-month measure from the days.
// Usage: node verify104.mjs [<cache directory>] [--shot]   (needs playwright; --shot writes process/1.png, 1100 px
// wide, full page)
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'));
const C = J('codes104.json'), D = J('data104.json'), RES = J('results104.json'), Q = J('quotes104.json'), SRC = J('sources104.json');
const cache = process.argv.slice(2).find((a) => !a.startsWith('--'));
const shot = process.argv.includes('--shot');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const r2 = (x) => Math.round((x + 1e-12) * 100) / 100;
const f2 = (v) => v.toFixed(2);

// ---- the measures, from the series as carried
const G = D.series.gistemp_pi, E5 = D.series.era5_pi;
const M = Object.fromEntries(D.measures.map((m) => [m.id, m.value]));
let s = 0; for (let y = 2006; y <= 2025; y++) s += G[y];
ok(Math.abs(s / 20 - M.W_20y) <= 0.011, `W_20y ${M.W_20y} vs mean of carried years ${(s / 20).toFixed(3)}`);
ok(M.W_2025_G === G[2025], `W_2025_G ${M.W_2025_G} vs ${G[2025]}`);
ok(M.W_2025_E === E5[2025], `W_2025_E ${M.W_2025_E} vs ${E5[2025]}`);
ok(M.W_report === 1.4, 'W_report is the report\'s 1.4');
ok(D.november_2026_era5 === D.series.era5_2026_months_pi['11'], 'November 2026 as carried');
if (cache) {
  const f = join(cache, SRC.data.ERA5.cache_name);
  if (existsSync(f)) {
    const buf = readFileSync(f);
    ok(createHash('sha256').update(buf).digest('hex') === SRC.data.ERA5.sha256, 'ERA5 file hash');
    const head = buf.toString('utf8').split('\n').find((l) => l.startsWith('date')).split(',');
    const ia = head.indexOf('anom_1850_1900');
    const days = buf.toString('utf8').split('\n').filter((l) => /^\d{4}-\d\d-\d\d,/.test(l)).map((l) => l.split(','))
      .filter((r) => r[0] >= '2025-12-01' && r[0] <= '2026-11-30');
    ok(days.length === 365, `365 days in the twelve months, found ${days.length}`);
    const w = days.reduce((a, r) => a + Number(r[ia]), 0) / days.length;
    ok(r2(w) === M.W_12m, `W_12m ${M.W_12m} vs days ${w.toFixed(4)}`);
  } else console.log('note: no ERA5 file in the cache; the twelve-month measure is taken as carried');
} else console.log('note: no cache given; the twelve-month measure is taken as carried');

// ---- the recount from the codes
const els = C.elements, n = els.length;
ok(n === 12, `twelve elements, found ${n}`);
const lines = Object.fromEntries(['obs', 'paleo', 'model', 'expert'].map((k) => [k, els.filter((e) => e.basis[k] === 'yes').length]));
const obsLenient = els.filter((e) => e.basis.obs === 'yes' || e.basis.obs_proximity === 'yes').length;
const from2022 = els.filter((e) => e.threshold.printed.central.startsWith('from_source')).length;
const pos = (e, w) => { const t = e.threshold; return w < t.min ? 'below' : w < t.central ? 'low' : w <= t.max ? 'past_central' : 'past_all'; };
const cnt = {};
for (const m of D.measures) {
  const p = els.map((e) => pos(e, m.value));
  cnt[m.id] = { w: m.value, pc: p.filter((x) => x === 'past_central' || x === 'past_all').length, in: p.filter((x) => x === 'low' || x === 'past_central').length,
    bl: p.filter((x) => x === 'below').length, pa: p.filter((x) => x === 'past_all').length };
}
const ms = D.measures.slice().sort((a, b) => a.value - b.value), lo = ms[0], hi = ms[ms.length - 1];
const calls = C.calls.filter((c) => c.call === 'crossed' || c.call === 'maybe');
const grounds = Object.fromEntries(['range', 'state', 'ews', 'model'].map((g) => [g, calls.filter((c) => c.grounds[g] === 'yes').length]));
const per = Object.fromEntries(els.map((e) => [e.id, {
  crossed: calls.filter((c) => c.call === 'crossed' && c.elements.includes(e.id)).length,
  maybe: calls.filter((c) => c.call === 'maybe' && c.elements.includes(e.id)).length,
  no: C.calls.filter((c) => c.call === 'no' && c.elements.includes(e.id)).length }]));
const preds = {
  P187: lines.obs * 3 < n, P187l: obsLenient * 3 < n,
  P188: cnt[hi.id].pc - cnt[lo.id].pc >= 2,
  P189: grounds.ews === 0,
};
// against build104.py's own totals
ok(RES.lines.obs === lines.obs && RES.lines.paleo === lines.paleo && RES.lines.model === lines.model && RES.lines.expert === lines.expert, 'lines agree with results104.json');
ok(RES.calls === calls.length && RES.grounds.range === grounds.range && RES.grounds.state === grounds.state && RES.grounds.ews === grounds.ews && RES.grounds.model === grounds.model, 'calls and grounds agree with results104.json');
ok(RES.predictions.P187.held === preds.P187 && RES.predictions.P188.held === preds.P188 && RES.predictions.P189.held === preds.P189, 'verdicts agree with results104.json');
// the codes' integrity
const ids = new Set(els.map((e) => e.id));
ok(C.calls.every((c) => c.elements.every((i) => ids.has(i) || i.endsWith('(no threshold)'))), 'every call names one of the twelve, or a system without a threshold (ruling R1)');
ok(els.every((e) => e.threshold.min <= e.threshold.central && e.threshold.central <= e.threshold.max), 'every central inside its range');
ok(new Set(C.calls.map((c) => c.quote)).size === C.calls.length, 'no call quoted twice (ruling R7)');
// every quotation of the codes was found word for word in its document
const qs = new Set(Q.quotes.map((q) => q.doc + '|' + q.quote));
ok(Q.failed === 0 || (Array.isArray(Q.failed) && Q.failed.length === 0), 'check_quotes104.py reported no failure');
const need = [];
for (const e of els) {
  need.push([e.threshold.doc, e.threshold.quote]);
  if (e.threshold.changed_quote) need.push([e.threshold.changed_doc, e.threshold.changed_quote]);
  for (const p of e.basis.passages) need.push([p.doc, p.quote]);
}
for (const c of C.calls) { need.push([c.doc, c.quote]); if (c.ground_quote) need.push([c.doc, c.ground_quote]); }
const missing = need.filter(([d, q]) => !qs.has(d + '|' + q));
ok(!missing.length, `every quotation checked: ${missing.length} not in quotes104.json ${JSON.stringify(missing.slice(0, 3))}`);

// ---- what the page should show
const P = RES.predictions;
const expect = {
  n, model: lines.model, paleo: lines.paleo, obs: lines.obs, from2022,
  c20: cnt.W_20y.pc, w20: f2(M.W_20y), cR: cnt.W_report.pc, wR: f2(M.W_report), c12: cnt.W_12m.pc, w12: f2(M.W_12m),
  calls: calls.length, gr: grounds.range, gs: grounds.state, gm: grounds.model, ge: grounds.ews,
  vP187: preds.P187 ? 'held' : 'failed', vP188: preds.P188 ? 'held' : 'failed', vP189: preds.P189 ? 'held' : 'failed',
  p187: lines.obs, p187l: obsLenient, p188lo: cnt[lo.id].pc, p188hi: cnt[hi.id].pc, p188d: cnt[hi.id].pc - cnt[lo.id].pc,
  p189: grounds.ews, p189n: calls.length,
  tobs: lines.obs, tpaleo: lines.paleo, tmodel: lines.model, texpert: lines.expert, t2022: `${from2022} from 2022`,
};
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(pathToFileURL(join(here, 'index.html')).href);
  await page.waitForSelector('#fig g.row');
  const read = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-k]')].map((x) => [x.dataset.k, x.textContent.trim()])));
  const K = await read();
  for (const [key, v] of Object.entries(expect)) ok(K[key] === String(v), `${width}px ${key}: page "${K[key]}" vs recount "${v}"`);
  ok(K.nov === `November 2026, one month (ERA5): ${f2(D.november_2026_era5)}°C, counted nowhere`, `${width}px November label`);
  // the figure: thresholds, chips, calls
  const fig = await page.evaluate(() => ({
    thr: Object.fromEntries([...document.querySelectorAll('[data-thr]')].map((x) => [x.dataset.thr, x.textContent])),
    basis: [...document.querySelectorAll('[data-basis]')].map((x) => x.dataset.basis),
    call: Object.fromEntries([...document.querySelectorAll('[data-call]')].map((x) => [x.dataset.call, x.textContent])),
    rows: document.querySelectorAll('#fig g.row').length,
    years: document.querySelectorAll('#fig [data-year]').length,
    callRows: document.querySelectorAll('[data-call-row]').length,
    basisRows: document.querySelectorAll('[data-row]').length,
    scroll: document.documentElement.scrollWidth,
  }));
  ok(fig.rows === n && fig.basisRows === n, `${width}px ${n} rows in figure and table`);
  ok(fig.callRows === C.calls.length, `${width}px ${C.calls.length} passages in the table, found ${fig.callRows}`);
  ok(fig.years === Object.keys(G).length, `${width}px every GISTEMP year drawn`);
  ok(fig.scroll <= width, `${width}px no horizontal page scroll (${fig.scroll})`);
  for (const e of els) {
    const t = e.threshold;
    ok(fig.thr[e.id] === `${f1(t.central)} (${f1(t.min)}–${f1(t.max)})`, `${width}px threshold label ${e.id}: ${fig.thr[e.id]}`);
    for (const k of ['obs', 'paleo', 'model']) ok(fig.basis.includes(`${e.id}:${k}:${e.basis[k] === 'yes' ? 1 : 0}`), `${width}px chip ${e.id} ${k}`);
    const p = per[e.id], parts = [];
    if (p.crossed) parts.push(`${p.crossed} crossed`);
    if (p.maybe) parts.push(`${p.maybe} maybe`);
    if (!parts.length && p.no) parts.push('not yet');
    ok(fig.call[e.id] === (parts.join(' · ') || '—'), `${width}px calls ${e.id}: "${fig.call[e.id]}"`);
  }
  // every measure: the count line and the shaded share
  for (const m of D.measures) {
    await page.click(`#measures button[data-m="${m.id}"]`);
    const k2 = await read();
    const c = cnt[m.id];
    ok(k2.cw === f2(m.value) && k2.cpc === String(c.pc) && k2.cin === String(c.in) && k2.cbl === String(c.bl) && k2.cpa === String(c.pa),
      `${width}px count line at ${m.id}: ${[k2.cw, k2.cpc, k2.cin, k2.cbl, k2.cpa]} vs ${[f2(m.value), c.pc, c.in, c.bl, c.pa]}`);
    ok(k2.selw.endsWith(`${f2(m.value)}°C`), `${width}px selected label ${m.id}`);
    const past = await page.evaluate(() => [...document.querySelectorAll('[data-past]')].map((x) => x.dataset.past).sort());
    const want = els.filter((e) => m.value > e.threshold.min).map((e) => e.id).sort();
    ok(JSON.stringify(past) === JSON.stringify(want), `${width}px shaded rows at ${m.id}: ${past} vs ${want}`);
  }
  // the detail panel names every passage of the element it opens
  await page.click('#measures button[data-m="W_report"]');
  for (const e of els) {
    await page.click(`#fig g.row[data-id="${e.id}"]`);
    const txt = await page.textContent('#detail');
    const qn = (s) => s.replace(/\s+/g, ' ');
    ok(e.basis.passages.every((p) => qn(txt).includes(qn(p.quote))) && C.calls.filter((c) => c.elements.includes(e.id)).every((c) => qn(txt).includes(qn(c.quote))),
      `${width}px detail of ${e.id} carries its passages`);
  }
  ok(!errs.length, `${width}px no script error ${errs}`);
  await page.close();
}
if (shot) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  await page.goto(pathToFileURL(join(here, 'index.html')).href);
  await page.waitForSelector('#fig g.row');
  mkdirSync(join(here, 'process'), { recursive: true });
  await page.screenshot({ path: join(here, 'process', '1.png'), fullPage: true });
  console.log('wrote process/1.png');
  await page.close();
}
await browser.close();
console.log(`verify104: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
