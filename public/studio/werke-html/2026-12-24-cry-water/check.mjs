// CRY WATER — the check: what the page says is read from the page a visitor sees, at 1100 and at 390 px, and held against the
// files it comes from: the measured record in data.js, the Field's study 111 at a pinned commit and hash, the Studio's own
// 1,200 made oceans in reference.json. The counts of a visit are recounted here from the answers its posts gave; the stop of
// December 2009 is measured on the picture. Run: node check.mjs   (needs playwright; serves this folder itself; about 80 s)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import crypto from 'node:crypto';
const require = createRequire(import.meta.url), HERE = path.dirname(new URL(import.meta.url).pathname);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/node_modules/')('playwright')); }
const FIELD = 'https://raw.githubusercontent.com/frankbueltge/field-research/138c69f3e1113a941bfbc7c2d1353514372602e3/artifacts/cycle-023/with-no-change-coming/';
const PINS = { results: ['results111.json', 'a57fe027754388f4366ac404128bbc44899d7e57ddf0f7d869e69802f9b9541d'], monthly: ['data111/rapid-monthly.json', '698642402aa98d7c4b595dd740eb6a687a304a1557a6adac2c25c91a5fd3e62d'] };

let pass = 0; const fails = [], measured = {};
const ok = (cond, what) => { if (cond) pass++; else fails.push(what); };
const near = (a, b, e) => Math.abs(a - b) <= e;
const F = {};
await Promise.all(Object.entries(PINS).map(async ([k, [f, want]]) => { const b = Buffer.from(await (await fetch(FIELD + f)).arrayBuffer()); ok(crypto.createHash('sha256').update(b).digest('hex') === want, f + ' is the pinned file'); F[k] = JSON.parse(b.toString()); }));
const raw = fs.readFileSync(path.join(HERE, 'data.js'), 'utf8'), D = JSON.parse(raw.slice(raw.indexOf('=', raw.indexOf('CRYDATA')) + 1).trim().replace(/;$/, ''));
const R = JSON.parse(fs.readFileSync(path.join(HERE, 'reference.json'))).worlds;

/* ---- the measured record, counted again from its half-days ---- */
const T0 = Date.UTC(2004, 3, 1), half = (s) => { const b = Buffer.from(s, 'base64'); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const moc = half(D.moc), wind = half(D.wind), at = (i) => new Date(T0 + (D.first_day + i / 2) * 864e5), stops = [], months = {};
let sum = 0, n = 0, last = 0;
moc.forEach((v, i) => {
  if (v === -32768) return; sum += v / 100; n++; last = i;
  const t = at(i), m = t.toISOString().slice(0, 7); (months[m] ||= []).push(v / 100);
  if (v <= 0) { const s = stops.at(-1); if (s && s.to === i - 1) { s.to = i; s.low = Math.min(s.low, v / 100); s.wind = Math.min(s.wind, wind[i] / 100); } else stops.push({ from: i, to: i, low: v / 100, wind: wind[i] / 100 }); }
});
const day = (i) => at(i).toISOString().slice(0, 13);
measured.record = { mean: +(sum / n).toFixed(3), last: day(last), stops: stops.map((s) => ({ from: day(s.from), to: day(s.to), days: (s.to - s.from + 1) / 2, low: s.low, wind: s.wind })) };
ok((sum / n).toFixed(1) === '17.0', 'the mean is 17.0'); ok(at(last).toISOString().startsWith('2024-03-22'), 'the open record ends on 22 March 2024');
ok(stops.length === 3, 'three stops'); ok(stops[0].low < 0 && (stops[0].to - stops[0].from + 1) / 2 === 5.5, 'the stop of December 2009 lasts five and a half days');
ok(stops[0].wind < -10 && stops[2].wind < -10 && stops[1].wind > -10, 'the wind is below minus ten in the first and the third stop only');
const own = Object.keys(months).sort().slice(0, 240).map((m) => months[m].reduce((a, b) => a + b) / months[m].length);
measured.monthly_against_field = Math.max(...F.monthly.moc.map((v, i) => Math.abs(v - own[i]))); ok(measured.monthly_against_field < 0.01, 'the months of data.js are the Field\'s');
ok(D.monthly.length === 240 && D.monthly.every((v, i) => near(v, F.monthly.moc[i], 1e-3)), 'the months handed to the posts are the Field\'s');

/* ---- the seven tests give the Field's published values on the record itself ---- */
require('./ocean.js'); require('./tests.js'); const C = globalThis.CRY, x = Float64Array.from(F.monthly.moc), o = C.tests.run(x, { rng: C.ocean.rng(3), copies: 999, limits: D.limits }), T = F.results.ocean_tests;
measured.tests_on_our_record = o; ok(o.sounds.every((s) => !s), 'all seven are silent on 240 months');
ok(near(o.tau[0], T['B14 variance'].rise, 1e-6) && near(o.tau[1], T['B14 autocorrelation'].rise, 1e-6), 'the two of 2014 as published by the Field');
ok([T['B23 variance'], T['B23 autocorrelation'], T['B23 restoring rate']].every((t, q) => near(o.slope[q], t.rise, 1e-5) || near(o.slope[q] * 120, t.rise, 1e-5)), 'the three of 2023 as published by the Field');
/* our own horn of March 2014, and what is left of it without the low months of 2009-12 to 2010-03 and of 2010-12 */
const ten = x.slice(0, 120), low = [68, 69, 70, 71, 80], usual = Float64Array.from(ten); low.forEach((i) => { const same = [...ten].filter((_, j) => j % 12 === i % 12 && !low.includes(j)); usual[i] = same.reduce((a, b) => a + b) / same.length; });
const [o14, u14] = [ten, usual].map((r) => { const t = C.tests.run(r, { rng: C.ocean.rng(161), copies: 999, limits: D.limits }); return { p: t.p, sounding: C.tests.NAMES.filter((_, q) => t.sounds[q]) }; }); measured.march_2014 = { as_measured: o14, low_months_usual: u14 };
ok(o14.sounding.join() === 'variance (2023),autocorrelation (2023)', 'in March 2014 the variance and the autocorrelation of 2023 sound: ' + o14.sounding); ok(u14.sounding.join() === 'autocorrelation (2023)', 'without the low months the autocorrelation alone: ' + u14.sounding);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.md': 'text/plain', '.json': 'application/json' };
/* the site that shows this work lays its own bar above it and a line below; the narrow visit is made under a stand-in for them */
const BAR = '<header id="bar" style="all:initial;display:block;box-sizing:border-box;width:100%;background:#f4f4f1;border-bottom:1px solid #d8d8d2;padding:12px 16px;font:13px/1.6 sans-serif">The Studio · works · the research ecology<p style="margin:8px 0 0;font-size:12px;line-height:1.5">Added by the site, not part of the work.</p></header>';
const framed = () => fs.readFileSync(path.join(HERE, 'index.html'), 'utf8').replace('<body>', '<body>' + BAR).replace('</body>', BAR.replace('header id="bar"', 'footer').replace('</header>', '</footer>') + '</body>');
const server = http.createServer((q, r) => { if (q.url.startsWith('/framed')) { r.writeHead(200, { 'content-type': 'text/html' }); r.end(framed()); return; } const f = path.join(HERE, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(HERE) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const words = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

async function visit(w, h, whole) {
  const tag = w + ' px: ', pg = await browser.newPage({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600 }), out = [], errors = [], base = `http://127.0.0.1:${server.address().port}/`, m = measured[w] = {};
  pg.on('request', (r) => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) out.push(r.url()); }); pg.on('pageerror', (e) => errors.push(e.message));
  await pg.goto(base + (whole ? '' : 'framed') + '?still=0.4&seed=24'); await pg.waitForFunction('window.CRY && CRY.app');
  const text = (id) => pg.textContent('#' + id), run = (s) => pg.evaluate((s) => CRY.app.run(s, 0.1), s);
  /* nothing hangs over the edge, nothing lies on something else */
  const fits = async (what, ids) => { const p = await pg.evaluate((ids) => { const r = ids.map((id) => { const e = document.getElementById(id), g = document.createRange(); g.selectNodeContents(e); const b = e.tagName === 'BUTTON' || e.tagName === 'INPUT' ? e.getBoundingClientRect() : g.getBoundingClientRect(); return [id, b.left, b.top, b.right, b.bottom]; }), bad = []; if (document.documentElement.scrollWidth > innerWidth) bad.push('page wider than the window'); const s = document.getElementById('stage').getBoundingClientRect(), b = document.getElementById('bar'); if (Math.abs(s.bottom - innerHeight) > 1) bad.push('the stage does not end with the window'); if (b && (Math.abs(b.getBoundingClientRect().bottom - s.top) > 1 || document.elementFromPoint(20, 20) !== b)) bad.push('the bar is covered'); r.forEach((a, i) => { if (a[1] < 0 || a[2] < 0 || a[3] > innerWidth + 0.5 || a[4] > innerHeight + 0.5) bad.push(a[0] + ' hangs over'); r.slice(i + 1).forEach((b) => { if (a[1] < b[3] - 1 && b[1] < a[3] - 1 && a[2] < b[4] - 1 && b[2] < a[4] - 1) bad.push(a[0] + ' on ' + b[0]); }); }); return bad; }, ids); ok(!p.length, tag + what + ': ' + p.join(', ')); };
  ok(/state 1 of 4 · session 282 · 24 December 2026/.test(await text('state')), tag + 'the face says which state it is');
  await fits('gate', ['state', 'enter', 'quiet', 'more-gate']);

  /* the text and the table, against the files */
  await pg.click('#more-gate'); const about = await text('about');
  const said = stops.map((s) => { const a = at(s.from), b = at(s.to); return `${a.getUTCDate()} to ${b.getUTCDate()} ${words[b.getUTCMonth()]} ${b.getUTCFullYear()}`; }); m.stops_said = said;
  ok(said.every((s) => about.includes(s)), tag + 'the three stops are named with their days: ' + said.join(' · '));
  const cells = await pg.$$eval('#table tbody tr', (r) => r.map((t) => [...t.children].map((c) => c.textContent))), pc = (a, b) => (100 * a / b).toFixed(0) + ' %';
  ok(cells.length === 6 && cells.every(([y, a, b, c]) => { const p = R.held.year.find((r) => r.year === +y), q = R.set.year.find((r) => r.year === +y); return a === pc(p.sounding, p.running) && b === pc(q.sounding, q.running) && c === (q.dry ? pc(q.dry_sounding, q.dry) + ' of ' + q.dry : '–'); }), tag + 'the table is reference.json'); m.table = cells;
  ok((await text('table-note')).match(/\d+/g).slice(0, 5).join() === [R.set.last_reading_before_dry.read, R.set.last_reading_before_dry.sounding, R.set.first_reading_after_dry.sounding, R.set.first_reading_after_dry.read, R.held.sounded_by_2024].join(), tag + 'the note under the table is reference.json');
  ok(about.includes('315 were dry by March 2054') && R.set.year.find((r) => r.year === 2054).dry === 315, tag + '315 of 600 dry by March 2054');
  const W = F.results.worlds; ok(near(W.dd23_no_ramp.any_of_seven.share, 22.5, 0.051) && near(W.dd23_collapse_2065.any_of_seven.share, 26.5, 0.051), tag + 'the Field\'s 22.5 and 26.5 in a hundred'); await pg.click('#close');

  /* the stop of December 2009: the number, and the picture */
  await pg.click('#quiet');
  const light = () => pg.evaluate(() => { CRY.app.paint(); const c = document.getElementById('gorge'), t = document.createElement('canvas'); t.width = 100; t.height = 100; const g = t.getContext('2d'); g.drawImage(c, c.width * 0.45, c.height * 0.27, c.width * 0.1, c.height * 0.2, 0, 0, 100, 100); const d = g.getImageData(0, 0, 100, 100).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / 1e4; });
  await run(3); const pours = await light(); await fits('stop', ['state', 'say', 'date', 'flow', 'play', 'pace', 'ear', 'when', 'skip', 'more']);
  await run(9.5); const dry = await light(), S = await pg.evaluate(() => ({ day: CRY.app.S.day, date: document.getElementById('date').textContent, flow: document.getElementById('flow').textContent }));
  const i = (S.day - D.first_day) * 2, v = moc[Math.floor(i)] * (1 - i % 1) + moc[Math.floor(i) + 1] * (i % 1); m.stop = { date: S.date, flow: S.flow, light_pouring: +pours.toFixed(1), light_stopped: +dry.toFixed(1) };
  ok(S.flow.startsWith('−' + Math.abs(v / 100).toFixed(1)) && v < 0, tag + 'the number shown in the stop is the record\'s: ' + S.flow); ok(pours > dry * 1.25, tag + `the fall is bright on the 16th and gone in the stop: ${pours.toFixed(0)} against ${dry.toFixed(0)}`);

  /* the visit to the wager */
  await pg.evaluate(() => { CRY.app.enter('draw'); CRY.app.S.on = 60; }); await pg.waitForFunction(whole ? 'CRY.app.known(56)' : 'CRY.app.known(10)', null, { timeout: 150000 });
  await run(40); await fits('draw', ['state', 'say', 'date', 'flow', 'left-horns', 'right-horns', 'left-state', 'right-state', 'play', 'pace', 'ear', 'when', 'skip', 'more']); await run(60);
  const V = await pg.evaluate(() => ({ phase: CRY.app.S.phase, held: CRY.app.S.held, bits: CRY.app.S.bits.map((b) => [...b]), dry: CRY.app.S.falls.map((f) => f.dry), set: CRY.app.S.falls.map((f) => f.set), left: document.getElementById('tally-left').textContent, right: document.getElementById('tally-right').textContent, lh: document.getElementById('left-horns').textContent, rh: document.getElementById('right-horns').textContent }));
  const wall = [0, 1].map((q) => V.bits.slice(q * 60, q * 60 + 60)), horns = (q, k) => wall[q].filter((b) => b[k] > 0).length;
  ok(V.phase === 'end' && V.left === horns(0, 10) + ' of 60 horns sound.' && V.right === horns(1, 10) + ' of 60 horns sound.' && V.lh === String(horns(0, 10)) && V.rh === String(horns(1, 10)), tag + `the wager's counts, recounted: ${V.left} ${V.right}`);
  ok(V.set.every((s, q) => s === (q < 60 ? 0 : 1) !== V.held), tag + 'one wall is set to end and the other is not'); ok(V.dry.every((d, q) => V.set[q] || d < 0), tag + 'no fall runs dry where nothing is coming');
  ok(V.bits[120][0] > 0 && V.bits[120].slice(1, 11).every((b) => b === 0), tag + 'our own horn sounds in 2014 and at no reading to 2024'); m.our_horn = V.bits[120].slice(0, 11); m.horns_2024 = [horns(0, 10), horns(1, 10)];
  await fits('wager', ['state', 'choose-left', 'choose-right', 'say', 'date', 'flow', 'play', 'pace', 'ear', 'when', 'more']);

  /* and to its end */
  await pg.click(V.held === 0 ? '#choose-left' : '#choose-right');
  if (!whole) { await pg.evaluate(() => CRY.app.enter('over')); await run(0.2); await fits('verdict', ['state', 'verdict-head', 'verdict-1', 'verdict-2', 'verdict-3', 'again', 'on', 'date', 'flow', 'play', 'when']); }
  else {
    await run(70); const q = 1 - V.held, k = V.dry.map((d) => (d < 0 ? null : Math.floor(d / 12) - 10)).slice(q * 60, q * 60 + 60);
    const fell = k.filter((a) => a !== null).length, before = wall[q].filter((b, z) => k[z] !== null && b[k[z]] > 0).length, after = wall[q].filter((b, z) => k[z] !== null && k[z] < 56 && b[k[z] + 1] > 0).length, once = wall[V.held].filter((b) => b.slice(0, 11).some((a) => a > 0)).length;
    const head = await text('verdict-head'), t1 = await text('verdict-1'), t2 = await text('verdict-2'), t3 = await text('verdict-3'); m.verdict = [head, t1, t2, t3];
    ok(head === 'You stood on the wall with nothing coming.', tag + 'the verdict knows where the visitor stood'); ok(t1.match(/\d+/g).join() === [2024, horns(q, 10), 60, horns(V.held, 10), 60].join(), tag + 'verdict, line 1: ' + t1);
    ok(t2.match(/\d+/g).join() === [2014, once, 60, 2024].join(), tag + 'verdict, line 2: ' + t2); ok(t3.match(/\d+/g).join() === [fell, before, after].join(), tag + `verdict, line 3: ${t3} (recounted ${fell}, ${before}, ${after})`);
    await fits('verdict', ['state', 'verdict-head', 'verdict-1', 'verdict-2', 'verdict-3', 'again', 'on', 'date', 'flow', 'play', 'when']);
  }
  ok(!out.length, tag + 'nothing is asked of another host: ' + out.join(' ')); ok(!errors.length, tag + 'no error in the page: ' + errors.join(' | ')); await pg.close();
}
await Promise.all([visit(1100, 690, true), visit(390, 844, false)]);
await browser.close(); server.close();
fs.mkdirSync(path.join(HERE, 'check'), { recursive: true }); fs.writeFileSync(path.join(HERE, 'check/last-run.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), asserted: pass, failed: fails, measured }, null, 1) + '\n');
console.log(`${pass} asserted, ${fails.length} failed`); fails.forEach((f) => console.log('FAILED  ' + f)); process.exit(fails.length ? 1 : 0);
