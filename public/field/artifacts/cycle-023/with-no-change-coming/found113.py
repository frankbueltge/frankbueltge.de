"""Check 113: is every quotation of the check in its source, word for word?

  python3 found113.py FOLDER     FOLDER holds the fetched sources under the names in sources113.json

Three sets: the passages of the second readers (blind113-A.json, blind113-B.json), the quotations of the nine statements the
check added (codes113.json), and the passages the page leans on (sources113.json). Compared as in found112.py.
"""
import json
import subprocess
import sys
from pathlib import Path

from found112 import plain, text

HERE = Path(__file__).resolve().parent
read = lambda f: json.loads((HERE / f).read_text())


def quotes(x):
    """Every passage in a reader's answer; "none found" and what follows it is an answer, not a passage."""
    if isinstance(x, dict):
        for k, v in x.items():
            if (k == "quote" or k.endswith("_quote")) and isinstance(v, str):
                if v and not v.lower().startswith(("none", "api search result")):
                    yield v
            else:
                yield from quotes(v)
    elif isinstance(x, list):
        for v in x:
            yield from quotes(v)


def both(p):
    """A document's text; of a PDF also as laid out on the page, for passages out of tables."""
    laid = subprocess.run(["pdftotext", "-layout", str(p), "-"], capture_output=True, text=True, check=True).stdout if p.suffix == ".pdf" else ""
    return plain(text(p)) + "|" + plain(laid)


def wanted(src):
    """Who quotes, the files it may stand in, the words."""
    asked = []
    for f in ("blind113-A.json", "blind113-B.json"):
        for r in read(f)["statements"]:
            parts = dict.fromkeys(part for q in quotes(r) for part in q.replace('\\"', '"').split(" || "))
            asked += [("second reader " + r["id"], src["second_readers_files"][r["id"]], q) for q in parts]
    asked += [("added " + a["id"], [src["documents"][q["doc"]]["file"]], q["q"]) for a in read("codes113.json")["added"] for q in a["quotes"]]
    asked += [("page " + k, [d["file"]], q) for k, d in src["documents"].items() for q in d.get("passages", [])]
    return asked


def main(folder):
    asked, seen, bad = wanted(read("sources113.json")), {}, 0
    for who, files, q in asked:
        for f in files:
            if f not in seen:
                seen[f] = both(Path(folder) / f)
        if not any(plain(q) in seen[f] or all(plain(row) in seen[f] for row in q.split("\n")) for f in files):   # a table: row by row
            bad += 1
            print("NOT FOUND", who, files, repr(q[:140]))
    print(f"{len(asked)} quotations, {bad} not found")
    return bad


if __name__ == "__main__":
    sys.exit(1 if main(sys.argv[1]) else 0)
