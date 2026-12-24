// The second tool. Written after count1.py, in another language, sharing no code and no rows with it: it reads the workbooks themselves.
//   node check1.mjs <folder with the .xlsx files> [table of CMS Health Deficiencies, csv] > check1.json
// The definitions are those of SELECTION.md; the word lists and the way a length of time is found (walking over words, no single pattern) are its own.
import { spawn } from "node:child_process";
import { createReadStream, readdirSync, readFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

const HERE = dirname(fileURLToPath(import.meta.url));
const xml = s => s.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|quot|apos|amp);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" }[e.toLowerCase()]);

// pieces of a stream between one tag and the next
async function* pieces(book, inner, end) {
  const p = spawn("unzip", ["-p", book, inner]); p.stdout.setEncoding("utf8"); let rest = "";
  for await (const chunk of p.stdout) {
    rest += chunk; let from = 0, at;
    while ((at = rest.indexOf(end, from)) >= 0) { yield rest.slice(from, at); from = at + end.length; }
    rest = rest.slice(from);
  }
}
const colOf = r => { let n = 0; for (const c of r) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

// ---- language
const BUTTON = /\bcall(?:ing)?[ -]?(?:lights?|bells?|buttons?|cords?|devices?|pendants?|pads?|strings?|systems?|buzzers?)\b|\bnurse[ -]call\b/i;
const SHORT = /\b(?:the|her|his|their|my|a) (?:light|bell|buzzer)s?\b|\blights? (?:on|off|is|are|was|were)\b/i;
const tidy = t => t.replace(/_x000D_/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").replace(/\b([ap])\. ?m\./gi, "$1m").replace(/\b(mrs?|ms|dr|nos?|approx|mins?|hrs?|vs|etc|rm|st)\.(?= )/gi, "$1");
function split(t) {
  t = tidy(t); const out = []; let from = 0;
  for (let i = 0; i < t.length; i++) {
    if (!".!?".includes(t[i])) continue;
    let j = i + 1; while (j < t.length && "\"')]".includes(t[j])) j++;
    const gap = t[j] === " "; let k = j; while (t[k] === " ") k++;
    let q = k; while (q < t.length && "\"'([".includes(t[q])) q++;
    const next = t[q] || "", after = t[q + 1] || "";
    if (gap ? /[A-Z0-9#]/.test(next) : /[A-Z]/.test(next) && /[a-z]/.test(after) && /[a-z)\]"']/.test(t[i - 1] || "")) { out.push(t.slice(from, j)); from = k; i = k - 1; }
  }
  out.push(t.slice(from)); return out.map(s => s.trim()).filter(Boolean);
}
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, ninety: 90 };
const words = s => [...s.matchAll(/\d+(?:\.\d+)?(?:\/\d+)?|[A-Za-z]+(?:'[a-z]+)?|\S/g)].map(m => ({ w: m[0].toLowerCase(), a: m.index, b: m.index + m[0].length }));
const isMin = w => /^min(ute)?s?$/.test(w || ""), isHour = w => /^(hours?|hrs?)$/.test(w || "");
function amount(T, i, s) { // [value, next index]
  const w = T[i]?.w; if (!w) return null;
  if (/^\d/.test(w)) {
    if (/[:/.\w]/.test(s[T[i].a - 1] || " ") && T[i].a) return null;
    if (w === "1/2") return [0.5, i + 1];
    if (w.includes("/")) return null;
    if (T[i + 1]?.w === "1/2") return [+w + 0.5, i + 2];
    return [+w, i + 1];
  }
  if (w in TENS) { const d = T[i + 1]?.w === "-" ? 2 : 1; const n = ONES.indexOf(T[i + d]?.w || ""); return n > 0 && n < 10 ? [TENS[w] + n, i + d + 1] : [TENS[w], i + 1]; }
  const n = ONES.indexOf(w); if (n > 0) return [n, i + 1];
  if (w === "a" || w === "an") return [1, i + 1];
  return null;
}
function lengths(s) { // [{a, b, v}]
  const T = words(s), out = [];
  for (let i = 0; i < T.length; i++) {
    const w = T[i].w; let j;
    if (["for", "several", "few", "couple", "many"].includes(w)) { j = i + 1; if (T[j]?.w === "of") j++; if (isHour(T[j]?.w) && /s$/.test(T[j].w)) { out.push({ a: T[i].a, b: T[j].b, v: null }); i = j; continue; } }
    if (w === "half") { j = i + 1; while (["of", "-", "an", "a"].includes(T[j]?.w)) j++; if (isHour(T[j]?.w)) { out.push({ a: T[i].a, b: T[j].b, v: 30 }); i = j; continue; } }
    const q = amount(T, i, s); if (!q) continue;
    let v = q[0]; j = q[1]; let lo = null;
    if (["to", "or", "-", "and"].includes(T[j]?.w)) { const r = amount(T, j + 1, s); if (r && r[0] > v) { let k = r[1]; if (T[k]?.w === "-") k++; if (isMin(T[k]?.w) || isHour(T[k]?.w)) { lo = v; j = r[1]; } } }
    if (T[j]?.w === "-") j++;
    const unit = T[j]?.w; if (!isMin(unit) && !isHour(unit)) continue;
    let end = j, m = (lo ?? v) * (isHour(unit) ? 60 : 1);
    if ((w === "a" || w === "an") && isMin(unit)) continue;
    if (isHour(unit) && lo === null) {
      let k = j + 1; if (T[k]?.w === ",") k++; if (T[k]?.w === "and") k++;
      if (["a", "one"].includes(T[k]?.w) && T[k + 1]?.w === "half") { m += 30; end = k + 1; }
      else if (T[k]?.w === "a" && T[k + 1]?.w === "-" && T[k + 2]?.w === "half") { m += 30; end = k + 2; }
      else { const r = amount(T, k, s); if (r) { let e = r[1]; if (T[e]?.w === "-") e++; if (isMin(T[e]?.w)) { m += r[0]; end = e; } } }
    }
    out.push({ a: T[i].a, b: T[end].b, v: m }); i = end;
  }
  // "30 minutes to an hour": one length, the lower end
  const one = [];
  for (const d of out) { const l = one[one.length - 1]; if (l && l.v && d.v && /^\s*(?:to|or|-|and|up to|and up to|and sometimes)\s*(?:about|over|even|up to)?\s*$/i.test(s.slice(l.b, d.a))) { l.b = d.b; l.v = Math.min(l.v, d.v); } else one.push({ ...d }); }
  return one;
}
const RATE = /\b(?:every|each|last|past|previous|next|first|q|per|age)\s*$/i, AFTER = /^[- ]?(?:ago|earlier|prior|old|shifts?|checks?|a day|per day|per week|a week|period|supply|notice|nursing|care|survey|report|after (?:meals|admission|the fall|the incident)|(?:before|after) (?:breakfast|lunch|dinner|supper|meals?|bed|the shift|the end))\b/i;
const OUGHT = /\b(?:should|expect\w*|goal|supposed|must|ideal\w*|target|maximum|policy|policies|try|tries|aim\w*|requir\w*|standard)\b/i, CAP = /\b(?:within|under|less than|no (?:more|longer) than)\s+(?:a |the )?(?:about |approximately |maximum of )?$/i, NO = /\b(?:not|never|nobody|no ?one|nor)\b|n't\b/i;
const LONGING = /\bwait|\bt(?:ook|akes?|aking|aken)\b|\bunanswered|\brespon[ds]|\banswer|\bno ?(?:one|body|staff)\b|\bnever\b|\bto (?:come|get|be)\b|\bbefore (?:any|some|staff|they|the|he|she|a|an|help|getting|being|receiv\w*)\b|\b(?:been|was|were|stay\w*|remain\w*|left|kept|went|go|goes) (?:\w+ )?(?:on|lit|ringing|going|activated|sitting|lying|laying|in)\b|\b(?:sat|lay|laid|sit|lie|sitting|lying|laying)\b|\bringing\b|\b(?:on|activated) for\b|\blong(?:er|est)?\b|\bup to\b|\bcame\b|\barriv|\breturned\b|\bget (?:help|assist|changed|some)|\bassist/i;
function sort(s, d) {
  const pre = s.slice(0, d.a), post = s.slice(d.b);
  if (RATE.test(pre) || AFTER.test(post) || d.v > 1440) return "other";
  const small = d.v === null || d.v <= 60;
  if (small && (OUGHT.test(pre.slice(-70)) || (CAP.test(pre) && !NO.test(pre.slice(-45))))) return "expected";
  return LONGING.test(s.slice(Math.max(0, d.a - 90), d.b + 90)) ? "told" : "other";
}
const FAR = [/\b(?:out of|outside|outside of|beyond|away from|nowhere near|unable to|could ?not|couldn't|cannot|can't|not able to|without)\b[^.;]{0,40}?\breach/i, /(?:\bnot|n't) (?:\w+ ){0,3}?(?:with)?in\b[^.;]{0,40}?\breach/i, /\bfail\w* to (?:ensure|keep|place|have|provide|make|maintain|put|leave)[^.;]{0,120}?\b(?:with)?in\b[^.;]{0,40}?\breach/i, /(?:\bnot|n't) (?:\w+ )?accessible|\binaccessible/i];
const DARK = /\b(?:turn|shut|switch|click)(?:s|es|ed|ing|ting)?\b[^.;]{0,50}?\boff\b|\b(?:cancel|deactivat|silenc|reset|clear)\w*\b[^.;]{0,30}?\b(?:call|light|bell)/i;
const LEFT = /\b(?:without|never|not|left|another|again|busy)\b|n't\b|\b(?:leav|ignor|return|wait)\w*|\bwalk\w* (?:out|away|off)|\bforg[eo]t|\bc[oa]me back|\bcoming back|\bbe (?:right )?back|\bin a minute/i;

const decode = t => t.replace(/&(lt|gt|quot|apos|nbsp|rsquo|lsquo|ldquo|rdquo|ndash|mdash|frac12|amp|#39);/g, (m, e) => ({ lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "-", mdash: "-", frac12: "1/2", amp: "&", "#39": "'" })[e]);
function analyse(t) {
  if (!BUTTON.test(t)) return null;
  const ss = split(t), full = ss.map(s => BUTTON.test(s)), has = ss.map((s, i) => full[i] || (SHORT.test(s) && full.slice(Math.max(0, i - 3), i).some(Boolean)));
  const r = { reach: false, off: false, told: [], expected: [] };
  ss.forEach((s, i) => {
    if (!has[i] && !has[i - 1]) return;
    if (has[i] && FAR.some(p => p.test(s))) r.reach = true;
    if (DARK.test(s) && LEFT.test(s + " " + (ss[i + 1] || ""))) r.off = true;
    for (const d of lengths(s)) { const k = sort(s, d); if (k !== "other") r[k].push([s.toLowerCase().replace(/\W+/g, " ").trim(), d.v]); }
  });
  return r;
}

async function book(path) {
  // the sheet first: which text stands in which row; then the strings, each read once
  const rows = []; let head = null;
  const cells = p => [...p.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)].map(m => [colOf(m[1]), /t="s"/.test(m[2]), (m[3] || "").match(/<v>(.*?)<\/v>/s)?.[1] ?? ""]);
  const names = []; { let n = 0; for await (const p of pieces(path, "xl/sharedStrings.xml", "</si>")) { names.push(xml([...p.matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map(m => m[1]).join(""))); if (++n > 60) break; } }
  const want = { home: /^facility_?id|provnum|ccn/i, date: /^(inspection|survey)_?date/i, grade: /scope/i, text: /inspection_?text|_text/i }; const at = {};
  for await (const p of pieces(path, "xl/worksheets/sheet1.xml", "</row>")) {
    const c = cells(p.slice(p.indexOf("<row")));
    if (!head) { head = c.map(([k, s, v]) => [k, s ? names[+v] : v]); for (const [w, pat] of Object.entries(want)) at[w] = head.find(h => pat.test(h[1]))[0]; continue; }
    const g = k => c.find(x => x[0] === at[k]) || [0, false, ""]; rows.push([g("home"), g("date"), g("grade"), g("text")].map(x => [x[1], x[2]]));
  }
  const textIds = new Set(rows.filter(r => r[3][0]).map(r => +r[3][1])), small = new Set(rows.flatMap(r => r.slice(0, 3).filter(x => x[0]).map(x => +x[1])));
  const raw = new Map(), mended = new Map(), str = new Map(); let n = -1;
  for await (const p of pieces(path, "xl/sharedStrings.xml", "</si>")) {
    n++; const isText = textIds.has(n), isSmall = small.has(n); if (!isText && !isSmall) continue;
    const t = xml([...p.slice(p.lastIndexOf("<si>")).matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(""));
    if (isSmall) str.set(n, t);
    if (isText) { const a = analyse(t); if (a) { raw.set(n, a); const parts = decode(t).split(/<\s*BR\s*\/?\s*>/i); mended.set(n, parts.length > 1 ? analyse(parts.map(x => x.trim()).filter(Boolean).map(x => /[.!?:]$/.test(x) ? x : x + ".").join(" ")) : a); } }
  }
  const val = ([s, v]) => s ? str.get(+v) : v; const res = {};
  for (const [name, map] of [["raw", raw], ["mended", mended]]) {
    const o = { grades: {}, button: 0, reach: 0, off: 0, told_rows: 0 }, told = new Map(), exp = new Map();
    for (const r of rows) {
      const g = val(r[2]).trim()[0]; o.grades[g] = (o.grades[g] || 0) + 1;
      const a = r[3][0] ? map.get(+r[3][1]) : null; if (!a) continue;
      o.button++; o.reach += a.reach; o.off += a.off; o.told_rows += a.told.length > 0; const where = val(r[0]) + "|" + val(r[1]);
      for (const [s, v] of a.told) told.set(where + "|" + s + "|" + v, v); for (const [s, v] of a.expected) exp.set(where + "|" + s + "|" + v, v);
    }
    o.told = [...told.values()].filter(Boolean); o.expected = [...exp.values()].filter(Boolean); o.expected_all = exp.size; o.rows = rows.length; res[name] = o;
  }
  return res;
}
const median = v => { const s = [...v].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

if (!isMainThread) { for (const b of workerData) parentPort.postMessage(await book(b)); }
else {
  const [dir, table] = process.argv.slice(2), { statSync } = await import("node:fs");
  const books = readdirSync(dir).filter(f => f.endsWith(".xlsx")).map(f => join(dir, f)).sort((a, b) => statSync(b).size - statSync(a).size), lots = [[], [], [], []], load = [0, 0, 0, 0];
  for (const b of books) { const k = load.indexOf(Math.min(...load)); lots[k].push(b); load[k] += statSync(b).size; }
  const all = []; await Promise.all(lots.map(l => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: l, resourceLimits: { maxOldGenerationSizeMb: 6000 } }); w.on("message", m => all.push(m)); w.on("error", no); w.on("exit", ok); })));
  const S = name => { const o = { rows: 0, button: 0, reach: 0, off: 0, told_rows: 0, grades: {}, told: [], expected: [], expected_all: 0 };
    for (const b of all) { const x = b[name]; for (const k of ["rows", "button", "reach", "off", "told_rows", "expected_all"]) o[k] += x[k]; for (const g in x.grades) o.grades[g] = (o.grades[g] || 0) + x.grades[g]; for (const v of x.told) o.told.push(v); for (const v of x.expected) o.expected.push(v); }
    return { rows: o.rows, grades: o.grades, button: o.button, reach: o.reach, off: o.off, told_rows: o.told_rows, told: o.told.length, told_median: median(o.told), ge60: o.told.filter(v => v >= 60).length, expected: o.expected_all, expected_median: median(o.expected) }; };
  const raw = S("raw"), mended = S("mended"), one = JSON.parse(readFileSync(join(HERE, "session1.json"))), off = (a, b) => +(100 * (a - b) / b).toFixed(2), tests = [];
  const T = (name, mine, theirs, ok) => tests.push({ name, mine, theirs, off_pct: typeof mine === "number" && typeof theirs === "number" ? off(mine, theirs) : undefined, held: ok }), near = (n, a, b) => T(n, a, b, Math.abs(a - b) <= 0.05 * b);
  T("rows and grades", raw.rows, one.rows, raw.rows === one.rows && Object.entries(one.grades).every(([g, n]) => raw.grades[g] === n));
  near("reports with the button", raw.button, one.call); near("out of reach", raw.reach, one.reach); near("switched off", raw.off, one.off); near("reports with a told wait", raw.told_rows, one.told_rows); near("distinct waits with a number", raw.told, one.told.with_minutes);
  near("share of an hour or more", +(100 * raw.ge60 / raw.told).toFixed(2), +(100 * one.told.ge60 / one.told.with_minutes).toFixed(2)); near("expected times", raw.expected, one.expected.distinct);
  T("middle told wait", raw.told_median, one.told.median, raw.told_median === one.told.median); T("middle expected time", raw.expected_median, one.expected.median, raw.expected_median === one.expected.median);
  const out = { tool: "check1.mjs, over the workbooks", tests, held: tests.filter(t => t.held).length, of: tests.length, raw, mended };
  if (table && existsSync(table)) {
    const g = {}; let n = 0, col = -1; const cut = l => { const o = []; let c = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { o.push(c); c = ""; } else c += ch; } o.push(c); return o; };
    for await (const l of createInterface({ input: createReadStream(table) })) { const c = cut(l); if (col < 0) { col = c.findIndex(h => /scope severity/i.test(h)); continue; } const x = (c[col] || "").trim()[0]; if (!x) continue; g[x] = (g[x] || 0) + 1; n++; }
    const af = o => { let a = 0, t = 0; for (const [k, v] of Object.entries(o)) { t += v; if ("ABCDEF".includes(k)) a += v; } return +(100 * a / t).toFixed(2); };
    out.second_source = { rows: n, grades: g, a_to_f_pct: af(g), here_pct: af(raw.grades), held: Math.abs(af(g) - af(raw.grades)) <= 1 };
  }
  console.log(JSON.stringify(out, null, 1));
}
