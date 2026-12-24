/* Study 111, state 1 — the page's three figures; since state 3 figure 2 can take the wind out (data113.js). No library. Every fixed number comes from data111.js, which
   build111.py writes; the made records of figure 1 are drawn and tested here with ews111.js. */
(function () {
  "use strict";
  var D = window.DATA111, E = window.EWS111, CALM = window.DATA113.calm, NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  var LABEL = {
    "B14 variance": ["Boulton 2014", "variance"], "B14 autocorrelation": ["Boulton 2014", "autocorrelation"],
    "B23 variance": ["Boers 2021, later form", "variance"], "B23 autocorrelation": ["Boers 2021, later form", "autocorrelation"],
    "B23 restoring rate": ["Boers 2021, later form", "restoring rate"],
    "DD23 variance": ["Ditlevsen 2023", "variance"], "DD23 autocorrelation": ["Ditlevsen 2023", "autocorrelation"],
    "B21 variance": ["Boers 2021, first form", "variance"], "B21 autocorrelation": ["Boers 2021, first form", "autocorrelation"],
    "B21 restoring rate": ["Boers 2021, first form", "restoring rate"]
  };
  var SHORT = { "B14": "Boulton", "B23": "Boers", "DD23": "Ditlevsen" };
  var FIRST = ["B21 variance", "B21 autocorrelation", "B21 restoring rate"];
  var WORLDS = ["no_change", "dd23_no_ramp", "dd23_collapse_2065"];
  var COPIES = 199;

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
  function f1(v) { return v.toFixed(1); }
  function signed(v, d) { return (v < 0 ? "−" : "+") + Math.abs(v).toFixed(d); }
  function plain(v, d) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(d); }
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function month(k) { var p = D.months[k].split("-"); return MON[+p[1] - 1] + " " + p[0]; }

  /* ---------- 1 · the lineup ---------- */
  var seed = (function () {
    var m = /[?&]seed=(\d+)/.exec(location.search);
    if (m) return +m[1];
    return window.crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] : Date.now() >>> 0;
  })();
  var R = E.rng(seed), sea = Float64Array.from(D.anomaly);
  var tally = { n: 0, rang: 0, marks: [] };
  var round = null, keeping = false;
  var box = $("lineup");

  function made() { return E.removeCalendarMean(E.autoregression(D.fit.phi, D.fit.sigma2, D.months.length, R)); }
  function test(x) { return E.run(x, { rng: R, copies: COPIES, b14: D.after.b14_threshold }).sounds; }
  function record(rang) { tally.n++; if (rang) tally.rang++; tally.marks.push(rang ? 1 : 0); }

  function panel(x, i) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("data-i", i); b.setAttribute("aria-label", "Record " + (i + 1) + " of 20");
    var w = 240, h = 84, m = 13, s = el("svg", { viewBox: "0 0 " + w + " " + h, "aria-hidden": "true" }, b), p = "";
    el("line", { x1: 0, x2: w, y1: h / 2, y2: h / 2, "class": "z" }, s);
    for (var t = 0; t < x.length; t++) p += (t ? "L" : "M") + (t * w / (x.length - 1)).toFixed(1) + " " + (h / 2 - x[t] * (h / 2 - 2) / m).toFixed(1);
    el("path", { d: p, "class": "r" }, s);
    var c = document.createElement("span"); c.className = "cap"; c.textContent = "record " + (i + 1);
    b.appendChild(c);
    b.addEventListener("click", function () { if (!round.open) reveal(i); });
    return b;
  }
  function newRound() {
    var at = Math.floor(R.u() * 20), recs = [];
    for (var i = 0; i < 20; i++) recs.push(i === at ? sea : made());
    round = { at: at, recs: recs, open: false };
    box.className = ""; box.textContent = "";
    recs.forEach(function (x, i) { box.appendChild(panel(x, i)); });
    $("open").disabled = false;
    $("ask").textContent = "One of these is the ocean. Which?";
    $("ask").removeAttribute("data-rang");
  }
  function names(sounds) {
    var by = {};
    sounds.forEach(function (s, j) { if (s) { var k = E.TESTS[j].split(" "), a = SHORT[k[0]]; (by[a] = by[a] || []).push(k.slice(1).join(" ")); } });
    return Object.keys(by).map(function (a) { return a + ": " + by[a].join(", "); }).join("; ");
  }
  function reveal(pick) {
    round.open = true; box.classList.add("open"); $("open").disabled = true;
    var rang = 0;
    round.recs.forEach(function (x, i) {
      var s = test(x), any = s.some(Boolean), b = box.children[i], cap = b.querySelector(".cap");
      if (i === pick) b.classList.add("picked");
      if (i === round.at) {
        b.classList.add("sea");
        cap.textContent = "The ocean. " + (any ? names(s) : "Silent on all seven.");
        b.setAttribute("data-sea", any ? "sounds" : "silent");
      } else {
        record(any); if (any) { rang++; b.classList.add("rings"); }
        cap.textContent = any ? "Alarm. " + names(s) : "silent";
      }
      b.setAttribute("aria-label", "Record " + (i + 1) + ": " + cap.textContent);
    });
    var lead = pick === null ? "The ocean is record " + (round.at + 1) + ". " : pick === round.at ? "You found the ocean. "
      : "Record " + (pick + 1) + " was made here, with no change coming. The ocean is record " + (round.at + 1) + ". ";
    $("ask").textContent = lead + (box.children[round.at].getAttribute("data-sea") === "silent" ? "It sets off none of the seven tests. " : "It sets off an alarm. ") + "Of the nineteen made records, " +
      (rang === 0 ? "none sets" : rang === 1 ? "one sets" : rang + " set") + " off at least one, and nothing is coming in any of them.";
    $("ask").setAttribute("data-rang", rang);
    showTally();
  }
  function showTally() {
    var e = $("tally"), W = D.worlds.no_change.any_of_seven;
    e.setAttribute("data-n", tally.n); e.setAttribute("data-rang", tally.rang);
    e.textContent = tally.n === 0 ? "" : "Tested here so far: " + tally.n.toLocaleString("en") + " made records with no change coming. " +
      tally.rang.toLocaleString("en") + " (" + Math.round(100 * tally.rang / tally.n) + " %) set off at least one test. In the full count it was " +
      f1(W.share) + " %.";
    var cv = $("strip"), dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var step = 9;
    while (step > 3 && Math.floor((w - 12) / step) * Math.floor((h - 10) / step) < tally.n) step -= 1;
    var cols = Math.floor((w - 12) / step), room = cols * Math.floor((h - 10) / step), from = Math.max(0, tally.n - room);
    var on = css.getPropertyValue("--alarm"), off = css.getPropertyValue("--line");
    for (var i = from; i < tally.n; i++) {
      var q = i - from;
      g.fillStyle = tally.marks[i] ? on : off;
      g.fillRect(6 + (q % cols) * step, 5 + Math.floor(q / cols) * step, step - 1.6, step - 1.6);
    }
  }
  function keep() {
    if (!keeping) return;
    var t = performance.now();
    do { record(test(made()).some(Boolean)); } while (performance.now() - t < 30 && tally.n < 5000);
    showTally();
    if (tally.n >= 5000) return stop();
    setTimeout(keep, 0);
  }
  function stop() { keeping = false; $("keep").setAttribute("aria-pressed", "false"); $("keep").textContent = "Keep testing made records"; }
  $("open").addEventListener("click", function () { reveal(null); });
  $("again").addEventListener("click", newRound);
  $("keep").addEventListener("click", function () {
    if (keeping) return stop();
    keeping = true; this.setAttribute("aria-pressed", "true"); this.textContent = "Stop"; keep();
  });
  var was = null;
  window.addEventListener("resize", function () { showTally(); if (narrow() !== was) { was = narrow(); drawOcean(); drawRates(); } });

  /* ---------- 2 · the ocean's record under each test ---------- */
  var state = { test: "B14 variance", pos: null, calm: false };
  var WIN = { B14: D.settings.b14_window, B23: D.settings.b21_window, DD23: D.settings.dd_window };
  var svg = $("ocean"), n = D.months.length, L = 60, RR = 18, W = 1000;
  function narrow() { return $("ocean").parentNode.clientWidth < 620; }
  function X(k) { return L + (W - L - RR) * k / n; }                    // k = months since April 2004

  function drawOcean() {
    var t = (state.calm ? CALM : D).tests[state.test], fam = state.test.split(" ")[0], w = WIN[fam], c = t.curve, last = c.length - 1;
    if (state.pos === null || state.pos > last) state.pos = last;
    var pos = state.pos;
    svg.textContent = "";
    W = narrow() ? 460 : 1000; L = narrow() ? 34 : 60;
    svg.setAttribute("viewBox", "0 0 " + W + " 470");
    var A = { t: 34, b: 214 }, B = { t: 272, b: 430 };
    function Y(v) { return A.b - (A.b - A.t) * (v - 5) / 22; }
    [5, 10, 15, 20, 25].forEach(function (v) {
      el("line", { x1: L, x2: W - RR, y1: Y(v), y2: Y(v), "class": "grid" }, svg); txt(svg, L - 7, Y(v) + 4, v, "", "end");
    });
    txt(svg, L, 18, "Strength of the overturning at 26.5° N, Sv", "head");
    el("rect", { x: X(pos), y: A.t, width: X(pos + w) - X(pos), height: A.b - A.t, "class": "win" }, svg);
    [pos, pos + w].forEach(function (k) { el("line", { x1: X(k), x2: X(k), y1: A.t, y2: A.b, "class": "winb" }, svg); });
    el("path", { d: (state.calm ? CALM : D).moc.map(function (v, k) { return (k ? "L" : "M") + X(k + 0.5).toFixed(1) + " " + Y(v).toFixed(1); }).join(""), "class": "raw" }, svg);
    for (var y = 2005; y <= 2024; y += 1) {
      var k = (y - 2004) * 12 - 3;
      if (y % 5 === 0) { txt(svg, X(k), A.b + 17, y, "", "middle"); txt(svg, X(k), B.b + 17, y, "", "middle"); }
      el("line", { x1: X(k), x2: X(k), y1: A.b, y2: A.b + (y % 5 ? 3 : 5), "class": "grid" }, svg);
    }
    // the indicator, drawn at the window's middle
    var lo = Math.min.apply(null, c), hi = Math.max.apply(null, c);
    if (fam === "DD23") { lo = Math.min(lo, t.baseline); hi = Math.max(hi, t.edge); }
    var pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    function Z(v) { return B.b - (B.b - B.t) * (v - lo) / (hi - lo); }
    var unit = /variance/.test(state.test) ? ", Sv²" : /restoring/.test(state.test) ? ", per month" : "";
    var nm = LABEL[state.test][1];
    txt(svg, L, B.t - 14, nm.charAt(0).toUpperCase() + nm.slice(1) + " inside the window" + unit + (narrow() ? "" : ", drawn at the window's middle"), "head");
    var span = hi - lo, st = [0.05, 0.1, 0.2, 0.5, 1, 2, 5].filter(function (s) { return span / s <= 6; })[0] || 5;
    for (var v = Math.ceil(lo / st) * st; v <= hi; v += st) {
      el("line", { x1: L, x2: W - RR, y1: Z(v), y2: Z(v), "class": "grid" }, svg);
      txt(svg, L - 7, Z(v) + 4, plain(v, st < 0.1 ? 2 : st < 1 ? 1 : 0), "", "end");
    }
    if (fam === "DD23") {
      el("rect", { x: L, width: W - L - RR, y: Z(t.edge), height: Z(t.baseline) - Z(t.edge), "class": "bandr" }, svg);
      el("line", { x1: L, x2: W - RR, y1: Z(t.edge), y2: Z(t.edge), "class": "edge" }, svg);
      txt(svg, W - RR - 4, Z(t.edge) - 5, "alarm above this line", "edget", "end");
      txt(svg, W - RR - 4, Z(t.baseline) + 14, "level of the first " + D.settings.dd_baseline + " months", "", "end");
    }
    el("path", { d: c.map(function (v, k) { return (k ? "L" : "M") + X(k + w / 2).toFixed(1) + " " + Z(v).toFixed(1); }).join(""), "class": "ind" }, svg);
    el("circle", { cx: X(pos + w / 2), cy: Z(c[pos]), r: 6, "class": "dot" }, svg);
    var sl = $("pos"); sl.max = last; sl.value = pos;
    $("poslab").textContent = month(pos) + " to " + month(pos + w - 1) + ": " + plain(c[pos], 2);
    var s = $("says");
    s.setAttribute("data-test", state.test); s.setAttribute("data-sounds", t.sounds ? "yes" : "no"); s.setAttribute("data-calm", state.calm ? "yes" : "no");
    s.textContent = LABEL[state.test].join(", ") + (state.calm ? ", without the wind’s push: " : ": ") + (t.sounds ? "alarm" : "silent") + ". From the first window to the last it goes from " +
      plain(c[0], 2) + " to " + plain(c[last], 2) + ". " + verdict(t);
  }
  function verdict(t) {
    return "p" in t ? "A record with no change coming climbs at least as much in " + chance(t.p) + "."
      : "The last window stands " + Math.abs(t.in_standard_errors).toFixed(1) + " standard errors " + (t.in_standard_errors < 0 ? "below" : "above") +
        " the first " + D.settings.dd_baseline + " months; an alarm needs 2 above.";
  }
  function chance(p) { return p > 0.995 ? "nearly every case" : Math.round(100 * p) + " of 100 cases"; }
  E.TESTS.forEach(function (k, i) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = LABEL[k].join(" · ").replace(", later form", "");
    b.setAttribute("data-k", k); b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    b.addEventListener("click", function () {
      state.test = k; state.pos = null;
      $("testpick").querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      drawOcean();
    });
    $("testpick").appendChild(b);
    var t = D.tests[k], tr = document.createElement("tr"), last = t.curve.length - 1;
    tr.setAttribute("data-k", k); tr.setAttribute("data-sounds", t.sounds ? "yes" : "no");
    [LABEL[k][0], LABEL[k][1], plain(t.curve[0], 2) + " to " + plain(t.curve[last], 2),
      "p" in t ? chance(t.p) : signed(t.in_standard_errors, 1) + " standard errors (alarm above +2)", t.sounds ? "alarm" : "silent", CALM.tests[k].sounds ? "alarm" : "silent"
    ].forEach(function (s) { var d = document.createElement("td"); d.textContent = s; tr.appendChild(d); });
    $("otable").tBodies[0].appendChild(tr);
  });
  $("pos").addEventListener("input", function () { state.pos = +this.value; drawOcean(); });
  $("calm").addEventListener("click", function () { state.calm = !state.calm; this.setAttribute("aria-pressed", state.calm ? "true" : "false"); drawOcean(); });
  fill("w-mean", CALM.wind_mean.toFixed(1));

  /* ---------- 3 · the rates ---------- */
  function drawRates() {
    var s = $("rates"), thin = narrow(), L0 = thin ? 14 : 290, W0 = thin ? 460 : 1000, R0 = thin ? 16 : 30, T0 = thin ? 48 : 40, H = thin ? 56 : 34, max = 40;
    s.textContent = ""; $("rtable").tBodies[0].textContent = "";
    function x(v) { return L0 + (W0 - L0 - R0) * v / max; }
    var rows = E.TESTS.map(function (k) { return [LABEL[k].join(", "), function (w) { return D.worlds[w].tests[k]; }, k]; });
    rows.push(["Any of the seven", function (w) { return D.worlds[w].any_of_seven; }, "any"]);
    FIRST.forEach(function (k) { rows.push([LABEL[k].join(", "), function (w) { return D.worlds[w].tests[k]; }, k]); });
    var bottom = T0 + rows.length * H + 24;
    s.setAttribute("viewBox", "0 0 " + W0 + " " + (bottom + 30));
    [0, 10, 20, 30, 40].forEach(function (v) {
      el("line", { x1: x(v), x2: x(v), y1: T0 - 8, y2: bottom, "class": "grid" }, s); txt(s, x(v), bottom + 18, v, "", "middle");
    });
    txt(s, x(max), thin ? 14 : 18, "of 100 made records, sounding", "hd", "end");
    el("line", { x1: x(5), x2: x(5), y1: T0 - 12, y2: bottom, "class": "nom" }, s);
    txt(s, x(5), thin ? 32 : 22, "5, as promised", "hd", "middle");
    rows.forEach(function (r, i) {
      var y = T0 + i * H + 18 + (i >= 7 ? 10 : 0) + (i >= 8 ? 10 : 0);
      if (thin) y += 12;
      if (i === 7 || i === 8) el("line", { x1: 10, x2: W0 - R0, y1: y - (thin ? 40 : 22), y2: y - (thin ? 40 : 22), "class": "sepr" }, s);
      if (thin) txt(s, W0 - R0, y - 20, r[0], "row", "end"); else txt(s, L0 - 16, y + 4, r[0], "row", "end");
      var tr = document.createElement("tr"), h = document.createElement("th"); h.scope = "row"; h.textContent = r[0]; tr.appendChild(h);
      tr.setAttribute("data-r", r[2]);
      WORLDS.forEach(function (w, j) {
        var q = r[1](w), yy = y + (j - 1) * 8;
        el("line", { x1: x(q.ci95[0]), x2: x(q.ci95[1]), y1: yy, y2: yy, "class": "ci c" + j }, s);
        var c = el("circle", { cx: x(q.share), cy: yy, r: 4.2, "class": "w" + j }, s);
        el("title", {}, c).textContent = r[0] + ": " + f1(q.share) + " of 100 (95 % interval " + f1(q.ci95[0]) + " to " + f1(q.ci95[1]) + ")";
        var d = document.createElement("td"); d.className = "num"; d.textContent = f1(q.share); tr.appendChild(d);
      });
      $("rtable").tBodies[0].appendChild(tr);
    });
  }

  /* ---------- the numbers the text names ---------- */
  var WN = D.worlds, count = E.TESTS.filter(function (k) { return D.tests[k].sounds; }).length;
  var b21 = FIRST.map(function (k) { return Math.round(WN.no_change.tests[k].share); }).sort(function (a, b) { return a - b; });
  fill("a-sound", count === 0 ? "none" : String(count));
  fill("a-any", Math.round(WN.no_change.any_of_seven.share));
  fill("a-ramp", Math.round(WN.dd23_collapse_2065.any_of_seven.share));
  fill("a-flat", Math.round(WN.dd23_no_ramp.any_of_seven.share));
  fill("a-b21", b21[0] + " to " + b21[2]);
  fill("s-n", WN.no_change.records.toLocaleString("en")); fill("s-c", "399");
  fill("r-n", WN.no_change.records.toLocaleString("en"));
  fill("r-any", Math.round(WN.no_change.any_of_seven.share)); fill("r-any2", Math.round(WN.no_change.any_of_seven.share));
  fill("r-strict", f1(Math.max(WN.dd23_collapse_2065.tests["DD23 variance, strict"].share, WN.dd23_collapse_2065.tests["DD23 autocorrelation, strict"].share)));
  fill("m-phi", D.fit.phi[0].toFixed(2));
  fill("m-copies", Math.round(WN.no_change_copies.any_of_seven.share));
  fill("p-b21", D.after.after_the_low.sounding.filter(function (k) { return k.indexOf("B21") === 0; }).length);
  var V = D.verdicts;
  [["P211", "The ocean's record is silent: none of the seven tests sounds on it.",
    (count === 0 ? "None of the seven sounds" : count + " of the seven sound") + ", and every one of them ends lower than it began."],
   ["P212", "One in twenty is not kept: on records with no change coming, at least one of the seven sounds in more than 20 of 100.",
    f1(V.P212.share) + " of 100 (95 % interval " + WN.no_change.any_of_seven.ci95.map(f1).join(" to ") + ")."],
   ["P213", "The record cannot yet tell the two worlds apart: for every test, the share sounding with a collapse set for 2065 is less than twice the share without.",
    "The largest ratio is " + V.P213.ratios[V.P213.highest].toFixed(2) + " (" + LABEL[V.P213.highest].join(", ") + ": " +
      f1(WN.dd23_collapse_2065.tests[V.P213.highest].share) + " against " + f1(WN.dd23_no_ramp.tests[V.P213.highest].share) + ")."]
  ].forEach(function (p) {
    var held = V[p[0]].held, tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", held ? "held" : "failed");
    [p[0], p[1], held ? "held" : "failed", p[2]].forEach(function (s, i) {
      var d = document.createElement(i ? "td" : "th"); d.textContent = s; if (i === 2) d.className = held ? "held" : "failed"; tr.appendChild(d);
    });
    $("ptable").appendChild(tr);
  });

  newRound(); showTally(); drawOcean(); drawRates(); was = narrow();
  window.PAGE111 = { round: function () { return round; }, seed: seed };
})();
