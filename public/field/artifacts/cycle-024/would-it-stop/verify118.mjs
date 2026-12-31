// Reading 118: read the slow ice, the corrections and what was owed from the page, and compare them with the committed files.
// Usage: node verify118.mjs [--shot DIR]   (--shot writes process/4.png at 1100 px, and shot4-390.png into DIR);  PAGE=…/index.html reads another copy of the page
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const LATE = read("data118/late.json"), WARM = read("data118/warming.json").years, SECOND = read("data118/second.json"), CH = read("data118/chance.json"), TSA = read("data118/tsate.json"), KIND = read("data118/kinds.json"), SHAPE = read("data118/shape.json").sheets, SHAPE2 = read("data118/shape_second.json"), GROUND = read("data118/ground.json"), OLDG = read("data117/ground.json"), R115 = read("results115.json"), R = read("results118.json"), AGAIN = read("data117/again.json");
const PAGE = process.env.PAGE ? path.resolve(process.env.PAGE) : path.join(here, "index.html"), base = pathToFileURL(PAGE).href, shot = process.argv.indexOf("--shot");
const r0 = (v) => String(Math.round(v)), SHEETS = ["west", "greenland"], TAUS = ["0", "10", "30", "100", "300"], NAME = { west: "West Antarctica", greenland: "Greenland" };
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }
const C = (s, stop, d) => LATE.sheets[s].cases.find((c) => c.stop === stop && c.doubling === d), CLOSE = (a, b, by) => Math.abs(a - b) <= by;

// the slow ice worked out a third time, here: its loss at the year of telling, from the warming alone
function loss(s, tau, stop, year) {
  const f = LATE.sheets[s].fits[tau], per = LATE.sheets[s].per_decade / 10, t = (y) => (y <= 2025 ? WARM[y] : WARM[2025] + per * (Math.min(y, stop) - 2025));
  let now = 0; for (let y = 1880; y < 1910; y++) now += WARM[y] / 30;
  for (let y = 1880; y <= year; y++) now += (+tau ? 1 - Math.exp(-1 / +tau) : 1) * (t(y) - now);
  return f.a + f.b * now;
}
for (const s of SHEETS) for (const c of LATE.sheets[s].cases) for (const tau of TAUS) eq(`loss ${s} ${c.stop} ${c.doubling} ${tau}`, CLOSE(loss(s, tau, c.stop, c.stop + c.told), c.late[tau].loss_told, 1e-6), true);
// the second program, written without sight of the first
for (const s of SHEETS) for (const tau of TAUS) {
  const a = C(s, 2026, 100), b = SECOND.sheets[s];
  eq(`second program, false alarms ${s} ${tau}`, CLOSE(a.late[tau].false_at_told, b.at_fixed[tau], 4), true);
  eq(`second program, fit ${s} ${tau}`, CLOSE(LATE.sheets[s].fits[tau].worse_than_at_once, b.fits[tau].worse_than_tau0, .02), true);
  if (b.best_case[tau]) eq(`second program, years ${s} ${tau}: ${a.best_case[tau]?.years} and ${b.best_case[tau].first?.total}`, CLOSE(a.best_case[tau].years, b.best_case[tau].first.total, tau === "100" ? 50 : 10), true);      // the page says: a few years apart, decades apart at a hundred
}
const RUNS = (s, tau) => [C(s, 2026, 100).best_case[tau].years, SECOND.sheets[s].best_case[tau].first.total, ...Object.values(SECOND.more_seeds).map((q) => q[s].years[tau]), SECOND.with_the_other_formula_for_the_autocorrelation[s].years[tau]], ends = (s, tau) => [Math.min(...RUNS(s, tau)), Math.max(...RUNS(s, tau))];
// the better test: the middle of our five runs, and the second program within the spread the page names
const PACES = ["50", "100", "200"], better = (s, tau, d) => (tau === "unknown" ? SHAPE[s].does_not_know[d] : SHAPE[s].knows[tau][d])[1], theirs = (s, tau, d) => [SHAPE2, ...Object.values(SHAPE2.more_seeds)].map((q) => (tau === "unknown" ? q[s].does_not_know[d] : q[s].knows[tau][d]));
const APART = Math.max(...SHEETS.flatMap((s) => [...TAUS, "unknown"].flatMap((tau) => PACES.flatMap((d) => [...theirs(s, tau, d), ...(tau === "unknown" ? SHAPE[s].does_not_know[d] : SHAPE[s].knows[tau][d])].map((v) => Math.abs(v - better(s, tau, d)))))));
eq("the better test, spread of all runs", APART, R.better_test.furthest_from_the_middle); eq("the better test, two programs", APART <= 10, true);
const span = (v) => `${Math.min(...v)} to ${Math.max(...v)}`, known = (s, d = "100") => TAUS.map((tau) => better(s, tau, d)), big = (v) => Math.round(-v).toLocaleString("en-US");
const held = { P232: SHEETS.every((s) => TAUS.slice(1).every((t) => LATE.sheets[s].fits["0"].loglik - LATE.sheets[s].fits[t].loglik < 1.92)), P233: SHEETS.every((s) => C(s, 2026, 100).late["10"].false_at_told >= 20), P234: SHEETS.every((s) => !C(s, 2026, 100).best_case["30"] || C(s, 2026, 100).best_case["30"].years > 100) };
for (const k in held) eq(k, R.verdicts[k], held[k] ? "held" : "failed");

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } }), errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base); await page.waitForSelector("#ptable tr[data-pred=P234]");
  const n = (s) => width + " " + s, t = async (id) => (await page.textContent("#" + id)).trim(), body = (await page.textContent("main")).replace(/\s+/g, " ");
  if (shot > 0) {
    const out = width === 1100 ? path.join(here, "process/4.png") : path.join(process.argv[shot + 1], `shot4-${width}.png`); mkdirSync(path.dirname(out), { recursive: true });
    await page.click('#s-late [data-k="30"]'); const end = await page.$eval("#ground-h", (e) => e.getBoundingClientRect().top + scrollY);
    await page.screenshot({ path: out, fullPage: true, clip: { x: 0, y: 0, width, height: Math.min(16000, Math.round(end) - 20) } }); await page.click('#s-late [data-k="0"]');
  }
  eq(n("no figure left blank"), /[^\d]–[^\d]/.test(body.replace(/ – /g, "")), false);

  // figure 1 with slow ice, at every setting
  const stops = [...new Set(LATE.sheets.west.cases.map((c) => c.stop))], set = (id, v) => page.$eval("#" + id, (e, x) => { e.value = x; e.dispatchEvent(new Event("input")); }, v);
  for (const tau of TAUS) for (const s of SHEETS) {
    await page.click(`#s-late [data-k="${tau}"]`); await page.click(`#s-sheet [data-k=${s}]`);
    for (const d of [null, 25, 50, 100, 200, 400]) {
      await page.click(`#s-dbl [data-k="${d || "fit"}"]`);
      for (let i = 0; i < stops.length; i++) {
        await set("s-stop", i); const c = C(s, stops[i], d), says = await t("s-says"), k = `${tau} ${s} ${d} ${stops[i]}`, v = +c.late[tau].false_at_told.toFixed(2);
        const at = await page.$eval("#s-says", (e) => [+e.dataset.blue, +e.dataset.told]); eq(n("drawn loss " + k), CLOSE(at[0], loss(s, tau, stops[i], Math.min(at[1], 2150)), .11), true);
        if (tau === "0") { eq(n("at once " + k), says.includes("could be told only in"), true); continue; }
        eq(n("false " + k), says.includes(`read ${c.told} years after the stop, ${v > 99 ? "more than 99" : r0(v)} of 100 such ice sheets set off a false alarm`), true);
        eq(n("best " + k), says.includes(!c.best_case ? "we worked out for a stop in 2026" : `would tell after about ${better(s, tau, d)} years if one knew how slow the ice is, and after about ${better(s, "unknown", d)} if not`), true);
      }
    }
  }
  await page.click('#s-late [data-k="0"]'); await page.click("#s-sheet [data-k=west]"); await page.click('#s-dbl [data-k="100"]'); await set("s-stop", 0);

  // the bars
  for (const d of [50, 200, 100]) {
    await page.click(`#wt-pace [data-k="${d}"]`); const got = await page.$$eval("#wait g[data-s]", (e) => e.map((x) => [x.dataset.s, x.dataset.tau, x.dataset.simple, x.dataset.better].join()).sort().join("|"));
    eq(n("bars " + d), got, SHEETS.flatMap((s) => [...TAUS, "unknown"].map((tau) => [s, tau, tau === "unknown" ? "never sure" : tau === "0" ? C(s, 2026, d).told : C(s, 2026, d).best_case[tau]?.years ?? "over 600", better(s, tau, d)].join())).sort().join("|"));
  }
  eq(n("figure inside its frame"), await page.evaluate(() => { const box = document.querySelector("#wait").getBoundingClientRect(); return [...document.querySelectorAll("#wait text")].every((e) => { const b = e.getBoundingClientRect(); return b.left >= box.left - 1 && b.right <= box.right + 1; }); }), true);
  eq(n("a second program within two points"), SHEETS.every((s) => ["10", "30"].every((k) => CLOSE(C(s, 2026, 100).late[k].false_at_told, SECOND.sheets[s].at_fixed[k], 2))), true);
  const W = C("west", 2026, 100), G = C("greenland", 2026, 100), ten = SHEETS.flatMap((s) => LATE.sheets[s].cases.map((c) => c.late["10"].false_at_told)), finer = SHEETS.flatMap((s) => TAUS.slice(1).map((k) => -LATE.sheets[s].fits[k].worse_than_at_once));
  const SE = "standard_errors_above_where_2_are_needed", K = "first years keep their slope", B = "slope taken off the first years", S = "stricter", A = CH["antarctic 2015"], N = CH["arctic 2025"];
  const p = { "lt-w10": r0(W.late["10"].false_at_told), "lt-g10": r0(G.late["10"].false_at_told), "lt-w10b": r0(W.late["10"].false_at_told), "lt-g10b": r0(G.late["10"].false_at_told), "sh-w": better("west", "unknown", "100"), "sh-g": better("greenland", "unknown", "100"), "sh-wk": span(known("west")), "sh-gk": span(known("greenland")), "sh-sw": span(known("west").map((v) => better("west", "unknown", "100") - v)), "sh-sg": span(known("greenland").map((v) => better("greenland", "unknown", "100") - v)),
    "sh-sw5": span(known("west", "50").map((v) => better("west", "unknown", "50") - v)), "sh-sg5": span(known("greenland", "50").map((v) => better("greenland", "unknown", "50") - v)), "sh-ww": span([...known("west"), better("west", "unknown", "100")]), "sh-wg": span([...known("greenland"), better("greenland", "unknown", "100")]), "sh-now": r0(-W.late["30"].loss_at_the_stop), "sh-end10": big(W.late["10"].loss_in_the_end), "sh-end30": big(W.late["30"].loss_in_the_end), "sh-end100": big(W.late["100"].loss_in_the_end), "sh-end300": big(W.late["300"].loss_in_the_end), "sh-second": `within ${APART} years of ours`,
    "lt-lo": r0(Math.min(...ten)), "lt-hi": r0(Math.max(...ten)), "lt-worse": `${Math.min(...finer).toFixed(1)} to ${Math.max(...finer).toFixed(1)}`, "a-nw": 57, "a-ng": 84,
    "sc-se": A.means[S][SE][0].toFixed(2), "sc-se2": A.means[S][SE][0].toFixed(2), "sc-arc": N.means[B][SE][0].toFixed(2), "sc-arc2": N.means[B][SE][0].toFixed(2), "sc-ar4": N.lines[B][SE][0].toFixed(2), "sc-ar5": N.lines[B][SE][0].toFixed(2), "sc-any": r0(A.means[K].any), "sc-three": r0(A.means[K].as_many_or_more), "sc-anys": r0(A.means[S].any), "sc-two": r0(A.means[S].as_many_or_more), "sc-anyn": r0(N.means[K].any), "sc-anyb": r0(N.means[B].any),
    "kd-move": KIND.both_readers.movement, "kd-change": KIND.both_readers.change, "kd-loss": KIND.both_readers.loss, "kd-follows": KIND.both_readers.follows };
  for (const k in p) eq(n(k), await t(k), p[k]);

  // claims in words
  eq(n("nearly always, from thirty years on"), [W, G].every((c) => ["30", "100", "300"].every((k) => c.late[k].false_at_told > 95)), true);
  eq(n("very slow ice is told apart sooner, and loses more than the runaway"), SHEETS.every((s) => ["100", "300"].every((k) => better(s, k, "100") < better(s, "unknown", "100"))) && better("west", "300", "100") < better("west", "30", "100") && W.late["100"].loss_told < -214 * 2 ** .57, true);
  eq(n("the simple test's spread as the page says it"), SHEETS.every((s) => ["10", "30"].every((k) => ends(s, k)[1] - ends(s, k)[0] <= 20) && ends(s, "100")[1] - ends(s, "100")[0] <= 55), true);
  eq(n("the new draws for ice that answers at once"), body.includes(`new draws gave the simple test ${W.best_case["0"].years} and ${G.best_case["0"].years} years; the bars keep the 57 and 84`), true);
  eq(n("2,000 made records"), LATE.made, 2000); eq(n("two and a half standard errors by our first reading"), AGAIN["antarctic 2015"].means["117"]["DD23 variance"].in_standard_errors.toFixed(2), "2.53"); eq(n("said so"), body.includes("they stand 2.53 above"), true);
  eq(n("three tests, two by the stricter reading"), A.means[K].on_the_record + "/" + A.means[S].on_the_record, "3/2"); eq(n("two in the Arctic with each month's own trend taken off as well"), N.lines[K].on_the_record + "/" + N.lines[S].on_the_record + "/" + N.lines[B].on_the_record, "1/1/2"); eq(n("none in the Arctic, one by the third reading"), N.means[K].on_the_record + "/" + N.means[S].on_the_record + "/" + N.means[B].on_the_record, "0/0/1");
  const two = TSA.two_lowest_thermometers_apart, thaw = TSA.the_network_on_the_thaw_depth;
  eq(n("Tsaté: the network's own words"), /10-14 m/.test(thaw["2022"].comment) && ["2023", "2024", "2025"].every((y) => /UNRELIABLE/.test(thaw[y].comment)) && /drift/.test(thaw["2025"].comment), true);
  eq(n("Tsaté: a hundredth until 2022, six in 2025"), ["2018", "2019", "2020", "2021", "2022"].every((y) => two[y].mean < .015) && two["2025"].mean.toFixed(2) === "0.06", true); eq(n("Tsaté: the rise is larger than that"), TSA.at_10_m["2025"].mean - TSA.at_10_m["2022"].mean > .3 && TSA.at_10_m["2025"].mean > 0, true);
  eq(n("Tsaté framed"), await page.$$eval("#winters .doubt", (e) => e.length), Object.entries(GROUND.as_fixed["+0.00"].winters.TSA_0117.states).filter(([y, v]) => +y >= 2023 && v !== null && GROUND.uppermost["+0.00"].winters.TSA_0117.states[y] !== null).length);
  const sure = (g) => JSON.stringify(["as_fixed"].flatMap((k) => Object.entries(g[k]).map(([l, q]) => [l, q.single, q.two_or_more]))); eq(n("winters by the fixed rule, the same without the faulty days"), sure(GROUND), sure(OLDG)); eq(n("winters by both rules, the same"), Object.values(R.winters_same_as_before).every(Boolean), true);
  eq(n("the corrections"), await page.$$eval("#ctable tbody tr", (e) => e.length), 5); eq(n("the way to them"), await page.$eval('#answer a[href="#corrected"]', (e) => !!document.querySelector(e.getAttribute("href"))), true);
  for (const k in held) eq(n(k), await page.getAttribute(`tr[data-pred=${k}]`, "data-held"), held[k] ? "held" : "failed");
  const links = await page.$$eval("main a[href]", (e) => e.map((x) => x.getAttribute("href")).filter((h) => !/^https?:/.test(h)));
  for (const h of links) { let ok = true; if (h[0] === "#") { eq(n("link " + h), !!(await page.$(h)), true); continue; } try { readFileSync(path.join(path.dirname(PAGE), h.endsWith("/") ? h + "index.html" : h)); } catch { ok = false; } eq(n("link " + h), ok, true); }
  eq(n("errors"), errors.join(), ""); eq(n("outside requests"), outside.length, 0); eq(n("no sideways scroll"), await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.close();
}

const browser = await chromium.launch();
await Promise.all([1100, 390].map((w) => look(browser, w)));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
