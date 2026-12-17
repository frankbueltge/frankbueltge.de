#!/usr/bin/env python3
"""Check 105: count from the reconciled codes (codes105.json) and write results105.json and data105.js.

Counts what CODEBOOK105.md, "Counted from the reconciled codes", names, and judges P193-P195 with the earlier
predictions of study 104 again. Run after reconcile105.py: python3 build105.py
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOL = 0.1 + 1e-9  # within 0.1°C counts as equal (codebook addendum, bounds); the margin absorbs float error
ORDER = ["REEF", "PFAT", "GrIS", "WAIS", "SPG", "GLCR", "WAM", "EASB", "AMAZ", "BORF", "AMOC", "EAIS"]
KINDS = ["obs", "paleo", "model", "assessment", "unstated"]


def load(name):
    return json.loads((HERE / name).read_text())


def bounds_class(vals, mn, mx):
    vals = sorted(set(vals))
    if len(vals) < 2:
        return {"whole": "too few", "low": vals[0] if vals else None, "high": vals[-1] if vals else None, "n": len(vals)}
    lo, hi = vals[0], vals[-1]
    lo_s = "coincide" if abs(mn - lo) <= TOL else ("wider" if mn < lo else "narrower")
    hi_s = "coincide" if abs(mx - hi) <= TOL else ("wider" if mx > hi else "narrower")
    sides = {lo_s, hi_s}
    if sides == {"coincide"}:
        whole = "coincide"
    elif sides == {"wider", "narrower"}:
        whole = "mixed"
    elif "wider" in sides:
        whole = "wider"
    else:
        whole = "narrower"
    return {"whole": whole, "low": lo, "high": hi, "min_side": lo_s, "max_side": hi_s, "n": len(vals)}


def way_values(lines, way, echo_mode):
    """Lines and values kept by one of the three ways (CODEBOOK105, counted item 2; R24 for the echo)."""
    kept, out = [], []
    for l in lines:
        if l["not_threshold"] or not l["values"]:
            continue
        vals = l["values"]
        why = None
        if way >= 2:
            if "assessment" in l["kinds"]:
                why = "assessment"
            elif l["echo"] == "yes":
                if echo_mode == "replace" and l["source_values"]:
                    vals = l["source_values"]
                else:
                    why = "echo"
        if why is None and way == 3 and l["sense"] != "defined":
            why = "sense: " + (l["sense"] or "none")
        kept.append({"id": l["id"], "kept": why is None, "why": why, "values": vals})
        if why is None:
            out += vals
    return out, kept


def main():
    c = load("codes105.json")
    c1 = load("codes104.json")
    s2 = load("codes104s2.json")
    r1 = load("results104.json")
    r2 = load("results104s2.json")
    ag = load("agree105.json")

    # ------------------------------------------------ part A: the twelve rows (main texts)
    rows_a = {e["id"]: e for e in c["part_a"]["elements"]}
    main_basis = {k: [i for i in ORDER if rows_a[i]["basis"][k] == "yes"] for k in ("obs", "paleo", "model", "expert")}
    none_named = [i for i in ORDER if not any(rows_a[i]["basis"][k] == "yes" for k in ("obs", "paleo", "model"))]

    # ------------------------------------------------ part B: the calls
    calls = c["part_b"]["calls"]
    crossing = [x for x in calls if x["call"] in ("crossed", "maybe")]
    twelve = set(ORDER)
    named = [x for x in crossing if set(x["elements"]) & twelve]
    unnamed = [x["id"] for x in crossing if not x["elements"]]
    sea_ice = [x["id"] for x in crossing if x["elements"] and not set(x["elements"]) & twelve]
    for x in crossing:  # Antarctic sea ice passages carry no element of the twelve
        pass
    grounds = {g: sum(1 for x in crossing if x["grounds"][g] == "yes") for g in ("range", "state", "ews", "model")}
    state_only = [x["id"] for x in crossing if x["grounds"]["state"] == "yes" and
                  all(x["grounds"][g] == "no" for g in ("range", "ews", "model"))]
    no_ground = [x["id"] for x in crossing if all(x["grounds"][g] == "no" for g in ("range", "state", "ews", "model"))]
    with_ews = [x["id"] for x in crossing if x["grounds"]["ews"] == "yes"]
    historical = [x["id"] for x in crossing if "historical" in x["what"]]
    per_el = {}
    for i in ORDER:
        cs = [x for x in calls if i in x["elements"]]
        per_el[i] = {"crossed": sum(1 for x in cs if x["call"] == "crossed"),
                     "maybe": sum(1 for x in cs if x["call"] == "maybe"),
                     "no": sum(1 for x in cs if x["call"] == "no"),
                     "calls": [x["id"] for x in cs]}
    calls_res = {
        "passages": len(calls), "crossing": len(crossing),
        "crossed": sum(1 for x in crossing if x["call"] == "crossed"),
        "maybe": sum(1 for x in crossing if x["call"] == "maybe"),
        "no": [x["id"] for x in calls if x["call"] == "no"],
        "unnamed": unnamed, "antarctic_sea_ice": sea_ice, "grounds": grounds, "state_only": state_only,
        "no_ground": no_ground, "with_ews": with_ews, "historical": historical,
        "added": [x["id"] for x in calls if x.get("added_in")],
        "changed": [x["id"] for x in calls if not x.get("added_in") and
                    any(q.get("first") != q.get("final") for q in x.get("check", []))],
        "per_element": per_el,
        "state1": {"crossing": r1["calls"], "crossed": r1["calls_crossed"], "maybe": r1["calls_maybe"],
                   "grounds": r1["grounds"], "with_ews": r1["predictions"]["P189"]["with_ews"]},
    }

    # ------------------------------------------------ part C: the supplement's lines
    s2rows = {r["id"]: r for r in r2["rows"]}
    s2els = {e["id"]: e for e in s2["elements"]}
    force = {e["id"]: e["threshold"] for e in c["part_a"]["elements"]}
    rows, all_est = [], []
    obs_lines = []
    horizon = {}
    rest_ties = {k: [] for k in KINDS}
    rest_sets = {k: [] for k in KINDS}
    ways = {}
    for e in sorted(c["part_c"]["elements"], key=lambda e: ORDER.index(e["id"])):
        eid = e["id"]
        lines = e["lines"]
        valid = [l for l in lines if not l["not_threshold"]]
        valued = [l for l in valid if l["values"]]
        est = {}
        for l in valued:
            for ref, key in l["count_keys"]:
                est.setdefault((ref, key), l["id"])
        est_reader = {(r, l["variant"]) for l in valued for r in l["refs"]}
        for (ref, key), lid in est.items():
            all_est.append({"element": eid, "ref": ref, "part": key, "line": lid,
                            "kinds": next(l["kinds"] for l in valued if l["id"] == lid)})
        am = s2els[eid]["am22"]
        w = {}
        for way in (1, 2, 3):
            for mode in ("replace", "drop"):
                if way == 1 and mode == "drop":
                    continue
                vals, kept = way_values(lines, way, mode)
                key = f"w{way}" if way == 1 else f"w{way}{'a' if mode == 'replace' else 'b'}"
                w[key] = dict(bounds_class(vals, am["min"], am["max"]), lines=kept)
        ways[eid] = w
        # what each threshold rests on, on the full source
        changes = {ch["bound"]: ch for ch in s2els[eid].get("in_force_changes", [])}
        ties_k, sets_k = set(), set()
        for l in valid:
            nums = set()
            for t in l["ties"]:
                nums |= {"central", "min", "max"} if t == "range" else ({t} if t in ("central", "min", "max") else set())
            nums -= set(changes)
            if nums:
                ties_k |= set(l["kinds"])
                if l["sets"] == "sets":
                    sets_k |= set(l["kinds"])
        for ch in changes.values():
            k = ch["kind"] if ch["kind"] in KINDS else None
            if k:
                ties_k.add(k)
                sets_k.add(k)
        for k in KINDS:
            if k in ties_k:
                rest_ties[k].append(eid)
            if k in sets_k:
                rest_sets[k].append(eid)
        # the observed lines
        for l in lines:
            if "obs" in l["kinds"]:
                obs_lines.append({"element": eid, "id": l["id"], "refs": l["refs"], "values": l["values"],
                                  "observes": l["observes"], "ties": l["ties"], "sets": l["sets"],
                                  "not_threshold": l["not_threshold"], "quote": l["quote"], "page": l["page"]})
        if "central" in changes and changes["central"]["kind"] == "obs":
            ch = changes["central"]
            obs_lines.append({"element": eid, "id": f"{eid}-{ch['doc']}", "refs": [ch["doc"]], "values": [ch["value"]],
                              "observes": "sign", "ties": ["central"], "sets": "sets", "not_threshold": False,
                              "quote": ch["quote"], "page": None, "doc": ch["doc"],
                              "note": "the later report's passage that replaced the 2022 central estimate"})
        hz = {"commitment": 0, "dated": 0, "none": 0}
        for l in valued:
            hz[l["horizon"] or "none"] += 1
        horizon[eid] = hz
        sr = s2rows[eid]
        rows.append({
            "id": eid, "name": next(x["name"] for x in c1["elements"] if x["id"] == eid),
            "in_force": {"central": force[eid]["central"], "min": force[eid]["min"], "max": force[eid]["max"]},
            "am22": am, "estimates": len(est), "estimates_reader_split": len(est_reader),
            "estimates_state2": sr["estimates"], "clauses_with_value": len(valued), "lines": len(lines),
            "state2": {"estimates": sr["estimates"], "low": sr["listed_low"], "high": sr["listed_high"],
                       "bounds": sr["bounds"]["whole"]},
            "ways": {k: {kk: vv for kk, vv in v.items() if kk != "lines"} for k, v in w.items()},
            "horizon": hz,
        })

    def tally(key):
        out = {}
        for r in rows:
            out[r["ways"][key]["whole"]] = out.get(r["ways"][key]["whole"], 0) + 1
        return out

    narrow = {k: [r["id"] for r in rows if r["ways"][k]["whole"] == "narrower"] for k in ("w1", "w2a", "w2b", "w3a", "w3b")}
    est_total = len(all_est)
    obs_est = sum(1 for v in all_est if "obs" in v["kinds"])
    observes = {}
    for o in obs_lines:
        observes[o["observes"] or "none"] = observes.get(o["observes"] or "none", 0) + 1
    obs_tie_els = sorted({o["element"] for o in obs_lines if not o["not_threshold"] and
                          set(o["ties"]) & {"central", "min", "max", "range"}}, key=ORDER.index)
    obs_set_els = sorted({o["element"] for o in obs_lines if not o["not_threshold"] and o["sets"] == "sets" and
                          set(o["ties"]) & {"central", "min", "max", "range"}}, key=ORDER.index)
    hz_tot = {k: sum(h[k] for h in horizon.values()) for k in ("commitment", "dated", "none")}

    # ------------------------------------------------ the boundary at 1.4°C
    meas = {m["measure"]: m for m in r1["measures"]}
    wr = meas["W_report"]
    on_floor = [i for i in ORDER if abs(force[i]["min"] - wr["value"]) < 1e-9]
    inside = sorted(wr["inside_range"], key=ORDER.index)
    boundary = {"measure": "W_report", "value": wr["value"], "on_floor": on_floor,
                "inside_with": len(inside), "inside_without": len([i for i in inside if i not in on_floor]),
                "inside": inside,
                "margins": {m: round(meas[m]["value"] - wr["value"], 2) for m in ("W_2025_G", "W_2025_E")}}

    # ------------------------------------------------ the predictions
    pa, pb, pc = ag["part_a"], ag["part_b"], ag["part_c"]
    p193 = {"claim": "pooled κ between the first and the blind second coding is at least 0.60",
            "kappa": ag["pooled"]["kappa"], "n": ag["pooled"]["n"], "agree": ag["pooled"]["agree"],
            "held": ag["pooled"]["kappa"] >= 0.60}
    p194 = {"claim": "the blind readers count 104 to 128 estimates (state 2: 116) and their bounds class equals state "
                     "2's for at least 10 of 12",
            "readers_total": pc["estimates_readers"], "first_total": pc["estimates_first"],
            "bounds_same": pc["bounds_same"], "count_in_band": 104 <= pc["estimates_readers"] <= 128,
            "classes_hold": pc["bounds_same"] >= 10, "reconciled_total": est_total}
    p194["held"] = p194["count_in_band"] and p194["classes_hold"]
    p195 = {"claim": "on the reconciled codes, with assessments and echoes left out and only lines dating the defined "
                     "change kept, the 2022 range is narrower for at least 7 of 12",
            "count_echo_replaced": len(narrow["w3a"]), "elements_echo_replaced": narrow["w3a"],
            "count_echo_dropped": len(narrow["w3b"]), "elements_echo_dropped": narrow["w3b"],
            "too_few": [r["id"] for r in rows if r["ways"]["w3a"]["whole"] == "too few"]}
    p195["held"] = len(narrow["w3a"]) >= 7 and len(narrow["w3b"]) >= 7

    coincide = [r["id"] for r in rows if r["ways"]["w1"]["whole"] == "coincide"]
    few = [r["id"] for r in rows if r["estimates"] <= 5]
    few_cl = [r["id"] for r in rows if r["clauses_with_value"] <= 5]
    earlier = {
        "P187": {"state1": True, "state2": False,
                 "check": {"ties": len(obs_tie_els), "ties_elements": obs_tie_els, "sets": len(obs_set_els),
                           "sets_elements": obs_set_els, "held": len(obs_tie_els) < 4}},
        "P188": {"state1": True, "check": {"held": r1["predictions"]["P188"]["held"],
                                           "note": "no threshold number this check corrected changes a position"}},
        "P189": {"state1": True, "check": {"with_ews": with_ews, "held": not with_ews}},
        "P190": {"state2": False, "check": {"count": len(coincide), "elements": coincide, "held": len(coincide) >= 9}},
        "P191": {"state2": False, "check": {"count": len(few), "elements": few, "count_by_clauses": len(few_cl),
                                            "elements_by_clauses": few_cl, "held": len(few) >= 4}},
        "P192": {"state2": True, "check": {"obs": obs_est, "total": est_total, "share": round(obs_est / est_total, 3),
                                           "held": obs_est / est_total < 0.1}},
    }

    res = {
        "study": 104, "check": 105, "session": 305, "date": "2026-12-17", "elements": len(rows),
        "agreement": {
            "pooled": ag["pooled"],
            "part_a": {"numbers": pa["numbers"], "basis": pa["basis"], "diffs": pa["diffs"]},
            "part_b": {"first_found": len(pb["matched"]), "first_calls": pb["first_calls"],
                       "reader_calls": pb["reader_calls"], "call": pb["call"], "grounds": pb["grounds"],
                       "first_unmatched": pb["first_unmatched"], "reader_unmatched": pb["reader_unmatched"]},
            "part_c": {"lines_matched": pc["lines_matched"], "kind": pc["kind"], "bounds_same": pc["bounds_same"],
                       "estimates_first": pc["estimates_first"], "estimates_readers": pc["estimates_readers"],
                       "sense_vs_atelier": pc["sense_vs_atelier"], "commitment_vs_atelier": pc["commitment_vs_atelier"]},
        },
        "twelve": {"changes": c["part_a"]["changes"], "main_basis": main_basis, "none_named": none_named,
                   "state1_basis": r1["lines_ids"], "state1_none_named": r1["none_named"]},
        "calls": calls_res,
        "estimates": {"reconciled": est_total, "state2": r2["estimates_total"], "readers": pc["estimates_readers"],
                      "clauses_with_value": sum(r["clauses_with_value"] for r in rows),
                      "state2_clauses": r2["clauses_with_value_total"], "obs": obs_est},
        "bounds": {"w1": tally("w1"), "w2a": tally("w2a"), "w2b": tally("w2b"), "w3a": tally("w3a"), "w3b": tally("w3b"),
                   "narrower": narrow, "state2": r2["bounds_classes"]},
        "rests_on": {"ties": rest_ties, "sets": rest_sets},
        "observed": {"lines": obs_lines, "observes": observes, "tie_elements": obs_tie_els,
                     "set_elements": obs_set_els},
        "horizon": {"by_element": horizon, "total": hz_tot},
        "boundary": boundary,
        "predictions": {"P193": p193, "P194": p194, "P195": p195},
        "earlier": earlier,
        "rows": rows,
    }
    (HERE / "results105.json").write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n")
    page = {"R": res, "ways": ways,
            "lines": {e["id"]: [{k: l[k] for k in ("id", "first", "quote", "page", "refs", "values", "kinds", "sense",
                                                   "echo", "source_values", "observes", "horizon", "ties", "sets",
                                                   "not_threshold", "check")} for l in e["lines"]]
                      for e in c["part_c"]["elements"]},
            "calls": [{k: x.get(k) for k in ("id", "doc", "pages", "elements", "call", "what", "quote", "grounds",
                                             "added_in", "reader", "check")} for x in calls],
            "rulings": c["rulings"],
            "def": {e["id"]: (e.get("definition") or {}).get("quote", "") for e in c["part_c"]["elements"]}}
    (HERE / "data105.js").write_text("window.D105 = " + json.dumps(page, ensure_ascii=False) + ";\n")
    print(json.dumps({"estimates": res["estimates"], "bounds": res["bounds"]["narrower"], "calls": {
        k: calls_res[k] for k in ("crossing", "crossed", "maybe", "no", "grounds", "with_ews")},
        "rests_on_ties": {k: len(v) for k, v in rest_ties.items()}, "rests_on_sets": {k: len(v) for k, v in rest_sets.items()},
        "observes": observes, "horizon": hz_tot, "P": {k: v["held"] for k, v in res["predictions"].items()},
        "earlier": {k: v["check"]["held"] for k, v in earlier.items()}}, ensure_ascii=False, indent=0))


if __name__ == "__main__":
    main()
