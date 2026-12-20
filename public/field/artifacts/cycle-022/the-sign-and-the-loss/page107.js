/* Study 107, state 1 — the page's two figures. No library. Every number comes from data107.js and pixels107.js,
   which build107.py writes from NOAA Coral Reef Watch's composites and step 1's warming series. */
(function () {
  "use strict";
  var D = window.DATA107, P = window.PIX107;
  var NS = "http://www.w3.org/2000/svg";
  var THR = { central: 1.2, min: 1.0, max: 1.5 };
  var READINGS = {
    gistemp: { key: "gistemp_vs_1880_1900", label: "one year, GISTEMP (against 1880–1900)" },
    era5: { key: "era5_vs_1850_1900", label: "one year, ERA5 (against 1850–1900)" },
    t20: { key: "gistemp_trailing20", label: "twenty-year mean, GISTEMP (against 1880–1900)" }
  };
  var state = { reading: "gistemp", year: 2016, mode: "year" };

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls || "", "text-anchor": anchor || "start" }, parent);
    t.textContent = s;
    return t;
  }
  function fmt(v, d) { return v.toFixed(d === undefined ? 1 : d); }
  function yearRow(y) { for (var i = 0; i < D.years.length; i++) if (D.years[i].year === y) return D.years[i]; return null; }
  function warm(reading, y) { var s = D.warming[READINGS[reading].key]; return s[String(y)]; }
  function firstCross(reading) {
    var s = D.warming[READINGS[reading].key], best = null;
    Object.keys(s).sort().forEach(function (k) { if (best === null && s[k] >= THR.central) best = +k; });
    return best;
  }

  /* ---------- figure 1: the stress and the warming, year by year ---------- */
  var svg = document.getElementById("fig");
  var W = 1000, H = 430, L = 54, R = 60, T = 30, B = 52;
  var y0 = 1986, y1 = 2026, n = y1 - y0 + 1;
  var bw = (W - L - R) / n;
  function X(y) { return L + (y - y0) * bw; }
  function YS(p) { return T + (H - T - B) * (1 - p / 100); }          // share of reef pixels, 0..100
  function YW(t) { return T + (H - T - B) * (1 - (t - 0) / 2.0); }     // warming, 0..2.0 °C

  function drawFig() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    el("rect", { x: 0, y: 0, width: W, height: H, "class": "bgr" }, svg);
    [0, 25, 50, 75, 100].forEach(function (p) {
      el("line", { x1: L, x2: W - R, y1: YS(p), y2: YS(p), "class": "grid" }, svg);
      txt(svg, L - 6, YS(p) + 3.5, p + " %", "ax", "end");
    });
    [0.5, 1.0, 1.5, 2.0].forEach(function (t) { txt(svg, W - R + 6, YW(t) + 3.5, fmt(t) + " °C", "ax warmtxt"); });
    txt(svg, L - 6, T - 12, "share of reef pixels at bleaching level", "ax", "start");
    txt(svg, W - R + 56, T - 12, "warming", "ax warmtxt", "end");
    // the threshold's range and its central estimate, on the warming axis
    el("rect", { x: L, width: W - L - R, y: YW(THR.max), height: YW(THR.min) - YW(THR.max), "class": "thr" }, svg);
    el("line", { x1: L, x2: W - R, y1: YW(THR.central), y2: YW(THR.central), "class": "thrc" }, svg);
    txt(svg, L + 4, YW(THR.central) - 4, "the reefs' threshold, 1.2 °C (range 1.0–1.5)", "thrt");
    // the two global events NOAA counts
    [[2014.42, 2017.42, "third global event"], [2023, 2025.75, "fourth global event"]].forEach(function (w) {
      el("rect", { x: X(w[0]), width: X(w[1]) - X(w[0]), y: T, height: H - T - B, "class": "ev" }, svg);
      txt(svg, X(w[0]) + 3, T + 11, w[2], "evt");
    });
    // bars
    D.years.forEach(function (r) {
      var g = el("g", { "class": "bar" + (r.year === state.year ? " sel" : "") + (r.partial_to ? " part" : ""),
        tabindex: 0, role: "button", "data-year": r.year,
        "aria-label": r.year + ": " + fmt(r.ge4.share) + " % of reef pixels at bleaching level" }, svg);
      el("rect", { x: X(r.year), y: T, width: bw, height: H - T - B, "class": "hit" }, g);
      el("rect", { x: X(r.year) + 1.5, y: YS(r.ge4.share), width: bw - 3, height: YS(0) - YS(r.ge4.share), "class": "b4" }, g);
      el("rect", { x: X(r.year) + 1.5, y: YS(r.ge8.share), width: bw - 3, height: YS(0) - YS(r.ge8.share), "class": "b8" }, g);
      if ((r.year % 5 === 0 && r.year !== 2025) || r.year === 1986 || r.year === 2026) txt(svg, X(r.year) + bw / 2, H - B + 14, String(r.year) + (r.partial_to ? "*" : ""), "ax", "middle");
      g.addEventListener("click", function () { setYear(r.year); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setYear(r.year); } });
    });
    // the warming line of the chosen reading
    var pts = [];
    for (var y = y0; y <= 2025; y++) { var v = warm(state.reading, y); if (v !== undefined) pts.push([X(y) + bw / 2, YW(v)]); }
    el("polyline", { points: pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "), "class": "wline" }, svg);
    pts.forEach(function (p) { el("circle", { cx: p[0], cy: p[1], r: 2.2, "class": "wdot" }, svg); });
    var fc = firstCross(state.reading);
    if (fc) {
      el("circle", { cx: X(fc) + bw / 2, cy: YW(warm(state.reading, fc)), r: 5, "class": "wcross" }, svg);
    }
    // the marking years
    el("line", { x1: X(2015), x2: X(2018), y1: H - B + 26, y2: H - B + 26, "class": "mark" }, svg);
    txt(svg, X(2015), H - B + 38, "2015–2017: the bleaching that marks the 1.2 °C", "markt");
    txt(svg, X(2026) + bw / 2, H - B + 38, "* to Nov.", "ax", "middle");
    // legend
    var lg = el("g", {}, svg);
    el("rect", { x: L + 4, y: H - B + 22, width: 10, height: 10, "class": "b4" }, lg);
    txt(lg, L + 18, H - B + 31, "≥ 4 °C-weeks", "ax");
    el("rect", { x: L + 104, y: H - B + 22, width: 10, height: 10, "class": "b8" }, lg);
    txt(lg, L + 118, H - B + 31, "≥ 8 °C-weeks", "ax");
    el("line", { x1: L + 214, x2: L + 234, y1: H - B + 27, y2: H - B + 27, "class": "wline" }, lg);
    txt(lg, L + 238, H - B + 31, "warming of the year (reading chosen)", "ax");
    countLine();
  }

  function countLine() {
    var fc = firstCross(state.reading), out = document.getElementById("count");
    var r16 = yearRow(2016);
    var s;
    if (fc) {
      var r = yearRow(fc);
      s = "On " + READINGS[state.reading].label + ", the warming first reaches the reefs' 1.2 °C in " + fc +
        " (" + fmt(warm(state.reading, fc), 2) + " °C). That year " + fmt(r.ge4.share) + " % of the reef pixels were at bleaching level.";
    } else {
      var last = D.warming[READINGS[state.reading].key]["2025"];
      s = "On " + READINGS[state.reading].label + ", the warming has not reached the reefs' 1.2 °C by 2025 (" + fmt(last, 2) +
        " °C). In 2016, the year that set the number, it stood at " + fmt(warm(state.reading, 2016), 2) + " °C, while " +
        fmt(r16.ge4.share) + " % of the reef pixels were at bleaching level.";
    }
    out.textContent = s;
    out.setAttribute("data-first-cross", fc === null ? "none" : String(fc));
  }

  /* ---------- figure 2: the map of reef pixels ---------- */
  var cv = document.getElementById("map"), ctx = cv.getContext("2d");
  var LON0 = -20, LATN = 35, LATS = -36;
  var bits = {};
  function bitset(y) {
    if (!bits[y]) {
      var b = atob(P.bits[String(y)]), a = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      bits[y] = a;
    }
    return bits[y];
  }
  function on(a, i) { return (a[i >> 3] >> (7 - (i & 7))) & 1; }
  var lon = new Float32Array(P.n), lat = new Float32Array(P.n);
  for (var i = 0; i < P.n; i++) { lon[i] = -179.975 + 0.05 * P.col[i]; lat[i] = 89.975 - 0.05 * P.row[i]; }
  function ramp(t) { // 0..1 -> from deep blue through ochre to dark red
    var c = [[44, 74, 140], [86, 150, 170], [214, 176, 84], [196, 92, 48], [120, 24, 32]];
    var s = Math.max(0, Math.min(1, t)) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(s)), f = s - k;
    return "rgb(" + [0, 1, 2].map(function (j) { return Math.round(c[k][j] + f * (c[k + 1][j] - c[k][j])); }).join(",") + ")";
  }
  function drawMap() {
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = Math.round(w * (LATN - LATS) / 360 * 1.6);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var css = getComputedStyle(document.documentElement);
    ctx.fillStyle = css.getPropertyValue("--card"); ctx.fillRect(0, 0, w, h);
    var grey = css.getPropertyValue("--line"), hot = css.getPropertyValue("--hot");
    var sx = w / 360, sy = h / (LATN - LATS), dot = Math.max(1.6, sx * 0.35);
    ctx.strokeStyle = grey; ctx.lineWidth = 0.6;
    [-23.44, 0, 23.44].forEach(function (la) { var yy = (LATN - la) * sy; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke(); });
    var a = state.mode === "year" ? bitset(state.year) : null, cnt = 0;
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < P.n; i++) {
        var lit;
        if (state.mode === "year") lit = on(a, i) === 1;
        else lit = P.first[i] > 0 && P.first[i] <= state.year;
        if ((pass === 0) === lit) continue;
        var x = ((lon[i] - LON0 + 360) % 360) * sx, y = (LATN - lat[i]) * sy;
        ctx.fillStyle = !lit ? grey : (state.mode === "year" ? hot : ramp((P.first[i] - 1986) / (2025 - 1986)));
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
        if (lit) cnt++;
      }
    }
    ctx.fillStyle = css.getPropertyValue("--mute"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
    [["Red Sea", 38, 27], ["Indian Ocean", 73, -14], ["Coral Triangle", 124, 8], ["Great Barrier Reef", 147, -27],
     ["Pacific islands", -170, -24], ["Hawaii", -157, 26], ["Caribbean", -75, 28]].forEach(function (l) {
      var lx = ((l[1] - LON0 + 360) % 360) * sx, ly = (LATN - l[2]) * sy;
      ctx.lineWidth = 3; ctx.strokeStyle = css.getPropertyValue("--card"); ctx.strokeText(l[0], lx, ly); ctx.fillText(l[0], lx, ly);
    });
    var mc = document.getElementById("mapcount");
    var share = 100 * cnt / P.n;
    mc.setAttribute("data-hit", cnt); mc.setAttribute("data-year", state.year); mc.setAttribute("data-mode", state.mode);
    mc.textContent = state.mode === "year"
      ? "In " + state.year + (state.year === 2026 ? " (January to November)" : "") + ", " + cnt.toLocaleString("en") + " of " + P.n.toLocaleString("en") +
        " reef pixels (" + fmt(share) + " %) reached bleaching-level heat stress."
      : "By the end of " + Math.min(state.year, 2025) + ", " + cnt.toLocaleString("en") + " of " + P.n.toLocaleString("en") +
        " reef pixels (" + fmt(share) + " %) had reached bleaching-level heat stress at least once since 1986; colour gives the first year.";
    document.getElementById("yearlab").textContent = String(state.year);
  }

  function setYear(y) {
    state.year = y;
    document.getElementById("yr").value = String(y);
    drawFig(); drawMap();
  }

  document.querySelectorAll("[data-reading]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.reading = b.getAttribute("data-reading");
      document.querySelectorAll("[data-reading]").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      drawFig();
    });
  });
  document.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.mode = b.getAttribute("data-mode");
      document.querySelectorAll("[data-mode]").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      drawMap();
    });
  });
  document.getElementById("yr").addEventListener("input", function (e) { setYear(+e.target.value); });
  window.addEventListener("resize", function () { drawMap(); });

  /* ---------- the numbers the text names, filled from the data ---------- */
  function fill(id, s) { var e = document.getElementById(id); if (e) e.textContent = s; }
  var V = D.verdicts;
  fill("n-pix", P.n.toLocaleString("en"));
  fill("w3", fmt(D.windows["gcbe3_2014-06_to_2017-05"].ge4.share, 1));
  fill("w3c", fmt(D.windows.gcbe3_calendar_2014_to_2017_not_registered.ge4.share, 1));
  fill("w4", fmt(D.windows["gcbe4_2023-01_to_2025-09"].ge4.share, 1));
  fill("w4n", fmt(D.windows["gcbe4_2023-01_to_2026-11"].ge4.share, 1));
  fill("y1998", fmt(yearRow(1998).ge4.share, 1));
  fill("y2010", fmt(yearRow(2010).ge4.share, 1));
  fill("y2016", fmt(yearRow(2016).ge4.share, 1));
  fill("y2024", fmt(yearRow(2024).ge4.share, 1));
  fill("y2026", fmt(yearRow(2026).ge4.share, 1));
  fill("ever", fmt(D.cumulative[D.cumulative.length - 1].ever_ge4, 1));
  fill("g2016", fmt(warm("gistemp", 2016), 2));
  fill("e2016", fmt(warm("era5", 2016), 2));
  fill("t2016", fmt(warm("t20", 2016), 2));
  fill("t2025", fmt(warm("t20", 2025), 2));
  var tb = document.getElementById("ptable");
  [["P199", "The number stands above the warming that set it: in 2015, 2016 and 2017 the year's warming is below 1.2 °C on both readings.",
    V.P199.at_or_above_1p2 + " of 6 values are 1.2 °C or more: " + V.P199.values.filter(function (v) { return v.value >= 1.2; }).map(function (v) { return v.year + " " + (v.reading.indexOf("era5") === 0 ? "ERA5" : "GISTEMP") + " " + fmt(v.value, 2); }).join(", ") + "."],
   ["P200", "NOAA's two shares rebuild from the composites, each within 2 points: 68.2 % (June 2014 to May 2017) and 84.4 % (January 2023 to September 2025).",
    "Fourth event " + fmt(V.P200.gcbe4, 2) + " % (" + (V.P200.gcbe4_diff >= 0 ? "+" : "") + fmt(V.P200.gcbe4_diff, 2) + "); third event " + fmt(V.P200.gcbe3, 2) + " % (" + fmt(V.P200.gcbe3_diff, 2) + ")."],
   ["P201", "The sign showed before the events that set the number: some year before 2014 has bleaching-level stress on a fifth of the reef pixels.",
    V.P201.held ? "Yes: " + V.P201.years_before_2014_ge20.join(", ") + " (" + fmt(yearRow(2010).ge4.share, 1) + " %); 1998 stops at " + fmt(yearRow(1998).ge4.share, 1) + " %." : "No year does."]
  ].forEach(function (p) {
    var held = V[p[0]].held, tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", held ? "held" : "failed");
    tr.innerHTML = "<th scope=row>" + p[0] + "</th><td></td><td class=" + (held ? "held" : "failed") + ">" + (held ? "held" : "failed") + "</td><td></td>";
    tr.children[1].textContent = p[1]; tr.children[3].textContent = p[2];
    tb.appendChild(tr);
  });

  setYear(2016);
})();
