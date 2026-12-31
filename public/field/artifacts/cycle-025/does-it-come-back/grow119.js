// Study 119: a forest is grown and read in the visitor's browser. The same arithmetic as forest119.py; it runs in a worker, so that the page stays usable.
(function () {
  "use strict";
  function body() {
    const MONTHS = 312, WINDOW = 60, WINDOWS = MONTHS - WINDOW + 1;
    let n = 0, X, years = [], ends = [], dried = null, memories = {};
    const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
    const small = (s, unit) => { const v = new Int8Array(bytes(s).buffer), u = new Float32Array(bytes(unit).buffer), out = new Float32Array(v.length); for (let i = 0; i < v.length; i++) out[i] = v[i] * u[(i / MONTHS) | 0]; return out; };
    function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

    // the slope of a month on the month before, in every window of 60 months
    function memory(Z) {
      const M = new Float32Array(n * WINDOWS), m = WINDOW - 1;
      for (let k = 0; k < n; k++) {
        const o = k * MONTHS; let sa = 0, sb = 0, saa = 0, sab = 0;
        for (let t = 0; t < m; t++) { const a = Z[o + t], c = Z[o + t + 1]; sa += a; sb += c; saa += a * a; sab += a * c; }
        for (let s = 0; s < WINDOWS; s++) {
          M[k * WINDOWS + s] = (sab - sa * sb / m) / (saa - sa * sa / m);
          if (s < WINDOWS - 1) { const a = Z[o + s], c = Z[o + s + 1], d = Z[o + s + m], e = Z[o + s + m + 1]; sa += d - a; sb += e - c; saa += d * d - a * a; sab += d * e - a * c; }
        }
      }
      return M;
    }
    // Kendall's tau of each place's memory with time, read from every first year on offer; the share of places above zero
    function rises(M) {
      const T = new Int8Array(n * years.length), count = new Array(years.length).fill(0), from = ends[0], at = new Map(ends.map((e, i) => [e, i]));
      for (let k = 0; k < n; k++) {
        const o = k * WINDOWS; let total = 0;
        for (let i = WINDOWS - 2; i >= from; i--) {
          const v = M[o + i]; let s = 0;
          for (let j = i + 1; j < WINDOWS; j++) { const w = M[o + j]; s += (w > v) - (w < v); }
          total += s;
          const y = at.get(i);
          if (y !== undefined) { const m = WINDOWS - i, tau = total / (m * (m - 1) / 2); T[k * years.length + y] = total > 0 ? Math.max(1, Math.round(tau * 100)) : total < 0 ? Math.min(-1, Math.round(tau * 100)) : 0; if (total > 0) count[y]++; }
        }
      }
      return { tau: T, count: count.map((c) => 100 * c / n) };
    }
    // least squares with a constant: what a place keeps from month to month, and the pushes that are left
    function fit(Z) {
      const phi = new Float64Array(n), push = new Float32Array(n * (MONTHS - 1));
      for (let k = 0; k < n; k++) {
        const o = k * MONTHS, m = MONTHS - 1; let sa = 0, sb = 0, saa = 0, sab = 0;
        for (let t = 0; t < m; t++) { const a = Z[o + t], c = Z[o + t + 1]; sa += a; sb += c; saa += a * a; sab += a * c; }
        const p = phi[k] = (sab - sa * sb / m) / (saa - sa * sa / m), c0 = (sb - p * sa) / m;
        for (let t = 0; t < m; t++) push[k * m + t] = Z[o + t + 1] - c0 - p * Z[o + t];
      }
      return { phi, push };
    }

    // the waves of a record of m months with new phases, the same new phases in every place (written as one circular filter)
    function turned(P, m, rnd) {
      const h = new Float64Array(m), back = new Float32Array(2 * m), half = Math.ceil(m / 2) - 1, phase = Array.from({ length: half + 1 }, () => 2 * Math.PI * rnd()), sign = m % 2 ? 0 : rnd() < 0.5 ? -1 : 1;
      for (let t = 0; t < m; t++) { let v = sign * (t % 2 ? -1 : 1); for (let k = 1; k <= half; k++) v += 2 * Math.cos(2 * Math.PI * k * t / m + phase[k]); h[t] = v / m; }
      for (let i = 0; i < 2 * m; i++) back[i] = h[(2 * m - i) % m];
      const Z = new Float32Array(n * m);
      for (let k = 0; k < n; k++) { const o = k * m; for (let t = 0; t < m; t++) { let v = 0; const q = m - t; for (let s = 0; s < m; s++) v += P[o + s] * back[q + s]; Z[o + t] = v; } }
      return Z;
    }
    const nothing = (rnd) => turned(X, MONTHS, rnd);
    let own = null, rest = null;
    // only follows the drying: each place's fitted answer to the drying as it happened, plus the waves of its other pushes with new phases
    function drying(rnd) {
      const Y = dried.y, phi = dried.phi, m = MONTHS - 1;
      if (!rest) { rest = new Float32Array(n * m); for (let k = 0; k < n; k++) for (let t = 0; t < m; t++) rest[k * m + t] = (X[k * MONTHS + t + 1] - Y[k * MONTHS + t + 1]) - phi[k] * (X[k * MONTHS + t] - Y[k * MONTHS + t]); }
      const push = turned(rest, m, rnd), Z = new Float32Array(n * MONTHS);
      for (let k = 0; k < n; k++) { let v = X[k * MONTHS]; const o = k * MONTHS; Z[o] = v; for (let t = 0; t < m; t++) { v = phi[k] * v + push[k * m + t]; Z[o + t + 1] = v + Y[o + t + 1]; } }
      return Z;
    }
    // really recovers less and less: the memory of every place grows from January 2003 on
    function losing(rnd, more) {
      if (!own) own = fit(X);
      const m = MONTHS - 1, push = turned(own.push, m, rnd), start = Math.floor(rnd() * MONTHS), t0 = 144, Z = new Float32Array(n * MONTHS);
      const ramp = Array.from({ length: m }, (_, t) => Math.max(0, (t + 1 - t0) / (m - t0)) * more);
      for (let k = 0; k < n; k++) { let v = X[k * MONTHS + start]; const o = k * MONTHS; Z[o] = v; for (let t = 0; t < m; t++) { v = Math.min(0.98, own.phi[k] + ramp[t]) * v + push[k * m + t]; Z[o + t + 1] = v; } }
      return Z;
    }
    function tell(name, Z, extra) {
      const M = memory(Z), r = rises(M), curve = new Float32Array(WINDOWS);
      for (let k = 0; k < n; k++) for (let s = 0; s < WINDOWS; s++) curve[s] += M[k * WINDOWS + s] / n;
      memories[name] = M;
      postMessage({ name, tau: r.tau, count: r.count, curve, ...extra });
    }
    onmessage = (e) => {
      const q = e.data;
      if (q.do === "start") { n = q.cells; years = q.years; ends = years.map((y) => (y - 1991) * 12 + 1 - WINDOW); X = small(q.x, q.unit); tell("measured", X, {}); }
      if (q.do === "dried") dried = { y: small(q.y, q.unit), phi: new Float32Array(bytes(q.phi).buffer) };
      if (q.do === "grow") { const rnd = random(q.seed); tell("made", q.kind === "drying" ? drying(rnd) : q.kind === "losing" ? losing(rnd, q.more) : nothing(rnd), { kind: q.kind, seed: q.seed }); }
      if (q.do === "place") postMessage({ name: "place", cell: q.cell, measured: memories.measured.slice(q.cell * WINDOWS, (q.cell + 1) * WINDOWS), made: memories.made ? memories.made.slice(q.cell * WINDOWS, (q.cell + 1) * WINDOWS) : null });
    };
  }
  window.GROW119 = () => new Worker(URL.createObjectURL(new Blob(["(" + body.toString() + ")()"], { type: "text/javascript" })));
})();
