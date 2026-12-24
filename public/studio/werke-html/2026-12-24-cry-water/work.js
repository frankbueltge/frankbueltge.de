/* CRY WATER — the visit: the clock, the walk, the horns, the wager. */
(function () {
  "use strict";
  var G = CRY.gorge, O = CRY.ocean, D = CRYDATA, SIDE = G.SIDE, OURS = G.OURS, N = 2 * SIDE;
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
    held: 0, seed: 0, falls: [], bits: [], cue: "", cam: { x: 0, y: 2.3, z: 200, yaw: 0, pitch: 0.3, fov: 1 }, glide: null, since: 0, rounds: 0, sound: null, frame: 0, slow: 0, scale: 1, result: null };
  var lamps = new Float32Array(G.ALL), aim = new Float32Array(G.ALL), flare = new Float32Array(G.ALL).fill(-99), flows = [];
  function plant(seed) {
    S.seed = seed; var r = O.rng(seed); S.held = r.u() < 0.5 ? 0 : 1; S.falls = []; S.bits = []; flows = [];
    for (var i = 0; i < N; i++) {
      var wall = i < SIDE ? 0 : 1, set = wall !== S.held, f = O.asFlow(O.made(seed * 1000 + i, set, MONTHS), D.monthly_mean, D.monthly_sd, 240);
      flows.push(f.flow); S.falls.push({ wall: wall, set: set, dry: f.dry });
    }
    for (i = 0; i <= N; i++) S.bits.push(new Int16Array(READINGS).fill(-1));
    read();
  }
  function bitsAt(i, day) { var k = readingAt(day); if (k < 0 || (i === OURS && k > 10)) return 0; var b = S.bits[i][Math.min(READINGS - 1, k)]; return b < 0 ? 0 : b; }
  function dryAt(i, day) { var d = S.falls[i].dry; return d >= 0 && day >= d * MONTH; }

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
    var c = { horns: 0, running: 0, dry: 0, dryHorns: 0, known: 0 }, k = Math.min(READINGS - 1, readingAt(day));
    for (var i = wall * SIDE; i < wall * SIDE + SIDE; i++) {
      var d = dryAt(i, day), b = bitsAt(i, day); if (k >= 0 && S.bits[i][k] >= 0) c.known++;
      if (d) { c.dry++; if (b) c.dryHorns++; } else c.running++; if (b) c.horns++;
    }
    return c;
  }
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
    return { once: once, set: count(set, OPEN), held: count(S.held, OPEN), last: last, readBefore: readBefore, after: after, readAfter: readAfter, dry: count(set, END - 1).dry };
  }

  /* ---------- the scene ---------- */
  var canvas = $("gorge"), scene = null;
  try { scene = G.create(canvas, { keep: still || query.has("keep"), small: Math.min(innerWidth, innerHeight) < 600, samples: still ? 0 : undefined }); } catch (e) { console.error(e); }
  var lastDay = S.day, lastNow = S.now;
  function fill(t, row) {
    var f = lastNow === S.now ? 1 : Math.min(1, Math.max(0, (t - lastNow) / (S.now - lastNow))), day = lastDay + (S.day - lastDay) * f;
    var m = Math.min(MONTHS - 1, Math.max(0, day / MONTH)), a = Math.floor(m), b = Math.min(MONTHS - 1, a + 1), g = m - a;
    for (var i = 0; i < N; i++) row[i] = (i % SIDE) < S.on ? flows[i][a] * (1 - g) + flows[i][b] * g : 0;
    var o = S.pace > 20 ? oursMonth(day) : oursAt(day); row[OURS] = isNaN(o) ? 0 : o;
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
  function walk(m) { S.cam.z = Math.max(52, Math.min(G.FAR, S.cam.z + m)); }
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
    if (g) { g.t += dt; var u = Math.min(1, g.t / g.s); u = u * u * u * (u * (6 * u - 15) + 10); for (var k in g.to) c[k] = g.from[k] + (g.to[k] - g.from[k]) * u; if (g.t >= g.s) S.glide = null; }
    var want = pitchAt(c.z) * Math.max(0.35, Math.cos(c.yaw)); c.pitch += (want - c.pitch) * (still ? 1 : Math.min(1, dt * 2.5));
    c.y = 2.3 + 0.05 * Math.sin(S.now * 0.7);
  }

  /* ---------- words on the water ---------- */
  function say(t) { if (S.cue === t) return; S.cue = t; var c = $("say"); c.classList.remove("in"); clearTimeout(say.t); var put = function () { c.textContent = t; c.classList.toggle("in", !!t); }; if (still) put(); else say.t = setTimeout(put, 260); }
  function show(id, yes) { $(id).hidden = !yes; }
  var wallName = ["left", "right"];

  var Y = function (y, m) { return dayOf(y, m || 1, 1); };
  var cues = {
    stop: [
      [dayOf(2009, 12, 13), "The Atlantic’s overturning, as strong as it was measured. A day takes a second and a half."],
      [dayOf(2009, 12, 19) + 0.3, "On 19 December 2009 it stopped."],
      [dayOf(2009, 12, 21), "For five and a half days it ran the other way."],
      [dayOf(2009, 12, 24) + 0.5, "At noon on Christmas Eve it came back."],
      [dayOf(2009, 12, 27), "Most of the instruments keep what they read until a ship lifts them. The paper that reported that winter is dated October 2012."]
    ],
    draw: [
      [0, "Now from the first days of the record, April 2004. A year takes three seconds."],
      [Y(2005, 11), "On the two walls fall a hundred and twenty made Atlantics, all from one published equation."],
      [Y(2007, 8), "On one wall nothing is coming. On the other the end is set for 2065. You are not told which."],
      [dayOf(2009, 12, 12), "December 2009. At this pace, a blink."],
      [Y(2010, 11), "Every fall has a post with a horn. After ten years the posts begin to read their falls."],
      [Y(2012, 8), "Seven published warning tests, once a year. If one of them sounds, so does the horn."],
      [Y(2014, 4), "Our own post sounds too, at its first reading, March 2014."],
      [Y(2015, 6), "It never has again."],
      [Y(2017, 2), "Listen left, listen right. Which wall has nothing coming?"],
      [Y(2020, 1), ""]
    ],
    after: []
  };
  function cue(list) { var t = null; for (var i = 0; i < list.length; i++) if (S.day >= list[i][0]) t = list[i][1]; if (t !== null) say(t); }

  function enter(phase) {
    S.phase = phase; S.since = 0; S.skip = false; document.body.dataset.phase = phase;
    show("gate", phase === "gate"); show("band", phase !== "gate"); show("ask", false); show("verdict", false); show("skip", phase === "stop" || phase === "draw" || phase === "after");
    if (phase === "stop") { S.day = lastDay = dayOf(2009, 12, 14); S.pace = 1 / 1.5; S.playing = true; S.on = 0; S.veil = 0; glide({ x: 0, z: 172, yaw: 0 }, 24); }
    if (phase === "draw") { S.day = lastDay = 0; S.playing = true; S.veil = 0; S.choice = null; glide({ x: 0, z: G.FAR - 22, yaw: 0 }, 34); }
    if (phase === "end") { S.day = OPEN; S.playing = false; S.pace = 0; say("22 March 2024. Here the open record ends."); }
    if (phase === "after") { S.playing = true; S.pace = 365.25 / 1.2; var s = S.choice ? 1 : -1; say("You stand on the " + wallName[S.choice] + ". Time runs on, a year in little more than a second."); if (S.now - S.moved > 5) glide({ x: s * 7, z: 360, yaw: s * 0.10 }, 50); }
    if (phase === "over") { S.day = END - 1; S.playing = false; verdict(); }
    buttons();
  }
  function ask() {
    var l = count(0, OPEN), r = count(1, OPEN);
    say("Which wall has nothing coming? Stand on the one you trust.");
    $("tally-left").textContent = l.horns + " of 60 horns sound."; $("tally-right").textContent = r.horns + " of 60 horns sound.";
    show("ask", true);
  }
  function verdict() {
    var q = summary(), right = S.choice === S.held, set = wallName[1 - S.held];
    S.result = q; say("");
    $("verdict-head").textContent = S.choice === null ? "The " + set + " wall was set to end." : right ? "You stood on the wall with nothing coming." : "You stood on the wall that was set to end.";
    $("verdict-1").textContent = "In March 2024, " + q.set.horns + " of 60 horns sounded on the wall that has ended and " + q.held.horns + " of 60 on the wall that has not.";
    $("verdict-2").textContent = "Sixty falls give a hint. We have only one. It was silent then and has sounded once, in 2014. So had " + q.once + " of the 60 with nothing coming, at least once by 2024.";
    $("verdict-3").textContent = "Of the " + q.readBefore + " falls that ran dry, " + q.last + " had a horn on at the last reading before, " + q.after + " at the first reading after.";
    show("verdict", true); $("verdict-head").focus({ preventScroll: true });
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
    var o = bitsAt(OURS, S.day); if (o && kind === "new") { flare[OURS] = S.now; if (loud) S.sound.horn(o, 0, 60, 0.05, true); }
    S.rounds++;
  }

  /* ---------- one step ---------- */
  var before = -99, nextRound = 0;
  function tick(dt) {
    lastNow = S.now; lastDay = S.day; S.now += dt; S.since += dt;
    if (S.phase === "draw") S.pace = 365.25 / (S.day < dayOf(2014, 4, 1) ? 3.2 : 4.4);
    if (S.playing) {                                                // the year waits for the posts, never the other way round
      var to = Math.min(END - 1, S.day + S.pace * dt), next = readingAt(to); S.wait = next > readingAt(S.day) && !known(next);
      S.day = S.wait ? Math.max(S.day, dayOf(2014 + next, 3, 22) - 0.01) : to;
    } else S.wait = false;
    step(dt);
    if (S.phase === "stop") { cue(cues.stop); if (S.day >= dayOf(2010, 1, 1)) enter("draw"); }
    else if (S.phase === "draw") {
      while (S.on < SIDE && G.fallZ(S.on) < S.cam.z + 14) S.on++; if (S.since > 26) S.on = SIDE;
      cue(cues.draw); if (S.day >= OPEN) enter("end");
    } else if (S.phase === "end") { if (S.since > 9.5 && known(10)) { if ($("ask").hidden) ask(); } else if (S.since > 4.5) say("What the Atlantic has done since, the open file does not say."); }
    else if (S.phase === "after") {
      S.on = SIDE; var c = count(1 - S.held, S.day);
      if (S.since > 6) say(c.dry === 0 ? "" : c.dry < 4 ? "One wall begins to run dry." : c.dry < 26 ? "" : c.dry < 38 ? "Of the dry ones, " + c.dryHorns + " in " + c.dry + " sound their horns now, over rock." : "");
      if (S.skip) { say("The posts are still reading their falls."); if (known(READINGS - 1)) enter("over"); } else if (S.day >= END - 1) enter("over");
    }
    S.veil += ((S.day >= OPEN - 0.5 ? 1 : 0) - S.veil) * Math.min(1, dt * (S.day >= OPEN ? 0.55 : 3));
    /* lamps follow the readings; a horn is one round of the year */
    var k = readingAt(S.day), i;
    for (i = 0; i < N; i++) aim[i] = (i % SIDE) < S.on && bitsAt(i, S.day) ? 1 : 0; aim[OURS] = bitsAt(OURS, S.day) ? 1 : 0;
    for (i = 0; i <= N; i++) { var t = S.now - flare[i], up = calm || t < 0 || t > 4 ? 0 : Math.min(1, t / 0.12) * Math.exp(-Math.max(0, t - 0.12) * 1.5); lamps[i] += (aim[i] * (0.8 + 0.95 * up) - lamps[i]) * Math.min(1, dt * 9); }
    if (k !== before) { if (k >= 0 && S.playing) { sound("new"); nextRound = S.now + 9; } before = k; }
    else if (k >= 0 && S.now > nextRound && S.phase !== "over") { sound("again"); nextRound = S.now + 6; }
    scene.pour(S.now, fill);
    /* the air and the ear follow the water that lands now */
    var land = [0, 0], m = 0; scene.falls.forEach(function (f, q) { land[q < SIDE ? 0 : 1] += Math.max(0, scene.edge(f.idx, S.now - f.T)); });
    for (i = 0; i < 2; i++) { land[i] /= SIDE * D.monthly_mean; S.wet[i] += (0.10 + 0.95 * land[i] - S.wet[i]) * Math.min(1, dt * 0.8); }
    S.land = [land[0], land[1], Math.max(0, scene.edge(OURS, S.now - scene.headTime)) / D.mean * (1 - Math.min(1, S.veil * 1.1))];
    if (S.sound) { var e = S.playing && S.pace < 3 ? series(wind, S.day) : 3; S.sound.water(S.land[2], land[0], land[1], isNaN(e) ? 0 : Math.max(0, Math.min(1, (-e - 1) / 8)), S.cam.z, S.cam.yaw); }
  }
  function paint() { size(); scene.draw(S.cam, { now: S.now, wet: S.wet, veil: S.veil, lamps: lamps, dim: 0 }); hud(); }

  var hudAt = -1;
  function hud() {
    if (S.phase === "gate") return; if (!still && S.now - hudAt < 0.08) return; hudAt = S.now;
    var d = dateOf(S.day), slow = S.pace < 3 && S.day < OPEN, l = count(0, S.day), r = count(1, S.day), k = readingAt(S.day);
    $("date").textContent = slow || S.phase === "end" ? d.getUTCDate() + " " + NAMES[d.getUTCMonth()] + " " + d.getUTCFullYear() : String(d.getUTCFullYear());
    var o = slow || S.phase === "end" ? oursAt(S.day) : oursMonth(S.day);
    $("flow").textContent = S.wait ? "the posts are still reading" : isNaN(o) ? "the Atlantic: no open record" : slow ? (o < 0 ? "−" : "") + Math.abs(o).toFixed(1) + " million cubic metres a second" + (o < 0 ? ", the other way" : "") : "the Atlantic: " + Math.abs(o).toFixed(0) + " million m³ a second";
    [["left", l], ["right", r]].forEach(function (q) {
      var c = q[1]; $(q[0] + "-horns").textContent = c.known < SIDE ? "–" : c.horns; $(q[0] + "-state").textContent = c.dry ? c.dry + " falls dry" : "all running";
    });
    show("sides", S.on > 0 && k >= 0);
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
    if (S.phase === "end") { if (known(10)) ask(); return; }
    if (S.phase === "over") { free(); S.day = Math.min(S.day, END - 2); if (S.day > END - 400) S.day = 0; }
    S.playing = !S.playing; if (S.playing && !S.pace) S.pace = 365.25 / 4.4; buttons();
  });
  $("pace").addEventListener("click", function () { if (S.phase === "over" || S.phase === "end") free(); if (S.phase !== "free") free(); S.pace = S.pace < 3 && S.pace > 0 ? 365.25 / 4.4 : 1 / 1.5; S.playing = true; buttons(); });
  $("skip").addEventListener("click", function () { if (S.phase === "stop") enter("draw"); else if (S.phase === "draw") { S.on = SIDE; S.cam.z = Math.max(S.cam.z, G.FAR - 22); S.glide = null; enter("end"); } else if (S.phase === "after") { S.skip = true; S.playing = false; } });
  function free() { S.phase = "free"; document.body.dataset.phase = "free"; S.on = SIDE; say(""); show("ask", false); show("verdict", false); show("skip", false); show("band", true); }
  $("when").max = String(END - 1); $("when").addEventListener("input", function () { if (S.phase !== "free") free(); S.playing = false; S.day = +this.value; buttons(); });
  [["choose-left", 0], ["choose-right", 1]].forEach(function (q) { $(q[0]).addEventListener("click", function () { S.choice = q[1]; enter("after"); }); });
  $("on").addEventListener("click", function () { free(); S.day = Math.min(S.day, END - 2); buttons(); });
  $("again").addEventListener("click", function () { S.moved = -99; plant((S.seed * 7 + 13) % 99991 + 1); S.cam.z = 200; S.cam.x = 0; S.cam.yaw = 0; S.on = 0; enter("draw"); });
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
    read: function () { return { done: done, wanted: wanted, workers: workers.length }; }, known: known, bitsAt: bitsAt, scene: scene, plant: plant,
    run: function (seconds, dt) { dt = dt || 0.05; for (var t = 0; t < seconds - 1e-6; t += dt) tick(dt); paint(); } };
})();
