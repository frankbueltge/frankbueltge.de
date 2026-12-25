"""CROSSED POLARS, the calculated part, step 1 of 4: from the PERMOS release to the series the calculation is fitted to.

    python3 -I calc/series.py <folder of the unpacked release> <scratch folder>

Reads Data/bht_day_*.csv for the Schilthorn: SCH_5198 (the first hole), SCH_5318 (the second), SCH_5000 and SCH_5200 (the two of
100 m on the same crest, for the deep ground only). Writes s.bin for fit.c and s.json for given.js.

The top of the calculation is the first hole's reading at 0.4 m, a running median over five days. Up to six unread days in a row are
bridged by a straight line. Longer gaps are filled with the mean of that day of the year (1998 to 2010 or 2011 to 2025) and marked:
after such a gap the fit begins anew from the readings, and a year with more than 60 such days is not given to anybody.
"""
import json, glob, sys
import numpy as np
import pandas as pd

SRC, OUT = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
df = pd.read_csv(sorted(glob.glob(f'{SRC}/Data/bht_day_2*.csv'))[-1], usecols=['borehole_id', 'time', 'depth', 'temp'], parse_dates=['time'])


def hole(b):
    p = df[df.borehole_id == b].pivot_table(index='time', columns='depth', values='temp')
    p.columns = [round(float(c), 2) for c in p.columns]
    return p


L, A, B, R = hole(16), hole(14), hole(15), hole(71)
days = pd.date_range('1998-11-06', '2025-09-30')
n = len(days)


def med(p, cols):
    q = p[cols].reindex(days)
    empty = q.isna().all(axis=1)
    q = q.rolling(5, center=True, min_periods=1).median()
    q[empty] = np.nan
    return q.round(3)


L.loc['2011-10-01':, 3.5] = np.nan               # the thermometers that read off, as in build.py
L.loc['2011-10-01':, 1.6] = np.nan
LC = [0.4, 0.8, 1.6, 2.0, 2.5, 3.0, 3.5, 4.0, 5.0, 7.0, 9.0, 10.0, 11.0, 13.0]
RC = [0.5, 1.0, 1.5, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0, 12.0, 13.0, 14.0, 15.0, 16.0, 17.0, 17.5, 20.0, 22.5]
left, right = med(L, LC).to_numpy(np.float32), med(R, RC).to_numpy(np.float32)
yearly = lambda p, keep: p[[c for c in p.columns if keep(c)]].groupby(p.index.year).mean().round(3)
deep5000 = yearly(A, lambda c: c in (15.0, 20.0, 25.0, 30.0, 40.0, 50.0, 60.0, 70.0, 80.0, 90.0, 100.0)).loc[2002]
deep5200 = yearly(B, lambda c: c >= 17)

top = pd.Series(left[:, 0].astype(float), index=days)
miss = top.isna()
size = miss.groupby((miss != miss.shift()).cumsum()).transform('sum')
early, doy = days.year < 2011, days.dayofyear
usual = lambda m: top[m].groupby(doy[m]).mean().rolling(15, center=True, min_periods=1).mean().reindex(doy).to_numpy()
fill = np.where(early, usual(early), usual(~early))
t, big = top.copy(), miss & (size > 6)
line = top.interpolate(limit_area='inside')
t[miss & (size <= 6)] = line[miss & (size <= 6)]
t[big] = fill[big.to_numpy()]
t = t.interpolate().bfill().ffill()
rt = pd.Series(right[:, 0].astype(float), index=days)
first = int(np.argmax(rt.notna().to_numpy()))
rt = rt.interpolate(limit_area='inside').fillna(0)
deep = np.full((n, 2), np.nan, np.float32)        # the hole of 100 m at 17 and 22 m, one value a year, held against the crest
for y in deep5200.index:
    m = (days.year == y) & (days.month == 7) & (days.day == 1)
    deep[m, 0], deep[m, 1] = deep5200.loc[y].get(17.0, np.nan), deep5200.loc[y].get(22.0, np.nan)

f32 = lambda a: np.asarray(a, np.float32)
with open(f'{OUT}/s.bin', 'wb') as f:
    np.array([n, len(LC), len(RC), first, len(deep5000)], np.int32).tofile(f)
    for a in (LC, RC, deep5000.index.to_numpy(float), deep5000.to_numpy(), t, rt):
        f32(a).tofile(f)
    big.to_numpy().astype(np.int32).tofile(f)
    for a in (left, right, deep):
        f32(a).tofile(f)
N = lambda a: [None if np.isnan(x) else round(float(x), 3) for x in a]
json.dump(dict(day0='1998-11-06', n=n, zl=LC, zr=RC, zd=[float(c) for c in deep5000.index], vd=N(deep5000), tl=N(t), tr=N(rt), seg=[int(x) for x in big],
               L=[N(r) for r in left], R=[N(r) for r in right], first=first), open(f'{OUT}/s.json', 'w'))
print(n, 'days; top unread', int(miss.sum()), 'of them in gaps of more than six days', int(big.sum()), '; second hole from day', first)
