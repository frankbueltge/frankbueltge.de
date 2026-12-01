// Reading 101 -- read every figure of state 4 from the rendered page at two widths and recount it, independently of
// build101.py: the agreement from codes101.json and blind101.json under the rules of CODEBOOK101.md, the reconciled codes
// from recon101.json, the days from reading101.json, the model from the rule's 60 days. Also compares the recount with
// results101.json. With the readers' texts (texts101.json, not committed) it also finds every quote again and the update
// under which each result stands.
// Usage: node verify101.mjs [<dir holding texts101.json>] [--shot]   (needs playwright; reads index.html from this
// folder; --shot writes process/4.png, 1100 px wide, full page)
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = f => JSON.parse(readFileSync(join(here, f), 'utf8'));
const RES = J('results101.json'), C = J('codes101.json').events, B = J('blind101.json').events, REC = J('recon101.json').rulings;
const ROWS = Object.fromEntries(J('reading101.json').rows.map(r => [String(r.n), r]));
const textsDir = process.argv.slice(2).find(a => !a.startsWith('--'));
const T = textsDir && existsSync(join(textsDir, 'texts101.json')) ? JSON.parse(readFileSync(join(textsDir, 'texts101.json'), 'utf8')) : null;
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmt = s => { const [, m, d] = s.split('-').map(Number); return d + ' ' + MON[m - 1]; };
const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const iso8 = s => s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const out = h => h ? 'held' : 'failed';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

function kappa(pairs) {
  const n = pairs.length, agree = pairs.filter(([a, b]) => a === b).length, po = agree / n;
  const ca = {}, cb = {};
  for (const [a, b] of pairs) { ca[a] = (ca[a] || 0) + 1; cb[b] = (cb[b] || 0) + 1; }
  const pe = [...new Set([...Object.keys(ca), ...Object.keys(cb)])].reduce((s, k) => s + (ca[k] || 0) * (cb[k] || 0), 0) / (n * n);
  return { n, agree, kappa: pe === 1 ? 1 : (po - pe) / (1 - pe) };
}
const IDS = Object.keys(ROWS).sort();
ok(IDS.length === 22 && IDS.every(e => C[e] && B[e]), 'both readers coded the same 22 events');

// ---- agreement (CODEBOOK101: completion and outcome only where both read an open evaluation)
const VARS = ['form', 'reporter', 'rule', 'completion', 'outcome_in_log', 'discovered'];
const per = {}, differ = [];
for (const v of VARS) {
  const keys = (v === 'completion' || v === 'outcome_in_log') ? IDS.filter(e => C[e].form === 'interim' && B[e].form === 'interim') : IDS;
  per[v] = keys.map(e => [String(C[e][v]), String(B[e][v])]);
  for (const e of keys) if (C[e][v] !== B[e][v]) differ.push({ n: e, v });
}
per.pooled_categorical = ['form', 'reporter', 'rule'].flatMap(v => IDS.map(e => [C[e][v], B[e][v]]));
for (const v in per) {
  const k = kappa(per[v]), r = RES.agreement[v];
  ok(r.agree === k.agree && r.n === k.n && Math.abs(r.kappa - k.kappa) < 0.001, `results101.json agreement ${v}: ${r.agree}/${r.n} κ ${r.kappa} vs ${k.agree}/${k.n} κ ${k.kappa.toFixed(3)}`);
}
ok(differ.length === REC.length && differ.every(d => REC.some(r => r.n === d.n && r.var === d.v)) && REC.every(r => differ.some(d => d.n === r.n && d.v === r.var)),
  `every disagreement ruled once (${differ.length} and ${REC.length})`);

// ---- the reconciled codes
const QK = { form: ['form_q'], reporter: ['reporter_q'], rule: [], discovered: ['discovered_q'], completion: ['completion_q', 'completion_date'], outcome_in_log: ['outcome_q'] };
const F = JSON.parse(JSON.stringify(C));
for (const r of REC) if (r.ruled === 'blind') for (const k of [r.var, ...QK[r.var]]) F[r.n][k] = B[r.n][k];
for (const e of IDS) for (const v of VARS) ok(String(F[e][v]) === String(RES.final[e][v]), `final ${e} ${v}`);

// ---- quotes
const qn = codes => Object.values(codes).reduce((s, c) => s + Object.entries(c).filter(([k, v]) => k.endsWith('_q') && v).length, 0);
const norm = s => (s || '').replace(/\s+/g, ' ').trim();
ok(qn(C) === RES.quotes.conductor.n && qn(B) === RES.quotes.blind.n, `quotes counted: ${qn(C)} and ${qn(B)}`);
if (T) {
  for (const [who, codes] of [['conductor', C], ['blind', B]]) {
    let found = 0;
    for (const [e, c] of Object.entries(codes)) for (const [k, v] of Object.entries(c)) if (k.endsWith('_q') && v) { if (norm(T[e]).includes(norm(v))) found++; else console.log('missing', who, e, k); }
    ok(found === qn(codes) && found === RES.quotes[who].found, `${who}: ${found} of ${qn(codes)} quotes found in the texts`);
  }
} else ok(RES.quotes.conductor.found === RES.quotes.conductor.n && RES.quotes.blind.found === RES.quotes.blind.n, 'results101.json: every quote found (texts not given, not rechecked)');

// ---- the open evaluations
const MARK = /\*\s*\*\s*\*\s*(UPDATE ON[^*]*?)\*\s*\*\s*\*/g;
const updDate = s => { const m = s.match(/(\d{2})\/(\d{2})\/(\d{4})/); return m[3] + '-' + m[1] + '-' + m[2]; };
function under(e, quote) {  // the update under which a quote stands (needs the text)
  const t = norm(T[e]), pos = t.indexOf(norm(quote)); let last = null;
  for (const m of t.matchAll(MARK)) if (m.index < pos) last = updDate(m[1]);
  return last;
}
const firstOn = (e, d) => { const x = ROWS[e].days.map(iso8).find(x => x >= d); return x || null; };
const interim = IDS.filter(e => F[e].form === 'interim');
const P = {};
for (const e of interim) {
  const r = ROWS[e], c = F[e], res = RES.interim.find(p => String(p.n) === e);
  ok(res, `${e} in results101.json`);
  let upd = res.outcome_update;
  if (c.outcome_in_log === 'yes') {
    ok(r.updates.map(updDate).includes(upd), `${e}: the result's update ${upd} is one of the event's updates`);
    if (T) ok(under(e, c.outcome_q) === upd, `${e}: the result stands under the update of ${upd}`);
  } else upd = null;
  const posted = upd ? firstOn(e, upd) : null;
  P[e] = { lag: r.posting_lag, first: r.first_posted, named: c.completion === 'yes' ? c.completion_date : null, posted,
    open: posted ? days(r.first_posted, posted) : null, closed: res.closed_posted, labelled: r.cites.some(x => x.includes('21.21(a)(2)')) };
  ok(res.posting_lag === r.posting_lag && res.first_posted === r.first_posted && (res.outcome_posted || null) === posted && res.open_in_public === P[e].open
    && (res.completion_date || null) === P[e].named && res.labelled_interim === P[e].labelled, `${e}: results101.json agrees with the recount`);
  if (res.closed_posted) {
    ok(r.updates.map(updDate).includes(res.closed_update) && firstOn(e, res.closed_update) === res.closed_posted, `${e}: closed ${res.closed_posted}`);
    if (T) ok(norm(T[e]).includes(norm(res.closed_q)) && under(e, res.closed_q) === res.closed_update, `${e}: the closing sentence stands under ${res.closed_update}`);
  }
}
const opens = interim.map(e => P[e].open).filter(x => x != null), lagsI = interim.map(e => P[e].lag);
const named = IDS.filter(e => F[e].reporter !== 'not said'), sup = named.filter(e => F[e].reporter === 'supplier');
const made2026 = IDS.filter(e => ROWS[e].in_2026);
const dated = IDS.filter(e => !['not said', null].includes(F[e].discovered)).map(e => days(F[e].discovered, ROWS[e].nd));
const W = '2026-05-26', HARM = '2026-07-08', due = addDays(W, 60), pub = addDays(due, median(lagsI));
ok(due === RES.model.interim_due && pub === RES.model.public_from, `the model: due ${due}, in the log ${pub}`);
function preds(f) {
  const it = IDS.filter(e => f[e].form === 'interim'), nm = IDS.filter(e => f[e].reporter !== 'not said'), sp = nm.filter(e => f[e].reporter === 'supplier');
  return { P179: out(it.length > 0 && it.every(e => f[e].completion === 'yes')), P180: out(it.filter(e => f[e].outcome_in_log === 'yes').length <= 1), P181: out(sp.length * 2 >= nm.length),
    named: it.filter(e => f[e].completion === 'yes').length, result: it.filter(e => f[e].outcome_in_log === 'yes').length, interim: it.length };
}
const PF = preds(F), PB = preds(B);
for (const k of ['P179', 'P180', 'P181']) ok(RES.predictions[k].out === PF[k] && RES.predictions_blind[k].out === PB[k], `${k}: ${PF[k]} (blind ${PB[k]})`);
const pooled = kappa(per.pooled_categorical);
const E = {
  's4.events': IDS.length, 's4.made2026': made2026.length, 's4.supplier': sup.length, 's4.licensee': named.length - sup.length,
  's4.cite5055': IDS.filter(e => ROWS[e].cites.some(x => x.startsWith('50.55'))).length, 's4.interim': interim.length,
  's4.labelled': interim.filter(e => P[e].labelled).length, 's4.lag_max': Math.max(...lagsI), 's4.lag_i_med': median(lagsI),
  's4.lag2026_med': median(made2026.map(e => ROWS[e].posting_lag)), 's4.named': PF.named, 's4.result': PF.result,
  's4.open_min': Math.min(...opens), 's4.open_max': Math.max(...opens), 's4.open_med': median(opens),
  's4.dated': dated.length, 's4.disc_med': median(dated), 's4.word': fmt(W), 's4.due': fmt(due), 's4.pub': fmt(pub),
  's4.pub_after_harm': days(HARM, pub), 's4.held': ['P179', 'P180', 'P181'].filter(k => PF[k] === 'held').length,
  's4.q_c': qn(C), 's4.q_b': qn(B), 's4.pooled_agree': pooled.agree, 's4.pooled_n': pooled.n, 's4.pooled_kappa': pooled.kappa.toFixed(2),
  's4.blind_P179': PB.P179, 's4.blind_P180': PB.P180, 's4.blind_P181': PB.P181,
  'P179.out': PF.P179, 'P179.named': PF.named, 'P179.interim': PF.interim, 'P180.out': PF.P180, 'P180.result': PF.result,
  'P181.out': PF.P181, 'P181.supplier': sup.length, 'P181.named': named.length,
};
ok(RES.dated_discovery.median_to_notification === E['s4.disc_med'] && RES.open_in_public_median === E['s4.open_med'] && RES.posting_lag_2026.median === E['s4.lag2026_med'],
  'results101.json medians agree with the recount');
ok(RES.predictions_held === E['s4.held'], 'predictions held');

// ---- the page
const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + join(here, 'index.html'));
  await page.waitForTimeout(400);
  const seen = (await page.$$eval('[data-k]', els => els.map(e => [e.dataset.k, e.textContent.trim()]))).filter(([k]) => /^(s4\.|P179\.|P18[01]\.)/.test(k));
  const keys = new Set();
  for (const [k, v] of seen) { keys.add(k); ok(k in E, `${width}px: unknown key ${k}`); if (k in E) ok(String(E[k]) === v, `${width}px: ${k} shows ${v}, recount ${E[k]}`); }
  for (const k in E) ok(keys.has(k), `${width}px: key ${k} not on the page`);
  const kick = await page.textContent('.kicker');
  ok(kick.includes('State 4 of 4'), `${width}px: the kicker names state 4`);
  // the agreement and the rulings
  const ag = await page.$$eval('#agree4 td[data-agree]', t => t.map(c => [c.dataset.agree, c.textContent.trim()]));
  ok(ag.length === Object.keys(per).length && ag.every(([v, s]) => { const k = kappa(per[v]); return s === `${k.agree} of ${k.n}`; }), `${width}px: the agreement table as recounted`);
  const nr = await page.$$eval('#rulings4 tbody tr', t => t.length), corr = await page.$$eval('#rulings4 .flag', f => f.length);
  ok(nr === differ.length && corr === REC.filter(r => r.ruled === 'blind').length, `${width}px: ${nr} rulings, ${corr} corrected`);
  // the table of open evaluations
  const tab = await page.$$eval('#interim4 tbody tr', t => t.map(r => ({ n: r.dataset.n, named: r.querySelector('[data-named]').dataset.named, result: r.querySelector('[data-result]').dataset.result, open: r.querySelector('[data-open]').dataset.open })));
  ok(tab.length === interim.length && tab.every(t => P[t.n] && t.named === (P[t.n].named || '') && t.result === (P[t.n].posted || '') && t.open === (P[t.n].open == null ? '' : String(P[t.n].open))), `${width}px: the table of open evaluations as recounted`);
  // the figure
  const rows = await page.$$eval('#doubt4 .row', gs => gs.map(g => ({ ...g.dataset })));
  ok(rows.length === 1 + interim.length + RES.edge.length, `${width}px: ${rows.length} rows drawn`);
  for (const e of interim) {
    const g = rows.find(r => r.n === e);
    ok(g && g.posted === P[e].first && g.named === (P[e].named || '') && g.result === (P[e].posted || '') && g.closed === (P[e].closed || ''), `${width}px: row ${e} drawn as recounted`);
  }
  const marks = await page.$eval('#doubt4', s => ({ result: s.querySelectorAll('circle.result').length, closed: s.querySelectorAll('circle.closed').length,
    named: s.querySelectorAll('line.named').length, pub: s.querySelectorAll('path.pub').length }));
  ok(marks.result === PF.result && marks.closed === interim.filter(e => P[e].closed).length && marks.named === PF.named && marks.pub === interim.length + 1, `${width}px: marks ${JSON.stringify(marks)}`);
  await page.click('#doubt4 .row[data-n="maker"]');
  let det = await page.textContent('#d4detail');
  ok(det.includes(fmt(due)) && det.includes(fmt(pub)), `${width}px: the maker's row names its due day and the log's day`);
  const closedOne = interim.find(e => P[e].closed);
  if (closedOne) {
    await page.click(`#doubt4 .row[data-n="${closedOne}"]`);
    det = await page.textContent('#d4detail');
    ok(det.includes('Not in the log by 25 November') && det.includes(fmt(P[closedOne].closed)), `${width}px: ${closedOne} detail shows the close without a result`);
  }
  ok(!errs.length, `${width}px: page errors ${errs.join(' | ')}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}px: page scrolls sideways (${sw})`);
  if (process.argv.includes('--shot') && width === 1100) {
    await page.reload(); await page.waitForTimeout(400);
    await page.screenshot({ path: join(here, 'process', '4.png'), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`verify101: ${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
