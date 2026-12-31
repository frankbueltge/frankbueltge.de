// Study 115, the page: four figures and three tables from data115.js; the test itself stands in speed115.js. Since state 4 the blue ice may answer late (data118.js, PREDICTIONS118.md).
(function () {
  "use strict";
  const D = window.DATA115, T = window.SPEED115, $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const NAME = { west: "West Antarctica", greenland: "Greenland" }, MM = 361.8;
  const r0 = (v) => String(Math.round(v)), minus = (s) => s.replace("-", "−"), f = (v, k) => minus(v.toFixed(k));
  const el = (parent, tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; parent.appendChild(e); return e; };
  const put = (id, v) => { $(id).textContent = v; };
  const path = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  const narrow = () => window.innerWidth < 760;
  function buttons(box, items, chosen, pick) {
    const made = items.map(([k, label]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = label; b.addEventListener("click", () => { show(k); pick(k); }); box.appendChild(b); return b; });
    const show = (k) => made.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
    show(chosen);
    return { show, made };
  }
  window.DRAW = { $, el, put, path, buttons, narrow, f, r0, minus };   // used again by page116.js

  // ---------- the plain answer and the numbers in the text ----------
  const M = D.made_records, S = D.signs, A = D.afterwards, caseOf = (sheet, stop, doubling) => D.stop[sheet].cases.find((c) => c.stop === stop && c.doubling === doubling);
  put("a-runw", S["long west"].run_at_end); put("a-rung", S["long greenland"].run_at_end);
  put("a-fw", r0(M["long west"]["following the warming"].speed_up)); put("a-fg", r0(M["long greenland"]["following the warming"].speed_up));
  put("a-nw", caseOf("west", 2026, 100).years); put("a-ng", caseOf("greenland", 2026, 100).years);
  put("s-made", D.made_stop.toLocaleString("en-US")); put("m-made", D.made.toLocaleString("en-US"));
  const half = ["west", "greenland"].flatMap((s) => ["follows", "feeds"].map((k) => A.weighed_if[s][k].speed_up));
  put("r-half", r0(Math.min(...half)) + " to " + r0(Math.max(...half)));
  const G = S["long greenland"]; put("r-gmean", `${f(G.mean, 0)}, from ${f(G.mean_lo, 0)} to +${f(G.mean_hi, 0)}`); put("r-glos", G.losing_years); put("r-gn", G.n);
  put("m-run", r0(M["long west"]["losing steadily"].run_as_long)); put("m-weakw", r0(A.weak_end.west.speed_up)); put("m-weakg", r0(A.weak_end.greenland.speed_up)); put("a-ww", r0(A.weak_end.west.speed_up)); put("a-wg", r0(A.weak_end.greenland.speed_up));
  put("h-dw", f(Math.abs(D.accounts["long west"].difference), 2)); put("h-dg", f(Math.abs(D.accounts["long greenland"].difference), 2));
  put("h-warm", f(D.stop.west.warming_per_decade, 2)); put("h-26", "+" + f(A.alps_2026.rho, 2));
  put("h-false", r0(Math.max(...["west", "greenland"].flatMap((s) => D.stop[s].cases.map((c) => c.false)))));
  put("h-spans", Object.values(S).reduce((a, q) => a + q.span_counts.all, 0).toLocaleString("en-US"));

  // ---------- figure 1: let the warming stop ----------
  const END = 2150, STOPS = [...new Set(D.stop.west.cases.map((c) => c.stop))];
  const st = { sheet: "west", stop: 0, dbl: "100", watch: 30, seed: 7, late: "0" };
  const LATE = window.DATA118, TAUS = ["0", "10", "30", "100", "300"];
  // the temperature that late ice has answered to, year by year from 1880: each year it closes the share 1 - exp(-1/tau) of its distance to the temperature
  function answered(tau, temp) {
    const w = LATE.warming, rest = w.slice(0, 30).reduce((a, v) => a + v, 0) / 30, out = []; let now = rest;
    for (let y = 1880; y <= END; y++) { now += (1 - Math.exp(-1 / tau)) * ((y <= 2025 ? w[y - 1880] : temp(y)) - now); out.push(now); }
    return (y) => out[y - 1880];
  }
  const dblLabel = (k) => k === "fit" ? `${Math.round(D.stop[st.sheet].fitted_doubling)} years, as so far` : k + (k === "400" ? " years" : "");
  const sheets = buttons($("s-sheet"), [["west", NAME.west], ["greenland", NAME.greenland]], st.sheet, (k) => { st.sheet = k; dbl.made[0].textContent = dblLabel("fit"); drawStop(); });
  const dbl = buttons($("s-dbl"), ["fit", "25", "50", "100", "200", "400"].map((k) => [k, dblLabel(k)]), st.dbl, (k) => { st.dbl = k; drawStop(); });
  buttons($("s-late"), TAUS.map((k) => [k, k === "0" ? "at once" : k === "300" ? "in 300 years" : k]), st.late, (k) => { st.late = k; if (k !== "0" && st.watch < 60) st.watch = Math.min(c0().years, END - STOPS[st.stop]); $("s-watch").value = st.watch; drawStop(); });
  const c0 = () => caseOf(st.sheet, STOPS[st.stop], st.dbl === "fit" ? null : +st.dbl);
  function drawStop() {
    const s = st.sheet, acc = D.accounts["long " + s], rec = D.records["long " + s], stop = STOPS[st.stop], q = D.stop[s];
    const c = caseOf(s, stop, st.dbl === "fit" ? null : +st.dbl), d = c.doubling || q.fitted_doubling, first = rec.years[0], per = q.warming_per_decade / 10;
    const temp = (y) => (y <= 2025 ? D.warming[y] : D.warming[2025] + per * (y - 2025));
    const tau = st.late, lf = LATE.late[s].fits[tau], blue = tau === "0" ? acc.follows : lf, warm = tau === "0" ? null : answered(+tau, (y) => temp(Math.min(y, stop)));
    const follows = (y) => (tau === "0" ? acc.follows.a + acc.follows.b * temp(Math.min(y, stop)) : lf.a + lf.b * warm(y));
    const feeds = (y) => (y <= stop ? acc.feeds.r0 * Math.exp(acc.feeds.growth * (y - first)) : c.level * Math.pow(2, (y - stop) / d));
    const last = Math.min(END, stop + st.watch), n = last - stop, told = stop + c.years;
    const lc = LATE.late[s].cases.find((x) => x[0] === stop && x[1] === c.doubling), t = TAUS.indexOf(tau), lateFalse = lc[3][t] > 99 ? "more than 99" : r0(lc[3][t]);
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 420 : 440, L = 46, R = thin ? 8 : 16, TOP = thin ? 62 : 42, B = 30;
    const floor = -Math.ceil((1.9 * Math.max(-c.level, -c.flat, tau === "0" ? 0 : -follows(Math.min(END, told)) / 1.35) + 160) / 100) * 100;
    const X = (y) => L + (y - 1970) / (END - 1970) * (W - L - R), Y = (v) => TOP + (150 - v) / (150 - floor) * (H - TOP - B);
    const svg = $("stop"); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const clip = el(el(svg, "defs", {}), "clipPath", { id: "frame" }); el(clip, "rect", { x: L, y: TOP, width: W - L - R, height: H - TOP - B });
    el(svg, "rect", { class: "watch", x: X(stop), y: TOP, width: X(last) - X(stop), height: H - TOP - B });
    const step = -floor > 1400 ? 500 : -floor > 700 ? 200 : 100;
    for (let v = 0; v >= floor; v -= step) { el(svg, "line", { class: v ? "grid" : "zero", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }); el(svg, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, minus(String(v))); }
    el(svg, "text", { x: 4, y: 14 }, thin ? "billion tonnes of ice, gained or lost in the year" : "billion tonnes of ice gained (above 0) or lost (below 0) in the year");
    for (let y = 1980; y <= END; y += thin ? 40 : 20) el(svg, "text", { x: X(y), y: H - 10, "text-anchor": "middle" }, y);
    const g = el(svg, "g", { "clip-path": "url(#frame)" });
    const made = (k, mean) => T.noise(END - stop, (k === "feeds" ? acc.feeds : blue).rho, (k === "feeds" ? acc.feeds : blue).sd, st.seed * 2 + (k === "feeds")).map((e, i) => mean(stop + 1 + i) + e);
    const madeF = made("follows", follows).slice(0, n), madeG = made("feeds", feeds).slice(0, n), after = madeF.map((_, i) => stop + 1 + i);
    madeF.forEach((v, i) => el(g, "circle", { class: "fdot", cx: X(after[i]), cy: Y(v), r: 2.6 }));
    madeG.forEach((v, i) => el(g, "circle", { class: "gdot", cx: X(after[i]), cy: Y(v), r: 2.6 }));
    el(g, "path", { class: "meas", d: path(rec.years.map((y, i) => [X(y), Y(rec.balance[i])])) });
    const years = Array.from({ length: END - first + 1 }, (_, i) => first + i);
    el(g, "path", { class: "feeds", d: path(years.map((y) => [X(y), Y(Math.max(feeds(y), floor * 3))])) });
    el(g, "path", { class: "follows", d: path(years.map((y) => [X(y), Y(follows(y))])) });
    el(svg, "line", { class: "stopline", x1: X(stop), x2: X(stop), y1: TOP - 8, y2: H - B });
    el(svg, "text", { class: "strong", x: X(stop) - 5, y: TOP - 4, "text-anchor": "end" }, thin ? "warming stops" : "the warming stops");
    if (told <= END) {
      el(svg, "line", { class: "told", x1: X(told), x2: X(told), y1: TOP - (thin ? 24 : 8), y2: H - B });
      const right = X(told) < W - 150;
      el(svg, "text", { class: "strong", x: X(told) + (right ? 5 : -5), y: TOP - (thin ? 20 : 4), "text-anchor": right ? "start" : "end" }, tau === "0" ? `the test can tell: ${told}` : `${thin ? "" : `after ${c.years} years: `}false for ${lateFalse} of 100`);
    } else el(svg, "text", { class: "strong", x: W - R, y: TOP - (thin ? 20 : 4), "text-anchor": "end" }, tau === "0" ? `the test can tell: ${told} →` : `${thin ? "" : `after ${c.years} years: `}false for ${lateFalse} of 100 →`);
    put("s-stopv", String(stop)); put("s-watchv", `${last}, ${n} years`);
    $("s-watch").max = END - stop; $("s-watch").setAttribute("aria-valuetext", `until ${last}`); $("s-stop").setAttribute("aria-valuetext", String(stop));
    const says = $("s-says");
    says.dataset.years = c.years; says.dataset.told = told; says.dataset.blue = follows(Math.min(told, END)).toFixed(1);
    const shape = LATE.shape[s]; says.dataset.false = lc[3][t];
    if (tau !== "0") says.textContent = `${NAME[s]}, warming stopped with ${stop}, and blue ice that answers in ${tau} years: read ${c.years} years after the stop, ${lateFalse} of 100 such ice sheets set off a false alarm, though nothing in them was crossed. ` + (!lc[4] ? `How long a better test would take we worked out for a stop in 2026 and a doubling every 50, 100 or 200 years.` : `A better test, which compares the two shapes, would tell after about ${shape.knows[tau][c.doubling][1]} years if one knew how slow the ice is, and after about ${shape.unknown[c.doubling][1]} if not.`);
    else says.textContent = `${NAME[s]}, warming stopped with ${stop}: whether the loss still feeds on itself could be told only in ${told}, after ${c.years} years of measuring${c.years === 10 ? ", the shortest reading we allow" : ""}, and then in ${c.share > 90 ? "more than 90" : "80"} of 100 cases. Read that long, the alarm also sounds for ${r0(c.false)} of 100 ice sheets whose loss has stopped growing.`;
    let sf = 0, sg = 0; for (let y = stop + 1; y <= 2100; y++) { sf -= follows(y); sg -= feeds(y); }
    put("s-sea", `${tau === "0" ? "Neither stops losing." : "Neither stops losing, and both lose more each year for a time."} From the stop to 2100 the blue ice adds ${r0(sf / MM)} millimetres to the sea, the red ice ${r0(sg / MM)}.`);
    const zf = T.speedUp(madeF, after), zg = T.speedUp(madeG, after), word = (z) => (z.sounds ? "sounds" : "stays silent"), thr = $("s-throw");
    thr.dataset.f = zf.sounds; thr.dataset.g = zg.sounds;
    thr.textContent = `On the dots drawn here, measured until ${last}, the test ${word(zf)} for the ice that follows and ${word(zg)} for the ice that feeds on itself.` + (zg.sounds && !zf.sounds ? " It tells them apart." : zf.sounds ? " The first alarm is false." : " It does not tell them apart.");
  }
  $("s-stop").addEventListener("input", (e) => { st.stop = +e.target.value; st.watch = Math.min(st.watch, END - STOPS[st.stop]); drawStop(); });
  $("s-watch").addEventListener("input", (e) => { st.watch = +e.target.value; drawStop(); });
  $("s-again").addEventListener("click", () => { st.seed++; drawStop(); });

  // ---------- figure 2: where one begins to read ----------
  const RECS = { "long west": "West Antarctica, satellites 1979–2023", "weighed west": "West Antarctica, weighed", "long greenland": "Greenland, satellites 1972–2023", "weighed greenland": "Greenland, weighed" };
  const rd = { rec: "long west", from: 0, to: 0 }, spans = {};
  function allSpans(k) {
    if (!spans[k]) { const q = D.records[k], n = q.years.length, out = []; for (let i = 0; i <= n - 10; i++) for (let j = i + 9; j < n; j++) out.push([i, j, T.speedUp(q.balance.slice(i, j + 1), q.years.slice(i, j + 1))]); spans[k] = out; }
    return spans[k];
  }
  buttons($("r-rec"), Object.entries(RECS), rd.rec, (k) => { rd.rec = k; whole(); });
  function whole() { const n = D.records[rd.rec].years.length; for (const id of ["r-from", "r-to"]) { $(id).min = 0; $(id).max = n - 1; } rd.from = 0; rd.to = n - 1; drawTriangle(); drawRead(); }
  let cell = null, sel = null, geo = null;
  function drawTriangle() {
    const q = D.records[rd.rec], n = q.years.length, svg = $("tri"), m = n - 9, size = 340 / m, L = 62, TOP = 34; svg.replaceChildren();
    geo = { L, TOP, size, m };
    for (const [i, j, z] of allSpans(rd.rec)) el(svg, "rect", { class: z.sounds ? "cell1" : z.slows ? "cell2" : "cell0", x: (L + i * size).toFixed(2), y: (TOP + (n - 1 - j) * size).toFixed(2), width: Math.max(0.8, size - (size > 9 ? 2 : 0.8)).toFixed(2), height: Math.max(0.8, size - (size > 9 ? 2 : 0.8)).toFixed(2), "data-i": i, "data-j": j });
    for (let i = 0; i < m; i++) if (q.years[i] % (n > 30 ? 10 : 5) === 0) el(svg, "text", { x: L + (i + 0.5) * size, y: TOP + 340 + 18, "text-anchor": "middle" }, q.years[i]);
    for (let j = 9; j < n; j++) if (q.years[j] % (n > 30 ? 10 : 5) === 0) el(svg, "text", { x: L - 6, y: TOP + (n - 1 - j + 0.5) * size + 4, "text-anchor": "end" }, q.years[j]);
    el(svg, "text", { x: L, y: TOP + 340 + 38 }, "first year read"); el(svg, "text", { x: 4, y: 18 }, "last year read");
    sel = el(svg, "rect", { class: "cellsel" });
  }
  $("tri").addEventListener("click", (e) => { const t = e.target; if (t.dataset && t.dataset.i !== undefined) { rd.from = +t.dataset.i; rd.to = +t.dataset.j; drawRead(); } });
  function drawRead() {
    const q = D.records[rd.rec], n = q.years.length, i = rd.from, j = rd.to, z = T.speedUp(q.balance.slice(i, j + 1), q.years.slice(i, j + 1)), svg = $("rec"); svg.replaceChildren();
    const W = narrow() ? 400 : 600; svg.setAttribute("viewBox", `0 0 ${W} 420`);
    const lo = Math.floor(Math.min(...q.balance) / 100) * 100, hi = Math.max(100, Math.ceil(Math.max(...q.balance) / 100) * 100), L = 52, R = 12, TOP = 34, B = 46;
    const X = (y) => L + (y - q.years[0]) / (n - 1) * (W - L - R), Y = (v) => TOP + (hi - v) / (hi - lo) * (420 - TOP - B);
    el(svg, "rect", { class: "watch", x: X(q.years[i]), y: TOP, width: X(q.years[j]) - X(q.years[i]), height: 420 - TOP - B });
    for (let v = hi; v >= lo; v -= 100) { el(svg, "line", { class: v ? "grid" : "zero", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }); if (v % 200 === 0 || hi - lo < 500) el(svg, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, minus(String(v))); }
    el(svg, "text", { x: 4, y: 18 }, "billion tonnes a year, lost below 0");
    q.years.forEach((y) => { if (y % (n > 30 ? 10 : 5) === 0) el(svg, "text", { x: X(y), y: 420 - 26, "text-anchor": "middle" }, y); });
    el(svg, "path", { class: "meas", d: path(q.years.map((y, k) => [X(y), Y(q.balance[k])])) });
    q.years.forEach((y, k) => { const c = el(svg, "circle", { class: "measdot", cx: X(y), cy: Y(q.balance[k]), r: 3 }); el(c, "title", {}, `${y}: ${f(q.balance[k], 0)} billion tonnes`); });
    el(svg, "line", { class: "fit", x1: X(q.years[i]), x2: X(q.years[j]), y1: Y(z.at(q.years[i])), y2: Y(z.at(q.years[j])) });
    const m = n - 9; sel.setAttribute("x", geo.L + i * geo.size - 1); sel.setAttribute("y", geo.TOP + (n - 1 - j) * geo.size - 1); sel.setAttribute("width", geo.size + 1); sel.setAttribute("height", geo.size + 1);
    $("r-from").value = i; $("r-to").value = j; put("r-fromv", q.years[i]); put("r-tov", q.years[j]);
    $("r-from").setAttribute("aria-valuetext", q.years[i]); $("r-to").setAttribute("aria-valuetext", q.years[j]);
    const c = S[rd.rec].span_counts, says = $("r-says"); says.dataset.verdict = z.sounds ? "up" : z.slows ? "down" : "none";
    says.textContent = `Read from ${q.years[i]} to ${q.years[j]}, ` + (z.sounds ? "the loss speeds up" : z.slows ? "the loss slows down" : "the record gives no verdict") + `: each year ${f(Math.abs(z.slope), 1)} billion tonnes ${z.slope < 0 ? "more" : "less"} lost than the year before (95 % interval of the slope ${f(z.lo, 1)} to ${z.hi > 0 ? "+" : ""}${f(z.hi, 1)}). Of all ${c.all} ways to read this record, ${c.speeding_up} say it speeds up and ${c.slowing_down} say it slows down.`;
  }
  $("r-from").addEventListener("input", (e) => { const n = D.records[rd.rec].years.length; rd.from = Math.min(+e.target.value, n - 10); rd.to = Math.max(rd.to, rd.from + 9); drawRead(); });
  $("r-to").addEventListener("input", (e) => { rd.to = Math.max(+e.target.value, 9); rd.from = Math.min(rd.from, rd.to - 9); drawRead(); });

  // ---------- table 3: how often the sign sounds ----------
  const WORLDS = [["in balance", "in balance, no loss and no gain"], ["losing steadily", "losing steadily, always the same"], ["following the warming", "following the warming, nothing crossed"], ["feeding on itself", "feeding on itself"]];
  for (const [k, label] of WORLDS) {
    const tr = document.createElement("tr"), th = document.createElement("th"); th.scope = "row"; th.textContent = label; tr.appendChild(th); tr.dataset.k = k;
    for (const r of ["long west", "long greenland", "weighed west", "weighed greenland"]) { const v = M[r][k].speed_up, td = document.createElement("td"), b = document.createElement("span"); td.className = "cell"; td.textContent = v < 1 ? "under 1" : r0(v); b.className = "bar"; b.style.setProperty("--w", v.toFixed(1) + "%"); td.appendChild(b); tr.appendChild(td); }
    document.querySelector("#mtable tbody").appendChild(tr);
  }

  // ---------- figure 4: frozen ground ----------
  const ground = { alaska: D.ground.alaska.boreholes.filter((b) => b.counts), alps: D.ground.alps.boreholes.filter((b) => b.counts) };
  put("g-na", ground.alaska.length); put("g-nc", ground.alps.length);
  const where = (b, k) => `${b.name}, ${k === "alaska" ? "Alaska" : "Swiss Alps"}: ground at ${f(b.mean, 1)} °C on average, warming by ${f(b.per_decade, 2)} °C a decade (${b.first} to ${b.last})`;
  const groundSays = () => put("g-says", `The colder the ground, the faster it warms: rank correlation +${f(D.ground.alaska.rho, 2)} in Alaska and +${f(D.ground.alps.rho, 2)} in the Alps, where +1 would be a perfect order. Point at a borehole or touch it to read it.`);
  function drawGround() {
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 400 : 430, L = 40, R = 16, TOP = 34, B = 44, svg = $("ground"); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const X = (v) => L + (v + 9) / 9 * (W - L - R), Y = (v) => TOP + (1 - v) / 1.05 * (H - TOP - B);
    for (let v = 0; v <= 1.001; v += 0.2) { el(svg, "line", { class: v ? "grid" : "zero", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }); el(svg, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, v.toFixed(1)); }
    for (let v = -9; v <= 0; v += thin ? 3 : 1) el(svg, "text", { x: X(v), y: H - 24, "text-anchor": v ? "middle" : "end" }, minus(String(v)) + (v ? "" : " °C, thaw"));
    el(svg, "text", { x: 4, y: 16 }, "°C warmer per decade since 2000"); el(svg, "text", { x: L, y: H - 6 }, thin ? "mean temperature of the ground" : "mean temperature of the ground: the further right, the closer to thawing");
    for (const k of ["alaska", "alps"]) for (const b of ground[k]) {
      const c = el(svg, "circle", { class: k === "alaska" ? "al" : "ch", cx: X(b.mean).toFixed(1), cy: Y(b.per_decade).toFixed(1), r: k === "alaska" ? 6 : 5 }); el(c, "title", {}, where(b, k));
      const hit = el(svg, "circle", { cx: X(b.mean), cy: Y(b.per_decade), r: 12, fill: "transparent" }); el(hit, "title", {}, where(b, k));
      for (const ev of ["pointerenter", "click"]) hit.addEventListener(ev, () => put("g-says", where(b, k) + "."));
    }
    const mark = (k, name, label, dx, dy, a) => { const b = ground[k].find((q) => q.name === name); if (b) el(svg, "text", { class: "strong", x: X(b.mean) + dx, y: Y(b.per_decade) + dy, "text-anchor": a }, label); };
    mark("alaska", "Deadhorse", "Deadhorse", 10, -8, "start"); mark("alaska", "Livengood", "Livengood", 0, 30, "middle"); mark("alps", "JFR_0195", "Jungfrau", 10, 4, "start");
  }

  // ---------- figure 5: one place that crossed ----------
  const sc = D.schilthorn_signs["SCH_5198"]; put("g-before", f(sc.before, 1)); put("g-after", f(sc.after, 1)); put("g-cut", sc.near_zero_from);
  function drawSchilt() {
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 360 : 380, L = 44, R = 16, TOP = 34, B = 30, svg = $("schilt"); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const X = (y) => L + (y - 1998) / 28 * (W - L - R), Y = (v) => TOP + (0.6 - v) / 1.4 * (H - TOP - B);
    for (let v = -0.8; v <= 0.61; v += 0.2) { const z = Math.abs(v) < 0.01; el(svg, "line", { class: z ? "stopline" : "grid", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }); el(svg, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, z ? "0" : minus(v.toFixed(1))); }
    el(svg, "text", { x: 4, y: 16 }, "°C, yearly mean"); el(svg, "text", { class: "strong", x: L + 8, y: Y(0) - 7 }, "thaw");
    for (let y = 2000; y <= 2025; y += 5) el(svg, "text", { x: X(y), y: H - 10, "text-anchor": "middle" }, y);
    for (const [k, c] of [["SCH_5318", "ln3"], ["SCH_5200", "ln2"], ["SCH_5198", "ln1"]]) {
      const q = D.schilthorn[k]; let run = [];
      const flush = () => { if (run.length > 1) el(svg, "path", { class: c, d: path(run) }); run = []; };
      q.years.forEach((y, i) => { if (i && y - q.years[i - 1] > 1) flush(); run.push([X(y), Y(q.temp[i])]); }); flush();
      q.years.forEach((y, i) => { const d = el(svg, "circle", { cx: X(y), cy: Y(q.temp[i]), r: 5, fill: "transparent" }); el(d, "title", {}, `borehole ${k.slice(4)}, ${y}: ${f(q.temp[i], 2)} °C`); });
    }
  }

  // ---------- table 5: how old the news is ----------
  const TODAY = Date.UTC(2026, 11, 24), day = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const MONTHS = "January February March April May June July August September October November December".split(" "), nice = (s) => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
  for (const [k, reads, last, since] of D.ages) {
    const tr = document.createElement("tr"), age = Math.round((TODAY - day(last)) / 864e5), out = since.length > 7 ? Math.round((day(since) - day(last)) / 864e5) : null; tr.dataset.age = age; tr.dataset.out = out;
    for (const [i, v] of [k, reads, nice(last), since.length > 7 ? nice(since) : `${MONTHS[+since.slice(5) - 1]} ${since.slice(0, 4)}`, out === null ? "about a year" : `${out.toLocaleString("en-US")} days`, `${age.toLocaleString("en-US")} days`].entries()) { const td = document.createElement(i ? "td" : "th"); if (!i) td.scope = "row"; if (i > 3) td.className = "num"; td.textContent = v; tr.appendChild(td); }
    document.querySelector("#atable tbody").appendChild(tr);
  }

  // ---------- the predictions ----------
  const V = D.verdicts, sl = (k) => `${S[k].slope > 0 ? "+" : ""}${f(S[k].slope, 1)} (${f(S[k].slope_lo, 1)} to ${S[k].slope_hi > 0 ? "+" : ""}${f(S[k].slope_hi, 1)})`;
  const P = [["P223", "The speed-up sounds on both long records and on neither weighed one.", `Slope of the yearly balance, billion tonnes a year per year, with its 95 % interval. Long: West Antarctica ${sl("long west")}, Greenland ${sl("long greenland")}. Weighed: ${sl("weighed west")} and ${sl("weighed greenland")}.`],
    ["P224", "On made ice that only follows the warming, the speed-up sounds in at least 50 of 100 records, for both sheets.", `${f(M["long west"]["following the warming"].speed_up, 1)} of 100 for West Antarctica, ${f(M["long greenland"]["following the warming"].speed_up, 1)} for Greenland.`],
    ["P225", "The nearer to thawing, the slower the warming: a rank correlation of at least +0.5 between distance below 0 °C and warming rate, in Alaska and in the Alps.", `Alaska +${f(D.ground.alaska.rho, 2)} (${f(D.ground.alaska.interval[0], 2)} to ${f(D.ground.alaska.interval[1], 2)}), Alps +${f(D.ground.alps.rho, 2)} (${f(D.ground.alps.interval[0], 2)} to ${f(D.ground.alps.interval[1], 2)}).`]];
  for (const [id, said, found] of P) {
    const tr = document.createElement("tr"), h = V[id].held ? "held" : "failed"; tr.dataset.pred = id; tr.dataset.held = h;
    for (const [i, v] of [id, said, h, found].entries()) { const td = document.createElement("td"); td.textContent = v; if (i === 2) td.className = h; tr.appendChild(td); }
    $("ptable").appendChild(tr);
  }

  function drawAll() { drawStop(); drawRead(); drawGround(); drawSchilt(); }
  groundSays(); whole(); drawAll();
  let was = narrow(); window.addEventListener("resize", () => { if (narrow() !== was) { was = narrow(); drawAll(); } });
})();
