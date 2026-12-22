// Check 109, state 3: read every figure the check put on the page and hold it against results109.json; and recount the
// join of sign and loss and the Red List's bounds here, from the committed raw records, independently of build109.py.
// Usage: node verify109.mjs [--shot]   (writes process/3.png at 1100 px when --shot is given)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const J = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const R = J("results109.json"), R8 = J("results108.json"), Q = J("quotes109.json"), RL = J("data109/rle-a1.json"), SP = J("data109/sector-pixels.json").cells;
const f1 = (v) => v.toFixed(1), f0 = (v) => v.toFixed(0);
const sg = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
const word = (n) => ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n];
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }
const near = (name, a, b, tol) => eq(name, Math.abs(a - b) <= tol, true);

// ---- independent recount: heat stress per sector and year, and the change in cover
const keys = J("data107/reef-pixels.json").keys;
const buf = gunzipSync(readFileSync(path.join(here, "data107", "reef-dhw-max.i16.gz")));
const cube = new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), n = cube.length / keys.length;
const annual = keys.map((k, i) => [k, i]).filter(([k]) => k.length === 4), m26 = keys.map((k, i) => [k, i]).filter(([k]) => /^2026\d\d$/.test(k)).map((x) => x[1]);
const keep = []; for (let p = 0; p < n; p++) if (annual.every(([, i]) => cube[i * n + p] >= 0)) keep.push(p);
eq("valid pixels", keep.length, 54765);
eq("sector pixels disjoint", new Set(Object.values(SP).flat()).size, Object.values(SP).flat().length);
const share = (code, y, lv) => {
  const px = SP[code].map((i) => keep[i]);
  const val = y < 2026 ? ((i) => (p) => cube[i * n + p])(annual.find(([k]) => +k === y)[1]) : (p) => Math.max(...m26.map((i) => cube[i * n + p]));
  return 100 * px.filter((p) => val(p) >= lv).length / px.length;
};
const rows = [], cover = {};
for (const f of readdirSync(path.join(here, "data108", "aims-ltmp")).filter((f) => /^sector-..-manta\.json$/.test(f))) {
  const code = f.slice(7, 9), by = {};
  for (const x of J("data108/aims-ltmp/" + f).filter((x) => x.variable === "HC")) { const y = +x.report_year; if (!by[y] || x.id > by[y].id) by[y] = x; }
  cover[code] = Object.fromEntries(Object.entries(by).map(([y, x]) => [y, 100 * x.mean]));
  for (let y = 1986; y <= 2026; y++) if (y - 1 in by && y + 1 in by) rows.push({ code, y, x4: share(code, y, 400), x8: share(code, y, 800), d: 100 * (by[y + 1].mean / by[y - 1].mean - 1) });
}
const ranks = (v) => v.map((a) => { let lo = 0, same = 0; for (const b of v) { if (b < a) lo++; else if (b === a) same++; } return lo + (same + 1) / 2; });
const rho = (x, y) => { const a = ranks(x), b = ranks(y), m = (a.length + 1) / 2; let s = 0, p = 0, q = 0; a.forEach((v, i) => { s += (v - m) * (b[i] - m); p += (v - m) ** 2; q += (b[i] - m) ** 2; }); return s / Math.sqrt(p * q); };
const S = R.sign_loss;
eq("sector-years", rows.length, S.n);
near("rho4", rho(rows.map((r) => r.x4), rows.map((r) => r.d)), S.rho4, 0.001);
near("rho8", rho(rows.map((r) => r.x8), rows.map((r) => r.d)), S.rho8, 0.001);
const hot = rows.filter((r) => r.x4 >= 50), hot8 = rows.filter((r) => r.x8 >= 50), fallsQ = rows.filter((r) => r.d <= -25);
eq("hot", [hot.length, hot.filter((r) => r.d < 0).length], [S.hot.n, S.hot.fell]);
eq("cool", [rows.length - hot.length, rows.filter((r) => r.x4 < 50 && r.d < 0).length], [S.cool.n, S.cool.fell]);
eq("hot8", [hot8.length, hot8.filter((r) => r.d < 0).length], [S.hot8.n, S.hot8.fell]);
eq("falls", [fallsQ.length, fallsQ.filter((r) => r.x4 < 10).length], [S.falls_quarter.n, S.falls_quarter.under10]);
for (const h of S.years_hot) { const g = hot.filter((r) => r.y === h.y); eq("year " + h.y, [g.length, g.filter((r) => r.d < 0).length], [h.sectors_hot, h.fell]); }
const AT = J("data109/atelier-sectors.json").sectors;
let atDiff = 0;
// ---- each sector's largest fall and the best later year, recounted
for (const s of R.sectors) {
  const c = Object.entries(cover[s.code]).map(([y, v]) => [+y, v]).sort((a, b) => a[0] - b[0]);
  let pk = null, best = { l: 0 };
  for (const [y, v] of c) { if (!pk || v > pk[1]) pk = [y, v]; const l = 1 - v / pk[1]; if (l > best.l) best = { l, a: pk, b: [y, v] }; }
  eq("fall " + s.code, [f1(100 * best.l), best.a[0], best.b[0]], [f1(s.fall.loss), s.fall.from, s.fall.to]);
  // the Atelier's losses for the same sector, against the ones recounted here from the raw record
  const T = AT[s.code], end = c[c.length - 1];
  eq("atelier years " + s.code, [T.from, T.low.to, T.last.to], [best.a[0], best.b[0], end[0]]);
  atDiff = Math.max(atDiff, Math.abs(T.low.loss - +f1(100 * best.l)), Math.abs(T.last.loss - +f1(100 * (1 - end[1] / best.a[1]))));
  const later = Math.max(...c.filter((p) => p[0] > best.b[0]).map((p) => p[1]));
  near("best later " + s.code, 100 * (later - best.b[1]) / (best.a[1] - best.b[1]), s.best_regained, 0.06);
}
// ---- the Red List's bounds, recounted from its categories and areas
const RG = { LC: [0, 27], NT: [27, 30], VU: [30, 50], EN: [50, 80], CR: [80, 100], CO: [100, 100] };
const A = R.reef_area, cat = RL.categories, okArea = RL.area_km2 - cat.DD.area_km2;
const sum = (k) => Object.entries(RG).reduce((a, [c, r]) => a + (r[k] * cat[c].area_km2) / okArea, 0);
eq("A1 low", f1(sum(0)), f1(A.assessed.low)); eq("A1 high", f1(sum(1)), f1(A.assessed.high));
eq("A1 ecoregions", Object.values(cat).reduce((a, c) => a + c.ecoregions.length, 0), 127);
eq("A1 table agrees", Q.a1_agree, 127); eq("quotes found", Q.missing.length, 0);

const y = (k) => S.years_hot.find((h) => h.y === k);
const want = {
  "area-lo": f1(A.assessed.low), "area-hi": f1(A.assessed.high), "area-hi-dd": f1(A.all.high_if_dd_lost), "eco-n": 127, "eco-ok": 110, "eco-dd": cat.DD.n, "eco-thr": A.threatened,
  "area-km": Math.round(A.area_km2).toLocaleString("en"), "gal-km": f1(A.ge90_km2), match: R.agreement.filter((a) => a.match).length, coded: R.agreement.length, recs: R.records.length,
  "world-h": f1(R.world.headline), "world-24": f1(R.world.to_2024), rho4: sg(S.rho4), "ci-lo": sg(S.ci4[0]), "ci-hi": sg(S.ci4[1]), "n-sy": S.n,
  "hot-pct": f0(100 * S.hot.fell / S.hot.n), "cool-pct": f0(100 * S.cool.fell / S.cool.n), falls: S.falls_quarter.n, "falls-u10": S.falls_quarter.under10, "hot8-n": S.hot8.n, "hot8-fell": S.hot8.fell,
  "y20-n": word(y(2020).sectors_hot), "y20-rose": word(y(2020).sectors_hot - y(2020).fell), "y24-n": word(y(2024).sectors_hot), "y24-fell": word(y(2024).fell),
  "car-80": 80, "car-56": f0(100 * (1 - 14.6 / 33)), "half-clear": word(R.below_half.clearly.length), "half-est": word(R.below_half["on the estimate"].length),
  "at-n": 2 * R.sectors.length, "at-diff": f1(atDiff), "best-back": Math.floor(Math.min(...R.sectors.map((s) => s.best_regained))), "sec-reg": word(R.sectors.filter((s) => s.regained > 75).length),
  "sec-part": word(R.sectors.filter((s) => s.regained >= 25 && s.regained <= 75).length), "sec-held": word(R.sectors.filter((s) => s.regained < 25).length), ip: f0(100 * (1 - 22.1 / 42.5)),
};
const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(pathToFileURL(path.join(here, "index.html")).href);
  await page.waitForSelector("#slfig circle");
  const w = width + " ", t = async (s) => (await page.textContent(s)).trim(), at = (s, a) => page.getAttribute(s, a);
  const shown = await page.$$eval("[data-k]", (e) => e.map((x) => [x.getAttribute("data-k"), x.textContent]));
  const of110 = new Set(Object.keys(await page.evaluate(() => window.D110_KEYS || {})));   // figures of reading 110, held by verify110.mjs
  for (const [k, v] of shown) { if (of110.has(k)) continue; eq(w + "known " + k, k in want, true); eq(w + k, v, want[k]); }
  for (const k of Object.keys(want)) eq(w + "placed " + k, shown.some((s) => s[0] === k), true);
  // the words that carry a figure of an earlier state agree with it
  const ans = await t("#answer"), r7 = J("results107.json");
  for (const v of [r7.warming.gistemp_vs_1880_1900["2016"], r7.warming.era5_vs_1850_1900["2016"], r7.warming.gistemp_trailing20["2016"]]) eq(w + "answer warming " + v, ans.includes(v.toFixed(2) + "\u00a0°C"), true);
  eq(w + "first fifth", r7.years.find((q) => q.ge4.share >= 20).year, 2010); eq(w + "first half", r7.years.find((q) => q.ge4.share > 50).year, 2016);
  // section 2: every category, its count, its names
  for (const c of Object.keys(cat)) {
    await page.click(`button[data-a1=${c}]`);
    eq(w + "a1 " + c, await at("#a1box", "data-cat"), c);
    const b = await t("#a1box");
    eq(w + "a1 n " + c, b.includes(": " + cat[c].n + " ecoregion"), true);
    for (const e of cat[c].ecoregions) eq(w + "a1 name " + e[0], b.includes(e[0].replace("Galapagos", "Galápagos")), true);
  }
  await page.click("button[data-a1=CO]");
  // section 3: the marks and the table in the two codings after the check
  for (const mode of ["headline", "largest"]) {
    await page.click(`button[data-coding=${mode}]`);
    const rec = R.records.filter((r) => !("none" in r[mode]));
    const got = await page.$$eval("#fig108 .rec", (g) => g.map((x) => x.dataset.id + ":" + x.dataset.loss));
    eq(w + mode + " marks", got.sort().join(), rec.map((r) => r.id + ":" + f1(r[mode].loss)).sort().join());
    eq(w + mode + " ge90", await at("#losscount", "data-ge90"), rec.filter((r) => r[mode].loss >= 90).length);
    eq(w + mode + " ge50", await at("#losscount", "data-ge50"), rec.filter((r) => r[mode].loss >= 50).length);
    eq(w + mode + " rows", await page.$$eval("#rtable tr", (r) => r.length), R.records.length);
    for (const r of rec) {
      await page.$eval(`#fig108 .rec[data-id=${r.id}]`, (g) => g.dispatchEvent(new MouseEvent("click", { bubbles: true })));
      eq(w + mode + " box " + r.id, await at("#recbox", "data-id"), r.id);
      if (r[mode].quote) eq(w + mode + " quote " + r.id, await t("#recbox blockquote"), "“" + r[mode].quote + "”");
      if (r[mode].loss >= 0 && r[mode].loss_hi === r[mode].loss) eq(w + mode + " loss " + r.id, (await t("#recbox .rv")).includes("a loss of " + f1(r[mode].loss) + " %"), true);
    }
  }
  for (const r of R.records) if (r.largest.loss != null && r.largest.from.value !== null && r.largest.to.value !== null) near(w + "recompute " + r.id, 100 * (1 - r.largest.to.value / r.largest.from.value), r.largest.loss, 0.3);
  // section 4: from each start to the latest report year, recounted from the raw replies; and the strip of heat stress
  await page.click("button[data-end=last]");
  for (const mode of ["base", "peak", "recent"]) {
    await page.click(`button[data-base=${mode}]`);
    let below = 0;
    for (const s of R.sectors) {
      const c = Object.entries(cover[s.code]).map(([a, v]) => [+a, v]).sort((a, b) => a[0] - b[0]), last = c[c.length - 1][1];
      const early = c.filter((p) => p[0] <= 1995), rec = c.filter((p) => p[0] >= 2022 && p[0] <= 2024);
      const from = mode === "base" ? early.reduce((a, p) => a + p[1], 0) / early.length : mode === "peak" ? s.fall.from_value : rec.length ? Math.max(...rec.map((p) => p[1])) : null;
      const l = 100 * (1 - last / from); if (l >= 50) below++;
      near(w + "last " + mode + s.code, +(await at(`#aims .panel[data-code=${s.code}]`, "data-loss")), l, 0.051);
    }
    eq(w + "last below " + mode, await at("#aimscount", "data-below"), below);
  }
  await page.click("button[data-end=low]"); await page.click("button[data-base=base]");
  for (const s of R.sectors) eq(w + "strip " + s.code, await page.$$eval(`#aims .panel[data-code=${s.code}] .hbar.hot`, (b) => b.length), Array.from({ length: 41 }, (_, i) => 1986 + i).filter((q) => share(s.code, q, 400) >= 50).length);
  // section 5: every year at both levels
  for (const lv of [4, 8]) {
    await page.click(`button[data-lv="${lv}"]`);
    const g = rows.filter((r) => r["x" + lv] >= 50);
    eq(w + "sl hot " + lv, [await at("#slcount", "data-hot"), await at("#slcount", "data-fell")], [g.length, g.filter((r) => r.d < 0).length]);
    for (const q of [1987, 1998, 2002, 2017, 2020, 2022, 2024]) {
      await page.click(`button[data-sly="${q}"]`);
      const h = g.filter((r) => r.y === q);
      eq(w + "sl " + lv + " " + q, [await at("#slcount", "data-yhot"), await at("#slcount", "data-yfell"), await page.$$eval("#slfig .lit", (c) => c.length)], [h.length, h.filter((r) => r.d < 0).length, rows.filter((r) => r.y === q).length]);
    }
    await page.click("button[data-sly=all]");
    eq(w + "sl points " + lv, await page.$$eval("#slfig .pt", (c) => c.length), rows.length);
  }
  await page.click('button[data-lv="4"]'); await page.click('button[data-sly="2020"]');
  // the predictions and the calls
  for (const id of ["P205", "P206", "P207"]) eq(w + id, await at(`tr[data-pred=${id}]`, "data-held"), R.verdicts[id].verdict);
  const v = await page.$$eval("#ptable tr", (r) => r.filter((x) => x.dataset.pred <= "P207").map((x) => x.dataset.held));   // P208 on are reading 110's, held by verify110.mjs
  eq(w + "nine predictions", [v.length, v.filter((x) => x === "failed").length, v.filter((x) => x === "undecided").length], [9, 5, 1]);
  eq(w + "calls", await page.$$eval("#calls li", (l) => l.map((x) => x.dataset.day).join()), J("codes109.json").calls.map((c) => c.day).join());
  eq(w + "overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  eq(w + "errors", errors.length, 0);
  if (errors.length) console.log(errors);
  if (process.argv.includes("--shot") && width === 1100) {
    await page.$eval("#fig108 .rec[data-id=C14]", (g) => g.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
    await page.screenshot({ path: path.join(here, "process", "3.png"), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
