// Check 117: read the figures of the check from the page and compare them with a count made here from the raw readings and the committed files.
// Usage: node verify117.mjs [--shot DIR]   (--shot writes process/3.png at 1100 px, and shot3-390.png into DIR)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const OLD = read("data116/marks.json"), NEW = read("data117/marks117.json"), SET = read("data117/settled.json"), CEN = read("data117/census117.json"), C116 = read("data116/census.json"), FULL = read("data117/fulltexts.json"), MON = read("data117/months.json"), MADE = read("data117/months_made.json"), GROUND = read("data118/ground.json") /* since state 4 without two faulty stretches */, SECOND = read("data117/second.json"), AGAIN = read("data117/again.json"), R = read("results117.json");
const PAGE = process.env.PAGE ? path.resolve(process.env.PAGE) : path.join(here, "index.html");    // PAGE=…/presentations/cycle-024/index.html reads the presentation instead
const base = pathToFileURL(PAGE).href, shot = process.argv.indexOf("--shot");
const WORD = "none one two three four five six seven eight nine".split(" "), word = (n) => WORD[n] || String(n), cap = (s) => s[0].toUpperCase() + s.slice(1), r0 = (v) => String(Math.round(v)), th = (v) => Math.round(v).toLocaleString("en-US"), sum = (a) => a.reduce((x, y) => x + y, 0);
let checks = 0, failed = 0;
function eq(name, got, want) { checks++; if (String(got) !== String(want)) { failed++; console.log("FAIL", name, "got", got, "want", want); } }

// the sentences, counted again from the four raw readings and the settlements alone
const { C, D } = NEW, SPAN = ["back", "after", "open"], votes = (k) => [k in OLD.reader_1, OLD.reader_2[k], C[k].on !== "-", D[k].on !== "-"].filter(Boolean).length;
const twins = new Set(C116.rows.filter((r) => r.same_as).map((r) => r.id)), rows = CEN.rows, ids = new Set(rows.map((r) => r.id));
const kept = Object.keys(C).filter((k) => votes(k) >= 3 || (votes(k) === 2 && SET.set[k][0] === "in"));
eq("every counted sentence has its votes, and every other one is a near-identical one", kept.filter((k) => !ids.has(k) && !twins.has(k)).length + "/" + rows.filter((r) => !kept.includes(r.id)).length, "0/0");
const spanOf = (k) => (SPAN.includes(C[k].span_of) && C[k].span_of === D[k].span_of ? C[k].span_of : SET.span[k] ? SET.span[k][1] : ""), long = [...ids].filter(spanOf), times = (t) => long.filter((k) => spanOf(k) === t).length;
const whom = [...ids].filter((k) => C[k].whom_is === "time" && D[k].whom_is === "time"), hit = [...ids].filter((k) => !whom.includes(k) && (C[k].whom_is === "hit" || D[k].whom_is === "hit"));
const kappa = (a, b) => { const n = a.length, same = a.filter((v, i) => v === b[i]).length / n, by = [...new Set([...a, ...b])], chance = sum(by.map((v) => a.filter((x) => x === v).length * b.filter((x) => x === v).length)) / n ** 2; return ((same - chance) / (1 - chance)).toFixed(2); };
const all = Object.keys(C), both = all.filter((k) => C[k].on !== "-" && D[k].on !== "-"), pair = (f, over = both) => kappa(over.map((k) => !!f(C[k])), over.map((k) => !!f(D[k])));
eq("read again", all.length + "+" + NEW.summary_lost_not_read.length, "558+" + (Object.keys(OLD.reader_2).length - 558));
eq("nobody had taken a lost one", NEW.summary_lost_not_read.some((k) => k in OLD.reader_1 || OLD.reader_2[k]), false);
eq("quoted words of a span stand in the sentence or are said to stand elsewhere", rows.filter((r) => r.times && !r.span).length, 0);
const since = rows.filter((r) => r.year >= 2025), none = rows.filter((r) => !r.times && !r.whom && !r.no && !r.runs_on && !r.not_back).length;
const months = (k, how = "means") => MON[k][how].map((q) => sum(q.sound)), chance = (k, how = "means") => sum(MADE[k].calm[how].readings.slice(sum(months(k, how)))) / MADE.made * 100;
const blind = (k, how = "means") => MON[k][how].map((q) => q.value.filter((v) => v === null).length);
// open winters, run through again from the two readings of the ground
const winters = Object.fromEntries(Object.keys(GROUND.as_fixed).map((line) => {
  const a = GROUND.as_fixed[line].winters, b = GROUND.uppermost[line].winters, o = { single: [0, 0], more: [0, 0], cells: {}, long: [], closed: [] };
  for (const h of Object.keys(a)) if (h in b) {
    let run = 0; const end = (closed) => { if (run) { const q = run === 1 ? o.single : o.more; q[0]++; q[1] += closed; if (run > 1) { o.long.push(h); if (closed) o.closed.push(h); } } run = 0; }, cells = {};
    for (const y of Object.keys(a[h].states).sort()) { const p = a[h].states[y], q = b[h].states[y]; if (p === null || q === null || q === undefined) continue; cells[y] = p && q ? "cell1" : p || q ? "half" : "cell0"; if (p && q) run++; else if (!p && !q) end(1); }
    end(0); if (Object.values(cells).includes("cell1")) o.cells[h] = cells;
  }
  return [line, o];
}));

async function look(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } }), errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(base); await page.waitForSelector("#ptable tr[data-pred=P231]");
  if (shot > 0) { const out = width === 1100 ? path.join(here, "process/3.png") : path.join(process.argv[shot + 1], `shot3-${width}.png`); mkdirSync(path.dirname(out), { recursive: true }); const end = await page.$eval("#check ~ h2 ~ h2", (e) => e.getBoundingClientRect().top + scrollY).catch(() => 16000); await page.screenshot({ path: out, fullPage: true, clip: { x: 0, y: 0, width, height: Math.min(16000, Math.round(end) - 20) } });   // a taller picture wraps round
   }
  const n = (s) => width + " " + s, t = async (id) => (await page.textContent("#" + id)).trim(), body = (await page.textContent("main")).replace(/\s+/g, " ");
  eq(n("no figure left blank"), /[^\d]–[^\d]/.test(body.replace(/ – /g, "")), false);
  const go = 100 - MADE["arctic 2025"]["letting go"].means.whole_record_any, F = FULL.texts, status = (s) => F.filter((r) => r.status === s).length, at = CEN.agreement.Atelier, span2 = (q) => [q.C.kappa, q.D.kappa].sort().map((v) => v.toFixed(2)).join(" to ");
  const p = { "k-n": ids.size, "k-n2": ids.size, "k-n3": ids.size, "k-years": long.length, "k-y": long.length, "k-y2": long.length, "k-whom": word(whom.length), "k-w": whom.length, "k-hit": hit.length, "k-hitlong": cap(word(hit.filter((k) => long.includes(k)).length)), "k-ytexts": new Set(long.map((k) => k.split(".")[0])).size, "k-after": cap(word(times("after"))), "k-ret": word(times("back")), "k-opn": word(times("open")),
    "k-in": rows.filter((r) => !r.was_counted).length, "k-green": rows.filter((r) => r.el === "G").length, "k-recent": since.filter((r) => long.includes(r.id)).length, "k-recentn": since.length, "k-no": rows.filter((r) => r.no).length, "k-on": rows.filter((r) => r.runs_on).length, "k-back": rows.filter((r) => r.not_back).length, "k-word": none,
    "k-tie": all.filter((k) => votes(k) === 2).length, "k-ktake": kappa(all.map((k) => C[k].on !== "-"), all.map((k) => D[k].on !== "-")), "k-kyears": pair((x) => SPAN.includes(x.span_of)), "k-kwhom": pair((x) => x.whom_is === "time"), "k-khit": pair((x) => x.whom_is === "hit"), "k-kon": pair((x) => x.runs_on), "k-kback": pair((x) => x.not_back), "k-aton": span2(at["goes on"]), "k-atback": span2(at["does not come back"]),
    "k-only": status("summary is all there is"), "k-open": status("opened"), "k-open2": status("opened"), "k-shut": F.length - status("opened") - status("summary is all there is"), "k-deaf": r0(go), "k-deaf2": r0(100 - MADE["antarctic 2015"]["letting go"].means.whole_record_any), "k-airw": SECOND.sheets.west["world's air in the best ten years, colder than in 2016 to 2025 by"].toFixed(1), "k-airg": SECOND.sheets.greenland["world's air in the best ten years, colder than in 2016 to 2025 by"].toFixed(1),
    "mo-s": sum(months("antarctic 2015")), "mo-blind": sum(blind("antarctic 2015")), "mo-blind2": word(sum(blind("arctic 2025"))), "mo-sm": word(months("antarctic 2015").filter(Boolean).length), "mo-sc": Math.ceil(chance("antarctic 2015")), "mo-a": word(sum(months("arctic 2025"))), "mo-ac": r0(chance("arctic 2025")), "mo-deaf": r0(100 - MADE["arctic 2025"]["letting go"].means.any_in_one_month[8]), "w-fixed": word(GROUND.as_fixed["+0.00"].spells.filter((s) => s.open.length > 1).length), "w-upper": word(GROUND.uppermost["+0.00"].spells.filter((s) => s.open.length > 1).length), "w-upper1": word(GROUND.uppermost["+0.00"].spells.filter((s) => s.open.length > 1 && s.closed_again).length),
    "mo-la": sum(months("arctic 2025", "lines")), "mo-ls": sum(months("antarctic 2015", "lines")), "mo-lac": r0(chance("arctic 2025", "lines")), "mo-lsc": Math.ceil(chance("antarctic 2015", "lines")) };
  for (const k in p) eq(n(k), await t(k), p[k]);

  // claims in words
  eq(n("corrected: six, not ten"), whom.length === 6 && C116.rows.filter((r) => r.by[0] && r.by[1] && !r.same_as && (r.whom[0] || r.whom[1])).length === 10 && C116.rows.filter((r) => r.by[0] && r.by[1] && !r.same_as && (r.whom[0] || r.whom[1]) && hit.includes(r.id)).length === 6, true);
  eq(n("two on Greenland give years"), rows.filter((r) => r.el === "G" && long.includes(r.id)).length, 2); eq(n("none left the set"), rows.filter((r) => r.was_counted).length, 259);
  eq(n("those with a time are everybody"), whom.every((k) => /^(on |over )?human( societies| time ?scales)?$/.test(C[k].whom)), true);
  eq(n("one full text says for how long, one by whose time"), F.filter((r) => (r.marks || []).some((m) => SPAN.includes(m.span_of))).length + "/" + F.filter((r) => (r.marks || []).some((m) => m.whom_is === "time")).length, "1/1");
  eq(n("three yearly reports stayed closed"), F.filter((r) => /State of the Cryosphere Report/.test(r.title) && r.status.startsWith("refused")).length, 3);
  eq(n("September silent, June to August not, two months of autumn"), months("arctic 2025").map((v) => (v ? 1 : 0)).join(""), "000001110110"); eq(n("winter months too in the Antarctic"), months("antarctic 2015")[7] > 0 && months("antarctic 2015")[8] > 0, true);
  const runs = Object.entries(AGAIN["antarctic 2015"].means), snd = (q) => Object.values(q).filter((v) => v.sounds).length;
  eq(n("three tests with every draw, two with the second program"), runs.map(([k, q]) => (k === "second code" ? "s" : "") + snd(q)).sort().join(), [...Array(runs.length - 1).fill("3"), "s2"].join()); { const v = runs.find(([k]) => k === "second code")[1]["DD23 var"].errors_above_both; eq(n("missed by half, not by two hundredths: corrected in state 4"), v > .95 && v < 1 && body.includes("It misses by half."), true); }
  eq(n("Tsaté in 2025, the Schilthorn before"), JSON.stringify(SECOND["yearly means near 10 m"]["rose to 0 or above"].TSA_0117) + JSON.stringify(SECOND["yearly means near 10 m"]["rose to 0 or above"].SCH_5198), "[2025][2023]");
  eq(n("57 and 84 years, both programs"), SECOND.sheets.west["years to wait"]["100"] + "/" + SECOND.sheets.greenland["years to wait"]["100"] + "/" + body.includes("The years to wait come out as 57 and 84 again"), "57/84/true");

  // the sentences on the page
  const COUNT = { years: long.length, whom: whom.length, on: p["k-on"], back: p["k-back"], no: p["k-no"], hit: hit.length, takes: rows.filter((r) => r.takes).length, word: none, all: ids.size };
  for (const k in COUNT) { await page.click(`#c-show [data-k=${k}]`); eq(n("shown " + k), (await t("c-count")) + "|" + await page.$$eval("#census rect:not(.dim)", (e) => e.length), `1 of ${COUNT[k]}|${COUNT[k]}`); }
  await page.click("#c-show [data-k=years]"); const seen = new Set();
  for (let i = 0; i < long.length; i++) { seen.add(await t("c-s")); eq(n("a span is named " + i), (await t("c-mark")).startsWith("For how long: “"), true); await page.click("#c-next"); }
  eq(n("walked through all that give years"), rows.filter((r) => long.includes(r.id)).every((r) => seen.has(r.s)), true);
  await page.click("#census rect[data-i='40']"); eq(n("a square opens its sentence"), await t("c-s"), rows[40].s);
  for (const i of [0, 7, 8, 12, 21]) { await page.$eval("#back-h", (e, x) => { e.value = x; e.dispatchEvent(new Event("input")); }, i); const y = +(await t("back-v")).replace(/[^\d]/g, ""), m = await page.$eval("#spans-says", (e) => [+e.dataset.beyond, +e.dataset.n]); eq(n("texts beyond " + y), (await t("spans-says")).startsWith(`${m[0] || "None"} of the ${p["k-ytexts"]} texts that give a number`) && m[1] === p["k-ytexts"], true); }
  eq(n("bars by what they time"), (await page.$$eval("#spans rect[data-times]", (e) => ["after", "back", "open"].map((k) => e.filter((x) => x.dataset.times === k).length).join())), ["after", "back", "open"].map((k) => new Set(long.filter((x) => spanOf(x) === k).map((x) => x.split(".")[0])).size).join());

  // month by month, both ways of levelling, and the winters at every line
  for (const how of ["lines", "means"]) {
    await page.click(`#sea-level [data-k=${how}]`);
    for (const [k, m] of [["arctic", "arctic 2025"], ["antarctic", "antarctic 2015"]]) eq(n(`months ${k} ${how}`), await page.$$eval(`#sea-months rect.cell1[data-k=${k}]`, (e) => Array.from({ length: 12 }, (_, i) => e.filter((x) => +x.dataset.m === i).length).join()), months(m, how).join());
    eq(n("no alarm line " + how), await page.$$eval("#sea-months rect.cellx", (e) => e.length), sum(blind("arctic 2025", how)) + sum(blind("antarctic 2015", how)));
    eq(n("the line above the months " + how), ((await t("mo-says")).match(/\d+(?= of 84| in the Antarctic)/g) || []).join(), sum(months("arctic 2025", how)) + "," + sum(months("antarctic 2015", how)));
    eq(n("September silent " + how), months("arctic 2025", how)[8], 0);
  }
  for (const line of Object.keys(winters)) {
    await page.click(`#w-line [data-k="${line}"]`); const o = winters[line], g = await page.$eval("#w-says", (e) => e.dataset.single + "|" + e.dataset.more);
    eq(n("winters at " + line), g, `${o.single[1]}/${o.single[0]}|${o.more[1]}/${o.more[0]}`);
    eq(n("cells at " + line), await page.$$eval("#winters rect:not(.doubt)", (e) => e.filter((x) => x.getAttribute("class") !== "cellx").map((x) => x.dataset.hole + x.dataset.y + x.getAttribute("class")).sort().join()), Object.entries(o.cells).flatMap(([h, c]) => Object.entries(c).filter(([y]) => y >= 1996).map(([y, v]) => h + y + v)).sort().join());
  }
  eq(n("five longer spells at 0, none closed; the same five holes"), winters["+0.00"].more.join() + winters["+0.00"].long.sort().join(), "5,0MUR_0299,SCH_5198,SCH_5200,SCH_5318,TSA_0117");
  const c5 = winters["-0.05"].cells; eq(n("Lapires and Gentianes close again at -0.05"), c5.GEN_0102[2019] + c5.GEN_0102[2020] + c5.GEN_0102[2021] + c5.GEN_0102[2022] + "/" + c5.LAP_0198[2018] + c5.LAP_0198[2019] + c5.LAP_0198[2020] + "/" + winters["-0.05"].more[1], "cell1cell1cell1cell0/cell1cell1cell0/2");

  const five = winters["+0.00"].long, at2 = winters["-0.02"]; eq(n("the five end at no line"), Object.values(winters).some((w) => w.closed.some((h) => five.includes(h))), false);
  eq(n("Lapires and Gentianes close at -0.02"), at2.closed.sort().join() + [2014, 2015, 2016, 2017].map((y) => at2.cells.LAP_0198[y]).join() + [2020, 2021, 2022].map((y) => at2.cells.GEN_0102[y]).join(), "GEN_0102,LAP_0198cell1,cell1,cell1,cell0cell1,cell1,cell0");
  eq(n("the one closing by the second rule alone"), GROUND.uppermost["+0.00"].spells.filter((s) => s.open.length > 1 && s.closed_again).map((s) => s.hole).join(), "MUR_0199");
  const gone = [...NEW.sentence_only, ...NEW.summary_lost_not_read].filter((k) => ids.has(k)).length; eq(n("sentences not found again"), body.includes(`${word(gone)} could not be looked up again`), true);

  // the table of the check, and the predictions
  eq(n("rows of the check"), await page.$$eval("#ktable tbody tr", (e) => e.map((x) => x.dataset.verdict).join()), R.table.map((r) => r[2]).join());
  const open = times("open") * 2 >= long.length, V = { P229: long.length / ids.size < .1 && open ? "held" : "failed", P230: 1 * 2 < status("opened") ? "held" : "failed", P231: months("arctic 2025")[8] === 0 && [11, 0, 1].some((m) => months("antarctic 2015")[m]) ? "held" : "failed" };
  for (const id in V) eq(n(id), await page.getAttribute(`tr[data-pred=${id}]`, "data-held"), V[id]);
  eq(n("nine predictions of states 1 to 3, three of state 4"), await page.$$eval("#ptable tr", (e) => e.length), 12); eq(n("the link to the check"), await page.$eval('#answer a[href="#check"]', (e) => !!document.querySelector(e.getAttribute("href"))), true);
  eq(n("errors"), errors.join(), ""); eq(n("outside requests"), outside.length, 0); eq(n("no sideways scroll"), await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.close();
}

const browser = await chromium.launch();
await Promise.all([1100, 390].map((w) => look(browser, w)));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
