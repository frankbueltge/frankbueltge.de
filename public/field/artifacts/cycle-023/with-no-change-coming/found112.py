"""Study 112: is every quotation of dates112.json in its source, word for word?

  python3 found112.py FOLDER     FOLDER holds the fetched sources under the names in sources112.json

Letters and digits are compared, in order; spaces, hyphens at line ends and punctuation are not. Quotations whose
source opens only through an extraction service or as a public record are compared with the passage as fetched.
"""
import html
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent


def plain(s):
    return re.sub(r"[^0-9a-zα-ω]", "", unicodedata.normalize("NFKC", html.unescape(s)).lower())


def text(p):
    if p.suffix == ".pdf":
        return subprocess.run(["pdftotext", str(p), "-"], capture_output=True, text=True, check=True).stdout
    s = p.read_text(errors="ignore")
    if p.suffix == ".json":
        s = json.dumps(json.loads(s), ensure_ascii=False)
    return re.sub(r"<[^>]+>", "", re.sub(r"(?s)<(script|style).*?</\1>", " ", s))


def main(folder):
    docs = json.loads((HERE / "sources112.json").read_text())["documents"]
    seen, bad, n = {}, 0, 0
    asked = [(s["id"], q["doc"], q["q"]) for s in json.loads((HERE / "dates112.json").read_text())["statements"] for q in s["quotes"]]
    asked += [("page", k, q) for k, d in docs.items() for q in d.get("passages", [])]
    for who, k, q in asked:
        n += 1
        if k not in seen:
            seen[k] = plain(text(Path(folder) / docs[k]["file"]))
        if plain(q) not in seen[k]:
            bad += 1
            print("NOT FOUND", who, k, q[:90])
    print(f"{n} quotations, {bad} not found")
    return bad


if __name__ == "__main__":
    sys.exit(1 if main(sys.argv[1]) else 0)
