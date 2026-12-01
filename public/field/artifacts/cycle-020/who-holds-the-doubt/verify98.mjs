// Study 98 -- read every figure from the rendered page at two widths and recount it from codes98.json and
// quotes98.json, independently of build98.py; also compare the recount with results98.json.
// Usage: node verify98.mjs [--shot]   (needs playwright; reads index.html from this folder)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = f => JSON.parse(readFileSync(join(here, f), 'utf8'));
const C = J('codes98.json'), Q = J('quotes98.json'), RES = J('results98.json');
const all = C.rows, dut = all.filter(r => r.kind === 'domain'), ai = all.filter(r => r.kind === 'ai');
const V = (r, k) => r.codes[k].v, Dz = (r, k) => !!r.codes[k].doubt;
const n = (rs, k, v) => rs.filter(r => V(r, k) === v).length;
const flipYes = (r, k, yes = 'yes') => Dz(r, k) ? V(r, k) !== yes : V(r, k) === yes;
const doms = rs => [...new Set(rs.map(r => r.domain))];
const holder = r => V(r, 'say_before') === 'yes' ? 'reporter or authority'
  : V(r, 'doubt_rule') === 'yes' && r.codes.doubt_rule.doubt_on === 'reportability' ? 'reporter, told to report'
  : V(r, 'doubt_rule') === 'yes' ? 'reporter, told to report on cause' : 'reporter alone';
const out = h => h ? 'held' : 'failed';
const p170 = dut.filter(r => V(r, 'say_before') === 'yes'), p170f = dut.filter(r => flipYes(r, 'say_before'));
const p171 = dut.filter(r => V(r, 'doubt_rule') === 'yes'), p171f = dut.filter(r => flipYes(r, 'doubt_rule'));
const p171r = p171.filter(r => r.codes.doubt_rule.doubt_on === 'reportability');
const p172 = dut.filter(r => V(r, 'public') === 'single'), p172f = dut.filter(r => flipYes(r, 'public', 'single'));
const starts = s => dut.filter(r => r.codes.clock.start === s).length;
const held = [p170.length === 0, doms(p171).length >= 3, p172.length >= 4].filter(Boolean).length;

const E = {
  'duties': dut.length,
  'trigger.fixed': n(dut, 'trigger', 'fixed'), 'trigger.open': n(dut, 'trigger', 'open'),
  'residual.yes': n(dut, 'residual', 'yes'), 'list.regulator': n(dut, 'list_set_by', 'regulator'),
  'say_before.yes': p170.length, 'consult.n': dut.filter(r => r.codes.say_before.consult).length,
  'doubt_rule.yes': p171.length, 'doubt_rule.reportability': p171r.length,
  'doubt_rule.cause': p171.filter(r => r.codes.doubt_rule.doubt_on === 'cause').length,
  'clock.occ_or_aw': starts('occurrence') + starts('discovery or awareness'), 'clock.determination': starts('determination'),
  'sanction.named': n(dut, 'sanction', 'named'), 'sanction.delegated': n(dut, 'sanction', 'delegated'), 'sanction.none': n(dut, 'sanction', 'none found'),
  'public.single': p172.length, 'public.aggregate': n(dut, 'public', 'aggregate'), 'public.none': n(dut, 'public', 'none'),
  'asked.yes': n(dut, 'asked_visible', 'yes'),
  'ai.trigger.fixed': n(ai, 'trigger', 'fixed'), 'ai.residual.yes': n(ai, 'residual', 'yes'),
  'ai.say_before.yes': n(ai, 'say_before', 'yes'), 'ai.doubt_rule.yes': n(ai, 'doubt_rule', 'yes'),
  'ai.public.single': n(ai, 'public', 'single'), 'ai.asked.yes': n(ai, 'asked_visible', 'yes'),
  'P170.out': out(p170.length === 0), 'P170.n': p170.length, 'P170.flipped_n': p170f.length, 'P170.flipped_out': out(p170f.length === 0),
  'P171.out': out(doms(p171).length >= 3), 'P171.n': doms(p171).length, 'P171.flipped_n': doms(p171f).length,
  'P171.flipped_out': out(doms(p171f).length >= 3), 'P171.on_reportability_n': doms(p171r).length,
  'P172.out': out(p172.length >= 4), 'P172.n': p172.length, 'P172.flipped_n': p172f.length, 'P172.flipped_out': out(p172f.length >= 4),
  'predictions_held': held,
  'quotes.found': Q.items.filter(i => i.found).length, 'quotes.n': Q.items.length,
  'quotes.not_byte': Q.items.filter(i => !i.byte_checkable).length, 'quotes.record': Q.items.filter(i => i.how === 'record').length,
  'doubts': all.reduce((s, r) => s + C.vars.filter(k => Dz(r, k)).length, 0),
};
const fromRes = {
  'duties': RES.duties, 'say_before.yes': RES.counts.say_before.yes || 0, 'doubt_rule.yes': RES.counts.doubt_rule.yes || 0,
  'public.single': RES.counts.public.single || 0, 'asked.yes': RES.asked_visible.filter(i => dut.some(r => r.id === i)).length,
  'P170.n': RES.predictions.P170.n, 'P170.flipped_n': RES.predictions.P170.flipped_n, 'P171.n': RES.predictions.P171.n,
  'P171.flipped_n': RES.predictions.P171.flipped_n, 'P171.on_reportability_n': RES.predictions.P171.on_reportability_n,
  'P172.n': RES.predictions.P172.n, 'P172.flipped_n': RES.predictions.P172.flipped_n, 'predictions_held': RES.predictions_held,
  'doubts': RES.doubts, 'quotes.found': RES.quotes.found, 'quotes.n': RES.quotes.quotes,
  'clock.occ_or_aw': RES.clock_from_occurrence_or_awareness,
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
for (const k in fromRes) ok(String(fromRes[k]) === String(E[k]), `results98.json ${k}: ${fromRes[k]} vs recount ${E[k]}`);
ok(Q.items.every(i => i.found && i.words <= 40), 'every quote found and at most 40 words');

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + join(here, 'index.html'));
  await page.waitForTimeout(300);
  // the keys of state 2 (study 99), state 3 (check 100) and state 4 (reading 101) are checked by verify99.mjs,
  // verify100.mjs and verify101.mjs
  const seen = (await page.$$eval('[data-k]', els => els.map(e => [e.dataset.k, e.textContent.trim()])))
    .filter(([k]) => !/^(s[234]\.|P17[3-9]\.|P18[01]\.)/.test(k));
  const keys = new Set();
  for (const [k, v] of seen) { keys.add(k); ok(k in E, `${width}px: unknown key ${k}`); if (k in E) ok(String(E[k]) === v, `${width}px: ${k} shows ${v}, recount ${E[k]}`); }
  for (const k in E) ok(keys.has(k), `${width}px: key ${k} not on the page`);
  // the figure: one row per duty, drawn as coded
  const drawn = await page.$$eval('#grid g.row', gs => gs.map(g => ({ ...g.dataset })));
  ok(drawn.length === all.length, `${width}px: ${drawn.length} rows drawn`);
  for (const g of drawn) {
    const r = all.find(x => x.id === g.id), c = r && r.codes;
    ok(r && g.trigger === c.trigger.v && g.holder === holder(r) && g.hours === String(c.clock.hours ?? 'none') && g.start === c.clock.start
      && g.sanction === c.sanction.v && g.public === c.public.v && g.asked === c.asked_visible.v
      && g.consult === (c.say_before.consult ? 'yes' : 'no'), `${width}px: row ${g.id} drawn as coded`);
  }
  const marks = await page.$$eval('#grid text.q', t => t.length);
  ok(marks > 0, `${width}px: doubt marks drawn (${marks})`);
  // a row opens its passages, and the French passage carries its translation
  await page.click('#grid g.row[data-id="NUC-US"]');
  let det = await page.textContent('#detail');
  ok(det.includes('A retracted ENS report is retained in the ENS database, along with the retraction.'), `${width}px: NUC-US detail shows its passage`);
  await page.click('#grid g.row[data-id="NUC-FR"]');
  det = await page.textContent('#detail');
  ok(det.includes("This practice's translation") && det.includes('jugé significatif'), `${width}px: NUC-FR detail shows passage and translation`);
  const srows = await page.$$eval('#sources tbody tr', t => t.length);
  ok(srows === J('sources98.json').sources.length, `${width}px: ${srows} sources listed`);
  ok(!errs.length, `${width}px: page errors ${errs.join(' | ')}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}px: page scrolls sideways (${sw})`);
  if (process.argv.includes('--shot') && width === 1100) {
    await page.screenshot({ path: join(here, 'process', '1.png'), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`verify98: ${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
