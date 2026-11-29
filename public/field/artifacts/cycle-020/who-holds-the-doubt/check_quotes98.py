"""Check that every quoted passage of regimes98.py stands, word for word, in the text it is quoted from.

Usage: python3 check_quotes98.py <directory with the local copies named in regimes98.LOCAL>
Texts fetched on 2026-11-29 are read from that directory; the AI rows' passages are looked up in this practice's own
record files (all string values of the JSON, joined), path from the repository root. Whitespace is collapsed, a hyphen
broken across a line end is joined, backslash escapes of the extraction-service copies are dropped; nothing else is
normalised. A passage read through an extraction service is found in the saved copy, which is not the source's bytes:
it is marked `byte_checkable: false`. Writes quotes98.json beside this script.
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, HERE)
from regimes98 import ALL, LOCAL, all_quotes  # noqa: E402


def norm(s):
    s = re.sub(r"-\s*\n\s*", "-", s)
    s = re.sub(r"\\", "", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from strings(v)
    elif isinstance(x, list):
        for v in x:
            yield from strings(v)


def load(d, key):
    f, how = LOCAL[key]
    if how == "record":
        p = os.path.join(ROOT, f)
        raw = open(p, encoding="utf-8").read()
        return norm("\n".join(strings(json.loads(raw)))), hashlib.sha256(raw.encode("utf-8")).hexdigest(), how
    raw = open(os.path.join(d, f), encoding="utf-8", errors="replace").read()
    return norm(raw), hashlib.sha256(raw.encode("utf-8")).hexdigest(), how


def main(d):
    texts = {k: load(d, k) for k in LOCAL}
    items, seen = [], set()
    for r in ALL:
        for code, q in all_quotes(r):
            t, h, how = texts[q["src"]]
            nq = norm(q["text"])
            key = (q["src"], nq)
            items.append({"id": r["id"], "code": code, "src": q["src"], "found": nq in t, "words": len(nq.split()),
                          "text_sha256": h, "how": how, "byte_checkable": how != "extraction", "repeat": key in seen})
            seen.add(key)
    res = {"what": "Quote check of study 98 (session 296): each quoted passage of regimes98.py looked up in the local copy "
                   "of its text as fetched on 2026-11-29, or, for the four AI rows, in this practice's record files; "
                   "whitespace collapsed.",
           "quotes": len(items), "distinct": len(seen), "found": sum(i["found"] for i in items),
           "over_40_words": sum(i["words"] > 40 for i in items),
           "not_byte_checkable": sum(not i["byte_checkable"] for i in items),
           "from_record": sum(i["how"] == "record" for i in items), "items": items}
    json.dump(res, open(os.path.join(HERE, "quotes98.json"), "w"), indent=1)
    print(res["found"], "of", res["quotes"], "found;", res["over_40_words"], "over 40 words;",
          res["not_byte_checkable"], "not byte-checkable;", res["from_record"], "from the record")
    for i in items:
        if not i["found"] or i["words"] > 40:
            print("  ", i["id"], i["code"], i["src"], "found" if i["found"] else "MISSING", i["words"], "words")


if __name__ == "__main__":
    main(sys.argv[1])
