// SKIN DEEP — the check: every figure the page shows is read from the page a visitor sees, at 1100 and 390 px, and held
// against the files it comes from: the Field's results107, 108 and 109 and pixels107, the Atelier's Whose Call, each at a
// pinned commit and hash. The floor is measured on the drawing, from straight above, and held against the reading.
// Run: node check.mjs   (needs playwright; serves this folder itself; the two widths run side by side)
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path'; import crypto from 'crypto';
const require = createRequire('/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const HERE = path.dirname(new URL(import.meta.url).pathname);
const GH = 'https://raw.githubusercontent.com/frankbueltge/';
const FIELD = (c) => `${GH}field-research/${c}/artifacts/cycle-022/the-sign-and-the-loss/`;
const PINS = {
  r107: [FIELD('a4e1eb8d4c16495082d732cb8b714f307b632b4a') + 'results107.json', '67d5722796150f1dfe43753d0539567d2554abf701b1d58a36d41acc7f034005'],
  r108: [FIELD('47bdc284f3bac107e924dfd754f3381d49d5ba3b') + 'results108.json', '0a1f1a6285d2afdeb59b3e2562c36bed5a2eccaaf68370abc5b900c72a168d09'],
  r109: [FIELD('9ba60d82226ae6ef7b28f26f4b01d94d495c5b98') + 'results109.json', 'd3b10f50ec1468548e175d775f751fcfeedd36a27b11f63777211b628c0ce588'],
  work: [GH + 'ulysses/d5942f7f0ef2ff79dacccf3578e40bca32df8827/artifacts/cycle-022/whose-call/data/work.json', '93360824f364aac70c75167489e18b1bc7f2929e40e8ae0468ac5fefb7c74c96'],
};
const PIX_SHA = 'e25e0f5bdce5db2ba802eab421067aa57f59c93b292f734714c9531b4dac6c7c';

let pass = 0, fail = 0; const fails = [], measured = {};
const ok = (cond, what) => { if (cond) pass++; else { fail++; fails.push(what); } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const F = {};
await Promise.all(Object.entries(PINS).map(async ([k, [url, want]]) => { const b = Buffer.from(await (await fetch(url)).arrayBuffer()); ok(sha(b) === want, k + ' is the pinned file'); F[k] = JSON.parse(b.toString()); }));
const { r107: res, r108, r109, work } = F;
const pixRaw = fs.readFileSync(path.join(HERE, 'pixels.js')); ok(sha(pixRaw) === PIX_SHA, 'pixels.js is the Field\'s pixels107.js byte for byte');
const P = JSON.parse(pixRaw.toString().slice(pixRaw.indexOf('=') + 1).trim().replace(/;$/, ''));
const BITS = Object.fromEntries(Object.entries(P.bits).map(([y, b]) => [y, Buffer.from(b, 'base64')]));
const bit = (y, i) => (BITS[y][i >> 3] >> (7 - (i & 7))) & 1;
const dataRaw = fs.readFileSync(path.join(HERE, 'data.js')).toString();
const B = JSON.parse(dataRaw.slice(dataRaw.indexOf('=') + 1).trim().replace(/;$/, '')).below;
const byYear = Object.fromEntries(res.years.map((y) => [y.year, y])), secs = Object.fromEntries(r108.aims.sectors.map((x) => [x.code, x]));
const stress = Object.fromEntries(r109.sectors.map((x) => [x.code, Object.fromEntries(x.stress.map((a) => [a[0], a[1]]))]));
const C14 = r108.records.find((r) => r.id === 'C14'), WANT_CALLS = [...work.calls.filter((c) => !c.context), work.ruling];

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const server = http.createServer((q, r) => { const f = path.join(HERE, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(HERE) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((go) => server.listen(0, go));
const url = `http://localhost:${server.address().port}/index.html`;
const READ = { gistemp: 'gistemp_vs_1880_1900', era5: 'era5_vs_1850_1900', t20: 'gistemp_trailing20', t30: 'gistemp_trailing30' };
const num = (s) => Number(String(s).replace(/−/g, '-').replace(/,/g, '').replace(/[^0-9.+\-].*$/, ''));
const gb = (x) => x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const r1 = (x) => Number(x.toFixed(1));

async function run([W, H]) {
  const t0 = Date.now(), lap = (w) => process.env.LAPS && console.error(tag, w, Date.now() - t0);
  const tag = `@${W}`, browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.__skin);
  await page.evaluate(() => { window.__skinStop = true; }); await page.waitForTimeout(500);
  ok(/In progress: state 3 of 4 · session 280 · 22 December 2026/.test(await page.textContent('#wip')), 'face says in progress ' + tag);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nothing wider than the window ' + tag);

  // ---- above: every year on every reading, as the visitor reads it under the planet ----
  const rows = await page.evaluate((keys) => { const s = window.__skin, g = (id) => document.getElementById(id), out = []; s.noDraw = true; s.playing = false;
    for (const r of keys) { document.querySelector(`#readings button[data-r="${r}"]`).click();
      for (let y = 1986; y <= 2026; y++) { s.yearF = y + 0.38; window.__skinFrame(1e5 + y);
        out.push({ r, y, share: g('share').textContent, sv: g('share').dataset.v, hit: g('hit').dataset.v, ht: g('hit').textContent, rd: g('reading').dataset.v, rt: g('reading').textContent, f: g('first12').dataset.v, year: g('year').textContent }); } }
    return out; }, Object.keys(READ));
  for (const g of rows) { const { r, y } = g, fy = byYear[y].ge4;
    if (r === 'gistemp') {
      ok(Number(g.hit) === fy.hit && g.ht.replace(/,/g, '') === String(fy.hit), `cells ${y} ${tag}: page ${g.hit}, Field ${fy.hit}`);
      ok(Math.abs(Number(g.sv) - fy.share) < 0.006 && g.share === (100 * fy.hit / fy.pixels).toFixed(1) + ' %', `share ${y} ${tag}: ${g.share}`);
      ok(g.year.startsWith(String(y)), `year ${y} ${tag}`); }
    const want = res.warming[READ[r]][String(y)];
    if (want === undefined) ok(g.rd === '' && /no annual reading/.test(g.rt), `reading ${r} ${y} absent ${tag}`);
    else ok(Number(g.rd) === want, `reading ${r} ${y} ${tag}: page ${g.rd}, Field ${want}`);
    if (y === 2016) { const c = res.crossing_1p2[READ[r]]; ok(g.f === (c === null ? 'none' : c), `first 1.2 ${r} ${tag}: page ${g.f}, Field ${c}`); } }

  lap('above');
  // ---- under the surface: the three lines, for every sector and every year, without drawing ----
  const line = (jobs) => page.evaluate((jobs) => { const s = window.__skin, C = window.__skinCounts, g = (id) => document.getElementById(id), P = window.PIX107; s.noDraw = true; s.playing = false; s.snap = true; let t = 4e5;
    return jobs.map(([place, y]) => { const i = typeof place === 'number' ? place : C.PLACES[place](); s.target = i; s.fly = null; s.lastTarget = -2; s.lastHud = -1; s.sink = 0;
      s.lat = 89.975 - 0.05 * P.row[i]; s.lon = -179.975 + 0.05 * P.col[i]; s.z = s.zT = 1000; s.yearF = y; window.__skinFrame(t += 16); window.__skinFrame(t += 16); if (s.fall) s.fall.t = 1e3; s.lastHud = -1; window.__skinFrame(t += 16);
      const u = g('under'); return { i, y, kind: u.dataset.kind, c: u.dataset.c, ry: u.dataset.y, sec: u.dataset.sector, txt: u.textContent, on: u.classList.contains('on'), up: g('above').textContent, upv: g('above').dataset.v, down: g('below').textContent, f: C.floorOf(i), depth: g('depthlabel').textContent, stage: g('stage').classList.contains('under') }; }); }, jobs);
  for (const sec of B.sectors) {
    const S = secs[sec.code], cell = sec.cells[Math.floor(sec.cells.length / 2)], got = await line(Array.from({ length: 41 }, (_, k) => [cell, 1986 + k + 0.4]));
    ok(JSON.stringify([sec.years, sec.cover, sec.ci]) === JSON.stringify([S.years, S.cover, S.ci]), `the record carried is the Field's ${sec.code}`);
    for (let y = 1986; y <= 2026; y++) { const g = got[y - 1986], exact = 100 * sec.cells.reduce((a, i) => a + bit(y, i), 0) / sec.cells.length, heat = Number(g.upv); // counted again from the cells
      ok(g.kind === 'sector' && g.sec === sec.code && g.f === sec.code && g.stage && g.on, `floor kind ${sec.code} ${y} ${tag}`);
      ok(Math.abs(heat - exact) < 0.0501 && Math.abs(heat - stress[sec.code][y]) < 0.051 && g.up.startsWith(gb(heat) + ' %') && g.up.includes(sec.name) && g.up.endsWith(String(y)), `heat above ${sec.code} ${y} ${tag}: page ${g.up}, Field ${stress[sec.code][y]}`);
      const k = S.years.indexOf(y), last = S.years.filter((v) => v < y).pop();
      if (k >= 0) ok(Number(g.c) === S.cover[k] && Number(g.ry) === y && g.down.startsWith(gb(S.cover[k]) + ' %') && g.txt.startsWith(`Report year ${y}.`) && g.txt.includes(`between ${gb(S.ci[k][0])} and ${gb(S.ci[k][1])} %`), `coral below ${sec.code} ${y} ${tag}: ${g.down} ${g.txt.slice(0, 90)}`);
      else if (last) { const j = S.years.indexOf(last); ok(Number(g.c) === S.cover[j] && Number(g.ry) === last && g.txt.startsWith(`Not surveyed in report year ${y}; the last reading, ${last}.`), `unsurveyed year said ${sec.code} ${y} ${tag}: ${g.txt.slice(0, 90)}`); }
      else ok(g.c === '' && g.down === 'no reading yet', `no reading yet ${sec.code} ${y} ${tag}`); }
    if (S.years.includes(2027)) { const [g] = await line([[cell, 2026.95]]); ok(Number(g.ry) === 2027, `newest report year at the clock's end ${sec.code} ${tag}`); }
  }
  { const [a, b, c, d, e, f] = await line([['galapagos', 1987.4], ['galapagos', 2013.4], [B.galapagos.darwin[0], 1987.4], [B.galapagos.darwin[0], 2012.4], ['none', 2016.4], ['counted', 2024.4]]);
    ok(a.kind === 'gal' && a.down.startsWith('1 to 5 % of the corals left alive') && /bone still stands/.test(a.txt), 'the Galápagos, before it wore down ' + tag);
    ok(b.kind === 'gal' && /rubble and sand in less than a decade/.test(b.txt) && /all but one, at Darwin Island/.test(b.txt), 'the Galápagos, after ' + tag);
    ok(c.kind === 'darwin' && !/came back/.test(c.txt), 'Darwin before 2007 ' + tag); ok(d.kind === 'darwin' && d.down.startsWith('21.1 % under living coral in 2007') && /came back/.test(d.txt), 'Darwin after 2007 ' + tag);
    ok([a, b, d, e].every((g) => g.up.startsWith(bit(Math.floor(g.y), g.i) ? 'this reef cell at bleaching level' : 'this reef cell below bleaching level')), 'a single cell\'s own state above ' + tag);
    ok(e.kind === 'none' && e.f === null && e.down === 'no yearly reading of the coral in this work' && /work’s rule/.test(e.txt) && /21 % in 2010 and 31 % in 2018/.test(e.txt), 'the reef without a reading ' + tag);
    ok(f.sec === 'PO' && /^9 m below/.test(f.depth) && /^20 m below|^2[01] m below/.test(e.depth), `the buttons go where they say ${tag}: ${f.depth}, ${e.depth}`); }

  lap('lines');
  // ---- the floor itself, seen from straight above: the share that lives is the reading ----
  const survey = (place, y) => page.evaluate(([place, y]) => { const s = window.__skin, C = window.__skinCounts, P = window.PIX107, i = typeof place === 'number' ? place : C.PLACES[place](); s.noDraw = false; s.scaleLock = 0.2; s.snap = true; s.playing = false;
    s.target = i; s.fly = null; s.lastTarget = -2; s.lat = 89.975 - 0.05 * P.row[i]; s.lon = -179.975 + 0.05 * P.col[i]; s.z = s.zT = 1000; s.yearF = y; const cv = document.getElementById('gl'); cv.style.width = '110px'; cv.style.height = '76px'; // the survey draws its own 1,024-pixel plan of the floor; the picture need not be large
    window.__skinFrame(8e5 + y); const v = C.survey(); s.noDraw = true; cv.style.width = cv.style.height = ''; return v; }, [place, y]);
  const pick = (code) => { const c = B.sectors.find((x) => x.code === code).cells; return c[Math.floor(c.length / 2)]; };
  const spots = [['PO', 1993], ['PO', 2009], ['PO', 2016], ['PO', 2024], ['CL', 2017], ['CG', 2024], ['IN', 2012], ['CB', 1988], ['CB', 2011]].filter(([c, y]) => secs[c].years.includes(y));
  for (const [code, y] of spots) { const v = await survey(pick(code), y + 0.4), want = secs[code].cover[secs[code].years.indexOf(y)]; measured[`${code} ${y} ${tag}`] = [r1(100 * v.alive), r1(want)];
    ok(Math.abs(100 * v.alive - want) < 0.5, `floor ${code} ${y} ${tag}: drawn alive ${(100 * v.alive).toFixed(2)} %, read ${want.toFixed(2)} %`); ok(v.bone === 0, `no bone where none is on record ${code} ${y} ${tag}`); }
  { const v = await survey('galapagos', 1986.4), sh = 100 * v.n_alive / (v.n_alive + v.n_bone); measured['Galápagos, colonies alive ' + tag] = [r1(sh), '1 to 5']; ok(sh >= 1 && sh <= 5.05 && v.bone > 0.5, `the Galápagos in 1986: ${sh.toFixed(1)} % of the colonies alive, bone over ${(100 * v.bone).toFixed(0)} % ${tag}`);
    const d = await survey(B.galapagos.darwin[0], 2012.4); measured['Darwin 2012 ' + tag] = [r1(100 * d.alive), 21.1]; ok(Math.abs(100 * d.alive - 21.1) < 1.5 && d.bone > 0.3, `Darwin: alive ${(100 * d.alive).toFixed(1)} % of the floor ${tag}`); }

  lap('survey');
  // ---- the picture: the light is the heat, and where nothing is read there is no floor ----
  const look = (place, y, pitch, sink) => page.evaluate(([place, y, pitch, sink]) => { const s = window.__skin, C = window.__skinCounts, P = window.PIX107, i = C.PLACES[place](); s.noDraw = true; s.snap = true; s.scaleLock = 0.5; s.pitchLock = pitch; s.playing = false; s.turn = 0;
    s.target = i; s.fly = null; s.lastTarget = -2; s.lat = 89.975 - 0.05 * P.row[i]; s.lon = -179.975 + 0.05 * P.col[i]; s.z = s.zT = 1000; s.sink = sink || 0; s.yearF = y; window.__skinFrame(9e5); if (s.fall) s.fall.t = 1e3; s.noDraw = false; window.__skinFrame(9e5 + 16); s.noDraw = true;
    const c = document.getElementById('gl'), g = c.getContext('webgl2'), a = new Uint8Array(c.width * c.height * 4); g.readPixels(0, 0, c.width, c.height, g.RGBA, g.UNSIGNED_BYTE, a);
    let R = 0, G = 0, Bl = 0, up = 0, lo = 0; const half = a.length / 2; for (let k = 0; k < a.length; k += 4) { R += a[k]; G += a[k + 1]; Bl += a[k + 2]; const v = a[k] + a[k + 1] + a[k + 2]; if (k < half) lo += v; else up += v; } const n = a.length / 4; s.pitchLock = null;
    return { r: R / n, g: G / n, b: Bl / n, up: up / (n / 2), lo: lo / (n / 2) }; }, [place, y, pitch, sink]);
  { const hot = await look('counted', 2024.38, null), cold = await look('counted', 2009.38, null), up = await look('counted', 2024.38, 90), none = await look('none', 2016.38, null, 8);
    ok(hot.r > 2 * hot.b, `2024 over Pompey: amber light ${tag}: ${JSON.stringify(hot)}`); ok(cold.b > 1.15 * cold.r, `2009 over Pompey: cold light ${tag}: ${JSON.stringify(cold)}`);
    ok(up.r > up.b && up.up + up.lo > 40, `the window overhead is lit ${tag}`); ok(none.up > 60, `the water without a floor is lit, not blank ${tag}: ${JSON.stringify(none)}`); }

  lap('picture');
  // ---- the calls: on their days they fall, in the words the Atelier checked, and land ----
  ok(B.calls.length === WANT_CALLS.length && B.calls.every((c, i) => c.id === WANT_CALLS[i].id && c.said === WANT_CALLS[i].said), 'ten lines, in the Atelier\'s order ' + tag);
  for (const c of B.calls) {
    const w = WANT_CALLS.find((x) => x.id === c.id), [Y, M, D] = c.said.split('-').map(Number), yr = c.precision === 'year';
    const at = yr ? Y + 0.5 : Y + (Date.UTC(Y, M - 1, D) - Date.UTC(Y, 0, 1)) / 864e5 / ((Date.UTC(Y + 1, 0, 1) - Date.UTC(Y, 0, 1)) / 864e5);
    const g = await page.evaluate(([at]) => { const s = window.__skin; s.noDraw = true; s.playing = false; s.yearF = at - 0.004; window.__skinFrame(5e5); const before = document.querySelector('#calls .call')?.dataset.id;
      s.yearF = at + 0.001; let t = 6e5; for (let i = 0; i < 20; i++) window.__skinFrame(t += 100); const e = document.querySelector('#calls .call'); if (!e) return null; const mid = Number(e.dataset.p); const note = document.getElementById('under').classList.contains('on');
      for (let i = 0; i < 100; i++) window.__skinFrame(t += 100); return { before, id: e.dataset.id, q: e.querySelector('.q').textContent, w: e.querySelector('.w').textContent, mid, end: Number(e.dataset.p), note }; }, [at]);
    ok(g && g.id === c.id && g.before !== c.id, `call ${c.id} falls on its day and not before ${tag}`);
    ok(g && w.quotes.some((x) => x.text === c.text) && g.q === '“' + c.text + '”', `call ${c.id}: the Atelier's words ${tag}`);
    const day = yr ? String(Y) : new Date(c.said + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    ok(g && g.w === w.who_long + ', ' + day, `call ${c.id}: whose and when ${tag}: ${g && g.w}`);
    ok(g && g.mid > 0.1 && g.mid < 0.9 && g.end === 1 && !g.note, `call ${c.id} falls and lands ${tag}`);
  }
  const list = await page.$$eval('#calllist li', (x) => x.map((e) => [e.dataset.id, e.textContent]));
  ok(list.length === 10 && list.every(([id, t]) => { const c = B.calls.find((x) => x.id === id); return t.includes(c.text) && t.includes(c.checked); }), 'the calls are listed in the text ' + tag);

  lap('calls');
  // ---- the text: every figure as the files give it ----
  const k = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-k]')].map((e) => [e.dataset.k, e.textContent.trim()]))), seen = new Set();
  const T = (key, want) => { seen.add(key); ok(typeof want === 'number' ? num(k[key]) === want : k[key] === want, `text ${key} ${tag}: ${k[key]}, not ${want}`); };
  const cov = (c, y) => r1(secs[c].cover[secs[c].years.indexOf(y)]), nSec = B.sectors.reduce((a, x) => a + x.cells.length, 0), sl = r109.sign_loss, shares = res.years.filter((y) => y.year <= 2025).map((y) => [y.year, y.ge4.share]);
  T('n', res.years[0].ge4.pixels); T('mask', res.reef_pixels); T('fifth', shares.find(([, s]) => s >= 20)[0]); T('majority', shares.find(([, s]) => s > 50)[0]); T('record', shares.reduce((a, b) => (b[1] > a[1] ? b : a))[0]);
  for (const y of [1998, 2010, 2016, 2024, 2026]) T('s' + y, r1(100 * byYear[y].ge4.hit / byYear[y].ge4.pixels));
  T('ever2025', r1(res.cumulative.find((c) => c.year === 2025).ever_ge4)); T('never', res.never_ge4_1986_2025); T('gcbe4', res.windows['gcbe4_2023-01_to_2025-09'].ge4.share); ok(res.noaa.gcbe4 === 84.4, 'NOAA 84.4 as the Field quotes it');
  for (const r of Object.keys(READ)) { T(`w-${r}-2016`, Number(res.warming[READ[r]]['2016'].toFixed(2))); const c = res.crossing_1p2[READ[r]]; seen.add('f-' + r); ok(c === null ? /^not by 2025/.test(k['f-' + r]) : num(k['f-' + r]) === Number(c), `text first 1.2 ${r} ${tag}`); }
  for (const r of ['t20', 't30']) T(`w-${r}-2025`, Number(res.warming[READ[r]]['2025'].toFixed(2)));
  T('heat-n', r109.sectors.length * 41); T('aims-cells', nSec); T('worst-name', r108.aims.worst.name); T('worst-loss', r108.aims.worst.loss); T('worst-from', r108.aims.worst.from); T('worst-to', r108.aims.worst.to);
  T('below-clear', r109.below_half.clearly.map((c) => secs[c].name).join(' and ')); T('below-est', ['none', 'one', 'two', 'three', 'four'][r109.below_half['on the estimate'].length]); ok(r108.aims.sectors.every((x) => x.worst_fall.loss < 90), 'no sector fell by 90 %');
  T('po-heat-2009', r1(stress.PO[2009])); T('po-heat-2024', r1(stress.PO[2024])); T('po-cover-2009', cov('PO', 2009)); T('po-cover-2024', cov('PO', 2024)); T('po-cover-2025', cov('PO', 2025));
  T('rho', Number(sl.rho4.toFixed(2))); T('rho-lo', Number(sl.ci4[0].toFixed(2))); T('rho-hi', Number((sl.ci4[1] + 1e-9).toFixed(2))); T('rho-n', sl.n); { const h = sl.years_hot.find((x) => x.y === 2024); T('fell-2024', h.fell); ok(h.sectors_hot === 11, 'all eleven sectors hot in 2024'); }
  T('n-records', r109.records.length); ok(r109.events_ge90.length === 1 && r109.events_ge90[0] === 'GAL', 'one event of the defined size');
  T('gal-quote', C14.quote); T('gal-lo', 95); T('gal-hi', 99); ok(/95[–-]99%/.test(C14.quote), '95 to 99 is in the quotation'); T('gal-cells', B.galapagos.cells.length - B.galapagos.darwin.length); T('dar-cells', B.galapagos.darwin.length);
  T('dar-cover', B.galapagos.after.darwin.cover); ok(B.galapagos.after.darwin.text.includes('21.1 % in 2007'), 'Darwin 21.1 % is in the quotation'); T('gone-by', B.galapagos.after.gone_by);
  T('world-loss', r108.records.find((r) => r.id === 'C01').loss); T('world-2024', r109.world.to_2024); T('rl-lo', r109.reef_area.assessed.low); T('rl-hi', r109.reef_area.assessed.high);
  T('none-cells', res.years[0].ge4.pixels - nSec - B.galapagos.cells.length); T('ra-2010', 21); T('ra-2018', 31); T('n-calls', 'nine'); ok(B.calls.filter((c) => c.kind === 'call').length === 9, 'nine calls');
  ok(Object.keys(k).every((x) => seen.has(x)), `every marked figure is checked ${tag}: ${Object.keys(k).filter((x) => !seen.has(x))}`);
  const txt = await page.evaluate(() => { const p = document.getElementById('panel').cloneNode(true); p.querySelector('#found').remove(); return p.textContent; }); ok(!/divers|every colony|thirty metres down|no count reaches/i.test(txt), 'the corrected wording is gone ' + tag);

  await page.click('#snd'); await page.waitForTimeout(300); ok(errs.length === 0, `no errors ${tag}: ${errs.slice(0, 3).join(' | ')}`);
  await browser.close();
}
await Promise.all([[1100, 760], [390, 800]].map(run)); server.close();
console.log(JSON.stringify({ checks: pass + fail, failed: fail, fails: fails.slice(0, 25), measured }, null, 1));
fs.writeFileSync(path.join(HERE, 'check', 'last-run.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), checks: pass + fail, failed: fail, fails, floor_drawn_alive_against_reading: measured }, null, 1) + '\n');
process.exit(fail ? 1 : 0);
