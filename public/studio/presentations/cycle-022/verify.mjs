// The presentation is the work as it stands: the page, its code, its data and meta.json must be byte-identical to
// works/2026-12-20-skin-deep/, and the page must open without errors, say it is presented, draw on WebGL2, and at the
// clock's end over Pompey hold what the work holds: ten lines, eight on the floor, and two that hang with their foot and
// head as high as the years they name are far on the day of this run. The work's own check.mjs reads every number of the
// page against the siblings' files; this one checks that this is that page.
// node verify.mjs (from anywhere; it serves its own folder)
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import crypto from 'crypto'; import http from 'http';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : '/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const here = path.dirname(new URL(import.meta.url).pathname), work = path.join(here, '../../works/2026-12-20-skin-deep');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files = ['index.html', 'data.js', 'pixels.js', 'reef.js', 'work.js', 'land.png', 'meta.json'];
const same = files.map((f) => [f, fs.existsSync(path.join(here, f)) && sha(path.join(here, f)) === sha(path.join(work, f))]);
const extra = fs.readdirSync(here).filter((f) => !files.includes(f) && !['SUMMARY.md', 'verify.mjs'].includes(f));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(here, u === '/' ? 'index.html' : u.slice(1));
  if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((go) => server.listen(0, '127.0.0.1', go));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.__skin);
await page.evaluate(() => { window.__skinStop = true; }); await page.waitForTimeout(500);
const face = await page.textContent('#wip'), day = Date.now();
const g = await page.evaluate(() => { const s = window.__skin, C = window.__skinCounts, P = window.PIX107, i = C.PLACES.counted(); s.playing = false; s.snap = true; s.scaleLock = 0.1; s.target = i; s.fly = null; s.lastTarget = -2;
  s.lat = 89.975 - 0.05 * P.row[i]; s.lon = -179.975 + 0.05 * P.col[i]; s.z = s.zT = 1000; s.yearF = 2026.999; let t = 1e6; window.__skinFrame(t); if (s.fall) s.fall.t = 1e3; for (let k = 0; k < 3; k++) { s.lastHud = -1; window.__skinFrame(t += 16); }
  return { cells: C.N, webgl2: !!document.getElementById('gl').getContext('webgl2'), note: document.getElementById('under').textContent, lines: C.reef().lines.map((q) => ({ id: q.id, hung: !!q.hung, foot: q.foot, head: q.head, depth: q.depth })) }; });
await browser.close(); server.close();
const Y = new Date(day).getUTCFullYear(), now = Y + (day - Date.UTC(Y, 0, 1)) / (Date.UTC(Y + 1, 0, 1) - Date.UTC(Y, 0, 1));
const said = (y, m, d) => y + (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)), T = { OR01: [said(2001, 9, 6), 30, 50], BR12: [said(2012, 7, 13), 20, 30] };
const hung = g.lines.filter((q) => q.hung), hangs = hung.length === 2 && hung.every((q) => { const [at, lo, hi] = T[q.id]; return Math.abs(q.foot - q.depth * Math.max(0, 1 - (now - at) / lo)) < 0.01 && Math.abs(q.head - q.depth * Math.max(0, 1 - (now - at) / hi)) < 0.01; });
const ok = same.every(([, s]) => s) && !extra.length && !errors.length && /^Presented 22 December 2026 · the Studio, cycle 022/.test(face) && g.webgl2 && g.cells === 54765 && g.lines.length === 10 && hangs;
console.log(JSON.stringify({ identical: same.every(([, s]) => s) ? 'all ' + same.length : same.filter(([, s]) => !s).map(([f]) => f), extra, errors, face, cells: g.cells, lines: g.lines.length,
  hang: hung.map((q) => `${q.id} foot ${q.foot.toFixed(2)} m, head ${q.head.toFixed(2)} m of ${q.depth.toFixed(2)}`), note: g.note, ok }, null, 1));
process.exit(ok ? 0 : 1);
