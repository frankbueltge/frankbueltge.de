"""SHADE, one instrument at a time: RULE-2.md, third question. The X band of AMSR-E and of AMSR2, each levelled by itself, read by the rule for lights.
python3 band.py <the Field's folder> <out.json>     needs numpy, numba, statsmodels
`level` and `fill` are the Field's (forest120.py): the method of green.py, written for a record of any number of months; asserted equal below on 240 months of the green record."""
import sys, json, pathlib, warnings; sys.dont_write_bytecode = True; warnings.filterwarnings("ignore")
FIELD, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); sys.path.insert(0, str(FIELD)); sys.path.insert(0, str(pathlib.Path(__file__).parent))
import numpy as np, forest120 as f, gaps as g
import ast; from statsmodels.tsa.seasonal import STL; HERE = pathlib.Path(__file__).parent; G = np.load(HERE / "green-monthly.npz")["nirv"][:400, :240]; G = np.where(G == -32768, np.nan, G / 5e4); same = {"np": np, "STL": STL, "n": len(G)}
exec(compile(ast.Module([d for d in ast.parse((HERE / "green.py").read_text()).body if isinstance(d, ast.FunctionDef)], []), "green.py", "exec"), same); gap = np.abs(same["level"](same["fill"](G)) - f.level(G)[0]).max(); assert gap < 1e-9 * np.nanmax(G), gap; print("the levelling of green.py and the Field's, on 400 places and 240 months: largest difference", gap)
FIRST = 2002 * 12 + 6                                                     # July 2002
SPANS = {"AMSR-E": (2002 * 12 + 6, 2011 * 12 + 8, 2009, range(2003, 2011)), "AMSR2": (2012 * 12 + 7, 2022 * 12 + 11, 2015, range(2013, 2022))}
out = {"rule": "calc/RULE-2.md, third question, commit 7e06639, pushed before the X band was read by the rule for lights"}
for way in ("afternoon", "night"):
    q = np.load(FIELD / f"data120/water-{way}.npz")["vod"]; A = np.where(q == -32768, np.nan, q / 5000)
    for name, (a, b, event, years) in SPANS.items():
        X = A[:, a - FIRST:b - FIRST + 1]; good = np.isfinite(X).mean(1) >= .9; X = X[good]; Z, _ = f.level(X); T = Z.shape[1]
        p, t, L = g.lengths(g.standing(Z)); o = {}
        for y in years:
            k = (t >= y * 12 + 6 - a) & (t <= (y + 1) * 12 + 5 - a); assert (y + 1) * 12 + 5 - a <= T - 1 - 2; o[f"{y}/{(y + 1) % 100:02d}"] = [int(k.sum())] + [round(100 * float((L[k] >= m).mean()), 1) for m in (2, 3, 4, 5, 6)]
        v = {y: r[2] for y, r in o.items()}; e = f"{event}/{(event + 1) % 100:02d}"; rest = [x for y, x in v.items() if y != e]
        out[f"{name}, {way}"] = {"places": int(good.sum()), "months": T, "the El Niño year": e, "3 months or longer, of 100": v[e], "middle of the other years": round(float(np.median(rest)), 1), "range of the other years": [min(rest), max(rest)], "rank from the longest": 1 + sum(x > v[e] for x in rest), "of years": len(v), "every year: opened, then of 100 for 2, 3, 4, 5, 6 months": o}
OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
for k, v in out.items(): print(k, v if isinstance(v, str) else {a: b for a, b in v.items() if not a.startswith("every")}); isinstance(v, dict) and [print("    ", y, r) for y, r in v["every year: opened, then of 100 for 2, 3, 4, 5, 6 months"].items()]
