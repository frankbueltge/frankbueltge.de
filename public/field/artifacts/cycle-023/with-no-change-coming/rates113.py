#!/usr/bin/env python3
"""Check 113: how often the seven tests sound, counted a second time, with its own code and its own random numbers; and the
Studio's push, tried on made oceans of the same equation.

    python3 rates113.py [records]        reads second113.json, writes rates113.json (about eight minutes on four cores)

Worlds as in study 111: `steady`, an autoregression with the direct record's own memory (fitted here again); `held` and
`set`, the equation of the 2023 paper, held still or with its collapse in 2065, read from April 2004 to March 2024.
The window sums run over cumulated products; `rate_fast` is held against second113.rate, window by window, before use.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import second113 as S

HERE = Path(__file__).resolve().parent
N, COPIES = 240, 399
TAU_LIMIT = {}


def gram(x, w):
    """Sums of the products of (1, x[i-1], x[i], x[i+1]) over every window's inner places."""
    u = np.stack([np.ones_like(x[..., 1:-1]), x[..., :-2], x[..., 1:-1], x[..., 2:]], -1)
    c = np.cumsum(u[..., :, None] * u[..., None, :], axis=-3)
    c = np.concatenate([np.zeros_like(c[..., :1, :, :]), c], -3)
    return c[..., w - 2:, :, :] - c[..., :-(w - 2), :, :]


def rate_fast(x, w, rounds=8):
    G = gram(x, w)
    r = np.zeros(G.shape[:-2])
    o, z = np.ones_like(r), np.zeros_like(r)
    form = lambda a, b: np.einsum("...i,...ij,...j->...", a, G, b)
    for _ in range(rounds):
        p, q, s = np.stack([z, -r, o, z], -1), np.stack([z, r, -1 - r, o], -1), np.stack([1 - r, z, z, z], -1)
        xx, xc, cc, xy, cy = form(p, p), form(p, s), form(s, s), form(p, q), form(s, q)
        d = xx * cc - xc**2
        b, a = (xy * cc - cy * xc) / d, (xx * cy - xc * xy) / d
        now, was = np.stack([-a, z, -1 - b, o], -1), np.stack([-a, -1 - b, o, z], -1)
        r = form(now, was) / form(was, was)
    return b


def sums(x, w):
    c = np.concatenate([np.zeros_like(x[..., :1]), np.cumsum(x, -1)], -1)
    return c[..., w:] - c[..., :-w]


def both(x, w):
    """Variance and lag-one autocorrelation of every window, from sums."""
    m, q = sums(x, w) / w, sums(x * x, w)
    c = sums(x[..., 1:] * x[..., :-1], w - 1)
    first, last = x[..., : x.shape[-1] - w + 1], x[..., w - 1:]
    ss = q - w * m**2
    return ss / (w - 1), (c - m * (2 * w * m - first - last) + (w - 1) * m**2) / ss


def limits(rng, draws=4000):
    v, a = [], []
    for _ in range(draws // 500):
        V, A = both(rng.standard_normal((500, N)), N // 2)
        v.append(S.tau(V)); a.append(S.tau(A))
    return [float(np.quantile(np.concatenate(k), 0.95)) for k in (v, a)]


def one(args):
    x, seed, lim = args
    x = S.anomalies(x)
    rng = np.random.default_rng(seed)
    res = x - S.kernel(x, N / 8)
    V, A = both(res, N // 2)
    out = [S.tau(V[None])[0] > lim[0], S.tau(A[None])[0] > lim[1]]
    w = round(N * 70 / 151)
    res = x - S.running(x, round(N * 50 / 151))
    all_ = np.vstack([res[None], S.phases(res, COPIES, rng)])
    V, A = both(all_, w)
    for I in (V, A, rate_fast(all_, w)):
        s = S.slope(I)
        out.append((s[1:] >= s[0]).mean() < 0.05)
    # the 2023 paper takes the straight line out of its windows and does not say whether out of the first 54 years too:
    # `one_` and `two_` take it out of both, `left` leaves it in the first
    W, b = S.flat(S.windows(x, round(N * 50 / 151))[-1]), S.flat(x[: round(N * 54 / 151)])
    raw = x[: round(N * 54 / 151)] - x[: round(N * 54 / 151)].mean()
    one_, two_, left = [], [], []
    for f, se in ((lambda z: z.var(), lambda g, al, T: np.sqrt(2 * g**2 / (al * T))), (lambda z: S.ac1(z), lambda g, al, T: np.sqrt(2 * al * S.DT**2 / T))):
        val, err = [], []
        for z in (W, b, raw):
            al, T = -np.log(np.clip(S.ac1(z), 1e-6, 1)) / S.DT, len(z) * S.DT
            val.append(f(z)); err.append(se(z.var(), al, T))
        one_.append(val[0] > val[1] + 2 * err[1])
        two_.append(val[0] > val[1] + 2 * (err[0] + err[1]))
        left.append(val[0] > val[2] + 2 * err[2])
    return [bool(k) for k in out + one_ + two_ + left]


# ---------------------------------------------------------------- the worlds
P = {"A": 0.86, "Al0": 2.34, "s2": 0.3, "t0": 1924.0, "tc": 2065.0}


def equation(n, ramp, rng, start=2004.25, years=20.0, push=None, sub=10):
    """The 2023 paper's equation, monthly means of steps of a tenth of a month; `push` = (year, size)."""
    A, l0 = P["A"], P["Al0"] / P["A"]
    h = S.DT / sub
    x = np.full(n, np.sqrt(l0 / A)) + rng.standard_normal(n) * np.sqrt(P["s2"] / (4 * np.sqrt(P["Al0"])))
    t = start - 80.0
    months, out = round((80 + years) * 12), []
    for k in range(months):
        s = 0
        for _ in range(sub):
            lam = l0 * (1 - max(0.0, t - P["t0"]) / (P["tc"] - P["t0"])) if ramp else l0
            x = np.maximum(x - (A * x * x - lam) * h + np.sqrt(P["s2"] * h) * rng.standard_normal(n), -6.0)
            t += h
            s = s + x
        if push and k == push[0]:
            x = x - push[1]
        if k >= months - round(years * 12):
            out.append(s / sub)
    return np.array(out).T


def later(a, b):
    """Of all pairs, the share in which b comes later than a; a tie counts half."""
    a, b = np.asarray(a)[:, None], np.asarray(b)[None]
    return float(((b > a) + 0.5 * (b == a)).mean())


def push_test(rng, n=1500):
    """Pushed down in March 2026 by so many steady standard deviations: months until half the push is regained."""
    sd = np.sqrt(P["s2"] / (4 * np.sqrt(P["Al0"])))
    out = []
    for size in (2, 4, 6, 8):
        took = []
        for ramp in (False, True):
            x = equation(n, ramp, rng, start=2004.25, years=32.0, push=(80 * 12 + 263, size * sd))
            before = x[:, 252:264].mean(1)
            after = x[:, 264:]
            back = after >= (before - size * sd / 2)[:, None]
            took.append(np.where(back.any(1), back.argmax(1) + 1, 999))
        out.append({"push_in_sd": size, "median_months": [float(np.median(k)) for k in took], "right_in_pairs": round(100 * later(*took), 1)})
    return out


def natural(X):
    """The deepest month of each record, how deep, and months until half of it is regained."""
    out = []
    for x in X:
        a = S.anomalies(x)
        i = int(a[:228].argmin())
        back = np.flatnonzero(a[i:] >= a[i] / 2)
        out.append((float(a[i] / a.std()), int(back[0]) if len(back) else 999))
    return out


def main(n):
    d = json.loads((HERE / "second113.json").read_text())
    x = np.array(d["anomalies"]["all"])
    rng = np.random.default_rng(1130)
    # is the fast rate the slow one?
    t = rng.standard_normal((3, N)).cumsum(-1) * 0.2 + rng.standard_normal((3, N))
    w = round(N * 70 / 151)
    worst = float(np.abs(rate_fast(t, w, 12) - S.rate(S.windows(t, w), 12)).max())
    V, A = both(t, w)
    worst2 = float(max(np.abs(V - S.var(S.windows(t, w))).max(), np.abs(A - S.ac1(S.windows(t, w))).max()))
    # the record's own memory, orders 1 to 12, chosen by BIC
    c = np.array([(x[k:] * x[: N - k]).sum() / N for k in range(13)])
    best = None
    for p in range(1, 13):
        R = c[np.abs(np.subtract.outer(np.arange(p), np.arange(p)))]
        phi = np.linalg.solve(R, c[1: p + 1])
        s2 = c[0] - phi @ c[1: p + 1]
        bic = N * np.log(s2) + p * np.log(N)
        if best is None or bic < best[0]:
            best = (bic, p, phi, s2)
    _, p, phi, s2 = best
    e = rng.standard_normal((n, N + 300)) * np.sqrt(s2)
    y = np.zeros_like(e)
    for i in range(p, N + 300):
        y[:, i] = y[:, i - p: i][:, ::-1] @ phi + e[:, i]
    worlds = {"steady": y[:, 300:], "held": equation(n, False, rng), "set": equation(n, True, rng)}
    lim = limits(rng)
    names = ["B14 var", "B14 ac1", "B23 var", "B23 ac1", "B23 rate", "DD23 var", "DD23 ac1"]
    out = {"records": n, "copies": COPIES, "largest_difference_fast_slow": [worst, worst2], "tau_limits": lim, "memory": {"order": p, "phi": [round(float(k), 4) for k in phi], "s2": round(float(s2), 4)}, "worlds": {}}
    with ProcessPoolExecutor() as pool:
        for k, X in worlds.items():
            R = np.array(list(pool.map(one, [(X[i], 7919 * i + len(k), lim) for i in range(n)], chunksize=25)))
            seven, printed, left = R[:, :7], np.hstack([R[:, :5], R[:, 7:9]]), np.hstack([R[:, :5], R[:, 9:]])
            out["worlds"][k] = {"each": {m: round(100 * float(v), 2) for m, v in zip(names, seven.mean(0))},
                                "any_of_seven": round(100 * float(seven.any(1).mean()), 2),
                                "any_with_the_printed_rule_of_2023": round(100 * float(printed.any(1).mean()), 2),
                                "2023_printed_rule": [round(100 * float(v), 2) for v in R[:, 7:9].mean(0)],
                                "first_years_with_their_slope": {"DD23": [round(100 * float(v), 2) for v in R[:, 9:].mean(0)], "any_of_seven": round(100 * float(left.any(1).mean()), 2)}}
    out["push"] = push_test(rng)
    N1, N2 = natural(worlds["held"]), natural(worlds["set"])
    mine = natural([x])[0]
    out["the_ocean_s_own_fall"] = {"depth_in_sd": round(mine[0], 2), "months_to_half": mine[1], "month": int(x[:228].argmin()),
                                   "made": {k: {"median_depth_in_sd": round(float(np.median([q[0] for q in v])), 2), "median_months_to_half": float(np.median([q[1] for q in v])), "share_back_as_fast": round(100 * float(np.mean([q[1] <= mine[1] for q in v])), 1)} for k, v in (("held", N1), ("set", N2))},
                                   "right_in_pairs": round(100 * later([q[1] for q in N1], [q[1] for q in N2]), 1)}
    (HERE / "rates113.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 2000)
