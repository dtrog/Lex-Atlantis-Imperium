"""Male cast of the immersive set: murmillo_bulwark, retiarius_netcaster, barbarian_warlord.

Run headless:
  Blender -b --factory-startup --python scripts/blender/immersive_cast_male.py -- [ids...] [--no-preview]
"""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.join(os.getcwd(), "scripts/blender")
sys.path.insert(0, HERE)
import bpy
from immersive_cast_kit import *

Z = vec(0, 0, 1)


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


def sandal(c, sd, mat):
    S, s, sg = c.S, c.s, 1 if sd == "L" else -1
    x0, x1 = S["an" + sd][0], S["toe" + sd][0]
    out = [(x0 - .032 * s, .055 * s), (x0 - .035 * s, .0), (x1 - .043 * s, -.10 * s), (x1 - .036 * s, -.165 * s), (x1 - sg * .012 * s, -.192 * s),
           (x1 + .036 * s, -.160 * s), (x1 + .044 * s, -.10 * s), (x0 + .036 * s, .0), (x0 + .032 * s, .055 * s), (x0, .085 * s)]
    c.prism("sole" + sd, out, (0, 0, .0065), (1, 0, 0), (0, 1, 0), .013, mat, bone="foot" + sd)
    for i, (y, nz) in enumerate(((-.105, .25), (-.045, .55), (.012, .9))):
        c.band("strap%s%d" % (sd, i), "foot" + sd, (x0 + (x1 - x0) * -y / .165, y * s, .032 * s), (0, -1, nz), .016 * s, .004, mat, count=8, rows=2, ink=0, rmax=.12, bone="foot" + sd)


def loincloth(c, mat, top, drop, flap, width):
    """Wrapped hips plus hanging front and back flaps with carved folds."""
    S, s = c.S, c.s
    z0 = S["hips"] - drop
    c.shell("loin", "body", .010, lambda p: np.maximum(p[:, 2] - top, z0 - p[:, 2] + .04 * np.abs(p[:, 0]) / .2),
            (-.36, -.30, z0 - .04), (.36, .30, top + .03), 500, mat, h=.012,
            wrinkle=lambda p: .004 * np.sin(np.arctan2(p[:, 0], -p[:, 1]) * 14 + p[:, 2] * 18), group="leg", split=.14)
    for nm, sy in (("front", -1), ("back", 1)):
        rows = []
        for i in range(9):
            u = i / 8 * 2 - 1
            col = []
            for j in range(6):
                t = j / 5
                x = u * width * (1 + .18 * t)
                p = vec(x, sy * .02, top - .01)
                y = .02
                for _ in range(40):
                    d = float(c.f_torso(vec(x, sy * y, max(top - .01 - t * flap, S["hips"] - .06))[None])[0])
                    y -= .7 * (d - .020)
                col.append(vec(x, sy * (y + .012 * math.sin(u * 9.4) * (.35 + t)), top - .01 - t * flap - .012 * (1 - u * u) * t))
            rows.append(col)
        c.plate("flap" + nm, rows, .006, mat, normal=(0, sy, 0), group="leg", split=.14)
        for u in (-.55, .1, .66):
            i = int(round((u + 1) * 4))
            c.tube("flapink%s%d" % (nm, i), [vec(p) + (0, sy * .0065, 0) for p in rows[i]], .0032, "InkRecess", sides=4, group="leg", split=.14)


# ---------------------------------------------------------------- murmillo
def murmillo():
    G1 = dict(L=(18, 24, 72, -26), R=(-6, 17, 58, 6))
    c = Cast("murmillo_bulwark", G1, dict(muscle=1.22, belly=.45, limb=1.20, depth=1.16, neck=1.22, stance=.128))
    S, s, H, u = c.S, c.s, c.H, c.hh / .245
    wrR, elR = S["wrR"], S["elR"]
    # skin that the padded sleeve, belt and loincloth always cover is dropped
    sleeve = lambda p: (c.f_arm["R"](p) < .012) & ((p - S["shR"]) @ unit(elR - S["shR"]) > .075) & ((p - wrR) @ unit(wrR - elR) < -.035)
    # t58 budget: face v2 adds ~2.8k tris of modelled eyes/lids/lashes/brows behind the grille, so body, plates and trim tessellation are trimmed to stay under 18k tris / 1.5 MB
    c.body(2400, cull=lambda p: sleeve(p) | ((p[:, 2] < S["hips"] + .06 * s) & (p[:, 2] > S["hips"] - .10 * s)))
    c.head(260, hair=None, features=False, p=dict(w=1.02, jaw=1.12, chin=1.2, brow=1.2, nose_w=1.15))
    # t58 face v2 (kit head v2, t49 donors): donor skin on the sculpted face behind the grille.
    # The closed helmet still hides the eyes and mouth; only Skin/Lid detail is ever glimpsed.
    c.face_detail(iris="bluegrey")
    for sd in "LR":
        c.foot(sd, 210)
        sandal(c, sd, "UmberLeather")

    # helmet: bowl, neck guard, grille, brim, fin crest
    hc = vec(0, .012, 0)
    brow, chin = c.chin + .142 * u, c.chin - .012
    top = H + .012
    bowl = [(.106 * math.cos(a), brow + (top - brow) * math.sin(a)) for a in np.radians([0, 18, 36, 54, 72, 90])]
    inner = [(r * .93, brow + (z - brow) * .93) for r, z in bowl[::-1]]
    c.revolve("bowl", hc, Z, bowl + inner, "HelmetSteel", 16, (1.10, .93), bone="head")
    guard = [(.104, chin - .012), (.108, chin + .03), (.106, brow + .002), (.099, brow + .002), (.100, chin + .03), (.096, chin - .012)]
    c.revolve("guard", hc, Z, guard, "HelmetSteel", 16, (1.10, .93), span=236, ref=(0, 1, 0), bone="head")
    c.revolve("neckflare", hc, Z, [(.102, chin + .012), (.142, chin - .028), (.140, chin - .034), (.098, chin + .004)], "HelmetSteel", 12, (1.05, .95), span=190, ref=(0, 1, 0), bone="head")
    # the face stays dark behind the bars; the sight line glows between them
    c.revolve("visorback", hc, Z, [(.099, chin), (.099, brow), (.095, brow), (.095, chin)], "InkRecess", 14, (1.10, .93), span=126, bone="head")
    eye = c.chin + .112 * u
    c.revolve("sight", hc, Z, [(.1015, eye - .0055), (.1015, eye + .0055), (.098, eye + .0055), (.098, eye - .0055)], "VisorHolo", 12, (1.10, .93), span=92, bone="head")
    for a in (-52, -39, -26, -13, 0, 13, 26, 39, 52):
        t = math.radians(a)
        d = vec(math.sin(t) * .93, -math.cos(t) * 1.10, 0)
        c.tube("bar%d" % a, [hc + d * .106 + Z * z for z in (chin, (chin + brow) / 2, brow)], .0034, "HelmetSteel", "head", 4)
    for i, z in enumerate((chin + .006, chin + .042, chin + .078)):
        c.revolve("hoop%d" % i, hc, Z, [(.112, z - .004), (.112, z + .004), (.103, z + .004), (.103, z - .004)], "HelmetSteel" if i else "Bronze", 12, (1.10, .93), span=130, bone="head")
    c.revolve("brim", hc, Z, [(.104, brow + .010), (.150, brow + .002), (.176, brow - .012), (.175, brow - .017), (.148, brow - .004), (.104, brow + .002)], "HelmetSteel", 20, (1.10, .96), bone="head")
    c.revolve("brimtrim", hc, Z, [(.180, brow - .016), (.180, brow - .009), (.173, brow - .007), (.171, brow - .016)], "Bronze", 20, (1.10, .96), bone="head")
    c.revolve("browink", hc, Z, [(.1085, brow + .010), (.1085, brow + .017), (.100, brow + .017), (.100, brow + .010)], "InkRecess", 20, (1.10, .93), bone="head")
    c.revolve("browband", hc, Z, [(.1095, brow + .017), (.1085, brow + .034), (.098, brow + .034), (.100, brow + .017)], "Bronze", 20, (1.10, .93), bone="head")
    for i in range(7):
        a = 2 * math.pi * (i + .5) / 7
        c.ball("rivet%d" % i, hc + vec(math.sin(a) * .162 * .96, -math.cos(a) * .162 * 1.10, brow - .001), .0048, "BrassEdge", "head", 5, 3)
    ry, rz = .106 * 1.10, top - brow
    peak = c.spec["bbox_height_m"]
    grid = []
    for i, a in enumerate(np.radians(np.linspace(28, 164, 15))):
        base = vec(0, .012 - math.cos(a) * ry * .97, brow + math.sin(a) * rz * .97)
        lift = (peak - top + .004) * (.55 + .45 * math.sin(a) ** 2) / 1.0
        d = unit((0, -math.cos(a) * .8, math.sin(a)))
        grid.append([base + d * lift * t for t in (0, .5, 1)])
    grid = np.array(grid); grid[..., 2] += peak - grid[..., 2].max()
    c.plate("crest", grid - (.011, 0, 0), .022, "CrestTerracotta", normal=(1, 0, 0), bone="head")
    c.tube("crestbox", [g[0] + (0, 0, .004) for g in grid], .017, "BrassEdge", "head", 4, flat=.6)
    for i in range(1, 14, 4):
        for x in (-.0115, .0115):
            c.tube("crestink%d%s" % (i, x), [grid[i][t] + (x, 0, 0) for t in range(3)] , .0028, "InkRecess", "head", 3)

    # torso: strap, belt, loincloth
    zc = S["chest"]
    c.band("cross", "torso", (0, .01, zc), (.72, 0, .70), .056 * s, .006, "UmberLeather", count=20, rows=3, group="torso")
    c.box("crossbuckle", c.surface_ring("torso", (0, .01, zc), (.72, 0, .70), 4, off=.012)[0][0], (.060, .012, .052), "Bronze", bone="chest", axes=((.7, 0, -.72), (0, 1, 0), (.72, 0, .70)))
    zb = S["hips"] + .085 * s
    c.band("belt", "torso", (0, .01, zb), Z, .112 * s, .010, "Bronze", off=.008, count=20, rows=3, bulge=.004, ink=0, group="torso")
    for i, dz in enumerate((-.056, .056)):
        c.band("beltrim%d" % i, "torso", (0, .01, zb + dz * s), Z, .010, .015, "BrassEdge", off=.008, count=14, rows=2, ink=0, group="torso")
    P, D = c.surface_ring("torso", (0, .01, zb), Z, 10, off=.022)
    for i in range(8):
        c.ball("stud%d" % i, P[i], .0085, "BrassEdge", seg=5, rings=3, group="torso")
    loincloth(c, "OxbloodCloth", zb, .17 * s, .40 * s, .105 * s)

    # right arm: overlapping plates over dark padding
    sh, el, wr = S["shR"], S["elR"], S["wrR"]
    limb_bands(c, "manicaU", "armR", sh, el, (.20, .36, .52, .68, .84), .058 * s, .006, "HelmetSteel", count=10, rows=2, flare=.005, ink=0, group="armR")
    limb_bands(c, "manicaF", "armR", el, wr, (.10, .27, .44, .61, .78), .052 * s, .006, "HelmetSteel", count=10, rows=2, flare=.005, ink=0, group="armR")
    ax = unit(el - sh)
    c.shell("manicapad", "armR", .004, lambda p: np.maximum((p - sh) @ -ax + .035 * s, (p - wr) @ unit(wr - el) + .012), np.minimum(np.minimum(sh, el), wr) - .13, np.maximum(np.maximum(sh, el), wr) + .13, 280, "InkRecess", group="armR")

    # legs
    kn, an = S["knL"], S["anL"]
    c.band("greave", "legL", kn * .47 + an * .53, unit(an - kn), .27 * s, .008, "Bronze", off=.006, count=16, rows=5, span=215, bulge=.003, rmax=.16, group="legL")
    for i, t in enumerate((.17, .89)):
        c.band("greaverim%d" % i, "legL", kn * (1 - t) + an * t, unit(an - kn), .010, .014, "BrassEdge", off=.006, count=16, rows=2, span=215, ink=0, rmax=.16, group="legL")
    c.tube("greaveridge", [c.surface_ring("legL", kn * (1 - t) + an * t, unit(an - kn), 4, off=.016, rmax=.16)[0][0] for t in (.2, .35, .5, .65, .8, .87)], .006, "BrassEdge", sides=5, group="legL")
    limb_bands(c, "greavetie", "legL", kn, an, (.32, .72), .018, .004, "UmberLeather", count=10, rows=2, ink=0, group="legL")
    limb_bands(c, "kneewrapL", "legL", kn + (0, 0, .055), kn - (0, 0, .045), (.1, .5, .9), .042, .007, "LinenWrap", tilt=.10, count=8, rows=2, ink=0, group="legL")
    kr, ar = S["knR"], S["anR"]
    # six overlapping-ish turns so only thin slits of calf show between the linen strips (was five wide-spaced bands that read as torn patches from behind)
    limb_bands(c, "shinwrap", "legR", kr, ar, (.10, .255, .41, .565, .72, .885), .066, .006, "LinenWrap", off=.007, tilt=.11, count=9, rows=2, ink=0, group="legR")
    limb_bands(c, "wristwrap", "armL", S["elL"], S["wrL"], (.58, .72, .86), .040, .005, "LinenWrap", tilt=.12, count=8, rows=2, ink=0, group="armL")

    # gladius
    fR = unit(wr - el)
    # blade 48 degrees off the forearm, so it still points forward when the arm is straight
    up = np.cross((1, 0, 0), fR); up = up if up[2] > 0 else -up
    ax = unit(unit(up) * math.sin(math.radians(48)) + fR * math.cos(math.radians(48)))
    g = c.hand("R", ax, .015 * s, tris=400)
    ex = unit(np.cross(ax, (1, 0, 0))); 
    c.tube("grip", [g + ax * t for t in (-.058, -.03, 0, .03, .055)], [.014, .0165, .0145, .0165, .014], "UmberLeather", "handR", 8)
    c.ball("pommel", g - ax * .076, .023, "BrassEdge", "handR", 8, 6)
    c.box("gladguard", g + ax * .064, (.030, .096, .020), "Bronze", "handR", axes=(np.cross(ex, ax), ex, ax), bevel=.004)
    bl = [(-.029, .07), (-.024, .22), (-.030, .42), (0, .55), (.030, .42), (.024, .22), (.029, .07)]
    c.prism("blade", bl, g, ex, ax, .010, "HonedSteel", edge=.55, bone="handR")
    c.box("fuller", g + ax * .25, (.0112, .006, .27), "InkRecess", "handR", axes=(np.cross(ex, ax), ex, ax), bevel=.001)

    # shield, rigid on the forearm
    el, wr = S["elL"], S["wrL"]
    f = unit(wr - el)
    t = unit((f[0], f[1], 0)); n = unit(np.cross(Z, t)); n = n if n[0] > 0 else -n
    ctr = el * .42 + wr * .58 + n * .088
    ctr[2] = max(ctr[2], .60)
    R, half, wide = .40, .47, math.radians(41)
    def sp(a, z, d=0):
        return ctr + t * math.sin(a) * (R + d) + n * ((math.cos(a) - 1) * R + math.cos(a) * d) + Z * z
    A = np.linspace(-wide, wide, 10); Q = np.linspace(-half, half, 4)
    c.plate("shieldcore", [[sp(a, z) for z in Q] for a in A], .012, "ShieldCore", normal=n, bone="foreArmL")
    c.plate("shieldface", [[sp(a, z, .0125) for z in Q * .975] for a in A * .97], .004, "OxbloodCloth", normal=n, bone="foreArmL")
    rim = [sp(a, half, .008) for a in A] + [sp(wide, z, .008) for z in (.24, 0, -.24)] + [sp(a, -half, .008) for a in A[::-1]] + [sp(-wide, z, .008) for z in (-.24, 0, .24)]
    c.tube("shieldrim", rim, .0115, "Bronze", "foreArmL", 4, closed=True)
    m = np.array([t, n, Z])
    c.box("spine", sp(0, 0, .022), (.036, .016, half * 1.86), "Bronze", "foreArmL", axes=m, bevel=.004)
    c.revolve("bosshole", sp(0, 0, .016), n, [(.098, 0), (.098, .006), (.0, .006), (0, 0)], "InkRecess", 16, bone="foreArmL", ref=Z)
    c.revolve("boss", sp(0, 0, .018), n, [(.088, 0), (.088, .010), (.066, .014), (.052, .042), (.026, .058), (0, .062), (0, 0)], "Bronze", 16, bone="foreArmL", ref=Z)
    for i in range(6):
        a = 2 * math.pi * i / 6
        c.ball("bossrivet%d" % i, sp(0, 0, .029) + (t * math.cos(a) + Z * math.sin(a)) * .077, .006, "BrassEdge", "foreArmL", 5, 3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            # carved wing strokes fanning out of the boss
            for k in range(2):
                pts = [sp(sx * wide * (.22 + .62 * q), sz * (.13 + .10 * k + (.10 - .02 * k) * q ** 1.6), .0175) for q in (0, .33, .66, 1)]
                c.tube("wing%d%d%d" % (sx, sz, k), pts, [.009, .008, .006, .002], "BrassEdge" if k == 1 else "InkRecess", "foreArmL", 3, flat=.5, ref=n)
    c.band("armloop", "armL", el * .62 + wr * .38, unit(wr - el), .05, .007, "UmberLeather", count=12, rows=2, ink=0, rmax=.13, bone="foreArmL")
    ga = unit(Z - f * (Z @ f))
    g = c.hand("L", ga, .013 * s, tris=400)
    c.tube("handle", [g + ga * q for q in (-.085, -.04, 0, .04, .085)], .0125, "UmberLeather", "handL", 7)
    for q in (-.085, .085):
        k = g + ga * q
        c.tube("handlearm%s" % q, [k, k + n * max(.02, float((ctr - k) @ n) - .012)], .010, "UmberLeather", "foreArmL", 5)
    return c


# ---------------------------------------------------------------- retiarius
def hairline(c, front, side, nape):
    """clip(p) < 0 where hair grows; heights in head units above the chin."""
    def f(p):
        y = (p[:, 1] - c.at(0, 0, 0)[1]) / c.u
        z = (p[:, 2] - c.chin) / c.u
        line = np.where(y < 0, side + (front - side) * ss(-y, .025, .066), side + (nape - side) * ss(y, .02, .06))
        return (line - z) * c.u
    return f


def retiarius():
    c = Cast("retiarius_netcaster", dict(L=(14, 20, 62, -8), R=(-4, 16, 122, 10)), dict(muscle=.92, limb=.90, depth=.92, stance=.100))
    S, s, H, u = c.S, c.s, c.H, c.hh / .245
    at = c.at if hasattr(c, "at") else None
    zb = S["hips"] + .075 * s
    # t58 budget: face v2 adds the modelled eyes/lids/lashes/brows, so the hidden-by-costume base and cloth meshes are trimmed to stay under 18k
    c.body(3000, cull=lambda p: ((p[:, 2] < S["hips"] + .05 * s) & (p[:, 2] > S["hips"] - .09 * s))
           | ((c.f_arm["L"](p) < .012) & ((p - S["shL"]) @ unit(S["elL"] - S["shL"]) > .10) & ((p - S["wrL"]) @ unit(S["wrL"] - S["elL"]) < -.04)))
    c.head(1500, hair="Hair", white="QuiltedLinen", p=dict(w=.97, jaw=1.0, brow=1.05, nose=1.15, bend=.0045, cheek=1.12, hollow=.8, crease=.6), features=False)
    # t58 face v2: t49 donor skin/lips/iris + modelled lids, lashes, brows (replaces the flat kit features)
    c.q = dict(eye=1.0); c.face_detail(iris="brown", fullness=1.0, width=1.0)
    at = c.at
    for sd in "LR":
        c.foot(sd, 320)
    # cropped hair: carved forward-combed strokes
    c.shell("hair", c.f_head, .0075, hairline(c, .196, .118, .062), at(-.115, -.135, .03), at(.115, .14, .275), 760, "Hair", h=.0062, bone="head",
            wrinkle=lambda p: .0035 * np.sin(np.arctan2(p[:, 0], p[:, 1] + .02) * 17 + 40 * p[:, 2]) + .002 * np.sin(p[:, 1] * 210))
    for i in range(9):
        x = (i - 4) * .0125
        a = c.ray(c.f_head, at(0, -.02, .15), at(x, -.085, .205) - at(0, -.02, .15), .003)
        c.tube("fringe%d" % i, [a + vec(0, .012, .010) * u, a, a + vec(.003 * (-1) ** i, -.003, -.013) * u], np.array([.0065, .006, .0012]) * u, "Hair", "head", 4)
    # stubble: short raised strokes along jaw, chin and lip
    k = 0
    for ring, z0 in ((0, .012), (1, .026), (2, .040)):
        for i in range(13 - ring):
            a = math.radians((i - (12 - ring) / 2) * 13.5)
            if ring == 2 and abs(a) < .5:
                continue
            o = at(0, -.012, .035)
            p = c.ray(c.f_head, o, at(math.sin(a) * .07, -.012 - math.cos(a) * .075, z0) - o, -.0006)
            c.tube("stubble%d" % k, [p + (0, 0, .0045 * u), p - (0, 0, .0045 * u)], .0013 * u, "Hair", "head", 3); k += 1
    c.tube("nosescar", [c.ray(c.f_head, at(0, -.05, .10), at(x, -.12, z) - at(0, -.05, .10), .0002) for x, z in ((-.013, .105), (0, .100), (.013, .094))], .0015 * u, "InkRecess", "head", 4)

    # belt, loincloth, strap
    c.band("beltback", "torso", (0, .01, zb), Z, .128 * s, .006, "UmberLeather", off=.006, count=22, rows=2, ink=0, group="torso")
    c.band("belt", "torso", (0, .01, zb), Z, .092 * s, .010, "GalerusBronze", off=.008, count=24, rows=3, bulge=.004, ink=0, group="torso")
    for i, dz in enumerate((-.047, .047)):
        c.band("beltrim%d" % i, "torso", (0, .01, zb + dz * s), Z, .008, .015, "BrassEdge", off=.008, count=20, rows=2, ink=0, group="torso")
    loincloth(c, "BasaltCloth", zb, .16 * s, .36 * s, .085 * s)
    zc = S["chest"] + .03 * s
    c.band("cross", "torso", (0, .01, zc), (-.74, 0, .67), .034 * s, .005, "UmberLeather", count=24, rows=2, ink=.003, group="torso")

    # quilted sleeve on the net arm
    sh, el, wr = S["shL"], S["elL"], S["wrL"]
    ua, fa = unit(el - sh), unit(wr - el)
    lo, hi = np.minimum(np.minimum(sh, el), wr) - .12, np.maximum(np.maximum(sh, el), wr) + .12
    along = lambda p: np.where((p - el) @ unit(ua + fa) < 0, (p - el) @ ua, (p - el) @ fa)
    c.shell("sleeve", "armL", .010, lambda p: np.maximum((sh - p) @ ua + .045 * s, (p - wr) @ fa + .010), lo, hi, 780, "QuiltedLinen", h=.0095, group="armL",
            wrinkle=lambda p: .0035 * np.sin(along(p) * 190))
    limb_bands(c, "sleevetie", "armL", sh, el, (.42, .86), .016, .005, "UmberLeather", off=.012, count=12, rows=2, ink=0, group="armL")
    limb_bands(c, "sleevecuff", "armL", el, wr, (.90,), .022, .005, "UmberLeather", off=.012, count=12, rows=2, ink=0, group="armL")

    # galerus: tall flared bronze guard on the left shoulder, carried by the chest strap
    g = []
    for i in range(9):
        a = math.radians(-62 + 124 * i / 8)
        col = []
        for j in range(6):
            t = j / 5
            r = (.083 + .034 * (2 * t - 1) ** 2 + .034 * max(0, t - .5)) * s
            top = .175 - .045 * abs(math.sin(a)) ** 2
            col.append(sh + vec(math.cos(a) * r * 1.05, math.sin(a) * r * 1.18, -.095 * s + t * (top + .095) * s))
        g.append(col)
    g = np.array(g)
    c.plate("galerus", g, .0055, "GalerusBronze", normal=(1, 0, 0), bone="chest")
    rim = list(g[:, -1]) + list(g[-1, ::-1][1:]) + list(g[::-1, 0][1:]) + list(g[0][1:-1])
    c.tube("galerusrim", np.array(rim) + (.003, 0, 0), .0062, "BrassEdge", "chest", 5, closed=True)
    for j in (2, 4):
        c.tube("galerusink%d" % j, g[:, j] + (.0065, 0, 0), .003, "InkRecess", "chest", 4)
    c.revolve("galerusboss", (g[4, 3] + g[4, 2]) / 2 + vec(.004, 0, 0), (1, 0, 0), [(.030, 0), (.026, .008), (.010, .016), (0, .017), (0, 0)], "BrassEdge", 12, bone="chest", ref=Z)

    # wave tattoo as raised inlay on the right arm
    shR, elR, wrR = S["shR"], S["elR"], S["wrR"]
    for nm, a, b, n in (("u", shR, elR, 3), ("f", elR, wrR, 3)):
        d = unit(b - a)
        e1, e2, _ = frame(d, (0, 1, 0))
        for k in range(n):
            t = .40 + .17 * k if nm == "u" else .22 + .20 * k
            pts = []
            for q in np.linspace(0, 2 * math.pi, 15, endpoint=False):
                o = a + (b - a) * (t + .035 * math.sin(3 * q))
                pts.append(c.ray("armR", o, e1 * math.cos(q) + e2 * math.sin(q), .0004))
            c.tube("tattoo%s%d" % (nm, k), pts, .0042, "TattooInk", sides=3, closed=True, flat=.45, ref=d, group="armR")

    # bare feet, ankle wraps
    for sd in "LR":
        limb_bands(c, "ankle" + sd, "leg" + sd, S["kn" + sd], S["an" + sd], (.70, .82, .94), .040, .006, "QuiltedLinen", tilt=.14, count=11, rows=2, ink=0, group="leg" + sd)
        c.band("ankleink" + sd, "leg" + sd, S["kn" + sd] * .18 + S["an" + sd] * .82, unit(S["an" + sd] - S["kn" + sd]), .115, .002, "InkRecess", count=10, rows=2, rmax=.16, group="leg" + sd)

    # trident, 1.75 m, upright in the right hand
    gp = c.hand("R", Z, .0145 * s, tris=460)
    top = c.spec["bbox_height_m"]
    but, tine = top - 1.75, top - .315
    P = lambda z: vec(gp[0], gp[1], z)
    c.tube("haft", [P(z) for z in (but + .05, .45, .85, 1.15, tine)], [.013, .0145, .0145, .0145, .013], "TridentHaft", "handR", 8)
    c.tube("butt", [P(but), P(but + .035), P(but + .075)], [.004, .017, .015], "BrassEdge", "handR", 8)
    c.tube("socket", [P(tine - .10), P(tine - .02), P(tine + .015)], [.0165, .020, .023], "GalerusBronze", "handR", 8)
    for i, z in enumerate((gp[2] - .11, gp[2] + .10)):
        c.tube("haftwrap%d" % i, [P(z - .035), P(z + .035)], .0178, "UmberLeather", "handR", 8)
        c.tube("haftink%d" % i, [P(z - .039), P(z + .039)], .0166, "InkRecess", "handR", 8)
    # tines in the plane facing the enemy's side so the fork reads from the front
    for x in (-1, 0, 1):
        base = P(tine + .01)
        pts = [base, base + (x * .050, 0, .030), base + (x * .068, 0, .075), base + (x * .068, 0, .20)] if x else [base, base + (0, 0, .10), base + (0, 0, .22)]
        c.tube("tine%d" % x, pts, .0085, "TridentSteel", "handR", 6)
        e, tip = pts[-1], top - pts[-1][2] - (.018 if x else 0)
        c.prism("barb%d" % x, [(-.007, -.03), (-.021, .008), (0, tip), (.021, .008), (.007, -.03)], e, (1, 0, 0), Z, .011, "TridentSteel", edge=.5, bone="handR")

    # net: crossing cords draped over the forearm
    nd = unit(np.cross(Z, fa)); nd = nd if nd[0] > 0 else -nd
    def net(a, b):
        a = abs((a + 1) % 2 - 1)
        ab, sg = abs(b), 1 if b >= 0 else -1
        o = el + (wr - el) * (.30 + .62 * a)
        r = .062 * s
        if ab < .22:
            q = ab / .22 * math.pi / 2
            return o + nd * sg * math.sin(q) * r + Z * math.cos(q) * r
        t = (ab - .22) / .78
        drop = (.40 + .05 * math.sin(a * 9 + sg)) * s
        # gathered: folds deepen, and the hem closes in
        out = r * (1 - .25 * t) + .020 * t * math.sin(a * 14 + sg * 1.3)
        mid = el + (wr - el) * .61
        q = o * (1 - .30 * t) + mid * .30 * t
        return vec(q[0], q[1], o[2] * (1 - t) + o[2] * t) + nd * sg * out - Z * t * drop
    N = 7
    hem = []
    for d in (-1, 1):
        for i in range(N):
            pts = [net(i * 2 / N + d * b * .72, b) for b in np.linspace(-1, 1, 15)]
            c.tube("net%d_%d" % (d, i), pts, .0050, "NetCord", "foreArmL", 3)
            if d > 0:
                hem += [pts[0], pts[-1]]
    for sg in (-1, 1):
        c.tube("nethem%d" % sg, [net(a, sg) for a in np.linspace(0, 1, 9)], .0062, "NetCord", "foreArmL", 4)
        for i, a in enumerate(np.linspace(.06, .94, 6)):
            c.ball("netweight%d_%d" % (sg, i), net(a, sg) - Z * .012, (.0105, .0105, .015), "BrassEdge", "foreArmL", 6, 4)
        for i, a in enumerate((.2, .5, .8)):
            c.ball("netnode%d_%d" % (sg, i), net(a, sg * (.50 + .12 * (i % 2))), .0095, "NetNodeHolo", "foreArmL", 6, 4)
    ga = unit(Z - fa * (Z @ fa))
    g2 = c.hand("L", ga, .013 * s, tris=460)
    c.tube("netgrip", [g2 + ga * t for t in (-.075, -.02, .03, .075)], [.010, .013, .013, .009], "NetCord", "handL", 6)
    c.tube("nettail", [g2 - ga * .07, g2 - ga * .10 - fa * .05, wr - Z * .085, net(.9, -.45)], .0075, "NetCord", "foreArmL", 5)
    return c


# ---------------------------------------------------------------- barbarian
def barbarian():
    c = Cast("barbarian_warlord", dict(L=(16, 24, 74, -20), R=(-2, 24, 124, 14)), dict(muscle=1.24, belly=.55, limb=1.22, depth=1.14, neck=1.28, stance=.135, hunch=.9))
    S, s, H, u = c.S, c.s, c.H, c.hh / .245
    zb = S["hips"] + .095 * s
    shz = S["shL"][2]
    # t58 texture budget: the face-v2 donor set (skin detail + normal, lips colour + normal, iris card) adds
    # ~105 kB of embedded texture on top of the t3 maps. The BlackIron hardware/axe/shield trim is the
    # least visible map set, so it renders as flat blackened iron (#26262E, roughness .52) instead.
    for md_ in c.spec["materials"]:
        if md_["slot"].endswith("-BlackIron"):
            md_.pop("base_color_texture", None)
    trousers = lambda p: (p[:, 2] < zb - .05) & (p[:, 2] > .30 * s)
    # t58 budget: face v2 adds the modelled eyes/lids/lashes/brows, so body, mantle and trim tessellation are trimmed to stay under 18k tris / 1.5 MB
    c.body(1880, cull=lambda p: trousers(p) | (p[:, 2] < .30 * s))
    c.head(1500, hair="HairGrey", white="BoneTooth", p=dict(w=1.05, jaw=1.10, chin=1.1, brow=1.5, nose=1.2, nose_w=1.25, cheek=1.15, hollow=1.0, lips=.8, eye=.95, ears=1.1, crease=1.3), features=False)
    # t58 face v2: t49 donor skin/lips/iris + modelled lids, lashes, brows (replaces the flat kit features)
    c.q = dict(eye=.95); c.face_detail(iris="green", fullness=.8, width=1.06)
    at = c.at
    # brow furrows, crow's feet, one long scar
    F = lambda x, z, d=.0002: c.ray(c.f_head, at(0, -.02, .12), at(x, -.10, z) - at(0, -.02, .12), d)
    for i, z in enumerate((.160, .172)):
        c.tube("furrow%d" % i, [F(x, z + .004 * math.cos(x * 90)) for x in (-.036, -.018, 0, .018, .036)], .0014 * u, "InkRecess", "head", 4)
    for x in (-1, 1):
        for i in range(2):
            c.tube("crow%d%d" % (x, i), [F(x * .056, .112 - i * .008), F(x * .074, .118 - i * .017)], .0012 * u, "InkRecess", "head", 4)
    c.tube("scar", [F(x, z) for x, z in ((.022, .168), (.030, .148), (.044, .098), (.040, .076), (.046, .062))], [.0012, .0022, .0026, .0022, .0010], "InkRecess", "head", 4)

    # swept hair, moustache, braided beard
    c.shell("hair", c.f_head, .013, hairline(c, .200, .112, .02), at(-.13, -.14, -.02), at(.13, .16, .285), 450, "HairGrey", h=.0066, bone="head",
            wrinkle=lambda p: -.001 + .0050 * np.sin(np.arctan2(p[:, 0], p[:, 2] - c.chin - .10 * u) * 19 + 25 * p[:, 1]))
    for i in range(9):
        x = (i - 4) / 4
        a = at(x * .066, .066 + .030 * (1 - x * x), .105)
        end = vec(x * .125, .150 + .03 * (1 - x * x), S["neck"] - .115 - .03 * (i % 2))
        c.tube("lock%d" % i, [a, a * .62 + end * .38 + vec(x * .012, .030, 0), a * .25 + end * .75 + vec(0, .022, 0), end], [.019, .020, .015, .003], "HairGrey",
               lambda V: c.weights(V, "torso") * ss(at(0, 0, .03)[2] - V[:, 2], 0, .13)[:, None] + (np.arange(19) == JI["head"]) * (1 - ss(at(0, 0, .03)[2] - V[:, 2], 0, .13))[:, None], 5)
    B = lambda *q: cone(at(*q[0]), at(*q[1]), q[2] * u, q[3] * u)
    beard = blend([B((x * .060, .000, .070), (x * .036, -.064, .012), .018, .024) for x in (1, -1)] +
                  [B((-.016, -.078, .012), (.016, -.078, .012), .026, .026), B((0, -.082, .0), (0, -.098, -.055), .034, .024)] +
                  [B((x * .004, -.101, .067), (x * .030, -.084, .044), .0075, .0085) for x in (1, -1)], .012 * u)
    c.sculpt("beard", lambda p: np.maximum(beard(p) - .0028 * np.sin(p[:, 0] * 330 + 30 * p[:, 2]), .0015 - c.f_head(p)), at(-.10, -.15, -.10), at(.10, .04, .10), .0060, 430, "HairGrey", bone="head", cyl=True)
    for i, x in enumerate((-.024, 0, .024)):
        n = 9 if x else 11
        L = .115 if x else .165
        pts = [at(x * (1 + .6 * t), -.093 - .020 * math.sin(t * 2.2), -.045) - Z * L * t for t in np.linspace(0, 1, n)]
        c.tube("braid%d" % i, [p + vec(.0035 * (-1) ** k, 0, 0) for k, p in enumerate(pts)], [(.0145 if k % 2 else .0100) * (1 - .35 * k / n) for k in range(n - 1)] + [.002], "HairGrey", "head", 5)
        c.tube("beardring%d" % i, [pts[-3] + Z * .005, pts[-3] - Z * .008], .0125, "BrassClasp", "head", 5)

    # bear mantle with hacked tufts
    fur = blend([c.f_torso, c.f_arm["L"], c.f_arm["R"]], .05)
    nz = lambda p: .010 * np.sin(p[:, 0] * 62 + 2 * np.sin(p[:, 2] * 41)) * np.sin(p[:, 2] * 74 + p[:, 1] * 50) + .006 * np.sin(p[:, 1] * 95 + p[:, 0] * 33)
    def mclip(p):
        front = shz - .115 * s - .05 * np.exp(-((np.abs(p[:, 0]) - .19 * s) / .07) ** 2)
        low = np.where(p[:, 1] < 0, front, shz - .17 * s)
        r = np.hypot(p[:, 0], (p[:, 1] - .01 + .03 * c.b["hunch"]) * .9)
        opening = np.where(p[:, 1] < .02, .085 * s - np.abs(p[:, 0]) - .3 * np.maximum(0, shz - p[:, 2] - .02), -1)     # open at the throat
        return np.maximum.reduce([low - p[:, 2], .088 * s - r, opening, np.hypot(p[:, 0], p[:, 1] * 1.1) - .40 * s, p[:, 2] - shz - .125 * s])
    def pelt(V):        # the pelt is carried by the trunk; its shoulder caps follow the arms softly
        W = c.weights(V, "torso")
        dt = c.f_torso(V)
        for sd in "LR":
            a = np.clip(.80 * ss(dt - c.f_arm[sd](V), -.15 * s, .13 * s), 0, .80)
            W = W * (1 - a[:, None])
            W[:, JI["upperArm" + sd]] += a
        return W
    c.shell("mantle", fur, .036, mclip, (-.56, -.44, shz - .32), (.56, .44, shz + .24), 770, "BearFur", h=.0125, wrinkle=nz, bone=pelt)
    k = 0
    for ring, (dz, n, ln) in enumerate(((-.085, 16, .078), (-.015, 12, .068))):
        for i in range(n):
            a = 2 * math.pi * (i + .5 * ring) / n
            if abs(math.sin(a)) < .42 and math.cos(a) > 0:
                continue
            d = vec(math.sin(a), -math.cos(a), 0)
            p = c.ray(fur, (0, .0, shz + dz * s), d, .030)
            if np.linalg.norm(p[:2]) > .5:
                continue
            q = vec(d[0], d[1] , -1.6)
            c.tube("tuft%d" % k, [p, p + unit(q) * ln * .5, p + unit(q + vec(0, 0, -.7)) * ln], [.020, .015, .001], "BearFur", lambda V, P=p: np.repeat(c.weights(P[None]), len(V), 0), 4, flat=.6); k += 1
    rows = []
    for i in range(9):
        x = (i - 4) / 4
        col = []
        for j in range(6):
            t = j / 5
            col.append((x * (.21 + .06 * t) * s, (.135 + .035 * (1 - x * x) + .045 * t + .010 * math.sin(i * 2.4 + j)) * s, shz - .02 - t * (.46 + .05 * (i % 2)) * s))
        rows.append(col)
    c.cape("furback", "BearFur", rows, .016, ink=2)
    for x in (-1, 1):
        p = c.ray(fur, (0, 0, shz - .045), (x * .55, -1, 0), .040)
        c.revolve("clasp%d" % x, p, unit((x * .35, -1, .2)), [(.034, 0), (.034, .006), (.024, .008), (.018, .015), (0, .017), (0, 0)], "BrassClasp", 10, bone="chest", ref=Z)
        if x > 0:
            cl = p
    q = c.ray(fur, (0, 0, shz - .045), (-.55, -1, 0), .040)
    c.tube("claspchain", [cl + (0, -.010, 0), (cl + q) / 2 + vec(0, -.045, -.035), q + (0, -.010, 0)], .0055, "BrassClasp", "chest", 4)

    # harness, claws, belt, sash
    zc = S["chest"] + .01 * s
    for i, x in enumerate((-1, 1)):
        c.band("harness%d" % i, "torso", (0, .01, zc), (.70 * x, 0, .71), .046 * s, .005 + .003 * i, "Hide", count=20, rows=2, ink=0, group="torso")
    for i, y in enumerate((-1, 1)):
        p = c.ray("torso", (0, .01, zc), (0, y, 0), .013)
        c.tube("ring%d" % i, [p + vec(math.cos(a) * .040, 0, math.sin(a) * .040) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)], .0065, "BlackIron", "chest", 4, closed=True)
    pts = [c.ray("torso", (0, .0, shz - .055 - .075 * math.cos(a) * s), (math.sin(a), -math.cos(a) * 1.0, 0), .006) for a in np.radians(np.linspace(-62, 62, 13))]
    c.tube("cord", pts, .0035, "Hide", sides=4, group="torso")
    for i, p in enumerate(pts[1:-1]):
        d = unit(vec(p[0] * .25, -.35, -1))
        c.tube("claw%d" % i, [p, p + d * .024, p + d * .044 + vec(0, .010, -.004)], [.0062, .0052, .0008], "BoneTooth", "chest", 3)
    c.band("sash", "torso", (0, .01, zb + .050 * s), (.05, 0, 1), .085 * s, .012, "OxbloodSash", off=.012, count=22, rows=3, bulge=.006, ink=0, group="torso")
    c.band("sashfold", "torso", (0, .01, zb + .052 * s), (-.05, 0, 1), .006, .021, "InkRecess", off=.012, count=14, rows=2, ink=0, group="torso")
    c.band("belt", "torso", (0, .01, zb - .012 * s), Z, .088 * s, .011, "Hide", off=.018, count=20, rows=2, ink=0, group="torso")
    P, D = c.surface_ring("torso", (0, .01, zb - .012 * s), Z, 12, off=.031)
    for i in range(1, 12):
        c.ball("stud%d" % i, P[i], .0100, "BlackIron", seg=5, rings=3, group="torso")
    c.revolve("buckle", c.ray("torso", (0, .01, zb - .012 * s), (0, -1, 0), .028), (0, -1, 0), [(.056, 0), (.056, .008), (.040, .012), (.034, .006), (.014, .010), (0, .016), (0, 0)], "BlackIron", 14, bone="pelvis", ref=Z)
    tail = []
    for i in range(4):
        tail.append([c.ray("torso", (0, .01, zb), (.55 + .09 * i, -1, 0), .035) + vec(.012 * i * t, -.018 * t - .008 * math.sin(i * 2.1) * t, -.34 * s * t) for t in (0, .33, .66, 1)])
    c.plate("sashtail", tail, .005, "OxbloodSash", normal=(0, -1, 0), group="leg", split=.14)

    # trousers, kilt, strapped legs, fur boots
    zt = .27 * s
    c.shell("trousers", "body", .013, lambda p: np.maximum(p[:, 2] - zb, zt - p[:, 2]), (-.42, -.32, zt - .03), (.42, .34, zb + .03), 720, "WoolTrousers", h=.0125,
            wrinkle=lambda p: .005 * np.sin(p[:, 2] * 52 + 2.2 * np.sin(np.arctan2(p[:, 0], -p[:, 1]) * 2)), group="pants")
    c.pteruges("kiltu", "Hide", zb - .03 * s, .22 * s, 11, off=.024, flare=.045, thick=.006, fill=1.02, rows=3, ink=False)
    c.pteruges("kiltl", "Hide", zb - .03 * s, .33 * s, 11, off=.017, flare=.030, thick=.005, fill=.90, rows=4, span=(16.4, 376.4))
    for sd in "LR":
        kn, an = S["kn" + sd], S["an" + sd]
        c.foot(sd, 220, mat="Hide", bare=False, grow=.010)
        c.shell("bootshaft" + sd, "leg" + sd, .021, lambda p: np.maximum(p[:, 2] - .33 * s, .055 * s - p[:, 2]), an - (.13, .16, .06), vec(an[0] + .13, an[1] + .16, .33 * s + .03), 190, "Hide", h=.012, group="leg" + sd)
        c.shell("bootfur" + sd, "leg" + sd, .036, lambda p: np.maximum(p[:, 2] - .385 * s, .285 * s - .02 * np.sin(np.arctan2(p[:, 0] - an[0], p[:, 1]) * 9) - p[:, 2]), vec(an[0] - .15, -.17, .24 * s), vec(an[0] + .15, .19, .385 * s + .03),
                230, "BearFur", h=.0115, group="leg" + sd, wrinkle=lambda p: .007 * np.sin(np.arctan2(p[:, 0] - an[0], p[:, 1]) * 13 + p[:, 2] * 40))
        for i, (z, tl) in enumerate(((.12, .5), (.12, -.5), (.23, .5), (.23, -.5))):
            c.band("legbind%s%d" % (sd, i), "leg" + sd, vec(an[0], an[1], z * s), (0, tl, 1), .014, .005, "Hide", off=.024, count=8, rows=2, ink=0, rmax=.17, group="leg" + sd)
        c.prism("sole" + sd, [(an[0] - .046 * s, .06 * s), (an[0] - .050 * s, 0), (S["toe" + sd][0] - .056 * s, -.11 * s), (S["toe" + sd][0] - .040 * s, -.185 * s), (S["toe" + sd][0], -.207 * s),
                (S["toe" + sd][0] + .044 * s, -.180 * s), (S["toe" + sd][0] + .057 * s, -.11 * s), (an[0] + .050 * s, 0), (an[0] + .046 * s, .06 * s), (an[0], .098 * s)], (0, 0, .008), (1, 0, 0), (0, 1, 0), .016, "InkRecess", bone="foot" + sd)

    # woad on both forearms
    for sd in "LR":
        limb_bands(c, "woad" + sd, "arm" + sd, S["el" + sd], S["wr" + sd], (.42, .56, .80), .014, .0022, "WoadInk", tilt=.22, off=.0005, count=11, rows=2, ink=0, group="arm" + sd)

    # bearded axe, haft upright beside the shoulder
    g = c.hand("R", Z, .0165 * s, tris=440)
    top = c.spec["bbox_height_m"]
    P = lambda z: vec(g[0], g[1], z)
    c.tube("haft", [P(z) for z in (.82, .86, g[2] - .15, g[2], g[2] + .2, top - .02)], [.017, .021, .0165, .0165, .0165, .018], "ShieldWood", "handR", 8)
    c.tube("haftcap", [P(top - .03), P(top)], [.024, .012], "BlackIron", "handR", 8)
    for i, z in enumerate((g[2] - .16, g[2] + .14)):
        c.tube("haftbind%d" % i, [P(z - .04), P(z + .04)], .0205, "Hide", "handR", 8)
        c.tube("haftink%d" % i, [P(z - .045), P(z + .045)], .0192, "InkRecess", "handR", 8)
    ze = top - .125
    fwd = unit((-.30, -1, 0))
    c.prism("axehead", [(-.055, -.030), (-.058, .034), (.030, .036), (.100, .075), (.150, .092), (.172, .0), (.160, -.125), (.118, -.170), (.092, -.090), (.030, -.036)], P(ze), fwd, Z, .034, "BlackIron", edge=.90, bone="handR")
    c.prism("axeedge", [(.142, .088), (.168, .100), (.194, .040), (.200, -.030), (.188, -.110), (.160, -.182), (.112, -.172), (.152, -.118), (.164, .0)], P(ze), fwd, Z, .016, "AxeEdge", edge=.80, bone="handR")
    side = np.cross(fwd, Z)
    for i, q in enumerate((-1, 1)):
        c.tube("axerune%d" % i, [P(ze) + fwd * a + Z * b + side * q * .0172 for a, b in ((.045, .012), (.085, .034), (.118, .010), (.092, -.022), (.060, -.012))], .003, "InkRecess", "handR", 4, closed=True)

    # small round shield on the left forearm
    el, wr = S["elL"], S["wrL"]
    f = unit(wr - el)
    n = unit(np.cross(f, Z)); n = n if n[0] > 0 else -n
    n = unit(n + vec(0, -.25, 0)); n = unit(n - f * (n @ f))
    o = el * .40 + wr * .60 + n * .082
    c.revolve("shield", o, n, [(.262, -.006), (.262, .010), (.14, .026), (0, .032), (0, .018), (.14, .012)], "ShieldWood", 24, bone="foreArmL", ref=Z)
    c.revolve("shieldrim", o, n, [(.272, -.011), (.272, .015), (.250, .020), (.250, -.011)], "BlackIron", 24, bone="foreArmL", ref=Z)
    c.revolve("shieldboss", o + n * .024, n, [(.082, 0), (.080, .009), (.060, .013), (.048, .040), (.022, .056), (0, .058), (0, 0)], "BlackIron", 16, bone="foreArmL", ref=Z)
    e2 = np.cross(n, f)
    for i in range(-3, 4):
        if i:
            h = i * .066
            w = math.sqrt(.250 ** 2 - h * h)
            hole = math.sqrt(max(0, .088 ** 2 - h * h))
            for sg in (-1, 1):
                pt = lambda x: o + f * h + e2 * sg * x + n * (.0325 - .020 * (math.hypot(x, h) / .262) ** 2)
                c.tube("plank%d%d" % (i, sg), [pt(hole), pt((hole + w) / 2), pt(w)], .0032, "InkRecess", "foreArmL", 3)
    for i in range(8):
        a = 2 * math.pi * (i + .5) / 8
        c.ball("shieldstud%d" % i, o + (f * math.cos(a) + e2 * math.sin(a)) * .261 + n * .019, .0085, "BlackIron", "foreArmL", 5, 3)
    c.band("armloop", "armL", el * .6 + wr * .4, f, .05, .008, "Hide", count=12, rows=2, ink=0, rmax=.15, bone="foreArmL")
    ga = unit(Z - f * (Z @ f))
    g = c.hand("L", ga, .0145 * s, tris=440)
    c.tube("handle", [g + ga * q for q in (-.080, 0, .080)], .0140, "Hide", "handL", 7)
    for q in (-.080, .080):
        k = g + ga * q
        c.tube("handlearm%s" % q, [k, k + n * max(.02, float((o - k) @ n) + .012)], .010, "BlackIron", "foreArmL", 5)
    return c


BUILDERS = dict(murmillo_bulwark=murmillo, retiarius_netcaster=retiarius, barbarian_warlord=barbarian)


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
        r["deformation"] = deform_report(cid)
        json.dump(r, open(os.path.join(TMP, cid + "_audit.json"), "w"), indent=1)
        print("  deform", r["deformation"])
        print("  edges", r["edge_defects"])
        if "--no-preview" not in args:
            print("PREVIEW", render_preview(cid))
    return reports


if __name__ == "__main__":
    main()
