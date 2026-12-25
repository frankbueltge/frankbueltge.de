"""CROSSED POLARS, the calculated part, step 3 of 4: from the search to 48 sets.

    cc -O3 -march=native -ffast-math -o fit calc/fit.c -lm
    ./fit s.bin fit 11 60 p11.txt      (and 12, 13, 14: the seed, the seconds, the file)
    python3 -I calc/pick.py sets.json p11.txt p12.txt p13.txt p14.txt

fit.c searches by differential evolution within the bounds LO and HI below. It holds the calculation against the first hole alone, on
every third day from 1998 to 2025: the temperatures (a difference counts more near zero), frozen or thawed, the gap, and the yearly
means of the hole of 100 m at 17 and 22 m for the crest. It stops by the clock, so a second search finds other sets of the same quality.
Here every set within 10 % of the best cost is kept, and from these 48 are taken that lie as far from each other as they can.
"""
import json, sys
import numpy as np

LO = np.array([.002, .002, .002, .002, .002, .8, .0, .005, 1.7e6, .3, .0005, .7, .4, -.6])
HI = np.array([.25, .20, .15, .12, .12, 4.5, .6, .15, 2.8e6, 60, 1.2, 4, 1.2, .3])
LOG = np.array([1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0], bool)
A = np.vstack([np.loadtxt(f) for f in sys.argv[2:]])
best = A[:, 0].min()
P = A[A[:, 0] < best * 1.10]
X = P[:, 1:]
take = [int(np.argmin(P[:, 0]))]
d = ((X - X[take[0]]) ** 2).sum(1)
while len(take) < 48:
    take.append(int(np.argmax(d)))
    d = np.minimum(d, ((X - X[take[-1]]) ** 2).sum(1))


def decode(u):
    lo, hi = np.log(np.where(LOG, LO, 1)), np.log(np.where(LOG, HI, 1))
    v = np.where(LOG, np.exp(lo + u * (hi - lo)), LO + u * (HI - LO))
    return dict(w=[round(float(x), 5) for x in v[:5]], kt=round(float(v[5]), 3), kf=round(float(min(5.6, v[5] * (1 + v[6]))), 3), t0=round(float(v[7]), 5),
                c=round(float(v[8])), m=round(float(v[9]), 2), a=round(float(v[10]), 4), fw=round(float(v[11]), 3), fs=round(float(v[12]), 3), ds=round(float(v[13]), 3))


sets = [dict(decode(P[i, 1:]), cost=round(float(P[i, 0]), 3)) for i in take]
json.dump(sets, open(sys.argv[1], 'w'))
print(len(A), 'tried; best', best, ';', len(P), 'within 10 %;', len(sets), 'taken')
for k in ('kt', 'kf', 't0', 'c', 'm', 'a', 'fw', 'fs', 'cost'):
    print(k, min(s[k] for s in sets), max(s[k] for s in sets))
print('water', [(min(s['w'][i] for s in sets), max(s['w'][i] for s in sets)) for i in range(5)])
