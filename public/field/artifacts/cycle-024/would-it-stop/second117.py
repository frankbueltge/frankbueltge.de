#!/usr/bin/env python3
"""Check 117, the second code: the figures of state 1 from the fetched files, written again.

    python3 second117.py RAWDIR

RAWDIR holds the files named in sources115.json: imbie/imbie3_*_Gt_partitioned.csv, AIS.asc, GIS.asc, graph.txt, epa.csv, permos/bht_hyear_*.csv and permos/borehole_*.csv.
Written on 31 December 2026 from the words of PREDICTIONS115.md and of the page. Other algebra than build115.py: sums with the inverse covariance of the swings instead of
transformed series, a maximum-likelihood fit by descent instead of a grid, library quantiles and rank correlations. The committed results are opened only at the end, to compare.
Writes data117/second.json. Needs numpy and scipy.
"""
import csv, glob, json, sys
from pathlib import Path
import numpy as np
from scipy import optimize, stats

HERE, RAW = Path(__file__).resolve().parent, Path(sys.argv[1])
MANY, rng = 10000, np.random.default_rng(1170)


# ---------- yearly numbers ----------
def long_record(name):
    year = {}
    for line in (RAW / f"imbie/imbie3_{name}_Gt_partitioned.csv").read_text().splitlines():
        p = line.split(",")
        if p[0][:4].isdigit():
            year.setdefault(int(p[0][:4]), []).append((float(p[1]), float(p[2])))
    k = [y for y in sorted(year) if len(year[y]) == 12]
    m = np.array([np.mean(year[y], 0) for y in k])
    return np.array(k), m[:, 0], m[:, 1]


def weighed_record(name, columns):
    a = np.loadtxt(RAW / f"{name}.asc", comments="#")
    t, m = a[:, 0], a[:, columns].sum(1)
    w = 2 * np.pi * t
    G = np.c_[np.ones(len(t)), t - 2014, (t - 2014) ** 2, np.cos(w), np.sin(w), np.cos(2 * w), np.sin(2 * w)]
    c = np.linalg.solve(G.T @ G, G.T @ m)
    still = m - G[:, 3:] @ c[3:]
    lev = np.interp(np.arange(2002, 2027) + .708, t, still)
    return np.arange(2003, 2027), lev[1:] - lev[:-1]


temp = {int(p[0]): float(p[2]) for p in (l.split() for l in open(RAW / "graph.txt")) if len(p) == 3 and p[0].isdigit()}
committed = {int(k): v for k, v in json.loads((HERE / "data115/records.json").read_text())["warming"].items()}
moved = max(abs(temp[y] - committed[y]) for y in committed if y in temp)        # the temperature file has been renewed since; the check keeps the committed values
W = lambda years: np.array([committed[min(int(y), 2025)] for y in years])


# ---------- a line through swings that carry over ----------
def fit(Y, x, turns=60):
    """Generalised least squares, rows of Y on 1 and x. The inverse covariance of an AR(1): (1 + r^2) on the inner diagonal, 1 at both ends, -r beside it."""
    Y = np.atleast_2d(Y); n = Y.shape[1]; X = np.c_[np.ones(n), x]; r = np.zeros(len(Y))

    def q(a, b, r):                                         # a'R^-1 b for each row's own r
        return (a * b).sum(-1) + r ** 2 * (a[..., 1:-1] * b[..., 1:-1]).sum(-1) - r * ((a[..., 1:] * b[..., :-1]).sum(-1) + (a[..., :-1] * b[..., 1:]).sum(-1))
    for _ in range(turns):
        A = np.array([[q(X[:, i], X[:, j], r) for j in (0, 1)] for i in (0, 1)]); v = np.array([q(X[:, i], Y, r) for i in (0, 1)])
        D = A[0, 0] * A[1, 1] - A[0, 1] ** 2
        a, b = (A[1, 1] * v[0] - A[0, 1] * v[1]) / D, (A[0, 0] * v[1] - A[0, 1] * v[0]) / D
        E = Y - a[:, None] - b[:, None] * x
        s2 = q(E, E, r) / (n - 2)
        new = np.clip((E[:, 1:] * E[:, :-1]).sum(1) / (E[:, :-1] ** 2).sum(1), -.98, .98)
        if abs(new - r).max() < 1e-10:
            break
        r = new
    return a, b, np.sqrt(s2 * A[0, 0] / D) * stats.t.ppf(.975, n - 2), r, s2


def swings(m, n, r, s2):
    e = np.empty((m, n)); e[:, 0] = rng.normal(0, np.sqrt(s2 / (1 - r * r)), m)
    for i in range(1, n):
        e[:, i] = r * e[:, i - 1] + rng.normal(0, np.sqrt(s2), m)
    return e


def alarm(Y, x):
    _, b, h, *_ = fit(Y, np.asarray(x, float) - np.mean(x))
    return round(100 * float((b + h < 0).mean()), 1)


def likelihood(y, shape, start):
    """Best Gaussian likelihood of shape(p) plus AR(1) swings, by descent from several starts."""
    n = len(y)

    def parts(p):
        r, e = np.tanh(p[-1]), y - shape(p[:-1])
        return r, np.r_[np.sqrt(1 - r * r) * e[0], e[1:] - r * e[:-1]]

    def minus(p):
        r, z = parts(p)
        return .5 * n * (np.log(2 * np.pi * (z @ z) / n) + 1) - .5 * np.log(1 - r * r)
    how = {"maxiter": 20000, "maxfev": 20000, "xatol": 1e-9, "fatol": 1e-10}
    best = min((optimize.minimize(minus, np.r_[s, k], method="Nelder-Mead", options=how) for s in start for k in (.2, .8)), key=lambda q: q.fun)
    r, z = parts(best.x)
    return -best.fun, best.x[:-1], r, float(z @ z / n)


out, first = {"written": "2026-12-31", "temperature_file_moved_by_at_most": round(moved, 3), "sheets": {}}, json.loads((HERE / "results115.json").read_text())
for sheet, name, asc, col in (("west", "west_antarctica", "AIS", [2 + b - 301 for b in (301, 318, 319, 320, 321, 322, 323)]), ("greenland", "greenland", "GIS", [1])):
    y, v, sig = long_record(name); wy, wv = weighed_record(asc, col); o = {"years": [int(y[0]), int(y[-1])]}
    for k, a, b in (("long", y, v), ("weighed", wy, wv), ("long from 2003", y[y >= 2003], v[y >= 2003]), ("weighed to 2023", wy[wy <= 2023], wv[wy <= 2023])):
        _, s, h, r, s2 = fit(b, a - a.mean())
        o[k] = {"slope": round(float(s[0]), 2), "from": round(float(s[0] - h[0]), 2), "to": round(float(s[0] + h[0]), 2), "speeds_up": bool(s[0] + h[0] < 0)}
        if k == "long":
            memory, spread = float(r[0]), float(s2[0])
    o["losing_years_at_the_end"] = next((i for i, q in enumerate(v[::-1]) if q >= 0), len(v))
    # ice that only follows the warming, at the fitted sensitivity and at the weak end of its interval
    x = W(y); a, b, h, r2, s2 = fit(v, x - x.mean())
    o["follows, alarm"] = alarm(a[0] + b[0] * (x - x.mean()) + swings(MANY, len(y), memory, spread), y)
    o["follows weakly, alarm"] = alarm(a[0] + (b[0] + h[0]) * (x - x.mean()) + swings(MANY, len(y), float(r2[0]), float(s2[0])), y)
    o["in balance, alarm"] = alarm(swings(MANY, len(y), memory, spread), y)
    # two accounts of one record, and the years to wait after a stop with 2026
    t = y - y[0]
    F = likelihood(v, lambda p: p[0] + p[1] * x, [(a[0], b[0])]); B = likelihood(v, lambda p: p[0] * np.exp(p[1] * t), [(-30, .03), (-60, .01), (-10, .05)])
    o["difference in log-likelihood"] = round(float(F[0] - B[0]), 3)
    level = B[1][0] * np.exp(B[1][1] * (2026 - y[0])); e = swings(4000, 130, B[2], B[3]); o["years to wait"] = {}
    for doubling in (50, 100, 200):
        o["years to wait"][str(doubling)] = next((n for n in range(12, 131) if alarm(level * 2 ** (np.arange(1, n + 1) / doubling) + e[:, :n], np.arange(n)) >= 80), None)
    # putting back
    ten = np.array([v[i:i + 10].mean() for i in range(len(v) - 9)]); i = int(ten.argmax()); air = lambda a, b: float(np.mean([committed[q] for q in range(a, b + 1)]))
    o.update({"lost": round(float(-v.sum()), 1), "best ten": round(float(ten[i]), 1), "best ten from": int(y[i]), "its error": round(float(sig[i:i + 10].mean()), 1),
              "world's air in the best ten years, colder than in 2016 to 2025 by": round(air(2016, 2025) - air(int(y[i]), int(y[i]) + 9), 2)})
    out["sheets"][sheet] = o


# ---------- boreholes ----------
def ground(series):
    rows = []
    for s in series.values():
        s = {y: q for y, q in s.items() if y >= 2000}
        if len(s) >= 12 and np.mean(list(s.values())) < 0:
            rows.append((-np.mean(list(s.values())), stats.linregress(list(s), list(s.values())).slope))
    return {"holes": len(rows), "rank_correlation": round(float(stats.spearmanr(*zip(*rows)).statistic), 3), "warming": int(sum(r[1] > 0 for r in rows))}


text = open(RAW / "epa.csv", encoding="utf-8-sig").read().splitlines(); start = next(i for i, l in enumerate(text) if l.startswith("Year,"))
table = list(csv.DictReader(text[start:]))
alaska = {k: {int(r["Year"]): (float(r[k]) - 32) * 5 / 9 for r in table if r["Year"].isdigit() and r[k] and r[k].strip()} for k in table[0] if k and k != "Year"}
names = {r["id"]: r["name"] for r in csv.DictReader(open(glob.glob(str(RAW / "permos/borehole_2*.csv"))[0], encoding="utf-8-sig"))}
deep = {}
for r in csv.DictReader(open(glob.glob(str(RAW / "permos/bht_hyear_2*.csv"))[0], encoding="utf-8-sig")):
    if r["temp"] not in ("", "NA", "NULL"):
        deep.setdefault(names[r["borehole_id"]], {}).setdefault(float(r["depth"]), {})[int(r["time"][:4])] = float(r["temp"])
alps = {}
for k, d in deep.items():
    z = [q for q in d if abs(q - 10) <= 1]
    if z:
        alps[k] = d[min(z, key=lambda q: (abs(q - 10), -len(d[q])))]
sch = alps["SCH_5198"]; years = sorted(sch); cut = next(q for q in years if sch[q] > -.05); pace = lambda k: round(10 * stats.linregress(k, [sch[q] for q in k]).slope, 2)
out["ground"] = {"alaska": ground(alaska), "alps, 2026 edition": ground(alps),
                 "SCH_5198": {"near zero from": cut, "before": pace([q for q in years if q <= cut]), "after": pace([q for q in years if q >= cut]), "first year above 0": next(q for q in years if sch[q] > 0)}}
# is it the only crossing? yearly means near 10 m, in every hole, that went from below 0 °C to 0 °C or above, and any that went back
over, back = {}, {}
for k, s in alps.items():
    q = sorted(s)
    for a, b in zip(q, q[1:]):
        if s[a] < 0 <= s[b]:
            over.setdefault(k, []).append(b)
        if s[a] >= 0 > s[b]:
            back.setdefault(k, []).append(b)
out["yearly means near 10 m"] = {"holes": len(alps), "always below 0": sum(max(s.values()) < 0 for s in alps.values()), "always above 0": sum(min(s.values()) >= 0 for s in alps.values()), "rose to 0 or above": over, "fell back below": back}

# ---------- against the first code ----------
A, near = first, lambda a, b, p: abs(a - b) <= 3 * np.sqrt(2 * p * (100 - p) / MANY) + .05
cmp = {}
for s, L in (("west", "long west"), ("greenland", "long greenland")):
    o, m = out["sheets"][s], A["made_records"][L]["following the warming"]["speed_up"]
    w = A["afterwards"]["weak_end"][s]["speed_up"]; wait = {d: next(c["years"] for c in A["stop"][s]["cases"] if c["stop"] == 2026 and c["doubling"] == int(d)) for d in ("50", "100", "200")}
    cmp[s] = {"slope": [round(A["records"][L]["slope"], 2), o["long"]["slope"]], "same signs": all(o[k]["speeds_up"] == A["records"][f"{k} {s}"]["speed_up_sounds"] for k in ("long", "weighed")),
              "follows": [round(m, 1), o["follows, alarm"], bool(near(m, o["follows, alarm"], m))], "weak end": [round(w, 1), o["follows weakly, alarm"], bool(near(w, o["follows weakly, alarm"], w))],
              "years to wait": {d: [wait[d], o["years to wait"][d]] for d in wait}, "difference": [round(A["accounts"][L]["difference"], 3), o["difference in log-likelihood"]],
              "losing years": [A["records"][L]["run_at_end"], o["losing_years_at_the_end"]]}
cmp["ground"] = {"alaska": [round(A["ground"]["alaska"]["rho"], 3), out["ground"]["alaska"]["rank_correlation"]], "alps, 2026 edition": [round(A["afterwards"]["alps_2026"]["rho"], 3), out["ground"]["alps, 2026 edition"]["rank_correlation"]],
                 "before": [round(A["schilthorn"]["SCH_5198"]["before"], 2), out["ground"]["SCH_5198"]["before"]], "after": [round(A["schilthorn"]["SCH_5198"]["after"], 2), out["ground"]["SCH_5198"]["after"]]}
out["first and second"] = cmp
(HERE / "data117").mkdir(exist_ok=True)
(HERE / "data117/second.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(json.dumps(out, indent=1, ensure_ascii=False))
