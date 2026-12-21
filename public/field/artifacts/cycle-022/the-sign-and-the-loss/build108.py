#!/usr/bin/env python3
"""Study 108, state 2 of The Sign and the Loss: the reefs' own records of coral cover against the defined change.

Reads the hand-coded records (codes108.json), the raw replies of AIMS's Long-Term Monitoring data service
(data108/aims-ltmp/, committed) and study 107's results, and writes results108.json and data108.js.

    python3 build108.py fetch     # refetch the eleven AIMS sectors into data108/aims-ltmp/ (optional)
    python3 build108.py           # recompute from the committed files

Standard library only.
"""
import hashlib
import json
import os
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
AIMS_DIR = os.path.join(HERE, "data108", "aims-ltmp")
API = "https://api.aims.gov.au/data-v2.0/10.25845/5c09bc4ff315c"


def fetch():
    os.makedirs(AIMS_DIR, exist_ok=True)
    with urllib.request.urlopen(API + "/sector-list", timeout=60) as r:
        body = r.read()
    open(os.path.join(AIMS_DIR, "sector-list.json"), "wb").write(body)
    for s in json.loads(body):
        code = s["a_sector"]
        url = f"{API}/data?domain_name={code}&domain_category=sector&data_type=manta"
        with urllib.request.urlopen(url, timeout=60) as r:
            open(os.path.join(AIMS_DIR, f"sector-{code}-manta.json"), "wb").write(r.read())


def sector_series(code):
    """One value per report year: the reply holds two model runs for some years; the run with the higher id
    (the newer) is kept. Fixed before any loss was computed (session 308)."""
    rows = [x for x in json.load(open(os.path.join(AIMS_DIR, f"sector-{code}-manta.json"))) if x["variable"] == "HC"]
    by = {}
    for x in rows:
        y = int(x["report_year"])
        if y not in by or x["id"] > by[y]["id"]:
            by[y] = x
    return {y: round(100 * by[y]["mean"], 4) for y in sorted(by)}, {y: (round(100 * by[y]["lower"], 2), round(100 * by[y]["upper"], 2)) for y in sorted(by)}, len(rows)


def worst_fall(series):
    """Largest fall from a running high to any later year, as a share of the high."""
    best, peak = (0.0, None, None), None
    for y, v in series.items():
        if peak is None or v > series[peak]:
            peak = y
        d = 1 - v / series[peak]
        if d > best[0]:
            best = (d, peak, y)
    return {"loss": round(100 * best[0], 1), "from": best[1], "to": best[2],
            "from_value": series[best[1]] if best[1] else None, "to_value": series[best[2]] if best[2] else None}


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "fetch":
        fetch()
    codes = json.load(open(os.path.join(HERE, "codes108.json")))
    r107 = json.load(open(os.path.join(HERE, "results107.json")))
    sectors = json.load(open(os.path.join(AIMS_DIR, "sector-list.json")))

    # --- the AIMS record, by sector
    out_s = []
    for s in sectors:
        code = s["a_sector"]
        ser, ci, nrows = sector_series(code)
        years = list(ser)
        base = [ser[y] for y in years if y <= 1995]
        base_mean = sum(base) / len(base)
        low_year = min(years, key=lambda y: ser[y])
        recent = [y for y in years if 2022 <= y <= 2024]
        rp = max(recent, key=lambda y: ser[y]) if recent else None
        out_s.append({
            "code": code, "name": s["sector_name"], "position": s["position"], "rows": nrows,
            "years": years, "cover": [ser[y] for y in years], "ci": [ci[y] for y in years],
            "first_year": years[0], "last_year": years[-1],
            "base_1986_1995": {"n": len(base), "mean": round(base_mean, 4)},
            "lowest": {"year": low_year, "value": ser[low_year], "ratio_to_base": round(ser[low_year] / base_mean, 3)},
            "below_half_of_base": ser[low_year] < base_mean / 2,
            "worst_fall": worst_fall(ser),
            "since_2022_24_high": ({"from": rp, "from_value": ser[rp], "to": years[-1], "to_value": ser[years[-1]],
                                    "loss": round(100 * (1 - ser[years[-1]] / ser[rp]), 1)} if rp else None),
        })
    below = [x["code"] for x in out_s if x["below_half_of_base"]]
    worst = max(out_s, key=lambda x: x["worst_fall"]["loss"])

    # --- the coded records; computed losses filled in
    recs = []
    for c in codes["records"]:
        c = dict(c)
        if c["id"] == "C13":
            w = worst["worst_fall"]
            c["from"] = {"span": [w["from"], w["from"]], "value": w["from_value"]}
            c["to"] = {"span": [w["to"], w["to"]], "value": w["to_value"]}
            c["loss"] = w["loss"]
            c["what"] = f"Great Barrier Reef, the {worst['name']} sector (the largest fall of the eleven sectors)"
        elif c["loss"] is None and c["from"]["value"] and c["to"]["value"]:
            c["loss"] = round(100 * (1 - c["to"]["value"] / c["from"]["value"]), 1)
        elif c["loss"] is not None and c["loss_how"] == "stated" and c["from"].get("value") and c["to"].get("value"):
            c["loss_recomputed"] = round(100 * (1 - c["to"]["value"] / c["from"]["value"]), 1)
        recs.append(c)
    coded = [r for r in recs if r["loss"] is not None]
    regional = [r for r in coded if r["regional"]]
    ge90_regional = [r["id"] for r in regional if r["loss"] >= 90]
    ge90_any = [r["id"] for r in coded if r["loss"] >= 90]
    halving_pre2010 = sorted([r for r in regional if r["loss"] >= 50 and r["to"]["span"][1] < 2010], key=lambda r: r["to"]["span"][1])
    world = next(r for r in recs if r["id"] == "C01")
    largest_ocean = max([r for r in coded if r["extent"] in ("ocean region", "reef system")], key=lambda r: r["loss"])

    verdicts = {
        "P202": {"held": len(ge90_regional) == 0,
                 "says": f"{len(ge90_regional)} regional record(s) state a loss of 90 % or more: {', '.join(ge90_regional) or 'none'}"},
        "P203": {"held": len(halving_pre2010) > 0,
                 "says": "regional halvings dated before 2010: " + ", ".join(f"{r['id']} ({r['to']['span'][1]})" for r in halving_pre2010)},
        "P204": {"held": len(below) == 0,
                 "says": f"{len(below)} of {len(out_s)} sectors fell below half of their 1986-1995 mean: {', '.join(below)}"},
    }

    sign = [{"year": y["year"], "ge4": y["ge4"]["share"]} for y in r107["years"]]
    res = {
        "study": 108, "session": 308, "date": "2026-12-21",
        "records": recs,
        "counts": {"records": len(recs), "with_loss": len(coded), "regional_with_loss": len(regional),
                   "ge90_regional": ge90_regional, "ge90_any": ge90_any,
                   "world_loss": world["loss"], "largest_ocean_or_system": {"id": largest_ocean["id"], "loss": largest_ocean["loss"], "what": largest_ocean["what"]},
                   "halving_pre2010": [r["id"] for r in halving_pre2010]},
        "aims": {"sectors": out_s, "below_half_of_base": below,
                 "lowest_before_2016": [x["code"] for x in out_s if x["lowest"]["year"] < 2016], "worst": {"code": worst["code"], "name": worst["name"], **worst["worst_fall"]},
                 "rule": "one value per report year, the newer model run (higher id); base = mean of report years 1986-1995"},
        "sign107": sign,
        "verdicts": verdicts,
        "context": codes["context"],
    }
    json.dump(res, open(os.path.join(HERE, "results108.json"), "w"), indent=1, ensure_ascii=False)
    docs = {k: {"cite": v["cite"], "url": v["url"]} for k, v in codes["docs"].items()}
    open(os.path.join(HERE, "data108.js"), "w").write(
        "// generated by build108.py from codes108.json, data108/aims-ltmp/ and results107.json\nwindow.D108 = "
        + json.dumps({"records": recs, "docs": docs, "aims": res["aims"], "sign": sign, "counts": res["counts"],
                      "verdicts": verdicts, "context": codes["context"]}, ensure_ascii=False) + ";\n")
    src = {"aims_files": {f: hashlib.sha256(open(os.path.join(AIMS_DIR, f), "rb").read()).hexdigest()
                          for f in sorted(os.listdir(AIMS_DIR))},
           "docs": codes["docs"]}
    json.dump(src, open(os.path.join(HERE, "sources108.json"), "w"), indent=1, ensure_ascii=False)
    for k, v in verdicts.items():
        print(k, "held" if v["held"] else "FAILED", "-", v["says"])
    print("world", world["loss"], "largest ocean/system", largest_ocean["id"], largest_ocean["loss"])


if __name__ == "__main__":
    main()
