/* CROSSED POLARS, the measured part: from data.js to "ice or water, and whose ice" for every tenth of a metre and every day.
   The rules are those of build.py; check.mjs holds what comes out here against summary.json. Apache-2.0. */
(function (root) {
'use strict';
const TOP = 4, MS = 864e5;                                         // the count begins at 0.4 m, as in build.py
function Mountain(M) {
  const day0 = Date.parse(M.day0 + 'T00:00:00Z'), last = M.last;
  const date = d => new Date(day0 + Math.floor(d) * MS), dayOf = s => Math.round((Date.parse(s + 'T00:00:00Z') - day0) / MS);
  const winterOf = d => { const t = date(d); return t.getUTCFullYear() + (t.getUTCMonth() >= 9 ? 1 : 0); };
  function hole(h) {
    const raw = atob(h.t), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const q = new Int16Array(bytes.buffer), S = h.depths.length, Z = Math.round(h.bottom * 10) + 1, T = new Float32Array(h.days * Z).fill(NaN);
    const ice = new Int16Array(h.days * Z), was_ = new Int8Array(h.days * Z), gap = new Float32Array(h.days).fill(NaN), fresh = new Int32Array(h.days * Z);
    for (let d = 0; d < h.days; d++) {
      const c = [], v = []; for (let s = 0; s < S; s++) { const x = q[d * S + s]; if (x !== -32768) { c.push(h.depths[s]); v.push(x / 1000); } }
      if (c.length < 5 || c[c.length - 1] < h.bottom - 2.6) continue;
      for (let z = 0, j = 0; z < Z; z++) { const y = z / 10; while (j < c.length - 2 && c[j + 1] < y) j++;
        T[d * Z + z] = y <= c[0] ? v[0] : y >= c[c.length - 1] ? v[c.length - 1] : v[j] + (v[j + 1] - v[j]) * (y - c[j]) / (c[j + 1] - c[j]); }
    }
    for (let z = 0; z < Z; z++) {                                  // 0: never thawed since the first reading; -1: thawed; n: froze in winter 1998 + n; kin: what a thawed depth was before
      let was = 0, since = -9999, kin = 0;
      for (let d = 0; d < h.days; d++) { const t = T[d * Z + z];
        if (t === t) { if (t >= 0) { if (was >= 0) kin = was; was = -1; } else if (was === -1) { was = winterOf(h.first + d) - 1998; since = d; } }
        ice[d * Z + z] = was; was_[d * Z + z] = kin; fresh[d * Z + z] = since; }
    }
    for (let d = 0; d < h.days; d++) if (T[d * Z + 20] === T[d * Z + 20]) { let n = 0; for (let z = TOP; z < Z; z++) if (T[d * Z + z] >= 0) n++; gap[d] = n / 10; }
    const o = { name: h.name, first: h.first, days: h.days, bottom: h.bottom, Z, T, ice, kin: was_, gap, fresh, depths: h.depths };
    /* on day d: is it read; how much is thawed below 0.4 m; how deep the frost of this winter has come; where the ice below begins */
    o.at = d => { const i = Math.floor(d) - h.first; if (i < 0) return { state: 'no hole yet' }; if (i >= h.days || gap[i] !== gap[i]) return { state: 'not read' };
      const g = gap[i]; if (g === 0) return { state: 'closed', gap: 0 };
      let a = TOP; while (a < Z && T[i * Z + a] < 0) a++; let b = Z - 1; while (b >= 0 && T[i * Z + b] < 0) b--;
      return { state: 'open', gap: g, frost: a > TOP ? a / 10 : 0, ice: b >= Z - 1 ? null : (b + 1) / 10 }; };
    /* the first closed day of a winter, or null */
    o.closes = y => { const a = Math.max(h.first, dayOf((y - 1) + '-10-01')), b = Math.min(h.first + h.days - 1, dayOf(y + '-09-30')); let read = 0;
      for (let d = a; d <= b; d++) { const g = gap[d - h.first]; if (g === g) { read++; if (g === 0) return d; } } return read ? null : undefined; };
    return o;
  }
  const left = hole(M.left), right = hole(M.right);
  /* fill the picture's state texture for a moment between two days */
  function fill(out, d) {
    [left, right].forEach((h, k) => {
      const x = d - h.first, i = Math.max(0, Math.min(h.days - 1, Math.floor(x))), j = Math.min(h.days - 1, i + 1), f = Math.max(0, Math.min(1, x - i));
      for (let z = 0; z < 256; z++) { const y = Math.min(z, h.Z - 1), p = (k * 256 + z) * 4, a = h.T[i * h.Z + y], b = h.T[j * h.Z + y], ok = a === a;
        const t = ok ? (b === b ? a + (b - a) * f : a) : NaN, w = h.ice[i * h.Z + y];
        out[p] = ok ? t : 0; out[p + 1] = w < 0 ? -1 - h.kin[i * h.Z + y] : w; out[p + 2] = ok && x >= 0 ? 1 : 0; out[p + 3] = w > 0 ? Math.exp(-(x - h.fresh[i * h.Z + y]) / 9) : 0; }
    });
  }
  return { left, right, last, date, dayOf, winterOf, fill };
}
root.Mountain = Mountain;
})(typeof window === 'undefined' ? globalThis : window);
