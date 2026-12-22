/* Studies 108 and 109, states 2 and 3 — the reefs' own records of loss against the defined change. No library.
   Every number comes from data108.js (build108.py: the first codes, AIMS's monitoring, study 107's shares) and, since
   the check of 22 December 2026, from data109.js (build109.py: the codes after a blind second reading). The figure of
   losses draws either coding, so a visitor sees what the check moved. */
(function () {
  "use strict";
  var D = window.D108, K = window.D109;
  var NS = "http://www.w3.org/2000/svg";
  var EXT = {
    "world": { label: "the world", cls: "x-world" },
    "ocean region": { label: "an ocean region", cls: "x-ocean" },
    "reef system": { label: "a reef system", cls: "x-system" },
    "archipelago": { label: "an archipelago", cls: "x-arch" },
    "ecoregion": { label: "one ecoregion", cls: "x-eco" },
    "sector": { label: "a monitoring sector", cls: "x-sector" }
  };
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
  function setText(id, s) { var e = document.getElementById(id); if (e) e.textContent = s; }
  function rec(id) { for (var i = 0; i < D.records.length; i++) if (D.records[i].id === id) return D.records[i]; return null; }
  function rec9(id) { for (var i = 0; i < K.records.length; i++) if (K.records[i].id === id) return K.records[i]; return null; }
  function sect9(code) { for (var i = 0; i < K.sectors.length; i++) if (K.sectors[i].code === code) return K.sectors[i]; return null; }
  function sector(code) { for (var i = 0; i < D.aims.sectors.length; i++) if (D.aims.sectors[i].code === code) return D.aims.sectors[i]; return null; }

  /* ---------- the plain-words answer of state 2 ---------- */
  var C = D.counts, A = D.aims;
  setText("s2-nrec", String(C.records));
  setText("s2-world", fmt(C.world_loss));
  setText("s2-car", fmt(rec("C04").loss, 0));
  setText("s2-car2", fmt(rec("C02").loss));
  setText("s2-car3", fmt(rec("C03").loss, 0));
  setText("s2-gal", fmt(rec("C14").loss, 0));
  setText("s2-ge90", String(C.ge90_any.length));
  setText("s2-sect-below", String(A.below_half_of_base.length));
  setText("s2-sect-n", String(A.sectors.length));
  setText("s2-worst", A.worst.name);
  setText("s2-worst-loss", fmt(A.worst.loss));
  setText("s2-worst-from", String(A.worst.from));
  setText("s2-worst-to", String(A.worst.to));
  setText("s2-de12", fmt(rec("C12").loss));
  setText("s2-pre16", String(A.lowest_before_2016.length));
  setText("s2-sect-n2", String(A.sectors.length));

  /* ---------- every dated loss against the sign, in the first coding or after the check ---------- */
  var svg = document.getElementById("fig108");
  var W = 1000, H = 470, L = 54, R = 84, T = 40, B = 48;
  var x0 = 1965, x1 = 2027;
  function X(y) { return L + (y - x0) / (x1 - x0) * (W - L - R); }
  function Y(p) { return T + (H - T - B) * (1 - p / 100); }
  var state = { only: "all", sel: "C14", base: "base", coding: "largest", end: "low" };

  /* One mark per record in the chosen coding: {id, loss, hi, from, to, computed, after} or loss null when none is stated. */
  function marks() {
    if (state.coding === "first") return D.records.map(function (r) {
      return { id: r.id, what: r.what, extent: r.extent, regional: r.regional, loss: r.loss, hi: r.loss, from: r.from.span, to: r.to.span, computed: false, after: null };
    });
    return K.records.map(function (r) {
      var o = r[state.coding], none = "none" in o;
      return { id: r.id, what: r.what, extent: r.extent, regional: r.regional, loss: none ? null : o.loss, hi: none ? null : o.loss_hi, none: o.none,
        from: none ? null : o.from.span, to: none ? null : o.to.span, computed: o.how === "computed", after: state.coding === "largest" ? r.after : null };
    });
  }
  function drawLoss() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    el("rect", { x: 0, y: 0, width: W, height: H, "class": "bgr" }, svg);
    // the sign behind: study 107's share of reef pixels at bleaching level, per year, on its own axis at the right
    var bw = (W - L - R) / (x1 - x0);
    D.sign.forEach(function (s) {
      el("rect", { x: X(s.year) - bw * 0.42, y: Y(s.ge4), width: bw * 0.84, height: Y(0) - Y(s.ge4), "class": "signbar" }, svg);
    });
    [0, 25, 50, 75, 100].forEach(function (p) {
      el("line", { x1: L, x2: W - R, y1: Y(p), y2: Y(p), "class": "grid" }, svg);
      txt(svg, L - 6, Y(p) + 3.5, p + " %", "", "end");
      txt(svg, W - R + 6, Y(p) + 3.5, p + " %", "signlab", "start");
    });
    for (var y = 1970; y <= 2025; y += 10) txt(svg, X(y), H - B + 16, String(y), "", "middle");
    txt(svg, L - 40, 14, "marks, left axis: loss of coral, share of the record's own earlier value", "", "start");
    txt(svg, W - 6, 14, "grey bars, right axis: share of the world's reef pixels at bleaching level", "signlab", "end");
    // the satellite record begins
    el("line", { x1: X(1985.5), x2: X(1985.5), y1: T, y2: Y(0), "class": "start85" }, svg);
    txt(svg, X(1985.5) + 4, Y(0) - 6, "satellite record begins", "start85t", "start");
    // the defined change
    el("line", { x1: L, x2: W - R, y1: Y(90), y2: Y(90), "class": "def90" }, svg);
    txt(svg, L + 4, Y(90) + 15, "the defined change: a 90 % loss of low-latitude reefs", "def90t", "start");
    el("line", { x1: L, x2: W - R, y1: Y(50), y2: Y(50), "class": "half" }, svg);
    // the records
    var all = marks(), vis = all.filter(function (r) { return r.loss !== null && (state.only === "all" || r.regional); });
    var seen = {}, boxes = [];
    vis.forEach(function (r) {
      var p = Math.max(0, r.loss), top = Math.max(p, r.hi), a = r.from[1], b = r.to[1];
      var gal = /^C1[456]$/.test(r.id), key = gal ? "GAL" : b + ":" + Math.round(p / 2), k = seen[key] || 0; seen[key] = k + 1;
      var cx = X(b) + k * (gal ? 15 : 24);   // records that state nearly the same loss for the same year sit side by side
      var g = el("g", { "class": "rec " + EXT[r.extent].cls + (r.computed ? " comp" : "") + (state.sel === r.id ? " sel" : ""), tabindex: 0, role: "button",
        "data-id": r.id, "data-loss": fmt(r.loss), "aria-label": r.id + ": " + r.what + ", loss " + fmt(r.loss) + " %, dated " + b }, svg);
      if (r.from[0] !== r.from[1]) el("line", { x1: X(r.from[0]), x2: X(r.from[1]), y1: Y(p), y2: Y(p), "class": "span" }, g);
      if (r.to[0] !== r.to[1]) el("line", { x1: X(r.to[0]), x2: X(r.to[1]), y1: Y(p), y2: Y(p), "class": "span" }, g);
      el("line", { x1: X(a), x2: cx, y1: Y(p), y2: Y(p), "class": "seg" }, g);
      if (top > p) el("line", { x1: cx, x2: cx, y1: Y(p), y2: Y(top), "class": "rng" }, g);
      if (r.after && r.after.remaining !== null && !(gal && k > 0)) {   // what the same source says later: the loss still standing
        el("line", { x1: cx, x2: X(r.after.year), y1: Y(p), y2: Y(r.after.remaining), "class": "tail" }, g);
        el("circle", { cx: X(r.after.year), cy: Y(r.after.remaining), r: 2.6, "class": "tailend" }, g);
      }
      el("circle", { cx: cx, cy: Y(p), r: 5.5, "class": "dot" }, g);
      el("circle", { cx: cx, cy: Y(p), r: 10, "class": "hit" }, g);
      boxes.push([cx - 7, Y(p) - 7, cx + 7, Y(p) + 7]);
      r.cx = cx; r.cy = Y(p); r.g = g;
      g.addEventListener("click", function () { select(r.id); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(r.id); } });
    });
    // labels: the first of eight places that is free of other marks and labels
    vis.forEach(function (r) {
      var s = r.id + (r.loss < 0 ? " (a gain)" : ""), w = 6 * s.length, best = null;
      [[0, -10], [0, 17], [w / 2 + 9, 4], [-w / 2 - 9, 4], [w / 2 + 7, -8], [-w / 2 - 7, -8], [w / 2 + 7, 15], [-w / 2 - 7, 15]].some(function (o) {
        var bx = [r.cx + o[0] - w / 2, r.cy + o[1] - 9, r.cx + o[0] + w / 2, r.cy + o[1] + 2];
        var free = bx[2] < W - R + 4 && bx[3] < Y(0) + 4 && !boxes.some(function (c) { return bx[0] < c[2] && c[0] < bx[2] && bx[1] < c[3] && c[1] < bx[3]; });
        if (free || !best) best = [o, bx];
        return free;
      });
      boxes.push(best[1]);
      txt(r.g, r.cx + best[0][0], r.cy + best[0][1], s, "rid", "middle");
    });
    var cnt = document.getElementById("losscount");
    var ge90 = vis.filter(function (r) { return r.loss >= 90; }), ge50 = vis.filter(function (r) { return r.loss >= 50; });
    cnt.setAttribute("data-shown", String(vis.length));
    cnt.setAttribute("data-ge90", String(ge90.length));
    cnt.setAttribute("data-ge50", String(ge50.length));
    cnt.setAttribute("data-coding", state.coding);
    var gal = ge90.length ? " (" + ge90.map(function (r) { return r.id; }).join(", ") + "), one event: the Galápagos in 1982–83, before the satellite record begins" : "";
    if (state.coding === "first") cnt.textContent = "As first coded on 21 December: " + vis.length + " dated losses shown. At 90 % or more: " + ge90.length + gal + ". At half or more: " + ge50.length + ". The world's reefs as a whole: " + fmt(C.world_loss) + " %.";
    else if (state.coding === "headline") cnt.textContent = "Each source's own headline: " + vis.length + " of " + all.length + " records state one. In the global synthesis " + K.headlines_of_ten.loss + " of ten regions show a decline, " + K.headlines_of_ten.gain + " a gain, " + K.headlines_of_ten.none + " no clear change. At 90 % or more: " + ge90.length + gal + ". The world: " + fmt(K.world.headline) + " %.";
    else cnt.textContent = "The largest fall each source dates: " + vis.length + " shown. At 90 % or more: " + ge90.length + gal + ". At half or more: " + ge50.length + ". The world: " + fmt(K.world.to_2024) + " % by the single year 2024.";
  }
  var QUANT = { cover: "coral cover, the share of the sea floor", colonies: "corals dead, not cover", tissue: "coral tissue lost, not cover" };
  function span(s) { return s[0] === s[1] ? String(s[0]) : s[0] + "–" + s[1]; }
  function lossWords(o) {
    if ("none" in o) return "the source states " + o.none;
    var v = o.from.value !== null && o.to.value !== null ? fmt(o.from.value) + " % cover in " + span(o.from.span) + ", " + fmt(o.to.value) + " % in " + span(o.to.span) : span(o.from.span) + " to " + span(o.to.span);
    if (String(o.from.span) === String(o.to.span)) v = "within " + span(o.to.span) + (o.from.value !== null ? ", from about " + fmt(o.from.value, 0) + " to " + fmt(o.to.value, 0) + " % cover" : "");
    return (o.loss < 0 ? "a gain of " + fmt(-o.loss) : "a loss of " + (o.loss_hi > o.loss ? fmt(o.loss, 0) + " to " + fmt(o.loss_hi, 0) : fmt(o.loss))) + " % (" + v + "; " + (o.how === "computed" ? "computed here" : "stated") + ")";
  }
  function select(id) {
    state.sel = id;
    drawLoss();
    var box = document.getElementById("recbox"), first = state.coding === "first";
    box.setAttribute("data-id", id);
    box.innerHTML = "<p class=rh></p><p class=rv></p><blockquote></blockquote><p class=rs><a></a></p>";
    var r = first ? rec(id) : rec9(id), d = (first ? D.docs : K.docs)[r.doc], q;
    box.querySelector(".rh").textContent = r.id + " · " + r.what + " · extent: " + EXT[r.extent].label + (r.regional ? " (more than one ecoregion)" : " (inside one ecoregion)");
    if (first) {
      var vals = (r.from.value !== null && r.from.value !== undefined && r.to.value !== null && r.to.value !== undefined)
        ? (r.from.approx ? "about " : "") + fmt(r.from.value) + " % cover in " + span(r.from.span) + ", " + (r.to.approx ? "about " : "") + fmt(r.to.value) + " % in " + span(r.to.span) + ". "
        : "From " + span(r.from.span) + " to " + span(r.to.span) + ". ";
      box.querySelector(".rv").textContent = "As first coded: " + vals + (r.loss < 0 ? "A gain of " + fmt(-r.loss) + " %." : "Loss: " + fmt(r.loss) + " % (" + r.loss_how + ").");
      q = r.quote;
    } else {
      var o = r[state.coding], other = state.coding === "largest" ? "headline" : "largest", af = "";
      if (r.after) af = " Later: " + (r.after.reefs ? "of " + r.after.reefs[0] + " reefs " + r.after.reefs[1] + " was left in " + r.after.year + ", so the loss held." :
        fmt(r.after.value) + " % in " + r.after.year + ", " + fmt(r.after.regained, 0) + " % of the fall regained (" + r.after.word + ").");
      box.querySelector(".rv").textContent = (state.coding === "largest" ? "Largest fall the source dates: " : "The source's headline: ") + lossWords(o) + "." +
        (r.largest !== r.headline && JSON.stringify(r.largest) !== JSON.stringify(r.headline) ? (other === "headline" ? " Its headline: " : " The largest fall it dates: ") + lossWords(r[other]) + "." : "") +
        " Measured in " + QUANT[r.quantity] + "." + af + " Counted: " + r.basis + ". " +
        (r.first ? "First coding: " + (r.first.loss === null ? "no loss" : r.first.loss < 0 ? "a gain of " + fmt(-r.first.loss) + " %" : fmt(r.first.loss) + " %") + "; the check: " : "The check: ") + r.verdict + "." + (r.note ? " " + r.note + "." : "");
      q = o.quote;
    }
    box.querySelector("blockquote").textContent = q ? "“" + q + "”" : "Computed from the committed replies of AIMS's data service; see the panels below.";
    var a = box.querySelector("a"); a.href = d.url; a.textContent = d.cite;
  }
  document.querySelectorAll("[data-only]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.only = b.getAttribute("data-only");
      document.querySelectorAll("[data-only]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      if (state.only === "regional" && !rec9(state.sel).regional) state.sel = "C14";
      select(state.sel);
    });
  });
  document.querySelectorAll("[data-coding]").forEach(function (b) {
    if (b.tagName !== "BUTTON") return;
    b.addEventListener("click", function () {
      state.coding = b.getAttribute("data-coding");
      document.querySelectorAll("button[data-coding]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      if (state.coding === "first" && !rec(state.sel)) state.sel = "C14";
      select(state.sel); drawTable();
    });
  });

  /* ---------- figure 4: the eleven sectors of the Great Barrier Reef's own record ---------- */
  var S = document.getElementById("aims");
  var order = ["CG", "PC", "CL", "CA", "IN", "TO", "CU", "WH", "PO", "SW", "CB"]; // north to south
  var cols = 4, pw = 240, ph = 176, gap = 10;
  function baseOf(s, mode) {
    if (mode === "base") return { value: s.base_1986_1995.mean, label: "mean of 1986–1995", from: 1986, fromTo: 1995 };
    if (mode === "peak") return { value: s.worst_fall.from_value, label: "its high of " + s.worst_fall.from, from: s.worst_fall.from, fromTo: s.worst_fall.from };
    var h = s.since_2022_24_high; return h ? { value: h.from_value, label: "its 2022–24 high (" + h.from + ")", from: h.from, fromTo: h.from } : null;
  }
  function lossFrom(s, mode) {
    var b = baseOf(s, mode); if (!b) return null;
    if (state.end === "last") { var z = s.years.length - 1; return { base: b, low: [s.years[z], s.cover[z]], loss: 100 * (1 - s.cover[z] / b.value) }; }
    var after = [];
    for (var i = 0; i < s.years.length; i++) if (s.years[i] >= b.fromTo) after.push([s.years[i], s.cover[i]]);
    if (mode === "base") after = s.years.map(function (y, i) { return [y, s.cover[i]]; });
    var lo = after.reduce(function (m, p) { return p[1] < m[1] ? p : m; }, after[0]);
    return { base: b, low: lo, loss: 100 * (1 - lo[1] / b.value) };
  }
  function drawAims() {
    while (S.firstChild) S.removeChild(S.firstChild);
    var narrow = S.parentNode.clientWidth < 700;   // two columns on a phone, still numbered north to south
    cols = narrow ? 2 : 4; pw = narrow ? 172 : 240;
    var rows = Math.ceil(order.length / cols), WW = cols * pw + (cols - 1) * gap, HH = rows * ph + (rows - 1) * gap;
    S.setAttribute("viewBox", "0 0 " + WW + " " + HH);
    var below = 0, ge90 = 0, losses = [];
    order.forEach(function (code, k) {
      var s = sector(code), ox = (k % cols) * (pw + gap), oy = Math.floor(k / cols) * (ph + gap);
      var g = el("g", { transform: "translate(" + ox + "," + oy + ")", "class": "panel", "data-code": code }, S);
      el("rect", { x: 0, y: 0, width: pw, height: ph, "class": "pbg" }, g);
      var l = narrow ? 20 : 28, r = 8, t = narrow ? 40 : 32, b = 42;
      var px = function (y) { return l + (y - 1986) / (2027 - 1986) * (pw - l - r); };
      var py = function (v) { return t + (ph - t - b) * (1 - v / 70); };
      [0, 35, 70].forEach(function (v) { el("line", { x1: l, x2: pw - r, y1: py(v), y2: py(v), "class": "grid" }, g); txt(g, l - 3, py(v) + 3, String(v), "tick", "end"); });
      [1990, 2010].forEach(function (y) { txt(g, px(y), ph - 5, String(y), "tick", "middle"); });
      // the sign on the same reefs: the share of this sector's reef pixels at bleaching level, per year (check 109)
      var hs = 18, hy = ph - 16;
      el("line", { x1: l, x2: pw - r, y1: hy, y2: hy, "class": "haxis" }, g);
      sect9(code).stress.forEach(function (h) {
        if (h[1] > 0) el("rect", { x: px(h[0]) - 1.6, width: 3.2, y: hy - hs * h[1] / 100, height: hs * h[1] / 100, "class": h[1] >= 50 ? "hbar hot" : "hbar" }, g);
      });
      var band = s.years.map(function (y, i) { return px(y).toFixed(1) + "," + py(s.ci[i][1]).toFixed(1); })
        .concat(s.years.slice().reverse().map(function (y, j) { var i = s.years.length - 1 - j; return px(y).toFixed(1) + "," + py(s.ci[i][0]).toFixed(1); }));
      el("polygon", { points: band.join(" "), "class": "ciband" }, g);
      el("polyline", { points: s.years.map(function (y, i) { return px(y).toFixed(1) + "," + py(s.cover[i]).toFixed(1); }).join(" "), "class": "cline" }, g);
      var L2 = lossFrom(s, state.base);
      txt(g, 6, 14, (k + 1) + " " + s.name, "pname", "start");
      if (!narrow) txt(g, 6, 25, s.position, "ppos", "start");
      var lx = narrow ? 6 : pw - 6, ly = narrow ? 28 : 14, la = narrow ? "start" : "end";
      if (L2) {
        el("line", { x1: px(L2.base.from), x2: pw - r, y1: py(L2.base.value), y2: py(L2.base.value), "class": "pbase" }, g);
        el("line", { x1: px(L2.base.from), x2: pw - r, y1: py(L2.base.value / 2), y2: py(L2.base.value / 2), "class": "phalf" }, g);
        el("circle", { cx: px(L2.low[0]), cy: py(L2.low[1]), r: 3.5, "class": L2.loss >= 50 ? "plow bad" : "plow" }, g);
        txt(g, lx, ly, (L2.loss < 0 ? "+" + fmt(-L2.loss, 0) : "−" + fmt(L2.loss, 0)) + " % by " + L2.low[0], L2.loss >= 50 ? "ploss bad" : "ploss", la);
        g.setAttribute("data-loss", fmt(L2.loss));
        if (L2.loss >= 50) below++;
        if (L2.loss >= 90) ge90++;
        losses.push(L2.loss);
      } else {
        txt(g, lx, ly, "no 2022–24 survey", "ploss", la);
      }
    });
    var c = document.getElementById("aimscount");
    c.setAttribute("data-below", String(below)); c.setAttribute("data-ge90", String(ge90)); c.setAttribute("data-mode", state.base);
    var maxl = Math.max.apply(null, losses);
    c.setAttribute("data-max", fmt(maxl));
    c.setAttribute("data-end", state.end);
    if (state.end === "last") {
      c.textContent = "Measured from " + { base: "each sector's mean of 1986–1995", peak: "the high its largest fall began from", recent: "each sector's 2022–24 high" }[state.base] +
        " to its latest report year: " + below + " of " + losses.length + " sectors stand at half or less; " + losses.filter(function (v) { return v <= 0; }).length + " stand as high or higher; the largest loss is " + fmt(maxl) + " %.";
      return;
    }
    c.textContent = "Measured from " + { base: "each sector's mean of 1986–1995", peak: "each sector's highest year before its lowest", recent: "each sector's 2022–24 high" }[state.base] +
      ": " + below + " of " + losses.length + " sectors fell by half or more; the largest fall is " + fmt(maxl) + " %; none fell by 90 %.";
  }
  document.querySelectorAll("button[data-end]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.end = b.getAttribute("data-end");
      document.querySelectorAll("button[data-end]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      drawAims();
    });
  });
  var lastw = S.parentNode.clientWidth;
  window.addEventListener("resize", function () { var w = S.parentNode.clientWidth; if ((w < 700) !== (lastw < 700)) { lastw = w; drawAims(); } });
  document.querySelectorAll("[data-base]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.base = b.getAttribute("data-base");
      document.querySelectorAll("[data-base]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      drawAims();
    });
  });

  /* ---------- predictions of state 2 join the table ---------- */
  var V = D.verdicts, tb = document.getElementById("ptable");
  [["P202", "No record dates the defined change: none of the records coded reports a loss of 90 % or more of coral at a regional or larger extent.", V.P202.says + ": the Galápagos, 95–99 % of coral dead in 1982–83 across the archipelago (three ecoregions). Stated as mortality and tissue loss, counted against the prediction (rule R3)."],
   ["P203", "The loss that is dated came before the sign: some record dates a regional halving of coral before 2010.", V.P203.says + "."],
   ["P204", "The longest open annual record has lost less than half: no sector of the Great Barrier Reef's monitoring falls below half of its first ten years' mean.", V.P204.says + "; the largest fall from a high is " + fmt(A.worst.loss) + " % (" + A.worst.name + ", " + A.worst.from + " to " + A.worst.to + ")."]
  ].forEach(function (p) {
    var held = V[p[0]].held, tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", held ? "held" : "failed");
    tr.innerHTML = "<th scope=row>" + p[0] + "</th><td></td><td class=" + (held ? "held" : "failed") + ">" + (held ? "held" : "failed") + "</td><td></td>";
    tr.children[1].textContent = p[1]; tr.children[3].textContent = p[2];
    tb.appendChild(tr);
  });

  /* ---------- the coded records as a table, in the chosen coding ---------- */
  function drawTable() {
    var rt = document.getElementById("rtable");
    while (rt.firstChild) rt.removeChild(rt.firstChild);
    marks().forEach(function (r) {
      var tr = document.createElement("tr"), first = state.coding === "first", src = first ? rec(r.id) : rec9(r.id), d = (first ? D.docs : K.docs)[src.doc];
      tr.setAttribute("data-id", r.id);
      tr.innerHTML = "<th scope=row></th><td></td><td></td><td></td><td></td><td></td><td><a></a></td>";
      tr.children[0].textContent = r.id;
      tr.children[1].textContent = r.what;
      tr.children[2].textContent = EXT[r.extent].label;
      tr.children[3].textContent = r.from ? (String(r.from) === String(r.to) ? span(r.to) : span(r.from) + " to " + span(r.to)) : "–";
      tr.children[4].textContent = r.loss === null ? (r.none || "no loss stated") : r.loss < 0 ? "gain " + fmt(-r.loss) + " %" : (r.hi > r.loss ? fmt(r.loss, 0) + "–" + fmt(r.hi, 0) : fmt(r.loss)) + " %";
      tr.children[5].textContent = first ? "" : src.verdict;
      var a = tr.children[6].querySelector("a"); a.href = d.url; a.textContent = src.doc;
      rt.appendChild(tr);
    });
  }

  select("C14"); drawTable(); drawAims();
})();
