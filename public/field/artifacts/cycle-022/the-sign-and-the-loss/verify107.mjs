// Study 107, state 1: read every figure the page shows a visitor and compare it with results107.json.
// Usage: node verify107.mjs [--shot]   (writes process/1.png at 1100 px when --shot is given)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const R = JSON.parse(readFileSync(path.join(here, "results107.json"), "utf8"));
const url = pathToFileURL(path.join(here, "index.html")).href;
const yr = (y) => R.years.find((r) => r.year === y);
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2);
let checks = 0, failed = 0;
function eq(name, got, want) {
  checks++;
  if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); }
}

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForSelector("#ptable tr");
  const t = async (id) => (await page.textContent("#" + id)).trim();
  const W = R.windows;
  eq(width + " n-pix", await t("n-pix"), (54765).toLocaleString("en"));
  eq(width + " n-pix vs results", (await t("n-pix")).replace(/,/g, ""), W["gcbe4_2023-01_to_2025-09"].ge4.pixels);
  eq(width + " w3", await t("w3"), f1(W["gcbe3_2014-06_to_2017-05"].ge4.share));
  eq(width + " w3c", await t("w3c"), f1(W.gcbe3_calendar_2014_to_2017_not_registered.ge4.share));
  eq(width + " w4", await t("w4"), f1(W["gcbe4_2023-01_to_2025-09"].ge4.share));
  eq(width + " w4n", await t("w4n"), f1(W["gcbe4_2023-01_to_2026-11"].ge4.share));
  for (const y of [1998, 2010, 2016, 2024, 2026]) eq(width + " y" + y, await t("y" + y), f1(yr(y).ge4.share));
  eq(width + " ever", await t("ever"), f1(R.cumulative.at(-1).ever_ge4));
  eq(width + " g2016", await t("g2016"), f2(R.warming.gistemp_vs_1880_1900["2016"]));
  eq(width + " e2016", await t("e2016"), f2(R.warming.era5_vs_1850_1900["2016"]));
  eq(width + " t2016", await t("t2016"), f2(R.warming.gistemp_trailing20["2016"]));
  eq(width + " t2025", await t("t2025"), f2(R.warming.gistemp_trailing20["2025"]));
  // predictions and verdicts
  for (const id of ["P199", "P200", "P201"]) {
    eq(width + " " + id, await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), R.verdicts[id].held ? "held" : "failed");
  }
  // the reading switch recounts the first year the warming meets 1.2 °C
  for (const [btn, key] of [["gistemp", "gistemp_vs_1880_1900"], ["era5", "era5_vs_1850_1900"], ["t20", "gistemp_trailing20"]]) {
    await page.click(`[data-reading=${btn}]`);
    const want = R.crossing_1p2[key] ?? "none";
    eq(width + " cross " + btn, await page.getAttribute("#count", "data-first-cross"), want);
    const c = await t("count");
    if (want !== "none") eq(width + " cross share " + btn, c.includes(f1(yr(+want).ge4.share) + " %"), true);
  }
  // the map counts the same pixels as the results, by year, in both modes
  for (const y of [1998, 2010, 2016, 2024, 2026]) {
    await page.$eval("#yr", (e, v) => { e.value = String(v); e.dispatchEvent(new Event("input")); }, y);
    eq(width + " map " + y, await page.getAttribute("#mapcount", "data-hit"), yr(y).ge4.hit);
  }
  await page.click("[data-mode=first]");
  await page.$eval("#yr", (e) => { e.value = "2025"; e.dispatchEvent(new Event("input")); });
  const hit = +(await page.getAttribute("#mapcount", "data-hit"));
  eq(width + " map ever", f1(100 * hit / 54765), f1(R.cumulative.at(-1).ever_ge4));
  // a bar click sets the map's year
  await page.click("[data-mode=year]");
  await page.click("#fig .bar[data-year='2010'] .hit", { force: true });
  eq(width + " bar click", await page.getAttribute("#mapcount", "data-year"), "2010");
  eq(width + " errors", errors.length, 0);
  if (width === 1100 && process.argv.includes("--shot")) {
    await page.click("[data-reading=gistemp]");
    await page.$eval("#yr", (e) => { e.value = "2016"; e.dispatchEvent(new Event("input")); });
    mkdirSync(path.join(here, "process"), { recursive: true });
    await page.screenshot({ path: path.join(here, "process", "1.png"), fullPage: true });
  }
  if (width === 390 && process.argv.includes("--shot")) {
    await page.screenshot({ path: "/tmp/s307/shot-390.png", fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
