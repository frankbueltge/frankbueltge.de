"""SHADE, the ground: a tile of leaf litter, drawn leaf by leaf by our own hand. python3 litter.py <out folder> [side in px]
Writes ground.png (colour) and relief.png (slope in x and y, height, shade between leaves). No photograph is used. Seed 290."""
import sys, numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
S = N / 5.0                                    # the tile is five metres wide
rng = np.random.default_rng(290)
col = np.zeros((N, N, 3), np.float32) + np.array([.10, .075, .05], np.float32); hgt = np.zeros((N, N), np.float32); green = np.zeros((N, N), np.float32)
def noise(n, sig, seed):
    r = np.random.default_rng(seed).normal(size=(n, n)); g = gaussian_filter(r, sig, mode="wrap"); return (g / g.std()).astype(np.float32)
mott, fine = noise(N, 9, 1), noise(N, 2.2, 2)
hgt += .004 * noise(N, 30, 3) + .0015 * mott
PAL = np.array([[.31, .21, .125], [.38, .27, .165], [.25, .165, .105], [.44, .34, .215], [.31, .175, .10], [.39, .35, .28], [.20, .13, .09], [.27, .225, .135], [.50, .42, .285]], np.float32)
P = np.array([.22, .16, .20, .06, .08, .06, .14, .07, .02])
def leaf(kind, L, x0, y0, a, c, lift, k):
    global col, hgt
    R = int(L * S * .62) + 3; ix = np.arange(int(x0) - R, int(x0) + R + 1); iy = np.arange(int(y0) - R, int(y0) + R + 1)
    X, Y = np.meshgrid((ix - x0) / S, (iy - y0) / S); ca, sa = np.cos(a), np.sin(a); u, v = (X * ca + Y * sa) / L, (-X * sa + Y * ca) / L
    v = v + k[0] * (u * u - .08)               # the midrib bends
    s = np.clip(u + .5, 0, 1)
    if kind < 2:                               # one blade: broad or narrow, with a drip tip
        w = (.27 if kind == 0 else .15) * np.sin(np.pi * s ** (.80 if kind == 0 else .92)) ** .85 * (1 - .55 * s ** 7)
        w = w * (1 + .035 * np.sin(46 * s + 7 * k[1])) ; d = w - np.abs(v); inside = (d > 0) & (np.abs(u) < .5)
        side = np.abs((np.abs(v) * 1.5 - s) * 13 + 40); vein = np.exp(-((side % 1) - .5) ** 2 / .012) * (np.abs(v) > .006)
        rib = np.exp(-(v / .009) ** 2)
        fold = np.abs(v) / .27; curl = k[2] * fold ** 2 + k[3] * (2 * s - 1) ** 2 + .25 * k[4] * v / .2
    else:                                      # (a hand with fingers stood here; a stranger read it as maple)
        r = np.hypot(u + .02, v); th = np.arctan2(v, u + .02); m = 9; q = (th / (2 * np.pi) * m) % 1 - .5; f = np.floor(th / (2 * np.pi) * m)
        reach = .47 * (1 - .18 * np.sin(f * 2.1 + 5 * k[1])); w = .118 * np.sin(np.pi * np.clip(r / reach, 0, 1) ** 1.25) ** .85
        off = np.abs(q) * 2 * np.pi / m * r; d = w - off; inside = ((d > 0) | (r < .085)) & (r < reach); d = np.where(r < .085, .05, d)
        rib = np.exp(-(off / .008) ** 2); side = (r * 26 - off * 30) % 1; vein = np.exp(-(side - .5) ** 2 / .02) * .8
        curl = k[2] * (off / .1) ** 2 * .7 + k[3] * (r / .4) ** 2 + .3 * k[4] * u
    if not inside.any(): return
    jx, jy = ix % N, iy % N; J = np.ix_(jy, jx); under = hgt[J]
    base = np.percentile(under[inside], 60) + .0025 + lift
    h = base + .030 * L / .25 * curl + .0011 * rib - .0006 * vein + .0012 * fine[J]
    # holes eaten into some leaves
    if k[5] > .72: inside &= (mott[J] + .4 * fine[J] < 1.15)
    on = inside & (h > under - .004)
    t = np.clip(d / .012, 0, 1); shade = 1 + (.06 if kind == 2 else .10) * mott[J] + .05 * fine[J]
    cc = c[None, None, :] * shade[..., None] * (1 - .28 * (1 - t))[..., None] * (1 + .30 * rib + .10 * vein)[..., None]
    rot = np.clip(mott[J] - 1.0, 0, 1)[..., None] * .55; cc = cc * (1 - rot) + rot * np.array([.12, .08, .05], np.float32)
    C = col[J]; H = hgt[J]; C[on] = cc[on]; H[on] = np.maximum(h[on], under[on] + .001); col[J] = C; hgt[J] = H
M = int(5 * 5 * 190)
for i in range(M):
    z = i / M; kind = rng.choice(2, p=[.66, .34]); L = (rng.uniform(.11, .25) if rng.random() < .9 else rng.uniform(.28, .42)) if kind == 0 else rng.uniform(.14, .36) * (.8 + .3 * z)
    c = PAL[rng.choice(len(PAL), p=P / P.sum())] * rng.uniform(.70, 1.12) * (.62 + .38 * z)
    if rng.random() < .05: c = np.array([.20, .25, .09]) * rng.uniform(.6, 1.0)
    leaf(kind, L, rng.uniform(0, N), rng.uniform(0, N), rng.uniform(0, 2 * np.pi), c, .002 * rng.random(), [rng.normal(0, .35), rng.random(), rng.normal(.25, .7), rng.normal(.12, .35), rng.normal(0, .6), rng.random()])
# twigs
for i in range(60):
    x, y, a, L, w = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(0, np.pi), rng.uniform(.18, .85), rng.uniform(.0025, .0075); n = int(L * S)
    t = np.arange(n) / S; px, py = x + S * (t * np.cos(a) + .045 * np.sin(6 * t + i)), y + S * (t * np.sin(a) + .04 * np.cos(7 * t + 2 * i)); W = max(1, int(w * S))
    c = np.array([.20, .15, .11]) * rng.uniform(.7, 1.5)
    for q in range(-W, W + 1):
        e = np.sqrt(max(0, 1 - (q / (W + .5)) ** 2)); X, Y = (px - q * np.sin(a)).astype(int) % N, (py + q * np.cos(a)).astype(int) % N
        h = gaussian_filter(hgt[(py).astype(int) % N, (px).astype(int) % N], 40, mode='nearest') + .008 + w * e; col[Y, X] = c * (.6 + .5 * e) * (1 + .06 * mott[Y, X])[:, None]; hgt[Y, X] = np.maximum(hgt[Y, X], h)
g = lambda a, s: gaussian_filter(a, s, mode="wrap")
ao = np.clip(1 + 34 * (hgt - g(hgt, 6)) + 20 * (hgt - g(hgt, 20)), .14, 1.25); sm = g(hgt, .9)
nx, ny = (np.roll(sm, -1, 1) - np.roll(sm, 1, 1)) * S / 2, (np.roll(sm, -1, 0) - np.roll(sm, 1, 0)) * S / 2
q8 = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)
Image.fromarray(q8(np.clip(col, 0, 1) ** (1 / 1.0))).save(OUT + "/ground.png")
hh = (hgt - hgt.min()) / np.ptp(hgt)
Image.fromarray(np.dstack([q8(.5 + nx / 3), q8(.5 + ny / 3), q8(np.clip(ao / 1.25, 0, 1))])).save(OUT + "/relief.png")
# a look at it, lit from the side
l = np.array([.45, -.35, .82]); d = (-nx * l[0] - ny * l[1] + l[2]) / np.sqrt(1 + nx * nx + ny * ny); im = np.clip(col * ao[..., None] * np.clip(d, 0.05, 2)[..., None] * 1.7, 0, 1) ** (1 / 1.6)
Image.fromarray(q8(im)).save(OUT + "/look.png"); print("leaves", M, "height span", np.ptp(hgt))
