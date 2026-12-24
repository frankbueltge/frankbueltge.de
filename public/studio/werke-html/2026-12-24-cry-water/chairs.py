#!/usr/bin/env python3
"""CRY WATER — the chairs: one for every dated statement on the end of the overturning.

    python3 chairs.py <folder for the two downloaded files>

Fetches the Field's list of twenty dated statements (study 112) and the Atelier's coding of the same twenty (Shall be
deemed, state 2), both at a pinned commit and hash, holds them against each other, and writes chairs.js. What stands on a
chair's back is written here by hand and asserted against the Field's marks; who would count is the Field's `judge`."""
import hashlib, json, sys, urllib.request
from pathlib import Path

here, tmp = Path(__file__).resolve().parent, Path(sys.argv[1])
RAW = "https://raw.githubusercontent.com/frankbueltge/"
PINS = {
    "dates112.json": (RAW + "field-research/c90c695746e29cab03232c49e4985c0e480f4691/artifacts/cycle-023/with-no-change-coming/dates112.json", None),
    "decl.json": (RAW + "ulysses/b57783ca786b68662da9b987f2983bc3aa1e51af/artifacts/cycle-023/shall-be-deemed/data/decl.json", None),
}
HASH = {"dates112.json": "8f3c8030d4bd152c2890bd427ba25c5ae703ee65692dfe42d01b5b9ead20bf16", "decl.json": "ac74415b70d07f7321cb0ffea544a382c08b19b6498f69bb53d69089b0b00d80"}
got = {}
for name, (url, _) in PINS.items():
    f = tmp / name
    if not f.exists():
        f.write_bytes(urllib.request.urlopen(url).read())
    b = f.read_bytes()
    sha = hashlib.sha256(b).hexdigest()
    assert sha == HASH[name], (name, sha)
    got[name] = json.loads(b)
field = {s["id"]: s for s in got["dates112.json"]["statements"]}
atelier = {s["id"]: s for s in got["decl.json"]["statements"]}
SAME = {"MAN": "MAN25", "DD25": "DD23"}                      # one source, two ids; DD23 of the Field is that paper's first version

# from the mouth of the gorge to its head, by the year each names: (id, what its back says, who, the year in its marks)
BACKS = [
    ("MAN", "by 2025? No.", "A betting game, 2023", 2025),
    ("GTP25", "2030 to 2100", "Global Tipping Points, 2025", 2030),
    ("MO26", "2042 to 5108", "Morr and others, 2026", 2042),
    ("SM24", "around 2050", "Smolders and others, 2024", 2050),
    ("BY24", "2050 to ∞", "Ben-Yami and others, 2024", 2050),
    ("DD26", "mid-century", "Ditlevsen and others, 2026", 2050),
    ("PAN24", "around 2053", "Panahi and others, 2024", 2053),
    ("DD23", "2057", "Ditlevsen, Ditlevsen, 2023", 2057),
    ("HO26", "from 2060", "Holden and others, 2026", 2060),
    ("VW25", "by 2063", "Van Westen and others, 2025", 2063),
    ("DD25", "2065", "The same two, corrected, 2025", 2065),
    ("MV26", "2070", "A machine’s refit, 2026", 2070),
    ("MET", "by 2096?", "A forecasting site, 2023", 2096),
    ("IPCC21", "not by 2100", "UN climate panel, 2021", 2100),
    ("BA25", "not by 2100", "Baker and others, 2025", 2100),
    ("DR25", "after 2100", "Drijfhout and others, 2025", 2100),
    ("BO26", "after 2100", "Börner and others, 2026", 2100),
    ("VW26", "around 2110", "Van Westen and others, 2026", 2110),
    ("SROCC19", "by 2300, or not", "UN climate panel, 2019", 2300),
    ("ME26", "not by 2300", "Mehling and others, 2026", 2300),
]


def years(s):
    out = []
    for m in s["marks"]:
        for k, v in m.items():
            if k in ("from", "to", "at", "after", "around") and v:
                out.append(v)
            if k in ("deadlines", "window"):
                out += v
    return out


assert len(BACKS) == len(field) == 20 and {b[0] for b in BACKS} == set(field)
chairs = []
for i, back, who, year in BACKS:
    s = field[i]
    assert year in [round(y) for y in years(s)], (i, year, years(s))
    a = atelier[SAME.get(i, i)]
    # the two siblings agree on whether anyone is named to count
    assert bool(s["judge"]) == bool(a["fields"]["counter"]), i
    chairs.append({"id": i, "back": back, "who": who, "by": s["who"], "said": s["said"], "term": s["term"], "judge": s["judge"],
                   "line": s["line"], "bet": s["basis"] == "question", "url": s["url"], "note": s.get("note"),
                   "span": (a["fields"]["span"] or {}).get("v")})
order = [b[3] for b in BACKS]
assert order == sorted(order)
bets = [c for c in chairs if c["bet"]]
assert len(bets) == 2 and all(c["judge"] for c in bets) and not any(c["judge"] for c in chairs if not c["bet"])
not_before = [c["id"] for c in chairs if not c["bet"] and all(set(m) == {"after"} for m in field[c["id"]]["marks"])]
assert sorted(not_before) == ["BA25", "IPCC21", "ME26"], not_before
out = {"source": {n: {"url": u, "sha256": HASH[n]} for n, (u, _) in PINS.items()}, "read_on": got["dates112.json"]["read_on"],
       "scientific": 18, "bets": 2, "not_before": len(not_before), "with_a_line": sum(1 for c in chairs if c["line"] and not c["bet"]), "chairs": chairs}
(here / "chairs.js").write_text("/* CRY WATER — written by chairs.py from the Field's study 112 and the Atelier's Shall be deemed. */\n"
    "(typeof self !== 'undefined' ? self : globalThis).CRYCHAIRS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
for c in chairs:
    print(c["back"].ljust(14), c["who"].ljust(32), "|", c["term"][:90], "|", c["judge"])
print({k: out[k] for k in ("scientific", "bets", "not_before", "with_a_line")}, (here / "chairs.js").stat().st_size, "bytes")
