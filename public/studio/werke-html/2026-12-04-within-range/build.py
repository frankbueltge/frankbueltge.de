#!/usr/bin/env python3
"""WITHIN RANGE: build the work's data (data.js) from its sources, and assert what it takes from them.

Sources, each fetched directly and checked:
  - ERA5 daily global 2 m temperature, Copernicus Climate Change Service, Climate Pulse
    (the anomaly against 1850-1900 is C3S's own estimate, column anom_1850_1900);
  - the Field's study 104, What a Threshold Rests On, state 1, at commit aab4dd4 (codes104.json, data104.json);
  - the Atelier's Already Behind Us, state 1, at commit 6687d86 (data/range.json, offered to this practice);
  - state 2 (5 December 2026): the Field's study 104, state 2, at commit 70736ae (codes104s2.json, results104s2.json:
    every line of the 2022 supplement behind each threshold, its kind, value and the bound it sets), and the Atelier's
    Already Behind Us, state 2, at commit 55fe142 (data/range.json: what each line's numbers date);
  - the Global Tipping Points Report: Cryosphere Briefing (November 2026), for the warming it reads as now;
  - state 3, the check (17 December 2026): the Field's check 105 of study 104, at commit 272ea38 (codes105.json,
    results105.json: four blind readers' second coding, reconciled; the twelve thresholds in force, the 41 passages,
    every line of the supplement with what it dates and, for an observed record, what it observes), and the Atelier's
    Already Behind Us, state 3, at commit 1de6e8b (data/range.json: its peaked chance on the corrected thresholds);
  - state 4, the presentation (18 December 2026): the Field's reading 106, at commit 0edf696 (codes106.json, results106.json:
    the 2025 report's eight statements of the warming already reached, with what each credits).

Run:  python3 build.py            (fetches; writes data.js)
      python3 build.py --cached   (reads the copies in $WR_CACHE instead of fetching)
Standard library only. Nothing a model wrote enters data.js.
"""
import base64, csv, hashlib, io, json, os, re, struct, subprocess, sys, tempfile, urllib.request
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('WR_CACHE', os.path.join(tempfile.gettempdir(), 'within-range-cache'))
os.makedirs(CACHE, exist_ok=True)
CACHED = '--cached' in sys.argv

FIELD = 'aab4dd47c49ec5fd4bcbde3d78044807eee7ec34'
ATELIER = '6687d8646d776a4083bd749b9662a0fdd5f4d4fc'
FIELD2 = '70736ae9e84ce8a74420787201473c0475dc414c'
ATELIER2 = '55fe142b37d65694dd414be9769c533e88399049'
FIELD3 = '272ea38809ddcdb1b444229a867fc8d42a3d2a66'
ATELIER3 = '1de6e8b5fe78568ca71228b2626124a3af690067'
FIELD4 = '0edf696d36969368dbf2d7707f1381fd6bf5bf00'
SRC = {
    'era5': 'https://sites.ecmwf.int/data/climatepulse/timeseries/csv/daily/timeseries_era5_t2m_daily_global.csv',
    'codes104': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD}/artifacts/cycle-021/what-a-threshold-rests-on/codes104.json',
    'data104': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD}/artifacts/cycle-021/what-a-threshold-rests-on/data104.json',
    'range': f'https://raw.githubusercontent.com/frankbueltge/ulysses/{ATELIER}/artifacts/cycle-021/already-behind-us/data/range.json',
    'b26': 'https://global-tipping-points.org/download/4585/',
    'codes104s2': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD2}/artifacts/cycle-021/what-a-threshold-rests-on/codes104s2.json',
    'results104s2': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD2}/artifacts/cycle-021/what-a-threshold-rests-on/results104s2.json',
    'range2': f'https://raw.githubusercontent.com/frankbueltge/ulysses/{ATELIER2}/artifacts/cycle-021/already-behind-us/data/range.json',
    'codes105': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD3}/artifacts/cycle-021/what-a-threshold-rests-on/codes105.json',
    'results105': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD3}/artifacts/cycle-021/what-a-threshold-rests-on/results105.json',
    'range3': f'https://raw.githubusercontent.com/frankbueltge/ulysses/{ATELIER3}/artifacts/cycle-021/already-behind-us/data/range.json',
    'codes106': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD4}/artifacts/cycle-021/what-a-threshold-rests-on/codes106.json',
    'results106': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD4}/artifacts/cycle-021/what-a-threshold-rests-on/results106.json',
}
# The sibling files must be byte for byte the ones their makers published (the Atelier recorded the Field's).
PINNED = {
    'codes104': 'e8816c6d0d89b892e8ab0bae71304969d092e244bc2b9f461e414f4b0ae0b09b',
    'data104': 'f3c9e3e7a8ae37cc2d69c376d85db76e0e6bf3c15529d65c5d7f9e1163449cf0',
    'range': '878162642adf4cf0baffda63c58f667ff80ac00f07e549e3db8334908d725a19',
    'b26': '0bd0d5f3c188d0e378f15b21484bf6a3b2e259cd3ac768ec6338760a6afc532a',
    'codes104s2': '8d00c0062f618af46f3810595abbe758d7ef279edfff634ad5c456fe7b2622fe',
    'results104s2': 'b5504d7d622946d572970a23aea5d890c951d64911a6ab075af0fe9cb83329cc',
    'range2': '33c2f3b9fe16863251bbe38e5a9f20a9fc7221e5622ffbc69cf72fe24a7db6a0',
    'codes105': 'ab971248681a53438db078436fa693f52fdaba722051bfeed8decb0c9bb375ba',
    'results105': '8ae13f89af4c5acc1d3677bf1d0f0dea2021f2d8c1456341aa91a137ee71f131',
    'range3': 'b281767ab63cd04adf0c3be7081c63d0a641319a1daebde3831d05c25b1ac562',
    'codes106': '078d7d686ac27b7ed1c5ebd18e3f5e6b0a4e95d1a2ece2e70b19855e2849a67a',
    'results106': '2e907cd2e1ba53c1b75200b8afddc57fb36e1acc3fc60b72d658d3281cc43184',
}

fails = []
def ok(cond, what):
    if not cond:
        fails.append(what)
    return cond

def get(key):
    path = os.path.join(CACHE, key)
    if not CACHED:
        req = urllib.request.Request(SRC[key], headers={'User-Agent': 'studio-build/1.0'})
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read()
        with open(path, 'wb') as f:
            f.write(body)
    with open(path, 'rb') as f:
        body = f.read()
    sha = hashlib.sha256(body).hexdigest()
    if key in PINNED:
        ok(sha == PINNED[key], f'{key}: sha256 {sha} is the published file')
    return body, sha

# ---------- ERA5 daily ----------
era_raw, era_sha = get('era5')
rows = [r for r in csv.reader(io.StringIO(era_raw.decode('utf-8'))) if r and not r[0].startswith('#')]
head = rows[0]
ok(head[:7] == ['date', 't2m', 'clim_1991_2020', 'anom_1991_2020', 'offset_1850_1900', 'anom_1850_1900', 'status'], 'ERA5 columns as documented')
rows = rows[1:]
d0 = date.fromisoformat(rows[0][0])
ok(d0 == date(1940, 1, 1), 'ERA5 starts on 1 January 1940')
anoms, last_status = [], None
for i, r in enumerate(rows):
    ok(date.fromisoformat(r[0]) == d0 + timedelta(days=i), f'ERA5 has no gap at {r[0]}')
    anoms.append(float(r[5]))
    last_status = r[6]
last = d0 + timedelta(days=len(anoms) - 1)

def mean(a, b):  # inclusive dates
    i, j = (a - d0).days, (b - d0).days
    xs = anoms[i:j + 1]
    return sum(xs) / len(xs)

# The Field's ERA5 readings, recomputed from the daily file (data104.json says how it took them).
m12 = mean(date(2025, 12, 1), date(2026, 11, 30))
y25 = mean(date(2025, 1, 1), date(2025, 12, 31))
nov = mean(date(2026, 11, 1), date(2026, 11, 30))

# Encode the daily anomalies as int16 thousandths, little-endian, base64.
packed = struct.pack('<%dh' % len(anoms), *[round(a * 1000) for a in anoms])
ok(all(abs(round(a * 1000) / 1000 - a) < 0.0005 + 1e-9 for a in anoms), 'every daily anomaly survives the packing to a thousandth')

# ---------- the Field ----------
codes = json.loads(get('codes104')[0])
data104 = json.loads(get('data104')[0])
measures = {m['id']: m for m in data104['measures']}
ok(abs(round(m12, 2) - measures['W_12m']['value']) < 1e-9, f"twelve months to November 2026 recomputed: {m12:.4f} rounds to the Field's {measures['W_12m']['value']}")
ok(abs(round(y25, 2) - measures['W_2025_E']['value']) < 1e-9, f"the year 2025 (ERA5) recomputed: {y25:.4f} rounds to the Field's {measures['W_2025_E']['value']}")
ok(abs(round(nov, 2) - data104['november_2026_era5']) < 1e-9, f"November 2026 recomputed: {nov:.4f} rounds to the Field's {data104['november_2026_era5']}")

# ---------- the Atelier ----------
rng = json.loads(get('range')[0])
ok(rng['field']['commit'] == FIELD, "the Atelier built on the same commit of the Field's study")
ok(rng['field']['sha256']['codes104.json'] == PINNED['codes104'], "the Atelier read the same codes104.json")

# ---------- the briefing: the warming it reads as now ----------
b26_raw, b26_sha = get('b26')
b26_quote = 'Warming is now around 1.4°C'
try:
    with tempfile.NamedTemporaryFile(suffix='.pdf', delete=False) as tf:
        tf.write(b26_raw)
    txt = subprocess.run(['pdftotext', tf.name, '-'], capture_output=True, text=True, check=True).stdout
    pages = txt.split('\f')
    hit = [i + 1 for i, p in enumerate(pages) if b26_quote in p]
    ok(hit == [3], f'the briefing says "{b26_quote}" on page 3 (found on {hit})')
except FileNotFoundError:
    ok(False, 'pdftotext is needed to read the briefing')

# ---------- the twelve and the calls ----------
el_table = rng['el_table']
settled = rng['settled']
elements = []
for e in codes['elements']:
    t, b = e['threshold'], e['basis']
    ok(t['min'] <= t['central'] <= t['max'], f"{e['id']}: min <= central <= max")
    # The Atelier's 'peaked' chance is a triangle through the central estimate; the work's fog is the same triangle.
    def tri_cdf(w, lo=t['min'], c=t['central'], hi=t['max']):
        if w <= lo: return 0.0
        if w >= hi: return 1.0
        if w <= c: return (w - lo) ** 2 / ((hi - lo) * (c - lo))
        return 1 - (hi - w) ** 2 / ((hi - lo) * (hi - c))
    order = ['W_20y', 'W_report', 'W_2025_G', 'W_2025_E', 'W_12m']
    for k, wid in enumerate(order):
        ok(abs(tri_cdf(measures[wid]['value']) - el_table[e['id']][k]['peaked']) < 1e-9,
           f"{e['id']} at {wid}: the triangle's share below the warming is the Atelier's 'peaked' chance")
    elements.append({
        'id': e['id'], 'name': e['name'], 'min': t['min'], 'central': t['central'], 'max': t['max'],
        'printed': t['printed'], 'quote': t.get('quote'), 'doc': t.get('doc'),
        'changed': t.get('changed'), 'changed_quote': t.get('changed_quote'), 'changed_doc': t.get('changed_doc'),
        'basis': {k: b[k] for k in ('obs', 'paleo', 'model', 'expert')},
        'basis_note': b.get('note'), 'basis_passages': b.get('passages', []),
        'am22': e.get('am22_threshold'),
        'settled': settled[e['id']],
    })
ok(len(elements) == 12, 'twelve elements')
ok(sum(1 for e in elements if e['basis']['obs'] == 'yes') == 1, 'one threshold rests on an observed record of the element itself')

pages = {p['id']: p['pages'] for p in rng['passages']}
DOCS = {
    'R25': {'date': '2025-10-13', 'cite': 'Global Tipping Points Report 2025 (University of Exeter and partners)',
            'url': 'https://global-tipping-points.org/download/1418/',
            'now': "'Current global warming of 1.35-1.4°C' (section 2.3, as the Field quotes it)", 'now_value': 1.4},
    'B26': {'date': '2026-11-13', 'cite': 'Global Tipping Points Report: Cryosphere Briefing (November 2026)',
            'url': SRC['b26'], 'now': "'" + b26_quote + "' (page 3)", 'now_value': 1.4,
            'date_note': 'dated November 2026 on its cover; the file was made on 13 November 2026 (its own creation date)'},
}
calls = []
for c in codes['calls']:
    ok(c['doc'] in DOCS, f"{c['id']}: its document is one of the two")
    calls.append({'id': c['id'], 'doc': c['doc'], 'elements': c['elements'], 'call': c['call'], 'what': c['what'],
                  'quote': c['quote'], 'grounds': c['grounds'], 'pages': pages.get(c['id'], [])})
ok(len(calls) == 31, '31 passages call an element crossed, possibly crossed or not yet crossed')
n_named = [c for c in calls if c['elements']]
by_range = sum(1 for c in calls if c['grounds']['range'] == 'yes')
by_state = sum(1 for c in calls if c['grounds']['state'] == 'yes')
by_ews = sum(1 for c in calls if c['grounds']['ews'] == 'yes')
no_ground = sum(1 for c in calls if all(v == 'no' for v in c['grounds'].values()))

# ---------- state 2: what each threshold rests on, line by line ----------
# The Field's coding of the 2022 supplement (text S2): every line behind each threshold, its kind, the bound it sets,
# the numbers it gives. Each number a line gives becomes one lens of cloud at that height; a line of an observed
# record is tied to the ground. The Atelier's state 2 adds, for each number, what it dates.
c2 = json.loads(get('codes104s2')[0])
res2 = json.loads(get('results104s2')[0])
rng2 = json.loads(get('range2')[0])
ok(rng2['field2']['commit'] == FIELD2 and rng2['field2']['sha256']['codes104s2.json'] == PINNED['codes104s2'],
   "the Atelier's state 2 read the same codes104s2.json")
rows2 = {r['id']: r for r in res2['rows']}
ateli = {l['id']: l for ls in rng2['lines'].values() for l in ls}
not_threshold = {l['id'] for e in c2['elements'] for l in e['lines'] if l.get('not_threshold')}
ok(not_threshold == {'Z20'}, f'one line is ruled not about the tipping point (R14): {sorted(not_threshold)}')
by_el = {e['id']: e for e in elements}
lenses, ties, per = [], [], {}
def sense_of(lid, v):
    a = ateli.get(lid)
    if not a: return None
    for pv, sv in (a.get('pts') or []):
        if abs(pv - v) < 1e-9: return sv
    return None
for e2 in c2['elements']:
    eid = e2['id']; E = by_el[eid]
    ok(e2['am22'] == {'central': E['am22']['central'], 'min': E['am22']['min'], 'max': E['am22']['max']} if E.get('am22') else True, f'{eid}: AM22 as state 1 read it')
    lines = [l for l in e2['lines'] if l['id'] not in not_threshold]
    valued = [l for l in lines if l['values']]
    vals = [v for l in valued for v in l['values']]
    # the codebook's comparison: AM22's printed bounds against the lowest and highest listed number
    am = rows2[eid]['am22']
    side = lambda bound, ext, lower: 'coincide' if abs(bound - ext) <= 0.1 + 1e-9 else (('wider' if bound < ext else 'narrower') if lower else ('wider' if bound > ext else 'narrower'))
    ms, xs = side(am['min'], min(vals), True), side(am['max'], max(vals), False)
    whole = 'coincide' if ms == xs == 'coincide' else 'wider' if 'wider' in (ms, xs) and 'narrower' not in (ms, xs) else 'narrower' if 'narrower' in (ms, xs) and 'wider' not in (ms, xs) else 'mixed'
    ok(abs(min(vals) - rows2[eid]['listed_low']) < 1e-9 and abs(max(vals) - rows2[eid]['listed_high']) < 1e-9, f"{eid}: lowest and highest listed number as the Field's results ({min(vals)}, {max(vals)})")
    ok(whole == rows2[eid]['bounds']['whole'], f"{eid}: AM22's range against the listed numbers is '{whole}', as the Field found")
    ok(len(valued) == rows2[eid]['clauses_with_value'], f"{eid}: {len(valued)} lines give a number, as the Field counted")
    per[eid] = {'estimates': rows2[eid]['estimates'], 'clauses': len(valued), 'lines': len(lines), 'numbers': len(vals),
                'low': min(vals), 'high': max(vals), 'am22_vs_listed': whole, 'obs_places': rows2[eid]['obs_places'],
                'kinds': rows2[eid]['estimate_kinds']}
    for l in lines:
        for j, v in enumerate(l['values'] or []):
            lenses.append({'el': eid, 'line': l['id'], 'doc': 'AM22-SM', 'kind': l['kind'], 'places': l['places'], 'value': v,
                           'of': len(l['values']), 'refs': len(l['refs']), 'ews': bool(l.get('ews')), 'quote': l['quote'],
                           'sense': sense_of(l['id'], v)})
        if 'obs' in l['kind']:
            bound = l['places'].split('+')[0] if l['places'] in ('min', 'max', 'central') else None
            top = min(l['values']) if l['values'] else E[bound] if bound else None
            ok(top is not None, f"{l['id']}: an observed line reaches a height")
            ties.append({'el': eid, 'line': l['id'], 'doc': 'AM22-SM', 'top': top, 'valued': bool(l['values']), 'places': l['places'],
                         'ews': bool(l.get('ews')), 'quote': l['quote']})
# the lines of the later reports that moved a bound after 2022 (as the Atelier lists them, from the Field's in_force_changes)
later = [l for l in ateli.values() if l['doc'] in ('R25', 'R23')]
for e2 in c2['elements']:
    for ch in e2.get('in_force_changes') or []:
        lid = f"{e2['id']}-{ch['doc']}-{ch['bound']}"
        ok(lid in ateli and abs(ateli[lid]['values'][0] - ch['value']) < 1e-9, f'{lid}: the Atelier lists the later line the Field coded')
        lenses.append({'el': e2['id'], 'line': lid, 'doc': ch['doc'], 'kind': ch['kind'], 'places': ch['bound'], 'value': ch['value'], 'of': 1,
                       'refs': 1, 'ews': False, 'quote': ch['quote'], 'sense': sense_of(lid, ch['value']), 'later': True})
        if ch['kind'] == 'obs':
            ties.append({'el': e2['id'], 'line': lid, 'doc': ch['doc'], 'top': ch['value'], 'valued': True, 'places': ch['bound'], 'ews': False, 'quote': ch['quote']})
ok(len(later) == 5 and sum(1 for x in lenses if x.get('later')) == 5, 'five later lines moved a bound (2023, 2025)')
sup = [x for x in lenses if not x.get('later')]
ok(len(sup) == 149, f'149 numbers in the supplement\'s threshold lines ({len(sup)})')
ok(sum(p['clauses'] for p in per.values()) == res2['clauses_with_value_total'] == 90, '90 lines give a number')
ok(sum(p['estimates'] for p in per.values()) == res2['estimates_total'] == 116, "116 estimates, the Field's count")
ok(res2['kinds_total']['obs'] == 5, "5 of the 116 from an observed record (the Field's count)")
ok(res2['bounds_classes'] == {'narrower': 9, 'coincide': 2, 'wider': 1}, 'AM22 narrower than the listed numbers for 9, coincide 2, wider 1')
ok(sorted(res2['obs']['in_force']) == sorted(['GrIS', 'WAIS', 'EASB', 'AMOC', 'BORF', 'REEF']) and res2['obs']['central'] == ['REEF'],
   'an observed record among the lines behind 6 thresholds, the central estimate only for the reefs')
ok(len(ties) == 11, f'eleven observed lines tie the sky to the ground ({len(ties)})')
for x in lenses:  # every lens stands in the sky the page draws
    ok(0 < x['value'] <= 13.0, f"{x['line']}: {x['value']} lies in the sky")
answer = next(a for a in c2['answers'] if a['id'] == 'ho-2026-12-04-studio-1')
state2 = {'lenses': lenses, 'ties': ties, 'per': per, 'answer': {'finding': answer['finding'], 'quotes': answer['quotes']},
          'field2': {'commit': FIELD2, 'tree': f'https://github.com/frankbueltge/field-research/tree/{FIELD2}/artifacts/cycle-021/what-a-threshold-rests-on'},
          'atelier2': {'commit': ATELIER2, 'tree': f'https://github.com/frankbueltge/ulysses/tree/{ATELIER2}/artifacts/cycle-021/already-behind-us'},
          'totals': {'estimates': 116, 'clauses': 90, 'numbers': len(sup), 'later': 5, 'obs_estimates': res2['kinds_total']['obs'],
                     'kinds': res2['kinds_total'], 'bounds': res2['bounds_classes'], 'obs_in_force': res2['obs']['in_force'],
                     'not_threshold': sorted(not_threshold)}}

# ---------- state 3: the check (17 December 2026) ----------
# The Field's check 105 recoded the five documents blind and reconciled them; the Atelier's state 3 recomputed its peaked
# chance on the corrected thresholds. The sky now stands on these: the twelve ranges in force, the 41 passages, every
# line of the supplement with what it dates (the Field's code `sense`), and every observed line with what it observes.
from collections import Counter
c5 = json.loads(get('codes105')[0])
r5 = json.loads(get('results105')[0])
rng3 = json.loads(get('range3')[0])
ok(rng3['field3']['commit'] == FIELD3 and rng3['field3']['sha256']['codes105.json'] == PINNED['codes105'],
   "the Atelier's state 3 read the same codes105.json")
first_range = {E['id']: {k: E[k] for k in ('min', 'central', 'max')} for E in elements}
moved = []
pa5 = {e['id']: e for e in c5['part_a']['elements']}
inforce = {k: v['threshold'] for k, v in pa5.items()}
for E in elements:
    t = inforce[E['id']]
    for k in ('min', 'central', 'max'):
        if abs(t[k] - E[k]) > 1e-9:
            moved.append({'el': E['id'], 'what': k, 'first': E[k], 'check': t[k]})
            E[k] = t[k]
    # where each number in force is printed, as the check reconciled it, and every field the check changed
    E['printed'] = dict(t['printed'])
    E['checked'] = [{'field': x['field'], 'first': x['first'], 'final': x['final']} for x in pa5[E['id']].get('check', [])]
ok(moved == [{'el': 'PFAT', 'what': 'max', 'first': 2.3, 'check': 2.4}], f'one number in force moved at the check: {moved}')
order = ['W_20y', 'W_report', 'W_2025_G', 'W_2025_E', 'W_12m']
def tri3(w, t):
    lo, c, hi = t['min'], t['central'], t['max']
    if w <= lo: return 0.0
    if w >= hi: return 1.0
    if w <= c: return (w - lo) ** 2 / ((hi - lo) * (c - lo))
    return 1 - (hi - w) ** 2 / ((hi - lo) * (hi - c))
for E in elements:
    for k, wid in enumerate(order):
        ok(abs(tri3(measures[wid]['value'], E) - rng3['el_table'][E['id']][k]['peaked']) < 1e-9,
           f"{E['id']} at {wid}: the deck's triangle on the corrected range is the Atelier's state-3 'peaked' chance")
    E['settled'] = rng3['settled'][E['id']]
# the passages: the Field's check found 41 where state 1 held 31 (ten added, five recoded)
calls3 = []
for c in c5['part_b']['calls']:
    ok(c['doc'] in DOCS, f"{c['id']}: its document is one of the two")
    calls3.append({'id': c['id'], 'doc': c['doc'], 'elements': c['elements'], 'call': c['call'], 'what': c['what'],
                   'quote': c['quote'], 'grounds': c['grounds'], 'pages': c.get('pages') or [],
                   'past': 'historical' in (c.get('what') or '')})
cr3 = [c for c in calls3 if c['call'] != 'no']
ok(len(calls3) == r5['calls']['passages'] == 41, '41 passages (the Field\'s check)')
ok(len(cr3) == r5['calls']['crossing'] == 38 and sum(c['call'] == 'crossed' for c in calls3) == r5['calls']['crossed'] == 20
   and sum(c['call'] == 'maybe' for c in calls3) == r5['calls']['maybe'] == 18, '38 call an element crossed (20) or possibly crossed (18)')
ok(sorted(c['id'] for c in calls3 if c['call'] == 'no') == r5['calls']['no'], 'three say not yet')
ok([c['id'] for c in calls3 if c['past']] == r5['calls']['historical'] == ['C37'], 'one call is about the past (C37)')
g3 = {k: sum(c['grounds'][k] == 'yes' for c in cr3) for k in ('range', 'state', 'ews', 'model')}
ok(g3 == r5['calls']['grounds'], f"grounds of the 38 as the Field counts them: {g3}")
ng3 = sorted(c['id'] for c in cr3 if all(v == 'no' for v in c['grounds'].values()))
ok(ng3 == r5['calls']['no_ground'], f'the calls that name no ground: {ng3}')
# the lines: every number a line of the supplement gives is one lens; each carries what the line dates
SENSE_A = {'own': 'defined', 'part': 'part', 'other': 'other', 'no': 'no', 'none': 'none'}
atel3 = {l['id']: l for ls in rng3['lines']['atelier'].values() for l in ls}
rows5 = {x['id']: x for x in r5['rows']}
lenses3, cols3, per3 = [], [], {}
for e5 in c5['part_c']['elements']:
    eid = e5['id']; E = by_el[eid]
    ls = [l for l in e5['lines'] if not l['not_threshold']]
    vl = [l for l in ls if l['values']]
    ok(len(vl) == rows5[eid]['clauses_with_value'], f"{eid}: {len(vl)} lines give a number, as the Field's check counted")
    vals = [v for l in vl for v in l['values']]
    sense = Counter()
    for l in vl:
        a = atel3.get(l.get('first') or '')
        for v in l['values']:
            sense[l['sense']] += 1
            lenses3.append({'el': eid, 'line': l['id'], 'first': l.get('first'), 'doc': 'AM22-SM', 'page': l.get('page'),
                            'kind': l['kind'], 'sense': l['sense'], 'asense': SENSE_A.get(a['sense']) if a else None,
                            'value': v, 'of': len(l['values']), 'refs': len(l['refs']), 'ties': l['ties'], 'sets': l['sets'],
                            'echo': l.get('echo') == 'yes', 'horizon': l.get('horizon'), 'observes': l.get('observes'),
                            'quote': l['quote']})
    per3[eid] = {'estimates': rows5[eid]['estimates'], 'clauses': len(vl), 'numbers': len(vals), 'low': min(vals), 'high': max(vals),
                 'w1': rows5[eid]['ways']['w1']['whole'], 'w3a': rows5[eid]['ways']['w3a']['whole'], 'w3a_n': rows5[eid]['ways']['w3a']['n'],
                 'sense': dict(sense)}
# the later lines that moved a bound after 2022 stay as state 2 drew them; the Field's check codes no sense for them, so the
# Atelier's reading stands, and the East Antarctic line is a line of 2025 that restates the floor 2023 set (blind reading)
for x in lenses:
    if x.get('later'):
        y = {k: x[k] for k in ('el', 'line', 'doc', 'kind', 'value', 'quote')}
        y.update({'sense': SENSE_A.get(x['sense'] or 'none', 'none'), 'asense': SENSE_A.get(x['sense'] or 'none', 'none'), 'of': 1, 'refs': 1,
                  'ties': [x['places']], 'sets': 'sets', 'later': True, 'page': None, 'observes': 'sign' if x['kind'] == 'obs' else None,
                  'restates': 'R23' if x['line'] == 'EAIS-R25-min' else None})
        lenses3.append(y)
ok(sum(1 for x in lenses3 if x.get('later')) == 5, 'five later lines')
# the observed lines: each a column from the plain, by what it observes (a sign or a "no"; none observes the change itself)
for l in r5['observed']['lines']:
    if l['not_threshold']:
        continue
    E = by_el[l['element']]
    top = min(l['values']) if l['values'] else E[l['ties'][0]]
    cols3.append({'el': l['element'], 'line': l['id'], 'doc': l.get('doc', 'AM22-SM'), 'page': l.get('page'), 'top': top,
                  'valued': bool(l['values']), 'ties': l['ties'], 'sets': l['sets'], 'observes': l['observes'], 'quote': l['quote']})
obs_n = Counter(c['observes'] for c in cols3)
ok(len(cols3) == 12 and obs_n == {'sign': 10, 'no': 2}, f'twelve observed lines about the tipping point: {dict(obs_n)}')
ok(r5['observed']['observes'] == {'sign': 11, 'no': 2}, "the Field counts 13 with the Amazon's carbon sink, which R14 leaves out")
ok(sorted({c['el'] for c in cols3 if c['sets'] == 'sets'}) == sorted(r5['observed']['set_elements']) == ['GrIS', 'REEF'],
   'an observation sets a number for two thresholds: the reefs and Greenland')
ok(max(c['top'] for c in cols3) == 2.0, 'no observed line stands higher than 2 °C')
sup3 = [x for x in lenses3 if not x.get('later')]
ok(sum(p['estimates'] for p in per3.values()) == r5['estimates']['reconciled'] == 118, "118 estimates (the Field's check)")
ok(sum(p['clauses'] for p in per3.values()) == r5['estimates']['clauses_with_value'] == 105, '105 lines give a number')
ok(Counter(p['w1'] for p in per3.values()) == Counter(r5['bounds']['w1']), 'all lines: the 2022 range against the numbers, as the Field')
ok(Counter(p['w3a'] for p in per3.values()) == Counter(r5['bounds']['w3a']), 'lines of the defined change only, as the Field')
for x in lenses3:
    ok(0 < x['value'] <= 13.0, f"{x['line']}: {x['value']} lies in the sky")
state3 = {'lenses': lenses3, 'cols': cols3, 'per': per3, 'moved': moved, 'first_range': first_range,
          'field3': {'commit': FIELD3, 'tree': f'https://github.com/frankbueltge/field-research/tree/{FIELD3}/artifacts/cycle-021/what-a-threshold-rests-on'},
          'atelier3': {'commit': ATELIER3, 'tree': f'https://github.com/frankbueltge/ulysses/tree/{ATELIER3}/artifacts/cycle-021/already-behind-us'},
          'totals': {'estimates': 118, 'clauses': 105, 'numbers': len(sup3), 'later': 5, 'w1': r5['bounds']['w1'], 'w3a': r5['bounds']['w3a'],
                     'sense': dict(Counter(x['sense'] for x in sup3)), 'cols': len(cols3), 'observes': dict(obs_n),
                     'agreement': r5['agreement']['pooled'], 'readers': r5['estimates']['readers']},
          'counts1': {'calls': len(calls), 'crossing': sum(1 for c in calls if c['call'] != 'no')}}
calls = calls3

# ---------- state 4, the presentation (18 December 2026): the present the calls are made from ----------
# The Field's reading 106 (offered to this practice on 18 December): every passage of the 2025 report that states the
# warming already reached, with the period it speaks of and what it credits, coded by its conductor and read blind;
# its rulings decide where the two codings parted. The work hangs each statement as a ring of light around the
# visitor at the height it states; the calls of state 1 to 3 hang at 1.4 inside them.
c106 = json.loads(get('codes106')[0]); r106 = json.loads(get('results106')[0])
rul = {x['on'].split(',')[0]: x for x in r106['rulings'] if x['field'] == 'period'}
present = []
for a in c106['part_a']:
    v = a['value']
    m = re.fullmatch(r'(>|~)?(\d\.\d+)(?:-(\d\.\d+))?(?: \((\d{4})\))?', v)
    ok(m is not None, f"{a['id']}: the value {v!r} reads as a number or a span")
    lo = float(m.group(2)); hi = float(m.group(3)) if m.group(3) else lo
    period = rul[a['id']]['final'] if a['id'] in rul else a['period']
    present.append({'id': a['id'], 'page': a['page'], 'printed': a['printed'], 'value': v, 'lo': lo, 'hi': hi,
                    'above': m.group(1) == '>', 'about': m.group(1) == '~', 'year': int(m.group(4)) if m.group(4) else None,
                    'period': period, 'credited': None if a['credited'] == 'none' else a['credited'],
                    'list_entry': a['list_entry'], 'quote': a['quote']})
ok(len(present) == r106['conductor']['passages'] == r106['reader']['passages'] == 8, 'the report states the present warming in 8 passages')
ok(sum(1 for x in present if not x['credited']) == r106['conductor']['uncredited'] == 2, '2 of them credit nothing')
creds = sorted({(x['credited'], x['period']) for x in present if x['credited']})
ok(len(creds) == r106['conductor']['attributions_n'] == 5, 'the rest credit five ways (a source and a period)')
ok(len({x['credited'] for x in present if x['credited']}) == 4, 'four names are credited')
ok(min(x['lo'] for x in present) == 1.3 and max(x['hi'] for x in present) == 1.5, 'the statements run from 1.3 to 1.5 (and above)')
ok(sum(1 for x in present if x['above']) == 2 and all(x['year'] == 2024 for x in present if x['above']), 'two say 2024 exceeded 1.5')
ok(r106['quotes'] == {'total': 36, 'found': 36}, "the Field found all 36 of its quotations")

readings = [dict(measures[w], order=k) for k, w in enumerate(['W_20y', 'W_report', 'W_2025_G', 'W_2025_E', 'W_12m'])]
readings.append({'id': 'W_day', 'label': 'the last day of the record', 'value': round(anoms[-1], 2), 'date': last.isoformat(),
                 'status': last_status, 'from': 'ERA5, the daily mean of ' + last.isoformat() + ', C3S\'s anomaly against 1850-1900',
                 'baseline': '1850-1900 (C3S\'s estimate)', 'order': 5})

out = {
    'built': date.today().isoformat(),
    'era5': {'start': d0.isoformat(), 'days': len(anoms), 'last': last.isoformat(), 'last_status': last_status,
             'sha256': era_sha, 'url': SRC['era5'], 'thousandths_b64': base64.b64encode(packed).decode('ascii'),
             'm12_to_2026_11_30': round(m12, 4), 'year_2025': round(y25, 4), 'november_2026': round(nov, 4)},
    'readings': readings,
    'elements': elements,
    'calls': calls,
    'docs': DOCS,
    'counts': {'calls': len(calls3), 'named': sum(1 for c in calls3 if c['elements']), 'on_range': g3['range'], 'on_state': g3['state'], 'on_ews': g3['ews'], 'no_ground': len(ng3)},
    'counts1': {'calls': 31, 'named': len(n_named), 'on_range': by_range, 'on_state': by_state, 'on_ews': by_ews, 'no_ground': no_ground},
    'field': {'study': 104, 'commit': FIELD, 'tree': f'https://github.com/frankbueltge/field-research/tree/{FIELD}/artifacts/cycle-021/what-a-threshold-rests-on'},
    'atelier': {'work': 'Already Behind Us', 'commit': ATELIER, 'tree': f'https://github.com/frankbueltge/ulysses/tree/{ATELIER}/artifacts/cycle-021/already-behind-us'},
    'sha256': {k: v for k, v in PINNED.items()},
    'state2': state2,
    'state3': state3,
    'present': {'statements': present, 'field4': {'commit': FIELD4, 'reading': 106,
                'tree': f'https://github.com/frankbueltge/field-research/tree/{FIELD4}/artifacts/cycle-021/what-a-threshold-rests-on'},
                'rulings': [x['id'] for x in r106['rulings']], 'agreement': r106['agreement']['part_a_same_period_and_credit']},
}
with open(os.path.join(HERE, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('// Built by build.py from the sources it names; do not edit by hand.\nwindow.WR = ')
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

print(f'ERA5 {d0} .. {last} ({len(anoms)} days, last {last_status}); 12 months to 30 Nov 2026 {m12:.4f}; 2025 {y25:.4f}; Nov 2026 {nov:.4f}; last day {anoms[-1]:.4f}')
print(f'state 2: {len(lenses)} lenses ({len(sup)} from the supplement), {len(ties)} ties to the ground')
print(f'state 3: {len(lenses3)} lenses ({len(sup3)} from the supplement), {len(cols3)} columns {dict(obs_n)}; {len(calls3)} passages; moved {moved}')
print(f'present: {len(present)} statements, {sum(1 for x in present if not x["credited"])} uncredited, {len(creds)} credits')
print(f'calls {len(calls3)}: of {len(cr3)} crossing, grounds {g3}, no ground named {len(ng3)}')
if fails:
    print('FAILED:\n  ' + '\n  '.join(fails))
    sys.exit(1)
print('all assertions held')
