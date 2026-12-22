"""A small signed-distance-field sculpting kit.

Every object in the game is written as code with these pieces, then turned into a
mesh by bake.py. x = right, y = up, z = towards the player. Units: an object is
about 2 tall and stands on y = 0 (the water).
"""
import numpy as np

F = np.float32


def _v(x):
    return np.asarray(x, F)


def length(v):
    return np.sqrt(np.einsum('ij,ij->i', v, v))


def rot(axis, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    if axis == 'x':
        m = [[1, 0, 0], [0, c, -s], [0, s, c]]
    elif axis == 'y':
        m = [[c, 0, s], [0, 1, 0], [-s, 0, c]]
    else:
        m = [[c, -s, 0], [s, c, 0], [0, 0, 1]]
    return _v(m)


class SDF:
    __slots__ = ('f', 'nrm')

    def __init__(self, f, nrm=None):
        self.f = f
        self.nrm = nrm

    def __call__(self, p):
        return self.f(p)

    # booleans -----------------------------------------------------------
    def __or__(a, b):
        return SDF(lambda p: np.minimum(a.f(p), b.f(p)))

    def __and__(a, b):
        return SDF(lambda p: np.maximum(a.f(p), b.f(p)))

    def __sub__(a, b):
        return SDF(lambda p: np.maximum(a.f(p), -b.f(p)))

    def u(a, b, k=0.06):
        """smooth union"""
        def f(p):
            da, db = a.f(p), b.f(p)
            h = np.clip(0.5 + 0.5 * (db - da) / k, 0, 1)
            return db * (1 - h) + da * h - k * h * (1 - h)
        return SDF(f)

    def cut(a, b, k=0.03):
        """smooth subtraction: a minus b"""
        def f(p):
            da, db = a.f(p), -b.f(p)
            h = np.clip(0.5 - 0.5 * (db - da) / k, 0, 1)
            return db * (1 - h) + da * h + k * h * (1 - h)
        return SDF(f)

    def inter(a, b, k=0.03):
        def f(p):
            da, db = a.f(p), b.f(p)
            h = np.clip(0.5 - 0.5 * (db - da) / k, 0, 1)
            return db * (1 - h) + da * h + k * h * (1 - h)
        return SDF(f)

    # transforms ---------------------------------------------------------
    def t(a, x=0, y=0, z=0):
        o = _v([x, y, z])
        return SDF(lambda p: a.f(p - o))

    def _r(a, axis, deg):
        m = rot(axis, deg)  # object -> world is m; world -> object is m.T
        return SDF(lambda p: a.f(p @ m))

    def rx(a, d):
        return a._r('x', d)

    def ry(a, d):
        return a._r('y', d)

    def rz(a, d):
        return a._r('z', d)

    def sc(a, s):
        return SDF(lambda p: a.f(p / F(s)) * F(s))

    def sc3(a, sx, sy, sz):
        s = _v([sx, sy, sz])
        m = F(min(sx, sy, sz))
        return SDF(lambda p: a.f(p / s) * m)

    def mx(a):
        """mirror in x (keep the +x half)"""
        def f(p):
            q = p.copy()
            q[:, 0] = np.abs(q[:, 0])
            return a.f(q)
        return SDF(f)

    def mz(a):
        def f(p):
            q = p.copy()
            q[:, 2] = np.abs(q[:, 2])
            return a.f(q)
        return SDF(f)

    def ring(a, n, phase=0.0):
        """repeat n times around the y axis"""
        def f(p):
            ang = np.arctan2(p[:, 0], p[:, 2]) - F(phase)
            step = F(2 * np.pi / n)
            k = np.round(ang / step)
            b = -(k * step + F(phase))
            c, s = np.cos(b), np.sin(b)
            q = np.empty_like(p)
            q[:, 0] = c * p[:, 0] + s * p[:, 2]
            q[:, 1] = p[:, 1]
            q[:, 2] = -s * p[:, 0] + c * p[:, 2]
            return a.f(q)
        return SDF(f)

    # shape edits --------------------------------------------------------
    def r(a, r):
        return SDF(lambda p: a.f(p) - F(r))

    def shell(a, t):
        return SDF(lambda p: np.abs(a.f(p)) - F(t))

    def warp(a, g, k=1.0):
        """evaluate a at g(p); k < 1 keeps the field conservative"""
        return SDF(lambda p: a.f(g(p)) * F(k))

    def bump(a, h):
        """displace: d - h(p)"""
        return SDF(lambda p: a.f(p) - h(p))


# primitives -------------------------------------------------------------
def sphere(r, c=(0, 0, 0)):
    c = _v(c)
    return SDF(lambda p: length(p - c) - F(r))


def ell(rx, ry, rz, c=(0, 0, 0)):
    c, rr = _v(c), _v([rx, ry, rz])

    def f(p):
        q = p - c
        k0 = length(q / rr)
        k1 = length(q / (rr * rr))
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return SDF(f)


def box(hx, hy, hz, r=0.03, c=(0, 0, 0)):
    """half sizes, rounded by r (r is inside the half sizes)"""
    c, h = _v(c), _v([hx - r, hy - r, hz - r])

    def f(p):
        q = np.abs(p - c) - h
        return length(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - F(r)
    return SDF(f)


def _cap2(dx, dy, r):
    q0, q1 = dx + F(r), dy + F(r)
    return np.minimum(np.maximum(q0, q1), 0) + np.sqrt(np.maximum(q0, 0) ** 2 + np.maximum(q1, 0) ** 2) - F(r)


def cyl(rad, hh, r=0.03, c=(0, 0, 0)):
    """vertical cylinder, half height hh"""
    c = _v(c)

    def f(p):
        q = p - c
        return _cap2(np.hypot(q[:, 0], q[:, 2]) - F(rad), np.abs(q[:, 1]) - F(hh), r)
    return SDF(f)


def cone(r0, r1, hh, r=0.02, c=(0, 0, 0)):
    """capped cone: radius r0 at the bottom, r1 at the top"""
    c = _v(c)
    r0i, r1i, hi = r0 - r, r1 - r, hh - r
    k1 = _v([r1i, hi])
    k2 = _v([r1i - r0i, 2 * hi])
    k2d = F(k2 @ k2)

    def f(p):
        q = p - c
        x, y = np.hypot(q[:, 0], q[:, 2]), q[:, 1]
        ca0 = x - np.minimum(x, np.where(y < 0, F(r0i), F(r1i)))
        ca1 = np.abs(y) - F(hi)
        tt = np.clip(((k1[0] - x) * k2[0] + (k1[1] - y) * k2[1]) / k2d, 0, 1)
        cb0 = x - k1[0] + k2[0] * tt
        cb1 = y - k1[1] + k2[1] * tt
        s = np.where((cb0 < 0) & (ca1 < 0), F(-1), F(1))
        return s * np.sqrt(np.minimum(ca0 ** 2 + ca1 ** 2, cb0 ** 2 + cb1 ** 2)) - F(r)
    return SDF(f)


def cap(a, b, r):
    """capsule from a to b"""
    a, b = _v(a), _v(b)
    ba = b - a
    bb = F(max(ba @ ba, 1e-9))

    def f(p):
        pa = p - a
        h = np.clip((pa @ ba) / bb, 0, 1)
        return length(pa - h[:, None] * ba) - F(r)
    return SDF(f)


def rcone(a, b, r1, r2):
    """round cone from a (radius r1) to b (radius r2)"""
    a, b = _v(a), _v(b)
    ba = b - a
    l2 = F(ba @ ba)
    rr = F(r1 - r2)
    a2 = l2 - rr * rr
    if a2 <= 1e-6:
        return sphere(max(r1, r2), a if r1 > r2 else b)
    il2 = F(1 / l2)

    def f(p):
        pa = p - a
        y = pa @ ba
        z = y - l2
        t = pa * l2 - y[:, None] * ba
        x2 = np.einsum('ij,ij->i', t, t)
        y2 = y * y * l2
        z2 = z * z * l2
        k = np.sign(rr) * rr * rr * x2
        d = (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - F(r1)
        c1 = np.sign(z) * a2 * z2 > k
        c2 = np.sign(y) * a2 * y2 < k
        d = np.where(c2, np.sqrt(np.maximum(x2 + y2, 0)) * il2 - F(r1), d)
        d = np.where(c1, np.sqrt(np.maximum(x2 + z2, 0)) * il2 - F(r2), d)
        return d
    return SDF(f)


def torus(R, r, c=(0, 0, 0)):
    """lies flat (axis = y)"""
    c = _v(c)

    def f(p):
        q = p - c
        return np.hypot(np.hypot(q[:, 0], q[:, 2]) - F(R), q[:, 1]) - F(r)
    return SDF(f)


def bez(pts, n=14):
    """points on a Bezier curve of any degree"""
    P = np.asarray(pts, float)
    t = np.linspace(0, 1, n)[:, None]
    Q = [np.repeat(q[None], n, 0) for q in P]
    while len(Q) > 1:
        Q = [Q[i] * (1 - t) + Q[i + 1] * t for i in range(len(Q) - 1)]
    return Q[0]


def tube(pts, r, k=0.0):
    """round tube through points; r is a number or one radius per point"""
    pts = np.asarray(pts, float)
    n = len(pts)
    r = np.full(n, r, float) if np.isscalar(r) else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(r)), r)
    segs = [rcone(pts[i], pts[i + 1], r[i], r[i + 1]) for i in range(n - 1)]

    def f(p):
        d = segs[0].f(p)
        for s in segs[1:]:
            d = np.minimum(d, s.f(p))
        return d
    if k:
        def f(p):  # noqa: F811  soft joints
            d = np.exp(-segs[0].f(p) / F(k))
            for s in segs[1:]:
                d = d + np.exp(-s.f(p) / F(k))
            return -np.log(np.maximum(d, 1e-20)) * F(k)
    return SDF(f)


def lathe(profile, r=0.0, k=0.0):
    """spin a closed 2D polygon [(radius, y), ...] around y"""
    P = np.asarray(profile, float)
    poly = polygon(P)

    def f(p):
        return poly(np.hypot(p[:, 0], p[:, 2]), p[:, 1]) - F(r)
    return SDF(f)


def polygon(P):
    P = np.asarray(P, F)
    n = len(P)

    def d2(x, y):
        d = np.full(x.shape, 1e9, F)
        s = np.ones(x.shape, F)
        for i in range(n):
            j = (i - 1) % n
            ex, ey = P[j] - P[i]
            wx, wy = x - P[i, 0], y - P[i, 1]
            h = np.clip((wx * ex + wy * ey) / F(ex * ex + ey * ey), 0, 1)
            bx, by = wx - ex * h, wy - ey * h
            d = np.minimum(d, bx * bx + by * by)
            c1 = y >= P[i, 1]
            c2 = y < P[j, 1]
            c3 = ex * wy > ey * wx
            flip = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3)
            s = np.where(flip, -s, s)
        return s * np.sqrt(d)
    return d2


def extrude(P, hz, r=0.02):
    """polygon in the xy plane, half depth hz, rounded edges"""
    poly = polygon(P)

    def f(p):
        return _cap2(poly(p[:, 0], p[:, 1]), np.abs(p[:, 2]) - F(hz), r)
    return SDF(f)


def disc_z(rad, hz, r=0.02, c=(0, 0, 0)):
    """a coin facing the player"""
    c = _v(c)

    def f(p):
        q = p - c
        return _cap2(np.hypot(q[:, 0], q[:, 1]) - F(rad), np.abs(q[:, 2]) - F(hz), r)
    return SDF(f)


def torus_z(R, r, c=(0, 0, 0)):
    c = _v(c)

    def f(p):
        q = p - c
        return np.hypot(np.hypot(q[:, 0], q[:, 1]) - F(R), q[:, 2]) - F(r)
    return SDF(f)


def half(axis, at, sign=1):
    """half space: keeps sign*(p[axis]-at) < 0"""
    i = 'xyz'.index(axis)
    return SDF(lambda p: F(sign) * (p[:, i] - F(at)))


def union(*s, k=0.0):
    s = [x for x in s]
    if not k:
        def f(p):
            d = s[0].f(p)
            for x in s[1:]:
                d = np.minimum(d, x.f(p))
            return d
        return SDF(f)
    out = s[0]
    for x in s[1:]:
        out = out.u(x, k)
    return out


# objects ----------------------------------------------------------------
MAIN, LIGHT, DARK, CREAM, INK, GLOW, MIRROR, LAMP_R, LAMP_Y, LAMP_G, BLUSH, SCREEN = range(12)


class Part:
    def __init__(self, sdf, role=MAIN, group=0, tris=900, res=112, nrm=None):
        self.sdf, self.role, self.group, self.tris, self.res = sdf, role, group, tris, res
        self.nrm = nrm or getattr(sdf, 'nrm', None)   # field to take normals from (painted patches)


class Thing:
    """parts + moving groups. groups: {id: dict(pivot, axis, kind, amp, speed, phase)}"""

    def __init__(self, name, parts, groups=None, wide=1.0, note=''):
        self.name, self.parts, self.groups, self.wide, self.note = name, parts, groups or {}, wide, note
