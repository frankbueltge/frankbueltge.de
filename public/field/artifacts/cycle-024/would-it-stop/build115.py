"""Study 115: two signs of a crossing, loss and speed-up, read in the records of two ice sheets and of frozen ground,
and how often the speed-up sounds on made records with no crossing coming.

Usage: python3 build115.py records RAWDIR   reads the fetched files once and writes data115/records.json
       python3 build115.py results          computes results115.json and data115.js from data115/records.json alone
Only numpy is needed. Definitions are fixed in PREDICTIONS115.md.
"""
import csv, json, sys
from datetime import date
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
MADE, SEED = 10000, 115
STOPS, DOUBLINGS, MADE_STOP = [2026, 2030, 2035, 2040, 2045, 2050, 2055, 2060], [None, 25, 50, 100, 200, 400], 2000
MM = 361.8                                             # Gt of ice that raise the sea by one millimetre
AGES = [  # record, what it reads, newest day in it, public since (register entry, server date or notice on the file)
    ["Ice sheets, long record", "satellites, joined by models of snowfall", "2023-12-31", "2026-07-07"],
    ["Ice sheets, weighed", "gravity from orbit, corrected by a model of rising rock", "2026-09-30", "2026-12-15"],
    ["Permafrost, Alaska", "thermometers in the ground", "2023-12-31", "2024-12"],
    ["Permafrost, Swiss Alps, 2025 edition", "thermometers in the ground", "2024-09-30", "2025-06-30"],
    ["Permafrost, Swiss Alps, 2026 edition", "thermometers in the ground", "2025-09-30", "2026-06-16"]]
WAIS_BASINS = [301, 318, 319, 320, 321, 322, 323]     # Sasgen et al. 2013: 24 and 25 are the Peninsula, 2 to 17 the East


# ---------- the fetched files, reduced to yearly numbers ----------

def imbie(path):
    rows = [r for r in csv.reader(open(path)) if r and not r[0].startswith("#")]
    head, by = rows[0], {}
    assert head[1] == "Mass balance (Gt/yr)" and head[2] == "Mass balance uncertainty (Gt/yr)"
    for r in rows[1:]:
        by.setdefault(int(r[0][:4]), []).append((float(r[1]), float(r[2])))
    full = {y: v for y, v in by.items() if len(v) == 12}
    years = sorted(full)
    return {"years": years, "balance": [round(float(np.mean([a for a, _ in full[y]])), 3) for y in years],
            "sigma": [round(float(np.mean([s for _, s in full[y]])), 3) for y in years]}


def gravis(path, basins):
    """Monthly masses in Gt; basins=None takes the total."""
    a = np.array([[float(x) for x in l.split()] for l in open(path) if l.strip() and not l.startswith("#")])
    n = (a.shape[1] - 1) // 2                          # total and basins, then their uncertainties
    cols = [1] if basins is None else [2 + (b - 301) for b in basins]
    assert max(cols) <= n
    return a[:, 0], a[:, cols].sum(1)


def yearly_from_monthly(t, m, at=0.708):
    """The yearly and half-yearly cycles taken off, the mass read at each mid-September, differences between them."""
    u = t - t.mean()
    X = np.column_stack([np.ones_like(u), u, u * u] + [f(2 * np.pi * k * t) for k in (1, 2) for f in (np.sin, np.cos)])
    b = np.linalg.lstsq(X, m, rcond=None)[0]
    calm = m - X[:, 3:] @ b[3:]
    marks = np.arange(int(t[0]), int(t[-1]) + 1) + at
    marks = marks[(marks >= t[0]) & (marks <= t[-1] + 0.01)]
    level = np.interp(marks, t, calm)
    return [int(y) for y in marks[1:]], [round(float(v), 3) for v in np.diff(level)], calm


def epa(path):
    rows = list(csv.reader(open(path, encoding="utf-8-sig")))
    k = next(i for i, r in enumerate(rows) if r[0] == "Year")
    out = []
    for j, name in enumerate(rows[k][1:], 1):
        s = [(int(r[0]), (float(r[j]) - 32) / 1.8) for r in rows[k + 1:] if r and r[0].strip().isdigit() and r[j].strip()]
        out.append({"name": name, "years": [y for y, _ in s], "temp": [round(v, 4) for _, v in s]})
    return out


def permos(folder):
    names = {r["id"]: r["name"] for r in csv.DictReader(open(next(folder.glob("borehole_2*.csv")), encoding="utf-8-sig"))}
    by = {}
    for r in csv.DictReader(open(next(folder.glob("bht_hyear_2*.csv")), encoding="utf-8-sig")):
        if r["temp"] in ("", "NA", "NULL"):
            continue
        by.setdefault(r["borehole_id"], {}).setdefault(float(r["depth"]), []).append(
            (int(r["time"][:4]), float(r["temp"]), float(r["count"])))
    out = []
    for b, d in by.items():
        near = [z for z in d if abs(z - 10) <= 1]
        if not near:
            continue
        z = min(near, key=lambda q: (abs(q - 10), -len(d[q])))
        s = sorted(d[z])
        out.append({"name": names.get(b, b), "depth": z, "years": [y for y, _, _ in s], "temp": [round(v, 4) for _, v, _ in s],
                    "count": [c for _, _, c in s]})
    return sorted(out, key=lambda q: q["name"])


def gistemp(path):
    out = {}
    for l in open(path):
        p = l.split()
        if len(p) == 3 and p[0].isdigit():
            out[int(p[0])] = float(p[2])
    return out


def records(raw):
    raw = Path(raw)
    out = {"long": {"west": imbie(raw / "imbie/imbie3_west_antarctica_Gt_partitioned.csv"),
                    "greenland": imbie(raw / "imbie/imbie3_greenland_Gt_partitioned.csv")}, "weighed": {}, "monthly": {}}
    for k, f, b in (("west", "ais_bave.asc", WAIS_BASINS), ("greenland", "gis_bave.asc", None)):
        t, m = gravis(raw / f, b)
        y, d, calm = yearly_from_monthly(t, m)
        out["weighed"][k] = {"years": y, "balance": d}
        out["monthly"][k] = {"t": [round(float(v), 3) for v in t], "mass": [round(float(v), 1) for v in m - m[0]]}
    out["alaska"] = epa(raw / "epa_csv.csv")
    out["alps"] = permos(raw / "permos/PERMOS-DOI-2025-01/Data")
    out["alps_2026"] = permos(raw / "permos26/PERMOS-DOI-2026-1/Data")   # the newer edition, found after the predictions
    out["warming"] = {str(y): v for y, v in gistemp(raw / "gist_smooth.txt").items() if y >= 1970}
    (HERE / "data115").mkdir(exist_ok=True)
    (HERE / "data115/records.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


# ---------- the test ----------

@lru_cache(None)
def t_quantile(df, p=0.975):
    """Student's t quantile by bisection on the numerically integrated density."""
    from math import lgamma, exp, log, pi
    c = exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * log(df * pi))
    lo, hi = 0.0, 20.0
    for _ in range(80):
        mid = (lo + hi) / 2
        x = np.linspace(0, mid, 4001)
        area = np.trapezoid(c * (1 + x * x / df) ** (-(df + 1) / 2), x)
        lo, hi = (mid, hi) if 0.5 + area < p else (lo, mid)
    return (lo + hi) / 2


def gls(Y, x, rounds=25):
    """Rows of Y on a constant and x with AR(1) errors: iterated, the first year kept (Prais and Winsten).

    Returns intercept, slope, standard errors of both, rho and innovation variance, one per row.
    """
    Y = np.atleast_2d(np.asarray(Y, float))
    n = Y.shape[1]
    x = np.asarray(x, float)
    rho = np.zeros(Y.shape[0])
    for _ in range(rounds):
        w = np.sqrt(1 - rho ** 2)
        one = np.concatenate([w[:, None], np.repeat((1 - rho)[:, None], n - 1, 1)], 1)
        X = np.concatenate([(w * x[0])[:, None], x[1:] - rho[:, None] * x[:-1]], 1)
        Z = np.concatenate([(w * Y[:, 0])[:, None], Y[:, 1:] - rho[:, None] * Y[:, :-1]], 1)
        a11, a12, a22 = (one * one).sum(1), (one * X).sum(1), (X * X).sum(1)
        b1, b2 = (one * Z).sum(1), (X * Z).sum(1)
        det = a11 * a22 - a12 ** 2
        a, b = (a22 * b1 - a12 * b2) / det, (a11 * b2 - a12 * b1) / det
        s2 = ((Z - a[:, None] * one - b[:, None] * X) ** 2).sum(1) / (n - 2)
        se_a, se_b = np.sqrt(s2 * a22 / det), np.sqrt(s2 * a11 / det)
        e = Y - a[:, None] - b[:, None] * x
        new = np.clip((e[:, 1:] * e[:, :-1]).sum(1) / (e[:, :-1] ** 2).sum(1), -0.98, 0.98)
        if np.max(np.abs(new - rho)) < 1e-9:
            break
        rho = new
    return a, b, se_a, se_b, rho, s2


def gls_mean(y, rounds=50):
    """Mean of one series with AR(1) errors."""
    y = np.asarray(y, float); n = len(y); rho = 0.0
    for _ in range(rounds):
        o = np.r_[np.sqrt(1 - rho ** 2), np.full(n - 1, 1 - rho)]
        z = np.r_[np.sqrt(1 - rho ** 2) * y[0], y[1:] - rho * y[:-1]]
        m = (o @ z) / (o @ o)
        s2 = ((z - m * o) ** 2).sum() / (n - 1)
        e = y - m
        rho = float(np.clip((e[1:] @ e[:-1]) / (e[:-1] @ e[:-1]), -0.98, 0.98))
    return m, np.sqrt(s2 / (o @ o)), rho


def speed_up(Y, years):
    n = len(years)
    x = np.asarray(years, float) - np.mean(years)
    a, b, _, sb, rho, s2 = gls(Y, x)
    q = t_quantile(n - 2)
    return {"slope": b, "lo": b - q * sb, "hi": b + q * sb, "rho": rho, "s2": s2, "sounds": b + q * sb < 0}


def ar1(m, n, rho, s2, rng):
    e = np.empty((m, n))
    e[:, 0] = rng.standard_normal(m) * np.sqrt(s2 / (1 - rho ** 2))
    z = rng.standard_normal((m, n)) * np.sqrt(s2)
    for t in range(1, n):
        e[:, t] = rho * e[:, t - 1] + z[:, t]
    return e


# ---------- the two accounts of one record ----------

def loglik(y, mean_of, thetas):
    """Largest Gaussian log-likelihood over a grid of the account's shape parameter, AR(1) noise profiled by grid too."""
    n, best = len(y), None
    rhos = np.linspace(-0.5, 0.97, 148)
    for th in thetas:
        f = mean_of(th)                                # columns to fit linearly
        for r in rhos:
            w = np.sqrt(1 - r * r)
            Z = np.r_[w * y[0], y[1:] - r * y[:-1]]
            F = np.vstack([w * f[0], f[1:] - r * f[:-1]])
            b, *_ = np.linalg.lstsq(F, Z, rcond=None)
            s2 = ((Z - F @ b) ** 2).mean()
            ll = -0.5 * n * (np.log(2 * np.pi * s2) + 1) + 0.5 * np.log(1 - r * r)
            if best is None or ll > best[0]:
                best = (ll, th, b, r, s2)
    return best


def longest_end_run(y):
    k = 0
    for v in reversed(y):
        if v >= 0:
            break
        k += 1
    return k


def rank(v):
    v = np.asarray(v, float)
    o = np.argsort(v, kind="stable"); r = np.empty(len(v)); r[o] = np.arange(1, len(v) + 1)
    for u in np.unique(v):
        r[v == u] = r[v == u].mean()
    return r


def spearman(a, b):
    return float(np.corrcoef(rank(a), rank(b))[0, 1])


def boreholes(items, start=2000, least=12):
    out = []
    for q in items:
        y = np.array(q["years"]); v = np.array(q["temp"]); k = y >= start
        row = {"name": q["name"], "values": int(k.sum())}
        if "depth" in q:
            row["depth"] = q["depth"]
        if k.sum() >= least and v[k].mean() < 0:
            yy, vv = y[k].astype(float), v[k]
            row.update(counts=True, first=int(yy[0]), last=int(yy[-1]), mean=float(vv.mean()), latest=float(vv[-1]),
                       per_decade=float(np.polyfit(yy, vv, 1)[0] * 10))
            row["curve"] = float(np.polyfit(yy - yy.mean(), vv, 2)[0] * 200)   # change of the rate per decade, per decade
        else:
            row["counts"] = False
        out.append(row)
    return out


def permutation_interval(a, b, seed, k=10000):
    """95 % bootstrap interval of the rank correlation over boreholes."""
    rng = np.random.default_rng(seed); a, b = np.asarray(a), np.asarray(b); r = []
    for _ in range(k):
        i = rng.integers(0, len(a), len(a))
        if len(np.unique(a[i])) > 2:
            r.append(spearman(a[i], b[i]))
    return [float(np.quantile(r, 0.025)), float(np.quantile(r, 0.975))]


def stop(acc, T, first, seed):
    """The warming stops in a chosen year. Until then both accounts run as fitted, the warming as in the last thirty
    smoothed years; afterwards the ice that follows keeps its loss, the ice that feeds on itself doubles its loss in a
    chosen time (None: as fitted). Counted: after how many years of reading, begun at the stop, the speed-up test sounds
    in 80 of 100 made records of the second ice, and in how many of the first at that length."""
    rng = np.random.default_rng(seed); yy = np.arange(1996, 2026); per_year, _ = np.polyfit(yy, [T[int(y)] for y in yy], 1)
    A, B = acc["follows"], acc["feeds"]
    longest = 400
    base = {k: ar1(MADE_STOP, longest, q["rho"], q["sd"] ** 2, rng) for k, q in (("follows", A), ("feeds", B))}
    out = {"warming_per_decade": float(per_year * 10), "fitted_doubling": float(np.log(2) / B["growth"]), "cases": []}
    for S in STOPS:
        t = T[2025] + per_year * (S - 2025)
        flat, level = A["a"] + A["b"] * t, B["r0"] * np.exp(B["growth"] * (S - first))
        for D in DOUBLINGS:
            d = D or out["fitted_doubling"]
            grow = level * 2 ** (np.arange(1, longest + 1) / d)
            share = lambda n: float(speed_up(grow[:n] + base["feeds"][:, :n], np.arange(n))["sounds"].mean() * 100)
            lo, hi = 9, 10
            while hi < longest and share(hi) < 80:
                lo, hi = hi, min(longest, int(np.ceil(hi * 1.5)))
            while hi - lo > 1:
                mid = (lo + hi) // 2
                lo, hi = (lo, mid) if share(mid) >= 80 else (mid, hi)
            n = hi
            out["cases"].append({"stop": S, "doubling": D, "flat": float(flat), "level": float(level), "years": n,
                                 "share": share(n), "false": float(speed_up(flat + base["follows"][:, :n], np.arange(n))["sounds"].mean() * 100)})
    return out


def results():
    R = json.loads((HERE / "data115/records.json").read_text())
    T = {int(y): v for y, v in R["warming"].items()}
    rng = np.random.default_rng(SEED)
    out = {"made": MADE, "seed": SEED, "records": {}, "made_records": {}, "accounts": {}}
    for kind in ("long", "weighed"):
        for sheet in ("west", "greenland"):
            q = R[kind][sheet]; y = np.array(q["balance"]); yr = np.array(q["years"]); n = len(y)
            s = speed_up(y, yr); m, sm, rm = gls_mean(y); tq = t_quantile(n - 1)
            key = f"{kind} {sheet}"
            out["records"][key] = {
                "first": int(yr[0]), "last": int(yr[-1]), "n": n, "mean": m, "mean_lo": m - tq * sm, "mean_hi": m + tq * sm,
                "loss_sounds": bool(m + tq * sm < 0), "losing_years": int((y < 0).sum()), "run_at_end": longest_end_run(y),
                "slope": float(s["slope"][0]), "slope_lo": float(s["lo"][0]), "slope_hi": float(s["hi"][0]),
                "speed_up_sounds": bool(s["sounds"][0]), "rho": float(s["rho"][0]), "innovation_sd": float(np.sqrt(s["s2"][0])),
                "highest_loss": [int(yr[y.argmin()]), float(y.min())]}
            rho, s2 = float(s["rho"][0]), float(s["s2"][0])
            temp = np.array([T[int(min(v, 2025))] for v in yr])     # 2026 has no smoothed value yet: it takes 2025's
            fa, fb, _, fs, *_ = gls(y, temp - temp.mean())
            t0 = yr - yr[0]
            # accounts: follows the warming; feeds on itself
            A = loglik(y, lambda th: np.column_stack([np.ones(n), temp]), [0])
            B = loglik(y, lambda th: np.exp(th * t0)[:, None], np.linspace(-0.05, 0.20, 251))
            C = loglik(y, lambda th: np.ones((n, 1)), [0])
            out["accounts"][key] = {
                "follows": {"loglik": A[0], "a": float(A[2][0]), "b": float(A[2][1]), "rho": A[3], "sd": float(np.sqrt(A[4]))},
                "feeds": {"loglik": B[0], "growth": float(B[1]), "r0": float(B[2][0]), "rho": B[3], "sd": float(np.sqrt(B[4]))},
                "steady": {"loglik": C[0]}, "difference": A[0] - B[0], "to_be_told_apart": bool(abs(A[0] - B[0]) >= 1.92)}
            grow = float(B[2][0]) * np.exp(B[1] * t0)
            worlds = {"in balance": np.zeros(n), "losing steadily": np.full(n, m),
                      "following the warming": fa[0] + fb[0] * (temp - temp.mean()), "feeding on itself": grow}
            res = {}
            for name, mean in worlds.items():
                Y = mean + ar1(MADE, n, rho, s2, rng)
                sp = speed_up(Y, yr)["sounds"].mean() * 100
                run = np.array([(Y[:, ::-1] < 0).cumprod(1).sum(1)])[0]
                res[name] = {"speed_up": float(sp), "se": float(np.sqrt(sp * (100 - sp) / MADE)),
                             "run_as_long": float((run >= out["records"][key]["run_at_end"]).mean() * 100),
                             "every_year": float((Y < 0).all(1).mean() * 100)}
            out["made_records"][key] = res
            # every span of at least ten years
            tri = []
            for i in range(n - 9):
                for j in range(i + 9, n):
                    z = speed_up(y[i:j + 1], yr[i:j + 1])
                    tri.append([int(yr[i]), int(yr[j]), round(float(z["slope"][0]), 3), round(float(z["lo"][0]), 3),
                                round(float(z["hi"][0]), 3)])
            out["records"][key]["spans"] = tri
            up = sum(1 for z in tri if z[4] < 0); down = sum(1 for z in tri if z[3] > 0)
            out["records"][key]["span_counts"] = {"all": len(tri), "speeding_up": up, "slowing_down": down}
    out["ground"] = {}
    for k in ("alaska", "alps"):
        b = boreholes(R[k]); c = [q for q in b if q["counts"]]
        d, r = [-q["mean"] for q in c], [q["per_decade"] for q in c]
        out["ground"][k] = {"boreholes": b, "n": len(c), "rho": spearman(d, r), "interval": permutation_interval(d, r, SEED),
                            "warming": int(sum(q["per_decade"] > 0 for q in c))}
    L, M, G = out["records"], out["made_records"], out["ground"]
    # beside the predictions, added after the results were seen
    more = np.random.default_rng(SEED + 1)
    out["afterwards"] = {"weak_end": {}, "weighed_if": {}, "same_years": {}, "sea_level_mm": {}}
    out["stop"] = {}
    for sheet in ("west", "greenland"):
        q = R["long"][sheet]; y, yr = np.array(q["balance"]), np.array(q["years"])
        x = np.array([T[int(v)] for v in yr]); a, b, _, sb, rho, s2 = gls(y, x - x.mean())
        weak = float(b[0] + t_quantile(len(y) - 2) * sb[0])
        Y = a[0] + weak * (x - x.mean()) + ar1(MADE, len(y), rho[0], s2[0], more)
        out["afterwards"]["weak_end"][sheet] = {"b": float(b[0]), "b_weak": weak, "speed_up": float(speed_up(Y, yr)["sounds"].mean() * 100)}
        A = out["accounts"][f"long {sheet}"]; W = L[f"weighed {sheet}"]
        wy = np.array(R["weighed"][sheet]["years"]); row = {}
        for k, mean in (("follows", A["follows"]["a"] + A["follows"]["b"] * np.array([T[min(int(v), 2025)] for v in wy])),
                        ("feeds", A["feeds"]["r0"] * np.exp(A["feeds"]["growth"] * (wy - yr[0])))):
            Y = mean + ar1(MADE, len(wy), W["rho"], W["innovation_sd"] ** 2, more)
            row[k] = {"slope": float(np.polyfit(wy, mean, 1)[0]), "speed_up": float(speed_up(Y, wy)["sounds"].mean() * 100)}
        out["afterwards"]["weighed_if"][sheet] = row
        i, j = yr >= 2003, (wy >= 2003) & (wy <= 2023)
        for name, v, u in (("long", y[i], yr[i]), ("weighed", np.array(R["weighed"][sheet]["balance"])[j], wy[j])):
            z = speed_up(v, u); out["afterwards"]["same_years"][f"{name} {sheet}"] = {
                "mean": float(v.mean()), "slope": float(z["slope"][0]), "lo": float(z["lo"][0]), "hi": float(z["hi"][0])}
        out["afterwards"]["sea_level_mm"][sheet] = {"long": float(-y.sum() / MM), "weighed": float(-np.sum(R["weighed"][sheet]["balance"]) / MM)}
    with ProcessPoolExecutor(2) as pool:
        jobs = {k: pool.submit(stop, out["accounts"][f"long {k}"], T, R["long"][k]["years"][0], SEED + i) for i, k in enumerate(("west", "greenland"), 2)}
        out["stop"] = {k: j.result() for k, j in jobs.items()}
    late = boreholes(R["alps_2026"]); c = [q for q in late if q["counts"]]
    d, r = [-q["mean"] for q in c], [q["per_decade"] for q in c]
    out["afterwards"]["alps_2026"] = {"n": len(c), "rho": spearman(d, r), "interval": permutation_interval(d, r, SEED),
                                      "warming": int(sum(v > 0 for v in r))}
    sch = {q["name"]: q for q in R["alps_2026"] if q["name"].startswith("SCH")}
    out["schilthorn"] = {k: {"depth": q["depth"], "first_above": next((yv for yv, v in zip(q["years"], q["temp"]) if v > 0), None),
                             "latest": q["temp"][-1], "last": q["years"][-1], "values": len(q["years"])} for k, q in sch.items()}
    for k in ("SCH_5198", "SCH_5200"):                 # the ground's pace before and after it came within 0.05 °C of thawing
        yv, v = np.array(sch[k]["years"]), np.array(sch[k]["temp"]); cut = int(yv[np.argmax(v > -0.05)])
        out["schilthorn"][k].update(near_zero_from=cut, before=float(np.polyfit(yv[yv <= cut], v[yv <= cut], 1)[0] * 10),
                                    after=float(np.polyfit(yv[yv >= cut], v[yv >= cut], 1)[0] * 10), first=int(yv[0]))
    p223 = {"long west": True, "long greenland": True, "weighed west": False, "weighed greenland": False}
    out["verdicts"] = {
        "P223": {"held": all(L[k]["speed_up_sounds"] == v for k, v in p223.items()), "found": {k: L[k]["speed_up_sounds"] for k in p223}},
        "P224": {"held": all(M[f"long {s}"]["following the warming"]["speed_up"] >= 50 for s in ("west", "greenland")),
                 "found": {s: M[f"long {s}"]["following the warming"]["speed_up"] for s in ("west", "greenland")}},
        "P225": {"held": all(G[k]["rho"] >= 0.5 for k in G), "found": {k: G[k]["rho"] for k in G}}}
    out["ages"] = [{"record": a[0], "newest_day": a[2], "public_since": a[3], "days_old_on_2026-12-24": (date(2026, 12, 24) - date.fromisoformat(a[2])).days,
                    "days_old_when_public": (date.fromisoformat(a[3]) - date.fromisoformat(a[2])).days if len(a[3]) == 10 else None} for a in AGES]
    (HERE / "results115.json").write_text(json.dumps(out, indent=1) + "\n")
    page = {"records": {f"{k} {s}": {"years": R[k][s]["years"], "balance": R[k][s]["balance"]} for k in ("long", "weighed") for s in ("west", "greenland")},
            "signs": {k: {a: b for a, b in v.items() if a != "spans"} for k, v in L.items()}, "made_records": M, "accounts": out["accounts"],
            "stop": out["stop"], "warming": {y: v for y, v in R["warming"].items() if int(y) >= 1972}, "ground": G, "afterwards": out["afterwards"],
            "schilthorn": {k: {"depth": q["depth"], "years": q["years"], "temp": q["temp"]} for k, q in sch.items()},
            "schilthorn_signs": out["schilthorn"], "verdicts": out["verdicts"], "made": MADE, "made_stop": MADE_STOP, "ages": AGES}
    (HERE / "data115.js").write_text("window.DATA115=" + json.dumps(page, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    if sys.argv[1] == "records":
        records(sys.argv[2])
    else:
        results()
