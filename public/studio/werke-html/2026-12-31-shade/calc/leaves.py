"""SHADE, what grows in the shade: four leaves, drawn by our own hand, each lying from its foot (left) to its tip (right). python3 leaves.py <out folder>
Red: how much light the blade lets through; green: relief of the ribs; blue: a mottling; alpha: the outline."""
import sys, numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
W, H = 512, 192; rng = np.random.default_rng(290); out = np.zeros((H * 4, W, 4), np.float32)
u, v = np.meshgrid((np.arange(W) + .5) / W, ((np.arange(H) + .5) / H - .5) * 2)      # along, across (-1 … 1)
mott = gaussian_filter(rng.normal(size=(H, W)), 7); mott /= mott.std()
def put(k, d, rib, vein):
    a = np.clip(d * 26 + .5, 0, 1); out[k * H:(k + 1) * H] = np.dstack([np.clip(.62 + .20 * vein - .25 * rib + .05 * mott, 0, 1), np.clip(.5 + .42 * rib - .22 * vein, 0, 1), np.clip(.5 + .16 * mott, 0, 1), a])
s = np.clip((u - .10) / .90, 0, 1); stalk = (np.abs(v) < .030) & (u < .16)
# 0: a broad blade with a drip tip, ribs in arcs
w = .93 * np.sin(np.pi * s ** .74) ** .80 * (1 - .74 * s ** 6); d = np.where(stalk, .1, w - np.abs(v)); side = (s * 17 - np.abs(v) * 3.4 + .8 * np.abs(v) ** 2) % 1
put(0, np.where(s > 0, d, np.where(stalk, .1, -1)), np.exp(-(v / .035) ** 2), np.exp(-(side - .5) ** 2 / .02))
# 1: a narrow one
w = .46 * np.sin(np.pi * s ** .85) ** .9 * (1 - .4 * s ** 5); side = (s * 26 - np.abs(v) * 7) % 1
put(1, np.where(s > 0, np.where(stalk, .1, w - np.abs(v)), np.where(stalk, .1, -1)), np.exp(-(v / .03) ** 2), .6 * np.exp(-(side - .5) ** 2 / .03))
# 2 and 3: a palm's frond and a fern's: leaflets along a midrib
for k, n, slant, reach, wide in ((2, 17, .95, .96, .40), (3, 30, .35, .86, .62)):
    av = np.abs(v); foot = u - .055 * slant * av - .05 * slant * av ** 2 * (2 if k == 2 else 1); q = foot * n; i = np.floor(q); f = q - i - .5; t = (i + .5) / n
    r = reach * np.sin(np.pi * np.clip(t * .93 + .07, 0, 1) ** (.62 if k == 2 else .5)) ** .75; r = np.where(t > .97, 0, r); x = av / np.maximum(r, 1e-3)
    body = wide * np.sin(np.pi * np.clip(x * .9 + .10, 0, 1)) ** .6 * (1 if k == 2 else 1 - .25 * np.abs(np.sin(av * 60))); dd = np.where(x < 1, (body - np.abs(f)) / n * 2.2, -1); mid = (av < .022 * (1.3 - u)) & (u < .985)
    put(k, np.where(mid, .1, np.where(u > .06, dd, -1)), np.where(mid, 1., np.exp(-(f / .07) ** 2) * .7), .3 * np.exp(-(np.abs(f) - .2) ** 2 / .004))
Image.fromarray(np.round(np.clip(out, 0, 1) * 255).astype(np.uint8), "RGBA").save(sys.argv[1] + "/leaves.png"); Image.open(sys.argv[1] + "/leaves.png").save(sys.argv[1] + "/leaves.webp", quality=90, method=6, exact=True)
bg = Image.new("RGBA", (W, H * 4), (40, 30, 24, 255)); bg.alpha_composite(Image.open(sys.argv[1] + "/leaves.png")); bg.save(sys.argv[1] + "/leaves-look.png")
