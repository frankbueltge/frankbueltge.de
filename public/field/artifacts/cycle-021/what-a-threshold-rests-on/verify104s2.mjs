// Study 104, state 2 -- read every figure of state 2 from the rendered page at two widths and recount it from the codes
// (codes104s2.json, codes104.json, results104.json of state 1), independently of build104s2.py's totals; check that
// every quotation was found (quotes104s2.json) and that each row of the figure draws one mark per value it codes.
// Usage: node verify104s2.mjs [--shot]   (needs playwright; --shot writes process/2.png, 1100 px wide, full page)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'));
const C2 = J('codes104s2.json'), C1 = J('codes104.json'), R1 = J('results104.json'), Q = J('quotes104s2.json');
const shot = process.argv.includes('--shot');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

// ---- quotations
ok(Q.failed === 0 && Q.checked >= 150, `quotations: ${Q.checked} checked, ${Q.failed} failed`);
ok(Q.quotes.every((q) => q.pages.length > 0), 'every quotation has a page');

// ---- the recount, from the codes alone
const force = Object.fromEntries(C1.elements.map((e) => [e.id, e.threshold]));
const T = 0.1 + 1e-9;
const side = (printed, listed, lower) => (Math.abs(printed - listed) <= T ? 'coincide' : (lower ? printed < listed : printed > listed) ? 'wider' : 'narrower');
const rec = {};
let tot = 0, totClauses = 0, obsWords = 0, obsEither = 0, model = 0;
for (const e of C2.elements) {
  const seen = new Map();
  let clauses = 0, vals = [], marks = 0;
  for (const l of e.lines) {
    if (l.not_threshold || !l.values) continue;
    clauses++; vals = vals.concat(l.values); marks += l.values.length;
    for (const r of l.refs) {
      const key = r + '|' + (l.variant || '');
      if (!seen.has(key)) seen.set(key, l);
    }
  }
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const s1 = side(e.am22.min, lo, true), s2 = side(e.am22.max, hi, false);
  const whole = s1 === 'coincide' && s2 === 'coincide' ? 'coincide' : [s1, s2].includes('wider') && [s1, s2].includes('narrower') ? 'mixed' : [s1, s2].includes('wider') ? 'wider' : 'narrower';
  const replaced = new Set((e.in_force_changes || []).flatMap((c) => c.bound.split('+')));
  const obsPlaces = ['central', 'min', 'max'].filter((p) => {
    if (replaced.has(p)) return (e.in_force_changes || []).some((c) => c.bound.split('+').includes(p) && c.kind === 'obs');
    return e.lines.some((l) => !l.not_threshold && l.kind.split('+').includes('obs') && (l.places.split('+').includes(p) || l.places === 'range'));
  });
  for (const l of seen.values()) {
    tot++;
    if (l.kind === 'obs') obsWords++;
    if (l.kind.split('+').includes('obs') || l.title_kind === 'obs') obsEither++;
    if (l.kind === 'model') model++;
  }
  totClauses += clauses;
  rec[e.id] = { est: seen.size, clauses, lo, hi, whole, obsPlaces, marks };
}
const ids = Object.keys(rec);
const cls = (w) => ids.filter((i) => rec[i].whole === w);
const obsIn = ids.filter((i) => rec[i].obsPlaces.length), obsC = ids.filter((i) => rec[i].obsPlaces.includes('central'));
const floorOnly = ids.filter((i) => rec[i].obsPlaces.length === 1 && rec[i].obsPlaces[0] === 'min');
const inside = R1.measures.find((m) => m.measure === 'W_report').inside_range;
const floorIn = inside.filter((i) => rec[i].obsPlaces.includes('min'));
const few = ids.filter((i) => rec[i].est <= 5), fewC = ids.filter((i) => rec[i].clauses <= 5);
const s1obs = C1.elements.filter((e) => e.basis.obs === 'yes').length;
ok(ids.length === 12, 'twelve elements');
ok(C2.elements.every((e) => force[e.id]), 'every element of state 2 is one of state 1');

// ---- the page
const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(pathToFileURL(join(here, 'index.html')).href);
  ok(errs.length === 0, `${width}px: no script error (${errs.join('; ')})`);
  const K = async (key) => (await page.$eval(`[data-k2="${key}"]`, (n) => n.textContent)).trim();
  const num = async (key) => Number(await K(key));
  // plain words
  ok(await num('n') === 12, `${width}: n`);
  ok(await num('est') === tot, `${width}: estimates ${await K('est')} vs ${tot}`);
  ok(await num('estc') === totClauses, `${width}: clauses`);
  ok(await num('kobs') === obsWords, `${width}: observed estimates`);
  ok(await num('kmodel') === model, `${width}: model-only estimates`);
  ok(await num('oin') === obsIn.length, `${width}: thresholds an observation helps place ${await K('oin')} vs ${obsIn.length}`);
  ok(await num('ofloor') === floorOnly.length, `${width}: floor only`);
  ok(await num('inR') === inside.length, `${width}: inside at 1.4`);
  ok(await num('inRo') === floorIn.length, `${width}: floors by observation reached at 1.4`);
  ok(await num('narrow') === cls('narrower').length, `${width}: narrower`);
  ok(await num('coinc') === cls('coincide').length, `${width}: coincide`);
  ok(await num('wide') === cls('wider').length, `${width}: wider`);
  ok(await num('s1obs') === s1obs, `${width}: state 1's count`);
  ok(obsC.length === 1 && obsC[0] === 'REEF', 'only the reefs have a central estimate set by an observation');
  // the count line under each filter
  ok(await num('c2all') === tot, `${width}: count line total`);
  ok(await num('c2o') === obsIn.length, `${width}: count line observation`);
  for (const [f, test] of [['model', (k) => k.split('+').includes('model')], ['obs', (k) => k.split('+').includes('obs')], ['paleo', (k) => k.split('+').includes('paleo')]]) {
    await page.click(`#filters button[data-f="${f}"]`);
    let n = 0;
    for (const e of C2.elements) {
      const seen = new Set();
      for (const l of e.lines) {
        if (l.not_threshold || !l.values) continue;
        for (const r of l.refs) { const key = r + '|' + (l.variant || ''); if (!seen.has(key)) { seen.add(key); if (test(l.kind)) n++; } }
      }
    }
    ok(await num('c2f') === n, `${width}: filter ${f} shows ${await K('c2f')} vs ${n}`);
    const lit = await page.$$eval('#fig2 .est:not(.off)', (ns) => ns.map((x) => x.getAttribute('data-kind')));
    ok(lit.every((k) => test(k)), `${width}: filter ${f} lights only its kind`);
  }
  await page.click('#filters button[data-f="all"]');
  // the figure: one mark per coded value, and each row's words
  for (const id of ids) {
    const m = await page.$$eval(`#fig2 [data-id2="${id}"] .est`, (ns) => ns.length);
    ok(m === rec[id].marks, `${width}: ${id} marks ${m} vs ${rec[id].marks}`);
    const rel = await page.$eval(`#fig2 [data-rel="${id}"]`, (n) => n.textContent);
    const word = { coincide: 'coincides', narrower: 'narrower', wider: 'wider', mixed: 'mixed' }[rec[id].whole];
    ok(rel === `${rec[id].lo}–${rec[id].hi} · ${word}`, `${width}: ${id} relation '${rel}'`);
    const om = await page.$$eval(`#fig2 [data-obs^="${id}:"]`, (ns) => ns.map((n) => n.getAttribute('data-obs').split(':')[1]).sort());
    ok(JSON.stringify(om) === JSON.stringify(rec[id].obsPlaces.slice().sort()), `${width}: ${id} observation marks ${om}`);
    const row = await page.$$eval(`#places tr[data-prow="${id}"] td`, (ns) => ns.map((n) => n.textContent));
    ok(row[1] === `${rec[id].est} (${rec[id].clauses})`, `${width}: ${id} table estimates '${row[1]}'`);
    ok(row[2] === `${rec[id].lo}–${rec[id].hi}`, `${width}: ${id} table span`);
    ok(row[4] === rec[id].whole, `${width}: ${id} table relation`);
  }
  ok((await K('ttot')) === `${tot} (${totClauses})`, `${width}: table total`);
  // predictions
  const v = async (id) => (await page.$eval(`[data-k2="v${id}"]`, (n) => n.textContent)).trim();
  ok(await num('p190') === cls('coincide').length && (await v('P190')) === (cls('coincide').length >= 9 ? 'held' : 'failed'), `${width}: P190`);
  ok(await num('p191') === few.length && (await v('P191')) === (few.length >= 4 ? 'held' : 'failed'), `${width}: P191`);
  ok(await num('p191c') === fewC.length, `${width}: P191 by clauses`);
  ok(await num('p192') === obsWords && await num('p192b') === obsEither && await num('p192n') === tot, `${width}: P192 counts`);
  ok((await v('P192')) === (obsEither / tot < 0.1 ? 'held' : 'failed'), `${width}: P192 verdict`);
  ok(await num('p187r') === obsIn.length && obsIn.length >= 4, `${width}: P187 re-coded`);
  // a row's detail lists every line
  await page.click(`#fig2 [data-id2="GrIS"]`);
  const li = await page.$$eval('#detail2 ul.lines li', (ns) => ns.length);
  ok(li === C2.elements.find((e) => e.id === 'GrIS').lines.length, `${width}: detail lists every line of Greenland (${li})`);
  // the answers are on the page
  ok((await page.$eval('#atelier2', (n) => n.textContent)).includes('Neither as such'), `${width}: answer to the Atelier shown`);
  ok((await page.$eval('#meas2', (n) => n.textContent)).includes('WMO (2026a'), `${width}: answer to the Studio shown`);
  // state 1 still on the page, under its dated heading
  ok((await page.$eval('#plain', (n) => n.textContent)).includes('State 1, 4 December, as first published'), `${width}: state 1 kept under its heading`);
  await page.close();
}
if (shot) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  await page.goto(pathToFileURL(join(here, 'index.html')).href);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(here, 'process', '2.png'), fullPage: true });
  await page.close();
}
await browser.close();
console.log(`verify104s2: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
