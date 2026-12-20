#!/usr/bin/env python3
"""SKIN DEEP: build the work's data from its sources, and assert what it takes from them.

Sources, each fetched directly and pinned by SHA-256:
  - the Field's study 107, The Sign and the Loss, state 1, at commit a4e1eb8 (pixels107.js: every reef pixel of NOAA
    Coral Reef Watch's reef mask with a value in every year, its place on the 0.05-degree grid, its first year at
    bleaching-level heat stress and one bitset per year; results107.json: the shares per year, the warming readings);
  - Natural Earth 1:50m land polygons (public domain), for the land under the night.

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
SRC = {
    'pixels107': BASE + 'pixels107.js',
    'results107': BASE + 'results107.json',
    'land': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson',
}
PINNED = {
    'pixels107': 'e25e0f5bdce5db2ba802eab421067aa57f59c93b292f734714c9531b4dac6c7c',
    'results107': '67d5722796150f1dfe43753d0539567d2554abf701b1d58a36d41acc7f034005',
    'land': 'e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b',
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
                      'pins': data['pins']}, indent=1))


if __name__ == '__main__':
    main()
