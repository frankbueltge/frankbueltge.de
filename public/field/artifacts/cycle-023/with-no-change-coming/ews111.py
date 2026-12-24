"""Study 111: the published early-warning tests, scaled to a record's length, for many records at once.

Every function takes an array of records, one per row, and works along the rows. Window sums come from
cumulative sums, so a test on a million copies takes minutes, not days. The settings and the choice of
copies are fixed in PREDICTIONS111.md.

B14   Boulton, Allison & Lenton 2014: kernel detrending, half-record window, Kendall's tau, shuffled copies
B23   Boers 2021 with the test of Ben-Yami et al. 2023: phase-randomised copies of the detrended record
B21   the same indicators with the test as first published: phase-randomised copies of the indicator's curve
DD23  Ditlevsen & Ditlevsen 2023: last window against the baseline, two standard errors (their equation 4)
"""
import numpy as np

MONTH = 1.0 / 12.0
ALARM = 0.05


def settings(n):
    """The published settings as whole months of a record of n months."""
    return {
        "b14_bandwidth": n * 100 / 800,          # kernel bandwidth, 100 of 800 years
        "b14_window": n // 2,                    # 400 of 800 years
        "b21_running": 2 * int(n * 50 / 151 / 2) + 1,  # running mean, 50 of 151 years, odd
        "b21_window": round(n * 70 / 151),       # 70 of 151 years
        "dd_window": round(n * 50 / 151),        # 50 of 151 years
        "dd_baseline": round(n * 54 / 151),      # 1870 to 1924, 54 of 151 years
    }


# ---------- detrending ----------

def kernel_matrix(n, sd):
    d = np.subtract.outer(np.arange(n), np.arange(n))
    w = np.exp(-0.5 * (d / sd) ** 2)
    return w / w.sum(1, keepdims=True)


def running_matrix(n, r):
    h = r // 2
    d = np.abs(np.subtract.outer(np.arange(n), np.arange(n)))
    w = (d <= h).astype(float)                   # at the edges the window shrinks, nothing is dropped
    return w / w.sum(1, keepdims=True)


def detrend(x, w):
    return x - x @ w.T


# ---------- indicators in sliding windows ----------

def _wsum(a, k):
    """Sums over every run of k consecutive columns."""
    c = np.cumsum(np.concatenate([np.zeros((a.shape[0], 1)), a], 1), 1)
    return c[:, k:] - c[:, :-k]


def variance_ac1(x, w):
    """Variance and lag-1 autocorrelation of every window of w months, the window's mean removed."""
    x = x - x.mean(1, keepdims=True)
    s1, s2 = _wsum(x, w), _wsum(x * x, w)
    m = s1 / w
    var = s2 / w - m * m
    p = _wsum(x[:, 1:] * x[:, :-1], w - 1)
    lo = s1 - x[:, w - 1:]                        # sum without the window's last month
    hi = s1 - x[:, :x.shape[1] - w + 1]           # sum without its first
    cov = p - m * (lo + hi) + (w - 1) * m * m
    return var, cov / (w * var)


def restoring_rate(x, w, iterations=9):
    """Boers' restoring rate: dx regressed on x in every window, with autocorrelated noise.

    The iterated generalised least squares of the published method (ordinary fit, lag-1 autocorrelation of the
    residuals by Yule-Walker, refit on the whitened data; nine updates, as statsmodels' GLSAR does with
    maxiter=10), written in window sums of lagged products.
    """
    x = x - x.mean(1, keepdims=True)
    n = x.shape[1]
    N = w - 1                                     # pairs (x_t, x_{t+1} - x_t) in a window
    x0, y = x[:, :-1], np.diff(x, axis=1)
    X, Y = _wsum(x0, N), _wsum(y, N)
    XX, XY, YY = _wsum(x0 * x0, N), _wsum(x0 * y, N), _wsum(y * y, N)
    # the same over the N-1 consecutive pairs: a = value now, b = value a month before
    k = N - 1
    xa, xb, ya, yb = x0[:, 1:], x0[:, :-1], y[:, 1:], y[:, :-1]
    s = {}
    for name, v in (("xa", xa), ("xb", xb), ("ya", ya), ("yb", yb), ("xaxa", xa * xa), ("xbxb", xb * xb),
                    ("xaxb", xa * xb), ("xaya", xa * ya), ("xbyb", xb * yb), ("xayb", xa * yb), ("xbya", xb * ya),
                    ("yayb", ya * yb)):
        s[name] = _wsum(v, k)
    assert X.shape[1] == n - w + 1 == s["xa"].shape[1]

    def slope(rho):
        sx = s["xa"] - rho * s["xb"]
        sy = s["ya"] - rho * s["yb"]
        sxx = s["xaxa"] - 2 * rho * s["xaxb"] + rho * rho * s["xbxb"]
        sxy = s["xaya"] - rho * (s["xayb"] + s["xbya"]) + rho * rho * s["xbyb"]
        return (sxy - sx * sy / k) / (sxx - sx * sx / k)

    b = slope(0.0)
    for _ in range(iterations):
        me = (Y - b * X) / N                      # mean of e = y - b x over the window
        r0 = (YY - 2 * b * XY + b * b * XX) / N - me * me
        ea = s["ya"] - b * s["xa"]
        eb = s["yb"] - b * s["xb"]
        eab = s["yayb"] - b * (s["xayb"] + s["xbya"]) + b * b * s["xaxb"]
        r1 = (eab - me * (ea + eb) + k * me * me) / k
        b = slope(r1 / r0)
    return b


# ---------- measures of a rise ----------

def slope_in_time(z):
    t = np.arange(z.shape[1]) - (z.shape[1] - 1) / 2
    return z @ t / (t @ t)


def kendall_tau(z):
    n = z.shape[1]
    s = np.zeros(z.shape[0])
    z = z.astype(np.float32)
    for lag in range(1, n):
        s += np.sign(z[:, lag:] - z[:, :-lag]).sum(1)
    return s / (n * (n - 1) / 2)


def phase_copies(z, k, rng):
    """k phase-randomised copies of one series: its spectrum kept, its order in time drawn anew."""
    n = z.shape[0]
    f = np.fft.rfft(z - z.mean())
    ph = np.exp(2j * np.pi * rng.random((k, f.shape[0])))
    ph[:, 0] = 1
    if n % 2 == 0:
        ph[:, -1] = np.where(ph[:, -1].real >= 0, 1, -1)
    return np.fft.irfft(f * ph, n=n, axis=1)


def p_value(obs, null):
    """Share of copies that rise at least as much; the record counts as one of them."""
    return (1 + (null >= obs).sum()) / (1 + null.shape[0])


# ---------- the tests ----------

B21_NAMES = ("variance", "autocorrelation", "restoring_rate")


def b14_indicators(x, cfg, sd_factor=0.3706):
    n = x.shape[1]
    res = detrend(x, kernel_matrix(n, sd_factor * cfg["b14_bandwidth"]))
    return res, variance_ac1(res, cfg["b14_window"])


def b14_null(res_pool, n, cfg, k, rng):
    """tau of the two indicators on k copies drawn from res_pool with replacement (white noise if None)."""
    out = [[], []]
    for start in range(0, k, 5000):
        m = min(5000, k - start)
        c = rng.standard_normal((m, n)) if res_pool is None else rng.choice(res_pool, size=(m, n))
        v, a = variance_ac1(c, cfg["b14_window"])
        out[0].append(kendall_tau(v)); out[1].append(kendall_tau(a))
    return np.concatenate(out[0]), np.concatenate(out[1])


def b21_detrended(x, cfg):
    return detrend(x, running_matrix(x.shape[1], cfg["b21_running"]))


def b21_indicators(res, cfg):
    v, a = variance_ac1(res, cfg["b21_window"])
    return v, a, restoring_rate(res, cfg["b21_window"])


def dd23(x, cfg):
    """Every window's variance and autocorrelation, the baseline's, and the upper edge of its band."""
    n, w, b = x.shape[1], cfg["dd_window"], cfg["dd_baseline"]
    base_v, base_r = variance_ac1(x[:, :b], b)
    base_v, base_r = base_v[:, 0], base_r[:, 0]
    # windows with their straight line removed
    P = np.eye(w)
    t = np.arange(w) - (w - 1) / 2
    P -= np.outer(t, t) / (t @ t) + 1.0 / w
    win = np.lib.stride_tricks.sliding_window_view(x, w, axis=1)
    r = win @ P
    v = (r * r).mean(2)
    a = (r[:, :, 1:] * r[:, :, :-1]).mean(2) * (w - 1) / w / v
    with np.errstate(invalid="ignore", divide="ignore"):
        alpha = np.where(base_r > 0, -np.log(np.where(base_r > 0, base_r, 1)) / MONTH, np.nan)
        tw = w * MONTH
        se_v = np.sqrt(2 * base_v ** 2 / (alpha * tw))
        se_r = np.sqrt(2 * alpha * MONTH ** 2 / tw)
    return {"variance": v, "autocorrelation": a, "base_v": base_v, "base_r": base_r,
            "edge_v": base_v + 2 * se_v, "edge_r": base_r + 2 * se_r, "alpha": alpha,
            "strict": dd23_strict(v[:, -1], a[:, -1], base_v, base_r, w)}


def dd23_strict(v, a, base_v, base_r, w):
    """Their equations 7 and 8: the rise must exceed twice the sum of both standard errors."""
    tw = w * MONTH
    with np.errstate(invalid="ignore", divide="ignore"):
        al0 = np.where(base_r > 0, -np.log(np.where(base_r > 0, base_r, 1)) / MONTH, np.nan)
        al = np.where(a > 0, -np.log(np.where(a > 0, a, 1)) / MONTH, np.nan)
        se_v = np.sqrt(2 * base_v ** 2 / (al0 * tw)) + np.sqrt(2 * v ** 2 / (al * tw))
        se_r = np.sqrt(2 * al0 * MONTH ** 2 / tw) + np.sqrt(2 * al * MONTH ** 2 / tw)
        return np.stack([v - base_v > 2 * se_v, a - base_r > 2 * se_r], 1)


TESTS = ["B14 variance", "B14 autocorrelation", "B23 variance", "B23 autocorrelation", "B23 restoring rate",
         "DD23 variance", "DD23 autocorrelation"]
BESIDE = ["B21 variance", "B21 autocorrelation", "B21 restoring rate",
          "DD23 variance, strict", "DD23 autocorrelation, strict"]


def run_tests(x, seed, copies=399, b14_reference=None, sd_factor=0.3706):
    """Which tests sound on each record of x. Returns a boolean array: the seven tests, then the five beside."""
    rng = np.random.default_rng(seed)
    m, n = x.shape
    cfg = settings(n)
    out = np.zeros((m, 12), bool)
    # B14: tau against shared copies of white noise
    _, (v, a) = b14_indicators(x, cfg, sd_factor)
    ref = b14_reference if b14_reference is not None else b14_null(None, n, cfg, 20000, rng)
    for j, (z, r) in enumerate(((v, ref[0]), (a, ref[1]))):
        out[:, j] = kendall_tau(z) > np.quantile(r, 1 - ALARM)
    # B23 and B21
    res = b21_detrended(x, cfg)
    ind = b21_indicators(res, cfg)
    obs = [slope_in_time(z) for z in ind]
    for i in range(m):
        c = b21_indicators(phase_copies(res[i], copies, rng), cfg)
        for j in range(3):
            out[i, 2 + j] = p_value(obs[j][i], slope_in_time(c[j])) <= ALARM
            own = slope_in_time(phase_copies(ind[j][i], copies, rng))
            out[i, 7 + j] = p_value(obs[j][i], own) <= ALARM
    # DD23
    d = dd23(x, cfg)
    out[:, 5] = d["variance"][:, -1] > d["edge_v"]
    out[:, 6] = d["autocorrelation"][:, -1] > d["edge_r"]
    out[:, 10:] = d["strict"]
    return out


# ---------- records to test ----------

def remove_calendar_mean(x):
    """The mean of each calendar month removed, as for the direct record (whole years only)."""
    m, n = x.shape
    return (x.reshape(m, n // 12, 12) - x.reshape(m, n // 12, 12).mean(1, keepdims=True)).reshape(m, n)


def fit_autoregression(x, max_order=12):
    """Yule-Walker fit, order by BIC."""
    x = x - x.mean()
    n = len(x)
    r = np.array([x[:n - k] @ x[k:] / n for k in range(max_order + 1)])
    best = None
    for p in range(1, max_order + 1):
        R = r[np.abs(np.subtract.outer(np.arange(p), np.arange(p)))]
        phi = np.linalg.solve(R, r[1:p + 1])
        s2 = r[0] - phi @ r[1:p + 1]
        bic = n * np.log(s2) + p * np.log(n)
        if best is None or bic < best[0]:
            best = (bic, p, phi, s2)
    return {"order": best[1], "phi": best[2], "sigma2": best[3], "variance": r[0], "acf": r / r[0]}


def simulate_autoregression(phi, sigma2, m, n, rng, burn=240):
    p = len(phi)
    x = np.zeros((m, n + burn + p))
    e = rng.standard_normal((m, n + burn + p)) * np.sqrt(sigma2)
    for t in range(p, x.shape[1]):
        x[:, t] = x[:, t - p:t][:, ::-1] @ phi + e[:, t]
    return x[:, -n:]


DD = {"A_lambda0": 2.34, "A": 0.86, "sigma2": 0.3, "t0": 1924.0, "tc": 2065.0}


def simulate_dd23(m, start, months, rng, ramp=True, steps=10, spin_up=20.0, par=DD):
    """DD23's equation (1)-(2), read once a month from `start`; ramp=False holds it at its state before 1924.

    Returns the records and a flag for those that had already fallen over by the last month.
    """
    A, lam0, s = par["A"], -par["A_lambda0"] / par["A"], np.sqrt(par["sigma2"])
    t = (par["t0"] if ramp else start) - spin_up
    dt = MONTH / steps
    x = np.full(m, np.sqrt(-lam0 / A)) + rng.standard_normal(m) * s / np.sqrt(4 * np.sqrt(-A * lam0))
    out = np.zeros((m, months))
    k = int(round((start - t) / MONTH))
    alive = np.ones(m, bool)
    for month in range(k + months):
        for i in range(steps):
            now = t + (month * steps + i) * dt
            lam = lam0 * (1 - max(0.0, now - par["t0"]) / (par["tc"] - par["t0"])) if ramp else lam0
            x = x - (A * x * x + lam) * dt + s * np.sqrt(dt) * rng.standard_normal(m)
            alive &= x > -3
            x = np.where(alive, x, -3)
        if month >= k:
            out[:, month - k] = x
    return out, ~alive
