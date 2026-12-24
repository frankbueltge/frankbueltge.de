// Study 112, state 2: read what the page says about the dates and compare it with the committed data.
// Usage: node verify112.mjs [--shot DIR]   (--shot writes process/2.png at 1100 px, and shot2-390.png into DIR)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const R = read("results112.json"), S = read("dates112.json").statements, OCEAN = read("data112/ocean.json"), EDGE = read("data112/edge.json");
const moc = read("data111/rapid-monthly.json").moc, CRY = read("sources112.json").siblings.studio;
const base = pathToFileURL(path.join(here, "index.html")).href, shot = process.argv.indexOf("--shot");
const r0 = (v) => String(Math.round(v)), f1 = (v) => v.toFixed(1), minus = (v) => (v < 0 ? "−" : "") + r0(Math.abs(v));
const avg = (a) => a.reduce((p, q) => p + q, 0) / a.length, W = R.worlds, reg = R.ocean.registered, free = R.beginning_chosen_freely;
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }
function near(name, got, want, by) { checks++; if (!(Math.abs(got - want) <= by)) { failed++; console.log("FAIL", name, "got", got, "want", want, "+-", by); } }

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [], outside = [], n = (s) => width + " " + s;
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base + "?seed=12");
  await page.waitForSelector("tr[data-pred=P216]");
  const t = async (id) => (await page.textContent("#" + id)).trim();

  // the text's numbers, recounted here from the committed data
  const science = S.filter((s) => s.basis !== "question"), names = (s) => s.marks.some((m) => m.from || m.around), words = ["no", "one", "two", "three", "four", "five"];
  const at = (k) => OCEAN.sweep.find((s) => s.k0 === k).year;
  const want = {
    "a-give": science.filter(names).length, "a-not": words[science.length - science.filter(names).length], "a-six": r0(EDGE.lines["6 Sv"].year),
    "a-mend": r0(Math.min(...OCEAN.sweep_without_the_low_months.map((s) => s.year))), "a-eq": r0(100 - W.dd23_collapse_2065.before_2100.share), "a-sci": science.length, "a-year": r0(reg.year), "a-early": r0(at(64)),
    "a-miss": r0(100 - W.sea_collapse_2065.before_2100.share), "d-n": "Twenty", "o-year": r0(reg.year), "o-edge": minus(reg.edge_at),
    "o-bare": r0(OCEAN.without_penalty.year), "o-early": r0(at(64)), "o-lvl0": f1(avg(moc.slice(0, 64))), "o-lvl1": f1(avg(moc.slice(64))),
    "o-free": f1(free.steady.best_beginning_before_2100.share), "o-slow": r0(free.slowing.best_beginning_before_2100.share),
    "o-six": r0(EDGE.lines["6 Sv"].year), "o-zero": r0(EDGE.lines["0 Sv"].year), "mv-e": r0(OCEAN.registered.year), "mv-f": r0(EDGE.lines["6 Sv"].year),
    "m-eq": r0(W.dd23_no_ramp.before_2100.share), "m-e21": r0(W.dd23_collapse_2065.before_2100.share), "m-e10": r0(W.dd23_collapse_2065.within_ten_years_of_2065.share),
    "r-one": r0(read("results111.json").worlds.no_change.tests["DD23 variance"].share), "o-mend": r0(Math.min(...OCEAN.sweep_without_the_low_months.map((s) => s.year))),
    "mv-reg": r0(OCEAN.registered.year), "mv-a": r0(at(64)), "mv-b": r0(at(70)), "mv-c": r0(OCEAN.registered.year), "mv-d": r0(OCEAN.without_penalty.year),
    "m-n": "2,000", "m-n2": "1,000", "m-no": f1(W.no_change.before_2100.share), "m-slow": r0(W.sea_slowing.before_2100.share),
    "m-c21": r0(W.sea_collapse_2065.before_2100.share), "m-c10": r0(W.sea_collapse_2065.within_ten_years_of_2065.share), "m-151": r0(R.check.within_published),
    "w-sci": science.length, "w-judge": science.some((s) => s.judge) ? "some" : "none", "w-dry": CRY.oceans_that_ran_dry, "w-before": CRY.a_test_sounding_at_the_last_reading_before, "w-after": CRY.at_the_first_after,
    "l-n": moc.length, "l-min": f1(Math.min(...moc)), "l-5": moc.filter((v) => v < 5).length || "no", "l-6": moc.filter((v) => v < 6).length || "no",
    "l-half": moc.filter((v) => v < avg(moc) / 2).length, "h-lo": r0(R.check.ci95[0]), "h-hi": r0(R.check.ci95[1]), "h-mean": r0(R.check.mean), "h-fall": f1(R.slowing_sv_by_2024)
  };
  for (const id in want) eq(n(id), await t(id), want[id]);
  eq(n("no number left open"), await page.$$eval("main span", (e) => e.filter((x) => x.textContent.trim() === "–").map((x) => x.id).join(" ")), "");
  eq(n("records"), W.no_change.records + " " + W.collapse_2065_151.records, "2000 1000");
  let low = 99; for (let i = 0; i + 12 <= moc.length; i++) low = Math.min(low, avg(moc.slice(i, i + 12)));
  eq(n("no twelve months below half"), low > avg(moc) / 2, true);

  // figure 4: a row for every statement, its boxes, its bars, its words, in each order
  for (let o = 0; o < 3; o++) {
    await page.click(`#dsort button:nth-of-type(${o + 1})`);
    eq(n("rows, order " + o), await page.$$eval("#dfig .row", (e) => new Set(e.map((x) => x.getAttribute("data-id"))).size), S.length);
  }
  await page.click("#dsort button:nth-of-type(1)");
  const X = await page.evaluate(() => { const g = [...document.querySelectorAll("#dfig .grid")].map((l) => +l.getAttribute("x1")); return { a: g[0], b: g[4] }; });
  const year = (px) => 2020 + ((px - X.a) / (X.b - X.a)) * 180, clip = (v) => Math.min(2200, Math.max(2020, v ?? Infinity));
  for (const s of S) {
    const g = `#dfig .row[data-id="${s.id}"]`;
    eq(n("boxes " + s.id), await page.$$eval(g + " .yes, " + g + " .no", (e) => e.map((x) => x.getAttribute("class")).join(" ")), [s.line, s.judge].map((v) => (v ? "yes" : "no")).join(" "));
    const bars = await page.$$eval(g + " .bar", (e) => e.map((x) => [+x.getAttribute("x"), +x.getAttribute("x") + +x.getAttribute("width")])), ranges = s.marks.filter((m) => m.from);
    eq(n("bars " + s.id), bars.length, ranges.length);
    ranges.forEach((m, i) => { near(n("from " + s.id), year(bars[i][0]), clip(m.from), 0.1); near(n("to " + s.id), year(bars[i][1]), clip(m.to), 0.1); });
    const dots = (await page.$$eval(g + " .pt", (e) => e.map((x) => +x.getAttribute("cx")))).map((v) => r0(year(v))).join(" ");
    eq(n("dots " + s.id), dots, s.marks.map((m) => m.at || m.around).filter(Boolean).join(" "));
    if (width === 1100) await page.click(g + " .hit"); else { await page.focus(g); await page.keyboard.press("Enter"); }
    const c = await page.textContent("#dcard");
    eq(n("condition " + s.id), (await page.textContent(g)).includes(s.only || ""), true);
    eq(n("card " + s.id), [s.who, s.said, s.term, s.read_from, s.line || "not said", s.judge || "nobody is named", ...s.quotes.map((q) => q.q)].filter((v) => !c.includes(v)).join("|"), "");
    eq(n("card link " + s.id), await page.getAttribute("#dcard a", "href"), s.url);
    eq(n("table " + s.id), (await page.textContent(`#dtable tr[data-id="${s.id}"]`)).includes(s.term), true);
  }
  await page.click('#dfig .row[data-id="DD25"] .hit');

  // figure 5: worked out in the browser, against the same months and edges worked out before
  const own = async () => page.$eval("#ownsays", (e) => ({ ...e.dataset, text: e.textContent }));
  const set = (id, v) => page.$eval("#" + id, (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, v);
  let o = await own();
  near(n("registered"), +o.year, reg.year, 0.5); near(n("registered edge"), +o.edge, reg.edge_at, 0.1); near(n("registered gain"), +o.gain, reg.gain, 0.002);
  eq(n("no change fits nearly as well"), o.text.includes("No change at all fits nearly as well"), reg.gain < 1.92);
  await page.click("#k-best"); o = await own(); near(n("best beginning"), +o.year, free.ocean.year, 0.5); near(n("its gain"), +o.gain, free.ocean.gain, 0.002);
  eq(n("a sensible edge"), +o.edge > 0 && +o.edge < 10, true);
  for (const s of OCEAN.sweep) { await set("k0", s.k0); near(n("month " + s.k0), +(await own()).year, s.year, 0.5); }
  await page.click("#mend");
  for (const s of OCEAN.sweep_without_the_low_months) { await set("k0", s.k0); near(n("mended " + s.k0), +(await own()).year, s.year, 0.5); }
  await page.click("#k-reg"); await set("edge", 6); o = await own();
  near(n("edge at 6"), +o.year, EDGE.lines["6 Sv"].year, 0.3); near(n("edge at 6, from"), +o.from, EDGE.lines["6 Sv"].from, 1); near(n("edge at 6, level"), +o.edge, 6, 0.01);
  eq(n("edge at 6, to never"), o.text.includes("so does no change at all"), EDGE.lines["6 Sv"].to === null);
  await set("edge", 5); near(n("edge at 5"), +(await own()).year, EDGE.lines["5 Sv"].year, 0.3);
  await set("edge", 0); near(n("edge at 0"), +(await own()).year, EDGE.lines["0 Sv"].year, 0.3);
  await set("edge", 10); near(n("edge at 10"), +(await own()).year, EDGE.lines["10 Sv"].year, 0.3);
  await page.click("#k-reg");

  // figure 6: a hundred dots a world, and its table
  const g6 = await page.$$eval("#mfig g[data-w]", (e) => e.map((x) => [x.getAttribute("data-w"), x.getAttribute("data-dots").split(" ").map(Number), x.querySelectorAll("circle").length]));
  eq(n("worlds drawn"), g6.length, 6);
  for (const [w, d, c] of g6) {
    eq(n("hundred " + w), c + " " + d.reduce((a, b) => a + b, 0), "100 100");
    near(n("dots before 2100 " + w), d.slice(0, 8).reduce((a, b) => a + b, 0), W[w].before_2100.share, 4.1);
    near(n("dots without a date " + w), d[19], W[w].no_date.share + W[w].not_datable.share, 1);
  }
  await page.$eval("#mtable", (e) => (e.closest("details").open = true));
  for (const w of [...g6.map((x) => x[0]), "kind_case", "no_change_151", "no_change_converted"]) {
    const v = W[w], row = await page.$$eval(`#mtable tr[data-w="${w}"] td`, (e) => e.map((x) => x.textContent));
    eq(n("table " + w), row.join(" "), [v.before_2100.share, v.within_ten_years_of_2065.share, v.before_2200.share - v.before_2100.share, v.later_than_2200.share, v.no_date.share + v.not_datable.share].map(f1).join(" "));
  }
  await page.$eval("#mtable", (e) => (e.closest("details").open = false));

  // verdicts, recounted from the shares
  const held = { P214: W.no_change.before_2100.share > 20, P215: reg.year >= 2100, P216: W.dd23_collapse_2065.within_ten_years_of_2065.share < 25 };
  for (const id in held) eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), held[id] ? "held" : "failed");
  eq(n("P214 text"), (await page.textContent("tr[data-pred=P214]")).includes(f1(W.no_change.before_2100.share) + " of 100"), true);
  eq(n("P216 text"), (await page.textContent("tr[data-pred=P216]")).includes(f1(W.dd23_collapse_2065.within_ten_years_of_2065.share) + " of 100"), true);

  if (shot > 0) {
    await page.click("#open");
    await page.screenshot({ path: width === 1100 ? path.join(here, "process", "2.png") : path.join(process.argv[shot + 1], "shot2-390.png"), fullPage: true });
  }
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
