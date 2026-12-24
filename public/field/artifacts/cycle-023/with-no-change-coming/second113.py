#!/usr/bin/env python3
"""Check 113: the seven warning tests and the dating method, written a second time.

    python3 second113.py moc_transports.nc

Written on 24 December 2026 from the papers' texts (blind113-D.json) and from the settings in PREDICTIONS111.md and
PREDICTIONS112.md, before ews111.py, date112.py or their results were opened in this session. A different layout from the
first: whole matrices of windows instead of loops, the full AR(1) likelihood for the restoring rate, a grid and a polish
for the date. Writes second113.json. Needs numpy, scipy, netCDF4.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from netCDF4 import Dataset
from scipy.optimize import minimize
from scipy.stats import kendalltau

HERE = Path(__file__).resolve().parent
DT = 1 / 12


# ---------------------------------------------------------------- the record
def months(path):
    """Monthly means of the overturning and of its Ekman part; a month counts with half of its half-days."""
    with Dataset(path) as d:
        days = np.asarray(d["time"][:], float)
        col = {k: np.ma.filled(np.ma.masked_less(np.ma.asarray(d[k][:], float), -9999), np.nan) for k in ("moc_mar_hc10", "t_ek10")}
    day = np.datetime64("2004-04-01T00") + np.round(days * 24).astype("timedelta64[h]")
    idx = day.astype("datetime64[M]").astype(int) - np.datetime64("2004-04").astype(int)
    out = {}
    for k, v in col.items():
        m = np.full(240, np.nan)
        for i in range(240):
            w = v[idx == i]
            if np.isfinite(w).sum() >= len(w) / 2 and len(w):
                m[i] = np.nanmean(w)
        out[k] = m
    return out


def anomalies(m):
    a = m.reshape(20, 12)
    return (a - a.mean(0)).ravel()


# ---------------------------------------------------------------- the tests
def windows(x, w):
    return np.lib.stride_tricks.sliding_window_view(x, w, axis=-1)


def flat(W):
    """Each window less its own straight line."""
    n = W.shape[-1]
    t = np.arange(n) - (n - 1) / 2
    return W - W.mean(-1, keepdims=True) - ((W @ t) / (t @ t))[..., None] * t


def var(W):
    return W.var(-1, ddof=1)


def ac1(W):
    C = W - W.mean(-1, keepdims=True)
    return (C[..., 1:] * C[..., :-1]).sum(-1) / (C**2).sum(-1)


def rate(W, rounds=12):
    """Restoring rate: x[i+1]-x[i] on x[i], noise that remembers itself (iterated generalised least squares)."""
    X, Y = W[..., :-1], np.diff(W, axis=-1)
    r = np.zeros(W.shape[:-1])
    for _ in range(rounds):
        q = r[..., None]
        x, y, c = X[..., 1:] - q * X[..., :-1], Y[..., 1:] - q * Y[..., :-1], 1 - q
        n = x.shape[-1]
        c = np.broadcast_to(c, x.shape)
        sxx, sx, sc = (x * x).sum(-1), (x * c).sum(-1), (c * c).sum(-1)
        sxy, scy = (x * y).sum(-1), (c * y).sum(-1)
        det = sxx * sc - sx**2
        b, a = (sxy * sc - scy * sx) / det, (sxx * scy - sx * sxy) / det
        e = Y - a[..., None] - b[..., None] * X
        r = (e[..., 1:] * e[..., :-1]).sum(-1) / (e[..., :-1] ** 2).sum(-1)
    return b


def slope(I):
    n = I.shape[-1]
    t = np.arange(n) - (n - 1) / 2
    return (I @ t) / (t @ t)


def tau(I):
    n = I.shape[-1]
    i, j = np.triu_indices(n, 1)
    return np.sign(I[..., j] - I[..., i]).mean(-1)


def kernel(x, bw, sd=0.3706):
    n = len(x)
    d = (np.arange(n)[:, None] - np.arange(n)[None]) / (sd * bw)
    K = np.exp(-0.5 * d**2)
    return (K @ x) / K.sum(1)


def running(x, w):
    h = w // 2
    return np.array([x[max(0, i - h): i + h + 1].mean() for i in range(len(x))])


def phases(x, n, rng):
    F = np.fft.rfft(x - x.mean())
    ph = np.exp(2j * np.pi * rng.random((n, len(F))))
    ph[:, 0] = 1
    if len(x) % 2 == 0:
        ph[:, -1] = np.sign(ph[:, -1].real)
    return np.fft.irfft(np.abs(F) * ph, len(x))


def seven(x, rng, copies=4000):
    n, out = len(x), {}
    # Boulton 2014: kernel of an eighth, windows of a half, Kendall's tau, copies drawn with replacement
    res = x - kernel(x, n / 8)
    draw = res[rng.integers(0, n, (copies, n))]
    for k, f in (("var", var), ("ac1", ac1)):
        mine = tau(f(windows(res, n // 2))[None])[0]
        his = np.concatenate([tau(f(windows(draw[i:i + 250], n // 2))) for i in range(0, copies, 250)])
        out["B14 " + k] = {"trend": round(float(mine), 4), "p": round(float((his >= mine).mean()), 4)}
    # Boers 2021 in the form of 2023: running mean 50/151, windows 70/151, straight-line trend, phases of the record drawn anew
    res = x - running(x, round(n * 50 / 151))
    sur = phases(res, copies, rng)
    for k, f in (("var", var), ("ac1", ac1), ("rate", rate)):
        mine = slope(f(windows(res, round(n * 70 / 151))))
        his = np.concatenate([slope(f(windows(sur[i:i + 250], round(n * 70 / 151)))) for i in range(0, copies, 250)])
        out["B23 " + k] = {"trend_per_year": float(mine * 12), "p": round(float((his >= mine).mean()), 4)}
    # Ditlevsen 2023: windows of 50/151 against the first 54/151, two standard errors on either side, equation 4
    w, b = round(n * 50 / 151), round(n * 54 / 151)

    def ou(W):
        W = flat(W)
        r, m = ac1(W), W.shape[-1]
        a, T = -np.log(np.clip(r, 1e-6, 1)) / DT, m * DT
        g = W.var(-1)
        return g, r, np.sqrt(2 * g**2 / (a * T)), np.sqrt(2 * a * DT**2 / T)

    g, r, sg, sr = ou(windows(x, w))
    G, R, SG, SR = ou(x[:b])
    for k, v, s, V, S in (("var", g, sg, G, SG), ("ac1", r, sr, R, SR)):
        z = (v - V) / (s + S)
        out["DD23 " + k] = {"last_over_first": round(float(v[-1] / V), 4), "errors_above": round(float(z[-1]), 3), "p": None}
    for k, v in out.items():
        v["sounds"] = bool(v["errors_above"] > 2 if v["p"] is None else v["p"] < 0.05)
    return out


# ---------------------------------------------------------------- the date
def nll(logtau, A, y, mu0, a0, s2, pen, held=False):
    """Minus the splitting pseudo-likelihood of the supplement (S9 to S12), months after the beginning."""
    l0 = a0**2 / (4 * A)
    m = mu0 - a0 / (2 * A)
    i = np.arange(len(y) - 1)
    lam = l0 * np.ones(len(i)) if held else l0 * (1 - i * DT / np.exp(logtau))
    if (lam <= 0).any():
        return 1e9
    al, mu = 2 * np.sqrt(A * lam), m + np.sqrt(lam / A)
    h = DT / 2
    f = lambda x: mu + (x - mu) / (1 + A * h * (x - mu))
    d1, d2 = 1 + A * h * (y[:-1] - mu), 1 - A * h * (y[1:] - mu)
    if (d1 <= 0).any() or (d2 <= 0).any():
        return 1e9
    back = mu + (y[1:] - mu) / d2
    om = s2 / (2 * al) * (1 - np.exp(-2 * al * DT))
    z = back - (np.exp(-al * DT) * f(y[:-1]) + mu * (1 - np.exp(-al * DT)))
    v = 0.5 * np.log(om).sum() + (z**2 / (2 * om)).sum() + 2 * np.log(d2).sum()
    return v + (pen * len(z) * (1 / A - 1) if A < 1 else 0)


def date(x, begin, unit=0.221, pen=0.002):
    b = x[:begin]
    k = unit / b.std()
    b, y = b * k, x[begin - 1:] * k
    c = b - b.mean()
    r = (c[1:] * c[:-1]).sum() / (c[:-1] ** 2).sum()
    if r <= 0:
        return None
    mu0 = b.mean() + r / (len(c) - 1) / (1 - r) * (b[-1] - b[0])
    e = b[1:] - b[:-1] * r - mu0 * (1 - r)
    g2 = (e**2).mean() / (1 - r**2)
    a0 = -np.log(r) / DT
    s2 = 2 * a0 * g2
    F = lambda p: nll(p[1], np.exp(p[0]), y, mu0, a0, s2, pen) if np.exp(p[0]) >= 0.1 else 1e9
    H = min((nll(0, np.exp(q), y, mu0, a0, s2, pen, True), q) for q in np.linspace(np.log(0.1), np.log(20), 400))
    grid = min((F((q, t)), q, t) for q in np.linspace(np.log(0.1), np.log(20), 40) for t in np.linspace(np.log(12.9), np.log(3000), 80))
    best = minimize(F, grid[1:], method="Nelder-Mead", options={"xatol": 1e-6, "fatol": 1e-9, "maxiter": 4000})
    A, T = np.exp(best.x)
    line = mu0 - a0 / (2 * A)
    t0 = 2004.25 + begin / 12
    gain = H[0] - best.fun
    return {"begins_after_months": begin, "year": None if gain <= 1e-6 or T > 2900 else round(float(t0 + T), 1), "gain": round(float(gain), 2), "A": round(float(A), 3), "edge_sv_from_mean": round(float(line / k), 1)}


def main(path):
    raw = open(path, "rb").read()
    m = months(path)
    rec = {"all": m["moc_mar_hc10"], "without_wind": m["moc_mar_hc10"] - m["t_ek10"], "wind": m["t_ek10"]}
    out = {"record_sha256": hashlib.sha256(raw).hexdigest(), "months": 240, "missing_months": int(np.isnan(rec["all"]).sum()), "series": {}}
    for k, v in rec.items():
        x = anomalies(v)
        rng = np.random.default_rng(113)
        o = {"mean_sv": round(float(v.mean()), 2), "trend_sv_per_decade": round(float(slope(x) * 120), 3), "sd": round(float(x.std()), 3), "tests": seven(x, rng)}
        if k != "wind":
            o["date_june_2011"] = date(x, 86)
            sweep = [date(x, b) for b in range(64, 128)]
            o["best_beginning"] = max((s for s in sweep if s), key=lambda s: s["gain"])
            o["sweep_years"] = [s["year"] if s else None for s in sweep]
            o["before_2100"] = sum(1 for s in sweep if s and s["year"] and s["year"] < 2100)
        out["series"][k] = o
        out.setdefault("anomalies", {})[k] = [round(float(a), 4) for a in x]
    (HERE / "second113.json").write_text(json.dumps(out, indent=1))
    for k, o in out["series"].items():
        print(k, {a: b for a, b in o.items() if a not in ("tests", "sweep_years")})
        for t, r in o["tests"].items():
            print("   ", t, r)


if __name__ == "__main__":
    main(sys.argv[1])
