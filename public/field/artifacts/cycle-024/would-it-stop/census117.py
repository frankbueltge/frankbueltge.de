"""Check 117, the sentences: four readings of the 569 sentences brought together by the rule in CODEBOOK117.md.

Usage: python3 census117.py NOUNS ITEMS     writes data117/census117.json
NOUNS is nouns.tsv of the Atelier (ulysses, artifacts/cycle-024/time-scale-of-interest/data; one reader, 259 rows). ITEMS is the list of texts census116.py makes ("split"), asked for again by work number; "only" holds a sentence whose summary the index has dropped.
Readers 1 and 2: study 116 (data116/marks.json). C and D: data117/marks117.json. What the conductor settled at the source: data117/settled.json.
"""
import csv, difflib, json, sys
from collections import Counter
from pathlib import Path

HERE, SAME = Path(__file__).resolve().parent, .9
read = lambda p: json.loads((HERE / p).read_text())
old, new, settled, c116 = read("data116/marks.json"), read("data117/marks117.json"), read("data117/settled.json"), read("data116/census.json")
C, D = new["C"], new["D"]
AT = {r["id"]: r for r in csv.DictReader(open(sys.argv[1]), delimiter="\t")}
ITEMS = {i["w"]: i for i in json.loads(Path(sys.argv[2]).read_text())}
ROWS = {r["id"]: r for r in c116["rows"]}
SPAN, NO = ("back", "after", "open"), ("asks", "denies")


def kappa(a, b):
    n = len(a); ca, cb = Counter(a), Counter(b)
    same, chance = sum(x == y for x, y in zip(a, b)) / n, sum(ca[k] * cb[k] for k in ca) / n ** 2
    return {"kappa": round((same - chance) / (1 - chance), 2), "same": sum(x == y for x, y in zip(a, b)), "of": n}


took = lambda k: [k in old["reader_1"], bool(old["reader_2"][k]), C[k]["on"] != "-", D[k]["on"] != "-"]
votes = {k: sum(took(k)) for k in C}
isin = lambda k: votes[k] >= 3 or (votes[k] == 2 and settled["set"][k][0] == "in")
missing = [k for k in C if votes[k] == 2 and k not in settled["set"]]
assert not missing, missing

before = {r["id"] for r in c116["rows"] if all(r["by"]) and "same_as" not in r}
twins = {r["id"] for r in c116["rows"] if "same_as" in r}
rows, unsettled = [], []
for k in sorted((k for k in C if isin(k) and k not in twins), key=lambda k: k not in before):
    w, h = k.split(".")
    s = ROWS[k]["sentence"] if k in ROWS else (ITEMS[w]["S"][int(h)] if ITEMS[w]["S"] else ITEMS[w]["only"][h]).strip()
    if k not in before and any(difflib.SequenceMatcher(None, s.lower(), r["s"].lower(), autojunk=False).ratio() >= SAME for r in rows):
        twins.add(k)
        continue
    c, d, first = C[k], D[k], old["reader_1"].get(k) or old["reader_2"][k] or {}
    on = {x["on"] for x in (c, d)} - {"-"}
    if votes[k] == 2:
        el = settled["set"][k][1]
    elif len(on) == 1:
        el = on.pop()
    else:                                                   # C and D differ: the letter a first reader also gave
        el = first.get("el") if first.get("el") in on else settled["on"][k][0]
    r = {"id": k, "el": el, "votes": votes[k], "was_counted": k in before, "title": ITEMS[w]["title"], "year": ITEMS[w]["year"], "doi": ITEMS[w]["doi"], "s": s}
    # how long
    cs, ds = (x.get("span_of") in SPAN for x in (c, d))
    if cs and ds and c["span_of"] == d["span_of"]:
        r["span"], r["times"] = c["span"], c["span_of"]
    elif cs or ds or (cs and ds):
        if k not in settled["span"]:
            unsettled.append((k, "span", c, d))
        elif settled["span"][k][1]:
            r["span"], r["times"] = settled["span"][k][:2]
    r["span_both"], r["span_either"] = int(cs and ds), int(cs or ds)
    takes = [x["span"] for x in (c, d) if x.get("span_of") == "takes"]
    if takes and "times" not in r:
        r["takes"] = takes[0]; r["takes_both"] = int(len(takes) == 2)
    # whom
    t, hit = [x["whom"] for x in (c, d) if x.get("whom_is") == "time"], [x["whom"] for x in (c, d) if x.get("whom_is") == "hit"]
    if len(t) == 1 and votes[k] > 2:
        unsettled.append((k, "whom", c, d))
    if t:
        r["whom"] = t[0]
    elif hit:
        r["hit"], r["hit_both"] = hit[0], int(len(hit) == 2)
    # claim, goes on, not back: the majority of C, D and the Atelier; the conductor where the Atelier has no code
    for f, mine in (("no", [x.get("claim") in NO for x in (c, d)]), ("runs_on", [bool(x.get("runs_on")) for x in (c, d)]), ("not_back", [bool(x.get("not_back")) for x in (c, d)])):
        got = mine + ([bool(AT[k]["asks" if f == "no" else f])] if k in AT else [])
        if len(got) == 2 and got[0] != got[1]:
            key = {"no": "claim"}.get(f, f)
            if k in settled[key]:
                got = [settled[key][k] in NO if f == "no" else settled[key][k]]
            else:
                unsettled.append((k, f, c, d)); continue
        r[f] = int(sum(got) * 2 > len(got))
    if r.get("no"):
        r["claim"] = "denies" if "denies" in (c.get("claim"), d.get("claim")) else "asks"
        r["runs_on"] = r["not_back"] = 0
    rows.append(r)
for u in unsettled:
    print("TO SETTLE", u)
assert not unsettled

both = [k for k in C if C[k]["on"] != "-" and D[k]["on"] != "-"]
withat = [k for k in both if k in AT]
is_ = {"for how long": lambda x: x.get("span_of") in SPAN, "by whose time": lambda x: x.get("whom_is") == "time", "who is hit": lambda x: x.get("whom_is") == "hit", "asks or denies": lambda x: x.get("claim") in NO,
       "goes on": lambda x: bool(x.get("runs_on")), "does not come back": lambda x: bool(x.get("not_back"))}
atelier = {"asks or denies": "asks", "goes on": "runs_on", "does not come back": "not_back"}
agree = {"C and D": {"takes the sentence": kappa(*[[q[k]["on"] != "-" for k in C] for q in (C, D)]), "what a span times": kappa(*[[q[k]["span_of"] for k in both if all(x[k].get("span_of") for x in (C, D))] for q in (C, D)]),
                     **{n: kappa(*[[f(q[k]) for k in both] for q in (C, D)]) for n, f in is_.items()}},
         "first readers": {f"{a} and {b}": kappa([took(k)[i] for k in C], [q[k]["on"] != "-" for k in C]) for i, a in enumerate("12") for b, q in (("C", C), ("D", D))},
         "Atelier": {n: {b: kappa([bool(AT[k][f]) for k in withat], [is_[n](q[k]) for k in withat]) for b, q in (("C", C), ("D", D))} for n, f in atelier.items()}}
n = len(rows)
share = lambda f: {"n": sum(bool(f(r)) for r in rows), "of": n, "per_100": round(sum(bool(f(r)) for r in rows) / n * 100, 1)}
silent = lambda r: not (r.get("times") or r.get("whom") or r["no"] or r["runs_on"] or r["not_back"])
out = {"sentences": len(old["reader_2"]), "read_again": len(C), "summary_lost": len(new["summary_lost_not_read"]), "votes": {str(v): sum(x == v for x in votes.values()) for v in range(5)},
       "two_against_two": {"in": sum(v[0] == "in" for v in settled["set"].values()), "out": sum(v[0] == "out" for v in settled["set"].values())},
       "counted": n, "counted_before": len(before), "stayed": sum(r["was_counted"] for r in rows), "came_in": sum(not r["was_counted"] for r in rows), "texts": len({r["id"].split(".")[0] for r in rows}),
       "how_long": {**share(lambda r: r.get("times")), "texts": len({r["id"].split(".")[0] for r in rows if r.get("times")}), "both_readers": sum(r["span_both"] for r in rows), "either": sum(r["span_either"] for r in rows),
                    "times": {t: sum(r.get("times") == t for r in rows) for t in SPAN}},
       "takes": share(lambda r: r.get("takes")), "by_whose_time": share(lambda r: r.get("whom")), "who_is_hit": {**share(lambda r: r.get("hit")), "both_readers": sum(r.get("hit_both", 0) for r in rows)},
       "asks_or_denies": {**share(lambda r: r["no"]), "denies": sum(r.get("claim") == "denies" for r in rows)}, "goes_on": share(lambda r: r["runs_on"]), "does_not_come_back": share(lambda r: r["not_back"]),
       "goes_on_and_not_back": share(lambda r: r["runs_on"] and r["not_back"]), "only_the_word": share(silent),
       "by_element": {el: {"n": sum(r["el"] == el for r in rows), "how_long": sum(r["el"] == el and bool(r.get("times")) for r in rows), "by_whose_time": sum(r["el"] == el and bool(r.get("whom")) for r in rows)} for el in "AGIPB"},
       "since_2025": {"n": sum((r["year"] or 0) >= 2025 for r in rows), "how_long": sum((r["year"] or 0) >= 2025 and bool(r.get("times")) for r in rows)},
       "agreement": agree}
q = out["how_long"]
out["P229"] = {"under_one_in_ten": q["per_100"] < 10, "open_of_those": [q["times"]["open"], q["n"]], "half_or_more_open": q["times"]["open"] * 2 >= q["n"], "verdict": "held" if q["per_100"] < 10 and q["times"]["open"] * 2 >= q["n"] else "failed"}
print(json.dumps(out, indent=1))
print("left the set:", [k for k in before if not isin(k)])
(HERE / "data117/census117.json").write_text(json.dumps({**out, "rows": rows}, ensure_ascii=False, indent=0) + "\n")
