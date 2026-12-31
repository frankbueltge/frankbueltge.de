"""SHADE, the rain: after the leaf record's end and up to today. python3 rain_now.py <the Field's folder> <folder of CHIRPS v3 monthly files for Latin America> <out folder>     needs numpy, rasterio
Files: https://data.chc.ucsb.edu/products/CHIRPS/v3.0/monthly/latam/tifs/, July to November of 1981 to 1985 and of 2017 to 2023, December 2016 to June 2017, and July 2024 to November 2026. Averaged over 5 x 5 cells onto the 6,399 places, as the Field did; December 2016 is asserted to be the Field's own."""
import sys, json, pathlib; sys.dont_write_bytecode = True
import numpy as np, rasterio
F, D, OUT = map(pathlib.Path, sys.argv[1:4]); z = np.load(F / "data119/forest.npz"); row, col, lat, lon = z["row"], z["col"], z["lat"], z["lon"]; old = np.load(F / "data119/rain.npz")["mm"] / 10.0
def month(y, m):
    with rasterio.open(D / f"chirps-v3.0.{y}.{m:02d}.tif") as s: a, w = s.read(1).astype(float), s.transform
    a[a < 0] = np.nan; r = np.round((w.f - (lat[row] + .125)) / -w.e).astype(int); c = np.round((lon[col] - .125 - w.c) / w.a).astype(int)
    return np.nanmean([a[r + i, c + j] for i in range(5) for j in range(5)], 0)
gap = np.abs(month(2016, 12) - old[:, -1]); assert gap.max() < .06, gap.max(); print("December 2016 against the Field's file, largest difference in mm:", round(float(gap.max()), 3))
span = lambda y0, m0, k: [((y0 * 12 + m0 - 1 + i) // 12, (y0 * 12 + m0 - 1 + i) % 12 + 1) for i in range(k)]
after = np.array([month(y, m) for y, m in span(2017, 1, 6)]).T; new = {(y, m): month(y, m) for y, m in span(2024, 7, 29)}
np.savez_compressed(OUT / "rain-2017.npz", mm=np.round(after * 10).astype(np.uint16))
new |= {(y, m): month(y, m) for y in (*range(1981, 1986), *range(2017, 2024)) for m in range(7, 12)}
def total(y, k):                                                        # July of y and the next k - 1 months
    return sum(new[q] if q in new else old[:, (q[0] - 1986) * 12 + q[1] - 1] for q in span(y, 7, k))
def less(y, k): a, b = total(y, k), (total(y - 1, k) + total(y - 2, k)) / 2; return {"whole forest, %": round(100 * float(a.mean() / b.mean()) - 100, 1), "middle place, %": round(100 * float(np.median(a / b)) - 100, 1), "places with less, of 100": round(100 * float((a < b).mean()), 1), "mm": round(float(a.mean())), "mm before": round(float(b.mean()))}
out = {"what": "rain from July on, against the same months of the two years before", "source": "CHIRPS v3, monthly, Latin America; November 2026 as published on 16 December 2026",
       "July to June": {f"{y}/{(y + 1) % 100:02d}": less(y, 12) for y in (1991, 1997, 2009, 2015)}, "July to November": {str(y): less(y, 5) for y in (1991, 1997, 2009, 2015, 2026)}}
every = {y: float(total(y, 5).mean()) for y in range(1981, 2027)}; usual = float(np.mean([every[y] for y in range(1991, 2021)])); order = sorted(every, key=every.get)
out["July to November, mm, whole forest"] = {"every year": {str(y): round(v) for y, v in every.items()}, "1991 to 2020": round(usual), "least first": order[:8], "2026 against 1991 to 2020, %": round(100 * every[2026] / usual - 100, 1)}
own = np.array([total(y, 5) for y in range(1981, 2027)]); out["places where July to November 2026 was the driest since 1981, of 100"] = round(100 * float((own.argmin(0) == len(own) - 1).mean()), 1)
(OUT / "rain-now.json").write_text(json.dumps(out, indent=1) + "\n"); print(json.dumps(out, indent=1))
