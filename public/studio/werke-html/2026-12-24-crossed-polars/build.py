"""CROSSED POLARS: from the PERMOS release of 2026 to data.js and summary.json.

    python3 -I build.py <folder of the unpacked release> <folder of this work>

What is read: Data/bht_day_*.csv (ground temperature, daily means), Data/alt_*.csv (the network's own thaw depths),
for two boreholes in the Schilthorn: SCH_5198 (id 16, since November 1998, 14 m deep, thermometers to 13 m) and
SCH_5318 (id 71, since August 2019, read here to 22.5 m), about twenty metres apart.

What is done to it, all of it:
  1. Four thermometers of SCH_5198 are left out of the picture. Three read off when their neighbours stood at the melting
     point: 1.2 m throughout, 1.6 m and 3.5 m from October 2011 on. The fourth, 13.7 m, was read only until August 2001.
     Where two thermometers of SCH_5318 hang a centimetre apart, the upper one is taken.
  2. A running median over five days takes out single wrong days, and is rounded to thousandths. Nothing else is smoothed,
     nothing is corrected. winters_daily counts once more without it, from each day's reading as published.
  3. Between thermometers the temperature is drawn as a straight line. A day without readings stays without readings.
A depth counts as frozen when that line lies below 0.00 °C. The network draws its line for the thaw depth at 0 °C too, but
counts 0.00 itself as frozen; winters_zero_frozen counts so.

The frost and the old ice have met ("closed") on a day when no depth from 0.4 m down to the lowest thermometer is at or
above zero. summary.json holds every such day as counted here, and the same count with all thermometers left in (until 31 December
2026 that second count was made without the median, and mixed two questions).
"""
import base64, csv, glob, json, sys
import numpy as np
import pandas as pd

SRC, OUT = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/')
DAY0 = pd.Timestamp('1998-11-06')
DAYS = pd.date_range(DAY0, '2025-09-30')
HOLES = {
    'left': dict(id=16, name='SCH_5198', bottom=13.0, out=[(1.2, '1998-01-01'), (1.6, '2011-10-01'), (3.5, '2011-10-01'), (13.7, '1998-01-01')]),
    'right': dict(id=71, name='SCH_5318', bottom=22.5, out=[]),
}
STEP, TOP = 0.1, 0.4


def path(stem):
    return sorted(glob.glob(f'{SRC}/Data/{stem}_2*.csv'))[-1]


def read():
    df = pd.read_csv(path('bht_day'), usecols=['borehole_id', 'time', 'depth', 'temp'], parse_dates=['time'])
    out = {}
    for key, h in HOLES.items():
        g = df[df.borehole_id == h['id']].pivot_table(index='time', columns='depth', values='temp')
        keep, last = [], -9.0
        for c in g.columns:                      # twin thermometers a centimetre apart: the upper one
            if float(c) - last >= 0.045:
                keep.append(c)
                last = float(c)
        g = g[keep].reindex(DAYS)
        g.columns = [round(float(c), 2) for c in keep]
        out[key] = g
    return out


def clean(g, h, median=True):
    g = g[[c for c in g.columns if c <= h['bottom'] + 0.8]].copy()
    empty = g.isna().all(axis=1)
    for c, since in h['out']:
        if c in g.columns:
            g.loc[since:, c] = np.nan
    if median:
        g = g.rolling(5, center=True, min_periods=1).median()
    g[empty] = np.nan
    g = g[[c for c in g.columns if g[c].notna().any() and c <= h['bottom']]]
    few = g.notna().sum(axis=1) < 5
    g[few] = np.nan
    return g.round(3) + 0.0 if median else g       # thousandths, as data.js carries them: page and summary count from the same figures


def lines(g, bottom):
    """Temperature every ten centimetres: days x depths."""
    z = np.round(np.arange(0, round(bottom / STEP) + 1) * STEP, 1)
    v, c = g.to_numpy(float), np.array(g.columns, float)
    t = np.full((len(g), len(z)), np.nan)
    for k in range(len(g)):
        ok = ~np.isnan(v[k])
        if ok.sum() >= 5 and c[ok][-1] >= bottom - 2.6:
            t[k] = np.interp(z, c[ok], v[k][ok])
    return z, t


def winters(z, t, zero_thawed=True):
    """For every winter: the first closed day, how many, or the smallest gap; and the state on New Year's Day."""
    use = z >= TOP - 1e-9
    read_, thaw = ~np.isnan(t[:, 20]), (t[:, use] >= 0) if zero_thawed else (t[:, use] > 0)
    gap = np.where(read_, thaw.sum(1) * STEP, np.nan)
    rows = []
    for y in range(1999, 2026):
        a = max(0, (pd.Timestamp(f'{y - 1}-10-01') - DAY0).days)
        b = (pd.Timestamp(f'{y}-09-30') - DAY0).days
        s = gap[a:b + 1]
        r = dict(winter=y, days_read=int((~np.isnan(s)).sum()))
        if r['days_read'] == 0:
            r['state'] = 'not read'
        elif np.nanmin(s) == 0:
            i = np.where(s == 0)[0]
            r.update(state='closed', closed=str(DAYS[a + i[0]].date()), last_closed_day=str(DAYS[a + i[-1]].date()), days_closed=int(len(i)))
            before = s[:i[0]]
            r['read_the_day_before'] = bool(len(before) and not np.isnan(before[-1]))
        else:
            i = int(np.nanargmin(s))
            r.update(state='open', smallest_gap_m=round(float(s[i]), 1), smallest_gap_day=str(DAYS[a + i].date()))
        j = (pd.Timestamp(f'{y}-01-01') - DAY0).days
        r['new_year'] = 'not read' if np.isnan(gap[j]) else ('closed' if gap[j] == 0 else 'open')
        if r['new_year'] != 'not read':
            r['new_year_warmest'] = round(float(np.nanmax(t[j, use])), 4)
        if r['new_year'] == 'open':
            r['new_year_gap_m'] = round(float(gap[j]), 1)
            r['new_year_open_to_the_foot'] = bool(t[j, -1] >= 0)
        rows.append(r)
    return rows


def deepest(z, t):
    """The drawn thaw depth of every year (last crossing of zero, January to December), to hold against the network's."""
    out = {}
    for y in range(1998, 2026):
        m = np.array(DAYS.year == y)
        k = np.where((t[m] >= 0).any(0))[0]
        if len(k):
            out[y] = round(float(z[k[-1]]), 1)
    return out


def foot(t):
    """The first day on which the lowest depth of the hole reads thawed, and the warmest it got before it froze again."""
    k = np.where(t[:, -1] >= 0)[0]
    if not len(k):
        return None
    end = k[0] + int(np.argmax(~(t[k[0]:, -1] >= 0))) if (~(t[k[0]:, -1] >= 0)).any() else len(t)
    return dict(first_thawed=str(DAYS[k[0]].date()), until=str(DAYS[end - 1].date()), warmest=round(float(np.nanmax(t[k[0]:end, -1])), 3))


raw = read()
alt = {}
with open(path('alt'), newline='') as fh:
    alt_rows = list(csv.DictReader(fh))
data, summary = {}, dict(day0=str(DAY0.date()), last_day=str(DAYS[-1].date()), rule='frozen below 0.00 °C; closed when no depth from 0.4 m to the lowest thermometer is at or above it')
for key, h in HOLES.items():
    g = clean(raw[key], h)
    first = int(np.where(g.notna().any(axis=1))[0][0])
    q = np.where(g.isna(), -32768, np.round(g.fillna(0) * 1000)).astype('<i2')[first:]
    data[key] = dict(name=h['name'], first=first, days=int(q.shape[0]), depths=[float(c) for c in g.columns], bottom=h['bottom'],
                     t=base64.b64encode(q.tobytes()).decode())
    z, t = lines(g, h['bottom'])
    _, t_all = lines(clean(raw[key], dict(h, out=[])), h['bottom'])
    _, t_day = lines(clean(raw[key], h, median=False), h['bottom'])
    runs, start = [], None
    unread = np.isnan(t[:, 20])
    for i in range(first, len(DAYS) + 1):
        if i < len(DAYS) and unread[i]:
            start = i if start is None else start
        elif start is not None:
            if i - start >= 20:
                runs.append([str(DAYS[start].date()), str(DAYS[i - 1].date()), i - start])
            start = None
    summary[key] = dict(hole=h['name'], left_out=[[c, s] for c, s in h['out']], winters=winters(z, t), winters_all_thermometers=winters(z, t_all), winters_daily=winters(z, t_day),
                        winters_zero_frozen=winters(z, t, zero_thawed=False), foot=foot(t),
                        not_read_20_days_or_more=runs, drawn_thaw_depth_m=deepest(z, t),
                        network_thaw_depth_m={r[k_year]: float(r[k_alt]) for r in alt_rows
                                              for k_year in ['year'] for k_alt in ['alt'] if r.get('borehole_id') == str(h['id']) and r.get(k_alt)},
                        network_thaw_depth_day={r['year']: r['date'] for r in alt_rows if r.get('borehole_id') == str(h['id']) and r.get('alt')})

with open(f'{OUT}/data.js', 'w') as fh:
    fh.write('/* Ground temperature in two boreholes of the Schilthorn, thousandths of a degree, day by day; made by build.py from\n'
             '   PERMOS 2026: PERMOS Database. Swiss Permafrost Monitoring Network, Davos and Fribourg, Switzerland. DOI:10.13093/permos-2026-01 (CC BY 4.0). */\n')
    fh.write('window.MOUNTAIN = ' + json.dumps(dict(day0=str(DAY0.date()), last=len(DAYS) - 1, **data)) + ';\n')
with open(f'{OUT}/summary.json', 'w') as fh:
    json.dump(summary, fh, indent=1)
for key in HOLES:
    print(key, data[key]['name'], data[key]['depths'], data[key]['days'])
    for a, b in zip(summary[key]['winters'], summary[key]['winters_all_thermometers']):
        if a['state'] != 'not read':
            print(a['winter'], a['state'], a.get('closed', a.get('smallest_gap_m')), a.get('days_closed', a.get('smallest_gap_day')), '| NY', a['new_year'], a.get('new_year_gap_m', ''), '| all:', b['state'], b.get('closed', b.get('smallest_gap_m')), 'NY', b['new_year'])
    print('drawn', summary[key]['drawn_thaw_depth_m'])
    print('network', summary[key]['network_thaw_depth_m'])
