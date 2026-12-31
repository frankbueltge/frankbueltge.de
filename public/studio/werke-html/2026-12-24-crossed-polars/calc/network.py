"""CROSSED POLARS: how often a whole winter without a meeting was followed by one with, in the other holes of the network.

    python3 -I calc/network.py <folder of the unpacked release> <folder of this work>

For every borehole of the release: a running median over five days, a straight line between thermometers, 0.4 to at most 30 m. The old
ice begins where the rock stayed frozen from mid July to the end of October. A winter (October to September) has closed when on one day
no depth above that ice is at or above the line; it has stayed open when it has not and at least 180 of the days from December to June
were read. A hole's first winter is left out: drilling warms the rock. Holes without ice are left out. The count is made at five lines,
because the thermometers cannot hold 0.00 °C to a hundredth. Open winters count as one spell only when no unread winter lies between them.

Changed on 31 December 2026, after a second reading that counted the same thing without this program: eleven days in two holes are left out
on which every thermometer jumps at once, at every depth (BROKEN); a spell no longer runs across a winter that was not read; and for every
open winter the file says which thermometers held it open on the day the gap was smallest. Writes network.json.
"""
import glob, json, re, sys
from multiprocessing import Pool
import numpy as np
import pandas as pd

SRC, OUT = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
LINES = (-0.05, -0.02, 0.0, 0.02, 0.05)
BROKEN = {'LAP_1208': ('2024-07-29', '2024-08-05'), 'MUR_0299': ('2006-05-10', '2006-05-12')}
table = lambda stem: pd.read_csv(sorted(glob.glob(f'{SRC}/Data/{stem}_2*.csv'))[-1])


def one(job):
    b, g, name = job
    p = g.pivot_table(index='time', columns='depth', values='temp')
    p.columns = [round(float(c), 2) for c in p.columns]
    days = pd.date_range(p.index[0], p.index[-1])
    p = p.reindex(days)
    if name in BROKEN:
        p.loc[BROKEN[name][0]:BROKEN[name][1]] = np.nan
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
                w, top = v[winter][i], z[np.argmax(cold)] if cold.any() else 99
                rows.append(dict(winter=y, open=round(float(gap[i]), 1), ice_below=bool(cold.any()), by=[[float(a), round(float(x), 3)] for a, x in zip(c, w) if x >= line and .4 <= a < top]))
        out[line] = rows
    return int(b), out


if __name__ == '__main__':
    df = pd.read_csv(sorted(glob.glob(f'{SRC}/Data/bht_day_2*.csv'))[-1], usecols=['borehole_id', 'time', 'depth', 'temp'], parse_dates=['time'])
    holes, sites = table('borehole').set_index('id'), table('site').set_index('id')
    with Pool(2) as pool:
        res = pool.map(one, [(b, g, holes.loc[b, 'name']) for b, g in df.groupby('borehole_id')], chunksize=1)
    out = dict(what=__doc__.split('\n\n')[2].replace('\n', ' '), left_out_days=BROKEN, holes_read=len(res), at={})
    for line in LINES:
        ended, still, after = [], [], dict(closed=[], open=[])     # after: a winter that was read and follows two open ones
        for b, o in res:
            rows, i = o[line], 0
            if sum('closed' in r for r in rows) * 4 < len(rows) and not any(r.get('ice_below') for r in rows if 'open' in r):
                continue                          # no ice in this rock
            name, where = holes.loc[b, 'name'], sites.loc[holes.loc[b, 'site_id'], 'name']
            while i < len(rows):
                j = i
                while j < len(rows) and 'open' in rows[j] and (j == i or rows[j]['winter'] == rows[j - 1]['winter'] + 1):
                    j += 1
                if j > i:
                    s = dict(hole=name, site=where, metres=round(float(holes.loc[b, 'h'])), open_winters=[r['winter'] for r in rows[i:j]], smallest_gaps_m=[r['open'] for r in rows[i:j]], held_open_by_m_degrees=[r['by'] for r in rows[i:j]])
                    next_ = j < len(rows) and rows[j]['winter'] == rows[j - 1]['winter'] + 1
                    if next_:
                        ended.append(dict(s, closed=rows[j]['closed']))
                    else:
                        still.append(dict(s, then='a winter not read' if j < len(rows) else 'the end of the record'))
                    if j - i > 1:
                        after['open'] += [[name, r['winter']] for r in rows[i + 2:j]]
                        if next_:
                            after['closed'].append([name, rows[j]['winter']])
                i = max(j, i + 1)
        out['at'][f'{line:.2f}'] = dict(taken_back=ended, not_taken_back=still, the_next_winter_read_after_two_open_ones=after)
        print(f'line {line:+.2f}: {len(ended)} spells in {len({e["hole"] for e in ended})} holes ended, the longest after {max(len(e["open_winters"]) for e in ended)} winters; {len(still)} have not; after two open winters the next closed {len(after["closed"])} times and stayed open {len(after["open"])} times')
        if line == 0:
            for e in ended + still:
                print('  ', e)
    text = json.dumps(out, indent=1, ensure_ascii=False)
    for _ in range(3):                            # a list of numbers on one line
        text = re.sub(r'\[\s*((?:[^\[\]{}]|\[[^\[\]{}\n]*\]|\[(?:[^\[\]{}\n]|\[[^\[\]{}\n]*\])*\])*)\s*\]', lambda m: '[' + re.sub(r'\s*\n\s*', ' ', m.group(1)).strip() + ']', text)
    open(f'{OUT}/network.json', 'w', encoding='utf-8').write(text + '\n')
