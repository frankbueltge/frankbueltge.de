"""Check 105 -- find every passage the four blind readers quoted, word for word, in the document it is quoted from.

Same normalisation as check_quotes104s2.py (pdftotext page by page; line-break hyphens before a lower-case letter
joined; white space collapsed; typographic apostrophes read as plain), with the same hyphen-blind second form for the
supplement's text layer, recorded per passage. A passage of reader C names no document: it is looked up in the
supplement first, then in AM22's main text. Checks each document's SHA-256 against sources104.json first. Writes
quotes105.json; exits non-zero on a miss.
Usage: python3 check_quotes105.py <cache directory holding the five PDFs>
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FILES = {"R25": "gtpr2025.pdf", "B26": "cryo2026.pdf", "R23": "gtpr2023.pdf", "AM22": "amck2022.pdf", "AM22-SM": "amck_sm.pdf"}


def norm(s):
    s = re.sub(r"-\n(?=[a-z])", "", s)
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u00ad", "").replace("\u02da", "\u00b0")
    return re.sub(r"\s+", " ", s).strip()


def loose(s):
    return re.sub(r"[\s\-\u00ad\u2010\u2011\u2013]", "", norm(s))


def main():
    cache = Path(sys.argv[1])
    src = json.loads((HERE / "sources104.json").read_text())
    text, out, bad = {}, [], 0
    for doc, name in FILES.items():
        f = cache / name
        sha = hashlib.sha256(f.read_bytes()).hexdigest()
        if sha != src["documents"][doc]["sha256"]:
            print(f"FAIL {doc}: SHA-256 {sha} differs from the record")
            bad += 1
        raw = subprocess.run(["pdftotext", "-q", str(f), "-"], capture_output=True, text=True, check=True).stdout
        text[doc] = [norm(p) for p in raw.split("\f")]
        text[doc + ":loose"] = [loose(p) for p in raw.split("\f")]

    def find(docs, q, where):
        nonlocal bad
        if not q:
            return
        for doc in docs:
            qn = norm(q)
            hits = [i + 1 for i, p in enumerate(text[doc]) if qn in p]
            form = "strict"
            if not hits:
                ql = loose(q)
                hits = [i + 1 for i, p in enumerate(text[doc + ":loose"]) if ql in p]
                form = "hyphen-blind"
            if hits:
                out.append({"where": where, "doc": doc, "quote": q, "pages": hits, "form": form})
                return
        bad += 1
        out.append({"where": where, "doc": "/".join(docs), "quote": q, "pages": [], "form": "not found"})
        print(f"FAIL not found in {'/'.join(docs)}: {where}: {q[:100]}")

    a = json.loads((HERE / "blind105-A.json").read_text())
    for e in a["elements"]:
        for p in e["threshold"].get("passages", []):
            find([p["doc"]], p["quote"], f"A {e['id']} threshold")
        for c in e.get("changed", []):
            find([c["doc"]], c["quote"], f"A {e['id']} changed {c['number']}")
        for p in e["basis"].get("passages", []):
            find([p["doc"]], p["quote"], f"A {e['id']} basis {p['line']}")
    for r in a.get("rulings", []):
        find([r["doc"]], r.get("quote"), f"A ruling {r['id']}")

    b = json.loads((HERE / "blind105-B.json").read_text())
    for c in b["calls"]:
        find([c["doc"]], c["quote"], f"B {c['id']}")
    for r in b.get("rulings", []):
        find([r["doc"]] if r.get("doc") in FILES else ["R25", "B26"], r.get("quote"), f"B ruling {r['id']}")

    for who in ("C1", "C2"):
        c = json.loads((HERE / f"blind105-{who}.json").read_text())
        for e in c["elements"]:
            find(["AM22-SM", "AM22"], e["definition"]["quote"], f"{who} {e['id']} definition")
            if e.get("s2_printed"):
                find(["AM22-SM", "AM22"], e["s2_printed"].get("quote"), f"{who} {e['id']} printed in S2")
            for ln in e["lines"]:
                find(["AM22-SM", "AM22"], ln["quote"], f"{who} {e['id']} line {ln['n']}")
        for r in c.get("rulings", []):
            find(["AM22-SM", "AM22"], r.get("quote"), f"{who} ruling {r['id']}")

    summary = {"checked": len(out), "found": sum(1 for o in out if o["pages"]),
               "hyphen_blind": sum(1 for o in out if o["form"] == "hyphen-blind"), "missing": bad}
    (HERE / "quotes105.json").write_text(json.dumps({"summary": summary, "quotes": out}, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps(summary))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
