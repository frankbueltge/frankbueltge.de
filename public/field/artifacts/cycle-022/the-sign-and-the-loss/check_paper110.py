#!/usr/bin/env python3
"""Reading 110: hold the paper's and the summary's figures against the committed results. Standard library only.

    python3 check_paper110.py
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
PRES = os.path.join(HERE, "../../../presentations/cycle-022")
R = {n: json.load(open(os.path.join(HERE, f"results{n}.json"))) for n in (107, 108, 109, 110)}
C = json.load(open(os.path.join(HERE, "codes110.json")))
paper = re.sub(r"\s+", " ", open(os.path.join(PRES, "paper.md"), encoding="utf-8").read())
summary = re.sub(r"\s+", " ", open(os.path.join(PRES, "SUMMARY.md"), encoding="utf-8").read())


def signed(x):
    return f"{x:+.2f}".replace("-", "−")


years = {str(y["year"]): y["ge4"]["share"] for y in (R[107].get("annual") or R[107].get("years"))}
s9, s10, area = R[109]["sign_loss"], R[110]["within"], R[109]["reef_area"]
verdicts = {**R[107]["verdicts"], **R[108]["verdicts"], **R[109]["verdicts"], **R[110]["verdicts"]}
words = [v["verdict"] if "verdict" in v else ("held" if v["held"] else "failed") for v in verdicts.values()]
ends = R[110]["world"]
want = [
    *[(paper, f"{years[y]:.1f} %") for y in ("1998", "2010", "2016", "2024", "2025", "2026")],
    (paper, f"{R[107]['verdicts']['P200']['gcbe4']} %"), (paper, f"{R[107]['verdicts']['P200']['gcbe3']} %"),
    (paper, f"{area['assessed']['low']} to {area['assessed']['high']:.1f} %"),
    (paper, f"{area['all']['high_if_dd_lost']} % if every ecoregion"),
    (paper, f"{area['assessed']['n']} of {area['n']} ecoregions"),
    (paper, f"all {s9['n']} sector-years"),
    (paper, f"is {signed(s9['rho4'])} (95 % interval {signed(s9['ci4'][0])} to {signed(s9['ci4'][1])})"),
    (paper, f"the {s9['hot']['n']} sector-years with half"), (paper, f"in 47 % of the other {s9['cool']['n']}"),
    (paper, f"Of the {s9['falls_quarter']['n']} falls of a quarter or more, {s9['falls_quarter']['under10']} came"),
    (paper, f"cover fell in {s9['hot8']['fell']} of {s9['hot8']['n']} cases"),
    (paper, f"is {signed(s10['rho_within'])} ({signed(s10['ci_within'][0])} to {signed(s10['ci_within'][1])}) over "
            f"{s10['summers']} hot summers and {s10['n']} sector-summers"),
    (paper, f"{signed(R[110]['one_step']['rho_within'])} ({signed(R[110]['one_step']['ci_within'][0])} to "
            f"{signed(R[110]['one_step']['ci_within'][1])})"),
    (paper, f"({signed(R[110]['marking']['rho'])} over {R[110]['marking']['n']} sector-summers)"),
    (paper, f"({signed(R[110]['marking']['others_rho'])} over {R[110]['marking']['others_n']})"),
    (paper, f"Of the {R[110]['marking']['pairs']} pairs"),
    (paper, f"{R[109]['matched']} of {R[109]['coded']} coded losses"),
    (paper, f"the loss to 2018 is {R[110]['since_1978']} %"),
    (paper, f"runs from {min(w['lo'] for w in ends if w['unit'] == 'coral')} to {max(w['hi'] for w in ends)} %"),
    (paper, "Four rest on a line, two on a cause, three on coral already dead"),
    (summary, f"{words.count('held')} of our {len(words)} predictions held, {words.count('failed')} failed, "
              f"{words.count('undecided')} could not be decided"),
    (paper, f"{words.count('held')} of our {len(words)} predictions held"),
]
assert R[110]["rests"] == {"line": 4, "cause": 2, "coral": 3} and len(C["calls"]) == 9
assert round(100 * s9["hot"]["fell"] / s9["hot"]["n"]) == round(100 * s9["cool"]["fell"] / s9["cool"]["n"]) == 47
rows = re.findall(r"^\| (P\d+) \| .*? \| \**(\w+)", open(os.path.join(PRES, "paper.md"), encoding="utf-8").read(), re.M)
assert [r[0] for r in rows] == list(verdicts) and [r[1] for r in rows] == words, rows
bad = [t for text, t in want if t not in text]
tail = open(os.path.join(PRES, "SUMMARY.md"), encoding="utf-8").read().strip().split("\n")
assert tail[-1].startswith("Next step: ") and sum(l.startswith("For the programme: ") for l in tail) == 1
print(len(want) + 4, "checks of the paper and the summary,", len(bad), "failed", bad)
raise SystemExit(bool(bad))
