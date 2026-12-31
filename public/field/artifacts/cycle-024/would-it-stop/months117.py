"""Check 117, the tests by season: the seven warning tests of study 111 on one calendar month at a time.

Usage: python3 months117.py read     every calendar month of both seas, to 2015 and to 2025: data117/months.json
       python3 months117.py made     the same on made records with nothing coming, and on records about to let go: data117/months_made.json
       python3 months117.py again    the two readings of study 116 with other seeds, more copies and the second code of check 113: data117/again.json
Definitions are fixed in CODEBOOK117.md. The tests are study 111's own code, unchanged; an annual value stands where a month stood, and their
settings and margins depend only on the number of values. Needs numpy.
"""
import json, os, sys, types
os.environ.setdefault("OMP_NUM_THREADS", "1"); os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build116 as b                                        # noqa: E402  (its functions only; nothing of it is run or written)
e = b.e

OUT, SEED, ENDS, MADE, COPIES, WORKERS = HERE / "data117", 117, (2015, 2025), 1000, 399, 2
LEVELS = ("means", "lines")


def bridged(v):
    v, gap = np.array(v, float), np.isnan(v)
    v[gap] = np.interp(np.flatnonzero(gap), np.flatnonzero(~gap), v[~gap])
    return v


def level(y, how):
    """Rows of yearly values: the mean taken off, or the row's own straight line."""
    y = np.atleast_2d(y)
    y = y - y.mean(1, keepdims=True)
    t = np.arange(y.shape[1]) - (y.shape[1] - 1) / 2
    return y if how == "means" else y - np.outer(y @ t / (t @ t), t)


def job_read(a):
    name, end, how, m = a
    x = level(bridged(b.load(name)[:end - b.FIRST + 1, m]), how)[0]
    q = b.read(x)
    return a, {"sound": [int(q[t]["sounds"]) for t in e.TESTS], "value": [round(float(q[t].get("p", q[t].get("in_standard_errors"))), 3) for t in e.TESTS]}


def read():
    jobs = [(n, end, how, m) for n in b.SHEETS for end in ENDS for how in LEVELS for m in range(12)]
    out = {"tests": e.TESTS, "copies": b.COPIES}
    with ProcessPoolExecutor(WORKERS) as pool:
        for (n, end, how, m), q in pool.map(job_read, jobs):
            out.setdefault(f"{n} {end}", {}).setdefault(how, []).append(q)
    (OUT / "months.json").write_text(json.dumps(out, separators=(",", ":"), default=float).replace("NaN", "null") + "\n")   # null: the method of 2023 has no alarm line where neighbouring values of the first window do not go together; it counts as silent
    for k, v in out.items():
        if isinstance(v, dict):
            for how in LEVELS:
                print(k, how, [sum(q["sound"]) for q in v[how]], "readings that sound", sum(sum(q["sound"]) for q in v[how]))


def made_months(name, end, kind, rng):
    """Made monthly records, years by months: each month's own line, and swings with nothing coming ("calm") or with a memory that climbs to 1 ("letting go")."""
    a = b.load(name)[:end - b.FIRST + 1]
    n, t = a.shape[0], np.arange(a.shape[0], dtype=float)
    lines = np.stack([np.polyval(np.polyfit(t, bridged(a[:, m]), 1), t) for m in range(12)], 1)
    x = b.without_lines(a)
    if kind == "calm":
        ar = e.fit_autoregression(x)
        y = e.simulate_autoregression(ar["phi"], ar["sigma2"], MADE, 12 * n, rng)
    else:
        r = float(x[1:] @ x[:-1] / (x @ x))
        phi, sd = np.linspace(r, 1, 12 * n), x.std() * np.sqrt(1 - r * r)
        y = np.empty((MADE, 12 * n)); y[:, 0] = rng.standard_normal(MADE) * x.std()
        for i in range(1, 12 * n):
            y[:, i] = phi[i] * y[:, i - 1] + sd * rng.standard_normal(MADE)
    return y.reshape(MADE, n, 12) + lines


def job_made(a):
    name, end, kind, how, m = a
    y = made_months(name, end, kind, np.random.default_rng([SEED, end, len(name), len(kind)]))
    if m == 12:                                             # the whole monthly record, as study 116 read it
        x = np.stack([b.without_lines(r) if how == "lines" else (r - r.mean(0)).ravel() for r in y])
    else:
        x = level(y[:, :, m], how)
    return a, e.run_tests(x, [SEED, end, m, len(how)], COPIES)


def made():
    months = list(range(12))
    jobs = [(n, end, "calm", how, m) for n, end in (("arctic", 2025), ("antarctic", 2015)) for how in LEVELS for m in months]
    jobs += [(n, end, "letting go", "means", m) for n, end in (("arctic", 2025), ("antarctic", 2015)) for m in months + [12]]
    got = {}
    with ProcessPoolExecutor(WORKERS) as pool:
        for (n, end, kind, how, m), s in pool.map(job_made, jobs):
            got.setdefault((f"{n} {end}", kind, how), {})[m] = s[:, :7]
            print(n, end, kind, how, m, flush=True)
    out = {"made": MADE, "copies": COPIES, "tests": e.TESTS}
    for (k, kind, how), q in got.items():
        s = np.stack([q[m] for m in months], 1)             # record, month, test
        c = s.sum((1, 2))
        row = {"any_in_one_month": [round(float(v) * 100, 1) for v in s.any(2).mean(0)], "each_test": [round(float(v) * 100, 1) for v in s.mean((0, 1))],
               "any_month": round(float((c > 0).mean() * 100), 1), "readings": [int(v) for v in np.bincount(c, minlength=85)],
               "summer_any": round(float(s[:, [11, 0, 1]].any((1, 2)).mean() * 100), 1), "months_with_any": [int(v) for v in np.bincount(s.any(2).sum(1), minlength=13)]}
        if 12 in q:
            row["whole_record_any"] = round(float(q[12].any(1).mean() * 100), 1)
            row["whole_record_each"] = [round(float(v) * 100, 1) for v in q[12].mean(0)]
        out.setdefault(k, {}).setdefault(kind, {})[how] = row
    (OUT / "months_made.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")


def job_again(a):
    name, end, how, seed = a
    x = b.anomalies(b.load(name), end) if how == "means" else b.without_lines(b.load(name)[:end - b.FIRST + 1])
    if seed == "second code":
        sys.modules.setdefault("netCDF4", types.SimpleNamespace(Dataset=None))      # only its reader of the Atlantic file needs it
        import second113 as s
        q = s.seven(x, np.random.default_rng(SEED), 10000)
        return a, {k: {"p": v["p"], "errors_above_both": v.get("errors_above"), "sounds": v["sounds"]} for k, v in q.items()}
    b.SEED, b.COPIES = seed, 100000 if seed == SEED else 10000
    q = b.read(x)
    strict = e.dd23(x[None], e.settings(len(x)))["strict"][0]
    out = {t: {k: (round(float(v), 5) if k != "sounds" else bool(v)) for k, v in r.items() if k in ("p", "in_standard_errors", "sounds")} for t, r in q.items()}
    out["DD23 variance"]["stricter rule"], out["DD23 autocorrelation"]["stricter rule"] = bool(strict[0]), bool(strict[1])
    return a, out


def again():
    jobs = [(n, end, how, s) for n, end in (("arctic", 2025), ("antarctic", 2015)) for how in LEVELS for s in (117, 1, 2, 3, 4, 5, "second code")]
    out = {}
    with ProcessPoolExecutor(WORKERS) as pool:
        for (n, end, how, s), q in pool.map(job_again, jobs):
            out.setdefault(f"{n} {end}", {}).setdefault(how, {})[str(s)] = q
    (OUT / "again.json").write_text(json.dumps(out, indent=0) + "\n")
    for k, v in out.items():
        for how, r in v.items():
            for s, q in r.items():
                print(k, how, s, {t: (x.get("p"), x.get("in_standard_errors", x.get("errors_above_both")), x["sounds"], x.get("stricter rule")) for t, x in q.items()})


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    {"read": read, "made": made, "again": again}[sys.argv[1]]()
