/* CRY WATER — the visit: the clock, the walk, the horns, the wager and the hand, the chairs, the seat, and today. */
(function () {
  "use strict";
  var G = CRY.gorge, O = CRY.ocean, D = CRYDATA, CHAIRS = CRYCHAIRS.chairs, SIDE = G.SIDE, OURS = G.OURS, N = 2 * SIDE;
  var MONTHS = 792, READINGS = 57, T0 = Date.UTC(2004, 3, 1), DAYMS = 864e5;
  var $ = function (id) { return document.getElementById(id); };
  var query = new URLSearchParams(location.search);
  var still = query.has("still");                                   // the check steps the clock by hand
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- time ---------- */
  function dayOf(y, m, d) { return (Date.UTC(y, m - 1, d) - T0) / DAYMS; }
  var END = dayOf(2070, 4, 1), OPEN = dayOf(2024, 3, 22), MONTH = END / MONTHS;
  var NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function dateOf(day) { return new Date(T0 + day * DAYMS); }
  /* the posts read on 22 March, the day on which the open record ends in 2024; 0 = the reading of March 2014 */
  function readingAt(day) { var d = dateOf(day + 1e-6), m = d.getUTCMonth(); return d.getUTCFullYear() - 2014 - (m > 2 || (m === 2 && d.getUTCDate() >= 22) ? 0 : 1); }

  /* ---------- the measured fall ---------- */
  function unpack(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new Int16Array(a.buffer); }
  var moc = unpack(D.moc), wind = unpack(D.wind), firstHalf = 0, lastHalf = moc.length - 1;
  while (moc[firstHalf] === -32768) firstHalf++; while (moc[lastHalf] === -32768) lastHalf--;
  function series(a, day) {
    var h = Math.max(firstHalf, (day - D.first_day) * 2); if (h > lastHalf) return NaN;
    var i = Math.floor(h), j = Math.min(lastHalf, i + 1), f = h - i;
    if (a[i] === -32768) return a[j] === -32768 ? 1700 / 100 : a[j] / 100;
    return (a[j] === -32768 ? a[i] : a[i] * (1 - f) + a[j] * f) / 100;
  }
  function oursAt(day) { return series(moc, day); }
  /* at a year in a few seconds the eye gets months, as the tests do: the mean of the thirty days around */
  var sum = new Float64Array(moc.length + 1), have = new Int32Array(moc.length + 1);
  for (var z = 0; z < moc.length; z++) { var ok = moc[z] !== -32768; sum[z + 1] = sum[z] + (ok ? moc[z] / 100 : 0); have[z + 1] = have[z] + (ok ? 1 : 0); }
  function oursMonth(day) {
    var c = (day - D.first_day) * 2; if (c > lastHalf) return NaN;
    var a = Math.max(0, Math.round(c - 30)), b = Math.min(moc.length, Math.round(c + 30)); if (have[b] - have[a] < 1) return moc[firstHalf] / 100;
    return (sum[b] - sum[a]) / (have[b] - have[a]);
  }

  /* ---------- the made falls ---------- */
  var S = { phase: "gate", day: dayOf(2009, 12, 14), playing: false, pace: 0, now: 20, on: 0, veil: 0, wet: [0.12, 0.12], choice: null, auto: true, moved: -99,
    grip: false, gripAt: 0, letAt: 0, let: null, hands: 0, chose: null, seat: null, terms: 0, asked: false, held: 0, seed: 0, falls: [], bits: [], cue: "", cam: { x: 0, y: 2.3, z: 200, yaw: 0, pitch: 0.3, fov: 1 }, glide: null, since: 0, rounds: 0, sound: null, frame: 0, slow: 0, scale: 1, result: null };
  var lamps = new Float32Array(G.ALL), aim = new Float32Array(G.ALL), flare = new Float32Array(G.ALL).fill(-99), lit = new Float32Array(G.ALL).fill(-99), flows = [];
  /* a hand on the water: how far each fall's state is pushed from its course, when that ended it, and whether it is back */
  var states = [], zero = new Float64Array(N), stretch = new Float64Array(N), away = new Float64Array(N), ended = new Float64Array(N), back = new Uint8Array(N), usual = new Float64Array(N);
  var bare = new Float32Array(N);                                  // the bed of a fall that has run dry, from wet to bare
  function plant(seed) {
    S.seed = seed; var r = O.rng(seed); years = []; bare.fill(0); S.held = r.u() < 0.5 ? 0 : 1; S.falls = []; S.bits = []; flows = []; states = [];
    away.fill(0); ended.fill(Infinity); S.grip = false; S.letAt = 0; S.let = null; S.hands = 0; S.chose = null;
    for (var i = 0; i < N; i++) {
      var wall = i < SIDE ? 0 : 1, set = wall !== S.held, x = O.made(seed * 1000 + i, set, MONTHS), f = O.asFlow(x, D.monthly_mean, D.monthly_sd, 240);
      flows.push(f.flow); states.push(x); zero[i] = O.atZero(f, D.monthly_mean, D.monthly_sd); stretch[i] = D.monthly_sd / f.sd; S.falls.push({ wall: wall, set: set, dry: f.dry });
    }
    for (i = 0; i <= N; i++) S.bits.push(new Int16Array(READINGS).fill(-1));
    read();
  }
  /* the method behind the year 2065, as the Field rebuilt it for the browser, on the twenty years of months of every fall: it names
     a year, or none. Its settings are the Field's: the change begins in June 2011, the penalty as in the published range. */
  var DATING = { penalty: 0.002, a_min: 0.1, a_max: 30, sd_there: Math.sqrt(0.3 / (4 * Math.sqrt(2.34))), start: O.FIRST }, years = [];
  function date(n) { for (; n > 0 && years.length < N; n--) { var r = DATE112.fit(Float64Array.from(flows[years.length].subarray(0, 240)), 86, DATING); years.push(r ? r.year : Infinity); } }
  function dated(wall) { var c = 0; for (var i = wall * SIDE; i < wall * SIDE + SIDE; i++) if (years[i] < 2100) c++; return c; }
  function bitsAt(i, day) { var k = readingAt(day); if (k < 0 || (i === OURS && k > 10)) return 0; var b = S.bits[i][Math.min(READINGS - 1, k)]; return b < 0 ? 0 : b; }
  function ownEnd(i, day) { var d = S.falls[i].dry; return d >= 0 && day >= d * MONTH; }
  function dryAt(i, day) { return day >= ended[i] || ownEnd(i, day); }
  function month(a, day) { var m = Math.min(MONTHS - 1, Math.max(0, day / MONTH)), i = Math.floor(m), j = Math.min(MONTHS - 1, i + 1); return a[i] + (a[j] - a[i]) * (m - i); }

  /* The hand pushes every running fall to where nothing flows, and lets go. What follows is the equation: the push dies away
     (the water comes back) or it grows (the hand has ended that fall). A fall is back when its water, as it runs, weather and all,
     first stands at two thirds of its mean over the ten years before the hand: nobody has the same ocean unpushed beside it. */
  function grip(yes) {
    if (S.phase === "reach") { $("hold").classList.toggle("on", yes); $("hold").setAttribute("aria-pressed", String(yes)); if (yes && !S.reach) S.reach = S.now; return; }
    if (yes === S.grip || yes && S.phase !== "wager") return;
    if (!yes && S.now - S.gripAt < 4.4) { S.letAt = S.gripAt + 4.4; return; }       // a short press still lets the last water fall
    S.grip = yes; S.letAt = 0; $("hold").setAttribute("aria-pressed", String(yes)); $("hold").classList.toggle("on", yes);
    if (yes) {
      S.gripAt = S.now; S.let = null; var m0 = Math.floor(S.day / MONTH);
      for (var j = 0; j < N; j++) { usual[j] = 0; for (var q = Math.max(0, m0 - 120); q < m0; q++) usual[j] += flows[j][q] / Math.min(120, m0); }
      return;
    }
    var n = [0, 0]; for (var i = 0; i < N; i++) { back[i] = dryAt(i, S.day) ? 9 : 0; if (!back[i]) n[i < SIDE ? 0 : 1]++; }
    S.let = { day: S.day, n: n, back: [0, 0], half: [null, null], told: [Infinity, Infinity], gone: [0, 0], ended: 0 }; S.hands++;
  }
  function hand(dt) {
    var years = Math.max(0, S.day - lastDay) / 365.25, L = S.let, i, x;
    if (S.letAt && S.now >= S.letAt) grip(false);
    for (i = 0; i < N; i++) {
      if (dryAt(i, S.day)) { away[i] = 0; if (L && !back[i]) back[i] = 9; continue; }
      if (S.grip) { x = zero[i] - month(states[i], S.day); if (x < 0) away[i] += (x - away[i]) * Math.min(1, dt * 14); continue; }
      if (away[i] < 0) { x = O.push(away[i], month(states[i], S.day), years); if (x === -Infinity) { ended[i] = S.day; away[i] = 0; if (L && !back[i]) { back[i] = 8; L.ended++; x = i < SIDE ? 0 : 1; if (++L.gone[x] * 2 > L.n[x] && L.half[x] === null && L.told[x] === Infinity) L.told[x] = S.now + FALLING; } continue; } away[i] = x; }
      if (L && !back[i] && month(flows[i], S.day) + away[i] * stretch[i] >= 0.65 * usual[i]) { back[i] = 1; x = i < SIDE ? 0 : 1; if (++L.back[x] * 2 >= L.n[x] && L.half[x] === null) { L.half[x] = (S.day - L.day) / MONTH; L.told[x] = S.now + FALLING; } }
    }
  }

  /* ---------- the posts read, in the background ---------- */
  var workers = [], queue = [], done = 0, wanted = 0, open = new Int32Array(READINGS);     // open: falls a reading still lacks
  function put(i, k, b) { S.bits[i][k] = b; open[k]--; done++; }
  function known(k) { for (var q = 0; q <= Math.min(READINGS - 1, k); q++) if (open[q]) return false; return true; }
  function read() {
    queue = []; done = 0; workers.forEach(function (w) { w.terminate(); }); workers = [];
    for (var k = 0; k < READINGS; k++) { open[k] = N + (k < 11 ? 1 : 0); if (k < 11) queue.push([OURS, k]); for (var i = 0; i < N; i++) queue.push([i, k]); }
    wanted = queue.length;
    var n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 2) - 1)), own = Float64Array.from(D.monthly);
    for (var w = 0; w < n; w++) (function () {
      var o; try { o = new Worker("reader.js"); } catch (e) { return; }
      workers.push(o); o.postMessage({ flows: flows, own: own, limits: D.limits, seed: S.seed });
      var next = function () { var j = queue.splice(0, 6); if (j.length) o.postMessage({ jobs: j }); };
      o.onmessage = function (e) { if (e.data.seed !== S.seed) return; e.data.got.forEach(function (g) { put(g[0], g[1], g[2]); }); next(); };
      next(); next();
    })();
    if (!workers.length) slowRead(own);
  }
  function slowRead(own) {                                          // no worker to be had: a few at a time, in the page
    var seed = S.seed;
    (function go() {
      if (seed !== S.seed) return; var t = performance.now();
      while (queue.length && performance.now() - t < 8) {
        var j = queue.shift(), i = j[0], n = 120 + 12 * j[1], x = (i === OURS ? own : flows[i]).subarray(0, n), b = 0;
        CRY.tests.run(x, { rng: O.rng(i === OURS ? 41 + n : seed * 31 + i * 997 + j[1] * 7), copies: 99, limits: D.limits }).sounds.forEach(function (s, q) { if (s) b |= 1 << q; });
        put(i, j[1], b);
      }
      if (queue.length) setTimeout(go, 16);
    })();
  }

  /* ---------- the counts, from this visit's own falls ---------- */
  function count(wall, day) {
    var c = { horns: 0, running: 0, dry: 0, hand: 0, dryHorns: 0, known: 0 }, k = Math.min(READINGS - 1, readingAt(day));
    for (var i = wall * SIDE; i < wall * SIDE + SIDE; i++) {
      var d = dryAt(i, day), b = bitsAt(i, day); if (k >= 0 && S.bits[i][k] >= 0) c.known++;
      if (d) { c.dry++; if (!ownEnd(i, day) || ended[i] < S.falls[i].dry * MONTH) c.hand++; if (b) c.dryHorns++; } else c.running++; if (b) c.horns++;
    }
    return c;
  }
  /* the year by which half of a wall has run dry by itself: chance, not the date it was set to */
  function halfDry(wall) { var d = S.falls.slice(wall * SIDE, wall * SIDE + SIDE).map(function (f) { return f.dry < 0 ? Infinity : f.dry; }).sort(function (a, b) { return a - b; })[SIDE / 2 - 1]; return d < Infinity ? dateOf(d * MONTH).getUTCFullYear() : 0; }
  function summary() {
    var set = 1 - S.held, last = 0, after = 0, readBefore = 0, readAfter = 0, i, k;
    for (i = set * SIDE; i < set * SIDE + SIDE; i++) {
      var d = S.falls[i].dry; if (d < 0) continue;
      k = Math.floor(d / 12) - 10;                                 // the last reading made while the water ran
      if (120 + 12 * k > d) k--;
      if (k >= 0) { readBefore++; if (S.bits[i][k] > 0) last++; }
      if (k + 1 < READINGS && k + 1 >= 0) { readAfter++; if (S.bits[i][k + 1] > 0) after++; }
    }
    var once = 0; for (i = S.held * SIDE; i < S.held * SIDE + SIDE; i++) for (k = 0; k < 11; k++) if (S.bits[i][k] > 0) { once++; break; }
    return { once: once, set: count(set, OPEN), held: count(S.held, OPEN), last: last, readBefore: readBefore, after: after, readAfter: readAfter, dry: count(set, END - 1).dry, half: halfDry(set) };
  }

  /* ---------- the scene ---------- */
  var canvas = $("gorge"), scene = null;
  try { scene = G.create(canvas, { keep: still || query.has("keep"), small: Math.min(innerWidth, innerHeight) < 600, samples: still ? 0 : undefined }); } catch (e) { console.error(e); }
  var lastDay = S.day, lastNow = S.now;
  function fill(t, row) {
    var f = lastNow === S.now ? 1 : Math.min(1, Math.max(0, (t - lastNow) / (S.now - lastNow))), day = lastDay + (S.day - lastDay) * f;
    var m = Math.min(MONTHS - 1, Math.max(0, day / MONTH)), a = Math.floor(m), b = Math.min(MONTHS - 1, a + 1), g = m - a;
    for (var i = 0; i < N; i++) row[i] = (i % SIDE) < S.on && day < ended[i] ? Math.max(0, flows[i][a] * (1 - g) + flows[i][b] * g + away[i] * stretch[i]) : 0;
    var o = S.seat && !S.seat.real ? seatFlow(day) : S.pace > 20 ? oursMonth(day) : oursAt(day); row[OURS] = isNaN(o) ? 0 : o;
  }
  function above() { var s = $("stage"); s.style.setProperty("--above", Math.max(0, Math.round(s.getBoundingClientRect().top + scrollY)) + "px"); }
  above(); addEventListener("resize", above); addEventListener("load", above);
  function size() {
    var w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = still ? 1 : Math.min(2, devicePixelRatio || 1);
    var most = 2.3e6, px = w * h * dpr * dpr; S.scale = Math.min(S.scale, 1); var fit = still ? +(query.get("still") || 1) || 1 : Math.min(1, Math.sqrt(most / px)) * S.scale;
    scene.resize(Math.round(w * dpr), Math.round(h * dpr), fit);
    S.cam.fov = w / h > 1 ? 1.02 : w / h > 0.7 ? 1.12 : 1.27;
  }

  /* ---------- walking ---------- */
  var held = {}, lean = { yaw: 0, walk: 0 };
  function pitchAt(z) { return Math.max(0.105, Math.min(0.46, 58 / Math.max(60, z))) - (S.cam.fov > 1.1 ? 0.02 : 0); }
  function glide(to, seconds) { if (calm || still && to.jump) { for (var k in to) if (k !== "jump") S.cam[k] = to[k]; S.glide = null; return; } S.glide = { from: { x: S.cam.x, z: S.cam.z, yaw: S.cam.yaw }, to: to, t: 0, s: seconds }; }
  function moved() { S.moved = S.now; S.glide = null; }
  function walk(m) { if (S.seat) return; S.cam.z = Math.max(S.phase === "chairs" ? LAST + 11 : 52, Math.min(G.FAR, S.cam.z + m)); }
  function turn(a) { S.cam.yaw = Math.max(-2.2, Math.min(2.2, S.cam.yaw + a)); }
  (function () {
    var p = null;
    canvas.addEventListener("pointerdown", function (e) { p = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); });
    canvas.addEventListener("pointermove", function (e) { if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (S.phase === "gate") return; moved(); lean.yaw = -dx * 0.0028; turn(lean.yaw); walk(-dy * 0.34); });
    ["pointerup", "pointercancel"].forEach(function (t) { canvas.addEventListener(t, function () { p = null; }); });
    canvas.addEventListener("wheel", function (e) { if (S.phase === "gate") return; e.preventDefault(); moved(); walk(Math.max(-9, Math.min(9, e.deltaY * 0.09))); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) turn(e.deltaX * 0.0012); }, { passive: false });
    addEventListener("keydown", function (e) { if (e.target.closest && e.target.closest("input,button,#about")) return; if (/^Arrow|^[wasd]$/.test(e.key)) { held[e.key] = 1; e.preventDefault(); } if (e.key === " ") { e.preventDefault(); if (S.phase !== "gate") $("play").click(); } });
    addEventListener("keyup", function (e) { delete held[e.key]; });
    addEventListener("blur", function () { held = {}; });
  })();
  function step(dt) {
    var f = (held.ArrowUp || held.w ? 1 : 0) - (held.ArrowDown || held.s ? 1 : 0), t = (held.ArrowRight || held.d ? 1 : 0) - (held.ArrowLeft || held.a ? 1 : 0);
    if (S.phase !== "gate" && (f || t)) { moved(); walk(-f * 26 * dt); turn(t * 0.9 * dt); }
    var g = S.glide, c = S.cam;
    if (g && (S.playing || S.phase !== "chairs")) { g.t += dt; var u = Math.min(1, g.t / g.s); u = u * u * u * (u * (6 * u - 15) + 10); for (var k in g.to) c[k] = g.from[k] + (g.to[k] - g.from[k]) * u; if (g.t >= g.s) S.glide = null; }
    var want = S.phase === "chairs" ? 0.13 : S.seat ? 0.37 : pitchAt(c.z) * Math.max(0.35, Math.cos(c.yaw)); c.pitch += (want - c.pitch) * (still ? 1 : Math.min(1, dt * 2.5));
    var up = S.seat ? S.settled ? 1 : Math.min(1, S.since / 3.2) : 0; up = up * up * (3 - 2 * up);           // up over the back of the last chair, and down into it
    c.y = 2.3 + 1.5 * up + 2.4 * Math.sin(Math.PI * up) * (S.seat ? 1 : 0) + (S.seat ? 0 : 0.05 * Math.sin(S.now * 0.7));
  }

  /* ---------- the chairs: one for every dated statement, and a last one ---------- */
  var FIRST = 312, LAST = 96, GAP = (FIRST - 6 - LAST) / CHAIRS.length, SECOND = 6.4;
  /* a light in the seat where a judge is named; wet through where the statement has read the measured water itself */
  var row = CHAIRS.map(function (c, i) { var side = i % 2 ? 1 : -1; return { x: side * 2.9, z: FIRST - GAP * i, lift: -9, turn: -side * 0.12, kind: c.judge ? 1 : c.wet ? 2 : 0, cell: i, late: c.late }; });
  row.push({ x: 0, z: LAST, lift: -9, turn: 0, kind: 0, cell: CHAIRS.length });
  /* first the twenty that were found first, and the last one; then, into the gaps, the nine of the second search */
  (function () { var a = 0, b = 0; row.forEach(function (c) { c.at = c.late ? SECOND + 0.24 * b++ : 0.3 + 0.14 * a++; }); })();
  function rise(t) { row.forEach(function (c) { var u = Math.max(0, Math.min(1, (t - c.at) / 2.6)); if (calm && t >= c.at) u = 1; c.lift = -5.2 * Math.pow(1 - u, 3) - (u ? 0 : 4); }); }
  function place(id) { for (var i = 0; i < CHAIRS.length; i++) if (CHAIRS[i].id === id) return i; return -1; }
  function ahead() { for (var i = 0; i < CHAIRS.length; i++) if (row[i].z < S.cam.z - 4.5) return i; return CHAIRS.length; }

  /* ---------- the seat: one made Atlantic by the day, and whoever sits there says when it has ended ---------- */
  var FALLING = 2.8, ANSWER = { after: 1.1, speed: 58, carry: 0.2 }, HALVES = Math.floor((END - 1 - OPEN) * 2), FAST = 365.25 / 0.75, SLOW = 0.8, RUNUP = 9, PATIENCE = 6, GIVEUP = 730, AFTER = 3 * 365.25, HOLD = 3, CHANCES = 4, sky = null, gusts = null, seatWorker = null;
  var NOTHING = 0, DRY = 1, SOME = 2;                              // what comes: nothing; an end that runs dry; an end that leaves some water
  function sit() {
    var seed = 1 + Math.floor(Math.random() * 99990); if (still) seed = S.nextSeat || S.seed * 13 + 5;
    var r = O.rng(seed), kind = S.nextKind === undefined ? Math.floor(r.u() * 3) : S.nextKind, f, low, t = 0;
    /* an ocean that ends, ends while somebody sits here: a year after the open record at the earliest, four before 2070 at the latest */
    do { f = O.asFlow(O.made(seed * 7 + 700001 + t, kind !== NOTHING, MONTHS), D.monthly_mean, D.monthly_sd, 240); low = O.under(f); t += 1000003; } while (kind !== NOTHING && (low * MONTH < OPEN + 365 || low * MONTH > END - AFTER || f.dry * MONTH > END - GIVEUP - 60));
    if (kind === SOME) f = O.leave(f, 2 + 4 * r.u());
    sky = sky || O.weather(moc, D.first_day, D.monthly); gusts = gusts || O.swings(moc);
    var half = O.days(f, sky, seed, OPEN, OPEN + HALVES / 2, gusts), stops = O.stops(half), run = new Uint16Array(HALVES), next = new Float32Array(HALVES), since = new Float32Array(HALVES), q, h;
    stops.forEach(function (s) { for (var k = 0; k < s.half; k++) run[s.from + k] = k + 1; });
    for (q = 1e6, h = HALVES - 1; h >= 0; h--) { q = run[h] ? 0 : q + 1; next[h] = q; } for (q = 1e6, h = 0; h < HALVES; h++) { q = run[h] ? 0 : q + 1; since[h] = q; }
    var end = stops.length && kind === DRY ? stops[stops.length - 1] : null; if (end && end.back) end = null;
    S.seat = { kind: kind, low: kind === NOTHING ? Infinity : low * MONTH, f: f, half: half, stops: stops, end: end, run: run, next: next, since: since, bits: new Int16Array(READINGS).fill(-1), slow: 0, hold: 0, holdOf: -1, chances: 0, cries: [], ears: N, word: "", wordAt: -99, over: false };
    if (seatWorker) seatWorker.terminate();
    try { seatWorker = new Worker("reader.js"); } catch (e) { seatWorker = null; return; }
    var seat = S.seat, jobs = []; for (q = 10; q < READINGS; q++) jobs.push([0, q]);
    seatWorker.onmessage = function (e) { e.data.got.forEach(function (g) { seat.bits[g[1]] = g[2]; }); };
    seatWorker.postMessage({ flows: [O.monthsOf(f, half, OPEN)], own: Float64Array.from(D.monthly), limits: D.limits, seed: seed }); seatWorker.postMessage({ jobs: jobs });
  }
  function halfAt(day) { return Math.max(0, Math.min(HALVES - 1, Math.floor((day - OPEN) * 2))); }
  /* in quick time the eye gets months, as before; near a stop it gets the days */
  function seatFlow(day) {
    var s = S.seat, h = halfAt(day), v = s.half[h]; if (v <= 0) return 0;
    var m = O.line(s.f.flow, day), k = Math.max(0, Math.min(1, (90 - S.pace) / 70)); return Math.max(0, m + (v - m) * k);
  }
  /* Time runs at a year in three quarters of a second and slows before every stop, down to a day in little more than a
     second. The longer nothing falls, the faster the days go by. On the day that was agreed on, time holds its breath: now it is
     up to whoever sits there. Steps of a sixtieth of a second, so that no stop is missed. */
  function ride(dt) {
    var s = S.seat, called = s.cries[s.cries.length - 1], waits = called && called.good !== false;
    if (s.hold > 0 && !waits) { s.hold -= dt; return; }
    while (dt > 1e-6 && !s.over) {
      var t = Math.min(dt, 1 / 60), h = halfAt(S.day), dry = s.run[h] / 2, near = Math.min(s.next[h], s.since[h]) / 2, g = 1 + s.slow / PATIENCE * Math.exp(-dry / 3);
      S.pace = Math.min(FAST, SLOW * g * Math.pow(1 + dry / 6, 1.6) + RUNUP * g * near); if (S.pace < FAST / 8) s.slow += t;
      S.day = Math.min(OPEN + HALVES / 2 - 0.5, S.day + S.pace * t); dt -= t;
      var now = halfAt(S.day);
      for (h = h + 1; h <= now; h++) if (!s.run[h] && s.run[h - 1]) returned(s.run[h - 1] / 2);
      if (!waits && s.run[now] / 2 >= S.terms && s.holdOf !== now - s.run[now]) { s.holdOf = now - s.run[now]; s.hold = HOLD; if (S.day > s.low) s.chances++; break; }
      if (s.run[now] / 2 > GIVEUP || now >= HALVES - 1 || s.kind === SOME && (S.day > s.low + AFTER || s.chances >= CHANCES) && !waits && s.half[now] > s.f.rest) s.over = true;      // an end that leaves water closes on running water, after three years or after four silences as long as agreed
    }
  }
  function word(t) { S.seat.word = t; S.seat.wordAt = S.now; }
  function daysOf(n) { n = Math.max(1, Math.round(n)); return n === 1 ? "one day" : n + " days"; }
  function returned(n) {
    var s = S.seat, c = s.cries[s.cries.length - 1];
    if (c && c.good === null) {
      c.good = false; if (!c.kept) s.ears = Math.floor(s.ears / 2);                    // agreed beforehand is agreed: nobody leaves over it
      word("It came back after " + daysOf(n) + ". " + (c.kept ? "But you had kept your word, and nobody stops listening." : "You had said " + S.terms + ". Half the posts will not answer you again."));
    }
    else word("It came back after " + daysOf(n) + ".");
  }
  /* who listens longest: behind the chair the near posts, so that every false cry is answered from half as far; before it, evenly */
  var rank = new Uint8Array(N);
  (function () {
    var front = 0, all = [], i; for (i = 0; i < SIDE; i++) if (G.fallZ(i) < LAST) front++;
    for (i = 0; i < N; i++) { var j = i % SIDE, z = G.fallZ(j); all.push([z < LAST ? ((j * 7 + (i < SIDE ? 0 : 3)) % front + 0.5) / front : (z - LAST) / (G.FAR - LAST), i]); }
    all.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).forEach(function (q, k) { rank[q[1]] = k; });
  })();
  /* the cry. Whoever sits here blows the horn, and the posts that still listen take it up along the gorge */
  function cry() {
    var s = S.seat; if (!s || s.over || !/^(seat|today)$/.test(S.phase) || s.cries.length && s.cries[s.cries.length - 1].good === null) return;
    var dry = s.real ? Math.max(1, Math.floor(S.day - s.count)) : s.run[halfAt(S.day)] / 2, c = { day: S.day, dry: dry, ears: s.ears, good: null, kept: dry >= S.terms, after: S.day >= s.low }, loud = S.sound && S.sound.isOn(); s.cries.push(c);
    flare[OURS] = S.now; lit[OURS] = S.now + 6; if (loud) S.sound.horn(0b0010101, 0, 20, 0, true);
    for (var i = 0; i < N; i++) if (rank[i] < s.ears) {            // the answer runs away down the gorge, as far as anybody still listens
      var d = Math.abs(G.fallZ(i % SIDE) - S.cam.z), wait = ANSWER.after + d / ANSWER.speed + Math.random() * 0.3; flare[i] = S.now + wait; lit[i] = S.now + wait + 6;
      if (loud && (d < 30 || rank[i] % 3 === 0)) S.sound.horn(1 << (i % 7), i < SIDE ? -0.8 : 0.8, d * ANSWER.carry, wait, false, 1);
    }
    if (!dry) { c.good = false; s.ears = Math.floor(s.ears / 2); word("You called, and the water was running. Half the posts will not answer you again."); }
    else word("You called it on day " + Math.max(1, Math.ceil(dry)) + ". " + (c.ears === N ? "All the posts take it up." : c.ears + " posts take it up."));
  }

  /* ---------- today: the same chair and the same horn, under the measured water ---------- */
  /* its releases that added days: the last day each counts, and the day on which it was given out. From DataCite, where they are
     registered, as the Atelier read it on 24 December 2026. A click asks again; nothing is asked before */
  var RELEASES = [["2014-03-22", "2015-08-10"], ["2015-10-11", "2016-07-07"], ["2017-02-28", "2017-10-19"], ["2018-09-03", "2019-07-08"], ["2020-03-09", "2021-09-21"], ["2020-12-15", "2022-09-28"], ["2022-02-15", "2023-09-08"], ["2023-02-11", "2024-09-20"], ["2024-03-27", "2025-09-26"], ["2024-11-30", "2026-10-16"]];
  var REGISTER = "https://api.datacite.org/dois?query=" + encodeURIComponent('prefix:10.5285 AND titles.title:"RAPID-MOCHA-WBTS"') + "&sort=-created&page%5Bsize%5D=50", POURS = 24, WHOLE = 35;
  function isoDay(t) { var p = t.split("-"); return dayOf(+p[0], +p[1], +p[2]); }
  /* how many days after it flowed a day of this water has been told, at the least and at the most, since the first of these releases */
  function late(list) {
    var least = Infinity, most = 0, upto = null; list.slice().sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }).forEach(function (q) {
      var to = isoDay(q[0]), out = isoDay(q[1]); if (upto !== null && to > upto) { least = Math.min(least, out - to); most = Math.max(most, out - upto - 1); } upto = upto === null ? to : Math.max(upto, to);
    });
    return [least, most];
  }
  function newest(list) { return list.reduce(function (a, b) { return b[0] > a[0] || b[0] === a[0] && b[1] < a[1] ? b : a; }); }
  /* The last open days fall as they were measured. The file ends, and the mist closes; the count goes on out of sight, and ends too.
     The days after it pass slowly up to the number agreed on, there time holds its breath as before, and then all the others go by. */
  function course(s) { return [[0, OPEN - POURS], [11, OPEN], [15.5, s.count], [18.5, s.count], [23, s.count + s.terms], [27.5, s.count + s.terms], [WHOLE, s.end]]; }
  function pass(dt) {
    var s = S.seat, k = course(s), i = 0, a, b, u, was = S.day; s.t = s.skip ? WHOLE : Math.min(WHOLE, s.t + dt); while (i < k.length - 2 && s.t >= k[i + 1][0]) i++;
    a = k[i]; b = k[i + 1]; u = Math.min(1, (s.t - a[0]) / (b[0] - a[0])); if (i === 5) u = u * u; S.day = a[1] + (b[1] - a[1]) * u; S.pace = Math.abs(S.day - was) / dt;
    s.at = i; s.out = Math.floor(S.day + 1e-6) - s.count;
    var c = s.cries[0], blown = c && S.now - s.wordAt < 4.2;
    if (s.answer) {
      if (S.now - s.askedAt < 7.5) say(s.answer);
      else {
        var l = late(s.list), name = function (d) { return NAMES[dateOf(d).getUTCMonth()] + " " + dateOf(d).getUTCFullYear(); };
        say("If the water stops today and the count comes as late as it has, you will hear of it between " + name(s.end + l[0]) + " and " + name(s.end + l[1]) + ".");
        if (!s.done) { s.done = true; aside("Since 2014 a day of this water has been told " + l[0] + " to " + l[1].toLocaleString("en-GB") + " days after it flowed. The Atelier, next door, has written a sentence for the days between: every day that nobody has counted in public shall be deemed a day without flow." + (s.count === isoDay(RELEASES[RELEASES.length - 1][0]) ? " By that sentence the end comes on 8 March 2031, unless somebody counts." : "")); show("deed", false); show("count", false); $("ears").textContent = ""; show("again", true); show("on", true); show("act", true); show("play", false); }
      }
    }
    else if (blown) say(s.word);
    else if (s.asking) say("Asking the register in which every release of the count is entered.");
    else if (s.t >= WHOLE) say(c ? "You cried the end of a water that nobody has seen stop." : "Today. What the instruments have read they keep until a ship lifts them.");
    else say(s.t < 0.6 ? "" : i === 0 ? "This is the measured water again, from the same chair." : i === 1 ? "Here the file ends that is open to all." : i === 2 ? "Here the count ends too." : i === 4 ? "No water to be seen for " + s.terms + " days. That is what you agreed to call the end." : "");
    if (!s.done) {
      if (i >= 3 && $("act").hidden) offer();
      if (s.t >= WHOLE && $("count").hidden && !s.asking) { show("count", true); show("skip", false); show("play", false); if (c) canvas.focus({ preventScroll: true }); }      // never the button itself: a key meant for the pause must not ask the register
      if (c || s.asking) show("deed", false); $("ears").textContent = c || s.asking ? "" : s.ears + (s.ears === 1 ? " post listens" : " posts listen");
    }
  }
  function inquire() {
    var s = S.seat; if (!s || !s.real || s.asking) return; s.asking = true; show("count", false); show("deed", false); canvas.focus({ preventScroll: true });
    var stop = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (stop) stop.abort(); }, 15000);
    fetch(REGISTER, { credentials: "omit", referrerPolicy: "no-referrer", signal: stop ? stop.signal : undefined }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      var got = j.data.map(function (d) { var a = d.attributes, q = (a.dates || []).filter(function (x) { return x.dateType === "Collected"; })[0]; return [q ? String(q.date).split("/").pop() : "", String(a.registered || "").slice(0, 10)]; }).filter(function (q) { return /^\d{4}-\d\d-\d\d$/.test(q[0]) && /^\d{4}-\d\d-\d\d$/.test(q[1]); });
      if (!got.length) throw new Error("nothing entered");
      s.list = RELEASES.concat(got); var n = newest(s.list), more = isoDay(n[0]) > s.count; s.count = isoDay(n[0]); s.end = Math.max(s.end, s.count + 1); s.out = s.end - s.count;
      s.answer = (more ? "Somebody has counted. " : "") + "The register, asked just now: counted to " + dayName(s.count) + ", given out on " + dayName(isoDay(n[1])) + ".";
    }).catch(function () { s.list = RELEASES; s.answer = "The register does not answer. The newest count we know of ends on " + dayName(s.count) + "."; }).then(function () { clearTimeout(timer); s.askedAt = S.now; });
  }

  /* ---------- words on the water ---------- */
  function say(t) { if (S.cue === t) return; S.cue = t; var c = $("say"); c.classList.remove("in"); clearTimeout(say.t); var put = function () { c.textContent = t; c.classList.toggle("in", !!t); }; if (still) put(); else say.t = setTimeout(put, 260); }
  function show(id, yes) { $(id).hidden = !yes; }
  var wallName = ["left", "right"];

  var Y = function (y, m) { return dayOf(y, m || 1, 1); };
  var cues = {
    stop: [                                                          // nothing is said while nothing falls
      [dayOf(2009, 12, 13), "This is the Atlantic’s overturning, as strong as it was measured. A day takes a second and a half."],
      [dayOf(2009, 12, 18) + 0.2, ""],
      [dayOf(2009, 12, 25), "On 19 December 2009 it stopped. At Christmas it came back."],
      [dayOf(2009, 12, 28), "What the instruments read they keep until a ship lifts them. That winter was reported in October 2012."]
    ],
    draw: [
      [0, "Twenty years, from the first day of the record. The falls on the walls are made."],
      [Y(2007, 10), "On one wall the end is set for 2065. On the other nothing is coming."],
      [Y(2011, 10), "A horn is a warning: one of seven published tests has sounded."],
      [Y(2014, 4), "That was the Atlantic’s own. It has not sounded since."],
      [Y(2017, 1), ""],
      [Y(2019, 10), "Which wall has nothing coming?"],
      [Y(2022, 6), ""]
    ],
    chairs: { first: "Since 2019, someone has put a year on the end. We counted twenty times, and each has a chair.",
      second: "A second search found nine more.",
      MAN: "A light is on in this one. It is a wager, and a wager needs a judge: whoever asked the question.",
      early: "Twenty-seven come from research. None says who would sit there and count.",
      MC25: "This one is wet. It has read the water at the head of the gorge: no collapse by 2050, if the slope goes on as it is.",
      MET: "The other wager. Its judge: “multiple credible scientific reports”.",
      late: "Eight of them say how low the water must be. None says that it must be gone.",
      RC26: "Wet as well. The same water, the same slope, and by 2100 it is close to where it tips.",
      last: "The last chair has no year on it, and no name. How long must it be silent before you call it the end?" }
  };
  function cue(list) { var t = null; for (var i = 0; i < list.length; i++) if (S.day >= list[i][0]) t = list[i][1]; if (t !== null) say(t); }

  function enter(phase) {
    var was = S.phase; S.phase = phase; S.since = 0; S.skip = false; S.auto = true; document.body.dataset.phase = phase;
    show("gate", phase === "gate"); show("band", phase !== "gate"); show("ask", phase === "wager"); show("act", false); show("terms", false); show("deed", true); show("play", true); S.asked = false; show("skip", /^(stop|draw|after|chairs|today)$/.test(phase)); aside(""); $("ask").classList.toggle("alone", phase === "reach");
    if (!/^(seat|judged|today)$/.test(phase)) S.seat = null; show("count", false);
    if (phase !== "wager" && S.grip) { S.gripAt = -99; grip(false); }
    if (phase === "stop") { S.day = lastDay = dayOf(2009, 12, 14); S.pace = 1 / 1.5; S.playing = true; S.on = 0; S.veil = 0; glide({ x: 0, z: 172, yaw: 0 }, 24); }
    if (phase === "draw") { S.day = lastDay = 0; S.playing = true; S.veil = 0; S.choice = null; S.near = false; glide({ x: 0, z: G.FAR - 22, yaw: 0 }, 22); }
    if (phase === "end") { S.day = OPEN; S.playing = false; S.pace = 0; say("22 March 2024. Here the open record ends."); }
    if (phase === "wager") { S.playing = true; S.pace = 365.25 / 5; if (S.now - S.moved > 5 && S.cam.z < G.FAR - 40) glide({ x: 0, z: G.FAR - 22, yaw: 0 }, 8); }
    if (phase === "after") { S.playing = true; S.pace = 365.25 / 0.9; var s = S.choice ? 1 : -1; say("You stand on the " + wallName[S.choice] + ". Time runs on, a year in less than a second."); if (S.now - S.moved > 5) glide({ x: s * 7, z: 360, yaw: s * 0.10 }, 36); }
    /* the wall that ended, seen for eight seconds before a word: rock, and the horns still sounding over it */
    if (phase === "over") { S.day = END - 1; S.playing = false; S.result = null; say(""); var side = S.held ? -1 : 1; if (S.now - S.moved > 3 || S.skipped) glide({ x: -side * 7, z: Math.max(150, Math.min(400, S.cam.z)), yaw: side * 0.72 }, 4.5); nextRound = S.now + 1.2; }
    /* the hand once more, before the closed head of the gorge */
    if (phase === "reach") { S.on = 0; S.playing = false; S.reach = 0; S.pace = 0; say(""); glide({ x: 0, z: 124, yaw: 0 }, 6); }
    if (phase === "chairs") { S.on = 0; S.playing = true; S.pace = 0; S.day = lastDay = END - 1; if (was === "gate" || was === "free") S.veil = 1; S.leg = 0; S.legAt = 0; rise(0); say(""); }
    if (phase === "seat") { S.settled = was === "judged"; S.terms = S.terms || 14; sit(); S.on = 0; S.playing = true; S.pace = 0; S.day = lastDay = OPEN; before = 10; rise(99); deed("Blow the horn"); glide({ x: 0, z: LAST - 1.1, yaw: 0 }, 3.2); say("From here falls one made Atlantic, with its days and its weather."); }
    if (phase === "judged") { S.playing = false; judged(); }
    if (phase === "today") {
      var ears = S.seat ? S.seat.ears : N, clock = new Date(S.nextToday || Date.now()), told = isoDay(newest(RELEASES)[0]), now = dayOf(clock.getFullYear(), clock.getMonth() + 1, clock.getDate());
      S.seat = { real: true, ears: ears, cries: [], word: "", wordAt: -99, count: told, end: Math.min(END - 2, Math.max(told + 31, now)), terms: S.terms || 14, t: 0, at: 0, out: 0, list: RELEASES, answer: "", asking: false, done: false };
      S.settled = true; S.on = 0; S.playing = true; S.pace = 2; S.day = lastDay = OPEN - POURS; before = readingAt(S.day); rise(99); S.glide = null; S.cam.x = 0; S.cam.yaw = 0; S.cam.z = LAST - 1.1; deed("Blow the horn"); say("");
    }
    buttons();
  }
  function aside(t) { $("aside").textContent = t; $("aside").hidden = !t; }
  /* the one thing to do now, and what else there is */
  function deed(what, others) { $("deed").textContent = what; $("deed").disabled = false; $("ears").textContent = ""; show("again", others); show("on", others); }
  function terms(label) { $("terms-label").textContent = label; show("terms", true); $("terms").querySelector("button").focus({ preventScroll: true }); }
  function offer() { show("act", true); $("deed").focus({ preventScroll: true }); }
  function months(v) { v = Math.max(1, Math.round(v)); return v === 1 ? "one month" : v + " months"; }
  function wager() {
    var L = S.let, h, t, w, was = function (q) { return t[q] && h[q] !== null; };
    if (S.grip) return S.now - S.gripAt < 4.2 ? "You hold the water back. The last of it falls." : "Nothing falls. Let go, and see which wall comes back first.";
    if (!L) return S.since < 9 ? "Which wall has nothing coming? Time runs on. Stand on the one you trust." : "Press and hold the water back, then let go. What is near its end comes back late, or not at all.";
    h = L.half; t = L.told.map(function (at) { return S.now >= at; });      // the eye first: the water has to fall before a word says so
    if (was(0) && was(1)) return "Half the left wall was back after " + months(h[0]) + ", half the right after " + months(h[1]) + "." + (L.ended ? " " + (L.ended === 1 ? "One fall" : L.ended + " falls") + " will not come back." : "");
    w = was(0) ? 0 : 1; if (!was(w)) return "";
    return t[1 - w] ? "Half the " + wallName[w] + " wall was back after " + months(h[w]) + ". On the " + wallName[1 - w] + ", " + L.gone[1 - w] + " falls will not come back." : "Half the " + wallName[w] + " wall is back, " + months(h[w]) + " later.";
  }
  /* one line where the visitor stands; the counts of the visit go into the text behind "What this is" */
  function verdict() {
    var q = summary(), set = wallName[1 - S.held], c = S.chose === null ? null : count(1 - S.held, S.chose), by = 0, i, same = q.held.horns + " of "; S.result = q;
    for (i = 0; i < N; i++) if (ended[i] < Infinity) by++;
    say(S.choice === S.held ? "You stood on the wall with nothing coming. In March 2024, " + same + "its 60 horns sounded all the same."
      : (S.choice === null ? "This wall was set to end. You did not choose." : "You stood on this wall, and it was set to end.") + " On the other nothing was coming. In March 2024, " + same + "its 60 horns sounded all the same.");
    var lines = ["The " + set + " wall was set to end." + (c ? " You chose in " + NAMES[dateOf(S.chose).getUTCMonth()] + " " + dateOf(S.chose).getUTCFullYear() + ", when " + (c.dry || "none") + " of its 60 falls had run dry." : ""),
      "In March 2024, " + q.set.horns + " of 60 horns sounded there, and " + q.held.horns + " of 60 on the wall with nothing coming.",
      "A post reads once a year, and over the years a false horn becomes likely: by 2024, " + q.once + " of the 60 posts with nothing coming had sounded at least once. Our own post has sounded once too.",
      "Left alone, " + q.readBefore + " of the falls a post had read would have run dry by 2070. At the last March before, " + q.last + " of their posts sounded, at the first March after, " + q.after + ".",
      years.length === N ? "The method that gave 2065, set on the twenty measured years of each fall, named a year before 2100 for " + dated(1 - S.held) + " of the 60 with the end set, and for " + dated(S.held) + " of the 60 with nothing coming." : "",
      S.hands ? "You held the water back " + (S.hands === 1 ? "once" : S.hands === 2 ? "twice" : S.hands + " times") + ". In this equation " + (by ? by + (by === 1 ? " fall" : " falls") : "no fall") + " did not survive it." : ""];
    $("visit").replaceChildren.apply($("visit"), lines.filter(Boolean).map(function (t) { var p = document.createElement("p"); p.textContent = t; return p; })); show("visit-box", true);
    deed("Go on", true); offer();
  }
  function dayName(day) { var d = dateOf(day); return d.getUTCDate() + " " + NAMES[d.getUTCMonth()] + " " + d.getUTCFullYear(); }
  /* of silences that had lasted this many days, the share that was the end: the largest length in the table that is not longer */
  function silence(n) { var t = CRYNUMBERS.silence.lasted, k = 0; while (k + 1 < t.length && t[k + 1].days <= n) k++; return t[k]; }
  /* what the visitor's terms are worth: six hundred made oceans of each of the three kinds, called at the first silence that long */
  function worth(days) {
    var k = CRYNUMBERS.rest.kinds, of = function (kind) { return k[kind].terms.filter(function (t) { return t.days === days; })[0]; }, h = of("held"), d = of("dry"), l = of("rest");
    var after = function (n) { return n < 45 ? n + " days" : n < 700 ? months(n / 30.44) : Math.round(n / 365.25) + " years"; };
    return "On six hundred made oceans of each kind, " + days + " days of silence give " + (h.early || "no") + " false calls with nothing coming and " + (d.early || "none") + " too early where an end comes. The " + (d.early ? "others" : "calls") + " come " + after(d.wait) + " after an end that runs dry, " + after(l.wait) + " after one that leaves water" + (l.never > 9 ? "; in " + l.never + " of these the call never comes" : "") + ".";
  }
  function judged() {
    var s = S.seat, good = s.cries.filter(function (c) { return c.good; })[0], right = s.cries.filter(function (c) { return c.after; }).length, back_ = s.stops.filter(function (q) { return q.back; }).length, stop = Math.min(s.low, s.end ? s.end.from / 2 + OPEN : Infinity), reads = 0, on = 0, last = null, k;
    for (k = 11; k < READINGS; k++) if (dayOf(2014 + k, 3, 22) < stop && s.bits[k] >= 0) { reads++; last = s.bits[k] > 0; if (last) on++; }
    var times = function (q) { return q === 1 ? "once" : q === 2 ? "twice" : q + " times"; }, called = s.cries.length, month_ = NAMES[dateOf(s.low === Infinity ? 0 : s.low).getUTCMonth()] + " " + dateOf(s.low === Infinity ? 0 : s.low).getUTCFullYear();
    if (s.kind === DRY) say(good ? "You called it on day " + Math.max(1, Math.ceil(good.dry)) + ", and the water never came back. " + (good.ears === N ? "All the posts took up your horn." : "By then only " + good.ears + " of 120 posts took it up.")
      : "On " + dayName(OPEN + s.end.from / 2) + " the water stopped for good. " + (called ? "You had called before, and not again." : "You sat there, and nobody said so."));
    else if (s.kind === SOME) say("It ended in " + month_ + ", and the water still runs. " + (right === 1 ? "You called it once after that, and you were right, though the water came back." : right ? "You called it " + times(right) + " after that, and you were right each time, though the water came back."  : called ? "You had called before that, and not again." : "You never called it."));
    else say("Nothing was coming. " + (back_ ? "The water stopped " + times(back_) + " and always came back." : "The water never stopped.") + (called ? " You called " + times(called) + ", and " + s.ears + " of 120 posts would still answer." : ""));
    aside((s.kind === SOME ? s.f.rest.toFixed(0) + " million cubic metres a second are left. None of the papers says that it must be gone. " : "") + worth(S.terms)
      + (reads ? " The horn in front of you was on at " + on + " of " + reads + " readings" + (s.kind !== NOTHING ? ", and at the last before the end it was " + (last ? "on" : "silent") : "") + "." : ""));
    deed("Now the Atlantic"); terms("Or sit down again, and call it the end after"); offer();
  }

  /* ---------- horns ---------- */
  function sound(kind) {                                            // kind: a new reading, or the standing alarms again
    var on = [], c = S.cam, i, loud = S.sound && S.sound.isOn();
    for (i = 0; i < N; i++) { var b = bitsAt(i, S.day); if (b && (i % SIDE) < S.on) on.push([i, b, Math.hypot(G.POSTX * (i < SIDE ? -1 : 1) - c.x, G.fallZ(i % SIDE) - c.z)]); }
    on.sort(function (a, b) { return a[2] - b[2]; });
    var span = S.pace > 1 ? Math.min(3.2, 365.25 / S.pace) : 4.5, cap = S.pace > 200 ? 13 : 22;
    var pick = on.length <= cap ? on : on.filter(function (_, k) { return k < cap / 2 || (k * 7 + S.rounds) % Math.ceil(on.length / cap * 2) === 0; });
    pick.forEach(function (h) {
      var wait = Math.random() * span * 0.86; flare[h[0]] = S.now + wait; if (!loud) return;      // the lamp flares as its horn is heard
      var a = Math.atan2(G.POSTX * (h[0] < SIDE ? -1 : 1) - c.x, -(G.fallZ(h[0] % SIDE) - c.z)) - c.yaw, pan = Math.sin(a), wall = h[0] < SIDE ? -1 : 1;
      pan = pan * 0.55 + 0.45 * wall * Math.cos(c.yaw);
      S.sound.horn(h[1], pan, h[2], wait, false, S.pace > 200 ? 1.02 : 1);
    });
    var o = S.seat ? Math.max(0, S.seat.bits[Math.min(READINGS - 1, readingAt(S.day))]) : bitsAt(OURS, S.day); if (o && kind === "new") { flare[OURS] = S.now; if (loud) S.sound.horn(o, 0, 60, 0.05, true); }
    S.rounds++;
  }

  /* ---------- the walk past the chairs: a halt at five of them, and fast past the others ---------- */
  var HALTS = [["MAN", 3.6, 10.8], ["MC25", 5.2, 5.2], ["DD25", 3.6, 7.4], ["MET", 2.4, 4.2], ["RC26", 4.8, 5.2]];
  var LEGS = HALTS.map(function (h) { var i = place(h[0]), s = row[i].x < 0 ? -1 : 1; return { id: h[0], z: row[i].z + 8.2, x: s * 1.5, yaw: s * 0.10, go: h[1], stay: h[2] }; });
  LEGS.push({ id: "last", z: LAST + 11, x: 0, yaw: 0, go: 4.6, stay: 1e9 });
  /* the method behind the chair of 2065 has read the visitor's own falls. Where it put a year before 2100, the lamp is on */
  function asked() { return "The method behind this one has read your falls. It put a year before 2100 on " + (dated(1 - S.held) || "none") + " of the 60 with an end, and on " + (dated(S.held) || "none") + " of the 60 with none."; }
  function chairs(dt) {
    rise(S.since); S.legAt += S.playing ? dt : 0; var leg = LEGS[S.leg], t = S.legAt, w = cues.chairs, at = ahead(), there = t > leg.go - 1.2, id;
    if (S.auto && S.legAt <= dt + 1e-6) glide({ x: leg.x, z: leg.z, yaw: leg.yaw }, leg.go);
    if (S.auto && S.now - S.moved < 0.5) S.auto = false;              // whoever walks alone is not led any further
    if (S.auto && t > leg.go + leg.stay) { S.leg++; S.legAt = 0; }
    id = S.auto ? (there ? leg.id : "") : at < CHAIRS.length ? CHAIRS[at].id : "last"; S.asked = id === "DD25";
    if (S.auto && S.leg === 0) say(t < 1.2 ? "" : t < SECOND - 0.3 ? w.first : t < SECOND + 3.7 ? w.second : w.MAN);
    else if (id === "DD25") say(asked());
    else if (w[id] && id !== "first") say(w[id]);
    else if (S.auto) say(t < 0.4 ? "" : leg.id === "MC25" ? w.early : leg.id === "RC26" ? w.late : "");
    else say(at < place("MET") ? w.early : w.late);
    if ($("terms").hidden && S.cam.z < LAST + 12.5) { terms("Sit down, and call it the end after"); aside("Six days is the longest silence in twenty years of measurements."); show("skip", false); }
  }

  /* ---------- one step ---------- */
  var before = -99, nextRound = 0;
  function tick(dt) {
    lastNow = S.now; lastDay = S.day; S.now += dt; S.since += dt;
    if (S.phase === "stop") S.pace = 1 / (S.day < dayOf(2009, 12, 18) + 0.4 ? 1.5 : S.day < dayOf(2009, 12, 25) ? 2.4 : 2);      // slower while nothing falls
    if (S.phase === "draw") S.pace = 365.25 / (S.day < dayOf(2014, 4, 1) ? 1.9 : 2.8);
    if (S.phase === "seat") { S.wait = false; if (S.playing && S.since > 4.2) ride(dt); }
    else if (S.phase === "today") { S.wait = false; if (S.playing) pass(dt); }
    else if (S.phase === "chairs") S.wait = false;
    else if (S.playing) {                                           // the year waits for the posts, never the other way round
      var to = Math.min(END - 1, S.day + S.pace * dt), next = readingAt(to); S.wait = next > readingAt(S.day) && !known(next);
      S.day = S.wait ? Math.max(S.day, dayOf(2014 + next, 3, 22) - 0.01) : to;
    } else S.wait = false;
    if (S.phase !== "gate") date(1);
    if (!S.seat) hand(dt); step(dt);
    if (S.phase === "stop") { cue(cues.stop); if (S.day >= dayOf(2010, 1, 2)) enter("draw"); }
    else if (S.phase === "draw") {
      while (S.on < SIDE && G.fallZ(S.on) < S.cam.z + 14) S.on++; if (S.since > 17) S.on = SIDE;
      if (S.day >= Y(2021, 9) && !S.near) { S.near = true; if (S.now - S.moved > 5) glide({ x: 0, z: 205, yaw: 0 }, 8.5); }      // the record closes before the eye, not far off
      cue(cues.draw); if (S.day >= OPEN) enter("end");
    } else if (S.phase === "end") { if (S.since > 8 && known(10)) enter("wager"); else if (S.since > 3.8) say("The mist is not the water’s. It stands for a count we do not have."); }
    else if (S.phase === "wager") { S.on = SIDE; if (!S.wait) say(wager()); if (S.day >= END - 1) enter("over"); }
    else if (S.phase === "over") { S.on = SIDE; if (S.since > 8.5 && !S.result) verdict(); if (S.since > 16 && S.result && S.result.half) { say("The end was set for 2065. Left alone, half of that wall is dry by " + S.result.half + "."); S.result.half = 0; } }
    else if (S.phase === "reach") {                                 // the button is the same. Nothing answers it
      var r = S.reach ? S.now - S.reach : S.since > 22 ? 3 : -1;
      if (r < 0) { if (S.since > 4) say("And the Atlantic?"); if (S.since > 6 && $("ask").hidden) show("ask", true); }
      else if (r < 2.6) say(""); else if (r < 7.5) { var lost = 0; for (var u = 0; u < N; u++) if (ended[u] < Infinity) lost++; say("Nothing answers. No hand reaches it, and none should." + (lost ? " " + (lost === 1 ? "One" : lost) + " of your falls did not survive yours." : "")); } else say("The tests have to wait until the weather pushes it, and then watch how it comes back.");
      if (r > 8.5 && $("act").hidden) { show("ask", false); deed("Go on to the dates"); offer(); }
    }
    else if (S.phase === "chairs") chairs(dt);
    else if (S.phase === "seat") {
      var s = S.seat, last = s.cries[s.cries.length - 1], h = halfAt(S.day), dry = s.run[h] / 2; if (S.since > 1.4) rise(99);
      if (last && last.good === null && s.end && h >= s.end.from && dry > 60) last.good = true;                  // it does not come back
      if ($("act").hidden && S.since > 4.2) offer();
      var open_ = last && last.good === null; $("deed").disabled = !!(open_ || last && last.good); if (S.since > 4.2) $("ears").textContent = s.ears + (s.ears === 1 ? " post listens" : " posts listen");
      if (S.since < 5.2) say("From here falls one made Atlantic, with its days and its weather.");
      else if (S.since < 11 && !s.cries.length && !dry) say("Perhaps nothing is coming. Perhaps an end is set. When you think that it has ended, blow the horn.");
      else if (s.word && S.now - s.wordAt < 3.2) say(s.word); else if (dry && last && last.good) say("It does not come back.");
      else if (dry >= S.terms && !open_ && dry < 365) say("No water for " + S.terms + " days. That is what you agreed to call the end.");
      else if (dry > 6) say(dry < 25 ? "In twenty years of measurements the longest silence lasted six days." : dry < 365 ? "Is it over? Nobody else will say." : "A year without water.");
      else say(dry ? "It has stopped." : "");
      if (s.over) { if (!s.done) s.done = S.now; if (S.now - s.done > 1.6) enter("judged"); }
    }
    else if (S.phase === "after") {
      S.on = SIDE; var c = count(1 - S.held, S.day);
      if (S.since > 6) say(c.dry === 0 ? "" : c.dry < 4 ? "One wall begins to run dry." : c.dry < 26 ? "" : c.dry < 38 ? "Of the dry ones, " + c.dryHorns + " in " + c.dry + " sound their horns now, over rock." : "");
      if (S.skip) { say("The posts are still reading their falls."); if (known(READINGS - 1)) enter("over"); } else if (S.day >= END - 1) enter("over");
    }
    var shut = (!S.seat || S.seat.real) && S.day >= OPEN - 0.5; S.veil += ((shut ? 1 : 0) - S.veil) * Math.min(1, dt * (shut ? 0.55 : S.seat ? 0.9 : 3));
    /* lamps follow the readings; a horn is one round of the year */
    var k = readingAt(S.day), i;
    for (i = 0; i < N; i++) aim[i] = S.asked ? (years[i] < 2100 ? 1 : 0) : (i % SIDE) < S.on && bitsAt(i, S.day) ? 1 : 0; aim[OURS] = (S.seat ? !S.seat.real && S.seat.bits[Math.min(READINGS - 1, k)] > 0 : bitsAt(OURS, S.day)) ? 1 : 0;
    if (S.seat) for (i = 0; i <= N; i++) aim[i] = S.now >= flare[i] && S.now < lit[i] ? 1 : i < N ? (rank[i] < S.seat.ears ? 0.2 : 0) : aim[i];      // a glow at every post that still listens
    for (i = 0; i <= N; i++) { var t = S.now - flare[i], up = calm || t < 0 || t > 4 ? 0 : Math.min(1, t / 0.12) * Math.exp(-Math.max(0, t - 0.12) * 1.5); lamps[i] += (aim[i] * (0.8 + 0.95 * up) - lamps[i]) * Math.min(1, dt * 9); }
    if (k !== before) { if (k >= 0 && S.playing && !/^(reach|chairs|today)$/.test(S.phase)) { sound("new"); nextRound = S.now + 9; } before = k; }
    else if (k >= 0 && S.now > nextRound && !/^(reach|chairs|seat|judged|today)$/.test(S.phase)) { sound("again"); nextRound = S.now + (S.phase === "over" ? 4.4 : 6); }
    for (i = 0; i < N; i++) bare[i] += ((!S.seat && dryAt(i, S.day) ? 1 : S.seat ? bare[i] : 0) - bare[i]) * Math.min(1, dt * (still ? 4 : 0.7));
    scene.pour(S.now, fill);
    /* the air and the ear follow the water that lands now */
    var land = [0, 0], m = 0; scene.falls.forEach(function (f, q) { land[q < SIDE ? 0 : 1] += Math.max(0, scene.edge(f.idx, S.now - f.T)); });
    for (i = 0; i < 2; i++) { land[i] /= SIDE * D.monthly_mean; S.wet[i] += (0.10 + 0.95 * land[i] - S.wet[i]) * Math.min(1, dt * 0.8); }
    S.land = [land[0], land[1], Math.max(0, scene.edge(OURS, S.now - scene.headTime)) / D.mean * (1 - Math.min(1, S.veil * 1.1))];
    if (S.sound) { var e = S.playing && S.pace < 3 ? series(wind, S.day) : 3; S.sound.water(S.land[2], land[0], land[1], isNaN(e) ? 0 : Math.max(0, Math.min(1, (-e - 1) / 8)), S.cam.z, S.cam.yaw); }
  }
  function paint() { size(); scene.draw(S.cam, { now: S.now, wet: S.wet, veil: S.veil, lamps: lamps, bare: bare, dim: 0, chairs: S.phase === "chairs" || S.seat ? row : null }); hud(); }

  var hudAt = -1;
  function hud() {
    if (S.phase === "gate") return; if (!still && S.now - hudAt < 0.08) return; hudAt = S.now;
    var d = dateOf(S.day), slow = S.phase === "end" || S.pace < 3 && S.day < OPEN, l = count(0, S.day), r = count(1, S.day), k = readingAt(S.day), o, flow;
    if (S.phase === "chairs") {
      var c = CHAIRS[ahead()]; $("date").textContent = c ? c.back : "no year"; $("flow").textContent = c ? c.who + (c.judge ? ". In the seat: " + c.judge : ". The seat is empty") : "The seat is empty"; show("sides", false); return;
    }
    if (S.seat && S.seat.real) {
      var w = S.seat, v = oursAt(S.day); var on = S.pace < 12 || w.t >= WHOLE ? dayName(Math.floor(S.day + 1e-6)) : NAMES[d.getUTCMonth()] + " " + d.getUTCFullYear();
      $("date").textContent = w.out < 1 ? on : w.out === 1 ? "1 day" : w.out.toLocaleString("en-GB") + " days";      // from here on it is not the date that counts, but how long nobody has
      $("flow").textContent = !isNaN(v) ? v.toFixed(1) + " million m³ a second" : w.out < 1 ? "counted, and given out against an e-mail address" : "without a count, to " + on; show("sides", false); return;
    }
    if (S.seat) {
      var h = halfAt(S.day), dry = S.seat.run[h] / 2; slow = S.pace < 40;
      flow = dry ? "no water for " + (dry < 1 ? "half a day" : dry < 60 ? daysOf(Math.floor(dry)) : Math.round(dry / 30.4) + " months") : seatFlow(S.day).toFixed(slow ? 1 : 0) + " million m³ a second";
      $("date").textContent = slow ? dayName(S.day) : String(d.getUTCFullYear()); $("flow").textContent = flow; show("sides", false); return;
    }
    if (S.phase === "reach") { $("date").textContent = ""; $("flow").textContent = "No open record since 22 March 2024"; show("sides", false); return; }
    $("date").textContent = slow ? dayName(S.day) : S.phase === "wager" ? NAMES[d.getUTCMonth()].slice(0, 3) + " " + d.getUTCFullYear() : String(d.getUTCFullYear());
    o = slow ? oursAt(S.day) : oursMonth(S.day);
    $("flow").textContent = S.wait ? "the posts are still reading" : isNaN(o) ? "the Atlantic: no open record" : slow ? (o < 0 ? "−" : "") + Math.abs(o).toFixed(1) + " million cubic metres a second" + (o < 0 ? ", the other way" : "") : "the Atlantic: " + Math.abs(o).toFixed(0) + " million m³ a second";
    [["left", l], ["right", r]].forEach(function (q) {
      var c = q[1]; $(q[0] + "-horns").textContent = c.known < SIDE ? "–" : c.horns; $(q[0] + "-state").textContent = c.dry ? c.dry + (c.dry === 1 ? " fall dry" : " falls dry") + (c.hand ? ", " + c.hand + " by hand" : "") : "all running";
    });
    show("sides", /^(after|over|free)$/.test(S.phase) && k >= 0);    // until the wager is closed the ear and the lamps say it, not a number
    if (document.activeElement !== $("when")) $("when").value = S.day;
  }

  /* ---------- buttons ---------- */
  function buttons() {
    $("play").textContent = S.playing ? "Pause" : "Run"; $("play").setAttribute("aria-pressed", String(S.playing));
    $("ear").textContent = S.sound && S.sound.isOn() ? "Sound on" : "Sound off"; $("ear").setAttribute("aria-pressed", String(!!(S.sound && S.sound.isOn())));
    $("pace").textContent = S.pace && S.pace < 3 ? "Day by day" : "Year by year";
  }
  function begin(withSound) {
    if (withSound) { if (!S.sound) S.sound = CRY.sound.create(); if (S.sound) S.sound.on(true); }
    enter("stop"); canvas.focus({ preventScroll: true });
  }
  $("enter").addEventListener("click", function () { begin(true); });
  $("quiet").addEventListener("click", function () { begin(false); });
  $("ear").addEventListener("click", function () { if (!S.sound) S.sound = CRY.sound.create(); if (S.sound) S.sound.on(!S.sound.isOn()); buttons(); });
  $("play").addEventListener("click", function () {
    if (this.hidden) return;
    if (S.phase === "end") { if (known(10)) enter("wager"); return; }
    if (S.phase === "over" || S.phase === "judged") { free(); S.day = Math.min(S.day, END - 2); if (S.day > END - 400) S.day = 0; }
    S.playing = !S.playing; if (S.playing && !S.pace) S.pace = 365.25 / 4.4; buttons();
  });
  $("pace").addEventListener("click", function () { if (S.phase === "over" || S.phase === "end") free(); if (S.phase !== "free") free(); S.pace = S.pace < 3 && S.pace > 0 ? 365.25 / 4.4 : 1 / 1.5; S.playing = true; buttons(); });
  $("skip").addEventListener("click", function () { if (S.phase === "stop") enter("draw"); else if (S.phase === "draw") { S.on = SIDE; S.cam.x = 0; S.cam.yaw = 0; S.cam.z = 205; S.glide = null; enter("end"); } else if (S.phase === "after") { S.skip = true; S.playing = false; } else if (S.phase === "today") { S.seat.skip = true; S.playing = true; buttons(); } else if (S.phase === "chairs") { rise(99); S.since = 99; S.auto = false; S.moved = S.now; S.glide = null; S.cam.x = 0; S.cam.yaw = 0; S.cam.z = LAST + 11; } });
  function free() { if (S.grip) { S.gripAt = -99; grip(false); } S.phase = "free"; document.body.dataset.phase = "free"; S.seat = null; S.on = SIDE; say(""); aside(""); show("act", false); show("terms", false); show("ask", false); show("skip", false); show("count", false); show("play", true); show("band", true); }
  $("when").max = String(END - 1); $("when").addEventListener("input", function () { if (S.phase !== "free") free(); S.playing = false; S.day = +this.value; buttons(); });
  [["choose-left", 0], ["choose-right", 1]].forEach(function (q) { $(q[0]).addEventListener("click", function () { S.choice = q[1]; S.chose = S.day; enter("after"); }); });
  (function () {                                                     // press and hold; a key does it too, and a bare click holds for as long as the last water falls
    var b = $("hold"), key = function (e) { return e.key === " " || e.key === "Enter"; };
    b.addEventListener("pointerdown", function (e) { try { b.setPointerCapture(e.pointerId); } catch (x) { /* a pointer that is gone */ } grip(true); });
    ["pointerup", "pointercancel", "blur"].forEach(function (t) { b.addEventListener(t, function () { grip(false); }); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    b.addEventListener("keydown", function (e) { if (key(e)) { e.preventDefault(); if (!e.repeat) grip(true); } });
    b.addEventListener("keyup", function (e) { if (key(e)) { e.preventDefault(); grip(false); } });
    b.addEventListener("click", function (e) { if (!e.detail && !S.grip) { grip(true); grip(false); } });
  })();
  Array.prototype.forEach.call(document.querySelectorAll("#terms button"), function (b) { b.addEventListener("click", function () { S.terms = +b.dataset.days; enter("seat"); canvas.focus({ preventScroll: true }); }); });
  $("deed").addEventListener("click", function () { if (S.phase === "seat" || S.phase === "today") cry(); else { enter({ over: "reach", reach: "chairs", judged: "today" }[S.phase] || "seat"); canvas.focus({ preventScroll: true }); } });
  $("count").addEventListener("click", inquire);
  $("on").addEventListener("click", function () { free(); S.day = Math.min(S.day, END - 2); buttons(); });
  $("again").addEventListener("click", function () { S.moved = -99; plant((S.seed * 7 + 13) % 99991 + 1); S.cam.z = 200; S.cam.x = 0; S.cam.yaw = 0; S.on = 0; S.veil = 0; enter("draw"); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-stop]"), function (b) { b.addEventListener("click", function () { var p = b.dataset.stop.split("-"); about(false); free(); S.day = dayOf(+p[0], +p[1], +p[2]); S.pace = 1 / 1.5; S.playing = true; S.moved = S.now; S.glide = null; S.cam.x = 0; S.cam.yaw = 0; S.cam.z = 190; buttons(); }); });
  function about(yes) { $("about").hidden = !yes; if (yes) $("about").querySelector("h2").focus(); else $("more").focus({ preventScroll: true }); }
  $("more").addEventListener("click", function () { about($("about").hidden); }); $("more-gate").addEventListener("click", function () { about(true); });
  $("close").addEventListener("click", function () { about(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("about").hidden) about(false); });

  /* ---------- run ---------- */
  document.body.dataset.phase = "gate";
  document.addEventListener("visibilitychange", function () { if (S.sound) S.sound.hush(document.hidden); });
  if (!scene) { document.body.classList.add("flat"); $("about").hidden = false; return; }
  plant(+(query.get("seed") || 0) || 1 + Math.floor(Math.random() * 99990));
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); document.body.classList.add("flat"); });
  size(); lastNow = S.now - 8; scene.pour(S.now, fill);
  var set = function () { scene.letters(CHAIRS.map(function (c) { return [c.back, c.who]; }).concat([["", ""]])); };
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("condensed 700 60px Cabin"), document.fonts.load("500 20px Cabin")]).then(set, set); else set();
  var last = 0;
  function loop(t) {
    requestAnimationFrame(loop); if (document.hidden) { last = t; return; }
    var dt = last ? (t - last) / 1000 : 0.016; last = t;
    if (dt < 1) {                                                    // a weaker machine gets a coarser picture within a second or two
      S.slow += (Math.min(dt, 0.25) - S.slow) * 0.12; S.frame++;
      if (S.frame % 20 === 0 && S.slow > 0.030 && S.scale > 0.36) S.scale *= S.slow > 0.07 ? 0.7 : 0.85;
      else if (S.frame % 180 === 0 && S.slow < 0.0175 && S.scale < 1) S.scale = Math.min(1, S.scale * 1.08);
    }
    tick(Math.min(0.1, dt)); paint();
  }
  if (!still) requestAnimationFrame(loop);

  /* the check, and anyone curious, can read the state and step the clock */
  CRY.app = { S: S, tick: tick, paint: paint, enter: enter, begin: begin, count: count, summary: summary, dayOf: dayOf, oursAt: oursAt, free: free, buttons: buttons,
    read: function () { return { done: done, wanted: wanted, workers: workers.length }; }, known: known, bitsAt: bitsAt, scene: scene, plant: plant, grip: grip, cry: cry, date: date, dated: dated, years: function () { return years; }, worth: worth, chairs: row, ended: ended, bare: bare, OPEN: OPEN, END: END, silence: silence, late: late, RELEASES: RELEASES, halfDry: halfDry,
    run: function (seconds, dt) { dt = dt || 0.05; for (var t = 0; t < seconds - 1e-6; t += dt) tick(dt); paint(); } };
})();
