// Reading 114, state 4: read the repaired table and figure 8 from the page and recount them from the committed counts.
// Usage: node verify114.mjs [--page FILE] [--shot DIR]
//   --page: the copy of this page in presentations/;  --shot: writes process/4.png at 1100 px, and shot4-390.png into DIR
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const LEAN = read("lean114.json"), ON = read("on114.json"), HAD = read("courses113.json"), SW = read("swings114.json"), STUDIO = read("results114.json").studio.sounding_of_running, R2 = read("results112.json");
const target = path.resolve(arg("--page") || path.join(here, "index.html")), shot = arg("--shot");
const KINDS = ["steady", "thinning", "slowing", "tipping"], STEEP = "thinning as steeply as the course", M = ON.records;
const r0 = (v) => String(Math.round(v)), f1 = (v) => v.toFixed(1), sum = (a) => a.reduce((x, y) => x + y, 0);
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }
const row = Object.fromEntries(ON.readings.map((r) => [r.year, r.kinds]));
const up = (k) => M - k.fallen_already;
const share = (k, rule, test) => (!up(k) ? null : test !== null ? k.each[test] : (100 * sum(k.how_many_of_seven.slice(rule))) / up(k));

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [], outside = [], n = (s) => width + " " + s;
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(pathToFileURL(target).href + "?seed=12");
  await page.waitForSelector("tr[data-pred=P222]");
  const t = async (id) => (await page.textContent("#" + id)).trim(), body = (await page.textContent("main")).replace(/\s+/g, " ");
  const all = async (c) => [...new Set(await page.$$eval("." + c, (e) => e.map((x) => x.textContent)))].join("|");

  // section 6: the repaired table and what is said of it
  const W = LEAN.with_wind, D = LEAN.without_wind, late = (m, k) => m.kinds[k].as_published.as_late_as_the_ocean.share;
  for (const k of [...KINDS, STEEP]) {
    const got = await page.$$eval(`#leantable tr[data-w="${k}"] td`, (e) => e.map((x) => x.textContent));
    eq(n("made " + k), got.join(" "), [["as_published", "as_late_as_the_ocean"], ["as_published", "before_2100"], ["edge_at_6", "before_2100"]].flatMap((q) => [W, D].map((m) => f1(m.kinds[k][q[0]][q[1]].share))).join(" "));
  }
  const old = HAD.all.made.as_published;
  const cls = { "s-own": r0(R2.ocean.registered.year), "s-n2": M.toLocaleString("en"), "s-tl": r0(late(W, "tipping")), "s-ll": r0(late(W, "thinning")), "s-nl": r0(late(W, "steady")), "s-tl2": r0(late(D, "tipping")), "s-ll2": r0(late(D, "thinning")),
    "s-had": r0(old.tipping_2065.as_late_as_the_ocean) };
  const ids = { "s-pair": r0(W.told_apart_in_pairs.as_published.thinning), "s-pair2": r0(W.told_apart_in_pairs.as_published[STEEP]), "s-gone": W.kinds.tipping.fallen_already || "none", "s-gone2": D.kinds.tipping.fallen_already || "none",
    "s-hadp": r0(old.told_apart_in_pairs), "s-hadp2": r0(old.told_apart_in_pairs_when_as_steep) };
  const three = late(W, "thinning") / late(W, "tipping"), two = late(D, "thinning") / late(D, "tipping");
  eq(n("three to one"), body.includes("about three to one, or two to one without the wind") && Math.round(three) === 3 && Math.round(two) === 2, true);
  eq(n("two to one against the steeper"), Math.round(late(W, STEEP) / late(W, "tipping")), 2);
  eq(n("most weakening oceans dated with the edge set"), W.kinds.thinning.edge_at_6.before_2100.share > 50 && W.kinds.slowing.edge_at_6.before_2100.share > 50, true);
  for (const [v, words] of [[SW.as_check_113_made_them.memory, "a memory of 0.54 from one month"], [SW.the_record.memory, "where the record has 0.33"], [SW.the_2023_equation_with_its_own_numbers.memory, "each month keeps 0.87"], [SW.as_repaired.memory, "deviation, here 0.36"]])
    eq(n(words), body.includes(words) && words.includes(v.toFixed(2)), true);

  // section 8: the numbers in the text, recounted
  const any = (y, k) => share(row[y][k], 1, null), odds = (y, rule = 1, test = null) => { const a = share(row[y].tipping, rule, test), b = share(row[y].slowing, rule, test); return a + b ? (100 * a) / (a + b) : null; };
  for (const y of [2024, 2034, 2044, 2054]) {
    const s = String(y).slice(2);
    for (const k of KINDS) cls[`g-${k}-${s}`] = r0(any(y, k));
    Object.assign(cls, { [`g-over-${s}`]: r0((100 * row[y].tipping.fallen_already) / M), [`g-left-${s}`]: up(row[y].tipping), [`g-odds-${s}`]: r0(odds(y)), [`g-silent-${s}`]: r0(100 - any(y, "tipping")),
      [`g-set-${s}`]: r0((100 * STUDIO[y].set[0]) / STUDIO[y].set[1]), [`g-still-${s}`]: r0((100 * STUDIO[y].still[0]) / STUDIO[y].still[1]) });
  }
  for (const k of KINDS) cls["g-first-" + k] = r0(ON.first_alarm[k].share);
  cls["g-before"] = r0(ON.fell_by_march_2064.with_an_alarm_at_a_reading_before.share); cls["g-half"] = r0(ON.fell_by_march_2064.year_quantiles.p50);
  Object.assign(cls, { "g-four-tip": r0(share(row[2044].tipping, 4, null)), "g-four-slow": r0(share(row[2044].slowing, 4, null)), "g-four-odds": r0(odds(2044, 4)) });
  const rules = [...Array(7)].map((_, k) => [k + 1, null]).concat([...Array(7)].map((_, i) => [1, i]));
  eq(n("no rule fills one row and empties the other"), rules.some(([k, i]) => [2024, 2034, 2044].some((y) => share(row[y].tipping, k, i) > 75 && share(row[y].slowing, k, i) < 25)), false);
  for (const c in cls) { const got = await all(c); if (got) eq(n("." + c), got, cls[c]); }
  for (const c of ["g-tipping-34", "g-slowing-34", "g-odds-34", "g-odds-44", "g-half", "g-left-54", "g-before", "g-silent-24", "g-set-54", "s-tl", "s-had"]) eq(n("said: " + c), (await all(c)) !== "", true);
  for (const id in ids) eq(n(id), await t(id), ids[id]);
  for (const [k, v] of Object.entries(read("results114.json").studio.dated_before_2100_of_600)) eq(n("the Studio's dates " + k), await t("m-st-" + k), r0(v / 6));
  eq(n("half over by 2044"), row[2044].tipping.fallen_already / M > 0.45 && row[2044].tipping.fallen_already / M < 0.55, true);
  eq(n("over does not outrun the counts"), KINDS.every((k) => ON.readings.every((r) => sum(r.kinds[k].how_many_of_seven) === up(r.kinds[k]))), true);

  // figure 8 under every rule: the seven counts, then each test alone
  const cells = () => page.$$eval("#lfig .cell", (e) => e.map((g) => ({ ...g.dataset, a: g.querySelectorAll(".sounds").length, q: g.querySelectorAll(".quiet").length, o: g.querySelectorAll(".over").length, text: g.querySelector("text").textContent })));
  const compare = async (what, rule, test) => {
    const c = await cells(); eq(n(what + " cells"), c.length, 20);
    for (const x of c) {
      const k = row[x.y][x.k], v = share(k, rule, test), over = Math.round((100 * k.fallen_already) / M), a = Math.round(((100 - (100 * k.fallen_already) / M) * (v || 0)) / 100);
      eq(n(`${what} ${x.k} ${x.y}`), [x.o, x.a, x.q, x.share].join(" "), [over, a, 100 - over - a, v === null ? "" : v.toFixed(3)].join(" "));
      eq(n(`${what} ${x.k} ${x.y} label`), parseInt(x.text, 10) || (x.text === "all over" ? "all over" : 0), v === null ? "all over" : up(k) < 100 ? Math.round((up(k) * v) / 100) : Math.round(v));
    }
    const say = await page.$eval("#lsays", (e) => ({ odds: e.dataset.odds, text: e.textContent }));
    eq(n(what + " odds"), say.odds, [2024, 2034, 2044].map((y) => { const v = odds(y, rule, test); return v === null ? "none" : v.toFixed(3); }).join(" "));
    eq(n(what + " sentence"), say.text.includes("makes the tipping " + [2024, 2034, 2044].map((y) => odds(y, rule, test)).filter((v) => v !== null).map(r0).join(", ").replace(/, (\d+)$/, " and $1") + " in 100 likely"), true);
  };
  for (let k = 1; k <= 7; k++) { await page.$eval("#lk", (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, k); await compare("at least " + k, k, null); }
  for (let i = 0; i < 7; i++) { await page.click(`#ltests [data-i="${i}"]`); eq(n("pressed " + i), await page.$$eval('#ltests [aria-pressed="true"]', (e) => e.length), 1); await compare(ON.tests[i], 1, i); }
  await page.$eval("#lk", (e) => { e.value = 1; e.dispatchEvent(new Event("input")); });

  // the predictions
  const above = ON.readings.map((r) => share(r.kinds.thinning, 1, null) - share(r.kinds.steady, 1, null));
  const held = { P220: late(W, "tipping") < 20, P221: Math.max(...above) <= 5, P222: any(2054, "tipping") < 2 * any(2054, "slowing") };
  for (const id in held) eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), held[id] ? "held" : "failed");
  const rows = await page.$$eval("#ptable tr", (e) => e.map((x) => [x.firstElementChild.textContent, x.children[2].textContent]));
  eq(n("twelve predictions"), rows.map((r) => r[0]).join(" "), Array.from({ length: 12 }, (_, i) => "P" + (211 + i)).join(" "));
  eq(n("how many held"), await t("p-held"), ["seven", "eight", "nine", "ten"][rows.filter((r) => r[1] === "held").length - 7]);

  // the page as a whole
  eq(n("no number left open"), await page.$$eval("main span, main td", (e) => e.filter((x) => x.textContent.trim() === "–").map((x) => x.id || x.className).join(" ")), "");
  eq(n("both corrections stand in the answer"), (await page.textContent("#answer")).includes("Corrected twice on 24 December 2026"), true);
  const names = await page.$$eval("[id]", (e) => e.map((x) => x.id)), hrefs = await page.$$eval("a[href]", (e) => e.map((x) => x.getAttribute("href")));
  eq(n("ids are single"), names.length, new Set(names).size);
  eq(n("links inside the page"), hrefs.filter((h) => h.startsWith("#") && !names.includes(h.slice(1))).join(" "), "");
  eq(n("links to files"), hrefs.filter((h) => !/^(#|https?:)/.test(h) && !existsSync(path.join(path.dirname(target), h))).join(" "), "");
  if (shot) await page.screenshot({ path: width === 1100 ? path.join(here, "process", "4.png") : path.join(shot, "shot4-390.png"), fullPage: true });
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
