"""Study 120: the committed answers brought together into results120.json, and what the page draws into data120.js and one file for each record (rec120-*.js)."""
import base64, json
import numpy as np
import build120 as b

HERE, DATA = b.HERE, b.DATA
load = lambda name: json.loads((DATA / f"{name}.json").read_text())
b64 = lambda a: base64.b64encode(a.tobytes()).decode()


def build():
    C, T, Q = load("counts"), load("together"), load("quality")
    names = ("start", "spells", "levels", "rain", "power", "back", "late", "strict", "alike", "back-other", "before", "again", "last")
    R = {"study": 120, "date": "2026-12-31", "together": T, "quality": {k: {q: v for q, v in w.items()} for k, w in Q.items()},
         "counts": {k: {q: v for q, v in c.items() if q not in ("curve", "calm curves", "calm counts")} for k, c in C.items()}}
    for n in names:
        d = load(n)
        R[n] = {k: v for k, v in d.items() if k not in ("curves", "examples")} if n == "back" else d
    one = lambda k: next(iter(C[k]["spans"].values()))["calm: as many"]
    W_TA, T_A, B = T["water, joined, with green, both satellites"], T["green: Terra with Aqua"], R["back"]["how"]["back in 10"]
    late = B["years after it was back, half"]
    R["verdicts"] = {"P238": one("X1") >= 5 and one("X2") >= 5, "P239": W_TA["middle"] < 0.1 and T_A["middle"] > 0.5, "P239 first half": W_TA["middle"] < 0.1, "P239 second half": T_A["middle"] > 0.5,
                     "P240": late is None or late > 5}
    (HERE / "results120.json").write_text(json.dumps(R, indent=1) + "\n")
    full = load("back")
    page = {"results": R, "curves": {k: {"first": c["first month"], "own": c["curve"][::2], "low": c["calm curves"]["low"][::2], "middle": c["calm curves"]["middle"][::2], "high": c["calm curves"]["high"][::2]} for k, c in C.items()},
            "back": {"curves": full["curves"], "examples": full["examples"]}}
    (HERE / "data120.js").write_text("window.DATA120=" + json.dumps(page, separators=(",", ":")) + ";\n")
    for name, first, last in (("TA", (2003, 1), (2016, 12)), ("T", (2002, 8), (2021, 12)), ("A", (2002, 8), (2021, 12)), ("X1", *b.X1)):
        X, ok, F, keep = b.swings(name)
        i, j = b.g.at(F, *first), b.g.at(F, *last) + 1             # the months the page sets beside another record
        X, ok, F = X[:, i:j], ok[:, i:j], first
        x = np.round(X / np.abs(X).max(1, keepdims=True) * 127).astype(np.int8)
        x[~ok] = -128
        rec = {"from": list(F), "n": X.shape[1], "places": b64(np.flatnonzero(keep).astype(np.uint16)), "x": b64(x)}
        (HERE / f"rec120-{name}.js").write_text(f"(window.REC120=window.REC120||{{}})[{json.dumps(name)}]=" + json.dumps(rec, separators=(",", ":")) + ";\n")
    print("verdicts", R["verdicts"])
