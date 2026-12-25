"""Ancilla handmaidens - RAG-COVERED rebuild (t38, re-scoped from t36).

Four adult palace servants of the immersive cast, rebuilt on the frozen shared kit
(scripts/blender/immersive_cast_kit.py) with the same 19-bone skeleton and the same
export/audit path as the six-cast and wave-2 royals. This module is the builder for
ancilla_alba / ancilla_oliva / ancilla_umbra / ancilla_bronze; scripts/blender/
immersive_cast_slave.py::main() dispatches those four ids here (build_one), and the
CLI below builds them standalone. User direction (m01519): "cover up the nudity with
some rags" - no breast, areola, vulva or pubic geometry is modelled or exposed.

    ancilla_alba    fair, willowy, honey-ash coronet braid + low bun, pale undyed linen
    ancilla_oliva   olive, full-figured, dark waves, long asymmetric hessian wrap
    ancilla_umbra   umber, tall and athletic, close-cropped coils, short ragged flaps
    ancilla_bronze  bronze, curvy, high chignon with a long wavy tail, layered rags

Every figure is modestly covered by opaque torn cloth: a rough-woven wrap across the
bust and a ragged skirt/loincloth wrap from the hips to mid-thigh, with frayed hems,
darned patches and visible mending stitches. Skin is only visible on face, neck, arms,
calves and feet. Collars and cuffs are kept as plain brass / iron slave fittings.

Run:  Blender -b --factory-startup --python scripts/blender/immersive_cast_ancilla_rags.py -- [ids...] [--no-preview] [--no-deform] [--manifest-only]
Stage: ANCILLA_OUT=/tmp/immersive-cast/stage writes GLBs + previews there (spec paths only).
The final (non-staged) run also refreshes the four ancilla_* entries of
 docs/blender/immersive_cast_slave_manifest.json (update_manifest) and appends the
adult age caption strip to each preview sheet.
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
STAGE_DIR = os.environ.get("ANCILLA_OUT", "").strip()
IC = "public/textures/immersive-cast/"
BUILDER = "scripts/blender/immersive_cast_ancilla_rags.py"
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
    from immersive_cast_slave import eyes_jennifer, lips as face_lips_v2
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


def build_one(cid, preview=True, deform=True):
    """Build + audit one rag-covered ancilla through the frozen kit; returns the audit record."""
    t0 = time.time()
    prev_brief = getattr(K, "BRIEF", None)
    brief = install_brief()
    os.makedirs(TMP, exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    K._TEX.clear()
    c = BUILDERS[cid]()
    rep = c.finish()
    r = rep["rigged"]
    print("BUILT", cid, "tris", r["triangles"], "verts", r["vertices"], "prims", r["primitives"], "bytes", r["bytes"], "tex", rep["texture_bytes"], "FAIL", rep["failures"], "t=%.1fs" % (time.time() - t0), flush=True)
    print("FAILURES", cid, rep["failures"], flush=True)
    print("WEIGHTS", cid, rep["weights"], flush=True)
    print("BBOX", cid, r["bbox_min"], r["bbox_max"], flush=True)
    print("IMAGES", cid, [(i["name"], i["bytes"]) for i in r["images"]], sum(i["bytes"] for i in r["images"]), flush=True)
    print("PARTS", cid, {k: v for k, v in rep["parts"].items() if k in ("body", "head", "hair", "bustwrap", "ragskirt", "ragoverlay", "waistcord", "collar")}, flush=True)
    rep["deformation"] = K.deform_report(cid) if deform else {}
    for nm, d in rep["deformation"].items():
        print("DEFORM", cid, nm, "p99", d["p99_stretch"], "max", d["max_stretch"], "min", d["min_ratio"], "over2x", d["edges_over_2x"], "under10", d["triangles_under_10pct_area"], flush=True)
    with open(os.path.join(TMP, "%s_audit.json" % cid), "w") as f:
        json.dump(rep, f, indent=1, default=str)
    if preview:
        K._TEX.clear()
        K.render_preview(cid)
        pv = out_path("docs/visuals/character_%s_preview.png" % cid)
        if not STAGE_DIR:
            pv = caption_preview(cid, pv)
        print("PREVIEW", cid, pv, os.path.getsize(pv) if os.path.exists(pv) else None, flush=True)
    K.BRIEF = prev_brief
    return rep


# ------------------------------------------------------------------ manifest (ancilla entries only)
SLAVE_MANIFEST = "docs/blender/immersive_cast_slave_manifest.json"


def _file_rec(rel):
    p = os.path.join(REPO, rel)
    b = open(p, "rb").read()
    return dict(path=rel, bytes=len(b), md5=hashlib.md5(b).hexdigest(), sha256=hashlib.sha256(b).hexdigest())


def _over(x):
    if isinstance(x, dict):
        return int(sum(v for v in x.values() if isinstance(v, (int, float))))
    return int(x or 0)


def manifest_entry(cid):
    g = CFG[cid]
    ap = os.path.join(TMP, "%s_audit.json" % cid)
    rep = json.load(open(ap))
    rg, ug = rep["rigged"], rep["unrigged"]
    prev = _file_rec("docs/visuals/character_%s_preview.png" % cid)
    prev.update(tiles=["face detail", "stride and guard pose", "deep bend pose", "front", "side", "back"],
                size=[1860, 1760 + CAPTION_STRIP_PX], caption=caption_text(cid)[0] + "  |  " + caption_text(cid)[1], caption_strip_px=CAPTION_STRIP_PX)
    h = round(rg["bbox_max"][1] - rg["bbox_min"][1], 4)
    return dict(
        id=cid, name=g["label"], age="adult (%d)" % g["age"], gender="female", tone=TONE[cid],
        figure_height_m=g["H"], bbox_height_m=h,
        rigged=rg, unrigged=ug,
        material_slots=rg["materials"], material_slot_count=len(rg["materials"]),
        joints=rep["joints"], joint_count=len(rep["joints"]),
        embedded_textures=rg["images"], texture_bytes=rep["texture_bytes"],
        weights=rep["weights"], deformation=rep["deformation"],
        normals_audit=dict(degenerate_triangles=rg["degenerate_triangles"], bad_normals=rg["bad_normals"], normals_against_face=rg["normals_against_face"], unreferenced_vertices=rg["unreferenced_vertices"], note="audit_mesh on re-imported GLBs; normals_against_face is diagnostic only (not a gate)"),
        geometry_audit=dict(open_parts=rep["open_parts"], edge_defects=rep["edge_defects"], doubled_faces_removed=rep["doubled_faces_removed"], hidden_triangles_removed=rep["hidden_triangles_removed"], note="boundary edges 0 on every part; shared_by_3_or_more edges are a known kit shell-seam artefact, not open boundaries"),
        checks=rep["checks"], failures=rep["failures"], parts_triangles=rep["parts"],
        preview=prev, silhouette=g["silhouette"], costume_parts=COSTUME[cid], anatomy_features=ANATOMY,
        builder=BUILDER + "::build_ancilla", covered=True,
    )


# ------------------------------------------------------------------ bare-state manifest entries (t39)
HAIR_DESC = {"ancilla_alba": "honey-ash braided coronet", "ancilla_oliva": "dark brown waves",
             "ancilla_umbra": "black coils", "ancilla_bronze": "dark chignon"}
BARE_ORNAMENTS = {
    "ancilla_alba": "gilded slave collar with pearl cluster, rim studs and gem accents, and matching gilt wrist cuffs",
    "ancilla_oliva": "strung bead hip-belt on a cord and bronze jewellery with amber, turquoise and garnet beads",
    "ancilla_umbra": "a single bronze-and-leather armlet",
    "ancilla_bronze": "coral pendant necklace with side drops, a linked gold girdle with coral clasps at the hips, pearl and teal-gem accents",
}


def manifest_entry_bare(bcid):
    """t39: manifest record for one ancilla_*_bare nude state, mirroring manifest_entry() conventions."""
    cid = bcid[: -len("_bare")]
    g = CFG[cid]
    rep = json.load(open(os.path.join(TMP, "%s_audit.json" % bcid)))
    rg, ug = rep["rigged"], rep["unrigged"]
    prev = _file_rec("docs/visuals/character_%s_preview.png" % bcid)
    prev.update(tiles=["front", "threequarter", "back", "detail"], size=[1860, 1760])
    h = round(rg["bbox_max"][1] - rg["bbox_min"][1], 4)
    nm = g["label"].split(" - ")[0]
    anat = [
        "modelled areola with pigmented areola texture zone and projecting papilla per breast",
        "navel funnel",
        "vulva relief: labia majora, labia minora, clitoral hood and glans, blended perineum",
        "sculpted face with carved mouth and pigmented lips, open relaxed hands",
    ]
    costume = [
        "full nude anatomical skin sculpt: modelled areolae/papillae, sculpted navel, explicit vulva relief",
        HAIR_DESC[cid] + " hairstyle carried over from the rag rebuild",
        BARE_ORNAMENTS[cid],
    ]
    sil = ("Bare state of %s (same woman, adult %d, %.2f m): the torn rags are stripped away after the arena Humiliation. "
           "%s-toned PBR skin sampled from the shared slave atlas tiles; %s hair. Retained ornaments: %s. "
           "Full anatomical sculpt over the same 19-joint skeleton and rest pose as the clothed state."
           % (nm, g["age"], g["H"], TONE[cid], HAIR_DESC[cid], BARE_ORNAMENTS[cid]))
    return dict(
        id=bcid, name="%s \u00b7 Bare Form (full anatomical sculpt)" % nm, age="adult (%d)" % g["age"], gender="female",
        tone=TONE[cid], figure_height_m=g["H"], bbox_height_m=h,
        rigged=rg, unrigged=ug,
        material_slots=rg["materials"], material_slot_count=len(rg["materials"]),
        joints=rep["joints"], joint_count=len(rep["joints"]),
        embedded_textures=rg["images"], texture_bytes=rep["texture_bytes"],
        weights=rep["weights"], deformation=rep["deformation"],
        normals_audit=dict(degenerate_triangles=rg["degenerate_triangles"], bad_normals=rg["bad_normals"],
                           normals_against_face=rg["normals_against_face"], unreferenced_vertices=rg["unreferenced_vertices"],
                           note="audit_mesh on re-imported GLBs; normals_against_face is diagnostic only (not a gate)"),
        geometry_audit=dict(open_parts=rep["open_parts"], edge_defects=rep["edge_defects"],
                            doubled_faces_removed=rep["doubled_faces_removed"], hidden_triangles_removed=rep["hidden_triangles_removed"],
                            note="open_parts are open relief patches (eye lids, lips, areolae, navel, vulva) fused to the skin - same known kit pattern as guenevera_bare; shell body/head report boundary 0"),
        checks=rep["checks"], failures=rep["failures"], parts_triangles=rep["parts"],
        preview=prev, silhouette=sil, costume_parts=costume, anatomy_features=anat,
        builder="scripts/blender/immersive_cast_slave.py::main (ancilla_*_bare dispatch)", covered=False,
    )


def update_manifest():
    mp = os.path.join(REPO, SLAVE_MANIFEST)
    m = json.load(open(mp))
    have = {c["id"]: i for i, c in enumerate(m.get("characters", []))}
    for cid in CFG:
        if not os.path.exists(os.path.join(TMP, "%s_audit.json" % cid)):
            print("MANIFEST skip (no audit yet)", cid)
            continue
        ent = manifest_entry(cid)
        if cid in have:
            m["characters"][have[cid]] = ent
        else:
            m["characters"].append(ent)
    for cid in CFG:                    # t39: bare nude states are maintained after their clothed twins
        bid = cid + "_bare"
        if not os.path.exists(os.path.join(TMP, "%s_audit.json" % bid)):
            print("MANIFEST skip (no audit yet)", bid)
            continue
        ent = manifest_entry_bare(bid)
        if bid in have:
            m["characters"][have[bid]] = ent
        else:
            m["characters"].append(ent)
    # order: the four ancilla_* then their *_bare states, other characters untouched
    order = list(CFG.keys()) + [cid + "_bare" for cid in CFG]
    m["characters"] = sorted(m["characters"], key=lambda c: (order.index(c["id"]) if c["id"] in order else len(order),))
    m["generated_utc"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    if "t38" not in m.get("task", ""):
        m["task"] = m.get("task", "") + "; t38 rebuilds the four ancilla_* as rag-covered adult handmaidens (scripts/blender/immersive_cast_ancilla_rags.py)"
    if "t39" not in m.get("task", ""):
        m["task"] = m.get("task", "") + "; t39 adds the ancilla_*_bare nude states (same 19-joint rig and rest pose, full anatomical sculpt; manifest entries herein)"
    base_scripts = dict((k, v) for k, v in m.get("scripts", {}).items() if not k.endswith("immersive_cast_ancilla_rags.py"))
    for rel in ("scripts/blender/immersive_cast_kit.py", "scripts/blender/immersive_cast_slave.py", BUILDER):
        base_scripts[rel] = _file_rec(rel)
    m["scripts"] = base_scripts
    m["brief"] = "docs/blender/immersive_cast_slave.py (synthetic brief generated at runtime to /tmp/immersive-cast/slave_brief.json); ancilla_alba/oliva/umbra/bronze: synthetic brief /tmp/immersive-cast/ancilla_rags_brief_final.json from scripts/blender/immersive_cast_ancilla_rags.py"
    m["rebuild_command_ancilla_rags"] = "/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/immersive_cast_ancilla_rags.py -- ancilla_alba ancilla_oliva ancilla_umbra ancilla_bronze"
    m["rebuild_command_note"] = "scripts/blender/immersive_cast_slave.py::main() dispatches ancilla_alba/oliva/umbra/bronze to immersive_cast_ancilla_rags.build_one; guenevera and guenevera_bare are still built by immersive_cast_slave.py itself (t29, unchanged)."
    # dynamic deformation + texture figures for the limitations text
    bits, imgs = [], None
    for cid in CFG:
        ap = os.path.join(TMP, "%s_audit.json" % cid)
        if not os.path.exists(ap):
            continue
        rep = json.load(open(ap))
        d = rep.get("deformation") or {}
        st, db = d.get("stride and guard", {}), d.get("deep bend", {})
        bits.append("%s stride p99 %.2f / max %.2f / over-2x %d, deep bend p99 %.2f / max %.2f / over-2x %d" % (cid, st.get("p99_stretch", 0), st.get("max_stretch", 0), _over(st.get("edges_over_2x")), db.get("p99_stretch", 0), db.get("max_stretch", 0), _over(db.get("edges_over_2x"))))
        imgs = rep["rigged"]["images"]
    deform_lim = ("Deformation residual under the extreme kit poses is recorded per character in deformation: the four t38 ancilla_* are re-weighted by drive_skirt_by_thighs() "
                  "(ragskirt*/ragoverlay* vertices below the hip crest pass (1-beta), beta 0.60, of their pelvis share to the leg bones in their existing ratio; waist cord and upper garment stay on the torso): "
                  + "; ".join(bits) + ". At most 4 influences per vertex; weights normalised. guenevera and guenevera_bare keep the t29 geodesic arm-ownership + radial deltoid-lift repair, unchanged by t38.")
    anat_lim = ("Anatomy overlays (areola/papilla, navel, vulva, lips) are thin relief patches fused to the skin with rims buried slightly under the surface; they belong to the same single skin and 19-joint skeleton. "
                "They are present in guenevera_bare (nude full anatomical sculpt) and in the ancilla_*_bare nude states (t39); the clothed guenevera carries no exposed anatomy patches, and the t38 ancilla_* rag rebuild models none at all (no areola, papilla, vulva or pubic geometry; chest and pelvis are covered by opaque cloth).")
    rag_lim = ("t38 - user direction m01519 'cover up the nudity with some rags': ancilla_alba, ancilla_oliva, ancilla_umbra and ancilla_bronze are rebuilt by scripts/blender/immersive_cast_ancilla_rags.py on the frozen kit as rag-covered adult handmaidens. "
               "Each wears an opaque torn rough-woven bust wrap (alba/oliva/umbra also a crossed diagonal band), a ragged hessian or wool hip skirt / torn loincloth wrap from the hips to mid-thigh or knee with frayed irregular hems, darned patches with mending stitches and a twisted wool waist cord; collars and cuffs are plain brass torc / iron fittings, older jewellery and the string loincloth are gone. "
               "Bare skin is limited to face, neck, arms, hands, calves and feet. Previews carry an adult age caption strip under the tiles. guenevera (clothed, t29) is unchanged; only guenevera_bare is a nude full anatomical sculpt.")
    tex_lim = ("Rag rebuild limits: cloth is rigid skinned geometry (no cloth simulation); hands are the kit closed-fist hand; the four rag rebuilds embed only two shared donor tiles, "
               + ", ".join("%s (%d B)" % (i["name"], i["bytes"]) for i in (imgs or [])) + " - the linen tile is tinted per rag slot colour - and no normal or roughness maps; total embedded texture payload %d B per GLB. The result is a stylised classical figure, not a photographic likeness." % sum(i["bytes"] for i in (imgs or [])))
    out_lim = []
    for x in m.get("limitations", []):
        if x.startswith("Anatomy overlays"):
            out_lim.append(anat_lim)
        elif x.startswith("Deformation residual"):
            out_lim.append(deform_lim)
        elif x.startswith("Guenevera clothed is dressed") or x.startswith("t38 - user direction") or x.startswith("Rag rebuild limits"):
            continue
        else:
            out_lim.append(x)
    if out_lim and out_lim[-1].startswith("Photographic likeness"):
        out_lim[-1:] = [rag_lim, tex_lim, out_lim[-1]]
    else:
        out_lim += [rag_lim, tex_lim]
    out_lim.append("t39 bare states - ancilla_*_bare show the full anatomical sculpt (modelled areolae/papillae, navel, vulva relief) over the same kit body as the rag rebuild; hands remain the kit mittened-fist hand, chest/abdomen triangulation and per-tone mottling come from the shared t25 skin and kit conventions, and deformation residuals for each bare state are recorded in their deformation fields (highest residual: ancilla_oliva_bare stride max 6.06x / deep bend max 7.71x, localised to arm-weighted edges). No dedicated face close-up tile is included in the bare previews.")
    m["limitations"] = out_lim
    m["render_ancilla_rags"] = dict(engine="Cycles CPU", samples=48, tile_size=[620, 880], sheet_size=[1860, 1760 + CAPTION_STRIP_PX],
                                    tiles=["face detail", "stride and guard pose", "deep bend pose", "front (orthographic)", "side (orthographic)", "back (orthographic)"],
                                    caption_strip_px=CAPTION_STRIP_PX, source="rigged GLB re-imported into an empty scene; kit.render_preview order: top row face/stride/deep bend, bottom row front/side/back; caption strip appended with Pillow",
                                    output="docs/visuals/character_<id>_preview.png")
    m["render_note"] = "render describes the guenevera / guenevera_bare sheets (t29, unchanged); render_ancilla_rags describes the six-tile captioned ancilla_* sheets (t38)."
    tex_inputs = {}
    for nm in ("ic_ivory_linen_1024.jpg", "ic_skin_hatch_1024.jpg"):
        rel = IC + nm
        if os.path.exists(os.path.join(REPO, rel)):
            tex_inputs[nm] = _file_rec(rel)
    if tex_inputs:
        m.setdefault("inputs", {})["ancilla_rags_textures"] = tex_inputs
    tmp = mp + ".tmp"
    with open(tmp, "w") as f:
        json.dump(m, f, indent=1, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, mp)
    print("MANIFEST updated", mp, os.path.getsize(mp), flush=True)
    return mp


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids = [a for a in argv if not a.startswith("--")] or list(BUILDERS)
    nopreview = "--no-preview" in argv
    nodeform = "--no-deform" in argv
    only_manifest = "--manifest-only" in argv
    if not only_manifest:
        install_brief()
        os.makedirs(TMP, exist_ok=True)
        for cid in ids:
            if cid not in BUILDERS:
                print("SKIP unknown", cid)
                continue
            build_one(cid, preview=not nopreview, deform=not nodeform)
            sys.stdout.flush()
    if not STAGE_DIR and "--no-manifest" not in argv:
        update_manifest()
    print("ANCILLA_RAGS_DONE")


if __name__ == "__main__":
    main()
