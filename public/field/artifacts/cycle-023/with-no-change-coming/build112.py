"""Study 112: the published dating method on the direct record, and on records made with and without a collapse coming.

  python3 build112.py ocean         the direct record: the date, and what moves it
  python3 build112.py edge          the direct record again, with the distance to the tipping edge set by hand
  python3 build112.py worlds [k n]  the same method on made records (part k of n, to run side by side)
  python3 build112.py begins [k n]  no change coming, and the beginning chosen freely (parts as above)
  python3 build112.py results       everything into results112.json and data112.js

Needs numpy, study 111's monthly means and its fit (data111/), and dates112.json for the last step. Seeds are fixed.
"""
import json
import sys
from pathlib import Path

import numpy as np

import date112 as d
import ews111 as e
from build111 import DATA as D111, FIRST, MONTHS, load, rate

HERE = Path(__file__).resolve().parent
TMP = Path("/tmp")
START = FIRST[0] + (FIRST[1] - 1) / 12                        # April 2004
K0 = round(MONTHS * 54 / 151)                                 # the change begins after 54 of 151 years: June 2011
SWEEP = (round(MONTHS * 40 / 151), round(MONTHS * 80 / 151))  # 1910 to 1950 of 1870 to 2020
T0 = START + K0 / 12
BEGINNINGS = range(SWEEP[0], SWEEP[1] + 1, 3)
RECORDS, PART = 2000, 200
LONG = {"months": 1812, "start": 1870.0, "k0": 648}
WORLDS = ("no_change", "dd23_no_ramp", "dd23_collapse_2065", "kind_case", "no_change_151", "collapse_2065_151",
          "sea_collapse_2065", "no_change_converted", "sea_slowing")   # the last three: added after the results were seen
LEVEL, LINE = 16.9, 6.0                                       # Sv: the record's own mean, and Baker et al.'s line
FALL = (LEVEL - LINE) * (1 - np.sqrt(1 - (START + MONTHS / 12 - T0) / (2065 - T0)))   # Sv lost by 2024 on that course


def make(world, m, rng):
    """m records of a world, and which of them had already fallen over."""
    if world == "sea_collapse_2065":
        return sea(m, rng)
    if world == "sea_slowing":                                # as much weaker by 2024 as in the world above, but no edge
        x, gone = make("no_change", m, rng)
        years = np.maximum(START + (np.arange(MONTHS) + 0.5) / 12 - T0, 0)
        return e.remove_calendar_mean(x - FALL * years / years[-1]), gone
    if world.startswith("no_change") and not world.endswith("_151"):
        f = json.loads((D111 / "ocean.json").read_text())["fit"]
        return e.remove_calendar_mean(e.simulate_autoregression(np.array(f["phi"]), f["sigma2"], m, MONTHS, rng)), np.zeros(m, bool)
    if world.endswith("_151"):
        ramp = world.startswith("collapse")
        return e.simulate_dd23(m, LONG["start"], LONG["months"], rng, ramp=ramp, spin_up=74.0 if ramp else 20.0)
    par = {**e.DD, "t0": T0} if world == "kind_case" else e.DD
    x, gone = e.simulate_dd23(m, START, MONTHS, rng, ramp=world != "dd23_no_ramp", par=par)
    return e.remove_calendar_mean(x), gone


def sea(m, rng, tc=2065.0, steps=40):
    """The fold with the direct record's own swings and memory: it stands still to June 2011, then moves to its edge,
    LINE, which it reaches at tc. In sverdrups."""
    f = json.loads((D111 / "ocean.json").read_text())["fit"]
    alpha, var, D = -12 * np.log(f["phi"][0]), f["sigma2"] / (1 - f["phi"][0] ** 2), LEVEL - LINE
    A, dt, early = alpha / (2 * D), 1 / (12 * steps), 24
    x, gone, out = np.full(m, D), np.zeros(m, bool), np.empty((m, MONTHS))
    for k in range(-early, MONTHS):
        mean = np.zeros(m)
        for j in range(steps):
            t = START + (k + (j + 0.5) / steps) / 12
            lam = -A * D ** 2 * (1 - max(0.0, (t - T0) / (tc - T0)))
            x = x - (A * x * x + lam) * dt + np.sqrt(2 * alpha * var * dt) * rng.standard_normal(m)
            gone |= x < -D
            x = np.maximum(x, -D)                             # a current that has fallen over stays down
            x = np.where(gone, -D, x)
            mean += x / steps
        if k >= 0:
            out[:, k] = mean
    return e.remove_calendar_mean(out), gone


def dated(x, world, **kw):
    if world == "no_change_converted":
        return d.date(x * 0.26, K0, START, rescale=False, **kw)
    if world.endswith("_151"):
        return d.date(x, LONG["k0"], LONG["start"], rescale=False, block=20, **kw)
    return d.date(x, K0, START, **kw)


def worlds(k=0, n=1, first=0):
    jobs = [(w, p) for w in range(first, len(WORLDS)) for p in range((1000 if WORLDS[w].endswith("_151") else RECORDS) // PART)]
    for w, p in jobs[k::n]:
        x, gone = make(WORLDS[w], PART, np.random.default_rng([112, w, p]))
        r, bare = dated(x, WORLDS[w]), dated(x, WORLDS[w], penalty=0.0)
        np.save(TMP / f"w112-{w}-{p}.npy", np.stack([r["tc"], r["A"], r["q"], bare["tc"], gone.astype(float)], 1))


def begins(k=0, n=1):
    """No edge anywhere, and the reader free to choose when the change began: 22 beginnings for every record, on
    steady oceans and on oceans that only slow (the second asked for by the critique)."""
    for w, p in [(w, p) for w in ("no_change", "sea_slowing") for p in range(RECORDS // PART)][k::n]:
        x, _ = make(w, PART, np.random.default_rng([112, WORLDS.index(w), p]))
        fits = [d.date(x, k0, START) for k0 in BEGINNINGS]
        np.save(TMP / f"w112-begins-{w}-{p}.npy", np.stack([[f["tc"], f["nll_still"] - f["nll"]] for f in fits]))


def one(x, **kw):
    r = d.date(x[None], kw.pop("k0", K0), START, **kw)
    tc = float(r["tc"][0])
    return {"year": None if not np.isfinite(tc) else tc, "A": float(r["A"][0]), "q": float(r["q"][0]),
            "gain": float(r["nll_still"][0] - r["nll"][0])}


LOW = ("2009-12", "2010-01", "2010-02", "2010-03", "2010-12")  # study 111's five low winter months


def mended(doc, raw):
    """The record with the five low winter months set to what their calendar month shows without them."""
    low = [doc["months"].index(m) for m in LOW]
    out = raw.copy()
    for k in low:
        out[k] = np.mean([raw[j] for j in range(k % 12, MONTHS, 12) if j not in low])
    return e.remove_calendar_mean(out[None])[0]


def ocean():
    doc, raw, x = load()
    f = json.loads((D111 / "ocean.json").read_text())["fit"]
    mu, al, s2 = (float(v[0]) for v in d.baseline(x[None, :K0]))
    sd = float(np.sqrt(s2 / (2 * al)))
    out = {"k0": K0, "begins": T0, "baseline": {"mean": mu, "alpha_per_year": al, "sd": sd},
           "after": {"mean": float(x[K0:].mean()), "sd": float(x[K0:].std())},
           "registered": one(x), "without_penalty": one(x, penalty=0.0),
           "without_penalty_or_floor": one(x, penalty=0.0, a_min=0.01), "penalty_as_printed": one(x, penalty=0.004),
           "paper_conversion": one(x * 0.26, rescale=False),
           "sweep": [{"k0": k, **one(x, k0=k)} for k in range(SWEEP[0], SWEEP[1] + 1)],
           "sweep_without_penalty": [{"k0": k, **one(x, k0=k, penalty=0.0)} for k in range(SWEEP[0], SWEEP[1] + 1)],
           "sweep_without_the_low_months": [{"k0": k, **one(mended(doc, raw), k0=k)} for k in range(SWEEP[0], SWEEP[1] + 1)]}
    (HERE / "data112").mkdir(exist_ok=True)
    (HERE / "data112" / "ocean.json").write_text(json.dumps(out, indent=1) + "\n")
    for k in ("registered", "without_penalty", "without_penalty_or_floor", "penalty_as_printed", "paper_conversion"):
        print(k, out[k])
    y = [s["year"] for s in out["sweep"]]
    print("sweep", [None if v is None else round(v) for v in y])
    print("bare ", [None if s["year"] is None else round(s["year"]) for s in out["sweep_without_penalty"]])
    print("mended", [s["year"] and round(s["year"]) for s in out["sweep_without_the_low_months"]])
    print(out["baseline"], out["after"])


def given_edge(x, k0, D):
    """The likeliest date if the edge lies D sverdrups below the level of the first k0 months, its likelihood against
    no change, and the span of dates that fit nearly as well (1.92 below the best). No penalty: D is given."""
    mu, al, s2 = d.baseline(x[None, :k0])
    A = al / (2 * D)
    q = np.concatenate([[0.0], np.geomspace(1e-4, d.QMAX, 6000)])[None, :]
    v = d.nll(x[None, k0 - 1:], mu, al, s2, np.repeat(A[:, None], q.shape[1], 1), q, 0.0)[0]
    j, year = int(np.argmin(v)), lambda s: None if s <= 0 else float(START + k0 / 12 + (MONTHS - k0) / 12 / s)
    fits = q[0][v <= v[j] + 1.92]
    return {"k0": k0, "edge": D, "year": year(q[0, j]), "gain": float(v[0] - v[j]), "from": year(fits.max()), "to": year(fits.min())}


def edge():
    doc, raw, x = load()
    level = float(raw.mean()) + float(x[:K0].mean())
    lines = {"10 Sv": level - 10, "6 Sv": level - 6, "5 Sv": level - 5, "0 Sv": level}
    out = {"level_before": level, "lines": {k: given_edge(x, K0, v) for k, v in lines.items()},
           "across": [given_edge(x, K0, float(v)) for v in range(5, 61)],
           "beginnings_at_6_Sv": [given_edge(x, k, level - 6) for k in range(SWEEP[0], SWEEP[1] + 1)]}
    (HERE / "data112" / "edge.json").write_text(json.dumps(out, indent=1) + "\n")
    print(level); [print(k, v) for k, v in out["lines"].items()]
    print([(r["edge"], r["year"] and round(r["year"]), round(r["gain"], 2)) for r in out["across"][::5]])
    print([(r["k0"], r["year"] and round(r["year"]), round(r["gain"], 1)) for r in out["beginnings_at_6_Sv"]])


DECADES = tuple(range(2020, 2200, 10))


def tally(t):
    """Of 100 records: dated before a year, near 2065, later, never. t: tipping years, inf for none."""
    out = {k: rate(v) for k, v in {
        "before_2050": t < 2050, "before_2100": t < 2100, "before_2200": t < 2200,
        "within_ten_years_of_2065": (t >= 2055) & (t <= 2075), "later_than_2200": (t >= 2200) & np.isfinite(t),
        "no_date": np.isinf(t), "not_datable": np.isnan(t)}.items()}
    out["decades"] = [int(((t >= y) & (t < y + 10)).sum()) for y in DECADES]
    out["records"] = len(t)
    return out


def results():
    doc, raw, x = load()
    o, g = (json.loads((HERE / "data112" / f"{k}.json").read_text()) for k in ("ocean", "edge"))
    W = {}
    for w, name in enumerate(WORLDS):
        a = np.concatenate([np.load(f) for f in sorted(TMP.glob(f"w112-{w}-*.npy"))])
        want = 1000 if name.endswith("_151") else RECORDS
        assert len(a) == want, (name, len(a))
        W[name] = {**tally(a[:, 0]), "without_penalty": tally(a[:, 3]), "fallen_already": int(a[:, 4].sum()), "made": want}
        if name == "collapse_2065_151":
            t = np.sort(a[:, 0])
            check = {"what": "1,000 records of 151 years from the paper's equation, collapse set for 2065, dated by date112.py",
                     "mean": float(t.mean()), "ci95": [float(v) for v in np.quantile(t, [.025, .975])],
                     "ci66": [float(v) for v in np.quantile(t, [.17, .83])],
                     "within_published": float(100 * np.mean((t >= 2037) & (t <= 2109))),
                     "published": {"mean": 2065, "ci95": [2037, 2109], "ci66": [2048, 2082]}}
    top = max(s["gain"] for s in o["sweep"] if s["k0"] in BEGINNINGS)

    def freely(w):
        b = np.concatenate([np.load(f) for f in sorted(TMP.glob(f"w112-begins-{w}-*.npy"))], 2)
        ok = np.isfinite(b[:, 1]).all(0)
        tc, gain = b[:, 0][:, ok], b[:, 1][:, ok]
        best = tc[gain.argmax(0), np.arange(tc.shape[1])]
        return {"records": int(ok.sum()), "any_beginning_before_2100": rate((tc < 2100).any(0)),
                "best_beginning_before_2100": rate(best < 2100), "gain_as_large_as_the_oceans": rate(gain.max(0) >= top)}

    top_at = max(o["sweep"], key=lambda s: s["gain"])
    free = {"beginnings": list(BEGINNINGS), "steady": freely("no_change"), "slowing": freely("sea_slowing"),
            "ocean": {"k0": top_at["k0"], "month": doc["months"][top_at["k0"]], "year": top_at["year"], "gain": top_at["gain"]},
            "ocean_without_the_low_months": {"earliest": min(s["year"] for s in o["sweep_without_the_low_months"]),
                                             "at_the_same_month": next(s["year"] for s in o["sweep_without_the_low_months"] if s["k0"] == top_at["k0"])}}
    reg = o["registered"]
    scale = d.SD_THERE / o["baseline"]["sd"]
    reg = {**reg, "edge_below": o["baseline"]["alpha_per_year"] / (2 * reg["A"]) / scale}
    reg["edge_at"] = g["level_before"] - reg["edge_below"]
    D = json.loads((HERE / "dates112.json").read_text())["statements"]
    science = [s for s in D if s["basis"] != "question"]
    gives = [s for s in science if any({"from", "around"} & set(m) for m in s["marks"])]
    sums = {"statements": len(D), "science": len(science), "science_naming_years": len(gives),
            "science_only_saying_not_before": len(science) - len(gives), "read_from_the_direct_record": 0,
            "name_a_line": [s["id"] for s in D if s["line"]], "name_a_judge": [s["id"] for s in D if s["judge"]],
            "science_naming_a_judge": len([s for s in science if s["judge"]]),
            "ranges_already_begun": sorted({s["id"] for s in science for m in s["marks"] if m.get("from", 9999) < 2027}),
            "by_basis": {b: sum(s["basis"] == b for s in D) for b in ("stand-in", "models", "assessment", "question")}}
    P = {"P214": {"held": W["no_change"]["before_2100"]["share"] > 20, "share": W["no_change"]["before_2100"]["share"]},
         "P215": {"held": reg["year"] is None or reg["year"] >= 2100, "year": reg["year"]},
         "P216": {"held": W["dd23_collapse_2065"]["within_ten_years_of_2065"]["share"] < 25,
                  "share": W["dd23_collapse_2065"]["within_ten_years_of_2065"]["share"]}}
    R = {"study": 112, "session": 312, "date": "2026-12-24", "check": check, "ocean": {**{k: o[k] for k in o if not k.startswith("sweep")}, "registered": reg},
         "edge": {k: g[k] for k in ("level_before", "lines")}, "beginning_chosen_freely": free, "worlds": W,
         "slowing_sv_by_2024": float(FALL), "decades": list(DECADES), "dates": sums, "verdicts": P}
    (HERE / "results112.json").write_text(json.dumps(R, indent=1) + "\n")
    mend = mended(doc, raw)
    page = {**{k: R[k] for k in ("check", "ocean", "edge", "beginning_chosen_freely", "worlds", "slowing_sv_by_2024", "decades", "verdicts")},
            "sums": sums, "statements": [{k: v for k, v in s.items() if k != "atelier_id"} for s in D],
            "sweep": [[s["k0"], s["year"]] for s in o["sweep"]], "mended": [round(float(v), 4) for v in mend],
            "method": {"dt": d.DT, "penalty": d.PENALTY, "a_min": d.A_MIN, "a_max": d.A_MAX, "sd_there": d.SD_THERE, "start": START, "k0": K0, "from": SWEEP[0], "to": SWEEP[1]}}
    (HERE / "data112.js").write_text("/* Written by build112.py. */\nwindow.DATA112 = " + json.dumps(page, ensure_ascii=False) + ";\n")
    print(json.dumps({"check": check, "free": free, "registered": reg, "dates": sums, "verdicts": P}, indent=1))
    for k, v in W.items():
        print(k, {a: v[a]["share"] for a in ("before_2050", "before_2100", "before_2200", "within_ten_years_of_2065", "later_than_2200", "no_date")}, v["records"], sum(v["decades"]))


if __name__ == "__main__":
    cmd, args = sys.argv[1], sys.argv[2:]
    {"ocean": ocean, "edge": edge, "results": results, "worlds": lambda *a: worlds(*map(int, a)), "begins": lambda *a: begins(*map(int, a))}[cmd](*args)
