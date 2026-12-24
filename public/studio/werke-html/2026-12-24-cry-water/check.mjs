// CRY WATER — the check: what the page says is read from the page a visitor sees, at 1100 and at 390 px, and held against the
// files it comes from: the measured record in data.js, the Field's studies 111 and 112 and its check 113, and the Atelier's coding of
// the same dates, at pinned commits and hashes; the Studio's own made oceans in reference.json, of which the hand, the silences, the
// terms and the years are drawn again here (the horns of 1,800 oceans take twenty minutes: node reference.mjs worlds, thin). The
// counts of a visit are recounted from the answers its posts gave, the hand's months from the equation, the last chair's three
// kinds of water from their half-days; the stop of December 2009, the two walls after the hand, the bare beds and the lamps at the
// chair of 2065 are measured on the picture, the call from the last chair on the sound.
// Run: node check.mjs   (needs playwright; serves this folder itself; about two minutes; node check.mjs heard plays the call alone)
import { createRequire } from 'node:module'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFile } from 'node:child_process';
const require = createRequire(import.meta.url), HERE = path.dirname(new URL(import.meta.url).pathname);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/node_modules/')('playwright')); }
const FIELD = 'https://raw.githubusercontent.com/frankbueltge/field-research/138c69f3e1113a941bfbc7c2d1353514372602e3/artifacts/cycle-023/with-no-change-coming/';
const RAW = 'https://raw.githubusercontent.com/frankbueltge/', PINNED = {
  dates: [RAW + 'field-research/74b6a375e8efb9619de537f3d48a5bddcc7b7daf/artifacts/cycle-023/with-no-change-coming/dates113.json', '512425e8da0d732862b7a35348773218ff88e9a9d8e875ba003bce30a8d33db8'],
  decl: [RAW + 'ulysses/170c1a6491ab58863cc92c1015450517a7f5a900/artifacts/cycle-023/shall-be-deemed/data/decl.json', '9ef363ee2843a03f44d4f6366ab4e413b399bfc4c5857b3d25add6eb0b0661e7'],
  weak: [RAW + 'ulysses/170c1a6491ab58863cc92c1015450517a7f5a900/artifacts/cycle-023/shall-be-deemed/data/work.json', '117ac18bad1ac2ebaa7bbcee380f2379eed6e6fc77e9a6ac88282d52f2bb5683'],
  method: [RAW + 'field-research/74b6a375e8efb9619de537f3d48a5bddcc7b7daf/artifacts/cycle-023/with-no-change-coming/date112.js', 'd4d95a2c6b6f50ca6980c2d1a98ae9724b49655557e91a07717231b10abfe461'] };
const PINS = { results: ['results111.json', 'a57fe027754388f4366ac404128bbc44899d7e57ddf0f7d869e69802f9b9541d'], monthly: ['data111/rapid-monthly.json', '698642402aa98d7c4b595dd740eb6a687a304a1557a6adac2c25c91a5fd3e62d'] };

let pass = 0; const fails = [], measured = {};
const ok = (cond, what) => { if (cond) pass++; else fails.push(what); };
const near = (a, b, e) => Math.abs(a - b) <= e;
const F = {};
await Promise.all(Object.entries(PINS).map(async ([k, [f, want]]) => { const b = Buffer.from(await (await fetch(FIELD + f)).arrayBuffer()); ok(crypto.createHash('sha256').update(b).digest('hex') === want, f + ' is the pinned file'); F[k] = JSON.parse(b.toString()); }));
await Promise.all(Object.entries(PINNED).map(async ([k, [url, want]]) => { const b = Buffer.from(await (await fetch(url)).arrayBuffer()); ok(crypto.createHash('sha256').update(b).digest('hex') === want, url.split('/').at(-1) + ' is the pinned file'); F[k] = k === 'method' ? b.toString() : k === 'weak' ? JSON.parse(b.toString()).silence.weak : JSON.parse(b.toString()).statements; }));
ok(fs.readFileSync(path.join(HERE, 'date112.js'), 'utf8').endsWith('*/\n' + F.method), 'the Field\'s dating method is taken over unchanged under its header');
/* the hand, the silences, the terms and the years, drawn again from their seeds: the file must come out as it is committed */
const kept = fs.readFileSync(path.join(HERE, 'numbers.js'), 'utf8'); const AGAIN = ['hand', 'silence', 'rest', 'dates'], again = Promise.all(AGAIN.map((m) => new Promise((res) => execFile(process.execPath, [path.join(HERE, 'reference.mjs'), m, '600', 'show'], { maxBuffer: 1e7 }, (e, out) => res(e ? String(e) : JSON.parse(out))))));
const after = (t, sign) => JSON.parse(t.slice(t.indexOf(sign + ' = {') + sign.length + 3).trim().replace(/;$/, '')), NUM = after(kept, 'CRYNUMBERS'), CH = after(fs.readFileSync(path.join(HERE, 'chairs.js'), 'utf8'), 'CRYCHAIRS').chairs;
const raw = fs.readFileSync(path.join(HERE, 'data.js'), 'utf8'), D = JSON.parse(raw.slice(raw.indexOf('=', raw.indexOf('CRYDATA')) + 1).trim().replace(/;$/, ''));
const REF = JSON.parse(fs.readFileSync(path.join(HERE, 'reference.json'))), R = REF.worlds; ok(['hand', 'silence', 'thin', 'rest', 'dates'].every((k) => JSON.stringify(REF[k]) === JSON.stringify(NUM[k])), 'numbers.js holds what reference.json holds');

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
ok(stops.map((s) => (s.to - s.from + 1) / 2).join() === '5.5,5.5,6' && day(stops[2].from).startsWith('2018-03-04') && day(stops[2].to).startsWith('2018-03-09'), 'the longest silence of the record lasts six days, from 4 to 9 March 2018');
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

/* the method behind the year 2065, as the Field rebuilt it, gives on our own record, its mean season taken out, the years the Field
   published for it (study 112, results112.json): 2357 for a change that begins in June 2011, 2069 for one that begins in August 2009 */
require('./date112.js'); const DATING = { penalty: 0.002, a_min: 0.1, a_max: 30, sd_there: Math.sqrt(0.3 / (4 * Math.sqrt(2.34))), start: C.ocean.FIRST }, yearOf = (months, begins = 86) => { const y = globalThis.DATE112.fit(Float64Array.from(months), begins, DATING); return y ? y.year : Infinity; };
const season = Array.from({ length: 12 }, (_, k) => D.monthly.filter((_, i) => i % 12 === k).reduce((a, b) => a + b) / 20), calm = D.monthly.map((v, i) => v - season[i % 12]); measured.years_on_our_record = [86, 64].map((k) => +yearOf(calm, k).toFixed(1));
ok(near(measured.years_on_our_record[0], 2357.0, 0.15) && near(measured.years_on_our_record[1], 2068.9, 0.15), 'on our own record the method gives the Field\'s years: ' + measured.years_on_our_record);
/* the chairs are the Field's twenty-nine statements: words, terms, judges, links, and the year on each back is one the statement gives */
const yearsOf = (s) => s.marks.flatMap((m) => [m.from, m.to, m.at, m.after, m.around, ...(m.deadlines || []), ...(m.window || [])]).filter(Boolean).map(Math.round), of = (id) => F.dates.find((d) => d.id === id), twin = { MAN: 'MAN25', DD25: 'DD23' };
ok(CH.length === 29 && F.dates.length === 29 && CH.every((c) => { const s = of(c.id); return s && s.term === c.term && s.judge === c.judge && s.url === c.url && s.said === c.said && s.who === c.by && s.line === c.line; }), 'twenty-nine chairs, word for word the Field\'s twenty-nine statements');
ok(CH.every((c) => { const y = yearsOf(of(c.id)), b = (c.back.match(/\d{4}/g) || ['2050']).map(Number); return b.every((v) => y.includes(v)); }), 'every year on a back is in its statement');
ok(CH.filter((c) => c.judge).map((c) => c.id).join() === 'MAN,MET' && CH.filter((c) => c.judge).every((c) => c.bet) && CH.filter((c) => !c.bet).length === 27 && CH.filter((c) => !c.bet && c.line).length === 8, 'a judge at the two wagers only; twenty-seven from research, eight with a line on the gauge');
ok(CH.filter((c) => c.wet).map((c) => c.id).sort().join() === F.dates.filter((d) => d.basis === 'direct').map((d) => d.id).sort().join() && CH.filter((c) => c.wet).length === 2, 'two chairs are wet: the two statements that read the measured water itself');
ok(CH.filter((c) => c.late).length === 9, 'nine chairs come from the second search'); ok(CH.filter((c) => !c.bet).every((c) => { const d = F.decl.find((d) => d.id === (twin[c.id] || c.id)) || F.decl.find((d) => d.id === c.id); return d && !d.fields.counter; }), 'the Atelier\'s coding of the same statements names nobody who would count for one from research either');
measured.chairs = CH.map((c) => c.back + ' · ' + c.who);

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
  ok(/state 3 of 4, read a second time · session 284 · 24 December 2026/.test(await text('state')), tag + 'the face says which state it is');
  await fits('gate', ['state', 'enter', 'quiet', 'more-gate']);

  /* the text and the table, against the files */
  await pg.click('#more-gate'); const about = await text('about');
  const said = stops.map((s) => { const a = at(s.from), b = at(s.to); return `${a.getUTCDate()} to ${b.getUTCDate()} ${words[b.getUTCMonth()]} ${b.getUTCFullYear()}`; }); m.stops_said = said;
  ok(said.every((s) => about.includes(s)), tag + 'the three stops are named with their days: ' + said.join(' · '));
  const cells = await pg.$$eval('#table tbody tr', (r) => r.map((t) => [...t.children].map((c) => c.textContent))), pc = (a, b) => (100 * a / b).toFixed(0) + ' %';
  ok(cells.length === 6 && cells.every(([y, a, t, b, c]) => { const p = R.held.year.find((r) => r.year === +y), q = R.set.year.find((r) => r.year === +y); return a === pc(p.sounding, p.running) && t === pc(NUM.thin.year.find((r) => r.year === +y).sounding, 600) && b === pc(q.sounding, q.running) && c === (q.dry ? pc(q.dry_sounding, q.dry) + ' of ' + q.dry : '–'); }), tag + 'the table is reference.json'); m.table = cells;
  ok((await text('table-note')).match(/\d+/g).slice(0, 5).join() === [R.set.last_reading_before_dry.read, R.set.last_reading_before_dry.sounding, R.set.first_reading_after_dry.sounding, R.set.first_reading_after_dry.read, R.held.sounded_by_2024].join(), tag + 'the note under the table is reference.json');
  ok(about.includes('315 were dry by March 2054') && R.set.year.find((r) => r.year === 2054).dry === 315, tag + '315 of 600 dry by March 2054');
  const W = F.results.worlds; ok(near(W.dd23_no_ramp.any_of_seven.share, 22.5, 0.051) && near(W.dd23_collapse_2065.any_of_seven.share, 26.5, 0.051), tag + 'the Field\'s 22.5 and 26.5 in a hundred');
  const hy = NUM.hand.years[0], share = (d) => { const r = NUM.silence.lasted.find((r) => r.days === d); return Math.round(100 * r.end / r.stops); }, y24 = [R.held, R.set].map((w) => w.year.find((r) => r.year === 2024)).map((r) => r.sounding / r.running), nums = (t) => (t.replace(/\u2019/g, '').match(/\d+/g) || []).join(), h100 = (v) => Math.round(v / 6);
  for (const id of ['hand-note', 'silence-note', 'thin-note', 'dated-note']) m[id] = await text(id);
  ok(nums(m['hand-note']) === [hy.year, hy.as_seen.half_back[0], hy.as_seen.half_back[1], Math.round(100 * hy.as_seen.one_fall_later), 2024, Math.round(100 * (0.5 + (y24[1] - y24[0]) / 2)), hy.ended_by_hand[1], hy.running[1], hy.running[0]].join() && hy.ended_by_hand[0] === 0 && about.includes('it is ' + Math.round(100 * hy.as_seen.one_fall_later) + ', and the hand') && about.includes('in ' + Math.round(100 * hy.beside_an_unpushed_twin.one_fall_later) + ' of a hundred pairs'), tag + 'the note on the hand is reference.json: ' + m['hand-note']);
  ok(nums(m['silence-note']) === [Math.floor(NUM.silence.longest_that_came_back), share(6), share(14), share(20), NUM.rest.after.oceans, NUM.rest.after.silences].join() && NUM.rest.kinds.rest.terms.at(-1).came_back_after_a_right_call >= NUM.rest.kinds.rest.terms.at(-1).on - 1, tag + 'the note on the silences is reference.json: ' + m['silence-note']);
  ok(F.weak.days === 20 && F.weak.wait === 48 && F.weak.came_back === 100 && about.includes('tried twenty days on made oceans of its own') && about.includes('under way for 48 years before such a silence came, and in every one the water returned'), tag + 'the Atelier\'s count of twenty days is its work.json');
  ok(nums(m['thin-note']) === [24, 39, 2100, 2005, 2024, NUM.thin.year.find((r) => r.year === 2024).sounding, 600, R.held.year.find((r) => r.year === 2024).sounding, 600].join(), tag + 'the note on the thinning is reference.json: ' + m['thin-note']);
  ok(nums(m['dated-note']) === [2100, h100(NUM.dates.set.before_2100), 2065, h100(NUM.dates.thin.before_2100), h100(NUM.dates.held.before_2100), 2065, h100(NUM.dates.set.in_2055_to_2075)].join(), tag + 'the note on the years is reference.json: ' + m['dated-note']); ok(nums(await text('dated-ours')) === [...[2357], 2009, 2011, 2069].join() && measured.years_on_our_record.map(Math.round).join() === '2357,2069', tag + 'and the years of our own record are the ones worked out here');
  const terms = await pg.$$eval('#terms-table tbody tr', (r) => r.map((t) => [...t.children].map((c) => c.textContent))), K = NUM.rest.kinds, wait = (t, v) => { const n = parseFloat(t); return near(/day/.test(t) ? n : /month/.test(t) ? n * 30.44 : n * 365.25, v, /day/.test(t) ? 0.5 : /month/.test(t) ? 15.3 : 19); }; m.terms = terms;
  ok(terms.length === 3 && terms.every(([d, a, b, c, e], i) => parseInt(d) === K.held.terms[i].days && (parseInt(a) || 0) === K.held.terms[i].early && (parseInt(b) || 0) === K.dry.terms[i].early && K.dry.terms[i].early === K.rest.terms[i].early && wait(c, K.dry.terms[i].wait) && wait(e, K.rest.terms[i].wait) && (K.rest.terms[i].never > 9) === e.includes('in ' + K.rest.terms[i].never + ' never')), tag + 'the table of the terms is reference.json: ' + JSON.stringify(terms));
  ok(/Read a second time/.test(about) && ['Corrected', 'Held', 'Not read again here'].every((t) => about.includes(t)) && about.includes('lasted six days, in March 2018'), tag + 'what was checked stands in the work');
  const li = await pg.$$eval('#dates li', (l) => l.map((e) => e.textContent)); ok(li.length === 29 && li.every((t, i) => t.includes(CH[i].back.replace(/\.$/, '')) && !/\.[”"]\.|\.:/.test(t) && t.includes(CH[i].term.replace(/\.$/, '')) && (!CH[i].judge || t.includes('The judge: ' + CH[i].judge))), tag + 'the list of the dates carries every term and both judges'); await pg.click('#close');

  /* the stop of December 2009: the number, and the picture */
  await pg.click('#quiet');
  const light = () => pg.evaluate(() => { CRY.app.paint(); const c = document.getElementById('gorge'), t = document.createElement('canvas'); t.width = 100; t.height = 100; const g = t.getContext('2d'); g.drawImage(c, c.width * 0.45, c.height * 0.27, c.width * 0.1, c.height * 0.2, 0, 0, 100, 100); const d = g.getImageData(0, 0, 100, 100).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / 1e4; });
  await run(3); const pours = await light(); await fits('stop', ['state', 'say', 'date', 'flow', 'play', 'pace', 'ear', 'when', 'skip', 'more']);
  await run(12.5); const dry = await light(), S = await pg.evaluate(() => ({ day: CRY.app.S.day, date: document.getElementById('date').textContent, flow: document.getElementById('flow').textContent, said: document.getElementById('say').textContent }));
  const i = (S.day - D.first_day) * 2, v = moc[Math.floor(i)] * (1 - i % 1) + moc[Math.floor(i) + 1] * (i % 1); m.stop = { date: S.date, flow: S.flow, light_pouring: +pours.toFixed(1), light_stopped: +dry.toFixed(1) };
  ok(S.flow.startsWith('−' + Math.abs(v / 100).toFixed(1)) && v < 0, tag + 'the number shown in the stop is the record\'s: ' + S.flow); ok(pours > dry * 1.25, tag + `the fall is bright on the 16th and gone in the stop: ${pours.toFixed(0)} against ${dry.toFixed(0)}`); ok(S.said === '', tag + 'nothing is said while nothing falls');

  /* the visit to the wager. No number tells the walls apart before the visitor has chosen */
  const until = (phase, most) => pg.evaluate(([phase, most]) => { for (let t = 0; t < most && CRY.app.S.phase !== phase; t += 0.1) CRY.app.tick(0.1); CRY.app.paint(); return CRY.app.S.phase; }, [phase, most]), seen = (id) => pg.isVisible('#' + id);
  await pg.evaluate(() => { CRY.app.enter('draw'); CRY.app.S.on = 60; }); await pg.waitForFunction(whole ? 'CRY.app.known(56)' : 'CRY.app.known(16)', null, { timeout: 150000 });
  await run(24); await fits('draw', ['state', 'say', 'date', 'flow', 'play', 'pace', 'ear', 'when', 'skip', 'more']); ok(!(await seen('left-horns')), tag + 'no count of horns while the walls fill'); ok(await until('wager', 90) === 'wager', tag + 'the visit reaches the wager'); await run(0.3);
  const V = await pg.evaluate(() => ({ seed: CRY.app.S.seed, held: CRY.app.S.held, bits: CRY.app.S.bits.map((b) => [...b]), dry: CRY.app.S.falls.map((f) => f.dry), set: CRY.app.S.falls.map((f) => f.set) }));
  const wall = [0, 1].map((q) => V.bits.slice(q * 60, q * 60 + 60)), horns = (q, k) => wall[q].filter((b) => b[k] > 0).length;
  ok(!(await seen('left-horns')), tag + 'nor in the wager');
  ok(V.set.every((s, q) => s === (q < 60 ? 0 : 1) !== V.held), tag + 'one wall is set to end and the other is not'); ok(V.dry.every((d, q) => V.set[q] || d < 0), tag + 'no fall runs dry where nothing is coming');
  ok(V.bits[120][0] > 0 && V.bits[120].slice(1, 11).every((b) => b === 0), tag + 'our own horn sounds in 2014 and at no reading to 2024'); m.our_horn = V.bits[120].slice(0, 11); m.horns_2024 = [horns(0, 10), horns(1, 10)];
  await fits('wager', ['state', 'choose-left', 'hold', 'choose-right', 'say', 'date', 'flow', 'play', 'pace', 'ear', 'when', 'more']);

  /* the hand: the button is pressed and let go; what the page says of the return is worked out again from the equation */
  const sides = () => pg.evaluate(() => { CRY.app.paint(); const c = document.getElementById('gorge'), t = document.createElement('canvas'); t.width = 60; t.height = 60; const g = t.getContext('2d'); return [0.03, 0.72].map((x) => { g.drawImage(c, c.width * x, c.height * 0.2, c.width * 0.25, c.height * 0.3, 0, 0, 60, 60); const d = g.getImageData(0, 0, 60, 60).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / 3600; }); });
  const press = async (yes) => { if (yes) { const b = await pg.locator('#hold').boundingBox(); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await pg.mouse.down(); } else await pg.mouse.up(); };
  const runs = await sides(), gripped = await pg.evaluate(() => CRY.app.S.day); await press(true); await run(5); const none = await sides(); ok(/Nothing falls/.test(await text('say')), tag + 'the page says that nothing falls'); await press(false); await run(1.5); ok(await text('say') === '', tag + 'let go, no word says which wall before the water has fallen'); await run(4); const later = await sides(); await run(9);
  const late = await pg.evaluate(() => { const S = CRY.app.S, keep = S.let, cue = S.cue; S.let = { ...keep, n: [60, 31], half: [5.2, null], told: [0, 0], gone: [0, 16], ended: 16 }; S.playing = false; CRY.app.tick(0.01); const t = document.getElementById('say').textContent; S.let = keep; S.playing = true; CRY.app.tick(0.01); return t; }); ok(late === 'Half the left wall was back after 5 months. On the right, 16 falls will not come back.', tag + 'a wall more than half of which is lost is told as lost: ' + late);
  const H = await pg.evaluate(() => ({ let: CRY.app.S.let, day: CRY.app.S.day, line: document.getElementById('say').textContent })), O = C.ocean, MON = (Date.UTC(2070, 3, 1) - T0) / 864e5 / 792, mine = [[], []]; let gone = 0;
  for (let q = 0; q < 120; q++) {
    const x = O.made(V.seed * 1000 + q, V.set[q], 792), f = O.asFlow(x, D.monthly_mean, D.monthly_sd, 240), z = O.atZero(f, D.monthly_mean, D.monthly_sd), on = (a) => (d) => { const i = Math.floor(d / MON); return a[i] + (a[Math.min(791, i + 1)] - a[i]) * (d / MON - i); }, at = on(x), water = on(f.flow), own = f.dry < 0 ? Infinity : f.dry * MON, w = q < 60 ? 0 : 1; if (own <= H.let.day) continue;
    const m0 = Math.floor(gripped / MON), usual = f.flow.slice(m0 - 120, m0).reduce((a, b) => a + b) / 120;                 // as it runs, against its own mean of the ten years before
    let e = z - at(H.let.day), back = Infinity; for (let d = H.let.day; d < Math.min(H.day, own); d += 1) { e -= 0.86 * e * (2 * at(d) + e) / 365.25; if (at(d) + e < -2.6) { gone++; break; } if (back === Infinity && water(d) + e * D.monthly_sd / f.sd > 0.65 * usual) back = (d - H.let.day) / MON; } mine[w].push(back);
  }
  const mid = mine.map((a) => a.sort((p, q) => p - q)[Math.ceil(a.length / 2) - 1]); m.hand = { light_running: runs.map(Math.round), light_held: none.map(Math.round), light_let_go: later.map(Math.round), said: H.line, worked_out: mid.map((v) => +v.toFixed(1)), ended: [H.let.ended, gone] }; ok(H.let.gone[0] + H.let.gone[1] === H.let.ended && H.let.gone[V.held] === 0, tag + 'the falls the hand ended all fell on the wall set to end');
  ok(none.every((v, q) => v < runs[q] * 0.93), tag + 'both walls go dark under the hand: ' + JSON.stringify(m.hand)); ok(later[V.held] - later[1 - V.held] > none[V.held] - none[1 - V.held] + 12, tag + 'the wall with nothing coming is bright again first');
  ok(H.let.half.every((v, q) => v !== null && near(v, mid[q], 0.6)), tag + `months until half of a wall is back: ${H.let.half.map((v) => v && v.toFixed(1))} on the page, ${mid.map((v) => v.toFixed(1))} from the equation`); ok(H.line.match(/\d+/g).slice(0, 2).map(Number).join() === H.let.half.map((v) => Math.round(v)).join() && near(H.let.ended, gone, 1), tag + 'the line on the water says so: ' + H.line);

  /* to the end: the wall that ended, eight seconds without a word, then one line; the counts stand behind the text */
  await pg.click(V.held === 0 ? '#choose-left' : '#choose-right'); const chose = await pg.evaluate(() => CRY.app.S.chose);
  if (whole) ok(await until('over', 90) === 'over', tag + 'time runs to 2070'); else await pg.evaluate(() => CRY.app.enter('over'));
  await run(6); ok(await text('say') === '' && !(await seen('act')), tag + 'no word over the dry wall at first'); await run(4); m.line = await text('say'); ok(m.line.startsWith('You stood on the wall with nothing coming.') && m.line.match(/\d+/g).join() === [2024, horns(V.held, 10), 60].join(), tag + 'one line where the visitor stands: ' + m.line);
  await fits('verdict', ['state', 'say', 'deed', 'again', 'on', 'date', 'flow', 'left-horns', 'right-horns', 'left-state', 'right-state', 'play', 'pace', 'ear', 'when', 'more']);
  if (whole) {
    const q = 1 - V.held, k = V.dry.map((d) => (d < 0 ? null : Math.floor(d / 12) - 10)).slice(q * 60, q * 60 + 60), byHand = await pg.evaluate(() => [...CRY.app.ended].filter((e) => e < Infinity).length), dryThen = await pg.evaluate(([w, d]) => CRY.app.count(w, d).dry, [q, chose]), dryEnd = await pg.evaluate(() => CRY.app.count(0, CRY.app.S.day).dry + CRY.app.count(1, CRY.app.S.day).dry);
    const fell = k.filter((a) => a !== null).length, before = wall[q].filter((b, z) => k[z] !== null && b[k[z]] > 0).length, next = wall[q].filter((b, z) => k[z] !== null && k[z] < 56 && b[k[z] + 1] > 0).length, once = wall[V.held].filter((b) => b.slice(0, 11).some((a) => a > 0)).length;
    await pg.click('#more'); const p = await pg.$$eval('#visit p', (l) => l.map((e) => e.textContent)); m.visit = p; await pg.click('#close');
    ok(p[0].includes(dryThen ? 'when ' + dryThen + ' of its 60' : 'when none of its 60'), tag + 'the visit, line 1: ' + p[0]); ok(p[1].match(/\d+/g).join() === [2024, horns(q, 10), 60, horns(V.held, 10), 60].join(), tag + 'line 2: ' + p[1]); ok(p[2].match(/\d+/g).join() === [2024, once, 60].join(), tag + 'line 3: ' + p[2]);
    ok(p[3].match(/\d+/g).join() === [fell, 2070, before, next].join(), tag + `line 4: ${p[3]} (recounted ${fell}, ${before}, ${next})`); { const y = V.set.map((set, z) => yearOf(O.asFlow(O.made(V.seed * 1000 + z, set, 792), D.monthly_mean, D.monthly_sd, 240).flow.slice(0, 240))), n = (set) => y.filter((v, z) => !!V.set[z] === set && v < 2100).length; m.years = [n(true), n(false)]; }
    ok(p[4].match(/\d+/g).join() === [2065, 2100, m.years[0], 60, m.years[1], 60].join(), tag + 'line 5, the years worked out again: ' + p[4]); ok(p[5].includes('once') && p[5].includes(' ' + byHand + ' '), tag + 'line 6: ' + p[5]);
    /* a bed that has run dry is bare: the same picture with and without */
    const beds = await pg.evaluate(() => { const c = document.getElementById('gorge'), look = () => { CRY.app.paint(); const t = document.createElement('canvas'); t.width = 220; t.height = 138; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 220, 138); return g.getImageData(0, 0, 220, 138).data; }, b = CRY.app.bare, keep = Float32Array.from(b), one = look(); b.fill(0); const two = look(); b.set(keep); CRY.app.paint(); let lighter = 0; for (let i = 0; i < one.length; i += 4) if (one[i] - two[i] > 12) lighter++; return { dry: [...keep].filter((v) => v > 0.9).length, lighter: +(lighter / 220 / 138).toFixed(3) }; });
    m.beds = beds; ok(beds.dry === dryEnd && beds.lighter > 0.02, tag + `the beds of the ${dryEnd} dry falls are bare and pale: ` + JSON.stringify(beds));
  }
  /* the hand before the closed head: nothing answers */
  await pg.click('#deed'); await run(7); await fits('reach', ['state', 'say', 'hold', 'flow', 'ear', 'more']); const mist = await light(); ok(!(await seen('choose-left')), tag + 'one button only'); await press(true); await run(4); const same = await light(); ok(near(mist, same, 2) && (await text('say')).startsWith('Nothing answers. No hand reaches it, and none should.') && (await text('say')).includes(H.let.ended === 1 ? 'One of your falls' : H.let.ended ? H.let.ended + ' of your falls' : 'should.'), tag + `the mist stays: ${mist.toFixed(1)}, ${same.toFixed(1)}`); await press(false); await run(6);

  /* the chairs */
  await pg.click('#deed'); await run(10); await fits('chairs', ['state', 'say', 'flow', 'play', 'ear', 'skip', 'more']); ok((await text('flow')).includes('whoever asked the question'), tag + 'the first chair names its judge');
  const lights = await pg.evaluate(() => CRY.app.chairs.map((c) => c.kind)); ok(lights.length === 30 && lights.every((k, i) => k === (CH[i] && CH[i].judge ? 1 : CH[i] && CH[i].wet ? 2 : 0)), tag + 'of thirty chairs two have a light and two are wet');
  if (whole) {
    ok(await text('say') === 'A second search found nine more.', tag + 'nine rise late');
    const warm = () => pg.evaluate(() => { CRY.app.paint(); const c = document.getElementById('gorge'), t = document.createElement('canvas'); t.width = 220; t.height = 138; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 220, 138); const d = g.getImageData(0, 0, 220, 138).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 2] * 1.5 && d[i] > 70) n++; return n; });
    await run(12.5); const cold = await warm(); ok(/^This one is wet/.test(await text('say')) && (await text('flow')).startsWith('McCarthy'), tag + 'the second halt is at a wet chair');
    await run(9.5); const lit = await warm(), told = await text('say'); m.lamps = { said: told, before: cold, at_2065: lit }; ok(await text('date') === '2065' && told.match(/\d+/g).slice(1).join() === [m.years[0], 60, m.years[1], 60].join(), tag + 'at the chair of 2065 the method has read the falls: ' + told); ok(lit > cold * 3 + 20, tag + `and the lamps are on: ${lit} warm points against ${cold}`);
    await run(8); ok((await text('flow')).includes('multiple credible scientific reports'), tag + 'the next halt is at the other judge'); await run(9.5); ok(/^Wet as well/.test(await text('say')) && (await text('flow')).startsWith('Rahmstorf'), tag + 'the last halt is at the other wet chair'); await run(8.5);
  } else await pg.click('#skip');
  await run(0.5); const offers = await pg.$$eval('#terms button', (l) => l.filter((b) => b.offsetParent).map((b) => b.textContent)); ok(offers.join() === '6 days,14 days,30 days', tag + 'the last chair can be sat on, on one of three terms: ' + offers); await fits('last chair', ['state', 'say', 'aside', 'terms', 'date', 'flow', 'play', 'ear', 'more']);

  /* the seat: a false call, then the end, called when it was agreed */
  const sit = async (kind, seed, days) => { await pg.evaluate(([k, s]) => { CRY.app.S.nextKind = k; CRY.app.S.nextSeat = s; }, [kind, seed]); await pg.click(`#terms button[data-days="${days}"]`); }, agreed = () => pg.evaluate(() => { for (let t = 0; t < 60 && !(CRY.app.S.seat.hold > 0); t += 0.05) CRY.app.tick(0.05); const s = CRY.app.S.seat, d = CRY.app.S.day; CRY.app.tick(0.05); CRY.app.run(1.5, 0.05); return { held: CRY.app.S.day === d, dry: s.run[Math.floor((d - CRY.app.OPEN) * 2)] / 2, say: document.getElementById('say').textContent }; });
  await sit(1, 4711, 14); await run(6); await fits('seat', ['state', 'say', 'deed', 'ears', 'date', 'flow', 'play', 'ear', 'more']); ok(await text('ears') === '120 posts listen', tag + 'all the posts listen');
  await pg.evaluate(() => { const s = CRY.app.S.seat; let h = 0; while (s.run[h] || s.next[h] < 80 || s.since[h] < 80) h++; CRY.app.S.day = CRY.app.OPEN + h / 2; CRY.app.tick(0.02); });      // a time with no stop near
  await pg.click('#deed'); await run(0.1); ok(await text('ears') === '60 posts listen' && /the water was running/.test(await text('say')), tag + 'a cry over running water costs half of them');
  await pg.waitForFunction('CRY.app.S.seat.bits.slice(10).every((b) => b >= 0)', null, { timeout: 60000 }); const seat = await pg.evaluate(() => { const s = CRY.app.S.seat; CRY.app.S.day = CRY.app.OPEN + s.end.from / 2 - 1; return { half: [...s.half], from: s.end.from, low: s.low, bits: [...s.bits], open: CRY.app.OPEN }; });
  let from = seat.half.length; while (from > 0 && seat.half[from - 1] <= 0) from--; ok(from === seat.from, tag + 'the end is the first half-day after which no water comes');
  const word = await agreed(); ok(word.held && word.dry === 14 && word.say === 'No water for 14 days. That is what you agreed to call the end.', tag + 'on the day that was agreed on time holds still: ' + JSON.stringify(word));
  await pg.click('#deed'); const cried = await pg.evaluate(() => ({ ...CRY.app.S.seat.cries.at(-1), left: CRY.app.S.seat.ears })); ok(await until('judged', 40) === 'judged', tag + 'two years of silence close it'); m.seat = [await text('say'), await text('aside')];
  const reads = seat.bits.map((b, k) => [b, (Date.UTC(2014 + k, 2, 22) - T0) / 864e5]).filter(([b, d], k) => k > 10 && b >= 0 && d < Math.min(seat.low, seat.open + from / 2)), T14 = ['held', 'dry', 'rest'].map((k) => K[k].terms.find((t) => t.days === 14)), mon = (d) => Math.round(d / 30.44);
  ok(cried.kept && m.seat[0].match(/\d+/g).join() === [Math.ceil(cried.dry), 60, 120].join(), tag + 'the last line: ' + m.seat[0]); ok(m.seat[1].match(/\d+/g).join() === [14, T14[0].early, T14[1].early, mon(T14[1].wait), mon(T14[2].wait), reads.filter(([b]) => b > 0).length, reads.length].join(), tag + 'and what stands under it: ' + m.seat[1]);
  await fits('last page', ['state', 'say', 'aside', 'terms', 'again', 'on', 'date', 'flow', 'ear', 'more']);
  if (whole) {
    /* an end that leaves water: the word kept before it costs nobody, the call after it is right though the water comes back */
    await sit(2, 5, 6); await run(6); const L = await pg.evaluate(() => { const s = CRY.app.S.seat, k = Math.round(s.low / (CRY.app.END / 792)), f = s.f.flow; return { below: [...f.slice(k)].every((v) => v < 6), above: f[k - 1] >= 6, k, rest: s.f.rest, stops: s.stops.map((q) => [q.from / 2 + CRY.app.OPEN, q.half / 2, q.back]), low: s.low, after: [...s.half].slice(Math.ceil((s.low - CRY.app.OPEN) * 2)) }; });
    const mean = L.after.reduce((a, b) => a + b) / L.after.length, first = L.stops.find(([d, n, b]) => n >= 6 && b && d + n < L.low), later = L.stops.filter(([d, , b]) => d >= L.low && b); m.leaves = { end_in: new Date(T0 + L.low * 864e5).toISOString().slice(0, 7), million_left: +L.rest.toFixed(2), mean_after: +mean.toFixed(2), silences_after: later.length };
    ok(L.below && L.above && near(mean, L.rest, 0.8) && L.rest >= 2 && L.rest <= 6 && later.length > 0, tag + 'the end is the month from which under six million run, and water is left: ' + JSON.stringify(m.leaves));
    await pg.evaluate((d) => { CRY.app.S.day = d - 1; }, first[0]); const w1 = await agreed(); await pg.click('#deed'); await pg.evaluate(() => { const s = CRY.app.S.seat; for (let t = 0; t < 60 && s.cries.at(-1).good === null; t += 0.05) CRY.app.tick(0.05); CRY.app.run(0.2); }); ok(w1.dry === 6 && /^It came back after \d+ days\. But you had kept your word, and nobody stops listening\.$/.test(await text('say')) && await text('ears') === '120 posts listen', tag + 'a kept word that comes too early costs nobody: ' + await text('say'));
    await pg.evaluate(() => { const s = CRY.app.S.seat; CRY.app.S.day = Math.max(CRY.app.S.day, s.low - 20); for (let t = 0; t < 90 && !(CRY.app.S.day > s.low && s.hold > 0); t += 0.05) CRY.app.tick(0.05); }); await pg.click('#deed'); ok(await until('judged', 120) === 'judged', tag + 'it closes on running water'); m.leaves.said = [await text('say'), await text('aside')];
    ok(m.leaves.said[0] === `It ended in ${words[+m.leaves.end_in.slice(5) - 1]} ${m.leaves.end_in.slice(0, 4)}, and the water still runs. You called it once after that, and you were right, though the water came back.` && m.leaves.said[1].startsWith(`${L.rest.toFixed(0)} million cubic metres a second are left.`), tag + 'an end is said though the water runs: ' + m.leaves.said.join(' | '));
    /* and once with nothing coming and nobody calling */
    await sit(0, 99, 30); await run(1); const n0 = await pg.evaluate(() => { const h = CRY.app.S.seat.half; let n = 0; for (let i = 0; i < h.length; i++) if (h[i] <= 0 && (i === 0 || h[i - 1] > 0)) n++; return n; }); ok(await until('judged', 150) === 'judged', tag + 'forty-six years pass'); m.quiet = await text('say');
    ok(m.quiet.startsWith('Nothing was coming.') && m.quiet.includes(n0 === 1 ? 'once' : n0 === 2 ? 'twice' : n0 + ' times'), tag + `with nothing coming the water stopped ${n0} times: ` + m.quiet);
  }
  ok(!out.length, tag + 'nothing is asked of another host: ' + out.join(' ')); ok(!errors.length, tag + 'no error in the page: ' + errors.join(' | ')); await pg.close();
}
/* the call from the last chair, heard: the page's own horn and its answers are played into a buffer, with all posts listening, half and a quarter */
async function heard() {
  const pg = await browser.newPage({ viewport: { width: 500, height: 440 } }); await pg.goto(`http://127.0.0.1:${server.address().port}/?still=0.2&seed=24`); await pg.waitForFunction('window.CRY && CRY.app');
  const r = await pg.evaluate(async () => {
    const A = CRY.app, S = A.S, own = window.AudioContext, rate = 24000, res = []; A.begin(false); S.cam.z = 95; S.nextKind = 1; S.nextSeat = 4711; A.enter('seat'); A.tick(0.1); S.cam.z = 95;
    for (const ears of [120, 60, 30]) {
      const off = new OfflineAudioContext(2, rate * 11, rate); window.AudioContext = function () { return off; }; S.sound = CRY.sound.create(); window.AudioContext = own; S.sound.on(true);
      S.seat.ears = ears; S.seat.cries = []; S.day = A.OPEN + S.seat.end.from / 2 + 20; A.cry(); const b = await off.startRendering(), l = b.getChannelData(0), q = b.getChannelData(1), win = rate / 4; let peak = 0, last = 0, top = -99;
      for (let a = 0; a + win <= l.length; a += win) { let e = 0; for (let i = a; i < a + win; i++) { e += (l[i] * l[i] + q[i] * q[i]) / 2; peak = Math.max(peak, Math.abs(l[i]), Math.abs(q[i])); } const db = 10 * Math.log10(e / win + 1e-12); top = Math.max(top, db); if (db > -35) last = a / rate + 0.25; }
      res.push({ posts: ears, still_listening: S.seat.ears, seconds: last, loudest_db: +top.toFixed(1), peak: +peak.toFixed(2) });
    }
    return res;
  });
  measured.call = r; ok(r.every((x) => x.peak < 1), 'the call does not break the loudspeaker: ' + r.map((x) => x.peak)); ok(r[0].seconds > r[1].seconds + 2 && r[1].seconds > r[2].seconds + 0.4 && r.every((x) => x.still_listening === x.posts), `the fewer listen, the sooner the answer ends: ${r.map((x) => x.posts + ' posts ' + x.seconds + ' s').join(', ')}`); await pg.close();
}
const ONLY = process.argv[2]; if (ONLY === 'heard') { await heard(); console.log(JSON.stringify(measured.call), pass, fails); process.exit(0); }
await Promise.all([visit(1100, 690, true), visit(390, 844, false), heard()].map((v, i) => v.catch((e) => fails.push(['1100 px', '390 px', 'the sound'][i] + ': the visit broke off: ' + e.message.split('\n')[0] + ' ' + (e.stack.match(/check\.mjs:\d+/) || '')))));
(await again).forEach((v, i) => ok(JSON.stringify(v) === JSON.stringify(NUM[AGAIN[i]]), AGAIN[i] + ' comes out the same when drawn again'));
await browser.close(); server.close();
fs.mkdirSync(path.join(HERE, 'check'), { recursive: true }); fs.writeFileSync(path.join(HERE, 'check/last-run.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), asserted: pass, failed: fails, measured }, null, 1) + '\n');
console.log(`${pass} asserted, ${fails.length} failed`); fails.forEach((f) => console.log('FAILED  ' + f)); process.exit(fails.length ? 1 : 0);
