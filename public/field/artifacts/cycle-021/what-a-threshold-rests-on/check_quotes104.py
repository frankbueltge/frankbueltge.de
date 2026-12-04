"""Study 104 -- find every quoted passage of codes104.json in the document it is quoted from, word for word.

The documents are not carried in this repository (sources104.json gives their addresses and SHA-256). Fetch them into
a cache directory under the names below, then run:  python3 check_quotes104.py <cache directory>
Text is taken page by page with pdftotext (poppler); line-break hyphens before a lower-case letter are joined, white
space is collapsed and typographic apostrophes are read as plain ones. Writes quotes104.json: each quote with the page
(of the PDF file) it stands on, or a failure. Exits non-zero if any quote is not found.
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
    s = s.replace("’", "'").replace("‘", "'").replace("­", "")
    return re.sub(r"\s+", " ", s).strip()


def pages(pdf):
    raw = subprocess.run(["pdftotext", "-q", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    return [norm(p) for p in raw.split("\f")]


def main():
    cache = Path(sys.argv[1])
    codes = json.loads((HERE / "codes104.json").read_text())
    src = json.loads((HERE / "sources104.json").read_text())
    text, out, bad = {}, [], 0
    for doc, name in FILES.items():
        f = cache / name
        sha = hashlib.sha256(f.read_bytes()).hexdigest()
        want = src["documents"][doc]["sha256"]
        if sha != want:
            print(f"FAIL {doc}: SHA-256 {sha} is not the recorded {want}")
            bad += 1
        text[doc] = pages(f)

    def find(doc, q, where):
        nonlocal bad
        qn = norm(q)
        hits = [i + 1 for i, p in enumerate(text[doc]) if qn in p]
        out.append({"where": where, "doc": doc, "quote": q, "pages": hits})
        if not hits:
            bad += 1
            print(f"FAIL not found in {doc}: {where}: {q[:90]}")

    for r in codes["rulings"]:
        if r.get("quote"):
            find(r["doc"], r["quote"], f"ruling {r['id']}")
    for e in codes["elements"]:
        t = e["threshold"]
        find(t["doc"], t["quote"], f"{e['id']} threshold")
        if t.get("changed_quote"):
            find(t["changed_doc"], t["changed_quote"], f"{e['id']} changed")
        for p in e["basis"]["passages"]:
            find(p["doc"], p["quote"], f"{e['id']} basis {p['line']}")
    for c in codes["calls"]:
        find(c["doc"], c["quote"], f"call {c['id']}")
        if c.get("ground_quote"):
            find(c["doc"], c["ground_quote"], f"call {c['id']} ground")
    (HERE / "quotes104.json").write_text(json.dumps({"checked": len(out), "failed": bad, "quotes": out}, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(out)} quotes checked, {bad} failed")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
