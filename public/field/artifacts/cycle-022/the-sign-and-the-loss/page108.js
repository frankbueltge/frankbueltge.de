/* Study 108, state 2 — the reefs' own records of loss against the defined change. No library.
   Every number comes from data108.js, which build108.py writes from codes108.json, the committed replies of AIMS's
   monitoring data service and study 107's results. */
(function () {
  "use strict";
  var D = window.D108;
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

  /* ---------- figure 3: every dated loss against the sign ---------- */
  var svg = document.getElementById("fig108");
  var W = 1000, H = 440, L = 54, R = 64, T = 34, B = 48;
  var x0 = 1965, x1 = 2027;
  function X(y) { return L + (y - x0) / (x1 - x0) * (W - L - R); }
  function Y(p) { return T + (H - T - B) * (1 - p / 100); }
  var state = { only: "all", sel: "C14", base: "base" };

  function drawLoss() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    el("rect", { x: 0, y: 0, width: W, height: H, "class": "bgr" }, svg);
    // the sign behind: study 107's share of reef pixels at bleaching level, per year
    var bw = (W - L - R) / (x1 - x0);
    D.sign.forEach(function (s) {
      el("rect", { x: X(s.year) - bw * 0.42, y: Y(s.ge4), width: bw * 0.84, height: Y(0) - Y(s.ge4), "class": "signbar" }, svg);
    });
    [0, 25, 50, 75, 100].forEach(function (p) {
      el("line", { x1: L, x2: W - R, y1: Y(p), y2: Y(p), "class": "grid" }, svg);
      txt(svg, L - 6, Y(p) + 3.5, p + " %", "", "end");
    });
    for (var y = 1970; y <= 2025; y += 10) txt(svg, X(y), H - B + 16, String(y), "", "middle");
    txt(svg, L, T - 14, "loss of coral, as a share of the record's own earlier value", "", "start");
    txt(svg, W - R + 4, Y(52), "grey bars:", "signlab", "start");
    txt(svg, W - R + 4, Y(52) + 12, "reef pixels at", "signlab", "start");
    txt(svg, W - R + 4, Y(52) + 24, "bleaching level", "signlab", "start");
    txt(svg, W - R + 4, Y(52) + 36, "(study 107)", "signlab", "start");
    // the satellite record begins
    el("line", { x1: X(1985.5), x2: X(1985.5), y1: T, y2: Y(0), "class": "start85" }, svg);
    txt(svg, X(1985.5) + 4, T + 4, "satellite record of heat stress begins", "start85t", "start");
    // the defined change
    el("line", { x1: L, x2: W - R, y1: Y(90), y2: Y(90), "class": "def90" }, svg);
    txt(svg, W - R - 4, Y(90) - 6, "the defined change: a 90 % loss of low-latitude reefs", "def90t", "end");
    el("line", { x1: L, x2: W - R, y1: Y(50), y2: Y(50), "class": "half" }, svg);
    txt(svg, W - R - 4, Y(50) - 5, "half", "halft", "end");
    // the records
    var shown = 0, seen = {}, perYear = {};
    D.records.forEach(function (r) {
      if (r.loss === null) return;
      if (state.only === "regional" && !r.regional) return;
      shown++;
      var p = Math.max(0, r.loss), a = r.from.span[1], b = r.to.span[1];
      var key = b + ":" + Math.round(p), k = seen[key] || 0; seen[key] = k + 1;
      var dx = k * 22;   // records that state the same loss for the same year sit side by side, not on top of each other
      var g = el("g", { "class": "rec " + EXT[r.extent].cls + (state.sel === r.id ? " sel" : ""), tabindex: 0, role: "button",
        "data-id": r.id, "aria-label": r.id + ": " + r.what + ", loss " + fmt(r.loss) + " %, dated " + b }, svg);
      if (r.from.span[0] !== r.from.span[1]) el("line", { x1: X(r.from.span[0]), x2: X(r.from.span[1]), y1: Y(p), y2: Y(p), "class": "span" }, g);
      if (r.to.span[0] !== r.to.span[1]) el("line", { x1: X(r.to.span[0]), x2: X(r.to.span[1]), y1: Y(p), y2: Y(p), "class": "span" }, g);
      el("line", { x1: X(a), x2: X(b), y1: Y(p), y2: Y(p), "class": "seg" }, g);
      if (dx) el("line", { x1: X(b), x2: X(b) + dx, y1: Y(p), y2: Y(p), "class": "seg" }, g);
      el("circle", { cx: X(b) + dx, cy: Y(p), r: 5.5, "class": "dot" }, g);
      el("circle", { cx: X(b) + dx, cy: Y(p), r: 10, "class": "hit" }, g);
      var n = perYear[b] || 0; perYear[b] = n + 1;   // labels of marks dated by the same year alternate above and below
      txt(g, X(b) + dx, Y(p) + (n % 2 ? 16 : -9), r.id + (r.loss < 0 ? " (a gain)" : ""), "rid", "middle");
      g.addEventListener("click", function () { select(r.id); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(r.id); } });
    });
    var cnt = document.getElementById("losscount");
    var vis = D.records.filter(function (r) { return r.loss !== null && (state.only === "all" || r.regional); });
    var ge90 = vis.filter(function (r) { return r.loss >= 90; });
    var ge50 = vis.filter(function (r) { return r.loss >= 50; });
    cnt.setAttribute("data-shown", String(shown));
    cnt.setAttribute("data-ge90", String(ge90.length));
    cnt.setAttribute("data-ge50", String(ge50.length));
    cnt.textContent = shown + " dated losses shown. At 90 % or more: " + ge90.length +
      (ge90.length ? ", all in the Galápagos, all of 1982–83, before the satellite record begins" : "") +
      ". At half or more: " + ge50.length + ". The world's reefs as a whole: " + fmt(C.world_loss) + " %.";
  }
  function select(id) {
    state.sel = id;
    drawLoss();
    var r = rec(id), d = D.docs[r.doc], box = document.getElementById("recbox");
    box.setAttribute("data-id", id);
    var span = function (s) { return s[0] === s[1] ? String(s[0]) : s[0] + "–" + s[1]; };
    var vals = (r.from.value !== null && r.from.value !== undefined && r.to.value !== null && r.to.value !== undefined)
      ? (r.from.approx ? "about " : "") + fmt(r.from.value) + " % cover in " + span(r.from.span) + ", " + (r.to.approx ? "about " : "") + fmt(r.to.value) + " % in " + span(r.to.span) + ". "
      : "From " + span(r.from.span) + " to " + span(r.to.span) + ". ";
    box.innerHTML = "<p class=rh></p><p class=rv></p><blockquote></blockquote><p class=rs><a></a></p>";
    box.querySelector(".rh").textContent = r.id + " · " + r.what + " · extent: " + EXT[r.extent].label + (r.regional ? " (more than one ecoregion)" : " (inside one ecoregion)");
    box.querySelector(".rv").textContent = vals + (r.loss < 0 ? "A gain of " + fmt(-r.loss) + " %." : "Loss: " + fmt(r.loss) + " % (" + r.loss_how + ").") +
      (r.kind !== "cover" ? " Stated as " + (r.kind === "tissue" ? "loss of coral tissue" : "coral mortality") + ", not as cover (rule R3)." : "") + (r.note ? " " + r.note + "." : "");
    box.querySelector("blockquote").textContent = r.quote ? "“" + r.quote + "”" : "Computed by build108.py from the committed replies of AIMS's data service; see the panels below.";
    var a = box.querySelector("a"); a.href = d.url; a.textContent = d.cite;
  }
  document.querySelectorAll("[data-only]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.only = b.getAttribute("data-only");
      document.querySelectorAll("[data-only]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      var r = rec(state.sel); if (state.only === "regional" && !r.regional) state.sel = "C14";
      select(state.sel);
    });
  });

  /* ---------- figure 4: the eleven sectors of the Great Barrier Reef's own record ---------- */
  var S = document.getElementById("aims");
  var order = ["CG", "PC", "CL", "CA", "IN", "TO", "CU", "WH", "PO", "SW", "CB"]; // north to south
  var cols = 4, pw = 240, ph = 150, gap = 10;
  function baseOf(s, mode) {
    if (mode === "base") return { value: s.base_1986_1995.mean, label: "mean of 1986–1995", from: 1986, fromTo: 1995 };
    if (mode === "peak") return { value: s.worst_fall.from_value, label: "its high of " + s.worst_fall.from, from: s.worst_fall.from, fromTo: s.worst_fall.from };
    var h = s.since_2022_24_high; return h ? { value: h.from_value, label: "its 2022–24 high (" + h.from + ")", from: h.from, fromTo: h.from } : null;
  }
  function lossFrom(s, mode) {
    var b = baseOf(s, mode); if (!b) return null;
    var after = [];
    for (var i = 0; i < s.years.length; i++) if (s.years[i] >= b.fromTo) after.push([s.years[i], s.cover[i]]);
    if (mode === "base") after = s.years.map(function (y, i) { return [y, s.cover[i]]; });
    var lo = after.reduce(function (m, p) { return p[1] < m[1] ? p : m; }, after[0]);
    return { base: b, low: lo, loss: 100 * (1 - lo[1] / b.value) };
  }
  function drawAims() {
    while (S.firstChild) S.removeChild(S.firstChild);
    var rows = Math.ceil(order.length / cols), WW = cols * pw + (cols - 1) * gap, HH = rows * ph + (rows - 1) * gap;
    S.setAttribute("viewBox", "0 0 " + WW + " " + HH);
    var below = 0, ge90 = 0, losses = [];
    order.forEach(function (code, k) {
      var s = sector(code), ox = (k % cols) * (pw + gap), oy = Math.floor(k / cols) * (ph + gap);
      var g = el("g", { transform: "translate(" + ox + "," + oy + ")", "class": "panel", "data-code": code }, S);
      el("rect", { x: 0, y: 0, width: pw, height: ph, "class": "pbg" }, g);
      var l = 28, r = 8, t = 30, b = 20;
      var px = function (y) { return l + (y - 1986) / (2027 - 1986) * (pw - l - r); };
      var py = function (v) { return t + (ph - t - b) * (1 - v / 70); };
      [0, 35, 70].forEach(function (v) { el("line", { x1: l, x2: pw - r, y1: py(v), y2: py(v), "class": "grid" }, g); txt(g, l - 3, py(v) + 3, String(v), "tick", "end"); });
      [1990, 2010].forEach(function (y) { txt(g, px(y), ph - 6, String(y), "tick", "middle"); });
      var band = s.years.map(function (y, i) { return px(y).toFixed(1) + "," + py(s.ci[i][1]).toFixed(1); })
        .concat(s.years.slice().reverse().map(function (y, j) { var i = s.years.length - 1 - j; return px(y).toFixed(1) + "," + py(s.ci[i][0]).toFixed(1); }));
      el("polygon", { points: band.join(" "), "class": "ciband" }, g);
      el("polyline", { points: s.years.map(function (y, i) { return px(y).toFixed(1) + "," + py(s.cover[i]).toFixed(1); }).join(" "), "class": "cline" }, g);
      var L2 = lossFrom(s, state.base);
      txt(g, 6, 14, s.name, "pname", "start");
      txt(g, 6, 25, s.position, "ppos", "start");
      if (L2) {
        el("line", { x1: px(L2.base.from), x2: pw - r, y1: py(L2.base.value), y2: py(L2.base.value), "class": "pbase" }, g);
        el("line", { x1: px(L2.base.from), x2: pw - r, y1: py(L2.base.value / 2), y2: py(L2.base.value / 2), "class": "phalf" }, g);
        el("circle", { cx: px(L2.low[0]), cy: py(L2.low[1]), r: 3.5, "class": L2.loss >= 50 ? "plow bad" : "plow" }, g);
        txt(g, pw - 6, 14, "−" + fmt(L2.loss, 0) + " % by " + L2.low[0], L2.loss >= 50 ? "ploss bad" : "ploss", "end");
        g.setAttribute("data-loss", fmt(L2.loss));
        if (L2.loss >= 50) below++;
        if (L2.loss >= 90) ge90++;
        losses.push(L2.loss);
      } else {
        txt(g, pw - 6, 14, "no 2022–24 survey", "ploss", "end");
      }
    });
    var c = document.getElementById("aimscount");
    c.setAttribute("data-below", String(below)); c.setAttribute("data-ge90", String(ge90)); c.setAttribute("data-mode", state.base);
    var maxl = Math.max.apply(null, losses);
    c.setAttribute("data-max", fmt(maxl));
    c.textContent = "Measured from " + { base: "each sector's mean of 1986–1995", peak: "each sector's highest year before its lowest", recent: "each sector's 2022–24 high" }[state.base] +
      ": " + below + " of " + losses.length + " sectors fell by half or more; the largest fall is " + fmt(maxl) + " %; none fell by 90 %.";
  }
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

  /* ---------- the coded records as a table ---------- */
  var rt = document.getElementById("rtable");
  D.records.forEach(function (r) {
    var tr = document.createElement("tr"), d = D.docs[r.doc];
    tr.setAttribute("data-id", r.id);
    tr.innerHTML = "<th scope=row></th><td></td><td></td><td></td><td></td><td><a></a></td>";
    tr.children[0].textContent = r.id;
    tr.children[1].textContent = r.what;
    tr.children[2].textContent = EXT[r.extent].label;
    tr.children[3].textContent = r.to.span[1] === r.to.span[0] ? String(r.to.span[1]) : r.to.span[0] + "–" + r.to.span[1];
    tr.children[4].textContent = r.loss === null ? "no loss stated" : (r.loss < 0 ? "gain " + fmt(-r.loss) : fmt(r.loss)) + " %";
    var a = tr.children[5].querySelector("a"); a.href = d.url; a.textContent = r.doc;
    rt.appendChild(tr);
  });

  drawLoss(); select("C14"); drawAims();
})();
