/* Reading 114, state 4 — four kinds of made ocean: the date each is given, and what a reader would meet who read on to 2064.
   No library. The numbers come from data114.js, which build114.py writes from the committed counts. */
(function () {
  "use strict";
  var P = window.DATA114, NS = "http://www.w3.org/2000/svg", KINDS = ["steady", "thinning", "slowing", "tipping"];
  var NAMES = { steady: "stays as it is", thinning: "weakens, and answers a push as before", slowing: "weakens, and answers more slowly", tipping: "tips in 2065" };
  var $ = function (id) { return document.getElementById(id); };
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, cls, anchor) { var t = el("text", { x: x, y: y, "class": cls || "", "text-anchor": anchor || "start" }, parent); t.textContent = s; return t; }
  function fill(id, s) { var e = $(id); if (e) e.textContent = s; }
  function each(cls, s) { document.querySelectorAll("." + cls).forEach(function (e) { e.textContent = s; }); }
  function f1(v) { return v.toFixed(1); }
  function r0(v) { return String(Math.round(v)); }
  function narrow() { return $("lfig").parentNode.clientWidth < 620; }

  /* ---------- 6 · where the dating method leads ---------- */
  var W = P.lean.with_wind, D = P.lean.without_wind, STEEP = "thinning as steeply as the course";
  [["steady", "stay as they are"], ["thinning", "weaken in a straight line as fast as measured, their swings unchanged"], ["slowing", "the same, and answer more slowly the weaker they are"],
   [STEEP, "weaken in a straight line as steeply as the last row, their swings unchanged"], ["tipping", "tip in 2065, on the course of figure 5"]].forEach(function (r) {
    var tr = document.createElement("tr"), h = document.createElement("th");
    tr.setAttribute("data-w", r[0]); h.textContent = r[1]; tr.appendChild(h);
    [["as_published", 0], ["as_published", 1], ["edge_at_6", 1]].forEach(function (q) {
      [W, D].forEach(function (m) { var c = document.createElement("td"); c.className = "num"; c.textContent = f1(m.kinds[r[0]][q[0]][q[1]]); tr.appendChild(c); });
    });
    $("leantable").tBodies[0].appendChild(tr);
  });
  each("s-own", r0(window.DATA113.dates.june_2011.with[0])); each("s-n2", P.records.toLocaleString("en"));
  each("s-tl", r0(W.kinds.tipping.as_published[0])); each("s-ll", r0(W.kinds.thinning.as_published[0])); each("s-nl", r0(W.kinds.steady.as_published[0])); each("s-sl", r0(W.kinds.slowing.as_published[0]));
  each("s-tl2", r0(D.kinds.tipping.as_published[0])); each("s-ll2", r0(D.kinds.thinning.as_published[0]));
  fill("s-pair", r0(W.pairs.thinning)); fill("s-pair2", r0(W.pairs[STEEP])); fill("s-gone", W.kinds.tipping.fallen || "none"); fill("s-gone2", D.kinds.tipping.fallen || "none");
  each("s-had", r0(P.had.with_wind.tipping_as_late)); fill("s-hadp", r0(P.had.with_wind.told_apart_in_pairs)); fill("s-hadp2", r0(P.had.with_wind.told_apart_in_pairs_when_as_steep));

  /* ---------- 8 · if one went on reading ---------- */
  var own = { rule: 1, test: null };                            // at least so many of the seven, or one test alone
  function running(kind) { return P.records - kind.over; }
  function share(kind) {                                        // of the oceans still running, in 100
    if (!running(kind)) return null;
    if (own.test !== null) return kind.each[own.test];
    return 100 * kind.many.slice(own.rule).reduce(function (a, b) { return a + b; }, 0) / running(kind);
  }
  function odds(r) { var a = share(r.kinds.tipping), b = share(r.kinds.slowing); return a + b ? 100 * a / (a + b) : null; }   // tipping, once the alarm has come, if both were as likely before
  function dots(kind) {                                         // a hundred oceans: over, sounding, silent
    var over = Math.round(100 * kind.over / P.records), sound = Math.round((100 - 100 * kind.over / P.records) * (share(kind) || 0) / 100);
    return { over: over, sound: sound, quiet: 100 - over - sound };
  }
  var WORDS = ["", "one", "two", "three", "four", "five", "six", "all seven"];
  function named() { return own.test !== null ? P.tests[own.test] : own.rule === 7 ? "all seven tests sounding" : own.rule === 1 ? "any one of the seven" : "at least " + WORDS[own.rule] + " of the seven"; }
  function drawOn() {
    var s = $("lfig"), thin = narrow(), VW = thin ? 460 : 1000, L = thin ? 8 : 214, R = VW - (thin ? 8 : 16), top = thin ? 26 : 34, rows = P.readings, cw = (R - L) / rows.length;
    var step = thin ? 8 : 11.4, rad = thin ? 2.9 : 4.1, box = 10 * step, rh = box + (thin ? 56 : 40), H = top + 4 * rh + 4;
    s.textContent = ""; s.setAttribute("viewBox", "0 0 " + VW + " " + H);
    rows.forEach(function (r, i) { txt(s, L + cw * i + box / 2, top - 14, (thin ? "" : "March ") + r.year, "head", "middle"); });
    KINDS.forEach(function (k, j) {
      var y0 = top + j * rh + (thin ? 20 : 0), lab = NAMES[k];
      if (thin) txt(s, L, y0 - 8, lab, "row");
      else { var cut = lab.indexOf(", "); txt(s, 14, y0 + 22, cut < 0 ? lab : lab.slice(0, cut + 1), "row"); if (cut > 0) lab.slice(cut + 2).match(/.{1,26}(\s|$)/g).forEach(function (w, i) { txt(s, 14, y0 + 39 + 16 * i, w.trim(), "row2"); }); }
      rows.forEach(function (r, i) {
        var d = dots(r.kinds[k]), x0 = L + cw * i, g = el("g", { "class": "cell", "data-k": k, "data-y": r.year, "data-over": d.over, "data-sound": d.sound, "data-share": running(r.kinds[k]) ? share(r.kinds[k]).toFixed(3) : "" }, s);
        for (var n = 0; n < 100; n++) {
          var what = n < d.sound ? "sounds" : n < d.sound + d.quiet ? "quiet" : "over";
          el("circle", { cx: (x0 + step * (n % 10 + 0.5)).toFixed(1), cy: (y0 + step * (Math.floor(n / 10) + 0.5)).toFixed(1), r: rad, "class": what }, g);
        }
        var up = running(r.kinds[k]), v = share(r.kinds[k]), few = up < 100;
        var t = txt(g, x0, y0 + box + 15, !up ? "all over" : few ? Math.round(up * v / 100) + " of " + up : r0(v), "num");
        if (up) el("tspan", { "class": "of" }, t).textContent = few ? (thin ? " left" : " still running") : thin ? " in 100" : d.over ? " of 100 still running" : " of 100";
      });
    });
    var o = $("lsays"), three = rows.slice(0, 3), list = function (f) { var v = three.map(f); return v[0] + ", " + v[1] + " and " + v[2]; }, of = function (k) { return list(function (r) { return r0(share(r.kinds[k])); }); };
    var worth = three.map(odds), some = worth.filter(function (v) { return v !== null; }), said = some.map(r0);
    o.textContent = "Alarm on " + named() + ", read in March 2024, 2034 and 2044. It sounds in " + of("tipping") + " of 100 oceans that tip and still run, in " + of("slowing") + " that weaken and answer more slowly, in " + of("steady") +
      " with nothing coming. If tipping and mere slowing were equally likely before, the alarm makes the tipping " + (said.length > 1 ? said.slice(0, -1).join(", ") + " and " : "") + said[said.length - 1] + " in 100 likely" + (some.length < 3 ? "; in 2024 it never sounds in either." : ".");
    o.setAttribute("data-odds", worth.map(function (v) { return v === null ? "none" : v.toFixed(3); }).join(" "));
    fill("lkl", own.test !== null ? "one test alone" : named()); $("lk").value = own.rule;
    Array.prototype.forEach.call($("ltests").querySelectorAll("button"), function (e) { e.setAttribute("aria-pressed", own.test === +e.getAttribute("data-i") ? "true" : "false"); });
  }
  P.tests.forEach(function (name, i) {
    var e = document.createElement("button");
    e.type = "button"; e.textContent = name.replace("B14", "2014").replace("B23", "2023, Ben-Yami").replace("DD23", "2023, Ditlevsen"); e.setAttribute("data-i", i); e.setAttribute("aria-pressed", "false");
    e.addEventListener("click", function () { own.test = own.test === i ? null : i; drawOn(); });
    $("ltests").appendChild(e);
  });
  $("lk").addEventListener("input", function () { own.rule = +this.value; own.test = null; drawOn(); });

  var F = P.fell, any = function (r, k) { return 100 * (1 - r.kinds[k].many[0] / running(r.kinds[k])); };
  P.readings.slice(0, 4).forEach(function (r) {
    var y = String(r.year).slice(2);
    KINDS.forEach(function (k) { each("g-" + k + "-" + y, r0(any(r, k))); });
    each("g-over-" + y, r0(100 * r.kinds.tipping.over / P.records)); each("g-pair-" + y, r0(r.pairs.slowing)); each("g-left-" + y, running(r.kinds.tipping));
    each("g-odds-" + y, r0(100 * any(r, "tipping") / (any(r, "tipping") + any(r, "slowing")))); each("g-silent-" + y, r0(100 - any(r, "tipping")));
    each("g-set-" + y, r0(100 * P.studio[r.year].set[0] / P.studio[r.year].set[1])); each("g-still-" + y, r0(100 * P.studio[r.year].still[0] / P.studio[r.year].still[1]));
  });
  KINDS.forEach(function (k) { each("g-first-" + k, r0(P.first[k])); });
  each("g-before", r0(F.with_an_alarm_at_a_reading_before.share)); each("g-half", r0(F.year_quantiles.p50));
  var y44 = P.readings[2], four = own; own = { rule: 4, test: null };   // what a stricter rule is worth, said in the text
  each("g-four-tip", r0(share(y44.kinds.tipping))); each("g-four-slow", r0(share(y44.kinds.slowing))); each("g-four-odds", r0(odds(y44))); own = four;

  [["P220", "The lean survives the repair: of oceans that tip in 2065, made with the record’s own swings, fewer than 20 in 100 get an answer as late as the Atlantic’s, or none.",
    function (v) { return f1(v.share) + " of 100. Before the repair it was " + f1(P.had.with_wind.tipping_as_late) + "."; }],
   ["P221", "Thinning alone does not sound: at each of five readings to 2064 the seven tests sound no more than 5 points more often on oceans that weaken than on steady ones.",
    function (v) { var a = Object.keys(v.points_above_steady).map(function (y) { return v.points_above_steady[y]; }); return "From " + f1(Math.min.apply(null, a)).replace("-", "−") + " to " + f1(Math.max.apply(null, a)).replace("-", "−") + " points above."; }],
   ["P222", "Not before the end is near: in March 2054 the seven sound less than twice as often on oceans that tip as on oceans that only weaken and slow.",
    function (v) { return f1(v.tipping) + " against " + f1(v.slowing) + " of 100, " + v.ratio.toFixed(2) + " times. A weak test: only " + v.left + " of " + P.records.toLocaleString("en") + " tipping oceans still ran, and past 50 of 100 nothing can be twice as many."; }]
  ].forEach(function (p) {
    var v = P.verdicts[p[0]], tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", v.held ? "held" : "failed");
    [p[0], p[1], v.held ? "held" : "failed", p[2](v)].forEach(function (s, i) { var c = document.createElement(i ? "td" : "th"); c.textContent = s; if (i === 2) c.className = v.held ? "held" : "failed"; tr.appendChild(c); });
    $("ptable").appendChild(tr);
  });
  fill("p-held", ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][document.querySelectorAll('#ptable tr[data-held="held"]').length]);
  drawOn();
  var was = narrow();
  window.addEventListener("resize", function () { if (narrow() !== was) { was = narrow(); drawOn(); } });
})();
