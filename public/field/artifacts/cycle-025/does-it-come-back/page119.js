// Study 119, the page. The figures of the text and of the committed counts come from data119.js; forests grown here come from grow119.js.
(function () {
  "use strict";
  const D = window.DATA119, R = D.results, $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const minus = (s) => s.replace("-", "−"), f = (v, k) => minus((Number(v) + Math.sign(v) * 1e-9).toFixed(k)), r0 = (v) => String(Math.round(v)), put = (id, v) => document.querySelectorAll(`[data-v="${id}"]`).forEach((e) => { e.textContent = v; });
  const el = (parent, tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; parent.appendChild(e); return e; };
  const path = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  const narrow = () => window.innerWidth < 760, ink = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const svgIn = (box, W, H, label) => { box.textContent = ""; const s = el(box, "svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label }); return s; };
  function buttons(box, items, chosen, pick) {
    const made = items.map(([k, label]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = label; b.addEventListener("click", () => { show(k); pick(k); }); box.appendChild(b); return b; });
    const show = (k) => made.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === String(k))));
    show(chosen); return show;
  }
  const YEARS = D.years, END = (y) => (y - 1991) * 12 + 1 - 60, when = (s) => 1991 + (59 + s) / 12, KIND = { nothing: "nothing coming", drying: "only follows the drying", losing: "really losing its hold" };

  // ---------- numbers in the text ----------
  const N = R.nothing, G = R.gate, DR = R.drying, best = DR[D.best], T1 = N.phases.test, T2 = N.pushes.test;
  put("cells", D.cells.toLocaleString("en-US")); put("own", f(G.count_2003, 1)); put("ownfull", f(G.count_full, 1)); put("tau", f(G.tau_2003, 2)); put("taufull", f(G.tau_full, 2));
  put("calm", f(N.phases.as_many.share, 1)); put("calm0", r0(N.phases.as_many.share)); put("calmlow", f(N.phases.as_many_low.share, 1)); put("calm2", f(N.pushes.as_many.share, 1)); put("calmlow2", f(N.pushes.as_many_low.share, 1));
  put("calmlo", r0(N.phases.lo)); put("calmhi", r0(N.phases.hi)); put("calmlo2", r0(N.pushes.lo)); put("calmhi2", r0(N.pushes.hi));
  put("p1", f(T1["P<0.001"].share, 1)); put("p2", f(T2["P<0.001"].share, 1)); put("p1r", r0(T1["P<0.001"].share)); put("p2r", r0(T2["P<0.001"].share)); { const k = T1["as steady"].n + T2["as steady"].n; put("steady", k === 0 ? "none" : String(k)); } put("steadyof", (T1["as steady"].of + T2["as steady"].of).toLocaleString("en-US")); put("steadylow", f(T1["own low point, as steady"].share, 1));
  const D10 = Object.values(DR), sum = (g) => D10.reduce((a, d) => a + g(d), 0), LW = R.losing_waves;
  put("own0", r0(G.count_2003)); put("dmax", f(Math.max(...D10.map((d) => d.as_many.share)), 1)); put("dwaves", f(Math.max(...D10.map((d) => d.waves.as_many.share)), 1)); put("dexp", f(Math.max(...D10.map((d) => d.explained)), 1)); put("dexplo", f(Math.min(...D10.map((d) => d.explained)), 1));
  put("dhitshare", f(100 * sum((d) => d.waves.as_many.n) / sum((d) => d.waves.made), 1)); put("dwlo", f(Math.min(...D10.map((d) => d.waves.as_many.share)), 1)); put("drier", r0(R.dryness["deficit from 2003"].drier));
  put("dall", r0(Math.max(...Object.keys(R.strength).filter((k) => k.endsWith(", 100")).map((k) => R.strength[k].median))));
  { const m = Object.values(R.satellites); put("satlo", r0(Math.min(...m.map((d) => d.median)))); put("sathi", r0(Math.max(...m.map((d) => d.median)))); }
  put("hit1", r0(LW["0.1"].as_many.share)); put("hit2", r0(LW["0.2"].as_many.share)); put("hit3", r0(LW["0.3"].as_many.share)); put("hitw", r0(LW["0.2"].as_many.share));
  const at = (y, m) => D.curve[(y - 1991) * 12 + m - 60], low = Math.min(...D.curve);
  put("mlow", f(low, 2)); put("mfirst", f(D.curve[0], 2)); put("mlast", f(D.curve[D.curve.length - 1], 2)); put("fell", r0(100 - R.spans["1996-2002"].rise)); put("fellchance", r0(R.spans["1996-2002"].as_few));
  put("lowwhen", new Date(Date.UTC(1991, 59 + G.low, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }));
  const V = R.verdicts;
  ["P235", "P236", "P237"].forEach((k) => { const c = $("v-" + k); c.textContent = V[k] ? "held" : "failed"; c.className = V[k] ? "held" : "failed"; });

  // ---------- the two maps ----------
  const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const ROW = bytes(D.row), COL = bytes(D.col), r1 = Math.min(...ROW) - 3, r2 = Math.max(...ROW) + 3, c1 = Math.min(...COL, ...D.basin.filter(Boolean).filter((b) => b.length).map((b) => b[0])) - 1, c2 = Math.max(...COL) + 2, up = D.lat[1] > 0;
  const place = new Map(); for (let k = 0; k < D.cells; k++) place.set(ROW[k] * 256 + COL[k], k);
  const st = { kind: "nothing", year: 7, more: 0.2, grown: { nothing: [], drying: [], losing: [] }, cell: -1, tau: {}, count: {}, curve: {}, busy: false, line: null };
  const steps = () => ["--fall3", "--fall2", "--fall1", "--mid", "--rise1", "--rise2", "--rise3"].map(ink);
  function paint(which) {
    const cv = $(which === "measured" ? "map-own" : "map-made"), tau = st.tau[which], w = c2 - c1 + 1, h = r2 - r1 + 1, px = 6; cv.width = w * px; cv.height = h * px;
    const g = cv.getContext("2d"), S = steps(), bare = ink("--bare"); g.clearRect(0, 0, cv.width, cv.height);
    const y = (r) => (up ? r2 - r : r - r1) * px;
    g.fillStyle = bare; D.basin.forEach((b, r) => { if (b && b.length && r >= r1 && r <= r2) g.fillRect((b[0] - c1) * px, y(r), (b[1] - b[0] + 1) * px, px); });
    if (!tau) return;
    for (let k = 0; k < D.cells; k++) { const v = tau[k * YEARS.length + st.year]; g.fillStyle = S[v === 0 ? 3 : v > 0 ? (v > 60 ? 6 : v > 25 ? 5 : 4) : (v < -60 ? 0 : v < -25 ? 1 : 2)]; g.fillRect((COL[k] - c1) * px, y(ROW[k]), px, px); }
    if (st.cell >= 0) { g.strokeStyle = ink("--fg"); g.lineWidth = 3; g.strokeRect((COL[st.cell] - c1) * px - 7, y(ROW[st.cell]) - 7, px + 14, px + 14); }
  }
  function pick(e, cv) {
    const b = cv.getBoundingClientRect(), px = 6, x = (e.clientX - b.left) * cv.width / b.width / px, y = (e.clientY - b.top) * cv.height / b.height / px, c = Math.floor(x) + c1, r = up ? r2 - Math.floor(y) : Math.floor(y) + r1;
    let bestK = -1, bd = 40; for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) { const k = place.get((r + dr) * 256 + c + dc); if (k !== undefined && dr * dr + dc * dc < bd) { bd = dr * dr + dc * dc; bestK = k; } }
    if (bestK >= 0) { st.cell = bestK; paint("measured"); paint("made"); worker.postMessage({ do: "place", cell: bestK }); }
  }
  ["map-own", "map-made"].forEach((id) => $(id).addEventListener("click", (e) => pick(e, $(id))));

  // ---------- how many made forests show as many ----------
  function says() {
    const y = YEARS[st.year], own = G.count[st.year], kind = st.kind, b = D.bins[kind][st.year], n = b.reduce((a, v) => a + v, 0), mine = st.grown[kind], many = mine.filter((c) => c[st.year] >= own).length;
    $("own-says").innerHTML = `Measured: <b>${f(own, 1)} of 100</b> places rise`;
    $("made-says").innerHTML = st.count.made ? `Made, ${KIND[st.count.kind]}: <b>${f(st.count.made[st.year], 1)} of 100</b> places rise` : "Growing …";
    const c = R.exact[kind][st.year];
    $("strip-says").innerHTML = `Of ${n.toLocaleString("en-US")} forests made this way, read from ${y}, <b>${c === 0 ? "none" : f(c, 1) + " in 100"}</b> show as many rising places as the real one or more.` + (mine.length ? ` You have grown ${mine.length}; ${many === 0 ? "none" : many} did.` : "");
    $("year-val").textContent = y;
    const W = narrow() ? 390 : 1000, H = narrow() ? 190 : 200, L = 14, Rr = 14, B = 34, top = 44, s = svgIn($("strip"), W, H, "How many of 100 places rise in each made forest, against the measured count"), X = (v) => L + v / 100 * (W - L - Rr), mx = Math.max(...b);
    for (let v = 0; v <= 100; v += narrow() ? 25 : 10) { el(s, "line", { x1: X(v), x2: X(v), y1: top, y2: H - B, class: "grid" }); el(s, "text", { x: X(v), y: H - B + 15, "text-anchor": v === 0 ? "start" : v === 100 ? "end" : "middle" }, v === 100 ? "100" : String(v)); }
    el(s, "text", { x: W / 2, y: H - 4, "text-anchor": "middle" }, "places of 100 whose memory rises");
    b.forEach((v, i) => { if (v) el(s, "rect", { x: X(i * 2) + 1, width: Math.max(1, X(2) - X(0) - 2), y: H - B - v / mx * (H - B - top - 6), height: v / mx * (H - B - top - 6), class: "k-" + kind, rx: 1 }); });
    mine.slice(-200).forEach((c, i) => el(s, "circle", { cx: X(c[st.year]), cy: H - B - 7 - (i % 6) * 9, r: narrow() ? 4 : 5, class: "mine" + (i === mine.length - 1 || i === 199 ? " last" : "") }));
    el(s, "line", { x1: X(own), x2: X(own), y1: 22, y2: H - B, class: "ownline" });
    el(s, "text", { x: X(own) + (own > 70 && narrow() ? 6 : 0), y: 15, "text-anchor": own > 70 && narrow() ? "end" : "middle", class: "strong" }, `the real forest, ${f(own, 1)}`);
  }
  function curve() {
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 300 : 330, L = 40, Rr = 12, B = 30, top = 16, s = svgIn($("curve"), W, H, "Mean memory of the forest in windows of five years, measured and in made forests");
    const one = st.line && st.cell >= 0, lo = one ? -0.6 : -0.12, hi = one ? 0.9 : 0.32, X = (k) => L + k / 252 * (W - L - Rr), Y = (v) => top + (hi - v) / (hi - lo) * (H - B - top);
    for (let v = one ? -0.5 : -0.1; v <= hi + 1e-9; v += one ? 0.25 : 0.1) { el(s, "line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: Math.abs(v) < 1e-9 ? "zero" : "grid" }); el(s, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, f(Math.abs(v) < 1e-9 ? 0 : v, one ? 2 : 1)); }
    for (let y = 1996; y <= 2016; y += thin ? 5 : 2) el(s, "text", { x: X(END(y)), y: H - 10, "text-anchor": "middle" }, y);
    const set = st.kind === "nothing" ? D.calm : st.kind === "drying" ? D.dried : D.lost;
    if (!one) set.forEach((c) => el(s, "path", { d: path(c.map((v, i) => [X(i * 3), Y(Math.max(lo, Math.min(hi, v)))])), class: "faint k-" + st.kind }));
    const yr = X(END(YEARS[st.year])); el(s, "line", { x1: yr, x2: yr, y1: top, y2: H - B, class: "from" });
    if (one) { if (st.line.made) el(s, "path", { d: path(Array.from(st.line.made, (v, i) => [X(i), Y(Math.max(lo, Math.min(hi, v)))])), class: "madeline k-" + st.count.kind }); el(s, "path", { d: path(Array.from(st.line.measured, (v, i) => [X(i), Y(Math.max(lo, Math.min(hi, v)))])), class: "own" }); }
    else { if (st.curve.made) el(s, "path", { d: path(Array.from(st.curve.made, (v, i) => [X(i), Y(Math.max(lo, Math.min(hi, v)))])), class: "madeline k-" + st.count.kind }); el(s, "path", { d: path(D.curve.map((v, i) => [X(i), Y(v)])), class: "own" }); }
    const lat = one ? D.lat[0] + D.lat[1] * ROW[st.cell] : 0, lon = one ? D.lon[0] + D.lon[1] * COL[st.cell] : 0;
    $("curve-says").innerHTML = one ? `One place of about 27 kilometres across, at ${f(Math.abs(lat), 1)}° ${lat < 0 ? "south" : "north"}, ${f(Math.abs(lon), 1)}° west: measured (black) and in the forest you have just grown. <button type="button" id="all">Back to the whole forest</button>` : "The whole forest: the mean over all places. Black is measured, the thin lines are forty made forests, the thick coloured one is yours. Tap a place on a map to follow it alone.";
    if (one) $("all").addEventListener("click", () => { st.cell = -1; st.line = null; paint("measured"); paint("made"); curve(); });
  }
  const all = () => { paint("measured"); paint("made"); says(); curve(); };
  const worker = window.GROW119();
  let queue = 0, seed = 1190;
  function grow(k) { queue += k; if (!st.busy) next(); }
  function next() {
    if (!queue) return; queue--; st.busy = true; document.body.dataset.busy = "1";
    const go = () => worker.postMessage({ do: "grow", kind: st.kind, seed: seed++, more: st.more });
    if (st.kind === "drying" && !window.DRYING119) { const s = document.createElement("script"); s.src = "drying119.js"; s.onload = () => { worker.postMessage({ do: "dried", ...window.DRYING119 }); go(); }; document.head.appendChild(s); } else go();
  }
  worker.onmessage = (e) => {
    const q = e.data;
    if (q.name === "place") { if (q.cell === st.cell) { st.line = q; curve(); } return; }
    st.tau[q.name] = q.tau; st.curve[q.name] = q.curve;
    if (q.name === "measured") { st.read = q.count; paint("measured"); grow(1); return; }
    st.count.made = q.count; st.count.kind = q.kind; st.grown[q.kind].push(q.count); st.busy = false; document.body.dataset.busy = ""; document.body.dataset.grown = String(Object.values(st.grown).reduce((a, v) => a + v.length, 0));
    if (st.cell >= 0) worker.postMessage({ do: "place", cell: st.cell });
    paint("made"); says(); curve(); next();
  };
  buttons($("kind"), [["nothing", "nothing coming"], ["drying", "only follows the drying"], ["losing", "really losing its hold"]], "nothing", (k) => { st.kind = k; queue = 0; $("kind-says").querySelectorAll("p").forEach((p) => { p.hidden = p.dataset.k !== k; }); if (!st.busy) grow(1); else queue = 1; says(); curve(); });
  $("one").addEventListener("click", () => grow(1)); $("ten").addEventListener("click", () => grow(10));
  $("year").min = 0; $("year").max = YEARS.length - 1; $("year").value = st.year; $("year").addEventListener("input", () => { st.year = +$("year").value; all(); });
  window.FOREST119 = { st, D };                                   // read by verify119.mjs
  worker.postMessage({ do: "start", cells: D.cells, years: YEARS, x: D.x, unit: D.unit });

  // ---------- every choice of years ----------
  const FIRST = [...new Set(Object.keys(R.spans).map((k) => +k.slice(0, 4)))].sort(), LAST = [...new Set(Object.keys(R.spans).map((k) => +k.slice(5)))].sort(); let span = "2003-2016";
  function triangle() {
    const W = 520, H = 484, L = 44, B = 40, top = 22, cw = (W - L - 10) / FIRST.length, ch = (H - B - top) / LAST.length, s = svgIn($("triangle"), W, H, "The share of rising places for every first and last year");
    for (const k in R.spans) { const a = +k.slice(0, 4), b = +k.slice(5), v = R.spans[k].rise, x = L + FIRST.indexOf(a) * cw, y = top + (LAST.length - 1 - LAST.indexOf(b)) * ch, c = v >= 75 ? "r3" : v >= 60 ? "r2" : v > 50 ? "r1" : v > 40 ? "f1" : v > 25 ? "f2" : "f3";
      const r = el(s, "rect", { x: x + 1, y: y + 1, width: cw - 2, height: ch - 2, class: c, "data-k": k }); r.addEventListener("click", () => { span = k; triangle(); }); }
    FIRST.forEach((y, i) => { if (i % 3 === 0) el(s, "text", { x: L + (i + 0.5) * cw, y: H - B + 16, "text-anchor": "middle" }, y); }); LAST.forEach((y, i) => { if (i % 3 === 2) el(s, "text", { x: L - 6, y: top + (LAST.length - 1 - i + 0.7) * ch, "text-anchor": "end" }, y); });
    el(s, "text", { x: L + 3, y: H - 6 }, "first year →"); el(s, "text", { x: 2, y: 12 }, "last year ↓");
    const [a, b] = span.split("-").map(Number); el(s, "rect", { x: L + FIRST.indexOf(a) * cw, y: top + (LAST.length - 1 - LAST.indexOf(b)) * ch, width: cw, height: ch, class: "sel" });
    const q = R.spans[span], up = q.rise > 50;
    $("span-says").innerHTML = `From ${a} to ${b}: memory rises in <b>${f(q.rise, 1)}</b> of 100 places and falls in ${f(100 - q.rise, 1)}. ${up ? `As many rise in ${f(q.as_many, 1)} of 100 calm forests.` : `As many fall in ${f(q.as_few, 1)} of 100 calm forests.`}`;
  }
  buttons($("spans"), [["2003-2016", "as published, 2003 to 2016"], ["1996-2016", "all of it"], ["1996-2002", "the first years, 1996 to 2002"], ["2008-2013", "2008 to 2013"]], "", (k) => { span = k; triangle(); });
  triangle();

  // ---------- the drying ----------
  function dry() {
    const thin = narrow(), W = thin ? 390 : 1000, row = thin ? 44 : 30, keys = Object.keys(DR), H = 40 + row * keys.length + 34, L = thin ? 10 : 330, Rr = thin ? 16 : 150, s = svgIn($("dry"), W, H, "Ten forests that only follow the drying: the share of rising places"), X = (v) => L + (v - 20) / 70 * (W - L - Rr);
    [20, 30, 40, 50, 60, 70, 80, 90].forEach((v) => { if (thin && v % 20 === 10 && v !== 90) return; el(s, "line", { x1: X(v), x2: X(v), y1: 26, y2: H - 30, class: "grid" }); el(s, "text", { x: X(v), y: H - 14, "text-anchor": "middle" }, v); });
    el(s, "line", { x1: X(D.bar), x2: X(D.bar), y1: 22, y2: H - 30, class: "ownline" }); el(s, "text", { x: X(D.bar), y: 14, "text-anchor": thin ? "end" : "middle", class: "strong" }, `the real forest, ${f(D.bar, 1)}`);
    keys.forEach((k, i) => { const d = DR[k], [what, late] = k.split(", "), y = 26 + row * (i + 0.5) + (thin ? 8 : 0), label = `${what === "rain" ? "rain" : "water deficit"}, ${late === "0" ? "felt at once" : `felt over ${late} months`}`;
      el(s, "text", thin ? { x: L, y: y - 11 } : { x: L - 14, y: y + 4, "text-anchor": "end" }, `${label} · explains ${f(d.explained, 1)} %`);
      el(s, "line", { x1: X(d.waves.lo), x2: X(d.waves.hi), y1: y, y2: y, class: "range" }); el(s, "circle", { cx: X(d.waves.median), cy: y, r: 5, class: "k-drying" });
      if (!thin) el(s, "text", { x: W - Rr + 16, y: y + 4 }, d.waves.as_many.n === 0 ? `none of ${d.waves.made.toLocaleString("en-US")}` : `${d.waves.as_many.n} of ${d.waves.made.toLocaleString("en-US")} reach it`); });
  }
  let driver = "rain";
  function strong() {
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 300 : 320, L = 40, Rr = thin ? 22 : 150, B = 42, top = 18, s = svgIn($("strong"), W, H, "How strongly a forest would have to follow the drying"), at = [["fit", 0], ["25", 25], ["50", 50], ["75", 75], ["100", 100]], X = (v) => L + v / 100 * (W - L - Rr), Y = (v) => top + (85 - v) / 45 * (H - B - top);
    [40, 50, 60, 70, 80].forEach((v) => { el(s, "line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: v === 50 ? "zero" : "grid" }); el(s, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, v); });
    [0, 25, 50, 75, 100].forEach((v) => { el(s, "text", { x: X(v), y: H - B + 16, "text-anchor": "middle" }, v + " %"); });
    el(s, "text", { x: (L + W - Rr) / 2, y: H - 6, "text-anchor": "middle" }, thin ? "share of its swings that are the drying's" : "how much of the forest's swings would have to be the drying's");
    el(s, "line", { x1: L, x2: W - Rr, y1: Y(D.bar), y2: Y(D.bar), class: "ownline" }); el(s, "text", { x: L + 6, y: Y(D.bar) - 6, class: "strong" }, `the real forest, ${f(D.bar, 1)}`);
    const ends = [];
    ["0", "3", "6", "12", "24"].forEach((late, i) => { const k = `${driver}, ${late}`, pts = at.map(([a, v]) => (a === "fit" ? [DR[k].explained, DR[k].median] : [v, R.strength[`${k}, ${a}`].median]));
      el(s, "path", { d: path(pts.map(([x, y]) => [X(x), Y(y)])), class: "late l" + i }); pts.forEach(([x, y], j) => el(s, "circle", { cx: X(x), cy: Y(y), r: j ? 3.5 : 5, class: "ldot" })); ends.push([pts.at(-1)[1], late]); });
    if (!thin) { ends.sort((a, b) => b[0] - a[0]); let last = -99; ends.forEach(([v, late]) => { let y = Math.max(Y(v) + 4, last + 14); last = y; el(s, "text", { x: W - Rr + 10, y }, late === "0" ? "felt at once" : `over ${late} months`); }); }
    const most = Math.max(...["0", "3", "6", "12", "24"].flatMap((l) => ["25", "50", "75", "100"].map((q) => R.strength[`${driver}, ${l}, ${q}`].median)));
    const hits = Math.max(...["0", "3", "6", "12", "24"].flatMap((l) => ["25", "50", "75", "100"].map((q) => R.strength[`${driver}, ${l}, ${q}`].as_many)));
    $("strong-says").textContent = `${driver === "rain" ? "Rain" : "Water deficit"}: the middle forest reaches ${f(most, 1)} of 100 at the most, whatever the strength and the delay. The real count turns up in ${f(hits, 1)} of 100 forests at the most.`;
  }
  buttons($("driver"), [["rain", "rain"], ["deficit", "water deficit"]], driver, (k) => { driver = k; strong(); });
  dry(); strong();

  // ---------- the satellites ----------
  function sats() {
    const thin = narrow(), W = thin ? 390 : 1000, H = 420, L = 44, Rr = 12, s = svgIn($("sats"), W, H, "Satellites joined, quick swings and memory, in windows of five years"), rows = R.swings.rows, X = (k) => L + k / 252 * (W - L - Rr), n = R.number;
    const panel = (y0, h, lo, hi, ticks, title, draw) => { const Y = (v) => y0 + 20 + (hi - v) / (hi - lo) * (h - 26); ticks.forEach((v) => { el(s, "line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: "grid" }); el(s, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, minus(String(v))); }); el(s, "text", { x: L, y: y0 + 11, class: "strong" }, title); draw(Y); };
    panel(0, 125, 0, 4, [0, 2, 4], "satellites joined, mean of each five years", (Y) => el(s, "path", { d: path(rows.map((r) => [X(r[0]), Y(r[3])])), class: "satline" }));
    panel(130, 125, 0, 700, [0, 300, 600], "quick swings, gone within a month (variance, millionths)", (Y) => el(s, "path", { d: path(rows.map((r) => [X(r[0]), Y(r[1] - r[2])])), class: "satline dash" }));
    panel(260, 130, -0.1, 0.25, [-0.1, 0, 0.1, 0.2], "memory", (Y) => el(s, "path", { d: path(D.curve.map((v, i) => [X(i), Y(v)])), class: "own" }));
    for (let y = 1996; y <= 2016; y += thin ? 5 : 2) el(s, "text", { x: X(END(y)), y: H - 6, "text-anchor": "middle" }, y);
  }
  sats();
  let w = window.innerWidth; window.addEventListener("resize", () => { if (Math.abs(window.innerWidth - w) > 20) { w = window.innerWidth; all(); dry(); strong(); sats(); } });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", all);
})();
