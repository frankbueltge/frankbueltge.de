#!/usr/bin/env python3
"""Reading 110, part C: does the heat tell, within one hot summer, where the coral is lost?

Reads what study 109 read (data107/, data109/sector-pixels.json, results108.json) and nothing else. The dose is the mean
over a sector's reef pixels of the year's highest degree-heating-week value; the change is that of study 109, cover in
report year Y+1 against Y-1. Rules: PREDICTIONS110.md, part C, fixed before any dose was computed. Writes
sign110.json. Standard library only.

    python3 sign110.py
"""
import array
import gzip
import json
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build109 import N_TO_S, load, median, quantile, ranks, spearman  # noqa: E402

DRAWS, SEED, HOT, MIN_SECTORS = 2000, 110, 4.0, 5


def doses(cells):
    """Mean over each sector's reef pixels of the highest degree heating week of the year, in degree C-weeks."""
    meta = load("data107/reef-pixels.json")
    keys = meta["keys"]
    cube = array.array("h")
    cube.frombytes(gzip.decompress(open(os.path.join(HERE, "data107", "reef-dhw-max.i16.gz"), "rb").read()))
    if sys.byteorder == "big":
        cube.byteswap()
    n = len(cube) // len(keys)
    annual = [i for i, k in enumerate(keys) if len(k) == 4]
    keep = [p for p in range(n) if all(cube[i * n + p] >= 0 for i in annual)]
    assert len(keep) == 54765, len(keep)
    months26 = [i for i, k in enumerate(keys) if k.startswith("2026") and len(k) == 6]   # 2026: January to November, as in study 109
    out = {code: {int(keys[i]): sum(cube[i * n + keep[c]] for c in idx) / len(idx) / 100 for i in annual} for code, idx in cells.items()}
    for code, idx in cells.items():
        out[code][2026] = sum(max(cube[i * n + keep[c]] for i in months26) for c in idx) / len(idx) / 100
    return out


def centred(groups):
    """Pooled within-group rank correlation: ranks taken and centred inside each group, then one correlation."""
    sab = saa = sbb = 0.0
    for g in groups:
        a, b = ranks([r["dose"] for r in g]), ranks([r["d"] for r in g])
        m = (len(g) + 1) / 2
        sab += sum((p - m) * (q - m) for p, q in zip(a, b))
        saa += sum((p - m) ** 2 for p in a)
        sbb += sum((q - m) ** 2 for q in b)
    return sab / (saa * sbb) ** 0.5


def pool(rows, rng):
    by = {}
    for r in rows:
        by.setdefault(r["y"], []).append(r)
    hot = {y: g for y, g in by.items() if len(g) >= MIN_SECTORS and max(r["dose"] for r in g) >= HOT}
    ys = sorted(hot)
    rho = centred([hot[y] for y in ys])
    boot = [centred([hot[y] for y in rng.choices(ys, k=len(ys))]) for _ in range(DRAWS)]
    per = [{"y": y, "n": len(hot[y]), "max_dose": round(max(r["dose"] for r in hot[y]), 2), "rho": round(spearman([r["dose"] for r in hot[y]], [r["d"] for r in hot[y]]), 2),
            "fell": sum(r["d"] < 0 for r in hot[y]), "median": round(median([r["d"] for r in hot[y]]), 1)} for y in ys]
    years = sorted(by)
    allrho = spearman([r["dose"] for r in rows], [r["d"] for r in rows])
    ab = []
    for _ in range(DRAWS):
        pick = [r for y in rng.choices(years, k=len(years)) for r in by[y]]
        ab.append(spearman([r["dose"] for r in pick], [r["d"] for r in pick]))
    ci = lambda b: [round(quantile(b, .025), 3), round(quantile(b, .975), 3)]
    return {"summers": len(ys), "n": sum(len(hot[y]) for y in ys), "rho_within": round(rho, 3), "ci_within": ci(boot),
            "all_n": len(rows), "rho_all": round(allrho, 3), "ci_all": ci(ab), "per_summer": per}


def main():
    S = {s["code"]: s for s in load("results108.json")["aims"]["sectors"]}
    cells = load("data109/sector-pixels.json")["cells"]
    dose = doses(cells)
    two, one = [], []
    for code in N_TO_S:
        cov = dict(zip(S[code]["years"], S[code]["cover"]))
        for y in range(1986, 2027):
            if y - 1 in cov and y + 1 in cov:
                two.append({"s": code, "y": y, "dose": dose[code][y], "d": 100 * (cov[y + 1] / cov[y - 1] - 1)})
            if y in cov and y + 1 in cov:
                one.append({"s": code, "y": y, "dose": dose[code][y], "d": 100 * (cov[y + 1] / cov[y] - 1)})
    old = load("results109.json")["sign_loss"]["rows"]
    seen = {(r[0], r[1]): r[4] for r in old}
    assert {(r["s"], r["y"]) for r in two} == set(seen), "the sector-years are not study 109's"
    assert all(abs(seen[(r["s"], r["y"])] - r["d"]) < .006 for r in two)
    a = pool(two, random.Random(SEED))
    b = pool(one, random.Random(SEED))
    held = a["rho_within"] <= -0.30
    # exploratory, seen after P210 was decided: the summers of the 2015-2017 bleaching that marks the threshold, and the rest
    part = lambda ys: (lambda g: {"summers": len(g), "n": sum(map(len, g)), "rho_within": round(centred(g), 3)})(
        [[r for r in two if r["y"] == y] for y in ys])
    hot = [p["y"] for p in a["per_summer"]]
    mark, rest = part([y for y in hot if 2015 <= y <= 2017]), part([y for y in hot if not 2015 <= y <= 2017])
    res = {"reading": 110, "session": 310, "date": "2026-12-22", "what": "dose = mean over a sector's reef pixels of the year's highest degree heating week (degree C-weeks); change = cover in report year Y+1 against Y-1, per cent",
           "hot_summer": "at least one sector's dose at 4 or more, at least five sectors on record", "draws": DRAWS, "seed": SEED,
           "two_step": a, "one_step": b, "marking": mark, "other_hot": rest,
           "rows": [[r["s"], r["y"], round(r["dose"], 3), round(r["d"], 2)] for r in two],
           "rows_one_step": [[r["s"], r["y"], round(r["dose"], 3), round(r["d"], 2)] for r in one],
           "P210": {"verdict": "held" if held else "failed", "rho": a["rho_within"], "ci": a["ci_within"]}}
    json.dump(res, open(os.path.join(HERE, "sign110.json"), "w"), indent=1)
    for k in ("two_step", "one_step"):
        print(k, {x: v for x, v in res[k].items() if x != "per_summer"})
        for p in res[k]["per_summer"]:
            print("  ", p)
    print(res["P210"], mark, rest)


if __name__ == "__main__":
    main()
