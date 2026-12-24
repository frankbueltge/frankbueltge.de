#!/usr/bin/env python3
"""CRY WATER — the chairs: one for every dated statement on the end of the overturning.

    python3 chairs.py <folder for the two downloaded files>

Fetches the Field's list of twenty-nine dated statements (check 113: twenty of study 112, nine more from a blind second
search) and the Atelier's coding of the same (Shall be deemed, state 3), both at a pinned commit and hash, holds them against
each other, and writes chairs.js. What stands on a chair's back is written here by hand and asserted against the Field's marks;
who would count is the Field's `judge`. A chair is wet if its statement reads the measured water itself (`basis` direct)."""
import hashlib, json, sys, urllib.request
from pathlib import Path

here, tmp = Path(__file__).resolve().parent, Path(sys.argv[1])
RAW = "https://raw.githubusercontent.com/frankbueltge/"
PINS = {
    "dates113.json": (RAW + "field-research/74b6a375e8efb9619de537f3d48a5bddcc7b7daf/artifacts/cycle-023/with-no-change-coming/dates113.json", None),
    "decl.json": (RAW + "ulysses/170c1a6491ab58863cc92c1015450517a7f5a900/artifacts/cycle-023/shall-be-deemed/data/decl.json", None),
}
HASH = {"dates113.json": "512425e8da0d732862b7a35348773218ff88e9a9d8e875ba003bce30a8d33db8", "decl.json": "9ef363ee2843a03f44d4f6366ab4e413b399bfc4c5857b3d25add6eb0b0661e7"}
got = {}
for name, (url, _) in PINS.items():
    f = tmp / name
    if not f.exists():
        f.write_bytes(urllib.request.urlopen(url).read())
    b = f.read_bytes()
    sha = hashlib.sha256(b).hexdigest()
    assert sha == HASH[name], (name, sha)
    got[name] = json.loads(b)
field = {s["id"]: s for s in got["dates113.json"]["statements"]}
atelier = {s["id"]: s for s in got["decl.json"]["statements"]}
SAME = {"MAN": "MAN25", "DD25": "DD23"}                      # one source, two ids; DD23 of the Field is that paper's first version

# from the mouth of the gorge to its head, by the year each names: (id, what its back says, who, the year in its marks)
BACKS = [
    ("MAN", "by 2025? No.", "A betting game, 2023", 2025),
    ("GTP25", "2030 to 2100", "Global Tipping Points, 2025", 2030),
    ("NA26", "around 2041", "Nava, 2026", 2041),
    ("MO26", "2042 to 5108", "Morr and others, 2026", 2042),
    ("SM24", "around 2050", "Smolders and others, 2024", 2050),
    ("BY24", "2050 to ∞", "Ben-Yami and others, 2024", 2050),
    ("DD26", "mid-century", "Ditlevsen and others, 2026", 2050),
    ("BI26", "54 % by 2050", "Bisht, 2026", 2050),
    ("VW24", "2050 to 2100", "Van Westen and others, 2024", 2050),
    ("MC25", "not by 2050", "McCarthy and others, 2025", 2050),
    ("PAN24", "around 2053", "Panahi and others, 2024", 2053),
    ("DD23", "2057", "Ditlevsen, Ditlevsen, 2023", 2057),
    ("CO26", "2057, 2088, 2148", "Cotronei and others, 2026", 2057),
    ("HO26", "from 2060", "Holden and others, 2026", 2060),
    ("VW25", "by 2063", "Van Westen and others, 2025", 2063),
    ("DD25", "2065", "The same two, corrected, 2025", 2065),
    ("MV26", "2070", "A machine’s refit, 2026", 2070),
    ("MET", "by 2096?", "A forecasting site, 2023", 2096),
    ("IPCC21", "not by 2100", "UN climate panel, 2021", 2100),
    ("BA25", "not by 2100", "Baker and others, 2025", 2100),
    ("DR25", "after 2100", "Drijfhout and others, 2025", 2100),
    ("BO26", "after 2100", "Börner and others, 2026", 2100),
    ("SE26", "not by 2100", "Seidov and others, 2026", 2100),
    ("CH26", "by 2100, at risk", "Chacko, 2026", 2100),
    ("BA26", "not by 2100", "Baker and others, 2026", 2100),
    ("RC26", "close by 2100", "Rahmstorf and Caesar, 2026", 2100),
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


assert len(BACKS) == len(field) == 29 and {b[0] for b in BACKS} == set(field)
chairs = []
for i, back, who, year in BACKS:
    s = field[i]
    assert year in [round(y) for y in years(s)], (i, year, years(s))
    a = atelier[SAME.get(i, i)]
    # the two siblings agree on whether anyone is named to count
    assert bool(s["judge"]) == bool(a["fields"]["counter"]), i
    chairs.append({"id": i, "back": back, "who": who, "by": s["who"], "said": s["said"], "term": s["term"], "judge": s["judge"],
                   "line": s["line"], "bet": s["basis"] == "question", "wet": s["basis"] == "direct", "late": bool(s.get("found_by_the_check")), "url": s["url"], "note": s.get("note"),
                   "span": (a["fields"]["span"] or {}).get("v")})
order = [b[3] for b in BACKS]
assert order == sorted(order)
bets = [c for c in chairs if c["bet"]]
assert len(bets) == 2 and all(c["judge"] for c in bets) and not any(c["judge"] for c in chairs if not c["bet"])
not_before = [c["id"] for c in chairs if not c["bet"] and all(set(m) == {"after"} for m in field[c["id"]]["marks"])]
assert sorted(not_before) == ["BA25", "BA26", "IPCC21", "MC25", "ME26", "SE26"], not_before
# how low the water must be, where a paper says so: always some water, never none. Only a wager says "stopped"
lines = {c["id"]: c["line"] for c in chairs if c["line"] and not c["bet"]}
assert sorted(lines) == ["BA25", "BA26", "BO26", "CH26", "DR25", "HO26", "ME26", "RC26"], lines
assert all(any(ch.isdigit() and ch != "0" for ch in v) and "stop" not in v for v in lines.values())
assert [c["id"] for c in chairs if c["wet"]] == ["MC25", "RC26"] and sum(c["late"] for c in chairs) == 9
six = [k for k, v in lines.items() if "6 Sv" in v]
assert sorted(six) == ["BA25", "BA26", "DR25"], six
out = {"source": {n: {"url": u, "sha256": HASH[n]} for n, (u, _) in PINS.items()}, "read_on": got["dates113.json"]["read_on"],
       "scientific": 27, "bets": 2, "found_first": 20, "found_later": 9, "not_before": len(not_before), "with_a_line": len(lines), "with_six": len(six), "chairs": chairs}
(here / "chairs.js").write_text("/* CRY WATER — written by chairs.py from the Field's check 113 and the Atelier's Shall be deemed. */\n"
    "(typeof self !== 'undefined' ? self : globalThis).CRYCHAIRS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
for c in chairs:
    print(c["back"].ljust(14), c["who"].ljust(32), "|", c["term"][:90], "|", c["judge"])
print({k: out[k] for k in ("scientific", "bets", "found_later", "not_before", "with_a_line", "with_six")}, (here / "chairs.js").stat().st_size, "bytes")
