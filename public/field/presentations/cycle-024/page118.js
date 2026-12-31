// Reading 118, the page: ice that crosses nothing but answers late, the chance rates on monthly sea ice, what each sentence calls irreversible, and the last three predictions.
(function () {
  "use strict";
  const D = window.DATA118, { $, el, put, buttons, narrow, f, r0 } = window.DRAW, TAUS = [0, 10, 30, 100, 300], NAME = { west: "West Antarctica", greenland: "Greenland" };
  const WORDS = "none one two three four five six seven eight nine".split(" "), word = (n) => WORDS[n] || String(n), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const row = (s, stop, d) => D.late[s].cases.find((c) => c[0] === stop && c[1] === d), W = row("west", 2026, 100), G = row("greenland", 2026, 100);

  // ---------- how long to wait, by how late harmless ice answers and by which test ----------
  let pace = 100;
  const simple = (s, t) => { const c = row(s, 2026, pace); return TAUS[t] === 0 ? c[2] : c[4][t] && c[4][t][0]; }, better = (s, tau, d = pace) => (tau === "unknown" ? D.shape[s].unknown[d] : D.shape[s].knows[tau][d])[1];
  function drawWait() {
    const thin = narrow(), w = thin ? 390 : 1000, L = thin ? 8 : 210, R = thin ? 74 : 130, ROW = thin ? 66 : 50, TOP = 46, ROWS = [...TAUS, "unknown"], H = TOP + ROWS.length * ROW + 30, MAX = 400, svg = $("wait"); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${w} ${H}`);
    const X = (v) => L + v / MAX * (w - L - R), end = TOP + ROWS.length * ROW, side = w - R + 14;
    el(svg, "text", { x: 4, y: 14 }, thin ? "years after the warming stops" : "harmless ice answers"); if (!thin) el(svg, "text", { x: L, y: 14 }, "years after the warming stops until the record can tell");
    el(svg, "text", { x: side, y: 14 }, thin ? "simple" : "by the simple"); el(svg, "text", { x: side, y: 29 }, "test");
    for (let v = 0; v <= 400; v += 100) { el(svg, "line", { class: v ? "grid" : "zero", x1: X(v), x2: X(v), y1: TOP - 8, y2: end }); el(svg, "text", { x: X(v), y: end + 18, "text-anchor": v ? "middle" : "start" }, v); }
    el(svg, "line", { class: "stopline", x1: X(80), x2: X(80), y1: TOP - 8, y2: end }); el(svg, "text", { x: X(80) + 5, y: TOP - 12 }, "a lifetime, 80 years");
    ROWS.forEach((tau, t) => {
      const y = TOP + t * ROW, label = tau === "unknown" ? "nobody knows how slowly" : tau ? `in ${tau} years` : "at once"; el(svg, "text", { class: "strong", x: thin ? L : L - 14, y: thin ? y + 14 : y + 28, "text-anchor": thin ? "start" : "end" }, label);
      ["west", "greenland"].forEach((s, j) => {
        const old = tau === "unknown" ? undefined : simple(s, t), v = better(s, tau), at = y + (thin ? 28 : 14) + j * (thin ? 19 : 19), c = s === "west" ? "var(--fg)" : "var(--follows)";
        const says = old === undefined ? "never sure" : old === null ? "over 600" : String(old), g = el(svg, "g", { "data-s": s, "data-tau": tau, "data-simple": says, "data-better": v });
        if (old !== undefined) el(g, "rect", { x: X(0), y: at - 7, width: X(Math.min(old === null ? MAX : old, MAX)) - X(0), height: 14, fill: c, opacity: .17 });
        el(g, "line", { x1: X(0), x2: X(v), y1: at, y2: at, stroke: c, "stroke-width": 3 }); el(g, "circle", { cx: X(v), cy: at, r: 5, fill: c });
        el(g, "text", { class: "strong", x: X(v) + 10, y: at + 4 }, v); el(g, "text", { x: side, y: at + 4 }, says);
        el(g, "title", {}, `${NAME[s]}, harmless ice answers ${tau === "unknown" ? "nobody knows how slowly" : tau ? "in " + tau + " years" : "at once"}: the better test tells after about ${v} years, the simple one ${old === undefined ? "gives no alarm to trust" : old === null ? "not within 600 years" : "after " + old}`);
      });
    });
  }
  buttons($("wt-pace"), [["50", "50"], ["100", "100"], ["200", "200 years"]], "100", (k) => { pace = +k; drawWait(); });

  // ---------- figures in the text ----------
  const finer = ["west", "greenland"].flatMap((s) => TAUS.slice(1).map((t) => -D.fits[s][t])), all = (s, t) => D.late[s].cases.map((c) => c[3][t]);
  const SE = "standard_errors_above_where_2_are_needed", KEEP = "first years keep their slope", BOTH = "slope taken off the first years", STRICT = "stricter", A = D.sea["antarctic 2015"], N = D.sea["arctic 2025"], under = (v) => (v < 1 ? "fewer than 1" : r0(v));
  const known = (s, d = 100) => TAUS.map((tau) => better(s, tau, d)), span = (v) => `${Math.min(...v)} to ${Math.max(...v)}`, big = (v) => Math.round(-v).toLocaleString("en-US");
  const text = {
    "lt-w10": r0(W[3][1]), "lt-g10": r0(G[3][1]), "lt-w10b": r0(W[3][1]), "lt-g10b": r0(G[3][1]), "sh-w": better("west", "unknown", 100), "sh-g": better("greenland", "unknown", 100), "sh-wk": span(known("west")), "sh-gk": span(known("greenland")),
    "sh-sw": span(known("west").map((v) => better("west", "unknown", 100) - v)), "sh-sg": span(known("greenland").map((v) => better("greenland", "unknown", 100) - v)), "sh-sw5": span(known("west", 50).map((v) => better("west", "unknown", 50) - v)), "sh-sg5": span(known("greenland", 50).map((v) => better("greenland", "unknown", 50) - v)), "sh-ww": span([...known("west"), better("west", "unknown", 100)]), "sh-wg": span([...known("greenland"), better("greenland", "unknown", 100)]),
    "sh-now": r0(-D.losses.west[30][0]), "sh-end10": big(D.losses.west[10][1]), "sh-end30": big(D.losses.west[30][1]), "sh-end100": big(D.losses.west[100][1]), "sh-end300": big(D.losses.west[300][1]), "sh-second": D.shape.apart ? `within ${D.shape.apart} years of ours` : "within a year of ours",
    "lt-worse": `${f(Math.min(...finer), 1)} to ${f(Math.max(...finer), 1)}`, "lt-lo": r0(Math.min(...all("west", 1), ...all("greenland", 1))), "lt-hi": r0(Math.max(...all("west", 1), ...all("greenland", 1))),
    "sc-se": f(A.means[STRICT][SE][0], 2), "sc-se2": f(A.means[STRICT][SE][0], 2), "sc-arc": f(N.means[BOTH][SE][0], 2), "sc-arc2": f(N.means[BOTH][SE][0], 2), "sc-ar4": f(N.lines[BOTH][SE][0], 2), "sc-ar5": f(N.lines[BOTH][SE][0], 2),
    "sc-any": r0(A.means[KEEP].any), "sc-three": r0(A.means[KEEP].as_many_or_more), "sc-anys": r0(A.means[STRICT].any), "sc-two": r0(A.means[STRICT].as_many_or_more), "sc-anyn": r0(N.means[KEEP].any), "sc-anyb": r0(N.means[BOTH].any), "sc-anyl": r0(N.lines[KEEP].any), "sc-lines": r0(A.lines[KEEP].as_many_or_more),
    "kd-move": D.kinds.both_readers.movement, "kd-change": D.kinds.both_readers.change, "kd-loss": D.kinds.both_readers.loss, "kd-follows": D.kinds.both_readers.follows };
  for (const k in text) if ($(k)) put(k, text[k]);

  // ---------- the last predictions ----------
  const V = D.verdicts, P = [["P232", "On both long records ice that answers in 10, 30, 100 or 300 years fits as well as ice that answers at once, within 1.92 log-likelihood units.", `All eight fit, each by ${f(Math.min(...finer), 1)} to ${f(Math.max(...finer), 1)} units better than ice that answers at once.`],
    ["P233", "If harmless ice answers in ten years, the alarm read 57 and 84 years after the stop is false in at least 20 of 100 cases, for both sheets.", `${f(W[3][1], 1)} of 100 in West Antarctica, ${f(G[3][1], 1)} in Greenland.`],
    ["P234", "If it answers in thirty years, telling it from the runaway takes more than a hundred years after the stop, in the best case, for both sheets.", `As it was fixed, by the simple test and the best choice of years: ${W[4][2][0]} in West Antarctica, ${G[4][2][0]} in Greenland (${D.spread.west[30].join(" to ")} and ${D.spread.greenland[30].join(" to ")} over seven runs of two programs). By the better test, thought of afterwards: about ${better("west", 30, 100)} and ${better("greenland", 30, 100)}, so not in West Antarctica.`]];
  for (const [id, said, found] of P) {
    const tr = document.createElement("tr"); tr.dataset.pred = id; tr.dataset.held = V[id];
    [id, said, V[id], found].forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; if (i === 2) td.className = V[id]; tr.appendChild(td); }); $("ptable").appendChild(tr);
  }
  drawWait(); let was = narrow(); window.addEventListener("resize", () => { if (narrow() !== was) { was = narrow(); drawWait(); } });
})();
