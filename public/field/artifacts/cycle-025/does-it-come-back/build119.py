"""Study 119: how often the published sign of a forest losing its recovery sounds on forests made to lose nothing.

  python3 build119.py reduce DIR RAINDIR   the authors' files and the monthly rain, cut to the forest's cells -> data119/*.npz (needs netCDF4)
  python3 build119.py gate                 the published figures again, from data119 alone
  python3 build119.py spans | dryness | swings   the count for every choice of years; the trend of the rain; the swings and the satellites
  python3 build119.py made KIND            one kind of made forests -> data119/made-KIND.json; KIND: nothing, drying, strength, satellites, losing, waves
  python3 build119.py results              everything into results119.json and the page's data
Everything after `reduce` needs numpy and numba, the drying also statsmodels. Definitions are fixed in PREDICTIONS119.md. Seeds are fixed.
"""
import base64, hashlib, json, sys
from pathlib import Path
import numpy as np
import numba
import forest119 as f

numba.set_num_threads(4)
HERE = Path(__file__).resolve().parent
DATA = HERE / "data119"
SEED, COPIES = 119, 10000
PRINTED = {"count_2003": 76.2, "count_full": 77.8, "cells": 6369, "tau_2003": 0.913, "tau_full": 0.589, "p_full": 0.006}
FROM = f.end(2003)
YEARS = list(range(1996, 2010))                                 # first windows a reader may choose: January of these years
LOW = [k for k in range(f.WINDOWS) if f.end(1997) <= k <= f.end(2006, 12)]
DELAYS, DRIVERS = (0, 3, 6, 12, 24), ("rain", "deficit")
RAIN_FROM = 1986


def reduce(folder, rain):
    import netCDF4
    p = Path(folder)
    g = lambda name, var: np.ma.filled(netCDF4.Dataset(p / name)[var][:].astype(float), np.nan)
    basin = g("Amazon_Basin_Mask.nc", "Amazon Basin Mask")
    leaves, people = g("BL_2001_fraction.nc", "BL Frac"), g("HLU_fraction.nc", "HLU Frac")
    forest = np.isfinite(basin) & (leaves >= 80) & (np.nansum(people, 0) == 0)
    d = netCDF4.Dataset(p / "VOD_Month_full.nc")
    left = np.ma.filled(d["VOD Resid"][:].astype(float), np.nan)[:, forest].T
    assert np.isfinite(left).all()
    row, col = np.nonzero(forest)
    unit = np.abs(left).max(1) / 32767
    used = {n: hashlib.sha256((p / n).read_bytes()).hexdigest() for n in
            ("Amazon_Basin_Mask.nc", "BL_2001_fraction.nc", "HLU_fraction.nc", "VOD_Month_full.nc")}
    DATA.mkdir(exist_ok=True)
    np.savez_compressed(DATA / "forest.npz", left=np.round(left / unit[:, None]).astype(np.int16), unit=unit.astype(np.float32),
                        row=row.astype(np.int16), col=col.astype(np.int16), lat=d["lat"][:].data, lon=d["lon"][:].data,
                        basin=np.isfinite(basin), sha256=json.dumps(used))
    if rain:
        months = [(y, m) for y in range(RAIN_FROM, 2017) for m in range(1, 13)]
        r = np.array([np.load(Path(rain) / f"{y}-{m:02d}.npy")[forest] for y, m in months]).T
        assert np.isfinite(r).all()
        np.savez_compressed(DATA / "rain.npz", mm=np.round(r * 10).astype(np.uint16))
    print("cells", forest.sum())


def forest():
    z = np.load(DATA / "forest.npz")
    return z["left"] * z["unit"][:, None].astype(float), z


def read(X):
    """Everything the page and the predictions need from one forest, measured or made."""
    M = f.memory(X)
    S = f.rises(M)
    curve = M.mean(0)
    whole = f.rises(curve[None])[0]
    low = LOW[int(np.argmin(curve[LOW]))]
    share = 100 * (S > 0).mean(0)
    return {"count": [round(float(share[f.end(y)]), 2) for y in YEARS], "low": low, "count_low": round(float(share[low]), 2),
            "tau": round(float(f.tau(whole, FROM)), 4), "tau_low": round(float(f.tau(whole, low)), 4)}, curve, S


def gate():
    X, _ = forest()
    r, curve, S = read(X)
    M, rng = f.memory(X), np.random.default_rng(SEED)
    out = {"cells": len(X), "count_2003": 100 * float((S[:, FROM] > 0).mean()), "count_full": 100 * float((S[:, 0] > 0).mean()),
           "tau_2003": r["tau"], "tau_full": float(f.tau(f.rises(curve[None])[0], 0)),
           "p_2003": f.curve_test(curve[FROM:], COPIES, rng), "p_full": f.curve_test(curve, COPIES, rng), "printed": PRINTED,
           "low": r["low"], "count_low": r["count_low"], "tau_low": r["tau_low"], "count": r["count"],
           "memory_whole_record": float(f.fit(X)[0].mean()), "curve": [round(float(v), 4) for v in curve],
           "falls_1995_to_2002": 100 * float((f.rises(M[:, : FROM][:, ::-1].copy())[:, 0] > 0).mean())}
    (DATA / "gate.json").write_text(json.dumps(out) + "\n")
    print({k: v for k, v in out.items() if k != "curve"})


def write(kind, accounts):
    (DATA / f"made-{kind}.json").write_text(json.dumps(accounts) + "\n")
    for k, a in accounts.items():
        c = np.array([r["count"][YEARS.index(2003)] for r in a["forests"]])
        lo = np.array([r["count_low"] for r in a["forests"]])
        p = [r["p"] for r in a["forests"] if "p" in r]
        print(f"{k:28s} n {len(c)} mean {c.mean():5.1f} sd {c.std():4.1f} max {c.max():5.1f} | as many as printed {100*np.mean(c>=PRINTED['count_2003']):5.2f} %"
              f" | own low point {lo.mean():5.1f}, {100*np.mean(lo>=PRINTED['count_2003']):5.2f} %"
              + (f" | P<0.001 {100*np.mean(np.array(p)<0.001):5.2f} %, P<0.05 {100*np.mean(np.array(p)<0.05):5.2f} %" if p else ""), flush=True)


def many(make, n, name, test=False, keep=40):
    """n made forests; the memory curve of the first `keep` is stored to be drawn."""
    rows, curves = [], []
    for k in range(n):
        rng = np.random.default_rng([SEED, *name, k])
        r, curve, _ = read(make(rng))
        if test:
            r["p"] = f.curve_test(curve[FROM:], COPIES, rng)
            r["p_low"] = f.curve_test(curve[r["low"]:], COPIES, rng)
        rows.append(r)
        if k < keep:
            curves.append([round(float(v), 4) for v in curve[::3]])
    return {"forests": rows, "curves": curves}


def nothing():
    X, _ = forest()
    F = np.fft.rfft(X, axis=1)
    phi, left = f.fit(X)
    pick = lambda rng: f.run(phi, left[:, rng.permutation(left.shape[1])], X[:, rng.integers(f.MONTHS)])
    return {"phases": many(lambda rng: f.new_phases(F, rng), 2000, (1, 0), True), "pushes": many(pick, 2000, (1, 1), True)}


def drivers():
    """The drying on every cell as the levelled forest record would carry it: ten ways."""
    mm = np.load(DATA / "rain.npz")["mm"] / 10.0
    ahead = (f.FIRST_YEAR - RAIN_FROM) * 12
    raw = {"rain": mm}
    w, D = np.zeros(len(mm)), np.empty_like(mm)
    for t in range(mm.shape[1]):
        w = np.minimum(0, w + mm[:, t] - 100)
        D[:, t] = w
    raw["deficit"] = D
    L, out = f.levelling(), {}
    for name, R in raw.items():
        mean = R[:, ahead:].reshape(len(R), -1, 12).mean(1)
        A = R - np.tile(mean, R.shape[1] // 12)
        for d in DELAYS:
            if d:
                slow, s = np.empty_like(A), np.zeros(len(A))
                for t in range(A.shape[1]):
                    s = s + (1 - np.exp(-1 / d)) * (A[:, t] - s)
                    slow[:, t] = s
            else:
                slow = A
            out[(name, d)] = slow[:, ahead:] @ L.T
    return out


def answer(phi, b, w0, x0):
    return f.run(phi, b[:, None] * w0, np.zeros(len(phi)))


def drying():
    X, _ = forest()
    out = {}
    for j, ((name, d), W) in enumerate(drivers().items()):
        if W.std(1).min() == 0:                                 # a place that never ran short: a trace of noise keeps the fit defined, its answer is nil
            W = W + 1e-9 * np.random.default_rng(1).standard_normal(W.shape)
        phi, left, b, se, w0 = f.fit(X, W)
        b = np.where(W.std(1) < 1e-6, 0, b)
        Y = answer(phi, b, w0, None)
        a = many(lambda rng: f.run(phi, b[:, None] * w0 + left[:, rng.permutation(left.shape[1])], X[:, 0]), 1000, (2, j), keep=12)
        a["explained"] = round(100 * float(np.mean(Y.var(1) / X.var(1))), 2)
        a["cells_that_answer"] = round(100 * float(np.mean(np.abs(b) > 1.96 * se)), 1)
        a["alone"] = {k: v for k, v in read(answer(np.zeros(len(phi)), np.ones(len(phi)), w0, None))[0].items()}
        strong = b + 1.96 * se * np.sign(b)
        a["strong"] = many(lambda rng: f.run(phi, strong[:, None] * w0 + left[:, rng.permutation(left.shape[1])], X[:, 0]), 200, (3, j), keep=0)["forests"]
        out[f"{name}, {d}"] = a
        print(name, d, "explains", a["explained"], "% ; cells", a["cells_that_answer"], "% ; the drying alone", a["alone"]["count"][7], flush=True)
    return out


def waves():
    """Not predicted, the stricter way: the pushes that the drying does not explain keep their slow swings through the whole forest
    (new phases, the same everywhere) instead of being dealt out again. The same for the forests that really lose their hold."""
    X, _ = forest()
    out = {}
    for j, ((name, d), W) in enumerate(drivers().items()):
        W = W + (1e-9 * np.random.default_rng(1).standard_normal(W.shape) if W.std(1).min() == 0 else 0)
        phi, left, b, se, w0 = f.fit(X, W)
        b = np.where(W.std(1) < 1e-6, 0, b)
        F = np.fft.rfft(left, axis=1)
        out[f"{name}, {d}"] = many(lambda rng: f.run(phi, b[:, None] * w0 + f.new_phases(F, rng, left.shape[1]), X[:, 0]), 1000, (7, j))
    phi, left = f.fit(X)
    F, t0 = np.fft.rfft(left, axis=1), (2003 - f.FIRST_YEAR) * 12
    for j, more in enumerate((0.05, 0.1, 0.2, 0.3, 0.4)):
        ramp = np.clip((np.arange(1, f.MONTHS) - t0) / (f.MONTHS - 1 - t0), 0, None) * more
        out[f"losing, {more}"] = many(lambda rng: f.run_changing(phi, ramp, f.new_phases(F, rng, left.shape[1]), X[:, rng.integers(f.MONTHS)]), 1000, (8, j))
    return out


def strength():
    """How strongly would the forest have to follow the drying? The share of its variation that is the drying's; the rest is the record's own
    pushes with new phases, the stricter way."""
    X, _ = forest()
    phi, left = f.fit(X)
    F, sd, out = np.fft.rfft(left, axis=1), X.std(1), {}
    for j, ((name, d), W) in enumerate(drivers().items()):
        W = W + 1e-9 * np.random.default_rng(1).standard_normal(W.shape)
        Y = f.run(phi, W[:, 1:] - W[:, 1:].mean(1, keepdims=True), np.zeros(len(phi)))
        Y = Y / Y.std(1, keepdims=True) * sd[:, None]
        for i, s in enumerate((25, 50, 75, 100)):
            make = lambda rng: np.sqrt(s / 100) * Y + np.sqrt(1 - s / 100) * f.run(phi, f.new_phases(F, rng, left.shape[1]), X[:, rng.integers(f.MONTHS)])
            out[f"{name}, {d}, {s}"] = many(make, 1 if s == 100 else 200, (4, j, i), keep=0)
    return out


def satellites():
    """Beside: the forest unchanged, the noise of the record smaller the more instruments are joined; then with a noise of its own for each."""
    X, _ = forest()
    phi, left = f.fit(X)
    n, out = f.satellites(), {}
    z = left / left.std(1, keepdims=True)
    sd = X.std(1)[:, None]
    courses = {"number": 1 / n, "rated": f.rated(), "rated, SSM/I to 2002": f.rated(True)}
    for i, (how, course) in enumerate(courses.items()):
        for j, share in enumerate((25, 50, 75, 90)):            # the noise's share of the variation while one instrument measures
            nu = share / 100 * course
            q = nu.mean() / (nu.mean() + 1 - share / 100)
            true = np.clip(phi / (1 - q), -0.95, 0.95)
            def make(rng):
                s = f.run(true, z[:, rng.permutation(left.shape[1])] * np.sqrt(1 - true ** 2)[:, None], z[:, 0])
                e = np.concatenate([z[:, rng.permutation(left.shape[1])], z[:, rng.integers(left.shape[1], size=1)]], 1)
                return sd * (np.sqrt(1 - share / 100) * s + np.sqrt(nu)[None] * e)
            out[f"{how}, {share}"] = many(make, 500, (5, i, j), keep=12)
    (DATA / "instruments.json").write_text(json.dumps({"number": n.tolist(), "rated": [round(float(v), 4) for v in f.rated()]}) + "\n")
    return out


def losing():
    """Beside: every place really recovers less and less from January 2003 on; its memory grows by so much until December 2016."""
    X, _ = forest()
    phi, left = f.fit(X)
    out = {}
    t0 = (2003 - f.FIRST_YEAR) * 12
    for j, more in enumerate((0.05, 0.1, 0.2, 0.3, 0.4)):
        ramp = np.clip((np.arange(1, f.MONTHS) - t0) / (f.MONTHS - 1 - t0), 0, None) * more
        out[str(more)] = many(lambda rng: f.run_changing(phi, ramp, left[:, rng.permutation(left.shape[1])], X[:, rng.integers(f.MONTHS)]), 500, (6, j), keep=12)
    return out


FIRSTS, LASTS = list(range(1996, 2014)), list(range(1999, 2017))


def by_years(M):
    """The share of rising cells for every first January and last December at least four years of windows apart."""
    out = {}
    for last in LASTS:
        S = f.rises(M[:, : f.end(last, 12) + 1].copy())
        for first in FIRSTS:
            if last - first >= 3:
                out[f"{first}-{last}"] = 100 * float((S[:, f.end(first)] > 0).mean())
    return out


def spans():
    """The measured count for every choice of years, and how many of the 2,000 calm forests (the same as in `nothing`) show as many, or as few."""
    X, _ = forest()
    F = np.fft.rfft(X, axis=1)
    own = by_years(f.memory(X))
    made = [by_years(f.memory(f.new_phases(F, np.random.default_rng([SEED, 1, 0, k])))) for k in range(2000)]
    out = {k: {"rise": round(v, 2), "as_many": round(100 * float(np.mean([m[k] >= round(v, 1) for m in made])), 2),
               "as_few": round(100 * float(np.mean([m[k] <= round(v, 1) for m in made])), 2)} for k, v in own.items()}
    (DATA / "spans.json").write_text(json.dumps(out) + "\n")
    print(out["2003-2016"], out["1996-2002"], min(out.items(), key=lambda q: q[1]["rise"]))


def dryness():
    """Has it become drier where this forest stands? Yearly rain and the deepest water deficit of each year, trends of the cells."""
    mm = np.load(DATA / "rain.npz")["mm"] / 10.0
    w, D = np.zeros(len(mm)), np.empty_like(mm)
    for t in range(mm.shape[1]):
        w = np.minimum(0, w + mm[:, t] - 100)
        D[:, t] = w
    years, out = np.arange(RAIN_FROM, 2017), {}
    for name, a in (("rain", mm.reshape(len(mm), -1, 12).sum(2)), ("deficit", D.reshape(len(mm), -1, 12).min(2))):
        for first in (1991, 2003):
            y = years[years >= first] - years[years >= first].mean()
            slope = 10 * (a[:, years >= first] * y).sum(1) / (y * y).sum()
            out[f"{name} from {first}"] = {"per_decade": round(float(slope.mean()), 1), "drier": round(100 * float((slope < 0).mean()), 1)}
    (DATA / "dryness.json").write_text(json.dumps(out) + "\n")
    print(out)


def swings():
    """Beside: in each window the mean spread of the swings and the part of it that is gone within a month."""
    X, _ = forest()
    n, rows = f.satellites(), []
    for k in range(0, f.WINDOWS, 3):
        W = X[:, k : k + f.WINDOW]
        W = W - W.mean(1, keepdims=True)
        v, c = (W ** 2).mean(), (W[:, 1:] * W[:, :-1]).mean()
        rows.append([k, round(1e6 * float(v), 2), round(1e6 * float(c), 2), round(float(n[k : k + f.WINDOW].mean()), 3)])
    F = np.fft.rfft(X / X.std(1, keepdims=True), axis=1)
    together = np.abs(F.mean(0)) ** 2 / (np.abs(F) ** 2).mean(0)
    period = f.MONTHS / np.maximum(1e-9, np.arange(F.shape[1]))
    slow = {f"{lo}-{hi}": round(100 * float(together[(period <= hi) & (period > lo)].mean()), 1) for lo, hi in ((2, 3), (3, 6), (6, 12), (12, 24))}
    rng = np.random.default_rng([SEED, 8])                      # what the levelling alone does to a memory: none at all, and the authors' 1.24 months
    L = f.levelling()
    white = f.memory(rng.standard_normal((4000, f.MONTHS)) @ L.T).mean()
    slowly = f.memory(f.run(np.full(4000, np.exp(-1 / 1.24)), rng.standard_normal((4000, f.MONTHS - 1)), rng.standard_normal(4000)) @ L.T).mean()
    (DATA / "swings.json").write_text(json.dumps({"rows": rows, "together": slow, "no memory, levelled": round(float(white), 3),
                                                  "memory of 1.24 months": round(float(np.exp(-1 / 1.24)), 3), "the same, levelled": round(float(slowly), 3)}) + "\n")
    print(rows[::12], slow)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "reduce":
        reduce(a[1], a[2] if len(a) > 2 else None)
    elif a[0] in ("gate", "spans", "dryness", "swings"):
        globals()[a[0]]()
    elif a[0] == "made":
        write(a[1], globals()[a[1]]())
    elif a[0] == "results":
        import results119
        results119.build()
