"""Study 98 -- count the codes of regimes98.py, test P170-P172, write codes98.json, results98.json and data98.js.

Usage: python3 build98.py   (after check_quotes98.py has written quotes98.json)
Each prediction is reported as coded and with every code marked `doubt` turned the other way (a doubted yes read
as no, a doubted no or other value read as the value the prediction counts). No cell is `unread`: every text of the
corpus was read, three of them through an extraction service (sources98.json).
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from regimes98 import ALL, DUTIES, AI, VARS, holder  # noqa: E402

DOMAINS = ["aviation", "medicines", "nuclear power", "finance"]


def v(d, k):
    return d["codes"][k]["v"]


def doubted(d, k):
    return bool(d["codes"][k].get("doubt"))


def count(rows, k):
    out = {}
    for d in rows:
        out[v(d, k)] = out.get(v(d, k), 0) + 1
    return out


def flip_yes(d, k, yes="yes"):
    """the code read the other way if it is in doubt: True when it counts as `yes` after the flip"""
    is_yes = v(d, k) == yes
    return (not is_yes) if doubted(d, k) else is_yes


def main():
    Q = json.load(open(os.path.join(HERE, "quotes98.json")))
    codes = {"what": "The codes of study 98 (session 296), exported from regimes98.py for the page and for verify98.mjs.",
             "vars": VARS, "rows": ALL}
    json.dump(codes, open(os.path.join(HERE, "codes98.json"), "w"), indent=1, ensure_ascii=False)

    # P170: no duty gives a public body the say before
    p170 = [d["id"] for d in DUTIES if v(d, "say_before") == "yes"]
    p170f = [d["id"] for d in DUTIES if flip_yes(d, "say_before")]
    # P171: a doubt rule in at least 3 of the 4 domains
    dom = lambda ids: sorted({d["domain"] for d in DUTIES if d["id"] in ids}, key=DOMAINS.index)
    p171 = [d["id"] for d in DUTIES if v(d, "doubt_rule") == "yes"]
    p171f = [d["id"] for d in DUTIES if flip_yes(d, "doubt_rule")]
    p171r = [d["id"] for d in DUTIES if v(d, "doubt_rule") == "yes" and d["codes"]["doubt_rule"].get("doubt_on") == "reportability"]
    # P172: single reports public in at least 4 of the 8
    p172 = [d["id"] for d in DUTIES if v(d, "public") == "single"]
    p172f = [d["id"] for d in DUTIES if flip_yes(d, "public", "single")]

    out = lambda h: "held" if h else "failed"
    P = {
        "P170": {"claim": "In none of the 8 duties does a text give a public body the say before (say_before: yes).",
                 "n": len(p170), "ids": p170, "out": out(len(p170) == 0),
                 "flipped_n": len(p170f), "flipped_ids": p170f, "flipped_out": out(len(p170f) == 0)},
        "P171": {"claim": "In at least 3 of the 4 domains, at least one duty carries a doubt rule (doubt_rule: yes).",
                 "n_duties": len(p171), "ids": p171, "domains": dom(p171), "n": len(dom(p171)), "out": out(len(dom(p171)) >= 3),
                 "flipped_ids": p171f, "flipped_domains": dom(p171f), "flipped_n": len(dom(p171f)), "flipped_out": out(len(dom(p171f)) >= 3),
                 "on_reportability_ids": p171r, "on_reportability_domains": dom(p171r), "on_reportability_n": len(dom(p171r))},
        "P172": {"claim": "In at least 4 of the 8 duties a single report reaches the public (public: single).",
                 "n": len(p172), "ids": p172, "out": out(len(p172) >= 4),
                 "flipped_n": len(p172f), "flipped_ids": p172f, "flipped_out": out(len(p172f) >= 4)},
    }
    holders = {}
    for d in ALL:
        holders.setdefault(d["kind"], {}).setdefault(holder(d), []).append(d["id"])
    starts = {}
    for d in DUTIES:
        starts.setdefault(d["codes"]["clock"]["start"], []).append(d["id"])
    res = {
        "what": "Results of study 98 (session 296): the eight duties of four domains and the four AI duties of step 7, "
                "coded by CODEBOOK98.md; predictions P170-P172 of PREDICTIONS98.md.",
        "duties": len(DUTIES), "ai": len(AI), "unread": 0,
        "quotes": {k: Q[k] for k in ("quotes", "found", "over_40_words", "not_byte_checkable", "from_record")},
        "doubts": sum(doubted(d, k) for d in ALL for k in VARS),
        "doubts_duties": sum(doubted(d, k) for d in DUTIES for k in VARS),
        "counts": {k: count(DUTIES, k) for k in VARS if k != "clock"},
        "counts_ai": {k: count(AI, k) for k in VARS if k != "clock"},
        "consult": [d["id"] for d in DUTIES if d["codes"]["say_before"].get("consult")],
        "doubt_rule_forms": {d["id"]: [d["codes"]["doubt_rule"]["form"], d["codes"]["doubt_rule"]["doubt_on"]]
                             for d in ALL if v(d, "doubt_rule") == "yes"},
        "clock_hours": {d["id"]: d["codes"]["clock"]["hours"] for d in ALL},
        "clock_start": starts,
        "clock_from_occurrence_or_awareness": len(starts.get("occurrence", [])) + len(starts.get("discovery or awareness", [])),
        "holders": holders,
        "asked_visible": [d["id"] for d in ALL if v(d, "asked_visible") == "yes"],
        "predictions": P,
        "predictions_held": sum(P[k]["out"] == "held" for k in P),
    }
    json.dump(res, open(os.path.join(HERE, "results98.json"), "w"), indent=1, ensure_ascii=False)
    with open(os.path.join(HERE, "data98.js"), "w") as f:
        f.write("// written by build98.py from regimes98.py, quotes98.json and the counts; do not edit\n")
        S = json.load(open(os.path.join(HERE, "sources98.json")))
        src = [{k: x[k] for k in ("key", "url", "how", "note")} for x in S["sources"]]
        f.write("window.D98=" + json.dumps({"rows": ALL, "res": res, "holder": {d["id"]: holder(d) for d in ALL},
                                             "sources": src, "not_read": S["not_read"]},
                                            ensure_ascii=False, separators=(",", ":")) + ";\n")
    for k, p in P.items():
        print(k, p["out"], p["n"], p.get("ids"), "| flipped", p["flipped_out"], p["flipped_n"])
    print("doubts", res["doubts"], "quotes", res["quotes"])
    print(json.dumps(res["counts"], ensure_ascii=False))
    print(json.dumps(res["holders"], ensure_ascii=False))


if __name__ == "__main__":
    main()
