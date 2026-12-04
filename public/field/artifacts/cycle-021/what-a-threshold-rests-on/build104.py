"""Study 104 -- the warming already reached, each element's threshold against it, and the counts the predictions name.

Reads the two temperature files from a cache directory (sources104.json gives their addresses and SHA-256) and the
codes (codes104.json). Writes data104.json (the series and the measures, carried so the page needs no fetch),
results104.json (positions, counts, predictions) and data104.js (the same for the page).
Usage: python3 build104.py <cache directory>
"""
import csv
import hashlib
import json
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent


def r2(x):
    return round(x + 1e-12, 2)


def main():
    cache = Path(sys.argv[1])
    src = json.loads((HERE / "sources104.json").read_text())
    for k in ("GISTEMP", "ERA5"):
        f = cache / src["data"][k]["cache_name"]
        assert hashlib.sha256(f.read_bytes()).hexdigest() == src["data"][k]["sha256"], k

    # GISTEMP: annual J-D, anomalies against 1951-1980
    g_year, g_month26 = {}, {}
    rows = list(csv.reader((cache / "gistemp.csv").read_text().splitlines()))
    head = rows[1]
    for r in rows[2:]:
        y = int(r[0])
        if r[head.index("J-D")] not in ("***", ""):
            g_year[y] = float(r[head.index("J-D")])
        if y == 2026:
            for m, name in enumerate(head[1:13], 1):
                if r[m] not in ("***", ""):
                    g_month26[m] = float(r[m])
    base_g = sum(g_year[y] for y in range(1880, 1901)) / 21
    g_pi = {y: v - base_g for y, v in g_year.items()}

    # ERA5 daily, anomaly against 1850-1900 as C3S estimates it
    e_day = {}
    for line in (cache / "era5daily.csv").read_text().splitlines():
        if line.startswith("#") or line.startswith("date"):
            continue
        d, t2m, clim, a91, off, a185, status = line.split(",")
        e_day[d] = float(a185)
    e_year = {}
    for d, v in e_day.items():
        e_year.setdefault(int(d[:4]), []).append(v)
    e_annual = {y: sum(v) / len(v) for y, v in e_year.items() if len(v) >= 365}
    e_month26 = {}
    for d, v in e_day.items():
        if d.startswith("2026-"):
            e_month26.setdefault(int(d[5:7]), []).append(v)
    e_month26_mean = {m: sum(v) / len(v) for m, v in e_month26.items() if len(v) >= 28}
    span = [d for d in e_day if "2025-12-01" <= d <= "2026-11-30"]
    assert len(span) == 365, len(span)
    w12 = sum(e_day[d] for d in span) / len(span)

    measures = [
        {"id": "W_20y", "label": "twenty-year mean, 2006–2025", "value": r2(sum(g_pi[y] for y in range(2006, 2026)) / 20),
         "from": "GISTEMP v4, annual means 2006–2025, less the 1880–1900 mean", "baseline": "1880–1900"},
        {"id": "W_report", "label": "the report's own figure", "value": 1.4, "range": [1.35, 1.4],
         "from": "the 2025 report: 'Current global warming of 1.35-1.4°C' (section 2.3); elsewhere 'Global warming (the 30 year average) has reached around 1.4°C'", "baseline": "pre-industrial, as the report states it"},
        {"id": "W_2025_G", "label": "the year 2025 (GISTEMP)", "value": r2(g_pi[2025]),
         "from": "GISTEMP v4, annual mean 2025, less the 1880–1900 mean", "baseline": "1880–1900"},
        {"id": "W_2025_E", "label": "the year 2025 (ERA5)", "value": r2(e_annual[2025]),
         "from": "ERA5 daily means of 2025, C3S's anomaly against 1850–1900", "baseline": "1850–1900 (C3S's estimate)"},
        {"id": "W_12m", "label": "twelve months to November 2026", "value": r2(w12),
         "from": "ERA5 daily means, 1 December 2025 to 30 November 2026, C3S's anomaly against 1850–1900", "baseline": "1850–1900 (C3S's estimate)"},
    ]
    nov26 = r2(e_month26_mean[11])

    codes = json.loads((HERE / "codes104.json").read_text())
    els = codes["elements"]

    def pos(e, w):
        t = e["threshold"]
        if w < t["min"]:
            return "below"
        if w < t["central"]:
            return "low"
        if w <= t["max"]:
            return "past_central"
        return "past_all"

    table = []
    for m in measures:
        w = m["value"]
        p = {e["id"]: pos(e, w) for e in els}
        table.append({"measure": m["id"], "value": w, "positions": p,
                      "past_central": sorted(k for k, v in p.items() if v in ("past_central", "past_all")),
                      "inside_range": sorted(k for k, v in p.items() if v in ("low", "past_central")),
                      "below": sorted(k for k, v in p.items() if v == "below")})
    lo = min(table, key=lambda r: r["value"])
    hi = max(table, key=lambda r: r["value"])

    obs = [e["id"] for e in els if e["basis"]["obs"] == "yes"]
    obs_lenient = [e["id"] for e in els if e["basis"]["obs"] == "yes" or e["basis"].get("obs_proximity") == "yes"]
    lines = {k: [e["id"] for e in els if e["basis"][k] == "yes"] for k in ("obs", "paleo", "model", "expert")}
    none_named = [e["id"] for e in els if all(e["basis"][k] == "no" for k in ("obs", "paleo", "model"))]
    central_printed_r25 = [e["id"] for e in els if e["threshold"]["printed"]["central"] == "R25"]
    central_from_2022 = [e["id"] for e in els if e["threshold"]["printed"]["central"].startswith("from_source")]

    calls = [c for c in codes["calls"] if c["call"] in ("crossed", "maybe")]
    ews = [c["id"] for c in calls if c["grounds"]["ews"] == "yes"]
    per_el = {}
    for e in els:
        cs = [c for c in calls if e["id"] in c["elements"]]
        per_el[e["id"]] = {"crossed": sum(c["call"] == "crossed" for c in cs), "maybe": sum(c["call"] == "maybe" for c in cs),
                           "not_crossed": sum(1 for c in codes["calls"] if c["call"] == "no" and e["id"] in c["elements"]),
                           "calls": [c["id"] for c in cs]}
    grounds = {g: sum(c["grounds"][g] == "yes" for c in calls) for g in ("range", "state", "ews", "model")}
    state_only = [c["id"] for c in calls if c["grounds"]["state"] == "yes" and c["grounds"]["range"] == "no"]
    no_ground = [c["id"] for c in calls if all(v == "no" for v in c["grounds"].values())]
    what = {}
    for c in calls:
        what[c["what"]] = what.get(c["what"], 0) + 1

    n = len(els)
    preds = {
        "P187": {"text": "fewer than a third of the elements carry obs", "count": len(obs), "of": n, "lenient_count": len(obs_lenient),
                 "held": len(obs) * 3 < n, "held_lenient": len(obs_lenient) * 3 < n},
        "P188": {"text": "the count past the central estimate changes by at least 2 between the lowest and highest measure",
                 "lowest": {"measure": lo["measure"], "value": lo["value"], "count": len(lo["past_central"])},
                 "highest": {"measure": hi["measure"], "value": hi["value"], "count": len(hi["past_central"])},
                 "change": len(hi["past_central"]) - len(lo["past_central"]),
                 "held": len(hi["past_central"]) - len(lo["past_central"]) >= 2},
        "P189": {"text": "no call of a crossing names an early-warning signal among its grounds", "calls": len(calls), "with_ews": ews, "held": not ews},
    }

    series = {"gistemp_pi": {str(y): r2(v) for y, v in sorted(g_pi.items())},
              "gistemp_base_1951_1980_minus_1880_1900": r2(-base_g),
              "era5_pi": {str(y): r2(v) for y, v in sorted(e_annual.items())},
              "gistemp_2026_months_pi": {str(m): r2(v - base_g) for m, v in sorted(g_month26.items())},
              "era5_2026_months_pi": {str(m): r2(v) for m, v in sorted(e_month26_mean.items())}}
    data = {"study": 104, "built": date.today().isoformat(), "measures": measures, "november_2026_era5": nov26, "series": series}
    results = {"study": 104, "elements": n, "measures": table, "lines": {k: len(v) for k, v in lines.items()},
               "lines_ids": lines, "none_named": none_named, "obs_lenient": obs_lenient,
               "central_printed_r25": central_printed_r25, "central_from_2022": central_from_2022,
               "calls": len(calls), "calls_crossed": sum(c["call"] == "crossed" for c in calls),
               "calls_maybe": sum(c["call"] == "maybe" for c in calls), "calls_unnamed": sum(not c["elements"] for c in calls),
               "grounds": grounds, "state_only": state_only, "no_ground": no_ground, "what": what, "per_element": per_el,
               "predictions": preds}
    (HERE / "data104.json").write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    (HERE / "results104.json").write_text(json.dumps(results, indent=1, ensure_ascii=False) + "\n")
    # page numbers of the PDF files as fetched, from the word-for-word check (check_quotes104.py)
    where = {q["where"]: q["pages"] for q in json.loads((HERE / "quotes104.json").read_text())["quotes"]}
    calls_out = [dict(c, pages=where.get("call " + c["id"])) for c in codes["calls"]]
    els_out = [dict(e, threshold=dict(e["threshold"], pages=where.get(e["id"] + " threshold"))) for e in els]
    page = {"data": data, "results": results, "elements": els_out, "calls": calls_out, "rulings": codes["rulings"]}
    (HERE / "data104.js").write_text("// generated by build104.py from codes104.json, data104.json and results104.json; do not edit\n"
                                     "window.S104 = " + json.dumps(page, ensure_ascii=False) + ";\n")
    for m in table:
        print(m["measure"], m["value"], "past central:", len(m["past_central"]), m["past_central"], "inside range:", len(m["inside_range"]))
    print(json.dumps(preds, ensure_ascii=False))
    print("lines", {k: len(v) for k, v in lines.items()}, "none named", none_named, "Nov 2026", nov26)
    print("calls", len(calls), "grounds", grounds, "state only", state_only, "no ground", no_ground)


if __name__ == "__main__":
    main()
