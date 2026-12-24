"""The people of the village, on the day the circus came. One body, many clothes; each has to be
known from far away by a hat, a beard or what is in their hands.
"""
import numpy as np

import things
from family import (CREAM, EARTH, GREY, HAIR, LEAF, LINEN, NAVY, OLIVE, PINK, RED, SKIN, STEEL, WOOD, YELLOW, cheeks, dots, head, shut_eyes, smile)
from sdf import (F, SDF, Part, Thing, bez, box, cap, cone, cyl, disc_z, ell, extrude, half, lathe, rcone, sphere, torus, torus_z, tube, union,
                 MAIN, LIGHT, DARK, INK, GLOW, BLUSH)
from things import skin

STRAW = CREAM


def cap_hair(y, r=.29, z=0., back=1.05, brow=.17):
    """short hair, cut around the face"""
    return ell(r * back, r * 1.05, r * 1.04, (0, y + .035, z - .03)).cut(ell(r * 1.2, r * 1.2, r * 1.03, (0, y - brow, z + .22)), .03)


def bun_hair(y, r=.27, z=0.):
    hair = ell(r * 1.07, r * 1.05, r * 1.06, (0, y + .035, z - .03)).cut(ell(r * 1.24, r * 1.25, r * 1.0, (0, y - .13, z + .21)), .03)
    side = tube(bez([(0, y + r * 1.02, z + .10), (.16, y + r * .88, z + .20), (.235, y + .06, z + .10)], 7), [.05, .06, .05]).mx()
    return union(hair, side, sphere(.115, (0, y + .17, z - .25)), k=.04)


def straw_hat(y, r=.46):
    """a cone of straw against the sun"""
    return lathe([(.0, y + .30), (.10, y + .25), (r * .62, y + .08), (r, y - .035), (r, y - .06), (r * .6, y + .035), (.02, y + .22)]) if False else cone(r, .03, .14, .02, (0, y + .10, 0)).cut(cone(r - .03, .01, .14, .01, (0, y + .055, 0)), .01)


def arm(p, r=(.085, .075, .064), n=8):
    return tube(bez(p, n), list(r))


ARMS = {  # shoulder, elbow, hand; for the right side of the body, x > 0
    'down': [(.18, 0, 0), (.36, -.18, .03), (.35, -.36, .07)],
    'front': [(.18, 0, 0), (.36, -.16, .10), (.16, -.24, .33)],
    'up': [(.18, 0, 0), (.36, .10, .06), (.42, .40, .10)],
    'hold': [(.18, 0, 0), (.38, -.14, .08), (.30, -.10, .34)],
    'side': [(.18, 0, 0), (.42, -.02, .02), (.66, .03, .03)],
}


def person(name, *, s=1., fat=0., legs='trousers', leg=NAVY, top=MAIN, robe=0., left='down', right='down', hair=HAIR, style='short', face='open', shoes=INK, extra=(), beard=None, belly=0., sleeve=1., belt=None, apron=None, wide=.5, tris=1., head_r=.28, neck_y=1.18):
    f = 1 + fat
    y = neck_y
    if robe:                                            # a long gown
        low = y - .16 - robe
        body = union(cone(.27 * f + .06 * robe, .165 * f, (y - low) / 2, .05, (0, (y + low) / 2 - .05, 0)), ell(.21 * f, .15, .155 * f, (0, y - .10, 0)), k=.07)
    else:
        body = union(cone(.245 * f, .165 * f, .24, .06, (0, y - .34, 0)), ell(.205 * f, .15, .16 * f, (0, y - .12, 0)), k=.07)
    if belly:
        body = body.u(ell(.26 * f + belly * .5, .24, .24 * f + belly, (0, y - .38, belly * .35)), .08)
    parts = []
    hands = []
    for side, kind in ((-1, left), (1, right)):
        pts = [(x * (1 + fat * .5) * side, y - .13 + yy, zz) for x, yy, zz in (ARMS[kind] if isinstance(kind, str) else kind)]
        q = bez(pts, 8)
        cut = max(3, int(round(len(q) * sleeve)))
        body = body.u(tube(q[:cut], [.088, .078, .070]), .05)
        if cut < len(q):
            hands.append(tube(q[cut - 2:], [.054, .050, .046]))
        hands.append(sphere(.058, tuple(np.array(pts[-1]) * 1.0 + np.array([0, -.03, .02]))))
    parts.append(Part(body, top, tris=int(1050 * tris), res=112))
    if not robe or robe < .5:
        if legs == 'skirt':
            parts.append(Part(cone(.31 * f, .20 * f, .24, .04, (0, y - .72, 0)), leg, tris=420, res=80))
            parts.append(Part(cap((.09, .42, 0), (.095, .10, 0), .056).mx(), SKIN, tris=110, res=46))
        elif legs == 'shorts':
            parts.append(Part(union(cone(.225 * f, .20 * f, .11, .03, (0, y - .60, 0)), rcone((.11, y - .64, 0), (.115, y - .78, 0), .11, .118).mx(), k=.05), leg, tris=360, res=80))
            parts.append(Part(rcone((.108, y - .72, 0), (.10, .14, 0), .076, .058).mx(), SKIN, tris=220, res=70))
        else:
            parts.append(Part(union(cone(.23 * f, .21 * f, .10, .03, (0, y - .60, 0)), rcone((.118 * f, y - .62, 0), (.115 * f, .13, 0), .118 * f, .088).mx(), k=.05), leg, tris=460, res=90))
    parts.append(Part(ell(.082, .058, .135, (.112 * f, .055, .045)).mx(), shoes, tris=150, res=52))
    if hands:
        parts.append(Part(union(*hands, cyl(.07, .06, .02, (0, y + .02, 0)), k=.02), SKIN, tris=300, res=90))
    if belt is not None:
        parts.append(Part(SDF(lambda p, b=body: np.maximum(b.f(p) - F(.020), np.abs(p[:, 1] - F(y - .47)) - F(.036))), belt, tris=260, res=80))
    if apron is not None:
        parts.append(Part(skin(body, SDF(lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) - F(.17 * f) - F(.05) * (F(1.0) - p[:, 1]), np.maximum(p[:, 1] - F(y - .20), F(y - .86) - p[:, 1])), -p[:, 2] + F(.02))), .018), apron, tris=440, res=96))
    hy = y + head_r * .93
    parts.append(Part(head(hy, head_r, .01), SKIN, tris=600, res=88))
    if style == 'short':
        parts.append(Part(cap_hair(hy, head_r), hair, tris=520, res=92))
    elif style == 'bun':
        parts.append(Part(bun_hair(hy, head_r), hair, tris=720, res=104))
    elif style == 'braid':
        b = union(cap_hair(hy, head_r), tube(bez([(.05, hy - .02, -.27), (.16, hy - .22, -.26), (.20, hy - .46, -.10)], 9), [.062, .052, .030]), k=.03)
        parts.append(Part(b, hair, tris=660, res=104))
    elif style == 'bald':
        parts.append(Part(torus(head_r * .95, .062, (0, hy + .015, -.025)).cut(half('z', -.03, -1), .075), hair, tris=320, res=74))
    e = head_r / .28
    if face == 'open':
        parts += [dots(.10 * e, hy + .01, .262 * e, .029 * e), smile(hy - .11 * e, .262 * e, .058 * e, .028, .012)]
    elif face == 'shut':
        parts += [shut_eyes(.10 * e, hy + .005, .262 * e, .048, .013), smile(hy - .11 * e, .262 * e, .058 * e, .028, .012)]
    elif face == 'sing':
        parts += [dots(.10 * e, hy + .02, .262 * e, .029 * e), Part(ell(.045, .055, .03, (0, hy - .12 * e, .262 * e)), INK, tris=80, res=40)]
    elif face == 'glasses':
        parts += [dots(.10 * e, hy + .01, .268 * e, .024 * e), smile(hy - .11 * e, .262 * e, .05 * e, .022, .012), Part(union(torus_z(.078, .012, (.10 * e, hy + .01, .285 * e)).mx(), cap((-.03, hy + .02, .295 * e), (.03, hy + .02, .295 * e), .010), cap((.175 * e, hy + .02, .27 * e), (.27 * e, hy + .03, .05), .010).mx()), INK, tris=260, res=90)]
    elif face == 'blind':
        parts += [smile(hy - .11 * e, .262 * e, .055 * e, .024, .012), Part(union(ell(.075, .062, .03, (.10 * e, hy + .01, .262 * e)).mx(), cap((-.04, hy + .02, .275 * e), (.04, hy + .02, .275 * e), .012), cap((.16 * e, hy + .02, .25 * e), (.27 * e, hy + .03, .05), .010).mx()), INK, tris=240, res=80)]
    parts.append(cheeks(.165 * e, hy - .06, .225 * e, .046))
    if beard is not None:
        if beard == 'long':
            parts.append(Part(union(ell(.10, .16, .07, (0, hy - .28, .235)), ell(.13, .035, .05, (0, hy - .075, .265)), k=.04), GREY, tris=260, res=66))
        elif beard == 'tache':
            parts.append(Part(tube(bez([(0, hy - .055, .285), (.07, hy - .065, .285), (.135, hy - .02, .255)], 6), [.022, .026, .012]).mx(), hair, tris=130, res=50))
        else:
            parts.append(Part(ell(.17, .11, .10, (0, hy - .16, .17)).cut(ell(.075, .035, .1, (0, hy - .11, .26)), .01), hair, tris=240, res=66))
    parts += list(extra(y, hy, head_r) if callable(extra) else extra)
    if s != 1.:
        for p in parts:
            p.sdf = p.sdf.sc(s)
            p.nrm = None if p.nrm is None else p.nrm
    return Thing(name, parts, {}, wide=wide * s)


def brother():
    """twelve years old, always in a hurry"""
    return person('brother', neck_y=1.10, legs='shorts', sleeve=.45, left='down', right='down', head_r=.28,
                  extra=lambda y, h, r: [Part(ell(.12, .05, .10, (.05, h + .27, .13)).rz(0), HAIR, tris=120, res=50), Part(box(.055, .06, .02, .01, (.10, y - .28, .165)), LINEN, tris=70, res=36)])


def blink():
    """the moment the picture is taken"""
    return person('blink', neck_y=1.10, legs='shorts', sleeve=.45, left='down', right='down', head_r=.28, face='shut',
                  extra=lambda y, h, r: [Part(ell(.12, .05, .10, (.05, h + .27, .13)).rz(0), HAIR, tris=120, res=50), Part(box(.055, .06, .02, .01, (.10, y - .28, .165)), LINEN, tris=70, res=36)])


def flyer():
    """the same boy for three seconds: arms up, holding on to an umbrella"""
    return person('flyer', neck_y=1.10, legs='shorts', sleeve=.45, left=[(.18, 0, 0), (.30, .26, .08), (.05, .52, .14)], right=[(.18, 0, 0), (.30, .26, .08), (.05, .46, .14)], face='sing',
                  extra=lambda y, h, r: [Part(ell(.12, .05, .10, (.05, h + .27, .13)), HAIR, tris=120, res=50)])


def mother():
    return person('mother', style='bun', left='front', right='front', apron=LINEN, legs='trousers', leg=NAVY,
                  extra=lambda y, h, r: [Part(cone(.17, .23, .085, .02, (0, y - .42, .42)).cut(cone(.15, .21, .085, .02, (0, y - .37, .42)), .01), WOOD, tris=300, res=70), Part(union(sphere(.085, (.07, y - .31, .43)), sphere(.08, (-.07, y - .315, .40)), sphere(.075, (.0, y - .30, .50))), LEAF, tris=240, res=60)])


def father():
    return person('father', fat=.12, belt=RED, beard='tache', left='down', right='down', sleeve=.55, legs='trousers', leg=NAVY,
                  extra=lambda y, h, r: [Part(torus(r * .98, .040, (0, h + .10, -.01)).rx(-8), LINEN, tris=240, res=70), Part(union(ell(.06, .04, .05, (.0, h + .13, -.31)), cap((.02, h + .11, -.32), (.10, h - .02, -.36), .026)), LINEN, tris=120, res=50)])


def lamplighter():
    """thin and old, with a flame on a stick"""
    return person('lamplighter', fat=-.10, robe=.42, hair=GREY, beard='long', face='shut', style='bald', left='down', right='up', legs='trousers', belt=WOOD,
                  extra=lambda y, h, r: [Part(straw_hat(h + .17, .43), CREAM, tris=420, res=90), Part(cap((.44, .55, .12), (.42, 2.35, .12), .018), WOOD, tris=90, res=150), Part(ell(.045, .085, .045, (.42, 2.44, .12)), GLOW, tris=110, res=46)], wide=.55)


def fishman():
    """round, with a hat like a roof"""
    return person('fishman', fat=.30, belly=.10, sleeve=.35, apron=LINEN, top=MAIN, left='hold', right='front', beard='stubble',
                  extra=lambda y, h, r: [Part(straw_hat(h + .15, .52), CREAM, tris=460, res=96), Part(union(ell(.055, .15, .10, (-.42, y - .42, .42)).rx(18), ell(.02, .09, .10, (-.42, y - .60, .37))), STEEL, tris=240, res=60)], wide=.6)


def singer():
    """white sleeves to the ground, and a whole garden on her head"""
    ys = lambda y: [Part(union(tube(bez([(.50, y - .10, .12), (.60, y - .40, .14), (.52, y - .78, .12)], 7), [.09, .11, .12])).mx(), LINEN, tris=420, res=100)]
    return person('singer', robe=.80, style='bun', face='sing', left='side', right='side', legs='trousers', belt=YELLOW,
                  extra=lambda y, h, r: ys(y) + [Part(torus(r * .92, .05, (0, h + .17, .02)).rx(-14), YELLOW, tris=260, res=80), Part(union(*[sphere(.055, (r * .98 * np.sin(a), h + .30 - .05 * abs(a), .02 + r * .75 * np.cos(a))) for a in np.linspace(-1.25, 1.25, 7)]), RED, tris=420, res=90), Part(union(*[sphere(.04, (r * .86 * np.sin(a), h + .385 - .06 * abs(a), .02 + r * .62 * np.cos(a))) for a in np.linspace(-1.0, 1.0, 6)]), PINK, tris=300, res=80), Part(union(cap((.27, h - .02, .06), (.29, h - .30, .08), .014), sphere(.03, (.29, h - .32, .08))).mx(), YELLOW, tris=140, res=60)], wide=.7)


def teacher():
    return person('teacher', fat=-.06, robe=.86, face='glasses', left='down', right='hold', legs='trousers',
                  extra=lambda y, h, r: [Part(box(.13, .025, .17, .01, (.27, y - .24, .40)).rx(8), RED, tris=90, res=46), Part(box(.12, .018, .155, .005, (.27, y - .215, .405)).rx(8), LINEN, tris=70, res=46)])


def photoman():
    """he took the camera everywhere"""
    return person('photoman', left='front', right='up', style='short', beard='tache', legs='trousers', leg=EARTH, belt=None,
                  extra=lambda y, h, r: [Part(union(ell(.31, .10, .30).rz(-9).t(.035, h + .20, -.02), ell(.13, .05, .12, (.0, h + .27, -.02)), k=.05), INK, tris=260, res=70), Part(skin(cone(.245, .165, .24, .06, (0, y - .34, 0)).u(ell(.205, .15, .16, (0, y - .12, 0)), .07), SDF(lambda p: np.maximum(np.abs(p[:, 0]) * F(-1) + F(.07), F(y - .56) - p[:, 1])), .022), EARTH, tris=520, res=100), Part(sphere(.05, (.42, y + .26, .12)), RED, tris=80, res=40)])


def mahout():
    """he talks to the elephant"""
    return person('mahout', left='down', right='up', beard='stubble', legs='trousers', leg=LINEN, belt=YELLOW, sleeve=.4, style='short',
                  extra=lambda y, h, r: [Part(union(torus(r * .86, .085, (0, h + .13, -.01)).rx(-10), torus(r * .60, .08, (0, h + .22, -.02)).rx(12), ell(.15, .09, .15, (0, h + .27, -.02)), k=.02), RED, tris=560, res=96), Part(sphere(.035, (0, h + .19, .30)), YELLOW, tris=60, res=36), Part(cap((.44, y + .05, .12), (.44, y + .62, .12), .020), WOOD, tris=80, res=90)])


def acrobat():
    """she walks on a rope as if it were a street"""
    par = lambda y: [Part(cone(.40, .03, .10, .012, (.70, y + .62, .05)).cut(cone(.38, .01, .10, .01, (.70, y + .59, .05)), .008), RED, tris=420, res=96), Part(cap((.70, y - .08, .05), (.70, y + .74, .05), .014), WOOD, tris=70, res=90)]
    return person('acrobat', fat=-.10, style='bun', left='side', right='side', sleeve=.3, legs='shorts', leg=MAIN, shoes=RED,
                  extra=lambda y, h, r: par(y) + [Part(union(*[ell(.13, .045, .10, (.25 * np.sin(a), y - .56, .25 * np.cos(a))).rz(0) for a in np.linspace(0, 2 * np.pi, 10)[:-1]], k=.03), LINEN, tris=520, res=100), Part(union(sphere(.05, (.12, h + .24, .13)), sphere(.05, (.03, h + .27, .14))), PINK, tris=140, res=50)], wide=.8)


def clown():
    return person('clown', fat=.22, belly=.08, left='up', right='front', legs='trousers', leg=YELLOW, style='none', shoes=RED, head_r=.29,
                  extra=lambda y, h, r: [Part(sphere(.062, (0, h - .03, .30)), RED, tris=120, res=46), Part(union(*[sphere(.105, (.27, h + .02 + .12 * i, -.05 - .05 * i)) for i in range(2)], k=.03).mx(), RED, tris=360, res=80), Part(cone(.15, .012, .19, .012).rz(-10).t(.06, h + .42, -.03), MAIN, tris=200, res=70), Part(sphere(.05, (.10, h + .62, -.03)), YELLOW, tris=80, res=40), Part(union(*[ell(.10, .045, .09, (.20 * np.sin(a), y + .0, .20 * np.cos(a))) for a in np.linspace(0, 2 * np.pi, 9)[:-1]], k=.02), LINEN, tris=460, res=90), Part(union(*[sphere(.04, (0, y - .24 - .15 * i, .235 + .045 * i)) for i in range(3)]), RED, tris=180, res=60)], wide=.6)


def landlady():
    """the teahouse is hers, and so is the last word"""
    pot = lambda y: [Part(union(ell(.125, .105, .125, (.02, y - .30, .43)), cyl(.05, .02, .01, (.02, y - .19, .43)), sphere(.022, (.02, y - .155, .43)), tube(bez([(-.09, y - .31, .43), (-.17, y - .28, .43), (-.20, y - .19, .43)], 6), [.032, .026, .018]), tube(bez([(.13, y - .24, .43), (.23, y - .24, .43), (.21, y - .36, .43), (.13, y - .36, .43)], 8), .016), k=.015), NAVY, tris=460, res=90)]
    return person('landlady', robe=.88, style='bun', left='front', right='front', legs='trousers', fat=.10, belt=None,
                  extra=lambda y, h, r: pot(y) + [Part(union(sphere(.045, (.17, h + .22, .10)), sphere(.045, (.23, h + .16, .09)), sphere(.04, (.20, h + .25, .03))), RED, tris=180, res=60)])


def postman():
    """a green cap and a bag that is never full"""
    return person('postman', left='down', right='hold', legs='trousers', leg=LEAF, top=LEAF, belt=INK,
                  extra=lambda y, h, r: [Part(union(ell(.285, .11, .28, (0, h + .19, -.01)), torus(.25, .04, (0, h + .13, -.01)), k=.03), LEAF, tris=320, res=80), Part(ell(.17, .02, .13, (0, h + .115, .25)).rx(10), INK, tris=90, res=50), Part(sphere(.03, (0, h + .19, .275)), YELLOW, tris=60, res=30), Part(box(.17, .15, .08, .03, (-.26, y - .52, .06)).ry(-12), EARTH, tris=150, res=56), Part(cap((-.24, y - .40, .10), (.14, y - .02, .13), .020) | cap((-.24, y - .40, .02), (.13, y - .02, -.12), .020), EARTH, tris=130, res=90), Part(box(.10, .012, .07, .004, (.29, y - .22, .42)).rx(20), LINEN, tris=50, res=40)])


def fiddler():
    """he can't see, so he knows everybody by their step"""
    fid = lambda y: [Part(cyl(.065, .075, .01, (-.10, y - .55, .30)).rx(0), WOOD, tris=160, res=56), Part(cap((-.10, y - .50, .30), (-.06, y + .42, .24), .017), WOOD, tris=90, res=110), Part(cap((-.40, y - .44, .37), (.34, y - .30, .40), .012), WOOD, tris=60, res=90), Part(cap((-.05, y + .28, .25), (.04, y + .29, .25), .012) | cap((-.05, y + .36, .25), (.04, y + .37, .25), .012), WOOD, tris=80, res=50)]
    return person('fiddler', robe=.88, face='blind', hair=GREY, style='bald', left=[(.18, 0, 0), (.36, -.10, .10), (.08, .16, .26)], right=[(.18, 0, 0), (.42, -.22, .12), (.34, -.20, .38)], legs='trousers', extra=lambda y, h, r: fid(y))


def tot():
    """three years old, hair tied up like an onion"""
    return person('tot', s=.72, neck_y=.86, legs='shorts', leg=RED, left='up', right='up', sleeve=.5, style='none', head_r=.33, face='open',
                  extra=lambda y, h, r: [Part(ell(r * .98, r * .40, r * .95, (0, h + r * .62, -.02)), HAIR, tris=260, res=70), Part(union(ell(.05, .10, .05, (0, h + r * 1.12, -.02)), ell(.09, .03, .05, (0, h + r * 1.26, -.02)), k=.02), HAIR, tris=160, res=50), Part(torus(.05, .022, (0, h + r * 1.03, -.02)), RED, tris=90, res=40)], wide=.4)


def schoolkid():
    return person('schoolkid', s=.86, neck_y=1.02, legs='shorts', left='down', right='up', sleeve=.5, style='short', head_r=.29,
                  extra=lambda y, h, r: [Part(box(.15, .16, .07, .03, (0, y - .30, -.24)), EARTH, tris=130, res=50), Part(tube(bez([(.12, y - .10, .14), (.03, y - .19, .19), (-.10, y - .10, .14)], 7), [.035, .045, .035]), RED, tris=140, res=56)], wide=.45)


def porter():
    """two baskets on a pole"""
    pole = lambda y: [Part(tube(bez([(-.02, y + .02, -.98), (.17, y + .22, .0), (-.02, y + .02, .98)], 10), .026), WOOD, tris=160, res=150)] + [Part(union(cone(.15, .22, .13, .02, (.02, y - .72, z)).cut(cone(.13, .20, .13, .02, (.02, y - .68, z)), .01), cap((.02, y + .02, z), (.20, y - .58, z), .008), cap((.02, y + .02, z), (-.16, y - .58, z), .008)), CREAM, tris=320, res=90) for z in (-.96, .96)] + [Part(union(*[sphere(.085, (.02 + .09 * np.sin(a), y - .59, z + .09 * np.cos(a))) for a in (0, 2.1, 4.2)]), c, tris=260, res=60) for z, c in ((-.96, YELLOW), (.96, RED))]
    return person('porter', left='down', right=[(.18, 0, 0), (.34, .06, .10), (.18, .30, .16)], legs='trousers', leg=NAVY, sleeve=.4, belt=LINEN, extra=lambda y, h, r: pole(y) + [Part(straw_hat(h + .16, .44), CREAM, tris=420, res=90)], wide=1.0)


def dog():
    body = union(ell(.20, .19, .34, (0, .46, -.04)), ell(.17, .17, .20, (0, .50, .22)), k=.08)
    legs = union(*[rcone((x, .42, z), (x, .08, z + .02), .075, .055) for x in (-.11, .11) for z in (-.26, .22)], *[ell(.055, .04, .075, (x, .04, z + .04)) for x in (-.11, .11) for z in (-.26, .22)], k=.03)
    hd = union(ell(.19, .175, .18, (0, .80, .34)), ell(.10, .085, .15, (0, .745, .50)), k=.05)
    neck = cap((0, .55, .22), (0, .74, .32), .11)
    ears = ell(.055, .13, .045, (.17, .80, .30)).rz(16).mx()
    tail = tube(bez([(0, .52, -.36), (0, .72, -.52), (0, .86, -.40), (.02, .78, -.30)], 9), [.05, .05, .045, .03])
    parts = [Part(union(body, legs, hd, neck, tail, k=.05), MAIN, tris=1500, res=140), Part(ears, DARK, tris=220, res=60), Part(ell(.045, .035, .03, (0, .775, .645)), INK, tris=70, res=36), dots(.075, .845, .505, .024), Part(ell(.12, .10, .10, (0, .40, .30)), LIGHT, tris=120, res=46)]
    return Thing('dog', parts, {}, wide=.45)


def goose():
    body = union(ell(.21, .19, .31, (0, .40, -.02)), ell(.08, .07, .14, (0, .50, -.32)).rx(24), k=.08)
    neck = tube(bez([(0, .46, .20), (0, .62, .34), (0, .86, .20), (0, 1.02, .27)], 10), [.095, .07, .055, .06])
    hd = ell(.082, .078, .10, (0, 1.05, .30))
    beak = ell(.045, .028, .085, (0, 1.03, .42))
    knob = sphere(.034, (0, 1.10, .375))
    wing = ell(.055, .12, .22, (.185, .42, -.05)).rx(-8).mx()
    feet = union(cap((.075, .26, 0), (.08, .05, .02), .020), ell(.055, .014, .075, (.08, .018, .06))).mx()
    return Thing('goose', [Part(union(body, neck, hd, k=.05), LINEN, tris=1100, res=130), Part(wing, LINEN, tris=260, res=70), Part(beak | knob, YELLOW, tris=160, res=50), Part(feet, YELLOW, tris=220, res=60), dots(.062, 1.075, .345, .017)], {}, wide=.4)


ALL = [brother, blink, flyer, mother, father, lamplighter, fishman, singer, teacher, photoman, mahout, acrobat, clown, landlady, postman, fiddler, tot, schoolkid, porter, dog, goose]
