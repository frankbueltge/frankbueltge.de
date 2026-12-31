"""SHADE, the second eye, step 3 of 3: the greenness of the same 6,399 places, 2003 to 2026, levelled as the first record was and read by the same rule.
python3 green.py <places.npy> <places_keys.txt> <out folder> <the Field's folder>    writes green.json and green-monthly.npz (nirv: places x months from January 2003, in 1/50,000; -32768 = no clear reading)"""
import sys, json, warnings; sys.dont_write_bytecode = True; warnings.filterwarnings("ignore")
import numpy as np, gaps as g
sys.path.insert(0, sys.argv[4]); import forest119 as f
from statsmodels.tsa.seasonal import STL
O = np.load(sys.argv[1], mmap_mode="r"); K = open(sys.argv[2]).read().split(); OUT = sys.argv[3]
y = np.array([int(k[:4]) for k in K]); d = np.array([int(k[4:]) for k in K]) + 8; m = np.minimum(11, np.searchsorted(np.cumsum([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]), d)); n = O.shape[2]
A = np.full((n, 288), np.nan)
for t in range(288):
    k = (y == 2003 + t // 12) & (m == t % 12)
    if k.any(): A[:, t] = np.nanmean(O[k][:, 0], 0)
np.savez_compressed(OUT + "/green-monthly.npz", nirv=np.where(np.isfinite(A), np.round(A * 5e4), -32768).astype(np.int16))
miss = ~np.isfinite(A); print("months missing, of 100, by year", [round(100 * float(miss[:, i * 12:i * 12 + 12].mean()), 1) for i in range(24)])
def level(X):
    T = X.shape[1]; s = 10 * T + 1; L = np.empty((T, T))
    for j in range(T):
        x = np.zeros(T); x[j] = 1; r = STL(x, period=12, seasonal=s, seasonal_deg=0, trend=19, low_pass=13, seasonal_jump=int(np.ceil(s / 10)), trend_jump=2, low_pass_jump=2, robust=False).fit(inner_iter=2, outer_iter=0)
        L[:, j] = x - np.tile(r.seasonal.reshape(-1, 12).mean(0), T // 12) - r.trend
    return X @ L.T
def fill(X):
    """A missing month: the place's usual for that month plus its own level around it."""
    X = X.copy(); T = X.shape[1]; use = np.nanmedian(X.reshape(n, -1, 12), 1); D = X - np.tile(use, T // 12); i = np.arange(T)
    for p in range(n):
        b = np.isnan(D[p])
        if b.any(): D[p, b] = np.interp(i[b], i[~b], D[p, ~b])
    return D + np.tile(use, T // 12)
res = {}
for name, B in (("as it is", A[:, :252]), ("without what the whole forest does together", A[:, :252] - np.nanmedian(A[:, :252] - np.tile(np.nanmedian(A[:, :252].reshape(n, -1, 12), 1), 21), 0))):
    X = level(fill(B)); Q = g.standing(X); p, t, L = g.lengths(Q); T = 252; o = {}
    for a in range(2003, 2020): k = (t >= (a - 2003) * 12) & (t < (a - 1998) * 12) & (t < T - g.TAIL); o[f"{a}-{a + 4}"] = [int(k.sum())] + [round(100 * float((L[k] >= q).mean()), 1) for q in (2, 3, 4, 6)]
    x = X - X.mean(1, keepdims=True); r1 = lambda a, b: float(np.median((x[:, a:b - 1] * x[:, a + 1:b]).sum(1) / (x[:, a:b] ** 2).sum(1)))
    o["memory, 60 months to the end of 2007, 2012, 2016, 2019, 2023"] = [round(r1((e - 4 - 2003) * 12, (e + 1 - 2003) * 12), 3) for e in (2007, 2012, 2016, 2019, 2023)]
    # could this record show it at all? made records with nothing coming, and with a memory that grows by 0.2 from the first month to the last
    first, last = (0, 59), (T - 60, T - 1 - g.TAIL); diff = lambda Z: (lambda r: g.share(r[1], r[2], last, T) - g.share(r[1], r[2], first, T))(g.lengths(g.standing(Z)))
    p0, push = f.fit(X); F1, F2 = (np.fft.rfft(V - V.mean(1, keepdims=True), axis=1) for V in (X, push)); more = np.arange(1, T) / (T - 1) * .2; own = diff(X)
    calm = [diff(f.new_phases(F1, np.random.default_rng([291, k]), T)) for k in range(400)]; lost = [diff(f.run_changing(p0, more, f.new_phases(F2, np.random.default_rng([292, k]), T - 1), X[:, k % T])) for k in range(400)]
    o["last five years minus first five, three months or longer"] = {"measured": round(own, 1), "nothing coming, 5, 50, 95 %": np.round(np.quantile(calm, [.05, .5, .95]), 1).tolist(), "memory growing by 0.2, 5, 50, 95 %": np.round(np.quantile(lost, [.05, .5, .95]), 1).tolist(), "growing, but no more than measured, of 100": round(100 * float(np.mean(np.array(lost) <= own)), 2), "made": 400}
    res[name] = o; print(name); [print("  ", k, v) for k, v in o.items()]
json.dump({"what": "five years: gaps opened, then how many of 100 stood for 2, 3, 4, 6 months or longer", "missing months of 100 by year from 2003": [round(100 * float(miss[:, i * 12:i * 12 + 12].mean()), 1) for i in range(24)], **res}, open(OUT + "/green.json", "w"), indent=1)
