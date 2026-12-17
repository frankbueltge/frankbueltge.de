#!/usr/bin/env python3
"""Check 105: the reconciled codes of study 104 (codes105.json).

Inputs: the first coding (codes104.json, codes104s2.json), the four blind readers (blind105-A/B/C1/C2.json), the
agreement (agree105.json) and the Atelier's sense codes (atelier-sense105.json). Every disagreement agree105.py found
was read again by the conductor against the documents; each decision below carries its reason. Nothing here is
counted; build105.py counts from the file this writes. Run: python3 reconcile105.py
"""
import copy
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load(name):
    return json.loads((HERE / name).read_text())


RULINGS = [
    {"id": "R17", "on": "calls outside the Earth system",
     "ruling": "Positive tipping points in society and technology (car travel, solar and wind power) are not tipping "
               "elements of the Earth system. Reader B recorded two such passages; they are kept here and counted "
               "nowhere."},
    {"id": "R18", "on": "a crossing in the past",
     "ruling": "A passage that says an element crossed its tipping point in the past is a call. It is counted, with "
               "`what` marked historical, and named apart wherever calls are counted (the Subpolar Gyre in the "
               "fourteenth century, call C37)."},
    {"id": "R19", "on": "the briefing's table",
     "ruling": "Each cell of the 2026 briefing's column 'Where we stand' is a passage. The same words in three rows "
               "('May already be crossed') count once with every row's element (R7). State 1 had coded only the "
               "Greenland row, quoting its range cell (C28)."},
    {"id": "R20", "on": "sense, how disagreements were settled",
     "ruling": "The clause's change word decides first. The change the supplement defines for the element (collapse "
               "or loss of the majority of an ice body, loss of the majority of glaciers, 90% loss of reefs, a biome "
               "shift across 1M km2, an 80% decline of the overturning, a 50% decline of mixed layer depth, abrupt "
               "thaw) is `defined`; retreat, thaw without 'abrupt', a fraction of mass or area short of the "
               "definition, degradation, mortality, peak water, a niche or a suitability is `other`; the defined "
               "change in a named part, region or partial extent is `part`. A clause that names no change takes the "
               "change its sentence names."},
    {"id": "R21", "on": "how many estimates one publication makes",
     "ruling": "Ruling R12 as written: a publication counts once per element, and once per part or per model where "
               "it gives separate thresholds for two parts (basins, regions) or two models. Several values one "
               "publication gives for horizons, past periods, CO2 assumptions or degrees of one change are one "
               "estimate with a low and a high value. The readers split those as well; their count stands beside "
               "the reconciled one and decides P194, which was fixed on the readers' count."},
    {"id": "R22", "on": "values from Table S2",
     "ruling": "A line whose reference has values in the supplement's Table S2 (the CMIP5 abrupt-event database, "
               "reference 19) carries them where the clause gives none (R11), as state 2 did. Readers C2 left two "
               "such lines without values (Subpolar Gyre, AMOC); the reconciled codes restore them."},
    {"id": "R23", "on": "a clause without a reference",
     "ruling": "A clause that cites no reference is not a line. The East Antarctic clause on palaeorecords of "
               "minimal ice above ~1200 ppm CO2 (~10°C) cites none; state 2 had given it reference 42 from the "
               "sentence before (A2). Reference 42 stays an estimate through that sentence (7.5°C)."},
    {"id": "R24", "on": "the echo in the second and third bounds",
     "ruling": "Where a line restates the 2022 numbers as following a source (`echo`), the second and third bounds "
               "use the source's own values where the documents print them; where they print none, the line is "
               "left out. Both variants are shown: the echo replaced, and the echo left out."},
]

# ---------------------------------------------------------------- part A: the twelve rows
A_CHANGES = [
    {"element": "PFAT", "field": "threshold.max", "first": 2.3, "final": 2.4,
     "why": "The 2025 report prints 1.0-2.4 for land permafrost in its Table A2.2.1 (R25 p. 136), as the 2022 "
            "supplement's own text and Table S3 do (R15); the 2022 main text and Table 1 print 2.3. By ruling R3 the "
            "number the 2025 report prints is the one in force. No warming measure lies between 2.3 and 2.4; no "
            "count moves.",
     "passage": {"doc": "R25", "page": 136, "quote": "Localised land permafrost"}},
    {"element": "PFAT", "field": "threshold.printed.min", "first": "from_source", "final": "R25",
     "why": "Printed in the same table row of the 2025 report (R25 p. 136).",
     "passage": {"doc": "R25", "page": 136, "quote": "Localised land permafrost"}},
    {"element": "PFAT", "field": "threshold.printed.max", "first": "from_source", "final": "R25",
     "why": "As above.", "passage": {"doc": "R25", "page": 136, "quote": "Localised land permafrost"}},
    {"element": "AMOC", "field": "threshold.printed.min", "first": "from_source", "final": "R25",
     "why": "The 2025 report prints the AMOC's range in Box 2.3.1 (R25 p. 140) and in Table A2.2.1; state 1 read it "
            "as printed only by the 2022 assessment.",
     "passage": {"doc": "R25", "page": 140, "quote": "very broad (1.48.0°C for the AMOC)"}},
    {"element": "AMOC", "field": "threshold.printed.max", "first": "from_source", "final": "R25",
     "why": "As above.", "passage": {"doc": "R25", "page": 140, "quote": "very broad (1.48.0°C for the AMOC)"}},
    {"element": "WAIS", "field": "basis.paleo", "first": "yes", "final": "no",
     "why": "On the main texts no passage ties past climate to the WAIS threshold's value: the 2025 report names "
            "the Pliocene collapse as evidence that the sheet can collapse (p. 114), the 2022 main text calls past "
            "collapses hypothesized (p. 5). Variable 2 codes a line only where it is tied to the value. On the full "
            "source the supplement ties the lower bound to the Last Interglacial (part C), so past climate is "
            "behind the WAIS number there.",
     "passage": {"doc": "R25", "page": 114, "quote": "the Pliocene when temperatures were ~2-3°C warmer than pre-industrial"}},
]


def apply_a(c1):
    els = copy.deepcopy(c1["elements"])
    by = {e["id"]: e for e in els}
    for ch in A_CHANGES:
        e = by[ch["element"]]
        path = ch["field"].split(".")
        obj = e
        for p in path[:-1]:
            obj = obj[p]
        assert obj[path[-1]] == ch["first"], (ch, obj[path[-1]])
        obj[path[-1]] = ch["final"]
        e.setdefault("check", []).append({k: ch[k] for k in ("field", "first", "final", "why")})
    return els


# ---------------------------------------------------------------- part B: the calls
B_CHANGES = {
    "C13": [("call", "crossed", "crossed",
             "Reader B: maybe. Kept: the passage says without a hedge that 1.35-1.4°C exceeds the central estimate; "
             "`what` is the central estimate, and its hedge ('tipping is likely underway') belongs to the tipping, "
             "not to the estimate.")],
    "C15": [("grounds.range", "yes", "no",
             "Reader B: no. Its paragraph (R25 p. 142) states no warming against any element's value; ruling R8 "
             "asks for one.")],
    "C23": [("grounds.state", "no", "yes",
             "Reader B: yes. The section this heading opens begins with a reef biologist's words that dire reef "
             "changes are 'happening now' (R25 p. 265); that names an observed change alongside the call (R9).")],
    "C27": [("grounds.model", "yes", "no",
             "Reader B: no. The bullet (B26 p. 7) names 'a 2026 study' of 18 basins, not a model; that the study ran "
             "one is not said there.")],
    "C29": [("call", "maybe", "crossed",
             "Reader B: crossed. 'The lower bound is already behind us' is unhedged; with `what` the lower bound it "
             "is coded as the unhedged central-estimate calls are."),
            ("grounds.state", "no", "yes",
             "Reader B: yes. The next sentence names the eastern subpolar North Atlantic's largest freshening in "
             "120 years of measurements (B26 p. 10).")],
}
C28_NEW = {"quote": "May already be crossed", "pages": [5], "elements": ["WAIS", "GrIS", "SPG"],
           "note": "The briefing's table column 'Where we stand' (B26 p. 5) gives these words in three rows: West "
                   "Antarctica, Greenland, Subpolar Gyre (R19). State 1 coded the Greenland row only and quoted its "
                   "range cell ('0.8 to 3.4°C, central estimate 1.5°C'); reader B found the cell (B37).",
           "why": "Recoded on the check: the passage is the cell's words, with every row they stand in."}
B_ADDED = [
    # (new id, reader id, doc, elements, call, what, grounds, why)
    ("C32", "B02", "R25", ["REEF"], "crossed", "tipping point", {"range": "no", "state": "yes", "ews": "no", "model": "no"},
     "The foreword's sentence (p. 7) is not word for word C01 (it lacks 'at 1.4°C of global warming'), so R7 counts it "
     "apart; state 1 had noted it under C01 only."),
    ("C33", "B10", "R25", ["Antarctic sea ice (no threshold)"], "maybe", "tipping point", {"range": "no", "state": "no", "ews": "no", "model": "no"},
     "A second sentence on Antarctic sea ice (p. 108), not word for word C05. Antarctic sea ice has no threshold in "
     "the list; the passage is kept out of the per-element counts, as C05 is."),
    ("C34", "B14", "R25", ["REEF"], "crossed", "central estimate", {"range": "yes", "state": "no", "ews": "no", "model": "no"},
     "The first sentence under the heading of C23 (p. 265), worded apart from the same claim on pp. 43 and 261 "
     "(C07), so R7 counts it apart."),
    ("C35", "B15", "R25", ["REEF", "GrIS", "WAIS", "SPG", "PFAT"], "maybe", "tipping point",
     {"range": "yes", "state": "no", "ews": "no", "model": "no"},
     "The report's own sentence on 'up to five tipping points' (p. 61); state 1 had the briefing's (C25) only."),
    ("C36", "B17", "R25", ["WAIS"], "no", "tipping point (Amundsen Sea sector)",
     {"range": "no", "state": "no", "ews": "no", "model": "yes"},
     "A 'not yet crossed' in the same sentence as C11 (p. 115): a modelling study found the Amundsen Sea sector "
     "has not tipped."),
    ("C37", "B19", "R25", ["SPG"], "crossed", "tipping point (historical: the fourteenth century)",
     {"range": "no", "state": "yes", "ews": "yes", "model": "no"},
     "Proxy records from bivalve shells (p. 129): the gyre crossed a tipping point during the transition into the "
     "Little Ice Age, with early warning signals before its abrupt weakening in the fourteenth century. A call by "
     "the codebook's letter (R18); the only call whose grounds name an early-warning signal."),
    ("C38", "B32", "R25", ["REEF"], "crossed", "central estimate", {"range": "yes", "state": "yes", "ews": "no", "model": "no"},
     "The Caribbean case study (p. 267): 'the recent passing of the central estimate', beside reported regime "
     "shifts and documented mass bleaching."),
    ("C39", "B36", "B26", ["WAIS", "GrIS", "PFAT"], "maybe", "tipping point",
     {"range": "yes", "state": "no", "ews": "no", "model": "no"},
     "The briefing's first key point (p. 4); its next sentences name the three frozen systems and set them against "
     "today's warming."),
    ("C40", "B38", "B26", ["EASB"], "no", "tipping point (table)", {"range": "yes", "state": "no", "ews": "no", "model": "no"},
     "The table cell 'Not yet crossed' (p. 5), East Antarctic basins (R19)."),
    ("C41", "B39", "B26", ["PFAT"], "crossed", "local tipping (table)", {"range": "no", "state": "no", "ews": "no", "model": "no"},
     "The table cell 'Localised tipping already underway' (p. 5), worded apart from C30 (R19)."),
]
B_MERGED = [{"reader": "B34", "into": "C25", "why": "The same words on p. 3 of the briefing; state 1 already counted C25 "
                                                    "with pages 3 and 4 (R7)."},
            {"reader": "B37", "into": "C28", "why": "See C28 (R19)."}]
B_EXCLUDED = [{"reader": "B28", "why": "R17: a positive tipping point in car travel."},
              {"reader": "B29", "why": "R17: positive tipping points in solar and wind power."}]


def apply_b(c1, rb, q1):
    rcalls = {x["id"]: x for x in rb["calls"]}
    pages1 = {}
    for q in q1["quotes"]:
        if q["where"].startswith("call ") and not q["where"].endswith("ground"):
            pages1[q["where"][5:]] = q["pages"]
    out = []
    for x in c1["calls"]:
        y = copy.deepcopy(x)
        y["pages"] = pages1.get(x["id"])
        y["check"] = []
        for field, first, final, why in B_CHANGES.get(x["id"], []):
            path = field.split(".")
            obj = y
            for p in path[:-1]:
                obj = obj[p]
            assert obj[path[-1]] == first, (x["id"], field, obj[path[-1]])
            obj[path[-1]] = final
            y["check"].append({"field": field, "first": first, "final": final, "why": why})
        if x["id"] == "C28":
            y["check"].append({"field": "quote, elements", "first": {"quote": x["quote"], "elements": x["elements"]},
                               "final": {"quote": C28_NEW["quote"], "elements": C28_NEW["elements"]},
                               "why": C28_NEW["why"]})
            y["quote"], y["pages"], y["elements"], y["note"] = (C28_NEW["quote"], C28_NEW["pages"],
                                                                C28_NEW["elements"], C28_NEW["note"])
        out.append(y)
    for cid, rid, doc, els, call, what, grounds, why in B_ADDED:
        r = rcalls[rid]
        assert r["doc"] == doc, rid
        out.append({"id": cid, "doc": doc, "pages": r["pages"], "elements": els, "call": call, "what": what,
                    "quote": r["quote"], "grounds": grounds, "added_in": "check 105", "reader": rid,
                    "check": [{"field": "added", "why": why}]})
    return out


# ---------------------------------------------------------------- part C: the supplement's lines
# Overrides of a reader's code, keyed "<reader>:<element>:<n>", each (code, final, why).
C_OVERRIDES = {
    # sense (R20). Disagreements with the Atelier not listed here were settled in the reader's favour, for the
    # reason R20 gives (retreat, thaw, mass fractions and the like are `other`).
    "C1:PFAT:2": [("sense", "other", "R20: thaw in non-continuous Siberian permafrost, not abrupt thaw.")],
    "C1:PFAT:3": [("sense", "other", "R20: 'substantial permafrost thaw', not abrupt thaw (Atelier: part).")],
    "C2:SPG:2": [("sense", "defined", "R20 and R22: the clause names no change, but the values it carries come from "
                                      "Table S2's CMIP5 events of convection collapse, the change the supplement "
                                      "defines (Atelier: defined; reader: none).")],
    "C2:WAM:3": [("sense", "other", "R20: the value marks where 21st-century Sahel greening declines again under "
                                    "RCP8.5, not the shift itself (Atelier: other; reader: defined).")],
    "C2:AMAZ:22": [("sense", "other", "R20: partial retreat of a hydrological niche; the change word is the niche "
                                      "(reader: part).")],
    # values (R22) and references
    "C2:SPG:2#v": [("values", [1.5, 1.6, 1.9, 3.8], "R22: Table S2's values for reference 19 (CMIP5 events), as state 2 "
                                                    "coded them (S3).")],
    "C2:AMOC:7#v": [("values", [1.4, 1.6, 1.9], "R22: Table S2 gives reference 19's AMOC collapses at 1.4, 1.6 and "
                                                "1.9°C; the clause gives 1.9 for both references (state 2: M5, M6).")],
    "C1:GrIS:8#r": [("refs", ["21"], "The clause names IPCC AR6, the supplement's reference 21 (cited by number for "
                                     "WAIS and AMOC); state 2: G7.")],
    # kind
    "C1:WAIS:7#k": [("kind", "paleo+model", "The clause names 'palaeoclimate models and records' (state 2: paleo+model; "
                                            "reader: paleo).")],
    "C1:PFAT:7#k": [("kind", "assessment", "The clause's own word is 'an assessment' (reader: other, naming it).")],
    "C1:EAIS:1#k": [("kind", "paleo+model", "Mixed clause: modelling (25) and a palaeorecord compilation (42).")],
    "C1:EAIS:6#k": [("kind", "paleo+model", "Mixed clause: palaeorecords and modelling.")],
    # horizon
    "C2:AMOC:1#h": [("horizon", "none", "The ~1000 years belong to the recovery, not to the collapse at ~4°C the line "
                                        "dates (Atelier: not committed; reader: commitment).")],
}

# R21: variants that are separate parts or models keep their own estimate; every other variant is folded.
PART_OR_MODEL = {
    ("EASB", "40"): {"Wilkes": "Wilkes", "Aurora": "Aurora"},
    ("EASB", "122"): {"Wilkes": "Wilkes", "Aurora": "Aurora"},
    ("EASB", "25"): {"Wilkes": "Wilkes", "Aurora": "Aurora"},
    ("PFAT", "169"): {"Fennoscandia (": "Fennoscandia", "Northwest Siberia (": "Northwest Siberia"},
    ("AMAZ", "19"): {"CMIP5 model at": "model with collapse at ~6.2°C", "other CMIP5 model": "model with collapse at 2.5°C"},
}


def norm_kinds(kind, ref_kinds=None):
    k = (kind or "unstated").strip()
    if k.startswith("other:"):
        if ref_kinds:
            ks = sorted({v for v in ref_kinds.values()})
            return [x if x in ("obs", "paleo", "model", "assessment") else "unstated" for x in ks]
        low = k.lower()
        ks = [x for x in ("obs", "paleo", "model", "assessment") if x in low]
        return ks or ["unstated"]
    parts = [p for p in k.split("+") if p]
    return sorted(set(p if p in ("obs", "paleo", "model", "assessment") else "unstated" for p in parts))


def count_key(el, ref, variant):
    table = PART_OR_MODEL.get((el, ref))
    if not table or not variant:
        return ""
    for start, label in table.items():
        if variant.startswith(start):
            return label
    raise ValueError((el, ref, variant))


def apply_c(readers, agree, atel):
    pairs = {}
    for p in agree["part_c"]["line_pairs"]:
        pairs[p["reader"]] = p["first"]
    atelier = atel["lines"]
    out = []
    used = set()
    for rname, data in readers:
        for e in data["elements"]:
            lines = []
            for l in e["lines"]:
                rid = f"{rname}:{e['id']}:{l['n']}"
                first = pairs.get(rid)
                y = {"id": f"{e['id']}-{l['n']}", "reader": rid, "first": first, "page": l.get("page"),
                     "quote": l["quote"], "refs": l["refs"], "variant": l.get("variant", ""),
                     "values": l.get("values") or [], "kind": l.get("kind"), "ref_kinds": l.get("ref_kinds"),
                     "ties": l.get("ties") or [], "sets": l.get("sets"), "echo": l.get("echo"),
                     "source_values": l.get("source_values") or [], "sense": l.get("sense"),
                     "observes": l.get("observes"), "horizon": l.get("horizon"),
                     "not_threshold": bool(l.get("not_threshold")), "check": []}
                if first and f"{e['id']}:{first}" in atelier:
                    a = atelier[f"{e['id']}:{first}"]
                    y["atelier"] = {"sense": a["sense"], "committed": a["committed"]}
                for suffix in ("", "#v", "#r", "#k", "#h"):
                    for code, final, why in C_OVERRIDES.get(rid + suffix, []):
                        used.add(rid + suffix)
                        y["check"].append({"code": code, "reader": y[code], "final": final, "why": why})
                        y[code] = final
                y["kinds"] = norm_kinds(y["kind"], y["ref_kinds"])
                y["count_keys"] = [[r, count_key(e["id"], r, y["variant"])] for r in y["refs"]]
                lines.append(y)
            out.append({"id": e["id"], "definition": e.get("definition"), "am22_table1": e.get("am22_table1"),
                        "lines": lines})
    missing = {k for k in C_OVERRIDES if C_OVERRIDES[k]} - used
    assert not missing, missing
    return out


C_FIRST_ONLY = [
    {"first": "G7", "element": "GrIS", "into": "GrIS-8", "why": "Same clause; the reader named the reference by name "
                                                               "(IPCC AR6) where state 2 gave its number (21)."},
    {"first": "W9", "element": "WAIS", "into": "WAIS-8", "why": "Same clause; the reader kept references 51, 127 and "
                                                               "128 on one line where state 2 split 128 off. Both count "
                                                               "three estimates."},
    {"first": "M5", "element": "AMOC", "into": "AMOC-7", "why": "Same clause (19, 65); state 2 split it by reference. "
                                                               "Table S2's values for 19 restored (R22)."},
    {"first": "A2", "element": "EAIS", "into": None, "why": "R23: the clause cites no reference and is not a line."},
]


def main():
    c1, s2 = load("codes104.json"), load("codes104s2.json")
    ra, rb = load("blind105-A.json"), load("blind105-B.json")
    rc1, rc2 = load("blind105-C1.json"), load("blind105-C2.json")
    agree, atel, q1 = load("agree105.json"), load("atelier-sense105.json"), load("quotes104.json")
    out = {
        "study": 104, "check": 105, "session": 305, "coded_on": "2026-12-17",
        "coder": "the conductor (Meridian), reconciling the blind second coding of four convened readers on an "
                 "efficient tier with the first coding of study 104",
        "codebook": "CODEBOOK105.md",
        "documents": {"same_as": "sources104.json",
                      "fetched": "2026-12-17, 20:41 UTC; all five match their recorded SHA-256",
                      "data_s1": "The renewed request for the supplement's database at the publisher was stopped by "
                                 "this session's own safeguards before it was sent; one web search found no other "
                                 "copy. The refusal of 5 December (HTTP 403) stands, and so does ruling R10."},
        "rulings": RULINGS,
        "part_a": {"elements": apply_a(c1), "changes": A_CHANGES,
                   "reader_rulings": ra["rulings"]},
        "part_b": {"calls": apply_b(c1, rb, q1), "merged": B_MERGED, "excluded": B_EXCLUDED,
                   "reader_rulings": rb["rulings"]},
        "part_c": {"elements": apply_c([("C1", rc1), ("C2", rc2)], agree, atel), "first_only": C_FIRST_ONLY,
                   "state2_lines": {e["id"]: [l["id"] for l in e["lines"]] for e in s2["elements"]},
                   "reader_rulings": rc1["rulings"] + rc2["rulings"]},
    }
    (HERE / "codes105.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    n_lines = sum(len(e["lines"]) for e in out["part_c"]["elements"])
    n_changed = sum(1 for e in out["part_c"]["elements"] for l in e["lines"] if l["check"])
    print(json.dumps({"calls": len(out["part_b"]["calls"]), "lines": n_lines, "lines_changed": n_changed}))


if __name__ == "__main__":
    main()
