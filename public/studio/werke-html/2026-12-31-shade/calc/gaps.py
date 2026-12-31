"""SHADE, the one rule by which every forest is read: when a gap opens, when it closes, how long it stood. RULE.md says it in words.

A record is an array places x months. The same function reads the measured forest and every made one. Needs numpy and numba.
"""
import numpy as np
from numba import njit, prange

HALF, WIDE, DRIEST = 30, 61, 3          # the 61 months around a month; its three driest
FIRST = 1991
TAIL = 5                                # a gap that opened in the last five months of a record is not counted: its length is not known yet


@njit(parallel=True, cache=True)
def standing(X):
    """For every place and month: 0 when closed, otherwise for how many months the gap has stood, this month included."""
    n, T = X.shape
    Q = np.zeros((n, T), np.int16)
    for p in prange(n):
        age = 0
        for t in range(T):
            a = min(max(t - HALF, 0), T - WIDE)
            w = np.sort(X[p, a:a + WIDE])
            x = X[p, t]
            if age == 0:
                if x <= w[DRIEST - 1]:
                    age = 1
            elif x > w[HALF]:
                age = 0
            else:
                age += 1
            Q[p, t] = age
    return Q


def lengths(Q):
    """Every gap: place, month it opened, months it stood (those still open at the end of the record count up to there)."""
    n, T = Q.shape
    p, t = np.nonzero(Q == 1)
    L = np.zeros(len(p), np.int32)
    alive = np.ones(len(p), bool)
    for k in range(T):
        i = np.nonzero(alive & (t + k < T))[0]
        go = Q[p[i], t[i] + k] == k + 1
        L[i[go]] += 1
        alive[:] = False
        alive[i[go]] = True
        if not alive.any():
            break
    return p, t, L


def month(year, m):
    return (year - FIRST) * 12 + m - 1


THEN = (month(1998, 2), month(2003, 1))      # the window of five years with which the published rise begins
NOW = (month(2012, 1), month(2016, 12))      # and the last one of the record
LONG = 3                                     # months


def share(t, L, span, T, long=LONG):
    """Of 100 gaps that opened in this span, how many stood for so many months or longer."""
    k = (t >= span[0]) & (t <= min(span[1], T - 1 - TAIL))
    return 100.0 * np.mean(L[k] >= long) if k.any() else np.nan


def reading(X, long=LONG):
    """What is asked of every forest: the share then, now, the difference, and the difference from the forest's own lowest five years before."""
    Q = standing(X)
    _, t, L = lengths(Q)
    T = X.shape[1]
    then, now = share(t, L, THEN, T, long), share(t, L, NOW, T, long)
    low = min(share(t, L, (a, a + 59), T, long) for a in range(0, NOW[0] - 59))
    return then, now, now - then, now - low
