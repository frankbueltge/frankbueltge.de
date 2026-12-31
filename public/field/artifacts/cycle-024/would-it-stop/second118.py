"""Second, independent program for reading 118 (the late ice).

Written from PREDICTIONS118.md (with PREDICTIONS115.md for the speed-up test)
and the two input data files only, without sight of the first program or of
any result file of reading 118. Filed by the conductor as handed in; only the two
paths were changed: it reads from its own folder and writes data118/second_run.json.
data118/second.json holds the run of 31 December, four more seeds, and a side check
with the other usual formula for the autocorrelation in the speed-up test.

Choices where the description leaves room:
- L in 1880 is the 1880-1909 mean after one step towards T(1880) (rest before
  1880, the answer acts from 1880 on). The other reading (L1880 = mean) is
  computed as a side check of the fits.
- Speed-up test: OLS, then lag-one autocorrelation of the untransformed
  residuals (sum e_t e_{t-1} / sum e_t^2), Prais-Winsten refit, repeated to
  convergence; s^2 = RSS/(n-2); sounds when slope + t * se < 0.
- "Straight-line pace 1996 to 2025": least-squares slope of those 30 years.
- The runaway's noise after the stop keeps the same size while its loss grows.
"""
import json, os, time
import numpy as np
from scipy.optimize import minimize_scalar, minimize
from scipy.signal import lfilter
from scipy.stats import t as tdist

HERE = os.path.dirname(os.path.abspath(__file__))
STUDY = HERE
SEED = 902311
NREC, NYEARS = 2000, 600
TAUS = [0, 10, 30, 100, 300]
SHEETS = ["west", "greenland"]
READ_AT = {"west": 57, "greenland": 84}
STOP = 2026

rec = json.load(open(os.path.join(STUDY, "data115/records.json")))["long"]
warm = {int(k): v for k, v in json.load(open(os.path.join(STUDY, "data118/warming.json")))["years"].items()}

yrs = np.arange(1880, STOP + NYEARS + 1)
pace = np.polyfit(np.arange(1996, 2026), [warm[y] for y in range(1996, 2026)], 1)[0]
T = np.array([warm[y] if y <= 2025 else warm[2025] + pace for y in yrs])
REST = np.mean([warm[y] for y in range(1880, 1910)])


def late(tau, start_at_mean=False):
    """L(year) for every year in yrs."""
    if tau == 0:
        return T.copy()
    k = 1 - np.exp(-1.0 / tau)
    out = np.empty_like(T)
    prev = REST
    for i, v in enumerate(T):
        if not (start_at_mean and i == 0):
            prev = prev + k * (v - prev)
        out[i] = prev
    return out


def whiten(v, phi):
    w = v.astype(float).copy()
    w[1:] = v[1:] - phi * v[:-1]
    w[0] = v[0] * np.sqrt(1 - phi * phi)
    return w


def loglik(rss, n, phi):
    """Full AR(1) Gaussian log-likelihood with the innovation variance at its maximum."""
    s2 = rss / n
    return -0.5 * n * (np.log(2 * np.pi * s2) + 1) + 0.5 * np.log(1 - phi * phi)


def fit_linear(y, x):
    X = np.column_stack([np.ones_like(x), x])
    n = len(y)

    def solve(phi):
        wX = np.column_stack([whiten(X[:, 0], phi), whiten(X[:, 1], phi)])
        wy = whiten(y, phi)
        beta = np.linalg.lstsq(wX, wy, rcond=None)[0]
        rss = np.sum((wy - wX @ beta) ** 2)
        return beta, rss

    grid = np.linspace(-0.995, 0.995, 399)
    vals = [loglik(solve(p)[1], n, p) for p in grid]
    p0 = grid[int(np.argmax(vals))]
    r = minimize_scalar(lambda p: -loglik(solve(p)[1], n, p), bounds=(max(p0 - 0.01, -0.9999), min(p0 + 0.01, 0.9999)),
                        method="bounded", options={"xatol": 1e-10})
    phi = float(r.x)
    beta, rss = solve(phi)
    return dict(a=float(beta[0]), b=float(beta[1]), phi=phi, sd=float(np.sqrt(rss / n)), loglik=float(-r.fun))


def fit_runaway(y, t):
    n = len(y)

    def solve(g, phi):
        wf = whiten(np.exp(g * t), phi)
        wy = whiten(y, phi)
        r0 = wf @ wy / (wf @ wf)
        return r0, np.sum((wy - r0 * wf) ** 2)

    def nll(p):
        g, phi = p
        if abs(phi) >= 0.9999 or abs(g) > 1:
            return 1e12
        return -loglik(solve(g, phi)[1], n, phi)

    starts = sorted(((nll((g, p)), g, p) for g in np.linspace(-0.1, 0.3, 401) for p in np.linspace(-0.9, 0.98, 95)))[:5]
    best = min((minimize(nll, [g, p], method="Nelder-Mead", options={"xatol": 1e-9, "fatol": 1e-10, "maxiter": 5000})
                for _, g, p in starts), key=lambda r: r.fun)
    g, phi = map(float, best.x)
    r0, rss = solve(g, phi)
    return dict(r0=float(r0), g=g, phi=phi, sd=float(np.sqrt(rss / n)), loglik=float(-best.fun))


def noise(rng, phi, sd):
    e = rng.standard_normal((NREC, NYEARS)) * sd
    e[:, 0] /= np.sqrt(1 - phi * phi)
    return lfilter([1.0], [1.0, -phi], e, axis=1)


class Windows:
    """Speed-up test on any window of a set of records, from cumulative sums."""

    def __init__(self, Y):
        self.Y = Y
        t = np.arange(NYEARS) - NYEARS / 2.0
        self.t = t
        z = lambda a: np.concatenate([np.zeros((a.shape[0], 1)), np.cumsum(a, axis=1)], axis=1)
        self.Sy, self.Sty = z(Y), z(Y * t)
        self.Syy = z(Y * Y)
        lag = np.zeros_like(Y); lag[:, 1:] = Y[:, :-1]
        self.Syl = z(Y * lag)                 # y_i y_{i-1}
        self.Stl = z(lag * t)                 # t_i y_{i-1}
        lead = np.zeros_like(Y); lead[:, :-1] = Y[:, 1:]
        self.Sly = z(lead * t)                # t_i y_{i+1}

    def share(self, W, n):
        """Percent of records that sound when years W..W+n-1 after the stop are read."""
        i, j = W, W + n
        Y = self.Y
        # time centred on the window
        c = self.t[i] + (n - 1) / 2.0
        x0 = -(n - 1) / 2.0
        x1 = -x0
        Sx2 = n * (n * n - 1) / 12.0
        Sy = self.Sy[:, j] - self.Sy[:, i]
        Sxy = self.Sty[:, j] - self.Sty[:, i] - c * Sy
        Syy = self.Syy[:, j] - self.Syy[:, i]
        yf, yl = Y[:, i], Y[:, j - 1]
        # lag sums over pairs k = i+1 .. j-1
        Pyy = self.Syl[:, j] - self.Syl[:, i + 1]                       # y_k y_{k-1}
        Pxl = self.Stl[:, j] - self.Stl[:, i + 1] - c * (Sy - yl)       # x_k y_{k-1}
        Ply = (self.Sly[:, j - 1] - self.Sly[:, i]) - c * (Sy - yf)     # x_{k-1} y_k
        # x sums over the pairs
        Pxx = Sx2 - x0 * x0                  # sum x_k^2, k = i+1..
        Qxx = Sx2 - x1 * x1                  # sum x_{k-1}^2
        xk = np.arange(1, n) + x0
        Rxx = float(np.sum(xk * (xk - 1)))   # x_k x_{k-1}
        sxk, sxl = -x0, -x1                  # sum x_k, sum x_{k-1}
        m = n - 1

        def resid_phi(a, b):
            see = Syy - 2 * a * Sy - 2 * b * Sxy + n * a * a + b * b * Sx2
            cross = (Pyy - a * ((Sy - yf) + (Sy - yl)) - b * (Pxl + Ply)
                     + m * a * a + a * b * (sxk + sxl) + b * b * Rxx)
            return cross / see

        a = Sy / n
        b = Sxy / Sx2
        phi = np.clip(resid_phi(a, b), -0.999, 0.999)
        for _ in range(200):
            k = 1 - phi * phi
            q = 1 - phi
            # Prais-Winsten normal equations for columns (1, x)
            A11 = k + m * q * q
            A12 = k * x0 + q * (sxk - phi * sxl)
            A22 = k * x0 * x0 + Pxx - 2 * phi * Rxx + phi * phi * Qxx
            g1 = k * yf + q * ((Sy - yf) - phi * (Sy - yl))
            Sxk_yk = Sxy - x0 * yf           # sum x_k y_k
            Sxl_yl = Sxy - x1 * yl           # sum x_{k-1} y_{k-1}
            g2 = k * x0 * yf + Sxk_yk - phi * (Pxl + Ply) + phi * phi * Sxl_yl
            det = A11 * A22 - A12 * A12
            a = (A22 * g1 - A12 * g2) / det
            b = (A11 * g2 - A12 * g1) / det
            new = np.clip(resid_phi(a, b), -0.999, 0.999)
            done = np.max(np.abs(new - phi)) < 1e-7
            if done:
                break
            phi = new
        k = 1 - phi * phi
        yy = k * yf * yf + (Syy - yf * yf) - 2 * phi * Pyy + phi * phi * (Syy - yl * yl)
        rss = np.maximum(yy - a * g1 - b * g2, 0)
        se = np.sqrt(rss / (n - 2) * A11 / det)
        return 100.0 * float(np.mean(b + tdist.ppf(0.975, n - 2) * se < 0))


def direct_test(y):
    """Plain one-record version of the same test, for checking and for the real records."""
    n = len(y)
    X = np.column_stack([np.ones(n), np.arange(n) - (n - 1) / 2.0])
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    phi = None
    for _ in range(500):
        e = y - X @ beta
        new = float(np.clip((e[1:] @ e[:-1]) / (e @ e), -0.999, 0.999))
        if phi is not None and abs(new - phi) < 1e-10:
            break
        phi = new
        wX = np.column_stack([whiten(X[:, 0], phi), whiten(X[:, 1], phi)])
        wy = whiten(y, phi)
        beta = np.linalg.lstsq(wX, wy, rcond=None)[0]
    rss = np.sum((wy - wX @ beta) ** 2)
    se = np.sqrt(rss / (n - 2) * np.linalg.inv(wX.T @ wX)[1, 1])
    half = tdist.ppf(0.975, n - 2) * se
    return dict(slope=float(beta[1]), lo=float(beta[1] - half), hi=float(beta[1] + half), phi=phi)


def best_case(wl, wr, run_cache):
    """Smallest W+n (W in steps of 5, every n >= 10) with runaway >= 80 and late <= 10."""
    for total in range(10, 601):
        hits = []
        for W in range(0, total - 10 + 1, 5):
            n = total - W
            if (W, n) not in run_cache:
                run_cache[(W, n)] = wr.share(W, n)
            r = run_cache[(W, n)]
            if r < 80:
                continue
            f = wl.share(W, n)
            if f <= 10:
                hits.append(dict(total=total, W=W, n=n, runaway=r, late=f))
        if hits:
            return dict(first=hits[0], all_at_that_total=hits)
    return None


def main():
    t0 = time.time()
    out = dict(seed=SEED, records=NREC, pace_per_year=float(pace), rest=float(REST),
               T2026=float(warm[2025] + pace), sheets={})
    for si, s in enumerate(SHEETS):
        years = np.array(rec[s]["years"]); y = np.array(rec[s]["balance"], float)
        idx = years - 1880
        first = int(years[0])
        o = out["sheets"][s] = dict(real_record_speedup=direct_test(y), fits={}, fits_other_start={}, at_fixed={}, best_case={})
        print(s, "real record", o["real_record_speedup"], flush=True)
        for tau in TAUS:
            o["fits"][str(tau)] = fit_linear(y, late(tau)[idx])
            o["fits_other_start"][str(tau)] = fit_linear(y, late(tau, True)[idx])
        for d in (o["fits"], o["fits_other_start"]):
            base = d["0"]["loglik"]
            for f in d.values():
                f["worse_than_tau0"] = base - f["loglik"]
        ru = o["runaway_fit"] = fit_runaway(y, (years - first).astype(float))
        ru["worse_than_tau0"] = o["fits"]["0"]["loglik"] - ru["loglik"]
        for tau in TAUS:
            print(" fit", tau, {k: round(v, 5) for k, v in o["fits"][str(tau)].items()},
                  "other start worse", round(o["fits_other_start"][str(tau)]["worse_than_tau0"], 4), flush=True)
        print(" runaway", ru, flush=True)

        after = np.arange(STOP + 1, STOP + NYEARS + 1)
        rmean = ru["r0"] * np.exp(ru["g"] * (STOP - first)) * 2.0 ** ((after - STOP) / 100.0)
        rng = np.random.default_rng([SEED, si, 99])
        wr = Windows(rmean + noise(rng, ru["phi"], ru["sd"]))
        o["at_fixed"]["runaway"] = wr.share(0, READ_AT[s])
        run_cache = {}
        for ti, tau in enumerate(TAUS):
            f = o["fits"][str(tau)]
            mean = f["a"] + f["b"] * late(tau)[after - 1880]
            rng = np.random.default_rng([SEED, si, ti])
            wl = Windows(mean + noise(rng, f["phi"], f["sd"]))
            o["at_fixed"][str(tau)] = wl.share(0, READ_AT[s])
            # check of the fast test against the plain one
            for W, n in ((0, 10), (35, 41), (200, 120)):
                plain = [direct_test(wl.Y[k, W:W + n]) for k in range(60)]
                a = 100 * np.mean([p["hi"] < 0 for p in plain])
                sub = Windows.__new__(Windows); sub.__dict__ = {k: (v[:60] if k != "t" else v) for k, v in wl.__dict__.items()}
                b = sub.share(W, n)
                assert abs(a - b) < 1e-9, (s, tau, W, n, a, b)
            if tau != 300:
                o["best_case"][str(tau)] = best_case(wl, wr, run_cache)
            print(" tau", tau, "at", READ_AT[s], o["at_fixed"][str(tau)], "runaway", o["at_fixed"]["runaway"],
                  "best", o["best_case"].get(str(tau), {}) and o["best_case"].get(str(tau), {}).get("first"),
                  round(time.time() - t0, 1), flush=True)
        # smallest number of years after the stop (W=0) at which the runaway sounds in 80 of 100
        o["runaway_first_n_at_80_from_stop"] = next((n for n in range(10, 601) if wr.share(0, n) >= 80), None)
        json.dump(out, open(os.path.join(HERE, "data118", "second_run.json"), "w"), indent=1)
    print("done", time.time() - t0)


main()
