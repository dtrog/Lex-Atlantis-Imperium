"""Female cast of the immersive set: speculatrix_shade, praetoria_sentinel, matrona_consort.

Run headless:
  Blender -b --factory-startup --python scripts/blender/immersive_cast_female.py -- [ids...] [--no-preview] [--no-deform]

Uses scripts/blender/immersive_cast_kit.py read-only (Cast, body, head, hand, foot, shell, band,
revolve, plate, tube, box, prism, cape, pteruges, finish, deform_report, render_preview).
Metres, Z up, facing -Y, character left = +X.
"""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.join(os.getcwd(), "scripts/blender")
sys.path.insert(0, HERE)
import bpy
from immersive_cast_kit import *

Z = vec(0, 0, 1)


# ---------------------------------------------------------------- shared helpers
def arc(o, r, a0, a1, z, n, ry=None):
    """Horizontal arc of n points; angle 0 faces -Y, positive towards +X."""
    ry = ry or r
    return [vec(o[0] + r * math.sin(a), o[1] - ry * math.cos(a), z) for a in np.radians(np.linspace(a0, a1, n))]


def limb_bands(c, name, field, a, b, ts, width, thick, mat, tilt=0., **kw):
    """Rings along a limb from a to b."""
    ax = unit(vec(b) - a)
    for i, t in enumerate(ts):
        n = unit(ax + vec(0, tilt * (-1) ** i, 0))
        c.band("%s%d" % (name, i), field, vec(a) + (vec(b) - a) * t, n, width, thick, mat, rmax=.16, **kw)


def hairline(c, front, side, nape):
    """clip(p) < 0 where hair grows; heights in head units above the chin."""
    def f(p):
        y = (p[:, 1] - c.at(0, 0, 0)[1]) / c.u
        z = (p[:, 2] - c.chin) / c.u
        line = np.where(y < 0, side + (front - side) * ss(-y, .025, .066), side + (nape - side) * ss(y, .02, .06))
        return (line - z) * c.u
    return f


def sandal(c, sd, mat):
    """Military sandal: sole slab plus three fitted straps over the bare foot field."""
    S, s, sg = c.S, c.s, 1 if sd == "L" else -1
    x0, x1 = S["an" + sd][0], S["toe" + sd][0]
    out = [(x0 - .032 * s, .055 * s), (x0 - .035 * s, .0), (x1 - .043 * s, -.10 * s), (x1 - .036 * s, -.165 * s), (x1 - sg * .012 * s, -.192 * s),
           (x1 + .036 * s, -.160 * s), (x1 + .044 * s, -.10 * s), (x0 + .036 * s, .0), (x0 + .032 * s, .055 * s), (x0, .085 * s)]
    c.prism("sole" + sd, out, (0, 0, .0065), (1, 0, 0), (0, 1, 0), .013, mat, bone="foot" + sd)
    for i, (y, nz) in enumerate(((-.105, .25), (-.045, .55), (.012, .9))):
        c.band("strap%s%d" % (sd, i), "foot" + sd, (x0 + (x1 - x0) * -y / .165, y * s, .032 * s), (0, -1, nz), .016 * s, .004, mat, count=12, rows=2, ink=0, rmax=.12, bone="foot" + sd)


def lips(c):
    """Upper and lower lip in the Lips slot, laid on the carved mouth."""
    at, u = c.at, c.u
    o = at(0, -.02, .06)
    P = lambda x, z: c.ray(c.f_head, o, at(x, -.12, z) - o, .0007)

    def edge(sign, zs, radii, flat, seed):
        xs = (-.0195, -.0110, 0., .0110, .0195)
        pts = [P(x, z) for x, z in zip(xs, zs)]
        c.tube("%s%d" % (seed, sign), pts, np.array(radii) * u, "Lips", "head", 6, flat=flat)
    edge(1, (.0580, .0612, .0606, .0612, .0580), (.0010, .0023, .0025, .0023, .0010), .62, "lipU")
    edge(-1, (.0530, .0482, .0476, .0482, .0530), (.0010, .0029, .0032, .0029, .0010), .78, "lipL")


def cape_weights(c, top, z0):
    """Same torso -> cape blend the kit uses for cloaks, reused on their trims."""
    def w(V):
        W = c.weights(V, "torso")
        k = ss(z0 - V[:, 2], .02, .02 + top)[:, None]
        C = np.zeros_like(W); C[:, JI["cape"]] = 1
        return W * (1 - k) + C * k
    return w


# ---------------------------------------------------------------- speculatrix_shade
def speculatrix():
    c = Cast("speculatrix_shade", dict(L=(12, 21, 76, -14), R=(2, 22, 80, 8)),
             dict(muscle=.95, limb=.93, depth=.96, neck=1.05, stance=.086, bust=.86))
    S, s, H = c.S, c.s, c.H
    zb = S["hips"] + .072 * s
    # ---- skin. The fitted twill jacket and trousers are solid shells over the body field,
    # so only the neck and the skin inside the collar opening has to be tessellated.
    c.body(3000, cull=lambda p: p[:, 2] < S["neck"] - .018 * s)
    c.head(1900, hair="Hair", p=dict(w=.95, jaw=.93, chin=.95, brow=1.08, nose=1.06, nose_w=.9, bend=.0015, cheek=1.08, hollow=.8, lips=.92, eye=1.04, ears=.82, crease=.45))
    at, u = c.at, c.u
    lips(c)
    # loose dark locks escaping the hood on both cheeks
    for sg in (1, -1):
        o = at(sg * .02, -.025, .12)
        pts = [c.ray(c.f_head, o, at(sg * x, -.055, z) - o, .0006) for x, z in ((.075, .180), (.085, .150), (.083, .112), (.074, .068), (.066, .034))]
        c.tube("lock%d" % sg, pts, np.array([.0062, .0080, .0072, .0050, .0014]) * u, "Hair", "head", 5)
        pts = [c.ray(c.f_head, o, at(sg * x, -.060, z) - o, .0012) for x, z in ((.083, .132), (.090, .096), (.085, .060), (.076, .030))]
        c.tube("wisp%d" % sg, pts, np.array([.0030, .0044, .0036, .0012]) * u, "Hair", "head", 4)

    # ---- boots: soft tall leather shafts, cuffs, soles
    ztop = S["kneeZ"] - .040 * s
    for sd in "LR":
        an, toe = S["an" + sd], S["toe" + sd]
        sg = 1 if sd == "L" else -1
        x0, x1 = an[0], toe[0]
        c.foot(sd, 340, mat="HarnessLeather", bare=False, grow=.0065)
        out = [(x0 - .036 * s, .060 * s), (x0 - .040 * s, 0), (x1 - .045 * s, -.10 * s), (x1 - .038 * s, -.175 * s), (x1 - sg * .012 * s, -.200 * s),
               (x1 + .038 * s, -.166 * s), (x1 + .046 * s, -.10 * s), (x0 + .039 * s, 0), (x0 + .036 * s, .060 * s), (x0, .092 * s)]
        c.prism("sole" + sd, out, (0, 0, .0075), (1, 0, 0), (0, 1, 0), .015, "InkRecess", bone="foot" + sd)
        wr = lambda p, an=an: (.0038 * np.sin(p[:, 2] * 125 + 2.0 * np.sin(np.arctan2(p[:, 0] - an[0], p[:, 1] - an[1]) * 3 + .6)) + .0016 * np.sin(p[:, 2] * 61 + 1.2)) * ss(ztop - p[:, 2], 0, .10)
        c.shell("bootshaft" + sd, "leg" + sd, .016, lambda p: np.maximum(p[:, 2] - ztop, .040 * s - p[:, 2]), (an[0] - .15, -.20, .02), (an[0] + .15, .16, ztop + .03), 230, "HarnessLeather", h=.0115, group="leg" + sd, wrinkle=wr)
        c.band("bootcuff" + sd, "leg" + sd, vec(an[0], an[1], ztop - .026 * s), unit(an - S["kn" + sd]), .044 * s, .006, "HarnessLeather", off=.0185, count=16, rows=3, bulge=.003, flare=.006, ink=.004, rmax=.16, group="leg" + sd)
        c.band("ankstrap" + sd, "leg" + sd, vec(an[0], an[1], an[2] + .050 * s), unit(an - S["kn" + sd]), .019 * s, .0045, "HarnessLeather", off=.0175, count=14, rows=2, bulge=.0015, ink=.003, rmax=.16, group="leg" + sd)
        p = c.surface_ring("leg" + sd, vec(an[0], an[1], an[2] + .050 * s), unit(an - S["kn" + sd]), 6, ref=(sg, 0, 0), rmax=.16, off=.0225)[0][0]
        c.box("ankbuckle" + sd, p, (.011, .022, .026), "BrassFitting", "shin" + sd, bevel=.003)

    # ---- trousers and jacket
    zt = S["kneeZ"] - .030 * s
    c.shell("trousers", "body", .009, lambda p: np.maximum.reduce([p[:, 2] - (S["hips"] + .065 * s), zt - p[:, 2], np.hypot(p[:, 0], p[:, 1] - .012) - .30]),
            (-.34, -.26, zt - .035), (.34, .30, S["hips"] + .065 * s + .035), 780, "InkTwill", h=.012, wrinkle=lambda p: .0024 * np.sin(p[:, 2] * 118 + p[:, 0] * 26))

    def jclip(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        th = np.arctan2(x, -y)
        hem_z = S["hips"] + (.042 - .158 * np.exp(-((th + .60) / .38) ** 2) - .030 * np.exp(-((th - .95) / .36) ** 2) - .012 * np.exp(-((th - 2.0) / .5) ** 2)) * s
        low = hem_z - z
        top = z - (S["neck"] + .022 * s)
        r = np.hypot(x, y - .012)
        zc0 = S["neck"] - .045 * s
        op_r = (.055 + .62 * np.maximum(0, z - zc0) / s) * s
        collar = np.where(z > zc0, op_r - r, -1.0)
        return np.maximum.reduce([low, top, collar])
    c.shell("jacket", "body", .0115, jclip, (-.44, -.42, S["hips"] - .12 * s), (.44, .34, S["neck"] + .07 * s), 1500, "InkTwill", h=.0125,
            wrinkle=lambda p: .0018 * np.sin((p[:, 2] - S["waist"]) * 92 + np.arctan2(p[:, 0], -p[:, 1]) * 3) * np.exp(-((p[:, 2] - S["waist"] + .04 * s) / (.085 * s)) ** 2))

    # ---- shoulder cowl of the cloak
    def cowlclip(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        th = np.arctan2(x, -(y - .012))
        top = z - (S["neck"] + .010 * s)
        # short shoulder mantle: dips to a point over the sternum, stands a little higher at the nape
        low = S["neck"] - .048 * s - .070 * s * np.exp(-((np.abs(th) - .10) / .46) ** 2) + .030 * s * np.exp(-((np.abs(th) - np.pi) / .5) ** 2)
        below = low - z
        r_out = np.hypot(x * .92, y - .010) - .178 * s
        return np.maximum.reduce([top, below, r_out])
    c.shell("cowl", "body", .0155, cowlclip, (-.28, -.25, S["neck"] - .15 * s), (.28, .26, S["neck"] + .07 * s), 620, "CloakWool", h=.0105,
            wrinkle=lambda p: .0024 * np.sin(np.arctan2(p[:, 0], -(p[:, 1] - .012)) * 11 + p[:, 2] * 52) + .0012 * np.sin(p[:, 2] * 120 + p[:, 0] * 40))

    # ---- hood: skull wrap, draped cowl sides and a sharp backward peak at the bbox height
    E = lambda x, y, z, a, b, d: ell(at(x, y, z), vec(a, b, d) * u)
    K = lambda a, b, ra, rb: cone(at(*a), at(*b), ra * u, rb * u)
    bump = lambda p: c.f_head(p) - .0145
    peak = blend([(K((0, .040, .190), (0, .078, .258), .062, .030), .016 * u), (K((0, .078, .258), (0, .132, .302), .030, .0025), .010 * u)], .016 * u)
    cowlhead = E(0, .040, .040, .088, .094, .088)
    solid = blend([(bump, .020 * u), (peak, .026 * u), (cowlhead, .030 * u)], .02 * u)
    carved = carve(solid, [E(0, -.092, .094, .059, .082, .094)], .008 * u)

    def hoodf(p):
        d = carved(p)
        th = np.arctan2(p[:, 0], -(p[:, 1] - .03))
        d = d - .0017 * np.sin(th * 7.0 + p[:, 2] * 22.0) * ss(c.chin + .11 * u - p[:, 2], 0, .06 * u)
        return np.maximum(d, (c.chin - .035 * u) - p[:, 2])
    c.sculpt("hood", hoodf, at(-.165, -.16, -.075), at(.165, .215, .325), .0068, 950, "CloakWool", bone="head", cyl=True)

    # ---- the single cyan lens over the LEFT eye, in a steel housing on the right brow line
    le = at(.031, -.0705, .1125)
    o = at(.031, -.020, .1125)
    d = at(.031, -.19, .1130) - o
    p = c.ray(c.f_head, o, d, .0012)
    n = unit(d)
    c.revolve("lensring", p - n * .003, n, [(.0225, -.002), (.0225, .0045), (.0195, .0080), (.0152, .0072), (.0146, -.002)], "PlateSteel", 16, bone="head", ref=Z)
    c.revolve("lensglass", p - n * .003, n, [(.0148, .0005), (.0148, .0038), (.009, .0068), (0, .0085), (0, .0005)], "LensHolo", 16, bone="head", ref=Z)
    lat = unit(vec(1, 0, 0) - n * n[0])
    e1, e2, _ = frame(n, Z)
    for i in range(4):
        a = math.radians(45 + 90 * i)
        c.ball("lensrivet%d" % i, p - n * .003 + n * .0068 + (e1 * math.cos(a) + e2 * math.sin(a)) * .0192, .0024 * s, "PlateSteel", "head", 6, 4)
    c.tube("lensarm", [p + n * .003 + lat * .0205, at(.076, -.064, .114), at(.092, -.040, .122)], np.array([.0042, .0038, .0030]) * s, "PlateSteel", "head", 5)

    # ---- twin short curved blades, one in each hand
    for sd, sg, tilt in (("L", 1, 24.), ("R", -1, 36.)):
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        f = unit(wr - el)
        up = unit(Z - f * (Z @ f))
        ax = unit(f * math.cos(math.radians(tilt)) + up * math.sin(math.radians(tilt)))
        r = .0125 * s
        g = c.hand(sd, ax, r, tris=470)
        ex = unit(np.cross(Z, ax)) * sg
        ez = unit(np.cross(ex, ax))
        c.tube("grip" + sd, [g + ax * t for t in (-.060, -.032, 0, .030, .052)], np.array([.0115, .0145, .0135, .0145, .0120]) * s, "HarnessLeather", "hand" + sd, 8)
        c.ball("pommel" + sd, g - ax * .068, np.array([.014, .014, .017]) * s, "BrassFitting", "hand" + sd, 8, 5)
        c.box("guard" + sd, g + ax * .050, (.080, .018, .024), "BrassFitting", "hand" + sd, axes=(ex, ez, ax), bevel=.005)
        bl = [(-.016, .050), (-.022, .12), (-.010, .20), (.020, .26), (.058, .305), (.050, .27), (.036, .20), (.022, .13), (.014, .050)]
        c.prism("blade" + sd, bl, g, ex, ax, .009, "BladeSteel", edge=.55, bone="hand" + sd)
        # raised fuller line on both faces
        cl = [g + ax * t + ex * (x) for x, t in ((.004, .062), (.000, .12), (.010, .19), (.030, .245), (.049, .288))]
        for q in (-1, 1):
            c.tube("bladeink%s%d" % (sd, q), [p0 + ez * q * .0046 for p0 in cl], np.array([.0018, .0022, .0018, .0014, .0008]), "InkRecess", "hand" + sd, 4)

    # ---- leather harness: bandolier from left shoulder to right hip, waist belt, three violet vials
    o = vec(0, .012, S["chest"] - .020 * s)
    n = unit(vec(-.72, 0, .694))
    c.band("bandolier", "torso", o, n, .044 * s, .0065, "HarnessLeather", off=.013, count=30, rows=3, bulge=.002, ink=.004, group="torso")
    e1 = vec(0, -1, 0)
    e2 = np.cross(n, e1)
    for i, deg in enumerate((4., -13., -30.)):
        th = math.radians(deg)
        D = unit(math.cos(th) * e1 + math.sin(th) * e2)
        ps = c.ray("torso", o, D, .0215)
        rv = .0098 * s
        a = unit(Z + D * .05)
        p0 = ps + D * (rv * .58)
        ts = np.array([-.030, -.0275, -.016, -.004, .008, .018, .024, .028]) * s
        rs = rv * np.array([.25, .88, 1., 1., 1., .96, .68, .62])
        c.tube("vial%d" % i, [p0 + a * t for t in ts], rs, "VialViolet", "chest", 8)
        c.tube("vialcap%d" % i, [p0 + a * t for t in np.array([-.0005, .0295, .0340, .0385]) * s], rv * np.array([.72, .82, .98, .80]), "BrassFitting", "chest", 8)
        c.tube("vialloop%d" % i, [p0 + a * (-.006 * s), p0 + a * (.006 * s)], rv * 1.16, "HarnessLeather", "chest", 8)

    c.band("belt", "torso", (0, .012, zb), Z, .058 * s, .009, "HarnessLeather", off=.013, count=28, rows=3, bulge=.0025, ink=.0045, group="torso")
    pb = c.ray("torso", (0, .012, zb), (0, -1, 0), .0245)
    c.box("buckle", pb + (0, -.002, 0), (.048 * s, .014, .050 * s), "BrassFitting", "pelvis", bevel=.005)
    c.box("bucklein", pb + (0, -.0105, 0), (.028 * s, .004, .030 * s), "InkRecess", "pelvis", bevel=.0012)
    for q in (-1, 1):
        c.ball("bucklerivet%d" % q, pb + (0, -.009, 0) + (q * .019 * s, 0, 0), .0036 * s, "BrassFitting", "pelvis", 6, 4)

    # asymmetric twill closure: brass buttons along a dark diagonal seam from right collar to left hip
    knots = [(-.085, S["chest"] + .042 * s), (-.036, S["chest"] - .022 * s), (.018, S["waist"] + .012 * s), (.070, S["hips"] + .078 * s)]
    P = lambda x, z, off: c.ray("torso", (x, .012, z), (0, -1, 0), off)
    bt = []
    for t in np.linspace(0, 3, 13):
        i = min(2, int(t))
        k = t - i
        x = (knots[i][0] * (1 - k) + knots[i + 1][0] * k) * s
        z = knots[i][1] * (1 - k) + knots[i + 1][1] * k
        bt.append(P(x, z, .0132))
    c.tube("closure", bt, .0022 * s, "InkRecess", sides=4, group="torso")
    for i, t in enumerate((0., 1., 2., 3.)):
        x = knots[i][0] * s
        z = knots[i][1]
        c.ball("button%d" % i, P(x, z, .0132) + (0, -.0025 * s, 0), .0068 * s, "BrassFitting", seg=7, rings=4, group="torso")

    # ---- leather bracers over the sleeves
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        el, wr = S["el" + sd], S["wr" + sd]
        ax = unit(wr - el)
        o2 = el + (wr - el) * .56
        c.band("bracer" + sd, "arm" + sd, o2, ax, .100 * s, .007, "HarnessLeather", off=.0135, count=14, rows=3, bulge=.0035, ink=.004, rmax=.14, group="arm" + sd)
        for j, dt in enumerate((-.030, .030)):
            pp = c.surface_ring("arm" + sd, o2 + ax * dt * s, ax, 4, ref=(sg, 0, 0), rmax=.14, off=.0245)[0][0]
            c.ball("bracerstud%s%d" % (sd, j), pp, .0062 * s, "BrassFitting", group="arm" + sd, seg=6, rings=4)

    # ---- knee plates: steel cops on leather straps with brass rims and boss
    for sd in "LR":
        kn = S["kn" + sd]
        axl = unit(kn - S["an" + sd])
        limb = "leg" + sd
        c.band("kneestrap" + sd, limb, kn + vec(0, 0, .002 * s), axl, .024 * s, .0035, "HarnessLeather", off=.0105, count=14, rows=2, ink=0, rmax=.16, group=limb)
        c.band("kneeplate" + sd, limb, kn + vec(0, 0, .004 * s), axl, .092 * s, .007, "PlateSteel", off=.0125, count=16, rows=5, span=160, ref=(0, -1, 0), bulge=.008, ink=.0045, rmax=.16, group=limb)
        for i, dz in enumerate((-.040, .040)):
            c.band("kneerim%s%d" % (sd, i), limb, kn + vec(0, 0, (.004 + dz) * s), axl, .010 * s, .0045, "BrassFitting", off=.0195, count=14, rows=2, span=156, ref=(0, -1, 0), ink=0, rmax=.16, bone="shin" + sd)
        pp = c.surface_ring(limb, kn + vec(0, 0, .004 * s), axl, 12, ref=(0, -1, 0), rmax=.16, off=.0285)[0][0]
        c.ball("kneeboss" + sd, pp, vec(.0105, .0060, .0125) * s, "BrassFitting", "shin" + sd, seg=8, rings=5)

    # ---- short split cloak on the cape bone: two separate panels with a crimson lining edge
    nu, nv = 6, 8
    for sg, nm in ((1, "L"), (-1, "R")):
        rows = []
        for i in range(nu):
            uu = i / (nu - 1)
            xt = sg * (.016 + uu * .150) * s
            zt = S["shL"][2] + (.026 - .050 * uu ** 1.5) * s
            ptop = c.ray("torso", (xt * .35, .012, zt), vec(sg * (.35 + .35 * uu), 1, 0), .020)
            L = (.50 + .105 * uu ** 1.2) * s
            col = []
            for j in range(nv):
                t = j / (nv - 1)
                x = xt + sg * (.030 + .090 * uu) * t * s + .012 * s * t * math.sin(uu * 8 + .5 * sg)
                y = ptop[1] + (.088 + .035 * uu) * t * s + s * t * (.013 * math.sin(uu * 7.5 + .9 * sg + t * 1.8) + .006 * math.sin(t * 6 + uu * 4.5))
                z = zt - t * L + .013 * s * t * t * math.sin(uu * 9 + 1.0 * sg)
                col.append(vec(x, y, z))
            rows.append(col)
        rows = np.array(rows)
        c.cape("cloak" + nm, "CloakWool", rows, thick=.008, ink=0, top=.11)
        wf = cape_weights(c, .11, rows[:, 0, 2].max())
        c.tube("cloakedge" + nm, [p + vec(0, .0092, 0) + vec(sg * .001, 0, 0) for p in rows[0]], .0036 * s, "CrimsonLining", wf, 5)
        c.tube("cloakhem" + nm, [p + vec(0, .0092, .0) for p in rows[:, -1]], .0036 * s, "CrimsonLining", wf, 5)
        # darker stitched fold down each panel face
        c.tube("cloakfold" + nm, [p + vec(0, .0094, 0) for p in rows[2]], .0024, "InkRecess", wf, 4)
    return c

# ---------------------------------------------------------------- praetoria_sentinel
def praetoria():
    c = Cast("praetoria_sentinel", dict(L=(10,22,55,-60), R=(-4,22,62,8)),
             dict(muscle=1.1, limb=1.06, depth=1.06, neck=1.15, stance=.115, bust=0))
    S, s, H, W = c.S, c.s, c.H, c.W
    # ---- skin: face, neck, arms and legs show around the armour
    def bodymask(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        return (z > S["waist"] - .03 * s) & (z < S["neck"] - .012 * s) & (np.abs(x) < S["shoulderX"] - .014 * s)
    c.body(2950, cull=bodymask)
    c.head(1900, hair="Hair", p=dict(w=1.0, jaw=1.01, chin=1.0, brow=1.15, nose=1.10, nose_w=1.04, bend=.002, cheek=1.07, hollow=.68, lips=.99, eye=1.03, ears=1.0, crease=.85))
    at, u = c.at, c.u
    # weathered cheek scar: a healed diagonal on the LEFT cheek
    o = at(0, -.02, .12)
    scar = [(.033, .143), (.037, .129), (.043, .113), (.046, .096), (.043, .080), (.048, .064)]
    c.tube("scar", [c.ray(c.f_head, o, at(x, -.10, z) - o, .0002) for x, z in scar], np.array([.0006, .0015, .0022, .0025, .0020, .0007]) * u, "InkRecess", "head", 4)
    # brow furrow and crow's feet carved with ink
    c.tube("frown1", [c.ray(c.f_head, o, at(.010, -.10, z) - o, .0002) for z in (.146, .153, .158)], np.array([.0006, .0014, .0006]) * u, "InkRecess", "head", 4)
    c.tube("frown2", [c.ray(c.f_head, o, at(-.011, -.10, z) - o, .0002) for z in (.147, .152, .157)], np.array([.0005, .0011, .0005]) * u, "InkRecess", "head", 4)
    # dark hair gathered at the nape under the helmet
    def napeclip(p):
        return np.maximum.reduce([.030 * u - p[:, 1], p[:, 2] - (c.chin + .118 * u), (c.chin + .030 * u) - p[:, 2]])
    c.shell("napehair", c.f_head, .0085, napeclip, (-.115, -.01, c.chin), (.115, .13, c.chin + .13 * u), 170, "Hair", h=.0075, bone="head",
            wrinkle=lambda p: .0013 * np.sin(p[:, 0] * 190 + p[:, 2] * 90))

    # ---- open-faced helmet with transverse crest
    zbrow = c.chin + .158 * u
    ztop = H + .022
    R = .090
    hc = vec(0, .010, 0)
    bowl = [(R * math.cos(math.radians(a)), zbrow + (ztop - zbrow) * math.sin(math.radians(a))) for a in range(0, 91, 15)]
    bowl += [((R - .008) * math.cos(math.radians(a)), zbrow + (ztop - .009 - zbrow) * math.sin(math.radians(a))) for a in range(75, -1, -15)]
    c.revolve("helmet", hc, Z, bowl, "HelmetSteel", 22, scale=(1.26, 1.0), bone="head")
    c.revolve("helmrim", hc, Z, [(R + .010, zbrow - .009), (R + .013, zbrow + .004), (R + .004, zbrow + .015), (R - .008, zbrow + .011), (R - .008, zbrow - .006)], "BrassEdge", 22, scale=(1.26, 1.0), bone="head")
    # brow peak: a flared visor band over the forehead
    c.revolve("browpeak", hc, Z, [(R + .006, zbrow + .014), (R + .024, zbrow + .004), (R + .024, zbrow - .006), (R + .006, zbrow - .019), (R - .006, zbrow - .012)], "HelmetSteel", 18, scale=(1.26, 1.0), span=150, ref=(0, -1, 0), bone="head")
    c.revolve("browtrim", hc, Z, [(R + .004, zbrow + .016), (R + .0255, zbrow + .0045), (R + .0255, zbrow - .0005), (R + .004, zbrow + .011)], "BrassEdge", 18, scale=(1.26, 1.0), span=148, ref=(0, -1, 0), bone="head")
    # flared neck guard at the back
    c.revolve("neckguard", hc, Z, [(.089, c.chin + .100 * u), (.112, c.chin + .060 * u), (.124, c.chin + .046 * u), (.120, c.chin + .038 * u), (.106, c.chin + .050 * u), (.088, c.chin + .080 * u)], "HelmetSteel", 16, scale=(1.0, 1.16), span=186, ref=(0, 1, 0), bone="head")
    c.revolve("necktrim", hc, Z, [(.113, c.chin + .064 * u), (.128, c.chin + .050 * u), (.123, c.chin + .038 * u), (.118, c.chin + .048 * u)], "BrassEdge", 16, scale=(1.0, 1.16), span=180, ref=(0, 1, 0), bone="head")
    # hinged cheek guards cut from the head surface
    for sd, sg in (("L", 1), ("R", -1)):
        def cheekclip(p, sg=sg):
            return np.maximum.reduce([.040 * u - sg * p[:, 0], p[:, 2] - (c.chin + .166 * u), (c.chin + .032 * u) - p[:, 2], p[:, 1] - .022 * u])
        c.shell("cheekguard" + sd, c.f_head, .0125, cheekclip, (-.135, -.155, c.chin), (.135, .125, c.chin + .19 * u), 185, "HelmetSteel", h=.0065, bone="head")
        pc = c.ray(c.f_head, at(sg * .025, .0, .115), at(sg * .2, .012, .155) - at(sg * .025, .0, .115), .0175)
        c.ball("cheekhinge" + sd, pc, vec(.011, .011, .012) * u, "BrassEdge", "head", 7, 4)
    # transverse crest in the XZ plane, reaching the bbox height
    Hmax = .1185
    NA = 17
    Rx = .101
    crest = []
    for i in range(NA):
        a = math.radians(-100 + 200 * i / (NA - 1))
        base = vec(Rx * math.sin(a), hc[1] + .003, ztop - (ztop - zbrow) * (1 - math.cos(a)) * .94)
        d = vec(math.sin(a), 0, math.cos(a))
        h = Hmax * (.30 + .70 * max(0., math.cos(math.radians(a) * .82)) ** 1.2)
        crest.append([base + d * (h * t) for t in (0., .34, .67, 1.)])
    crest = np.array(crest)
    c.plate("crest", crest, .026, "CrestTerracotta", normal=(0, 1, 0), bone="head")
    ridge = [p[0] + vec(math.sin(math.radians(-100 + 200 * i / (NA - 1))), 0, math.cos(math.radians(-100 + 200 * i / (NA - 1)))) * .0085 for i, p in enumerate(crest)]
    c.tube("crestbase", ridge, .0095, "BrassEdge", "head", 5)
    # carved bristle grooves on both faces of the crest (slab spans y = base .. base+.026)
    for q, fy in ((-1, -.0012), (1, .0272)):
        for i in (3, 5, 8, 11, 13):
            a = math.radians(-100 + 200 * i / (NA - 1))
            d = vec(math.sin(a), 0, math.cos(a))
            h = Hmax * (.30 + .70 * max(0., math.cos(math.radians(a) * .82)) ** 1.2)
            b = crest[i, 0] + vec(0, fy, 0)
            c.tube("crestgroove%d_%d" % (q, i), [b + d * (h * fr) for fr in (.10, .32, .56, .80)], .0021, "InkRecess", "head", 3)
    print("  crest z range", crest[..., 2].max(), crest[..., 2].min())

    # ---- practical scale cuirass (no sculpted breast cups)
    shX = S["shoulderX"]
    def cuirassclip(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        top = z - (S["neck"] - .002 * s)
        low = (S["waist"] - .045 * s) - z
        armhole = np.where(z > S["chest"] + .040 * s, np.abs(x) - (shX - .040 * s), -1.0)
        return np.maximum.reduce([top, low, armhole])
    c.shell("cuirass", "torso", .014, cuirassclip, (-.33, -.27, S["waist"] - .045 * s - .03), (.33, .29, S["neck"] + .03), 885, "BrassScale", h=.011, group="torso")
    c.band("cuirasshem", "torso", (0, .010, S["waist"] - .038 * s), Z, .020 * s, .004, "BrassEdge", off=.016, count=26, rows=2, ink=.003, group="torso")
    # leather girdle
    zg = S["waist"] - .004 * s
    c.band("girdle", "torso", (0, .010, zg), Z, .054 * s, .007, "UmberLeather", off=.017, count=24, rows=3, bulge=.002, ink=.004, group="torso")
    pg = c.ray("torso", (0, .010, zg), (0, -1, 0), .017 + .007 + .002 + .002)
    c.ball("girdlemedal", pg, vec(.020, .008, .022) * s, "BrassEdge", "pelvis", 8, 4)
    c.ball("girdlejewel", pg + vec(0, -.0065 * s, 0), vec(.0095, .004, .0105) * s, "UmberLeather", "pelvis", 7, 4)

    # ---- eagle badge in brass relief on the upper chest
    zc = S["chest"] + .052 * s
    Q = lambda x, z, off=.0165: c.ray("torso", (x, .012, z), (0, -1, 0), off)
    c.ball("eaglebody", Q(0, zc, .0172) + (0, -.002, 0), vec(.0105, .008, .0155) * s, "BrassEdge", "chest", 8, 4)
    hd = Q(0, zc + .022 * s, .0172) + (0, -.003, 0)
    c.ball("eaglehead", hd, vec(.0066, .006, .0068) * s, "BrassEdge", "chest", 7, 4)
    c.tube("eaglebeak", [hd + (0, -.003 * s, -.001 * s), hd + (0, -.014 * s, -.006 * s)], np.array([.0042, .0009]) * s, "BrassEdge", "chest", 5)
    for sg in (1, -1):
        for k in range(5):
            zs = zc + (.000 + .0118 * k) * s
            xt = sg * (.064 - .0058 * k) * s
            a0 = Q(sg * .008 * s, zc + .004 * s, .0174) + (0, -.002, 0)
            mid = Q(sg * (.064 - .0058 * k) * .56 * s, zs + .0075 * s, .0174) + (0, -.002, 0)
            tip = Q(xt, zs, .0174) + (0, -.002, 0)
            c.tube("eaglewing%d_%d" % (sg, k), [a0, mid, tip], np.array([.0036, .0054, .0011]) * s, "BrassEdge", "chest", 5)
    for k, ox in enumerate((-.013, 0., .013)):
        a0 = Q(0, zc - .010 * s, .0174) + (0, -.002, 0)
        tip = Q(ox * s, zc - .036 * s, .0174) + (0, -.002, 0)
        c.tube("eagletail%d" % k, [a0, (a0 + tip) / 2 + (0, -.0015, 0), tip], np.array([.0042, .0048, .0010]) * s, "BrassEdge", "chest", 5)

    # ---- square layered shoulder lames fitted over the deltoid, brass rim, rank ticks on the left
    for sd, sg in (("L", 1), ("R", -1)):
        field = "arm" + sd
        sh, el = S["sh" + sd], S["el" + sd]
        a = unit(el - sh)
        o = vec(sg * .72, -.05, .70)
        od = unit(o - a * float(o @ a))
        ch = math.cos(math.radians(108.))
        for j, (lo_, hi_, off_) in enumerate(((-.040, .046, .0140), (.032, .096, .0110), (.080, .150, .0075))):
            def lameclip(p, lo_=lo_, hi_=hi_):
                v = p - sh
                al = v @ a
                rv = v - a * al[:, None]
                rn = np.linalg.norm(rv, axis=1)
                cosang = (rv @ od) / np.maximum(rn, 1e-9)
                return np.maximum.reduce([lo_ - al, al - hi_, ch - cosang])
            c.shell("pauldron%s%d" % (sd, j), field, off_, lameclip, sh - vec(.16, .16, .16), sh + vec(.16, .16, .16), 128, "HelmetSteel", h=.0068, group=field)
        c.band("pauldrontrim" + sd, field, sh + a * (-.002), a, .016, .0055, "BrassEdge", off=.0135, count=16, rows=2, span=212, ref=od, bulge=.002, ink=0, rmax=.16, group=field)
        if sd == "L":
            tdir = unit(np.cross(a, od))
            for k, (ln, alk) in enumerate(((.030, .058), (.024, .072), (.018, .086))):
                pk = c.ray(field, sh + a * alk, od, .0118)
                c.box("rank%d" % k, pk, (ln * s, .0052 * s, .0024 * s), "RankHolo", "upperArmL", axes=(tdir, a, od), bevel=.0009)

    # ---- linen under-skirt and leather pteruges
    c.pteruges("skirtlinen", "IvoryLinen", S["waist"] - .026 * s, .312 * s, 14, off=.020, thick=.005, fill=1.0, flare=.014, rows=3, ink=False, split=.15)
    c.pteruges("skirtleather", "UmberLeather", S["waist"] - .030 * s, .236 * s, 10, off=.026, thick=.007, fill=.72, flare=.036, rows=3, ink=True, split=.15)

    # ---- long oxblood cloak from the shoulders to the ankles
    nu, nv = 11, 9
    zt = S["neck"] + .030 * s
    rows = []
    for i in range(nu):
        uu = -1 + 2 * i / (nu - 1)
        ztop_c = zt - .085 * s * abs(uu) ** 1.6
        xt = uu * .205 * s
        yt = c.ray("torso", (xt * .72, .012, ztop_c), vec(uu * .28, 1, 0), .030)[1] + .020 + .010 * abs(uu)
        Lc = (1.33 + .04 * math.sin(uu * 2.4 + .6)) * s
        col = []
        for j in range(nv):
            t = j / (nv - 1)
            x = xt + uu * (.030 + .056 * abs(uu)) * t * s + s * t * (.016 * math.sin(uu * math.pi * 5 + 1.3) + .008 * math.sin(t * 2.2 + uu * 1.5))
            y = yt + (.065 + .045 * (1 - uu * uu) + .075) * t * s + s * (.022 * t ** 1.2 * math.sin(uu * math.pi * 5 + .8) + .006 * t * math.sin(uu * math.pi * 2.3 + 1.9 * t))
            z = ztop_c - t * Lc + .012 * s * t ** 1.5 * math.sin(uu * math.pi * 5 + .7)
            col.append(vec(x, y, z))
        rows.append(col)
    rows = np.array(rows)
    c.cape("cloak", "OxbloodCloak", rows, thick=.008, ink=2, top=.14)
    # brass fibulae pinning it at the collar bones
    for sg in (1, -1):
        p = Q(sg * .088 * s, S["neck"] - .085 * s, .0165) + vec(0, -.002, 0)
        c.revolve("fibula%d" % sg, p, (0, -1, 0), [(.0235 * s, -.001), (.0235 * s, .004), (.018 * s, .0075), (0, .0085), (0, -.001)], "BrassEdge", 12, ref=Z, bone="chest")
        c.ball("fibulaboss%d" % sg, p + vec(0, -.009, 0), vec(.008, .007, .008) * s, "OxbloodCloak", "chest", 7, 4)

    # ---- greaves: steel shells with brass rims and a central ridge
    for sd in "LR":
        limb = "leg" + sd
        kn, an = S["kn" + sd], S["an" + sd]
        axl = unit(an - kn)
        ln = float(np.linalg.norm(an - kn))
        width = ln * .90
        centre = kn + (an - kn) * .47
        c.band("greave" + sd, limb, centre, axl, width, .008, "HelmetSteel", off=.007, count=16, rows=5, span=235, bulge=.0045, ink=.004, rmax=.16, group=limb)
        for q in (-1, 1):
            c.band("greaverim%s%d" % (sd, q), limb, centre + axl * (q * width * .475), axl, .016 * s, .0048, "BrassEdge", off=.0155, count=16, rows=2, span=230, ink=0, rmax=.16, group=limb)
        pts = [c.surface_ring(limb, kn + (an - kn) * t, axl, 4, ref=(0, -1, 0), off=.0188, rmax=.16)[0][0] for t in (.06, .20, .36, .52, .68, .84, .95)]
        c.tube("greaveRidge" + sd, pts, np.array([.0060, .0056, .0052, .0050, .0048, .0042, .0030]) * s, "BrassEdge", sides=5, group=limb)
        # military sandals over bare feet
        c.foot(sd, 280)
        sandal(c, sd, "UmberLeather")

    # ---- longsword in the RIGHT hand
    el, wr = S["elR"], S["wrR"]
    f = unit(wr - el)
    up = unit(Z - f * (Z @ f))
    th = math.radians(58.)
    ax = unit(f * math.cos(th) + up * math.sin(th))
    g = c.hand("R", ax, .015 * s, tris=430)
    ex = unit(np.cross(ax, up))
    ez = unit(np.cross(ex, ax))
    c.tube("swordgrip", [g + ax * t for t in np.array([-.092, -.064, -.032, 0., .030, .058, .086]) * s], np.array([.015, .0175, .0158, .0145, .0155, .0172, .0155]) * s, "UmberLeather", "handR", 8)
    c.ball("swordpommel", g - ax * .102 * s, vec(.022, .022, .021) * s, "BrassEdge", "handR", 8, 4)
    c.box("swordguard", g + ax * .086 * s, (.192 * s, .030 * s, .022 * s), "BrassEdge", "handR", axes=(ex, ez, ax), bevel=.007 * s)
    bl = np.array([(-.028, .098), (-.027, .18), (-.022, .56), (-.015, .82), (0., .935), (.015, .82), (.022, .56), (.027, .18), (.028, .098)]) * s
    c.prism("swordblade", bl, g, ex, ax, .0115 * s, "SwordSteel", edge=.52, bone="handR")
    for q in (-1, 1):
        c.tube("swordfuller%d" % q, [g + ax * (tt * s) + ex * (q * .0064 * s) for tt in (.13, .28, .46, .64, .78)], np.array([.0030, .0032, .0030, .0024, .0010]) * s, "InkRecess", "handR", 4)

    # ---- round shield on the LEFT forearm: bronze-faced, brass rim, amber inlay in the boss
    el, wr = S["elL"], S["wrL"]
    f = unit(wr - el)
    n0 = vec(0, -1, 0)
    n = unit(n0 - f * (n0 @ f))
    R = .300 * s
    o = el * .40 + wr * .60 + n * .085
    c.revolve("shield", o, n, [(R, -.012), (R, .010), (.75 * R, .020), (.42 * R, .036), (0, .046), (0, .036), (.42 * R, .026), (.75 * R, .012)], "BrassScale", 24, ref=Z, bone="foreArmL")
    c.revolve("shieldrim", o, n, [(R + .007, -.014), (R + .007, .013), (R - .003, .017), (R - .014, .011), (R - .012, -.012)], "BrassEdge", 24, ref=Z, bone="foreArmL")
    c.revolve("shieldboss", o + n * .040, n, [(.088, -.002), (.088, .006), (.070, .013), (.046, .017), (0, .018), (0, -.002)], "BrassEdge", 16, ref=Z, bone="foreArmL")
    c.revolve("shieldlamp", o + n * .0575, n, [(.030, 0.), (.030, .002), (.022, .0048), (0, .0058), (0, 0.)], "LampInlay", 14, ref=Z, bone="foreArmL")
    e1 = unit(Z - n * n[2]); e2 = np.cross(n, e1)
    for k, rr in enumerate((.62 * R, .83 * R)):
        hh = .010 + .036 * (1 - (rr / R) ** 1.55)
        c.tube("shieldring%d" % k, [o + n * (hh + .0012) + (e1 * math.cos(t) + e2 * math.sin(t)) * rr for t in np.linspace(0, 2 * np.pi, 22, endpoint=False)], .0042 * s, "BrassEdge", "foreArmL", 4, closed=True)
    for k in range(8):
        t = k * np.pi / 4 + .2
        c.ball("shieldrivet%d" % k, o + n * .0135 + (e1 * math.cos(t) + e2 * math.sin(t)) * (R - .006), .0068 * s, "BrassEdge", "foreArmL", 6, 3)
    c.band("shieldloop", "armL", el * .62 + wr * .38, f, .046 * s, .007, "UmberLeather", off=.002, count=12, rows=2, ink=0, rmax=.13, bone="foreArmL")
    ga = unit(Z - f * (Z @ f))
    g = c.hand("L", ga, .013 * s, tris=430)
    c.tube("shieldhandle", [g + ga * t for t in np.array([-.088, -.040, 0., .040, .088]) * s], np.array([.0115, .0128, .0135, .0128, .0115]) * s, "UmberLeather", "handL", 6)
    for q in (-1, 1):
        kpt = g + ga * (q * .075 * s)
        c.tube("shieldbrace%d" % q, [kpt, kpt + n * float((o - kpt) @ n + .014)], .0105, "UmberLeather", "foreArmL", 5)
    return c

# ---------------------------------------------------------------- matrona_consort
def _finalise_weights(W):
    """Clip to the four strongest influences, drop dust, normalise rows."""
    W = np.clip(np.array(W, dtype=float, copy=True), 0., None)
    drop = np.argsort(-W, axis=1)[:, 4:]
    np.put_along_axis(W, drop, 0., axis=1)
    W[W < .004] = 0.
    return W / np.maximum(W.sum(axis=1, keepdims=True), 1e-12)


def _matrona_repair(c):
    """Deformation pass for the Matrona Consort (skin, trousers, stola).

    Kept in the cast script so the shared, frozen kit stays untouched.
    * Shoulder/elbow skin: arm ownership is raised to at least the surface
      geodesic ownership measured from the wrist (torso->arm transition is
      spread over the shoulder cap instead of cutting through the armpit),
      then eased outward with a bounded radial lift.  This removes the
      spine residual from the inner arm and halves the >2x edges.
    * Crotch: thigh ownership in the narrow central gusset is relaxed toward
      the pelvis over a wide lateral window for both bare skin and trousers.
    * Stola: the four open wrap panels no longer ride rigidly on one thigh.
      Follow is angular (front centre strongest, sides/back trail), grows
      progressively from the waist, and below the knee is handed over to the
      shin so the cloth falls vertically over a bent knee instead of
      sticking out as a rigid triangular tent.  Hem piping uses the same law.
    """
    import heapq
    S, s = c.S, c.s
    J = JI
    parts = {p['name']: p for p in c.parts}
    B, TR = parts['body'], parts['trousers']
    V, T, W0 = B['V'], B['T'], B['W'].copy()
    n = len(V)
    E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
    adj = [[] for _ in range(n)]
    for (a, b), ln in zip(E, np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)):
        adj[a].append((b, ln)); adj[b].append((a, ln))

    def geod(srcs):
        dist = np.full(n, 1e9); pq = []
        for q in srcs:
            dist[q] = 0.; heapq.heappush(pq, (0., int(q)))
        while pq:
            dd, u = heapq.heappop(pq)
            if dd > dist[u]:
                continue
            for vv, ln in adj[u]:
                nd = dd + ln
                if nd < dist[vv]:
                    dist[vv] = nd; heapq.heappush(pq, (nd, vv))
        return dist

    # ---- 1. shoulder / elbow skin -------------------------------------
    W = W0.copy()
    for sd in 'LR':
        dw = np.linalg.norm(V - S['wr' + sd], axis=1)
        g = geod(np.nonzero(dw < dw.min() + .02)[0])
        ci = [J[b + sd] for b in ('upperArm', 'foreArm', 'hand')]
        A = W0[:, ci].sum(axis=1)
        a = np.maximum(A, 1. - ss(g, .20, .40))
        armfrac = np.where(A > 1e-9, a / np.maximum(A, 1e-12), 0.)
        othfrac = np.where(A < 1. - 1e-9, (1. - a) / np.maximum(1. - A, 1e-12), 1.)
        W = W * othfrac[:, None]
        for k in ci:
            W[:, k] = W0[:, k] * armfrac
    for sd in 'LR':
        sh, el = S['sh' + sd], S['el' + sd]
        u = (el - sh) / np.linalg.norm(el - sh)
        dv = V - sh; tpar = dv @ u; rv = dv - tpar[:, None] * u
        r = np.linalg.norm(rv, axis=1)
        ci = [J[b + sd] for b in ('upperArm', 'foreArm', 'hand')]
        a = W[:, ci].sum(axis=1)
        core = (1. - ss(r, .045, .140)) * (1. - ss(g, .25, .44))
        a2 = a + (1. - a) * .16 * core
        af = np.where(a > 1e-9, a2 / np.maximum(a, 1e-12), 0.)
        oth = [k for k in range(W.shape[1]) if k not in ci]
        of = np.where(a < 1. - 1e-9, (1. - a2) / np.maximum(1. - a, 1e-12), 1.)
        W[:, oth] = W[:, oth] * of[:, None]
        for k in ci:
            W[:, k] = W[:, k] * af

    # ---- 2. crotch gusset: skin and trousers toward pelvis -------------
    def soften(Wx, P, f0, w0, w1, zlo, zhi, zfade, cols):
        Wx = Wx.copy()
        f = f0 + (1. - f0) * ss(np.abs(P[:, 0]), w0, w1)
        z = P[:, 2]
        vm = ss(z, zlo, zlo + zfade) * (1. - ss(z, zhi - zfade, zhi))
        fac = 1. - (1. - f) * vm
        rem = (1. - fac) * Wx[:, cols].sum(axis=1)
        Wx[:, cols] *= fac[:, None]
        Wx[:, J['pelvis']] += rem
        return Wx

    kneeZ, hips = S['kneeZ'], S['hips']
    Wb = soften(W, V, .55, .002, .130, kneeZ + .06, hips + .06, .07, [J['thighL'], J['thighR']])
    B['W'] = _finalise_weights(Wb)
    VT, WT0 = TR['V'], TR['W'].copy()
    Wt = soften(WT0, VT, .55, 0., .130, kneeZ + .05, hips + .06, .07, [J['thighL'], J['thighR'], J['shinL'], J['shinR']])
    TR['W'] = _finalise_weights(Wt)

    # ---- 3. draped stola: angular lag + shin fall below the knee --------
    zt0 = S['waist'] + .030 * s; yc = .012
    cf0, cf1, kfD, kfh, cb0, cb1, kbD, kbh = .90, .30, .44, .15, .46, .20, .48, .10
    for nm in ('stolaFrontR', 'stolaFrontL', 'stolaFrontRhem', 'stolaFrontLhem', 'stolaBackR', 'stolaBackL', 'stolaBackRhem', 'stolaBackLhem'):
        p = parts.get(nm)
        if p is None:
            continue
        Vp = p['V']; x, y, z = Vp[:, 0], Vp[:, 1], Vp[:, 2]
        th = np.arctan2(x, -(y - yc)); fr = np.cos(th)
        front = nm.startswith('stolaFront')
        sd = 'R' if (nm[:-3] if nm.endswith('hem') else nm).endswith('R') else 'L'
        if front:
            amp = cf0 + cf1 * np.maximum(fr, 0.); D, hh = kfD, kfh
        else:
            amp = cb0 + cb1 * np.maximum(-fr, 0.); D, hh = kbD, kbh
        amp = np.clip(amp, 0., .98)
        k = amp * ss(zt0 - z, .03, D)
        fsh = 1. - ss(z, kneeZ - hh, kneeZ + hh)
        Wc = c.weights(Vp, 'torso') * (1. - k)[:, None]
        Wc[:, J['thigh' + sd]] += k * (1. - fsh)
        Wc[:, J['shin' + sd]] += k * fsh
        p['W'] = _finalise_weights(Wc)


def matrona():
    c = Cast("matrona_consort", dict(L=(8,26,52,-20), R=(0,24,70,6)),
             dict(muscle=.90, belly=.68, bust=1.18, limb=1.10, depth=1.08, neck=1.06, stance=.088))
    S, s, H = c.S, c.s, c.H
    z0 = S["waist"] + .035 * s
    zlow = z0 - .020 * s
    shTop = S["neck"] + .038 * s

    def neckline(p):
        x, y = p[:, 0], p[:, 1]
        th = np.arctan2(x, -y)
        sx = np.abs(np.sin(th))
        base = np.where(np.cos(th) > 0, S["chest"] + .060 * s, S["chest"] + .125 * s)
        return base + (shTop - base) * ss(sx, .30, .98)

    # ---- skin: face, throat, upper chest in the neckline and bare arms
    def bodymask(p):
        x, z = p[:, 0], p[:, 2]
        return (z < neckline(p) - .003) & (np.abs(x) < .132)
    c.body(2600)
    c.head(1950, hair="SilverHair", p=dict(w=1.03, jaw=1.05, chin=1.02, brow=1.08, nose=1.10, nose_w=1.08, bend=.002, cheek=1.12, hollow=.35, lips=1.02, eye=1.0, ears=1.0, crease=1.7))
    at, u = c.at, c.u
    lips(c)
    # smile lines carved at the outer eye corners (weathered, kindly maturity)
    o = at(0, -.02, .12)
    for sg in (1, -1):
        c.tube("crow%d" % sg, [c.ray(c.f_head, o, at(sg * x, -.085, z) - o, .0002) for x, z in ((.050, .121), (.055, .118), (.059, .113))], np.array([.0008, .0007, .0004]) * u, "InkRecess", "head", 4)
        c.tube("smile%d" % sg, [c.ray(c.f_head, o, at(sg * x, -.085, z) - o, .0002) for x, z in ((.032, .064), (.036, .059), (.039, .053))], np.array([.0012, .0011, .0010, .0007])[:3] * u, "InkRecess", "head", 4)

    # ---- silver hair: combed mass, braided crown, high coiled bun
    c.shell("hair", c.f_head, .010, hairline(c, .195, .10, .030), at(-.108, -.115, .012), at(.108, .155, .280), 540, "SilverHair", h=.0062, bone="head",
            wrinkle=lambda p: .0016 * np.sin(p[:, 0] / u * 70 + p[:, 2] / u * 9) + .0008 * np.sin(p[:, 0] / u * 33 + p[:, 1] / u * 40))
    Cb = at(0, .028, .266)
    Rb = np.array([.052, .056, .041]) * u
    eb = ell(Cb, Rb)
    # tightly coiled chignon: fine flutes spiral around the bun's vertical axis
    c.sculpt("hairbun", lambda p: eb(p) + .0012 * np.cos(np.arctan2(p[:, 0] - Cb[0], p[:, 1] - Cb[1]) * 11 + (p[:, 2] - Cb[2]) / u * 55), Cb - Rb - .012, Cb + Rb + .012, .0042, 360, "SilverHair", bone="head")

    def braid(name, C, Rx, Ry, amp, rstr, turns, n, sides):
        t = np.linspace(0, 2 * np.pi, n, endpoint=False)
        for k in range(3):
            ph = 2 * np.pi * k / 3
            pts = C + np.stack([Rx * np.sin(t), -Ry * np.cos(t), np.zeros(n)], axis=1) + np.stack([np.sin(t) * amp * np.cos(turns * t + ph), -np.cos(t) * amp * np.cos(turns * t + ph), amp * np.sin(turns * t + ph)], axis=1)
            c.tube("%s%d" % (name, k), pts, rstr, "SilverHair", "head", sides, closed=True)
    braid("crownbraid", at(0, .0193, .196), .0875, .1055, .0058, .0068, 5, 30, 5)
    braid("bunbraid", at(0, .028, .256), .058, .062, .0048, .0056, 4, 28, 4)

    # ---- bronze diadem with central amber stone
    o = at(0, .016, .175)
    na = 15
    Pm = []
    for i in range(na):
        a = math.radians(-64 + 128 * i / (na - 1))
        zc = .200 + .030 * math.cos(math.radians((a * 180 / math.pi) * 90 / 64))
        tgt = at(math.sin(a) * .11, .016 - math.cos(a) * .11, zc)
        Pm.append(c.ray(c.f_head, o, tgt - o, .0165))
    Pm = np.array(Pm)
    wd = .030 * u
    Pd = np.array([[p - Z * wd * .5, p, p + Z * wd * .5] for p in Pm])
    c.plate("diadem", Pd, .0065, "BronzeFiligree", normal=(0, -1, 0), bone="head")
    cy = at(0, 0, 0)[1]
    for j, q in ((0, -1), (2, 1)):
        pts = []
        for i, p in enumerate(Pm):
            rd = unit(vec(p[0], p[1] - cy, 0))
            pts.append(p + Z * (q * wd * .5) + rd * .0042)
        c.tube("diademrim%d" % j, pts, .0034, "BrassEdge", "head", 5)
    pm = Pm[na // 2]
    c.ball("diadembezel", pm + vec(0, -.0055, 0), vec(.0145, .007, .0175), "BronzeFiligree", "head", 8, 4)
    c.ball("diademstone", pm + vec(0, -.0085, 0), vec(.0105, .0075, .0135), "HearthAmber", "head", 8, 4)
    for i in (1, 3, 5, 9, 11, 13):
        p = Pm[i]; rd = unit(vec(p[0], p[1] - cy, 0))
        c.ball("diademstud%d" % i, p + rd * .0068 + vec(0, 0, .003), .0046, "BrassEdge", "head", 6, 3)

    # ---- ivory stola bodice (draped over the bust, wide scoop neckline)
    def stola_clip(p):
        return np.maximum(p[:, 2] - neckline(p), zlow - p[:, 2])
    c.shell("stolaTop", "torso", .0115, stola_clip, (-.32, -.30, zlow - .03), (.32, .30, shTop + .01), 900, "IvoryStola", h=.0115, group="torso",
            wrinkle=lambda p: .0015 * np.sin(p[:, 0] * 120 + p[:, 2] * 35) + .0010 * np.sin(p[:, 2] * 260 + p[:, 1] * 60))
    # rolled neckline piping following the analytical neckline around the shoulders
    neckroll = []
    for k in range(44):
        th = -math.pi + 2 * math.pi * k / 44
        d = vec(math.sin(th), -math.cos(th), 0.)
        zz = float(neckline(np.array([d]))[0])
        neckroll.append(c.ray("torso", (0, .010, zz), d, .0115 + .0022))
    c.tube("neckroll", neckroll, .0052 * s, "IvoryStola", "auto", 5, closed=True, group="torso")

    # ---- dark trousers under the stola
    zhi = S["waist"] + .020 * s
    zlo = .050 * s
    c.shell("trousers", "body", .009, lambda p: np.maximum(p[:, 2] - zhi, zlo - p[:, 2]), (-.36, -.27, zlo - .03), (.36, .29, zhi + .03), 660, "InkTrousers", h=.012, group="pants",
            wrinkle=lambda p: .0010 * np.sin(p[:, 2] * 95 + p[:, 0] * 55))

    # ---- floor-near draped bell skirt, split at both sides
    zt0 = S["waist"] + .030 * s
    zt1 = .026
    yc = .012
    rx0, rxh = .225, .345
    ry0, ryh = .150, .245
    kf = 5.2
    def sk_r(t):
        return rx0 + (rxh - rx0) * t ** .9, ry0 + (ryh - ry0) * t ** .9
    def sk_fac(t, th):
        return 1 + .070 * t ** 1.2 * np.sin(kf * th + .35 + .45 * t)
    # The bell is four overlapping wrap panels (front/back x left/right) with no edges bridging the
    # centre. Each half is bound to its own thigh below the hip and eases back to the torso under
    # the sash, so a stride swings each half with its leg instead of shearing one sheet between both.
    def skirt_w(sd):
        jt = JI["thigh" + sd]
        def w(V):
            W = c.weights(V, "torso")
            k = ss(zt0 - V[:, 2], .02, .36)
            W = W * (1 - k)[:, None]
            W[:, jt] += k
            return W
        return w
    skspec = ((np.radians(np.linspace(-86, 10, 10)), "stolaFrontR", (0, -1, 0), "R"),
              (np.radians(np.linspace(-10, 86, 10)), "stolaFrontL", (0, -1, 0), "L"),
              (np.radians(np.linspace(170, 266, 10)), "stolaBackR", (0, 1, 0), "R"),
              (np.radians(np.linspace(94, 190, 10)), "stolaBackL", (0, 1, 0), "L"))
    for ths, nm, nrm, sd in skspec:
        off_ = .0042 if sd == "R" else 0.0
        P = []
        for th in ths:
            col = []
            for t in np.linspace(0, 1, 10):
                rx, ry = sk_r(t); fac = sk_fac(t, th)
                col.append(vec((rx + off_) * fac * math.sin(th), yc - (ry + off_) * fac * math.cos(th), zt0 + (zt1 - zt0) * t + .006 * t ** 1.5 * math.sin(kf * th + 1.2)))
            P.append(col)
        P = np.array(P)
        wpan = skirt_w(sd)
        c.plate(nm, P, .0075, "IvoryStola", normal=nrm, bone=wpan)
        pts = [P[i, -1] + unit(vec(P[i, -1, 0], P[i, -1, 1] - yc, 0)) * .0045 + vec(0, 0, .0005) for i in range(len(ths))]
        c.tube(nm + "hem", pts, .0105 * s, "OxbloodSash", bone=wpan, sides=5)

    # ---- basalt palla crossing the torso diagonally from the right hip to the left shoulder
    op = vec(-.020 * s, .012, 1.085)
    npal = unit(vec(-.848, 0, .53))
    c.band("palla", "torso", op, npal, .118 * s, .012, "BasaltPalla", off=.0135, count=32, rows=4, bulge=.005, ink=.003, group="torso")
    # brooch pinning it at the left chest
    PP, DD = c.surface_ring("torso", op, npal, count=40, ref=(0, -1, 0), off=.0135, rmax=.5)
    ib = 7
    pb = PP[ib] + DD[ib] * .0175
    nb = unit(DD[ib])
    c.revolve("brooch", pb, nb, [(.027 * s, -.003), (.027 * s, .003), (.022 * s, .0065), (.014 * s, .009), (0, .010), (0, -.003)], "BronzeFiligree", 14, ref=Z, bone="chest")
    c.ball("broochboss", pb + nb * .012, .008 * s, "BrassEdge", "chest", 7, 4)

    # ---- palla tail on the cape bone, draped over the back of the skirt
    zt = S["neck"] - .035 * s
    rows = []
    for i in range(7):
        uu = -1 + 2 * i / 6
        z_t = zt - .030 * s * abs(uu)
        col = []
        for j in range(8):
            t = j / 7
            x = (.085 + .075 * uu) * s + .008 * s * t * math.sin(uu * 3.1 + .4)
            y = (.128 + .078 * t + .030 * float(ss(t, .2, .85)) + .100 * t ** 2.2) * s + s * (.014 * t * math.sin(uu * 2.7 + 1.1) + .006 * t * math.sin(uu * 5.3 + t * 3.0))
            z = z_t - .78 * s * t + .006 * s * t ** 1.5 * math.sin(uu * 2.4 + .5)
            col.append(vec(x, y, z))
        rows.append(col)
    rows = np.array(rows)
    c.cape("pallatail", "BasaltPalla", rows, thick=.008, ink=0, top=.14)
    zc0 = rows[:, 0, 2].max()
    wtail = cape_weights(c, .14, zc0)
    for i in (0, 3, 6):
        p = rows[i, -1]
        c.tube("tailbead%d" % i, [p + vec(0, .001, .002), p + vec(0, .002, -.030 * s), p + vec(0, .002, -.040 * s)], np.array([.006, .0075, .004]) * s, "BronzeFiligree", sides=6, bone=wtail)

    # ---- broad oxblood sash over the stola and the palla
    zs = S["waist"] + .005 * s
    c.band("sash", "torso", (0, .012, zs), Z, .075 * s, .014, "OxbloodSash", off=.022, count=28, rows=3, bulge=.005, ink=.0035, group="torso")

    # ---- brass collar, pendant and bracelets
    zcol = S["neck"] - .022 * s
    c.band("collar", "torso", (0, .014, zcol), Z, .050 * s, .0085, "BronzeFiligree", off=.0025, count=22, rows=3, bulge=.004, ink=.003, rmax=.16, bone="chest")
    pcol = c.ray("torso", (0, .010, zcol), (0, -1, 0), .0025 + .0085 + .004 + .0015)
    c.revolve("pendant", pcol, (0, -1, 0), [(.020 * s, 0.), (.020 * s, .004), (.014 * s, .007), (0, .0085), (0, 0.)], "BronzeFiligree", 14, ref=Z, bone="chest")
    c.ball("pendantboss", pcol + vec(0, -.009, 0), .0075 * s, "BrassEdge", "chest", 7, 4)
    for sd in "LR":
        el, wr = S["el" + sd], S["wr" + sd]
        axl = unit(wr - el)
        for k, (fr, wd_) in enumerate(((.68, .024 * s), (.86, .016 * s))):
            c.band("bracelet%s%d" % (sd, k), "arm" + sd, el + (wr - el) * fr, axl, wd_, .006, "BrassEdge", off=.003, count=12, rows=2, bulge=.003, ink=0, rmax=.16, group="arm" + sd)

    # ---- closed leather shoes with dark soles
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, toe = S["an" + sd], S["toe" + sd]
        x0, x1 = an[0], toe[0]
        c.foot(sd, 310, mat="ShoeLeather", bare=False, grow=.008)
        out = [(x0 - .034 * s, .058 * s), (x0 - .037 * s, .0), (x1 - .046 * s, -.10 * s), (x1 - .040 * s, -.172 * s), (x1 - sg * .010 * s, -.198 * s),
               (x1 + .038 * s, -.168 * s), (x1 + .046 * s, -.10 * s), (x0 + .040 * s, .0), (x0 + .038 * s, .058 * s), (x0, .088 * s)]
        c.prism("sole" + sd, out, (0, 0, .0045), (1, 0, 0), (0, 1, 0), .009, "InkRecess", bone="foot" + sd)
        c.band("shoecuff" + sd, "leg" + sd, an + vec(0, 0, .026 * s), unit(S["kn" + sd] - an), .026 * s, .004, "ShoeLeather", off=.0035, count=12, rows=2, bulge=.002, ink=0, rmax=.14, group="leg" + sd)

    # ---- scroll case in the LEFT hand: bronze cylinder, parchment ends, glowing seal ring
    gL = c.hand("L", Z, .0185 * s, tris=440)
    ts = np.array([-.158, -.148, -.110, 0., .090, .135, .148, .158]) * s
    rr = np.array([.021, .0235, .0235, .022, .022, .022, .0235, .021]) * s
    c.tube("scrollcase", [gL + Z * t for t in ts], rr, "BronzeFiligree", "handL", 10)
    for k, zz in enumerate((-.137, .137)):
        cen = gL + Z * (zz * s)
        c.tube("scrollring%d" % k, [cen + (vec(1, 0, 0) * math.cos(t) + vec(0, 1, 0) * math.sin(t)) * .0242 * s for t in np.linspace(0, 2 * np.pi, 14, endpoint=False)], .0034 * s, "BrassEdge", "handL", 5, closed=True)
        dirz = Z if zz > 0 else -Z
        c.tube("scrollroll%d" % k, [cen + dirz * (t * s) for t in (.006, .022, .034, .041)], np.array([.0152, .0152, .0152, .0145]) * s, "Parchment", "handL", 9)
    c.tube("scrollspiral", [gL + Z * (.1795 * s) + (vec(1, 0, 0) * math.cos(t) + vec(0, 1, 0) * math.sin(t)) * .0080 * s for t in np.linspace(0, 4.6, 11)], .0010 * s, "InkRecess", "handL", 4)
    c.tube("sealring", [gL + Z * (.068 * s) + (vec(1, 0, 0) * math.cos(t) + vec(0, 1, 0) * math.sin(t)) * .0228 * s for t in np.linspace(0, 2 * np.pi, 16, endpoint=False)], .0030 * s, "SealHolo", "handL", 5, closed=True)

    # ---- ceremonial dagger in the RIGHT hand
    el, wr = S["elR"], S["wrR"]
    fR = unit(wr - el)
    up = unit(Z - fR * (Z @ fR))
    thd = math.radians(55.)
    ax = unit(fR * math.cos(thd) + up * math.sin(thd))
    gR = c.hand("R", ax, .012 * s, tris=440)
    ex = unit(np.cross(ax, up)); ez = unit(np.cross(ex, ax))
    c.tube("daggergrip", [gR + ax * t for t in np.array([-.062, -.048, -.030, 0., .026, .045, .055]) * s], np.array([.011, .0135, .0128, .0122, .0128, .0135, .011]) * s, "ShoeLeather", "handR", 8)
    c.ball("daggerpommel", gR - ax * .070 * s, vec(.016, .016, .018) * s, "BronzeFiligree", "handR", 8, 4)
    c.box("daggerguard", gR + ax * .050 * s, (.072 * s, .018 * s, .016 * s), "BronzeFiligree", "handR", axes=(ex, ez, ax), bevel=.004 * s)
    dbl = np.array([(-.018, .055), (-.022, .082), (-.016, .135), (0., .225), (.016, .135), (.022, .082), (.018, .055)]) * s
    c.prism("daggerblade", dbl, gR, ex, ax, .010 * s, "DaggerSteel", edge=.6, bone="handR")
    for q in (-1, 1):
        c.tube("daggerfuller%d" % q, [gR + ax * (tt * s) + ez * (q * .0056 * s) for tt in (.075, .108, .140, .162)], np.array([.0016, .0018, .0014, .0006]) * s, "InkRecess", "handR", 4)
    _matrona_repair(c)
    return c


BUILDERS = dict(speculatrix_shade=speculatrix, praetoria_sentinel=praetoria, matrona_consort=matrona)


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in args if a in BUILDERS] or list(BUILDERS)
    os.makedirs(TMP, exist_ok=True)
    reports = {}
    for cid in ids:
        bpy.ops.wm.read_homefile(use_empty=True)
        import immersive_cast_kit as kit
        kit._TEX.clear()
        r = reports[cid] = BUILDERS[cid]().finish()
        json.dump(r, open(os.path.join(TMP, cid + "_audit.json"), "w"), indent=1)
        g = r["rigged"]
        print("BUILT", cid, "tris", g["triangles"], "bytes", g["bytes"], "tex", r["texture_bytes"], "prims", g["primitives"], "bbox", g["bbox_min"], g["bbox_max"], "FAIL", r["failures"])
        print("  weights", r["weights"], "degenerate", g["degenerate_triangles"], "badN", g["bad_normals"], "against", g["normals_against_face"], "open", r["open_parts"])
        print("  images", [(i["name"], i["bytes"]) for i in g["images"]])
        print("  parts", json.dumps(dict(sorted(r["parts"].items(), key=lambda kv: -kv[1]))))
        if "--no-deform" not in args:
            r["deformation"] = deform_report(cid)
            json.dump(r, open(os.path.join(TMP, cid + "_audit.json"), "w"), indent=1)
            print("  deform", json.dumps(r["deformation"]))
        print("  edges", r["edge_defects"])
        if "--no-preview" not in args:
            print("PREVIEW", render_preview(cid))
    return reports


if __name__ == "__main__":
    main()
