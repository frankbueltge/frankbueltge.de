// Study 111, state 1: read every figure the page shows a visitor and compare it with results111.json.
// Usage: node verify111.mjs [--shot DIR]   (--shot writes process/1.png at 1100 px, and shot-390.png into DIR)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const R = read("results111.json"), RAPID = read("data111/rapid-monthly.json"), OCEAN = read("data111/ocean.json");
const base = pathToFileURL(path.join(here, "index.html")).href;
const shot = process.argv.indexOf("--shot");
const TESTS = ["B14 variance", "B14 autocorrelation", "B23 variance", "B23 autocorrelation", "B23 restoring rate", "DD23 variance", "DD23 autocorrelation"];
const FIRST = ["B21 variance", "B21 autocorrelation", "B21 restoring rate"];
const WORLDS = ["no_change", "dd23_no_ramp", "dd23_collapse_2065"];
const f1 = (v) => v.toFixed(1), f2 = (v) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2), r0 = (v) => String(Math.round(v));
const chance = (p) => (p > 0.995 ? "nearly every case" : Math.round(100 * p) + " of 100 cases");
let checks = 0, failed = 0;
function eq(name, got, want) {
  checks++;
  if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); }
}

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base + "?seed=12");
  await page.waitForSelector("#ptable tr");
  const t = async (id) => (await page.textContent("#" + id)).trim();
  const W = R.worlds, n = (s) => width + " " + s;

  // the plain answer and the text
  const sounding = TESTS.filter((k) => R.ocean_tests[k].sounds).length;
  eq(n("a-sound"), await t("a-sound"), sounding ? sounding : "none");
  for (const k of TESTS) eq(n("ends lower " + k), OCEAN.tests[k].curve.at(-1) < OCEAN.tests[k].curve[0], true);
  eq(n("a-any"), await t("a-any"), r0(W.no_change.any_of_seven.share));
  eq(n("r-any"), await t("r-any"), r0(W.no_change.any_of_seven.share));
  eq(n("a-ramp"), await t("a-ramp"), r0(W.dd23_collapse_2065.any_of_seven.share));
  eq(n("a-flat"), await t("a-flat"), r0(W.dd23_no_ramp.any_of_seven.share));
  const b21 = FIRST.map((k) => Math.round(W.no_change.tests[k].share)).sort((a, b) => a - b);
  eq(n("a-b21"), await t("a-b21"), `${b21[0]} to ${b21[2]}`);
  eq(n("s-n"), (await t("s-n")).replace(",", ""), R.simulation.records);
  eq(n("r-n"), (await t("r-n")).replace(",", ""), R.simulation.records);
  eq(n("s-c"), await t("s-c"), R.simulation.copies);
  eq(n("m-phi"), await t("m-phi"), R.ocean.fit.phi[0].toFixed(2));
  eq(n("order"), R.ocean.fit.order, 1);
  eq(n("m-copies"), await t("m-copies"), r0(W.no_change_copies.any_of_seven.share));
  eq(n("r-strict"), await t("r-strict"), f1(Math.max(...["variance", "autocorrelation"].map((k) => W.dd23_collapse_2065.tests[`DD23 ${k}, strict`].share))));
  const A = R.after_the_fact;
  eq(n("p-b21"), await t("p-b21"), FIRST.filter((k) => A.after_the_low.sounding.includes(k)).length);
  for (const cut of ["low_months_mended", "before_the_moorings_went", "after_the_low"])
    eq(n("seven silent " + cut), A[cut].sounding.filter((k) => TESTS.includes(k)).length, 0);
  for (const k of ["B14 variance (sd = bandwidth)", "B14 autocorrelation (sd = bandwidth)"]) eq(n("silent " + k), R.ocean_tests[k].sounds, false);
  const S = R.ocean.settings, body = await page.textContent("main");
  eq(n("window B14"), body.includes(`${S.b14_window} of 240 months`), true);
  eq(n("window B21"), body.includes(`${S.b21_window} of 240 months`), true);
  eq(n("window DD23"), body.includes(`${S.dd_window} of 240 months`), true);
  eq(n("baseline DD23"), body.includes(`above the first ${S.dd_baseline} months`), true);

  // predictions and verdicts
  for (const id of ["P211", "P212", "P213"])
    eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), R.verdicts[id].held ? "held" : "failed");
  eq(n("P212 text"), (await page.textContent("tr[data-pred=P212]")).includes(f1(W.no_change.any_of_seven.share) + " of 100"), true);
  eq(n("P213 text"), (await page.textContent("tr[data-pred=P213]")).includes(R.verdicts.P213.ratios[R.verdicts.P213.highest].toFixed(2)), true);

  // figure 2: every test, its curve, its sentence, its table row, the window
  for (const k of TESTS) {
    const o = OCEAN.tests[k], c = o.curve;
    await page.click(`#testpick [data-k="${k}"]`);
    eq(n("says " + k), await page.getAttribute("#says", "data-sounds"), o.sounds ? "yes" : "no");
    const s = await t("says");
    eq(n("first to last " + k), s.includes(`from ${f2(c[0])} to ${f2(c.at(-1))}`), true);
    eq(n("reading " + k), s.includes("p" in o ? chance(o.p) : Math.abs(o.in_standard_errors).toFixed(1) + " standard errors below"), true);
    const row = await page.$$eval(`#otable tr[data-k="${k}"] td`, (e) => e.map((x) => x.textContent));
    eq(n("row " + k), row[2], `${f2(c[0])} to ${f2(c.at(-1))}`);
    eq(n("row verdict " + k), row[4], o.sounds ? "alarm" : "silent");
    const mid = Math.floor(c.length / 2);
    await page.$eval("#pos", (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, mid);
    eq(n("window " + k), (await t("poslab")).endsWith(": " + f2(c[mid])), true);
  }
  await page.click(`#testpick [data-k="B14 variance"]`);
  eq(n("months drawn"), (await page.getAttribute("#ocean .raw", "d")).split(/[ML]/).length - 1, RAPID.moc.length);

  // the tests in the browser return the published curves
  const worst = await page.evaluate(() => {
    const D = window.DATA111, E = window.EWS111, x = E.removeCalendarMean(Float64Array.from(D.moc)), c = E.settings(x.length);
    const I = E.indicators(x, c), pairs = [[I.b14[0], "B14 variance"], [I.b14[1], "B14 autocorrelation"], [I.b21[0], "B23 variance"],
      [I.b21[1], "B23 autocorrelation"], [I.b21[2], "B23 restoring rate"], [I.dd.variance, "DD23 variance"], [I.dd.autocorrelation, "DD23 autocorrelation"]];
    return Math.max(...pairs.map(([a, k]) => Math.max(...D.tests[k].curve.map((v, i) => Math.abs(v - a[i])))));
  });
  eq(n("browser curves within 0.0001"), worst < 1e-4, true);

  // figure 3, read from its table and its marks
  await page.click("details summary");
  for (const k of [...TESTS, "any", ...FIRST]) {
    const row = await page.$$eval(`#rtable tr[data-r="${k}"] td`, (e) => e.map((x) => x.textContent));
    WORLDS.forEach((w, j) => eq(n(`rate ${k} ${w}`), row[j], f1(k === "any" ? W[w].any_of_seven.share : W[w].tests[k].share)));
  }
  eq(n("marks"), await page.$$eval("#rates circle", (e) => e.length), 33);
  await page.click("details summary");

  // figure 1: the line-up opens on a pick, names the ocean, and counts what rang
  eq(n("twenty"), await page.$$eval("#lineup button", (e) => e.length), 20);
  const at = await page.evaluate(() => window.PAGE111.round().at);
  await page.click(`#lineup button[data-i="${(at + 3) % 20}"]`);
  eq(n("ocean marked"), await page.$eval("#lineup button.sea", (e) => e.getAttribute("data-i")), at);
  eq(n("ocean silent"), await page.getAttribute("#lineup button.sea", "data-sea"), "silent");
  const rang = await page.$$eval("#lineup button.rings", (e) => e.length);
  eq(n("rang"), await page.getAttribute("#ask", "data-rang"), rang);
  eq(n("tally"), `${await page.getAttribute("#tally", "data-n")} ${await page.getAttribute("#tally", "data-rang")}`, `19 ${rang}`);
  if (shot > 0) {
    if (width === 1100) { mkdirSync(path.join(here, "process"), { recursive: true }); await page.screenshot({ path: path.join(here, "process", "1.png"), fullPage: true }); }
    else await page.screenshot({ path: path.join(process.argv[shot + 1], "shot-390.png"), fullPage: true });
  }
  await page.click("#again");
  eq(n("new round closed"), await page.$$eval("#lineup.open", (e) => e.length), 0);
  await page.click("#keep");
  await page.waitForFunction(() => +document.getElementById("tally").getAttribute("data-n") >= 600, null, { timeout: 120000 });
  await page.click("#keep");
  const N = +(await page.getAttribute("#tally", "data-n")), K = +(await page.getAttribute("#tally", "data-rang")), p = W.no_change.any_of_seven.share / 100;
  eq(n(`browser rate ${K} of ${N} near the full count`), Math.abs(K / N - p) < 4 * Math.sqrt(p * (1 - p) * (1 / N + 1 / R.simulation.records)), true);
  console.log(`${width}: ${K} of ${N} made records rang in the browser (${f1((100 * K) / N)} %), full count ${f1(100 * p)} %`);

  eq(n("no sideways scroll"), await page.evaluate(() => document.documentElement.scrollWidth), width);
  eq(n("errors"), errors.join("; "), "");
  eq(n("requests outside"), outside.length, 0);
  await page.close();
}

const browser = await chromium.launch();
await Promise.all([1100, 390].map((w) => look(browser, w)));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
