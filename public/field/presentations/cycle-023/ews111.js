/* Study 111 — the same tests as ews111.py, one record at a time, so that they run in the reader's browser.
   verify111.mjs compares every indicator with the Python results on the ocean's record. No library. */
(function (root) {
  "use strict";
  var MONTH = 1 / 12;

  function settings(n) {
    return {
      b14_bandwidth: n * 100 / 800, b14_window: Math.floor(n / 2),
      b21_running: 2 * Math.floor(n * 50 / 151 / 2) + 1, b21_window: Math.round(n * 70 / 151),
      dd_window: Math.round(n * 50 / 151), dd_baseline: Math.round(n * 54 / 151)
    };
  }

  /* ---------- random numbers that can be drawn again from their seed ---------- */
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

  /* ---------- records ---------- */
  function removeCalendarMean(x) {
    var n = x.length, out = new Float64Array(n), m, k, s, c;
    for (m = 0; m < 12; m++) {
      s = 0; c = 0;
      for (k = m; k < n; k += 12) { s += x[k]; c++; }
      for (k = m; k < n; k += 12) out[k] = x[k] - s / c;
    }
    return out;
  }
  function autoregression(phi, sigma2, n, r) {
    var p = phi.length, burn = 240, x = new Float64Array(n + burn + p), sd = Math.sqrt(sigma2);
    for (var t = p; t < x.length; t++) {
      var v = sd * r.normal();
      for (var j = 0; j < p; j++) v += phi[j] * x[t - 1 - j];
      x[t] = v;
    }
    return x.slice(x.length - n);
  }

  /* ---------- detrending ---------- */
  function kernelResidual(x, sd) {
    var n = x.length, out = new Float64Array(n);
    for (var i = 0; i < n; i++) {
      var s = 0, w = 0;
      for (var j = 0; j < n; j++) { var d = (i - j) / sd, g = Math.exp(-0.5 * d * d); s += g * x[j]; w += g; }
      out[i] = x[i] - s / w;
    }
    return out;
  }
  function runningResidual(x, r) {
    var n = x.length, h = r >> 1, c = cumulative(x), out = new Float64Array(n);
    for (var i = 0; i < n; i++) {
      var a = Math.max(0, i - h), b = Math.min(n, i + h + 1);
      out[i] = x[i] - (c[b] - c[a]) / (b - a);
    }
    return out;
  }

  /* ---------- indicators in sliding windows ---------- */
  function cumulative(v) { var c = new Float64Array(v.length + 1); for (var i = 0; i < v.length; i++) c[i + 1] = c[i] + v[i]; return c; }
  function products(a, sa, b, sb, len) { // running sums of a[sa+i]*b[sb+i]
    var c = new Float64Array(len + 1);
    for (var i = 0; i < len; i++) c[i + 1] = c[i] + a[sa + i] * b[sb + i];
    return c;
  }
  function centred(x) { var n = x.length, m = 0, i, o = new Float64Array(n); for (i = 0; i < n; i++) m += x[i]; m /= n; for (i = 0; i < n; i++) o[i] = x[i] - m; return o; }

  function varianceAc1(x0, w) {
    var x = centred(x0), n = x.length, q = n - w + 1;
    var S = cumulative(x), S2 = products(x, 0, x, 0, n), P = products(x, 1, x, 0, n - 1);
    var v = new Float64Array(q), a = new Float64Array(q);
    for (var i = 0; i < q; i++) {
      var s = S[i + w] - S[i], m = s / w, va = (S2[i + w] - S2[i]) / w - m * m;
      var p = P[i + w - 1] - P[i];
      var cov = p - m * ((s - x[i + w - 1]) + (s - x[i])) + (w - 1) * m * m;
      v[i] = va; a[i] = cov / (w * va);
    }
    return [v, a];
  }

  function restoringRate(x00, w) {
    var x = centred(x00), n = x.length, N = w - 1, k = N - 1, q = n - w + 1, i;
    var y = new Float64Array(n - 1);
    for (i = 0; i < n - 1; i++) y[i] = x[i + 1] - x[i];
    var L = n - 1, cX = cumulative(x.subarray(0, L)), cY = cumulative(y);
    var cXX = products(x, 0, x, 0, L), cXY = products(x, 0, y, 0, L), cYY = products(y, 0, y, 0, L);
    var M = L - 1, xaxb = products(x, 1, x, 0, M), xayb = products(x, 1, y, 0, M), xbya = products(x, 0, y, 1, M), yayb = products(y, 1, y, 0, M);
    var out = new Float64Array(q);
    for (i = 0; i < q; i++) {
      var X = cX[i + N] - cX[i], Y = cY[i + N] - cY[i], XX = cXX[i + N] - cXX[i], XY = cXY[i + N] - cXY[i], YY = cYY[i + N] - cYY[i];
      // a = the later month of a pair, b = the earlier one
      var sxa = cX[i + N] - cX[i + 1], sxb = cX[i + N - 1] - cX[i], sya = cY[i + N] - cY[i + 1], syb = cY[i + N - 1] - cY[i];
      var aa = cXX[i + N] - cXX[i + 1], bb = cXX[i + N - 1] - cXX[i], ab = xaxb[i + k] - xaxb[i];
      var aya = cXY[i + N] - cXY[i + 1], byb = cXY[i + N - 1] - cXY[i], ayb = xayb[i + k] - xayb[i], bya = xbya[i + k] - xbya[i], yy = yayb[i + k] - yayb[i];
      var rho = 0, b = 0;
      for (var it = 0; it <= 9; it++) {
        if (it) {
          var me = (Y - b * X) / N, r0 = (YY - 2 * b * XY + b * b * XX) / N - me * me;
          var ea = sya - b * sxa, eb = syb - b * sxb, eab = yy - b * (ayb + bya) + b * b * ab;
          rho = ((eab - me * (ea + eb) + k * me * me) / k) / r0;
        }
        var sx = sxa - rho * sxb, sy = sya - rho * syb;
        var sxx = aa - 2 * rho * ab + rho * rho * bb, sxy = aya - rho * (ayb + bya) + rho * rho * byb;
        b = (sxy - sx * sy / k) / (sxx - sx * sx / k);
      }
      out[i] = b;
    }
    return out;
  }

  /* ---------- measures of a rise ---------- */
  function slope(z) { var n = z.length, m = (n - 1) / 2, s = 0, t2 = 0; for (var i = 0; i < n; i++) { s += z[i] * (i - m); t2 += (i - m) * (i - m); } return s / t2; }
  function tau(z) {
    var n = z.length, s = 0, f = Float32Array.from(z);
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) s += f[j] > f[i] ? 1 : f[j] < f[i] ? -1 : 0;
    return s / (n * (n - 1) / 2);
  }
  function p(obs, nul) { var c = 0; for (var i = 0; i < nul.length; i++) if (nul[i] >= obs) c++; return (1 + c) / (1 + nul.length); }

  /* ---------- copies with the same spectrum and a new order ---------- */
  var tables = {};
  function table(n) {
    if (!tables[n]) { var c = new Float64Array(n), s = new Float64Array(n); for (var i = 0; i < n; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = Math.sin(2 * Math.PI * i / n); } tables[n] = [c, s]; }
    return tables[n];
  }
  function amplitudes(z0) {
    var z = centred(z0), n = z.length, T = table(n), h = n >> 1, out = new Float64Array(h + 1);
    for (var k = 1; k <= h; k++) {
      var re = 0, im = 0;
      for (var t = 0, q = 0; t < n; t++) { re += z[t] * T[0][q]; im -= z[t] * T[1][q]; q += k; if (q >= n) q -= n; }
      out[k] = Math.sqrt(re * re + im * im) * (n % 2 === 0 && k === h ? 1 : 2) / n;
      if (n % 2 === 0 && k === h) out[k] *= re < 0 ? -1 : 1;
    }
    return out;
  }
  function phaseCopy(amp, n, r) {
    var T = table(n), h = n >> 1, out = new Float64Array(n);
    for (var k = 1; k <= h; k++) {
      var A, B, t, q;
      if (n % 2 === 0 && k === h) { A = amp[k] * (Math.cos(2 * Math.PI * r.u()) >= 0 ? 1 : -1); B = 0; }
      else { var f = 2 * Math.PI * r.u(); A = amp[k] * Math.cos(f); B = amp[k] * Math.sin(f); }
      for (t = 0, q = 0; t < n; t++) { out[t] += A * T[0][q] - B * T[1][q]; q += k; if (q >= n) q -= n; }
    }
    return out;
  }

  /* ---------- the last window against the baseline ---------- */
  function dd23(x, cfg) {
    var n = x.length, w = cfg.dd_window, b = varianceAc1(x.subarray(0, cfg.dd_baseline), cfg.dd_baseline);
    var bv = b[0][0], br = b[1][0], q = n - w + 1, v = new Float64Array(q), a = new Float64Array(q), m = (w - 1) / 2, t2 = 0, i, t;
    for (t = 0; t < w; t++) t2 += (t - m) * (t - m);
    var e = new Float64Array(w);
    for (i = 0; i < q; i++) {
      var s = 0, st = 0;
      for (t = 0; t < w; t++) { s += x[i + t]; st += x[i + t] * (t - m); }
      s /= w; st /= t2;
      var vv = 0, cc = 0;
      for (t = 0; t < w; t++) { e[t] = x[i + t] - s - st * (t - m); vv += e[t] * e[t]; if (t) cc += e[t] * e[t - 1]; }
      v[i] = vv / w; a[i] = cc / vv;
    }
    var al = br > 0 ? -Math.log(br) / MONTH : NaN, T = w * MONTH;
    return { variance: v, autocorrelation: a, base_v: bv, base_r: br,
      edge_v: bv + 2 * Math.sqrt(2 * bv * bv / (al * T)), edge_r: br + 2 * Math.sqrt(2 * al * MONTH * MONTH / T) };
  }

  /* ---------- all seven, and the first-published form of three beside them ---------- */
  var TESTS = ["B14 variance", "B14 autocorrelation", "B23 variance", "B23 autocorrelation", "B23 restoring rate",
    "DD23 variance", "DD23 autocorrelation"];
  function indicators(x, cfg) {
    var k = kernelResidual(x, 0.3706 * cfg.b14_bandwidth), r = runningResidual(x, cfg.b21_running);
    var b14 = varianceAc1(k, cfg.b14_window), b21 = varianceAc1(r, cfg.b21_window).concat([restoringRate(r, cfg.b21_window)]);
    return { b14: b14, residual: r, b21: b21, dd: dd23(x, cfg) };
  }
  function run(x, opt) {
    var cfg = settings(x.length), I = indicators(x, cfg), n = x.length, r = opt.rng, i, j;
    var sounds = [tau(I.b14[0]) > opt.b14[0], tau(I.b14[1]) > opt.b14[1]];
    var nul = [[], [], []], amp = amplitudes(I.residual);
    for (i = 0; i < opt.copies; i++) {
      var c = phaseCopy(amp, n, r), va = varianceAc1(c, cfg.b21_window);
      nul[0].push(slope(va[0])); nul[1].push(slope(va[1])); nul[2].push(slope(restoringRate(c, cfg.b21_window)));
    }
    var ps = I.b21.map(function (z, j) { return p(slope(z), nul[j]); });
    ps.forEach(function (v) { sounds.push(v <= 0.05); });
    var d = I.dd, last = d.variance.length - 1;
    sounds.push(d.variance[last] > d.edge_v, d.autocorrelation[last] > d.edge_r);
    var first = [];
    if (opt.firstForm) for (j = 0; j < 3; j++) {
      var am = amplitudes(I.b21[j]), own = [];
      for (i = 0; i < opt.copies; i++) own.push(slope(phaseCopy(am, I.b21[j].length, r)));
      first.push(p(slope(I.b21[j]), own) <= 0.05);
    }
    return { sounds: sounds, first: first, p: ps, indicators: I, settings: cfg };
  }

  root.EWS111 = { TESTS: TESTS, settings: settings, rng: rng, removeCalendarMean: removeCalendarMean, autoregression: autoregression,
    indicators: indicators, run: run, tau: tau, slope: slope, varianceAc1: varianceAc1, restoringRate: restoringRate };
})(typeof window === "undefined" ? globalThis : window);
