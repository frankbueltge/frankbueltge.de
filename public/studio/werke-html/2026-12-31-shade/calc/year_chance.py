"""SHADE, the El Niño years and chance: what the computed forests of years.py show, against the measured one (RULE-2.md, first question).
python3 year_chance.py <rain.npz> <nothing.npz>      adds "chance" to years.json and writes made-years.npz: of 100 lights opened in a year July to June, how many stood in the third month; 2,000 forests x 25 years, in hundredths. Needs numpy."""
import sys, json, pathlib; import numpy as np
HERE = pathlib.Path(__file__).parent; J = HERE.parent / "years.json"; d = json.loads(J.read_text()); Y = list(d["lights"]); own = np.array([d["lights"][y]["month 3"] for y in Y]); i, j, k = (Y.index(y) for y in ("1997/98", "2009/10", "2015/16"))
rise = round(own[k] - own[i], 2) - 1e-9; assert own[i] == own.min() and own[k] == own.max(); out, keep = {}, {}
for name, f in zip(("rain", "nothing"), sys.argv[1:3]):
    z = np.load(f); assert [int(y) for y in z["years"]] == [int(y[:4]) for y in Y]; R = z["read"][:, :, 2].astype(float); keep[name] = np.round(R * 100).astype(np.uint16); R = keep[name] / 100; up = R[:, k] - R[:, i]          # columns: gaps opened, then months 2 to 6
    far = np.array([max(r[b] - r[:b].min() for b in range(1, len(Y))) for r in R])                        # the largest rise from any year to any later one
    out[name] = {"of": len(R), "rise as much from 1997/98 to 2015/16": int((up >= rise).sum()), "and with 2009/10 between the two": int(((up >= rise) & (R[:, i] < R[:, j]) & (R[:, j] < R[:, k])).sum()), "rise as much from any year to any later one": int((far >= rise).sum()),
                 "as few in 1997/98": int((R[:, i] <= own[i]).sum()), "as many in 2015/16": int((R[:, k] >= own[k]).sum()), "middle forest in the three years": np.median(R[:, [i, j, k]], 0).round(1).tolist(), "rise, 5, 50, 95 %, largest": np.quantile(up, [.05, .5, .95, 1]).round(1).tolist()}
d["chance"] = {"what": "forests of 2,000 whose lights of the third month do what the measured ones do", "the measured rise, 1997/98 to 2015/16": round(float(rise), 2), **out}; J.write_text(json.dumps(d, indent=1) + "\n"); np.savez_compressed(HERE / "made-years.npz", years=np.array(Y), **keep); print(json.dumps(d["chance"], indent=1))
