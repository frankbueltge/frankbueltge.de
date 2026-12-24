#!/usr/bin/env python3
"""Reading 114: joins the repaired table, the reading on to 2064 and the Studio's yearly counts.

    python3 build114.py

Reads lean114.json, on114.json, results113.json (what check 113 had) and the Studio's counts below. Writes results114.json
and data114.js. Standard library only.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
read = lambda f: json.loads((HERE / f).read_text())

# At least one of the seven sounding on the Studio's made oceans, by the Atlantic's calendar: (sounding, still running), of
# 600 a kind. Copied on 24 December 2026 from studio/works/2026-12-24-cry-water/reference.json (worlds.held, worlds.set and
# thin, by year), made with the 2023 equation and that paper's own numbers; "thin" weakens by 24 to 39 % by 2100 and its swings stay as they are.
STUDIO = {"2024": {"still": [125, 600], "thin": [125, 600], "set": [161, 600]}, "2034": {"still": [117, 600], "thin": [116, 600], "set": [181, 564]},
          "2044": {"still": [125, 600], "thin": [125, 600], "set": [169, 471]}, "2054": {"still": [121, 600], "thin": [118, 600], "set": [81, 285]},
          "2064": {"still": [116, 600], "thin": [117, 600], "set": [22, 83]}}

# The dating method (date112.js) on the same oceans, asked by the Studio: how many of 600 it dates before 2100 (its file, "dates").
STUDIO_DATED = {"still": 83, "thin": 188, "set": 376}


def rule(kind, k):
    """The share of the oceans still running in which at least k of the seven tests sound."""
    n = kind["how_many_of_seven"]
    if not sum(n):
        return None
    return 100 * sum(n[k:]) / sum(n)


def main():
    lean, on, before = read("lean114.json"), read("on114.json"), read("results113.json")["courses"]
    rows = {r["year"]: r["kinds"] for r in on["readings"]}
    any_ = {y: {k: v["any_of_seven"]["share"] for k, v in r.items()} for y, r in rows.items()}
    late = lean["with_wind"]["kinds"]["tipping"]["as_published"]["as_late_as_the_ocean"]["share"]
    over = {y: round(a["thinning"] - a["steady"], 1) for y, a in any_.items()}
    odds = {}                                                  # a tipping, once the alarm has come, had slowing been as likely before
    for y, r in rows.items():
        if on["records"] - r["tipping"]["fallen_already"] >= 100:
            pairs = {f"at least {k}": (rule(r["tipping"], k), rule(r["slowing"], k)) for k in range(1, 8)}
            pairs.update({t: (a, b) for t, a, b in zip(on["tests"][:7], r["tipping"]["each"], r["slowing"]["each"])})
            odds[y] = {k: {"tipping": round(a, 1), "slowing": round(b, 1), "chance": round(100 * a / (a + b), 1) if a + b else None} for k, (a, b) in pairs.items()}
    ratio = any_[2054]["tipping"] / any_[2054]["slowing"]
    verdicts = {"P220": {"held": late < 20, "share": round(late, 1)}, "P221": {"held": max(over.values()) <= 5, "points_above_steady": over},
                "P222": {"held": ratio < 2, "tipping": round(any_[2054]["tipping"], 1), "slowing": round(any_[2054]["slowing"], 1), "ratio": round(ratio, 2),
                         "left": rows[2054]["tipping"]["any_of_seven"]["records"]}}
    had = {w: {"tipping_as_late": round(before[k]["made"]["as_published"]["tipping_2065"]["as_late_as_the_ocean"], 4),
               "straight_as_late": round(before[k]["made"]["as_published"]["straight_line"]["as_late_as_the_ocean"], 4),
               "told_apart_in_pairs": round(before[k]["made"]["as_published"]["told_apart_in_pairs"], 4),
               "told_apart_in_pairs_when_as_steep": round(before[k]["made"]["as_published"]["told_apart_in_pairs_when_as_steep"], 4)}
           for w, k in (("with_wind", "all"), ("without_wind", "without_wind"))}
    rules = {y: {k: {kind: None if rule(r[kind], k) is None else round(rule(r[kind], k), 1) for kind in r} for k in range(1, 8)} for y, r in rows.items()}
    R = {"reading": 114, "session": 314, "date": "2026-12-24", "lean": lean, "as_check_113_had_it": had, "on": on, "at_least_k_of_seven": rules, "tipping_after_the_alarm_if_as_likely_as_slowing_before": odds,
         "studio": {"source": "https://github.com/frankbueltge/studio/blob/main/works/2026-12-24-cry-water/reference.json", "sounding_of_running": STUDIO, "dated_before_2100_of_600": STUDIO_DATED}, "verdicts": verdicts}
    (HERE / "results114.json").write_text(json.dumps(R, indent=1) + "\n")
    page = {"lean": {w: {"kinds": {k: {"fallen": v["fallen_already"], **{h: [v[h]["as_late_as_the_ocean"]["share"], v[h]["before_2100"]["share"]] for h in ("as_published", "edge_at_6")}}
                                   for k, v in q["kinds"].items()}, "pairs": q["told_apart_in_pairs"]["as_published"]} for w, q in lean.items()},
            "had": had, "records": on["records"], "tests": on["tests"][:7],
            "readings": [{"year": r["year"], "kinds": {k: {"over": v["fallen_already"], "each": v["each"], "many": v["how_many_of_seven"]} for k, v in r["kinds"].items()},
                          "pairs": r["tipping_told_apart_in_pairs"]} for r in on["readings"]],
            "first": {k: v["share"] for k, v in on["first_alarm"].items()}, "fell": on["fell_by_march_2064"], "studio": STUDIO, "verdicts": verdicts}
    (HERE / "data114.js").write_text("/* Written by build114.py. */\nwindow.DATA114 = " + json.dumps(page) + ";\n")
    print(json.dumps({"verdicts": verdicts, "had": had, "rules": rules, "odds": odds, "fell": on["fell_by_march_2064"], "first": R["on"]["first_alarm"]}, indent=1))


if __name__ == "__main__":
    main()
