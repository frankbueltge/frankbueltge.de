"""CROSSED POLARS, the calculated part, step 1 of 4: from the PERMOS release to the series the calculation is fitted to.

    python3 -I calc/series.py <folder of the unpacked release> <scratch folder>

Reads Data/bht_day_*.csv for the Schilthorn: SCH_5198 (the first hole), SCH_5318 (the second), SCH_5000 and SCH_5200 (the two of
100 m on the same crest, for the deep ground only). Writes s.bin for fit.c and s.json for given.js.

The top of the calculation is the first hole's reading at 0.4 m, a running median over five days. Up to six unread days in a row are
bridged by a straight line. Longer gaps are filled and marked: after such a gap the fit begins anew from the readings, and a year with
more than 60 such days is not given to anybody.

Corrected on 31 December 2026. A longer gap used to get the mean of that day of the year. In the summer of 2016 that gave the mountain
49 days of thaw which did not happen: the network's logger on the ground at the same hole (SCH_S011) read 0.00 on every one of them,
under melting snow. A gap is now filled with what that logger read, moved to meet the thermometer on the day before and the day after;
where the logger was not read either, with a straight line, if the gap has two ends and at most 60 days; else as before. Tried on the
same days of other years, in which both were read, the usual value misses the mean of such a gap by 0.5 to 3.2 degrees, the logger by
0.05 to 1.2 (python3 -I calc/series.py <release> <scratch> try).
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
g = pd.read_csv(sorted(glob.glob(f'{SRC}/Data/gst_day_2*.csv'))[-1], usecols=['gst_loc_id', 'time', 'temp'], parse_dates=['time'])
ground = g[g.gst_loc_id == 10].set_index('time').temp.reindex(days)          # SCH_S011, 0.2 m deep, at the coordinates of SCH_5198
hole_ = ground.isna()
ground = ground.interpolate(limit_area='inside').where(~hole_ | (hole_.groupby((hole_ != hole_.shift()).cumsum()).transform('sum') <= 6))


def bridge(a, b, how):
    """the unread days a to b (numbers of days), from the logger or by a straight line, to meet the readings of a - 1 and b + 1"""
    if a < 1 or b > n - 2 or np.isnan(top.iloc[a - 1]) or np.isnan(top.iloc[b + 1]):
        return None
    w = np.arange(1, b - a + 2) / (b - a + 2)
    q = ground.iloc[a - 1:b + 2].to_numpy() if how == 'logger' else np.zeros(b - a + 3)
    return None if np.isnan(q).any() else q[1:-1] + (top.iloc[a - 1] - q[0]) * (1 - w) + (top.iloc[b + 1] - q[-1]) * w


filled = []
for k, q in big[big].groupby((big != big.shift()).cumsum()[big]):
    a, b = days.get_loc(q.index[0]), days.get_loc(q.index[-1])
    by, v = 'logger', bridge(a, b, 'logger')
    if v is None and b - a < 60:
        by, v = 'line', bridge(a, b, 'line')
    if v is None:
        by, v = 'usual', fill[a:b + 1]
    t.iloc[a:b + 1] = np.round(v, 3)
    filled.append((str(days[a].date()), str(days[b].date()), b - a + 1, by, round(float(np.nanmean(fill[a:b + 1])), 2), round(float(np.nanmean(v)), 2)))
t = t.interpolate().bfill().ffill()
if 'try' in sys.argv:                              # the three ways on the same days of the other years, where all three can be tried
    for a, b, *_ in filled:
        a, b, miss_by = pd.Timestamp(a), pd.Timestamp(b), []
        if (b - a).days >= 60:
            continue
        for y in range(1999, 2026):
            c, e = a + pd.DateOffset(years=y - a.year), b + pd.DateOffset(years=y - a.year)
            if y == a.year or c <= days[0] or e >= days[-1] or top.loc[c:e].isna().any():
                continue
            i, j = days.get_loc(c), days.get_loc(e)
            others = (early if y < 2011 else ~early) & ~((days >= c) & (days <= e))
            u, v = top[others].groupby(doy[others]).mean().rolling(15, center=True, min_periods=1).mean().reindex(doy[i:j + 1]).to_numpy(), top.iloc[i:j + 1].mean()
            x = [bridge(i, j, 'line'), bridge(i, j, 'logger')]
            if x[0] is not None and x[1] is not None:
                miss_by.append([u.mean() - v, x[0].mean() - v, x[1].mean() - v])
        m = np.sqrt((np.array(miss_by) ** 2).mean(0))
        print(a.date(), b.date(), f'tried in {len(miss_by)} years: usual {m[0]:.2f}, line {m[1]:.2f}, logger {m[2]:.2f} degrees off')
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
               L=[N(r) for r in left], R=[N(r) for r in right], first=first,
               filled=[dict(zip(('from', 'to', 'days', 'by', 'mean_as_first_filled', 'mean'), f)) for f in filled]), open(f'{OUT}/s.json', 'w'))
print(n, 'days; top unread', int(miss.sum()), 'of them in gaps of more than six days', int(big.sum()), '; second hole from day', first)
for f in filled:
    print('  %s to %s, %d days, by the %s; mean as filled before %.2f, now %.2f' % (f[0], f[1], f[2], f[3], f[4], f[5]))
