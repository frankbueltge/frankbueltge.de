#!/usr/bin/env python3
"""Study 107 (cycle 022, step 2): bleaching-level heat stress on the world's reef pixels, 1986-2026.

Three stages, each runnable alone:

  python3 build107.py fetch  <rawdir>   download CRW composites and the reef mask into <rawdir>, record SHA-256
  python3 build107.py reduce <rawdir>   cut every composite to the reef pixels -> data107/reef-dhw-max.i16.gz
  python3 build107.py results           counts, windows and warming readings -> results107.json, data107.js

Sources (all NOAA Coral Reef Watch, public, no account):
  annual maximum degree heating week composites, v3.1, 1986-2025
  monthly maximum composites, v3.1, for windows that end inside a year (2014, 2017, 2025) and for 2026 to date
  the reef mask of CRW Thermal History v3.7 (variable reef_mask; ReefBase, Millennium Maps, Reefs at Risk Revisited)
Warming of a year is taken from step 1's committed data (../../cycle-021/what-a-threshold-rests-on/data104.json).

Only the standard library plus numpy and h5py (NetCDF4 files are HDF5).
"""
import gzip
import hashlib
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = "https://www.star.nesdis.noaa.gov/pub/sod/mecb/crw/data/5km/v3.1_op/nc/v1.0"
MASK_URL = ("https://www.star.nesdis.noaa.gov/pub/socd/mecb/crw/data/thermal_history/v3.7/"
            "noaa_crw_thermal_history_stress_freq_v3.7.0.nc")
YEARS = list(range(1986, 2026))
MONTHS = ([f"2014{m:02d}" for m in range(6, 13)] + [f"2017{m:02d}" for m in range(1, 6)]
          + [f"2025{m:02d}" for m in range(1, 13)] + [f"2026{m:02d}" for m in range(1, 12)])
# the annual grids run from 89.975 N southward; the mask grid from 35.275 S northward
ROW0, NROW = 1116, 1390
OUT = os.path.join(HERE, "data107")


def url_of(key):
    if len(key) == 4:
        return f"{BASE}/annual/ct5km_dhw-max_v3.1_{key}.nc"
    return f"{BASE}/monthly/{key[:4]}/ct5km_dhw-max_v3.1_{key}.nc"


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch(raw):
    os.makedirs(raw, exist_ok=True)
    rec = []
    items = [("mask", MASK_URL)] + [(str(y), url_of(str(y))) for y in YEARS] + [(m, url_of(m)) for m in MONTHS]
    for key, url in items:
        path = os.path.join(raw, os.path.basename(url))
        if not os.path.exists(path):
            code = subprocess.run(["curl", "-sS", "-o", path, "-w", "%{http_code}", url],
                                  capture_output=True, text=True).stdout.strip()
            if code != "200":
                print("refused", key, code, url)
                rec.append({"key": key, "url": url, "http": code})
                if os.path.exists(path):
                    os.remove(path)
                continue
        rec.append({"key": key, "url": url, "http": "200", "bytes": os.path.getsize(path), "sha256": sha256(path)})
        print(key, rec[-1]["bytes"])
    with open(os.path.join(HERE, "sources107.json"), "w") as f:
        json.dump({"fetched_utc": subprocess.run(["date", "-u", "+%FT%TZ"], capture_output=True, text=True).stdout.strip(),
                   "files": rec}, f, indent=1)


def reduce(raw):
    import h5py
    m = h5py.File(os.path.join(raw, os.path.basename(MASK_URL)), "r")
    reef = m["reef_mask"][:][::-1, :] == 1          # flip to north-first like the composites
    lat = m["lat"][:][::-1]
    rows, cols = np.nonzero(reef)
    keys = [str(y) for y in YEARS] + MONTHS
    cube = np.full((len(keys), rows.size), -1, dtype=np.int16)   # DHW x100; -1 = no value
    for k, key in enumerate(keys):
        path = os.path.join(raw, os.path.basename(url_of(key)))
        g = h5py.File(path, "r")
        glat = g["lat"][ROW0:ROW0 + NROW]
        assert abs(float(glat[0]) - float(lat[0])) < 1e-3 and abs(float(glat[-1]) - float(lat[-1])) < 1e-3
        d = g["degree_heating_week"][0, ROW0:ROW0 + NROW, :]
        v = d[rows, cols]
        v = np.where(v == -32768, -1, v).astype(np.int16)
        cube[k] = v
        g.close()
    os.makedirs(OUT, exist_ok=True)
    with gzip.open(os.path.join(OUT, "reef-dhw-max.i16.gz"), "wb", compresslevel=9) as f:
        f.write(cube.tobytes())
    with open(os.path.join(OUT, "reef-pixels.json"), "w") as f:
        json.dump({"note": "reef pixels of CRW Thermal History v3.7 reef_mask, row/col on the 0.05-degree global grid "
                           "(row 0 = 89.975 N, col 0 = 179.975 W); cube rows follow 'keys'; values are maximum DHW "
                           "x100 (degC-weeks), -1 where the composite holds no value",
                   "keys": keys, "n": int(rows.size),
                   "row": (rows + ROW0).tolist(), "col": cols.tolist()}, f)


def load():
    meta = json.load(open(os.path.join(OUT, "reef-pixels.json")))
    with gzip.open(os.path.join(OUT, "reef-dhw-max.i16.gz"), "rb") as f:
        cube = np.frombuffer(f.read(), dtype=np.int16).reshape(len(meta["keys"]), meta["n"])
    return meta, cube


def share(stack, wts, level):
    """stack: rows of DHWx100 for the parts of a window; a pixel counts if it has a value in every part."""
    has = (stack >= 0).all(axis=0)
    hit = (stack >= level * 100).any(axis=0) & has
    return {"pixels": int(has.sum()), "hit": int(hit.sum()),
            "share": float(round(100 * hit.sum() / has.sum(), 2)),
            "share_area": float(round(100 * wts[hit].sum() / wts[has].sum(), 2))}


def results():
    meta, cube = load()
    keys = meta["keys"]
    idx = {k: i for i, k in enumerate(keys)}
    lat = 89.975 - 0.05 * np.array(meta["row"])
    wts = np.cos(np.radians(lat))
    years = []
    for y in YEARS:
        row = cube[idx[str(y)]][None, :]
        years.append({"year": y, "ge4": share(row, wts, 4), "ge8": share(row, wts, 8)})
    y26 = [m for m in MONTHS if m.startswith("2026")]
    part26 = cube[[idx[m] for m in y26]]
    years.append({"year": 2026, "partial_to": y26[-1], "ge4": share(part26, wts, 4), "ge8": share(part26, wts, 8)})

    def window(parts):
        s = cube[[idx[p] for p in parts]]
        return {"parts": parts, "ge4": share(s, wts, 4), "ge8": share(s, wts, 8)}

    w3 = window([f"2014{m:02d}" for m in range(6, 13)] + ["2015", "2016"] + [f"2017{m:02d}" for m in range(1, 6)])
    w4 = window(["2023", "2024"] + [f"2025{m:02d}" for m in range(1, 10)])
    w4_dec = window(["2023", "2024", "2025"])
    w4_now = window(["2023", "2024", "2025"] + y26)
    # not registered: the calendar years of the third event, found after P200 was judged (session 307)
    w3_cal = window(["2014", "2015", "2016", "2017"])

    # first year at bleaching level, per pixel
    ann = cube[[idx[str(y)] for y in YEARS]]
    valid = (ann >= 0).all(axis=0)                 # reef pixels with a value in every year
    ge4 = (ann >= 400) & valid
    first = np.where(ge4.any(axis=0), np.argmax(ge4, axis=0), -1)
    first[~valid] = -2
    firsts = {str(y): int((first == i).sum()) for i, y in enumerate(YEARS)}
    never = int((first == -1).sum())
    # cumulative share of reef pixels ever at bleaching level, by year
    cum = []
    seen = np.zeros(ann.shape[1], bool)
    for i, y in enumerate(YEARS):
        seen |= ge4[i]
        cum.append({"year": y, "ever_ge4": float(round(100 * seen.sum() / valid.sum(), 2))})
    pixels_pack(meta, cube, idx, valid, first)

    # warming of a year, from step 1's committed data
    w = json.load(open(os.path.join(HERE, "../../cycle-021/what-a-threshold-rests-on/data104.json")))
    out = {
        "study": 107, "session": 307, "date": "2026-12-20",
        "reef_pixels": meta["n"],
        "years": years,
        "windows": {"gcbe3_2014-06_to_2017-05": w3, "gcbe4_2023-01_to_2025-09": w4,
                    "gcbe4_2023-01_to_2025-12": w4_dec, "gcbe4_2023-01_to_2026-11": w4_now,
                    "gcbe3_calendar_2014_to_2017_not_registered": w3_cal},
        "noaa": {"gcbe3": 68.2, "gcbe4": 84.4,
                 "source": "https://coralreefwatch.noaa.gov/satellite/research/coral_bleaching_report.php"},
        "first_year_ge4": firsts, "never_ge4_1986_2025": never,
        "cumulative": cum,
        "warming_source": "../../cycle-021/what-a-threshold-rests-on/data104.json",
    }
    out["warming"] = warming_by_year(w)
    out["warming"]["gistemp_trailing20"] = trailing(out["warming"]["gistemp_vs_1880_1900"], w["series"]["gistemp_pi"], 20)
    out["warming"]["gistemp_trailing30"] = trailing(out["warming"]["gistemp_vs_1880_1900"], w["series"]["gistemp_pi"], 30)
    out["crossing_1p2"] = {name: next((y for y, v in sorted(ser.items()) if v is not None and v >= 1.2), None)
                           for name, ser in out["warming"].items() if isinstance(ser, dict) and "1990" in ser}
    out["verdicts"] = verdicts(out)
    with open(os.path.join(HERE, "results107.json"), "w") as f:
        json.dump(out, f, indent=1)
    with open(os.path.join(HERE, "data107.js"), "w") as f:
        f.write("window.DATA107=" + json.dumps(out, separators=(",", ":")) + ";\n")
    print(json.dumps({"windows": {k: v["ge4"] for k, v in out["windows"].items()}}, indent=1))


def trailing(years, full, n):
    res = {}
    for k in years:
        y = int(k)
        vals = [full.get(str(t)) for t in range(y - n + 1, y + 1)]
        if all(v is not None for v in vals):
            res[k] = round(sum(vals) / n, 3)
    return res


def verdicts(out):
    W = out["warming"]
    six = [(y, name, W[name][str(y)]) for y in (2015, 2016, 2017)
           for name in ("gistemp_vs_1880_1900", "era5_vs_1850_1900")]
    p199 = all(v < 1.2 for _, _, v in six)
    g3 = out["windows"]["gcbe3_2014-06_to_2017-05"]["ge4"]["share"]
    g4 = out["windows"]["gcbe4_2023-01_to_2025-09"]["ge4"]["share"]
    p200 = abs(g3 - 68.2) <= 2 and abs(g4 - 84.4) <= 2
    early = [y["year"] for y in out["years"] if y["year"] < 2014 and y["ge4"]["share"] >= 20]
    return {
        "P199": {"held": bool(p199), "values": [{"year": y, "reading": n, "value": v} for y, n, v in six],
                 "at_or_above_1p2": int(sum(v >= 1.2 for _, _, v in six))},
        "P200": {"held": bool(p200), "gcbe3": g3, "gcbe3_diff": round(g3 - 68.2, 2), "gcbe4": g4, "gcbe4_diff": round(g4 - 84.4, 2)},
        "P201": {"held": bool(early), "years_before_2014_ge20": early},
    }


def pixels_pack(meta, cube, idx, valid, first):
    """Per-pixel data for the page's map: position, first year at bleaching level, and one bitset per year."""
    import base64
    keep = np.nonzero(valid)[0]
    rows = np.array(meta["row"])[keep]
    cols = np.array(meta["col"])[keep]
    bits = {}
    for y in YEARS:
        b = cube[idx[str(y)]][keep] >= 400
        bits[str(y)] = base64.b64encode(np.packbits(b).tobytes()).decode()
    y26 = [m for m in MONTHS if m.startswith("2026")]
    b = (cube[[idx[m] for m in y26]][:, keep] >= 400).any(axis=0)
    bits["2026"] = base64.b64encode(np.packbits(b).tobytes()).decode()
    pack = {"n": int(keep.size), "row": rows.tolist(), "col": cols.tolist(),
            "first": [int(f) + YEARS[0] if f >= 0 else 0 for f in first[keep]], "bits": bits}
    with open(os.path.join(HERE, "pixels107.js"), "w") as f:
        f.write("window.PIX107=" + json.dumps(pack, separators=(",", ":")) + ";\n")


def warming_by_year(w):
    """Pull annual GISTEMP (vs 1880-1900) and ERA5 (vs 1850-1900) means out of step 1's data file."""
    s = w["series"]
    return {"gistemp_vs_1880_1900": {k: v for k, v in s["gistemp_pi"].items() if int(k) >= 1985},
            "era5_vs_1850_1900": {k: v for k, v in s["era5_pi"].items() if int(k) >= 1985},
            "gistemp_2026_months": s["gistemp_2026_months_pi"], "era5_2026_months": s["era5_2026_months_pi"],
            "twenty_year_mean_2006_2025": next(m["value"] for m in w["measures"] if m["id"] == "W_20y")}


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "fetch":
        fetch(sys.argv[2])
    elif cmd == "reduce":
        reduce(sys.argv[2])
    elif cmd == "results":
        results()
