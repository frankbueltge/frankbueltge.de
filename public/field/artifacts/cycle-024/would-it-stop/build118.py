#!/usr/bin/env python3
"""Reading 118: joins the late ice, the chance rates on monthly sea ice, the recount of the winters and the Atelier's kinds into results118.json and data118.js.

    python3 build118.py        from committed files alone; standard library only

What each part is stands in PREDICTIONS118.md. The files of the earlier states stay as they were; where this reading corrects them, the correction is in results118.json under "corrected".
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
read = lambda f: json.loads((HERE / f).read_text())
late, second, chance, ground, tsate, kinds, warm, shape, shape2 = (read(f"data118/{f}.json") for f in ("late", "second", "chance", "ground", "tsate", "kinds", "warming", "shape", "shape_second"))
R115, R117 = read("results115.json"), read("results117.json")
SHEETS, TAUS, TOLD = ("west", "greenland"), ("0", "10", "30", "100", "300"), {"west": 57, "greenland": 84}
case = lambda s, stop, d: next(c for c in late["sheets"][s]["cases"] if c["stop"] == stop and c["doubling"] == d)

# ---------- the late ice ----------
main = {s: case(s, 2026, 100) for s in SHEETS}
assert all(main[s]["told"] == TOLD[s] == next(c for c in R115["stop"][s]["cases"] if c["stop"] == 2026 and c["doubling"] == 100)["years"] for s in SHEETS)
fit = {s: {t: {k: round(v, 3) for k, v in late["sheets"][s]["fits"][t].items()} for t in TAUS} for s in SHEETS}
P232 = all(fit[s][t]["worse_than_at_once"] < 1.92 for s in SHEETS for t in TAUS[1:])
P233 = all(main[s]["late"]["10"]["false_at_told"] >= 20 for s in SHEETS)
P234 = all(main[s]["best_case"]["30"] is None or main[s]["best_case"]["30"]["years"] > 100 for s in SHEETS)
reach = {t: {s: [round(f([c["late"][t]["false_at_told"] for c in late["sheets"][s]["cases"]]), 1) for f in (min, max)] for s in SHEETS} for t in TAUS}

# ---------- the sea ice ----------
STRICT, KEEP, BOTH = "stricter", "first years keep their slope", "slope taken off the first years"
sea = {k: {h: {r: chance[k][h][r] for r in (KEEP, BOTH, STRICT)} for h in ("means", "lines")} for k in ("antarctic 2015", "arctic 2025")}


# ---------- the winters, counted as in build117.py on the days that are left ----------
def winters():
    out = {}
    for line in ground["as_fixed"]:
        a, b, rows, single, more = ground["as_fixed"][line], ground["uppermost"][line], [], [0, 0], [0, 0]
        for hole in sorted(set(a["winters"]) & set(b["winters"])):
            x, y, state, run = a["winters"][hole]["states"], b["winters"][hole]["states"], {}, 0
            for year in sorted(set(x) & set(y)):
                p = (x[year], y[year]); state[year] = None if None in p else sum(p)
            for s in [state[y] for y in sorted(state)] + ["end"]:
                if s == 2:
                    run += 1
                elif s in (0, "end"):
                    if run:
                        q = single if run == 1 else more; q[0] += 1; q[1] += s == 0
                    run = 0
            if 2 in state.values():
                rows.append({"hole": hole, "site": a["winters"][hole]["site"], "metres": a["winters"][hole]["metres"], "states": state})
        only = lambda q: {"single": q["single"], "two_or_more": q["two_or_more"]}
        out[line] = {"sure": {"single": {"n": single[0], "closed_again": single[1]}, "two_or_more": {"n": more[0], "closed_again": more[1]}}, "as_fixed": only(a), "uppermost": only(b), "holes": len(a["winters"]), "rows": rows}
    return out


W = winters()
same = {line: W[line]["sure"] == R117["ground"][line]["sure"] for line in W}
upper = {line: [R117["ground"][line]["uppermost"]["two_or_more"], W[line]["uppermost"]["two_or_more"]] for line in W}

# ---------- the second program against the first ----------
runs = lambda s, t: [second["sheets"][s]["best_case"][t]["first"]["total"]] + [q[s]["years"][t] for q in second["more_seeds"].values()] + [second["with_the_other_formula_for_the_autocorrelation"][s]["years"][t]]
spread = {s: {t: [min(runs(s, t) + [main[s]["best_case"][t]["years"]]), max(runs(s, t) + [main[s]["best_case"][t]["years"]])] for t in TAUS[:4]} for s in SHEETS}      # both programs, seven runs in all
beside = {s: {t: {"false_at_told": [round(main[s]["late"][t]["false_at_told"], 1), round(second["sheets"][s]["at_fixed"][t], 1)], "best_case_years": [(main[s]["best_case"][t] or {}).get("years"), ((second["sheets"][s]["best_case"].get(t) or {}).get("first") or {}).get("total")],
                  "worse_than_at_once": [fit[s][t]["worse_than_at_once"], round(second["sheets"][s]["fits"][t]["worse_than_tau0"], 3)]} for t in TAUS} for s in SHEETS}

# ---------- the better test, both programs ----------
PACES = ("50", "100", "200")
both = lambda ours, theirs: [min(ours[0], *theirs), ours[1], max(ours[2], *theirs)]                      # the middle of our five runs, the ends over both programs
theirs = [{s: shape2[s] for s in SHEETS}, *(q for q in shape2.get("more_seeds", {}).values())]
shaped = {s: {"knows": {t: {d: both(shape["sheets"][s]["knows"][t][d], [q[s]["knows"][t][d] for q in theirs]) for d in PACES} for t in TAUS},
              "unknown": {d: both(shape["sheets"][s]["does_not_know"][d], [q[s]["does_not_know"][d] for q in theirs]) for d in PACES}} for s in SHEETS}
apart = max(max(v[1] - v[0], v[2] - v[1]) for s in SHEETS for v in [shaped[s]["unknown"][d] for d in PACES] + [shaped[s]["knows"][t][d] for t in TAUS for d in PACES])
losses = {s: {t: [round(main[s]["late"][t][k], 1) for k in ("loss_at_the_stop", "loss_in_the_end")] for t in TAUS} for s in SHEETS}

held = lambda v: "held" if v else "failed"
out = {"reading": 118, "made": "2026-12-31", "verdicts": {"P232": held(P232), "P233": held(P233), "P234": held(P234)}, "late_ice": {"fits": fit, "stop_2026_doubling_100": main, "false_at_told_over_all_stops_and_paces": reach,
       "best_case_by_pace": {s: {str(d): {t: (case(s, 2026, d)["best_case"][t] or {}).get("years") for t in TAUS} for d in (50, 100, 200)} for s in SHEETS}}, "better_test": {"years": shaped, "furthest_from_the_middle": apart, "passing_when_slowness_is_not_known": {s: dict(zip(["at_years", *PACES], [shape["passing_at_years"], *(shape["sheets"][s]["passing"][d] for d in PACES)])) for s in SHEETS}}, "losses": losses, "second_program": beside, "best_case_over_all_runs_of_both_programs": spread,
       "sea_ice_by_chance": sea, "winters": {line: {k: v for k, v in q.items() if k != "rows"} for line, q in W.items()}, "winters_same_as_before": same, "winters_uppermost_two_or_more_before_and_now": upper, "tsate": {k: v for k, v in tsate.items() if k != "changed_against_check_117"},
       "called_irreversible": kinds,
       "corrected": ["The wait of 57 and 84 years belongs to one simple test, and holds only if ice that crosses nothing answers the warming at once.",
                     "State 3 said that with the stricter reading the third Antarctic test misses by two hundredths. It stands {} standard errors above the first years where 2 are needed.".format(sea["antarctic 2015"]["means"][STRICT]["standard_errors_above_where_2_are_needed"][0]),
                     "State 3 said that no reading of the rules makes a test sound in the Arctic in 2025. One does: {} standard errors where 2 are needed, when the slope is taken off the first years too; with each month's own trend taken off as well two do, this one at {}.".format(*(sea["arctic 2025"][h][BOTH]["standard_errors_above_where_2_are_needed"][0] for h in ("means", "lines"))),
                     "State 3 named Tsaté as a second place above freezing. Its own network calls the readings from 2023 on unreliable."]}
(HERE / "results118.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
page = {"late": {s: {"fits": {t: {k: late["sheets"][s]["fits"][t][k] for k in ("a", "b", "rho", "sd")} for t in TAUS}, "cases": [[c["stop"], c["doubling"], c["told"], [round(c["late"][t]["false_at_told"], 2) for t in TAUS],
        [c["best_case"][t] and [c["best_case"][t][k] for k in ("years", "begin_after", "read")] for t in TAUS] if "best_case" in c else None] for c in late["sheets"][s]["cases"]]} for s in SHEETS},
        "warming": [warm["years"][str(y)] for y in range(1880, 2026)], "sea": sea, "ground": W, "kinds": kinds, "spread": spread, "shape": {**shaped, "apart": apart}, "losses": losses, "verdicts": out["verdicts"], "fits": {s: {t: fit[s][t]["worse_than_at_once"] for t in TAUS} for s in SHEETS}}
(HERE / "data118.js").write_text("window.DATA118=" + json.dumps(page, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(json.dumps({k: out[k] for k in ("verdicts", "second_program", "best_case_over_all_runs_of_both_programs", "winters_same_as_before", "winters_uppermost_two_or_more_before_and_now", "called_irreversible", "corrected")}, ensure_ascii=False, indent=1))
