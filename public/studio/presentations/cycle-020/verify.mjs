// The presentation is the work as it stands: index.html, work.js, data.js, meta.json, record.json and pages.json must be
// byte-identical to works/2026-11-29-not-required/, and the page must open without errors, say it is presented, draw the
// hall on WebGL2 and run: on 8 July, the day of the harm, two red threads lie open on the left floor (Westinghouse's EN
// 58325 and ABB's EN 58330) and nothing is posted open on the right; at the end of the record no thread is open, four
// cards lie on the floor and every one is written, three in their senders' answers and ABB's with its close; the page's
// figures say four open evaluations, three filed as interim reports, all answers the senders' own. State 5, after the
// presentation (2 December): the face says so; at the end of the record one card more lies on the floor, ABB's after its
// close, and the pale thread runs from the close to it; ABB's tag marks the two days the log changed its words.
// The work's own check.mjs reads every number of the page against the data; this one checks that this is that page.
// node verify.mjs (from this folder; it serves the folder itself)
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import crypto from 'crypto'; import http from 'http';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url); const { chromium } = require('playwright');
const here = path.dirname(new URL(import.meta.url).pathname), work = path.join(here, '../../works/2026-11-29-not-required');
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const files = ['index.html', 'work.js', 'data.js', 'meta.json', 'record.json', 'pages.json'];
const same = files.map((f) => [f, fs.existsSync(path.join(here, f)) && sha(path.join(here, f)) === sha(path.join(work, f))]);
const extra = fs.readdirSync(here).filter((f) => !files.includes(f) && !['SUMMARY.md', 'verify.mjs'].includes(f));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(here, u === '/' ? 'index.html' : u.slice(1));
  if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1100, height: 820 } })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForTimeout(900);
const face = await page.evaluate(() => document.querySelector('.wip').textContent);
const gl = await page.evaluate(() => window.__nr.path);
await page.click('#goQuiet'); await page.waitForTimeout(300);
const at = async (t) => { await page.evaluate((t) => { const a = window.__nr; a.play(false); a.stop(); a.set(t); }, t); await page.waitForTimeout(400);
  return page.evaluate((t) => ({ c: window.__nr.counts(t), open: window.__nr.threads(t).filter((x) => x.s && x.s.open).map((x) => x.n),
    shown: document.querySelector('#status [data-k="open"]').textContent }), t); };
const harm = await at(188.6);                                   // 8 July 2026, the day the maker's agents reached the internet
const end = await at(await page.evaluate(() => window.__nr.END - 0.01));
const after = await page.evaluate(() => { const a = window.__nr.after(window.__nr.END - 0.01); return a && a.s ? { z0: a.s.z0, z1: a.s.z1, card: a.zCard } : null; });
await page.waitForTimeout(400);
const chg = await page.evaluate(() => window.__nr.face(58330).chg);
const figs = await page.evaluate(() => Object.fromEntries(['open_n', 'open_labelled', 'open_answered', 'open_answered_by_other', 'part21']
  .map((k) => [k, Array.from(document.querySelectorAll(`main [data-k="${k}"]`)).map((e) => e.textContent)])));
await browser.close(); server.close();
const ok = same.every(([, s]) => s) && !extra.length && !errors.length && /^Presented 1 December 2026 · state 5, after the presentation, 2 December/.test(face) && gl === 'webgl2' &&
  end.c.after === 1 && !!after && Math.abs(after.z1 - after.card) < 1e-6 && after.z0 < after.z1 && chg === 2 &&
  harm.c.open === 2 && harm.open.join() === '58325,58330' && harm.shown === '2' && harm.c.hangingR === 0 &&
  end.c.open === 0 && end.open.length === 0 && end.c.days === 4 && end.c.answered === 4 && end.shown === '0' &&
  figs.open_n.length === 3 && figs.open_n.every((x) => x === '4') && figs.open_labelled.join() === '3' && figs.open_answered.join() === '3' &&
  figs.open_answered_by_other.join() === '0' && figs.part21.length === 2 && figs.part21.every((x) => x === '22');
console.log(JSON.stringify({ identical: same.filter(([, s]) => !s).length ? Object.fromEntries(same.filter(([, s]) => !s)) : 'all ' + same.length, extra, errors, face, gl,
  harm: { open: harm.open, shown: harm.shown, hangingR: harm.c.hangingR }, end: { open: end.c.open, cards: end.c.days, written: end.c.answered, shown: end.shown, after: end.c.after }, afterThread: after, changesMarked: chg, figs, ok }));
process.exit(ok ? 0 : 1);
