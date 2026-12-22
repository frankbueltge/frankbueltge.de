// Study 108, state 2: read every figure of state 2 the page shows a visitor and compare it with results108.json,
// which build108.py computes from codes108.json and the committed AIMS replies. The sector losses are recomputed
// here from the raw replies, independently of the page's own arithmetic.
// Usage: node verify108.mjs [--shot]   (writes process/2.png at 1100 px when --shot is given)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const R = JSON.parse(readFileSync(path.join(here, "results108.json"), "utf8"));
const url = pathToFileURL(path.join(here, "index.html")).href;
const rec = (id) => R.records.find((r) => r.id === id);
const f0 = (v) => v.toFixed(0), f1 = (v) => v.toFixed(1);
let checks = 0, failed = 0;
function eq(name, got, want) {
  checks++;
  if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); }
}

// independent recount of the sectors from the raw replies
const dir = path.join(here, "data108", "aims-ltmp");
const raw = {};
for (const f of readdirSync(dir).filter((f) => /^sector-..-manta\.json$/.test(f))) {
  const code = f.slice(7, 9), by = {};
  for (const x of JSON.parse(readFileSync(path.join(dir, f), "utf8")).filter((x) => x.variable === "HC")) {
    const y = +x.report_year;
    if (!by[y] || x.id > by[y].id) by[y] = x;
  }
  raw[code] = Object.keys(by).map(Number).sort((a, b) => a - b).map((y) => [y, 100 * by[y].mean]);
}
const lossBase = (s) => { const b = s.filter((p) => p[0] <= 1995); const m = b.reduce((a, p) => a + p[1], 0) / b.length; const lo = Math.min(...s.map((p) => p[1])); return 100 * (1 - lo / m); };
const lossPeak = (s) => { let best = 0, pk = -1; for (const p of s) { pk = Math.max(pk, p[1]); best = Math.max(best, 1 - p[1] / pk); } return 100 * best; };
const lossRecent = (s) => { const h = s.filter((p) => p[0] >= 2022 && p[0] <= 2024); if (!h.length) return null; const top = h.reduce((a, p) => (p[1] > a[1] ? p : a)); const after = s.filter((p) => p[0] >= top[0]); return 100 * (1 - Math.min(...after.map((p) => p[1])) / top[1]); };
const want = { base: lossBase, peak: lossPeak, recent: lossRecent };

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForSelector("#rtable tr", { state: "attached" });   // the table sits in a fold since 22 December
  // since the check of 22 December the page opens on the codes after the second reading; this script holds the first
  await page.click("button[data-coding=first]");
  const t = async (id) => (await page.textContent("#" + id)).trim();
  const C = R.counts, A = R.aims;
  eq(width + " s2-nrec", await t("s2-nrec"), C.records);
  eq(width + " s2-world", await t("s2-world"), f1(C.world_loss));
  eq(width + " s2-car", await t("s2-car"), f0(rec("C04").loss));
  eq(width + " s2-car2", await t("s2-car2"), f1(rec("C02").loss));
  eq(width + " s2-car3", await t("s2-car3"), f0(rec("C03").loss));
  eq(width + " s2-gal", await t("s2-gal"), f0(rec("C14").loss));
  eq(width + " s2-ge90", await t("s2-ge90"), C.ge90_any.length);
  eq(width + " s2-sect-below", await t("s2-sect-below"), A.below_half_of_base.length);
  eq(width + " s2-sect-n", await t("s2-sect-n"), A.sectors.length);
  eq(width + " s2-worst", await t("s2-worst"), A.worst.name);
  eq(width + " s2-worst-loss", await t("s2-worst-loss"), f1(A.worst.loss));
  eq(width + " s2-worst-from", await t("s2-worst-from"), A.worst.from);
  eq(width + " s2-worst-to", await t("s2-worst-to"), A.worst.to);
  eq(width + " s2-de12", await t("s2-de12"), f1(rec("C12").loss));
  eq(width + " s2-pre16", await t("s2-pre16"), Object.values(raw).filter((s) => s.reduce((a, p) => (p[1] < a[1] ? p : a))[0] < 2016).length);
  // the stated losses are the sources' own figures
  for (const r of R.records) if (r.loss_recomputed !== undefined) eq(width + " recompute " + r.id, Math.abs(r.loss_recomputed - r.loss) <= 0.3, true);
  // figure 3: what is drawn, and the counts above it
  const drawnAll = R.records.filter((r) => r.loss !== null);
  eq(width + " marks all", await page.$$eval("#fig108 .rec", (g) => g.length), drawnAll.length);
  eq(width + " count all", await page.getAttribute("#losscount", "data-shown"), drawnAll.length);
  eq(width + " ge90 all", await page.getAttribute("#losscount", "data-ge90"), drawnAll.filter((r) => r.loss >= 90).length);
  await page.click("[data-only=regional]");
  const reg = drawnAll.filter((r) => r.regional);
  eq(width + " marks regional", await page.$$eval("#fig108 .rec", (g) => g.length), reg.length);
  eq(width + " ge90 regional", await page.getAttribute("#losscount", "data-ge90"), C.ge90_regional.length);
  eq(width + " ge50 regional", await page.getAttribute("#losscount", "data-ge50"), reg.filter((r) => r.loss >= 50).length);
  await page.click("[data-only=all]");
  // a mark opens its source, and the quotation shown is the coded one
  for (const id of ["C04", "C14", "C01", "C13"]) {
    await page.click(`#fig108 .rec[data-id=${id}] .hit`, { force: true });
    eq(width + " box " + id, await page.getAttribute("#recbox", "data-id"), id);
    const q = (await page.textContent("#recbox blockquote")).trim();
    if (rec(id).quote) eq(width + " quote " + id, q, "“" + rec(id).quote + "”");
    eq(width + " link " + id, await page.getAttribute("#recbox a", "href"), JSON.parse(readFileSync(path.join(here, "codes108.json"), "utf8")).docs[rec(id).doc].url);
  }
  // the records table
  eq(width + " rows", await page.$$eval("#rtable tr", (r) => r.length), R.records.length);
  // figure 4: every panel's loss, under each baseline, against the independent recount
  for (const mode of ["base", "peak", "recent"]) {
    await page.click(`button[data-base=${mode}]`);
    let below = 0, mx = 0, n = 0;
    for (const code of Object.keys(raw)) {
      const w = want[mode](raw[code]);
      const got = await page.getAttribute(`#aims .panel[data-code=${code}]`, "data-loss");
      if (w === null) { eq(width + " " + mode + " " + code + " none", got, null); continue; }
      eq(width + " " + mode + " " + code, got, f1(w));
      n++; if (w >= 50) below++; mx = Math.max(mx, w);
    }
    eq(width + " " + mode + " below", await page.getAttribute("#aimscount", "data-below"), below);
    eq(width + " " + mode + " max", await page.getAttribute("#aimscount", "data-max"), f1(mx));
    eq(width + " " + mode + " ge90", await page.getAttribute("#aimscount", "data-ge90"), 0);
    if (mode === "base") eq(width + " base below = P204", below, A.below_half_of_base.length);
    if (mode === "peak") eq(width + " peak max = worst", f1(mx), f1(A.worst.loss));
  }
  // predictions of state 2
  for (const id of ["P202", "P203", "P204"]) eq(width + " " + id, await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), R.verdicts[id].held ? "held" : "failed");
  // no horizontal overflow of the page itself
  eq(width + " overflow", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  eq(width + " errors", errors.length, 0);
  if (process.argv.includes("--shot")) {
    await page.click("[data-base=base]");
    await page.click("#fig108 .rec[data-id=C14] .hit", { force: true });
    if (width === 1100) { mkdirSync(path.join(here, "process"), { recursive: true }); await page.screenshot({ path: path.join(here, "process", "2.png"), fullPage: true }); }
    else await page.screenshot({ path: "/tmp/s308/shot-390.png", fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
