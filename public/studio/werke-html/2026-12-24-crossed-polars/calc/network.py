"""CROSSED POLARS: how often a whole winter without a meeting was followed by one with, in the other holes of the network.

    python3 -I calc/network.py <folder of the unpacked release> <folder of this work>

For every borehole of the release: a running median over five days, a straight line between thermometers, 0.4 to at most 30 m. The old
ice begins where the rock stayed frozen from mid July to the end of October. A winter (October to September) has closed when on one day
no depth above that ice is at or above the line; it has stayed open when it has not and at least 180 of the days from December to June
were read. A hole's first winter is left out: drilling warms the rock. Holes without ice are left out. The count is made at five lines,
because the thermometers cannot hold 0.00 °C to a hundredth. Writes network.json.
"""
import glob, json, sys
from multiprocessing import Pool
import numpy as np
import pandas as pd

SRC, OUT = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
LINES = (-0.05, -0.02, 0.0, 0.02, 0.05)
table = lambda stem: pd.read_csv(sorted(glob.glob(f'{SRC}/Data/{stem}_2*.csv'))[-1])


def one(job):
    b, g = job
    p = g.pivot_table(index='time', columns='depth', values='temp')
    p.columns = [round(float(c), 2) for c in p.columns]
    days = pd.date_range(p.index[0], p.index[-1])
    p = p.reindex(days)
    if b == 16:                                   # the first hole of this work, with the thermometers build.py leaves out
        p = p.drop(columns=[c for c in p.columns if c in (1.2, 13.7)])
        p.loc['2011-10-01':, [c for c in p.columns if c in (1.6, 3.5)]] = np.nan
    empty = p.isna().all(axis=1)
    p = p.rolling(5, center=True, min_periods=1).median()
    p[empty] = np.nan
    z = np.round(np.arange(4, int(min(p.columns[-1], 30.0) * 10) + 1) * .1, 1)
    v, c, t = p.to_numpy(float), np.array(p.columns, float), np.full((len(p), len(z)), np.nan)
    for i in range(len(p)):
        ok = ~np.isnan(v[i])
        if ok.sum() >= 5:
            t[i] = np.interp(z, c[ok], v[i][ok])
    read, out = ~np.isnan(t[:, 5]), {}
    for line in LINES:
        rows = []
        for y in range(days[0].year + 2, days[-1].year + 1):
            summer = (days >= f'{y - 1}-07-15') & (days <= f'{y - 1}-10-31') & read
            winter = (days >= f'{y - 1}-10-01') & (days <= f'{y}-09-30') & read
            n = int(((days >= f'{y - 1}-12-01') & (days <= f'{y}-06-30') & read).sum())
            if summer.sum() < 20 or n < 60:
                continue
            cold = (t[summer] < line).all(0)
            above = z < z[np.argmax(cold)] if cold.any() else np.ones(len(z), bool)
            gap = (t[winter][:, above] >= line).sum(1) * .1
            i = int(np.argmin(gap))
            if gap[i] < .05:
                rows.append(dict(winter=y, closed=str(days[winter][i].date())))
            elif n >= 180:
                rows.append(dict(winter=y, open=round(float(gap[i]), 1), ice_below=bool(cold.any())))
        out[line] = rows
    return int(b), out


if __name__ == '__main__':
    df = pd.read_csv(sorted(glob.glob(f'{SRC}/Data/bht_day_2*.csv'))[-1], usecols=['borehole_id', 'time', 'depth', 'temp'], parse_dates=['time'])
    holes, sites = table('borehole').set_index('id'), table('site').set_index('id')
    with Pool(4) as pool:
        res = pool.map(one, list(df.groupby('borehole_id')), chunksize=1)
    out = dict(what=__doc__.split('\n\n')[2].replace('\n', ' '), holes_read=len(res), at={})
    for line in LINES:
        ended, still = [], []
        for b, o in res:
            rows, i = o[line], 0
            if sum('closed' in r for r in rows) * 4 < len(rows) and not any(r.get('ice_below') for r in rows if 'open' in r):
                continue                          # no ice in this rock
            name, where = holes.loc[b, 'name'], sites.loc[holes.loc[b, 'site_id'], 'name']
            while i < len(rows):
                j = i
                while j < len(rows) and 'open' in rows[j]:
                    j += 1
                if j > i:
                    s = dict(hole=name, site=where, metres=round(float(holes.loc[b, 'h'])), open_winters=[r['winter'] for r in rows[i:j]], smallest_gaps_m=[r['open'] for r in rows[i:j]])
                    (ended if j < len(rows) else still).append(dict(s, closed=rows[j]['closed']) if j < len(rows) else s)
                i = j + 1
        out['at'][f'{line:.2f}'] = dict(taken_back=ended, not_taken_back=still)
        print(f'line {line:+.2f}: {len(ended)} spells in {len({e["hole"] for e in ended})} holes ended, the longest after {max(len(e["open_winters"]) for e in ended)} winters; {len(still)} have not')
        if line == 0:
            for e in ended + still:
                print('  ', e)
    json.dump(out, open(f'{OUT}/network.json', 'w'), indent=1)
