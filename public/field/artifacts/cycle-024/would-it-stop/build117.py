"""Check 117: brings the parts of the check together. Usage: python3 build117.py     writes results117.json and data117.js

Reads only committed files: data117/census117.json (census117.py), fulltexts.json, months.json, months_made.json and again.json (months117.py), ground.json (ground117.py),
second.json (second117.py), and results115.json and results116.json for what the two states had said. Needs only the standard library.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
read = lambda p: json.loads((HERE / p).read_text())
census, full, months, made, again, ground, second, r116 = (read(p) for p in ("data117/census117.json", "data117/fulltexts.json", "data117/months.json", "data117/months_made.json",
                                                                             "data117/again.json", "data117/ground.json", "data117/second.json", "results116.json"))
# The words as spans, by the rule of study 116: "centennial" 100 to 1,000, "several" from 200, "millennial" 1,000 to 10,000; None: no stated end.
COVERS = {"W1572098733.2": [2000, None], "W2760914808.25": [10, 1000], "W2794012924.3": [1000, 10000], "W3205182170.14": [1000, 10000], "W3124022875.2": [10, 1000], "W4392578201.4": [100, 1000], "W4416155695.4": [100, 10000],
          "W7135177117.3": [100, 900], "W7135405801.8": [274, None], "W7135414328.5": [200, None], "W7201915894.13": [1000, 10000], "W4414136273.4": [10, 100], "W7223690239.3": [100, 1000], "W7151229233.6": [200, None],
          "W7225055568.0": [200, None], "W7226016690.5": [2000, 10000], "W7243861662.7": [100, 1000], "W7145199934.1": [100, 10000], "W7250363398.4": [200, 1000]}


def sentences():
    rows = []
    for r in census["rows"]:
        q = {"el": r["el"], "s": r["s"], "title": r["title"], "year": r["year"], "doi": r["doi"] or "https://openalex.org/" + r["id"].split(".")[0], "new": int(not r["was_counted"])}
        for k in ("times", "span", "whom", "hit", "takes", "claim"):
            if r.get(k):
                q[k] = r[k]
        for k in ("no", "runs_on", "not_back"):
            if r[k]:
                q[k] = 1
        if r.get("span"):
            q["elsewhere"] = int(not all(w.strip().lower() in r["s"].lower() for w in r["span"].split("…")))
        if r["id"] in COVERS:
            q["covers"] = COVERS[r["id"]]
        rows.append(q)
    texts = {r["id"].split(".")[0] for r in census["rows"] if r.get("times")}
    assert texts == {k.split(".")[0] for k in COVERS}, texts ^ {k.split(".")[0] for k in COVERS}
    return {**{k: v for k, v in census.items() if k != "rows"}, "rows": rows}


def by_month():
    out = {"tests": months["tests"], "made": made["made"]}
    for name, end in (("arctic", 2025), ("antarctic", 2015)):
        k, m = f"{name} {end}", months[f"{name} {end}"]
        out[name] = {"end": end}
        for how in ("means", "lines"):
            s = [q["sound"] for q in m[how]]; n = sum(map(sum, s)); calm = made[k]["calm"][how]
            assert sum(calm["readings"]) == made["made"]
            out[name][how] = {"sound": s, "readings": n, "months_with_any": sum(any(q) for q in s), "no_alarm_line": [sum(v is None for v in q["value"]) for q in m[how]], "chance_of_as_many": round(sum(calm["readings"][n:]) / made["made"] * 100, 1), "chance_in_one_month": calm["any_in_one_month"]}
        go = made[k]["letting go"]["means"]
        out[name].update({"letting_go_in_one_month": go["any_in_one_month"], "letting_go_whole_record": go["whole_record_any"]})
    return out


def seas_again():
    """Do the readings of study 116 stand with other seeds, more copies and the second code?"""
    out = {}
    for k, v in again.items():
        if not isinstance(v, dict):
            continue
        out[k] = v
    return out


def winters():
    """Every hole with a winter that stayed open, each way of finding the old ice, line by line. Sure: open, or closed, both ways."""
    out = {}
    for line in ground["as_fixed"]:
        a, b, rows, single, more = ground["as_fixed"][line], ground["uppermost"][line], [], [0, 0], [0, 0]
        for hole in sorted(set(a["winters"]) & set(b["winters"])):
            x, y, run, state = a["winters"][hole]["states"], b["winters"][hole]["states"], 0, {}
            for year in sorted(set(x) & set(y)):
                p = (x[year], y[year])
                state[year] = None if None in p else 2 if p == (1, 1) else 0 if p == (0, 0) else 1
            end = None
            for year in sorted(state):
                if state[year] == 2:
                    run += 1
                elif state[year] == 0:
                    if run:
                        (single if run == 1 else more)[0] += 1; (single if run == 1 else more)[1] += 1
                    run = 0
            if run:
                (single if run == 1 else more)[0] += 1
            if any(s == 2 for s in state.values()):
                rows.append({"hole": hole, "site": a["winters"][hole]["site"], "metres": a["winters"][hole]["metres"], "states": state})
        only = lambda q: {"single": q["single"], "two_or_more": q["two_or_more"]}
        out[line] = {"sure": {"single": {"n": single[0], "closed_again": single[1]}, "two_or_more": {"n": more[0], "closed_again": more[1]}}, "as_fixed": only(a), "uppermost": only(b), "holes": len(a["winters"]), "rows": rows}
    return out


c, m, w = sentences(), by_month(), winters()
f = {k: v for k, v in full.items() if k != "texts"}
opened = f["counts"]["opened"]
arctic, south = m["arctic"]["means"]["sound"], m["antarctic"]["means"]["sound"]
P231 = not any(arctic[8]) and any(any(south[k]) for k in (11, 0, 1))
word = lambda n: "none one two three four five six seven eight nine".split()[n] if n < 10 else str(n)


def table():
    """What the page had said, how it was checked, what came out: every figure from the files above."""
    q, h, w0, w2, w5, ym = second["sheets"], c["how_long"], w["+0.00"]["sure"], w["-0.02"]["sure"], w["-0.05"]["sure"], second["yearly means near 10 m"]
    waits, runs = [q[k]["years to wait"]["100"] for k in ("west", "greenland")], again["antarctic 2015"]["means"]
    alone = {t: all(v[t]["sounds"] for k, v in runs.items() if k != "second code") for t in list(runs["117"])}                          # sounds in every run of the first code
    marks = read("data117/marks117.json"); gone = word(len({r["id"] for r in census["rows"]} & {*marks["sentence_only"], *marks["summary_lost_not_read"]}))
    assert sum(alone.values()) == 3 and sum(v["sounds"] for v in runs["second code"].values()) == 2
    assert not any(v["sounds"] for run in again["arctic 2025"]["means"].values() for v in run.values())
    assert set(ym["rose to 0 or above"]) == {"MUR_0499", "SCH_5198", "SCH_5200", "SCH_5318", "TSA_0117"}
    return [
        ["Read from the 1970s on, both ice sheets lose ice faster and faster; weighed since 2002, neither does.", "a second program on the same files", "held", f"The same verdict on all four records. The years to wait come out as {waits[0]} and {waits[1]} again."],
        ["Ice that only follows the warming sounds the same alarm in 98 and 92 of 100 records; at the weak end in 51 and 28.", "a second program, newly made records", "held", f"{q['west']['follows, alarm']} and {q['greenland']['follows, alarm']}; {q['west']['follows weakly, alarm']} and {q['greenland']['follows weakly, alarm']}."],
        ["A year before the Antarctic sea ice fell, three of seven tests had sounded.", "five other draws of 100,000 copies; a second program", "in part", "Two sound in every run. The third hangs on how strictly its rule is read. So two or three."],
        ["In the Arctic all seven are silent at the end of 2025.", "the same", "held", f"In every run. But {100 - round(m['arctic']['letting_go_whole_record'])} of 100 made seas about to let go are as silent."],
        ["18 of 259 sentences say for how long, 10 for whom.", "each of them read twice more by fresh readers, by one rule", "corrected", f"{h['n']} and {c['by_whose_time']['n']} of {c['counted']}. Few before, few now."],
        ["All these sentences call the ice irreversible.", "the same, with the Atelier's codes", "corrected", f"{c['asks_or_denies']['n']} only ask whether it is, or deny it."],
        ["No sentence on Greenland alone gives a span.", "the same", "corrected", f"{['None does', 'One does', 'Two do'][c['by_element']['G']['how_long']]}: “several millennia” of rising seas, and “millennia” until the ice is back."],
        ["Mostly nobody says for how long.", "the full texts of sixty, drawn at random", "held", f"{f['counts']['opened']} could be opened. One of them says for how long, one by whose time."],
        ["The Schilthorn is the only crossing in a measured record.", f"yearly means near ten metres in all {ym['holes']} such holes of the Swiss network", "corrected", "Tsaté rose above freezing in 2025. At Muragl one thermometer did in 2011, for a few months and without its neighbours; we take that for a fault."],
        ["Nobody knows whether such ground would freeze again.", f"every winter in the {w['+0.00']['holes']} holes with frozen ground", "in part", f"At 0 °C, after a single open winter in {w0['single']['closed_again']} of {w0['single']['n']} cases, after two or more in {w0['two_or_more']['closed_again'] or 'none'} of {w0['two_or_more']['n']}. At −0.02 °C after two or more in {w2['two_or_more']['closed_again']} of {w2['two_or_more']['n']}, at −0.05 °C in {w5['two_or_more']['closed_again']} of {w5['two_or_more']['n']}. With the warming stopped: nobody knows."],
        ["The passages quoted in the text.", "looked up again in their sources, by a script", "held", f"All stand word for word. Of the {c['counted']} sentences {gone} could not be looked up again: the index has dropped or changed their summary. One link was dead and is mended. Our list of sources had named the wrong place for one passage and holds one, not used here, that we could not find again."]]


out = {"check": 117, "checked": "2026-12-31", "census": c, "full_texts": f, "months": m, "again": seas_again(), "ground": w, "second": second, "table": table(),
       "verdicts": {"P229": c["P229"]["verdict"], "P230": "held" if len(f["say_for_how_long"]) * 2 < opened else "failed", "P231": "held" if P231 else "failed"}}
(HERE / "results117.json").write_text(json.dumps({**out, "census": {k: v for k, v in c.items() if k != "rows"}}, ensure_ascii=False, indent=1) + "\n")
page = {k: out[k] for k in ("census", "full_texts", "months", "ground", "verdicts", "table")} | {"air": {k: {"colder": v["world's air in the best ten years, colder than in 2016 to 2025 by"]} for k, v in second["sheets"].items()}}
(HERE / "data117.js").write_text("window.DATA117=" + json.dumps(page, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(out["verdicts"], len(c["rows"]), {k: {a: b for a, b in v.items() if a not in ("rows",)} for k, v in w.items()})
print({n: {h: {k: v for k, v in m[n][h].items() if k not in ("sound",)} for h in ("means", "lines")} | {k: m[n][k] for k in ("letting_go_in_one_month", "letting_go_whole_record")} for n in ("arctic", "antarctic")})
for r in w["+0.00"]["rows"]: print(r["hole"], r["site"], r["metres"], {y: s for y, s in r["states"].items() if s})
for r in w["-0.05"]["rows"]: print("  -0.05", r["hole"], {y: s for y, s in r["states"].items() if s})
