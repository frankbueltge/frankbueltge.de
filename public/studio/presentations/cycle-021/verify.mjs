// The presentation is the work as it stands: index.html, work.js, text.js, data.js and meta.json must be byte-identical to
// works/2026-12-04-within-range/, and the page must open without errors, say it is presented, draw the sky on WebGL2 and
// hang what the work holds: twelve ranges, 41 calls (40 at 1.4, one on the plain), and the eight rings of the present,
// each at the height its passage states, the two that credit no source cold; the page's own figures say 8 statements,
// 2 uncredited, 5 ways of crediting. The work's own check.mjs reads every number of the page against the data and the
// siblings' files; this one checks that this is that page.
// node verify.mjs (from this folder; it serves the folder itself)
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import crypto from 'crypto'; import http from 'http';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : '/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const here = path.dirname(new URL(import.meta.url).pathname), work = path.join(here, '../../works/2026-12-04-within-range');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files = ['index.html', 'work.js', 'text.js', 'data.js', 'meta.json'];
const same = files.map((f) => [f, fs.existsSync(path.join(here, f)) && sha(path.join(here, f)) === sha(path.join(work, f))]);
const extra = fs.readdirSync(here).filter((f) => !files.includes(f) && !['SUMMARY.md', 'verify.mjs'].includes(f));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(here, u === '/' ? 'index.html' : u.slice(1));
  if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1100, height: 760 } })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/?still`); await page.waitForTimeout(1500);
const face = await page.evaluate(() => document.querySelector('.wip').textContent);
const sky = await page.evaluate(() => ({ path: window.__wr.path, el: window.__wr.sectors().length, calls: window.__wr.calls(), rings: window.__wr.present() }));
const figs = await page.evaluate(() => Object.fromEntries(['pres-n', 'pres-none', 'pres-ways', 'calls'].map((k) => [k, document.querySelector(`[data-k="${k}"]`).textContent])));
await browser.close(); server.close();
const D = JSON.parse(fs.readFileSync(path.join(here, 'data.js'), 'utf8').replace(/^[^=]*=\s*/s, '').replace(/;\s*$/, ''));
const P = D.present.statements;
const ringsOk = sky.rings.length === 8 && sky.rings.every((r) => { const x = P.find((y) => y.id === r.id); return x && r.lo === x.lo && r.hi === x.hi && r.cold === !x.credited; })
  && sky.rings.filter((r) => r.cold).length === 2;
const ok = same.every(([, s]) => s) && !extra.length && !errors.length && /^Presented 18 December 2026 · state 4 of 4/.test(face) && sky.path === 'webgl2' && sky.el === 12
  && sky.calls.length === 41 && sky.calls.filter((c) => c.past).length === 1 && sky.calls.filter((c) => !c.past).every((c) => Math.abs(c.y - 1.4) < 1e-9)
  && ringsOk && figs['pres-n'] === '8' && figs['pres-none'] === '2' && figs['pres-ways'] === '5' && figs.calls === '41';
console.log(JSON.stringify({ identical: same.filter(([, s]) => !s).length ? Object.fromEntries(same.filter(([, s]) => !s)) : 'all ' + same.length, extra, errors, face, path: sky.path,
  calls: sky.calls.length, rings: sky.rings.map((r) => r.id + ' ' + r.lo + (r.hi > r.lo ? '-' + r.hi : '') + (r.cold ? ' cold' : '')), figs, ok }));
process.exit(ok ? 0 : 1);
