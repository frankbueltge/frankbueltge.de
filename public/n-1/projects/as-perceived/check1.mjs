// Project 29, session 1: the registered check with a second tool. JavaScript, own CSV reader, no code shared with count1.py.
// Usage: node check1.mjs <folder of force/YYYY-MM.csv>. Writes check1.json beside this file, against session1.json and explore1.json.
import fs from 'node:fs';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));

function rows(text, onRow) {            // RFC 4180 reader: one state machine over characters
  let cell = '', row = [], q = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); cell = ''; onRow(row); row = []; }
    else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); onRow(row); }
}
const FOUR = { White: 1, Black: 1, Asian: 1, Other: 1 };
function group(said) {                  // the person's word, from the phrase; "?" marks the 2001-census "Chinese or other" heading
  const s = said.trim();
  if (s === '' || /not stated/i.test(s)) return '';
  if (/^chinese or other/i.test(s)) return '?';
  return s.split(/[\s/]/)[0];
}
if (!isMainThread) {
  const t = { persons: 0, own_none: 0, comparable: 0, differ: 0, o9: 0, o9differ: 0, mixed_Black: 0, mixed_White: 0, mixed_Asian: 0, mixed_Other: 0, rows: 0 };
  for (const f of workerData) {
    let h = null;
    rows(fs.readFileSync(f, 'utf8'), (r) => {
      if (!h) { h = Object.fromEntries(r.map((n, i) => [n, i])); return; }
      t.rows++;
      if (!r[h.Type].startsWith('Person')) return;
      t.persons++;
      const said = r[h['Self-defined ethnicity']], wrote = r[h['Officer-defined ethnicity']].trim(), g = group(said);
      if (g === '') { t.own_none++; return; }
      if (g === 'Mixed') { if (FOUR[wrote]) t['mixed_' + wrote]++; return; }
      if (!FOUR[wrote] || / - Chinese/.test(said)) return;
      if (g === '?') { t.o9++; if (wrote !== 'Other') t.o9differ++; return; }
      t.comparable++;
      if (g !== wrote) t.differ++;
    });
  }
  parentPort.postMessage(t);
} else {
  const src = process.argv[2];
  const files = fs.readdirSync(src).flatMap((d) => fs.readdirSync(path.join(src, d)).map((f) => path.join(src, d, f)));
  const parts = [[], [], [], []];
  files.forEach((f, i) => parts[i % 4].push(f));
  const got = await Promise.all(parts.map((p) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: p }); w.on('message', ok); w.on('error', no); })));
  const t = got.reduce((a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {});
  const S = JSON.parse(fs.readFileSync(path.join(here, 'session1.json'))), X = JSON.parse(fs.readFileSync(path.join(here, 'explore1.json')));
  const m = S.matrix_own_by_officer.Mixed;
  const want = { persons: S.searches_of_a_person, own_none: S.own_none, comparable: S.comparable, differ: S.differ, mixed_Black: m.Black, mixed_White: m.White, mixed_Asian: m.Asian, mixed_Other: m.Other };
  const fig = Object.entries(want).map(([k, v]) => ({ figure: k, count1: v, check: t[k], equal: v === t[k] }));
  const extra = [{ figure: 'comparable, corrected', explore1: X.corrected.comparable, check: t.comparable + t.o9 }, { figure: 'differ, corrected', explore1: X.corrected.differ, check: t.differ + t.o9differ }].map((e) => ({ ...e, equal: e.explore1 === e.check }));
  const out = { tool: 'node ' + process.version, files: files.length, rows: t.rows, rows_equal: t.rows === S.rows, figures: fig, equal: fig.filter((x) => x.equal).length + ' of ' + fig.length, correction: extra };
  fs.writeFileSync(path.join(here, 'check1.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(out, null, 1));
}
