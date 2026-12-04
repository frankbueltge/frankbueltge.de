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
ok(want.obs === 1, "the Field's bulletin: 1 of 12 thresholds rests on an observed record of the element");

const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of [[1100, 700], [390, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => window.__wr && window.__wr.path === 'webgl2'), w + ': the sky draws on WebGL2');
  ok(/^In progress · state 1 of 4 · 4 December 2026/.test(await p.locator('.wip').textContent()), w + ': in progress, state and date at the top');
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
    // the shot: the sky as a visitor first meets it, in 1941, looking up from below the decks
    await p.evaluate(() => { window.__wr.at('1941-03-01'); window.__wr.look(2.3, 0.32); });
    await p.waitForTimeout(1500); await p.screenshot({ path: shot, fullPage: true });
  }
  await p.close();
}
await b.close();
console.log(pass + ' checks passed' + (fails.length ? ', ' + fails.length + ' failed:\n  ' + fails.join('\n  ') : ''));
process.exit(fails.length ? 1 : 0);
