#!/usr/bin/env python3
"""Reading 118: is every passage that the paper and the page lean on in its source, word for word?

    python3 -I found118.py FOLDER      FOLDER holds the fetched sources under the names in sources118.json

Spaces, quotation marks, hyphens and the letters that a PDF joins do not count, words do. Needs pypdf.
"""
import html, json, logging, re, sys, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent


def plain(s):
    s = unicodedata.normalize("NFKC", s).lower()
    return re.sub(r"[\s\-\u2010-\u2015\u00ad\"'“”‘’,.;:]+", "", s)


def text(p):
    if p.suffix == ".pdf":
        from pypdf import PdfReader
        logging.getLogger("pypdf").setLevel(logging.CRITICAL)
        t = " ".join(page.extract_text() for page in PdfReader(p).pages)
        return re.sub(r"(?<=\w)-?\s*\d{1,3}\s+(?=\w)", " ", t) + "|" + t      # once more without the line numbers of a preprint
    t = p.read_text(errors="replace")
    return html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style).*?</\1>", "", t, flags=re.S)))


def main(folder):
    seen, n, bad = {}, 0, 0
    for k, d in json.loads((HERE / "sources118.json").read_text())["documents"].items():
        if d["file"] not in seen:
            seen[d["file"]] = plain(text(Path(folder) / d["file"]))
        for q in d["passages"]:
            n += 1
            if plain(q) not in seen[d["file"]]:
                bad += 1; print("NOT FOUND", k, repr(q))
    print(f"{n} passages, {bad} not found")
    return bad


if __name__ == "__main__":
    sys.exit(1 if main(sys.argv[1]) else 0)
