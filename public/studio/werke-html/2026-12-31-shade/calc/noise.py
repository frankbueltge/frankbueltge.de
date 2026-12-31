"""SHADE, the noise of the instruments: the record joins one to four satellites, so its months scatter more in some years than in others. Could that alone make gaps last longer?
python3 noise.py <the Field's folder>     writes ../noise.json; needs numpy and numba"""
import sys, json, pathlib; sys.dont_write_bytecode = True
import numpy as np, gaps as g
z = np.load(pathlib.Path(sys.argv[1]) / "data119/forest.npz"); X = z["left"] * z["unit"][:, None].astype(float); n, T = X.shape; m = g.month
PARTS = {"January 1991 to November 1997": (0, m(1997, 12)), "December 1997 to May 2002": (m(1997, 12), m(2002, 6)), "June 2002 to October 2011": (m(2002, 6), m(2011, 11)), "November 2011 to December 2016": (m(2011, 11), T)}
scatter = lambda A, a, b: np.diff(A[:, a:b], axis=1).std(1)
out = {"step from month to month, as a share of a place's own spread, middle place": {k: round(float(np.median(scatter(X, a, b) / X.std(1))), 2) for k, (a, b) in PARTS.items()}}
fixed = (X <= np.sort(X, 1)[:, 14][:, None]).sum(0)          # with a level that never moves: each place's own 15 driest of all 312 months, the same share the rule takes of 61
out["places open a month, if the level never moved"] = {str(y): round(float(fixed[m(y, 1):m(y + 1, 1)].mean())) for y in (1996, 1998, 2010, 2012)}
a, b = m(1997, 12), m(2003, 7); extra = np.sqrt(np.maximum(0, scatter(X, m(2012, 1), T) ** 2 - scatter(X, *g.THEN) ** 2) / 2)[:, None]; R = []
for k in range(40):
    Y = X.copy(); Y[:, a:b] += extra * np.random.default_rng([290, 7, k]).standard_normal((n, b - a)); R.append(g.reading(Y)[:2])
R = np.array(R); then, now = g.reading(X)[:2]
out["the years around 2000 made as noisy as those after 2011, 40 times"] = {"then, as measured": round(then, 2), "then, with that noise": [round(float(v), 1) for v in (R[:, 0].min(), np.median(R[:, 0]), R[:, 0].max())], "now, as measured": round(now, 2)}
(pathlib.Path(__file__).parent.parent / "noise.json").write_text(json.dumps(out, indent=1) + "\n"); print(json.dumps(out, indent=1))
