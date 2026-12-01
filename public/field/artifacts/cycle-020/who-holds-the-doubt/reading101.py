"""Reading 101 (session 299): the Part 21 events of the NRC's 2026 Event Notification Reports, read whole.

Usage: python3 reading101.py <cache directory holding <day>en.html> [<out directory for the texts>]
The pages were fetched again directly on 2026-12-01 at the addresses of nrc99-pages.json (nrc99.pages, one request at a
time); nothing fetched is carried here. Every page up to 25 November 2026, the last of nrc99-pages.json, is read; for
every event of kind "Part 21" the script keeps the days it appears on and its text as the last of them shows it, finds
the section it cites and whether it calls itself interim, and searches every other event of those pages for its number.
Pages of the index after 25 November are read only for later updates to the same events, reported apart.
Writes reading101.json beside this script (hashes, days, flags, no texts) and, when an out directory is given,
texts101.json there for the readers (the texts, not committed). Python 3, standard library only.
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from nrc99 import MARK, mdy, text, YEAR  # noqa: E402

LAST = "20261125"


def read_pages(cache):
    days = sorted(f[:8] for f in os.listdir(cache) if re.fullmatch(r"2026\d{4}en\.html", f))
    out = []
    for d in days:
        b = open(os.path.join(cache, d + "en.html"), "rb").read()
        out.append((d, b))
    return out


def main(cache, outdir=None):
    first = {r["n"]: r for r in json.load(open(os.path.join(HERE, "nrc99.json")))["rows"]}
    want = sorted(n for n, r in first.items() if r["kind"] == "Part 21")
    listed = [p["day"] for p in json.load(open(os.path.join(HERE, "nrc99-pages.json")))["pages"]]
    pages = read_pages(cache)
    have = [d for d, _ in pages]
    missing = [d for d in listed if d not in have]
    assert not missing, "pages of nrc99-pages.json not in the cache: " + str(missing)
    ev, others, after, hashes, cites_5055e = {}, {}, {}, [], []
    for d, b in pages:
        hashes.append({"day": d, "url": YEAR + "/" + d + "en", "sha256": hashlib.sha256(b).hexdigest(),
                       "bytes": len(b), "within": d <= LAST})
        t = b.decode("utf-8", errors="replace")
        if d <= LAST and re.search(r"50\.55\s*\(\s*e\s*\)", text(t)):
            cites_5055e.append(d)
        parts = re.split(r'<div class="grid border" id="en(\d+)">', t)
        for i in range(1, len(parts), 2):
            n, body = int(parts[i]), parts[i + 1]
            tx = re.sub(r"\n\s*\n+", "\n", text(body)).strip()
            if n in want:
                if d <= LAST:
                    e = ev.setdefault(n, {"days": [], "text": None})
                    e["days"].append(d)
                    e["text"] = tx
                else:
                    after.setdefault(n, []).append(d)
            elif d <= LAST:
                others[n] = tx
    rows, texts = [], {}
    for n in want:
        e = ev.get(n)
        assert e, "a Part 21 event of nrc99.json is on no page: %d" % n
        tx = e["text"]
        updates = [m.group(1).strip() for m in MARK.finditer(tx)]
        cites = sorted(set(re.findall(r"21\.21\s*\(\s*[a-d]\s*\)(?:\s*\(\s*\d\s*\))?|50\.55\s*\(\s*e\s*\)", tx)))
        named_in = sorted(m for m, ot in others.items() if re.search(r"\b" + str(n) + r"\b", ot))
        named_in += sorted(m for m in want if m != n and re.search(r"\b" + str(n) + r"\b", ev[m]["text"]))
        r = first[n]
        rows.append({"n": n, "nd": r["nd"], "event_date_field": r["ev"], "first_posted": r["first_posted"],
                     "posting_lag": r["posting_lag"], "in_2026": r["in_2026"], "days": e["days"],
                     "last_day": e["days"][-1], "updates": updates, "cites": cites,
                     "says_interim": bool(re.search(r"interim", tx, re.I)),
                     "named_in_other_events": named_in, "pages_after_25_november": after.get(n, []),
                     "text_sha256": hashlib.sha256(tx.encode("utf-8")).hexdigest(), "words": len(tx.split())})
        texts[str(n)] = tx
    res = {"what": "Reading 101: every Part 21 event of the NRC's 2026 daily reports up to 25 November, read at the last "
                   "page that carries it (reading101.py); pages fetched again directly on 2026-12-01.",
           "pages_read": sum(1 for h in hashes if h["within"]), "pages_after": sum(1 for h in hashes if not h["within"]),
           "events": len(rows), "pages_citing_50_55_e": cites_5055e, "says_interim": [r["n"] for r in rows if r["says_interim"]], "pages": hashes,
           "rows": rows}
    json.dump(res, open(os.path.join(HERE, "reading101.json"), "w"), indent=1, ensure_ascii=False)
    if outdir:
        json.dump(texts, open(os.path.join(outdir, "texts101.json"), "w"), indent=1, ensure_ascii=False)
    print(res["pages_read"], "pages to 25 November,", res["pages_after"], "after;", len(rows), "Part 21 events")
    print("text says 'interim':", res["says_interim"], "; pages citing 50.55(e):", len(cites_5055e))
    for r in rows:
        print(r["n"], r["nd"], r["first_posted"], r["posting_lag"], len(r["days"]), r["cites"], r["says_interim"],
              r["named_in_other_events"], r["pages_after_25_november"], r["words"])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
