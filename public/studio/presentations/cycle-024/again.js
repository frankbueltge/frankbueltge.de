/* CROSSED POLARS, the mountain given its own years again: 48 calculations side by side, one day at a time. Apache-2.0.
   They begin where the readings end, on 30 September 2025, and get a year from 1 October to 30 September as the thermometer 0.4 m down
   read it, winter and summer. calc/given.js makes the tables of given.json with this same file; check.mjs holds the page against them. */
(function (root) {
'use strict';
const ROWS = 251, TOP = 5, FOOT = 200;                               // depths in tenths of a metre; a gap is counted from 0.5 to 20 m
const words = s => { const r = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'), b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return Float64Array.from(new Int16Array(b.buffer), v => v / 1000); };
function Again(R, G) {
  const P = G.sets.length, N = R.N, side = words(G.side), I0 = new Int16Array(ROWS), F = new Float64Array(ROWS), YEARS = G.years.map(y => ({ y: y.y, t: words(y.t) }));
  for (let r = 0; r < ROWS; r++) { const z = r / 10; if (z <= R.Z[0]) continue; let i = 1; while (i < N - 1 && R.Z[i] < z) i++; I0[r] = i - 1; F[r] = (z - R.Z[i - 1]) / (R.Z[i] - R.Z[i - 1]); }
  const A = { P, ROWS, YEARS, T: new Float32Array(P * ROWS), was: new Float32Array(P * ROWS), ice: new Int16Array(P * ROWS), since: new Int32Array(P * ROWS), gap: new Float64Array(P), closed: new Uint8Array(P), hit: new Uint8Array(P), min: new Float64Array(P), deep: new Float64Array(P), mid: new Float64Array(P), n: 0, day: 0, year: null, k: 0, given: [] };
  let Q = [];
  const row = (c, first) => {
    const T = Q[c].m.T; let g = 0, sum = 0, front = 0, held = true;
    for (let r = 0; r < ROWS; r++) { const j = c * ROWS + r, i = I0[r], t = T[i] + (T[i + 1] - T[i]) * F[r]; A.was[j] = first ? t : A.T[j]; A.T[j] = t;
      if (t >= 0) A.ice[j] = -1; else if (first) A.ice[j] = 0; else if (A.ice[j] < 0) { A.ice[j] = A.n; A.since[j] = A.day; }
      if (r >= TOP && r <= FOOT) { if (t >= 0) { g++; sum += r; held = false; } else if (held) front = r; } }
    if (g) A.mid[c] = sum / g / 10; A.gap[c] = g / 10; return front / 10;
  };
  A.start = () => { Q = G.sets.map((p, c) => { const s = R.column(p); for (let i = 0; i < N; i++) { const t = side[c * N + i]; s.T[i] = t; s.H[i] = t >= 0 ? p.c * t : p.c * t + s.LW[i] * t / (p.t0 - t); } return { m: R.column(p, G.start[0], G.start[1]), s }; });
    A.n = 0; A.day = 0; A.year = null; A.given = []; A.closed.fill(0); A.hit.fill(0); for (let c = 0; c < P; c++) row(c, true); return A; };
  A.give = y => { A.year = YEARS.find(v => v.y === y); A.k = 0; A.n++; A.given.push(y); A.hit.fill(0); A.min.fill(99); A.deep.fill(0); return A; };
  /* one day on; answers which calculations closed on it */
  A.step = () => {
    const t = A.year.t, a = t[A.k], b = t[A.k + 1], met = []; A.k++; A.day++;
    for (let c = 0; c < P; c++) { const z = A.mid[c]; R.both(Q[c], G.sets[c], a, b); const f = row(c, false); if (f > A.deep[c]) A.deep[c] = f; if (A.gap[c] < A.min[c]) A.min[c] = A.gap[c];
      if (A.gap[c] === 0) { if (!A.closed[c]) { A.closed[c] = 1; A.hit[c] = 1; met.push({ c, z }); } } else A.closed[c] = 0; }
    if (A.k >= t.length - 1) A.year = null;
    return met;
  };
  A.run = y => { A.give(y); while (A.year) A.step(); return A; };
  A.count = () => { let n = 0; for (let c = 0; c < P; c++) n += A.hit[c]; return n; };
  A.shut = () => { let n = 0; for (let c = 0; c < P; c++) n += A.closed[c]; return n; };
  A.edges = () => { const f = [], i = []; for (let c = 0; c < P; c++) { let a = TOP, b = FOOT; while (a <= FOOT && A.T[c * ROWS + a] < 0) a++; while (b >= TOP && A.T[c * ROWS + b] < 0) b--; f.push(a > FOOT ? 0 : a > TOP ? a / 10 : 0); i.push(b < TOP ? 0 : (b + 1) / 10); } return [mid(f), mid(i)]; };
  return A.start();
}
const mid = a => { const s = Array.from(a).sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
root.Again = Again; root.Again.mid = mid;
})(typeof window === 'undefined' ? globalThis : window);
