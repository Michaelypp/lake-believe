"""Every object in What the Lake Remembers, sculpted in code.

Each function returns a Thing. The look is "designer toy": chunky, rounded, one
main colour per object (picked at run time) plus lighter/darker shades and a few
cream, ink and glowing accents.
"""
import numpy as np

from sdf import (F, SDF, Part, Thing, bez, box, cap, cone, cyl, disc_z, ell, extrude, half, lathe, length, rcone, rot,
                 sphere, torus, torus_z, tube, union,
                 MAIN, LIGHT, DARK, CREAM, INK, GLOW, MIRROR, LAMP_R, LAMP_Y, LAMP_G, BLUSH, SCREEN)

SHADE = 12   # main colour that lights up at night
WATER = 13   # pale water / glass
EMIT = 14    # a pale, self-lit version of the main colour
SKIN = 16    # the rest of these are in family.py


def on(body, d, c=(0, 1, 0), far=3.0):
    """the point where a ray from far away towards c along -d meets the body"""
    d = np.asarray(d, float)
    d = d / np.linalg.norm(d)
    t = far
    for _ in range(60):
        p = np.asarray(c, float) + d * t
        h = float(body.f(np.array([p], F))[0])
        t -= h * .9
        if h < 1e-3:
            break
    return tuple(p)


def skin(body, region, lift=0.016):
    """a painted patch: the body's own surface, slightly lifted, inside a region"""
    return SDF(lambda p: np.maximum(np.maximum(body.f(p) - F(lift), region.f(p)), -body.f(p) - F(.03)), nrm=body)


def turn(parts, groups, deg):
    m = rot('y', deg)
    for p in parts:
        p.sdf = p.sdf.ry(deg)
        if p.nrm:
            p.nrm = p.nrm.ry(deg)
    for g in groups.values():
        g['pivot'] = [round(float(x), 4) for x in m @ np.array(g['pivot'], F)]
        g['axis'] = [round(float(x), 4) for x in m @ np.array(g['axis'], F)]
    return parts, groups


def eyes(x, y, z, r=0.05, flat=0.6, glint=True, tall=1.15, tris=260):
    """a pair of ink eyes with small cream glints"""
    out = [Part(ell(r, r * tall, r * flat, (x, y, z)).mx(), INK, tris=tris, res=60)]
    if glint:
        out.append(Part(sphere(r * 0.34, (x - r * 0.28, y + r * 0.42, z + r * flat * 0.72)) |
                        sphere(r * 0.34, (-x - r * 0.28, y + r * 0.42, z + r * flat * 0.72)), CREAM, tris=80, res=48))
    return out


def stadium(half_len, rad):
    """2D distance to a stadium outline in the xz plane (long side along x)"""
    def f(p):
        qx = np.maximum(np.abs(p[:, 0]) - F(half_len), 0)
        return np.hypot(qx, p[:, 2]) - F(rad)
    return f


# basics -----------------------------------------------------------------
def chair():
    seat = box(.52, .075, .5, .06, (0, .95, 0))
    legs = rcone((.40, .92, .38), (.47, .02, .46), .075, .055).mx()
    posts = tube(bez([(.40, .02, -.52), (.43, 1.0, -.38), (.43, 2.12, -.66)], 9), [.055, .075, .06], .015).mx()
    stretch = cap((.44, .42, -.44), (.445, .42, .42), .035).mx() | cap((-.44, .5, .425), (.44, .5, .425), .035)
    top = tube(bez([(-.44, 1.98, -.60), (0, 2.08, -.74), (.44, 1.98, -.60)], 9), [.09, .125, .09], .02).sc3(1, 1, .8)
    mid = tube(bez([(-.42, 1.45, -.47), (0, 1.5, -.58), (.42, 1.45, -.47)], 9), [.055, .075, .055], .015)
    slats = union(cap((.2, 1.02, -.46), (.2, 2.0, -.54), .035), cap((-.2, 1.02, -.46), (-.2, 2.0, -.54), .035),
                  cap((0, 1.02, -.47), (0, 2.02, -.56), .035))
    cushion = box(.47, .09, .44, .085, (0, 1.07, .02)).bump(lambda p: F(.02) * np.cos(p[:, 0] * 2.6) * np.cos(p[:, 2] * 2.8))
    parts = [Part(union(seat, legs, posts, stretch, k=.03), MAIN, tris=1500, res=130),
             Part(union(top, mid, slats, k=.02), MAIN, tris=1000, res=130),
             Part(cushion, LIGHT, tris=320, res=70),
             Part(sphere(.035, (0, 1.17, .02)), DARK, tris=60, res=24)]
    parts, g = turn(parts, {}, -28)
    return Thing('chair', parts, g, wide=.72)


def lamp():
    base = cyl(.44, .055, .045, (0, .055, 0)).u(ell(.3, .14, .3, (0, .1, 0)), .08)
    pole = cap((0, .1, 0), (0, 2.0, 0), .042) | sphere(.075, (0, .62, 0)) | sphere(.06, (0, 1.42, 0))
    shade = cone(.64, .36, .37, .02, (0, 1.82, 0)) - cone(.61, .33, .40, .01, (0, 1.80, 0))
    trim = torus(.63, .028, (0, 1.455, 0)) | torus(.35, .026, (0, 2.185, 0))
    bulb = sphere(.17, (0, 1.68, 0)) | cyl(.55, .012, .01, (0, 1.6, 0))
    chain = cap((.3, 1.5, .18), (.3, 1.12, .18), .012) | sphere(.05, (.3, 1.09, .18))
    finial = sphere(.06, (0, 2.27, 0)) | cap((0, 2.0, 0), (0, 2.25, 0), .025)
    return Thing('lamp', [Part(base.u(pole, .05), MAIN, tris=760, res=130), Part(shade, SHADE, tris=640, res=100),
                          Part(trim, DARK, tris=560, res=110), Part(bulb, GLOW, tris=220, res=60),
                          Part(chain, CREAM, 1, tris=120, res=70), Part(finial, DARK, tris=100, res=40)],
                 {1: dict(pivot=[.3, 1.5, .18], axis=[0, 0, 1], kind='sway', amp=9, speed=1.7)}, wide=.62)


def door():
    frame = union(box(.095, 1.2, .14, .035, (.72, 1.2, 0)).mx(), box(.86, .11, .17, .04, (0, 2.42, 0)),
                  box(.92, .055, .25, .035, (0, .055, 0)))
    crown = box(.94, .045, .21, .03, (0, 2.55, 0))
    leaf = box(.605, 1.12, .05, .025, (.605, 1.25, 0))
    panel = box(.42, .40, .045, .02, (.605, 1.78, .06)).mz() | box(.42, .44, .045, .02, (.605, .72, .06)).mz()
    raised = box(.31, .29, .035, .03, (.605, 1.78, .035)).mz() | box(.31, .33, .035, .03, (.605, .72, .035)).mz()
    leaf = leaf.cut(panel, .015)
    knob = (sphere(.075, (1.08, 1.24, .125)) | cap((1.08, 1.24, 0), (1.08, 1.24, .1), .03)).mz()
    op = lambda s: s.ry(-66).t(-.61, 0, .02)
    light = box(.62, 1.13, .03, .01, (0, 1.25, -.06))
    parts = [Part(frame, DARK, tris=640, res=120), Part(crown, MAIN, tris=120, res=70),
             Part(op(leaf | raised), MAIN, 1, tris=1100, res=150), Part(op(knob), CREAM, 1, tris=260, res=60),
             Part(light, GLOW, tris=40, res=100)]
    parts, g = turn(parts, {1: dict(pivot=[-.61, 0, .02], axis=[0, 1, 0], kind='sway', amp=9, speed=.55)}, 8)
    return Thing('door', parts, g, wide=.74)


def tub():
    prof = stadium(.52, .54)

    def outer(p, grow=0.0):
        s = prof(p) + F(.54)
        y = p[:, 1]
        # belly curves in towards the feet
        q = np.stack([s, (y - F(.98)) * F(.82)], 1)
        return np.sqrt((q * q).sum(1)) - F(.56 + grow)
    shell = SDF(lambda p: np.maximum(np.maximum(outer(p), -outer(p, -.07)), p[:, 1] - F(.98)))
    rim = SDF(lambda p: np.hypot(prof(p) - F(.02), p[:, 1] - F(.985)) - F(.062))
    foot = union(rcone((.5, .46, .32), (.62, .2, .42), .1, .07), sphere(.09, (.64, .09, .45)), k=.05).mx().mz()
    rng = np.random.RandomState(4)
    foam = []
    for i in range(26):
        x, z = rng.uniform(-.85, .8), rng.uniform(-.33, .33)
        foam.append(sphere(rng.uniform(.13, .24), (x, .95 + rng.uniform(-.02, .13) + .1 * (x < -.3), z)))
    foam = union(*foam, k=.05)
    duck = union(ell(.17, .12, .13, (.42, 1.18, .2)), sphere(.095, (.32, 1.34, .2)), rcone((.55, 1.2, .2), (.62, 1.3, .2), .05, .02), k=.05)
    beak = ell(.07, .025, .045, (.215, 1.32, .2))
    pipe = tube(bez([(1.02, .55, 0), (1.12, 1.25, 0), (1.12, 1.62, 0), (.85, 1.62, 0), (.8, 1.45, 0)], 14), .05)
    taps = cap((1.06, 1.12, -.16), (1.06, 1.12, .16), .03) | sphere(.06, (1.06, 1.12, .17)) | sphere(.06, (1.06, 1.12, -.17))
    parts = [Part(shell, MAIN, tris=1200, res=130), Part(rim, LIGHT, tris=700, res=120), Part(foot, DARK, tris=520, res=110),
             Part(foam, CREAM, tris=1100, res=120), Part(duck, LIGHT, 1, tris=360, res=70),
             Part(beak, DARK, 1, tris=60, res=30), Part(sphere(.018, (.27, 1.375, .28)), INK, 1, tris=30, res=20),
             Part(pipe | taps, DARK, tris=420, res=90)]
    parts, g = turn(parts, {1: dict(pivot=[.42, 1.1, .2], axis=[0, 0, 1], kind='sway', amp=8, speed=1.9)}, 12)
    return Thing('tub', parts, g, wide=.95)


def cactus():
    pot = cone(.34, .47, .3, .04, (0, .3, 0))
    rim = cyl(.53, .085, .045, (0, .62, 0))
    soil = cyl(.46, .02, .01, (0, .70, 0))

    def ribs(cx, r, n, amp):
        def h(p):
            a = np.arctan2(p[:, 0] - F(cx), p[:, 2])
            return F(amp) * np.cos(a * n)
        return h
    body = cap((0, .7, 0), (0, 1.92, 0), .285).bump(ribs(0, .285, 11, .022))
    a1 = tube(bez([(.2, 1.18, 0), (.72, 1.12, 0), (.70, 1.3, 0), (.68, 1.72, 0)], 12), .145)
    a2 = tube(bez([(-.2, .98, 0), (-.66, .94, 0), (-.64, 1.1, 0), (-.62, 1.42, 0)], 12), .13)
    petals = union(*[ell(.055, .035, .13, (0, 0, .12)).rx(-32).ry(i * 60).t(0, 2.2, 0) for i in range(6)], k=.02)
    p2 = union(*[ell(.04, .025, .09, (0, 0, .08)).rx(-32).ry(i * 72).t(.68, 1.88, 0) for i in range(5)], k=.015)
    dots = []
    for i in range(11):
        a = (i + .5) * 2 * np.pi / 11
        for y in (.95, 1.25, 1.55, 1.85):
            if np.cos(a) > -.35:
                dots.append(sphere(.021, (.305 * np.sin(a), y + (.12 if i % 2 else 0), .305 * np.cos(a))))
    parts = [Part(pot | rim, DARK, tris=420, res=90), Part(soil, INK, tris=60, res=60),
             Part(body.u(a1, .07).u(a2, .07), MAIN, tris=1900, res=130), Part(petals | p2, CREAM, tris=700, res=130),
             Part(sphere(.05, (0, 2.22, 0)) | sphere(.036, (.68, 1.9, 0)), GLOW, tris=90, res=70),
             Part(union(*dots), CREAM, tris=700, res=130)]
    return Thing('cactus', parts, {}, wide=.66)


def phone():
    prof = [(.74, .02), (.78, .2), (.10, .86), (-.40, .86), (-.62, .02)]
    body = extrude(prof, .68, .02).ry(-90).r(.06)
    skirt = box(.8, .06, .76, .05, (0, .06, .07))
    n = np.array([0, .696, .718])
    c = np.array([0, .56, .50])

    def dial(s, up):
        o = c + n * up
        return s.rx(-44).t(*o)
    plate = dial(disc_z(.40, .035, .02), .05)
    hub = dial(disc_z(.15, .03, .02), .10)
    holes = union(*[disc_z(.060, .02, .008, (.275 * np.sin(a), .275 * np.cos(a), 0)) for a in np.radians(np.arange(10) * 31 - 120)])
    stop = dial(cap((.33, -.2, 0), (.25, -.15, .05), .025), .09)
    hook = union(box(.07, .12, .1, .04, (.34, .98, -.16)).mx(), k=0)
    handle = tube(bez([(-.72, 1.13, -.16), (-.55, 1.42, -.16), (.55, 1.42, -.16), (.72, 1.13, -.16)], 14), [.12, .095, .095, .12])
    cup = cyl(.215, .10, .06).rz(-14).t(.76, 1.06, -.16).mx()
    ts = np.linspace(0, 1, 90)
    path = bez([(-.86, .98, -.12), (-1.25, .55, 0), (-1.05, .02, .15), (-.62, .12, .1)], 90)
    coil = np.stack([path[:, 0] + .055 * np.cos(ts * 2 * np.pi * 13), path[:, 1] + .035 * np.sin(ts * 2 * np.pi * 13),
                     path[:, 2] + .055 * np.sin(ts * 2 * np.pi * 13)], 1)
    parts = [Part(body.u(skirt, .05), MAIN, tris=1300, res=120), Part(plate, CREAM, tris=420, res=110), Part(hub, MAIN, tris=220, res=60),
             Part(dial(holes, .088), INK, tris=1100, res=190), Part(stop, DARK, tris=60, res=30), Part(hook, DARK, tris=220, res=70),
             Part(handle.u(cup, .08), MAIN, 1, tris=1000, res=120), Part(tube(coil, .02), DARK, tris=1500, res=170)]
    parts, g = turn(parts, {1: dict(pivot=[0, 1.1, -.16], axis=[0, 0, 1], kind='ring', amp=5, speed=38)}, 16)
    return Thing('phone', parts, g, wide=.92)


# living things ----------------------------------------------------------
def whale():
    sp = [(-.92, .62, 0), (-.5, .66, 0), (0, .68, 0), (.45, .70, 0), (.82, .84, 0), (1.06, 1.08, 0), (1.16, 1.3, 0)]
    rr = [.42, .56, .56, .42, .24, .13, .085]
    body = tube(sp, rr, .05)
    jaw = ell(.5, .3, .44, (-.86, .48, 0))
    body = body.u(jaw, .2)
    fluke = union(ell(.30, .045, .16, (.30, 0, .02)).rz(12).ry(-24), k=0)
    flukes = (ell(.17, .05, .34, (.08, 0, .28)).ry(24).mz()).rz(38).t(1.2, 1.36, 0)
    dorsal = ell(.16, .11, .035, (.42, 1.12, 0)).rz(0)
    allb = body.u(flukes, .07).u(dorsal, .06)
    # pale belly with throat grooves
    line = SDF(lambda p: (p[:, 1] - F(.50) - F(.10) * np.tanh((p[:, 0] + F(.55)) * 2.2) * F(-1)) * F(.9))
    grooves = SDF(lambda p: body.f(p) - F(.024) + F(.010) * (1 + np.cos(p[:, 2] * F(38))) * np.clip((F(.35) - p[:, 0]) * 3, 0, 1))
    belly = SDF(lambda p: np.maximum(np.maximum(grooves.f(p), -body.f(p) - F(.03)), np.maximum(line.f(p), p[:, 0] - F(.72) + p[:, 1] * F(.5))), nrm=grooves)
    fin = ell(.30, .05, .15, (.22, 0, .04)).ry(-40).rx(28).t(-.42, .42, .44)
    fin2 = ell(.30, .05, .15, (.22, 0, -.04)).ry(40).rx(-28).t(-.42, .42, -.44)
    e = sphere(.066, (-1.02, .67, .392)) | sphere(.066, (-1.02, .67, -.392))
    lid = sphere(.105, (-1.02, .68, .325)) | sphere(.105, (-1.02, .68, -.325))
    hole = ell(.07, .03, .05, (-.55, 1.225, 0))
    parts = [Part(allb, MAIN, tris=2300, res=150), Part(belly, LIGHT, tris=2200, res=170),
             Part(fin, DARK, 1, tris=260, res=60), Part(fin2, DARK, 2, tris=200, res=60), Part(lid, DARK, tris=140, res=60),
             Part(e, INK, tris=120, res=60), Part(sphere(.022, (-1.05, .70, .445)), CREAM, tris=40, res=16),
             Part(hole, DARK, tris=60, res=30)]
    g = {1: dict(pivot=[-.42, .42, .44], axis=[1, 0, 0], kind='flap', amp=16, speed=1.6),
         2: dict(pivot=[-.42, .42, -.44], axis=[1, 0, 0], kind='flap', amp=-16, speed=1.6)}
    parts, g = turn(parts, g, 16)
    return Thing('whale', parts, g, wide=1.12)


def cat():
    body = union(rcone((0, .46, -.06), (0, 1.04, .02), .46, .30), ell(.27, .30, .38, (.31, .29, .08)).mx(), k=.12)
    legs = rcone((.14, .8, .24), (.145, .1, .36), .125, .105).mx()
    body = body.u(legs, .07)
    head = ell(.43, .36, .36, (0, 1.46, .10)).u(ell(.19, .13, .13, (.13, 1.345, .36)).mx(), .08)
    ears = extrude([(-.17, -.05), (.17, -.05), (.05, .32), (-.02, .32)], .045, .03).r(.02).rx(-6).rz(-16).t(.25, 1.74, .08).mx()
    inner = extrude([(-.10, 0), (.10, 0), (.03, .22), (0, .22)], .03, .015).rx(-6).rz(-16).t(.255, 1.75, .125).mx()
    paws = ell(.13, .085, .16, (.145, .08, .43)).mx()
    chest = skin(body, sphere(.26, (0, .92, .38)))
    tail = tube(bez([(.25, .14, -.38), (.9, .02, -.42), (1.05, .4, -.1), (.86, .72, -.05), (.98, 1.0, -.05)], 14), [.10, .115, .10, .085])
    tip = tube(bez([(.86, .74, -.055), (.9, .86, -.05), (.98, 1.0, -.05)], 5), [.10, .098])
    nose = ell(.042, .03, .03, (0, 1.395, .485))
    mouth = tube(bez([(.0, 1.36, .485), (.03, 1.31, .49), (.10, 1.31, .478), (.12, 1.345, .465)], 7), .011).mx()
    wh = union(cap((.24, 1.36, .43), (.58, 1.41, .36), .007), cap((.24, 1.325, .43), (.58, 1.31, .36), .007)).mx()
    collar = torus(.285, .04, (0, 1.135, .045)).rx(8)
    bell = sphere(.07, (0, 1.05, .36))
    parts = [Part(body, MAIN, tris=1500, res=120), Part(head.u(ears, .04), MAIN, tris=1200, res=120), Part(inner, BLUSH, tris=140, res=70),
             Part(paws, CREAM, tris=240, res=60), Part(chest, CREAM, tris=420, res=70), Part(tail, MAIN, 1, tris=560, res=100),
             Part(tip, CREAM, 1, tris=200, res=50), Part(nose, BLUSH, tris=60, res=24), Part(mouth, INK, tris=220, res=70),
             Part(wh, CREAM, tris=120, res=130), Part(collar, DARK, tris=280, res=80), Part(bell, GLOW, tris=100, res=30)]
    parts += eyes(.175, 1.50, .42, .06, .55, tall=1.3)
    return Thing('cat', parts, {1: dict(pivot=[.25, .14, -.38], axis=[0, 0, 1], kind='sway', amp=11, speed=1.5)}, wide=.82)


def elephant():
    body = union(ell(.60, .58, .80, (0, 1.12, -.25)), ell(.5, .5, .5, (0, 1.2, .2)), k=.15)
    legs = union(rcone((.33, .8, .28), (.34, .12, .30), .23, .20).mx(), rcone((.33, .8, -.70), (.34, .12, -.70), .23, .20).mx(), k=0)
    body = body.u(legs, .09)
    head = union(ell(.42, .44, .42, (0, 1.62, .68)), ell(.25, .22, .2, (.17, 1.85, .62)).mx(), k=.12)
    trunk = tube(bez([(0, 1.58, .98), (0, 1.15, 1.35), (0, .72, 1.2), (0, .42, 1.45), (0, .62, 1.72), (0, .86, 1.70)], 16), [.20, .165, .125, .10, .085], .02)
    trunk = trunk.bump(lambda p: F(.007) * np.cos(p[:, 1] * F(42)))
    head = head.u(trunk, .09).u(body, .10)
    earL = ell(.42, .47, .06, (.40, -.04, 0)).ry(28).t(.32, 1.72, .56)
    earR = ell(.42, .47, .06, (-.40, -.04, 0)).ry(-28).t(-.32, 1.72, .56)
    inL = ell(.32, .37, .05, (.42, -.05, .03)).ry(28).t(.32, 1.72, .56)
    inR = ell(.32, .37, .05, (-.42, -.05, .03)).ry(-28).t(-.32, 1.72, .56)
    tusk = tube(bez([(.19, 1.38, .95), (.25, 1.2, 1.16), (.24, 1.25, 1.36)], 7), [.07, .06, .025]).mx()
    nails = union(*[ell(.055, .05, .03, (.34 + dx, .07, z + .19)) for dx in (-.11, 0, .11) for z in (.30,)], k=0).mx()
    tail = tube(bez([(0, 1.3, -1.0), (0, 1.1, -1.25), (0, .75, -1.15)], 6), [.04, .03]) | ell(.05, .09, .05, (0, .70, -1.14))
    parts = [Part(head, MAIN, tris=3000, res=150), Part(earL, MAIN, 1, tris=460, res=70), Part(earR, MAIN, 2, tris=460, res=70),
             Part(inL, LIGHT, 1, tris=260, res=60), Part(inR, LIGHT, 2, tris=260, res=60), Part(tusk, CREAM, tris=240, res=70),
             Part(nails, CREAM, tris=300, res=80), Part(tail, DARK, tris=160, res=60)]
    parts += eyes(.30, 1.68, .985, .048, .7)
    g = {1: dict(pivot=[.32, 1.72, .56], axis=[0, 1, 0], kind='flap', amp=15, speed=1.3),
         2: dict(pivot=[-.32, 1.72, .56], axis=[0, 1, 0], kind='flap', amp=-15, speed=1.3)}
    parts, g = turn(parts, g, -34)
    return Thing('elephant', parts, g, wide=1.12)


def goldfish():
    ball = sphere(.74, (0, .76, 0))
    bowl = (ball & half('y', 1.24)).inter(half('y', .06, -1), .03)
    water = skin(ball, half('y', .92), .0)
    glass = skin(ball, half('y', .92, -1) & half('y', 1.24), -.004)
    rim = torus(.565, .055, (0, 1.24, 0))
    top = cyl(.55, .015, .01, (0, 1.215, 0))
    foot = cyl(.42, .05, .04, (0, .05, 0))

    def fish(s):
        return s.rz(-40).t(-.10, 1.66, 0)
    body = ell(.36, .28, .20, (0, 0, 0)).u(ell(.16, .12, .12, (-.27, -.02, 0)), .08)
    tail = union(ell(.25, .10, .04, (.50, .03, 0)).rz(26), ell(.25, .10, .04, (.50, -.03, 0)).rz(-26), k=.06).rx(14)
    dors = ell(.17, .12, .03, (.06, .28, 0))
    fl = ell(.13, .07, .03, (.06, -.08, .20)).rx(24)
    eye = sphere(.088, (-.20, .07, .15)) | sphere(.088, (-.20, .07, -.15))
    pup = sphere(.05, (-.215, .075, .205)) | sphere(.05, (-.215, .075, -.205))
    lips = torus(.045, .022).rz(90).t(-.42, -.035, 0)
    drops = sphere(.05, (.38, 1.5, .1)) | sphere(.036, (-.42, 1.44, .15)) | sphere(.03, (.48, 1.72, 0))
    parts = [Part(water.u(foot, .02), MAIN, tris=620, res=90), Part(glass, LIGHT, tris=300, res=80), Part(rim, MAIN, tris=460, res=90),
             Part(top, LIGHT, tris=60, res=50), Part(fish(body.u(dors, .05)), MAIN, 1, tris=700, res=90),
             Part(fish(tail), LIGHT, 1, tris=360, res=70), Part(fish(fl), LIGHT, 1, tris=90, res=40),
             Part(fish(eye), CREAM, 1, tris=220, res=50), Part(fish(pup), INK, 1, tris=140, res=50), Part(fish(lips), DARK, 1, tris=140, res=36),
             Part(drops, WATER, 1, tris=140, res=80)]
    return Thing('goldfish', parts, {1: dict(pivot=[0, 1.3, 0], axis=[0, 0, 1], kind='hop', amp=9, speed=2.1)}, wide=.74)


def rabbit():
    body = union(ell(.45, .54, .46, (0, .56, -.05)), ell(.26, .30, .34, (.27, .32, .08)).mx(), k=.12)
    head = union(ell(.36, .33, .33, (0, 1.28, .10)), ell(.15, .10, .10, (.09, 1.18, .37)).mx(), k=.07)
    ear1 = tube(bez([(.13, 1.5, .04), (.20, 1.85, 0), (.17, 2.28, -.04)], 8), [.10, .125, .06]).sc3(1, 1, 1)
    ear2 = tube(bez([(-.13, 1.5, .04), (-.24, 2.0, .0), (-.38, 2.16, .06), (-.60, 1.88, .10)], 10), [.10, .125, .12, .055])
    in1 = tube(bez([(.135, 1.6, .10), (.195, 1.87, .075), (.17, 2.16, .02)], 7), [.04, .07, .03])
    in2 = tube(bez([(-.14, 1.6, .10), (-.22, 1.9, .10), (-.30, 2.03, .10)], 7), [.04, .066, .05])
    feet = ell(.15, .10, .28, (.25, .10, .34)).mx()
    paws = ell(.095, .13, .10, (.14, .66, .40)).rx(-20).mx()
    tail = sphere(.17, (0, .38, -.52)).bump(lambda p: F(.012) * np.sin(p[:, 0] * 30) * np.sin(p[:, 1] * 30) * np.sin(p[:, 2] * 30))
    belly = skin(body, ell(.27, .34, .5, (0, .60, .45)))
    nose = ell(.04, .028, .03, (0, 1.235, .465))
    teeth = box(.032, .042, .015, .012, (0, 1.10, .44))
    parts = [Part(body, MAIN, tris=1000, res=100), Part(head, MAIN, tris=760, res=90), Part(ear1, MAIN, 1, tris=300, res=70),
             Part(ear2, MAIN, 2, tris=360, res=70), Part(in1, BLUSH, 1, tris=140, res=50), Part(in2, BLUSH, 2, tris=140, res=50),
             Part(feet, LIGHT, tris=300, res=70), Part(paws, LIGHT, tris=220, res=60), Part(tail, CREAM, tris=200, res=40),
             Part(belly, CREAM, tris=460, res=70), Part(nose, BLUSH, tris=60, res=24), Part(teeth, CREAM, tris=40, res=24)]
    parts += eyes(.165, 1.335, .395, .055, .55, tall=1.25)
    return Thing('rabbit', parts, {1: dict(pivot=[.13, 1.5, .04], axis=[0, 0, 1], kind='twitch', amp=9, speed=1.1),
                                   2: dict(pivot=[-.13, 1.5, .04], axis=[0, 0, 1], kind='twitch', amp=-7, speed=1.4)}, wide=.66)


def egg():
    e = union(sphere(.60, (0, .86, 0)), ell(.46, .56, .46, (0, 1.22, 0)), k=.35)
    rng = np.random.RandomState(9)
    sp = []
    for i in range(15):
        a, el = i * 2.4, -.35 + 1.55 * ((i * .618) % 1)
        sp.append(sphere(rng.uniform(.08, .17), on(e, (np.sin(a) * np.cos(el), np.sin(el), np.cos(a) * np.cos(el)))))
    spots = skin(e, union(*sp), .016)
    nest = []
    for i in range(34):
        a = i * 2.39996
        lv = i / 34
        y, r1 = .05 + .30 * lv, .56 + .17 * lv + .03 * np.sin(i * 5.1)
        tilt, ln = .16 * np.sin(i * 2.7), .62 + .22 * np.sin(i * 1.9)
        pts = [(r1 * np.sin(a + d), y + tilt * d * .8, r1 * np.cos(a + d)) for d in np.linspace(-ln, ln, 7)]
        pts[0] = tuple(np.array(pts[0]) * [1.10, 1, 1.10] + [0, .03, 0])
        nest.append(tube(pts, .036 + .010 * (i % 3)))
    pale = union(*nest[3::6])
    nest = union(union(*[x for i, x in enumerate(nest) if i % 6 != 3]), torus(.52, .13, (0, .14, 0)))
    return Thing('egg', [Part(e, MAIN, 1, tris=900, res=90), Part(spots, LIGHT, 1, tris=1300, res=130), Part(nest, DARK, tris=2300, res=170), Part(pale, LIGHT, tris=700, res=150)],
                 {1: dict(pivot=[0, .2, 0], axis=[0, 0, 1], kind='twitch', amp=5, speed=1.6)}, wide=.68)


def chameleon():
    body = union(ell(.52, .30, .22, (.05, 1.30, 0)), ell(.3, .24, .2, (-.32, 1.32, 0)), k=.1)
    head = union(rcone((-.52, 1.36, 0), (-.96, 1.26, 0), .22, .10), ell(.24, .22, .075, (-.46, 1.58, 0)).rz(18), k=.08)
    th = np.linspace(0, 2 * np.pi * 1.55, 40)
    rr = .30 * (1 - th / th[-1]) ** .8 + .05
    cx, cy = .86, .93
    spiral = np.stack([cx + rr * np.sin(th), cy + rr * np.cos(th), 0 * th], 1)
    pts = np.concatenate([bez([(.40, 1.30, 0), (.62, 1.36, 0), (cx - .12, cy + .355, 0), (cx, cy + .35, 0)], 8)[:-1], spiral])
    tail = tube(pts, [.15, .115, .10, .085, .07, .055, .045])
    legs = union(*[tube(bez([(x, 1.14, s * .13), (x + dx, 1.0, s * .27), (x + dx * .4, .86, s * .12)], 6), [.085, .06, .06])
                   for x, dx in ((-.28, -.10), (.28, .12)) for s in (1, -1)])
    ridge = union(*[ell(.045, .07, .03, (-.22 + i * .115, 1.585 - .012 * (i - 2) ** 2, 0)) for i in range(6)])
    allb = body.u(head, .09).u(tail, .06).u(legs, .05).u(ridge, .03)
    eye = sphere(.135, (-.62, 1.42, .155)) | sphere(.135, (-.62, 1.42, -.155))
    pup = sphere(.052, (-.65, 1.43, .28)) | sphere(.052, (-.65, 1.43, -.28))
    mouth = tube(bez([(-1.03, 1.235, .03), (-.85, 1.20, .16), (-.60, 1.20, .215)], 8), .011)
    branch = tube(bez([(-1.05, .70, .02), (-.4, .86, 0), (.35, .66, 0), (1.12, .74, 0)], 12), [.05, .075, .08, .05])
    post = tube(bez([(.06, 0, 0), (-.08, .3, 0), (.06, .55, 0), (0, .76, 0)], 9), [.12, .09, .08])
    leaf = ell(.17, .05, .09, (1.2, .84, 0)).rz(24) | ell(.13, .04, .07, (-1.08, .82, .03)).rz(-38)
    parts = [Part(allb, MAIN, tris=2700, res=160), Part(eye, LIGHT, tris=260, res=70), Part(pup, INK, tris=120, res=70),
             Part(mouth, INK, tris=100, res=60), Part(branch.u(post, .05), DARK, tris=760, res=130), Part(leaf, LIGHT, tris=160, res=100)]
    return Thing('chameleon', parts, {}, wide=1.02)


def octopus():
    head = union(ell(.56, .60, .52, (0, 1.42, -.04)), ell(.44, .34, .42, (0, .88, .02)), k=.18)
    arms = []
    for i in range(8):
        a = (i + .5) * 45
        curl = 1 if i % 2 else -1
        pts = bez([(0, .72, .20), (0, .30, .55), (0, -.06, .88), (.10 * curl, .02, 1.28), (.34 * curl, .34, 1.30), (.36 * curl, .52, 1.08)], 13)
        arms.append(tube(pts, [.21, .175, .13, .095, .055]).ry(a))
    skirt = head
    for s in arms:
        skirt = skirt.u(s, .07)
    eye = ell(.15, .165, .10, (.215, 1.14, .425)).mx()
    pup = ell(.075, .095, .04, (.20, 1.13, .515)).mx()
    gl = sphere(.026, (.175, 1.175, .55)) | sphere(.026, (-.225, 1.175, .55))
    spots = skin(head, union(sphere(.12, (.25, 1.88, .22)), sphere(.085, (.42, 1.68, .22)), sphere(.09, (-.30, 1.86, .2)), sphere(.06, (-.08, 1.98, .28)), sphere(.075, (-.46, 1.64, .2))), .016)
    mouth = torus_z(.045, .017, (0, .955, .46))
    parts = [Part(skirt, MAIN, tris=3600, res=150), Part(eye, CREAM, tris=300, res=70), Part(pup, INK, tris=200, res=70),
             Part(gl, CREAM, tris=60, res=60), Part(spots, LIGHT, tris=560, res=110), Part(mouth, INK, tris=120, res=30)]
    return Thing('octopus', parts, {}, wide=1.12)


def spider():
    ab = ell(.50, .47, .54, (0, 1.24, -.34))
    hd = ell(.32, .28, .29, (0, 1.12, .26))
    legs = []
    for z0, x1, z1, kn in ((.26, .46, .86, 1.50), (.12, 1.02, .52, 1.86), (-.04, 1.22, -.30, 2.02), (-.16, .74, -.98, 1.86)):
        legs.append(tube(bez([(.16, 1.10, z0), (.16 + x1 * .42, kn + .42, z0 + (z1 - z0) * .45), (x1 * .98, kn + .05, z1 * .86), (x1 * 1.0, .62, z1), (x1 * 1.10, .0, z1 * 1.12)], 14), [.078, .064, .05, .032]))
    legs = union(*legs).mx()
    stripes = skin(ab, SDF(lambda p: np.abs(np.abs(p[:, 2] + F(.36)) - F(.20)) - F(.055)), .016)
    eye = sphere(.115, (.115, 1.20, .485)).mx()
    pup = sphere(.062, (.108, 1.20, .575)).mx()
    small = sphere(.038, (.245, 1.27, .43)).mx()
    fang = rcone((.055, .97, .485), (.05, .885, .50), .03, .010).mx()
    parts = [Part(ab.u(hd, .10), MAIN, tris=1100, res=110), Part(legs, MAIN, tris=2200, res=170), Part(stripes, LIGHT, tris=700, res=100),
             Part(eye, CREAM, tris=220, res=50), Part(pup, INK, tris=140, res=50), Part(small, INK, tris=80, res=50), Part(fang, CREAM, tris=80, res=40)]
    return Thing('spider', parts, {}, wide=1.18)


def ghost():
    dome = union(sphere(.56, (0, 1.62, 0)), cone(.80, .55, .62, .05, (0, 1.02, 0)), k=.14)
    dome = dome.bump(lambda p: F(.055) * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 7) * np.clip((F(1.4) - p[:, 1]) * 1.1, 0, 1))
    wave = SDF(lambda p: (F(.46) + F(.075) * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 7 + .4) - p[:, 1]) * F(.8))
    sheet = (dome.inter(wave, .05)).cut(cone(.72, .42, .62, .05, (0, .94, 0)), .03)
    arms = union(rcone((.42, 1.28, .20), (.72, 1.36, .48), .15, .10).mx(), k=0)
    body = sheet.u(arms, .09)
    mouth = ell(.075, .10, .05, (0, 1.34, .565))
    blush = ell(.085, .05, .03, (.32, 1.46, .455)).ry(0).mx()
    parts = [Part(body, LIGHT, tris=2000, res=130), Part(ell(.075, .13, .05, (.185, 1.66, .515)).mx(), INK, tris=200, res=60),
             Part(mouth, INK, tris=100, res=30), Part(blush, MAIN, tris=120, res=60),
             Part(sphere(.026, (.165, 1.715, .558)) | sphere(.026, (-.205, 1.715, .558)), CREAM, tris=60, res=50)]
    return Thing('ghost', parts, {}, wide=.84)


def owl():
    body = union(ell(.56, .66, .50, (0, .98, -.02)), ell(.42, .4, .42, (0, .72, .02)), k=.12)
    belly = skin(body, ell(.34, .44, .5, (0, .94, .42)), .012)
    scal = []
    for j, y in enumerate((1.20, 1.03, .86, .69)):
        for i in range(-2, 3):
            x = (i + .5 * (j % 2)) * .145
            if abs(x) < .30:
                scal.append(torus_z(.05, .013, (x, y, .47)).cut(half('y', y - .001, -1), .003))
    scal = union(*scal)
    wing = ell(.13, .46, .30, (.52, .98, -.04)).rz(6).mx()
    head = union(ell(.54, .42, .46, (0, 1.70, 0)), rcone((.32, 1.98, .02), (.46, 2.24, 0), .13, .03).mx(), k=.08)
    disk = ell(.25, .25, .10, (.215, 1.73, .385)).ry(14).mx()
    pup = ell(.135, .145, .05, (.215, 1.73, .475)).ry(12).mx()
    gl = sphere(.04, (.17, 1.79, .52)) | sphere(.04, (-.26, 1.79, .515))
    beak = rcone((0, 1.63, .47), (0, 1.50, .53), .075, .02)
    feet = union(*[ell(.045, .04, .10, (.17 + d, .33, .30)) for d in (-.08, 0, .08)]).mx()
    stump = cyl(.42, .15, .04, (0, .15, 0)).bump(lambda p: F(.018) * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 13))
    top = cyl(.37, .02, .01, (0, .30, 0))
    parts = [Part(body, MAIN, tris=760, res=90), Part(belly, LIGHT, tris=520, res=80), Part(wing, DARK, tris=420, res=80), Part(head, MAIN, 1, tris=900, res=100),
             Part(disk, CREAM, 1, tris=320, res=70), Part(pup, INK, 1, tris=240, res=70), Part(gl, CREAM, 1, tris=70, res=50), Part(beak, GLOW, 1, tris=90, res=30),
             Part(feet, GLOW, tris=300, res=70), Part(stump, DARK, tris=500, res=80), Part(top, LIGHT, tris=60, res=50)]
    return Thing('owl', parts, {1: dict(pivot=[0, 1.5, 0], axis=[0, 1, 0], kind='look', amp=70, speed=.55)}, wide=.72)


def flamingo():
    body = union(ell(.46, .29, .27, (.10, 1.24, 0)), rcone((.42, 1.26, 0), (.80, 1.16, 0), .16, .04), k=.12)
    neck = tube(bez([(-.24, 1.30, 0), (-.78, 1.18, 0), (-.86, 1.72, 0), (-.42, 1.80, 0), (-.30, 2.02, 0), (-.34, 2.32, 0), (-.56, 2.36, 0)], 20), [.16, .115, .095, .085, .085, .09])
    head = ell(.155, .125, .115, (-.58, 2.35, 0))
    bod = body.u(neck, .07).u(head, .05)
    beak = tube(bez([(-.68, 2.33, 0), (-.86, 2.34, 0), (-.90, 2.16, 0)], 8), [.07, .065, .045])
    btip = tube(bez([(-.865, 2.27, 0), (-.89, 2.20, 0), (-.885, 2.12, 0)], 5), [.062, .05, .02])
    wing = ell(.36, .18, .06, (.20, 1.29, .24)).rz(-6) | ell(.36, .18, .06, (.20, 1.29, -.24)).rz(-6)
    leg = cap((.06, 1.05, .05), (.06, .02, .05), .032) | sphere(.05, (.06, .56, .05)) | ell(.13, .025, .09, (.0, .025, .05))
    leg2 = tube([(.14, 1.05, -.05), (.40, .70, -.03), (.10, .62, .0)], .030) | sphere(.05, (.40, .70, -.03)) | ell(.10, .028, .06).rz(24).t(.04, .585, 0)
    parts = [Part(bod, MAIN, tris=1700, res=150), Part(beak, CREAM, tris=180, res=50), Part(btip, INK, tris=120, res=36), Part(wing, LIGHT, tris=360, res=80),
             Part(leg | leg2, DARK, tris=760, res=140), Part(sphere(.03, (-.61, 2.385, .098)) | sphere(.03, (-.61, 2.385, -.098)), INK, tris=80, res=40)]
    parts, g = turn(parts, {}, 10)
    return Thing('flamingo', parts, g, wide=.72)


def dino():
    body = union(ell(.46, .56, .46, (0, .86, -.05)), ell(.36, .36, .36, (0, 1.22, .08)), k=.15)
    tail = tube(bez([(0, .70, -.3), (0, .45, -.85), (0, .28, -1.2), (.12, .42, -1.45)], 9), [.33, .22, .11, .04])
    legs = union(ell(.21, .28, .27, (.30, .42, .02)), ell(.17, .10, .25, (.31, .10, .16)), k=.09).mx()
    arms = tube(bez([(.32, 1.12, .28), (.46, 1.0, .42), (.36, .98, .56)], 6), [.08, .065, .06]).mx()
    head = union(ell(.40, .36, .38, (0, 1.70, .14)), ell(.30, .22, .28, (0, 1.58, .46)), k=.12)
    allb = body.u(tail, .12).u(legs, .08).u(arms, .05).u(head, .10)
    belly = skin(body.u(tail, .12), ell(.30, .48, .5, (0, .82, .48)), .012)
    spikes = union(*[rcone((0, y, z), (0, y + dy, z + dz), .085, .02) for y, z, dy, dz in
                     ((1.98, -.16, .13, -.12), (1.72, -.28, .06, -.17), (1.36, -.34, .05, -.17), (1.02, -.47, .08, -.16), (.80, -.70, .13, -.10), (.60, -.94, .13, -.06))])
    zig = SDF(lambda p: (F(1.86) + F(.055) * np.abs(((np.arctan2(p[:, 0], p[:, 2]) * F(9 / np.pi)) % 2) - 1) * 2 - p[:, 1]) * F(.7))
    shell = (ell(.43, .40, .41, (0, 1.76, .10)).shell(.022)) & zig
    shell = shell.rz(-9).t(-.28, .02, 0)
    mouth = tube(bez([(-.20, 1.52, .655), (0, 1.44, .77), (.20, 1.52, .655)], 9), .012)
    nost = sphere(.02, (.07, 1.68, .715)).mx()
    parts = [Part(allb, MAIN, tris=2500, res=140), Part(belly, CREAM, tris=560, res=80), Part(spikes, LIGHT, tris=560, res=120), Part(shell, CREAM, 1, tris=520, res=90),
             Part(mouth, INK, tris=110, res=50), Part(nost, INK, tris=50, res=40), Part(ell(.05, .03, .02, (.245, 1.575, .585)).mx(), BLUSH, tris=90, res=50)]
    parts += eyes(.225, 1.74, .475, .072, .62, tall=1.3)
    parts, g = turn(parts, {1: dict(pivot=[-.05, 1.9, .1], axis=[0, 0, 1], kind='sway', amp=4, speed=2.4)}, -24)
    return Thing('dino', parts, g, wide=.84)


# made things ------------------------------------------------------------
def clock():
    body = disc_z(.74, .24, .09, (0, 1.02, 0))
    rim = torus_z(.68, .07, (0, 1.02, .22))
    face = disc_z(.64, .02, .01, (0, 1.02, .245))
    ticks = union(*[box(.018 + .012 * (i % 3 == 0), .055, .012, .008).t(0, .52, 0).rz(-30 * i).t(0, 1.02, .27) for i in range(12)])
    bell = (sphere(.30) & half('y', .02, -1)).cut(sphere(.25, (0, -.03, 0)), .02).rz(-33).t(.45, 1.68, 0).mx()
    knob = sphere(.05).t(.62, 1.97, 0).mx() | cap((.36, 1.55, 0), (.5, 1.76, 0), .035).mx()
    legs = rcone((.42, .50, 0), (.62, .06, 0), .085, .06).mx() | sphere(.075, (.63, .07, 0)).mx()
    handle = torus_z(.22, .035, (0, 2.02, 0)).cut(half('y', 2.0), .01)
    hammer = cap((0, 1.75, 0), (0, 2.0, 0), .025) | ell(.10, .06, .06, (0, 2.0, 0))
    hour = (box(.03, .17, .012, .01, (0, .14, 0)) | sphere(.02)).rz(-50).t(0, 1.02, .295)
    minute = box(.022, .25, .012, .01, (0, .22, 0)).rz(62).t(0, 1.02, .315)
    parts = [Part(body, MAIN, tris=640, res=100), Part(rim, DARK, tris=640, res=100), Part(face, CREAM, tris=160, res=80), Part(ticks, INK, tris=560, res=130),
             Part(bell, LIGHT, 3, tris=800, res=130), Part(knob, DARK, 3, tris=240, res=100), Part(legs, DARK, tris=300, res=90), Part(handle, DARK, tris=200, res=60),
             Part(hammer, INK, 3, tris=160, res=50), Part(hour, INK, 1, tris=80, res=50), Part(minute, INK, 2, tris=60, res=60), Part(sphere(.045, (0, 1.02, .32)), MAIN, tris=60, res=24)]
    g = {1: dict(pivot=[0, 1.02, .3], axis=[0, 0, -1], kind='spin', amp=0, speed=.35), 2: dict(pivot=[0, 1.02, .3], axis=[0, 0, -1], kind='tick', amp=6, speed=1),
         3: dict(pivot=[0, 1.7, 0], axis=[0, 0, 1], kind='ring', amp=3, speed=40)}
    parts, g = turn(parts, g, -10)
    return Thing('clock', parts, g, wide=.78)


def candle():
    dish = lathe([(0, 0), (.44, 0), (.70, .16), (.72, .22), (.66, .22), (.46, .09), (0, .09)], .015)
    ring = torus_z(.15, .04, (.82, .20, 0))
    wax = cyl(.36, .60, .07, (0, .70, 0))
    top = SDF(lambda p: p[:, 1] - F(1.30) + F(.05) * np.sin(p[:, 0] * 9 + 1) - F(.03) * np.cos(p[:, 2] * 8))
    wax = wax.cut(ell(.25, .10, .25, (0, 1.31, 0)), .05)
    rng = np.random.RandomState(3)
    drips = []
    for i, (a, ln) in enumerate(((.2, .55), (1.0, .30), (1.7, .72), (2.6, .40), (3.5, .6), (4.4, .28), (5.2, .66), (5.8, .36))):
        x, z = .36 * np.sin(a), .36 * np.cos(a)
        drips.append(rcone((x, 1.24, z), (x * 1.03, 1.24 - ln, z * 1.03), .062, .078))
    collar = torus(.32, .085, (0, 1.25, 0))
    pool = ell(.52, .07, .50, (0, .13, 0))
    wick = tube(bez([(0, 1.22, 0), (0, 1.40, 0), (.03, 1.48, 0)], 5), .022)
    flame = union(rcone((0, 1.62, 0), (0, 1.98, 0), .145, .015), sphere(.12, (0, 1.57, 0)), k=.08)
    parts = [Part(dish | ring, DARK, tris=800, res=120), Part(union(wax, *drips, collar, k=.045).u(pool, .08), MAIN, tris=1500, res=120),
             Part(wick, INK, tris=70, res=30), Part(flame, GLOW, 1, tris=240, res=50)]
    return Thing('candle', parts, {1: dict(pivot=[0, 1.45, 0], axis=[0, 0, 1], kind='flame', amp=8, speed=5)}, wide=.66)


def snowman():
    wob = lambda p: F(.012) * np.sin(p[:, 0] * 7 + 1) * np.sin(p[:, 1] * 6) * np.sin(p[:, 2] * 7)
    body = union(sphere(.60, (0, .52, 0)), sphere(.44, (0, 1.24, 0)), sphere(.34, (0, 1.82, 0)), k=.05).bump(wob)
    scarf = torus(.33, .085, (0, 1.545, 0)).sc3(1, 1, 1)
    tailz = box(.085, .24, .035, .03).rx(-9).rz(5).t(.20, 1.31, .45)
    fr = union(*[box(.014, .05, .02, .01, (.155 + .045 * i, 1.035, .49)) for i in range(4)])
    brim = cyl(.40, .03, .025, (0, 2.10, 0)).rz(-9).t(-.29, .03, 0)
    crown = cyl(.26, .20, .05, (0, 2.30, 0)).rz(-9).t(-.30, .03, 0)
    band = cyl(.268, .045, .01, (0, 2.17, 0)).rz(-9).t(-.29, .03, 0)
    nose = rcone((0, 1.82, .33), (.03, 1.79, .68), .068, .018)
    coal = union(sphere(.043, (.125, 1.92, .305)), sphere(.043, (-.125, 1.92, .305)), sphere(.045, (0, 1.40, .415)), sphere(.045, (0, 1.22, .445)), sphere(.045, (0, 1.04, .405)),
                 *[sphere(.022, (.055 * i, 1.695 - .012 * (4 - i * i) * .8, .325 - .008 * i * i)) for i in range(-2, 3)])
    arm = tube([(.40, 1.30, .05), (.78, 1.58, .10), (1.0, 1.66, .10)], [.04, .03, .02]) | tube([(.78, 1.58, .10), (.88, 1.80, .08)], [.028, .016])
    arm2 = tube([(-.40, 1.30, .05), (-.80, 1.40, .14), (-1.0, 1.60, .16)], [.04, .03, .02]) | tube([(-.80, 1.40, .14), (-1.0, 1.36, .18)], [.028, .016])
    parts = [Part(body, MAIN, tris=1500, res=120), Part(scarf | tailz, CREAM, tris=560, res=90), Part(fr, CREAM, tris=160, res=40), Part(brim | crown, INK, tris=500, res=80), Part(band, CREAM, tris=160, res=60),
             Part(nose, GLOW, tris=120, res=40), Part(coal, INK, tris=460, res=110), Part(arm, DARK, 1, tris=200, res=70), Part(arm2, DARK, 2, tris=200, res=70)]
    return Thing('snowman', parts, {1: dict(pivot=[.40, 1.30, .05], axis=[0, 0, 1], kind='sway', amp=12, speed=2.6), 2: dict(pivot=[-.40, 1.30, .05], axis=[0, 0, 1], kind='sway', amp=5, speed=1.4)}, wide=.82)


def signal():
    pole = cap((0, .1, 0), (0, 1.0, 0), .075) | cyl(.26, .07, .05, (0, .07, 0))
    case = box(.34, .86, .23, .12, (0, 1.68, 0))
    cap_ = box(.38, .06, .27, .05, (0, 2.55, 0)) | sphere(.07, (0, 2.64, 0))
    ys = (2.20, 1.68, 1.16)
    cups = union(*[disc_z(.215, .05, .02, (0, y, .22)) for y in ys])
    vis = []
    for y in ys:
        v = SDF(lambda p, y=y: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 1] - F(y)) - F(.205)) - F(.018), np.abs(p[:, 2] - F(.36)) - F(.14)))
        vis.append(v.inter(SDF(lambda p, y=y: (F(y - .03) - p[:, 1] + (p[:, 2] - F(.22)) * F(.45)) * F(.8)), .01))
    lampz = [Part(ell(.165, .165, .075, (0, y, .265)), r, tris=170, res=40) for y, r in zip(ys, (LAMP_R, LAMP_Y, LAMP_G))]
    parts = [Part(pole, DARK, tris=360, res=100), Part(case, MAIN, tris=460, res=90), Part(cap_, DARK, tris=200, res=60), Part(cups, INK, tris=400, res=90),
             Part(union(*vis), DARK, tris=760, res=130)] + lampz
    parts, g = turn(parts, {}, -14)
    return Thing('signal', parts, g, wide=.52)


def mirror():
    th = np.linspace(0, 2 * np.pi, 41)
    oval = np.stack([.58 * np.sin(th), 1.36 + .92 * np.cos(th), 0 * th], 1)
    frame = tube(oval, .075).sc3(1, 1, 1)
    frame2 = tube(np.stack([.50 * np.sin(th), 1.36 + .84 * np.cos(th), 0 * th + .03], 1), .028)
    glass = ell(.545, .885, .5, (0, 1.36, 0)) & box(2, 3, .02, .005, (0, 1.36, .015))
    back = ell(.56, .90, .5, (0, 1.36, 0)) & box(2, 3, .015, .005, (0, 1.36, -.075))
    posts = tube(bez([(.76, .12, 0), (.76, .9, 0), (.74, 1.46, 0)], 6), [.055, .045]).mx() | sphere(.075, (.74, 1.53, 0)).mx()
    pins = cap((.60, 1.38, 0), (.76, 1.38, 0), .035).mx()
    feet = tube(bez([(.76, .03, .46), (.76, .22, .12), (.76, .22, -.12), (.76, .03, -.46)], 9), [.05, .06, .05]).mx()
    bar = cap((-.76, .2, 0), (.76, .2, 0), .035)
    orn = union(sphere(.09, (0, 2.38, 0)), sphere(.055, (.12, 2.34, 0)).mx(), sphere(.04, (0, 2.49, 0)), k=.03)
    parts = [Part(frame, MAIN, tris=1000, res=130), Part(frame2, LIGHT, tris=560, res=120), Part(glass, MIRROR, tris=260, res=90), Part(back, DARK, tris=80, res=70),
             Part(union(posts, pins, feet, bar, k=.02), DARK, tris=900, res=130), Part(orn, MAIN, tris=260, res=50)]
    return Thing('mirror', parts, {}, wide=.78)


def streetlamp():
    base = lathe([(0, 0), (.30, 0), (.30, .08), (.22, .14), (.20, .34), (.12, .42), (.10, .62), (0, .62)], .02)
    pole = rcone((0, .5, 0), (0, 2.05, 0), .072, .045)
    rings = torus(.085, .03, (0, .95, 0)) | torus(.075, .028, (0, 1.75, 0))
    neck = tube(bez([(0, 2.0, 0), (0, 2.75, 0), (.52, 2.78, 0), (.62, 2.28, 0)], 14), [.045, .04, .035])
    curl = tube(bez([(.0, 2.05, 0), (.10, 2.25, 0), (.30, 2.20, 0), (.24, 2.05, 0), (.16, 2.12, 0)], 12), [.028, .02])
    capz = lathe([(0, 2.33), (.06, 2.31), (.10, 2.22), (.30, 2.12), (.31, 2.08), (0, 2.08)], .012).t(.62, 0, 0) if False else \
        SDF(lambda p: lathe([(0, 2.33), (.06, 2.31), (.10, 2.22), (.31, 2.11), (.31, 2.07), (0, 2.07)], .012).f(p - F([.62, 0, 0])))
    globe = ell(.235, .27, .235, (.62, 1.93, 0))
    tip = sphere(.045, (.62, 1.655, 0)) | torus(.10, .02, (.62, 1.705, 0))
    parts = [Part(base.u(pole, .04), MAIN, tris=760, res=130), Part(rings, DARK, tris=400, res=110), Part(neck | curl, MAIN, tris=640, res=110),
             Part(capz, DARK, tris=360, res=70), Part(globe, GLOW, tris=300, res=50), Part(tip, DARK, tris=200, res=40)]
    return Thing('streetlamp', parts, {}, wide=.62)


def fridge():
    core = box(.62, 1.10, .46, .17, (0, 1.22, -.04))
    up = box(.60, .30, .10, .09, (0, 2.00, .42))
    low = box(.60, .70, .10, .09, (0, .92, .42))
    hnd = tube(bez([(-.44, 1.86, .52), (-.44, 1.88, .66), (-.44, 2.10, .66), (-.44, 2.12, .52)], 8), .03) | \
        tube(bez([(-.44, 1.08, .52), (-.44, 1.10, .66), (-.44, 1.46, .66), (-.44, 1.48, .52)], 8), .03)
    feet = cyl(.07, .07, .03, (.42, .07, .22)).mx() | cyl(.07, .07, .03, (.42, .07, -.30)).mx()
    badge = box(.13, .035, .015, .012, (.24, 2.12, .525))
    note = box(.13, .14, .008, .004).rz(8).t(.14, 1.22, .525)
    mag = sphere(.035, (.15, 1.35, .535)) | sphere(.04, (.34, 1.42, .52))
    st = extrude([(np.sin(a) * r, np.cos(a) * r) for i in range(10) for a, r in [(i * np.pi / 5, .085 if i % 2 == 0 else .038)]], .015, .005).t(-.10, .98, .53)
    lines = union(*[box(.075, .008, .004, .002).rz(8).t(.14 - .008 * i, 1.26 - .05 * i, .535) for i in range(3)])
    parts = [Part(core, MAIN, tris=620, res=100), Part(up | low, MAIN, tris=760, res=110), Part(hnd, CREAM, tris=320, res=90), Part(feet, INK, tris=260, res=80),
             Part(badge, CREAM, tris=60, res=40), Part(note, CREAM, tris=40, res=40), Part(mag, DARK, tris=100, res=40), Part(st, GLOW, tris=120, res=40), Part(lines, INK, tris=60, res=50)]
    parts, g = turn(parts, {}, 22)
    return Thing('fridge', parts, g, wide=.70)


def hourglass():
    plate = cyl(.56, .075, .05, (0, .12, 0)) | cyl(.56, .075, .05, (0, 2.08, 0))
    posts = union(*[cap((.45 * np.sin(a), .18, .45 * np.cos(a)), (.45 * np.sin(a), 2.02, .45 * np.cos(a)), .04) for a in np.radians((60, 180, 300))],
                  *[sphere(.065, (.45 * np.sin(a), 1.1, .45 * np.cos(a))) for a in np.radians((60, 180, 300))])
    bulbs = union(ell(.37, .46, .37, (0, .60, 0)), ell(.37, .46, .37, (0, 1.60, 0)), cyl(.07, .2, .02, (0, 1.1, 0)), k=.10)
    glass = bulbs & (half('y', .19, -1) & half('y', 2.01))
    sand1 = skin(bulbs, half('y', .52) & half('y', .19, -1), .008)
    sand2 = skin(bulbs, half('y', 1.48) & half('y', 1.22, -1), .008)
    stream = cap((0, 1.25, 0), (0, .5, 0), .02)
    feet = sphere(.07, (.35, .05, .25)).mx() | sphere(.07, (0, .05, -.4))
    parts = [Part(plate, DARK, 1, tris=640, res=100), Part(posts, MAIN, 1, tris=620, res=120), Part(glass, WATER, 1, tris=620, res=100), Part(sand1 | sand2, MAIN, 1, tris=620, res=100)]
    return Thing('hourglass', parts, {1: dict(pivot=[0, 1.1, 0], axis=[0, 0, 1], kind='flip', amp=180, speed=.2)}, wide=.64)


def vending():
    case = box(.68, 1.16, .42, .09, (0, 1.22, 0))
    kick = box(.62, .06, .38, .02, (0, .05, 0))
    win = box(.42, .56, .03, .02, (-.17, 1.55, .41))
    frame = box(.47, .61, .03, .03, (-.17, 1.55, .41)) - box(.41, .55, .2, .03, (-.17, 1.55, .42))
    cans_a, cans_b, cans_c = [], [], []
    for r in range(3):
        for c in range(4):
            s = cyl(.062, .115, .03, (-.17 + (c - 1.5) * .185, 1.90 - r * .36, .47))
            [cans_a, cans_b, cans_c][(r + c) % 3].append(s)
    shelf = union(*[box(.41, .015, .05, .01, (-.17, 1.765 - r * .36, .46)) for r in range(3)])
    slot = box(.40, .13, .03, .03, (-.17, .52, .415))
    flap = box(.36, .085, .02, .02, (-.17, .535, .43))
    btn = union(*[disc_z(.045, .02, .012, (.46, 1.92 - i * .14, .425)) for i in range(5)])
    coin = box(.012, .06, .015, .005, (.46, 1.12, .43)) | box(.09, .06, .015, .02, (.46, .92, .42))
    sign = box(.60, .10, .03, .03, (0, 2.24, .41))
    parts = [Part(case, MAIN, tris=460, res=90), Part(kick, INK, tris=60, res=50), Part(win, GLOW, tris=40, res=60), Part(frame, DARK, tris=260, res=90),
             Part(union(*cans_a), MAIN, tris=320, res=90), Part(union(*cans_b), INK, tris=320, res=90), Part(union(*cans_c), CREAM, tris=320, res=90), Part(shelf, CREAM, tris=100, res=90),
             Part(slot, INK, tris=60, res=60), Part(flap, DARK, tris=60, res=60), Part(btn, GLOW, tris=300, res=70), Part(coin, CREAM, tris=80, res=50), Part(sign, LIGHT, tris=60, res=70)]
    parts, g = turn(parts, {}, -20)
    return Thing('vending', parts, g, wide=.74)


def moon():
    disc = ell(.94, .94, .34, (0, 1.72, 0))
    bite = SDF(lambda p: (np.hypot(p[:, 0] - F(.50), p[:, 1] - F(1.92)) - F(.74)))
    cres = disc.cut(bite, .10)
    nose = ell(.13, .10, .12, (-.20, 1.70, .05))
    cres = cres.u(nose, .10)
    cr = skin(cres, union(sphere(.13, (-.60, 2.02, .28)), sphere(.085, (-.72, 1.72, .28)), sphere(.10, (-.22, 1.08, .3)), sphere(.07, (-.44, 2.32, .22))), .014)
    lid = tube(bez([(-.56, 1.80, .315), (-.48, 1.72, .335), (-.38, 1.72, .32), (-.33, 1.79, .285)], 8), .017)
    lash = union(cap((-.52, 1.765, .33), (-.56, 1.715, .335), .011), cap((-.44, 1.735, .335), (-.45, 1.675, .34), .011), cap((-.37, 1.745, .32), (-.34, 1.69, .32), .011))
    smile = tube(bez([(-.42, 1.42, .325), (-.32, 1.36, .325), (-.22, 1.43, .30)], 7), .015)
    cap_ = tube(bez([(-.55, 2.42, 0), (-.1, 2.9, 0), (.3, 2.75, 0), (.42, 2.38, 0)], 12), [.30, .20, .10, .04])
    parts = [Part(cres, SHADE, tris=1300, res=120), Part(cr, LIGHT, tris=520, res=110), Part(lid | lash, INK, tris=240, res=60), Part(smile, INK, tris=100, res=40),
             Part(ell(.06, .035, .02, (-.60, 1.60, .31)), BLUSH, tris=50, res=24)]
    st = lambda x, y, s: extrude([(np.sin(i * np.pi / 5) * (s if i % 2 == 0 else s * .46), np.cos(i * np.pi / 5) * (s if i % 2 == 0 else s * .46)) for i in range(10)], .035, .02).r(.012).t(x, y, 0)
    line = cap((.36, 2.44, 0), (.36, 1.98, 0), .008)
    parts += [Part(st(.36, 1.86, .15), GLOW, 1, tris=180, res=50), Part(line, CREAM, 1, tris=40, res=60)]
    return Thing('moon', parts, {1: dict(pivot=[.36, 2.44, 0], axis=[0, 0, 1], kind='sway', amp=14, speed=1.2)}, wide=.86)


def blackhole():
    hole = sphere(.46, (0, 1.35, 0))
    sw = lambda n, a, ph: (lambda p: F(a) * np.cos(np.arctan2(p[:, 0], p[:, 2]) * n + np.hypot(p[:, 0], p[:, 2]) * 7 + ph))
    disk = ell(1.14, .06, 1.14).r(.03).cut(cyl(.66, .4, .02), .05).bump(sw(3, .022, 0))
    inner = ell(.84, .08, .84).r(.03).cut(cyl(.56, .4, .02), .04).bump(sw(5, .014, 1))
    tilt = lambda s: s.rx(30).rz(-14).t(0, 1.35, 0)
    arch = torus_z(.56, .045, (0, 1.35, 0))
    bits = union(*[sphere(.05 + .02 * (i % 3), (1.32 * np.sin(a), .03 * np.cos(i * 5), 1.32 * np.cos(a))) for i, a in enumerate(np.arange(7) * .9)])
    parts = [Part(hole, INK, tris=420, res=60), Part(tilt(disk), MAIN, 1, tris=1900, res=160), Part(tilt(inner), EMIT, 1, tris=900, res=130), Part(arch, EMIT, tris=500, res=80),
             Part(tilt(bits), MAIN, 1, tris=360, res=130)]
    ax = (rot('z', -14) @ rot('x', 30) @ np.array([0, 1, 0], F)).tolist()
    return Thing('blackhole', parts, {1: dict(pivot=[0, 1.35, 0], axis=[round(x, 4) for x in ax], kind='spin', amp=0, speed=1.1)}, wide=1.05)


def ufo():
    disk = lathe([(0, .16), (.35, .15), (.95, .02), (1.0, -.02), (.95, -.06), (.5, -.20), (.3, -.24), (0, -.24)], .03).t(0, 1.5, 0)
    dome = (sphere(.44, (0, 1.60, 0)) & half('y', 1.60, -1)).sc3(1, 1, 1)
    band = torus(.45, .045, (0, 1.64, 0))
    lights = SDF(lambda p: sphere(.065).f(p)).t(0, 1.465, .84).ring(10)
    ring2 = cyl(.26, .05, .03, (0, 1.235, 0))
    beam = cyl(.18, .03, .02, (0, 1.175, 0))
    al = union(ell(.15, .19, .14, (0, 1.80, .27)), k=0)
    ae = ell(.05, .065, .03, (.065, 1.80, .395)).rz(12).mx()
    ant = tube(bez([(0, 2.02, 0), (0, 2.2, 0), (.05, 2.28, 0)], 5), .018) | sphere(.05, (.05, 2.30, 0))
    parts = [Part(disk, MAIN, tris=900, res=130), Part(dome, WATER, tris=300, res=60), Part(band, DARK, tris=420, res=80), Part(lights, GLOW, 1, tris=560, res=130),
             Part(ring2, DARK, tris=160, res=50), Part(beam, GLOW, tris=100, res=40), Part(ant, DARK, tris=120, res=40)]
    # a small passenger looks out through a window
    win = disc_z(.20, .03, .02, (0, 1.80, .37))
    parts += [Part(win, INK, tris=120, res=40), Part(ell(.115, .135, .05, (0, 1.785, .39)), LIGHT, tris=120, res=40), Part(ell(.036, .05, .025, (.05, 1.80, .435)).rz(0).mx(), INK, tris=70, res=30)]
    return Thing('ufo', parts, {1: dict(pivot=[0, 1.5, 0], axis=[0, 1, 0], kind='spin', amp=0, speed=1.6)}, wide=.98)


def copier():
    body = box(.78, .46, .50, .07, (0, .62, 0))
    base = box(.70, .10, .44, .04, (0, .10, 0))
    deck = box(.82, .06, .54, .04, (0, 1.12, 0))
    glass = box(.52, .012, .36, .01, (-.14, 1.185, 0))
    bar = box(.045, .014, .34, .008, (-.30, 1.20, 0))
    lid = box(.60, .055, .42, .04, (0, 0, .42)).rx(-58).t(-.14, 1.20, -.46)
    pan = box(.17, .03, .34, .02, (.60, 1.19, .04)).rz(0)
    btn = union(*[cyl(.028, .02, .01, (.54 + .07 * (i % 3), 1.225, .10 + .08 * (i // 3))) for i in range(6)])
    big = cyl(.05, .025, .015, (.60, 1.23, -.12))
    draw = box(.66, .13, .03, .02, (0, .55, .49)) | box(.66, .13, .03, .02, (0, .85, .49))
    hnd = box(.16, .022, .03, .015, (0, .58, .53)) | box(.16, .022, .03, .015, (0, .88, .53))
    tray = box(.26, .025, .34, .02, (0, 0, 0)).rz(-16).t(1.02, .84, 0)

    def sheet(p):
        x = p[:, 0]
        y = p[:, 1] - F(.10) * np.sin((x) * 4.2)
        return np.maximum(np.maximum(np.abs(x) - F(.24), np.abs(y) - F(.012)), np.abs(p[:, 2]) - F(.28)) * F(.8)
    pap = box(.24, .028, .28, .01).rz(-16).t(1.03, .895, 0)
    fly = SDF(sheet).rz(38).ry(20).t(1.18, 1.55, .08)
    parts = [Part(body, MAIN, tris=420, res=90), Part(base, INK, tris=60, res=60), Part(deck, LIGHT, tris=120, res=70), Part(glass, INK, tris=40, res=60), Part(bar, GLOW, 1, tris=40, res=50),
             Part(lid, DARK, tris=160, res=70), Part(pan, DARK, tris=60, res=50), Part(btn, CREAM, tris=300, res=60), Part(big, GLOW, tris=80, res=30), Part(draw, MAIN, tris=160, res=90), Part(hnd, CREAM, tris=100, res=60),
             Part(tray, DARK, tris=80, res=50), Part(pap, CREAM, tris=60, res=50), Part(fly, CREAM, 2, tris=200, res=70)]
    g = {1: dict(pivot=[-.30, 1.2, 0], axis=[1, 0, 0], kind='scan', amp=.34, speed=1.5), 2: dict(pivot=[1.18, 1.55, .08], axis=[0, 0, 1], kind='sway', amp=12, speed=2.2)}
    parts, g = turn(parts, g, 18)
    return Thing('copier', parts, g, wide=.98)


def hand():
    sleeve = cone(.40, .37, .42, .06, (0, .36, 0))
    cuff = cyl(.36, .10, .06, (0, .84, 0))
    wrist = rcone((0, .85, 0), (.02, 1.18, 0), .22, .23)
    palm = box(.33, .34, .22, .17, (.04, 1.52, 0)).rz(-6)
    index = tube([(.22, 1.72, .06), (.62, 1.80, .06), (1.18, 1.78, .06)], [.135, .125, .10])
    f = [tube(bez([(.22, y, .10), (.56, y + .02, .16), (.56, y, .36), (.24, y - .01, .34)], 9), [.12, .115, .10]) for y in (1.53, 1.33, 1.15)]
    thumb = tube(bez([(-.16, 1.46, .16), (-.10, 1.75, .34), (.16, 1.72, .38), (.30, 1.66, .36)], 9), [.135, .125, .10])
    hd = palm.u(wrist, .10).u(index, .07).u(f[0], .035).u(f[1], .035).u(f[2], .035).u(thumb, .05)
    nail = ell(.075, .03, .07, (1.16, 1.855, .06)).rz(-2)
    nail2 = ell(.07, .065, .03, (.27, 1.69, .455)).ry(10)
    btn = sphere(.045, (.12, .84, .345)) | sphere(.045, (-.02, .84, .36))
    lines = union(*[tube(bez([(-.22 + .13 * i, 1.72 - .02 * i, -.23), (-.2 + .13 * i, 1.60, -.24), (-.2 + .13 * i, 1.45, -.24)], 5), .012) for i in range(3)])
    parts = [Part(sleeve, DARK, tris=340, res=80), Part(cuff, CREAM, tris=240, res=60), Part(hd, MAIN, tris=2700, res=150), Part(nail, LIGHT, tris=90, res=40), Part(nail2, LIGHT, tris=90, res=40),
             Part(btn, GLOW, tris=100, res=40), Part(lines, DARK, tris=150, res=60)]
    return Thing('hand', parts, {}, wide=.92)


def cake():
    plate = lathe([(0, 0), (.36, 0), (.40, .10), (.92, .16), (.96, .20), (.92, .23), (0, .20)], .015)
    t1 = cyl(.76, .30, .05, (0, .52, 0))
    t2 = cyl(.47, .26, .05, (0, 1.08, 0))

    def icing(r, y, n, ph, depth):
        def f(p):
            a = np.arctan2(p[:, 0], p[:, 2])
            low = F(y - depth) - F(depth * .75) * np.abs(np.sin(a * n / 2 + ph)) ** F(.7) * (1 + F(.35) * np.sin(a * 3 + ph))
            d = np.hypot(p[:, 0], p[:, 2]) - F(r)
            e = np.maximum(p[:, 1] - F(y + .035), (low - p[:, 1]) * F(.62))
            q0, q1 = d + F(.04), e + F(.04)
            return (np.minimum(np.maximum(q0, q1), 0) + np.hypot(np.maximum(q0, 0), np.maximum(q1, 0)) - F(.04)) * F(.85)
        return SDF(f)
    ic = icing(.80, .82, 9, .3, .11) | icing(.505, 1.33, 7, 1.0, .10)
    ch = [(np.sin(a) * .62, .93, np.cos(a) * .62) for a in np.arange(8) * np.pi / 4]
    cherry = union(*[sphere(.085, c) for c in ch])
    cr = union(*[ell(.12, .05, .12, (c[0], .87, c[2])) for c in ch], k=.02)
    cn = [(.0, .10), (-.21, -.06), (.21, -.06)]
    sticks = union(*[cyl(.042, .17, .015, (x, 1.52, z)) for x, z in cn])
    fl = union(*[rcone((x, 1.79, z), (x, 1.93, z), .055, .008) for x, z in cn])
    wk = union(*[cap((x, 1.68, z), (x, 1.76, z), .010) for x, z in cn])
    dots = union(*[sphere(.032, (.775 * np.sin(a), .42 + .05 * (i % 2), .775 * np.cos(a))) for i, a in enumerate(np.arange(18) * np.pi / 9)])
    parts = [Part(plate, LIGHT, tris=560, res=110), Part(t1 | t2, MAIN, tris=700, res=100), Part(ic, CREAM, tris=1700, res=130), Part(cr, CREAM, tris=420, res=110), Part(cherry, DARK, tris=560, res=110),
             Part(sticks, LIGHT, tris=200, res=70), Part(wk, INK, tris=50, res=60), Part(fl, GLOW, 1, tris=240, res=60), Part(dots, CREAM, tris=500, res=130)]
    return Thing('cake', parts, {1: dict(pivot=[0, 1.74, 0], axis=[0, 0, 1], kind='flame', amp=6, speed=6)}, wide=.90)


def gift():
    b = box(.62, .50, .62, .05, (0, .52, 0))
    lid = box(.70, .13, .70, .05, (0, 1.12, 0))
    rib = box(.13, .505, .632, .02, (0, .52, 0)) | box(.632, .505, .13, .02, (0, .52, 0))
    rib2 = box(.13, .138, .712, .02, (0, 1.12, 0)) | box(.712, .138, .13, .02, (0, 1.12, 0))

    def loop(s):
        th = np.linspace(0, 2 * np.pi, 21)
        pts = np.stack([.02 + .52 * np.sin(th / 2) ** 1.3 * np.cos((th - np.pi) * .28) * 1.0, .30 * np.sin(th) * np.sin(th / 2), 0 * th], 1)
        return tube(pts, .072).sc3(1, 1, 2.0).rz(28).t(.03, 1.40, 0)
    bow = loop(1).mx()
    knot = ell(.13, .11, .14, (0, 1.38, 0))
    tails = tube(bez([(.05, 1.35, .10), (.22, 1.34, .30), (.28, 1.27, .50), (.34, 1.30, .62)], 7), [.075, .085, .065]).sc3(1, 1, 1).mx()
    parts = [Part(b, MAIN, tris=200, res=70), Part(lid, MAIN, 1, tris=200, res=70), Part(rib, CREAM, tris=200, res=80), Part(rib2, CREAM, 1, tris=200, res=80),
             Part(union(bow, knot, tails, k=.03), CREAM, 1, tris=1300, res=130)]
    parts, g = turn(parts, {1: dict(pivot=[0, 1.0, 0], axis=[0, 0, 1], kind='twitch', amp=5, speed=1.5)}, 30)
    return Thing('gift', parts, g, wide=.72)


# nightmares and people ----------------------------------------------------
def eye():
    ball = sphere(.80, (0, 1.42, 0))
    lid_up = (sphere(.90, (0, 1.42, 0)) - sphere(.79, (0, 1.42, 0))) & SDF(lambda p: (F(1.42) + F(.20) + F(.34) * (p[:, 2] < 0) - F(.42) * (p[:, 0] ** 2) - p[:, 1]) * F(.8))
    lid_dn = (sphere(.88, (0, 1.42, 0)) - sphere(.79, (0, 1.42, 0))) & SDF(lambda p: (p[:, 1] - F(1.42) + F(.36) - F(.30) * (p[:, 0] ** 2)) * F(.8))
    iris = skin(ball, disc_z(.37, 2, .01, (0, 1.42, 1.9)), .020)
    pup = skin(ball, disc_z(.25, 2, .01, (0, 0, 1.9)).sc3(.42, 1, 1).t(0, 1.42, 0), .034)
    lash = union(*[tube(bez([(.88 * np.sin(a), 1.42 + .28 - .10 * abs(a), .84 * np.cos(a) - .02), (1.06 * np.sin(a), 1.86 - .1 * abs(a), 1.02 * np.cos(a)), (1.2 * np.sin(a), 2.18 - .22 * abs(a), .98 * np.cos(a))], 5), [.04, .012])
                   for a in np.linspace(-1.05, 1.05, 7)])
    roots = []
    for i in range(6):
        a = i * 60 + 20
        roots.append(tube(bez([(0, .72, .12), (0, .45, .30), (0, .30, .10), (0, .12, .55), (0, -.1, .75)], 9), [.17, .11, .07, .05]).ry(a))
    veins = union(*[tube(bez([(.795 * np.sin(b) * np.cos(c), 1.42 + .795 * np.sin(b) * np.sin(c), .795 * np.cos(b)) for b in (.55, .78, .98)], 5), [.008, .014]) for c in (-.4, .35, 2.75, 3.5)])
    parts = [Part(ball, CREAM, 1, tris=700, res=80), Part(iris, BLUSH, 1, tris=560, res=80), Part(pup, INK, 1, tris=360, res=80), Part(sphere(.06, (-.14, 1.56, .80)), CREAM, 1, tris=60, res=24),
             Part(lid_up, MAIN, tris=900, res=120), Part(lid_dn, MAIN, tris=600, res=110), Part(lash, MAIN, tris=560, res=110), Part(union(*roots, k=.05), MAIN, tris=1100, res=110), Part(veins, BLUSH, 1, tris=200, res=110)]
    return Thing('eye', parts, {1: dict(pivot=[0, 1.42, 0], axis=[0, 1, 0], kind='look', amp=16, speed=.7)}, wide=.92)


def shadow():
    body = tube([(0, .9, 0), (0, 1.5, 0), (0, 2.05, 0)], [.16, .20, .15], .05)
    head = ell(.20, .27, .20, (.02, 2.45, .03))
    legs = tube(bez([(.09, .98, 0), (.16, .5, .02), (.13, -.05, 0)], 6), [.085, .05, .06]).mx()
    a1 = tube(bez([(.17, 2.0, 0), (.46, 1.65, .05), (.40, 1.0, .10), (.52, .52, .14)], 9), [.07, .045, .04])
    a2 = tube(bez([(-.17, 2.0, 0), (-.40, 1.6, .02), (-.36, 1.0, .08), (-.44, .42, .10)], 9), [.07, .045, .04])
    fingers = union(*[cap((.52, .52, .14), (.52 + dx, .28, .16 + dz), .018) for dx, dz in ((-.06, .02), (0, .05), (.07, 0))], *[cap((-.44, .42, .10), (-.44 + dx, .18, .12 + dz), .018) for dx, dz in ((-.07, 0), (0, .05), (.06, .02))])
    allb = union(body, head, legs, a1, a2, fingers, k=.05)
    hat = cyl(.34, .022, .02, (.02, 2.62, .03)) | cyl(.19, .16, .04, (.02, 2.78, .03))
    parts = [Part(allb, MAIN, tris=2000, res=160), Part(hat, MAIN, tris=420, res=110), Part(sphere(.034, (.095, 2.47, .215)) | sphere(.034, (-.055, 2.47, .215)), CREAM, tris=90, res=40)]
    return Thing('shadow', parts, {}, wide=.56)


def photographer():
    coat = union(cone(.36, .19, .36, .06, (0, .86, 0)), ell(.23, .2, .19, (0, 1.16, 0)), k=.08)
    hood = union(sphere(.235, (0, 1.50, -.02)), rcone((0, 1.62, -.10), (0, 1.72, -.24), .12, .05), k=.10).cut(ell(.16, .175, .2, (0, 1.49, .19)), .04)
    face = ell(.165, .175, .15, (0, 1.485, .05))
    arms = tube(bez([(.22, 1.20, .02), (.38, 1.06, .16), (.20, 1.24, .36)], 7), [.085, .075, .065]).mx()
    hands = sphere(.062, (.15, 1.29, .39)).mx()
    legs = cap((.11, .52, 0), (.12, .12, 0), .07).mx()
    boots = union(cyl(.095, .15, .04, (.12, .16, 0)), ell(.10, .075, .16, (.12, .065, .05)), k=.04).mx()
    cam = box(.17, .105, .07, .03, (0, 1.42, .40)) | box(.06, .035, .05, .02, (0, 1.54, .40))
    lens = disc_z(.075, .07, .02, (0, 1.42, .50))
    glass = disc_z(.055, .01, .005, (0, 1.42, .572))
    strap = tube(bez([(.17, 1.44, .38), (.26, 1.3, .1), (.18, 1.3, -.16), (0, 1.32, -.22)], 9), .014).mx()
    pocket = skin(coat, box(.10, .075, 1, .02, (.16, .84, .5)).mx(), .014)
    bag = box(.16, .13, .07, .05, (-.34, .80, -.06)).rz(-6)
    parts = [Part(coat.u(arms, .05), MAIN, tris=1200, res=110), Part(hood, MAIN, tris=640, res=80), Part(face, SKIN, tris=160, res=40), Part(hands, SKIN, tris=120, res=50), Part(legs, INK, tris=160, res=60),
             Part(boots, DARK, tris=360, res=70), Part(cam, INK, tris=260, res=60), Part(lens, DARK, tris=120, res=30), Part(glass, WATER, tris=50, res=24), Part(strap, INK, tris=200, res=70), Part(pocket, DARK, tris=200, res=70),
             Part(bag, INK, tris=160, res=40)]
    parts += eyes(.065, 1.50, .19, .022, .5, glint=False, tris=60)
    return Thing('photographer', parts, {}, wide=.5)


# scenery for walking: these stay where they are ------------------------------
def column():
    flutes = cap((0, .52, .395), (0, 2.42, .345), .055).ring(12)
    shaft = lathe([(0, .30), (.365, .30), (.35, 1.4), (.305, 2.62), (0, 2.62)], .02).cut(flutes, .03)
    base = union(box(.54, .10, .54, .035, (0, .10, 0)), torus(.36, .085, (0, .26, 0)), k=.03)
    neck = union(torus(.315, .055, (0, 2.60, 0)), cone(.32, .47, .10, .02, (0, 2.73, 0)), k=.03)
    top = box(.55, .075, .55, .03, (0, 2.90, 0))
    return Thing('column', [Part(shaft, MAIN, tris=1500, res=130), Part(base, LIGHT, tris=520, res=90), Part(neck, LIGHT, tris=420, res=80), Part(top, MAIN, tris=120, res=70)], {}, wide=.55)


def palm():
    """an open hand rising out of the water, to put things on"""
    sleeve = cone(.35, .31, .32, .05, (-.10, .26, 0))
    cuff = cyl(.34, .085, .05, (-.10, .62, 0))
    wrist = tube(bez([(-.10, .60, 0), (-.12, .95, 0), (-.05, 1.14, 0)], 6), [.20, .19, .22])
    flat = box(.40, .13, .36, .12, (.04, 1.24, 0)).rz(3)
    fs = [tube(bez([(.34, 1.27, z), (.66, 1.27, z * 1.12), (.92, 1.36, z * 1.16), (1.0 - .05 * abs(i - 1.3), 1.66, z * 1.14)], 10), [.115, .108, .098, .086]) for i, z in enumerate((-.27, -.09, .09, .27))]
    thumb = tube(bez([(-.22, 1.20, .16), (-.52, 1.24, .24), (-.66, 1.42, .22), (-.64, 1.64, .16)], 9), [.13, .12, .11, .09])
    hd = flat.u(wrist, .10)
    for f in fs:
        hd = hd.u(f, .045)
    hd = hd.u(thumb, .07).cut(ell(.42, .13, .34, (.12, 1.46, 0)), .10)
    nails = union(*[ell(.028, .075, .06, (1.075 - .05 * abs(i - 1.3), 1.66, z * 1.14)) for i, z in enumerate((-.27, -.09, .09, .27))])
    btn = sphere(.045, (.02, .62, .31)) | sphere(.045, (-.14, .62, .335))
    return Thing('palm', [Part(sleeve, DARK, tris=320, res=80), Part(cuff, CREAM, tris=240, res=60), Part(hd, MAIN, tris=2700, res=150), Part(nails, LIGHT, tris=220, res=60), Part(btn, GLOW, tris=100, res=40)], {}, wide=.9)


def frame():
    """a big picture frame with nothing in it"""
    ring = box(1.30, 1.30, .13, .06, (0, 1.32, 0)).cut(box(.98, .98, 1, .03, (0, 1.32, 0)), .03)
    lip = box(1.04, 1.04, .08, .02, (0, 1.32, .02)) - box(.95, .95, 1, .02, (0, 1.32, 0))
    c = union(ell(.21, .21, .11, (1.17, 1.17, .08)), sphere(.075, (.93, 1.21, .11)), sphere(.075, (1.21, .93, .11)), k=.05)
    corners = SDF(lambda p: c.f(np.stack([np.abs(p[:, 0]), np.abs(p[:, 1] - F(1.32)), p[:, 2]], 1)))
    mid = union(ell(.24, .10, .10, (0, 2.56, .07)), sphere(.09, (0, 2.68, .06)), k=.05)
    return Thing('frame', [Part(ring, MAIN, tris=900, res=140), Part(lip, LIGHT, tris=260, res=120), Part(corners, MAIN, tris=1100, res=150), Part(mid, MAIN, tris=320, res=70)], {}, wide=1.2)


def boat():
    R, d, top = 2.012, 1.492, .62

    def plan(p, w=0.0):
        y = np.clip(F(top) - p[:, 1], 0, 2)
        return np.hypot(p[:, 0] * F(.96), np.abs(p[:, 2]) + F(d)) - F(R + w) + y * y * F(.95)
    solid = lambda w, floor: SDF(lambda p: np.maximum(np.maximum(plan(p, w), p[:, 1] - F(top)), F(floor) - p[:, 1]) * F(.75))
    hull = solid(0, .0) - solid(-.10, .15).t(0, .02, 0)
    rail = SDF(lambda p: np.hypot(plan(np.stack([p[:, 0], np.full(len(p), F(top)), p[:, 2]], 1)) + F(.02), p[:, 1] - F(top)) - F(.045))
    seats = box(.13, .025, .36, .015, (-.42, .45, 0)) | box(.13, .025, .36, .015, (.42, .45, 0))
    oars = (cap((-.75, .68, .30), (.95, .72, .62), .026) | ell(.22, .022, .07, (1.08, .725, .645)).ry(-10.6 * 0)).mz()
    down = lambda a: a.t(0, -.13, 0)
    return Thing('boat', [Part(down(hull), MAIN, tris=1500, res=150), Part(down(rail), LIGHT, tris=700, res=140), Part(down(seats), CREAM, tris=160, res=80), Part(down(oars), CREAM, tris=420, res=130)], {}, wide=1.2)


def print_():
    """photo paper lying on the water"""
    card = box(.78, .022, .90, .018, (0, .012, 0))
    pic = box(.66, .024, .64, .010, (0, .014, -.12))
    return Thing('print', [Part(card, CREAM, tris=120, res=90), Part(pic, LIGHT, tris=80, res=90)], {}, wide=.8)


def plinth():
    body = box(.42, .42, .42, .02, (0, .48, 0))
    slabs = box(.50, .05, .50, .02, (0, .05, 0)) | box(.50, .05, .50, .02, (0, .95, 0))
    plate = box(.20, .075, .02, .01, (0, .60, .43))
    return Thing('plinth', [Part(body, MAIN, tris=120, res=70), Part(slabs, LIGHT, tris=220, res=80), Part(plate, DARK, tris=60, res=40)], {}, wide=.5)


def stairs():
    """going up, to nowhere"""
    n, w = 8, .62
    steps = union(*[box(.17, (i + 1) * .15, w, .02, (-1.2 + i * .30, (i + 1) * .15, 0)) for i in range(n)])
    under = cyl(1.15, 2, .02).rx(90).t(1.18, -.22, 0) & box(1.36, .9, 2, .02, (.02, .55, 0))
    body = steps.cut(under, .02)
    tread = union(*[box(.19, .028, w + .035, .02, (-1.2 + i * .30, (i + 1) * .30, 0)) for i in range(n)])
    return Thing('stairs', [Part(body, MAIN, tris=700, res=150), Part(tread, LIGHT, tris=620, res=150)], {}, wide=1.3)


def tree():
    trunk = tube(bez([(0, -.05, 0), (.10, .55, .02), (-.08, 1.0, 0), (.05, 1.6, 0)], 9), [.17, .12, .11, .09]).u(tube(bez([(-.02, .95, 0), (.22, 1.25, .03), (.40, 1.5, .02)], 6), [.07, .05]), .06)
    roots = tube(bez([(0, .12, .04), (0, .05, .22), (0, -.03, .36)], 5), [.08, .045]).ring(5, .4)
    rng = np.random.RandomState(12)
    puffs = [ell(.62, .50, .58, (0, 2.12, 0)), ell(.46, .36, .42, (.56, 1.78, .06)), ell(.44, .36, .42, (-.52, 1.80, -.02)), ell(.42, .36, .40, (.16, 2.55, -.02))]
    puffs += [sphere(rng.uniform(.17, .27), (rng.uniform(-.75, .8), rng.uniform(1.65, 2.6), rng.uniform(-.42, .42))) for _ in range(12)]
    crown = union(*puffs, k=.10)
    fruit = union(*[sphere(.075, on(crown, (np.sin(a), e, np.cos(a)), (0, 2.1, 0))) for a, e in ((.4, .1), (1.6, -.3), (2.9, .3), (4.1, -.1), (5.2, .4), (5.9, -.35))])
    return Thing('tree', [Part(trunk.u(roots, .08), DARK, tris=700, res=110), Part(crown, MAIN, tris=2300, res=130), Part(fruit, GLOW, tris=260, res=90)], {}, wide=.9)


def house():
    walls = box(.78, .62, .66, .03, (0, .60, 0)) | (extrude([(-.76, 1.15), (.76, 1.15), (0, 1.86)], .63, .02))
    roof = (box(.66, .055, .82, .03).rz(-43).t(.42, 1.54, 0)).mx()
    chim = box(.11, .30, .11, .02, (.42, 1.86, -.18)) | box(.14, .035, .14, .02, (.42, 2.15, -.18))
    door_ = box(.19, .36, .03, .02, (0, .38, .665))
    knob = sphere(.03, (.12, .38, .71))
    win = (box(.15, .15, .02, .02, (.48, .74, .665)).mx() | cyl(.13, .02, .01).rx(90).t(0, 1.38, .635) | box(.02, .17, .17, .02, (.785, .76, 0)).mx())
    sill = box(.19, .025, .05, .015, (.48, .565, .68)).mx()
    step = box(.27, .05, .14, .02, (0, .03, .78))
    return Thing('house', [Part(walls, CREAM, tris=320, res=110), Part(roof, MAIN, tris=260, res=110), Part(chim, DARK, tris=160, res=50), Part(door_, MAIN, tris=80, res=50), Part(knob, GLOW, tris=60, res=20), Part(win, GLOW, tris=420, res=100), Part(sill, DARK, tris=120, res=70), Part(step, DARK, tris=80, res=50)], {}, wide=.9)


# the title, standing in the lake ---------------------------------------------
def _word(text, height, depth=.30, grow=.018, tight=0.0):
    """letters as puffy toys: outline from a font, distance field, soft pillow front"""
    import os
    from PIL import Image, ImageDraw, ImageFont
    from scipy import ndimage
    px = 420
    font = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'title-glyphs.ttf'), px)
    x, pen = 60, []
    for ch in text:
        pen.append((x, ch))
        x += font.getlength(ch) - tight * px
    im = Image.new('L', (int(x) + 60, px + 160), 0)
    d = ImageDraw.Draw(im)
    for q, ch in pen:
        d.text((q, 40), ch, fill=255, font=font)
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > .5)
    a = a[ys.min() - 40:ys.max() + 41, xs.min() - 40:xs.max() + 41]
    ins = a > .5
    dist = ndimage.distance_transform_edt(~ins) - ndimage.distance_transform_edt(ins)
    dist = ndimage.gaussian_filter(dist, 2.2)
    H, W = a.shape
    k = height / (H - 80)

    def flat(p):
        u = p[:, 0] / k + W / 2
        v = (H - 40) - p[:, 1] / k
        uc, vc = np.clip(u, 0, W - 1.01), np.clip(v, 0, H - 1.01)
        i, j = uc.astype(int), vc.astype(int)
        fu, fv = uc - i, vc - j
        e = (dist[j, i] * (1 - fu) + dist[j, i + 1] * fu) * (1 - fv) + (dist[j + 1, i] * (1 - fu) + dist[j + 1, i + 1] * fu) * fv
        return (e * k + np.hypot(u - uc, v - vc) * k - grow).astype(F)

    def body(p):
        d2 = flat(p)
        puff = np.clip(-d2 / F(.10), 0, 1)
        hz = F(depth * .62) + F(depth * .38) * np.sqrt(puff * (2 - puff))
        q0, q1 = d2 + F(.05), np.abs(p[:, 2]) - hz + F(.05)
        return (np.minimum(np.maximum(q0, q1), 0) + np.hypot(np.maximum(q0, 0), np.maximum(q1, 0)) - F(.05)) * F(.72)
    return SDF(body)


def zh0(): return Thing('zh0', [Part(_word('湖', 2.3), MAIN, tris=3600, res=210)], {}, wide=1.1)
def zh1(): return Thing('zh1', [Part(_word('里', 2.3), MAIN, tris=2600, res=190)], {}, wide=1.1)
def zh2(): return Thing('zh2', [Part(_word('涂', 2.3), MAIN, tris=3400, res=200)], {}, wide=1.1)
# The title, one toy for each letter
def enL(): return Thing('enL', [Part(_word('L', 1.0, .26), MAIN, tris=420, res=110)], {}, wide=.6)
def enA(): return Thing('enA', [Part(_word('A', 1.0, .26), MAIN, tris=760, res=120)], {}, wide=.7)
def enK(): return Thing('enK', [Part(_word('K', 1.0, .26), MAIN, tris=760, res=120)], {}, wide=.7)
def enE(): return Thing('enE', [Part(_word('E', 1.0, .26), MAIN, tris=700, res=120)], {}, wide=.6)
def enB(): return Thing('enB', [Part(_word('B', 1.0, .26), MAIN, tris=900, res=120)], {}, wide=.7)
def enI(): return Thing('enI', [Part(_word('I', 1.0, .26), MAIN, tris=300, res=100)], {}, wide=.4)
def enV(): return Thing('enV', [Part(_word('V', 1.0, .26), MAIN, tris=520, res=110)], {}, wide=.7)
def enW(): return Thing('enW', [Part(_word('W', 1.0, .26), MAIN, tris=1060, res=140)], {}, wide=.9)
def enH(): return Thing('enH', [Part(_word('H', 1.0, .26), MAIN, tris=800, res=120)], {}, wide=.7)
def enT(): return Thing('enT', [Part(_word('T', 1.0, .26), MAIN, tris=620, res=110)], {}, wide=.7)
def enR(): return Thing('enR', [Part(_word('R', 1.0, .26), MAIN, tris=980, res=120)], {}, wide=.7)
def enM(): return Thing('enM', [Part(_word('M', 1.0, .26), MAIN, tris=940, res=130)], {}, wide=.8)
def enS(): return Thing('enS', [Part(_word('S', 1.0, .26), MAIN, tris=960, res=120)], {}, wide=.7)


ALL = {f.__name__.strip('_'): f for f in (
    chair, lamp, door, tub, cactus, phone,
    whale, cat, elephant, goldfish, rabbit, egg, chameleon, octopus, spider, ghost, owl, flamingo, dino,
    clock, candle, snowman, signal, mirror, streetlamp, fridge, hourglass, vending, moon, blackhole, ufo, copier, hand, cake, gift,
    eye, shadow, photographer,
    column, palm, frame, boat, print_, plinth, stairs, tree, house,
    zh0, zh1, zh2, enL, enA, enK, enE, enB, enI, enV, enW, enH, enT, enR, enM, enS)}
