#!/usr/bin/env python3
"""Reading 118, owed from check 117: how often the seven tests sound by chance on made monthly sea ice, with the second code of check 113.

    python3 chance118.py                  writes data118/chance.json from data116/seaice.json

The tests are those of ../../cycle-023/with-no-change-coming/rates113.py (written there from the papers' words, not from the first code), run at the length of the two ice records. The made sea is made here again
as well: a straight line plus an autoregression (Yule-Walker, order 1 to 12 by BIC) fitted to the monthly anomalies, nothing coming. Two ways of levelling: each calendar month's mean, or its own line, taken off.
Three readings of the method of 2023, whose paper leaves the choice open: the first years keep their slope and the alarm line stands two of their standard errors above them (as in our first code); the same with the
slope taken off the first years too; and the stricter one, two standard errors of the first years and two of the last. Which tests sound on the measured seas is taken from data117/again.json (second code, 10,000 copies)
for five of the seven, and computed here for the two of 2023, which need no copies.
Needs numpy and scipy.
"""
import json, sys, types
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "cycle-023/with-no-change-coming"))
sys.modules.setdefault("netCDF4", types.SimpleNamespace(Dataset=None))       # only the reader of the Atlantic file needs it
import rates113 as R
import second113 as S

MADE = 2000
S.anomalies = lambda x: x                                                     # the levelling is done here


def record(name, last):
    rows = [r for r in json.loads((HERE / "data116/seaice.json").read_text())[name]["months"] if 1979 <= r[0] <= last]
    a = np.full((last - 1978, 12), np.nan)
    for y, m, v, n in rows:
        if n >= 10:
            a[y - 1979, m - 1] = v
    d = (a - np.nanmean(a, 0)).ravel(); hole = np.isnan(d); d[hole] = np.interp(np.flatnonzero(hole), np.flatnonzero(~hole), d[~hole])
    return d + np.tile(np.nanmean(a, 0), len(a))


def level(x, how):
    a = x.reshape(-1, 12); t = np.arange(len(a)) - (len(a) - 1) / 2
    a = a - a.mean(0)
    return (a - (np.outer(t, t @ a / (t @ t)) if how == "lines" else 0)).ravel()


def swings(x):
    n = len(x); c = np.array([(x[k:] * x[:n - k]).sum() / n for k in range(13)]); best = None
    for p in range(1, 13):
        phi = np.linalg.solve(c[np.abs(np.subtract.outer(np.arange(p), np.arange(p)))], c[1:p + 1]); s2 = c[0] - phi @ c[1:p + 1]
        if best is None or n * np.log(s2) + p * np.log(n) < best[0]:
            best = (n * np.log(s2) + p * np.log(n), p, phi, s2)
    return best[1:]


def make(x, how, rng):
    n = len(x); a = level(x, how); t = np.arange(n) - (n - 1) / 2; line = (a @ t) / (t @ t) * t if how == "means" else 0
    p, phi, s2 = swings(a - line)
    e = rng.standard_normal((MADE, n + 400)) * np.sqrt(s2); y = np.zeros_like(e)
    for i in range(p, n + 400):
        y[:, i] = y[:, i - p:i][:, ::-1] @ phi + e[:, i]
    return np.stack([level(r, how) for r in y[:, 400:] + line]), p


RULES = {"first years keep their slope": [9, 10], "slope taken off the first years": [5, 6], "stricter": [7, 8]}      # places in what rates113.one returns


def one(a):
    R.N = len(a[0])
    return R.one(a)


def above(x):
    """How many standard errors the last window stands above the first years, by each rule; the line is at 2."""
    n = len(x); w, b = round(n * 50 / 151), round(n * 54 / 151); out = {}

    def q(z):
        al, T, g = -np.log(np.clip(S.ac1(z), 1e-6, 1)) / S.DT, len(z) * S.DT, z.var()
        return (g, np.sqrt(2 * g * g / (al * T))), (S.ac1(z), np.sqrt(2 * al * S.DT ** 2 / T))
    last, first, raw = q(S.flat(S.windows(x, w)[-1])), q(S.flat(x[:b])), q(x[:b] - x[:b].mean())
    for rule in RULES:
        base = raw if rule.startswith("first") else first
        out[rule] = [round(float((v - V) / (E + (e if rule == "stricter" else 0))), 2) for (v, e), (V, E) in zip(last, base)]
    return out


def main():
    out = {"made": MADE, "copies": R.COPIES, "tests": ["B14 variance", "B14 autocorrelation", "B23 variance", "B23 autocorrelation", "B23 restoring rate", "DD23 variance", "DD23 autocorrelation"]}
    with ProcessPoolExecutor(2) as pool:
        for name, last in (("antarctic", 2015), ("arctic", 2025)):
            x = record(name, last); R.N = len(x)
            for how in ("means", "lines"):
                rng = np.random.default_rng([118, last, len(how)]); lim = R.limits(rng); Y, p = make(x, how, rng)
                got = np.array(list(pool.map(one, [(y, 118000 + i, lim) for i, y in enumerate(Y)], chunksize=20)))
                again = json.loads((HERE / "data117/again.json").read_text())[f"{name} {last}"][how]["second code"]
                five = [again[k]["sounds"] for k in ("B14 var", "B14 ac1", "B23 var", "B23 ac1", "B23 rate")]; errors = above(level(x, how))
                row = {"months": len(x), "order": p}
                for rule, k in RULES.items():
                    here = five + [v > 2 for v in errors[rule]]; n = sum(here); g = got[:, [0, 1, 2, 3, 4] + k]; c = g.sum(1)
                    row[rule] = {"on_the_record": n, "which": [t for t, v in zip(out["tests"], here) if v], "standard_errors_above_where_2_are_needed": errors[rule], "each": [round(float(v) * 100, 1) for v in g.mean(0)],
                                 "any": round(float((c > 0).mean() * 100), 1), "as_many_or_more": round(float((c >= max(n, 1)).mean() * 100), 1), "counts": [int(v) for v in np.bincount(c, minlength=8)]}
                out.setdefault(f"{name} {last}", {})[how] = row
                print(name, how, json.dumps(row), flush=True)
    (HERE / "data118/chance.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
