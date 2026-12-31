// Study 119: read what the page shows a visitor at two widths, compare it with the committed counts in data119/, and grow forests in the page
// to see that they fall where the committed ones do. Usage: node verify119.mjs [--shot DIR]   (--shot writes shot-1100.png and shot-390.png into DIR; process/1.png was taken so in state 1)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(readFileSync(path.join(here, "data119", f), "utf8"));
const G = read("gate.json"), N = read("made-nothing.json"), DRY = read("made-drying.json"), ST = read("made-strength.json"), SAT = read("made-satellites.json"), WAVE = read("made-waves.json"), WET = read("dryness.json"), SPAN = read("spans.json");
const shot = process.argv.indexOf("--shot"), AT = 7, BAR = 76.2, f = (v, k) => (v + Math.sign(v) * 1e-9).toFixed(k).replace("-", "−"), r0 = (v) => String(Math.round(v));
const per = (rows, is) => 100 * rows.filter(is).length / rows.length, median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const quant = (a, q) => { const s = [...a].sort((x, y) => x - y), h = (s.length - 1) * q, i = Math.floor(h); return s[i] + (h - i) * ((s[i + 1] ?? s[i]) - s[i]); };
let checks = 0, failed = 0;
const eq = (name, got, want) => { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } };
const near = (name, got, want, tol) => { checks++; if (!(Math.abs(got - want) <= tol)) { failed++; console.log("FAIL", name, "got", got, "want", want, "±", tol); } };
const phases = N.phases.forests, pushes = N.pushes.forests, many = (rows) => per(rows, (r) => r.count[AT] >= BAR), manyLow = (rows) => per(rows, (r) => r.count_low >= BAR), dry = Object.values(DRY), waves = Object.keys(DRY).map((k) => WAVE[k].forests), best = Object.keys(DRY).reduce((a, b) => (DRY[b].explained > DRY[a].explained ? b : a));
const sure = (rows) => per(rows, (r) => r.p < 0.001), steady = [...phases, ...pushes].filter((r) => r.tau >= G.tau_2003).length, at = (rows) => rows.map((r) => r.count[AT]);

async function look(browser, width, dark) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: dark ? "dark" : "light" }), errors = [], outside = [], n = (s) => `${width}${dark ? " dark" : ""} ${s}`;
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (q) => { if (!/^(file|blob|data):/.test(q.url())) outside.push(q.url()); });
  await page.goto(pathToFileURL(path.join(here, "index.html")).href);
  await page.$$eval("details", (e) => e.forEach((d) => { d.open = true; }));          // since state 2 some of these figures lie folded
  const grown = () => page.evaluate(() => +document.body.dataset.grown || 0), rest = async (k) => page.waitForFunction((k) => +document.body.dataset.grown >= k && !document.body.dataset.busy, k, { timeout: 60000 });
  await rest(1);
  if (shot > 0 && !dark) { const out = path.join(process.argv[shot + 1], `shot-${width}.png`); mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out, fullPage: true }); }
  const text = async (s) => (await page.textContent(s)).replace(/\s+/g, " ").trim(), v = async (k) => { const all = await page.$$eval(`[data-v="${k}"]`, (e) => e.map((x) => x.textContent)); return new Set(all).size === 1 ? all[0] : all.join("|"); };

  // the numbers in the text, each worked out here from the committed forests
  const curve = G.curve, sats = Object.values(SAT), want = {
    cells: "6,399", own: f(G.count_2003, 1), ownfull: f(G.count_full, 1), tau: f(G.tau_2003, 2), taufull: f(G.tau_full, 2),
    calm: f(many(phases), 1), calm0: r0(many(phases)), calmlow: f(manyLow(phases), 1), calm2: f(many(pushes), 1), calmlow2: f(manyLow(pushes), 1),
    calmlo: r0(quant(at(phases), 0.05)), calmhi: r0(quant(at(phases), 0.95)), calmlo2: r0(quant(at(pushes), 0.05)), calmhi2: r0(quant(at(pushes), 0.95)),
    p1: f(sure(phases), 1), p2: f(sure(pushes), 1), p1r: r0(sure(phases)), p2r: r0(sure(pushes)), steady: steady || "none", steadyof: (phases.length + pushes.length).toLocaleString("en-US"),
    own0: r0(G.count_2003), dmax: f(Math.max(...dry.map((d) => many(d.forests))), 1), dwaves: f(Math.max(...waves.map(many)), 1), dwlo: f(Math.min(...waves.map(many)), 1), dhitshare: f(many(waves.flat()), 1), drier: r0(WET["deficit from 2003"].drier),
    dexp: f(Math.max(...dry.map((d) => d.explained)), 1), dexplo: f(Math.min(...dry.map((d) => d.explained)), 1), dall: r0(Math.max(...Object.keys(ST).filter((k) => k.endsWith(", 100")).map((k) => median(at(ST[k].forests))))),
    steadylow: f(per(phases, (r) => r.tau_low >= G.tau_low), 1), hitw: r0(many(WAVE["losing, 0.2"].forests)),
    satlo: r0(Math.min(...sats.map((a) => median(at(a.forests))))), sathi: r0(Math.max(...sats.map((a) => median(at(a.forests))))), hit1: r0(many(WAVE["losing, 0.1"].forests)), hit2: r0(many(WAVE["losing, 0.2"].forests)), hit3: r0(many(WAVE["losing, 0.3"].forests)),
    mlow: f(Math.min(...curve), 2), mfirst: f(curve[0], 2), mlast: f(curve.at(-1), 2), fell: r0(100 - SPAN["1996-2002"].rise), fellchance: r0(SPAN["1996-2002"].as_few), lowwhen: "October 2002" };
  const used = await page.$$eval("[data-v]", (e) => [...new Set(e.map((x) => x.dataset.v))]);
  for (const k of used) { if (!(k in want)) { failed++; console.log("FAIL", n("no check for"), k); } else eq(n(k), await v(k), want[k]); }
  eq(n("lowest window"), curve.indexOf(Math.min(...curve)), (2002 - 1991) * 12 + 10 - 60);
  eq(n("no dash left"), used.length && (await page.$$eval("[data-v]", (e) => e.filter((x) => x.textContent === "–").length)), 0);
  const held = { P235: [phases, pushes].every((a) => many(a) < 5) && [phases, pushes].every((a) => manyLow(a) >= 5), P236: [phases, pushes].every((a) => sure(a) >= 5), P237: dry.every((d) => many(d.forests) <= 20) };
  for (const k in held) eq(n("verdict " + k), await text("#v-" + k), held[k] ? "held" : "failed");

  // the measured forest, read again in the browser
  const st = await page.evaluate(() => ({ read: FOREST119.st.read, curve: Array.from(FOREST119.st.curve.measured), tau: FOREST119.st.tau.measured.length }));
  G.count.forEach((c, i) => near(n("browser counts the measured forest, " + (1996 + i)), st.read[i], c, 0.25));
  near(n("browser's curve"), Math.max(...st.curve.map((c, i) => Math.abs(c - curve[i]))), 0, 0.003); eq(n("places on the map"), st.tau, 6399 * 14);
  eq(n("own line"), await text("#own-says"), `Measured: ${f(G.count[AT], 1)} of 100 places rise`);

  // every first year on the slider
  for (const y of [0, 3, 10, 13, AT]) {
    await page.$eval("#year", (e, y) => { e.value = y; e.dispatchEvent(new Event("input")); }, y);
    const c = per(phases, (r) => r.count[y] >= Math.round(10 * G.count[y]) / 10), s = await text("#strip-says");
    eq(n("own count from " + (1996 + y)), (await text("#own-says")).includes(`${f(G.count[y], 1)} of 100`), true);
    eq(n("chance from " + (1996 + y)), s.includes(`read from ${1996 + y}, ${c === 0 ? "none" : f(c, 1) + " in 100"} show`), true);
  }
  // forests grown in the page fall where the committed ones do
  if (!dark) for (const [kind, rows] of [["nothing", phases], ["drying", WAVE[best].forests], ["losing", WAVE["losing, 0.2"].forests]]) {
    let g = await grown(); if (kind !== "nothing") { await page.click(`#kind button[data-k=${kind}]`); await rest(++g); }
    const more = width === 1100 ? 4 : 1; for (let k = 0; k < more; k++) { await page.click("#ten"); g += 10; await rest(g); }
    const mine = await page.evaluate((k) => FOREST119.st.grown[k].map((c) => c[7]), kind), a = at(rows), m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length), mean = mine.reduce((x, y) => x + y, 0) / mine.length;
    near(n(`${mine.length} grown, ${kind}: mean`), mean, m, 3.3 * sd / Math.sqrt(mine.length)); if (mine.length > 30) near(n(`${kind}: spread`), Math.sqrt(mine.reduce((x, y) => x + (y - mean) ** 2, 0) / mine.length) / sd, 1, 0.4);
    if (width === 1100) console.log(`  grown in the page, ${kind}: ${mine.length}, mean ${mean.toFixed(1)}; committed ${rows.length}, mean ${m.toFixed(1)}`);
    eq(n(kind + " tally"), (await text("#strip-says")).includes(`You have grown ${mine.length};`), true);
    eq(n(kind + " explained"), await page.$$eval("#kind-says p:not([hidden])", (e) => e.map((x) => x.dataset.k).join()), kind);
  }
  // one place alone
  await page.locator("#map-own").scrollIntoViewIfNeeded(); const box = await page.locator("#map-own").boundingBox(); await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.6);
  await page.waitForSelector("#all"); eq(n("one place"), /One place .* south, .* west/.test(await text("#curve-says")), true); await page.click("#all"); eq(n("back"), (await text("#curve-says")).startsWith("The whole forest"), true);
  // the choice of years, the drying, its strength
  for (const k of ["2003-2016", "1996-2016", "1996-2002", "2008-2013"]) { await page.click(`#spans button[data-k="${k}"]`); eq(n("span " + k), (await text("#span-says")).includes(`rises in ${f(SPAN[k].rise, 1)} of 100 places`), true); }
  for (let y = 1996; y <= 2009; y++) near(n("spans agree with the counts " + y), SPAN[`${y}-2016`].rise, G.count[y - 1996], 0.011);
  eq(n("squares"), await page.$$eval("#triangle rect[data-k]", (e) => e.length), Object.keys(SPAN).length); eq(n("ten accounts"), await page.$$eval("#dry circle", (e) => e.length), 10);
  for (const d of ["rain", "deficit"]) { await page.click(`#driver button[data-k=${d}]`); const top = Math.max(...Object.keys(ST).filter((k) => k.startsWith(d)).map((k) => median(at(ST[k].forests)))); eq(n("strength " + d), (await text("#strong-says")).includes(`${f(top, 1)} of 100 at the most`), true);
    eq(n("strength reaches it " + d), (await text("#strong-says")).includes(`turns up in ${f(Math.max(...Object.keys(ST).filter((k) => k.startsWith(d)).map((k) => many(ST[k].forests))), 1)} of 100`), true); }
  eq(n("wider than the screen"), await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); eq(n("errors"), errors.join(), ""); eq(n("asked outside"), outside.join(), "");
  await page.close();
}
const browser = await chromium.launch();
await look(browser, 1100); await look(browser, 390); await look(browser, 1100, true);
await browser.close();
console.log(`${checks} checks, ${failed} failed`); process.exit(failed ? 1 : 0);
