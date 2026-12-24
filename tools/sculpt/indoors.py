"""Who was at home that day: behind every door there is somebody who had better things to do than look at
an elephant. Whoever sits or lies brings along what they are sitting in.
"""
import numpy as np

from family import (CREAM, EARTH, GREY, HAIR, LEAF, LINEN, NAVY, OLIVE, PINK, RED, SKIN, STEEL, WOOD, YELLOW, cheeks, dots, head, shut_eyes, smile)
from sdf import (F, SDF, Part, Thing, bez, box, cap, cone, cyl, disc_z, ell, extrude, half, lathe, rcone, sphere, torus, torus_z, tube, union,
                 MAIN, LIGHT, DARK, INK, GLOW, BLUSH)
from villagers import bun_hair, cap_hair, person, straw_hat
from visitors import seated


def moved(t, x=0., y=0., z=0., turn=0.):
    """somebody, standing or sitting somewhere else"""
    for p in t.parts:
        p.sdf = (p.sdf.ry(turn) if turn else p.sdf).t(x, y, z)
    return t.parts


def tub(r=.64, h=.60):
    side = cone(r * .90, r, h / 2, .02, (0, h / 2, 0)).cut(cone(r * .82, r * .92, h / 2, .02, (0, h / 2 + .07, 0)), .015)
    hoops = union(torus(r * .915, .018, (0, .13, 0)), torus(r * .975, .018, (0, .43, 0)))
    return [Part(side, WOOD, tris=620, res=112), Part(hoops, STEEL, tris=420, res=110)]


def bather():
    """once a week, and he sings"""
    foam = [sphere(.10, (.30, .60, .26)), sphere(.075, (.42, .60, .10)), sphere(.12, (-.22, .60, .36)), sphere(.085, (-.36, .60, .20)), sphere(.07, (.10, .60, .44)), sphere(.09, (-.42, .61, -.12)), sphere(.08, (.36, .60, -.26))]
    body = union(ell(.25, .30, .20, (0, .74, -.14)), tube(bez([(-.18, .90, -.12), (-.40, .80, .02), (-.56, .66, .16)], 8), [.080, .070, .060]), tube(bez([(.18, .90, -.12), (.40, .94, -.20), (.24, 1.12, -.34)], 8), [.080, .070, .060]),
                 sphere(.058, (-.58, .64, .19)), sphere(.058, (.22, 1.14, -.35)), k=.05)
    hy = 1.28
    parts = tub() + [Part(cyl(.55, .012, .008, (0, .545, 0)), STEEL, tris=160, res=80), Part(union(*foam, k=.03), LINEN, tris=620, res=100), Part(body, SKIN, tris=760, res=104),
                     Part(union(head(hy, .27, -.08), cyl(.075, .08, .02, (0, 1.00, -.10)), k=.03), SKIN, tris=640, res=92), Part(cap_hair(hy, .27, -.08), HAIR, tris=460, res=88), shut_eyes(.10, hy + .005, .172, .048, .013),
                     Part(ell(.050, .060, .03, (0, hy - .115, .170)), INK, tris=80, res=40), cheeks(.165, hy - .06, .14, .046), Part(box(.17, .035, .13, .03, (0, hy + .285, -.09)), LINEN, tris=170, res=60),
                     Part(union(cap((.24, 1.10, -.36), (-.04, .92, -.42), .020), box(.09, .035, .04, .015, (-.10, .89, -.41))), YELLOW, tris=160, res=70)]
    duck = union(ell(.07, .055, .10, (.18, .60, .30)), sphere(.045, (.18, .69, .36)), k=.03)
    return Thing('bather', parts + [Part(duck, YELLOW, tris=220, res=60), Part(ell(.018, .010, .03, (.18, .685, .41)), RED, tris=40, res=26)], {}, wide=.74)


def donkey():
    """round and round, and nobody has told him that he isn't getting anywhere"""
    body = union(ell(.24, .24, .42, (0, .84, -.05)), ell(.22, .24, .22, (0, .86, .24)), ell(.21, .22, .22, (0, .87, -.32)), k=.08)
    legs = union(*[rcone((x, .72, z), (x, .08, z + .01), .085, .052) for x in (-.13, .13) for z in (-.34, .27)], k=.03)
    neck = rcone((0, .92, .34), (0, 1.22, .56), .15, .11)
    hd = union(ell(.135, .15, .19, (0, 1.30, .62)), ell(.095, .095, .15, (0, 1.20, .80)), k=.05)
    ear = ell(.045, .20, .035).rx(-12).rz(-16).t(.12, 1.56, .52).mx()
    tail = tube(bez([(0, .98, -.52), (.02, .80, -.62), (.03, .56, -.58)], 7), [.022, .018, .016])
    mane = tube(bez([(0, 1.46, .50), (0, 1.30, .36), (0, 1.08, .18)], 7), [.045, .045, .030])
    parts = [Part(union(body, legs, neck, hd, tail, k=.05), MAIN, tris=1500, res=140), Part(ear, MAIN, tris=220, res=66), Part(union(mane, ell(.035, .07, .035, (.035, .53, -.58)), k=.02), INK, tris=240, res=80), Part(ell(.088, .072, .075, (0, 1.165, .905)), CREAM, tris=180, res=52), Part(ell(.013, .018, .012, (.04, 1.185, .965)).mx(), INK, tris=50, res=26),
             Part(ell(.056, .045, .062, (.13, .045, .01)).mx(), INK, tris=10, res=20)]
    parts = parts[:-1] + [Part(union(*[ell(.058, .045, .066, (x, .045, z + .02)) for x in (-.13, .13) for z in (-.34, .27)]), INK, tris=200, res=70)]
    band = SDF(lambda p, b=union(ell(.135, .15, .19, (0, 1.30, .62)), ell(.095, .095, .15, (0, 1.20, .80)), k=.05): np.maximum(b.f(p) - F(.016), np.abs(p[:, 2] * F(.8) + p[:, 1] * F(.45) - F(1.10)) - F(.058)))
    return Thing('donkey', parts + [Part(band, RED, tris=260, res=80), Part(torus(.175, .045).rx(58).t(0, 1.00, .37), WOOD, tris=280, res=76), Part(union(ell(.19, .035, .17, (0, 1.075, -.02))), LINEN, tris=180, res=60)], {}, wide=.6)


def spinner():
    """she doesn't have to look any more"""
    thread = lambda y: [Part(cap((.30, y - .20, .38), (-.36, y - .10, .36), .007), LINEN, tris=60, res=80), Part(union(cone(.02, .055, .05, .01, (-.36, y - .10, .37)), cone(.055, .02, .05, .01, (-.36, y - .01, .37)), k=.01), LINEN, tris=120, res=46), Part(cap((-.36, y - .28, .37), (-.36, y + .14, .37), .011), WOOD, tris=60, res=60)]
    return seated('spinner', style='bun', hair=GREY, face='shut', left='hold', right='hold', robe=0, apron=LINEN,
                  extra=lambda y, h, r: thread(y) + [Part(sphere(.10, (0, h + .16, -.24)), GREY, tris=180, res=50), Part(cap((-.15, h + .20, -.25), (.15, h + .16, -.23), .013), RED, tris=60, res=46)])


def pillow():
    """it is past nine"""
    return person('pillow', s=.86, neck_y=1.02, legs='trousers', leg=LINEN, left=[(.18, 0, 0), (.36, .24, .06), (.30, .66, .12)], right=[(.18, 0, 0), (.36, .24, .06), (.30, .66, .12)], sleeve=.8, style='short', head_r=.29, face='sing', shoes=SKIN,
                  extra=lambda y, h, r: [Part(box(.33, .125, .21, .10).rx(-12).t(0, y + .70, .10), LINEN, tris=320, res=80), Part(union(*[box(.215, .012, .012, .004, (0, y - z, .17)) for z in (.22, .32)]), LINEN, tris=90, res=60), Part(union(ell(.05, .02, .09).ry(40).t(.34, y + .72, .30), ell(.05, .02, .08).ry(-30).t(-.40, y + .60, .34)), LINEN, tris=120, res=60)])


def strong():
    """the strongest man in the circus"""
    iron = lambda y: [Part(cap((-.78, y + .60, .10), (.78, y + .60, .10), .030), STEEL, tris=90, res=110), Part(sphere(.235, (.92, y + .60, .10)).mx(), INK, tris=520, res=100)]
    spots = lambda y, b: Part(union(*[ell(.040, .034, .03, (.23 * np.sin(a), y - .30 - .11 * k, .215 * np.cos(a) + .02 + .02 * k)) for k in range(3) for a in (-1.1 + .5 * (k % 2), -.35 + .5 * (k % 2), .42 + .4 * (k % 2))]), EARTH, tris=260, res=90)
    return person('strong', fat=.44, belly=.03, sleeve=.0, legs='shorts', leg=YELLOW, top=YELLOW, belt=INK, style='bald', hair=HAIR, face='open', beard='tache', head_r=.27, shoes=INK, wide=.8,
                  left=[(.18, 0, 0), (.40, .20, .04), (.36, .66, .08)], right=[(.18, 0, 0), (.40, .20, .04), (.36, .66, .08)], extra=lambda y, h, r: iron(y) + [spots(y, None), Part(tube(bez([(.11, h - .075, .270), (.20, h - .05, .245), (.25, h + .03, .20)], 7), [.024, .020, .008]).mx(), HAIR, tris=160, res=56)])


def lady(x, y, z):
    """the cloth merchant's daughter, sitting up there as if it were a sedan chair"""
    hy = y + .60
    dress = union(cone(.20, .12, .17, .04, (x, y + .16, z)), ell(.15, .15, .12, (x, y + .30, z)), rcone((x - .05, y + .06, z + .06), (x - .05, y + .02, z + .27), .105, .085), rcone((x + .07, y + .06, z + .06), (x + .07, y + .02, z + .27), .105, .085),
                  tube(bez([(x + .12, y + .36, z), (x + .30, y + .46, z + .02), (x + .36, y + .72, z + .05)], 7), [.060, .050, .042]), tube(bez([(x - .12, y + .36, z), (x - .18, y + .20, z + .06), (x - .20, y + .16, z + .10)], 6), [.060, .050, .042]), k=.04)
    legs = union(rcone((x - .05, y + .0, z + .29), (x - .06, y - .22, z + .30), .052, .042), rcone((x + .07, y + .0, z + .29), (x + .09, y - .20, z + .32), .052, .042), sphere(.044, (x + .365, y + .76, z + .055)), sphere(.044, (x - .20, y + .14, z + .12)), cyl(.05, .05, .02, (x, y + .43, z)))
    return [Part(dress, PINK, tris=760, res=110), Part(legs, SKIN, tris=300, res=96), Part(union(ell(.05, .035, .085, (x - .06, y - .26, z + .34)), ell(.05, .035, .085, (x + .09, y - .24, z + .36))), RED, tris=160, res=60),
            Part(head(hy, .205, z).t(x), SKIN, tris=480, res=84), Part(bun_hair(hy, .205, z).t(x), HAIR, tris=560, res=96), Part(union(ell(.021, .027, .013, (x - .075, hy + .01, z + .193)), ell(.021, .027, .013, (x + .075, hy + .01, z + .193))), INK, tris=80, res=50),
            Part(tube(bez([(x - .045, hy - .075, z + .186), (x, hy - .125, z + .204), (x + .045, hy - .075, z + .186)], 7), .010), INK, tris=80, res=44), Part(union(ell(.034, .024, .014, (x - .12, hy - .045, z + .165)), ell(.034, .024, .014, (x + .12, hy - .045, z + .165))), PINK, tris=70, res=50),
            Part(union(sphere(.035, (x + .13, hy + .17, z + .07)), sphere(.035, (x + .17, hy + .12, z + .06))), RED, tris=100, res=46)]


def elope():
    """two people less in town, and one trunk"""
    case = [Part(box(.17, .19, .30, .03, (-.62, .52, .02)), RED, tris=220, res=76), Part(union(torus(.055, .014).rz(90).ry(0).t(-.62, .73, .02), box(.178, .20, .018, .006, (-.62, .52, .16)), box(.178, .20, .018, .006, (-.62, .52, -.12))), YELLOW, tris=240, res=80)]
    man = person('elope', fat=.40, belly=.03, sleeve=.30, legs='trousers', leg=NAVY, top=OLIVE, belt=INK, style='bald', hair=HAIR, face='shut', beard='tache', head_r=.25, wide=.8,
                 left=[(.18, 0, 0), (.44, -.18, .03), (.44, -.44, .02)], right=[(.18, 0, 0), (.44, .10, .10), (.32, .20, .28)], extra=lambda y, h, r: [Part(tube(bez([(.10, h - .070, .250), (.185, h - .05, .225), (.23, h + .03, .185)], 7), [.022, .018, .008]).mx(), HAIR, tris=160, res=56)])
    man.parts += case + lady(.40, 1.27, -.02)
    return man


def miss():
    """she has read it four times"""
    return person('miss', robe=0, legs='skirt', leg=PINK, top=PINK, style='bun', left='front', right='front', sleeve=.55, head_r=.265, face='open', shoes=RED,
                  extra=lambda y, h, r: [Part(box(.115, .15, .006, .003).rx(-38).t(0, y - .20, .46), LINEN, tris=70, res=56), Part(union(*[box(.075, .008, .004, .002).rx(-38).t(0, y - .13 - .045 * i, .452 + .036 * i) for i in range(4)]), INK, tris=80, res=60), Part(union(sphere(.042, (.17, h + .20, .10)), sphere(.042, (.225, h + .14, .08))), RED, tris=120, res=50)])


def lanternman():
    """he has made every one of them"""
    y = 1.07
    lamp = [Part(ell(.185, .205, .185, (0, .84, .52)), RED, tris=460, res=84), Part(union(cyl(.085, .022, .008, (0, 1.045, .52)), cyl(.085, .022, .008, (0, .635, .52))), YELLOW, tris=200, res=70), Part(union(*[torus(.187 * np.cos(a), .006, (0, .84 + .207 * np.sin(a), .52)) for a in (-.75, -.38, 0, .38, .75)]), YELLOW, tris=420, res=100)]
    return seated('lanternman', style='bald', hair=GREY, beard='long', face='glasses', left='hold', right='hold', sleeve=.75, apron=LINEN,
                  extra=lambda y, h, r: lamp + [Part(union(ell(.27, .10, .27, (0, h + .19, -.02)), torus(.26, .030, (0, h + .13, -.02)), k=.02), INK, tris=300, res=76)])


def _lyingin(name, born):
    """the bed she is in, and who else"""
    bed = [Part(union(box(.62, .06, 1.02, .02, (0, .38, .10)), box(.62, .36, .04, .02, (0, .76, -.90)), *[box(.045, .20, .045, .01, (x, .19, z)) for x in (-.55, .55) for z in (-.86, 1.05)]), WOOD, tris=360, res=120),
           Part(box(.58, .07, .98, .05, (0, .50, .10)), LINEN, tris=220, res=100), Part(box(.42, .22, .10, .08).rx(-16).t(0, .84, -.74), LINEN, tris=240, res=70), Part(union(box(.615, .10, .66, .08, (0, .60, .44)), ell(.20, .10, .52, (0, .70, .34)), k=.10), RED, tris=460, res=110),
           Part(box(.622, .104, .075, .04, (0, .604, -.17)), YELLOW, tris=160, res=80)]
    hy = 1.30
    body = union(cone(.23, .16, .22, .06, (0, .82, -.48)), ell(.20, .14, .155, (0, .98, -.48)), tube(bez([(-.18, .97, -.46), (-.32, .80, -.32), (-.10, .74, -.16)], 8), [.082, .074, .066]), tube(bez([(.18, .97, -.46), (.32, .80, -.32), (.14, .76, -.14)], 8), [.082, .074, .066]), k=.05)
    baby = union(ell(.115, .105, .20).ry(74).rz(12).t(-.02, .84, -.16), k=.02)
    bh = (.185, .90, -.12)
    if not born:
        baby = None
    parts = bed + [Part(body, MAIN, tris=760, res=104), Part(union(head(hy, .265, -.44), cyl(.07, .06, .02, (0, 1.08, -.47)), k=.02), SKIN, tris=620, res=90), Part(bun_hair(hy, .265, -.44), HAIR, tris=640, res=100), Part(torus(.262, .042, (0, hy + .105, -.445)).rx(-6).t(0, .046, -.01), RED, tris=300, res=84),
                   shut_eyes(.095, hy - .005, -.195, .045, .012) if born else dots(.095, hy + .01, -.190, .027), smile(hy - .105, -.195, .058, .028, .012) if born else Part(ell(.040, .030, .03, (0, hy - .125, -.190)), INK, tris=70, res=38), cheeks(.155, hy - .06, -.225, .045)]
    if born:
        parts += [Part(baby, YELLOW, tris=300, res=76), Part(union(sphere(.082, bh), sphere(.016, (bh[0] + .01, bh[1] - .005, bh[2] + .082))), SKIN, tris=240, res=56),
                   Part(union(ell(.03, .05, .03, (bh[0], bh[1] + .085, bh[2]))), HAIR, tris=60, res=30), Part(union(cap((bh[0] - .040, bh[1] + .008, bh[2] + .074), (bh[0] - .018, bh[1] + .004, bh[2] + .081), .006), cap((bh[0] + .036, bh[1] + .008, bh[2] + .074), (bh[0] + .016, bh[1] + .004, bh[2] + .081), .006)), INK, tris=60, res=40)]
    else:
        parts += [Part(ell(.27, .20, .30, (0, .74, -.02)), RED, tris=260, res=76), Part(union(ell(.020, .034, .016, (.215, hy + .10, -.28)), ell(.018, .030, .016, (-.23, hy + .03, -.29))), STEEL, tris=80, res=50)]
    return Thing(name, parts, {}, wide=1.0)


def newmum():
    """an hour old. The other one, not her"""
    return _lyingin('newmum', True)


def expecting():
    """any time now"""
    return _lyingin('expecting', False)


def midwife():
    """hot water, and out of the way"""
    return person('midwife', fat=.24, belly=.05, style='bun', hair=GREY, left='front', right='front', sleeve=.45, apron=LINEN, legs='trousers', leg=NAVY,
                  extra=lambda y, h, r: [Part(cone(.16, .26, .075, .02, (0, y - .37, .46)).cut(cone(.13, .23, .075, .02, (0, y - .33, .46)), .01), STEEL, tris=320, res=76), Part(cyl(.205, .008, .004, (0, y - .335, .46)), LINEN, tris=80, res=56), Part(union(ell(.05, .09, .05, (.10, y - .10, .46)), ell(.04, .07, .04, (-.06, y - .02, .47)), ell(.035, .06, .035, (.03, y + .10, .46))), LINEN, tris=200, res=70),
                                         Part(torus(r * 1.0, .035, (0, h + .11, -.02)).rx(-8), LINEN, tris=260, res=80)])


def dad():
    """he has been to the door and back four hundred times"""
    return person('dad', left='front', right='front', legs='trousers', leg=EARTH, sleeve=.6, style='short', face='sing', belt=None,
                  extra=lambda y, h, r: [Part(union(cap((.07, h + .115, .262), (.14, h + .085, .245), .012), cap((-.07, h + .115, .262), (-.14, h + .085, .245), .012)), INK, tris=80, res=50), Part(union(ell(.022, .035, .018, (.235, h + .10, .16)), ell(.018, .03, .016, (-.25, h + .02, .15))), STEEL, tris=80, res=50)])


def dadup():
    """a girl! a girl!"""
    return person('dadup', left='up', right='up', legs='trousers', leg=EARTH, sleeve=.6, style='short', face='sing',
                  extra=lambda y, h, r: [Part(cone(.02, .055, .03, .01, (.43, y + .40, .13)), RED, tris=70, res=36), Part(sphere(.052, (.43, y + .45, .13)), RED, tris=100, res=36), Part(sphere(.052, (-.43, y + .42, .13)), RED, tris=100, res=36)])


def chess():
    """rice against tea, since half past six"""
    a = seated('chess', top=NAVY, style='bald', hair=GREY, beard='long', left=[(.18, 0, 0), (.32, -.24, .20), (.12, -.02, .30)], right='front')
    b = seated('chessb', top=EARTH, fat=.22, belly=.05, style='short', hair=GREY, beard='tache', left='front', right=[(.18, 0, 0), (.42, .06, .10), (.34, .26, .34)])
    b.parts.append(Part(cyl(.042, .016, .006, (.345, 1.21, .355)), RED, tris=90, res=36))
    table = [Part(union(box(.31, .035, .31, .015, (0, .66, 0)), *[box(.030, .31, .030, .008, (x, .32, z)) for x in (-.24, .24) for z in (-.24, .24)]), WOOD, tris=300, res=100), Part(box(.27, .008, .27, .004, (0, .70, 0)), CREAM, tris=60, res=60),
             Part(union(*[box(.262, .003, .0045, .001, (0, .7085, -.24 + .08 * i)) for i in range(7)], *[box(.0045, .003, .262, .001, (-.24 + .08 * i, .7085, 0)) for i in range(7)]), INK, tris=320, res=150)]
    men = [(-.24, -.16), (-.08, -.24), (.08, -.08), (.16, .08), (-.16, .08), (.0, .16), (.24, .24), (-.08, .0), (.16, -.24)]
    table += [Part(union(*[cyl(.032, .014, .006, (x, .725, z)) for x, z in men[::2]]), LINEN, tris=260, res=110), Part(union(*[cyl(.032, .014, .006, (x, .725, z)) for x, z in men[1::2]]), RED, tris=240, res=110)]
    return Thing('chess', moved(a, x=-.72, turn=90) + moved(b, x=.76, turn=-90) + table, {}, wide=1.3)


def eater():
    """he has only borrowed some soy sauce"""
    pot = [Part(lathe([(0, 0), (.17, 0), (.24, .10), (.25, .22), (.20, .27), (.17, .25), (.0, .22)]).t(.62, .38, .34), INK, tris=360, res=90), Part(union(box(.20, .018, .20, .008, (.62, .36, .34)), *[box(.02, .17, .02, .005, (.62 + a, .17, .34 + b)) for a in (-.15, .15) for b in (-.15, .15)]), WOOD, tris=220, res=90),
           Part(union(*[union(rcone((.62 + s * .06, .58, .34), (.62 + s * .12, .86, .30), .050, .022), k=.02) for s in (-1, 1)]), YELLOW, tris=180, res=66), Part(union(*[ell(.045, .016, .05, (.62 + s * .125, .88, .30)) for s in (-1, 1)]), YELLOW, tris=120, res=50)]
    return seated('eater', top=OLIVE, fat=.16, belly=.08, style='short', beard='stubble', left='hold', right=[(.18, 0, 0), (.40, -.18, .16), (.13, .08, .34)], sleeve=.7, face='shut',
                  extra=lambda y, h, r: pot + [Part(union(ell(.085, .070, .070, (.12, y + .10, .375)), cap((.17, y + .07, .37), (.26, y + .0, .38), .020), sphere(.028, (.275, y - .01, .385)), k=.02), YELLOW, tris=240, res=60), Part(union(ell(.03, .11, .012).rz(24).t(.12, h + .30, .02), ell(.026, .09, .012).rz(-30).t(-.10, h + .29, -.04)), LINEN, tris=140, res=60),
                                               Part(cone(.055, .10, .040, .01, (-.31, y - .18, .37)), LINEN, tris=120, res=46), Part(box(.07, .07, .012, .006).t(-.10, y - .32, .225), RED, tris=60, res=40)])


def sneak():
    """on tiptoe, with something in a sack that has an opinion about it"""
    sack = lambda y: [Part(union(ell(.24, .28, .22, (.10, y - .16, -.34)), ell(.08, .10, .08, (.16, y + .12, -.22)), k=.10), EARTH, tris=420, res=84), Part(union(sphere(.070, (.02, y + .15, -.42)), rcone((.04, y - .02, -.38), (.02, y + .13, -.42), .075, .055), k=.03), LINEN, tris=220, res=60),
                      Part(union(sphere(.026, (.02, y + .235, -.43)), sphere(.026, (.02, y + .23, -.465)), sphere(.022, (.02, y + .225, -.395))), RED, tris=100, res=40), Part(rcone((-.03, y + .15, -.45), (-.10, y + .14, -.48), .020, .004), YELLOW, tris=50, res=26), Part(sphere(.012, (-.045, y + .175, -.41)), INK, tris=40, res=20)]
    return person('sneak', top=OLIVE, fat=.12, left=[(.18, 0, 0), (.34, .06, .18), (.10, .10, .34)], right=[(.18, 0, 0), (.32, .10, -.02), (.17, .06, -.16)], legs='trousers', leg=EARTH, style='short', beard='stubble', face='open', sleeve=.7,
                  extra=lambda y, h, r: sack(y) + [Part(union(ell(.285, .10, .28, (0, h + .19, -.01)), ell(.17, .02, .13, (0, h + .12, .24)), k=.03), INK, tris=300, res=76)])


def calli():
    """one more word, and it has to be the right one"""
    brush = lambda y: [Part(cap((.06, .34, .62), (.02, y + .62, .26), .032), WOOD, tris=140, res=120), Part(union(ell(.075, .17, .075).rx(-14).t(.075, .20, .655), k=.02), INK, tris=200, res=66), Part(torus(.05, .016).rx(-14).t(.062, .36, .612), RED, tris=120, res=46)]
    return person('calli', robe=.88, style='bald', hair=GREY, beard='long', face='shut', left=[(.18, 0, 0), (.32, -.16, .18), (.05, -.10, .38)], right=[(.18, 0, 0), (.32, .02, .16), (.05, .14, .32)], legs='trousers', belt=INK, extra=lambda y, h, r: brush(y))


def _mahj(name, k, **kw):
    tiles = lambda y: [Part(union(*[box(.026, .036, .017, .005, (-.17 + .057 * i, y - .27, .53)) for i in range(7)]), LINEN, tris=260, res=110), Part(box(.24, .012, .055, .005, (0, y - .315, .53)), LEAF, tris=60, res=60)]
    return seated(name, style='bun', left='front', extra=lambda y, h, r: tiles(y) + (kw['more'](y, h, r) if 'more' in kw else []), **{a: b for a, b in kw.items() if a != 'more'})


def mahj():
    """there is one chair left"""
    return _mahj('mahj', 0, right='up', face='sing', fat=.10, more=lambda y, h, r: [Part(union(sphere(.045, (.17, h + .20, .10)), sphere(.045, (.23, h + .14, .08))), RED, tris=120, res=50)])


def mahjb():
    """she has had this hand for an hour"""
    return _mahj('mahjb', 1, right=[(.18, 0, 0), (.34, -.20, .22), (.13, -.03, .33)], face='glasses', hair=GREY)


def dyer():
    """her hands are blue all year round"""
    cloth = lambda y: [Part(union(box(.17, .30, .012, .006).rx(-10).t(.02, y - .36, .47), box(.17, .05, .05, .03, (.02, y - .08, .42)), k=.03), NAVY, tris=260, res=80), Part(union(*[sphere(.026, (x, y - .30 - .12 * k, .47 + .018 * k)) for x in (-.09, .02, .13) for k in range(3)]), LINEN, tris=220, res=90)]
    return person('dyer', style='bun', left=[(.18, 0, 0), (.34, -.10, .16), (.13, -.08, .40)], right=[(.18, 0, 0), (.34, -.10, .16), (.13, -.08, .40)], sleeve=.45, apron=LINEN, legs='trousers', leg=NAVY,
                  extra=lambda y, h, r: cloth(y) + [Part(torus(r * 1.0, .038, (0, h + .10, -.02)).rx(-8), LINEN, tris=260, res=80)])


def brolly():
    """one more petal"""
    top = lambda y: [Part(cone(.40, .035, .115, .012).cut(cone(.38, .015, .115, .01, (0, -.035, 0)), .008).rx(46).t(-.04, y - .30, .50), YELLOW, tris=520, res=100), Part(union(*[ell(.044, .016, .044, (.20 * np.sin(a), .022, .20 * np.cos(a))) for a in (.3, 1.557, 2.813, 4.07, 5.327)]).rx(46).t(-.04, y - .30, .50), RED, tris=280, res=90), Part(cap((-.04, y - .44, .36), (-.04, y - .18, .62), .015), WOOD, tris=80, res=80)]
    return seated('brolly', style='braid', left=[(.18, 0, 0), (.36, -.18, .10), (.26, -.38, .32)], right=[(.18, 0, 0), (.36, -.06, .20), (.16, -.06, .46)], sleeve=.6, apron=LINEN,
                  extra=lambda y, h, r: top(y) + [Part(cap((.16, y - .06, .54), (.06, y - .17, .60), .011), WOOD, tris=60, res=50), Part(sphere(.022, (.055, y - .18, .605)), RED, tris=50, res=26)])


def stirrer():
    """three summers, and somebody has to stir it"""
    paddle = lambda y: [Part(cap((.10, .22, .64), (-.06, y + .52, .22), .026), WOOD, tris=120, res=120), Part(box(.085, .17, .020, .015).rx(-20).t(.115, .20, .665), WOOD, tris=110, res=60)]
    return person('stirrer', fat=.24, belly=.07, sleeve=.35, apron=LINEN, beard='stubble', left=[(.18, 0, 0), (.32, -.18, .20), (.02, -.14, .42)], right=[(.18, 0, 0), (.32, .02, .18), (.0, .16, .34)], legs='trousers', leg=EARTH,
                  extra=lambda y, h, r: paddle(y) + [Part(straw_hat(h + .15, .46), CREAM, tris=420, res=92)])


def carpenter():
    """he has built forty of them and cannot swim"""
    ham = lambda y: [Part(cap((.30, y + .30, .16), (.30, y + .62, .24), .018), WOOD, tris=70, res=60), Part(box(.045, .045, .11, .015).rx(-14).t(.30, y + .62, .26), INK, tris=100, res=50)]
    return person('carpenter', left='front', right=[(.18, 0, 0), (.38, .08, .04), (.30, .34, .16)], sleeve=.35, apron=EARTH, beard='tache', style='short', legs='trousers', leg=NAVY,
                  extra=lambda y, h, r: ham(y) + [Part(cap((.235, h + .06, .10), (.265, h + .10, -.10), .013), YELLOW, tris=60, res=40), Part(box(.16, .022, .045, .008).rz(6).t(-.10, y - .26, .36), WOOD, tris=80, res=50), Part(union(ell(.27, .08, .27, (0, h + .20, -.02)), torus(.255, .030, (0, h + .15, -.02)), k=.02), LINEN, tris=300, res=76)])


def noodler():
    """one noodle. From one end to the other, one"""
    line = lambda y: [Part(union(*[tube(bez([(-.60, y + .08 - .006 * k, .20), (-.30, y - .34 - .055 * k, .30), (0, y - .50 - .065 * k, .33), (.30, y - .34 - .055 * k, .30), (.60, y + .08 - .006 * k, .20)], 12), .013) for k in range(6)]), CREAM, tris=900, res=140)]
    up = [(.18, 0, 0), (.40, .02, .08), (.58, .20, .18)]
    return person('noodler', fat=.20, belly=.05, apron=LINEN, sleeve=.40, left=up, right=up, face='shut', legs='trousers', leg=NAVY, wide=.7,
                  extra=lambda y, h, r: line(y) + [Part(union(cyl(.225, .07, .03, (0, h + .22, -.02)), ell(.25, .11, .25, (0, h + .31, -.02)), k=.04), LINEN, tris=320, res=80)])


ALL = [bather, donkey, spinner, pillow, strong, elope, miss, lanternman, newmum, expecting, midwife, dad, dadup, chess, eater, sneak, calli, mahj, mahjb, dyer, brolly, stirrer, carpenter, noodler]
