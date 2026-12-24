/* CRY WATER — the made Atlantics.
   One equation, drawn again for every fall. It is the one Ditlevsen & Ditlevsen published in 2023 to date a collapse of
   the Atlantic overturning (Nature Communications 14, 4254, equations 1-2):
       dX = -(A X^2 + lambda(t)) dt + sigma dW
   with their values. On one wall lambda never moves: no change is coming. On the other it moves in a straight line from
   1924 to zero in 2065: the end is set. The numbers and the reading once a month follow the Field's study 111
   (field-research, ews111.py, Apache-2.0); the drawing in the browser is the Studio's.
   No library. Runs in the page, in a worker and in node. */
(function (root) {
  "use strict";
  var CRY = root.CRY = root.CRY || {};

  var P = { A: 0.86, lambda0: -2.34 / 0.86, sigma: Math.sqrt(0.3), ramp_from: 1924, end: 2065 };
  var FIRST = 2004.25;          // April 2004, the month the direct record begins
  var STEPS = 10;               // steps of the equation in one month

  /* random numbers that can be drawn again from their seed */
  function rng(seed) {
    var a = seed >>> 0, spare = null;
    function u() {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function normal() {
      if (spare !== null) { var s = spare; spare = null; return s; }
      var r = Math.sqrt(-2 * Math.log(1 - u())), w = 2 * Math.PI * u();
      spare = r * Math.sin(w);
      return r * Math.cos(w);
    }
    return { u: u, normal: normal };
  }

  /* one made Atlantic: its state once a month from April 2004.
     set = false: nothing is coming. set = true: the end is set for 2065. */
  function made(seed, set, months) {
    var r = rng(seed), dt = 1 / 12 / STEPS, sq = P.sigma * Math.sqrt(dt), spin = 20;
    var t0 = (set ? P.ramp_from : FIRST) - spin;
    var before = Math.round((FIRST - t0) * 12);
    var x = Math.sqrt(-P.lambda0 / P.A);
    x += r.normal() * P.sigma / Math.sqrt(4 * Math.sqrt(-P.A * P.lambda0));
    var out = new Float32Array(months), gone = false;
    for (var m = 0; m < before + months; m++) {
      for (var i = 0; i < STEPS; i++) {
        var now = t0 + (m * STEPS + i) * dt, lam = P.lambda0;
        if (set) lam = P.lambda0 * (1 - Math.max(0, now - P.ramp_from) / (P.end - P.ramp_from));
        x = x - (P.A * x * x + lam) * dt + sq * r.normal();
        if (gone || x <= -3) { gone = true; x = -3; }
      }
      if (m >= before) out[m - before] = x;
    }
    return out;
  }

  /* The equation is written for a sea-surface temperature, not for a flow. To stand beside the measured one, each made
     record is shifted and stretched so that its months to March 2024 have the mean and the spread of the measured months.
     None of the seven tests changes under that. Once the state has passed through zero flow the fall is dry for good. */
  function asFlow(x, mean, sd, months) {
    var n = Math.min(months, x.length), m = 0, v = 0, i, out = new Float32Array(x.length), dry = -1;
    for (i = 0; i < n; i++) m += x[i]; m /= n;
    for (i = 0; i < n; i++) v += (x[i] - m) * (x[i] - m); v = Math.sqrt(v / n);
    for (i = 0; i < x.length; i++) {
      var s = mean + sd * (x[i] - m) / v;
      if (dry < 0 && x[i] < 0 && s <= 0) dry = i;
      out[i] = dry >= 0 ? 0 : Math.max(0, s);
    }
    return { flow: out, dry: dry, mean: m, sd: v };
  }

  /* When an ocean has ended. Three of the papers draw the same line: under six million cubic metres a second. So its end is the
     month from which its water, weather aside, stays under that line for good; -1 if that month never comes. */
  var LINE = 6;
  function under(f) { if (f.dry < 0) return -1; var k = f.dry; while (k > 0 && f.flow[k - 1] < LINE) k--; return k; }
  /* An end that is not a silence. The equation knows no floor, so its collapsed ocean runs dry. The papers that say how low the
     water must be say two to ten million cubic metres a second; none says that it must be gone. So: the same ocean, whose water does not
     fall under `rest`. */
  function leave(f, rest) {
    if (f.dry < 0) return f;
    var k = under(f), out = Float32Array.from(f.flow);
    for (var i = k; i < out.length; i++) out[i] = Math.max(rest, out[i]);
    return { flow: out, dry: -1, low: k, rest: rest, mean: f.mean, sd: f.sd };
  }
  /* A water that thins and never ends: from the middle of 1995 to 2014 in a straight line to a flow weaker by `share` in 2100. */
  function thin(f, mean, share) {
    var out = Float32Array.from(f.flow);
    for (var i = 0; i < out.length; i++) out[i] = Math.max(0, out[i] - mean * share * Math.max(0, FIRST + (i + 0.5) / 12 - 2005) / 95);
    return { flow: out, dry: -1, mean: f.mean, sd: f.sd };
  }

  /* A hand on the water. The same ocean under the same weather, pushed away from its course by e: the difference of the two
     runs of the equation is de = -A e (2 x + e) dt, exactly. Near its course the push dies away; past the point of no
     return it grows, and the hand has ended the fall. */
  function push(e, x, years) {
    var n = Math.max(1, Math.ceil(years / 0.01)), h = years / n;
    for (var i = 0; i < n; i++) { e += -P.A * e * (2 * x + e) * h; if (x + e < -2.6) return -Infinity; }
    return e > -0.003 ? 0 : e;
  }
  /* the state at which a fall stretched like this one stands at zero flow */
  function atZero(f, mean, sd) { return f.mean - mean * f.sd / sd; }

  /* Days for one made ocean: the line through its months, and on it the measured weather, each year the half-days of one
     measured year drawn by lot, less the line through that year's own months. After its end nothing falls. */
  var PER_MONTH = 365.25 / 12;
  function line(months, day) { var m = Math.max(0, Math.min(months.length - 1, day / PER_MONTH - 0.5)), a = Math.floor(m), b = Math.min(months.length - 1, a + 1); return months[a] + (months[b] - months[a]) * (m - a); }
  function weather(half, firstDay, monthly) {
    var w = new Float32Array(half.length);
    for (var i = 0; i < half.length; i++) w[i] = half[i] === -32768 ? 0 : half[i] / 100 - line(monthly, firstDay + i / 2);
    return w;
  }
  /* the same half-days, less the mean of their own measured year: what is left of an ocean that has ended swings as the
     Atlantic was measured to. That it would is an assumption; nobody has measured one. */
  function swings(half) {
    var w = new Float32Array(half.length);
    for (var a = 0; a < half.length; a += 730) {
      for (var i = a, m = 0, n = 0; i < Math.min(a + 730, half.length); i++) if (half[i] !== -32768) { m += half[i] / 100; n++; }
      for (i = a; i < Math.min(a + 730, half.length); i++) w[i] = half[i] === -32768 ? 0 : half[i] / 100 - m / n;
    }
    return w;
  }
  function days(f, w, seed, fromDay, toDay, year) {
    var r = rng(seed), n = Math.floor((toDay - fromDay) * 2), out = new Float32Array(n), from = 0, end = f.dry < 0 ? Infinity : f.dry * PER_MONTH, low = f.low === undefined ? Infinity : f.low * PER_MONTH;
    for (var h = 0; h < n; h++) {
      if (h % 730 === 0) from = Math.floor(r.u() * 19) * 730;
      var day = fromDay + h / 2; out[h] = day >= end ? 0 : day >= low ? line(f.flow, day) + year[from + h % 730] : line(f.flow, day) + w[from + h % 730];
    }
    return out;
  }
  /* the months of an ocean that has ended, from its days: what the post before it reads */
  function monthsOf(f, half, fromDay) {
    if (f.low === undefined) return f.flow;
    var out = Float32Array.from(f.flow);
    for (var k = f.low; k < out.length; k++) {
      var a = Math.max(0, Math.ceil((k * PER_MONTH - fromDay) * 2)), b = Math.min(half.length, Math.ceil(((k + 1) * PER_MONTH - fromDay) * 2)), m = 0;
      if (b <= a) continue; for (var h = a; h < b; h++) m += half[h]; out[k] = m / (b - a);
    }
    return out;
  }
  /* every stretch at or below zero: first half-day, length in half-days, and whether water ever came again */
  function stops(half) {
    var out = [], a = -1;
    for (var h = 0; h <= half.length; h++) { var z = h < half.length && half[h] <= 0; if (z && a < 0) a = h; if (!z && a >= 0) { out.push({ from: a, half: h - a, back: h < half.length }); a = -1; } }
    return out;
  }

  CRY.ocean = { P: P, FIRST: FIRST, PER_MONTH: PER_MONTH, rng: rng, made: made, asFlow: asFlow, push: push, LINE: LINE, under: under, leave: leave, thin: thin, atZero: atZero, line: line, weather: weather, swings: swings, days: days, monthsOf: monthsOf, stops: stops };
})(typeof self !== "undefined" ? self : globalThis);
