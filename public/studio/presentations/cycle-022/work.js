// SKIN DEEP — the Studio, cycle 022 (step 2 of the programme on tipping points). Own code, WebGL2, no library.
// Every reef pixel of the satellite record at its place on the planet; the record's years light it where the sea's
// skin above held bleaching-level heat stress; a descent from orbit to the 5 km cell and through the surface to where
// the coral is, which the record does not reach. Apache-2.0.
(function () {
  'use strict';
  const S = window.SKIN, P = window.PIX107;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), cv = $('gl');
  const N = P.n, Y0 = 1986, Y1 = 2026, YEARS = Y1 - Y0 + 1;
  const R_KM = 6371.0, CELL_KM = 0.05 * Math.PI / 180 * R_KM; // 5.56 km north-south
  const DEG = Math.PI / 180;

  // ---------- the record, decoded once ----------
  const states = []; // per year: Uint8Array(N), 1 = at bleaching level that year
  for (let y = Y0; y <= Y1; y++) {
    const raw = atob(P.bits[String(y)]), a = new Uint8Array(N);
    for (let i = 0; i < N; i++) a[i] = (raw.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    states.push(a);
  }
  const first = Int16Array.from(P.first);
  const index = new Map();
  for (let i = 0; i < N; i++) index.set(P.row[i] * 7200 + P.col[i], i);
  const latOf = (row) => 89.975 - 0.05 * row, lonOf = (col) => -179.975 + 0.05 * col;

  // the count the page prints is counted here again from the bitsets, never typed
  const hitOf = (y) => { const a = states[y - Y0]; let h = 0; for (let i = 0; i < N; i++) h += a[i]; return h; };
  const HIT = {}; for (let y = Y0; y <= Y1; y++) HIT[y] = hitOf(y);
  const EVER = {}; { const seen = new Uint8Array(N); let c = 0;
    for (let y = Y0; y <= 2025; y++) { const a = states[y - Y0]; for (let i = 0; i < N; i++) if (a[i] && !seen[i]) { seen[i] = 1; c++; } EVER[y] = c; } }

  // ---------- what lies below (state 2) ----------
  const BL = S.below, floorOf = new Map(); // cell index -> sector record, or 'gal'
  for (const sec of BL.sectors) for (const i of sec.cells) floorOf.set(i, sec);
  const GA = BL.galapagos, NORTH = new Set(GA.north);
  for (const i of GA.cells) floorOf.set(i, 'gal');
  for (const i of GA.darwin) floorOf.set(i, 'darwin');
  // the count of a sector for the clock's year: AIMS's report year; the newest, 2027, holds the surveys since
  // September 2026 and is shown in the last weeks of the clock
  function countOf(sec, yf) {
    let y = Math.floor(yf); if (yf >= 2026.85 && sec.years.includes(2027)) y = 2027;
    const k = sec.years.indexOf(y);
    if (k >= 0) return { y, c: sec.cover[k], lo: sec.ci[k][0], hi: sec.ci[k][1], stale: false };
    let j = -1; for (let m = 0; m < sec.years.length; m++) if (sec.years[m] < y) j = m;
    return j < 0 ? null : { y: sec.years[j], c: sec.cover[j], lo: sec.ci[j][0], hi: sec.ci[j][1], stale: true, asked: y };
  }
  const CALLS = BL.calls.map((c, k) => { const [Y, M, D] = c.said.split('-').map(Number);
    if (c.precision === 'year') return { ...c, k, at: Y + 0.5, day: String(Y), line: c.who + ', ' + Y }; // no day is known: it falls at midyear
    const day = new Date(c.said + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const doy = (Date.UTC(Y, M - 1, D) - Date.UTC(Y, 0, 1)) / 864e5, len = (Date.UTC(Y + 1, 0, 1) - Date.UTC(Y, 0, 1)) / 864e5;
    return { ...c, k, at: Y + doy / len, day, line: c.who + ', ' + day }; });
  { let n = 0; for (const c of CALLS) if (c.term) c.term = { ...c.term, n: n++ }; } // two of the ten name a time
  // where the sentences stand is read off the clock; once the record has run out, off the visitor's own calendar
  const realNow = () => { if (st.today) return st.today; const d = new Date(), Y = d.getUTCFullYear(); return Y + (d.getTime() - Date.UTC(Y, 0, 1)) / (Date.UTC(Y + 1, 0, 1) - Date.UTC(Y, 0, 1)); };
  const ended = () => st.yearF >= Y1 + 0.998, nowOf = () => (ended() && realNow() > 2026.9 ? realNow() : st.yearF);

  // ---------- GL ----------
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) { stage.classList.add('nogl'); return; }

  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u }; }

  const FULL_VS = `#version 300 es
  out vec2 vNdc; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vNdc = p*2.0-1.0; gl_Position = vec4(vNdc,0.,1.); }`;

  const COMMON = `
  precision highp float;
  uniform vec2 uRes; uniform vec3 uR, uU, uF; uniform float uTan; uniform float uTime; uniform float uFade;
  vec3 rayDir(vec2 ndc){ return normalize(uF + ndc.x*uTan*(uRes.x/uRes.y)*uR + ndc.y*uTan*uU); }
  float hash(vec3 p){ p = fract(p*0.3183099+vec3(.1,.2,.3)); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  vec3 tone(vec3 c){ return c/(1.0+c*0.35); }
  `;

  // the planet at night, drawn analytically: a ray meets a sphere of radius 1
  const GLOBE_FS = `#version 300 es
  ${COMMON}
  in vec2 vNdc; out vec4 o; uniform vec3 uCam; uniform sampler2D uLand; uniform vec3 uMoon;
  void main(){
    vec3 d = rayDir(vNdc); float b = dot(uCam,d), c = dot(uCam,uCam)-1.0, disc = b*b-c;
    vec3 col; float dmin = sqrt(max(c - b*b + 1.0, 0.0));
    if (disc > 0.0 && -b - sqrt(disc) > 0.0) {
      vec3 p = uCam + (-b - sqrt(disc))*d; vec3 n = normalize(p);
      float lat = asin(clamp(n.y,-1.,1.)), lon = atan(n.x, n.z);
      vec2 uv = vec2(lon/6.2831853+0.5, 0.5-lat/3.1415927);
      float land = texture(uLand, uv).r;
      float l = max(dot(n,uMoon),0.0);
      vec3 sea = vec3(0.010,0.020,0.038) + vec3(0.02,0.035,0.06)*l;
      vec3 h = normalize(uMoon - d); sea += vec3(0.10,0.12,0.16)*pow(max(dot(n,h),0.),90.)*l;
      vec3 gr = vec3(0.040,0.040,0.044) + vec3(0.06,0.06,0.065)*l;
      float coast = smoothstep(0.15,0.5,land)*(1.0-smoothstep(0.5,0.85,land));
      col = mix(sea, gr, smoothstep(0.35,0.65,land)) + vec3(0.05,0.07,0.09)*coast;
      float rim = pow(1.0 - max(dot(n,-d),0.0), 3.0);
      col += vec3(0.05,0.10,0.18)*rim;
    } else {
      float g = exp(-max(dmin-1.0,0.0)*38.0);
      col = vec3(0.04,0.09,0.17)*g*0.9;
      vec3 q = floor(d*420.0); float s = hash(q); col += vec3(0.45,0.5,0.6)*step(0.9985,s)*(0.3+0.7*hash(q+3.1));
    }
    o = vec4(tone(col), uFade);
  }`;

  // every reef pixel of the record, at its place
  const PTS_VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aRC; layout(location=1) in float aState;
  uniform mat4 uVP; uniform vec3 uCam; uniform float uPx; uniform float uEnv; uniform float uFade; uniform float uHalo; uniform float uThin;
  out vec3 vCol; out float vA; out float vHalo;
  void main(){
    float lat = radians(89.975 - 0.05*aRC.x), lon = radians(-179.975 + 0.05*aRC.y);
    vec3 n = vec3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon));
    vec3 p = n*1.0003; vec3 tc = uCam - p; float dist = length(tc);
    if (dot(n, tc/dist) < 0.02) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
    gl_Position = uVP*vec4(p,1.0);
    float sz = 0.000873/dist*uPx; float s = max(sz, 1.7);
    // 0 not yet reached; 1 reached in an earlier year; 2 at bleaching level this year
    if (aState > 1.5) { vCol = mix(vec3(0.85,0.22,0.05), vec3(1.0,0.62,0.25), uEnv)*(0.55+0.5*uEnv); s *= 1.0+0.6*uEnv; }
    else if (aState > 0.5) vCol = vec3(0.30,0.085,0.04);
    else vCol = vec3(0.16,0.30,0.38);
    vA = clamp(sz/1.7, 0.45, 1.0)*uFade;
    vHalo = uHalo;
    if (uHalo > 0.5) { // the heat of a year, spread as light around the cells that bear it
      if (aState < 1.5) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; return; }
      vCol = vec3(1.0,0.38,0.10)*(0.03+0.085*uEnv)*mix(0.55, 1.0, uThin); vA = uFade; gl_PointSize = min(max(sz,1.7)*mix(3.2, 7.0, uThin), 140.0); return;
    }
    gl_PointSize = min(s, 96.0);
  }`;
  const PTS_FS = `#version 300 es
  precision highp float; in vec3 vCol; in float vA; in float vHalo; out vec4 o;
  void main(){ vec2 q = gl_PointCoord*2.0-1.0; float r = dot(q,q); if (r>1.0) discard;
    if (vHalo > 0.5) { o = vec4(vCol*vA*exp(-r*3.5)*(1.0-r), 1.0); return; }
    o = vec4(vCol*vA*(1.0-r*0.6), 1.0); }`;

  // the sea's skin around one reef cell, from above and from below
  const SKIN_FS = `#version 300 es
  ${COMMON}
  in vec2 vNdc; out vec4 o;
  uniform vec3 uCam;            // km, east/north/up, the target cell's centre at the origin
  uniform sampler2D uCells;     // 257 x 257 cells around the target: 0 sea, 1 reef not yet reached, 2 reached before, 3 this year
  uniform sampler2D uLand; uniform vec2 uLL0; uniform float uCos0; uniform float uCellKm;
  uniform float uEnv; uniform vec3 uMoon; uniform float uWave;
  float cellAt(vec2 p, out vec2 f){
    vec2 c = vec2(p.x/(uCellKm*uCos0), -p.y/uCellKm);
    f = fract(c+0.5);
    vec2 uv = (floor(c+0.5)+128.5)/257.0;
    if (any(lessThan(uv,vec2(0.0))) || any(greaterThan(uv,vec2(1.0)))) return 0.0;
    return floor(texture(uCells, uv).r*255.0+0.5);
  }
  vec3 cellLight(float s){
    if (s > 2.5) return mix(vec3(0.80,0.20,0.04), vec3(1.0,0.58,0.22), uEnv)*(0.45+0.45*uEnv);
    if (s > 1.5) return vec3(0.22,0.06,0.025);
    if (s > 0.5) return vec3(0.10,0.19,0.24);
    return vec3(0.0);
  }
  // fourteen trains of waves, each as steep as the last and shorter; the ones too fine for the eye's distance go into the glitter
  vec2 waves(vec2 m, float foot, out float rough){ vec2 g = vec2(0.0); float k = 0.30; rough = 0.0;
    for (int i=0;i<14;i++){ float a = 0.9 + 1.15*sin(float(i)*2.4+0.6), seen = smoothstep(1.6, 0.35, k*foot); vec2 d = vec2(cos(a), sin(a));
      g += d*0.062*cos(dot(d,m)*k + uTime*sqrt(9.8*k) + float(i)*4.1)*seen; rough += 1.0-seen; k *= 1.47; }
    rough /= 14.0; return g; }
  vec3 nightSky(vec3 d){
    float up = max(d.z, 0.0);
    vec3 c = mix(vec3(0.030,0.045,0.07), vec3(0.006,0.010,0.022), pow(up,0.45));
    c += vec3(0.5,0.52,0.55)*pow(max(dot(d,uMoon),0.),900.)*3.0;
    return c;
  }
  vec3 skyIn(vec3 r, float rough){ float up = max(r.z, 0.0), e = mix(700.0, 26.0, rough); // the same sky, seen in water whose finest waves have run together
    return mix(vec3(0.030,0.045,0.07), vec3(0.006,0.010,0.022), pow(up,0.45)) + vec3(0.5,0.52,0.55)*pow(max(dot(r,uMoon),0.), e)*mix(3.0, 0.22, sqrt(rough)); }
  void main(){
    vec3 d = rayDir(vNdc); vec3 col;
    {
      if (d.z >= -1e-4) { col = nightSky(d); }
      else {
        float t = -uCam.z/d.z; vec3 p = uCam + t*d;
        vec2 f; float s = cellAt(p.xy, f);
        float lat = uLL0.x + p.y/111.195, lon = uLL0.y + p.x/(111.195*uCos0);
        float land = texture(uLand, vec2(lon/360.0+0.5, 0.5-lat/180.0)).r;
        vec3 n = vec3(0.,0.,1.);
        float wa = uWave, rough = 1.0; if (wa > 0.0) { float fp = t*1000.0*2.0*uTan/uRes.y/max(sqrt(-d.z), 0.12); n = normalize(vec3(-waves(p.xy*1000.0, fp, rough)*wa, 1.0)); }
        vec3 r = reflect(d, n);
        float fres = 0.02 + 0.98*pow(1.0 - max(dot(-d,n),0.0), 5.0);
        r.z = abs(r.z); vec3 sea = vec3(0.008,0.018,0.032) + skyIn(r, rough)*fres*1.4 + vec3(0.5,0.52,0.55)*pow(max(dot(r,uMoon),0.), mix(700.0, 26.0, rough))*0.05;
        // the grid the satellite reads covers the whole sea; a reef cell is lit by what the record holds for it
        float edge = smoothstep(0.0,0.05,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)));
        float px = length(fwidth(p.xy))/uCellKm;
        float grid = (1.0-edge)*(1.0-smoothstep(0.02,0.25,px));
        sea += vec3(0.03,0.05,0.07)*grid;
        vec3 lit = cellLight(s)*mix(0.35, 1.0, edge);
        if (wa > 0.0) { float sh = 0.5 + 0.5*dot(n.xy, normalize(vec2(0.6,0.8)))*5.0; lit *= mix(1.0, clamp(0.45 + 0.75*sh, 0.12, 1.9), wa); }
        col = sea + lit*(1.0-0.5*fres);
        if (s < 0.5) col = mix(col, vec3(0.03,0.031,0.034), smoothstep(0.35,0.65,land));
        float fog = 1.0 - exp(-t/(max(uCam.z,0.01)*14.0 + 8.0));
        col = mix(col, nightSky(vec3(d.xy,0.02)), fog);
      }
    }
    o = vec4(tone(col), uFade);
  }`;

  const globe = prog(FULL_VS, GLOBE_FS), pts = prog(PTS_VS, PTS_FS), skin = prog(FULL_VS, SKIN_FS);
  const vao0 = gl.createVertexArray();

  // points
  const vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
  const rc = new Float32Array(N * 2); for (let i = 0; i < N; i++) { rc[2 * i] = P.row[i]; rc[2 * i + 1] = P.col[i]; }
  const bRC = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bRC); gl.bufferData(gl.ARRAY_BUFFER, rc, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const stBuf = new Uint8Array(N);
  const bSt = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bSt); gl.bufferData(gl.ARRAY_BUFFER, stBuf, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.UNSIGNED_BYTE, false, 0, 0);
  gl.bindVertexArray(null);

  // textures
  const texLand = gl.createTexture();
  const landImg = new Image();
  landImg.onload = () => { gl.bindTexture(gl.TEXTURE_2D, texLand);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, landImg);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); landReady = true; };
  let landReady = false;
  gl.bindTexture(gl.TEXTURE_2D, texLand); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
  landImg.src = 'land.png';
  const texCells = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texCells);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const cellBuf = new Uint8Array(257 * 257);

  // ---------- state ----------
  const st = {
    yearF: Y0, playing: true, z: 0, zT: 0, lat: -8, lon: 128, yaw: 0, pitchU: 90,
    target: -1, lastYear: -1, lastHud: -1, fly: null, lastTarget: -2, idle: 0, sound: false, reading: 'gistemp',
    pitchOff: 0, pitchLock: null, shim: true, fall: null, lastCall: -1, slow: 0,
    sink: 0, hot: 0, scale: 1, scaleLock: null, turn: 0, readI: -1, eye: null, today: null, bare: false,
  };
  const SPY = 1.25; // seconds per year
  window.__skin = st;

  // the descent: 0 orbit (13,000 km) ... 550 a 300 km ... 900 ten metres above the sea ... 1000 under it: nine metres down
  // where there is a floor to come to (drawn at twelve), twenty and sinking on where there is none
  const KIND = (i) => { const f = floorOf.get(i); return f === 'gal' || f === 'darwin' ? f : f ? 'sector' : 'none'; };
  const bottomOf = () => (st.target >= 0 && KIND(st.target) !== 'none' ? 9 : 20);
  function hOf(z) { // km above the sea; negative below
    if (z <= 550) return 13000 * Math.pow(300 / 13000, z / 550);
    if (z <= 900) return 300 * Math.pow(0.01 / 300, (z - 550) / 350);
    return -(bottomOf() * (z - 900) / 100 + st.sink) / 1000;
  }
  function nearestReef(lat, lon) {
    let best = -1, bd = 1e9; const cl = Math.cos(lat * DEG);
    for (let i = 0; i < N; i++) { const dl = latOf(P.row[i]) - lat; let dn = lonOf(P.col[i]) - lon; dn -= 360 * Math.round(dn / 360);
      const dd = dl * dl + dn * dn * cl * cl; if (dd < bd) { bd = dd; best = i; } }
    return best;
  }

  function buildCells(yi) {
    const t = st.target; if (t < 0) return; const r0 = P.row[t], c0 = P.col[t], a = states[yi], y = Y0 + yi;
    for (let j = 0; j < 257; j++) for (let k = 0; k < 257; k++) {
      let c = c0 + k - 128; c = ((c % 7200) + 7200) % 7200; const i = index.get((r0 + j - 128) * 7200 + c);
      cellBuf[j * 257 + k] = i === undefined ? 0 : (a[i] ? 3 : (first[i] && first[i] < y ? 2 : 1));
    }
    gl.bindTexture(gl.TEXTURE_2D, texCells);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 257, 257, 0, gl.RED, gl.UNSIGNED_BYTE, cellBuf);
  }
  function stateOf(i, yi) { const y = Y0 + yi; return states[yi][i] ? 2 : (first[i] && first[i] < y ? 1 : 0); }
  function uploadStates(yi) { for (let i = 0; i < N; i++) stBuf[i] = stateOf(i, yi);
    gl.bindBuffer(gl.ARRAY_BUFFER, bSt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, stBuf); }

  // ---------- math ----------
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sph = (lat, lon) => [Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG)];
  function basis(f, upHint) { const r = norm(cross(f, upHint)); const u = cross(r, f); return { r, u, f }; }
  function viewProj(eye, B, tanH, aspect, near, far) {
    const v = [B.r[0], B.u[0], -B.f[0], 0, B.r[1], B.u[1], -B.f[1], 0, B.r[2], B.u[2], -B.f[2], 0,
      -dot(B.r, eye), -dot(B.u, eye), dot(B.f, eye), 1];
    const fy = 1 / tanH, fx = fy / aspect, A = (far + near) / (near - far), Bq = 2 * far * near / (near - far);
    const p = [fx, 0, 0, 0, 0, fy, 0, 0, 0, 0, A, -1, 0, 0, Bq, 0];
    const m = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += p[k * 4 + r] * v[c * 4 + k]; m[c * 4 + r] = s; }
    return m;
  }

  // ---------- sound ----------
  let A = null;
  function startSound() {
    if (A) { A.ctx.resume(); return; }
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0.0; master.connect(ctx.destination);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; lp.connect(master);
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; ch[i] = (b0 + b1 + b2) * 0.6; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.5;
    const swell = ctx.createGain(); swell.gain.value = 0; src.connect(bp); bp.connect(swell); swell.connect(lp); src.start();
    const ref = ctx.createOscillator(); ref.frequency.value = 196; const gRef = ctx.createGain(); gRef.gain.value = 0.035;
    const voice = ctx.createOscillator(); voice.frequency.value = 160; const gV = ctx.createGain(); gV.gain.value = 0.0;
    ref.connect(gRef); gRef.connect(lp); voice.connect(gV); gV.connect(lp); ref.start(); voice.start();
    const hang = CALLS.filter((c) => c.term).map((c) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 330; g.gain.value = 0; o.connect(g); g.connect(master); o.start(); return { c, o, g }; });
    master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.6);
    A = { ctx, master, lp, swell, voice, gV, gRef, hang };
  }
  function warmingAt(yf) {
    const by = S.readings[st.reading].by_year, y = Math.floor(yf), f = yf - y;
    const a = by[String(y)], b = by[String(y + 1)];
    if (a === undefined) return null; if (b === undefined) return a; return a + (b - a) * f;
  }
  function soundTick(share, env, under, dm) {
    if (!A) return; const t = A.ctx.currentTime;
    A.swell.gain.setTargetAtTime((share / 100) * (0.55 + 0.45 * env) * (under ? 0.5 : 1.0), t, 0.25);
    A.lp.frequency.setTargetAtTime(under ? Math.max(70, 420 * Math.exp(-dm / 28)) : 9000, t, 0.3); // the water closes over it with depth
    const now = nowOf(); for (const { c, o, g } of A.hang) { const el = now - c.at, mid = (Math.min(1, el / c.term.lo) + Math.min(1, el / c.term.hi)) / 2; // the bell of a line that came down dies away; these two go on, lower as they sink
      o.frequency.setTargetAtTime(330 * Math.pow(2, -1.6 * Math.max(0, mid)), t, 0.4); g.gain.setTargetAtTime(under && el > 0 && mid < 1 ? (st.readI === c.k ? 0.05 : 0.016) : 0, t, 0.6); }
    const w = warmingAt(st.yearF);
    if (w === null) { A.gV.gain.setTargetAtTime(0.0, t, 0.4); }
    else { A.voice.frequency.setTargetAtTime(196 * (1 + (w - 1.2) * 0.3), t, 0.15); A.gV.gain.setTargetAtTime(0.035, t, 0.4); }
  }

  // ---------- HUD ----------
  const fmt = (x, d = 1) => x.toFixed(d);
  const yearOut = $('year'), shareOut = $('share'), hitOut = $('hit'), readOut = $('reading'), firstOut = $('first12');
  const depthLabel = $('depthlabel'), underNote = $('under'), timeIn = $('time'), depthIn = $('depth');
  function hud(yi) {
    const y = Y0 + yi, share = 100 * HIT[y] / N;
    yearOut.textContent = y === 2026 ? '2026, January to November' : String(y);
    shareOut.textContent = fmt(share) + ' %'; shareOut.dataset.v = share.toFixed(2);
    hitOut.textContent = HIT[y].toLocaleString('en-GB'); hitOut.dataset.v = HIT[y];
    const r = S.readings[st.reading], w = r.by_year[String(y)];
    readOut.textContent = w === undefined ? 'no annual reading yet' : fmt(w, 2) + ' °C';
    readOut.dataset.v = w === undefined ? '' : String(w);
    const f = S.first_12[st.reading];
    firstOut.textContent = f ? 'reached 1.2 °C first in ' + f : 'had not reached 1.2 °C by 2025';
    firstOut.dataset.v = f ? String(f) : 'none';
    timeIn.value = String(Math.round((st.yearF - Y0) * 100));
  }
  function depthHud(h) {
    let s;
    if (h > 0) s = h >= 100 ? Math.round(h).toLocaleString('en-GB') + ' km above the sea' : h >= 1 ? h.toFixed(1) + ' km above the sea' : Math.round(h * 1000) + ' m above the sea';
    else s = Math.round(-h * 1000) + ' m below the surface';
    depthLabel.textContent = s;
    const under = h < 0;
    stage.classList.toggle('under', under);
    underNote.classList.toggle('on', h < -0.004 && !(st.fall && st.fall.t < (st.target >= 0 && KIND(st.target) === 'none' ? 12 : 6.5))); // a falling line has the water to itself
    stage.classList.toggle('near', h < 450);
    { const n = linesHere().length, j = linesHere().findIndex((q) => q.k === st.readI); stage.classList.toggle('lines', under && n > 0); stage.classList.toggle('atline', st.readI >= 0); if (under) $('nextline').textContent = j < 0 ? (n > 1 ? `read the ${n} lines` : 'read the line') : j + 1 < n ? `next line (${j + 1} of ${n})` : 'back to the reef'; $('leave').hidden = j < 0 || j + 1 >= n; }
  }
  for (const b of document.querySelectorAll('#readings button')) b.addEventListener('click', () => {
    st.reading = b.dataset.r; for (const o of document.querySelectorAll('#readings button')) o.setAttribute('aria-pressed', o === b ? 'true' : 'false');
    st.lastYear = -1; });
  $('play').addEventListener('click', () => { if (st.yearF >= Y1 + 0.999) st.yearF = Y0; st.playing = !st.playing; $('play').textContent = st.playing ? 'pause' : 'play'; });
  timeIn.addEventListener('input', () => { st.yearF = Y0 + Number(timeIn.value) / 100; st.playing = false; $('play').textContent = 'play'; });
  depthIn.addEventListener('input', () => { st.zT = Number(depthIn.value); st.idle = 0; });
  $('snd').addEventListener('click', () => { startSound(); st.sound = true; $('snd').setAttribute('aria-pressed', 'true'); });
  $('read').addEventListener('click', () => { document.body.classList.toggle('reading'); });
  $('close').addEventListener('click', () => { document.body.classList.remove('reading'); });
  // to a line and back: the button goes through them by their days, a touch goes to the one touched
  const readLine = (k) => { st.readI = k; st.lastHud = -1; };
  const linesHere = () => (reef && hOf(st.z) < 0 ? reef.lines.filter((q) => !q.passing).sort((a, b) => a.k - b.k) : []);
  $('nextline').addEventListener('click', () => { const L = linesHere(); if (!L.length) return; const j = L.findIndex((q) => q.k === st.readI); readLine(j + 1 < L.length ? L[j + 1].k : -1); });
  $('leave').addEventListener('click', () => readLine(-1));

  // ---------- the floor's lines: the sign above, the coral below, at one grain ----------
  { const ul = $('calllist'); for (const c of CALLS) { const li = document.createElement('li'); li.dataset.id = c.id;
      li.textContent = `${c.day} · ${c.who}: “${c.text}” (${c.doc}; quotation checked by the Atelier ${c.checked})`; ul.appendChild(li); } }
  const gb = (x) => x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const upOut = $('above'), downOut = $('below');
  const heatOf = (sec, yi) => sec.heat[yi]; // the share of the sector's reef cells at bleaching level that year
  const RESTS = { line: 'a line that was passed', cause: 'a cause still at work', coral: 'coral already dead' };
  const m1 = (x) => x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dayOf = (yf) => { const Y = Math.floor(yf); return new Date(Date.UTC(Y, 0, 1) + (yf - Y) * (Date.UTC(Y + 1, 0, 1) - Date.UTC(Y, 0, 1))).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  // what stands under the surface's name while a line is read, and once the record has run out
  function lineText(c, q) {
    if (c.kind === 'ruling') return `The one ruling among them, by the body that keeps the list and its rule. Of 127 reef ecosystems it holds one Collapsed, the western Galápagos.`;
    const on = `It rests on ${/^corals already dead/.test(c.of) ? c.of : RESTS[c.rests] + ': ' + c.of}. `;
    if (!c.term) return on + 'It names no year to come, so it has come down.';
    const y0 = Math.floor(c.at + c.term.lo), y1 = Math.floor(c.at + c.term.hi), now = nowOf(); if (!q) return on;
    if (now >= c.at + c.term.hi) return on + `It named ${y0} to ${y1}. That time is up, and it has come down.`;
    return on + `It names a time${c.term.given ? '' : ', without a number (this work reads it as twenty to thirty years)'}, so it hangs as high as that time is far. On ${dayOf(now)} its foot is ${m1(q.foot)} m above the floor, its head ${m1(q.head)} m. The foot comes down in ${y0}, the head by ${y1}.`;
  }
  function endText() {
    const L = reef ? reef.lines.filter((q) => q.hung) : [], mm = (q) => (1000 * q.depth / (CALLS[q.k].term.lo * 365.25)); if (L.length < 2) return '';
    const o = L.find((q) => q.id === 'OR01'), c = CALLS[o.k], now = nowOf(); if (now >= c.at + c.term.lo) return ''; // from 2031 on the floor speaks for itself
    return `The satellite record ends here. Two of the nine sentences have not come down: each names a time, and it is not up. From now on they fall by your calendar. The foot of Ormond’s comes ${m1(mm(o))} mm lower every day and stands on this floor in ${Math.floor(c.at + c.term.lo)}. Its shadow is here already.`;
  }
  function floorHud(fo, cnt, yi, s) {
    const y = Y0 + yi, kind = fo === 'gal' || fo === 'darwin' ? fo : fo ? 'sector' : 'none';
    let up, down, txt;
    if (kind === 'sector') {
      up = `${gb(heatOf(fo, yi))} % of the ${fo.name} sector's reef cells at bleaching level in ${y}`;
      down = cnt ? `${gb(cnt.c)} % of the sector's reef slope under living hard coral` : 'no reading yet';
      txt = cnt ? (cnt.stale ? `Not surveyed in report year ${cnt.asked}; the last reading, ${cnt.y}. ` : `Report year ${cnt.y}. `) +
        `Read by eye by observers towed behind a boat, then modelled: between ${gb(cnt.lo)} and ${gb(cnt.hi)} %, and what wavers lies between. This is no one reef's floor. It is the sector's middle estimate.` : '';
    } else {
      up = s === 2 ? `this reef cell at bleaching level in ${y}` : `this reef cell below bleaching level in ${y}`;
      if (kind === 'gal') {
        const gone = st.yearF >= GA.after.gone_by;
        down = `${100 - GA.loss[1]} to ${100 - GA.loss[0]} % of the corals left alive by the El Niño of 1982–83`;
        txt = (gone ? 'Then the bone went too. Urchins and boring animals wore old reefs here to rubble and sand in less than a decade. Of the 17 known in these islands, all but one, at Darwin Island, are gone or badly degraded.'
          : 'The loss the threshold is defined by has happened here, before the satellite record begins. The bone still stands, and is being worn away.') +
          (NORTH.has(st.target) && gone ? ' On the northern islands coral has come back since. No share of the floor was found, so none is drawn.' : '');
      } else if (kind === 'darwin') {
        const back = st.yearF >= GA.after.darwin.year;
        down = back ? `${gb(GA.after.darwin.cover)} % under living coral in ${GA.after.darwin.year}, the last share found` : `${100 - GA.loss[1]} to ${100 - GA.loss[0]} % of the corals left alive by the El Niño of 1982–83`;
        txt = 'Darwin Island, the one reef of 17 in the Galápagos that kept its frame.' + (back ? ' Living coral came back on it.' : '');
      } else {
        down = 'no yearly reading of the coral in this work';
        txt = st.target === noneCell() ? 'So no floor is drawn. That is this work’s rule, and says nothing of the coral. Others have looked here: in the marine park of this strait 21 % in 2010 and 31 % in 2018, not year by year.'
          : 'So no floor is drawn. That is this work’s rule, and says nothing of the coral: others may have looked here.';
      }
    }
    if (upOut.textContent !== up) upOut.textContent = up; if (downOut.textContent !== down) downOut.textContent = down;
    const rd = st.readI >= 0 && reef ? CALLS[st.readI] : null, far = ended() && kind !== 'none' ? endText() : ''; if (rd) txt = lineText(rd, reef.lines.find((q) => q.k === rd.k)); else if (far) txt = far;
    underNote.dataset.line = rd ? rd.id : far ? 'end' : '';
    if (underNote.textContent !== txt) underNote.textContent = txt;
    underNote.dataset.kind = kind; underNote.dataset.c = cnt ? String(cnt.c) : ''; underNote.dataset.y = cnt ? String(cnt.y) : '';
    underNote.dataset.sector = kind === 'sector' ? fo.code : ''; upOut.dataset.v = kind === 'sector' ? String(heatOf(fo, yi)) : String(s === 2 ? 1 : 0);
  }

  // ---------- the calls: on their days they fall from above ----------
  const fallBox = $('calls');
  function callAt(yf) { let k = -1; for (let i = 0; i < CALLS.length; i++) if (CALLS[i].at <= yf) k = i; return k; }
  const FALL = 9.5; // seconds from the surface to the floor
  function dropCall(k) {
    const c = CALLS[k]; fallBox.innerHTML = '';
    const el = document.createElement('div'); el.className = 'call'; el.dataset.id = c.id;
    el.innerHTML = '<span class="q"></span><span class="w"></span>';
    el.querySelector('.q').textContent = '“' + c.text + '”'; el.querySelector('.w').textContent = c.line;
    fallBox.appendChild(el); st.fall = { el, t: 0, k }; st.slow = FALL + 1;
    if (A) bell();
  }
  function fallTick(dt) { // over the planet and the sea the line falls on the page; under water it falls in the scene (reef.js)
    const k = callAt(st.yearF);
    if (k !== st.lastCall) { if (k > st.lastCall && k >= 0) dropCall(k); else { fallBox.innerHTML = ''; st.fall = null; } st.lastCall = k; }
    const f = st.fall; if (!f) return; f.t += dt;
    const p = Math.min(1, f.t / FALL), ease = 1 - Math.pow(1 - p, 2);
    f.el.style.transform = `translate(0, ${(ease * (CALLS[f.k].term ? 38 : 100)).toFixed(2)}%)`; // one that names a time stays up
    f.el.style.opacity = p < 0.08 ? String(p / 0.08) : f.t < FALL + 4 ? '1' : '0.42';
    f.el.dataset.p = p.toFixed(2);
  }
  const callsBelow = () => { const k = callAt(st.yearF), out = [], now = nowOf(); for (let i = 0; i <= k; i++) { const last = i === k && !!st.fall && st.fall.k === i; out.push({ ...CALLS[i], el: now - CALLS[i].at, read: st.readI === i ? S01(0, 1, st.eye ? st.eye.m : 0) : 0, p: last ? Math.min(1, st.fall.t / FALL) : 1, t: last ? st.fall.t : 1e3, last: i === k }); } return out; };
  function bell() {
    const t = A.ctx.currentTime;
    for (const [fq, g0] of [[98, 0.09], [196 * 1.5, 0.03], [392 * 1.19, 0.015]]) {
      const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.frequency.value = fq; g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(g0, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 6);
      o.connect(g); g.connect(A.lp); o.start(t); o.stop(t + 6.2); }
  }

  // ---------- places to go down ----------
  function cellNear(lat, lon, set) { let best = -1, bd = 1e9;
    for (const i of set) { const d = (latOf(P.row[i]) - lat) ** 2 + (lonOf(P.col[i]) - lon) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
  const worst = BL.sectors.find((x) => x.code === BL.worst.code);
  const PLACES = {
    counted: () => cellNear(-20.5, 150.6, worst.cells),
    galapagos: () => cellNear(-0.4, -91.4, BL.galapagos.cells),
    none: () => noneCell(),
  };
  let noneI = -1; function noneCell() { if (noneI < 0) noneI = nearestReef(-0.55, 130.65); return noneI; }
  for (const b of document.querySelectorAll('#places button[data-p]')) b.addEventListener('click', () => {
    const i = PLACES[b.dataset.p](); st.target = i; st.fly = { lat: latOf(P.row[i]), lon: lonOf(P.col[i]) };
    st.readI = -1; st.z = Math.min(st.z, 520); st.zT = 1000; st.sink = 0; st.idle = 0; st.lastTarget = -2; st.pitchOff = 0; });

  // ---------- input ----------
  const ptrs = new Map(); let pinch0 = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } st.idle = 0; });
  cv.addEventListener('pointermove', (e) => { const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      st.zT = Math.max(0, Math.min(1000, st.zT + (d - pinch0) * 1.2)); st.z = st.zT; pinch0 = d; return; }
    const h = hOf(st.z);
    if (h > 450) { const k = Math.min(0.25, 0.012 * (h / 6371 + 0.02) * 60 / (cv.clientHeight / 700));
      st.lon -= dx * k; st.lat = Math.max(-70, Math.min(70, st.lat + dy * k)); st.target = -1; }
    else if (h > 0) { st.yaw -= dx * 0.004; }
    else if (st.readI >= 0) { if (Math.hypot(p.x - p.x0, p.y - p.y0) > 24) readLine(-1); }
    else { st.yaw -= dx * 0.004; st.pitchOff = Math.max(-170, Math.min(170, st.pitchOff + dy * 0.15)); }
    st.idle = 0; });
  const up = (e) => { const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
    if (p && Math.hypot(p.x - p.x0, p.y - p.y0) < 6 && performance.now() - p.t < 400) { if (hOf(st.z) > 450) pick(e); else if (hOf(st.z) < 0) pickLine(e); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); st.zT = Math.max(0, Math.min(1000, st.zT + e.deltaY * 0.35)); st.idle = 0; }, { passive: false });
  window.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowDown' || e.key === 's') st.zT = Math.min(1000, st.zT + 25);
    if (e.key === 'ArrowUp' || e.key === 'w') st.zT = Math.max(0, st.zT - 25);
    if (e.key === 'ArrowRight') $('nextline').click(); if (e.key === 'Escape') readLine(-1);
    if (e.key === ' ') { e.preventDefault(); $('play').click(); } });
  function pickLine(e) { // the nearest sheet of type under the finger
    const L = linesHere(), V = st.view; if (!V) return; const rect = cv.getBoundingClientRect(), nx = ((e.clientX - rect.left) / rect.width) * 2 - 1, ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const d = [0, 1, 2].map((i) => V.B.f[i] + nx * V.tanX * V.B.r[i] + ny * V.tanY * V.B.u[i]); let best = -1, bt = 1e9;
    for (const q of L) { const n = cross(q.X, q.Y), t = dot(sub(q.O, V.cam), n) / dot(d, n); if (!(t > 0.1) || t > bt) continue; const h = [0, 1, 2].map((i) => V.cam[i] + t * d[i] - q.O[i]);
      if (Math.abs(dot(h, q.X) / dot(q.X, q.X)) < 0.54 && Math.abs(dot(h, q.Y) / dot(q.Y, q.Y)) < 0.58) { bt = t; best = q.k; } }
    readLine(best === st.readI ? -1 : best); }

  let lastCam = null;
  function pick(e) { // a touch on the planet goes down to the reef nearest to it
    if (!lastCam) return; const rect = cv.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1, ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    const { eye, B, tanH, aspect } = lastCam;
    const d = norm([B.f[0] + nx * tanH * aspect * B.r[0] + ny * tanH * B.u[0], B.f[1] + nx * tanH * aspect * B.r[1] + ny * tanH * B.u[1], B.f[2] + nx * tanH * aspect * B.r[2] + ny * tanH * B.u[2]]);
    const b = dot(eye, d), c = dot(eye, eye) - 1, disc = b * b - c; if (disc < 0) return;
    const p = norm([eye[0] + (-b - Math.sqrt(disc)) * d[0], eye[1] + (-b - Math.sqrt(disc)) * d[1], eye[2] + (-b - Math.sqrt(disc)) * d[2]]);
    const lat = Math.asin(p[1]) / DEG, lon = Math.atan2(p[0], p[2]) / DEG;
    const i = nearestReef(lat, lon); st.target = i; st.fly = { lat: latOf(P.row[i]), lon: lonOf(P.col[i]) }; st.zT = 840;
  }

  // ---------- under the skin ----------
  let reef = null;
  const S01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function under(t, h, yi, env, dt, time, W, H, aspect) {
    const fo = floorOf.get(t), kind = KIND(t), dm = -h * 1000, state = stateOf(t, yi);
    const cnt = kind === 'sector' ? countOf(fo, st.yearF) : null;
    floorHud(fo, cnt, yi, state);
    if (st.noDraw) return;
    if (!reef) reef = window.makeReef(gl);
    // the eye looks up at the window first; as it sinks it comes level with the floor, and the window stays at the top of
    // the picture. Where there is no floor it looks down after the light
    const has = kind !== 'none', k = S01(has ? 1.2 : 3, has ? 6.5 : 16, dm);
    st.pitchU = st.pitchLock !== null ? st.pitchLock : Math.max(-88, Math.min(90, 90 - (has ? 95 : 108) * k + st.pitchOff));
    if (!ptrs.size && st.readI < 0) st.turn += dt * 0.022;
    const yaw = st.yaw + st.turn, pu = st.pitchU * DEG, cp = Math.cos(pu), sp = Math.sin(pu);
    const half = (42 + (has ? 7 : 5) * k) * DEG; let tanY = Math.tan(half) * (aspect < 1 ? 1.08 : 1), tanX = tanY * aspect;
    const R = has ? 7.4 * k : 0; // the eye goes round a mound at the middle of the floor
    let cam = [-Math.sin(yaw) * R, -Math.cos(yaw) * R, -Math.max(0.15, dm) + 0.10 * Math.sin(time * 0.5)];
    let B = basis(norm([Math.sin(yaw) * cp, Math.cos(yaw) * cp, sp]), [-Math.sin(yaw) * sp, -Math.cos(yaw) * sp, cp]);
    // what falls through the window: the share of the sector's cells at bleaching level, or this cell's own state
    const hot = (kind === 'sector' ? heatOf(fo, yi) / 100 : state === 2 ? 1 : 0) * (0.22 + 0.78 * env);
    st.hot += (hot - st.hot) * (st.snap ? 1 : Math.min(1, dt * 3));
    const m = Math.sqrt(st.hot), light = [0.22 + (1.75 - 0.22) * m, 0.38 + (0.66 - 0.38) * m, 0.53 + (0.13 - 0.53) * m];
    // the eye that stoops to a line: it leaves its way around the mound, comes close and goes back to it
    const eye0 = cam, B0 = B, tanX0 = tanX; const mark = st.readI >= 0 ? reef.lines.find((q) => q.k === st.readI) : null; if (st.readI >= 0 && ((!mark && reef.lines.length) || k < 0.9)) st.readI = -1;
    if (mark) { const tall = aspect < 1, tY = 0.62 * (tall ? 1.08 : 1), tX = tY * aspect, d = Math.max(2.3, mark.size / (2 * tX * (tall ? 0.80 : 0.58))), e = (mark.hung ? 6 : 47) * DEG, a = mark.yaw;
      const goal = [mark.O[0] - Math.sin(a) * Math.cos(e) * d, mark.O[1] - Math.cos(a) * Math.cos(e) * d, Math.min(-0.4, mark.O[2] + Math.sin(e) * d)], f = norm(sub(mark.O, goal)), E = st.eye || (st.eye = { m: 0, cam: goal, f, tX, tY }), r = st.snap ? 1 : Math.min(1, dt * 2.4);
      if (E.m < 0.02) { E.cam = goal; E.f = f; } E.cam = E.cam.map((v, i) => v + (goal[i] - v) * r); E.f = norm(E.f.map((v, i) => v + (f[i] - v) * r)); E.tX = tX; E.tY = tY; E.m = st.snap ? 1 : Math.min(1, E.m + dt * 0.55); }
    else if (st.eye) st.eye.m = st.snap ? 0 : Math.max(0, st.eye.m - dt * 0.6);
    if (st.eye && st.eye.m > 0) { const E = st.eye, m = S01(0, 1, E.m), mix = (x, y) => x + (y - x) * m; cam = cam.map((v, i) => mix(v, E.cam[i])); B = basis(norm(B.f.map((v, i) => mix(v, E.f[i]))), [mix(B.u[0], 0), mix(B.u[1], 0), mix(B.u[2], 1)]); tanX = mix(tanX, E.tX); tanY = mix(tanY, E.tY); }
    st.view = { cam, B, tanX, tanY };
    const p = { W, H, B, cam, tanX, tanY, eye0, B0, tanX0, yaw, light, time, dt, viewProj, scale: st.scaleLock || st.scale, kind, shim: st.shim, snap: st.snap, bare: st.bare, calls: callsBelow() };
    if (cnt) { p.cover = cnt.c / 100; p.lo = cnt.lo / 100; p.hi = cnt.hi / 100; }
    else if (kind === 'sector') { p.cover = p.lo = p.hi = 0; }
    else if (has) { p.lo = 1 - GA.loss[1] / 100; p.hi = 1 - GA.loss[0] / 100; p.worn = kind === 'gal' ? (st.yearF - GA.after.died) / (GA.after.gone_by - GA.after.died) : 0; p.pale = kind === 'gal' ? 0.35 + 0.65 * S01(0.3, 1, p.worn) : 0.45;
      p.live = kind === 'darwin' && st.yearF >= GA.after.darwin.year ? GA.after.darwin.cover / 100 : 0; }
    st.floorP = p; reef.draw(p);
    // a slower machine gets a coarser picture, not a slower one
    if (!st.scaleLock) { st.ms = (st.ms || 20) * 0.94 + dt * 1000 * 0.06; st.held = (st.held || 0) + dt; if (st.held > 1.2) { if (st.ms > 42 && st.scale > 0.4) { st.scale = Math.max(0.4, st.scale * 0.78); st.held = 0; } else if (st.ms < 18 && st.scale < 1) { st.scale = Math.min(1, st.scale * 1.12); st.held = 0; } } }
  }

  // ---------- frame ----------
  function resize() { const dpr = Math.min(window.devicePixelRatio || 1, 2); const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  let tPrev = performance.now(), t0 = tPrev;
  function frame(now) {
    const dt = Math.min(0.1, (now - tPrev) / 1000); tPrev = now; st.idle += dt;
    resize(); const W = cv.width, H = cv.height, aspect = W / H;
    st.slow = Math.max(0, st.slow - dt);
    if (st.z > 999 && st.zT >= 1000 && st.target >= 0 && KIND(st.target) === 'none') st.sink = Math.min(30, st.sink + dt * 0.8); // no floor to come to
    else st.sink = Math.max(0, st.sink - dt * 12);
    if (st.playing && st.readI < 0) { st.yearF += dt / SPY * (st.slow > 0 ? 0.12 : 1); if (st.yearF >= Y1 + 0.999) { st.yearF = Y1 + 0.999; st.playing = false; $('play').textContent = 'play'; } }
    st.z += (st.zT - st.z) * Math.min(1, dt * 2.2); if (Math.abs(st.zT - st.z) < 0.05) st.z = st.zT;
    depthIn.value = String(Math.round(st.z));
    const h = hOf(st.z);
    // going down, the eye is drawn to the nearest reef; once there, it stays over that cell
    if (st.fly) { st.lat += (st.fly.lat - st.lat) * Math.min(1, dt * 2.5); let dl = st.fly.lon - st.lon; dl -= 360 * Math.round(dl / 360); st.lon += dl * Math.min(1, dt * 2.5);
      if (Math.abs(st.fly.lat - st.lat) < 1e-4 && Math.abs(dl) < 1e-4) st.fly = null; }
    if (h < 2500 && st.target < 0) { st.target = nearestReef(st.lat, st.lon); st.fly = { lat: latOf(P.row[st.target]), lon: lonOf(P.col[st.target]) }; }
    if (h > 2500 && !st.fly && st.idle > 4) st.lon += dt * 3.0;
    const yi = Math.min(YEARS - 1, Math.floor(st.yearF - Y0)), frac = st.yearF - Math.floor(st.yearF);
    const env = Math.exp(-Math.pow((frac - 0.38) / 0.24, 2));
    if (yi !== st.lastYear) { uploadStates(yi); hud(yi); st.lastYear = yi; st.lastTarget = -2; }
    if (st.target !== st.lastTarget) { buildCells(yi); st.lastTarget = st.target; }
    if (Math.floor(now / 250) !== st.lastHud) { st.lastHud = Math.floor(now / 250); depthHud(h); timeIn.value = String(Math.round((st.yearF - Y0) * 100)); }
    soundTick(100 * HIT[Y0 + yi] / N, env, h < 0, -h * 1000);
    fallTick(dt);

    if (!st.noDraw) { gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const time = (now - t0) / 1000, moon = norm([0.3, 0.55, 0.78]);
    const fadeG = Math.min(1, Math.max(0, (h - 250) / 200));
    const tanH = Math.tan(22 * DEG);
    if (fadeG > 0 && !st.noDraw) {
      const tgt = sph(st.lat, st.lon), D = 1 + h / R_KM;
      const eye = [tgt[0] * D, tgt[1] * D, tgt[2] * D];
      const B = basis([-tgt[0], -tgt[1], -tgt[2]], [0, 1, 0]);
      lastCam = { eye, B, tanH, aspect };
      gl.disable(gl.BLEND);
      gl.useProgram(globe.p); gl.bindVertexArray(vao0);
      gl.uniform2f(globe.u.uRes, W, H); gl.uniform3fv(globe.u.uR, B.r); gl.uniform3fv(globe.u.uU, B.u); gl.uniform3fv(globe.u.uF, B.f);
      gl.uniform1f(globe.u.uTan, tanH); gl.uniform3fv(globe.u.uCam, eye); gl.uniform3fv(globe.u.uMoon, moon); gl.uniform1f(globe.u.uFade, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texLand); gl.uniform1i(globe.u.uLand, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX);
      gl.useProgram(pts.p); gl.bindVertexArray(vaoP);
      gl.uniformMatrix4fv(pts.u.uVP, false, viewProj(eye, B, tanH, aspect, Math.max(1e-4, (D - 1) * 0.3), D + 2));
      gl.uniform3fv(pts.u.uCam, eye); gl.uniform1f(pts.u.uPx, (H / 2) / tanH); gl.uniform1f(pts.u.uEnv, env); gl.uniform1f(pts.u.uFade, 1);
      gl.uniform1f(pts.u.uHalo, 0); gl.drawArrays(gl.POINTS, 0, N); gl.blendEquation(gl.FUNC_ADD);
      gl.uniform1f(pts.u.uHalo, 1); gl.uniform1f(pts.u.uThin, Math.max(0, Math.min(1, (h - 900) / 9000))); gl.drawArrays(gl.POINTS, 0, N);
    }
    if (h >= 0) { st.pitchOff = 0; st.turn = 0; }
    if (fadeG < 1 && st.target >= 0) {
      const t = st.target, lat0 = latOf(P.row[t]), lon0 = lonOf(P.col[t]);
      if (h >= 0) {
        const lh = Math.log(Math.max(h, 0.01)), p = (lh - Math.log(0.01)) / (Math.log(300) - Math.log(0.01)); // 0 near, 1 high
        const pitch = (4 + 86 * Math.pow(Math.min(1, Math.max(0, p)), 1.3)) * DEG;
        const back = h / Math.tan(pitch);
        const fwd = [Math.sin(st.yaw) * Math.cos(pitch), Math.cos(st.yaw) * Math.cos(pitch), -Math.sin(pitch)];
        const cam = [-Math.sin(st.yaw) * back, -Math.cos(st.yaw) * back, Math.max(h, 0.0004)];
        let B = basis(norm(fwd), [Math.sin(st.yaw), Math.cos(st.yaw), 0.001]);
        if (pitch > 89.9 * DEG) B = basis([0, 0, -1], [Math.sin(st.yaw), Math.cos(st.yaw), 0]);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(skin.p); gl.bindVertexArray(vao0);
        gl.uniform2f(skin.u.uRes, W, H); gl.uniform3fv(skin.u.uR, B.r); gl.uniform3fv(skin.u.uU, B.u); gl.uniform3fv(skin.u.uF, B.f);
        gl.uniform1f(skin.u.uTan, tanH); gl.uniform3fv(skin.u.uCam, cam); gl.uniform1f(skin.u.uTime, time); gl.uniform1f(skin.u.uFade, 1 - fadeG);
        gl.uniform2f(skin.u.uLL0, lat0, lon0); gl.uniform1f(skin.u.uCos0, Math.cos(lat0 * DEG)); gl.uniform1f(skin.u.uCellKm, CELL_KM);
        gl.uniform1f(skin.u.uEnv, env); gl.uniform3fv(skin.u.uMoon, norm([0.12, 0.95, 0.26]));
        gl.uniform1f(skin.u.uWave, Math.max(0, Math.min(1, 1 - Math.log10(Math.max(h, 0.001) / 0.02) / 2)));
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texCells); gl.uniform1i(skin.u.uCells, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texLand); gl.uniform1i(skin.u.uLand, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.activeTexture(gl.TEXTURE0);
        if (h < 30 && !reef && !st.noDraw) reef = window.makeReef(gl); // the floor is grown and counted while the eye comes down
      } else under(t, h, yi, env, dt, time, W, H, aspect, now);
      const here = $('here'); const s = stateOf(t, yi);
      here.dataset.lat = lat0.toFixed(3); here.dataset.lon = lon0.toFixed(3);
      here.textContent = `the cell at ${Math.abs(lat0).toFixed(2)}° ${lat0 < 0 ? 'S' : 'N'}, ${Math.abs(lon0).toFixed(2)}° ${lon0 < 0 ? 'W' : 'E'}: ` +
        (s === 2 ? 'at bleaching level this year' : s === 1 ? `first at bleaching level in ${first[t]}` : (first[t] ? `not yet; first in ${first[t]}` : 'never at bleaching level, 1986 to 2025')) +
        (typeof floorOf.get(t) === 'string' ? ' · the Galápagos' : floorOf.get(t) ? ` · in the ${floorOf.get(t).name} sector of the Great Barrier Reef` : '');
    }
    if (!window.__skinStop) requestAnimationFrame(frame);
  }
  window.__skinFrame = (ms) => frame(ms);
  window.__skinCounts = { HIT, EVER, N, floorOf: (i) => { const f = floorOf.get(i); return typeof f === 'string' ? f : f ? f.code : null; }, CALLS, PLACES, reef: () => reef, survey: () => reef.survey(st.floorP) };
  requestAnimationFrame(frame);
})();
