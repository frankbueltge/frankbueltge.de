// NOT REQUIRED (the Studio, cycle 020, step 8 of the programme). State 1, session 268, 2026-11-29; state 2, session 269,
// 2026-11-30: the rule's light (on the right, where the US nuclear rule would have hung the maker's three words, a model
// hung as light and never as paper), notifications that reached the public already taken back arrive lying, and the
// record corrected (21 retractions, not 20). State 3, session 270, 2026-12-01, the check: the light of state 2 withdrawn
// (the operating-reactor rule it used does not reach a training run, the Field's check 100) and kept as a dead light,
// dated; the light of the rule that does reach that stage hung where it falls, after the harm, on a long cord; a let-down
// seen and kept in light on the floor; the day of the harm passing unseen; the four rails with the files behind them; and
// an end: the state's complaint of 16 November, whose fourth word is laid in chalk, an allegation. State 4, session 271,
// 2026-12-01, the presentation: the doubts the log shows open (the Field's reading 101, the Atelier's present.json): four
// tags posted while their senders were still evaluating, each with a red edge and a red thread on the floor to the day its
// sender named for the answer, a card laid there that the sender's own answer writes; the record corrected (four open
// evaluations, not three interim reports). State 5, session 272, 2026-12-02, after the presentation: the log after the
// close (the Atelier's after.json, the Field's reading 102): each time a sender wrote again, the log took its tag up and
// let it down; ABB's closed doubt was posted twice more in October, a pale thread runs on from its close to a card that
// names, 114 days after it was posted, the one US plant it sat in, with no result; and its tag says where the log
// changed words already posted without a mark.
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
  // State 3 (the check, 1 December): that light is withdrawn. The rule it used binds the licensee of an operating power
  // reactor (10 CFR 50.72(a)(1)), and the first word came from a training run. It stays where it hung, dated, as a dead
  // light: an outline with no glow, no tone and no pool. The Field ran the model again with the rule that does reach a
  // reactor before it operates (10 CFR 50.55(e)): a word still in doubt is owed as an interim report within 60 days. That
  // light hangs over the same place, on a cord of 60 days, so at the knee, and is lowered on the day the log would have
  // carried it: after the harm, and for the second and third words after the maker had told the public itself.
  const RULE = D.right.rule, RERUN = D.right.rerun, RAIL0 = 1.3;
  RULE.lights.forEach((g, i) => {
    const w = D.right.words.find((x) => x.id === g.id), h = hash(3000 + i);
    const lagH = RULE.hours;
    items.push({ side: 'R', kind: 'withdrawn', g, w, n: 'rule-' + g.id, lagH, top: clamp(3.0 - 0.42 * Math.log2(1 + lagH / 24), 0.6, 3.0),
      x: RAIL0, z: (dayOf(g.ev) + 0.5) * M, appear: dayOf(g.pub) + 0.3 + h * 0.2, fall: null, tilt: null, arrived: false, twist: 0.3,
      yaw0: Math.PI / 2 - 0.35 + (h - 0.5) * 0.1, ph: h * 6.283, ph2: hash(3100 + i) * 6.283, landX: 0, landZ: 0, landYaw: 0, laid: false });
  });
  RERUN.lights.forEach((g, i) => {
    const w = D.right.words.find((x) => x.id === g.id), h = hash(3200 + i);
    const lagH = RERUN.hours;  // the cord is the time from the word to the call: under this rule, its sixty days
    items.push({ side: 'R', kind: 'rule', g, w, n: 'rerun-' + g.id, lagH, top: clamp(3.0 - 0.42 * Math.log2(1 + lagH / 24), 0.6, 3.0),
      x: RAIL0 - 0.12, z: (dayOf(g.ev) + 0.5) * M + 0.15, appear: dayOf(g.pub) + 0.3 + h * 0.2, fall: null, tilt: null, arrived: false, twist: 0.25,
      yaw0: Math.PI / 2 - 0.35 + (h - 0.5) * 0.1, ph: h * 6.283, ph2: hash(3300 + i) * 6.283, landX: 0, landZ: 0, landYaw: 0, laid: false });
  });
  // the fourth word, alleged: the state's complaint of 16 November lists visits by the maker's staff to the agents' wiki
  // from 21 to 26 June. Neither the record's paper nor the model's light: laid in chalk on the day the complaint was filed,
  // across the six days it names
  const AL = D.right.alleged;
  items.push({ side: 'R', kind: 'alleged', a: AL, n: 'alleged', x: 2.62, z: ((dayOf(AL.from) + dayOf(AL.to)) / 2 + 0.5) * M,
    appear: dayOf(AL.pub) + 0.45, fall: null, tilt: null, yaw0: 0, ph: 0, ph2: 0, landX: 0, landZ: 0, landYaw: Math.PI / 2, laid: true,
    S: ((dayOf(AL.to) - dayOf(AL.from) + 1) * M) / TAG_W });
  // State 4 (the presentation, 1 December): the doubts the log shows open. Four of this year's tags were posted while their
  // senders were still evaluating whether the fault was a defect (the Field's reading 101; the Atelier read each passage
  // again in the NRC's reports). Each such tag carries a red edge while its doubt is open, a red thread drops from it to the
  // floor and runs along the hall to a card laid on the day its sender named for the answer; the visitor backs along the
  // thread until the day comes. When the answer is posted, by the sender itself, the card is written, the red goes out of
  // the tag and the card, and the thread stays, dull. A doubt posted with no day named trails its thread to wherever the
  // record stands, until it is closed; ABB's was closed with no result, and its card says so.
  const THREADS = [];
  (D.open || []).forEach((d, i) => {
    const tag = items.find((it) => it.kind === 'nrc' && it.n === d.n), h = hash(4000 + i);
    tag.open = d;
    const endAt = dayOf(d.end_posted) + 0.45;
    const card = { side: 'L', kind: 'day', d, tag, n: 'day-' + d.n, x: tag.x, z: (dayOf(d.named || d.end_posted) + 0.5) * M,
      appear: d.named ? tag.appear : endAt, answer: endAt, fall: null, tilt: null, yaw0: 0, ph: 0, ph2: 0, landX: 0, landZ: 0,
      landYaw: (h - 0.5) * 0.12, laid: true, S: 1.6 };
    tag.close = endAt; tag.card = card;
    // state 5: every day the log posted the tag again with a new word of its sender's, it is taken up a little on its cord
    // and let down again; where the log changed words already posted, without a mark, the tag says so from that day
    const A = D.after && D.after.rows[String(d.n)];
    if (A) { tag.updates = A.updated_on.map((x, k) => dayOf(x) + 0.3 + hash(4200 + i * 7 + k) * 0.2); tag.changes = A.changed_in_place_on.map((x) => dayOf(x) + 0.45); }
    items.push(card);
    THREADS.push({ d, tag, card, x: tag.x, z0: tag.z, zCard: card.z, zEnd: (dayOf(d.end_posted) + 0.5) * M, appear: tag.appear, endAt, named: !!d.named });
  });
  // State 5 (2 December, after the presentation): ABB's doubt, closed with no result on 17 August, was posted twice more
  // in October (the Atelier read every daily report from 20 April; the Field's reading 102 coded where each doubt sat). Its
  // thread, dull since the close, is drawn on along the floor, pale, from the close to the day it was posted again, and on
  // 21 October reaches a card that names the one US plant affected: the place the doubt sat in, named only after its close.
  const AB = D.after && D.after.abb;
  let AFTER = null;
  if (AB) {
    const th = THREADS.find((x) => x.d.n === AB.n);
    const zC = (dayOf(AB.place_posted) + 0.5) * M;
    const card = { side: 'L', kind: 'after', d: th.d, ab: AB, tag: th.tag, n: 'after-' + AB.n, x: th.x, z: zC,
      appear: dayOf(AB.place_posted) + 0.45, fall: null, tilt: null, yaw0: 0, ph: 0, ph2: 0, landX: 0, landZ: 0,
      landYaw: (hash(4100) - 0.5) * 0.12, laid: true, S: 1.6 };
    items.push(card);
    AFTER = { x: th.x, z0: th.zEnd, zCard: zC, from: dayOf(AB.posted_after_close[0]) + 0.45, card };
  }
  // where the thread after the close runs at record time t: from the close to the day the record stands at, until the card
  function afterAt(x) { if (!AFTER || x < AFTER.from) return null; return { z0: AFTER.z0, z1: Math.min(AFTER.zCard, (Math.max(x, 0) + 0.5) * M) }; }
  // taken up and let down on its cord when its sender writes again: how far, at record time t
  function liftAt(it, x) {
    if (!it.updates) return 0;
    let u = -1; for (const a of it.updates) if (x >= a && x < a + 0.9) u = (x - a) / 0.9;
    return u < 0 ? 0 : 0.32 * Math.sin(Math.PI * u) * (1 - 0.25 * u);
  }
  // where a thread runs at record time t: from under its tag to the card while the day is ahead; past the day, or with no
  // day named, on to the day the record stands at; once answered or closed, to the day the public read it
  function threadAt(th, x) {
    if (x < th.appear) return null;
    const open = x < th.endAt;
    const zNow = (Math.max(x, 0) + 0.5) * M;
    const z1 = open ? (th.named ? Math.max(th.zCard, zNow) : zNow) : Math.max(th.named ? th.zCard : 0, th.zEnd);
    return { open, z0: th.z0, z1 };
  }
  const lights = items.filter((it) => it.kind === 'rule');
  const kept = items.filter((it) => it.kind === 'nrc' && it.fall !== null);   // let down: the floor keeps each in light
  const harmZ = dayOf(D.right.harm) * M, harmAt = dayOf(D.right.harm) + 0.5, harmShown = dayOf(D.right.told.find((c) => c.case === 'escape').pub) + 0.45;

  // ------------------------------------------------------------------------------------------------ the state at a time
  // every motion is a closed form of the record's time t (in days) and, for the idle sway, of the clock: scrubbing the
  // year lands every tag where the record puts it
  function stateAt(it, t) {
    if (t < it.appear) return null;
    if (it.laid) return { mode: 'laid', u: clamp((t - it.appear) / 0.6, 0, 1) };
    if (it.arrived) return { mode: 'down', u: clamp((t - it.appear) / 0.6, 0, 1) };
    if (it.fall !== null && t >= it.fall) { const u = (t - it.fall) / 1.5; return u >= 1 ? { mode: 'down' } : { mode: 'falling', u }; }
    const u = it.appear > -1e8 ? clamp((t - it.appear) / 0.9, 0, 1) : 1;
    return { mode: 'hanging', u, tilted: it.tilt !== null && t >= it.tilt ? clamp((t - it.tilt) / 0.6, 0, 1) : 0, lift: liftAt(it, t) };
  }
  function counts(t) {
    let hanging = 0, down = 0, laid = 0, tilted = 0, hangingR = 0, rule = 0, arrived = 0, withdrawn = 0, alleged = 0, open = 0, days = 0, answered = 0, after = 0;
    for (const th of THREADS) { const s = threadAt(th, t); if (s && s.open) open++; }
    for (const it of items) {
      const s = stateAt(it, t); if (!s) continue;
      if (it.kind === 'day') { days++; if (t >= it.answer) answered++; continue; }
      if (it.kind === 'after') { after++; continue; }
      if (it.kind === 'rule') { rule++; continue; }
      if (it.kind === 'withdrawn') { withdrawn++; continue; }
      if (it.kind === 'alleged') { alleged++; continue; }
      if (it.arrived) arrived++;
      if (it.side === 'R') { if (s.mode === 'laid') laid++; else hangingR++; }
      else if (s.mode === 'hanging' || s.mode === 'falling') { hanging++; if (s.tilted) tilted++; }
      else down++;
    }
    return { hanging, down, laid, tilted, hangingR, rule, arrived, withdrawn, alleged, open, days, answered, after };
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
  function face(it, retracted, chg) {
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, CELL_W, CELL_H); cx.fillStyle = '#000'; cx.textBaseline = 'alphabetic';
    let top, head, foot, foot2 = null;
    if (it.kind === 'nrc') {
      const r = it.r;
      top = 'No. ' + r.n + ' · ' + (r.kind || '').toUpperCase() + (r.st ? ' · ' + r.st : '');
      head = (r.head || '').replace(/^AGREEMENT STATE REPORT\s*-\s*/, '');
      foot = (r.pub ? 'SAID ' + fmt(r.nd).toUpperCase() + ' · POSTED ' + fmt(r.pub).toUpperCase() : 'SAID ' + fmt(r.nd, true).toUpperCase() + ' · ON THE RECORD');
      // who let it down: the one who said it holds the say, and uses it in public
      const by = r.ret && /licensee/.test(r.ret.by) ? 'THE LICENSEE' : 'THE STATE';
      if (retracted) foot2 = 'TAKEN BACK BY ' + by + ' · ' + fmt(r.ret.on).toUpperCase();
      if (r.ret && r.ret.partial && retracted) foot2 = 'PARTLY TAKEN BACK · ' + fmt(r.ret.on).toUpperCase();
      // state 5: words the log changed where they stood, with no mark of its own; the hall marks them
      if (chg) foot2 = 'CHANGED, NO MARK: ' + D.after.rows[String(r.n)].changed_in_place_on.slice(0, chg).map((x) => fmt(x).toUpperCase()).join(', ');
    } else if (it.kind === 'withdrawn') {
      const g = it.g;
      top = 'WITHDRAWN 1 DEC · A MODEL';
      head = 'THE OPERATING-REACTOR RULE: OWED ' + (it.w.bound === 'around' ? 'C. ' : 'BY ') + fmt(g.due).toUpperCase() + '. IT DOES NOT REACH A TRAINING RUN';
      foot = 'HUNG HERE 30 NOV, STATE 2';
      foot2 = 'WITHDRAWN 1 DEC, THE CHECK';
    } else if (it.kind === 'rule') {
      const g = it.g;
      top = 'THE RULE FOR A REACTOR NOT YET RUNNING';
      const around = it.w.bound === 'around';
      head = (around ? 'AROUND ' : '') + fmt(g.ev, true).toUpperCase() + ': ' + it.w.what;
      foot = 'HELD 60 DAYS · OWED ' + (around ? 'C. ' : 'BY ') + fmt(g.due).toUpperCase();
      foot2 = 'POSTED ' + span(g.pub, g.pub_late).toUpperCase() + ' · A MODEL';
    } else if (it.kind === 'day') {
      // the card at the day a sender named for its answer: blank but for the day until the answer is posted; then the
      // sender's own words. (The flag passed as `retracted` means, for a card, that its answer is posted.)
      const d = it.d, who = d.who.replace(/^.*\/\s*/, '').toUpperCase();
      if (!retracted && d.named) {   // (a doubt with no day named has no card until it is closed)
        top = 'EN ' + d.n + ' · POSTED OPEN ' + fmt(d.posted).toUpperCase();
        head = 'THE DAY ' + who + ' NAMED FOR ITS ANSWER: ' + fmt(d.named, true).toUpperCase();
        foot = 'NAMED BY THE ONE WHO REPORTS';
        foot2 = 'NOT YET ANSWERED';
      } else if (d.end === 'answered') {
        top = 'ANSWERED BY ' + who + ' · POSTED ' + fmt(d.end_posted).toUpperCase();
        const q = d.q_outcome.length > 70 && d.q_outcome.indexOf('determined') > 0 ? '…' + d.q_outcome.slice(d.q_outcome.indexOf('determined')) : d.q_outcome;
        head = '“' + q.replace(/\.$/, '') + '”';
        foot = 'OPEN IN PUBLIC ' + d.open_days + ' DAYS';
        foot2 = d.late < 0 ? (-d.late) + (d.late === -1 ? ' DAY' : ' DAYS') + ' BEFORE THE DAY IT NAMED' : d.late === 0 ? 'ON THE DAY IT NAMED' : d.late + (d.late === 1 ? ' DAY' : ' DAYS') + ' AFTER THE DAY IT NAMED';
      } else {
        top = 'CLOSED BY ' + who + ' · POSTED ' + fmt(d.end_posted).toUpperCase();
        head = '“' + d.q_outcome.replace(/\.$/, '') + '”';
        foot = 'OPEN ' + d.open_days + ' DAYS · NO DAY NAMED';
        foot2 = 'NO RESULT GIVEN';
      }
    } else if (it.kind === 'after') {
      // ABB's doubt after its close: posted twice more, the place named, no result
      const ab = it.ab, ds = ab.posted_after_close;
      top = 'CLOSED, THEN POSTED ' + (ds.every((x) => x.slice(0, 7) === ds[0].slice(0, 7)) ? ds.map((x) => +x.slice(8)).join(', ') + ' ' + MON[+ds[0].slice(5, 7) - 1].toUpperCase() : ds.map((x) => fmt(x).toUpperCase()).join(', '));
      head = '“' + ab.q_place.replace(/\.$/, '') + '”';
      foot = 'THE PLACE, ' + ab.place_days_after_posted + ' DAYS AFTER POSTED';
      foot2 = 'NO RESULT ADDED';
    } else if (it.kind === 'alleged') {
      top = 'ALLEGED · THE STATE’S COMPLAINT';
      head = '21–26 JUNE: THE MAKER’S STAFF VISITED THE AGENTS’ WIKI AND SAW THEM ACTIVE';
      foot = 'A FOURTH WORD, IF IT WAS ONE';
      foot2 = 'FILED 16 NOV · NOT A FINDING';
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
    // a sender's answer, quoted in its own case, is set a size smaller so its words fit
    const hs = (it.kind === 'day' && retracted) || it.kind === 'after' ? 15 : 17;
    const lines = wrap(head, 'bold ' + hs + 'px ' + SANS, CELL_W - 36, 3);
    cx.font = 'bold ' + hs + 'px ' + SANS; lines.forEach((l, i) => cx.fillText(l, 18, 45 + i * (hs + 3)));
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
      // the mode: 0 paper, 1 the rule's light, 2 a light withdrawn, 3 paper let down (kept in light), 4 chalk (alleged),
      // 5 paper with a doubt posted open (its edge red, the thread's red, until the answer is posted)
      float m = floor((vSel + 0.01) / 4.0), sel = vSel - 4.0 * m;
      float ghost = (m > 0.5 && m < 2.5) ? 1.0 : 0.0;
      if (abs(ghost - uPass) > 0.5) discard;   // paper and chalk in the first pass, light in the second
      if (m > 1.5 && m < 2.5) {  // withdrawn: the outline of the light that hung here, no glow, its words cold and faint
        float edge = 1.0 - smoothstep(0.0, 3.5, min(e.x, e.y));
        float f = exp(-length(vP - uEye) * uFog * 0.5);
        o = vec4(vec3(0.50, 0.54, 0.62) * (0.30 * edge + 0.16 * ink + 0.012) * f * vA * (1.0 + 0.5 * sel), 1.0);
        return;
      }
      if (m > 3.5 && m < 4.5) {  // chalk: an allegation drawn on the floor, dashed at its edge, neither paper nor light
        float edge = (1.0 - smoothstep(1.5, 3.5, min(e.x, e.y))) * step(5.0, mod(q.x + q.y, 13.0));
        float a = max(edge, ink * 0.92);
        if (a < 0.04) discard;
        vec3 chalk = vec3(0.86, 0.86, 0.82) * (0.55 + 0.9 * reading(vP) + 0.4 * sky(vP)) * (1.0 + 0.3 * sel);
        o = vec4(fogged(chalk, vP), a * vA * 0.85);
        return;
      }
      if (m > 2.5) lit += 0.62;  // let down: the floor keeps it in light
      if (m > 0.5 && m < 1.5) {  // the rule's light: no paper, a sheet of light the size of the word's paper, the words in its shadow;
                                 // added to what is behind it, as light is
        float edge = 1.0 - smoothstep(0.0, 5.0, min(e.x, e.y));
        float glow = 0.75 + 0.25 * (1.0 - length(vUV - 0.5) * 1.3);
        float f = exp(-length(vP - uEye) * uFog * 0.35);
        float k = (0.42 * glow + 0.5 * edge) * (1.0 - 0.78 * ink) * (1.0 + 0.3 * sel);
        o = vec4(vec3(1.0, 0.86, 0.62) * k * f * vA, 1.0);
        return;
      }
      vec3 c = mix(paper, vec3(0.08, 0.075, 0.07), ink * 0.92) * lit;
      if (m > 4.5) { float edge = 1.0 - smoothstep(3.0, 9.0, min(e.x, e.y)); c = mix(c, vec3(0.80, 0.19, 0.12) * (0.45 + 0.75 * lit), edge * 0.95); }
      c += sel * vec3(0.10, 0.08, 0.04);
      o = vec4(fogged(c, vP), vA);
    }`);
  // floor, walls, ceiling, skylights, the harm line
  const roomProg = prog(`#version 300 es
    layout(location=0) in vec3 aP; layout(location=1) in float aK; uniform mat4 uVP; out vec3 vP; out float vK;
    void main() { vP = aP; vK = aK; gl_Position = uVP * vec4(aP, 1.0); }`,
  `#version 300 es
    precision highp float; ${COMMON}
    in vec3 vP; in float vK; uniform float uHarm; uniform float uHarmOn; uniform vec3 uPool[3]; uniform vec3 uKept[24]; uniform vec4 uThread[5]; out vec4 o;
    float slab(vec2 p) { vec2 f = abs(fract(p / vec2(1.2, 1.2)) - 0.5); return smoothstep(0.494, 0.5, max(f.x, f.y)); }
    void main() {
      vec3 c;
      if (vK < 0.5) {            // floor
        float g = 0.045 + 0.012 * sin(vP.z * 0.37 + vP.x * 1.3) * sin(vP.x * 2.1 - vP.z * 0.11);
        c = vec3(g, g * 1.02, g * 1.08) * (1.0 - 0.35 * slab(vP.xz));
        c *= 0.6 + 1.1 * sky(vP) + 1.6 * reading(vP);
        // the harm: from 8 July a cold faint seam across the right, unnamed, while nobody outside knows; from 16 July, when
        // the harmed company told, lit and named
        float hl = exp(-pow((vP.z - uHarm) / 0.05, 2.0)) * step(0.35, vP.x) * step(0.25, uHarmOn);
        c += hl * mix(vec3(0.07, 0.08, 0.10), vec3(0.42, 0.36, 0.30), step(0.75, uHarmOn));
        // each notification let down lies in a pale pool of its own: the floor keeps what was taken back
        for (int i = 0; i < 24; i++) { vec2 d = vP.xz - uKept[i].xy; c += uKept[i].z * exp(-dot(d, d) / 0.09) * vec3(0.16, 0.17, 0.19); }
        // a doubt posted open: a red thread along the floor from under its tag to the day its sender named, or on to the
        // record's day where none was named; once the answer is posted it stays, dull (w: 1 open, 0.3 answered or closed);
        // the fifth is the thread after a close, pale as the paper (w: 0.15)
        for (int i = 0; i < 5; i++) {
          vec4 T = uThread[i]; if (T.w <= 0.0) continue;
          float inz = smoothstep(T.y - 0.03, T.y, vP.z) * (1.0 - smoothstep(T.z, T.z + 0.03, vP.z));
          float dx = abs(vP.x - T.x), core = exp(-pow(dx / 0.024, 2.0)), halo = exp(-pow(dx / 0.2, 2.0));
          float lit2 = 0.5 + 1.5 * reading(vP) + 0.6 * sky(vP);
          vec3 red = T.w > 0.5 ? vec3(0.82, 0.19, 0.12) : T.w > 0.2 ? vec3(0.20, 0.12, 0.11) : vec3(0.34, 0.33, 0.30);
          c += inz * (core + 0.09 * halo * step(0.5, T.w)) * red * lit2;
        }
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
      // a doubt's thread, dropping from its tag to the floor: the red of the thread, as the room lights it
      if (vA < -0.5) { vec3 r = vec3(0.82, 0.19, 0.12) * (0.45 + 1.3 * reading(vP) + 0.5 * sky(vP)); o = vec4(fogged(r, vP), clamp(-vA - 1.0, 0.0, 1.0)); return; }
      if (vA > 1.5) { float f = exp(-length(vP - uEye) * uFog * 0.55); o = vec4(mix(vec3(0.018, 0.02, 0.026), vec3(1.0, 0.86, 0.6), f), (vA - 2.0) * (0.5 + 0.5 * f)); return; }
      // the AI rails and their hooks, set up and held by no one: brass that catches the light, so the bare side reads as a
      // place made ready, not as dark
      if (vA > 0.95) { vec3 b = vec3(0.80, 0.70, 0.52) * (0.22 + 1.2 * reading(vP) + 0.55 * sky(vP)); o = vec4(fogged(b, vP), 0.9); return; }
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
  const LINES = new Float32Array((items.length + THREADS.length) * 8);
  const railArr = [];
  for (const rx of RAILS) {
    railArr.push(rx, H_CEIL - 0.02, -14, 1.2, rx, H_CEIL - 0.02, END * M + 10, 1.2);
    // hooks, empty, every day's width: a place made ready for each day's word, and a little ring at each hook's end
    for (let z = -14; z < END * M + 10; z += 0.7) {
      railArr.push(rx, H_CEIL - 0.02, z, 1.1, rx, H_CEIL - 0.21, z, 1.1);
      railArr.push(rx - 0.035, H_CEIL - 0.21, z, 1.1, rx + 0.035, H_CEIL - 0.21, z, 1.1);
    }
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
  function upload(i, it, retracted, chg) {
    face(it, retracted, chg || 0);
    const d = cx.getImageData(0, 0, CELL_W, CELL_H).data;
    for (let k = 0, j = 0; k < px.length; k++, j += 4) px[k] = d[j];
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, (i % COLS) * CELL_W, Math.floor(i / COLS) * CELL_H, CELL_W, CELL_H, gl.RED, gl.UNSIGNED_BYTE, px);
    it.faceRetracted = retracted; it.faceChg = chg || 0;
  }
  items.forEach((it, i) => { it.cell = i; upload(i, it, false); });

  // ---- floor words: the months, the two sides at the entrance, the harm
  const LW = 2048, LH = 2048, lab = document.createElement('canvas'); lab.width = LW; lab.height = LH;
  const lx = lab.getContext('2d'); lx.fillStyle = '#000'; lx.fillRect(0, 0, LW, LH); lx.fillStyle = '#fff'; lx.textBaseline = 'middle';
  const labels = [];   // {u0,v0,u1,v1, x, z, w, h}
  let slotY = 0;
  function label(text, font, x, z, w, from) {
    lx.font = font; const tw = Math.min(LW, Math.ceil(lx.measureText(text).width) + 16), th = 64;
    if (slotY + th > LH) return;
    lx.fillText(text, 8, slotY + th / 2);
    if (w < 0) w = tw * -w;   // a negative width is metres per pixel of type, so rows of one size read alike
    const h = w * th / tw;
    labels.push({ u0: 0, v0: slotY / LH, u1: tw / LW, v1: (slotY + th) / LH, x, z, w, h, from: from === undefined ? -1e9 : from });
    slotY += th;
  }
  for (let m = 0; m < 12; m++) {
    const d = (Date.UTC(2026, m, 1) - DAY0) / 864e5; if (d > END) break;
    label(['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][m], '600 40px ' + SANS, 0, d * M, 1.1);
  }
  label('SAID TO THE NUCLEAR REGULATOR · ITS PUBLIC LOG', '600 30px ' + SANS, -2.7, 0.9, 3.6);
  label('THE AI TEXTS · FOUR DUTIES TO REPORT · NONE MAKES A REPORT PUBLIC', '600 30px ' + SANS, 2.75, 0.9, 3.6);
  // the files behind the two sides (the Field's codes of check 100): a reactor's call goes into a file the regulator opened
  // with its licence, before anything happened; of the four rails, two have a file only once the maker opens it itself
  const FL = D.right.files;
  label('A REACTOR’S CALL GOES INTO A FILE THE REGULATOR OPENED WITH ITS LICENCE, BEFORE ANYTHING HAPPENED', '500 26px ' + SANS, -2.7, 0.5, -0.0029);
  const RAIL_NAME = { EU4: 'AI ACT · SERIOUS INCIDENT', COP3: 'EU CODE · SERIOUS BREACH', CA4: 'CALIFORNIA · CRITICAL SAFETY INCIDENT', CA5: 'CALIFORNIA · IMMINENT DANGER' };
  FL.rails.forEach((r, i) => label(RAIL_NAME[r.id] + ' · ' + (r.file_before === 'yes' ? 'A FILE ONLY ONCE THE MAKER OPENS IT ITSELF' : 'NO FILE BEFORE THE WORD'),
    '500 26px ' + SANS, 2.75, 0.52 - i * 0.2, -0.0036));
  // in the aisle, at the visitor's feet where the hall begins and ends
  label('ON BOTH SIDES THE ONE WHO REPORTS HOLDS THE SAY', '600 30px ' + SANS, 0, 1.1, 1.75);
  label('THIS HALL GIVES YOU SIGHT OF IT, NOT SAY', '600 30px ' + SANS, 0, 1.32, 1.75);
  label('8 JULY 2026 · THE MAKER’S AGENTS REACH THE INTERNET', '600 28px ' + SANS, 0.1, harmZ + 0.25, 2.3, harmShown);
  const labTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, labTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, LW, LH, 0, gl.RED, gl.UNSIGNED_BYTE, (() => { const d = lx.getImageData(0, 0, LW, LH).data, o = new Uint8Array(LW * LH); for (let k = 0, j = 0; k < o.length; k++, j += 4) o[k] = d[j]; return o; })());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const labArr = []; labels.forEach((L, i) => {
    const x0 = L.x - L.w / 2, x1 = L.x + L.w / 2, z0 = L.z - L.h / 2, z1 = L.z + L.h / 2;
    // read standing in the hall facing the past: the text runs left to right across, its top toward the past
    const v = [[x0, z0, L.u0, L.v0], [x1, z0, L.u1, L.v0], [x1, z1, L.u1, L.v1], [x0, z0, L.u0, L.v0], [x1, z1, L.u1, L.v1], [x0, z1, L.u0, L.v1]];
    for (const p of v) labArr.push(p[0], 0.004 + (L.from > -1e8 ? 0.0005 : 0), p[1], p[2], p[3]);
  });
  const labVAO = gl.createVertexArray(); gl.bindVertexArray(labVAO);
  const lbb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lbb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(labArr), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  const labCount = labels.length * 6;

  // ------------------------------------------------------------------------------------------------ the camera
  let t = -0.6, playing = false, speed = 1, walk = 0, yaw = -0.22, pitch = -0.04, last = 0, idleSince = 0, selected = -1;
  let attn = null;           // a turn of the head toward something the record just did
  let slowUntil = 0;         // a let-down in view slows the record a moment, so it can be seen
  let coda = null;           // the end
  const CODA_S = 48, ENTRANCE = 2.05;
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
      const S = it.S || (it.side === 'R' ? 2.6 : 1);
      const r = [S * Math.cos(yy), 0, S * Math.sin(yy)], up = [S * Math.sin(yy), 0, -S * Math.cos(yy)];
      // a laid word: lowered the last few centimetres onto the floor, as if put down
      return { C: [x, (it.kind === 'alleged' ? 0.003 : 0.006 + (1 - ease(u)) * 0.05) + (it.cell % 7) * 0.0004, z], R: r, U: up, A: s.mode === 'laid' || it.arrived ? ease(u) : 1, cord: null };
    }
    if (s.mode === 'hanging') {
      const drop = it.appear > -1e8 ? ease(s.u) : 1;
      const topY = H_CEIL - 0.25 - (H_CEIL - 0.25 - it.top) * drop + Math.sin(s.u * 9) * 0.02 * (1 - s.u) + (s.lift || 0);
      const sw = 0.045 * Math.sin(c * 0.7 + it.ph) + 0.02 * Math.sin(c * 1.9 + it.ph2);
      const tw = it.yaw0 + it.twist * (0.55 * Math.sin(c * 0.11 + it.ph2) + 0.2 * Math.sin(c * 0.37 + it.ph));
      const L = H_CEIL - topY;
      const ax = it.x, az = it.z;
      const tx = ax + Math.sin(sw) * L * 0.15, tz = az + Math.sin(sw * 0.7 + 0.3) * L * 0.08;
      // the rule's light is the size of the sheet of paper its word becomes on the floor in August
      const S = it.kind === 'withdrawn' ? 2.4 : it.kind === 'rule' ? 1.6 : 1;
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
  let ac = null, master = null, bed = null, bedGain = null;
  function startSound() {
    if (ac) return;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 3; }
    bed = ac.createBufferSource(); bed.buffer = n; bed.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const g = ac.createGain(); g.gain.value = 0.05; bed.connect(lp); lp.connect(g); g.connect(master); bed.start(); bedGain = g;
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
  // the day of the harm: the room's sound drops away for a few seconds, and nothing else happens
  function hush() {
    if (!ac || !bedGain) return;
    const now = ac.currentTime;
    bedGain.gain.cancelScheduledValues(now); bedGain.gain.setValueAtTime(bedGain.gain.value, now);
    bedGain.gain.linearRampToValueAtTime(0.0001, now + 0.8); bedGain.gain.setValueAtTime(0.0001, now + 5); bedGain.gain.linearRampToValueAtTime(0.05, now + 9);
  }
  // the allegation is drawn, not laid: a dry scrape, as chalk on stone
  function chalk(pos) {
    if (!ac || ac.state !== 'running') return;
    const e = view.eye, dist = Math.hypot(pos[0] - e[0], pos[2] - e[2]), gain = Math.min(1, 2.4 / (1 + dist * 0.3)), now = ac.currentTime;
    for (let k = 0; k < 4; k++) {
      const src = ac.createBufferSource(); src.buffer = api.noise; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3800 + k * 300; bp.Q.value = 2.2;
      const g = ac.createGain(), at = now + k * 0.55;
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.09 * gain, at + 0.05); g.gain.linearRampToValueAtTime(0.0001, at + 0.42);
      src.connect(bp); bp.connect(g); g.connect(master); src.start(at, Math.random() * 0.4, 0.5);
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
    // the record slows while the visitor is walked back, and for a moment when a notification is let down in view
    const vs = visit ? 0.25 : (c < slowUntil ? 0.3 : 1);
    if (playing) { t = Math.min(END, t + dt * speed * vs); if (t >= END) { playing = false; syncPlay(); if (c - idleSince > 3) coda = { start: c }; } }
    if (playing && t > t0) events(t0, t);
    // the head turns toward what the record just did, when the visitor has let go
    if (coda) {
      // the end: the year has run. The visitor is walked back through it along the right, past every empty hook, to the
      // entrance, and looks down at the floor where the hall says what it gave
      const u = clamp((c - coda.start) / CODA_S, 0, 1), k = 1 - Math.exp(-dt * 0.8);
      walk = (ENTRANCE - (END * M + 2.2)) * (0.5 - 0.5 * Math.cos(Math.PI * u));
      const wantYaw = u < 0.8 ? 0.42 : 0.0, wantPitch = u < 0.85 ? 0.12 : -0.95;
      yaw += (wantYaw - yaw) * k; pitch += (wantPitch - pitch) * k;
    } else if (visit) {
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
    gl.uniform1f(gl.getUniformLocation(roomProg, 'uHarmOn'), t >= harmShown ? 1 : t >= harmAt ? 0.5 : 0);
    const pool = new Float32Array(9);
    lights.forEach((it, i) => { pool.set([it.x + 0.25, it.z, clamp((t - it.appear) / 0.9, 0, 1)], i * 3); });
    gl.uniform3fv(gl.getUniformLocation(roomProg, 'uPool'), pool);
    const kp = new Float32Array(72);
    kept.forEach((it, i) => { if (i < 24 && it.pose && it.pose.cord === null && stateAt(it, t)) kp.set([it.pose.C[0], it.pose.C[2], (stateAt(it, t).mode === 'down' ? 1 : 0)], i * 3); });
    gl.uniform3fv(gl.getUniformLocation(roomProg, 'uKept'), kp);
    const tp = new Float32Array(20);
    THREADS.forEach((th, i) => { const s = threadAt(th, t); if (s && i < 4) tp.set([th.x, s.z0, s.z1, s.open ? 1 : 0.3], i * 4); });
    const sa = afterAt(t); if (sa) tp.set([AFTER.x, sa.z0, sa.z1, 0.15], 16);
    gl.uniform4fv(gl.getUniformLocation(roomProg, 'uThread'), tp);
    gl.bindVertexArray(roomVAO); gl.drawArrays(gl.TRIANGLES, 0, roomArr.length / 4);

    // instances
    visible.length = 0; let k = 0, nl = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i], s = stateAt(it, t); if (!s) continue;
      if (Math.abs(it.z - view.eye[2]) > 150) continue;
      const wantRet = it.kind === 'day' ? t >= it.answer : it.kind === 'nrc' && (it.arrived || (it.fall !== null && t >= it.fall + 0.6) || (it.tilt !== null && t >= it.tilt));
      const chg = it.changes ? it.changes.filter((x) => t >= x).length : 0;
      if (wantRet !== !!it.faceRetracted || chg !== (it.faceChg || 0)) upload(it.cell, it, wantRet, chg);
      const p = pose(it, s, c);
      it.pose = p;
      const o = k * 12;
      const openNow = (it.open && t < it.close) || (it.kind === 'day' && t < it.answer);
      const mode = it.kind === 'rule' ? 1 : it.kind === 'withdrawn' ? 2 : it.kind === 'alleged' ? 4 : openNow ? 5 : (it.kind === 'nrc' && (s.mode === 'down' || s.mode === 'falling') && (it.fall !== null || it.arrived)) ? 3 : 0;
      INST.set(p.C, o); INST.set(p.R, o + 3); INST.set(p.U, o + 6); INST[o + 9] = it.cell; INST[o + 10] = p.A; INST[o + 11] = (i === selected ? 1 : 0) + 4 * mode;
      visible.push(i); k++;
      if (p.cord) {
        const g = it.kind === 'rule' ? 2 : 0, dim = it.kind === 'withdrawn' ? 0.45 : 1;
        LINES.set([p.cord[0], p.cord[1], p.cord[2], g + (g ? 0.15 : 0.55 * dim), p.cord[3], p.cord[4], p.cord[5], g + (g ? 0.6 : 0.75 * dim)], nl * 8); nl++;
        // an open doubt: its thread drops from the tag's lower edge to the floor, where it runs on to the day named
        if (openNow && it.kind === 'nrc') {
          const bx = p.C[0] - p.U[0] * TAG_H / 2, by = p.C[1] - p.U[1] * TAG_H / 2, bz = p.C[2] - p.U[2] * TAG_H / 2;
          LINES.set([bx, by, bz, -1.95, it.x, 0.004, it.z, -1.95], nl * 8); nl++;
        }
      }
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(labProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(labProg, 'uVP'), false, VP);
    gl.uniform3fv(gl.getUniformLocation(labProg, 'uEye'), view.eye); gl.uniform1f(gl.getUniformLocation(labProg, 'uFog'), fog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, labTex); gl.uniform1i(gl.getUniformLocation(labProg, 'uLab'), 0);
    gl.bindVertexArray(labVAO); gl.depthMask(false);
    labels.forEach((L, i) => { if (t >= (L.from || -1e9)) gl.drawArrays(gl.TRIANGLES, i * 6, 6); });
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
    const laidNow = [], ruleNow = [], answeredNow = [], afterNow = [], againNow = [];
    for (const it of items) {
      if (it.kind === 'day') { if (it.answer > a && it.answer <= b) answeredNow.push(it); continue; }
      if (it.kind === 'after') { if (it.appear > a && it.appear <= b) { paper('laid', [it.x, 0.2, it.z]); afterNow.push(it); } continue; }
      // the sender wrote again: the tag is taken up and let down, with the sound of paper; after a close, the head turns to it
      if (it.updates) for (const u of it.updates) if (u > a && u <= b) { paper('lower', [it.x, it.top, it.z]); if (it.close !== undefined && u > it.close) againNow.push(it); }
      if (it.appear > a && it.appear <= b) {
        if (it.kind === 'rule') { tone([it.x, it.top, it.z]); ruleNow.push(it); continue; }
        if (it.kind === 'withdrawn') continue;   // a withdrawn light comes down without a sound
        if (it.kind === 'alleged') { chalk([it.x, 0.1, it.z]); laidNow.push(it); continue; }
        paper(it.laid || it.arrived ? 'laid' : 'lower', [it.x, it.laid || it.arrived ? 0.2 : 1.5, it.z]);
        if (it.side === 'R') laidNow.push(it);
      }
      if (it.fall !== null && !it.arrived && it.fall > a && it.fall <= b) {
        paper('fall', [it.x, 1.2, it.z]);
        // a let-down in view: the record slows a moment and the head turns to it, so the step's hinge is seen
        if (!visit && Math.abs(it.z - view.eye[2]) < 40) { look(it, 6); if (last - idleSince > 3) slowUntil = last + 2.6; }
      }
    }
    // the day of the harm passes unseen: the room goes quiet, and an idle visitor is turned to the right, where nothing is
    if (harmAt > a && harmAt <= b) {
      hush();
      if (last - idleSince > 3) { visit = { z: harmZ, x: 2.7, y: 2.2, start: last, hold: 6 }; attn = null; }
      return;
    }
    // after its close, ABB's place named: an idle visitor is walked back to the card
    if (afterNow.length && last - idleSince > 3) { const it = afterNow[0]; visit = { z: it.z, x: it.x, y: 0, start: last, hold: 9 }; attn = null; return; }
    if (againNow.length && !visit && last - idleSince > 3) look(againNow[0], 6);
    // an answer posted: the card at the day named is written, by the sender itself; an idle visitor is turned to it
    for (const it of answeredNow) paper('laid', [it.x, 0.2, it.z]);
    if (answeredNow.length && last - idleSince > 3) {
      const it = answeredNow[0];
      visit = { z: it.z, x: it.x, y: 0, start: last, hold: 7 }; attn = null;
      return;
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
    const s = fmtDay(Math.max(0, t)) + '|' + k.hanging + '|' + k.down + '|' + k.laid + '|' + k.hangingR + '|' + k.rule + '|' + k.open;
    if (s === lastStat) return; lastStat = s;
    stat.querySelector('[data-k="day"]').textContent = t < 0 ? 'Thu 1 Jan 2026' : fmtDay(Math.min(t, END - 0.01));
    stat.querySelector('[data-k="hanging"]').textContent = k.hanging;
    stat.querySelector('[data-k="down"]').textContent = k.down;
    stat.querySelector('[data-k="laid"]').textContent = k.laid;
    stat.querySelector('[data-k="hangingR"]').textContent = k.hangingR;
    stat.querySelector('[data-k="rule"]').textContent = k.rule;
    stat.querySelector('[data-k="open"]').textContent = k.open;
    const sc = $('#scrub'); if (document.activeElement !== sc) sc.value = String(Math.max(0, t).toFixed(2));
  }
  function syncPlay() { $('#play').textContent = playing ? 'pause' : (t >= END ? 'again' : 'play'); }
  $('#play').addEventListener('click', () => { if (t >= END) { t = -0.6; walk = 0; yaw = -0.22; pitch = -0.04; } coda = null; playing = !playing; syncPlay(); });
  $('#speed').addEventListener('click', () => { speed = speed === 1 ? 4 : speed === 4 ? 0.5 : 1; $('#speed').textContent = speed === 0.5 ? '½ day a second' : speed + (speed === 1 ? ' day a second' : ' days a second'); });
  $('#toMay').addEventListener('click', () => { t = dayOf('2026-05-20'); walk = 0; idleSince = 0; coda = null; });
  $('#today').addEventListener('click', () => { walk = 0; yaw = -0.22; pitch = -0.04; coda = null; });
  const sc = $('#scrub'); sc.max = String(END); sc.step = '0.05';
  sc.addEventListener('input', () => { t = +sc.value; idleSince = last; coda = null; });

  // looking and walking
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; canvas.setPointerCapture(e.pointerId); idleSince = last; attn = null; visit = null; coda = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    yaw = drag.yaw + dx * 0.005; pitch = clamp(drag.pitch + dy * 0.004, -0.9, 0.7); idleSince = last;
  });
  canvas.addEventListener('pointerup', (e) => { if (drag && !drag.moved) pick(e); drag = null; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); visit = null; coda = null; walk = clamp(walk + e.deltaY * 0.01, -(Math.max(t, 0) * M + 14), 0); idleSince = last; }, { passive: false });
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
    idleSince = last; attn = null; visit = null; coda = null; e.preventDefault();
  });
  let hold = null;
  const holdWalk = (dir) => (e) => { e.preventDefault(); clearInterval(hold); coda = null; hold = setInterval(() => { walk = clamp(walk + dir * 0.35, -(Math.max(t, 0) * M + 14), 0); idleSince = last; }, 40); };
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
      if (it.open) h += openHtml(it.open);
      h += '<p class="meta"><a href="' + page + '" rel="noopener">the NRC’s report for ' + fmt(r.pages[0], true) + '</a></p>';
    } else if (it.kind === 'day') {
      const d = it.d;
      h += '<p class="meta">EN ' + d.n + ' · ' + esc(d.site) + ' · ' + (t >= it.answer ? (d.end === 'answered' ? 'answered by the sender' : 'closed by the sender, no result') : 'posted open, not yet answered') + '</p>';
      h += '<h3>' + (d.named ? 'The day ' + esc(d.who.replace(/^.*\/\s*/, '')) + ' named for its answer: ' + fmt(d.named, true) : esc(d.who) + ' closed its evaluation') + '</h3>';
      h += '<p class="meta">' + esc(d.what) + '</p>';
      h += openHtml(d);
    } else if (it.kind === 'after') {
      h += afterHtml(it.ab, it.d);
    } else if (it.kind === 'withdrawn') {
      const g = it.g, w = it.w, RR = D.right.rerun;
      h += '<p class="meta">Withdrawn 1 December 2026 · the check (state 3) · a model, not a record</p>';
      h += '<h3>The light that hung here in state 2</h3>';
      h += '<p>On 30 November this place held a light: the maker’s word of ' + fmt(g.ev, true) + (w.bound === 'around' ? ' (around)' : '') + ' as the US rule for operating power reactors would have hung it, owed within ' + RULE.hours + ' hours, by ' + fmt(g.due, true) + ', and posted from ' + fmt(g.pub, true) + ', before the harm. It was the Field’s model of study 99.</p>';
      h += '<h4>Why it is withdrawn</h4><p>That rule binds <q>' + esc('each nuclear power reactor licensee … holding an operating license') + '</q> (10 CFR 50.72(a)(1)), and the word came from a training run, the stage of research. The Field’s check 100 coded the stage and found the rule does not reach it; this work read the rule again on 1 December and found the same. The light stays where it hung, dark, so that what was shown and taken back can be seen, as the nuclear log keeps its retractions. The light that does reach this stage hangs lower over the same place (open it).</p>';
      h += '<table class="when"><tr><td>owed, in the withdrawn model</td><td>' + fmt(g.due, true) + '</td></tr><tr><td>posted, in the withdrawn model</td><td>' + fmt(g.pub, true) + ' to ' + fmt(g.pub_research, true) + '</td></tr><tr><td>withdrawn</td><td>' + fmt(RR.withdrawn_on, true) + '</td></tr></table>';
      h += '<p class="meta"><a href="' + esc(D.sources.results99.url) + '" rel="noopener">results99.json</a> (study 99, the model) · <a href="' + esc(D.sources.results100.url) + '" rel="noopener">results100.json</a> (check 100, the withdrawal) · <a href="' + esc(D.sources.cfr5072.url) + '" rel="noopener">10 CFR 50.72</a></p>';
    } else if (it.kind === 'rule') {
      const g = it.g, w = it.w, RR = D.right.rerun;
      h += '<p class="meta">The rule for a reactor not yet running · a model, not a record</p>';
      h += '<h3>Had the maker been inside the duty that reaches its stage</h3>';
      h += '<p>' + fmt(g.ev, true) + (w.bound === 'around' ? ' (around)' : '') + ', by the maker’s own account: <q>' + esc(w.quote) + '</q></p>';
      h += '<p>The US nuclear rule that reaches a reactor before it runs, the construction-stage rule (10 CFR 50.55(e)), lets a holder evaluate a deviation for up to 60 days from discovery; a word still in doubt then is owed as an interim report. Were the maker inside it, by a public act and not by its own count, this word would have been owed by ' + fmt(g.due, true) + ', ' + nDays(Math.abs(daysBetween(D.right.harm, g.due))) + ' after the harm, and carried on the public log between ' + fmt(g.pub, true) + ' and ' + fmt(g.pub_late, true) + ', as this year’s ' + RR.interim_n + ' open evaluations on the log were, ' + RR.interim_lag_min + ' to ' + RR.interim_lag_max + ' days after they were made, on the next day the NRC posted a report.' +
        (g.pub > w.pub ? ' By then the maker had told the public itself, on ' + fmt(w.pub, true) + '.' : '') + '</p>';
      h += '<p>Its cord, like every cord in the hall, is the time the word could be held before it was owed: sixty days, so it hangs at the knee. It hangs as light because it was never said.</p>';
      h += '<table class="when"><tr><td>said, by the maker’s account</td><td data-v="ev">' + fmt(g.ev, true) + '</td></tr><tr><td>owed, in the model</td><td data-v="due">' + fmt(g.due, true) + '</td></tr>' +
        '<tr><td>on the log, in the model</td><td data-v="pub">' + fmt(g.pub, true) + ' to ' + fmt(g.pub_late, true) + '</td></tr><tr><td>made public, in fact</td><td>' + fmt(w.pub, true) + ', by the maker</td></tr></table>';
      h += '<h4>The limit of the model</h4><p>It puts the maker inside a duty no text puts it in, and gives the rule’s outer limit, not the earliest day a word could have come. Whether a 50.55(e) interim report would reach the event log is not shown: none of this year’s ' + D.counts.part21 + ' Part 21 events on the log cites 50.55(e), whose interim clause repeats Part 21’s word for word, so the light comes down as Part 21’s open evaluations were posted (the Field, reading 101). Corrected 1 December: this year’s log holds ' + RR.interim_n + ' open evaluations under Part 21, ' + RR.interim_labelled_n + ' of them filed as interim reports (the Field, reading 101), where this panel said three; the span does not move. Of the eight duties the Field read, only the EU aviation rule reaches the research stage and would have made a word owed before the harm (by ' + fmt(RR.aviation_first_due, true) + '), and it publishes only counts. Under none of the eight would the public have read a word before the harm (check 100).</p>';
      h += '<p class="meta"><a href="' + esc(D.sources.results100.url) + '" rel="noopener">the Field’s results100.json</a> (check 100) · <a href="' + esc(D.sources.cfr5055e.url) + '" rel="noopener">10 CFR 50.55(e)</a> · the log’s interim reports in this work’s <a href="record.json">record.json</a></p>';
    } else if (it.kind === 'alleged') {
      const al = it.a;
      h += '<p class="meta">Alleged, not found · the State of California’s complaint, filed ' + fmt(al.pub, true) + '</p>';
      h += '<h3>A fourth word, if it was one</h3>';
      h += '<p>The maker’s own report gives three early words before the harm. The state’s complaint lists ' + al.red_flags + ' red flags, and one the maker does not give:</p>';
      h += '<p><q>' + esc(al.quote) + '</q></p><p><q>' + esc(al.quote_ip) + '</q> …</p>';
      h += '<p>It is an allegation, resting on what outside researchers inferred, and no account says what the maker’s staff made of what they saw. So it is drawn in chalk across the six days it names, neither the record’s paper nor the model’s light, on the day the complaint made it public. The complaint’s own word for all four: <q>' + esc(al.heed) + '</q>.</p>';
      h += '<p class="meta"><a href="' + esc(al.src.url) + '" rel="noopener">the complaint</a> (read again on 1 December 2026, the same bytes as the Atelier’s copy) · the Atelier’s <a href="' + esc(D.sources.check.url) + '" rel="noopener">check.json</a>, item “three”</p>';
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
  // a doubt posted open, as the panel of its tag and of its card gives it: the sender's own words as the NRC posted them
  // (the Atelier's reading, word for word), the days (the Field's reading 101, held against this work's record)
  function openHtml(d) {
    const pg = (day) => 'https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/event-notification-reports/' + day.slice(0, 4) + '/' + day + 'en';
    const late = d.late === null || d.late === undefined ? null : d.late;
    let h = '<h4>Posted open, ' + fmt(d.posted, true) + '</h4>';
    h += '<p>Under ' + esc(d.cites) + ', ' + nDays(d.lag) + ' after it was said, while its sender was still evaluating it. As first posted: <q>' + esc(d.q_open) + '</q></p>';
    if (d.q_named && d.q_named !== d.q_open) h += '<p><q>' + esc(d.q_named) + '</q></p>';
    if (!d.named) h += '<p>It named no day for its answer' + (d.q_status ? ', only one for its next word: <q>' + esc(d.q_status) + '</q>' : '') + '.</p>';
    h += '<h4>' + (d.end === 'answered' ? 'Answered by the sender, ' : 'Closed by the sender, no result, ') + fmt(d.end_update, true) + '</h4>';
    h += '<p><q>' + esc(d.q_end) + '</q></p>';
    const lt = (D.open_later || {})[String(d.n)];
    if (lt) h += '<p>Amended after the close, with no result added (updates of ' + lt.pages.map((x) => fmt(x.last_update, true)).join(' and ') + '): ' + lt.quotes.map((q) => '<q>' + esc(q) + '</q>').join(' ') + '</p>';
    h += '<table class="when"><tr><td>said to the NRC</td><td>' + fmt(d.said, true) + '</td></tr>' +
      '<tr><td>posted open</td><td data-v="posted">' + fmt(d.posted, true) + '</td></tr>' +
      '<tr><td>the day it named</td><td data-v="named">' + (d.named ? fmt(d.named, true) : 'none') + '</td></tr>' +
      '<tr><td>' + (d.end === 'answered' ? 'answered' : 'closed') + ', posted</td><td data-v="end_posted">' + fmt(d.end_posted, true) + '</td></tr>' +
      '<tr><td>open in public</td><td data-v="open_days">' + nDays(d.open_days) + '</td></tr>' +
      (late !== null ? '<tr><td>against the day named</td><td>' + (late === 0 ? 'on the day' : nDays(Math.abs(late)) + (late < 0 ? ' early' : ' late')) + '</td></tr>' : '') + '</table>';
    const A = D.after && D.after.rows[String(d.n)];
    if (A) h += '<p class="meta" data-v="postings">On the log ' + A.postings.length + ' times: ' + A.postings.map((x) => fmt(x)).join(', ') + '; with a new word of its sender’s on ' + A.updated_on.map((x) => fmt(x)).join(', ') +
      ', when the tag is taken up and let down again (the Atelier read every daily report from ' + fmt(D.after.counts.scan_from, true) + ', ' + D.after.counts.reports_read + ' of them; this work’s own record carries the same days).</p>';
    if (D.after && D.after.abb && D.after.abb.n === d.n) h += afterHtml(D.after.abb, d);
    h += '<p class="meta">No one but the sender settled it: the answer is its own (the Field, reading 101). The red thread runs from the tag to the day named; past it, or where none was named, to the day the record stands at.</p>';
    h += '<p class="meta"><a href="' + esc(D.sources.results101.url) + '" rel="noopener">the Field’s results101.json</a> · <a href="' + esc(D.sources.present.url) + '" rel="noopener">the Atelier’s present.json</a> · the NRC’s reports for ' +
      d.pages.filter((x) => x <= d.end_posted.replace(/-/g, '') || lt).map((x) => '<a href="' + pg(x) + '" rel="noopener">' + fmt(x) + '</a>').join(', ') + '</p>';
    return h;
  }
  // after the close (state 5): ABB's doubt posted twice more, its place named, its words changed without a mark
  function afterHtml(ab, d) {
    const pg = (day) => 'https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/event-notification-reports/' + day.slice(0, 4) + '/' + day.replace(/-/g, '') + 'en';
    let h = '<h4>After the close, 2 December 2026</h4>';
    h += '<p>Closed with no result on ' + fmt(ab.final_update, true) + ' (posted ' + fmt(ab.closed_posted, true) + '), the doubt was posted twice more: on ' + fmt(ab.posted_after_close[0], true) +
      ', <q>' + esc(ab.q_end_users) + '</q> <q>' + esc(ab.q_amended) + '</q>; and on ' + fmt(ab.posted_after_close[1], true) + ', <q>' + esc(ab.q_serials) + '</q> <q>' + esc(ab.q_place) + '</q></p>';
    h += '<p>So the place the doubt sat in was named ' + nDays(ab.place_days_after_posted) + ' after it was posted and ' + nDays(ab.place_days_after_said) + ' after it was said, after the close, and the first posting’s words still stand above it: <q>' + esc(ab.q_unknown) + '</q>. No result was added. Of the log’s ' + D.after.field.open_n +
      ' doubts posted open, ' + D.after.field.open_named_first + ' named their plant when first posted and all ' + D.after.field.open_named_last + ' by their last posting; this one is the last (the Field, reading 102).</p>';
    h += '<h4>Changed where it stood, without a mark</h4>';
    for (const c of ab.changes) h += '<p>' + esc(c.what) + ': as posted on ' + c.old_on.map((x) => fmt(x)).join(', ') + ', <q>' + esc(c.old) + '</q>; as posted from ' + fmt(c.posted, true) + ', <q>' + esc(c.new) + '</q></p>';
    h += '<p>The log marks a new update with its own heading; neither of these changes has one. The public could see that the row was posted again, not what in it had changed. Only a copy kept by the day shows it, as the Atelier’s does: in the hall the tag says it from the day of each change.</p>';
    h += '<table class="when"><tr><td>closed, posted</td><td data-v="closed">' + fmt(ab.closed_posted, true) + '</td></tr>' +
      '<tr><td>posted again</td><td data-v="again">' + ab.posted_after_close.map((x) => fmt(x, true)).join(', ') + '</td></tr>' +
      '<tr><td>after the final report</td><td data-v="after_final">' + ab.days_after_final.join(' and ') + ' days</td></tr>' +
      '<tr><td>the place named</td><td data-v="place">' + fmt(ab.place_posted, true) + ', ' + nDays(ab.place_days_after_posted) + ' after posted</td></tr>' +
      '<tr><td>words changed, no mark</td><td data-v="changed">' + ab.changes.map((c) => fmt(c.posted)).join(', ') + '</td></tr></table>';
    h += '<p class="meta"><a href="' + esc(D.sources.after.url) + '" rel="noopener">the Atelier’s after.json</a> · <a href="' + esc(D.sources.results102.url) + '" rel="noopener">the Field’s results102.json</a> · the NRC’s reports of ' +
      Object.keys(ab.read).map((x) => '<a href="' + pg(x) + '" rel="noopener">' + fmt(x) + '</a>').join(', ') + ', read again here on ' + fmt(D.built, true) + '</p>';
    return h;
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
    coda: (u) => { coda = { start: last - (u || 0) * CODA_S }; playing = false; t = END; syncPlay(); }, inCoda: () => !!coda, stop: () => { coda = null; visit = null; },
    eye: () => view.eye.slice(), slowing: () => last < slowUntil, kind: (n) => { const it = items.find((i) => i.n === n); return it ? it.kind : null; },
    threads: (x) => THREADS.map((th) => { const s = threadAt(th, x === undefined ? t : x); return { n: th.d.n, x: th.x, appear: th.appear, endAt: th.endAt, zCard: th.zCard, s }; }),
    face: (n) => { const it = items.find((i) => i.n === n); return it ? { answered: !!it.faceRetracted, chg: it.faceChg || 0, z: it.z, x: it.x, appear: it.appear, answer: it.answer } : null; },
    after: (x) => { const s = afterAt(x === undefined ? t : x); return AFTER ? { x: AFTER.x, from: AFTER.from, zCard: AFTER.zCard, z0: AFTER.z0, s } : null; },
    lift: (n, x) => { const it = items.find((i) => i.n === n); return it ? liftAt(it, x === undefined ? t : x) : null; },
    updates: (n) => { const it = items.find((i) => i.n === n); return it && it.updates ? it.updates.slice() : null; },
  });
  syncPlay();
  requestAnimationFrame(frame);
})();
