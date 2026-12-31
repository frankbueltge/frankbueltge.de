"""Study 119, the tools: the memory of every cell, its rise, and forests made to have none. Needs numpy and numba."""
import numpy as np
from numba import njit, prange

WINDOW, FIRST_YEAR, MONTHS = 60, 1991, 312
WINDOWS = MONTHS - WINDOW + 1                                   # windows end from December 1995 to December 2016


def end(year, month=1):
    """Which window ends in this month."""
    return (year - FIRST_YEAR) * 12 + month - WINDOW


@njit(parallel=True, cache=True)
def memory(X):
    """Slope of a month on the month before, least squares with a constant, in every window of 60 months."""
    n, T = X.shape
    O = np.empty((n, T - WINDOW + 1))
    m = WINDOW - 1
    for k in prange(n):
        x = X[k]
        sa = sb = saa = sab = 0.0
        for t in range(m):
            a, b = x[t], x[t + 1]
            sa += a; sb += b; saa += a * a; sab += a * b
        for s in range(T - WINDOW + 1):
            O[k, s] = (sab - sa * sb / m) / (saa - sa * sa / m)
            if s < T - WINDOW:
                a, b, c, d = x[s], x[s + 1], x[s + m], x[s + m + 1]
                sa += c - a; sb += d - b; saa += c * c - a * a; sab += c * d - a * b
    return O


@njit(parallel=True, cache=True)
def rises(M):
    """Kendall's sum of signs from every first window to the last: above zero, the cell rises."""
    n, T = M.shape
    S = np.zeros((n, T), np.int32)
    for k in prange(n):
        x = M[k].astype(np.float32)
        total = 0
        for i in range(T - 2, -1, -1):
            v, up, down = x[i], 0, 0
            for j in range(i + 1, T):
                up += x[j] > v
                down += x[j] < v
            total += up - down
            S[k, i] = total
    return S


def tau(S, start):
    n = WINDOWS - start
    return S[..., start] / (n * (n - 1) / 2)


def curve_test(curve, copies, rng):
    """The authors' test: the share of copies of the curve, with shuffled phases, that have a higher tau."""
    n = len(curve)
    f = np.fft.rfft(curve - curve.mean())
    a = np.exp(2j * np.pi * rng.random((copies, len(f))))
    a[:, 0] = 1
    if n % 2 == 0:
        a[:, -1] = np.where(rng.random(copies) < 0.5, -1.0, 1.0)
    C = np.fft.irfft(f * a, n)
    own = rises_whole(curve[None])[0]
    return float(np.mean(rises_whole(C) > own))


@njit(parallel=True, cache=True)
def rises_whole(M):
    n, T = M.shape
    S = np.zeros(n, np.int64)
    for k in prange(n):
        x = M[k]
        total = 0
        for i in range(T - 1):
            v, up, down = x[i], 0, 0
            for j in range(i + 1, T):
                up += x[j] > v
                down += x[j] < v
            total += up - down
        S[k] = total
    return S


@njit(parallel=True, cache=True)
def run(phi, push, x0):
    """x(t) = phi x(t-1) + push(t), cell by cell."""
    n, T = push.shape
    X = np.empty((n, T + 1))
    for k in prange(n):
        X[k, 0] = v = x0[k]
        for t in range(T):
            v = phi[k] * v + push[k, t]
            X[k, t + 1] = v
    return X


@njit(parallel=True, cache=True)
def run_changing(phi, more, push, x0):
    """The same with a memory that grows by more(t)."""
    n, T = push.shape
    X = np.empty((n, T + 1))
    for k in prange(n):
        X[k, 0] = v = x0[k]
        for t in range(T):
            v = min(0.98, phi[k] + more[t]) * v + push[k, t]
            X[k, t + 1] = v
    return X


def fit(X, W=None):
    """Constant memory and, where given, the answer to a driver W: least squares on the whole record, cell by cell."""
    y, a = X[:, 1:], X[:, :-1]
    y0, a0 = y - y.mean(1, keepdims=True), a - a.mean(1, keepdims=True)
    if W is None:
        phi = (a0 * y0).sum(1) / (a0 * a0).sum(1)
        return phi, y0 - phi[:, None] * a0
    w = W[:, 1:]
    w0 = w - w.mean(1, keepdims=True)
    aa, ww, aw = (a0 * a0).sum(1), (w0 * w0).sum(1), (a0 * w0).sum(1)
    ay, wy = (a0 * y0).sum(1), (w0 * y0).sum(1)
    det = aa * ww - aw * aw
    phi, b = (ww * ay - aw * wy) / det, (aa * wy - aw * ay) / det
    left = y0 - phi[:, None] * a0 - b[:, None] * w0
    se = np.sqrt((left ** 2).sum(1) / (left.shape[1] - 3) * aa / det)
    return phi, left, b, se, w0


def new_phases(F, rng, n=MONTHS):
    """The record's waves with new phases, the same new phases in every cell; F is its spectrum, n its number of months."""
    a = np.exp(2j * np.pi * rng.random(F.shape[1]))
    a[0] = 0
    if n % 2 == 0:
        a[-1] = rng.choice([-1.0, 1.0])                         # of an even number of months the last wave has no phase of its own
    return np.fft.irfft(F * a, n, axis=1)


def levelling():
    """R's stl(x, "periodic") as one matrix: what is left of a monthly record once trend and seasons are taken off."""
    from statsmodels.tsa.seasonal import STL
    n, s = MONTHS, 10 * MONTHS + 1
    L = np.empty((n, n))
    for j in range(n):
        x = np.zeros(n)
        x[j] = 1
        r = STL(x, period=12, seasonal=s, seasonal_deg=0, trend=19, low_pass=13, seasonal_jump=int(np.ceil(s / 10)),
                trend_jump=2, low_pass_jump=2, robust=False).fit(inner_iter=2, outer_iter=0)
        season = r.seasonal.reshape(-1, 12).mean(0)
        L[:, j] = x - np.tile(season, n // 12) - r.trend
    return L


def spans(early=False):
    """The instruments the Ku-band record joins: first and last month (Moesinger et al. 2020, table 1), and how reliable Smith et al. 2023,
    table S1, take each to be. They set those values partly so that made records match the record's own pattern, and end SSM/I in 2002 (early)."""
    return [(((1991, 1), (2002, 4) if early else (2009, 4)), 0.7), (((1997, 12), (2015, 4)), 0.5), (((2002, 6), (2011, 10)), 0.88),
            (((2003, 2), (2012, 7)), 0.44), (((2012, 7), (2016, 12)), 1.0)]


def satellites():
    """How many instruments are joined, month by month."""
    months = [(FIRST_YEAR + t // 12, t % 12 + 1) for t in range(MONTHS)]
    return np.array([sum(a <= m <= b for (a, b), _ in spans()) for m in months])


def rated(early=False):
    """The noise of the joined record when each instrument has its own, against SSM/I alone."""
    months = [(FIRST_YEAR + t // 12, t % 12 + 1) for t in range(MONTHS)]
    out = []
    for m in months:
        r = [q for (a, b), q in spans(early) if a <= m <= b]
        out.append(sum(1 / q ** 2 for q in r) / len(r) ** 2 * 0.7 ** 2)
    return np.array(out)
