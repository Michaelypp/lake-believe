"""Who has come to look, now that the village is out of the water: people of today, with phones, helmets
and folding stools. And two from back then who missed each other by half an hour.
"""
import numpy as np

from family import CREAM, EARTH, GREY, HAIR, LEAF, LINEN, NAVY, OLIVE, PINK, RED, SKIN, STEEL, WOOD, YELLOW
from sdf import (F, SDF, Part, Thing, bez, box, cap, cone, cyl, disc_z, ell, extrude, half, lathe, rcone, sphere, torus, torus_z, tube, union,
                 MAIN, LIGHT, DARK, INK, GLOW, BLUSH)
from things import skin
from villagers import person


def seated(name, seat=WOOD, leg=NAVY, shoes=INK, stool=True, **k):
    """somebody sitting down: the same body, with the knees in front of it"""
    t = person(name, neck_y=1.07, leg=leg, shoes=shoes, **k)
    f = 1 + k.get('fat', 0.)
    thigh = tube(bez([(.10 * f, .50, .02), (.13 * f, .54, .22), (.125 * f, .50, .37)], 7), [.120, .112, .098]).mx()
    shin = tube(bez([(.125 * f, .50, .36), (.13 * f, .30, .39), (.125 * f, .12, .37)], 6), [.092, .078, .072]).mx()
    t.parts[1:3] = [Part(union(cone(.225 * f, .20 * f, .08, .03, (0, .47, 0)), thigh, shin, k=.05), leg, tris=560, res=96), Part(ell(.080, .056, .130, (.128 * f, .055, .415)).mx(), shoes, tris=150, res=52)]
    if stool:
        t.parts += [Part(box(.19, .025, .17, .015, (0, .385, .0)), seat, tris=90, res=50), Part(union(cap((.15, .38, .13), (.17, .02, -.15), .014), cap((.15, .38, -.13), (.17, .02, .15), .014)).mx(), STEEL, tris=180, res=70)]
    return t


def mothersit():
    """at the table"""
    return seated('mothersit', stool=False, style='bun', left='front', right='hold', apron=LINEN,
                  extra=lambda y, h, r: [Part(union(cap((.30, y - .20, .34), (.10, y - .10, .56), .008), cap((.33, y - .20, .34), (.13, y - .10, .56), .008)), WOOD, tris=80, res=70)])


def fathersit():
    return seated('fathersit', stool=False, fat=.12, belt=RED, beard='tache', left='hold', right='hold', sleeve=.55,
                  extra=lambda y, h, r: [Part(torus(r * .98, .040, (0, h + .10, -.01)).rx(-8), LINEN, tris=240, res=70), Part(cone(.055, .10, .040, .01, (-.33, y - .20, .38)), LINEN, tris=120, res=46)])


def brothersit():
    return seated('brothersit', stool=False, left='hold', right='front', sleeve=.45, leg=NAVY,
                  extra=lambda y, h, r: [Part(ell(.12, .05, .10, (.05, h + .27, .13)), HAIR, tris=120, res=50), Part(box(.055, .06, .02, .01, (.10, y - .28, .165)), LINEN, tris=70, res=36), Part(cone(.055, .10, .040, .01, (-.31, y - .18, .37)), LINEN, tris=120, res=46)])


def grannysit():
    """sixty years later, on the same seat"""
    return seated('grannysit', stool=False, style='bun', hair=GREY, face='shut', left='front', right='front', fat=.04,
                  extra=lambda y, h, r: [Part(union(sphere(.115, (0, h + .17, -.25)), torus(.085, .03, (0, h + .15, -.23)), k=.03), GREY, tris=300, res=60), Part(cap((-.17, h + .19, -.26), (.17, h + .16, -.24), .014), WOOD, tris=70, res=50), Part(torus(.12, .036, (0, y + .0, .01)).rx(6), MAIN, tris=180, res=50)])


def bunch(at, n=7, r=.105, s=.052, col=RED, seed=0):
    """a bunch of flowers"""
    a = np.arange(n) * 2.4 + seed
    q = [(at[0] + np.sin(i) * r * np.sqrt(j / n), at[1] + .03 * np.cos(i * 2), at[2] + np.cos(i) * r * np.sqrt(j / n)) for j, i in enumerate(a)]
    return [Part(union(*[sphere(s, p) for p in q[::2]]), col, tris=260, res=70), Part(union(*[sphere(s * .95, p) for p in q[1::2]]), PINK if col != PINK else LINEN, tris=220, res=70),
            Part(union(cone(.10, .025, .10, .01, (at[0], at[1] - .10, at[2])).rx(0), *[ell(.045, .014, .045, (at[0] + .11 * np.sin(i), at[1] - .02, at[2] + .11 * np.cos(i))) for i in (0, 1.6, 3.1, 4.7)], k=.01), LEAF, tris=220, res=60)]


def streamer():
    """three people are watching him"""
    stick = lambda y: [Part(cap((.30, y - .02, .36), (.36, y + .34, .78), .013), INK, tris=80, res=80),
                       Part(box(.085, .15, .012, .010).rx(-16).t(.37, y + .47, .82), INK, tris=110, res=60), Part(box(.074, .136, .006, .006).rx(-16).t(.37, y + .463, .803), GLOW, tris=60, res=60),
                       Part(torus_z(.155, .016).rx(-16).t(.37, y + .47, .835), GLOW, tris=220, res=80)]
    return person('streamer', left='up', right=[(.18, 0, 0), (.38, -.10, .12), (.30, .08, .34)], face='sing', legs='trousers', leg=NAVY, shoes=LINEN,
                  extra=lambda y, h, r: stick(y) + [Part(torus(.17, .062, (0, y + .015, -.06)).rx(-22), DARK, tris=260, res=70),
                                                    Part(tube(bez([(-r * 1.05, h, 0), (-r * .95, h + r * 1.25, 0), (r * .95, h + r * 1.25, 0), (r * 1.05, h, 0)], 12), .026), RED, tris=180, res=80), Part(union(cyl(.085, .035, .02).rz(90).t(r * 1.10, h - .01, 0)).mx(), RED, tris=180, res=60),
                                                    Part(box(.09, .06, .015, .01, (0, y - .36, .20)), DARK, tris=60, res=40)], wide=.7)


def oldlady():
    """she waited at the well, once. She has brought a stool this time"""
    return seated('oldlady', seat=RED, style='bun', hair=GREY, face='shut', left='front', right='front', leg=NAVY, fat=.06,
                  extra=lambda y, h, r: [Part(union(sphere(.105, (0, h + .17, -.25)), torus(.08, .026, (0, h + .15, -.23)), k=.02), GREY, tris=260, res=60), Part(cap((-.15, h + .18, -.25), (.15, h + .16, -.24), .012), RED, tris=60, res=46),
                                         Part(torus(.125, .038, (0, y + .00, .01)).rx(6), LINEN, tris=200, res=56), Part(union(box(.13, .085, .05, .025, (0, y - .43, .30)), k=0), EARTH, tris=130, res=50), Part(tube(bez([(-.08, y - .36, .30), (0, y - .20, .33), (.08, y - .36, .30)], 7), .010), EARTH, tris=90, res=56)])


def oldman():
    """he can't find his door"""
    return person('oldman', left='down', right='hold', style='short', hair=GREY, face='open', legs='trousers', leg=EARTH, neck_y=1.12, beard=None,
                  extra=lambda y, h, r: [Part(union(ell(.275, .085, .275, (0, h + .205, -.015)), ell(.15, .022, .13).rx(8).t(0, h + .155, .24), k=.03), NAVY, tris=320, res=80),
                                         Part(skin(union(cone(.245, .165, .24, .06, (0, y - .34, 0)), ell(.205, .15, .16, (0, y - .12, 0)), k=.07), SDF(lambda p: np.maximum(F(.055) - np.abs(p[:, 0]) - F(10.) * np.clip(-p[:, 2], 0, 1), np.maximum(p[:, 1] - F(y - .02), F(y - .60) - p[:, 1]))), .020), OLIVE, tris=520, res=100),
                                         Part(union(cap((.30, .02, .44), (.30, y - .22, .36), .020), tube(bez([(.30, y - .22, .36), (.30, y - .10, .35), (.30, y - .10, .47), (.30, y - .17, .48)], 8), .020), k=.0), WOOD, tris=240, res=100),
                                         Part(ell(.055, .018, .025).rz(-8).t(.10, h + .085, .262).mx(), GREY, tris=90, res=46)])


def bride():
    veil = lambda y, h, r: Part(union(ell(.33, .30, .30, (0, h + .06, -.07)), cone(.42, .27, .46, .05, (0, h - .42, -.20)), k=.10).cut(ell(.40, 1.6, .44, (0, h - .30, .22)), .03), LINEN, tris=620, res=110)
    return person('bride', robe=.84, style='bun', top=MAIN, left='front', right='front', sleeve=.35, shoes=LINEN,
                  extra=lambda y, h, r: bunch((0, y - .27, .36)) + [veil(y, h, r), Part(union(cone(.50, .20, .36, .05, (0, .42, 0)), k=0), MAIN, tris=520, res=100), Part(union(*[sphere(.036, (r * .9 * np.sin(a), h + .235 - .03 * abs(a), .05 + r * .82 * np.cos(a))) for a in np.linspace(-.9, .9, 5)]), PINK, tris=220, res=70)], wide=.6)


def groom():
    return person('groom', left='down', right='front', top=NAVY, legs='trousers', leg=NAVY, style='short',
                  extra=lambda y, h, r: [Part(skin(union(cone(.245, .165, .24, .06, (0, y - .34, 0)), ell(.205, .15, .16, (0, y - .12, 0)), k=.07), SDF(lambda p: np.maximum(np.abs(p[:, 0]) - F(.065) * (p[:, 1] - F(y - .44)) / F(.36), np.maximum(F(y - .44) - p[:, 1], -p[:, 2]))), .016), LINEN, tris=260, res=90),
                                         Part(union(ell(.055, .036, .022, (.05, y - .035, .175)).mx(), sphere(.020, (0, y - .035, .185)), k=.01), RED, tris=130, res=46), Part(ell(.12, .05, .10).rz(14).t(-.07, h + .265, .12), HAIR, tris=100, res=46), Part(sphere(.032, (-.13, y - .18, .165)), RED, tris=60, res=30)])


def snapper():
    """he does weddings"""
    return person('snapper', top=INK, left='hold', right=[(.18, 0, 0), (.40, .04, .10), (.17, .28, .33)], legs='trousers', leg=OLIVE, shoes=LINEN, face='open', beard='stubble',
                  extra=lambda y, h, r: [Part(union(box(.135, .085, .055, .02, (.03, h + .01, .37)), box(.05, .035, .04, .01, (.03, h + .10, .37)), k=.01), DARK, tris=220, res=60), Part(union(cyl(.066, .085, .012).rx(90).t(.03, h + .005, .49), k=0), INK, tris=180, res=56), Part(disc_z(.050, .006, .004, (.03, h + .005, .578)), GLOW, tris=70, res=36),
                                         Part(union(ell(.285, .13, .285, (0, h + .165, -.01)), ell(.13, .02, .12, (0, h + .09, -.29)), k=.03), MAIN, tris=320, res=80), Part(union(box(.19, .23, .085, .05, (0, y - .30, -.25)), box(.13, .09, .04, .025, (0, y - .38, -.35)), k=.02), MAIN, tris=260, res=70)], wide=.6)


def gauger():
    """she reads the water, and writes it down"""
    vest = lambda y: skin(union(cone(.245, .165, .24, .06, (0, y - .34, 0)), ell(.205, .15, .16, (0, y - .12, 0)), k=.07), SDF(lambda p: np.maximum(F(.022) - np.abs(p[:, 0]) - F(10.) * np.clip(-p[:, 2], 0, 1), F(y - .56) - p[:, 1])), .026)
    band = lambda y, at: SDF(lambda p, b=vest(y): np.maximum(b.f(p) - F(.010), np.abs(p[:, 1] - F(at)) - F(.024)))
    return person('gauger', top=LINEN, left='hold', right='front', style='braid', legs='trousers', leg=NAVY, shoes=YELLOW,
                  extra=lambda y, h, r: [Part(vest(y), MAIN, tris=640, res=110), Part(band(y, y - .30), LINEN, tris=260, res=96), Part(band(y, y - .44), LINEN, tris=260, res=96),
                                         Part(union(ell(.315, .24, .32, (0, h + .10, -.01)).cut(half('y', h + .10, 1), .01), cyl(.345, .014, .012, (0, h + .10, .02)), cap((0, h + .33, -.20), (0, h + .345, .15), .030), k=.02), YELLOW, tris=420, res=96),
                                         Part(box(.13, .17, .012, .008).rx(-50).t(-.20, y - .20, .40), WOOD, tris=80, res=50), Part(box(.11, .145, .008, .004).rx(-50).t(-.20, y - .188, .408), LINEN, tris=60, res=50), Part(union(cyl(.105, .16, .03, (.112, .15, .01))).mx(), YELLOW, tris=240, res=60)])


def hooker():
    """since five this morning, and not a bite"""
    rod = tube(bez([(.12, .72, .34), (.20, 1.12, .95), (.24, 1.62, 1.75), (.24, 1.50, 2.25)], 14), [.022, .018, .012, .006])
    return seated('hooker', seat=OLIVE, left='front', right='front', beard='stubble', leg=OLIVE, shoes=EARTH, fat=.18, belly=.05, hair=GREY,
                  extra=lambda y, h, r: [Part(union(ell(.27, .15, .27, (0, h + .19, -.01)), cone(.39, .27, .045, .02, (0, h + .12, 0)), k=.03), CREAM, tris=360, res=86), Part(rod, WOOD, tris=220, res=200), Part(cap((.24, 1.50, 2.25), (.24, -.45, 2.30), .005), LINEN, tris=40, res=200),
                                         Part(sphere(.05, (.24, -.42, 2.30)), RED, tris=70, res=30), Part(cone(.13, .17, .14, .02, (-.48, .15, .12)).cut(cone(.11, .15, .14, .02, (-.48, .20, .12)), .01), LIGHT, tris=240, res=60)], wide=1.0)


def ming():
    """he ran, and one shoe is wet"""
    return person('ming', left='down', right='hold', top=MAIN, legs='trousers', leg=NAVY, sleeve=.62, face='open',
                  extra=lambda y, h, r: bunch((.27, y - .10, .40), col=YELLOW, seed=1) + [Part(ell(.13, .052, .10).rz(-10).t(.06, h + .27, .12), HAIR, tris=110, res=46), Part(ell(.095, .066, .150, (-.118, .058, .048)), OLIVE, tris=120, res=46)])


def zhen():
    """seventeen, in her good dress"""
    tails = lambda y, h: Part(tube(bez([(.22, h - .06, -.10), (.27, h - .28, .02), (.17, y - .26, .17)], 8), [.056, .052, .030]).mx(), HAIR, tris=260, res=90)
    return person('zhen', left='front', right='front', top=MAIN, legs='skirt', leg=MAIN, style='short', sleeve=.45, neck_y=1.14, shoes=RED,
                  extra=lambda y, h, r: [tails(y, h), Part(union(sphere(.040, (.175, y - .24, .165))).mx(), RED, tris=120, res=40), Part(torus(.115, .030, (0, y + .0, .01)).rx(8), LINEN, tris=180, res=50), Part(ell(.17, .06, .11, (0, h + .215, .12)), HAIR, tris=140, res=50)])


def egret(name='egret', wing=None):
    """white, and in no hurry"""
    if wing is None:
        body = union(ell(.115, .125, .25, (0, .62, -.02)).rx(-14), ell(.05, .05, .14, (0, .55, -.27)).rx(-26), k=.05)
        neck = tube(bez([(0, .68, .18), (0, .78, .34), (0, .98, .12), (0, 1.13, .22)], 12), [.060, .040, .032, .040])
        legs = union(cap((.045, .52, .0), (.05, .28, -.03), .012), cap((.05, .28, -.03), (.05, .01, .01), .011), ell(.035, .008, .055, (.05, .008, .03))).mx()
        return Thing(name, [Part(union(body, neck, ell(.048, .045, .075, (0, 1.145, .25)), k=.03), LINEN, tris=620, res=120), Part(rcone((0, 1.14, .31), (0, 1.12, .52), .018, .004), YELLOW, tris=70, res=70), Part(legs, INK, tris=170, res=110)], {}, wide=.3)
    body = union(ell(.09, .085, .27, (0, 0, 0)), ell(.045, .03, .15, (0, .0, -.28)), tube(bez([(0, .02, .22), (0, .08, .33), (0, .09, .40)], 6), [.055, .045, .042]), k=.05)
    up = wing
    span = tube(bez([(.05, .03, .03), (.42, up * .55, .06), (.82, up, -.10)], 9), [.045, .035, .012])
    web = SDF(lambda p: np.maximum(np.abs(p[:, 1] - F(up) * np.clip(np.abs(p[:, 0]) / F(.82), 0, 1) ** F(1.15)) - F(.013), np.maximum(np.maximum(np.abs(p[:, 0]) - F(.80), p[:, 2] - F(.05)), F(-.26) + F(.20) * (np.abs(p[:, 0]) / F(.80)) ** 2 - p[:, 2])))
    legs = cap((.03, -.03, -.30), (.03, -.02, -.62), .010).mx()
    return Thing(name, [Part(union(body, span.mx(), k=.03).u(web, .02), LINEN, tris=760, res=150), Part(rcone((0, .09, .43), (0, .07, .62), .016, .004), YELLOW, tris=60, res=60), Part(legs, INK, tris=80, res=70)], {}, wide=.3)


def egretup():
    return egret('egretup', .42)


def egretdown():
    return egret('egretdown', -.26)


ALL = [mothersit, fathersit, brothersit, grannysit, streamer, oldlady, oldman, bride, groom, snapper, gauger, hooker, ming, zhen, egret, egretup, egretdown]
