// WITHIN RANGE: the work's text, counted from data.js by the page itself (the check reads these numbers back).
(() => {
  'use strict';
  const D = window.WR, $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmt = (x) => (Math.round(x * 100) / 100).toFixed(2);
  const NAME = { W_20y: 'twenty years, 2006–2025 (NASA GISTEMP v4)', W_report: 'the reports’ own figure', W_2025_G: 'the year 2025 (NASA GISTEMP v4)',
    W_2025_E: 'the year 2025 (ERA5)', W_12m: 'twelve months to 30 November 2026 (ERA5)', W_day: 'the last day, ' + D.readings.find((r) => r.id === 'W_day').date + ' (ERA5' + (D.readings.find((r) => r.id === 'W_day').status === 'PRELIMINARY' ? ', preliminary' : '') + ')' };
  const inside = (e, h) => h > e.min && h < e.max, past = (e, h) => h >= e.max, pastC = (e, h) => h >= e.central;
  const rows = [...D.readings].sort((a, b) => a.value - b.value).map((r) => {
    const h = r.value, I = D.elements.filter((e) => inside(e, h)), P = D.elements.filter((e) => past(e, h)), C = D.elements.filter((e) => pastC(e, h));
    return { r, I, P, C };
  });
  $('#atreadings tbody').innerHTML = rows.map(({ r, I, P, C }) =>
    `<tr data-r="${r.id}"><td>${NAME[r.id]}</td><td data-k="v">${fmt(r.value)}</td><td data-k="inside">${I.length}</td><td data-k="past">${P.length}${P.length ? ' (' + P.map((e) => esc(e.name.split(' (')[0])).join(', ') + ')' : ''}</td><td data-k="central">${C.length}</td></tr>`).join('');
  const lo = rows[0], hi = rows[rows.length - 1], rep = rows.find((x) => x.r.id === 'W_report'), m12 = rows.find((x) => x.r.id === 'W_12m');
  const settledNone = !D.elements.some((e) => rows.every(({ r }) => past(e, r.value)));
  $('#readsum').innerHTML = `At the lowest reading (${fmt(lo.r.value)} °C) you stand inside <span data-k="lo-in">${lo.I.length}</span> ranges and past the top of <span data-k="lo-past">${lo.P.length}</span>. At the reports’ own ${fmt(rep.r.value)} °C, inside <span data-k="rep-in">${rep.I.length}</span>, past <span data-k="rep-past">${rep.P.length}</span>. At twelve months to November 2026 (${fmt(m12.r.value)} °C), past the top of the reefs’ range and inside <span data-k="m12-in">${m12.I.length}</span> others. On the last day of the record (${fmt(hi.r.value)} °C), inside <span data-k="hi-in">${hi.I.length}</span>. Held to the line, the central estimates passed run <span data-k="c-seq">${rows.map(({ C }) => C.length).join(', ')}</span> from the lowest reading to the highest. ${settledNone ? 'No element is past the top of its range on every reading.' : ''}`;
  const rests = (e) => {
    const b = e.basis, xs = [];
    if (b.obs === 'yes') xs.push('<b>a record of the element itself</b>');
    if (b.paleo === 'yes') xs.push('past climates');
    if (b.model === 'yes') xs.push('models');
    return (xs.length ? xs.join(', ') : 'nothing coded beyond expert judgement in what was read') + (e.basis_note ? `<br><span class="small">${esc(e.basis_note)}</span>` : '');
  };
  $('#twelve tbody').innerHTML = [...D.elements].sort((a, b) => a.min - b.min || a.central - b.central).map((e) =>
    `<tr data-e="${e.id}"><td>${esc(e.name)}</td><td><span data-k="range">${fmt(e.min)}–${fmt(e.max)}</span>, <span data-k="central">${fmt(e.central)}</span><br><span class="small">printed: ${['central', 'min', 'max'].map((k) => esc(String(e.printed[k]).replace(/^from_source/, 'AM22'))).join(' · ')}</span></td><td>${rests(e)}</td></tr>`).join('');
  const obs = D.elements.filter((e) => e.basis.obs === 'yes'), model = D.elements.filter((e) => e.basis.model === 'yes'), paleo = D.elements.filter((e) => e.basis.paleo === 'yes');
  $('#obsline').innerHTML = `<span data-k="obs">${obs.length}</span> of 12 thresholds rest on a record of the element itself (${obs.map((e) => esc(e.name)).join(', ')}); <span data-k="model">${model.length}</span> rest on models, <span data-k="paleo">${paleo.length}</span> also on past climates. Widest range: <span data-k="widest">${esc((() => { const w = [...D.elements].sort((a, b) => (b.max - b.min) - (a.max - a.min))[0]; return w.name + ', ' + fmt(w.max - w.min); })())}</span> °C; narrowest: <span data-k="narrowest">${esc((() => { const w = [...D.elements].sort((a, b) => (a.max - a.min) - (b.max - b.min))[0]; return w.name + ', ' + fmt(w.max - w.min); })())}</span> °C.`;
  const calls = D.calls, crossing = calls.filter((c) => c.call !== 'no');
  const n = (f) => crossing.filter(f).length;
  $('#callsum').innerHTML = `Of the <span data-k="calls">${calls.length}</span> passages the Field found, <span data-k="crossing">${crossing.length}</span> call an element crossed or possibly crossed and one says not yet. Of the ${crossing.length}: <span data-k="on-range">${n((c) => c.grounds.range === 'yes')}</span> rest on the warming set against a range, <span data-k="on-state">${n((c) => c.grounds.state === 'yes')}</span> on a change seen in the element (each tied to the ground by a thread), <span data-k="on-ews">${n((c) => c.grounds.ews === 'yes')}</span> on an early-warning signal, and <span data-k="no-ground">${n((c) => Object.values(c.grounds).every((v) => v === 'no'))}</span> name no ground at all (their lights are dim). <span data-k="r25">${calls.filter((c) => c.doc === 'R25').length}</span> stand in the report of ${esc(D.docs.R25.date)}, <span data-k="b26">${calls.filter((c) => c.doc === 'B26').length}</span> in the briefing; both read the warming as about 1.4 °C, so all of them hang at 1.4 km. Grounds as the Field coded them, one coder, first coding.`;
  const gr = (g) => { const xs = []; if (g.range === 'yes') xs.push('the warming set against the range'); if (g.state === 'yes') xs.push('a change seen in the element'); if (g.model === 'yes') xs.push('a model'); if (g.ews === 'yes') xs.push('an early-warning signal'); return xs.length ? 'on ' + xs.join(' and ') : 'on no ground it names'; };
  const word = { crossed: 'crossed', maybe: 'possibly crossed', no: 'not yet crossed' };
  $('#calllist').innerHTML = calls.map((c) => `<li data-c="${c.id}"><q>${esc(c.quote)}</q><span class="src">${c.id} · ${esc(D.docs[c.doc].cite)}${c.pages.length ? ', p. ' + c.pages.join(', ') : ''} · ${word[c.call] || c.call}${c.elements.length ? ': ' + c.elements.map((id) => esc((D.elements.find((e) => e.id === id) || { name: id }).name)).join(', ') : ', no element named'} · ${gr(c.grounds)}</span></li>`).join('');
  $('#eraline').innerHTML = `The record as built: ${esc(D.era5.start)} to ${esc(D.era5.last)} (${D.era5.days.toLocaleString('en-GB')} days; the last ${D.era5.last_status === 'PRELIMINARY' ? 'preliminary' : 'final'}), sha256 <code>${esc(D.era5.sha256.slice(0, 12))}…</code>.`;
})();
