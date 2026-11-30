// NOT REQUIRED (the Studio, cycle 020, step 8 of the programme). State 1, session 268, 2026-11-29; state 2, session 269,
// 2026-11-30: the rule's light (on the right, where the US nuclear rule would have hung the maker's three words, a model
// hung as light and never as paper), notifications that reached the public already taken back arrive lying, and the
// record corrected (21 retractions, not 20).
// A hall the visitor backs through, facing the past, at the pace of the record of 2026. On the left hangs every
// notification the US Nuclear Regulatory Commission posted this year, lowered on its cord on the day the NRC made it
// public; a notification its sender later retracted is let down and lies on the floor, kept, with its retraction. On
// the right nothing hangs: the AI texts that set duties to report make no single report public. What reached the
// public of the two cases of 2026 is laid on the floor there, at the day it was first known, on the day it was told.
// WebGL2, no library: instanced paper quads, a text atlas drawn on the page, motion written for this work as closed
// forms of time (so the record can be scrubbed and checked), Web Audio for the paper and the room.
(() => {
  'use strict';
  const D = window.NOT_REQUIRED;
  const $ = (s) => document.querySelector(s);
  const DAY0 = Date.UTC(2026, 0, 1);
  const iso = (s) => (s.length === 8 ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6) : s);
  const dayOf = (s) => (Date.parse(iso(s) + 'T00:00:00Z') - DAY0) / 864e5;
  const M = 0.35;                      // metres of hall per day
  const END = dayOf(D.record_to) + 1;  // the last posted day, through its end
  const H_CEIL = 4.8, TAG_W = 0.5, TAG_H = 0.25, EYE = 1.62;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = (s, y) => { const d = new Date(iso(s) + 'T00:00:00Z'); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + (y ? ' ' + d.getUTCFullYear() : ''); };
  const fmtDay = (t) => { const d = new Date(DAY0 + Math.floor(t) * 864e5); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const nDays = (n) => n + (n === 1 ? ' day' : ' days');
  // a span of two days: '28–30 May', '29 Jun–1 Jul'
  const span = (a, b) => (a === b ? fmt(a) : (a.slice(0, 7) === b.slice(0, 7) ? String(+a.slice(8)) : fmt(a)) + '–' + fmt(b));
  const daysBetween = (a, b) => Math.round(dayOf(b) - dayOf(a));
  function hash(n) { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; }
  const ease = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ------------------------------------------------------------------------------------------------ the items
  const items = [];
  const before = D.nrc.filter((r) => !r.pub).sort((a, b) => (a.nd < b.nd ? -1 : 1));
  for (const r of D.nrc) {
    const h1 = hash(r.n), h2 = hash(r.n + 7919), h3 = hash(r.n * 31 + 3);
    let zDay;
    if (r.pub) zDay = dayOf(r.nd) + 0.5;
    else zDay = -2.5 - 12 * (1 - before.indexOf(r) / Math.max(1, before.length - 1));   // the entrance: on the record when the hall opens
    // the cord is the time the word took: from the event to the call to the regulator. Said within the hour, a tag hangs
    // high; said a day later, at the eye; a month later, at the knee
    const lagH = r.h !== null ? r.h : Math.max(0, dayOf(r.nd) - dayOf(r.ev)) * 24 + 6;
    const top = clamp(3.0 - 0.42 * Math.log2(1 + lagH / 24), 0.6, 3.0);
    const it = {
      side: 'L', r, n: r.n, kind: 'nrc', lagH, top,
      x: -0.8 - h1 * 3.8, z: zDay * M + (h2 - 0.5) * 0.5,
      appear: r.pub ? dayOf(r.pub) + 0.3 + h3 * 0.4 : -1e9,
      fall: r.ret && !r.ret.partial ? dayOf(r.ret.pub) + 0.35 + h2 * 0.3 : null,
      // taken back before the public first read it: the retraction is on the report that first carries it, so the public
      // never saw it hang; it arrives lying (the Field's critique of study 99 counted 7 of 15)
      arrived: !!(r.ret && !r.ret.partial && r.pub && r.ret.pub <= r.pub), twist: 1,
      tilt: r.ret && r.ret.partial ? dayOf(r.ret.pub) + 0.4 : null,
      yaw0: (h2 - 0.5) * 0.9 - Math.PI / 4,       // faces the aisle and the one who comes, give or take
      ph: h1 * 6.283, ph2: h3 * 6.283,
      landX: (hash(r.n + 17) - 0.5) * 1.1, landZ: (hash(r.n + 29) - 0.5) * 1.1, landYaw: hash(r.n + 41) * 6.283,
      laid: false,
    };
    items.push(it);
  }
  const RIGHT = [];
  for (const w of D.right.words) RIGHT.push({ id: w.id, who: 'the maker, in its own technical report', ev: w.ev, pub: w.pub, w });
  for (const c of D.right.told) RIGHT.push({ id: c.case, who: c.who, ev: c.ev, pub: c.pub, c });
  RIGHT.forEach((a, i) => {
    const h = hash(1000 + i);
    items.push({ side: 'R', a, n: 'R' + i, kind: 'ai', x: (a.c ? 3.1 : 1.55) + (h - 0.5) * 0.3, z: (dayOf(a.ev) + 0.5) * M, appear: dayOf(a.pub) + 0.45,
      fall: null, tilt: null, yaw0: 0, ph: 0, ph2: 0, landX: 0, landZ: 0, landYaw: (hash(2000 + i) - 0.5) * 0.9, laid: true });
  });
  // the rule's light: were the maker inside the duty as the US nuclear rule fixes who is inside, each word would have been
  // owed within the rule's clock and posted for the public as the NRC posts a reactor's call (the Field's model, study 99).
  // It hangs from the first rail above the place where the paper of the same word is laid in August, as light: a model,
  // not a record. Its cord, like every cord in the hall, is the time from the word to the call.
  const RULE = D.right.rule, RAIL0 = 1.3;
  RULE.lights.forEach((g, i) => {
    const w = D.right.words.find((x) => x.id === g.id), h = hash(3000 + i);
    const lagH = RULE.hours;   // the cord is the time from the word to the call: under the rule, its clock
    items.push({ side: 'R', kind: 'rule', g, w, n: 'rule-' + g.id, lagH, top: clamp(3.0 - 0.42 * Math.log2(1 + lagH / 24), 0.6, 3.0),
      x: RAIL0, z: (dayOf(g.ev) + 0.5) * M, appear: dayOf(g.pub) + 0.3 + h * 0.2, fall: null, tilt: null, arrived: false, twist: 0.3,
      yaw0: Math.PI / 2 - 0.35 + (h - 0.5) * 0.1, ph: h * 6.283, ph2: hash(3100 + i) * 6.283, landX: 0, landZ: 0, landYaw: 0, laid: false });
  });
  const lights = items.filter((it) => it.kind === 'rule');
  const harmZ = dayOf(D.right.harm) * M, harmShown = dayOf(D.right.told.find((c) => c.case === 'escape').pub) + 0.45;

  // ------------------------------------------------------------------------------------------------ the state at a time
  // every motion is a closed form of the record's time t (in days) and, for the idle sway, of the clock: scrubbing the
  // year lands every tag where the record puts it
  function stateAt(it, t) {
    if (t < it.appear) return null;
    if (it.laid) return { mode: 'laid', u: clamp((t - it.appear) / 0.6, 0, 1) };
    if (it.arrived) return { mode: 'down', u: clamp((t - it.appear) / 0.6, 0, 1) };
    if (it.fall !== null && t >= it.fall) { const u = (t - it.fall) / 1.5; return u >= 1 ? { mode: 'down' } : { mode: 'falling', u }; }
    const u = it.appear > -1e8 ? clamp((t - it.appear) / 0.9, 0, 1) : 1;
    return { mode: 'hanging', u, tilted: it.tilt !== null && t >= it.tilt ? clamp((t - it.tilt) / 0.6, 0, 1) : 0 };
  }
  function counts(t) {
    let hanging = 0, down = 0, laid = 0, tilted = 0, hangingR = 0, rule = 0, arrived = 0;
    for (const it of items) {
      const s = stateAt(it, t); if (!s) continue;
      if (it.kind === 'rule') { rule++; continue; }
      if (it.arrived) arrived++;
      if (it.side === 'R') { if (s.mode === 'laid') laid++; else hangingR++; }
      else if (s.mode === 'hanging' || s.mode === 'falling') { hanging++; if (s.tilted) tilted++; }
      else down++;
    }
    return { hanging, down, laid, tilted, hangingR, rule, arrived };
  }

  // ------------------------------------------------------------------------------------------------ the faces
  const CELL_W = 256, CELL_H = 128, COLS = 16, ROWS = 32;
  const cell = document.createElement('canvas'); cell.width = CELL_W; cell.height = CELL_H;
  const cx = cell.getContext('2d');
  const MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
  const SANS = "'Helvetica Neue', Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";
  function wrap(text, font, maxW, maxLines) {
    cx.font = font; const words = text.split(/\s+/); const lines = []; let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (cx.measureText(t).width > maxW && line) { lines.push(line); line = w; if (lines.length === maxLines) break; } else line = t;
    }
    if (lines.length < maxLines && line) lines.push(line);
    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 1) lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + ' …';
    return lines;
  }
  function face(it, retracted) {
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, CELL_W, CELL_H); cx.fillStyle = '#000'; cx.textBaseline = 'alphabetic';
    let top, head, foot, foot2 = null;
    if (it.kind === 'nrc') {
      const r = it.r;
      top = 'No. ' + r.n + ' · ' + (r.kind || '').toUpperCase() + (r.st ? ' · ' + r.st : '');
      head = (r.head || '').replace(/^AGREEMENT STATE REPORT\s*-\s*/, '');
      foot = (r.pub ? 'SAID ' + fmt(r.nd).toUpperCase() + ' · POSTED ' + fmt(r.pub).toUpperCase() : 'SAID ' + fmt(r.nd, true).toUpperCase() + ' · ON THE RECORD');
      if (retracted) foot2 = 'RETRACTED ' + fmt(r.ret.on, true).toUpperCase();
      if (r.ret && r.ret.partial && retracted) foot2 = 'PARTLY RETRACTED ' + fmt(r.ret.on).toUpperCase();
    } else if (it.kind === 'rule') {
      const g = it.g;
      top = 'UNDER THE NUCLEAR RULE · A MODEL';
      const around = it.w.bound === 'around';
      head = (around ? 'AROUND ' : '') + fmt(g.ev, true).toUpperCase() + ': ' + it.w.what;
      foot = 'OWED ' + (around ? 'C. ' : 'BY ') + fmt(g.due).toUpperCase() + ' · POSTED ' + span(g.pub, g.pub_research).toUpperCase();
      foot2 = 'HAD THE MAKER BEEN INSIDE THE DUTY';
    } else {
      const a = it.a;
      if (a.w) {
        top = 'THE MAKER · ITS OWN REPORT';
        head = (a.w.bound === 'around' ? 'AROUND ' : '') + fmt(a.ev, true).toUpperCase() + ': ' + a.w.what;
        foot = a.w.settled ? '“NOT REQUIRED” · SAID INSIDE ' + fmt(a.w.settled.on).toUpperCase() : 'SETTLED BY NO ONE';
        foot2 = 'MADE PUBLIC ' + fmt(a.pub).toUpperCase() + ' · ' + daysBetween(a.ev, a.pub) + ' DAYS LATER';
      } else {
        top = (a.c.who || '').toUpperCase();
        head = a.c.name.toUpperCase() + ': “' + a.c.quote.replace(/\s*\(self-identifying[^)]*\)/, '') + '”';
        foot = 'FIRST KNOWN ' + fmt(a.ev).toUpperCase();
        foot2 = 'TOLD ' + fmt(a.pub).toUpperCase() + ' · ' + daysBetween(a.ev, a.pub) + ' DAYS LATER';
      }
    }
    // the hole and its ring
    cx.lineWidth = 3; cx.strokeStyle = '#000'; cx.globalAlpha = 0.28; cx.beginPath(); cx.arc(16, 16, 8, 0, 6.283); cx.stroke(); cx.globalAlpha = 1;
    cx.font = '600 11px ' + MONO; cx.globalAlpha = 0.72; cx.fillText(top.slice(0, 34), 32, 20); cx.globalAlpha = 1;
    const lines = wrap(head, 'bold 17px ' + SANS, CELL_W - 36, 3);
    cx.font = 'bold 17px ' + SANS; lines.forEach((l, i) => cx.fillText(l, 18, 45 + i * 20));
    cx.font = '11px ' + MONO; cx.globalAlpha = 0.8; cx.fillText(foot.slice(0, 36), 18, CELL_H - (foot2 ? 26 : 12));
    if (foot2) { cx.globalAlpha = 1; cx.font = 'bold 11px ' + MONO; cx.fillText(foot2.slice(0, 36), 18, CELL_H - 11); }
    cx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------------------------------------ WebGL2
  const canvas = $('#c');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  const api = { path: gl ? 'webgl2' : 'none' };
  window.__nr = api;
  if (!gl) { $('#needs').hidden = false; return; }

  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
  const COMMON = `
    uniform vec3 uEye; uniform float uFog;
    vec3 fogged(vec3 c, vec3 p) { float d = length(p - uEye); float f = exp(-d * uFog); return mix(vec3(0.018, 0.02, 0.026), c, f); }
    float reading(vec3 p) { vec3 l = uEye + vec3(0.0, 0.55, -0.6); float d = length(p - l); return 1.25 / (1.0 + d * d * 0.16); }
    float sky(vec3 p) { float a = exp(-pow((p.x + 2.6) / 1.5, 2.0)) + exp(-pow((p.x - 2.6) / 1.5, 2.0)); return a; }`;

  // tags: one instanced quad
  const tagProg = prog(`#version 300 es
    layout(location=0) in vec2 aQ; layout(location=1) in vec3 iC; layout(location=2) in vec3 iR; layout(location=3) in vec3 iU; layout(location=4) in vec3 iX;
    uniform mat4 uVP; out vec2 vUV; out vec3 vP; out vec3 vN; out float vCell; out float vA; out float vSel;
    void main() { vec3 p = iC + iR * (aQ.x * ${(TAG_W / 2).toFixed(3)}) + iU * (aQ.y * ${(TAG_H / 2).toFixed(3)});
      vUV = aQ * 0.5 + 0.5; vP = p; vN = normalize(cross(iR, iU)); vCell = iX.x; vA = iX.y; vSel = iX.z;
      gl_Position = uVP * vec4(p, 1.0); }`,
  `#version 300 es
    precision highp float; ${COMMON}
    in vec2 vUV; in vec3 vP; in vec3 vN; in float vCell; in float vA; in float vSel; uniform sampler2D uAtlas; uniform float uPass; out vec4 o;
    void main() {
      vec2 q = vUV * vec2(${CELL_W}.0, ${CELL_H}.0);
      vec2 e = min(q, vec2(${CELL_W}.0, ${CELL_H}.0) - q); if (min(e.x, e.y) < 0.0) discard;
      vec2 cq = min(q, vec2(${CELL_W}.0, ${CELL_H}.0) - q); if (cq.x < 7.0 && cq.y < 7.0 && length(vec2(7.0) - cq) > 7.0) discard;
      vec2 hq = vec2(q.x, ${CELL_H}.0 - q.y); if (length(hq - vec2(16.0, 16.0)) < 5.0) discard;
      float col = mod(vCell, ${COLS}.0), row = floor(vCell / ${COLS}.0);
      float ink = 0.0;
      if (gl_FrontFacing) { vec2 uv = vec2((col + vUV.x) / ${COLS}.0, (row + 1.0 - vUV.y) / ${ROWS}.0); ink = 1.0 - texture(uAtlas, uv).r; }
      vec3 paper = vec3(0.86, 0.835, 0.78);
      vec3 n = gl_FrontFacing ? vN : -vN;
      float lit = 0.30 + 0.62 * sky(vP) * (0.55 + 0.45 * clamp(vP.y / 2.5, 0.0, 1.0)) + reading(vP) * (0.55 + 0.45 * abs(dot(n, normalize(uEye - vP))));
      float ghost = step(1.5, vSel), sel = vSel - 2.0 * ghost;
      if (abs(ghost - uPass) > 0.5) discard;   // paper in the first pass, light in the second
      if (ghost > 0.5) {         // the rule's light: no paper, a sheet of light the size of the word's paper, the words in its shadow;
                                 // added to what is behind it, as light is
        float edge = 1.0 - smoothstep(0.0, 5.0, min(e.x, e.y));
        float glow = 0.75 + 0.25 * (1.0 - length(vUV - 0.5) * 1.3);
        float f = exp(-length(vP - uEye) * uFog * 0.35);
        float k = (0.42 * glow + 0.5 * edge) * (1.0 - 0.78 * ink) * (1.0 + 0.3 * sel);
        o = vec4(vec3(1.0, 0.86, 0.62) * k * f * vA, 1.0);
        return;
      }
      vec3 c = mix(paper, vec3(0.08, 0.075, 0.07), ink * 0.92) * lit;
      c += sel * vec3(0.10, 0.08, 0.04);
      o = vec4(fogged(c, vP), vA);
    }`);
  // floor, walls, ceiling, skylights, the harm line
  const roomProg = prog(`#version 300 es
    layout(location=0) in vec3 aP; layout(location=1) in float aK; uniform mat4 uVP; out vec3 vP; out float vK;
    void main() { vP = aP; vK = aK; gl_Position = uVP * vec4(aP, 1.0); }`,
  `#version 300 es
    precision highp float; ${COMMON}
    in vec3 vP; in float vK; uniform float uHarm; uniform float uHarmOn; uniform vec3 uPool[3]; out vec4 o;
    float slab(vec2 p) { vec2 f = abs(fract(p / vec2(1.2, 1.2)) - 0.5); return smoothstep(0.494, 0.5, max(f.x, f.y)); }
    void main() {
      vec3 c;
      if (vK < 0.5) {            // floor
        float g = 0.045 + 0.012 * sin(vP.z * 0.37 + vP.x * 1.3) * sin(vP.x * 2.1 - vP.z * 0.11);
        c = vec3(g, g * 1.02, g * 1.08) * (1.0 - 0.35 * slab(vP.xz));
        c *= 0.6 + 1.1 * sky(vP) + 1.6 * reading(vP);
        float hl = exp(-pow((vP.z - uHarm) / 0.05, 2.0)) * step(0.35, vP.x) * uHarmOn;
        c += hl * vec3(0.42, 0.36, 0.30);
        // under each of the rule's lights, a pool on the floor: where the paper of the same word is laid in August
        for (int i = 0; i < 3; i++) { vec2 d = vP.xz - uPool[i].xy; c += uPool[i].z * exp(-dot(d, d) / 0.7) * vec3(0.24, 0.19, 0.12); }
      } else if (vK < 1.5) {     // walls
        c = vec3(0.035, 0.037, 0.045) * (0.55 + 0.6 * reading(vP) + 0.25 * smoothstep(4.8, 2.0, vP.y));
        c *= 1.0 - 0.25 * smoothstep(0.49, 0.5, abs(fract(vP.z / 4.0) - 0.5));
      } else if (vK < 2.5) {     // ceiling
        c = vec3(0.02, 0.021, 0.026) + vec3(0.10, 0.11, 0.13) * pow(sky(vP), 8.0);
      } else {                   // skylight strips
        c = vec3(0.22, 0.23, 0.26);
      }
      o = vec4(fogged(c, vP), 1.0);
    }`);
  // lines: cords, the AI rails
  const lineProg = prog(`#version 300 es
    layout(location=0) in vec3 aP; layout(location=1) in float aA; uniform mat4 uVP; out vec3 vP; out float vA;
    void main() { vP = aP; vA = aA; gl_Position = uVP * vec4(aP, 1.0); }`,
  `#version 300 es
    precision highp float; ${COMMON}
    in vec3 vP; in float vA; out vec4 o;
    void main() {
      if (vA > 1.5) { float f = exp(-length(vP - uEye) * uFog * 0.55); o = vec4(mix(vec3(0.018, 0.02, 0.026), vec3(1.0, 0.86, 0.6), f), (vA - 2.0) * (0.5 + 0.5 * f)); return; }
      vec3 c = vec3(0.55, 0.54, 0.5) * (0.25 + 0.9 * reading(vP) + 0.3 * sky(vP)); o = vec4(fogged(c, vP), vA); }`);
  // floor text
  const labProg = prog(`#version 300 es
    layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; uniform mat4 uVP; out vec3 vP; out vec2 vT;
    void main() { vP = aP; vT = aT; gl_Position = uVP * vec4(aP, 1.0); }`,
  `#version 300 es
    precision highp float; ${COMMON}
    in vec3 vP; in vec2 vT; uniform sampler2D uLab; out vec4 o;
    void main() { float a = texture(uLab, vT).r; vec3 c = vec3(0.78, 0.75, 0.68) * (0.6 + 0.9 * reading(vP) + 0.5 * sky(vP)); o = vec4(fogged(c, vP), a * 0.9); }`);

  // ---- buffers
  const quad = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
  const tagVAO = gl.createVertexArray(); gl.bindVertexArray(tagVAO);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const INST = new Float32Array(items.length * 12);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, INST.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 3, gl.FLOAT, false, 48, k * 12); gl.vertexAttribDivisor(1 + k, 1); }

  const LEN = END * M + 12;
  const room = [];
  const pushQ = (a, b, c, d, k) => { for (const p of [a, b, c, a, c, d]) room.push(p[0], p[1], p[2], k); };
  pushQ([-5.2, 0, -16], [5.2, 0, -16], [5.2, 0, LEN], [-5.2, 0, LEN], 0);
  pushQ([-5.2, 0, -16], [-5.2, 0, LEN], [-5.2, H_CEIL, LEN], [-5.2, H_CEIL, -16], 1);
  pushQ([5.2, 0, -16], [5.2, H_CEIL, -16], [5.2, H_CEIL, LEN], [5.2, 0, LEN], 1);
  pushQ([-5.2, 0, -16], [5.2, 0, -16], [5.2, H_CEIL, -16], [-5.2, H_CEIL, -16], 1);
  pushQ([-5.2, H_CEIL, -16], [-5.2, H_CEIL, LEN], [5.2, H_CEIL, LEN], [5.2, H_CEIL, -16], 2);
  for (const sx of [-2.6, 2.6]) pushQ([sx - 0.06, H_CEIL - 0.01, -16], [sx - 0.06, H_CEIL - 0.01, LEN], [sx + 0.06, H_CEIL - 0.01, LEN], [sx + 0.06, H_CEIL - 0.01, -16], 3);
  const roomArr = new Float32Array(room);
  const roomVAO = gl.createVertexArray(); gl.bindVertexArray(roomVAO);
  const rb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, roomArr, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);

  // the four rails of the AI duties: set up, and nothing hangs from them
  const RAILS = [1.3, 2.25, 3.2, 4.15];
  const LINES = new Float32Array(items.length * 8);
  const railArr = [];
  for (const rx of RAILS) {
    railArr.push(rx, H_CEIL - 0.02, -14, 0.6, rx, H_CEIL - 0.02, END * M + 10, 0.6);
    for (let z = -14; z < END * M + 10; z += 0.7) railArr.push(rx, H_CEIL - 0.02, z, 0.55, rx, H_CEIL - 0.17, z, 0.55);   // hooks, empty
  }
  const railVAO = gl.createVertexArray(); gl.bindVertexArray(railVAO);
  const rlb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rlb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(railArr), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  const railCount = railArr.length / 4;
  const lineVAO = gl.createVertexArray(); gl.bindVertexArray(lineVAO);
  const lb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, LINES.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);

  // ---- the atlas of faces
  const atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, CELL_W * COLS, CELL_H * ROWS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const px = new Uint8Array(CELL_W * CELL_H);
  function upload(i, it, retracted) {
    face(it, retracted);
    const d = cx.getImageData(0, 0, CELL_W, CELL_H).data;
    for (let k = 0, j = 0; k < px.length; k++, j += 4) px[k] = d[j];
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, (i % COLS) * CELL_W, Math.floor(i / COLS) * CELL_H, CELL_W, CELL_H, gl.RED, gl.UNSIGNED_BYTE, px);
    it.faceRetracted = retracted;
  }
  items.forEach((it, i) => { it.cell = i; upload(i, it, false); });

  // ---- floor words: the months, the two sides at the entrance, the harm
  const LW = 2048, LH = 1024, lab = document.createElement('canvas'); lab.width = LW; lab.height = LH;
  const lx = lab.getContext('2d'); lx.fillStyle = '#000'; lx.fillRect(0, 0, LW, LH); lx.fillStyle = '#fff'; lx.textBaseline = 'middle';
  const labels = [];   // {u0,v0,u1,v1, x, z, w, h}
  let slotY = 0;
  function label(text, font, x, z, w, rot) {
    lx.font = font; const tw = Math.ceil(lx.measureText(text).width) + 16, th = 64;
    if (slotY + th > LH) return;
    lx.fillText(text, 8, slotY + th / 2);
    const h = w * th / tw;
    labels.push({ u0: 0, v0: slotY / LH, u1: tw / LW, v1: (slotY + th) / LH, x, z, w, h, rot: rot || 0 });
    slotY += th;
  }
  for (let m = 0; m < 12; m++) {
    const d = (Date.UTC(2026, m, 1) - DAY0) / 864e5; if (d > END) break;
    label(['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][m], '600 40px ' + SANS, 0, d * M, 1.1);
  }
  label('SAID TO THE NUCLEAR REGULATOR · ITS PUBLIC LOG', '600 30px ' + SANS, -2.7, 0.9, 3.6);
  label('THE AI TEXTS · FOUR DUTIES TO REPORT · NONE MAKES A REPORT PUBLIC', '600 30px ' + SANS, 2.75, 0.9, 3.6);
  label('8 JULY 2026 · THE MAKER’S AGENTS REACH THE INTERNET', '600 28px ' + SANS, 0.1, harmZ + 0.25, 2.3);
  const harmLabel = labels.length - 1;
  const labTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, labTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, LW, LH, 0, gl.RED, gl.UNSIGNED_BYTE, (() => { const d = lx.getImageData(0, 0, LW, LH).data, o = new Uint8Array(LW * LH); for (let k = 0, j = 0; k < o.length; k++, j += 4) o[k] = d[j]; return o; })());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const labArr = []; labels.forEach((L, i) => {
    const x0 = L.x - L.w / 2, x1 = L.x + L.w / 2, z0 = L.z - L.h / 2, z1 = L.z + L.h / 2;
    // read standing in the hall facing the past: the text runs left to right across, its top toward the past
    const v = [[x0, z0, L.u0, L.v0], [x1, z0, L.u1, L.v0], [x1, z1, L.u1, L.v1], [x0, z0, L.u0, L.v0], [x1, z1, L.u1, L.v1], [x0, z1, L.u0, L.v1]];
    for (const p of v) labArr.push(p[0], i === harmLabel ? 0.0045 : 0.004, p[1], p[2], p[3]);
  });
  const labVAO = gl.createVertexArray(); gl.bindVertexArray(labVAO);
  const lbb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lbb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(labArr), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  const labCount = labels.length * 6, harmFirst = harmLabel * 6;

  // ------------------------------------------------------------------------------------------------ the camera
  let t = -0.6, playing = false, speed = 1, walk = 0, yaw = -0.22, pitch = -0.04, last = 0, idleSince = 0, selected = -1;
  let attn = null;           // a turn of the head toward something the record just did
  let visit = null;          // when words are laid on the right, an idle visitor is walked back to where they lie
  const view = { eye: [0, EYE, 2.2], fwd: [0, 0, -1] };
  function camera(w, h) {
    const z = clamp(Math.max(t, 0) * M + 2.2 + walk, -12, END * M + 4);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const f = [sy * cp, sp, -cy * cp];
    view.eye = [0, EYE, z]; view.fwd = f;
    const fov = (w < h ? 72 : 58) * Math.PI / 180, asp = w / h, n = 0.05, fa = 220;
    const tt = 1 / Math.tan(fov / 2);
    const P = [tt / asp, 0, 0, 0, 0, tt, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
    const zz = [-f[0], -f[1], -f[2]];
    let xx = [zz[2], 0, -zz[0]]; const xl = Math.hypot(xx[0], xx[2]); xx = [xx[0] / xl, 0, xx[2] / xl];
    const yy = [zz[1] * xx[2] - zz[2] * xx[1], zz[2] * xx[0] - zz[0] * xx[2], zz[0] * xx[1] - zz[1] * xx[0]];
    const e = view.eye;
    const V = [xx[0], yy[0], zz[0], 0, xx[1], yy[1], zz[1], 0, xx[2], yy[2], zz[2], 0,
      -(xx[0] * e[0] + xx[1] * e[1] + xx[2] * e[2]), -(yy[0] * e[0] + yy[1] * e[1] + yy[2] * e[2]), -(zz[0] * e[0] + zz[1] * e[1] + zz[2] * e[2]), 1];
    const VP = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + j] * V[i * 4 + k]; VP[i * 4 + j] = s; }
    view.VP = VP; view.w = w; view.h = h;
    return VP;
  }
  function project(p) {
    const m = view.VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    if (w <= 0) return null; return [(x / w * 0.5 + 0.5) * view.w, (1 - (y / w * 0.5 + 0.5)) * view.h, w];
  }

  // ------------------------------------------------------------------------------------------------ a tag's place
  // centre, right and up vectors of the quad at record time t and clock time c (seconds)
  function pose(it, s, c) {
    if (s.mode === 'laid' || s.mode === 'down') {
      const u = s.u !== undefined ? s.u : 1, yy = it.landYaw;
      const x = it.x + (it.side === 'L' ? it.landX : 0), z = it.z + (it.side === 'L' ? it.landZ : 0);
      // the AI side's few words are whole sheets, not tags: larger, so a visitor walked back to them can read them
      const S = it.side === 'R' ? 2.6 : 1;
      const r = [S * Math.cos(yy), 0, S * Math.sin(yy)], up = [S * Math.sin(yy), 0, -S * Math.cos(yy)];
      // a laid word: lowered the last few centimetres onto the floor, as if put down
      return { C: [x, 0.006 + (1 - ease(u)) * 0.05 + (it.cell % 7) * 0.0004, z], R: r, U: up, A: s.mode === 'laid' || it.arrived ? ease(u) : 1, cord: null };
    }
    if (s.mode === 'hanging') {
      const drop = it.appear > -1e8 ? ease(s.u) : 1;
      const topY = H_CEIL - 0.25 - (H_CEIL - 0.25 - it.top) * drop + Math.sin(s.u * 9) * 0.02 * (1 - s.u);
      const sw = 0.045 * Math.sin(c * 0.7 + it.ph) + 0.02 * Math.sin(c * 1.9 + it.ph2);
      const tw = it.yaw0 + it.twist * (0.55 * Math.sin(c * 0.11 + it.ph2) + 0.2 * Math.sin(c * 0.37 + it.ph));
      const L = H_CEIL - topY;
      const ax = it.x, az = it.z;
      const tx = ax + Math.sin(sw) * L * 0.15, tz = az + Math.sin(sw * 0.7 + 0.3) * L * 0.08;
      // the rule's light is the size of the sheet of paper its word becomes on the floor in August
      const S = it.kind === 'rule' ? 2.4 : 1;
      let r = [S * Math.cos(tw), 0, S * Math.sin(tw)], up = [0, S, 0];
      // partly retracted: the tag slips on its cord and hangs askew
      if (s.tilted) { const a = 0.42 * ease(s.tilted), ca = Math.cos(a), sa = Math.sin(a); up = [-r[0] * sa, ca, -r[2] * sa]; r = [r[0] * ca, sa, r[2] * ca]; }
      if (S !== 1) return { C: [tx, topY - S * TAG_H / 2, tz], R: r, U: up, A: 1, cord: [ax, H_CEIL, az, tx, topY, tz] };
      return { C: [tx - up[0] * TAG_H / 2, topY - up[1] * TAG_H / 2, tz - up[2] * TAG_H / 2], R: r, U: up, A: 1, cord: [ax, H_CEIL, az, tx, topY, tz] };
    }
    // falling: a sheet let go flutters down, swinging side to side as it loses height, and lands flat
    const u = s.u, y0 = it.top - TAG_H / 2;
    const yc = y0 * (1 - u * u * (0.6 + 0.4 * u)) + 0.006 * u;
    const swing = Math.sin(u * 11 + it.ph) * (1 - u) * 0.6;
    const lx2 = it.x + it.landX * ease(u) + Math.sin(u * 11 + it.ph) * 0.22 * (1 - u);
    const lz2 = it.z + it.landZ * ease(u);
    const tilt = (Math.PI / 2) * ease(Math.min(1, u * 1.15)) + swing * (1 - u);
    const yy = it.yaw0 + (it.landYaw - it.yaw0) * ease(u) + Math.sin(u * 7) * 0.4 * (1 - u);
    const r = [Math.cos(yy), 0, Math.sin(yy)], fl = [Math.sin(yy), 0, -Math.cos(yy)];
    const up = [fl[0] * Math.sin(tilt), Math.cos(tilt), fl[2] * Math.sin(tilt)];
    return { C: [lx2, Math.max(0.006, yc), lz2], R: r, U: up, A: 1, cord: null };
  }

  // ------------------------------------------------------------------------------------------------ sound
  let ac = null, master = null, bed = null;
  function startSound() {
    if (ac) return;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 3; }
    bed = ac.createBufferSource(); bed.buffer = n; bed.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const g = ac.createGain(); g.gain.value = 0.05; bed.connect(lp); lp.connect(g); g.connect(master); bed.start();
    api.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = api.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  function paper(kind, pos) {
    if (!ac || ac.state !== 'running') return;
    const e = view.eye, dx = pos[0] - e[0], dz = pos[2] - e[2], dist = Math.hypot(dx, dz);
    const gain = Math.min(1, 2.2 / (1 + dist * 0.35));
    if (gain < 0.02) return;
    const now = ac.currentTime, src = ac.createBufferSource(); src.buffer = api.noise;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass';
    const g = ac.createGain(), pan = ac.createStereoPanner();
    const side = dx * Math.cos(yaw) + dz * Math.sin(yaw);
    pan.pan.value = clamp(side / 4, -1, 1);
    src.connect(bp); bp.connect(g); g.connect(pan); pan.connect(master);
    if (kind === 'lower') {        // a tag lowered on its cord: a short dry rustle
      bp.frequency.value = 2600; bp.Q.value = 0.8;
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.16 * gain, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
      src.start(now, Math.random() * 0.5, 0.3);
    } else if (kind === 'fall') {  // let go: a flutter, then the sheet meets the floor
      bp.frequency.value = 1800; bp.Q.value = 0.6;
      const T = 1.5 / speed;
      g.gain.setValueAtTime(0, now);
      for (let k = 0; k < 14; k++) g.gain.linearRampToValueAtTime((k % 2 ? 0.02 : 0.11) * gain, now + (k + 1) * T / 16);
      g.gain.linearRampToValueAtTime(0.0005, now + T);
      src.start(now, Math.random() * 0.3, T + 0.1);
      tap(now + T * 0.96, gain, 900);
    } else {                       // laid down
      bp.frequency.value = 1200; bp.Q.value = 0.7;
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.07 * gain, now + 0.04); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.4);
      src.start(now, Math.random() * 0.5, 0.5);
      tap(now + 0.32 / Math.max(1, speed), gain, 600);
    }
  }
  // the rule's light is lowered with a tone, not with paper: a model is heard as something other than the record
  function tone(pos) {
    if (!ac || ac.state !== 'running') return;
    const e = view.eye, dx = pos[0] - e[0], dz = pos[2] - e[2], dist = Math.hypot(dx, dz);
    const gain = Math.min(1, 2.6 / (1 + dist * 0.3)), now = ac.currentTime, pan = ac.createStereoPanner();
    pan.pan.value = clamp((dx * Math.cos(yaw) + dz * Math.sin(yaw)) / 4, -1, 1); pan.connect(master);
    for (const [f, a] of [[523.25, 0.05], [784, 0.028], [1046.5, 0.012]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(a * gain, now + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, now + 6);
      o.connect(g); g.connect(pan); o.start(now); o.stop(now + 6.1);
    }
  }
  function tap(at, gain, f) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 0.4, at + 0.06);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.12 * gain, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.12);
  }

  // ------------------------------------------------------------------------------------------------ draw
  const visible = [];   // indices drawn this frame, in instance order, for picking
  function frame(now) {
    const c = now / 1000, dt = last ? Math.min(0.1, c - last) : 0; last = c;
    const t0 = t;
    const vs = visit ? 0.25 : 1;      // the record slows while the visitor is walked back
    if (playing) { t = Math.min(END, t + dt * speed * vs); if (t >= END) { playing = false; syncPlay(); } }
    if (playing && t > t0) events(t0, t);
    // the head turns toward what the record just did, when the visitor has let go
    if (visit) {
      const k = 1 - Math.exp(-dt * 0.9), u = c - visit.start;
      if (u < visit.hold) {
        const target = visit.z + 2.2 - (Math.max(t, 0) * M + 2.2);
        walk += (Math.min(0, target) - walk) * k;
        const dx = visit.x - 0, dz = visit.z - view.eye[2];
        yaw += (clamp(Math.atan2(dx, -dz), -1.4, 1.4) - yaw) * k; pitch += (Math.atan2((visit.y || 0) - EYE, Math.hypot(dx, dz)) - pitch) * k;
      } else {
        walk += (0 - walk) * k; yaw += (-0.22 - yaw) * k; pitch += (-0.04 - pitch) * k;
        if (Math.abs(walk) < 0.05) { walk = 0; visit = null; }
      }
    } else if (attn && c - idleSince > 4) {
      const k = 1 - Math.exp(-dt * 1.3);
      yaw += (attn.yaw - yaw) * k; pitch += (attn.pitch - pitch) * k;
      if (c > attn.until) attn = null;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const VP = camera(canvas.clientWidth, canvas.clientHeight);
    gl.clearColor(0.018, 0.02, 0.026, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    const fog = canvas.clientWidth < 640 ? 0.026 : 0.021;

    gl.useProgram(roomProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(roomProg, 'uVP'), false, VP);
    gl.uniform3fv(gl.getUniformLocation(roomProg, 'uEye'), view.eye);
    gl.uniform1f(gl.getUniformLocation(roomProg, 'uFog'), fog);
    gl.uniform1f(gl.getUniformLocation(roomProg, 'uHarm'), harmZ);
    gl.uniform1f(gl.getUniformLocation(roomProg, 'uHarmOn'), t >= harmShown ? 1 : 0);
    const pool = new Float32Array(9);
    lights.forEach((it, i) => { pool.set([it.x + 0.25, it.z, clamp((t - it.appear) / 0.9, 0, 1)], i * 3); });
    gl.uniform3fv(gl.getUniformLocation(roomProg, 'uPool'), pool);
    gl.bindVertexArray(roomVAO); gl.drawArrays(gl.TRIANGLES, 0, roomArr.length / 4);

    // instances
    visible.length = 0; let k = 0, nl = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i], s = stateAt(it, t); if (!s) continue;
      if (Math.abs(it.z - view.eye[2]) > 150) continue;
      const wantRet = it.kind === 'nrc' && (it.arrived || (it.fall !== null && t >= it.fall + 0.6) || (it.tilt !== null && t >= it.tilt));
      if (wantRet !== !!it.faceRetracted) upload(it.cell, it, wantRet);
      const p = pose(it, s, c);
      it.pose = p;
      const o = k * 12;
      INST.set(p.C, o); INST.set(p.R, o + 3); INST.set(p.U, o + 6); INST[o + 9] = it.cell; INST[o + 10] = p.A; INST[o + 11] = (i === selected ? 1 : 0) + (it.kind === 'rule' ? 2 : 0);
      visible.push(i); k++;
      if (p.cord) { const g = it.kind === 'rule' ? 2 : 0; LINES.set([p.cord[0], p.cord[1], p.cord[2], g + (g ? 0.15 : 0.55), p.cord[3], p.cord[4], p.cord[5], g + (g ? 0.6 : 0.75)], nl * 8); nl++; }
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(labProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(labProg, 'uVP'), false, VP);
    gl.uniform3fv(gl.getUniformLocation(labProg, 'uEye'), view.eye); gl.uniform1f(gl.getUniformLocation(labProg, 'uFog'), fog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, labTex); gl.uniform1i(gl.getUniformLocation(labProg, 'uLab'), 0);
    gl.bindVertexArray(labVAO); gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, t >= harmShown ? labCount : harmFirst);
    if (t >= harmShown && harmFirst + 6 < labCount) gl.drawArrays(gl.TRIANGLES, harmFirst + 6, labCount - harmFirst - 6);
    gl.depthMask(true);

    gl.useProgram(lineProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(lineProg, 'uVP'), false, VP);
    gl.uniform3fv(gl.getUniformLocation(lineProg, 'uEye'), view.eye); gl.uniform1f(gl.getUniformLocation(lineProg, 'uFog'), fog);
    gl.bindVertexArray(lineVAO); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, LINES, 0, nl * 8);
    gl.drawArrays(gl.LINES, 0, nl * 2);
    gl.bindVertexArray(railVAO); gl.drawArrays(gl.LINES, 0, railCount);

    gl.useProgram(tagProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(tagProg, 'uVP'), false, VP);
    gl.uniform3fv(gl.getUniformLocation(tagProg, 'uEye'), view.eye); gl.uniform1f(gl.getUniformLocation(tagProg, 'uFog'), fog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(gl.getUniformLocation(tagProg, 'uAtlas'), 0);
    gl.bindVertexArray(tagVAO); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, INST, 0, k * 12);
    gl.uniform1f(gl.getUniformLocation(tagProg, 'uPass'), 0);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, k);
    // the rule's light, added: no depth written, so the paper and the room behind it show through
    gl.uniform1f(gl.getUniformLocation(tagProg, 'uPass'), 1); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, k);
    gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.BLEND);

    status();
    requestAnimationFrame(frame);
  }

  // what the record did between two times: sound, and a turn of the head toward the right side's words
  function events(a, b) {
    const laidNow = [], ruleNow = [];
    for (const it of items) {
      if (it.appear > a && it.appear <= b) {
        if (it.kind === 'rule') { tone([it.x, it.top, it.z]); ruleNow.push(it); continue; }
        paper(it.laid || it.arrived ? 'laid' : 'lower', [it.x, it.laid || it.arrived ? 0.2 : 1.5, it.z]);
        if (it.side === 'R') laidNow.push(it);
      }
      if (it.fall !== null && it.fall > a && it.fall <= b) { paper('fall', [it.x, 1.2, it.z]); if (!visit && Math.abs(it.z - view.eye[2]) < 40) look(it, 5); }
    }
    if (laidNow.length && last - idleSince > 3) {
      laidNow.sort((p, q) => p.z - q.z);
      const it = laidNow[Math.floor(laidNow.length / 2)];
      visit = { z: it.z, x: it.x, start: last, hold: 9 }; attn = null;
    } else if (ruleNow.length && last - idleSince > 3) {
      // the first thing ever to hang on the right is light: the head turns to it, and the record slows while it is lowered
      const it = ruleNow[0];
      visit = { z: it.z, x: it.x, y: it.top - TAG_H / 2, start: last, hold: 7 }; attn = null;
    }
  }
  function look(it, secs) {
    const dx = it.x - view.eye[0], dz = it.z - view.eye[2];
    const y = Math.atan2(dx, -dz), d = Math.hypot(dx, dz);
    attn = { yaw: clamp(y, -1.3, 1.3), pitch: -Math.atan2(EYE - 0.2, d) * 0.8, until: last + secs };
  }

  // ------------------------------------------------------------------------------------------------ the page around it
  const stat = $('#status');
  let lastStat = '';
  function status() {
    const k = counts(t);
    const s = fmtDay(Math.max(0, t)) + '|' + k.hanging + '|' + k.down + '|' + k.laid + '|' + k.hangingR + '|' + k.rule;
    if (s === lastStat) return; lastStat = s;
    stat.querySelector('[data-k="day"]').textContent = t < 0 ? 'Thu 1 Jan 2026' : fmtDay(Math.min(t, END - 0.01));
    stat.querySelector('[data-k="hanging"]').textContent = k.hanging;
    stat.querySelector('[data-k="down"]').textContent = k.down;
    stat.querySelector('[data-k="laid"]').textContent = k.laid;
    stat.querySelector('[data-k="hangingR"]').textContent = k.hangingR;
    stat.querySelector('[data-k="rule"]').textContent = k.rule;
    const sc = $('#scrub'); if (document.activeElement !== sc) sc.value = String(Math.max(0, t).toFixed(2));
  }
  function syncPlay() { $('#play').textContent = playing ? 'pause' : (t >= END ? 'again' : 'play'); }
  $('#play').addEventListener('click', () => { if (t >= END) t = -0.6; playing = !playing; syncPlay(); });
  $('#speed').addEventListener('click', () => { speed = speed === 1 ? 4 : speed === 4 ? 0.5 : 1; $('#speed').textContent = speed === 0.5 ? '½ day a second' : speed + (speed === 1 ? ' day a second' : ' days a second'); });
  $('#toMay').addEventListener('click', () => { t = dayOf('2026-05-20'); walk = 0; idleSince = 0; });
  $('#today').addEventListener('click', () => { walk = 0; yaw = -0.22; pitch = -0.04; });
  const sc = $('#scrub'); sc.max = String(END); sc.step = '0.05';
  sc.addEventListener('input', () => { t = +sc.value; idleSince = last; });

  // looking and walking
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; canvas.setPointerCapture(e.pointerId); idleSince = last; attn = null; visit = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    yaw = drag.yaw + dx * 0.005; pitch = clamp(drag.pitch + dy * 0.004, -0.9, 0.7); idleSince = last;
  });
  canvas.addEventListener('pointerup', (e) => { if (drag && !drag.moved) pick(e); drag = null; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); visit = null; walk = clamp(walk + e.deltaY * 0.01, -(Math.max(t, 0) * M + 14), 0); idleSince = last; }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w') walk = clamp(walk - 1.2, -(Math.max(t, 0) * M + 14), 0);
    else if (k === 'ArrowDown' || k === 's') walk = clamp(walk + 1.2, -(Math.max(t, 0) * M + 14), 0);
    else if (k === 'ArrowLeft' || k === 'a') yaw -= 0.12;
    else if (k === 'ArrowRight' || k === 'd') yaw += 0.12;
    else if (k === ' ') { playing = !playing; syncPlay(); }
    else if (k === 'Escape') close();
    else return;
    idleSince = last; attn = null; visit = null; e.preventDefault();
  });
  let hold = null;
  const holdWalk = (dir) => (e) => { e.preventDefault(); clearInterval(hold); hold = setInterval(() => { walk = clamp(walk + dir * 0.35, -(Math.max(t, 0) * M + 14), 0); idleSince = last; }, 40); };
  for (const [id, dir] of [['#walkBack', -1], ['#walkAhead', 1]]) {
    const b = $(id); b.addEventListener('pointerdown', holdWalk(dir)); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => clearInterval(hold));
  }

  // picking a tag: the ray against each drawn quad
  function pick(e) {
    const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = -1, bd = 1e9;
    for (const i of visible) {
      const p = items[i].pose; if (!p) continue;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => project([p.C[0] + p.R[0] * a * TAG_W / 2 + p.U[0] * b * TAG_H / 2,
        p.C[1] + p.R[1] * a * TAG_W / 2 + p.U[1] * b * TAG_H / 2, p.C[2] + p.R[2] * a * TAG_W / 2 + p.U[2] * b * TAG_H / 2]));
      if (corners.some((q) => !q)) continue;
      if (inside([mx, my], corners)) { const d = corners[0][2]; if (d < bd) { bd = d; best = i; } }
    }
    if (best < 0) {   // a near miss on a small far tag: the nearest projected centre within 22 px
      for (const i of visible) { const q = project(items[i].pose.C); if (!q) continue; const d = Math.hypot(q[0] - mx, q[1] - my); if (d < 22 && q[2] < bd + 1e6) { bd = d; best = i; } }
    }
    if (best >= 0) select(best); else close();
  }
  function inside(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  const panel = $('#panel'), pb = $('#panelBody');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function select(i) {
    selected = i; const it = items[i];
    let h = '';
    if (it.kind === 'nrc') {
      const r = it.r, ret = r.ret, page = 'https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/event-notification-reports/' + r.pages[0].slice(0, 4) + '/' + r.pages[0] + 'en';
      h += '<p class="meta">Event notification ' + r.n + ' · ' + esc(r.kind) + (r.st ? ' · ' + esc(r.st) : '') + '</p>';
      h += '<h3>' + esc(r.head) + '</h3>';
      h += '<p class="meta">' + esc(r.site || '') + '</p>';
      h += '<p><q>' + esc(r.first) + '</q></p>';
      h += '<table class="when">' +
        '<tr><td>said to the NRC</td><td data-v="nd">' + fmt(r.nd, true) + (r.nt ? ', ' + esc(r.nt) : '') + '</td></tr>' +
        (r.h !== null ? '<tr><td>after the event</td><td data-v="h">' + r.h + ' hours</td></tr>' : '') +
        '<tr><td>posted for the public</td><td data-v="pub">' + (r.pub ? fmt(r.pub, true) + ' (' + nDays(daysBetween(r.nd, r.pub)) + ')' : 'before 2026, on an earlier year’s log') + '</td></tr>' +
        (r.cfr ? '<tr><td>under</td><td>' + esc(r.cfr) + '</td></tr>' : '') + '</table>';
      if (ret) {
        h += '<h4>' + (ret.partial ? 'Partly retracted' : 'Retracted') + ', ' + fmt(ret.on, true) + ', by ' + esc(ret.by) + '</h4>';
        h += '<p><q>' + esc(ret.why) + '</q></p>';
        const arrived = !ret.partial && r.pub && ret.pub <= r.pub;
        h += '<p class="meta">' + (arrived ? 'Taken back before the public first read it: the report of ' + fmt(r.pub, true) + ' that first carried the notification carried its retraction too, so it never hung in public. It arrives lying'
          : 'On the public log from ' + fmt(ret.pub, true) + (r.pub ? ', ' + nDays(daysBetween(r.pub, ret.pub)) + ' after the notification was posted' : '')) +
          '. The NRC keeps a retracted notification on the record with its retraction (NUREG-1022, section 2.8).</p>';
      }
      h += '<p class="meta"><a href="' + page + '" rel="noopener">the NRC’s report for ' + fmt(r.pages[0], true) + '</a></p>';
    } else if (it.kind === 'rule') {
      const g = it.g, w = it.w;
      h += '<p class="meta">Under the US nuclear rule · a model, not a record</p>';
      h += '<h3>Had the maker been inside the duty</h3>';
      h += '<p>' + fmt(g.ev, true) + (w.bound === 'around' ? ' (around)' : '') + ', by the maker’s own account: <q>' + esc(w.quote) + '</q></p>';
      h += '<p>Were the maker inside a duty to report as the US nuclear rule fixes who is inside, by a public act and not by its own count, this word would have been owed within the rule’s ' + RULE.hours + ' hours, by ' + fmt(g.due, true) +
        ', and posted for the public as the NRC posts a power reactor’s call, ' + nDays(RULE.post_lag_days) + ' after it (the median of this year’s log): ' + fmt(g.pub, true) + ', ' + nDays(daysBetween(g.pub, D.right.harm)) + ' before the harm. At the pace of a research reactor’s call (median ' + nDays(RULE.post_lag_research_days) + ', ' + RULE.research_reactor_n + ' calls this year) it would have been posted on ' + fmt(g.pub_research, true) +
        (g.pub_research < D.right.harm ? ', still before the harm' : ', after the harm') + '. It hangs here as light because it was never said, lowered at the earlier pace.</p>';
      h += '<table class="when"><tr><td>said, by the maker’s account</td><td data-v="ev">' + fmt(g.ev, true) + '</td></tr><tr><td>owed, in the model</td><td data-v="due">' + fmt(g.due, true) + '</td></tr>' +
        '<tr><td>posted, in the model</td><td data-v="pub">' + fmt(g.pub, true) + ' to ' + fmt(g.pub_research, true) + '</td></tr><tr><td>made public, in fact</td><td>' + fmt(w.pub, true) + ', by the maker</td></tr></table>';
      h += '<h4>The limit of the model</h4><p>The nuclear duty reaches an operating reactor; a reactor being built or used for research is licensed apart, and the first word came from a training run, the stage of research. So this light shows what the rule would do with the word, not that the rule would reach it (the Field’s critique of its own study 99). Of the eight duties the Field read, ' +
        RULE.domains_owed_before_harm.length + ' would have made a word owed before the harm in this model and ' + RULE.domains_public_before_harm.length + ', the nuclear one, would have shown it to the public before the harm; the EU aviation rule would have made it owed by ' + fmt(RULE.aviation_first_due, true) + ' and published only counts.</p>';
      h += '<p class="meta"><a href="' + esc(D.sources.results99.url) + '" rel="noopener">the Field’s results99.json</a> (study 99) · the NRC’s posting days in this work’s <a href="record.json">record.json</a></p>';
    } else {
      const a = it.a;
      if (a.w) {
        h += '<p class="meta">The maker, in its own technical report · first known ' + fmt(a.ev, true) + (a.w.bound === 'around' ? ' (around)' : '') + '</p>';
        h += '<h3>' + esc(a.w.what) + '</h3>';
        h += '<p><q>' + esc(a.w.quote) + '</q></p>';
        if (a.w.settled) h += '<h4>Settled inside, ' + fmt(a.w.settled.on, true) + ', by ' + esc(a.w.settled.who) + '</h4><p><q>' + esc(a.w.settled.quote) + '</q></p>';
        else h += '<h4>Settled by no one</h4><p>No text names anyone to settle whether this word set off a duty to report (the Atelier, <i>Cannot Be Ruled Out</i>).</p>';
        h += '<p class="meta">Said to no one outside before the harm of 8 July. Made public by the maker on ' + fmt(a.pub, true) + ', ' + daysBetween(a.ev, a.pub) + ' days after it was known and ' + daysBetween(D.right.harm, a.pub) + ' days after the harm.</p>';
        const kp = D.right.kept.words[a.w.id];
        if (kp) h += '<h4>Kept until then</h4><p>In ' + esc(kp.holder) + '’s file, ' + esc(kp.name) + ': ' + esc(kp.seal) + '. Opened ' + kp.openings.map((o) => fmt(o.date, true) + ' by ' + esc(o.by) + ' (' + esc(o.what) + ')').join('; ') +
          '. <span class="meta">The Atelier, <a href="' + esc(D.sources.sealed.url) + '" rel="noopener">sealed.json</a>.</span></p>';
        h += '<p class="meta"><a href="' + esc(D.sources.doubt_texts.oaitr.url) + '" rel="noopener">the maker’s technical report</a> · as quoted in <a href="' + esc(D.sources.doubt.url) + '" rel="noopener">the Atelier’s doubt.json</a></p>';
      } else {
        h += '<p class="meta">' + esc(a.c.name) + ' · first told by ' + esc(a.c.who) + '</p>';
        h += '<h3>Told ' + fmt(a.pub, true) + '</h3>';
        h += '<p><q>' + esc(a.c.quote) + '</q></p>';
        h += '<p class="meta">' + (a.c.case === 'escape' ? 'The agents reached the internet on 8 July, by the maker’s date' : 'The agents’ posts began on 24 May, by the researchers’ dating') + '; the public first heard of it from ' + esc(a.c.who) + ', ' + daysBetween(a.ev, a.pub) + ' days later, not from the maker and not from any receiver a text names (the Field, study 96).</p>';
        h += '<p class="meta"><a href="' + esc(D.sources.cases96.url) + '" rel="noopener">the Field’s cases96.json</a></p>';
      }
    }
    pb.innerHTML = h; panel.hidden = false; panel.dataset.item = String(it.n);
  }
  function close() { selected = -1; panel.hidden = true; delete panel.dataset.item; }
  $('#close').addEventListener('click', close);

  // entering
  function enter(withSound) {
    $('#enter').hidden = true; if (withSound) startSound();
    if (ac && ac.state === 'suspended') ac.resume();
    playing = true; syncPlay(); idleSince = last;
  }
  $('#go').addEventListener('click', () => enter(true));
  $('#goQuiet').addEventListener('click', () => enter(false));
  $('#sound').addEventListener('click', () => { if (!ac) startSound(); else if (ac.state === 'running') ac.suspend(); else ac.resume(); });

  // for the check: read the page, move the record
  Object.assign(api, {
    t: () => t, set: (x) => { t = x; }, visiting: () => (visit ? { z: visit.z, x: visit.x } : null), play: (p) => { playing = p; syncPlay(); }, counts: (x) => counts(x === undefined ? t : x),
    items: () => items.map((it) => ({ n: it.n, side: it.side, kind: it.kind, arrived: !!it.arrived, appear: it.appear, fall: it.fall, tilt: it.tilt, z: it.z, x: it.x, top: it.top })),
    stateAt: (n, x) => { const it = items.find((i) => i.n === n); const s = it && stateAt(it, x); return s ? s.mode : null; },
    select: (n) => { const i = items.findIndex((x) => x.n === n); if (i >= 0) select(i); return i >= 0; }, close, walk: (m) => { walk = m; }, look: (y, p) => { yaw = y; pitch = p; attn = null; idleSince = 1e12; },
    screen: (n) => { const it = items.find((i) => i.n === n); return it && it.pose ? project(it.pose.C) : null; }, END,
  });
  syncPlay();
  requestAnimationFrame(frame);
})();
