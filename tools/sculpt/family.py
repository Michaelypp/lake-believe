"""The people in the story, and what they owned. Same toy look as things.py, but skin, hair
and cloth keep their own colours; the colour picked at run time is what they wear.
"""
import numpy as np

import things
from sdf import (F, SDF, Part, Thing, bez, box, cap, cone, cyl, disc_z, ell, extrude, half, lathe, rcone,
                 sphere, torus, torus_z, tube, union,
                 MAIN, LIGHT, DARK, CREAM, INK, GLOW, BLUSH)
from things import skin

MOON = 29
SKIN, GREY, HAIR, OLIVE, NAVY, WOOD, RED, LINEN, YELLOW, PINK, LEAF, STEEL, EARTH = range(16, 29)


def shut_eyes(x, y, z, w=.055, r=.014):
    """eyes closed from smiling: two small arcs"""
    return Part(tube(bez([(x - w, y - .012, z - .012), (x, y + w * 1.05, z + .012), (x + w, y - .012, z - .022)], 7), r).mx(), INK, tris=150, res=60)


def dots(x, y, z, r=.030, tris=80):
    return Part(ell(r, r * 1.25, r * .6, (x, y, z)).mx(), INK, tris=tris, res=46)


def smile(y, z, w=.07, d=.035, r=.012):
    return Part(tube(bez([(-w, y, z - .012), (0, y - d * 2, z + .014), (w, y, z - .012)], 8), r), INK, tris=90, res=46)


def cheeks(x, y, z, r=.048):
    return Part(ell(r, r * .72, r * .4, (x, y, z)).mx(), PINK, tris=70, res=40)


def head(y, r=.29, z=0.0):
    """a ball of a head with ears and a button nose"""
    return union(ell(r, r * .97, r * .95, (0, y, z)), sphere(r * .19, (r * .97, y - r * .06, z - .01)).mx(), sphere(r * .13, (0, y - r * .08, z + r * .95)), k=.03)


def boy():
    """the brother: on his toes, one hand up"""
    legs = union(rcone((.115, .60, 0), (.105, .17, .01), .085, .066), ell(.075, .06, .115, (.105, .10, .06)).rx(0), k=.03).mx()
    shorts = union(cone(.235, .20, .13, .03, (0, .70, 0)), rcone((.12, .66, 0), (.125, .52, .005), .115, .125).mx(), k=.05)
    shirt = union(cone(.245, .165, .24, .05, (0, 1.02, 0)), ell(.19, .14, .15, (0, 1.20, 0)), k=.06)
    up = tube(bez([(.17, 1.20, 0), (.34, 1.42, .02), (.36, 1.72, .03)], 7), [.085, .072, .066])
    fore = tube(bez([(.355, 1.66, .03), (.37, 1.92, .035), (.395, 2.10, .04)], 6), [.056, .05, .045])
    palm = union(ell(.105, .042, .10, (.405, 2.145, .045)), *[cap((.405 + .055 * np.sin(a), 2.15, .045 + .055 * np.cos(a)), (.405 + .125 * np.sin(a), 2.185, .045 + .125 * np.cos(a)), .021) for a in (-.5, .1, .7, 1.4, 3.6)], k=.02)
    down = tube(bez([(-.17, 1.19, 0), (-.33, 1.06, .03), (-.35, .90, .06)], 6), [.082, .07, .066])
    fore2 = union(tube(bez([(-.345, .93, .05), (-.38, .80, .08), (-.39, .72, .11)], 5), [.055, .048, .044]), sphere(.058, (-.39, .67, .12)), k=.02)
    neck = cyl(.075, .07, .02, (0, 1.32, 0))
    tilt = lambda s: s.rx(-15).t(0, 1.60, .0)                                                      # looking up
    hd = tilt(head(0, .285))
    hair = tilt(ell(.305, .30, .30, (0, .035, -.03)).cut(ell(.34, .34, .30, (0, -.13, .22)), .03).u(ell(.12, .05, .10, (.05, .27, .13)).rz(-14), .05))
    parts = [Part(legs, SKIN, tris=460, res=100), Part(shorts, NAVY, tris=460, res=90), Part(shirt.u(up, .05).u(down, .05), MAIN, tris=1000, res=120), Part(union(fore, palm, fore2, neck), SKIN, tris=760, res=150),
             Part(hd, SKIN, tris=620, res=90), Part(hair, HAIR, tris=620, res=100)]
    face = [dots(.105, .015, .262, .030), cheeks(.17, -.07, .222), smile(-.105, .262, .06, .03)]
    for p in face:
        p.sdf = tilt(p.sdf)
    return Thing('boy', parts + face, {}, wide=.45)


def angler():
    """the brother in his boat, a line in the water. The hook hangs at x = 2.1"""
    hull = things.boat().parts[:3]
    for p, role in zip(hull, (WOOD, LINEN, LINEN)):
        p.role = role
    at = lambda s: s.ry(56).t(-.22, .02, -.02)
    legs = union(tube(bez([(.10, .60, .02), (.13, .66, .26), (.13, .60, .36)], 6), [.105, .095, .09]), k=.02).mx()
    shins = tube(bez([(.13, .60, .36), (.13, .42, .40), (.13, .26, .40)], 5), [.066, .058, .055]).mx()
    shirt = union(cone(.225, .16, .24, .05, (0, .84, 0)), ell(.18, .13, .145, (0, 1.02, 0)), tube(bez([(.17, 1.01, 0), (.28, .84, .12), (.13, .82, .30)], 7), [.08, .07, .062]).mx(), k=.05)
    hands = union(tube([(.15, .82, .27), (.05, .84, .375)], [.05, .046]).mx(), sphere(.062, (.0, .84, .39)), k=.02)
    neck = cyl(.07, .06, .02, (0, 1.14, 0))
    hd = head(1.40, .27)
    hair = ell(.288, .285, .285, (0, 1.435, -.03)).cut(ell(.32, .32, .28, (0, 1.28, .20)), .03).u(ell(.12, .05, .09, (-.05, 1.66, .12)).rz(10), .05)
    boy_ = [Part(legs, NAVY, tris=360, res=70), Part(shins, SKIN, tris=160, res=60), Part(shirt, MAIN, tris=900, res=110), Part(hands | neck, SKIN, tris=260, res=80), Part(hd, SKIN, tris=560, res=86), Part(hair, HAIR, tris=560, res=96),
            dots(.10, 1.405, .245, .028), cheeks(.16, 1.33, .212), smile(1.30, .245, .05, .022)]
    for p in boy_:
        p.sdf = at(p.sdf)
    rod = tube(bez([(-.02, .74, .10), (.85, 1.42, .13), (1.65, 1.95, .05), (2.1, 1.70, 0)], 16), [.028, .022, .014, .008])
    line = cap((2.1, 1.70, 0), (2.1, .05, 0), .0065)
    ball = sphere(.075, (2.1, .035, 0))
    parts = hull + boy_ + [Part(rod, WOOD, tris=300, res=190), Part(line, CREAM, tris=60, res=220), Part(ball & half('y', .035, -1), RED, tris=100, res=36), Part(ball & half('y', .035, 1), LINEN, tris=100, res=36)]
    return Thing('angler', parts, {}, wide=1.6)


def soldier():
    """the brother in a coat that is too long, waving"""
    boots = union(cyl(.092, .15, .03, (.12, .17, 0)), ell(.098, .075, .16, (.12, .068, .05)), k=.04).mx()
    coat = union(cone(.34, .20, .44, .05, (0, .80, 0)), ell(.225, .17, .175, (0, 1.17, 0)), k=.07)
    down = tube(bez([(-.19, 1.17, 0), (-.34, .98, .03), (-.33, .76, .07)], 7), [.092, .08, .075])
    hand = sphere(.06, (-.33, .69, .085))
    wave = tube(bez([(.18, 1.17, 0), (.40, 1.16, .02), (.47, 1.46, .05)], 7), [.09, .08, .072])
    hand2 = union(ell(.058, .078, .045, (.478, 1.565, .055)), *[cap((.478 + dx, 1.60, .055), (.478 + dx * 1.7, 1.675, .055), .017) for dx in (-.036, -.012, .012, .036)], k=.02)
    belt = SDF(lambda p: np.maximum(coat.f(p) - F(.018), np.abs(p[:, 1] - F(.86)) - F(.042)))
    buckle = box(.05, .045, .03, .012, (0, .86, .285))
    open_ = cap((0, .42, .345), (0, 1.12, .215), .010)
    buttons = union(*[sphere(.022, (.07, y, .30 - (y - .5) * .13)) for y in (.60, .73, .99)])
    scarf = torus(.165, .062, (0, 1.30, .0)).u(tube(bez([(.10, 1.28, .13), (.13, 1.14, .23), (.12, .98, .27)], 6), [.055, .055, .06]).sc3(1, 1, 1), .03)
    pack_ = box(.21, .22, .11, .05, (0, 1.02, -.29))
    roll = cap((-.25, 1.31, -.28), (.25, 1.31, -.28), .088)
    straps = union(cap((.12, 1.27, .15), (.13, .84, .20), .022), cap((.12, 1.27, .15), (.12, 1.30, -.18), .022)).mx()
    hd = head(1.50, .245)
    dome = ell(.30, .255, .315, (0, 1.585, -.005)) & half('y', 1.565, -1)
    brim = SDF(lambda p: np.maximum(np.abs(np.hypot(p[:, 0] / F(1.0), (p[:, 2] + F(.005)) / F(1.05)) - F(.315)) - F(.045), np.abs(p[:, 1] - F(1.565) + F(.12) * (np.hypot(p[:, 0], p[:, 2]) - F(.30))) - F(.016)) * F(.8))
    chin = tube(bez([(.255, 1.56, .03), (.21, 1.33, .10), (0, 1.27, .17)], 8), .011).mx()
    parts = [Part(boots, INK, tris=320, res=70), Part(coat.u(down, .05), OLIVE, tris=1200, res=120), Part(wave, OLIVE, 1, tris=300, res=70), Part(hand2, SKIN, 1, tris=300, res=60), Part(hand, SKIN, tris=80, res=30),
             Part(belt, WOOD, tris=320, res=90), Part(buckle, GLOW, tris=60, res=30), Part(open_ | buttons, INK, tris=260, res=90), Part(scarf, MAIN, tris=520, res=80), Part(pack_, WOOD, tris=200, res=60), Part(roll, LINEN, tris=160, res=60), Part(straps, WOOD, tris=240, res=80),
             Part(hd, SKIN, tris=520, res=80), Part(dome, OLIVE, tris=520, res=90), Part(brim, OLIVE, tris=420, res=100), Part(chin, WOOD, tris=160, res=70),
             dots(.092, 1.49, .222, .026), cheeks(.145, 1.42, .195, .040), smile(1.395, .222, .042, .016)]
    return Thing('soldier', parts, {1: dict(pivot=[.18, 1.17, 0], axis=[0, 0, 1], kind='sway', amp=10, speed=4.2)}, wide=.5)


def helmet():
    """a helmet lying on its back, with earth in it"""
    out = ell(.62, .56, .66, (0, .56, 0)) & half('y', .55, 1)
    bowl = out.cut(ell(.545, .49, .585, (0, .56, 0)), .02)
    brim = SDF(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2] / F(1.06)) - F(.655)) - F(.085), np.abs(p[:, 1] - F(.545) - F(.18) * (np.hypot(p[:, 0], p[:, 2]) - F(.62))) - F(.022)) * F(.8))
    earth = (ell(.535, .48, .575, (0, .56, 0)) & half('y', .43, 1)).bump(lambda p: F(.012) * np.sin(p[:, 0] * 21 + 1) * np.cos(p[:, 2] * 19))
    clods = union(*[ell(.05 + .02 * (i % 3), .035, .045, (.30 * np.sin(i * 2.4 + .4) * (.5 + .13 * (i % 4)), .435, .30 * np.cos(i * 2.4 + .4) * (.5 + .13 * (i % 4)))) for i in range(8)])
    strap = tube(bez([(.60, .52, .05), (.98, .46, .16), (1.02, .06, .34), (.80, .025, .44)], 12), .022).sc3(1, 1, 1) | tube(bez([(-.60, .52, .05), (-.92, .44, .20), (-.94, .05, .40), (-.62, .025, .52)], 12), .022)
    dent = ell(.10, .10, .06, (.30, .30, .55))
    return Thing('helmet', [Part((bowl | brim).cut(dent, .03), OLIVE, tris=1500, res=140), Part(earth | clods, EARTH, tris=620, res=110), Part(strap, WOOD, tris=360, res=120)], {}, wide=.72)


def hat():
    """the same helmet the right way up, as it lies in the water"""
    dome = ell(.62, .56, .66, (0, .02, 0)) & half('y', .0, -1)
    brim = SDF(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2] / F(1.06)) - F(.655)) - F(.085), np.abs(p[:, 1] - F(.03) + F(.18) * (np.hypot(p[:, 0], p[:, 2]) - F(.62))) - F(.022)) * F(.8))
    strap = tube(bez([(.62, .03, .05), (.9, .05, .25), (.8, .02, .6), (.45, .02, .75)], 12), .022)
    return Thing('hat', [Part(dome | brim, OLIVE, tris=1100, res=130), Part(strap, WOOD, tris=200, res=90)], {}, wide=.72)


def fullmoon():
    """round, bright, and pleased about it"""
    y = 1.0
    ball = sphere(.92, (0, y, 0))
    spots = skin(ball, union(ell(.24, .19, .3, (-.46, y + .42, .66)), sphere(.12, (.62, y + .46, .52)), ell(.17, .13, .3, (.50, y - .54, .58)), sphere(.09, (-.18, y + .72, .55)), sphere(.08, (-.70, y - .22, .56)),
                             ell(.30, .24, .3, (.3, y + .3, -.84)), sphere(.17, (-.45, y - .3, -.76)), sphere(.12, (-.1, y + .74, -.5)), sphere(.15, (.85, y - .05, -.3)), sphere(.14, (-.88, y + .1, -.22))), .012)
    lids = tube(bez([(.20, y + .06, .905), (.32, y - .055, .885), (.44, y + .06, .815)], 8), .028).mx()
    mouth = tube(bez([(-.16, y - .24, .885), (0, y - .36, .895), (.16, y - .24, .885)], 8), .024)
    blush = ell(.085, .05, .03, (.46, y - .13, .795)).mx()
    return Thing('fullmoon', [Part(ball, MOON, tris=1700, res=120), Part(spots, 12, tris=900, res=130), Part(lids | mouth, INK, tris=360, res=90), Part(blush, PINK, tris=100, res=60)], {}, wide=.92)


def grandpa():
    """a big man in a clean shirt, holding flowers"""
    shoes = ell(.15, .085, .23, (.20, .078, .07)).mx()
    legs = union(rcone((.19, .80, 0), (.20, .16, 0), .20, .145).mx(), ell(.40, .24, .34, (0, .80, 0)), k=.08)
    body = union(ell(.47, .44, .40, (0, 1.06, .02)), ell(.37, .25, .27, (0, 1.36, 0)), k=.12)
    arm = tube(bez([(.33, 1.40, 0), (.60, 1.18, .08), (.40, 1.02, .38)], 8), [.13, .115, .10])
    arm2 = tube(bez([(-.33, 1.40, 0), (-.62, 1.14, .02), (-.56, .86, .10)], 8), [.13, .115, .10])
    hands = sphere(.095, (.33, 1.03, .46)) | sphere(.092, (-.55, .77, .13))
    braces = union(tube(bez([(.17, .84, .37), (.19, 1.15, .455), (.17, 1.44, .28), (.15, 1.54, .10)], 9), .030), tube(bez([(.17, .84, -.33), (.17, 1.2, -.44), (.15, 1.54, -.10)], 8), .030)).mx()
    bow = union(ell(.095, .065, .04, (.085, 1.545, .245)).rz(6).mx(), sphere(.036, (0, 1.545, .262)))
    hd = head(1.82, .335, .01)
    hair = ell(.35, .335, .345, (0, 1.875, -.025)).cut(ell(.42, .42, .33, (0, 1.67, .25)), .03)
    part_ = ell(.19, .062, .15).rz(-13).t(.06, 2.165, .09)
    stems = union(*[cap((.33 + dx * .4, .93, .50), (.33 + dx, 1.20, .52), .013) for dx in (-.12, -.05, .03, .11)])
    paper = cone(.05, .155, .13, .02, (.33, 1.09, .51)).cut(cone(.03, .135, .13, .02, (.33, 1.12, .51)), .01)
    fl = lambda x, y, z, r: union(*[sphere(r * .52, (x + r * .62 * np.sin(a), y + r * .15, z + r * .62 * np.cos(a))) for a in np.linspace(0, 2 * np.pi, 6)[:-1]], sphere(r * .5, (x, y + r * .30, z)), k=.02)
    reds = fl(.24, 1.27, .54, .085) | fl(.42, 1.29, .55, .085)
    pinks = fl(.33, 1.33, .50, .090) | fl(.33, 1.22, .62, .075)
    leaves = union(*[ell(.07, .018, .035, (.33 + .15 * np.sin(a), 1.20, .52 + .13 * np.cos(a))) for a in (.4, 2.0, 3.5, 5.0)])
    parts = [Part(shoes, INK, tris=200, res=60), Part(legs, NAVY, tris=620, res=90), Part(body.u(arm, .07).u(arm2, .07), MAIN, tris=1500, res=130), Part(hands, SKIN, tris=200, res=80), Part(braces, RED, tris=460, res=110), Part(bow, RED, tris=240, res=60),
             Part(hd, SKIN, tris=680, res=96), Part(hair.u(part_, .05), HAIR, tris=620, res=100), Part(stems | leaves, LEAF, tris=360, res=100), Part(paper, LINEN, tris=260, res=60), Part(reds, RED, tris=420, res=90), Part(pinks, PINK, tris=420, res=80),
             dots(.12, 1.83, .315, .034), cheeks(.195, 1.735, .27, .056), smile(1.70, .312, .075, .034, .014)]
    return Thing('grandpa', parts, {}, wide=.62)


def wick():
    """a candle that nobody has lit"""
    t = things.candle()
    return Thing('wick', t.parts[:3], {}, wide=.66)


def table():
    """laid for dinner"""
    top = cyl(.98, .045, .03, (0, .86, 0))
    cloth = SDF(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - F(.965) - F(.030) * np.cos(np.arctan2(p[:, 0], p[:, 2]) * 14)) - F(.022), np.abs(p[:, 1] - F(.75)) - F(.125)) * F(.7))
    leg = union(cone(.12, .09, .36, .03, (0, .46, 0)), cone(.42, .16, .06, .03, (0, .07, 0)), k=.08)
    bowl = lathe([(0, 0), (.055, 0), (.06, .02), (.15, .11), (.135, .115), (.05, .035), (0, .035)], .006)
    ring4 = [(.62 * np.sin(a), .62 * np.cos(a)) for a in np.pi / 4 + np.arange(4) * np.pi / 2]
    bowls = union(*[bowl.t(x, .91, z) for x, z in ring4])
    rice = union(*[ell(.125, .075, .125, (x, 1.005, z)) for x, z in ring4])
    sticks = union(*[cap((x * 1.0 + .20 * z, .925, z * 1.0 - .20 * x), (x * 1.42 + .20 * z, .925, z * 1.42 - .20 * x), .011) for x, z in ring4])
    pot = lathe([(0, 0), (.20, 0), (.25, .05), (.25, .19), (.22, .20), (.22, .07), (0, .07)], .012).t(0, .91, 0)
    soup = cyl(.215, .02, .01, (0, 1.05, 0)) | sphere(.05, (.07, 1.07, .05)) | sphere(.04, (-.09, 1.07, -.02))
    ears = torus(.045, .016, (.29, 1.06, 0)).mx()
    fish = ell(.17, .04, .075, (.02, .96, .36))
    plate = cyl(.23, .012, .008, (0, .918, .36))
    return Thing('table', [Part(top, LIGHT, tris=320, res=100), Part(cloth, MAIN, tris=1100, res=150), Part(leg, WOOD, tris=420, res=80), Part(bowls | plate, NAVY, tris=900, res=150), Part(rice, CREAM, tris=300, res=100), Part(sticks, WOOD, tris=240, res=120),
                           Part(pot | ears, INK, tris=520, res=90), Part(soup, GLOW, tris=200, res=60), Part(fish, STEEL, tris=140, res=50)], {}, wide=1.0)


def _raincoat(cam=False):
    coat = union(cone(.35, .185, .33, .06, (0, .86, 0)), ell(.225, .19, .185, (0, 1.13, 0)), k=.08)
    hood = union(sphere(.25, (0, 1.47, -.02)), rcone((0, 1.60, -.10), (0, 1.70, -.25), .13, .055), k=.10).cut(ell(.172, .185, .2, (0, 1.455, .20)), .04)
    face = ell(.18, .185, .155, (0, 1.45, .05)).u(sphere(.022, (0, 1.435, .205)), .02)
    return coat, hood, face


def kid():
    """you, before you had a camera"""
    coat, hood, face = _raincoat()
    arms = tube(bez([(.20, 1.16, .0), (.36, .98, .04), (.37, .80, .10)], 7), [.085, .075, .072]).mx()
    hands = sphere(.058, (.37, .73, .115)).mx()
    legs = cap((.11, .56, 0), (.12, .14, 0), .07).mx()
    boots = union(cyl(.095, .15, .04, (.12, .16, 0)), ell(.10, .075, .16, (.12, .065, .05)), k=.04).mx()
    pocket = skin(coat, box(.09, .07, 1, .02, (.15, .84, .5)).mx(), .014)
    satchel = box(.20, .20, .10, .05, (0, .98, -.27))
    flap = box(.205, .11, .105, .04, (0, 1.08, -.28))
    straps = union(cap((.13, 1.25, .13), (.15, .84, .23), .021), cap((.13, 1.25, .13), (.13, 1.24, -.18), .021)).mx()
    fringe = union(ell(.085, .042, .05).rz(-22).t(.055, 1.592, .165), ell(.075, .040, .05).rz(24).t(-.055, 1.592, .165), k=.02)
    parts = [Part(coat.u(arms, .05), MAIN, tris=1100, res=110), Part(hood, MAIN, tris=640, res=80), Part(face, SKIN, tris=260, res=50), Part(fringe, HAIR, tris=100, res=40), Part(hands, SKIN, tris=110, res=50), Part(legs, NAVY, tris=140, res=60),
             Part(boots, DARK, tris=360, res=70), Part(pocket, DARK, tris=200, res=70), Part(satchel, RED, tris=160, res=50), Part(flap, RED, tris=140, res=50), Part(straps, RED, tris=240, res=80),
             dots(.068, 1.455, .195, .024), cheeks(.115, 1.40, .175, .034), smile(1.375, .197, .036, .016, .009)]
    return Thing('kid', parts, {}, wide=.48)


def _granny_head(y, z, r=.265):
    hd = head(y, r, z)
    hair = ell(r * 1.07, r * 1.05, r * 1.06, (0, y + .035, z - .03)).cut(ell(r * 1.24, r * 1.25, r * 1.0, (0, y - .13, z + .21)), .03)
    side = tube(bez([(0, y + r * 1.02, z + .10), (.16, y + r * .88, z + .20), (.235, y + .06, z + .10)], 7), [.05, .06, .05]).mx()
    bun = union(sphere(.115, (0, y + .20, z - .235)), torus(.085, .03, (0, y + .175, z - .215)), k=.03)
    pin = cap((-.17, y + .22, z - .25), (.17, y + .19, z - .23), .014)
    return [Part(hd, SKIN, tris=620, res=90), Part(union(hair, side, k=.04), GREY, tris=760, res=110), Part(bun, GREY, tris=300, res=60), Part(pin, WOOD, tris=70, res=50),
            shut_eyes(.098, y + .005, z + r * .925, .048, .013), cheeks(.155, y - .07, z + r * .79, .044), smile(y - .095, z + r * .93, .052, .024, .012)]


def granny():
    """small, a little bent, an apron, a stick"""
    shoes = ell(.085, .055, .135, (.11, .05, .05)).mx()
    legs = rcone((.115, .46, 0), (.11, .10, 0), .10, .075).mx()
    jacket = union(cone(.31, .185, .36, .06, (0, .76, 0)), ell(.215, .16, .175, (0, 1.05, .03)), k=.07)
    arm = tube(bez([(.18, 1.06, .03), (.37, .92, .08), (.34, .80, .27)], 8), [.088, .080, .070])
    arm2 = tube(bez([(-.18, 1.06, .03), (-.36, .88, .02), (-.28, .72, .17)], 8), [.088, .080, .070])
    hands = sphere(.055, (.335, .785, .325)) | sphere(.055, (-.25, .70, .215))
    cane = union(cap((.36, .02, .34), (.355, .80, .335), .021), tube(bez([(.355, .80, .335), (.35, .92, .33), (.24, .93, .33), (.235, .84, .33)], 8), .021), k=.0)
    body = jacket.u(arm, .05).u(arm2, .05)
    apron = skin(body, SDF(lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - F(.175) - F(.05) * (F(1.0) - p[:, 1]), np.maximum(p[:, 1] - F(.93), F(.44) - p[:, 1])), -p[:, 2] + F(.02))), .018)
    tie = SDF(lambda p: np.maximum(jacket.f(p) - F(.020), np.abs(p[:, 1] - F(.80)) - F(.018)))
    collar = torus(.115, .035, (0, 1.17, .03)).rx(6)
    frog = union(*[cap((.02 + .02 * i, 1.09 - .055 * i, .20 + .006 * i), (.075 + .02 * i, 1.10 - .055 * i, .185), .012) for i in range(2)])
    parts = [Part(shoes, INK, tris=140, res=50), Part(legs, NAVY, tris=240, res=60), Part(body, MAIN, tris=1200, res=120), Part(apron, LINEN, tris=560, res=100), Part(tie, LINEN, tris=260, res=80), Part(hands, SKIN, tris=140, res=70), Part(cane, WOOD, tris=320, res=120),
             Part(collar, MAIN, tris=200, res=50), Part(frog, LINEN, tris=100, res=40)] + _granny_head(1.42, .06)
    return Thing('granny', parts, {}, wide=.45)


def sitter():
    """the same woman on her chair, a blanket over her knees. The chair is chair()"""
    y = 1.17                                                                                # the cushion
    jacket = union(cone(.27, .175, .27, .05, (0, y + .27, -.06)), ell(.20, .15, .165, (0, y + .47, -.04)), k=.07)
    arms = tube(bez([(.17, y + .47, -.04), (.33, y + .27, .02), (.10, y + .17, .27)], 8), [.084, .076, .066]).mx()
    hands = ell(.075, .05, .06, (.045, y + .175, .30)).mx()
    blanket = union(ell(.31, .125, .30, (0, y + .06, .18)), tube(bez([(.13, y + .06, .34), (.14, y - .10, .52), (.13, y - .42, .52)], 7), [.12, .125, .11]).mx(), ell(.24, .22, .09, (0, y - .16, .50)), k=.10)
    hem = union(ell(.25, .035, .115, (0, y - .43, .52)))
    stripes = SDF(lambda p: np.maximum(blanket.f(p) - F(.014), np.abs(np.abs(p[:, 1] - F(y) + F(.18)) - F(.09)) - F(.020)))
    shins = rcone((.10, y - .40, .50), (.10, y - .72, .47), .066, .056).mx()
    shoes = ell(.075, .05, .12, (.10, y - .775, .52)).mx()
    collar = torus(.11, .034, (0, y + .59, -.03)).rx(6)
    parts = [Part(jacket.u(arms, .05), MAIN, tris=1000, res=110), Part(hands, SKIN, tris=140, res=50), Part(blanket, RED, tris=900, res=110), Part(union(stripes, hem), LINEN, tris=520, res=110), Part(shins, NAVY, tris=120, res=50), Part(shoes, INK, tris=120, res=46), Part(collar, MAIN, tris=200, res=50)] + _granny_head(y + .84, -.02)
    parts, g = things.turn(parts, {}, -28)
    return Thing('sitter', parts, g, wide=.6)


def girl(name='girl', wave=False):
    """the girl in the water: her, a long time ago. wave: she has seen somebody"""
    shoes = ell(.075, .05, .12, (.095, .045, .04)).mx()
    legs = cap((.095, .55, 0), (.095, .12, 0), .056).mx()
    dress = union(cone(.35, .15, .29, .04, (0, .76, 0)), ell(.165, .13, .135, (0, 1.03, 0)), k=.05)
    sleeves = ell(.095, .085, .085, (.185, 1.05, 0)).mx()
    arm = union(tube(bez([(.21, 1.03, 0), (.33, .90, .02), (.36, .74, .05)], 6), [.052, .046, .042]), sphere(.05, (.365, .70, .055)), k=.02)
    up = union(tube(bez([(-.21, 1.04, 0), (-.40, 1.06, .05), (-.50, 1.40, .08)], 7), [.052, .047, .042]), ell(.052, .062, .032, (-.515, 1.47, .085)), *[cap((-.515 + d, 1.50, .085), (-.515 + d * 2.1, 1.575 - abs(d) * .5, .09), .016) for d in (-.030, .0, .030)], cap((-.478, 1.455, .09), (-.440, 1.49, .10), .016), k=.015)
    arms = union(arm, up, k=0) if wave else arm.mx()
    hem = SDF(lambda p: np.maximum(dress.f(p) - F(.012), np.abs(p[:, 1] - F(.52)) - F(.022)))
    neck = cyl(.06, .06, .02, (0, 1.16, 0))
    hd = head(1.44, .29)
    hair = ell(.31, .305, .305, (0, 1.475, -.03)).cut(ell(.35, .34, .30, (0, 1.32, .22)), .03)
    fringe = union(*[ell(.062, .060, .045).rz(-x * 170).t(x, 1.635 - abs(x) * .22, .232 - abs(x) * .42) for x in (-.15, -.052, .052, .15)], k=.03)
    tails = union(tube(bez([(.275, 1.54, -.06), (.46, 1.60, -.05), (.50, 1.28, -.02)], 8), [.055, .085, .035]), k=.02).mx()
    bows = union(ell(.065, .045, .03, (.335, 1.625, .0)).rz(28), ell(.065, .045, .03, (.29, 1.50, .02)).rz(28 + 90), sphere(.03, (.315, 1.565, .015))).mx()
    parts = [Part(shoes, INK, tris=120, res=46), Part(legs, SKIN, tris=140, res=60), Part(dress | sleeves, RED, tris=900, res=110), Part(hem, LINEN, tris=300, res=100), Part(arms | neck, SKIN, tris=320, res=90), Part(hd, SKIN, tris=640, res=92),
             Part(hair.u(fringe, .03), HAIR, tris=900, res=120), Part(tails, HAIR, tris=460, res=110), Part(bows, YELLOW, tris=300, res=90), dots(.105, 1.445, .265, .032), cheeks(.175, 1.365, .222, .048), Part(ell(.058, .052, .026, (0, 1.338, .256)).cut(half('y', 1.340, -1), .006), INK, tris=90, res=44) if wave else smile(1.335, .262, .055, .028)]
    return Thing(name, parts, {}, wide=.5)


# what a family had --------------------------------------------------------------
def hen():
    body = union(ell(.44, .36, .60, (0, .66, -.02)), rcone((0, .80, .38), (0, 1.32, .50), .27, .165), ell(.24, .30, .26, (0, .94, -.52)), k=.13)
    tail = union(*[ell(.060, .27, .125).rx(-34).rz(-x * 130).t(x * .9, 1.20 - abs(x) * .4, -.70) for x in (-.17, -.06, .06, .17)], k=.05)
    wing = union(ell(.09, .20, .34, (.41, .70, -.08)).rx(12), ell(.08, .12, .20, (.40, .62, -.34)).rx(20), k=.05).mx()
    comb = union(sphere(.065, (0, 1.50, .56)), sphere(.078, (0, 1.535, .47)), sphere(.062, (0, 1.50, .38)), k=.03)
    wattle = ell(.04, .085, .045, (.035, 1.16, .665)).mx()
    beak = rcone((0, 1.32, .62), (0, 1.29, .80), .062, .012)
    legs = union(cap((.14, .36, .0), (.15, .03, .02), .032), *[cap((.15, .025, .02), (.15 + .13 * np.sin(a), .02, .02 + .15 * np.cos(a)), .025) for a in (-.6, 0, .6, 3.1)]).mx()
    breast = skin(body, ell(.22, .24, .3, (0, .72, .56)), .012)
    parts = [Part(body, MAIN, tris=1300, res=120), Part(tail, DARK, tris=420, res=80), Part(wing, LIGHT, tris=460, res=90), Part(comb, RED, tris=240, res=50), Part(wattle, RED, tris=120, res=40), Part(beak, YELLOW, tris=100, res=36), Part(legs, YELLOW, tris=420, res=90), Part(breast, CREAM, tris=300, res=70)]
    parts.append(Part(ell(.022, .032, .032, (.142, 1.375, .56)).mx(), INK, tris=80, res=70))
    parts, g = things.turn(parts, {}, 48)
    return Thing('hen', parts, g, wide=.7)


def sewing():
    """the sewing machine, on its own iron legs"""
    top = box(.98, .045, .42, .03, (0, 1.02, 0))
    drawer = box(.30, .10, .34, .03, (.58, .88, 0))
    knob = sphere(.032, (.58, .88, .36))
    side = lambda x: union(tube(bez([(x, .98, -.32), (x * .93, .5, -.10), (x * 1.02, .03, -.36)], 9), .036), tube(bez([(x, .98, .32), (x * .93, .5, .10), (x * 1.02, .03, .36)], 9), .036), cap((x * .965, .50, -.12), (x * .965, .50, .12), .030))
    iron = union(side(.80), side(-.80), cap((-.80, .18, 0), (.80, .18, 0), .030), box(.34, .02, .20, .015, (0, .16, .06)).rx(-12))
    wheel = torus_z(.27, .030, (0, 0, 0)).ry(90).t(.70, .44, .0) | union(*[cap((.70, .44, 0), (.70, .44 + .27 * np.sin(a), .27 * np.cos(a)), .014) for a in np.arange(5) * 2 * np.pi / 5])
    bed = box(.46, .05, .17, .03, (-.02, 1.12, 0))
    post = box(.11, .25, .12, .06, (.30, 1.38, 0))
    arm = box(.42, .105, .105, .07, (-.03, 1.60, 0))
    face_ = box(.10, .21, .10, .05, (-.38, 1.50, 0))
    needle = cap((-.38, 1.32, 0), (-.38, 1.16, 0), .016)
    hand_ = torus_z(.14, .032, (0, 0, 0)).ry(90).t(.46, 1.56, 0) | cyl(.05, .05, .01).rz(90).t(.44, 1.56, 0)
    spool = union(cyl(.05, .07, .012, (.05, 1.79, 0)), cyl(.065, .012, .006, (.05, 1.87, 0)), cyl(.065, .012, .006, (.05, 1.71, 0)))
    gold = skin(arm, union(ell(.13, .035, 1, (.02, 1.60, .1)), sphere(.03, (-.16, 1.60, .1)), sphere(.03, (.20, 1.60, .1))), .010)
    cloth = SDF(lambda p: np.maximum(np.maximum(np.abs(p[:, 0] + F(.52)) - F(.30), np.abs(p[:, 2]) - F(.36)), np.abs(p[:, 1] - F(1.085) - F(.014) * np.sin(p[:, 0] * 14) * np.cos(p[:, 2] * 9)) - F(.014)) * F(.8))
    fall = SDF(lambda p: np.maximum(np.maximum(np.abs(p[:, 0] + F(.52)) - F(.30), np.abs(p[:, 1] - F(.83)) - F(.26)), np.abs(p[:, 2] - F(.42) - F(.020) * np.sin(p[:, 0] * 22)) - F(.014)) * F(.75))
    return Thing('sewing', [Part(top | drawer, WOOD, tris=320, res=110), Part(iron | wheel, INK, tris=1100, res=150), Part(union(bed, post, arm, face_, k=.05), INK, tris=700, res=110), Part(needle, STEEL, tris=50, res=30), Part(hand_, STEEL, tris=360, res=70), Part(spool, RED, tris=200, res=50), Part(gold, GLOW, tris=240, res=70),
                            Part(cloth | fall, MAIN, tris=620, res=120), Part(knob, GLOW, tris=60, res=24)], {}, wide=.98)


def radio():
    body = box(.82, .52, .32, .13, (0, .62, 0))
    feet = cyl(.07, .05, .02, (.58, .06, .16)).mx() | cyl(.07, .05, .02, (.58, .06, -.16)).mx()
    grille = box(.42, .33, .03, .05, (-.28, .66, .315))
    bars = union(*[box(.018, .29, .02, .012, (-.28 + (i - 3) * .115, .66, .345)) for i in range(7)])
    dial = disc_z(.205, .025, .015, (.44, .78, .315))
    hand_ = union(cap((.44, .78, .345), (.54, .89, .345), .013), sphere(.026, (.44, .78, .345)))
    ticks = union(*[sphere(.013, (.44 + .16 * np.sin(a), .78 + .16 * np.cos(a), .34)) for a in np.linspace(-2.2, 2.2, 8)])
    knobs = disc_z(.068, .05, .02, (.31, .37, .335)) | disc_z(.068, .05, .02, (.57, .37, .335))
    handle = tube(bez([(-.55, 1.12, 0), (-.52, 1.42, 0), (.52, 1.42, 0), (.55, 1.12, 0)], 12), .038)
    aerial = cap((.62, 1.10, -.14), (.98, 1.86, -.18), .013) | sphere(.030, (.98, 1.87, -.18))
    return Thing('radio', [Part(body, MAIN, tris=520, res=110), Part(feet, INK, tris=200, res=80), Part(grille, LINEN, tris=160, res=60), Part(bars, WOOD, tris=340, res=80), Part(dial, GLOW, tris=160, res=46), Part(hand_ | ticks, INK, tris=260, res=60), Part(knobs, DARK, tris=220, res=60), Part(handle, WOOD, tris=260, res=90), Part(aerial, STEEL, tris=100, res=90)], {}, wide=.85)


def thermos():
    """the flask that every kitchen had, with a flower on it"""
    body = lathe([(0, .04), (.40, .04), (.42, .10), (.42, 1.22), (.40, 1.30), (.24, 1.50), (.20, 1.52), (.20, 1.62), (0, 1.62)], .03)
    foot = cyl(.43, .055, .03, (0, .07, 0))
    neck = cyl(.215, .05, .02, (0, 1.60, 0))
    lid = lathe([(0, 1.64), (.19, 1.64), (.20, 1.70), (.18, 1.86), (.10, 1.90), (0, 1.91)], .02)
    grip = tube(bez([(-.42, 1.18, -.04), (-.74, 1.12, -.04), (-.74, .52, -.04), (-.42, .46, -.04)], 12), .042)
    top = tube(bez([(-.30, 1.42, 0), (-.32, 2.10, 0), (.32, 2.10, 0), (.30, 1.42, 0)], 14), .026)
    fl = lambda x, y, r: union(*[ell(r * .56, r * .40, 1, (x + r * .60 * np.sin(a), y + r * .60 * np.cos(a), .4)).rz(0) for a in np.linspace(0, 2 * np.pi, 6)[:-1]])
    flower = skin(body, union(fl(0, .80, .20), fl(.14, .50, .11)) & half('z', 0, -1), .012)
    heart = skin(body, union(sphere(.065, (0, .80, .42)), sphere(.038, (.14, .50, .40))), .020)
    leaf = skin(body, union(ell(.13, .045, 1, (-.17, .56, .4)), ell(.10, .040, 1, (.21, .98, .4))) & half('z', 0, -1), .012)
    return Thing('thermos', [Part(body, MAIN, tris=900, res=120), Part(foot | neck, STEEL, tris=360, res=90), Part(lid, LINEN, tris=240, res=56), Part(grip, STEEL, tris=240, res=80), Part(top, STEEL, tris=260, res=90), Part(flower, LINEN, tris=700, res=110), Part(heart, YELLOW, tris=160, res=70), Part(leaf, LEAF, tris=240, res=80)], {}, wide=.6)


def round_(P, n=8):
    """a soft line through points, for turning on the lathe"""
    P = np.asarray(P, float)
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = Q[i - 1:i + 3]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-1])
    out = np.array(out)
    out[:, 0] = np.maximum(out[:, 0], 0)
    return out


def apple():
    """for the sayings: it hangs where somebody's face would be"""
    y = .86
    prof = round_([(0, -.58), (.16, -.63), (.36, -.70), (.58, -.52), (.76, -.16), (.83, .20), (.75, .52), (.50, .70), (.26, .67), (.10, .54), (0, .44)])
    lobes = union(*[ell(.17, .13, .17, (.40 * np.sin(a), y - .66, .40 * np.cos(a))) for a in np.linspace(0, 2 * np.pi, 6)[:-1]])
    body = lathe([(r, y + h) for r, h in prof], .05).u(lobes, .12)
    stalk = tube(bez([(0, y + .44, 0), (.02, y + .74, 0), (.13, y + 1.02, .02)], 9), [.045, .036, .050])
    blade = ell(.30, .035, .145, (.30, 0, 0)).cut(tube(bez([(0, .045, 0), (.30, .050, 0), (.60, .035, 0)], 8), .012), .01).rz(24).ry(-18).t(.05, y + .80, .02)
    shine = skin(body, ell(.10, .20, .4, (-.42, y + .30, .62)), .010)
    base = skin(body, sphere(.12, (0, y - .60, 0)), .012)
    return Thing('apple', [Part(body, MAIN, tris=1300, res=120), Part(stalk, WOOD, tris=160, res=70), Part(blade, LEAF, tris=260, res=90), Part(shine, LIGHT, tris=140, res=70), Part(base, WOOD, tris=90, res=60)], {}, wide=.86)


def leaf():
    """a single one, as tall as you are"""
    y0, y1 = .50, 2.16
    side = lambda t: .66 * np.sin(np.pi * t ** .78) ** .86 * (1 - .16 * t)
    ts = np.linspace(0, 1, 26)
    mid = lambda t: .10 * np.sin(t * 2.4)
    P = [(mid(t) + side(t), y0 + (y1 - y0) * t) for t in ts] + [(mid(t) - side(t), y0 + (y1 - y0) * t) for t in ts[::-1][1:-1]]
    flat = extrude(P, .020, .015)
    bend = lambda p: np.stack([p[:, 0], p[:, 1], p[:, 2] - F(.16) * ((p[:, 1] - F(1.25)) ** 2) * F(1.1) + F(.10) * np.abs(p[:, 0])], 1).astype(F)      # curled, with a fold down the middle
    blade = SDF(lambda p: flat.f(bend(p)) * F(.86))
    vein = lambda t, s: [(mid(t), y0 + (y1 - y0) * t, 0), (mid(t) + s * side(min(1, t + .10)) * .52, y0 + (y1 - y0) * (t + .10), 0), (mid(t) + s * side(min(1, t + .20)) * .84, y0 + (y1 - y0) * (t + .19), 0)]
    lines = union(tube([(mid(t), y0 + (y1 - y0) * t, 0) for t in np.linspace(0, .97, 12)], [.040, .012]), *[tube(bez(vein(t, s), 6), [.020, .008]) for t in (.10, .25, .40, .55, .69) for s in (-1, 1)])
    ribs = SDF(lambda p: lines.f(bend(p) * np.array([1, 1, .62], F)) * F(.8))
    stalk = tube(bez([(.10, .0, .02), (.02, .24, .05), (0, y0 + .10, .062)], 8), [.060, .042, .034])
    return Thing('leaf', [Part(blade, LEAF, tris=900, res=130), Part(ribs, LINEN, tris=900, res=170), Part(stalk, LEAF, tris=160, res=70)], {}, wide=.62)


def well():
    """old stones around a dark hole"""
    rng = np.random.RandomState(4)
    stones = []
    for row in range(3):
        n = 11
        for i in range(n):
            a = (i + row * .5) * 2 * np.pi / n + rng.uniform(-.03, .03)
            stones.append(box(.235 + rng.uniform(-.02, .012), .115 + rng.uniform(-.010, .006), .13, .055).t(0, .125 + row * .245, .84 + rng.uniform(-.015, .02)).ry(np.degrees(a)))
    ring = lathe([(.72, 0), (.90, 0), (.90, .70), (.72, .70)], .02)
    rim = union(*[box(.262 + rng.uniform(-.015, .012), .058, .165, .045).t(0, .775, .835).ry(np.degrees((i + .25) * 2 * np.pi / 10)) for i in range(10)])
    hole = cyl(.735, .02, .01, (0, .30, 0))
    moss = skin(ring.u(union(*stones), .02), union(ell(.24, .10, .3, (.44, .10, .82)), ell(.16, .08, .3, (-.62, .16, .68)), ell(.20, .07, .3, (-.2, .52, .95))), .016)
    return Thing('well', [Part(ring, EARTH, tris=500, res=110), Part(union(*stones), MAIN, tris=2600, res=170), Part(rim, LIGHT, tris=900, res=150), Part(hole, INK, tris=160, res=90), Part(moss, LEAF, tris=300, res=120)], {}, wide=.98)


def frog():
    """who thinks the sky is as big as the hole"""
    body = union(ell(.50, .42, .46, (0, .50, -.02)), ell(.46, .34, .40, (0, .86, .06)), k=.16)
    lids = sphere(.175, (.27, 1.17, .10)).mx()
    body = body.u(lids, .07)
    belly = skin(body, ell(.34, .34, .3, (0, .46, .42)), .014)
    ball = sphere(.140, (.275, 1.195, .165)).mx()
    pupil = ell(.062, .078, .05, (.285, 1.200, .285)).mx()
    glint = sphere(.022, (.262, 1.235, .328)) | sphere(.022, (-.308, 1.235, .328))
    mouth = tube(bez([(-.32, .90, .335), (-.14, .76, .468), (0, .775, .478), (.14, .76, .468), (.32, .90, .335)], 13), .018)
    thigh = union(ell(.20, .24, .32, (.46, .30, -.04)).rz(-10), k=.02).mx()
    foot = union(ell(.13, .045, .20, (.50, .05, .30)), *[cap((.50, .045, .38), (.50 + .17 * np.sin(a), .035, .38 + .20 * np.cos(a)), .038) for a in (-.7, 0, .7)], *[sphere(.052, (.50 + .18 * np.sin(a), .045, .38 + .21 * np.cos(a))) for a in (-.7, 0, .7)], k=.03).mx()
    arm = union(tube(bez([(.34, .62, .22), (.36, .34, .40), (.24, .10, .46)], 7), [.095, .075, .066]), *[cap((.24, .07, .47), (.24 + .13 * np.sin(a), .035, .47 + .14 * np.cos(a)), .034) for a in (-.8, 0, .8)], k=.03).mx()
    return Thing('frog', [Part(body, LEAF, tris=1100, res=120), Part(belly, CREAM, tris=300, res=90), Part(ball, LINEN, tris=260, res=70), Part(pupil, INK, tris=130, res=60), Part(glint, LINEN, tris=60, res=60), Part(mouth, INK, tris=160, res=90), Part(thigh, LEAF, tris=420, res=90), Part(foot, LEAF, tris=520, res=110), Part(arm, LEAF, tris=420, res=100), cheeks(.36, .92, .30, .055)], {}, wide=.62)


def city():
    """where the young ones go: a long way off, with the lights on"""
    rng = np.random.RandomState(8)
    rows = [(-2.55, .30, 1.15), (-1.95, .26, 1.75), (-1.38, .28, 1.35), (-.80, .25, 2.35), (-.22, .30, 1.70), (.38, .24, 2.90), (.95, .29, 1.95), (1.55, .26, 1.45), (2.08, .24, 2.20), (2.60, .28, 1.05)]
    towers, wins, tops = [], [], []
    for i, (x, w, h) in enumerate(rows):
        z = (-.22, .12, -.05)[i % 3]
        towers.append(box(w, h / 2 + .05, .24, .025, (x, h / 2 - .05, z)))
        n = int((h - .25) / .20)
        for r in range(n):
            for c in (-1, 0, 1):
                if rng.rand() < .62:
                    wins.append(box(w * .20, .055, .02, .008, (x + c * w * .56, .22 + r * .20, z + .245)))
        if i in (3, 5, 8):
            tops.append(cap((x, h, z), (x, h + .34, z), .014))
            tops.append(sphere(.030, (x, h + .36, z)))
    lots = SDF(lambda p: np.min(np.stack([w.f(p) for w in wins]), 0))
    return Thing('city', [Part(union(*towers), NAVY, tris=900, res=190), Part(lots, GLOW, tris=2200, res=230), Part(union(*tops), RED, tris=160, res=150)], {}, wide=2.9)


ALL = {f.__name__: f for f in (boy, angler, soldier, helmet, hat, fullmoon, grandpa, wick, table, kid, granny, sitter, girl, hen, sewing, radio, thermos, city, apple, leaf, well, frog)}
