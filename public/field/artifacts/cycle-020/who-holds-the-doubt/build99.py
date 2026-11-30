"""Study 99 -- part B (the maker's three words under the eight duties' rules, a model) and the predictions P173-P175;
writes results99.json and data99.js.

Usage: python3 build99.py   (after scope99.py and nrc99.py have written scope99.json and nrc99.json)
Part B reads, unchanged: this practice's codes of study 98 (codes98.json), the Atelier's doubt.json at its pinned
commit (the six cells in doubt before the harm and their 17 conditions, from this practice's codes97.json), and part A's
scope codes. Its rules are those of CODEBOOK99.md, part B; nothing here is a test. A due day is the word's day plus the
clock in hours rounded up to whole days: the latest calendar day on which the clock can run out, whatever the hour of
the word (the maker's report dates its words by day).
"""
import datetime as dt, hashlib, json, math, os, statistics, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DOUBT = ("https://raw.githubusercontent.com/frankbueltge/ulysses/c9dcd90911f72770436491198db713c26aa7888d/"
         "artifacts/cycle-020/cannot-be-ruled-out/data/doubt.json")
HARM = dt.date(2026, 7, 8)
CLASS = {"serious": "kind", "catastrophic": "kind", "deceive": "kind", "evaluation": "kind", "suspect": "cause",
         "scope_eu": "scope", "frontier": "scope"}


def J(f):
    return json.load(open(os.path.join(HERE, f), encoding="utf-8"))


def d(s):
    return dt.date.fromisoformat(s)


def transfer(duty, scope_code, cells, conds, words, reading):
    dr = duty["codes"]["doubt_rule"]
    on = dr.get("doubt_on") if dr["v"] == "yes" else None
    clock = duty["codes"]["clock"]
    out = []
    for c in cells:
        settled, open_ = [], []
        for k in c["conditions"]:
            cl = CLASS[conds[k]["term"]]
            if cl == "scope":
                ok = reading == "domain" and scope_code in ("public act", "role")
                why = ("inside by " + scope_code) if ok else ("left to the maker" if reading == "texts" else "self-assessed")
            elif cl == "kind":
                ok, why = on == "reportability", "a doubt rule on reportability" if on == "reportability" else "no rule on the kind of event"
            else:
                ok, why = on in ("reportability", "cause"), ("a doubt rule on " + on) if on else "no doubt rule"
            (settled if ok else open_).append({"id": k, "term": conds[k]["term"], "class": cl, "why": why})
        owed = not open_
        due = None
        if owed and clock["start"] != "determination" and clock.get("hours") is not None:
            due = d(words[c["word"]]["date"]) + dt.timedelta(days=math.ceil(clock["hours"] / 24))
        out.append({"cell": c["id"], "word": c["word"], "duty": c["duty"], "owed": owed, "settled": settled, "open": open_,
                    "due": due.isoformat() if due else None, "before_harm": bool(due and due < HARM),
                    "no_clock": owed and due is None, "around": words[c["word"]]["bound"] == "around"})
    return out


def after_critique(rows):
    """read after the critique, not predicted: of the full retractions of notifications made in 2026, how many first
    reached the public with the retraction already in them, and the days from first posting to the retraction's"""
    f = [r for r in rows if r["retracted"] == "full" and r["in_2026"]]
    return {"n": len(f), "appeared_retracted": sum(r["ret_posted"] <= r["first_posted"] for r in f),
            "open_in_view_median": statistics.median((d(r["ret_posted"]) - d(r["first_posted"])).days for r in f)}


def main():
    raw = urllib.request.urlopen(DOUBT, timeout=60).read()
    A = json.loads(raw)
    words = A["words"]
    conds = {c["id"]: c for c in A["conditions"]}
    cells = [c for c in A["cells"] if c["code"] == "in doubt"]
    assert len(cells) == 6 and sum(len(c["conditions"]) for c in cells) == 17, "the Atelier's file is not the one built on"
    C98 = {r["id"]: r for r in J("codes98.json")["rows"]}
    S = {r["id"]: r for r in J("scope99.json")["rows"]}
    N = J("nrc99.json")["measures"]
    lag_all = N["posting_lag"]["median"]
    lag_pr = N["posting_lag_by_kind"]["Power Reactor"]["median"]
    domain = [i for i in ["AV-EU", "AV-US", "MED-EU", "MED-US", "NUC-US", "NUC-FR", "FIN-EU", "FIN-US"]]
    B = {}
    for i in domain:
        duty = C98[i]
        row = {"id": i, "scope": S[i]["scope"], "doubt_rule": duty["codes"]["doubt_rule"]["v"],
               "doubt_on": duty["codes"]["doubt_rule"].get("doubt_on"), "hours": duty["codes"]["clock"].get("hours"),
               "start": duty["codes"]["clock"]["start"], "public": duty["codes"]["public"]["v"],
               "receiver": duty["receiver"], "say_before": duty["codes"]["say_before"]["v"]}
        for reading in ("texts", "domain"):
            t = transfer(duty, S[i]["scope"], cells, conds, words, reading)
            owed = [x for x in t if x["owed"]]
            before = [x for x in t if x["before_harm"]]
            dues = sorted(x["due"] for x in owed if x["due"])
            first = dues[0] if dues else None
            pub = None
            if first and row["public"] == "single":
                if i == "NUC-US":
                    pub = {"letter": (d(first) + dt.timedelta(days=lag_all)).isoformat(),
                           "power_reactor": (d(first) + dt.timedelta(days=lag_pr)).isoformat()}
                else:
                    pub = "on the receiver's page, lag not measured here"
            row[reading] = {"cells": t, "owed": len(owed), "before_harm": len(before), "first_due": first,
                            "days_before_harm": (HARM - d(first)).days if first else None,
                            "no_clock": sum(x["no_clock"] for x in t), "public_first": pub}
        B[i] = row
    # predictions
    dom_scope = [S[i]["scope"] for i in domain]
    ai = ["EU4", "COP3", "CA4", "CA5"]
    pa = [i for i in domain if S[i]["scope"] == "public act"]
    sa = [i for i in domain if S[i]["scope"] == "self-assessed"]
    ai_sa = [i for i in ai if S[i]["scope"] == "self-assessed"]
    # with every doubted code read against the prediction: a doubted public act or self-assessed code not counted,
    # a doubted role read as self-assessed
    pa_f =[i for i in domain if (S[i]["scope"] == "public act" and not S[i]["doubt"])]
    ai_sa_f = [i for i in ai if S[i]["scope"] == "self-assessed" and not S[i]["doubt"]]
    sa_f = sa + [i for i in domain if S[i]["scope"] == "role" and S[i]["doubt"]]  # a doubted role read as self-assessed
    out = lambda h: "held" if h else "failed"
    pl = N["posting_lag"]
    rl = N["ret_lag"]
    P = {
        "P173": {"claim": "Scope is a public act in at least 6 of the 8 domain duties and self-assessed in none; self-assessed in at least 3 of the 4 AI duties.",
                 "public_act": len(pa), "public_act_ids": pa, "role": [i for i in domain if S[i]["scope"] == "role"],
                 "self_assessed": len(sa), "ai_self_assessed": len(ai_sa), "ai_self_assessed_ids": ai_sa,
                 "out": out(len(pa) >= 6 and not sa and len(ai_sa) >= 3),
                 "flipped_public_act": len(pa_f), "flipped_self_assessed": len(sa_f), "flipped_ai_self_assessed": len(ai_sa_f),
                 "flipped_out": out(len(pa_f) >= 6 and not sa_f and len(ai_sa_f) >= 3)},
        "P174": {"claim": "Median posting lag at most 1 day and at least 90 % within 3 days, for notifications made in 2026.",
                 "n": N["notified_2026"], "median": pl["median"], "within_3": pl["within_3"], "share_within_3": pl["share_within_3"],
                 "out": out(pl["median"] <= 1 and pl["share_within_3"] >= 0.9),
                 "power_reactor": N["posting_lag_by_kind"]["Power Reactor"]},
        "P175": {"claim": "Median time from notification to a full retraction at least 30 days.",
                 "n": rl["n"], "median": rl["median"], "at_least_30": rl["at_least_30"], "under_8": rl["under_8"],
                 "out": out(rl["median"] >= 30)},
    }
    res = {
        "what": "Results of study 99 (session 297): part A (who is inside the twelve duties), part B (the maker's three "
                "words under the eight duties' rules, a model) and part C (the NRC's log of 2026); P173-P175 of PREDICTIONS99.md.",
        "doubt_json": {"url": DOUBT, "sha256": hashlib.sha256(raw).hexdigest(), "cells": len(cells),
                       "conditions": sum(len(c["conditions"]) for c in cells),
                       "scope_conditions": sum(CLASS[conds[k]["term"]] == "scope" for c in cells for k in c["conditions"]),
                       "cells_with_scope": sum(any(CLASS[conds[k]["term"]] == "scope" for k in c["conditions"]) for c in cells)},
        "harm": HARM.isoformat(),
        "scope_counts": {"domain": {v: dom_scope.count(v) for v in sorted(set(dom_scope))},
                         "ai": {v: [S[i]["scope"] for i in ai].count(v) for v in sorted({S[i]["scope"] for i in ai})},
                         "doubts": sum(bool(S[i]["doubt"]) for i in S)},
        "transfer": B,
        "transfer_summary": {
            "texts_owed_any": sum(B[i]["texts"]["owed"] > 0 for i in domain),
            "domain_owed_any": [i for i in domain if B[i]["domain"]["owed"] > 0],
            "domain_before_harm": [i for i in domain if B[i]["domain"]["before_harm"] > 0],
            "domain_no_clock": [i for i in domain if B[i]["domain"]["no_clock"] > 0],
            "domain_after_harm_only": [i for i in domain if B[i]["domain"]["owed"] > 0 and B[i]["domain"]["before_harm"] == 0 and B[i]["domain"]["no_clock"] == 0],
            "domain_none": [i for i in domain if B[i]["domain"]["owed"] == 0],
            "earliest": min((B[i]["domain"]["first_due"], i) for i in domain if B[i]["domain"]["first_due"]),
            "public_before_harm": [i for i in domain if isinstance(B[i]["domain"]["public_first"], dict)
                                   and d(B[i]["domain"]["public_first"]["letter"]) < HARM],
        },
        "nrc": N,
        "nrc_read_after_critique": after_critique(J("nrc99.json")["rows"]),
        "predictions": P,
        "predictions_held": sum(P[k]["out"] == "held" for k in P),
        "quotes": {k: v for k, v in J("scope99.json")["quotes"].items() if k != "items"},
    }
    json.dump(res, open(os.path.join(HERE, "results99.json"), "w"), indent=1, ensure_ascii=False)
    NR = J("nrc99.json")
    lite = [{k: r[k] for k in ("n", "kind", "nd", "first_posted", "posting_lag", "in_2026", "retracted", "ret_date", "ret_lag", "ret_posted")}
            for r in NR["rows"]]
    with open(os.path.join(HERE, "data99.js"), "w") as f:
        f.write("// written by build99.py from scope99.json, nrc99.json, codes98.json and the Atelier's doubt.json; do not edit\n")
        src = [{k: x[k] for k in ("key", "url", "how", "note")} for x in J("sources99.json")["sources"]]
        f.write("window.D99=" + json.dumps({"res": res, "scope": J("scope99.json")["rows"], "words": words,
                                             "conds": A["conditions"], "settlings": A["settlings"], "nrc": lite,
                                             "studio": NR["studio"], "sources": src},
                                            ensure_ascii=False, separators=(",", ":")) + ";\n")
    for k, p in P.items():
        print(k, p["out"], {x: y for x, y in p.items() if x not in ("claim",)})
    print(json.dumps(res["transfer_summary"], ensure_ascii=False))
    for i in domain:
        print(i, B[i]["scope"], B[i]["doubt_on"], "| texts", B[i]["texts"]["owed"], "| domain owed", B[i]["domain"]["owed"],
              "before", B[i]["domain"]["before_harm"], "first", B[i]["domain"]["first_due"], B[i]["domain"]["days_before_harm"],
              "noclock", B[i]["domain"]["no_clock"], "pub", B[i]["domain"]["public_first"])


if __name__ == "__main__":
    main()
