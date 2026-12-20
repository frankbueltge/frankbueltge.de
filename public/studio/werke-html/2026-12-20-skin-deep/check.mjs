// SKIN DEEP — the check: every figure the page shows is read from the page a visitor sees, at 1100 and 390 px,
// and held against the Field's files (results107.json at the pinned commit, and the bitsets of pixels.js).
// Run: node check.mjs   (needs playwright; serves this folder itself)
import { createRequire } from 'module'; import fs from 'fs'; import http from 'http'; import path from 'path'; import crypto from 'crypto';
const require = createRequire('/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const HERE = path.dirname(new URL(import.meta.url).pathname);
const FIELD = 'a4e1eb8d4c16495082d732cb8b714f307b632b4a';
const RES_URL = `https://raw.githubusercontent.com/frankbueltge/field-research/${FIELD}/artifacts/cycle-022/the-sign-and-the-loss/results107.json`;
const RES_SHA = '67d5722796150f1dfe43753d0539567d2554abf701b1d58a36d41acc7f034005';
const PIX_SHA = 'e25e0f5bdce5db2ba802eab421067aa57f59c93b292f734714c9531b4dac6c7c';

let pass = 0, fail = 0; const fails = [];
const ok = (cond, what) => { if (cond) pass++; else { fail++; fails.push(what); } };

const resRaw = Buffer.from(await (await fetch(RES_URL)).arrayBuffer());
ok(crypto.createHash('sha256').update(resRaw).digest('hex') === RES_SHA, 'results107.json is the pinned file');
const res = JSON.parse(resRaw.toString());
const pixRaw = fs.readFileSync(path.join(HERE, 'pixels.js'));
ok(crypto.createHash('sha256').update(pixRaw).digest('hex') === PIX_SHA, 'pixels.js is the Field\'s pixels107.js byte for byte');
const byYear = Object.fromEntries(res.years.map((y) => [y.year, y]));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const server = http.createServer((q, r) => { const f = path.join(HERE, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(HERE) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((ok_) => server.listen(0, ok_));
const url = `http://localhost:${server.address().port}/index.html`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const readings = { gistemp: 'gistemp_vs_1880_1900', era5: 'era5_vs_1850_1900', t20: 'gistemp_trailing20', t30: 'gistemp_trailing30' };
const cross = { gistemp: 'gistemp_vs_1880_1900', era5: 'era5_vs_1850_1900', t20: 'gistemp_trailing20', t30: 'gistemp_trailing30' };

for (const [W, H] of [[1100, 760], [390, 800]]) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(url); await page.waitForFunction(() => window.__skin);
  await page.evaluate(() => { window.__skinStop = true; }); await page.waitForTimeout(800);
  const tag = `@${W}`;
  ok(/In progress: state 1 of 4 · session 278 · 20 December 2026/.test(await page.textContent('#wip')), 'face says in progress ' + tag);

  // every year, every reading: what the visitor reads under the planet
  for (const r of Object.keys(readings)) {
    await page.click(`#readings button[data-r="${r}"]`);
    for (let y = 1986; y <= 2026; y++) {
      const got = await page.evaluate(([y]) => { const s = window.__skin; s.yearF = y + 0.38; s.playing = false; window.__skinFrame(1e5 + y);
        const g = (id) => document.getElementById(id); return { share: g('share').textContent, sv: g('share').dataset.v, hit: g('hit').dataset.v,
          ht: g('hit').textContent, rd: g('reading').dataset.v, rt: g('reading').textContent, f: g('first12').dataset.v, year: g('year').textContent }; }, [y]);
      const fy = byYear[y].ge4;
      if (r === 'gistemp') {
        ok(Number(got.hit) === fy.hit, `hit ${y} ${tag}: page ${got.hit}, Field ${fy.hit}`);
        ok(got.ht.replace(/,/g, '') === String(fy.hit), `hit text ${y} ${tag}`);
        ok(Math.abs(Number(got.sv) - fy.share) < 0.006, `share ${y} ${tag}: page ${got.sv}, Field ${fy.share}`);
        ok(got.share === (100 * fy.hit / fy.pixels).toFixed(1) + ' %', `share text ${y} ${tag}: ${got.share}`); // one rounding, from the Field's count
        ok(got.year.startsWith(String(y)), `year ${y} ${tag}`);
      }
      const want = res.warming[readings[r]][String(y)];
      if (want === undefined) ok(got.rd === '' && /no annual reading/.test(got.rt), `reading ${r} ${y} absent ${tag}`);
      else ok(Number(got.rd) === want, `reading ${r} ${y} ${tag}: page ${got.rd}, Field ${want}`);
      if (y === 2016) { const c = res.crossing_1p2[cross[r]]; ok(got.f === (c === null ? 'none' : c), `first 1.2 ${r} ${tag}: page ${got.f}, Field ${c}`); }
    }
  }

  // the text: every figure stands as the Field's files give it
  const k = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-k]')].map((e) => [e.dataset.k, e.textContent.trim()])));
  const num = (s) => Number(String(s).replace(/,/g, '').replace(/[^0-9.\-].*$/, ''));
  ok(num(k.n) === res.years[0].ge4.pixels, 'text n ' + tag);
  ok(num(k.mask) === res.reef_pixels, 'text mask ' + tag);
  const shares = res.years.filter((y) => y.year <= 2025).map((y) => [y.year, y.ge4.share]);
  ok(num(k.fifth) === shares.find(([, s]) => s >= 20)[0], 'text first fifth ' + tag);
  ok(num(k.majority) === shares.find(([, s]) => s > 50)[0], 'text majority ' + tag);
  ok(num(k.record) === shares.reduce((a, b) => (b[1] > a[1] ? b : a))[0], 'text record ' + tag);
  for (const y of [1998, 2010, 2016, 2024, 2026]) ok(num(k['s' + y]) === Number((100 * byYear[y].ge4.hit / byYear[y].ge4.pixels).toFixed(1)), `text share ${y} ${tag}`);
  ok(num(k.ever2025) === Number(res.cumulative.find((c) => c.year === 2025).ever_ge4.toFixed(1)), 'text ever 2025 ' + tag);
  ok(num(k.never) === res.never_ge4_1986_2025, 'text never ' + tag);
  ok(num(k.gcbe4) === res.windows['gcbe4_2023-01_to_2025-09'].ge4.share, 'text gcbe4 ' + tag);
  ok(res.noaa.gcbe4 === 84.4, 'NOAA 84.4 as the Field quotes it');
  for (const r of Object.keys(readings)) {
    ok(num(k[`w-${r}-2016`]) === Number(res.warming[readings[r]]['2016'].toFixed(2)), `text ${r} 2016 ${tag}`);
    const c = res.crossing_1p2[cross[r]];
    ok(c === null ? /^not by 2025/.test(k[`f-${r}`]) : num(k[`f-${r}`]) === Number(c), `text first 1.2 ${r} ${tag}`);
  }
  for (const r of ['t20', 't30']) ok(num(k[`w-${r}-2025`]) === Number(res.warming[readings[r]]['2025'].toFixed(2)), `text ${r} 2025 ${tag}`);

  // the descent: a cell's line under the planet is that cell's record
  const cell = await page.evaluate(() => { const s = window.__skin; s.yearF = 2016.38; s.lat = -18.3; s.lon = 147.4; s.target = -1; s.z = s.zT = 960;
    for (let i = 0; i < 90; i++) window.__skinFrame(2e5 + i * 16);
    const h = document.getElementById('here'); return { t: s.target, txt: h.textContent, lat: h.dataset.lat, lon: h.dataset.lon, depth: document.getElementById('depthlabel').textContent }; });
  const P = JSON.parse(pixRaw.toString().slice(pixRaw.indexOf('=') + 1).trim().replace(/;$/, ''));
  const bit = (y, i) => { const b = Buffer.from(P.bits[String(y)], 'base64'); return (b[i >> 3] >> (7 - (i & 7))) & 1; };
  ok(Math.abs(Number(cell.lat) - (89.975 - 0.05 * P.row[cell.t])) < 0.001 && Math.abs(Number(cell.lon) - (-179.975 + 0.05 * P.col[cell.t])) < 0.001, 'the cell is where the Field puts it ' + tag);
  ok(bit(2016, cell.t) === 1 ? /at bleaching level this year/.test(cell.txt) : !/this year/.test(cell.txt), 'the cell line matches its bit ' + tag);
  ok(/below the surface/.test(cell.depth), 'under the surface ' + tag);
  // under the surface the window overhead holds light, and the water below holds none
  const px = await page.evaluate(() => { const c = document.getElementById('gl'), g = c.getContext('webgl2'); const a = new Uint8Array(4), b = new Uint8Array(4);
    g.readPixels(c.width >> 1, c.height >> 1, 1, 1, g.RGBA, g.UNSIGNED_BYTE, a); return [...a]; });
  ok(px[0] + px[1] + px[2] > 60, `the window overhead is lit ${tag}: ${px}`);
  const dark = await page.evaluate(() => { const s = window.__skin; s.pitchU = 10; window.__skinFrame(3e5); const c = document.getElementById('gl'), g = c.getContext('webgl2'); const a = new Uint8Array(4);
    g.readPixels(c.width >> 1, Math.round(c.height * 0.15), 1, 1, g.RGBA, g.UNSIGNED_BYTE, a); return [...a]; });
  ok(dark[0] + dark[1] + dark[2] < 30, `the water below is empty ${tag}: ${dark}`);
  await page.click('#snd'); await page.waitForTimeout(300);
  ok(errs.length === 0, `no errors ${tag}: ${errs.slice(0, 3).join(' | ')}`);
  await page.close();
}
await browser.close(); server.close();
console.log(JSON.stringify({ checks: pass + fail, failed: fail, fails: fails.slice(0, 20) }, null, 1));
fs.writeFileSync(path.join(HERE, 'check', 'last-run.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), checks: pass + fail, failed: fail, fails }, null, 1) + '\n');
process.exit(fail ? 1 : 0);
