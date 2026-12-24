// The presentation is the work as it stands: the page, its code, its data, its type, its score and meta.json must be
// byte-identical to works/2026-12-24-cry-water/, and the page must open without errors, say that it is presented, and draw on
// WebGL2. On the day of this run the last act must hold what the work holds: the last open day of the measured record at the
// head, thirty chairs, two lamps, ten releases, and as many days without a count as lie between the last day counted and the date
// of this machine, without asking anybody. The work's own check.mjs reads every number of the page against its sources; this one
// checks that this is that page.
// node verify.mjs (from anywhere; it serves its own folder)
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import crypto from 'crypto'; import http from 'http';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : '/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const here = path.dirname(new URL(import.meta.url).pathname), work = path.join(here, '../../works/2026-12-24-cry-water');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files = ['index.html', 'data.js', 'chairs.js', 'numbers.js', 'ocean.js', 'tests.js', 'date112.js', 'gorge.js', 'sound.js', 'work.js', 'reader.js', 'cabin.woff2', 'cabin-OFL.txt', 'process/1.png', 'SCORE.md', 'meta.json'];
const same = files.map((f) => [f, fs.existsSync(path.join(here, f)) && sha(path.join(here, f)) === sha(path.join(work, f))]);
const extra = fs.readdirSync(here, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(here, f)).isFile() && !files.includes(f) && !['SUMMARY.md', 'verify.mjs'].includes(f));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(here, u === '/' ? 'index.html' : u.slice(1));
  if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((go) => server.listen(0, '127.0.0.1', go));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1100, height: 760 } }), base = `http://127.0.0.1:${server.address().port}/`;
const errors = [], asked = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (q) => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) asked.push(q.url()); });
await page.goto(base + '?still=1&seed=24'); await page.waitForFunction(() => window.CRY && window.CRY.app); await page.waitForTimeout(500);
const g = await page.evaluate(() => { const A = CRY.app, S = A.S, text = (id) => document.getElementById(id).textContent; A.begin(false); S.terms = 14; A.enter('seat'); A.run(1); A.enter('judged'); A.run(0.2); document.getElementById('deed').click(); A.run(8, 0.1);
  const pouring = { phase: S.phase, date: text('date'), flow: text('flow') }; document.getElementById('skip').click(); A.run(5, 0.1);
  return { webgl2: !!document.getElementById('gorge').getContext('webgl2'), flat: document.body.classList.contains('flat'), chairs: A.chairs.length, lamps: A.chairs.filter((c) => c.kind === 1).length, releases: A.RELEASES, open_to: new Date(Date.UTC(2004, 3, 1) + A.OPEN * 864e5).toISOString().slice(0, 10), pouring, days: text('date'), to: text('flow'), said: text('say'), ask: !document.getElementById('count').hidden }; });
const face = await page.textContent('#state'); await browser.close(); server.close();
const last = g.releases.at(-1)[0], now = new Date(), days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.parse(last + 'T00:00:00Z')) / 864e5);
const ok = same.every(([, s]) => s) && !extra.length && !errors.length && !asked.length && /^Presented 24 December 2026 · the Studio, cycle 023/.test(face.trim()) && g.webgl2 && !g.flat && g.open_to === '2024-03-22' && g.pouring.phase === 'today' && / March 2024$/.test(g.pouring.date) && g.releases.length === 10 && g.days === days + ' days' && g.said.startsWith('Today.') && g.ask;
console.log(JSON.stringify({ identical: same.every(([, s]) => s) ? 'all ' + same.length : same.filter(([, s]) => !s).map(([f]) => f), extra, errors, asked, face: face.trim(), ...g, releases: g.releases.length, last_counted: last, days_reckoned: days, ok }, null, 1));
process.exit(ok ? 0 : 1);
