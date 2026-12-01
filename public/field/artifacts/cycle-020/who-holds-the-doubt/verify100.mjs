// Check 100 -- read every figure of state 3 from the rendered page at two widths and recount it, independently of
// agree100.py, nrc100.py and build100.py: the agreement from codes98.json, scope99.json and the three readers' files
// under the rules of CODEBOOK100.md; the reconciled codes from recon100.json; the model of study 99 run again from the
// Atelier's doubt.json (fetched at its pinned commit and checked against the hash in results99.json); the retractions
// from nrc100.json and nrc99.json; the quotes from quotes100.json. Also compares the recount with results100.json.
// Usage: node verify100.mjs [--shot]   (needs playwright and the network; reads index.html from this folder;
// --shot writes process/3.png, 1100 px wide, full page)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const J = f => JSON.parse(readFileSync(join(here, f), 'utf8'));
const RES = J('results100.json'), R99 = J('results99.json'), C98 = J('codes98.json'), SC = J('scope99.json'), REC = J('recon100.json');
const BL = ['blind100-R1.json', 'blind100-R2.json', 'blind100-R3.json'].map(J);
const DOM = ['AV-EU', 'AV-US', 'MED-EU', 'MED-US', 'NUC-US', 'NUC-FR', 'FIN-EU', 'FIN-US'], AI = ['EU4', 'COP3', 'CA4', 'CA5'], IDS = [...DOM, ...AI];
const DOMAIN = { AV: 'aviation', MED: 'medicines', NUC: 'nuclear power', FIN: 'finance' };
const VARS = ['trigger', 'residual', 'list_set_by', 'say_before', 'doubt_rule', 'clock_start', 'sanction', 'public', 'asked_visible', 'scope'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmt = s => { const [, m, d] = s.split('-').map(Number); return d + ' ' + MON[m - 1]; };
const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const out = h => h ? 'held' : 'failed';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

// ---- the agreement (CODEBOOK100 part A: values compared as coded, doubt marks set aside)
function norm(v, val, trig) {
  const x = typeof val === 'string' ? val.trim().toLowerCase() : val;
  if ((v === 'residual' || v === 'list_set_by') && trig === 'open') return '—';
  if (v === 'clock_start') return (x === 'not said' || x === '' || x == null) ? 'none' : x;
  if (v === 'sanction' && (x === 'none' || x === 'none found')) return 'none found';
  return x;
}
function kappa(pairs) {
  const n = pairs.length, agree = pairs.filter(([a, b]) => a === b).length, po = agree / n;
  const ca = {}, cb = {};
  for (const [a, b] of pairs) { ca[a] = (ca[a] || 0) + 1; cb[b] = (cb[b] || 0) + 1; }
  const pe = [...new Set([...Object.keys(ca), ...Object.keys(cb)])].reduce((s, k) => s + (ca[k] || 0) * (cb[k] || 0), 0) / (n * n);
  return { n, agree, kappa: pe === 1 ? null : (po - pe) / (1 - pe) };
}
const S99 = Object.fromEntries(SC.rows.map(r => [r.id, r])), F98 = Object.fromEntries(C98.rows.map(r => [r.id, r]));
const first = {}, blind = {}, readerOf = {};
for (const id of IDS) {
  const c = F98[id].codes, t = c.trigger.v, row = {};
  for (const v of VARS) if (v !== 'clock_start' && v !== 'scope') row[v] = norm(v, c[v].v, t);
  row.clock_start = norm('clock_start', c.clock.start, t); row.scope = S99[id].scope; row.hours = c.clock.hours;
  first[id] = row;
}
for (const d of BL) for (const r of d.duties) {
  const c = r.codes, t = (c.trigger.v || '').toLowerCase(), row = {};
  for (const v of VARS) if (v !== 'clock_start' && v in c) row[v] = norm(v, c[v].v, t);
  row.clock_start = norm('clock_start', c.clock.start, t); row.hours = c.clock.hours;
  blind[r.id] = row; readerOf[r.id] = d.reader;
}
ok(IDS.every(i => blind[i]) && Object.keys(blind).length === 12, 'every duty read blind exactly once');
const pooled = [], per = Object.fromEntries(VARS.map(v => [v, []]));
for (const i of IDS) for (const v of VARS) { pooled.push([first[i][v], blind[i][v]]); per[v].push([first[i][v], blind[i][v]]); }
const KP = kappa(pooled), KD = kappa(DOM.flatMap(i => VARS.map(v => [first[i][v], blind[i][v]]))), KA = kappa(AI.flatMap(i => VARS.map(v => [first[i][v], blind[i][v]])));
const hoursSame = IDS.filter(i => { const a = first[i].hours, b = blind[i].hours; return (a == null && b == null) || (a != null && b != null && +a === +b); }).length;
// part B: the eleven conditions, the conductor against the third reader
const EVC = Object.fromEntries(J('evidence100-conductor.json').evidence.map(e => [e.id, e.v]));
const EVR = Object.fromEntries(BL[2].evidence.map(e => [e.id, e.v]));
const evKeys = Object.keys(EVC).sort();
ok(String(evKeys) === String(Object.keys(EVR).sort()), 'the conductor and the third reader coded the same conditions');
const KE = kappa(evKeys.map(k => [EVC[k], EVR[k]]));

// ---- the reconciled codes
const fin = {};
for (const id of IDS) {
  const c = F98[id].codes;
  fin[id] = { doubt_rule: c.doubt_rule.v, doubt_on: c.doubt_rule.doubt_on || null, hours: c.clock.hours,
    clock_start: c.clock.start === 'not said' ? 'none' : c.clock.start, sanction: c.sanction.v, public: c.public.v,
    asked_visible: c.asked_visible.v, scope: S99[id].scope, trigger: c.trigger.v, residual: c.residual.v, list_set_by: c.list_set_by.v,
    say_before: c.say_before.v };
}
let moved = 0;
for (const d of REC.domain_and_ai) {
  if (d.var === 'hours') continue;
  const was = fin[d.id][d.var];
  if (d.final !== was) { moved++; fin[d.id][d.var] = d.final; if (d.var === 'doubt_rule' && d.final === 'no') fin[d.id].doubt_on = null; }
  ok(d.moved === (d.final !== was), `recon ${d.id} ${d.var}: the flag 'moved' says what the ruling does`);
  ok(d.blind === blind[d.id][d.var] || d.blind == null || norm(d.var, d.blind, (blind[d.id].trigger)) === blind[d.id][d.var],
    `recon ${d.id} ${d.var}: the reader's value is the one in the reader's file`);
}
// every disagreement of the agreement table has a ruling
for (const i of IDS) for (const v of VARS) if (first[i][v] !== blind[i][v])
  ok(REC.domain_and_ai.some(d => d.id === i && d.var === v), `a ruling for the disagreement ${i} ${v}`);
for (const k of ['research', 'file_before']) for (const d of REC.new_cells[k]) {
  fin[d.id][k] = d.final; fin[d.id][k + '_doubt'] = d.doubt || null;
  if (k === 'file_before') fin[d.id].opened_by = d.opened_by || null;
}
ok(IDS.every(i => fin[i].research && fin[i].file_before), 'both new cells ruled for all twelve duties');
const EV = { ...EVC }; for (const e of REC.evidence) EV[e.id] = e.final;
for (const k of evKeys) if (EVC[k] !== EVR[k]) ok(REC.evidence.some(e => e.id === k), `a ruling for the condition ${k}`);

// the research permits' duties, read from the readers' files with the conductor's corrections
const BD = Object.fromEntries(BL.flatMap(d => d.duties.map(r => [r.id, r])));
const RD = {};
for (const i of DOM) {
  const rd = BD[i].research_duty;
  if (!rd) { RD[i] = null; continue; }
  if (rd.v === 'none found') { RD[i] = { v: 'none found' }; continue; }
  const c = { scope: rd.scope.v, doubt_rule: rd.doubt_rule.v, doubt_on: rd.doubt_rule.doubt_on || null, hours: rd.clock.hours,
    clock_start: rd.clock.start, public: rd.public.v, research: 'yes' };
  const r = (REC.research_duties || {})[i] || {};
  if ('hours' in r) { c.hours = r.hours; c.clock_start = r.start; }
  RD[i] = c;
}

// ---- predictions
const resYes = DOM.filter(i => fin[i].research === 'yes');
const sep = new Set(DOM.filter(i => RD[i] && RD[i].v !== 'none found' && RD[i].scope === 'public act' && RD[i].hours != null).map(i => DOMAIN[i.split('-')[0]]));
const fbPub = DOM.filter(i => fin[i].file_before === 'yes' && fin[i].opened_by === 'public act');
const aiPub = AI.filter(i => fin[i].file_before === 'yes' && fin[i].opened_by === 'public act');
const fbPubF = fbPub.filter(i => !fin[i].file_before_doubt);
const aiPubF = [...aiPub, ...AI.filter(i => fin[i].file_before_doubt && fin[i].file_before === 'yes' && !aiPub.includes(i))];
const p176 = KP.kappa >= 0.6, p177 = resYes.length <= 2 && sep.size >= 3, p178 = fbPub.length >= 6 && aiPub.length === 0;

// ---- the model of study 99, run again (CODEBOOK100 part C)
const URL_DOUBT = R99.doubt_json.url;
const raw = Buffer.from(await (await fetch(URL_DOUBT)).arrayBuffer());
ok(createHash('sha256').update(raw).digest('hex') === R99.doubt_json.sha256, 'doubt.json: the pinned file has the hash recorded in results99.json');
const A = JSON.parse(raw.toString('utf8'));
const conds = Object.fromEntries(A.conditions.map(c => [c.id, c]));
const cells = A.cells.filter(c => c.code === 'in doubt');
const HARM = '2026-07-08';
const TERM = { serious: 'kind', catastrophic: 'kind', deceive: 'kind', evaluation: 'kind', suspect: 'cause', scope_eu: 'scope', frontier: 'scope' };
const LAG = Object.fromEntries(Object.entries(R99.nrc.posting_lag_by_kind).map(([k, v]) => [k, v.median]));
function run(id, reading) {
  let d = fin[id], kind = id === 'NUC-US' ? 'Power Reactor' : null;
  if (reading === 'research') { if (!RD[id] || RD[id].v === 'none found') return null; d = RD[id]; kind = id === 'NUC-US' ? 'Part 21' : null; }
  const on = d.doubt_rule === 'yes' ? d.doubt_on : null;
  const cs = cells.map(cell => {
    const owed = cell.conditions.every(k => {
      const c = conds[k], cl = TERM[c.term];
      if (!cl) throw new Error('a term without a class: ' + c.term);
      const inside = ['public act', 'role'].includes(d.scope);
      if (cl === 'scope') return reading === 'domain' ? inside && d.research === 'yes' : reading === 'research' ? inside : false;
      if (EV[k] === 'silent') return c.term === 'evaluation'; // an exclusion nothing engages is met; any other silent condition is not
      if (cl === 'kind') return on === 'reportability';
      return on === 'reportability' || on === 'cause';
    });
    const due = owed && d.clock_start !== 'determination' && d.hours != null ? addDays(A.words[cell.word].date, Math.ceil(d.hours / 24)) : null;
    return { owed, due, before: !!due && due < HARM, noclock: owed && !due };
  });
  const dues = cs.filter(c => c.due).map(c => c.due).sort(), firstDue = dues[0] || null;
  const pub = firstDue && d.public === 'single' && kind && LAG[kind] != null ? addDays(firstDue, Math.ceil(LAG[kind])) : null;
  return { cells: cs, owed: cs.filter(c => c.owed).length, before: cs.filter(c => c.before).length, noclock: cs.filter(c => c.noclock).length, first: firstDue, pub };
}
const T = {};
for (const id of DOM) for (const r of ['texts', 'domain', 'research']) T[id + '|' + r] = run(id, r);
const tt = (id, r) => T[id + '|' + r];
const owing = r => DOM.filter(i => tt(i, r) && tt(i, r).owed > 0), beforeIds = r => DOM.filter(i => tt(i, r) && tt(i, r).before > 0);
const pubBefore = Object.values(T).filter(t => t && t.pub && t.pub < HARM).length;

// ---- the retractions read again
const N = J('nrc100.json'), N99 = J('nrc99.json');
const mk = N.rows.filter(r => r.by_marker), txt = N.rows.filter(r => !r.by_marker && r.in_text_only.length);
const reports = txt.filter(r => N.read[String(r.n)] && N.read[String(r.n)].what === 'report');
ok(txt.every(r => N.read[String(r.n)]), 'every update the text rule finds has been read');
const full = mk.filter(r => !r.by_marker.partial).length + reports.filter(r => !N.read[String(r.n)].partial).length;
const part = mk.filter(r => r.by_marker.partial).length + reports.filter(r => N.read[String(r.n)].partial).length;
const n99 = Object.fromEntries(N99.rows.filter(r => r.retracted).map(r => [r.n, r.retracted]));
ok(mk.length === Object.keys(n99).length && mk.every(r => n99[r.n] === (r.by_marker.partial ? 'partial' : 'full')), 'the marker rule finds what study 99 found');
ok(reports.length === 1 && reports[0].n === 58211 && !n99[58211], 'the one retraction stated only in the text is 58211, which study 99 missed');
ok(N.pages_read === N.pages && !N.missing.length, 'every page of the log read again');

// ---- the quotes
const Q = J('quotes100.json');
ok(Q.items.every(i => i.found && i.words <= 40), 'every passage found and at most 40 words');
ok(Q.hash_mismatch === 0, 'every saved text has the hash its reader recorded');
const nTexts = BL.reduce((s, d) => s + d.texts.length, 0);

const k2 = x => x.toFixed(2);
const E = {
  's3.agree': KP.agree, 's3.n': KP.n, 's3.kappa': k2(KP.kappa), 's3.kappa_dom': k2(KD.kappa), 's3.kappa_ai': k2(KA.kappa),
  's3.hours_same': hoursSame, 's3.moved': moved,
  's3.texts': nTexts, 's3.q_n': Q.items.length, 's3.q_found': Q.items.filter(i => i.found).length, 's3.q_extract': Q.items.filter(i => !i.byte_checkable).length,
  's3.research_yes': resYes.length, 's3.research_no': DOM.filter(i => fin[i].research === 'no').length,
  's3.research_ns': DOM.filter(i => fin[i].research === 'not said').length, 's3.research_sep': sep.size,
  's3.ai_research_yes': AI.filter(i => fin[i].research === 'yes').length,
  's3.file_pub': fbPub.length, 's3.ai_file_rep': AI.filter(i => fin[i].file_before === 'yes' && fin[i].opened_by === 'reporter').length,
  's3.ev_n': KE.n, 's3.ev_agree': KE.agree, 's3.ev_kappa': k2(KE.kappa), 's3.ev_silent': Object.values(EV).filter(v => v === 'silent').length,
  's3.m_texts': owing('texts').length, 's3.m_domain': owing('domain').length,
  's3.m_domain_cells': DOM.reduce((s, i) => s + tt(i, 'domain').owed, 0), 's3.m_domain_before': beforeIds('domain').length,
  's3.av_before': tt('AV-EU', 'domain').before, 's3.av_first': fmt(tt('AV-EU', 'domain').first), 's3.av_days': days(tt('AV-EU', 'domain').first, HARM),
  's3.m_research': owing('research').length, 's3.nuc_cells': tt('NUC-US', 'research').owed, 's3.med_cells': tt('MED-EU', 'research').owed,
  's3.m_research_before': beforeIds('research').length, 's3.nuc_first': fmt(tt('NUC-US', 'research').first),
  's3.med_first': fmt(tt('MED-EU', 'research').first), 's3.nuc_pub': fmt(tt('NUC-US', 'research').pub),
  's3.nuc_days_eval': RD['NUC-US'].hours / 24, 's3.public_before': pubBefore,
  's3.rule_yes': DOM.filter(i => fin[i].doubt_rule === 'yes').length,
  's3.rule_trace': DOM.filter(i => fin[i].doubt_rule === 'yes' && fin[i].asked_visible === 'yes').length,
  's3.nrc_pages': N.pages, 's3.ret_total': full + part, 's3.ret_full': full, 's3.ret_partial': part,
  'P176.out': out(p176), 'P176.kappa': k2(KP.kappa), 'P176.agree': KP.agree,
  'P177.out': out(p177), 'P177.research_yes': resYes.length, 'P177.separate': sep.size,
  'P178.out': out(p178), 'P178.domain': fbPub.length, 'P178.ai': aiPub.length,
  'P178.flipped_domain': fbPubF.length, 'P178.flipped_ai': aiPubF.length, 'P178.flipped_out': out(fbPubF.length >= 6 && !aiPubF.length),
};
E['s3.held'] = ['P176.out', 'P177.out', 'P178.out'].filter(k => E[k] === 'held').length;

// ---- the recount against results100.json and agree100.json
const AG = J('agree100.json'), P = RES.predictions, NC = RES.new_cells;
const fromRes = {
  's3.agree': AG.pooled.agree, 's3.n': AG.pooled.n, 's3.kappa': k2(AG.pooled.kappa), 's3.kappa_dom': k2(AG.domain.kappa), 's3.kappa_ai': k2(AG.ai.kappa),
  's3.hours_same': AG.hours_same, 's3.moved': RES.moved.length, 's3.ev_n': AG.evidence.n, 's3.ev_agree': AG.evidence.agree,
  's3.ev_kappa': k2(AG.evidence.kappa), 's3.ev_silent': RES.evidence_counts.silent,
  's3.research_yes': NC.research_yes.length, 's3.research_no': NC.research_no.length, 's3.research_ns': NC.research_not_said.length,
  's3.ai_research_yes': NC.ai_research_yes.length, 's3.file_pub': NC.file_public_act.length, 's3.ai_file_rep': NC.ai_file_reporter.length,
  's3.research_sep': P.P177.separate_domains.length, 's3.m_texts': RES.transfer_summary.texts_owed_any.length,
  's3.m_domain': RES.transfer_summary.domain_owed_any.length, 's3.m_domain_before': RES.transfer_summary.domain_before_harm.length,
  's3.m_domain_cells': RES.transfer_summary.owed_cells.domain, 's3.m_research': RES.transfer_summary.research_owed_any.length,
  's3.m_research_before': RES.transfer_summary.research_before_harm.length, 's3.public_before': RES.transfer_summary.public_before_harm.length,
  's3.rule_yes': RES.state1.doubt_rule_yes, 's3.rule_trace': RES.order.rule_trace.length,
  's3.nrc_pages': RES.nrc100.pages, 's3.ret_total': RES.nrc100.retractions_total, 's3.ret_partial': RES.nrc100.partial_total,
  's3.q_n': Q.n, 's3.q_found': Q.found, 's3.q_extract': Q.not_byte_checkable,
  'P176.out': P.P176.out, 'P176.agree': P.P176.agree, 'P177.out': P.P177.out, 'P177.research_yes': P.P177.research_yes.length,
  'P178.out': P.P178.out, 'P178.domain': P.P178.domain.length, 'P178.ai': P.P178.ai.length,
  'P178.flipped_domain': P.P178.flipped_domain, 'P178.flipped_ai': P.P178.flipped_ai, 'P178.flipped_out': P.P178.flipped_out,
  's3.held': RES.predictions_held,
};
for (const k in fromRes) ok(String(fromRes[k]) === String(E[k]), `results100.json ${k}: ${fromRes[k]} vs recount ${E[k]}`);
for (const v of VARS) { const k = kappa(per[v]); ok(AG.per_var[v].agree === k.agree && AG.per_var[v].n === k.n, `agree100.json ${v}: ${AG.per_var[v].agree} vs recount ${k.agree}`); }
for (const id of DOM) for (const r of ['texts', 'domain', 'research']) {
  const x = RES.transfer[id][r], t = tt(id, r);
  if (!t) { ok(x.none === true, `results100.json transfer ${id} (${r}): nothing to read`); continue; }
  ok(x.owed === t.owed && x.before_harm === t.before && x.no_clock === t.noclock && (x.first_due || null) === t.first
    && ((x.public_first && x.public_first.day) || null) === t.pub, `results100.json transfer ${id} (${r}) agrees with the recount`);
}

// ---- the page
const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + join(here, 'index.html'));
  await page.waitForTimeout(400);
  const seen = (await page.$$eval('[data-k]', els => els.map(e => [e.dataset.k, e.textContent.trim()]))).filter(([k]) => /^(s3\.|P17[6-8]\.)/.test(k));
  const keys = new Set();
  for (const [k, v] of seen) { keys.add(k); ok(k in E, `${width}px: unknown key ${k}`); if (k in E) ok(String(E[k]) === v, `${width}px: ${k} shows ${v}, recount ${E[k]}`); }
  for (const k in E) ok(keys.has(k), `${width}px: key ${k} not on the page`);
  // the agreement table
  const ag = await page.$$eval('#agree3 td[data-agree]', t => t.map(c => [c.dataset.agree, c.textContent.trim()]));
  ok(ag.length === VARS.length && ag.every(([v, s]) => { const k = kappa(per[v]); return s === `${k.agree} of ${k.n}`; }), `${width}px: the agreement table as recounted`);
  // the rulings
  const nr = await page.$$eval('#rulings tbody tr', t => t.length);
  ok(nr === REC.domain_and_ai.length + REC.evidence.length, `${width}px: ${nr} rulings listed`);
  const corr = await page.$$eval('#rulings .flag', f => f.length);
  ok(corr === moved, `${width}px: ${corr} rulings marked corrected`);
  // who is inside, read again
  const ins = await page.$$eval('#inside3 tbody tr', t => t.map(r => [r.dataset.id, r.querySelector('[data-research]').dataset.research, r.querySelector('[data-file]').dataset.file]));
  ok(ins.length === 12 && ins.every(([id, r, f]) => fin[id].research === r && (fin[id].file_before === 'yes' ? fin[id].opened_by : 'none') === f), `${width}px: the research and file table as ruled`);
  await page.click('#inside3 tbody tr[data-id="NUC-US"]');
  const idet = await page.textContent('#idetail');
  ok(idet.includes('Reaches the research stage') && idet.includes('50.55(e)'), `${width}px: NUC-US detail names the research permit's duty`);
  // the model, three readings
  for (const r of ['texts', 'domain', 'research']) {
    await page.click(`[data-read3="${r}"]`);
    await page.waitForTimeout(100);
    const drawn = await page.$$eval('#take3 .trow', gs => gs.map(g => ({ ...g.dataset })));
    ok(drawn.length === DOM.length, `${width}px ${r}: ${drawn.length} rows drawn`);
    for (const id of DOM) {
      const g = drawn.find(d => d.id === id), t = tt(id, r);
      ok(g && g.owed === (t ? String(t.owed) : 'none') && g.before === (t ? String(t.before) : 'none'), `${width}px ${r}: row ${id} drawn as recounted`);
    }
    const all = DOM.map(i => tt(i, r)).filter(Boolean).flatMap(t => t.cells);
    const counts = await page.$$eval('#take3', ([s]) => ({ word: s.querySelectorAll('circle.word').length, owedw: s.querySelectorAll('circle.owedw').length,
      due: s.querySelectorAll('circle.due').length, late: s.querySelectorAll('circle.late').length, noclock: s.querySelectorAll('line.noclock').length,
      pub: s.querySelectorAll('path.pub').length }));
    ok(counts.word === all.length && counts.owedw === all.filter(c => c.owed).length && counts.due === all.filter(c => c.before).length
      && counts.late === all.filter(c => c.due && !c.before).length && counts.noclock === all.filter(c => c.noclock).length
      && counts.pub === DOM.filter(i => tt(i, r) && tt(i, r).pub).length, `${width}px ${r}: marks ${JSON.stringify(counts)}`);
  }
  await page.click('#take3 .trow[data-id="NUC-US"]');
  const tdet = await page.textContent('#t3detail');
  ok(tdet.includes('the first due ' + fmt(tt('NUC-US', 'research').first)) && tdet.includes('readable from ' + fmt(tt('NUC-US', 'research').pub)),
    `${width}px: NUC-US detail under the research reading shows its due day and the public's day`);
  const srows = await page.$$eval('#sources100 tbody tr', t => t.length);
  ok(srows === nTexts, `${width}px: ${srows} texts of the check listed`);
  ok(!errs.length, `${width}px: page errors ${errs.join(' | ')}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}px: page scrolls sideways (${sw})`);
  if (process.argv.includes('--shot') && width === 1100) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(here, 'process', '3.png'), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`verify100: ${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
