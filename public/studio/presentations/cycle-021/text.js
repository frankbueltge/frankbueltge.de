// WITHIN RANGE: the work's text, counted from data.js by the page itself (the check reads these numbers back).
(() => {
  'use strict';
  const D = window.WR, $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmt = (x) => (Math.round(x * 100) / 100).toFixed(2);
  const S2 = D.state2, S3 = D.state3;
  const short = (e) => esc(e.name.split(' (')[0]);
  // the names as they stand inside a sentence
  const IN = { REEF: 'the warm-water coral reefs', PFAT: 'land permafrost', GrIS: 'the Greenland Ice Sheet', WAIS: 'the West Antarctic Ice Sheet',
    SPG: 'the subpolar gyre', GLCR: 'mountain glaciers', WAM: 'the West African monsoon', EASB: 'the marine basins of East Antarctica',
    AMAZ: 'the Amazon rainforest', BORF: 'the boreal forest', AMOC: 'the Atlantic overturning', EAIS: 'non-marine East Antarctica' };
  const inName = (e) => IN[e.id || e] || esc((e.name || e).split(' (')[0]);
  const NAME = { W_20y: 'twenty years, 2006–2025 (NASA GISTEMP v4)', W_report: 'the reports’ own figure', W_2025_G: 'the year 2025 (NASA GISTEMP v4)',
    W_2025_E: 'the year 2025 (ERA5)', W_12m: 'twelve months to 30 November 2026 (ERA5)', W_day: 'the last day, ' + D.readings.find((r) => r.id === 'W_day').date + ' (ERA5' + (D.readings.find((r) => r.id === 'W_day').status === 'PRELIMINARY' ? ', preliminary' : '') + ')' };
  const inside = (e, h) => h > e.min && h < e.max, past = (e, h) => h >= e.max, pastC = (e, h) => h >= e.central;
  const rows = [...D.readings].sort((a, b) => a.value - b.value).map((r) => {
    const h = r.value, I = D.elements.filter((e) => inside(e, h)), P = D.elements.filter((e) => past(e, h)), C = D.elements.filter((e) => pastC(e, h));
    return { r, I, P, C };
  });
  $('#atreadings tbody').innerHTML = rows.map(({ r, I, P, C }) =>
    `<tr data-r="${r.id}"><td>${NAME[r.id]}</td><td data-k="v">${fmt(r.value)}</td><td data-k="inside">${I.length}</td><td data-k="past">${P.length}${P.length ? ' (' + P.map(short).join(', ') + ')' : ''}</td><td data-k="central">${C.length}</td></tr>`).join('');
  const lo = rows[0], hi = rows[rows.length - 1], rep = rows.find((x) => x.r.id === 'W_report'), m12 = rows.find((x) => x.r.id === 'W_12m');
  const settledNone = !D.elements.some((e) => rows.every(({ r }) => past(e, r.value)));
  const onFloor = D.elements.filter((e) => Math.abs(e.min - rep.r.value) < 1e-9);
  $('#readsum').innerHTML = `At the lowest reading (${fmt(lo.r.value)} °C) you stand inside <span data-k="lo-in">${lo.I.length}</span> ranges and past the top of <span data-k="lo-past">${lo.P.length}</span>. At the reports’ own ${fmt(rep.r.value)} °C, inside <span data-k="rep-in">${rep.I.length}</span>, past <span data-k="rep-past">${rep.P.length}</span>${onFloor.length ? `; at exactly that height the ranges of ${onFloor.map(inName).join(' and ')} begin, so with them it is <span data-k="rep-in-floor">${rep.I.length + onFloor.length}</span> (the Field’s check counts it both ways)` : ''}. At twelve months to November 2026 (${fmt(m12.r.value)} °C), past the top of the reefs’ range and inside <span data-k="m12-in">${m12.I.length}</span> others. On the last day of the record (${fmt(hi.r.value)} °C), inside <span data-k="hi-in">${hi.I.length}</span>. Held to the line where the reports place it, the central estimates passed run <span data-k="c-seq">${rows.map(({ C }) => C.length).join(', ')}</span> from the lowest reading to the highest. ${settledNone ? 'No element is past the top of its range on every reading.' : ''}`;

  // the twelve: each number in force where it is printed, as the Field's check reconciled it, and what each rests on
  const KW = { model: 'models', paleo: 'past climates', 'paleo+model': 'past climates with models', obs: 'an observed record', assessment: 'earlier assessments', unstated: 'a kind the line does not state' };
  const kindOf = (k) => (/^other: mixed/.test(k) ? 'paleo+model' : k);
  const BW = { min: 'the lower bound', max: 'the upper bound', central: 'the central estimate' };
  const sup3 = S3.lenses.filter((x) => !x.later);
  const linesOf = (id) => { const m = new Map(); for (const x of sup3) if (x.el === id) m.set(x.line, kindOf(x.kind)); return [...m.values()]; };
  const SW = { defined: 'the defined change', part: 'a part of it', other: 'another change or a sign of it', no: 'that it does not happen', none: 'no change' };
  const rests = (e) => {
    const c = {}; for (const k of linesOf(e.id)) c[k] = (c[k] || 0) + 1;
    const ks = Object.entries(c).sort((a, b) => b[1] - a[1]);
    const se = S3.per[e.id].sense, tot = Object.values(se).reduce((a, b) => a + b, 0);
    return ks.map(([k, n]) => (k === 'obs' ? '<b>' : '') + `${n} from ${KW[k] || esc(k)}` + (k === 'obs' ? '</b>' : '')).join(', ')
      + `<br><span class="small">its <span data-k="sense-n">${tot}</span> numbers date: ${['defined', 'part', 'other', 'no', 'none'].filter((k) => se[k]).map((k) => `${se[k]} ${SW[k]}`).join(', ')}</span>`;
  };
  $('#twelve tbody').innerHTML = [...D.elements].sort((a, b) => a.min - b.min || a.central - b.central).map((e) => {
    const mv = S3.moved.filter((m) => m.el === e.id);
    const corr = mv.length ? `<br><span class="small corr">corrected, 17 December 2026: ${mv.map((m) => `${BW[m.what]} <s>${fmt(m.first)}</s> ${fmt(m.check)}`).join('; ')}</span>` : '';
    return `<tr data-e="${e.id}"><td>${esc(e.name)}</td><td><span data-k="range">${fmt(e.min)}–${fmt(e.max)}</span>, <span data-k="central">${fmt(e.central)}</span>${corr}<br><span class="small">printed: ${['central', 'min', 'max'].map((k) => esc(String(e.printed[k]).replace(/^from_source/, 'AM22'))).join(' · ')}</span></td><td>${rests(e)}</td></tr>`;
  }).join('');
  const cols = S3.cols, colEl = [...new Set(cols.map((t) => t.el))], signs = cols.filter((t) => t.observes === 'sign'), nos = cols.filter((t) => t.observes === 'no');
  const setBy = cols.filter((t) => t.sets === 'sets');
  const elName = (id) => inName(id);
  $('#obsline').innerHTML = `An observed record stands among the lines behind <span data-k="col-els">${colEl.length}</span> of the 12 thresholds (${colEl.map(elName).join(', ')}): <span data-k="cols">${cols.length}</span> lines, <span data-k="col-sign">${signs.length}</span> observing a sign of the change and <span data-k="col-no">${nos.length}</span> observing that it is not happening (${[...new Set(nos.map((t) => t.el))].map(elName).join(', ')}). ${(() => { const k = cols.filter((t) => t.observes === 'change').length; return `<span data-k="col-change">${k === 0 ? 'None' : k}</span> ${k === 1 ? 'observes' : 'observe'} the defined change itself.`; })()} An observation sets a number for <span data-k="col-sets">${setBy.length}</span>: ${setBy.map((t) => `${BW[t.ties[0]]} of ${elName(t.el)}`).join(' and ')}, both by a sign. Widest range: <span data-k="widest">${esc((() => { const w = [...D.elements].sort((a, b) => (b.max - b.min) - (a.max - a.min))[0]; return w.name + ', ' + fmt(w.max - w.min); })())}</span> °C; narrowest: <span data-k="narrowest">${esc((() => { const w = [...D.elements].sort((a, b) => (a.max - a.min) - (b.max - b.min))[0]; return w.name + ', ' + fmt(w.max - w.min); })())}</span> °C.`;
  // the state-1 claim, corrected on 5 December, kept struck through
  const obs = D.elements.filter((e) => e.basis.obs === 'yes'), model = D.elements.filter((e) => e.basis.model === 'yes'), paleo = D.elements.filter((e) => e.basis.paleo === 'yes');
  const obsIn = D.elements.filter((e) => S2.per[e.id].obs_places.length), obsC = D.elements.filter((e) => S2.per[e.id].obs_places.includes('central'));
  $('#correction').innerHTML = `<b>Corrected, 5 December 2026.</b> State 1 said here that <s><span data-k="obs">${obs.length}</span> of 12 thresholds rest on a record of the element itself</s>, counted by the Field from the main texts (<span data-k="model">${model.length}</span> on models, <span data-k="paleo">${paleo.length}</span> also on past climates). The Field then read the supplement: an observed record was among the lines behind <span data-k="obs-in">${obsIn.length}</span> of the 12, setting a central estimate for <span data-k="obs-c">${obsC.length}</span>, the reefs’. <b>Corrected again, 17 December 2026:</b> on the full source an observed record stands behind the seven named above, and what the reefs’ observation sees is a sign, not the change: the 2022 supplement defines the reefs’ change as a 90 % loss of low-latitude reefs, and counts the recurrence of mass bleaching as a threshold on the way to it.`;

  // the calls, as the Field's check reconciled them
  const calls = D.calls, crossing = calls.filter((c) => c.call !== 'no');
  const n = (f) => crossing.filter(f).length;
  const pastCalls = calls.filter((c) => c.past);
  $('#callsum').innerHTML = `Of the <span data-k="calls">${calls.length}</span> passages the Field found (<s><span data-k="calls1">${D.counts1.calls}</span></s> before its check), <span data-k="crossing">${crossing.length}</span> call an element crossed (<span data-k="crossed">${calls.filter((c) => c.call === 'crossed').length}</span>) or possibly crossed (<span data-k="maybe">${calls.filter((c) => c.call === 'maybe').length}</span>), and <span data-k="notyet">${calls.length - crossing.length}</span> say not yet. Of the ${crossing.length}: <span data-k="on-range">${n((c) => c.grounds.range === 'yes')}</span> rest on the warming set against a range, <span data-k="on-state">${n((c) => c.grounds.state === 'yes')}</span> on a change seen in the element (each tied to the ground by a thread), <span data-k="on-ews">${n((c) => c.grounds.ews === 'yes')}</span> on an early-warning signal, <span data-k="on-model">${n((c) => c.grounds.model === 'yes')}</span> on a model, and <span data-k="no-ground">${n((c) => Object.values(c.grounds).every((v) => v === 'no'))}</span> name no ground at all (their lights are dim). <span data-k="r25">${calls.filter((c) => c.doc === 'R25').length}</span> stand in the report of ${new Date(D.docs.R25.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}, <span data-k="b26">${calls.filter((c) => c.doc === 'B26').length}</span> in the briefing. Both read the warming as about 1.4 °C, so all but <span data-k="pastcalls">${pastCalls.length}</span> hang at 1.4 km. ${pastCalls.map((c) => `${c.id} places a crossing in the fourteenth century, the subpolar gyre’s into the Little Ice Age: it names no warming and lies on the plain as an ember.`).join(' ')} Grounds as the Field’s check reconciled them, a first coding and a blind second.`;
  const gr = (g) => { const xs = []; if (g.range === 'yes') xs.push('the warming set against the range'); if (g.state === 'yes') xs.push('a change seen in the element'); if (g.model === 'yes') xs.push('a model'); if (g.ews === 'yes') xs.push('an early-warning signal'); return xs.length ? 'on ' + xs.join(' and ') : 'on no ground it names'; };
  const word = { crossed: 'crossed', maybe: 'possibly crossed', no: 'not yet crossed' };
  $('#calllist').innerHTML = calls.map((c) => `<li data-c="${c.id}"><q>${esc(c.quote)}</q><span class="src">${c.id} · ${esc(D.docs[c.doc].cite)}${c.pages.length ? ', p. ' + c.pages.join(', ') : ''} · ${word[c.call] || c.call}${c.elements.length ? ': ' + c.elements.map((id) => esc((D.elements.find((e) => e.id === id) || { name: id }).name)).join(', ') : ', no element named'} · ${gr(c.grounds)}${c.past ? ' · in the past: on the plain' : ''}</span></li>`).join('');
  $('#callcount').textContent = calls.length;

  // what each range rests on, counted from the lines, as the Field's check reconciled them
  const outside = (e) => sup3.filter((x) => x.el === e.id && (x.value < e.min - 1e-9 || x.value > e.max + 1e-9));
  const W = { narrower: 'narrower', coincide: 'coincides', wider: 'wider', mixed: 'mixed', 'too few': 'too few' };
  $('#restson tbody').innerHTML = [...D.elements].sort((a, b) => a.min - b.min || a.central - b.central).map((e) => {
    const pe = S3.per[e.id], ls = sup3.filter((x) => x.el === e.id), o = outside(e), lo2 = o.filter((x) => x.value < e.min).length, hi2 = o.length - lo2;
    const cs = cols.filter((t) => t.el === e.id), cw = cs.length ? cs.map((t) => t.observes === 'no' ? 'no' : 'sign').join(', ') : '';
    return `<tr data-e="${e.id}"><td>${esc(e.name)}</td><td data-k="est">${pe.estimates}</td><td data-k="cl">${pe.clauses}</td><td data-k="num">${ls.length}</td><td data-k="span">${fmt(pe.low)}–${fmt(pe.high)}</td><td><span data-k="out">${o.length}</span>${o.length ? ` (${lo2} below, ${hi2} above)` : ''}</td><td data-k="w1">${W[pe.w1]}</td><td data-k="w3a">${W[pe.w3a]}</td><td><span data-k="tied">${cs.length}</span>${cw ? ` (${cw})` : ''}</td></tr>`;
  }).join('');
  const T = S3.totals, outAll = D.elements.reduce((k, e) => k + outside(e).length, 0);
  const cnt = (way, k) => D.elements.filter((e) => S3.per[e.id][way] === k);
  const sup2 = S2.lenses.filter((x) => !x.later);
  const sense = T.sense;
  $('#restsum').innerHTML = `Behind the twelve ranges stand <span data-k="t-est">${D.elements.reduce((k, e) => k + S3.per[e.id].estimates, 0)}</span> estimates (state 2: <s>${S2.totals.estimates}</s>) in <span data-k="t-cl">${D.elements.reduce((k, e) => k + S3.per[e.id].clauses, 0)}</span> lines that give a number (<s>${S2.totals.clauses}</s>), <span data-k="t-num">${sup3.length}</span> numbers in all (<s>${sup2.length}</s>), and <span data-k="t-later">${S3.lenses.length - sup3.length}</span> later lines that moved or restated a bound. Against the supplement’s own definition of each element’s change, the numbers date: <span data-k="s-defined">${sense.defined || 0}</span> the defined change, <span data-k="s-part">${sense.part || 0}</span> a part of it, <span data-k="s-other">${sense.other || 0}</span> another change or a sign of it, <span data-k="s-no">${sense.no || 0}</span> that it does not happen. <span data-k="t-out">${outAll}</span> of the ${sup3.length} lie outside the range the sky draws. Against all its numbers, the 2022 range is narrower for <span data-k="c-narrower">${cnt('w1', 'narrower').length}</span> elements, coincides for <span data-k="c-coincide">${cnt('w1', 'coincide').length}</span> and is wider for <span data-k="c-wider">${cnt('w1', 'wider').length}</span>. Against only the numbers that date the defined change, it is narrower for <span data-k="d-narrower">${cnt('w3a', 'narrower').length}</span> (${cnt('w3a', 'narrower').map(inName).join(' and ')}), wider for <span data-k="d-wider">${cnt('w3a', 'wider').length}</span>, coincides for <span data-k="d-coincide">${cnt('w3a', 'coincide').length}</span>, is mixed for <span data-k="d-mixed">${cnt('w3a', 'mixed').length}</span>, and <span data-k="d-few">${cnt('w3a', 'too few').length}</span> have fewer than two such numbers. <span data-k="t-ties">${cols.length}</span> observed lines stand as columns, and none reaches higher than <span data-k="t-toptie">${fmt(Math.max(...cols.map((t) => t.top)))}</span> °C. The Field’s first coding and a blind second agree on <span data-k="agree">${T.agreement.agree}</span> of <span data-k="cells">${T.agreement.n}</span> cells (κ ${T.agreement.kappa.toFixed(2)}); its conductor read every difference again against the text. The supplement’s own database (Data S1) was refused to the Field’s machine, so the list is its text.`;
  // the check, 17 December 2026: its figures, counted here like every other
  const fill = (k, v) => { for (const el of document.querySelectorAll(`[data-k="${k}"]`)) el.textContent = v; };
  fill('chk-calls', calls.length); fill('chk-calls2', calls.length); fill('chk-crossing', crossing.length); fill('chk-not', calls.length - crossing.length);
  fill('chk-narrower', cnt('w3a', 'narrower').length); fill('chk-top', fmt(Math.max(...cols.map((t) => t.top))));

  // the present, eight times (state 4): the report's statements of the warming already reached (the Field's reading 106)
  if (D.present) {
    const P = D.present.statements, cred = P.filter((x) => x.credited), creds = new Set(cred.map((x) => x.credited + '|' + x.period));
    const names = new Set(cred.map((x) => x.credited)), vw = (x) => (x.above ? 'more than ' : x.about ? 'about ' : '') + (x.hi > x.lo ? fmt(x.lo) + '–' + fmt(x.hi) : fmt(x.lo)) + ' °C';
    const near = cred.filter((x) => x.lo <= 1.4 && x.hi >= 1.4 && !x.above);
    $('#presum').innerHTML = `The calls hang at 1.4, the warming both documents read as now. The report itself states the warming already reached in <span data-k="pres-n">${P.length}</span> passages, from <span data-k="pres-lo">${fmt(Math.min(...P.map((x) => x.lo)))}</span> to more than <span data-k="pres-hi">${fmt(Math.max(...P.map((x) => x.hi)))}</span> °C. <span data-k="pres-none">${P.length - cred.length}</span> credit no source; the other ${cred.length} credit it in <span data-k="pres-ways">${creds.size}</span> ways, <span data-k="pres-names">${names.size}</span> sources each named for a period: a thirty-year average, the present, a single year. <span data-k="pres-single">${P.filter((x) => /single year/.test(x.period)).length}</span> speak of a single year, and of these <span data-k="pres-above">${P.filter((x) => x.above).length}</span> say 2024 exceeded 1.5. <span data-k="pres-near">${new Set(near.map((x) => x.credited + '|' + x.period)).size}</span> of those ways stand behind a figure of about 1.4, the one the reefs’ calls are read against. In the sky each passage is a ring at the height it states.`;
    $('#prelist').innerHTML = [...P].sort((a, b) => a.page - b.page).map((x) => `<li data-p="${x.id}"><q>${esc(x.quote)}</q><span class="src">${x.id} · the Global Tipping Points Report 2025, p. ${x.page} · <span data-k="pv">${vw(x)}</span>, of ${x.period === 'current' ? 'the present' : esc(x.period)} · ${x.credited ? 'credited to ' + esc(x.credited) : '<b>credits no source</b>'}</span></li>`).join('');
    fill('pres-n2', P.length); fill('pres-agree', D.present.agreement);
  }
  $('#eraline').innerHTML = `The record as built: ${esc(D.era5.start)} to ${esc(D.era5.last)} (${D.era5.days.toLocaleString('en-GB')} days; the last ${D.era5.last_status === 'PRELIMINARY' ? 'preliminary' : 'final'}), sha256 <code>${esc(D.era5.sha256.slice(0, 12))}…</code>.`;
})();
