"""Check 100 (session 298): every passage the blind readers quote, looked up word for word in the text each reader saved.

Usage: python3 check_quotes100.py <readers' directory, holding texts-R1/, texts-R2/, texts-R3/>
Reads blind100-R1.json, blind100-R2.json and blind100-R3.json beside this script; for each passage finds the reader's
saved file through the `texts` list (key -> file) and looks the passage up with whitespace collapsed, typographic
quotes and dashes read as plain ones, a hyphen broken across a line end joined, and backslash escapes of extraction
copies dropped; nothing else is normalised. Also checks the file's SHA-256 against the reader's record. A text read
through an extraction service is marked `byte_checkable: false`. The saved texts are not carried in this repository.
Writes quotes100.json beside this script.
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FILES = ["blind100-R1.json", "blind100-R2.json", "blind100-R3.json"]
TR = str.maketrans({"‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-",
                    " ": " ", " ": " ", " ": " "})


def norm(s):
    s = s.translate(TR)
    s = re.sub(r"-\s*\n\s*", "-", s)
    s = s.replace("\\", "")
    return re.sub(r"\s+", " ", s).strip()


def quotes(x, path=""):
    if isinstance(x, dict):
        if "text" in x and "src" in x and isinstance(x["text"], str):
            yield path, x
        for k, v in x.items():
            yield from quotes(v, path + "/" + k)
    elif isinstance(x, list):
        for i, v in enumerate(x):
            yield from quotes(v, path + "/" + str(i))


def main(base):
    items = []
    for f in FILES:
        d = json.load(open(os.path.join(HERE, f), encoding="utf-8"))
        rd = os.path.join(base, "texts-" + d["reader"])
        texts = {}
        for t in d["texts"]:
            p = os.path.join(rd, t["file"])
            raw = open(p, "rb").read()
            texts[t["key"]] = {"text": norm(raw.decode("utf-8", "replace")), "how": t["how"],
                               "sha_ok": hashlib.sha256(raw).hexdigest() == t.get("sha256")}
        for r in d["duties"]:
            for path, q in quotes(r):
                t = texts.get(q["src"])
                nq = norm(q["text"])
                items.append({"reader": d["reader"], "id": r["id"], "at": path, "src": q["src"],
                              "found": bool(t) and nq in t["text"], "words": len(nq.split()),
                              "byte_checkable": bool(t) and t["how"] != "extraction",
                              "file_hash_as_recorded": bool(t) and t["sha_ok"]})
    # the conductor's passages in recon100.json, src "R<n>:<key>", looked up in that reader's saved text
    rec = json.load(open(os.path.join(HERE, "recon100.json"), encoding="utf-8"))
    alltexts = {}
    for f in FILES:
        d = json.load(open(os.path.join(HERE, f), encoding="utf-8"))
        for t in d["texts"]:
            raw = open(os.path.join(base, "texts-" + d["reader"], t["file"]), "rb").read()
            alltexts[d["reader"] + ":" + t["key"]] = (norm(raw.decode("utf-8", "replace")), t["how"])
    for path, q in quotes(rec):
        t = alltexts.get(q["src"])
        nq = norm(q["text"])
        items.append({"reader": "conductor", "id": path.split("/")[1], "at": path, "src": q["src"],
                      "found": bool(t) and nq in t[0], "words": len(nq.split()),
                      "byte_checkable": bool(t) and t[1] != "extraction", "file_hash_as_recorded": True})
    res = {"what": "Quote check of check 100: each passage of the three blind readers looked up in the text the reader "
                   "saved, and each passage of the conductor's reconciliation in the reader's text it names "
                   "(check_quotes100.py).",
           "n": len(items), "found": sum(i["found"] for i in items),
           "over_40_words": sum(i["words"] > 40 for i in items),
           "not_byte_checkable": sum(not i["byte_checkable"] for i in items),
           "hash_mismatch": sum(not i["file_hash_as_recorded"] for i in items), "items": items}
    json.dump(res, open(os.path.join(HERE, "quotes100.json"), "w"), indent=1, ensure_ascii=False)
    print(res["found"], "of", res["n"], "found;", res["over_40_words"], "over 40 words;", res["not_byte_checkable"],
          "not byte-checkable;", res["hash_mismatch"], "hash mismatches")
    for i in items:
        if not i["found"] or i["words"] > 40:
            print("  ", i["reader"], i["id"], i["at"], i["src"], "found" if i["found"] else "MISSING", i["words"])


if __name__ == "__main__":
    main(sys.argv[1])
