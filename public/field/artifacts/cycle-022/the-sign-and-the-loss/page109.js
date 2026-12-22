/* Study 109, state 3 — the check: what held and what was corrected, the defined change in its own unit, and the sign
   against the loss on the same reefs. No library. Every number comes from data109.js, which build109.py writes. */
(function () {
  "use strict";
  var K = window.D109, NS = "http://www.w3.org/2000/svg";
  var A = K.reef_area, Q = K.sign_loss;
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
  function signed(v, d) { return (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), d); }
  function km(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, ","); }
  function set(id, s) { document.querySelectorAll('[data-k="' + id + '"]').forEach(function (e) { e.textContent = s; }); }
  function word(n) { return ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] || String(n); }
  function yr(y) { for (var i = 0; i < Q.years_hot.length; i++) if (Q.years_hot[i].y === y) return Q.years_hot[i]; return null; }

  /* ---------- the numbers inside the words ---------- */
  var y20 = yr(2020), y22 = yr(2022), y24 = yr(2024);
  var F = {
    "area-lo": fmt(A.assessed.low), "area-hi": fmt(A.assessed.high), "area-hi-dd": fmt(A.all.high_if_dd_lost), "eco-n": A.n, "eco-ok": A.assessed.n, "eco-dd": A.categories.DD.n,
    "eco-thr": A.threatened, "area-km": km(A.area_km2), "gal-km": fmt(A.ge90_km2),
    "match": K.matched, "coded": K.coded, "reg-larger": K.regions.filter(function (r) { return r.larger; }).length, "recs": K.records.length,
    "world-h": fmt(K.world.headline), "world-24": fmt(K.world.to_2024),
    "rho4": signed(Q.rho4, 2), "ci-lo": signed(Q.ci4[0], 2), "ci-hi": signed(Q.ci4[1], 2), "n-sy": Q.n,
    "hot-n": Q.hot.n, "hot-fell": Q.hot.fell, "hot-pct": fmt(100 * Q.hot.fell / Q.hot.n, 0), "cool-n": Q.cool.n, "cool-fell": Q.cool.fell, "cool-pct": fmt(100 * Q.cool.fell / Q.cool.n, 0),
    "falls": Q.falls_quarter.n, "falls-hot": Q.falls_quarter.hot, "falls-u10": Q.falls_quarter.under10,
    "hot8-n": Q.hot8.n, "hot8-fell": Q.hot8.fell,
    "y20-n": word(y20.sectors_hot), "y20-rose": word(y20.sectors_hot - y20.fell), "y22-n": word(y22.sectors_hot), "y22-rose": word(y22.sectors_hot - y22.fell), "y24-n": word(y24.sectors_hot), "y24-fell": word(y24.fell),
    "car-80": fmt(K.caribbean.gardner, 0), "car-48": fmt(K.caribbean.report_1980, 0), "car-56": fmt(K.caribbean.report_from_1970_83, 0),
    "half-clear": word(K.below_half.clearly.length), "half-est": word(K.below_half["on the estimate"].length), "best-back": fmt(Math.floor(K.least_best_regained), 0),
    "at-n": K.atelier_check.losses, "at-diff": fmt(K.atelier_check.largest_difference), "sec-reg": word(K.after_sectors.regained), "sec-part": word(K.after_sectors.part), "sec-held": word(K.after_sectors.held),
    "ip": fmt(K.records.filter(function (r) { return r.id === "C17"; })[0].headline.loss, 0)
  };
  Object.keys(F).forEach(function (k) { set(k, String(F[k])); });

  /* ---------- the defined change in its own unit: reef area lost, by the Red List's category ---------- */
  var ORDER = ["CO", "CR", "EN", "VU", "NT", "LC", "DD"];
  var NAME = { CO: "Collapsed", CR: "Critically Endangered", EN: "Endangered", VU: "Vulnerable", NT: "Near Threatened", LC: "Least Concern", DD: "Data Deficient" };
  var sel = "CO", a1 = document.getElementById("a1fig");
  function drawA1() {
    while (a1.firstChild) a1.removeChild(a1.firstChild);
    var W = Math.max(330, Math.min(1040, a1.parentNode.clientWidth)), H = W < 600 ? 330 : 380, small = W < 600, L = 44, R = 12, T = 34, B = 64;
    a1.setAttribute("viewBox", "0 0 " + W + " " + H); a1.setAttribute("width", W); a1.setAttribute("height", H);
    var X = function (k) { return L + k / A.area_km2 * (W - L - R); }, Y = function (p) { return T + (H - T - B) * (1 - p / 100); };
    [0, 25, 50, 75, 100].forEach(function (p) { el("line", { x1: L, x2: W - R, y1: Y(p), y2: Y(p), "class": "grid" }, a1); txt(a1, L - 6, Y(p) + 3.5, p + " %", "", "end"); });
    txt(a1, 4, 14, small ? "reef area lost, 1975–2025" : "share of the ecoregion's reef area lost, 1975 to 2025", "", "start");
    var at = 0;
    ORDER.forEach(function (c) {
      var v = A.categories[c], x = X(at), w = Math.max(c === "CO" ? 5 : 1, X(at + v.area_km2) - X(at)), lo = v.range[0], hi = v.range[1];
      if (c === "CO") x -= 5;   // no reef is mapped there any more: drawn as a sliver beside the axis
      var g = el("g", { "class": "cat a-" + c + (sel === c ? " sel" : ""), tabindex: 0, role: "button", "data-cat": c, "aria-label": NAME[c] + ", " + v.n + " ecoregions, " + km(v.area_km2) + " square kilometres, " + (c === "DD" ? "loss not assessed" : lo + " to " + hi + " per cent lost") }, a1);
      if (c === "DD") el("rect", { x: x, y: Y(100), width: w, height: Y(0) - Y(100), "class": "dd" }, g);
      else {
        el("rect", { x: x, y: Y(hi), width: w, height: Math.max(1.5, Y(lo) - Y(hi)), "class": "may" }, g);
        if (lo > 0) el("rect", { x: x, y: Y(lo), width: w, height: Y(0) - Y(lo), "class": "sure" }, g);
      }
      el("rect", { x: x - (w < 14 ? 5 : 0), y: T, width: Math.max(w, 14), height: H - B - T, "class": "hit" }, g);
      if (w > 24) txt(g, x + w / 2, H - B + 15, c, "catl", "middle");
      g.addEventListener("click", function () { pick(c); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(c); } });
      at += v.area_km2;
    });
    el("line", { x1: L, x2: W - R, y1: Y(90), y2: Y(90), "class": "def90" }, a1);
    txt(a1, W - R - 4, Y(90) + 14, small ? "the defined change: 90 %" : "the defined change: a loss of 90 %", "def90t", "end");
    // the two bounds for all the assessed reef area together
    [[A.assessed.low, "at least "], [A.assessed.high, "at most "]].forEach(function (b, i) {
      el("line", { x1: L, x2: W - R, y1: Y(b[0]), y2: Y(b[0]), "class": "bound" }, a1);
      txt(a1, X(A.area_km2 * 0.58), Y(b[0]) - 5, b[1] + fmt(b[0]) + (small ? " %" : " % of all assessed reef area"), "boundt", "middle");
    });
    txt(a1, L, H - B + 32, small ? "width: mapped reef area, " + km(A.area_km2) + " km² in all" : "width: mapped reef area of the " + A.n + " ecoregions in each category, " + km(A.area_km2) + " km² in all", "", "start");
    txt(a1, L, H - B + 48, small ? "solid: lost at least; pale: up to" : "solid: at least this much lost; pale: up to this much; hatched: too few surveyed sites to say", "", "start");
  }
  function pick(c) {
    sel = c; drawA1();
    document.querySelectorAll("button[data-a1]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-a1") === c)); });
    var v = A.categories[c], box = document.getElementById("a1box");
    box.setAttribute("data-cat", c);
    var how = c === "DD" ? "fewer than ten monitored sites, or too few to stand for the ecoregion; no loss is stated" :
      c === "CO" ? "every reef gone, by records and expert knowledge" : v.range[0] + " to " + v.range[1] + " % of its reef area lost since 1975";
    var names = v.ecoregions.map(function (e) { var p = A.proportions.filter(function (q) { return q.n.replace("á", "a") === e[0]; })[0]; return e[0].replace("Galapagos", "Galápagos") + (p ? " (" + p.p + " %)" : ""); });
    box.innerHTML = "<p class=rh></p><p class=rv></p>";
    box.querySelector(".rh").textContent = NAME[c] + " by observed loss: " + v.n + (v.n === 1 ? " ecoregion, " : " ecoregions, ") + (v.area_km2 ? km(v.area_km2) + " km² of mapped reef" : "no reef mapped there any more");
    box.querySelector(".rv").textContent = how.charAt(0).toUpperCase() + how.slice(1) + ". " + names.join(", ") + ".";
  }
  document.querySelectorAll("button[data-a1]").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-a1")); }); });

  /* ---------- the sign and the loss on the same reefs ---------- */
  var sl = document.getElementById("slfig"), st = { lv: "4", y: "2020" };
  function drawSL() {
    while (sl.firstChild) sl.removeChild(sl.firstChild);
    var W = Math.max(330, Math.min(1040, sl.parentNode.clientWidth)), small = W < 600, H = small ? 360 : 420, L = 62, R = 14, T = 30, B = 44;
    sl.setAttribute("viewBox", "0 0 " + W + " " + H); sl.setAttribute("width", W); sl.setAttribute("height", H);
    var max = Math.log(5) / Math.LN2, col = st.lv === "4" ? 2 : 3;
    // sector-years with no reef pixel at the level are spread over a strip left of zero, so they can be seen
    var Z = small ? 34 : 70, X = function (s) { return L + Z + 6 + s / 100 * (W - L - Z - R - 14); };
    var XP = function (r, i) { return r[col] > 0 ? X(r[col]) : L + 5 + ((i * 7919) % 997) / 997 * (Z - 8); }, Y = function (d) { return T + (H - T - B) * (0.5 - Math.log(1 + d / 100) / Math.LN2 / (2 * max)); };
    el("rect", { x: X(50), y: T, width: X(100) - X(50) + 8, height: H - T - B, "class": "hotzone" }, sl);
    [[-75, "quartered"], [-50, "halved"], [0, "the same"], [100, "doubled"], [300, "× 4"]].forEach(function (t) {
      el("line", { x1: L, x2: W - R, y1: Y(t[0]), y2: Y(t[0]), "class": t[0] === 0 ? "zero" : "grid" }, sl); txt(sl, L - 5, Y(t[0]) + 3.5, t[1], "", "end");
    });
    el("line", { x1: L + Z + 1, x2: L + Z + 1, y1: T, y2: H - B, "class": "grid" }, sl);
    txt(sl, L + Z / 2, H - B + 16, "none", "", "middle");
    (small ? [25, 50, 75, 100] : [0, 25, 50, 75, 100]).forEach(function (p) { txt(sl, X(p), H - B + 16, p === 0 ? ">0" : p + " %", "", "middle"); });
    txt(sl, 4, 14, small ? "coral cover, the year after against the year before" : "the sector's coral cover, the report year after the summer against the one before", "", "start");
    txt(sl, W - R, H - B + 34, small ? "reef pixels at " + st.lv + " °C-weeks or more" : "share of the sector's reef pixels at " + st.lv + " °C-weeks or more that year", "", "end");
    var on = [], hot = 0, fell = 0, n = 0;
    Q.rows.forEach(function (r, i) {
      var lit = st.y !== "all" && String(r[1]) === st.y;
      if (r[col] >= 50) { hot++; if (r[4] < 0) fell++; }
      n++;
      if (lit) { on.push([r, XP(r, i)]); return; }
      el("circle", { cx: XP(r, i), cy: Y(r[4]), r: 3, "class": "pt" + (r[4] < 0 ? " down" : "") + (st.y === "all" ? "" : " dim") }, sl);
    });
    on.forEach(function (o) {
      var r = o[0];
      el("circle", { cx: o[1], cy: Y(r[4]), r: 5.5, "class": "pt lit" + (r[4] < 0 ? " down" : ""), "data-s": r[0], "data-d": r[4] }, sl);
    });
    var c = document.getElementById("slcount");
    var lh = on.filter(function (o) { return o[0][col] >= 50; }), lf = lh.filter(function (o) { return o[0][4] < 0; });
    c.setAttribute("data-n", String(n)); c.setAttribute("data-hot", String(hot)); c.setAttribute("data-fell", String(fell));
    c.setAttribute("data-year", st.y); c.setAttribute("data-yhot", String(lh.length)); c.setAttribute("data-yfell", String(lf.length)); c.setAttribute("data-lv", st.lv);
    var base = "All years: of the " + hot + " sector-years with half or more of the reef pixels at " + st.lv + " °C-weeks, cover fell in " + fell + (hot ? " (" + fmt(100 * fell / hot, 0) + " %)" : "") + "; rank correlation of the two over all " + n + ": " + signed(st.lv === "4" ? Q.rho4 : Q.rho8, 2) + ".";
    c.textContent = (st.y === "all" ? "" : st.y + ": " + lh.length + " of " + on.length + " sectors at that level on half or more of their reefs; " + (lh.length ? "cover fell in " + lf.length + " of them and rose in " + (lh.length - lf.length) + ". " : "")) + base;
  }
  function press(attr, v) { document.querySelectorAll("button[" + attr + "]").forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute(attr) === v)); }); }
  document.querySelectorAll("button[data-lv]").forEach(function (b) { b.addEventListener("click", function () { st.lv = b.getAttribute("data-lv"); press("data-lv", st.lv); drawSL(); }); });
  document.querySelectorAll("button[data-sly]").forEach(function (b) { b.addEventListener("click", function () { st.y = b.getAttribute("data-sly"); press("data-sly", st.y); drawSL(); }); });

  /* ---------- who said so, on which day ---------- */
  var cl = document.getElementById("calls");
  K.calls.forEach(function (c) {
    var li = document.createElement("li"), d = new Date(c.day + "T00:00:00Z");
    var day = d.getUTCDate() + " " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getUTCMonth()] + " " + d.getUTCFullYear();
    li.innerHTML = "<b></b> <span></span>"; li.setAttribute("data-day", c.day);
    li.children[0].textContent = day + ", " + c.said + ":"; li.children[1].textContent = c.who + ". “" + c.quote + "” Ground: " + c.ground + ".";
    cl.appendChild(li);
  });

  /* ---------- predictions of state 3 join the table ---------- */
  var V = K.verdicts, tb = document.getElementById("ptable");
  [["P205", "The table of losses is a reading another reader shares: at least 14 of 16 coded losses match a blind second reading within one point, and no region has a stated fall larger than state 2 held."],
   ["P206", "One count, not three: the three Galápagos records at 90 % or more rest on the field counts of one team."],
   ["P207", "The sign does not date the loss where both are on record: on the Great Barrier Reef's sectors the rank correlation of heat stress and cover change is weaker than −0.30."]
  ].forEach(function (p) {
    var v = V[p[0]], tr = document.createElement("tr");
    tr.setAttribute("data-pred", p[0]); tr.setAttribute("data-held", v.verdict);
    tr.innerHTML = "<th scope=row>" + p[0] + "</th><td></td><td class=" + v.verdict + ">" + v.verdict + "</td><td></td>";
    tr.children[1].textContent = p[1]; tr.children[3].textContent = v.says.charAt(0).toUpperCase() + v.says.slice(1) + ".";
    tb.appendChild(tr);
  });

  pick("CO"); drawSL();
  var lw = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth !== lw) { lw = window.innerWidth; drawA1(); drawSL(); } });
})();
