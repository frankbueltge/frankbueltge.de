"""Study 104, state 2 -- the estimates behind each threshold, what sets each bound, and the counts P190-P192 name.

Reads codes104s2.json (the supplement's lines), codes104.json and results104.json (state 1: the thresholds in force and
the warming readings). Needs no download. Writes results104s2.json and data104s2.js (the same for the page).
Usage: python3 build104s2.py
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOL = 0.1 + 1e-9


def bounds_class(lo, hi, mn, mx):
    """AM22's printed min/max against the lowest and highest listed value."""
    lo_s = "coincide" if abs(mn - lo) <= TOL else ("wider" if mn < lo else "narrower")
    hi_s = "coincide" if abs(mx - hi) <= TOL else ("wider" if mx > hi else "narrower")
    sides = {lo_s, hi_s}
    if sides == {"coincide"}:
        whole = "coincide"
    elif "wider" in sides and "narrower" in sides:
        whole = "mixed"
    elif "wider" in sides:
        whole = "wider"
    else:
        whole = "narrower"
    return {"min_side": lo_s, "max_side": hi_s, "whole": whole}


def main():
    s2 = json.loads((HERE / "codes104s2.json").read_text())
    c1 = json.loads((HERE / "codes104.json").read_text())
    r1 = json.loads((HERE / "results104.json").read_text())
    force = {e["id"]: e for e in c1["elements"]}
    rows, all_est = [], []
    for e in s2["elements"]:
        eid = e["id"]
        t = force[eid]["threshold"]
        lines = [l for l in e["lines"] if not l.get("not_threshold")]
        est = {}
        clauses = 0
        vals = []
        for l in lines:
            if not l.get("values"):
                continue
            clauses += 1
            vals += l["values"]
            for r in l["refs"]:
                key = (r, l.get("variant", ""))
                if key not in est:
                    est[key] = {"ref": r, "variant": l.get("variant", ""), "kind": l["kind"],
                                "title_kind": l.get("title_kind", l["kind"]), "line": l["id"]}
        for v in est.values():
            all_est.append(dict(v, element=eid))
        lo, hi = min(vals), max(vals)
        am = e["am22"]
        b = bounds_class(lo, hi, am["min"], am["max"])
        b2 = None
        if e.get("s2_printed"):
            p = e["s2_printed"]
            b2 = bounds_class(lo, hi, p["min"], p["max"])
        # what places each number in force
        replaced = {}
        for ch in e.get("in_force_changes", []):
            for part in ch["bound"].split("+"):
                replaced[part] = ch
        places = {}
        for part in ("central", "min", "max"):
            if part in replaced:
                ch = replaced[part]
                places[part] = {"from": ch["doc"], "kinds": [ch["kind"]], "lines": [], "replaced": True}
                continue
            ks, ids = [], []
            for l in e["lines"]:
                if l.get("not_threshold"):
                    continue
                pl = l["places"].split("+")
                if part in pl or "range" in pl:
                    ids.append(l["id"])
                    for k in l["kind"].split("+"):
                        if k not in ks:
                            ks.append(k)
            places[part] = {"from": "AM22-SM", "kinds": ks, "lines": ids, "replaced": False}
        obs_places = [p for p in ("central", "min", "max") if "obs" in places[p]["kinds"]]
        ews_lines = [l["id"] for l in e["lines"] if l.get("ews")]
        kinds = {}
        for v in est.values():
            kinds[v["kind"]] = kinds.get(v["kind"], 0) + 1
        rows.append({
            "id": eid, "name": force[eid]["name"],
            "in_force": {"central": t["central"], "min": t["min"], "max": t["max"]},
            "am22": am, "s2_printed": e.get("s2_printed"),
            "estimates": len(est), "clauses_with_value": clauses, "lines": len(e["lines"]),
            "lines_without_value": sum(1 for l in lines if not l.get("values")),
            "estimate_kinds": kinds,
            "listed_low": lo, "listed_high": hi,
            "bounds": b, "bounds_s2_printed": b2,
            "places": places, "obs_places": obs_places, "ews_lines": ews_lines,
            "estimate_refs": sorted({v["ref"] + (" (" + v["variant"] + ")" if v["variant"] else "") for v in est.values()},
                                    key=lambda x: (int(x.split()[0]), x)),
        })
    n = len(rows)
    tot = len(all_est)
    obs_words = sum(1 for v in all_est if v["kind"] == "obs")
    obs_title = sum(1 for v in all_est if v["title_kind"] == "obs")
    obs_any = sum(1 for v in all_est if "obs" in v["kind"].split("+") or v["title_kind"] == "obs")
    coincide = [r["id"] for r in rows if r["bounds"]["whole"] == "coincide"]
    coincide_s2 = [r["id"] for r in rows if (r["bounds_s2_printed"] or r["bounds"])["whole"] == "coincide"]
    few = [r["id"] for r in rows if r["estimates"] <= 5]
    few_clauses = [r["id"] for r in rows if r["clauses_with_value"] <= 5]
    obs_in_force = [r["id"] for r in rows if r["obs_places"]]
    obs_central = [r["id"] for r in rows if "central" in r["obs_places"]]
    obs_floor_only = [r["id"] for r in rows if r["obs_places"] == ["min"]]
    # warming readings of state 1 against the floors an observation places
    meas = {m["measure"]: m for m in r1["measures"]}
    w_report = meas["W_report"]["value"]
    inside_report = sorted(meas["W_report"]["inside_range"])
    floor_obs_inside = sorted(i for i in inside_report if i in obs_in_force and "min" in
                              next(r for r in rows if r["id"] == i)["obs_places"])
    by_class = {}
    for r in rows:
        by_class[r["bounds"]["whole"]] = by_class.get(r["bounds"]["whole"], 0) + 1
    kinds_total = {}
    for v in all_est:
        kinds_total[v["kind"]] = kinds_total.get(v["kind"], 0) + 1
    res = {
        "study": 104, "state": 2, "elements": n,
        "kinds_total": kinds_total,
        "estimates_total": tot, "clauses_with_value_total": sum(r["clauses_with_value"] for r in rows),
        "lines_total": sum(r["lines"] for r in rows),
        "bounds_classes": by_class,
        "predictions": {
            "P190": {"claim": "AM22's minimum and maximum coincide (within 0.1°C) with the lowest and highest listed value for at least 9 of 12 elements",
                     "count": len(coincide), "elements": coincide, "count_with_s2_printing": len(coincide_s2),
                     "held": len(coincide) >= 9},
            "P191": {"claim": "at least 4 of 12 elements rest on 5 or fewer distinct published estimates",
                     "count": len(few), "elements": few, "count_by_clauses": len(few_clauses), "elements_by_clauses": few_clauses,
                     "held": len(few) >= 4},
            "P192": {"claim": "fewer than one in ten listed estimates derive from an observed record of the element",
                     "obs_by_clause_words": obs_words, "obs_by_title": obs_title, "obs_by_either": obs_any, "total": tot,
                     "share_by_clause_words": round(obs_words / tot, 3), "share_by_either": round(obs_any / tot, 3),
                     "held": obs_any / tot < 0.1},
            "P187_recoded": {"claim": "fewer than a third of the elements have an observed record among the lines that place the threshold in force (P187 of state 1, re-coded on the supplement, R16)",
                             "state1_count": sum(1 for e in c1["elements"] if e["basis"]["obs"] == "yes"),
                             "count": len(obs_in_force), "elements": obs_in_force,
                             "held_state1": True, "held": len(obs_in_force) < n / 3},
        },
        "obs": {"in_force": obs_in_force, "central": obs_central, "floor_only": obs_floor_only,
                "inside_range_at_report": inside_report, "floor_by_obs_inside_at_report": floor_obs_inside,
                "w_report": w_report,
                "ews": {r["id"]: r["ews_lines"] for r in rows if r["ews_lines"]}},
        "rows": rows,
    }
    (HERE / "results104s2.json").write_text(json.dumps(res, indent=1, ensure_ascii=False) + "\n")
    (HERE / "data104s2.js").write_text("window.S2 = " + json.dumps({"results": res, "codes": s2}, ensure_ascii=False) + ";\n")
    p = res["predictions"]
    print(f"estimates {tot}, clauses {res['clauses_with_value_total']}, classes {by_class}")
    print("P190", p["P190"]["count"], p["P190"]["elements"], "held" if p["P190"]["held"] else "FAILED")
    print("P191", p["P191"]["count"], p["P191"]["elements"], "by clauses", p["P191"]["count_by_clauses"], "held" if p["P191"]["held"] else "FAILED")
    print("P192", p["P192"]["obs_by_clause_words"], p["P192"]["obs_by_either"], "/", tot, "held" if p["P192"]["held"] else "FAILED")
    print("P187 re-coded", p["P187_recoded"]["count"], p["P187_recoded"]["elements"], "held" if p["P187_recoded"]["held"] else "FAILED")
    print("obs central", obs_central, "floor only", obs_floor_only, "inside at report", inside_report, "floor by obs inside", floor_obs_inside)
    for r in rows:
        print(f"{r['id']:5} est {r['estimates']:2} cl {r['clauses_with_value']:2} listed {r['listed_low']}-{r['listed_high']} am22 {r['am22']['min']}-{r['am22']['max']} {r['bounds']['whole']:9} {r['bounds']['min_side']}/{r['bounds']['max_side']} obs {r['obs_places']} kinds {r['estimate_kinds']}")


if __name__ == "__main__":
    main()
