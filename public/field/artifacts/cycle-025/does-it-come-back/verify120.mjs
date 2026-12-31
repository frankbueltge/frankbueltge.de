// Study 120: read what the page shows a visitor at two widths, in light and dark, and compare it with the committed answers in data120/. The browser reads the records again by itself: its counts and
// agreements must come out as the committed ones. Then the game is played through. Usage: node verify120.mjs [--shot DIR]   (--shot writes process/2.png at 1100 px, and shot-390.png and shot-dark.png into DIR)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(readFileSync(path.join(here, "data120", f + ".json"), "utf8"));
const C = read("counts"), T = read("together"), B = read("back"), SP = read("spells"), S = read("start"), PW = read("power"), Q = read("quality"), LV = read("levels"), ST = read("strict"), AL = read("alike"), LATE = read("late"), BO = read("back-other"), RA = read("rain"), BF = read("before"), AG = read("again"), LAST = read("last"), old = (f) => JSON.parse(readFileSync(path.join(here, "data119", f), "utf8")), CALM = old("made-nothing.json").phases.forests, GATE = old("gate.json");
const shot = process.argv.indexOf("--shot"), f = (v, k) => (v + Math.sign(v) * 1e-9).toFixed(k).replace("-", "−"), r0 = (v) => String(Math.round(v)), one = (k) => Object.values(C[k].spans)[0], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
let checks = 0, failed = 0;
const eq = (name, got, want) => { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } };
const near = (name, got, want, tol) => { checks++; if (!(Math.abs(got - want) <= tol)) { failed++; console.log("FAIL", name, "got", got, "want", want, "±", tol); } };
const back = B.how, ten = back["back in 10"], sun = (k) => Q[k].years[2024].sun - mean([...Array(17)].map((_, i) => Q[k].years[2003 + i].sun)), wetSpell = SP["water, joined"]["then, now"], greenSpell = SP["green, both satellites"]["then, now"], W7 = C.W.spans["2007-12 to 2016-12"];
const mid = (k) => f(T[k].middle, 2), WANT = {
  late: r0(ten["years after it was back, half"]), missed: r0(100 - ten["called back within 40 years, of 100"]), H: B["H, months"], sw1: r0(wetSpell[0]), sw2: r0(wetSpell[1]), sg1: r0(greenSpell[0]), sg2: r0(greenSpell[1]), swc: r0(SP["water, joined"]["calm forests that change as much, of 100"]),
  rTA: mid("green: Terra with Aqua"), rWT: mid("water, joined, with green, both satellites"), rWX: mid("water, joined, with one instrument, 2002 to 2011"), rWXa: mid("water, joined, with one instrument in the afternoon, 2002 to 2011"), alike: f(AL["usual green, over the places"], 2),
  rstrict: f(Math.max(...Object.values(ST).map((q) => q["Terra with Aqua, middle place"])), 2), pw0: r0(PW["TA, 2007-12 to 2023-12"].noise["0"]["found, of 100"]), pw75: r0(PW["TA, 2007-12 to 2023-12"].noise["0.75"]["found, of 100"]), wsh: r0(W7.rise), wshc: r0(W7["calm: as many"]),
  x1: r0(one("X1").rise), x2: r0(one("X2").rise), x1a: r0(one("X1 afternoon").rise), x1c: r0(one("X1")["calm: as many"]), x2c: r0(one("X2")["calm: as many"]), x1ac: r0(one("X1 afternoon")["calm: as many"]), x2ac: r0(one("X2 afternoon")["calm: as many"]), x2n: C.X2.places.toLocaleString("en-US"),
  tac: r0(one("TA")["calm: as few"]), aqc: r0(one("A")["calm: as few"]), sun24: r0((sun("terra") + sun("aqua")) / 2), rise: f(S.rise, 2), below: r0(S["of 100 parts of the rise, below the calm middle at the start"]), lowany: f(S["calm forests that somewhere stand as low, of 100"], 1), highany: f(S["calm forests that somewhere stand as high, of 100"], 1),
  turn2: r0(back.never["stands lower than at the end of 2016, of 100, after 2, 5, 7, 10 years"][0]), turn7: r0(back.never["stands lower than at the end of 2016, of 100, after 2, 5, 7, 10 years"][2]), H1: BO["0.1"]["H, months"], told1: r0(BO["0.1"]["back in 10, called back within 40 years, of 100"]), H3: BO["0.3"]["H, months"], told2: r0(ten["called back within 40 years, of 100"]), told3: r0(BO["0.3"]["back in 10, called back within 40 years, of 100"]), late3: r0(BO["0.3"]["years after it was back, half"]), rainmost: f(Math.max(...Object.values(RA).flatMap((q) => Object.values(q).flatMap((w) => Object.values(w.all).map(Math.abs)))), 2), wnew: f(one("W")["calm: as many"], 1), lv1: r0(LV["stl, slow"].rise), lv2: r0(LV.line.rise) };
const BU = BF["to the usual level"], PX = (k) => PW[k + ", at the published pace"].noise["0"]["found, of 100"], yes = PW["TA, 2007-12 to 2023-12"].noise, to = (a) => `${Math.min(...a)} to ${Math.max(...a)}`;
Object.assign(WANT, { lastn: r0(LAST.terra["2026-11"]), lastd: LAST.terra["2026-12"] === 0 ? "none" : r0(LAST.terra["2026-12"]), lasta: r0(LAST.aqua["2026-12"]), nightrain: f(RA["2003 to 2011"].X1.all["rain, 0"], 2), joinrain: f(RA["2003 to 2011"].W.all["rain, 0"], 2), from05: r0(100 * CALM.filter((r) => r.count[9] >= Math.round(10 * GATE.count[9]) / 10).length / CALM.length), wholeTA: f(T["green: Terra with Aqua"]["the whole forest's mean swings"], 2),
  hx1: f(C.X1.memory, 1), hx2: f(C.X2.memory, 1), hw: f(C.W.memory, 1), ht: f(C.T.memory, 2), ag1: to([...AG["0.1"], BO["0.1"]["H, months"]]), ag2: to([...AG["0.2"], B["H, months"]]), Hn1: BO["0.1"]["H for those that never return"], drya: f(RA["2003 to 2011"]["X1 afternoon"].middle, 2), dryw: f(RA["2003 to 2011"].W.middle, 2), calmtold: r0(BF["calm forests called back to the measured level within 40 years, of 100, after 3, 59, 165 months"][1]),
  real: f(BF["measured, mean of the windows that end before 2003"], 2), usual: f(BF["calm forests, their usual level"], 2), aslow: f(BF["calm forests as low before 2003, of 100"], 1), Hu: BU["0.1"]["H, months"], Huy: "seven", Hu2: BU["0.2"]["H, months"], toldu1: r0(BU["0.1"]["back in 10, told within 40 years, of 100"]), toldu2: r0(BU["0.2"]["back in 10, told within 40 years, of 100"]), lateu1: r0(BU["0.1"]["years after it was back, half"]), lateu2: r0(BU["0.2"]["years after it was back, half"]),
  px1: r0(PX("X1, 2007-06 to 2011-09")), px2: r0(PX("X2, 2017-07 to 2022-12")), few75: f(yes["0.75"]["no more than measured, of 100"], 1), few90: r0(yes["0.9"]["no more than measured, of 100"]) });
eq("both go with the shortage", [RA["2003 to 2011"]["X1 afternoon"].account, RA["2003 to 2011"].W.account].every((x) => x.startsWith("deficit")), true); eq("the usual level is about the average", Math.abs(BF["calm forests, their usual level"] - C.W.memory) < 0.02, true); eq("seven years", r0(BU["0.1"]["H, months"] / 12), "7"); near("half of the rise above the usual level", (BF["measured, end of 2016"] - BF["calm forests, their usual level"]) / 0.2, 0.5, 0.05);
near("before 2003, from the curve itself", mean(GATE.curve.slice(0, 85)), BF["measured, mean of the windows that end before 2003"], 0.0006);
const HELD = { P238: one("X1")["calm: as many"] >= 5 && one("X2")["calm: as many"] >= 5, P239: T["water, joined, with green, both satellites"].middle < 0.1 && T["green: Terra with Aqua"].middle > 0.5, P240: ten["years after it was back, half"] > 5 };
// what the sentences claim beyond their figures
eq("the only reading of seven rare by chance", ["X1", "X2", "X1 afternoon", "X2 afternoon", "T", "A", "TA"].filter((k) => one(k)["calm: as many"] < 5).join(), "X1 afternoon");
eq("green shrinks, two of three rare", ["T", "A", "TA"].map((k) => [one(k).rise < 50, one(k)["calm: as few"] < 5].join()).join(" "), "true,false true,true true,true");
eq("no record after the last usable month", ["T", "A", "TA"].every((k) => { const m = LATE[k]["mean memory, five years to the end of"], L = { T: 2021, A: 2023, TA: 2023 }[k], before = Object.keys(m).filter((y) => +y <= L).map((y) => m[y]); return Object.keys(m).filter((y) => +y > L).every((y) => m[y] <= Math.max(...before)); }), true);
eq("sun more than 20 degrees lower in 2026", ["terra", "aqua"].every((k) => Q[k].years[2026].sun - mean([...Array(17)].map((_, i) => Q[k].years[2003 + i].sun)) > 20), true);
eq("gentler levellings: no calm forest has as many", [LV["stl, slow"]["calm: as many"], LV.line["calm: as many"]].join(), "0,0"); eq("green does not rise by them", ["stl, slow", "line"].every((h) => LV["green, " + h].rise < 50), true);
eq("half are not told after the smaller loss", BO["0.1"]["years after it was back, half"], null); eq("about five years", r0(B["H, months"] / 12), "5"); eq("one month tells a forest that never comes back", B["H each"].never, 1); eq("fewer than 5 of 100 half-way forests", back["half way in 10"]["called back within 40 years, of 100"] < 5, true);
eq("last usable months", ["T", "A", "TA"].map((k) => { const q = C[k]; return q["first month"][0] + Math.floor((q["first month"][1] - 1 + q.months - 1) / 12); }).join(), "2021,2023,2023");

async function look(browser, width, dark) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: dark ? "dark" : "light" }), errors = [], outside = [], n = (s) => `${width}${dark ? " dark" : ""} ${s}`;
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); page.on("request", (q) => { if (!/^(file|blob|data):/.test(q.url())) outside.push(q.url()); });
  await page.goto(pathToFileURL(path.join(here, "index.html")).href + "?lots=5"); await page.waitForFunction(() => document.body.dataset.pair === "green-green" && +document.body.dataset.grown >= 1, null, { timeout: 60000 });
  const text = async (s) => (await page.textContent(s)).replace(/\s+/g, " ").trim();
  if (shot > 0) { const out = width === 1100 && !dark ? path.join(here, "process/2.png") : path.join(process.argv[shot + 1], dark ? "shot-dark.png" : `shot-${width}.png`); mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out, fullPage: true }); }
  const shown = await page.$$eval("[data-w]", (e) => e.map((x) => [x.dataset.w, x.textContent]));
  for (const [k, v] of shown) { if (!(k in WANT)) { failed++; console.log("FAIL", n("no check for"), k); } else eq(n(k), v, WANT[k]); } for (const k in WANT) eq(n("stands on the page: " + k), shown.some((s) => s[0] === k), true);
  for (const k in HELD) eq(n("verdict " + k), await text("#v-" + k), HELD[k] ? "held" : "failed");
  // the browser reads each pair of records again
  for (const [k, a, b, span, key] of [["green-green", "T", "A", "2007-12 to 2021-12", "green: Terra with Aqua"], ["water-green", "W", "TA", "2007-12 to 2016-12", "water, joined, with green, both satellites"], ["water-water", "W", "X1", "2007-06 to 2011-09", "water, joined, with one instrument, 2002 to 2011"]]) {
    await page.click(`#pair button[data-k=${k}]`); await page.waitForFunction((k) => document.body.dataset.pair === k, k, { timeout: 60000 });
    const g = await page.evaluate((k) => { const q = JUDGE120.st.read[k]; return { a: q.a, b: q.b, middle: q.middle, n: q.rs.length }; }, k);
    near(n(k + ": first count"), g.a, C[a].spans[span].rise, 0.4); near(n(k + ": second count"), g.b, C[b].spans[span].rise, 0.4); near(n(k + ": agreement"), g.middle, T[key].middle, 0.004); eq(n(k + ": places"), g.n, T[key].places);
    const s = await text("#agree-says"); near(n(k + ": middle in words"), Number(/middle place: ([−\d.]+)\./.exec(s)[1].replace("−", "-")), T[key].middle, 0.0101);
    for (const [id, r] of [["#a-says", a], ["#b-says", b]]) { const c = C[r].spans[span], w = await text(id); near(n(k + id + " count"), +/in (\d+) of 100/.exec(w)[1], c.rise, 0.9); eq(n(k + id + " chance"), w.includes(/^[WX]/.test(r) ? `As many or more in ${r0(c["calm: as many"])} of 100` : `As few or fewer in ${r0(c["calm: as few"])} of 100`), true); }
    const was = await text("#agree-says"); await page.click("#other"); eq(n(k + ": another place"), (await text("#agree-says")) !== was, true); eq(n(k + ": two lines"), await page.$$eval("#place path", (e) => e.length), 2);
    const box = await page.locator("#map-b").boundingBox(); await page.locator("#map-b").click({ position: { x: box.width * 0.4, y: box.height * 0.5 } }); eq(n(k + ": a tap finds a place"), /lies at [\d.]+° (south|north), [\d.]+° west/.test(await text("#agree-says")), true);
  }
  // all records on one axis
  const rec = await text("#records"); if (width === 1100) for (const k of ["W", "X1", "X2", "X1 afternoon", "X2 afternoon", "T", "A", "TA"]) eq(n("axis " + k), rec.includes(`${r0(one(k).rise)} of 100 rise, ${/^[WX]/.test(k) ? `as many in ${r0(one(k)["calm: as many"])}` : `as few in ${r0(one(k)["calm: as few"])}`} of 100 calm forests`), true);
  eq(n("curves on the axis"), await page.$$eval("#records path.own", (e) => e.length), 8); eq(n("rings"), await page.$$eval("#records circle", (e) => e.length), 5 + 3 + 3);
  // the game: ten forests, each called in another year
  const YEARS = { "half way in 10": 10, "back in 5": 5, "back in 10": 10, "back in 20": 20 }, seen = new Set(); let wrong = 0, late = [], rw = 0, rl = [], rn = 0;
  for (let i = 0; i < 10; i++) {
    for (let k = 0; k < (i % 5) * 2 + 1 && (await page.evaluate(() => JUDGE120.now().year)) < 2056; k++) await page.click(i % 5 === 4 && i > 5 ? "#step5" : k % 2 ? "#step1" : "#step5");
    const q = await page.evaluate(() => JUDGE120.now()), end = q.year >= 2056; if (!end) await page.click("#say"); seen.add(q.fate);
    const s = await text("#judge-says"), truth = q.fate.startsWith("back") ? 2016 + YEARS[q.fate] : 0, call = B.examples[q.fate].called[q.which];
    eq(n("truth " + i), s.startsWith(truth ? `This forest was back at the end of ${truth}.` : q.fate === "never" ? "This forest never came back." : "This forest came back half way until 2026"), true);
    if (!end) { eq(n("judged " + i), s.includes(!truth ? "You called it back, and it was not." : q.year < truth ? `You said it ${truth - q.year} year` : q.year === truth ? "in the very year" : `You said it ${q.year - truth} year`), true); if (!truth || q.year < truth) wrong++; else late.push(q.year - truth); }
    eq(n("the rule " + i), s.includes(call < 0 ? "The rule does not say so within forty years." : `The rule says so in ${2016 + Math.ceil(call / 12)}.`), true);
    const said = call < 0 ? 0 : 2016 + Math.ceil(call / 12); if (said && (!truth || said < truth)) rw++; else if (said) rl.push(said - truth); else if (truth) rn++;
    const t = await text("#tally"); eq(n("tally " + i), t.startsWith(`Forests judged: ${i + 1}. You: called back although it was not, or too early: ${wrong}; after it was back: ${late.length}`) && t.includes(`The rule: wrongly or too early: ${rw}; after: ${rl.length}${rl.length ? `, on average ${f(mean(rl), 1)} years late` : ""}; back, but never told: ${rn}.`), true);
    await page.click("#again");
  }
  eq(n("every fate is dealt"), seen.size, 5);
  const by = await text("#called-says"); eq(n("the rule's half"), by.includes(`has called half by ${2016 + ten["by year"].findIndex((v) => v >= 50)}, ${r0(ten["called back within 40 years, of 100"])} by 2056`), true); eq(n("the rule's lines"), await page.$$eval("#called path", (e) => e.length), 5);
  await page.$$eval("details", (e) => e.forEach((d) => { d.open = true; }));
  eq(n("wider than the screen"), await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); eq(n("errors"), errors.join(), ""); eq(n("asked outside"), outside.join(), "");
  await page.close();
}
const browser = await chromium.launch();
await look(browser, 1100); await look(browser, 390); await look(browser, 1100, true);
await browser.close();
console.log(`${checks} checks, ${failed} failed`); process.exit(failed ? 1 : 0);
