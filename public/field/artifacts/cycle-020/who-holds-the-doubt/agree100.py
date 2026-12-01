"""Check 100 (session 298): agreement between the first codes of studies 98 and 99 and the blind second codes.

Reads the first codes (codes98.json, scope99.json), the three blind readers' files (blind100-R1.json, blind100-R2.json,
blind100-R3.json) and, for part B, the conductor's codes of the eleven conditions (evidence100-conductor.json) and the
third reader's. Writes agree100.json. Standard library only. Cohen's kappa is computed on the cells both coded, values
compared as coded (CODEBOOK100.md): doubt marks set aside, `residual` and `list_set_by` read as "—" where the trigger is
open, a clock's start "not said" read as "none".
"""
import json
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
IDS = ["AV-EU", "AV-US", "MED-EU", "MED-US", "NUC-US", "NUC-FR", "FIN-EU", "FIN-US", "EU4", "COP3", "CA4", "CA5"]
VARS = ["trigger", "residual", "list_set_by", "say_before", "doubt_rule", "clock_start", "sanction", "public",
        "asked_visible", "scope"]
READERS = ["blind100-R1.json", "blind100-R2.json", "blind100-R3.json"]


def kappa(pairs):
    n = len(pairs)
    if n == 0:
        return {"n": 0, "agree": 0, "raw": None, "kappa": None}
    agree = sum(1 for a, b in pairs if a == b)
    po = agree / n
    ca, cb = Counter(a for a, _ in pairs), Counter(b for _, b in pairs)
    pe = sum(ca[k] * cb[k] for k in set(ca) | set(cb)) / (n * n)
    k = None if pe == 1 else (po - pe) / (1 - pe)
    return {"n": n, "agree": agree, "raw": round(po, 3), "kappa": None if k is None else round(k, 3), "kappa_exact": k}


def norm(var, v, trigger):
    v = (v or "").strip().lower() if isinstance(v, str) else v
    if var in ("residual", "list_set_by") and trigger == "open":
        return "—"
    if var == "clock_start":
        return {"not said": "none", "": "none", None: "none"}.get(v, v)
    if var == "sanction" and v in ("none", "none found"):
        return "none found"
    return v


def first_codes():
    c98 = {r["id"]: r for r in json.loads((HERE / "codes98.json").read_text())["rows"]}
    s99 = {r["id"]: r for r in json.loads((HERE / "scope99.json").read_text())["rows"]}
    out = {}
    for i in IDS:
        c = c98[i]["codes"]
        t = c["trigger"]["v"]
        row = {v: norm(v, c[v]["v"], t) for v in VARS if v in c}
        row["clock_start"] = norm("clock_start", c["clock"].get("start"), t)
        row["scope"] = s99[i]["scope"]
        row["hours"] = c["clock"].get("hours")
        row["doubt_on"] = c["doubt_rule"].get("doubt_on")
        out[i] = row
    return out


def blind_codes():
    out, extra = {}, {}
    for f in READERS:
        d = json.loads((HERE / f).read_text())
        for r in d["duties"]:
            c = r["codes"]
            t = (c["trigger"]["v"] or "").lower()
            row = {v: norm(v, c[v]["v"], t) for v in VARS if v in c and v != "clock_start"}
            row["clock_start"] = norm("clock_start", c["clock"].get("start"), t)
            row["hours"] = c["clock"].get("hours")
            row["doubt_on"] = c["doubt_rule"].get("doubt_on")
            out[r["id"]] = row
            extra[r["id"]] = {"research": c["research"]["v"], "file_before": c["file_before"]["v"],
                              "opened_by": c["file_before"].get("opened_by"), "reader": d["reader"]}
    return out, extra


def main():
    first, (blind, extra) = first_codes(), blind_codes()
    assert set(blind) == set(IDS), sorted(set(IDS) ^ set(blind))
    pooled, per, diffs, hours = [], {v: [] for v in VARS}, [], []
    for i in IDS:
        for v in VARS:
            a, b = first[i][v], blind[i][v]
            pooled.append((a, b))
            per[v].append((a, b))
            if a != b:
                diffs.append({"id": i, "var": v, "first": a, "blind": b, "reader": extra[i]["reader"]})
        ha, hb = first[i]["hours"], blind[i]["hours"]
        same = (ha is None and hb is None) or (ha is not None and hb is not None and float(ha) == float(hb))
        hours.append({"id": i, "first": ha, "blind": hb, "same": same})
        if first[i]["doubt_rule"] == "yes" and blind[i]["doubt_rule"] == "yes" and first[i]["doubt_on"] != blind[i]["doubt_on"]:
            diffs.append({"id": i, "var": "doubt_on", "first": first[i]["doubt_on"], "blind": blind[i]["doubt_on"],
                          "reader": extra[i]["reader"]})
    domain = [i for i in IDS[:8]]
    pooled_dom = [(first[i][v], blind[i][v]) for i in domain for v in VARS]
    pooled_ai = [(first[i][v], blind[i][v]) for i in IDS[8:] for v in VARS]
    # part B
    cond = {e["id"]: e["v"] for e in json.loads((HERE / "evidence100-conductor.json").read_text())["evidence"]}
    r3 = {e["id"]: e["v"] for e in json.loads((HERE / "blind100-R3.json").read_text())["evidence"]}
    assert set(cond) == set(r3), sorted(set(cond) ^ set(r3))
    ev_pairs = [(cond[k], r3[k]) for k in sorted(cond)]
    ev_diffs = [{"id": k, "conductor": cond[k], "reader": r3[k]} for k in sorted(cond) if cond[k] != r3[k]]
    res = {
        "what": "Check 100, agreement (session 298): first codes of studies 98 and 99 against the blind second codes of "
                "three readers, 12 duties x 10 variables; and the conductor against the third reader on the eleven "
                "conditions of part B.",
        "pooled": kappa(pooled), "domain": kappa(pooled_dom), "ai": kappa(pooled_ai),
        "per_var": {v: kappa(per[v]) for v in VARS},
        "hours_same": sum(h["same"] for h in hours), "hours_n": len(hours), "hours": hours,
        "diffs": diffs, "evidence": kappa(ev_pairs), "evidence_diffs": ev_diffs,
        "new_cells": extra,
    }
    (HERE / "agree100.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    p = res["pooled"]
    print("pooled", p["agree"], "of", p["n"], "raw", p["raw"], "kappa", p["kappa"])
    print("domain", res["domain"]["kappa"], "ai", res["ai"]["kappa"])
    for v in VARS:
        k = res["per_var"][v]
        print(" ", v, k["agree"], "of", k["n"], "kappa", k["kappa"])
    print("hours same", res["hours_same"], "of", res["hours_n"])
    print("evidence", res["evidence"]["agree"], "of", res["evidence"]["n"], "kappa", res["evidence"]["kappa"])
    for d in diffs:
        print("  DIFF", d)
    for d in ev_diffs:
        print("  EV", d)


if __name__ == "__main__":
    main()
