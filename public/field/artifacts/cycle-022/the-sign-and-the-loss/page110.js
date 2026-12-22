/* Reading 110, state 4 — the paper: every figure for the world's loss and the calls that cite it, the nine calls, and the
   sign against the loss within one hot summer. No library. Every number comes from data110.js, which build110.py writes. */
(function () {
  "use strict";
  var K = window.D110, NS = "http://www.w3.org/2000/svg";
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
  function trim(v) { return (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ""); }
  function signed(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2); }
  function word(n) { return ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"][n] || String(n); }
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function day(s) { var p = s.split("-"); return p.length === 1 ? p[0] : +p[2] + " " + MON[+p[1] - 1] + " " + p[0]; }
  function set(id, s) { document.querySelectorAll('[data-k="' + id + '"]').forEach(function (e) { e.textContent = s; }); }
  function press(attr, v) { document.querySelectorAll("button[" + attr + "]").forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute(attr) === String(v))); }); }
  function W(id) { return K.world.filter(function (w) { return w.id === id; })[0]; }
  function call(id) { return K.calls.filter(function (c) { return c.id === id; })[0]; }

  /* ---------- the numbers inside the words ---------- */
  var IN = K.within, M = K.marking, F = {
    "n-calls": word(K.calls.length), "r-line": word(K.rests.line), "r-cause": word(K.rests.cause), "r-coral": word(K.rests.coral),
    "n-fig": word(K.calls.filter(function (c) { return c.loss && c.loss.figure; }).length), "first-call": day(K.calls[0].day),
    "g08": trim(W("G08").lo), "g04": trim(W("G04").lo), "g00": trim(W("G00").lo), "w-max": trim(Math.max.apply(null, K.world.map(function (w) { return w.hi; }))),
    "so21": trim(W("SO21").lo), "ev": trim(W("EV17").lo), "gc-lo": trim(W("GC25").lo), "gc-hi": trim(W("GC25").hi),
    "in-s": word(IN.summers), "in-n": IN.n, "in-rho": signed(IN.rho_within), "in-lo": signed(IN.ci_within[0]), "in-hi": signed(IN.ci_within[1]),
    "one-rho": signed(K.one_step.rho_within), "one-lo": signed(K.one_step.ci_within[0]), "one-hi": signed(K.one_step.ci_within[1]),
    "mk-rho": signed(M.rho), "mk-n": M.n, "ot-rho": signed(M.others_rho), "ot-n": M.others_n, "mk-pairs": M.pairs, "mk-low": word(M.pairs_as_low), "ag-same": word(K.agreement.same), "ag-n": word(K.agreement.n)
  };
  Object.keys(F).forEach(function (k) { set(k, String(F[k])); });
  window.D110_KEYS = F;   // so that the verifier of study 109 can leave these to verify110.mjs

  /* ---------- every figure for the world's reefs, on one scale ---------- */
  var wl = document.getElementById("wlfig"), box = document.getElementById("wlbox"), st = { c: "GTP25", w: null };
  var GROUP = { reefs: "Reefs lost (the threshold's own unit)", coral: "Coral cover lost", event: "The bleaching that set the threshold: reefs where over a tenth of the corals died" };
  function drawWL() {
    while (wl.firstChild) wl.removeChild(wl.firstChild);
    var w = Math.max(330, Math.min(1040, wl.parentNode.clientWidth)), small = w < 640, L = small ? 12 : 292, R = small ? 16 : 26, T = 46, rowH = small ? 46 : 34;
    var rows = [], y = T;
    ["reefs", "coral", "event"].forEach(function (u) {
      rows.push({ head: small && u === "event" ? "The bleaching that set the threshold" : GROUP[u], y: y + 14 }); y += 28;
      K.world.filter(function (d) { return d.unit === u; }).forEach(function (d) { rows.push({ d: d, y: y + rowH / 2 }); y += rowH; });
      y += 8;
    });
    var H = y + 26;
    wl.setAttribute("viewBox", "0 0 " + w + " " + H); wl.setAttribute("width", w); wl.setAttribute("height", H);
    var X = function (p) { return L + p / 100 * (w - L - R); };
    [0, 25, 50, 75, 100].forEach(function (p) { el("line", { x1: X(p), x2: X(p), y1: T - 6, y2: H - 24, "class": "grid" }, wl); txt(wl, X(p), H - 8, p + " %", "", p === 100 ? "end" : p === 0 && small ? "start" : "middle"); });
    el("line", { x1: X(90), x2: X(90), y1: T - 16, y2: H - 24, "class": "def" }, wl);
    txt(wl, X(90) + (small ? 6 : 4), T - 32 + 12, small ? "90 %: the defined loss" : "90 %: the loss the threshold is defined by", "deft", "end");
    rows.forEach(function (r) {
      if (r.head) { txt(wl, small ? L : 10, r.y, r.head, "grp"); return; }
      var d = r.d, cited = d.cited.indexOf(st.c) >= 0, on = st.w ? st.w === d.id : cited, yy = small ? r.y + 10 : r.y;
      var g = el("g", { "class": "wl m-" + d.made + (on ? " on" : ""), tabindex: 0, role: "button", "data-w": d.id, "data-lo": d.lo, "data-hi": d.hi, "data-made": d.made,
        "aria-label": d.name + ", " + d.span + ": " + (d.lo === d.hi ? trim(d.lo) : trim(d.lo) + " to " + trim(d.hi)) + " per cent" }, wl);
      el("rect", { x: 2, y: r.y - rowH / 2 + 1, width: w - 4, height: rowH - 2, rx: 4, "class": "hit" }, g);
      if (small) { txt(g, L, r.y - 8, d.name + " · " + d.span, "nm"); } else { txt(g, 10, yy + 4, d.name, "nm"); txt(g, L - 12, yy + 4, d.span, "sp", "end"); }
      el("line", { x1: X(0), x2: X(d.lo), y1: yy, y2: yy, "class": "stem" }, g);
      if (d.hi > d.lo) el("rect", { x: X(d.lo), y: yy - 5, width: X(d.hi) - X(d.lo), height: 10, rx: 5, "class": "mk" }, g);
      else if (d.made === "opinion") el("rect", { x: X(d.lo) - 5.5, y: yy - 5.5, width: 11, height: 11, transform: "rotate(45 " + X(d.lo) + " " + yy + ")", "class": "mk" }, g);
      else el("circle", { cx: X(d.lo), cy: yy, r: 6, "class": "mk" }, g);
      var lab = d.id === "IP19" || d.id === "ED21" ? "half" : d.lo === d.hi ? trim(d.lo) + " %" : trim(d.lo) + "–" + trim(d.hi) + " %";
      var t = txt(g, X(d.hi) + 13, yy + 4, lab, "val");
      if (d.cited.length) { var s = el("tspan", { "class": "cit", dx: 8 }, t); s.textContent = small ? "cited" : "cited by the call of " + call(d.cited[0]).day.slice(0, 4) + (d.cited[0] === "PK25" ? " (Feb)" : d.cited[0] === "GTP25" ? " (Oct)" : ""); }
      function go() { st.w = d.id; st.c = null; press("data-call", "-"); drawWL(); say(); }
      g.addEventListener("click", go);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); var n = wl.querySelector('[data-w="' + d.id + '"]'); if (n) n.focus(); } });
    });
  }
  function say() {
    box.innerHTML = "<p class=rh></p><p></p>";
    var h = box.children[0], p = box.children[1];
    box.setAttribute("data-show", st.w || st.c);
    if (st.w) { var d = W(st.w); h.textContent = d.name + ", " + d.span; p.textContent = d.says; return; }
    if (st.c === "none") {
      h.textContent = "The other six calls cite no figure for the world";
      p.textContent = K.calls.filter(function (c) { return !(c.loss && c.loss.figure); }).map(function (c) { return c.day.slice(0, 4) + ", " + c.said; }).join("; ") + ". Three of them say in words that most or much is gone; none names a count.";
      return;
    }
    var c = call(st.c), to = K.world.filter(function (w) { return w.cited.indexOf(st.c) >= 0; });
    h.textContent = day(c.day) + ", " + c.who + ": the reefs' threshold “" + c.said + "”";
    if (st.c === "VE09") h.textContent = day(c.day) + ", " + c.who + ": most reefs “" + c.said + "”";
    p.textContent = (st.c === "GTP25" ? "It states half of the world's live coral lost “over the last 50 years” and credits two works. " : st.c === "PK25" ? "It states about half of the world's live coral lost, after one assessment. " : "It states 19 % of the world's reefs lost, after one report. ") +
      to.map(function (w) { return w.name + " (" + w.span + "): " + w.says; }).join(" ");
  }
  document.querySelectorAll("button[data-call]").forEach(function (b) { b.addEventListener("click", function () { st.c = b.getAttribute("data-call"); st.w = null; press("data-call", st.c); drawWL(); say(); }); });

  /* ---------- the nine calls ---------- */
  var tb = document.getElementById("calls9"), GR = { line: "a line", cause: "a cause", coral: "the coral" };
  K.calls.forEach(function (c) {
    var tr = document.createElement("tr"), l = c.loss;
    tr.setAttribute("data-call9", c.id); tr.setAttribute("data-rests", c.rests); tr.setAttribute("data-fig", l && l.figure ? l.figure : "");
    tr.innerHTML = "<th scope=row></th><td></td><td></td><td></td>";
    tr.children[0].textContent = day(c.day); tr.children[1].innerHTML = "<b></b><br><span></span>";
    tr.children[1].children[0].textContent = c.said; tr.children[1].children[2].textContent = c.who;
    tr.children[2].textContent = GR[c.rests] + ": " + c.of;
    tr.children[3].textContent = !l ? "none stated" : l.figure ? "about ".slice(0, l.figure === 50 ? 6 : 0) + l.figure + " % of the " + l.unit + (l.start ? ", over " + (l.start.indexOf("fifty") === 0 ? "the last 50 years" : l.start) : "") + " (" + l.credits + ")" : "in words: “" + l.words + "”";
    tb.appendChild(tr);
  });
  var er = document.getElementById("earlier");
  K.earlier.forEach(function (e) {
    var li = document.createElement("li"); li.textContent = day(e.day) + ", " + e.who + ": “" + e.quote + "” Not counted as a call: " + e.why_not + "."; er.appendChild(li);
  });

  /* ---------- sign and loss within one hot summer ---------- */
  var ws = document.getElementById("wsfig"), sy = 2016;
  function drawWS() {
    while (ws.firstChild) ws.removeChild(ws.firstChild);
    var w = Math.max(330, Math.min(1040, ws.parentNode.clientWidth)), small = w < 640, P = IN.per_summer;
    var a = { x: 44, y: 34, w: (small ? w : w * 0.56) - 60, h: 236 }, b = small ? { x: 58, y: 366, w: w - 76, h: 220 } : { x: w * 0.56 + 58, y: 34, w: w * 0.44 - 78, h: 236 }, H = small ? 634 : 322;
    ws.setAttribute("viewBox", "0 0 " + w + " " + H); ws.setAttribute("width", w); ws.setAttribute("height", H);
    var Y = function (v) { return a.y + a.h * (1 - v) / 2; }, X = function (i) { return a.x + 16 + i * (a.w - 32) / (P.length - 1); };
    txt(ws, 4, 14, small ? "rank correlation, sector against sector" : "each hot summer: rank correlation of heat dose and change in coral cover", "");
    el("rect", { x: a.x, width: a.w, y: Y(IN.ci_within[1]), height: Y(IN.ci_within[0]) - Y(IN.ci_within[1]), "class": "ci" }, ws);
    [-1, -0.5, 0, 0.5, 1].forEach(function (v) { el("line", { x1: a.x, x2: a.x + a.w, y1: Y(v), y2: Y(v), "class": v === 0 ? "zero" : "grid" }, ws); txt(ws, a.x - 5, Y(v) + 3.5, v === 0 ? "0" : signed(v).replace(/0$/, "").replace(/\.0$/, ""), "", "end"); });
    el("line", { x1: a.x, x2: a.x + a.w, y1: Y(-0.3), y2: Y(-0.3), "class": "pred" }, ws);
    txt(ws, a.x + 4, Y(-0.3) + 13, small ? "predicted: here or lower" : "predicted, all pooled: here or lower", "predt");
    txt(ws, a.x + 4, a.y + a.h - 6, "hotter sectors lost more ↓", ""); txt(ws, a.x + 4, a.y + 11, "hotter sectors lost less ↑", "");
    P.forEach(function (p, i) {
      var g = el("g", { "class": "sm" + (M.years.indexOf(p.y) >= 0 ? " mark" : "") + (p.y === sy ? " on" : ""), tabindex: 0, role: "button", "data-s": p.y, "data-rho": p.rho, "aria-label": "Summer of " + p.y + ": correlation " + signed(p.rho) + ", " + p.n + " sectors" }, ws);
      el("rect", { x: X(i) - 14, y: a.y, width: 28, height: a.h + 22, "class": "hit" }, g);
      el("line", { x1: X(i), x2: X(i), y1: Y(0), y2: Y(p.rho), "class": "stem" }, g);
      el("circle", { cx: X(i), cy: Y(p.rho), r: p.y === sy ? 7.5 : 5.5, "class": "dt" }, g);
      txt(g, X(i), a.y + a.h + 16, small ? "’" + String(p.y).slice(2) : String(p.y), "", "middle");
      function go() { sy = p.y; press("data-sum", sy); drawWS(); }
      g.addEventListener("click", go);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); var n = ws.querySelector('[data-s="' + p.y + '"]'); if (n) n.focus(); } });
    });
    // the chosen summer, sector by sector
    var R = K.rows.filter(function (r) { return r[1] === sy; }), mx = Math.max(12.5, Math.max.apply(null, R.map(function (r) { return r[2]; }))), lg = Math.log(5) / Math.LN2;
    var BX = function (v) { return b.x + v / mx * b.w; }, BY = function (d) { return b.y + b.h * (0.5 - Math.log(1 + d / 100) / Math.LN2 / (2 * lg)); };
    txt(ws, b.x - (small ? 54 : 48), b.y - 20, "the summer of " + sy + ", each point a sector", "", "start");
    [[-75, "quartered"], [-50, "halved"], [0, "the same"], [100, "doubled"], [300, "× 4"]].forEach(function (t) { el("line", { x1: b.x, x2: b.x + b.w, y1: BY(t[0]), y2: BY(t[0]), "class": t[0] === 0 ? "zero" : "grid" }, ws); txt(ws, b.x - 5, BY(t[0]) + 3.5, t[1], "", "end"); });
    [0, 4, 8, 12].forEach(function (v) { txt(ws, BX(v), b.y + b.h + 16, String(v), "", "middle"); });
    txt(ws, b.x + b.w, b.y + b.h + 33, "mean heat dose, °C-weeks", "", "end");
    R.forEach(function (r) { el("circle", { cx: BX(r[2]), cy: BY(r[3]), r: 5.5, "class": "pt" + (r[3] < 0 ? " down" : ""), "data-c": r[0], "data-dose": r[2], "data-ch": r[3] }, ws); });
    var p = P.filter(function (q) { return q.y === sy; })[0], c = document.getElementById("wscount");
    c.setAttribute("data-s", sy); c.setAttribute("data-rho", p.rho); c.setAttribute("data-n", p.n);
    c.textContent = sy + ": over " + p.n + " sectors the correlation is " + signed(p.rho) + "; coral cover fell in " + p.fell + ". " + (M.years.indexOf(sy) >= 0 ? "One of the two summers of the bleaching that set the threshold." : "");
  }
  document.querySelectorAll("button[data-sum]").forEach(function (b) { b.addEventListener("click", function () { sy = +b.getAttribute("data-sum"); press("data-sum", sy); drawWS(); }); });

  /* ---------- predictions of reading 110 join the table ---------- */
  var V = K.verdicts, pt = document.getElementById("ptable");
  [["P208", "The half is not the last fifty years': at the end of the chain the loss of about half of the world's live coral is dated from a start before 1965 or after 1985."],
   ["P209", "In its own unit the one case falls short too: fewer than 16 of the 17 Galápagos reefs are stated as gone."],
   ["P210", "Within a hot summer the hotter sectors lose more: the pooled within-summer rank correlation of heat dose and cover change is −0.30 or stronger."]
  ].forEach(function (p) {
    var v = V[p[0]], tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", v.verdict);
    tr.innerHTML = "<th scope=row>" + p[0] + "</th><td></td><td class=" + v.verdict + ">" + v.verdict + "</td><td></td>";
    tr.children[1].textContent = p[1]; tr.children[3].textContent = v.says.charAt(0).toUpperCase() + v.says.slice(1) + ".";
    pt.appendChild(tr);
  });

  drawWL(); say(); drawWS();
  var lw = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth !== lw) { lw = window.innerWidth; drawWL(); drawWS(); } });
})();
