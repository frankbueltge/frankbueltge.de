"""Study 112: the published dating method, for many records at once.

Ditlevsen & Ditlevsen 2023 (corrected 2025), supplement S1 and S2. The current is taken to stand still until a
year t0 and then to move, evenly in time, towards a tipping point at tc. Two steps:

1  the months before t0 give the mean mu0, the pull back alpha0 and the noise sigma2 (their equations S4 to S6);
2  the months after t0 give A and tc, by the largest Strang-splitting likelihood (their equation S12), with their
   penalty on A below 1.

The date enters as q, the share of the way to the tipping point covered by the record's last month:
tc = t0 + (end - t0) / q. q = 0 is a record the method would leave without a date. The best A and q are found on a
grid that is refined around its best point, so no starting value is needed.

The penalty. The supplement gives it as p n (1/A - 1) with p = 0.004, beside minus the log-likelihood. At that weight
this script returns 2037 to 2082 for records drawn from their equation; at half of it, 2037 to 2110 with a mean of
2065, which is their published interval (2037 to 2109, mean 2065). Half the weight is what a program gets that
minimises minus twice the log-likelihood. PENALTY is therefore 0.002: the weight that returns what was published.

A is kept at or above A_MIN = 0.1, as the authors' own code does (told by Morr et al. 2026, arXiv:2604.20341).
"""
import numpy as np

DT = 1.0 / 12.0
PENALTY, A_MIN, A_MAX = 0.002, 0.1, 30.0
SD_THERE = float(np.sqrt(0.3 / (2 * 2 * np.sqrt(2.34))))     # the fingerprint's baseline deviation, 0.221 K


OFF = np.array([(u, w) for u in (-1, 0, 1) for w in (-1, 0, 1) if (u, w) != (0, 0)], float)


QMAX = 0.995
WMAX = 1 - np.sqrt(1 - QMAX)


def share(w, a):
    """q from w, the distance the current's resting state has moved by the last month, in units of alpha0 / 2.
    The records fix w well and A badly, so the search runs along these two."""
    return 1 - (1 - np.minimum(w * np.exp(a), WMAX)) ** 2


def baseline(x):
    """Step 1 on every row of x: mean, pull back per year, noise. NaN where neighbours do not resemble each other."""
    n = x.shape[1] - 1
    mu = x.mean(1)
    a, b = x[:, :-1] - mu[:, None], x[:, 1:] - mu[:, None]
    rho = (a * b).sum(1) / (a * a).sum(1)
    with np.errstate(invalid="ignore", divide="ignore"):
        g2 = ((b - rho[:, None] * a) ** 2).sum(1) / (n * (1 - rho ** 2))
        alpha = np.where(rho > 0, -np.log(np.where(rho > 0, rho, 1.0)) / DT, np.nan)
    return mu, alpha, 2 * alpha * g2


def nll(y, mu0, alpha0, s2, A, q, penalty):
    """Minus the log-likelihood of the months after t0. y: (m, n+1), its first column the last month before t0.
    A and q: (m, k). Returns (m, k)."""
    n = y.shape[1] - 1
    h = DT / 2
    A3, q3 = A[:, :, None], q[:, :, None]
    al0 = alpha0[:, None, None]
    left = 1 - q3 * (np.arange(n) / n)[None, None, :]        # the share of the way still to go, month by month
    root = np.sqrt(left)
    alpha = al0 * root
    mu = mu0[:, None, None] + al0 / (2 * A3) * (root - 1)     # the state the current is drawn to
    omega = s2[:, None, None] / (2 * alpha) * -np.expm1(-2 * alpha * DT)
    z0 = y[:, None, :-1] - mu
    z1 = y[:, None, 1:] - mu
    d0, d1 = 1 + A3 * h * z0, 1 - A3 * h * z1
    with np.errstate(invalid="ignore", divide="ignore"):
        r = z1 / d1 - np.exp(-alpha * DT) * z0 / d0
        v = 0.5 * np.log(omega) + r * r / (2 * omega) + 2 * np.log(np.where(d1 > 0, d1, 1.0))
        v = np.where((d0 > 0) & (d1 > 0), v, np.inf).sum(2)
    return v + penalty * n * np.maximum(1 / A - 1, 0)


def date(x, k0, start, penalty=PENALTY, a_min=A_MIN, rescale=True, block=100):
    """The date the method gives each row of x, monthly from the year `start`, change beginning at month k0.

    rescale=True puts each record in the fingerprint's units first (its baseline deviation set to 0.221), because
    the penalty is a number in those units. Returns a dict of arrays: q, A, tc (inf where q = 0), sigma2, alpha0.
    """
    m, n = x.shape
    out = {k: np.full(m, np.nan) for k in ("q", "A", "tc", "nll", "nll_still", "alpha0", "scale")}
    for i in range(0, m, block):
        z = x[i:i + block].astype(float)
        mu, al, s2 = baseline(z[:, :k0])
        u = SD_THERE / np.sqrt(s2 / (2 * al)) if rescale else np.ones(len(z))
        z, mu, s2 = z * u[:, None], mu * u, s2 * u * u
        y = z[:, k0 - 1:]
        lo, hi = np.log(a_min), np.log(A_MAX)
        ga = np.linspace(lo, hi, 13)
        gw = np.concatenate([[0], np.geomspace(0.01, WMAX / a_min, 17)])
        aa, ww = [np.tile(v.ravel(), (len(z), 1)) for v in np.meshgrid(ga, gw, indexing="ij")]
        f = lambda aa, ww: np.nan_to_num(nll(y, mu, al, s2, np.exp(aa), share(ww, aa), penalty), nan=np.inf)
        v = f(aa, ww)
        r, j = np.arange(len(z)), np.argmin(v, 1)
        ba, bw, bv = aa[r, j], np.minimum(ww[r, j], WMAX / np.exp(aa[r, j])), v[r, j]
        still = v.reshape(len(z), len(ga), len(gw))[:, :, 0].min(1)
        da, dw = np.full((len(z), 1), ga[1] - ga[0]), np.maximum(0.35 * bw, 0.01)[:, None]
        for _ in range(26):
            aa = np.clip(ba[:, None] + da * OFF[:, 0], lo, hi)
            ww = np.clip(bw[:, None] + dw * OFF[:, 1], 0, WMAX / np.exp(aa))
            v = f(aa, ww)
            j = np.argmin(v, 1)
            better = v[r, j] < bv                             # move where it is better, look closer where it is not
            ba, bw = np.where(better, aa[r, j], ba), np.where(better, ww[r, j], bw)
            bv = np.where(better, v[r, j], bv)
            da, dw = np.where(better[:, None], da, da / 2), np.where(better[:, None], dw, dw / 2)
        bq = share(bw[:, None], ba[:, None])[:, 0]
        s = slice(i, i + len(z))
        t0, end = start + k0 / 12, start + n / 12
        with np.errstate(divide="ignore"):
            tc = np.where(bq > 0, t0 + (end - t0) / np.where(bq > 0, bq, 1), np.inf)
        bad = ~np.isfinite(al)
        for k, val in (("q", bq), ("A", np.exp(ba)), ("tc", tc), ("nll", bv), ("nll_still", still), ("alpha0", al), ("scale", u)):
            out[k][s] = np.where(bad, np.nan, val)
    return out
