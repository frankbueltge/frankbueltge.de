// WITHIN RANGE: the page's figures, read from the page a visitor sees and held against data.js and the siblings' files.
// Usage (from this folder, with the folder served at http://localhost:8731/): node check.mjs [shot.png]
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire('/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const url = process.env.WR_URL || 'http://localhost:8731/index.html?still';
const shot = process.argv[2];
let pass = 0; const fails = [];
const ok = (c, what) => { if (c) pass++; else fails.push(what); };

const src = fs.readFileSync(new URL('./data.js', import.meta.url), 'utf8');
const D = JSON.parse(src.slice(src.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
const inside = (e, h) => h > e.min && h < e.max, past = (e, h) => h >= e.max, pastC = (e, h) => h >= e.central;
ok(D.elements.length === 12 && D.calls.length === 31, 'twelve elements and 31 passages in data.js');
const field = D.readings.filter((r) => r.id !== 'W_day');
ok(field.map((r) => r.value).join() === '1.06,1.4,1.41,1.47,1.55', "the Field's five readings: " + field.map((r) => r.value).join(', '));
// the Atelier's verdict across the five readings: open where a reading falls inside or past, false where every one is below
for (const e of D.elements) {
  const allBelow = field.every((r) => r.value <= e.min), allPast = field.every((r) => past(e, r.value));
  ok(e.settled === (allPast ? 'true' : allBelow ? 'false' : 'open'), e.id + ": the Atelier's verdict '" + e.settled + "' is where the five readings leave the range");
}
const crossing = D.calls.filter((c) => c.call !== 'no');
const want = {
  calls: 31, crossing: crossing.length,
  'on-range': crossing.filter((c) => c.grounds.range === 'yes').length, 'on-state': crossing.filter((c) => c.grounds.state === 'yes').length,
  'on-ews': crossing.filter((c) => c.grounds.ews === 'yes').length, 'no-ground': crossing.filter((c) => Object.values(c.grounds).every((v) => v === 'no')).length,
  r25: D.calls.filter((c) => c.doc === 'R25').length, b26: D.calls.filter((c) => c.doc === 'B26').length,
  obs: D.elements.filter((e) => e.basis.obs === 'yes').length, model: D.elements.filter((e) => e.basis.model === 'yes').length, paleo: D.elements.filter((e) => e.basis.paleo === 'yes').length,
};
ok(want.crossing === 30 && want['on-range'] === 21 && want['on-state'] === 9 && want['on-ews'] === 0 && want['no-ground'] === 5,
  "the Field's bulletin: of 30 calls, 21 on the range, 9 on a seen change, none on an early-warning signal, 5 on no ground (" + [want.crossing, want['on-range'], want['on-state'], want['on-ews'], want['no-ground']].join(', ') + ')');
ok(want.obs === 1, "the Field's state 1: 1 of 12 thresholds rests on an observed record of the element (corrected in state 2, kept struck through)");

// ---------- state 2: the lines behind each threshold, recounted here from the lenses and held against the Field's results ----------
const S2 = D.state2;
const cache = process.env.WR_CACHE || '/tmp/wrcache';
let RES = null; try { RES = JSON.parse(fs.readFileSync(cache + '/results104s2', 'utf8')); } catch { /* the Field's file is read when build.py has cached it */ }
const sup = S2.lenses.filter((x) => !x.later);
const outside = (e) => sup.filter((x) => x.el === e.id && (x.value < e.min - 1e-9 || x.value > e.max + 1e-9));
const per = Object.fromEntries(D.elements.map((e) => {
  const ls = sup.filter((x) => x.el === e.id), vals = ls.map((x) => x.value);
  return [e.id, { est: S2.per[e.id].estimates, cl: new Set(ls.map((x) => x.line)).size, num: ls.length, span: Math.min(...vals).toFixed(2) + '–' + Math.max(...vals).toFixed(2),
    out: outside(e).length, tied: S2.ties.filter((t) => t.el === e.id).length, cmp: { narrower: 'narrower', coincide: 'coincides', wider: 'wider' }[S2.per[e.id].am22_vs_listed] }];
}));
if (RES) {
  ok(RES.rows.every((r) => per[r.id].est === r.estimates && per[r.id].cl === r.clauses_with_value), "per element, estimates and lines with a number are the Field's results104s2.json");
  ok(RES.estimates_total === 116 && RES.clauses_with_value_total === 90, "the Field's totals: 116 estimates, 90 lines with a number");
  ok(RES.rows.every((r) => r.bounds.whole === S2.per[r.id].am22_vs_listed), "per element, the 2022 range against the numbers is the Field's comparison");
} else ok(false, "the Field's results104s2.json is in the build cache (" + cache + ')');
const want2 = {
  't-est': 116, 't-cl': 90, 't-num': sup.length, 't-later': S2.lenses.length - sup.length,
  't-out': D.elements.reduce((n, e) => n + outside(e).length, 0), 'c-narrower': 9, 'c-coincide': 2, 'c-wider': 1,
  't-ties': S2.ties.length, 't-tiedel': new Set(S2.ties.map((t) => t.el)).size, 'obs-in': 6, 'obs-c': 1, 'obs-in2': 6,
};
ok(sup.length === 149 && want2['t-later'] === 5 && want2['t-ties'] === 11, '149 numbers from the supplement, 5 later, 11 observed lines (data.js)');

const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of [[1100, 700], [390, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => window.__wr && window.__wr.path === 'webgl2'), w + ': the sky draws on WebGL2');
  ok(/^In progress · state 2 of 4 · 5 December 2026/.test(await p.locator('.wip').textContent()), w + ': in progress, state and date at the top');
  // state 2: the page's counts of what each range rests on
  for (const [k, v] of Object.entries(want2)) {
    const t = await p.locator(`[data-k="${k}"]`).first().textContent();
    ok(parseInt(t, 10) === v, w + ': "' + k + '" on the page is ' + t + ', recounted ' + v);
  }
  ok(Math.abs(parseFloat(await p.locator('[data-k="t-toptie"]').textContent()) - Math.max(...S2.ties.map((t) => t.top))) < 0.005, w + ': the highest column on the page is the highest observed line');
  for (const e of D.elements) {
    const row = p.locator(`#restson tr[data-e="${e.id}"]`), got = {};
    for (const k of ['est', 'cl', 'num', 'span', 'out', 'cmp', 'tied']) got[k] = (await row.locator(`[data-k="${k}"]`).textContent()).trim();
    const exp = per[e.id];
    ok(+got.est === exp.est && +got.cl === exp.cl && +got.num === exp.num && got.span === exp.span && +got.out === exp.out && got.cmp === exp.cmp && +got.tied === exp.tied,
      w + ': ' + e.id + ' rests on ' + JSON.stringify(got) + ' (recounted ' + JSON.stringify(exp) + ')');
  }
  // the sky holds every number at its height, in its element's twelfth, and every observed line as a column no higher than its number or bound
  const sky = await p.evaluate(() => ({ L: window.__wr.lenses(), T: window.__wr.ties(), S: window.__wr.sectors() }));
  ok(sky.L.length === S2.lenses.length, w + ': ' + sky.L.length + ' lenses in the sky');
  const secAz = Object.fromEntries(sky.S.map((x) => [x.id, x.az]));
  const angd = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  ok(sky.L.every((l, i) => Math.abs(l.value - S2.lenses[i].value) < 1e-9 && l.el === S2.lenses[i].el && angd(l.az, secAz[l.el]) < Math.PI / 12), w + ': every lens at its number, in its element’s twelfth of the sky');
  ok(sky.T.length === 11 && sky.T.every((t, i) => t.top === S2.ties[i].top && angd(Math.atan2(t.x, t.z), secAz[t.el]) < Math.PI / 12), w + ': eleven columns, each in its element’s twelfth, each up to its number or bound');
  // touching a lens reads its line
  await p.evaluate(() => { window.__wr.rest('W_12m'); });
  const target = sky.L.find((l) => l.el === 'GrIS' && l.line === 'G3');
  const az = Math.atan2(target.x, target.z);
  await p.evaluate(([a]) => window.__wr.look(a, -0.08), [az]); await p.waitForTimeout(600);
  const xy = await p.evaluate(([x, y, z]) => window.__wr.project(x, y, z), [target.x, target.value, target.z]);
  const txt = xy ? await p.evaluate(([x, y]) => window.__wr.pickAt(x, y), xy) : null;
  ok(txt && txt.includes('line G3') && txt.includes('0.80 °C') && txt.includes('observed record'), w + ': touching Greenland’s observed lens reads its line (' + (txt || 'nothing').slice(0, 90) + '…)');
  // the table of readings, as the page wrote it
  for (const r of D.readings) {
    const row = p.locator(`#atreadings tr[data-r="${r.id}"]`);
    const got = { v: +(await row.locator('[data-k="v"]').textContent()), inside: parseInt(await row.locator('[data-k="inside"]').textContent(), 10),
      past: parseInt(await row.locator('[data-k="past"]').textContent(), 10), central: parseInt(await row.locator('[data-k="central"]').textContent(), 10) };
    const exp = { v: +r.value.toFixed(2), inside: D.elements.filter((e) => inside(e, r.value)).length, past: D.elements.filter((e) => past(e, r.value)).length, central: D.elements.filter((e) => pastC(e, r.value)).length };
    ok(JSON.stringify(got) === JSON.stringify(exp), w + ': ' + r.id + ' reads ' + JSON.stringify(got) + ' (data: ' + JSON.stringify(exp) + ')');
    // the sky's own reckoning at that height agrees with the text
    const st = await p.evaluate(([hh]) => window.__wr.standing(hh, false), [r.value]);
    ok(st.filter((x) => x.st === 'inside').length === exp.inside && st.filter((x) => x.st === 'past').length === exp.past, w + ': ' + r.id + ', the sky stands where the table says');
    const ln = await p.evaluate(([hh]) => window.__wr.standing(hh, true), [r.value]);
    ok(ln.filter((x) => x.st === 'past').length === exp.central, w + ': ' + r.id + ', held to the line, ' + exp.central + ' central estimates passed');
  }
  ok((await p.locator('[data-k="c-seq"]').textContent()) === '0, 1, 1, 1, 4, 6', w + ": past the central estimate, lowest reading to highest: 0, 1, 1, 1, 4, 6 (the Field's 0, 1, 4 at 1.06, 1.4, 1.55)");
  ok((await p.locator('#correction s').count()) === 1 && /Corrected, 5 December 2026/.test(await p.locator('#correction').textContent()), w + ': the state-1 claim on observed records is struck through and marked corrected, dated');
  for (const k of ['calls', 'crossing', 'on-range', 'on-state', 'on-ews', 'no-ground', 'r25', 'b26', 'obs', 'model', 'paleo']) {
    const t = await p.locator(`[data-k="${k}"]`).first().textContent();
    ok(parseInt(t, 10) === want[k], w + ': "' + k + '" on the page is ' + t + ', data ' + want[k]);
  }
  ok(await p.locator('#twelve tbody tr').count() === 12 && await p.locator('#calllist li').count() === 31, w + ': all twelve and all 31 passages stand in the text');
  for (const e of D.elements) {
    const t = await p.locator(`#twelve tr[data-e="${e.id}"] [data-k="range"]`).textContent();
    ok(t === e.min.toFixed(2) + '–' + e.max.toFixed(2), w + ': ' + e.id + ' range ' + t);
  }
  for (const c of D.calls) ok((await p.locator(`#calllist li[data-c="${c.id}"] q`).textContent()) === c.quote, w + ': ' + c.id + ' quoted as coded');
  // the lights come when their document speaks
  const lit = async (iso) => p.evaluate(([d]) => { window.__wr.at(d); return window.__wr.state().lit; }, [iso]);
  ok(await lit('2025-10-12') === 0, w + ': no light before 13 October 2025');
  ok(await lit('2025-10-13') === want.r25, w + ': the report’s ' + want.r25 + ' lights on 13 October 2025');
  ok(await lit('2026-11-13') === 31, w + ': all 31 after the briefing');
  // the ride: the page's twelve-month mean at 30 November 2026 is the Field's 1.55
  ok(Math.abs(await p.evaluate(() => window.__wr.m12('2026-11-30')) - 1.5547) < 5e-4, w + ': twelve months to 30 November 2026, 1.555 on the page');
  await p.evaluate(() => { window.__wr.rest('W_12m'); window.__wr.look(2.3, -0.12); });
  await p.waitForTimeout(1500);
  const s = await p.evaluate(() => window.__wr.state());
  ok(s.threads === want['on-state'] + D.calls.filter((c) => c.call === 'no' && c.grounds.state === 'yes').length, w + ': ' + s.threads + ' calls tied to the ground');
  ok(errs.length === 0, w + ': no page errors' + (errs.length ? ' (' + errs.join('; ') + ')' : ''));
  if (shot && w === 1100) {
    // the shot (state 2): at the twelve months to November 2026, looking towards Greenland and West Antarctica, a little down:
    // the lenses of their numbers, the calls at 1.4 and the columns of their observed lines
    await p.evaluate(() => { window.__wr.rest('W_12m'); window.__wr.look(1.6, -0.28); });
    await p.waitForTimeout(4000); await p.screenshot({ path: shot, fullPage: true, timeout: 180000 });
  }
  await p.close();
}
await b.close();
console.log(pass + ' checks passed' + (fails.length ? ', ' + fails.length + ' failed:\n  ' + fails.join('\n  ') : ''));
process.exit(fails.length ? 1 : 0);
