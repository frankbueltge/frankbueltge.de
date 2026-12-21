#!/usr/bin/env python3
"""SKIN DEEP: build the work's data from its sources, and assert what it takes from them.

Sources, each fetched directly and pinned by SHA-256:
  - the Field's study 107, The Sign and the Loss, state 1, at commit a4e1eb8 (pixels107.js: every reef pixel of NOAA
    Coral Reef Watch's reef mask with a value in every year, its place on the 0.05-degree grid, its first year at
    bleaching-level heat stress and one bitset per year; results107.json: the shares per year, the warming readings);
  - Natural Earth 1:50m land polygons (public domain), for the land under the night.

State 2 (session 279) adds, each pinned the same way:
  - the Field's study 108, state 2, at commit 47bdc28 (results108.json: the Great Barrier Reef's eleven monitoring
    sectors, AIMS hard coral cover per report year with its interval, and every stated loss of coral with its source);
  - AIMS's own outlines of those eleven sectors (the layer 'aims:ltms', Reef Monitoring Sectors, from its map server;
    the server stamps each reply with the time, so the pin is a hash of the features, not of the bytes);
  - the Atelier's Whose Call, state 2, at commit 0d6eaec (data/decl.json, data/decl2.json: the dated calls of the
    reefs' tipping; data/found.json, data/found2.json: its check of each quotation against the copy it read).

Writes:
  pixels.js   the Field's pixels107.js, byte for byte (the page reads it as window.PIX107)
  data.js     window.SKIN: the counts this page prints, recounted here from the bitsets and held against results107.json
  land.png    an 4096 x 2048 equirectangular land mask rasterised from Natural Earth

Run:  python3 build.py            (fetches)
      python3 build.py --cached   (reads the copies in $SD_CACHE)
Standard library, and Pillow for the land mask. Nothing a model wrote enters data.js.
"""
import base64, hashlib, json, os, sys, tempfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('SD_CACHE', os.path.join(tempfile.gettempdir(), 'skin-deep-cache'))
os.makedirs(CACHE, exist_ok=True)
CACHED = '--cached' in sys.argv

FIELD = 'a4e1eb8d4c16495082d732cb8b714f307b632b4a'
BASE = f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD}/artifacts/cycle-022/the-sign-and-the-loss/'
FIELD2 = '47bdc284f3bac107e924dfd754f3381d49d5ba3b'
BASE2 = f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD2}/artifacts/cycle-022/the-sign-and-the-loss/'
ATELIER_COMMIT = '0d6eaece124b46fb1b4e4cf112f74c08d51b542d'
ATELIER = f'https://raw.githubusercontent.com/frankbueltge/ulysses/{ATELIER_COMMIT}/artifacts/cycle-022/whose-call/data/'
SRC = {
    'pixels107': BASE + 'pixels107.js',
    'results107': BASE + 'results107.json',
    'land': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson',
    'results108': BASE2 + 'results108.json',
    'sectors': 'https://maps.aims.gov.au/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=aims:ltms&outputFormat=application/json',
    'decl': ATELIER + 'decl.json', 'decl2': ATELIER + 'decl2.json', 'found': ATELIER + 'found.json', 'found2': ATELIER + 'found2.json',
}
PINNED = {
    'pixels107': 'e25e0f5bdce5db2ba802eab421067aa57f59c93b292f734714c9531b4dac6c7c',
    'results107': '67d5722796150f1dfe43753d0539567d2554abf701b1d58a36d41acc7f034005',
    'land': 'e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b',
    'results108': '0a1f1a6285d2afdeb59b3e2562c36bed5a2eccaaf68370abc5b900c72a168d09',
    'decl': 'cc041d69975f5dc7e004758c3484d1b296a807a090a0368f6a2022a4e17d0b95',
    'decl2': '365f9ff08712aa89449f8ed869d8ece0ef8a7c6d01b94ba07fbb56b41f9ffb98',
    'found': 'bbd9ac8b851c78b641e938f135d02c02b94381b58404c50c9e815888ab204570',
    'found2': '086eae7adf899188a082a50c4af3539d99b16585843f248df242ae249b25c141',
}
# the sector outlines: a hash of their properties and geometry, sorted by sector (the reply's bytes carry a time stamp)
SECTORS_FEATURES = 'b1e40d479d2f68856c6e36e49049f18f862082f1b77fdaef1d0074b72d6a08d0'
# a box around the Galapagos Islands, drawn by this work: the reef cells inside it carry the archipelago's record
GALAPAGOS_BOX = {'lat': (-1.8, 1.8), 'lon': (-92.2, -89.0)}
# the calls of the reefs' tipping this work lets fall, from the Atelier's records, with the quotation each carries
CALLS = [('BR12', 'decl2', 'zombie ecosystems'), ('OBIT', 'decl', 'passed away in 2016'),
         ('GTP25', 'decl', 'crossed the estimated'), ('RLE26', 'decl', 'already classified')]


def get(key):
    path = os.path.join(CACHE, key)
    if not CACHED or not os.path.exists(path):
        req = urllib.request.Request(SRC[key], headers={'User-Agent': 'studio-build/1.0'})
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read()
        with open(path, 'wb') as f:
            f.write(body)
    body = open(path, 'rb').read()
    sha = hashlib.sha256(body).hexdigest()
    if PINNED.get(key) and PINNED[key] != sha:
        sys.exit(f'{key}: sha256 {sha} is not the pinned {PINNED[key]}')
    return body, sha


def bitset(b64, n):
    raw = base64.b64decode(b64)
    return [(raw[i >> 3] >> (7 - (i & 7))) & 1 for i in range(n)]


def inring(x, y, ring):
    inside, j = False, len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def below(pix):
    """What lies under the surface in this work: the divers' counts of the eleven sectors, at the reef cells inside each
    sector's outline; the Galapagos record, at the cells in the box around the islands; and the calls, on their days."""
    res = json.loads(get('results108')[0])
    sraw = json.loads(get('sectors')[0])
    feats = sorted(sraw['features'], key=lambda f: f['properties']['SECTOR'])
    h = hashlib.sha256(json.dumps([[f['properties'], f['geometry']] for f in feats], sort_keys=True).encode()).hexdigest()
    if h != SECTORS_FEATURES:
        sys.exit(f'sectors: features hash {h} is not the pinned {SECTORS_FEATURES}')
    assert len(feats) == 11, len(feats)
    by_name = {s['name']: s for s in res['aims']['sectors']}
    assert sorted(by_name) == sorted(f['properties']['SECTOR_NAM'] for f in feats), 'sector names disagree'
    n = pix['n']
    lat = lambda r: 89.975 - 0.05 * r
    lon = lambda c: -179.975 + 0.05 * c
    cells = {f['properties']['SECTOR_NAM']: [] for f in feats}
    gal = []
    for i in range(n):
        la, lo = lat(pix['row'][i]), lon(pix['col'][i])
        if GALAPAGOS_BOX['lat'][0] < la < GALAPAGOS_BOX['lat'][1] and GALAPAGOS_BOX['lon'][0] < lo < GALAPAGOS_BOX['lon'][1]:
            gal.append(i)
        if not (-25.1 < la < -10.3 and 142.3 < lo < 153.7):
            continue
        for f in feats:
            mp = f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']]
            if any(inring(lo, la, poly[0]) and not any(inring(lo, la, hole) for hole in poly[1:]) for poly in mp):
                cells[f['properties']['SECTOR_NAM']].append(i)
                break
    sectors = []
    for f in feats:
        s = by_name[f['properties']['SECTOR_NAM']]
        assert len(s['years']) == len(s['cover']) == len(s['ci'])
        assert all(lo_ <= c <= hi_ + 0.01 for c, (lo_, hi_) in zip(s['cover'], s['ci'])), s['code']
        sectors.append({'code': s['code'], 'name': s['name'], 'position': s['position'], 'n_cells': len(cells[s['name']]),
                        'cells': cells[s['name']], 'years': s['years'], 'cover': s['cover'],
                        'ci': s['ci'], 'base': round(s['base_1986_1995']['mean'], 2), 'lowest': s['lowest'],
                        'worst_fall': s['worst_fall'], 'below_half': s['below_half_of_base']})
    assert all(s['n_cells'] > 0 for s in sectors)
    worst = max(sectors, key=lambda s: s['worst_fall']['loss'])
    assert worst['code'] == res['aims']['worst']['code'] and worst['worst_fall']['loss'] == res['aims']['worst']['loss']
    assert sorted(s['code'] for s in sectors if s['below_half']) == sorted(res['aims']['below_half_of_base'])
    assert all(s['worst_fall']['loss'] < 90 for s in sectors)
    rec = {r['id']: r for r in res['records']}
    assert rec['C14']['quote'].startswith('Prolonged El Ni') and '95–99% coral mortality' in rec['C14']['quote']
    assert '>95% mortality' in rec['C16']['quote'] and rec['C01']['loss'] == 9.5
    assert res['counts']['ge90_any'] == ['C14', 'C15', 'C16']
    # the calls, each with the quotation the Atelier checked
    decl = {k: json.loads(get(k)[0]) for k in ('decl', 'decl2')}
    found = json.loads(get('found')[0])['quotes'] + json.loads(get('found2')[0])['quotes']
    calls = []
    for cid, src, key in CALLS:
        c = next(x for x in decl[src]['calls'] if x['id'] == cid)
        q = next(x for x in c['quotes'] if key in x['text'])
        chk = next(x for x in found if x['text'] == q['text'] and x['doc'] == q['doc'])
        assert chk['found'] in (True, 'extraction'), (cid, chk)
        doc = decl[src]['docs'][q['doc']]
        calls.append({'id': cid, 'said': c['said'], 'who': c['who_long'], 'text': q['text'], 'doc': doc['cite'],
                      'url': doc['url'], 'checked': 'against a hashed copy' if chk['found'] is True else 'read through an extraction service, not hashed'})
    return {
        'sectors': sectors, 'aims_cells': sum(s['n_cells'] for s in sectors),
        'galapagos': {'cells': gal, 'box': GALAPAGOS_BOX, 'loss': [95, 99], 'quote': rec['C14']['quote'], 'quote_doc': 'GL94',
                      'rle': rec['C16']['quote']},
        'world': {'loss': rec['C01']['loss'], 'quote': rec['C01']['quote']},
        'worst': {'code': worst['code'], 'name': worst['name'], **worst['worst_fall']},
        'below_half': sorted(s['code'] for s in sectors if s['below_half']),
        'calls': calls,
        'pins': {'field_commit_108': FIELD2, 'results108': PINNED['results108'], 'sectors_features': SECTORS_FEATURES,
                 'atelier_commit': ATELIER_COMMIT},
    }


def main():
    pix_raw, pix_sha = get('pixels107')
    res_raw, res_sha = get('results107')
    land_raw, land_sha = get('land')
    s = pix_raw.decode()
    pix = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
    res = json.loads(res_raw)
    n = pix['n']
    assert len(pix['row']) == n == len(pix['col']) == len(pix['first']), 'pixel arrays disagree'
    years = sorted(int(y) for y in pix['bits'])
    assert years[0] == 1986 and years[-1] == 2026, years

    # recount every year from the bitsets and hold it against the Field's counts
    hits, ever, seen, first_count = {}, {}, [0] * n, {}
    by_year = {y['year']: y for y in res['years']}
    for y in years:
        b = bitset(pix['bits'][str(y)], n)
        hits[y] = sum(b)
        assert hits[y] == by_year[y]['ge4']['hit'], (y, hits[y], by_year[y]['ge4']['hit'])
        assert by_year[y]['ge4']['pixels'] == n
        if y <= 2025:
            for i in range(n):
                if b[i] and not seen[i]:
                    seen[i] = 1
                    first_count[y] = first_count.get(y, 0) + 1
            ever[y] = round(100 * sum(seen) / n, 2)
    for y in range(1986, 2026):
        assert first_count.get(y, 0) == res['first_year_ge4'][str(y)], y
        assert sum(1 for f in pix['first'] if f == y) == res['first_year_ge4'][str(y)], y
    cum = {c['year']: c['ever_ge4'] for c in res['cumulative']}
    for y in range(1986, 2026):
        assert abs(ever[y] - cum[y]) < 0.006, (y, ever[y], cum[y])
    never = n - sum(seen)
    assert never == res['never_ge4_1986_2025'] == sum(1 for f in pix['first'] if f == 0)

    share = {y: round(100 * hits[y] / n, 2) for y in years}
    for y in years:
        assert abs(share[y] - by_year[y]['ge4']['share']) < 0.006, y
    w = res['warming']
    readings = {
        'gistemp': {'label': 'GISTEMP, the year itself', 'base': '1880-1900', 'by_year': w['gistemp_vs_1880_1900']},
        'era5': {'label': 'ERA5, the year itself', 'base': '1850-1900', 'by_year': w['era5_vs_1850_1900']},
        't20': {'label': 'GISTEMP, mean of the twenty years to it', 'base': '1880-1900', 'by_year': w['gistemp_trailing20']},
        't30': {'label': 'GISTEMP, mean of the thirty years to it', 'base': '1880-1900', 'by_year': w['gistemp_trailing30']},
    }
    first_12 = {}
    for k, r in readings.items():
        f = next((y for y in range(1986, 2026) if r['by_year'].get(str(y), -9) >= 1.2), None)
        first_12[k] = f
    assert str(first_12['gistemp']) == res['crossing_1p2']['gistemp_vs_1880_1900']
    assert str(first_12['era5']) == res['crossing_1p2']['era5_vs_1850_1900']
    assert first_12['t20'] is None and res['crossing_1p2']['gistemp_trailing20'] is None
    assert first_12['t30'] is None and res['crossing_1p2']['gistemp_trailing30'] is None
    majority = next(y for y in years if share[y] > 50)
    fifth = next(y for y in years if share[y] >= 20)
    record = max(range(1986, 2026), key=lambda y: share[y])
    assert (fifth, majority, record) == (2010, 2016, 2024), (fifth, majority, record)

    data = {
        'n': n, 'mask_pixels': res['reef_pixels'], 'years': years,
        'hit': hits, 'share': share, 'ever': ever, 'never': never,
        'first_count': first_count, 'partial_2026': by_year[2026].get('partial_to'),
        'readings': readings, 'first_12': first_12,
        'fifth': fifth, 'majority': majority, 'record': record,
        'windows': {k: v['ge4']['share'] for k, v in res['windows'].items()},
        'noaa': res['noaa'],
        'pins': {'pixels107': pix_sha, 'results107': res_sha, 'land': land_sha, 'field_commit': FIELD},
        'below': below(pix),
    }
    with open(os.path.join(HERE, 'data.js'), 'w') as f:
        f.write('window.SKIN=' + json.dumps(data, separators=(',', ':'), sort_keys=True) + ';\n')
    with open(os.path.join(HERE, 'pixels.js'), 'wb') as f:
        f.write(pix_raw)

    # the land under the night
    from PIL import Image, ImageDraw
    W, H = 4096, 2048
    img = Image.new('L', (W, H), 0)
    dr = ImageDraw.Draw(img)
    geo = json.loads(land_raw)

    def ring(coords):
        return [((lon + 180) / 360 * W, (90 - lat) / 180 * H) for lon, lat in coords]

    for feat in geo['features']:
        g = feat['geometry']
        polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        for poly in polys:
            dr.polygon(ring(poly[0]), fill=255)
            for hole in poly[1:]:
                dr.polygon(ring(hole), fill=0)
    img.save(os.path.join(HERE, 'land.png'))
    print(json.dumps({'n': n, 'fifth': fifth, 'majority': majority, 'record': record, 'never': never,
                      'share': {y: share[y] for y in (1998, 2010, 2016, 2024, 2026)}, 'first_12': first_12,
                      'pins': data['pins'], 'aims_cells': data['below']['aims_cells'],
                      'galapagos_cells': len(data['below']['galapagos']['cells']),
                      'calls': [c['said'] for c in data['below']['calls']]}, indent=1))


if __name__ == '__main__':
    main()
