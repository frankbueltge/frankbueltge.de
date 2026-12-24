#!/usr/bin/env python3
"""Check 113: the date of the direct record with each winter given its usual values, with and without the wind's push.

    python3 winters113.py

A winter is November to April. Its six months take the mean their calendar months show in the other years. Uses the
second calculation's method (second113.py) and its deseasoned months (second113.json). Writes winters113.json.
"""
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import second113 as S

HERE = Path(__file__).resolve().parent
FIRST = 2004 * 12 + 3                                          # April 2004, counted in months


def without(x, months):
    """The record with these months at their calendar month's mean of the others, deseasoned again."""
    y = x.copy()
    for k in months:
        y[k] = np.mean([x[j] for j in range(k % 12, len(x), 12) if j not in months])
    return S.anomalies(y)


def job(a):
    kind, winter, x = a
    x = np.array(x)
    if winter:
        first = winter * 12 + 10 - FIRST                       # November of that year
        x = without(x, [k for k in range(first, first + 6) if 0 <= k < 240])
    sweep = [d for d in (S.date(x, b) for b in range(64, 128)) if d]
    best = max(sweep, key=lambda d: d["gain"])
    at = {d["begins_after_months"]: d for d in sweep}
    years = [d["year"] for d in sweep if d["year"]]
    return kind, winter, {"june_2011": at[86]["year"] if 86 in at else None, "august_2009": at[64]["year"] if 64 in at else None,
                          "august_2009_gain": at[64]["gain"] if 64 in at else None, "best_beginning": best["begins_after_months"],
                          "best_year": best["year"], "best_gain": best["gain"], "earliest": min(years) if years else None}


if __name__ == "__main__":
    a = json.loads((HERE / "second113.json").read_text())["anomalies"]
    jobs = [(k, w, a[k]) for k in ("all", "without_wind") for w in [None] + list(range(2004, 2024))]
    out = {"all": {}, "without_wind": {}}
    with ProcessPoolExecutor() as pool:
        for kind, winter, r in pool.map(job, jobs):
            out[kind]["whole record" if winter is None else f"{winter}-{(winter + 1) % 100:02d}"] = r
    (HERE / "winters113.json").write_text(json.dumps(out, indent=1) + "\n")
    for k, v in out.items():
        print(k)
        for w, r in v.items():
            print("  ", w, r)
