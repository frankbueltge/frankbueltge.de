#!/usr/bin/env python3
"""Check 113: what the measured slope says about a tipping, and what it does not.

    python3 courses113.py

Two papers read a collapse, or none, out of the slope of the direct record (McCarthy 2025; Rahmstorf and Caesar 2026).
Both carry it on in a straight line. A current that nears a tipping does not fall in a straight line: in the equation of
Ditlevsen and Ditlevsen its level is edge + k * sqrt(T - t), with T the year it tips, whatever year the change began.
So at any time it loses (level - edge) / (2 (T - t)) a year, half of what a straight line to the edge would need.
Here the straight line, no change and that course are fitted to the 240 months, with noise that remembers the last month.
Then the dating method, on made records of three kinds: steady, slowing in a straight line, on that course to 2065.
Needs numpy, study 111's months (data111/) and calm113.json. Writes courses113.json. Seeds are fixed.

Corrected 2026-12-24 (reading 114): the monthly means taken here give the oceans on the course to 2065 too long a memory,
0.54 from one month to the next where the record has 0.33. The code and courses113.json stand as they ran; the counts that
hold are made by reading114.py and stand in lean114.json.
"""
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import build112 as c
import date112 as d
import ews111 as e

HERE = Path(__file__).resolve().parent
N = 240
T = c.START + (np.arange(N) + 0.5) / 12
MID = T - T.mean()
YEARS = np.arange(2028, 2301)


def misfit(y, X, phi):
    """Weighted sum of squares of y on the columns of X, AR(1) noise, first month kept."""
    w = lambda v: np.concatenate([[np.sqrt(1 - phi ** 2) * v[0]], v[1:] - phi * v[:-1]])
    A, b = np.column_stack([w(k) for k in X]), w(y)
    k = np.linalg.lstsq(A, b, rcond=None)[0]
    return float(((b - A @ k) ** 2).sum()), k


def slope(y):
    k, a = np.polyfit(MID, y, 1)
    r = y - k * MID - a
    phi = float((r[1:] * r[:-1]).sum() / (r ** 2).sum())
    se = np.sqrt((r ** 2).sum() / (N - 2) / (MID ** 2).sum() * (1 + phi) / (1 - phi))
    return {"sv_per_decade": 10 * float(k), "ci95": [10 * float(k - 1.96 * se), 10 * float(k + 1.96 * se)], "memory": phi}


def courses(y):
    """How much worse than the straight line each course fits, in units of log-likelihood; 1.92 is the usual bound.
    A course has one number to fit, its size, and the straight line two."""
    one, phi = np.ones(N), slope(y)["memory"]
    s, k = misfit(y, [one, MID], phi)
    worse = lambda v: (v - s) / (2 * s / N)
    out = {"line": {"at_2100": float(k[0] + k[1] * (2100 - T.mean())), "sv_per_decade": float(10 * k[1])},
           "no_change": worse(misfit(y, [one], phi)[0]), "five_sv_a_decade": worse(misfit(y + 0.5 * MID, [one], phi)[0]), "tipping": {}}
    for edge in (0, 2, 4, 6, 8, 10):
        fit = [misfit(y - edge, [np.sqrt(t - T)], phi) for t in YEARS]
        v = np.array([worse(f[0]) for f in fit])
        near = YEARS[v <= 1.92]                                # fits as well as the straight line does
        out["tipping"][edge] = {"best": int(YEARS[v.argmin()]), "from": int(near.min()), "to": None if near.max() == YEARS[-1] else int(near.max()),
                                "worse_in_2057": float(v[2057 - YEARS[0]]), "worse_in_2065": float(v[2065 - YEARS[0]]),
                                "k_in_2065": float(fit[2065 - YEARS[0]][1][0]),
                                "sv_per_decade_in_2065": float(10 * np.polyfit(MID, fit[2065 - YEARS[0]][1][0] * np.sqrt(2065 - T), 1)[0]),
                                "years": [[int(t), round(float(q), 3), round(float(f[1][0]), 4)] for t, q, f in zip(YEARS, v, fit) if t <= 2200]}
    return out


def with_edge(x, level, edge=6.0, grid=800):
    """build112.given_edge for many records at once: the likeliest year with the edge set, and the gain over no change."""
    q, years, gains = np.concatenate([[0.0], np.geomspace(1e-4, d.QMAX, grid)]), [], []
    for z in np.array_split(x, max(1, len(x) // 40)):
        mu, al, s2 = d.baseline(z[:, :c.K0])
        A = al / (2 * (level + mu - edge))
        v = d.nll(z[:, c.K0 - 1:], mu, al, s2, np.repeat(A[:, None], len(q), 1), np.repeat(q[None], len(z), 0), 0.0)
        j = np.argmin(np.where(np.isfinite(v), v, np.inf), 1)
        with np.errstate(divide="ignore"):
            years.append(np.where(q[j] > 0, c.START + c.K0 / 12 + (N - c.K0) / 12 / np.where(q[j] > 0, q[j], 1), np.inf))
        with np.errstate(invalid="ignore"):
            gains.append(v[:, 0] - v[np.arange(len(z)), j])
    return np.concatenate(years), np.concatenate(gains)


def falling(m, k, phi, s2, rng, steps=40, early=60):
    """The 2023 equation in sverdrups on the course that fits the measured slope: resting level 6 + k sqrt(2065 - t),
    memory and swing those of the record at its middle. Which records had fallen over is told beside."""
    al = -12 * np.log(phi)
    A = al / (2 * k * np.sqrt(2065 - T.mean()))
    dt, noise = 1 / (12 * steps), np.sqrt(2 * al * s2 / (1 - phi ** 2) / (12 * steps))
    x, gone, out = np.full(m, k * np.sqrt(2065 - T[0] + early / 12)), np.zeros(m, bool), np.empty((m, N))
    for i in range(-early, N):
        mean = 0
        for j in range(steps):
            rest2 = k * k * (2065 - (c.START + (i + (j + 0.5) / steps) / 12))
            x = x - A * (x * x - rest2) * dt + noise * rng.standard_normal(m)
            gone |= x < -np.sqrt(rest2)
            x = np.where(gone, -6.0, x)                         # a current that has fallen over stays down, at zero
            mean = mean + x / steps
        if i >= 0:
            out[:, i] = mean + 6
    return out, gone


def made(x, level, k, steep, m=2000):
    """Made records with this record's own swings: steady; slowing at the measured slope in a straight line, towards no
    edge; on the course of courses() to a tipping in 2065 at 6 Sv; and, since that course loses a little more over the
    measured years, a straight line as steep as it. The dating method on each, with the edge set at 6 Sv and as published;
    and how often its date tells a tipping from a straight line (the measured one, and the one as steep)."""
    f, rng = e.fit_autoregression(x), np.random.default_rng(1131)
    phi, s2, line = np.array(f["phi"]), f["sigma2"], slope(x)["sv_per_decade"] / 10 * MID
    noise = lambda: e.simulate_autoregression(phi, s2, m, N, rng)
    fall, gone = falling(m, k, float(phi[0]), s2, rng)
    out, years = {"records": m, "memory": phi.tolist(), "fallen_already": int(gone.sum())}, {}
    ask = {"edge_at_6": lambda z: with_edge(z, level), "as_published": lambda z: (lambda r: (r["tc"], r["nll_still"] - r["nll"]))(d.date(z, c.K0, c.START))}
    own = {how: float(f(x[None])[0][0]) for how, f in ask.items()}
    for name, y in (("steady", noise()), ("straight_line", noise() + line), ("tipping_2065", fall[~gone] - level),
                    ("straight_line_as_steep", noise() + steep / 10 * MID)):
        z = e.remove_calendar_mean(y)
        for how, f in ask.items():
            yr, gain = f(z)
            ok = np.isfinite(gain)
            yr, gain = yr[ok], gain[ok]
            years[name, how] = yr
            med = float(np.median(yr))
            out.setdefault(how, {})[name] = {"records": int(ok.sum()), "before_2100": float(100 * (yr < 2100).mean()), "within_ten_years_of_2065": float(100 * ((yr >= 2055) & (yr <= 2075)).mean()),
                                             "as_late_as_the_ocean": float(100 * (yr >= own[how]).mean()), "no_change_ruled_out": float(100 * (gain >= 1.92).mean()), "median_year": med if np.isfinite(med) else None}
    for how in ("edge_at_6", "as_published"):
        a = years["tipping_2065", how][:, None]
        out[how]["the_ocean"] = own[how]
        for key, name in (("told_apart_in_pairs", "straight_line"), ("told_apart_in_pairs_when_as_steep", "straight_line_as_steep")):
            b = years[name, how][None]
            out[how][key] = float(100 * ((a < b) + 0.5 * (a == b)).mean())
    return out


def job(a):
    name, x, level = a
    r = {"slope": slope(x), "courses": courses(x + level)}
    return name, {**r, "made": made(x, level, r["courses"]["tipping"][6]["k_in_2065"], r["courses"]["tipping"][6]["sv_per_decade_in_2065"])}


def main():
    doc, k = json.loads((HERE / "data111" / "rapid-monthly.json").read_text()), json.loads((HERE / "calm113.json").read_text())
    raw = np.array(doc["moc"])
    with ProcessPoolExecutor(2) as pool:
        out = dict(pool.map(job, [("all", e.remove_calendar_mean(raw[None])[0], float(raw.mean())), ("without_wind", np.array(k["anomaly"]), float(raw.mean()))]))
    for name, r in out.items():
        print(name, r["slope"], {a: b for a, b in r["courses"].items() if a != "tipping"})
        for edge, v in r["courses"]["tipping"].items():
            print("   edge", edge, {a: b for a, b in v.items() if a != "years"})
        for how in ("edge_at_6", "as_published"):
            for a, b in r["made"][how].items():
                print("   ", how, a, b)
    (HERE / "courses113.json").write_text(json.dumps(out) + "\n")


if __name__ == "__main__":
    main()
