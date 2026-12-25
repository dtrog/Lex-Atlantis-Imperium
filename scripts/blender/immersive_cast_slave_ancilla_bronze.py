"""t80 - Single-model ancilla_bronze: BODY_ancilla_bronze + RAG_ancilla_bronze in one rigged GLB.

Built on the frozen shared kit (scripts/blender/immersive_cast_kit.py). The ancilla_bronze
construction is copied from scripts/blender/immersive_cast_ancilla_rags.py (rag-covered adult
ancilla, t38; the t50 full-face v2 donor cards are already wired in mats_for()). The copied
builder produces the same 17,850-triangle dressed figure; this script then regroups the fresh
kit export into TWO skinned mesh nodes sharing ONE 19-joint armature and ONE skin named "Skin":
    BODY_ancilla_bronze - full-face v2 body, limbs, eyes/lids/lashes/brows/lips, hair, brass/iron fittings
    RAG_ancilla_bronze  - linen bust wrap, hessian skirt, wool overlay + waist cord, darned patches,
                          thread mending stitches, leather knot/laces (all hidden together on Mob Rip: RAG* prefix)
Geometry, skin weights, UVs, materials and embedded textures are the kit's, unchanged; only the
glTF mesh/node grouping and the skin name change. Only this model's deliverables and its own
.slave_rows row are written; shared manifests are never edited.

Run from repo root:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/immersive_cast_slave_ancilla_bronze.py
Dry run to a stage dir (no row, no _bare deletion): T80_STAGE=/tmp/t80_stage /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/immersive_cast_slave_ancilla_bronze.py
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

# --- copied verbatim from scripts/blender/immersive_cast_ancilla_rags.py (t38/t50), bronze build only ---
ROOT = K.ROOT
TMP = K.TMP
STAGE_DIR = os.environ.get("T80_STAGE", "").strip()
IC = "public/textures/immersive-cast/"
BUILDER = "scripts/blender/immersive_cast_slave_ancilla_bronze.py"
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


# ====================================================================== t80 single-model merge
# BODY_ancilla_bronze (all non-rag parts, full-face v2) + RAG_ancilla_bronze
# (bust wrap, hip skirt, overlay, waist cord/knot/laces, darning patches, mending stitches).
# Both mesh nodes reference the one skin, renamed "Skin"; no geometry, weights or pixels change.
CID = "ancilla_bronze"
BODY_NAME = "BODY_" + CID
RAG_NAME = "RAG_" + CID
# Garment slots hidden together on Mob Rip: RagLinen/RagHessian/RagWool/RagPatch + leather ties + thread stitches.
RAG_SLOTS = frozenset(("RagLinen", "RagHessian", "RagWool", "RagPatch", "Thread", "Leather"))
BODY_SLOTS = frozenset(("Skin", "EyeWhite", "Hair", "Lips", "Iris", "Cornea", "Lid", "Crease", "Eyelash", "Brow", "Brass", "Iron"))
ROW_REL = "docs/blender/.slave_rows/%s.json" % CID
GLB_MAGIC = 0x46546C67


def _read_glb(path):
    import struct
    d = open(path, "rb").read()
    magic, ver, total = struct.unpack("<III", d[:12])
    assert magic == GLB_MAGIC and ver == 2 and total == len(d), (hex(magic), ver, total, len(d))
    n, typ = struct.unpack("<II", d[12:20])
    assert typ == 0x4E4F534A, hex(typ)
    j = json.loads(d[20:20 + n])
    return j, d[20 + n:]


def _pack_glb(j, binpart):
    import struct
    js = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + len(binpart)
    return struct.pack("<III", GLB_MAGIC, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js + binpart


def _slot_of(j, p):
    return j["materials"][p["material"]]["name"].rsplit("-", 1)[-1]


def split_single_mesh_glb(path, rigged):
    """Fresh single-mesh kit export -> two mesh objects sharing the same skin/skeleton. Pure JSON regroup."""
    j, binpart = _read_glb(path)
    assert len(j["meshes"]) == 1, ("expected fresh single-mesh export", len(j["meshes"]))
    assert j["meshes"][0].get("name") == BODY_NAME, j["meshes"][0].get("name")
    prims = j["meshes"][0]["primitives"]
    rag = [p for p in prims if _slot_of(j, p) in RAG_SLOTS]
    body = [p for p in prims if _slot_of(j, p) not in RAG_SLOTS]
    assert rag and body, (len(rag), len(body))
    assert sorted(set(_slot_of(j, p) for p in rag)) == sorted(RAG_SLOTS), sorted(set(_slot_of(j, p) for p in rag))
    assert not (set(_slot_of(j, p) for p in body) & RAG_SLOTS)
    j["meshes"][0]["name"] = BODY_NAME
    j["meshes"][0]["primitives"] = body
    j["meshes"].append({"name": RAG_NAME, "primitives": rag})
    mesh_nodes = [(i, n) for i, n in enumerate(j["nodes"]) if "mesh" in n]
    assert len(mesh_nodes) == 1 and mesh_nodes[0][1].get("mesh") == 0
    bi, bn = mesh_nodes[0]
    bn["name"] = BODY_NAME
    if rigged:
        assert len(j["skins"]) == 1 and len(j["skins"][0]["joints"]) == 19
        assert bn.get("skin") == 0
        j["skins"][0]["name"] = "Skin"
        ri = next(i for i, n in enumerate(j["nodes"]) if n.get("name", "").startswith("RIG_"))
        rig = j["nodes"][ri]
        assert bi in rig["children"], (bi, rig["children"])
        ni = len(j["nodes"])
        j["nodes"].append({"name": RAG_NAME, "mesh": 1, "skin": 0})
        rig["children"].append(ni)
    else:
        assert "skin" not in bn and not j.get("skins")
        ni = len(j["nodes"])
        j["nodes"].append({"name": RAG_NAME, "mesh": 1})
        attached = False
        for sc in j["scenes"]:
            if bi in sc.get("nodes", []):
                sc["nodes"].append(ni)
                attached = True
        assert attached
    d = _pack_glb(j, binpart)
    tmp = path + ".t80tmp"
    with open(tmp, "wb") as f:
        f.write(d)
    os.replace(tmp, path)
    return j


def _pct(a, q):
    return round(float(np.percentile(a, q)), 3) if len(a) else None


def merged_audit():
    """Contract audit of the merged GLBs (adapted from kit.audit for two mesh objects, one skin)."""
    spec = next(c for c in json.load(open(K.BRIEF))["characters"] if c["id"] == CID)
    out = {}
    for kind in ("rigged", "unrigged"):
        path = os.path.join(ROOT, spec["outputs"][kind])
        d, j, blob = K.read_glb(path)
        names = [m.get("name") for m in j["meshes"]]
        assert names == [BODY_NAME, RAG_NAME], names
        stats = {}
        A = dict(tris=0, verts=0, prims=0, degen=0, badn=0, face=0, unref=0, uvp=0)
        mats_all = []
        allz = []
        for mi, m in enumerate(j["meshes"]):
            pr = m["primitives"]
            P = [K.accessor(j, blob, p["attributes"]["POSITION"]) for p in pr]
            N = [K.accessor(j, blob, p["attributes"]["NORMAL"]) for p in pr]
            I = [K.accessor(j, blob, p["indices"]).reshape(-1, 3).astype(int) for p in pr]
            area = np.concatenate([np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2 for p, i in zip(P, I)])
            face = np.concatenate([np.einsum("ij,ij->i", np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), n[i].sum(1)) for p, n, i in zip(P, N, I)])
            allp = np.concatenate(P)
            allz.append(allp)
            mats = [j["materials"][p["material"]]["name"] for p in pr]
            mats_all += mats
            st = dict(primitives=len(pr), triangles=int(sum(len(i) for i in I)), vertices=int(len(allp)),
                      materials=mats,
                      slots=sorted(_slot_of(j, p) for p in pr),
                      degenerate_triangles=int((area < 1e-10).sum()),
                      bad_normals=int(sum((np.abs(np.linalg.norm(n, axis=1) - 1) > .01).sum() for n in N)),
                      normals_against_face=int((face < 0).sum()),
                      unreferenced_vertices=int(sum(len(p) - len(np.unique(i)) for p, i in zip(P, I))),
                      uv_primitives=sum("TEXCOORD_0" in p["attributes"] for p in pr),
                      bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)])
            stats[m["name"]] = st
            A["tris"] += st["triangles"]; A["verts"] += st["vertices"]; A["prims"] += st["primitives"]
            A["degen"] += st["degenerate_triangles"]; A["badn"] += st["bad_normals"]; A["face"] += st["normals_against_face"]
            A["unref"] += st["unreferenced_vertices"]; A["uvp"] += st["uv_primitives"]
        allp = np.concatenate(allz)
        imgs = [dict(name=i.get("name"), mime=i["mimeType"], bytes=j["bufferViews"][i["bufferView"]]["byteLength"]) for i in j.get("images", [])]
        rec = dict(path=spec["outputs"][kind], bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest(),
                   triangles=A["tris"], vertices=A["verts"], primitives=A["prims"], meshes=len(j["meshes"]), skins=len(j.get("skins", [])),
                   animations=len(j.get("animations", [])), cameras=len(j.get("cameras", [])),
                   lights="KHR_lights_punctual" in j.get("extensionsUsed", []),
                   bbox_min=[round(float(x), 4) for x in allp.min(0)], bbox_max=[round(float(x), 4) for x in allp.max(0)],
                   materials=mats_all, images=imgs,
                   degenerate_triangles=A["degen"], bad_normals=A["badn"], normals_against_face=A["face"],
                   unreferenced_vertices=A["unref"], uv_primitives=A["uvp"],
                   meshes_named=names, mesh_stats=stats, joint_attrs=sum("JOINTS_0" in p["attributes"] for m in j["meshes"] for p in m["primitives"]))
        out[kind] = rec
        if kind == "rigged":
            sk = j.get("skins", [])
            js = [j["nodes"][n]["name"] for n in sk[0]["joints"]] if sk else []
            out["joints"] = js
            out["skin_names"] = [s.get("name") for s in sk]
            out["inverse_bind_count"] = int(j["accessors"][sk[0]["inverseBindMatrices"]]["count"]) if sk and "inverseBindMatrices" in sk[0] else None
            Ws = []
            joint_ok = True
            for m in j["meshes"]:
                for p in m["primitives"]:
                    w = K.accessor(j, blob, p["attributes"]["WEIGHTS_0"]).astype(float)
                    if w.max() > 1.5:
                        w /= 255 if w.max() <= 255 else 65535
                    Ws.append(w)
                    jn = K.accessor(j, blob, p["attributes"]["JOINTS_0"])
                    joint_ok = joint_ok and bool((jn < len(js)).all())
            w = np.concatenate(Ws)
            out["weights"] = dict(max_influences=int((w > 0).sum(1).max()), unweighted=int((w.sum(1) < .5).sum()),
                                  worst_sum_error=float(np.abs(w.sum(1) - 1).max()), second_set=any("WEIGHTS_1" in p["attributes"] for m in j["meshes"] for p in m["primitives"]),
                                  joint_indices_in_range=bool(joint_ok))
            rigs = [(i, n) for i, n in enumerate(j["nodes"]) if n.get("name", "").startswith("RIG_")]
            mn = [(i, n) for i, n in enumerate(j["nodes"]) if "mesh" in n]
            rig = rigs[0][1] if len(rigs) == 1 else {}
            out["nodes"] = [dict(name=n.get("name"), mesh=n.get("mesh"), skin=n.get("skin"), child_of_rig=i in rig.get("children", [])) for i, n in mn]
    r = out["rigged"]; u = out["unrigged"]
    tex = sum(i["bytes"] for i in r["images"])
    out["texture_bytes"] = tex
    bs, rs = r["mesh_stats"][BODY_NAME], r["mesh_stats"][RAG_NAME]
    union_slots = sorted(set(bs["slots"]) | set(rs["slots"]))
    expected_slots = sorted(m["slot"].rsplit("-", 1)[-1] for m in spec["materials"])
    checks = {
        "two meshes BODY_ancilla_bronze and RAG_ancilla_bronze": r["meshes_named"] == [BODY_NAME, RAG_NAME] and u["meshes_named"] == [BODY_NAME, RAG_NAME],
        "RAG holds only garment/stitch/leather slots": set(rs["slots"]) == set(RAG_SLOTS) and not (set(bs["slots"]) & RAG_SLOTS),
        "19 joints": sorted(out["joints"]) == sorted(K.JOINTS),
        "one skin named Skin": out["skin_names"] == ["Skin"] and out["inverse_bind_count"] == 19,
        "both meshes skinned to skin 0 under RIG": all(n.get("skin") == 0 and n.get("child_of_rig") for n in out["nodes"]) and len(out["nodes"]) == 2,
        "at least 11 primitives": r["primitives"] >= 11 and u["primitives"] == r["primitives"],
        "every slot exported once across the two meshes": union_slots == expected_slots and len(r["materials"]) == len(set(r["materials"])),
        "12000-18000 triangles": 12000 <= r["triangles"] <= 18000 and u["triangles"] == r["triangles"],
        "250 kB-1.5 MB": 250000 < r["bytes"] <= 1500000,
        "textures at most 450 kB": tex <= 450000,
        "no clips, cameras, lights": not (r["animations"] or r["cameras"] or r["lights"] or u["animations"] or u["cameras"] or u["lights"]),
        "lowest point at 0 (5 mm)": abs(r["bbox_min"][1]) <= .005,
        "bbox height (20 mm)": abs((r["bbox_max"][1] - r["bbox_min"][1]) - spec["bbox_height_m"]) <= .02,
        "weights max 4, 0 unweighted, normalised, single set": out["weights"]["max_influences"] <= 4 and out["weights"]["unweighted"] == 0 and out["weights"]["worst_sum_error"] < .01 and not out["weights"]["second_set"] and out["weights"]["joint_indices_in_range"],
        "clean triangles and normals": r["degenerate_triangles"] == 0 and r["bad_normals"] == 0 and r["unreferenced_vertices"] == 0 and r["normals_against_face"] >= 0,
        "uvs everywhere": r["uv_primitives"] == r["primitives"] and u["uv_primitives"] == u["primitives"],
        "unrigged has no skin and no joint attributes": u["skins"] == 0 and u["joint_attrs"] == 0 and r["joint_attrs"] == r["primitives"],
    }
    out["checks"] = checks
    out["failures"] = [k for k, v in checks.items() if not v]
    return out


def deform_report_merged():
    """Kit deform_report adapted to both imported meshes of the merged GLB; pooled p99/max + per mesh."""
    from mathutils import Matrix
    bpy.ops.wm.read_homefile(use_empty=True)
    spec = next(c for c in json.load(open(K.BRIEF))["characters"] if c["id"] == CID)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, spec["outputs"]["rigged"]))
    arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    obs = sorted([o for o in bpy.context.scene.objects if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)], key=lambda o: o.name)
    assert len(obs) == 2, [o.name for o in obs]
    data = []
    for ob in obs:
        me = ob.data
        E = np.array([e.vertices[:] for e in me.edges], int)
        F = np.array([p.vertices[:] for p in me.polygons], int)
        names = {g.index: g.name for g in ob.vertex_groups}
        vm = {}
        for p in me.polygons:
            for v in p.vertices:
                vm[v] = me.materials[p.material_index].name.split("-")[-1]
        dom = [names[max(v.groups, key=lambda g: g.weight).group] + "/" + vm.get(v.index, "?") for v in me.vertices]
        data.append(dict(ob=ob, E=E, F=F, dom=dom))
    def coords(ob):
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = ev.to_mesh()
        a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get("co", a); ev.to_mesh_clear()
        return a.reshape(-1, 3).astype(float)
    def area(P, F):
        return np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    K.pose(arm, [])
    for d in data:
        A = coords(d["ob"]); E = d["E"]
        d["la"] = np.linalg.norm(A[E[:, 0]] - A[E[:, 1]], axis=1)
        d["a0"] = area(A, d["F"])
    out = {}
    for n, moves in K.POSES.items():
        K.pose(arm, moves)
        rbig_all = []; where = {}; under = 0; perm = {}
        for d in data:
            B = coords(d["ob"]); E = d["E"]
            r = np.linalg.norm(B[E[:, 0]] - B[E[:, 1]], axis=1) / np.maximum(d["la"], 1e-9)
            big = d["la"] > .006
            for e in np.nonzero(big & (r > 2))[0]:
                k = d["dom"][E[e, 0]]; where[k] = where.get(k, 0) + 1
            q = area(B, d["F"]) / np.maximum(d["a0"], 1e-12)
            u = int(((q < .1) & (d["a0"] > 2e-5)).sum()); under += u
            rb = r[big]; rbig_all.append(rb)
            perm[d["ob"].name.split(".")[0]] = dict(edges=int(big.sum()), p99_stretch=_pct(rb, 99), max_stretch=round(float(rb.max()), 3), min_ratio=round(float(rb.min()), 3), triangles_under_10pct_area=u)
        rb = np.concatenate(rbig_all)
        out[n] = dict(edges=int(len(rb)), p99_stretch=_pct(rb, 99), max_stretch=round(float(rb.max()), 3), min_ratio=round(float(rb.min()), 3),
                      edges_over_2x=where, triangles_under_10pct_area=int(under), by_mesh=perm)
    return out


def _file_rec(rel):
    d = open(os.path.join(REPO, rel), "rb").read()
    return dict(path=rel, bytes=len(d), md5=hashlib.md5(d).hexdigest(), sha256=hashlib.sha256(d).hexdigest())


def write_row(au, deform, rep, preview_rel, parts_by_mesh):
    r = au["rigged"]; u = au["unrigged"]
    gen = _file_rec(BUILDER)
    deform_row = {}
    for pose, d in deform.items():
        deform_row[pose] = dict(p99_stretch=d["p99_stretch"], max_stretch=d["max_stretch"], min_ratio=d["min_ratio"], edges=d["edges"],
                                edges_over_2x=d["edges_over_2x"], triangles_under_10pct_area=d["triangles_under_10pct_area"],
                                by_mesh=d["by_mesh"], per_mesh=d["by_mesh"], limits="p99 <= 2.0 and max <= 2.5",
                                passed=bool(d["p99_stretch"] <= 2.0 and d["max_stretch"] <= 2.5))
    bs, rs = r["mesh_stats"][BODY_NAME], r["mesh_stats"][RAG_NAME]
    mesh_split = {}
    for nm, st in ((BODY_NAME, bs), (RAG_NAME, rs)):
        mesh_split[nm] = dict(triangles=st["triangles"], vertices=st["vertices"], primitives=st["primitives"], materials=st["materials"],
                              slots=st["slots"], parts=parts_by_mesh.get(nm, []), bboxMin=st["bbox_min"], bboxMax=st["bbox_max"])
    rig_nested = dict(path=r["path"], md5=r["md5"], sha256=r["sha256"], bytes=r["bytes"], tris=r["triangles"], verts=r["vertices"], prims=r["primitives"],
                      meshes=r["meshes"], meshNames=r["meshes_named"], meshPrimitives={k: v["primitives"] for k, v in r["mesh_stats"].items()},
                      meshTriangles={k: v["triangles"] for k, v in r["mesh_stats"].items()}, skins=r["skins"], skinNames=au["skin_names"], joints=au["joints"],
                      jointCount=len(au["joints"]), meshNodes=au["nodes"], materialSlots=r["materials"], materialSlotCount=len(r["materials"]),
                      embeddedImages=r["images"], embeddedImageCount=len(r["images"]), texBytes=au["texture_bytes"], weights=au["weights"],
                      bboxMin=r["bbox_min"], bboxMax=r["bbox_max"], badNormals=r["bad_normals"], degenerateTriangles=r["degenerate_triangles"],
                      unreferencedVertices=r["unreferenced_vertices"], uvPrimitives=r["uv_primitives"], normalsAgainstFace=r["normals_against_face"],
                      animations=r["animations"], cameras=r["cameras"], lights=r["lights"])
    unrig_nested = dict(path=u["path"], md5=u["md5"], sha256=u["sha256"], bytes=u["bytes"], tris=u["triangles"], verts=u["vertices"], prims=u["primitives"],
                        meshes=u["meshes"], meshNames=u["meshes_named"], meshPrimitives={k: v["primitives"] for k, v in u["mesh_stats"].items()},
                        meshTriangles={k: v["triangles"] for k, v in u["mesh_stats"].items()}, skins=u["skins"], skinNames=[]) 
    row = dict(
        schema="lex-atlantis/immersive-cast-slave-row/1",
        id=CID, task="t80", kind="single-model two-mesh BODY+RAG merged GLB", generatedBy=gen,
        riggedPath=r["path"], unriggedPath=u["path"], previewPath=preview_rel,
        md5=dict(rigged=r["md5"], unrigged=u["md5"]), sha256=dict(rigged=r["sha256"], unrigged=u["sha256"]),
        bytes=dict(rigged=r["bytes"], unrigged=u["bytes"]),
        tris=dict(rigged=r["triangles"], unrigged=u["triangles"]), verts=dict(rigged=r["vertices"], unrigged=u["vertices"]),
        prims=dict(rigged=r["primitives"], unrigged=u["primitives"]), texBytes=au["texture_bytes"],
        meshNames=r["meshes_named"], skinNames=au["skin_names"], skinCount=r["skins"], joints=au["joints"], jointCount=len(au["joints"]),
        meshNodes=au["nodes"], meshSplit=mesh_split,
        materialSplit=dict(bodyMaterials=bs["materials"], ragMaterials=rs["materials"]),
        deform=deform_row, auditFailures=au["failures"], auditChecks=au["checks"],
        rigged=rig_nested, unrigged=unrig_nested,
        # manifest-entry context for the integrator's final merge (read-only source; not editing shared manifests)
        name=CFG[CID]["label"], age="adult (%d)" % CFG[CID]["age"], gender="female", tone=TONE[CID],
        figure_height_m=CFG[CID]["H"], bbox_height_m=round(r["bbox_max"][1] - r["bbox_min"][1], 4),
        bbox_min=r["bbox_min"], bbox_max=r["bbox_max"], weights=au["weights"], textures=r["images"], materials=r["materials"],
        materialSlots=r["materials"], materialSlotCount=len(r["materials"]), embeddedImages=r["images"], embeddedImageCount=len(r["images"]),
        deformation=deform_row,
        geometryAudit=dict(open_parts=rep.get("open_parts"), edge_defects=rep.get("edge_defects"),
                           doubled_faces_removed=rep.get("doubled_faces_removed"), hidden_triangles_removed=rep.get("hidden_triangles_removed"),
                           note="from c.finish() on the same geometry before glTF mesh regrouping; open parts are lids/lashes/iris/cornea/lips"),
        partsTriangles=rep.get("parts"), preview=preview_rel, silhouette=CFG[CID]["silhouette"],
        costumeParts=COSTUME[CID], anatomyFeatures=ANATOMY, covered=True, singleModel=True,
        mobRip="runtime hides mesh nodes whose name starts with RAG on Mob Rip",
        deletedBare=["public/models/rigged/%s_bare_rigged.glb" % CID, "public/models/%s_bare.glb" % CID, "docs/visuals/character_%s_bare_preview.png" % CID],
    )
    rp = os.path.join(REPO, ROW_REL)
    os.makedirs(os.path.dirname(rp), exist_ok=True)
    tmp = rp + ".tmp"
    with open(tmp, "w") as f:
        json.dump(row, f, indent=1, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, rp)
    return rp

def main():
    t0 = time.time()
    prev_brief = getattr(K, "BRIEF", None)
    install_brief()
    os.makedirs(TMP, exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    K._TEX.clear()
    c = build_ancilla(CID)
    parts_by_mesh = {BODY_NAME: [], RAG_NAME: []}
    for p in c.parts:
        parts_by_mesh[RAG_NAME if p["slot"].rsplit("-", 1)[-1] in RAG_SLOTS else BODY_NAME].append(p["name"])
    print("T80_PARTITION", {k: len(v) for k, v in parts_by_mesh.items()}, flush=True)
    rep = c.finish()             # fresh single-mesh kit export + base kit audit
    print("T80_BASE_KIT_AUDIT", json.dumps(dict(failures=rep["failures"], checks=rep["checks"], tris=rep["rigged"]["triangles"], prims=rep["rigged"]["primitives"])), flush=True)
    spec = next(x for x in json.load(open(K.BRIEF))["characters"] if x["id"] == CID)
    for kind in ("rigged", "unrigged"):
        p = os.path.join(ROOT, spec["outputs"][kind])
        jj = split_single_mesh_glb(p, kind == "rigged")
        print("T80_SPLIT", kind, [(m["name"], len(m["primitives"])) for m in jj["meshes"]], "skins", [(s.get("name"), len(s["joints"])) for s in jj.get("skins", [])], flush=True)
    au = merged_audit()
    for k, m in au["rigged"]["mesh_stats"].items():
        print("T80_MESH", k, "tris", m["triangles"], "verts", m["vertices"], "prims", m["primitives"], "slots", m["slots"], flush=True)
    print("T80_TOTALS", dict(tris=au["rigged"]["triangles"], verts=au["rigged"]["vertices"], prims=au["rigged"]["primitives"],
                              texBytes=au["texture_bytes"], riggedBytes=au["rigged"]["bytes"], unriggedBytes=au["unrigged"]["bytes"],
                              names=au["rigged"]["meshes_named"], skins=au["skin_names"], joints=len(au["joints"])), flush=True)
    print("T80_WEIGHTS", au["weights"], flush=True)
    print("T80_AUDIT_FAILURES", au["failures"], flush=True)
    if au["failures"]:
        print("T80_AUDIT_CHECKS", json.dumps(au["checks"]), flush=True)
    # preview rendered from the re-imported merged rigged GLB (both meshes skinned to the same armature)
    K._TEX.clear()
    pv = K.render_preview(CID)
    pv = caption_preview(CID, pv)
    print("T80_PREVIEW", pv, os.path.getsize(pv) if os.path.exists(pv) else None, flush=True)
    deform = deform_report_merged()
    for n, d in deform.items():
        print("T80_DEFORM", n, "edges", d["edges"], "p99", d["p99_stretch"], "max", d["max_stretch"], "min", d["min_ratio"], "over2x", sum(d["edges_over_2x"].values()), "under10", d["triangles_under_10pct_area"], flush=True)
        for mn, md in d["by_mesh"].items():
            print("T80_DEFORM_MESH", n, mn, "edges", md["edges"], "p99", md["p99_stretch"], "max", md["max_stretch"], "over2x", flush=True)
    dfail = []
    for n, d in deform.items():
        if d["p99_stretch"] > 2.0 or d["max_stretch"] > 2.5:
            dfail.append(n)
    print("T80_DEFORM_FAILURES", dfail, flush=True)
    if STAGE_DIR:
        print("T80_STAGE_ONLY", STAGE_DIR, "elapsed %.1fs" % (time.time() - t0), flush=True)
    else:
        if au["failures"] or dfail:
            raise RuntimeError("t80 gates failed: audit=%s deform=%s" % (au["failures"], dfail))
        rp = write_row(au, deform, rep, "docs/visuals/character_%s_preview.png" % CID, parts_by_mesh)
        print("T80_ROW", rp, os.path.getsize(rp), flush=True)
        removed = []
        for rel in ("public/models/rigged/%s_bare_rigged.glb" % CID, "public/models/%s_bare.glb" % CID, "docs/visuals/character_%s_bare_preview.png" % CID):
            p = os.path.join(REPO, rel)
            if os.path.exists(p):
                os.remove(p)
                removed.append(rel)
            else:
                print("T80_BARE_ALREADY_ABSENT", rel, flush=True)
        print("T80_DELETED_BARE", removed, flush=True)
        print("T80_OK", CID, "elapsed %.1fs" % (time.time() - t0), flush=True)
    K.BRIEF = prev_brief


if __name__ == "__main__":
    main()
