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

State 3 (session 280, the check) adds and corrects, each pinned the same way:
  - the Field's study 109, at commit 9ba60d8 (results109.json: the share of each sector's cells at bleaching level for
    every summer, held here against a recount from the bitsets; which sectors clearly fell below half);
  - the Atelier's Whose Call, state 3, at commit d5942f7 (data/work.json: nine calls and one ruling, each with its day and
    its checked words). It corrects state 2's set of four, so decl.json and its siblings are no longer read;
  - the Galapagos after the loss, read by this work from Glynn et al. 2018 and 2009 (GALAPAGOS_AFTER below).

Writes:
  pixels.js   the Field's pixels107.js, byte for byte (the page reads it as window.PIX107)
  data.js     window.SKIN: the counts this page prints, recounted here from the bitsets and held against results107.json
  land.png    an 4096 x 2048 equirectangular land mask rasterised from Natural Earth

Run:  python3 build.py            (fetches)
      python3 build.py --cached   (reads the copies in $SD_CACHE)
      python3 build.py --outlines (places the cells from AIMS's own outlines again, when its server answers)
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
FIELD3 = '9ba60d82226ae6ef7b28f26f4b01d94d495c5b98'
BASE3 = f'https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD3}/artifacts/cycle-022/the-sign-and-the-loss/'
ATELIER_COMMIT = 'd5942f7f0ef2ff79dacccf3578e40bca32df8827'
ATELIER = f'https://raw.githubusercontent.com/frankbueltge/ulysses/{ATELIER_COMMIT}/artifacts/cycle-022/whose-call/data/'
SRC = {
    'pixels107': BASE + 'pixels107.js',
    'results107': BASE + 'results107.json',
    'land': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson',
    'results108': BASE2 + 'results108.json',
    'sectors': 'https://maps.aims.gov.au/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=aims:ltms&outputFormat=application/json',
    # state 2's own data.js, built on 21 December from AIMS's outlines: the placement of the cells, for as long as AIMS's
    # server is closed to addresses outside Australia (its notice of 22 December 2026: until 5 January 2027)
    'state2': 'https://raw.githubusercontent.com/frankbueltge/studio/8842698078660ada1788345cab7e01bdf1b0b662/works/2026-12-20-skin-deep/data.js',
    'results109': BASE3 + 'results109.json', 'whosecall': ATELIER + 'work.json',
}
PINNED = {
    'pixels107': 'e25e0f5bdce5db2ba802eab421067aa57f59c93b292f734714c9531b4dac6c7c',
    'results107': '67d5722796150f1dfe43753d0539567d2554abf701b1d58a36d41acc7f034005',
    'land': 'e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b',
    'results108': '0a1f1a6285d2afdeb59b3e2562c36bed5a2eccaaf68370abc5b900c72a168d09',
    'state2': '5ded422f2c4f3a87e50de87faeb8ed97ef692331989233ac54e8970a8fedcf55',
    'results109': 'd3b10f50ec1468548e175d775f751fcfeedd36a27b11f63777211b628c0ce588',
    'whosecall': '93360824f364aac70c75167489e18b1bc7f2929e40e8ae0468ac5fefb7c74c96',
}
# the sector outlines: a hash of their properties and geometry, sorted by sector (the reply's bytes carry a time stamp)
SECTORS_FEATURES = 'b1e40d479d2f68856c6e36e49049f18f862082f1b77fdaef1d0074b72d6a08d0'
# a box around the Galapagos Islands, drawn by this work: the reef cells inside it carry the archipelago's record
GALAPAGOS_BOX = {'lat': (-1.8, 1.8), 'lon': (-92.2, -89.0)}
# the calls this work lets fall: every call of Whose Call, state 3, by its words for the call itself, and the one ruling
CALLS = ['OR01', 'GH05', 'VE09', 'BR12', 'OBIT', 'GC18', 'EA20', 'PK25', 'GTP25']
# what the literature says became of the Galapagos reefs, read on 2026-12-22 through a web extraction service (not hashed);
# the abstract of Glynn et al. 2018 also directly, from PubMed (PMID 30041369)
GALAPAGOS_AFTER = {
    'eroded': {'text': 'Of the 17 known structural coral reefs present in the Archipelago in 1976 (Fig. 1), all but one, the Wellington '
                       'Reef at Darwin Island, have disappeared (bioeroded to sediments) or been severely degraded after 1983.',
               'doc': 'Glynn et al. 2018', 'url': 'https://doi.org/10.1016/j.marpolbul.2018.06.002'},
    'rubble': {'text': 'Reef frameworks were converted to rubble and sand by internal and external bio-eroders.',
               'doc': 'Glynn et al. 2009', 'url': 'https://nsuworks.nova.edu/occ_facarticles/388'},
    'decade': {'text': 'reef-framework structures more than 1,000 years old were completely bioeroded in less than a decade',
               'doc': 'Journal of the Ocean Science Foundation 42 (citing Glynn 1994, 2001)',
               'url': 'https://www.oceansciencefoundation.org/josf/josf42b.pdf'},
    'darwin': {'text': 'Total reef-wide coral cover amounted to 21.1 % in 2007', 'cover': 21.1, 'year': 2007,
               'doc': 'Glynn et al. 2009', 'url': 'https://nsuworks.nova.edu/occ_facarticles/388'},
    'recovery': {'text': 'Notable recovery has occurred at the central (Marchena) and northern islands (Darwin and Wolf).',
                 'doc': 'Glynn et al. 2018', 'url': 'https://doi.org/10.1016/j.marpolbul.2018.06.002'},
    'died': 1983, 'gone_by': 1993,          # "in less than a decade": the bone stands no longer than this on the floor
    'darwin_above': 1.5, 'north_above': 0.2,  # latitudes, degrees north: Darwin's three cells; Darwin, Wolf, Pinta, Marchena, Genovesa
}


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
    if '--outlines' in sys.argv:   # place the cells from AIMS's outlines themselves
        sraw = json.loads(get('sectors')[0])
        feats = sorted(sraw['features'], key=lambda f: f['properties']['SECTOR'])
        h = hashlib.sha256(json.dumps([[f['properties'], f['geometry']] for f in feats], sort_keys=True).encode()).hexdigest()
        if h != SECTORS_FEATURES:
            sys.exit(f'sectors: features hash {h} is not the pinned {SECTORS_FEATURES}')
        placed = None
    else:                          # or take state 2's placement, built from those outlines and pinned
        t = get('state2')[0].decode()
        old = json.loads(t[t.index('=') + 1:].strip().rstrip(';'))['below']
        assert old['pins']['sectors_features'] == SECTORS_FEATURES
        placed = {x['name']: x['cells'] for x in old['sectors']}
        feats = [{'properties': {'SECTOR_NAM': x['name']}} for x in old['sectors']]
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
        if placed or not (-25.1 < la < -10.3 and 142.3 < lo < 153.7):
            continue
        for f in feats:
            mp = f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']]
            if any(inring(lo, la, poly[0]) and not any(inring(lo, la, hole) for hole in poly[1:]) for poly in mp):
                cells[f['properties']['SECTOR_NAM']].append(i)
                break
    if placed:
        cells = placed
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
    # the calls and the ruling, each with the words the Atelier checked
    wc = json.loads(get('whosecall')[0])
    assert wc['state'] == 3 and [c['id'] for c in wc['calls'] if not c.get('context')] == CALLS, [c['id'] for c in wc['calls']]
    found = wc['quotes_found'] + wc['quotes_more'] + wc['quotes_check']
    calls = []
    for c in [c for c in wc['calls'] if not c.get('context')] + [wc['ruling']]:
        q = next(q for q in c['quotes'] if q['role'].startswith(('the call', 'the ruling')))
        chk = next(x for x in found if x['text'] == q['text'] and x['doc'] == q['doc'])
        assert chk['found'] in (True, 'extraction'), (c['id'], chk)
        doc = wc['docs'][q['doc']]
        calls.append({'id': c['id'], 'said': c['said'], 'precision': c['precision'], 'who': c['who_long'], 'text': q['text'],
                      'kind': 'ruling' if c is wc['ruling'] else 'call', 'says': c.get('says', []), 'doc': doc['cite'], 'url': doc['url'],
                      'checked': 'against a hashed copy' if chk['found'] is True else 'read through an extraction service, not hashed'})
    assert len(calls) == 10 and calls[0]['said'] == '2001-09-06'
    # the heat over each sector: the share of its cells at bleaching level, recounted here and held against study 109
    r109 = json.loads(get('results109')[0])
    s109 = {s['code']: s for s in r109['sectors']}
    bits = {y: bitset(pix['bits'][str(y)], n) for y in range(1986, 2027)}
    checked = 0
    for s in sectors:
        s['heat'] = [round(100 * sum(bits[y][i] for i in s['cells']) / s['n_cells'], 1) for y in range(1986, 2027)]
        want = {a[0]: a[1] for a in s109[s['code']]['stress']}
        for k, y in enumerate(range(1986, 2027)):
            assert abs(s['heat'][k] - want[y]) < 0.051, (s['code'], y, s['heat'][k], want[y])
            checked += 1
    assert checked == 11 * 41
    assert sorted(r109['below_half']['clearly'] + r109['below_half']['on the estimate']) == sorted(s['code'] for s in sectors if s['below_half'])
    return {
        'sectors': sectors, 'aims_cells': sum(s['n_cells'] for s in sectors),
        'galapagos': {'cells': gal, 'box': GALAPAGOS_BOX, 'loss': [95, 99], 'quote': rec['C14']['quote'], 'quote_doc': 'GL94',
                      'rle': rec['C16']['quote'], 'after': GALAPAGOS_AFTER,
                      'darwin': [i for i in gal if lat(pix['row'][i]) > GALAPAGOS_AFTER['darwin_above']],
                      'north': [i for i in gal if lat(pix['row'][i]) > GALAPAGOS_AFTER['north_above']]},
        'world': {'loss': rec['C01']['loss'], 'quote': rec['C01']['quote']},
        'worst': {'code': worst['code'], 'name': worst['name'], **worst['worst_fall']},
        'below_half': sorted(s['code'] for s in sectors if s['below_half']),
        'below_half_clearly': r109['below_half']['clearly'],
        'sign_loss': {'rho': r109['sign_loss']['rho4'], 'ci': r109['sign_loss']['ci4'], 'n': r109['sign_loss']['n'],
                      'years_hot': r109['sign_loss']['years_hot'], 'best_regained_least': r109['least_best_regained']},
        'red_list': {'low': r109['reef_area']['assessed']['low'], 'high': r109['reef_area']['assessed']['high'], 'n': r109['reef_area']['n']},
        'world_2024': r109['world']['to_2024'],
        'calls': calls,
        'pins': {'field_commit_108': FIELD2, 'results108': PINNED['results108'], 'sectors_features': SECTORS_FEATURES,
                 'field_commit_109': FIELD3, 'results109': PINNED['results109'],
                 'atelier_commit': ATELIER_COMMIT, 'whosecall': PINNED['whosecall']},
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
