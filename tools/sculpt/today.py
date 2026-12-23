"""More of today: aunties who dance, one with a silk scarf, a man with sausages, a guide, and a dog that belongs to
nobody. And from the fields of back then: a buffalo, a woman planting rice, hens and ducks.
"""
import numpy as np

import family
import things

from family import CREAM, EARTH, GREY, HAIR, LEAF, LINEN, NAVY, OLIVE, PINK, RED, SKIN, STEEL, WOOD, YELLOW, _raincoat, cheeks, dots, shut_eyes
from sdf import (F, SDF, Part, Thing, bez, box, cap, cone, cyl, disc_z, ell, extrude, half, lathe, rcone, sphere, torus, torus_z, tube, union,
                 MAIN, LIGHT, DARK, INK, GLOW, BLUSH)
from things import skin
from villagers import person, straw_hat
from visitors import seated


def perm(h, r):
    """hair that has been to the hairdresser on Friday"""
    a = [(np.sin(t) * r * .86, h + .10 + .10 * np.cos(t * 2), np.cos(t) * r * .80 - .05) for t in np.linspace(1.15, 5.13, 9)] + [(np.sin(t) * r * .55, h + .245, np.cos(t) * r * .5 - .03) for t in np.linspace(0, 6.28, 7)[:-1]] + [(0, h + .29, -.03), (-.17, h + .17, .15), (.17, h + .17, .15), (0, h + .205, .19)]
    return Part(union(ell(r * 1.0, r * .96, r * .98, (0, h + .04, -.04)).cut(ell(r * 1.2, r * 1.25, r * 1.0, (0, h - .14, .20)), .03), *[sphere(.088, p) for p in a], k=.018), HAIR, tris=760, res=110)


def fan(at, turn, lean=0.):
    """a red fan, open"""
    n = 9
    P = [(0., 0.)] + [(.36 * np.sin(t), .36 * np.cos(t)) for t in np.linspace(-1.15, 1.15, n)]
    d = extrude(np.array(P), .006, .004).rz(-turn).rx(lean).t(*at)
    rim = tube([(.345 * np.sin(t), .345 * np.cos(t), 0) for t in np.linspace(-1.15, 1.15, n)], .022).rz(-turn).rx(lean).t(*at)
    return [Part(d, RED, tris=120, res=110), Part(rim, YELLOW, tris=200, res=110)]


def dancer(name, up):
    left, right = ('up', 'side') if up else ('side', 'up')
    def more(y, h, r):
        hi, lo = (-1, 1) if up else (1, -1)
        return [perm(h, r)] + fan((.44 * hi, y + .27, .12), 12 * hi) + fan((.70 * lo, y - .12, .06), 72 * lo) + [Part(union(cap((.232, y - .62, .02), (.215, .14, .02), .014)).mx(), LINEN, tris=130, res=90), Part(skin(ell(.205, .15, .16, (0, y - .12, 0)), SDF(lambda p: np.abs(p[:, 0]) - F(.012)), .012), LINEN, tris=120, res=80), Part(torus(.095, .030, (0, y + .00, .01)).rx(8), LINEN, tris=160, res=50)]
    return person(name, fat=.16, belly=.05, left=left, right=right, style='none', legs='trousers', leg=NAVY, shoes=LINEN, face='sing' if up else 'open', extra=more, wide=.8)


def dancea():
    return dancer('dancea', True)


def danceb():
    return dancer('danceb', False)


def scarfa():
    """hold it up, wait for the wind, say cheese"""
    def more(y, h, r):
        s = np.linspace(-1, 1, 15)
        band = tube([(x * .56, y + .47 + .10 * np.cos(x * 2.4) + .16 * (1 - x * x), -.04 - .10 * np.sin(x * 4 + 1)) for x in s], .020)
        web = SDF(lambda p: np.maximum(np.maximum(np.abs(p[:, 2] + F(.16) + F(.10) * np.sin(p[:, 0] * F(7.) + p[:, 1] * F(3.)) + (p[:, 1] - F(y + .62)) * F(.55)) - F(.010), np.abs(p[:, 0]) - F(.56) - F(.10) * np.sin(p[:, 1] * F(9.))), np.maximum(p[:, 1] - F(y + .47) - F(.16) * (1 - (p[:, 0] / F(.56)) ** 2) - F(.06), F(y - .02) - p[:, 1] + F(.12) * np.abs(p[:, 0]))))
        return [perm(h, r), Part(band.u(web, .02), MAIN, tris=900, res=150), Part(union(ell(.082, .058, .02, (.10, h + .012, .268)).mx(), cap((-.03, h + .025, .285), (.03, h + .025, .285), .010), cap((.17, h + .025, .245), (.27, h + .035, .04), .010).mx()), INK, tris=260, res=90), Part(union(*[sphere(.036, (.12 * np.sin(a), y - .03, .02 + .13 * np.cos(a))) for a in np.linspace(-1.5, 1.5, 7)]), LINEN, tris=220, res=60)]
    return person('scarfa', fat=.12, left=[(.18, 0, 0), (.38, .12, .04), (.50, .42, .02)], right=[(.18, 0, 0), (.38, .12, .04), (.50, .42, .02)], style='none', robe=.46, top=LINEN, legs='trousers', leg=RED, shoes=RED, face='sing', extra=more, wide=.8)


def vendor():
    """one for five, three for ten"""
    return person('vendor', left='front', right='hold', style='short', legs='trousers', leg=NAVY, apron=LINEN, belly=.06, fat=.10, sleeve=.45, face='open', beard='stubble',
                  extra=lambda y, h, r: [Part(union(ell(.29, .06, .29, (0, h + .16, -.01)), ell(.27, .15, .25, (0, h + .25, -.02)), k=.04), LINEN, tris=320, res=80), Part(torus(.283, .020, (0, h + .165, -.01)), RED, tris=180, res=70), Part(union(cap((.31, y - .22, .36), (.36, y + .02, .62), .008), cap((.33, y - .24, .37), (.40, y - .01, .62), .008)), STEEL, tris=100, res=80),
                                         Part(rcone((.27, y + .03, .66), (.49, y - .02, .62), .040, .040), RED, tris=130, res=50), Part(cap((-.15, y - .26, .36), (-.15, y + .10, .44), .009), WOOD, tris=60, res=60), Part(rcone((-.15, y - .10, .40), (-.15, y + .08, .44), .042, .042), RED, tris=130, res=50)], wide=.6)


def guide():
    """this way please, and mind the step"""
    return person('guide', left='up', right='front', style='braid', legs='trousers', leg=LINEN, shoes=LINEN, face='sing', belt=None,
                  extra=lambda y, h, r: [Part(cap((-.42, y + .10, .10), (-.42, y + 1.02, .12), .012), WOOD, tris=80, res=110), Part(extrude(np.array([(0., 0.), (.42, .13), (0., .27)]), .008, .004).t(-.41, y + .74, .12), RED, tris=80, res=70), Part(union(ell(.285, .14, .285, (0, h + .17, -.01)), ell(.15, .018, .13).rx(8).t(0, h + .115, .25), k=.03), YELLOW, tris=320, res=80),
                                         Part(union(cyl(.055, .06, .012).rx(80).t(.12, y - .22, .36), cone(.085, .055, .05, .01).rx(80).t(.12, y - .22, .44)), LINEN, tris=220, res=60), Part(box(.09, .06, .02, .012, (-.02, y - .36, .185)), LINEN, tris=70, res=40), Part(tube(bez([(-.14, y - .02, .12), (-.10, y - .20, .19), (-.02, y - .30, .19)], 6), .010), RED, tris=80, res=50)], wide=.7)


def tourist():
    """he films everything, and never looks at it again"""
    return person('tourist', left='down', right='hold', style='short', legs='shorts', leg=OLIVE, shoes=LINEN, face='open', sleeve=.45, belly=.05, fat=.08,
                  extra=lambda y, h, r: [Part(union(ell(.27, .15, .27, (0, h + .18, -.01)), cone(.37, .27, .05, .02, (0, h + .10, 0)), k=.03), CREAM, tris=360, res=86), Part(box(.05, .10, .010, .008).rx(-14).t(.30, y - .02, .40), INK, tris=100, res=50), Part(box(.042, .088, .005, .004).rx(-14).t(.30, y - .018, .388), GLOW, tris=50, res=50), Part(union(box(.18, .22, .085, .05, (0, y - .30, -.26)), box(.12, .08, .04, .025, (0, y - .38, -.36)), k=.02), LEAF, tris=260, res=70), Part(union(cap((.12, y - .06, .13), (.13, y - .42, .20), .018), cap((.12, y - .06, .13), (.12, y - .10, -.16), .018)).mx(), LEAF, tris=200, res=80)], wide=.6)


def netkid():
    """there is a fish in this lake, he has seen it"""
    return person('netkid', s=.84, neck_y=1.02, left='down', right=[(.18, 0, 0), (.38, -.10, .12), (.28, -.02, .32)], style='short', legs='shorts', leg=NAVY, shoes=YELLOW, face='open', sleeve=.5, head_r=.29,
                  extra=lambda y, h, r: [Part(tube([(.24, y - .62, .10), (.28, y - .10, .34), (.34, y + .68, .72)], .014), WOOD, tris=110, res=130), Part(torus_z(.17, .012).rx(-24).t(.36, y + .85, .80), WOOD, tris=200, res=80), Part(union(cone(.165, .02, .17, .01).rx(66).t(.36, y + .80, .97)), LINEN, tris=240, res=70), Part(union(cyl(.088, .13, .03, (.112, .13, .01))).mx(), YELLOW, tris=220, res=60), Part(cone(.10, .13, .10, .015, (-.38, y - .62, .08)).cut(cone(.085, .115, .10, .01, (-.38, y - .585, .08)), .01), RED, tris=220, res=60), Part(tube(bez([(-.49, y - .54, .08), (-.38, y - .40, .08), (-.27, y - .54, .08)], 7), .008), STEEL, tris=80, res=60)], wide=.6)


def painter():
    """she has come to paint the light. It keeps changing"""
    return seated('painter', seat=WOOD, left='front', right='hold', style='braid', leg=EARTH, shoes=EARTH, face='open', top=MAIN, apron=LINEN,
                  extra=lambda y, h, r: [Part(union(ell(.33, .085, .31).rz(12).t(.04, h + .20, -.02), sphere(.03, (.09, h + .30, -.02)), k=.02), RED, tris=320, res=80), Part(cap((.30, y - .16, .36), (.33, y + .02, .60), .010), WOOD, tris=60, res=60), Part(sphere(.022, (.335, y + .03, .615)), RED, tris=50, res=24), Part(ell(.17, .012, .13).rx(14).t(-.16, y - .24, .40), WOOD, tris=160, res=60)] + [Part(sphere(.026, (-.16 + .09 * np.sin(a), y - .225 - .02 * np.cos(a), .40 + .07 * np.cos(a))), c, tris=40, res=24) for a, c in ((0, RED), (1.6, YELLOW), (3.1, NAVY), (4.6, LEAF))], wide=.6)


def pup(name, legs, body_y=.44, pitch=0., head_at=(.80, .34), tail=0, sit=False, tongue=False):
    """a yellow dog with white socks. Nobody knows whose"""
    if sit:
        body = union(ell(.19, .26, .20, (0, .34, -.12)).rx(-18), ell(.16, .18, .15, (0, .52, .06)), k=.09)
        limbs = union(rcone((.10, .46, .12), (.105, .07, .17), .068, .050).mx(), ell(.10, .15, .19, (.15, .17, -.10)).mx(), k=.03)
        socks = union(ell(.056, .042, .080, (.105, .04, .20)).mx(), ell(.058, .042, .10, (.17, .045, .06)).mx())
        neck = cap((0, .56, .06), (0, .78, .13), .11)
        hy, hz = .88, .16
        tl = tube(bez([(0, .12, -.30), (.10, .10, -.46), (.26, .10, -.44)], 7), [.045, .045, .030])
        tip = sphere(.040, (.27, .10, -.44))
    else:
        body = union(ell(.185, .175, .32, (0, body_y, -.04)).rx(pitch), ell(.16, .165, .19, (0, body_y + .04, .20)), k=.08)
        limbs = union(*[rcone((x, body_y - .04, z), (x, .10 + dy, z + dz), .070, .050) for (x, z, dz, dy) in legs], k=.03)
        socks = union(*[ell(.054, .042, .074, (x, .045 + dy, z + dz + .02)) for (x, z, dz, dy) in legs])
        hy, hz = head_at
        neck = cap((0, body_y + .08, .20), (0, hy - .06, hz - .02), .105)
        tl = tube(bez([(0, body_y + .06, -.34), (.02 + tail * .06, body_y + .26, -.50), (tail * .12, body_y + .42, -.38), (tail * .14, body_y + .34, -.28)], 9), [.045, .046, .042, .028])
        tip = sphere(.036, (tail * .14, body_y + .345, -.285))
    hd = union(ell(.185, .172, .175, (0, hy, hz)), ell(.095, .080, .14, (0, hy - .055, hz + .16)), k=.05)
    ears = union(ell(.055, .125, .042, (.17, hy + .02, hz - .03)).rz(0)).mx()
    parts = [Part(union(body, limbs, hd, neck, tl, k=.05), MAIN, tris=1500, res=140), Part(ears, DARK, tris=220, res=60), Part(ell(.044, .034, .030, (0, hy - .025, hz + .30)), INK, tris=70, res=36), dots(.075, hy + .045, hz + .165, .024),
             Part(ell(.100, .078, .115, (0, hy - .072, hz + .185)), LINEN, tris=240, res=60), Part(socks, LINEN, tris=260, res=70), Part(tip, LINEN, tris=70, res=30), Part(ell(.115, .125, .085, (0, (.52 if sit else body_y + .02), (.145 if sit else .315))), LINEN, tris=180, res=56)]
    if tongue:
        parts.append(Part(ell(.036, .050, .014).rx(20).t(.02, hy - .155, hz + .27), PINK, tris=80, res=36))
    return Thing(name, parts, {}, wide=.45)


FOUR = [(-.105, -.25), (.105, -.25), (-.105, .22), (.105, .22)]


def pupstand():
    return pup('pupstand', [(x, z, .02, 0) for x, z in FOUR], tail=1)


def puprun():
    return pup('puprun', [(-.105, -.25, -.16, .05), (.105, -.25, -.10, .02), (-.105, .22, .20, .06), (.105, .22, .15, .02)], body_y=.46, pitch=5, head_at=(.80, .38), tail=-1)


def puprun2():
    return pup('puprun2', [(-.105, -.25, .15, .03), (.105, -.25, .19, .06), (-.105, .22, -.13, .05), (.105, .22, -.08, .02)], body_y=.43, pitch=-5, head_at=(.77, .36), tail=1)


def pupsit():
    return pup('pupsit', [], sit=True, tongue=True)


def buffalo():
    """he would rather stand in the water"""
    body = union(ell(.36, .36, .62, (0, .92, -.10)), ell(.33, .36, .36, (0, .98, .38)), ell(.30, .30, .34, (0, .94, -.52)), k=.10)
    legs = union(*[rcone((x, .78, z), (x, .10, z + .01), .135, .085) for x in (-.21, .21) for z in (-.52, .42)], *[ell(.092, .07, .10, (x, .06, z + .02)) for x in (-.21, .21) for z in (-.52, .42)], k=.04)
    hd = union(ell(.20, .19, .24, (0, 1.10, .84)), ell(.145, .125, .19, (0, .98, 1.06)), k=.06)
    neck = rcone((0, 1.06, .52), (0, 1.12, .78), .25, .19)
    horn = tube(bez([(.13, 1.24, .78), (.42, 1.34, .70), (.56, 1.42, .44), (.42, 1.52, .22)], 12), [.062, .055, .040, .014]).mx()
    ear = ell(.13, .042, .065).rz(-14).t(.25, 1.13, .80).mx()
    tail = tube(bez([(0, 1.12, -.84), (.03, .92, -.98), (.05, .58, -.94)], 8), [.030, .024, .020])
    parts = [Part(union(body, legs, hd, neck, tail, sphere(.05, (.05, .55, -.94)), k=.06), MAIN, tris=1800, res=150), Part(ear, MAIN, tris=180, res=60), Part(horn, CREAM, tris=420, res=110), Part(ell(.125, .075, .06, (0, .955, 1.205)), GREY, tris=130, res=46), dots(.135, 1.15, 1.005, .026), Part(ell(.028, .020, .02, (.05, .975, 1.262)).mx(), INK, tris=60, res=30)]
    return Thing('buffalo', parts, {}, wide=.9)


def planter():
    """walks backwards all day long, and the field turns green in front of her"""
    hip = (0, .78, -.10)
    trunk = union(rcone((0, .80, -.12), (0, 1.02, .36), .19, .165), ell(.19, .16, .17, (0, 1.02, .34)), k=.07)
    arms = tube(bez([(.17, 1.00, .36), (.25, .78, .46), (.14, .46, .62)], 7), [.080, .070, .052]).mx()
    legs = union(ell(.20, .16, .18, (0, .76, -.13)), rcone((.115, .72, -.12), (.12, .30, -.02), .108, .070).mx(), k=.05)
    shins = rcone((.12, .34, -.02), (.125, .02, .0), .058, .046).mx()
    hd = sphere(.215, (0, 1.06, .63))
    hat = cone(.47, .03, .15, .02).rx(38).t(0, 1.20, .70)
    parts = [Part(union(trunk, arms, k=.04), MAIN, tris=900, res=110), Part(legs, NAVY, tris=380, res=80), Part(shins, SKIN, tris=180, res=60), Part(union(hd, sphere(.055, (.14, .45, .63)).mx(), k=0), SKIN, tris=360, res=80), Part(hat, CREAM, tris=320, res=90), Part(union(*[cap((-.14 + .03 * i, .42, .64), (-.14 + .06 * i - .03, .16, .68 + .02 * i), .010) for i in range(4)]), LEAF, tris=160, res=60), Part(ell(.24, .10, .20, (0, .90, -.02)).rx(-20), RED, tris=200, res=60)]
    return Thing('planter', parts, {}, wide=.5)


def duck():
    body = union(ell(.115, .095, .19, (0, .085, -.01)), ell(.05, .04, .09, (0, .135, -.185)).rx(30), k=.05)
    hd = union(sphere(.075, (0, .285, .115)), rcone((0, .12, .10), (0, .26, .11), .070, .052), k=.03)
    return Thing('duck', [Part(union(body, hd, k=.03), MAIN, tris=620, res=100), Part(ell(.040, .016, .060, (0, .275, .205)), YELLOW, tris=80, res=36), Part(ell(.024, .058, .120, (.100, .105, -.03)).mx(), MAIN, tris=160, res=50), dots(.045, .305, .165, .012)], {}, wide=.25)


def hen():
    body = union(ell(.15, .145, .20, (0, .27, .0)), ell(.055, .12, .09, (0, .40, -.17)).rx(-28), k=.07)
    hd = union(sphere(.075, (0, .52, .16)), rcone((0, .32, .10), (0, .50, .155), .095, .062), k=.03)
    comb = union(sphere(.028, (0, .60, .19)), sphere(.030, (0, .615, .155)), sphere(.024, (0, .60, .12)), sphere(.024, (0, .455, .235)), k=.01)
    feet = union(cap((.055, .16, .0), (.06, .02, .02), .012), ell(.045, .010, .055, (.06, .01, .04))).mx()
    return Thing('hen', [Part(union(body, hd, k=.03), MAIN, tris=640, res=100), Part(comb, RED, tris=160, res=44), Part(rcone((0, .515, .225), (0, .505, .285), .024, .004), YELLOW, tris=50, res=30), Part(feet, YELLOW, tris=140, res=50), Part(ell(.022, .080, .130, (.137, .285, -.02)).mx(), DARK, tris=150, res=50), dots(.050, .54, .205, .012)], {}, wide=.3)


def traveller(name, run, cam=False):
    """you, in front of the camera for once; cam: with your own at your eye"""
    coat, hood, face = _raincoat()
    if run:
        arms = union(tube(bez([(-.20, 1.16, .0), (-.36, .98, -.10), (-.26, .92, -.30)], 7), [.085, .075, .066]), tube(bez([(.20, 1.16, .0), (.37, 1.00, .10), (.24, 1.06, .32)], 7), [.085, .075, .066]))
        hands = sphere(.058, (-.24, .91, -.34)) | sphere(.058, (.22, 1.08, .37))
        legs = cap((-.11, .56, 0), (-.12, .20, .24), .07) | cap((.11, .56, 0), (.12, .24, -.26), .07)
        boot = lambda x, y, z, a: union(cyl(.095, .14, .04, (0, .14, 0)), ell(.10, .075, .16, (0, .045, .05)), k=.04).rx(a).t(x, y, z)
        boots = boot(-.12, .02, .26, -14) | boot(.12, .13, -.34, 48)
    elif cam:
        arms = tube(bez([(.20, 1.16, .0), (.46, 1.06, .20), (.155, 1.42, .30)], 8), [.085, .075, .062]).mx()
        hands = union(sphere(.056, (.135, 1.455, .325)), cap((.155, 1.43, .345), (.085, 1.42, .375), .022), k=.012).mx()
        legs = cap((.11, .56, 0), (.12, .14, 0), .07).mx()
        boots = union(cyl(.095, .15, .04, (.12, .16, 0)), ell(.10, .075, .16, (.12, .065, .05)), k=.04).mx()
    else:
        arms = union(tube(bez([(-.20, 1.16, .0), (-.47, 1.02, .10), (-.36, 1.36, .20)], 8), [.085, .075, .064]), tube(bez([(.20, 1.16, .0), (.38, 1.00, .05), (.16, .94, .26)], 7), [.085, .075, .066]))
        hands = union(sphere(.056, (-.355, 1.405, .21)), cap((-.372, 1.43, .215), (-.415, 1.575, .235), .021), cap((-.342, 1.43, .215), (-.318, 1.58, .235), .021), cap((-.352, 1.40, .245), (-.33, 1.425, .262), .020), k=.012) | sphere(.056, (.135, .945, .295))
        legs = cap((.11, .56, 0), (.12, .14, 0), .07).mx()
        boots = union(cyl(.095, .15, .04, (.12, .16, 0)), ell(.10, .075, .16, (.12, .065, .05)), k=.04).mx()
    pocket = skin(coat, box(.09, .07, 1, .02, (.16, .80, .5)).mx(), .014)
    cy, cz = (1.475, .325) if cam else (1.00, .285)
    box_ = box(.105, .068, .045, .022, (0, cy, cz)) | box(.040, .024, .035, .012, (0, cy + .08, cz))
    lens = disc_z(.050, .045, .012, (0, cy, cz + .06))
    strap = tube(bez([(.10, cy + .01, cz - .01), (.21, 1.30, .22), (.13, 1.30, -.05)] if cam else [(.10, 1.03, .28), (.17, 1.22, .17), (.13, 1.32, -.05)], 7), .013).mx()
    fringe = union(ell(.085, .042, .05).rz(-22).t(.055, 1.592, .165), ell(.075, .040, .05).rz(24).t(-.055, 1.592, .165), k=.02)
    grin = ell(.052, .052, .026, (0, 1.398, .192)).cut(half('y', 1.398, -1), .006)
    parts = [Part(coat.u(arms, .05), MAIN, tris=1250, res=116), Part(hood, MAIN, tris=640, res=80), Part(face, SKIN, tris=260, res=50), Part(fringe, HAIR, tris=100, res=40), Part(hands, SKIN, tris=300, res=96), Part(legs, NAVY, tris=140, res=60),
             Part(boots, DARK, tris=360, res=70), Part(pocket, DARK, tris=160, res=70), Part(box_, INK, tris=200, res=60), Part(lens, DARK, tris=90, res=30), Part(strap, INK, tris=160, res=70),
             shut_eyes(.068, 1.450, .195, .034, .011), cheeks(.118, 1.40, .172, .036), Part(grin, INK, tris=90, res=44)]
    return Thing(name, parts, {}, wide=.5)


def me():
    return traveller('me', False)


def merun():
    return traveller('merun', True)


def mecam():
    return traveller('mecam', False, True)


def _ele(name, up):
    """the elephant once more, looking where it is going; up: with its trunk in the air"""
    body = union(ell(.60, .58, .80, (0, 1.12, -.25)), ell(.5, .5, .5, (0, 1.2, .2)), k=.15)
    legs = union(rcone((.33, .8, .28), (.34, .12, .30), .23, .20).mx(), rcone((.33, .8, -.70), (.34, .12, -.70), .23, .20).mx(), k=0)
    body = body.u(legs, .09)
    head = union(ell(.42, .44, .42, (0, 1.62, .68)), ell(.25, .22, .2, (.17, 1.85, .62)).mx(), k=.12)
    way = [(0, 1.56, .98), (0, 1.22, 1.52), (0, 1.86, 1.86), (0, 2.34, 1.42), (0, 2.66, 1.44), (0, 2.80, 1.66)] if up else [(0, 1.58, .98), (0, 1.15, 1.35), (0, .72, 1.2), (0, .42, 1.45), (0, .62, 1.72), (0, .86, 1.70)]
    trunk = tube(bez(way, 18), [.20, .165, .125, .10, .085], .02)
    trunk = trunk.bump(lambda p: F(.007) * np.cos((p[:, 1] + p[:, 2] * F(.6)) * F(42)))
    ear = lambda s: ell(.42, .47, .06, (.40 * s, -.04, 0)).ry(28 * s).t(.32 * s, 1.72, .56)
    pink = lambda s: ell(.32, .37, .05, (.42 * s, -.05, .03)).ry(28 * s).t(.32 * s, 1.72, .56)
    tusk = tube(bez([(.19, 1.38, .95), (.25, 1.2, 1.16), (.24, 1.25, 1.36)], 7), [.07, .06, .025]).mx()
    nails = union(*[ell(.055, .05, .03, (.34 + dx, .07, z + .19)) for dx in (-.11, 0, .11) for z in (.30,)], k=0).mx()
    tail = tube(bez([(0, 1.3, -1.0), (0, 1.1, -1.25), (0, .75, -1.15)], 6), [.04, .03]) | ell(.05, .09, .05, (0, .70, -1.14))
    parts = [Part(head.u(trunk, .09).u(body, .10), MAIN, tris=3000, res=150), Part(ear(1), MAIN, 1, tris=460, res=70), Part(ear(-1), MAIN, 2, tris=460, res=70), Part(pink(1), LIGHT, 1, tris=260, res=60), Part(pink(-1), LIGHT, 2, tris=260, res=60),
             Part(tusk, CREAM, tris=240, res=70), Part(nails, CREAM, tris=300, res=80), Part(tail, DARK, tris=160, res=60)] + things.eyes(.30, 1.68, .985, .048, .7)
    g = {i: dict(pivot=[.32 * s, 1.72, .56], axis=[0, 1, 0], kind='flap', amp=15 * s, speed=1.3) for i, s in ((1, 1), (2, -1))}
    return Thing(name, parts, g, wide=1.12)


def ele():
    return _ele('ele', False)


def eleup():
    return _ele('eleup', True)


def _wild(name, up):
    """the goose, when it has made up its mind: neck out, wings up or down"""
    body = union(ell(.20, .18, .32, (0, .42, -.04)), ell(.08, .07, .14, (0, .54, -.33)).rx(24), k=.08)
    neck = tube(bez([(0, .48, .20), (0, .64, .36), (0, .70, .56), (0, .74, .74)], 10), [.095, .07, .055, .058])
    hd = ell(.080, .074, .10, (0, .765, .80))
    beak = union(ell(.043, .020, .088, (0, .775, .925)).rx(0), ell(.036, .016, .070, (0, .725, .905)), k=.004)
    knob = sphere(.034, (0, .825, .865))
    a, n = (52 if up else -20), 6
    wing = union(ell(.30, .030, .17, (.30, 0, 0)), *[cap((.18 + .09 * i, 0, -.06), (.24 + .105 * i, -.004, -.30 + .035 * i), .034) for i in range(n - 1)], k=.03).rz(a).t(.14, .50, -.02).mx()
    feet = union(cap((.075, .28, 0), (.10 if up else .06, .07, .10 if up else -.10), .020), ell(.055, .014, .075, (.10 if up else .06, .035, .16 if up else -.05))).mx()
    return Thing(name, [Part(union(body, neck, hd, k=.05), LINEN, tris=1100, res=130), Part(wing, LINEN, tris=700, res=130), Part(beak | knob, YELLOW, tris=200, res=60), Part(feet, YELLOW, tris=220, res=60), dots(.060, .800, .835, .017)], {}, wide=.6)


def goosefly():
    return _wild('goosefly', True)


def goosefly2():
    return _wild('goosefly2', False)


def girlwave():
    """she has seen you"""
    return family.girl('girlwave', True)


ALL = [me, merun, mecam, girlwave, ele, eleup, goosefly, goosefly2, dancea, danceb, scarfa, vendor, guide, tourist, netkid, painter, pupstand, puprun, puprun2, pupsit, buffalo, planter, duck, hen]
