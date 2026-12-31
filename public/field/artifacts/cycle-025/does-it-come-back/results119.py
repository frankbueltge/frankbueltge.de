"""Study 119: the committed counts brought together into results119.json, and what the page draws into data119.js and drying119.js."""
import base64, json
import numpy as np
import build119 as b
import forest119 as f

HERE, DATA, YEARS = b.HERE, b.DATA, b.YEARS
AT, BAR = YEARS.index(2003), b.PRINTED["count_2003"]
load = lambda name: json.loads((DATA / name).read_text())


def share(k, n):
    """Per cent, with Wilson's 95 % interval."""
    p, z = k / n, 1.959964
    mid, half = (p + z * z / 2 / n) / (1 + z * z / n), z * np.sqrt(p * (1 - p) / n + z * z / 4 / n / n) / (1 + z * z / n)
    return {"of": n, "n": int(k), "share": round(100 * p, 2), "lo": round(100 * max(0, mid - half), 2), "hi": round(100 * min(1, mid + half), 2)}


def summary(rows):
    c, low = np.array([r["count"] for r in rows]), np.array([r["count_low"] for r in rows])
    out = {"made": len(rows), "median": round(float(np.median(c[:, AT])), 2), "lo": round(float(np.quantile(c[:, AT], 0.05)), 2),
           "hi": round(float(np.quantile(c[:, AT], 0.95)), 2), "max": round(float(c[:, AT].max()), 1),
           "as_many": share((c[:, AT] >= BAR).sum(), len(rows)), "as_many_low": share((low >= BAR).sum(), len(rows)),
           "by_year": {"lo": np.quantile(c, 0.05, axis=0).round(1).tolist(), "median": np.median(c, axis=0).round(1).tolist(), "hi": np.quantile(c, 0.95, axis=0).round(1).tolist()}}
    if "p" in rows[0]:
        p, q, t, tl = (np.array([r[k] for r in rows]) for k in ("p", "p_low", "tau", "tau_low"))
        out["test"] = {"P<0.001": share((p < 0.001).sum(), len(p)), "P<0.05": share((p < 0.05).sum(), len(p)), "own low point, P<0.001": share((q < 0.001).sum(), len(p)),
                       "as steady": None, "own low point, as steady": None}
        g = load("gate.json")
        out["test"]["as steady"], out["test"]["own low point, as steady"] = share((t >= g["tau_2003"]).sum(), len(p)), share((tl >= g["tau_low"]).sum(), len(p))
    return out


def bins(rows):
    """Made forests by their count, in steps of two points, for every first year."""
    c = np.array([r["count"] for r in rows])
    return [np.histogram(np.minimum(c[:, k], 99.999), bins=np.arange(0, 101, 2))[0].tolist() for k in range(len(YEARS))]


def packed(X, kind=np.int8, top=127):
    unit = np.abs(X).max(1) / top
    unit[unit == 0] = 1
    return base64.b64encode(np.round(X / unit[:, None]).astype(kind).tobytes()).decode(), base64.b64encode(unit.astype(np.float32).tobytes()).decode()


def build():
    X, z = b.forest()
    g, nothing, losing, sats = load("gate.json"), load("made-nothing.json"), load("made-losing.json"), load("made-satellites.json")
    drying, strength = load("made-drying.json"), load("made-strength.json")
    waves = load("made-waves.json")
    R = {"study": 119, "date": "2026-12-31", "gate": {k: v for k, v in g.items() if k != "curve"},
         "nothing": {k: summary(a["forests"]) for k, a in nothing.items()}, "losing": {k: summary(a["forests"]) for k, a in losing.items()},
         "satellites": {k: summary(a["forests"]) for k, a in sats.items()}, "drying": {}, "strength": {}, "spans": load("spans.json"), "swings": load("swings.json"), "dryness": load("dryness.json")}
    for k, a in drying.items():
        s = summary(a["forests"])
        R["drying"][k] = {**s, "explained": a["explained"], "cells_that_answer": a["cells_that_answer"], "alone": a["alone"]["count"][AT],
                          "strong": summary(a["strong"])["as_many"], "strong_median": summary(a["strong"])["median"], "waves": summary(waves[k]["forests"])}
    R["losing_waves"] = {k: summary(waves[f"losing, {k}"]["forests"]) for k in losing}
    for k, a in strength.items():
        c = np.array([r["count"][AT] for r in a["forests"]])
        R["strength"][k] = {"median": round(float(np.median(c)), 2), "lo": round(float(np.quantile(c, 0.05)), 1), "hi": round(float(np.quantile(c, 0.95)), 1),
                            "as_many": round(100 * float((c >= BAR).mean()), 1), "made": len(c)}
    N, D = R["nothing"], R["drying"]
    R["number"] = load("instruments.json")["number"]
    first = {k: v["as_many"]["share"] < 5 for k, v in N.items()}
    second = {k: v["as_many_low"]["share"] >= 5 for k, v in N.items()}
    R["verdicts"] = {"P235": all(first.values()) and all(second.values()), "P235 first half": all(first.values()), "P235 second half": all(second.values()),
                     "P236": all(v["test"]["P<0.001"]["share"] >= 5 for v in N.values()), "P237": all(v["as_many"]["share"] <= 20 for v in D.values())}
    best = max(D, key=lambda k: D[k]["explained"])
    R["best_drying"] = best
    own = np.round(g["count"], 1)
    R["exact"] = {k: [round(100 * float(np.mean([r["count"][i] >= own[i] for r in a["forests"]])), 2) for i in range(len(YEARS))]
                  for k, a in (("nothing", nothing["phases"]), ("drying", waves[best]), ("losing", waves["losing, 0.2"]))}
    (HERE / "results119.json").write_text(json.dumps(R, indent=1) + "\n")

    # what the page draws and grows
    x8, unit = packed(X)
    curves = lambda a: a["curves"][:40]
    page = {"cells": len(X), "years": YEARS, "bar": BAR, "best": best, "x": x8, "unit": unit,
            "row": base64.b64encode(z["row"].astype(np.uint8).tobytes()).decode(), "col": base64.b64encode(z["col"].astype(np.uint8).tobytes()).decode(),
            "lat": [float(z["lat"][0]), float(z["lat"][1] - z["lat"][0])], "lon": [float(z["lon"][0]), float(z["lon"][1] - z["lon"][0])],
            "basin": [np.flatnonzero(r).tolist() and [int(np.flatnonzero(r)[0]), int(np.flatnonzero(r)[-1])] for r in z["basin"]],
            "curve": g["curve"], "calm": curves(nothing["phases"]), "dried": curves(waves[best]), "lost": curves(waves["losing, 0.2"]),
            "bins": {"nothing": bins(nothing["phases"]["forests"]), "drying": bins(waves[best]["forests"]), "losing": bins(waves["losing, 0.2"]["forests"])},
            "results": {k: v for k, v in R.items() if k != "study"}}
    (HERE / "data119.js").write_text("window.DATA119=" + json.dumps(page, separators=(",", ":")) + ";\n")
    name, d = best.split(", ")
    W = b.drivers()[(name, int(d))]
    phi, left, slope, se, w0 = f.fit(X, W)
    Y = f.run(phi, slope[:, None] * w0, np.zeros(len(phi)))
    y8, yu = packed(Y)
    (HERE / "drying119.js").write_text("window.DRYING119=" + json.dumps({"y": y8, "unit": yu, "phi": base64.b64encode(phi.astype(np.float32).tobytes()).decode()}, separators=(",", ":")) + ";\n")
    print("verdicts", R["verdicts"], "best", best)


if __name__ == "__main__":
    build()
