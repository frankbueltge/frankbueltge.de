"""Reading 101 (session 299): agreement, reconciled codes, results and predictions P179 to P181.

Usage: python3 build101.py <directory holding texts101.json and blind101.json>
texts101.json is written by reading101.py from the NRC's pages (not committed); blind101.json is the convened second
reader's codes, copied here as blind101.json once read. Every quote of both readers is looked for, whitespace aside, in
the event's text. Writes results101.json and data101.js beside this script. Python 3, standard library only.
"""
import datetime as dt, json, os, re, shutil, statistics, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from nrc99 import MARK, mdy  # noqa: E402

VARS = ["form", "reporter", "rule", "completion", "outcome_in_log", "discovered"]
W1, HARM = dt.date(2026, 5, 26), dt.date(2026, 7, 8)
EVAL_DAYS = 60  # 10 CFR 21.21(a)(2) and 50.55(e)(3)(ii): an interim report within 60 days of discovery


def norm(s):
    return re.sub(r"\s+", " ", s or "").strip()


def d(s):
    return dt.date.fromisoformat(s)


def day(s):
    return dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))


def kappa(pairs):
    n = len(pairs)
    if not n:
        return None
    po = sum(a == b for a, b in pairs) / n
    cats = sorted({x for p in pairs for x in p}, key=str)
    pe = sum((sum(a == c for a, _ in pairs) / n) * (sum(b == c for _, b in pairs) / n) for c in cats)
    return 1.0 if pe == 1 else (po - pe) / (1 - pe)


def quotes_found(codes, texts):
    n = miss = 0
    missing = []
    for e, c in codes.items():
        t = norm(texts[e])
        for k, v in c.items():
            if k.endswith("_q") and v:
                n += 1
                if norm(v) not in t:
                    miss += 1
                    missing.append([e, k, v])
    return n, n - miss, missing


def outcome_posted(text, quote, days):
    """The marker line under which the outcome quote stands, and the first daily report from that line's date on."""
    t = norm(text)
    pos = t.find(norm(quote))
    marks = [(m.start(), m.group(1).strip()) for m in MARK.finditer(t)]
    before = [line for p, line in marks if p < pos]
    if not before:
        return None, None
    when = mdy(before[-1])
    first = next((x for x in days if day(x) >= when), None)
    return when.isoformat(), (day(first).isoformat() if first else None)


def head(text):
    """The reporting organisation and the report's title as the log prints them (short facts, not the text)."""
    org = re.search(r"Rep Org:\s*(.*)", text)
    title = re.search(r"EN Revision Text:\s*(.*)", text)
    return (org.group(1).strip() if org else None), (title.group(1).strip() if title else None)


def closed_without_result(text):
    """For an interim report whose result is not in the log: the first sentence that calls an update final."""
    m = re.search(r"[^.\n]*\bfinal\b[^.\n]*\breport\b[^.\n]*\.", norm(text), re.I)
    return m.group(0).strip() if m else None


def main(src):
    texts = json.load(open(os.path.join(src, "texts101.json")))
    shutil.copyfile(os.path.join(src, "blind101.json"), os.path.join(HERE, "blind101.json"))
    blind = json.load(open(os.path.join(HERE, "blind101.json")))["events"]
    first = json.load(open(os.path.join(HERE, "codes101.json")))
    conductor = first["events"]
    recon = json.load(open(os.path.join(HERE, "recon101.json")))
    rows = {str(r["n"]): r for r in json.load(open(os.path.join(HERE, "reading101.json")))["rows"]}
    assert sorted(blind) == sorted(conductor) == sorted(rows) == sorted(texts), "the readers did not code the same 22"

    qc, qb = quotes_found(conductor, texts), quotes_found(blind, texts)

    # Agreement: form, reporter, rule and discovered over all 22; completion and outcome where both coded interim.
    agree = {}
    for v in VARS:
        if v in ("completion", "outcome_in_log"):
            keys = [e for e in rows if conductor[e]["form"] == "interim" and blind[e]["form"] == "interim"]
        else:
            keys = list(rows)
        pairs = [(conductor[e][v], blind[e][v]) for e in keys]
        k = kappa(pairs)
        agree[v] = {"n": len(pairs), "agree": sum(a == b for a, b in pairs),
                    "kappa": None if k is None else round(k, 3),
                    "differ": [{"n": e, "conductor": conductor[e][v], "blind": blind[e][v]} for e in keys
                               if conductor[e][v] != blind[e][v]]}
    pooled = [(conductor[e][v], blind[e][v]) for v in ("form", "reporter", "rule") for e in rows]
    agree["pooled_categorical"] = {"n": len(pooled), "agree": sum(a == b for a, b in pooled),
                                   "kappa": round(kappa(pooled), 3)}

    # Reconciled codes: the conductor's, changed only where recon101.json rules for the reader.
    final = json.loads(json.dumps(conductor))
    quote_of = {"form": ["form_q"], "reporter": ["reporter_q"], "rule": [], "discovered": ["discovered_q"],
                "completion": ["completion_q", "completion_date"], "outcome_in_log": ["outcome_q"]}
    for r in recon["rulings"]:
        if r["ruled"] == "blind":
            for k in [r["var"]] + quote_of[r["var"]]:
                final[r["n"]][k] = blind[r["n"]][k]
    for r in recon["rulings"]:
        assert any(x["n"] == r["n"] for x in agree[r["var"]]["differ"]), ("a ruling on no disagreement", r)
    for v in VARS:
        for x in agree[v]["differ"]:
            assert any(r["n"] == x["n"] and r["var"] == v for r in recon["rulings"]), ("a disagreement unruled", v, x)

    interim = [e for e in sorted(rows) if final[e]["form"] == "interim"]
    labelled = [e for e in sorted(rows) if any("21.21(a)(2)" in c for c in rows[e]["cites"])]
    per = []
    for e in interim:
        r, c = rows[e], final[e]
        when, posted = (outcome_posted(texts[e], c["outcome_q"], r["days"]) if c["outcome_in_log"] == "yes"
                        else (None, None))
        org, title = head(texts[e])
        cq = closed_without_result(texts[e]) if c["outcome_in_log"] != "yes" else None
        cwhen, cposted = outcome_posted(texts[e], cq, r["days"]) if cq else (None, None)
        per.append({"n": int(e), "rep_org": org, "title": title, "closed_q": cq, "closed_update": cwhen,
                    "closed_posted": cposted, "labelled_interim": e in labelled, "notified": r["nd"], "first_posted": r["first_posted"],
                    "posting_lag": r["posting_lag"], "completion": c["completion"], "completion_date": c["completion_date"],
                    "outcome": c["outcome_in_log"], "outcome_update": when, "outcome_posted": posted,
                    "open_in_public": (d(posted) - d(r["first_posted"])).days if posted else None,
                    "late_against_named": (d(when) - d(c["completion_date"])).days
                    if when and c["completion_date"] else None,
                    "reporter": c["reporter"], "outcome_q": c["outcome_q"], "form_q": c["form_q"],
                    "completion_q": c["completion_q"]})
    dated = []
    for e in sorted(rows):
        if final[e]["discovered"] not in (None, "not said"):
            dated.append({"n": int(e), "discovered": final[e]["discovered"], "notified": rows[e]["nd"],
                          "first_posted_2026": rows[e]["first_posted"],
                          "to_notification": (d(rows[e]["nd"]) - d(final[e]["discovered"])).days})
    edge = []
    for x in agree["form"]["differ"]:
        e = x["n"]
        org, title = head(texts[e])
        edge.append({"n": int(e), "rep_org": org, "title": title, "notified": rows[e]["nd"], "days_2026": rows[e]["days"],
                     "final_form": final[e]["form"], "conductor": x["conductor"], "blind": x["blind"],
                     "form_q_conductor": conductor[e]["form_q"], "form_q_blind": blind[e]["form_q"]})
    named = [e for e in rows if final[e]["reporter"] != "not said"]
    sup = [e for e in named if final[e]["reporter"] == "supplier"]
    lags_2026 = [rows[e]["posting_lag"] for e in rows if rows[e]["in_2026"]]

    def preds(f):
        it = [e for e in sorted(rows) if f[e]["form"] == "interim"]
        nm = [e for e in rows if f[e]["reporter"] != "not said"]
        sp = [e for e in nm if f[e]["reporter"] == "supplier"]
        p179 = all(f[e]["completion"] == "yes" for e in it) and len(it) > 0
        p180 = sum(f[e]["outcome_in_log"] == "yes" for e in it) <= 1
        p181 = len(sp) * 2 >= len(nm)
        return {"P179": {"interim": len(it), "completion_named": sum(f[e]["completion"] == "yes" for e in it),
                         "out": "held" if p179 else "failed"},
                "P180": {"interim": len(it), "outcome_in_log": sum(f[e]["outcome_in_log"] == "yes" for e in it),
                         "out": "held" if p180 else "failed"},
                "P181": {"named": len(nm), "supplier": len(sp), "out": "held" if p181 else "failed"}}

    pr, pr_blind = preds(final), preds(blind)
    lag_i = [p["posting_lag"] for p in per]
    due = W1 + dt.timedelta(days=EVAL_DAYS)
    pub = due + dt.timedelta(days=int(statistics.median(lag_i)) if lag_i else 0)
    open_med = statistics.median([p["open_in_public"] for p in per if p["open_in_public"] is not None])
    res = {"what": "Results of reading 101 (session 299): the Part 21 events of the NRC's 2026 log, coded twice.",
           "events": len(rows), "pages_citing_50_55_e": json.load(open(os.path.join(HERE, "reading101.json")))[
               "pages_citing_50_55_e"],
           "quotes": {"conductor": {"n": qc[0], "found": qc[1], "missing": qc[2]},
                      "blind": {"n": qb[0], "found": qb[1], "missing": qb[2]}},
           "agreement": agree, "rulings": recon["rulings"],
           "interim": per, "interim_n": len(interim), "labelled_interim_n": len(labelled), "edge": edge,
           "reporters": {"named": len(named), "supplier": len(sup), "licensee": len(named) - len(sup)},
           "rules": {k: sum(final[e]["rule"] == k for e in rows) for k in ("21.21", "50.55(e)", "both", "not said")},
           "posting_lag_2026": {"n": len(lags_2026), "median": statistics.median(lags_2026), "max": max(lags_2026)},
           "posting_lag_interim": {"values": lag_i, "median": statistics.median(lag_i)},
           "open_in_public_median": open_med,
           "dated_discovery": {"events": dated, "n": len(dated),
                               "median_to_notification": statistics.median([x["to_notification"] for x in dated])},
           "model": {"word": W1.isoformat(), "interim_due": due.isoformat(), "public_from": pub.isoformat(),
                     "harm": HARM.isoformat(), "days_due_after_harm": (due - HARM).days,
                     "rule": "10 CFR 50.55(e)(3)(ii), whose interim clause repeats 21.21(a)(2) word for word"},
           "predictions": pr, "predictions_blind": pr_blind,
           "predictions_held": sum(v["out"] == "held" for v in pr.values()),
           "final": final}
    json.dump(res, open(os.path.join(HERE, "results101.json"), "w"), indent=1, ensure_ascii=False)
    page = {k: res[k] for k in ("events", "interim", "interim_n", "labelled_interim_n", "edge", "reporters", "rules",
                                 "posting_lag_2026", "posting_lag_interim", "open_in_public_median",
                                 "dated_discovery", "model", "predictions", "predictions_blind", "predictions_held")}
    page["agreement"] = {v: {k: agree[v][k] for k in ("n", "agree", "kappa")} for v in agree}
    page["differ"] = [{"var": v, **x, "ruling": next(r for r in recon["rulings"] if r["n"] == x["n"] and r["var"] == v)}
                      for v in VARS for x in agree[v]["differ"]]
    page["quotes"] = {"conductor": [qc[0], qc[1]], "blind": [qb[0], qb[1]]}
    page["pages_citing_50_55_e"] = len(res["pages_citing_50_55_e"])
    open(os.path.join(HERE, "data101.js"), "w").write("window.R101=" + json.dumps(page, ensure_ascii=False) + ";\n")
    print("quotes conductor", qc[:2], "blind", qb[:2])
    print("agreement", {v: (agree[v]["agree"], agree[v]["n"], agree[v]["kappa"]) for v in agree})
    print("interim", [(p["n"], p["posting_lag"], p["completion"], p["outcome"], p["outcome_posted"], p["open_in_public"])
                      for p in per])
    print("reporters", res["reporters"], "dated", res["dated_discovery"]["median_to_notification"])
    print("model", res["model"])
    print("predictions", {k: v["out"] for k, v in pr.items()}, "blind", {k: v["out"] for k, v in pr_blind.items()})


if __name__ == "__main__":
    main(sys.argv[1])
