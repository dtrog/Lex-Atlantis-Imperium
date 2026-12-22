# ============================================================================
# PART: 00_header_texture.py
# ============================================================================
"""Build The Carnifex Imperii — the Executioner office hero character (GLB + preview).

Asset:   Executioner — Carnifex Imperii   ->  public/models/executioner_carnifex_imperii.glb
Brief:   W8-D3 / Team task-44; portrait plate
         src/assets/images/office_executioner_carnifex_imperii.jpg.

The figure: a huge (2.06 m to the helmet crown, 2.134 m overall including the axe poll spike) armored headsman in blackened steel — a segmented
lame cuirass over a charcoal mail foundation, layered lamellar skirt with long
umber leather pteruges, four-tiered heavy pauldrons with brass edge trims,
steel gauntlets, greaves and poleyns, an oxblood cloak with a high collar and a
round brass clasp on a chain, a stern brass face-mask (heavy brow, dark almond
eye-holes, moustache, pointed bronze beard) under a black steel helmet, and a
tall bearded crescent axe with a bright polished edge and an oxblood-wrapped
haft held diagonally across the body (right hand high at the chest, left hand low at the left hip).
The cuirass sternum carries a round bronze eagle-and-laurel medallion: one 512 px
JPEG texture generated in-process from a crop of public/textures/gilded_bronze.jpg
and embedded in the GLB.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/executioner_carnifex_imperii.py",
                preload="workflow.audit",
                workdir="<repo>", outdir="artifacts/executioner-run")

Deterministic: no randomness, no network.  Every mesh object is a closed manifold
shell named GEO-EX-CNF-...; rigid parts overlap at joints by design (same
convention as scripts/blender/chancery_scribe.py, aether_flamen.py et al.), while
every single mesh is watertight, consistently outward-facing and free of
self-intersections (audit API, preload `workflow.audit`).  The character is a
static display model: no armature / skin / animation.  The axe is a separate
group of objects (prefix `GEO-EX-CNF-axe-...`) so a consumer could parent it to
a hand bone at runtime.

Authoring axes: Blender Z-up, character faces -Y, +X is the character's left;
origin at the ground-centre between the boots (z = 0).  The glTF export (+Y up)
maps Blender (x, y, z) -> glTF (x, z, -y): the character faces glTF +Z.

Environment switches (iteration only; leave unset for the delivery run):
    EXEC_DRAFT=1          fast 800 px / 24-sample draft into artifacts/executioner-draft/
    EXEC_LABEL=<name>     draft file stem (default "draft")
    EXEC_CAM=x,y,z        override the camera direction (target -> camera)
"""

import hashlib
import json
import math
import os
import struct
import tempfile
import time
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "executioner_carnifex_imperii"
TITLE = "The Carnifex Imperii — Executioner of the Lex Atlantis"
COLLECTION = "COL_EX_CARNIFEX"
GLB_REL = "public/models/executioner_carnifex_imperii.glb"
PREVIEW_REL = "docs/visuals/character_executioner_preview.png"
TEXTURE_REL = "scripts/blender/textures/char_executioner_eagle_512.jpg"
TEXTURE_SRC_REL = "public/textures/gilded_bronze.jpg"
SOURCE_ART_REL = "src/assets/images/office_executioner_carnifex_imperii.jpg"
TEXTURE_CROP = (150, 140, 264, 264)   # x, y (from top-left), w, h of the eagle medallion
TEXTURE_SIZE = 512
TEXTURE_QUALITY = 82
TEXTURE_ZIP_BOUND = 150_000           # enlarge the bbox so the embedded JPEG is the only bufferView cargo

DRAFT = os.environ.get("EXEC_DRAFT", "").strip() == "1"
LABEL = os.environ.get("EXEC_LABEL", "draft").strip() or "draft"
DRAFT_DIR = ROOT / "artifacts" / "executioner-draft"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

# Hero camera: three-quarter from the character's right/front (-X, -Y, above), so the
# crescent axe (held on that side) and the face-mask both read.
CAMERA_DIRECTION = tuple(
    float(v) for v in os.environ.get("EXEC_CAM", "-0.40,-1.0,0.215").split(",")
)
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 2.134

# Axe geometry: butt (A) near the left hip, socket (B) high on the right.
AXE_A = Vector((0.40, -0.275, 0.94))
AXE_B = Vector((-0.50, -0.240, 1.97))


# ---------------------------------------------------------------------------
# Textures (cropped in-process with bpy + numpy, embedded as JPEG)
# ---------------------------------------------------------------------------


def make_eagle_texture():
    import numpy as np

    src = ROOT / TEXTURE_SRC_REL
    out_path = ROOT / TEXTURE_REL
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img = bpy.data.images.load(str(src), check_existing=False)
    W, H = img.size
    buf = np.empty(W * H * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    arr = buf.reshape(H, W, 4)
    x0, y0, cw, ch = TEXTURE_CROP
    r0 = H - (y0 + ch)
    sub = np.ascontiguousarray(arr[r0:r0 + ch, x0:x0 + cw, :])
    bpy.data.images.remove(img)
    gen = bpy.data.images.new("EX_CNF_EAGLE_SRC", width=cw, height=ch, alpha=False)
    gen.colorspace_settings.name = "sRGB"
    gen.pixels.foreach_set(sub.reshape(-1))
    gen.update()
    if (cw, ch) != (TEXTURE_SIZE, TEXTURE_SIZE):
        gen.scale(TEXTURE_SIZE, TEXTURE_SIZE)
    gen.file_format = "JPEG"
    try:
        gen.save(filepath=str(out_path), quality=TEXTURE_QUALITY)
    except TypeError:
        gen.save()
    bpy.data.images.remove(gen)
    out = bpy.data.images.load(str(out_path), check_existing=False)
    out.name = "EX-CNF-EagleBronze"
    out.colorspace_settings.name = "sRGB"
    print("TEXTURE_CROP", TEXTURE_REL, TEXTURE_CROP, "size", tuple(out.size),
          "bytes", out_path.stat().st_size)
    return out


def texture_material(name, image, metallic, roughness):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        bpy.data.materials.remove(existing)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Linear"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def uv_planar_xy(obj):
    """Planar U/V over the local X/Y extents (the medallion lies in local XY)."""
    me = obj.data
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    x0, x1 = min(xs), max(xs)
    y0, y1 = min(ys), max(ys)
    uvl = me.uv_layers.new(name="UVMap").data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvl[li].uv = ((co.x - x0) / max(1e-9, x1 - x0), (co.y - y0) / max(1e-9, y1 - y0))

# ============================================================================
# PART: 02_build.py
# ============================================================================


# ---------------------------------------------------------------------------
# Executioner-specific helpers
# ---------------------------------------------------------------------------


def wrap_sheet_s(label, rows, a0, a1, cols, thick, mat, *, cx=0.0, s=1.0, smooth=True,
                 bulge=1.0, scallops=0, scallop_depth=0.0, scallop_rows=1,
                 fold_count=0.0, fold_phase=0.0):
    """Arc of ellipse rings around Z (row = z, rx, ry[, cy[, fold_amp]]).

    `s=-1` mirrors the arc in X (used for the right-hand side of the figure).
    `scallops` cuts the lower row(s) into a zig-zag lamellar edge; `fold_count`
    modulates the radius with cloth folds.
    """
    outer, inner = [], []
    R = len(rows)
    for ri, row in enumerate(rows):
        z, rx, ry = row[0], row[1], row[2]
        cy = row[3] if len(row) > 3 else 0.0
        amp = row[4] if len(row) > 4 else 0.0
        o_row, i_row = [], []
        for c in range(cols):
            f = c / float(cols - 1)
            a = math.radians(a0 + (a1 - a0) * f)
            sa, ca = math.sin(a), math.cos(a)
            rr = bulge
            if amp:
                rr = bulge * (1.0 + amp * (math.sin(2.0 * math.pi * f * fold_count + fold_phase)
                                            + 0.35 * math.sin(4.0 * math.pi * f * fold_count + fold_phase * 1.7)))
            dz = 0.0
            if scallops and ri >= R - scallop_rows:
                ph = f * scallops
                tri = 1.0 - abs(2.0 * (ph - math.floor(ph)) - 1.0)
                dz = -scallop_depth * tri * (1.0 if ri == R - 1 else 0.55)
            ox = cx + rx * sa * rr
            oy = cy - ry * ca * rr
            ix = cx + max(rx - thick, 0.02) * sa * rr
            iy = cy - max(ry - thick, 0.02) * ca * rr
            o_row.append((s * ox, oy, z + dz))
            i_row.append((s * ix, iy, z + dz))
        outer.append(o_row)
        inner.append(i_row)
    return sheet(label, outer, inner, mat, smooth=smooth)


def apply_frame(start, origin, ex, ey, ez):
    """Left-multiply every object created since index `start` by a local frame."""
    M = Matrix(((ex.x, ey.x, ez.x, origin[0]),
                (ex.y, ey.y, ez.y, origin[1]),
                (ex.z, ey.z, ez.z, origin[2]),
                (0.0, 0.0, 0.0, 1.0)))
    for obj in _ACTIVE.objects[start:]:
        obj.matrix_basis = M @ obj.matrix_basis


def apply_matrix(start, M):
    for obj in _ACTIVE.objects[start:]:
        obj.matrix_basis = M @ obj.matrix_basis


def _tag(s):
    return "L" if s > 0 else "R"


# Torso radius profile: z -> (rx, ry) of the charcoal-foundation ellipse.
_TORSO = [(1.06, 0.200, 0.148), (1.18, 0.226, 0.164), (1.30, 0.258, 0.185),
          (1.42, 0.290, 0.208), (1.52, 0.315, 0.226), (1.60, 0.322, 0.230),
          (1.66, 0.300, 0.218), (1.70, 0.245, 0.190), (1.74, 0.180, 0.150)]


def torso_r(z):
    if z <= _TORSO[0][0]:
        return _TORSO[0][1], _TORSO[0][2]
    for i in range(len(_TORSO) - 1):
        z0, x0, y0 = _TORSO[i]
        z1, x1, y1 = _TORSO[i + 1]
        if z <= z1:
            t = (z - z0) / (z1 - z0)
            return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
    return _TORSO[-1][1], _TORSO[-1][2]


def _trow(z, extra=0.0, amp=0.0, cy=0.0):
    rx, ry = torso_r(z)
    return (z, rx + extra, ry + extra, cy, amp)


# ---------------------------------------------------------------------------
# Materials (16 procedural PBR + 1 texture material = 17)
# ---------------------------------------------------------------------------


def make_materials():
    m = {
        "steel": _new_material("MAT-EX-CNF-SteelBlack", (0.030, 0.034, 0.042), 0.90, 0.38),
        "steel_hi": _new_material("MAT-EX-CNF-SteelPolished", (0.105, 0.118, 0.135), 0.95, 0.28),
        "steel_edge": _new_material("MAT-EX-CNF-SteelEdge", (0.680, 0.710, 0.760), 0.96, 0.16),
        "steel_dull": _new_material("MAT-EX-CNF-SteelDull", (0.050, 0.055, 0.065), 0.86, 0.46),
        "brass": _new_material("MAT-EX-CNF-BrassMask", (0.560, 0.400, 0.145), 0.92, 0.27),
        "brass_hi": _new_material("MAT-EX-CNF-BrassBright", (0.780, 0.560, 0.220), 0.95, 0.22),
        "brass_patina": _new_material("MAT-EX-CNF-BrassPatina", (0.235, 0.165, 0.062), 0.88, 0.42),
        "brass_dark": _new_material("MAT-EX-CNF-BrassDark", (0.115, 0.082, 0.034), 0.80, 0.52),
        "oxblood": _new_material("MAT-EX-CNF-OxbloodCloth", (0.135, 0.015, 0.019), 0.0, 0.72),
        "oxblood_dark": _new_material("MAT-EX-CNF-OxbloodDeep", (0.048, 0.006, 0.009), 0.0, 0.82),
        "wrap": _new_material("MAT-EX-CNF-OxbloodHaftWrap", (0.150, 0.032, 0.022), 0.0, 0.56),
        "wrap_dark": _new_material("MAT-EX-CNF-HaftCordDark", (0.052, 0.014, 0.010), 0.0, 0.60),
        "umber": _new_material("MAT-EX-CNF-UmberLeather", (0.086, 0.046, 0.021), 0.0, 0.62),
        "leather": _new_material("MAT-EX-CNF-LeatherBlack", (0.018, 0.013, 0.010), 0.0, 0.55),
        "mail": _new_material("MAT-EX-CNF-MailCharcoal", (0.020, 0.022, 0.026), 0.45, 0.60),
        "hole": _new_material("MAT-EX-CNF-EyeSocket", (0.003, 0.003, 0.004), 0.0, 0.75),
    }
    return m


# ---------------------------------------------------------------------------
# Legs: sabatons, greaves, poleyns, cuisses, tassets
# ---------------------------------------------------------------------------


def build_legs(m):
    for s in (1, -1):
        tag = _tag(s)
        fx = 0.185 * s
        fy = -0.020 if s > 0 else 0.030
        yaw = 0.12 * s

        # --- boot / sabaton -------------------------------------------------
        box("%s-sole" % tag, (0.176, 0.36, 0.050), (fx, fy - 0.070, 0.025), m["leather"],
            rot=(0, 0, yaw), bevel=0.022, segments=2)
        box("%s-heel" % tag, (0.130, 0.090, 0.055), (fx, fy + 0.085, 0.028), m["leather"],
            rot=(0, 0, yaw), bevel=0.015, segments=1)
        loft("%s-boot" % tag, [
            (0.045, 0.079, 0.160, fx, fy - 0.065, 0.78),
            (0.085, 0.086, 0.168, fx, fy - 0.068, 0.80),
            (0.125, 0.084, 0.150, fx, fy - 0.045, 0.82),
            (0.160, 0.076, 0.112, fx, fy - 0.010, 0.85),
            (0.185, 0.070, 0.086, fx, fy + 0.004, 0.90),
        ], m["steel"], segs=14, smooth=True)
        ellipsoid("%s-sabaton" % tag, (0.083, 0.090, 0.064), (fx, fy - 0.170, 0.092),
                  m["steel_hi"], segs=12, rings=5)
        ellipsoid("%s-instep" % tag, (0.078, 0.052, 0.030), (fx, fy - 0.085, 0.152),
                  m["steel_hi"], segs=10, rings=4)
        cuff("%s-ankle-cuff" % tag, (fx, fy + 0.004, 0.185), (0, 0, 1), 0.068, 0.019,
             m["steel_hi"], major_seg=12, minor_seg=5)
        box("%s-heel-spur" % tag, (0.050, 0.035, 0.055), (fx, fy + 0.118, 0.078),
            m["steel_hi"], bevel=0.012, segments=1)

        # --- greave + knee cop ----------------------------------------------
        ax, ay = fx, fy + 0.004
        kx, ky = 0.170 * s, ay - 0.035
        hx, hy = 0.150 * s, ay - 0.005
        loft("%s-greave" % tag, [
            (0.175, 0.071, 0.082, ax, ay + 0.004, 0.90),
            (0.260, 0.076, 0.090, ax, ay - 0.004, 0.88),
            (0.360, 0.090, 0.104, ax, ay + 0.002, 0.86),
            (0.460, 0.097, 0.103, ax, ky - 0.004, 0.86),
            (0.535, 0.096, 0.100, kx, ky, 0.88),
        ], m["steel"], segs=14, smooth=True)
        leaf("%s-greave-ridge" % tag, (ax, ay - 0.078, 0.200), (kx * 0.99, ky - 0.096, 0.515),
             0.045, 0.045, m["steel_hi"], normal=(0, -1, 0), widest=0.46)
        leaf("%s-greave-gilt" % tag, (ax, ay - 0.090, 0.260), (kx * 0.99, ky - 0.110, 0.470),
             0.016, 0.018, m["brass_patina"], normal=(0, -1, 0), widest=0.5)
        ellipse_band("%s-greave-band" % tag, 0.101, 0.106, 0.012, m["brass_patina"],
                     loc=(kx, ky, 0.530), major_seg=16, minor_seg=5)
        ellipsoid("%s-knee-cop" % tag, (0.098, 0.104, 0.098), (kx, ky - 0.018, 0.575),
                  m["steel_hi"], segs=14, rings=6)
        leaf("%s-knee-fin" % tag, (kx, ky - 0.075, 0.600), (kx, ky - 0.092, 0.700),
             0.040, 0.030, m["steel"], normal=(0, -1, 0), widest=0.5)
        ellipse_band("%s-knee-band" % tag, 0.096, 0.100, 0.013, m["steel_hi"],
                     loc=(kx, ky, 0.515), major_seg=14, minor_seg=5)

        # --- cuisse + outer tasset -------------------------------------------
        loft("%s-cuisse" % tag, [
            (0.600, 0.100, 0.104, kx, ky - 0.004, 0.90),
            (0.680, 0.113, 0.118, kx * 0.97, ky + 0.004, 0.90),
            (0.790, 0.128, 0.134, hx * 0.95 + 0.006 * s, hy, 0.90),
            (0.900, 0.137, 0.143, hx * 0.98, hy + 0.004, 0.90),
            (0.985, 0.128, 0.132, hx, hy, 0.90),
        ], m["steel"], segs=14, smooth=True)
        ellipse_band("%s-cuisse-lame-a" % tag, 0.120, 0.126, 0.013, m["steel_hi"],
                     loc=(kx * 0.97, ky + 0.002, 0.685), major_seg=14, minor_seg=5)
        ellipse_band("%s-cuisse-lame-b" % tag, 0.135, 0.140, 0.012, m["steel_dull"],
                     loc=(hx * 0.97, hy + 0.002, 0.860), major_seg=14, minor_seg=5)
        wrap_sheet_s("%s-tasset" % tag, [
            (0.965, 0.150, 0.160, hy + 0.002, 0.0),
            (0.880, 0.162, 0.170, hy + 0.004, 0.0),
            (0.780, 0.170, 0.176, hy + 0.004, 0.0),
            (0.715, 0.163, 0.168, hy + 0.002, 0.0),
        ], 38.0, 142.0, 7, 0.018, m["steel_hi"], cx=hx, s=s,
            scallop_depth=0.028, scallops=3, smooth=True)
        ellipse_band("%s-thigh-strap" % tag, 0.139, 0.145, 0.011, m["leather"],
                     loc=(hx * 0.98, hy + 0.002, 0.955), major_seg=14, minor_seg=5)


# ---------------------------------------------------------------------------
# Hips: lamellar skirt, leather pteruges, belt and buckle
# ---------------------------------------------------------------------------


def build_skirt(m):
    loft("underskirt", [
        (0.760, 0.213, 0.168, 0.0, 0.010, 0.92),
        (0.880, 0.222, 0.170, 0.0, 0.008, 0.92),
        (0.980, 0.214, 0.162, 0.0, 0.004, 0.92),
        (1.060, 0.205, 0.156, 0.0, 0.000, 0.92),
    ], m["mail"], segs=18, smooth=True)

    # two overlapping lamellar tiers with zig-zag scalloped lower edges
    wrap_sheet_s("lamellar-tier-1", [
        (1.055, 0.222, 0.166, 0.0, 0.0),
        (1.005, 0.236, 0.178, 0.0, 0.0),
        (0.955, 0.250, 0.188, 0.0, 0.0),
    ], -176.0, 176.0, 41, 0.014, m["steel_dull"], scallop_depth=0.030, scallops=20, smooth=True)
    wrap_sheet_s("lamellar-tier-2", [
        (0.992, 0.232, 0.174, 0.0, 0.0),
        (0.945, 0.246, 0.185, 0.0, 0.0),
        (0.895, 0.262, 0.197, 0.0, 0.0),
    ], -176.0, 176.0, 41, 0.014, m["steel_hi"], scallop_depth=0.032, scallops=20, smooth=True)

    # 13 oxblood-umber leather pteruges across the front and flanks
    for i in range(13):
        a_deg = -72.0 + 12.0 * i
        a = math.radians(a_deg)
        L = 0.300 - 0.036 * abs(a_deg) / 72.0 - (0.014 if i % 2 else 0.0)
        rx0, ry0 = 0.258, 0.195
        ox = (rx0 + 0.016) * math.sin(a)
        oy = -(ry0 + 0.016) * math.cos(a)
        oz = 0.948 - L * 0.5 - 0.021
        tilt = -0.11
        R = Euler((tilt, 0.0, a), "XYZ").to_matrix()
        box("pteruges-%02d" % i, (0.047, 0.017, L), (ox, oy, oz), m["umber"],
            rot=(tilt, 0, a), bevel=0.006, segments=1)
        tip = Vector((ox, oy, oz)) + R @ Vector((0.0, -0.013, -L * 0.5 + 0.040))
        ellipsoid("pteruges-stud-%02d" % i, (0.011, 0.011, 0.011), tuple(tip),
                  m["brass_patina"], segs=8, rings=3)
        band = Vector((ox, oy, oz)) + R @ Vector((0.0, 0.0, -L * 0.5 + 0.006))
        box("pteruges-tip-%02d" % i, (0.050, 0.021, 0.022), tuple(band), m["brass_dark"],
            rot=(tilt, 0, a), bevel=0.006, segments=1)

    # belt
    loft("belt", [
        (1.045, 0.230, 0.175, 0.0, 0.0, 0.92),
        (1.065, 0.240, 0.184, 0.0, 0.0, 0.92),
        (1.100, 0.238, 0.182, 0.0, 0.0, 0.92),
        (1.115, 0.226, 0.172, 0.0, 0.0, 0.92),
    ], m["leather"], segs=20, smooth=True)
    ellipse_band("belt-band-top", 0.239, 0.183, 0.008, m["brass_patina"], loc=(0, 0, 1.100),
                 major_seg=22, minor_seg=4)
    ellipse_band("belt-band-bot", 0.236, 0.180, 0.008, m["brass_patina"], loc=(0, 0, 1.052),
                 major_seg=22, minor_seg=4)
    box("buckle-plate", (0.135, 0.030, 0.105), (0, -0.186, 1.078), m["steel_hi"],
        bevel=0.008, segments=1)
    revolve("buckle-disc", [(0.0, 0.024), (0.034, 0.024), (0.046, 0.012), (0.050, 0.0)],
            m["brass"], segs=18, loc=(0, -0.205, 1.078), rot=(math.pi / 2, 0, 0), smooth=True)
    ellipsoid("buckle-boss", (0.022, 0.022, 0.014), (0, -0.232, 1.078), m["brass_hi"],
              segs=10, rings=4)
    for k, deg in enumerate((-80, -52, -26, 26, 52, 80)):
        a = math.radians(deg)
        ellipsoid("belt-stud-%d" % k, (0.013, 0.013, 0.013),
                  (0.239 * math.sin(a), -0.183 * math.cos(a) - 0.004, 1.078),
                  m["brass_patina"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Torso: foundation, lame abdomen, cuirass, eagle medallion, sash + clasp
# ---------------------------------------------------------------------------


def build_torso(m):
    # charcoal foundation
    loft("torso-core", [_trow(z, 0.0) for z in (1.06, 1.20, 1.35, 1.50, 1.60, 1.66, 1.70, 1.74)],
         m["mail"], segs=18, smooth=True)

    # 4 overlapping abdominal lames
    bands = [(1.105, 1.200), (1.185, 1.280), (1.265, 1.360), (1.345, 1.440)]
    for i, (z0, z1) in enumerate(bands):
        d = z0 - z1
        rows = [
            _trow(z0, 0.012),
            _trow(z0 - 0.28 * d, 0.020),
            _trow(z0 - 0.72 * d, 0.028),
            _trow(z1, 0.036),
        ]
        wrap_sheet_s("abdominal-lame-%d" % (i + 1), rows, -104.0, 104.0, 17, 0.018,
                     m["steel"] if i % 2 else m["steel_dull"], smooth=True)

    # cuirass breastplate
    wrap_sheet_s("cuirass-chest", [
        _trow(1.445, 0.026), _trow(1.500, 0.030), _trow(1.560, 0.032),
        _trow(1.620, 0.032), _trow(1.670, 0.028), _trow(1.705, 0.022), _trow(1.735, 0.012),
    ], -103.0, 103.0, 23, 0.022, m["steel"], smooth=True)
    wrap_sheet_s("cuirass-trim-low", [
        _trow(1.448, 0.034), _trow(1.462, 0.036),
    ], -103.0, 103.0, 17, 0.022, m["brass_patina"], smooth=True)
    wrap_sheet_s("cuirass-trim-high", [
        _trow(1.702, 0.030), _trow(1.722, 0.026),
    ], -103.0, 103.0, 17, 0.022, m["brass_patina"], smooth=True)
    # back plate
    wrap_sheet_s("back-plate", [
        _trow(1.445, 0.024), _trow(1.500, 0.028), _trow(1.560, 0.030),
        _trow(1.620, 0.030), _trow(1.670, 0.026), _trow(1.705, 0.020), _trow(1.735, 0.010),
    ], 103.0, 257.0, 15, 0.020, m["steel_dull"], smooth=True)

    # sculpted pectoral plates
    for s in (1, -1):
        ellipsoid("pectoral-%s" % _tag(s), (0.110, 0.048, 0.082), (s * 0.120, -0.208, 1.565),
                  m["steel_hi"], segs=12, rings=5, rot=(0.0, 0.0, -0.22 * s))

    # round eagle-and-laurel sternum medallion (textured, planar UV in local XY)
    med = revolve("sternum-medallion", [
        (0.0, 0.014), (0.040, 0.012), (0.075, 0.007), (0.096, 0.002), (0.102, 0.0),
    ], m["eagle"], segs=24, loc=(0.0, -0.262, 1.580), rot=(math.pi / 2, 0, 0), smooth=True)
    uv_planar_xy(med)
    torus("medallion-rim", 0.102, 0.013, m["brass"], loc=(0.0, -0.262, 1.580),
          rot=(math.pi / 2, 0, 0), major_seg=24, minor_seg=5)
    for k, deg in enumerate((30, 90, 150, 210, 270, 330)):
        a = math.radians(deg)
        ellipsoid("medallion-rivet-%d" % k, (0.008, 0.008, 0.008),
                  (0.102 * math.cos(a), -0.270, 1.580 + 0.102 * math.sin(a)),
                  m["brass_hi"], segs=8, rings=3)

    # gorget
    loft("gorget", [
        (1.635, 0.178, 0.152, 0.0, 0.0, 0.95),
        (1.685, 0.164, 0.138, 0.0, 0.0, 0.95),
        (1.735, 0.148, 0.125, 0.0, 0.0, 0.95),
        (1.775, 0.142, 0.120, 0.0, 0.0, 0.95),
    ], m["steel"], segs=18, smooth=True)
    ellipse_band("gorget-band-top", 0.142, 0.120, 0.010, m["brass_patina"], loc=(0, 0, 1.772),
                 major_seg=18, minor_seg=4)
    ellipse_band("gorget-band-low", 0.182, 0.156, 0.010, m["brass_dark"], loc=(0, 0, 1.650),
                 major_seg=18, minor_seg=4)

    # oxblood sash from the right collarbone to the left hip
    sash_pts = [(-0.215, -0.236, 1.688), (-0.125, -0.268, 1.585), (-0.010, -0.249, 1.450),
                (0.100, -0.222, 1.300), (0.190, -0.202, 1.190), (0.228, -0.182, 1.110)]
    ribbon("oxblood-sash", sash_pts, [0.088, 0.104, 0.108, 0.104, 0.095, 0.085], 0.016,
           m["oxblood"], normal=(0, -1, 0), smooth=True)

    # round brass cloak clasp + highlight ring + boss + chain up to the collar
    revolve("cloak-clasp", [(0.0, 0.022), (0.030, 0.022), (0.040, 0.012), (0.046, 0.0)],
            m["brass"], segs=20, loc=(-0.215, -0.238, 1.688), rot=(math.pi / 2, 0, 0), smooth=True)
    torus("cloak-clasp-ring", 0.030, 0.006, m["brass_hi"], loc=(-0.215, -0.258, 1.688),
          rot=(math.pi / 2, 0, 0), major_seg=16, minor_seg=4)
    ellipsoid("cloak-clasp-boss", (0.014, 0.014, 0.012), (-0.215, -0.262, 1.688),
              m["brass_hi"], segs=10, rings=4)
    chain("clasp-chain", [(-0.200, -0.246, 1.722), (-0.165, -0.222, 1.748),
                          (-0.128, -0.198, 1.756), (-0.088, -0.176, 1.744)],
          m["brass_patina"], major=0.011, minor=0.0034, spacing=0.026, major_seg=8, minor_seg=4)


# ---------------------------------------------------------------------------
# Pauldrons: four overlapping tiers, brass trims, crest ridge, rivets
# ---------------------------------------------------------------------------


def build_pauldrons(m):
    for s in (1, -1):
        tag = _tag(s)
        cx = 0.345
        ellipsoid("%s-shoulder-core" % tag, (0.115, 0.135, 0.115), (s * 0.380, 0.0, 1.640),
                  m["mail"], segs=12, rings=5)
        tiers = [
            ("tier1", [(1.750, 0.070, 0.100, 0.0, 0.0), (1.722, 0.130, 0.150, 0.0, 0.0),
                       (1.672, 0.175, 0.182, 0.0, 0.0), (1.628, 0.190, 0.188, 0.0, 0.0)],
             9.0, 171.0, m["steel"]),
            ("tier2", [(1.668, 0.150, 0.170, 0.0, 0.0), (1.622, 0.190, 0.192, 0.0, 0.0),
                       (1.562, 0.218, 0.200, 0.0, 0.0), (1.522, 0.226, 0.200, 0.0, 0.0)],
             9.0, 171.0, m["steel_dull"]),
            ("tier3", [(1.578, 0.180, 0.186, 0.0, 0.0), (1.532, 0.216, 0.198, 0.0, 0.0),
                       (1.472, 0.232, 0.200, 0.0, 0.0), (1.425, 0.226, 0.196, 0.0, 0.0)],
             9.0, 171.0, m["steel"]),
            ("tier4", [(1.470, 0.196, 0.184, 0.0, 0.0), (1.428, 0.222, 0.190, 0.0, 0.0),
                       (1.385, 0.220, 0.184, 0.0, 0.0)],
             14.0, 166.0, m["steel_dull"]),
        ]
        for name, rows, a0, a1, mat in tiers:
            wrap_sheet_s("%s-pauldron-%s" % (tag, name), rows, a0, a1, 13, 0.022, mat,
                         cx=cx, s=s, smooth=True)
        # brass trims on the lower edge of tier 1 and tier 3
        wrap_sheet_s("%s-pauldron-trim-a" % tag,
                     [(1.630, 0.194, 0.192, 0.0, 0.0), (1.614, 0.197, 0.195, 0.0, 0.0)],
                     9.0, 171.0, 13, 0.026, m["brass_patina"], cx=cx, s=s, smooth=True)
        wrap_sheet_s("%s-pauldron-trim-b" % tag,
                     [(1.428, 0.230, 0.200, 0.0, 0.0), (1.412, 0.233, 0.203, 0.0, 0.0)],
                     9.0, 171.0, 13, 0.026, m["brass_patina"], cx=cx, s=s, smooth=True)
        # raised crest ridge on the shoulder top
        leaf("%s-pauldron-crest" % tag, (s * 0.300, 0.0, 1.752), (s * 0.475, 0.0, 1.722),
             0.105, 0.045, m["steel_hi"], normal=(0, 0, 1), widest=0.40)
        # three brass rivets on tier 1
        a_rx, a_ry = 0.155, 0.166
        for k, ang in enumerate((55.0, 90.0, 125.0)):
            ar = math.radians(ang)
            ellipsoid("%s-pauldron-rivet-%d" % (tag, k), (0.014, 0.011, 0.014),
                      (s * (cx + a_rx * math.sin(ar)), -a_ry * math.cos(ar) - 0.004, 1.695),
                      m["brass_patina"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Arms and gauntlets (hands grip the axe haft with an oriented hand frame)
# ---------------------------------------------------------------------------


def build_arms(m):
    d = (AXE_B - AXE_A)
    L = d.length
    dhat = d / L
    G_L = AXE_A + dhat * 0.25
    G_R = AXE_A + dhat * 0.60

    S_L = Vector((0.400, -0.010, 1.580))
    E_L = Vector((0.470, -0.100, 1.310))
    W_L = G_L + Vector((0.020, 0.060, 0.035))
    S_R = Vector((-0.400, -0.010, 1.580))
    E_R = Vector((-0.360, -0.200, 1.360))
    W_R = G_R + Vector((0.020, 0.060, 0.035))

    specs = [("L", 1, S_L, E_L, W_L, G_L), ("R", -1, S_R, E_R, W_R, G_R)]
    n_front = (Vector((0, -1, 0)) - dhat * Vector((0, -1, 0)).dot(dhat)).normalized()
    ex = n_front.cross(dhat).normalized()
    for tag, s, S, E, W, G in specs:
        limb("%s-upper-mail" % tag, S, E, 0.088, 0.072, m["mail"], segs=12)
        P = lambda t: S + (E - S) * t
        limb("%s-rerebrace" % tag, P(0.16), P(0.74), 0.097, 0.083, m["steel"], segs=12)
        cuff("%s-rerebrace-ring-a" % tag, P(0.20), E - S, 0.097, 0.011, m["steel_hi"],
             major_seg=12, minor_seg=4)
        cuff("%s-rerebrace-ring-b" % tag, P(0.70), E - S, 0.087, 0.010, m["brass_dark"],
             major_seg=12, minor_seg=4)
        ellipsoid("%s-elbow-cop" % tag, (0.084, 0.086, 0.082),
                  (E.x + s * 0.012, E.y + 0.035, E.z - 0.005), m["steel_hi"], segs=12, rings=5)
        leaf("%s-elbow-fin" % tag, (E.x + s * 0.050, E.y + 0.050, E.z - 0.010),
             (E.x + s * 0.105, E.y + 0.135, E.z - 0.060), 0.055, 0.028, m["steel"],
             normal=(0, 0, 1), widest=0.45)
        Q = lambda t: E + (W - E) * t
        limb("%s-vambrace" % tag, Q(0.08), Q(0.84), 0.088, 0.066, m["steel"], segs=12)
        leaf("%s-vambrace-ridge" % tag, (Q(0.18).x, Q(0.18).y - 0.075, Q(0.18).z),
             (Q(0.78).x, Q(0.78).y - 0.058, Q(0.78).z), 0.034, 0.030, m["steel_hi"],
             normal=(0, -1, 0), widest=0.5)
        cuff("%s-vambrace-ring" % tag, Q(0.48), W - E, 0.081, 0.011, m["brass_patina"],
             major_seg=12, minor_seg=4)
        limb("%s-wrist-flare" % tag, Q(0.84), Q(0.985), 0.074, 0.082, m["steel_dull"], segs=12)

        # gauntlet fist, built in the hand frame (x across haft, y front, z along haft)
        start = len(_ACTIVE.objects)
        box("%s-palm" % tag, (0.098, 0.070, 0.105), (0.0, -0.042, 0.0), m["steel_dull"],
            bevel=0.020, segments=2)
        for k, t in enumerate((-0.048, -0.016, 0.016, 0.048)):
            box("%s-finger-%d" % (tag, k), (0.076, 0.040, 0.029), (0.0, 0.030, t),
                m["steel_hi"], bevel=0.012, segments=1)
        box("%s-thumb" % tag, (0.034, 0.062, 0.036), (s * 0.058, 0.012, 0.022),
            m["steel_hi"], bevel=0.012, segments=1)
        box("%s-hand-back" % tag, (0.104, 0.030, 0.112), (0.0, -0.082, 0.0), m["steel"],
            bevel=0.008, segments=1)
        box("%s-hand-cuff-lame" % tag, (0.098, 0.062, 0.030), (0.0, -0.060, -0.075),
            m["steel_hi"], bevel=0.012, segments=1)
        apply_frame(start, G, ex, n_front, dhat)


# ---------------------------------------------------------------------------
# Head: helmet, brass stern face-mask, eye-holes, brow, beard
# ---------------------------------------------------------------------------


def build_head(m):
    limb("neck", (0.0, -0.005, 1.720), (0.0, 0.000, 1.830), 0.068, 0.064, m["mail"], segs=12)
    loft("helmet-dome", [
        (1.795, 0.100, 0.108, 0.0, 0.018, 0.92),
        (1.860, 0.107, 0.118, 0.0, 0.018, 0.92),
        (1.940, 0.108, 0.116, 0.0, 0.018, 0.92),
        (2.000, 0.094, 0.100, 0.0, 0.018, 0.92),
        (2.042, 0.066, 0.072, 0.0, 0.018, 0.92),
        (2.066, 0.030, 0.034, 0.0, 0.018, 0.92),
    ], m["steel"], segs=18, smooth=True)
    wrap_sheet_s("helmet-brow-band", [
        (1.986, 0.110, 0.121, 0.020, 0.0),
        (2.004, 0.106, 0.116, 0.020, 0.0),
        (2.016, 0.101, 0.110, 0.020, 0.0),
    ], -177.0, 177.0, 25, 0.012, m["brass"], smooth=True)
    wrap_sheet_s("helmet-neck-guard", [
        (1.900, 0.110, 0.118, 0.020, 0.0),
        (1.830, 0.104, 0.112, 0.020, 0.0),
        (1.765, 0.093, 0.100, 0.020, 0.0),
    ], 110.0, 250.0, 9, 0.012, m["steel_dull"], smooth=True)
    for s in (1, -1):
        tag = _tag(s)
        wrap_sheet_s("%s-cheek-guard" % tag, [
            (1.975, 0.110, 0.122, 0.020, 0.0),
            (1.900, 0.110, 0.120, 0.020, 0.0),
            (1.830, 0.100, 0.110, 0.020, 0.0),
            (1.785, 0.088, 0.098, 0.020, 0.0),
        ], 62.0, 116.0, 5, 0.012, m["steel_hi"], s=s, smooth=True)
        for k, yy in enumerate((-0.005, 0.060)):
            ellipsoid("%s-helmet-rivet-%d" % (tag, k), (0.012, 0.012, 0.012),
                      (s * 0.107, yy, 1.988), m["brass_patina"], segs=8, rings=3)

    # the brass face-mask
    loft("face-mask", [
        (1.742, 0.030, 0.028, 0.0, -0.064, 0.95),
        (1.768, 0.052, 0.046, 0.0, -0.060, 0.95),
        (1.800, 0.064, 0.058, 0.0, -0.056, 0.95),
        (1.840, 0.072, 0.064, 0.0, -0.050, 0.95),
        (1.885, 0.078, 0.070, 0.0, -0.044, 0.95),
        (1.925, 0.081, 0.074, 0.0, -0.040, 0.95),
        (1.956, 0.080, 0.072, 0.0, -0.036, 0.95),
        (1.986, 0.070, 0.062, 0.0, -0.034, 0.95),
        (2.004, 0.048, 0.044, 0.0, -0.034, 0.95),
    ], m["brass"], segs=18, smooth=True)
    for s in (1, -1):
        tag = _tag(s)
        # dark almond eye-holes, tilted down toward the nose
        ellipsoid("eye-hole-%s" % tag, (0.031, 0.012, 0.0170), (s * 0.037, -0.114, 1.926),
                  m["hole"], segs=12, rings=4, rot=(0.0, -0.26 * s, 0.0))
        # heavy brow ridge (frown: inner end low, outer end sweeping back)
        leaf("brow-%s" % tag, (s * 0.006, -0.122, 1.943), (s * 0.070, -0.086, 1.966),
             0.027, 0.018, m["brass_hi"], normal=(0, -1, 0), widest=0.45, smooth=True)
        # cheekbone
        ellipsoid("cheekbone-%s" % tag, (0.030, 0.012, 0.022), (s * 0.052, -0.091, 1.886),
                  m["brass_hi"], segs=12, rings=5)
        # moustache
        leaf("moustache-%s" % tag, (s * 0.004, -0.123, 1.856), (s * 0.062, -0.096, 1.838),
             0.022, 0.016, m["brass_patina"], normal=(0, -1, 0), widest=0.5, smooth=True)
        # jaw frame
        leaf("jaw-plate-%s" % tag, (s * 0.072, -0.060, 1.832), (s * 0.032, -0.098, 1.764),
             0.032, 0.018, m["brass_patina"], normal=(0, -1, 0), widest=0.45, smooth=True)
    leaf("nose-ridge", (0.0, -0.114, 1.950), (0.0, -0.166, 1.886), 0.040, 0.036,
         m["brass_hi"], normal=(0, -1, 0), widest=0.55, smooth=True)
    box("nose-base", (0.066, 0.030, 0.028), (0.0, -0.108, 1.884), m["brass"],
        bevel=0.010, segments=1)
    box("mouth-slit", (0.060, 0.014, 0.009), (0.0, -0.112, 1.838), m["hole"],
        bevel=0.003, segments=1)

    # pointed bronze beard
    loft("beard", [
        (1.800, 0.062, 0.044, 0.0, -0.088, 0.88),
        (1.755, 0.061, 0.052, 0.0, -0.096, 0.88),
        (1.715, 0.054, 0.050, 0.0, -0.100, 0.88),
        (1.680, 0.042, 0.040, 0.0, -0.098, 0.88),
        (1.648, 0.024, 0.026, 0.0, -0.094, 0.88),
        (1.620, 0.000, 0.000, 0.0, -0.090, 0.88),
    ], m["brass_patina"], segs=16, smooth=True)
    leaf("beard-strand-c", (0.0, -0.146, 1.800), (0.0, -0.110, 1.630), 0.022, 0.022,
         m["brass_hi"], normal=(0, -1, 0), widest=0.45, smooth=True)
    for s in (1, -1):
        leaf("beard-strand-%s" % _tag(s), (s * 0.034, -0.138, 1.785), (s * 0.022, -0.104, 1.662),
             0.020, 0.018, m["brass"], normal=(0, -1, 0), widest=0.45, smooth=True)


# ---------------------------------------------------------------------------
# Cloak: oxblood back sheet with folds, high collar, left-shoulder drape
# ---------------------------------------------------------------------------


def build_cloak(m):
    rows = [
        (1.700, 0.300, 0.205, 0.035, 0.000),
        (1.620, 0.360, 0.235, 0.040, 0.010),
        (1.520, 0.395, 0.262, 0.045, 0.030),
        (1.380, 0.420, 0.292, 0.050, 0.050),
        (1.220, 0.440, 0.320, 0.055, 0.062),
        (1.050, 0.462, 0.350, 0.060, 0.070),
        (0.880, 0.490, 0.375, 0.065, 0.076),
        (0.700, 0.520, 0.398, 0.070, 0.080),
        (0.520, 0.552, 0.420, 0.074, 0.080),
        (0.340, 0.582, 0.438, 0.078, 0.076),
        (0.155, 0.606, 0.452, 0.080, 0.070),
    ]
    wrap_sheet_s("cloak", rows, 97.0, 263.0, 29, 0.022, m["oxblood"], cx=0.020, s=1.0,
                 smooth=True, fold_count=4.2, fold_phase=0.5)
    wrap_sheet_s("cloak-collar", [
        (1.655, 0.262, 0.185, 0.030, 0.0),
        (1.720, 0.255, 0.195, 0.035, 0.0),
        (1.780, 0.250, 0.200, 0.045, 0.0),
        (1.825, 0.264, 0.212, 0.055, 0.0),
    ], 100.0, 260.0, 19, 0.022, m["oxblood"], cx=0.015, smooth=True)
    ribbon("cloak-shoulder-drape", [
        (0.130, -0.232, 1.665), (0.215, -0.180, 1.725), (0.285, -0.060, 1.745),
        (0.295, 0.070, 1.730), (0.270, 0.185, 1.660), (0.220, 0.240, 1.560),
    ], [0.090, 0.110, 0.115, 0.115, 0.105, 0.095], 0.030, m["oxblood"],
        normal=(0, 0, 1), smooth=True)


# ---------------------------------------------------------------------------
# The axe: oxblood-wrapped haft, bearded crescent blade, bright edge, lanyard
# ---------------------------------------------------------------------------


def build_axe(m):
    A, B = AXE_A, AXE_B
    d = B - A
    L = d.length
    dhat = d / L
    h2 = Vector((dhat.x, 0.0, dhat.z)).normalized()
    p = Vector((-h2.z, 0.0, h2.x))          # blade side: viewer-left and slightly down
    yd = (Vector((0, -1, 0)) - dhat * Vector((0, -1, 0)).dot(dhat)).normalized()
    xd = yd.cross(dhat).normalized()
    S0 = B - dhat * 0.085

    def Lpt(u, v, dy=0.0):
        return S0 + p * u + h2 * v + Vector((0.0, dy, 0.0))

    # haft + butt
    limb("axe-haft", A + dhat * 0.015, B - dhat * 0.105, 0.0205, 0.0225, m["wrap"], segs=10)
    ellipsoid("axe-butt-cap", (0.030, 0.030, 0.030), tuple(A + dhat * 0.004), m["steel_hi"],
              segs=10, rings=4)
    leaf("axe-butt-spike", tuple(A - dhat * 0.022), tuple(A - dhat * 0.110), 0.036, 0.036,
         m["steel_edge"], normal=(0, 1, 0), widest=0.4)
    # spiral cord wrap over the oxblood haft
    npts = 56
    pts = []
    for i in range(npts):
        s = 0.060 + (0.860 - 0.060) * i / (npts - 1)
        ang = 2.0 * math.pi * 15.0 * i / (npts - 1)
        pts.append(tuple(A + dhat * s + (xd * math.cos(ang) + yd * math.sin(ang)) * 0.0232))
    tube("axe-haft-helix-wrap", pts, 0.0042, m["wrap_dark"], sides=5, smooth=True)
    for k, s in enumerate((0.115, 0.400, 0.770, 0.880)):
        cuff("axe-ferrule-%d" % k, A + dhat * s, dhat, 0.0245, 0.0085,
             m["steel_hi"] if k % 2 else m["brass_patina"], major_seg=10, minor_seg=4)

    # socket
    limb("axe-socket", B - dhat * 0.185, B + dhat * 0.006, 0.036, 0.032, m["steel_hi"], segs=10)
    cuff("axe-socket-band-a", B - dhat * 0.165, dhat, 0.038, 0.0075, m["brass_patina"],
         major_seg=10, minor_seg=4)
    cuff("axe-socket-band-b", B - dhat * 0.020, dhat, 0.038, 0.0075, m["brass_patina"],
         major_seg=10, minor_seg=4)
    leaf("axe-socket-spike", tuple(B + dhat * 0.005), tuple(B + dhat * 0.080), 0.038, 0.034,
         m["steel_hi"], normal=(0, 1, 0), widest=0.4)

    # blade parts are authored in (u, v) = (blade side, along haft) and framed to world
    start = len(_ACTIVE.objects)
    blade_outline = [
        (0.010, 0.140), (0.070, 0.160), (0.165, 0.195), (0.255, 0.185),
        (0.320, 0.150), (0.365, 0.090), (0.385, 0.010), (0.380, -0.070),
        (0.350, -0.140), (0.300, -0.195), (0.225, -0.225), (0.190, -0.170),
        (0.140, -0.120), (0.060, -0.105), (0.010, -0.095),
    ]
    prism("axe-blade", blade_outline, 0.030, m["steel"], plane="XZ")
    edge_outline = [
        (0.255, 0.185), (0.320, 0.150), (0.365, 0.090), (0.385, 0.010),
        (0.380, -0.070), (0.350, -0.140), (0.300, -0.195), (0.225, -0.225),
        (0.228, -0.168), (0.262, -0.134), (0.288, -0.092), (0.306, -0.045),
        (0.312, 0.012), (0.300, 0.058), (0.270, 0.098), (0.222, 0.132),
    ]
    prism("axe-blade-edge", edge_outline, 0.046, m["steel_edge"], plane="XZ")
    cheek_outline = [
        (0.012, 0.085), (0.100, 0.105), (0.185, 0.075), (0.205, 0.015),
        (0.190, -0.045), (0.140, -0.085), (0.060, -0.075), (0.012, -0.050),
    ]
    prism("axe-blade-cheek", cheek_outline, 0.060, m["steel_hi"], plane="XZ")
    poll_outline = [(-0.012, 0.128), (-0.155, 0.175), (-0.060, 0.105), (-0.012, 0.075)]
    prism("axe-poll-spike", poll_outline, 0.032, m["steel_hi"], plane="XZ")
    apply_frame(start, S0, p, Vector((0, 1, 0)), h2)

    # brass inlay leaves on both cheeks of the blade
    for dy, nm in ((-0.032, "front"), (0.032, "back")):
        nrm = (0, -1, 0) if dy < 0 else (0, 1, 0)
        leaf("axe-inlay-%s-a" % nm, tuple(Lpt(0.050, 0.020, dy)), tuple(Lpt(0.170, 0.055, dy)),
             0.030, 0.012, m["brass"], normal=nrm, widest=0.45)
        leaf("axe-inlay-%s-b" % nm, tuple(Lpt(0.060, -0.020, dy)), tuple(Lpt(0.130, -0.025, dy)),
             0.022, 0.012, m["brass"], normal=nrm, widest=0.45)

    # steel langets down the haft from the socket
    for sy, nm in ((-1, "front"), (1, "back")):
        leaf("axe-langet-%s" % nm, (B.x - dhat.x * 0.06, B.y - dhat.y * 0.06 + sy * 0.030, B.z - dhat.z * 0.06),
             (B.x - dhat.x * 0.30, B.y - dhat.y * 0.30 + sy * 0.026, B.z - dhat.z * 0.30),
             0.028, 0.020, m["steel_hi"], normal=(0, sy, 0), widest=0.45)

    # oxblood lanyard hanging from the socket
    lan_pts, lan_w = [], []
    for i in range(13):
        t = i / 12.0
        lan_pts.append((-0.452 - 0.040 * t + 0.018 * math.sin(t * 6.0),
                        -0.284 - 0.012 * math.sin(t * 3.14159),
                        1.880 - 0.365 * t))
        lan_w.append(0.024 + 0.010 * math.sin(t * 3.14159))
    ribbon("axe-lanyard", lan_pts, lan_w, 0.010, m["oxblood"], normal=(0, -1, 0), smooth=True)
    ellipsoid("axe-lanyard-knot", (0.016, 0.016, 0.020), (-0.452, -0.284, 1.882),
              m["oxblood_dark"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Studio: cyclorama, warm/cool area lights, camera
# ---------------------------------------------------------------------------


def setup_studio(scene):
    global _ACTIVE
    prev = _ACTIVE
    col = new_collection("COL_EX_CARNIFEX_STUDIO")
    _ACTIVE = Ctx("EXSTUDIO", col, {})
    floor_mat = _new_material("MAT-EX-CNF-STUDIO-Cyc", (0.009, 0.009, 0.011), 0.15, 0.40)
    cyc = build_cyclorama("Cyc", floor_mat)
    cyc.hide_render = False

    world = bpy.data.worlds.new("EX-CNF-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.006, 0.008, 0.012, 1.0)
        bg.inputs["Strength"].default_value = 0.30

    def area(name, loc, energy, color, size):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.color = color
        data.shape = "DISK"
        data.size = size
        obj = bpy.data.objects.new(name, data)
        col.objects.link(obj)
        obj.location = loc
        return obj

    lights = {}
    lights["key"] = area("STUDIO-EX-Key", (-2.6, -3.0, 3.1), 390.0, (1.0, 0.86, 0.72), 2.2)
    lights["fill"] = area("STUDIO-EX-Fill", (2.8, -2.6, 1.9), 55.0, (0.50, 0.64, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-EX-RimWarm", (2.3, 2.2, 2.8), 520.0, (1.0, 0.66, 0.38), 1.8)
    lights["rim_cool"] = area("STUDIO-EX-RimCool", (-2.4, 2.1, 2.6), 480.0, (0.32, 0.56, 1.0), 1.8)
    lights["top"] = area("STUDIO-EX-Top", (0.2, 0.3, 4.2), 70.0, (1.0, 0.90, 0.80), 1.6)
    lights["back"] = area("STUDIO-EX-Back", (0.0, 2.4, 3.8), 24.0, (0.55, 0.62, 0.85), 2.4)
    lights["face"] = area("STUDIO-EX-FaceKey", (-0.9, -1.8, 2.15), 22.0, (1.0, 0.88, 0.72), 1.0)
    lights["axe"] = area("STUDIO-EX-AxeKey", (-1.8, -1.6, 1.9), 30.0, (0.78, 0.86, 1.0), 1.2)
    lights["low"] = area("STUDIO-EX-FloorKick", (0.6, -1.9, 0.35), 16.0, (0.75, 0.35, 0.22), 2.0)

    cam_data = bpy.data.cameras.new("STUDIO-EX-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-EX-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    studio = {"col": col, "ctx": _ACTIVE, "lights": lights, "cam": cam, "cyc": cyc}
    _ACTIVE = prev
    return studio


def position_lights(studio, height, target_z):
    k = height / 2.10
    pos = {
        "key": (-2.6, -3.0, 1.55 + 1.75 * k),
        "fill": (2.8, -2.6, 0.85 + 1.00 * k),
        "rim_warm": (2.3, 2.2, 1.40 + 1.55 * k),
        "rim_cool": (-2.4, 2.1, 1.15 + 1.40 * k),
        "top": (0.2, 0.3, 2.15 + 1.60 * k),
        "back": (0.0, 2.4, 1.95 + 1.50 * k),
        "face": (-0.9, -1.8, 2.15),
        "axe": (-1.8, -1.6, 1.9),
        "low": (0.6, -1.9, 0.35),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        if key == "face":
            look_at(obj, (0.0, -0.10, 1.89))
        elif key == "axe":
            look_at(obj, (-0.60, -0.24, 1.80))
        elif key == "low":
            look_at(obj, (0.0, -0.10, 0.70))
        else:
            look_at(obj, (0.0, 0.0, target_z * 1.0))

# ============================================================================
# PART: 01_helpers.py
# ============================================================================
# ---------------------------------------------------------------------------
# Scene / material helpers
# ---------------------------------------------------------------------------


def make_material(name, base, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*base, 1.0)
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = (*base, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission is not None:
            e_in = bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission")
            if e_in is not None:
                e_in.default_value = (*emission, 1.0)
            s_in = bsdf.inputs.get("Emission Strength")
            if s_in is not None:
                s_in.default_value = emission_strength
    return mat


def _new_material(name, base, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
    existing = bpy.data.materials.get(name)
    if existing is not None:
        bpy.data.materials.remove(existing)
    return make_material(name, base, metallic, roughness, emission, emission_strength)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = PREVIEW_SIZE
    scene.render.resolution_y = PREVIEW_SIZE
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    try:
        scene.eevee.taa_render_samples = EEVEE_SAMPLES
    except Exception as exc:  # pragma: no cover - version specific
        print("EEVEE_SAMPLES_FALLBACK", type(exc).__name__, str(exc)[:120])
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
        scene.view_settings.exposure = 0.12
    except Exception as exc:  # pragma: no cover - version specific
        print("VIEW_TRANSFORM_FALLBACK", type(exc).__name__, str(exc)[:120])
    try:
        scene.eevee.use_raytracing = True
        scene.eevee.ray_tracing_method = "SCREEN"
    except Exception as exc:  # pragma: no cover - version specific
        print("EEVEE_RT_FALLBACK", type(exc).__name__, str(exc)[:120])
    try:
        bpy.context.preferences.filepaths.save_version = 0  # no .blend1 outside the write scope
    except Exception:
        pass
    return scene


def new_collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


class Ctx:
    def __init__(self, code, collection, mats):
        self.code = code
        self.collection = collection
        self.mats = mats
        self.objects = []
        self.names = set()


_ACTIVE = None


def _uniq(label):
    ctx = _ACTIVE
    pref = ctx.code + "-"
    if label.startswith(pref):
        label = label[len(pref):]
    base = "GEO-EX-%s-%s" % (ctx.code, label)
    name = base
    i = 2
    while name in ctx.names:
        name = "%s-%d" % (base, i)
        i += 1
    ctx.names.add(name)
    return name


def _link(label, mesh, mat, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False):
    name = _uniq(label)
    mesh.name = name
    mesh.materials.clear()
    mesh.materials.append(mat)
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    _ACTIVE.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_mode = "XYZ"
    obj.rotation_euler = rot
    _ACTIVE.objects.append(obj)
    return obj


def _mesh_from(name_hint, verts, faces, mat, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False,
               triangulate_ngons=False, recalc=True):
    mesh = bpy.data.meshes.new(name_hint)
    mesh.from_pydata([tuple(float(c) for c in v) for v in verts], [],
                     [tuple(int(i) for i in f) for f in faces])
    mesh.update(calc_edges=True)
    if triangulate_ngons or recalc:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        if triangulate_ngons:
            big = [f for f in bm.faces if len(f.verts) > 4]
            if big:
                bmesh.ops.triangulate(bm, faces=big, quad_method="BEAUTY", ngon_method="EAR_CLIP")
        if recalc:
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
    return _link(name_hint, mesh, mat, loc=loc, rot=rot, smooth=smooth)


# ---------------------------------------------------------------------------
# Mesh primitive helpers (all closed shells)
# ---------------------------------------------------------------------------


def revolve(label, profile, mat, *, segs=16, sx=1.0, sy=1.0, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    """Lathe a (radius, z) profile around Z.  r == 0 makes a pole; otherwise caps."""
    verts = []
    items = []
    for r, z in profile:
        if r <= 1e-7:
            items.append(("p", len(verts)))
            verts.append((0.0, 0.0, z))
        else:
            ids = []
            for k in range(segs):
                a = 2.0 * math.pi * k / segs
                ids.append(len(verts))
                verts.append((r * sx * math.cos(a), r * sy * math.sin(a), z))
            items.append(("r", ids))
    faces = []
    for i in range(len(items) - 1):
        ka, A = items[i]
        kb, B = items[i + 1]
        if ka == "r" and kb == "r":
            for k in range(segs):
                k2 = (k + 1) % segs
                faces.append((A[k], A[k2], B[k2], B[k]))
        elif ka == "p" and kb == "r":
            for k in range(segs):
                faces.append((A, B[(k + 1) % segs], B[k]))
        elif ka == "r" and kb == "p":
            for k in range(segs):
                faces.append((A[k], A[(k + 1) % segs], B))
    if items and items[0][0] == "r":
        faces.append(tuple(reversed(items[0][1])))
    if items and items[-1][0] == "r":
        faces.append(tuple(items[-1][1]))
    return _mesh_from(label, verts, faces, mat, loc=loc, rot=rot, smooth=smooth)


def ellipsoid(label, radii, center, mat, *, segs=14, rings=6, rot=(0, 0, 0), smooth=True):
    rx, ry, rz = radii
    prof = []
    for i in range(rings + 1):
        phi = -0.5 * math.pi + math.pi * i / rings
        prof.append((max(0.0, math.cos(phi)), rz * math.sin(phi)))
    return revolve(label, prof, mat, segs=segs, sx=rx, sy=ry, loc=center, rot=rot, smooth=smooth)


def loft(label, rings, mat, *, segs=20, e=0.9, smooth=True, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Stack superellipse rings.  ring = (z, rx, ry[, cx, cy[, e]]); rx/ry == 0 makes a pole."""
    verts = []
    items = []
    for ring in rings:
        z, rx, ry = ring[0], ring[1], ring[2]
        cx = ring[3] if len(ring) > 3 else 0.0
        cy = ring[4] if len(ring) > 4 else 0.0
        ee = ring[5] if len(ring) > 5 else e
        if rx <= 1e-7 or ry <= 1e-7:
            items.append(("p", len(verts)))
            verts.append((cx, cy, z))
            continue
        ids = []
        for k in range(segs):
            a = 2.0 * math.pi * k / segs
            c, s = math.cos(a), math.sin(a)
            x = cx + rx * (1.0 if c >= 0 else -1.0) * (abs(c) ** ee)
            y = cy + ry * (1.0 if s >= 0 else -1.0) * (abs(s) ** ee)
            ids.append(len(verts))
            verts.append((x, y, z))
        items.append(("r", ids))
    faces = []
    for i in range(len(items) - 1):
        ka, A = items[i]
        kb, B = items[i + 1]
        if ka == "r" and kb == "r":
            for k in range(segs):
                k2 = (k + 1) % segs
                faces.append((A[k], A[k2], B[k2], B[k]))
        elif ka == "p" and kb == "r":
            for k in range(segs):
                faces.append((A, B[(k + 1) % segs], B[k]))
        elif ka == "r" and kb == "p":
            for k in range(segs):
                faces.append((A[k], A[(k + 1) % segs], B))
    if items[0][0] == "r":
        faces.append(tuple(reversed(items[0][1])))
    if items[-1][0] == "r":
        faces.append(tuple(items[-1][1]))
    return _mesh_from(label, verts, faces, mat, loc=loc, rot=rot, smooth=smooth)


def box(label, size, center, mat, *, rot=(0, 0, 0), bevel=0.0, segments=2, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0.0:
        try:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, offset_type="OFFSET",
                            segments=segments, profile=0.5, affect="EDGES", clamp_overlap=True)
        except Exception as exc:  # pragma: no cover - bevel is decorative
            print("BEVEL_SKIPPED", label, type(exc).__name__, str(exc)[:120])
    mesh = bpy.data.meshes.new(label)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    return _link(label, mesh, mat, loc=center, rot=rot, smooth=smooth)


def limb(label, p0, p1, r0, r1, mat, *, segs=10, smooth=True):
    a = Vector(p0)
    b = Vector(p1)
    t = (b - a)
    L = t.length
    if L < 1e-8:
        raise ValueError("limb zero length: %s" % label)
    t = t / L
    ref = Vector((0, 0, 1)) if abs(t.z) < 0.85 else Vector((0, 1, 0))
    u = t.cross(ref).normalized()
    v = t.cross(u).normalized()
    verts = []
    rings = []
    for p, r in ((a, r0), (b, r1)):
        ids = []
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            q = p + u * (math.cos(ang) * r) + v * (math.sin(ang) * r)
            ids.append(len(verts))
            verts.append(tuple(q))
        rings.append(ids)
    A, B = rings
    faces = []
    for k in range(segs):
        k2 = (k + 1) % segs
        faces.append((A[k], A[k2], B[k2], B[k]))
    faces.append(tuple(reversed(A)))
    faces.append(tuple(B))
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def torus_axes(label, center, ex, ey, ez, major, minor, mat, *, major_seg=16, minor_seg=6, smooth=True):
    cx, cy, cz = Vector(center)
    ex, ey, ez = Vector(ex), Vector(ey), Vector(ez)
    verts = []
    for i in range(major_seg):
        th = 2.0 * math.pi * i / major_seg
        ct, st = math.cos(th), math.sin(th)
        for j in range(minor_seg):
            ph = 2.0 * math.pi * j / minor_seg
            rr = major + minor * math.cos(ph)
            p = Vector((cx, cy, cz)) + ex * (rr * ct) + ey * (rr * st) + ez * (minor * math.sin(ph))
            verts.append(tuple(p))
    faces = []
    for i in range(major_seg):
        ni = (i + 1) % major_seg
        for j in range(minor_seg):
            nj = (j + 1) % minor_seg
            faces.append((i * minor_seg + j, ni * minor_seg + j, ni * minor_seg + nj, i * minor_seg + nj))
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def torus(label, major, minor, mat, *, loc=(0, 0, 0), rot=(0, 0, 0), major_seg=16, minor_seg=6, smooth=True):
    R = Euler(tuple(rot), "XYZ").to_matrix()
    return torus_axes(label, loc, R @ Vector((1, 0, 0)), R @ Vector((0, 1, 0)), R @ Vector((0, 0, 1)),
                      major, minor, mat, major_seg=major_seg, minor_seg=minor_seg, smooth=smooth)


def cuff(label, center, axis, major, minor, mat, *, major_seg=12, minor_seg=6):
    """Round torus centred on `center`, whose axis is `axis` (a cuff / band)."""
    z = Vector(axis).normalized()
    ref = Vector((0, 0, 1)) if abs(z.z) < 0.85 else Vector((0, 1, 0))
    ex = z.cross(ref).normalized()
    ey = z.cross(ex).normalized()
    return torus_axes(label, center, ex, ey, z, major, minor, mat, major_seg=major_seg, minor_seg=minor_seg)


def ellipse_band(label, rx, ry, tube, mat, *, loc=(0, 0, 0), major_seg=24, minor_seg=6, smooth=True):
    """Torus-like band with uniform tube thickness following an ellipse in XY."""
    verts = []
    for i in range(major_seg):
        th = 2.0 * math.pi * i / major_seg
        px, py = rx * math.cos(th), ry * math.sin(th)
        nx, ny = math.cos(th) / max(rx, 1e-6), math.sin(th) / max(ry, 1e-6)
        nl = math.hypot(nx, ny)
        nx, ny = nx / nl, ny / nl
        for j in range(minor_seg):
            ph = 2.0 * math.pi * j / minor_seg
            r = tube * math.cos(ph)
            verts.append((px + nx * r, py + ny * r, tube * math.sin(ph)))
    faces = []
    for i in range(major_seg):
        ni = (i + 1) % major_seg
        for j in range(minor_seg):
            nj = (j + 1) % minor_seg
            faces.append((i * minor_seg + j, ni * minor_seg + j, ni * minor_seg + nj, i * minor_seg + nj))
    return _mesh_from(label, verts, faces, mat, loc=loc, smooth=smooth)


def leaf(label, base, tip, width, thick, mat, *, normal=(0, -1, 0), widest=0.42, smooth=False):
    """Diamond/leaf prism from base to tip; width & thickness are full sizes."""
    b = Vector(base)
    tp = Vector(tip)
    d = tp - b
    L = d.length
    if L < 1e-7:
        raise ValueError("leaf zero length: %s" % label)
    d = d / L
    n = Vector(normal)
    n = n - d * n.dot(d)
    if n.length < 1e-5:
        n = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
        n = n - d * n.dot(d)
    n.normalize()
    w = d.cross(n).normalized()
    mid = b + d * (L * widest)
    hw, ht = width * 0.5, thick * 0.5
    ring = [b, mid + w * hw, tp, mid - w * hw]
    verts = [tuple(p + n * ht) for p in ring] + [tuple(p - n * ht) for p in ring]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def prism(label, outline, thick, mat, *, origin=(0, 0, 0), plane="XZ", rot=(0, 0, 0), smooth=False):
    """Extrude a (possibly concave) 2D outline.  plane XZ -> thickness along Y."""
    n = len(outline)
    ht = thick * 0.5

    def mp(u, v, w):
        if plane == "XZ":
            return (u, w, v)
        if plane == "XY":
            return (u, v, w)
        return (w, u, v)  # YZ

    verts = [mp(u, v, +ht) for u, v in outline] + [mp(u, v, -ht) for u, v in outline]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for k in range(n):
        k2 = (k + 1) % n
        faces.append((k, k2, n + k2, n + k))
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    caps = [f for f in bm.faces if len(f.verts) > 4]
    if caps:
        bmesh.ops.triangulate(bm, faces=caps, quad_method="BEAUTY", ngon_method="EAR_CLIP")
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    return _link(label, mesh, mat, loc=origin, rot=rot, smooth=smooth)


def sheet(label, outer, inner, mat, *, smooth=True):
    """Closed thick sheet from two matching R x C grids of 3D points."""
    R = len(outer)
    C = len(outer[0])
    verts = [tuple(p) for row in outer for p in row] + [tuple(p) for row in inner for p in row]

    def o(r, c):
        return r * C + c

    def i(r, c):
        return R * C + r * C + c

    faces = []
    for r in range(R - 1):
        for c in range(C - 1):
            faces.append((o(r, c), o(r, c + 1), o(r + 1, c + 1), o(r + 1, c)))
            faces.append((i(r, c), i(r + 1, c), i(r + 1, c + 1), i(r, c + 1)))
    for c in range(C - 1):
        faces.append((o(0, c), i(0, c), i(0, c + 1), o(0, c + 1)))
        faces.append((o(R - 1, c), o(R - 1, c + 1), i(R - 1, c + 1), i(R - 1, c)))
    for r in range(R - 1):
        faces.append((o(r, 0), o(r + 1, 0), i(r + 1, 0), i(r, 0)))
        faces.append((o(r, C - 1), i(r, C - 1), i(r + 1, C - 1), o(r + 1, C - 1)))
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def wrap_sheet(label, rows, a0, a1, cols, thick, mat, *, cx=0.0, smooth=True, bulge=1.0):
    """Arc of ellipse rings around Z.  rows = (z, rx, ry[, cy]); a measured from front (-Y)."""
    outer, inner = [], []
    for row in rows:
        z, rx, ry = row[0], row[1], row[2]
        cy = row[3] if len(row) > 3 else 0.0
        o_row, i_row = [], []
        for c in range(cols):
            f = c / (cols - 1)
            a = math.radians(a0 + (a1 - a0) * f)
            sa, ca = math.sin(a), math.cos(a)
            rr = 1.0 + (bulge - 1.0) * (0.5 - abs(f - 0.5))  # slight lift in the middle
            o_row.append((cx + rx * sa * rr, cy - ry * ca * rr, z))
            ix = max(rx - thick, 0.02) * sa * rr
            iy = max(ry - thick, 0.02) * ca * rr
            i_row.append((cx + rx * sa * rr - ix, cy - ry * ca * rr + iy, z))
        outer.append(o_row)
        inner.append(i_row)
    return sheet(label, outer, inner, mat, smooth=smooth)


def ribbon(label, centers, widths, thick, mat, *, normal=(0, -1, 0), smooth=True):
    centers = [Vector(c) for c in centers]
    n = Vector(normal).normalized()
    outer, inner = [], []
    for idx, c in enumerate(centers):
        if idx == 0:
            t = centers[1] - centers[0]
        elif idx == len(centers) - 1:
            t = centers[-1] - centers[-2]
        else:
            t = centers[idx + 1] - centers[idx - 1]
        t.normalize()
        w = t.cross(n)
        if w.length < 1e-6:
            w = Vector((1, 0, 0))
        w.normalize()
        wd = widths[idx] if hasattr(widths, "__len__") else widths
        h = wd * 0.5
        outer.append([tuple(c - w * h), tuple(c + w * h)])
        inner.append([tuple(c - w * h - n * thick), tuple(c + w * h - n * thick)])
    return sheet(label, outer, inner, mat, smooth=smooth)


def tube(label, points, radius, mat, *, sides=6, smooth=True):
    pts = [Vector(p) for p in points]
    clean = [pts[0]]
    for p in pts[1:]:
        if (p - clean[-1]).length > 1e-5:
            clean.append(p)
    pts = clean
    n = len(pts)
    tangents = []
    for i in range(n):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == n - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        tangents.append(t.normalized())
    ref = Vector((0, 0, 1)) if abs(tangents[0].z) < 0.9 else Vector((0, 1, 0))
    nrm = (ref - tangents[0] * ref.dot(tangents[0])).normalized()
    verts = []
    rings = []
    for i in range(n):
        t = tangents[i]
        nrm = nrm - t * nrm.dot(t)
        if nrm.length < 1e-5:
            ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((0, 1, 0))
            nrm = (ref - t * ref.dot(t)).normalized()
        nrm.normalize()
        b = t.cross(nrm).normalized()
        ids = []
        for k in range(sides):
            ang = 2.0 * math.pi * k / sides
            q = pts[i] + nrm * (math.cos(ang) * radius) + b * (math.sin(ang) * radius)
            ids.append(len(verts))
            verts.append(tuple(q))
        rings.append(ids)
    faces = []
    for i in range(n - 1):
        A, B = rings[i], rings[i + 1]
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((A[k], A[k2], B[k2], B[k]))
    faces.append(tuple(reversed(rings[0])))
    faces.append(tuple(rings[-1]))
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def _sample_polyline(points, spacing):
    pts = [Vector(p) for p in points]
    segs = []
    total = 0.0
    for a, b in zip(pts[:-1], pts[1:]):
        L = (b - a).length
        segs.append((a, b, L))
        total += L
    n = max(2, int(round(total / spacing)) + 1)
    out = []
    for i in range(n):
        d = total * i / (n - 1)
        acc = 0.0
        for a, b, L in segs:
            if d <= acc + L + 1e-9:
                out.append(a + (b - a) * ((d - acc) / L if L > 1e-9 else 0.0))
                break
            acc += L
        else:
            out.append(pts[-1])
    return out


def chain(label, points, mat, *, major=0.021, minor=0.0062, spacing=0.036, major_seg=8, minor_seg=4):
    pts = _sample_polyline(points, spacing)
    out = []
    for i, c in enumerate(pts):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == len(pts) - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        t.normalize()
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((0, 1, 0))
        u = t.cross(ref).normalized()
        v = t.cross(u).normalized()
        if i % 2 == 0:
            ex, ey, ez = t, u, v
        else:
            ex, ey, ez = t, v, u
        out.append(torus_axes("%s-%02d" % (label, i), c, ex, ey, ez, major, minor, mat,
                              major_seg=major_seg, minor_seg=minor_seg))
    return out


# ============================================================================
# PART: 03_glb_helpers.py
# ============================================================================
def _glb_doc(path):
    data = Path(path).read_bytes()
    if data[:4] != b"glTF":
        raise RuntimeError("not a GLB: %s" % path)
    jlen = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + jlen].decode("utf-8"))
    return data, doc, jlen


def embed_asset_extras(path, payload):
    data, doc, jlen = _glb_doc(path)
    ex = doc.setdefault("asset", {}).setdefault("extras", {})
    ex["executionerCarnifex"] = payload
    js = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    rest = data[20 + jlen:]
    out = bytearray()
    out += b"glTF" + struct.pack("<II", 2, 0)
    out += struct.pack("<II", len(js), 0x4E4F534A) + js
    out += rest
    struct.pack_into("<I", out, 8, len(out))
    Path(path).write_bytes(bytes(out))


def inspect_texture_embedding(path):
    data, doc, jlen = _glb_doc(path)
    views = doc.get("bufferViews", [])
    imgs = []
    for im in doc.get("images", []):
        bv = im.get("bufferView")
        imgs.append({"name": im.get("name"), "mimeType": im.get("mimeType"),
                     "bytes": views[bv]["byteLength"] if bv is not None else None,
                     "embedded": bv is not None and not im.get("uri")})
    tex_mats = []
    for mat in doc.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        if "baseColorTexture" in pbr:
            tex_mats.append({"material": mat.get("name"),
                             "texture": pbr["baseColorTexture"].get("index")})
    tc_names = []
    for node in doc.get("nodes", []):
        if "mesh" in node:
            me = doc["meshes"][node["mesh"]]
            if any("TEXCOORD_0" in p["attributes"] for p in me["primitives"]):
                tc_names.append(node.get("name"))
    return {"images": imgs, "textureCount": len(doc.get("textures", [])),
            "samplers": doc.get("samplers", []), "texturedMaterials": tex_mats,
            "meshesWithTexcoord0": len(tc_names), "texcoordMeshes": tc_names[:10],
            "allImagesEmbedded": bool(imgs) and all(i["embedded"] for i in imgs)
            and all(i.get("mimeType") in ("image/jpeg", "image/png") for i in imgs)}


def validate_glb_structure(path):
    """Independent structural read-back: header, chunk sizes, buffer views, images."""
    data, doc, jlen = _glb_doc(path)
    total = struct.unpack_from("<I", data, 8)[0]
    problems = []
    if total != len(data):
        problems.append("header length %d != file size %d" % (total, len(data)))
    rest = data[20 + jlen:]
    blen = struct.unpack_from("<I", rest, 0)[0] if len(rest) >= 8 else 0
    btype = rest[4:8] if len(rest) >= 8 else b""
    bin_data = rest[8:8 + blen] if btype == b"BIN\x00" else b""
    if len(bin_data) != blen:
        problems.append("BIN chunk length mismatch")
    bufs = doc.get("buffers", [])
    if len(bufs) != 1 or bufs[0].get("byteLength", 0) > blen:
        problems.append("buffer[0].byteLength %r > BIN chunk %d" % (bufs[0].get("byteLength") if bufs else None, blen))
    if any("uri" in b for b in bufs):
        problems.append("external buffer uri present")
    for i, bv in enumerate(doc.get("bufferViews", [])):
        off, ln = bv.get("byteOffset", 0), bv.get("byteLength", 0)
        if off + ln > len(bin_data):
            problems.append("bufferView %d out of range" % i)
    acc_types = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
    for i, ac in enumerate(doc.get("accessors", [])):
        bv = doc["bufferViews"][ac["bufferView"]]
        comp = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[ac["componentType"]]
        need = ac.get("byteOffset", 0) + ac["count"] * comp * acc_types[ac["type"]]
        if need > bv["byteLength"]:
            problems.append("accessor %d overruns bufferView" % i)
        if ac["count"] == 0:
            problems.append("accessor %d empty" % i)
    for i, im in enumerate(doc.get("images", [])):
        bv = im.get("bufferView")
        if bv is None or "uri" in im:
            problems.append("image %d not embedded" % i)
        elif not doc["bufferViews"][bv]["byteLength"] > 512:
            problems.append("image %d suspiciously small" % i)
    if any("uri" in im for im in doc.get("images", [])):
        problems.append("external image uri present")
    n_tex = len(doc.get("textures", []))
    for mat in doc.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        bct = pbr.get("baseColorTexture")
        if bct is not None and bct.get("index", -1) >= n_tex:
            problems.append("material %s texture index invalid" % mat.get("name"))
    return {"ok": not problems, "problems": problems, "glbBytes": len(data),
            "jsonChunkBytes": jlen, "binChunkBytes": blen,
            "nodes": len(doc.get("nodes", [])), "meshes": len(doc.get("meshes", [])),
            "materials": len(doc.get("materials", [])),
            "images": len(doc.get("images", [])), "textures": len(doc.get("textures", [])),
            "extensionsUsed": doc.get("extensionsUsed", []),
            "extensionsRequired": doc.get("extensionsRequired", [])}


def roundtrip_import(path):
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path))
        objs = list(bpy.context.scene.objects)
        meshes = [o for o in objs if o.type == "MESH"]
        tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
        imgs = [i.name for i in bpy.data.images if i.name not in ("Render Result", "Viewer Node")]
        mats = sorted({m.name for o in meshes for m in o.data.materials if m})
        return {"ok": True, "objects": len(objs), "meshes": len(meshes), "tris": tris,
                "materials": len(mats), "images": imgs}
    except Exception as exc:
        return {"ok": False, "error": "%s: %s" % (type(exc).__name__, exc)}

# ============================================================================
# PART: 04_lookat_cyc.py
# ============================================================================
def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()



def build_cyclorama(label, mat):
    """Seamless studio cyc: flat floor -> quarter-pipe -> upright backdrop (closed sheet)."""
    prof = [(-8.0, -0.004), (-4.0, -0.004), (0.0, -0.004), (2.0, -0.004), (2.8, 0.06),
            (3.4, 0.30), (3.8, 0.72), (4.05, 1.30), (4.15, 2.20), (4.15, 8.5)]
    xs = [-12.0, -6.0, 0.0, 6.0, 12.0]
    thick = 0.18
    outer = []
    inner = []
    for i, (y, z) in enumerate(prof):
        if i == 0:
            dy, dz = prof[1][0] - y, prof[1][1] - z
        elif i == len(prof) - 1:
            dy, dz = y - prof[i - 1][0], z - prof[i - 1][1]
        else:
            dy, dz = prof[i + 1][0] - prof[i - 1][0], prof[i + 1][1] - prof[i - 1][1]
        L = math.hypot(dy, dz) or 1.0
        dy, dz = dy / L, dz / L
        ny, nz = -dz, dy  # visible-side normal (up on the floor, towards viewer on the wall)
        outer.append([(x, y, z) for x in xs])
        inner.append([(x, y - ny * thick, z - nz * thick) for x in xs])
    return sheet(label, outer, inner, mat, smooth=True)

# ============================================================================
# PART: 05_glow.py
# ============================================================================
def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("SCR_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 0.9
        gl.inputs["Size"].default_value = 7.0
        gl.inputs["Strength"].default_value = 0.20
        out = ng.nodes.new("NodeGroupOutput")
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
        ng.links.new(gl.outputs["Image"], out.inputs["Image"])
        scene.render.use_compositing = True
        return True
    except Exception as exc:  # pragma: no cover - compositor is optional
        print("COMPOSITOR_GLOW_FALLBACK", type(exc).__name__, str(exc)[:300])
        try:
            scene.render.use_compositing = False
        except Exception:
            pass
        return False

# ============================================================================
# PART: 06_render_export.py
# ============================================================================
def fit_view(points, direction, lens, res, margin=1.08, iters=50):
    """Solve camera distance/look for a deterministic, verified framing."""
    d = Vector(direction).normalized()
    fwd = -d
    up = Vector((0, 0, 1))
    if abs(fwd.dot(up)) > 0.995:
        up = Vector((0, 1, 0))
    Z = -fwd
    Y = (up - Z * up.dot(Z)).normalized()
    X = Y.cross(Z).normalized()
    tan_h = (36.0 / 2.0) / lens
    tan_v = tan_h * (res[1] / float(res[0]))
    lo = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    hi = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    look = (lo + hi) * 0.5
    dist = max(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z) * 1.8 + 1.0
    target = 1.0 / margin
    for _ in range(iters):
        C = look + d * dist
        k = 0.0
        nxs, nys = [], []
        behind = False
        for P in points:
            V = P - C
            dep = V.dot(fwd)
            if dep <= 1e-3:
                behind = True
                break
            ax = V.dot(X) / (dep * tan_h)
            ay = V.dot(Y) / (dep * tan_v)
            nxs.append(ax)
            nys.append(ay)
            k = max(k, abs(ax), abs(ay))
        if behind:
            dist *= 1.8
            continue
        dist *= (k / target) ** 0.85
        cxm = (min(nxs) + max(nxs)) * 0.5
        cym = (min(nys) + max(nys)) * 0.5
        look = look + X * (cxm * dist * tan_h) + Y * (cym * dist * tan_v)
        if k <= target * 1.002 and abs(cxm) < 0.003 and abs(cym) < 0.003:
            break
    return look + d * dist, look


def verify_framing(cam, points, res):
    """Project every vertex and return worst |NDC| (must be <= 1.0)."""
    bpy.context.view_layer.update()
    mw = cam.matrix_world
    C = mw.translation.copy()
    X = mw.col[0].to_3d().normalized()
    Y = mw.col[1].to_3d().normalized()
    fwd = -mw.col[2].to_3d().normalized()
    tan_h = (cam.data.sensor_width / 2.0) / cam.data.lens
    tan_v = tan_h * (res[1] / float(res[0]))
    worst = 0.0
    behind = 0
    for P in points:
        V = P - C
        dep = V.dot(fwd)
        if dep <= 1e-4:
            behind += 1
            continue
        worst = max(worst, abs(V.dot(X) / (dep * tan_h)), abs(V.dot(Y) / (dep * tan_v)))
    return worst, behind


def world_points(objects):
    pts = []
    for obj in objects:
        mw = obj.matrix_world
        for v in obj.data.vertices:
            pts.append(mw @ v.co)
    return pts


def object_bounds(objects):
    pts = world_points(objects)
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    return [round(v, 4) for v in lo], [round(v, 4) for v in hi]


def mesh_stats(objects):
    tris = 0
    verts = 0
    for obj in objects:
        me = obj.data
        verts += len(me.vertices)
        tris += sum(max(0, len(p.vertices) - 2) for p in me.polygons)
    return verts, tris


def select_only(objects):
    for obj in bpy.context.view_layer.objects:
        try:
            obj.select_set(False)
        except Exception:
            pass
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0] if objects else None


def export_glb(objects, path):
    select_only(objects)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )
    for obj in bpy.context.view_layer.objects:
        try:
            obj.select_set(False)
        except Exception:
            pass


def _gltf_apply_trs(p, t, q, s):
    x, y, z = p[0] * s[0], p[1] * s[1], p[2] * s[2]
    qx, qy, qz, qw = q
    ix = qw * x + qy * z - qz * y
    iy = qw * y + qz * x - qx * z
    iz = qw * z + qx * y - qy * x
    iw = -qx * x - qy * y - qz * z
    rx = ix * qw + iw * (-qx) + iy * (-qz) - iz * (-qy)
    ry = iy * qw + iw * (-qy) + iz * (-qx) - ix * (-qz)
    rz = iz * qw + iw * (-qz) + ix * (-qy) - iy * (-qx)
    return (rx + t[0], ry + t[1], rz + t[2])


def inspect_glb(path):
    """Tiny GLB reader: JSON summary + exact world bounds from POSITION buffers."""
    data = path.read_bytes()
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF":
        raise ValueError("not a GLB: %s" % path)
    jlen, jtype = struct.unpack_from("<II", data, 12)
    doc = json.loads(data[20:20 + jlen].decode("utf-8"))
    off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, off)
    bin_data = data[off + 8: off + 8 + blen]
    nodes = doc.get("nodes") or []
    meshes = doc.get("meshes") or []
    accessors = doc.get("accessors") or []
    views = doc.get("bufferViews") or []
    tri_prims = 0
    lo = [1e9, 1e9, 1e9]
    hi = [-1e9, -1e9, -1e9]
    nverts = 0
    for node in nodes:
        if "mesh" not in node:
            continue
        t = node.get("translation", [0.0, 0.0, 0.0])
        q = node.get("rotation", [0.0, 0.0, 0.0, 1.0])
        sc = node.get("scale", [1.0, 1.0, 1.0])
        for prim in meshes[node["mesh"]].get("primitives", []):
            pa = accessors[prim["attributes"]["POSITION"]]
            if "indices" in prim:
                tri_prims += accessors[prim["indices"]]["count"] // 3
            elif prim.get("mode", 4) == 4:
                tri_prims += pa["count"] // 3
            bv = views[pa["bufferView"]]
            base = bv.get("byteOffset", 0) + pa.get("byteOffset", 0)
            stride = bv.get("byteStride", 0) or 12
            for i in range(pa["count"]):
                px, py, pz = struct.unpack_from("<3f", bin_data, base + i * stride)
                w = _gltf_apply_trs((px, py, pz), t, q, sc)
                for k in range(3):
                    lo[k] = min(lo[k], w[k])
                    hi[k] = max(hi[k], w[k])
                nverts += 1
    mats = sorted(m.get("name", "") for m in (doc.get("materials") or []))
    return {
        "glbVersion": version,
        "generator": doc.get("asset", {}).get("generator"),
        "nodes": len(nodes),
        "meshNodes": sum(1 for n in nodes if "mesh" in n),
        "meshes": len(meshes),
        "splitVertices": nverts,
        "materials": mats,
        "materialCount": len(mats),
        "triangles": tri_prims,
        "animations": len(doc.get("animations") or []),
        "skins": len(doc.get("skins") or []),
        "cameras": len(doc.get("cameras") or []),
        "lightsExtension": "KHR_lights_punctual" in (doc.get("extensionsUsed") or []),
        "extensionsUsed": doc.get("extensionsUsed") or [],
        "nonIdentityNodes": sum(1 for n in nodes if any(k in n for k in ("translation", "rotation", "scale", "matrix"))),
        "worldBoundsYUp": {"min": [round(v, 4) for v in lo], "max": [round(v, 4) for v in hi]},
        "worldBoundsNote": "exact world-space bounds read back from the GLB POSITION buffers + node TRS; Y-up (Blender x, z, -y)",
    }


def maybe_run_audit(objects, scene_objects):
    K = globals().get("K")
    if K is None:
        return {"available": False, "reason": "no DSH Blender kernel in this process"}
    try:
        api = K.api("workflow.audit")
        names = [o.name for o in objects]
        mesh_result = api.call("mesh", {"objects": names, "self_intersect": True})
        mesh_brief = {
            key: mesh_result.get(key)
            for key in ("ok", "state", "verdict", "clean", "reason", "totals", "analysis", "note", "hint")
            if key in mesh_result
        }
        mesh_brief["nonpassObjects"] = [
            {
                key: obj.get(key)
                for key in (
                    "name", "state", "normals_state", "normals_reason", "signed_volume",
                    "boundary_edges", "nonmanifold_edges", "degenerate_faces",
                    "self_intersections", "self_intersections_state",
                )
                if key in obj
            }
            for obj in (mesh_result.get("objects") or [])
            if obj.get("state") != "pass"
        ][:30]
        scene_result = api.call("scene", {"summary_only": True, "self_intersect": True})
        scene_brief = {
            key: scene_result.get(key)
            for key in ("ok", "state", "verdict", "clean", "reason", "totals", "note", "count",
                        "self_intersections_analyzed")
            if key in scene_result
        }
        scene_brief["worst"] = (scene_result.get("worst") or [])[:10]
        return {"available": True, "mesh": mesh_brief, "scene": scene_brief}
    except Exception as exc:  # pragma: no cover - audit is optional
        return {"available": False, "reason": "%s: %s" % (type(exc).__name__, exc)}


def sha256_file(path):
    b = Path(path).read_bytes()
    return hashlib.sha256(b).hexdigest(), len(b)


def strip_png_text_chunks(path):
    """Drop Blender's render-date tEXt chunks so the preview PNG bytes are stable.

    Pixels are untouched (all IDAT chunks are kept verbatim); only tEXt/iTXt/zTXt/tIME
    metadata is removed.  Verified: two consecutive renders have pixel-identical
    output but different tEXt strings (render date/time).
    """
    data = Path(path).read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        return 0
    out = bytearray(data[:8])
    i = 8
    n = len(data)
    dropped = 0
    while i + 8 <= n:
        ln = struct.unpack_from(">I", data, i)[0]
        typ = data[i + 4:i + 8]
        end = i + 12 + ln
        if typ in (b"tEXt", b"iTXt", b"zTXt", b"tIME"):
            dropped += 1
        else:
            out += data[i:end]
        i = end
    if dropped:
        Path(path).write_bytes(bytes(out))
    return dropped


# ============================================================================
# PART: 07_main.py
# ============================================================================


def _group_counts(objs, key):
    out = {}
    for o in objs:
        name = o.name.replace("GEO-EX-CNF-", "")
        g = name.split("-")[0]
        if key == "team":
            g = "L" if name.startswith("L-") or name.startswith("Lp") else ("R" if name.startswith("R-") else "center")
        out[g] = out.get(g, 0) + 1
    return out


def render_preview(scene, studio, objs, res, path):
    lo, hi = object_bounds(objs)
    height = hi[2] - lo[2]
    position_lights(studio, height, (lo[2] + hi[2]) * 0.5)
    pts = world_points(objs)
    cam = studio["cam"]
    cam.data.lens = CAMERA_LENS
    cam_loc, look = fit_view(pts, CAMERA_DIRECTION, CAMERA_LENS, (res, res), margin=CAMERA_MARGIN)
    cam.location = cam_loc
    look_at(cam, look)
    worst, behind = verify_framing(cam, pts, (res, res))
    print("CAMERA_FIT", "dist=%.3f" % (cam_loc - look).length,
          "worst_ndc=%.3f" % worst, "behind=%d" % behind, "cam_loc=", tuple(round(v, 3) for v in cam_loc),
          "look=", tuple(round(v, 3) for v in look))
    if behind != 0 or worst > 1.0:
        raise RuntimeError("camera framing failed: worst=%.3f behind=%d" % (worst, behind))
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    if not path.exists() or path.stat().st_size < 1024:
        raise RuntimeError("preview render failed: %s" % path)
    return {"worstNdc": round(worst, 4), "behind": behind, "camera": [round(v, 4) for v in cam_loc],
            "look": [round(v, 4) for v in look], "bytes": path.stat().st_size}


def main():
    t0 = time.time()
    scene = reset_scene()
    mats = make_materials()
    mats["eagle"] = texture_material("MAT-EX-CNF-EagleBronze", make_eagle_texture(), 0.86, 0.33)
    col = new_collection(COLLECTION)
    ctx = Ctx("CNF", col, mats)
    global _ACTIVE
    _ACTIVE = ctx

    build_legs(mats)
    build_skirt(mats)
    build_torso(mats)
    build_pauldrons(mats)
    build_arms(mats)
    build_head(mats)
    build_cloak(mats)
    build_axe(mats)

    objs = list(ctx.objects)
    bpy.context.view_layer.update()
    lo, hi = object_bounds(objs)
    h0 = hi[2] - lo[2]
    k = NORM_HEIGHT / h0
    if abs(k - 1.0) > 1e-6:
        for o in objs:
            o.matrix_basis = Matrix.Scale(k, 4) @ o.matrix_basis
        bpy.context.view_layer.update()
    lo, hi = object_bounds(objs)
    height = hi[2] - lo[2]
    non_axe = [o for o in objs if "-axe-" not in o.name]
    crown = object_bounds(non_axe)[1][2]
    verts, tris = mesh_stats(objs)
    mat_names = sorted({slot.name for o in objs for slot in o.data.materials if slot})
    print("EXEC_STATS", json.dumps({
        "objects": len(objs), "verts": verts, "tris": tris, "materials": len(mat_names),
        "heightM": round(height, 4), "figureCrownM": round(crown, 4), "boundsMin": lo, "boundsMax": hi,
        "scaleApplied": round(k, 6), "rawHeight": round(h0, 4),
    }))
    print("GROUPS", json.dumps(_group_counts(objs, "group")))
    print("MATERIALS", mat_names)

    studio = setup_studio(scene)
    glow_ok = setup_glow(scene)
    print("GLOW", glow_ok)
    if DRAFT:
        scene.render.resolution_x = PREVIEW_SIZE
        scene.render.resolution_y = PREVIEW_SIZE
        try:
            scene.eevee.taa_render_samples = EEVEE_SAMPLES
        except Exception as exc:
            print("EEVEE_DRAFT_FALLBACK", exc)

    audit = maybe_run_audit(objs, list(scene.objects))
    audit_pass = False
    if audit.get("available"):
        mb = audit["mesh"]
        sb = audit["scene"]
        print("AUDIT_MESH_STATE", mb.get("state"), "clean=" + str(mb.get("clean")))
        print("AUDIT_MESH_TOTALS", json.dumps(mb.get("totals")))
        for bad in mb.get("nonpassObjects", []):
            print("AUDIT_NONPASS", json.dumps(bad))
        print("AUDIT_SCENE_STATE", (sb or {}).get("state"), "clean=" + str((sb or {}).get("clean")),
              json.dumps((sb or {}).get("totals", {})))
        audit_pass = (mb.get("state") == "pass" and (sb or {}).get("state") == "pass")
    else:
        print("AUDIT_UNAVAILABLE", audit.get("reason"))

    # ---- export GLB ----
    if DRAFT:
        DRAFT_DIR.mkdir(parents=True, exist_ok=True)
        glb_path = DRAFT_DIR / (LABEL + ".glb")
        preview_path = DRAFT_DIR / (LABEL + ".png")
    else:
        glb_path = ROOT / GLB_REL
        preview_path = ROOT / PREVIEW_REL
        preview_path.parent.mkdir(parents=True, exist_ok=True)
    export_glb(objs, glb_path)
    if not glb_path.exists() or glb_path.stat().st_size < 1024:
        raise RuntimeError("GLB export failed: %s" % glb_path)
    glb_check = inspect_glb(glb_path)

    payload = {
        "asset": ASSET, "title": TITLE, "wave": "W8-D3", "task": "task-44",
        "heightM": round(height, 4), "figureCrownM": round(crown, 4),
        "objects": len(objs), "vertices": verts, "triangles": tris,
        "materials": len(mat_names), "sourceArt": SOURCE_ART_REL,
        "embeddedTexture": {"path": TEXTURE_REL, "source": TEXTURE_SRC_REL,
                            "cropPx": list(TEXTURE_CROP), "size": TEXTURE_SIZE},
        "origin": "ground-centre between the boots (Blender z=0; glTF y=0)",
        "facing": "Blender -Y / glTF +Z; character-left = Blender +X / glTF +X",
        "rebuild": "blender_run headless scripts/blender/executioner_carnifex_imperii.py (preload workflow.audit)",
    }
    embed_asset_extras(glb_path, payload)
    tex = inspect_texture_embedding(glb_path)
    print("TEXTURE_EMBED", json.dumps({k: tex[k] for k in ("images", "textureCount", "texturedMaterials", "meshesWithTexcoord0", "allImagesEmbedded")}))
    glb_valid = validate_glb_structure(glb_path)
    print("GLB_VALID", json.dumps(glb_valid))
    glb_sha, glb_bytes = sha256_file(glb_path)
    print("EXPORTED", str(glb_path), glb_bytes, glb_sha, "tris=" + str(glb_check["triangles"]),
          "nodes=" + str(glb_check["nodes"]), "materials=" + str(glb_check["materialCount"]))

    # ---- preview ----
    cam_info = render_preview(scene, studio, objs, PREVIEW_SIZE, preview_path)
    dropped = strip_png_text_chunks(preview_path)
    p_sha, p_bytes = sha256_file(preview_path)
    print("RENDERED", str(preview_path), p_bytes, p_sha, "metadata_dropped=" + str(dropped))

    # ---- invariants ----
    problems = []
    if glb_check["triangles"] > 22500:
        problems.append("triangles %d > 22500" % glb_check["triangles"])
    if len(objs) > 420:
        problems.append("objects %d > 420" % len(objs))
    if glb_check["materialCount"] > 25:
        problems.append("materials %d > 25" % glb_check["materialCount"])
    if not (2.05 <= height <= 2.15):
        problems.append("height %.4f outside 2.05..2.15" % height)
    if not (2.05 <= crown <= 2.15):
        problems.append("figure crown %.4f outside 2.05..2.15" % crown)
    if glb_bytes > 850_000:
        problems.append("glb bytes %d > 850000" % glb_bytes)
    if not glb_valid.get("ok"):
        problems.append("glb structure problems %s" % glb_valid.get("problems"))
    if not tex.get("allImagesEmbedded"):
        problems.append("texture not embedded")
    if DRAFT:
        if preview_path.stat().st_size > 1_500_000:
            problems.append("draft preview huge")
    elif preview_path.stat().st_size > 1_800_000:
        problems.append("preview %d bytes > 1.8MB" % preview_path.stat().st_size)
    print("CONSTRAINT_PROBLEMS", problems)

    summary = {
        "draft": DRAFT, "objects": len(objs), "verts": verts, "tris": tris,
        "glbTris": glb_check["triangles"], "glbNodes": glb_check["nodes"],
        "materials": len(mat_names), "glbMaterials": glb_check["materialCount"],
        "heightM": round(height, 4), "figureCrownM": round(crown, 4), "bounds": {"min": lo, "max": hi},
        "glbPath": str(glb_path), "glbBytes": glb_bytes, "glbSha256": glb_sha,
        "previewPath": str(preview_path), "previewBytes": p_bytes, "previewSha256": p_sha,
        "preview": cam_info, "glbValid": glb_valid.get("ok"), "glbProblems": glb_valid.get("problems"),
        "textureEmbedded": tex.get("allImagesEmbedded"),
        "textureImages": tex.get("images"), "meshAuditState": (audit.get("mesh") or {}).get("state"),
        "sceneAuditState": (audit.get("scene") or {}).get("state"),
        "auditPass": audit_pass, "problems": problems,
        "seconds": round(time.time() - t0, 1),
    }
    try:
        Path("/tmp/executioner_summary.json").write_text(json.dumps(summary, indent=1))
    except Exception as exc:
        print("SUMMARY_WRITE_SKIP", exc)
    print("SUMMARY", json.dumps(summary))

    if not DRAFT:
        if not glb_valid.get("ok"):
            raise RuntimeError("GLB structural validation failed")
        if problems:
            raise RuntimeError("constraint problems: %s" % problems)
        rt = roundtrip_import(glb_path)
        print("ROUNDTRIP", json.dumps(rt))
        print("BLEND_FINAL_NOTE_NO_BLEND_DELIVERED")
    print("DONE_SECONDS", round(time.time() - t0, 1))


if __name__ == "__main__":
    main()
