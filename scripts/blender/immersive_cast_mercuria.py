"""Mercuria (clothed) and Mercuria Bare (nude swap state) - t32 immersive-cast adult slave.
Latin first name only. Adult, 26. Reuses the frozen 19-joint kit and t25/t29 anatomy helpers
from scripts/blender/immersive_cast_slave.py (imported, unchanged).
Run: blender -b --factory-startup --python scripts/blender/immersive_cast_mercuria.py -- mercuria_bare [--no-preview] [--no-deform]
"""
import os, sys, json, math, time, hashlib, argparse, struct
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
if HERE not in sys.path: sys.path.insert(0, HERE)
import numpy as np
import bpy
import immersive_cast_kit as kit
import immersive_cast_slave as S
from immersive_cast_slave import SK, PM, vec, unit, ss, ell, Z, ATLAS_KEY, SKIN_DIR

TMPT = "/tmp/immersive-cast"
os.makedirs(TMPT, exist_ok=True)
BRIEF = os.path.join(TMPT, "mercuria_brief.json")
S_BRIEF_ORIG = S.BRIEF_OUT

def lin(h):
    return kit.lin(h)

def mats_mercuria_bare():
    T = "alabaster"
    zs = dict(rough_gain=.92, normal_strength=1.05, subsurface=.085, specular=.56)
    # t89 FACE-02: GIMP t49 donor skin maps on the real skin slots. kit.face_material
    # multiplies ic_face_skin_detail_512.jpg (seamless pores / micro-crease colour) by the
    # sRGB tint and adds ic_face_skin_normal_512.jpg as a normal map. The tint is porcelain
    # ivory-rose rather than #FFFFFF so the donor pores are not blown out.
    donor_skin = dict(pbr="face_skin", base_color_texture="__face_skin_donor__", metallic=0.0,
                      roughness=.48, normal_strength=1.30, specular=.52,
                      # t89: keep almost all of the 512 donor JPEGs (58,492 / 56,134 B). The kit default
                      # 22 kB caps recompressed the pore normal to 21.6 kB and visibly softened it.
                      color_cap=56000, normal_cap=54000)
    return [
        dict(slot="MAT-MER-Skin", srgb="#D2B19F", use="t49 GIMP donor skin: seamless pore-colour detail ic_face_skin_detail_512.jpg tinted porcelain ivory-rose + ic_face_skin_normal_512.jpg micro-relief normal", **donor_skin),
        SK("MAT-MER-Areola", T, "#FFF0EA", "Areola and nipple swatch of alabaster atlas", **zs),
        SK("MAT-MER-Vulva", T, "#FFF0EA", "Vulva labia swatch of alabaster atlas", **zs),
        SK("MAT-MER-Lips", T, "#DDA0AB", "Berry-rose stained lips from lips swatch, satin", rough_gain=.72, normal_strength=.85, subsurface=.085, specular=.62),
        dict(slot="MAT-MER-Lid", srgb="#D6B2AC", use="t49 GIMP donor skin: same ic_face_skin_detail_512.jpg pores tinted cool rose for eyelid shelves and margins + ic_face_skin_normal_512.jpg at eyelid strength", normal_strength=1.10, **{k: v for k, v in donor_skin.items() if k != "normal_strength"}),
        PM("MAT-MER-EyeWhite", "#D8D0C8", 0.0, .30, "Sclerae, warm muted off-white with satin sheen"),
        dict(slot="MAT-MER-Iris", srgb="#6F7C88", metallic=0.0, roughness=.17, use="Grey-blue iris with limbus and pupil from GIMP ic_slave_iris_bluegrey_512.jpg", pbr="iris"),
        PM("MAT-MER-Cornea", "#FFFFFF", 0.0, .03, "Source cornea slot for S.eyes_jennifer; its opaque-exporting dome is stripped from the parts after the call", alpha=.085),
        PM("MAT-MER-Crease", "#33222A", 0.0, .58, "Smoky plum-charcoal upper lid crease and lower lash shading"),
        PM("MAT-MER-Eyelash", "#0C0A0E", 0.0, .42, "Black upper lash line and tapered lashes"),
        PM("MAT-MER-Brow", "#281B1A", 0.0, .50, "Dark defined straight eyebrows"),
        PM("MAT-MER-HairLow", "#0D0B10", 0.0, .46, "Blue-black hair under-layer and shadowed locks"),
        PM("MAT-MER-Hair", "#17131B", 0.0, .40, "Glossy raven-black sculpted hair mass, fringe and braids"),
        PM("MAT-MER-HairLight", "#3E3542", 0.0, .34, "Cool violet-grey sheen strands on raven hair"),
        PM("MAT-MER-HairTie", "#1D1820", 0.0, .46, "Black satin ribbon ties at braid ends"),
    ]

def mats_mercuria_clothed():
    """Clothed state: same living porcelain skin and raven hair, now wearing the black gothic gown."""
    keep = [m for m in mats_mercuria_bare() if m["slot"] not in ("MAT-MER-Areola", "MAT-MER-Vulva")]
    wear = [
        PM("MAT-MER-Dress", "#211C29", 0.0, .84, "Black gothic gown: soot-black figured velvet bodice, bell skirt and long sleeves with a woven relief", pbr="cloth", cloth_normal=1.25),
        PM("MAT-MER-Collar", "#EDE4D2", 0.0, .88, "White Peter Pan collar and matching white wrist cuffs, matte crisp cotton"),
        PM("MAT-MER-Sash", "#321628", 0.0, .36, "Deep wine-black satin waist sash and hem piping"),
    ]
    return keep + wear

CFG = {
    "mercuria": dict(
        label="Mercuria · Mercuria", name="Mercuria", age=26, tone="alabaster",
        H=1.63, hu=7.45, sh=.340, hip=.374, leg=.505, bbox=1.660,
        arms=dict(L=(8, 19, 23, 3), R=(7, 20, 26, -3)),
        body=dict(muscle=.90, belly=.08, bust=1.12, limb=.94, depth=.98, neck=1.02, stance=.092),
        tear=(.010, .013, 1.06),
        face=dict(w=.965, jaw=.94, chin=.98, brow=1.0, nose=.92, nose_w=.84, bend=0.0, cheek=1.0, hollow=.05, lips=1.06, eye=1.10, ears=.93, crease=.10),
        hair="chignon_long", hair_tris=570, mats=mats_mercuria_clothed,
        tris=dict(body=2800, head=2500, foot=280),
        silhouette="Mercuria: adult 26, pale porcelain alabaster skin, 1.63 m slender figure, large grey-blue eyes with dark lashes, berry-rose lips, blue-black hair in a centre-parted straight fringe and twin three-strand braids. Dressed state: modest black gothic gown with fitted long sleeves, rounded white Peter Pan collar, white cuffs, deep wine-black satin sash and a floor-length pleated bell skirt over black shoes. No props.",
        parts=["black gothic gown: fitted bodice, long sleeves and floor-length pleated bell skirt", "rounded white Peter Pan collar, white wrist cuffs and deep wine satin waist sash and hem piping", "black closed shoes", "grey-blue iris cards with black lashes, smoky crease and dark brows", "raven-black hair mass, straight fringe and two three-strand braids with black ribbon ties"],
        outputs=dict(unrigged="public/models/mercuria.glb", rigged="public/models/rigged/mercuria_rigged.glb", preview="docs/visuals/character_mercuria_preview.png")),
}

def _brief_entry(cid):
    cfg = CFG[cid]
    return dict(id=cid, label=cfg["label"], gender="female", age="adult (%d)" % cfg["age"], builder="scripts/blender/immersive_cast_mercuria.py::" + cid,
                figure_height_m=cfg["H"], bbox_height_m=cfg["bbox"],
                proportions=dict(head_units=cfg["hu"], shoulder_width_m=cfg["sh"], hip_width_m=cfg["hip"], leg_length_ratio=cfg["leg"]),
                silhouette=cfg["silhouette"], costume_parts=cfg["parts"], materials=cfg["mats"](),
                outputs=dict(cfg["outputs"]))

def build_brief():
    chars = []
    for cid in CFG:
        e = _brief_entry(cid)
        # S.eyes_jennifer registers a source cornea slot, then both builds strip its opaque glTF dome and the slot before finishing.
        chars.append(e)
    out = dict(schema="lex-atlantis.immersive-cast.slave-brief/1", status="derived for the t37 Mercuria pair",
               owner="team immersive-cast", texture_library=[], characters=chars)
    with open(BRIEF, "w") as fh: json.dump(out, fh, indent=1)
    return out

def _cast(cid):
    cfg = CFG[cid]
    c = S.Cast(cid, arms=cfg["arms"], body=cfg["body"])
    if cfg.get("tear"):
        _tf, _td, _tk = cfg["tear"]; _base = c.f_body; _cs, _S = c.s, c.S; _dep = cfg["body"].get("depth", 1.0)
        _zt = _S["hips"] + .68 * (_S["neck"] - _S["hips"])
        def _aug(p, _base=_base, _tf=_tf, _td=_td, _tk=_tk, _cs=_cs, _dep=_dep, _zt=_zt):
            q = _base(p)
            for sg in (-1.0, 1.0):
                C = vec(sg * c.W * .285 * .47, (-.088 * _dep + .012) * _cs - _tf * _cs, _zt - _td * _cs)
                Rr = vec(.065 * _cs, .065 * _cs * cfg["body"].get("bust", 1.0) * _tk, .074 * _cs)
                q = kit.smin(q, ell(C, Rr)(p), .018 * _cs)
            return q
        c.f_body = _aug
        c._jen_torso_aug = lambda p, _a=_aug, _ft=c.f_torso: _a(p, _base=_ft)
    c.tiles[ATLAS_KEY % cfg["tone"]] = 1.0
    # t89: Skin/Lid donor UVs are already final 0..1 atlas-style coordinates; keep Cast.add from
    # dividing them by the default 0.3 tile (same convention as kit.Cast.face_detail).
    c.tiles["__face_skin_donor__"] = 1.0
    return c

# t47 W2V2-03 ---------------------------------------------------------------------------
# Every over-2x deform edge (Skin and Dress alike) sits where the skinning-weight field is
# too steep for how far its bones swing: rotating bone j by theta about its head displaces a
# point by ~theta*r, so an edge whose endpoints differ by dw_j in bone j stretches by up to
# sum_j |dw_j| * 2 sin(theta_j/2) * r_j. The kit's analytic ramps were tuned for the nude body
# and get crossed by short bodice/skin edges near the hanging forearms. _lipschitz clamps that
# sum to cap*L on each part's own triangulation: it only flattens gradients that are too steep
# (never adds weight), so no leaks are manufactured - unlike band widening, whose SDF tails
# spilled arm weight onto pelvis and legs (8.7x edges).
_THETA = {}
for _moves in kit.POSES.values():
    for _n, _ax, _a in _moves:
        _THETA[_n] = max(_THETA.get(_n, 0.0), abs(_a))

def _lipschitz(c, cap=1.10, rounds=16, lmin=.006):
    """Clamp per-edge weight gradients so no measured edge can stretch past ~cap under POSES."""
    th = np.array([2 * np.sin(_THETA.get(n, 0.0) * .5) for n in kit.JOINTS])
    head = {n: np.asarray(h, float) for n, h, t, p in c.bones}
    H = np.array([head.get(n, np.zeros(3)) for n in kit.JOINTS])
    for part in c.parts:
        V, T, W = part["V"], np.asarray(part["T"]), part["W"]
        if len(W) != len(V) or len(T) == 0:
            continue
        E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
        L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1)
        E, L = E[L > lmin], L[L > lmin]
        if len(E) == 0:
            continue
        for _ in range(rounds):
            dW = W[E[:, 0]] - W[E[:, 1]]
            r = np.linalg.norm(V[E].mean(1)[:, None, :] - H[None, :, :], axis=2)   # E x 19
            S = (np.abs(dW) * th * r).sum(1)
            bad = S > cap * L
            if not bad.any():
                break
            f = np.ones(len(E))
            f[bad] = cap * L[bad] / S[bad]
            dW = dW * f[:, None]
            mid = (W[E[:, 0]] + W[E[:, 1]]) * .5
            tgt = np.zeros_like(W); cnt = np.zeros(len(W))
            np.add.at(tgt, E[:, 0], mid + dW * .5); np.add.at(cnt, E[:, 0], 1)
            np.add.at(tgt, E[:, 1], mid - dW * .5); np.add.at(cnt, E[:, 1], 1)
            upd = cnt > 0
            Wn = W.copy()
            Wn[upd] = tgt[upd] / cnt[upd][:, None]
            Wn[Wn < .002] = 0
            W = Wn / np.maximum(Wn.sum(1, keepdims=True), 1e-9)
        part["W"] = W

def _fringe_mercuria(c):
    """Straight-cut gothic fringe with a softly ragged tip line, draped on the forehead field."""
    u, chin = c.u, c.chin
    def clip(p):
        xl = p[:, 0] / u; zl = (p[:, 2] - chin) / u; yl = p[:, 1] / u
        ax = np.abs(xl)
        bot_ = .1455 - .007 * ss(ax, .042, .076) + .0030 * np.cos(xl * 520 + .4) + .0018 * np.sin(xl * 910)
        top = zl - .252
        return np.maximum.reduce([top, bot_ - zl, yl - (-.006), ax - .097])
    c.shell("fringe", c.f_head, .0096, clip, c.at(-.105, -.135, .132), c.at(.105, .0, .258), 370, "HairLow", h=.0039 * u, bone="head",
            wrinkle=lambda p: .0009 * np.sin(p[:, 0] / u * 340 + .3) + .0006 * np.sin(p[:, 0] / u * 730 + p[:, 2] / u * 90))

def _braid_strand(c, name, pts, r0, r1, mat, turns=6.2, sides=5, offs=0.0, phase=0.0, bone="chest"):
    pts = np.asarray(pts, float); n = len(pts)
    ss_ = np.linspace(0, 1, n)
    C = pts + np.zeros_like(pts)
    T = np.gradient(C, axis=0); T /= np.maximum(1e-9, np.linalg.norm(T, axis=1))[:, None]
    ref = vec(0, -1, 0)
    N = np.cross(T, ref); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
    B = np.cross(T, N)
    fac = (1 - .38 * ss_) * (1 + .10 * np.sin(ss_ * math.pi))
    ph = 2 * math.pi * turns * ss_ + phase
    if offs:
        C = C + offs * fac[:, None] * (np.cos(ph)[:, None] * N + np.sin(ph)[:, None] * B)
    radii = (r0 + (r1 - r0) * ss_) * fac
    radii[0] *= .72; radii[-1] *= .55
    c.tube(name, C, radii, mat, bone, sides=sides, closed=False)

def _braid_mercuria(c, sd):
    sg = 1.0 if sd == "L" else -1.0
    u, s, SS, at, chin = c.u, c.s, c.S, c.at, c.chin
    pts = [at(sg * .086, -.020, .088), at(sg * .094, -.040, .030), at(sg * .085, -.052, -.038), at(sg * .064, -.052, -.104)]
    z0 = chin - .113 * u
    z1 = SS["waist"] - .040 * s
    for z in np.linspace(z0, z1, 11):
        x = np.interp(z, [z1, z0], [sg * .071 * s, sg * .040 * s])
        p = c.ray("body", vec(x, .012, z), vec(0, -1, 0), .014 * s)
        # keep the plait standing a little proud of the sternum ridge
        p = p + vec(0, -.004 * s, 0)
        pts.append(p)
    C = S.resample(pts, spacing=.0138)
    print("   braid", sd, "samples", len(C), "head", np.round(C[0], 3), "tie", np.round(C[-2], 3), flush=True)
    n = len(C)
    r0, r1 = .0062 * s, .0035 * s
    for k in range(3):
        _braid_strand(c, "braid%s_s%d" % (sd, k), C, r0, r1, "Hair", turns=6.2, sides=4, offs=.0050 * s, phase=2 * math.pi * k / 3)
    # black satin ribbon tie and two short loose tail tufts
    T = unit(C[-1] - C[-3])
    S.torus(c, "braid%s_tie" % sd, C[-2], T, .0051 * s, .0025 * s, "HairTie", seg=12, sides=5, bone="chest")
    for k in (-1, 1):
        tail = [C[-2] + T * (.006 * s * i) + vec(k * .003 * s, -.003 * s * i, 0) for i in range(5)]
        c.tube("braid%s_tail%d" % (sd, k), tail, np.array([.0032, .0030, .0025, .0018, .0005]) * s, "Hair", "chest", sides=5)
    # cool raven sheen: a thin highlight strand riding the outer crown of the plait
    _braid_strand(c, "braid%s_sheen" % sd, C, .00105 * s, .0005 * s, "HairLight", turns=6.2, sides=4, offs=.0058 * s, phase=.45 + (0 if sd == "L" else 1.1))

def hair_mercuria(c, tris=620):
    S.hair_mass(c, "chignon_long", tris=tris, hfactor=.0038)
    _fringe_mercuria(c)
    for sd in ("L", "R"):
        _braid_mercuria(c, sd)

def _gown_mercuria(c):
    """Black gothic gown fitted over the body field: a continuous bodice-and-sleeve shell, explicit rounded collar lobes, satin sash and a full skirt."""
    SS, s, H, JI = c.S, c.s, c.H, kit.JI
    neck = SS["neck"]
    zc0 = neck - .038 * s

    # One continuous shell over the body field gives dress + both sleeves without shoulder or armhole gaps.
    # It runs down over the upper hips (under the outer skirt) and up to a carved round neckline at the collar bones.
    def gclip(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        low = (SS["hips"] + .045 * s) - z
        top = z - (neck + .018 * s)
        r = np.hypot(x, y - .008)
        op_r = (.061 + .62 * np.maximum(0, z - zc0) / s) * s
        opening = np.where(z > zc0, op_r - r, -1.0)
        return np.maximum.reduce([low, top, opening])
    c.shell("gown_top", "body", .0110, gclip, (-.36, -.36, SS["hips"] + .010 * s), (.36, .27, neck + .058 * s), 1080, "Dress", h=.0121,
            wrinkle=lambda p: .00125 * np.sin((p[:, 2] - SS["waist"]) * 104 + np.arctan2(p[:, 0], -p[:, 1]) * 3) * np.exp(-((p[:, 2] - SS["waist"] + .035 * s) / (.075 * s)) ** 2))

    # Peter Pan collar as smooth half-embedded white lobes on the upper chest plus a soft rolled neckband (no clipped marching-cubes edges).
    zl = neck - .028 * s
    for sg in (1, -1):
        p = c.ray("body", vec(0, .008, zl), vec(sg * .050 * s, -.26, 0), .0145)
        # thin, flat rounded petals with a clear centre notch: white fabric lying ON the bodice rather than a puffed bib
        c.ball("collarLobe" + ("L" if sg > 0 else "R"), vec(p[0], p[1], zl - .002 * s), vec(.043 * s, .0055 * s, .033 * s), "Collar", "chest", 14, 6)
    S.torus(c, "collarBand", vec(0, .004, neck + .003 * s), vec(0, 0, 1), .057 * s, .0068 * s, "Collar", seg=20, sides=6, bone="chest")

    # deep wine-black satin sash drawn snug at the natural waist
    c.band("sash", "torso", vec(0, .010, SS["waist"] + .024 * s), vec(0, 0, 1), .034 * s, .0065, "Sash", off=.0135, count=26, rows=3, bulge=.0022, ink=0, group="torso")

    # crisp white cuffs wrap the sleeve ends (the continuous shell terminates inside the cuff band)
    for sd in ("L", "R"):
        el, wr = SS["el" + sd], SS["wr" + sd]
        fa = unit(wr - el)
        C = np.array([wr - fa * .148 * s, wr - fa * .125 * s, wr - fa * .097 * s, wr - fa * .066 * s, wr - fa * .031 * s])
        c.tube("cuff" + sd, C, np.array([.0455, .0480, .0470, .0440, .0410]) * s, "Collar", "auto", sides=16)

    # floor-length pleated bell skirt: four overlapping panels bound left/right to the thighs at the hem
    zt0 = SS["waist"] + .028 * s
    zt1 = .024
    yc = .010
    rx0, rxh = .195, .355
    ry0, ryh = .140, .260
    kf = 6.2
    def sk_r(t):
        return rx0 + (rxh - rx0) * t ** .9, ry0 + (ryh - ry0) * t ** .9
    def sk_fac(t, th):
        return 1 + .066 * t ** 1.2 * np.sin(kf * th + .35 + .45 * t)
    def skirt_w(sd):
        jt = JI["thigh" + sd]
        def w(V):
            W = c.weights(V, "torso")
            k = ss(zt0 - V[:, 2], .02, .36)
            W = W * (1 - k)[:, None]
            W[:, jt] += k
            return W
        return w
    skspec = ((np.radians(np.linspace(-86, 10, 10)), "skirtFrontR", (0, -1, 0), "R"),
              (np.radians(np.linspace(-10, 86, 10)), "skirtFrontL", (0, -1, 0), "L"),
              (np.radians(np.linspace(170, 266, 10)), "skirtBackR", (0, 1, 0), "R"),
              (np.radians(np.linspace(94, 190, 10)), "skirtBackL", (0, 1, 0), "L"))
    for ths, nm, nrm, sd in skspec:
        off_ = .0042 if sd == "R" else 0.0
        P = []
        for th in ths:
            col = []
            for t in np.linspace(0, 1, 10):
                rx, ry = sk_r(t); fac = sk_fac(t, th)
                col.append(vec((rx + off_) * fac * math.sin(th), yc - (ry + off_) * fac * math.cos(th), zt0 + (zt1 - zt0) * t + .007 * t ** 1.5 * math.sin(kf * th + 1.2)))
            P.append(col)
        P = np.array(P)
        wpan = skirt_w(sd)
        c.plate(nm, P, .0075, "Dress", normal=nrm, bone=wpan)
        pts = [P[i, -1] + unit(vec(P[i, -1, 0], P[i, -1, 1] - yc, 0)) * .0045 + vec(0, 0, .0005) for i in range(len(ths))]
        c.tube(nm + "hem", pts, .0070 * s, "Sash", bone=wpan, sides=5)

def build_mercuria(cid, core_only=False):
    cfg = CFG[cid]
    c = _cast(cid)
    _t = [time.time()]
    def _tick(msg):
        now = time.time(); print("  .. %-8s %.1fs" % (msg, now - _t[0]), flush=True); _t[0] = now
    c.body(tris=cfg["tris"]["body"], mat="Skin"); _tick("body")
    S.paint_body_seamless(c)
    for sd in ("L", "R"):
        c.foot(sd, tris=cfg["tris"]["foot"], mat="Dress", bare=False, grow=.0065)
    S.paint_box_seamless(c, ["footL", "footR"]); _tick("feet")
    S.open_hands_jennifer(c); _tick("hands")
    c.head(tris=cfg["tris"]["head"], hair=None, white=None, p=cfg["face"], features=False); _tick("head")
    S.paint_head_seamless(c)
    S.eyes_jennifer(c)
    c.parts[:] = [p for p in c.parts if not p["name"].endswith("_cornea")]
    c.slots[:] = [m for m in c.slots if m != "MAT-MER-Cornea"]
    c.spec["materials"] = [m for m in c.spec["materials"] if m["slot"] != "MAT-MER-Cornea"]
    # eyes_jennifer authors iris UVs in 0..1, but Cast.add divides supplied UVs by the default tile 0.3 because this custom slot has no atlas tile entry; undo that so the donor map is sampled instead of clamped border.
    for _p in c.parts:
        if _p["name"].endswith("_iris"): _p["UV"] = _p["UV"] * .3
    _tick("eyes")
    S.lips(c, fullness=1.07, width=.93); _tick("lips")
    hair_mercuria(c, tris=cfg["hair_tris"]); _tick("hair")
    _gown_mercuria(c); _tick("gown")
    _lipschitz(c)   # t47 W2V2-03: clamp weight gradients so every edge stays under 2x
    for p in c.parts: p["soft"] = True
    return c

# ---- t82: single-model BODY_mercuria + RAG_mercuria two-mesh merge -------------------
RAG_PARTS = {"gown_top", "collarLobeL", "collarLobeR", "collarBand", "sash", "cuffL", "cuffR",
             "skirtFrontR", "skirtFrontRhem", "skirtFrontL", "skirtFrontLhem",
             "skirtBackR", "skirtBackRhem", "skirtBackL", "skirtBackLhem"}
BODY_NAME = "BODY_mercuria"
RAG_NAME = "RAG_mercuria"
SKIN_NAME = "Skin"
RAG_MATERIALS = ["MAT-MER-Dress", "MAT-MER-Collar", "MAT-MER-Sash"]
BARE_DELIVERABLES = ("public/models/rigged/mercuria_bare_rigged.glb",
                     "public/models/mercuria_bare.glb",
                     "docs/visuals/character_mercuria_bare_preview.png")
BUILDER = "scripts/blender/immersive_cast_mercuria.py"


_MAT_CACHE = {}


def _spec_of(cid):
    return next(cc for cc in json.load(open(BRIEF))["characters"] if cc["id"] == cid)


def _make_mesh(name, parts, c):
    """One Blender mesh from a group of Cast parts (slots in c.slots order)."""
    slotdef = c.slotdef
    off = np.cumsum([0] + [len(p["V"]) for p in parts])
    V = np.concatenate([p["V"] for p in parts])
    T = np.concatenate([p["T"] + o for p, o in zip(parts, off)])
    W = np.concatenate([p["W"] for p in parts])
    UV = np.concatenate([p["UV"] for p in parts])
    slots = [m for m in c.slots if any(p["slot"] == m for p in parts)]
    idx = {m: i for i, m in enumerate(slots)}
    mi = np.concatenate([np.full(len(p["T"]), idx[p["slot"]]) for p in parts])
    me = bpy.data.meshes.new(name)
    me.from_pydata(V.tolist(), [], T.tolist())
    me.uv_layers.new(name="UVMap").data.foreach_set("uv", UV.reshape(-1).astype(np.float32))
    for m in slots:
        if m not in _MAT_CACHE:
            _MAT_CACHE[m] = kit.material(slotdef[m])
        me.materials.append(_MAT_CACHE[m])
    me.polygons.foreach_set("material_index", mi.astype(np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(T), bool))
    me.set_sharp_from_angle(angle=math.radians(46))
    soft = np.concatenate([np.full(len(p["V"]), p["soft"]) for p in parts])
    sh = me.attributes.get("sharp_edge")
    if sh and soft.any():
        ev = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get("vertices", ev)
        v = np.empty(len(me.edges), bool); sh.data.foreach_get("value", v)
        v &= ~soft[ev.reshape(-1, 2)].all(1)
        sh.data.foreach_set("value", v)
    me.update()
    if me.validate(verbose=True):
        raise RuntimeError("mesh.validate changed the mesh " + name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return dict(name=name, ob=ob, me=me, parts=parts, V=V, T=T, W=W, UV=UV, mi=mi, slots=slots)


def _patch_skin_name(path, name=SKIN_NAME):
    """Rename the single glTF skin to <name> without touching geometry or weights (atomic)."""
    d = open(path, "rb").read()
    magic, ver, total = struct.unpack_from("<4sII", d, 0)
    if magic != b"glTF" or ver != 2 or total != len(d):
        raise RuntimeError("unexpected GLB header " + path)
    jn = struct.unpack_from("<I", d, 12)[0]
    if d[16:20] != b"JSON":
        raise RuntimeError("first GLB chunk is not JSON")
    j = json.loads(d[20:20 + jn].decode("utf-8"))
    rest = d[20 + jn:]
    skins = j.get("skins", [])
    if len(skins) != 1:
        raise RuntimeError("expected exactly one skin, got %d" % len(skins))
    skins[0]["name"] = name
    jb = json.dumps(j, separators=(",", ":")).encode("utf-8")
    jb += b" " * ((4 - len(jb) % 4) % 4)
    out = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(jb) + len(rest)) + struct.pack("<I", len(jb)) + b"JSON" + jb + rest
    tmp = path + ".tmp"
    with open(tmp, "wb") as f:
        f.write(out)
    os.replace(tmp, path)
    return name


def finish_merged(c):
    """kit.Cast.finish equivalent for the t82 two-mesh BODY_mercuria + RAG_mercuria export."""
    spec = _spec_of(c.id)
    for p in c.parts:
        if p["volume"] <= 0 or not len(p["T"]):
            raise RuntimeError("empty part " + p["name"])
    missing = [m for m in c.slots if not any(p["slot"] == m for p in c.parts)]
    if missing:
        raise RuntimeError("unused material slots %s" % missing)
    rag_parts = [p for p in c.parts if p["name"] in RAG_PARTS]
    body_parts = [p for p in c.parts if p["name"] not in RAG_PARTS]
    rn = {p["name"] for p in rag_parts}
    if rn != RAG_PARTS:
        raise RuntimeError("RAG part split mismatch: missing %s extra %s" % (sorted(RAG_PARTS - rn), sorted(rn - RAG_PARTS)))
    scene = bpy.context.scene
    # identical per-finish normal cap heuristic as the frozen kit
    nf = {f.replace("_1024", "_normal_512") for f in (c.slotdef[m].get("base_color_texture") for m in c.slots) if f}
    face_budget = any(d.get("pbr") in ("face_skin", "face_lips", "face_iris") for d in (c.slotdef[m] for m in c.slots))
    kit.NORMAL_CAP[0] = min(43500 if face_budget else 62000, 184000 // max(1, sum(os.path.exists(os.path.join(kit.ROOT, f)) for f in nf)))

    _MAT_CACHE.clear()
    B = _make_mesh(BODY_NAME, body_parts, c)
    R = _make_mesh(RAG_NAME, rag_parts, c)
    src, out = os.path.join(kit.ROOT, spec["outputs"]["unrigged"]), os.path.join(kit.ROOT, spec["outputs"]["rigged"])
    os.makedirs(os.path.dirname(src), exist_ok=True)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    opts = dict(export_format="GLB", use_selection=True, export_apply=False, export_animations=False,
                export_cameras=False, export_lights=False, export_image_format="AUTO", export_yup=True)
    kit.select(B["ob"], R["ob"])
    bpy.ops.export_scene.gltf(filepath=src, export_skins=False, **opts)

    ad = bpy.data.armatures.new("RIG_" + c.id)
    arm = bpy.data.objects.new("RIG_" + c.id, ad)
    scene.collection.objects.link(arm)
    kit.select(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = {}
    for n, h, t, par in c.bones:
        b = eb[n] = ad.edit_bones.new(n)
        b.head, b.tail, b.use_connect = h, t, False
        if par:
            b.parent = eb[par]
    bpy.ops.object.mode_set(mode="OBJECT")
    for G in (B, R):
        ob, W = G["ob"], G["W"]
        for j, n in enumerate(kit.JOINTS):
            g = ob.vertex_groups.new(name=n)
            for i in np.nonzero(W[:, j])[0]:
                g.add([int(i)], float(W[i, j]), "REPLACE")
        ob.parent = arm
        ob.modifiers.new("Armature", "ARMATURE").object = arm
    kit.select(arm, B["ob"], R["ob"])
    bpy.ops.export_scene.gltf(filepath=out, export_skins=True, export_def_bones=False, export_rest_position_armature=True,
                              export_influence_nb=4, **opts)
    _patch_skin_name(out, SKIN_NAME)

    rep = audit_merged(c.id)
    W = np.concatenate([p["W"] for p in c.parts])
    multi = (W > 0).sum(1)
    rep["weights"].update(source_vertices=int(len(W)), blended_vertices=int((multi > 1).sum()))
    rep["parts"] = {p["name"]: len(p["T"]) for p in c.parts}
    rep["mesh_split"] = {}
    for G in (B, R):
        gw = G["W"]; gm = (gw > 0).sum(1)
        rep["mesh_split"][G["name"]] = dict(
            triangles=int(len(G["T"])), vertices=int(len(G["V"])), primitives=int(rep["rigged"]["mesh_primitives"][G["name"]]),
            materials=list(G["slots"]),
            parts={p["name"]: len(p["T"]) for p in G["parts"]},
            weights=dict(max_influences=int(gm.max()), unweighted=int((gw.sum(1) < .5).sum()), blended_vertices=int((gm > 1).sum())),
        )
    # per-slot UV scale, identical formula to kit.finish
    V = np.concatenate([p["V"] for p in c.parts])
    T = np.concatenate([p["T"] + o for p, o in zip(c.parts, np.cumsum([0] + [len(p["V"]) for p in c.parts]))])
    UV = np.concatenate([p["UV"] for p in c.parts])
    mi = np.concatenate([np.full(len(p["T"]), c.slots.index(p["slot"])) for p in c.parts])
    rep["uv_scale"] = {}
    for m in c.slots:
        tile = c.tiles.get(c.slotdef[m].get("base_color_texture"))
        if tile:
            q = mi == c.slots.index(m)
            a, b, cc = (V[T[q][:, i]] for i in range(3))
            A = np.linalg.norm(np.cross(b - a, cc - a), axis=1)
            d1, d2 = UV[q][:, 1] - UV[q][:, 0], UV[q][:, 2] - UV[q][:, 0]
            r = np.sqrt(A / np.maximum(1e-12, np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) * tile * tile))
            o = np.argsort(r); cs = np.cumsum(A[o]) / A.sum()
            rep["uv_scale"][m] = [round(float(r[o][np.searchsorted(cs, t)]), 2) for t in (.05, .5, .95)]
    rep["open_parts"] = [p["name"] for p in c.parts if not p["closed"]]
    rep["edge_defects"] = {p["name"]: dict(boundary=p["holes"], shared_by_3_or_more=p["multi"]) for p in c.parts if p["holes"] or p["multi"]}
    rep["doubled_faces_removed"] = {p["name"]: p["doubled"] for p in c.parts if p["doubled"]}
    rep["hidden_triangles_removed"] = {p["name"]: p["culled"] for p in c.parts if p["culled"]}
    return rep


def audit_merged(cid):
    """Merged-GLB acceptance audit: the kit.audit contract aggregated over BOTH meshes, plus skin/partition checks."""
    spec = _spec_of(cid)
    out = {}
    for kind in ("rigged", "unrigged"):
        rel = spec["outputs"][kind]
        d, j, blob = kit.read_glb(os.path.join(kit.ROOT, rel))
        meshes = j.get("meshes", [])
        pr = [p for m in meshes for p in m["primitives"]]
        P = [kit.accessor(j, blob, p["attributes"]["POSITION"]) for p in pr]
        N = [kit.accessor(j, blob, p["attributes"]["NORMAL"]) for p in pr]
        I = [kit.accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int) for p in pr]
        allp = np.concatenate(P)
        area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
        face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
        mesh_names = [m.get("name") for m in meshes]
        mesh_prims = {m.get("name"): len(m["primitives"]) for m in meshes}
        per_mesh_tris = {m.get("name"): int(sum(len(kit.accessor(j, blob, p["indices"])) // 3 for p in m["primitives"])) for m in meshes}
        mesh_nodes = [dict(name=n.get("name"), mesh=j["meshes"][n["mesh"]].get("name"), skin=n.get("skin"), skin_name=(j["skins"][n["skin"]].get("name") if "skin" in n and j.get("skins") else None)) for n in j.get("nodes", []) if "mesh" in n]
        mats_by_mesh = {m.get("name"): [j["materials"][p["material"]]["name"] for p in m["primitives"]] for m in meshes}
        out[kind] = dict(path=rel, bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                         triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)), primitives=len(pr), meshes=len(meshes),
                         mesh_names=mesh_names, mesh_primitives=mesh_prims, mesh_triangles=per_mesh_tris, mesh_nodes=mesh_nodes,
                         skins=len(j.get("skins", [])), skin_names=[s.get("name") for s in j.get("skins", [])],
                         animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                         lights="KHR_lights_punctual" in j.get("extensionsUsed", []),
                         bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                         materials=[j["materials"][p["material"]]["name"] for p in pr],
                         rag_materials=mats_by_mesh.get(RAG_NAME, []), body_materials=mats_by_mesh.get(BODY_NAME, []),
                         images=[dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])],
                         degenerate_triangles=int((area < 1e-10).sum()), bad_normals=int(sum((np.abs(np.linalg.norm(n, axis=1) - 1) > .01).sum() for n in N)),
                         normals_against_face=int((face < 0).sum()), unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                         uv_primitives=sum("TEXCOORD_0" in p["attributes"] for p in pr),
                         skinned_prims=sum("JOINTS_0" in p["attributes"] and "WEIGHTS_0" in p["attributes"] for p in pr))
        if kind == "rigged":
            sk = j.get("skins", [])
            js = [j["nodes"][n]["name"] for n in sk[0]["joints"]] if sk else []
            w = np.concatenate([kit.accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for p in pr]).astype(float)
            if w.max() > 1.5:
                w /= 255 if w.max() <= 255 else 65535
            out["joints"] = js
            out["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                  worst_sum_error=float(np.abs(w.sum(1) - 1).max()), second_set=any("WEIGHTS_1" in p["attributes"] for p in pr),
                                  blended_vertices=int(((w > 0).sum(1) > 1).sum()))
    r, u = out["rigged"], out["unrigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    expected = sorted(m["slot"] for m in spec["materials"])
    ragm, bodym = r["rag_materials"], r["body_materials"]
    checks = {
        "2 meshes and 1 skin": r["meshes"] == 2 and r["skins"] == 1,
        "mesh names BODY_/RAG_": sorted(r["mesh_names"]) == sorted([BODY_NAME, RAG_NAME]),
        "one skin named Skin": r["skin_names"] == [SKIN_NAME],
        "both meshes skinned to the same armature skin": len(r["mesh_nodes"]) == 2 and all(n["skin"] == 0 and n["skin_name"] == SKIN_NAME for n in r["mesh_nodes"]) and {n["mesh"] for n in r["mesh_nodes"]} == {BODY_NAME, RAG_NAME},
        "19 joints": sorted(out["joints"]) == sorted(kit.JOINTS),
        "at least 11 primitives": r["primitives"] >= 11,
        "every slot exported": sorted(set(r["materials"])) == expected,
        "RAG mesh is the gothic dress only": sorted(set(ragm)) == sorted(RAG_MATERIALS) and all(m in RAG_MATERIALS for m in ragm) and "MAT-MER-Dress" in bodym and "MAT-MER-Collar" not in bodym and "MAT-MER-Sash" not in bodym,
        "both meshes fully skinned": r["skinned_prims"] == r["primitives"],
        "12000-18000 triangles": 12000 <= r["triangles"] <= 18000,
        "250 kB-1.5 MB": 250000 < r["bytes"] <= 1500000,
        "textures at most 450 kB": tex <= 450000,
        "no clips, cameras, lights": not (r["animations"] or r["cameras"] or r["lights"]),
        "lowest point at 0 (5 mm)": abs(r["bbox_min"][1]) <= .005,
        "bbox height (20 mm)": abs(r["bbox_max"][1] - spec["bbox_height_m"]) <= .02,
        "weights": out["weights"]["unweighted"] == 0 and out["weights"]["worst_sum_error"] < .01 and not out["weights"]["second_set"] and out["weights"]["max_influences"] <= 4,
        "clean triangles and normals": r["degenerate_triangles"] == r["bad_normals"] == r["unreferenced_vertices"] == 0,
        "uvs everywhere": r["uv_primitives"] == r["primitives"],
        "unrigged has no skin": u["skins"] == 0,
        "unrigged mirrors rigged two-mesh split": u["meshes"] == 2 and sorted(u["mesh_names"]) == sorted([BODY_NAME, RAG_NAME]) and u["triangles"] == r["triangles"] and u["primitives"] == r["primitives"],
    }
    out["checks"] = checks
    out["failures"] = [k for k, v in checks.items() if not v]
    # frozen kit.audit() reads only meshes[0] and asserts one mesh: record what it says for transparency
    try:
        raw = kit.audit(cid)
        out["legacy_kit_audit_template"] = dict(note="frozen kit.audit() asserts single-mesh '1 mesh and 1 skin' and reads only meshes[0]; t82 uses the merged-aware audit above", failures=raw["failures"], triangles_seen=raw["rigged"]["triangles"], primitives_seen=raw["rigged"]["primitives"], meshes_seen=raw["rigged"]["meshes"])
    except Exception as ex:
        out["legacy_kit_audit_template"] = dict(note="frozen kit.audit() not applicable to a two-mesh GLB", error=str(ex))
    return out


def deform_report_merged(cid):
    """Same poses / stretch metric / 6 mm rest-length filter as kit.deform_report, aggregated over BOTH meshes of the merged GLB."""
    spec = _spec_of(cid)
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(kit.ROOT, spec["outputs"]["rigged"]))
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == "ARMATURE")
    obs = [o for o in sc.objects if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)]
    if len(obs) != 2:
        raise RuntimeError("deform_report_merged expected 2 armature-bound meshes, got %d" % len(obs))
    recs = []
    for ob in sorted(obs, key=lambda o: o.name):
        me = ob.data
        E = np.array([e.vertices[:] for e in me.edges])
        F = np.array([p.vertices[:] for p in me.polygons])
        names = {g.index: g.name for g in ob.vertex_groups}
        vm = {}
        for p in me.polygons:
            for v in p.vertices:
                vm[v] = me.materials[p.material_index].name.split("-")[-1]
        dom = [names[max(v.groups, key=lambda g: g.weight).group] + "/" + vm.get(v.index, "?") for v in me.vertices]
        recs.append(dict(ob=ob, E=E, F=F, dom=dom))

    def coords(ob):
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = ev.to_mesh()
        a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); ev.to_mesh_clear()
        return a.reshape(-1, 3).astype(float)

    ar = lambda P, F: np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    kit.pose(arm, [])
    for rec in recs:
        A = coords(rec["ob"])
        rec["la"] = np.linalg.norm(A[rec["E"][:, 0]] - A[rec["E"][:, 1]], axis=1)
        rec["a0"] = ar(A, rec["F"])
    out = {}
    for n, moves in kit.POSES.items():
        kit.pose(arm, moves)
        rr = []; ww = {}; under = 0; per = {}
        for rec in recs:
            ob, E, la, a0, dom = rec["ob"], rec["E"], rec["la"], rec["a0"], rec["dom"]
            B = coords(ob)
            r = np.linalg.norm(B[E[:, 0]] - B[E[:, 1]], axis=1) / np.maximum(la, 1e-9)
            big = la > .006
            bad = np.nonzero(big & (r > 2))[0]
            for e in bad:
                k = dom[E[e, 0]]; ww[k] = ww.get(k, 0) + 1
            q = ar(B, rec["F"]) / np.maximum(a0, 1e-12)
            under += int(((q < .1) & (a0 > 2e-5)).sum())
            rb = r[big]; rr.append(rb)
            per[ob.name] = dict(edges=int(big.sum()), p99_stretch=round(float(np.percentile(rb, 99)), 3), max_stretch=round(float(rb.max()), 3), edges_over_2x=int(len(bad)))
        rall = np.concatenate(rr)
        out[n] = dict(edges=int(sum(per[o["ob"].name]["edges"] for o in recs)), p99_stretch=round(float(np.percentile(rall, 99)), 3), max_stretch=round(float(rall.max()), 3),
                      min_ratio=round(float(rall.min()), 3), edges_over_2x=ww, triangles_under_10pct_area=int(under), per_mesh=per,
                      method="merged: edges and areas of BODY_mercuria and RAG_mercuria aggregated; rest-length filter >6 mm and poses identical to kit.deform_report")
    return out


def _deform_polish_merged(cid, target=1.85, rounds=18):
    """t47/t82 weight feedback loop on the merged rig: pose, measure every edge on BODY_mercuria and RAG_mercuria,
    pull violating edges' weights toward their mean, rewrite vertex groups, re-export and re-patch the skin name."""
    body = bpy.data.objects[BODY_NAME]
    rag = bpy.data.objects[RAG_NAME]
    arm = bpy.data.objects["RIG_" + cid]
    recs = []
    for ob in (body, rag):
        me = ob.data
        E = np.array([e.vertices[:] for e in me.edges])
        Vr = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", Vr); Vr = Vr.reshape(-1, 3)
        L = np.linalg.norm(Vr[E[:, 0]] - Vr[E[:, 1]], axis=1)
        recs.append(dict(ob=ob, E=E, L=L, big=L > .006, name=ob.name))

    def _W(rec):
        ob = rec["ob"]; me = ob.data
        names = {g.index: g.name for g in ob.vertex_groups}
        W = np.zeros((len(me.vertices), len(kit.JOINTS)))
        for v in me.vertices:
            for g in v.groups:
                W[v.index, kit.JI[names[g.group]]] = g.weight
        return W

    def _posed():
        dg = bpy.context.evaluated_depsgraph_get()
        out = []
        for rec in recs:
            ev = rec["ob"].evaluated_get(dg); m = ev.to_mesh()
            P = np.empty(len(m.vertices) * 3); m.vertices.foreach_get("co", P); ev.to_mesh_clear()
            out.append(P.reshape(-1, 3).astype(float))
        return out

    worst = 9.9
    for _ in range(rounds):
        rr = {i: [] for i in range(len(recs))}
        for pname, moves in kit.POSES.items():
            kit.pose(arm, moves)
            P = _posed()
            for i, rec in enumerate(recs):
                rr[i].append(np.linalg.norm(P[i][rec["E"][:, 0]] - P[i][rec["E"][:, 1]], axis=1) / np.maximum(rec["L"], 1e-9))
        worst = 0.0
        for i, rec in enumerate(recs):
            rho = np.maximum.reduce(rr[i])
            rec["rho"] = rho
            ww = float(rho[rec["big"]].max()) if rec["big"].any() else 0.0
            worst = max(worst, ww)
            nbad = int((rec["big"] & (rho > target)).sum())
            print("T82 polish %s worst stretch %.3f (%d big edges over %.2f)" % (rec["name"], ww, nbad, target), flush=True)
        if worst <= target:
            break
        for i, rec in enumerate(recs):
            rho = rec["rho"]; big = rec["big"]; ob = rec["ob"]; E = rec["E"]
            bad = big & (rho > target)
            if not bad.any():
                continue
            W = _W(rec)
            idx = np.nonzero(bad)[0]; idx = idx[np.argsort(-rho[idx])]
            w2 = W.copy()
            for ei in idx:
                a, b = E[ei]
                dW = (w2[a] - w2[b]) * (target / rho[ei])
                mid = (w2[a] + w2[b]) * .5
                w2[a] = mid + dW * .5; w2[b] = mid - dW * .5
            for gp in list(ob.vertex_groups): ob.vertex_groups.remove(gp)
            for j, n in enumerate(kit.JOINTS):
                grp = ob.vertex_groups.new(name=n)
                for vi in np.nonzero(w2[:, j])[0]:
                    grp.add([int(vi)], float(w2[vi, j]), "REPLACE")

    out = os.path.join(kit.ROOT, _spec_of(cid)["outputs"]["rigged"])
    kit.select(arm, body, rag)
    bpy.ops.export_scene.gltf(filepath=out, export_skins=True, export_def_bones=False, export_rest_position_armature=True,
                              export_influence_nb=4, export_format="GLB", use_selection=True, export_apply=False,
                              export_animations=False, export_cameras=False, export_lights=False,
                              export_image_format="AUTO", export_yup=True)
    _patch_skin_name(out)
    print("T82 polish exported %s %d B" % (out, os.path.getsize(out)), flush=True)
    return worst


def _file_rec(rel):
    d = open(os.path.join(kit.ROOT, rel), "rb").read()
    return dict(path=rel, bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest())


def write_row(rep):
    r, u = rep["rigged"], rep["unrigged"]
    gen = _file_rec(BUILDER)
    deform = {}
    for pose, d in rep["deformation"].items():
        deform[pose] = dict(p99_stretch=d["p99_stretch"], max_stretch=d["max_stretch"], min_ratio=d["min_ratio"], edges=d["edges"], edges_over_2x=d["edges_over_2x"],
                            triangles_under_10pct_area=d["triangles_under_10pct_area"], per_mesh=d["per_mesh"], limits="p99 <= 2.0 and max <= 2.5",
                            passed=bool(d["p99_stretch"] <= 2.0 and d["max_stretch"] <= 2.5))
    row = dict(
        id="mercuria", task="t82", kind="single-model two-mesh BODY+RAG merged GLB",
        generatedBy=gen,
        riggedPath=r["path"], unriggedPath=u["path"], previewPath="docs/visuals/character_mercuria_preview.png",
        md5=dict(rigged=r["md5"], unrigged=u["md5"]), sha256=dict(rigged=r["sha256"], unrigged=u["sha256"]),
        bytes=dict(rigged=r["bytes"], unrigged=u["bytes"]),
        tris=dict(rigged=r["triangles"], unrigged=u["triangles"]), verts=dict(rigged=r["vertices"], unrigged=u["vertices"]),
        prims=dict(rigged=r["primitives"], unrigged=u["primitives"]),
        rigged=dict(path=r["path"], md5=r["md5"], sha256=r["sha256"], bytes=r["bytes"], tris=r["triangles"], verts=r["vertices"], prims=r["primitives"],
                    meshes=r["meshes"], meshNames=r["mesh_names"], meshPrimitives=r["mesh_primitives"], meshTriangles=r["mesh_triangles"],
                    skins=r["skins"], skinNames=r["skin_names"], joints=r["joints"], jointCount=len(r["joints"]), meshNodes=r["mesh_nodes"],
                    materialSlots=r["materials"], materialSlotCount=len(set(r["materials"])), embeddedImages=r["images"], embeddedImageCount=len(r["images"]), texBytes=rep["texture_bytes"],
                    weights=rep["weights"], bboxMin=r["bbox_min"], bboxMax=r["bbox_max"],
                    badNormals=r["bad_normals"], degenerateTriangles=r["degenerate_triangles"], unreferencedVertices=r["unreferenced_vertices"],
                    uvPrimitives=r["uv_primitives"], normalsAgainstFace=r["normals_against_face"], animations=r["animations"], cameras=r["cameras"], lights=r["lights"]),
        unrigged=dict(path=u["path"], md5=u["md5"], sha256=u["sha256"], bytes=u["bytes"], tris=u["triangles"], verts=u["vertices"], prims=u["primitives"],
                      meshes=u["meshes"], meshNames=u["mesh_names"], meshPrimitives=u["mesh_primitives"], meshTriangles=u["mesh_triangles"], skins=u["skins"], skinNames=u["skin_names"]),
        texBytes=rep["texture_bytes"], meshNames=r["mesh_names"], skinNames=r["skin_names"], joints=r["joints"],
        materialSplit=dict(bodyMaterials=r["body_materials"], ragMaterials=r["rag_materials"]),
        meshSplit=dict((k, dict(triangles=v["triangles"], vertices=v["vertices"], primitives=v["primitives"], materials=v["materials"], parts=v["parts"], weights=v["weights"])) for k, v in rep["mesh_split"].items()),
        deform=deform,
        auditFailures=rep["failures"], auditChecks=rep["checks"],
        legacyKitAuditTemplate=rep.get("legacy_kit_audit_template"),
        deleted=list(BARE_DELIVERABLES),
    )
    d = os.path.join(kit.ROOT, "docs/blender/.slave_rows")
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, "mercuria.json")
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(row, f, indent=1, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, path)
    print("ROW", path, os.path.getsize(path), flush=True)
    return row


def remove_bare_deliverables():
    removed = []
    for rel in BARE_DELIVERABLES:
        p = os.path.join(kit.ROOT, rel)
        if os.path.exists(p):
            os.remove(p)
            removed.append(rel)
            print("REMOVED_BARE", rel, flush=True)
    return removed


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in argv if a in CFG] or ["mercuria"]   # t82: harness outdir/other args are ignored
    no_prev = "--no-preview" in argv
    no_def = "--no-deform" in argv
    S.BRIEF_OUT = BRIEF
    kit.BRIEF = BRIEF
    kit.material = S.my_material   # t82: the old main did this; without it the face/body atlas images are lost
    for cid in ids:
        if cid != "mercuria":
            raise SystemExit("t82: only mercuria is built by this script (got %r)" % cid)
        t0 = time.time()
        build_brief()
        bpy.ops.wm.read_homefile(use_empty=True)
        kit._TEX.clear(); S._IMG.clear(); S.PBR_MAT.clear()
        ctx = build_mercuria(cid)
        S.drop_degenerate(ctx)
        for p in ctx.parts: p["soft"] = True
        # kit.audit re-reads the runtime brief from disk: publish the post-strip material list so the slot check matches the exported GLB.
        _bj = json.load(open(BRIEF))
        for _e in _bj["characters"]:
            _e["materials"] = [m for m in _e["materials"] if m["slot"] != "MAT-MER-Cornea"]
        with open(BRIEF, "w") as _fh: json.dump(_bj, _fh, indent=1)
        rep = finish_merged(ctx)
        print("MERGED", cid, "tris", rep["rigged"]["triangles"], "prims", rep["rigged"]["primitives"], "bytes", rep["rigged"]["bytes"], "meshes", rep["rigged"]["mesh_names"], flush=True)
        _deform_polish_merged(cid)
        _a = audit_merged(cid)
        for k in ("rigged", "unrigged", "joints", "weights", "texture_bytes", "checks", "failures", "legacy_kit_audit_template"):
            rep[k] = _a[k]
        rep["rigged"]["joints"] = rep["joints"]
        print("AUDIT FAIL", rep["failures"], flush=True)
        if rep["failures"]:
            raise SystemExit("t82 AUDIT FAILED: %s" % rep["failures"])
        rep["deformation"] = {} if no_def else deform_report_merged(cid)
        for nm, d in rep["deformation"].items():
            print("DEFORM", nm, "p99", d["p99_stretch"], "max", d["max_stretch"], "min", d["min_ratio"], "over2x", d["edges_over_2x"], "under10", d["triangles_under_10pct_area"], "per_mesh", d["per_mesh"], flush=True)
        with open(os.path.join(TMPT, cid + "_audit.json"), "w") as fh: json.dump(rep, fh, indent=1, default=str)
        print("BUILT", cid, "tris", rep["rigged"]["triangles"], "bytes", rep["rigged"]["bytes"], "tex", rep["texture_bytes"], "prims", rep["rigged"]["primitives"], "FAIL", rep["failures"], "t=%.1fs" % (time.time() - t0), flush=True)
        print("BBOX", rep["rigged"]["bbox_min"], rep["rigged"]["bbox_max"], "weights", rep["weights"], flush=True)
        print("MESHSPLIT", json.dumps(rep["mesh_split"], ensure_ascii=False), flush=True)
        print("IMAGES", [(i["name"], i["bytes"]) for i in rep["rigged"]["images"]], flush=True)
        bad = [(p, d["p99_stretch"], d["max_stretch"]) for p, d in rep["deformation"].items() if d["p99_stretch"] > 2.0 or d["max_stretch"] > 2.5]
        if bad:
            raise SystemExit("t82 DEFORM BUDGET FAILED: %s" % bad)
        if not no_def:
            write_row(rep)
            remove_bare_deliverables()
        if not no_prev:
            kit._TEX.clear(); S._IMG.clear(); S.PBR_MAT.clear()
            out = S.render_slave(cid)
            print("PREVIEW", out, os.path.getsize(out), flush=True)
    print("MERCURIA DONE", flush=True)


if __name__ == "__main__":
    main()
