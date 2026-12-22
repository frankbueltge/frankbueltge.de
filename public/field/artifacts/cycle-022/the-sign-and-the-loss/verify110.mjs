// Reading 110, state 4: read every figure the reading put on the page and hold it against the committed codes; and recount
// the within-summer test here, from the committed raw records, independently of sign110.py.
// Usage: node verify110.mjs [page.html] [--shot]   (writes process/4.png at 1100 px when --shot is given)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const C = J("codes110.json"), B = J("blind110.json"), Q = J("quotes110.json"), S = J("sign110.json"), R9 = J("results109.json");
const pageFile = process.argv.slice(2).find((a) => a.endsWith(".html"));
const url = pathToFileURL(pageFile ? path.resolve(pageFile) : path.join(here, "index.html")).href;
const sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
const tr = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "");
const word = (n) => ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"][n];
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }
const near = (name, a, b, tol) => eq(name + " " + a + " ~ " + b, Math.abs(a - b) <= tol, true);

// ---- independent recount: each sector's mean heat dose per year, and the change in cover over two report years
const keys = J("data107/reef-pixels.json").keys, SP = J("data109/sector-pixels.json").cells;
const buf = gunzipSync(readFileSync(path.join(here, "data107", "reef-dhw-max.i16.gz")));
const cube = new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), n = cube.length / keys.length;
const annual = keys.map((k, i) => [k, i]).filter(([k]) => k.length === 4), m26 = keys.map((k, i) => [k, i]).filter(([k]) => /^2026\d\d$/.test(k)).map((x) => x[1]);
const keep = []; for (let p = 0; p < n; p++) if (annual.every(([, i]) => cube[i * n + p] >= 0)) keep.push(p);
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const dose = (code, y) => mean(SP[code].map((i) => keep[i]).map((p) => (y < 2026 ? cube[annual.find(([k]) => +k === y)[1] * n + p] : Math.max(...m26.map((i) => cube[i * n + p])))) ) / 100;
const rows = [], one = [];
for (const f of readdirSync(path.join(here, "data108", "aims-ltmp")).filter((f) => /^sector-..-manta\.json$/.test(f))) {
  const code = f.slice(7, 9), by = {};
  for (const x of J("data108/aims-ltmp/" + f).filter((x) => x.variable === "HC")) { const y = +x.report_year; if (!by[y] || x.id > by[y].id) by[y] = x; }
  for (let y = 1986; y <= 2026; y++) {
    if (!(y + 1 in by)) continue;
    const d = dose(code, y);
    if (y - 1 in by) rows.push({ code, y, x: d, d: by[y + 1].mean / by[y - 1].mean - 1 });
    if (y in by) one.push({ code, y, x: d, d: by[y + 1].mean / by[y].mean - 1 });
  }
}
const ranks = (v) => v.map((a) => { let lo = 0, same = 0; for (const b of v) { if (b < a) lo++; else if (b === a) same++; } return lo + (same + 1) / 2; });
const pooled = (groups) => { let s = 0, p = 0, q = 0; for (const g of groups) { const a = ranks(g.map((r) => r.x)), b = ranks(g.map((r) => r.d)), m = (g.length + 1) / 2; a.forEach((v, i) => { s += (v - m) * (b[i] - m); p += (v - m) ** 2; q += (b[i] - m) ** 2; }); } return s / Math.sqrt(p * q); };
const groupsOf = (rs) => { const by = {}; for (const r of rs) (by[r.y] ||= []).push(r); return Object.fromEntries(Object.entries(by).filter(([, g]) => g.length >= 5 && Math.max(...g.map((r) => r.x)) >= 4)); };
const G = groupsOf(rows), G1 = groupsOf(one), T = S.two_step;
eq("sector-years", rows.length, 364);
eq("hot summers", Object.keys(G).join(), T.per_summer.map((p) => p.y).join());
eq("sector-summers", Object.values(G).flat().length, T.n);
near("within", pooled(Object.values(G)), T.rho_within, 0.001);
near("within, one step", pooled(Object.values(G1)), S.one_step.rho_within, 0.001);
for (const p of T.per_summer) { near("summer " + p.y, pooled([G[p.y]]), p.rho, 0.006); eq("fell " + p.y, G[p.y].filter((r) => r.d < 0).length, p.fell); }
const mark = pooled([G[2016], G[2017]]), rest = pooled(Object.entries(G).filter(([y]) => y !== "2016" && y !== "2017").map((x) => x[1]));
const ys = Object.keys(G); let pairs = 0, asLow = 0;
ys.forEach((a, i) => ys.slice(i + 1).forEach((b) => { pairs++; if (pooled([G[a], G[b]]) <= mark + 1e-9) asLow++; }));
eq("quotes found", [Q.found, Q.missing.length], [Q.passages, 0]);
const figs = C.calls.map((c) => c.world_loss?.figure || null), bf = B.calls.map((c) => c.world_loss?.figure || null);
const same = C.calls.filter((c, i) => c.id === B.calls[i].id && c.rests === B.calls[i].rests && figs[i] === bf[i]).length;
const grounds = (k) => C.calls.filter((c) => c.rests === k).length;
const chain = Object.fromEntries(C.chain.map((l) => [l.to, l])), at90 = Object.fromEntries(C.counted_at_90.map((x) => [x.year, x.share]));
const A = R9.reef_area.assessed;
const want = {
  "n-calls": word(C.calls.length), "first-call": "6 September 2001", "r-line": word(grounds("line")), "r-cause": word(grounds("cause")), "r-coral": word(grounds("coral")), "ag-n": word(same),
  "g04": at90[2004], "g08": at90[2008], "so21": tr(chain.SOUTER21.loss), "ev": C.marking_event.moderate_mortality, "area-lo": A.low.toFixed(1), "area-hi": A.high.toFixed(1),
  "in-s": word(ys.length), "in-n": T.n, "in-rho": sg(pooled(Object.values(G))), "in-lo": sg(T.ci_within[0]), "in-hi": sg(T.ci_within[1]), "one-rho": sg(pooled(Object.values(G1))), "one-lo": sg(S.one_step.ci_within[0]), "one-hi": sg(S.one_step.ci_within[1]),
  "mk-rho": sg(mark), "mk-n": G[2016].length + G[2017].length, "ot-rho": sg(rest), "ot-n": T.n - G[2016].length - G[2017].length, "mk-pairs": pairs,
};
eq("no pair as low", asLow, 1); eq("nine of nine", same, 9); eq("first call", C.calls[0].day, "2001-09-06");
const world = { G00: [at90[2000], at90[2000]], G04: [at90[2004], at90[2004]], G08: [at90[2008], at90[2008]], RLE: [A.low, A.high], IP19: [50, 50], ED21: [50, 50], SO21: [13.5, 13.5], GC25: [R9.world.headline, R9.world.to_2024], EV17: [15, 15] };

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } }), errors = [], w = width + " ";
  page.on("pageerror", (e) => errors.push(e.message)); page.on("requestfailed", (r) => errors.push(r.url()));
  await page.goto(url); await page.waitForSelector("#calls9 tr");
  for (const [k, v] of Object.entries(want)) { const got = await page.$$eval(`[data-k="${k}"]`, (l) => [...new Set(l.map((e) => e.textContent))]); eq(w + k, got.join("|"), v); }
  eq(w + "no blank figure", await page.$$eval("[data-k]", (l) => l.filter((e) => e.textContent === "–").length), 0);
  // the figure of the world: every mark at its value, nothing beyond half, and each call leads to what it cites
  const marks = await page.$$eval("#wlfig .wl", (l) => l.map((g) => [g.dataset.w, +g.dataset.lo, +g.dataset.hi, g.dataset.made]));
  eq(w + "marks", marks.length, 9);
  for (const [id, lo, hi] of marks) eq(w + id, [lo, hi], world[id]);
  eq(w + "largest", Math.max(...marks.map((m) => m[2])), 50);
  const pos = await page.evaluate(() => { const g = (id) => { const b = document.querySelector(`#wlfig [data-w=${id}] .mk`).getBoundingClientRect(); return b.left + b.width / 2; }; const d = document.querySelector("#wlfig .def").getBoundingClientRect(); return { a: g("G08"), b: g("ED21"), d: d.left + d.width / 2 }; });
  near(w + "scale", (pos.d - pos.b) / (pos.b - pos.a), 40 / 31, 0.03);
  for (const [c, cites] of [["VE09", "G08"], ["PK25", "IP19"], ["GTP25", "ED21,SO21"], ["none", ""]]) { await page.click(`button[data-call="${c}"]`); eq(w + "cites " + c, await page.$$eval("#wlfig .wl.on", (l) => l.map((g) => g.dataset.w).join()), cites); eq(w + "box " + c, await page.getAttribute("#wlbox", "data-show"), c); }
  await page.$eval("#wlfig [data-w=G04]", (g) => g.dispatchEvent(new MouseEvent("click", { bubbles: true }))); eq(w + "row", await page.getAttribute("#wlbox", "data-show"), "G04");
  await page.click('button[data-call="GTP25"]');
  // the nine calls
  eq(w + "calls", await page.$$eval("#calls9 tr", (l) => l.map((x) => x.dataset.call9 + ":" + x.dataset.rests + ":" + x.dataset.fig).join()), C.calls.map((c, i) => c.id + ":" + c.rests + ":" + (figs[i] || "")).join());
  // the summers
  eq(w + "summers", await page.$$eval("#wsfig .sm", (l) => l.map((g) => g.dataset.s + ":" + g.dataset.rho).join()), T.per_summer.map((p) => p.y + ":" + p.rho).join());
  for (const y of [1998, 2002, 2017, 2020, 2021, 2024, 2016]) {
    await page.click(`button[data-sum="${y}"]`);
    const pts = await page.$$eval("#wsfig .pt", (l) => l.map((c) => [c.dataset.c, +c.dataset.dose, +c.dataset.ch]));
    eq(w + "points " + y, pts.length, G[y].length);
    for (const [c, x, d] of pts) { const r = G[y].find((r) => r.code === c); near(w + y + c + " dose", x, r.x, 0.006); near(w + y + c + " change", d, 100 * r.d, 0.06); }
  }
  for (const id of ["P208", "P209", "P210"]) eq(w + id, await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), J("results110.json").verdicts[id].verdict);
  const v = await page.$$eval("#ptable tr", (r) => r.map((x) => x.dataset.held));
  eq(w + "twelve predictions", ["held", "failed", "undecided"].map((k) => v.filter((x) => x === k).length), [4, 7, 1]);
  eq(w + "overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  eq(w + "errors", errors.length, 0); if (errors.length) console.log(errors);
  if (process.argv.includes("--shot") && width === 1100) {
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
    await page.screenshot({ path: path.join(here, "process", "4.png"), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
