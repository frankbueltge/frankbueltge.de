#!/usr/bin/env python3
"""Reading 114: hold the figures of the paper and of the summary against the committed results. Standard library only.

    python3 check_paper114.py
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRES = HERE.parents[2] / "presentations" / "cycle-023"
read = lambda f: json.loads((HERE / f).read_text())
R1, R2, R3, LEAN, ON, SW, CALM, COURSE = (read(f) for f in ("results111.json", "results112.json", "results113.json", "lean114.json", "on114.json", "swings114.json",
                                                            "calm113.json", "courses113.json"))
STUDIO, LIST = read("results114.json")["studio"]["sounding_of_running"], read("dates113.json")["statements"]
raw, brief = (PRES / "paper.md").read_text(), (PRES / "SUMMARY.md").read_text()
flat = lambda s: re.sub(r"\s+", " ", s)
paper, summary = flat(raw), flat(brief)
f1, r0, minus = (lambda v: f"{v:.1f}"), (lambda v: f"{v:.0f}"), (lambda v, k=2: f"{v:.{k}f}".replace("-", "−"))
W1, W2, RATE, D = R1["worlds"], R2["worlds"], R3["rates"]["worlds"], R3["dates"]
KINDS, YEARS = ("steady", "thinning", "slowing", "tipping"), (2024, 2034, 2044, 2054)
row = {r["year"]: r["kinds"] for r in ON["readings"]}
any_ = {y: {k: v["any_of_seven"]["share"] for k, v in r.items()} for y, r in row.items()}
odds = {y: 100 * any_[y]["tipping"] / (any_[y]["tipping"] + any_[y]["slowing"]) for y in YEARS}
made = {w: {k: v["as_published"] for k, v in LEAN[w]["kinds"].items()} for w in ("with_wind", "without_wind")}
late = {w: {k: v["as_late_as_the_ocean"]["share"] for k, v in m.items()} for w, m in made.items()}
verdicts = {k: v["held"] for r in (R1, R2, R3, read("results114.json")) for k, v in r["verdicts"].items()}
science = [s for s in LIST if s["basis"] != "question"]
gives = lambda s: any({"from", "around"} & set(m) for m in s["marks"])
c65, slope, dry = COURSE["all"]["courses"]["tipping"]["6"], R3["courses"]["all"]["slope"], R3["courses"]["without_wind"]["slope"]
above = [any_[y]["thinning"] - any_[y]["steady"] for y in any_]
winters = [v["best_year"] for k, v in R3["winters"]["all"].items() if k != "whole record"]
name = {"steady": "steady", "thinning": "weakening", "slowing": "weakening and slower", "tipping": "tipping in 2065"}
RULE = read("results114.json")["tipping_after_the_alarm_if_as_likely_as_slowing_before"]["2044"]
four, one = RULE["at least 4"], RULE["B23 variance"]
F = ON["fell_by_march_2064"]
table = lambda label, values: f"| {label} | " + " | ".join(values) + " |"

want = [(paper, t) for t in [
    f"variance of {R1['ocean']['fit']['variance']:.2f} Sv²", f"at least one of the seven sounds in {f1(W1['no_change']['any_of_seven']['share'] + 1e-9)} % (95 % interval 21.4 to 25.0)",
    f"in {f1(W1['dd23_collapse_2065']['any_of_seven']['share'])} %. Of {len(science)} scientific statements",
    f"{sum(map(gives, science))} name years, two were read from the direct record", f"slope, {minus(slope['sv_per_decade'])} sverdrups (Sv) a decade ({minus(slope['ci95'][0])} to {minus(slope['ci95'][1])})",
    f"comes to {f1(late['with_wind']['tipping'])} % of made oceans that tip in 2065, {f1(late['with_wind']['thinning'])} % of those that only weaken and {f1(late['with_wind']['steady'])} % of steady ones",
    f"In March 2034 at least one sounds in {r0(any_[2034]['tipping'])} % of the made oceans", f"in {r0(any_[2034]['slowing'])} % of those that weaken", f"to {r0(odds[2034])} in 100; in 2044 to {r0(odds[2044])}",
    table("no change coming", [f1(W1["no_change"]["any_of_seven"]["share"] + 1e-9), f1(RATE["steady"]["any_of_seven"])]), table("2023 equation, held still", [f1(W1["dd23_no_ramp"]["any_of_seven"]["share"] + 1e-9), f1(RATE["held"]["any_of_seven"])]),
    table("2023 equation, collapse set for 2065", [f1(W1["dd23_collapse_2065"]["any_of_seven"]["share"]), f1(RATE["set"]["any_of_seven"])]),
    f"sounds alone in {f1(W1['no_change']['tests']['DD23 variance']['share'])} %", f"the seven mislead in {f1(RATE['steady']['any_with_the_printed_rule_of_2023'])} %", f"{f1(RATE['steady']['first_years_with_their_slope']['DD23'][0])} % if the first years keep",
    f"The record loses {abs(slope['sv_per_decade']):.2f} Sv a decade (95 % interval {abs(slope['ci95'][0]):.2f} to {abs(slope['ci95'][1]):.2f}), {abs(dry['sv_per_decade']):.2f} ({abs(dry['ci95'][0]):.2f} to {abs(dry['ci95'][1]):.2f}) without",
    f"stands at {f1(R3['courses']['all']['line']['at_2100'])} Sv in 2100", f"fits the 240 months {c65['worse_in_2065']:.2f} log-likelihood units worse", f"every year of tipping from {c65['from']} on", f"({r0(R3['courses']['all']['five_sv_a_decade'])} units worse)",
    f"the method answers {r0(D['june_2011']['with'][0])} and puts the edge at −41 Sv", f"at 6 Sv it answers {r0(D['edge_at_6_sv']['with']['year'])}",
    f"answers are {r0(D['june_2011']['without'][0])} and {r0(D['edge_at_6_sv']['without']['year'])} ({r0(D['edge_at_6_sv']['without']['from'])} to {r0(D['edge_at_6_sv']['without']['to'])})",
    f"August 2009, gives {r0(D['best_beginning']['with'][0])}", f"between {round(min(winters) + 0.01)} and {r0(max(winters))}, and without the wind it is {r0(D['best_beginning']['without'][0])}",
    f"({f1(W2['no_change']['before_2100']['share'])} % of steady oceans", f"held still ({int(W2['dd23_no_ramp']['before_2100']['share'])} %)",
    f"no year before 2100 in {r0(100 - W2['sea_collapse_2065']['before_2100']['share'])} % of records with the ocean's own swings and in {r0(100 - W2['dd23_collapse_2065']['before_2100']['share'])} %",
    *[table(name[k], [f1(late["with_wind"][k]), f1(late["without_wind"][k]), f1(made["with_wind"][k]["before_2100"]["share"])]) for k in KINDS],
    f"in {r0(LEAN['with_wind']['told_apart_in_pairs']['as_published']['thinning'])} of 100 pairs. So the record leans",
    *[table(name[k], [f1(any_[y][k] + 1e-9) for y in YEARS]) for k in KINDS],
    table("*tipping oceans gone over before*", [f"*{f1(100 * row[y]["tipping"]["fallen_already"] / ON["records"] + 1e-9)}*" for y in YEARS]),
    table("*a tipping, once an alarm has come*", [f"*{r0(odds[y])}*" for y in YEARS[:3]] + ["–"]),
    f"in March 2054 {ON['records'] - row[2054]['tipping']['fallen_already']} of 2,000 still run, in March 2064 none", f"an alarm before the end in {r0(F['with_an_alarm_at_a_reading_before']['share'])} % of them",
    f"in sixty years by {r0(ON['first_alarm']['slowing']['share'])} % of the oceans that weaken and recover more slowly, and by {r0(ON['first_alarm']['steady']['share'])} % of steady ones",
    f"{r0(100 - any_[2024]['tipping'])} % are silent in March 2024", f"each month keeps {SW['the_2023_equation_with_its_own_numbers']['memory']:.2f} of the last one's deviation, in ours {SW['as_repaired']['memory']:.2f}",
    f"too long a memory ({SW['as_check_113_made_them']['memory']:.2f} from one month to the next, where the record has {SW['the_record']['memory']:.2f})",
    "in " + ", ".join(r0(100 * STUDIO[str(y)]["set"][0] / STUDIO[str(y)]["set"][1]) for y in YEARS[:3]) + f" and {r0(100 * STUDIO['2054']['set'][0] / STUDIO['2054']['set'][1])} %",
    "against " + ", ".join(r0(100 * STUDIO[str(y)]["still"][0] / 600) for y in YEARS[:3]) + f" and {r0(100 * STUDIO['2054']['still'][0] / 600)} %",
    f"four of the seven together make it {r0(four['chance'])} in 100 in 2044, and sound in {r0(four['tipping'])} % of the tipping oceans", f"it comes in {four['tipping']} % of the tipping oceans and in {four['slowing']} % of the slowing ones",
    f"comes in {one['tipping']} and {one['slowing']} %",
    "names a year before 2100 for {set} of 100 with the end set, {thin} that only weaken and {still} with nothing coming".format(**{k: r0(v / 6) for k, v in read("results114.json")["studio"]["dated_before_2100_of_600"].items()}),
    f"({f1(min(above)).replace('-', '−')} to {f1(max(above)).replace('-', '−')} points)", f"**held** ({any_[2054]['tipping'] / any_[2054]['slowing']:.2f})", f"{sum(verdicts.values())} of our {len(verdicts)} predictions held",
    f"The two searches share {R3['list']['search']['on_both']} statements", f"in {R3['agreement']['years']['same']} of 20 rows and on the line in {R3['agreement']['line']['same']} (κ {R3['agreement']['line']['kappa']})"]]
for label, basis in (("stand-ins for the current (sea temperature, salinity)", "stand-in"), ("climate and ocean models", "models"), ("assessments", "assessment"), ("the direct record", "direct")):
    of = [s for s in LIST if s["basis"] == basis]
    want.append((paper, table(label, [str(len(of)), str(sum(map(gives, of)))])))
want += [(summary, t) for t in [
    f"at least one of the seven sounds in {r0(W1['no_change']['any_of_seven']['share'])} of 100", f"{r0(100 - any_[2024]['tipping'])} of 100 are as silent today", f"{len(science)} scientific statements since 2019, {sum(map(gives, science))} name years",
    f"answers {r0(D['june_2011']['with'][0])} on the measured record", f"Ten of {len(LIST)} say how low", f"sound in {r0(any_[2034]['tipping'])} of 100 that tip, and in {r0(any_[2034]['slowing'])} of 100 that only weaken",
    f"tipping {r0(odds[2034])} in 100 likely. By 2044 it is {r0(odds[2044])}", f"{sum(verdicts.values())} of our {len(verdicts)} predictions held", f"it is {r0(late['with_wind']['tipping'])}", f"they agreed on {R3['agreement']['years']['same']} of 20"]]
bad = [t for text, t in want if t not in text]
rows = re.findall(r"^\| (P\d+) \| .*? \| \*\*(\w+)", raw, re.M)
more = {"the verdicts in the table": rows == [(k, "held" if v else "failed") for k, v in verdicts.items()], "three to one, two to one": round(late["with_wind"]["thinning"] / late["with_wind"]["tipping"]) == 3 and round(late["without_wind"]["thinning"] / late["without_wind"]["tipping"]) == 2,
        "ten lines, eight of them scientific": sum(bool(s["line"]) for s in LIST) == 10 and sum(bool(s["line"]) for s in science) == 8, "nobody named": not any(s["judge"] for s in science),
        "highest ratio": round(max(W1["dd23_collapse_2065"]["tests"][t]["share"] / max(W1["dd23_no_ramp"]["tests"][t]["share"], 1e-9) for t in ON["tests"][:7]), 2) == 1.79,
        "half over by early 2044": 2043.75 < F["year_quantiles"]["p50"] < 2044.5, "the best of the single tests that sound at all often": max((v["chance"], k) for k, v in RULE.items() if not k.startswith("at least") and v["tipping"] >= 20)[1] == "B23 variance",
        "no gap left": "{{" not in raw + brief, "one line for the programme": sum(x.startswith("For the programme: ") for x in brief.split("\n")) == 1,
        "the last line is the next step": brief.strip().split("\n")[-1].startswith("Next step: ")}
bad += [k for k, ok in more.items() if not ok]
print(len(want) + len(more), "checks of the paper and the summary,", len(bad), "failed", *bad, sep="\n" if bad else " ")
raise SystemExit(bool(bad))
