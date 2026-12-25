// Study 116, state 2: read the figures of the new sections from the page and compare them with results116.json and the files in data116/.
// Usage: node verify116.mjs [--shot DIR]   (--shot writes process/2.png at 1100 px, and shot2-390.png into DIR)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const R = read("results116.json"), READ = read("data116/readings.json"), CENSUS = read("data116/census.json"), NY = read("data116/newyear.json"), ICE = read("data116/seaice.json"), LINES = read("data116/lines.json"), LONG = read("data115/records.json").long;
const base = pathToFileURL(path.join(here, "index.html")).href, shot = process.argv.indexOf("--shot");
const f = (v, k) => v.toFixed(k).replace("-", "−"), r0 = (v) => String(Math.round(v)), th = (v) => Math.round(v).toLocaleString("en-US");
const WORD = ["none", "one", "two", "three", "four", "five", "six", "seven"], sum = (a) => a.reduce((x, y) => x + y, 0);
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }

// counted again here from the committed files, not taken from results116.json
const kept = CENSUS.rows.filter((r) => r.by[0] && r.by[1] && !r.same_as), any = (a) => a[0] || a[1], spans = (r) => any(r.years) && r.span.covers !== null;
const count = { years: kept.filter(spans).length, whom: kept.filter((r) => any(r.whom)).length, loss: kept.filter((r) => r.loss[0] && r.loss[1] && !spans(r)).length };
const winters = Object.values(NY).filter((v) => v.read), back = (k) => winters.filter((v) => v[k].closed_on && v[k].open).length;
const lost = Object.fromEntries(Object.entries(LONG).map(([k, q]) => [k, -sum(q.balance)]));
const ten = (k) => { const b = LONG[k].balance, t = b.slice(0, -9).map((_, i) => sum(b.slice(i, i + 10)) / 10), i = t.indexOf(Math.max(...t)); return [t[i], LONG[k].years[i]]; };

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } }), errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base); await page.waitForSelector("#ptable tr[data-pred=P228]");
  if (shot > 0) {
    const out = width === 1100 ? path.join(here, "process/2.png") : path.join(process.argv[shot + 1], `shot2-${width}.png`);
    mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out, fullPage: true });
  }
  const n = (s) => width + " " + s, t = async (id) => (await page.textContent("#" + id)).trim();
  const set = (id, v) => page.$eval("#" + id, (e, x) => { e.value = x; e.dispatchEvent(new Event("input")); }, v);
  const body = (await page.textContent("main")).replace(/\s+/g, " ");
  eq(n("no figure left blank"), /[^\d]–[^\d]/.test(body.replace(/ – /g, "")), false);

  // sea ice, at every year a visitor can choose
  const T = R.tests, A = R.sea_ice.arctic, S = R.sea_ice.antarctic;
  for (const y of R.read_at) {
    await set("sea-year", y); const says = await t("sea-says"), i = R.read_at.indexOf(y);
    const k = ["arctic", "antarctic"].map((h) => sum(T.map((x) => +READ[h][y][x].sounds)));
    eq(n("tests at " + y), says.startsWith(`Read at the end of ${y}: ${WORD[k[0]]} of the seven tests ${k[0] === 1 ? "sounds" : "sound"} in the Arctic, ${WORD[k[1]]} in the Antarctic.`), true);
    eq(n("made at " + y), says.includes(`in ${r0(A.made_any_at_each_reading[i])} of 100 cases for the Arctic and in ${r0(S.made_any_at_each_reading[i])} for the Antarctic`), true);
    for (const [j, h] of ["arctic", "antarctic"].entries()) eq(n(`cells ${h} ${y}`), await page.$$eval(`#sea-${h} rect.cell1`, (e, y) => e.filter((x) => +x.dataset.y === y).length, y), k[j]);
    eq(n("nothing shown of the future " + y), await page.$$eval("#sea-antarctic rect.cell0, #sea-antarctic rect.cell1", (e, y) => e.filter((x) => +x.dataset.y > y).length, y), 0);
  }
  await page.click("#sea-level [data-k=lines]");
  for (const y of [1998, 2008, 2015, 2025]) {
    await set("sea-year", y); const k = ["arctic", "antarctic"].map((h) => sum(LINES[h][y].sound));
    eq(n("own trends at " + y), await t("sea-says"), `Read at the end of ${y}: ${WORD[k[0]]} of the seven tests ${k[0] === 1 ? "sounds" : "sound"} in the Arctic, ${WORD[k[1]]} in the Antarctic.`);
  }
  await page.click("#sea-level [data-k=means]");
  eq(n("the memory of the Antarctic ice from 2010 on, both ways"), R.read_at.every((y) => (READ.antarctic[y][T[3]].sounds === true) === (y >= 2010) && (LINES.antarctic[y].sound[3] === 1) === (y >= 2010)), true);
  eq(n("from 2008 on one test, Ditlevsen's swings"), R.read_at.filter((y) => y >= 2008 && y <= 2023).every((y) => READ.arctic[y][T[5]].sounds), true);
  eq(n("the button at the end"), await t("sea-next"), "Back to the end of 2015"); await page.click("#sea-next"); eq(n("back to 2015"), await t("sea-yearv"), "end of 2015");
  // the line on the page is the anomaly of the committed months: one value, December 2014, worked out here
  const dec = ICE.antarctic.months.filter(([y, m, , d]) => m === 12 && y >= 1979 && y <= 2015 && d >= 10).map((r) => [r[0], r[2]]), want = dec.find((r) => r[0] === 2014)[1] - sum(dec.map((r) => r[1])) / dec.length;
  const ends = await page.$eval("#sea-antarctic path.meas:last-of-type", (e) => e.getAttribute("d").slice(1).split("L").map((p) => +p.split(" ")[1]));
  const plot = width < 760 ? 150 : 170; eq(n("December 2014"), Math.abs(3 - (ends.at(-13) - 30) / plot * 6 - want) < .03, true);
  const before = (h, last) => R.read_at.filter((y) => y <= last && T.some((x) => READ[h][y][x].sounds)).length;
  const p = { "x-sea": WORD[sum(T.map((x) => +READ.antarctic[2015][x].sounds))], "sea-often": before("arctic", 2025), "sea-of": R.read_at.length, "sea-made": r0(S.made_any), "sea-made3": r0(S.made_as_many_or_more), "sea-oftenmade": r0(A.made_sounded_as_often), "sea-ever": r0(S.made_ever_by_then), "sea-runmade": r0(S.made_run_as_long),
    "x-n": kept.length, "x-n2": kept.length, "c-n": kept.length, "x-years": count.years, "c-y": count.years, "x-n3": count.years, "x-whom": count.whom, "c-w": count.whom, "c-texts": CENSUS.texts, "c-word": CENSUS.sentences_with_the_word, "c-works": CENSUS.works,
    "x-lines": WORD[sum(LINES.antarctic[2015].sound)], "x-linesa": WORD[sum(LINES.arctic[2025].sound)], "sea-lines": WORD[sum(LINES.antarctic[2015].sound)], "sea-linesa": WORD[sum(LINES.arctic[2025].sound)],
    "sea-linesmade": r0(sum(LINES.made["antarctic 2015"].counts.slice(sum(LINES.antarctic[2015].sound))) / 10), "sea-linesmadea": r0(LINES.made["arctic 2025"].any), "x-made1": r0(S.made_any), "sea-antoften": before("antarctic", 2015), "sea-antof": 18, "sea-antoftenmade": r0(S.made_sounded_as_often),
    "sea-slo": f(Math.min(...LINES.slope_per_decade.arctic.map(Math.abs)), 1), "sea-shi": f(Math.max(...LINES.slope_per_decade.arctic.map(Math.abs)), 1), "c-vague": kept.filter((r) => any(r.years) && !spans(r)).length, "c-else": kept.filter((r) => spans(r) && !r.span.words.split("…").every((w) => r.sentence.includes(w.trim()))).length,
    "c-ytexts": new Set(kept.filter(spans).map((r) => r.title)).size, "c-from": new Set(kept.map((r) => r.title)).size, "c-green": kept.filter((r) => r.element === "G").length, "c-recent": kept.filter((r) => spans(r) && r.year >= 2025).length,
    "c-yboth": kept.filter((r) => r.years[0] && r.years[1]).length, "c-wboth": kept.filter((r) => r.whom[0] && r.whom[1]).length, "c-kappa": f(R.census.kappa, 2), "c-both": CENSUS.rows.filter((r) => r.by[0] && r.by[1]).length,
    "c-took1": CENSUS.rows.filter((r) => r.by[0]).length, "c-took2": CENSUS.rows.filter((r) => r.by[1]).length, "c-wide": `${CENSUS.rows.filter(spans).length} and ${CENSUS.rows.filter((r) => any(r.whom)).length} of ${CENSUS.rows.length}`,
    "ny-lo": back("without the doubted"), "ny-hi": back("all"), "ny-of": winters.filter((v) => v.all.closed_on).length,
    "x-made3": r0(S.made_as_many_or_more), "b-werr": f(sum(LONG.west.sigma.slice(0, 10)) / 10, 0), "b-gerr": f(sum(LONG.greenland.sigma.slice(0, 10)) / 10, 0), "b-gten": th(lost.greenland / ten("greenland")[0]), "x-gyears": LONG.greenland.years.length, "b-w": th(lost.west / Math.max(...LONG.west.balance)), "b-g": th(lost.greenland / Math.max(...LONG.greenland.balance)) };
  for (const k in p) eq(n(k), await t(k), p[k]);

  // claims in words
  eq(n("sounded at every Arctic reading 2008 to 2023, silent since"), R.read_at.every((y) => y < 2008 || T.some((x) => READ.arctic[y][x].sounds) === (y <= 2023)), true);
  eq(n("West Antarctica never gained over ten years"), ten("west")[0] < 0, true); eq(n("Greenland's best ten are its first"), ten("greenland")[1], LONG.greenland.years[0]);
  eq(n("more than a thousand years"), lost.greenland / ten("greenland")[0] > 1000 && lost.greenland / ten("greenland")[0] < 2000, true); eq(n("West Antarctica's best ten are its first"), ten("west")[1], LONG.west.years[0]);
  eq(n("no span for Greenland"), kept.some((r) => r.element === "G" && spans(r)), false);
  eq(n("thinned days change no verdict"), JSON.stringify(R.after["every other day"].arctic) === JSON.stringify(A.readings[2025].sound) && JSON.stringify(R.after["every other day"].antarctic) === JSON.stringify(S.readings[2015].sound), true);
  eq(n("begun in 1988"), sum(R.after["begun in 1988"].arctic) + "/" + sum(R.after["begun in 1988"].antarctic), "0/4");
  eq(n("two winters never closed"), winters.filter((v) => !v.all.closed_on).length + "/" + winters.filter((v) => !v["without the doubted"].closed_on).length + "/" + winters.filter((v) => !v.all.closed_on && v.all.open).length, "2/2/2");
  const mean = (y) => { const m = ICE.antarctic.months.filter((r) => r[0] === y); return sum(m.map((r) => r[2])) / m.length; };
  eq(n("fell in 2016, part of the way back, lower still in 2023"), mean(2016) < mean(2015) - .8 && mean(2020) > mean(2017) + .5 && mean(2023) < mean(2017), true);

  // the sentences
  for (const [k, c] of [["years", count.years], ["whom", count.whom], ["loss", count.loss], ["all", kept.length]]) {
    await page.click(`#c-show [data-k=${k}]`); eq(n("shown " + k), (await t("c-count")) + "|" + await page.$$eval("#census rect:not(.dim)", (e) => e.length), `1 of ${c}|${c}`);
  }
  await page.click("#c-show [data-k=years]"); const seen = new Set();
  for (let i = 0; i < count.years; i++) { seen.add(await t("c-s")); eq(n("a span is named " + i), (await t("c-mark")).startsWith("For how long: “"), true); await page.click("#c-next"); }
  eq(n("walked through all that name a span"), kept.filter(spans).every((r) => seen.has(r.sentence)), true);
  await page.click("#census rect[data-i='40']"); eq(n("a square opens its sentence"), await t("c-s"), kept[40].sentence);

  // putting back, at every span
  const H = await page.$eval("#back-h", (e) => +e.max + 1);
  for (let i = 0; i < H; i++) {
    await set("back-h", i); const y = +(await t("back-v")).replace(/[^\d]/g, ""), s = await t("back-says"), g = (v) => (v < 10 ? f(v, 1) : th(v));
    eq(n("needed within " + y), s.includes(`within ${th(y)} years`) && s.includes(`would have to gain ${g(lost.west / y)} billion tonnes every year`) && s.includes(`Greenland would have to gain ${g(lost.greenland / y)}.`) && s.includes(lost.greenland / y > ten("greenland")[0] ? "too little" : "enough"), true);
    const texts = [...new Map(kept.filter(spans).map((r) => [r.title, r.span.covers])).values()], beyond = texts.filter((c) => c[0] >= y).length;
    eq(n("texts beyond " + y), await page.$eval("#spans-says", (e) => e.dataset.beyond + "/" + e.dataset.n), beyond + "/" + texts.length); eq(n("texts beyond, in words " + y), (await t("spans-says")).startsWith(`${beyond || "None"} of the ${texts.length} texts`), true);
  }
  const best = { west: Math.max(...LONG.west.balance), greenland: Math.max(...LONG.greenland.balance) };
  eq(n("eighty years against the best year"), lost.west / 80 > best.west && lost.greenland / 80 > best.greenland, true);

  for (const id of ["P226", "P227", "P228"]) eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), R.verdicts[id]);
  eq(n("errors"), errors.join(), ""); eq(n("outside requests"), outside.length, 0);
  eq(n("no sideways scroll"), await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.close();
}

const browser = await chromium.launch();
await Promise.all([1100, 390].map((w) => look(browser, w)));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
