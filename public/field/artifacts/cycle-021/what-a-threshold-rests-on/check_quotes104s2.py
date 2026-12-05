"""Study 104, state 2 -- find every quoted passage of codes104s2.json word for word in the document it is quoted from.

Same normalisation as check_quotes104.py (pdftotext page by page; line-break hyphens before a lower-case letter joined;
white space collapsed; typographic apostrophes read as plain). Supplement lines are looked up in AM22-SM; the passages
that changed a bound later are looked up in the document they name. Writes quotes104s2.json; exits non-zero on a miss.
Usage: python3 check_quotes104s2.py <cache directory>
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
    s = s.replace("’", "'").replace("‘", "'").replace("­", "").replace("˚", "°")
    return re.sub(r"\s+", " ", s).strip()


def loose(s):
    """Hyphen-blind form: letters, digits and signs only. The supplement's text layer drops hyphens at some line
    breaks ('~1-' + '1.5' reads '~11.5'; 'self-' + 'sustained' reads 'selfsustained'); this form compares the
    passage with hyphens and white space removed on both sides, and the record says which form found it."""
    return re.sub(r"[\s\-\u00ad\u2010\u2011\u2013]", "", norm(s))


def main():
    cache = Path(sys.argv[1])
    src = json.loads((HERE / "sources104.json").read_text())
    codes = json.loads((HERE / "codes104s2.json").read_text())
    text, out, bad = {}, [], 0
    for doc, name in FILES.items():
        f = cache / name
        sha = hashlib.sha256(f.read_bytes()).hexdigest()
        if sha != src["documents"][doc]["sha256"]:
            print(f"FAIL {doc}: SHA-256 {sha} differs from the record")
            bad += 1
        raw = subprocess.run(["pdftotext", "-q", str(f), "-"], capture_output=True, text=True, check=True).stdout
        text[doc] = [norm(p) for p in raw.split("\f")]
        lay = subprocess.run(["pdftotext", "-q", "-layout", str(f), "-"], capture_output=True, text=True, check=True).stdout
        text[doc + ":loose"] = [loose(a) + " | " + loose(b) for a, b in zip(raw.split("\f"), lay.split("\f"))]

    def find(doc, q, where):
        nonlocal bad
        qn = norm(q)
        hits = [i + 1 for i, p in enumerate(text[doc]) if qn in p]
        form = "strict"
        if not hits:
            ql = loose(q)
            hits = [i + 1 for i, p in enumerate(text[doc + ":loose"]) if ql in p]
            form = "hyphen-blind"
        out.append({"where": where, "doc": doc, "quote": q, "pages": hits, "form": form})
        if not hits:
            bad += 1
            print(f"FAIL not found in {doc}: {where}: {q[:100]}")

    for e in codes["elements"]:
        for ln in e["lines"]:
            find("AM22-SM", ln["quote"], f"{e['id']} {ln['id']}")
            if ln.get("also_quote"):
                find("AM22-SM", ln["also_quote"], f"{e['id']} {ln['id']} (also)")
        for k, w in e["bound_words"].items():
            find("AM22-SM", w, f"{e['id']} words {k}")
        if e.get("s2_printed"):
            find("AM22-SM", e["s2_printed"]["quote"], f"{e['id']} printed in S2")
        for c in e.get("in_force_changes", []):
            find(c["doc"], c["quote"], f"{e['id']} in force {c['bound']}")
            if c.get("basis_quote"):
                find(c["doc"], c["basis_quote"], f"{e['id']} in force {c['bound']} basis")
    for a in codes.get("answers", []):
        for q in a["quotes"]:
            find(q["doc"], q["quote"], f"answer {a['id']}")
    for r in codes.get("rulings", []):
        if r.get("quote"):
            find(r["doc"], r["quote"], f"ruling {r['id']}")
    (HERE / "quotes104s2.json").write_text(json.dumps({"checked": len(out), "failed": bad, "quotes": out}, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(out)} quotes checked, {bad} failed, {sum(1 for o in out if o['form'] == 'hyphen-blind')} found hyphen-blind")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
