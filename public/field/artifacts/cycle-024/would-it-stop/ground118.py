#!/usr/bin/env python3
"""Reading 118: the open winters counted again without the two faulty stretches the Studio found, and the thermometers at Tsaté looked at.

    python3 ground118.py DATADIR      DATADIR is the folder Data/ of PERMOS 2026 (doi:10.13093/permos-2026-01); writes data118/ground.json (the count) and data118/tsate.json

The count is that of ground117.py, the same program run again with some days left out: LAP_1208 from 29 July to 5 August 2024 and MUR_0299 from 10 to 12 May 2006, on which every thermometer of the hole jumps at once (Studio,
works/2026-12-24-crossed-polars/check/reader-2026-12-31.md; looked up here in the raw readings). Needs only the standard library.
"""
import csv, glob, io, json, sys
from contextlib import redirect_stdout
from datetime import date, timedelta
from pathlib import Path
from statistics import mean

HERE, SRC = Path(__file__).resolve().parent, sys.argv[1]
FAULTY = {"LAP_1208": ("2024-07-29", "2024-08-05"), "MUR_0299": ("2006-05-10", "2006-05-12")}

text = (HERE / "ground117.py").read_text()
drop = f'''
for _b, _q in days.items():
    if holes[_b]["name"] in {FAULTY!r}:
        _from, _to = (date.fromisoformat(s) for s in {FAULTY!r}[holes[_b]["name"]])
        for _d in [d for d in _q if _from <= d <= _to]:
            del _q[_d]


def winters('''
assert text.count("\ndef winters(") == 1 and text.count("data117/ground.json") == 2 and text.count('(HERE / "data117").mkdir') == 1
code = text.replace("\ndef winters(", drop, 1).replace('"data117/ground.json"', '"data118/ground.json"').replace('(HERE / "data117")', '(HERE / "data118")')
space = {"__file__": str(HERE / "ground117.py"), "__name__": "again"}
with redirect_stdout(io.StringIO()):
    exec(compile(code, "ground117.py, without the faulty days", "exec"), space)

# ---------- what changed against the count of check 117 ----------
old, new = (json.loads((HERE / p).read_text()) for p in ("data117/ground.json", "data118/ground.json"))
changed = []
for way in ("as_fixed", "uppermost"):
    for line in old[way]:
        for hole, w in old[way][line]["winters"].items():
            v = new[way][line]["winters"].get(hole, {"states": {}})["states"]
            changed += [[way, line, hole, y, s, v.get(y)] for y, s in w["states"].items() if v.get(y) != s]
cells = []                                                     # and what of it the page's figure shows: open by both ways, by one, closed
state = lambda g, line, hole, y: tuple(g[w][line]["winters"].get(hole, {"states": {}})["states"].get(y) for w in ("as_fixed", "uppermost"))
for line in old["as_fixed"]:
    for hole in old["as_fixed"][line]["winters"]:
        for y in old["as_fixed"][line]["winters"][hole]["states"]:
            a, b = state(old, line, hole, y), state(new, line, hole, y)
            if a != b:
                cells.append([line, hole, y, a, b])

# ---------- Tsaté: what the network writes and what the thermometers show ----------
table = lambda stem: list(csv.DictReader(open(glob.glob(f"{SRC}/{stem}_2*.csv")[0], encoding="utf-8-sig")))
hole = next(r for r in table("borehole") if r["name"] == "TSA_0117")
says = {r["year"]: {"thaw_depth": r["alt"] or None, "comment": r["comment"] or None} for r in table("alt") if r["borehole_id"] == hole["id"]}
inst = next(r for r in table("bh_inst") if r["borehole_id"] == hole["id"])
day = {}
for r in table("bht_day"):
    if r["borehole_id"] == hole["id"] and r["temp"] not in ("", "NA", "NULL"):
        day.setdefault(r["time"][:10], {})[float(r["depth"])] = float(r["temp"])
hy = lambda d: int(d[:4]) + (d[5:7] >= "10")                   # October to September, named by the year it ends in
pairs, ten, above = {}, {}, {}
for d, q in day.items():
    if 20.0 in q and 20.1 in q:
        pairs.setdefault(hy(d), []).append(q[20.0] - q[20.1])
    if 10.0 in q:
        ten.setdefault(hy(d), []).append(q[10.0])
    if 15.0 in q:
        above.setdefault(hy(d), []).append(q[15.0])
first = min((d for d, q in day.items() if q.get(10.0, -9) > 0), default=None)
out = {"hole": "TSA_0117", "sensors": inst["sensor_type"], "last_calibrated": inst["last_calib"], "the_network_on_the_thaw_depth": says,
       "two_lowest_thermometers_apart": {str(y): {"days": len(v), "mean": round(mean(v), 4)} for y, v in sorted(pairs.items())},
       "at_10_m": {str(y): {"days": len(v), "mean": round(mean(v), 4), "lowest": round(min(v), 3), "highest": round(max(v), 3)} for y, v in sorted(ten.items())},
       "at_15_m": {str(y): {"days": len(v), "mean": round(mean(v), 4)} for y, v in sorted(above.items())}, "first_day_above_0_at_10_m": first,
       "changed_against_check_117": changed, "cells_of_the_figure_changed": cells}
(HERE / "data118/tsate.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print(json.dumps({k: v for k, v in out.items() if k not in ("changed_against_check_117",)}, ensure_ascii=False, indent=1)[:4500]); print(len(changed), changed[:12])
for way in ("as_fixed", "uppermost"):
    for line in new[way]:
        print(way, line, old[way][line]["single"], old[way][line]["two_or_more"], "->", new[way][line]["single"], new[way][line]["two_or_more"])
print([s for s in new["as_fixed"]["+0.00"]["spells"] if s["hole"] == "TSA_0117"], [s["hole"] + str(s["open"]) for s in new["as_fixed"]["+0.00"]["spells"] if len(s["open"]) > 1])
