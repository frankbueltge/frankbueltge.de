#!/usr/bin/env python3
"""Reading 114: how the swings of the made oceans compare: memory from month to month, size, and distance to the edge.

    python3 swings114.py       about half a minute; writes swings114.json

Three makers: the one check 113 used for its tipping oceans (courses113.falling, means over each month), the repaired one
(reading114.oceans, one moment of each month), and the 2023 equation with its paper's own numbers (ews111.simulate_dd23),
which the Studio's made oceans also follow. The middle five of the measured twenty years, the course of the mean taken out.
"""
import json
from pathlib import Path

import numpy as np

import build112 as c
import courses113 as k113
import ews111 as e
import reading114 as r

HERE = Path(__file__).resolve().parent


def main(m=2000):
    x, p = r.record(True)
    f = e.fit_autoregression(x)
    rng = np.random.default_rng(1149)
    was, gone = k113.falling(m, p["k"], float(f["phi"][0]), f["sigma2"], rng)
    now, fell = r.oceans("tipping", m, 240, rng=rng, **p)
    paper, gone2 = e.simulate_dd23(m, c.START, 240, rng)
    out = {"the_record": {"variance": p["var"], "memory": p["phi"]}}
    par, middle = e.DD, c.START + 10                           # the resting state above the edge, in the middle of the record
    height = {"as_check_113_made_them": p["k"] * np.sqrt(r.END - middle), "as_repaired": p["k"] * np.sqrt(r.END - middle),
              "the_2023_equation_with_its_own_numbers": np.sqrt(par["A_lambda0"] / par["A"] ** 2 * (1 - (middle - par["t0"]) / (par["tc"] - par["t0"])))}
    for name, y in (("as_check_113_made_them", was[~gone]), ("as_repaired", now[fell >= 240]), ("the_2023_equation_with_its_own_numbers", paper[~gone2])):
        s = r.swings(y)
        out[name] = {**s, "way_to_the_edge_in_swings": float(height[name] / np.sqrt(s["variance"]))}
    (HERE / "swings114.json").write_text(json.dumps(out, indent=1) + "\n")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
