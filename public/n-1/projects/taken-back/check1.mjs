// Project 30, session 1: the second tool. Written after count1.py was run on made-up data, sharing no code with it.
// Reads the original XML that fetch.py kept (not the fields fetch.py read out of it) and counts eight figures again.
// Usage: node check1.mjs <folder of *.jsonl.gz>
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import url from 'node:url';
const here = path.dirname(url.fileURLToPath(import.meta.url)), dir = process.argv[2];
const ent = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ent[e] ?? m).trim();
const all = (x, t) => [...x.matchAll(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${t}>`, 'g'))].map(m => m[1]);
const one = (x, t) => { const a = all(x, t); return a.length ? dec(a[0]) : ''; };
const has = (t, list) => { const s = ' ' + t.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, ' ') + ' '; return list.some(w => s.includes(' ' + w + ' ')); };

const ERR = ['disregard', 'in error', 'false alarm', 'by mistake', 'mistaken', 'mistakenly', 'erroneous', 'erroneously', 'accidentally', 'inadvertent', 'inadvertently', 'please ignore',
  ...['the', 'this', 'that', 'previous', 'prior', 'last', 'earlier', 'all', 'el', 'la', 'este', 'esta'].map(w => 'ignore ' + w), 'caso omiso', 'por error'];
const OVR = ['all clear', 'lifted', 'no longer', 'cancel', 'cancels', 'cancelled', 'canceled', 'cancelling', 'canceling', 'cancellation', 'cancelation', 'rescind', 'rescinded', 'rescinding', 'resolved', 'reopen', 'reopened',
  ...['has', 'have', 'is', 'are'].flatMap(a => ['', 'now '].flatMap(b => ['ended', 'over', 'resolved'].map(c => `${a} ${b}${c}`))),
  ...['safe to', 'may', 'can'].flatMap(a => [`${a} return`, `${a} now return`]),
  ...['', 'current ', 'immediate ', 'further '].flatMap(a => ['threat', 'danger', 'emergency'].map(b => `no ${a}${b}`)),
  'downgraded', 'expired', 'in custody', 'apprehended', 'levantado', 'levantada', 'cancelado', 'cancelada', 'ya no'];
const isTest = t => {
  const s = ' ' + t.toLowerCase().replace(/[^a-z0-9áéíóúñ-]+/g, ' ').trim().replace(/\b(not|no) (an? )?(test|drill|exercise)\b/g, ' ').replace(/ +/g, ' ').trim() + ' ';
  return /^ -*test /.test(s) || / this is (only |just )?an? ([\w-]+ ){0,4}(test|drill|exercise) /.test(s) || / test (message|alert|of the|only) /.test(s) || / only a test /.test(s) || / test test /.test(s) || / esto es (solo |sólo )?una prueba /.test(s);
};

const M = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.jsonl.gz')).sort())
  for (const line of zlib.gunzipSync(fs.readFileSync(path.join(dir, f))).toString('utf8').split('\n')) {
    if (!line) continue;
    const r = JSON.parse(line);
    if (r.sender.toLowerCase().includes('noaa.gov') || r.status !== 'Actual') continue;
    const infos = all(r.xml, 'info'), head = r.xml.split(/<(?:\w+:)?info[\s>]/)[0];
    const m = { id: one(head, 'identifier'), office: r.cogId, at: Date.parse(r.sent) / 1000, kind: r.msgType, year: +r.sent.slice(0, 4), until: 0, blocked: false };
    m.names = one(head, 'references').split(/\s+/).filter(Boolean).map(t => { const p = t.split(','); return p.length >= 3 ? p[1] : t; });
    const codes = [], handling = [], phone = [], own = [one(head, 'note')];
    for (const i of infos) {
      for (const e of all(i, 'eventCode')) codes.push(one(e, 'value').toUpperCase());
      for (const p of all(i, 'parameter')) {
        const n = one(p, 'valueName').toUpperCase(), v = one(p, 'value');
        if ((n === 'CMAMTEXT' || n === 'CMAMLONGTEXT') && v) phone.push(v);
        if (n === 'BLOCKCHANNEL' && v.toUpperCase() === 'CMAS') m.blocked = true;
        if (n === 'WEAHANDLING') handling.push(v.toUpperCase());
      }
      const e = Date.parse(one(i, 'expires')) / 1000; if (e > m.until) m.until = e;
      own.push(one(i, 'headline'), one(i, 'description'), one(i, 'instruction'));
    }
    m.phone = phone.join('\n'); m.own = own.join('\n') + '\n' + m.phone;
    m.test = codes.some(c => ['RWT', 'RMT', 'NPT', 'NAT', 'NST', 'DMO'].includes(c)) || handling.some(h => h.includes('TEST')) || isTest(m.phone) || isTest(own.join(' \n '));
    m.persons = codes.some(c => ['CAE', 'BLU', 'MEP'].includes(c)) || handling.some(h => h.includes('AMBER'));
    m.toPhones = m.kind !== 'Cancel' && (m.kind === 'Alert' || m.kind === 'Update') && m.phone !== '' && !m.blocked;
    m.err = has(m.phone, ERR); m.ovr = !m.err && has(m.phone, OVR);
    M.push(m);
  }
const cancelsOf = new Map(), byId = new Map(), office = new Map();
for (const m of M) if (m.kind === 'Cancel') for (const n of new Set(m.names)) (cancelsOf.get(n) ?? cancelsOf.set(n, []).get(n)).push(m); else byId.set(m.id, m);
for (const m of M) if (m.toPhones && !m.test && !m.persons) (office.get(m.office) ?? office.set(m.office, []).get(m.office)).push(m);
const c = { warnings: 0, cancelled_before_running_out: 0, cancelled_within_ten_minutes: 0, taken_back: 0, another_message: 0, nothing: 0, say_error: 0, cancels_admitting_error: 0 };
for (const w of M) {
  if (w.toPhones && w.err && !w.persons) c.say_error++;
  if (!w.toPhones || w.test || w.persons || w.err || w.ovr) continue;
  c.warnings++;
  let first = Infinity;
  for (const x of cancelsOf.get(w.id) ?? []) if (x.at >= w.at && (!w.until || x.at < w.until) && x.at < first) first = x.at;
  if (first === Infinity) continue;
  c.cancelled_before_running_out++;
  if (first - w.at <= 600) c.cancelled_within_ten_minutes++;
  const later = office.get(w.office).filter(m => m.at > w.at && m.at <= first + 86400);
  c[later.some(m => m.err || m.ovr) ? 'taken_back' : later.length ? 'another_message' : 'nothing']++;
}
for (const x of M) if (x.kind === 'Cancel' && !x.test && !x.persons && has(x.own, ERR)) {
  const ws = x.names.map(n => byId.get(n)).filter(Boolean);
  if (ws.length && !ws.some(w => has(w.own, ERR))) c.cancels_admitting_error++;
}
const S = JSON.parse(fs.readFileSync(path.join(here, 'session1.json')));
const want = { warnings: S.warnings, cancelled_before_running_out: S.cancelled, cancelled_within_ten_minutes: S.cancel_delay.within_min['10'], taken_back: S.after_cancel.taken_back, another_message: S.after_cancel.another,
  nothing: S.after_cancel.nothing, say_error: S.say_error.n, cancels_admitting_error: S.cancels.admit_error };
const out = { tool: 'check1.mjs', figures: Object.fromEntries(Object.keys(c).map(k => [k, { count1: want[k], check1: c[k], equal: want[k] === c[k] }])) };
out.equal = Object.values(out.figures).filter(f => f.equal).length + ' of 8';
fs.writeFileSync(path.join(here, 'check1.json'), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out, null, 1));
