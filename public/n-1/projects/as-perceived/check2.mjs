// Project 29, session 2: the registered check with a second tool. JavaScript, own CSV reader, written after count2.py had run, no code shared with it.
// Usage: node check2.mjs <folder of force/YYYY-MM.csv>. Writes check2.json beside this file, against session2.json. It reads session2's sorted values by its own rules, not values2.json.
import fs from 'node:fs';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
function* rows(text) {
  const re = /("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/y;           // one field and what ends it
  let row = []; re.lastIndex = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  while (re.lastIndex < text.length) {
    const m = re.exec(text); row.push(m[1].startsWith('"') ? m[1].slice(1, -1).replaceAll('""', '"') : m[1]);
    if (m[2] !== ',') { yield row; row = []; }
  }
}
const Q = {
  drugs: ['o', (o) => o === 'Controlled drugs'], weapons: ['o', (o) => /weapon|firearm|crossbow|threaten or harm/i.test(o)], theft: ['o', (o) => /stolen|theft/i.test(o)],
  section60: ['l', (l) => /section 60\)/.test(l)], nothing: ['r', (r) => /no further action/i.test(r)], arrest: ['r', (r) => /arrest/i.test(r)], clothes: ['c', (c) => c === 'True'],
};
if (!isMainThread) {
  const M = {};
  for (const f of workerData) {
    const force = path.basename(path.dirname(f)); let h;
    for (const r of rows(fs.readFileSync(f, 'utf8'))) {
      if (!h) { h = Object.fromEntries(r.map((n, i) => [n, i])); continue; }
      if (r[h.Type] === 'Vehicle search' || !/^Person/.test(r[h.Type])) continue;
      const said = r[h['Self-defined ethnicity']].trim(), wrote = r[h['Officer-defined ethnicity']].trim();
      if (wrote !== 'Black' && wrote !== 'White') continue;
      const mid = /^Mixed.* - White and Black (Caribbean|African)/.test(said);
      const pole = !mid && !/not stated/i.test(said) && said.startsWith(wrote);
      if (!mid && !pole) continue;
      const sex = r[h.Gender].trim(), age = r[h['Age range']].trim();
      if (!sex || !age) continue;
      const v = { o: r[h['Object of search']].trim(), l: r[h.Legislation].trim(), r: r[h.Outcome].trim(), c: r[h['Removal of more than just outer clothing']].trim() };
      if (/unavailable/i.test(v.o)) v.o = '';
      const s = [force, r[h.Date].slice(0, 4), sex, age].join('|'), g = (mid ? 0 : 2) + (wrote === 'Black' ? 0 : 1);
      for (const q in Q) { const x = v[Q[q][0]]; if (!x) continue; const a = ((M[q] ??= {})[s] ??= [0, 0, 0, 0, 0, 0, 0, 0]); a[g]++; if (Q[q][1](x)) a[4 + g]++; }
    }
  }
  parentPort.postMessage(M);
} else {
  const src = process.argv[2], parts = [[], [], [], []];
  const files = fs.readdirSync(src).flatMap((d) => fs.readdirSync(path.join(src, d)).map((f) => path.join(src, d, f)));
  files.forEach((f, i) => parts[i % 4].push(f));
  const got = await Promise.all(parts.map((p) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: p }); w.on('message', ok); w.on('error', no); })));
  const fig = {}; const S = JSON.parse(fs.readFileSync(path.join(here, 'session2.json'))).same_force_year_gender_age.black;
  for (const q in Q) {
    const all = {};
    for (const g of got) for (const s in g[q] || {}) { const a = (all[s] ??= Array(8).fill(0)); g[q][s].forEach((x, i) => { a[i] += x; }); }
    let W = 0, d = 0, nb = 0, nw = 0;
    for (const s in all) { const [b, w, B, Wh, yb, yw] = all[s]; if (b && w && B >= 10 && Wh >= 10) { const k = 1 / (1 / b + 1 / w); W += k; d += k * (yb / b - yw / w); nb += b; nw += w; } }
    if (q === 'drugs') { fig['searches used, written Black'] = [S[q].searches.MX, nb]; fig['searches used, written White'] = [S[q].searches.MW, nw]; }
    fig['gap, ' + q] = [S[q].gap, d / W];
  }
  const out = { tool: 'node ' + process.version, figures: Object.entries(fig).map(([figure, [count2, check]]) => ({ figure, count2, check, equal: count2.toFixed(6) === check.toFixed(6) })) };
  out.equal = out.figures.filter((x) => x.equal).length + ' of ' + out.figures.length;
  fs.writeFileSync(path.join(here, 'check2.json'), JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out, null, 1));
}
