// SKIN DEEP — what lies under the skin (states 3 and 4). Own code, WebGL2, no library. Apache-2.0.
// A piece of sea floor 36 m square that repeats, colonies grown by rule in five forms, and one light: the window overhead.
// The colonies are drawn; the share of the floor they cover is not. Before the first frame the floor is seen once from
// straight above, colony by colony in the order in which they may live, and the texels each one adds are counted. From
// that curve a share of the floor becomes a number of living colonies, whatever their shape.
(function () {
  'use strict';
  const TILE = 36, FLOOR = -12, CAU = 9;
  const TAU = Math.PI * 2;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- the relief of the floor, periodic over the tile ----------
  const w = TAU / TILE;
  function height(x, y) {
    let cx = x - TILE * Math.round(x / TILE), cy = y - TILE * Math.round(y / TILE);
    return 0.42 * Math.sin(w * x + 1.3) * Math.sin(w * 2 * y + 0.4) + 0.34 * Math.sin(w * (3 * x + 2 * y) + 2.1) + 0.2 * Math.sin(w * (5 * y - 2 * x) + 0.7)
      + 0.11 * Math.sin(w * (9 * x + 4 * y)) + 0.08 * Math.sin(w * (11 * y - 7 * x) + 2.0) + 0.95 * Math.exp(-(cx * cx + cy * cy) / 26);
  }

  // ---------- meshes: x, y within the unit circle, z up; per vertex: position, normal, openness (0 deep in, 1 at the tip) ----------
  function mesh() { return { v: [], i: [] }; }
  function put(m, p, n, o) { m.v.push(p[0], p[1], p[2], n[0], n[1], n[2], o); return m.v.length / 7 - 1; }
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function grid(m, nu, nv, f) { // f(u, v) -> [position, openness]; normals by differences
    const base = m.v.length / 7, e = 1e-3;
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const u = a / nu, v = b / nv, [p, o] = f(u, v);
      const u1 = f(Math.min(1, u + e), v)[0], u0 = f(Math.max(0, u - e), v)[0], v1 = f(u, v + e)[0], v0 = f(u, v - e)[0];
      const du = [u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]], dv = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
      let n = nrm([du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]);
      if (!isFinite(n[0]) || Math.hypot(...n) < 0.5) n = [0, 0, 1];
      put(m, p, n, o); }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const k = base + a * (nv + 1) + b; m.i.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2); }
  }
  function tube(m, p0, dir, len, r0, r1, sides, segs, bend, o0, o1) { // a tapering branch with a round tip
    let p = p0.slice(), d = nrm(dir), prev = null;
    for (let s = 0; s <= segs + 1; s++) {
      const t = Math.min(1, s / segs), tip = s === segs + 1, r = tip ? 0.001 : r0 + (r1 - r0) * t;
      if (tip) p = [p[0] + d[0] * r1 * 0.8, p[1] + d[1] * r1 * 0.8, p[2] + d[2] * r1 * 0.8];
      const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
      const a = nrm([d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]);
      const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
      const ring = [];
      for (let k = 0; k <= sides; k++) { const q = TAU * k / sides, c = Math.cos(q), z = Math.sin(q);
        const n = tip ? d : [a[0] * c + b[0] * z, a[1] * c + b[1] * z, a[2] * c + b[2] * z];
        ring.push(put(m, [p[0] + (a[0] * c + b[0] * z) * r, p[1] + (a[1] * c + b[1] * z) * r, p[2] + (a[2] * c + b[2] * z) * r], n, o0 + (o1 - o0) * t)); }
      if (prev) for (let k = 0; k < sides; k++) m.i.push(prev[k], ring[k], prev[k + 1], prev[k + 1], ring[k], ring[k + 1]);
      prev = ring;
      if (s < segs) { p = [p[0] + d[0] * len / segs, p[1] + d[1] * len / segs, p[2] + d[2] * len / segs]; d = nrm([d[0] + bend[0] / segs, d[1] + bend[1] / segs, d[2] + bend[2] / segs]); }
    }
    return p;
  }
  function fit(m) { let r = 0; for (let i = 0; i < m.v.length; i += 7) r = Math.max(r, Math.hypot(m.v[i], m.v[i + 1])); for (let i = 0; i < m.v.length; i += 7) { m.v[i] /= r; m.v[i + 1] /= r; m.v[i + 2] /= r; } return m; }

  const FORMS = {
    boulder(R, lod) { const m = mesh(), a = R() * 9, b = R() * 9, c = R() * 9, h = 0.62 + 0.3 * R();
      grid(m, lod ? 5 : 11, lod ? 11 : 24, (u, v) => { const th = u * 1.72, ph = v * TAU, sx = Math.sin(th) * Math.cos(ph), sy = Math.sin(th) * Math.sin(ph), sz = Math.cos(th);
        const l = 1 + 0.13 * Math.sin(3 * sx + a) * Math.sin(3.4 * sy + b) + 0.08 * Math.sin(6 * sy + 5 * sz + c) + 0.05 * Math.sin(9 * sx - 7 * sz + a);
        return [[sx * l * 0.86, sy * l * 0.86, sz * l * h], smooth(-0.2, 0.7, sz)]; });
      return fit(m); },
    table(R, lod) { const m = mesh(), a = R() * 9, b = R() * 9, hh = 0.42 + 0.22 * R(), nv = lod ? 14 : 34;
      const rim = (ph) => 0.88 + 0.07 * Math.sin(3 * ph + a) + 0.05 * Math.sin(7 * ph + b) + 0.03 * Math.sin(17 * ph + a);
      grid(m, lod ? 3 : 7, nv, (u, v) => { const ph = v * TAU, r = u * rim(ph); return [[r * Math.cos(ph), r * Math.sin(ph), hh + 0.1 * u * u + 0.02 * Math.sin(12 * r * Math.cos(ph) + a) * Math.sin(12 * r * Math.sin(ph) + b)], 0.55 + 0.45 * u]; });
      grid(m, lod ? 2 : 4, nv, (u, v) => { const ph = -v * TAU, r = (1 - u) * rim(ph), k = 1 - u; return [[r * Math.cos(ph), r * Math.sin(ph), hh + 0.1 * k * k - 0.05 - 0.42 * hh * Math.pow(u, 3)], 0.05 + 0.25 * k]; });
      tube(m, [0, 0, -0.25], [0.05, 0.02, 1], hh + 0.06, 0.26, 0.16, lod ? 5 : 8, 2, [0, 0, 0], 0, 0.1);
      return fit(m); },
    staghorn(R, lod) { const m = mesh(), n = lod ? 11 : 17;
      for (let k = 0; k < n; k++) { const ph = TAU * (k + R() * 0.7) / n * 2.4, el = 0.35 + 0.95 * R(), len = 0.55 + 0.4 * R();
        const d = [Math.cos(ph) * Math.cos(el), Math.sin(ph) * Math.cos(el), Math.sin(el)], s0 = [d[0] * 0.08, d[1] * 0.08, 0];
        tube(m, s0, d, len, 0.062, 0.03, lod ? 3 : 5, lod ? 2 : 3, [0, 0, 0.45], 0.05, 1);
        const subs = lod ? 1 : 3;
        for (let q = 0; q < subs; q++) { const t = 0.35 + 0.5 * R(), pa = ph + (R() - 0.5) * 2.2, pe = Math.min(1.45, el + (R() - 0.2) * 0.8);
          tube(m, [s0[0] + d[0] * len * t, s0[1] + d[1] * len * t, s0[2] + d[2] * len * t + 0.1 * t], [Math.cos(pa) * Math.cos(pe), Math.sin(pa) * Math.cos(pe), Math.sin(pe)], 0.2 + 0.24 * R(), 0.044, 0.022, lod ? 3 : 4, 2, [0, 0, 0.3], 0.35 * t, 1); } }
      return fit(m); },
    fingers(R, lod) { const m = mesh(), n = lod ? 20 : 46;
      for (let k = 0; k < n; k++) { const q = Math.sqrt((k + 0.5) / n), ph = k * 2.39996 + R() * 0.4, x = 0.78 * q * Math.cos(ph), y = 0.78 * q * Math.sin(ph), z = 0.34 * Math.sqrt(1 - q * q * 0.9);
        tube(m, [x, y, z * 0.4 - 0.1], [x * 0.9, y * 0.9, 1], 0.26 + 0.16 * R() + z * 0.6, 0.085, 0.06, lod ? 4 : 6, 2, [0, 0, 0.1], 0.02, 1); }
      return fit(m); },
    plates(R, lod) { const m = mesh(), n = lod ? 5 : 8, a = R() * 9;
      for (let k = 0; k < n; k++) { const ph0 = TAU * k / n * 1.62 + a, up = 0.12 + 0.62 * (1 - k / n), sp = 1.3 + 0.7 * R(), rr = 0.55 + 0.45 * (k / n) + 0.1 * R();
        grid(m, lod ? 2 : 4, lod ? 5 : 11, (u, v) => { const ph = ph0 + (v - 0.5) * sp, ru = 0.14 + u * rr * (1 - 0.5 * Math.pow(Math.abs(v - 0.5) * 2, 3)), rf = 0.05 * Math.sin(v * 17 + k * 2 + a) * u;
          return [[ru * Math.cos(ph), ru * Math.sin(ph), up * 0.7 + 0.42 * u * u * (0.5 + up) + rf], 0.08 + 0.92 * u]; }); }
      return fit(m); },
  };
  const KINDS = ['boulder', 'table', 'staghorn', 'fingers', 'plates'], VARIANTS = 2;

  // ---------- shaders ----------
  const FULL_VS = `#version 300 es
  out vec2 vNdc; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vNdc = p*2.0-1.0; gl_Position = vec4(vNdc,0.,1.); }`;
  const HEAD = `#version 300 es
  precision highp float;`;
  // the waves of the surface: eight sines, periodic over ${CAU} m, so what they focus can be kept in one small texture
  const WAVES = `
  const float WK = ${(TAU / CAU).toFixed(7)};
  const vec4 WV[8] = vec4[8](vec4(1.,2.,.060,.9), vec4(-2.,1.,.050,1.1), vec4(3.,-1.,.030,1.5), vec4(1.,-4.,.022,1.8), vec4(-4.,-3.,.014,2.2), vec4(5.,2.,.010,2.6), vec4(-3.,6.,.007,3.0), vec4(7.,-4.,.0045,3.6));
  vec2 waveGrad(vec2 p, float t){ vec2 g = vec2(0.); for (int i=0;i<8;i++){ vec2 k = WV[i].xy*WK; g += k*WV[i].z*cos(dot(k,p)+t*WV[i].w+float(i)*1.7); } return g; }
  vec3 waveHess(vec2 p, float t){ vec3 h = vec3(0.); for (int i=0;i<8;i++){ vec2 k = WV[i].xy*WK; float s = -WV[i].z*sin(dot(k,p)+t*WV[i].w+float(i)*1.7); h += vec3(k.x*k.x, k.y*k.y, k.x*k.y)*s; } return h; }`;
  // light focused by the surface: the inverse of how far the refracted rays are spread at that depth
  const CAU_FS = `${HEAD} ${WAVES}
  in vec2 vNdc; out vec4 o; uniform float uTime;
  void main(){ vec2 p = (vNdc*0.5+0.5)*${CAU.toFixed(1)}; vec3 h = waveHess(p, uTime)*2.3; // 0.25 of the slope over 9 m of water
    float det = (1.0+h.x)*(1.0+h.y) - h.z*h.z; float i = 1.0/(abs(det)+0.14); o = vec4(min(i,6.0)/6.0, 0., 0., 1.); }`;
  const LIGHT = `
  uniform vec3 uLight;          // what falls through the window: cold in a cold year, amber as far as the heat reaches
  uniform vec3 uCam; uniform float uTime; uniform sampler2D uCau;
  const vec3 L = vec3(0.1757, 0.0976, 0.9796); const float CS = ${CAU.toFixed(1)};
  float focus(vec3 p, float lod){ vec2 q = p.xy - L.xy/L.z*p.z; return textureLod(uCau, q/${CAU.toFixed(1)}, lod).r*6.0; }
  // two sentences name a time that has not come. They hang, and what they say lies on the reef already as their shadow
  uniform sampler2D uS0, uS1; uniform vec3 uSO[2], uSX[2], uSY[2]; uniform vec2 uSA;
  float casts(vec3 p, int i, float lod){ if (uSA[i] < 0.01) return 0.0; vec3 X = uSX[i], Y = uSY[i], n = cross(X, Y);
    float t = dot(uSO[i]-p, n)/dot(L, n); if (t < 0.02) return 0.0; vec3 q = p + t*L - uSO[i];
    vec2 uv = vec2(dot(q, X)/dot(X, X) + 0.5, 0.5 - dot(q, Y)/dot(Y, Y)); if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 0.0;
    return uSA[i]*min(1.0, 1.5*(i == 0 ? textureLod(uS0, uv, lod).a : textureLod(uS1, uv, lod).a)); }
  float clear(vec3 p, float lod){ return (1.0 - casts(p, 0, lod))*(1.0 - casts(p, 1, lod)); }
  vec3 scatter(vec3 d){ // the water itself, seen along d
    float up = d.z*0.5+0.5; vec3 deep = vec3(0.0010,0.0055,0.0095);
    return deep*(0.6+1.6*up) + uLight*(0.010 + 0.085*pow(up, 5.0)); }`;
  const BACK_FS = `${HEAD} ${WAVES} ${LIGHT}
  in vec2 vNdc; out vec4 o; uniform vec3 uR, uU, uF; uniform vec2 uTan;
  void main(){
    vec3 d = normalize(uF + vNdc.x*uTan.x*uR + vNdc.y*uTan.y*uU); vec3 col = scatter(d);
    if (d.z > 0.02) {
      float t = -uCam.z/d.z; vec2 p = uCam.xy + t*d.xy; vec2 g = waveGrad(p, uTime);
      float far = 1.0/(1.0 + t*0.06); vec3 n = normalize(vec3(-g*(0.55+0.45*far), 1.0));
      float ci = max(dot(d, n), 0.0), inside = smoothstep(1.03, 0.95, 1.777*(1.0-ci*ci)), att = exp(-t*0.045); // 1.333 squared
      // beyond the window the surface is a mirror of the dark below
      vec3 r = reflect(d, -n), m = scatter(r)*1.4 + uLight*0.012*pow(max(focus(vec3(p, -8.0), 3.0)-0.7, 0.0), 2.0);
      vec3 tr = 1.333*(d - n*ci) + n*sqrt(max(1.0 - 1.777*(1.0-ci*ci), 0.0)); float el = clamp(tr.z, 0.0, 1.0), foc = focus(vec3(p, 0.0), 1.0);
      vec3 sky = uLight*(0.62 + 0.55*pow(1.0-el, 3.0))*(0.55 + 0.42*foc) + uLight*1.3*pow(max(dot(normalize(tr), L), 0.0), 26.0) + vec3(0.012,0.020,0.030);
      vec3 s = mix(m, sky, inside);
      col = mix(col, s, att);
    }
    o = vec4(col, 1.0);
  }`;
  const SHADE = `
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 shade(vec3 P, vec3 N, float open, vec3 albedo, vec3 glow){
    vec3 v = P - uCam; float dist = length(v); vec3 d = v/dist;
    float nl = max(dot(N, L), 0.0); float foc = focus(P, clamp(dist*0.12, 0.0, 3.0));
    float down = exp(P.z*0.035);
    float cl = clear(P, 1.6);
    vec3 key = uLight*(0.18 + 0.92*nl)*(0.30 + 0.75*foc)*down*mix(0.10, 1.0, open)*mix(0.06, 1.0, cl);
    vec3 fill = (vec3(0.010,0.024,0.032) + uLight*0.075)*(0.45+0.55*N.z)*mix(0.25,1.0,open)*mix(0.45, 1.0, cl);
    float rim = pow(1.0 - abs(dot(N, d)), 3.0)*open;
    vec3 c = albedo*(key + fill) + glow + (uLight*0.10 + vec3(0.004,0.012,0.016))*rim*0.55*albedo;
    return mix(scatter(d), c, exp(-dist*0.072));
  }`;
  const COL_VS = `${HEAD}
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aO;
  layout(location=3) in vec4 iA; layout(location=4) in vec4 iB;   // place and radius; turn, seed, growth, what it is
  layout(location=5) in vec2 iC;                                  // how far the bone is worn; the brightness of its life
  uniform mat4 uVP; uniform float uOrtho; uniform float uCount;
  out vec3 vP, vN, vL; out float vO; flat out vec4 vB; flat out vec2 vC; flat out float vOrd;
  void main(){
    float c = cos(iB.x), s = sin(iB.x); vec3 p = aP; float worn = iC.x;
    vec3 sc = vec3(iA.w*mix(1.0, 1.12, worn), iA.w*mix(1.0, 1.12, worn), iA.w*mix(1.0, 0.09, worn))*iB.z;
    p *= sc; vec3 n = normalize(aN/max(sc, vec3(1e-4)));
    p = vec3(c*p.x - s*p.y, s*p.x + c*p.y, p.z); n = vec3(c*n.x - s*n.y, s*n.x + c*n.y, n.z);
    vP = p + iA.xyz; vN = n; vL = aP; vO = aO; vB = iB; vC = iC; vOrd = iC.y;
    if (uOrtho > 0.5) { gl_Position = vec4(vP.xy/${(TILE / 2).toFixed(1)}, uOrtho > 1.5 ? 0.5 - vP.z*0.02 - 0.5 : iC.y/uCount*1.99-0.995, 1.0); return; }
    gl_Position = uVP*vec4(vP, 1.0);
  }`;
  const COL_FS = `${HEAD} ${LIGHT} ${SHADE}
  in vec3 vP, vN, vL; in float vO; flat in vec4 vB; flat in vec2 vC; flat in float vOrd; out vec4 o; uniform float uOrtho;
  void main(){
    if (uOrtho > 1.5) { o = vB.w < 1.5 ? vec4(0.,1.,0.,1.) : vec4(1.,0.,0.,1.); return; }              // the survey: alive or bone
    if (uOrtho > 0.5) { float k = vOrd + 1.0; o = vec4(mod(k,256.)/255., floor(k/256.)/255., 0., 1.); return; } // the count: whose texel is it
    vec3 N = normalize(vN); if (dot(N, vP - uCam) > 0.0) N = -N; float h = vB.y, h2 = fract(h*7.31), h3 = fract(h*13.7);
    float grain = vnoise(vL*vec3(26.,26.,26.) + h*40.0), ridge = 0.5 + 0.5*sin(22.0*vL.x + 9.0*sin(7.0*vL.y + h*30.0) + 14.0*vL.z);
    if (vB.w < 1.5) { // alive
      vec3 a = h < 0.40 ? vec3(0.10,0.34,0.27) : h < 0.62 ? vec3(0.34,0.38,0.12) : h < 0.82 ? vec3(0.36,0.20,0.36) : vec3(0.44,0.26,0.13);
      vec3 g = h < 0.40 ? vec3(0.02,0.42,0.30) : h < 0.62 ? vec3(0.16,0.36,0.06) : h < 0.82 ? vec3(0.22,0.10,0.42) : vec3(0.34,0.14,0.10);
      a *= 0.75 + 0.5*h2; a *= mix(0.62, 1.12, ridge*0.5 + grain*0.5);
      float tip = pow(vO, 3.0);
      o = vec4(shade(vP, N, vO, a, g*vC.y*(0.018 + 0.17*tip)*(0.55 + 0.9*grain)), 1.0);
    } else if (vB.w > 2.5) { // loose stone
      vec3 a = mix(vec3(0.085,0.082,0.074), vec3(0.42,0.40,0.34), vC.y)*(0.55+0.9*h2)*(0.7+0.5*grain);
      o = vec4(shade(vP, normalize(N + (grain-0.5)*0.7), mix(0.35, 1.0, vO), a, vec3(0.0)), 1.0);
    } else { // bone, and what is left of it once it is worn down
      N = normalize(mix(N, vec3(0.,0.,1.), vC.x*0.8));
      vec3 bone = mix(vec3(0.74,0.71,0.63), vec3(0.60,0.60,0.52), h2)*mix(0.72, 1.05, grain*0.6 + ridge*0.4);
      vec3 rub = vec3(0.30,0.28,0.24)*(0.6 + 0.7*grain);
      o = vec4(shade(vP, normalize(N + (grain-0.5)*0.5*vC.x), mix(vO, 0.8, vC.x), mix(bone, rub, vC.x), vec3(0.0)), 1.0);
    }
  }`;
  const GND_VS = `${HEAD}
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; uniform vec2 uOff; out vec3 vP, vN;
  void main(){ vP = aP + vec3(uOff, 0.0); vN = aN; gl_Position = uVP*vec4(vP,1.0); }`;
  const GND_FS = `${HEAD} ${LIGHT} ${SHADE}
  in vec3 vP, vN; out vec4 o; uniform float uPale;
  void main(){ vec3 q = vec3(vP.xy, 0.0); float a = vnoise(q*1.7), b = vnoise(q*7.0+3.0), c = vnoise(q*31.0);
    float e = 0.06; vec3 n = normalize(vN + 0.55*vec3(vnoise(q*5.0+vec3(e*9.,0,0))-vnoise(q*5.0-vec3(e*9.,0,0)), vnoise(q*5.0+vec3(0,e*9.,0))-vnoise(q*5.0-vec3(0,e*9.,0)), 0.0) + 0.25*vec3(b-0.5, c-0.5, 0.0));
    float g1 = vnoise(q*13.0+9.0), g2 = vnoise(q*58.0); n = normalize(n + vec3(g1-0.5, vnoise(q*13.0+21.0)-0.5, 0.0)*0.7 + vec3(g2-0.5, vnoise(q*58.0+5.0)-0.5, 0.0)*0.35);
    vec3 rock = mix(vec3(0.050,0.052,0.050), vec3(0.135,0.128,0.110), a*0.4 + b*0.3 + g1*0.3)*(0.55+0.5*c+0.4*g2);
    vec3 sand = mix(vec3(0.30,0.285,0.24), vec3(0.42,0.40,0.34), b)*(0.8+0.35*c);
    float s = mix(smoothstep(0.62, 0.80, a)*0.55, smoothstep(0.10, 0.55, a*0.6+b*0.4), uPale);
    o = vec4(shade(vP, n, 0.55+0.45*b, mix(rock, sand, s), vec3(0.0)), 1.0); }`;
  const TXT_VS = `${HEAD}
  uniform mat4 uVP; uniform vec3 uO, uX, uY; out vec2 vUv; out vec3 vP;
  void main(){ vec2 c = vec2(gl_VertexID&1, gl_VertexID>>1); vUv = vec2(c.x, 1.0-c.y); vP = uO + (c.x-0.5)*uX + (c.y-0.5)*uY; gl_Position = uVP*vec4(vP,1.0); }`;
  const TXT_FS = `${HEAD} ${LIGHT}
  in vec2 vUv; in vec3 vP; out vec4 o; uniform sampler2D uTex; uniform float uA, uGlow;
  void main(){ float a = texture(uTex, vUv).a*uA*exp(-length(vP-uCam)*0.035); float f = focus(vP, 2.0);
    vec3 c = (vec3(0.80,0.78,0.72)*(1.0 + 0.9*uGlow) + uLight*0.35*f); o = vec4(c*a, a); }`;
  const DOT_VS = `${HEAD}
  uniform mat4 uVP; uniform vec3 uCam; uniform float uTime, uPx, uMany; out float vA;
  float h1(float n){ return fract(sin(n)*43758.5453); }
  void main(){ float i = float(gl_VertexID); vec3 s = vec3(h1(i*1.31+.7), h1(i*2.17+.3), h1(i*3.71+.9))*vec3(18.,18.,14.);
    s += vec3(0.25*sin(uTime*.23+i), 0.25*cos(uTime*.19+i*1.3), -uTime*(0.05+0.09*h1(i*5.3)) ) - vec3(0.,0.,0.);
    vec3 q = mod(s - uCam, vec3(18.,18.,14.)) - vec3(9.,9.,7.); vec3 p = uCam + q; float d = length(q);
    if (p.z > -0.05) { gl_Position = vec4(2.); gl_PointSize = 0.; vA = 0.; return; }
    gl_Position = uVP*vec4(p,1.0); float r = 0.004 + 0.012*pow(h1(i*7.7), 4.0); gl_PointSize = clamp(r*mix(1.0,1.5,uMany)/d*uPx, 1.2, 30.0);
    vA = smoothstep(9.0, 2.0, d)*smoothstep(0.25, 0.8, d)*(0.35+0.65*h1(i*9.1))*mix(1.0, 2.4, uMany); }`;
  const DOT_FS = `${HEAD}
  in float vA; out vec4 o; uniform vec3 uLight;
  void main(){ vec2 q = gl_PointCoord*2.-1.; float r = dot(q,q); if (r>1.) discard; float a = vA*(1.-r)*0.5; o = vec4((vec3(0.10,0.14,0.16)+uLight*0.55)*a, 0.0); }`;
  // the last pass: the light standing in the water between the eye and what it meets
  // the shafts are soft, so they are followed on a coarser picture, a quarter of the points or fewer; it keeps how far each
  // ray went, and the last pass takes from its sixteen neighbours the ones that went as far
  const RAY = `
  uniform vec3 uR, uU, uF; uniform vec2 uTan, uNF; uniform sampler2D uDep; uniform float uSK;
  float h2(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056,0.00583715)))); }
  float ray(vec2 ndc, float depth, out vec3 d){ float z = depth*2.0-1.0, lin = 2.0*uNF.x*uNF.y/(uNF.y+uNF.x - z*(uNF.y-uNF.x));
    vec3 v = uF + ndc.x*uTan.x*uR + ndc.y*uTan.y*uU; float len = length(v); d = v/len; float tmax = min(lin*len, 34.0);
    return d.z > 0.0 ? min(tmax, -uCam.z/d.z) : tmax; }`;
  const SHAFT_FS = `${HEAD} ${LIGHT} ${RAY}
  in vec2 vNdc; out vec4 o; uniform vec2 uClear; uniform float uShaft;
  void main(){ vec3 d; float tmax = ray(vNdc, texture(uDep, vNdc*0.5+0.5).r, d);
    // along the eye's ray the light's pattern moves in a straight line, so each step can be read as a streak, not a point
    float j = h2(gl_FragCoord.xy); vec3 acc = vec3(0.0); const int N = 26; vec2 st = (d.xy - L.xy/L.z*d.z)*tmax/float(N);
    vec2 gx = st/CS, gy = vec2(-st.y, st.x)/max(length(st),1e-4)*0.012;
    for (int i=0;i<N;i++){ float t = (float(i)+0.3+0.4*j)/float(N)*tmax; vec3 p = uCam + d*t; vec2 q = p.xy - L.xy/L.z*p.z;
      float f = textureGrad(uCau, q/CS, gx, gy).r*6.0;
      acc += uLight*pow(max(f-0.55,0.0), 1.6)*exp(-t*uClear.x + p.z*uClear.y)*clear(p, 2.6); }
    float ph = 0.16 + 0.84*pow(max(dot(d, L)*0.5+0.5, 0.0), 3.0);
    o = vec4(acc*tmax/float(N)*0.052*ph*uShaft*uSK, tmax/34.0); }`;
  const END_FS = `${HEAD} ${LIGHT} ${RAY}
  in vec2 vNdc; out vec4 o; uniform sampler2D uCol, uSha;
  void main(){ vec2 uv = vNdc*0.5+0.5; vec3 c = texture(uCol, uv).rgb, d; float far = ray(vNdc, texture(uDep, uv).r, d)/34.0;
    ivec2 n = textureSize(uSha, 0); vec2 g = uv*vec2(n) - 0.5, b = floor(g), f = g - b; vec4 a = vec4(0.0);
    for (int i=0;i<16;i++){ ivec2 k = ivec2(i&3, i>>2) - 1; vec4 s = texelFetch(uSha, clamp(ivec2(b)+k, ivec2(0), n-1), 0); vec2 m = max(2.0 - abs(vec2(k) - f), 0.0);
      a += vec4(s.rgb, 1.0)*(m.x*m.y + 1e-4)/(0.02 + abs(s.a - far)); }
    c += a.rgb/a.a/uSK; float j = h2(gl_FragCoord.xy);
    c = c/(1.0+c*0.42); vec2 e = vNdc; c *= 1.0 - 0.22*dot(e,e)*0.5;
    c = pow(max(c, 0.0), vec3(0.80));
    o = vec4(c + (j-0.5)/255.0*1.6, 1.0); }`;

  window.makeReef = function (gl) {
    function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
      return { p, u }; }
    const P = { cau: prog(FULL_VS, CAU_FS), back: prog(FULL_VS, BACK_FS), col: prog(COL_VS, COL_FS), gnd: prog(GND_VS, GND_FS), txt: prog(TXT_VS, TXT_FS), dot: prog(DOT_VS, DOT_FS), sha: prog(FULL_VS, SHAFT_FS), end: prog(FULL_VS, END_FS) };
    const vao0 = gl.createVertexArray();

    // ---- colonies of the tile, in the order in which they may live: patches first, their edges last ----
    const R = rng(22279), cols = [];
    { const G = 288, ras = new Uint8Array(G * G); let cov = 0;
      const buckets = new Map(), key = (x, y) => (Math.floor(x / 2) + 1000) * 4000 + Math.floor(y / 2);
      for (let tries = 0; tries < 90000 && cov < 0.86 * G * G; tries++) {
        const u = R(), big = tries < 700 ? 1 : 0, r = big ? 0.75 + 0.75 * R() * R() : 0.2 + 0.55 * u * u;
        const x = (R() - 0.5) * TILE, y = (R() - 0.5) * TILE; let bad = false;
        for (let a = -1; a <= 1 && !bad; a++) for (let b = -1; b <= 1 && !bad; b++) for (const c of buckets.get(key(x + a * 2, y + b * 2)) || [])
          if (Math.hypot(c.x - x, c.y - y) < 0.58 * (c.r + r)) { bad = true; break; }
        if (bad) continue;
        const q = R(), kind = r > 0.7 ? (q < 0.40 ? 1 : q < 0.66 ? 0 : q < 0.86 ? 2 : 4) : (q < 0.26 ? 0 : q < 0.50 ? 3 : q < 0.74 ? 2 : q < 0.88 ? 4 : 1);
        const c = { x, y, r: Math.min(r, 1.5), kind, vr: R() < 0.5 ? 0 : 1, rot: R() * TAU, seed: R(), ph: R() * TAU, wear: 0.35 + 0.65 * R() };
        const n = Math.sin(w * 2 * x + 0.9) * Math.sin(w * 2 * y + 2.2) + 0.8 * Math.sin(w * (3 * x - 2 * y) + 0.3) + 0.55 * Math.sin(w * (4 * y + 3 * x) + 1.1);
        c.pri = n * 0.55 + height(x, y) * 0.55 + (R() - 0.5) * 1.1;
        cols.push(c); const k = key(x, y); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(c);
        const gr = c.r * 0.72 / TILE * G, gx = (x / TILE + 0.5) * G, gy = (y / TILE + 0.5) * G;
        for (let j = Math.floor(gy - gr); j <= gy + gr; j++) for (let i = Math.floor(gx - gr); i <= gx + gr; i++) if ((i - gx) ** 2 + (j - gy) ** 2 < gr * gr) { const t = ((j + G) % G) * G + (i + G) % G; if (!ras[t]) { ras[t] = 1; cov++; } }
      }
      cols.sort((a, b) => b.pri - a.pri); cols.forEach((c, i) => { c.ord = i; c.z = FLOOR + height(c.x, c.y) - 0.06 * c.r; });
      cols.slice().sort((a, b) => (a.seed * 97.31) % 1 - (b.seed * 97.31) % 1).forEach((c, i) => { c.lot = (i + 0.5) / cols.length; }); } // lots drawn for which colonies outlived 1983
    const stones = []; for (let i = 0; i < 2600; i++) { const u = R(), x = (R() - 0.5) * TILE, y = (R() - 0.5) * TILE, r = 0.05 + 0.26 * u * u * u; stones.push({ x, y, r, z: FLOOR + height(x, y) - 0.25 * r, rot: R() * TAU, seed: R(), kind: 0, vr: R() < 0.5 ? 0 : 1 }); }
    const N = cols.length;

    // ---- meshes and their instance buffers ----
    const sets = [];
    KINDS.forEach((k, ki) => { for (let v = 0; v < VARIANTS; v++) for (let lod = 0; lod < 2; lod++) {
      const m = FORMS[k](rng(100 + ki * 10 + v), lod), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
      const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 40, 0); gl.vertexAttribDivisor(3, 1);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 40, 16); gl.vertexAttribDivisor(4, 1);
      gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 2, gl.FLOAT, false, 40, 32); gl.vertexAttribDivisor(5, 1);
      sets.push({ vao, ib, n: m.i.length, data: new Float32Array(4000 * 10), k: 0, key: ki * 4 + v * 2 + lod }); } });
    const setOf = (c, lod) => sets[c.kind * 4 + c.vr * 2 + lod];
    const push = (s, a) => { if ((s.k + 1) * 10 > s.data.length) { const d = new Float32Array(s.data.length * 2); d.set(s.data); s.data = d; } s.data.set(a, s.k * 10); s.k++; };
    function drawSets() { for (const s of sets) if (s.k) { gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.ib); gl.bufferData(gl.ARRAY_BUFFER, s.data.subarray(0, s.k * 10), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, s.k); } }

    // the ground
    const gvao = gl.createVertexArray(); let gn = 0;
    { const n = 108, v = [], ix = []; const e = 0.05;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * TILE, y = (j / n - 0.5) * TILE;
        const nn = nrm([-(height(x + e, y) - height(x - e, y)) / (2 * e), -(height(x, y + e) - height(x, y - e)) / (2 * e), 1]); v.push(x, y, FLOOR + height(x, y), nn[0], nn[1], nn[2]); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); }
      gl.bindVertexArray(gvao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gn = ix.length; gl.bindVertexArray(null); }

    // ---- targets ----
    const hdr = !!gl.getExtension('EXT_color_buffer_float'); const CF = hdr ? gl.RGBA16F : gl.RGBA8;
    function tex(w_, h_, ifmt, fmt, type, filt, wrap) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w_, h_, 0, fmt, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; }
    const cauT = tex(512, 512, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT), cauF = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, cauF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cauT, 0);
    { const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) { gl.bindTexture(gl.TEXTURE_2D, cauT); gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } }
    const maxS = Math.min(4, Math.max(...(gl.getInternalformatParameter(gl.RENDERBUFFER, CF, gl.SAMPLES) || [0]), 0));
    let G = null; // where the shafts are followed
    function coarse(w_, h_) { if (G && G.w === w_ && G.h === h_) return G; if (G) { gl.deleteTexture(G.t); gl.deleteFramebuffer(G.f); }
      G = { w: w_, h: h_, t: tex(w_, h_, CF, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, gl.NEAREST, gl.CLAMP_TO_EDGE), f: gl.createFramebuffer() };
      gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.t, 0); return G; }
    let T = null;
    function targets(w_, h_, ms) {
      if (T && T.w === w_ && T.h === h_ && T.ms === ms) return T;
      if (T) { gl.deleteTexture(T.c); gl.deleteTexture(T.d); gl.deleteFramebuffer(T.f); if (T.mf) { gl.deleteFramebuffer(T.mf); gl.deleteRenderbuffer(T.mc); gl.deleteRenderbuffer(T.md); } }
      T = { w: w_, h: h_, ms };
      T.c = tex(w_, h_, CF, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, gl.LINEAR, gl.CLAMP_TO_EDGE); T.d = tex(w_, h_, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST, gl.CLAMP_TO_EDGE);
      T.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, T.d, 0);
      if (ms > 1) { T.mf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.mf); T.mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, CF, w_, h_);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.mc); T.md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.md);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w_, h_); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.md); }
      return T;
    }

    // ---- the floor seen once from straight above: what each colony, in its order, adds to the share covered ----
    const Q = 1024; let sf = null;
    function above(mode, fill) { // mode 1: the lowest order wins the texel; mode 2: what a diver over it would see, alive or bone
      if (!sf) { sf = { t: tex(Q, Q, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, gl.CLAMP_TO_EDGE), d: gl.createRenderbuffer(), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, sf.f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sf.t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, sf.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, Q, Q); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, sf.d); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, sf.f); gl.viewport(0, 0, Q, Q); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const s of sets) s.k = 0;
      for (const c of cols) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = c.x + a * TILE, y = c.y + b * TILE;
        if (Math.abs(x) > TILE / 2 + c.r * 1.2 || Math.abs(y) > TILE / 2 + c.r * 1.2) continue; const g = fill(c); if (g) push(setOf(c, 0), [x, y, c.z, c.r, c.rot, c.seed, g[0], g[1], g[2], mode === 1 ? c.ord : 1]); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cauT);
      gl.useProgram(P.col.p); gl.uniform1i(P.col.u.uCau, 0); gl.uniform1f(P.col.u.uOrtho, mode); gl.uniform1f(P.col.u.uCount, N); drawSets(); gl.bindVertexArray(null);
      const px = new Uint8Array(Q * Q * 4); gl.readPixels(0, 0, Q, Q, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); return px;
    }
    const curve = new Float64Array(N + 1);
    { const px = above(1, () => [1, 0, 0]), add = new Uint32Array(N + 1); for (let i = 0; i < px.length; i += 4) { const k = px[i] + 256 * px[i + 1]; if (k) add[k]++; }
      for (let k = 1; k <= N; k++) curve[k] = curve[k - 1] + add[k] / (Q * Q); }
    const upTo = (share) => { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; if (curve[m] >= share) b = m; else a = m + 1; } const f = a > 0 && curve[a] > curve[a - 1] ? (share - curve[a - 1]) / (curve[a] - curve[a - 1]) : 0; return a > 0 ? a - 1 + f : 0; };

    // what a colony is, given the state of the floor
    const SMOOTH = 5;
    function life(c, F) { // -> [growth, state, wear, glow] or null; state 0 alive, 1 alive within the interval, 2 bone
      if (F.kind === 'sector') { const g = Math.max(0, Math.min(1, (F.k - c.ord) / SMOOTH + 0.5));
        if (c.ord < F.kLo) return g > 0.02 ? [g, 0, 0, 1] : null;
        if (g > 0.02) return [g, 1, 0, F.shim ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(F.time * 1.3 + c.ph)) : 1];
        return null; }
      if (F.kind === 'darwin' && F.live > 0) { if (c.ord < F.k) return [1, 0, 0, 1]; return [0.9, 2, 0.12 + 0.35 * c.wear, 0]; }
      // the Galapagos: every colony stands; 1 to 5 % of them live, the rest are bone, and the bone wears down
      const q = c.lot; if (q < F.lo) return [1, 0, 0, 1]; if (q < F.hi) return [1, 1, 0, F.shim ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(F.time * 1.3 + c.ph)) : 1];
      return [1, 2, Math.max(0, Math.min(1, F.worn / c.wear)), 0];
    }
    let kNow = -1;
    function floorState(p) { // turns the shares asked for into colonies; a share moves over a second, not at once
      const F = { kind: p.kind, shim: p.shim, time: p.time, worn: p.worn || 0, lo: p.lo, hi: p.hi, live: p.live || 0 };
      if (p.kind === 'sector') { const k = upTo(p.cover); if (kNow < 0 || p.snap) kNow = k; else kNow += (k - kNow) * Math.min(1, p.dt * 2.2); F.k = kNow; F.kLo = Math.min(kNow, upTo(p.lo)); }
      else { kNow = -1; if (p.kind === 'darwin') F.k = upTo(F.live); }
      return F;
    }
    function survey(p) { const F = floorState({ ...p, snap: true, shim: false, dt: 0 }); const px = above(2, (c) => life(c, F)); let a = 0, b = 0; for (let i = 0; i < px.length; i += 4) { if (px[i + 1] > 128) a++; else if (px[i] > 128) b++; }
      let na = 0, nb = 0; for (const c of cols) { const g = life(c, F); if (g) { if (g[1] < 1.5) na++; else nb++; } } return { alive: a / (Q * Q), bone: b / (Q * Q), n_alive: na, n_bone: nb, texels: Q * Q }; }

    // ---- the calls: lines of type that fall through the water ----
    const texts = new Map();
    function textOf(c, tall) { // the sentence, whose it is and when; on a narrow window the sheet is taller. The words that name a time are the brightest
      const key = c.id + (tall ? 't' : ''); if (texts.has(key)) return texts.get(key);
      const TW = 1024, TH = tall ? 896 : 512, cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const x = cv.getContext('2d');
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const whole = '“' + c.text + '”', from = c.term ? whole.indexOf(c.term.words) : -1, to = from < 0 ? -1 : from + c.term.words.length;
      let size = tall ? 92 : 62, lines; const face = (z) => `italic ${z}px Georgia, 'Times New Roman', serif`;
      const wrap = () => { x.font = face(size); lines = []; let l = [], n = 0; for (const wd of whole.split(' ')) { const t = l.concat([[wd, n]]); if (x.measureText(t.map((q) => q[0]).join(' ')).width > 980 && l.length) { lines.push(l); l = [[wd, n]]; } else l = t; n += wd.length + 1; } lines.push(l); };
      wrap(); while (lines.length > (tall ? 6 : 4) || Math.max(...lines.map((l) => x.measureText(l.map((q) => q[0]).join(' ')).width)) > 1000) { size -= 3; wrap(); }
      const sm = tall ? 38 : 28; x.font = `${sm}px ui-monospace, Menlo, monospace`; const parts = []; { let l = ''; for (const wd of c.line.split(' ')) { const t = l ? l + ' ' + wd : wd; if (x.measureText(t).width > 980 && l) { parts.push(l); l = wd; } else l = t; } parts.push(l); }
      const lh = size * 1.2, sh_ = sm * 1.25, foot = Math.min(parts.length, 3) * sh_ + sm * 0.7, y0 = (TH - lines.length * lh - foot) / 2 + size * 0.86;
      x.font = face(size); const sp = x.measureText(' ').width;
      lines.forEach((l, i) => { let u = (TW - x.measureText(l.map((q) => q[0]).join(' ')).width) / 2; for (const [wd, n] of l) { x.globalAlpha = from < 0 || (n + wd.length > from && n < to) ? 1 : 0.74; x.fillText(wd, u, y0 + i * lh); u += x.measureText(wd).width + sp; } });
      x.font = `${sm}px ui-monospace, Menlo, monospace`; x.textAlign = 'center'; x.globalAlpha = 0.78; parts.slice(0, 3).forEach((p, i) => x.fillText(p, TW / 2, y0 + (lines.length - 1) * lh + sm * 1.9 + i * sh_));
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      { const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
      // what it throws on the reef: the same words, heavier and without a name
      let sh_t = null; if (c.term) { x.clearRect(0, 0, TW, TH); x.globalAlpha = 1; x.textAlign = 'left'; x.font = face(size); x.strokeStyle = '#fff'; x.lineWidth = size * 0.13; x.lineJoin = 'round';
        lines.forEach((l, i) => { const w_ = l.map((q) => q[0]).join(' '), u = (TW - x.measureText(w_).width) / 2; x.strokeText(w_, u, y0 + i * lh); x.fillText(w_, u, y0 + i * lh); });
        sh_t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sh_t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      const r = { t, sh: sh_t, ratio: TH / TW }; texts.set(key, r); return r;
    }

    // ---- where the lines are. Eight have come down and lie in a ring around the mound, each to be read from outside; a
    // line that falls takes the free place nearest to the eye. Two name a time, and hang as high as that time is far ----
    const RING = 4.35, SLOTS = 8, LEAN = 30 * Math.PI / 180, slot = new Map(); let base = null;
    const spin = (a) => a - TAU * Math.round(a / TAU);
    function landing(c, yaw) {
      if (base === null) base = yaw;
      if (!slot.has(c.id)) { const free = []; for (let j = 0; j < SLOTS; j++) if (![...slot.values()].includes(j)) free.push(j);
        const want = c.last && c.p < 1 ? yaw + 0.12 : base + (slot.size * 3 % SLOTS) / SLOTS * TAU;
        free.sort((a, b) => Math.abs(spin(base + a / SLOTS * TAU - want)) - Math.abs(spin(base + b / SLOTS * TAU - want))); slot.set(c.id, free[0]); }
      const a = base + slot.get(c.id) / SLOTS * TAU, x = -Math.sin(a) * RING, y = -Math.cos(a) * RING; // the eye looks along a, from outside in
      return { at: [x, y, FLOOR + height(x, y) + 0.8], yaw: a };
    }
    // a line that names a time: its foot comes down at the pace of the earliest year it names, its head at that of the latest
    function hanging(c, floor, yaw) {
      if (base === null) base = yaw;
      let x, y; if (floor) [x, y] = c.term.n ? [Math.sin(base + 1.3) * 7, Math.cos(base + 1.3) * 7] : [-1.3 * Math.cos(base), 1.3 * Math.sin(base)];
      else { const a = base + (c.term.n ? 1.0 : -0.1); [x, y] = [Math.sin(a) * 7.5, Math.cos(a) * 7.5]; }
      const zf = floor ? FLOOR + height(x, y) + 0.3 : FLOOR, foot = Math.min(1, c.el / c.term.lo), head = Math.min(1, c.el / c.term.hi);
      const full = -zf * (1 - c.term.lo / c.term.hi) / Math.cos(LEAN), h = -zf * (foot - head), len = c.el < c.term.lo ? h / Math.cos(LEAN) : full;
      const lean = c.el < c.term.lo ? LEAN : Math.min(1.13, Math.acos(Math.max(0, Math.min(1, h / full)))); // once the foot stands, the sheet lies down over it
      return { at: [x, y, zf * (foot + head) / 2], len: Math.max(len, 0.25), lean, foot: -zf * (1 - foot), head: -zf * (1 - head), depth: -zf };
    }
    const lines = []; // as last drawn: for the hand that touches one and for the eye that goes to read it

    // ---- the sheets of type for this frame, far to near ----
    function place(p) {
      const { W, H, B, cam, time } = p, hasFloor = p.kind !== 'none', tall = W < H, tx = p.tanX0, vis = 2 * tx, out = []; lines.length = 0;
      const eye = p.eye0, F = p.B0; // the eye that goes round the mound; the one that stoops to read moves nothing
      for (const c of p.calls) {
        let O, X, Y, A, hung = false, size; const { t: tex_, sh: cast, ratio } = textOf(c, tall), q = c.p; // q: 0 at the surface, 1 come to its place
        const wide = Math.min(tall ? 6.4 : 8.6, (tall ? 0.74 : 0.92) * vis * 5.6), aside = tall ? -0.06 * vis * 5.6 : 0; // on a phone the depth bar takes the right edge
        const from = [eye[0] + F.f[0] * 5.6 * Math.max(0.6, Math.hypot(F.f[0], F.f[1])) + aside * F.r[0], eye[1] + F.f[1] * 5.6 + aside * F.r[1], -0.3], read = c.read || 0;
        if (c.term) { // it does not come down with the others
          const S = hanging(c, hasFloor, p.yaw), m = smooth(0.42, 1, q), sway = 1 - m, a = p.yaw + 0.05 * Math.sin(time * 0.23 + c.k), fy = [Math.sin(a), Math.cos(a)], lean = S.lean * m;
          const w0 = S.len / ratio, w1 = tall ? Math.min(w0, 6.6) : w0; size = wide + (w1 - wide) * m; hung = true;
          const z0 = -0.3 - 5.2 * Math.min(1, q / 0.5); // first it falls like any other, then the water holds it
          O = [from[0] + (S.at[0] - from[0]) * m, from[1] + (S.at[1] - from[1]) * m, z0 + (S.at[2] + 0.05 * Math.sin(time * 0.4 + c.k) - z0) * m];
          X = [fy[1] * size, -fy[0] * size, 0.03 * size * Math.sin(time * 0.5 + c.k)]; const l = size * ratio * (tall && w1 < w0 ? 1 + (w0 / w1 - 1) * m : 1); Y = [Math.sin(lean) * fy[0] * l, Math.sin(lean) * fy[1] * l, Math.cos(lean) * l];
          A = Math.min(1, q * 8) * 0.96; out.push({ id: c.id, k: c.k, O, X, Y, A, tex: tex_, cast, hung, size, read, shade: 0.92 * smooth(0.55, 1, q), foot: S.foot, head: S.head, depth: S.depth, yaw: p.yaw }); void sway; continue;
        }
        if (hasFloor) {
          const S1 = landing(c, p.yaw), go = Math.min(1, q / 0.86), lay = smooth(0.80, 1, q), sway = (1 - go);
          const m = smooth(tall ? 0.62 : 0.4, 1, go), z = from[2] + (S1.at[2] + 0.9 * (1 - lay) - from[2]) * go;
          O = [from[0] + (S1.at[0] - from[0]) * m + 0.04 * wide * Math.sin(time * 0.9) * sway, from[1] + (S1.at[1] - from[1]) * m, z];
          size = wide + ((tall ? 2.7 : 3.5) - wide) * lay; const fy = [Math.sin(S1.yaw), Math.cos(S1.yaw)], til = lay * 1.12;
          const bx = [F.r[0], F.r[1], 0.05 * Math.sin(time * 0.8) * sway], lx = [fy[1], -fy[0], 0];
          const mx = nrm([bx[0] + (lx[0] - bx[0]) * lay, bx[1] + (lx[1] - bx[1]) * lay, bx[2] * (1 - lay)]);
          const my = nrm([Math.sin(til) * (F.f[0] + (fy[0] - F.f[0]) * lay), Math.sin(til) * (F.f[1] + (fy[1] - F.f[1]) * lay), Math.cos(til)]), l = size * ratio;
          X = [mx[0] * size, mx[1] * size, mx[2] * size]; Y = [my[0] * l, my[1] * l, my[2] * l];
          A = Math.min(1, q * 8) * (1 - 0.22 * lay * (1 - read)) * (c.last || read ? 1 : 0.8);
          out.push({ id: c.id, k: c.k, O, X, Y, A, tex: tex_, hung, size, read, yaw: S1.yaw }); continue;
        }
        // no floor: it goes on falling, past the eye and out of sight
        if (!c.last || c.t > 26) continue; const z = -0.3 - c.t * Math.max(1.2, -eye[2] / 7.5); size = wide;
        O = [from[0] + 0.035 * wide * Math.sin(time * 0.9), from[1], z]; X = [F.r[0] * wide, F.r[1] * wide, F.r[2] * wide]; Y = [F.u[0] * wide * ratio, F.u[1] * wide * ratio, F.u[2] * wide * ratio];
        A = Math.min(1, c.t) * smooth(26, 17, c.t); out.push({ id: c.id, k: c.k, O, X, Y, A, tex: tex_, hung, size, read, passing: true });
      }
      const m = Math.max(0, ...out.map((q) => q.read)); for (const q of out) q.A *= 1 - 0.8 * (m - q.read); // the others stand back while one is read
      const d = (q) => Math.hypot(q.O[0] - cam[0], q.O[1] - cam[1], q.O[2] - cam[2]); out.sort((a, b) => d(b) - d(a)); lines.push(...out); return out;
    }

    // ---- one frame ----
    function draw(p) {
      const { W, H, B, cam, tanX, tanY, light, time } = p, rs = p.scale, tw = Math.max(16, Math.round(W * rs)), th = Math.max(16, Math.round(H * rs));
      const t = targets(tw, th, rs >= 0.8 ? maxS : 0), hasFloor = p.kind !== 'none';
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.blendEquation(gl.FUNC_ADD);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cauF); gl.viewport(0, 0, 512, 512); gl.useProgram(P.cau.p); gl.uniform1f(P.cau.u.uTime, time); gl.bindVertexArray(vao0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cauT); gl.generateMipmap(gl.TEXTURE_2D);
      const near = 0.12, far = 70, vp = p.viewProj(cam, B, tanY, tanX / tanY, near, far), sheets = place(p), hung = sheets.filter((q) => q.hung).slice(0, 2);
      hung.forEach((q, i) => { gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, q.cast); }); for (let i = hung.length; i < 2; i++) { gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, cauT); } gl.activeTexture(gl.TEXTURE0);
      const v2 = (k) => new Float32Array([0, 1].flatMap((i) => (hung[i] ? hung[i][k] : [1, 1, 1]))), sO = v2('O'), sX = v2('X'), sY = v2('Y'), sA = [0, 1].map((i) => (hung[i] && !p.bare ? hung[i].shade : 0)); // bare: without the shadows, for the check
     
      const common = (g) => { gl.useProgram(g.p); if (g.u.uVP) gl.uniformMatrix4fv(g.u.uVP, false, vp); if (g.u.uLight) gl.uniform3fv(g.u.uLight, light); if (g.u.uCam) gl.uniform3fv(g.u.uCam, cam); if (g.u.uTime) gl.uniform1f(g.u.uTime, time); if (g.u.uCau) gl.uniform1i(g.u.uCau, 0);
        if (g.u.uSA) { gl.uniform1i(g.u.uS0, 3); gl.uniform1i(g.u.uS1, 4); gl.uniform3fv(g.u.uSO, sO); gl.uniform3fv(g.u.uSX, sX); gl.uniform3fv(g.u.uSY, sY); gl.uniform2f(g.u.uSA, sA[0], sA[1]); }
        if (g.u.uR) { gl.uniform3fv(g.u.uR, B.r); gl.uniform3fv(g.u.uU, B.u); gl.uniform3fv(g.u.uF, B.f); gl.uniform2f(g.u.uTan, tanX, tanY); } };
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.mf || t.f); gl.viewport(0, 0, tw, th); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      common(P.back); gl.bindVertexArray(vao0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      const F = hasFloor ? floorState(p) : null; if (!hasFloor) kNow = -1;
      if (hasFloor) {
        common(P.gnd); gl.uniform1f(P.gnd.u.uPale, p.pale || 0); gl.bindVertexArray(gvao);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { gl.uniform2f(P.gnd.u.uOff, a * TILE, b * TILE); gl.drawElements(gl.TRIANGLES, gn, gl.UNSIGNED_SHORT, 0); }
        for (const s of sets) s.k = 0;
        const fx = B.f, vr = Math.hypot(tanX, tanY), cosv = 1 / Math.hypot(1, vr);
        for (const c of cols) { const g = life(c, F); if (!g) continue;
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = c.x + a * TILE, y = c.y + b * TILE, dx = x - cam[0], dy = y - cam[1], dz = c.z - cam[2], d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > 30 * 30) continue; const d = Math.sqrt(d2); if (d < c.r + 0.9) continue; // nothing grows into the eye
            if (d > 3 && dx * fx[0] + dy * fx[1] + dz * fx[2] < d * cosv - c.r * 2) continue;
            push(setOf(c, d > 10.5 ? 1 : 0), [x, y, c.z, c.r, c.rot, c.seed, g[0], g[1], g[2], g[3]]); } }
        for (const c of stones) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = c.x + a * TILE, y = c.y + b * TILE, dx = x - cam[0], dy = y - cam[1], dz = c.z - cam[2], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > 240 || d2 < 1) continue; const d = Math.sqrt(d2); if (d > 3 && dx * fx[0] + dy * fx[1] + dz * fx[2] < d * cosv - 0.5) continue; push(setOf(c, 1), [x, y, c.z, c.r, c.rot, c.seed, 1, 3, 0, p.pale || 0]); }
        common(P.col); gl.uniform1f(P.col.u.uOrtho, 0); gl.uniform1f(P.col.u.uCount, N); drawSets();
      }
      // particles, then the calls
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      common(P.dot); gl.uniform1f(P.dot.u.uPx, th / tanY); gl.uniform1f(P.dot.u.uMany, hasFloor ? 0 : 1); gl.bindVertexArray(vao0); gl.drawArrays(gl.POINTS, 0, hasFloor ? 1500 : 3600);
      common(P.txt); gl.uniform1i(P.txt.u.uTex, 1); gl.bindVertexArray(vao0);
      for (const q of sheets) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.uniform3fv(P.txt.u.uO, q.O); gl.uniform3fv(P.txt.u.uX, q.X); gl.uniform3fv(P.txt.u.uY, q.Y); gl.uniform1f(P.txt.u.uGlow, q.hung ? 0.45 + 0.55 * q.read : q.read);
        gl.uniform1f(P.txt.u.uA, q.A); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        const through = q.hung ? 0 : 0.22 + 0.7 * q.read; if (through) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(P.txt.u.uA, q.A * through); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); } }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cauT);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      if (t.mf) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.f); gl.blitFramebuffer(0, 0, tw, th, 0, 0, tw, th, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
      const cs = Math.min(0.5, rs), sm = coarse(Math.max(16, Math.round(W * cs)), Math.max(16, Math.round(H * cs)));
      const pass = (g, to, w_, h_, unit, name, map) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w_, h_); common(g); gl.uniform2f(g.u.uNF, near, far); gl.uniform1f(g.u.uSK, hdr ? 1 : 0.25); gl.uniform1i(g.u.uDep, 2);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t.d); if (name) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(g.u[name], unit); } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cauT); };
      gl.bindVertexArray(vao0);
      pass(P.sha, sm.f, sm.w, sm.h); gl.uniform1f(P.sha.u.uShaft, hasFloor ? 1 : 3.4); gl.uniform2f(P.sha.u.uClear, hasFloor ? 0.075 : 0.045, hasFloor ? 0.05 : 0.034); gl.drawArrays(gl.TRIANGLES, 0, 3); // where nothing is met the light is followed further
      pass(P.end, null, W, H, 1, 'uCol', t.c); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, sm.t); gl.uniform1i(P.end.u.uSha, 5); gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (const k of [5, 2, 1]) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, null); } gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
    }
    return { draw, place, lines, survey, n: N, curve, TILE, FLOOR, samples: maxS, hdr };
  };
})();
