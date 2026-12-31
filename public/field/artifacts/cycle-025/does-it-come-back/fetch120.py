"""Study 120, step 1: how green the 6,399 places are, by each of two satellites alone (MOD13A1 Terra, MYD13A1 Aqua, version 6.1, 500 m, 16 days),
from the open archive's 4 km overviews. No account and no key.

  python3 fetch120.py FIELDDIR OUTDIR [threads]     one small file for each satellite and date, then OUTDIR/terra.npz and OUTDIR/aqua.npz

An overview pixel is the mean of 8 x 8 pixels of 500 m (tested on one tile: the mean, not one of them), so clouds sit inside the mean and the archive's own
reliability class cannot be used as a mask. A sample counts as clear where its blue light is below 0.045, the rule the Studio used (SHADE, calc/reduce.py).
A place needs 5 clear samples of about 49; its value is their middle one. Needs numpy, requests and rasterio."""
import os, re, sys, threading, time, datetime as dt, warnings
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import numpy as np, requests, rasterio
warnings.filterwarnings("ignore")
FIELD, OUT, WIDE = sys.argv[1].rstrip("/"), sys.argv[2].rstrip("/"), int(sys.argv[3]) if len(sys.argv) > 3 else 24
BASE = "https://modiseuwest.blob.core.windows.net/modis-061-cogs"
TILES = [(10, 8), (10, 9), (10, 10), (11, 8), (11, 9), (11, 10), (12, 8), (12, 9), (12, 10), (13, 9)]
LAYERS = ("NIR_reflectance", "red_reflectance", "blue_reflectance")
lock, tok = threading.Lock(), [None, 0]
S = requests.Session(); S.mount("https://", requests.adapters.HTTPAdapter(pool_connections=64, pool_maxsize=64))


def sign():
    with lock:
        if time.time() - tok[1] > 1200:
            for k in range(8):
                try:
                    r = requests.get("https://planetarycomputer.microsoft.com/api/sas/v1/sign", params={"href": BASE + "/x.tif"}, timeout=60)
                    tok[0], tok[1] = r.json()["href"].split("?", 1)[1], time.time()
                    break
                except Exception:
                    time.sleep(3 + k)
        return tok[0]


def dates(product):
    first = 1 if product == "MOD13A1" else 9
    for y in range(2000, 2027):
        for d in range(first, 366, 16):
            day = dt.date(y, 1, 1) + dt.timedelta(days=d - 1)
            if day >= (dt.date(2000, 2, 18) if first == 1 else dt.date(2002, 7, 4)):
                yield y, d


z = np.load(FIELD + "/data119/forest.npz")
LAT, LON, N = z["lat"], z["lon"], len(z["row"])
cell = -np.ones((len(LAT), len(LON)), int); cell[z["row"], z["col"]] = np.arange(N)


def ids(h, v):
    """Which place an overview pixel lies in (sinusoidal grid; its centre)."""
    R, px = 6371007.181, 463.312716527778
    j, i = np.meshgrid(np.arange(300), np.arange(300))
    x, y = (h * 2400 + 8 * (j + 0.5)) * px - 20015109.354, 10007554.677 - (v * 2400 + 8 * (i + 0.5)) * px
    la = np.degrees(y / R); lo = np.degrees(x / (R * np.cos(np.radians(la))))
    r, c = np.round((la - LAT[0]) / (LAT[1] - LAT[0])).astype(int), np.round((lo - LON[0]) / (LON[1] - LON[0])).astype(int)
    ok = (r >= 0) & (r < len(LAT)) & (c >= 0) & (c < len(LON))
    out = -np.ones(r.shape, int); out[ok] = cell[r[ok], c[ok]]
    return out


ID = {t: ids(*t) for t in TILES}


def listing(prefix):
    for k in range(6):
        try:
            r = S.get(f"{BASE}?restype=container&comp=list&prefix={prefix}&{sign()}", timeout=60)
            if r.status_code == 200:
                return re.findall(r"<Name>([^<]+)</Name>", r.text)
        except Exception:
            pass
        time.sleep(1 + k)
    raise OSError("list " + prefix)


def layer(name):
    for k in range(6):
        try:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES", GDAL_NUM_THREADS="1", VSI_CACHE="FALSE"):
                with rasterio.open(f"{BASE}/{name}?{sign()}", overview_level=2) as s:
                    return s.read(1).astype(np.float32)
        except Exception:
            time.sleep(1 + k)
    raise OSError("read " + name)


def tile(product, y, d, t):
    names = listing(f"{product}/{t[0]:02d}/{t[1]:02d}/{y}{d:03d}/")
    if not names:
        return None
    pick = lambda l: sorted(x for x in names if x.endswith("_" + l + ".tif"))[-1]
    A = [layer(pick(l)) for l in LAYERS]
    sun = layer(pick("sun_zenith_angle")) if t == (11, 9) else None
    keep = (ID[t] >= 0) & (A[0] > 0) & (A[1] > 0) & (A[2] > 0)
    return ID[t][keep], A[0][keep] / 1e4, A[1][keep] / 1e4, A[2][keep] / 1e4, None if sun is None else float(np.median(sun[keep & (ID[t] >= 0)])) / 100 if keep.any() else np.nan


def one(job):
    product, y, d = job
    f = f"{OUT}/parts/{product}_{y}{d:03d}.npz"
    if os.path.exists(f):
        return "had"
    try:
        got = [g for g in (tile(product, y, d, t) for t in TILES) if g]
    except OSError as e:
        return "failed " + str(e)[:60]
    if not got:
        return "none"
    c, nir, red, blue = (np.concatenate([g[k] for g in got]) for k in range(4))
    clear = blue < 0.045
    n_all = np.bincount(c, minlength=N)
    c, nir, red = c[clear], nir[clear], red[clear]
    o = np.argsort(c, kind="stable"); c, x = c[o], (nir * (nir - red) / (nir + red))[o]
    v, n = np.full(N, np.nan, np.float32), np.bincount(c, minlength=N)
    u, a = np.unique(c, return_index=True)
    for q, i, k in zip(u, a, np.r_[a[1:], len(c)]):
        if k - i >= 5:
            v[q] = np.median(x[i:k])
    sun = [g[4] for g in got if g[4] is not None]
    np.savez_compressed(f + ".tmp.npz", nirv=v, clear=n.astype(np.int16), seen=n_all.astype(np.int16), sun=np.float32(sun[0] if sun else np.nan), tiles=len(got))
    os.replace(f + ".tmp.npz", f)
    return "ok"


if __name__ == "__main__":
    os.makedirs(OUT + "/parts", exist_ok=True)
    for turn in range(3):
        jobs = [(p, y, d) for y, d in zip(*zip(*dates("MOD13A1"))) for p in ("MOD13A1",)] + [("MYD13A1", y, d) for y, d in dates("MYD13A1")]
        c, t0 = Counter(), time.time()
        with ThreadPoolExecutor(WIDE) as ex:
            for i, r in enumerate(ex.map(one, jobs)):
                c[r] += 1
                if i % 50 == 0:
                    print(i, len(jobs), dict(c), round(time.time() - t0), flush=True)
        print("turn", turn, dict(c), round(time.time() - t0), flush=True)
        if not any(k.startswith("failed") for k in c):
            break
    for name, p in (("terra", "MOD13A1"), ("aqua", "MYD13A1")):
        keys = sorted(x[len(p) + 1:-4] for x in os.listdir(OUT + "/parts") if x.startswith(p) and ".tmp" not in x)
        P = [np.load(f"{OUT}/parts/{p}_{k}.npz") for k in keys]
        np.savez_compressed(f"{OUT}/{name}.npz", key=np.array([int(k) for k in keys]), nirv=np.array([q["nirv"] for q in P], np.float32),
                            clear=np.array([q["clear"] for q in P]), seen=np.array([q["seen"] for q in P]), sun=np.array([q["sun"] for q in P]), tiles=np.array([q["tiles"] for q in P]))
        print(name, len(keys), keys[0], keys[-1])
