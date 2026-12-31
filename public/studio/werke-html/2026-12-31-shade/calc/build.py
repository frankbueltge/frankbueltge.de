"""SHADE, the page's data: every gap of the measured forest (gaps.bin) and the numbers the page prints (summary.json).
python3 build.py <the Field's folder artifacts/cycle-025/does-it-come-back at commit 29b1a6b>     needs numpy and numba"""
import sys, json, pathlib; sys.dont_write_bytecode = True
import numpy as np, gaps as g
HERE = pathlib.Path(__file__).parent.parent
z = np.load(pathlib.Path(sys.argv[1]) / "data119/forest.npz"); X = z["left"] * z["unit"][:, None].astype(float); n, T = X.shape
Q = g.standing(X); p, t, L = g.lengths(Q); o = np.lexsort((t, p)); p, t, L = p[o], t[o], L[o]; count = np.bincount(p, minlength=n)
b = np.array([n, T, len(p), 0], np.uint32).tobytes() + b"".join(a.astype(np.uint8).tobytes() for a in (z["col"], z["row"], count, L)); b += b"\0" * (len(b) % 2) + t.astype(np.uint16).tobytes()
(HERE / "gaps.bin").write_bytes(b)
name = lambda k: f"{1991 + k // 12}-{k % 12 + 1:02d}"; end = T - 1 - g.TAIL
def span(a, b): k = (t >= a) & (t <= min(b, end)); return {"from": name(a), "to": name(min(b, end)), "gaps": int(k.sum()), **{f"{q} months or longer, of 100": round(100 * float((L[k] >= q).mean()), 2) for q in (2, 3, 4, 6)}}
then, now = span(*g.THEN), span(*g.NOW); up = (Q > 0).sum(0); long = (Q >= g.LONG).sum(0)
low = min(range(0, g.NOW[0] - 59), key=lambda a: g.share(t, L, (a, a + 59), T))
# the place where the visit stands still from 2012 on: how much is open in its view, and how long, against the whole forest. A place counts by about how much of the picture it fills
yaw, far = np.radians(58), 20.14; x, y = 50.5 + np.sin(yaw) * (far - 4.7), 41.5 + np.cos(yaw) * (far - 4.7); look = np.radians(48); dx, dy = z["col"] + .5 - x, z["row"] + .5 - y
far, side, d = dx * np.sin(look) + dy * np.cos(look), dx * np.cos(look) - dy * np.sin(look), np.hypot(dx, dy); inview = (d > 5) & (d < 27) & (np.abs(side) < far * .8)
w = np.where(inview, 1 / np.maximum(d, 1) ** 2.5, 0); w /= w.sum(); spell = {"January 2012 to December 2016": slice(252, 312), "January 2015 to December 2016": slice(288, 312)}
stand = {"at": [round(-19.875 + .25 * (y - .5), 2), round(-84.875 + .25 * (x - .5), 2)], "places in view": int(inview.sum()), "from the first light, km": round(28 * (20.14 - 4.7)),
         **{k: {q: {"months open": round(float((v * (Q[:, s] > 0).sum(1)).sum()), 2), "of them in the third month or later": round(float((v * (Q[:, s] >= 3).sum(1)).sum()), 2)} for q, v in (("in view", w), ("whole forest", np.full(n, 1 / n)))} for k, s in spell.items()}}
chance = json.loads((HERE / "chance.json").read_text());
# the two ends by themselves: what the computed forests show at either, and how many are as quick as the measured one was then, or as slow as it is now (their values are kept to a tenth)
ends = {k: (lambda e: {"middle forest, then and now, three months or longer, of 100": np.median(e, 0).round(1).tolist(), "as quick then as measured": int((e[:, 0] < then["3 months or longer, of 100"] + .05).sum()), "as slow now as measured, of 100": round(100 * float((e[:, 1] > now["3 months or longer, of 100"]).mean()), 1)})(np.array(v["every forest: then and now, three months"])) for k, v in chance["made"].items() if k in ("rain", "nothing")}
green = json.loads((HERE / "green.json").read_text())
out = {"places": n, "months": T, "gaps": len(p), "gaps of a place": [int(count.min()), float(np.median(count)), int(count.max())], "longest gap, months": int(L.max()), "then": then, "now": now, "lowest five years before 2012": span(low, low + 59),
       "every five years": [span(a, a + 59) for a in range(0, 252, 12)], "by year of opening": [span(a, a + 11) for a in range(0, T, 12)],
       "most places open at once": [name(int(up.argmax())), int(up.max())], "most open for three months or longer at once": [name(int(long.argmax())), int(long.max())],
       "two years compared, most open for three months or longer": {str(y): int(long[(y - 1991) * 12:(y - 1990) * 12].max()) for y in (2000, 2001, 2005, 2010, 2015, 2016)},
       "where one stands": stand,
       "chance": {k: {"of": chance["of"], "as much": round(v["3"]["as much, of 100"] * chance["of"] / 100), "as much from its own low": round(v["3"]["as much from its own low, of 100"] * chance["of"] / 100), "difference, 5, 50, 95 %": v["3"]["difference"], "largest": v["3"]["largest"]} for k, v in chance["made"].items()},
       "the two ends by themselves": ends,
       "green": {k: {"2003-2007": green[k]["2003-2007"][2], "2019-2023": green[k]["2019-2023"][2], **green[k]["last five years minus first five, three months or longer"]} for k in ("as it is", "without what the whole forest does together")}}
(HERE / "summary.json").write_text(json.dumps(out, indent=1) + "\n"); print(json.dumps({k: v for k, v in out.items() if k not in ("every five years", "by year of opening")}, indent=1))
