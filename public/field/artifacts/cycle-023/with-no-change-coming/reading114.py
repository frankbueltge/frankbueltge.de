#!/usr/bin/env python3
"""Reading 114: four kinds of made ocean with this record's own swings, dated once more and read on to 2064.

    python3 reading114.py lean     repairs check 113's table: the dating method on four kinds of ocean
    python3 reading114.py on       the seven tests on the same four kinds after 20, 30, 40, 50 and 60 years
    python3 reading114.py all      both

Predictions: PREDICTIONS114.md. All four kinds come from one function, in sverdrups, read once a month, and have the
record's own mean, variance and memory (one month to the next) in the middle of the measured years:

steady     drawn to one level
thinning   drawn to a level that falls in a straight line at the measured slope; its swings stay as they are
slowing    the same line, and the pull back weakens in proportion to the level; no edge anywhere
tipping    the equation of Ditlevsen and Ditlevsen on the course of courses113.py: its level 6 + k sqrt(2065 - t)

courses113.py made the tipping kind as means over each month, which gave it a memory of 0.54 where the record has 0.33.
Here every kind is read at one moment of the month, as study 111 reads the equation. Needs numpy, data111/, calm113.json
and results113.json. Writes lean114.json and on114.json. Seeds are fixed.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import build112 as c
import courses113 as k113
import date112 as d
import ews111 as e

HERE = Path(__file__).resolve().parent
KINDS = ("steady", "thinning", "slowing", "tipping")
MIDDLE = c.START + 10.0
YEARS = (20, 30, 40, 50, 60)
END, EDGE, STEPS, EARLY = 2065.0, 6.0, 40, 60


def oceans(kind, m, months, level, slope, k, phi, var, rng):
    """m records of one kind, monthly from April 2004, and the month in which each fell over (never: a large number).
    level: the mean in the middle of the measured years; slope in Sv a year; k: the size of the course to the edge."""
    pull = -12 * np.log(phi)                                   # the pull back that gives this memory over one month
    push = np.sqrt(2 * pull * var)
    dt = 1 / (12 * STEPS)
    rest = (lambda t: level) if kind == "steady" else (lambda t: level + slope * (t - MIDDLE))
    A = pull / (2 * k * np.sqrt(END - MIDDLE))
    t0 = c.START - EARLY / 12
    x = np.full(m, EDGE + k * np.sqrt(END - t0) if kind == "tipping" else rest(t0)) + rng.standard_normal(m) * np.sqrt(var)
    fell, out = np.full(m, 10 ** 6), np.empty((m, months))
    for i in range(-EARLY, months):
        for j in range(STEPS):
            t = c.START + (i + j / STEPS) / 12
            e_ = rng.standard_normal(m) * push * np.sqrt(dt)
            if kind == "tipping":
                y, r2 = x - EDGE, k * k * max(END - t, 0.0)
                y = y - A * (y * y - r2) * dt + e_
                now = (y < -np.sqrt(r2) - 1e-9) & (fell == 10 ** 6)
                fell[now] = max(i, 0)
                x = np.where(fell < 10 ** 6, 0.0, y + EDGE)      # a current that has fallen over stays down
            else:
                a = pull * (rest(t) / level if kind == "slowing" else 1.0)
                x = x - a * (x - rest(t)) * dt + e_
        if i >= 0:
            out[:, i] = x
    return out, fell


def record(wind):
    """The direct record's anomalies, their fit, the mean, the slope and the course to 2065 that fits it."""
    raw = np.array(json.loads((HERE / "data111" / "rapid-monthly.json").read_text())["moc"])
    x = e.remove_calendar_mean(raw[None])[0] if wind else np.array(json.loads((HERE / "calm113.json").read_text())["anomaly"])
    f = e.fit_autoregression(x)
    phi = float(f["acf"][1])                                   # the memory from one month to the next, whatever the order
    course = json.loads((HERE / "results113.json").read_text())["courses"]["all" if wind else "without_wind"]["tipping"]["6"]
    return x, {"level": float(raw.mean()), "slope": k113.slope(x)["sv_per_decade"] / 10, "k": course["k_in_2065"],
               "phi": phi, "var": float(f["variance"])}


def swings(x):
    """Variance and memory over the middle five years of the measured twenty, the course of the mean taken out."""
    z = x[:, 90:150] - x[:, 90:150].mean(0)
    v = float((z * z).mean())
    return {"variance": v, "memory": float((z[:, 1:] * z[:, :-1]).mean() / v)}


def share(hit):
    if not len(hit):                                           # nobody left to read
        return {"sounds": 0, "records": 0, "share": None, "ci95": None}
    p, n = float(np.mean(hit)), len(hit)
    z, den = 1.96, 1 + 1.96 ** 2 / n
    mid, half = (p + z * z / (2 * n)) / den, z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return {"sounds": int(np.sum(hit)), "records": n, "share": 100 * p, "ci95": [100 * (mid - half), 100 * (mid + half)]}


def pairs(a, b):
    """How often a drawn from the first is larger than b drawn from the second; ties count half."""
    if not len(a) or not len(b):
        return None
    a, b = np.sort(a), np.sort(b)
    return float(100 * (np.searchsorted(b, a, "left") + np.searchsorted(b, a, "right")).mean() / (2 * len(b)))


def lean(arg):
    wind, seed, m = arg
    x, p = record(wind)
    ask = {"as_published": lambda z: (lambda r: (r["tc"], r["nll_still"] - r["nll"]))(d.date(z, c.K0, c.START)),
           "edge_at_6": lambda z: k113.with_edge(z, p["level"])}
    out = {"settings": p, "records": m, "the_ocean": {}, "kinds": {}}
    own, years = {}, {}
    for how, f in ask.items():
        yr, gain = f(x[None])
        own[how] = float(yr[0])
        out["the_ocean"][how] = {"year": own[how], "gain": float(gain[0])}
    for i, kind in enumerate(KINDS + ("thinning as steeply as the course",)):
        q = dict(p)
        if i == 4:                                             # the course loses a little more than the measured slope
            t = c.START + (np.arange(240) + 0.5) / 12
            q["slope"] = float(np.polyfit(t, p["k"] * np.sqrt(END - t), 1)[0])
        y, fell = oceans(kind.split()[0], m, 240, rng=np.random.default_rng(seed + i), **q)
        row = {"fallen_already": int((fell < 240).sum()), "swings": swings(y[fell >= 240]), "slope": q["slope"]}
        z = e.remove_calendar_mean(y[fell >= 240] - p["level"])
        for how, f in ask.items():
            yr, gain = f(z)
            ok = np.isfinite(gain)
            yr, gain = yr[ok], gain[ok]
            years[kind, how] = yr
            row[how] = {"as_late_as_the_ocean": share(yr >= own[how]), "before_2100": share(yr < 2100),
                        "no_change_ruled_out": share(gain >= 1.92),
                        "median_year": float(np.median(yr)) if np.isfinite(np.median(yr)) else None}
        out["kinds"][kind] = row
    out["told_apart_in_pairs"] = {how: {kind: pairs(-years["tipping", how], -years[kind, how]) for kind in out["kinds"] if kind != "tipping"} for how in ask}
    return out


def sound(arg):
    x, seed, copies, ref = arg
    return e.run_tests(x, seed, copies, b14_reference=ref)[:, :7]


def on(pool, m=2000, copies=199, seed=1142):
    x, p = record(True)
    made = {kind: oceans(kind, m, 720, rng=np.random.default_rng(seed + i), **p) for i, kind in enumerate(KINDS)}
    out = {"settings": p, "records": m, "copies": copies, "tests": e.TESTS, "readings": []}
    first = {kind: np.full(m, 99) for kind in KINDS}
    for yi, years in enumerate(YEARS):
        n = 12 * years
        rng = np.random.default_rng(seed + 100 + yi)
        ref = e.b14_null(None, n, e.settings(n), 20000, rng)
        row, score = {"year": 2004 + years, "months": n, "kinds": {}}, {}
        for i, kind in enumerate(KINDS):
            y, fell = made[kind]
            up = np.flatnonzero(fell >= n)
            z = e.remove_calendar_mean(y[up, :n])
            jobs = [(part, seed + 1000 * (yi + 1) + 100 * i + j, copies, ref) for j, part in enumerate(np.array_split(z, max(1, len(z) // 100))) if len(part)]
            s = np.concatenate(list(pool.map(sound, jobs)) + [np.zeros((0, 7), int)])
            score[kind] = s.sum(1)
            hit = score[kind] > 0
            new = up[hit]
            first[kind][new] = np.minimum(first[kind][new], yi)
            row["kinds"][kind] = {"fallen_already": int(m - len(up)), "any_of_seven": share(hit), "each": [float(100 * v) for v in s.mean(0)] if len(s) else None,
                                  "how_many_of_seven": np.bincount(score[kind], minlength=8).tolist()}
        row["tipping_told_apart_in_pairs"] = {kind: pairs(score["tipping"], score[kind]) for kind in KINDS[:3]}
        out["readings"].append(row)
        print(row["year"], {k: (v["fallen_already"], v["any_of_seven"]["share"]) for k, v in row["kinds"].items()}, row["tipping_told_apart_in_pairs"], flush=True)
    fell = made["tipping"][1]
    done = fell < 720
    out["first_alarm"] = {kind: share(first[kind] < 99) for kind in KINDS}
    out["fell_by_march_2064"] = {"records": int(done.sum()), "with_an_alarm_at_a_reading_before": share(first["tipping"][done] < 99),
                                 "alarm_only_at_the_first_reading": share(first["tipping"][done] == 0),
                                 "never_read_after_2024": int((fell[done] < 360).sum()),
                                 "year_quantiles": {q: float(c.START + np.quantile(fell[done], v) / 12) for q, v in (("p05", .05), ("p50", .5), ("p95", .95))}}
    return out


def main(what):
    with ProcessPoolExecutor(4) as pool:
        if what in ("lean", "all"):
            a, b = pool.map(lean, [(True, 1141, 2000), (False, 1161, 2000)])
            (HERE / "lean114.json").write_text(json.dumps({"with_wind": a, "without_wind": b}) + "\n")
            for r in (a, b):
                print(r["settings"], r["the_ocean"], r["told_apart_in_pairs"])
                for kind, v in r["kinds"].items():
                    print("  ", kind, v["fallen_already"], v["swings"], {h: (round(v[h]["as_late_as_the_ocean"]["share"], 1), round(v[h]["before_2100"]["share"], 1), v[h]["median_year"]) for h in ("as_published", "edge_at_6")})
        if what in ("on", "all"):
            (HERE / "on114.json").write_text(json.dumps(on(pool)) + "\n")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "all")
