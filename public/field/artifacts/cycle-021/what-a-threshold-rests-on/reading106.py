#!/usr/bin/env python3
"""Reading 106 (session 306, 2026-12-18): the two offers of 17 December, answered.

Reads codes106.json (the conductor's codes) and, when given, blind106.json (a convened reader's), checks every
quotation word for word in the documents as fetched, and writes results106.json.

Part A: every passage of the 2025 report that states the warming reached so far as a number, with its period and the
body it credits; an attribution is a distinct pair (credited body, period). Part B: the three works the 2022 supplement
cites behind West Antarctica's interglacial line, each coded by what it says happened to the sheet.

Usage: python3 reading106.py <cache directory>
The cache holds gtpr2025.pdf and amck_sm.pdf (SHA-256 in sources104.json) and the three record files named in
sources106 below. None of them is carried in this repository.
"""
import hashlib
import html
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent

SOURCES106 = {
    "R25": {"file": "gtpr2025.pdf", "sha256": "947297c20a95f3c4c372d802ff887256777a4cfa400ed31d0f3c8fbdc77ca89b",
            "url": "https://global-tipping-points.org/download/1418/"},
    "AM22-SM": {"file": "amck_sm.pdf", "sha256": "0beac294c3426a26c0e94215c657143895b95db926d4855b4585172ac120fac3",
                "url": "https://everything.membrane.com/wp-content/uploads/2022/09/trigger-multiple-climate-tipping-points.pdf"},
    "W46": {"file": "w46_crossref.json", "sha256": "f28db2b8d7afec2765f8c77c5d08a9b7ad4085fc41ef6d09ea9ea0b99167bc05",
            "url": "https://api.crossref.org/works/10.1073/pnas.1902469117", "doi": "https://doi.org/10.1073/pnas.1902469117"},
    "W50": {"file": "w50.html", "sha256": "d8b358f631d840a4bb4227e1508e2d4e83cf5a2e0a7f957b38bac1ebce344f98",
            "url": "https://www.nature.com/articles/s41586-020-1931-7", "doi": "https://doi.org/10.1038/s41586-020-1931-7"},
    "W120": {"file": "w120.html", "sha256": "3a564e2de89e48de9db1a6ec46ed7d4feafe658f48e64dc4204453b4bfce8a84",
             "url": "https://www.nature.com/articles/nature07809", "doi": "https://doi.org/10.1038/nature07809"},
}


RULINGS = [
    {"id": "R106-1", "field": "period", "on": "A1, p. 8, 'Already at 1.4°C of global warming'", "first": "period none", "reader": "period current",
     "final": "current", "why": "The sentence states the warming at which the reefs are crossing now; 'already' places it in the present. No count moves: the passage carries no citation either way."},
    {"id": "R106-2", "field": "list_entry", "on": "A8, p. 263, the list entry behind 'Copernicus 2025'", "first": "the bulletin on January 2025 (section 4.3's list, p. 370)", "reader": "no list entry (the reader searched one list on pp. 299-300)",
     "final": "the bulletin on January 2025", "why": "The report keeps one reference list per section; section 4.3's list on p. 370 holds the entry, found word for word by this script. The 'Copernicus Climate Change Service' of p. 46 has no entry in the Introduction's list, as both readings say."},
]


def norm(s):
    s = html.unescape(s)
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    s = s.replace("\u2013", "-").replace("\u2014", "-").replace("\u223c", "~")
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def pdf_pages(path):
    info = subprocess.run(["pdfinfo", str(path)], capture_output=True, text=True, check=True).stdout
    n = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    pages = []
    for p in range(1, n + 1):
        t = subprocess.run(["pdftotext", "-q", "-raw", "-f", str(p), "-l", str(p), str(path), "-"],
                           capture_output=True, text=True, check=True).stdout
        pages.append(t)
    return pages


def page_forms(t):
    """The plain form, then a hyphen-blind form (line-end hyphens dropped), as in check_quotes104s2.py."""
    return [norm(t), norm(re.sub(r"-\n", "", t))]


def record_text(name, raw):
    if name == "W46":
        return norm(re.sub(r"<[^>]+>", "", json.loads(raw)["message"]["abstract"]))
    if name == "W50":
        m = re.search(r'id="Abs1-content">(.*?)</div>', raw, re.S)
        return norm(re.sub(r"<[^>]+>", "", m.group(1)))
    if name == "W120":
        m = re.search(r'<meta name="description" content="(.*?)"', raw, re.S)
        return norm(m.group(1))
    raise KeyError(name)


def main():
    cache = Path(sys.argv[1])
    texts, shas = {}, {}
    for name, s in SOURCES106.items():
        f = cache / s["file"]
        b = f.read_bytes()
        shas[name] = hashlib.sha256(b).hexdigest()
        if shas[name] != s["sha256"]:
            sys.exit(f"{name}: SHA-256 differs from the file read on 2026-12-18")
        if f.suffix == ".pdf":
            texts[name] = [page_forms(t) for t in pdf_pages(f)]
        else:
            texts[name] = record_text(name, b.decode("utf-8", errors="replace"))

    def found(doc, quote, page=None):
        q = norm(quote)
        if isinstance(texts[doc], str):
            return q in texts[doc], None
        pages = [page] if page else range(1, len(texts[doc]) + 1)
        for p in pages:
            forms = texts[doc][p - 1]
            for k, form in enumerate(forms):
                if q in form:
                    return True, ("plain" if k == 0 else "hyphen-blind")
        return False, None

    def check_all(codes, who):
        checked = []
        for a in codes["part_a"]:
            ok, form = found("R25", a["quote"], a["page"])
            checked.append({"who": who, "id": a["id"], "doc": "R25", "page": a["page"], "found": ok, "form": form})
        for li in codes.get("part_a_lists", []):
            ok, form = found(li["doc"], li["quote"], li["page"])
            checked.append({"who": who, "id": "list p%d" % li["page"], "doc": li["doc"], "page": li["page"], "found": ok, "form": form})
        b = codes["part_b"]
        for key in ("line", "line2", "definition"):
            if key in b:
                ok, form = found(b[key]["doc"], b[key]["quote"], b[key]["page"])
                checked.append({"who": who, "id": "B " + key, "doc": b[key]["doc"], "page": b[key]["page"], "found": ok, "form": form})
        for w in b["works"]:
            for q in w["quotes"]:
                ok, form = found(w["doc"], q)
                checked.append({"who": who, "id": "B ref %s" % w["ref"], "doc": w["doc"], "found": ok, "form": form,
                                "quote": q[:60]})
        return checked

    def tally(codes):
        a = codes["part_a"]
        credited = sorted({(x["credited"], x["period"]) for x in a if x["credited"] != "none"})
        around_14 = [x for x in a if not x["value"].startswith(">")]
        credited_14 = sorted({(x["credited"], x["period"]) for x in around_14 if x["credited"] != "none"})
        works = codes["part_b"]["works"]
        collapse_record = [w["ref"] for w in works if "collapse" in w["codes"] and not w["model"]]
        modelled = [w["ref"] for w in works if w["model"]]
        # The codebook's rule (PREDICTIONS106.md, B): the defined change if one work states a collapse of the sheet
        # from a record; a part if the works state a collapse of a sector or basin only; otherwise another change.
        if collapse_record:
            sense = "defined"
        elif any("sector collapse" in w["codes"] for w in works):
            sense = "part"
        else:
            sense = "other"
        return {
            "passages": len(a),
            "uncredited": sum(1 for x in a if x["credited"] == "none"),
            "attributions": [list(c) for c in credited],
            "attributions_n": len(credited),
            "attributions_near_1_4": [list(c) for c in credited_14],
            "attributions_near_1_4_n": len(credited_14),
            "works": len(works),
            "collapse_from_a_record": collapse_record,
            "modelled": modelled,
            "line_sense": sense,
        }

    conductor = json.loads((HERE / "codes106.json").read_text())
    out = {"reading": 106, "session": 306, "date": "2026-12-18",
           "sources": {k: {"url": v["url"], "sha256": shas[k], **({"doi": v["doi"]} if "doi" in v else {})}
                       for k, v in SOURCES106.items()}}
    out["checked"] = check_all(conductor, "conductor")
    out["conductor"] = tally(conductor)
    blind_path = HERE / "blind106.json"
    if blind_path.exists():
        blind = json.loads(blind_path.read_text())
        out["checked"] += check_all(blind, "reader")
        out["reader"] = tally(blind)
        def lab(x):
            return re.sub(r"[,.]", "", x).strip()
        ca = {(x["page"], x["period"], lab(x["credited"])) for x in conductor["part_a"]}
        ra = {(x["page"], x["period"], lab(x["credited"])) for x in blind["part_a"]}
        cp = {x["page"] for x in conductor["part_a"]}
        rp = {x["page"] for x in blind["part_a"]}
        cw = {w["ref"]: (sorted(c for c in w["codes"] if c != "model"), w["model"]) for w in conductor["part_b"]["works"]}
        rw = {w["ref"]: (sorted(c for c in w["codes"] if c != "model"), w["model"]) for w in blind["part_b"]["works"]}
        out["agreement"] = {
            "part_a_passages_conductor": len(conductor["part_a"]), "part_a_passages_reader": len(blind["part_a"]),
            "part_a_pages_both": sorted(cp & rp), "part_a_pages_conductor_only": sorted(cp - rp),
            "part_a_pages_reader_only": sorted(rp - cp),
            "part_a_same_period_and_credit": len(ca & ra),
            "part_a_differ": sorted([list(x) for x in ca ^ ra]),
            "part_b_works_same_codes": sum(1 for k in cw if rw.get(k) == cw[k]),
            "part_b_works": len(cw),
        }
        out["rulings"] = RULINGS
    out["quotes"] = {"total": len(out["checked"]), "found": sum(1 for c in out["checked"] if c["found"])}
    c = out["conductor"]
    out["predictions"] = {
        "P196": {"held": c["attributions_near_1_4_n"] >= 3,
                 "count": c["attributions_near_1_4_n"], "all_credited": c["attributions_n"]},
        "P197": {"held": not c["collapse_from_a_record"], "collapse_from_a_record": c["collapse_from_a_record"]},
        "P198": {"held": len(c["modelled"]) >= 2, "modelled": c["modelled"]},
    }
    (HERE / "results106.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps({"quotes": out["quotes"], "predictions": out["predictions"], "conductor": c,
                      "agreement": out.get("agreement")}, ensure_ascii=False, indent=1))
    missing = [x for x in out["checked"] if not x["found"]]
    if missing:
        print("NOT FOUND:", json.dumps(missing, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
