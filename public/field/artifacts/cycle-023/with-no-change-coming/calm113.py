#!/usr/bin/env python3
"""Check 113: study 111's own code (ews111.py) and study 112's own dates (date112.py) on the record without the wind.

    python3 calm113.py

The wind's direct push is RAPID's Ekman transport (t_ek10), month by month; its average stays in, so that levels compare.
The same settings and random seeds as build111.py and build112.py, so that the page can show both records side by side.
Writes calm113.json.
"""
import json
from pathlib import Path

import numpy as np

import build111 as b
import build112 as c
import date112 as d
import ews111 as e

HERE = Path(__file__).resolve().parent


def tests(x):
    n = len(x)
    cfg, rng, X, out = e.settings(n), np.random.default_rng(111), x[None], {}
    res, ind = e.b14_indicators(X, cfg, 0.3706)
    for name, z, nl in zip(("variance", "autocorrelation"), ind, e.b14_null(res[0], n, cfg, 10000, rng)):
        out["B14 " + name] = {"p": e.p_value(float(e.kendall_tau(z)[0]), nl), "curve": z[0]}
    res = e.b21_detrended(X, cfg)
    ind, own = e.b21_indicators(res, cfg), [[], [], []]
    for _ in range(10):
        for j, s in enumerate(e.b21_indicators(e.phase_copies(res[0], 1000, rng), cfg)):
            own[j].append(e.slope_in_time(s))
    for j, name in enumerate(e.B21_NAMES):
        out["B23 " + name.replace("_", " ")] = {"p": e.p_value(float(e.slope_in_time(ind[j])[0]), np.concatenate(own[j])), "curve": ind[j][0]}
    dd = e.dd23(X, cfg)
    for name, z, base, edge in (("variance", dd["variance"], dd["base_v"], dd["edge_v"]),
                                ("autocorrelation", dd["autocorrelation"], dd["base_r"], dd["edge_r"])):
        out["DD23 " + name] = {"baseline": float(base[0]), "edge": float(edge[0]), "last": float(z[0, -1]), "curve": z[0],
                               "in_standard_errors": float(2 * (z[0, -1] - base[0]) / (edge[0] - base[0]))}
    for t in out.values():
        t["sounds"] = bool(t["p"] <= e.ALARM) if "p" in t else bool(t["last"] > t["edge"])
        t["curve"] = [round(float(v), 4) for v in t["curve"]]
    return out


def main():
    doc, raw, x = b.load()
    ek = np.array(doc["ekman"], float)
    calm = raw - ek + ek.mean()
    y = e.remove_calendar_mean(calm[None])[0]
    low = c.mended(doc, calm)
    out = {"wind_mean": float(ek.mean()), "moc": [round(float(v), 4) for v in calm], "anomaly": [round(float(v), 4) for v in y],
           "mended": [round(float(v), 4) for v in low], "tests": tests(y),
           "check_with_the_wind": {k: {a: v[a] for a in ("p", "in_standard_errors", "sounds") if a in v} for k, v in tests(x).items()},
           "sweep": [{"k0": k, **c.one(y, k0=k)} for k in range(c.SWEEP[0], c.SWEEP[1] + 1)],
           "sweep_without_the_low_months": [{"k0": k, **c.one(low, k0=k)} for k in range(c.SWEEP[0], c.SWEEP[1] + 1)]}
    level = float(calm.mean()) + float(y[:c.K0].mean())
    out["edge"] = {"level_before": level, "6 Sv": c.given_edge(y, c.K0, level - 6)}
    (HERE / "calm113.json").write_text(json.dumps(out) + "\n")
    first = json.loads((HERE / "results111.json").read_text())["ocean_tests"]
    for k, v in out["tests"].items():
        q = out["check_with_the_wind"][k]
        print(k, "without wind", {a: round(v[a], 4) for a in ("p", "in_standard_errors") if a in v}, v["sounds"],
              "| with", {a: round(q[a], 4) for a in ("p", "in_standard_errors") if a in q}, "| study 111", first[k].get("p", first[k].get("in_standard_errors")))
    best = max(out["sweep"], key=lambda s: s["gain"])
    print("June 2011", next(s for s in out["sweep"] if s["k0"] == c.K0), "best", best, "earliest", min(s["year"] or 9e9 for s in out["sweep"]))
    print("mended: earliest", min(s["year"] or 9e9 for s in out["sweep_without_the_low_months"]), "edge", out["edge"])


if __name__ == "__main__":
    main()
