"""Study 120, a test of the green disagreement: is it cloud left in the picture, or the angle of the view? One tile in the middle of the basin (h11v09), both satellites, 2003 to 2021,
with the archive's reliability class and the view angle beside the light. A coarse sample is the mean of 8 x 8 pixels; reliability 0 here means that its mean class rounds to "good".

  python3 strict120.py FIELDDIR TMPDIR     writes FIELDDIR/data120/strict.json"""
import datetime as dt, json, os, sys, warnings
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import fetch120 as F                                             # reads the same arguments
import forest120 as g
warnings.filterwarnings("ignore")
TILE, LAYERS = (11, 9), ("NIR_reflectance", "red_reflectance", "blue_reflectance", "pixel_reliability", "view_zenith_angle")
RULES = {"as used: blue below 0.045": (0.045, 9, 99), "blue below 0.03": (0.03, 9, 99), "and class good": (0.045, 0, 99), "blue below 0.03, class good, seen from less than 30 degrees": (0.03, 0, 30)}


def one(job):
    p, y, d = job
    names = F.listing(f"{p}/11/09/{y}{d:03d}/")
    if not names:
        return None
    k = F.ID[TILE] >= 0
    return np.stack([F.layer(sorted(x for x in names if x.endswith("_" + l + ".tif"))[-1])[k] for l in LAYERS]).astype(np.int16)


def main(field, tmp):
    R = {}
    for p in ("MOD13A1", "MYD13A1"):
        path = f"{tmp}/{p}.npz"
        if not os.path.exists(path):
            jobs = [(p, y, d) for y, d in F.dates(p) if 2003 <= y <= 2021]
            with ThreadPoolExecutor(24) as ex:
                got = list(ex.map(one, jobs))
            ok = [i for i, r in enumerate(got) if r is not None]
            np.savez(path, a=np.stack([got[i] for i in ok]), key=[jobs[i][1] * 1000 + jobs[i][2] for i in ok], cell=F.ID[TILE][F.ID[TILE] >= 0])
        z = np.load(path)
        R[p] = (z["a"].astype(float), z["key"], np.unique(z["cell"], return_inverse=True)[1])
    n, out = R["MOD13A1"][2].max() + 1, {}

    def monthly(p, blue, rel, view):
        a, key, c = R[p]
        nir, red, bl, r, v = (a[:, i] for i in range(5))
        good = (nir > 0) & (red > 0) & (bl > 0) & (bl < blue * 1e4) & (r <= rel) & (v / 100 < view)
        x = nir / 1e4 * (nir - red) / (nir + red)
        day = [dt.date(int(q) // 1000, 1, 1) + dt.timedelta(days=int(q) % 1000 + 7) for q in key]
        m = np.array([(d.year - 2003) * 12 + d.month - 1 for d in day])
        S, K = np.zeros((n, 228)), np.zeros((n, 228))
        for t in range(len(key)):
            if m[t] < 228:
                w = good[t]
                S[:, m[t]] += np.bincount(c[w], x[t][w], n)
                K[:, m[t]] += np.bincount(c[w], minlength=n)
        return np.where(K >= 5, S / K, np.nan)
    for name, rule in RULES.items():
        A, B = monthly("MOD13A1", *rule), monthly("MYD13A1", *rule)
        full = lambda X: (np.isnan(X).mean(1) < 0.35) & np.all([np.isfinite(X[:, k::12]).any(1) for k in range(12)], axis=0)
        keep = full(A) & full(B)
        (a, oa), (c, oc) = g.level(A[keep]), g.level(B[keep])
        out[name] = {"places": int(keep.sum()), "months without a reading, of 100, Terra and Aqua": [round(100 * float(np.isnan(X[keep]).mean()), 1) for X in (A, B)], "Terra with Aqua, middle place": round(float(np.median(g.together(a, c, oa, oc))), 3)}
        print(name, out[name])
    with open(field + "/data120/strict.json", "w") as h:
        h.write(json.dumps(out, indent=1) + "\n")


if __name__ == "__main__":
    main(sys.argv[1].rstrip("/"), sys.argv[2])
