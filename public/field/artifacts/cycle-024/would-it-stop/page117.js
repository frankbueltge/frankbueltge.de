// Check 117, the page: the sentences as four readers have them, the spans by what they time, the tests month by month, the open winters, and what the check found.
(function () {
  "use strict";
  const D = window.DATA117, { $, el, put, buttons, narrow, f, r0, minus } = window.DRAW, C = D.census, ROWS = C.rows, M = D.months;
  const th = (v) => Math.round(v).toLocaleString("en-US"), sum = (a) => a.reduce((x, y) => x + y, 0), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const WORDS = "none one two three four five six seven eight nine".split(" "), word = (n) => WORDS[n] || String(n);
  const EL = { A: "Antarctica", G: "Greenland", I: "ice sheets in general", P: "permafrost", B: "ice sheets and permafrost" };

  // ---------- the sentences ----------
  const only = (r) => !r.times && !r.whom && !r.no && !r.runs_on && !r.not_back;
  const KEEP = { years: (r) => r.times, whom: (r) => r.whom, on: (r) => r.runs_on, back: (r) => r.not_back, no: (r) => r.no, hit: (r) => r.hit, takes: (r) => r.takes, word: only, all: () => 1 };
  const LABEL = { years: "say for how long", whom: "say by whose time", on: "say the loss goes on", back: "say it does not come back", no: "only ask, or deny it", hit: "name who is hit", takes: "say only how long the loss takes", word: "say none of the first five", all: "all" };
  const n = Object.fromEntries(Object.entries(KEEP).map(([k, q]) => [k, ROWS.filter(q).length]));
  const look = (r) => (r.times ? "cy" : r.whom ? "cw" : r.no ? "cq" : r.runs_on || r.not_back ? "cs" : "cn"), ORDER = "cy cw cs cq cn".split(" ");
  let show = "years", cur = 0; const cells = [], inShow = () => ROWS.map((r, i) => i).filter((i) => KEEP[show](ROWS[i]));
  const TIMES = { after: "how long the loss goes on", back: "how long until it is back", open: "tied to the word, without saying what it times" };
  function drawCensus() {
    const thin = narrow(), W = thin ? 390 : 1000, L = thin ? 6 : 200, size = thin ? 17 : 19, per = Math.floor((W - L - 6) / size), svg = $("census"); svg.replaceChildren(); cells.length = 0; let y = 6;
    for (const k of "AGIPB") {
      const mine = ROWS.map((r, i) => i).filter((i) => ROWS[i].el === k); mine.sort((a, b) => ORDER.indexOf(look(ROWS[a])) - ORDER.indexOf(look(ROWS[b])) || (ROWS[a].year || 0) - (ROWS[b].year || 0));
      if (thin) { el(svg, "text", { x: L, y: y + 11 }, `${EL[k]}, ${mine.length}`); y += 17; } else { el(svg, "text", { x: L - 10, y: y + 13, "text-anchor": "end" }, `${EL[k]}, ${mine.length}`); }
      mine.forEach((i, j) => { const c = el(svg, "rect", { x: L + (j % per) * size, y: y + Math.floor(j / per) * size, width: size - 3, height: size - 3, rx: 2, "data-i": i }); c.addEventListener("click", () => { cur = i; if (!KEEP[show](ROWS[i])) { show = "all"; pick.show("all"); } mark(); }); cells[i] = c; });
      y += Math.ceil(mine.length / per) * size + 8;
    }
    svg.setAttribute("viewBox", `0 0 ${W} ${y}`); mark();
  }
  function mark() {
    ROWS.forEach((r, i) => cells[i].setAttribute("class", look(r) + (KEEP[show](r) ? "" : " dim") + (i === cur ? " now" : "")));
    const r = ROWS[cur], list = inShow(); $("c-text").dataset.i = cur;
    put("c-s", r.s); put("c-where", `${r.title}${r.year ? ", " + r.year : ""}. ${cap(EL[r.el])}.`); $("c-doi").href = r.doi;
    put("c-mark", [r.times ? `For how long: “${r.span}”${r.elsewhere ? ", said elsewhere in the same summary" : ""}; ${TIMES[r.times]}.` : r.takes ? `For how long: not said. How long the loss takes, or when it comes: “${r.takes}”.` : "For how long: not said.",
      r.whom ? `By whose time: “${r.whom}”.` : r.hit ? `By whose time: not said. Hit: “${r.hit}”.` : "By whose time: not said.",
      r.no ? (r.claim === "denies" ? "It denies the word." : "It asks.") : [r.runs_on ? "It says that the loss goes on." : "", r.not_back ? "It says that the ice does not come back." : ""].filter(Boolean).join(" ")].filter(Boolean).join(" "));
    put("c-count", `${list.indexOf(cur) + 1} of ${list.length}`);
  }
  const pick = buttons($("c-show"), Object.keys(LABEL).map((k) => [k, k === "all" ? `all ${n.all}` : `${LABEL[k]} (${n[k]})`]), show, (k) => { show = k; cur = inShow()[0]; mark(); });
  const go = (d) => { const l = inShow(), at = l.indexOf(cur); cur = l[(at + d + l.length) % l.length]; mark(); };
  $("c-next").addEventListener("click", () => go(1)); $("c-prev").addEventListener("click", () => go(-1)); cur = inShow()[0];

  // ---------- the spans, by what they time ----------
  const KIND = ["after", "back", "open"], spans = ROWS.filter((r) => r.covers).sort((a, b) => KIND.indexOf(a.times) - KIND.indexOf(b.times) || a.covers[0] - b.covers[0] || (a.covers[1] || 1e5) - (b.covers[1] || 1e5));
  const HEAD = { after: "how long the loss goes on after the push has ended", back: "how long until it is back", open: "years tied to the word, without saying which" };
  function drawSpans() {
    const years = window.DRAW.years, thin = narrow(), W = thin ? 390 : 1000, L = thin ? 8 : 430, R = 14, ROW = thin ? 32 : 21, GAP = 24, TOP = 26, svg = $("spans"), H = TOP + spans.length * ROW + 3 * GAP + 24; svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const X = (v) => L + (Math.log10(v) - 1) / 3 * (W - L - R);
    el(svg, "text", { x: 4, y: 14 }, thin ? "years" : "what the text says, and the years it covers");
    for (const v of [10, 100, 1000, 10000]) { el(svg, "line", { class: "grid", x1: X(v), x2: X(v), y1: TOP - 4, y2: H - 20 }); el(svg, "text", { x: X(v), y: H - 5, "text-anchor": v === 10 ? "start" : v === 10000 ? "end" : "middle" }, th(v)); }
    let y = TOP, was = "";
    for (const r of spans) {
      if (r.times !== was) { was = r.times; el(svg, "text", { class: "strong", x: 4, y: y + 15 }, HEAD[was]); y += GAP; }
      const words = `${EL[r.el]}: ${r.span}`, k = "s" + r.times;
      el(svg, "text", { x: thin ? L : L - 10, y: thin ? y + 11 : y + 13, "text-anchor": thin ? "start" : "end" }, words);
      const b = el(svg, "rect", { class: k, x: X(r.covers[0]).toFixed(1), y: thin ? y + 16 : y + 5, width: (r.covers[1] ? X(r.covers[1]) - X(r.covers[0]) : 26).toFixed(1), height: 9, "data-times": r.times });
      if (!r.covers[1]) for (const d of [30, 37, 44]) if (X(r.covers[0]) + d < W - R) el(svg, "rect", { class: k, x: (X(r.covers[0]) + d).toFixed(1), y: thin ? y + 16 : y + 5, width: 3, height: 9 });
      el(b, "title", {}, `${r.title} (${r.year})`); y += ROW;
    }
    el(svg, "line", { class: "stopline", x1: X(years), x2: X(years), y1: TOP - 6, y2: H - 20 });
    const sure = spans.filter((r) => r.covers[0] >= years).length, s = $("spans-says"); s.dataset.beyond = sure; s.dataset.n = spans.length;
    s.textContent = `${sure === 0 ? "None" : sure} of the ${spans.length} texts that give a number ${sure < 2 ? "means" : "mean"} at least ${th(years)} years.`;
  }
  $("back-h").addEventListener("input", drawSpans);

  // ---------- the seven tests, month by month ----------
  const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  let how = "means";                                          // follows the buttons of the figure above
  function drawMonths() {
    const per = (v) => (v < 1 ? "fewer than 1" : r0(v)), a = M.arctic[how], b = M.antarctic[how];
    put("mo-says", `Levelled out by each month's ${how === "means" ? "mean" : "own trend"}: ${a.readings} of 84 readings sound in the Arctic, ${b.readings} in the Antarctic. With nothing coming, as many sound in ${per(a.chance_of_as_many)} and in ${per(b.chance_of_as_many)} of 100 cases.`);
    const thin = narrow(), W = thin ? 390 : 1000, L = thin ? 8 : 200, R = 8, step = (W - L - R) / 12, ROW = thin ? 13 : 14, H0 = 7 * ROW + 40, svg = $("sea-months"); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${2 * H0 + (thin ? 40 : 8)}`);
    ["arctic", "antarctic"].forEach((k, j) => {
      const q = M[k], y0 = j * (H0 + (thin ? 18 : 0)) + (thin ? 20 : 8);
      if (thin) el(svg, "text", { class: "strong", x: L, y: y0 - 5 }, `${cap(k)}, to the end of ${q.end}`);
      else { el(svg, "text", { class: "strong", x: L - 12, y: y0 + 3 * ROW, "text-anchor": "end" }, cap(k)); el(svg, "text", { x: L - 12, y: y0 + 3 * ROW + 16, "text-anchor": "end" }, `to the end of ${q.end}`); }
      q[how].sound.forEach((s, m) => {
        const k7 = sum(s), blind = q[how].no_alarm_line[m], x = L + m * step + 2;
        for (let t = 0; t < 7; t++) { const on = t < k7, c = el(svg, "rect", { class: on ? "cell1" : t >= 7 - blind ? "cellx" : "cell0", x: x.toFixed(1), y: y0 + (6 - t) * ROW, width: (step - 4).toFixed(1), height: ROW - 2, "data-m": m, "data-k": k }); el(c, "title", {}, `${MONTHS[m]}, ${cap(k)}: ${word(k7)} of seven sound; at least one by chance in ${r0(q[how].chance_in_one_month[m])} of 100`); }
        el(svg, "text", { x: (x + step / 2 - 2).toFixed(1), y: y0 + 7 * ROW + 13, "text-anchor": "middle" }, thin ? MONTHS[m][0] : MONTHS[m]);
      });
    });
  }

  $("sea-level").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { how = b.dataset.k; drawMonths(); } });

  // ---------- winters that did not close the ground ----------
  const GROUND = window.DATA118.ground, DOUBTED = { TSA_0117: 2023 };     // since state 4 counted without two faulty stretches (ground118.py); Tsaté from 2023 on is doubted by its own network
  const LINES = Object.keys(GROUND).sort((a, b) => a - b), Y0 = 1996, Y1 = 2025; let line = "+0.00";
  const deg = (k) => (+k === 0 ? "0" : (+k > 0 ? "+" : "−") + Math.abs(+k).toFixed(2)) + " °C";
  function drawWinters() {
    const g = GROUND[line], thin = narrow(), W = thin ? 390 : 1000, L = thin ? 8 : 230, R = 8, size = (W - L - R) / (Y1 - Y0 + 1), ROW = thin ? 34 : 22, TOP = 22, svg = $("winters"), H = TOP + g.rows.length * ROW + 6; svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    for (let y = 2000; y <= Y1; y += 5) el(svg, "text", { x: L + (y - Y0 + .5) * size, y: 13, "text-anchor": "middle" }, y);
    [...g.rows].sort((a, b) => a.site.localeCompare(b.site) || a.hole.localeCompare(b.hole)).forEach((r, j) => {
      const y = TOP + j * ROW + (thin ? 14 : 0), name = `${r.site} ${r.hole.split("_")[1]}, ${th(r.metres)} m`;
      el(svg, "text", { x: thin ? L : L - 10, y: thin ? y - 3 : y + 13, "text-anchor": thin ? "start" : "end" }, name);
      for (let t = Y0; t <= Y1; t++) {
        const s = r.states[t], c = el(svg, "rect", { class: s === undefined || s === null ? "cellx" : ["cell0", "half", "cell1"][s], x: (L + (t - Y0) * size + .8).toFixed(1), y, width: (size - 1.6).toFixed(1), height: 17, "data-hole": r.hole, "data-y": t });
        el(c, "title", {}, `${name}, winter ${t - 1}/${String(t).slice(2)}: ${s === undefined || s === null ? "not read" : ["closed", "open by one of the two rules", "stayed open"][s]}${t >= DOUBTED[r.hole] && s !== undefined && s !== null ? "; its network calls the reading unreliable" : ""}`);
        if (t >= DOUBTED[r.hole] && s !== undefined && s !== null) el(svg, "rect", { class: "doubt", x: (L + (t - Y0) * size + 1.6).toFixed(1), y: y + .8, width: (size - 3.2).toFixed(1), height: 15.4 });
      }
    });
    const o = g.sure, says = $("w-says"); Object.assign(says.dataset, { single: `${o.single.closed_again}/${o.single.n}`, more: `${o.two_or_more.closed_again}/${o.two_or_more.n}` });
    says.textContent = `Counted as thawed from ${deg(line)} on. ${o.single.n ? `Single open winters: ${o.single.n}, and ${o.single.closed_again === o.single.n ? "each was" : o.single.closed_again + " were"} followed by one that closed.` : "No single open winters."} Two or more in a row: ${o.two_or_more.n}, and ${o.two_or_more.closed_again || "none"} of them ended in a closed one.`;
  }
  buttons($("w-line"), LINES.map((k) => [k, deg(k)]), line, (k) => { line = k; drawWinters(); });

  // ---------- figures in the text ----------
  const A = C.agreement, cd = A["C and D"], at = A.Atelier, F = D.full_texts, S = M.antarctic, N = M.arctic, both = (q) => `${f(Math.min(q.C.kappa, q.D.kappa), 2)} to ${f(Math.max(q.C.kappa, q.D.kappa), 2)}`;
  const text = {
    "k-n": C.counted, "k-n2": C.counted, "k-n3": C.counted, "k-years": n.years, "k-y": n.years, "k-y2": n.years, "k-whom": word(n.whom), "k-w": n.whom, "k-ytexts": C.how_long.texts, "k-else": ROWS.filter((r) => r.times && r.elsewhere).length, "k-recent": C.since_2025.how_long, "k-recentn": C.since_2025.n,
    "k-hit": n.hit, "k-hitlong": cap(word(ROWS.filter((r) => r.hit && r.times).length)), "k-in": C.came_in, "k-green": C.by_element.G.n, "k-no": n.no, "k-on": n.on, "k-back": n.back, "k-word": n.word, "k-only": word(F.counts["summary is all there is"]), "k-open": cap(word(F.counts.opened)), "k-open2": F.counts.opened, "k-shut": 60 - F.counts.opened - F.counts["summary is all there is"],
    "k-after": cap(word(C.how_long.times.after)), "k-ret": word(C.how_long.times.back), "k-opn": word(C.how_long.times.open), "k-tie": C.two_against_two.in + C.two_against_two.out, "k-ktake": f(cd["takes the sentence"].kappa, 2), "k-kyears": f(cd["for how long"].kappa, 2), "k-kwhom": f(cd["by whose time"].kappa, 2), "k-khit": f(cd["who is hit"].kappa, 2),
    "k-kon": f(cd["goes on"].kappa, 2), "k-kback": f(cd["does not come back"].kappa, 2), "k-aton": both(at["goes on"]), "k-atback": both(at["does not come back"]), "k-airw": f(D.air.west.colder, 1), "k-airg": f(D.air.greenland.colder, 1), "k-deaf": r0(100 - N.letting_go_whole_record), "k-deaf2": r0(100 - S.letting_go_whole_record),
    "mo-s": S.means.readings, "mo-blind": sum(S.means.no_alarm_line), "mo-blind2": word(sum(N.means.no_alarm_line)), "mo-sm": word(S.means.months_with_any), "mo-sc": Math.ceil(S.means.chance_of_as_many), "mo-a": word(N.means.readings), "mo-ac": r0(N.means.chance_of_as_many), "mo-deaf": r0(100 - N.letting_go_in_one_month[8]), "w-fixed": word(GROUND["+0.00"].as_fixed.two_or_more.n), "w-upper": word(GROUND["+0.00"].uppermost.two_or_more.n), "w-upper1": word(GROUND["+0.00"].uppermost.two_or_more.closed_again),
    "mo-la": N.lines.readings, "mo-ls": S.lines.readings, "mo-lac": r0(N.lines.chance_of_as_many), "mo-lsc": Math.ceil(S.lines.chance_of_as_many) };
  for (const k in text) put(k, text[k]);

  // ---------- what the check found ----------
  const T = D.table; for (const [said, how, verdict, found] of T) {
    const tr = document.createElement("tr"); tr.dataset.verdict = verdict;
    [said, how, verdict, found].forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; if (i === 2) td.className = verdict === "held" ? "held" : verdict === "corrected" ? "failed" : ""; tr.appendChild(td); }); $("ktable").tBodies[0].appendChild(tr);
  }
  const V = D.verdicts, P = [["P229", "Fewer than one in ten of the counted sentences say for how long, and at least half of those leave open what the years time.", `${n.years} of ${C.counted} do, ${f(C.how_long.per_100, 1)} in 100. Of these ${n.years}, ${word(C.how_long.times.open)} leave it open.`],
    ["P230", "Of the drawn texts whose full text opens, fewer than half say anywhere for how long.", `${cap(word(F.say_for_how_long.length))} of ${F.counts.opened} does.`],
    ["P231", "On the Arctic Septembers to 2025 no test sounds; on the Antarctic Decembers, Januaries or Februaries to 2015 at least one does.", `None in the Arctic. In the Antarctic ${word(sum(S.means.sound[11]))} in December, ${word(sum(S.means.sound[0]))} in January, ${word(sum(S.means.sound[1]))} in February.`]];
  for (const [id, said, found] of P) {
    const tr = document.createElement("tr"); tr.dataset.pred = id; tr.dataset.held = V[id];
    [id, said, V[id], found].forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; if (i === 2) td.className = V[id]; tr.appendChild(td); }); $("ptable").appendChild(tr);
  }

  function drawAll() { drawCensus(); drawSpans(); drawMonths(); drawWinters(); }
  drawAll();
  let was = narrow(); window.addEventListener("resize", () => { if (narrow() !== was) { was = narrow(); drawAll(); } });
})();
