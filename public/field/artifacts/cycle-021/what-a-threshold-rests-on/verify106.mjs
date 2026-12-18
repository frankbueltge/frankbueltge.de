// Study 104, state 4 (the paper, reading 106) -- read every figure of the paper's section from the rendered page at
// 1100 and 390 px and recount it from codes106.json, blind106.json and the earlier states' results, independently of
// build106.py and reading106.py; check that every quotation of the reading was found, that the dated mark on the
// answer of 5 December stands, and that the paper (presentations/cycle-021/paper.md) states the counts the files hold.
// Usage: node verify106.mjs [--shot]   (needs playwright; --shot writes process/4.png, 1100 px wide, from the top of the
// page to the end of the paper's section)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(readFileSync(join(here, f), 'utf8'));
const C = J('codes106.json'), B = J('blind106.json'), R = J('results106.json');
const R1 = J('results104.json'), R3 = J('results105.json');
const paper = readFileSync(join(here, '..', '..', '..', 'presentations', 'cycle-021', 'paper.md'), 'utf8').replace(/\s+/g, ' ');
const shot = process.argv.includes('--shot');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

// ---- the quotations
ok(R.quotes.total === R.checked.length && R.quotes.found === R.quotes.total, `quotations: ${R.quotes.found} of ${R.quotes.total} found`);

// ---- the recount, from the codes alone
const lab = (x) => x.replace(/[,.]/g, '').trim();
const pairs = new Set(C.part_a.filter((a) => a.credited !== 'none').map((a) => lab(a.credited) + '|' + a.period));
const pairs14 = new Set(C.part_a.filter((a) => a.credited !== 'none' && !a.value.startsWith('>')).map((a) => lab(a.credited) + '|' + a.period));
const expect = {
  pass: C.part_a.length,
  uncred: C.part_a.filter((a) => a.credited === 'none').length,
  attr: pairs.size,
  attr14: pairs14.size,
  rpass: B.part_a.length,
  rsame: (() => {
    const r = new Set(B.part_a.map((a) => `${a.page}|${a.period}|${lab(a.credited)}`));
    return C.part_a.filter((a) => r.has(`${a.page}|${a.period}|${lab(a.credited)}`)).length;
  })(),
  wsame: C.part_b.works.filter((w) => {
    const b = B.part_b.works.find((x) => x.ref === w.ref);
    const cc = (z) => z.codes.filter((c) => c !== 'model').sort().join();
    return b && cc(b) === cc(w) && b.model === w.model;
  }).length,
  wn: C.part_b.works.length,
  collrec: C.part_b.works.filter((w) => w.codes.includes('collapse') && !w.model).length,
  modelled: C.part_b.works.filter((w) => w.model).length,
};
const wais = R3.rows.find((r) => r.id === 'WAIS');
expect.w3a = wais.ways.w3a.whole;
expect.w3alow = wais.ways.w3a.low.toFixed(1);
// the twelve verdicts, from the result files of each state
const verdicts = {
  P187: R3.earlier.P187.check.held, P188: R3.earlier.P188.check.held, P189: R3.earlier.P189.check.held,
  P190: R3.earlier.P190.check.held, P191: R3.earlier.P191.check.held, P192: R3.earlier.P192.check.held,
  P193: R3.predictions.P193.held, P194: R3.predictions.P194.held, P195: R3.predictions.P195.held,
  P196: expect.attr14 >= 3, P197: expect.collrec === 0, P198: expect.modelled >= 2,
};
expect.held = Object.values(verdicts).filter(Boolean).length;
expect.npred = 12;
ok(R.predictions.P196.held === verdicts.P196 && R.predictions.P197.held === verdicts.P197 && R.predictions.P198.held === verdicts.P198, 'reading106.py and this recount agree on P196-P198');
ok(R1.predictions.P188.change === 4, 'P188: the count moves from 0 to 4');

// ---- the paper states what the files hold
const said = (s, m) => ok(paper.includes(s), `paper: ${m} ("${s}")`);
said(`${R3.estimates.reconciled} estimates`, 'estimates reconciled');
said(`κ ${R3.agreement.pooled.kappa.toFixed(2)}`, 'pooled kappa');
said(`${R3.agreement.pooled.agree} of ${R3.agreement.pooled.n}`, 'pooled agreement');
said(`${expect.held} of 12 held`, 'predictions held');
said(`narrower for ${R3.bounds.narrower.w3a.length}, wider for ${R3.bounds.w3a.wider}`, 'the third count');
said(`in ${expect.pass} passages`, 'present-warming passages');
said(`credited five ways`, 'attributions (abstract)');
said(`Of 38 passages that call a crossing, ${R3.calls.grounds.range} rest on the warming set against a range and ${R3.calls.grounds.state} on an observed change`, 'grounds of the calls');
said(`none of the ${R3.observed.lines.length} observed lines`, 'observed lines');
ok(expect.attr === 5, `five attributions in all (${expect.attr})`);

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
  const got = await page.evaluate(() => {
    const o = {};
    for (const n of document.querySelectorAll('#state4 [data-k4]')) o[n.getAttribute('data-k4')] = n.textContent.trim();
    return o;
  });
  for (const [key, v] of Object.entries(expect)) ok(got[key] === String(v), `${width}: ${key} reads ${got[key]}, recount ${v}`);
  const rows = await page.evaluate(() => ({
    a: document.querySelectorAll('#pres4 tbody tr').length,
    w: document.querySelectorAll('#wais4 tbody tr').length,
    p: [...document.querySelectorAll('#all4 tbody tr')].map((tr) => [tr.getAttribute('data-p'), tr.querySelector('.verdict').textContent]),
    mark: !!document.querySelector('#meas2 [data-k4="meas2corr"]'),
    noentry: [...document.querySelectorAll('#pres4 tbody tr')].filter((tr) => tr.textContent.includes('no entry')).length,
    order: document.getElementById('state4').getBoundingClientRect().top < document.getElementById('plain3').getBoundingClientRect().top,
  }));
  ok(rows.a === C.part_a.length, `${width}: ${rows.a} passages in the table`);
  ok(rows.w === C.part_b.works.length, `${width}: ${rows.w} works in the table`);
  ok(rows.p.length === 12, `${width}: twelve predictions`);
  for (const [id, v] of rows.p) ok(v === (verdicts[id] ? 'held' : 'failed'), `${width}: ${id} reads ${v}`);
  ok(rows.mark, `${width}: the answer of 5 December carries its dated mark`);
  ok(rows.noentry === C.part_a.filter((a) => !a.list_entry).length, `${width}: passages without a list entry (${rows.noentry})`);
  ok(rows.order, `${width}: the paper's section stands above the check's`);
  if (shot && width === 1100) {
    const end = await page.evaluate(() => document.getElementById('plain3').getBoundingClientRect().top + window.scrollY);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(here, 'process', '4.png'), fullPage: true, clip: { x: 0, y: 0, width: 1100, height: Math.ceil(end) } });
  }
  await ctx.close();
}
await browser.close();
console.log(`verify106: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
