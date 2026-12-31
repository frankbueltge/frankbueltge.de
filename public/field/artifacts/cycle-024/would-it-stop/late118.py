#!/usr/bin/env python3
"""Reading 118: ice that crosses nothing but answers the warming late. What the speed-up test says of it after the warming has stopped, and when it could be told from ice whose loss feeds on itself.

    python3 late118.py warming GRAPH.TXT     joins the committed warming (1970 to 2025) with the older years of the file and writes data118/warming.json
    python3 late118.py late                  writes data118/late.json from committed files alone

The late ice is defined in PREDICTIONS118.md: loss = a + b L, and L closes each year the share 1 - exp(-1/tau) of its distance to the global temperature. The test, the fit and the runaway are those of build115.py.
Needs numpy.
"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
import build115 as b

HERE = Path(__file__).resolve().parent
OUT = HERE / "data118"
TAUS, MADE, LONGEST, SEED = [0, 10, 30, 100, 300], 2000, 600, 118
STEP, SOUND, FALSE, JUMPY = 5, 80, 10, 30                      # begin to read W = 0, 5, 10 ... years after the stop; tell: the runaway sounds in 80 of 100, the late ice in at most 10
TOLD_FOR = (50, 100, 200)                                      # the paces of the runaway for which the best case is looked for, with the stop of 2026
CASES = [(S, D) for S in b.STOPS for D in b.DOUBLINGS]


def warming(path):
    new = b.gistemp(path)
    old = {int(y): v for y, v in json.loads((HERE / "data115/records.json").read_text())["warming"].items()}
    out = {y: old.get(y, new[y]) for y in range(1880, 2026)}
    moved = max(abs(old[y] - new[y]) for y in old if y in new)
    OUT.mkdir(exist_ok=True)
    (OUT / "warming.json").write_text(json.dumps({"what": "GISTEMP v4, global, smoothed over five years; 1970 to 2025 as committed on 24 December 2026, 1880 to 1969 from the file as it stood on 31 December",
                                                  "moved_since_by_at_most": round(moved, 3), "years": {str(y): v for y, v in out.items()}}, separators=(",", ":")) + "\n")
    print("moved by at most", moved)


def lagged(T, tau, stop, per_year, until):
    """The temperature the ice has answered to by each year from 1880 to `until`; after 2025 the warming goes on at its pace until the end of `stop`."""
    rest, out = float(np.mean([T[y] for y in range(1880, 1910)])), {}
    share, now = 1.0 if tau == 0 else 1 - np.exp(-1 / tau), rest
    for y in range(1880, until + 1):
        t = T[y] if y <= 2025 else T[2025] + per_year * (min(y, stop) - 2025)
        now += share * (t - now)
        out[y] = now
    return out


def sounds(mean, noise, w, n):
    """Share of 100 made records in which the speed-up sounds when years w+1 to w+n after the stop are read."""
    return float(b.speed_up(mean[w:w + n] + noise[:, w:w + n], np.arange(n))["sounds"].mean() * 100)


def years_needed(mean, noise, w):
    """The smallest number of years, begun w years after the stop, at which the runaway sounds in 80 of 100 (search as in build115.stop)."""
    room = LONGEST - w
    if room < 10:
        return None
    lo, hi = 9, 10
    while hi < room and sounds(mean, noise, w, hi) < SOUND:
        lo, hi = hi, min(room, int(np.ceil(hi * 1.5)))
    if sounds(mean, noise, w, hi) < SOUND:
        return None
    while hi - lo > 1:
        mid = (lo + hi) // 2
        lo, hi = (lo, mid) if sounds(mean, noise, w, mid) >= SOUND else (mid, hi)
    return hi


def sheet_job(sheet):
    R = json.loads((HERE / "data115/records.json").read_text())["long"][sheet]
    old = json.loads((HERE / "results115.json").read_text())
    T = {int(y): v for y, v in json.loads((OUT / "warming.json").read_text())["years"].items()}
    yr, y = np.array(R["years"]), np.array(R["balance"]); n = len(y)
    per_year = float(np.polyfit(np.arange(1996, 2026), [T[v] for v in range(1996, 2026)], 1)[0])
    B = old["accounts"][f"long {sheet}"]["feeds"]
    fits = {}
    for tau in TAUS:
        L = lagged(T, tau, 2026, per_year, 2026)
        x = np.array([L[int(v)] for v in yr])
        A = b.loglik(y, lambda th: np.column_stack([np.ones(n), x]), [0])
        fits[tau] = {"a": float(A[2][0]), "b": float(A[2][1]), "rho": float(A[3]), "sd": float(np.sqrt(A[4])), "loglik": float(A[0])}
    best = max(q["loglik"] for q in fits.values())
    for q in fits.values():
        q["worse_than_at_once"], q["worse_than_best"], q["worse_than_runaway"] = fits[0]["loglik"] - q["loglik"], best - q["loglik"], B["loglik"] - q["loglik"]
    rng = np.random.default_rng([SEED, len(sheet)])
    red = b.ar1(MADE, LONGEST, B["rho"], B["sd"] ** 2, rng)
    blue = {tau: b.ar1(MADE, LONGEST, q["rho"], q["sd"] ** 2, rng) for tau, q in fits.items()}
    fitted, cases = float(np.log(2) / B["growth"]), []
    for S, D in CASES:
        told = next(c for c in old["stop"][sheet]["cases"] if c["stop"] == S and c["doubling"] == D)["years"]
        level = B["r0"] * np.exp(B["growth"] * (S - int(yr[0])))
        grow = level * 2 ** (np.arange(1, LONGEST + 1) / (D or fitted))
        after = {tau: np.array([q["a"] + q["b"] * v for k, v in lagged(T, tau, S, per_year, S + LONGEST).items() if k > S]) for tau, q in fits.items()}
        row = {"stop": S, "doubling": D, "told": told, "runaway_at_told": sounds(grow, red, 0, told), "late": {}}
        for tau in TAUS:
            at_stop = fits[tau]["a"] + fits[tau]["b"] * lagged(T, tau, S, per_year, S)[S]
            row["late"][tau] = {"false_at_told": sounds(after[tau], blue[tau], 0, told), "loss_at_the_stop": float(at_stop), "loss_in_the_end": float(fits[tau]["a"] + fits[tau]["b"] * (T[2025] + per_year * (S - 2025))), "loss_told": float(after[tau][told - 1])}
        if S == b.STOPS[0] and D in TOLD_FOR:
            row["best_case"] = {tau: None for tau in TAUS}
            for w in range(0, LONGEST - 9, STEP):
                if all(q and w + 10 >= q["years"] for q in row["best_case"].values()):
                    break
                m = years_needed(grow, red, w)
                for tau in TAUS if m else []:
                    n, had = m, row["best_case"][tau]
                    while w + n <= LONGEST and not (had and w + n >= had["years"]):      # a longer reading calms a test that is jumpy when short; it does not calm one that hears the late ice
                        f = sounds(after[tau], blue[tau], w, n)
                        if f <= FALSE and (n == m or sounds(grow, red, w, n) >= SOUND):
                            row["best_case"][tau] = {"years": w + n, "begin_after": w, "read": n, "false": f, "runaway": sounds(grow, red, w, n)}
                            break
                        if f > JUMPY:
                            break
                        n += 1 if n < m + 10 else 5
        cases.append(row)
        print(sheet, S, D, told, {t: round(q["false_at_told"], 1) for t, q in row["late"].items()}, {t: q and (q["begin_after"], q["read"], q["years"]) for t, q in row.get("best_case", {}).items()}, flush=True)
    return sheet, {"per_decade": per_year * 10, "fits": fits, "runaway_loglik": B["loglik"], "cases": cases}


def late():
    with ProcessPoolExecutor(2) as pool:
        got = dict(pool.map(sheet_job, ["west", "greenland"]))
    (OUT / "late.json").write_text(json.dumps({"made": MADE, "seed": SEED, "answer_times": TAUS, "longest": LONGEST, "tell": {"runaway_at_least": SOUND, "late_at_most": FALSE}, "sheets": got}, separators=(",", ":")) + "\n")
    for s, q in got.items():
        c = next(c for c in q["cases"] if c["stop"] == 2026 and c["doubling"] == 100)
        print(s, {t: (round(f["b"]), round(f["worse_than_at_once"], 2), round(f["worse_than_best"], 2)) for t, f in q["fits"].items()}, json.dumps(c))


if __name__ == "__main__":
    warming(sys.argv[2]) if sys.argv[1] == "warming" else late()
