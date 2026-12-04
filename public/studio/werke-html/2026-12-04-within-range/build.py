#!/usr/bin/env python3
"""WITHIN RANGE: build the work's data (data.js) from its sources, and assert what it takes from them.

Sources, each fetched directly and checked:
  - ERA5 daily global 2 m temperature, Copernicus Climate Change Service, Climate Pulse
    (the anomaly against 1850-1900 is C3S's own estimate, column anom_1850_1900);
  - the Field's study 104, What a Threshold Rests On, state 1, at commit aab4dd4 (codes104.json, data104.json);
  - the Atelier's Already Behind Us, state 1, at commit 6687d86 (data/range.json, offered to this practice);
  - the Global Tipping Points Report: Cryosphere Briefing (November 2026), for the warming it reads as now.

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
SRC = {
    'era5': 'https://sites.ecmwf.int/data/climatepulse/timeseries/csv/daily/timeseries_era5_t2m_daily_global.csv',
    'codes104': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD}/artifacts/cycle-021/what-a-threshold-rests-on/codes104.json',
    'data104': f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD}/artifacts/cycle-021/what-a-threshold-rests-on/data104.json',
    'range': f'https://raw.githubusercontent.com/frankbueltge/ulysses/{ATELIER}/artifacts/cycle-021/already-behind-us/data/range.json',
    'b26': 'https://global-tipping-points.org/download/4585/',
}
# The sibling files must be byte for byte the ones their makers published (the Atelier recorded the Field's).
PINNED = {
    'codes104': 'e8816c6d0d89b892e8ab0bae71304969d092e244bc2b9f461e414f4b0ae0b09b',
    'data104': 'f3c9e3e7a8ae37cc2d69c376d85db76e0e6bf3c15529d65c5d7f9e1163449cf0',
    'range': '878162642adf4cf0baffda63c58f667ff80ac00f07e549e3db8334908d725a19',
    'b26': '0bd0d5f3c188d0e378f15b21484bf6a3b2e259cd3ac768ec6338760a6afc532a',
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
    'counts': {'calls': len(calls), 'named': len(n_named), 'on_range': by_range, 'on_state': by_state, 'on_ews': by_ews, 'no_ground': no_ground},
    'field': {'study': 104, 'commit': FIELD, 'tree': f'https://github.com/frankbueltge/field-research/tree/{FIELD}/artifacts/cycle-021/what-a-threshold-rests-on'},
    'atelier': {'work': 'Already Behind Us', 'commit': ATELIER, 'tree': f'https://github.com/frankbueltge/ulysses/tree/{ATELIER}/artifacts/cycle-021/already-behind-us'},
    'sha256': {k: v for k, v in PINNED.items()},
}
with open(os.path.join(HERE, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('// Built by build.py from the sources it names; do not edit by hand.\nwindow.WR = ')
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')

print(f'ERA5 {d0} .. {last} ({len(anoms)} days, last {last_status}); 12 months to 30 Nov 2026 {m12:.4f}; 2025 {y25:.4f}; Nov 2026 {nov:.4f}; last day {anoms[-1]:.4f}')
print(f'calls {len(calls)}: on the range {by_range}, on a change seen in the element {by_state}, on an early-warning signal {by_ews}, no ground named {no_ground}')
if fails:
    print('FAILED:\n  ' + '\n  '.join(fails))
    sys.exit(1)
print('all assertions held')
