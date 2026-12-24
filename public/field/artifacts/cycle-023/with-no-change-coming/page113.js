/* Check 113, state 3 — what the check found. No library. Fixed numbers come from data113.js, which build113.py writes;
   the courses of figure 5 are fitted here, as courses113.py does it. */
(function () {
  "use strict";
  var C = window.DATA113, O = window.DATA111, D = window.DATA112, NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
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
  function fill(id, s) { var e = $(id); if (e) e.textContent = s; }
  function each(cls, s) { document.querySelectorAll("." + cls).forEach(function (e) { e.textContent = s; }); }
  function narrow() { return $("cfig").parentNode.clientWidth < 620; }
  function f1(v) { return Math.abs(v).toFixed(1); }
  function yr(v) { return String(Math.round(v)); }
  var N = O.moc.length, START = D.method.start, mean = O.moc.reduce(function (a, b) { return a + b; }, 0) / N;
  var T = O.moc.map(function (v, k) { return START + (k + 0.5) / 12; }), tbar = START + N / 24, mid = T.map(function (t) { return t - tbar; });

  /* ---------- 5 · one slope, three courses ---------- */
  function white(v, phi) { return v.map(function (a, i) { return i ? a - phi * v[i - 1] : Math.sqrt(1 - phi * phi) * a; }); }
  function dot(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  function line(y, phi) {                                       // level and slope, noise that remembers the last month
    var a = white(mid.map(function () { return 1; }), phi), b = white(mid, phi), z = white(y, phi);
    var aa = dot(a, a), ab = dot(a, b), bb = dot(b, b), az = dot(a, z), bz = dot(b, z), d = aa * bb - ab * ab;
    var l = (az * bb - bz * ab) / d, k = (bz * aa - az * ab) / d;
    return { level: l, slope: k, sum: z.reduce(function (s, v, i) { var r = v - l * a[i] - k * b[i]; return s + r * r; }, 0) };
  }
  function shape(y, f, phi) {                                   // the size of one given course
    var a = white(f, phi), z = white(y, phi), k = dot(a, z) / dot(a, a);
    return { k: k, sum: z.reduce(function (s, v, i) { var r = v - k * a[i]; return s + r * r; }, 0) };
  }
  function plainSlope(f) { return dot(mid, f) / dot(mid, mid); }
  var own = { year: 2065, edge: 6, calm: false };
  function work() {
    var c = C.courses[own.calm ? "without_wind" : "all"], x = own.calm ? C.calm.anomaly : O.anomaly, y = x.map(function (v) { return v + mean; });
    var l = line(y, c.slope.memory), root = T.map(function (t) { return Math.sqrt(own.year - t); });
    var s = shape(y.map(function (v) { return v - own.edge; }), root, c.slope.memory);
    return { y: y, line: l, k: s.k, worse: (s.sum - l.sum) / (2 * l.sum / N), per: 10 * s.k * plainSlope(root), measured: c.slope };
  }
  function drawCourses() {
    var r = work(), s = $("cfig"), thin = narrow(), W = thin ? 460 : 1000, H = thin ? 380 : 400, L = thin ? 30 : 52, R = W - (thin ? 12 : 24), top = 40, B = H - 34, Y0 = 2004, Y1 = 2110;
    function X(v) { return L + (R - L) * (v - Y0) / (Y1 - Y0); }
    function Y(v) { return B - (B - top) * v / 27; }
    s.textContent = ""; s.setAttribute("viewBox", "0 0 " + W + " " + H);
    txt(s, L, 18, thin ? "Strength at 26.5° N, Sv" : "Strength of the overturning at 26.5° N, Sv: measured to March 2024, then three ways to carry it on", "head");
    [0, 5, 10, 15, 20, 25].forEach(function (v) { el("line", { x1: L, x2: R, y1: Y(v), y2: Y(v), "class": "grid" }, s); txt(s, L - 6, Y(v) + 4, v, "", "end"); });
    (thin ? [2024, 2050, 2100] : [2004, 2024, 2050, 2075, 2100]).forEach(function (v) { txt(s, X(v), B + 18, v, "", "middle"); });
    el("path", { d: r.y.map(function (v, k) { return (k ? "L" : "M") + X(T[k]).toFixed(1) + " " + Y(v).toFixed(1); }).join(""), "class": "raw" }, s);
    var at = function (t) { return r.line.level + r.line.slope * (t - tbar); }, zero = tbar + r.line.level / 0.5;
    el("path", { d: "M" + X(START) + " " + Y(r.line.level + 0.5 * (tbar - START)) + "L" + X(zero) + " " + Y(0), "class": "steep" }, s);
    el("path", { d: "M" + X(START) + " " + Y(at(START)) + "L" + X(2100) + " " + Y(at(2100)), "class": "straight" }, s);
    el("circle", { cx: X(2100), cy: Y(at(2100)), r: 5, "class": "sdot" }, s);
    el("line", { x1: L, x2: R, y1: Y(own.edge), y2: Y(own.edge), "class": "edge" }, s);
    var d = "", stop = Math.min(own.year, Y1), n = 240;
    for (var i = 0; i <= n; i++) { var u = 1 - Math.pow(1 - i / n, 2), t = START + (own.year - START) * u; if (t > stop) break; d += (d ? "L" : "M") + X(t).toFixed(1) + " " + Y(own.edge + r.k * Math.sqrt(Math.max(0, own.year - t))).toFixed(1); }
    el("path", { d: d, "class": "course" }, s);
    if (own.year <= Y1) {
      el("circle", { cx: X(own.year), cy: Y(own.edge), r: 6.5, "class": "end" }, s);
      txt(s, X(own.year), Y(own.edge) + (own.edge > 2 ? 22 : -14), own.year, "big", own.year > 2100 ? "end" : "middle");
    } else txt(s, R, Y(own.edge) - 8, "tips in " + own.year + " →", "endt", "end");
    txt(s, X(2100), Y(at(2100)) - 11, (thin ? "" : "straight on: ") + f1(at(2100)) + " Sv", "st", "middle");
    txt(s, X(thin ? 2050 : 2045.5), Y(thin ? 1 : 2.6), thin ? "5 Sv in ten years" : "five sverdrups in ten years", "steept", "start");
    if (own.edge > 0) txt(s, L + 6, Y(own.edge) + 14, "edge, " + own.edge + " Sv", "endt");
    var fits = r.worse <= 1.92, o = $("csays"), m = r.measured;
    o.textContent = "Tipping in " + own.year + " at " + own.edge + " Sv: over the measured years this course loses " + f1(r.per) + " Sv in ten years. The record loses " + f1(m.sv_per_decade) +
      " (95 % interval " + f1(m.ci95[1]) + " to " + f1(m.ci95[0]) + "). The course fits it " + (fits ? "as well as the straight line does." : "clearly worse than the straight line does.");
    o.setAttribute("data-worse", r.worse.toFixed(4)); o.setAttribute("data-k", r.k.toFixed(4)); o.setAttribute("data-per", r.per.toFixed(4)); o.setAttribute("data-line", at(2100).toFixed(3)); o.setAttribute("data-fits", fits ? "yes" : "no");
    fill("cyl", own.year); fill("cel", own.edge + " Sv"); $("cy").value = own.year; $("ce").value = own.edge;
    $("cw").setAttribute("aria-pressed", own.calm ? "true" : "false");
  }
  $("cy").addEventListener("input", function () { own.year = +this.value; drawCourses(); });
  $("ce").addEventListener("input", function () { own.edge = +this.value; drawCourses(); });
  $("cw").addEventListener("click", function () { own.calm = !own.calm; drawCourses(); });

  /* ---------- 6 · one winter ---------- */
  function drawWinters() {
    var s = $("wfig"), thin = narrow(), W = thin ? 460 : 1000, H = 250, L = thin ? 40 : 60, R = W - 14, top = 40, B = 206, lo = 2045, hi = 2150;
    var a = C.winters.all, b = C.winters.without_wind, keys = Object.keys(a).filter(function (k) { return k !== "whole record"; });
    function X(i) { return L + (R - L) * (i + 0.5) / keys.length; }
    function Y(v) { return B - (B - top) * (Math.min(hi, v) - lo) / (hi - lo); }
    s.textContent = ""; s.setAttribute("viewBox", "0 0 " + W + " " + H);
    txt(s, L, 18, thin ? "Best-fitting date, one winter left out" : "The date of the best-fitting beginning, with one winter at a time given its usual values", "head");
    [2060, 2080, 2100, 2120, 2140].forEach(function (v) { el("line", { x1: L, x2: R, y1: Y(v), y2: Y(v), "class": "grid" }, s); txt(s, L - 6, Y(v) + 4, v, "", "end"); });
    [[a, "with"], [b, "without"]].forEach(function (q) {
      el("line", { x1: L, x2: R, y1: Y(q[0]["whole record"].best_year), y2: Y(q[0]["whole record"].best_year), "class": "whole " + q[1] }, s);
      keys.forEach(function (k, i) {
        var c = el("circle", { cx: X(i), cy: Y(q[0][k].best_year), r: 5, "class": q[1], "data-w": k, "data-y": q[0][k].best_year }, s);
        el("title", {}, c).textContent = "Without the winter of " + k + (q[1] === "with" ? "" : ", the wind taken out") + ": " + yr(q[0][k].best_year);
      });
    });
    keys.forEach(function (k, i) { if (!(i % (thin ? 5 : 2))) txt(s, X(i), B + 18, k.slice(2).replace("-", "/"), "", "middle"); });
    txt(s, (L + R) / 2, B + 36, "winter, November to April", "", "middle");
  }

  /* ---------- the numbers the text names ---------- */
  var A = C.agreement, Q = C.list, G = C.dates, K = C.courses, M = K.all.made, W = K.without_wind.made, H = C.rates.worlds;
  var tip = K.all.tipping["6"], calm = K.without_wind.tipping["6"];
  each("n-all", Q.statements); each("n-sci", Q.science); each("n-give", Q.science_naming_years); each("n-not", ["none", "one", "two", "three", "four", "five", "six", "seven"][Q.science_only_saying_not_before]);
  each("n-line", Q.name_a_line.length); each("n-new", ["", "", "", "", "", "", "", "", "eight", "nine", "ten"][Q.added.length]);
  each("w-reg", yr(G.june_2011.without[0])); each("w-best", yr(G.best_beginning.without[0])); each("w-six", yr(G.edge_at_6_sv.without.year));
  each("w-from", yr(G.edge_at_6_sv.without.from)); each("w-to", yr(G.edge_at_6_sv.without.to));
  each("s-own", yr(M.as_published.the_ocean)); each("s-tl", Math.round(M.as_published.tipping_2065.as_late_as_the_ocean)); each("s-ll", Math.round(M.as_published.straight_line.as_late_as_the_ocean));
  each("s-nl", Math.round(M.as_published.steady.as_late_as_the_ocean)); fill("s-gone", M.fallen_already || "none"); fill("s-gone2", W.fallen_already || "none");
  fill("s-pair", Math.round(M.as_published.told_apart_in_pairs)); fill("s-pair2", Math.round(M.as_published.told_apart_in_pairs_when_as_steep)); fill("s-n2", M.records.toLocaleString("en"));
  [["steady", "stay as they are"], ["straight_line", "slow in a straight line as fast as measured, towards no edge"], ["straight_line_as_steep", "slow in a straight line as steeply as the next row, towards no edge"], ["tipping_2065", "tip in 2065, on the course of figure 5"]].forEach(function (r) {
    var tr = document.createElement("tr"), h = document.createElement("th");
    tr.setAttribute("data-w", r[0]); h.textContent = r[1]; tr.appendChild(h);
    [["as_published", "as_late_as_the_ocean"], ["as_published", "before_2100"], ["edge_at_6", "before_2100"]].forEach(function (q) {
      [M, W].forEach(function (m) { var c = document.createElement("td"); c.className = "num"; c.textContent = f1(m[q[0]][r[0]][q[1]]); tr.appendChild(c); });
    });
    $("leantable").tBodies[0].appendChild(tr);
  });
  fill("c-65", f1(tip.sv_per_decade_in_2065)); each("c-from", tip.from); fill("c-calm", calm.from + " to " + calm.to); fill("c-2100", f1(K.all.line.at_2100));
  fill("z-years", A.years.same); fill("z-l1", Q.line_among_the_twenty.first); fill("z-l2", Q.line_among_the_twenty.ruled); fill("z-lk", A.line.kappa.toFixed(2)); fill("z-l", A.line.same);
  fill("z-quotes", C.passages_looked_up); fill("z-chap", Math.round(Q.search.chapman)); fill("z-both", Q.search.on_both); fill("z-any", Math.round(H.steady.any_of_seven)); fill("z-left", Math.round(H.steady.first_years_with_their_slope.any_of_seven));
  each("z-strict", Math.round(H.steady.any_with_the_printed_rule_of_2023));
  var push = {}; C.rates.push.forEach(function (p) { push[p.push_in_sd] = p; });
  fill("u-6", Math.round(push[6].right_in_pairs)); fill("u-2", Math.round(push[2].right_in_pairs)); fill("u-own", Math.round(C.rates.the_ocean_s_own_fall.right_in_pairs));
  var left = function (r) { return Object.keys(r).filter(function (k) { return k !== "whole record"; }).map(function (k) { return r[k].best_year; }); }, dry = left(C.winters.without_wind);
  fill("v-09", yr(C.winters.all["2009-10"].best_year)); fill("v-17", yr(C.winters.all["2017-18"].best_year)); fill("v-lo", yr(Math.min.apply(null, dry))); fill("v-hi", yr(Math.max.apply(null, dry)));
  [["P217", "Another reader finds the same blanks: the years agree for at least 18 of 20; no scientific statement was read from the direct record, not even partly; none names who would say that it has come.",
    "Two of its three parts fail. The years agree for " + A.years.same + " of 20. The second reader finds the direct measurement partly in " + A.direct_part.second + ". Nobody is named: " + (A.judges_among_the_scientific_statements || "none") + " of 18."],
   ["P218", "The list may be short, the claim is not: a reader given only the rule finds no scientific statement whose years were read from directly measured transport.",
    "Two were found and confirmed at their sources: McCarthy and co-authors 2025, Rahmstorf and Caesar 2026."],
   ["P219", "The silence is not the wind’s: with the wind’s direct push taken out, none of the seven tests sounds.", "None sounds, in either of two codes."]
  ].forEach(function (p) {
    var held = C.verdicts[p[0]].held, tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", held ? "held" : "failed");
    [p[0], p[1], held ? "held" : "failed", p[2]].forEach(function (v, i) { var c = document.createElement(i ? "td" : "th"); c.textContent = v; if (i === 2) c.className = held ? "held" : "failed"; tr.appendChild(c); });
    $("ptable").appendChild(tr);
  });
  function all() { drawCourses(); drawWinters(); }
  all();
  var was = narrow();
  window.addEventListener("resize", function () { if (narrow() !== was) { was = narrow(); all(); } });
})();
