// WITHIN RANGE: the page's figures, read from the page a visitor sees and held against data.js and the siblings' files.
// Usage (from this folder, with the folder served at http://localhost:8731/): node check.mjs [shot.png]
// State 4 (18 December 2026, the presentation): the report's eight statements of the present, read from the page and held
// against the Field's reading 106 (codes106, results106 in the same cache).
// State 3 (17 December 2026, the check): the counts stand on the Field's check 105; its results105.json is read from
// the build cache (WR_CACHE, default /tmp/wrcache) that build.py fills, and every figure is recounted here from data.js.
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire('/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const url = process.env.WR_URL || 'http://localhost:8731/index.html?still';
const shot = process.argv[2];
let pass = 0; const fails = [];
const ok = (c, what) => { if (c) pass++; else fails.push(what); };

const src = fs.readFileSync(new URL('./data.js', import.meta.url), 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
const S3 = D.state3;
const inside = (e, h) => h > e.min && h < e.max, past = (e, h) => h >= e.max, pastC = (e, h) => h >= e.central;
ok(D.elements.length === 12 && D.calls.length === 41, 'twelve elements and 41 passages in data.js');
const field = D.readings.filter((r) => r.id !== 'W_day');
ok(field.map((r) => r.value).join() === '1.06,1.4,1.41,1.47,1.55', "the Field's five readings: " + field.map((r) => r.value).join(', '));
// the one number in force the check moved
const pf = D.elements.find((e) => e.id === 'PFAT');
ok(pf.max === 2.4 && pf.printed.max === 'R25' && S3.moved.length === 1 && S3.moved[0].first === 2.3 && S3.moved[0].check === 2.4, "permafrost's top is the 2025 report's 2.4 (the check's one moved number)");
// the Atelier's verdict across the five readings: open where a reading falls inside or past, false where every one is below
for (const e of D.elements) {
  const allBelow = field.every((r) => r.value <= e.min), allPast = field.every((r) => past(e, r.value));
  ok(e.settled === (allPast ? 'true' : allBelow ? 'false' : 'open'), e.id + ": the Atelier's verdict '" + e.settled + "' is where the five readings leave the range");
}
const crossing = D.calls.filter((c) => c.call !== 'no');
const noGround = (c) => Object.values(c.grounds).every((v) => v === 'no');
const want = {
  calls: 41, calls1: 31, crossing: crossing.length, crossed: D.calls.filter((c) => c.call === 'crossed').length, maybe: D.calls.filter((c) => c.call === 'maybe').length,
  notyet: D.calls.filter((c) => c.call === 'no').length, pastcalls: D.calls.filter((c) => c.past).length,
  'on-range': crossing.filter((c) => c.grounds.range === 'yes').length, 'on-state': crossing.filter((c) => c.grounds.state === 'yes').length,
  'on-ews': crossing.filter((c) => c.grounds.ews === 'yes').length, 'on-model': crossing.filter((c) => c.grounds.model === 'yes').length,
  'no-ground': crossing.filter(noGround).length,
  r25: D.calls.filter((c) => c.doc === 'R25').length, b26: D.calls.filter((c) => c.doc === 'B26').length,
  obs: D.elements.filter((e) => e.basis.obs === 'yes').length, model: D.elements.filter((e) => e.basis.model === 'yes').length, paleo: D.elements.filter((e) => e.basis.paleo === 'yes').length,
};

// ---------- the Field's check 105, held against what data.js carries ----------
const cache = process.env.WR_CACHE || '/tmp/wrcache';
let R5 = null; try { R5 = JSON.parse(fs.readFileSync(cache + '/results105', 'utf8')); } catch { /* read when build.py has cached it */ }
const sup = S3.lenses.filter((x) => !x.later);
const outside = (e) => sup.filter((x) => x.el === e.id && (x.value < e.min - 1e-9 || x.value > e.max + 1e-9));
const cols = S3.cols;
if (R5) {
  const c5 = R5.calls;
  ok(c5.passages === 41 && c5.crossing === want.crossing && c5.crossed === want.crossed && c5.maybe === want.maybe && c5.no.join() === D.calls.filter((c) => c.call === 'no').map((c) => c.id).join(),
    "the Field's check: 41 passages, 38 crossing (20 crossed, 18 possibly), not yet C31, C36, C40");
  ok(['range', 'state', 'ews', 'model'].every((k) => c5.grounds[k] === want['on-' + k]) && c5.no_ground.join() === crossing.filter(noGround).map((c) => c.id).join(),
    "the Field's check: grounds 24, 14, 1, 1 and the eight that name none");
  ok(c5.historical.join() === D.calls.filter((c) => c.past).map((c) => c.id).join(), "the one passage of the past is the Field's historical one (C37)");
  ok(R5.estimates.reconciled === 118 && R5.estimates.clauses_with_value === 105, "the Field's totals: 118 estimates, 105 lines with a number");
  ok(R5.rows.every((r) => { const pe = S3.per[r.id]; return pe.estimates === r.estimates && pe.clauses === r.clauses_with_value && pe.w1 === r.ways.w1.whole && pe.w3a === r.ways.w3a.whole; }),
    "per element: estimates, lines with a number and the bounds two ways are the Field's rows");
  ok(R5.rows.every((r) => { const e = D.elements.find((x) => x.id === r.id); return ['min', 'central', 'max'].every((k) => e[k] === r.in_force[k]); }), 'every range drawn is the one in force in the check');
  const ol = R5.observed.lines.filter((l) => !l.not_threshold);
  ok(ol.length === cols.length && ol.every((l, i) => l.id === cols[i].line && l.observes === cols[i].observes && l.sets === cols[i].sets), "the columns are the Field's observed lines, each with what it observes and whether it sets a number");
  ok(R5.agreement.pooled.n === S3.totals.agreement.n && R5.agreement.pooled.agree === S3.totals.agreement.agree, "the agreement on the page is the Field's pooled agreement");
} else ok(false, "the Field's results105.json is in the build cache (" + cache + ')');
// ---------- the present, eight times (state 4): the Field's reading 106 ----------
let C6 = null, R6 = null; try { C6 = JSON.parse(fs.readFileSync(cache + '/codes106', 'utf8')); R6 = JSON.parse(fs.readFileSync(cache + '/results106', 'utf8')); } catch { /* cached by build.py */ }
const PS = D.present.statements, pcred = PS.filter((x) => x.credited);
const wantP = { 'pres-n': PS.length, 'pres-n2': PS.length, 'pres-none': PS.length - pcred.length, 'pres-ways': new Set(pcred.map((x) => x.credited + '|' + x.period)).size,
  'pres-names': new Set(pcred.map((x) => x.credited)).size, 'pres-single': PS.filter((x) => /single year/.test(x.period)).length, 'pres-above': PS.filter((x) => x.above).length,
  'pres-near': new Set(pcred.filter((x) => x.lo <= 1.4 && x.hi >= 1.4 && !x.above).map((x) => x.credited + '|' + x.period)).size, 'pres-agree': D.present.agreement };
if (C6 && R6) {
  ok(R6.conductor.passages === wantP['pres-n'] && R6.reader.passages === wantP['pres-n'] && R6.conductor.uncredited === wantP['pres-none'] && R6.conductor.attributions_n === wantP['pres-ways']
    && R6.conductor.attributions_near_1_4_n === wantP['pres-near'] && R6.agreement.part_a_same_period_and_credit === wantP['pres-agree'], "the present: 8 passages, 2 uncredited, 5 ways, 3 near 1.4, 7 agreed (the Field's reading 106)");
  ok(C6.part_a.every((a) => { const x = PS.find((y) => y.id === a.id); return x && x.quote === a.quote && x.page === a.page && (x.credited || 'none') === a.credited; }), "every ring is one of the Field's passages, quoted and credited as coded");
} else ok(false, "the Field's codes106 and results106 are in the build cache (" + cache + ')');
ok(sup.length === 158 && S3.lenses.length - sup.length === 5 && cols.length === 12, '158 numbers from the supplement, 5 later, 12 observed lines as columns (data.js)');
const cnt = (way, k) => D.elements.filter((e) => S3.per[e.id][way] === k).length;
const want3 = {
  't-est': 118, 't-cl': 105, 't-num': sup.length, 't-later': S3.lenses.length - sup.length,
  't-out': D.elements.reduce((n, e) => n + outside(e).length, 0), 'c-narrower': cnt('w1', 'narrower'), 'c-coincide': cnt('w1', 'coincide'), 'c-wider': cnt('w1', 'wider'),
  'd-narrower': cnt('w3a', 'narrower'), 'd-wider': cnt('w3a', 'wider'), 'd-coincide': cnt('w3a', 'coincide'), 'd-mixed': cnt('w3a', 'mixed'), 'd-few': cnt('w3a', 'too few'),
  's-defined': sup.filter((x) => x.sense === 'defined').length, 's-part': sup.filter((x) => x.sense === 'part').length,
  's-other': sup.filter((x) => x.sense === 'other').length, 's-no': sup.filter((x) => x.sense === 'no').length,
  't-ties': cols.length, cols: cols.length, 'col-els': new Set(cols.map((t) => t.el)).size, 'col-sign': cols.filter((t) => t.observes === 'sign').length,
  'col-no': cols.filter((t) => t.observes === 'no').length, 'col-sets': cols.filter((t) => t.sets === 'sets').length,
  agree: S3.totals.agreement.agree, cells: S3.totals.agreement.n, 'obs-in': 6, 'obs-c': 1,
  'chk-calls': 41, 'chk-calls2': 41, 'chk-crossing': want.crossing, 'chk-not': want.notyet, 'chk-narrower': cnt('w3a', 'narrower'),
};
ok(want3['d-narrower'] === 2 && want3['c-narrower'] === 9 && want3['col-sign'] === 10 && want3['col-no'] === 2 && want3['col-sets'] === 2, 'narrower on all lines 9, on the defined change 2; columns 10 sign, 2 no; 2 numbers set by observation');
ok(want3['s-defined'] + want3['s-part'] + want3['s-other'] + want3['s-no'] === sup.length, 'every number dates something the page names');
const topCol = cols.reduce((a, t) => (t.top > a.top ? t : a));
ok(topCol.top === 2 && topCol.el === 'EASB' && topCol.observes === 'no', "the highest column is the East Antarctic basins' “no” at 2.00 °C");
ok(cols.every((t) => t.observes !== 'change'), 'no observed line observes the defined change itself');

// per element, as the page should print it
const W = { narrower: 'narrower', coincide: 'coincides', wider: 'wider', mixed: 'mixed', 'too few': 'too few' };
const per = Object.fromEntries(D.elements.map((e) => {
  const ls = sup.filter((x) => x.el === e.id), vals = ls.map((x) => x.value);
  return [e.id, { est: S3.per[e.id].estimates, cl: new Set(ls.map((x) => x.line)).size, num: ls.length, span: Math.min(...vals).toFixed(2) + '–' + Math.max(...vals).toFixed(2),
    out: outside(e).length, w1: W[S3.per[e.id].w1], w3a: W[S3.per[e.id].w3a], tied: cols.filter((t) => t.el === e.id).length }];
}));
// the readings, and the line where the reports place it (the place the hold starts from)
const rows = [...D.readings].sort((a, b) => a.value - b.value);
const cseq = rows.map((r) => D.elements.filter((e) => pastC(e, r.value)).length).join(', ');

const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of [[1100, 700], [390, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => window.__wr && window.__wr.path === 'webgl2'), w + ': the sky draws on WebGL2');
  ok(/^Presented 18 December 2026 · state 4 of 4/.test(await p.locator('.wip').textContent()), w + ': presented, state and date at the top');
  for (const [k, v] of Object.entries(wantP)) {
    const t = await p.locator(`[data-k="${k}"]`).first().textContent();
    ok(parseInt(t, 10) === v, w + ': "' + k + '" on the page is ' + t + ', recounted ' + v);
  }
  ok(parseFloat(await p.locator('[data-k="pres-lo"]').textContent()) === Math.min(...PS.map((x) => x.lo)) && parseFloat(await p.locator('[data-k="pres-hi"]').textContent()) === Math.max(...PS.map((x) => x.hi)), w + ': the present runs from 1.30 to more than 1.50 on the page');
  ok((await p.locator('#prelist li').count()) === 8 && (await Promise.all(PS.map(async (x) => (await p.locator(`#prelist li[data-p="${x.id}"] q`).textContent()) === x.quote))).every(Boolean), w + ': all eight statements quoted as coded');
  const rg = await p.evaluate(() => window.__wr.present());
  ok(rg.length === 8 && rg.every((r) => { const x = PS.find((y) => y.id === r.id); return x && r.lo === x.lo && r.hi === x.hi && r.cold === !x.credited && r.above === x.above; }), w + ': eight rings, each at the height its passage states, cold where it credits nothing');
  for (const [k, v] of Object.entries(want3)) {
    const t = await p.locator(`[data-k="${k}"]`).first().textContent();
    ok(parseInt(t, 10) === v, w + ': "' + k + '" on the page is ' + t + ', recounted ' + v);
  }
  ok((await p.locator('[data-k="col-change"]').textContent()) === 'None', w + ': the page says no observed line observes the defined change');
  ok(Math.abs(parseFloat(await p.locator('[data-k="t-toptie"]').textContent()) - topCol.top) < 0.005 && Math.abs(parseFloat(await p.locator('[data-k="chk-top"]').textContent()) - topCol.top) < 0.005, w + ': the highest column on the page is the highest observed line');
  for (const e of D.elements) {
    const row = p.locator(`#restson tr[data-e="${e.id}"]`), got = {};
    for (const k of ['est', 'cl', 'num', 'span', 'out', 'w1', 'w3a', 'tied']) got[k] = (await row.locator(`[data-k="${k}"]`).textContent()).trim();
    const exp = per[e.id];
    ok(+got.est === exp.est && +got.cl === exp.cl && +got.num === exp.num && got.span === exp.span && +got.out === exp.out && got.w1 === exp.w1 && got.w3a === exp.w3a && +got.tied === exp.tied,
      w + ': ' + e.id + ' rests on ' + JSON.stringify(got) + ' (recounted ' + JSON.stringify(exp) + ')');
    const sn = parseInt(await p.locator(`#twelve tr[data-e="${e.id}"] [data-k="sense-n"]`).textContent(), 10);
    ok(sn === exp.num, w + ': ' + e.id + ': what its ' + sn + ' numbers date');
  }
  ok((await p.locator('#twelve tr[data-e="PFAT"] s').textContent()) === '2.30', w + ': permafrost’s first top of 2.30 is struck through where it stood');
  // the sky holds every number at its height, in its element's twelfth, and every observed line as a column no higher than its number or bound
  const sky = await p.evaluate(() => ({ L: window.__wr.lenses(), T: window.__wr.cols(), S: window.__wr.sectors(), C: window.__wr.calls() }));
  ok(sky.L.length === S3.lenses.length, w + ': ' + sky.L.length + ' lenses in the sky');
  const secAz = Object.fromEntries(sky.S.map((x) => [x.id, x.az]));
  const angd = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
  ok(sky.L.every((l, i) => Math.abs(l.value - S3.lenses[i].value) < 1e-9 && l.el === S3.lenses[i].el && angd(l.az, secAz[l.el]) < Math.PI / 12), w + ': every lens at its number, in its element’s twelfth of the sky');
  ok(sky.T.length === 12 && sky.T.every((t, i) => t.top === cols[i].top && t.no === (cols[i].observes === 'no') && angd(Math.atan2(t.x, t.z), secAz[t.el]) < Math.PI / 12), w + ': twelve columns, each in its element’s twelfth, up to its number or bound, dark where it observes a “no”');
  ok(sky.C.length === 41 && sky.C.filter((c) => c.past).length === 1 && sky.C.every((c) => (c.past ? c.y < 0.05 : Math.abs(c.y - 1.4) < 1e-9)), w + ': 40 lights at 1.4 km, the one of the fourteenth century on the plain');
  // the hold places the line: at the central estimates first, at the floors and tops when dragged all the way
  const at = async (u) => p.evaluate(([x]) => { window.__wr.place(x); return window.__wr.sheets(); }, [u]);
  const s0 = await at(0), s5 = await at(0.5), s1 = await at(1);
  ok(D.elements.every((e, i) => Math.abs(s0[i].h - e.min) < 1e-9 && Math.abs(s5[i].h - e.central) < 1e-9 && Math.abs(s1[i].h - e.max) < 1e-9), w + ': a held line can be placed at every floor, every central estimate or every top');
  // held at the floors, the twelve months stand past the line of every range whose floor lies below them
  await at(0);
  const st0 = await p.evaluate(([hh]) => window.__wr.standing(hh, true), [D.readings.find((r) => r.id === 'W_12m').value]);
  ok(st0.filter((x) => x.st === 'past').length === D.elements.filter((e) => e.min <= D.readings.find((r) => r.id === 'W_12m').value).length, w + ': held at the floors, the line passed is the floor');
  await at(0.5);
  // touching a lens reads its line and what it dates
  await p.evaluate(() => { window.__wr.rest('W_12m'); });
  const target = sky.L.find((l) => l.el === 'GrIS' && l.line === 'GrIS-3');
  await p.evaluate(([a]) => window.__wr.look(a, -0.08), [Math.atan2(target.x, target.z)]); await p.waitForTimeout(600);
  const xy = await p.evaluate(([x, y, z]) => window.__wr.project(x, y, z), [target.x, target.value, target.z]);
  const txt = xy ? await p.evaluate(([x, y]) => window.__wr.pickAt(x, y), xy) : null;
  ok(txt && txt.includes('line GrIS-3') && txt.includes('0.80 °C') && txt.includes('observed record') && txt.includes('a sign of it') && txt.includes('which it sets'), w + ': touching Greenland’s observed lens reads its line and what it dates (' + (txt || 'nothing').slice(0, 90) + '…)');
  // touching a ring's bright point reads its statement (the uncredited 1.35-1.4 of p. 137)
  { const g = (await p.evaluate(() => window.__wr.present())).find((r) => r.id === 'A6');
    await p.evaluate(([a]) => window.__wr.look(a, -0.02), [g.az]); await p.waitForTimeout(600);
    const gxy = await p.evaluate(([x, y, z]) => window.__wr.project(x, y, z), [Math.sin(g.az) * g.R, g.hi, Math.cos(g.az) * g.R]);
    const gt = gxy ? await p.evaluate(([x, y]) => window.__wr.pickAt(x, y), gxy) : null;
    ok(gt && gt.includes('p. 137') && gt.includes('1.35–1.40 °C') && gt.includes('credits no source'), w + ': touching a ring reads its statement (' + (gt || 'nothing').slice(0, 90) + '…)'); }
  // the table of readings, as the page wrote it
  for (const r of D.readings) {
    const row = p.locator(`#atreadings tr[data-r="${r.id}"]`);
    const got = { v: +(await row.locator('[data-k="v"]').textContent()), inside: parseInt(await row.locator('[data-k="inside"]').textContent(), 10),
      past: parseInt(await row.locator('[data-k="past"]').textContent(), 10), central: parseInt(await row.locator('[data-k="central"]').textContent(), 10) };
    const exp = { v: +r.value.toFixed(2), inside: D.elements.filter((e) => inside(e, r.value)).length, past: D.elements.filter((e) => past(e, r.value)).length, central: D.elements.filter((e) => pastC(e, r.value)).length };
    ok(JSON.stringify(got) === JSON.stringify(exp), w + ': ' + r.id + ' reads ' + JSON.stringify(got) + ' (data: ' + JSON.stringify(exp) + ')');
    const st = await p.evaluate(([hh]) => window.__wr.standing(hh, false), [r.value]);
    ok(st.filter((x) => x.st === 'inside').length === exp.inside && st.filter((x) => x.st === 'past').length === exp.past, w + ': ' + r.id + ', the sky stands where the table says');
    const ln = await p.evaluate(([hh]) => window.__wr.standing(hh, true), [r.value]);
    ok(ln.filter((x) => x.st === 'past').length === exp.central, w + ': ' + r.id + ', held to the line, ' + exp.central + ' central estimates passed');
  }
  ok((await p.locator('[data-k="c-seq"]').textContent()) === cseq && cseq.startsWith('0, 1, 1, 1, 4'), w + ": past the central estimate, lowest reading to highest: " + cseq + " (the Field's 0, 1, 4 at 1.06, 1.4, 1.55)");
  ok(parseInt(await p.locator('[data-k="rep-in-floor"]').textContent(), 10) === 7 && parseInt(await p.locator('[data-k="rep-in"]').textContent(), 10) === 5, w + ": at 1.40, inside 5, or 7 with the two ranges that begin there (the Field's boundary)");
  ok((await p.locator('#correction s').count()) === 1 && /Corrected, 5 December 2026/.test(await p.locator('#correction').textContent()) && /Corrected again, 17 December 2026/.test(await p.locator('#correction').textContent()), w + ': the earlier claims on observed records stay struck through and dated');
  ok((await p.locator('#check ~ ul.chk').count()) === 2 && (await p.locator('ul.chk li').count()) === 12, w + ': the check stands on the page: five held, seven corrected');
  for (const k of ['calls', 'calls1', 'crossing', 'crossed', 'maybe', 'notyet', 'pastcalls', 'on-range', 'on-state', 'on-ews', 'on-model', 'no-ground', 'r25', 'b26', 'obs', 'model', 'paleo']) {
    const t = await p.locator(`[data-k="${k}"]`).first().textContent();
    ok(parseInt(t, 10) === want[k], w + ': "' + k + '" on the page is ' + t + ', data ' + want[k]);
  }
  ok(await p.locator('#twelve tbody tr').count() === 12 && await p.locator('#calllist li').count() === 41 && (await p.locator('#callcount').textContent()) === '41', w + ': all twelve and all 41 passages stand in the text');
  for (const e of D.elements) {
    const t = await p.locator(`#twelve tr[data-e="${e.id}"] [data-k="range"]`).textContent();
    ok(t === e.min.toFixed(2) + '–' + e.max.toFixed(2), w + ': ' + e.id + ' range ' + t);
  }
  for (const c of D.calls) ok((await p.locator(`#calllist li[data-c="${c.id}"] q`).textContent()) === c.quote, w + ': ' + c.id + ' quoted as coded');
  // the lights come when their document speaks
  const lit = async (iso) => p.evaluate(([d]) => { window.__wr.at(d); return window.__wr.state().lit; }, [iso]);
  ok(await lit('2025-10-12') === 0, w + ': no light before 13 October 2025');
  ok(await lit('2025-10-13') === want.r25, w + ': the report’s ' + want.r25 + ' lights on 13 October 2025');
  ok(await lit('2026-11-13') === 41, w + ': all 41 after the briefing');
  ok(Math.abs(await p.evaluate(() => window.__wr.m12('2026-11-30')) - 1.5547) < 5e-4, w + ': twelve months to 30 November 2026, 1.555 on the page');
  await p.evaluate(() => { window.__wr.rest('W_12m'); window.__wr.look(2.3, -0.12); });
  await p.waitForTimeout(1500);
  const s = await p.evaluate(() => window.__wr.state());
  const threads = D.calls.filter((c) => c.grounds.state === 'yes' && !c.past).length;
  ok(s.threads === threads, w + ': ' + s.threads + ' calls tied to the ground (' + threads + ' name a change seen in the element; the one of the past lies there already)');
  ok(errs.length === 0, w + ': no page errors' + (errs.length ? ' (' + errs.join('; ') + ')' : ''));
  if (shot && w === 1100) {
    // the shot (state 4): from the twenty-year mean, looking up a little: the eight rings of the present overhead, the calls
    // inside them, the columns on the plain below; no panel open
    await p.evaluate(() => { document.querySelector('#call').hidden = true; window.__wr.line(0); window.__wr.place(0.5); window.__wr.rest('W_20y'); window.__wr.look(2.3, 0.2); });
    await p.waitForTimeout(4000); await p.screenshot({ path: shot, fullPage: true, timeout: 240000 });
  }
  if (process.env.WR_SHOT390 && w === 390) {
    // a look at the phone's stage, for the session only (not part of the record)
    await p.evaluate(() => { document.querySelector('#call').hidden = true; window.__wr.rest('W_12m'); window.__wr.look(1.31, -0.15); });
    await p.waitForTimeout(3000); await p.locator('#stage').screenshot({ path: process.env.WR_SHOT390, timeout: 120000 });
  }
  await p.close();
}
await b.close();
console.log(pass + ' checks passed' + (fails.length ? ', ' + fails.length + ' failed:\n  ' + fails.join('\n  ') : ''));
process.exit(fails.length ? 1 : 0);
