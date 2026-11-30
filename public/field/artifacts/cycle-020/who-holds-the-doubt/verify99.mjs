// Study 99 -- read every figure of state 2 from the rendered page at two widths and recount it, independently of
// scope99.py, nrc99.py and build99.py: part A from scope99.json, part B from codes98.json and the Atelier's doubt.json
// (fetched at its pinned commit and checked against the hash in results99.json) under the rules of CODEBOOK99.md,
// part C from nrc99.json and the Studio's record.json (pinned). Also compares the recount with results99.json.
// Usage: node verify99.mjs [--shot]   (needs playwright and the network; reads index.html from this folder;
// --shot writes process/2.png, 1100 px wide, full page)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = f => JSON.parse(readFileSync(join(here, f), 'utf8'));
const RES = J('results99.json'), SC = J('scope99.json'), C98 = J('codes98.json'), NR = J('nrc99.json'), PG = J('nrc99-pages.json');
const DOM = ['AV-EU', 'AV-US', 'MED-EU', 'MED-US', 'NUC-US', 'NUC-FR', 'FIN-EU', 'FIN-US'], AI = ['EU4', 'COP3', 'CA4', 'CA5'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmt = s => { const [, m, d] = s.split('-').map(Number); return d + ' ' + MON[m - 1]; };
const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const median = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const out = h => h ? 'held' : 'failed';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

// ---- part A: who is inside
const S = Object.fromEntries(SC.rows.map(r => [r.id, r]));
const sc = id => S[id].scope, dz = id => !!S[id].doubt;
const pa = DOM.filter(i => sc(i) === 'public act'), role = DOM.filter(i => sc(i) === 'role'), sa = DOM.filter(i => sc(i) === 'self-assessed');
const aiSa = AI.filter(i => sc(i) === 'self-assessed');
// read against the prediction: a doubted public act or self-assessed code does not count, a doubted role counts as self-assessed
const paF = pa.filter(i => !dz(i)), saF = [...sa, ...role.filter(dz)], aiSaF = aiSa.filter(i => !dz(i));
const p173 = pa.length >= 6 && sa.length === 0 && aiSa.length >= 3, p173f = paF.length >= 6 && saF.length === 0 && aiSaF.length >= 3;

// ---- part B: the maker's three words under the eight duties' rules
const URL_DOUBT = RES.doubt_json.url;
const raw = Buffer.from(await (await fetch(URL_DOUBT)).arrayBuffer());
ok(createHash('sha256').update(raw).digest('hex') === RES.doubt_json.sha256, 'doubt.json: the pinned file has the hash recorded in results99.json');
const A = JSON.parse(raw.toString('utf8'));
const conds = Object.fromEntries(A.conditions.map(c => [c.id, c]));
const cells = A.cells.filter(c => c.code === 'in doubt');
const HARM = '2026-07-08';
const TERM = { serious: 'kind', catastrophic: 'kind', deceive: 'kind', evaluation: 'kind', suspect: 'cause', scope_eu: 'scope', frontier: 'scope' };
const DUTY = Object.fromEntries(C98.rows.map(r => [r.id, r]));
function transfer(id, reading) {
  const c = DUTY[id].codes, on = c.doubt_rule.v === 'yes' ? c.doubt_rule.doubt_on : null;
  return cells.map(cell => {
    const terms = cell.conditions.map(k => conds[k].term);
    const settled = terms.map(t => {
      const cl = TERM[t];
      if (!cl) throw new Error('a term without a class: ' + t);
      if (cl === 'scope') return reading === 'domain' && ['public act', 'role'].includes(sc(id));
      if (cl === 'kind') return on === 'reportability';
      return on === 'reportability' || on === 'cause';
    });
    const owed = settled.every(Boolean);
    const due = owed && c.clock.start !== 'determination' && c.clock.hours != null
      ? addDays(A.words[cell.word].date, Math.ceil(c.clock.hours / 24)) : null;
    return { cell: cell.id, owed, due, before: !!due && due < HARM, noclock: owed && !due };
  });
}
const T = {};
for (const id of DOM) for (const reading of ['texts', 'domain']) {
  const t = transfer(id, reading), dues = t.filter(x => x.due).map(x => x.due).sort();
  T[id + '|' + reading] = { cells: t, owed: t.filter(x => x.owed).length, before: t.filter(x => x.before).length,
    noclock: t.filter(x => x.noclock).length, first: dues[0] || 'none' };
}
const td = id => T[id + '|domain'], tt = id => T[id + '|texts'];
const beforeIds = DOM.filter(i => td(i).before > 0);
const medDues = ['MED-EU', 'MED-US'].flatMap(i => td(i).cells.filter(x => x.due).map(x => x.due));
ok(medDues.length === 2 && medDues[0] === medDues[1], 'both medicines duties owe one word, due the same day');

// ---- part C: the NRC's log
const rows = NR.rows, n26 = rows.filter(r => r.in_2026), pr = n26.filter(r => r.kind === 'Power Reactor');
const full = rows.filter(r => r.retracted === 'full'), part = rows.filter(r => r.retracted === 'partial');
const rl = full.map(r => r.ret_lag), full26 = full.filter(r => r.in_2026);
const lagMed = median(n26.map(r => r.posting_lag)), within3 = n26.filter(r => r.posting_lag <= 3).length;
const pubAll = median(n26.map(r => r.posting_lag)), pubPr = median(pr.map(r => r.posting_lag));
// the Studio's record, pinned
const ST = (await (await fetch(NR.studio.studio)).json()).events;
const sn = Object.fromEntries(ST.map(e => [e.n, e])), mine = Object.fromEntries(rows.map(r => [r.n, r]));
const both = ST.filter(e => mine[e.n]).length;
const stFull = ST.filter(e => e.ret && !e.ret.partial);
const fullSame = stFull.filter(e => mine[e.n] && mine[e.n].retracted === 'full' && mine[e.n].ret_date === e.ret.on).length;
ok(stFull.length === full.length && fullSame === full.length, `Studio: the same ${full.length} full retractions with the same dates (${fullSame})`);
ok(ST.every(e => mine[e.n] && e.seen_2026 === mine[e.n].first_posted), 'Studio: the same first day of posting for every event');
const stPart = ST.filter(e => e.ret && e.ret.partial).map(e => e.n), myPart = part.map(r => r.n);
ok(String(stPart) === '58211' && String(myPart) === '58148', `partial retractions: Studio ${stPart}, here ${myPart}, as the page says`);
const seen3 = ST.filter(e => e.ret).slice(0, 3).map(e => mine[e.n]);
ok(seen3.map(r => r.ret_lag).join(',') === '1012,50,50' && seen3.every(r => !r.in_2026 && r.ret_lag >= 30),
  'the three retractions seen before P175: 1012, 50 and 50 days, notified before 2026');

const E = {
  's2.cells': cells.length, 's2.conditions': cells.reduce((s, c) => s + c.conditions.length, 0),
  's2.scope_conditions': cells.reduce((s, c) => s + c.conditions.filter(k => TERM[conds[k].term] === 'scope').length, 0),
  's2.cells_with_scope': cells.filter(c => c.conditions.some(k => TERM[conds[k].term] === 'scope')).length,
  's2.ai_self': aiSa.length, 's2.dom_public': pa.length, 's2.dom_role': role.length, 's2.dom_self': sa.length,
  's2.scope_doubts': SC.rows.filter(r => r.doubt).length,
  's2.texts_owed_any': DOM.filter(i => tt(i).owed > 0).length, 's2.before_n': beforeIds.length,
  's2.nuc_first': fmt(td('NUC-US').first), 's2.nuc_days': days(td('NUC-US').first, HARM), 's2.av_first': fmt(td('AV-EU').first),
  's2.med_due': fmt(medDues[0]),
  's2.pr_median': pubPr, 's2.lag_median': lagMed, 's2.pr_within3': pr.filter(r => r.posting_lag <= 3).length, 's2.pr_n': pr.length,
  's2.lag_within3_pct': (within3 / n26.length * 100).toFixed(1),
  's2.nrc_pages': PG.pages.length, 's2.nrc_events': rows.length, 's2.nrc_2026': n26.length,
  's2.ret_full': full.length, 's2.ret_partial': part.length, 's2.ret_median': median(rl),
  's2.ret_share': ((full.length + part.length) / rows.length * 100).toFixed(1),
  's2.ret_post_median': median(full.map(r => days(r.ret_date, r.ret_posted))),
  's2.ret_8': rl.filter(x => x < 8).length, 's2.ret_30': rl.filter(x => x >= 30).length, 's2.ret_max': Math.max(...rl),
  's2.ret_2026_n': full26.length, 's2.ret_2026_median': median(full26.map(r => r.ret_lag)),
  // read after the critique: the retraction already in the notification when it first reached the public
  's2.ret_open_n': full26.filter(r => r.ret_posted <= r.first_posted).length,
  's2.ret_open_median': median(full26.map(r => days(r.first_posted, r.ret_posted))),
  's2.studio_both': both, 's2.studio_ret_both': fullSame,
  'P173.out': out(p173), 'P173.public_act': pa.length, 'P173.self': sa.length, 'P173.ai_self': aiSa.length,
  'P173.flipped_public_act': paF.length, 'P173.flipped_self': saF.length, 'P173.flipped_ai_self': aiSaF.length, 'P173.flipped_out': out(p173f),
  'P174.out': out(lagMed <= 1 && within3 / n26.length >= 0.9), 'P174.median': lagMed, 'P174.within_3': within3, 'P174.n': n26.length,
  'P175.out': out(median(rl) >= 30), 'P175.median': median(rl), 'P175.n': rl.length, 'P175.at_least_30': rl.filter(x => x >= 30).length,
  's2.q_found': SC.quotes.items.filter(i => i.found).length, 's2.q_n': SC.quotes.items.length,
  's2.q_extract': SC.quotes.items.filter(i => !i.byte_checkable).length,
};
E['s2.held'] = ['P173.out', 'P174.out', 'P175.out'].filter(k => E[k] === 'held').length;
ok(SC.quotes.items.every(i => i.found && i.words <= 40), 'every passage of part A found and at most 40 words');

// ---- the recount against results99.json
const P = RES.predictions, N = RES.nrc;
const fromRes = {
  's2.cells': RES.doubt_json.cells, 's2.conditions': RES.doubt_json.conditions, 's2.scope_conditions': RES.doubt_json.scope_conditions,
  's2.cells_with_scope': RES.doubt_json.cells_with_scope, 's2.scope_doubts': RES.scope_counts.doubts,
  's2.texts_owed_any': RES.transfer_summary.texts_owed_any, 's2.before_n': RES.transfer_summary.domain_before_harm.length,
  's2.nrc_pages': N.pages, 's2.nrc_events': N.events, 's2.nrc_2026': N.notified_2026, 's2.lag_median': N.posting_lag.median,
  's2.pr_median': N.posting_lag_by_kind['Power Reactor'].median, 's2.ret_full': N.retracted_full, 's2.ret_partial': N.retracted_partial,
  's2.ret_median': N.ret_lag.median, 's2.ret_max': N.ret_lag.max, 's2.ret_8': N.ret_lag.under_8, 's2.ret_30': N.ret_lag.at_least_30,
  's2.ret_post_median': N.retraction_to_posting.median, 's2.ret_2026_n': N.retracted_full_notified_2026, 's2.ret_2026_median': N.ret_lag_notified_2026,
  's2.studio_both': N.studio ? N.studio.both : NR.studio.both, 's2.studio_ret_both': NR.studio.same_retraction_date,
  'P173.public_act': P.P173.public_act, 'P173.self': P.P173.self_assessed, 'P173.ai_self': P.P173.ai_self_assessed,
  'P173.flipped_public_act': P.P173.flipped_public_act, 'P173.flipped_self': P.P173.flipped_self_assessed,
  'P173.flipped_ai_self': P.P173.flipped_ai_self_assessed, 'P173.out': P.P173.out, 'P173.flipped_out': P.P173.flipped_out,
  'P174.out': P.P174.out, 'P174.median': P.P174.median, 'P174.within_3': P.P174.within_3, 'P174.n': P.P174.n,
  'P175.out': P.P175.out, 'P175.median': P.P175.median, 'P175.n': P.P175.n, 'P175.at_least_30': P.P175.at_least_30,
  's2.ret_open_n': RES.nrc_read_after_critique.appeared_retracted, 's2.ret_open_median': RES.nrc_read_after_critique.open_in_view_median,
  's2.held': RES.predictions_held, 's2.q_found': RES.quotes.found, 's2.q_n': RES.quotes.n, 's2.q_extract': RES.quotes.not_byte_checkable,
};
for (const k in fromRes) ok(String(fromRes[k]) === String(E[k]), `results99.json ${k}: ${fromRes[k]} vs recount ${E[k]}`);
for (const id of DOM) for (const reading of ['texts', 'domain']) {
  const r = RES.transfer[id][reading], t = T[id + '|' + reading];
  ok(r.owed === t.owed && r.before_harm === t.before && r.no_clock === t.noclock && (r.first_due || 'none') === t.first,
    `results99.json transfer ${id} (${reading}) agrees with the recount`);
}
ok(RES.transfer['NUC-US'].domain.public_first.letter === addDays(td('NUC-US').first, pubAll)
  && RES.transfer['NUC-US'].domain.public_first.power_reactor === addDays(td('NUC-US').first, pubPr), 'results99.json: the day the public could read it');

// ---- the page
const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + join(here, 'index.html'));
  await page.waitForTimeout(400);
  const seen = (await page.$$eval('[data-k]', els => els.map(e => [e.dataset.k, e.textContent.trim()])))
    .filter(([k]) => /^(s2\.|P17[3-5]\.)/.test(k));
  const keys = new Set();
  for (const [k, v] of seen) { keys.add(k); ok(k in E, `${width}px: unknown key ${k}`); if (k in E) ok(String(E[k]) === v, `${width}px: ${k} shows ${v}, recount ${E[k]}`); }
  for (const k in E) ok(keys.has(k), `${width}px: key ${k} not on the page`);
  const body = await page.textContent('main');
  ok(body.includes(`(${Number(PG.pages[0].day.slice(6))} ${MON[+PG.pages[0].day.slice(4, 6) - 1]} to ${Number(PG.pages.at(-1).day.slice(6))} ${MON[+PG.pages.at(-1).day.slice(4, 6) - 1]})`),
    `${width}px: the span of the daily reports`);
  ok(body.includes('(1012, 50 and 50 days)'), `${width}px: the three retractions seen before`);
  // the figure of part B, both readings
  for (const reading of ['texts', 'domain']) {
    await page.click(`[data-read="${reading}"]`);
    await page.waitForTimeout(100);
    const drawn = await page.$$eval('#take .trow', gs => gs.map(g => ({ ...g.dataset })));
    ok(drawn.length === DOM.length + 1, `${width}px ${reading}: ${drawn.length} rows drawn (8 duties and the record)`);
    for (const id of DOM) {
      const g = drawn.find(d => d.id === id), t = T[id + '|' + reading];
      ok(g && g.owed === String(t.owed) && g.before === String(t.before) && g.noclock === String(t.noclock) && g.first === t.first,
        `${width}px ${reading}: row ${id} drawn as recounted`);
    }
    const all = Object.entries(T).filter(([k]) => k.endsWith('|' + reading)).flatMap(([, t]) => t.cells);
    const counts = await page.$$eval('#take', ([s]) => ({ word: s.querySelectorAll('circle.word').length, due: s.querySelectorAll('circle.due').length,
      late: s.querySelectorAll('circle.late').length, noclock: s.querySelectorAll('line.noclock').length }));
    ok(counts.word === all.filter(c => !c.owed).length && counts.due === all.filter(c => c.before).length
      && counts.late === all.filter(c => c.due && !c.before).length && counts.noclock === all.filter(c => c.noclock).length,
      `${width}px ${reading}: marks ${JSON.stringify(counts)}`);
    const pubs = await page.$$eval('#take path.pub', ps => ps.map(p => p.getAttribute('data-pub')));
    const pubsAll = await page.$$eval('#take path.pubr', ps => ps.map(p => p.getAttribute('data-pub')));
    const on = reading === 'domain';
    ok(String(pubs) === String(on ? [addDays(td('NUC-US').first, pubPr)] : []), `${width}px ${reading}: the public's day, reactors ${pubs}`);
    ok(String(pubsAll) === String(on ? [addDays(td('NUC-US').first, pubAll)] : []), `${width}px ${reading}: the public's day, every kind ${pubsAll}`);
    if (on) ok((await page.textContent('#take')).includes(`the public could read it by ${fmt(addDays(td('NUC-US').first, pubPr))} (every kind: ${fmt(addDays(td('NUC-US').first, pubAll))})`),
      `${width}px: the public's days written beside the nuclear row`);
  }
  await page.click('#take .trow[data-id="NUC-US"]');
  let det = await page.textContent('#tdetail');
  ok(det.includes('owed by ' + fmt(td('NUC-US').first)) && det.includes('10 CFR 50.72'), `${width}px: NUC-US detail shows its due day and passage`);
  await page.click('#take .trow[data-id="REC"]');
  det = await page.textContent('#tdetail');
  const dds = await page.$$eval('#tdetail dd', d => d.length);
  ok(det.includes('On the record') && dds === A.settlings.length, `${width}px: the record lists ${dds} settlings`);
  // the scope table
  const st = await page.$$eval('#scope tbody tr', t => t.map(r => [r.dataset.id, r.dataset.scope]));
  ok(st.length === 12 && st.every(([id, s]) => S[id] && S[id].scope === s), `${width}px: scope table as coded`);
  // the log
  const bars = await page.$$eval('#log rect[data-day]', rs => rs.map(r => [+r.dataset.day, +r.dataset.n, r.getAttribute('class')]));
  const byDay = {}; for (const [d, n] of bars) byDay[d] = (byDay[d] || 0) + n;
  const want = {}; for (const r of n26) want[r.posting_lag] = (want[r.posting_lag] || 0) + 1;
  ok(JSON.stringify(byDay) === JSON.stringify(want), `${width}px: posting-lag bars as recounted`);
  ok(bars.filter(b => b[2] === 'b-pr').reduce((s, b) => s + b[1], 0) === pr.length, `${width}px: power-reactor bars sum to ${pr.length}`);
  const dots = await page.$$eval('#log circle[data-lag]', cs => cs.map(c => [+c.dataset.lag, c.dataset.kind]));
  const wantDots = [...full, ...part].map(r => [r.ret_lag, r.retracted]).sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
  ok(JSON.stringify(dots.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]))) === JSON.stringify(wantDots), `${width}px: ${dots.length} retraction dots as recounted`);
  const med = await page.$eval('#log line[data-median]', l => +l.dataset.median);
  ok(med === median(rl), `${width}px: median line at ${med}`);
  const srows = await page.$$eval('#sources99 tbody tr', t => t.length);
  ok(srows === J('sources99.json').sources.length, `${width}px: ${srows} sources of state 2 listed`);
  ok(!errs.length, `${width}px: page errors ${errs.join(' | ')}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}px: page scrolls sideways (${sw})`);
  if (process.argv.includes('--shot') && width === 1100) {
    await page.click('[data-read="domain"]');
    await page.click('#take .trow[data-id="NUC-US"]');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(here, 'process', '2.png'), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`verify99: ${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
