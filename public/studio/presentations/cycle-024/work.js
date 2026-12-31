/* CROSSED POLARS, the visit: the clock over the readings, the camera, the visitor's hands (turn, knock, give the mountain a year), the words. Apache-2.0. */
(function () {
'use strict';
const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('ice');
const M = window.Mountain(window.MOUNTAIN), A = window.Again(window.Rock, window.YEARS_AGAIN), mid = window.Again.mid, L = M.left, R = M.right, day = M.dayOf, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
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
/* from here until it has gone one stands close to the foot of the first hole: the last of the old ice goes in a strip less than a metre high, a few pixels from further off */
const NEAR = day('2022-09-10'), PAIR = day('2023-01-01');
const m1 = x => (Math.round(x * 10) / 10).toFixed(1);
/* a year's mean, October to September, at the thermometer 40 centimetres down: what the years that would do have in common */
const MEAN = Object.fromEntries(A.YEARS.map(v => [v.y, v.t.reduce((a, x) => a + x, 0) / v.t.length])), deg = x => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2) + '°';

/* the words, and the days on which the clock stands still for them; p is what could be read in print that month, and by whom */
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const HALTS = [
  { d: FIRST, s: 4.4, t: long(FIRST) + '. The two have met. The hole is closed until summer.', met: L },
  { d: day('2000-10-14'), s: 3.6, t: 'October 2000. The summer has thawed almost five metres again. The frost starts over.' },
  { d: day('2001-08-20'), s: 3.4, t: 'August 2001. For half a year there are no readings. What nobody read is grey.' },
  { d: day('2003-10-26'), s: 3.6, t: 'After the summer of 2003 the thaw stands at eight and a half metres.' },
  { d: BACK + 6, s: 4.2, t: 'The frost came back. The old ice did not.' },
  { d: day('2013-05-22'), s: 8.5, t: 'May 2013. In every winter that was read, the two have met.', p: 'A study published this month has calculated this very hole. In most of its runs the permafrost here begins to go around the year 2020.' },
  { d: SECOND + 26, s: 3.8, t: 'Since August 2019 a second hole has been read, about twenty metres away and deeper.' },
  { d: L.closes(2021), s: 7, t: 'In the first hole they met in January 2019, in February 2020, in March 2021.', met: L, p: 'The Swiss network that reads the holes reports this month: “the ground is still refreezing in winter”.' },
  { d: LAST_R, s: 5.4, t: 'March 2022. In the second hole they meet, by less than a thermometer can err. They have not met there since.', met: R },
  { d: day('2022-10-20'), s: 4.4, t: 'October 2022. This is all the old ice that is left in the first hole, down to its lowest thermometer.' },
  { d: GONE, s: 3.6, t: 'January 2023. By the thermometer none of it is left.' },
  { d: LAST_L, s: 6, t: long(LAST_L) + '. The foot has frozen again, from below. The frost meets this new ice, and the first hole is closed once more. It has not been since.', met: L },
  { d: day('2024-03-20'), s: 8.5, t: 'Winter 2024. In neither hole do they meet. In the second no frost of this winter goes deeper than 1.2 metres.', p: 'The Swiss Alpine Club writes this month: at one of the boreholes on the Schilthorn the ground no longer freezes through in winter.' },
  { d: day('2025-06-22'), s: 10, t: 'June 2025. In the first hole the frost ends less than two metres above the foot. In the second it ends almost thirteen metres above the ice.', p: 'The press is told this month: in the winter of 2024, for the first time at one of the network’s sites, the ground no longer froze through.' },
  { d: END, s: 1e9, t: long(END) + ', the last published reading. The second hole has thawed more than fifteen metres deep, the first to its foot.', p: 'The network’s report on this year expects less stable slopes and more rockfalls where permafrost goes.' }];

/* seconds for each winter: how long the freezing takes on the screen, and the summer after it */
const PACE = { 1999: [3, 2], 2000: [9.9, 2.4], 2001: [3.4, 1.6], 2002: [1.8, 1.3], 2003: [2, 4.6], 2004: [2.8, 1.5], 2009: [1.1, .9], 2015: [1.4, 2.2], 2016: [1.7, 1.4], 2017: [1.4, 1.3], 2018: [1.5, 1.6], 2019: [2.8, 2.6], 2020: [4.6, 3], 2021: [4.8, 3], 2022: [5, 3], 2023: [8.5, 3], 2024: [5.5, 2.6], 2025: [5.5, 3] };
const speed = d => { if (d >= NEAR && d < GONE) return d < NEAR + 21 ? 20 : d < NEAR + 40 ? 11 : 14; const y = M.winterOf(d), a = day((y - 1) + '-10-01'), c = L.closes(y) || day(y + '-06-01'), b = day(y + '-09-30'), p = PACE[y] || [.85, .7], mid = clamp(c + 4, a + 30, b - 40); return d < mid ? (mid - a) / p[0] : (b - mid) / p[1]; };

const S = { phase: 'gate', d: START, v: 0, run: false, halt: null, haltLeft: 0, done: new Set(), angle: .32, spin: 0, melt: 0, gate: 1, cam: null, wide: null, near: 0, close: false, pulses: [], ny: -1, nyWait: 0, sound: null, ear: false, last: 0, frame: 0, manual: false, wasGap: [null, null], said: '', knocks: 0, calc: 0, next: 0 };

/* the place: how wide the window is, how far one stands off */
let W = 12, MU = 1.6, CW = 30, H = 1, w = 1, dpr = 1, floorPx = 0, topPx = 0, sill = 0;
function size() {
  const r = stage.getBoundingClientRect(); w = Math.max(280, r.width); H = Math.max(300, r.height); const tall = w / H < .8;
  dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (w * H))); const cw = Math.round(w * dpr), ch = Math.round(H * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  topPx = $('state').offsetHeight; sill = tall ? clamp(H * .30, 214, 268) : H < 500 ? 122 : clamp(H * .235, 158, 214); floorPx = H - sill;
  const ppm = (floorPx - topPx) / 24.1, share = mix(.93, .60, ease(.7, 1.5, w / H)); MU = tall ? 1 : 1.6; W = clamp((share * w / ppm - MU) / 2, 3.2, 16);
  title(); hang(); fit();
}
/* a long sentence raises the floor, so that words never stand on the ice */
function fit() { if (!$('band').hidden) floorPx = H - (S.phase === 'give' ? $('band').offsetHeight : Math.max(sill, $('band').offsetHeight)); }
/* the calculated window: one for both holes, as wide as the page allows, under the slices */
const headPx = () => S.phase === 'give' && !$('slides').hidden ? $('slides').offsetHeight + 6 : 0;
function wide() {
  const tall = w / H < .8; if (S.phase === 'give') { const hp = headPx(), ppm = Math.max(5, (floorPx - topPx - hp) / 23.6); CW = clamp((tall ? .94 : H < 500 ? .90 : .84) * w / ppm, 10, 60); return { cx: 0, ppm, floor: floorPx, top: -((topPx + hp) / ppm) - .5 }; }
  const both = ease(SECOND - 12, SECOND + 60, S.d), one = -(W + MU) / 2; let deep = 9.6;
  deep = mix(deep, 11.2, ease(day('2003-06-01'), day('2003-10-01'), S.d)); deep = mix(deep, 13.7, ease(day('2015-05-01'), day('2015-10-01'), S.d)); deep = mix(deep, 23.5, both);
  const lift = .55, space = floorPx - topPx; let ppm = space / (deep + lift); if (both < 1) ppm = Math.min(ppm, mix((tall ? .97 : .80) * w / W, 1e9, both)); 
  const gate = S.phase === 'gate' ? 1 : 0; const fl = gate ? gateFloor() : floorPx; if (gate) ppm = Math.min((fl - topPx) / 8.2, (tall ? .97 : .80) * w / W);
  return { cx: mix(one, 0, both), ppm, floor: fl, top: -(topPx / ppm) - lift };
}
/* close to the foot: three metres of rock from top to bottom, or what the width allows; the right end of the first window stays in the picture */
function foot() { const ppm = Math.min((floorPx - topPx) / 3.1, w / 4.6); return { cx: -MU / 2 - .4 * w / ppm, ppm, floor: floorPx, top: 13 - .8 * floorPx / ppm }; }
const nearness = () => { const d = S.d; if (d < NEAR || !(S.phase === 'run' || S.phase === 'free' && S.close)) return 0; return still ? +(d >= NEAR + 14 && d < GONE + 10) : ease(NEAR, NEAR + 24, d) * (1 - ease(GONE + 3, GONE + 30, d)); };
/* between the two the scale runs evenly, and the foot of the hole goes on a straight line */
function between(a, n) { if (n < .001) return Object.assign({}, a); const b = foot(), x = b.cx, ppm = Math.exp(mix(Math.log(a.ppm), Math.log(b.ppm), n)), sx = mix((x - a.cx) * a.ppm, 0, n), sy = mix((13 - a.top) * a.ppm, (13 - b.top) * b.ppm, n); return { cx: x - sx / ppm, ppm, floor: mix(a.floor, b.floor, n), top: 13 - sy / ppm }; }
const want = () => between(wide(), nearness());
function stand() { S.wide = wide(); S.near = nearness(); S.cam = between(S.wide, S.near); }
const gateFloor = () => clamp(H - $('gate').offsetHeight - 6, H * .42, H * .8);
/* the title is ice: its letters go to the picture as a mask */
const cv = document.createElement('canvas');
function title() {
  if (!I) return; const k = Math.min(1, 1600 / w), tw = Math.round(w * k), th = Math.round(H * k); cv.width = tw; cv.height = th; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, tw, th); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const f = px => '900 extra-condensed ' + px + 'px Archivo, "Arial Narrow", sans-serif'; const tall = w / H < .8, lines = tall ? ['CROSSED', 'POLARS'] : ['CROSSED POLARS']; x.font = f(200); const widest = Math.max(...lines.map(t => x.measureText(t).width)); const pane = Math.min((gateFloor() - topPx) / 8.2, (tall ? .97 : .80) * w / W) * W * k;     // the letters stand inside the window, as the ice does
  const px = 200 * Math.min((tall ? .90 : .84) * tw / widest, .94 * pane / widest, th * (tall ? .16 : .30) / 145); x.font = f(px); try { x.letterSpacing = (px * .012) + 'px'; } catch (e) { /* older browsers set it solid */ }
  const y0 = topPx * k + (tall ? .052 : .060) * th + px * .74; lines.forEach((t, i) => x.fillText(t, tw / 2, y0 + i * px * .84)); I.mask(cv);
}
const paneX = k => (k ? 1 : -1) * (W + MU) / 2;
const open = () => ease(SECOND, SECOND + 24, S.d);

/* a knock: how far the ice carries it from where one knocks, up and down */
function knock(k, z, x) {
  if (S.phase === 'give') return knockCalc(z, x || 0);
  const h = k ? R : L, i = Math.floor(S.d) - h.first; if (i < 0 || i >= h.days) return null; const a = h.at(S.d); if (a.state !== 'open' && a.state !== 'closed') return null;
  const row = i * h.Z, c = clamp(Math.round(z * 10), 0, h.Z - 1), pan = (k ? .35 : -.35) * open(); const solid = q => h.T[row + q] < 0; S.knocks++;
  if (!solid(c)) { if (S.sound) S.sound.knock(0, 'thawed', pan); S.pulses.push({ k, z: c / 10, up: 0, down: 0, t: 0, dead: true }); return { from: c / 10, ends: 'thawed', reach: 0 }; }
  let b = c, u = c; while (b < h.Z - 1 && solid(b + 1)) b++; while (u > 0 && solid(u - 1)) u--; const ends = b >= h.Z - 1 ? 'rock' : 'water', reach = (b - c) / 10;
  if (S.sound) S.sound.knock(Math.max(reach, .3), ends, pan); S.pulses.push({ k, z: c / 10, up: u / 10, down: b / 10, t: 0, ends }); return { from: c / 10, ends, reach, to: b / 10 };
}
function knockCalc(z, x) {
  const c = clamp(Math.round((x / CW + .5) * (A.P - 1)), 0, A.P - 1), r = clamp(Math.round(z * 10), 0, 225), solid = q => A.T[c * A.ROWS + q] < 0, pan = c / (A.P - 1) * 1.2 - .6; S.knocks++;
  if (!solid(r)) { if (S.sound) S.sound.knock(0, 'thawed', pan); return { ends: 'thawed', reach: 0, c }; } let b = r; while (b < 225 && solid(b + 1)) b++; const ends = b >= 225 ? 'rock' : 'water', reach = (b - r) / 10;
  if (S.sound) S.sound.knock(Math.max(reach, .3), ends, pan); GV.strokes.push({ c, z: r / 10, t: 0 }); return { ends, reach, c };
}
function rings() {
  I.state.fill(0, 512 * 4); for (const p of S.pulses) { if (p.dead) continue; const r = p.t * 11, fade = Math.exp(-p.t * .55);
    for (let z = Math.floor(p.up * 10); z <= Math.ceil(p.down * 10); z++) { const q = Math.abs(z / 10 - p.z), g = Math.exp(-(((q - r) / .62) ** 2)) + .30 * Math.exp(-Math.max(0, r - q) * .9) * (r > q ? 1 : 0); const c = ((p.k + 2) * 256 + z) * 4; I.state[c] = Math.max(I.state[c], g * fade); } }
}
function sky() {
  const give = S.phase === 'give', t = give ? new Date(Date.UTC(2001, 8, 30) + A.k * 864e5) : M.date(S.d), n = (Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5, s = .5 - .5 * Math.cos((n - 10) / 365.25 * 2 * Math.PI);
  return give ? [mix(.018, .062, s), mix(.019, .063, s), mix(.021, .064, s)] : [mix(.050, .25, s), mix(.072, .245, s), mix(.112, .225, s)];
}
function draw() {
  if (!I) return; M.fill(I.state, clamp(S.d, 0, END)); rings(); const c = S.cam, q = ease(0, 1, S.calc), o = open(), sum = S.phase === 'give' || S.calc > .5; if (sum) fillCalc();
  const panes = [{ x: mix(-(W + MU) / 2, 0, q), w: mix(W, CW, q), foot: mix(13, 22.5, q), open: 1 }, { x: mix((W + MU) / 2, W + MU / 2, q), w: W * o * (1 - q), foot: 22.5, open: o * (1 - q) }];
  I.draw({ panes, sum, calc: GV.buf, one: sum ? ease(.12, .8, S.calc) : 0, expo: S.phase === 'give' ? 1 : S.calc > 0 ? Math.abs(2 * S.calc - 1) : 1, angle: S.angle, year: sum ? 27 + A.n : M.winterOf(S.d) - 1998, melt: S.melt, gate: S.gate, sky: sky(), cx: c.cx, top: c.top, ppm: c.ppm * dpr, floor: c.floor * dpr }); placeLaid();
}
/* the calculation's picture: for each of the 48 and every ten centimetres how cold, which year's ice, how fresh, and the stroke that runs through it; its last row holds how brightly the slit is lit */
function fillCalc() {
  const B = GV.buf, n = A.ROWS, f = A.year ? GV.acc : 1; for (let c = 0; c < A.P; c++) { for (let r = 0; r < n; r++) { const j = c * n + r, p = j * 4, y = A.ice[j]; B[p] = A.was[j] + (A.T[j] - A.was[j]) * f; B[p + 1] = y > 0 ? 27 + y : y; B[p + 2] = y > 0 ? Math.exp(-(A.day - A.since[j]) / 9) : 0; B[p + 3] = 0; } B[(c * n + n - 1) * 4 + 3] = GV.lit[c]; }
  for (const k of GV.strokes) { if (k.t < 0) continue; const R0 = k.t * 11, fade = Math.exp(-k.t * .7); for (let r = 0; r < n - 1; r++) { const j = k.c * n + r; if (A.T[j] >= 0) continue; const q = Math.abs(r / 10 - k.z), g = Math.exp(-(((q - R0) / .62) ** 2)) + (R0 > q ? .28 * Math.exp(-(R0 - q) * .9) : 0), p = j * 4 + 3; B[p] = Math.max(B[p], g * fade); } }
}

/* one line for each hole: from where to where it is thawed; if a frozen layer lies in between, the longest stretch */
const stretch = (h, d) => { const i = (Math.floor(d) - h.first) * h.Z; let a = -1, best = [0, 0]; for (let z = 4; z <= h.Z; z++) { const wet = z < h.Z && h.T[i + z] >= 0; if (wet && a < 0) a = z; if (!wet && a >= 0) { if (z - a > best[1] - best[0]) best = [a, z]; a = -1; } } return best; };
const lineFor = (h, name) => { const a = h.at(S.d); if (a.state === 'no hole yet') return ''; if (a.state !== 'open') return name + ' ' + a.state; const [u, b] = stretch(h, S.d), foot = b >= h.Z; return name + ' thawed' + (u > 4 ? ' from ' + m1(u / 10) + (foot ? ' m' : '') : '') + (foot ? ' to its foot' : ' to ' + m1(b / 10) + ' m'); };
function words() {
  if (S.phase === 'give') { giveWords(); room(); return; }
  $('date').textContent = long(S.d); $('when').value = Math.floor(S.d); $('when').setAttribute('aria-valuetext', long(S.d));
  $('first').textContent = lineFor(L, 'First hole'); $('second').textContent = S.phase === 'years' && S.ny >= 0 ? `Still open on ${NY.slice(0, S.ny + 1).filter(n => n.state === 'open').length} of ${Math.min(S.ny + 1, NY.length)} so far` : S.d >= SECOND ? lineFor(R, 'Second hole') : ''; $('play').hidden = S.phase === 'years' || S.phase === 'told'; room();
}
/* a line more or less under the picture, and the wall makes room for it */
let lines = ''; function room() { const n = [!!$('second').textContent, $('play').hidden].join(); if (n !== lines) { lines = n; fit(); } }
function say(t, p) { if (S.said === t) return; S.said = t; const e = $('say'); if (!t) { e.classList.remove('in'); return; } e.textContent = t; if (p) { const s = document.createElement('span'); s.className = 'print'; s.textContent = p; e.append(' ', s); } e.classList.add('in'); fit(); }
function tones() {
  if (!S.sound) return; if (S.phase === 'give') { const e = A.edges(); if (A.year) S.sound.edges(e[0], e[1], e[1] ? .9 : 0); else S.sound.edges(0, e[1], e[1] > 0 ? .3 : 0); return; } const k = S.d >= SECOND && S.near < .5 ? 1 : 0, h = k ? R : L, a = h.at(S.d), foot = k || S.d < NEAR || !footOpen(h, S.d) ? a.ice || h.bottom : 0, live = S.run || S.halt || S.phase === 'end' || S.phase === 'told'; if (S.phase === 'gate') return;
  if (a.state === 'open' && a.frost > 0 && live) S.sound.edges(a.frost, foot, 1); else S.sound.edges(0, a.state === 'open' && live ? foot : 0, .45);
}

let crackDebt = 0, dripDebt = 0, before = [null, null];
function sprinkle(dt) {
  crackDebt = Math.min(crackDebt, 40); let n = Math.min(crackDebt, Math.max(dt * 34, Math.random() < crackDebt ? 1 : 0)); while (n >= 1 || Math.random() < n) { S.sound && S.sound.crack(Math.random() * 1.6 - .8, 0, false); crackDebt--; n--; if (n <= 0) break; }
  dripDebt = Math.min(dripDebt, 9); if (dripDebt > 0 && Math.random() < dt * 9) { S.sound && S.sound.drip(Math.random() * 1.4 - .7); dripDebt--; }
}
function weather(dt) {
  if (!S.sound || !(S.run || S.phase === 'told')) return; [L, R].forEach((h, k) => { const a = h.at(S.d), f = a.state === 'closed' ? h.bottom : a.state === 'open' ? a.frost : null; const p = before[k]; before[k] = { f, gap: a.gap, state: a.state }; if (!p || f == null || p.f == null) return;
    if (a.gap < p.gap) crackDebt += (p.gap - a.gap) * 16; if (a.gap > p.gap) dripDebt += (a.gap - p.gap) * 3.2; });
  sprinkle(dt);
}

function step(dt) {
  if (S.phase === 'gate') { S.gate = 1; S.melt = 0; }
  else if (S.melt < 1) { S.melt = Math.min(1, S.melt + dt / 1.9); if (S.melt >= 1) S.gate = 0; }
  if (S.halt) { S.haltLeft -= dt; if (S.haltLeft <= 0) { S.halt = null; say(''); } }
  else if (S.run && S.phase === 'run' && S.melt > .45) {
    const target = speed(S.d); let brake = 1; for (const h of HALTS) if (!S.done.has(h) && h.d > S.d) { brake = clamp((h.d - S.d) / (target * 1.1), .10, 1); break; }
    S.v += (target * brake - S.v) * Math.min(1, dt * 5); let to = S.d + S.v * dt;
    for (const h of HALTS) if (!S.done.has(h) && S.d <= h.d && to >= h.d) { to = h.d; S.done.add(h); S.halt = h; S.haltLeft = h.s; S.v = 0; say(h.t, h.p); if (h.met) meet(h.met, h.d); break; }
    S.d = Math.min(to, END); if (S.d >= END) ended();
  }
  if (S.phase === 'years') years(dt); if (S.phase === 'told') told(dt); if (S.phase === 'give') giving(dt); else if (S.calc > 0) S.calc = Math.max(0, S.calc - dt / 1.2);
  S.spin *= Math.exp(-dt * 2.6); S.angle += (S.spin + (still || S.drag ? 0 : .030)) * dt;
  for (const p of S.pulses) p.t += dt; S.pulses = S.pulses.filter(p => p.t < 4.5);
  const c = wide(), q = still ? 1 : 1 - Math.exp(-dt * 1.7); if (!S.wide) stand(); for (const n in c) S.wide[n] += (c[n] - S.wide[n]) * q; S.near += (nearness() - S.near) * (still ? 1 : 1 - Math.exp(-dt * 2.6)); S.cam = between(S.wide, S.near);
  weather(dt); tones();
}
/* the two have met: from the depth where the last thawed rock froze a stroke runs through the ice, up and down, and the tone lands there */
function meeting(h, d) { const a = h.at(d - 1); return a.state === 'open' ? (a.frost || a.ice || 2) : 3; }
function meet(h, d) { const z = meeting(h, d), k = h === R ? 1 : 0; S.pulses.push({ k, z, up: 0, down: h.bottom, t: 0, ends: 'rock' }); if (S.sound) S.sound.met(z, (k ? .35 : -.35) * open()); }
function ended() { S.phase = 'end'; S.run = false; $('play').textContent = 'Run'; $('play').setAttribute('aria-pressed', 'false'); act('Could one have seen it coming?'); S.next = 1; }

/* The mountain gets its own years again. Each slice above it is one of them, a winter and the summer after it, and shows the first hole on the day on which that
   winter's ice stood deepest, in its colours, for it was read. What the mountain does with a year is calculated, and lit in one colour. */
const GV = { buf: new Float32Array(A.P * A.ROWS * 4), lit: new Float32Array(A.P), show: null, next: 0, strokes: [], queue: [], acc: 0, rate: 0, slow: 0, wait: 0, row: false, once: false, gap: 0, pend: null }, SINCE = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
function deepest(y) { const c = L.closes(y), a = day((y - 1) + '-10-01'), b = Math.min(END, day(y + '-06-30')); if (c != null) { let e = c; while (e < b && L.at(e + 1).state === 'closed') e++; return Math.round((c + e) / 2); } let best = 99, on = a; for (let d = a; d <= b; d++) { const g = L.at(d); if (g.state === 'open' && g.gap < best) { best = g.gap; on = d; } } return on; }
(function slides() { for (let y = 2000; y <= 2025; y++) { const read = A.YEARS.some(v => v.y === y), b = document.createElement(read ? 'button' : 'div'); b.className = read ? 'slide' : 'slide none'; b.dataset.y = y; if (read) { b.setAttribute('aria-label', 'Give it ' + y); b.addEventListener('click', () => give(y)); } b.append(document.createElement('canvas')); const t = document.createElement('span'); t.textContent = y; b.append(t); if (!read) { const u = document.createElement('i'); u.className = 'unseen'; u.textContent = ', not read well enough to give'; b.append(u); } $('slides').append(b); } })();
/* the first hole as it was read in one winter, drawn a × h pixels large at so many pixels to the metre; a year too little read is grey, as everywhere here */
function winterIce(cv, y, a, h, ppm, cx, top) {
  M.fill(I.state, deepest(y)); I.state.fill(0, 512 * 4); if (!A.YEARS.some(v => v.y === y)) for (let i = 0; i < 256; i++) I.state[i * 4 + 2] = 0; cv.width = a; cv.height = h;
  I.draw({ panes: [{ x: 0, w: 3 * a / ppm + 9, foot: 13.6, open: 1 }, { x: 0, w: 0, foot: 1, open: 0 }], box: [a, h], angle: .32, year: y - 1998, melt: 1, gate: 0, sky: [.05, .05, .05], cx, top, ppm, floor: 1e6 }); cv.getContext('2d').drawImage(canvas, 0, canvas.height - h, a, h, 0, 0, a, h);
}
function paintSlides() {
  if (!I) return; for (const b of $('slides').children) { const cv = b.firstChild, y = +b.dataset.y, r = cv.getBoundingClientRect(), a = Math.max(8, Math.round(r.width * dpr)), h = Math.max(8, Math.round(r.height * dpr)); if (cv.width === a && cv.height === h && cv.dataset.done) continue;
    winterIce(cv, y, a, h, h / 12.4, (y % 7) * .4 - 1.2, .42); cv.dataset.done = 1; }
}
/* a year is first laid on the mountain as it was read, in its colours, at the depth where it was; then it sinks in and the calculation starts */
function lay(y) {
  if (!I || !S.cam) return; const c = S.cam, a = Math.min(canvas.width, Math.round(CW * c.ppm * dpr)), h = Math.min(canvas.height, Math.round(13 * c.ppm * dpr)), r = slideOf(y).firstChild.getBoundingClientRect(), t = stage.getBoundingClientRect(), quick = GV.row || GV.queue.length > 0;
  winterIce($('laid'), y, a, h, c.ppm * dpr, 0, 0); GV.show = { y, t: 0, w: a / dpr, h: h / dpr, from: [r.left - t.left, r.top - t.top, r.width, r.height], grow: still ? 0 : quick ? .38 : .55, stay: quick ? .28 : A.n ? .8 : 1.5, sink: quick ? .45 : .7 }; $('laid').hidden = false; placeLaid();
}
function placeLaid() {
  const g = GV.show, e = $('laid'); if (!g) { if (!e.hidden) e.hidden = true; return; } const c = S.cam, x = w / 2 - c.cx * c.ppm - g.w / 2, y = -c.top * c.ppm, q = g.grow ? ease(0, g.grow, g.t) : 1, out = ease(g.grow + g.stay, g.grow + g.stay + g.sink, g.t), f = g.from;
  e.style.width = g.w + 'px'; e.style.height = g.h + 'px'; e.style.opacity = (still ? Math.min(1, g.t / .3) : 1) * (1 - out); e.style.transform = `translate(${mix(f[0], x, q)}px, ${mix(f[1], y, q) + (still ? 0 : out * 26)}px) scale(${mix(f[2] / g.w, 1, q)}, ${mix(f[3] / g.h, 1, q)})`;
}
function startGiving() {
  setRun(false); S.phase = 'give'; S.d = END; S.halt = null; S.pulses = []; A.start(); Object.assign(GV, { strokes: [], queue: [], acc: 0, rate: 0, slow: 0, wait: 0, row: false, once: false, all: false, told: false, pend: null, show: null, next: 0, rest: 0 }); GV.lit.fill(0); act(''); tools(true); say('The readings end here. What comes now is calculated: the first hole, 48 times side by side, each time in other rock. So the light has one colour.'); words(); marks();
}
function giving(dt) {
  for (const k of GV.strokes) k.t += dt; GV.strokes = GV.strokes.filter(k => k.t < 4);
  if (S.calc < 1) { S.calc = Math.min(1, S.calc + dt / (still ? 1.2 : 3.4)); if (S.calc >= 1) { $('slides').hidden = false; paintSlides(); GV.wait = 1.6; GV.pend = () => say('Above hang the mountain’s own years, each a winter and the summer after it. Press one, and it comes again.'); } return; }
  if (GV.wait > 0) { GV.wait -= dt; if (GV.wait <= 0 && GV.pend) { const p = GV.pend; GV.pend = null; p(); } }
  for (let c = 0; c < A.P; c++) GV.lit[c] += (A.hit[c] - GV.lit[c]) * Math.min(1, dt * (A.hit[c] ? 10 : 3));
  if (GV.show) { GV.show.t += dt; if (GV.show.t > GV.show.grow + GV.show.stay + GV.show.sink) GV.show = null; }
  if (!A.year && !GV.next) { if (!GV.queue.length || GV.rest > 0 && (GV.rest -= dt) > 0) return; GV.next = GV.queue.shift(); lay(GV.next); marks(); if (!GV.row) say(''); }
  if (GV.next) { if (GV.show && GV.show.t < GV.show.grow + GV.show.stay) return; A.give(GV.next); GV.next = 0; GV.acc = 0; GV.gap = mid(A.gap); marks(); }
  GV.slow = Math.max(0, GV.slow - dt); const r = GV.row ? 125 : GV.queue.length ? 170 : 76; GV.rate += ((GV.slow > 0 ? r * .26 : r) - GV.rate) * Math.min(1, dt * 7); GV.acc += dt * GV.rate;
  while (GV.acc >= 1 && A.year) { GV.acc -= 1; for (const m of A.step()) { GV.strokes.push({ c: m.c, z: m.z, t: 0 }); GV.slow = GV.row ? .16 : .6; if (S.sound) S.sound.note(m.z, m.c / (A.P - 1) * 1.5 - .75); }
    if (!GV.all && A.shut() === A.P) { GV.all = true; if (S.sound) S.sound.met(mid(A.mid), 0); if (!GV.row) for (let c = 0; c < A.P; c++) GV.strokes.push({ c, z: A.mid[c], t: -Math.abs(c - A.P / 2) * .012 }); } else if (GV.all && A.shut() < A.P / 2) GV.all = false;
    const g = mid(A.gap); if (S.sound && S.ear) { if (g < GV.gap) crackDebt += (GV.gap - g) * 14; if (g > GV.gap) dripDebt += (g - GV.gap) * 2.6; } GV.gap = g; }
  sprinkle(dt); if (!A.year) yearDone();
}
function yearDone() {
  const y = A.given[A.given.length - 1], n = A.count(), nm = k => (NUM[k] || String(k)).toLowerCase(); marks(); GV.rest = .15;
  if (GV.row) { if (GV.queue.length) return; GV.row = false; say(n ? `The years since 2018, once more. It closed last in ${n} of ${A.P} calculations.` : `The years since 2018, once more. ${GV.once ? 'Open again' : 'Still open'}, in all ${A.P} calculations.`);
    GV.wait = 6; GV.pend = () => { whom(true); const w = would(), top = Math.max(...w.map(y => MEAN[y])), low = Math.min(...SINCE.map(y => MEAN[y])); say(`Only ${NUM[w.length].toLowerCase()} of its years were cold enough to close all ${A.P} again, each given two or three times. Forty centimetres down none of them averaged more than ${(Math.ceil(top * 10) / 10).toFixed(1)} degrees. Since 2018 every year has averaged more than ${(Math.floor(low * 10) / 10).toFixed(1)}.`);
      GV.wait = 9; GV.pend = () => { say(`The last year that was cold enough ended in September ${Math.max(...w)}. As far as the readings go, nobody born since has lived through one.`); act('Go through the years again'); S.next = 3; }; }; return; }
  if (GV.queue.length) return;
  if (n === A.P && !GV.once) { GV.once = true; say(`Closed in all ${A.P}, ${A.n === 1 ? 'by a single winter' : `after ${nm(A.n)} of its years`}. The ice is new. The old does not come back.`); GV.wait = 4.6; GV.pend = () => { act('Now the years since 2018, as they came'); S.next = 4; }; return; }
  if (n === A.P) say(`Closed again, in all ${A.P}.`); else if (n) { say(GV.told ? `${y} closed it in ${n} of ${A.P}.` : `The window is ${A.P} calculations, one to a slit. ${y} closed ${n === 1 ? 'one' : n} of them.`); GV.told = true; }
  else { const f = mid(A.deep), o = mid(A.min); say(`${y}. The frost came down ${m1(f)} metres. Below it ${m1(o)} metres of rock stayed thawed.${A.n >= 3 && !GV.once && A.given.every(v => v >= 2010) ? ' Try an older year.' : ''}`); }
  if ((GV.once || A.n >= 5) && !S.act) { act('Now the years since 2018, as they came'); S.next = 4; }
}
function give(y) { if (S.phase !== 'give' || S.calc < 1 || GV.row) return; GV.pend = null; GV.wait = 0; GV.queue.push(y); whom(false); act(''); words(); }
const slideOf = y => $('slides').querySelector(`[data-y="${y}"]`);
/* which year the mountain is having, and how often it has had each */
function marks() { const now = GV.next || (A.year ? A.given[A.given.length - 1] : 0); for (const b of $('slides').querySelectorAll('button')) { const y = +b.dataset.y, n = A.given.filter(v => v === y).length; b.classList.toggle('now', y === now); b.classList.toggle('had', n > 0); b.setAttribute('aria-label', 'Give it ' + y + (n ? `, given ${n === 1 ? 'once' : n + ' times'}` : '')); } }
function theYearsSince() { act(''); GV.pend = null; GV.wait = 0; GV.row = true; GV.queue = SINCE.slice(); say('The years since 2018, as they came.'); }
/* only the years that close it in every calculation, by the third time they come at the latest, stay lit */
const would = () => A.YEARS.map(v => v.y).filter(y => { const v = window.YEARS_AGAIN.closes[y]; return v && v[0] === A.P && v[1] <= 3; });
function whom(on) { const w = would(); stage.classList.toggle('whom', on); for (const b of $('slides').children) b.classList.toggle('would', w.includes(+b.dataset.y)); }
const hang = () => { $('slides').style.top = topPx + 'px'; };
function tools(on) { for (const i of ['play', 'back', 'next', 'when']) $(i).hidden = on; for (const i of ['return', 'afresh']) $(i).hidden = !on; $('slides').hidden = true; GV.show = null; $('laid').hidden = true; stage.classList.toggle('giving', on); whom(false); fit(); }
function giveWords() {
  if (GV.next) { $('date').textContent = 'The winter of ' + GV.next; $('first').textContent = 'as the first hole was read on ' + long(deepest(GV.next)); $('second').textContent = ''; return; }
  const n = A.n, t = new Date(Date.UTC(2001, 9, 1) + Math.max(0, Math.floor(A.k)) * 864e5), y = A.given[n - 1], shut = A.count(), g = mid(A.gap);
  $('date').textContent = !n ? 'After the readings' : A.year ? `Year ${n}, ${t.getUTCDate()} ${MONTH[t.getUTCMonth()]}` : n === 1 ? 'After one year' : `After ${(NUM[n] || String(n)).toLowerCase()} years`;
  $('first').textContent = !n ? 'Nothing given yet' : A.year ? `${y} again, mean ${deg(MEAN[y])} at 40 cm` : (n > 3 ? '… ' : '') + A.given.slice(-3).join(', ');
  $('second').textContent = !n ? '' : shut ? `Closed in ${shut} of ${A.P}` + (A.year ? '' : shut === A.P ? `, then thawed ${m1(A.edges()[1])} m` : '') : A.year ? `Gap of ${m1(g)} m` : `Closed in none of the ${A.P}`;
}

/* every New Year's Day on which the first hole was read, one knock each */
function startYears() { setRun(false); tools(false); S.phase = 'years'; S.ny = -1; S.nyWait = 4.2; S.halt = null; S.d = NY[0].d; stand(); act(''); say('Every New Year’s Day, one knock from the top. Where it stops, a gap is still open.'); if (S.sound) S.sound.edges(0, 0, 0); }
function years(dt) {
  S.nyWait -= dt; if (S.nyWait > 0) return; S.ny++;
  if (S.ny < NY.length) { const n = NY[S.ny]; S.d = n.d; if (!S.ny) stand(); S.pulses = []; knock(0, .1); if (S.ny === 4) say(''); S.nyWait = S.ny < 3 ? 1.75 : S.ny > NY.length - 4 ? 1.9 : .85; return; }
  S.phase = 'free'; S.d = day('2025-01-01'); say(verdict()[0]); act('Does the size of the gap tell?'); S.next = 2;
}
/* one New Year's Day and two gaps, twenty metres apart: the clock runs on to April, the larger one closes, the other does not; then on to the last day, and neither does again */
function told(dt) {
  if (S.told === 2) { S.d = Math.min(LAST_L, S.d + dt * (LAST_L - PAIR) / 5.5); if (S.d < LAST_L) return; }
  else { S.toldWait -= dt; if (S.toldWait > 0) return; if (S.told === 3) { S.d = Math.min(END, S.d + dt * (END - LAST_L) / 7); if (S.d < END) return; } }
  S.told++; const v = verdict();
  if (S.told === 1) { S.d = PAIR; before = [null, null]; S.pulses = []; knock(0, .1); knock(1, .1); say(v[1]); S.toldWait = 6.5; }
  else if (S.told === 2) say('');
  else if (S.told === 3) { meet(L, LAST_L); say(v[2]); S.toldWait = 3; }
  else { S.phase = 'free'; act('Give it a winter'); S.next = 0; }
}
function verdict() {
  const o = NY.filter(n => n.state === 'open'), c = o.filter(n => n.closed != null), never = o.filter(n => n.closed == null), a = L.at(PAIR), b = R.at(PAIR);
  const times = n => n === 1 ? 'Once' : n === 2 ? 'Twice' : NUM[n] + ' times';
  return [`On ${o.length} of ${NY.length} New Year’s Days the gap was still open. ${times(c.length)} the frost still closed it before May. ${times(never.length)} it did not, in ${never.map(n => n.y).join(' and in ')}. An open gap alone did not tell.`,
    `${long(PAIR)}. The gap measures ${m1(a.gap)} metres in the first hole, ${m1(b.gap)} in the second. One of the two will close.`, 'The larger one closed. The smaller did not, nor in any winter since. The size alone does not tell.'];
}

/* the moving picture */
let raf = 0; function loop(t) { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - (S.last || t)) / 1000); S.last = t; step(dt); draw(); if ((S.frame++ & 1) === 0 && S.phase !== 'gate') words(); }
function go() { if (!raf && !S.manual) { S.last = 0; raf = requestAnimationFrame(loop); } }
const act = t => { S.act = t; $('act').hidden = !t; if (t) $('act').textContent = t; fit(); };
function setRun(on) { if (on) tools(false); if (on && S.d >= END) { S.d = START; S.done.clear(); S.phase = 'run'; act(''); } if (on && S.phase !== 'run') { S.phase = 'run'; act(''); S.done = new Set(HALTS.filter(h => h.d < S.d)); } S.run = on; $('play').textContent = on ? 'Stop' : 'Run'; $('play').setAttribute('aria-pressed', String(on)); if (on) { S.halt = null; say(''); } }
function jump(d) { S.d = clamp(d, 0, END); S.v = 0; S.halt = null; before = [null, null]; S.done = new Set(HALTS.filter(h => h.d < S.d)); if (S.phase === 'years' || S.phase === 'told') S.phase = 'free'; words(); if (S.phase === 'end' && S.d < END) S.phase = 'free'; }
function look(d, close) { setRun(false); tools(false); S.phase = 'free'; S.close = !!close; act('Give it a winter'); S.next = 0; jump(d); }
function winter(dir) {                                             // the day a winter closed, or the day its gap was smallest
  let y = M.winterOf(S.d) + dir; y = clamp(y, 1999, 2025); let c = L.closes(y); if (y >= 2022 && R.closes(y) != null) c = R.closes(y);
  let t; if (c == null) { const h = y >= 2020 ? R : L; let best = 99; for (let d = day((y - 1) + '-12-01'); d <= Math.min(END, day(y + '-06-30')); d++) { const a = h.at(d); if (a.state === 'open' && a.gap < best) { best = a.gap; c = d; } } t = c == null ? '' : `${long(c)}. The nearest they came that winter: ${m1(best)} metres apart.`; } else t = long(c) + (c > GONE ? '. They met. The ice below had formed since March.' : '. They met.');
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
$('act').addEventListener('click', () => { const n = S.next; if (n === 4) theYearsSince(); else if (n === 3) { S.next = 0; S.d = START; S.done.clear(); setRun(true); act(''); } else if (n === 2) { S.phase = 'told'; S.told = 0; S.toldWait = .1; act(''); } else if (n === 1) startYears(); else startGiving(); });
$('return').addEventListener('click', () => { look(END); say(''); }); $('afresh').addEventListener('click', () => { const c = S.calc; startGiving(); S.calc = Math.min(c, .999); });
$('ear').addEventListener('click', async () => { if (!S.sound) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ctx = new C(); S.sound = window.CrossedSound(ctx); if (ctx.state === 'suspended') await ctx.resume(); } S.ear = !S.ear; S.sound.on(S.ear, .1); ear(); });

/* the hands */
let hold = null; const at = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, c = S.cam; return { x: c.cx + (x - w / 2) / c.ppm, z: c.top + y / c.ppm }; };
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); hold = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0, lx: e.clientX, lt: performance.now() }; S.drag = true; S.spin = 0; });
canvas.addEventListener('pointermove', e => { if (!hold) return; const dx = e.clientX - hold.lx, n = performance.now(); hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.x, e.clientY - hold.y)); if (hold.far > 6) { S.angle += dx * .0052; S.spin = mix(S.spin, dx * .0052 / Math.max(.008, (n - hold.lt) / 1000), .4); } hold.lx = e.clientX; hold.lt = n; });
const up = e => { if (!hold) return; const tap = hold.far <= 6 && performance.now() - hold.t < 600; S.drag = false; if (performance.now() - hold.lt > 90) S.spin = 0; S.spin = clamp(S.spin, -4, 4); hold = null; if (tap && e.type === 'pointerup' && S.phase !== 'gate') { const p = at(e), k = S.d >= SECOND && p.x > 0 ? 1 : 0; knock(k, clamp(p.z, .1, 23), p.x); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.angle += (e.key === 'ArrowLeft' ? -1 : 1) * .11; e.preventDefault(); } else if ((e.key === ' ' || e.key === 'Enter') && S.phase !== 'gate') { knock(0, .1); if (S.d >= SECOND && S.phase !== 'give') setTimeout(() => knock(1, .1), 420); e.preventDefault(); } });
stage.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('about').hidden) about(false); });

/* the text */
let came = null; function about(on) { const a = $('about'); if (on) { came = document.activeElement; a.hidden = false; $('about-head').focus(); } else { a.hidden = true; if (came) came.focus(); } }
$('more').addEventListener('click', () => about(true)); $('more-gate').addEventListener('click', () => about(true)); $('close').addEventListener('click', () => about(false));
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { about(false); if (S.phase === 'gate') enter(false); look(day(b.dataset.go), true); say(''); }));
/* a day in the page's address opens the window on it: record.html points here with its dates */
function asked() { const m = /^#(\d{4}-\d\d-\d\d)$/.exec(location.hash), d = m ? day(m[1]) : NaN; if (!(d >= 0 && d <= END) || iso(d) !== m[1]) return; about(false); if (S.phase === 'gate') enter(false); look(d, true); say(''); }
window.addEventListener('hashchange', asked);

window.addEventListener('resize', () => { size(); stand(); if (!$('slides').hidden) paintSlides(); if (S.manual) draw(); });
const bar = () => { const t = stage.getBoundingClientRect().top + scrollY; document.documentElement.style.setProperty('--above', Math.max(0, Math.round(t)) + 'px'); };
function begin() { bar(); size(); stand(); if (!I) { stage.classList.add('flat'); about(true); return; } draw(); go(); asked(); }
/* for check.mjs: stop the clock and set it by hand */
window.POLARS = { S, M, A, GV, NY, give, startGiving, theYearsSince, look, deepest, WINTERS, HALTS, verdict, knock, long, day, iso, get I() { return I; }, geometry: () => ({ W, MU, CW, w, H, dpr, floorPx, topPx, cam: Object.assign({}, S.cam), paneX: [paneX(0), paneX(1)] }),
  hold() { S.manual = true; cancelAnimationFrame(raf); raf = 0; }, set(d, o) { this.hold(); S.d = d; S.halt = null; Object.assign(S, o || {}); stand(); draw(); words(); }, tick(dt) { step(dt); draw(); words(); }, pass(s) { const n = Math.max(1, Math.ceil(s * 30 - 1e-6)); for (let i = 0; i < n; i++) step(s / n); words(); }, startYears, want, draw, enter, ended, setRun };
if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('900 extra-condensed 100px Archivo', 'CROSSED POLARS'), document.fonts.load('400 16px Archivo')]), new Promise(r => setTimeout(r, 2500))]).then(begin, begin); else begin();
})();
