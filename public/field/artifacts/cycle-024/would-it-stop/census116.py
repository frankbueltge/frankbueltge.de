"""Study 116, the census: sentences that call the loss of an ice sheet or of permafrost irreversible, and what they add.

Usage: python3 census116.py fetch RAWDIR    asks OpenAlex for the works (once, 2026-12-25) and keeps the answer in RAWDIR/works.json
       python3 census116.py split RAWDIR    cuts the abstracts into sentences: RAWDIR/items.json (not committed: whole abstracts)
       python3 census116.py merge RAWDIR    joins the two readers' marks (data116/marks.json) to the sentences: data116/census.json
Rules are fixed in PREDICTIONS116.md. The marks are readings, not output of a rule: reader 1 is the author of the study, reader 2 a second
machine reader who was given the sentences and the rules and saw no other marks. Only the standard library is needed.
"""
import difflib, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEARCH = '(irreversible OR irreversibly OR irreversibility) AND ("ice sheet" OR permafrost)'
FIELDS = "id,doi,title,publication_year,publication_date,type,language,cited_by_count,authorships,abstract_inverted_index"
SAME = .9                                                   # two sentences at least this alike count once


def fetch(raw):
    out, page = [], 1
    while True:
        q = urllib.parse.urlencode({"filter": "title_and_abstract.search:" + SEARCH, "per-page": 100, "page": page, "select": FIELDS})
        got = json.load(urllib.request.urlopen("https://api.openalex.org/works?" + q, timeout=60))["results"]
        if not got:
            break
        out, page = out + got, page + 1
        time.sleep(1)
    (raw / "works.json").write_text(json.dumps(out))


def abstract(w):
    at = {i: word for word, places in (w["abstract_inverted_index"] or {}).items() for i in places}
    return " ".join(at[i] for i in sorted(at))


END = re.compile(r'(?<!\bal)(?<!\be\.g)(?<!\bi\.e)(?<!\bca)(?<!\bFig)(?<!\bvs)(?<!\bapprox)(?<=[.!?])["”)]?\s+(?=["“(]?[A-Z0-9])')


def split(raw):
    seen, items, left = set(), [], {"no abstract": 0, "not English": 0, "same title again": 0}
    for w in sorted(json.loads((raw / "works.json").read_text()), key=lambda w: (w["publication_date"] or "", w["id"])):
        a, title = abstract(w), re.sub(r"\W+", " ", (w["title"] or "").lower()).strip()
        if not a:
            left["no abstract"] += 1
        elif len(re.findall(r"\b(the|of|and|is|to)\b", a)) / len(a.split()) < .08:
            left["not English"] += 1
        elif title in seen:
            left["same title again"] += 1
        else:
            seen.add(title)
            s = END.split(a)
            items.append({"w": w["id"].split("/")[-1], "doi": w["doi"], "title": w["title"], "year": w["publication_year"], "type": w["type"],
                          "S": s, "hit": [i for i, x in enumerate(s) if re.search("irreversib", x, re.I)]})
    (raw / "items.json").write_text(json.dumps(items))
    print(len(items), "texts", left, sum(len(i["hit"]) for i in items), "sentences")


def merge(raw):
    items = {i["w"]: i for i in json.loads((raw / "items.json").read_text())}
    m, rows, kept = json.loads((HERE / "data116/marks.json").read_text()), [], []
    first, second = m["reader_1"], m["reader_2"]
    order = [f"{w}.{h}" for w, i in items.items() for h in i["hit"]]
    assert set(order) == set(second)
    for key in order:
        a, b = first.get(key), second[key]
        if not a and not b:
            continue
        w, h = key.split(".")
        i, s = items[w], items[w]["S"][int(h)].strip()
        row = {"id": key, "doi": i["doi"], "title": i["title"], "year": i["year"], "element": (a or b)["el"], "by": [bool(a), bool(b)],
               "sentence": s, "years": [int(bool(x and x.get("years"))) for x in (a, b)], "whom": [int(bool(x and x.get("whom"))) for x in (a, b)],
               "loss": [int(bool(x and x.get("loss"))) for x in (a, b)]}
        if key in m["spans"]:
            row["span"] = m["spans"][key]
        if key in m["people"]:
            row["people"] = m["people"][key]
        if a and b:
            for k in kept:
                if difflib.SequenceMatcher(None, s.lower(), k["sentence"].lower(), autojunk=False).ratio() >= SAME:
                    row["same_as"] = k["id"]
                    break
            else:
                kept.append(row)
        rows.append(row)
    out = {"search": SEARCH, "asked": "2026-12-25", "works": 573, "left_out": {"no abstract": 75, "not English": 8, "same title again": 23},
           "texts": len(items), "sentences_with_the_word": len(order), "texts_with_a_counted_sentence": len({k["id"].split(".")[0] for k in kept}), "rows": rows}
    (HERE / "data116/census.json").write_text(json.dumps(out, ensure_ascii=False, indent=0) + "\n")
    print(len(rows), "taken by a reader", len(kept), "counted")


if __name__ == "__main__":
    {"fetch": fetch, "split": split, "merge": merge}[sys.argv[1]](Path(sys.argv[2]))
