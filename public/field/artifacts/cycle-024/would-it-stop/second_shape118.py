"""Independent check: from which year on does a reader tell runaway ice loss from
harmless (lagged-temperature) ice loss?

The second program of the better test (reading 118). Written on 31 December 2026 by a reader who had the definitions, the
two records, the warming and the fitted accounts, and neither shape118.py nor any result. Changed since only here, in the
reading of the committed files (it had them joined in one input file) and in the place of the output. Made records are
AR(1)-noisy means of five "harmless" accounts (lag tau) and three "runaway"
accounts (doubling every D years after 2026). Both families are fitted by GLS;
S = RSS(harmless) - RSS(runaway). The answer is the first n from which on
(up to n = 300) S beats the alarm line in at least 80 % of runaway records.

Usage: second_shape118.py                 self tests, then three seeds -> data118/shape_second.json
       second_shape118.py --fine SEED     one seed with finer fitting grids (printed only)
"""
import os, sys, json, time
os.environ["OMP_NUM_THREADS"] = os.environ["OPENBLAS_NUM_THREADS"] = os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_read = lambda f: json.load(open(os.path.join(HERE, f)))
_long, _late, _old = _read("data115/records.json")["long"], _read("data118/late.json")["sheets"], _read("results115.json")["accounts"]
INP = {"records": {s: {"years": _long[s]["years"], "balance_gt_per_year": _long[s]["balance"]} for s in ("west", "greenland")},
       "warming_1880_to_2025_degC": _read("data118/warming.json")["years"],
       "fitted_accounts": {s: {"harmless": _late[s]["fits"], "runaway": _old["long " + s]["feeds"]} for s in ("west", "greenland")}}
TAUS = [0, 10, 30, 100, 300]
DS = [50, 100, 200]
U_GRID = [0, 3, 6, 10, 20, 30, 50, 75, 100, 150, 300, 500, 1000]
NMAX = 300
RECORDS = 4000
SEEDS = [1, 2, 3]

_T = {int(k): v for k, v in INP["warming_1880_to_2025_degC"].items()}
_x = np.arange(1996, 2026)
PACE = np.polyfit(_x, [_T[y] for y in _x], 1)[0]


def temperature(last):
    """T for 1880..last: given to 2025, one more step of `pace` in 2026, then flat."""
    return np.array([_T[y] if y <= 2025 else _T[2025] + PACE for y in range(1880, last + 1)])


def lagged(T, tau, start):
    """L(y) after closing the share 1-exp(-1/tau) of the distance to T(y), each year."""
    k = 1.0 if tau == 0 else -np.expm1(-1.0 / tau)
    out, level = np.empty(len(T)), start
    for i, t in enumerate(T):
        level += k * (t - level)
        out[i] = level
    return out


def harmless_shape(years, tau):
    T = temperature(int(years[-1]))
    return lagged(T, tau, T[:30].mean())[years - 1880]


def whiten(x, rho):
    """AR(1) whitening along the last axis; row 0 is scaled to the stationary variance."""
    w = np.array(x, float, copy=True)
    w[..., 1:] -= rho * np.asarray(x, float)[..., :-1]
    w[..., 0] *= np.sqrt(1 - rho ** 2)
    return w


def runaway_shape(years, growth, D):
    """Runaway mean divided by its level in 2026."""
    dy = years - 2026.0
    return np.where(dy <= 0, np.exp(growth * np.minimum(dy, 0)), 2.0 ** (np.maximum(dy, 0) / D))


def harmless_explained(yw, years, tau, rho, i0):
    """Sum of squares explained by a + b*L(tau), for every record and record end >= i0."""
    L = harmless_shape(years, tau)
    L = L - L[:i0 + 1].mean()                       # same column space, better conditioned
    w1, w2 = whiten(np.ones(len(years)), rho), whiten(L, rho)
    s11, s12, s22 = np.cumsum(w1 * w1), np.cumsum(w1 * w2), np.cumsum(w2 * w2)
    b1 = np.cumsum(yw * w1, axis=-1)[..., i0:]
    b2 = np.cumsum(yw * w2, axis=-1)[..., i0:]
    s11, s12, s22 = s11[i0:], s12[i0:], s22[i0:]
    return b1 ** 2 / s11 + (b2 - b1 * (s12 / s11)) ** 2 / (s22 - s12 ** 2 / s11)


def runaway_explained(yw, years, rho, i0, growths, Dgrid):
    """Best explained sum of squares over (amplitude, growth, D); i0 is the row of 2026."""
    head = whiten(np.array([runaway_shape(years[:i0 + 1], g, 1.0) for g in growths]), rho)
    A = yw[:, :i0 + 1] @ head.T                     # records x growth
    Axx = (head ** 2).sum(axis=1)
    best = np.zeros((len(yw), len(years) - i0))
    for D in Dgrid:
        tail = whiten(runaway_shape(years, growths[0], D), rho)[i0 + 1:]
        B = np.zeros_like(best)
        B[:, 1:] = np.cumsum(yw[:, i0 + 1:] * tail, axis=1)
        Bxx = np.concatenate([[0.0], np.cumsum(tail ** 2)])
        for j in range(len(growths)):
            v = B + A[:, j:j + 1]
            v *= v
            v /= Bxx + Axx[j]
            np.maximum(best, v, out=best)
    return best


def first_year(hit_share):
    """First n from which on the share stays >= 0.8 up to NMAX (None if it does not)."""
    bad = np.nonzero(hit_share < 0.8)[0]
    if len(bad) == 0:
        return 0
    return None if bad[-1] == NMAX else int(bad[-1]) + 1


def run(sheet, seed, n_growth=24, n_D=32, records=RECORDS):
    fit = INP["fitted_accounts"][sheet]
    first = INP["records"][sheet]["years"][0]
    years = np.arange(first, 2026 + NMAX + 1)
    i0 = 2026 - first
    rho = fit["runaway"]["rho"]
    growths = np.log(2) / np.geomspace(8, 80, n_growth)
    Dgrid = np.geomspace(12, 1600, n_D)
    kinds = [("h", t) for t in TAUS] + [("r", d) for d in DS]
    rng = np.random.default_rng([seed, first])
    knows = {}                                       # tau -> (line, {D: share})
    u_lines, u_S = [], {}
    stored = {}
    for kind, p in kinds:
        if kind == "h":
            f = fit["harmless"][str(p)]
            mean, sd = f["a"] + f["b"] * harmless_shape(years, p), f["sd"]
        else:
            f = fit["runaway"]
            level = f["r0"] * np.exp(f["growth"] * (2026 - first))
            mean, sd = level * runaway_shape(years, f["growth"], p), f["sd"]
        # stationary AR(1) noise is exactly sd * white noise after whitening
        yw = whiten(mean, rho) + sd * rng.standard_normal((records, len(years)))
        run_ex = runaway_explained(yw, years, rho, i0, growths, Dgrid)
        best_u, per_tau = None, {}
        for tau in U_GRID:
            ex = harmless_explained(yw, years, tau, rho, i0)
            best_u = ex if best_u is None else np.maximum(best_u, ex)
            if tau in TAUS:
                per_tau[tau] = run_ex - ex           # S for the reader who knows tau
        S_u = run_ex - best_u
        if kind == "h":
            u_lines.append(np.percentile(S_u, 90, axis=0))
            stored[p] = np.percentile(per_tau[p], 90, axis=0)
        else:
            for tau in TAUS:
                knows.setdefault(tau, {})[p] = first_year((per_tau[tau] > stored[tau]).mean(axis=0))
            u_S[p] = S_u
    u_line = np.max(u_lines, axis=0)
    return {"knows": {str(t): {str(d): knows[t][d] for d in DS} for t in TAUS},
            "does_not_know": {str(d): first_year((u_S[d] > u_line).mean(axis=0)) for d in DS}}


def self_tests():
    T = np.array([1.0, 2.0, 3.0])
    assert np.allclose(lagged(T, 0, 0.0), T)
    k = 1 - np.exp(-1 / 2)
    a = k * 1.0
    b = a + k * (2.0 - a)
    assert np.allclose(lagged(T, 2, 0.0), [a, b, b + k * (3.0 - b)])
    # whitening against the explicit inverse covariance
    rho, n = 0.67, 8
    C = rho ** np.abs(np.subtract.outer(np.arange(n), np.arange(n))) / (1 - rho ** 2)
    W = whiten(np.eye(n), rho).T
    assert np.allclose(W.T @ W, np.linalg.inv(C))
    # cumulative-sum fits against brute-force least squares
    years = np.arange(1979, 2327)
    i0 = 2026 - 1979
    yw = np.random.default_rng(0).standard_normal((3, len(years))) * 30 - 40
    growths, Dg = np.log(2) / np.array([10.0, 25.0, 60.0]), [30.0, 150.0]
    r = runaway_explained(yw, years, rho, i0, growths, Dg)
    for tau in (0, 100, 1000):
        h = harmless_explained(yw, years, tau, rho, i0)
        for m in (0, 40, 300):
            end = i0 + m + 1
            X = whiten(np.array([np.ones(end), harmless_shape(years[:end], tau)]), rho).T
            y = yw[1, :end]
            fitv = X @ np.linalg.lstsq(X, y, rcond=None)[0]
            assert np.isclose(h[1, m], fitv @ fitv, rtol=1e-9)
    for m in (0, 1, 40, 300):
        end = i0 + m + 1
        cands = [whiten(runaway_shape(years[:end], g, D), rho) for g in growths for D in Dg]
        assert np.isclose(r[1, m], max((x @ yw[1, :end]) ** 2 / (x @ x) for x in cands), rtol=1e-9)
    print("self tests passed; pace =", round(float(PACE), 5))


def check_conventions():
    """Refit the real records and compare with the parameters given in input.json."""
    for sheet, rec in INP["records"].items():
        years, obs = np.array(rec["years"]), np.array(rec["balance_gt_per_year"])
        fit = INP["fitted_accounts"][sheet]
        for tau in TAUS:
            f = fit["harmless"][str(tau)]
            X = whiten(np.array([np.ones(len(years)), harmless_shape(years, tau)]), f["rho"]).T
            y = whiten(obs, f["rho"])
            c = np.linalg.lstsq(X, y, rcond=None)[0]
            rss = ((y - X @ c) ** 2).sum()
            print(sheet, tau, "refit a,b", c.round(3), "given", round(f["a"], 3), round(f["b"], 3),
                  "sd", round(float(np.sqrt(rss / len(y))), 3), "given", round(f["sd"], 3))
        f = fit["runaway"]
        x = whiten(np.exp(f["growth"] * (years - years[0])), f["rho"])
        y = whiten(obs, f["rho"])
        r0 = x @ y / (x @ x)
        print(sheet, "runaway refit r0", round(float(r0), 3), "given", round(f["r0"], 3),
              "sd", round(float(np.sqrt(((y - r0 * x) ** 2).mean())), 3), "given", round(f["sd"], 3))


if __name__ == "__main__":
    self_tests()
    if "--fine" in sys.argv:
        seed = int(sys.argv[sys.argv.index("--fine") + 1])
        for s in ("west", "greenland"):
            print("fine", s, json.dumps(run(s, seed, n_growth=40, n_D=56)), flush=True)
        sys.exit()
    check_conventions()
    out = {}
    for i, seed in enumerate(SEEDS):
        t = time.time()
        res = {s: run(s, seed) for s in ("west", "greenland")}
        print("seed", seed, json.dumps(res), round(time.time() - t), "s", flush=True)
        if i == 0:
            out.update(res)
            out["more_seeds"] = {}
        else:
            out["more_seeds"][str(seed)] = res
        with open(os.path.join(HERE, "data118/shape_second.json"), "w") as fh:
            json.dump(out, fh, indent=1)
