#!/usr/bin/env python3
"""CRY WATER — the measured record, made small enough to pour.

    python3 build.py <moc_transports.nc> <the Field's rapid-monthly.json>

Reads RAPID's half-daily transports (v2024.1a) and writes data.js: the overturning and its wind part in hundredths of a
sverdrup, twice a day from 1 April 2004, the months the seven tests read, the limits and the reference run of
reference.json. Nothing is smoothed or filled here; missing half-days stay missing (-32768)."""
import base64, hashlib, json, sys
from pathlib import Path
import numpy as np
from netCDF4 import Dataset

here = Path(__file__).resolve().parent
nc_path, monthly_path = Path(sys.argv[1]), Path(sys.argv[2])
sha = hashlib.sha256(nc_path.read_bytes()).hexdigest()
nc = Dataset(nc_path)
t = np.asarray(nc["time"][:], float)                      # days since 2004-04-01 00:00
units = nc["time"].units
moc, wind = (np.ma.filled(nc[v][:].astype(float), np.nan) for v in ("moc_mar_hc10", "t_ek10"))
for a in (moc, wind):
    a[(a < -900) | (a > 900)] = np.nan
assert "2004-4-1" in units.replace("-04-01", "-4-1") and np.allclose(np.diff(t), 0.5), units
monthly = json.loads(monthly_path.read_text())
m = np.asarray(monthly["moc"], float)
assert monthly["sha256"] == sha and len(m) == 240


def pack(a):
    q = np.where(np.isfinite(a), np.round(np.nan_to_num(a) * 100), -32768).astype("<i2")
    return base64.b64encode(q.tobytes()).decode()


def day(i):
    return str(np.datetime64("2004-04-01") + np.timedelta64(int(t[i] * 24), "h"))[:13]


ok = np.isfinite(moc)
stops, i = [], 0
while i < len(moc):
    if ok[i] and moc[i] <= 0:
        j = i
        while j + 1 < len(moc) and ok[j + 1] and moc[j + 1] <= 0:
            j += 1
        stops.append({"from": day(i), "to": day(j), "half_days": j - i + 1, "days": (j - i + 1) / 2,
                      "lowest": round(float(moc[i:j + 1].min()), 2), "wind_at_lowest": round(float(wind[i + int(np.argmin(moc[i:j + 1]))]), 2)})
        i = j
    i += 1
ref = json.loads((here / "reference.json").read_text())
first, last = np.flatnonzero(ok)[[0, -1]]
out = {
    "source": {"file": monthly["source"], "version": monthly["version"], "doi": monthly["doi"], "sha256": sha},
    "day_zero": "2004-04-01", "first_day": float(t[0]), "step_days": 0.5, "count": len(moc), "first_value": day(first), "last_value": day(last),
    "mean": round(float(np.nanmean(moc)), 3), "lowest": round(float(np.nanmin(moc)), 2), "highest": round(float(np.nanmax(moc)), 2),
    "stops": stops, "monthly": [round(float(v), 4) for v in m], "monthly_mean": round(float(m.mean()), 4), "monthly_sd": round(float(m.std(ddof=1)), 4),
    "moc": pack(moc), "wind": pack(wind), "limits": ref["limits"], "worlds": ref["worlds"],
}
(here / "data.js").write_text("/* CRY WATER — written by build.py. Data from the RAPID MOC monitoring project, funded by the Natural Environment\n"
    "   Research Council and the National Science Foundation with support from NOAA; freely available from www.rapid.ac.uk. */\n"
    "(typeof self !== 'undefined' ? self : globalThis).CRYDATA = " + json.dumps(out, separators=(",", ":")) + ";\n")
print(json.dumps({k: v for k, v in out.items() if k not in ("moc", "wind", "monthly", "limits", "worlds")}, indent=1))
print("data.js", (here / "data.js").stat().st_size, "bytes")
