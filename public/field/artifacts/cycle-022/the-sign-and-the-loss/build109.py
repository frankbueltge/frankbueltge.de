#!/usr/bin/env python3
"""Study 109, state 3 of The Sign and the Loss: the check.

Reads the first codes (codes108.json), the blind second reading (blind109-A/B/C.json), the reconciled codes
(codes109.json), study 108's results, study 107's heat-stress record on every reef pixel (data107/) and the Studio's
assignment of reef pixels to AIMS's sectors (data109/sector-pixels.json). Compares the sectors' losses with the
Atelier's own (data109/atelier-sectors.json). Writes results109.json and data109.js.

    python3 build109.py                  # recompute from the committed files
    python3 build109.py rle EXPLORER     # recount data109/rle-a1.json from the Red List's results explorer (its HTML)

The rules are CODEBOOK109.md's, fixed before the second reading. Standard library only.
"""
import array
import gzip
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
N_TO_S = ["CG", "PC", "CL", "CA", "IN", "TO", "CU", "WH", "PO", "SW", "CB"]
DRAWS, SEED = 2000, 109
# criterion A1's own thresholds (RLE methods, p. 2), as the share of an ecoregion's reef area lost since 1975
A1_RANGE = {"LC": (0, 27), "NT": (27, 30), "VU": (30, 50), "EN": (50, 80), "CR": (80, 100), "CO": (100, 100), "DD": (0, 100)}


def load(name):
    return json.load(open(os.path.join(HERE, name)))


def rle(path):
    """Counts and reef area per category of criterion A1, from the explorer's embedded table; no map is kept."""
    s = open(path, encoding="utf-8", errors="replace").read()
    best = None
    for m in re.finditer(r'\{"id":"CR_1"', s):
        start = s.rfind("[", 0, m.start() + 1)
        best = json.JSONDecoder().raw_decode(s[start:])[0]
        break
    rows = {}
    for e in best:
        rows.setdefault(e["c"]["A1"], []).append((e["n"].strip(), e["r"], e["a"] or 0))
    out = {"what": "IUCN Red List of Ecosystems, coral reefs (2026): criterion A1, the share of reef area lost 1975-2025, by category",
           "n": len(best), "area_km2": round(sum(e["a"] or 0 for e in best), 1),
           "categories": {c: {"n": len(v), "area_km2": round(sum(x[2] for x in v), 1), "ecoregions": sorted([x[0], x[1]] for x in v)}
                          for c, v in rows.items()},
           "galapagos_km2": {x[0]: x[2] for v in rows.values() for x in v if "Galapagos" in x[0]}}
    json.dump(out, open(os.path.join(HERE, "data109", "rle-a1.json"), "w"), indent=1, ensure_ascii=False)
    print({c: (v["n"], v["area_km2"]) for c, v in out["categories"].items()}, out["area_km2"])


# ---------- agreement of the two readings ----------
def loss_of(o):
    """(low, high) of a coded loss, computed from its two values where the coder left it to be computed."""
    if o is None:
        return None
    p = o.get("loss_pct")
    if p is None:
        a, b = o.get("from_value"), o.get("to_value")
        return None if a in (None, 0) or b is None else (100 * (1 - b / a),) * 2
    return (p[0], p[1]) if isinstance(p, list) else (p, p)


PAIR = {"C01": ("A", "GCRMN25", "world"), "C02": ("A", "GCRMN25", "Caribbean"), "C03": ("B", "CAR25", "Caribbean"),
        "C04": ("B", "GA03", "Caribbean basin"), "C05": ("A", "GCRMN25", "Eastern Tropical Pacific"),
        "C06": ("A", "GCRMN25", "Pacific"), "C07": ("A", "GCRMN25", "ROPME Sea Area"),
        "C08": ("A", "GCRMN25", "Red Sea and Gulf of Aden"), "C09": ("A", "GCRMN25", "South Asia"),
        "C10": ("A", "GCRMN25", "Western Indian Ocean"), "C11": ("A", "GCRMN25", "Australia"),
        "C12": ("B", "DE12", "Great Barrier Reef"), "C14": ("C", "GL94", "Galapagos archipelago"),
        "C15": ("C", "GL18", "Galapagos archipelago"), "C16": ("C", "RLEETP", "Western Galapagos")}
FIRST_RANGE = {"C14": (95.0, 99.0), "C16": (95.0, 100.0)}  # "95-99 %" and "> 95 %", as codes108.json words them


def agreement(first, blind):
    rows = []
    for r in first:
        if r["id"] == "C17":
            continue
        if r["id"] == "C13":
            rows.append({"id": "C13", "first": [r["loss"], r["loss"]], "second": [r["loss"], r["loss"]], "by": "recomputed", "match": True})
            continue
        part, doc, ext = PAIR[r["id"]]
        b = next(x for x in blind[part] if x.get("doc") == doc and x.get("extent") == ext)
        f = FIRST_RANGE.get(r["id"], (r["loss"], r["loss"]))
        ends = (list(r["from"]["span"]), list(r["to"]["span"]))
        hit = None
        for kind in ("headline", "largest"):
            o = b.get(kind)
            if o and [o["from_years"], o["to_years"]] == [ends[0], ends[1]] and loss_of(o):
                hit = (kind, loss_of(o))
                break
        ok = bool(hit) and all(abs(x - y) <= 1 for x, y in zip(f, hit[1]))
        big = loss_of(b.get("largest"))
        rows.append({"id": r["id"], "first": [round(x, 1) for x in f], "second": [round(x, 1) for x in hit[1]] if hit else None,
                     "by": hit[0] if hit else None, "match": ok, "largest_second": round(big[1], 1) if big else None,
                     "largest_years": [b["largest"]["from_years"], b["largest"]["to_years"]] if b.get("largest") else None})
    return rows


def regions(first, blind):
    """Per region of the global synthesis: the largest stated fall of the second reading against the first coding's largest."""
    held = {}
    for r in first:
        for k, v in PAIR.items():
            if k == r["id"] and r["extent"] == "ocean region" and r["loss"] is not None:
                name = "Caribbean" if v[2].startswith("Caribbean") else v[2]
                held[name] = max(held.get(name, 0), r["loss"], 0)
    out = []
    for b in blind["A"]:
        if b["extent"] in ("world", "Galapagos"):
            continue
        big = loss_of(b.get("largest"))
        big = big[1] if big else None
        have = held.get(b["extent"])
        out.append({"region": b["extent"], "first": round(have, 1) if have is not None else None,
                    "second": round(big, 1) if big is not None else None,
                    "larger": big is not None and big - (have or 0) > 1})
    return out


# ---------- sign and loss on the same reefs ----------
def ranks(v):
    o = sorted(range(len(v)), key=lambda i: v[i])
    r, i = [0.0] * len(v), 0
    while i < len(o):
        j = i
        while j + 1 < len(o) and v[o[j + 1]] == v[o[i]]:
            j += 1
        for k in range(i, j + 1):
            r[o[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


def spearman(x, y):
    a, b = ranks(x), ranks(y)
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    sab = sum((p - ma) * (q - mb) for p, q in zip(a, b))
    saa, sbb = sum((p - ma) ** 2 for p in a), sum((q - mb) ** 2 for q in b)
    return sab / (saa * sbb) ** 0.5


def median(v):
    s = sorted(v)
    n = len(s)
    return (s[n // 2] + s[(n - 1) // 2]) / 2


def quantile(v, q):
    s = sorted(v)
    k = (len(s) - 1) * q
    i = int(k)
    return s[i] + (s[min(i + 1, len(s) - 1)] - s[i]) * (k - i)


def stress(cells):
    """Share of each sector's reef pixels at 4 and at 8 degree C-weeks, per calendar year (2026: January to November)."""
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
    months26 = [i for i, k in enumerate(keys) if k.startswith("2026") and len(k) == 6]
    out = {}
    for code, idx in cells.items():
        px = [keep[i] for i in idx]
        out[code] = {}
        for i in annual:
            v = [cube[i * n + p] for p in px]
            out[code][int(keys[i])] = (100 * sum(x >= 400 for x in v) / len(v), 100 * sum(x >= 800 for x in v) / len(v))
        v = [max(cube[i * n + p] for i in months26) for p in px]
        out[code][2026] = (100 * sum(x >= 400 for x in v) / len(v), 100 * sum(x >= 800 for x in v) / len(v))
    return out


def main():
    first = load("results108.json")
    codes = load("codes109.json")
    blind = {p: load(f"blind109-{p}.json") for p in "ABC"}
    cells = load("data109/sector-pixels.json")["cells"]
    red = load("data109/rle-a1.json")
    S = {s["code"]: s for s in first["aims"]["sectors"]}
    assert len({c for v in cells.values() for c in v}) == sum(len(v) for v in cells.values()) == 3869

    # --- the second reading against the first
    agree = agreement(first["records"], blind)
    regs = regions(first["records"], blind)
    n_match = sum(a["match"] for a in agree)

    # --- the sectors: largest fall, what came after, and below half with its interval
    sect = []
    st = stress(cells)
    for code in N_TO_S:
        s = S[code]
        cov, ci = dict(zip(s["years"], s["cover"])), dict(zip(s["years"], s["ci"]))
        w, last = s["worst_fall"], s["years"][-1]
        reg = None if last == w["to"] else (cov[last] - w["to_value"]) / (w["from_value"] - w["to_value"])
        top = max((y for y in cov if y > w["to"]), key=lambda y: cov[y])   # every sector has later report years
        best = {"year": top, "value": cov[top]}
        half = s["base_1986_1995"]["mean"] / 2
        low = s["lowest"]
        hot = [y for y in range(w["from"], w["to"] + 1) if st[code].get(y, (0, 0))[0] >= 50]
        sect.append({"code": code, "name": s["name"], "n_pixels": len(cells[code]), "fall": {k: w[k] for k in ("loss", "from", "to", "from_value", "to_value")},
                     "last": last, "last_value": cov[last], "loss_to_last": round(100 * (1 - cov[last] / w["from_value"]), 1),
                     "regained": None if reg is None else round(100 * reg, 1),
                     "after": None if reg is None else ("held" if reg < .25 else "part" if reg <= .75 else "regained"),
                     "best_after": best, "best_regained": round(100 * (best["value"] - w["to_value"]) / (w["from_value"] - w["to_value"]), 1),
                     "base_loss_to_last": round(100 * (1 - cov[last] / s["base_1986_1995"]["mean"]), 1),
                     "below_half": ("clearly" if ci[low["year"]][1] < half else "on the estimate") if low["value"] < half else None,
                     "low": low["year"], "low_ci": list(ci[low["year"]]), "half": round(half, 2),
                     "hot_years_in_fall": hot,
                     "stress": [[y, round(st[code][y][0], 1), round(st[code][y][1], 1)] for y in sorted(st[code])]})

    # --- sector-years: the sign in the summer of Y, the loss from report year Y-1 to Y+1
    rows = []
    for code in N_TO_S:
        cov = dict(zip(S[code]["years"], S[code]["cover"]))
        for y in range(1986, 2027):
            if y - 1 in cov and y + 1 in cov:
                rows.append({"s": code, "y": y, "x4": st[code][y][0], "x8": st[code][y][1], "d": 100 * (cov[y + 1] / cov[y - 1] - 1)})
    r4 = spearman([r["x4"] for r in rows], [r["d"] for r in rows])
    r8 = spearman([r["x8"] for r in rows], [r["d"] for r in rows])
    rng = random.Random(SEED)
    years = sorted({r["y"] for r in rows})
    by = {y: [r for r in rows if r["y"] == y] for y in years}
    b4, b8 = [], []
    for _ in range(DRAWS):
        pick = [r for y in rng.choices(years, k=len(years)) for r in by[y]]
        b4.append(spearman([r["x4"] for r in pick], [r["d"] for r in pick]))
        b8.append(spearman([r["x8"] for r in pick], [r["d"] for r in pick]))
    hot, cool = [r for r in rows if r["x4"] >= 50], [r for r in rows if r["x4"] < 50]
    falls = [r for r in rows if r["d"] <= -25]
    group = lambda g: {"n": len(g), "fell": sum(r["d"] < 0 for r in g), "median": round(median([r["d"] for r in g]), 1),
                       "fell_quarter": sum(r["d"] <= -25 for r in g)}
    per_year = []
    for y in years:
        g = [r for r in by[y] if r["x4"] >= 50]
        if len(g) >= 3:
            per_year.append({"y": y, "sectors_hot": len(g), "fell": sum(r["d"] < 0 for r in g), "median": round(median([r["d"] for r in g]), 1)})
    signloss = {"n": len(rows), "rho4": round(r4, 3), "ci4": [round(quantile(b4, .025), 3), round(quantile(b4, .975), 3)],
                "rho8": round(r8, 3), "ci8": [round(quantile(b8, .025), 3), round(quantile(b8, .975), 3)], "draws": DRAWS, "seed": SEED,
                "per_sector": {c: round(spearman([r["x4"] for r in rows if r["s"] == c], [r["d"] for r in rows if r["s"] == c]), 2) for c in N_TO_S},
                "hot": group(hot), "cool": group(cool), "hot8": group([r for r in rows if r["x8"] >= 50]),
                "falls_quarter": {"n": len(falls), "hot": sum(r["x4"] >= 50 for r in falls), "under10": sum(r["x4"] < 10 for r in falls)},
                "years_hot": per_year,
                "rows": [[r["s"], r["y"], round(r["x4"], 2), round(r["x8"], 2), round(r["d"], 2)] for r in rows]}
    assert sum(r[2] >= 50 and r[4] < 0 for r in signloss["rows"]) == signloss["hot"]["fell"]

    # --- reefs counted as reefs: the Red List's criterion A1
    tot = red["area_km2"]
    lo = sum(A1_RANGE[c][0] * v["area_km2"] for c, v in red["categories"].items()) / tot
    hi_known = sum(A1_RANGE[c][1] * v["area_km2"] for c, v in red["categories"].items() if c != "DD") / tot
    hi_all = sum(A1_RANGE[c][1] * v["area_km2"] for c, v in red["categories"].items()) / tot
    known = tot - red["categories"]["DD"]["area_km2"]
    prop = codes["proportions"]["values"]
    ge90 = ["Western Galapagos Islands"] + [p["n"] for p in prop if p["p"] >= 90]
    area = {"n": red["n"], "area_km2": tot, "categories": {c: {"n": v["n"], "area_km2": v["area_km2"], "range": list(A1_RANGE[c]), "ecoregions": v["ecoregions"]} for c, v in red["categories"].items()},
            "threatened": sum(red["categories"][c]["n"] for c in ("VU", "EN", "CR", "CO") if c in red["categories"]),
            "assessed": {"n": red["n"] - red["categories"]["DD"]["n"], "area_km2": round(known, 1),
                         "low": round(lo * tot / known, 1), "high": round(hi_known * tot / known, 1)},
            "all": {"low": round(lo, 1), "high_if_dd_lost": round(hi_all, 1)},
            "ge90": ge90, "ge90_km2": round(sum(red["galapagos_km2"].values()), 1), "proportions": prop}

    # --- the reconciled records, with what is computed from them
    recs, f108 = [], {r["id"]: r for r in first["records"]}
    for c in codes["records"]:
        r = dict(c)
        if r["id"] == "C13":
            w = next(s for s in sect if s["code"] == "PO")
            one = {"from": {"span": [w["fall"]["from"]] * 2, "value": w["fall"]["from_value"]}, "to": {"span": [w["fall"]["to"]] * 2, "value": w["fall"]["to_value"]},
                   "loss": w["fall"]["loss"], "how": "computed", "quote": None, "page": None}
            r["headline"], r["largest"] = one, "headline"
            r["after"] = {"year": w["last"], "value": w["last_value"], "quote": None, "page": None}
        if r["largest"] == "headline":
            r["largest"] = r["headline"]
        for k in ("headline", "largest"):
            o = r[k]
            if "none" not in o:
                if o["loss"] is None:
                    o["loss"] = round(100 * (1 - o["to"]["value"] / o["from"]["value"]), 1)
                o.setdefault("loss_hi", o["loss"])
        if isinstance(r["after"], dict):
            a, b, l = r["largest"]["from"]["value"], r["largest"]["to"]["value"], r["after"]["value"]
            g = (l - b) / (a - b)
            r["after"] = dict(r["after"], regained=round(100 * g, 1), remaining=round(100 * (1 - l / a), 1),
                              word="held" if g < .25 else "part" if g <= .75 else "regained")
        elif r["after"] == "reefs":
            r["after"] = {"year": 2017, "value": None, "reefs": [17, 1], "remaining": round(100 * 16 / 17, 1), "regained": 0.0, "word": "held",
                          "quote": next(p["quote"] for p in codes["passages"] if p["id"] == "G2"), "page": None}
        old = f108.get(r["id"])
        r["first"] = None if old is None else {"loss": old["loss"], "from": old["from"]["span"], "to": old["to"]["span"]}
        recs.append(r)
    big = [r for r in recs if "none" not in r["largest"]]
    events = {r.get("event") or r["id"] for r in big if r["largest"]["loss"] >= 90}
    world = next(r for r in recs if r["id"] == "C01")
    after = [r for r in recs if r["after"] and not r.get("event") and r["id"] != "C13"]
    words = lambda xs: {w: sum(x == w for x in xs) for w in ("held", "part", "regained")}
    c03 = next(r for r in recs if r["id"] == "C03")["headline"]
    carib = {"gardner": 80.0, "report_1980": c03["loss"], "report_from_1970_83": round(100 * (1 - c03["to"]["value"] / 33.0), 1)}
    ten = {"loss": 4, "gain": 2, "none": 4}

    p205a, p205b = n_match >= 14, not any(x["larger"] for x in regs)
    verdicts = {
        "P205": {"verdict": "held" if p205a and p205b else "failed",
                 "says": f"{n_match} of 16 coded losses match within one point (no match: {', '.join(a['id'] for a in agree if not a['match'])}); "
                         f"in {sum(x['larger'] for x in regs)} of 10 regions the second reading finds a larger fall than state 2 held"},
        "P206": {"verdict": "undecided",
                 "says": "every citation leads to counts by one team (Glynn and co-authors), but the count of 1988 itself could not be opened"},
        "P207": {"verdict": "held" if r4 > -0.30 else "failed",
                 "says": f"rank correlation {r4:+.2f} (95 % interval {quantile(b4, .025):+.2f} to {quantile(b4, .975):+.2f}) over {len(rows)} sector-years; at 8 °C-weeks {r8:+.2f}".replace("-0", "−0")}}

    # the Atelier computed the same losses from the same record with its own code: compare, sector by sector
    theirs = load("data109/atelier-sectors.json")["sectors"]
    diffs = []
    for s in sect:
        t = theirs[s["code"]]
        assert (t["from"], t["low"]["to"], t["last"]["to"]) == (s["fall"]["from"], s["fall"]["to"], s["last"]), s["code"]
        diffs += [abs(t["low"]["loss"] - s["fall"]["loss"]), abs(t["last"]["loss"] - s["loss_to_last"])]
    atelier = {"sectors": len(sect), "losses": len(diffs), "largest_difference": round(max(diffs), 1)}

    res = {"study": 109, "session": 309, "date": "2026-12-22", "agreement": agree, "matched": n_match, "coded": len(agree), "regions": regs,
           "records": recs, "events_ge90": sorted(events), "records_ge90": [r["id"] for r in big if r["largest"]["loss"] >= 90],
           "world": {"headline": world["headline"]["loss"], "to_2024": world["largest"]["loss"]}, "caribbean": carib, "headlines_of_ten": ten,
           "after_regions": {"n": len(after), **words([r["after"]["word"] for r in after])},
           "sectors": sect, "atelier_check": atelier, "least_best_regained": min(s["best_regained"] for s in sect), "after_sectors": {"n": sum(s["after"] is not None for s in sect), **words([s["after"] for s in sect])},
           "below_half": {"clearly": [s["code"] for s in sect if s["below_half"] == "clearly"], "on the estimate": [s["code"] for s in sect if s["below_half"] == "on the estimate"]},
           "sectors_half_down_at_last": [s["code"] for s in sect if s["loss_to_last"] >= 50],
           "sign_loss": signloss, "reef_area": area, "verdicts": verdicts}
    json.dump(res, open(os.path.join(HERE, "results109.json"), "w"), indent=1, ensure_ascii=False)
    docs = dict(load("codes108.json")["docs"])
    docs.update(codes["docs"])
    json.dump({"docs": codes["docs"], "passages": codes["passages"]}, open(os.path.join(HERE, "sources109.json"), "w"), indent=1, ensure_ascii=False)
    page = {k: res[k] for k in res if k not in ("study", "session")}
    page["docs"] = {k: {"cite": v["cite"], "url": v["url"]} for k, v in docs.items()}
    page["calls"], page["passages"] = codes["calls"], codes["passages"]
    open(os.path.join(HERE, "data109.js"), "w").write("// generated by build109.py from codes109.json, blind109-*.json, results108.json, data107/ and data109/\nwindow.D109 = "
                                                      + json.dumps(page, ensure_ascii=False, separators=(",", ":")) + ";\n")
    for k, v in verdicts.items():
        print(k, v["verdict"].upper(), "-", v["says"])
    print("reef area lost since 1975, assessed:", area["assessed"], "all:", area["all"])
    print("sectors after:", res["after_sectors"], "below half:", res["below_half"], "regions after:", res["after_regions"], "half down at last:", res["sectors_half_down_at_last"])
    print("hot", signloss["hot"], "cool", signloss["cool"], signloss["falls_quarter"], per_year)
    print("least best regained", res["least_best_regained"], "hot8", signloss["hot8"])
    print("the Atelier's sector losses against these", atelier)
    print("caribbean", carib, "events", events)


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "rle":
        rle(sys.argv[2])
    else:
        main()
