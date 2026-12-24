/* Study 112 — the dates. No library. Fixed numbers come from data112.js (build112.py); since state 3 the list of dates and
   the record without the wind come from data113.js (build113.py). The ocean's own date is worked out here with date112.js. */
(function () {
  "use strict";
  var D = window.DATA112, C = window.DATA113, O = window.DATA111, M = window.DATE112, NS = "http://www.w3.org/2000/svg";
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
  function html(tag, s, parent, cls) { var e = document.createElement(tag); if (s !== null) e.textContent = s; if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function fill(id, s) { var e = $(id); if (e) e.textContent = s; }
  function narrow() { return $("ownfig").parentNode.clientWidth < 620; }
  function pct(v) { return v < 1 && v > 0 ? v.toFixed(1) : String(Math.round(v)); }
  function minus(v, d) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(d); }
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function month(k) { var p = O.months[k].split("-"); return MON[+p[1] - 1] + " " + p[0]; }
  function yr(v) { return isFinite(v) ? String(Math.round(v)) : "none"; }

  /* ---------- 4 · every date ---------- */
  var S = C.statements, picked = "DD25", NOW = 2026 + 357 / 365;
  var BASIS = [["direct", "The measured current itself"], ["stand-in", "A stand-in record, carried forward"], ["models", "Climate models, run ahead"], ["assessment", "Reports that weigh the literature"], ["question", "A question and a bet"]];
  var EVENTS = [["tipping", "A point passed: the current is bound to fall"], ["onset", "The beginning of the fall"], ["state", "A state reached: down to a line, or stopped"], ["forcing", "A level of carbon dioxide reached"], ["none", "Nothing of the kind in the years named"]];
  var DATES = { tipping: "a point passed, after which the fall is bound to come", onset: "the beginning of the fall", state: "a state reached: down to a line, or stopped", forcing: "a level of carbon dioxide reached", none: "nothing of the kind within them" };
  function grouped(list, key) {
    var out = [];
    list.forEach(function (b) { out.push(b[1]); S.forEach(function (s) { if (s[key] === b[0]) out.push(s); }); });
    return out;
  }
  function earliest(s) { return Math.min.apply(null, s.marks.map(function (m) { return m.deadlines ? m.deadlines[0] : m.window ? m.window[0] : m.from || m.around || m.after; })); }
  var ORDERS = {
    "what it was read from": function () { return grouped(BASIS, "basis"); },
    "what its years date": function () { return grouped(EVENTS, "event"); },
    "when it was published": function () { return S.slice().sort(function (a, b) { return a.published < b.published ? -1 : a.published > b.published ? 1 : 0; }); },
    "the earliest year it names": function () { return S.slice().sort(function (a, b) { return earliest(a) - earliest(b); }); }
  };
  var order = "what it was read from";
  function drawDates() {
    var f = $("dfig"), thin = narrow(), W = thin ? 460 : 1000, L = thin ? 12 : 330, R = thin ? 368 : 846, y = thin ? 50 : 46, Y0 = 2020, Y1 = 2200;
    var b1 = thin ? 402 : 912, b2 = thin ? 438 : 968;
    function x(v) { return L + (R - L) * (Math.min(Y1, Math.max(Y0, v)) - Y0) / (Y1 - Y0); }
    f.textContent = "";
    var under = el("g", {}, f), rows = ORDERS[order]();
    rows.forEach(function (s) {
      if (typeof s === "string") { txt(f, 6, y + (thin ? 22 : 20), s, "grp"); y += thin ? 32 : 30; return; }
      var bars = s.marks.filter(function (m) { return m.from; }).length, H = (thin ? 40 : 25) + (bars > 1 ? 11 : 0);
      var g = el("g", { "class": "row" + (s.id === picked ? " on" : ""), tabindex: 0, role: "button", "data-id": s.id,
        "aria-label": s.who + ", " + s.said + ": " + s.term }, f);
      el("rect", { x: 2, y: y, width: W - 4, height: H - 1, rx: 3, "class": "hit" }, g);
      var short = s.who.replace(" and co-authors", " et al.").replace("Ditlevsen and Ditlevsen", "Ditlevsen & Ditlevsen").replace("Smolders, van Westen and Dijkstra", "Smolders et al.").replace("Seidov, Mishonov and Reagan", "Seidov et al.").replace("Rahmstorf and Caesar", "Rahmstorf & Caesar").replace("Public forecasting question", "Forecasting question");
      txt(g, thin ? 10 : 12, y + 16, short + " · " + s.published.slice(0, 4), "who");
      if (s.found_by_the_check) el("tspan", { "class": "new" }, g.querySelector("text")).textContent = "  new";
      if (s.only) el("tspan", { "class": "only" }, g.querySelector("text")).textContent = "  " + s.only;
      var cy = y + (thin ? 29 : 12.5), step = 0;
      s.marks.forEach(function (m) {
        var yy = cy + (m.from ? step : 0) * 11;
        if (m.from) {
          step++;
          var to = m.to === null || m.to === undefined ? Infinity : m.to;
          el("rect", { x: x(m.from), y: yy - 4.5, width: x(to) - x(m.from), height: 9, "class": "bar" }, g);
          el("rect", { x: x(m.from), y: yy - 4.5, width: 2, height: 9, "class": "tip" }, g);
          if (to > Y1) el("path", { d: "M" + R + " " + (yy - 6) + "l8 6l-8 6z", "class": "tip" }, g); else el("rect", { x: x(to) - 2, y: yy - 4.5, width: 2, height: 9, "class": "tip" }, g);
          if (m.open && to <= Y1) el("path", { d: "M" + x(to) + " " + (yy - 6) + "l8 6l-8 6z", "class": "tip" }, g);
          if (to > Y1 && !thin) txt(g, R + 11, yy + 4, isFinite(to) ? to : "∞", "");
          if (m.at) el("circle", { cx: x(m.at), cy: yy, r: 5.2, "class": "pt" }, g);
        } else if (m.around) {
          el("circle", { cx: x(m.around), cy: yy, r: 5.2, "class": "pt" }, g);
        } else if (m.after) {
          el("rect", { x: x(Y0), y: yy - 4, width: x(m.after) - x(Y0), height: 8, "class": "none" }, g);
          if (m.after > Y1) { el("path", { d: "M" + (R + 1) + " " + (yy - 5) + "l7 5l-7 5z", "class": "none" }, g); if (!thin) txt(g, R + 11, yy + 4, m.after, ""); }
          else el("line", { x1: x(m.after), x2: x(m.after), y1: yy - 6, y2: yy + 6, "class": "stop" }, g);
        } else if (m.window) {
          el("line", { x1: x(m.window[0]), x2: x(m.window[1]), y1: yy, y2: yy, "class": "win" }, g);
          m.window.forEach(function (v) { el("line", { x1: x(v), x2: x(v), y1: yy - 6, y2: yy + 6, "class": "bet" }, g); });
        } else m.deadlines.forEach(function (v) { el("line", { x1: x(v), x2: x(v), y1: yy - 6, y2: yy + 6, "class": "bet" }, g); });
      });
      [[b1, s.line], [b2, s.judge]].forEach(function (b) {
        el("rect", { x: b[0] - 6, y: y + (thin ? 6 : 6.5), width: 12, height: 12, "class": b[1] ? "yes" : "no" }, g);
      });
      function pick() { picked = s.id; f.querySelectorAll(".row").forEach(function (r) { r.classList.toggle("on", r.getAttribute("data-id") === picked); }); card(); }
      g.addEventListener("click", pick);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      y += H;
    });
    [2020, 2050, 2100, 2150, 2200].forEach(function (v) {
      el("line", { x1: x(v), x2: x(v), y1: thin ? 44 : 40, y2: y + 2, "class": "grid" }, under);
      txt(f, x(v), thin ? 38 : 34, v, "", v === 2020 ? "start" : v === 2200 ? "end" : "middle"); txt(f, x(v), y + 17, v, "", v === 2020 ? "start" : v === 2200 ? "end" : "middle");
    });
    el("line", { x1: x(NOW), x2: x(NOW), y1: thin ? 44 : 40, y2: y + 2, "class": "now" }, under);
    txt(f, x(NOW), thin ? 20 : 16, "today", "hd", thin ? "start" : "middle");
    if (thin) { txt(f, b1, 38, "low?", "hd", "middle"); txt(f, b2, 38, "who?", "hd", "middle"); }
    else { txt(f, b1, 16, "how low", "hd", "middle"); txt(f, b1, 30, "is down?", "hd", "middle"); txt(f, b2, 16, "who says", "hd", "middle"); txt(f, b2, 30, "so?", "hd", "middle"); }
    f.setAttribute("viewBox", "0 0 " + W + " " + (y + 26));
  }
  function card() {
    var s = S.filter(function (q) { return q.id === picked; })[0], c = $("dcard");
    c.textContent = ""; c.setAttribute("data-id", s.id);
    var p = html("p", null, c); html("b", s.who, p); p.appendChild(document.createTextNode(", " + s.said + ". " + s.term));
    p = html("p", "Read from: " + s.read_from + ". What its years date: " + DATES[s.event] + ". How one would tell: " + (s.told_by || "not said") + ". How far down: " + (s.line || "not said") + ". Who would say so: " + (s.judge || "nobody is named") + ".", c, "src");
    s.quotes.forEach(function (q) { html("blockquote", "“" + q.q + "”", c); });
    p = html("p", (s.found_by_the_check ? "Found by the check. " : "") + (s.note ? s.note + " " : ""), c, "src");
    var a = html("a", "The source", p); a.href = s.url;
  }
  Object.keys(ORDERS).forEach(function (k, i) {
    if (!i) html("span", "In order of", $("dsort"), "lab");
    var b = html("button", k, $("dsort")); b.type = "button"; b.setAttribute("aria-pressed", k === order ? "true" : "false");
    b.addEventListener("click", function () {
      order = k; $("dsort").querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); }); drawDates();
    });
  });
  S.forEach(function (s) {
    var tr = html("tr", null, $("dtable").tBodies[0]); tr.setAttribute("data-id", s.id);
    var a = html("a", s.who, html("th", null, tr)); a.href = s.url;
    [s.said, s.term, s.read_from, [s.told_by, s.line].filter(Boolean).join(": ") || "not said", s.judge || "nobody named"].forEach(function (v) { html("td", v, tr); });
  });

  /* ---------- 6 · the ocean's own date ---------- */
  var sea = Float64Array.from(O.anomaly), mend = Float64Array.from(D.mended), mean = O.moc.reduce(function (a, b) { return a + b; }, 0) / O.moc.length;
  var calm = Float64Array.from(C.calm.anomaly), calmMend = Float64Array.from(C.calm.mended);
  var own = { k0: D.method.k0, free: true, level: 6, mended: false, calm: false };
  function work() {
    var x = own.calm ? (own.mended ? calmMend : calm) : own.mended ? mend : sea, b = M.baseline(x, own.k0), top = mean + b.mu;
    var r = own.free ? M.fit(x, own.k0, D.method) : M.given(x, own.k0, top - own.level, D.method);
    r.top = top; r.edge = top - r.below; r.begin = D.method.start + own.k0 / 12; r.x = x;
    return r;
  }
  function drawOwn() {
    var r = work(), s = $("ownfig"), thin = narrow(), W = thin ? 460 : 1000, H = 380, L = thin ? 30 : 52, R = W - (thin ? 12 : 24), T = 74, B = 340, Y0 = 2004, Y1 = 2200;
    function X(v) { return L + (R - L) * (v - Y0) / (Y1 - Y0); }
    function Y(v) { return B - (B - T) * v / 27; }
    s.textContent = ""; s.setAttribute("viewBox", "0 0 " + W + " " + H);
    txt(s, L, 18, thin ? "Strength at 26.5° N, Sv" : "Strength of the overturning at 26.5° N, Sv: measured to March 2024, then the course the method assumes", "head");
    var span = !own.free && isFinite(r.from);
    if (span) el("rect", { x: X(Math.min(Y1, r.from)), y: T, width: Math.max(0, X(Math.min(Y1, r.to)) - X(Math.min(Y1, r.from))), height: B - T, "class": "span" }, s);
    [0, 5, 10, 15, 20, 25].forEach(function (v) { el("line", { x1: L, x2: R, y1: Y(v), y2: Y(v), "class": "grid" }, s); txt(s, L - 6, Y(v) + 4, v, "", "end"); });
    (thin ? [2024, 2100, 2200] : [2004, 2024, 2050, 2100, 2150, 2200]).forEach(function (v) { txt(s, X(v), B + 18, v, "", v === 2200 ? "end" : "middle"); });
    el("path", { d: O.moc.map(function (v, k) { return (k ? "L" : "M") + X(D.method.start + (k + 0.5) / 12).toFixed(1) + " " + Y(own.mended || own.calm ? mean + r.x[k] : v).toFixed(1); }).join(""), "class": "raw" }, s);
    el("line", { x1: X(r.begin), x2: X(r.begin), y1: T - 4, y2: B, "class": "beg" }, s);
    el("path", { d: "M" + (X(r.begin) - 6) + " " + (T - 12) + "h12l-6 9z", "class": "begt" }, s);
    var dated = isFinite(r.year), end = D.method.start + 20, len = dated ? r.year - r.begin : 1;
    function level(t) { return dated ? mean + M.rest(r, t - r.begin, len) : r.top; }
    function path(a, b, n) { var p = ""; for (var i = 0; i <= n; i++) { var t = a + (b - a) * i / n; p += (i ? "L" : "M") + X(t).toFixed(1) + " " + Y(Math.max(0, level(t))).toFixed(1); } return p; }
    el("path", { d: "M" + X(D.method.start) + " " + Y(r.top).toFixed(1) + path(r.begin, end, 20).replace("M", "L"), "class": "rest" }, s);
    var low = r.edge < 0, stop = dated ? Math.min(Y1, r.year) : Y1;
    if (low) for (var t = end; t < stop; t += 0.5) if (level(t) <= 0) stop = t;
    el("path", { d: path(end, stop, 160), "class": "fore" }, s);
    txt(s, X(r.begin) + 9, T - 4, "the change begins", "");
    if (!low) { el("line", { x1: L, x2: R, y1: Y(r.edge), y2: Y(r.edge), "class": "edge" }, s); txt(s, L + 6, Y(r.edge) + (r.edge > 1.5 ? 15 : -6), "edge, " + minus(r.edge, 1).replace(".0", "") + " Sv", "edget"); }
    else txt(s, X(2028), B - 8, "↓ the edge lies at " + minus(r.edge, 0) + " Sv, far below this chart", "edget");
    if (dated && r.year <= Y1) { el("line", { x1: X(r.year), x2: X(r.year), y1: T - 6, y2: low ? B : Y(r.edge), "class": "edge" }, s); if (!low) el("circle", { cx: X(r.year), cy: Y(r.edge), r: 6, "class": "end" }, s); }
    var at = dated && r.year <= Y1 ? X(r.year) : R;
    txt(s, Math.min(at + (at > R - 60 ? 0 : 28), R), 60, dated ? (r.year > Y1 ? yr(r.year) + " →" : yr(r.year)) : "no date", "big", at > R - 60 || !dated ? "end" : "middle");
    var o = $("ownsays"), beat = r.gain >= 1.92;
    var say = "The change begins in " + month(own.k0) + "; the edge lies at " + minus(r.edge, own.free ? 0 : 1).replace(".0", "") + " Sv" + (own.free ? ", where the method puts it" : "") + ". " + (dated ? "Date: " + yr(r.year) + ". " : "No date. ");
    if (!own.free && dated) say += !beat ? "Every year from " + yr(r.from) + " on fits nearly as well, and so does no change at all." : "Years from " + yr(r.from) + " to " + (isFinite(r.to) ? yr(r.to) : "never") + " fit nearly as well; no change at all fits clearly worse.";
    else if (dated) say += beat ? "No change at all fits clearly worse (by " + r.gain.toFixed(1) + "; 1.9 is the usual bound)." : "No change at all fits nearly as well (worse by " + r.gain.toFixed(1) + "; 1.9 is the usual bound).";
    o.textContent = say; o.setAttribute("data-year", dated ? r.year.toFixed(2) : "none"); o.setAttribute("data-gain", r.gain.toFixed(3)); o.setAttribute("data-edge", r.edge.toFixed(2)); o.setAttribute("data-from", r.from ? r.from.toFixed(1) : "");
    fill("k0lab", month(own.k0)); fill("edgelab", own.free ? "" : own.level + " Sv");
    $("k0").value = own.k0; $("edge").value = own.level;
    $("e-free").setAttribute("aria-pressed", own.free ? "true" : "false"); $("mend").setAttribute("aria-pressed", own.mended ? "true" : "false"); $("own-calm").setAttribute("aria-pressed", own.calm ? "true" : "false");
  }
  $("k0").addEventListener("input", function () { own.k0 = +this.value; drawOwn(); });
  $("edge").addEventListener("input", function () { own.level = +this.value; own.free = false; drawOwn(); });
  $("e-free").addEventListener("click", function () { own.free = !own.free; drawOwn(); });
  $("mend").addEventListener("click", function () { own.mended = !own.mended; drawOwn(); });
  $("own-calm").addEventListener("click", function () { own.calm = !own.calm; drawOwn(); });
  $("k-reg").addEventListener("click", function () { own.k0 = D.method.k0; own.free = true; own.mended = false; drawOwn(); });
  $("k-best").addEventListener("click", function () { own.k0 = D.beginning_chosen_freely.ocean.k0; own.free = true; own.mended = false; drawOwn(); });

  /* ---------- 7 · dates for made oceans ---------- */
  var ROWS = [
    ["no_change", "d0", "Nothing coming", "the ocean’s own swings, 20 years", false],
    ["sea_slowing", "d0", "Slowing, but towards no edge", "the ocean’s own swings, 20 years", false],
    ["sea_collapse_2065", "d1", "Collapse set for 2065", "the ocean’s own swings, 20 years", true],
    ["dd23_no_ramp", "d2", "Nothing coming", "the 2023 paper’s equation, 20 years", false],
    ["dd23_collapse_2065", "d1", "Collapse set for 2065", "the 2023 paper’s equation, 20 years", true],
    ["collapse_2065_151", "d1", "Collapse set for 2065", "the 2023 paper’s equation, 151 years", true]
  ];
  function hundred(w) {                                        // 100 dots over the decades, "after 2200" and "no date"
    var c = w.decades.concat([w.later_than_2200.sounds, w.no_date.sounds + w.not_datable.sounds]), n = w.records;
    var q = c.map(function (v) { return 100 * v / n; }), out = q.map(Math.floor), left = 100 - out.reduce(function (a, b) { return a + b; }, 0);
    q.map(function (v, i) { return [v - out[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, left).forEach(function (p) { out[p[1]]++; });
    return out;
  }
  function drawMade() {
    var s = $("mfig"), thin = narrow(), W = thin ? 460 : 1000, L = thin ? 10 : 300, bin = thin ? 15 : 25.5, per = thin ? 2 : 3, st = thin ? 7.2 : 8.2, rad = thin ? 2.9 : 3.3;
    var R = L + 18 * bin, b1 = thin ? 296 : 786, b2 = thin ? 382 : 892, cols = thin ? 9 : 10, y = thin ? 40 : 36;
    function x(v) { return L + (v - 2020) / 10 * bin; }
    s.textContent = "";
    [2050, 2100, 2150, 2200].forEach(function (v) { txt(s, x(v), 16, v, "", v === 2200 ? "end" : "middle"); });
    txt(s, b1, 16, "after 2200", "hd"); txt(s, b2, 16, "no date", "hd");
    var marked = false;
    ROWS.forEach(function (r) {
      var h = hundred(D.worlds[r[0]]), tall = Math.max.apply(null, h.slice(0, 18).map(function (c) { return Math.ceil(c / per); }).concat(h.slice(18).map(function (c) { return Math.ceil(c / cols); })));
      var H = Math.max(tall * st + 10, 44), g = el("g", { "data-w": r[0], "data-dots": h.join(" ") }, s);
      if (thin) { txt(g, L, y + 4, r[2], "who").setAttribute("font-weight", "700"); txt(g, L, y + 19, r[3], ""); y += 24; }
      var base = y + H;
      if (!thin) { txt(g, 10, base - 18, r[2], "who").setAttribute("font-weight", "700"); txt(g, 10, base - 3, r[3], ""); }
      [2050, 2100, 2150, 2200].forEach(function (v) { el("line", { x1: x(v), x2: x(v), y1: y + 4, y2: base, "class": "grid" }, g); });
      if (r[4]) { el("line", { x1: x(2065), x2: x(2065), y1: y - 2, y2: base, "class": "truth" }, g); if (!marked && !thin) { marked = true; txt(g, x(2065) + 5, y + 4, "2065", ""); } }
      el("line", { x1: L, x2: R, y1: base, y2: base, "class": "base" }, g); el("line", { x1: b1, x2: b1 + cols * st, y1: base, y2: base, "class": "base" }, g); el("line", { x1: b2, x2: b2 + cols * st, y1: base, y2: base, "class": "base" }, g);
      h.forEach(function (c, i) {
        var n = i < 18 ? per : cols, x0 = i < 18 ? L + i * bin + (bin - (per - 1) * st) / 2 : (i === 18 ? b1 : b2) + st / 2;
        for (var k = 0; k < c; k++) el("circle", { cx: (x0 + (k % n) * st).toFixed(1), cy: (base - st / 2 - 0.5 - Math.floor(k / n) * st).toFixed(1), r: rad, "class": r[1] }, g);
      });
      y = base + (thin ? 26 : 16);
    });
    s.setAttribute("viewBox", "0 0 " + W + " " + y);
  }
  ROWS.concat([["kind_case", "", "Collapse set for 2065, the change beginning in June 2011", "the 2023 paper’s equation, 20 years"], ["no_change_151", "", "Nothing coming", "the 2023 paper’s equation, 151 years"], ["no_change_converted", "", "Nothing coming, in the paper’s own conversion", "the ocean’s own swings, 20 years"]]).forEach(function (r) {
    var w = D.worlds[r[0]], tr = html("tr", null, $("mtable").tBodies[0]); tr.setAttribute("data-w", r[0]);
    html("th", r[2] + ", " + r[3], tr);
    [w.before_2100.share, w.within_ten_years_of_2065.share, w.before_2200.share - w.before_2100.share, w.later_than_2200.share, w.no_date.share + w.not_datable.share].forEach(function (v) { html("td", v.toFixed(1), tr, "num"); });
  });

  /* ---------- the numbers the text names ---------- */
  var W = D.worlds, reg = D.ocean.registered, free = D.beginning_chosen_freely, sweep = {}, moc = O.moc, Q = C.list;
  D.sweep.forEach(function (p) { sweep[p[0]] = p[1]; });
  function avg(a) { return a.reduce(function (p, q) { return p + q; }, 0) / a.length; }
  function word(n) { var t = ["", "ten", "twenty", "thirty", "forty"], u = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]; n = +n; return n < 10 || n > 49 ? String(n) : t[Math.floor(n / 10)] + (n % 10 ? "-" + u[n % 10] : ""); }
  function below(v) { var n = moc.filter(function (m) { return m < v; }).length; return n ? String(n) : "no"; }
  fill("o-six", yr(D.edge.lines["6 Sv"].year)); fill("o-zero", yr(D.edge.lines["0 Sv"].year)); fill("o-slow", free.slowing.best_beginning_before_2100.share.toFixed(0)); fill("mv-e", yr(reg.year)); fill("mv-g", yr(reg.year)); fill("mv-h", yr(D.edge.lines["6 Sv"].year)); fill("mv-f", yr(D.edge.lines["6 Sv"].year));
  fill("m-eq", Math.round(W.dd23_no_ramp.before_2100.share)); fill("m-e21", Math.round(W.dd23_collapse_2065.before_2100.share)); fill("m-e10", Math.round(W.dd23_collapse_2065.within_ten_years_of_2065.share));
  fill("r-one", Math.round(O.worlds.no_change.tests["DD23 variance"].share));
  fill("d-n", word(Q.statements).replace(/^./, function (c) { return c.toUpperCase(); }));
  fill("o-year", yr(reg.year)); fill("o-edge", minus(reg.edge_at, 0)); fill("o-bare", yr(D.ocean.without_penalty.year)); fill("o-early", yr(free.ocean.year));
  
  fill("o-free", free.steady.best_beginning_before_2100.share.toFixed(1)); 
  fill("mv-reg", yr(reg.year)); fill("mv-a", yr(sweep[64])); fill("mv-b", yr(sweep[70])); fill("mv-c", yr(reg.year)); fill("mv-d", yr(D.ocean.without_penalty.year));
  fill("m-n", W.no_change.records.toLocaleString("en")); fill("m-n2", W.collapse_2065_151.records.toLocaleString("en"));
  fill("m-no", pct(W.no_change.before_2100.share)); fill("m-slow", Math.round(W.sea_slowing.before_2100.share)); fill("m-c21", Math.round(W.sea_collapse_2065.before_2100.share)); fill("m-c10", Math.round(W.sea_collapse_2065.within_ten_years_of_2065.share)); fill("m-151", Math.round(D.check.within_published));
  fill("w-sci", Q.science); fill("w-judge", Q.science_naming_a_judge === 0 ? "none" : Q.science_naming_a_judge);
  fill("l-n", moc.length); fill("l-min", Math.min.apply(null, moc).toFixed(1)); fill("l-10", below(10)); fill("l-5", below(5)); fill("l-6", below(6)); fill("l-half", below(avg(moc) / 2));
  fill("h-lo", yr(D.check.ci95[0])); fill("h-hi", yr(D.check.ci95[1])); fill("h-mean", yr(D.check.mean)); fill("h-fall", D.slowing_sv_by_2024.toFixed(1));
  [["P214", "A date where nothing is coming: of 2,000 made records with no change coming, more than 20 in 100 are given a date before 2100.",
    W.no_change.before_2100.share.toFixed(1) + " of 100 (95 % interval " + W.no_change.before_2100.ci95.map(function (v) { return v.toFixed(1); }).join(" to ") + "). The method seldom invents a date this near."],
   ["P215", "The ocean gets none this century: the direct record is given no date before 2100.",
    yr(reg.year) + ", with the change beginning in June 2011 as registered. With the beginning set to August 2009, seen afterwards, " + yr(free.ocean.year) + "."],
   ["P216", "Where the date is true, twenty years do not find it: of 2,000 made records with a collapse set for 2065, fewer than 25 in 100 are given a date within ten years of it.",
    W.dd23_collapse_2065.within_ten_years_of_2065.share.toFixed(1) + " of 100 (95 % interval " + W.dd23_collapse_2065.within_ten_years_of_2065.ci95.map(function (v) { return v.toFixed(1); }).join(" to ") + ")."]
  ].forEach(function (p) {
    var held = D.verdicts[p[0]].held, tr = html("tr", null, $("ptable")); tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", held ? "held" : "failed");
    html("th", p[0], tr); html("td", p[1], tr); html("td", held ? "held" : "failed", tr, held ? "held" : "failed"); html("td", p[2], tr);
  });

  function all() { drawDates(); drawOwn(); drawMade(); }
  all(); card();
  var was = narrow();
  window.addEventListener("resize", function () { if (narrow() !== was) { was = narrow(); all(); } });
  window.PAGE112 = { own: own };
})();
