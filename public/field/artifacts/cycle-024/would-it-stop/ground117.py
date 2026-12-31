"""Check 117, the thawed ground: how often a winter that did not close was followed by one that did, in every hole of the Swiss network.

Usage: python3 ground117.py DATADIR     DATADIR is the folder Data/ of PERMOS 2026 (doi:10.13093/permos-2026-01); writes data117/ground.json

Our own count beside the Studio's (crossed-polars/calc/network.py, network.json; relay ho-2026-12-25-studio-1), by the rule in CODEBOOK117.md: the thermometers as they
stand, no line drawn between them, no smoothing, from 0.4 m down. Every hole and all its thermometers. Needs only the standard library.
"""
import csv, glob, json, sys
from datetime import date
from pathlib import Path

HERE, SRC = Path(__file__).resolve().parent, sys.argv[1]
LINES = (-.05, -.02, 0., .02, .05)
table = lambda stem: csv.DictReader(open(glob.glob(f"{SRC}/{stem}_2*.csv")[0], encoding="utf-8-sig"))
holes, sites = {r["id"]: r for r in table("borehole")}, {r["id"]: r["name"] for r in table("site")}
days = {}
for r in table("bht_day"):
    z = float(r["depth"])
    if z >= .4 and r["temp"] not in ("", "NA", "NULL"):
        days.setdefault(r["borehole_id"], {}).setdefault(date.fromisoformat(r["time"]), {})[round(z, 2)] = float(r["temp"])


def winters(q, line, first=False, least=5):
    """One verdict a winter, named by the year it ends in: closed (with the first day), open, or None where too little was read. The first winter of a hole is left out: drilling warms the ground.
    The old ice begins at the uppermost thermometer below which all stayed under the line through the summer (as fixed), or, with first=True, at the uppermost one that itself stayed under it (looked
    at afterwards: a thermometer far down that reads a few hundredths too warm makes the first rule call a frozen hole open)."""
    out, read = {}, sorted(d for d in q if len(q[d]) >= least)
    if not read:
        return out
    for y in range(read[0].year + 2, read[-1].year + 1):
        summer = [d for d in read if date(y - 1, 7, 15) <= d <= date(y - 1, 10, 31)]
        winter = [d for d in read if date(y - 1, 10, 1) <= d <= date(y, 9, 30)]
        core = sum(date(y - 1, 12, 1) <= d <= date(y, 6, 30) for d in winter)
        if len(summer) < 20 or core < 60:
            out[y] = {"state": None, "ice_below": None}
            continue
        depths = sorted({z for d in summer for z in q[d]})
        thawed = [z for z in depths if any(q[d].get(z, -9) >= line for d in summer)]
        old = next((z for z in depths if z not in thawed), None) if first else next((z for z in depths if z > (thawed[-1] if thawed else 0)), None)
        shut = next((d for d in winter if all(v < line for z, v in q[d].items() if old is None or z < old)), None)
        out[y] = {"state": "closed", "on": str(shut), "ice_below": old} if shut else {"state": "open" if core >= 180 else None, "ice_below": old}
    return out


out = {"holes_read": len(days), "as_fixed": {}, "uppermost": {}}
for way in ("as_fixed", "uppermost"):
    for line in LINES:
        rows = {}
        for b, q in days.items():
            w = winters(q, line, way == "uppermost")
            if any(r["ice_below"] for r in w.values() if r["state"]):       # frozen ground lies in this hole
                rows[b] = w
        spells = []
        for b, w in rows.items():
            run = []
            tell = lambda again: spells.append({"hole": holes[b]["name"], "site": sites[holes[b]["site_id"]], "open": run, "closed_again": again, "last_read": max(y for y in w if w[y]["state"])})
            for y in sorted(w):
                s = w[y]["state"]
                if s == "open":
                    run = run + [y]
                elif s == "closed":
                    if run:
                        tell(w[y]["on"])
                    run = []
            if run:
                tell(None)
        one, more = [s for s in spells if len(s["open"]) == 1], [s for s in spells if len(s["open"]) > 1]
        ended = lambda q: sum(bool(s["closed_again"]) for s in q)
        out[way][f"{line:+.2f}"] = {"holes_with_frozen_ground": len(rows), "single": {"n": len(one), "closed_again": ended(one)}, "two_or_more": {"n": len(more), "closed_again": ended(more)}, "spells": spells,
                                    "winters": {holes[b]["name"]: {"site": sites[holes[b]["site_id"]], "metres": round(float(holes[b]["h"])), "states": {str(y): {"closed": 0, "open": 1, None: None}[r["state"]] for y, r in w.items()}} for b, w in rows.items()}}
        print(way, f"{line:+.2f}", {k: v for k, v in out[way][f"{line:+.2f}"].items() if k not in ("spells", "winters")})
        for s in spells:
            print("    ", s["hole"], s["open"], s["closed_again"], s["last_read"])
(HERE / "data117").mkdir(exist_ok=True)
(HERE / "data117/ground.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
