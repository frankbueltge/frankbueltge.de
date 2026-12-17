// Study 104, state 3 (check 105) -- read every figure of the check from the rendered page at two widths and recount it
// from the reconciled codes (codes105.json, with codes104s2.json for the 2022 ranges and results104.json for the
// warming read), independently of build105.py; tap through the three figures, the counts and the filters at 390 px;
// check that every passage the readers recorded was found and that each correction mark of states 1 and 2 stands.
// Usage: node verify105.mjs [--shot]   (needs playwright; --shot writes process/3.png, 1100 px wide, from the top of the
// page to the end of the check's section)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'));
const C = J('codes105.json'), S2 = J('codes104s2.json'), R1 = J('results104.json'), AG = J('agree105.json'), Q = J('quotes105.json');
const shot = process.argv.includes('--shot');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

// ---- the passages
ok(Q.summary.checked === 316 && Q.summary.found === 316 && Q.summary.missing === 0, `passages: ${Q.summary.found} of ${Q.summary.checked} found`);

// ---- the recount, from the codes alone
const ORDER = ['REEF', 'PFAT', 'GrIS', 'WAIS', 'SPG', 'GLCR', 'WAM', 'EASB', 'AMAZ', 'BORF', 'AMOC', 'EAIS'];
const am22 = Object.fromEntries(S2.elements.map((e) => [e.id, e.am22]));
const changes = Object.fromEntries(S2.elements.map((e) => [e.id, e.in_force_changes || []]));
const T = 0.1 + 1e-9;
function cls(vals, a) {
  const v = [...new Set(vals)].sort((p, q) => p - q);
  if (v.length < 2) return 'too few';
  const lo = Math.abs(a.min - v[0]) <= T ? 'coincide' : a.min < v[0] ? 'wider' : 'narrower';
  const hi = Math.abs(a.max - v[v.length - 1]) <= T ? 'coincide' : a.max > v[v.length - 1] ? 'wider' : 'narrower';
  const s = new Set([lo, hi]);
  if (s.size === 1 && s.has('coincide')) return 'coincide';
  if (s.has('wider') && s.has('narrower')) return 'mixed';
  return s.has('wider') ? 'wider' : 'narrower';
}
function kept(lines, way, echo) {
  const out = [];
  for (const l of lines) {
    if (l.not_threshold || !l.values.length) continue;
    let vals = l.values, keep = true;
    if (way >= 2) {
      if (l.kinds.includes('assessment')) keep = false;
      else if (l.echo === 'yes') { if (echo === 'a' && l.source_values.length) vals = l.source_values; else keep = false; }
    }
    if (keep && way === 3 && l.sense !== 'defined') keep = false;
    if (keep) out.push(...vals);
  }
  return out;
}
const rec = {}, wayCounts = {};
let est = 0, clauses = 0, obsEst = 0;
const ties = {}, sets = {};
const obsLines = [];
const hz = { commitment: 0, dated: 0, none: 0 };
for (const k of ['obs', 'paleo', 'model', 'assessment', 'unstated']) { ties[k] = new Set(); sets[k] = new Set(); }
for (const e of C.part_c.elements) {
  const id = e.id, lines = e.lines;
  const valued = lines.filter((l) => !l.not_threshold && l.values.length);
  const seen = new Map();
  for (const l of valued) for (const [r, key] of l.count_keys) { const kk = r + '|' + key; if (!seen.has(kk)) seen.set(kk, l); }
  est += seen.size; clauses += valued.length;
  for (const l of seen.values()) if (l.kinds.includes('obs')) obsEst++;
  for (const l of valued) hz[l.horizon || 'none']++;
  const rep = new Set(changes[id].map((c) => c.bound));
  for (const l of lines) {
    if (l.not_threshold) continue;
    const nums = new Set();
    for (const t of l.ties) { if (t === 'range') ['central', 'min', 'max'].forEach((n) => nums.add(n)); else if (['central', 'min', 'max'].includes(t)) nums.add(t); }
    for (const n of rep) nums.delete(n);
    if (nums.size) { for (const k of l.kinds) { ties[k].add(id); if (l.sets === 'sets') sets[k].add(id); } }
  }
  for (const c of changes[id]) if (ties[c.kind]) { ties[c.kind].add(id); sets[c.kind].add(id); }
  for (const l of lines) if (l.kinds.includes('obs')) obsLines.push({ id, observes: l.observes, ties: l.ties, sets: l.sets, nt: l.not_threshold });
  const cen = changes[id].find((c) => c.bound === 'central' && c.kind === 'obs');
  if (cen) obsLines.push({ id, observes: 'sign', ties: ['central'], sets: 'sets', nt: false });
  rec[id] = {};
  for (const [key, way, echo] of [['w1', 1, 'a'], ['w2a', 2, 'a'], ['w2b', 2, 'b'], ['w3a', 3, 'a'], ['w3b', 3, 'b']]) {
    const vals = kept(lines, way, echo);
    rec[id][key] = { cls: cls(vals, am22[id]), n: new Set(vals).size };
  }
}
for (const key of ['w1', 'w2a', 'w2b', 'w3a', 'w3b']) {
  wayCounts[key] = {};
  for (const id of ORDER) wayCounts[key][rec[id][key].cls] = (wayCounts[key][rec[id][key].cls] || 0) + 1;
}
const narrow = (key) => ORDER.filter((i) => rec[i][key].cls === 'narrower');
const wider3 = ORDER.filter((i) => rec[i].w3a.cls === 'wider'), few3 = ORDER.filter((i) => rec[i].w3a.cls === 'too few');
const tieObs = new Set(obsLines.filter((o) => !o.nt && o.ties.some((t) => ['central', 'min', 'max', 'range'].includes(t))).map((o) => o.id));
const setObs = new Set(obsLines.filter((o) => !o.nt && o.sets === 'sets' && o.ties.some((t) => ['central', 'min', 'max', 'range'].includes(t))).map((o) => o.id));
const obsBy = (w) => obsLines.filter((o) => o.observes === w).length;
// calls
const calls = C.part_b.calls, crossing = calls.filter((c) => c.call === 'crossed' || c.call === 'maybe');
const G = (g) => crossing.filter((c) => c.grounds[g] === 'yes').length;
const withEws = crossing.filter((c) => c.grounds.ews === 'yes').map((c) => c.id);
const added = calls.filter((c) => c.added_in).length;
const changed = calls.filter((c) => !c.added_in && (c.check || []).some((q) => JSON.stringify(q.first) !== JSON.stringify(q.final))).length;
// twelve rows
const A = Object.fromEntries(C.part_a.elements.map((e) => [e.id, e]));
const mainB = (k) => ORDER.filter((i) => A[i].basis[k] === 'yes').length;
// boundary
const W = R1.measures.find((m) => m.measure === 'W_report');
const onFloor = ORDER.filter((i) => Math.abs(A[i].threshold.min - W.value) < 1e-9);
const p195a = narrow('w3a').length, p195b = narrow('w3b').length;
const coinc = ORDER.filter((i) => rec[i].w1.cls === 'coincide').length;

const expect = {
  agr: AG.pooled.agree, cells: AG.pooled.n, kap: AG.pooled.kappa.toFixed(2), w1n: narrow('w1').length, w3n: p195a,
  w3w: wider3.length, w3f: few3.length, obsS: setObs.size, calls: crossing.length, est, estc: clauses, qn: Q.summary.checked,
  aN: AG.part_a.numbers.agree, aB: AG.part_a.basis.agree, aBk: AG.part_a.basis.kappa.toFixed(2), bF: AG.part_b.matched.length,
  bC: AG.part_b.call.agree, bCk: AG.part_b.call.kappa.toFixed(2), bG: AG.part_b.grounds.agree, bGk: AG.part_b.grounds.kappa.toFixed(2),
  bX: AG.part_b.reader_unmatched.length, cK: AG.part_c.kind.agree, cKk: AG.part_c.kind.kappa.toFixed(2), cB: AG.part_c.bounds_same,
  cE: AG.part_c.estimates_readers, pA: AG.pooled.agree, pK: AG.pooled.kappa.toFixed(2), sA: AG.part_c.sense_vs_atelier.agree,
  sAk: AG.part_c.sense_vs_atelier.kappa.toFixed(2), hA: AG.part_c.commitment_vs_atelier.agree, hAk: AG.part_c.commitment_vs_atelier.kappa.toFixed(2),
  pfmax: String(A.PFAT.threshold.max), paleoM: mainB('paleo'), callsC: crossing.length,
  crossed: crossing.filter((c) => c.call === 'crossed').length, maybe: crossing.filter((c) => c.call === 'maybe').length,
  noC: calls.filter((c) => c.call === 'no').length, added, gr: G('range'), gs: G('state'), gm: G('model'), ge: G('ews'), est2: est,
  w2n: narrow('w2a').length, obsT: tieObs.size,
  vP193: AG.pooled.kappa >= 0.6 ? 'held' : 'failed', p193: AG.pooled.kappa.toFixed(2),
  vP194: AG.part_c.estimates_readers >= 104 && AG.part_c.estimates_readers <= 128 && AG.part_c.bounds_same >= 10 ? 'held' : 'failed',
  p194: AG.part_c.estimates_readers, p194b: AG.part_c.bounds_same, p194r: est,
  vP195: p195a >= 7 && p195b >= 7 ? 'held' : 'failed', p195: p195a, p195b,
  eP187: tieObs.size < 4 ? 'held' : 'failed', e187: tieObs.size, e187s: setObs.size, eP188: 'held',
  eP189: withEws.length ? 'failed' : 'held', e189: withEws.length, eP190: coinc >= 9 ? 'held' : 'failed', e190: coinc,
  eP191: ORDER.length && null, e192: obsEst, eP192: obsEst / est < 0.1 ? 'held' : 'failed',
  mObs: mainB('obs'), mPal: mainB('paleo'), mMod: mainB('model'),
  oN: obsLines.length, oSign: obsBy('sign'), oNo: obsBy('no'), oCh: obsBy('change'), oTie: tieObs.size, oSet: setObs.size,
  cP: calls.length, cX: crossing.length, hzN: hz.commitment + hz.dated + hz.none, hzC: hz.commitment, hzD: hz.dated, hzX: hz.none,
  bIn: W.inside_range.length, bOut: W.inside_range.filter((i) => !onFloor.includes(i)).length,
};
// P191 by publications and by clauses, recounted
const estBy = {}, clBy = {};
for (const e of C.part_c.elements) {
  const v = e.lines.filter((l) => !l.not_threshold && l.values.length);
  clBy[e.id] = v.length;
  estBy[e.id] = new Set(v.flatMap((l) => l.count_keys.map(([r, k]) => r + '|' + k))).size;
}
expect.e191 = ORDER.filter((i) => estBy[i] <= 5).length;
expect.e191c = ORDER.filter((i) => clBy[i] <= 5).length;
expect.eP191 = expect.e191 >= 4 ? 'held' : 'failed';
for (const k of ['obs', 'paleo', 'model', 'assessment']) { expect['t_' + k] = ties[k].size; expect['s_' + k] = sets[k].size; }
ok(onFloor.join() === 'BORF,AMOC' || onFloor.join() === 'AMOC,BORF' || onFloor.length === 2, `two floors at the report's warming: ${onFloor}`);

const url = pathToFileURL(join(here, 'index.html')).href;
const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 600, isMobile: width < 600 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(url);
  ok(errs.length === 0, `${width}: no script error (${errs.join('; ')})`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}: no sideways overflow (scrollWidth ${sw})`);
  const read = async () => page.evaluate(() => {
    const o = {};
    for (const n of document.querySelectorAll('[data-k3]')) {
      const key = n.getAttribute('data-k3');
      (o[key] = o[key] || []).push(n.textContent.trim());
    }
    return o;
  });
  let got = await read();
  for (const [key, v] of Object.entries(expect)) {
    const shown = got[key];
    ok(shown && shown.every((s) => s === String(v)), `${width}: ${key} shows ${shown} , recount ${v}`);
  }
  // correction marks beside states 1 and 2
  const mk = { mk_paleo: String(mainB('paleo')), mk_calls: String(crossing.length), mk_gr: String(G('range')), mk_gs: String(G('state')),
    mk_gm: String(G('model')), mk_ge: String(G('ews')), mk_est: String(est), mk_narrow: String(p195a), mk_tpaleo: String(mainB('paleo')),
    mk_wais: 'no', mk_p189: withEws[0], mk_ofloor: 'sets 1', mk_callsT: String(added) };
  for (const [key, needle] of Object.entries(mk)) ok(got[key] && got[key][0].includes(needle), `${width}: mark ${key} (${got[key]}) holds ${needle}`);
  // the three counts and the switch, tapped or clicked
  const press = async (sel) => (width < 600 ? page.tap(sel) : page.click(sel));
  for (const [way, keys] of [['w1', ['w1']], ['w2', ['w2a', 'w2b']], ['w3', ['w3a', 'w3b']]]) {
    await press(`#ways3 button[data-way="${way}"]`);
    for (const key of keys) {
      if (key !== 'w1') await press(`#echo3 button[data-echo="${key.slice(-1)}"]`);
      const t = wayCounts[key];
      got = await read();
      const want = { fNar: t.narrower || 0, fCo: t.coincide || 0, fWi: t.wider || 0, fMi: t.mixed || 0, fFew: t['too few'] || 0 };
      for (const [kk, v] of Object.entries(want)) ok(got[kk] && got[kk][0] === String(v), `${width} ${key}: ${kk} ${got[kk]} vs ${v}`);
      const rows = await page.evaluate(() => [...document.querySelectorAll('#fig3 [data-cls]')].map((n) => [n.getAttribute('data-cls'), n.textContent]));
      const CL = { narrower: 'narrower', wider: 'wider', coincide: 'coincides', mixed: 'mixed', 'too few': 'too few to bound' };
      ok(rows.length === 12 && rows.every(([id, txt]) => txt === CL[rec[id][key].cls]), `${width} ${key}: each row's class`);
      const dots = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#fig3 .row')].map((g) => [g.dataset.row3, g.querySelectorAll('circle[data-kept="1"]').length])));
      ok(ORDER.every((i) => dots[i] === rec[i][key].n), `${width} ${key}: one kept dot per kept value`);
    }
  }
  // a row of the new figure, selected by touch or click
  await page.evaluate(() => document.querySelector('#fig3 .row[data-row3="WAIS"]').scrollIntoView({ block: 'center' }));
  if (width < 600) {
    const bb = await page.locator('#fig3 .row[data-row3="WAIS"] text.lab').boundingBox();
    await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
  } else await page.click('#fig3 .row[data-row3="WAIS"] text.lab');
  const det = await page.evaluate(() => ({ h: document.querySelector('#detail3 h3')?.textContent, n: document.querySelectorAll('#detail3 li').length, c: document.querySelector('#detail3 [data-k3="dcls"]')?.textContent }));
  const nW = C.part_c.elements.find((e) => e.id === 'WAIS').lines.length;
  ok(det.h && /West Antarctic/.test(det.h) && det.n === nW, `${width}: the detail lists every West Antarctic line (${det.n} of ${nW})`);
  // the earlier figures still answer to touch at this width
  if (width < 600) {
    const tapRow = async (sel, detailSel, re) => {
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
      const b = await page.locator(sel).first().boundingBox();
      await page.touchscreen.tap(b.x + Math.min(40, b.width / 2), b.y + b.height / 2);
      const t = await page.evaluate((d) => document.querySelector(d)?.textContent || '', detailSel);
      ok(re.test(t), `390: tap on ${sel} fills ${detailSel}`);
    };
    await tapRow('#fig .row', '#detail', /./);
    await tapRow('#fig2 .row', '#detail2', /supplement cites/);
    const filt = await page.$$('#filters button');
    if (filt.length > 1) {
      await filt[1].tap();
      const pressed = await page.evaluate(() => [...document.querySelectorAll('#filters button')].filter((b) => b.getAttribute('aria-pressed') === 'true').length);
      ok(pressed === 1, '390: the kind filter of state 2 answers to a tap');
    }
  }
  if (shot && width === 1100) {
    await page.click('#ways3 button[data-way="w3"]');
    await page.click('#echo3 button[data-echo="a"]');
    await page.click('#fig3 .row[data-row3="WAIS"] text.lab');
    const end = await page.evaluate(() => document.getElementById('plain2').getBoundingClientRect().top + window.scrollY);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(here, 'process', '3.png'), fullPage: true, clip: { x: 0, y: 0, width: 1100, height: Math.ceil(end) } });
  }
  await ctx.close();
}
await browser.close();
console.log(`verify105: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
