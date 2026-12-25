// Study 116, the page: seven tests on daily sea ice, one borehole on New Year's Day, and what "irreversible" says of years and people.
(function () {
  "use strict";
  const D = window.DATA116, { $, el, put, path, buttons, narrow, f, r0, minus } = window.DRAW;
  const th = (v) => Math.round(v).toLocaleString("en-US"), WORDS = "no one two three four five six seven".split(" "), many = (n) => (n === 0 ? "none" : WORDS[n]);
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  // ---------- sea ice: stand at the end of a year ----------
  const SEA = D.sea_ice, YEARS = D.read_at, FIRST = 1979, LAST = YEARS[YEARS.length - 1];
  const TEST = ["swings · Boulton 2014", "memory · Boulton 2014", "swings · Boers 2021", "memory · Boers 2021", "pull back · Boers 2021", "swings · Ditlevsen 2023", "memory · Ditlevsen 2023"];
  const sounding = (name, y) => sum(soundsAt(name, y));
  let year = 2015, level = "means";                         // how the seasons are levelled out: each month's mean, or its own straight line
  const soundsAt = (name, y) => (level === "means" ? SEA[name].readings[y].sound : SEA[name].lines.readings[y].sound);
  function anomalies(name, last) {                          // from each calendar month its mean, or its straight line, of the years known by then
    const m = D.months[name].slice(0, last - FIRST + 1), off = Array.from({ length: 12 }, (_, j) => {
      const p = m.map((r, i) => [i, r[j]]).filter((x) => x[1] !== null), mi = sum(p.map((x) => x[0])) / p.length, mv = sum(p.map((x) => x[1])) / p.length;
      const b = level === "means" ? 0 : sum(p.map((x) => (x[0] - mi) * (x[1] - mv))) / sum(p.map((x) => (x[0] - mi) ** 2));
      return (i) => mv + b * (i - mi);
    });
    return m.flatMap((r, i) => r.map((v, j) => (v === null ? null : v - off[j](i))));
  }
  function drawSea() {
    for (const name of ["arctic", "antarctic"]) {
      const thin = narrow(), W = thin ? 390 : 1000, L = 34, R = 10, TOP = 30, PLOT = thin ? 150 : 170, ROW = thin ? 15 : 14, H = TOP + PLOT + 26 + 7 * ROW + 8;
      const svg = $("sea-" + name); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const X = (t) => L + (t - FIRST) / (LAST + 1 - FIRST) * (W - L - R), Y = (v) => TOP + (3 - v) / 6 * PLOT, base = TOP + PLOT + 26;
      el(svg, "text", { x: 4, y: 16 }, thin ? (level === "means" ? "million km² above or below the month's mean" : "million km² above or below the month's line") : `sea ice, million square kilometres above or below the calendar month's ${level === "means" ? "mean" : "own straight line"}`);
      for (let v = -3; v <= 3; v += 1) { el(svg, "line", { class: v ? "grid" : "zero", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }); if (v % (thin ? 3 : 1) === 0) el(svg, "text", { x: L - 5, y: Y(v) + 4, "text-anchor": "end" }, minus(String(v))); }
      for (let y = 1980; y <= 2025; y += thin ? 10 : 5) el(svg, "text", { x: X(y + .5), y: TOP + PLOT + 16, "text-anchor": "middle" }, y);
      let run = []; const a = anomalies(name, year), flush = () => { if (run.length > 1) el(svg, "path", { class: "meas", d: path(run) }); run = []; };
      a.forEach((v, i) => { if (v === null) flush(); else run.push([X(FIRST + (i + .5) / 12), Y(v)]); }); flush();
      const now = X(year + 1);
      if (year < LAST) {
        el(svg, "rect", { class: "watch", x: now, y: TOP, width: W - R - now, height: PLOT });
        if (W - R - now > 92) el(svg, "text", { x: (now + W - R) / 2, y: TOP + PLOT / 2 + 4, "text-anchor": "middle" }, "not yet known");
      }
      TEST.forEach((t, j) => {
        el(svg, "text", { class: "rowname", x: X(1998) - 8, y: base + j * ROW + ROW - 4, "text-anchor": "end" }, t);
        for (const y of YEARS) {
          const on = soundsAt(name, y)[j], c = el(svg, "rect", { class: y > year ? "cellx" : on ? "cell1" : "cell0", x: (X(y) + .7).toFixed(1), y: base + j * ROW + 1, width: (X(y + 1) - X(y) - 1.4).toFixed(1), height: ROW - 2, "data-y": y, "data-t": j });
          if (y <= year) el(c, "title", {}, `${t}, read at the end of ${y}: ${on ? "sounds" : "silent"}`);
        }
      });
      el(svg, "line", { class: "stopline", x1: now, x2: now, y1: TOP - 6, y2: base + 7 * ROW });
    }
    put("sea-yearv", `end of ${year}`); $("sea-year").value = year; $("sea-year").setAttribute("aria-valuetext", `end of ${year}`);
    const n = sounding("arctic", year), s = sounding("antarctic", year), at = YEARS.indexOf(year), says = $("sea-says"); says.dataset.arctic = n; says.dataset.antarctic = s;
    says.textContent = `Read at the end of ${year}: ${many(n)} of the seven tests ${n === 1 ? "sounds" : "sound"} in the Arctic, ${many(s)} in the Antarctic.` + (level === "means" ? ` On made records with nothing coming, at least one sounds at such a reading in ${r0(SEA.arctic.made_any_at_each_reading[at])} of 100 cases for the Arctic and in ${r0(SEA.antarctic.made_any_at_each_reading[at])} for the Antarctic.` : "");
    $("sea-next").textContent = year === LAST ? "Back to the end of 2015" : "Show what came next";
  }
  buttons($("sea-level"), [["means", "by each month's mean"], ["lines", "by each month's own trend"]], level, (k) => { level = k; drawSea(); });
  $("sea-year").min = YEARS[0]; $("sea-year").max = LAST;
  $("sea-year").addEventListener("input", (e) => { year = +e.target.value; drawSea(); });
  $("sea-next").addEventListener("click", () => { year = year === LAST ? 2015 : LAST; drawSea(); });

  // ---------- one borehole on New Year's Day ----------
  const NY = D.new_year;
  function drawNewYear() {
    const thin = narrow(), W = thin ? 390 : 1000, L = thin ? 8 : 250, R = 8, size = (W - L - R) / 27, svg = $("newyear"), rows = [["without the doubted", "without the doubted thermometers"], ["all", "all thermometers"]], step = thin ? 44 : 34, H = 26 + rows.length * step + 4;
    svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    for (let y = 1999; y <= 2025; y++) if (thin ? y % 5 === 0 : y % 2 === 1) el(svg, "text", { x: L + (y - 1999 + .5) * size, y: 14, "text-anchor": "middle" }, y);
    rows.forEach(([k, label], j) => {
      const top = 24 + j * step + (thin ? 14 : 0);
      el(svg, "text", { x: thin ? L : L - 10, y: thin ? top - 4 : top + 16, "text-anchor": thin ? "start" : "end" }, label);
      for (let y = 1999; y <= 2025; y++) {
        const read = !D.not_read.includes(y), open = NY[k].open.includes(y), never = NY[k].never_closed.includes(y);
        const c = el(svg, "rect", { class: !read ? "cellx" : open ? "cell1" : "cell0", x: (L + (y - 1999) * size + 1).toFixed(1), y: top, width: (size - 2).toFixed(1), height: 22, "data-k": k });
        el(c, "title", {}, `1 January ${y}: ${!read ? "not read" : open ? (never ? "gap open, and it did not close that winter" : "gap open, and it closed later that winter") : "no gap"}`);
        if (read && never) el(svg, "rect", { class: "never", x: (L + (y - 1999) * size + 2).toFixed(1), y: top + 1, width: (size - 4).toFixed(1), height: 20 });
      }
    });
  }

  // ---------- putting the ice back ----------
  const BACK = D.putting_back, NAME = { west: "West Antarctica", greenland: "Greenland" }, HORIZON = [10, 15, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 500, 700, 1000, 1200, 1500, 2000, 3000, 5000, 10000];
  const spans = [], seen = new Set();
  for (const r of D.census.rows) if (r.covers && !seen.has(r.title)) { seen.add(r.title); spans.push(r); }
  spans.sort((a, b) => a.covers[0] - b.covers[0] || (a.covers[1] || 1e5) - (b.covers[1] || 1e5));
  let h = HORIZON.indexOf(80);
  const balances = (k) => window.DATA115.records["long " + k];
  function drawBack() {
    const years = HORIZON[h], thin = narrow(), W = thin ? 390 : 1000, L = thin ? 10 : 130, R = 14, svg = $("back"), ROW = thin ? 96 : 84, H = 34 + 2 * ROW + 22; svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const lo = -450, hi = 650, X = (v) => L + (v - lo) / (hi - lo) * (W - L - R);
    el(svg, "text", { x: 4, y: 14 }, thin ? "billion tonnes a year: lost ← 0 → gained" : "billion tonnes of ice a year, lost to the left of 0, gained to the right");
    for (let v = -400; v <= 600; v += 200) { el(svg, "line", { class: v ? "grid" : "zero", x1: X(v), x2: X(v), y1: 24, y2: H - 20 }); el(svg, "text", { x: X(v), y: H - 5, "text-anchor": "middle" }, (v > 0 ? "+" : "") + minus(String(v))); }
    ["west", "greenland"].forEach((k, j) => {
      const b = BACK[k], q = balances(k), y0 = 34 + j * ROW, mid = y0 + (thin ? 46 : 36), need = b.lost / years;
      el(svg, "text", { class: "strong", x: thin ? L : L - 12, y: thin ? y0 + 10 : mid + 4, "text-anchor": thin ? "start" : "end" }, NAME[k]);
      q.balance.forEach((v, i) => { const c = el(svg, "circle", { class: "yeardot", cx: X(v).toFixed(1), cy: mid + ((i * 7) % 5 - 2) * 4, r: 3 }); el(c, "title", {}, `${q.years[i]}: ${f(v, 0)} billion tonnes`); });
      el(svg, "line", { class: "besterr", x1: X(b.best_ten - b.best_ten_error), x2: X(b.best_ten + b.best_ten_error), y1: mid, y2: mid });
      el(svg, "line", { class: "best", x1: X(b.best_ten), x2: X(b.best_ten), y1: mid - 20, y2: mid + 20 });
      const off = need > hi, x = off ? W - R : X(need);
      el(svg, "line", { class: "told", x1: x, x2: x, y1: mid - 20, y2: mid + 20, "data-need": k });
      const left = x > W - 190; el(svg, "text", { class: "strong", x: x + (left ? -5 : 5), y: mid - 22, "text-anchor": left ? "end" : "start" }, `needed: +${need < 10 ? f(need, 1) : th(need)}`);
    });
    const says = $("back-says"), g = BACK.greenland, w = BACK.west; put("back-v", `${th(years)} years`); $("back-h").setAttribute("aria-valuetext", `${th(years)} years`);
    says.dataset.west = f(w.lost / years, 1); says.dataset.greenland = f(g.lost / years, 1);
    const against = (b, need) => (b.best_ten <= 0 ? `Its best ten years in a row, ${b.best_ten_from} to ${b.best_ten_to}, still lost ${f(-b.best_ten, 0)} a year.` : `Its best ten years in a row, ${b.best_ten_from} to ${b.best_ten_to}, gained ${f(b.best_ten, 0)} a year, ${need > b.best_ten ? "too little" : "enough"}.`);
    const n = (v) => (v < 10 ? f(v, 1) : th(v));
    says.textContent = `To have back within ${th(years)} years what it lost from ${w.first} to ${w.last}, West Antarctica would have to gain ${n(w.lost / years)} billion tonnes every year. ${against(w, w.lost / years)} Greenland would have to gain ${n(g.lost / years)}. ${against(g, g.lost / years)}`;
    drawSpans(years);
  }
  const EL = { A: "Antarctica", G: "Greenland", I: "ice sheets in general", P: "permafrost", B: "ice sheets and permafrost" };
  function drawSpans(years) {
    const thin = narrow(), W = thin ? 390 : 1000, L = thin ? 8 : 430, R = 14, ROW = thin ? 32 : 21, TOP = 26, svg = $("spans"), H = TOP + spans.length * ROW + 24; svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const X = (v) => L + (Math.log10(v) - 1) / 3 * (W - L - R);
    el(svg, "text", { x: 4, y: 14 }, thin ? "years during which it cannot be undone" : "what the text says, and the years it covers");
    for (const v of [10, 100, 1000, 10000]) { el(svg, "line", { class: "grid", x1: X(v), x2: X(v), y1: TOP - 4, y2: H - 20 }); el(svg, "text", { x: X(v), y: H - 5, "text-anchor": v === 10 ? "start" : v === 10000 ? "end" : "middle" }, th(v)); }
    spans.forEach((r, i) => {
      const y = TOP + i * ROW, words = r.span.length > (thin ? 52 : 62) ? r.span.slice(0, thin ? 50 : 60) + "…" : r.span;
      el(svg, "text", { x: thin ? L : L - 10, y: thin ? y + 11 : y + 13, "text-anchor": thin ? "start" : "end" }, words);
      const b = el(svg, "rect", { class: r.el === "P" ? "spanp" : "spani", x: X(r.covers[0]).toFixed(1), y: thin ? y + 16 : y + 5, width: (r.covers[1] ? X(r.covers[1]) - X(r.covers[0]) : 26).toFixed(1), height: 9 });
      if (!r.covers[1]) for (const k of [30, 37, 44]) el(svg, "rect", { class: r.el === "P" ? "spanp" : "spani", x: (X(r.covers[0]) + k).toFixed(1), y: thin ? y + 16 : y + 5, width: 3, height: 9 });
      el(b, "title", {}, `${EL[r.el]}: ${r.title} (${r.year})`);
    });
    el(svg, "line", { class: "stopline", x1: X(years), x2: X(years), y1: TOP - 6, y2: H - 20 });
    const sure = spans.filter((r) => r.covers[0] >= years).length, s = $("spans-says"); s.dataset.beyond = sure; s.dataset.n = spans.length;
    s.textContent = `${sure === 0 ? "None" : sure} of the ${spans.length} texts that give a number ${sure < 2 ? "means" : "mean"} at least ${th(years)} years.`;
  }
  $("back-h").max = HORIZON.length - 1; $("back-h").value = h; $("back-h").addEventListener("input", (e) => { h = +e.target.value; drawBack(); });

  // ---------- 259 sentences ----------
  const C = D.census, ROWS = C.rows, KEEP = { years: (r) => r.y, whom: (r) => r.w, loss: (r) => r.l, all: () => 1 };
  let show = "years", cur = 0; const inShow = () => ROWS.map((r, i) => i).filter((i) => KEEP[show](ROWS[i]));
  const cells = [];
  function drawCensus() {
    const thin = narrow(), W = thin ? 390 : 1000, L = thin ? 6 : 200, size = thin ? 17 : 19, per = Math.floor((W - L - 6) / size), svg = $("census"); svg.replaceChildren(); cells.length = 0; let y = 6;
    for (const k of "AGIPB") {
      const mine = ROWS.map((r, i) => i).filter((i) => ROWS[i].el === k); mine.sort((a, b) => ROWS[b].y - ROWS[a].y || ROWS[b].w - ROWS[a].w || ROWS[a].year - ROWS[b].year);
      if (thin) { el(svg, "text", { x: L, y: y + 11 }, `${EL[k]}, ${mine.length}`); y += 17; } else { el(svg, "text", { x: L - 10, y: y + 13, "text-anchor": "end" }, `${EL[k]}, ${mine.length}`); }
      mine.forEach((i, n) => { const c = el(svg, "rect", { x: L + (n % per) * size, y: y + Math.floor(n / per) * size, width: size - 3, height: size - 3, rx: 2, "data-i": i }); c.addEventListener("click", () => { cur = i; if (!KEEP[show](ROWS[i])) { show = "all"; pick.show("all"); } mark(); }); cells[i] = c; });
      y += Math.ceil(mine.length / per) * size + 8;
    }
    svg.setAttribute("viewBox", `0 0 ${W} ${y}`); mark();
  }
  function mark() {
    ROWS.forEach((r, i) => { cells[i].setAttribute("class", (r.y ? "cy" : r.w ? "cw" : "cn") + (KEEP[show](r) ? "" : " dim") + (i === cur ? " now" : "")); });
    const r = ROWS[cur], list = inShow(), box = $("c-text"); box.dataset.i = cur;
    put("c-s", r.s); put("c-where", `${r.title}${r.year ? ", " + r.year : ""}. ${EL[r.el][0].toUpperCase() + EL[r.el].slice(1)}.`);
    $("c-doi").href = r.doi;
    put("c-mark", [r.y ? `For how long: “${r.span}”${r.elsewhere ? ", said elsewhere in the same summary" : ""}.` : "For how long: not said.", r.w ? `For whom: “${r.people}”.` : "For whom: not said."].join(" ") + (r.l ? " A span is given only for the loss itself." : ""));
    put("c-count", `${list.indexOf(cur) + 1} of ${list.length}`);
  }
  const pick = buttons($("c-show"), [["years", `say for how long (${C.years.n})`], ["whom", `say for whom (${C.whom.n})`], ["loss", `only how long the loss takes (${C.loss_only.n})`], ["all", `all ${C.counted}`]], show, (k) => { show = k; cur = inShow()[0]; mark(); });
  const go = (d) => { const l = inShow(), at = l.indexOf(cur); cur = l[(at + d + l.length) % l.length]; mark(); };
  $("c-next").addEventListener("click", () => go(1)); $("c-prev").addEventListener("click", () => go(-1));
  cur = inShow()[0];

  // ---------- figures in the text ----------
  const A = SEA.arctic, S = SEA.antarctic, W = BACK.west, G = BACK.greenland, w = NY["without the doubted"], all = NY.all;
  const text = {
    "x-years": C.years.n, "x-whom": C.whom.n, "x-n": C.counted, "x-n2": C.counted, "x-sea": many(S.sounding_at_that_reading), "x-made3": r0(S.made_as_many_or_more), "x-gyears": G.n,
    "x-made1": r0(S.made_any), "x-lines": many(S.lines.sounding_at_that_reading), "x-linesa": many(A.lines.sounding_at_that_reading), "sea-lines": many(S.lines.sounding_at_that_reading), "sea-linesa": many(A.lines.sounding_at_that_reading), "sea-linesmade": r0(S.lines.made_as_many_or_more), "sea-linesmadea": r0(A.lines.made_any), "sea-antoften": S.readings_that_sounded, "sea-antof": S.readings_so_far, "sea-antoftenmade": r0(S.made_sounded_as_often),
    "sea-slo": f(Math.min(...A.lines.slope_per_decade.map(Math.abs)), 1), "sea-shi": f(Math.max(...A.lines.slope_per_decade.map(Math.abs)), 1), "c-else": ROWS.filter((r) => r.elsewhere).length, "c-vague": C.vague, "sea-made": r0(S.made_any), "sea-made3": r0(S.made_as_many_or_more), "sea-often": A.readings_that_sounded, "sea-of": A.readings_so_far, "sea-oftenmade": r0(A.made_sounded_as_often), "sea-ever": r0(S.made_ever_by_then), "sea-run": S.run_at_that_reading, "sea-runmade": r0(S.made_run_as_long),
    "ny-lo": w.open_and_closed_after_all.n, "ny-hi": all.open_and_closed_after_all.n, "ny-of": w.open_and_closed_after_all.of,
    "c-works": C.works, "c-texts": C.texts, "c-texts2": C.texts, "x-n3": C.years.n, "c-word": C.sentences_with_the_word, "c-from": C.texts_with_a_counted_sentence, "c-y": C.years.n, "c-n": C.counted, "c-ytexts": C.years.texts, "c-yboth": C.years.both_readers, "c-w": C.whom.n, "c-wboth": C.whom.both_readers, "c-green": C.by_element.G.n,
    "c-wide": `${C.years.widest.n} and ${C.whom.widest.n} of ${C.years.widest.of}`, "c-kappa": f(C.kappa, 2), "c-took1": C.reader_1_took, "c-took2": C.reader_2_took, "c-both": C.both_took, "c-recent": C.since_2025.years, "c-recentn": C.since_2025.n,
    "b-w": th(W.years_at_best_year), "b-g": th(G.years_at_best_year), "b-wy": W.best_year_is, "b-gy": G.best_year_is, "b-gten": th(G.years_at_best_ten), "b-werr": f(W.best_ten_error, 0), "b-gerr": f(G.best_ten_error, 0) };
  for (const k in text) put(k, text[k]);

  const V = D.verdicts, P = [["P226", "On the Arctic record to the end of 2025 at least one of the seven tests sounds.", `${many(A.sounding_at_that_reading)[0].toUpperCase() + many(A.sounding_at_that_reading).slice(1)} does. Read at the end of 2023, one would have; with each month's own trend taken off, ${many(A.lines.sounding_at_that_reading)} does.`],
    ["P227", "On the Antarctic record as it stood at the end of 2015, before the fall, at least one of the seven sounds.", `${many(S.sounding_at_that_reading)[0].toUpperCase() + many(S.sounding_at_that_reading).slice(1)} do. With nothing coming at least one would in ${r0(S.made_any)} of 100. With each month's own trend taken off, ${many(S.lines.sounding_at_that_reading)} do.`],
    ["P228", "Of the sentences that call this ice irreversible, fewer than one in three say for how long and fewer than one in ten for whom.", `${C.years.n} and ${C.whom.n} of ${C.counted}: ${f(C.years.per_100, 1)} and ${f(C.whom.per_100, 1)} in 100.`]];
  for (const [id, said, found] of P) {
    const tr = document.createElement("tr"); tr.dataset.pred = id; tr.dataset.held = V[id];
    [id, said, V[id], found].forEach((v, i) => { const td = document.createElement("td"); td.textContent = v; if (i === 2) td.className = V[id]; tr.appendChild(td); });
    $("ptable").appendChild(tr);
  }

  function drawAll() { drawSea(); drawNewYear(); drawBack(); drawCensus(); }
  drawAll();
  let was = narrow(); window.addEventListener("resize", () => { if (narrow() !== was) { was = narrow(); drawAll(); } });
})();
