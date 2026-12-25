"""Study 116: the seven warning tests of step 3 on sea ice measured every day, and what the ice records say of "for how many years".

Usage: python3 build116.py records RAWDIR   reads the fetched daily files once and writes data116/seaice.json (monthly means)
       python3 build116.py made             the tests on made records, into data116/made.json
       python3 build116.py roll             made records read again every year, into data116/roll.json (the slow part, about ten minutes)
       python3 build116.py read             the tests at the end of every year from 1998 on, into data116/readings.json
       python3 build116.py after            two checks thought of afterwards, into data116/after.json
       python3 build116.py lines            the critique's check: a straight line taken off each calendar month, into data116/lines.json
       python3 build116.py newyear FILE     one Swiss borehole on 1 January (rows of SCH_5198 from the daily file of PERMOS 2026), into data116/newyear.json
       python3 build116.py results          computes results116.json and data116.js from the committed files alone
The seven tests are study 111's own code (../../cycle-023/with-no-change-coming/ews111.py), unchanged.
Definitions are fixed in PREDICTIONS116.md. Only numpy is needed.
"""
import csv, json, os, sys
from datetime import date
os.environ.setdefault("OMP_NUM_THREADS", "1"); os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "cycle-023/with-no-change-coming"))
import ews111 as e                                          # noqa: E402

FIRST, SEED, LEAST_DAYS, COPIES = 1979, 116, 10, 10000
READ = list(range(1998, 2026))                              # read at the end of each of these years
MADE, MADE_COPIES = 1000, 399
MADE_ENDS = {"arctic": [2025], "antarctic": [2015, 2025]}
ROLL, ROLL_ENDS = 400, READ                                 # made records read again every year
SHEETS = {"arctic": "N", "antarctic": "S"}


# ---------- the daily files, reduced to months ----------

def records(raw):
    out = {}
    for name, letter in SHEETS.items():
        by, thin, last = {}, {}, None
        for r in csv.reader(open(Path(raw) / f"{letter}.csv")):
            if not r[0].strip().isdigit():
                continue
            y, m, d, v = int(r[0]), int(r[1]), int(r[2]), float(r[3])
            by.setdefault((y, m), []).append(v)
            if (y, m) < (1987, 8) or date(y, m, d).toordinal() % 2:
                thin.setdefault((y, m), []).append(v)
            last = f"{y}-{m:02d}-{d:02d}"
        out[name] = {"last_day": last, "months": [[y, m, round(float(np.mean(v)), 4), len(v)] for (y, m), v in sorted(by.items())],
                     "every_other_day": [[y, m, round(float(np.mean(v)), 4), len(v)] for (y, m), v in sorted(thin.items())]}
    (HERE / "data116").mkdir(exist_ok=True)
    (HERE / "data116/seaice.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


def load(name, days="months"):
    """Extents by year and month from January 1979, nan where a month holds fewer than ten days.
    Until July 1987 the satellite measured every other day; "every_other_day" thins the years after it alike."""
    q = json.loads((HERE / "data116/seaice.json").read_text())[name]
    last = max(y for y, m, _, _ in q[days])
    a = np.full((last - FIRST + 1, 12), np.nan)
    for y, m, v, n in q[days]:
        if y >= FIRST and n >= LEAST_DAYS:
            a[y - FIRST, m - 1] = v
    return a


def anomalies(a, last_year):
    """Whole years to last_year, each calendar month's mean (of the years known by then) taken off, gaps bridged."""
    b = a[:last_year - FIRST + 1]
    x = (b - np.nanmean(b, 0)).ravel()
    gap = np.isnan(x)
    x[gap] = np.interp(np.flatnonzero(gap), np.flatnonzero(~gap), x[~gap])
    return x


# ---------- the seven tests on one record ----------

def read(x, curves=False):
    n, X, rng, out = len(x), x[None], np.random.default_rng(SEED), {}
    cfg = e.settings(n)
    res, ind = e.b14_indicators(X, cfg)
    for name, z, null in zip(("variance", "autocorrelation"), ind, e.b14_null(res[0], n, cfg, COPIES, rng)):
        out["B14 " + name] = {"p": e.p_value(float(e.kendall_tau(z)[0]), null), "tau": float(e.kendall_tau(z)[0]), "z": z[0]}
    res = e.b21_detrended(X, cfg)
    ind, null = e.b21_indicators(res, cfg), [[], [], []]
    for _ in range(COPIES // 1000):
        for j, z in enumerate(e.b21_indicators(e.phase_copies(res[0], 1000, rng), cfg)):
            null[j].append(e.slope_in_time(z))
    for j, name in enumerate(e.B21_NAMES):
        out["B23 " + name.replace("_", " ")] = {"p": e.p_value(float(e.slope_in_time(ind[j])[0]), np.concatenate(null[j])), "z": ind[j][0]}
    d = e.dd23(X, cfg)
    for name, z, base, edge in (("variance", d["variance"], d["base_v"], d["edge_v"]),
                                ("autocorrelation", d["autocorrelation"], d["base_r"], d["edge_r"])):
        out["DD23 " + name] = {"baseline": float(base[0]), "edge": float(edge[0]), "last": float(z[0, -1]), "z": z[0],
                               "in_standard_errors": float(2 * (z[0, -1] - base[0]) / (edge[0] - base[0]))}
    for t in out.values():
        t["sounds"] = bool(t["p"] <= e.ALARM) if "p" in t else bool(t["last"] > t["edge"])
        z = t.pop("z")
        if curves:
            t["curve"] = [round(float(v), 5) for v in z]
    return out


def job_read(args):
    name, year = args
    return name, year, read(anomalies(load(name), year), curves=year in (2015, 2025))


# ---------- made records: a straight line and swings, nothing coming ----------

def line_and_swings(x):
    t = np.arange(len(x)) - (len(x) - 1) / 2
    slope = float(x @ t / (t @ t))
    return slope, e.fit_autoregression(x - x.mean() - slope * t)


def made(x, m, rng):
    slope, ar = line_and_swings(x)
    n = len(x)
    y = e.simulate_autoregression(ar["phi"], ar["sigma2"], m, n, rng) + slope * (np.arange(n) - (n - 1) / 2)
    return e.remove_calendar_mean(y)


def job_made(args):
    name, end, part, parts = args
    x = anomalies(load(name), end)
    y = made(x, MADE, np.random.default_rng([SEED, end, len(name)]))[part::parts]
    return name, end, e.run_tests(y, [SEED, end, part], MADE_COPIES)[:, :7]


def job_roll(args):
    """The same made records read as they grow: which of the seven tests sound at each reading, as bits."""
    name, part, parts = args
    x = anomalies(load(name), 2015 if name == "antarctic" else 2025)
    slope, ar = line_and_swings(x)
    n = (2025 - FIRST + 1) * 12
    y = e.simulate_autoregression(ar["phi"], ar["sigma2"], ROLL, n, np.random.default_rng([SEED, 7, len(name)]))
    y = (y + slope * (np.arange(n) - (n - 1) / 2))[part::parts]
    out = []
    for end in ROLL_ENDS:
        k = (end - FIRST + 1) * 12
        out.append(e.run_tests(e.remove_calendar_mean(y[:, :k]), [SEED, 9, end, part], 199)[:, :7])
    return name, np.stack(out, 1) @ (1 << np.arange(7))     # record by reading; bit j is test j


def make():
    parts = 4
    jobs = [(n, end, p, parts) for n, ends in MADE_ENDS.items() for end in ends for p in range(parts)]
    out = {"made": MADE, "copies": MADE_COPIES, "tests": e.TESTS, "ends": {}}
    with ProcessPoolExecutor(4) as pool:
        got = {}
        for name, end, s in pool.map(job_made, jobs):
            got.setdefault(f"{name} {end}", []).append(s)
        for k, s in got.items():
            s = np.concatenate(s)
            out["ends"][k] = {"each": [round(float(v) * 100, 1) for v in s.mean(0)], "any": round(float(s.any(1).mean() * 100), 1),
                              "counts": [int(v) for v in np.bincount(s.sum(1), minlength=8)]}
    (HERE / "data116/made.json").write_text(json.dumps(out, indent=1) + "\n")


def roll():
    parts = 8
    got = {"made": ROLL, "copies": 199, "read_at": ROLL_ENDS, "tests": e.TESTS}
    with ProcessPoolExecutor(4) as pool:
        for name, bits in pool.map(job_roll, [(n, p, parts) for n in SHEETS for p in range(parts)]):
            got.setdefault(name, []).extend(bits.tolist())
    (HERE / "data116/roll.json").write_text(json.dumps(got, separators=(",", ":")) + "\n")


def readings():
    """Both records as they stood at the end of every year from 1998 on."""
    out = {}
    with ProcessPoolExecutor(4) as pool:
        for name, year, q in pool.map(job_read, [(n, y) for y in reversed(READ) for n in SHEETS]):
            out.setdefault(name, {})[str(year)] = {t: {k: round(v, 5) if isinstance(v, float) else v for k, v in r.items()} for t, r in q.items()}
    out = {n: dict(sorted(v.items())) for n, v in out.items()}
    (HERE / "data116/readings.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


# ---------- thought of afterwards ----------

def job_after(args):
    kind, name, end, first, days = args
    a = load(name, days)[first - FIRST:end - FIRST + 1]
    x = (a - np.nanmean(a, 0)).ravel()
    gap = np.isnan(x)
    x[gap] = np.interp(np.flatnonzero(gap), np.flatnonzero(~gap), x[~gap])
    return kind, name, {t: {k: round(v, 5) if isinstance(v, float) else v for k, v in r.items()} for t, r in read(x).items()}


def after():
    """Is it the instrument? Days thinned to every other one throughout, and the record begun only in 1988."""
    jobs = [(kind, name, end, first, days) for name, end in (("arctic", 2025), ("antarctic", 2015))
            for kind, first, days in (("every other day", FIRST, "every_other_day"), ("begun in 1988", 1988, "months"))]
    out = {}
    with ProcessPoolExecutor(4) as pool:
        for kind, name, q in pool.map(job_after, jobs):
            out.setdefault(kind, {})[name] = q
    (HERE / "data116/after.json").write_text(json.dumps(out, indent=1) + "\n")


# ---------- asked for by the critique: the ice of different months does not shrink alike ----------

def without_lines(b):
    """Years by months; from each calendar month its own straight line through the years is taken off, gaps bridged."""
    t, out = np.arange(len(b), dtype=float), np.array(b, dtype=float)
    for m in range(12):
        ok = ~np.isnan(b[:, m])
        out[:, m] = b[:, m] - np.polyval(np.polyfit(t[ok], b[ok, m], 1), t)
    x = out.ravel()
    gap = np.isnan(x)
    x[gap] = np.interp(np.flatnonzero(gap), np.flatnonzero(~gap), x[~gap])
    return x


def job_lines(args):
    name, year = args
    return name, year, read(without_lines(load(name)[:year - FIRST + 1]))


def job_lines_made(args):
    name, end, part, parts = args
    x = without_lines(load(name)[:end - FIRST + 1])
    y = e.simulate_autoregression(*(e.fit_autoregression(x)[k] for k in ("phi", "sigma2")), MADE, len(x), np.random.default_rng([SEED, 11, end]))[part::parts]
    return name, end, e.run_tests(np.stack([without_lines(r.reshape(-1, 12)) for r in y]), [SEED, 12, end, part], MADE_COPIES)[:, :7]


def lines():
    out = {"arctic": {}, "antarctic": {}, "made": {}, "slope_per_decade": {}}
    with ProcessPoolExecutor(4) as pool:
        for name, year, q in pool.map(job_lines, [(n, y) for y in reversed(READ) for n in SHEETS]):
            out[name][str(year)] = {"sound": [int(q[t]["sounds"]) for t in e.TESTS], "value": [round(q[t].get("p", q[t].get("in_standard_errors")), 3) for t in e.TESTS]}
        got = {}
        for name, end, s in pool.map(job_lines_made, [(n, y, p, 4) for n, y in (("arctic", 2025), ("antarctic", 2015)) for p in range(4)]):
            got.setdefault(f"{name} {end}", []).append(s)
    for k, s in got.items():
        c = np.concatenate(s).sum(1)
        out["made"][k] = {"any": round(float((c > 0).mean() * 100), 1), "counts": [int(v) for v in np.bincount(c, minlength=8)]}
    for name in SHEETS:
        b = load(name)[:2025 - FIRST + 1]
        out[name] = dict(sorted(out[name].items()))
        out["slope_per_decade"][name] = [round(float(np.polyfit(np.flatnonzero(~np.isnan(b[:, m])), b[~np.isnan(b[:, m]), m], 1)[0] * 10), 3) for m in range(12)]
    (HERE / "data116/lines.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


# ---------- the Studio's sign, counted again: a gap still open at New Year ----------

def doubted(depth, day):
    """The thermometers the Studio left out: they read off when their neighbours stood at the melting point."""
    return abs(depth - 1.2) < .05 or (day >= "2011-10-01" and min(abs(depth - 1.6), abs(depth - 3.5)) < .05)


def newyear(path):
    """Thermometers as they stand, no line drawn between them: which read 0 °C or more from 0.4 to 13 metres down on 1 January,
    and the first day until 31 July on which none did."""
    days = {}
    for day, depth, v in csv.reader(open(path)):
        if v not in ("", "NA") and .4 <= float(depth) <= 13.05:
            days.setdefault(day, {})[round(float(depth), 2)] = float(v)
    out = {}
    for y in range(1999, 2026):
        first, q = f"{y}-01-01", days.get(f"{y}-01-01")
        row = {"read": bool(q and len(q) >= 5)}
        if row["read"]:
            row["thermometers"] = {str(k): round(v, 3) for k, v in sorted(q.items())}
            for name, leave in (("all", lambda d, day: False), ("without the doubted", doubted)):
                thawed = lambda day: [d for d, v in sorted(days[day].items()) if v >= 0 and not leave(d, day)]
                spring = [k for k in sorted(days) if first <= k < f"{y}-08-01" and len(days[k]) >= 5]
                row[name] = {"open": bool(thawed(first)), "closed_on": next((k for k in spring if not thawed(k)), None)}
        out[str(y)] = row
    (HERE / "data116/newyear.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


# ---------- results ----------

def share(hits, n):
    return {"n": int(hits), "of": int(n), "per_100": round(100 * hits / n, 1)}


def sea(name, last):
    load_ = lambda f: json.loads((HERE / "data116" / f).read_text())
    readings_, made_, roll_ = load_("readings.json")[name], load_("made.json"), load_("roll.json")
    bits, at = np.array(roll_[name]), {y: i for i, y in enumerate(roll_["read_at"])}
    count = np.array([[bin(v).count("1") for v in r] for r in bits])
    rows = {y: {"sound": [int(readings_[y][t]["sounds"]) for t in e.TESTS],
                "value": [round(readings_[y][t].get("p", readings_[y][t].get("in_standard_errors")), 3) for t in e.TESTS]} for y in readings_}
    n = {int(y): sum(r["sound"]) for y, r in rows.items()}
    years = [y for y in n if y <= last]
    run = 0
    for y in reversed(years):
        if not n[y]:
            break
        run += 1
    upto = count[:, :at[last] + 1] > 0
    longest = np.array([next((k for k, v in enumerate(r[::-1]) if not v), len(r)) for r in upto])
    ends, other = made_["ends"][f"{name} {last}"], load_("lines.json")
    n2, counts2 = sum(other[name][str(last)]["sound"]), other["made"][f"{name} {last}"]["counts"]
    return {"last_day": load_("seaice.json")[name]["last_day"], "judged_at": last, "readings": rows, "sounding_at_that_reading": n[last],
            "made_as_many_or_more": round(sum(ends["counts"][max(1, n[last]):]) / made_["made"] * 100, 1), "made_any": ends["any"], "made_each": ends["each"],
            "lines": {"readings": other[name], "sounding_at_that_reading": n2, "made_any": other["made"][f"{name} {last}"]["any"],
                      "made_as_many_or_more": round(sum(counts2[max(1, n2):]) / made_["made"] * 100, 1), "slope_per_decade": other["slope_per_decade"][name]},
            "readings_that_sounded": sum(n[y] > 0 for y in years), "readings_so_far": len(years), "run_at_that_reading": run,
            "made_any_at_each_reading": [round(float(v) * 100, 1) for v in (count > 0).mean(0)],
            "made_ever_by_then": round(float(upto.any(1).mean() * 100), 1),
            "made_run_as_long": round(float((longest >= max(run, 1)).mean() * 100), 1),
            "made_sounded_as_often": round(float((upto.sum(1) >= sum(n[y] > 0 for y in years)).mean() * 100), 1)}


def census():
    c = json.loads((HERE / "data116/census.json").read_text())
    rows, m = c["rows"], json.loads((HERE / "data116/marks.json").read_text())
    kept = [r for r in rows if all(r["by"]) and "same_as" not in r]
    for r in rows:                                          # "long" or "human" time scales: no number, no unit of time, so no span by the rule
        r["vague"] = any(r["years"]) and r["span"]["covers"] is None
        r["years"] = [0, 0] if r["vague"] else r["years"]
    total = c["sentences_with_the_word"]
    a, b = sum(r["by"][0] for r in rows), sum(r["by"][1] for r in rows)
    both, either = sum(all(r["by"]) for r in rows), len(rows)
    same, chance = (both + total - either) / total, (a * b + (total - a) * (total - b)) / total ** 2
    out = {k: c[k] for k in ("search", "asked", "works", "texts", "sentences_with_the_word", "texts_with_a_counted_sentence")}
    out.update({"left_out": c["left_out"], "reader_1_took": a, "reader_2_took": b, "both_took": both, "kappa": round((same - chance) / (1 - chance), 2), "counted": len(kept)})
    for k in ("years", "whom"):
        said = [r for r in kept if any(r[k])]
        out[k] = {**share(len(said), len(kept)), "texts": len({r["id"].split(".")[0] for r in said}), "both_readers": sum(all(r[k]) for r in kept),
                  "widest": share(sum(any(r[k]) for r in rows), len(rows))}
    out["vague"] = sum(r["vague"] for r in kept)
    out["loss_only"] = share(sum(all(r["loss"]) and not any(r["years"]) for r in kept), len(kept))
    out["by_element"] = {el: {"n": len(q), "years": sum(any(r["years"]) for r in q), "whom": sum(any(r["whom"]) for r in q)}
                         for el in "AGIPB" for q in [[r for r in kept if r["element"] == el]]}
    recent = [r for r in kept if r["year"] and r["year"] >= 2025]
    out["since_2025"] = {"n": len(recent), "years": sum(any(r["years"]) for r in recent)}
    out["rows"] = [{"doi": r["doi"] or "https://openalex.org/" + r["id"].split(".")[0], "title": r["title"], "year": r["year"], "el": r["element"], "s": r["sentence"],
                    "y": int(any(r["years"])), "w": int(any(r["whom"])), "l": int(all(r["loss"]) and not any(r["years"])),
                    "elsewhere": int(any(r["years"]) and not all(w.strip() in r["sentence"] for w in r["span"]["words"].split("…"))),
                    **({"span": r["span"]["words"], "covers": r["span"]["covers"]} if any(r["years"]) else {}), **({"people": r["people"]} if any(r["whom"]) else {})} for r in kept]
    assert len(m["reader_2"]) == total
    return out


def putting_back():
    """What the long record shows as lost, and what putting it back would ask of the ice a year, against the best it has measured."""
    out = {}
    for name, q in json.loads((HERE / "data115/records.json").read_text())["long"].items():
        y, b = q["years"], np.array(q["balance"])
        lost, ten = -float(b.sum()), np.convolve(b, np.ones(10) / 10, "valid")
        i, k = int(ten.argmax()), int(b.argmax())
        out[name] = {"first": y[0], "last": y[-1], "lost": round(lost, 1), "sea_mm": round(lost / 361.8, 1), "years_of_gain": int((b > 0).sum()), "n": len(y),
                     "best_ten": round(float(ten[i]), 1), "best_ten_error": round(float(np.mean(q["sigma"][i:i + 10])), 1), "best_ten_from": y[i], "best_ten_to": y[i + 9],
                     "best_year": round(float(b[k]), 1), "best_year_is": y[k],
                     "needed": {str(h): round(lost / h, 1) for h in (10, 100, 1000)},
                     "years_at_best_ten": round(lost / float(ten[i])) if ten[i] > 0 else None, "years_at_best_year": round(lost / float(b[k]))}
    return out


def new_year():
    q, out = json.loads((HERE / "data116/newyear.json").read_text()), {}
    for name in ("all", "without the doubted"):
        r = {y: v[name] for y, v in q.items() if v["read"]}
        closed = [y for y, v in r.items() if v["closed_on"]]
        out[name] = {"read": len(r), "open": [int(y) for y, v in r.items() if v["open"]], "winters_that_closed": len(closed),
                     "open_and_closed_after_all": share(sum(r[y]["open"] for y in closed), len(closed)), "never_closed": [int(y) for y in r if y not in closed],
                     "latest_closing": max((r[y]["closed_on"][5:] for y in closed if r[y]["open"]), default=None)}
    return out


def results():
    seas = {"arctic": sea("arctic", 2025), "antarctic": sea("antarctic", 2015)}
    c, a = census(), json.loads((HERE / "data116/after.json").read_text())
    out = {"study": 116, "tests": e.TESTS, "read_at": READ, "sea_ice": seas, "after": {k: {n: [int(q[t]["sounds"]) for t in e.TESTS] for n, q in v.items()} for k, v in a.items()},
           "census": c, "putting_back": putting_back(), "new_year": new_year()}
    out["not_read"] = [int(y) for y, v in json.loads((HERE / "data116/newyear.json").read_text()).items() if not v["read"]]
    out["verdicts"] = {"P226": "held" if seas["arctic"]["sounding_at_that_reading"] else "failed", "P227": "held" if seas["antarctic"]["sounding_at_that_reading"] else "failed",
                       "P228": "held" if c["years"]["per_100"] < 100 / 3 and c["whom"]["per_100"] < 10 else "failed"}
    page = {**out, "months": {n: [[None if np.isnan(v) else round(float(v), 3) for v in r] for r in load(n)] for n in SHEETS}}
    (HERE / "results116.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    (HERE / "data116.js").write_text("window.DATA116=" + json.dumps(page, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(json.dumps({**out, "census": {k: v for k, v in c.items() if k != "rows"}, "sea_ice": {n: {k: v for k, v in q.items() if k != "readings"} for n, q in seas.items()}}, indent=None))


if __name__ == "__main__":
    {"records": lambda: records(sys.argv[2]), "made": make, "roll": roll, "read": readings, "after": after, "lines": lines, "newyear": lambda: newyear(sys.argv[2]), "results": results}[sys.argv[1]]()
