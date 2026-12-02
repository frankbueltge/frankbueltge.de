// NOT REQUIRED: hold data.js against the record the build wrote from the NRC's pages and against the siblings' files at
// their commits, recount every figure the page prints, then run the page at 1100 and 390 px: read that the hall draws on
// WebGL2, move the record's year and read which tags hang, lie and are laid on given days, open a panel, and shoot it.
// State 1 (session 268): the build. State 2 (session 269): the rule's light, the notifications that arrive already taken
// back, the record corrected (21 retractions: EN 58148's partial retraction, EN 58211's dated by the update that carries it),
// and where the maker's words were kept (the Atelier's sealed.json). State 3 (session 270, the check): the same reports read
// again event by event; the light of state 2 withdrawn and kept dark; the light run again under the construction-stage
// rule (the Field's check 100); the files behind the rails (codes100.json); the fourth word, alleged (the Atelier's
// check.json and the complaint itself); the harm's day, the let-down slowed, and the year's end. State 4 (session 271, the
// presentation): the four open evaluations held against the Field's reading 101, the Atelier's present.json and this work's
// own record; their figures read from the page; where each red thread runs on given days, which cards are blank and which
// written, the turn to an answer, and the correction of this work's count (four open evaluations, not three). State 5
// (session 272, 2 December, after the presentation): every day the log carried the four doubts held against the Atelier's
// after.json, the Field's reading 102 and this work's own record; ABB's two postings after its close, its place and the
// words the log changed without a mark, read again in the NRC's own reports; the new figures read from the page; the
// tags taken up when their senders write, the pale thread drawn on from the close, the card laid and the tag marked.
// Run with a static server on this folder:  python3 -m http.server 8790 --bind 127.0.0.1   then   node check.mjs [url] [shot.png]
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8790/';
const shot = process.argv[3] || null;
const window = {};
new Function('window', readFileSync(new URL('./data.js', import.meta.url), 'utf8'))(window);
const D = window.NOT_REQUIRED, C = D.counts;
const REC = JSON.parse(readFileSync(new URL('./record.json', import.meta.url), 'utf8')).events;
const PAGES = JSON.parse(readFileSync(new URL('./pages.json', import.meta.url), 'utf8'));
let pass = 0; const fails = [];
const ok = (c, what) => { if (c) pass++; else fails.push(what); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const dayOf = (s) => days('2026-01-01', s);
const fmtS = (s) => { const d = new Date(s + 'T00:00:00Z'); return d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };   // as the panels print a day
const fmtL = (s) => { const d = new Date(s + 'T00:00:00Z'); return d.getUTCDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };

// ---------------------------------------------------------------- the NRC's record, as the build wrote it
ok(same(D.nrc, REC), 'data.js carries record.json event for event');
const P = PAGES.pages || PAGES;
ok(P.length === C.pages && C.pages === 228, '228 daily reports');
// the check of 1 December: the same reports, read again, say the same of every notification
const RC = D.recheck;
ok(!!RC && RC.read_on === '2026-12-01' && RC.pages === 228 && RC.events_before === 440 && RC.events_same === 440 && RC.events_changed.length === 0, 'read again on 1 December: 440 of 440 notifications the same');
ok(D.record_to === '20261125' && P[P.length - 1].day === '20261125', 'the record still ends on 25 November: a check does not grow it');
ok(P.every((p, i) => i === 0 || p.day > P[i - 1].day), 'daily reports in order, none twice');
ok(P.every((p) => /^https:\/\/www\.nrc\.gov\/.+\/2026\/\d{8}en(\.html)?$/.test(p.url) && /^[0-9a-f]{64}$/.test(p.sha256)), 'every report has its NRC address and a sha256');
ok(P[0].day === C.first_page && P[P.length - 1].day === C.last_page, 'first and last report as counted');
const pageDays = new Set(P.map((p) => p.day));
ok(REC.every((r) => r.pages.length && r.pages.every((d) => pageDays.has(d))), 'every notification is on a report the build read');
ok(new Set(REC.map((r) => r.n)).size === REC.length, 'no notification twice');
for (const r of REC) {
  if (r.nd >= '2026-01-01') ok(r.pub && r.pub >= r.nd && r.pub === r.pages[0].slice(0, 4) + '-' + r.pages[0].slice(4, 6) + '-' + r.pages[0].slice(6), r.n + ' posted on the first report that carries it, not before it was said');
  else ok(r.pub === null && !!r.seen_2026, r.n + ' said before 2026: no posting day of its own this year');
  if (r.ret) ok(r.ret.pub >= r.ret.on && r.ret.on >= r.nd && /^[a-z]/.test(r.ret.by), r.n + ' retraction after the call, posted after it was made, by a role');
  if (r.h !== null) ok(r.h >= 0 && r.h < 24 * 400, r.n + ' hours from event to call in range');
}

// ---------------------------------------------------------------- every figure, recounted
const y26 = REC.filter((r) => r.nd >= '2026-01-01'), full = REC.filter((r) => r.ret && !r.ret.partial), part = REC.filter((r) => r.ret && r.ret.partial);
ok(C.events === REC.length && C.events === 440, 'events');
ok(C.events_2026 === y26.length && C.events_before_2026 === REC.length - y26.length, 'said in 2026 and before');
ok(C.retracted === full.length && C.retracted_partly === part.length, 'retracted, in full and in part');
// the correction of 30 November: 21 taken back, two of them in part, each dated by the passage that carries it
ok(C.retractions === 21 && full.length === 19 && part.length === 2, '21 retractions: 19 in full, 2 in part');
const en = (n) => REC.find((r) => r.n === n);
ok(en(58148).ret && en(58148).ret.partial && en(58148).ret.on === '2026-02-12' && en(58148).ret.pub === '2026-02-13', 'EN 58148: taken back in part on 12 February, posted 13 February (the Field\'s correction)');
ok(en(58211).ret && en(58211).ret.partial && en(58211).ret.on === '2026-03-31' && en(58211).ret.pub === '2026-04-02' && /not to meet the criteria/.test(en(58211).ret.why), 'EN 58211: taken back in part on 31 March, not 19 March, and why');
const arrived = full.filter((r) => r.pub && r.ret.pub <= r.pub);
ok(C.arrived_retracted === arrived.length && C.retracted_2026 === 15 && arrived.length === 7, 'of 15 said this year and taken back, 7 reached the public already taken back');
ok(C.retracted_2026 === full.filter((r) => r.nd >= '2026-01-01').length, 'retracted, said this year');
const lag = y26.map((r) => days(r.nd, r.pub)).sort((a, b) => a - b);
ok(C.pub_lag_within_7 === lag.filter((x) => x <= 7).length, 'posted within a week');
ok(C.pub_lag_median_days === lag[lag.length >> 1], 'median days to posting');
const st = y26.filter((r) => r.kind === 'Agreement State'), pl = y26.filter((r) => r.kind === 'Power Reactor');
ok(st.filter((r) => days(r.nd, r.pub) === 7).length * 2 > st.length, 'most reports from the states posted a week to the day');
ok(pl.filter((r) => days(r.nd, r.pub) === 1).length * 2 > pl.length, 'most reports from the plants posted the next day');
const pr = pl.filter((r) => r.h !== null).map((r) => r.h).sort((a, b) => a - b);
ok(C.power_reactor_with_times === pr.length && C.power_reactor_median_hours === pr[pr.length >> 1], 'reactor notifications with both times, and their median');
ok(C.power_reactor_within_8h === pr.filter((x) => x <= 8).length, 'reactor notifications within 8 hours');
const win = y26.filter((r) => r.nd >= C.window_from && r.nd <= D.right.harm);
ok(C.window_to === D.right.harm && C.window_events === win.length, 'notifications said from the first word to the harm');
ok(C.window_public_before_harm === win.filter((r) => r.pub <= D.right.harm).length, '... and public before the harm');
ok(C.window_retracted === win.filter((r) => r.ret && !r.ret.partial).length, '... and retracted');
const stood = full.filter((r) => r.pub).map((r) => [days(r.pub, r.ret.pub), r.n]).sort((a, b) => b[0] - a[0]);
ok(C.longest_standing_days === stood[0][0] && C.longest_standing_n === stood[0][1], 'longest a tag hung before it was let down');
const oldest = [...full].sort((a, b) => (a.nd < b.nd ? -1 : 1))[0];
ok(C.oldest_retracted_n === oldest.n && C.oldest_retracted_nd === oldest.nd && C.oldest_retracted_on === oldest.ret.on, 'oldest notification taken back');
for (const k of Object.keys(C.kinds)) ok(C.kinds[k] === y26.filter((r) => r.kind === k).length, 'kind ' + k);

// ---------------------------------------------------------------- the siblings' files, byte for byte at their commits
async function pinned(key) {
  const s = D.sources[key];
  const b = Buffer.from(await (await fetch(s.url)).arrayBuffer());
  ok(createHash('sha256').update(b).digest('hex') === s.sha256, key + ' sha256 at its commit');
  return JSON.parse(b.toString('utf8'));
}
const codes = await pinned('codes98'), doubt = await pinned('doubt'), cases = await pinned('cases96');
const res = await pinned('results99'), sealed = await pinned('sealed');
const res100 = await pinned('results100'), codes100 = await pinned('codes100'), chk = await pinned('check');
const res101 = await pinned('results101'), pres = await pinned('present');
const aft = await pinned('after'), res102 = await pinned('results102');
const rows = codes.rows.filter((r) => r.kind === 'domain'), ai = codes.rows.filter((r) => r.kind !== 'domain');
const cnt = (rs, k, v) => rs.filter((r) => r.codes[k].v === v).length;
const F = C.field;
ok(F.domains === rows.length && F.domains === 8 && F.ai === ai.length && F.ai === 4, 'eight domain duties and four AI duties');
for (const [k, key, rs] of [['say_before_yes', 'say_before', rows], ['doubt_rule_yes', 'doubt_rule', rows], ['asked_visible_yes', 'asked_visible', rows],
  ['ai_say_before_yes', 'say_before', ai], ['ai_asked_visible_yes', 'asked_visible', ai]]) ok(F[k] === cnt(rs, key, 'yes'), 'the Field\'s ' + k);
ok(F.public_single === cnt(rows, 'public', 'single') && F.ai_public_single === cnt(ai, 'public', 'single'), 'the Field\'s single report made public');
ok(same(F.asked_visible_ids, rows.filter((r) => r.codes.asked_visible.v === 'yes').map((r) => r.id)) && same(F.asked_visible_ids, ['NUC-US']), 'the one duty that keeps the asking in public is the nuclear one');
const nuc = rows.find((r) => r.id === 'NUC-US');
ok(same(F.nuc_us_asked_visible, nuc.codes.asked_visible.quotes.map((q) => q.text)) && same(F.nuc_us_doubt_rule, nuc.codes.doubt_rule.quotes.map((q) => q.text)), 'NUREG-1022 passages as the Field quotes them');
ok(F.ai_public_single === 0, 'no AI duty makes a single report public');
ok(D.right.harm === doubt.harm, 'the harm\'s day as the Atelier has it');
for (const w of D.right.words) {
  const a = doubt.words[w.id];
  ok(!!a && a.date === w.ev && a.quote === w.quote && a.bound === w.bound, w.id + ' as the Atelier quotes the maker');
  ok(w.pub === '2026-08-26', w.id + ' made public on 26 August');
  ok(w.ev < D.right.harm && w.pub > D.right.harm, w.id + ' known before the harm, public after it');
}
const settled = D.right.words.filter((w) => w.settled);
ok(settled.length === 1 && settled[0].settled.on === '2026-06-27' && /not required/.test(settled[0].settled.quote), 'one word settled inside on the day, "not required"');
ok(Object.values(doubt.passages).some((p) => p.text === settled[0].settled.quote), 'the settling quoted as the Atelier has it');
ok(C.right_words === 3 && C.right_words_public_before_harm === 0 && C.right_settled_before_harm === 1, 'three words, none public before the harm, one settled before it');
ok(C.right_first_word_days_to_public === days(D.right.words[0].ev, D.right.words[0].pub) && C.right_first_word_days_to_public === 92, 'first word to public, 92 days');
ok(C.right_settled_days_to_public === days(settled[0].settled.on, settled[0].pub) && C.right_settled_days_to_public === 60, 'answer to public, 60 days');
for (const t of D.right.told) {
  const c = cases.cases.find((x) => x.id === t.case);
  ok(!!c && c.first_public === t.pub && c.first_public_who === t.who, t.case + ': who first told the public, and when, as the Field has it');
  ok(cases.doors.some((d) => (d.acts || []).some((a) => a.quote === t.quote && a.date === t.pub)), t.case + ': the telling quoted as the Field has it');
}

// ---------------------------------------------------------------- the rule's light, against the Field's model
const R = D.right.rule, nucT = res.transfer['NUC-US'];
const prl = y26.filter((r) => r.kind === 'Power Reactor').map((r) => days(r.nd, r.pub)).sort((a, b) => a - b);
ok(R.post_lag_days === prl[prl.length >> 1] && R.post_lag_days === 1, 'a reactor\'s call is posted a median of one day after it');
ok(R.lights.length === 3 && same(R.lights.map((g) => g.id), D.right.words.map((w) => w.id)), 'one light for each of the maker\'s three words');
const nprl = y26.filter((r) => r.kind === 'Non-Power Reactor').map((r) => days(r.nd, r.pub)).sort((a, b) => a - b);
ok(R.post_lag_research_days === nprl[nprl.length >> 1] && R.research_reactor_n === nprl.length, 'a research reactor\'s call is posted a median of ' + R.post_lag_research_days + ' days after it, of ' + nprl.length);
const addD = (s0, n) => new Date(Date.parse(s0 + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
ok(R.lights.every((g) => g.pub_research === addD(g.due, R.post_lag_research_days)), 'each light\'s posting span ends at the research reactors\' pace');
ok(same(R.lights.map((g) => g.pub_research < D.right.harm), [true, true, false]), 'at the research reactors\' pace the third light would come after the harm, as the page says');
for (const g of R.lights) {
  const cells = nucT.domain.cells.filter((c) => c.word === g.id && c.owed);
  ok(cells.length > 0 && g.due === cells.map((c) => c.due).sort()[0], g.id + ': owed by ' + g.due + ' under the nuclear rule, as the Field\'s model has it');
  ok(g.pub === new Date(Date.parse(g.due + 'T00:00:00Z') + R.post_lag_days * 864e5).toISOString().slice(0, 10) && g.pub < D.right.harm, g.id + ': posted ' + g.pub + ', before the harm');
  ok(g.ev === D.right.words.find((w) => w.id === g.id).ev, g.id + ': hangs over the day the word was said');
}
ok(R.first_due === nucT.domain.first_due && R.lights[0].due === R.first_due && R.lights[0].pub === nucT.domain.public_first.power_reactor, 'the first light: owed and posted as the Field has it');
ok(R.hours === nucT.hours && R.hours === 8, 'the nuclear rule\'s clock, eight hours');
ok(same(R.domains_public_before_harm, res.transfer_summary.public_before_harm) && same(R.domains_public_before_harm, ['NUC-US']), 'only the nuclear rule would have shown it before the harm');
ok(same(R.domains_owed_before_harm, res.transfer_summary.domain_before_harm), 'the domains that would have made it owed before the harm');
ok(R.aviation_first_due === res.transfer['AV-EU'].domain.first_due && R.aviation_public === 'aggregate', 'the EU aviation rule: owed, and only counts published');
ok(R.texts_owed === res.transfer_summary.texts_owed_any && R.texts_owed === 0, 'under the AI texts as written, no word owed');
ok(R.scope_domain_public_act === res.scope_counts.domain['public act'] && R.scope_ai_self === res.scope_counts.ai['self-assessed'], 'who is inside: by public act in the domains, by its own count in the AI duties');
ok(C.rule_first_days_before_harm === days(R.lights[0].pub, D.right.harm) && C.rule_first_days_before_laid === days(R.lights[0].pub, D.right.words[0].pub), 'the first light: days before the harm and before the paper');
// where the maker's words were kept, as the Atelier has the files
for (const w of D.right.words) {
  const k = D.right.kept.words[w.id], f = sealed.files.find((x) => x.id === k.file);
  ok(!!f && f.holder === k.holder && f.seal === k.seal && same(f.openings.map((o) => o.date), k.openings.map((o) => o.date)), w.id + ': kept in ' + k.file + ', as the Atelier has it');
  ok(f.openings.some((o) => o.date === w.pub && o.passages.includes('word:' + w.id)), w.id + ': its file first opened on the day the maker made it public');
}
ok(D.right.kept.openings_before_harm === sealed.counts.openings_before_harm && sealed.counts.openings_before_harm === 0, 'no file opened before the harm');

// ---------------------------------------------------------------- the check: the light withdrawn, the light run again
const RR = D.right.rerun, nuc100 = res100.transfer['NUC-US'];
ok(nuc100.domain.owed === 0 && RR.domain_owed === 0 && res100.new_cells.research_no.includes('NUC-US'), 'the operating-reactor rule owes nothing: it does not reach the research stage (check 100)');
ok(same(res100.transfer_summary.public_before_harm, []) && same(RR.public_before_harm, []), 'under none of the eight duties would the public have read a word before the harm');
// state 3 took the span from the three reports filed as interim; the presentation from the four open evaluations the
// Field's reading 101 found (the correction of 1 December). The fourth was posted three days after it was made: the span holds
const labelled = y26.filter((r) => /Interim/.test(r.cfr || '')).map((r) => days(r.nd, r.pub)).sort((a, b) => a - b);
const interim = res101.interim.map((f) => days(en(f.n).nd, en(f.n).pub)).sort((a, b) => a - b);
ok(labelled.length === 3 && RR.interim_labelled_n === 3 && same(labelled, [1, 3, 3]), 'three reports filed as interim, posted ' + labelled.join(', ') + ' days after');
ok(RR.interim_n === interim.length && interim.length === 4 && same(RR.interim_lags, interim) && RR.interim_lag_min === interim[0] && RR.interim_lag_max === interim[interim.length - 1] && interim[0] === labelled[0] && interim[3] === labelled[2], 'this year\'s four open evaluations on the log: ' + interim.join(', ') + ' days to posting; the span as before');
const nextReport = (d) => { const x = d.replace(/-/g, ''); const q = P.find((p) => p.day >= x); return q ? q.day.slice(0, 4) + '-' + q.day.slice(4, 6) + '-' + q.day.slice(6) : null; };
ok(RR.lights.length === 3 && same(RR.lights.map((g) => g.id), ['W1', 'W2', 'W3']), 'a light run again for each of the three words');
for (const g of RR.lights) {
  const cells = nuc100.research.cells.filter((c) => c.word === g.id && c.owed);
  ok(cells.length > 0 && g.due === cells.map((c) => c.due).sort()[0], g.id + ': owed by ' + g.due + ' under the construction-stage rule, as check 100 has it');
  ok(g.due === addD(g.ev, 60), g.id + ': sixty days from the word, as 50.55(e)(3)(ii) gives');
  ok(g.pub === nextReport(addD(g.due, RR.interim_lag_min)) && g.pub_late === nextReport(addD(g.due, RR.interim_lag_max)), g.id + ': on the log ' + g.pub + ' to ' + g.pub_late);
  ok(g.pub > D.right.harm, g.id + ': after the harm');
}
ok(RR.lights[0].due === nuc100.research.first_due && RR.lights[0].due === '2026-07-25', 'the first word owed on 25 July, after the harm, as the Field has it');
ok(RR.lights[0].pub <= nuc100.research.public_first.day && nuc100.research.public_first.day <= RR.lights[0].pub_late, 'the Field\'s day of posting (' + nuc100.research.public_first.day + ') falls in this work\'s span');
ok(C.rerun_before_harm === 0 && C.rerun_after_paper === 2 && C.rerun_first_days_after_harm === days(D.right.harm, RR.lights[0].pub), 'none before the harm; two after the maker told the public itself');
ok(RR.hours === 1440 && RR.aviation_first_due === res100.transfer['AV-EU'].domain.first_due && RR.aviation_public === 'aggregate', 'sixty days; the aviation rule owed by ' + RR.aviation_first_due + ', counts only');
// the files behind the rails
const FL = D.right.files;
for (const r of FL.rails) { const c = codes100.rows[r.id]; ok(c && c.file_before === r.file_before && c.opened_by === r.opened_by, r.id + ': file before the word ' + r.file_before + (r.opened_by ? ', opened by the ' + r.opened_by : '')); }
ok(same(FL.rails.map((r) => r.id), ['EU4', 'COP3', 'CA4', 'CA5']) && C.ai_file_none === 2 && C.ai_file_by_maker === 2, 'two rails with no file, two with a file the maker opens itself');
ok(FL.domain_file_before === 7 && codes100.rows['NUC-US'].file_before === 'yes' && codes100.rows['NUC-US'].opened_by === 'public act', 'seven of eight domain duties: a file before any event; the nuclear one opened by a public act');
// the fourth word, alleged
const AL = D.right.alleged, three = chk.items.find((i) => i.id === 'three');
ok(AL.quote === chk.passages['c-wiki-flag'].text && AL.quote_ip === chk.passages['c-wiki-ip'].text && AL.red_flags === chk.counts.red_flags_complaint && AL.red_flags === 4, 'the complaint\'s fourth red flag, as the Atelier quotes it');
ok(/June 21-26, 2026/.test(AL.quote) && AL.from === '2026-06-21' && AL.to === '2026-06-26' && AL.pub === '2026-11-16' && three.verdict === 'corrected', 'drawn across 21 to 26 June, on 16 November');
{
  const b2 = Buffer.from(await (await fetch(AL.src.url)).arrayBuffer());
  ok(createHash('sha256').update(b2).digest('hex') === AL.src.sha256, 'the complaint, read again: the same bytes as the Atelier\'s copy');
}

// ---------------------------------------------------------------- the doubts the log shows open (state 4)
const O = D.open;
ok(O.length === 4 && res101.interim_n === 4 && pres.counts.log_n === 4 && same(O.map((d) => d.n), res101.interim.map((f) => f.n)), 'four open evaluations, as the Field and the Atelier count them');
ok(C.part21 === REC.filter((r) => r.kind === 'Part 21').length && C.part21 === res101.events && C.part21 === pres.counts.events_2026, 'the Part 21 notifications on the log: ' + C.part21 + ', as the Field and the Atelier count them');
for (const d of O) {
  const f = res101.interim.find((x) => x.n === d.n), a = pres.log.find((x) => x.n === d.n), r = en(d.n);
  ok(d.said === r.nd && d.said === f.notified && d.said === a.notified, d.n + ': said on ' + d.said + ' in all three readings');
  ok(d.posted === r.pub && d.posted === f.first_posted && d.posted === a.posted && d.lag === days(r.nd, r.pub), d.n + ': posted on ' + d.posted + ', ' + d.lag + ' days after');
  ok(d.named === f.completion_date && d.named === a.named, d.n + ': the day named ' + d.named);
  ok(d.end_posted === (f.outcome_posted || f.closed_posted) && d.end_posted === a.end_posted && r.pages.includes(d.end_posted.replace(/-/g, '')), d.n + ': its end on the log ' + d.end_posted + ', on a report this work read');
  ok(d.open_days === days(d.posted, d.end_posted) && (f.open_in_public === null || f.open_in_public === d.open_days) && a.open_in_public === d.open_days, d.n + ': open in public ' + d.open_days + ' days');
  ok(d.late === f.late_against_named && (d.named ? d.late === days(d.named, d.end_update) : d.late === null), d.n + ': against the day named ' + d.late);
  ok(d.q_open === pres.passages[a.passages.open].text && d.q_end === pres.passages[a.passages.end].text && /word for word/.test(pres.passages[a.passages.end].found), d.n + ': the sender\'s words as the Atelier read them, word for word');
  ok(d.reporter === f.reporter && ['supplier', 'licensee'].includes(d.reporter), d.n + ': answered or closed by its sender, a ' + d.reporter);
}
const ans = O.filter((d) => d.end === 'answered');
ok(C.open_named === 3 && C.open_answered === 3 && C.open_closed === 1 && C.open_answered_by_reporter === 3 && pres.counts.answered_by_reporter === 3, 'three named a day; three answered, every one by its sender; one closed');
ok(C.open_answered_within === Math.max(...ans.map((d) => Math.abs(d.late))) && C.open_answered_within === pres.counts.late_max && C.open_answered_within === 6, 'each answered within six days of the day named');
ok(same(C.open_days_answered, ans.map((d) => d.open_days).sort((a, b) => a - b)) && same(C.open_days_answered, [26, 64, 101]) && pres.counts.open_days === '26, 64, 101', 'open in public 26, 64 and 101 days');
ok(C.open_lag_min === 1 && C.open_lag_max === 3 && C.open_lag_median === res101.posting_lag_interim.median && C.open_labelled === res101.labelled_interim_n, 'posted 1 to 3 days after they were made');
ok(C.open_over_harm === O.filter((d) => d.posted < D.right.harm && d.end_posted > D.right.harm).length && C.open_over_harm === 2, 'two doubts open on the log on the day of the harm');
const closed = O.find((d) => d.end === 'closed');
ok(closed.n === 58330 && closed.q_end.endsWith('This is the final notification report.') && closed.q_outcome === 'This is the final notification report.' && !/substantial safety hazard|is a defect|not a defect/.test(closed.q_end) && !closed.named, 'ABB\'s closed without a result and named no day');
{
  const L = D.open_later['58330'];
  ok(!!L && same(L.pages.map((x) => x.day), en(58330).pages.filter((x) => x > '20260817')) && same(L.quotes, ['This is an amended final notification report.', 'Palo Verde is the only US unit affected.']), 'ABB\'s amendments of October, as the NRC\'s pages carry them');
  for (const pg of L.pages) {
    const t = Buffer.from(await (await fetch(pg.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; studio research check)' } })).arrayBuffer()).toString('utf8');
    const i = t.indexOf('id="en58330"'), blk = t.slice(i, i + 40000);
    ok(i > 0 && (pg.day === '20261019' ? blk.includes('This is an amended final notification report.') : L.quotes.every((q) => blk.includes(q))), 'the NRC\'s report of ' + pg.day + ' read again: EN 58330 amended, no result');
  }
}
// ---------------------------------------------------------------- after the close (state 5)
const AF = D.after, AB = AF.abb, AC = aft.counts;
for (const d of O) {
  const a = aft.rows[String(d.n)], m = aft.moved[String(d.n)], mine = AF.rows[String(d.n)];
  ok(same(mine.postings, a.postings.map((x) => x.day)) && same(mine.postings.map((x) => x.replace(/-/g, '')), en(d.n).pages), d.n + ': on the log on the same days in the Atelier\'s reading and this work\'s record (' + mine.postings.length + ')');
  ok(same(mine.updated_on, m.appended_on) && mine.updated_on.includes(d.end_posted) && same(mine.changed_in_place_on, m.changed_in_place_on), d.n + ': a new word of its sender\'s on ' + mine.updated_on.join(', '));
}
ok(AC.studio_days_agree === true && AC.reports_missing === 0 && AC.reports_read === 163 && AF.counts.reports_read === AC.reports_read, 'the Atelier read 163 daily reports, none missing, and found this work\'s days');
ok(same(AB.posted_after_close, [AC.abb_amend1_posted, AC.abb_amend2_posted]) && same(AB.updates_after_close, [AC.abb_amend1, AC.abb_amend2]) && AC.abb_posted_after_close === 2, 'ABB: posted twice after its close, on 19 and 21 October');
ok(same(AB.days_after_final, [AC.abb_days_after_final_1, AC.abb_days_after_final_2]) && same(AB.days_after_final, AB.updates_after_close.map((u) => days(AB.final_update, u))), 'ABB: 63 and 67 days after its final report');
const nl = res102.named_later.find((x) => x.n === 58330);
ok(nl.after_close === 'yes' && nl.plant_day === AB.place_update && nl.days === AB.place_days_after_said && nl.days === days(closed.said, nl.plant_day), 'ABB: its place named 116 days after it was said, after the close (the Field, reading 102)');
ok(AB.place_days_after_posted === AC.abb_place_days_after_first_posted && AB.place_days_after_posted === days(closed.posted, AB.place_posted) && AB.place_days_after_posted === 114, 'ABB: its place named 114 days after it was first posted');
ok(res102.open.n === 4 && AF.field.open_named_first === res102.open.named_first && AF.field.open_named_last === res102.open.named_last && res102.open.named_first === 3 && res102.open.named_last === 4, 'of the four doubts, 3 named their plant at first, 4 at last');
ok(AC.abb_result_words_after_close === 0 && AC.answered_posted_after_answer === 0, 'no result added after the close; no answered doubt posted after its answer');
ok(AB.q_place === aft.passages['a-palo'].text && AB.q_unknown === aft.passages['a-unknown'].text && AB.q_amended === aft.passages['a-amended'].text, 'ABB: the place and the words above it, as the Atelier read them');
ok(same(AB.changes.map((c) => c.posted), AC.abb_changed_in_place_on) && AC.rows_changed_in_place === 1 && AF.counts.rows_changed_in_place === 1 && AF.counts.atelier_rows === AC.rows, 'two days the log changed words already posted, on one of five rows');
ok(AF.counts.events_reposted === REC.filter((r) => r.pages.length > 1).length && AF.counts.events === REC.length, 'on more than one daily report: ' + AF.counts.events_reposted + ' of ' + REC.length);
for (const [day, r] of Object.entries(AB.read)) {
  const t = Buffer.from(await (await fetch(r.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; studio research check)' } })).arrayBuffer()).toString('utf8');
  const i = t.indexOf('id="en58330"'), j = t.indexOf('<div class="grid border"', i + 10);
  const blk = t.slice(i, j > i ? j : i + 60000).replace(/<br\s*\/?\s*\??>/g, '\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").split(/\s+/).join(' ');
  const iso = day.slice(0, 4) + '-' + day.slice(4, 6) + '-' + day.slice(6);
  for (const c of AB.changes) {
    const o = blk.includes(c.old), nw = blk.includes(c.new);
    ok(c.old_on.includes(iso) ? o && !nw : iso >= c.posted ? nw && !o : true, 'the NRC\'s report of ' + day + ' read again: ' + c.what + (c.old_on.includes(iso) ? ', the old words' : iso >= c.posted ? ', the new words, no mark' : ''));
  }
  ok((blk.match(/UPDATE ON 07\/31\/2026/g) || []).length === 1, 'the NRC\'s report of ' + day + ': the update of 31 July posted once, with no heading for the change');
}

// the correction of this work's count, on the work
ok(Object.keys(O).length && C.interim_n === 4, 'the correction: four open evaluations, where state 3 said three');

// ---------------------------------------------------------------- the page, run
const expectAt = (x) => {   // closed forms, recounted without the page's own code: a tag is lowered 0.3 to 0.7 of a day
  // after the morning of its posting, let down 0.35 to 0.65 of a day after its retraction's, and lies 1.5 days later
  let downMin = 0, downMax = 0, tilted = 0, shownMin = 0, shownMax = 0;
  for (const r of REC) {
    if (r.ret && !r.ret.partial && r.pub && r.ret.pub <= r.pub) { if (x >= dayOf(r.pub) + 0.7) downMin++; if (x >= dayOf(r.pub) + 0.3) downMax++; }
    else if (r.ret && !r.ret.partial) { const f = dayOf(r.ret.pub) + 1.5; if (x >= f + 0.65) downMin++; if (x >= f + 0.35) downMax++; }
    if (r.ret && r.ret.partial && x >= dayOf(r.ret.pub) + 0.4) tilted++;
    if (!r.pub || x >= dayOf(r.pub) + 0.7) shownMin++;
    if (!r.pub || x >= dayOf(r.pub) + 0.3) shownMax++;
  }
  const laid = [...D.right.words, ...D.right.told].filter((a) => x >= dayOf(a.pub) + 0.45).length;
  const ruleMin = RR.lights.filter((g) => x >= dayOf(g.pub) + 0.5).length, ruleMax = RR.lights.filter((g) => x >= dayOf(g.pub) + 0.3).length;
  const wdMin = R.lights.filter((g) => x >= dayOf(g.pub) + 0.5).length, wdMax = R.lights.filter((g) => x >= dayOf(g.pub) + 0.3).length;
  return { downMin, downMax, tilted, laid, shownMin, shownMax, ruleMin, ruleMax, wdMin, wdMax, alleged: x >= dayOf(AL.pub) + 0.45 ? 1 : 0 };
};
const b = await chromium.launch();
for (const [w, h] of [[1100, 700], [390, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(900);
  ok(await p.evaluate(() => window.__nr && window.__nr.path === 'webgl2'), w + ': the hall draws on WebGL2');
  ok(await p.locator('.wip').count() === 1 && /^Presented 1 December 2026 · state 5, after the presentation, 2 December/.test(await p.locator('.wip').textContent()), w + ': presented, and state 5 after it, at the top');
  ok(/Added 2 December 2026, after the presentation \(state 5\)/.test(await p.locator('#after').textContent()), w + ': what came after the close stands on the work, dated');
  ok(/The check, 1 December 2026/.test(await p.locator('main .check').textContent()), w + ': what the check found stands on the work, dated');
  const corrs = await p.locator('main .corr').allTextContents();
  ok(corrs.length === 2 && /Corrected 30 November 2026/.test(corrs[1]) && corrs[1].includes('the log holds ' + C.retractions), w + ': the correction of 30 November stands on the work, dated');
  ok(/^Corrected 1 December 2026, in the presentation/.test(corrs[0]) && corrs[0].includes('holds 4 open evaluations') && corrs[0].includes('EN 58455') && corrs[0].includes('EN 58330'), w + ': the correction of 1 December stands on the work, dated');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ': no sideways scroll');
  // every figure the prose prints
  const shownVals = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('main [data-k]')].map((e) => [e.dataset.k + '#' + Math.random().toString(36).slice(2, 6), e.textContent])));
  for (const [k0, v] of Object.entries(shownVals)) {
    const k = k0.split('#')[0];
    const want = { events_2026: C.events_2026, pages: C.pages, events_before_2026: C.events_before_2026, pub_lag_within_7: C.pub_lag_within_7,
      power_reactor_with_times: C.power_reactor_with_times, power_reactor_median_hours: C.power_reactor_median_hours, retracted: C.retracted,
      retracted_partly: C.retracted_partly, longest_standing_days: C.longest_standing_days, oldest_said: '31 July 2023', oldest_on: '8 May 2026',
      ai_public_single: F.ai_public_single, right_words_public_before_harm: 0, right_words: 3, right_first_word_days_to_public: 92,
      right_settled_days_to_public: 60, window_events: C.window_events, window_public_before_harm: C.window_public_before_harm,
      asked_visible_yes: 1, domains: 8, say_before_yes: F.say_before_yes,
      retracted_2026: C.retracted_2026, arrived_retracted: arrived.length, rule_first_pub: fmtL(nucT.domain.public_first.power_reactor), rule_first_due: fmtL(nucT.domain.first_due),
      rule_hours: nucT.hours, rule_lights_before_harm: R.lights.filter((g) => g.pub < doubt.harm).length, rule_first_days_before_harm: days(nucT.domain.public_first.power_reactor, doubt.harm),
      rule_first_days_before_laid: days(nucT.domain.public_first.power_reactor, doubt.words.W1 ? D.right.words[0].pub : ''), rule_domains_owed: res.transfer_summary.domain_before_harm.length,
      rule_domains_public: res.transfer_summary.public_before_harm.length, rule_texts_owed: res.transfer_summary.texts_owed_any,
      scope_domain_public_act: res.scope_counts.domain['public act'], scope_domains: Object.values(res.scope_counts.domain).reduce((a, b) => a + b, 0),
      scope_ai_self: res.scope_counts.ai['self-assessed'], scope_ai: Object.values(res.scope_counts.ai).reduce((a, b) => a + b, 0),
      rule_av_due: fmtL(res.transfer['AV-EU'].domain.first_due), rule_lag_power: prl[prl.length >> 1], rule_lag_research: nprl[nprl.length >> 1],
      rule_lights_before_harm_research: R.lights.filter((g) => addD(g.due, nprl[nprl.length >> 1]) < doubt.harm).length,
      recheck_pages: 228, recheck_events_before: REC.length, recheck_events_same: REC.length, retractions: full.length + part.length,
      rerun_first_pub: fmtL(nextReport(addD(nuc100.research.first_due, interim[0]))),
      rerun_last_pub: fmtL(nextReport(addD(RR.lights[2].due, interim[interim.length - 1]))), rerun_before_harm: 0, rerun_after_paper: 2,
      rerun_first_days_after_harm: days(doubt.harm, nextReport(addD(nuc100.research.first_due, interim[0]))), interim_n: interim.length,
      alleged_flags: chk.counts.red_flags_complaint, domain_file_before: Object.entries(codes100.rows).filter(([k, c]) => !['EU4', 'COP3', 'CA4', 'CA5'].includes(k) && c.file_before === 'yes').length,
      ai_file_none: ['EU4', 'COP3', 'CA4', 'CA5'].filter((k) => codes100.rows[k].file_before !== 'yes').length,
      ai_file_by_maker: ['EU4', 'COP3', 'CA4', 'CA5'].filter((k) => codes100.rows[k].file_before === 'yes' && codes100.rows[k].opened_by === 'reporter').length,
      // state 4: the doubts the log shows open, from the Field's and the Atelier's files, not from data.js
      part21: res101.events, open_n: res101.interim_n, open_labelled: res101.labelled_interim_n,
      open_lag_min: Math.min(...res101.posting_lag_interim.values), open_lag_max: Math.max(...res101.posting_lag_interim.values),
      open_named: ['None', 'One', 'Two', 'Three', 'Four'][pres.counts.named_n], open_answered: pres.counts.answered_n, open_answered_within: pres.counts.late_max,
      open_days_answered: pres.counts.open_days.replace(/, (\d+)$/, ' and $1'),
      open_over_harm: ['no', 'one', 'two', 'three'][pres.log.filter((d) => d.posted < pres.harm && d.end_posted > pres.harm).length],
      open_answered_by_other: pres.counts.answered_n - pres.counts.answered_by_reporter, abb_open_days: pres.log.find((d) => d.n === 58330).open_in_public,
      // state 5: from the Atelier's after.json and the Field's reading 102, not from data.js
      abb_again: '19 and 21 October 2026', abb_after_final: AC.abb_days_after_final_1 + ' and ' + AC.abb_days_after_final_2,
      abb_place: '“' + aft.passages['a-palo'].text + '” ABB’s amended final notification, update of ' + fmtL(AC.abb_amend2) + ', on the NRC’s log of ' + fmtL(AC.abb_amend2_posted),
      abb_place_days: AC.abb_place_days_after_first_posted, abb_unknown: '“' + aft.passages['a-unknown'].text + '”',
      after_open_n: res102.open.n, after_named_first: res102.open.named_first, after_named_last: res102.open.named_last,
      abb_chg1: fmtL(AC.abb_changed_in_place_on[0]).replace(/ \d{4}$/, ''), abb_chg2: fmtL(AC.abb_changed_in_place_on[1]).replace(/ \d{4}$/, ''),
      after_scan_from: fmtL(AC.scan_from), after_reports: AC.reports_read, events_reposted: REC.filter((r) => r.pages.length > 1).length,
      events_all: REC.length, atelier_rows: AC.rows, rows_changed: AC.rows_changed_in_place }[k];
    if (want !== undefined) ok(String(want) === v, w + ': the page prints ' + k + ' = ' + want + ' (got ' + v + ')');
    else ok(v.length > 20 && v.startsWith('“'), w + ': the page quotes ' + k);
  }
  await p.click('#goQuiet'); await p.waitForTimeout(500);
  for (const x of [0.2, 60.9, 128.9, 187.9, 196.9, 237.9, 247.9, 328.9]) {
    await p.evaluate((x) => { window.__nr.play(false); window.__nr.set(x); }, x);
    await p.waitForTimeout(120);
    const k = await p.evaluate((x) => window.__nr.counts(x), x), e = expectAt(x);
    ok(k.down >= e.downMin && k.down <= e.downMax, w + ' day ' + x + ': let down ' + e.downMin + ' to ' + e.downMax + ' (got ' + k.down + ')');
    ok(k.tilted === e.tilted, w + ' day ' + x + ': askew ' + e.tilted);
    ok(k.laid === e.laid, w + ' day ' + x + ': laid on the right ' + e.laid + ' (got ' + k.laid + ')');
    ok(k.hangingR === 0, w + ' day ' + x + ': nothing hangs on the AI side');
    ok(k.rule >= e.ruleMin && k.rule <= e.ruleMax, w + ' day ' + x + ': in the rule\'s light ' + e.ruleMin + ' to ' + e.ruleMax + ' (got ' + k.rule + ')');
    ok(k.withdrawn >= e.wdMin && k.withdrawn <= e.wdMax, w + ' day ' + x + ': withdrawn lights hanging dark ' + e.wdMin + ' to ' + e.wdMax + ' (got ' + k.withdrawn + ')');
    ok(k.alleged === e.alleged, w + ' day ' + x + ': the alleged word drawn ' + e.alleged);
    ok(k.hanging + k.down >= e.shownMin && k.hanging + k.down <= e.shownMax, w + ' day ' + x + ': what is up or down is what the log carries (' + (k.hanging + k.down) + ', ' + e.shownMin + ' to ' + e.shownMax + ')');
    const s = await p.locator('#status').textContent();
    ok(s.includes('hanging ' + k.hanging) && s.includes('laid down late ' + k.laid) && s.includes('in the rule’s light ' + k.rule) && s.includes('posted open, unanswered ' + k.open), w + ' day ' + x + ': the status reads the hall');
    // the red threads: open from the day a doubt is posted until its answer or close is posted, recounted from the files
    const oMin = O.filter((d) => x >= dayOf(d.posted) + 0.7 && x < dayOf(d.end_posted) + 0.45).length, oMax = O.filter((d) => x >= dayOf(d.posted) + 0.3 && x < dayOf(d.end_posted) + 0.45).length;
    ok(k.open >= oMin && k.open <= oMax, w + ' day ' + x + ': doubts posted open and unanswered ' + oMin + ' to ' + oMax + ' (got ' + k.open + ')');
    const ths = await p.evaluate((x) => window.__nr.threads(x), x);
    for (const th of ths) {
      const d = O.find((o) => o.n === th.n);
      if (!th.s) { ok(x < dayOf(d.posted) + 0.7, w + ' day ' + x + ': ' + d.n + ' has no thread before it is posted'); continue; }
      const endZ = (dayOf(d.end_posted) + 0.5) * 0.35, cardZ = d.named ? (dayOf(d.named) + 0.5) * 0.35 : null, nowZ = (x + 0.5) * 0.35;
      const want = th.s.open ? (cardZ !== null ? Math.max(cardZ, nowZ) : nowZ) : Math.max(cardZ || 0, endZ);
      ok(Math.abs(th.s.z1 - want) < 1e-6 && th.s.open === (x < dayOf(d.end_posted) + 0.45), w + ' day ' + x + ': ' + d.n + '\'s thread runs to ' + want.toFixed(2) + ' m' + (th.s.open ? ', open' : ', answered'));
    }
  }
  // a retracted tag: up before its retraction is posted, down after; the partial one askew, never down
  for (const r of full.filter((r) => !arrived.includes(r)).slice(0, 6)) {
    const before = dayOf(r.ret.pub) - 0.5, after = dayOf(r.ret.pub) + 2.6;
    const s0 = await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [r.n, before]), s1 = await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [r.n, after]);
    ok((r.pub && before < dayOf(r.pub) + 0.7 ? s0 === null || s0 === 'hanging' : s0 === 'hanging') && s1 === 'down', w + ': ' + r.n + ' hangs, then is let down when its retraction is posted');
  }
  for (const r of part) ok(await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [r.n, 330]) === 'hanging', w + ': ' + r.n + ', taken back in part, still hangs');
  // taken back before the public first read it: never hangs, arrives lying
  for (const r of arrived) {
    const seen = await p.evaluate(([n, a, b]) => { const out = new Set(); for (let x = a; x <= b; x += 0.05) out.add(window.__nr.stateAt(n, x)); return [...out]; }, [r.n, dayOf(r.pub) - 1, dayOf(r.pub) + 3]);
    ok(!seen.includes('hanging') && !seen.includes('falling') && seen.includes('down'), w + ': ' + r.n + ' arrives lying, never hangs (' + seen.join(',') + ')');
  }
  // the withdrawn light: still where state 2 hung it, dark, over the day of its word
  const its = await p.evaluate(() => window.__nr.items());
  for (const g of R.lights) {
    const it = its.find((i) => i.n === 'rule-' + g.id);
    ok(!!it && it.kind === 'withdrawn' && it.appear >= dayOf(g.pub) + 0.3 && it.appear <= dayOf(g.pub) + 0.5, w + ': ' + it.n + ' withdrawn, still lowered on ' + g.pub);
    ok(await p.evaluate(([n]) => window.__nr.stateAt(n, 330), [it.n]) === 'hanging', w + ': ' + it.n + ' still hangs at the end, dark');
  }
  // the light run again: lowered after the harm, over the place of its word, on a cord of sixty days, low
  for (const g of RR.lights) {
    const it = its.find((i) => i.n === 'rerun-' + g.id), old = its.find((i) => i.n === 'rule-' + g.id), paperIt = its.find((i) => i.side === 'R' && i.kind === 'ai' && Math.abs(i.z - old.z) < 1e-9);
    ok(!!it && it.kind === 'rule' && it.appear >= dayOf(g.pub) + 0.3 && it.appear <= dayOf(g.pub) + 0.5 && it.appear > dayOf(D.right.harm), w + ': ' + it.n + ' lowered on ' + g.pub + ', after the harm');
    ok(await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [it.n, dayOf(g.pub) + 0.25]) === null && await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [it.n, dayOf(g.pub) + 0.6]) === 'hanging', w + ': ' + it.n + ' not before, hanging after');
    ok(it.top < old.top - 1.5 && Math.abs(it.top - 0.6) < 1e-9, w + ': ' + it.n + ' hangs at the knee, on a cord of sixty days (top ' + it.top.toFixed(2) + ' m against ' + old.top.toFixed(2) + ')');
    ok(!!paperIt && Math.abs(paperIt.x - it.x) < 0.6 && Math.abs(paperIt.z - it.z) < 0.3, w + ': ' + it.n + ' hangs over the place where the paper of its word is laid');
  }
  // when the first light is lowered and the visitor has let go, the record slows and the head turns to it
  {
    const g0 = its.find((i) => i.n === 'rerun-W1');
    await p.waitForTimeout(3300);   // a visitor who has let go for three seconds
    await p.evaluate((x) => { window.__nr.close(); window.__nr.set(x); window.__nr.play(true); }, g0.appear - 0.3);
    await p.waitForTimeout(1400);
    const v = await p.evaluate(() => window.__nr.visiting());
    await p.evaluate(() => window.__nr.play(false));
    ok(!!v && Math.abs(v.z - g0.z) < 1e-6 && Math.abs(v.x - g0.x) < 1e-6, w + ': the visitor is turned to the first light as it is lowered');
  }
  // the day of the harm: an idle visitor is turned to the right, where nothing is
  {
    await p.evaluate(() => window.__nr.stop()); await p.waitForTimeout(3300);
    await p.evaluate((x) => { window.__nr.close(); window.__nr.set(x); window.__nr.play(true); }, dayOf(D.right.harm) + 0.2);
    await p.waitForTimeout(1200);
    const v = await p.evaluate(() => window.__nr.visiting());
    await p.evaluate(() => window.__nr.play(false));
    ok(!!v && Math.abs(v.z - dayOf(D.right.harm) * 0.35) < 1e-6 && v.x > 2, w + ': on 8 July the visitor is turned to the bare right side');
  }
  // a let-down in view: the record slows a moment
  {
    const r = full.find((r) => r.n === 58316), it = its.find((i) => i.n === r.n);
    await p.evaluate(() => window.__nr.stop()); await p.waitForTimeout(3300);
    await p.evaluate((x) => { window.__nr.set(x); window.__nr.walk(0); window.__nr.play(true); }, it.fall - 0.15);
    await p.waitForTimeout(700);
    const slowing = await p.evaluate(() => window.__nr.slowing());
    await p.evaluate(() => window.__nr.play(false));
    ok(slowing, w + ': EN 58316 let down in view, and the record slows to show it');
  }
  ok(await p.evaluate((n) => { window.__nr.set(200); return window.__nr.select(n); }, 'rerun-W1'), w + ': the light run again can be opened');
  await p.waitForTimeout(250);
  const gp = await p.locator('#panel').innerText();
  ok(gp.includes('(around)') && gp.includes(fmtS(RR.lights[0].due)) && gp.includes(fmtS(RR.lights[0].pub)) && gp.includes(fmtS(RR.lights[0].pub_late)) && gp.includes('60 days') && gp.includes('a model, not a record'), w + ': its panel gives the rule, its days and that it is a model');
  await p.evaluate(() => window.__nr.close());
  ok(await p.evaluate((n) => { window.__nr.set(200); return window.__nr.select(n); }, 'rule-W1'), w + ': the withdrawn light can be opened');
  await p.waitForTimeout(250);
  const wp = await p.locator('#panel').innerText();
  ok(wp.includes('Withdrawn 1 December 2026') && wp.includes('training run') && wp.includes('50.72'), w + ': its panel says it is withdrawn, when and why');
  await p.evaluate(() => window.__nr.close());
  ok(await p.evaluate((n) => { window.__nr.set(330); return window.__nr.select(n); }, 'alleged'), w + ': the alleged word can be opened');
  await p.waitForTimeout(250);
  const ap = await p.locator('#panel').innerText();
  ok(ap.includes('Alleged, not found') && ap.includes(AL.quote.slice(0, 40)) && ap.includes(fmtS(AL.pub)), w + ': its panel quotes the complaint and says it is an allegation');
  await p.evaluate(() => window.__nr.close());
  ok(await p.evaluate((n) => { window.__nr.set(300); return window.__nr.select(n); }, 'R0'), w + ': the first laid sheet can be opened');
  await p.waitForTimeout(250);
  const kp = await p.locator('#panel').textContent(), k0 = D.right.kept.words[D.right.words[0].id];
  ok(kp.includes('Kept until then') && kp.includes(k0.holder), w + ': the sheet says where the word was kept');
  await p.evaluate(() => window.__nr.close());
  for (const it of (await p.evaluate(() => window.__nr.items())).filter((i) => i.side === 'R' && i.kind === 'ai')) {
    ok(await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [it.n, dayOf('2026-07-08')]) === null, w + ': ' + it.n + ' not on the floor at the harm');
    ok(await p.evaluate(([n]) => window.__nr.stateAt(n, 330), [it.n]) === 'laid', w + ': ' + it.n + ' laid by the end');
  }
  // the doubts' cards: blank but for the day until the answer is posted, then the sender's words; ABB's only once closed
  for (const d of O) {
    const f0 = await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), ['day-' + d.n, dayOf(d.posted) + 0.8]);
    ok(d.named ? f0 === 'laid' : f0 === null, w + ': ' + d.n + '\'s card ' + (d.named ? 'lies at the day named from the day the doubt is posted' : 'is not there while no day is named'));
    const fc = await p.evaluate((n) => window.__nr.face(n), 'day-' + d.n);
    ok(Math.abs(fc.z - (dayOf(d.named || d.end_posted) + 0.5) * 0.35) < 1e-9 && fc.answer >= dayOf(d.end_posted) + 0.4 && fc.answer <= dayOf(d.end_posted) + 0.5, w + ': ' + d.n + '\'s card at ' + (d.named || d.end_posted) + ', written on ' + d.end_posted);
  }
  {
    const d = O.find((o) => o.n === 58455);
    ok(await p.evaluate((n) => { window.__nr.set(320.0); return window.__nr.select(n); }, 'day-' + d.n), w + ': a card can be opened');
    await p.waitForTimeout(250);
    const cp = await p.locator('#panel').innerText();
    ok(cp.includes('The day Curtiss-Wright named for its answer: ' + fmtS(d.named)) && cp.includes('posted open, not yet answered') && cp.includes(d.q_named.slice(0, 40)), w + ': the card, before its answer: the day named, not yet answered');
    await p.evaluate(() => window.__nr.close());
    await p.evaluate((n) => { window.__nr.set(330.0); return window.__nr.select(n); }, 'day-' + d.n); await p.waitForTimeout(300);
    const cq = await p.locator('#panel').innerText(), fv = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#panel [data-v]')].map((e) => [e.dataset.v, e.textContent])));
    ok(cq.includes('answered by the sender') && cq.includes(d.q_end.slice(0, 40)) && fv.named === fmtS(d.named) && fv.end_posted === fmtS(d.end_posted) && fv.open_days === d.open_days + ' days' && cq.includes('6 days late'), w + ': the card, answered: the sender\'s words, its days read from the panel');
    await p.evaluate(() => window.__nr.close());
    ok(await p.evaluate((n) => window.__nr.face(n).answered, 'day-' + d.n), w + ': its face is written');
    const a = O.find((o) => o.n === 58330);
    await p.evaluate((n) => { window.__nr.set(300.0); return window.__nr.select(n); }, 'day-' + a.n); await p.waitForTimeout(250);
    const ap2 = await p.locator('#panel').innerText();
    ok(ap2.includes('closed by the sender, no result') && ap2.includes('It named no day for its answer') && ap2.includes('Palo Verde is the only US unit affected.'), w + ': ABB\'s card: closed, no day named, no result, amended in October');
    await p.evaluate(() => window.__nr.close());
    // an answer posted while the visitor has let go: the head turns to its card
    const c0 = await p.evaluate((n) => window.__nr.face(n), 'day-58249');
    await p.evaluate(() => window.__nr.stop()); await p.waitForTimeout(3300);
    await p.evaluate((x) => { window.__nr.set(x); window.__nr.play(true); }, c0.answer - 0.2);
    await p.waitForTimeout(1300);
    const v = await p.evaluate(() => window.__nr.visiting());
    await p.evaluate(() => window.__nr.play(false));
    ok(!!v && Math.abs(v.z - c0.z) < 1e-6 && Math.abs(v.x - c0.x) < 1e-6, w + ': when Fisher\'s answer is posted, the visitor is turned to its card');
    await p.evaluate(() => window.__nr.stop());
  }
  // state 5: a tag is taken up and let down each day its sender writes again, on the days the Atelier read
  for (const d of O) {
    const ups = await p.evaluate((n) => window.__nr.updates(n), d.n), want = aft.moved[String(d.n)].appended_on;
    ok(!!ups && ups.length === want.length && ups.every((u, k) => u >= dayOf(want[k]) + 0.3 - 1e-9 && u <= dayOf(want[k]) + 0.5 + 1e-9), w + ': ' + d.n + ' taken up on ' + want.join(', '));
    for (const u of ups) {
      const l0 = await p.evaluate(([n, x]) => window.__nr.lift(n, x), [d.n, u - 0.05]), l1 = await p.evaluate(([n, x]) => window.__nr.lift(n, x), [d.n, u + 0.45]), l2 = await p.evaluate(([n, x]) => window.__nr.lift(n, x), [d.n, u + 0.95]);
      ok(l0 === 0 && l1 > 0.2 && l2 === 0, w + ': ' + d.n + ' up and down again around day ' + u.toFixed(2));
    }
  }
  // ABB after its close: the pale thread from the close to the record's day from 19 October, to the card on 21 October
  {
    const zClose = (dayOf(AB.closed_posted) + 0.5) * 0.35, zCard = (dayOf(AB.place_posted) + 0.5) * 0.35;
    const a0 = await p.evaluate((x) => window.__nr.after(x), dayOf(AC.abb_amend1_posted) + 0.3);
    const a1 = await p.evaluate((x) => window.__nr.after(x), dayOf(AC.abb_amend1_posted) + 0.9);
    const a2 = await p.evaluate((x) => window.__nr.after(x), 330);
    ok(a0 && a0.s === null, w + ': no thread after the close before 19 October');
    ok(a1 && a1.s && Math.abs(a1.s.z0 - zClose) < 1e-6 && Math.abs(a1.s.z1 - (dayOf(AC.abb_amend1_posted) + 1.4) * 0.35) < 1e-6, w + ': on 19 October the pale thread runs from the close to the day');
    ok(a2 && a2.s && Math.abs(a2.s.z1 - zCard) < 1e-6 && Math.abs(a2.zCard - zCard) < 1e-6, w + ': by the end it reaches the card at 21 October');
    ok(await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), ['after-58330', dayOf(AB.place_posted) + 0.3]) === null && await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), ['after-58330', dayOf(AB.place_posted) + 1.2]) === 'laid', w + ': the card laid on 21 October, not before');
    const k1 = await p.evaluate((x) => window.__nr.counts(x), 330);
    ok(k1.after === 1 && k1.days === 4, w + ': at the end one card after a close beside the four cards of the days');
    // the tag says where the log changed its words, from the day of each change
    for (const [x, want] of [[dayOf(AC.abb_changed_in_place_on[0]) - 0.5, 0], [dayOf(AC.abb_changed_in_place_on[0]) + 0.8, 1], [dayOf(AC.abb_changed_in_place_on[1]) + 0.8, 2]]) {
      await p.evaluate((x) => { window.__nr.stop(); window.__nr.set(x); window.__nr.walk(-((x * 0.35) - 61)); }, x); await p.waitForTimeout(250);
      const f = await p.evaluate(() => window.__nr.face(58330));
      ok(f && f.chg === want, w + ': ABB\'s tag marks ' + want + ' change' + (want === 1 ? '' : 's') + ' at day ' + x.toFixed(1) + ' (got ' + (f && f.chg) + ')');
    }
    await p.evaluate(() => window.__nr.walk(0));
    ok(await p.evaluate((n) => { window.__nr.set(330); return window.__nr.select(n); }, 'after-58330'), w + ': the card after the close can be opened');
    await p.waitForTimeout(250);
    const ah = await p.locator('#panel').innerText();
    ok(ah.includes(aft.passages['a-palo'].text) && ah.includes(aft.passages['a-unknown'].text) && AB.changes.every((c) => ah.includes(c.old) && ah.includes(c.new)) && ah.includes('114 days after it was posted') && ah.includes('116 days after it was said'), w + ': its panel gives the place, the words above it and both changes, word for word');
    await p.evaluate(() => window.__nr.close());
    ok(await p.evaluate((n) => { window.__nr.set(330); return window.__nr.select(n); }, 58330), w + ': ABB\'s tag can be opened');
    await p.waitForTimeout(250);
    const th = await p.locator('#panel').innerText();
    ok(th.includes('On the log 5 times') && /after the close/i.test(th), w + ': its panel gives the five days it was posted and what came after the close');
    await p.evaluate(() => window.__nr.close());
    // the card laid while the visitor has let go: the visitor is walked back to it
    const ap = (await p.evaluate(() => window.__nr.items())).find((i) => i.n === 'after-58330');
    await p.evaluate(() => window.__nr.stop()); await p.waitForTimeout(3300);
    await p.evaluate((x) => { window.__nr.set(x); window.__nr.play(true); }, ap.appear - 0.2);
    await p.waitForTimeout(1300);
    const v = await p.evaluate(() => window.__nr.visiting());
    await p.evaluate(() => window.__nr.play(false));
    ok(!!v && Math.abs(v.z - ap.z) < 1e-6 && Math.abs(v.x - ap.x) < 1e-6, w + ': when ABB\'s place is posted, the visitor is walked back to its card');
    await p.evaluate(() => window.__nr.stop());
  }
  // a panel: the oldest notification taken back, with who took it back and why
  ok(await p.evaluate((n) => { window.__nr.set(200); return window.__nr.select(n); }, oldest.n), w + ': the oldest retracted tag can be opened');
  await p.waitForTimeout(300);
  const ph = await p.locator('#panel').innerText();
  ok(ph.includes(String(oldest.n)) && ph.includes(oldest.ret.why.slice(0, 40)) && ph.includes(oldest.ret.by), w + ': its panel gives the retraction, by whom and why');
  await p.evaluate(() => window.__nr.close());
  // the end: walked back to the entrance, looking down where the floor says who holds the say
  await p.evaluate(() => window.__nr.coda(0.999)); await p.waitForTimeout(600);
  const eye = await p.evaluate(() => window.__nr.eye());
  ok(await p.evaluate(() => window.__nr.inCoda()) && Math.abs(eye[2] - 2.05) < 0.05, w + ': at the year\'s end the visitor is walked back to the entrance (z ' + eye[2].toFixed(2) + ')');
  await p.evaluate(() => window.__nr.stop());
  await p.evaluate(() => { window.__nr.set(188.6); window.__nr.look(-0.5, -0.3); window.__nr.walk(0); });
  await p.waitForTimeout(700);
  if (shot) await p.locator('#stage').screenshot({ path: shot.replace('.png', w === 1100 ? '.png' : '-' + w + '.png') });
  ok(errs.length === 0, w + ': no page error ' + errs.join('; '));
  await p.close();
}
await b.close();
console.log(pass + ' checks passed' + (fails.length ? ', ' + fails.length + ' failed:\n  ' + fails.join('\n  ') : ''));
process.exit(fails.length ? 1 : 0);
