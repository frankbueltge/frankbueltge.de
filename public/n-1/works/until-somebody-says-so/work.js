"use strict";
(() => {
const $ = s => document.querySelector(s), doc = document.documentElement; doc.classList.add("js");
const O = DATA.orders, QUIET = DATA.quiet_days * 1440, L = DATA.layers, DOOR = DATA.door;           // DOOR: left, top, right, bottom of the doorway in the picture
const stage = $("#stage"), view = $("#view"), cv = $("#gl"), hit = $("#hit"), word = $("#word"), say = $("#say"), acts = $("#acts"), doors = $("#doors"), card = $("#order");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

// ---- time. One second is one minute for the first hour and a half; after that it doubles its pace every ten seconds.
const HOLD = 90, DBL = 10;
const pace = s => s <= HOLD ? 1 : 2 ** ((s - HOLD) / DBL);
const inside = s => s <= HOLD ? s : HOLD + DBL / Math.LN2 * (2 ** ((s - HOLD) / DBL) - 1);           // real seconds in the room -> minutes since the order
const span = m => { m = Math.floor(m); if (m < 1) return "less than a minute"; if (m < 60) return m + (m === 1 ? " minute" : " minutes");
  if (m < 1440) { const h = Math.floor(m / 60), r = m % 60; return h + (h === 1 ? " hour" : " hours") + (r && h < 6 ? " " + r + " min" : ""); } const d = Math.floor(m / 1440); return d + (d === 1 ? " day" : " days"); };

// ---- the sun over the place of the order, m minutes after it
const height = (o, m) => Math.asin(clamp(o.sun[0] + o.sun[1] * Math.cos((o.sun[2] + m * .25) * Math.PI / 180), -1, 1)) * 180 / Math.PI;
const SKY = [[-18, .010, .35, .50, 1], [-12, .022, .30, .45, 1], [-7, .085, .34, .48, 1], [-3, .25, .62, .60, .95], [0, .42, .95, .74, .74], [5, .62, .98, .86, .80], [14, .82, .94, .95, 1], [35, 1, .92, .97, 1.04], [90, 1, .92, .97, 1.04]];
const SUN = [[-1, 0, 1, .42, .18], [2, .42, 1, .46, .20], [6, .85, 1, .62, .34], [14, 1.1, 1, .78, .54], [30, 1.2, 1, .90, .75], [90, 1.2, 1, .94, .84]];
const at = (T, x) => { x = clamp(x, T[0][0], T[T.length - 1][0]); let i = 1; while (T[i][0] < x) i++; const a = T[i - 1], b = T[i], t = (x - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map(k => mix(a[k], b[k], t)); };
function hour(alt) {                                                                                   // strength and colour of every source at one height of the sun
  const [si, ...sc] = at(SKY, alt), [ui, ...uc] = at(SUN, alt); return {sky: sc.map(c => c * si), sun: uc.map(c => c * ui), lamp: clamp((-1.5 - alt) / 4), alt};
}
const blend = (a, b, t) => ({sky: a.sky.map((v, i) => mix(v, b.sky[i], t)), sun: a.sun.map((v, i) => mix(v, b.sun[i], t)), lamp: mix(a.lamp, b.lamp, t), alt: mix(a.alt, b.alt, t)});
function light(o, m, speed) {                                                                          // when days pass faster than an eye should have to bear, they melt into their mean
  const now = hour(height(o, m)), f = calm ? (speed > 4 ? 1 : 0) : clamp((speed / 1440 - .16) / .34); if (!f) return now;
  if (!o.mean) { let s = null; for (let k = 0; k < 48; k++) { const h = hour(height(o, k * 30)); s = s ? blend(s, h, 1 / (k + 1)) : h; } o.mean = s; } return blend(now, o.mean, f);
}

// ---- the picture: one room, lit by each source alone, added up here
let gl, prog, U, tex = {}, ready = false;
const SUNS = [4, 10, 18, 28, 40, 55];
const STEPS = [0, 1, 2, 3, 4, 5, 6].flatMap(i => [i + "", i + "h"]).concat("7");                          // the door at fifteen angles
const src = n => "room/" + n + ".jpg";
function load(n) { return tex[n] || (tex[n] = new Promise(res => { const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch (e) { return res(null); } for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    tex[n] = t; res(t); }; im.onerror = () => res(null); im.src = src(n); })); }
function setup() {
  gl = cv.getContext("webgl", {alpha: false, antialias: false, powerPreference: "low-power"}); if (!gl) return false;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }; prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;uniform vec4 w;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5)*w.zw+w.xy;gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D t0,t1,t2,t3,t4,t5,t6,t7;uniform vec4 c0,c1,c2,c3,c4,c5,c6,c7,q;uniform float k,g,s,e;
    vec3 d(sampler2D t,vec4 c){if(c.x+c.y+c.z<1e-6)return vec3(0.);vec3 x=texture2D(t,v).rgb;float i=step(q.x,v.x)*step(v.x,q.z)*step(q.y,v.y)*step(v.y,q.w);return x*x*x*c.rgb*(c.a<0.?1.:1.-i*max(step(e,v.x),c.a));}   // a >= 0: a picture made with the door shut. It is left out where the door now stands open (right of e), and a fades it from the door itself
    float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+s)*43758.5453);}
    void main(){vec3 l=d(t0,c0)+d(t1,c1)+d(t2,c2)+d(t3,c3)+d(t4,c4)+d(t5,c5)+d(t6,c6)+d(t7,c7);l=1.-exp(-l*k);l=pow(l,vec3(.4545));l+=(r(gl_FragCoord.xy)+r(gl_FragCoord.xy+7.)-1.)*g;gl_FragColor=vec4(l,1.);}`));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false; gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  U = n => gl.getUniformLocation(prog, n); gl.uniform4f(U("q"), ...DOOR); for (let i = 0; i < 8; i++) gl.uniform1i(U("t" + i), i); return true;
}
const ANG = [0, 6, 15, 28, 44, 62, 80, 96];                                                               // as in room.py; where the free edge of the door is seen at each angle
function edge(d) { const i = Math.min(6, Math.floor(d * 7)), a = mix(ANG[i], ANG[i + 1], d * 7 - i) * Math.PI / 180, x = .5 + (Math.cos(a) - .5) * 5.6 / (5.6 - Math.sin(a)); return DOOR[0] + (DOOR[2] - DOOR[0]) * Math.max(0, x); }
let W = 0, H = 0, fit = {x: 0, y: 0, w: 1, h: 1}, zoom = 1;
function size() {
  stage.style.height = Math.max(480, innerHeight - (stage.getBoundingClientRect().top + scrollY)) + "px";
  W = view.clientWidth; H = view.clientHeight; const r = Math.min(devicePixelRatio || 1, 1.75); cv.width = Math.round(W * r); cv.height = Math.round(H * r); if (gl) gl.viewport(0, 0, cv.width, cv.height);
  const A = 1.6, a = W / H; fit = a > A ? {w: 1, h: A / a} : {w: a / A, h: 1};                          // the part of the picture that is seen: covered, the door always in the middle, the table always in sight
  fit.x = clamp((DOOR[0] + DOOR[2]) / 2 - fit.w / 2, 0, 1 - fit.w); fit.y = (1 - fit.h) * .8; place(); draw();
}
function frame(z) {                                                                                      // walking up to the doorway: the seen part shrinks towards its middle
  const cx = (DOOR[0] + .006 + DOOR[2]) / 2, cy = (DOOR[1] + DOOR[3]) / 2, w = fit.w / z, h = fit.h / z, q = clamp((z - 1) / (reach() - 1 || 1)); return {w, h, x: mix(fit.x + (fit.w - w) * ((cx - fit.x) / fit.w), cx - w / 2, q), y: mix(fit.y + (fit.h - h) * ((cy - fit.y) / fit.h), cy - h / 2, q)};
}
function reach() { const dw = (DOOR[2] - DOOR[0]) / fit.w * W, dh = (DOOR[3] - DOOR[1]) / fit.h * H; return Math.max(1.25, Math.min(Math.max(Math.min(560, W * .94) / dw, H * .98 / dh), W * .97 / dw * 1.02)); }
function place() {
  const f = frame(1), px = x => (x - f.x) / f.w * W, py = y => (y - f.y) / f.h * H; Object.assign(hit.style, {left: px(DOOR[0]) + "px", top: py(DOOR[1]) + "px", width: px(DOOR[2]) - px(DOOR[0]) + "px", height: py(DOOR[3]) - py(DOOR[1]) + "px"});
  const z = reach(), dw = (DOOR[2] - DOOR[0] - .012) / fit.w * W * z, dh = Math.min((DOOR[3] - DOOR[1]) / fit.h * H * z, H); Object.assign(word.style, {width: dw * .86 + "px", height: dh * .92 + "px", left: W / 2 - dw * .43 + "px", top: H / 2 - dh * .46 + "px"});
  const p = word.firstElementChild; if (!p.textContent && !p.children.length) return; const small = p.dataset.small; p.style.width = small ? "60%" : ""; let lo = 13, hi = small ? 34 : Math.min(62, dw * .112); const maxh = dh * .86, maxw = p.clientWidth;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; p.style.fontSize = m + "px"; (p.scrollHeight <= maxh && p.scrollWidth <= maxw + 1) ? lo = m : hi = m; } p.style.fontSize = lo + "px";
}
const S = {n: 0, on: false, s: 0, phone: 0, phoneTo: 0, door: 0, doorTo: 0, walk: 0, walkTo: 0, state: "intro", early: 0, there: 0, m: 0, over: false};
const need = () => ["sky0", "lamp0", "phone", "sky7", "lamp7", "sunopen", ...SUNS.map(a => "sun" + String(a).padStart(2, "0"))];
function draw() {
  if (!ready) return; const o = O[S.n], h = S.state === "intro" ? {sky: [.10, .13, .20], sun: [0, 0, 0], lamp: 1.5, alt: -30} : light(o, S.m, S.doorTo ? 1 : pace(S.s)), d = S.door * 14, i = Math.min(13, Math.floor(d)), t = d - i, use = [], gone = ease(clamp(S.door / .6)), lw = h.lamp * mix(.62, 1, clamp(S.door * 6));
  const has = n => tex[n] && !(tex[n] instanceof Promise), add = (n, c, w, a = -1) => { if (w > 1e-4 && has(n)) use.push([tex[n], c.map(v => v * w * L[n]), a]); }, LAMP = [1, .62, .30], PH = [.74, .88, 1.06];
  const day = clamp((h.alt + 4) / 8), ka = mix(mix(46, 32, day), mix(.72, 2.5, clamp((h.alt + 9) / 9)), Math.pow(S.door, .35));    // the eye: wide in the dark room, narrow before the open door
  if (S.door === 0) { add("sky0", h.sky, 1); add("lamp0", LAMP, lw); }
  else if (STEPS.every(x => has("sky" + x) && has("lamp" + x))) { const a = STEPS[i], b = STEPS[i + 1]; add("sky" + a, h.sky, 1 - t); add("sky" + b, h.sky, t); add("lamp" + a, LAMP, lw * (1 - t)); add("lamp" + b, LAMP, lw * t); }
  else { const e = ease(S.door); add("sky0", h.sky, 1 - e); add("sky7", h.sky, e); add("lamp0", LAMP, lw * (1 - e)); add("lamp7", LAMP, lw * e); }                                             // the pictures in between have not come yet
  const su = h.sun[0]; if (su > 0) { const a = clamp(h.alt, 4, 55); let j = 0; while (j < 4 && SUNS[j + 1] < a) j++; const q = clamp((a - SUNS[j]) / (SUNS[j + 1] - SUNS[j])), nm = x => "sun" + String(x).padStart(2, "0");
    const e = ease(clamp((S.door - .86) / .14)); add(nm(SUNS[j]), h.sun, (1 - q) * (1 - e), gone); add(nm(SUNS[j + 1]), h.sun, q * (1 - e), gone); add("sunopen", h.sun, e * .8); }
  add("phone", PH, S.phone * mix(7, 3, day) * (S.state === "intro" ? 0 : 1) * (S.door ? 1 + 6 * S.door : 1), gone);
  const f = frame(zoom); gl.uniform4f(U("w"), f.x, f.y, f.w, f.h); gl.uniform1f(U("k"), ka); gl.uniform1f(U("g"), .016); gl.uniform1f(U("e"), edge(S.door)); gl.uniform1f(U("s"), calm ? 0 : Math.random() * 10);
  for (let j = 0; j < 8; j++) { const x = use[j]; gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, (x || use[0] || [null])[0]); gl.uniform4fv(U("c" + j), x ? [...x[1], x[2]] : [0, 0, 0, -1]); }
  gl.drawArrays(gl.TRIANGLES, 0, 3); word.style.color = h.alt > -3 ? "#0c0b0a" : "#f4f1ea";
}

// ---- sound: the air of a room, the air outside, a latch, and a machine's voice. Nothing that could be taken for an alarm.
let ac, air, out_, hum, voice = new Audio(), quiet = false; voice.preload = "none";
function sound() {
  if (ac) return ac.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C();
  const b = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), x = b.getChannelData(0); let l = 0; for (let i = 0; i < x.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; x[i] = l * 3.2; } for (let i = 0; i < 4000; i++) x[i] = mix(x[x.length - 4000 + i], x[i], i / 4000);
  const mk = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(ac.destination); s.start(); return g; };
  air = mk("lowpass", 210, .3); out_ = mk("bandpass", 900, .25); hum = ac.createGain(); hum.gain.value = 0; for (const [f, v] of [[60, 1], [120, .35]]) { const w = ac.createOscillator(), g = ac.createGain(); w.frequency.value = f; g.gain.value = v; w.connect(g).connect(hum); w.start(); } hum.connect(ac.destination);
}
function levels() { if (!ac) return; const t = ac.currentTime, on = quiet || S.state === "intro" ? 0 : 1; air.gain.setTargetAtTime(on * mix(.16, .05, S.doorTo), t, .5); hum.gain.setTargetAtTime(on * mix(.010, .003, S.doorTo), t, .5); out_.gain.setTargetAtTime(on * S.doorTo * .42, t, .25); voice.volume = quiet ? 0 : 1; }
function latch(v) { if (!ac || quiet) return; for (const [d, f, g] of [[0, 1700, .30], [.055, 620, .42], [.075, 240, .5]]) { const s = ac.createBufferSource(), n = ac.sampleRate * .05 | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9); const fl = ac.createBiquadFilter(), a = ac.createGain(); fl.type = "bandpass"; fl.frequency.value = f; fl.Q.value = 2.2; a.gain.value = g * v; s.buffer = b; s.connect(fl).connect(a).connect(ac.destination); s.start(ac.currentTime + d); } }
function speak() { voice.pause(); voice.src = "voice/" + String(S.n + 1).padStart(2, "0") + ".mp3"; voice.volume = quiet ? 0 : 1; voice.play().catch(() => {}); }

// ---- what happens
const put = (el, t) => { el.replaceChildren(...t.split("\u2588").flatMap((x, i) => { if (!i) return [x]; const b = document.createElement("span"); b.className = "bl"; b.setAttribute("role", "img"); b.setAttribute("aria-label", "(left out)"); return [b, x]; })); };
const btn = (...xs) => { const had = acts.contains(document.activeElement) || document.activeElement === hit; acts.replaceChildren(...xs.map(([t, f, q]) => { const b = document.createElement("button"); b.className = "b" + (q ? " q" : ""); b.textContent = t; b.onclick = f; return b; })); if (had && acts.firstChild) acts.firstChild.focus({preventScroll: true}); };
const seen = new Set();
function row() { doors.hidden = false; if (!doors.children.length) { O.forEach((o, i) => { const b = document.createElement("button"); b.append(document.createElement("i")); b.onclick = () => begin(i); doors.append(b); }); const s = document.createElement("button"); s.id = "snd"; s.onclick = () => { quiet = !quiet; levels(); row(); }; doors.append(s); }
  O.forEach((o, i) => { const b = doors.children[i]; b.className = (i === S.n ? "now " : "") + (seen.has(i) ? "seen" : ""); b.setAttribute("aria-label", "Order " + (i + 1) + " of " + O.length + (seen.has(i) ? ", opened" : "")); }); $("#snd").textContent = quiet ? "Sound off" : "Sound on"; }
function begin(n) {
  sound(); voice.pause(); if ($("#intro").classList.contains("on")) { $("#intro").classList.remove("on"); $("#bar").hidden = false; size(); } Object.assign(S, {n, s: 0, m: 0, on: false, state: "order", door: 0, doorTo: 0, walk: 0, walkTo: 0, phone: 1, phoneTo: 1, over: false}); zoom = 1; word.classList.remove("on"); word.style.opacity = 0; hit.hidden = true; levels(); row();
  const o = O[n]; card.firstElementChild.textContent = "Order " + (n + 1) + " of " + O.length + (o.home ? ", sent to every phone in the area" : ", sent to every phone in the area. You have left home, and the room you wait in is not yours."); put(card.lastElementChild, o.order); card.classList.add("on"); say.textContent = "";
  btn([n ? "Wait" : "Put the phone down", enter]); preload();
}
function enter() { card.classList.remove("on"); S.state = "room"; S.on = true; S.phoneTo = 1; hit.hidden = false; room(); }
function room() { btn(["Open the door", open], ["Read the order again", again, 1]); }
function again() { card.classList.add("on"); btn(["Put the phone down", () => { card.classList.remove("on"); room(); }]); S.phoneTo = S.phone = 1; S.lit = performance.now(); }
function open() {
  if (S.state !== "room") return; S.state = "open"; S.on = false; S.doorTo = 1; hit.hidden = true; card.classList.remove("on"); latch(1); levels(); const o = O[S.n], p = word.firstElementChild, there = S.m >= o.min;
  if (there) { delete p.dataset.small; put(p, o.word); S.there++; seen.add(S.n); row(); setTimeout(() => S.state === "open" && S.doorTo && speak(), calm ? 300 : 1900); const w = S.m - o.min;
    say.textContent = "Written " + span(o.min) + " after the order, and sent to no phone. It had been standing here for " + span(w) + ".";
    btn(S.n < O.length - 1 ? ["Next order", () => begin(S.n + 1)] : ["How it ended", end], ["Hear it again", speak, 1]); }
  else { p.dataset.small = 1; p.textContent = "Nobody has said it yet."; S.early++; say.textContent = "You opened " + (S.m < 1 ? "at once" : "after " + span(S.m)) + ". The order still holds."; btn(["Close the door and wait", shut], ["Next order", () => begin((S.n + 1) % O.length), 1]); }
  word.classList.add("on"); S.walkTo = there ? 1 : .35; place();
}
function shut() { S.doorTo = 0; S.walkTo = 0; S.state = "shutting"; levels(); setTimeout(() => latch(.9), calm ? 0 : 900); btn(); say.textContent = ""; }
function end() { const e = S.early, t = seen.size; say.textContent = t + " of " + O.length + " doors opened after the word was written" + (e ? ", " + e + (e === 1 ? " time" : " times") + " before it was." : ".") + " Nobody in those places was told by phone."; btn(["Read about it", () => $("main").scrollIntoView({behavior: calm ? "auto" : "smooth"})], ["From the beginning", () => begin(0), 1]); }
function tick(o) {
  if (S.over) return; const lim = o.min + (o.next ? o.next[0] * 1440 : QUIET); if (S.m >= lim) { S.m = lim; S.over = true; S.on = false;
    if (o.next) { S.phoneTo = 1; S.lit = Infinity; } else S.phoneTo = 0; say.textContent = o.next ? "After " + span(lim) + " the phone lights up. " + (o.next[1] === "person" ? "It is about somebody else." : "It is another order to stay inside, because of another street.") : "After " + span(lim) + " the phone is still dark. This office did not write to this place again."; return; }
  say.textContent = (o.home ? "Inside for " : "Away for ") + span(S.m) + ".";
}
let last = 0;
function loop(t) {
  const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; const o = O[S.n]; let live = S.on;
  if (S.on) { S.s += dt; S.m = inside(S.s); tick(o); if (S.phoneTo && !S.over && S.s > 9 && !card.classList.contains("on") && !(S.lit > t - 9000)) S.phoneTo = 0; }
  const go = (k, to, r) => { if (S[k] !== S[to]) { S[k] = calm ? S[to] : S[k] < S[to] ? Math.min(S[to], S[k] + dt * r) : Math.max(S[to], S[k] - dt * r); live = true; } };
  go("phone", "phoneTo", 1.4); go("door", "doorTo", .85); if (S.door > .6 || !S.walkTo) go("walk", "walkTo", S.walkTo ? .42 : 1.1);
  zoom = Math.exp(Math.log(reach()) * ease(S.walk)); if (word.classList.contains("on")) { const a = clamp((S.door - .55) / .4); word.style.opacity = a; const z = reach(), sc = zoom / z, c = frame(zoom), cx = (DOOR[0] + .006 + DOOR[2]) / 2, cy = (DOOR[1] + DOOR[3]) / 2; word.style.transform = `translate(${((cx - c.x) / c.w - .5) * W}px,${((cy - c.y) / c.h - .5) * H}px) scale(${sc * (word.firstElementChild.dataset.small ? 1.6 : 1)})`; if (!a && !S.doorTo) word.classList.remove("on"); }
  if (S.state === "shutting" && S.door === 0) { S.state = "room"; S.on = true; hit.hidden = false; room(); }
  if (live || t - (loop.d || 0) > 90) { loop.d = t; draw(); } requestAnimationFrame(loop);
}
let pre = false; function preload() { if (pre || !gl) return; pre = true; for (const x of STEPS) { load("sky" + x); load("lamp" + x); } }
voice.addEventListener("error", () => {});
hit.onclick = open; 
addEventListener("resize", size); new ResizeObserver(() => { if (view.clientWidth !== W || view.clientHeight !== H) size(); }).observe(view); document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) { voice.pause(); ac && ac.suspend(); } else if (ac) ac.resume(); });
if (setup()) { Promise.all(need().map(load)).then(x => { if (x.every(Boolean)) { ready = true; cv.hidden = false; size(); $("#still").remove(); } else stage.classList.add("flat"); requestAnimationFrame(loop); }); } else { stage.classList.add("flat"); requestAnimationFrame(loop); }   // flat: no graphics chip, one still picture, everything else works
size();
// for checking, and for a room that is entered at a given order: #5
window.room = {S, begin, enter, open, shut, height, inside, light, O, go: (n, m) => { begin(n); enter(); S.s = m <= HOLD ? m : HOLD + DBL * Math.log2(1 + (m - HOLD) * Math.LN2 / DBL); S.m = m; }};
const from = +location.hash.slice(1); $("#go").onclick = () => begin(from >= 1 && from <= O.length ? from - 1 : 0);
})();
