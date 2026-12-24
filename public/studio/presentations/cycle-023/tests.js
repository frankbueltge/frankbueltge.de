/* CRY WATER — the seven published warning tests, run on one record as long as it is so far.
   Adapted from the Field's ews111.js (field-research, study 111, Apache-2.0): the indicators, their windows and their
   rules are the Field's, unchanged. Changed here: the copies with
   the same spectrum are drawn two at a time by a fast Fourier transform for any length, the limits of the 2014 test come
   from a table for every length of record, and only the seven answers are returned.
     B14  Boulton, Allison & Lenton 2014      variance, autocorrelation: Kendall's tau against white noise
     B23  Ben-Yami et al. 2023 (after Boers 2021)  variance, autocorrelation, restoring rate: slope against copies
     DD23 Ditlevsen & Ditlevsen 2023          variance, autocorrelation: last window against the baseline
   No library. Runs in a worker, in the page and in node. */
(function (root) {
  "use strict";
  var CRY = root.CRY = root.CRY || {};
  var MONTH = 1 / 12;
  var NAMES = ["variance (2014)", "autocorrelation (2014)", "variance (2023)", "autocorrelation (2023)",
    "restoring rate (2023)", "variance (2023, with a date)", "autocorrelation (2023, with a date)"];

  function settings(n) {
    return {
      b14_bandwidth: n * 100 / 800, b14_window: Math.floor(n / 2),
      b21_running: 2 * Math.floor(n * 50 / 151 / 2) + 1, b21_window: Math.round(n * 70 / 151),
      dd_window: Math.round(n * 50 / 151), dd_baseline: Math.round(n * 54 / 151)
    };
  }

  function removeCalendarMean(x) {
    var n = x.length, out = new Float64Array(n), m, k, s, c;
    for (m = 0; m < 12; m++) {
      s = 0; c = 0;
      for (k = m; k < n; k += 12) { s += x[k]; c++; }
      for (k = m; k < n; k += 12) out[k] = x[k] - s / c;
    }
    return out;
  }

  /* ---------- detrending ---------- */
  function kernelResidual(x, sd) {
    var n = x.length, out = new Float64Array(n), g = new Float64Array(n), i, j;
    for (i = 0; i < n; i++) g[i] = Math.exp(-0.5 * (i / sd) * (i / sd));
    for (i = 0; i < n; i++) {
      var s = 0, w = 0;
      for (j = 0; j < n; j++) { var q = g[i > j ? i - j : j - i]; s += q * x[j]; w += q; }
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
  function products(a, sa, b, sb, len) {
    var c = new Float64Array(len + 1);
    for (var i = 0; i < len; i++) c[i + 1] = c[i] + a[sa + i] * b[sb + i];
    return c;
  }
  function centred(x) {
    var n = x.length, m = 0, i, o = new Float64Array(n);
    for (i = 0; i < n; i++) m += x[i]; m /= n;
    for (i = 0; i < n; i++) o[i] = x[i] - m;
    return o;
  }
  function varianceAc1(x0, w) {
    var x = centred(x0), n = x.length, q = n - w + 1;
    var S = cumulative(x), S2 = products(x, 0, x, 0, n), Q = products(x, 1, x, 0, n - 1);
    var v = new Float64Array(q), a = new Float64Array(q);
    for (var i = 0; i < q; i++) {
      var s = S[i + w] - S[i], m = s / w, va = (S2[i + w] - S2[i]) / w - m * m;
      var p = Q[i + w - 1] - Q[i];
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
  function slope(z) {
    var n = z.length, m = (n - 1) / 2, s = 0, t2 = 0;
    for (var i = 0; i < n; i++) { s += z[i] * (i - m); t2 += (i - m) * (i - m); }
    return s / t2;
  }
  function tau(z) {
    var n = z.length, s = 0, f = Float32Array.from(z);
    for (var i = 0; i < n; i++) { var a = f[i]; for (var j = i + 1; j < n; j++) s += (f[j] > a) - (f[j] < a); }
    return s / (n * (n - 1) / 2);
  }
  function rank(obs, nul) { var c = 0; for (var i = 0; i < nul.length; i++) if (nul[i] >= obs) c++; return (1 + c) / (1 + nul.length); }

  /* ---------- a Fourier transform for any length, by its prime factors ---------- */
  var plans = {};
  function plan(n) {
    if (plans[n]) return plans[n];
    var f = [], m = n, p = 2, c = new Float64Array(n), s = new Float64Array(n);
    while (m % 4 === 0) { f.push(4); m /= 4; }
    while (m > 1) { if (m % p === 0) { f.push(p); m /= p; } else p++; }
    for (var i = 0; i < n; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = Math.sin(2 * Math.PI * i / n); }
    return (plans[n] = { n: n, f: f, c: c, s: s, tr: new Float64Array(64 + p), ti: new Float64Array(64 + p) });
  }
  function transform(P, sign, inR, inI, outR, outI) {
    var N = P.n, C = P.c, S = P.s, tr = P.tr, ti = P.ti;
    (function work(oo, io, stride, fi, n) {
      var p = P.f[fi], m = n / p, q, u, q1;
      if (m === 1) for (q = 0; q < p; q++) { outR[oo + q] = inR[io + q * stride]; outI[oo + q] = inI[io + q * stride]; }
      else for (q = 0; q < p; q++) work(oo + q * m, io + q * stride, stride * p, fi + 1, m);
      for (u = 0; u < m; u++) {
        for (q = 0; q < p; q++) { tr[q] = outR[oo + u + q * m]; ti[q] = outI[oo + u + q * m]; }
        for (q1 = 0; q1 < p; q1++) {
          var k = u + q1 * m, step = (stride * k) % N, tw = 0, ar = tr[0], ai = ti[0];
          for (q = 1; q < p; q++) {
            tw += step; if (tw >= N) tw -= N;
            var c = C[tw], s = sign * S[tw];
            ar += tr[q] * c - ti[q] * s; ai += tr[q] * s + ti[q] * c;
          }
          outR[oo + k] = ar; outI[oo + k] = ai;
        }
      }
    })(0, 0, 1, 0, N);
  }
  function amplitudes(z0) {
    var z = centred(z0), n = z.length, P = plan(n), R = new Float64Array(n), I = new Float64Array(n), h = n >> 1;
    transform(P, -1, z, new Float64Array(n), R, I);
    var out = new Float64Array(h + 1);
    for (var k = 1; k <= h; k++) out[k] = Math.sqrt(R[k] * R[k] + I[k] * I[k]) / n;
    return out;
  }
  /* two copies at once: same size at every frequency, a new phase at each */
  function copies(amp, n, r) {
    var P = plan(n), h = n >> 1, ZR = new Float64Array(n), ZI = new Float64Array(n), a = new Float64Array(n), b = new Float64Array(n);
    for (var k = 1; k <= h; k++) {
      var g = amp[k];
      if (2 * k === n) {
        ZR[k] = g * (r.u() < 0.5 ? 1 : -1); ZI[k] = g * (r.u() < 0.5 ? 1 : -1);
      } else {
        var f1 = 2 * Math.PI * r.u(), f2 = 2 * Math.PI * r.u();
        var ar = g * Math.cos(f1), ai = g * Math.sin(f1), br = g * Math.cos(f2), bi = g * Math.sin(f2);
        ZR[k] = ar - bi; ZI[k] = ai + br;              // A(k) + i B(k)
        ZR[n - k] = ar + bi; ZI[n - k] = br - ai;      // conj A(k) + i conj B(k)
      }
    }
    transform(P, 1, ZR, ZI, a, b);
    return [a, b];
  }

  /* ---------- the last window against the baseline ---------- */
  function dd23(x, cfg) {
    var n = x.length, w = cfg.dd_window, b = varianceAc1(x.subarray(0, cfg.dd_baseline), cfg.dd_baseline);
    var bv = b[0][0], br = b[1][0], m = (w - 1) / 2, t2 = 0, t, i = n - w, s = 0, st = 0;
    for (t = 0; t < w; t++) { t2 += (t - m) * (t - m); s += x[i + t]; st += x[i + t] * (t - m); }
    s /= w; st /= t2;
    var vv = 0, cc = 0, before = 0;
    for (t = 0; t < w; t++) { var e = x[i + t] - s - st * (t - m); vv += e * e; if (t) cc += e * before; before = e; }
    var al = br > 0 ? -Math.log(br) / MONTH : NaN, T = w * MONTH;
    return { variance: vv / w, autocorrelation: cc / vv, base_v: bv, base_r: br,
      edge_v: bv + 2 * Math.sqrt(2 * bv * bv / (al * T)), edge_r: br + 2 * Math.sqrt(2 * al * MONTH * MONTH / T) };
  }

  /* ---------- all seven ---------- */
  function limits(table, n) {
    var i = Math.max(0, Math.min(table.length - 1, Math.round((n - 120) / 12)));
    return table[i];
  }
  function run(monthly, opt) {
    var x = removeCalendarMean(monthly), n = x.length, cfg = settings(n), i, j;
    var k = kernelResidual(x, 0.3706 * cfg.b14_bandwidth), b14 = varianceAc1(k, cfg.b14_window);
    var res = runningResidual(x, cfg.b21_running), va = varianceAc1(res, cfg.b21_window);
    var b21 = [slope(va[0]), slope(va[1]), slope(restoringRate(res, cfg.b21_window))];
    var lim = limits(opt.limits, n), t = [tau(b14[0]), tau(b14[1])];
    var nul = [[], [], []], amp = amplitudes(res);
    for (i = 0; i < opt.copies; i += 2) {
      var two = copies(amp, n, opt.rng);
      for (j = 0; j < 2 && i + j < opt.copies; j++) {
        var c = varianceAc1(two[j], cfg.b21_window);
        nul[0].push(slope(c[0])); nul[1].push(slope(c[1])); nul[2].push(slope(restoringRate(two[j], cfg.b21_window)));
      }
    }
    var ps = b21.map(function (z, q) { return rank(z, nul[q]); }), d = dd23(x, cfg);
    return { sounds: [t[0] > lim[0], t[1] > lim[1], ps[0] <= 0.05, ps[1] <= 0.05, ps[2] <= 0.05,
      d.variance > d.edge_v, d.autocorrelation > d.edge_r], tau: t, p: ps, slope: b21, dd: d };
  }

  CRY.tests = { NAMES: NAMES, settings: settings, run: run, tau: tau, slope: slope, varianceAc1: varianceAc1,
    amplitudes: amplitudes, copies: copies, centred: centred };
})(typeof self !== "undefined" ? self : globalThis);
