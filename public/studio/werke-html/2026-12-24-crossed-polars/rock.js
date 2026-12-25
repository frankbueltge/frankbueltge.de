/* CROSSED POLARS, the calculated part: how heat and frost go down into the rock. Apache-2.0.

   One place is two columns of rock: the hole, and the colder crest beside it. In each, heat flows by conduction from cell to cell
   (cells of 0.4 m down to 24 m, wider below that, to 100 m; four steps a day). The pores hold a little water; it freezes over a range
   just below zero and gives up its heat as it does, which is what holds the frost up at a gap. When the snow goes, meltwater runs in
   and freezes. The two columns pass heat to each other. The top is the temperature read at 0.4 m; the crest gets the same, scaled.
   No air, no water running sideways, no snow of its own: the readings at 0.4 m carry what weather and snow did.
   The numbers a rock is made of (water, conductivity, exchange) come from calc/fit.c, 48 sets that fit the first hole about equally well. */
(function (root) {
'use strict';
const TOP = .4, LAT = 3.34e8, STEPS = 4, Z = [], DZ = [];
{ let z = TOP, g = 0; while (z < 100) { const d = z < 23.9 ? .4 : Math.min(8, .4 * Math.pow(1.3, ++g)); Z.push(z + d / 2); DZ.push(d); z += d; } }
const N = Z.length, KNOT = [.4, 3, 7, 12, 20];                      // the depths at which a set names its water
const lerp = (xs, ys, x) => { const m = xs.length; if (x <= xs[0]) return ys[0]; for (let i = 1; i < m; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[m - 1]; };
function column(p, xs, ys) { const s = { LW: new Float64Array(N), H: new Float64Array(N), T: new Float64Array(N), cold: 0 }; for (let i = 0; i < N; i++) s.LW[i] = LAT * lerp(KNOT, p.w, Z[i]); if (xs) set(s, p, xs, ys); return s; }
/* H: heat in the rock, J/m³, zero at 0 °C with all water liquid; below that the frozen share is −T / (t0 − T) */
function set(s, p, xs, ys) { for (let i = 0; i < N; i++) { const t = lerp(xs, ys, Z[i]); s.T[i] = t; s.H[i] = t >= 0 ? p.c * t : p.c * t + s.LW[i] * t / (p.t0 - t); } s.cold = 0; return s; }
const W = new Float64Array(N), F = new Float64Array(N + 1);
function day(s, p, a, b, side) {                                    // from one day's reading at the top (a) to the next (b)
  const { LW, H, T } = s, c = p.c, t0 = p.t0, dt = 86400 / STEPS;
  s.cold = a < -.4 ? Math.min(60, s.cold + 1) : a > .5 ? 0 : s.cold;
  let melt = s.cold > 20 && a > -.25 && a < .35 && b >= a - .08 ? p.m * 86400 : 0;   // the top stands at zero after weeks of frost: the snow melts
  for (let i = 0; i < N && melt > 0 && Z[i] < 14; i++) if (H[i] < -.02 * LW[i]) { const g = Math.min((-.02 * LW[i] - H[i]) * DZ[i], melt); H[i] += g / DZ[i]; melt -= g; }
  for (let m = 0; m < STEPS; m++) {
    const top = a + (b - a) * (m + .5) / STEPS;
    for (let i = 0; i < N; i++) { const t = Math.min(0, T[i]); W[i] = DZ[i] / 2 / (p.kf + (p.kt - p.kf) * t0 / (t0 - t)); }
    F[0] = (top - T[0]) / W[0]; for (let i = 1; i < N; i++) F[i] = (T[i - 1] - T[i]) / (W[i - 1] + W[i]); F[N] = -.02;
    for (let i = 0; i < N; i++) { const h = H[i] += dt * ((F[i] - F[i + 1]) / DZ[i] + (side ? p.a * (side[i] - T[i]) : 0)); if (h >= 0) T[i] = h / c; else { const B = c * t0 + LW[i] + h; T[i] = (B - Math.sqrt(B * B - 4 * c * h * t0)) / (2 * c); } }
  }
}
/* the hole and the crest beside it, one day on */
const old = new Float64Array(N);
function both(q, p, a, b) { old.set(q.s.T); day(q.s, p, a < 0 ? a * p.fw : a * p.fs, b < 0 ? b * p.fw : b * p.fs, null); day(q.m, p, a, b, old); }
root.Rock = { Z, DZ, N, KNOT, column, set, day, both, lerp };
})(typeof window === 'undefined' ? globalThis : window);
