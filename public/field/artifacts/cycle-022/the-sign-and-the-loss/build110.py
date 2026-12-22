#!/usr/bin/env python3
"""Reading 110 (session 310, state 4): put the calls, the figures they cite and the within-summer test together.

    python3 build110.py

Reads codes110.json (the conductor), blind110.json (the second reader), sign110.json (sign110.py) and the results of
studies 108 and 109; writes results110.json and data110.js. Standard library only; no source text is needed.
"""
import itertools
import json
import os

from sign110 import ranks

HERE = os.path.dirname(os.path.abspath(__file__))


def J(name):
    return json.load(open(os.path.join(HERE, name)))


def within(groups):
    """Spearman's correlation with the ranks centred within each group, pooled over the groups."""
    s = p = q = 0.0
    for g in groups:
        a, b = ranks([r[2] for r in g]), ranks([r[3] for r in g])
        m = (len(g) + 1) / 2
        s += sum((x - m) * (y - m) for x, y in zip(a, b))
        p += sum((x - m) ** 2 for x in a)
        q += sum((y - m) ** 2 for y in b)
    return s / (p * q) ** 0.5


C, B, S, R9 = J("codes110.json"), J("blind110.json"), J("sign110.json"), J("results109.json")

# ---- the two readings of the nine calls
agree = []
for c, b in zip(C["calls"], B["calls"]):
    assert c["id"] == b["id"]
    fc, fb = (c["world_loss"] or {}).get("figure"), (b["world_loss"] or {}).get("figure")
    agree.append({"id": c["id"], "rests": [c["rests"], b["rests"]], "figure": [fc, fb], "same": c["rests"] == b["rests"] and fc == fb})
count = lambda k: sum(c["rests"] == k for c in C["calls"])

# ---- every figure for the world, with its unit, its span and how it was made
area = R9["reef_area"]["assessed"]
WORLD = [
    {"id": "G00", "unit": "reefs", "name": "Status report 2000", "span": "to 2000", "lo": 27, "hi": 27, "made": "opinion", "cited": [],
     "says": "The monitoring network's status report of 2000, as a summary by its editor gives it: reefs “effectively lost”. The report itself was not opened, so what it counted as lost is not known here."},
    {"id": "G04", "unit": "reefs", "name": "Status report 2004", "span": "to 2004", "lo": 20, "hi": 20, "made": "opinion", "cited": [],
     "says": "Reefs “destroyed”: 90 % of the corals lost and unlikely to recover soon. Estimated by the network's contributors, region by region."},
    {"id": "G08", "unit": "reefs", "name": "Status report 2008", "span": "to 2008", "lo": 19, "hi": 19, "made": "opinion", "cited": ["VE09"],
     "says": "Reefs “effectively lost”, by the same rule of 90 % of the corals, out of 284,803 km². By the expert opinion of 372 scientists and managers. One point less than in 2004, because reefs of the Indian Ocean and the western Pacific had recovered. No status report since has given this count."},
    {"id": "RLE", "unit": "reefs", "name": "Red List of Ecosystems 2026", "span": "1975–2025", "lo": area["low"], "hi": area["high"], "made": "counted", "cited": [],
     "says": "Reef area lost, a site counting as lost below 5 or 10 % living coral; this page's sum of the published categories (section 2)."},
    {"id": "IP19", "unit": "coral", "name": "IPBES 2019", "span": "1870s–2016", "lo": 50, "hi": 50, "made": "opinion", "cited": ["PK25"],
     "says": "“Approximately half the live coral cover on coral reefs has been lost since the 1870s.” Nobody measured the 1870s. The assessment's method sheet sets the cover measured in 1972–2016 against what pre-industrial reefs “would have had”, 59 %, and takes that from a survey of the opinions of scientists and reef users (Eddy et al. 2018)."},
    {"id": "ED21", "unit": "coral", "name": "Eddy et al. 2021", "span": "1957–2007", "lo": 50, "hi": 50, "made": "counted", "cited": ["GTP25"],
     "says": "“Approximately a 50% decline in coral reef cover globally from 1957–2007”: fifty years, but they ended in 2007. Pooled surveys; the early years rest on “only a few observations”, all from the western Indian Ocean, “indicating high uncertainty”."},
    {"id": "SO21", "unit": "coral", "name": "Souter et al. 2021", "span": "2009–2018", "lo": 13.5, "hi": 13.5, "made": "counted", "cited": ["GTP25"],
     "says": "The monitoring network's report of 2020: “a loss of 13.5% of the world's hard coral”. Before that its record is “high and stable” from 1978 to 1997, at 32.1 to 32.5 % cover; it stood at 28.8 % in 2018."},
    {"id": "GC25", "unit": "coral", "name": "Status report 2025", "span": "1980–2009 to 2020–24", "lo": R9["world"]["headline"], "hi": R9["world"]["to_2024"], "made": "counted", "cited": [],
     "says": "The monitoring network's latest synthesis: 9.5 % less coral in 2020–2024 than in 1980–2009, 14.6 % less in the single year 2024."},
    {"id": "EV17", "unit": "event", "name": "Eakin et al. 2026", "span": "2014–17", "lo": C["marking_event"]["moderate_mortality"], "hi": C["marking_event"]["moderate_mortality"], "made": "counted", "cited": [],
     "says": "The bleaching that set the threshold's 1.2 °C. On 15 % of the world's reefs more than a tenth of the corals died, on 51 % more than a tenth bleached: estimated for every reef pixel from 15,066 surveys and the satellite's heat stress. It is a share of reefs touched, not of coral lost."},
]
assert max(w["hi"] for w in WORLD) == 50

# ---- the test within one summer, and where the relation sits (exploratory: seen after P210 was decided)
hot = [p["y"] for p in S["two_step"]["per_summer"]]
by = {y: [r for r in S["rows"] if r[1] == y] for y in hot}
assert abs(within(by.values()) - S["two_step"]["rho_within"]) < 0.001
pair = within([by[2016], by[2017]])
allpairs = {p: within([by[p[0]], by[p[1]]]) for p in itertools.combinations(hot, 2)}
low = sorted(p for p, v in allpairs.items() if v <= pair + 1e-9)
assert abs(pair - S["marking"]["rho_within"]) < 0.001

starts = [(l["to"], l["start"], l["loss"]) for l in C["chain"] if l["loss"] and 40 <= l["loss"] <= 60 and isinstance(l["start"], int)]
assert all(not 1965 <= s <= 1985 for _, s, _ in starts)
ci = S["two_step"]["ci_within"]
sg = lambda v: ("+" if v > 0 else "−" if v < 0 else "") + f"{abs(v):.2f}"
VER = {
    "P208": {"verdict": "held", "says": "the half is dated from 1957 (Eddy et al. 2021, a record thin at its start) and from the 1870s (IPBES 2019, against a baseline taken from an opinion survey); the third work cited states 13.5 % since 2009"},
    "P209": {"verdict": "failed", "says": "one source says of all the reefs that they “disintegrated to rubble and sand”, which is 16 or more; the second reader ruled that no source separates the gone from the degraded, which would leave it undecided. Either way it is not held"},
    "P210": {"verdict": S["P210"]["verdict"], "says": f"pooled within {len(hot)} hot summers the correlation is {sg(S['P210']['rho'])} (95 % interval {sg(ci[0])} to {sg(ci[1])}), over {S['two_step']['n']} sector-summers"},
}
RES = {"reading": 110, "session": 310, "date": "2026-12-22",
       "agreement": {"calls": agree, "same": sum(a["same"] for a in agree), "n": len(agree), "galapagos_max_gone": {"conductor": 17, "second reader": B["galapagos"]["max_gone"]["n"]}},
       "rests": {"line": count("line"), "cause": count("cause"), "coral": count("coral")},
       "with_figure": [c["id"] for c in C["calls"] if (c["world_loss"] or {}).get("figure")],
       "world": WORLD, "largest_for_the_world": 50, "counted_at_90": [[x["year"], x["share"]] for x in C["counted_at_90"]],
       "since_1978": round(100 * (1 - 28.8 / 32.3), 1),
       "within": {k: S["two_step"][k] for k in ("summers", "n", "rho_within", "ci_within", "all_n", "rho_all", "ci_all", "per_summer")},
       "one_step": {k: S["one_step"][k] for k in ("summers", "n", "rho_within", "ci_within")},
       "marking": {"years": [2016, 2017], "n": S["marking"]["n"], "rho": round(pair, 2), "others_rho": round(S["other_hot"]["rho_within"], 2), "others_n": S["other_hot"]["n"],
                   "pairs": len(allpairs), "pairs_as_low": len(low), "which": low},
       "verdicts": VER}
json.dump(RES, open(os.path.join(HERE, "results110.json"), "w"), ensure_ascii=False, indent=1)

calls = [{"id": c["id"], "day": c["day"], "who": c["who"], "said": c["said"], "rests": c["rests"], "of": c["of"], "loss": c["world_loss"] and {k: c["world_loss"].get(k) for k in ("unit", "figure", "words", "start", "credits")},
          "quote": c["quotes"][0]["quote"]} for c in C["calls"]]
data = {"calls": calls, "earlier": [{"day": e["day"], "who": e["who"], "quote": e["quote"]["quote"], "why_not": e["why_not"]} for e in C["earlier"]], "world": WORLD, "rests": RES["rests"],
        "within": RES["within"], "marking": RES["marking"], "one_step": RES["one_step"], "rows": [r for r in S["rows"] if r[1] in hot], "verdicts": VER, "agreement": {k: RES["agreement"][k] for k in ("same", "n")}}
open(os.path.join(HERE, "data110.js"), "w").write("window.D110=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(RES["agreement"]["same"], "of", RES["agreement"]["n"], RES["rests"], RES["marking"], RES["since_1978"], {k: v["verdict"] for k, v in VER.items()})
