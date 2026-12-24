/* Taken over whole from the Field, study 112 (field-research, artifacts/cycle-023/with-no-change-coming/date112.js, Apache-2.0).
   Nothing below this comment is changed. Here it reads the walls: twenty years of months from every fall. */
/* Study 112 — the published dating method in the browser: date112.py for one record at a time.
   Ditlevsen & Ditlevsen 2023 (corrected 2025), supplement S1 and S2. No library. */
(function (root) {
  "use strict";
  var DT = 1 / 12, QMAX = 0.995, WMAX = 1 - Math.sqrt(1 - QMAX);

  /* The months before the change: mean, pull back per year, noise. */
  function baseline(x, k0) {
    var n = k0 - 1, mu = 0, i, ab = 0, aa = 0, e2 = 0;
    for (i = 0; i < k0; i++) mu += x[i] / k0;
    for (i = 0; i < n; i++) { ab += (x[i] - mu) * (x[i + 1] - mu); aa += (x[i] - mu) * (x[i] - mu); }
    var rho = ab / aa;
    if (!(rho > 0)) return null;
    for (i = 0; i < n; i++) { var r = x[i + 1] - mu - rho * (x[i] - mu); e2 += r * r; }
    var alpha = -Math.log(rho) / DT;
    return { mu: mu, alpha: alpha, s2: 2 * alpha * e2 / (n * (1 - rho * rho)) };
  }

  /* Minus the log-likelihood of the months from k0 on, for one A and one q (their Strang splitting). */
  function nll(x, k0, b, A, q, penalty) {
    var n = x.length - k0, h = DT / 2, v = 0, off = b.alpha / (2 * A);
    for (var i = 0; i < n; i++) {
      var s = Math.sqrt(1 - q * i / n), al = b.alpha * s, mu = b.mu + off * (s - 1), f = Math.exp(-al * DT);
      var om = b.s2 / (2 * al) * (1 - f * f), z0 = x[k0 - 1 + i] - mu, z1 = x[k0 + i] - mu;
      var d0 = 1 + A * h * z0, d1 = 1 - A * h * z1;
      if (!(d0 > 0) || !(d1 > 0)) return Infinity;
      var r = z1 / d1 - f * z0 / d0;
      v += 0.5 * Math.log(om) + r * r / (2 * om) + 2 * Math.log(d1);
    }
    return v + penalty * n * Math.max(1 / A - 1, 0);
  }
  function share(w, a) { var u = 1 - Math.min(w * Math.exp(a), WMAX); return 1 - u * u; }
  function year(q, k0, n, start) { return q > 0 ? start + k0 / 12 + (n - k0) / 12 / q : Infinity; }

  /* The method as published: A and the date are both searched for. opt: penalty, a_min, a_max, sd_there, start. */
  function fit(x, k0, opt) {
    var b0 = baseline(x, k0);
    if (!b0) return null;
    var u = opt.sd_there / Math.sqrt(b0.s2 / (2 * b0.alpha)), z = Float64Array.from(x, function (v) { return v * u; });
    var b = { mu: b0.mu * u, alpha: b0.alpha, s2: b0.s2 * u * u }, lo = Math.log(opt.a_min), hi = Math.log(opt.a_max);
    function f(a, w) { return nll(z, k0, b, Math.exp(a), share(w, a), opt.penalty); }
    var ba = lo, bw = 0, bv = Infinity, still = Infinity, w0 = 0.01, w1 = WMAX / opt.a_min, i, j, a, w, v;
    for (i = 0; i < 13; i++) for (j = 0; j < 18; j++) {
      a = lo + (hi - lo) * i / 12; w = j ? w0 * Math.pow(w1 / w0, (j - 1) / 16) : 0; v = f(a, w);
      if (!j && v < still) still = v;
      if (v < bv) { bv = v; ba = a; bw = w; }
    }
    bw = Math.min(bw, WMAX / Math.exp(ba));
    var da = (hi - lo) / 12, dw = Math.max(0.35 * bw, 0.01);
    for (var step = 0; step < 26; step++) {
      var ca = ba, cw = bw, cv = bv;
      for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) {
        if (!i && !j) continue;
        a = Math.min(hi, Math.max(lo, ba + da * i)); w = Math.min(WMAX / Math.exp(a), Math.max(0, bw + dw * j)); v = f(a, w);
        if (v < cv) { ca = a; cw = w; cv = v; }
      }
      if (cv < bv) { ba = ca; bw = cw; bv = cv; } else { da /= 2; dw /= 2; }
    }
    var A = Math.exp(ba), q = share(bw, ba);
    return { year: year(q, k0, x.length, opt.start), q: q, gain: still - bv, below: b.alpha / (2 * A) / u, base: b0 };
  }

  /* The date if the edge lies `below` sverdrups under the level before the change; no penalty, nothing else to choose. */
  function given(x, k0, below, opt) {
    var b = baseline(x, k0);
    if (!b) return null;
    var A = b.alpha / (2 * below), n = x.length, N = 1200, L = Math.log(QMAX / 1e-4), k, qs = [0], vs = [nll(x, k0, b, A, 0, 0)];
    for (k = 0; k < N; k++) { qs.push(1e-4 * Math.exp(L * k / (N - 1))); vs.push(nll(x, k0, b, A, qs[k + 1], 0)); }
    var m = 0;
    for (k = 1; k <= N; k++) if (vs[k] < vs[m]) m = k;
    var best = qs[m], bv = vs[m], a = qs[Math.max(0, m - 1)], c = qs[Math.min(N, m + 1)];
    if (m) for (k = 1; k < 40; k++) { var q = a + (c - a) * k / 40, v = nll(x, k0, b, A, q, 0); if (v < bv) { bv = v; best = q; } }
    var lo = m, hi = m;
    while (hi < N && vs[hi + 1] <= vs[m] + 1.92) hi++;
    while (lo > 0 && vs[lo - 1] <= vs[m] + 1.92) lo--;
    return { year: year(best, k0, n, opt.start), q: best, gain: vs[0] - bv, below: below, base: b,
      from: year(qs[hi], k0, n, opt.start), to: year(qs[lo], k0, n, opt.start) };
  }

  /* The level the current is drawn to, `t` years after the change began, tipping after `T` years. */
  function rest(r, t, T) { return r.base.mu + r.below * (Math.sqrt(Math.max(0, 1 - Math.max(0, t) / T)) - 1); }

  root.DATE112 = { baseline: baseline, nll: nll, fit: fit, given: given, rest: rest };
})(typeof window !== "undefined" ? window : globalThis);
