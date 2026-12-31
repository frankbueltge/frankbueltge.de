"""Study 120: the published sign read on records that one instrument made, on the same 6,399 places.

  python3 build120.py reduce MODISDIR LPDRDIR STUDIO RAWFILE   what fetch120.py brought, the monthly LPDR files, the Studio's green-monthly.npz and the first study's own file -> data120/*.npz
  python3 build120.py quality | together | counts | start | spells | levels | rain | power | back | back_other | before | again | late | last | alike      one question each -> data120/<name>.json
  python3 build120.py results                                                                 everything into results120.json and the page's data
Everything after `reduce` needs numpy, numba and statsmodels only. Definitions are fixed in PREDICTIONS120.md. Seeds are fixed.
"""
import json, sys, warnings
import datetime as dt
from pathlib import Path
import numpy as np
import numba
import forest119 as f
import forest120 as g

warnings.filterwarnings("ignore")
numba.set_num_threads(5)
HERE = Path(__file__).resolve().parent
OLD, DATA = HERE / "data119", HERE / "data120"
SEED, MADE = 120, 2000
E = 5e4                                                          # green is kept as whole numbers in 1/50,000, water in 1/5,000
FIRST = {"terra": (2000, 3), "aqua": (2002, 8), "pair": (2003, 1), "night": (2002, 7), "afternoon": (2002, 7), "raw": (1991, 1)}
GOOD = {"terra": (2021, 12), "aqua": (2023, 12), "pair": (2023, 12)}   # the last usable month: `quality`, by the rule fixed before (with one change, said there)
X1, X2 = ((2002, 7), (2011, 9)), ((2012, 8), (2022, 12))


def save(name, out):
    (DATA / f"{name}.json").write_text(json.dumps(out, indent=1) + "\n")
    return out


def reduce(modis, lpdr, studio, rawfile):
    import netCDF4, rasterio
    z = np.load(OLD / "forest.npz")
    row, col = z["row"], z["col"]
    DATA.mkdir(exist_ok=True)
    sun = {}
    for name in ("terra", "aqua"):
        q, F = np.load(f"{modis}/{name}.npz"), FIRST[name]
        day = [dt.date(int(k) // 1000, 1, 1) + dt.timedelta(days=int(k) % 1000 - 1 + 8) for k in q["key"]]
        month = np.array([g.at(F, d.year, d.month) for d in day])
        A = np.array([np.nanmean(q["nirv"][month == t], 0) if (month == t).any() else np.full(len(row), np.nan) for t in range(g.at(F, 2026, 12) + 1)]).T
        np.savez_compressed(DATA / f"green-{name}.npz", nirv=np.where(np.isfinite(A), np.round(A * E), -32768).astype(np.int16))
        sun[name] = {str(y): round(float(np.nanmean(q["sun"][[d.year == y for d in day]])), 1) for y in range(F[0], 2027)}
        sun[name + ", readings"] = [int(q["key"][0]), int(q["key"][-1]), len(q["key"])]
    save("sun", sun)
    k = np.load(studio)["nirv"]
    np.savez_compressed(DATA / "green-pair.npz", nirv=k)
    R, c = 6371228.0, np.cos(np.radians(30))                     # EASE-Grid 1, global, 25 km
    x, y = R * np.radians(z["lon"][col]) * c, R * np.sin(np.radians(z["lat"][row])) / c
    for name, way, o in (("night", "am", "D"), ("afternoon", "pm", "A")):
        A = np.full((len(row), g.at(FIRST[name], 2022, 12) + 1), np.nan)
        for t in range(A.shape[1]):
            yy, mm = divmod(2002 * 12 + 6 + t, 12)
            p = Path(lpdr) / way / f"AMSRU_Mland_VOD_{yy}_{mm + 1:02d}_ave_{o}.tif"
            if p.exists():
                with rasterio.open(p) as s:
                    a, w = s.read(1), s.transform
                v = a[np.floor((y - w.f) / w.e).astype(int), np.floor((x - w.c) / w.a).astype(int)]
                A[:, t] = np.where((v > 0) & (v < 10), v, np.nan)
        np.savez_compressed(DATA / f"water-{name}.npz", vod=np.where(np.isfinite(A), np.round(A * 5000), -32768).astype(np.int16))
    A = np.ma.filled(netCDF4.Dataset(rawfile)["VOD"][:].astype(float), np.nan)[:, row, col].T
    np.savez_compressed(DATA / "water-raw.npz", vod=np.where(np.isfinite(A), np.round(A * 1e4), -32768).astype(np.int16))


def record(name, first=None, last=None):
    """A record as it was read, cut to a span of months."""
    if name in ("terra", "aqua", "pair"):
        q, unit = np.load(DATA / f"green-{name}.npz")["nirv"], E
    else:
        q, unit = np.load(DATA / f"water-{name}.npz")["vod"], 5000 if name != "raw" else 1e4
    A = np.where(q == -32768, np.nan, q / unit)
    F = FIRST[name]
    first, last = first or F, last or GOOD.get(name)
    return A[:, g.at(F, *first): g.at(F, *last) + 1 if last else None], first


def joined():
    z = np.load(OLD / "forest.npz")
    return z["left"] * z["unit"][:, None].astype(float)


RECORDS = {"W": ("raw", (1991, 1), (2016, 12)), "X1": ("night", *X1), "X2": ("night", *X2), "X1 afternoon": ("afternoon", *X1), "X2 afternoon": ("afternoon", *X2),
           "T": ("terra", None, None), "A": ("aqua", None, None), "TA": ("pair", None, None)}


def get(name, first=None, last=None, how="stl", holes=0.10):
    """Levelled swings, the months that were read, the first month, and the places kept (at most 1 of 10 months without a reading)."""
    src, a, b = RECORDS[name]
    A, F = record(src, first or a, last or b)
    keep = (np.isnan(A).mean(1) <= holes) & np.all([np.isfinite(A[:, m::12]).any(1) for m in range(12)], axis=0)
    X, ok = g.level(A[keep], how)
    return X, ok, F, keep


def quality():
    sun, out = json.loads((DATA / "sun.json").read_text()), {}
    for name in ("terra", "aqua", "pair"):
        A, F = record(name, None, (2026, 12))
        year = np.array([F[0] + (F[1] - 1 + t) // 12 for t in range(A.shape[1])])
        step = np.abs(np.diff(A, axis=1)) / np.nanmedian(A, 1, keepdims=True)
        rows = {}
        for y in range(F[0], 2027):
            i = np.flatnonzero(year == y)
            rows[str(y)] = {"no reading": round(100 * float(np.isnan(A[:, i]).mean()), 1), "step": round(100 * float(np.nanmedian(step[:, i[i < step.shape[1]]])), 2),
                            "sun": sun[name][str(y)] if name in sun else round((sun["terra"][str(y)] + sun["aqua"][str(y)]) / 2, 1)}
        usual = [str(y) for y in range(2003, 2020)]
        most, light, holes = max(rows[y]["step"] for y in usual), np.mean([rows[y]["sun"] for y in usual]), np.mean([rows[y]["no reading"] for y in usual])
        why = {y: [k for k, bad in (("no reading, 10 of 100", r["no reading"] > 10), ("no reading, 10 more than usual", r["no reading"] > holes + 10), ("step", r["step"] > 1.25 * most),
                                    ("sun", abs(r["sun"] - light) > 5)) if bad] for y, r in rows.items()}
        cut = next(int(y) for y, w in why.items() if set(w) - {"no reading, 10 of 100"} and int(y) >= 2003)
        literal = next((int(y) for y, w in why.items() if set(w) - {"no reading, 10 more than usual"} and int(y) >= 2003))
        out[name] = {"years": rows, "why": {y: w for y, w in why.items() if w}, "last year used": cut - 1, "by the rule as first written": literal - 1, "usual sun": round(float(light), 1)}
        assert (cut - 1, 12) == GOOD[name], (name, cut)
    for k, (a, b) in (("X1", X1), ("X2", X2)):
        M, P = record("night", a, b)[0], record("afternoon", a, b)[0]
        keep = np.isnan(M).mean(1) <= 0.10
        (m, om), (p, op) = g.level(M[keep]), g.level(P[keep])
        out[k] = {"night with afternoon, middle place": round(float(np.median(g.together(m, p, om, op))), 2), "places with a night record": int(keep.sum()),
                  "no reading, night": round(100 * float(np.isnan(M).mean()), 1), "no reading, afternoon": round(100 * float(np.isnan(P).mean()), 1)}
    return save("quality", out)


def pairs():
    return {"water, joined, with green, both satellites": ("W", "TA", (2003, 1), (2016, 12)), "green: Terra with Aqua": ("T", "A", (2002, 8), (2021, 12)),
            "green: Terra with both": ("T", "TA", (2003, 1), (2021, 12)), "green: Aqua with both": ("A", "TA", (2003, 1), (2023, 12)),
            "one instrument for water, 2002 to 2011: night with afternoon": ("X1", "X1 afternoon", *X1), "one instrument for water, 2012 to 2022: night with afternoon": ("X2", "X2 afternoon", *X2),
            "water, joined, with one instrument, 2002 to 2011": ("W", "X1", *X1), "water, joined, with one instrument, 2012 to 2016": ("W", "X2", (2012, 8), (2016, 12)),
            "water, joined, with one instrument in the afternoon, 2002 to 2011": ("W", "X1 afternoon", *X1), "water, joined, with one instrument in the afternoon, 2012 to 2016": ("W", "X2 afternoon", (2012, 8), (2016, 12)),
            "water, one instrument, with green, 2003 to 2011": ("X1", "TA", (2003, 1), (2011, 9)), "water, one instrument, with green, 2012 to 2022": ("X2", "TA", (2012, 8), (2022, 12))}


def swings(name):
    """A record's levelled swings over all its usable months (this is what the page shows), the months read, the first month, the places."""
    if name == "W":
        return joined(), np.ones((6399, 312), bool), (1991, 1), np.ones(6399, bool)
    return get(name)


def together():
    """P239 and beside it: place by place, how far two records swing together, over the months both cover. By chance: the same with the second record's years moved on.
    Each record is levelled over all its months; beside it, each over the shared months alone."""
    def cut(name, first, last, apart):
        X, ok, F, keep = get(name, first, last) if apart else swings(name)
        i = 0 if apart else g.at(F, *first)
        n = g.at(first, *last) + 1
        return X[:, i:i + n], ok[:, i:i + n], keep

    out = {}
    for k, (a, b, first, last) in pairs().items():
        row = {}
        for apart in (False, True):
            (A, oa, ka), (B, ob, kb) = cut(a, first, last, apart), cut(b, first, last, apart)
            both = ka & kb
            A, oa, B, ob = A[both[ka]], oa[both[ka]], B[both[kb]], ob[both[kb]]
            r = g.together(A, B, oa, ob)
            if apart:
                row["middle, levelled over the shared months alone"] = round(float(np.median(r)), 3)
                continue
            n = A.shape[1]
            moved = [float(np.median(g.together(A, np.roll(B, 12 * s, 1), oa, np.roll(ob, 12 * s, 1)))) for s in range(2, n // 12 - 1)]
            whole = float(np.corrcoef(np.where(oa, A, 0).mean(0), np.where(ob, B, 0).mean(0))[0, 1])
            row.update({"records": [a, b], "months from, to": [list(first), list(last)], "middle": round(float(np.median(r)), 3), "9 of 10 places": [round(float(q), 2) for q in np.quantile(r, [0.05, 0.95])],
                        "places": int(both.sum()), "months": n, "by chance, middle, 5 to 95": [round(float(q), 3) for q in np.quantile(moved, [0.05, 0.95])],
                        "places above 0.5, of 100": round(100 * float((r > 0.5).mean()), 1), "the whole forest's mean swings": round(whole, 2)})
        out[k] = row
        print(k, row, flush=True)
    return save("together", out)


def spans_of(name):
    """Which windows are asked of a record: all it has, and those it shares with others."""
    s = {"W": [((2003, 1), (2016, 12)), ((2005, 1), (2016, 12)), ((2007, 12), (2016, 12)), ((2007, 6), (2011, 9))], "T": [((2005, 2), (2021, 12)), ((2005, 2), (2016, 12)), ((2007, 12), (2016, 12)), ((2007, 12), (2021, 12))],
         "A": [((2007, 7), (2023, 12)), ((2007, 12), (2016, 12)), ((2007, 12), (2021, 12))], "TA": [((2007, 12), (2023, 12)), ((2007, 12), (2016, 12)), ((2007, 12), (2021, 12)), ((2016, 12), (2023, 12))],
         "X1": [((2007, 6), (2011, 9))], "X1 afternoon": [((2007, 6), (2011, 9))], "X2": [((2017, 7), (2022, 12))], "X2 afternoon": [((2017, 7), (2022, 12))]}
    return s[name]


def counts():
    """The count of rising places in every record, over all its windows and over those it shares; the same in 2,000 calm forests of each record; and the mean curves."""
    out = {}
    for j, name in enumerate(RECORDS):
        X, ok, F, keep = swings(name)
        n = X.shape[1]
        asked = spans_of(name)
        w = [(g.ends(F, *a), g.ends(F, *b)) for a, b in asked]
        M = g.memory(X, ok)
        own, curve = g.shares(M, w), M.mean(0)
        Fx, made, curves = g.spectrum(X), [], []
        for k in range(MADE):
            Z = g.memory(f.new_phases(Fx, np.random.default_rng([SEED, 1, j, k]), n), ok)
            made.append(g.shares(Z, w))
            curves.append(Z.mean(0))
        made, curves = np.array(made), np.array(curves)
        out[name] = {"places": int(keep.sum()), "months": n, "first month": list(F), "memory": round(float(f.fit(X)[0].mean()), 3), "spans": {}}
        for i, (a, b) in enumerate(asked):
            c = made[:, i]
            q = {"rise": round(own[i], 2), "calm: as many": round(100 * float((c >= own[i]).mean()), 2), "calm: as few": round(100 * float((c <= own[i]).mean()), 2),
                 "calm, middle and 9 of 10": [round(float(v), 1) for v in np.quantile(c, [0.5, 0.05, 0.95])], "n as many": int((c >= own[i]).sum()), "of": MADE,
                 "mean memory at both ends": [round(float(curve[w[i][0]]), 3), round(float(curve[w[i][1]]), 3)]}
            out[name]["spans"][f"{a[0]}-{a[1]:02d} to {b[0]}-{b[1]:02d}"] = q
            print(name, a, b, q, flush=True)
        out[name]["curve"] = [round(float(v), 4) for v in curve]
        out[name]["calm curves"] = {k: [round(float(v), 4) for v in np.quantile(curves, q, axis=0)] for k, q in (("low", 0.05), ("middle", 0.5), ("high", 0.95))}
        out[name]["calm counts"] = {f"{a[0]}-{a[1]:02d} to {b[0]}-{b[1]:02d}": np.histogram(np.minimum(made[:, i], 99.999), bins=np.arange(0, 101, 2))[0].tolist() for i, (a, b) in enumerate(asked)}
    return save("counts", out)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "reduce":
        reduce(*a[1:])
    elif a[0] == "results":
        import results120
        results120.build()
    else:
        import more120
        out = (globals().get(a[0]) or getattr(more120, a[0]))()
        if a[0] in ("quality",):
            print(json.dumps({k: {q: v for q, v in w.items() if q != "years"} for k, w in out.items()}, indent=1))
