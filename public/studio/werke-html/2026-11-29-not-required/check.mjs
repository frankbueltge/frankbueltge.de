// NOT REQUIRED: hold data.js against the record the build wrote from the NRC's pages and against the siblings' files at
// their commits, recount every figure the page prints, then run the page at 1100 and 390 px: read that the hall draws on
// WebGL2, move the record's year and read which tags hang, lie and are laid on given days, open a panel, and shoot it.
// State 1 (session 268): the build. State 2 (session 269): the rule's light, the notifications that arrive already taken
// back, the record corrected (21 retractions: EN 58148's partial retraction, EN 58211's dated by the update that carries it),
// and where the maker's words were kept (the Atelier's sealed.json).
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
const fmtL = (s) => { const d = new Date(s + 'T00:00:00Z'); return d.getUTCDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };

// ---------------------------------------------------------------- the NRC's record, as the build wrote it
ok(same(D.nrc, REC), 'data.js carries record.json event for event');
const P = PAGES.pages || PAGES;
ok(P.length === C.pages && C.pages === 228, '228 daily reports');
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
  const ruleMin = R.lights.filter((g) => x >= dayOf(g.pub) + 0.5).length, ruleMax = R.lights.filter((g) => x >= dayOf(g.pub) + 0.3).length;
  return { downMin, downMax, tilted, laid, shownMin, shownMax, ruleMin, ruleMax };
};
const b = await chromium.launch();
for (const [w, h] of [[1100, 700], [390, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(900);
  ok(await p.evaluate(() => window.__nr && window.__nr.path === 'webgl2'), w + ': the hall draws on WebGL2');
  ok(await p.locator('.wip').count() === 1 && /state 2 of 4/.test(await p.locator('.wip').textContent()), w + ': in progress, state 2 of 4, at the top');
  ok(/Corrected 30 November 2026/.test(await p.locator('main .corr').textContent()) && (await p.locator('main .corr').textContent()).includes('the log holds ' + C.retractions), w + ': the correction stands on the work, dated');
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
      rule_lights_before_harm_research: R.lights.filter((g) => addD(g.due, nprl[nprl.length >> 1]) < doubt.harm).length }[k];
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
    ok(k.hanging + k.down >= e.shownMin && k.hanging + k.down <= e.shownMax, w + ' day ' + x + ': what is up or down is what the log carries (' + (k.hanging + k.down) + ', ' + e.shownMin + ' to ' + e.shownMax + ')');
    const s = await p.locator('#status').textContent();
    ok(s.includes('hanging ' + k.hanging) && s.includes('laid down late ' + k.laid) && s.includes('in the rule’s light ' + k.rule), w + ' day ' + x + ': the status reads the hall');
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
  // the rule's light: lowered on its posting day, over the day of its word, and still hanging when the paper is laid
  const its = await p.evaluate(() => window.__nr.items());
  for (const g of R.lights) {
    const it = its.find((i) => i.n === 'rule-' + g.id), paperIt = its.find((i) => i.side === 'R' && i.kind === 'ai' && Math.abs(i.z - it.z) < 1e-9);
    ok(!!it && it.appear >= dayOf(g.pub) + 0.3 && it.appear <= dayOf(g.pub) + 0.5, w + ': ' + it.n + ' lowered on ' + g.pub);
    ok(await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [it.n, dayOf(g.pub) + 0.25]) === null && await p.evaluate(([n, x]) => window.__nr.stateAt(n, x), [it.n, dayOf(g.pub) + 0.6]) === 'hanging', w + ': ' + it.n + ' not before, hanging after');
    ok(await p.evaluate(([n]) => window.__nr.stateAt(n, 330), [it.n]) === 'hanging', w + ': ' + it.n + ' still hangs at the end');
    ok(!!paperIt && Math.abs(paperIt.x - it.x) < 0.6, w + ': ' + it.n + ' hangs over the place where the paper of its word is laid');
  }
  // when the first light is lowered and the visitor has let go, the record slows and the head turns to it
  {
    const g0 = its.find((i) => i.n === 'rule-W1');
    await p.waitForTimeout(3300);   // a visitor who has let go for three seconds
    await p.evaluate((x) => { window.__nr.close(); window.__nr.set(x); window.__nr.play(true); }, g0.appear - 0.3);
    await p.waitForTimeout(1400);
    const v = await p.evaluate(() => window.__nr.visiting());
    await p.evaluate(() => window.__nr.play(false));
    ok(!!v && Math.abs(v.z - g0.z) < 1e-6 && Math.abs(v.x - g0.x) < 1e-6, w + ': the visitor is turned to the first light as it is lowered');
  }
  ok(await p.evaluate((n) => { window.__nr.set(200); return window.__nr.select(n); }, 'rule-W1'), w + ': the first light can be opened');
  await p.waitForTimeout(250);
  const gp = await p.locator('#panel').innerText();
  ok(gp.includes('(around)') && gp.includes(fmtL(R.lights[0].pub_research)) && gp.includes('research reactor'), w + ': the first light\'s panel keeps "around" and gives the research reactors\' pace');
  ok(gp.includes('a model, not a record') && gp.includes(fmtL(R.lights[0].due)) && gp.includes(fmtL(R.lights[0].pub)) && gp.includes('training run'), w + ': its panel says it is a model, its days and its limit');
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
  // a panel
  // a panel: the oldest notification taken back, with who took it back and why
  ok(await p.evaluate((n) => { window.__nr.set(200); return window.__nr.select(n); }, oldest.n), w + ': the oldest retracted tag can be opened');
  await p.waitForTimeout(300);
  const ph = await p.locator('#panel').innerText();
  ok(ph.includes(String(oldest.n)) && ph.includes(oldest.ret.why.slice(0, 40)) && ph.includes(oldest.ret.by), w + ': its panel gives the retraction, by whom and why');
  await p.evaluate(() => window.__nr.close());
  await p.evaluate(() => { window.__nr.set(240.5); window.__nr.look(0.62, -0.42); window.__nr.walk(-20); });
  await p.waitForTimeout(700);
  if (shot) await p.locator('#stage').screenshot({ path: shot.replace('.png', w === 1100 ? '.png' : '-' + w + '.png') });
  ok(errs.length === 0, w + ': no page error ' + errs.join('; '));
  await p.close();
}
await b.close();
console.log(pass + ' checks passed' + (fails.length ? ', ' + fails.length + ' failed:\n  ' + fails.join('\n  ') : ''));
process.exit(fails.length ? 1 : 0);
