// Check 113, state 3: read what the page says about the check and compare it with the committed data.
// Usage: node verify113.mjs [--shot DIR]   (--shot writes process/3.png at 1100 px, and shot3-390.png into DIR)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const S = read("dates113.json").statements, CODES = read("codes113.json"), SEC = read("second113.json"), RATES = read("rates113.json"), CALM = read("calm113.json");
const WIN = read("winters113.json"), COURSE = read("courses113.json"), R1 = read("results111.json"), R2 = read("results112.json"), AGREE = read("results113.json").agreement;
const BLIND = ["blind113-A.json", "blind113-B.json"].flatMap((f) => read(f).statements);
const base = pathToFileURL(path.join(here, "index.html")).href, shot = process.argv.indexOf("--shot");
const r0 = (v) => String(Math.round(v)), f1 = (v) => Math.abs(v).toFixed(1);
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }
function near(name, got, want, by) { checks++; if (!(Math.abs(got - want) <= by)) { failed++; console.log("FAIL", name, "got", got, "want", want, "+-", by); } }

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [], outside = [], n = (s) => width + " " + s;
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base + "?seed=12");
  await page.waitForSelector("tr[data-pred=P219]");
  const t = async (id) => (await page.textContent("#" + id)).trim(), body = await page.textContent("main");
  const all = async (c) => [...new Set(await page.$$eval("." + c, (e) => e.map((x) => x.textContent)))].join("|");

  // the list, recounted from its rows
  const science = S.filter((s) => s.basis !== "question"), named = science.filter((s) => s.marks.some((m) => m.from || m.around)), direct = science.filter((s) => s.basis === "direct");
  const words = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"], added = S.filter((s) => s.found_by_the_check);
  const M = COURSE.all.made, D = COURSE.without_wind.made, W = RATES.worlds, sweep = Object.fromEntries(CALM.sweep.map((s) => [s.k0, s]));
  const steepest = CALM.sweep.reduce((a, b) => (b.gain > a.gain ? b : a)), dry = Object.entries(WIN.without_wind).filter(([k]) => k !== "whole record").map(([, v]) => v.best_year);
  const push = Object.fromEntries(RATES.push.map((p) => [p.push_in_sd, p.right_in_pairs])), twenty = S.filter((s) => CODES.statements[s.id]);
  const byClass = { "n-all": S.length, "n-sci": science.length, "n-give": named.length, "n-not": words[science.length - named.length], "n-line": S.filter((s) => s.line).length, "n-new": words[added.length],
    "w-reg": r0(sweep[86].year), "w-best": r0(steepest.year), "w-six": r0(CALM.edge["6 Sv"].year), "w-from": r0(CALM.edge["6 Sv"].from), "w-to": r0(CALM.edge["6 Sv"].to),
    "s-own": r0(R2.ocean.registered.year), "s-nl": r0(M.as_published.steady.as_late_as_the_ocean), "s-tl": r0(M.as_published.tipping_2065.as_late_as_the_ocean), "s-ll": r0(M.as_published.straight_line.as_late_as_the_ocean),
    "c-from": COURSE.all.courses.tipping[6].from, "z-strict": r0(W.steady.any_with_the_printed_rule_of_2023) };
  for (const c in byClass) eq(n("." + c), await all(c), byClass[c]);
  const byId = { "s-gone": M.fallen_already || "none", "s-gone2": D.fallen_already || "none", "s-pair": r0(M.as_published.told_apart_in_pairs), "s-pair2": r0(M.as_published.told_apart_in_pairs_when_as_steep), "s-n2": M.records.toLocaleString("en"),
    "c-65": f1(COURSE.all.courses.tipping[6].sv_per_decade_in_2065), "c-calm": COURSE.without_wind.courses.tipping[6].from + " to " + COURSE.without_wind.courses.tipping[6].to,
    "z-quotes": read("results113.json").passages_looked_up, "z-years": twenty.filter((s) => CODES.statements[s.id].years_agree).length, "z-l1": read("dates112.json").statements.filter((s) => s.line).length, "z-l2": twenty.filter((s) => s.line).length,
    "z-l": AGREE.line.same, "z-lk": AGREE.line.kappa.toFixed(2), "z-both": 17, "z-any": r0(W.steady.any_of_seven), "z-left": r0(W.steady.first_years_with_their_slope.any_of_seven),
    "z-chap": r0((21 * (17 + added.length + 1)) / 18 - 1), "u-6": r0(push[6]), "u-2": r0(push[2]), "u-own": r0(RATES.the_ocean_s_own_fall.right_in_pairs), "r-any2": r0(R1.worlds.no_change.any_of_seven.share),
    "v-09": r0(WIN.all["2009-10"].best_year), "v-17": r0(WIN.all["2017-18"].best_year), "v-lo": r0(Math.min(...dry)), "v-hi": r0(Math.max(...dry)), "w-mean": f1(CALM.wind_mean) };
  for (const id in byId) eq(n(id), await t(id), byId[id]);
  eq(n("no number left open"), await page.$$eval("main span, main td", (e) => e.filter((x) => x.textContent.trim() === "–").map((x) => x.id || x.className).join(" ")), "");
  eq(n("two read the direct record"), direct.map((s) => s.id).join(" "), "MC25 RC26");
  eq(n("neither reads a year from it"), direct.filter((s) => s.marks.some((m) => m.from)).length, 0);
  eq(n("the best beginning without the wind is the same month"), steepest.k0, R2.beginning_chosen_freely.ocean.k0);
  eq(n("nobody named, second reading"), BLIND.filter((r) => S.find((s) => s.id === r.id).basis !== "question" && !/^no/i.test(r.judge.code)).length, 0);

  // figure 2: the record without the wind, and the table's last column
  await page.click('#testpick [data-k="B23 variance"]');
  await page.click("#calm");
  eq(n("silent without the wind"), await page.getAttribute("#says", "data-sounds"), "no");
  await page.click("#calm");
  const last = await page.$$eval("#otable tbody tr", (e) => e.map((x) => [x.getAttribute("data-k"), x.lastElementChild.textContent]));
  eq(n("seven rows"), last.length, 7);
  for (const [k, v] of last) eq(n("without the wind " + k), v.includes("silent"), !CALM.tests[k].sounds);
  eq(n("second code silent too"), ["all", "without_wind"].every((q) => Object.values(SEC.series[q].tests).every((x) => !x.sounds)), true);

  // figure 4: what is new is marked, and the card says what the years date
  eq(n("marked new"), (await page.$$eval("#dfig .row .new", (e) => e.map((x) => x.closest(".row").getAttribute("data-id")))).sort().join(" "), added.map((s) => s.id).sort().join(" "));
  await page.click('#dfig .row[data-id="MC25"] .hit');
  eq(n("card of McCarthy"), (await page.textContent("#dcard")).includes("Found by the check"), true);
  await page.click('#dfig .row[data-id="DD25"] .hit');

  // figure 5: the page's own fit against the one made before, for every edge and a run of years, with the wind and without
  const set = (id, v) => page.$eval("#" + id, (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, v);
  const says = () => page.$eval("#csays", (e) => ({ ...e.dataset, text: e.textContent }));
  for (const [k, clicks] of [["all", 0], ["without_wind", 1]]) {
    if (clicks) await page.click("#cw");
    near(n("straight on to 2100 " + k), +(await says()).line, COURSE[k].courses.line.at_2100, 0.01);
    for (const edge of [0, 2, 4, 6, 8, 10]) {
      await set("ce", edge);
      for (const [year, worse, size] of COURSE[k].courses.tipping[edge].years.filter((y) => [2035, 2047, 2050, 2065, 2100, 2140].includes(y[0]))) {
        await set("cy", year); const o = await says();
        near(n(`course ${k} ${edge} ${year}`), +o.worse, worse, 0.01); near(n(`its size ${k} ${edge} ${year}`), +o.k, size, 0.002);
        eq(n(`fits ${k} ${edge} ${year}`), o.fits, worse <= 1.92 ? "yes" : "no");
      }
    }
  }
  await page.click("#cw"); await set("ce", 6); await set("cy", 2065);
  eq(n("2065 fits as well"), (await says()).text.includes("as well as the straight line does"), true);
  eq(n("five in ten years ruled out"), COURSE.all.courses.five_sv_a_decade > 1.92 && COURSE.without_wind.courses.five_sv_a_decade > 1.92, true);

  // the made oceans' table
  for (const w of ["steady", "straight_line", "straight_line_as_steep", "tipping_2065"]) {
    const row = await page.$$eval(`#leantable tr[data-w="${w}"] td`, (e) => e.map((x) => x.textContent));
    eq(n("made " + w), row.join(" "), [["as_published", "as_late_as_the_ocean"], ["as_published", "before_2100"], ["edge_at_6", "before_2100"]].flatMap((q) => [M, D].map((m) => f1(m[q[0]][w][q[1]]))).join(" "));
  }

  // figure 6: the wind taken out of the ocean's own date; the winters
  const own = async () => page.$eval("#ownsays", (e) => ({ ...e.dataset, text: e.textContent }));
  await page.click("#k-reg"); await page.click("#own-calm");
  for (const s of CALM.sweep) { await set("k0", s.k0); near(n("month without the wind " + s.k0), +(await own()).year, s.year, 0.5); }
  await page.click("#k-reg"); await set("edge", 6); let o = await own();
  near(n("edge at 6 without the wind"), +o.year, CALM.edge["6 Sv"].year, 0.3); eq(n("no change fits worse"), o.text.includes("no change at all fits clearly worse"), true);
  await page.click("#own-calm"); await page.click("#k-reg");
  for (const q of ["with", "without"]) {
    const dots = await page.$$eval(`#wfig circle.${q}`, (e) => e.map((x) => [x.getAttribute("data-w"), +x.getAttribute("data-y"), +x.getAttribute("cy")])), from = WIN[q === "with" ? "all" : "without_wind"];
    eq(n("winters " + q), dots.length, 20);
    for (const [k, v] of dots) near(n("winter " + q + k), v, from[k].best_year, 1e-6);
    eq(n("winters inside the figure " + q), dots.every((d) => d[2] >= 40 && d[2] <= 206), true);
  }

  // the verdicts, recounted from the readings
  const partly = BLIND.filter((r) => r.direct_part.code !== "no").length, silent = [SEC.series.without_wind.tests, CALM.tests].every((x) => Object.entries(x).filter(([k]) => !k.startsWith("B21") && !k.includes("bandwidth")).every(([, v]) => !v.sounds));
  const held = { P217: byId["z-years"] >= 18 && !partly, P218: !direct.length, P219: silent };
  for (const id in held) eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), held[id] ? "held" : "failed");
  eq(n("nine predictions"), await page.$$eval("#ptable tr", (e) => e.length), 9);
  eq(n("the correction is told in the answer"), (await page.textContent("#answer")).includes("Corrected on 24 December 2026"), true);
  eq(n("the old claim is gone"), /no (such )?warning (was|has been) read/i.test(await page.textContent("#answer")), false);
  eq(n("rows of the check"), await page.$$eval("#ctable tbody tr", (e) => e.length), 9);
  const ids = await page.$$eval("[id]", (e) => e.map((x) => x.id)), hrefs = await page.$$eval('a[href^="#"]', (e) => e.map((x) => x.getAttribute("href").slice(1)));
  eq(n("ids are single"), ids.length, new Set(ids).size); eq(n("links inside the page lead somewhere"), hrefs.filter((h) => !ids.includes(h)).join(" "), "");

  if (shot > 0) await page.screenshot({ path: width === 1100 ? path.join(here, "process", "3.png") : path.join(process.argv[shot + 1], "shot3-390.png"), fullPage: true });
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
