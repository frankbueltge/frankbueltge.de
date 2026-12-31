// Study 120, the page: other satellites beside the first, all records on one axis, and the visitor who says when a forest is back. Numbers from data120.js; the records themselves from rec120-*.js.
(function () {
  "use strict";
  const D = window.DATA120, R = D.results, D9 = window.DATA119, $ = (id) => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const minus = (s) => s.replace("-", "−"), f = (v, k) => minus((Number(v) + Math.sign(v) * 1e-9).toFixed(k)), r0 = (v) => String(Math.round(v)), put = (id, v) => document.querySelectorAll(`[data-w="${id}"]`).forEach((e) => { e.textContent = v; });
  const el = (parent, tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; parent.appendChild(e); return e; };
  const path = (pts) => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  const narrow = () => window.innerWidth < 760, ink = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const svgIn = (box, W, H, label) => { box.textContent = ""; return el(box, "svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": label }); };
  const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // ---------- numbers in the text ----------
  const C = R.counts, T = R.together, own = (k, i = 0) => Object.values(C[k].spans)[i], shared = (k) => C[k].spans["2007-12 to 2016-12"], B = R.back, SP = R.spells, ST = R.start, back10 = B.how["back in 10"], PW = R.power["TA, 2007-12 to 2023-12"].noise;
  const agree = (k) => f(T[k].middle, 2);
  put("late", r0(back10["years after it was back, half"])); put("missed", r0(100 - back10["called back within 40 years, of 100"])); put("H", B["H, months"]);
  { const w = SP["water, joined"]["then, now"], g = SP["green, both satellites"]["then, now"]; put("sw1", r0(w[0])); put("sw2", r0(w[1])); put("sg1", r0(g[0])); put("sg2", r0(g[1])); put("swc", r0(SP["water, joined"]["calm forests that change as much, of 100"])); }
  put("rTA", agree("green: Terra with Aqua")); put("rstrict", f(Math.max(...Object.values(R.strict).map((q) => q["Terra with Aqua, middle place"])), 2)); put("rWT", agree("water, joined, with green, both satellites")); put("alike", f(R.alike["usual green, over the places"], 2));
  put("rWX", agree("water, joined, with one instrument, 2002 to 2011")); put("rWXa", agree("water, joined, with one instrument in the afternoon, 2002 to 2011"));
  put("pw0", r0(PW["0"]["found, of 100"])); put("pw75", r0(PW["0.75"]["found, of 100"])); put("wsh", r0(shared("W").rise)); put("wshc", r0(shared("W")["calm: as many"]));
  put("x1", r0(own("X1").rise)); put("x2", r0(own("X2").rise)); put("x1a", r0(own("X1 afternoon").rise)); put("x1c", r0(own("X1")["calm: as many"])); put("x2c", r0(own("X2")["calm: as many"])); put("x1ac", r0(own("X1 afternoon")["calm: as many"])); put("x2ac", r0(own("X2 afternoon")["calm: as many"])); put("x2n", C.X2.places.toLocaleString("en-US"));
  put("tac", r0(own("TA")["calm: as few"])); put("aqc", r0(own("A")["calm: as few"]));
  { const y = R.quality.terra.years, usual = [...Array(17)].reduce((a, _, i) => a + y[2003 + i].sun, 0) / 17, z = R.quality.aqua.years, usual2 = [...Array(17)].reduce((a, _, i) => a + z[2003 + i].sun, 0) / 17; put("sun24", r0((y[2024].sun - usual + z[2024].sun - usual2) / 2)); }
  put("rise", f(ST.rise, 2)); put("below", r0(ST["of 100 parts of the rise, below the calm middle at the start"])); put("lowany", f(ST["calm forests that somewhere stand as low, of 100"], 1)); put("highany", f(ST["calm forests that somewhere stand as high, of 100"], 1));
  { const t = B.how.never["stands lower than at the end of 2016, of 100, after 2, 5, 7, 10 years"]; put("turn2", r0(t[0])); put("turn7", r0(t[2])); }
  { const o = R["back-other"]; put("H1", o["0.1"]["H, months"]); put("told1", r0(o["0.1"]["back in 10, called back within 40 years, of 100"])); put("H3", o["0.3"]["H, months"]); put("late3", r0(o["0.3"]["years after it was back, half"])); put("told3", r0(o["0.3"]["back in 10, called back within 40 years, of 100"])); put("told2", r0(back10["called back within 40 years, of 100"])); }
  put("lastn", r0(R.last.terra["2026-11"])); put("lastd", R.last.terra["2026-12"] ? r0(R.last.terra["2026-12"]) : "none"); put("lasta", r0(R.last.aqua["2026-12"]));
  put("wnew", f(own("W")["calm: as many"], 1));
  { const b4 = R.before, ag = R.again, X1 = R.power["X1, 2007-06 to 2011-09, at the published pace"].noise["0"], X2 = R.power["X2, 2017-07 to 2022-12, at the published pace"].noise["0"], to = (a) => `${Math.min(...a)} to ${Math.max(...a)}`;
    put("ag1", to([...ag["0.1"], R["back-other"]["0.1"]["H, months"]])); put("ag2", to([...ag["0.2"], B["H, months"]])); put("Hn1", R["back-other"]["0.1"]["H for those that never return"]); put("drya", f(R.rain["2003 to 2011"]["X1 afternoon"].middle, 2)); put("dryw", f(R.rain["2003 to 2011"].W.middle, 2)); put("calmtold", r0(b4["calm forests called back to the measured level within 40 years, of 100, after 3, 59, 165 months"][1]));
    put("real", f(b4["measured, mean of the windows that end before 2003"], 2)); put("usual", f(b4["calm forests, their usual level"], 2)); put("aslow", f(b4["calm forests as low before 2003, of 100"], 1)); { const u = b4["to the usual level"]; put("Hu", u["0.1"]["H, months"]); put("Huy", ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][Math.round(u["0.1"]["H, months"] / 12)]); put("Hu2", u["0.2"]["H, months"]); [["1", "0.1"], ["2", "0.2"]].forEach(([k, l]) => { put("toldu" + k, r0(u[l]["back in 10, told within 40 years, of 100"])); put("lateu" + k, r0(u[l]["years after it was back, half"])); }); }
    put("px1", r0(X1["found, of 100"])); put("px2", r0(X2["found, of 100"])); put("few75", f(PW["0.75"]["no more than measured, of 100"], 1)); put("few90", r0(PW["0.9"]["no more than measured, of 100"])); }
  put("nightrain", f(R.rain["2003 to 2011"].X1.all["rain, 0"], 2)); put("joinrain", f(R.rain["2003 to 2011"].W.all["rain, 0"], 2));
  put("from05", r0(D9.results.exact.nothing[9])); put("wholeTA", f(T["green: Terra with Aqua"]["the whole forest's mean swings"], 2));
  put("hx1", f(C.X1.memory, 1)); put("hx2", f(C.X2.memory, 1)); put("hw", f(C.W.memory, 1)); put("ht", f(C.T.memory, 2));
  put("rainmost", f(Math.max(...Object.values(R.rain).flatMap((q) => Object.values(q).map((w) => Math.abs(w.middle)))), 2));
  put("lv1", r0(R.levels["stl, slow"].rise)); put("lv2", r0(R.levels.line.rise));
  for (const k of ["P238", "P239", "P240"]) { const c = $("v-" + k); c.textContent = R.verdicts[k] ? "held" : "failed"; c.className = R.verdicts[k] ? "held" : "failed"; }

  // ---------- two records side by side ----------
  const PAIR = { "green-green": { a: "T", b: "A", say: "two satellites on the green", from: [2002, 8], first: [2007, 12], last: [2021, 12], span: "2007-12 to 2021-12", key: "green: Terra with Aqua" },
    "water-green": { a: "W", b: "TA", say: "water and green", from: [2003, 1], first: [2007, 12], last: [2016, 12], span: "2007-12 to 2016-12", key: "water, joined, with green, both satellites" },
    "water-water": { a: "W", b: "X1", say: "water and water", from: [2002, 7], first: [2007, 6], last: [2011, 9], span: "2007-06 to 2011-09", key: "water, joined, with one instrument, 2002 to 2011" } };
  const NAME = { W: "Water, joined", X1: "Water, one instrument", T: "Green, Terra", A: "Green, Aqua", TA: "Green, both satellites" };
  const st = { pair: "green-green", place: -1, read: {}, seed: 7 }, CELLS = D9.cells;
  const ROW = bytes(D9.row), COL = bytes(D9.col), at = (F, y, m) => (y - F[0]) * 12 + m - F[1];
  const r1 = Math.min(...ROW) - 3, r2 = Math.max(...ROW) + 3, c1 = Math.min(...COL, ...D9.basin.filter((b) => b && b.length).map((b) => b[0])) - 1, c2 = Math.max(...COL) + 2, up = D9.lat[1] > 0, spot = new Map(); for (let k = 0; k < CELLS; k++) spot.set(ROW[k] * 256 + COL[k], k);
  const load = (name) => new Promise((ok) => { if (name === "W" || (window.REC120 && window.REC120[name])) return ok(); const s = document.createElement("script"); s.src = `rec120-${name}.js`; s.onload = ok; document.head.appendChild(s); });
  const raw = {};
  function record(name) {                                          // months x, first month F, which place has which row
    if (raw[name]) return raw[name];
    if (name === "W") return (raw.W = { x: new Int8Array(bytes(D9.x).buffer), n: 312, F: [1991, 1], row: Int32Array.from({ length: CELLS }, (_, k) => k) });
    const q = window.REC120[name], p = new Uint16Array(bytes(q.places).buffer), row = new Int32Array(CELLS).fill(-1); p.forEach((k, i) => { row[k] = i; });
    return (raw[name] = { x: new Int8Array(bytes(q.x).buffer), n: q.n, F: q.from, row });
  }
  // memory in windows of 60 months over the pairs of months both read, and Kendall's tau of it with time
  function trend(x, o, n) {
    const M = []; let c = 0, sa = 0, sb = 0, saa = 0, sab = 0;
    const add = (t, s) => { const a = x[o + t], b = x[o + t + 1]; if (a === -128 || b === -128) return; c += s; sa += s * a; sb += s * b; saa += s * a * a; sab += s * a * b; };
    for (let t = 0; t < n - 1; t++) { add(t, 1); if (t >= 59) add(t - 59, -1); if (t >= 58) M.push((sab - sa * sb / c) / (saa - sa * sa / c)); }
    let s = 0; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) s += (M[j] > M[i]) - (M[j] < M[i]);
    return 100 * s / (M.length * (M.length - 1) / 2);
  }
  function alike(a, oa, b, ob, n) {
    let c = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let t = 0; t < n; t++) { const p = a[oa + t], q = b[ob + t]; if (p === -128 || q === -128) continue; c++; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; }
    return (sab - sa * sb / c) / Math.sqrt((saa - sa * sa / c) * (sbb - sb * sb / c));
  }
  function read(key) {
    if (st.read[key]) return st.read[key];
    const q = PAIR[key], A = record(q.a), Z = record(q.b), n = at(q.from, ...q.last) + 1, i = at(A.F, ...q.from), j = at(Z.F, ...q.from), w = at(q.from, ...q.first) - 59;
    const ta = new Float32Array(CELLS).fill(NaN), tb = new Float32Array(CELLS).fill(NaN), r = new Float32Array(CELLS).fill(NaN);
    for (let k = 0; k < CELLS; k++) {
      const a = A.row[k] * A.n + i, b = Z.row[k] * Z.n + j;
      if (A.row[k] >= 0) ta[k] = trend(A.x, a + w, n - w);
      if (Z.row[k] >= 0) tb[k] = trend(Z.x, b + w, n - w);
      if (A.row[k] >= 0 && Z.row[k] >= 0) r[k] = alike(A.x, a, Z.x, b, n);
    }
    const share = (t) => { let c = 0, m = 0; for (const v of t) if (v === v) { m++; c += v > 0; } return 100 * c / m; }, rs = Array.from(r).filter((v) => v === v).sort((x, y) => x - y);
    return (st.read[key] = { ta, tb, r, n, i, j, a: share(ta), b: share(tb), middle: rs[rs.length >> 1], rs });
  }
  function paint(id, tau) {
    const cv = $(id), px = 6; cv.width = (c2 - c1 + 1) * px; cv.height = (r2 - r1 + 1) * px;
    const g = cv.getContext("2d"), S = ["--fall3", "--fall2", "--fall1", "--mid", "--rise1", "--rise2", "--rise3"].map(ink), y = (r) => (up ? r2 - r : r - r1) * px;
    g.fillStyle = ink("--bare"); D9.basin.forEach((b, r) => { if (b && b.length && r >= r1 && r <= r2) g.fillRect((b[0] - c1) * px, y(r), (b[1] - b[0] + 1) * px, px); });
    for (let k = 0; k < CELLS; k++) { const v = tau[k]; if (v !== v) continue; g.fillStyle = S[v === 0 ? 3 : v > 0 ? (v > 60 ? 6 : v > 25 ? 5 : 4) : (v < -60 ? 0 : v < -25 ? 1 : 2)]; g.fillRect((COL[k] - c1) * px, y(ROW[k]), px, px); }
    if (st.place >= 0) { g.strokeStyle = ink("--fg"); g.lineWidth = 3; g.strokeRect((COL[st.place] - c1) * px - 7, y(ROW[st.place]) - 7, px + 14, px + 14); }
  }
  const wet = (k) => k === "W" || k.startsWith("X"), chance = (c, k) => (wet(k) ? `as many or more in ${r0(c["calm: as many"])} of 100 calm forests` : `as few or fewer in ${r0(c["calm: as few"])} of 100 calm forests`);
  function pair() {
    const q = PAIR[st.pair], g = read(st.pair), era = `${MONTH[q.first[1] - 1]} ${q.first[0]} to ${MONTH[q.last[1] - 1]} ${q.last[0]}`;
    if (st.place < 0 || g.r[st.place] !== g.r[st.place]) { let best = 9; for (let k = 0; k < CELLS; k++) { const d = Math.abs(g.r[k] - g.middle); if (d < best) { best = d; st.place = k; } } }
    paint("map-a", g.ta); paint("map-b", g.tb);
    const line = (n, v) => { const c = C[n].spans[q.span]; return `${NAME[n]}: memory rises in <b>${f(v, 0)} of 100</b> places. ${chance(c, n)[0].toUpperCase() + chance(c, n).slice(1)}.`; };
    $("a-says").innerHTML = line(q.a, g.a); $("b-says").innerHTML = line(q.b, g.b);
    // the swings of one place in both records
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 200 : 210, L = 12, Rr = 12, top = 24, Bm = 26, s = svgIn($("place"), W, H, "The swings of one place in both records, month by month"), A = record(q.a), Z = record(q.b), k = st.place;
    const X = (t) => L + t / (g.n - 1) * (W - L - Rr), Y = (v) => top + (3.2 - Math.max(-3.2, Math.min(3.2, v))) / 6.4 * (H - Bm - top);
    el(s, "line", { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), class: "zero" });
    for (let y = q.from[0] + 1; y <= q.last[0]; y += thin ? 4 : 2) { const t = at(q.from, y, 1); el(s, "line", { x1: X(t), x2: X(t), y1: top, y2: H - Bm, class: "grid" }); el(s, "text", { x: X(t), y: H - 8, "text-anchor": "middle" }, y); }
    el(s, "text", { x: L, y: 14, class: "strong" }, "this place's swings, month by month");
    [[A, g.i, "wline"], [Z, g.j, "gline"]].forEach(([rec, from, cls]) => {
      const o = rec.row[k] * rec.n + from, v = []; for (let t = 0; t < g.n; t++) v.push(rec.x[o + t] === -128 ? NaN : rec.x[o + t]);
      const ok = v.filter((z) => z === z), m = ok.reduce((a, b) => a + b, 0) / ok.length, sd = Math.sqrt(ok.reduce((a, b) => a + (b - m) ** 2, 0) / ok.length); let d = "", pen = false;
      v.forEach((z, t) => { if (z !== z) { pen = false; return; } d += (pen ? "L" : "M") + X(t).toFixed(1) + " " + Y((z - m) / sd).toFixed(1); pen = true; }); el(s, "path", { d, class: cls });
    });
    $("place-key").innerHTML = `<span><b class="dot" style="background:var(--fg)"></b>${NAME[q.a]}</span><span><b class="dot" style="background:var(--nothing)"></b>${NAME[q.b]}</span><span>each in its own measure</span>`;
    // how far they agree, in every place
    const lo = -0.6, step = 0.05, N = 32, b = new Array(N).fill(0); g.rs.forEach((v) => { b[Math.max(0, Math.min(N - 1, Math.floor((v - lo) / step + 1e-9)))]++; });
    const H2 = thin ? 170 : 180, s2 = svgIn($("agree"), W, H2, "How far the two records agree, in every place"), X2 = (v) => 16 + (v - lo) / 1.6 * (W - 32), mx = Math.max(...b), top2 = 46, B2 = 34;
    [-0.5, 0, 0.5, 1].forEach((v) => { el(s2, "line", { x1: X2(v), x2: X2(v), y1: top2 - 6, y2: H2 - B2, class: v === 0 ? "zero" : "grid" }); el(s2, "text", { x: X2(v), y: H2 - B2 + 15, "text-anchor": v === 1 ? "end" : "middle" }, v === 1 ? "1, the same" : v === 0 ? "0, nothing shared" : minus(String(v))); });
    b.forEach((c, i) => { if (c) el(s2, "rect", { x: X2(lo + i * step) + 1, width: X2(step) - X2(0) - 2, y: H2 - B2 - c / mx * (H2 - B2 - top2), height: c / mx * (H2 - B2 - top2), class: "bar", rx: 1 }); });
    el(s2, "text", { x: W / 2, y: H2 - 4, "text-anchor": "middle" }, thin ? "agreement of the swings, each place" : "agreement of the two records' swings, one count for each place");
    const here = g.r[k]; el(s2, "line", { x1: X2(here), x2: X2(here), y1: 20, y2: H2 - B2, class: "ownline" }); el(s2, "text", { x: X2(here), y: 13, "text-anchor": "middle", class: "strong" }, `this place, ${f(here, 2)}`);
    const over = g.rs.filter((v) => v > 0.5).length, lat = D9.lat[0] + D9.lat[1] * ROW[k], lon = D9.lon[0] + D9.lon[1] * COL[k];
    $("agree-says").innerHTML = `The middle place: <b>${f(g.middle, 2)}</b>. Above 0.5: ${over === 0 ? "none" : over} of ${g.rs.length.toLocaleString("en-US")} places. The one shown lies at ${f(Math.abs(lat), 1)}° ${lat < 0 ? "south" : "north"}, ${f(Math.abs(lon), 1)}° west. The maps count over windows ending ${era}, the years both have.`;
    $("pair-note").textContent = st.pair === "green-green" ? "The north-east is blank for Terra: its mornings are too cloudy there to count." : st.pair === "water-green" ? "The same places and the same years in both." : "The one instrument is AMSR-E, in its night passes. The one after it ran beside the joined record for less than five years.";
    document.body.dataset.pair = st.pair;
  }
  function choose(k) { st.pair = k; document.body.dataset.pair = ""; const q = PAIR[k]; Promise.all([load(q.a), load(q.b)]).then(() => { if (st.pair === k) pair(); }); }
  const made = Object.keys(PAIR).map((k) => { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = PAIR[k].say; b.setAttribute("aria-pressed", String(k === st.pair)); b.addEventListener("click", () => { made.forEach((m) => m.setAttribute("aria-pressed", String(m === b))); choose(k); }); $("pair").appendChild(b); return b; });
  function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const dice = random(1201);
  $("other").addEventListener("click", () => { const g = st.read[st.pair]; if (!g) return; do st.place = Math.floor(dice() * CELLS); while (g.r[st.place] !== g.r[st.place]); pair(); });
  ["map-a", "map-b"].forEach((id) => $(id).addEventListener("click", (e) => {
    const cv = $(id), g = st.read[st.pair], q = cv.getBoundingClientRect(), x = (e.clientX - q.left) * cv.width / q.width / 6, y = (e.clientY - q.top) * cv.height / q.height / 6, c = Math.floor(x) + c1, r = up ? r2 - Math.floor(y) : Math.floor(y) + r1;
    let best = -1, bd = 40; for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) { const k = spot.get((r + dr) * 256 + c + dc); if (k !== undefined && g && g.r[k] === g.r[k] && dr * dr + dc * dc < bd) { bd = dr * dr + dc * dc; best = k; } }
    if (best >= 0) { st.place = best; pair(); }
  }));

  // ---------- all records on one axis ----------
  function records() {
    const thin = narrow(), W = thin ? 390 : 1000, rows = [["Water, joined", ["W"]], ["Water, one instrument, night", ["X1", "X2"]], ["Water, one instrument, afternoon", ["X1 afternoon", "X2 afternoon"]], ["Green, Terra", ["T"]], ["Green, Aqua", ["A"]], ["Green, both satellites, angles corrected", ["TA"]]];
    const h = thin ? 104 : 96, L = 40, Rr = 14, H = rows.length * h + 26, s = svgIn($("records"), W, H, "The memory of every record against that of its calm forests, 1996 to 2026"), X = (y) => L + (y - 1996) / 31 * (W - L - Rr);
    rows.forEach(([name, keys], i) => {
      const y0 = i * h, Y = (v) => y0 + (thin ? 40 : 26) + (0.16 - v) / 0.32 * (h - (thin ? 46 : 32));
      [-0.1, 0.1].forEach((v) => { el(s, "line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: "grid" }); el(s, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, (v > 0 ? "+" : "") + minus(String(v))); });
      el(s, "rect", { x: X(2023.5), width: X(2025) - X(2023.5), y: Y(0.16), height: Y(-0.16) - Y(0.16), class: "hot" });
      const say = [];
      keys.forEach((k) => {
        const q = D.curves[k], t0 = q.first[0] + (q.first[1] - 1 + 60) / 12, base = q.middle.reduce((a, v) => a + v, 0) / q.middle.length, t = (j) => X(t0 + j / 6), n = q.own.length;
        el(s, "path", { d: path(q.high.map((v, j) => [t(j), Y(v - base)])) + "L" + path(q.low.map((v, j) => [t(j), Y(v - base)]).reverse()).slice(1) + "Z", class: "calm" });
        el(s, "path", { d: path(q.own.map((v, j) => [t(j), Y(v - base)])), class: "own" });
        const L8 = { T: 2021, A: 2023, TA: 2023 }[k]; if (L8) for (let y = L8 + 1; y <= 2026; y++) el(s, "circle", { cx: X(y === 2026 ? 2026.92 : y + 1), cy: Y(R.late[k]["mean memory, five years to the end of"][y] - base), r: 4, class: "after" });
        const c = own(k); say.push(`${keys.length > 1 ? (k.startsWith("X1") ? "to 2011: " : "from 2012: ") : ""}${r0(c.rise)} of 100 rise, ${chance(c, k).replace(" or more", "").replace(" or fewer", "")}`);
      });
      el(s, "line", { x1: L, x2: W - Rr, y1: Y(0), y2: Y(0), class: "zero" });
      el(s, "text", { x: L, y: y0 + 14, class: "strong" }, name);
      if (thin) el(s, "text", { x: L, y: y0 + 28 }, keys.length > 1 ? `${keys.map((k) => r0(own(k).rise)).join(" and ")} of 100 rise; calm, as many in ${keys.map((k) => r0(own(k)["calm: as many"])).join(" and ")}` : say[0]); else el(s, "text", { x: W - Rr, y: y0 + 14, "text-anchor": "end" }, say.join(" · "));
    });
    for (let y = 1996; y <= 2026; y += thin ? 6 : 3) el(s, "text", { x: X(y + 1) > W - 20 ? W - 14 : X(y + 1), y: H - 6, "text-anchor": "middle" }, y);
  }

  // ---------- say when it is back ----------
  const E = D.back.examples, FATE = ["never", "half way in 10", "back in 5", "back in 10", "back in 20"], YEARS = { "half way in 10": 10, "back in 5": 5, "back in 10": 10, "back in 20": 20 }, J = { n: 0, wrong: 0, off: [], ruleWrong: 0, ruleOff: [], ruleNever: 0 };
  const lots = random(Number(new URLSearchParams(location.search).get("lots")) || Date.now()), IDX = (year) => Math.round((year - 1995) * 2);        // the window that ends with this year
  let fate, which, year, said, deck = [];
  function deal() { if (!deck.length) { deck = [...FATE]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(lots() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } } fate = deck.pop(); which = Math.floor(lots() * 24); year = 2016; said = 0; judge(); }
  const ruled = () => (E[fate].called[which] < 0 ? 0 : 2017 + E[fate].called[which] / 12);
  function judge() {
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 290 : 310, L = 40, Rr = 14, B = 28, top = 40, s = svgIn($("judge"), W, H, "Memory of a made forest, year by year"), c = E[fate].curves[which], X = (y) => L + (y - 1996) / 61 * (W - L - Rr), Y = (v) => top + (0.5 - Math.max(-0.15, Math.min(0.5, v))) / 0.65 * (H - B - top), done = said || year >= 2056;
    [-0.1, 0, 0.1, 0.2, 0.3, 0.4].forEach((v) => { el(s, "line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: "grid" }); el(s, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, minus(String(v))); });
    for (let y = 1996; y <= 2056; y += thin ? 20 : 10) el(s, "text", { x: X(y + 1) > W - 18 ? W - 16 : X(y + 1), y: H - 8, "text-anchor": "middle" }, y);
    el(s, "line", { x1: L, x2: W - Rr, y1: Y(E[fate].before[which]), y2: Y(E[fate].before[which]), class: "before" });
    const pts = c.map((v, i) => [X(1996 + i / 2), Y(v)]), last = IDX(year);
    if (done) el(s, "path", { d: path(pts), class: "hid" });
    el(s, "path", { d: path(pts.slice(0, last + 1)), class: "own" });
    const now = said || year; if (!done) el(s, "circle", { cx: pts[last][0], cy: pts[last][1], r: 5, class: "mine last" });
    const words3 = [], flag = (y, cls, text, row) => { el(s, "line", { x1: X(y), x2: X(y), y1: 14 + row * 14, y2: H - B, class: "tick " + cls }); const end = X(y) > W - 130; words3.push([{ x: X(y) + (end ? -5 : 5), y: 12 + row * 14, "text-anchor": end ? "end" : "start", class: "strong flag" }, text]); };
    let words;
    if (!done) words = `End of ${year}. Memory of the last five years: ${f(c[last], 2)}. Before the loss it was ${f(E[fate].before[which], 2)}.`;
    else {
      const back = fate.startsWith("back") ? 2016 + YEARS[fate] : 0, r = ruled(), rule = r ? `The rule says so in ${Math.floor(r - 0.001)}.` : "The rule does not say so within forty years.";
      if (back) flag(back + 1, "t-true", `back, ${back}`, 1); if (said) flag(said + 1, "t-you", `you, ${said}`, 0); if (r) flag(r, "t-rule", `the rule, ${Math.floor(r - 0.001)}`, 2); words3.forEach(([a, text]) => el(s, "text", a, text));
      const truth = back ? `This forest was back at the end of ${back}.` : fate === "never" ? "This forest never came back." : "This forest came back half way until 2026 and stayed there.";
      const verdict = !said ? (back ? "You did not call it." : "Rightly, you did not call it.") : back ? (said < back ? `You said it ${back - said} ${back - said === 1 ? "year" : "years"} too early.` : said === back ? "You said it in the very year." : `You said it ${said - back} ${said - back === 1 ? "year" : "years"} after.`) : "You called it back, and it was not.";
      words = `${truth} ${verdict} ${rule}`;
    }
    $("judge-says").textContent = words; ["step1", "step5", "say"].forEach((id) => { $(id).disabled = !!done; }); document.body.dataset.judge = done ? "done" : "on";
    const late = (a) => (a.length ? `, on average ${f(a.reduce((x, v) => x + v, 0) / a.length, 1)} years late` : "");
    $("tally").innerHTML = J.n ? `Forests judged: ${J.n}. <b>You:</b> called back although it was not, or too early: ${J.wrong}; after it was back: ${J.off.length}${late(J.off)}. <b>The rule:</b> wrongly or too early: ${J.ruleWrong}; after: ${J.ruleOff.length}${late(J.ruleOff)}; back, but never told: ${J.ruleNever}.` : "";
  }
  function count() { J.n++; const back = fate.startsWith("back") ? 2016 + YEARS[fate] : 0; if (said) { if (!back || said < back) J.wrong++; else J.off.push(said - back); }
    const r = ruled(), told = r ? Math.floor(r - 0.001) : 0; if (told && (!back || told < back)) J.ruleWrong++; else if (told) J.ruleOff.push(told - back); else if (back) J.ruleNever++; }
  const on = (k) => { if (said || year >= 2056) return; year = Math.min(2056, year + k); if (year === 2056) count(); judge(); };
  $("step1").addEventListener("click", () => on(1)); $("step5").addEventListener("click", () => on(5)); $("again").addEventListener("click", deal);
  $("say").addEventListener("click", () => { if (said || year >= 2056) return; said = year; count(); judge(); });
  window.JUDGE120 = { now: () => ({ fate, which, year, said }), J, st, read };   // read by verify120.mjs

  // ---------- when the rule says so ----------
  function called() {
    const thin = narrow(), W = thin ? 390 : 1000, H = thin ? 280 : 290, L = 40, Rr = thin ? 14 : 170, low = 42, top = 20, s = svgIn($("called"), W, H, "Of 100 forests, how many the rule has called back, by year"), X = (y) => L + y / 40 * (W - L - Rr), Y = (v) => top + (100 - v) / 100 * (H - low - top);
    [0, 25, 50, 75, 100].forEach((v) => { el(s, "line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: v ? "grid" : "zero" }); el(s, "text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, v); });
    [0, 10, 20, 30, 40].forEach((y) => el(s, "text", { x: X(y), y: H - low + 16, "text-anchor": y === 40 ? "end" : "middle" }, 2016 + y)); el(s, "text", { x: L, y: 12, class: "strong" }, "of 100 forests, called back by the rule"); el(s, "text", { x: (L + W - Rr) / 2, y: H - 6, "text-anchor": "middle" }, "short upright lines: the year in which they were back");
    const ends = [["back in 5", "f-back", "back in 5 years", 1], ["back in 10", "f-back", "back in 10 years", 0.75], ["back in 20", "f-back", "back in 20 years", 0.5], ["half way in 10", "f-half", "half way, then no further", 1], ["never", "f-never", "never back", 1]].map(([k, cls, text, o]) => {
      const v = B0[k]["by year"]; el(s, "path", { d: path(v.map((c, y) => [X(y), Y(c)])), class: cls, "stroke-opacity": o }); if (cls === "f-back") el(s, "line", { x1: X(YEARS[k]), x2: X(YEARS[k]), y1: Y(0), y2: Y(9), class: "tick t-true" }); return [v.at(-1), text, k]; });
    if (!thin) { let last = -99; ends.forEach(([v, text]) => { const y = Math.max(Y(v) + 4, last + 15); last = y; el(s, "text", { x: W - Rr + 10, y, class: "strong" }, text); }); }
    else [["in 5 years", 13, "end", -8], ["in 10 years", 19, "start", 16], ["in 20 years", 29, "start", 16], ["half way; never back: at 0", 40, "end", -8]].forEach(([text, y, anchor, dy], i) => el(s, "text", { x: X(y) + (anchor === "end" ? -4 : 6), y: Y(B0[ends[i][2]]["by year"][y]) + dy, "text-anchor": anchor, class: "strong" }, text));
    const q = back10["called in, years after 2016, 1 in 10, half, 9 in 10"];
    $("called-says").textContent = `Of 100 forests that are back at the end of 2026, the rule has called half by ${2016 + Math.ceil(q[1])}, ${r0(back10["called back within 40 years, of 100"])} by 2056. Of 100 that stopped half way, it wrongly calls ${f(B.how["half way in 10"]["called back within 40 years, of 100"], 1)}; of those that never came back, ${B.how.never["called back within 40 years, of 100"] === 0 ? "none" : f(B.how.never["called back within 40 years, of 100"], 1)}.`;
  }
  const B0 = B.how;
  records(); called(); deal(); choose(st.pair);
  let w = window.innerWidth; window.addEventListener("resize", () => { if (Math.abs(window.innerWidth - w) > 20) { w = window.innerWidth; records(); called(); judge(); if (st.read[st.pair]) pair(); } });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (st.read[st.pair]) pair(); });
})();
