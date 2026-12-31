"""SHADE, the page's second record: the lights of one satellite by itself, AMSR2, X band, afternoon passes, August 2012 to December 2022 (gaps2.bin, laid out like gaps.bin, months counted from January 1991).
python3 records.py <the Field's folder>     needs numpy, numba, statsmodels"""
import sys, pathlib, warnings; sys.dont_write_bytecode = True; warnings.filterwarnings("ignore")
FIELD = pathlib.Path(sys.argv[1]); HERE = pathlib.Path(__file__).parent; sys.path[:0] = [str(FIELD), str(HERE)]
import numpy as np, forest120 as f, gaps as g
z = np.load(FIELD / "data119/forest.npz"); q = np.load(FIELD / "data120/water-afternoon.npz")["vod"]; a = (2012 - 2002) * 12 + 1        # the file begins in July 2002, this satellite in August 2012
A = np.where(q == -32768, np.nan, q / 5000)[:, a:]; X, _ = f.level(A); n, T = X.shape; assert (n, T) == (6399, 125)
p, t, L = g.lengths(g.standing(X)); o = np.lexsort((t, p)); p, t, L = p[o], t[o] + (2012 - 1991) * 12 + 7, L[o]
b = np.array([n, (2023 - 1991) * 12, len(p), 0], np.uint32).tobytes() + b"".join(v.astype(np.uint8).tobytes() for v in (z["col"], z["row"], np.bincount(p, minlength=n), L)); b += b"\0" * (len(b) % 2) + t.astype(np.uint16).tobytes()
(HERE.parent / "gaps2.bin").write_bytes(b); print(len(p), "lights,", len(b), "bytes, longest", int(L.max()), "months; months", int(t.min()), "to", int(t.max()))
