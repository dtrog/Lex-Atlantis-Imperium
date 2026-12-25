"""Ancilla Alba - single-model two-mesh (BODY + RAG) builder, t77.

Self-contained rebuild of the t50 rag-covered ancilla_alba on the frozen shared kit
(scripts/blender/immersive_cast_kit.py). The builder code below is the ancilla_alba
portion of scripts/blender/immersive_cast_ancilla_rags.py (build_ancilla, rags, jewels,
hair, caption strip) plus verbatim copies of the frozen-kit face helpers
(eyes_jennifer / lips and their geometry helpers) from immersive_cast_slave.py, so this
script does not depend on the teammate-edited slave module or on TMP briefs from other runs.

Output: ONE GLB with TWO skinned meshes sharing ONE skin named "Skin" on the same 19-bone
armature: BODY_ancilla_alba (body, face v2, hair, brass/iron fittings) and RAG_ancilla_alba
(ragskirt, bustwrap, ragoverlay, wrapband, waistcord, waistknot, waistlace*, patches,
stitches). The runtime hides meshes whose name starts with RAG on Mob Rip.
Also writes docs/blender/.slave_rows/ancilla_alba.json and removes the stale _bare files.

Run:  Blender -b --factory-startup --python scripts/blender/immersive_cast_slave_ancilla_alba.py [-- --no-preview --no-deform]
"""
import os, sys, json, math, time, hashlib, subprocess, shutil

import numpy as np
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
if not os.path.isdir(os.path.join(REPO, "scripts", "blender")):
    REPO = "/Users/damientrog/antigravity/Lex-Atlantis-Imperium"
if HERE not in sys.path:
    sys.path.insert(0, HERE)
if os.path.join(REPO, "scripts", "blender") not in sys.path:
    sys.path.insert(0, os.path.join(REPO, "scripts", "blender"))
import immersive_cast_kit as K
from immersive_cast_kit import Cast, vec, unit, ss

ROOT = K.ROOT
TMP = K.TMP
STAGE_DIR = ""  # t77: this builder always writes/reads the final repo paths
IC = "public/textures/immersive-cast/"
BUILDER = "scripts/blender/immersive_cast_slave_ancilla_alba.py"
Z = vec(0, 0, 1)
Y = vec(0, 1, 0)
X = vec(1, 0, 0)
PI = math.pi


def out_path(rel):
    if not STAGE_DIR:
        return rel
    os.makedirs(STAGE_DIR, exist_ok=True)
    return os.path.join(STAGE_DIR, os.path.basename(rel))


def M(token, srgb, metallic, roughness, use, **kw):
    d = dict(slot=token, srgb=srgb, metallic=metallic, roughness=roughness, use=use)
    d.update(kw)
    return d


def mats_for(cid, pal):
    P = "MAT-" + cid.upper() + "-"
    tex = dict(base_color_texture=IC + "ic_ivory_linen_1024.jpg")
    out = [
        M(P + "Skin", pal["skin"], 0, .58, "Face, neck, arms, hands, calves, feet", base_color_texture=IC + "ic_skin_hatch_1024.jpg"),
        M(P + "EyeWhite", "#E6DCCB", 0, .36, "Eye whites"),
        M(P + "Hair", pal["hair"], 0, .78, "Hair, brows"),
        M(P + "InkRecess", "#160F0D", 0, .9, "Eye sockets, nostrils, lips crease, iris"),
        M(P + "RagLinen", pal["linen"], 0, .92, "Coarse undyed linen wrap / overlay", **tex),
        M(P + "RagHessian", pal["hessian"], 0, .94, "Darker burlap hessian wrap / skirt", **tex),
        M(P + "RagWool", pal["wool"], 0, .96, "Muted wool rag, cord and trim", **tex),
        M(P + "RagPatch", pal["patch"], 0, .95, "Darned patches sewn on the rags"),
        M(P + "Thread", pal["thread"], 0, .86, "Mending stitches and thread"),
        M(P + "Leather", pal["leather"], 0, .72, "Waist tie lace and knot ends"),
        M(P + "Brass", pal["brass"], .85, .34, "Plain brass collar and cuffs"),
        M(P + "Iron", pal["iron"], .72, .46, "Plain iron anklet and fittings"),
    ]
    # t50 face v2: photo-donor skin/lips/iris on actual slots; no extra cloth or anatomy.
    full = K.apply_face_materials(out, iris={"ancilla_alba": "bluegrey", "ancilla_oliva": "brown", "ancilla_umbra": "brown", "ancilla_bronze": "green"}[cid])
    # t50: the v2 eyes use the dedicated Brow/Eyelash/Crease slots instead of InkRecess mascara;
    # drop the now-unused slot so finish() validates the palette.
    return [m for m in full if not m["slot"].endswith("-InkRecess")]


CFG = {
    "ancilla_alba": dict(
        label="Ancilla Alba - palace handmaiden in undyed linen rags", age=27, H=1.60, hu=7.55, sh=.345, hip=.330, leg=.51, bbox=1.616,
        arms=dict(L=(11, 19, 30, -12), R=(9, 19, 33, 10)),
        body=dict(muscle=.86, bust=.86, belly=.12, limb=.93, depth=.95, neck=1.02, hunch=.0, stance=.088),
        face=dict(w=.955, jaw=.97, chin=.98, brow=1.05, nose=1.04, nose_w=.92, bend=.0018, cheek=1.02, hollow=.84, lips=.98, eye=1.0, ears=.84, crease=.45),
        hair_style="coronet", skins=dict(skin="#C9A385", hair="#806545", linen="#C9B79A", hessian="#A38C69", wool="#8A7458", patch="#B39B78", thread="#EADFC6", leather="#5C4632", brass="#B08D4F", iron="#5A544C"),
        cuffs="Brass",
        wrap=dict(mat="RagLinen", bt=.078, bb=.082, tilt=.035, seed=.6, amp=.011, tris=1100, off=.0125, wr=.0019),
        band=dict(mat="RagHessian", nx=.50, nz=.866, zc=.016, width=.058, thick=.006, off=.0182),
        skirt=dict(mat="RagHessian", off=.0140, top=.047, hem=.235, amp=.016, seed=1.3, tris=1320, wr=.0026, tilt=0.0, flare=.035, ra=.180, rb=.230),
        overlay=dict(mat="RagLinen", off=.0190, top=.050, hem=.105, amp=.024, seed=3.4, tris=600, wr=.0022, tilt=.0, flare=.03),
        knot=False, patches=[(-.34, -.145, .052, .040, .12), (.42, -.105, .046, .036, -.18)],
        tris=dict(body=4420, head=2250, foot=370, hand=520, hair=780),
        silhouette="Willowy fair-skinned young woman with a honey-ash braided coronet and low bun at the nape; a pale undyed linen bandeau with a darker hessian band crossing it, a frayed linen hip overlay over a knee-grazing burlap rag skirt with two mended patches, tied with a twisted wool cord; bare arms and calves, plain brass collar and cuffs, iron anklet.",
    ),
    "ancilla_oliva": dict(
        label="Ancilla Oliva - olive-skinned handmaiden in a long asymmetric wrap", age=25, H=1.66, hu=7.40, sh=.365, hip=.380, leg=.495, bbox=1.671,
        arms=dict(L=(10, 24, 33, -12), R=(8, 24, 35, 10)),
        body=dict(muscle=.83, bust=.85, belly=.13, limb=.94, depth=.96, neck=1.02, hunch=.0, stance=.096),
        face=dict(w=1.0, jaw=1.03, chin=1.02, brow=1.10, nose=1.10, nose_w=1.06, bend=.0026, cheek=1.10, hollow=.78, lips=1.04, eye=1.01, ears=.94, crease=.5),
        hair_style="waves", skins=dict(skin="#BE8F6B", hair="#3A251B", linen="#B7A17E", hessian="#927A58", wool="#7B6349", patch="#9A8260", thread="#D9C8A4", leather="#4E3A2A", brass="#A8874E", iron="#544C42"),
        cuffs="Brass",
        wrap=dict(mat="RagLinen", bt=.094, bb=.092, tilt=-.03, seed=2.1, amp=.012, tris=1100, off=.0125, wr=.0019),
        band=dict(mat="RagWool", nx=-.60, nz=.80, zc=.020, width=.064, thick=.0062, off=.0184),
        skirt=dict(mat="RagHessian", off=.0140, top=.050, hem=.215, amp=.016, seed=2.7, tris=1340, wr=.0028, tilt=.02, flare=.035, lobe=.15, lobe_th=2.05, lobe_w=.62, ra=.182, rb=.248),
        overlay=dict(mat="RagLinen", off=.0190, top=.050, hem=.105, amp=.018, seed=4.4, tris=520, wr=.0018, tilt=.055, flare=.03),
        knot=False, patches=[(.62, -.130, .060, .052, .10), (-.52, -.155, .050, .040, -.14)],
        tris=dict(body=4600, head=2300, foot=380, hand=530, hair=900),
        silhouette="Olive-skinned, soft full-figured young woman with dark brown wavy hair falling in loose curls to the shoulders; a pale linen bust wrap crossed by a muted wool band, a short linen hip drape over a long ragged hessian skirt that hangs lower at the left back, tied with a wool cord; curled mend patches, plain brass collar and cuffs, iron anklet.",
    ),
    "ancilla_umbra": dict(
        label="Ancilla Umbra - athletic handmaiden in short ragged work rags", age=24, H=1.70, hu=7.55, sh=.405, hip=.345, leg=.515, bbox=1.720,
        arms=dict(L=(10, 21, 32, -12), R=(8, 21, 36, 10)),
        body=dict(muscle=1.06, bust=.82, belly=.08, limb=1.05, depth=.96, neck=1.07, hunch=.0, stance=.108),
        face=dict(w=.985, jaw=1.07, chin=1.05, brow=1.18, nose=1.08, nose_w=.98, bend=.0022, cheek=1.09, hollow=.9, lips=.94, eye=.99, ears=.9, crease=.58),
        hair_style="coils", skins=dict(skin="#85604A", hair="#211613", linen="#CDBEA2", hessian="#8E7A5E", wool="#655649", patch="#A7906C", thread="#E2D4B6", leather="#403126", brass="#8E7746", iron="#3F3C38"),
        cuffs="Iron",
        wrap=dict(mat="RagHessian", bt=.082, bb=.078, tilt=.05, seed=3.3, amp=.013, tris=1250, off=.0125, wr=.0019),
        band=dict(mat="RagLinen", nx=-.46, nz=.888, zc=.022, width=.058, thick=.006, off=.0182),
        skirt=dict(mat="RagWool", off=.0140, top=.048, hem=.185, amp=.017, seed=4.1, tris=1500, wr=.0026, tilt=.0, flare=.04, flaps=.095, ra=.180, rb=.236),
        overlay=None,
        knot=False, patches=[(-.28, -.130, .046, .038, .14), (.36, -.160, .042, .034, -.10)],
        tris=dict(body=4800, head=2250, foot=380, hand=540, hair=1050),
        silhouette="Tall, athletic umber-skinned young woman with close-cropped natural coils gathered in small knots over the crown; a dark hessian bust wrap crossed diagonally by a lighter linen band, and a short ragged wool work wrap that rises at the hips and hangs in torn flaps front and back to upper thigh, tied with a wool cord; mended patches, iron cuffs and anklet, brass collar.",
    ),
    "ancilla_bronze": dict(
        label="Ancilla Bronze - handmaiden in layered warm-toned rags", age=29, H=1.73, hu=7.50, sh=.385, hip=.390, leg=.505, bbox=1.754,
        arms=dict(L=(10, 24, 34, -12), R=(8, 24, 36, 10)),
        body=dict(muscle=.95, bust=.88, belly=.11, limb=.96, depth=.97, neck=1.04, hunch=.0, stance=.10),
        face=dict(w=1.0, jaw=.985, chin=.965, brow=1.07, nose=1.02, nose_w=.96, bend=.0016, cheek=1.08, hollow=.76, lips=1.05, eye=1.03, ears=.86, crease=.42),
        hair_style="chignon", skins=dict(skin="#A97750", hair="#2B1811", linen="#CDB593", hessian="#A58A64", wool="#8C6F5C", patch="#B39770", thread="#EADCB8", leather="#593F2C", brass="#B5904F", iron="#5B5044"),
        cuffs="Brass",
        wrap=dict(mat="RagLinen", bt=.088, bb=.092, tilt=.02, seed=4.6, amp=.012, tris=1100, off=.0125, wr=.0019),
        band=None,
        skirt=dict(mat="RagHessian", off=.0140, top=.050, hem=.300, amp=.016, seed=5.2, tris=1340, wr=.0028, tilt=.0, flare=.04, lobe=.045, lobe_th=PI, lobe_w=.9, ra=.184, rb=.246),
        overlay=dict(mat="RagWool", off=.0190, top=.050, hem=.135, amp=.019, seed=1.9, tris=620, wr=.0020, tilt=.06, flare=.035),
        knot=False, patches=[(.50, -.155, .050, .042, .12), (-.40, -.190, .046, .038, -.12)],
        tris=dict(body=4500, head=2300, foot=380, hand=530, hair=1070),
        silhouette="Warm bronze-skinned, curvy young woman with dark hair in a high chignon and a long wavy tail down her back; a cream linen bust wrap with a softly draped front and ragged edges, a shorter dusty-wool hip drape with a slanted hem over a long hessian skirt to the knees, wool cord, mended patches, brass torc collar and cuffs, iron anklet.",
    ),
}


CFG = {"ancilla_alba": CFG["ancilla_alba"]}  # t77: only the alba row is built by this script


def build_specs():
    specs = []
    for cid, g in CFG.items():
        specs.append(dict(
            id=cid, label=g["label"], gender="female", age="adult (%d)" % g["age"], builder=BUILDER,
            figure_height_m=g["H"], bbox_height_m=g["bbox"],
            proportions=dict(head_units=g["hu"], shoulder_width_m=g["sh"], hip_width_m=g["hip"], leg_length_ratio=g["leg"]),
            silhouette=g["silhouette"], archetypes=["ancilla", "handmaiden", "servant", "rag_covered"],
            materials=mats_for(cid, g["skins"]),
            outputs=dict(rigged=out_path("public/models/rigged/%s_rigged.glb" % cid), unrigged=out_path("public/models/%s.glb" % cid),
                         preview=out_path("docs/visuals/character_%s_preview.png" % cid)),
        ))
    return specs


def install_brief():
    data = dict(schema="lex-atlantis.immersive-cast.ancilla-rags-brief/1", texture_library=[], characters=build_specs())
    os.makedirs(TMP, exist_ok=True)
    tag = "stage" if STAGE_DIR else "final"
    path = os.path.join(TMP, "ancilla_rags_brief_%s.json" % tag)
    with open(path, "w") as f:
        json.dump(data, f, indent=1)
    K.BRIEF = path
    return path


# ------------------------------------------------------------------ helpers
def hairclip(c, front, side, nape):
    def clip(p):
        x, y, z = p.T
        yy = (y - c.at(0, 0, 0)[1]) / c.u
        zz = (z - c.chin) / c.u
        line = np.where(yy < 0, side + (front - side) * ss(-yy, .025, .066), side + (nape - side) * ss(yy, .02, .06))
        return (line - zz) * c.u
    return clip


def theta(p, yc):
    return np.arctan2(p[:, 0], -(p[:, 1] - yc))


def ragged(th, ph, amp):
    """Irregular torn-cloth contour (metres)."""
    r = (.55 * np.sin(3.0 * th + ph) + .36 * np.sin(5.0 * th + 1.9 * ph + .8) + .28 * np.sin(8.3 * th + .7 * ph + 2.1)
         + .17 * np.sin(13.7 * th + 1.3 * ph + .4))
    # sharpen the crests so the hems read as torn notches and loose threads rather than regular scallops
    return amp * (.78 * np.sign(r) * np.abs(r) ** .78 + .16 * np.sin(21.0 * th + 2.2 * ph))


def hair_style(c, cfg):
    g = cfg
    u = c.u
    at = c.at
    yc0 = float(at(0, 0, 0)[1])
    style = g["hair_style"]
    if style == "coronet":
        def wr(p):
            x, y, z = p.T
            th = np.arctan2(x, -(y - yc0))
            q = (z - c.chin) / u
            return .0016 * (np.sin(th * 15 + q * 7) + .5 * np.sin(th * 26 + 1.7 + q * 12))
        c.shell("hair", "head", .0115, hairclip(c, .215, .130, .072), at(-.118, -.150, -.04), at(.118, .155, .32), g["tris"]["hair"], "Hair", h=.0062, wrinkle=wr, bone="head")
        Cb = at(0, .016, .190)
        Rx, Ry, amp, turns = .090 * u, .106 * u, .0052 * u, 5
        for k in range(2):
            th = np.linspace(0, 2 * PI, 30, endpoint=False)
            ph = k * PI
            pts = Cb + np.stack([Rx * np.sin(th) + np.sin(th) * amp * np.cos(turns * th + ph),
                                 -Ry * np.cos(th) - np.cos(th) * amp * np.cos(turns * th + ph),
                                 amp * np.sin(turns * th + ph)], 1)
            c.tube("braid%d" % k, pts, .0066 * u, "Hair", "head", 4, closed=True, ref=Z)
        c.ball("bun", at(0, .094, .086), vec(.050, .040, .042) * u, "Hair", "head", 11, 6)
        for k in range(2):
            pts = [at(0, .100 + .030 * k, .086 + .044 * (k - .5)), at(0, .120 + .028 * k, .086 + .036 * (k - .5)), at(0, .132 + .022 * k, .086 + .020 * (k - .5))]
            c.tube("buncoil%d" % k, pts, [.011, .016, .010], "Hair", "head", 5, ref=Z)
    elif style == "waves":
        def wr(p):
            x, y, z = p.T
            th = np.arctan2(x, -(y - yc0))
            q = (z - c.chin) / u
            return .0022 * (np.sin(th * 11 + q * 16) + .55 * np.sin(th * 19 + 1.1 + q * 23))
        c.shell("hair", "head", .0142, hairclip(c, .205, .118, .058), at(-.120, -.152, -.04), at(.120, .160, .33), g["tris"]["hair"], "Hair", h=.0064, wrinkle=wr, bone="head")
        for sg in (1, -1):
            for j in range(2):
                t = np.linspace(0, 1, 8)
                lx = sg * (.084 + .020 * j + .030 * t + .010 * t * np.sin(4.2 * t + sg + j))
                ly = -.034 + .040 * j + .040 * t + .012 * np.sin(5 * t + 1 + j)
                lz = .152 - .020 * j - .260 * t
                pts = [at(lx[k], ly[k], lz[k]) for k in range(len(t))]
                rr = [.010, .014, .016, .016, .0145, .012, .008, .0035]
                c.tube("lock%d%d" % (sg, j), pts, [x * u for x in rr], "Hair", "head", 5, ref=Y)
    elif style == "coils":
        def wr(p):
            x, y, z = p.T
            th = np.arctan2(x, -(y - yc0))
            q = (z - c.chin) / u
            return .0024 * (np.sin(th * 17 + q * 12) + .55 * np.sin(th * 29 + 1.3 + q * 21))
        c.shell("hair", "head", .0100, hairclip(c, .226, .138, .092), at(-.118, -.150, -.03), at(.118, .155, .33), 660, "Hair", h=.0054, wrinkle=wr, bone="head")
        for i in range(8):
            a = 2 * PI * i / 8 + .3
            rr = .050 + .006 * math.sin(2 * a + .4)
            pos = at(rr * math.cos(a), .022 + rr * math.sin(a), .224 + .010 * math.sin(2 * a + .7))
            c.ball("coil%d" % i, pos, vec(.0265 + .003 * math.sin(3 * a), .0265, .0235) * u, "Hair", "head", 7, 4)
    elif style == "chignon":
        def wr(p):
            x, y, z = p.T
            th = np.arctan2(x, -(y - yc0))
            q = (z - c.chin) / u
            return .0015 * (np.sin(th * 13 + q * 8) + .5 * np.sin(th * 23 + 1.2 + q * 14))
        c.shell("hair", "head", .0128, hairclip(c, .210, .125, .064), at(-.120, -.152, -.04), at(.120, .160, .34), g["tris"]["hair"], "Hair", h=.0062, wrinkle=wr, bone="head")
        c.ball("chignon", at(0, .046, .243), vec(.058, .052, .047) * u, "Hair", "head", 12, 7)
        t = np.linspace(0, 1, 11)
        pts = [at(.016 * np.sin(6.0 * tt) + .010 * tt, .086 + .058 * tt + .016 * np.sin(4.6 * tt), .248 - .300 * tt) for tt in t]
        rr = [.020, .024, .023, .021, .019, .017, .015, .012, .0095, .0065, .003]
        c.tube("tail", pts, [x * u for x in rr], "Hair", "head", 6, flat=.78, ref=Y)
        for sg in (1, -1):
            pts = [at(sg * .085, -.045, .150), at(sg * .094, -.058, .105), at(sg * .088, -.062, .060), at(sg * .076, -.056, .020)]
            c.tube("wisp%d" % sg, pts, [.010, .012, .010, .004], "Hair", "head", 5, flat=.6, ref=Y)
    else:
        raise ValueError(style)


# ------------------------------------------------------------------ rags
def rags(c, cfg):
    g = cfg
    s, S, u = c.s, c.S, c.u
    hips, chest, waist, neck = S["hips"], S["chest"], S["waist"], S["neck"]
    yc = .012 * s
    wT = lambda V: c.weights(V, "torso")
    wL = lambda V: c.weights(V, "leg", split=.14)
    lowerf = lambda p: np.minimum(c.f_torso(p), np.minimum(c.f["legL"](p), c.f["legR"](p)))
    # Drawn skirt form: below the hip crest the cloth bridges both thighs on a soft cone, so the
    # garment hangs as a modest A-line skirt instead of clinging to each thigh like shorts.
    sk0 = g["skirt"]
    zcone_top = hips - .015 * s
    zcone_bot = hips - (sk0["hem"] + sk0.get("lobe", 0.0) + sk0.get("flaps", 0.0) + .045) * s
    conek = K.cone(vec(0, yc, zcone_top), vec(0, yc, zcone_bot), sk0.get("ra", .183) * s, sk0.get("rb", .244) * s)

    def skirtfield(p):
        return K.smin(lowerf(p), conek(p), .030 * s)

    # ---- bust wrap (opaque, fitted to the torso field incl. bust)
    w = g["wrap"]
    zt = chest + w["bt"] * s
    zb = chest - w["bb"] * s
    tilt, seed, amp = w["tilt"], w["seed"], w["amp"] * s

    def clipb(p):
        x, y, z = p.T
        th = theta(p, yc)
        top = zt + tilt * x + ragged(th, seed, amp)
        bot = zb + tilt * x + ragged(th, seed + 1.7, amp * .8)
        return np.maximum(bot - z, z - top)

    def wrb(p):
        x, y, z = p.T
        th = theta(p, yc)
        q = (z - chest) / s
        return w["wr"] * s * (np.sin(q * 46 + 2.3 * np.sin(3 * th + seed)) + .55 * np.sin(q * 73 + 5 * th + seed * 2) + .45 * np.sin(8 * th + q * 8 + seed))

    c.shell("bustwrap", "torso", w["off"], clipb, vec(-.27 * s, -.28 * s, zb - amp * 2 - .05 * s), vec(.27 * s, .26 * s, zt + amp * 2 + .05 * s), w["tris"], w["mat"], h=.0098, wrinkle=wrb, group="torso")

    b = g.get("band")
    if b:
        c.band("wrapband", "torso", (0, yc, chest + b["zc"] * s), unit(vec(b["nx"], 0, b["nz"])), b["width"] * s, b["thick"], b["mat"], off=b["off"], count=22, rows=3, bulge=.0025, ink=0, rmax=.5, group="torso")

    # ---- skirt / loincloth wrap
    sk = g["skirt"]
    ks = sk["tris"]

    def hemf(th, p, d):
        base = hips - d["hem"] * s
        h = base + ragged(th, d["seed"] + 3.1, d["amp"] * s) + d.get("tilt", 0.0) * p[:, 0]
        if d.get("lobe"):
            dd = np.angle(np.exp(1j * (th - d["lobe_th"])))
            h = h - d["lobe"] * s * np.exp(-(dd / d["lobe_w"]) ** 2)
        if d.get("flaps"):
            h = h - d["flaps"] * s * (np.abs(np.cos(th)) ** 1.25 - .40)
        return h

    def clip_skirt(d):
        topz = hips + d["top"] * s

        def clip(p):
            th = theta(p, yc)
            return np.maximum(hemf(th, p, d) - p[:, 2], p[:, 2] - topz)
        return clip

    def wr_skirt(d):
        def wr(p):
            x, y, z = p.T
            th = theta(p, yc)
            q = (hips - z) / s
            return d["wr"] * s * (np.sin(th * d.get("kf", 9) + q * 6 + d["seed"]) + .55 * np.sin(th * (d.get("kf", 9) * 1.9 + 1.7) + q * 11 + d["seed"] * 2) + .35 * np.sin(q * 23 + 3 * th + d["seed"]))
        return wr

    zmin = hips - (sk["hem"] + sk.get("lobe", 0) + sk.get("flaps", 0) + sk["amp"] * 1.4 + .03) * s
    c.shell("ragskirt", skirtfield, sk["off"], clip_skirt(sk), vec(-.31 * s, -.33 * s, zmin), vec(.31 * s, .36 * s, hips + (sk["top"] + .035) * s), ks, sk["mat"], h=.0105, wrinkle=wr_skirt(sk), group="leg", split=.14)

    ov = g.get("overlay")
    if ov:
        zmin2 = hips - (ov["hem"] + ov["amp"] * 1.4 + .03) * s
        c.shell("ragoverlay", skirtfield, ov["off"], clip_skirt(ov), vec(-.32 * s, -.34 * s, zmin2), vec(.32 * s, .37 * s, hips + (ov["top"] + .03) * s), ov["tris"], ov["mat"], h=.0100, wrinkle=wr_skirt(ov), group="leg", split=.14)

    # ---- twisted wool waist cord over the skirt top and leather tie knot
    ztop = hips + sk["top"] * s
    c.band("waistcord", "torso", (0, yc, ztop + .004 * s), Z, .024 * s, .0075, "RagWool", off=.0255, count=24, rows=2, bulge=.0028, flare=0, ink=0, rmax=.5, group="torso")
    pk = c.ray("torso", (0, yc, ztop + .004 * s), vec(0, -1, 0), .034)
    c.ball("waistknot", pk, vec(.015, .013, .015) * s, "Leather", wT, 8, 5)
    for sg in (1, -1):
        pts = []
        for tt in (0, .3, .6, 1.0):
            x = sg * (.008 * s + .016 * s * tt)
            z = pk[2] - .006 * s - .085 * s * tt
            pts.append(c.ray("torso", (x, yc, z), vec(0, -1, 0), .0275 + .002 * tt))
        c.tube("waistlace%d" % sg, pts, [.0058, .0052, .0046, .0034], "Leather", wT, 5, ref=Y)

    # ---- bronze: gathered knot with two hanging cloth ends at the bust front
    if g.get("knot"):
        zc = chest + .004 * s
        pk = c.ray("torso", (.020 * s, yc, zc), vec(0, -1, 0), .0195)
        c.ball("bustknot", pk, vec(.027, .020, .024) * s, "RagHessian", wT, 9, 6)
        for sg, ln, mat in ((1, .165, "RagHessian"), (-1, .125, "RagHessian")):
            pts, rr = [], [.013, .018, .019, .017, .014, .010, .006]
            for k, tt in enumerate(np.linspace(0, 1, 7)):
                x = sg * (.020 * s + (.022 * tt + .012 * tt * np.sin(3 * tt + sg)) * s)
                z = zc - (.016 + ln * tt) * s
                q = c.ray("torso", (x, yc, z), vec(0, -1, 0), .0205 + .003 * math.sin(3 * tt) ** 2)
                pts.append(q)
            c.tube("busttail%d" % sg, pts, [r * s for r in rr], mat, wT, 6, flat=.62, ref=Y)

    # ---- darned patches with visible mending stitches
    for ip, (thc, zrel, dang, dh, rot) in enumerate(g.get("patches", [])):
        nu, nv = 4, 4
        zc = hips + zrel * s
        ang0 = thc + rot
        P = np.zeros((nu, nv, 3))
        outer = sk["off"] + sk["wr"] * s * 1.65 + .0020
        for iu in range(nu):
            for iv in range(nv):
                a = ang0 + (iu / (nu - 1) - .5) * math.radians(dang) * (s / .96)
                z = zc + (iv / (nv - 1) - .5) * dh * (s / .96)
                d = unit(vec(math.sin(a), -math.cos(a), 0))
                P[iu, iv] = c.ray(skirtfield, vec(0, yc, z), d, outer + .0008 * math.sin(iu * 3.1 + iv * 2.3 + ip))
        nrm = vec(math.sin(ang0), -math.cos(ang0), 0)
        c.plate("patch%d" % ip, P, .0030, "RagPatch", normal=nrm, group="leg", split=.14)
        # stitches across the patch border, sitting on its outer face
        ext = lambda q: q + nrm * .0034
        for (edge, i0, i1, j) in (("top", 0, nu - 1, nv - 1), ("bot", 0, nu - 1, 0), ("left", 0, 0, nv - 1), ("right", nu - 1, 0, nv - 1)):
            n = nu if edge in ("top", "bot") else nv
            for k in range(n - 1):
                if edge in ("top", "bot"):
                    a = P[k, j]; bb = P[k + 1, j]; mid = (a + bb) / 2
                    outd = unit(P[k, j] - P[k, nv - 2 if j == nv - 1 else 1])
                else:
                    a = P[i0, k]; bb = P[i0, k + 1]; mid = (a + bb) / 2
                    outd = unit(P[i0, k] - P[1 if i0 == 0 else nu - 2, k])
                pts = [ext(mid + outd * .0075), ext(mid - outd * .0015), ext(mid - outd * .0075)]
                pts[1] = pts[1] + nrm * .0008
                c.tube("stitch%d_%s%d" % (ip, edge, k), pts, .0017, "Thread", wL, 4, ref=nrm)


def jewels(c, cfg):
    g = cfg
    s, S = c.s, c.S
    neck = S["neck"]
    zc = neck - .040 * s
    # Plain brass torc: a closed elliptical neck ring resting on the trapezius (measured neck section:
    # front/back ~.083s, shoulder slope at ~.107s at this height), slightly lower at the front, with two
    # rounded terminals flanking the centre bead. Rigid on the chest bone: it does not swing with the head.
    yc_t = .012 * s + .004 * s
    RCX, RCY, RT = .097 * s, .092 * s, .0082 * s
    ring = []
    for i in range(22):
        a = 2 * PI * i / 22
        ring.append(vec(RCX * np.sin(a), yc_t - RCY * np.cos(a), zc - .010 * s * np.cos(a) + .003 * s * np.sin(a) ** 2))
    c.tube("collar", ring, RT, "Brass", "chest", sides=6, closed=True)
    for k, a in enumerate((-.34, .34)):
        c.ball("collarterm%d" % k, vec(RCX * 1.04 * np.sin(a), yc_t - RCY * 1.04 * np.cos(a), zc - .010 * s * np.cos(a) - .002 * s), vec(.0135, .0105, .0125) * s, "Brass", "chest", 7, 5)
    c.ball("collargem", vec(0, yc_t - RCY - RT * .55, zc - .010 * s - .004 * s), vec(.0105, .0080, .0115) * s, "Brass", "chest", 8, 5)
    for sd in "LR":
        el, wr = S["el" + sd], S["wr" + sd]
        ax = unit(wr - el)
        o = wr - ax * .044 * s
        c.band("cuff" + sd, "arm" + sd, o, ax, .040 * s, .0065, g["cuffs"], off=.0125, count=14, rows=2, bulge=.0016, flare=.003, ink=0, rmax=.14, group="arm" + sd)
        c.ball("cuffstud" + sd, c.surface_ring("arm" + sd, o, ax, 14, (0, -1, 0), .14, .0205)[0][0], vec(.0052, .0042, .0052) * s, "Brass", "foreArm" + sd, 6, 4)
    kn, an = S["knL"], S["anL"]
    lax = unit(kn - an)
    o = an + lax * .058 * s
    c.band("ankletL", "legL", o, lax, .026 * s, .0065, "Iron", off=.0125, count=14, rows=2, bulge=.0014, flare=.001, ink=0, rmax=.14, bone="shinL")
    c.ball("ankletlink", c.surface_ring("legL", o, lax, 14, (1, 0, 0), .14, .0195)[0][0], vec(.0065, .0055, .0065) * s, "Iron", "shinL", 6, 4)



def drive_skirt_by_thighs(c, beta=.60, z0=.0, z1=.22, verbose=True):
    """Let the hanging rag skirt below the hip crest follow the thighs more decisively.

    Kit cloth weights keep a pelvis anchor near the x=0 meridian of a garment (damping factor
    1-.70*(1-ss|x|)). For a flared conical skirt the back-left/back-right panels therefore sit at
    ~50/50 pelvis/thigh and bend >2x on a stride. Below the hip crest we scale the torso-chain
    share down by (1-beta) and hand the freed weight to the leg bones in their existing ratio;
    the waistband and upper hip stay anchored. Only ragskirt/ragoverlay parts are touched."""
    s, S = c.s, c.S
    hips = S["hips"]
    legcols = [K.JI[k] for k in K.JOINTS if k.startswith(("thigh", "shin", "foot"))]
    torsocols = [j for j in range(19) if j not in legcols]
    for p in c.parts:
        if not (p.get("name", "").startswith("ragskirt") or p.get("name", "").startswith("ragoverlay")):
            continue
        V = p["V"]; W = np.array(p["W"], float)
        z = V[:, 2]
        f = 1 - beta * ss(hips - z, z0 * s, z1 * s)
        p_old = W[:, torsocols].sum(1); q_old = W[:, legcols].sum(1)
        p_new = p_old * f
        W2 = W.copy()
        W2[:, torsocols] *= (p_new / np.maximum(p_old, 1e-9))[:, None]
        W2[:, legcols] *= (((1 - p_new) / np.maximum(q_old, 1e-9)) * (q_old > 1e-9))[:, None]
        W2 = np.where(W2 < .004, 0., W2)
        W2 /= W2.sum(1, keepdims=True)
        if verbose:
            print("SKIRT", c.id, p["name"], "verts", len(V), "max torso share before %.2f after %.2f" % (p_old.max(), p_new.max()))
        p["W"] = W2

def build_ancilla(cid):
    g = CFG[cid]
    c = Cast(cid, arms=g["arms"], body=g["body"])
    # t50: donor cards already use final 0..1 UVs; register them before eyes/lips are authored.
    for _d in mats_for(cid, g["skins"]):
        if _d.get("base_color_texture"): c.tiles[_d["base_color_texture"]] = 1.0
    S, s, H = c.S, c.s, c.H
    t = g["tris"]
    c.body(t["body"], mat="Skin")
    for sd in "LR":
        c.foot(sd, t["foot"], mat="Skin", bare=True)
    for sd in "LR":
        c.hand(sd, unit(S["ht" + sd] - S["wr" + sd]), r=.0145 * s, tris=t["hand"], mat="Skin", reach=.070)
    c.head(t["head"], hair="Hair", white="EyeWhite", p=g["face"], features=False)
    # t77: eyes_jennifer / face_lips_v2 are local copies defined in this file
    eyes_jennifer(c)
    face_lips_v2(c, fullness=float(g["face"].get("lips", 1.0)), width=.98)
    hair_style(c, g)
    rags(c, g)
    drive_skirt_by_thighs(c, beta=float(os.environ.get("ANCILLA_BETA", ".60")))
    jewels(c, g)
    for p in c.parts:
        p["soft"] = True
    return c


BUILDERS = {cid: (lambda cid=cid: build_ancilla(cid)) for cid in CFG}

TONE = {"ancilla_alba": "alabaster-fair", "ancilla_oliva": "olive", "ancilla_umbra": "umber", "ancilla_bronze": "bronze"}

CAPTION = {
    "ancilla_alba": "Undyed linen + hessian rags  ·  top: face, stride, deep bend  ·  bottom: front, side, back",
    "ancilla_oliva": "Long asymmetric hessian wrap  ·  top: face, stride, deep bend  ·  bottom: front, side, back",
    "ancilla_umbra": "Short ragged wool work rags  ·  top: face, stride, deep bend  ·  bottom: front, side, back",
    "ancilla_bronze": "Layered linen, hessian + wool rags  ·  top: face, stride, deep bend  ·  bottom: front, side, back",
}

COSTUME = {
    "ancilla_alba": ["pale undyed linen bust wrap with torn top and bottom edges", "muted hessian band crossing the bust wrap", "short frayed linen hip overlay", "ragged hessian skirt hanging from the hips to above the knee", "two darned patches with visible mending stitches", "twisted wool waist cord with leather tie ends", "plain brass torc collar and brass wrist cuffs", "plain iron anklet"],
    "ancilla_oliva": ["pale linen bust wrap with torn edges", "muted wool band crossing the wrap", "short frayed linen hip drape", "long ragged hessian skirt with a longer asymmetric left-back hem", "two curled darned patches with visible mending stitches", "twisted wool waist cord with leather tie ends", "plain brass torc collar and brass wrist cuffs", "plain iron anklet"],
    "ancilla_umbra": ["dark hessian bust wrap with torn edges", "lighter linen band crossing the wrap diagonally", "short ragged wool work wrap rising at the hips and hanging in torn front and back flaps to upper thigh", "two darned patches with visible mending stitches", "twisted wool waist cord with leather tie ends", "plain brass torc collar", "plain iron wrist cuffs and iron anklet"],
    "ancilla_bronze": ["cream linen bust wrap with softly draped front and torn edges", "short dusty-wool hip drape with a slanted hem", "long ragged hessian skirt hanging to the knees", "two darned patches with visible mending stitches", "twisted wool waist cord with leather tie ends", "plain brass torc collar and brass wrist cuffs", "plain iron anklet"],
}

ANATOMY = ["sculpted adult face from the kit head: modelled eyes with ivory sclera and iris/pupil material, brows, nose, cheeks, lips and chin lines; painted lips and eye sockets",
           "no anatomical overlays: no areola, papilla, vulva or pubic geometry is modelled or painted; the opaque bust wrap covers the chest and the ragged skirt / loincloth covers the pelvis in every view",
           "bare skin only on face, neck, arms, hands, calves and feet"]

CAPTION_PY = r'''
import sys
from PIL import Image, ImageDraw, ImageFont
path, title, sub, strip = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.open(path).convert("RGB")
W, H = im.size
out = Image.new("RGB", (W, H + strip), (13, 11, 10))
out.paste(im, (0, 0))
d = ImageDraw.Draw(out)
d.rectangle([0, H, W, H + 3], fill=(190, 152, 86))
def font(sz, bold=True):
    for f in ("/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",):
        try:
            return ImageFont.truetype(f, sz)
        except Exception:
            pass
    try:
        return ImageFont.load_default(size=sz)
    except Exception:
        return ImageFont.load_default()
f1, f2 = font(38), font(23, False)
d.text((40, H + 17), title, font=f1, fill=(236, 225, 200))
d.text((40, H + 68), sub, font=f2, fill=(186, 174, 148))
tag = "IMMERSIVE CAST  ·  CHARACTER PREVIEW"
tw = d.textlength(tag, font=f2)
d.text((W - 40 - tw, H + 68), tag, font=f2, fill=(190, 152, 86))
out.save(path, "PNG")
'''

CAPTION_STRIP_PX = 112


def caption_text(cid):
    g = CFG[cid]
    name = "Ancilla " + cid.split("_", 1)[1].capitalize()
    return "%s  ·  ADULT WOMAN (%d)" % (name.upper(), g["age"]), CAPTION[cid]


def caption_preview(cid, path=None):
    """Append the adult age caption strip under the 6-tile sheet (system python3 + Pillow)."""
    path = path or out_path("docs/visuals/character_%s_preview.png" % cid)
    if not os.path.isabs(path):
        path = os.path.join(REPO, path)
    py = os.environ.get("ANCILLA_CAPTION_PY") or shutil.which("python3") or "/usr/bin/python3"
    title, sub = caption_text(cid)
    subprocess.run([py, "-c", CAPTION_PY, path, title, sub, str(CAPTION_STRIP_PX)], check=True)
    return path


# =====================================================================
# face-v2 helpers copied VERBATIM from scripts/blender/immersive_cast_slave.py (t50 frozen kit face)
# REG, M_TILE, _fix_outward, add_patch, _vray, _seam_fit, _seam_region, paint_box_seamless,
# _polar_cap, _globe_y, eyes_jennifer, lips. They use the kit's vec/unit/ss and numpy only.
# =====================================================================
REG = {
    "general_skin": (0.0, 0.0, 0.5, 0.25), "cheek_nose": (0.5, 0.0, 1.0, 0.25),
    "underjaw_neck": (0.0, 0.25, 0.25, 0.5), "wrist_forearm": (0.25, 0.25, 0.5, 0.5),
    "shoulders": (0.5, 0.25, 1.0, 0.5), "joints_elbow_knee": (0.0, 0.5, 0.25, 0.75),
    "lower_abdomen": (0.25, 0.5, 0.5, 0.75), "hip_stretch": (0.5, 0.5, 0.75, 0.75),
    "navel": (0.75, 0.5, 1.0, 0.75), "areola_nipple": (0.0, 0.75, 0.25, 1.0),
    "vulva_labia": (0.25, 0.75, 0.5, 1.0), "lips": (0.5, 0.75, 0.75, 1.0),
}

M_TILE = 0.30

def _fix_outward(c, idx, outward):
    """add() may flip a patch by its signed volume; enforce the anatomical outward side."""
    p = c.parts[idx]
    V, T, UV = p["V"], p["T"], p["UV"]
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    cen = V[T].mean(1)
    if callable(outward):
        des = outward(cen)
    else:
        des = np.broadcast_to(np.asarray(outward, float), n.shape)
    bad = np.einsum("ij,ij->i", n, des) < 0
    if bad.any():
        T = T.copy(); UV = UV.copy()
        T[bad] = T[bad][:, ::-1]; UV[bad] = UV[bad][:, ::-1]
        p["T"] = T; p["UV"] = UV
    return p

def add_patch(c, name, V, tris, UV, mat, bone="auto", outward=(0, -1, 0)):
    idx = len(c.parts)
    polys = [tuple(int(i) for i in t) for t in tris]
    c.add(name, V, polys, mat, bone=bone, uv=[[(float(p[0]), float(p[1])) for p in u] for u in UV])
    return _fix_outward(c, idx, outward)

def _vray(field, O, D, tmax, it=26):
    """Vectorised inside-to-outside ray march (bisection); O starts inside, exit at tmax."""
    O = np.asarray(O, float); D = np.broadcast_to(np.asarray(D, float), O.shape)
    lo = np.zeros(len(O)); hi = np.full(len(O), float(tmax))
    for _ in range(it):
        mid = (lo + hi) * .5
        g = field(O + D * mid[:, None])
        ins = g < 0          # kit fields are negative inside, positive outside
        lo = np.where(ins, mid, lo); hi = np.where(ins, hi, mid)
    return O + D * hi[:, None]

def lips(c, fullness=1.0, width=1.0):
    """Cupid's-bow upper lip, fuller lower lip, closed commissures, laid on the carved mouth."""
    at, u = c.at, c.u
    s = c.s
    o = at(0, -.02, .06); zc = .0542
    def hfun(x, dz):
        ax = np.abs(x)
        zu = .0040 * (1 - .20 * (x / .012) ** 2) * (1 - .32 * np.exp(-(x / .0036) ** 2)) + .0010 * np.exp(-((ax - .0075) / .0045) ** 2)
        zl = -.0044 * (1 - .26 * (x / .022) ** 2)
        bow = 1 - .42 * np.exp(-(x / .0032) ** 2) + .10 * np.exp(-((ax - .007) / .0045) ** 2)
        hu = .0028 * bow * np.exp(-((dz - zu) / .0021) ** 2)
        hl = .0037 * (1 - .22 * (x / .024) ** 2) * np.exp(-((dz - zl) / .0027) ** 2)
        envx = 1 - ss(ax, .014, .0265)
        envz = (1 - ss(dz, .0095, .0145)) * (1 - ss(-dz, .0095, .0145))
        groove = .00125 * np.exp(-(dz / .00095) ** 2) * (1 - ss(ax, .012, .019))
        return ((hu + hl) * envx * envz - groove * envx * envz) * fullness
    def bury(x, dz):
        return .0011 * (1 - (1 - ss(np.abs(x), .019, .027)) * (1 - ss(dz, .009, .0145)) * (1 - ss(-dz, .009, .0145)))
    nx, nz = 21, 13
    xs = .0275 * width * np.sign(np.linspace(-1, 1, nx)) * np.abs(np.linspace(-1, 1, nx)) ** 1.25
    dzs = .0148 * np.linspace(-1, 1, nz)
    Xg, Dg = np.meshgrid(xs, dzs, indexing="ij")
    xf, df = Xg.reshape(-1), Dg.reshape(-1)
    Tg = np.stack([xf * u, np.full(xf.shape, (-.15 + c.b.get("hunch", 0.0) * -.03) * u), c.chin + (zc + df) * u], -1)
    Dr = Tg - o; Lr = np.linalg.norm(Dr, axis=1); Dr = Dr / Lr[:, None]
    Ps = _vray(c.f_head, np.broadcast_to(o, Tg.shape), Dr, float(Lr.max()) + .01)
    hh = hfun(xf, df) - bury(xf, df) * u
    V = np.stack([Ps[:, 0], Ps[:, 1] - hh * u, Ps[:, 2]], -1); tris = []
    def vid(i, k): return i * nz + k
    for i in range(nx - 1):
        for k in range(nz - 1):
            a, b, c2, d = vid(i, k), vid(i + 1, k), vid(i + 1, k + 1), vid(i, k + 1)
            tris += [(a, b, c2), (a, c2, d)]
    tris = np.array(tris)
    a = np.repeat(((xs + .028) / .056)[:, None], nz, 1).reshape(-1)
    b = np.repeat(((dzs + .015) / .030)[None, :], nx, 0).reshape(-1)
    UV = np.stack([a, b], -1)   # t49 donor card: mouth corners span the full crop
    return add_patch(c, "lips", V, tris, UV[tris], "Lips", bone="head", outward=(0, -1, 0))

def _seam_fit(vals, T):
    """vals (nv,3) continuous tile coordinates -> (nf,3) corners wrapped to one repeat without per-triangle tearing."""
    low = vals[T] - np.floor(vals[T])
    cross = (low.max(1) - low.min(1)) > .5
    return np.clip(low + np.where(cross[:, None] & (low < .5), 1.0, 0.0), 0.0, 1.0)

def _seam_region(a, b, region):
    u0, v0, u1, v1 = REG[region]
    UV = np.zeros(a.shape + (2,)); UV[..., 0] = u0 + a * (u1 - u0); UV[..., 1] = 1 - (v0 + b * (v1 - v0))
    return UV

def paint_box_seamless(c, names, period=M_TILE):
    for nm in names:
        p = next((q for q in c.parts if q["name"] == nm), None)
        if p is None: continue
        V, T = p["V"], p["T"]; nf = len(T)
        n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ax = np.argmax(np.abs(n), 1)
        U = np.zeros((nf, 3, 2))
        for k, (i, j) in enumerate(((1, 2), (0, 2), (0, 1))):
            sel = ax == k
            if not sel.any(): continue
            Ts = T[sel]; ca = _seam_fit(V[:, i] / period + .13, Ts); cb = _seam_fit(V[:, j] / period + .21, Ts)
            U[sel] = _seam_region(ca, cb, "general_skin")
        p["UV"] = U

def _polar_cap(c, name, center, rx, ry, rz, rad, mat, nseg=20, nr=4, proud=0.0, uv_radius=None, outward=(0, -1, 0)):
    """Smooth polar dome on a tri-axial eyeball; optional UV radial map into the iris donor."""
    xc, yc, zc = center
    def surf(dx, dz, extra=0.0):
        q = max(0.030, 1.0 - (dx / rx) ** 2 - (dz / rz) ** 2)
        return yc - ry * math.sqrt(q) - extra
    V = [vec(xc, surf(0, 0, proud), zc)]
    uvs = [(.5, .5)] if uv_radius is not None else [(0.0, 0.0)]
    for k in range(1, nr + 1):
        rho = k / nr
        for j in range(nseg):
            th = 2 * math.pi * j / nseg
            dx = rad * rho * math.cos(th); dz = rad * rho * math.sin(th)
            V.append(vec(xc + dx, surf(dx, dz, proud * (1 - .35 * rho * rho)), zc + dz))
            if uv_radius is not None:
                uvs.append((.5 + math.cos(th) * uv_radius * rho, .5 + math.sin(th) * uv_radius * rho))
            else:
                uvs.append((0.0, 0.0))
    tris = []
    for j in range(nseg):
        a = 1 + j; b = 1 + (j + 1) % nseg
        tris.append((0, a, b))
    for k in range(nr - 1):
        o0 = 1 + k * nseg; o1 = 1 + (k + 1) * nseg
        for j in range(nseg):
            jn = (j + 1) % nseg
            tris.append((o0 + j, o1 + j, o1 + jn)); tris.append((o0 + j, o1 + jn, o0 + jn))
    tris = np.array(tris, int)
    UV = [(uvs[i], uvs[j], uvs[k]) for i, j, k in tris]
    add_patch(c, name, np.array(V), tris, UV, mat, bone="head", outward=outward)
    return surf, np.array(V)

def _globe_y(dx, dz, rx, rz, ry, yc):
    return yc - ry * math.sqrt(max(.035, 1.0 - (dx / rx) ** 2 - (dz / rz) ** 2))

def eyes_jennifer(c):
    """Modelled sclera, blue-grey iris discs, glossy corneal domes, sculpted lids, lashes and brows."""
    at, u = c.at, c.u; q_eye = float(c.q.get("eye", 1.0)) if hasattr(c, "q") else 1.02
    lid_names = []
    for sx in (1, -1):
        x0, y0, z0 = sx * .031, -.0705, .1128
        rx, ry, rz = .0162 * u * q_eye, .0120 * u * q_eye, .0104 * u * q_eye
        cen = vec(at(x0, y0, z0))
        c.ball("eye%d_white" % sx, cen, vec(rx, ry, rz), "EyeWhite", "head", 14, 8)
        rad_iris = .00625 * u * q_eye
        _polar_cap(c, "eye%d_iris" % sx, cen, rx, ry, rz, rad_iris, "Iris", nseg=18, nr=4, proud=.00016 * u, uv_radius=.356)
        _polar_cap(c, "eye%d_cornea" % sx, cen, rx, ry, rz, rad_iris * 1.06, "Cornea", nseg=14, nr=3, proud=.00034 * u)
        # margins of the palpebral fissure (t=0 inner canthus, t=1 outer canthus)
        def x_of(t):
            return x0 + sx * (-.0134 + .0286 * t) * u
        def corner(t):
            return z0 + ((-.0018 * (1 - t) + .0008 * t)) * u
        def zU(t):
            return corner(t) + (math.sin(math.pi * t) ** .86) * .0059 * u * q_eye
        def zL(t):
            return corner(t) - (math.sin(math.pi * t) ** .92) * .0039 * u * q_eye
        def zF(t):
            return corner(t) + (math.sin(math.pi * t) ** .74) * .0132 * u * q_eye
        def zB(t):
            return corner(t) - (math.sin(math.pi * t) ** .88) * .0078 * u * q_eye
        def on_globe(xl, zl, extra=0.0):
            return _globe_y(xl - x0, zl - z0, rx, rz, ry, y0) - extra
        # upper lid skin shelf: from margin up to the crease fold on a slightly larger lid globe
        rxl, rzl, ryl = .0184 * u, .0138 * u, .0132 * u
        nxu, nwu = 13, 4
        ts = np.linspace(.015, .985, nxu)
        P = []
        for w in np.linspace(0, 1, nwu):
            row = []
            for t in ts:
                xl = x_of(t); zl = (1 - w) * zU(t) + w * zF(t)
                yy = _globe_y(xl - x0, zl - z0, rxl, rzl, ryl, y0) - u * .0009 * (1 - w) ** 2 * (math.sin(math.pi * t) ** .5)
                row.append(at(xl, yy, zl))
            P.append(row)
        P = np.array(P)
        # grid indexes [nu=w rows, nv=t cols]
        uvgrid = (.5 * (.08 + .055 * np.arange(nwu)), 1 - .25 * (.06 + .018 * np.arange(nxu)))
        idx = len(c.parts)
        c.grid("eye%d_upperlid" % sx, P, "Lid", closed_u=False, closed_v=False, bone="head", uv=uvgrid)
        _fix_outward(c, idx, (0, -1, .2))
        lid_names.append("eye%d_upperlid" % sx)
        nxv, nwv = 11, 3
        tsv = np.linspace(.03, .97, nxv); Pv = []
        for w in np.linspace(0, 1, nwv):
            row = []
            for t in tsv:
                xl = x_of(t); zl = (1 - w) * zL(t) + w * zB(t)
                yy = _globe_y(xl - x0, zl - z0, rxl, rzl, ryl, y0) - u * .00065 * (1 - w) ** 2 * (math.sin(math.pi * t) ** .5)
                row.append(at(xl, yy, zl))
            Pv.append(row)
        idx = len(c.parts)
        c.grid("eye%d_lowerlid" % sx, np.array(Pv), "Lid", bone="head", uv=(.5 * (.08 + .06 * np.arange(nwv)), 1 - .25 * (.06 + .022 * np.arange(nxv))))
        _fix_outward(c, idx, (0, -1, .2)); lid_names.append("eye%d_lowerlid" % sx)
        # upper skin margin roll (hides the sclera/iris cut edge)
        nt = 13
        pts = []; rad = []
        for i, t in enumerate(np.linspace(.015, .985, nt)):
            xl = x_of(t); zl = zU(t) - .00035 * u * math.sin(math.pi * t)
            pts.append(at(xl, on_globe(xl, zl) - .00015 * u, zl))
            rad.append(u * (.00055 + .00052 * math.sin(math.pi * t) ** .6))
        c.tube("eye%d_lidrolU" % sx, pts, np.array(rad), "Lid", "head", sides=4); lid_names.append("eye%d_lidrolU" % sx)
        pts = []; rad = []
        for i, t in enumerate(np.linspace(.03, .97, 11)):
            xl = x_of(t); zl = zL(t) + .0003 * u * math.sin(math.pi * t)
            pts.append(at(xl, on_globe(xl, zl) - .00010 * u, zl))
            rad.append(u * (.00042 + .00040 * math.sin(math.pi * t) ** .6))
        c.tube("eye%d_lidrolL" % sx, pts, np.array(rad), "Lid", "head", sides=4); lid_names.append("eye%d_lidrolL" % sx)
        # upper lash line and upper crease
        pts = []
        for t in np.linspace(.07, .955, 11):
            xl = x_of(t); zl = zU(t) - .00025 * u * math.sin(math.pi * t)
            pts.append(at(xl, on_globe(xl, zl) - .00042 * u, zl))
        c.tube("eye%d_lashlineU" % sx, pts, u * (.00035 + .00038 * np.sin(np.linspace(.12, .94, 11) * np.pi) ** .8), "Eyelash", "head", sides=4)
        pts = []
        for t in np.linspace(.11, .92, 11):
            xl = x_of(t); zl = (1 - .96) * zU(t) + .96 * zF(t)
            yy = _globe_y(xl - x0, zl - z0, rxl, rzl, ryl, y0) - u * .00025
            pts.append(at(xl, yy, zl))
        c.tube("eye%d_crease" % sx, pts, u * (.00025 + .00032 * np.sin(np.linspace(.1, .95, 11) * np.pi) ** .7), "Crease", "head", sides=4)
        # upper lashes: individual curved tapered hairs, longest toward the outer third
        nl = 9
        for i in range(nl):
            t = .11 + .83 * i / (nl - 1)
            xl = x_of(t); zl = zU(t) - .00025 * u
            dxl = xl - x0; dzl = zl - z0
            yl = on_globe(xl, zl)
            root = at(xl, yl - .00045 * u, zl)
            e_r = unit(vec(dxl / rx, -1.0, dzl / rz))
            e_up = vec(0, 0, 1); e_lat = vec(sx, 0, 0)
            ln = u * (.0027 + .0030 * (math.sin(math.pi * t) ** .7) * (.82 + .30 * t))
            pts = []
            for ss_ in (0, .32, .66, 1.0):
                pts.append(root + u * (e_r * ln / u * (ss_ * (1 - .22 * ss_)) + e_up * (ln / u) * (.22 * ss_ + .52 * ss_ * ss_ + .05 * ss_) + e_lat * (ln / u) * (.10 + .34 * t) * ss_ * ss_))
            c.tube("eye%d_lashU%02d" % (sx, i), pts, u * np.array([.00048, .00037, .00023, .00005]) * (.85 + .22 * t), "Eyelash", "head", sides=3)
        # lower lashes: fewer, shorter, gently downward
        for i, t in enumerate((.26, .43, .60, .76, .90)):
            xl = x_of(t); zl = zL(t) + .00022 * u
            root = at(xl, on_globe(xl, zl) - .00033 * u, zl)
            e_r = unit(vec((xl - x0) / rx, -1.0, (zl - z0) / rz)); e_down = vec(0, 0, -1); e_lat = vec(sx, 0, 0)
            ln = u * (.00155 + .00075 * math.sin(math.pi * t) ** .8)
            pts = [root + u * (e_r * ln / u * s_ + e_down * (ln / u) * (.45 * s_ * s_ + .08 * s_) + e_lat * (ln / u) * .18 * s_ * s_) for s_ in (0, .45, .85, 1.0)]
            c.tube("eye%d_lashL%02d" % (sx, i), pts, u * np.array([.00030, .00024, .00014, .00004]), "Eyelash", "head", sides=3)
        # shaped eyebrow: arched tapered ridge sitting on the forehead surface
        nb = 10; pts = []; rad = []
        for i, t in enumerate(np.linspace(0, 1, nb)):
            xl = sx * (.0102 + .0440 * t)
            zl = .1332 + .0086 * math.sin(math.pi * (t ** .84)) - .0011 * t
            # start and end inside the dermis, body proud of the brow ridge
            depth = .00028 + .00038 * math.sin(math.pi * t) ** .5
            rr = c.ray("head", vec(xl * u, -.020 * u, c.chin + zl * u), vec(0, -1, 0), depth)
            pts.append(rr)
            rad.append(u * (.00055 + .00095 * math.sin(math.pi * (t ** .72)) ** .8) * (1 - .12 * t))
        c.tube("eye%d_brow" % sx, pts, np.array(rad), "Brow", "head", sides=5)
    paint_box_seamless(c, lid_names, period=.14)
    print("  .. eyes/brows/lids added", flush=True)

# =====================================================================
# t77 - single-model ancilla_alba: one GLB, TWO meshes, ONE skin
#   BODY_ancilla_alba  full face-v2 body + brass/iron fittings + hair
#   RAG_ancilla_alba   every garment piece: ragskirt, bustwrap, ragoverlay,
#                      wrapband, waistcord, waistknot, waistlace*, patch*,
#                      stitch* (RagLinen/RagHessian/RagWool/RagPatch/Thread/Leather)
# Both objects are parented to the same 19-bone RIG_ancilla_alba armature,
# carry the same 19 vertex groups and share the one glTF skin, renamed "Skin".
# The runtime hides meshes whose name starts with "RAG" on Mob Rip; because the
# waist tie (Leather) and mending stitches (Thread) travel with RAG, hiding it
# leaves no floating garment hardware on the body.
# =====================================================================
import struct

CID = "ancilla_alba"
BODY_NAME = "BODY_" + CID
RAG_NAME = "RAG_" + CID
RAG_GARMENT_SUFFIXES = ("RagLinen", "RagHessian", "RagWool", "RagPatch", "Thread", "Leather")
RAG_CORE_PARTS = ("ragskirt", "bustwrap", "ragoverlay", "wrapband")
SKIN_NAME = "Skin"
BARE_DELIVERABLES = (
    "public/models/rigged/ancilla_alba_bare_rigged.glb",
    "public/models/ancilla_alba_bare.glb",
    "docs/visuals/character_ancilla_alba_bare_preview.png",
)
face_lips_v2 = lips          # local copied helper; signature lips(c, fullness=1.0, width=1.0)


def _is_rag_slot(slot):
    return slot.split("-")[-1] in RAG_GARMENT_SUFFIXES


def _make_mesh(name, parts, c):
    """One Blender mesh from a group of Cast parts (subset of c.slots, in c.slots order)."""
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
        me.materials.append(K.material(slotdef[m]))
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
    """Rename the single glTF skin to <name> without touching geometry/weights, atomically."""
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
    """finish_merged(self) equivalent of kit.Cast.finish for the two-mesh BODY + RAG export."""
    spec = c.spec
    for p in c.parts:
        if p["volume"] <= 0 or not len(p["T"]):
            raise RuntimeError("empty part " + p["name"])
    missing = [m for m in c.slots if not any(p["slot"] == m for p in c.parts)]
    if missing:
        raise RuntimeError("unused material slots %s" % missing)
    body_parts = [p for p in c.parts if not _is_rag_slot(p["slot"])]
    rag_parts = [p for p in c.parts if _is_rag_slot(p["slot"])]
    rn = {p["name"] for p in rag_parts}
    for nm in RAG_CORE_PARTS:
        if nm not in rn:
            raise RuntimeError("expected rag part missing from RAG mesh: " + nm)
    if any(p["name"] in rn for p in body_parts) or not body_parts or not rag_parts:
        raise RuntimeError("bad BODY/RAG partition")
    scene = bpy.context.scene
    # identical per-finish normal cap heuristic as the frozen kit (computed before any material is made)
    nf = {f.replace("_1024", "_normal_512") for f in (c.slotdef[m].get("base_color_texture") for m in c.slots) if f}
    face_budget = any(d.get("pbr") in ("face_skin", "face_lips", "face_iris") for d in (c.slotdef[m] for m in c.slots))
    K.NORMAL_CAP[0] = min(43500 if face_budget else 62000, 184000 // max(1, sum(os.path.exists(os.path.join(ROOT, f)) for f in nf)))

    B = _make_mesh(BODY_NAME, body_parts, c)
    R = _make_mesh(RAG_NAME, rag_parts, c)
    src, out = os.path.join(ROOT, spec["outputs"]["unrigged"]), os.path.join(ROOT, spec["outputs"]["rigged"])
    os.makedirs(os.path.dirname(src), exist_ok=True)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    opts = dict(export_format="GLB", use_selection=True, export_apply=False, export_animations=False,
                export_cameras=False, export_lights=False, export_image_format="AUTO", export_yup=True)
    K.select(B["ob"], R["ob"])
    bpy.ops.export_scene.gltf(filepath=src, export_skins=False, **opts)

    ad = bpy.data.armatures.new("RIG_" + c.id)
    arm = bpy.data.objects.new("RIG_" + c.id, ad)
    scene.collection.objects.link(arm)
    K.select(arm)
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
        for j, n in enumerate(K.JOINTS):
            g = ob.vertex_groups.new(name=n)
            for i in np.nonzero(W[:, j])[0]:
                g.add([int(i)], float(W[i, j]), "REPLACE")
        ob.parent = arm
        ob.modifiers.new("Armature", "ARMATURE").object = arm
    K.select(arm, B["ob"], R["ob"])
    bpy.ops.export_scene.gltf(filepath=out, export_skins=True, export_def_bones=False, export_rest_position_armature=True,
                              export_influence_nb=4, **opts)
    _patch_skin_name(out, SKIN_NAME)

    rep = audit_merged(c)
    W = np.concatenate([p["W"] for p in c.parts])
    multi = (W > 0).sum(1)
    rep["weights"].update(source_vertices=int(len(W)), blended_vertices=int((multi > 1).sum()))
    rep["parts"] = {p["name"]: len(p["T"]) for p in c.parts}
    rep["mesh_split"] = {}
    for G in (B, R):
        gw = G["W"]; gm = (gw > 0).sum(1)
        rep["mesh_split"][G["name"]] = dict(
            triangles=int(len(G["T"])), vertices=int(len(G["V"])), primitives=int(rep["rigged"]["mesh_primitives"][G["name"]]),
            materials=list(G["slots"]), materialSuffixes=[m.split("-")[-1] for m in G["slots"]],
            parts={p["name"]: len(p["T"]) for p in G["parts"]},
            weights=dict(max_influences=int(gm.max()), unweighted=int((gw.sum(1) < .5).sum()), blended_vertices=int((gm > 1).sum())),
        )
    # per-slot UV scale, identical formula to kit.finish
    V = np.concatenate([p["V"] for p in c.parts]); T = np.concatenate([p["T"] + o for p, o in zip(c.parts, np.cumsum([0] + [len(p["V"]) for p in c.parts]))])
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


def audit_merged(c):
    """Merged-GLB acceptance audit: same contract as kit.audit, aggregated over the two meshes, plus skin/partition checks."""
    spec = c.spec
    out = {}
    for kind in ("rigged", "unrigged"):
        rel = spec["outputs"][kind]
        d, j, blob = K.read_glb(os.path.join(ROOT, rel))
        meshes = j.get("meshes", [])
        pr = [p for m in meshes for p in m["primitives"]]
        P = [K.accessor(j, blob, p["attributes"]["POSITION"]) for p in pr]
        N = [K.accessor(j, blob, p["attributes"]["NORMAL"]) for p in pr]
        I = [K.accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int) for p in pr]
        allp = np.concatenate(P)
        area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
        face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
        mesh_names = [m.get("name") for m in meshes]
        mesh_prims = {m.get("name"): len(m["primitives"]) for m in meshes}
        per_mesh_tris = {m.get("name"): int(sum(len(K.accessor(j, blob, p["indices"])) // 3 for p in m["primitives"])) for m in meshes}
        mesh_nodes = [dict(name=n.get("name"), mesh=j["meshes"][n["mesh"]].get("name"), skin=n.get("skin"), skin_name=(j["skins"][n["skin"]].get("name") if "skin" in n and j.get("skins") else None)) for n in j.get("nodes", []) if "mesh" in n]
        out[kind] = dict(path=rel, bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                         triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)), primitives=len(pr), meshes=len(meshes),
                         mesh_names=mesh_names, mesh_primitives=mesh_prims, mesh_triangles=per_mesh_tris, mesh_nodes=mesh_nodes,
                         skins=len(j.get("skins", [])), skin_names=[s.get("name") for s in j.get("skins", [])],
                         animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                         lights="KHR_lights_punctual" in j.get("extensionsUsed", []),
                         bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                         materials=[j["materials"][p["material"]]["name"] for p in pr],
                         images=[dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])],
                         degenerate_triangles=int((area < 1e-10).sum()), bad_normals=int(sum((np.abs(np.linalg.norm(n, axis=1) - 1) > .01).sum() for n in N)),
                         normals_against_face=int((face < 0).sum()), unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                         uv_primitives=sum("TEXCOORD_0" in p["attributes"] for p in pr))
        if kind == "rigged":
            sk = j.get("skins", [])
            js = [j["nodes"][n]["name"] for n in sk[0]["joints"]] if sk else []
            w = np.concatenate([K.accessor(j, blob, p["attributes"]["WEIGHTS_0"]) for p in pr]).astype(float)
            if w.max() > 1.5:
                w /= 255 if w.max() <= 255 else 65535
            out["joints"] = js
            out["rigged"]["joints"] = js
            out["rigged"]["jointCount"] = len(js)
            out["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                  worst_sum_error=float(np.abs(w.sum(1) - 1).max()), second_set=any("WEIGHTS_1" in p["attributes"] for p in pr))
    r, u = out["rigged"], out["unrigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    suffix = lambda nm: nm.split("-")[-1]
    r_suf = [suffix(m) for m in r["materials"]]
    rag_mat = sorted({suffix(m) for m in r["materials"] if suffix(m) in RAG_GARMENT_SUFFIXES})
    body_mat = sorted({suffix(m) for m in r["materials"] if suffix(m) not in RAG_GARMENT_SUFFIXES})
    # which exported primitives belong to which mesh (materials partition)
    out["material_split"] = dict(rag_materials=rag_mat, body_materials=body_mat,
                                 rag_primitives=r["mesh_primitives"].get(RAG_NAME), body_primitives=r["mesh_primitives"].get(BODY_NAME))
    expected = sorted(m["slot"] for m in spec["materials"])
    checks = {
        "2 meshes and 1 skin": r["meshes"] == 2 and r["skins"] == 1,
        "mesh names BODY_/RAG_": sorted(r["mesh_names"]) == sorted([BODY_NAME, RAG_NAME]),
        "one skin named Skin": r["skin_names"] == [SKIN_NAME],
        "both meshes skinned to the same armature skin": len(r["mesh_nodes"]) == 2 and all(n["skin"] == 0 and n["skin_name"] == SKIN_NAME for n in r["mesh_nodes"]) and {n["mesh"] for n in r["mesh_nodes"]} == {BODY_NAME, RAG_NAME},
        "19 joints": sorted(out["joints"]) == sorted(K.JOINTS),
        "at least 11 primitives": r["primitives"] >= 11,
        "every slot exported once": sorted(r["materials"]) == expected,
        "rag garment materials only on RAG mesh": all(s in RAG_GARMENT_SUFFIXES for s in rag_mat) and len(rag_mat) >= 4 and set(["RagLinen", "RagHessian", "RagWool", "RagPatch"]) <= set(rag_mat) and set(body_mat).isdisjoint(set(RAG_GARMENT_SUFFIXES)),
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
    # the frozen frozen-template kit.audit() only reads j["meshes"][0] and asserts one mesh: record what it says for transparency
    try:
        raw = K.audit(c.id)
        out["legacy_kit_audit_template"] = dict(note="frozen kit.audit() asserts single-mesh '1 mesh and 1 skin' and reads only meshes[0]; t77 uses the merged-aware audit above", failures=raw["failures"], triangles_seen=raw["rigged"]["triangles"], primitives_seen=raw["rigged"]["primitives"], meshes_seen=raw["rigged"]["meshes"])
    except Exception as e:
        out["legacy_kit_audit_template"] = dict(note="frozen kit.audit() not applicable to a two-mesh GLB", error=str(e))
    return out


def deform_report_merged(cid):
    """Same poses / stretch metric / 6 mm rest-length filter as kit.deform_report, aggregated over BOTH meshes of the merged GLB."""
    spec = next(cc for cc in json.load(open(K.BRIEF))["characters"] if cc["id"] == cid)
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, spec["outputs"]["rigged"]))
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
    K.pose(arm, [])
    for rec in recs:
        A = coords(rec["ob"])
        rec["la"] = np.linalg.norm(A[rec["E"][:, 0]] - A[rec["E"][:, 1]], axis=1)
        rec["a0"] = ar(A, rec["F"])
    out = {}
    for n, moves in K.POSES.items():
        K.pose(arm, moves)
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
        out[n] = dict(edges=int(sum(per[rec["ob"].name]["edges"] for rec in recs)), p99_stretch=round(float(np.percentile(rall, 99)), 3), max_stretch=round(float(rall.max()), 3),
                      min_ratio=round(float(rall.min()), 3), edges_over_2x=ww, triangles_under_10pct_area=int(under), per_mesh=per,
                      method="merged: edges and areas of BODY_ancilla_alba and RAG_ancilla_alba aggregated; rest-length filter >6 mm and poses identical to kit.deform_report")
    return out


def _file_rec(rel):
    d = open(os.path.join(ROOT, rel), "rb").read()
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
        id=CID, task="t77", kind="single-model two-mesh BODY+RAG merged GLB",
        generatedBy=gen,
        riggedPath=r["path"], unriggedPath=u["path"], previewPath="docs/visuals/character_%s_preview.png" % CID,
        md5=dict(rigged=r["md5"], unrigged=u["md5"]), sha256=dict(rigged=r["sha256"], unrigged=u["sha256"]),
        bytes=dict(rigged=r["bytes"], unrigged=u["bytes"]),
        tris=dict(rigged=r["triangles"], unrigged=u["triangles"]), verts=dict(rigged=r["vertices"], unrigged=u["vertices"]),
        prims=dict(rigged=r["primitives"], unrigged=u["primitives"]),
        rigged=dict(path=r["path"], md5=r["md5"], sha256=r["sha256"], bytes=r["bytes"], tris=r["triangles"], verts=r["vertices"], prims=r["primitives"],
                    meshes=r["meshes"], meshNames=r["mesh_names"], meshPrimitives=r["mesh_primitives"], meshTriangles=r["mesh_triangles"],
                    skins=r["skins"], skinNames=r["skin_names"], joints=r["joints"], jointCount=len(r["joints"]), meshNodes=r["mesh_nodes"],
                    materialSlots=r["materials"], materialSlotCount=len(r["materials"]), embeddedImages=r["images"], embeddedImageCount=len(r["images"]), texBytes=rep["texture_bytes"],
                    weights=rep["weights"], bboxMin=r["bbox_min"], bboxMax=r["bbox_max"],
                    badNormals=r["bad_normals"], degenerateTriangles=r["degenerate_triangles"], unreferencedVertices=r["unreferenced_vertices"],
                    uvPrimitives=r["uv_primitives"], normalsAgainstFace=r["normals_against_face"], animations=r["animations"], cameras=r["cameras"], lights=r["lights"]),
        unrigged=dict(path=u["path"], md5=u["md5"], sha256=u["sha256"], bytes=u["bytes"], tris=u["triangles"], verts=u["vertices"], prims=u["primitives"],
                      meshes=u["meshes"], meshNames=u["mesh_names"], meshPrimitives=u["mesh_primitives"], meshTriangles=u["mesh_triangles"], skins=u["skins"], skinNames=u["skin_names"]),
        texBytes=rep["texture_bytes"], meshNames=r["mesh_names"], skinNames=r["skin_names"], joints=r["joints"],
        materialSplit=dict(bodyMaterials=rep["material_split"]["body_materials"], ragMaterials=rep["material_split"]["rag_materials"]),
        meshSplit=dict((k, dict(triangles=v["triangles"], vertices=v["vertices"], primitives=v["primitives"], materials=v["materials"], parts=v["parts"], weights=v["weights"])) for k, v in rep["mesh_split"].items()),
        deform=deform,
        auditFailures=rep["failures"], auditChecks=rep["checks"],
        legacyKitAuditTemplate=rep.get("legacy_kit_audit_template"),
    )
    d = os.path.join(ROOT, "docs/blender/.slave_rows")
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, "ancilla_alba.json")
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
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            os.remove(p)
            removed.append(rel)
            print("REMOVED_BARE", rel, flush=True)
    return removed


def build_merged(preview=True, deform=True):
    t0 = time.time()
    brief = install_brief()
    os.makedirs(TMP, exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    K._TEX.clear()
    c = build_ancilla(CID)
    rep = finish_merged(c)
    r = rep["rigged"]
    print("BUILT", CID, "tris", r["triangles"], "verts", r["vertices"], "prims", r["primitives"], "bytes", r["bytes"], "tex", rep["texture_bytes"], "meshes", r["mesh_names"], "skins", r["skin_names"], "t=%.1fs" % (time.time() - t0), flush=True)
    print("MESHSPLIT", CID, json.dumps(rep["mesh_split"], ensure_ascii=False), flush=True)
    print("MATSPLIT", CID, rep["material_split"], flush=True)
    print("WEIGHTS", CID, rep["weights"], flush=True)
    print("BBOX", CID, r["bbox_min"], r["bbox_max"], flush=True)
    print("IMAGES", CID, [(i["name"], i["bytes"]) for i in r["images"]], sum(i["bytes"] for i in r["images"]), flush=True)
    print("FAILURES", CID, rep["failures"], flush=True)
    print("LEGACY_TEMPLATE", CID, rep.get("legacy_kit_audit_template"), flush=True)
    rep["deformation"] = deform_report_merged(CID) if deform else {}
    for nm, d in rep["deformation"].items():
        print("DEFORM", CID, nm, "p99", d["p99_stretch"], "max", d["max_stretch"], "min", d["min_ratio"], "over2x", d["edges_over_2x"], "under10", d["triangles_under_10pct_area"], "per_mesh", d["per_mesh"], flush=True)
    with open(os.path.join(TMP, "%s_audit.json" % CID), "w") as f:
        json.dump(rep, f, indent=1, default=str)
    if preview:
        K._TEX.clear()
        K.render_preview(CID)
        pv = caption_preview(CID, spec_output("preview"))
        print("PREVIEW", CID, pv, os.path.getsize(pv) if os.path.exists(pv) else None, flush=True)
    return rep


def spec_output(kind):
    return next(cc for cc in json.load(open(K.BRIEF))["characters"] if cc["id"] == CID)["outputs"][kind]


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    preview = "--no-preview" not in argv
    deform = "--no-deform" not in argv
    t0 = time.time()
    prev_brief = getattr(K, "BRIEF", None)
    try:
        rep = build_merged(preview=preview, deform=deform)
    finally:
        K.BRIEF = prev_brief
    if rep["failures"]:
        raise SystemExit("t77 AUDIT FAILED: %s" % rep["failures"])
    if not deform:
        print("DONE t77 (no deform/row/delete requested) %.1fs" % (time.time() - t0), flush=True)
        return
    bad = [(p, d["p99_stretch"], d["max_stretch"]) for p, d in rep["deformation"].items() if d["p99_stretch"] > 2.0 or d["max_stretch"] > 2.5]
    if bad:
        raise SystemExit("t77 DEFORM BUDGET FAILED: %s" % bad)
    write_row(rep)
    removed = remove_bare_deliverables()
    print("DONE t77 OK %.1fs removed=%s" % (time.time() - t0, removed), flush=True)


if __name__ == "__main__":
    main()
