// WITHIN RANGE: the Studio, cycle 021, step 1 of the programme on tipping points. Own code, Apache-2.0; no library.
// A sky of twelve tipping elements' threshold ranges, one deck of cloud each, drawn by ray marching on WebGL2.
// Height is warming: one kilometre for each degree above 1850-1900. The planet's daily record lifts the visitor.
(() => {
  'use strict';
  const D = window.WR;
  const $ = (s) => document.querySelector(s);
  const HMAX = 13.5;          // km = degrees C; the top of the sky (the highest number behind a threshold is 13)
  const N = 1350;             // profile texels, 0.01 degree each
  const SHEET = 0.02;         // the half-width of a range gathered into its line, in degrees
  const K = 0.9;              // extinction per unit of a deck's density per km (each deck holds one unit)
  const KD = K;               // state 2: the decks' density as in state 1, each now in its own twelfth of the sky
  const BR = 8.5;             // the lenses and the ties stand within this many km of the visitor
  const LX = 96, LY = 432;    // the lens volume: LX x LY x LX texels over [-BR, BR] x [0, HMAX] x [-BR, BR]
  const RUN_FROM = '1941-01-01';
  const RUN_SECONDS = 56;

  // ---------------- the record ----------------
  const bin = atob(D.era5.thousandths_b64);
  const raw = new Int16Array(bin.length / 2);
  for (let i = 0; i < raw.length; i++) raw[i] = (bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)) << 16 >> 16;
  const day = Float64Array.from(raw, (v) => v / 1000);
  const m12 = new Float64Array(day.length).fill(NaN);
  { let s = 0; for (let i = 0; i < day.length; i++) { s += day[i]; if (i >= 365) s -= day[i - 365]; if (i >= 364) m12[i] = s / 365; } }
  const t0 = Date.UTC(1940, 0, 1);
  const idxOf = (iso) => Math.round((Date.parse(iso + 'T00:00:00Z') - t0) / 864e5);
  const isoOf = (i) => new Date(t0 + i * 864e5).toISOString().slice(0, 10);
  const LAST = day.length - 1;
  const RUN0 = idxOf(RUN_FROM);
  const M12_END = idxOf('2026-11-30');

  // ---------------- the twelve ----------------
  const TINT = { REEF: [1.0, 0.72, 0.62], PFAT: [0.9, 0.78, 0.62], GrIS: [0.8, 0.9, 1.0], WAIS: [0.76, 0.86, 1.0], SPG: [0.62, 0.8, 0.95],
    GLCR: [0.84, 0.95, 1.0], WAM: [1.0, 0.82, 0.52], EASB: [0.74, 0.84, 1.0], AMAZ: [0.66, 0.9, 0.62], BORF: [0.76, 0.88, 0.66],
    AMOC: [0.6, 0.76, 0.98], EAIS: [0.9, 0.94, 1.0] };
  const EL = D.elements.map((e, k) => ({ ...e, k, tint: TINT[e.id] || [1, 1, 1], az: ((k + 0.5) / 12) * Math.PI * 2 }));
  const ELI = Object.fromEntries(EL.map((e) => [e.id, e]));
  const triPdf = (e, h) => {
    const { min: a, central: c, max: b } = e;
    if (h <= a || h >= b) return 0;
    return h <= c ? (2 * (h - a)) / ((b - a) * (c - a)) : (2 * (b - h)) / ((b - a) * (b - c));
  };
  const triCdf = (e, h) => {
    const { min: a, central: c, max: b } = e;
    if (h <= a) return 0; if (h >= b) return 1;
    return h <= c ? (h - a) ** 2 / ((b - a) * (c - a)) : 1 - (b - h) ** 2 / ((b - a) * (b - c));
  };
  const sheetPdf = (e, h) => Math.exp(-0.5 * ((h - e.central) / SHEET) ** 2) / (SHEET * Math.sqrt(2 * Math.PI));
  // where the visitor stands against each range: below it, inside it, past its top (and, for the line, past the point)
  const standing = (e, h) => (h <= e.min ? 'below' : h >= e.max ? 'past' : 'inside');

  // profiles: rgb = sum of density x tint, a = sum of density; two rows (the range, the range gathered into its line)
  const prof = [new Float32Array(N * 4), new Float32Array(N * 4)];
  // state 2: each element's deck also on its own, for its own twelfth of the sky (the twelve decks overlap only
  // around the visitor; further out each stands in its own direction, with the numbers behind it)
  const profE = EL.map(() => [new Float32Array(N), new Float32Array(N)]);
  for (let i = 0; i < N; i++) {
    const h = ((i + 0.5) / N) * HMAX;
    for (const e of EL) {
      const d0 = triPdf(e, h), d1 = sheetPdf(e, h);
      for (let c = 0; c < 3; c++) { prof[0][i * 4 + c] += d0 * e.tint[c]; prof[1][i * 4 + c] += d1 * e.tint[c]; }
      prof[0][i * 4 + 3] += d0; prof[1][i * 4 + 3] += d1;
      profE[e.k][0][i] = d0; profE[e.k][1][i] = d1;
    }
  }
  // ---------------- the numbers behind each range (state 2; on the Field's check since state 3) ----------------
  // Every number a line of the 2022 supplement gives for a threshold is one lens of cloud at that height, in its
  // element's twelfth of the sky; its width grows with the publications the line cites. Since the check (state 3) a lens
  // is made of what its line dates, against the supplement's own definition of the element's change (the Field's code
  // `sense`): the change itself is cloud of the deck's own colour; a part of it, the same, thinner; a sign of it or
  // another change, a pale cloud without the deck's colour; a line that names no change, paler still; a line that says
  // the change does not happen there, a dark cloud. A line of an observed record stands as a column from the plain up to
  // its number, or, where it gives none, up to the bound it supports: of light where it observes a sign, of dark where it
  // observes that the change is not happening. No line observes the change itself.
  const S3 = D.state3;
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const LT = 0.075;                                        // a lens's half thickness at its middle, km (= degrees)
  const lensR = (x) => 0.42 + 0.16 * Math.sqrt(x.refs);   // its radius, km
  const MAT = { defined: 'own', part: 'own', other: 'pale', none: 'pale', no: 'dark' };
  const WEIGHT = { defined: 1, part: 0.55, other: 0.6, none: 0.32, no: 0.9 };
  const lenses = S3.lenses.map((x, j) => {
    const e = ELI[x.el];
    const az = e.az + (hash(j * 3.1 + 1) - 0.5) * (Math.PI * 2 / 12) * 0.62;
    const r = 1.9 + hash(j * 7.7 + 5) * 4.2;
    return { x, e, j, px: Math.sin(az) * r, pz: Math.cos(az) * r, py: x.value, R: lensR(x), obs: /obs/.test(x.kind), later: !!x.later,
      mat: MAT[x.sense] || 'pale', w: WEIGHT[x.sense] ?? 0.32 };
  });
  const ties = S3.cols.map((t, j) => {
    const L = t.valued ? lenses.find((l) => l.x.line === (t.line === 'REEF-R23' ? 'REEF-R23-central' : t.line) && Math.abs(l.x.value - t.top) < 1e-9) : null;
    if (L) return { t, px: L.px, pz: L.pz, top: t.top - LT * 0.6, lens: L, no: t.observes === 'no' };
    const e = ELI[t.el], az = e.az + (hash(j * 5.3 + 9) - 0.5) * (Math.PI * 2 / 12) * 0.55, r = 2.2 + hash(j * 2.9 + 3) * 3.2;
    return { t, px: Math.sin(az) * r, pz: Math.cos(az) * r, top: t.top, lens: null, no: t.observes === 'no' };
  });
  // the lens volume: R = lenses of the deck's colour, G = the light of a column that observes a sign,
  // B = pale lenses, A = dark lenses and the columns that observe a "no"
  const vol = new Uint8Array(LX * LY * LX * 4);
  {
    const acc = new Float32Array(LX * LY * LX * 4);
    const tx = (x) => ((x + BR) / (2 * BR)) * LX - 0.5, ty = (y) => (y / HMAX) * LY - 0.5;
    const wx = (i) => ((i + 0.5) / LX) * 2 * BR - BR, wy = (i) => ((i + 0.5) / LY) * HMAX;
    const span = (lo, hi, f, n) => [Math.max(0, Math.floor(f(lo))), Math.min(n - 1, Math.ceil(f(hi)))];
    const CH = { own: 0, pale: 2, dark: 3 };
    for (const L of lenses) {
      const ch = CH[L.mat];
      const [x0, x1] = span(L.px - L.R, L.px + L.R, tx, LX), [z0, z1] = span(L.pz - L.R, L.pz + L.R, tx, LX), [y0, y1] = span(L.py - LT, L.py + LT, ty, LY);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const rho = Math.hypot(wx(x) - L.px, wx(z) - L.pz) / L.R; if (rho >= 1) continue;
        const te = LT * (1 - 0.55 * rho * rho);
        for (let y = y0; y <= y1; y++) {
          const dy = (wy(y) - L.py) / te, q = rho * rho + dy * dy; if (q >= 1) continue;
          acc[((y * LX + z) * LX + x) * 4 + ch] += L.w * Math.pow(1 - q, 1.5);
        }
      }
    }
    // a column: a glow around a line of light where it observes a sign; a dark column where it observes a "no"
    // (the line itself is drawn sharp over the sky, below)
    for (const T of ties) {
      const rt = 0.3, ch = T.no ? 3 : 1;
      const [x0, x1] = span(T.px - rt, T.px + rt, tx, LX), [z0, z1] = span(T.pz - rt, T.pz + rt, tx, LX), [y0, y1] = span(0, T.top, ty, LY);
      for (let y = y0; y <= y1; y++) {
        const h = wy(y), w = 0.2 + 0.06 * (1 - h / Math.max(T.top, 0.2)), fade = Math.min(1, Math.max(0, (T.top - h) / 0.08));
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(wx(x) - T.px, wx(z) - T.pz) / w; if (d >= 1) continue;
          acc[((y * LX + z) * LX + x) * 4 + ch] += (1 - d * d) * fade * (T.no ? 0.8 : 1);
        }
      }
    }
    for (let i = 0, n = LX * LY * LX * 4; i < n; i++) vol[i] = Math.min(255, Math.round(acc[i] * 255));
  }
  // heights where a lens or a tie stands: the march must not leap over them
  const occ = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const h = ((i + 0.5) / N) * HMAX;
    occ[i] = lenses.some((L) => Math.abs(h - L.py) < LT + 0.03) || ties.some((T) => h <= T.top + 0.03) ? 1 : 0;
  }
  // skip rows: distance (in degrees) up and down to the nearest height where a profile holds fog, a lens or a column
  // (the second row counts the lenses and columns alone: with the line held, the decks give way to analytic sheets)
  const EPS = 0.004;
  const skipRow = (p) => {
    const out = new Float32Array(N * 4); let last = -1e9;
    for (let i = 0; i < N; i++) { if (p[i * 4 + 3] > EPS || occ[i]) last = i; out[i * 4 + 1] = last < -1e8 ? 99 : Math.max(0, (i - last - 1) / N * HMAX); }
    last = 1e9;
    for (let i = N - 1; i >= 0; i--) { if (p[i * 4 + 3] > EPS || occ[i]) last = i; out[i * 4] = last > 1e8 ? 99 : Math.max(0, (last - i - 1) / N * HMAX); }
    return out;
  };
  const skips = [skipRow(prof[0]), skipRow(new Float32Array(N * 4))];
  const cum = [new Float64Array(N + 1), new Float64Array(N + 1)];
  for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) cum[r][i + 1] = cum[r][i] + prof[r][i * 4 + 3] * (HMAX / N);
  const cumAt = (h, r) => { const x = Math.max(0, Math.min(N, (h / HMAX) * N)), i = Math.floor(x), f = x - i; return i >= N ? cum[r][N] : cum[r][i] + (cum[r][i + 1] - cum[r][i]) * f; };
  const cumE = profE.map((pe) => pe.map((row) => { const c = new Float64Array(N + 1); for (let i = 0; i < N; i++) c[i + 1] = c[i] + row[i] * (HMAX / N); return c; }));
  const cumEAt = (k, h, r) => { const c = cumE[k][r], x = Math.max(0, Math.min(N, (h / HMAX) * N)), i = Math.floor(x), f = x - i; return i >= N ? c[N] : c[i] + (c[i + 1] - c[i]) * f; };
  const densEAt = (k, h, line) => { if (h < 0 || h >= HMAX) return 0; const i = Math.min(N - 1, Math.floor((h / HMAX) * N)); return profE[k][0][i] * (1 - line) + profE[k][1][i] * line; };
  const densAt = (h, line) => {
    if (h < 0 || h >= HMAX) return 0;
    const i = Math.min(N - 1, Math.floor((h / HMAX) * N));
    return prof[0][i * 4 + 3] * (1 - line) + prof[1][i * 4 + 3] * line;
  };

  // ---------------- the readings ----------------
  const R = Object.fromEntries(D.readings.map((r) => [r.id, r]));
  const SHORT = { W_20y: 'twenty years', W_report: 'the report', W_2025_G: '2025, NASA', W_2025_E: '2025, ERA5', W_12m: 'twelve months', W_day: 'the last day' };
  const LONG = {
    W_20y: 'the twenty-year mean, 2006 to 2025 (NASA GISTEMP v4, against 1880–1900)',
    W_report: 'the reports’ own figure: both documents read the warming as about 1.4 °C',
    W_2025_G: 'the year 2025 (NASA GISTEMP v4, against 1880–1900)',
    W_2025_E: 'the year 2025 (ERA5, against 1850–1900, C3S’s estimate)',
    W_12m: 'the twelve months to 30 November 2026 (ERA5, against 1850–1900, C3S’s estimate)',
    W_day: 'one day, ' + R.W_day.date + ' (ERA5' + (R.W_day.status === 'PRELIMINARY' ? ', preliminary' : '') + ')',
  };

  // ---------------- state ----------------
  const S = {
    mode: 'run',               // run | rest
    series: 'm12',             // during the run: m12 | day
    reading: 'W_12m',          // at rest
    runT: 0, runIdx: RUN0, pause: 0,
    h: Math.max(0.03, m12[RUN0]), hTarget: null, hFrom: null, flyT: 0,
    yaw: 2.3, pitch: 0.16, dragging: false, userLooked: false,
    line: 0, lineWant: 0, lit: new Set(), lastTick: performance.now(), time: 0,
    place: 0.5,                // where a held line forms in every range: 0 its floor, 0.5 its central estimate, 1 its top
  };
  // the sheet a held line makes: the reports complete each range at its central estimate; the visitor may place it
  // anywhere between the floor and the top, the same way in every range (state 3: the hold completes, it uncovers nothing)
  const sheetH = (e) => { const u = S.place; return u <= 0.5 ? e.min + (e.central - e.min) * (u / 0.5) : e.central + (e.max - e.central) * ((u - 0.5) / 0.5); };
  const placeWords = (u) => (Math.abs(u - 0.5) < 0.02 ? 'at the central estimates, where the reports place it' : u < 0.02 ? 'at the floor of every range'
    : u > 0.98 ? 'at the top of every range' : u < 0.5 ? `${Math.round((u / 0.5) * 100)} % of the way from each floor to its central estimate`
    : `${Math.round(((u - 0.5) / 0.5) * 100)} % of the way from each central estimate to its top`);
  const DOCS = D.docs;
  const callsBy = { R25: D.calls.filter((c) => c.doc === 'R25'), B26: D.calls.filter((c) => c.doc === 'B26') };
  const docIdx = { R25: idxOf(DOCS.R25.date), B26: idxOf(DOCS.B26.date) };
  const CALL_H = 1.4; // both documents read the warming as about 1.4 degrees; every call about now hangs where it was made
  // where each call hangs: around the visitor, in the twelfth of the first element it names; a call that names none of
  // the twelve hangs between them, in clear air; the one call about the past (C37: the Subpolar Gyre, in the fourteenth
  // century) lies on the plain, because it names no warming (state 3, the check)
  const sectorOf = (id) => { const i = EL.findIndex((e) => e.id === id); return i < 0 ? 12 : i; };
  const lights = D.calls.map((c, j) => {
    const sec = sectorOf(c.elements[0]);
    const same = D.calls.filter((x, jj) => jj < j && sectorOf(x.elements[0]) === sec).length;
    const az = sec < 12 ? EL[sec].az + (hash(j * 4.7 + 2) - 0.5) * 0.36 : (2 * same + 1) * (Math.PI / 6);
    const r = 1.7 + hash(j * 9.1 + 4) * 2.8;
    return { c, k: sec, x: Math.sin(az) * r, z: Math.cos(az) * r, y: c.past ? 0.012 : CALL_H, past: !!c.past,
      seen: c.grounds.state === 'yes' && !c.past, none: Object.values(c.grounds).every((v) => v === 'no'), on: 0 };
  });

  // state 4, the presentation (18 December 2026): the present the calls are made from. The report states the warming
  // already reached in eight passages (the Field's reading 106); each hangs as a ring of light around the visitor at the
  // height it states, a span as a band; a ring that credits nothing is cold and dim; one that speaks of a single year
  // is broken; one that says "exceeding" carries ticks upward. The calls of 1.4 hang inside them.
  const PRES = (D.present ? D.present.statements : []).slice().sort((a, b) => a.lo - b.lo || a.hi - b.hi);
  const rings = PRES.map((st, i) => ({ st, i, R: 1.05 + i * 0.2, az0: (i + 0.5) * (Math.PI / 4) + 0.2,
    single: /single year/.test(st.period), cold: !st.credited }));

  // ---------------- WebGL2 ----------------
  const cv = $('#gl'), ov = $('#ov'), oc = ov.getContext('2d');
  const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
  const fallback = (msg) => { $('#stage').classList.add('nogl'); $('#nogl').textContent = msg; window.__wr = { path: 'none' }; };
  if (!gl) { fallback('This work draws a sky on WebGL2, which this browser does not offer. The text below holds everything the sky shows.'); return; }

  const VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler3D;
uniform vec2 uRes; uniform vec3 uCam; uniform vec2 uLook; uniform float uFov, uTime, uLine, uK, uHmax, uBR, uKL, uKS;
uniform vec3 uSun; uniform sampler2D uProf; uniform sampler3D uNoise; uniform sampler3D uLens; uniform vec3 uTint[12]; uniform float uSheet[12];
uniform vec2 uRng[12];
out vec4 o;
float rv(float r){ return (r + .5) / 29.; }
vec4 profR(float h){ return texture(uProf, vec2(clamp(h/uHmax, 0., 1.), rv(0.))); }
vec2 skpR(float h){ return texture(uProf, vec2(clamp(h/uHmax, 0., 1.), rv(2.))).rg; }
vec2 skpO(float h){ return texture(uProf, vec2(clamp(h/uHmax, 0., 1.), rv(3.))).rg; }
float occ(float h){ return texture(uProf, vec2(clamp(h/uHmax, 0., 1.), rv(4.))).r; }
float eprof(float k, float h){ return texture(uProf, vec2(clamp(h/uHmax, 0., 1.), rv(5. + k))).r; }
// state 3: each deck stands in its own twelfth of the sky, with clear air between the twelve;
// they meet only at the visitor's own spot
float secW(vec3 p, out float k){
  float a = atan(p.x, p.z); if (a < 0.) a += 6.2831853;
  float f = a / 6.2831853 * 12.; k = min(floor(f), 11.); float d = abs(fract(f) - .5);
  float n = texture(uNoise, vec3(p.xz*.23, p.y*.31 + .17)).r;   // the edge of a bank is torn, not cut
  return 1. - smoothstep(.385, .48, d + (n - .5)*.09);
}
float apex(vec3 p){ return smoothstep(.03, .22, length(p.xz)); }
vec4 deck(vec3 p, float hq){
  vec4 g = profR(hq);
  float sep = apex(p);
  float k; float w = secW(p, k);
  float dk = eprof(k, hq) * w;
  return vec4(mix(g.rgb / max(g.a, 1e-4), uTint[int(k)], sep), mix(g.a, dk, sep));
}
vec4 lens(vec3 p){ vec3 q = vec3((p.x + uBR) / (2.*uBR), p.y / uHmax, (p.z + uBR) / (2.*uBR));
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return vec4(0.);
  return texture(uLens, q.xzy); }
vec3 tintAt(vec3 p){ float k; secW(p, k); return uTint[int(k)]; }
float shape(vec3 p, float d){
  vec3 q = p*vec3(.21, .85, .21) + vec3(uTime*.006, 0., uTime*.002);
  float n = texture(uNoise, q).r*.6 + texture(uNoise, q*2.73 + .31).r*.28 + texture(uNoise, q*7.37 + .67).r*.12;
  float thr = .6 - .17*(1. - exp(-d*.55));
  return pow(clamp((n - thr) / .2, 0., 1.), 1.4) * 2.4;
}
float hg(float c, float g){ float g2 = g*g; return (1. - g2) / (12.566 * pow(1. + g2 - 2.*g*c, 1.5)); }
vec3 sky(vec3 rd){
  float y = max(rd.y, 0.); float sd = max(dot(rd, uSun), 0.);
  vec3 c = mix(vec3(.52, .33, .23), vec3(.012, .024, .07), pow(y, .36));
  c += vec3(1., .55, .28) * pow(sd, 8.) * .42 + vec3(1., .85, .6) * pow(sd, 900.) * 6.;
  return c;
}
vec3 ground(vec3 p, float t){
  float n = texture(uNoise, vec3(p.xz*.35, .5)).r;
  vec3 g = vec3(.011, .010, .009) * (.7 + .6*n);
  return mix(g, vec3(.075, .05, .04), 1. - exp(-t*.018));
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5*uRes) / uRes.y;
  float cy = cos(uLook.x), sy = sin(uLook.x), cp = cos(uLook.y), sp = sin(uLook.y);
  vec3 fw = vec3(sy*cp, sp, cy*cp), rt = normalize(vec3(cy, 0., -sy)), up = cross(fw, rt);
  vec3 rd = normalize(fw + (uv.x*rt + uv.y*up) * uFov), ro = uCam;
  float tG = rd.y < -1e-4 ? -ro.y / rd.y : 1e9;
  float tMax = min(tG, 90.);
  if (rd.y > 1e-4) tMax = min(tMax, (uHmax - ro.y) / rd.y);
  float mu = dot(rd, uSun), ph = mix(hg(mu, .55), hg(mu, -.2), .35);
  vec3 SUN = vec3(1., .76, .52) * 4.8, AMB = vec3(.3, .38, .6) * .36;
  float kd = 1. - uLine;   // held, the decks give way to their sheets
  // where this ray crosses each sheet a held line makes (each in its own twelfth)
  float ts[12];
  for (int k = 0; k < 12; k++){ float tk = abs(rd.y) > 1e-4 ? (uSheet[k] - ro.y) / rd.y : -1.; ts[k] = (uLine > .002 && tk > 0. && tk < tMax) ? tk : -1.; }
  float T = 1., t = .01 + .06 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 C = vec3(0.);
  for (int i = 0; i < 260; i++){
    if (t >= tMax || T < .012) break;
    vec3 p = ro + rd*t;
    vec4 pr = profR(p.y); float pa = pr.a * kd;
    float oc = occ(p.y);
    bool inBox = abs(p.x) < uBR && abs(p.z) < uBR;
    float tn;
    if (pa < .004 && (oc < .5 || !inBox)){
      if (kd < .01 && !inBox){
        // nothing but sheets out here: go to the next one
        float nx = tMax; for (int k = 0; k < 12; k++) if (ts[k] > t && ts[k] < nx) nx = ts[k];
        tn = min(tMax, nx + 1e-4);
      } else {
        vec2 a2 = skpR(p.y), b2 = skpO(p.y); vec2 s2 = kd < .01 ? b2 : min(a2, b2);
        float dy = rd.y > 0. ? s2.x : s2.y;
        float adv = abs(rd.y) > 1e-4 ? (dy + .006) / abs(rd.y) : 1e9;
        tn = t + max(adv, .04);
      }
    } else {
      float dt = clamp(.035 + t*.03, .035, 1.4);
      if (oc > .5 && inBox) dt = min(dt, max(.03, .04 / max(abs(rd.y), .02)));
      vec4 LG = (oc > .5 && inBox) ? lens(p) : vec4(0.);
      vec4 dk = pa < .004 ? vec4(0.) : deck(p, p.y);
      float dd = dk.a * kd;
      float s = dd < .002 ? 0. : shape(p, dk.a), sigD = uK * dd * s;
      float nl = .6 + .8*texture(uNoise, p*vec3(.7, 2.2, .7) + vec3(uTime*.003, 0., 0.)).r;
      float sigL = uKL * LG.r * nl, sigP = uKL * .8 * LG.b * nl, sigN = uKL * 1.3 * LG.a * nl;
      float sigS = LG.g > .002 ? uKS * LG.g * (.25 + 1.1*texture(uNoise, vec3(p.x*2.6, p.y*.11 + uTime*.025, p.z*2.6)).r) : 0.;
      float sig = sigD + sigL + sigP + sigN + sigS;
      if (sig > 1e-4){
        vec3 p1 = p + uSun*.22, p2 = p + uSun*.8;
        vec4 q1 = deck(p1, p1.y), q2 = deck(p2, p2.y);
        vec4 l1 = oc > .5 ? lens(p1) : vec4(0.), l2 = oc > .5 ? lens(p2) : vec4(0.);
        float od = (uK*kd*(q1.a*shape(p1, q1.a)*.22 + q2.a*shape(p2, q2.a)*.6) + uKL*((l1.r + l1.b + l1.a)*.22 + (l2.r + l2.b + l2.a)*.6)*.8) * 1.5;
        // a deck is dark at its underside and light at its top: the sky's light comes from above, the sun's from low
        float kq; secW(p, kq); vec2 rg = uRng[int(kq)];
        float hgt = clamp((p.y - rg.x) / max(rg.y - rg.x, .2), 0., 1.);
        vec3 sunL = SUN*(ph*exp(-od) + .04*exp(-od*.35));
        vec3 Ld = sunL + AMB*(.08 + .92*hgt*hgt), Ll = sunL + AMB*.8;
        vec3 Sc = sigD * dk.rgb * Ld + (sigL * mix(tintAt(p), vec3(1.), .3) + sigP * vec3(.6, .62, .66) + sigN * vec3(.02, .02, .025) + sigS * vec3(.92, .94, 1.)) * Ll;
        float Td = exp(-sig*dt);
        C += T * (Sc - Sc*Td) / sig; T *= Td;
      }
      C += T * vec3(1., .88, .7) * sigS * .7 * min(dt, .3);
      tn = t + dt;
    }
    // a sheet crossed in this step: hard and thin, in its own twelfth, with clear air above and below
    if (uLine > .002){
      for (int k = 0; k < 12; k++){
        float tk = ts[k];
        if (tk >= t && tk < tn){
          vec3 hp = ro + rd*tk; float kk; float w = secW(hp, kk);
          float wk = mix(1., abs(kk - float(k)) < .5 ? w : 0., apex(hp));
          if (wk > .001){
            float n = texture(uNoise, vec3(hp.xz*.16 + uTime*.002, .61)).r*.65 + texture(uNoise, vec3(hp.xz*.6, .23)).r*.35;
            float shp = 1.7*smoothstep(.36, .66, n);   // a sheet is torn into floes: the plain shows through
            float a = (1. - exp(-uK * shp * wk * uLine / max(abs(rd.y), .02))) * mix(.3, 1., exp(-tk*.03));
            float above = step(uSheet[k], ro.y);
            vec3 Ls = mix(SUN*(.02 + ph*.25) + AMB*.3, SUN*(ph*.7 + .03) + AMB*.6, above);
            C += T * a * Ls * (.55 + .9*n) * mix(uTint[k], vec3(1.), .3);
            T *= 1. - a;
          }
        }
      }
    }
    t = tn;
  }
  vec3 bg = (tG < 90. && rd.y < 0.) ? ground(ro + rd*tG, tG) : sky(rd);
  C += T * bg;
  C = 1. - exp(-C * 1.05);
  o = vec4(pow(C, vec3(.4545)), 1.);
}`;
  const prog = (vs, fs) => {
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
  };
  let P;
  try { P = prog(VS, FS); }
  catch (err) { fallback('The sky could not be drawn here (' + String(err.message || err).slice(0, 120) + '). The text below holds everything the sky shows.'); return; }

  // profile texture: N x 5 rows (range, line, skip for range, skip for lenses and columns alone, where a lens or a column stands)
  // rows 5-16: each element's range; rows 17-28: each element's line
  const ROWS = 29, tex = new Float32Array(N * 4 * ROWS);
  tex.set(prof[0], 0); tex.set(prof[1], N * 4); tex.set(skips[0], N * 8); tex.set(skips[1], N * 12);
  for (let i = 0; i < N; i++) tex[N * 16 + i * 4] = occ[i];
  for (const e of EL) for (let i = 0; i < N; i++) { tex[N * 4 * (5 + e.k) + i * 4] = profE[e.k][0][i]; tex[N * 4 * (17 + e.k) + i * 4] = profE[e.k][1][i]; }
  const tProf = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tProf);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, ROWS, 0, gl.RGBA, gl.FLOAT, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // tileable value noise, 64^3, three octaves folded in
  const NS = 64, nz = new Uint8Array(NS * NS * NS);
  {
    let seed = 1234567; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const lat = (g) => { const a = new Float32Array(g * g * g); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
    const octs = [[8, 0.55], [16, 0.3], [32, 0.15]].map(([g, w]) => ({ g, w, a: lat(g) }));
    const sm = (x) => x * x * (3 - 2 * x);
    for (let z = 0; z < NS; z++) for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
      let v = 0;
      for (const o of octs) {
        const f = o.g / NS, X = x * f, Y = y * f, Z = z * f, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z);
        const fx = sm(X - xi), fy = sm(Y - yi), fz = sm(Z - zi), g = o.g, A = o.a;
        const at = (i, j, k) => A[((k % g) * g + (j % g)) * g + (i % g)];
        const l = (a, b, t) => a + (b - a) * t;
        v += o.w * l(l(l(at(xi, yi, zi), at(xi + 1, yi, zi), fx), l(at(xi, yi + 1, zi), at(xi + 1, yi + 1, zi), fx), fy),
          l(l(at(xi, yi, zi + 1), at(xi + 1, yi, zi + 1), fx), l(at(xi, yi + 1, zi + 1), at(xi + 1, yi + 1, zi + 1), fx), fy), fz);
      }
      nz[(z * NS + y) * NS + x] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  }
  const tNoise = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, tNoise);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, NS, NS, NS, 0, gl.RED, gl.UNSIGNED_BYTE, nz);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const tLens = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, tLens);
  // the volume is laid out with x fastest, then z, then height: as a 3D texture, (s, t, r) = (x, z, height)
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, LX, LX, LY, 0, gl.RGBA, gl.UNSIGNED_BYTE, vol);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ);
  gl.enableVertexAttribArray(gl.getAttribLocation(P, 'aP')); gl.vertexAttribPointer(gl.getAttribLocation(P, 'aP'), 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uRes', 'uCam', 'uLook', 'uFov', 'uTime', 'uLine', 'uK', 'uHmax', 'uSun', 'uProf', 'uNoise', 'uLens', 'uBR', 'uKL', 'uKS', 'uTint', 'uSheet', 'uRng']) U[n] = gl.getUniformLocation(P, n);
  const RNGS = new Float32Array(24); EL.forEach((e, k) => RNGS.set([e.min, e.max], k * 2));
  const TINTS = new Float32Array(36); EL.forEach((e, k) => TINTS.set(e.tint, k * 3));
  gl.bindVertexArray(null);
  const SHEETS = new Float32Array(12);

  const SUNV = (() => { const el = 0.3, az = 2.3 + 0.55; return [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; })();
  const FOV = 0.78;
  let scale = matchMedia('(max-width: 600px)').matches ? 0.42 : 0.5, frameAvg = 16;

  // camera basis, the same as the shader's, for the lights
  const basis = () => {
    const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
    const fw = [sy * cp, sp, cy * cp], rl = Math.hypot(cy, sy), rt = [cy / rl, 0, -sy / rl];
    const up = [fw[1] * rt[2] - fw[2] * rt[1], fw[2] * rt[0] - fw[0] * rt[2], fw[0] * rt[1] - fw[1] * rt[0]];
    return { fw, rt, up };
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const project = (P3, B, asp) => {
    const v = [P3[0], P3[1] - S.h, P3[2]], z = dot(v, B.fw);
    if (z <= 0.02) return null;
    const ux = dot(v, B.rt) / z / FOV, uy = dot(v, B.up) / z / FOV;
    return [2 * ux / asp, 2 * uy, z];
  };
  // optical depth from the eye to a point, through the decks (the cloud's mean shape taken as 0.55)
  // a light or a lens stands in one element's twelfth, so it is seen through that element's deck; between the
  // twelfths the air is clear (state 3). Held, the deck gives way to its sheet, crossed or not.
  const opticalDepth = (P3, k) => {
    const v = [P3[0], P3[1] - S.h, P3[2]], L = Math.hypot(v[0], v[1], v[2]), dh = Math.abs(v[1]);
    if (k === undefined || k < 0 || k > 11) return 0;
    const rng = dh < 1e-3 ? densEAt(k, S.h, 0) * L : Math.abs(cumEAt(k, P3[1], 0) - cumEAt(k, S.h, 0)) * (L / dh);
    const s = sheetH(EL[k]), crossed = dh >= 1e-3 && s > Math.min(S.h, P3[1]) && s < Math.max(S.h, P3[1]) ? Math.min(30, L / dh) : 0;
    return KD * (0.55 * rng * (1 - S.line) + 0.75 * crossed * S.line);
  };

  // ---------------- sound ----------------
  const A = { ctx: null, on: false };
  const freqOf = (e) => 118 * Math.pow(2, 1.5 * Math.log2(e.central)) * (1 + (e.k % 3 - 1) * 0.006);
  const startSound = () => {
    if (A.ctx) { A.on = !A.on; A.master.gain.setTargetAtTime(A.on ? 0.9 : 0, A.ctx.currentTime, 0.2); updSoundBtn(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = new AC(); A.ctx = ctx; A.on = true;
    const master = ctx.createGain(); master.gain.value = 0.9; A.master = master;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true; noise.start();
    A.v = EL.map((e) => {
      const f = freqOf(e), w = e.max - e.min, oct = w / 6, r = Math.pow(2, oct), Q = Math.sqrt(r) / (r - 1);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = Q;
      const bp2 = ctx.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.value = f; bp2.Q.value = Q;
      const g = ctx.createGain(); g.gain.value = 0;
      const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = f; const og = ctx.createGain(); og.gain.value = 0; os.start();
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.sin((e.k / 12) * Math.PI * 2) * 0.7;
      noise.connect(bp); bp.connect(bp2); bp2.connect(g); g.connect(pan); os.connect(og); og.connect(pan); pan.connect(master);
      return { e, g, og, Q, gainComp: Math.min(10, 1.2 * Math.sqrt(Q)) };
    });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; const wg = ctx.createGain(); wg.gain.value = 0;
    noise.connect(lp); lp.connect(wg); wg.connect(master); A.wind = { lp, wg };
    A.flare = (e, seen) => {
      const t = ctx.currentTime, f = e ? freqOf(e) * 2 : 700;
      const o = ctx.createOscillator(); o.type = seen ? 'triangle' : 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(seen ? 0.07 : 0.045, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + (seen ? 2.4 : 0.9));
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 2.6);
    };
    // a number passed: a short struck note at its element's pitch, from where its lens stands; an observed one rings longer and low
    A.pluck = (L) => {
      const t = ctx.currentTime, f = freqOf(L.e) * (L.obs ? 1 : 4), rel = Math.atan2(L.px, L.pz) - S.yaw;
      const o = ctx.createOscillator(); o.type = L.obs ? 'sine' : 'triangle'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L.obs ? 0.09 : 0.035 * Math.sqrt(L.x.refs), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0004, t + (L.obs ? 3.2 : 0.7));
      const pn = ctx.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, Math.sin(rel) * -0.9));
      o.connect(g); g.connect(pn); pn.connect(master); o.start(t); o.stop(t + 3.4);
    };
    updSoundBtn();
  };
  let lastH = null;
  const updateSound = (dtSec) => {
    if (!A.ctx || !A.on) return;
    const t = A.ctx.currentTime, h = S.h, ln = S.line;
    for (const v of A.v) {
      const e = v.e, pd = triPdf(e, h);
      // inside the range: a band of noise as wide as the range (a narrow range nearly a note, a wide one breath);
      // past its top: a pure tone; with the line held: a pure tone past the point, silence before it
      const breath = (1 - ln) * Math.min(0.11, 0.05 * Math.sqrt(pd)) * v.gainComp * 0.5;
      const past = h >= e.max ? 1 : 0, pastPoint = h >= sheetH(e) ? 1 : 0;
      const tone = (1 - ln) * past * 0.018 + ln * pastPoint * 0.024;
      v.g.gain.setTargetAtTime(breath, t, 0.12); v.og.gain.setTargetAtTime(tone, t, 0.12);
    }
    if (lastH !== null && Math.abs(h - lastH) > 1e-6) {
      const lo = Math.min(h, lastH), hi = Math.max(h, lastH); let n = 0;
      for (const L of lenses) if (L.py > lo && L.py <= hi && n++ < 4) A.pluck(L);
    }
    const sp = lastH === null ? 0 : Math.abs(h - lastH) / Math.max(dtSec, 1e-3); lastH = h;
    A.wind.wg.gain.setTargetAtTime(Math.min(0.25, sp * 0.35), t, 0.15);
    A.wind.lp.frequency.setTargetAtTime(200 + Math.min(1600, sp * 1800), t, 0.15);
  };
  const updSoundBtn = () => { const b = $('#sound'); b.setAttribute('aria-pressed', A.on ? 'true' : 'false'); b.textContent = A.on ? 'sound on' : 'sound off'; };

  // ---------------- the panel and the words ----------------
  const fmt = (x) => (Math.round(x * 100) / 100).toFixed(2);
  const longDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const restsOn = (e) => {
    const b = e.basis, xs = [];
    if (b.obs === 'yes') xs.push('a record of the element itself');
    if (b.paleo === 'yes') xs.push('past climates');
    if (b.model === 'yes') xs.push('models');
    if (!xs.length) xs.push('no model, no past climate and no observation named in what was read');
    return xs.join(', ') + '; expert judgement throughout';
  };
  const where = () => {
    const h = S.h, ln = S.line > 0.5;
    const groups = { inside: [], past: [], below: [] };
    for (const e of EL) {
      const st = ln ? (h >= sheetH(e) ? 'past' : 'below') : standing(e, h);
      groups[st].push(e);
    }
    const li = (e) => { const pe = S3.per[e.id], ls = lenses.filter((L) => L.e === e && !L.later), out = ls.filter((L) => L.py < e.min - 1e-9 || L.py > e.max + 1e-9).length;
      const own = ls.filter((L) => L.x.sense === 'defined').length, cs = ties.filter((T) => T.t.el === e.id);
      return `<li><b>${e.name}</b> <span class="k">${fmt(e.min)}–${fmt(e.max)} °C, central ${fmt(e.central)}</span> <span class="rest">behind it: ${pe.estimates} estimates in ${pe.clauses} lines, ${ls.length} numbers from ${fmt(pe.low)} to ${fmt(pe.high)} °C, ${out} outside the range drawn; ${own} of the ${ls.length} date the change itself; ${cs.length ? cs.length + ' observed line' + (cs.length > 1 ? 's' : '') + ' (' + cs.map((T) => T.t.observes === 'no' ? 'a no' : 'a sign').join(', ') + ')' : 'no observed line'}</span></li>`; };
    const head = ln ? 'With the line held, each range is completed into one sheet, ' + placeWords(S.place) + '. The line is made, not found.' : 'Each deck is one element’s threshold range, as dense as the range is narrow: how narrowly it was judged, not how near its threshold is. The triangle of density inside it is this work’s assumption.';
    return `<p class="small">${head}</p>` +
      (ln ? '' : `<h3>You are inside ${groups.inside.length}</h3><ul>${groups.inside.map(li).join('') || '<li class="none">none</li>'}</ul>`) +
      `<h3>${ln ? 'Past their line' : 'Past the top of their range'}: ${groups.past.length}</h3><ul>${groups.past.map(li).join('') || '<li class="none">none</li>'}</ul>` +
      `<h3>${ln ? 'Before their line' : 'Below their range'}: ${groups.below.length}</h3><ul>${groups.below.map(li).join('') || '<li class="none">none</li>'}</ul>`;
  };
  const groundsText = (g) => {
    const xs = [];
    if (g.range === 'yes') xs.push('the warming set against the range');
    if (g.state === 'yes') xs.push('a change seen in the element');
    if (g.model === 'yes') xs.push('a model');
    if (g.ews === 'yes') xs.push('an early-warning signal');
    return xs.length ? 'on ' + xs.join(' and ') : 'on no ground it names';
  };
  const callWord = { crossed: 'called crossed', maybe: 'called possibly crossed', no: 'called not yet crossed' };
  const callHtml = (c) => {
    const d = DOCS[c.doc], names = c.elements.map((id) => (EL.find((e) => e.id === id) || { name: id }).name);
    return `<q>${c.quote}</q><span class="src">${d.cite}, ${c.pages.length ? 'p. ' + c.pages.join(', ') : ''} · ${callWord[c.call] || c.call}${names.length ? ': ' + names.join(', ') : ', no element named'} · ${groundsText(c.grounds)}${c.past ? ' · a crossing in the past, the fourteenth century: the passage names no warming, so its light lies on the plain' : ''}</span>`;
  };
  const KIND = { model: 'a model', paleo: 'a past climate', 'paleo+model': 'a past climate and a model', obs: 'an observed record of the element',
    assessment: 'an earlier assessment', 'assessment+model': 'an earlier assessment and a model', unstated: 'a kind the line does not state', expert: 'the authors’ judgement' };
  const PLACES = { min: 'the lower bound', max: 'the upper bound', central: 'the central estimate', range: 'the whole range', support: 'no bound: it supports',
    'central+min': 'the central estimate and the lower bound', 'central+max': 'the central estimate and the upper bound', 'central+min+max': 'all three numbers', 'min+max': 'both bounds' };
  const SENSE3 = { defined: 'the element’s own change, as the supplement defines it', part: 'a part of that change', other: 'a sign of it or another change', no: 'that the change does not happen at that warming', none: 'no change' };
  const MATW = { defined: 'cloud of the deck’s own colour', part: 'thinner cloud of the deck’s colour', other: 'pale cloud', none: 'the palest cloud', no: 'dark cloud' };
  const PL3 = { min: 'the lower bound', max: 'the upper bound', central: 'the central estimate', range: 'the whole range', support: 'no single number' };
  const tiesW = (ts) => (ts || []).map((t) => PL3[t] || t).join(' and ');
  const DOCNAME = { 'AM22-SM': 'the 2022 assessment’s supplement (Armstrong McKay et al.)', R25: 'the Global Tipping Points Report 2025', R23: 'the Global Tipping Points Report 2023' };
  const lensHtml = (L) => {
    const x = L.x, e = L.e;
    return `<q>${x.quote}</q><span class="src">${DOCNAME[x.doc] || x.doc}${x.page ? ', p. ' + x.page : ''}, line ${x.line} · ${e.name} · ${fmt(x.value)} °C, ${x.of > 1 ? 'one of ' + x.of + ' numbers the line gives' : 'the number the line gives'}`
      + ` · from ${KIND[x.kind] || x.kind} · ${x.refs} publication${x.refs > 1 ? 's' : ''} cited · tied to ${tiesW(x.ties)}${x.sets === 'sets' ? ', which it sets' : ', which it supports'}${x.echo ? ' · it restates the 2022 range' : ''}`
      + ` · it dates ${SENSE3[x.sense] || x.sense} (${x.later ? 'the Atelier’s reading' : 'the Field’s blind check'}), so it hangs as ${MATW[x.sense] || 'pale cloud'}`
      + (x.asense && x.asense !== x.sense && !x.later ? ` · the Atelier reads it as dating ${SENSE3[x.asense] || x.asense}` : '')
      + (x.horizon === 'commitment' ? ' · it speaks of a commitment that unfolds later' : x.horizon === 'dated' ? ' · it speaks of a change by a date or within a model run' : '')
      + (x.restates ? ' · a line of 2025 that restates the floor the 2023 report set' : '')
      + ` · the range drawn: ${fmt(e.min)}–${fmt(e.max)} °C, so this number lies ${x.value < e.min - 1e-9 ? 'below its floor' : x.value > e.max + 1e-9 ? 'above its top' : 'inside it'}</span>`;
  };
  const tieHtml = (T) => `<q>${T.t.quote}</q><span class="src">${DOCNAME[T.t.doc] || T.t.doc}${T.t.page ? ', p. ' + T.t.page : ''}, line ${T.t.line} · ${ELI[T.t.el].name} · an observed record`
    + ` · it observes ${T.t.observes === 'no' ? 'that the change is not happening (a “no”), so its line is cold and its column dark' : 'a sign of the change or another change, not the change the supplement defines'}`
    + ` · ${T.t.valued ? 'it gives ' + fmt(T.t.top) + ' °C' : 'it gives no number and supports ' + tiesW(T.t.ties) + ', ' + fmt(T.t.top) + ' °C'}${T.t.sets === 'sets' ? ', a number it sets' : ''}</span>`;
  const ringHtml = (G) => {
    const st = G.st, v = (st.above ? 'more than ' : st.about ? 'about ' : '') + (st.hi > st.lo ? fmt(st.lo) + '–' + fmt(st.hi) : fmt(st.lo)) + ' °C';
    return `<q>${st.quote}</q><span class="src">the Global Tipping Points Report 2025, p. ${st.page} · the warming already reached, as this passage states it: ${v}, of ${st.period === 'current' ? 'the present' : st.period}`
      + ` · ${st.credited ? 'credited to ' + st.credited : 'it credits no source, so its ring is cold'}${st.single ? ' · a single year, so its ring is broken' : ''}`
      + ` · one of the report’s 8 statements of the present (the Field’s reading 106)</span>`;
  };
  const say = (html, ms) => {
    const box = $('#said'); const p = document.createElement('p'); p.innerHTML = html; box.prepend(p);
    while (box.children.length > 2) box.lastChild.remove();
    setTimeout(() => { p.classList.add('gone'); setTimeout(() => p.remove(), 1200); }, ms);
  };

  // ---------------- the altimeter ----------------
  const tape = $('#tape'), tc = tape.getContext('2d');
  const drawTape = () => {
    const w = tape.clientWidth, hh = tape.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (tape.width !== Math.round(w * dpr)) { tape.width = Math.round(w * dpr); tape.height = Math.round(hh * dpr); }
    tc.setTransform(dpr, 0, 0, dpr, 0, 0); tc.clearRect(0, 0, w, hh);
    const span = 1.6, mid = hh / 2, px = hh / span, yOf = (v) => mid - (v - S.h) * px;
    tc.strokeStyle = 'rgba(235,228,214,.45)'; tc.fillStyle = 'rgba(235,228,214,.75)'; tc.font = '11px ui-monospace, Menlo, monospace'; tc.lineWidth = 1;
    for (let v = Math.ceil((S.h - span / 2) * 10) / 10; v <= S.h + span / 2; v += 0.1) {
      const y = yOf(v), major = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
      tc.beginPath(); tc.moveTo(w - (major ? 16 : 8), y); tc.lineTo(w, y); tc.stroke();
      if (major && v >= -0.001) tc.fillText(v.toFixed(1) + '°', w - 52, y + 4);
    }
    for (const r of D.readings) {
      const y = yOf(r.value); if (y < 6 || y > hh - 6) continue;
      const on = S.mode === 'rest' && S.reading === r.id;
      tc.fillStyle = on ? 'rgba(255,214,160,.95)' : 'rgba(235,228,214,.45)';
      tc.beginPath(); tc.moveTo(w - 18, y); tc.lineTo(w - 26, y - 4); tc.lineTo(w - 26, y + 4); tc.fill();
    }
    tc.strokeStyle = 'rgba(255,214,160,.95)'; tc.lineWidth = 2; tc.beginPath(); tc.moveTo(0, mid); tc.lineTo(w, mid); tc.stroke();
  };

  // ---------------- the readings' buttons ----------------
  const rb = $('#readings');
  for (const r of [...D.readings].sort((a, b) => a.value - b.value)) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = r.id;
    b.innerHTML = `${SHORT[r.id]} <span class="k" data-k="${r.id}">${fmt(r.value)}</span>`;
    b.title = LONG[r.id];
    b.addEventListener('click', () => flyTo(r.id)); rb.appendChild(b);
  }
  const flyTo = (id) => {
    if (S.mode === 'run') endRun(false);
    S.reading = id; S.hFrom = S.h; S.hTarget = Math.max(0.03, R[id].value); S.flyT = 0;
    for (const b of rb.children) b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false');
    $('#where').innerHTML = where();
  };
  const endRun = (arrive) => {
    S.mode = 'rest'; S.runIdx = LAST;
    for (const L of lights) if (!L.on) L.on = 1;
    $('#replay').hidden = false; $('#skip').hidden = true;
    if (arrive) flyTo(S.series === 'day' ? 'W_day' : 'W_12m');
  };
  $('#skip').addEventListener('click', () => endRun(true));
  $('#replay').addEventListener('click', () => {
    S.mode = 'run'; S.runT = 0; S.runIdx = RUN0; S.pause = 0; S.hTarget = null; S.lit.clear();
    for (const L of lights) L.on = 0;
    $('#replay').hidden = true; $('#skip').hidden = false;
    for (const b of rb.children) b.setAttribute('aria-pressed', 'false');
  });
  $('#series').addEventListener('click', () => {
    S.series = S.series === 'm12' ? 'day' : 'm12';
    $('#series').textContent = S.series === 'm12' ? 'riding: twelve months' : 'riding: the day';
    if (S.mode === 'rest') flyTo(S.series === 'day' ? 'W_day' : 'W_12m');
  });
  $('#sound').addEventListener('click', startSound);
  $('#whereBtn').addEventListener('click', () => { const w = $('#where'); w.hidden = !w.hidden; $('#whereBtn').setAttribute('aria-expanded', String(!w.hidden)); w.innerHTML = where(); });

  // ---------------- looking and holding ----------------
  let down = null, holdTimer = null, held = null;
  const setLine = (on, y) => {
    S.lineWant = on ? 1 : 0; $('#hold').setAttribute('aria-pressed', on ? 'true' : 'false'); $('#stage').classList.toggle('lined', on);
    held = on ? { y: y ?? null, place: S.place } : null;
  };
  // held, a drag up or down places the sheet in every range at once; the central estimate holds it a little
  const placeBy = (y) => {
    if (!held || held.y === null) { if (held) held.y = y; return; }
    let u = Math.max(0, Math.min(1, held.place - (y - held.y) * 0.0024));
    if (Math.abs(u - 0.5) < 0.03) u = 0.5;
    S.place = u; if (!$('#where').hidden) $('#where').innerHTML = where();
  };
  cv.addEventListener('pointerdown', (ev) => {
    cv.setPointerCapture(ev.pointerId); down = { x: ev.clientX, y: ev.clientY, yaw: S.yaw, pitch: S.pitch, moved: false };
    clearTimeout(holdTimer); holdTimer = setTimeout(() => { if (down && !down.moved) setLine(true, down.lastY ?? down.y); }, 280);
    if (!A.ctx) startSound();
  });
  cv.addEventListener('pointermove', (ev) => {
    if (!down) return;
    const dx = ev.clientX - down.x, dy = ev.clientY - down.y; down.lastY = ev.clientY;
    if (S.lineWant === 1) { placeBy(ev.clientY); return; }
    if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; clearTimeout(holdTimer); }
    if (down.moved && S.lineWant === 0) {
      S.userLooked = true;
      S.yaw = down.yaw - dx * 0.005; S.pitch = Math.max(-1.35, Math.min(1.35, down.pitch + dy * 0.004));
    }
  });
  const up = (ev) => {
    clearTimeout(holdTimer);
    if (down && !down.moved && S.lineWant === 0 && ev && ev.type === 'pointerup') pick(ev);
    down = null; setLine(false);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const hb = $('#hold');
  hb.addEventListener('pointerdown', (ev) => { ev.preventDefault(); hb.setPointerCapture(ev.pointerId); setLine(true, ev.clientY); });
  hb.addEventListener('pointermove', (ev) => { if (S.lineWant === 1) placeBy(ev.clientY); });
  hb.addEventListener('pointerup', () => setLine(false)); hb.addEventListener('pointercancel', () => setLine(false));
  hb.addEventListener('contextmenu', (ev) => ev.preventDefault());
  addEventListener('keydown', (ev) => {
    if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName)) return;
    if (ev.code === 'Space' && !ev.repeat) { const r = $('#stage').getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { ev.preventDefault(); setLine(true); } }
    if (ev.code === 'ArrowLeft') { S.yaw += 0.08; S.userLooked = true; } if (ev.code === 'ArrowRight') { S.yaw -= 0.08; S.userLooked = true; }
    if (S.lineWant === 1 && (ev.code === 'ArrowUp' || ev.code === 'ArrowDown')) { ev.preventDefault(); S.place = Math.max(0, Math.min(1, Math.round((S.place + (ev.code === 'ArrowUp' ? 0.05 : -0.05)) * 20) / 20)); return; }
    if (ev.code === 'ArrowUp') { S.pitch = Math.min(1.35, S.pitch + 0.06); S.userLooked = true; } if (ev.code === 'ArrowDown') { S.pitch = Math.max(-1.35, S.pitch - 0.06); S.userLooked = true; }
  });
  addEventListener('keyup', (ev) => { if (ev.code === 'Space') setLine(false); });
  // touching a light reads its passage
  let projected = [];
  const pick = (ev) => {
    const r = cv.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top; let best = null, bd = 28;
    for (const q of projected) { const d = Math.hypot(q.sx - x, q.sy - y) - (q.r || 0); if (d < bd) { bd = d; best = q; } }
    if (best) { $('#call').innerHTML = (best.ring ? ringHtml(best.ring) : best.lens ? lensHtml(best.lens) : best.tie ? tieHtml(best.tie) : callHtml(best.L.c)) + '<button type="button" class="x" aria-label="close">×</button>'; $('#call').hidden = false;
      $('#call .x').addEventListener('click', () => { $('#call').hidden = true; }); }
  };

  // ---------------- the loop ----------------
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    const W = Math.max(64, Math.round(w * scale)), H = Math.max(64, Math.round(h * scale));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  };
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  let still = /[?&]still\b/.test(location.search);
  const frame = (now) => {
    const dt = Math.min(0.1, (now - S.lastTick) / 1000); S.lastTick = now; S.time += dt;
    // the run: a day of the record every 1/560 of a second; it stops while a document speaks
    if (S.mode === 'run' && !still) {
      if (S.pause > 0) S.pause -= dt;
      else {
        const span = LAST - RUN0, next = Math.min(LAST, S.runIdx + (span / RUN_SECONDS) * dt);
        for (const doc of ['R25', 'B26']) if (S.runIdx < docIdx[doc] && next >= docIdx[doc]) { S.runIdx = docIdx[doc]; S.pause = callsBy[doc].length * 0.42 + 1.6; S.speaking = { doc, k: 0, t: 0 }; break; }
        if (!S.speaking || S.pause <= 0) S.runIdx = next;
      }
      if (S.speaking) {
        S.speaking.t -= dt;
        const list = callsBy[S.speaking.doc];
        if (S.speaking.t <= 0 && S.speaking.k < list.length) {
          const c = list[S.speaking.k++]; const L = lights.find((x) => x.c === c); L.on = 0.001;
          if (S.speaking.k <= 3 || c.grounds.state === 'yes' || S.speaking.k === list.length) say(callHtml(c), 3800);
          if (A.ctx && A.on) A.flare(EL.find((e) => e.id === c.elements[0]), c.grounds.state === 'yes');
          S.speaking.t = 0.42;
        }
        if (S.speaking.k >= list.length && S.pause <= 0) S.speaking = null;
      }
      const i = Math.floor(S.runIdx);
      const v = S.series === 'day' ? day[i] : m12[Math.min(i, M12_END)];
      const target = Math.max(0.03, v);
      S.h += (target - S.h) * Math.min(1, dt * (S.series === 'day' ? 9 : 4));
      if (S.runIdx >= LAST && !S.speaking) endRun(true);
      $('#date').textContent = longDate(isoOf(Math.min(i, S.series === 'day' ? LAST : M12_END)));
      $('#rd').textContent = (S.series === 'day' ? 'the day' : 'twelve months to this day') + ' · ' + fmt(v) + ' °C';
      if (!S.userLooked) { S.pitch += (0.16 - S.pitch) * dt * 0.5; S.yaw += dt * 0.012; }
    } else if (S.mode === 'rest') {
      if (S.hTarget !== null && S.flyT < 1) { S.flyT = Math.min(1, S.flyT + dt / 2.6); S.h = S.hFrom + (S.hTarget - S.hFrom) * ease(S.flyT); if (S.flyT >= 1) $('#where').innerHTML = where(); }
      const r = R[S.reading];
      $('#date').textContent = r.id === 'W_day' ? longDate(r.date) : r.id === 'W_12m' ? 'the twelve months to 30 November 2026' : r.label;
      $('#rd').textContent = SHORT[r.id] + ' · ' + fmt(r.value) + ' °C';
      if (!S.userLooked) { S.pitch += (-0.12 - S.pitch) * dt * 0.4; S.yaw += dt * 0.01; }
    }
    for (const L of lights) if (L.on > 0 && L.on < 1) L.on = Math.min(1, L.on + dt * 1.4);
    S.line += (S.lineWant - S.line) * Math.min(1, dt * (S.lineWant ? 2.6 : 1.8));
    if (Math.abs(S.line - S.lineWant) < 0.002) S.line = S.lineWant;

    resize();
    const W = cv.width, H = cv.height, asp = W / H;
    EL.forEach((e, k) => { SHEETS[k] = sheetH(e); });
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    gl.useProgram(P); gl.bindVertexArray(vaoQ);
    gl.uniform2f(U.uRes, W, H); gl.uniform3f(U.uCam, 0, S.h, 0); gl.uniform2f(U.uLook, S.yaw, S.pitch);
    gl.uniform1f(U.uFov, FOV); gl.uniform1f(U.uTime, S.time); gl.uniform1f(U.uLine, S.line); gl.uniform1f(U.uK, KD);
    gl.uniform1f(U.uBR, BR); gl.uniform1f(U.uKL, 6.0); gl.uniform1f(U.uKS, 1.3); gl.uniform3fv(U.uTint, TINTS); gl.uniform1i(U.uLens, 2);
    gl.uniform1f(U.uHmax, HMAX); gl.uniform3fv(U.uSun, SUNV); gl.uniform1fv(U.uSheet, SHEETS); gl.uniform2fv(U.uRng, RNGS);
    gl.uniform1i(U.uProf, 0); gl.uniform1i(U.uNoise, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);

    // over the sky, sharp at the screen's own resolution (state 3): the columns' lines, the calls' lights and threads,
    // each as bright as the cloud between it and the eye lets it be
    const B = basis(), css = cv.getBoundingClientRect(), cw = css.width, ch = css.height; projected = [];
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (ov.width !== Math.round(cw * dpr) || ov.height !== Math.round(ch * dpr)) { ov.width = Math.round(cw * dpr); ov.height = Math.round(ch * dpr); }
    oc.setTransform(dpr, 0, 0, dpr, 0, 0); oc.clearRect(0, 0, cw, ch);
    const scr = (pr) => [(pr[0] * 0.5 + 0.5) * cw, (0.5 - pr[1] * 0.5) * ch];
    const seg = (a, b, rgba, wdt) => { oc.strokeStyle = rgba; oc.lineWidth = wdt; oc.beginPath(); oc.moveTo(a[0], a[1]); oc.lineTo(b[0], b[1]); oc.stroke(); };
    oc.globalCompositeOperation = 'lighter'; oc.lineCap = 'butt';
    // a column: a line of light from the plain up to the number an observed line gives or supports, where it observed a
    // sign; a cold, dim line where it observed that the change is not happening
    for (const T of ties) {
      const k = ELI[T.t.el].k; let prev = null;
      for (let s = 0; s <= 20; s++) {
        const y = T.top * (s / 20), q = project([T.px, y, T.pz], B, asp);
        const tr = q ? Math.exp(-opticalDepth([T.px, y, T.pz], k)) : 0, sq = q ? scr(q) : null;
        if (q && prev) {
          const a = (T.no ? 0.42 : 0.95) * Math.min(tr, prev[2]);
          if (a > 0.01) seg(prev, sq, T.no ? `rgba(130,160,215,${a})` : `rgba(255,241,218,${a})`, Math.max(1, Math.min(3, 3.4 / Math.sqrt(q[2]))));
        }
        prev = q ? [sq[0], sq[1], tr] : null;
      }
      const qt = project([T.px, T.top, T.pz], B, asp);
      if (qt) { const [x, y] = scr(qt); projected.push({ tie: T, sx: x, sy: y, r: 8 }); }
    }
    // the calls: lights where they were made; a call that names a change seen in the element hangs on a thread to the
    // ground; the call about the past lies on the plain, red
    for (const L of lights) {
      if (!(L.on > 0)) continue;
      const pr = project([L.x, L.y, L.z], B, asp); if (!pr) continue;
      const od = opticalDepth([L.x, L.y, L.z], L.k), tr = Math.exp(-od), [x, y] = scr(pr);
      const size = (L.none ? 2.6 : 4) * (1 + Math.min(2.5, od * 0.5)) * (2.2 / Math.max(0.6, Math.sqrt(pr[2]))) * Math.max(0.7, ch / 700);
      const a = (L.none ? 0.42 : 1) * L.on * (0.02 + 0.98 * tr);
      if (a > 0.004) {
        const col = L.past ? '255,120,96' : '255,220,168', g = oc.createRadialGradient(x, y, 0, x, y, size * 3.4);
        g.addColorStop(0, `rgba(255,248,234,${a})`); g.addColorStop(0.2, `rgba(${col},${a * 0.8})`); g.addColorStop(1, `rgba(${col},0)`);
        oc.fillStyle = g; oc.beginPath(); oc.arc(x, y, size * 3.4, 0, Math.PI * 2); oc.fill();
      }
      projected.push({ L, sx: x, sy: y });
      if (L.seen) {
        let prev = null;
        for (let s = 0; s <= 24; s++) {
          const yy = L.y * (1 - s / 24), q = project([L.x, yy, L.z], B, asp);
          const tt = q ? Math.exp(-opticalDepth([L.x, yy, L.z], L.k)) * 0.5 * L.on : 0, sq = q ? scr(q) : null;
          if (q && prev) { const aa = Math.min(tt, prev[2]); if (aa > 0.01) seg(prev, sq, `rgba(255,238,212,${aa})`, 1); }
          prev = q ? [sq[0], sq[1], tt] : null;
        }
      }
    }
    oc.globalCompositeOperation = 'lighter';
    // the present: eight rings, each at the warming one passage of the report states as already reached
    const presOn = S.mode === 'rest' ? 1 : S.runIdx >= docIdx.R25 ? 1 : 0;
    if (presOn) {
      const secOf = (x, z) => { let a = Math.atan2(x, z); if (a < 0) a += Math.PI * 2; return Math.min(11, Math.floor(a / (Math.PI * 2) * 12)); };
      const NS = 120;
      for (const G of rings) {
        const st = G.st, col = G.cold ? '140,160,200' : '255,226,184', base = G.cold ? 0.38 : 0.82;
        const pt = (j, y) => { const a = (j / NS) * Math.PI * 2; return [Math.sin(a) * G.R, y, Math.cos(a) * G.R]; };
        let pl = null, ph = null;
        for (let j = 0; j <= NS; j++) {
          const P0 = pt(j, st.lo), P1 = pt(j, st.hi), q0 = project(P0, B, asp), q1 = st.hi > st.lo ? project(P1, B, asp) : q0;
          const tr = q0 ? Math.exp(-opticalDepth(P0, secOf(P0[0], P0[2]))) : 0;
          const s0 = q0 ? scr(q0) : null, s1 = q1 ? scr(q1) : null;
          const gap = G.single && (j % 6) >= 4;
          if (q0 && pl && !gap) {
            const a = base * Math.min(tr, pl[2]);
            if (a > 0.01) {
              if (st.hi > st.lo && s1 && ph) {   // a span: a band of faint light between its two edges
                oc.fillStyle = `rgba(${col},${a * 0.09})`; oc.beginPath(); oc.moveTo(pl[0], pl[1]); oc.lineTo(s0[0], s0[1]); oc.lineTo(s1[0], s1[1]); oc.lineTo(ph[0], ph[1]); oc.closePath(); oc.fill();
                seg(ph, s1, `rgba(${col},${a * 0.7})`, 1);
              }
              seg(pl, s0, `rgba(${col},${a})`, Math.max(1, Math.min(2.4, 2.6 / Math.sqrt(q0[2]))));
              if (st.above && j % 4 === 0) { const qa = project(pt(j, st.lo + 0.05), B, asp); if (qa) seg(s0, scr(qa), `rgba(${col},${a * 0.8})`, 1); }
            }
          }
          pl = q0 ? [s0[0], s0[1], tr] : null; ph = s1;
        }
        // where the ring is read: one point of it, in its own eighth of the sky
        const PA = [Math.sin(G.az0) * G.R, st.hi, Math.cos(G.az0) * G.R], qa = project(PA, B, asp);
        if (qa) {
          const [x, y] = scr(qa), a = (G.cold ? 0.5 : 0.95) * Math.exp(-opticalDepth(PA, secOf(PA[0], PA[2])));
          if (a > 0.03) {
            oc.fillStyle = `rgba(${col},${a})`; oc.beginPath(); oc.arc(x, y, 2.6, 0, Math.PI * 2); oc.fill();
            oc.font = '11px ui-monospace, Menlo, monospace'; oc.fillText((st.above ? '>' : st.about ? '~' : '') + (st.hi > st.lo ? fmt(st.lo) + '–' + fmt(st.hi) : fmt(st.lo)), x + 6, y - 5);
          }
          projected.push({ ring: G, sx: x, sy: y, r: 6 });
        }
      }
    }
    oc.globalCompositeOperation = 'source-over';
    for (const L of lenses) {
      const pr = project([L.px, L.py, L.pz], B, asp); if (!pr || Math.abs(pr[0]) > 1.1 || Math.abs(pr[1]) > 1.1) continue;
      const [x, y] = scr(pr);
      projected.push({ lens: L, sx: x, sy: y, r: Math.min(40, (L.R / pr[2]) / FOV * ch * 0.5 * 0.6) });
    }
    $('#placed').hidden = S.lineWant < 0.5;
    if (S.lineWant > 0.5) $('#placed').textContent = 'Held, the line is made, not found: ' + placeWords(S.place) + '. Drag up or down to place it elsewhere in every range.';

    drawTape(); updateSound(dt);
    // keep the frame rate: fewer pixels when the sky is slow to draw
    frameAvg = frameAvg * 0.95 + (dt * 1000) * 0.05;
    if (!still && S.time > 2) { if (frameAvg > 40 && scale > 0.3) scale -= 0.02; else if (frameAvg < 18 && scale < 0.75) scale += 0.01; }
    requestAnimationFrame(frame);
  };

  // ---------------- for the check ----------------
  window.__wr = {
    path: 'webgl2',
    standing: (h, line) => EL.map((e) => ({ id: e.id, st: line ? (h >= sheetH(e) ? 'past' : 'below') : standing(e, h), below: triCdf(e, h) })),
    readings: () => D.readings.map((r) => ({ id: r.id, value: r.value })),
    state: () => ({ mode: S.mode, h: S.h, reading: S.reading, line: S.line, runIdx: S.runIdx, lit: lights.filter((l) => l.on > 0).length, threads: lights.filter((l) => l.on > 0 && l.seen).length }),
    rest: (id) => { endRun(false); flyTo(id); S.h = S.hTarget; S.flyT = 1; $('#where').innerHTML = where(); },
    look: (yaw, pitch) => { S.yaw = yaw; S.pitch = pitch; S.userLooked = true; },
    line: (x) => { S.lineWant = x; S.line = x; },
    at: (iso) => { S.mode = 'run'; S.runIdx = idxOf(iso); S.h = Math.max(0.03, m12[S.runIdx]); still = true; for (const L of lights) L.on = S.runIdx >= docIdx[L.c.doc] ? 1 : 0;
      $('#date').textContent = longDate(iso); $('#rd').textContent = 'twelve months to this day · ' + fmt(m12[S.runIdx]) + ' °C';
      for (const b of rb.children) b.setAttribute('aria-pressed', 'false'); $('#replay').hidden = true; $('#skip').hidden = false; },
    m12: (iso) => m12[idxOf(iso)], day: (iso) => day[idxOf(iso)],
    prof: (h, line) => densAt(h, line),
    lenses: () => lenses.map((L) => ({ el: L.e.id, line: L.x.line, value: L.py, later: L.later, obs: L.obs, x: L.px, z: L.pz, az: Math.atan2(L.px, L.pz) })),
    ties: () => ties.map((T) => ({ el: T.t.el, line: T.t.line, top: T.t.top, x: T.px, z: T.pz })),
    sectors: () => EL.map((e) => ({ id: e.id, az: e.az })),
    place: (u) => { S.place = u; }, sheets: () => EL.map((e) => ({ id: e.id, h: sheetH(e) })),
    present: () => rings.map((G) => ({ id: G.st.id, lo: G.st.lo, hi: G.st.hi, R: G.R, cold: G.cold, single: G.single, above: G.st.above, az: G.az0 })),
    calls: () => lights.map((L) => ({ id: L.c.id, y: L.y, k: L.k, past: L.past, seen: L.seen })),
    cols: () => ties.map((T) => ({ el: T.t.el, line: T.t.line, top: T.t.top, no: T.no, x: T.px, z: T.pz })),
    pickAt: (x, y) => { pick({ clientX: cv.getBoundingClientRect().left + x, clientY: cv.getBoundingClientRect().top + y }); return $('#call').hidden ? null : $('#call').textContent; },
    project: (x, y, z) => { const r = cv.getBoundingClientRect(), pr = project([x, y, z], basis(), cv.width / cv.height); return pr ? [(pr[0] * 0.5 + 0.5) * r.width, (0.5 - pr[1] * 0.5) * r.height] : null; },
  };
  $('#where').innerHTML = where();
  requestAnimationFrame((t) => { S.lastTick = t; frame(t); });
})();
