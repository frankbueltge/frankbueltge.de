#!/usr/bin/env python3
"""Check 113: joins the two readings, the second calculation and the corrected list.

    python3 build113.py

Reads dates112.json (first codes), blind113-A/B/C.json (second codes, the blind search), codes113.json (the rulings and the
nine additions), second113.json, rates113.json, calm113.json, winters113.json, courses113.json, results111/112.json.
Writes dates113.json (the list the page shows), results113.json and data113.js.
"""
import json
from pathlib import Path

import found113

HERE = Path(__file__).resolve().parent
read = lambda f: json.loads((HERE / f).read_text())


def kappa(a, b):
    n = len(a)
    po = sum(x == y for x, y in zip(a, b)) / n
    pe = sum((sum(x == v for x in a) / n) * (sum(y == v for y in b) / n) for v in (True, False))
    return {"same": round(po * n), "of": n, "first": sum(a), "second": sum(b), "kappa": None if pe == 1 else round((po - pe) / (1 - pe), 2)}


def named(field):
    c = field.get("code", "") if isinstance(field, dict) else str(field or "")
    return not str(c).strip().lower().startswith("no")


def main():
    first, codes = read("dates112.json"), read("codes113.json")
    second = {r["id"]: r for f in "AB" for r in read(f"blind113-{f}.json")["statements"]}
    S = first["statements"]
    ids = [s["id"] for s in S]
    assert set(ids) == set(second) == set(codes["statements"])
    agree = {
        "years": {"same": sum(codes["statements"][i]["years_agree"] for i in ids), "of": len(ids),
                  "differing": [i for i in ids if not codes["statements"][i]["years_agree"]]},
        "line": kappa([bool(s["line"]) for s in S], [named(second[i]["line"]) for i in ids]),
        "judge": kappa([bool(s["judge"]) for s in S], [named(second[i]["judge"]) for i in ids]),
        "direct_part": kappa([False] * len(ids), [second[i]["direct_part"]["code"] != "no" for i in ids]),
        "stop_named_by_the_second_reader": sum(named(second[i]["stop"]) for i in ids),
        "judges_among_the_scientific_statements": sum(named(second[s["id"]]["judge"]) for s in S if s["basis"] != "question"),
        "read_from_the_direct_record_by_the_second_reader": [i for i in ids if str(second[i]["read_from"]["code"]).startswith("direct")]}

    # the list the page shows: the first codes, what the rulings changed, and the additions
    out = []
    for s in S:
        r = codes["statements"][s["id"]]
        out.append({**s, **{k: r[k] for k in ("event", "line", "note", "term") if k in r}})
    out += [{**a, "found_by_the_check": True} for a in codes["added"]]
    science = [s for s in out if s["basis"] != "question"]
    dated = [s for s in science if any({"from", "around"} & set(m) for m in s["marks"])]
    n1, m = len(ids), sum(1 for i in ids if i not in ("MO26", "BO26", "ME26"))     # the blind search did not return these three
    n2 = m + len(codes["added"])
    sums = {"statements": len(out), "science": len(science), "science_naming_years": len(dated), "science_only_saying_not_before": len(science) - len(dated),
            "read_from_the_direct_record": [s["id"] for s in science if s["basis"] == "direct"], "name_a_line": [s["id"] for s in out if s["line"]],
            "science_naming_a_judge": sum(bool(s["judge"]) for s in science), "added": [a["id"] for a in codes["added"]],
            "events": {e: [s["id"] for s in out if s["event"] == e] for e in ("tipping", "onset", "state", "forcing", "none")},
            "line_among_the_twenty": {"first": agree["line"]["first"], "ruled": sum(bool(s["line"]) for s in out if s["id"] in ids)},
            "search": {"first_list": n1, "blind_search": n2, "on_both": m, "chapman": round((n1 + 1) * (n2 + 1) / (m + 1) - 1, 1)}}
    (HERE / "dates113.json").write_text(json.dumps(
        {"$note": "Check 113: dates112.json after a second, blind reading and a blind search; written by build113.py. What changed and why: codes113.json. "
                  "Two searches found it; it is a floor, not the whole.",
         "read_on": codes["read_on"], "fields": {**first["fields"], "event": codes["fields"]["event"], "basis": first["fields"]["basis"] + "; direct: the measured transport itself",
                                                 "found_by_the_check": "added by the blind search of check 113"},
         "statements": out, "left_out": [r for r in first["left_out"] if "1761461" not in r["who"]] + codes["left_out"]}, ensure_ascii=False, indent=1) + "\n")

    sec, rates, calm, win, course = (read(f + "113.json") for f in ("second", "rates", "calm", "winters", "courses"))
    r1, r2 = read("results111.json"), read("results112.json")
    names = {"B14 var": "B14 variance", "B14 ac1": "B14 autocorrelation", "B23 var": "B23 variance", "B23 ac1": "B23 autocorrelation",
             "B23 rate": "B23 restoring rate", "DD23 var": "DD23 variance", "DD23 ac1": "DD23 autocorrelation"}
    tests = {b: {"first_with": r1["ocean_tests"][b]["sounds"], "first_without": calm["tests"][b]["sounds"], "second_with": sec["series"]["all"]["tests"][a]["sounds"],
                 "second_without": sec["series"]["without_wind"]["tests"][a]["sounds"],
                 "p_with": [r1["ocean_tests"][b].get("p"), sec["series"]["all"]["tests"][a]["p"]], "p_without": [calm["tests"][b].get("p"), sec["series"]["without_wind"]["tests"][a]["p"]]}
             for a, b in names.items()}
    sweep = {s["k0"]: s for s in calm["sweep"]}
    top = max(calm["sweep"], key=lambda s: s["gain"])
    dates = {"june_2011": {"with": [r2["ocean"]["registered"]["year"], sec["series"]["all"]["date_june_2011"]["year"]],
                           "without": [sweep[86]["year"], sec["series"]["without_wind"]["date_june_2011"]["year"]], "gain_without": sweep[86]["gain"]},
             "best_beginning": {"with": [r2["beginning_chosen_freely"]["ocean"]["year"], sec["series"]["all"]["best_beginning"]["year"]],
                                "without": [top["year"], sec["series"]["without_wind"]["best_beginning"]["year"]], "month_without": top["k0"]},
             "edge_at_6_sv": {"with": r2["edge"]["lines"]["6 Sv"], "without": calm["edge"]["6 Sv"]},
             "earliest_without_the_wind_any_beginning": min(s["year"] or 9e9 for s in calm["sweep"])}
    sounding = [k for k, v in tests.items() if any(v[q] for q in ("first_with", "first_without", "second_with", "second_without"))]
    verdicts = {"P217": {"held": agree["years"]["same"] >= 18 and agree["direct_part"]["second"] == 0 and agree["judges_among_the_scientific_statements"] == 0,
                         "years": agree["years"]["same"], "partly_direct": agree["direct_part"]["second"], "judges": agree["judges_among_the_scientific_statements"]},
                "P218": {"held": not sums["read_from_the_direct_record"], "found": sums["read_from_the_direct_record"]},
                "P219": {"held": not any(v["first_without"] or v["second_without"] for v in tests.values()), "sounding": sounding}}
    passages = [q for _, _, q in found113.wanted(read("sources113.json"))] + [q["q"] for s in S for q in s["quotes"]]
    passages += [q for d in read("sources112.json")["documents"].values() for q in d.get("passages", [])]
    R = {"check": 113, "session": 313, "date": "2026-12-24", "agreement": agree, "list": sums, "passages_looked_up": len({found113.plain(q) for q in passages}), "tests": tests, "dates": dates,
         "winters": win, "rates": rates, "courses": {k: {**{a: b for a, b in v["courses"].items() if a != "tipping"}, "slope": v["slope"], "made": v["made"],
                                                      "tipping": {e: {a: b for a, b in t.items() if a != "years"} for e, t in v["courses"]["tipping"].items()}}
                                                  for k, v in course.items()}, "verdicts": verdicts}
    (HERE / "results113.json").write_text(json.dumps(R, ensure_ascii=False, indent=1) + "\n")
    page = {**{k: R[k] for k in ("agreement", "list", "passages_looked_up", "dates", "winters", "courses", "verdicts")},
            "rates": {**{k: rates[k] for k in ("records", "push", "the_ocean_s_own_fall")}, "worlds": rates["worlds"]},
            "statements": [{k: v for k, v in s.items() if k != "atelier_id"} for s in out],
            "calm": {k: calm[k] for k in ("wind_mean", "moc", "anomaly", "mended", "tests")}}
    (HERE / "data113.js").write_text("/* Written by build113.py. */\nwindow.DATA113 = " + json.dumps(page, ensure_ascii=False) + ";\n")
    print(json.dumps({k: R[k] for k in ("agreement", "list", "passages_looked_up", "dates", "verdicts")}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
