// Study 115, state 1: read the figures the page shows a visitor and compare them with results115.json and data115/records.json.
// Usage: node verify115.mjs [--shot DIR]   (--shot writes process/1.png at 1100 px, and shot-390.png into DIR)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const R = read("results115.json"), DATA = read("data115/records.json");
const PAGE = process.env.PAGE ? path.resolve(process.env.PAGE) : path.join(here, "index.html");    // PAGE=…/presentations/cycle-024/index.html reads the presentation instead
const base = pathToFileURL(PAGE).href;
const shot = process.argv.indexOf("--shot");
const r0 = (v) => String(Math.round(v)), f = (v, k) => v.toFixed(k).replace("-", "−"), SHEETS = ["west", "greenland"];
const RECS = ["long west", "weighed west", "long greenland", "weighed greenland"];
let checks = 0, failed = 0;
function eq(name, got, want) {
  checks++;
  if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); }
}

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base);
  await page.waitForSelector("#ptable tr");
  if (shot > 0) {
    const out = width === 1100 ? path.join(here, "process/1.png") : path.join(process.argv[shot + 1], `shot-${width}.png`);
    mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out, fullPage: true });
  }
  const n = (s) => width + " " + s, t = async (id) => (await page.textContent("#" + id)).trim();
  const set = (id, v) => page.$eval("#" + id, (e, x) => { e.value = x; e.dispatchEvent(new Event("input")); }, v);

  // the plain answer and the numbers in the text
  const L = R.records, M = R.made_records, A = R.afterwards, C = (s, stop, d) => R.stop[s].cases.find((c) => c.stop === stop && c.doubling === d);
  const same = {
    "a-runw": L["long west"].run_at_end, "a-rung": L["long greenland"].run_at_end,
    "a-fw": r0(M["long west"]["following the warming"].speed_up), "a-fg": r0(M["long greenland"]["following the warming"].speed_up),
    "a-ww": r0(A.weak_end.west.speed_up), "a-wg": r0(A.weak_end.greenland.speed_up), "m-weakw": r0(A.weak_end.west.speed_up), "m-weakg": r0(A.weak_end.greenland.speed_up),
    "a-nw": C("west", 2026, 100).years, "a-ng": C("greenland", 2026, 100).years, "m-run": r0(M["long west"]["losing steadily"].run_as_long),
    "r-glos": L["long greenland"].losing_years, "r-gn": L["long greenland"].n, "m-made": R.made.toLocaleString("en-US"),
    "h-dw": f(Math.abs(R.accounts["long west"].difference), 2), "h-dg": f(Math.abs(R.accounts["long greenland"].difference), 2),
    "h-warm": f(R.stop.west.warming_per_decade, 2), "h-26": "+" + f(A.alps_2026.rho, 2), "g-na": R.ground.alaska.n, "g-nc": R.ground.alps.n,
    "h-false": r0(Math.max(...SHEETS.flatMap((s) => R.stop[s].cases.map((c) => c.false)))),
    "g-before": f(R.schilthorn.SCH_5198.before, 1), "g-after": f(R.schilthorn.SCH_5198.after, 1), "g-cut": R.schilthorn.SCH_5198.near_zero_from };
  for (const k in same) eq(n(k), await t(k), same[k]);
  // sentences that carry a figure or a claim in words
  const body = (await page.textContent("main")).replace(/\s+/g, " ");
  const ratio = R.schilthorn.SCH_5198.after / R.schilthorn.SCH_5198.before;
  eq(n("about five times as fast"), body.includes("about five times as fast") && ratio > 4.5 && ratio < 5.5, true);
  eq(n("above freezing since 2023"), ["SCH_5198", "SCH_5200", "SCH_5318"].every((k) => { const q = DATA.alps_2026.find((b) => b.name === k); return q.years.every((y, i) => y < 2023 || q.temp[i] > 0) && q.years.at(-1) === 2025; }), true);
  eq(n("silent on the shared years"), ["long west", "long greenland"].every((k) => A.same_years[k].hi > 0), true);
  const half = SHEETS.flatMap((s) => ["follows", "feeds"].map((k) => A.weighed_if[s][k].speed_up));
  eq(n("r-half"), await t("r-half"), `${r0(Math.min(...half))} to ${r0(Math.max(...half))}`);
  eq(n("Greenland's mean touches zero"), L["long greenland"].mean_lo < 0 && L["long greenland"].mean_hi > 0, true);
  eq(n("6 to 7 of 100"), ["long west", "long greenland"].flatMap((k) => [M[k]["in balance"].speed_up, M[k]["losing steadily"].speed_up]).every((v) => v >= 5.5 && v < 7.5), true);

  // figure 1: every setting a visitor can choose
  const stops = [...new Set(R.stop.west.cases.map((c) => c.stop))];
  for (const s of SHEETS) {
    await page.click(`#s-sheet [data-k=${s}]`);
    for (const d of [null, 25, 50, 100, 200, 400]) {
      await page.click(`#s-dbl [data-k="${d || "fit"}"]`);
      for (let i = 0; i < stops.length; i++) {
        await set("s-stop", i);
        const c = C(s, stops[i], d), says = await t("s-says"), k = `${s} ${d} ${stops[i]}`;
        eq(n("years " + k), says.includes(`only in ${c.stop + c.years}, after ${c.years} years`) && says.includes(`for ${r0(c.false)} of 100`), true);
        eq(n("mark " + k), (await page.textContent("#stop")).includes(`the test can tell: ${c.stop + c.years}`), true);
      }
    }
    await page.click(`#s-dbl [data-k="100"]`); await set("s-stop", 0);
    const acc = R.accounts["long " + s], per = R.stop[s].warming_per_decade / 10, c = C(s, 2026, 100);
    const flat = acc.follows.a + acc.follows.b * (DATA.warming[2025] + per); let blue = 0, red = 0;
    for (let y = 2027; y <= 2100; y++) { blue -= flat; red -= c.level * 2 ** ((y - 2026) / 100); }
    eq(n("sea " + s), (await t("s-sea")).includes(`adds ${r0(blue / 361.8)} millimetres to the sea, the red ice ${r0(red / 361.8)}`), true);
  }
  // in the browser's own throws, the waiting time does what the page says: about 80 of 100 for red, few for blue
  const throws = await page.evaluate(() => {
    const T = window.SPEED115, q = window.DATA115, acc = q.accounts["long west"], c = q.stop.west.cases.find((x) => x.stop === 2026 && x.doubling === 100), out = [0, 0];
    const yr = Array.from({ length: c.years }, (_, i) => i + 1);
    for (let k = 0; k < 600; k++) {
      const a = T.noise(c.years, acc.feeds.rho, acc.feeds.sd, 5000 + k), b = T.noise(c.years, acc.follows.rho, acc.follows.sd, 9000 + k);
      out[0] += T.speedUp(a.map((e, i) => e + c.level * 2 ** (yr[i] / 100)), yr).sounds; out[1] += T.speedUp(b.map((e) => e + c.flat), yr).sounds;
    }
    return out.map((v) => v / 6);
  });
  eq(n("red in the browser near 80, got " + throws[0].toFixed(1)), Math.abs(throws[0] - 80) < 5, true);
  eq(n("blue in the browser near 6, got " + throws[1].toFixed(1)), Math.abs(throws[1] - C("west", 2026, 100).false) < 4, true);
  const before = await t("s-throw"); await page.click("#s-again"); await set("s-watch", 124);
  eq(n("watching longer changes the sentence"), (await t("s-throw")) !== before, true);

  // figure 2: every span on the page has the verdict of the Python
  for (const k of RECS) {
    await page.click(`#r-rec [data-k="${k}"]`);
    const q = L[k], [a, b] = k.split(" "), yrs = DATA[a][b].years;
    const cells = await page.$$eval("#tri rect[data-i]", (e) => e.map((x) => [x.dataset.i, x.dataset.j, x.getAttribute("class")]));
    eq(n("spans " + k), cells.length, q.spans.length);
    const want = new Map(q.spans.map(([i, j, , lo, hi]) => [i + "-" + j, hi < 0 ? "cell1" : lo > 0 ? "cell2" : "cell0"]));
    eq(n("verdicts " + k), cells.filter(([i, j, c]) => want.get(yrs[i] + "-" + yrs[j]) !== c).length, 0);
    const s = await t("r-says");
    eq(n("whole " + k), s.includes(`${f(Math.abs(q.slope), 1)} billion tonnes`) && s.includes(`Of all ${q.span_counts.all} ways to read this record, ${q.span_counts.speeding_up} say it speeds up and ${q.span_counts.slowing_down} say`), true);
    eq(n("whole verdict " + k), await page.getAttribute("#r-says", "data-verdict"), q.speed_up_sounds ? "up" : "none");
  }
  await page.click(`#r-rec [data-k="long west"]`); await set("r-from", 24);
  eq(n("2003 to 2023, long west"), (await t("r-fromv")) + (await t("r-tov")) + (await page.getAttribute("#r-says", "data-verdict")), "20032023none");

  // table 3, figure 4, table 5, predictions
  for (const w of ["in balance", "losing steadily", "following the warming", "feeding on itself"]) {
    const row = await page.$$eval(`#mtable tr[data-k="${w}"] td`, (e) => e.map((x) => x.textContent));
    eq(n("made " + w), row.join("|"), ["long west", "long greenland", "weighed west", "weighed greenland"].map((k) => { const v = M[k][w].speed_up; return v < 1 ? "under 1" : r0(v); }).join("|"));
  }
  eq(n("boreholes drawn"), (await page.$$("#ground .al")).length + "+" + (await page.$$("#ground .ch")).length, `${R.ground.alaska.n}+${R.ground.alps.n}`);
  const g = await t("g-says");
  eq(n("rank correlations"), g.includes("+" + f(R.ground.alaska.rho, 2)) && g.includes("+" + f(R.ground.alps.rho, 2)), true);
  const ages = await page.$$eval("#atable tbody tr", (e) => e.map((x) => +x.dataset.age));
  eq(n("ages"), ages.join(), R.ages.map((a) => a["days_old_on_2026-12-24"]).join());
  const out = await page.$$eval("#atable tbody tr", (e) => e.map((x) => x.dataset.out));
  eq(n("ages when public"), out.join(), R.ages.map((a) => String(a.days_old_when_public)).join());
  for (const id of ["P223", "P224", "P225"]) eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), R.verdicts[id].held ? "held" : "failed");
  eq(n("P223 text"), RECS.every((k) => body.includes(f(L[k].slope, 1) + " (" + f(L[k].slope_lo, 1))), true);

  // nothing broken, nothing fetched, nothing wider than the screen, every link to a file leads to one
  eq(n("errors"), errors.length, 0); eq(n("outside requests"), outside.length, 0);
  eq(n("no sideways scroll"), await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  const links = await page.$$eval("main a[href]", (e) => e.map((x) => x.getAttribute("href")).filter((h) => !/^https?:/.test(h)));
  for (const h of links) { let ok = true; if (h[0] === "#") { eq(n("link " + h), !!(await page.$(h)), true); continue; } try { readFileSync(path.join(path.dirname(PAGE), h.endsWith("/") ? h + "index.html" : h)); } catch { ok = false; } eq(n("link " + h), ok, true); }
  await page.close();
}

const browser = await chromium.launch();
await Promise.all([1100, 390].map((w) => look(browser, w)));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
