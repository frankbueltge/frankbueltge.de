"""Check 100 (session 298): the reconciled codes, the model of study 99 run again, predictions P176-P178, and the
figures of state 3 (CODEBOOK100.md).

Reads the first codes (codes98.json, scope99.json), the blind readers (blind100-R1/R2/R3.json), the agreement
(agree100.json), the conductor's rulings on every disagreement (recon100.json), the conductor's and the reader's codes
of the eleven conditions (evidence100-conductor.json, blind100-R3.json), the Atelier's doubt.json at its pinned commit
(checked against the hash recorded in results99.json), the NRC measures of study 99 (results99.json) and the second
reading of the retractions (nrc100.json). Writes codes100.json, results100.json and data100.js. Standard library only.
"""
import datetime as dt, hashlib, json, math, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
J = lambda f: json.loads((HERE / f).read_text(encoding="utf-8"))
DOM = ["AV-EU", "AV-US", "MED-EU", "MED-US", "NUC-US", "NUC-FR", "FIN-EU", "FIN-US"]
AI = ["EU4", "COP3", "CA4", "CA5"]
IDS = DOM + AI
DOMAIN_OF = {"AV": "aviation", "MED": "medicines", "NUC": "nuclear power", "FIN": "finance"}
HARM = dt.date(2026, 7, 8)
TERM = {"serious": "kind", "catastrophic": "kind", "deceive": "kind", "evaluation": "kind", "suspect": "cause",
        "scope_eu": "scope", "frontier": "scope"}
EXCLUSION = {"evaluation"}  # the one term that names an exclusion: silent leaves it unengaged (ruling 3 of the check)
VARS = ["trigger", "residual", "list_set_by", "say_before", "doubt_rule", "clock", "sanction", "public",
        "asked_visible"]


def first_codes():
    c98 = {r["id"]: r for r in J("codes98.json")["rows"]}
    s99 = {r["id"]: r for r in J("scope99.json")["rows"]}
    out = {}
    for i in IDS:
        c = c98[i]["codes"]
        out[i] = {"trigger": c["trigger"]["v"], "residual": c["residual"]["v"], "list_set_by": c["list_set_by"]["v"],
                  "say_before": c["say_before"]["v"], "doubt_rule": c["doubt_rule"]["v"],
                  "doubt_on": c["doubt_rule"].get("doubt_on"), "form": c["doubt_rule"].get("form"),
                  "clock": c["clock"]["v"], "hours": c["clock"].get("hours"),
                  "clock_start": {"not said": "none"}.get(c["clock"].get("start"), c["clock"].get("start")),
                  "sanction": c["sanction"]["v"], "public": c["public"]["v"], "asked_visible": c["asked_visible"]["v"],
                  "scope": s99[i]["scope"], "duty": c98[i]["duty"], "receiver": c98[i]["receiver"],
                  "reporter": c98[i]["reporter"]}
    return out


def blind():
    rows, texts = {}, {}
    for f in ("blind100-R1.json", "blind100-R2.json", "blind100-R3.json"):
        d = J(f)
        for t in d["texts"]:
            texts[(d["reader"], t["key"])] = t
        for r in d["duties"]:
            r["reader"] = d["reader"]
            rows[r["id"]] = r
    return rows, texts


def doubt_json():
    url = J("results99.json")["doubt_json"]
    raw = urllib.request.urlopen(url["url"], timeout=60).read()
    assert hashlib.sha256(raw).hexdigest() == url["sha256"], "doubt.json changed at its pinned address"
    return json.loads(raw.decode("utf-8")), url


def model(duty, reading, A, ev, research_duty=None):
    """The six cells under one duty's way of holding a doubt (CODEBOOK99 part B as changed by CODEBOOK100 part C).
    duty: dict with doubt_rule, doubt_on, hours, clock_start, scope, research, public. reading: texts|domain|research."""
    conds = {c["id"]: c for c in A["conditions"]}
    cells = [c for c in A["cells"] if c["code"] == "in doubt"]
    d = duty
    if reading == "research":
        if not research_duty or research_duty.get("v") == "none found":
            return None
        d = research_duty
    on = d["doubt_on"] if d["doubt_rule"] == "yes" else None
    out = []
    for cell in cells:
        settled, open_, unmet = [], [], []
        for k in cell["conditions"]:
            c = conds[k]
            cl = TERM[c["term"]]
            if cl == "scope":
                if reading == "texts":
                    open_.append((k, "left to the maker"))
                elif reading == "domain":
                    if d["scope"] in ("public act", "role") and d["research"] == "yes":
                        settled.append((k, "inside by the domain's act, research stage included"))
                    elif d["scope"] in ("public act", "role"):
                        open_.append((k, "the domain's act does not reach the research stage"))
                    else:
                        open_.append((k, "left to the reporter's own count"))
                else:
                    if d["scope"] in ("public act", "role"):
                        settled.append((k, "inside by the research permit"))
                    else:
                        open_.append((k, "left to the reporter's own count"))
                continue
            e = ev[k]
            if e == "silent":
                if c["term"] in EXCLUSION:
                    settled.append((k, "nothing in the word engages the exclusion"))
                else:
                    unmet.append((k, "nothing in the word bears on it"))
                continue
            if cl == "kind" and on == "reportability":
                settled.append((k, "a doubt rule on reportability"))
            elif cl == "cause" and on in ("reportability", "cause"):
                settled.append((k, "a doubt rule on " + on))
            else:
                open_.append((k, "the reporter alone"))
        owed = not open_ and not unmet
        w = A["words"][cell["word"]]
        wd = dt.date.fromisoformat(w["date"])
        due = None
        if owed and d["clock_start"] != "determination" and d["hours"] is not None:
            due = wd + dt.timedelta(days=math.ceil(float(d["hours"]) / 24))
        out.append({"cell": cell["id"], "word": cell["word"], "duty": cell["duty"], "owed": owed,
                    "settled": [list(x) for x in settled], "open": [list(x) for x in open_],
                    "unmet": [list(x) for x in unmet], "due": due.isoformat() if due else None,
                    "before_harm": bool(due and due < HARM), "no_clock": owed and due is None,
                    "around": w["bound"] == "around"})
    return out


def summary(cells, d, lags):
    if cells is None:
        return None
    owed = [c for c in cells if c["owed"]]
    before = [c for c in owed if c["before_harm"]]
    first = min((c["due"] for c in owed if c["due"]), default=None)
    pub = None
    if first and d["public"] == "single":
        lag = lags.get(d.get("nrc_kind"))
        pub = {"lag": lag, "day": (dt.date.fromisoformat(first) + dt.timedelta(days=math.ceil(lag))).isoformat()
               if lag is not None else None}  # a median of 2.5 days is read as 3: a page is posted on a whole day
    return {"owed": len(owed), "before_harm": len(before), "first_due": first,
            "days_before_harm": (HARM - dt.date.fromisoformat(first)).days if first else None,
            "no_clock": sum(c["no_clock"] for c in cells), "public": d["public"], "public_first": pub,
            "public_before_harm": bool(pub and pub["day"] and dt.date.fromisoformat(pub["day"]) < HARM)}


def final_codes(first, B, R):
    """The reconciled codes of the twelve duties: first codes, the moved ones replaced, the new cells added."""
    fin = {i: dict(first[i]) for i in IDS}
    moved = []
    for d in R["domain_and_ai"]:
        if d["var"] == "hours":
            continue
        if d["final"] != fin[d["id"]][d["var"]]:
            moved.append({"id": d["id"], "var": d["var"], "from": fin[d["id"]][d["var"]], "to": d["final"]})
            fin[d["id"]][d["var"]] = d["final"]
            if d["var"] == "doubt_rule" and d["final"] == "no":
                fin[d["id"]]["doubt_on"] = None
                fin[d["id"]]["form"] = None
    for k in ("research", "file_before"):
        for d in R["new_cells"][k]:
            fin[d["id"]][k] = d["final"]
            fin[d["id"]][k + "_doubt"] = d.get("doubt")
            if k == "file_before":
                fin[d["id"]]["opened_by"] = d.get("opened_by")
    for i in IDS:
        fin[i]["reader"] = B[i]["reader"]
        fin[i]["nrc_kind"] = "Power Reactor" if i == "NUC-US" else None
    return fin, moved


def research_duties(B, R):
    out = {}
    for i in DOM:
        rd = B[i].get("research_duty")
        if not rd:
            out[i] = None
            continue
        if rd.get("v") == "none found":
            out[i] = {"v": "none found", "searched": rd.get("searched")}
            continue
        c = {"name": rd["name"], "scope": rd["scope"]["v"], "scope_doubt": rd["scope"].get("doubt"),
             "doubt_rule": rd["doubt_rule"]["v"], "doubt_on": rd["doubt_rule"].get("doubt_on"),
             "form": rd["doubt_rule"].get("form"), "hours": rd["clock"].get("hours"),
             "clock_start": rd["clock"].get("start"), "clock": rd["clock"]["v"], "public": rd["public"]["v"],
             "public_doubt": rd["public"].get("doubt"), "research": "yes",
             "nrc_kind": "Part 21" if i == "NUC-US" else None}
        r = R["research_duties"].get(i) or {}
        if "hours" in r:
            c["clock_first_read"] = {"hours": c["hours"], "start": c["clock_start"]}
            c["hours"], c["clock_start"] = r["hours"], r["start"]
            c["clock"] = "60 days from discovery (the interim report), 2 days after a director is informed"
        c["why"] = r.get("why")
        out[i] = c
    return out


def main():
    first = first_codes()
    B, _ = blind()
    R = J("recon100.json")
    AG = J("agree100.json")
    fin, moved = final_codes(first, B, R)
    RD = research_duties(B, R)
    A, durl = doubt_json()
    ev = {e["id"]: e["v"] for e in J("evidence100-conductor.json")["evidence"]}
    for e in R["evidence"]:
        ev[e["id"]] = e["final"]
    nr = J("results99.json")["nrc"]
    lags = {k: v["median"] for k, v in nr["posting_lag_by_kind"].items()}

    # the model, three readings
    transfer = {}
    for i in DOM:
        d = fin[i]
        t = {}
        for reading in ("texts", "domain", "research"):
            cells = model(d, reading, A, ev, RD[i])
            dd = RD[i] if reading == "research" else d
            t[reading] = {"cells": cells, **(summary(cells, dd, lags) or {"none": True})}
        transfer[i] = t
    # the state-2 model as built, for the comparison on the page: old rule (every kind condition settled)
    s99 = J("results99.json")["transfer_summary"]

    def owed_any(r):
        return [i for i in DOM if transfer[i][r].get("owed")]

    def before(r):
        return [i for i in DOM if transfer[i][r].get("before_harm")]

    firsts = sorted((transfer[i][r]["first_due"], i, r) for i in DOM for r in ("domain", "research")
                    if transfer[i][r].get("first_due"))
    pub_before = [(i, r) for i in DOM for r in ("domain", "research") if transfer[i][r].get("public_before_harm")]
    ts = {"texts_owed_any": owed_any("texts"), "domain_owed_any": owed_any("domain"),
          "domain_before_harm": before("domain"), "research_owed_any": owed_any("research"),
          "research_before_harm": before("research"), "earliest": firsts[0] if firsts else None,
          "public_before_harm": pub_before,
          "owed_cells": {r: sum(transfer[i][r].get("owed", 0) for i in DOM) for r in ("texts", "domain", "research")}}

    # predictions
    p176 = AG["pooled"]["kappa"] >= 0.60
    res_yes = [i for i in DOM if fin[i]["research"] == "yes"]
    sep = {DOMAIN_OF[i.split("-")[0]] for i in DOM if RD[i] and RD[i].get("v") != "none found"
           and RD[i]["scope"] == "public act" and RD[i]["hours"] is not None}
    p177a, p177b = len(res_yes) <= 2, len(sep) >= 3
    fb_pub = [i for i in DOM if fin[i]["file_before"] == "yes" and fin[i]["opened_by"] == "public act"]
    ai_pub = [i for i in AI if fin[i]["file_before"] == "yes" and fin[i]["opened_by"] == "public act"]
    p178 = len(fb_pub) >= 6 and not ai_pub
    # read with every doubted new cell turned against the prediction
    res_yes_f = res_yes + [i for i in DOM if fin[i]["research"] != "yes" and fin[i].get("research_doubt")]
    fb_pub_f = [i for i in fb_pub if not fin[i].get("file_before_doubt")]
    ai_pub_f = ai_pub + [i for i in AI if fin[i].get("file_before_doubt") and fin[i]["file_before"] == "yes"]
    preds = {
        "P176": {"claim": "Cohen's kappa on the 120 categorical cells pooled is at least 0.60.",
                 "kappa": AG["pooled"]["kappa"], "agree": AG["pooled"]["agree"], "n": AG["pooled"]["n"],
                 "out": "held" if p176 else "failed"},
        "P177": {"claim": "At most 2 of the 8 domain duties reach the research stage, and in at least 3 of the 4 "
                          "domains a separate duty fixed by a public act reaches it with a clock.",
                 "research_yes": res_yes, "separate_domains": sorted(sep),
                 "first_part": "held" if p177a else "failed", "second_part": "held" if p177b else "failed",
                 "out": "held" if p177a and p177b else "failed"},
        "P178": {"claim": "In at least 6 of the 8 domain duties the receiver holds a file on the reporter opened by a "
                          "public act; in none of the 4 AI duties.",
                 "domain": fb_pub, "ai": ai_pub, "out": "held" if p178 else "failed",
                 "flipped_domain": len(fb_pub_f), "flipped_ai": len(ai_pub_f),
                 "flipped_out": "held" if len(fb_pub_f) >= 6 and not ai_pub_f else "failed"},
    }

    # state 1's counts, reconciled
    def cnt(ids, var, val):
        return sum(fin[i][var] == val for i in ids)
    dom_rule = [i for i in DOM if fin[i]["doubt_rule"] == "yes"]
    s1 = {"doubt_rule_yes": len(dom_rule),
          "doubt_rule_reportability": sum(fin[i]["doubt_on"] == "reportability" for i in dom_rule),
          "doubt_rule_cause": sum(fin[i]["doubt_on"] == "cause" for i in dom_rule),
          "doubt_rule_domains": len({DOMAIN_OF[i.split("-")[0]] for i in dom_rule}),
          "reportability_domains": len({DOMAIN_OF[i.split("-")[0]] for i in dom_rule if fin[i]["doubt_on"] == "reportability"}),
          "sanction_named": cnt(DOM, "sanction", "named"), "sanction_delegated": cnt(DOM, "sanction", "delegated"),
          "sanction_none": cnt(DOM, "sanction", "none found"),
          "asked_yes": cnt(DOM, "asked_visible", "yes"), "asked_no": cnt(DOM, "asked_visible", "no"),
          "asked_not_said": cnt(DOM, "asked_visible", "not said"),
          "public_single": cnt(DOM, "public", "single"), "say_before_yes": cnt(DOM, "say_before", "yes")}
    # the Atelier's second point: the rule for the doubt against the trace of a report not owed
    order = {"rule_trace": [i for i in dom_rule if fin[i]["asked_visible"] == "yes"],
             "rule_no_trace": [i for i in dom_rule if fin[i]["asked_visible"] != "yes"],
             "no_rule_trace": [i for i in DOM if i not in dom_rule and fin[i]["asked_visible"] == "yes"],
             "no_rule_no_trace": [i for i in DOM if i not in dom_rule and fin[i]["asked_visible"] != "yes"]}
    # the retractions read again (the Studio's correction)
    n100 = J("nrc100.json")

    res = {"what": "Results of check 100 (session 298): agreement, the reconciled codes, the model of study 99 run "
                   "again under CODEBOOK100.md, predictions P176-P178 and the second reading of the NRC's retractions.",
           "doubt_json": durl, "harm": HARM.isoformat(),
           "words": {k: {"date": w["date"], "bound": w["bound"], "what": w["what"]} for k, w in A["words"].items()},
           "agreement": {k: AG[k] for k in ("pooled", "domain", "ai", "per_var", "hours_same", "hours_n", "evidence")},
           "moved": moved, "evidence": ev,
           "evidence_counts": {"bears": sum(v == "bears" for v in ev.values()),
                               "silent": sum(v == "silent" for v in ev.values())},
           "new_cells": {"research_yes": res_yes, "research_no": [i for i in DOM if fin[i]["research"] == "no"],
                         "research_not_said": [i for i in DOM if fin[i]["research"] == "not said"],
                         "ai_research_yes": [i for i in AI if fin[i]["research"] == "yes"],
                         "file_public_act": fb_pub, "file_none": [i for i in DOM if fin[i]["file_before"] == "no"],
                         "ai_file_reporter": [i for i in AI if fin[i]["opened_by"] == "reporter"],
                         "ai_file_none": [i for i in AI if fin[i]["file_before"] == "no"]},
           "research_duties": {i: ({k: v for k, v in RD[i].items()} if RD[i] else None) for i in DOM},
           "transfer": transfer, "transfer_summary": ts, "state2_summary": s99,
           "state1": s1, "order": order, "predictions": preds,
           "predictions_held": sum(p["out"] == "held" for p in preds.values()),
           "nrc100": {k: n100[k] for k in ("pages", "pages_read", "events_read", "by_marker", "in_text_only", "read", "report_retractions_in_text", "retractions_total", "partial_total",
                                          "agrees_with_study99")}}
    (HERE / "results100.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    (HERE / "codes100.json").write_text(json.dumps(
        {"what": "The reconciled codes of the twelve duties after check 100 (session 298): the first codes of studies 98 "
                 "and 99 with the moved ones replaced (recon100.json), and the two new cells.", "rows": fin,
         "research_duties": RD}, indent=1, ensure_ascii=False))
    texts = []
    for f in ("blind100-R1.json", "blind100-R2.json", "blind100-R3.json"):
        d = J(f)
        texts += [{"reader": d["reader"], "key": t["key"], "url": t["url"], "how": t["how"], "sha256": t.get("sha256")}
                  for t in d["texts"]]
    blind_rows = {i: {"reader": B[i]["reader"], "codes": B[i]["codes"], "research_duty": B[i].get("research_duty"),
                      "searched": B[i].get("searched")} for i in IDS}
    data = {"res": res, "codes": fin, "recon": R, "agree": AG, "texts": texts, "blind": blind_rows}
    (HERE / "data100.js").write_text("window.D100=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("P176", preds["P176"]["out"], AG["pooled"]["kappa"])
    print("P177", preds["P177"]["out"], res_yes, sorted(sep))
    print("P178", preds["P178"]["out"], len(fb_pub), ai_pub, "flipped", preds["P178"]["flipped_out"])
    print("moved", moved)
    print("state1", s1)
    print("order", order)
    print("summary", json.dumps(ts))
    for i in DOM:
        print(i, {r: {k: transfer[i][r].get(k) for k in ("owed", "before_harm", "first_due", "public_first")}
                  for r in ("texts", "domain", "research")})


if __name__ == "__main__":
    main()
