"""Study 111: the published early-warning tests on the direct record of the Atlantic overturning, and on
records with no change coming.

  python3 build111.py fetch DIR     RAPID's moc_transports.nc into DIR (needs netCDF4)
  python3 build111.py reduce DIR    monthly means into data111/rapid-monthly.json (needs netCDF4)
  python3 build111.py ocean         the seven tests, and the five beside, on the direct record
  python3 build111.py worlds [k n]  the same tests on simulated records (part k of n, to run side by side)
  python3 build111.py after         the direct record cut or mended three ways, chosen after the results were seen
  python3 build111.py results       everything into results111.json and data111.js

Everything after `reduce` needs only numpy and the committed monthly means. Seeds are fixed.
"""
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

import numpy as np

import ews111 as e

HERE = Path(__file__).resolve().parent
DATA = HERE / "data111"
URL = "https://rapid.ac.uk/sites/default/files/rapid_data/moc_transports.nc"
FIRST, MONTHS = (2004, 4), 240
RECORDS, COPIES, PART = 2000, 399, 100
WORLDS = ("no_change", "dd23_no_ramp", "dd23_collapse_2065", "no_change_copies")


def month_label(k):
    y, m = FIRST
    m0 = m - 1 + k
    return f"{y + m0 // 12}-{m0 % 12 + 1:02d}"


def fetch(folder):
    p = Path(folder) / "moc_transports.nc"
    urllib.request.urlretrieve(URL, p)
    print(p, p.stat().st_size, hashlib.sha256(p.read_bytes()).hexdigest())


def reduce(folder):
    import datetime as dt
    import netCDF4
    p = Path(folder) / "moc_transports.nc"
    d = netCDF4.Dataset(p)
    t0 = dt.datetime(2004, 4, 1)
    when = [t0 + dt.timedelta(days=float(v)) for v in d["time"][:]]
    idx = np.array([(w.year - FIRST[0]) * 12 + w.month - FIRST[1] for w in when])
    out = {"source": URL, "version": d.getncattr("version"), "doi": d.getncattr("DOI"),
           "sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "unit": "Sv",
           "first_value": when[0].isoformat(), "last_value": when[-1].isoformat(),
           "months": [month_label(k) for k in range(MONTHS)]}
    series = {"moc": "moc_mar_hc10", "florida_straits": "t_gs10", "ekman": "t_ek10", "upper_mid_ocean": "t_umo10"}
    for name, var in series.items():
        v = np.ma.filled(d[var][:].astype(float), np.nan)
        v[v < -9999] = np.nan
        means, share = [], []
        for k in range(MONTHS):
            z = v[idx == k]
            y, m = map(int, month_label(k).split("-"))
            days = (dt.date(y + m // 12, m % 12 + 1, 1) - dt.date(y, m, 1)).days
            ok = np.isfinite(z)
            share.append(round(ok.sum() / (2 * days), 3))
            means.append(round(float(z[ok].mean()), 4) if ok.sum() >= days else None)
        out[name] = means
        if name == "moc":
            out["share_of_month"] = share
    DATA.mkdir(exist_ok=True)
    (DATA / "rapid-monthly.json").write_text(json.dumps(out) + "\n")
    print(out["version"], out["first_value"], out["last_value"], "missing months:", out["moc"].count(None),
          "lowest share of a month:", min(out["share_of_month"]))


def load():
    d = json.loads((DATA / "rapid-monthly.json").read_text())
    x = np.array([np.nan if v is None else v for v in d["moc"]], float)
    assert np.isfinite(x).all() and len(x) == MONTHS
    return d, x, e.remove_calendar_mean(x[None])[0]


def ocean():
    d, raw, x = load()
    n = len(x)
    cfg = e.settings(n)
    rng = np.random.default_rng(111)
    X = x[None]
    r = {"months": n, "mean": raw.mean(), "sd_monthly": raw.std(), "sd_anomaly": x.std(),
         "trend_per_decade": float(np.polyfit(np.arange(n) / 120, raw, 1)[0]), "settings": cfg, "tests": {}}
    for tag, f in (("", 0.3706), (" (sd = bandwidth)", 1.0)):
        res, ind = e.b14_indicators(X, cfg, f)
        null = e.b14_null(res[0], n, cfg, 10000, rng)
        for name, z, nl in zip(("variance", "autocorrelation"), ind, null):
            t = float(e.kendall_tau(z)[0])
            r["tests"]["B14 " + name + tag] = {"rise": t, "measure": "Kendall tau", "p": e.p_value(t, nl),
                                               "curve": z[0].tolist(), "start": cfg["b14_window"] / 2}
    res = e.b21_detrended(X, cfg)
    ind = e.b21_indicators(res, cfg)
    own = [[], [], []]
    for _ in range(10):
        c = e.b21_indicators(e.phase_copies(res[0], 1000, rng), cfg)
        for j in range(3):
            own[j].append(e.slope_in_time(c[j]))
    for j, name in enumerate(e.B21_NAMES):
        t = float(e.slope_in_time(ind[j])[0])
        nm = name.replace("_", " ")
        r["tests"]["B23 " + nm] = {"rise": t * 120, "measure": "slope per decade",
                                   "p": e.p_value(t, np.concatenate(own[j])), "curve": ind[j][0].tolist(),
                                   "start": cfg["b21_window"] / 2}
        c = e.slope_in_time(e.phase_copies(ind[j][0], 10000, rng))
        r["tests"]["B21 " + nm] = {"rise": t * 120, "measure": "slope per decade", "p": e.p_value(t, c)}
    dd = e.dd23(X, cfg)
    for name, z, base, edge in (("variance", dd["variance"], dd["base_v"], dd["edge_v"]),
                                ("autocorrelation", dd["autocorrelation"], dd["base_r"], dd["edge_r"])):
        r["tests"]["DD23 " + name] = {"rise": float(z[0, -1] - base[0]), "measure": "last window minus baseline",
                                      "baseline": float(base[0]), "edge": float(edge[0]), "last": float(z[0, -1]),
                                      "in_standard_errors": float(2 * (z[0, -1] - base[0]) / (edge[0] - base[0])),
                                      "curve": z[0].tolist(), "start": cfg["dd_window"] / 2}
    for j, name in enumerate(("variance", "autocorrelation")):
        r["tests"][f"DD23 {name}, strict"] = {**{k: v for k, v in r["tests"]["DD23 " + name].items() if k != "curve"},
                                              "sounds": bool(dd["strict"][0, j])}
    for k, t in r["tests"].items():
        if "sounds" not in t:
            t["sounds"] = bool(t["p"] <= e.ALARM) if "p" in t else bool(t["last"] > t["edge"])
        print(f"{k:36s} rise {t['rise']:+.3f}  " + (f"p {t['p']:.4f}" if "p" in t else
              f"{t['in_standard_errors']:+.2f} SE") + ("   SOUNDS" if t["sounds"] else ""))
    fit = e.fit_autoregression(x)
    r["fit"] = {"order": fit["order"], "phi": fit["phi"].tolist(), "sigma2": float(fit["sigma2"]),
                "variance": float(fit["variance"]), "acf": fit["acf"].tolist()}
    print("fit", r["fit"])
    (DATA / "ocean.json").write_text(json.dumps(r) + "\n")


def after():
    """Not registered, chosen after the silence was seen: is it the low of 2009-10, or the moorings taken out?"""
    d, raw, x = load()
    mended = raw.copy()
    low = [k for k, m in enumerate(d["months"]) if m in ("2009-12", "2010-01", "2010-02", "2010-03", "2010-12")]
    for k in low:                                # the winter lows set to what their calendar month shows without them
        rest = [raw[j] for j in range(k % 12, MONTHS, 12) if j not in low]
        mended[k] = np.mean(rest)
    cuts = {
        "low_months_mended": ("2009-12 to 2010-03 and 2010-12 set to their calendar month's mean", mended),
        "before_the_moorings_went": ("2004-04 to 2020-03, before the first moorings were taken out", raw[:192]),
        "after_the_low": ("2011-04 to 2024-03, after the low", raw[84:]),
    }
    r = {}
    for key, (what, y) in cuts.items():
        z = e.remove_calendar_mean(y[None])
        cfg = e.settings(z.shape[1])
        s = e.run_tests(z, [113, len(y)], 9999, e.b14_null(None, z.shape[1], cfg, 20000, np.random.default_rng(1130)))
        r[key] = {"what": what, "months": int(z.shape[1]),
                  "sounding": [n for n, b in zip(e.TESTS + e.BESIDE, s[0]) if b]}
        print(key, r[key])
    ref = e.b14_null(None, MONTHS, e.settings(MONTHS), 20000, np.random.default_rng(1110))
    r["b14_threshold"] = [float(np.quantile(v, 1 - e.ALARM)) for v in ref]
    (DATA / "after.json").write_text(json.dumps(r) + "\n")


def make_world(world, m, rng):
    if world == "no_change":
        f = json.loads((DATA / "ocean.json").read_text())["fit"]
        x, gone = e.simulate_autoregression(np.array(f["phi"]), f["sigma2"], m, MONTHS, rng), np.zeros(m, bool)
    elif world == "no_change_copies":            # beside: the direct record's own spectrum, its order drawn anew
        x, gone = e.phase_copies(load()[2], m, rng), np.zeros(m, bool)
    else:
        start = FIRST[0] + (FIRST[1] - 1) / 12
        x, gone = e.simulate_dd23(m, start, MONTHS, rng, ramp=world.endswith("2065"))
    return e.remove_calendar_mean(x), gone


def worlds(k=0, n=1):
    ref = e.b14_null(None, MONTHS, e.settings(MONTHS), 20000, np.random.default_rng(1110))
    jobs = [(w, p) for w in range(len(WORLDS)) for p in range(RECORDS // PART)]
    for w, p in jobs[k::n]:
        x, gone = make_world(WORLDS[w], PART, np.random.default_rng([111, w, p]))
        s = e.run_tests(x, [112, w, p], COPIES, ref)
        out = Path("/tmp") / f"w111-{w}-{p}.npy"
        np.save(out, np.concatenate([s, gone[:, None]], 1))


def wilson(k, n, z=1.96):
    p = k / n
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [100 * (c - h), 100 * (c + h)]


def rate(b):
    k, n = int(b.sum()), int(b.size)
    return {"sounds": k, "records": n, "share": 100 * k / n, "ci95": wilson(k, n)}


def results():
    d, raw, x = load()
    o = json.loads((DATA / "ocean.json").read_text())
    aft = json.loads((DATA / "after.json").read_text())
    names = e.TESTS + e.BESIDE
    W = {}
    for w, world in enumerate(WORLDS):
        a = np.concatenate([np.load(f"/tmp/w111-{w}-{p}.npy") for p in range(RECORDS // PART)]).astype(bool)
        gone, s = a[:, -1], a[~a[:, -1], :-1]
        r = {"records": int(len(a)), "already_fallen": int(gone.sum()), "tests": {n: rate(s[:, j]) for j, n in enumerate(names)}}
        r["any_of_seven"] = rate(s[:, :7].any(1))
        r["any_of_ten"] = rate(s[:, :10].any(1))
        r["variance_and_autocorrelation"] = {"B14": rate(s[:, 0] & s[:, 1]), "B23": rate(s[:, 2] & s[:, 3]),
                                             "DD23": rate(s[:, 5] & s[:, 6]), "B21": rate(s[:, 7] & s[:, 8])}
        r["how_many_of_seven"] = np.bincount(s[:, :7].sum(1), minlength=8).tolist()
        W[world] = r
    seven = [o["tests"][n]["sounds"] for n in e.TESTS]
    ratio = {n: W["dd23_collapse_2065"]["tests"][n]["share"] / max(W["dd23_no_ramp"]["tests"][n]["share"], 1e-9)
             for n in e.TESTS}
    share = W["no_change"]["any_of_seven"]["share"]
    verdicts = {
        "P211": {"held": not any(seven), "sounding": [n for n, s in zip(e.TESTS, seven) if s]},
        "P212": {"held": share > 20, "share": share},
        "P213": {"held": all(v < 2 for v in ratio.values()), "ratios": ratio,
                 "highest": max(ratio, key=ratio.get)},
    }
    res = {"study": 111, "source": {k: d[k] for k in ("source", "version", "doi", "sha256", "first_value", "last_value")},
           "ocean": {k: v for k, v in o.items() if k != "tests"},
           "ocean_tests": {n: {k: v for k, v in t.items() if k != "curve"} for n, t in o["tests"].items()},
           "worlds": W, "verdicts": verdicts, "after_the_fact": aft,
           "simulation": {"records": RECORDS, "copies": COPIES, "dd23_parameters": e.DD}}
    (HERE / "results111.json").write_text(json.dumps(res, indent=1) + "\n")
    page = {"months": d["months"], "moc": d["moc"], "anomaly": np.round(x, 3).tolist(), "fit": o["fit"],
            "settings": o["settings"], "worlds": W, "verdicts": verdicts, "after": aft,
            "tests": {n: {**t, "curve": np.round(t["curve"], 4).tolist()} if "curve" in t else t
                      for n, t in o["tests"].items()}}
    (HERE / "data111.js").write_text("window.DATA111 = " + json.dumps(page) + ";\n")
    for w in WORLDS:
        print(w, "fallen", W[w]["already_fallen"], "| any of seven %.1f | any of ten %.1f" %
              (W[w]["any_of_seven"]["share"], W[w]["any_of_ten"]["share"]))
        for n in names:
            print("   %-24s %5.1f  (%.1f-%.1f)" % (n, W[w]["tests"][n]["share"], *W[w]["tests"][n]["ci95"]))
    print(json.dumps(verdicts, indent=1))


if __name__ == "__main__":
    cmd, args = sys.argv[1], sys.argv[2:]
    {"fetch": fetch, "reduce": reduce, "ocean": ocean, "after": after, "results": results,
     "worlds": lambda *a: worlds(*map(int, a))}[cmd](*args)
