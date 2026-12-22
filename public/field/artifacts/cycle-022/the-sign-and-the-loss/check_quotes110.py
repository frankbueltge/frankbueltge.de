#!/usr/bin/env python3
"""Reading 110: find every passage the reading quotes in the text of the source it is quoted from.

    python3 check_quotes110.py DIR

DIR holds the sources as text, one file per document id (not committed: third-party documents). Whitespace, hyphens,
ligatures and quotation marks are normalised; nothing else is. Writes quotes110.json. Standard library only.
"""
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))


def norm(s):
    s = unicodedata.normalize("NFKC", re.sub(r"\n?=+ PAGE \d+\n", "\n", s))
    s = re.sub("[\u2010-\u2015\u2212]", "-", s)
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    return re.sub(r"\s+", "", s).replace("-", "").lower()


def walk(o, path=""):
    if isinstance(o, dict):
        if "doc" in o and isinstance(o.get("quote"), str):
            yield path, o["doc"], o["quote"]
        for k, v in o.items():
            yield from walk(v, f"{path}/{k}")
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f"{path}/{i}")


def main(d):
    cache, out = {}, []
    for name in ("codes110", "blind110"):
        p = os.path.join(HERE, name + ".json")
        if not os.path.exists(p):
            continue
        for at, doc, quote in walk(json.load(open(p))):
            if doc not in cache:
                cache[doc] = norm(open(os.path.join(d, doc + ".txt"), encoding="utf-8", errors="replace").read())
            out.append({"in": name, "doc": doc, "at": at, "found": norm(quote) in cache[doc]})
    missing = [o for o in out if not o["found"]]
    res = {"date": "2026-12-22", "passages": len(out), "found": len(out) - len(missing), "missing": missing, "checked": out}
    json.dump(res, open(os.path.join(HERE, "quotes110.json"), "w"), ensure_ascii=False, indent=0)
    print(res["found"], "of", res["passages"], "passages found word for word", missing)


main(sys.argv[1])
