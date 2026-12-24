// The speed-up test of study 115 in plain script, the same as in build115.py: a straight line through yearly values with
// first-order autocorrelated errors, iterated, the first year kept (Prais and Winsten), Student's t with n - 2 degrees.
(function (root) {
  "use strict";
  function lgamma(z) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let s = 1.000000000190015, y = z;
    for (const v of c) s += v / ++y;
    const t = z + 5.5;
    return (z + 0.5) * Math.log(t) - t + Math.log(2.5066282746310005 * s / z);
  }
  const kept = new Map();
  function tQuantile(df) {
    if (kept.has(df)) return kept.get(df);
    const c = Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI));
    const area = (b) => { const n = 400, h = b / n; let s = 0; for (let i = 0; i <= n; i++) { const x = i * h; s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * Math.pow(1 + x * x / df, -(df + 1) / 2); } return c * s * h / 3; };
    let lo = 0, hi = 20;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (area(m) < 0.475) lo = m; else hi = m; }
    kept.set(df, (lo + hi) / 2);
    return kept.get(df);
  }
  function speedUp(y, years) {
    const n = y.length, mid = years.reduce((a, b) => a + b, 0) / n, x = years.map((v) => v - mid);
    let rho = 0, a = 0, b = 0, sb = 0;
    for (let round = 0; round < 25; round++) {
      const w = Math.sqrt(1 - rho * rho);
      let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const o = i ? 1 - rho : w, X = i ? x[i] - rho * x[i - 1] : w * x[0], z = i ? y[i] - rho * y[i - 1] : w * y[0];
        a11 += o * o; a12 += o * X; a22 += X * X; b1 += o * z; b2 += X * z;
      }
      const det = a11 * a22 - a12 * a12;
      a = (a22 * b1 - a12 * b2) / det; b = (a11 * b2 - a12 * b1) / det;
      let ss = 0, up = 0, down = 0;
      for (let i = 0; i < n; i++) {
        const o = i ? 1 - rho : w, X = i ? x[i] - rho * x[i - 1] : w * x[0], z = i ? y[i] - rho * y[i - 1] : w * y[0];
        ss += (z - a * o - b * X) ** 2;
        if (i) { const e = y[i] - a - b * x[i], p = y[i - 1] - a - b * x[i - 1]; up += e * p; down += p * p; }
      }
      sb = Math.sqrt(ss / (n - 2) * a11 / det);
      const next = Math.max(-0.98, Math.min(0.98, up / down));
      if (Math.abs(next - rho) < 1e-9) break;
      rho = next;
    }
    const q = tQuantile(n - 2);
    return { slope: b, lo: b - q * sb, hi: b + q * sb, at: (year) => a + b * (year - mid), sounds: b + q * sb < 0, slows: b - q * sb > 0 };
  }
  function random(seed) {                              // mulberry32
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function noise(n, rho, sd, seed) {
    const r = random(seed), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), out = [];
    for (let i = 0; i < n; i++) out.push(i ? rho * out[i - 1] + sd * g() : g() * sd / Math.sqrt(1 - rho * rho));
    return out;
  }
  root.SPEED115 = { tQuantile, speedUp, noise };
})(typeof window === "undefined" ? globalThis : window);
