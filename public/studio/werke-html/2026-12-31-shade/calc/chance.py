"""SHADE, chance: the rule of gaps.py asked of the measured forest and of made ones. python3 chance.py <the Field's folder> <out.json> [forests]
The made forests come from the Field's own functions (forest119.py) and its own file (drying119.js); this script only reads them another way."""
import sys, re, json, base64, pathlib, time
sys.dont_write_bytecode = True
FIELD, OUT, N = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 2000
sys.path.insert(0, str(FIELD)); sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, forest119 as f, gaps as g
from numba import njit, prange
z = np.load(FIELD / "data119/forest.npz"); X = z["left"] * z["unit"][:, None].astype(float); n, T = X.shape
SEED, MORE, SPANS = 290, (2, 3, 4, 6), [(a, a + 59) for a in range(0, g.NOW[0] - 59)]

@njit(parallel=True, cache=False)
def standing(X):
    """gaps.standing with a window that is kept in order instead of sorted anew; asserted equal below."""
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
    """For every month of opening: how many gaps opened, and how many of them stood for at least 2, 3, 4, 6 months."""
    n, T = Q.shape; C = np.zeros((5, T), np.int64); K = (1, 2, 3, 4, 6)
    for p in range(n):
        for t in range(T):
            if Q[p, t] == 1:
                L = 1
                while t + L < T and Q[p, t + L] == L + 1: L += 1
                for j in range(5):
                    if L >= K[j]: C[j, t] += 1
    return C

def ask(X):
    C = tally(standing(X)); out = []
    end = T - 1 - g.TAIL; c = np.concatenate([np.zeros((5, 1), int), np.cumsum(C, 1)], 1)
    part = lambda a, b, j: (c[j, min(b, end) + 1] - c[j, a]) / max(1, c[0, min(b, end) + 1] - c[0, a]) * 100
    for j in range(1, 5):
        then, now = part(*g.THEN, j), part(*g.NOW, j); low = min(part(a, b, j) for a, b in SPANS); out += [then, now, now - then, now - low]
    return np.array(out), C

own, C = ask(X)
assert np.array_equal(standing(X), g.standing(X)); a = g.reading(X); assert np.allclose(own[4:8], a); print("the measured forest: then, now, difference, from its own low", np.round(own.reshape(4, 4), 2).tolist())
b64 = lambda s, t: np.frombuffer(base64.b64decode(s), t)
d = json.loads(re.search(r"=(\{.*\});?\s*$", (FIELD / "drying119.js").read_text(), re.S).group(1))
Y = b64(d["y"], np.int8).reshape(n, T) * b64(d["unit"], np.float32)[:, None].astype(float); phi = b64(d["phi"], np.float32).astype(float)
rest = (X[:, 1:] - Y[:, 1:]) - phi[:, None] * (X[:, :-1] - Y[:, :-1])
spec = lambda A: np.fft.rfft(A - A.mean(1, keepdims=True), axis=1)
p0, push = f.fit(X); more = np.maximum(0, (np.arange(1, T) - 144) / (T - 1 - 144)) * 0.2
FX, FR, FP = spec(X), spec(rest), spec(push)
def nothing(r): return f.new_phases(FX, r)
def dealt(r): return f.run(p0, push[:, r.permutation(T - 1)], X[:, r.integers(T)])
def rain(r): return Y + f.run(phi, f.new_phases(FR, r, T - 1), X[:, 0])
def losing(r): return f.run_changing(p0, more, f.new_phases(FP, r, T - 1), X[:, r.integers(T)])
assert np.array_equal(standing(nothing(np.random.default_rng(1))), g.standing(nothing(np.random.default_rng(1))))
res = {"rule": "calc/RULE.md, pushed as projects/shade/RULE.md (commit 8fc54a3) before any made forest was read by it", "seed": SEED, "of": N, "months": list(MORE), "measured": {str(m): np.round(own[4 * i:4 * i + 4], 2).tolist() for i, m in enumerate(MORE)}, "made": {}}
opened = C[0]; res["opened by month"] = C.tolist()
for j, (name, make) in enumerate((("nothing", nothing), ("dealt", dealt), ("rain", rain), ("losing", losing))):
    t0, R = time.time(), []
    for k in range(N): R.append(ask(make(np.random.default_rng([SEED, j, k])))[0])
    R = np.array(R); o = res["made"][name] = {}
    for i, m in enumerate(MORE):
        A = R[:, 4 * i:4 * i + 4]; o[str(m)] = {"then": np.round(np.quantile(A[:, 0], [.05, .5, .95]), 1).tolist(), "now": np.round(np.quantile(A[:, 1], [.05, .5, .95]), 1).tolist(), "difference": np.round(np.quantile(A[:, 2], [.05, .5, .95]), 1).tolist(),
            "as much, of 100": round(100 * float((A[:, 2] >= own[4 * i + 2]).mean()), 2), "as much from its own low, of 100": round(100 * float((A[:, 3] >= own[4 * i + 3]).mean()), 2), "largest": round(float(A[:, 2].max()), 1)}
    o["every forest: then and now, three months"] = np.round(R[:, 4:6], 1).tolist()
    print(name, round(time.time() - t0), "s", json.dumps({k: v for k, v in o.items() if k != "every forest: then and now, three months"}), flush=True)
OUT.write_text(json.dumps(res, separators=(",", ":")) + "\n")
