// The presentation is the work as it stands: both pages, their code, data and type, the score and meta.json must be byte-identical to
// works/2026-12-24-crossed-polars/, and nothing else may lie here but the summary and this script. The page must open without an error,
// ask no other host, draw on WebGL2 and say that it is presented. Then it is walked once in short: the last closing of each hole, the
// last of the old ice from close by, the last day read, two years like 2005 and the years since 2018. The whole account must find
// every file it names in this folder. The work's own check.mjs reads each number against its source; this one checks that this is that page.
// node verify.mjs (from anywhere; it serves its own folder; PLAYWRIGHT=<its package> CHANNEL=chrome for a browser that is already there)
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import crypto from 'node:crypto'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), work = path.join(here, '../../works/2026-12-24-crossed-polars');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files = ['index.html', 'record.html', 'data.js', 'mountain.js', 'rock.js', 'years.js', 'again.js', 'ice.js', 'sound.js', 'work.js', 'archivo.woff2', 'archivo-OFL.txt', 'process/1.png', 'closing-days.csv', 'given.json', 'harder.json', 'network.json',
  'calc/series.py', 'calc/fit.c', 'check/second-program.js', 'check/second-program.json', 'SCORE.md', 'meta.json'];
const same = files.map((f) => [f, fs.existsSync(path.join(here, f)) && sha(path.join(here, f)) === sha(path.join(work, f))]);
const extra = fs.readdirSync(here, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(here, f)).isFile() && !files.includes(f) && !['SUMMARY.md', 'verify.mjs'].includes(f));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(here, u === '/' ? 'index.html' : u.slice(1));
  if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(u === '/favicon.ico' ? 204 : 404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((go) => server.listen(0, '127.0.0.1', go)); const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1100, height: 760 } }), errors = [], asked = [];
page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('request', (q) => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) asked.push(q.url()); });
await page.goto(base + '#2022-10-20'); await page.waitForFunction('window.POLARS && POLARS.S.cam && POLARS.S.phase === "free"'); await page.evaluate('POLARS.hold()'); const face = (await page.textContent('#state')).trim();
const walked = await page.evaluate(() => { const P = POLARS, last = (k) => P.iso(P.WINTERS.map((w) => w[k]).filter((d) => d != null).at(-1)), text = (id) => document.getElementById(id).textContent, lay = (y) => { P.give(y); for (let k = 0; k < 3000 && (P.GV.next || P.A.year || P.GV.queue.length); k++) P.pass(1 / 30); };
  P.pass(6); const old = { day: P.iso(P.S.d), near: P.S.near > .95, says: text('first') };
  P.look(P.M.last); P.pass(1); const end = { day: P.iso(P.S.d), first: text('first'), second: text('second') };
  P.startGiving(); P.pass(7); lay(2005); const once = P.A.count(); lay(2005); const twice = P.A.count(); P.theYearsSince(); for (let k = 0; k < 6000 && (P.GV.row || P.A.year); k++) P.pass(1 / 30);
  return { webgl2: !!P.I.gl && P.I.gl instanceof WebGL2RenderingContext, flat: document.getElementById('stage').classList.contains('flat'), last_closed: [last('left'), last('right')], old, end, like_2005: [once, twice], since_2018: P.A.count(), said: P.S.said }; });
const account = await browser.newPage(); account.on('pageerror', (e) => errors.push(String(e))); account.on('request', (q) => { if (!q.url().startsWith(base)) asked.push(q.url()); }); await account.goto(base + 'record.html');
const own = [...new Set((await account.locator('a').evaluateAll((t) => t.map((a) => a.getAttribute('href')))).filter((h) => !/^(https?:|#|\.\/)/.test(h)))], lost = own.filter((h) => !fs.existsSync(path.join(here, h))), scripts = await account.locator('script').count(); await browser.close(); server.close();
const w = walked, ok = same.every(([, s]) => s) && !extra.length && !errors.length && !asked.length && /^Presented 31 December 2026 · the Studio, cycle 024/.test(face) && w.webgl2 && !w.flat && w.last_closed.join() === '2023-04-20,2022-03-16' && w.old.day === '2022-10-20' && w.old.near
  && w.end.day === '2025-09-30' && w.end.first === 'First hole thawed to its foot' && w.end.second === 'Second hole thawed to 15.6 m' && w.like_2005[1] === 48 && w.since_2018 === 0 && /in all 48/.test(w.said) && own.length > 6 && !lost.length && !scripts;
console.log(JSON.stringify({ identical: same.every(([, s]) => s) ? 'all ' + same.length : same.filter(([, s]) => !s).map(([f]) => f), extra, errors, asked, face, ...w, account: { files_named: own.length, lost, scripts }, ok }, null, 1));
process.exit(ok ? 0 : 1);
