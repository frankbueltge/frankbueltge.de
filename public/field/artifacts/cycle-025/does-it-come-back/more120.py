"""Study 120, the questions beside the counts: the start of the rise, the Studio's dry spells, other levellings, the rain, what each record could find, coming back, and the years after 2023."""
import json
import numpy as np
from numba import njit, prange
import build119 as old
import forest119 as f
import forest120 as g
import build120 as b

SEED = b.SEED


def calm(X, n, name):
    F = g.spectrum(X)
    for k in range(n):
        yield f.new_phases(F, np.random.default_rng([SEED, *name, k]), X.shape[1])


def start():
    """The Studio's question: how much of the rise is its low start? The mean memory at both ends against the calm forests' at the same windows."""
    X = b.joined()
    a, z = g.ends((1991, 1), 2003, 1), g.ends((1991, 1), 2016, 12)
    M = f.memory(X)
    own = M.mean(0)
    C = np.array([f.memory(Z).mean(0) for Z in calm(X, 2000, (2,))])
    mid = np.median(C, 0)
    rise = own[z] - own[a]
    out = {"at the start, end of January 2003": round(float(own[a]), 3), "at the end, December 2016": round(float(own[z]), 3), "calm forests, middle": [round(float(mid[a]), 3), round(float(mid[z]), 3)],
           "rise": round(float(rise), 3), "of 100 parts of the rise, below the calm middle at the start": round(100 * float((mid[a] - own[a]) / rise), 1),
           "calm forests that stand as low at the start, of 100": round(100 * float((C[:, a] <= own[a]).mean()), 2), "calm forests that stand as high at the end, of 100": round(100 * float((C[:, z] >= own[z]).mean()), 2),
           "calm forests that climb as much between them, of 100": round(100 * float((C[:, z] - C[:, a] >= rise).mean()), 2),
           "calm forests that somewhere stand as low, of 100": round(100 * float((C.min(1) <= own[a]).mean()), 2), "calm forests that somewhere stand as high, of 100": round(100 * float((C.max(1) >= own[z]).mean()), 2),
           "spread of a calm forest's mean memory": round(float(C.std()), 4), "made": len(C)}
    return b.save("start", out)


@njit(parallel=True, cache=True)
def standing(X):
    """The Studio's rule (SHADE, calc/gaps.py): a dry spell opens in a month among the three driest of the 61 around it and ends in the first month above their middle."""
    n, T = X.shape
    Q = np.zeros((n, T), np.int16)
    for p in prange(n):
        w, age, at = np.sort(X[p, :61]), 0, 0
        for t in range(T):
            a = min(max(t - 30, 0), T - 61)
            if a != at:                                         # the window moves on by one month: one value out, one in, the order kept
                i, v = np.searchsorted(w, X[p, at]), X[p, at + 61]
                while i < 60 and w[i + 1] < v:
                    w[i] = w[i + 1]; i += 1
                while i > 0 and w[i - 1] > v:
                    w[i] = w[i - 1]; i -= 1
                w[i] = v
                at = a
            x = X[p, t]
            if age == 0:
                age = 1 if x <= w[2] else 0
            elif x > w[30]:
                age = 0
            else:
                age += 1
            Q[p, t] = age
    return Q


def long_ones(X, spans, months=3):
    """Of 100 dry spells that opened in each span, how many lasted three months or more."""
    Q = standing(X)
    T, out = X.shape[1], []
    for a, z in spans:
        z = min(z, T - 6)
        begun = Q[:, a:z + 1] == 1
        out.append(100 * float((Q[:, a + months - 1:z + months] >= months)[begun].mean()))
    return out


def spells():
    """The Studio's two records over the years both cover, each against 2,000 calm forests of its own."""
    out = {}
    for j, (name, first, spans) in enumerate((("water, joined", (1991, 1), (((2003, 1), (2007, 12)), ((2012, 1), (2016, 12)))), ("water, joined, as published", (1991, 1), (((1998, 2), (2003, 1)), ((2012, 1), (2016, 12)))),
                                              ("green, both satellites", (2003, 1), (((2003, 1), (2007, 12)), ((2012, 1), (2016, 12)))))):
        X = b.joined() if name.startswith("water") else b.get("TA")[0]
        s = [(g.at(first, *a), g.at(first, *z)) for a, z in spans]
        own = long_ones(X, s)
        C = np.array([long_ones(Z, s) for Z in calm(X, 2000, (3, j))])
        d = C[:, 1] - C[:, 0]
        out[name] = {"then, now": [round(v, 1) for v in own], "calm forests that change as much, of 100": round(100 * float((d >= own[1] - own[0]).mean()), 2),
                     "calm forests, change, middle and 9 of 10": [round(float(v), 1) for v in np.quantile(d, [0.5, 0.05, 0.95])], "made": len(C)}
        print(name, out[name], flush=True)
    return b.save("spells", out)


def levels():
    """The published count with the seasons and the trend taken off in two other ways."""
    raw = b.record("raw")[0]
    keep = ~np.isnan(raw).any(1)
    span, out = [(g.ends((1991, 1), 2003, 1), g.ends((1991, 1), 2016, 12))], {}
    for j, how in enumerate(("stl", "stl, slow", "line")):
        X = raw[keep] @ g.levelling(312, how).T
        M = f.memory(X)
        own = g.shares(M, span)[0]
        c = np.array([g.shares(f.memory(Z), span)[0] for Z in calm(X, 1000, (4, j))])
        out[how] = {"rise": round(own, 1), "calm: as many": round(100 * float((c >= own).mean()), 1), "calm, middle and 9 of 10": [round(float(v), 1) for v in np.quantile(c, [0.5, 0.05, 0.95])],
                    "mean memory at both ends": [round(float(M.mean(0)[k]), 3) for k in span[0]], "places": int(keep.sum()), "made": len(c)}
        print(how, out[how], flush=True)
    # the same for green, and how far records swing together when less is taken off
    for j, how in enumerate(("stl", "stl, slow", "line")):
        X, ok, F, _ = b.get("TA", how=how)
        w = [(g.ends(F, 2007, 12), g.ends(F, 2023, 12))]
        own = g.shares(g.memory(X, ok), w)[0]
        c = np.array([g.shares(g.memory(Z, ok), w)[0] for Z in calm(X, 1000, (14, j))])
        row = {"rise": round(own, 1), "calm: as many": round(100 * float((c >= own).mean()), 1), "calm: as few": round(100 * float((c <= own).mean()), 1)}
        for label, p, q, first, last in (("Terra with Aqua", "T", "A", (2002, 8), (2021, 12)), ("water, joined, with green", "W", "TA", (2003, 1), (2016, 12)), ("water, joined, with one instrument", "W", "X1", *b.X1)):
            (A, oa, _, ka), (B, ob, _, kb) = b.get(p, first, last, how), b.get(q, first, last, how)
            both = ka & kb
            row[label] = round(float(np.median(g.together(A[both[ka]], B[both[kb]], oa[both[ka]], ob[both[kb]]))), 3)
        out["green, " + how] = row
        print("green", how, row, flush=True)
    return b.save("levels", out)


def rain():
    """Which record feels the rain that fell? The best of ten accounts of the drying (study 119), place by place, over the same months; by chance: the rain of other years.
    Places that are never short of water have no deficit to follow and are left out of that account."""
    mm = np.load(b.OLD / "rain.npz")["mm"] / 10.0
    w, D = np.zeros(len(mm)), np.empty_like(mm)
    for t in range(mm.shape[1]):
        w = np.minimum(0, w + mm[:, t] - 100)
        D[:, t] = w
    slow = {}
    for name, R in (("rain", mm), ("deficit", D)):
        A = R - np.tile(R[:, 60:].reshape(len(R), -1, 12).mean(1), R.shape[1] // 12)
        for d in (0, 3, 6, 12, 24):
            s, q = np.zeros(len(A)), np.empty_like(A)
            for t in range(A.shape[1]):
                s = A[:, t] if d == 0 else s + (1 - np.exp(-1 / d)) * (A[:, t] - s)
                q[:, t] = s
            slow[f"{name}, {d}"] = q
    out = {}
    for span, names in ((((2003, 1), (2011, 9)), ("W", "X1", "X1 afternoon", "T", "A", "TA")), (((2012, 8), (2016, 12)), ("W", "X2", "X2 afternoon", "T", "A", "TA"))):
        i, j = g.at((1986, 1), *span[0]), g.at((1986, 1), *span[1]) + 1
        n, rows = j - i, {}
        for name in names:
            X, ok, _, keep = b.get(name, *span)
            best = {}
            for k, q in slow.items():
                r = g.together(X, q[keep][:, i:j] @ g.levelling(n).T, ok)
                chance = [float(np.nanmedian(g.together(X, q[keep][:, i - 12 * s:j - 12 * s] @ g.levelling(n).T, ok))) for s in range(2, i // 12) if i - 12 * s >= 0][:14]
                best[k] = (round(float(np.nanmedian(r)), 3), round(float(np.quantile(chance, 0.05)), 3), round(float(np.quantile(chance, 0.95)), 3))
            top = max(best, key=lambda k: abs(best[k][0]))
            rows[name] = {"account": top, "middle": best[top][0], "with the rain of other years, 5 to 95": list(best[top][1:]), "all": {k: v[0] for k, v in best.items()}}
            print(span, name, {k: v for k, v in rows[name].items() if k != "all"}, flush=True)
        out[f"{span[0][0]} to {span[1][0]}"] = rows
    return b.save("rain", out)


def power():
    """How often would a record find that the forest really loses its hold? The loss is put into the forest behind the record's noise. Found: more rising places than in 95 of 100 calm forests of the same record.
    The memory of the forest itself grows by 0.2 from the record's first month to its last; or, "at the published pace", by 0.2 in the fourteen years from 2003 to 2016 and so by less in a shorter record."""
    counts, out = json.loads((b.DATA / "counts.json").read_text()), {}
    cases = (("TA", (2007, 12), (2023, 12), 0), ("TA", (2007, 12), (2016, 12), 0), ("W", (2003, 1), (2016, 12), 0), ("W", (2007, 12), (2016, 12), 0), ("X2", (2017, 7), (2022, 12), 0), ("X1", (2007, 6), (2011, 9), 1), ("X2", (2017, 7), (2022, 12), 1))
    for j, (name, a, z, paced) in enumerate(cases):
        X, ok, F, _ = b.swings(name)
        key = f"{a[0]}-{a[1]:02d} to {z[0]}-{z[1]:02d}"
        q = counts[name]["spans"][key]
        bar, w = q["calm, middle and 9 of 10"][2], [(g.ends(F, *a), g.ends(F, *z))]
        n = X.shape[1]
        t0, t1 = 0 if name.startswith("X") else max(0, g.at(F, 2003, 1)), g.at(F, *z)
        course = np.clip((np.arange(1, n) - t0) / (167 if paced else t1 - t0), 0, 1) * 0.2
        row = {}
        for i, share in enumerate((0, 0.5, 0.75, 0.9)):
            make = g.noisy(X, share, None, None)
            c = np.array([g.shares(g.memory(make(np.random.default_rng([SEED, 5, j, i, k]), course), ok), w)[0] for k in range(300)])
            row[str(share)] = {"found, of 100": round(100 * float((c > bar).mean()), 1), "middle": round(float(np.median(c)), 1), "no more than measured, of 100": round(100 * float((c <= q["rise"]).mean()), 1)}
        out[f"{name}, {key}" + (", at the published pace" if paced else "")] = {"bar": bar, "noise": row, "made": 300}
        print(name, key, paced, bar, row, flush=True)
    return b.save("power", out)


# ---------- coming back ----------
LOSS, PEAK, UNTIL = 0.2, (2016, 12), (2056, 12)
FIRST = (1991, 1)


def courses(LOSS=LOSS):
    n = g.at(FIRST, *UNTIL) + 1
    t = np.arange(1, n)
    t0, t1 = g.at(FIRST, 2003, 1), g.at(FIRST, *PEAK)
    up = np.clip((t - t0) / (t1 - t0), 0, 1)
    down = lambda years, depth: LOSS * up * (1 - depth * np.clip((t - t1) / (12 * years), 0, 1))
    return n, {"never": LOSS * up, "half way in 10": down(10, 0.5), "back in 5": down(5, 1), "back in 10": down(10, 1), "back in 20": down(20, 1)}


def longest(L):
    best, run = np.zeros(len(L), int), np.zeros(len(L), int)
    for t in range(L.shape[1]):
        run = np.where(L[:, t], run + 1, 0)
        best = np.maximum(best, run)
    return best


def called(L, H):
    """Months after December 2016 at which the rule first says back; -1 if never."""
    run, at = np.zeros(len(L), int), -np.ones(len(L), int)
    for t in range(L.shape[1]):
        run = np.where(L[:, t], run + 1, 0)
        at = np.where((at < 0) & (run >= H), t, at)
    return at


def back():
    """The rule for a return, tried on forests of which we know whether they came back. See PREDICTIONS120.md."""
    X = b.joined()
    phi, left = f.fit(X)
    F = g.spectrum(left)
    n, C = courses()
    seam = left.shape[1]
    peak, last = g.ends(FIRST, *PEAK), g.ends(FIRST, *UNTIL)
    curves = {}
    for j, (name, course) in enumerate(C.items()):
        rows = []
        for k in range(1000):
            rng = np.random.default_rng([SEED, 6, j, k])
            push = np.concatenate([f.new_phases(F, rng, seam) for _ in range(-(-(n - 1) // seam))], 1)[:, : n - 1]
            rows.append(f.memory(f.run_changing(phi, course, push, X[:, rng.integers(312)])).mean(0))
        curves[name] = np.array(rows, np.float32)
        print(name, curves[name].shape, flush=True)
    before = slice(0, g.ends(FIRST, 2002, 12) + 1)
    low = {k: c[:, peak:] <= c[:, before].mean(1, keepdims=True) for k, c in curves.items()}

    need = {k: int(np.quantile(longest(low[k]), 0.95, method="higher")) + 1 for k in ("never", "half way in 10")}
    H = max(need.values())
    out = {"loss": LOSS, "H, months": H, "H each": need, "years watched": 40, "made": 1000, "how": {}}
    for k in curves:
        c = called(low[k], H)
        done = {"back in 5": 5, "back in 10": 10, "back in 20": 20}.get(k)
        said = np.where(c < 0, 10 ** 6, c) / 12
        q = [float(np.quantile(said, p, method="inverted_cdf")) for p in (0.1, 0.5, 0.9)]
        out["how"][k] = {"called back within 40 years, of 100": round(100 * float((c >= 0).mean()), 1), "called in, years after 2016, 1 in 10, half, 9 in 10": [None if v > 1000 else round(v, 1) for v in q],
                         "years after it was back, half": None if done is None or q[1] > 1000 else round(q[1] - done, 1), "by year": [round(100 * float((said <= y).mean()), 1) for y in range(0, 41)]}
    # the sign turned round: from its own highest five years on, does memory fall in as many places as rose before? asked of the mean curve only: how much of the loss seems gone
    for k in ("never", "half way in 10", "back in 10"):
        c = curves[k]
        top = c[:, peak - 24: peak + 25].max(1)
        ref = c[:, before].mean(1)
        out["how"][k]["seems to have made good at least half the loss, of 100, at some time in the first 5, 7, 10 years"] = [round(100 * float(((top[:, None] - c[:, peak: peak + 12 * y + 1]).max(1) >= 0.5 * (top - ref)).mean()), 1) for y in (5, 7, 10)]
    # and simply lower than at the end of 2016, some years on
    for k in curves:
        c = curves[k]
        out["how"][k]["stands lower than at the end of 2016, of 100, after 2, 5, 7, 10 years"] = [round(100 * float((c[:, peak + 12 * y] < c[:, peak]).mean()), 1) for y in (2, 5, 7, 10)]
    out["curves"] = {k: {"low": [round(float(v), 4) for v in np.quantile(c[:, ::6], 0.05, axis=0)], "middle": [round(float(v), 4) for v in np.quantile(c[:, ::6], 0.5, axis=0)], "high": [round(float(v), 4) for v in np.quantile(c[:, ::6], 0.95, axis=0)]} for k, c in curves.items()}
    out["examples"] = {k: {"curves": [[round(float(v), 3) for v in c[i, ::6]] for i in range(24)], "before": [round(float(v), 4) for v in c[:24, before].mean(1)], "called": [int(v) for v in called(low[k], H)[:24]]} for k, c in curves.items()}
    print({k: v for k, v in out.items() if k not in ("curves", "examples")})
    return b.save("back", out)


def back_other():
    """The same rule for a smaller and a larger loss: 500 forests of each kind."""
    X = b.joined()
    phi, left = f.fit(X)
    F, seam, out = g.spectrum(left), 311, {}
    peak, before = g.ends(FIRST, *PEAK), slice(0, g.ends(FIRST, 2002, 12) + 1)
    for i, loss in enumerate((0.1, 0.3)):
        n, C = courses(loss)
        low = {}
        for j, name in enumerate(("never", "half way in 10", "back in 10")):
            rows = []
            for k in range(500):
                rng = np.random.default_rng([SEED, 7, i, j, k])
                push = np.concatenate([f.new_phases(F, rng, seam) for _ in range(-(-(n - 1) // seam))], 1)[:, : n - 1]
                rows.append(f.memory(f.run_changing(phi, C[name], push, X[:, rng.integers(312)])).mean(0))
            c = np.array(rows)
            low[name] = c[:, peak:] <= c[:, before].mean(1, keepdims=True)
        H = max(int(np.quantile(longest(low[k]), 0.95, method="higher")) + 1 for k in ("never", "half way in 10"))
        c = called(low["back in 10"], H)
        said = np.where(c < 0, 10 ** 6, c) / 12
        q = float(np.quantile(said, 0.5, method="inverted_cdf"))
        out[str(loss)] = {"H, months": H, "H for those that never return": int(np.quantile(longest(low["never"]), 0.95, method="higher")) + 1, "back in 10, called back within 40 years, of 100": round(100 * float((c >= 0).mean()), 1),
                          "years after it was back, half": None if q > 1000 else round(q - 10, 1), "made": 500}
        print(loss, out[str(loss)], flush=True)
    return b.save("back-other", out)


def long_forests(course, count, name):
    """Mean memory of made forests watched to 2056, with the pushes of the water record and this course of loss."""
    X = b.joined()
    phi, left = f.fit(X)
    F, seam, rows = g.spectrum(left), left.shape[1], []
    for k in range(count):
        rng = np.random.default_rng([SEED, *name, k])
        push = np.concatenate([f.new_phases(F, rng, seam) for _ in range(-(-len(course) // seam))], 1)[:, : len(course)]
        rows.append(f.memory(f.run_changing(phi, course, push, X[:, rng.integers(312)])).mean(0))
    return np.array(rows)


def before():
    """The convened reader's question: what does the rule say of the real forest? Its own level before 2003 was unusually low. Could a forest with nothing wrong get down to it and stay?
    And the rule once more with the level that a calm forest usually has."""
    own = f.memory(b.joined()).mean(0)
    peak, first = g.ends(FIRST, *PEAK), slice(0, g.ends(FIRST, 2002, 12) + 1)
    real = float(own[first].mean())
    n, C = courses(0.2)
    calm = long_forests(np.zeros(n - 1), 1000, (8, 0))
    usual = float(calm.mean())
    told = lambda c, level, H: round(100 * float((called(c[:, peak:] <= level, H) >= 0).mean()), 1)
    out = {"measured, mean of the windows that end before 2003": round(real, 3), "calm forests, their usual level": round(usual, 3), "measured, end of 2016": round(float(own[peak]), 3),
           "calm forests as low before 2003, of 100": round(100 * float((calm[:, first].mean(1) <= real).mean()), 1),
           "calm forests called back to the measured level within 40 years, of 100, after 3, 59, 165 months": [told(calm, real, H) for H in (3, 59, 165)],
           "calm forests called back to their own level, of 100, after 3, 59, 165 months": [round(100 * float((called(calm[:, peak:] <= calm[:, first].mean(1, keepdims=True), H) >= 0).mean()), 1) for H in (3, 59, 165)], "made": 1000, "to the usual level": {}}
    for i, loss in enumerate((0.1, 0.2)):
        n, C = courses(loss)
        half, back10 = long_forests(C["half way in 10"], 1000, (8, 1, i)), long_forests(C["back in 10"], 1000, (8, 2, i))
        H = int(np.quantile(longest(half[:, peak:] <= usual), 0.95, method="higher")) + 1
        out["to the usual level"][str(loss)] = {"H, months": H, "back in 10, told within 40 years, of 100": told(back10, usual, H), "calm forests told, of 100": told(calm, usual, H)}
        c = called(back10[:, peak:] <= usual, H)
        out["to the usual level"][str(loss)]["years after it was back, half"] = round(float(np.quantile(np.where(c < 0, 10 ** 6, c) / 12, 0.5, method="inverted_cdf")) - 10, 1)
        print(loss, out["to the usual level"][str(loss)], flush=True)
    print(out)
    return b.save("before", out)


def again():
    """How sure is the length of the spell? Five other sets of 500 half-way forests for each loss."""
    first, peak, out = slice(0, g.ends(FIRST, 2002, 12) + 1), g.ends(FIRST, *PEAK), {}
    for i, loss in enumerate((0.1, 0.2)):
        course = courses(loss)[1]["half way in 10"]
        sets = [long_forests(course, 500, (9, i, s)) for s in range(5)]
        out[str(loss)] = [int(np.quantile(longest(c[:, peak:] <= c[:, first].mean(1, keepdims=True)), 0.95, method="higher")) + 1 for c in sets]
        print(loss, out[str(loss)], flush=True)
    return b.save("again", out)


def alike():
    """Do the two satellites agree about anything? From place to place: the usual green of each; and over the year: the usual month."""
    A, B = b.record("terra", (2003, 1), (2021, 12))[0], b.record("aqua", (2003, 1), (2021, 12))[0]
    a, c = np.nanmean(A, 1), np.nanmean(B, 1)
    s, z = (np.array([np.nanmean(X[:, m::12]) for m in range(12)]) for X in (A, B))
    return b.save("alike", {"usual green, over the places": round(float(np.corrcoef(a, c)[0, 1]), 2), "usual month, whole forest": round(float(np.corrcoef(s, z)[0, 1]), 2)})


def late():
    """After the last usable month: what each satellite's memory does while its sun goes down. Windows of five years, and of two."""
    out = {}
    for name, src in (("T", "terra"), ("A", "aqua"), ("TA", "pair")):
        A, F = b.record(src, None, (2026, 11))
        keep = np.isnan(A).mean(1) <= 0.15
        X, ok = g.level(A[keep])
        M = g.memory(X, ok)
        out[name] = {"places": int(keep.sum()), "mean memory, five years to the end of": {str(y): round(float(np.nanmean(M[:, g.ends(F, y, 12 if y < 2026 else 11)])), 3) for y in range(2008, 2027)}}
        print(name, out[name], flush=True)
    return b.save("late", out)


def last():
    """The last months of the two satellites on the green: in how many of 100 places is there a reading at all?"""
    out = {}
    for name in ("terra", "aqua"):
        q, F = np.load(b.DATA / f"green-{name}.npz")["nirv"], b.FIRST[name]
        out[name] = {f"{y}-{m:02d}": round(100 * float((q[:, g.at(F, y, m)] != -32768).mean()), 1) for y, m in ((2026, 9), (2026, 10), (2026, 11), (2026, 12))}
    return b.save("last", out)
