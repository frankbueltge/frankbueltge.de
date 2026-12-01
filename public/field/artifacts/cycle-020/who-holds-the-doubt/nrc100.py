"""Check 100 (session 298): the Studio's correction (ho-2026-11-30-studio-1) and a second reading of every retraction in
the NRC's daily Event Notification Reports of 2026.

Usage: python3 nrc100.py <cache directory holding <day>.html for every page of nrc99-pages.json>
The pages were fetched again on 2026-12-01 (directly, one second apart) at the addresses of nrc99-pages.json; nothing
fetched is carried here. Study 99's rule counts a retraction where an update's marker line ('* * * ... * * *') names
one. This reading also splits every event's text into its updates and looks for a retraction stated in an update's own
text ('retract' in the words after the marker), with 'partial' read in the same text. It reuses nrc99.py's helpers for
reading a page; the second rule is new. Writes nrc100.json. Python 3, standard library only.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from nrc99 import MARK, mdy, text  # noqa: E402


# The conductor's reading of every update the text rule finds, each read in full on its page (2026-12-01).
READ = {
    58211: ("report", True, "The update says it 'constitutes a retraction of the 1-hour immediate notification' and "
                            "that the licensee is '[partially] retracting this event notification'; the Studio's "
                            "correction ho-2026-11-30-studio-1 holds."),
    57327: ("source", False, "'retract' names a radioactive source that could not be withdrawn into its gauge, not a "
                             "report taken back."),
    58422: ("source", False, "'retraction' names a radiography source's retraction sequence, not a report taken back."),
}


def updates(tx):
    """The event text split at its marker lines: [(marker line or None, the words after it)]."""
    out, last, prev = [], 0, None
    for m in MARK.finditer(tx):
        out.append((prev, tx[last:m.start()]))
        prev, last = m.group(1).strip(), m.end()
    out.append((prev, tx[last:]))
    return out


def tx_ids(tx):
    ids = [r["n"] for r in tx]
    unread = [n for n in ids if n not in READ]
    assert not unread, "an update found by the text rule has not been read: " + str(unread)
    return ids


def main(cache):
    pages = json.load(open(os.path.join(HERE, "nrc99-pages.json")))["pages"]
    first = {r["n"]: r for r in json.load(open(os.path.join(HERE, "nrc99.json")))["rows"]}
    seen, missing = {}, []
    for pg in pages:
        p = os.path.join(cache, pg["day"] + ".html")
        if not os.path.exists(p):
            missing.append(pg["day"])
            continue
        t = open(p, encoding="utf-8", errors="replace").read()
        parts = re.split(r'<div class="grid border" id="en(\d+)">', t)
        for i in range(1, len(parts), 2):
            n, tx = int(parts[i]), text(parts[i + 1])
            e = seen.setdefault(n, {"marker": {}, "in_text": {}})
            for line, body in updates(tx):
                if line is None:
                    continue
                key = line[:120]
                if re.search(r"retract", line, re.I):
                    e["marker"].setdefault(key, {"line": line, "date": str(mdy(line)),
                                                 "partial": bool(re.search(r"partial", line, re.I)), "day": pg["day"]})
                elif re.search(r"retract", body, re.I):
                    s = re.search(r"[^.\"]{0,160}retract[^.\"]{0,160}", body, re.I)
                    e["in_text"].setdefault(key, {"line": line, "date": str(mdy(line)), "day": pg["day"],
                                                  "partial": bool(re.search(r"partial", body, re.I)),
                                                  "sentence": re.sub(r"\s+", " ", s.group(0)).strip() if s else None})
    rows = []
    for n, e in sorted(seen.items()):
        if not e["marker"] and not e["in_text"]:
            continue
        m = sorted(e["marker"].values(), key=lambda x: x["day"])
        it = sorted(e["in_text"].values(), key=lambda x: x["day"])
        rows.append({"n": n, "by_marker": m[0] if m else None, "in_text_only": it if not m else [],
                     "in_text_beside_marker": it if m else [],
                     "study99": first.get(n, {}).get("retracted")})
    mk = [r for r in rows if r["by_marker"]]
    tx = [r for r in rows if not r["by_marker"] and r["in_text_only"]]
    res = {"what": "Check 100: every retraction of the NRC's 2026 daily reports read twice, by study 99's marker rule and "
                   "in the updates' own text (nrc100.py), pages fetched again on 2026-12-01.",
           "pages": len(pages), "pages_read": len(pages) - len(missing), "missing": missing,
           "events_read": len(seen),
           "by_marker": {"full": sum(not r["by_marker"]["partial"] for r in mk),
                         "partial": sum(r["by_marker"]["partial"] for r in mk)},
           "in_text_only": {"n": len(tx), "partial": sum(any(u["partial"] for u in r["in_text_only"]) for r in tx),
                            "events": [r["n"] for r in tx]},
           "read": {str(n): {"what": READ[n][0], "partial": READ[n][1], "why": READ[n][2]} for n in tx_ids(tx)},
           "report_retractions_in_text": sum(1 for r in tx if READ.get(r["n"], ("?",))[0] == "report"),
           "agrees_with_study99": all(r["study99"] == ("partial" if r["by_marker"]["partial"] else "full")
                                      for r in mk),
           "rows": rows}
    json.dump(res, open(os.path.join(HERE, "nrc100.json"), "w"), indent=1, ensure_ascii=False)
    print(res["pages_read"], "of", res["pages"], "pages;", res["events_read"], "events")
    print("by marker", res["by_marker"], "; in text only", res["in_text_only"])
    print("marker reading agrees with study 99:", res["agrees_with_study99"])
    tot = res["by_marker"]["full"] + res["by_marker"]["partial"] + res["report_retractions_in_text"]
    res["retractions_total"] = tot
    res["partial_total"] = res["by_marker"]["partial"] + sum(1 for r in tx if READ[r["n"]][0] == "report" and READ[r["n"]][1])
    json.dump(res, open(os.path.join(HERE, "nrc100.json"), "w"), indent=1, ensure_ascii=False)
    print("retractions in the log:", tot, "of them partial:", res["partial_total"])
    for r in tx:
        for u in r["in_text_only"]:
            print(" ", r["n"], u["day"], u["line"][:70], "|", u["sentence"])


if __name__ == "__main__":
    main(sys.argv[1])
