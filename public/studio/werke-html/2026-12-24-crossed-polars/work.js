/* CROSSED POLARS, the visit: the clock over the readings, the camera, the visitor's two hands (turn, knock), the words. Apache-2.0. */
(function () {
'use strict';
const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('ice');
const M = window.Mountain(window.MOUNTAIN), L = M.left, R = M.right, day = M.dayOf, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const iso = d => M.date(d).toISOString().slice(0, 10), MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const long = d => { const t = M.date(d); return t.getUTCDate() + ' ' + MONTH[t.getUTCMonth()] + ' ' + t.getUTCFullYear(); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let I = null; try { I = window.CROSSED.Ice(canvas); } catch (e) { console.error(e); }
const START = day('1999-10-12'), END = M.last, SECOND = R.first;

/* what the page counts itself, from the readings */
const WINTERS = []; for (let y = 1999; y <= 2025; y++) WINTERS.push({ y, left: L.closes(y), right: R.closes(y) });
const newYears = h => { const o = []; for (let y = 1999; y <= 2025; y++) { const d = day(y + '-01-01'), a = h.at(d); if (a.state === 'open' || a.state === 'closed') o.push({ y, d, state: a.state, gap: a.gap, closed: h.closes(y) }); } return o; };
const NY = newYears(L), lastMet = h => { for (let i = WINTERS.length - 1; i >= 0; i--) { const c = WINTERS[i][h === L ? 'left' : 'right']; if (c != null) return c; } };
const FIRST = L.closes(2000), BACK = L.closes(2004), LAST_R = lastMet(R), LAST_L = lastMet(L);
/* the first day on which the foot of the first hole reads thawed: from then on it holds no ice from before the readings began */
const footOpen = (h, d) => h.T[(Math.floor(d) - h.first) * h.Z + h.Z - 1] >= 0, GONE = (() => { let d = L.first; while (!footOpen(L, d)) d++; return d; })();
const PAIR = day('2023-01-01');
const m1 = x => (Math.round(x * 10) / 10).toFixed(1);

/* the words, and the days on which the clock stands still for them */
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const HALTS = [
  { d: FIRST, s: 4.4, t: long(FIRST) + '. The two have met. The mountain is closed.', met: L },
  { d: day('2000-10-14'), s: 3.6, t: 'October 2000. The summer has thawed almost five metres again. The frost starts over.' },
  { d: day('2003-10-26'), s: 3.6, t: 'After the summer of 2003 the thaw stands at eight and a half metres.' },
  { d: BACK + 6, s: 4.2, t: 'The frost came back. The old ice did not.' },
  { d: SECOND + 26, s: 3.8, t: 'Since August 2019 a second hole has been read, about twenty metres away and deeper.' },
  { d: L.closes(2021), s: 3.8, t: 'In the first hole they met in January 2019, in February 2020, in March 2021.', met: L },
  { d: LAST_R, s: 5.2, t: long(LAST_R) + '. In the second hole they meet, by a few thousandths of a degree. They have not met there since.', met: R },
  { d: GONE, s: 4.2, t: 'January 2023. In the first hole the last of the old ice has thawed.' },
  { d: LAST_L, s: 5, t: long(LAST_L) + '. The first hole freezes to its foot once more. It has not since.', met: L },
  { d: day('2024-03-20'), s: 4.4, t: 'Winter 2024. In the second hole the frost stops after about a metre.' },
  { d: day('2025-06-22'), s: 4.8, t: 'June 2025. In the first hole the frost ends less than two metres above the foot. In the second it ends almost thirteen metres above the ice.' },
  { d: END, s: 1e9, t: long(END) + ', the last published reading. Fifteen metres have thawed in the second hole. The first is too short to tell.' }];

/* seconds for each winter: how long the freezing takes on the screen, and the summer after it */
const PACE = { 1999: [3, 2], 2000: [11, 3.2], 2001: [4, 2], 2002: [2.2, 1.6], 2003: [2.6, 5], 2004: [4, 2.4], 2009: [2, 1.6], 2015: [1.8, 3], 2016: [2.4, 2], 2017: [2, 1.8], 2018: [2, 2], 2019: [2.8, 2.6], 2020: [4.6, 3], 2021: [4.8, 3], 2022: [5.4, 4], 2023: [7.5, 4.6], 2024: [7.5, 5], 2025: [7.5, 5] };
const speed = d => { const y = M.winterOf(d), a = day((y - 1) + '-10-01'), c = L.closes(y) || day(y + '-06-01'), b = day(y + '-09-30'), p = PACE[y] || [1.5, 1.3], mid = clamp(c + 4, a + 30, b - 40); return d < mid ? (mid - a) / p[0] : (b - mid) / p[1]; };

const S = { phase: 'gate', d: START, v: 0, run: false, halt: null, haltLeft: 0, done: new Set(), angle: .32, spin: 0, melt: 0, gate: 1, cam: null, pulses: [], ny: -1, nyWait: 0, sound: null, ear: false, last: 0, frame: 0, manual: false, wasGap: [null, null], said: '', knocks: 0 };

/* the place: how wide the window is, how far one stands off */
let W = 12, MU = 1.6, H = 1, w = 1, dpr = 1, floorPx = 0, topPx = 0, sill = 0;
function size() {
  const r = stage.getBoundingClientRect(); w = Math.max(280, r.width); H = Math.max(300, r.height); const tall = w / H < .8;
  dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (w * H))); const cw = Math.round(w * dpr), ch = Math.round(H * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  topPx = $('state').offsetHeight; sill = tall ? clamp(H * .30, 214, 268) : H < 500 ? 122 : clamp(H * .235, 158, 214); floorPx = H - sill;
  const ppm = (floorPx - topPx) / 24.1, share = mix(.93, .60, ease(.7, 1.5, w / H)); MU = tall ? 1 : 1.6; W = clamp((share * w / ppm - MU) / 2, 3.2, 16);
  title(); fit();
}
/* a long sentence raises the floor, so that words never stand on the ice */
function fit() { if (!$('band').hidden) floorPx = H - Math.max(sill, $('band').offsetHeight); }
function want() {
  const tall = w / H < .8, both = ease(SECOND - 12, SECOND + 60, S.d), one = -(W + MU) / 2; let deep = 9.6;
  deep = mix(deep, 11.2, ease(day('2003-06-01'), day('2003-10-01'), S.d)); deep = mix(deep, 13.7, ease(day('2015-05-01'), day('2015-10-01'), S.d)); deep = mix(deep, 23.5, both);
  const lift = .55, space = floorPx - topPx; let ppm = space / (deep + lift); if (both < 1) ppm = Math.min(ppm, mix((tall ? .97 : .80) * w / W, 1e9, both)); 
  const gate = S.phase === 'gate' ? 1 : 0; const fl = gate ? gateFloor() : floorPx; if (gate) ppm = Math.min((fl - topPx) / 8.2, (tall ? .97 : .80) * w / W);
  return { cx: mix(one, 0, both), ppm, floor: fl, top: -(topPx / ppm) - lift };
}
const gateFloor = () => clamp(H - $('gate').offsetHeight - 6, H * .42, H * .8);
/* the title is ice: its letters go to the picture as a mask */
const cv = document.createElement('canvas');
function title() {
  if (!I) return; const k = Math.min(1, 1600 / w), tw = Math.round(w * k), th = Math.round(H * k); cv.width = tw; cv.height = th; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, tw, th); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const f = px => '900 extra-condensed ' + px + 'px Archivo, "Arial Narrow", sans-serif'; const tall = w / H < .8, lines = tall ? ['CROSSED', 'POLARS'] : ['CROSSED POLARS']; x.font = f(200); const widest = Math.max(...lines.map(t => x.measureText(t).width)); const px = 200 * Math.min((tall ? .90 : .84) * tw / widest, th * (tall ? .16 : .30) / 145); x.font = f(px); try { x.letterSpacing = (px * .012) + 'px'; } catch (e) { /* older browsers set it solid */ }
  const y0 = topPx * k + (tall ? .052 : .060) * th + px * .74; lines.forEach((t, i) => x.fillText(t, tw / 2, y0 + i * px * .84)); I.mask(cv);
}
const paneX = k => (k ? 1 : -1) * (W + MU) / 2;
const open = () => ease(SECOND, SECOND + 24, S.d);

/* a knock: how far the ice carries it from where one knocks, up and down */
function knock(k, z) {
  const h = k ? R : L, i = Math.floor(S.d) - h.first; if (i < 0 || i >= h.days) return null; const a = h.at(S.d); if (a.state !== 'open' && a.state !== 'closed') return null;
  const row = i * h.Z, c = clamp(Math.round(z * 10), 0, h.Z - 1), pan = (k ? .35 : -.35) * open(); const solid = q => h.T[row + q] < 0; S.knocks++;
  if (!solid(c)) { if (S.sound) S.sound.knock(0, 'thawed', pan); S.pulses.push({ k, z: c / 10, up: 0, down: 0, t: 0, dead: true }); return { from: c / 10, ends: 'thawed', reach: 0 }; }
  let b = c, u = c; while (b < h.Z - 1 && solid(b + 1)) b++; while (u > 0 && solid(u - 1)) u--; const ends = b >= h.Z - 1 ? 'rock' : 'water', reach = (b - c) / 10;
  if (S.sound) S.sound.knock(Math.max(reach, .3), ends, pan); S.pulses.push({ k, z: c / 10, up: u / 10, down: b / 10, t: 0, ends }); return { from: c / 10, ends, reach, to: b / 10 };
}
function rings() {
  I.state.fill(0, 512 * 4); for (const p of S.pulses) { if (p.dead) continue; const r = p.t * 11, fade = Math.exp(-p.t * .55);
    for (let z = Math.floor(p.up * 10); z <= Math.ceil(p.down * 10); z++) { const q = Math.abs(z / 10 - p.z), g = Math.exp(-(((q - r) / .62) ** 2)) + .30 * Math.exp(-Math.max(0, r - q) * .9) * (r > q ? 1 : 0); const c = ((p.k + 2) * 256 + z) * 4; I.state[c] = Math.max(I.state[c], g * fade); } }
}
function sky() { const t = M.date(S.d), n = (Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5, s = .5 - .5 * Math.cos((n - 10) / 365.25 * 2 * Math.PI); return [mix(.050, .25, s), mix(.072, .245, s), mix(.112, .225, s)]; }
function draw() {
  if (!I) return; M.fill(I.state, clamp(S.d, 0, END)); rings(); const c = S.cam, y = M.winterOf(S.d) - 1998;
  I.draw({ W, M: MU, open: open(), angle: S.angle, year: y, melt: S.melt, gate: S.gate, sky: sky(), cx: c.cx, top: c.top, ppm: c.ppm * dpr, floor: c.floor * dpr });
}

/* one line for each hole */
const lineFor = (h, name) => { const a = h.at(S.d); return a.state === 'no hole yet' ? '' : a.state === 'not read' ? name + ' not read' : a.state === 'closed' ? name + ' closed' : name + (footOpen(h, S.d) ? ' open to its foot' : ' open by ' + m1(a.gap) + ' m'); };
function words() {
  $('date').textContent = long(S.d); $('when').value = Math.floor(S.d); $('when').setAttribute('aria-valuetext', long(S.d));
  $('first').textContent = lineFor(L, 'First hole'); $('second').textContent = S.d >= SECOND ? lineFor(R, 'Second hole') : '';
}
function say(t) { if (S.said === t) return; S.said = t; const e = $('say'); if (!t) { e.classList.remove('in'); return; } e.textContent = t; e.classList.add('in'); fit(); }
function tones() {
  if (!S.sound) return; const k = S.d >= SECOND ? 1 : 0, h = k ? R : L, a = h.at(S.d), live = S.run || S.halt || S.phase === 'end' || S.phase === 'told'; if (S.phase === 'gate') return;
  if (a.state === 'open' && a.frost > 0 && live) S.sound.edges(a.frost, a.ice || h.bottom, 1); else S.sound.edges(0, a.state === 'open' && live ? (a.ice || h.bottom) : 0, .45);
}

let crackDebt = 0, dripDebt = 0, before = [null, null];
function weather(dt) {
  if (!S.sound || !(S.run || S.phase === 'told')) return; [L, R].forEach((h, k) => { const a = h.at(S.d), f = a.state === 'closed' ? h.bottom : a.state === 'open' ? a.frost : null; const p = before[k]; before[k] = { f, gap: a.gap, state: a.state }; if (!p || f == null || p.f == null) return;
    if (a.gap < p.gap) crackDebt += (p.gap - a.gap) * 16; if (a.gap > p.gap) dripDebt += (a.gap - p.gap) * 3.2; });
  crackDebt = Math.min(crackDebt, 40); let n = Math.min(crackDebt, Math.max(dt * 34, Math.random() < crackDebt ? 1 : 0)); while (n >= 1 || Math.random() < n) { S.sound.crack(Math.random() * 1.6 - .8, 0, false); crackDebt--; n--; if (n <= 0) break; }
  dripDebt = Math.min(dripDebt, 9); if (dripDebt > 0 && Math.random() < dt * 9) { S.sound.drip(Math.random() * 1.4 - .7); dripDebt--; }
}

function step(dt) {
  if (S.phase === 'gate') { S.gate = 1; S.melt = 0; }
  else if (S.melt < 1) { S.melt = Math.min(1, S.melt + dt / 1.9); if (S.melt >= 1) S.gate = 0; }
  if (S.halt) { S.haltLeft -= dt; if (S.haltLeft <= 0) { S.halt = null; say(''); } }
  else if (S.run && S.phase === 'run' && S.melt > .45) {
    const target = speed(S.d); let brake = 1; for (const h of HALTS) if (!S.done.has(h) && h.d > S.d) { brake = clamp((h.d - S.d) / (target * 1.1), .10, 1); break; }
    S.v += (target * brake - S.v) * Math.min(1, dt * 5); let to = S.d + S.v * dt;
    for (const h of HALTS) if (!S.done.has(h) && S.d <= h.d && to >= h.d) { to = h.d; S.done.add(h); S.halt = h; S.haltLeft = h.s; S.v = 0; say(h.t); if (h.met) meet(h.met, h.d); break; }
    S.d = Math.min(to, END); if (S.d >= END) ended();
  }
  if (S.phase === 'years') years(dt); if (S.phase === 'told') told(dt);
  S.spin *= Math.exp(-dt * 2.6); S.angle += (S.spin + (still || S.drag ? 0 : .030)) * dt;
  for (const p of S.pulses) p.t += dt; S.pulses = S.pulses.filter(p => p.t < 4.5);
  const c = want(); if (!S.cam) S.cam = c; const q = 1 - Math.exp(-dt * 1.7); for (const n in c) S.cam[n] += (c[n] - S.cam[n]) * q;
  weather(dt); tones();
}
/* the two have met: from the depth where the last thawed rock froze a stroke runs through the ice, up and down, and the tone lands there */
function meeting(h, d) { const a = h.at(d - 1); return a.state === 'open' ? (a.frost || a.ice || 2) : 3; }
function meet(h, d) { const z = meeting(h, d), k = h === R ? 1 : 0; S.pulses.push({ k, z, up: 0, down: h.bottom, t: 0, ends: 'rock' }); if (S.sound) S.sound.met(z, (k ? .35 : -.35) * open()); }
function ended() { S.phase = 'end'; S.run = false; $('play').textContent = 'Run'; $('play').setAttribute('aria-pressed', 'false'); act('Knock on every New Year’s Day'); }

/* every New Year's Day on which the first hole was read, one knock each */
function startYears() { S.phase = 'years'; S.ny = -1; S.nyWait = .2; S.halt = null; say(''); act(''); if (S.sound) S.sound.edges(0, 0, 0); }
function years(dt) {
  S.nyWait -= dt; if (S.nyWait > 0) return; S.ny++;
  if (S.ny < NY.length) { const n = NY[S.ny]; S.d = n.d; if (!S.ny) S.cam = want(); S.pulses = []; knock(0, .1); S.nyWait = S.ny < 3 ? 1.75 : S.ny > NY.length - 4 ? 1.9 : 1.05; return; }
  S.phase = 'free'; S.d = day('2025-01-01'); say(verdict()[0]); act('Could one have told?'); S.next = 1;
}
/* one New Year's Day and two gaps, twenty metres apart: the clock runs on to April, the wider one closes, the other does not */
function told(dt) {
  if (S.told === 2) { S.d = Math.min(LAST_L, S.d + dt * (LAST_L - PAIR) / 5.5); if (S.d < LAST_L) return; }
  else { S.toldWait -= dt; if (S.toldWait > 0) return; }
  S.told++; const v = verdict();
  if (S.told === 1) { S.d = PAIR; before = [null, null]; S.pulses = []; knock(0, .1); knock(1, .1); say(v[1]); S.toldWait = 6.5; }
  else if (S.told === 2) say('');
  else if (S.told === 3) { meet(L, LAST_L); say(v[2]); S.toldWait = 4; }
  else { S.phase = 'free'; act('Go through the years again'); S.next = 2; }
}
function verdict() {
  const o = NY.filter(n => n.state === 'open'), c = o.filter(n => n.closed != null), never = o.filter(n => n.closed == null), a = L.at(PAIR), b = R.at(PAIR);
  const times = n => n === 1 ? 'Once' : n === 2 ? 'Twice' : NUM[n] + ' times';
  return [`On ${o.length} of ${NY.length} New Year’s Days the knock ended in thawed rock. ${times(c.length)} the frost still came through before May. ${times(never.length)} it did not: ${never.map(n => n.y).join(' and ')}.`,
    `${long(PAIR)}. The gap measures ${m1(a.gap)} metres in the first hole, ${m1(b.gap)} in the second. One of the two will close.`, 'The wider one closed. The other did not, nor in any winter since.'];
}

/* the moving picture */
let raf = 0; function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - (S.last || t)) / 1000); S.last = t; step(dt); draw(); if ((S.frame++ & 1) === 0 && S.phase !== 'gate') words(); }
function go() { if (!raf && !S.manual) { S.last = 0; raf = requestAnimationFrame(loop); } }
const act = t => { $('act').hidden = !t; if (t) $('act').textContent = t; fit(); };
function setRun(on) { if (on && S.d >= END) { S.d = START; S.done.clear(); S.phase = 'run'; act(''); } if (on && S.phase !== 'run') { S.phase = 'run'; act(''); S.done = new Set(HALTS.filter(h => h.d < S.d)); } S.run = on; $('play').textContent = on ? 'Stop' : 'Run'; $('play').setAttribute('aria-pressed', String(on)); if (on) { S.halt = null; say(''); } }
function jump(d) { S.d = clamp(d, 0, END); S.v = 0; S.halt = null; before = [null, null]; S.done = new Set(HALTS.filter(h => h.d < S.d)); if (S.phase === 'years' || S.phase === 'told') S.phase = 'free'; words(); if (S.phase === 'end' && S.d < END) S.phase = 'free'; }
function look(d) { setRun(false); S.phase = 'free'; act('Knock on every New Year’s Day'); S.next = 0; jump(d); }
function winter(dir) {                                             // the day a winter closed, or the day its gap was smallest
  let y = M.winterOf(S.d) + dir; y = clamp(y, 1999, 2025); let c = L.closes(y); if (y >= 2022 && R.closes(y) != null) c = R.closes(y);
  let t; if (c == null) { const h = y >= 2020 ? R : L; let best = 99; for (let d = day((y - 1) + '-12-01'); d <= Math.min(END, day(y + '-06-30')); d++) { const a = h.at(d); if (a.state === 'open' && a.gap < best) { best = a.gap; c = d; } } t = c == null ? '' : `${long(c)}. The nearest they came that winter: ${m1(best)} metres apart.`; } else t = long(c) + (c > GONE ? '. The first hole froze to its foot.' : '. They met.');
  look(c); say(t); { const h = L.closes(y) === c ? L : R.closes(y) === c ? R : null; if (h) meet(h, c); }
}
async function enter(withSound) {
  if (withSound && !S.sound) { try { const C = window.AudioContext || window.webkitAudioContext; const ctx = new C(); S.sound = window.CrossedSound(ctx); if (ctx.state === 'suspended') await ctx.resume(); } catch (e) { S.sound = null; } }
  if (S.sound) { S.ear = withSound; S.sound.on(withSound, .4); }
  ear(); $('gate').hidden = true; $('band').hidden = false; stage.dataset.phase = 'in'; S.phase = 'run'; setRun(true); if (!S.manual) canvas.focus({ preventScroll: true }); words();
}
function ear() { $('ear').textContent = S.ear ? 'Sound on' : 'Sound off'; $('ear').setAttribute('aria-pressed', String(S.ear)); }
$('enter').addEventListener('click', () => enter(true)); $('quiet').addEventListener('click', () => enter(false));
$('play').addEventListener('click', () => setRun(!S.run)); $('back').addEventListener('click', () => winter(-1)); $('next').addEventListener('click', () => winter(1));
$('when').addEventListener('input', e => { look(+e.target.value); say(''); });
$('act').addEventListener('click', () => { if (S.phase === 'free' && S.next === 1) { S.phase = 'told'; S.told = 0; S.toldWait = .1; act(''); } else if (S.next === 2) { S.next = 0; S.d = START; S.done.clear(); setRun(true); act(''); } else startYears(); });
$('ear').addEventListener('click', async () => { if (!S.sound) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ctx = new C(); S.sound = window.CrossedSound(ctx); if (ctx.state === 'suspended') await ctx.resume(); } S.ear = !S.ear; S.sound.on(S.ear, .1); ear(); });

/* the hands */
let hold = null; const at = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, c = S.cam; return { x: c.cx + (x - w / 2) / c.ppm, z: c.top + y / c.ppm }; };
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); hold = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0, lx: e.clientX, lt: performance.now() }; S.drag = true; S.spin = 0; });
canvas.addEventListener('pointermove', e => { if (!hold) return; const dx = e.clientX - hold.lx, n = performance.now(); hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.x, e.clientY - hold.y)); if (hold.far > 6) { S.angle += dx * .0052; S.spin = mix(S.spin, dx * .0052 / Math.max(.008, (n - hold.lt) / 1000), .4); } hold.lx = e.clientX; hold.lt = n; });
const up = e => { if (!hold) return; const tap = hold.far <= 6 && performance.now() - hold.t < 600; S.drag = false; if (performance.now() - hold.lt > 90) S.spin = 0; S.spin = clamp(S.spin, -4, 4); hold = null; if (tap && e.type === 'pointerup' && S.phase !== 'gate') { const p = at(e), k = S.d >= SECOND && p.x > 0 ? 1 : 0; knock(k, clamp(p.z, .1, 23)); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.angle += (e.key === 'ArrowLeft' ? -1 : 1) * .11; e.preventDefault(); } else if ((e.key === ' ' || e.key === 'Enter') && S.phase !== 'gate') { knock(0, .1); if (S.d >= SECOND) setTimeout(() => knock(1, .1), 420); e.preventDefault(); } });
stage.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('about').hidden) about(false); });

/* the text */
let came = null; function about(on) { const a = $('about'); if (on) { came = document.activeElement; a.hidden = false; $('about-head').focus(); } else { a.hidden = true; if (came) came.focus(); } }
$('more').addEventListener('click', () => about(true)); $('more-gate').addEventListener('click', () => about(true)); $('close').addEventListener('click', () => about(false));
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { about(false); if (S.phase === 'gate') enter(false); look(day(b.dataset.go)); say(''); }));
(function table() {
  const b = $('winters'), row = (c, h) => c === undefined ? 'not read' : c === null ? 'did not meet' : (h.at(c - 1).state === 'not read' ? 'by ' : '') + long(c);
  for (const n of WINTERS) { const tr = document.createElement('tr'), ny = NY.find(x => x.y === n.y); [`${n.y - 1}/${String(n.y).slice(2)}`, ny ? (ny.state === 'open' ? (footOpen(L, ny.d) ? 'open to its foot, ' : 'open, ') + m1(ny.gap) + ' m' : 'closed') : 'not read', row(n.left, L), n.y < 2020 ? '' : row(n.right, R)].forEach((t, i) => { const c = document.createElement(i ? 'td' : 'th'); if (!i) c.scope = 'row'; c.textContent = t; tr.append(c); }); b.append(tr); }
  $('count').textContent = verdict()[0];
})();

window.addEventListener('resize', () => { size(); S.cam = want(); if (S.manual) draw(); });
const bar = () => { const t = stage.getBoundingClientRect().top + scrollY; document.documentElement.style.setProperty('--above', Math.max(0, Math.round(t)) + 'px'); };
function begin() { bar(); size(); S.cam = want(); if (!I) { stage.classList.add('flat'); about(true); return; } draw(); go(); }
/* for check.mjs: stop the clock and set it by hand */
window.POLARS = { S, M, NY, WINTERS, HALTS, verdict, knock, long, day, iso, get I() { return I; }, geometry: () => ({ W, MU, w, H, dpr, floorPx, topPx, cam: Object.assign({}, S.cam), paneX: [paneX(0), paneX(1)] }),
  hold() { S.manual = true; cancelAnimationFrame(raf); raf = 0; }, set(d, o) { this.hold(); S.d = d; S.halt = null; Object.assign(S, o || {}); S.cam = want(); draw(); words(); }, tick(dt) { step(dt); draw(); words(); }, pass(s) { for (let t = 0; t < s; t += 1 / 30) step(1 / 30); words(); }, startYears, want, draw, enter, ended, setRun };
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('900 extra-condensed 100px Archivo', 'CROSSED POLARS'), document.fonts.load('400 16px Archivo')]), new Promise(r => setTimeout(r, 2500))]).then(begin, begin); else begin();
})();
