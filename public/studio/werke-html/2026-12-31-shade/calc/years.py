"""SHADE, the El Niño years: RULE-2.md, asked of the measured forest and of made ones.
python3 years.py <the Field's folder> measured <out.json> <rain-2017.npz>   the lights of every year July to June; the water of the year after, place by place (year_chance.py adds the computed forests)
python3 years.py <the Field's folder> rain|nothing <out.npz> [2000]  the same forests as in chance.py (same seeds), read by years July to June
Needs numpy and numba. The Field's folder: artifacts/cycle-025/does-it-come-back, commit 3da201f."""
import sys, re, json, base64, pathlib, time
sys.dont_write_bytecode = True
FIELD, WHAT, OUT = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path(sys.argv[3]); N = int(sys.argv[4]) if sys.argv[2] != "measured" and len(sys.argv) > 4 else 2000
sys.path.insert(0, str(FIELD)); sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, forest119 as f, gaps as g
from numba import njit, prange
z = np.load(FIELD / "data119/forest.npz"); X = z["left"] * z["unit"][:, None].astype(float); n, T = X.shape
YEARS = list(range(1991, 2016))                                   # the year that begins in July of ...
EVENTS = (1997, 2009, 2015); K = (1, 2, 3, 4, 5, 6)

@njit(parallel=True, cache=False)
def standing(X):
    """gaps.standing with a window kept in order instead of sorted anew, as in chance.py; asserted equal below."""
    n, T = X.shape; Q = np.zeros((n, T), np.int16); W, H = 61, 30
    for p in prange(n):
        w = np.sort(X[p, :W]); age = 0; at = 0
        for t in range(T):
            a = min(max(t - H, 0), T - W)
            if a != at:
                i = np.searchsorted(w, X[p, at]); v = X[p, at + W]
                while i < W - 1 and w[i + 1] < v: w[i] = w[i + 1]; i += 1
                while i > 0 and w[i - 1] > v: w[i] = w[i - 1]; i -= 1
                w[i] = v; at = a
            x = X[p, t]
            if age == 0: age = 1 if x <= w[2] else 0
            elif x > w[H]: age = 0
            else: age += 1
            Q[p, t] = age
    return Q

@njit
def tally(Q):
    """For every month of opening: how many gaps opened, and how many of them stood for at least 2, 3, 4, 5, 6 months."""
    n, T = Q.shape; C = np.zeros((6, T), np.int64)
    for p in range(n):
        for t in range(T):
            if Q[p, t] == 1:
                L = 1
                while L < 6 and t + L < T and Q[p, t + L] == L + 1: L += 1
                for j in range(L): C[j, t] += 1
    return C

def by_year(C):
    """Of 100 gaps opened from July to June, how many still stand in the 2nd to 6th month; years x (count, 2, 3, 4, 5, 6)."""
    A = np.array([C[:, g.month(y, 7):g.month(y + 1, 6) + 1].sum(1) for y in YEARS], float)
    return np.concatenate([A[:, :1], 100 * A[:, 1:] / np.maximum(A[:, :1], 1)], 1)

if WHAT != "measured":
    b64 = lambda s, t: np.frombuffer(base64.b64decode(s), t)
    d = json.loads(re.search(r"=(\{.*\});?\s*$", (FIELD / "drying119.js").read_text(), re.S).group(1))
    Y = b64(d["y"], np.int8).reshape(n, T) * b64(d["unit"], np.float32)[:, None].astype(float); phi = b64(d["phi"], np.float32).astype(float)
    rest = (X[:, 1:] - Y[:, 1:]) - phi[:, None] * (X[:, :-1] - Y[:, :-1])
    spec = lambda A: np.fft.rfft(A - A.mean(1, keepdims=True), axis=1); FX, FR = spec(X), spec(rest)
    make = {"nothing": (0, lambda r: f.new_phases(FX, r)), "rain": (2, lambda r: Y + f.run(phi, f.new_phases(FR, r, T - 1), X[:, 0]))}[WHAT]
    one = make[1](np.random.default_rng([290, make[0], 0])); assert np.array_equal(standing(one), g.standing(one))
    t0, R = time.time(), []
    for k in range(N): R.append(by_year(tally(standing(make[1](np.random.default_rng([290, make[0], k]))))).astype(np.float32))
    np.savez_compressed(OUT, years=np.array(YEARS), read=np.array(R)); print(WHAT, N, "forests,", round(time.time() - t0), "s"); sys.exit()

Q = standing(X); assert np.array_equal(Q, g.standing(X)); lights = by_year(tally(Q))
out = {"rule": "calc/RULE-2.md, commit 134bb97, pushed before anything was read by it", "lights": {f"{y}/{(y + 1) % 100:02d}": {"opened": int(a[0]), **{f"month {k}": round(float(v), 2) for k, v in zip(K[1:], a[1:])}} for y, a in zip(YEARS, lights)}}
p, t, L = g.lengths(Q); s = lambda a, b: (lambda k: [int(k.sum()), round(100 * float((L[k] >= 3).mean()), 2)])((t >= a) & (t <= b))
out["the first rule's now, without the gaps opened from July 2015 on"] = s(g.month(2012, 1), g.month(2015, 6)); out["1991 to 1997"] = s(0, g.month(1997, 12)); out["1992 to June 1997"] = s(g.month(1992, 1), g.month(1997, 6))

def water(name, first, unit):
    q = np.load(FIELD / f"data120/water-{name}.npz")["vod"]; return np.where(q == -32768, np.nan, q / unit), first
rain = np.concatenate([np.load(FIELD / "data119/rain.npz")["mm"], np.load(sys.argv[4])["mm"]], 1) / 10.0, 1986 * 12            # January 1986 to December 2016, and to June 2017 (rain_now.py)
RECORDS = {"Ku band, one to four satellites": (*water("raw", 1991 * 12, 1e4), [(1991 * 12, 2017 * 12 - 1)]),
           "X band, afternoon": (*water("afternoon", 2002 * 12 + 6, 5000), [(2002 * 12 + 6, 2011 * 12 + 8), (2012 * 12 + 7, 2022 * 12 + 11)]),
           "X band, night": (*water("night", 2002 * 12 + 6, 5000), [(2002 * 12 + 6, 2011 * 12 + 8), (2012 * 12 + 7, 2022 * 12 + 11)])}

def after(A, first, y):
    """RULE-2, second question: the El Niño year and the year after it, July to June, each month against the same calendar month of the two years before."""
    a = (y - 2) * 12 + 6 - first; W = A[:, a:a + 48].reshape(len(A), 4, 12)
    ok = (np.isfinite(W).sum(2) >= 9).all(1)
    with np.errstate(all="ignore"):
        import warnings; warnings.simplefilter("ignore")
        base = np.nanmean(W[:, :2], 1); D = W - base[:, None]; there = np.nanmean(D[:, 2], 1); end = np.nanmean(D[:, 3, 9:], 1); whole = np.nanmean(D[:, 3], 1)
    ok &= np.isfinite(there) & np.isfinite(end); down = ok & (there < 0); back = end >= 0
    r = {"places": int(ok.sum()), "down, of 100": round(100 * down.sum() / ok.sum(), 1), "back by the end of the year after, of 100 that were down": round(100 * back[down].mean(), 1), "back over the whole year after": round(100 * (whole[down] >= 0).mean(), 1)}
    if (y + 2) * 12 + 5 <= rain[1] + rain[0].shape[1] - 1:
        b = (y - 2) * 12 + 6 - rain[1]; R = rain[0][:, b:b + 48].reshape(len(A), 4, 12).sum(2); got = R[:, 3] >= R[:, :2].mean(1)
        r |= {"rain of the year, against the two before, %": round(100 * float(np.median(R[:, 2] / R[:, :2].mean(1))) - 100, 1), "rain of the year after": round(100 * float(np.median(R[:, 3] / R[:, :2].mean(1))) - 100, 1),
              "the rain returned, of 100 that were down": round(100 * got[down].mean(), 1), "back where the rain returned": round(100 * back[down & got].mean(), 1), "back where it did not": round(100 * back[down & ~got].mean(), 1)}
    return r

out["the year after"] = {}
for name, (A, first, spans) in RECORDS.items():
    o = out["the year after"][name] = {}
    for a, b in spans:
        for y in range(1990, 2023):
            if (y - 2) * 12 + 6 >= a and (y + 2) * 12 + 5 <= b: o[f"{y}/{(y + 1) % 100:02d}"] = after(A, first, y)
OUT.write_text(json.dumps(out, indent=1) + "\n")
for k, v in out["lights"].items(): print(k, v)
print({k: v for k, v in out.items() if k.startswith(("the first", "19"))})
for k, v in out["the year after"].items():
    print(k)
    for y, r in v.items(): print("  ", y, list(r.values()))
