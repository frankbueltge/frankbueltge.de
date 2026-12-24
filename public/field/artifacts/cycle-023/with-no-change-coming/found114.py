"""Reading 114: is every passage the paper quotes in its source, word for word?

  python3 found114.py FOLDER     FOLDER holds the fetched sources under the names in sources114.json

Compared as in found113.py: spaces, quotation marks and line-end hyphens do not count, words do.
"""
import json
import sys
from pathlib import Path

from found113 import HERE, both, plain


def main(folder):
    asked = [(k, d["file"], q) for k, d in json.loads((HERE / "sources114.json").read_text())["documents"].items() for q in d["passages"]]
    seen, bad = {}, 0
    for who, f, q in asked:
        if f not in seen:
            seen[f] = both(Path(folder) / f)
        if plain(q) not in seen[f]:
            bad += 1
            print("NOT FOUND", who, f, repr(q))
    print(f"{len(asked)} passages, {bad} not found")
    return bad


if __name__ == "__main__":
    sys.exit(1 if main(sys.argv[1]) else 0)
