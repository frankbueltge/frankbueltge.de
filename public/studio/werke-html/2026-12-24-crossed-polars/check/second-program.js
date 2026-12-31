/* CROSSED POLARS, the calculation written a second time. Apache-2.0.

       node check/second-program.js                 (about a minute; writes second-program.json beside itself)

   Written on 31 December 2026 by a reader who had second-program.md and a file of numbers, and had not seen rock.js or again.js. The numbers are read here from
   where the page has them: the 48 rocks, their start and the 22 years from years.js, the cells from rock.js. Nothing else is taken from there. check.mjs compares
   what comes out with given.json, rock by rock and year by year. Plain loops over one rock at a time, so that it can be read beside the description. */
'use strict';
const fs = require('fs'), path = require('path'), LATENT = 3.34e8;
globalThis.window = globalThis;
for (const f of ['rock.js', 'years.js']) (0, eval)(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const G = globalThis.YEARS_AGAIN, CELLS = { z: Array.from(globalThis.Rock.Z), dz: Array.from(globalThis.Rock.DZ) }, numbers = s => { const b = Buffer.from(s, 'base64'), v = []; for (let i = 0; i < b.length; i += 2) v.push(b.readInt16LE(i) / 1000); return v; };
const CREST = numbers(G.side), ROCKS = G.sets.map((p, i) => ({ ...p, crest: CREST.slice(i * CELLS.z.length, (i + 1) * CELLS.z.length) })), YEARS = Object.fromEntries(G.years.map(y => [y.y, numbers(y.t)])), [DEPTH, TEMP] = G.start;

function between(x, xs, ys) {            // straight line between points, constant outside
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[xs.length - 1];
  let i = 1;
  while (xs[i] < x) i++;
  return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
}
function grid(fine) {                    // cells of this many metres down to 24 m, growing below
  const n = Math.round(23.6 / fine), dz = [], rest = 101.3308 - 24, tail = [], z = [];
  for (let i = 0; i < n; i++) dz.push(23.6 / n);
  let d = fine, sum = 0, e = 0.4;
  while (sum < rest) { d = Math.min(1.12 * d, 3); tail.push(d); sum += d; }
  for (const t of tail) dz.push(t * rest / sum);
  for (const t of dz) { z.push(e + t / 2); e += t; }
  return { z, dz };
}
const heatOf = (T, r, w) => T >= 0 ? r.c * T : r.c * T - LATENT * w * (-T / (r.t0 - T));
function tempOf(H, r, w) {
  if (H >= 0) return H / r.c;
  // x = -T > 0 solves  c x^2 + p x + H t0 = 0,  p = c t0 + L w + H
  const p = r.c * r.t0 + LATENT * w + H, root = Math.sqrt(p * p - 4 * r.c * H * r.t0);
  return p > 0 ? 2 * H * r.t0 / (p + root) : -(root - p) / (2 * r.c);
}
const conduct = (T, r) => T >= 0 ? r.kt : r.kf + (r.kt - r.kf) * (r.t0 / (r.t0 - T));
function newColumn(g, r, w, temps) {
  const n = g.z.length, H = new Float64Array(n), T = new Float64Array(n);
  for (let i = 0; i < n; i++) { H[i] = heatOf(temps[i], r, w[i]); T[i] = tempOf(H[i], r, w[i]); }
  return { H, T, cold: 0, flux: new Float64Array(n + 1), half: new Float64Array(n) };
}
function advance(col, g, r, w, top, dt, other) {
  const n = g.z.length, { H, T, flux, half } = col, dz = g.dz;
  for (let i = 0; i < n; i++) half[i] = dz[i] / 2 / conduct(T[i], r);
  flux[0] = (top - T[0]) / half[0];
  for (let i = 1; i < n; i++) flux[i] = (T[i - 1] - T[i]) / (half[i - 1] + half[i]);
  flux[n] = -0.02;
  for (let i = 0; i < n; i++) {
    let gain = (flux[i] - flux[i + 1]) / dz[i];
    if (other) gain += r.a * (other[i] - T[i]);
    H[i] += gain * dt;
    T[i] = tempOf(H[i], r, w[i]);
  }
}
function coldDays(col, A) { if (A < -0.4) col.cold = Math.min(60, col.cold + 1); else if (A > 0.5) col.cold = 0; }
function meltwater(col, g, r, w, A, B) {
  if (!(col.cold > 20 && A > -0.25 && A < 0.35 && B >= A - 0.08)) return;
  let left = r.m * 86400;
  for (let i = 0; i < g.z.length && left > 0; i++) {
    if (g.z[i] >= 14) break;
    const goal = -0.02 * LATENT * w[i];
    if (col.H[i] >= goal) continue;
    const need = (goal - col.H[i]) * g.dz[i], got = Math.min(need, left);
    col.H[i] = got === need ? goal : col.H[i] + got / g.dz[i];
    col.T[i] = tempOf(col.H[i], r, w[i]);
    left -= got;
  }
}
function openDepths(T, z) {              // tenths of a metre at or above zero, from 0.5 to 20 m
  let n = 0, i = 0;
  for (let j = 5; j <= 200; j++) {
    const d = j / 10;
    while (i < z.length - 2 && z[i + 1] < d) i++;
    const t = d <= z[0] ? T[0] : T[i] + (T[i + 1] - T[i]) * (d - z[i]) / (z[i + 1] - z[i]);
    if (t >= 0) n++;
  }
  return n;
}
/* one year given once; answers whether the rock closed. bothWays is not in the description: there the crest loses what the hole gains */
function giving(s, g, r, w, series, steps, bothWays) {
  const fac = x => x < 0 ? x * r.fw : x * r.fs, dt = 86400 / steps, held = new Float64Array(g.z.length), lost = new Float64Array(g.z.length);
  let closed = false;
  for (let day = 0; day < series.length - 1; day++) {
    const A = series[day], B = series[day + 1], a = fac(A), b = fac(B);
    held.set(s.crest.T);
    coldDays(s.hole, A); coldDays(s.crest, a);
    meltwater(s.hole, g, r, w, A, B); meltwater(s.crest, g, r, w, a, b);
    for (let q = 0; q < steps; q++) {
      const f = (q + 0.5) / steps;
      if (bothWays) for (let i = 0; i < lost.length; i++) lost[i] = r.a * dt * (held[i] - s.hole.T[i]);
      advance(s.hole, g, r, w, A * (1 - f) + B * f, dt, held);
      advance(s.crest, g, r, w, a * (1 - f) + b * f, dt, null);
      if (bothWays) for (let i = 0; i < lost.length; i++) { s.crest.H[i] -= lost[i]; s.crest.T[i] = tempOf(s.crest.H[i], r, w[i]); }
    }
    if (openDepths(s.hole.T, g.z) === 0) closed = true;
  }
  return closed;
}
/* the same year again and again: at which giving each rock closes first; 0 stands for: not within six */
function again(g, steps, bothWays) {
  const out = {};
  for (const y in YEARS) out[y] = ROCKS.map(r => {
    const w = g.z.map(z => between(z, [0.4, 3, 7, 12, 20], r.w));
    const s = { hole: newColumn(g, r, w, g.z.map(z => between(z, DEPTH, TEMP))), crest: newColumn(g, r, w, g.z.map(z => between(z, CELLS.z, r.crest))) };
    for (let n = 1; n <= 6; n++) if (giving(s, g, r, w, YEARS[y], steps, bothWays)) return n;
    return 0;
  });
  return out;
}
const T0 = Date.now(), line = o => Object.entries(o).map(([y, v]) => `${y}: ${v.filter(n => n > 0 && n <= 3).length}/${v.filter(n => n > 0).length}`).join('  ');
const said = (name, o) => { console.log(`${name}, ${((Date.now() - T0) / 1000).toFixed(0)} s; closed within three and within six, of ${ROCKS.length}:  ${line(o)}`); return o; };
const res = { what: 'Calculated, not measured. For each of the 22 years, given again and again: at which giving each of the 48 rocks closes first; 0 stands for: not within six. Written by check/second-program.js.',
  on_the_cells_of_the_page: said('the cells of the page', again(CELLS, 4, false)), on_cells_half_as_high: said('cells of 0.2 m, 24 steps a day', again(grid(0.2), 24, false)), if_the_rock_beside_gets_its_heat_back: said('heat both ways', again(CELLS, 4, true)) };
fs.writeFileSync(path.join(__dirname, 'second-program.json'), JSON.stringify(res) + '\n');
