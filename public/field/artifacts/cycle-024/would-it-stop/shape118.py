#!/usr/bin/env python3
"""Reading 118, after the critique: would a better test tell sooner? The speed-up test asks only whether the loss grows. This one compares the two shapes: a loss that grows less and less against one that grows more and more.

    python3 shape118.py                  writes data118/shape.json from committed files alone (about a minute)

Not predicted: the convened reader of the paper pointed out on 31 December that "the best case" was the best case of one crude test.
Each made record is the whole record, from its first year (1979 or 1972) to n years after a stop with 2026, made anew from one of the accounts with its own swings. The reader fits both accounts to all of it by generalised least
squares, the memory of the swings known:
    harmless      a + b L(t), L late by tau (late118.lagged); a and b free. "knows": tau is given. "does not know": tau is free, 13 values from 0 to 1,000 years.
    runaway       r0 exp(g t) until 2026, then doubling every D years; r0, g and D free (g doubling in 8 to 80 years, D from 12 to 1,600 years).
The reading is how much better the runaway fits. The alarm line lies where at most 10 of 100 harmless records pass; where tau is not known, at most 10 of 100 for each of the five answer times. We ask from which year on the
runaway passes in at least 80 of 100. Checked against a shorter program of the reader's own (see results118.json).
Needs numpy.
"""
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import build115 as b
from late118 import lagged, TAUS, LONGEST, SOUND, FALSE

HERE = Path(__file__).resolve().parent
MADE, SEEDS, STOP, PACES, LIMIT, AT = 2000, (1185, 1, 2, 3, 4), 2026, (50, 100, 200), 300, (10, 25, 50, 57, 75, 84, 100, 150, 200, 300)
FREE = [0, 3, 6, 10, 20, 30, 50, 75, 100, 150, 300, 500, 1000]
G, D = np.log(2) / np.geomspace(8, 80, 16), np.geomspace(12, 1600, 26)


def white(x, rho):
    x = np.atleast_2d(x)
    return np.concatenate([np.sqrt(1 - rho * rho) * x[:, :1], x[:, 1:] - rho * x[:, :-1]], 1)


def job(arg):
    sheet, seed = arg; limit = LIMIT
    R = json.loads((HERE / "data115/records.json").read_text())["long"][sheet]
    T = {int(y): v for y, v in json.loads((HERE / "data118/warming.json").read_text())["years"].items()}
    fits = json.loads((HERE / "data118/late.json").read_text())["sheets"][sheet]["fits"]
    B = json.loads((HERE / "results115.json").read_text())["accounts"][f"long {sheet}"]["feeds"]
    first, rho = R["years"][0], B["rho"]; past = STOP - first + 1; years = np.arange(first, STOP + limit + 1); m = len(years)
    pace = float(np.polyfit(np.arange(1996, 2026), [T[v] for v in range(1996, 2026)], 1)[0])
    L = {tau: np.array([v for y, v in lagged(T, tau, STOP, pace, STOP + limit).items() if y >= first]) for tau in sorted({*TAUS, *FREE})}
    t = years - first; before, since = np.minimum(t, past - 1), np.maximum(years - STOP, 0)
    rng = np.random.default_rng([seed, len(sheet)]); s2 = B["sd"] ** 2
    truth = {("late", tau): fits[str(tau)]["a"] + fits[str(tau)]["b"] * L[tau] for tau in TAUS} | {("runs", d): B["r0"] * np.exp(B["growth"] * before + np.log(2) * since / d) for d in PACES}
    made = {k: white(v + b.ar1(MADE, m, rho, (fits[str(k[1])]["sd"] ** 2 if k[0] == "late" else s2), rng), rho) for k, v in truth.items()}
    one = white(np.ones(m), rho)[0]; lates = {tau: white(L[tau], rho)[0] for tau in L}
    left = {}
    for k, Y in made.items():
        total = np.cumsum(Y * Y, 1); y1 = np.cumsum(Y * one, 1); s11 = np.cumsum(one * one)
        rest = {}
        for tau, x in lates.items():
            s1x, sxx, yx = np.cumsum(one * x), np.cumsum(x * x), np.cumsum(Y * x, 1); det = s11 * sxx - s1x ** 2 + 1e-9
            rest[tau] = (total - (sxx * y1 ** 2 - 2 * s1x * y1 * yx + s11 * yx ** 2) / det)[:, past:]
        runs = np.full((MADE, limit), np.inf)
        for g in G:
            for d in D:
                x = white(np.exp(g * before + np.log(2) * since / d), rho)[0]
                np.minimum(runs, (total - np.cumsum(Y * x, 1) ** 2 / np.cumsum(x * x))[:, past:], out=runs)
        left[k] = {**{f"knows {tau}": (rest[tau] - runs) / s2 for tau in TAUS}, "does not know": (np.minimum.reduce([rest[tau] for tau in FREE]) - runs) / s2}

    def told(share):
        """The first year from which on the runaway passes in 80 of 100."""
        bad = np.flatnonzero(share < SOUND)
        return 1 if not len(bad) else None if bad[-1] + 2 > limit else int(bad[-1]) + 2
    out = {"knows": {}, "does_not_know": {}, "passing": {}}
    for tau in TAUS:
        line = np.percentile(left["late", tau][f"knows {tau}"], 100 - FALSE, axis=0)
        out["knows"][tau] = {d: told((left["runs", d][f"knows {tau}"] > line).mean(0) * 100) for d in PACES}
    line = np.max([np.percentile(left["late", tau]["does not know"], 100 - FALSE, axis=0) for tau in TAUS], 0)
    share = {d: (left["runs", d]["does not know"] > line).mean(0) * 100 for d in PACES}
    out["does_not_know"] = {d: told(share[d]) for d in PACES}
    out["passing"] = {d: [round(float(share[d][n - 1]), 1) for n in AT] for d in PACES}
    print(sheet, json.dumps(out), flush=True)
    return sheet, out


if __name__ == "__main__":
    jobs = [(sheet, seed) for seed in SEEDS for sheet in ("west", "greenland")]
    with ProcessPoolExecutor(2) as pool:
        runs = list(zip(jobs, pool.map(job, jobs)))
    got = {}
    for sheet in ("west", "greenland"):
        q = [r for (s, _), (_, r) in runs if s == sheet]; ends = lambda v: None if None in v else [min(v), int(np.median(v)), max(v)]
        got[sheet] = {"knows": {tau: {d: ends([r["knows"][tau][d] for r in q]) for d in PACES} for tau in TAUS}, "does_not_know": {d: ends([r["does_not_know"][d] for r in q]) for d in PACES},
                      "passing": {d: [round(float(np.mean(v)), 1) for v in zip(*(r["passing"][d] for r in q))] for d in PACES}}
    (HERE / "data118/shape.json").write_text(json.dumps({"made": MADE, "seeds": SEEDS, "stop": STOP, "longest": LIMIT, "alarm_line": f"at most {FALSE} of 100 harmless records", "tell": f"at least {SOUND} of 100 runaway records",
                                                          "years": "smallest, middle and largest of the five runs; null: not within the longest wait in at least one", "passing_at_years": AT, "sheets": got}, separators=(",", ":")) + "\n")
    print(json.dumps(got, indent=0))
