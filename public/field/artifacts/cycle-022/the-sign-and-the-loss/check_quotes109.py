#!/usr/bin/env python3
"""Check 109: find every passage the check quotes in the text of the source it is quoted from, and hold the Red List
categories used by the page against the Red List's own published table.

    python3 check_quotes109.py DIR

DIR holds the sources as text (not committed: third-party documents). Whitespace, hyphens and quotation marks are
normalised; nothing else is. Writes quotes109.json. Standard library only.
"""
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
FILES = {"GCRMN25": "gcrmn25.txt", "CAR25": "car25.txt", "GA03": "ga03.txt", "DE12": "de12.txt", "BS07": "bs07.txt",
         "GL94": "gl94abs.txt", "GL18": "gl18am.txt", "ED10": "edgar10.txt", "RLEETP": "rleetp.txt", "RLEETPF": "rlefull.txt",
         "RLEFULL": "rlefull.txt", "RLECAR": "rlecar.txt", "RLEMETH": "Global_Coral_Reef_RLE_Methods_2026.txt",
         "EDGAR10": "edgar10.txt", "GR66": "gr66.txt", "NG41": "ng41.txt", "IUCN26": "iucn26.txt"}


def norm(s):
    s = unicodedata.normalize("NFKC", s)
    s = re.sub("[\u2010-\u2015\u2212]", "-", s)
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    return re.sub(r"\s+", "", re.sub(r"-\s+", "-", s)).lower()


def walk(o, path=""):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ("quote", "quote2") and v:
                yield path + "/" + k, v
            else:
                yield from walk(v, f"{path}/{k}")
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, f"{path}/{i}")


def main(d):
    cache, out = {}, []

    def text(doc):
        if doc not in cache:
            raw = open(os.path.join(d, FILES[doc]), encoding="utf-8", errors="replace").read()
            cache[doc] = norm(re.sub(r"\n?=+ ?PAGE.*?\n", "\n", raw))
        return cache[doc]

    codes = json.load(open(os.path.join(HERE, "codes109.json")))
    todo = [("codes109", x["doc"], x["id"] + p, q) for x in codes["records"] if x["doc"] != "AIMS" for p, q in walk(x)]
    todo += [("codes109", x["doc"], x["id"], x["quote"]) for x in codes["passages"]]
    for part in "ABC":
        for x in json.load(open(os.path.join(HERE, f"blind109-{part}.json"))):
            if "doc" in x:
                todo += [(f"blind109-{part}", x["doc"], x["extent"] + p, q) for p, q in walk(x)]
    for where, doc, at, q in todo:
        out.append({"in": where, "doc": doc, "at": at, "found": norm(q) in text(doc)})
    missing = [o for o in out if not o["found"]]

    # the categories of criterion A1, read from the published table (first category column of each row)
    table = {}
    for line in open(os.path.join(d, "Global_Coral_Reef_RLE_Results_by_Ecoregion.txt"), encoding="utf-8"):
        m = re.match(r"\s*(\S.*?)\s{2,}(LC|NT|VU|EN|CR|CO|DD|NE)\b", line)
        if m:
            table[norm(m.group(1))] = m.group(2)
    mine = {norm(e[0]): c for c, v in json.load(open(os.path.join(HERE, "data109", "rle-a1.json")))["categories"].items() for e in v["ecoregions"]}
    wrong = sorted(k for k in mine if table.get(k) != mine[k])
    json.dump({"date": "2026-12-22", "passages": len(out), "found": len(out) - len(missing), "missing": missing,
               "a1_rows": len(mine), "a1_agree": len(mine) - len(wrong), "a1_differ": wrong, "checked": out},
              open(os.path.join(HERE, "quotes109.json"), "w"), indent=1, ensure_ascii=False)
    print(len(out), "passages,", len(missing), "missing;", len(mine), "ecoregions,", len(wrong), "differ")
    for o in missing:
        print(o)
    print(wrong)


main(sys.argv[1])
