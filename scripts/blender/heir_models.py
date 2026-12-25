"""Wave-2 offspring (heir_female "Maedchen", heir_male) built on the frozen immersive-cast kit.

Deterministic rebuild (DSH Blender plugin, headless Blender 5.3.1):
  blender_run(kind="headless", script_file="scripts/blender/heir_models.py", args="heir_female | heir_male | all [--no-preview] [--no-deform]")
Standalone Blender equivalent is printed by --help.  The kit is imported READ-ONLY; a synthetic
brief (same schema as docs/art/immersive-cast/brief.json) is written to /tmp/immersive-cast/
offspring_brief.json before Cast is instantiated.  It merges the wave-2 GIMP PBR maps
(public/textures/immersive-cast/wave2) with the cast texture library, keeping the material slot
names recorded in docs/blender/immersive_cast_wave2_manifest.json.
"""
import os, sys, json, math, time, hashlib, argparse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if HERE not in sys.path: sys.path.insert(0, HERE)
import numpy as np
import bpy
import immersive_cast_kit as kit
from immersive_cast_kit import *
import immersive_cast_female as F

Z = vec(0, 0, 1)
TMPT = "/tmp/immersive-cast"
os.makedirs(TMPT, exist_ok=True)
BRIEF_OUT = os.path.join(TMPT, "offspring_brief.json")
W2 = "public/textures/immersive-cast/wave2/"
T_SILK = W2 + "icw2_maedchen_teal_silk_1024.jpg"
T_BROC = W2 + "icw2_maedchen_ivory_brocade_1024.jpg"
T_JACQ = W2 + "icw2_heir_male_teal_jacquard_1024.jpg"
T_GLYPH = W2 + "icw2_aether_glyphs_512.png"
T_SKIN = "public/textures/immersive-cast/ic_skin_hatch_1024.jpg"
T_LINEN = "public/textures/immersive-cast/ic_ivory_linen_1024.jpg"
WAVE2_TILES = (("public/textures/immersive-cast/wave2/icw2_maedchen_teal_silk_1024.jpg", .34),
               ("public/textures/immersive-cast/wave2/icw2_maedchen_ivory_brocade_1024.jpg", .24),
               ("public/textures/immersive-cast/wave2/icw2_heir_male_teal_jacquard_1024.jpg", .30))


def M(slot, srgb, metallic, roughness, use, **kw):
    d = dict(slot=slot, srgb=srgb, metallic=metallic, roughness=roughness, use=use)
    d.update(kw); return d


def maedchen_materials():
    return [
        M("MAT-HFE-Skin", "#D9AA8C", 0.0, .55, "Face, throat, decolletage, arms, hands, legs under skirt", base_color_texture=T_SKIN),
        M("MAT-HFE-Lips", "#B4515E", 0.0, .42, "Rose lips"),
        M("MAT-HFE-EyeWhite", "#EDE4D6", 0.0, .28, "Eye whites and pearl hair pins"),
        M("MAT-HFE-Hair", "#6B3A22", 0.02, .63, "Auburn-copper scalp hair, braid, ribbon tail and brows"),
        M("MAT-HFE-TealCourtSilk", "#33909C", 0.0, .44, "Court silk laurel-wreath jacquard: fitted bodice and full bell gown", base_color_texture=T_SILK),
        M("MAT-HFE-TealShadow", "#0E2A30", 0.0, .78, "Deep teal hose under the open-sided gown"),
        M("MAT-HFE-IvoryLinen", "#D8C8A6", 0.0, .60, "Ivory brocade sprig weave: split front tabard over the gown", base_color_texture=T_BROC),
        M("MAT-HFE-CrimsonSash", "#8E2231", 0.0, .64, "Oxblood-crimson silk waist sash and hair ribbon"),
        M("MAT-HFE-GoldFiligree", "#D4A44A", .91, .34, "Laurel band, berries, choker, brooch settings, hem braid and shoe trim"),
        M("MAT-HFE-GoldBright", "#F2CE7A", .95, .23, "Laurel leaves at the temples, diadem beads, hair clasp and bracelet rims"),
        M("MAT-HFE-MaleCodexCyan", "#163A44", .05, .18, "Aether-codex gem: single forehead drop, choker pendant and sash clasp", emission_srgb="#4DE8FF", emission_strength=2.2),
        M("MAT-HFE-Leather", "#5B3B2B", 0.0, .58, "Soft crimson-brown slippers"),
        M("MAT-HFE-InkRecess", "#0B0C12", 0.0, .95, "Soles, iris and lashes, deep recesses"),
    ]


def heir_male_materials():
    return [
        M("MAT-CH-Skin", "#C8987A", 0.0, .56, "Face, throat, forearms and hands", base_color_texture=T_SKIN),
        M("MAT-CH-Lips", "#A86760", 0.0, .48, "Natural muted lips"),
        M("MAT-CH-EyeWhite", "#EDE4D6", 0.0, .28, "Eye whites"),
        M("MAT-CH-Hair", "#45281B", .02, .62, "Chestnut-brown cropped hair, fringe and brows"),
        M("MAT-CH-CTZ-Charcoal", "#2D8A92", 0.0, .48, "Deep teal laurel-chevron jacquard: sleeveless high-collared doublet and pleated short skirts", base_color_texture=T_JACQ),
        M("MAT-CH-IvoryLinen", "#D8C8A6", 0.0, .58, "Ivory linen blouson sleeves, collar lining and neckcloth", base_color_texture=T_LINEN),
        M("MAT-CH-CrimsonRibbon", "#8E2231", 0.0, .62, "Crimson woven sash and shoulder ribbon"),
        M("MAT-CH-MidnightWool", "#142833", 0.0, .80, "Dark midnight-teal hose and cape lining"),
        M("MAT-CH-GoldFiligree", "#D4A44A", .91, .34, "Circlet band, collar clasp, belt plate, trim braid and buttons"),
        M("MAT-CH-GoldBright", "#F2CE7A", .95, .23, "Circlet leaves, brooch petals and bright piping"),
        M("MAT-HFE-MaleCodexCyan", "#163A44", .05, .18, "Aether-codex clasp stone and sleeve studs", emission_srgb="#4DE8FF", emission_strength=2.2),
        M("MAT-CH-Leather", "#4F3324", 0.0, .58, "Belt, cross strap and soft ankle boots"),
        M("MAT-CH-InkRecess", "#0B0C12", 0.0, .95, "Soles, iris and deep recesses"),
    ]


def maedchen_spec():
    return {
        "id": "heir_female", "label": "Maedchen · Imperial Heir", "gender": "female", "age": "young adult (18)",
        "builder": "scripts/blender/heir_models.py::maedchen", "figure_height_m": 1.60, "bbox_height_m": 1.608,
        "proportions": {"head_units": 7.15, "shoulder_width_m": .355, "hip_width_m": .325, "leg_length_ratio": .505},
        "silhouette": "Petite poised princess: fitted teal court-silk bodice, ivory laurel-sprig tabard over a teal bell gown, crimson sash, laurel-crowned copper hair with a long ribboned tail.",
        "costume_parts": ["teal silk wreath bodice", "split ivory brocade tabard", "full teal bell gown", "crimson sash", "auburn laurel crown and ribbon tail", "gold jewellery and teal codex gems", "soft slippers"],
        "materials": maedchen_materials(),
        "outputs": {"unrigged": "public/models/heir_female.glb", "rigged": "public/models/rigged/heir_female_rigged.glb", "preview": "docs/visuals/character_heir_female_preview.png"},
    }


def build_brief():
    orig = json.load(open(kit.BRIEF))
    lib = list(orig["texture_library"])
    have = {t["file"] for t in lib}
    for f, tile in WAVE2_TILES:
        if f not in have:
            lib.append({"file": f, "width_px": 1024, "height_px": 1024, "format": "JPEG", "colour_space": "sRGB", "tileable": True, "tile_world_m": tile, "content": "Wave-2 GIMP PBR cloth map for the Imperial offspring.", "required_by": ["heir_female", "heir_male"]})
    chars = [maedchen_spec()]
    try:
        hm = heir_male_spec()
        if hm is not None: chars.append(hm)
    except NameError:
        pass
    out = {"schema": "lex-atlantis.immersive-cast.offspring-brief/1", "status": "derived-from-docs-art-immersive-cast-brief",
           "owner": "team immersive-cast", "texture_library": lib, "characters": chars}
    with open(BRIEF_OUT, "w") as fh: json.dump(out, fh, indent=1)
    return out


# ------------------------------------------------------------------ shared garment helpers
def gown_weight(c, sd, front, zt0, yc, cf=(.90, .30, .44, .15), cb=(.46, .20, .48, .10)):
    """Draped full-length skirt weights (proven on matrona in t12): front cloth is carried by the
    same-side thigh above the knee and hands over to the shin below it, so a bent knee makes the
    fabric fall vertically; back cloth trails mostly from the pelvis.  Amplitude falls off toward
    the open side seams.  Weights are 4-influence limited and normalised by the callable in add()."""
    jt, js = JI["thigh" + sd], JI["shin" + sd]
    def w(V):
        x, y, z = V[:, 0], V[:, 1], V[:, 2]
        th = np.arctan2(x, -(y - yc)); fr = np.cos(th)
        if front:
            amp = np.clip(cf[0] + cf[1] * np.maximum(fr, 0), 0, .98); D, hh = cf[2], cf[3]
        else:
            amp = np.clip(cb[0] + cb[1] * np.maximum(-fr, 0), 0, .98); D, hh = cb[2], cb[3]
        k = amp * ss(zt0 - z, .03, D)
        fsh = 1 - ss(z, c.S["kneeZ"] - hh, c.S["kneeZ"] + hh)
        W = c.weights(V, "torso") * (1 - k)[:, None]
        W[:, jt] += k * (1 - fsh); W[:, js] += k * fsh
        return W
    return w


def cloth_panel(c, nm, ths, ts, yc, rx_ry, fac_fun, zfun, off_, thick, mat, nrm, bone, hem_mat=None, hem_r=0, hem_push=.0045, hem_side_min=0):
    P = []
    for th in ths:
        col = []
        for t in ts:
            rx, ry = rx_ry(t); fc = fac_fun(t, th)
            col.append(vec((rx + off_) * fc * math.sin(th), yc - (ry + off_) * fc * math.cos(th), float(zfun(t, th))))
        P.append(col)
    P = np.array(P)
    c.plate(nm, P, thick, mat, normal=nrm, bone=bone)
    if hem_mat:
        pts = []
        for i in range(len(ths)):
            p = P[i, -1]
            rd = unit(vec(p[0], p[1] - yc, 0))
            if i < hem_side_min: continue
            pts.append(p + rd * hem_push + vec(0, 0, .0005))
        c.tube(nm + "hem", pts, hem_r, hem_mat, bone=bone, sides=5)
    return P


def hose_clip(c, p, zlo, zhi, margin=.072):
    """Clip for leg hose cut from the whole-body field: z band only, with the arms (which enter the
    same z range when they hang) excluded by distance to the upper-arm / forearm segments."""
    ad = np.full(len(p), 1e3)
    for sd in "LR":
        for a_, b_ in ((c.S["sh" + sd], c.S["el" + sd]), (c.S["el" + sd], c.S["wr" + sd])):
            ab = b_ - a_
            tt = np.clip(((p - a_) @ ab) / float(ab @ ab), 0, 1)
            dd = np.linalg.norm(p - (a_ + ab * tt[:, None]), axis=1)
            ad = np.minimum(ad, dd)
    return np.maximum.reduce([p[:, 2] - zhi, zlo - p[:, 2], margin * c.s - ad])


# ------------------------------------------------------------------ MAEDCHEN (heir_female)
def maedchen():
    c = Cast("heir_female", dict(L=(3, 23, 38, -15), R=(5, 25, 43, 9)),
             dict(muscle=.88, belly=.12, bust=.86, limb=.96, depth=.95, neck=1.03, stance=.086))
    S, s, H = c.S, c.s, c.H
    # ---- skin + youthful face
    c.body(1500)
    c.head(1650, hair="Hair", white="EyeWhite", features=False, p=dict(w=.94, jaw=.86, chin=.92, brow=.95, nose=1.02, nose_w=.84, bend=.0012, cheek=1.14, hollow=.32, lips=1.08, eye=1.12, ears=.82, crease=.25))
    at, u = c.at, c.u
    # t60 face v2: shared kit head donors (skin detail, iris card, lips card) + modelled
    # eyeballs, lids, lashes, brows and separate lips.  Replaces the flat kit features.
    c.face_detail(iris="green", fullness=1.0, width=.92)

    # ---- combed auburn scalp with a centre part and soft side locks
    c.shell("hair", c.f_head, .010, F.hairline(c, .178, .095, .028), at(-.108, -.112, .010), at(.108, .156, .282), 440, "Hair", h=.0060, bone="head",
            wrinkle=lambda p: .0015 * np.sin(p[:, 0] / u * 62 + p[:, 2] / u * 8) + .0008 * np.sin(p[:, 0] / u * 29 + p[:, 1] / u * 36))
    o = at(0, -.02, .12)
    # centre part groove + two swept temple locks framing the face
    for sg in (1, -1):
        pts = [c.ray(c.f_head, o, at(sg * x, -.06, z) - o, .0118) for x, z in ((.012, .238), (.032, .236), (.058, .224), (.078, .202), (.086, .170), (.086, .128), (.080, .086), (.072, .052))]
        rr = np.array([.0042, .0064, .0082, .0094, .0090, .0074, .0056, .0022]) * u
        c.tube("templelock%d" % sg, pts, rr, "Hair", "head", 6)
        pts2 = [c.ray(c.f_head, o, at(sg * x, -.06, z) - o, .0110) for x, z in ((.070, .212), (.083, .186), (.090, .150), (.090, .108), (.083, .066), (.078, .040))]
        c.tube("wisplock%d" % sg, pts2, np.array([.0030, .0044, .0046, .0038, .0026, .0011]) * u, "Hair", "head", 5)

    # ---- high ribboned ponytail (cape bone so it sways in the verdict clips)
    o2 = at(0, -.012, .168)
    ps = c.ray(c.f_head, o2, at(0, .26, .226) - o2, .014)
    tv = np.array([(0, 0, 0), (.006, .024, -.012), (.008, .050, -.078), (-.004, .083, -.190), (-.032, .118, -.315), (-.064, .168, -.445), (-.090, .238, -.570), (-.102, .312, -.690), (-.104, .372, -.795)]) * s
    ctrl = ps + tv
    # Catmull-Rom-like dense sampling by repeated linear subdivision for silky continuous fall
    def smooth_path(P, n):
        P = np.asarray(P); out = []
        for q in range(n):
            tt = q / (n - 1) * (len(P) - 1); i = min(int(tt), len(P) - 2); f = tt - i
            out.append(P[i] * (1 - f) + P[i + 1] * f)
        out = np.array(out)
        # soften the joints with three moving-average passes keeping the ends
        for _ in range(3):
            Q = out.copy()
            for i in range(1, len(out) - 1): Q[i] = .25 * out[i - 1] + .5 * out[i] + .25 * out[i + 1]
            out = Q
        return out
    tp = smooth_path(ctrl, 16)
    tr = np.array([.0180, .0300, .0400, .0440, .0450, .0430, .0400, .0370, .0330, .0290, .0260, .0230, .0200, .0160, .0110, .0040]) * s
    c.tube("ponytail", tp, tr, "Hair", "cape", 8, flat=.88)
    # three raised strand ribbons over the tail surface for a braided, sculpted read
    for k, ph in enumerate((-.55, 0., .55)):
        pts = []
        for i in range(1, 14):
            tg = unit(tp[i + 1] - tp[i - 1]); side = unit(np.cross(tg, vec(1, 0, 0)))
            pts.append(tp[i] + side * (tr[i] * ph * 1.05) + vec(0, .001, -.002) * k)
        c.tube("tailstrand%d" % k, pts, np.array([.0034, .0048, .0050, .0048, .0046, .0044, .0042, .0040, .0038, .0034, .0030, .0024, .0016]) * s, "Hair", "cape", 5)
    # wide crimson ribbon bow at the gathering point, with two tails
    pg = tp[1] + vec(0, .008, .004)
    c.box("ribbonknot", pg, (.034 * s, .020 * s, .032 * s), "CrimsonSash", "cape", bevel=.006 * s)
    for sg in (1, -1):
        loop = [pg + vec(sg * a * s, b * s, cz * s) for a, b, cz in ((.010, 0., 0.), (.030, .006, .008), (.050, .014, .002), (.040, .020, -.014), (.018, .012, -.012), (.006, 0., -.004))]
        c.tube("ribbonloop%d" % sg, loop, np.array([.004, .007, .008, .008, .006, .004]) * s, "CrimsonSash", "cape", 5, flat=.45)
        rt = [pg + vec(sg * a * s, b * s, cz * s) for a, b, cz in ((.006, .002, -.010), (.018, .030, -.036), (.024, .062, -.084), (.020, .094, -.140), (.014, .110, -.188))]
        c.tube("ribbontail%d" % sg, rt, np.array([.006, .008, .010, .011, .006]) * s, "CrimsonSash", "cape", 5, flat=.38)
    # gold filigree clasp around the gathered hair
    c.tube("hairclasp", [(pg + vec(.018 * s * math.cos(t), -.004 * s + .006 * s * math.sin(t), .016 * s * math.sin(t))) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False)], .0042 * s, "GoldBright", "cape", 5, closed=True)
    c.ball("hairclaspgem", pg + vec(0, .011 * s, .004 * s), vec(.0075, .0055, .0085) * s, "MaleCodexCyan", "cape", 7, 4)

    # ---- laurel crown: gold filigree band, bright leaves at the temples, berries and a centre drop
    zl = .211
    c.band("laurelband", c.f_head, at(0, .008, zl), Z, .016 * u, .006, "GoldFiligree", off=.004, count=24, rows=2, bulge=.0032, ink=0, rmax=.32, bone="head")
    oc = at(0, .006, .120)
    for sg in (1, -1):
        for k in range(10):
            deg = 11.0 + 8.3 * k
            a0 = sg * math.radians(deg)
            hgt = (.060 - .018 * (deg / 100.0) ** 1.4) * (.86 + .14 * math.cos(math.radians(deg) * 1.2))  # head units
            pts, rr = [], []
            for tau in (0., .22, .48, .76, 1.0):
                a = a0 + sg * tau * math.radians(9.0 + deg * .24)
                zz = zl + tau * hgt
                tgt = at(math.sin(a) * .12, .010 - math.cos(a) * .12, zz)
                pts.append(c.ray(c.f_head, oc, tgt - oc, .0162 + .0012 * math.sin(math.pi * tau)))
                rr.append((.0019 + .0038 * math.sin(math.pi * min(1, tau * 1.08)) ** .8) * u)
            c.tube("laurelleaf%d_%d" % (sg, k), pts, np.array(rr), "GoldBright", "head", 5, flat=.58)
            if k in (1, 3, 5, 7, 9):
                ab = a0 + sg * math.radians(4.2)
                pb = c.ray(c.f_head, oc, at(math.sin(ab) * .12, .010 - math.cos(ab) * .12, zl + .016) - oc, .019)
                c.ball("laurelberry%d_%d" % (sg, k), pb, .0052 * u, "GoldFiligree", "head", 6, 3)
    # centre drop: gold bezel + teal aether-codex gem resting on the forehead hairline
    pd = c.ray(c.f_head, oc, at(0, -.11, zl - .022) - oc, .0205)
    c.ball("diadembezel", pd + vec(0, .0015, 0), vec(.0105, .0070, .0130) * u, "GoldFiligree", "head", 8, 4)
    c.ball("diademgem", pd + vec(0, -.0038, 0), vec(.0072, .0062, .0098) * u, "MaleCodexCyan", "head", 8, 4)

    # ---- teal court-silk bodice with a sweetheart-scoop neckline and gold curl piping
    z0 = S["waist"] + .018 * s
    zlow = z0 - .022 * s
    shTop = S["neck"] + .036 * s

    def neckline(p):
        x, y = p[:, 0], p[:, 1]
        th = np.arctan2(x, -y); sx = np.abs(np.sin(th))
        # modest high boat neckline: covers the whole bust/clavicles, shoulders and upper back, leaving only throat and neck bare
        base = np.where(np.cos(th) > 0, S["neck"] - .042 * s, S["neck"] - .010 * s)
        top = base + (shTop - base) * ss(sx, .12, .92)
        top = top - .008 * s * np.exp(-(th / .45) ** 2) * (np.cos(th) > 0) + .006 * s * np.exp(-((np.abs(th) - .62) / .22) ** 2)
        return top
    c.shell("bodice", "torso", .0115, lambda p: np.maximum.reduce([p[:, 2] - neckline(p), zlow - p[:, 2], np.hypot(p[:, 0], (p[:, 1] - .012) * .90) - .245]), (-.34, -.32, zlow - .04), (.34, .32, H + .06), 720, "TealCourtSilk", h=.0108, group="torso",
            wrinkle=lambda p: .0014 * np.sin((p[:, 2] - S["waist"]) * 105 + np.arctan2(p[:, 0], -p[:, 1]) * 3.0))
    # gold coiled neckline braid (ray-marched along the analytic neckline in 46 samples)
    nroll = []
    for i in range(38):
        th = -.98 * np.pi + 2 * i / 45 * .98 * np.pi
        d = vec(math.sin(th), -math.cos(th), 0)
        zz = float(neckline(np.array([d * .12 + vec(0, .010, 0)]))[0])
        # estimate local surface radius at neckline
        rr = c.ray("torso", (0, .010, zz), d, .0115 + .0022)
        nroll.append(rr)
    c.tube("neckroll", nroll, .0044 * s, "GoldFiligree", group="torso", sides=5, closed=True)

    # ---- open-sided teal bell gown (four overlapping drape panels, proven cloth weights)
    zt0 = S["waist"] + .018 * s; zt1 = .026; yc = .012
    rx0, rxh, ry0, ryh = .205, .318, .132, .226
    kf = 5.4
    def sk_r(t, a0, ah): return a0 + (ah - a0) * t ** .92
    def sk_fac(t, th): return 1 + .068 * t ** 1.2 * np.sin(kf * th + .42 + .55 * t)
    def sk_z(t, th): return zt0 + (zt1 - zt0) * t + .006 * t ** 1.5 * np.sin(kf * th + 1.2)
    def rxr(t): return (sk_r(t, rx0, rxh), sk_r(t, ry0, ryh))
    gspec = ((np.radians(np.linspace(-86, 10, 10)), "gownFrontR", (0, -1, 0), "R", True),
             (np.radians(np.linspace(-10, 86, 10)), "gownFrontL", (0, -1, 0), "L", True),
             (np.radians(np.linspace(170, 266, 10)), "gownBackR", (0, 1, 0), "R", False),
             (np.radians(np.linspace(94, 190, 10)), "gownBackL", (0, 1, 0), "L", False))
    for ths, nm, nrm, sd, frfont in gspec:
        off_ = .0042 if sd == "R" else 0.0
        wpan = gown_weight(c, sd, frfont, zt0, yc)
        cloth_panel(c, nm, ths, np.linspace(0, 1, 9), yc, rxr, sk_fac, sk_z, off_, .0070, "TealCourtSilk", nrm, wpan, hem_mat="GoldFiligree", hem_r=.0062 * s)
        # fine secondary fold cord down the centre of each rear panel
        if not frfont:
            continue
    # soft crimson under-hem ribbon shadowing the gold braid (a second, slightly lower teal roll)
    for ths, nm, sd in ((np.radians(np.linspace(-84, 8, 10)), "gownFrontR", "R"), (np.radians(np.linspace(-8, 84, 10)), "gownFrontL", "L")):
        wpan = gown_weight(c, sd, True, zt0, yc)
        pts = [vec((rxh + (.0042 if sd == "R" else 0) - .0015) * 1.024 * math.sin(th), yc - (ryh - .0015) * 1.024 * math.cos(th), zt1 + .011 + .006 * math.sin(kf * th + 1.2)) for th in ths]
        c.tube("underhem" + sd, pts, .0048 * s, "TealShadow", bone=wpan, sides=5)

    # ---- ivory brocade front tabard over the teal gown, two overlapping placket leaves
    ztab = .088
    tt = np.linspace(.004, (zt0 - ztab) / (zt0 - zt1), 8)
    for ths, nm, sd, off_ in ((np.radians(np.linspace(-54, 5, 9)), "tabardR", "R", .0135), (np.radians(np.linspace(-5, 54, 9)), "tabardL", "L", .0088)):
        wpan = gown_weight(c, sd, True, zt0, yc)
        P = cloth_panel(c, nm, ths, tt, yc, rxr, sk_fac, sk_z, off_, .0062, "IvoryLinen", (0, -1, 0), wpan, hem_mat="GoldFiligree", hem_r=.0052 * s, hem_push=.0042)
        # gold inner edge braid along the placket roll
        edge = P[-1, :] if sd == "R" else P[0, :]
        pts = [edge[j] + unit(vec(edge[j, 0], edge[j, 1] - yc, 0)) * .0040 + vec(0, 0, .0008) for j in range(len(tt))]
        c.tube(nm + "edge", pts, .0044 * s, "GoldFiligree", bone=wpan, sides=5)
    # gold clasp rosette at the tabard's apex on the sash
    zs = zt0 + .004 * s
    psash = c.ray("torso", (0, .012, zs), (0, -1, 0), .021 + .011 + .004 + .0015)
    c.revolve("sashbrooch", psash, (0, -1, 0), [(.027 * s, -.002), (.027 * s, .0035), (.021 * s, .0075), (.012 * s, .010), (0, .011), (0, -.002)], "GoldFiligree", 14, ref=Z, bone="pelvis")
    c.ball("sashgem", psash + vec(0, -.0125, 0), vec(.011 * s, .0065 * s, .0135 * s), "MaleCodexCyan", "pelvis", 8, 4)
    for k in range(8):
        a = k * math.pi / 4
        c.ball("sashbead%d" % k, psash + vec(math.cos(a) * .0215 * s, -.0085, math.sin(a) * .0215 * s), .0043 * s, "GoldBright", "pelvis", 6, 3)

    # ---- wide crimson silk sash with soft folded upper/lower edges
    c.band("sash", "torso", (0, .012, zs), Z, .058 * s, .011, "CrimsonSash", off=.0205, count=28, rows=3, bulge=.004, ink=.003, group="torso")
    c.band("sashtrim", "torso", (0, .012, zs), Z, .010 * s, .0038, "GoldFiligree", off=.0328, count=28, rows=2, bulge=.0016, ink=0, group="torso")

    # ---- gold choker with a drop pendant and matching upper-arm / wrist cuffs
    zcol = S["neck"] - .020 * s
    c.band("choker", "torso", (0, .014, zcol), Z, .024 * s, .0062, "GoldFiligree", off=.0028, count=24, rows=2, bulge=.0026, ink=.0022, rmax=.16, bone="chest")
    pcol = c.ray("torso", (0, .010, zcol), (0, -1, 0), .0028 + .0062 + .0026 + .0016)
    oz = .019 * s
    c.tube("pendantchain", [pcol + vec(0, .0005, .001), pcol + vec(0, -.002, -oz * .55), pcol + vec(0, -.003, -oz)], .0019 * s, "GoldFiligree", "chest", 4)
    c.ball("pendantbezel", pcol + vec(0, -.004, -oz - .008 * s), vec(.0125, .0070, .0155) * s, "GoldFiligree", "chest", 8, 4)
    c.ball("pendantgem", pcol + vec(0, -.009, -oz - .008 * s), vec(.0080, .0072, .0110) * s, "MaleCodexCyan", "chest", 8, 4)
    for sd in "LR":
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        axu = unit(el - sh); axl = unit(wr - el)
        # ---- fitted court-silk sleeves from the shoulder cap to the wrist (full arm coverage)
        a_ = axu; b_ = axl; Lf = float((wr - el) @ b_)
        def sleeveclip(p, sh=sh, el=el, a_=a_, b_=b_, Lf=Lf):
            tu = (p - sh) @ a_; tf = (p - el) @ b_
            return np.maximum(-.072 * s - tu, tf - .950 * Lf)
        lo = np.minimum.reduce([sh, el, wr]) - vec(.108 * s, .108 * s, .108 * s)
        hi = np.maximum.reduce([sh, el, wr]) + vec(.108 * s, .108 * s, .108 * s)
        def slwr(p, a_=a_, b_=b_, el=el):
            tu = (p - el) @ a_; tf = (p - el) @ b_
            return (.0015 * np.sin(tf * 98 + tu * 36) + .0008 * np.sin(tf * 157 + 1.1) + .0006 * np.sin(tu * 120)) * (1 - .0 * tu)
        c.shell("sleeve" + sd, "arm" + sd, .0118, sleeveclip, lo, hi, 330, "TealCourtSilk", h=.0108, group="arm" + sd, wrinkle=slwr)
        # gold armilla over the sleeve and gathered gold cuffs at the wrist
        c.band("armlet" + sd, "arm" + sd, sh + (el - sh) * .58, axu, .026 * s, .0052, "GoldFiligree", off=.0155, count=14, rows=2, bulge=.0032, ink=0, rmax=.16, group="arm" + sd)
        c.band("armletrim" + sd, "arm" + sd, sh + (el - sh) * .625, axu, .008 * s, .0034, "GoldBright", off=.0212, count=14, rows=2, bulge=.0012, ink=0, rmax=.16, group="arm" + sd)
        for k, (fr, wd_, mat_, off_, th_, bu_) in enumerate(((.800, .024 * s, "GoldFiligree", .0128, .0058, .0032), (.905, .011 * s, "GoldBright", .0204, .0036, .0018))):
            c.band("bracelet%s%d" % (sd, k), "arm" + sd, el + (wr - el) * fr, axl, wd_, th_, mat_, off=off_, count=14, rows=2, bulge=bu_, ink=0, rmax=.16, group="arm" + sd)
        # tiny teal gem set in the upper armlet, on the outer face
        pp = c.surface_ring("arm" + sd, sh + (el - sh) * .58, axu, 20, ref=(1 if sd == "L" else -1, -.25, .25), rmax=.16, off=.0155 + .0052 + .0032 + .0022)[0][0]
        c.ball("armletgem" + sd, pp, vec(.0068, .0055, .0078) * s, "MaleCodexCyan", "upperArm" + sd, 6, 4)

    # ---- deep-teal hose (visible through the side splits) and soft slippers with gold piping
    zhi = S["waist"] + .006 * s; zlo = .050 * s
    c.shell("hose", "body", .0085, lambda p: hose_clip(c, p, zlo, zhi), (-.34, -.27, zlo - .03), (.34, .28, zhi + .03), 430, "TealShadow", h=.0125, group="pants",
            wrinkle=lambda p: .0018 * np.sin(p[:, 2] * 128 + p[:, 0] * 22))
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, toe = S["an" + sd], S["toe" + sd]
        x0, x1 = an[0], toe[0]
        c.foot(sd, 260, mat="Leather", bare=False, grow=.0065)
        out = [(x0 - .031 * s, .055 * s), (x0 - .034 * s, 0), (x1 - .041 * s, -.102 * s), (x1 - .034 * s, -.168 * s), (x1 - sg * .010 * s, -.193 * s),
               (x1 + .034 * s, -.166 * s), (x1 + .041 * s, -.102 * s), (x0 + .036 * s, 0), (x0 + .034 * s, .055 * s), (x0, .084 * s)]
        c.prism("sole" + sd, out, (0, 0, .0045), (1, 0, 0), (0, 1, 0), .009, "InkRecess", bone="foot" + sd)
        c.band("shoecuff" + sd, "leg" + sd, an + vec(0, 0, .027 * s), unit(S["kn" + sd] - an), .026 * s, .0042, "GoldFiligree", off=.0040, count=12, rows=2, bulge=.0022, ink=0, rmax=.14, group="leg" + sd)
        c.ball("toegem" + sd, vec(x1, float(toe[1]) + .026 * s, .032 * s), vec(.011, .008, .006) * s, "GoldBright", "foot" + sd, 7, 4)
    return c


# ------------------------------------------------------------------ heir_male placeholder
def heir_male_spec():
    return {
        "id": "heir_male", "label": "Tiber · Young Imperial Heir", "gender": "male", "age": "young adult (19)",
        "builder": "scripts/blender/heir_models.py::heir_male", "figure_height_m": 1.70, "bbox_height_m": 1.708,
        "proportions": {"head_units": 7.25, "shoulder_width_m": .43, "hip_width_m": .36, "leg_length_ratio": .50},
        "silhouette": "Lean young prince-scholar: teal laurel-chevron jacquard doublet with high gold collar, ivory blouson sleeves, short pleated teal skirts over midnight hose, tall leather boots, chestnut circlet.",
        "costume_parts": ["teal jacquard high-collar doublet", "ivory linen blouson sleeves", "short pleated teal peplum skirt panels", "crimson waist sash with gold clasp", "leather cross-belt and belt", "tall leather boots", "gold laurel circlet with cyan codex gem", "gold armillae and cuff braids"],
        "materials": heir_male_materials(),
        "outputs": {"unrigged": "public/models/heir_male.glb", "rigged": "public/models/rigged/heir_male_rigged.glb", "preview": "docs/visuals/character_heir_male_preview.png"},
    }


# ------------------------------------------------------------------ TIBER (heir_male)
def heir_male():
    """Young prince-scholar: lean athletic build, chestnut crop under a laurel circlet,
    high-collared teal laurel-chevron jacquard doublet, ivory linen blouson sleeves,
    pleated short jacquard skirts over midnight hose, crimson sash and tall leather boots."""
    c = Cast("heir_male", dict(L=(4, 24, 47, -18), R=(2, 23, 58, 11)),
             dict(muscle=.98, belly=.0, bust=0, limb=.98, depth=.97, neck=1.08, stance=.104))
    S, s, H = c.S, c.s, c.H
    # t60 W2V2-02: drop only the armpit web (body skin outside the torso field, within .17 s of a shoulder):
    # the torso-field doublet can never cover it once the arms lift, the rest of the skin stays under cloth.
    c.body(1500, cull=lambda V: (c.f["torso"](V) > .004) & (np.minimum(np.linalg.norm(V - S["shL"], axis=1), np.linalg.norm(V - S["shR"], axis=1)) < .25 * s))
    c.head(1600, hair="Hair", white="EyeWhite", features=False, p=dict(w=1.0, jaw=.95, chin=.97, brow=1.04, nose=1.05, nose_w=.92,
                                                           bend=.0018, cheek=1.03, hollow=.38, lips=.98, eye=1.08, ears=.95, crease=.35))
    # t60 face v2: shared kit head donors + modelled eyeballs, lids, lashes, brows and lips.
    c.face_detail(iris="brown", fullness=.98, width=.96)
    at, u = c.at, c.u

    # ---- chestnut crop: wavy shell + swept sculpted forelocks and sideburn wisps
    def hairwr(p):
        return .0022 * np.sin(np.arctan2(p[:, 0], -(p[:, 1] - .020)) * 9 + p[:, 2] * 95) + .0012 * np.sin(p[:, 2] * 140 + p[:, 0] * 60)
    c.shell("hair", c.f_head, .0115, F.hairline(c, .212, .118, .040), at(-.120, -.122, .012), at(.120, .170, .300), 420, "Hair", h=.0062, bone="head", wrinkle=hairwr)
    oc = at(0, 0, .108)
    for k, (sx, zt, sw) in enumerate(((-.96, -.012, -.030), (-.54, .006, -.016), (-.06, -.015, .004), (.38, .004, .014), (.82, -.006, .026))):
        pts = []
        for q in np.linspace(0, 1, 6):
            xt = sx * (.018 + .070 * q) + sw * math.sin(q * math.pi) * .40
            zt_ = .244 - (.050 + zt) * q ** 1.35 + .009 * math.sin(q * math.pi) * (1 if k % 2 else -1)
            d = at(xt, -.115, zt_) - oc
            pts.append(c.ray(c.f_head, oc, d, .0142 + .0016 * math.sin(q * math.pi)))
        rr = np.array([.0050, .0084, .0092, .0084, .0062, .0018]) * u
        c.tube("forelock%d" % k, pts, rr, "Hair", "head", 5, flat=.58)
    for sd, sg in (("L", 1), ("R", -1)):
        oo = at(sg * .070, -.012, .155)
        tg = at(sg * .087, -.020, .118)
        c.tube("sideburn" + sd, [c.ray(c.f_head, oo, tg - oo, .0075), c.ray(c.f_head, oo, at(sg * .092, -.034, .094) - oo, .0050)], np.array([.0070, .0022]) * u, "Hair", "head", 5)

    # ---- gold laurel circlet sitting over the hair, with cyan codex drop
    zl = .219
    c.band("circletband", c.f_head, at(0, .008, zl), Z, .016 * u, .0060, "GoldFiligree", off=.0185, count=26, rows=2, bulge=.0034, ink=0, rmax=.32, bone="head")
    oc2 = at(0, .012, .150)
    for k, a in enumerate((-64, -47, -30, 30, 47, 64)):
        aa = math.radians(a)
        tgt = at(math.sin(aa) * .115, .012 - math.cos(aa) * .115, zl + .029 * math.cos(aa))
        pb_ = c.ray(c.f_head, oc2, tgt - oc2, .0205)
        c.ball("circletleaf%d" % k, pb_, vec(.0070, .0042, .0125) * u, "GoldBright", "head", 7, 4)
    for k, a in enumerate((-56, -39, -22, 22, 39, 56)):
        aa = math.radians(a)
        tgt = at(math.sin(aa) * .115, .012 - math.cos(aa) * .115, zl + .011)
        pb_ = c.ray(c.f_head, oc2, tgt - oc2, .0228)
        c.ball("circletbead%d" % k, pb_, .0042 * u, "GoldBright", "head", 6, 3)
    pfr = c.ray(c.f_head, oc2, at(0, -.115, zl + .004) - oc2, .0215)
    c.ball("circletbezel", pfr + vec(0, .0012, 0), vec(.0125, .0075, .0150) * u, "GoldFiligree", "head", 8, 4)
    c.ball("circletgem", pfr + vec(0, -.0042, 0), vec(.0078, .0065, .0105) * u, "MaleCodexCyan", "head", 8, 4)

    # ---- high-collared sleeveless jacquard doublet
    zdl = S["waist"] - .012 * s
    def din(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        th = np.arctan2(x, -y); sx = np.abs(np.sin(th))
        # modest high collar line: closed over the whole chest and upper back up to the collarbones/nape
        base = np.where(np.cos(th) > 0, S["neck"] - .050 * s, S["neck"] - .015 * s)
        top = base + (S["neck"] + .020 * s - base) * ss(sx, .10, .90)
        top = top - .010 * s * np.exp(-(th / .42) ** 2) * (np.cos(th) > 0) * (z > 0)
        return top
    # field is positive outside torso; clip region (positive) is the garment band; bounds stay outside the body
    # t60 W2V2-02: soft (skin) weights instead of group="torso" so the doublet tracks the arm-blended chest
    # skin when the arms lift in the deep bend; the armpit web is culled from the body above.
    def doublet_bone(p):
        # t60 W2V2-02: soft (skin) weights only where the doublet meets the lifted-arm chest;
        # below the armpit fade back to pure torso weights so the back's twist stretch stays < 2x.
        p = np.asarray(p, float)
        w = c.weights(p); t = c.weights(p, group="torso")
        return t + (w - t) * .85
    c.shell("doublet", "torso", .0185, lambda p: np.maximum(p[:, 2] - din(p), zdl - p[:, 2]), (-.34, -.32, zdl - .04), (.34, .32, S["neck"] + .052 * s), 650, "Charcoal", h=.0106, group=None, bone=doublet_bone,
            wrinkle=lambda p: .0012 * np.sin((p[:, 2] - S["waist"]) * 92 + np.arctan2(p[:, 0], -p[:, 1]) * 2.0) + .0008 * np.sin(p[:, 2] * 47))
    # gold neckline braid following the doublet's cut edge
    nb = []
    for th in np.linspace(-math.pi * .985, math.pi * .985, 30):
        d = vec(math.sin(th), -math.cos(th), 0)
        zz = float(din(np.array([d * .12 + vec(0, .010, 0)]))[0])
        nb.append(c.ray("torso", (0, .010, zz - .004 * s), d, .0185 + .0022))
    c.tube("doubletbraid", nb, .0042 * s, "GoldFiligree", "chest", 4, closed=True)

    # ---- standing linen collar and gold torc at the throat
    zlin = S["neck"] + .004 * s
    c.band("neckcloth", "torso", (0, .013, zlin), Z, .028 * s, .0068, "IvoryLinen", off=.0048, count=17, rows=3, bulge=.0032, ink=.0022, rmax=.16, bone="chest")   # t47 W2V2-02: was .0030, pressed into the collarbone in the deep bend
    zcol = S["neck"] - .016 * s
    c.band("torc", "torso", (0, .013, zcol), Z, .022 * s, .0068, "GoldFiligree", off=.0038, count=19, rows=3, bulge=.0030, ink=.0024, rmax=.16, bone="chest")
    pcol = c.ray("torso", (0, .010, zcol), (0, -1, 0), .0038 + .0068 + .0030 + .0018)
    c.ball("torcgem", pcol + vec(0, -.001, 0), vec(.0090, .0070, .0090) * s, "MaleCodexCyan", "chest", 8, 4)

    # ---- ivory linen blouson sleeves grown on the arm fields, with gathered gold cuffs and armillae
    for sd in "LR":
        sh, el, wr = S["sh" + sd], S["el" + sd], S["wr" + sd]
        a = unit(el - sh); b = unit(wr - el); Lf = float((wr - el) @ b)
        def sleeveclip(p, sh=sh, el=el, a=a, b=b, Lf=Lf):
            tu = (p - sh) @ a; tf = (p - el) @ b
            return np.maximum(-.072 * s - tu, tf - .925 * Lf)
        lo = np.minimum.reduce([sh, el, wr]) - vec(.105 * s, .105 * s, .105 * s)
        hi = np.maximum.reduce([sh, el, wr]) + vec(.105 * s, .105 * s, .105 * s)
        def slwr(p, a=a, b=b, el=el):
            tu = (p - el) @ a
            return (.0022 * np.sin((p @ b) * 138 + tu * 46) + .0014 * np.sin((p @ b) * 73 + 1.3) + .0012 * np.sin(tu * 110)) * ss(tu, -.02, .05)
        c.shell("sleeve" + sd, "arm" + sd, .0128, sleeveclip, lo, hi, 340, "IvoryLinen", h=.0108, group="arm" + sd, wrinkle=slwr)   # t47 W2V2-02: was .0115, shoulder cap broke open in pose
        # gathered cuff at the wrist
        c.band("cuff" + sd, "arm" + sd, el + (wr - el) * .875, b, .026 * s, .0060, "GoldFiligree", off=.0160, count=14, rows=2, bulge=.0026, flare=.0030, ink=0, rmax=.16, group="arm" + sd)
        c.band("cuffrim" + sd, "arm" + sd, el + (wr - el) * .845, b, .008 * s, .0036, "GoldBright", off=.0178, count=14, rows=2, bulge=.0014, ink=0, rmax=.16, group="arm" + sd)
        # upper arm ring over the puffed sleeve, with three cyan studs on the outer face
        pc = sh + (el - sh) * .54
        c.band("armilla" + sd, "arm" + sd, pc, a, .030 * s, .0062, "GoldFiligree", off=.0165, count=16, rows=2, bulge=.0030, ink=0, rmax=.16, group="arm" + sd)
        refo = (1 if sd == "L" else -1, -.18, .28)
        PP, DD = c.surface_ring("arm" + sd, pc, a, 24, ref=refo, rmax=.16, off=.0165 + .0062 + .0030 + .0010)
        for k in (-1, 0, 1):
            idx = int((k * 2) % 24)
            c.ball("armstud%s%d" % (sd, k), PP[idx], vec(.0062, .0062, .0062) * s, "MaleCodexCyan", "upperArm" + sd, 6, 3)

    # ---- pleated short jacquard skirts (four overlapping wrap tails, open at the hips), gold hem braid
    zt0 = S["waist"] + .010 * s; zt1 = S["kneeZ"] + .095 * s; yc = .012
    rx0, rxh, ry0, ryh = .198, .315, .142, .246
    kf = 5.0
    def sk_r(t, a0, ah): return a0 + (ah - a0) * t ** .90
    def sk_fac(t, th): return 1 + .062 * t ** 1.2 * np.sin(kf * th + .30 + .50 * t)
    def sk_z(t, th): return zt0 + (zt1 - zt0) * t + .006 * t ** 1.5 * np.sin(kf * th + 1.15)
    def sk_rr(t): return (sk_r(t, rx0, rxh), sk_r(t, ry0, ryh))
    pspec = ((np.radians(np.linspace(-86, 10, 9)), "skirtFrontR", (0, -1, 0), "R", True),
             (np.radians(np.linspace(-10, 86, 9)), "skirtFrontL", (0, -1, 0), "L", True),
             (np.radians(np.linspace(170, 266, 9)), "skirtBackR", (0, 1, 0), "R", False),
             (np.radians(np.linspace(94, 190, 9)), "skirtBackL", (0, 1, 0), "L", False))
    for ths, nm, nrm, sd, frt in pspec:
        off_ = .0052 if sd == "R" else .0010
        wpan = gown_weight(c, sd, frt, zt0, yc, cf=(.80, .28, .34, .14), cb=(.40, .16, .36, .10))
        cloth_panel(c, nm, ths, np.linspace(0, 1, 8), yc, sk_rr, sk_fac, sk_z, off_, .0068, "Charcoal", nrm, wpan, hem_mat="GoldFiligree", hem_r=.0056 * s)
    # dark midnight-teal lining tips peeking below the hem (seen in stride)
    for ths, nm, sd in ((np.radians(np.linspace(-84, 8, 10)), "skirtFrontR", "R"), (np.radians(np.linspace(-8, 84, 10)), "skirtFrontL", "L")):
        wpan = gown_weight(c, sd, True, zt0, yc, cf=(.80, .28, .34, .14), cb=(.40, .16, .36, .10))
        pts = [vec((rxh + (.0052 if sd == "R" else .0010) - .0040) * 1.015 * math.sin(th), yc - (ryh - .0040) * 1.015 * math.cos(th), zt1 + .016 + .006 * math.sin(kf * th + 1.15)) for th in ths]
        c.tube("skirtLining" + sd, pts, .0060 * s, "MidnightWool", bone=wpan, sides=5)
    # crimson under-tunic rim slightly longer than the teal hem for a layered court look at the back
    # (thin tube only; it follows the legs with the same gown weights)

    # ---- crimson woven waist sash with twin gold borders, oval medallion and cyan stone
    zs = zt0 + .006 * s
    c.band("sash", "torso", (0, .012, zs), Z, .058 * s, .0125, "CrimsonRibbon", off=.0235, count=24, rows=3, bulge=.0045, ink=.0032, group="torso")
    for q in (-1, 1):
        c.band("sashtrim%d" % q, "torso", (0, .012, zs + q * .0275 * s), Z, .0090 * s, .0038, "GoldFiligree", off=.0335, count=26, rows=2, bulge=.0020, ink=0, group="torso")
    pbk = c.ray("torso", (0, .012, zs), (0, -1, 0), .0235 + .0125 + .0045 + .0020)
    c.revolve("sashclasp", pbk, (0, -1, 0), [(.031 * s, 0), (.031 * s, .004), (.025 * s, .008), (.015 * s, .011), (0, .012), (0, 0)], "GoldFiligree", 14, ref=Z, bone="pelvis")
    c.revolve("sashclaspgem", pbk + vec(0, -.0095, 0), (0, -1, 0), [(.016 * s, 0), (.016 * s, .0022), (.011 * s, .0048), (0, .006), (0, 0)], "MaleCodexCyan", 12, ref=Z, bone="pelvis")
    for k in range(10):
        aa = k * math.pi / 5
        c.ball("claspbead%d" % k, pbk + vec(math.cos(aa) * .0235 * s, -.0065, math.sin(aa) * .0235 * s), .0036 * s, "GoldBright", "pelvis", 6, 3)
    # crimson ribbon tails at the left hip
    for q in (-1, 1):
        c.tube("ribbontail%d" % q, [vec(.088 * s + q * .008 * s, -.055 * s, zs - .010 * s), vec(.125 * s + q * .020 * s, -.085 * s, zs - .085 * s), vec(.150 * s + q * .030 * s, -.095 * s, zs - .175 * s), vec(.165 * s + q * .022 * s, -.088 * s, zs - .260 * s)], np.array([.010, .014, .016, .010]) * s, "CrimsonRibbon", "pelvis", 5, flat=.42)

    # ---- double-breasted gold buttons on the jacquard front
    for i, z in enumerate(np.linspace(S["waist"] + .050 * s, S["chest"] + .060 * s, 4)):
        for q in (-1, 1):
            pbtn = c.ray("torso", (q * .029 * s, .012, float(z)), (0, -1, 0), .0185 + .0032)
            c.ball("button%d%d" % (i, q), pbtn, vec(.0082, .0055, .0082) * s, "GoldFiligree", seg=7, rings=4, group="torso")

    # ---- laurel rosette brooch with cyan stone on the left breast
    xbr, zbr = .075 * s, S["chest"] + .058 * s
    pbr = c.ray("torso", (xbr, .012, zbr), (0, -1, 0), .0185 + .0028)
    c.revolve("rosette", pbr, (0, -1, 0), [(.027 * s, 0), (.027 * s, .0040), (.022 * s, .0080), (.014 * s, .0110), (.006 * s, .0125), (0, .0130), (0, 0)], "GoldFiligree", 14, ref=Z, bone="chest")
    for k in range(10):
        aa = k * 2 * math.pi / 10
        c.ball("rosettepetal%d" % k, pbr + vec(math.cos(aa) * .0238 * s, -.0058, math.sin(aa) * .0238 * s), vec(.0072, .0044, .0072) * s, "GoldBright", "chest", 6, 3)
    c.ball("rosettegem", pbr + vec(0, -.0118, 0), vec(.0100, .0070, .0100) * s, "MaleCodexCyan", "chest", 8, 4)

    # ---- diagonal leather baldric with a small brass buckle (right shoulder to left hip)
    with np.errstate(all="ignore"):
        ncb = unit((.72, 0, .694)); ocb = (0, .012, S["waist"] + .095 * s)
        c.band("baldric", "torso", ocb, ncb, .030 * s, .0065, "Leather", off=.0168, count=23, rows=3, bulge=.0022, ink=.003, rmax=.5, group="torso")   # t47 W2V2-02: was .0150, slid into the belly in the deep bend
        pbd = c.ray("torso", ocb, vec(0, -1, 0), .018)
        c.box("baldricbuckle", pbd, (.032 * s, .010, .024 * s), "GoldFiligree", group="torso", bevel=.003 * s)
        c.box("baldricbucklejaw", pbd + vec(0, -.005, 0), (.019 * s, .006, .012 * s), "GoldBright", group="torso", bevel=.002 * s)

    # ---- midnight-teal hose under the short skirts
    # t47 W2V2-02: the raised/bent thigh broke the hose open at hip and knee.  Thicker shell,
    # a knee gusset, and hip-band weights that ride with the thigh bones instead of the pelvis.
    zhi = S["waist"] + .010 * s; zlo = .050 * s
    def hose_wrinkle(p):
        kn = .0090 * ss(.055 * s - np.abs(p[:, 2] - S["kneeZ"]), 0, .055 * s)
        return .0018 * np.sin(p[:, 2] * 120 + p[:, 0] * 20) + kn
    def hose_bone(p):
        # t60 W2V2-02: the old "pants" weights + pelvis->thigh shift lagged the skin at the hip
        # crease (skin: 43% thigh there, hose: 16% -> 7 px poke in the deep bend).  Give the hose
        # exactly the skin's own weights so it travels with the body under the lifted thigh.
        return c.weights(np.asarray(p, float))
    c.shell("hose", "body", .0155, lambda p: hose_clip(c, p, zlo, zhi), (-.36, -.28, zlo - .03), (.36, .29, zhi + .03), 370, "MidnightWool", h=.0115, group="pants",
            wrinkle=hose_wrinkle, bone=hose_bone)

    # ---- tall soft leather boots with gold top rims, instep straps and buckles
    ztop = S["kneeZ"] - .036 * s
    for sd in "LR":
        sg = 1 if sd == "L" else -1
        an, toe = S["an" + sd], S["toe" + sd]; x0, x1 = an[0], toe[0]
        c.foot(sd, 250, mat="Leather", bare=False, grow=.0075)
        out = [(x0 - .036 * s, .060 * s), (x0 - .040 * s, 0), (x1 - .045 * s, -.10 * s), (x1 - .038 * s, -.175 * s), (x1 - sg * .012 * s, -.200 * s),
               (x1 + .038 * s, -.166 * s), (x1 + .046 * s, -.10 * s), (x0 + .039 * s, 0), (x0 + .036 * s, .060 * s), (x0, .092 * s)]
        c.prism("sole" + sd, out, (0, 0, .0075), (1, 0, 0), (0, 1, 0), .015, "InkRecess", bone="foot" + sd)
        wrb = lambda p, an=an: (.0038 * np.sin(p[:, 2] * 120 + 2.0 * np.sin(np.arctan2(p[:, 0] - an[0], p[:, 1] - an[1]) * 3 + .6)) + .0016 * np.sin(p[:, 2] * 61 + 1.2)) * ss(ztop - p[:, 2], 0, .12) + .0040 * ss(.055 * s - np.abs(p[:, 2] - S["kneeZ"]), 0, .055 * s)
        def shaft_bone(p, sd=sd):
            # t47 W2V2-02: hand the shaft to the shin bone just below the knee so it tracks the bend
            w = c.weights(np.asarray(p, float), group="leg" + sd)
            q = ss((S["kneeZ"] - .012 * s) - p[:, 2], 0, .070 * s)
            mv = q * .90 * w[:, JI["thigh" + sd]]
            w[:, JI["thigh" + sd]] -= mv
            w[:, JI["shin" + sd]] += mv
            return w
        c.shell("bootshaft" + sd, "leg" + sd, .0260, lambda p: np.maximum(p[:, 2] - ztop, .040 * s - p[:, 2]), (an[0] - .16, -.21, .02), (an[0] + .16, .17, ztop + .03), 200, "Leather", h=.0110, group="leg" + sd, wrinkle=wrb, bone=shaft_bone)
        axl = unit(S["kn" + sd] - an)
        c.band("bootcuff" + sd, "leg" + sd, vec(an[0], an[1], ztop - .020 * s), axl, .038 * s, .0055, "Leather", off=.0280, count=16, rows=3, bulge=.0028, flare=.0045, ink=.003, rmax=.16, group="leg" + sd)
        c.band("bootrim" + sd, "leg" + sd, vec(an[0], an[1], ztop - .005 * s), axl, .012 * s, .0042, "GoldFiligree", off=.0315, count=16, rows=2, bulge=.0020, ink=0, rmax=.16, group="leg" + sd)
        c.band("instep" + sd, "leg" + sd, vec(an[0], an[1], an[2] + .050 * s), axl, .020 * s, .0046, "Leather", off=.0180, count=14, rows=2, bulge=.0018, ink=.003, rmax=.16, group="leg" + sd)
        pbu = c.surface_ring("leg" + sd, vec(an[0], an[1], an[2] + .050 * s), axl, 6, ref=(sg, 0, 0), rmax=.16, off=.0180 + .0046 + .0018 + .0012)[0][0]
        c.ball("instepbuckle" + sd, pbu, vec(.0085, .0085, .0105) * s, "GoldFiligree", "shin" + sd, 7, 4)
    return c


BUILDERS = {"heir_female": maedchen, "heir_male": heir_male}


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in argv if not a.startswith("--")]
    if not ids or ids == ["all"]: ids = list(BUILDERS)
    do_preview = "--no-preview" not in argv
    do_deform = "--no-deform" not in argv
    orig_brief = kit.BRIEF
    build_brief()
    kit.BRIEF = BRIEF_OUT
    print("OFFSPRING BRIEF", BRIEF_OUT)
    for cid in ids:
        t0 = time.time()
        bpy.ops.wm.read_homefile(use_empty=True)
        kit._TEX.clear()
        ctx = BUILDERS[cid]()
        r = ctx.finish()
        ap = os.path.join(TMPT, cid + "_audit.json")
        d = r; d["deformation"] = {}
        with open(ap, "w") as fh: json.dump(d, fh, indent=1)
        print("BUILT", cid, "tris", d["rigged"]["triangles"], "bytes", d["rigged"]["bytes"], "tex", d["texture_bytes"], "prims", d["rigged"]["primitives"], "FAIL", d["failures"], "t=%.1fs" % (time.time() - t0))
        print("WEIGHTS", d["weights"])
        print("IMAGES", [(i["name"], i["bytes"]) for i in d["rigged"]["images"]])
        if do_deform:
            r["deformation"] = kit.deform_report(cid)
            d["deformation"] = r["deformation"]
            with open(ap, "w") as fh: json.dump(d, fh, indent=1)
            print("DEFORM", json.dumps(r["deformation"]))
        if do_preview:
            kit.render_preview(cid)
            print("PREVIEW", ctx.spec["outputs"]["preview"])
        print("PARTS", json.dumps(sorted(d["parts"].items(), key=lambda kv: -kv[1])[:24]))
    print("OFFSPRING DONE")


if __name__ == "__main__":
    main()
