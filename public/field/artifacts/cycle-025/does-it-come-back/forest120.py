"""Study 120, the tools: what study 119 did for one record of 312 months, for records of any length, first month and with holes. Needs numpy, numba, statsmodels."""
import numpy as np
from numba import njit, prange
import forest119 as f

WINDOW = f.WINDOW


def at(first, year, month):
    """Which month of a record that begins in `first` = (year, month)."""
    return (year - first[0]) * 12 + month - first[1]


def ends(first, year, month):
    """Which window ends in this month."""
    return at(first, year, month) - WINDOW + 1


_L = {}


def levelling(n, how="stl"):
    """What is left of n months once trend and seasons are off, as one matrix. "stl": the study's own way, R's stl(x, "periodic"), for any n.
    "stl, slow": the same with a trend three times as stiff (57 months). "line": each month's mean and one straight line."""
    if (n, how) not in _L:
        if how == "line":
            t = np.arange(n)
            B = np.column_stack([(t % 12 == m).astype(float) for m in range(12)] + [t - t.mean()])
            _L[n, how] = np.eye(n) - B @ np.linalg.pinv(B)
        else:
            from statsmodels.tsa.seasonal import STL
            s, L = 10 * n + 1, np.empty((n, n))
            for j in range(n):
                x = np.zeros(n)
                x[j] = 1
                r = STL(x, period=12, seasonal=s, seasonal_deg=0, trend=19 if how == "stl" else 57, low_pass=13, seasonal_jump=int(np.ceil(s / 10)),
                        trend_jump=2, low_pass_jump=2, robust=False).fit(inner_iter=2, outer_iter=0)
                season = np.array([r.seasonal[m::12].mean() for m in range(12)])
                L[:, j] = x - season[np.arange(n) % 12] - r.trend
            _L[n, how] = L
    return _L[n, how]


def fill(X):
    """A month without a reading: the place's usual for that month and its own level around it."""
    n = X.shape[1]
    m = np.arange(n) % 12
    use = np.column_stack([np.nanmedian(X[:, m == k], 1) for k in range(12)])[:, m]
    D, i = X - use, np.arange(n)
    for p in np.flatnonzero(np.isnan(D).any(1)):
        b = np.isnan(D[p])
        D[p, b] = np.interp(i[b], i[~b], D[p, ~b])
    return D + use


def level(X, how="stl"):
    """Levelled record, and which months were read."""
    ok = np.isfinite(X)
    return (X if ok.all() else fill(X)) @ levelling(X.shape[1], how).T, ok


@njit(parallel=True, cache=True)
def memory_of_pairs(X, ok):
    """Slope of a month on the month before, least squares with a constant, in every window, over the pairs of months that were both read."""
    n, T = X.shape
    O = np.empty((n, T - WINDOW + 1))
    for k in prange(n):
        x, g = X[k], ok[k]
        c = sa = sb = saa = sab = 0.0
        for t in range(T - 1):
            if g[t] and g[t + 1]:
                a, b = x[t], x[t + 1]
                c += 1; sa += a; sb += b; saa += a * a; sab += a * b
            s = t - (WINDOW - 1)
            if s >= 0 and g[s] and g[s + 1]:
                a, b = x[s], x[s + 1]
                c -= 1; sa -= a; sb -= b; saa -= a * a; sab -= a * b
            w = t - (WINDOW - 2)
            if w >= 0:
                O[k, w] = (sab - sa * sb / c) / (saa - sa * sa / c)
    return O


def memory(X, ok=None):
    return f.memory(X) if ok is None or ok.all() else memory_of_pairs(X, ok)


def shares(M, spans):
    """Of 100 places, how many rise over each span of windows (first, last)."""
    out, S = [], {}
    for a, b in spans:
        if b not in S:
            S[b] = f.rises(M[:, : b + 1].copy())
        out.append(100 * float((S[b][:, a] > 0).mean()))
    return out


def spectrum(X):
    return np.fft.rfft(X, axis=1)


def noisy(X, share, more, start, rng_free=True):
    """What a forest is behind noise: the forest's own part of the swings (1 - share), with the memory that gives the record's memory once the noise is on it.
    Returns a maker of forests whose own memory grows by more[t]; the noise has the record's own pattern over the places and no memory."""
    n = X.shape[1]
    phi, left = f.fit(X)
    F, sd = spectrum(left), X.std(1, keepdims=True)
    own = np.clip(phi / (1 - share), -0.95, 0.95)
    q = left.std(1, keepdims=True)

    def make(rng, course):
        push = f.new_phases(F, rng, n - 1) / q * np.sqrt(1 - own ** 2)[:, None]
        S = f.run_changing(own, course, push, push[:, rng.integers(n - 1)] / np.sqrt(1 - own ** 2))
        if not share:
            return sd * S
        E = f.new_phases(F, rng, n - 1) / q
        E = np.concatenate([E, E[:, :1]], 1)
        return sd * (np.sqrt(1 - share) * S + np.sqrt(share) * E)
    return make


def together(A, B, oka=None, okb=None):
    """Place by place: how far two levelled records swing together (Pearson), over the months both read."""
    g = np.ones(A.shape, bool) if oka is None else oka.copy()
    if okb is not None:
        g &= okb
    A, B = np.where(g, A, np.nan), np.where(g, B, np.nan)
    a, b = A - np.nanmean(A, 1, keepdims=True), B - np.nanmean(B, 1, keepdims=True)
    return np.nansum(a * b, 1) / np.sqrt(np.nansum(a * a, 1) * np.nansum(b * b, 1))
