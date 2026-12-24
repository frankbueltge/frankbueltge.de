// Project 30, session 2: the second tool. Written after count2.py had run, sharing no code with it.
// Reads the original XML that fetch.py kept and counts thirteen figures again. count2.py searches the text with regular expressions; this one breaks it into words and the gaps between them and looks for phrases, word by word.
// Usage: node check2.mjs <folder of *.jsonl.gz>
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import url from 'node:url';
const here = path.dirname(url.fileURLToPath(import.meta.url)), dir = process.argv[2], DAY = 86400, HORIZON = Date.UTC(2026, 11, 24) / 1000;

// --- the XML
const ent = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ent[e] ?? m).trim();
const all = (x, t) => [...x.matchAll(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${t}>`, 'g'))].map(m => m[1]);
const one = (x, t) => { const a = all(x, t); return a.length ? dec(a[0]) : ''; };

// --- words and gaps. A word is {w, a, b, gap}: the word, where it starts and ends, and what stands before it.
const split = t => { const o = []; let e = 0; for (const m of t.toLowerCase().matchAll(/[\p{L}\p{N}_]+/gu)) { o.push({ w: m[0], a: m.index, b: m.index + m[0].length, gap: t.slice(e, m.index) }); e = m.index + m[0].length; } return o; };
// A phrase is written "has|have now? ended|over": alternatives by |, an optional word by ?, a word that may go on by *, digits by #. Words of a phrase stand one blank apart; ~ in front of a word lets a hyphen or nothing but a blank stand there.
const phrase = s => s.split(' ').map(p => { const loose = p[0] === '~'; if (loose) p = p.slice(1); const opt = p.endsWith('?'); if (opt) p = p.slice(0, -1); return { loose, opt, alts: p.split('|') }; });
const fits = (w, a) => a === '#' ? /^\d+$/.test(w) : a.endsWith('*') ? w.startsWith(a.slice(0, -1)) : w === a;
const from = (T, i, P, k = 0) => { // the index after the phrase, or -1
  if (k === P.length) return i;
  const p = P[k];
  if (i < T.length && (k === 0 || T[i].gap === ' ' || (p.loose && T[i].gap === '-')) && p.alts.some(a => fits(T[i].w, a))) { const r = from(T, i + 1, P, k + 1); if (r >= 0) return r; }
  return p.opt ? from(T, i, P, k + 1) : -1;
};
const list = a => a.map(phrase);
const at = (T, i, L) => { let r = -1; for (const P of L) r = Math.max(r, from(T, i, P)); return r; };
const has = (T, L) => T.some((_, i) => at(T, i, L) >= 0);
const BREAK = /[.;!\n]/;

const NAMED = { // what an order asks for: the first that fits wins
  missing: list(['missing', 'silver alert*', 'endangered', 'last seen', 'desaparecid*', 'abduct*', 'kidnap*', 'ashanti', 'custody', '# yo|yoa', 'year|years old', 'attempt|attempting to locate']),
  water: list(['boil*', 'do not drink|use', 'drinking water', 'tap water', 'water advisory|system|supply|service|pressure|outage|main|use', 'hervir', 'conserve water']),
  leave: list(['evac*', 'leave now|immediately|area|your', 'leave the|this area', 'go now', 'get out', 'move to higher', 'higher ground', 'ready set*', 'level 1|2|3']),
  stay: list(['shelter*', 'stay in|inside|indoors|home', 'stay at home', 'remain in|inside|indoors', 'lock|locked your|all|the? door|doors', 'close your|all? windows|doors', 'lockdown', 'lock down', 'curfew', 'toque de queda', 'quedate*', 'quédese*']),
  quake: list(['earthquake*', 'shaking', 'terremoto*']),
  road: list(['road*', 'closed*', 'closure*', 'lane|lanes', 'crash*', 'accident*', 'collision*', 'traffic*', 'highway*', 'hwy', 'bridge', 'tunnel', 'detour*', '511', 'travel*']),
};
const joined = (T, f) => T.some((x, i) => f(x, T[i + 1], T[i - 1]));
const kindIn = (t, T) => {
  if (has(T, NAMED.missing) || joined(T, (x, n) => /^\d+(yo|yoa)$/.test(x.w) || (/^\d+$/.test(x.w) && n?.w === 'y' && (n.gap === '' || n.gap === ' ') && t.slice(n.b, n.b + 2).toLowerCase() === '/o') || (x.w === 'year' && n?.w === 'old' && n.gap === '-'))) return 'missing';
  if (has(T, NAMED.water)) return 'water';
  if (has(T, NAMED.leave) || joined(T, (x, n) => x.w === 'ready' && n?.w.startsWith('set') && n.gap === ', ')) return 'leave';
  if (has(T, NAMED.stay) || joined(T, (x, n, p) => x.w === 'at' && x.gap === '-' && p?.w === 'stay' && n?.w === 'home' && n.gap === '-')) return 'stay';
  if (has(T, NAMED.quake)) return 'quake';
  const after = /^(telephone|phone|service|outage|system|is|center|lines?|calls?)$/, num = T.map((x, i) => x.w === '911' ? i : x.w === '9' && T[i + 1]?.w === '1' && T[i + 1].gap === '-' && T[i + 2]?.w === '1' && T[i + 2].gap === '-' ? i + 2 : -1).filter(i => i >= 0);
  if (num.some(i => T[i + 1]?.gap === ' ' && after.test(T[i + 1].w)) || num.some(i => T[i].w === '911' && T.some((y, j) => j > i && !t.slice(T[i].b, y.a).includes('\n') && at(T, j, list(['outage', 'down', 'not working', 'out of service'])) >= 0))) return 'emergency number';
  if (has(T, NAMED.road) || joined(T, (x, n) => /^(i\d+|(ih|us|sh)\d+.*)$/.test(x.w) || (x.w === 'i' && n?.gap === '-' && /^\d+$/.test(n.w)) || (/^(ih|us|sh)$/.test(x.w) && (n?.gap === '-' || n?.gap === ' ') && /^\d/.test(n.w)))) return 'road';
  return null;
};

// --- the clause that only waits
const CUTREST = list(['until', 'till', 'unless', 'once', 'when', 'if', 'as soon as', 'before', 'hasta', 'cuando', 'wait|waiting', 'await|awaiting', 'listen', 'standby', 'stand by', 'stay tuned']);
const CUTONLY = list(['not yet|currently|now? be? safe to now? return', 'has|have|is|are not yet? been? over|lifted|ended|canceled|cancelled|resolved']);
const withoutWaiting = (t, T) => { // the words that stay, with a gap nothing can bridge where something was cut
  const o = []; let hole = false;
  for (let i = 0; i < T.length;) {
    let j = i;
    if (at(T, i, CUTREST) >= 0) { j = i + 1; while (j < T.length && !BREAK.test(T[j].gap)) j++; }
    else if ((j = at(T, i, CUTONLY)) < 0) j = i;
    if (j > i) { i = j; hole = true; continue; }
    o.push(hole ? { ...T[i], gap: '\u0000' } : T[i]); hole = false; i++;
  }
  return o;
};
const OVER = list(['all ~clear', 'lifted', 'no longer', 'cancel|cancels|canceled|cancelled|canceling|cancelling|cancelation|cancellation', 'rescind|rescinded|rescinding', 'has|have|is|are now? ended|over|resolved', 'resolved', 'may|can now? return', 'safe to now? return',
  'reopen|reopened', 'no current|immediate|further? threat|danger|emergency', 'downgraded', 'expired', 'in custody', 'apprehended', 'levantado|levantada', 'cancelado|cancelada', 'ya no']);
const ERR = list(['disregard', 'in error', 'false alarm', 'by mistake', 'mistaken|mistakenly', 'erroneous|erroneously', 'accidentally', 'inadvertent|inadvertently', 'please ignore', 'ignore the|this|that|previous|prior|last|earlier|all|el|la|este|esta', 'caso omiso', 'por error']);

// --- what an order says about its end
const SOMEONE = list(['told|notified|advised|instructed|informed|directed|contacted|say|says|said|give|gives|given|issue|issues|issued|announce|announces|announced|declare|declares|declared|lifted|notify|clears|cleared|deem|deems|deemed|determine|determines|determined',
  'all ~clear', 'further instruction|instructions|direction|directions|guidance|information|info|word|update|updates|order|orders|advised|instructed|notified|communication']);
const NEWS = list(['all ~clear', 'further', 'update|updates', 'instruction|instructions', 'official|officials', 'word', 'notice', 'notification']);
const AUTH = list(['autoridad*', 'avis*', 'indiqu*', 'dig*', 'inform*', 'notifi*']);
const reach = (t, T, heads, goals, far) => T.some((_, i) => heads.some(H => { // a goal in the same clause, no more than so many characters after the head
  const e = from(T, i, H); if (e < 0) return false;
  for (let j = e; j < T.length; j++) { const between = t.slice(T[e - 1].b, T[j].a); if (between.length > far || BREAK.test(between)) return false; if (at(T, j, goals) >= 0) return true; }
  return false;
}));
const PROMISE = list(['to follow', 'will follow|come', 'will be sent|issued|provided|given|posted|announced|shared|released|made|forthcoming']);
const DOES = list(['notif*', 'updat*', 'advis*', 'inform*', 'told', 'let you know', 'send a|an|another|out', 'issue a|an|another']);
const WHO = list(['we', 'you', 'authorities', 'officials', 'police', 'deputies', 'residents', 'the city|county|sheriff*']);
const days = ['mon', 'tues', 'wednes', 'thurs', 'fri', 'satur', 'sun'].map(d => d + 'day*'), months = ['jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].map(m => m + '*');
const says = (t, T) => {
  if (reach(t, T, list(['until', 'till', 'unless']), SOMEONE, 90) || reach(t, T, list(['wait|waiting', 'await|awaiting', 'listen', 'standby', 'stand by', 'stay tuned']), NEWS, 60) || reach(t, T, list(['hasta que']), AUTH, 90)) return 'told';
  if (has(T, list(['until|till further|additional|more notice', 'hasta nuevo aviso']))) return 'notice';
  if (reach(t, T, list(['update|updates', 'another message|alert', 'followup message|messages|alert|alerts', 'follow ~up message|alert', 'all ~clear', 'notification|notifications', 'more|further|additional information|info|details|instructions|message|messages|alert|alerts']), PROMISE, 40)) return 'comes';
  if (T.some((_, i) => WHO.some(H => { let e = from(T, i, H); if (e < 0) return false; // "the sheriff's office" does not count, "the sheriff's will" would
    if (T[e - 1].w.startsWith('sheriff')) while (T[e] && !/\s/.test(T[e].gap)) e++;
    const x = T[e]; if (!x || !(x.gap === ' ' && x.w === 'will' || /^['’]$/.test(x.gap) && x.w === 'll')) return false;
    let d = e + 1; if (T[d]?.w === 'be' && T[d].gap === ' ') { if (T[d + 1]?.gap === ' ' && at(T, d + 1, DOES) >= 0) return true; }
    return T[d]?.gap === ' ' && at(T, d, DOES) >= 0; }))) return 'comes';
  const clock = ['noon*', 'midnight*', 'tonight*', 'tomorrow*', 'sunrise*', 'sunset*', 'dawn*', 'daylight*', ...days, ...months, '0*', '1*', '2*', '3*', '4*', '5*', '6*', '7*', '8*', '9*'].join('|');
  if (has(T, list([`until|till|through|thru|end|ends|expire|expires|ending about|approximately|around|at? ${clock}`, `end|ends|expire|expires|ending at about|approximately|around|at ${clock}`, 'until|till|through|thru|end|ends|expire|expires|ending about|approximately|around|at? this morning*|afternoon*|evening*', 'for the next *'])) || has(T, list(['hasta las 0*|1*|2*|3*|4*|5*|6*|7*|8*|9*']))) return 'time';
  for (const m of t.toLowerCase().matchAll(/([ap])\.?m(?![\p{L}\p{N}_])/gu)) { // from 6 to 9 p.m.: read backwards from the "p.m."
    const back = t.toLowerCase().slice(Math.max(0, m.index - 26), m.index); const r = back.match(/(?:^|[^\p{L}\p{N}_])\d{1,2}(?::\d\d)? ?(?:[ap]\.?m\.?)? ?(?:-|–|to) ?\d{1,2}(?::\d\d)? ?$/u); if (r) return 'time';
  }
  return 'silent';
};

const isTest = t => {
  const s = ' ' + t.toLowerCase().replace(/[^a-z0-9áéíóúñ-]+/g, ' ').trim().replace(/\b(not|no) (an? )?(test|drill|exercise)\b/g, ' ').replace(/ +/g, ' ').trim() + ' ';
  return /^ -*test /.test(s) || / this is (only |just )?an? ([\w-]+ ){0,4}(test|drill|exercise) /.test(s) || / test (message|alert|of the|only) /.test(s) || / only a test /.test(s) || / test test /.test(s) || / esto es (solo |sólo )?una prueba /.test(s);
};

// --- the messages
const offices = new Map(), cancels = new Map();
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.jsonl.gz')).sort())
  for (const line of zlib.gunzipSync(fs.readFileSync(path.join(dir, f))).toString('utf8').split('\n')) {
    if (!line) continue;
    const r = JSON.parse(line), sent = Date.parse(r.sent) / 1000;
    if (r.sender.toLowerCase().includes('noaa.gov') || r.status !== 'Actual' || !(sent < HORIZON)) continue;
    const head = r.xml.split(/<(?:\w+:)?info[\s>]/)[0], id = one(head, 'identifier');
    if (r.msgType === 'Cancel') { for (const n of new Set(one(head, 'references').split(/\s+/).filter(Boolean).map(t => { const p = t.split(','); return p.length >= 3 ? p[1] : t; }))) (cancels.get(n) ?? cancels.set(n, []).get(n)).push(sent); continue; }
    if (r.msgType !== 'Alert' && r.msgType !== 'Update') continue;
    let until = 0, blocked = false; const codes = [], handling = [], phone = [], own = [one(head, 'note')];
    for (const i of all(r.xml, 'info')) {
      for (const e of all(i, 'eventCode')) codes.push(one(e, 'value').toUpperCase());
      for (const p of all(i, 'parameter')) {
        const n = one(p, 'valueName').toUpperCase(), v = one(p, 'value');
        if ((n === 'CMAMTEXT' || n === 'CMAMLONGTEXT') && v) phone.push(v);
        if (n === 'BLOCKCHANNEL' && v.toUpperCase() === 'CMAS') blocked = true;
        if (n === 'WEAHANDLING') handling.push(v.toUpperCase());
      }
      const e = Date.parse(one(i, 'expires')) / 1000; if (e > until) until = e;
      own.push(one(i, 'headline'), one(i, 'description'), one(i, 'instruction'));
    }
    const text = phone.join(' \n '), long = own.join(' \n ');
    if (!text || blocked || codes.some(c => ['RWT', 'RMT', 'NPT', 'NAT', 'NST', 'DMO', 'CAE', 'BLU', 'MEP'].includes(c)) || handling.some(h => h.includes('TEST') || h.includes('AMBER')) || isTest(text) || isTest(long)) continue;
    const T = split(text), m = { id, sent, until, error: has(T, ERR) };
    m.over = !m.error && has(withoutWaiting(text, T), OVER);
    if (!m.error && !m.over) { const both = text + ' ' + long, k = kindIn(text, T) ?? kindIn(both, split(both)); if (k === 'leave' || k === 'stay') m.says = says(text, T); }
    (offices.get(r.cogId) ?? offices.set(r.cogId, []).get(r.cogId)).push(m);
  }

// --- the alarms
const c = { orders: 0, told_by_someone: 0, further_notice: 0, will_come: 0, a_time: 0, silent: 0, alarms: 0, word_came: 0, another_message: 0, nothing: 0, waiting_word_came: 0, waiting_another: 0, waiting_nothing: 0 };
const name = { told: 'told_by_someone', notice: 'further_notice', comes: 'will_come', time: 'a_time', silent: 'silent' };
for (const L of offices.values()) {
  L.sort((x, y) => x.sent - y.sent || (x.id < y.id ? -1 : 1));
  let a = null; const A = [];
  for (const w of L) {
    if (!w.says) continue;
    c.orders++; c[name[w.says]]++;
    let end = Math.max(w.until || w.sent + DAY, w.sent), first = Infinity;
    for (const x of cancels.get(w.id) ?? []) if (x >= w.sent && (!w.until || x < w.until)) first = Math.min(first, x);
    if (first < Infinity) end = first;
    if (!a || w.sent - a.end > DAY) A.push(a = { start: w.sent, end: 0, waits: false });
    a.end = Math.max(a.end, end); a.last = w.sent; a.waits ||= !['time', 'silent'].includes(w.says);
  }
  for (const { start, last, end, waits } of A) {
    if (end + 7 * DAY > HORIZON) continue;
    const seg = L.filter(m => m.sent > start && m.sent <= end + 7 * DAY), k = seg.some(m => m.over) ? 'word_came' : seg.some(m => m.sent > last) ? 'another_message' : 'nothing';
    c.alarms++; c[k]++; if (waits) c['waiting_' + (k === 'another_message' ? 'another' : k)]++;
  }
}
const S = JSON.parse(fs.readFileSync(path.join(here, 'session2.json'))), k = S.orders_by_class;
const want = { orders: S.orders, told_by_someone: k.told, further_notice: k.notice, will_come: k.comes, a_time: k.time, silent: k.silent, alarms: S.alarms, word_came: S.ends.told, another_message: S.ends.another, nothing: S.ends.nothing,
  waiting_word_came: S.waiting.told, waiting_another: S.waiting.another, waiting_nothing: S.waiting.nothing };
const out = { tool: 'check2.mjs', figures: Object.fromEntries(Object.keys(c).map(k => [k, { count2: want[k], check2: c[k], equal: want[k] === c[k] }])) };
out.equal = Object.values(out.figures).filter(f => f.equal).length + ' of 13';
fs.writeFileSync(path.join(here, 'check2.json'), JSON.stringify(out, null, 1) + '\n');
console.log(out.equal); for (const [k, f] of Object.entries(out.figures)) console.log(k, f.count2, f.check2, f.equal ? '' : '<<<');
