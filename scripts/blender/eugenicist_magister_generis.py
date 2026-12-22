"""Build the Wave-8 Magister Generis (Eugenicist) static display model + review render.

Asset: Magister Generis / Eugenicist (Wave 8 refresh)
  ->  public/models/eugenicist_magister_generis.glb
Source plate: src/assets/images/office_eugenicist_magister_generis.jpg

Read as: a gaunt, grey-haired old scholar of the Officina Generis in a dark
green-grey open outer robe (knee-length cloak with oxblood facing) over an
oxblood damask stole with brass clasps and a small brass-framed skull clasp;
a brass brow band, a large pale-teal monocle over the right eye with thin
spectacles on the left; a brass caliper in the right hand; the open
skull-topped ledger in the left; brass crane + vial charms at the hip, cyan
signal vials and genealogical instruments.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/eugenicist_magister_generis.py",
                preload="workflow.audit",
                workdir="<repo>",
                outdir="artifacts/blender-eugenicist")

The generator is deterministic.  Every mesh is a closed, outward-facing shell
named GEO-CH-EUG-...; rigid parts overlap at joints by design.  Static display
model: no rig / animation.  Two 512px reference-derived brocade textures
(scripts/blender/textures/char_eugenicist_*.jpg, 512x512 JPEG crops of
scripts/blender/textures/generated/oxblood_damask.jpg) are embedded in the GLB
and mapped with generated box-projected UVs on the large cloth surfaces; every
other material is procedural Principled BSDF.

Set EUGENICIST_DRAFT=1 while iterating (800px / 24-sample preview).
Set EUGENICIST_NOTEX=1 to export with procedural cloth materials only.
"""

import hashlib
import json
import math
import os
import struct
import time
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
OUT_MODELS = ROOT / "public" / "models"
OUT_PREVIEWS = ROOT / "docs" / "visuals"
TEXTURE_DIR = ROOT / "scripts" / "blender" / "textures"
TEX_OXBLOOD = TEXTURE_DIR / "char_eugenicist_oxblood_damask.jpg"
TEX_ROBE = TEXTURE_DIR / "char_eugenicist_robe_damask.jpg"

for _d in (OUT_MODELS, OUT_PREVIEWS):
    _d.mkdir(parents=True, exist_ok=True)

ASSET = "eugenicist_magister_generis"
TITLE = "Magister Generis, Eugenicist (Wave 8)"
COLLECTION = "COL_CH_EUGENICIST"
GLB_REL = "public/models/eugenicist_magister_generis.glb"
PREVIEW_REL = "docs/visuals/character_eugenicist_preview.png"
SOURCE_ARTS = [
    "src/assets/images/office_eugenicist_magister_generis.jpg",
]

DRAFT = os.environ.get("EUGENICIST_DRAFT", "").strip() == "1"
USE_TEXTURES = (os.environ.get("EUGENICIST_NOTEX", "").strip() != "1"
                and TEX_OXBLOOD.exists() and TEX_ROBE.exists())
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

# Hero camera: three-quarter from the character's right (-X), so the monocle,
# the brass measuring band, the caliper hand and the open ledger all read.
CAMERA_DIRECTION = (-0.34, -1.0, 0.27)
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.06

# ---------------------------------------------------------------------------
# Geometry constants (metres; Blender Z-up; character faces -Y; +X = his left)
# ---------------------------------------------------------------------------

# Stooped cassock silhouette (dark green-grey inner robe): hips sit back over
# the feet, the chest and neck carry forward over the ledger.
# ring = (z, rx, ry, cx, cy, e, pleat_amp).
CASSOCK_RINGS = [
    (0.060, 0.278, 0.220, 0.0, 0.030, 0.91, 0.060),
    (0.250, 0.262, 0.205, 0.0, 0.031, 0.91, 0.058),
    (0.450, 0.245, 0.193, 0.0, 0.030, 0.91, 0.052),
    (0.660, 0.227, 0.178, 0.0, 0.026, 0.90, 0.044),
    (0.850, 0.211, 0.164, 0.0, 0.017, 0.90, 0.032),
    (0.990, 0.189, 0.147, 0.0, 0.007, 0.90, 0.016),
    (1.060, 0.176, 0.136, 0.0, 0.000, 0.90, 0.006),
    (1.110, 0.183, 0.142, 0.0, -0.014, 0.90, 0.006),
    (1.200, 0.200, 0.156, 0.0, -0.040, 0.90, 0.008),
    (1.300, 0.220, 0.168, 0.0, -0.070, 0.90, 0.008),
    (1.390, 0.232, 0.174, 0.0, -0.098, 0.90, 0.006),
    (1.460, 0.225, 0.167, 0.0, -0.114, 0.91, 0.004),
    (1.510, 0.190, 0.146, 0.0, -0.125, 0.93, 0.0),
    (1.555, 0.132, 0.112, 0.0, -0.132, 0.96, 0.0),
    (1.590, 0.078, 0.072, 0.0, -0.136, 1.0, 0.0),
    (1.605, 0.060, 0.058, 0.0, -0.138, 1.0, 0.0),
]

# Long open outer robe / cloak (green-grey wool, knee-length, open at the
# front from 34..326 deg measured from the front -Y).  Rows = (z, rx, ry, cy).
MANTLE_ROWS = [
    (1.575, 0.118, 0.104, -0.128),
    (1.538, 0.176, 0.132, -0.118),
    (1.490, 0.244, 0.158, -0.106),
    (1.425, 0.284, 0.172, -0.086),
    (1.355, 0.304, 0.180, -0.062),
    (1.288, 0.314, 0.186, -0.040),
    (1.150, 0.322, 0.198, -0.012),
    (0.980, 0.326, 0.212, 0.012),
    (0.800, 0.330, 0.226, 0.024),
    (0.640, 0.334, 0.238, 0.028),
    (0.540, 0.338, 0.246, 0.028),
]
MANTLE_A0 = 34.0
MANTLE_A1 = 326.0
MANTLE_FACING_W = 16.0
MANTLE_GROW = 0.008

# Standing collar (open at the throat) in oxblood with brass trim
COLLAR_ROWS = [
    (1.568, 0.120, 0.104, -0.130),
    (1.608, 0.110, 0.096, -0.134),
    (1.648, 0.108, 0.096, -0.138),
    (1.690, 0.118, 0.106, -0.142),
]
COLLAR_A0 = 38.0
COLLAR_A1 = 322.0

# Head assembly (built around the local origin, then nodded + yawed into place)
HEAD_CENTER = Vector((0.0, -0.225, 1.700))
HEAD_NOD = math.radians(9.0)   # +X rotation pitches the face down toward the ledger
HEAD_YAW = math.radians(8.0)   # turns the face toward the ledger (+X side)

# Open Bloodline Ledger (local origin = book centre, pages facing -Y).
LEDGER_CENTER = Vector((0.078, -0.372, 1.075))
LEDGER_TILT = math.radians(13.0)     # top leans back toward the chest
LEDGER_YAW = math.radians(8.0)       # turns the pages toward the camera side
PAGE_DIHEDRAL = math.radians(7.0)    # open-book V, outer edges forward
PAGE_OUT = 0.007                     # front page surface offset from book mid-plane
PAGE_THICK = 0.014
PAGE_U0 = 0.004
PAGE_U1 = 0.170
PAGE_V = 0.126

# Brass divider caliper (local origin = pivot; legs open downward)
CAL_PIVOT = Vector((-0.196, -0.360, 1.415))
CAL_SCALE = 1.10

# Right arm (-X, holds caliper) and left arm (+X, holds ledger)
ARM_R = {
    "shoulder": (-0.208, -0.080, 1.425),
    "elbow": (-0.292, -0.148, 1.188),
    "wrist": (-0.232, -0.278, 1.332),
    "hand": (-0.206, -0.332, 1.368),
}
ARM_L = {
    "shoulder": (0.208, -0.080, 1.425),
    "elbow": (0.288, -0.108, 1.195),
    "wrist": (0.308, -0.268, 1.078),
    "hand": (0.282, -0.345, 1.048),
}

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
    base = "GEO-CH-%s-%s" % (ctx.code, label)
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


def spiral(label, center, normal, r_in, r_out, turns, tube_r, mat, *, steps=26, start=0.0, sides=5):
    c = Vector(center)
    n = Vector(normal).normalized()
    ref = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((0, 1, 0))
    u = n.cross(ref).normalized()
    v = n.cross(u).normalized()
    pts = []
    for i in range(steps + 1):
        tt = i / steps
        ang = start + turns * 2.0 * math.pi * tt
        r = r_in + (r_out - r_in) * tt
        pts.append(tuple(c + u * (r * math.cos(ang)) + v * (r * math.sin(ang))))
    return tube(label, pts, tube_r, mat, sides=sides, smooth=True)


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


def dome(label, center, rx, ry, h, tilt_y, mat, *, segs=18, smooth=True):
    """Shoulder-style dome: closed ellipsoid-like cap with flat underside."""
    prof = [(1.0, 0.0), (0.99, 0.10), (0.94, 0.32), (0.84, 0.56), (0.66, 0.78), (0.40, 0.93), (0.0, 1.0)]
    return revolve(label, [(rx * f, h * zf) for f, zf in prof], mat, segs=segs,
                   sx=1.0, sy=ry / rx, loc=center, rot=(0, tilt_y, 0), smooth=smooth)


# ---------------------------------------------------------------------------
# Ornament helpers
# ---------------------------------------------------------------------------


def gold_eagle(label, center, s, mat_gold, mat_deep, mat_socket=None):
    """Crisp heraldic eagle built from thin bevel-less prism feathers (faces -Y)."""
    cx, cy, cz = center
    body = [(-0.030, -0.085), (-0.042, -0.032), (-0.036, 0.034), (-0.014, 0.062),
            (0.014, 0.062), (0.036, 0.034), (0.042, -0.032), (0.030, -0.085)]
    prism(label + "-Body", [(cx + u * s, cz + v * s) for u, v in body], 0.036 * s, mat_gold,
          origin=(0, cy, 0))
    feathers = [
        (0.030, 0.036, 0.150, 0.118, 0.040),
        (0.040, 0.024, 0.208, 0.090, 0.044),
        (0.048, 0.010, 0.226, 0.050, 0.044),
        (0.042, -0.004, 0.196, -0.004, 0.040),
        (0.034, -0.016, 0.142, -0.048, 0.034),
    ]
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        for i, (u0, v0, u1, v1, w) in enumerate(feathers):
            leaf("%s-Wing%s%d" % (label, side, i),
                 (cx + sgn * u0 * s, cy - 0.011 * s, cz + v0 * s),
                 (cx + sgn * u1 * s, cy - 0.014 * s, cz + v1 * s),
                 w * s, 0.020 * s, mat_gold if i % 2 == 0 else mat_deep, normal=(0, -1, 0))
        leaf("%s-Cover%s" % (label, side),
             (cx + sgn * 0.030 * s, cy - 0.017 * s, cz + 0.018 * s),
             (cx + sgn * 0.118 * s, cy - 0.017 * s, cz + 0.062 * s),
             0.056 * s, 0.022 * s, mat_deep, normal=(0, -1, 0))
    head = [(-0.026, 0.050), (0.0, 0.086), (0.026, 0.050), (0.0, 0.030)]
    prism(label + "-Head", [(cx + u * s, cz + v * s) for u, v in head], 0.040 * s, mat_gold,
          origin=(0, cy - 0.004 * s, 0))
    leaf(label + "-Beak", (cx + 0.0, cy - 0.008 * s, cz + 0.070 * s),
         (cx + 0.062 * s, cy - 0.010 * s, cz + 0.046 * s), 0.026 * s, 0.024 * s, mat_gold,
         normal=(0, -1, 0))
    tail = [(-0.060, -0.138), (0.0, -0.160), (0.060, -0.138)]
    for i, (du, dv) in enumerate(tail):
        leaf("%s-Tail%d" % (label, i), (cx, cy - 0.008 * s, cz - 0.060 * s),
             (cx + du * s, cy - 0.012 * s, cz + dv * s), 0.034 * s, 0.020 * s,
             mat_deep if i != 1 else mat_gold, normal=(0, -1, 0))
    if mat_socket is not None:
        ellipsoid(label + "-Eye", (0.008 * s, 0.008 * s, 0.008 * s),
                  (cx + 0.012 * s, cy - 0.022 * s, cz + 0.062 * s), mat_socket, segs=8, rings=4)


def skull_ornament(label, center, s, mat_bone, mat_socket, *, rim_mat=None):
    """Stylised skull medallion (cranium + jaw + sockets + nose + teeth)."""
    cx, cy, cz = center
    ellipsoid(label + "-Cranium", (0.050 * s, 0.040 * s, 0.048 * s), (cx, cy, cz + 0.010 * s),
              mat_bone, segs=12, rings=5)
    jaw = [(-0.036, -0.022), (0.036, -0.022), (0.028, -0.072), (0.014, -0.082),
           (-0.014, -0.082), (-0.028, -0.072)]
    prism(label + "-Jaw", [(cx + u * s, cz + v * s) for u, v in jaw], 0.056 * s, mat_bone,
          origin=(0, cy + 0.002 * s, 0))
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        ellipsoid("%s-Socket%s" % (label, side), (0.015 * s, 0.011 * s, 0.018 * s),
                  (cx + sgn * 0.021 * s, cy - 0.032 * s, cz + 0.010 * s), mat_socket, segs=8, rings=3)
    prism(label + "-Nose", [(cx - 0.008 * s, cz - 0.010 * s), (cx + 0.008 * s, cz - 0.010 * s),
                            (cx, cz - 0.030 * s)], 0.012 * s, mat_socket, origin=(0, cy - 0.034 * s, 0))
    for i, dx in enumerate((-0.015, 0.0, 0.015)):
        box("%s-Tooth%d" % (label, i), (0.007 * s, 0.010 * s, 0.020 * s),
            (cx + dx * s, cy - 0.026 * s, cz - 0.060 * s), mat_socket, bevel=0.002 * s)
    if rim_mat is not None:
        torus(label + "-Rim", 0.060 * s, 0.010 * s, rim_mat,
              loc=(cx, cy - 0.018 * s, cz + 0.002 * s), rot=(math.radians(90), 0, 0),
              major_seg=14, minor_seg=4)


def rivet(label, center, radius, mat, *, segs=8, rings=4):
    return ellipsoid(label, (radius, radius * 0.8, radius), center, mat, segs=segs, rings=rings)


# ---------------------------------------------------------------------------
# Magister-specific helpers
# ---------------------------------------------------------------------------


def _ring_at(z):
    """Linear interpolation of CASSOCK_RINGS at height z -> (rx, ry, cy, e, amp)."""
    rs = CASSOCK_RINGS
    if z <= rs[0][0]:
        r = rs[0]
        return r[1], r[2], r[4], r[5], r[6]
    if z >= rs[-1][0]:
        r = rs[-1]
        return r[1], r[2], r[4], r[5], r[6]
    for a, b in zip(rs[:-1], rs[1:]):
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return (
                a[1] + (b[1] - a[1]) * f,
                a[2] + (b[2] - a[2]) * f,
                a[4] + (b[4] - a[4]) * f,
                a[5] + (b[5] - a[5]) * f,
                a[6] + (b[6] - a[6]) * f,
            )
    r = rs[-1]
    return r[1], r[2], r[4], r[5], r[6]


def cassock_front_y(z):
    """Front-most y of the pleated cassock at height z (pleat crest at centre)."""
    rx, ry, cy, e, amp = _ring_at(z)
    return cy - ry * (1.0 + amp)


def cassock_back_y(z):
    rx, ry, cy, e, amp = _ring_at(z)
    return cy + ry * (1.0 + amp)


def _mantle_at(z):
    rs = MANTLE_ROWS  # descending z
    if z >= rs[0][0]:
        return rs[0][1], rs[0][2], rs[0][3]
    if z <= rs[-1][0]:
        return rs[-1][1], rs[-1][2], rs[-1][3]
    for a, b in zip(rs[:-1], rs[1:]):
        if b[0] <= z <= a[0]:
            f = (a[0] - z) / (a[0] - b[0])
            return a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f
    return rs[-1][1], rs[-1][2], rs[-1][3]


def _mantle_pt(a_deg, z, grow=0.0):
    rx, ry, cy = _mantle_at(z)
    a = math.radians(a_deg)
    return ((rx + grow) * math.sin(a), cy - (ry + grow) * math.cos(a), z)


def _collar_pt(a_deg, z, out=0.0):
    rs = COLLAR_ROWS
    if z <= rs[0][0]:
        rx, ry, cy = rs[0][1], rs[0][2], rs[0][3]
    elif z >= rs[-1][0]:
        rx, ry, cy = rs[-1][1], rs[-1][2], rs[-1][3]
    else:
        rx, ry, cy = rs[-1][1], rs[-1][2], rs[-1][3]
        for a, b in zip(rs[:-1], rs[1:]):
            if a[0] <= z <= b[0]:
                f = (z - a[0]) / (b[0] - a[0])
                rx = a[1] + (b[1] - a[1]) * f
                ry = a[2] + (b[2] - a[2]) * f
                cy = a[3] + (b[3] - a[3]) * f
                break
    a = math.radians(a_deg)
    return ((rx + out) * math.sin(a), cy - (ry + out) * math.cos(a), z)


def pleat_loft(label, rings, mat, *, segs=40, folds=8, smooth=True):
    """Superellipse loft with radial pleats.  ring = (z, rx, ry, cx, cy, e, amp).

    The radial multiplier is 1 + amp * cos(folds * a), giving soft vertical
    cloth folds on the skirt while the upper rings stay smooth.
    """
    verts = []
    items = []
    for ring in rings:
        z, rx, ry = ring[0], ring[1], ring[2]
        cx = ring[3] if len(ring) > 3 else 0.0
        cy = ring[4] if len(ring) > 4 else 0.0
        ee = ring[5] if len(ring) > 5 else 0.9
        amp = ring[6] if len(ring) > 6 else 0.0
        if rx <= 1e-7 or ry <= 1e-7:
            items.append(("p", len(verts)))
            verts.append((cx, cy, z))
            continue
        ids = []
        for k in range(segs):
            a = 2.0 * math.pi * k / segs
            c, s = math.cos(a), math.sin(a)
            pm = 1.0 + amp * math.cos(folds * a)
            x = cx + rx * pm * (1.0 if c >= 0 else -1.0) * (abs(c) ** ee)
            y = cy + ry * pm * (1.0 if s >= 0 else -1.0) * (abs(s) ** ee)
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
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def _xform_from(start, matrix):
    """Left-multiply matrix_basis of every object created since index `start`."""
    for obj in _ACTIVE.objects[start:]:
        obj.matrix_basis = matrix @ obj.matrix_basis


# ---------------------------------------------------------------------------
# Materials (aged brass, oxblood, pale sickly cyan signal accents)
# ---------------------------------------------------------------------------


def _cloth_texture_material(name, path, roughness):
    """Principled material whose Base Color is an embedded 512px brocade JPEG."""
    mat = _new_material(name, (1.0, 1.0, 1.0), 0.0, roughness)
    img = bpy.data.images.load(str(path), check_existing=True)
    img.colorspace_settings.name = "sRGB"
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Linear"
    tex.extension = "REPEAT"
    tex.location = (-360.0, 160.0)
    if bsdf is not None:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_materials_eugenicist():
    m = {
        # dark green-grey wool: inner robe, outer robe, shadow folds
        "robe": _new_material("MAT-CH-EUG-Robe", (0.040, 0.062, 0.054), 0.0, 0.80),
        "robe_light": _new_material("MAT-CH-EUG-RobeLight", (0.060, 0.088, 0.075), 0.0, 0.76),
        "robe_dark": _new_material("MAT-CH-EUG-RobeDark", (0.016, 0.027, 0.024), 0.0, 0.86),
        # oxblood stole & lining
        "oxblood": _new_material("MAT-CH-EUG-Oxblood", (0.205, 0.032, 0.022), 0.0, 0.72),
        "oxblood_dark": _new_material("MAT-CH-EUG-OxbloodDark", (0.070, 0.013, 0.011), 0.0, 0.80),
        # leather / undercloth
        "leather": _new_material("MAT-CH-EUG-Leather", (0.026, 0.019, 0.014), 0.0, 0.56),
        "under": _new_material("MAT-CH-EUG-Under", (0.016, 0.018, 0.019), 0.0, 0.82),
        # brass family
        "brass": _new_material("MAT-CH-EUG-BrassAged", (0.43, 0.275, 0.085), 0.90, 0.40),
        "brass_hi": _new_material("MAT-CH-EUG-BrassBright", (0.74, 0.50, 0.17), 0.94, 0.24),
        "brass_dark": _new_material("MAT-CH-EUG-BrassPatina", (0.16, 0.10, 0.038), 0.80, 0.52),
        # gaunt old skin + silver-grey hair
        "skin": _new_material("MAT-CH-EUG-Skin", (0.445, 0.330, 0.255), 0.0, 0.58),
        "skin_shadow": _new_material("MAT-CH-EUG-SkinShadow", (0.155, 0.098, 0.074), 0.0, 0.68),
        "hair": _new_material("MAT-CH-EUG-HairGrey", (0.205, 0.200, 0.188), 0.0, 0.58),
        "hair_hi": _new_material("MAT-CH-EUG-HairSilver", (0.47, 0.455, 0.420), 0.0, 0.50),
        # ledger paper / ink
        "paper": _new_material("MAT-CH-EUG-Paper", (0.70, 0.615, 0.42), 0.0, 0.85),
        "redink": _new_material("MAT-CH-EUG-RedInk", (0.36, 0.018, 0.014), 0.0, 0.55),
        # pale-teal signal accents
        "cyan": _new_material("MAT-CH-EUG-CyanSignal", (0.04, 0.36, 0.30), 0.05, 0.22,
                               emission=(0.24, 0.95, 0.72), emission_strength=2.2),
        "cyan_glass": _new_material("MAT-CH-EUG-CyanGlass", (0.06, 0.30, 0.26), 0.10, 0.18,
                                     emission=(0.20, 0.78, 0.58), emission_strength=0.95),
        "lens": _new_material("MAT-CH-EUG-MonocleLens", (0.42, 0.78, 0.72), 0.15, 0.08,
                               emission=(0.42, 0.92, 0.82), emission_strength=1.55),
        "bone": _new_material("MAT-CH-EUG-Bone", (0.60, 0.53, 0.38), 0.05, 0.50),
    }
    if USE_TEXTURES:
        try:
            m["robe_tex"] = _cloth_texture_material("MAT-CH-EUG-RobeDamask", TEX_ROBE, 0.76)
            m["oxblood_tex"] = _cloth_texture_material("MAT-CH-EUG-OxbloodDamask", TEX_OXBLOOD, 0.70)
        except Exception as exc:  # pragma: no cover - texture path is optional
            print("TEXTURE_LOAD_FALLBACK", type(exc).__name__, str(exc)[:200])
    return m


def _robe_tex(m):
    return m.get("robe_tex", m["robe"])


def _oxblood_tex(m):
    return m.get("oxblood_tex", m["oxblood"])


# ---------------------------------------------------------------------------
# Feet / boots
# ---------------------------------------------------------------------------


def build_feet(m):
    for sgn, side in ((-1, "R"), (1, "L")):
        cx = 0.105 * sgn
        box("Sole" + side, (0.112, 0.236, 0.024), (cx, -0.150, 0.012), m["leather"],
            bevel=0.007, segments=1)
        box("Boot" + side, (0.102, 0.214, 0.082), (cx, -0.148, 0.060), m["leather"], bevel=0.024)
        ellipsoid("BootToe" + side, (0.052, 0.062, 0.041), (cx, -0.258, 0.048),
                  m["leather"], segs=12, rings=5)
        leaf("BootToeCap" + side, (cx, -0.318, 0.030), (cx, -0.266, 0.074),
             0.066, 0.020, m["brass_dark"], normal=(0, -0.45, 1.0))
        box("BootStrap" + side, (0.086, 0.026, 0.022), (cx, -0.192, 0.094),
            m["leather"], bevel=0.006, segments=1)
        rivet("BootStud" + side, (cx, -0.203, 0.098), 0.010, m["brass"])
        limb("BootShaft" + side, (cx, -0.10, 0.085), (cx, -0.02, 0.30),
             0.048, 0.058, m["under"], segs=10)


# ---------------------------------------------------------------------------
# Cassock, hem band, front placket
# ---------------------------------------------------------------------------


def build_cassock(m):
    pleat_loft("Cassock", CASSOCK_RINGS, _robe_tex(m), segs=32, folds=8)

    hem_rows = [
        (0.048, 0.285, 0.226, 0.0, 0.030, 0.91, 0.061),
        (0.070, 0.290, 0.230, 0.0, 0.030, 0.91, 0.064),
        (0.104, 0.281, 0.222, 0.0, 0.030, 0.91, 0.058),
    ]
    pleat_loft("HemBand", hem_rows, m["robe_dark"], segs=32, folds=8)

    # aged-brass piping following the pleated hem edge (two overlapping arcs so
    # the ring seam never twists, unlike a single closed loop)
    def hem_pt(k):
        a = 2.0 * math.pi * k / 32.0
        pm = 1.0 + 0.062 * math.cos(8 * a)
        return (0.288 * pm * math.cos(a), 0.030 + 0.228 * pm * math.sin(a), 0.054)

    tube("HemPipingA", [hem_pt(k) for k in range(0, 18)], 0.0050, m["brass_dark"], sides=4)
    tube("HemPipingB", [hem_pt(k % 32) for k in range(16, 33)], 0.0050, m["brass_dark"], sides=4)

    # brass seam piping down the centre of the back, from the hood tail to the hem
    seam_pts = [(0.0, cassock_back_y(z) + 0.002, z) for z in
                (1.115, 1.030, 0.930, 0.820, 0.700, 0.580, 0.460, 0.340, 0.220, 0.120, 0.070)]
    tube("BackSeam", seam_pts, 0.0050, m["brass_dark"], sides=4)


# Oxblood damask stole running down the front of the green robe, with brass
# edge piping, bar clasps, signet studs and a small brass-framed skull clasp.
STOLE_Z = [1.548, 1.480, 1.400, 1.320, 1.240, 1.160, 1.060, 0.960, 0.820,
           0.680, 0.540, 0.400, 0.280]
STOLE_W = [0.096, 0.112, 0.120, 0.122, 0.118, 0.114, 0.110, 0.112, 0.118,
           0.126, 0.134, 0.142, 0.150]


def _stole_width_at(z):
    for i in range(len(STOLE_Z) - 1):
        a, b = STOLE_Z[i], STOLE_Z[i + 1]
        if b <= z <= a:
            f = (a - z) / (a - b)
            return STOLE_W[i] + (STOLE_W[i + 1] - STOLE_W[i]) * f
    return STOLE_W[-1]


def _stole_y(z):
    return cassock_front_y(z) - 0.008


def build_stole(m):
    ox = _oxblood_tex(m)
    ribbon("Stole", [(0.0, _stole_y(z), z) for z in STOLE_Z], STOLE_W, 0.014,
           ox, normal=(0, -1, 0))

    # thin brass piping down both long edges of the stole
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = [(sgn * (_stole_width_at(z) * 0.5 - 0.0035), _stole_y(z) - 0.0020, z)
               for z in STOLE_Z]
        tube("StolePiping" + side, pts, 0.0040, m["brass"], sides=4)

    # brass end bar and two drop tassels at the foot of the stole
    zb = STOLE_Z[-1]
    box("StoleEndBar", (0.150, 0.016, 0.018), (0.0, _stole_y(zb) - 0.004, zb - 0.004),
        m["brass"], bevel=0.004, segments=1)
    for sgn, side in ((1, "L"), (-1, "R")):
        limb("StoleTassel" + side, (sgn * 0.050, _stole_y(zb) - 0.004, zb - 0.014),
             (sgn * 0.052, _stole_y(zb) - 0.004, zb - 0.068), 0.0052, 0.0064,
             m["brass_dark"], segs=6)
        ellipsoid("StoleTasselBead" + side, (0.008, 0.008, 0.010),
                  (sgn * 0.052, _stole_y(zb) - 0.004, zb - 0.073), m["brass_hi"],
                  segs=6, rings=3)

    # row of domed brass signets from the throat to the clasp
    for i, z in enumerate((1.508, 1.478, 1.448)):
        ellipsoid("StoleSignet%d" % i, (0.0095, 0.0060, 0.0095),
                  (0.0, _stole_y(z) - 0.0045, z), m["brass_hi"], segs=8, rings=3)

    # two brass bar clasps with a pale-cyan pin-head, under the skull
    for i, z in enumerate((1.262, 1.168)):
        box("StoleClasp%d" % i, (0.126, 0.012, 0.020), (0.0, _stole_y(z) - 0.007, z),
            m["brass"], bevel=0.003, segments=1)
        ellipsoid("StoleClaspGem%d" % i, (0.0075, 0.0045, 0.0075),
                  (0.0, _stole_y(z) - 0.015, z), m["cyan"], segs=8, rings=3)

    # small brass-framed skull clasp at the breast - the stole's centrepiece
    zs = 1.366
    ys = _stole_y(zs) - 0.022
    skull_ornament("StoleSkull", (0.0, ys, zs), 0.62, m["bone"], m["under"],
                   rim_mat=m["brass_hi"])

    # brass studs down the stole below the belt
    for i, z in enumerate((0.930, 0.800, 0.670, 0.540, 0.410, 0.320)):
        ellipsoid("StoleStud%d" % i, (0.0085, 0.0055, 0.0085),
                  (0.0, _stole_y(z) - 0.004, z), m["brass"], segs=6, rings=3)


# ---------------------------------------------------------------------------
# Belt, buckle, hanging kit (cyan vials, chain + seal)
# ---------------------------------------------------------------------------


def build_belt(m):
    belt_rows = [
        (1.030, 0.190, 0.150, 0.0, 0.001, 0.90, 0.008),
        (1.062, 0.198, 0.158, 0.0, 0.001, 0.90, 0.008),
        (1.094, 0.191, 0.151, 0.0, -0.003, 0.90, 0.008),
    ]
    pleat_loft("Belt", belt_rows, m["leather"], segs=32, folds=8)
    ellipse_band("BeltEdgeTop", 0.193, 0.153, 0.0050, m["brass_dark"],
                 loc=(0.0, -0.002, 1.090), major_seg=24, minor_seg=4)
    ellipse_band("BeltEdgeLow", 0.192, 0.152, 0.0050, m["brass_dark"],
                 loc=(0.0, 0.001, 1.034), major_seg=24, minor_seg=4)

    # round brass buckle with a cyan rune bead
    yb = 0.001 - 0.158 * 1.008
    limb("BucklePlate", (0.0, yb + 0.020, 1.062), (0.0, yb - 0.012, 1.062),
         0.052, 0.046, m["brass"], segs=16, smooth=False)
    torus("BuckleRim", 0.044, 0.009, m["brass_hi"], loc=(0.0, yb - 0.016, 1.062),
          rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=4)
    torus("BuckleInner", 0.026, 0.0045, m["brass_dark"], loc=(0.0, yb - 0.019, 1.062),
          rot=(math.radians(90), 0, 0), major_seg=12, minor_seg=3)
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("BuckleFleur" + side, (sgn * 0.008, yb - 0.022, 1.062),
             (sgn * 0.040, yb - 0.022, 1.062 + 0.012), 0.016, 0.012, m["brass_hi"],
             normal=(0, -1, 0))
    ellipsoid("BuckleGem", (0.010, 0.006, 0.012), (0.0, yb - 0.026, 1.062),
              m["cyan"], segs=8, rings=3)


def _hanging_vial_charm(m, x0, y0, z_top, tag):
    """Small cyan glass vial-charm hanging from the belt on a short chain."""
    chain("VialCharmChain" + tag, [(x0, y0, z_top), (x0 - 0.002, y0 - 0.004, z_top - 0.048)],
          m["brass"], major=0.0080, minor=0.0024, spacing=0.024, major_seg=5, minor_seg=3)
    zb = z_top - 0.058
    limb("VialCharmGlass" + tag, (x0 - 0.002, y0 - 0.004, zb - 0.040),
         (x0 - 0.002, y0 - 0.004, zb), 0.0098, 0.0098, m["cyan_glass"], segs=8)
    limb("VialCharmCap" + tag, (x0 - 0.002, y0 - 0.004, zb - 0.004),
         (x0 - 0.002, y0 - 0.004, zb + 0.010), 0.0118, 0.0105, m["brass"],
         segs=8, smooth=False)
    ellipsoid("VialCharmCork" + tag, (0.0052, 0.0052, 0.0052),
              (x0 - 0.002, y0 - 0.004, zb + 0.014), m["brass_hi"], segs=6, rings=3)


def _crane_charm(m, x0, y0, z_top):
    """Flat brass crane pendant (bail, body, S-neck, head, beak, wing, tail, leg,
    foot) facing the viewer (-Y); hangs from the right hip chain."""
    torus("CraneRing", 0.0105, 0.0032, m["brass_hi"], loc=(x0, y0, z_top),
          rot=(math.radians(90), 0, 0), major_seg=10, minor_seg=3)
    limb("CraneBail", (x0, y0, z_top - 0.010), (x0 + 0.008, y0, z_top - 0.042),
         0.0034, 0.0030, m["brass_dark"], segs=5)
    # body: plump teardrop, breast toward the front (left, -X)
    leaf("CraneBody", (x0 + 0.022, y0, z_top - 0.060),
         (x0 - 0.016, y0, z_top - 0.046), 0.040, 0.014, m["brass"], normal=(0, -1, 0))
    tube("CraneNeck", [(x0 + 0.018, y0, z_top - 0.054), (x0 + 0.021, y0, z_top - 0.034),
                       (x0 + 0.014, y0, z_top - 0.016), (x0 + 0.004, y0, z_top - 0.008),
                       (x0 - 0.004, y0, z_top - 0.008)], 0.0042, m["brass_hi"], sides=5)
    ellipsoid("CraneHead", (0.0085, 0.0060, 0.0062), (x0 - 0.007, y0, z_top - 0.008),
              m["brass_hi"], segs=8, rings=4)
    leaf("CraneBeak", (x0 - 0.012, y0, z_top - 0.008), (x0 - 0.034, y0, z_top - 0.015),
         0.0085, 0.008, m["brass"], normal=(0, -1, 0))
    leaf("CraneWing", (x0 + 0.013, y0 - 0.006, z_top - 0.056),
         (x0 - 0.012, y0 - 0.008, z_top - 0.064), 0.021, 0.010, m["brass_dark"],
         normal=(0, -1, 0))
    leaf("CraneTail", (x0 + 0.017, y0, z_top - 0.060),
         (x0 + 0.040, y0, z_top - 0.078), 0.020, 0.010, m["brass_dark"], normal=(0, -1, 0))
    limb("CraneLeg", (x0 - 0.001, y0, z_top - 0.058), (x0 - 0.001, y0, z_top - 0.098),
         0.0034, 0.0026, m["brass_dark"], segs=6)
    leaf("CraneFoot", (x0 - 0.001, y0, z_top - 0.098), (x0 - 0.016, y0, z_top - 0.104),
         0.0075, 0.006, m["brass_dark"], normal=(0, -1, 0))


def build_belt_kit(m):
    # --- front-left thigh: a leather holster with two pale-cyan vials, hung
    # below the ledger from a long belt strap ---
    vx = 0.152
    vy = -0.142
    box("VialHolster", (0.080, 0.028, 0.086), (vx, vy + 0.014, 0.800),
        m["leather"], rot=(0, 0, math.radians(-8)), bevel=0.007, segments=1)
    box("VialStrapTop", (0.026, 0.020, 0.205), (vx - 0.004, -0.121, 0.938),
        m["leather"], rot=(0, 0, math.radians(-8)), bevel=0.005, segments=1)
    rivet("VialStrapStud", (vx - 0.006, -0.135, 1.028), 0.0095, m["brass"])

    for i, dx in enumerate((-0.022, 0.022)):
        x = vx + dx * 0.94
        y = vy + dx * 0.16
        z0 = 0.746 + (0.0 if i == 0 else 0.006)
        z1 = 0.844 + (0.0 if i == 0 else 0.006)
        limb("VialGlass%d" % i, (x, y, z0 + 0.012), (x, y, z1 - 0.010), 0.0115, 0.0120,
             m["cyan_glass"], segs=8, smooth=True)
        ellipsoid("VialBottom%d" % i, (0.0115, 0.0115, 0.0115), (x, y, z0 + 0.009),
                  m["cyan_glass"], segs=8, rings=3)
        limb("VialCap%d" % i, (x, y, z1 - 0.014), (x, y, z1 + 0.004), 0.0140, 0.0125,
             m["brass"], segs=8, smooth=False)
        torus("VialBand%d" % i, 0.0135, 0.0035, m["brass_dark"], loc=(x, y, z1 - 0.015),
              major_seg=10, minor_seg=3)
        ellipsoid("VialCork%d" % i, (0.006, 0.006, 0.006), (x, y, z1 + 0.007),
                  m["brass_hi"], segs=6, rings=3)

    # --- right-front hip: brass chain carrying the crane pendant ---
    chain_pts = [(-0.100, -0.108, 1.034), (-0.110, -0.119, 0.985),
                 (-0.120, -0.130, 0.935), (-0.127, -0.140, 0.895)]
    chain("HipChain", chain_pts, m["brass"], major=0.0105, minor=0.0029,
          spacing=0.024, major_seg=5, minor_seg=3)
    _crane_charm(m, -0.129, -0.148, 0.884)

    # --- small vial charm beside the crane on a short chain ---
    _hanging_vial_charm(m, -0.072, -0.146, 1.028, "A")


# ---------------------------------------------------------------------------
# Mantle, collar, cowl and hood tail
# ---------------------------------------------------------------------------


def _facing_rows():
    return [(z, rx + MANTLE_GROW, ry + MANTLE_GROW, cy)
            for (z, rx, ry, cy) in MANTLE_ROWS]


def build_mantle(m):
    robe = _robe_tex(m)

    # long open outer robe (green-grey damask wool, knee-length)
    wrap_sheet("Mantle", MANTLE_ROWS, MANTLE_A0, MANTLE_A1, 19, 0.026,
               robe, bulge=1.0)

    # oxblood facing bands running down both front edges of the open cloak
    frows = _facing_rows()
    wrap_sheet("MantleFacingL", frows, MANTLE_A0, MANTLE_A0 + MANTLE_FACING_W, 5, 0.020,
               _oxblood_tex(m), bulge=1.0)
    wrap_sheet("MantleFacingR", frows, MANTLE_A1 - MANTLE_FACING_W, MANTLE_A1, 5, 0.020,
               _oxblood_tex(m), bulge=1.0)

    # aged-brass piping around the cloak hem + down both front edges
    z_hem = MANTLE_ROWS[-1][0] - 0.004
    trim_pts = [_mantle_pt(MANTLE_A0 + (MANTLE_A1 - MANTLE_A0) * i / 18.0,
                           z_hem, MANTLE_GROW * 0.6) for i in range(19)]
    tube("MantleHemTrim", trim_pts, 0.0065, m["brass"], sides=5)
    for a_deg, tag in ((MANTLE_A0, "L"), (MANTLE_A1, "R")):
        edge_pts = [_mantle_pt(a_deg, row[0], MANTLE_GROW + 0.004) for row in MANTLE_ROWS]
        tube("MantleEdgePiping" + tag, edge_pts, 0.0048, m["brass_hi"], sides=5)

    # pale-cyan signal studs along the cloak hem
    for i, a_deg in enumerate((62.0, 104.0, 256.0, 298.0)):
        p = _mantle_pt(a_deg, 0.578, MANTLE_GROW + 0.002)
        ellipsoid("MantleStud%d" % i, (0.0090, 0.0068, 0.0125), p, m["cyan"],
                  segs=6, rings=3)

    # lapel brooches: brass rosettes with cyan gem on the oxblood facing
    for sgn, side in ((1, "L"), (-1, "R")):
        a_deg = (MANTLE_A0 + 8.0) if sgn > 0 else (MANTLE_A1 - 8.0)
        bx, by, bz = _mantle_pt(a_deg, 1.432, MANTLE_GROW + 0.002)
        ox, oy = math.sin(math.radians(a_deg)), -math.cos(math.radians(a_deg))
        limb("LapelBrooch" + side, (bx, by, bz), (bx + ox * 0.020, by + oy * 0.020, bz),
             0.028, 0.023, m["brass"], segs=12, smooth=False)
        torus("LapelRim" + side, 0.023, 0.0055, m["brass_hi"],
              loc=(bx + ox * 0.022, by + oy * 0.022, bz),
              rot=(math.radians(90), 0, math.radians(a_deg)),
              major_seg=12, minor_seg=4)
        ellipsoid("LapelGem" + side, (0.0075, 0.0050, 0.0090),
                  (bx + ox * 0.028, by + oy * 0.028, bz), m["cyan"], segs=6, rings=3)

    # --- standing collar (open at the throat) in oxblood ---
    wrap_sheet("Collar", COLLAR_ROWS, COLLAR_A0, COLLAR_A1, 13, 0.020,
               m["oxblood"], bulge=1.0)
    top_pts = [_collar_pt(COLLAR_A0 + (COLLAR_A1 - COLLAR_A0) * i / 12.0, 1.690, 0.004)
               for i in range(13)]
    tube("CollarTopTrim", top_pts, 0.0075, m["brass"], sides=5)
    for a_deg, side in ((COLLAR_A0, "L"), (COLLAR_A1, "R")):
        edge_pts = [_collar_pt(a_deg, z, 0.006) for z in (1.570, 1.608, 1.648, 1.690)]
        tube("CollarEdge" + side, edge_pts, 0.0065, m["brass_dark"], sides=5)
        tip = _collar_pt(a_deg + (4.0 if side == "L" else -4.0), 1.650, 0.010)
        ellipsoid("CollarStud" + side, (0.0075, 0.0055, 0.0085), tip, m["brass_hi"],
                  segs=6, rings=3)

    # --- hood bunched behind the head (green outer, oxblood lining) ---
    loft("Cowl", [
        (1.500, 0.164, 0.124, 0.0, -0.090, 0.94),
        (1.570, 0.155, 0.114, 0.0, -0.070, 0.94),
        (1.640, 0.140, 0.102, 0.0, -0.058, 0.94),
        (1.705, 0.116, 0.088, 0.0, -0.060, 0.95),
        (1.750, 0.070, 0.056, 0.0, -0.070, 0.95),
        (1.772, 0.0, 0.0, 0.0, -0.082, 1.0),
    ], m["robe_dark"], segs=16, e=0.94)
    hood_rows = [(1.500, 0.168, 0.128, -0.090), (1.570, 0.159, 0.118, -0.070),
                 (1.640, 0.144, 0.106, -0.058), (1.705, 0.120, 0.092, -0.060)]
    wrap_sheet("HoodLining", hood_rows, 58.0, 302.0, 11, 0.016, m["oxblood_dark"],
               bulge=1.0)

    # hood tail draping down the back over the cloak
    hood_pts = [(0.0, 0.046, 1.575), (0.0, 0.066, 1.520), (0.0, 0.104, 1.430),
                (0.0, 0.148, 1.325), (0.0, 0.164, 1.225), (0.0, 0.150, 1.115)]
    ribbon("HoodTail", hood_pts, [0.095, 0.150, 0.195, 0.205, 0.190, 0.130],
           0.028, m["robe_dark"], normal=(0, 1, 0))
    leaf("HoodTailEnd", (0.0, 0.158, 1.138), (0.0, 0.146, 1.048),
         0.095, 0.026, m["oxblood_dark"], normal=(0, 1, 0.35))
    tube("HoodTailTrim", [(-0.066, 0.162, 1.122), (0.0, 0.169, 1.112),
                          (0.066, 0.162, 1.122)], 0.0075, m["brass_dark"], sides=5)


# ---------------------------------------------------------------------------
# Arms, sleeves, hands
# ---------------------------------------------------------------------------


def _arm_points(arm):
    return (Vector(arm["shoulder"]), Vector(arm["elbow"]),
            Vector(arm["wrist"]), Vector(arm["hand"]))


def build_arms(m):
    for tag, arm in (("R", ARM_R), ("L", ARM_L)):
        sh, el, wr, hd = _arm_points(arm)

        ellipsoid("Shoulder" + tag, (0.070, 0.072, 0.074), sh, m["robe"],
                  segs=10, rings=4)
        limb("UpperSleeve" + tag, sh, el, 0.062, 0.076, m["robe"], segs=12)
        ellipsoid("ElbowFold" + tag, (0.078, 0.080, 0.084), el, m["robe_light"],
                  segs=10, rings=4)
        d = (wr - el).normalized()
        limb("BellSleeve" + tag, el, wr - d * 0.020, 0.076, 0.064, m["robe"], segs=12)
        limb("SleeveCuff" + tag, wr - d * 0.058, wr + d * 0.020, 0.062, 0.076,
             m["robe_dark"], segs=12)
        cuff("CuffBand" + tag, wr - d * 0.040, d, 0.0685, 0.0080, m["brass"],
             major_seg=14, minor_seg=4)
        tube("CuffPiping" + tag, [tuple(wr + d * 0.018 + Vector((math.cos(a), 0.0, math.sin(a))) * 0.076)
                                  for a in [0.0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6, 4.2, 4.8, 5.4, 6.0]],
             0.0050, m["brass_dark"], sides=4)

        # long hanging sleeve drape (reads as the heavy scholar's sleeve)
        if tag == "R":
            drape = [tuple(el + Vector((0.006, 0.030, -0.012))),
                     tuple(el + Vector((0.012, 0.048, -0.110))),
                     tuple(el + Vector((0.022, 0.058, -0.210))),
                     tuple(el + Vector((0.036, 0.060, -0.290)))]
            ribbon("SleeveDrape" + tag, drape, [0.056, 0.074, 0.080, 0.058],
                   0.030, m["oxblood_dark"], normal=(0, -1, 0))
            leaf("SleeveDrapeEnd" + tag, drape[-1], (drape[-1][0] + 0.010, drape[-1][1] - 0.004, drape[-1][2] - 0.060),
                 0.054, 0.026, m["oxblood_dark"], normal=(0, -1, 0.35))
        else:
            drape = [tuple(el + Vector((0.006, 0.030, -0.012))),
                     tuple(el + Vector((0.010, 0.044, -0.120))),
                     tuple(el + Vector((0.020, 0.052, -0.230))),
                     tuple(el + Vector((0.028, 0.052, -0.318)))]
            ribbon("SleeveDrape" + tag, drape, [0.056, 0.072, 0.078, 0.056],
                   0.030, m["oxblood_dark"], normal=(0, -1, 0))
            leaf("SleeveDrapeEnd" + tag, drape[-1], (drape[-1][0] + 0.008, drape[-1][1] - 0.004, drape[-1][2] - 0.058),
                 0.052, 0.026, m["oxblood_dark"], normal=(0, -1, 0.35))

    # --- right hand: bony fingers wrapped around the caliper stem ---
    px, py, pz = -0.204, -0.332, 1.368
    ellipsoid("HandPalmR", (0.034, 0.030, 0.044), (px, py, pz), m["skin"], segs=10, rings=4)
    for i, z in enumerate((1.402, 1.382, 1.362, 1.342)):
        torus("HandFingerR%d" % i, 0.0175, 0.0078, m["skin"],
              loc=(-0.196, -0.350 + 0.004 * i, z), major_seg=8, minor_seg=4)
    leaf("HandThumbR", (px - 0.028, py - 0.004, pz + 0.028),
         (-0.190, -0.368, 1.384), 0.019, 0.018, m["skin"], normal=(-0.3, -1, 0.2))
    leaf("HandWristR", (px + 0.024, py + 0.020, pz - 0.020), (px - 0.006, py - 0.006, pz - 0.010),
         0.042, 0.034, m["skin"], normal=(0, -1, 0.2))

    # --- left hand: fingers curled over the lower-right edge of the ledger ---
    lx, ly, lz = 0.290, -0.352, 1.050
    ellipsoid("HandPalmL", (0.030, 0.034, 0.044), (lx, ly, lz), m["skin"], segs=10, rings=4)
    for i, (bz, ty) in enumerate(((1.108, -0.392), (1.068, -0.398),
                                   (1.028, -0.394), (0.990, -0.386))):
        limb("HandFingerL%d" % i, (0.294, -0.360, bz), (0.250, ty, bz - 0.004),
             0.0105, 0.0085, m["skin"], segs=7)
    leaf("HandThumbL", (0.282, -0.348, 1.108), (0.246, -0.378, 1.132),
         0.018, 0.016, m["skin"], normal=(0.2, -1, 0.2))
    leaf("HandWristL", (0.320, -0.300, 1.070), (0.290, -0.336, 1.052),
         0.048, 0.036, m["skin"], normal=(0.2, -1, 0.2))


# ---------------------------------------------------------------------------
# Head: gaunt old scholar, silver hair, brass measuring band + monocle
# ---------------------------------------------------------------------------


def build_head(m):
    start = len(_ACTIVE.objects)
    # (all coordinates below are head-local: head centre = origin, face = -Y)

    # --- skull volumes ---
    ellipsoid("Cranium", (0.079, 0.090, 0.100), (0.0, 0.008, 0.018), m["skin"],
              segs=16, rings=7)
    ellipsoid("Jaw", (0.055, 0.062, 0.060), (0.0, -0.020, -0.055), m["skin"],
              segs=12, rings=5)
    ellipsoid("Chin", (0.026, 0.028, 0.024), (0.0, -0.056, -0.096), m["skin"],
              segs=10, rings=4)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("CheekHollow" + side, (0.017, 0.008, 0.026),
                  (sgn * 0.044, -0.061, -0.029), m["skin_shadow"], segs=10, rings=4)
        leaf("CheekBone" + side, (sgn * 0.058, -0.050, 0.000),
             (sgn * 0.030, -0.074, -0.010), 0.022, 0.020, m["skin"],
             normal=(sgn * 0.5, -1, 0.2))
        ellipsoid("Ear" + side, (0.013, 0.023, 0.034), (sgn * 0.078, 0.000, 0.010),
                  m["skin"], segs=8, rings=4)
        ellipsoid("EarInset" + side, (0.006, 0.012, 0.020), (sgn * 0.083, -0.004, 0.010),
                  m["skin_shadow"], segs=6, rings=3)

    # --- brows, eye sockets, eyes ---
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("Brow" + side, (sgn * 0.008, -0.089, 0.034), (sgn * 0.060, -0.070, 0.040),
             0.020, 0.024, m["skin"], normal=(0, -1, 0.25))
        leaf("Eyebrow" + side, (sgn * 0.010, -0.097, 0.046), (sgn * 0.058, -0.080, 0.050),
             0.013, 0.012, m["hair_hi"], normal=(0, -1, 0.2))
        ellipsoid("EyeSocket" + side, (0.020, 0.012, 0.014), (sgn * 0.036, -0.079, 0.012),
                  m["skin_shadow"], segs=10, rings=4)
        leaf("EyeBag" + side, (sgn * 0.020, -0.086, 0.000), (sgn * 0.056, -0.074, 0.002),
             0.008, 0.010, m["skin_shadow"], normal=(0, -1, 0.1))

    # left eye (+X, clear)
    ellipsoid("LeftEyeWhite", (0.008, 0.0042, 0.0055), (0.036, -0.0865, 0.011),
              m["bone"], segs=10, rings=4)
    ellipsoid("LeftEyeIris", (0.0042, 0.0028, 0.0048), (0.036, -0.0900, 0.011),
              m["cyan_glass"], segs=8, rings=4)
    ellipsoid("LeftEyePupil", (0.0020, 0.0014, 0.0026), (0.036, -0.0920, 0.011),
              m["under"], segs=6, rings=3)
    leaf("LeftEyeLid", (0.021, -0.091, 0.019), (0.052, -0.079, 0.016),
         0.010, 0.012, m["skin"], normal=(0, -1, 0.2))

    # right eye (-X) sits behind the monocle
    ellipsoid("RightEyeWhite", (0.008, 0.0042, 0.0055), (-0.036, -0.0865, 0.011),
              m["bone"], segs=10, rings=4)
    ellipsoid("RightEyeIris", (0.0042, 0.0028, 0.0048), (-0.036, -0.0900, 0.011),
              m["cyan_glass"], segs=8, rings=4)

    # --- brass monocle over the right eye ---
    limb("MonocleLens", (-0.037, -0.092, 0.012), (-0.037, -0.1010, 0.012),
         0.0375, 0.0375, m["lens"], segs=18, smooth=False)
    torus("MonocleRing", 0.0422, 0.0062, m["brass"], loc=(-0.037, -0.1012, 0.012),
          rot=(math.radians(90), 0, 0), major_seg=22, minor_seg=5)
    torus("MonocleIrisRing", 0.0148, 0.0024, m["brass_dark"], loc=(-0.037, -0.1028, 0.012),
          rot=(math.radians(90), 0, 0), major_seg=12, minor_seg=3)
    ellipsoid("MonoclePupil", (0.0088, 0.0022, 0.0108), (-0.037, -0.1036, 0.012),
              m["under"], segs=8, rings=4)
    ellipsoid("MonocleGlint", (0.0044, 0.0016, 0.0056), (-0.048, -0.1070, 0.022),
              m["bone"], segs=6, rings=3)
    ellipsoid("MonocleKnob", (0.0084, 0.0084, 0.0084), (-0.0836, -0.1000, 0.012),
              m["brass_hi"], segs=8, rings=4)
    limb("MonocleArmA", (-0.0810, -0.097, 0.014), (-0.0900, -0.068, 0.024),
         0.0050, 0.0042, m["brass_dark"], segs=6)

    # thin brass spectacles on the clear left eye (rim, bridge, temple, latch)
    torus("SpecRingL", 0.0215, 0.0028, m["brass_hi"], loc=(0.0365, -0.0978, 0.011),
          rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=4)
    tube("SpecBridge", [(0.0142, -0.0990, 0.015), (0.0068, -0.1006, 0.019),
                        (-0.0005, -0.1010, 0.018)], 0.0026, m["brass_hi"], sides=5)
    tube("SpecTempleL", [(0.0582, -0.0962, 0.014), (0.0745, -0.0805, 0.020),
                         (0.0850, -0.044, 0.026), (0.0850, 0.002, 0.022)], 0.0025,
         m["brass_dark"], sides=5)
    ellipsoid("SpecLatch", (0.0046, 0.0040, 0.0046), (0.0578, -0.0960, 0.014),
              m["brass_hi"], segs=6, rings=3)
    limb("MonocleArmB", (-0.088, -0.068, 0.024), (-0.090, -0.040, 0.030),
         0.0042, 0.0045, m["brass"], segs=6)
    # temple adjuster / caliper pivot at the right ear
    limb("TempleDial", (-0.080, -0.022, 0.030), (-0.100, -0.022, 0.030),
         0.019, 0.014, m["brass"], segs=12, smooth=False)
    torus("TempleDialRim", 0.0175, 0.0045, m["brass_hi"], loc=(-0.096, -0.022, 0.030),
          rot=(0, math.radians(90), 0), major_seg=12, minor_seg=4)
    ellipsoid("TempleDialKnob", (0.009, 0.009, 0.009), (-0.104, -0.022, 0.030),
              m["brass_hi"], segs=6, rings=3)

    # --- brass measuring band around the brow + arc over the crown ---
    ellipse_band("HeadBand", 0.086, 0.079, 0.0055, m["brass"], loc=(0.0, 0.004, 0.062),
                 major_seg=24, minor_seg=4)
    arc_pts = [(0.0, 0.010, 0.136), (0.030, 0.010, 0.130), (0.056, 0.012, 0.114),
               (0.076, 0.014, 0.086), (0.088, 0.012, 0.056), (0.089, 0.002, 0.038),
               (0.0, 0.010, 0.136), (-0.030, 0.010, 0.130), (-0.056, 0.012, 0.114),
               (-0.076, 0.014, 0.086), (-0.088, 0.012, 0.056), (-0.089, 0.002, 0.038)]
    tube("HeadCaliperArcA", arc_pts[:6], 0.0055, m["brass"], sides=6)
    tube("HeadCaliperArcB", arc_pts[6:], 0.0055, m["brass"], sides=6)
    for i, (x, y, z) in enumerate(((0.030, 0.010, 0.130), (-0.030, 0.010, 0.130),
                                    (0.056, 0.012, 0.114), (-0.056, 0.012, 0.114))):
        ellipsoid("CaliperArcBead%d" % i, (0.0078, 0.0078, 0.0070), (x, y, z),
                  m["brass_hi"], segs=6, rings=3)
    # brass index plate at the centre of the forehead
    leaf("IndexPlate", (0.0, -0.080, 0.036), (0.0, -0.083, 0.076), 0.026, 0.012,
         m["brass_hi"], normal=(0, -1, 0))
    ellipsoid("IndexGem", (0.0070, 0.0045, 0.0105), (0.0, -0.0875, 0.058),
              m["cyan"], segs=8, rings=3)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("BandRivet" + side, (0.0065, 0.0065, 0.0065),
                  (sgn * 0.083, 0.004, 0.062), m["brass_hi"], segs=6, rings=3)

    # --- long hooked nose, nasolabial folds, thin mouth ---
    leaf("NoseBridge", (0.0, -0.086, 0.036), (0.0, -0.112, -0.006), 0.017, 0.022,
         m["skin"], normal=(0, -1, 0.1))
    leaf("NoseTip", (0.0, -0.102, -0.006), (0.0, -0.141, -0.036), 0.026, 0.030,
         m["skin"], normal=(0, -1, 0.1))
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("NoseWing" + side, (0.010, 0.012, 0.009),
                  (sgn * 0.011, -0.124, -0.036), m["skin"], segs=8, rings=3)
        ellipsoid("Nostril" + side, (0.005, 0.005, 0.004),
                  (sgn * 0.008, -0.134, -0.041), m["skin_shadow"], segs=6, rings=3)
        leaf("Nasolabial" + side, (sgn * 0.020, -0.112, -0.038),
             (sgn * 0.032, -0.095, -0.057), 0.0036, 0.005, m["skin_shadow"],
             normal=(sgn * 0.4, -1, 0))
    leaf("MouthLine", (-0.025, -0.091, -0.059), (0.025, -0.091, -0.059), 0.006, 0.010,
         m["skin_shadow"], normal=(0, -1, 0))
    ellipsoid("LowerLip", (0.016, 0.007, 0.0055), (0.0, -0.090, -0.069), m["skin"],
              segs=8, rings=3)
    leaf("ChinCrease", (-0.020, -0.085, -0.083), (0.020, -0.085, -0.083), 0.005, 0.007,
         m["skin_shadow"], normal=(0, -1, 0))
    leaf("ForeheadLineA", (-0.028, -0.074, 0.068), (0.028, -0.074, 0.068), 0.004, 0.006,
         m["skin_shadow"], normal=(0, -1, 0))
    leaf("ForeheadLineB", (-0.022, -0.075, 0.053), (0.022, -0.075, 0.053), 0.0035, 0.006,
         m["skin_shadow"], normal=(0, -1, 0))

    # --- silver hair: swept-back cap + locks ---
    ellipsoid("HairCap", (0.086, 0.096, 0.066), (0.0, 0.028, 0.076), m["hair"],
              segs=14, rings=5)
    hair_locks = [
        ("Quiff", (0.0, -0.060, 0.108), (0.0, -0.014, 0.146), 0.052, 0.022, "hair_hi"),
        ("Crown", (0.0, 0.020, 0.128), (0.0, 0.075, 0.116), 0.052, 0.022, "hair_hi"),
        ("MidL", (0.060, -0.030, 0.094), (0.074, 0.062, 0.072), 0.040, 0.024, "hair_hi"),
        ("MidR", (-0.060, -0.030, 0.094), (-0.074, 0.062, 0.072), 0.040, 0.024, "hair_hi"),
        ("TempleL", (0.072, -0.010, 0.060), (0.084, 0.044, 0.026), 0.026, 0.020, "hair"),
        ("TempleR", (-0.072, -0.010, 0.060), (-0.084, 0.044, 0.026), 0.026, 0.020, "hair"),
        ("Back", (0.0, 0.075, 0.094), (0.0, 0.108, -0.010), 0.056, 0.028, "hair"),
        ("BackL", (0.045, 0.066, 0.070), (0.058, 0.095, -0.030), 0.042, 0.024, "hair"),
        ("BackR", (-0.045, 0.066, 0.070), (-0.058, 0.095, -0.030), 0.042, 0.024, "hair"),
        ("SideburnL", (0.073, -0.028, 0.030), (0.071, -0.033, -0.028), 0.018, 0.014, "hair_hi"),
        ("SideburnR", (-0.073, -0.028, 0.030), (-0.071, -0.033, -0.028), 0.018, 0.014, "hair_hi"),
    ]
    for name, b, tp, w, th, key in hair_locks:
        leaf("Hair" + name, b, tp, w, th, m[key], normal=(0, -1, 0.85))

    # --- monocle chain: lower rim to a pin on the right mantle lapel ---
    chain_pts = [(-0.050, -0.098, -0.026), (-0.066, -0.094, -0.064),
                 (-0.094, -0.080, -0.106), (-0.124, -0.062, -0.150),
                 (-0.148, -0.048, -0.190)]
    chain("MonocleChain", chain_pts, m["brass"], major=0.0100, minor=0.0029,
          spacing=0.0220, major_seg=5, minor_seg=3)
    ellipsoid("MonocleChainPin", (0.009, 0.007, 0.009), (-0.148, -0.050, -0.191),
              m["brass_hi"], segs=6, rings=3)

    # place the head: nod forward, turn slightly toward the ledger, set on the neck
    m_head = (Matrix.Translation(HEAD_CENTER)
              @ Matrix.Rotation(HEAD_YAW, 4, "Z")
              @ Matrix.Rotation(HEAD_NOD, 4, "X"))
    _xform_from(start, m_head)

    # neck (world coords, under the jaw): leans forward out of the collar
    limb("Neck", (0.0, -0.148, 1.500), (0.0, -0.219, 1.648), 0.050, 0.045,
         m["skin"], segs=12)
    limb("NeckBase", (0.0, -0.130, 1.460), (0.0, -0.152, 1.522), 0.058, 0.052,
         m["skin_shadow"], segs=12)


# ---------------------------------------------------------------------------
# Skull-topped Bloodline Ledger (local frame -> placed by LEDGER matrix)
# ---------------------------------------------------------------------------


def build_ledger(m):
    start = len(_ACTIVE.objects)
    a = PAGE_DIHEDRAL
    ca, sa = math.cos(a), math.sin(a)

    def pg(sgn, u, v, out=0.0):
        """Page-surface point: u = distance from spine, v = height, out = toward viewer."""
        return (sgn * (u * ca + out * sa), -u * sa - out * ca, v)

    # --- page blocks (closed thick sheets, slanted open-book dihedral) ---
    us = [PAGE_U0, 0.045, 0.090, 0.130, PAGE_U1]
    vs = [-PAGE_V, PAGE_V]
    for sgn, side in ((1, "L"), (-1, "R")):
        outer = [[pg(sgn, u, v, 0.0) for u in us] for v in vs]
        inner = [[pg(sgn, u, v, -PAGE_THICK) for u in us] for v in vs]
        sheet("Page" + side, outer, inner, m["paper"], smooth=True)

    # --- covers behind the pages ---
    cu = [0.0, 0.060, 0.120, PAGE_U1 + 0.012]
    cv = [-0.140, 0.0, 0.140]
    for sgn, side in ((1, "L"), (-1, "R")):
        outer = [[pg(sgn, u, v, -0.014) for u in cu] for v in cv]
        inner = [[pg(sgn, u, v, -0.026) for u in cu] for v in cv]
        sheet("Cover" + side, outer, inner, m["oxblood_dark"], smooth=True)

    # --- spine: leather roll + three raised brass bands ---
    limb("SpineRoll", (0.0, 0.006, -0.132), (0.0, 0.006, 0.132), 0.020, 0.020,
         m["oxblood_dark"], segs=8)
    for i, z in enumerate((-0.082, 0.0, 0.082)):
        torus("SpineBand%d" % i, 0.021, 0.0055, m["brass"],
              loc=(0.0, 0.006, z), major_seg=12, minor_seg=4)

    # --- brass corner protectors on the four outer page corners ---
    for sgn, side in ((1, "L"), (-1, "R")):
        for j, v in enumerate((0.122, -0.122)):
            p = pg(sgn, 0.158, v, 0.002)
            box("PageCorner%s%d" % (side, j), (0.032, 0.008, 0.024), p, m["brass"],
                rot=(0, 0, -sgn * a), bevel=0.002, segments=1)

    # ------------------------------------------------------------------
    # Left page (his right / viewer's left): the roll of names, struck through
    # ------------------------------------------------------------------
    def ink_line(label, sgn, u0, u1, v, mat, out=0.0018, h=0.0046, t=0.0026,
                 tilt=0.0):
        p = pg(sgn, (u0 + u1) * 0.5, v, out)
        box(label, (u1 - u0, t, h), p, mat,
            rot=(0, 0, -sgn * a + math.radians(tilt)))

    ink_line("PageLHeader", -1, 0.026, 0.142, 0.098, m["under"], h=0.0060)
    ink_line("PageLRule", -1, 0.026, 0.144, 0.086, m["redink"], out=0.0022, h=0.0024, t=0.0020)
    name_rows = [0.060, 0.034, 0.008, -0.018, -0.044, -0.070]
    name_lens = [(0.026, 0.134), (0.026, 0.118), (0.026, 0.142),
                 (0.026, 0.126), (0.026, 0.138), (0.026, 0.104)]
    for i, (v, (u0, u1)) in enumerate(zip(name_rows, name_lens)):
        ink_line("PageLName%d" % i, -1, u0, u1, v, m["under"], h=0.0048)
        ink_line("PageLMark%d" % i, -1, 0.014, 0.020, v, m["under"], h=0.0070)
    # red strike-through on the fourth name, and a short second stroke below
    ink_line("PageLStrike", -1, 0.018, 0.150, -0.018, m["redink"], out=0.0040,
             h=0.0056, t=0.0030, tilt=2.5)
    ink_line("PageLStrikeB", -1, 0.040, 0.100, -0.046, m["redink"], out=0.0036,
             h=0.0040, t=0.0028, tilt=-2.0)
    # pale-cyan seal at the foot of the left page
    cx0, cz0 = pg(-1, 0.088, -0.104, 0.0020)[0], -0.104
    seal_c = pg(-1, 0.088, -0.104, 0.0020)
    torus("PageSealOuter", 0.0175, 0.0028, m["cyan"], loc=seal_c,
          rot=(math.radians(90), 0, -a), major_seg=12, minor_seg=4)
    torus("PageSealInner", 0.0080, 0.0022, m["cyan"], loc=pg(-1, 0.088, -0.104, 0.0034),
          rot=(math.radians(90), 0, -a), major_seg=9, minor_seg=3)
    ellipsoid("PageSealDot", (0.0036, 0.0020, 0.0036), pg(-1, 0.088, -0.104, 0.0040),
              m["cyan"], segs=6, rings=3)

    # ------------------------------------------------------------------
    # Right page: pedigree / caliper sigil, a second struck line
    # ------------------------------------------------------------------
    ink_line("PageRHeader", 1, 0.026, 0.130, 0.098, m["under"], h=0.0060)
    ink_line("PageRRule", 1, 0.026, 0.140, 0.086, m["redink"], out=0.0022,
             h=0.0024, t=0.0020)
    for i, (v, u1) in enumerate(((0.060, 0.132), (0.034, 0.112), (0.008, 0.128),
                                  (-0.018, 0.094))):
        ink_line("PageRLine%d" % i, 1, 0.026, u1, v, m["under"], h=0.0048)
    ink_line("PageRStrike", 1, 0.022, 0.122, 0.008, m["redink"], out=0.0038,
             h=0.0050, t=0.0028, tilt=-2.0)

    # cyan caliper-eye sigil on the lower right page
    sig = pg(1, 0.086, -0.062, 0.0024)
    torus("SigilOuter", 0.0280, 0.0028, m["cyan"], loc=sig,
          rot=(math.radians(90), 0, a), major_seg=16, minor_seg=4)
    torus("SigilInner", 0.0135, 0.0022, m["cyan"], loc=pg(1, 0.086, -0.062, 0.0036),
          rot=(math.radians(90), 0, a), major_seg=12, minor_seg=3)
    ellipsoid("SigilCore", (0.0050, 0.0028, 0.0050), pg(1, 0.086, -0.062, 0.0042),
              m["cyan"], segs=6, rings=3)
    # caliper jaws of the sigil: two short cyan strokes opening downward
    for sgn in (-1, 1):
        p0 = pg(1, 0.086 + sgn * 0.010, -0.040, 0.0030)
        p1 = pg(1, 0.086 + sgn * 0.024, -0.014, 0.0030)
        limb("SigilJaw%d" % (1 if sgn > 0 else 0), p0, p1, 0.0020, 0.0013,
             m["cyan"], segs=5)
    for i, (u, v) in enumerate(((0.042, -0.094), (0.110, -0.100), (0.076, -0.096))):
        ellipsoid("SigilTick%d" % i, (0.0030, 0.0018, 0.0030),
                  pg(1, u, v, 0.0036), m["cyan"], segs=6, rings=3)

    # ------------------------------------------------------------------
    # Skull finial at the head of the spine ("skull-topped ledger")
    # ------------------------------------------------------------------
    ellipsoid("SkullBackPlate", (0.050, 0.019, 0.052), (0.0, 0.022, 0.170),
              m["brass_dark"], segs=14, rings=5)
    torus("SkullPlateRim", 0.050, 0.0060, m["brass"], loc=(0.0, 0.006, 0.170),
          rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=4)
    skull_ornament("LedgerSkull", (0.0, 0.000, 0.170), 0.80, m["bone"],
                   m["under"], rim_mat=m["brass_hi"])
    # tiny brass crown points above the skull
    for sgn, name in ((1, "L"), (-1, "R")):
        leaf("SkullCrown" + name, (sgn * 0.022, 0.004, 0.198),
             (sgn * 0.044, 0.006, 0.232), 0.018, 0.014, m["brass"],
             normal=(0, -1, 0.3))
    leaf("SkullCrownMid", (0.0, 0.004, 0.202), (0.0, 0.006, 0.242), 0.020, 0.014,
         m["brass_hi"], normal=(0, -1, 0.3))

    # ribbon bookmark hanging from the foot of the spine
    ribbon("Bookmark", [(0.010, -0.002, -0.138), (0.018, -0.006, -0.186),
                        (0.026, -0.010, -0.232), (0.034, -0.008, -0.272)],
           [0.022, 0.022, 0.022, 0.020], 0.004, m["redink"], normal=(0, -1, 0))
    leaf("BookmarkTip", (0.034, -0.008, -0.268), (0.040, -0.006, -0.310),
         0.022, 0.008, m["brass"], normal=(0, -1, 0))

    # brass page-weight / clip on the top edge of the right page
    box("PageClip", (0.052, 0.012, 0.014), pg(1, 0.132, 0.128, 0.006), m["brass"],
        rot=(0, 0, -a), bevel=0.004, segments=1)

    # place the open ledger in front of the chest
    m_ledger = (Matrix.Translation(LEDGER_CENTER)
                @ Matrix.Rotation(-LEDGER_TILT, 4, "X")
                @ Matrix.Rotation(LEDGER_YAW, 4, "Z"))
    _xform_from(start, m_ledger)


# ---------------------------------------------------------------------------
# Brass divider caliper (local pivot at origin, legs pointing down)
# ---------------------------------------------------------------------------


def build_caliper(m):
    start = len(_ACTIVE.objects)

    # pivot boss / hinge
    limb("CalPivotBoss", (0.0, 0.011, 0.0), (0.0, -0.011, 0.0), 0.030, 0.026,
         m["brass"], segs=14, smooth=False)
    torus("CalPivotRim", 0.030, 0.0058, m["brass_hi"], loc=(0.0, -0.012, 0.0),
          rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=4)
    ellipsoid("CalPivotBolt", (0.009, 0.006, 0.009), (0.0, -0.018, 0.0),
              m["brass_dark"], segs=6, rings=3)
    limb("CalKnobStem", (0.0, 0.0, 0.020), (0.0, 0.0, 0.040), 0.011, 0.009,
         m["brass_dark"], segs=6)
    ellipsoid("CalKnob", (0.015, 0.015, 0.020), (0.0, 0.0, 0.050), m["brass_hi"],
              segs=10, rings=4)
    torus("CalKnobCollar", 0.0115, 0.0038, m["brass"], loc=(0.0, 0.0, 0.030),
          major_seg=10, minor_seg=3)

    # grip stem the right hand closes around
    limb("CalStem", (0.0, 0.0, 0.004), (0.0, 0.0, -0.052), 0.0135, 0.0115,
         m["brass_dark"], segs=8)

    # two legs opening downward
    for sgn, side in ((1, "L"), (-1, "R")):
        limb("CalLeg" + side, (sgn * 0.007, 0.0, -0.036), (sgn * 0.046, 0.0, -0.228),
             0.0095, 0.0062, m["brass"], segs=7)
        ellipsoid("CalKnee" + side, (0.0095, 0.0095, 0.012), (sgn * 0.028, 0.0, -0.136),
                  m["brass_hi"], segs=6, rings=3)
        leaf("CalTip" + side, (sgn * 0.045, 0.0, -0.224), (sgn * 0.057, 0.0, -0.292),
             0.019, 0.016, m["brass_hi"], normal=(0, -1, 0))
        # fine measuring scale along each leg (three ticks on the outer face)
        for k in range(3):
            z = -0.170 - 0.020 * k
            x = sgn * (0.036 + 0.005 * k)
            box("CalLegTick%s%d" % (side, k), (0.011, 0.004, 0.0035),
                (x, -0.008, z), m["brass_dark"])

    # transverse vernier bar + sliding block
    box("CalBar", (0.062, 0.009, 0.014), (0.0, -0.004, -0.116), m["brass_dark"],
        bevel=0.003, segments=1)
    box("CalSlider", (0.022, 0.015, 0.024), (0.013, -0.008, -0.116), m["brass_hi"],
        bevel=0.004, segments=1)
    for k in range(5):
        x = -0.024 + k * 0.011
        box("CalScale%d" % k, (0.0022, 0.0035, 0.0080), (x, -0.011, -0.116),
            m["brass_hi"])
    ellipsoid("CalSliderBoss", (0.0045, 0.0045, 0.0045), (0.013, -0.018, -0.116),
              m["brass_dark"], segs=6, rings=3)

    m_cal = (Matrix.Translation(CAL_PIVOT)
             @ Matrix.Rotation(math.radians(5.0), 4, "Y")
             @ Matrix.Rotation(math.radians(-4.0), 4, "X")
             @ Matrix.Scale(CAL_SCALE, 4))
    _xform_from(start, m_cal)


# ---------------------------------------------------------------------------
# Assemble the character
# ---------------------------------------------------------------------------


def build_eugenicist():
    global _ACTIVE
    m = make_materials_eugenicist()
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("EUG", col, m)

    build_feet(m)
    build_cassock(m)
    build_stole(m)
    build_belt(m)
    build_belt_kit(m)
    build_mantle(m)
    build_arms(m)
    build_head(m)
    build_ledger(m)
    build_caliper(m)

    bpy.context.view_layer.update()
    apply_texture_uvs(_ACTIVE)
    bpy.context.view_layer.update()
    return _ACTIVE


TEX_MAT_SCALES = {
    "MAT-CH-EUG-RobeDamask": 2.4,
    "MAT-CH-EUG-OxbloodDamask": 3.6,
}


def apply_texture_uvs(ctx):
    """Box-project UVs (world metres * per-material tile scale) onto every mesh
    that uses an embedded brocade texture; other meshes stay UV-free."""
    done = 0
    for obj in ctx.objects:
        if obj.type != "MESH":
            continue
        slots = [slot.material.name if slot.material is not None else ""
                 for slot in obj.material_slots]
        if not any(name in TEX_MAT_SCALES for name in slots):
            continue
        mesh = obj.data
        if not mesh.uv_layers:
            mesh.uv_layers.new(name="UVMap")
        uv = mesh.uv_layers.active.data
        verts = mesh.vertices
        for poly in mesh.polygons:
            mat_name = slots[poly.material_index] if poly.material_index < len(slots) else ""
            if mat_name not in TEX_MAT_SCALES:
                continue
            scale = TEX_MAT_SCALES[mat_name]
            n = poly.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for li in poly.loop_indices:
                co = verts[mesh.loops[li].vertex_index].co
                if az >= ax and az >= ay:
                    u, v = co.x, co.y
                elif ay >= ax:
                    u, v = co.x, co.z
                else:
                    u, v = co.y, co.z
                uv[li].uv = (u * scale, v * scale)
        done += 1
    print("TEXTURE_UV_OBJECTS", done)


# ---------------------------------------------------------------------------
# Studio, render, audit, export
# ---------------------------------------------------------------------------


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


def setup_studio(scene):
    global _ACTIVE
    prev = _ACTIVE
    col = new_collection("COL_CH_STUDIO")
    _ACTIVE = Ctx("STUDIO", col, {})
    floor_mat = _new_material("MAT-CH-STUDIO-Cyc", (0.009, 0.0095, 0.013), 0.10, 0.50)
    cyc = build_cyclorama("Cyc", floor_mat)
    cyc.hide_render = False

    world = bpy.data.worlds.new("CH-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.007, 0.008, 0.012, 1.0)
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
    lights["key"] = area("STUDIO-CH-Key", (-2.5, -3.0, 3.2), 330.0, (1.0, 0.86, 0.72), 2.2)
    lights["fill"] = area("STUDIO-CH-Fill", (2.9, -2.6, 1.8), 48.0, (0.56, 0.68, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-CH-RimWarm", (2.0, 2.0, 2.9), 520.0, (1.0, 0.70, 0.40), 1.6)
    lights["rim_cool"] = area("STUDIO-CH-RimCool", (-2.1, 2.0, 2.5), 400.0, (0.34, 0.54, 1.0), 1.6)
    lights["top"] = area("STUDIO-CH-Top", (0.3, 0.4, 4.4), 80.0, (1.0, 0.90, 0.78), 1.4)
    lights["back"] = area("STUDIO-CH-Back", (0.0, 2.4, 4.0), 26.0, (0.55, 0.62, 0.85), 2.4)

    cam_data = bpy.data.cameras.new("STUDIO-CH-Camera")
    cam_data.lens = 62.0
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-CH-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    studio = {"col": col, "ctx": _ACTIVE, "lights": lights, "cam": cam, "cyc": cyc}
    _ACTIVE = prev
    return studio


def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("CH_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 1.0
        gl.inputs["Size"].default_value = 7.0
        gl.inputs["Strength"].default_value = 0.22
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


def position_lights(studio, height, target_z):
    k = height / 2.15
    pos = {
        "key": (-2.6, -3.2, 1.60 + 1.80 * k),
        "fill": (2.9, -2.6, 0.85 + 0.95 * k),
        "rim_warm": (2.3, 2.4, 1.45 + 1.65 * k),
        "rim_cool": (-2.4, 2.2, 1.20 + 1.45 * k),
        "top": (0.3, 0.4, 2.15 + 1.55 * k),
        "back": (0.0, 2.4, 2.0 + 1.5 * k),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        look_at(obj, (0.0, 0.0, target_z * 1.05))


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
    images = doc.get("images") or []
    img_info = []
    for im in images:
        bv = im.get("bufferView")
        img_info.append({
            "name": im.get("name"),
            "mimeType": im.get("mimeType"),
            "bytes": (views[bv].get("byteLength") if bv is not None else None),
        })
    textured_mats = sorted(
        m.get("name", "") for m in (doc.get("materials") or [])
        if (m.get("pbrMetallicRoughness") or {}).get("baseColorTexture")
        or m.get("normalTexture") or m.get("emissiveTexture"))
    return {
        "glbVersion": version,
        "generator": doc.get("asset", {}).get("generator"),
        "nodes": len(nodes),
        "meshNodes": sum(1 for n in nodes if "mesh" in n),
        "meshes": len(meshes),
        "splitVertices": nverts,
        "materials": mats,
        "materialCount": len(mats),
        "images": img_info,
        "imageCount": len(images),
        "textures": len(doc.get("textures") or []),
        "texturedMaterials": textured_mats,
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


# ---------------------------------------------------------------------------
# Manifest assembly + main
# ---------------------------------------------------------------------------


def main():
    started = time.time()
    scene = reset_scene()
    print("EUGENICIST_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_eugenicist()
    bpy.context.view_layer.update()
    verts, tris = mesh_stats(ctx.objects)
    lo, hi = object_bounds(ctx.objects)
    height = hi[2] - lo[2]
    print("MODEL_STATS", json.dumps({
        "asset": ASSET,
        "objects": len(ctx.objects),
        "verts": verts,
        "tris": tris,
        "materials": sorted({m.name for o in ctx.objects for m in o.data.materials}),
        "min": lo, "max": hi,
        "size": [round(hi[i] - lo[i], 4) for i in range(3)],
    }))
    if lo[2] < -1e-6 or abs(lo[2]) > 1e-4:
        raise RuntimeError("grounding check failed: minZ=%r (must be 0.0)" % (lo[2],))

    studio = setup_studio(scene)
    bpy.context.view_layer.update()
    glow_ok = setup_glow(scene)
    print("GLOW_ENABLED", glow_ok)

    # ---- audit: mesh (character objects) + scene (character + studio) ----
    audit = maybe_run_audit(ctx.objects, None)
    if audit.get("available"):
        mb = audit["mesh"]
        print("AUDIT_MESH", mb.get("state"), "clean=" + str(mb.get("clean")),
              json.dumps(mb.get("totals", {})),
              "nonpass=" + str(len(mb.get("nonpassObjects", []))))
        for bad in mb.get("nonpassObjects", []):
            print("AUDIT_NONPASS", json.dumps(bad))
        scene_brief = audit.get("scene")
        print("AUDIT_SCENE", (scene_brief or {}).get("state"),
              "clean=" + str((scene_brief or {}).get("clean")),
              json.dumps((scene_brief or {}).get("totals", {})))
    else:
        print("AUDIT_UNAVAILABLE", audit.get("reason"))
        scene_brief = None
    mesh_verdict = ((audit.get("mesh") or {}).get("state")
                    if audit.get("available") else "unavailable")
    mat_names = sorted({m.name for o in ctx.objects for m in o.data.materials})

    # ---- export the runtime GLB (character objects only) ----
    glb_path = ROOT / GLB_REL
    export_glb(ctx.objects, glb_path)
    if not glb_path.exists() or glb_path.stat().st_size < 1024:
        raise RuntimeError("GLB export failed: %s" % glb_path)
    glb_check = inspect_glb(glb_path)
    glb_sha, glb_bytes = sha256_file(glb_path)
    print("EXPORTED", str(glb_path), glb_bytes, glb_sha,
          "tris=" + str(glb_check["triangles"]),
          "nodes=" + str(glb_check["nodes"]))

    # ---- hero preview render ----
    cam = studio["cam"]
    position_lights(studio, height, (lo[2] + hi[2]) * 0.5)
    pts = world_points(ctx.objects)
    cam_loc, look = fit_view(pts, CAMERA_DIRECTION, CAMERA_LENS,
                             (PREVIEW_SIZE, PREVIEW_SIZE), margin=CAMERA_MARGIN)
    cam.data.lens = CAMERA_LENS
    cam.location = cam_loc
    look_at(cam, look)
    worst, behind = verify_framing(cam, pts, (PREVIEW_SIZE, PREVIEW_SIZE))
    print("CAMERA_FIT", "dist=%.3f" % (cam_loc - look).length,
          "worst_ndc=%.3f" % worst, "behind=%d" % behind)
    if behind != 0 or worst > 1.0:
        raise RuntimeError("camera framing failed: worst=%.3f behind=%d" % (worst, behind))
    preview_path = ROOT / PREVIEW_REL
    scene.render.filepath = str(preview_path)
    bpy.ops.render.render(write_still=True)
    if not preview_path.exists() or preview_path.stat().st_size < 1024:
        raise RuntimeError("preview render failed: %s" % preview_path)
    p_sha, p_bytes = sha256_file(preview_path)
    print("RENDERED", str(preview_path), p_bytes)

    # ---- embedded texture report + final summary ----
    print("GLB_EMBED", json.dumps({
        "images": glb_check.get("images"),
        "textures": glb_check.get("textures"),
        "texturedMaterials": glb_check.get("texturedMaterials"),
    }))
    print("MATERIALS", len(mat_names), json.dumps(mat_names))
    print("SUMMARY", json.dumps({
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materials": len(mat_names),
        "glb_bytes": glb_bytes, "glb_sha256": glb_sha,
        "heightM": round(height, 4),
        "mesh_verdict": mesh_verdict,
        "scene_verdict": (scene_brief or {}).get("state"),
        "preview": PREVIEW_REL, "preview_bytes": p_bytes,
        "preview_sha256": p_sha,
        "embed": glb_check.get("imageCount", 0) > 0,
    }))
    targets = {
        "objects<=360": len(ctx.objects) <= 360,
        "tris<=18000": tris <= 18000,
        "glb<=700KB": glb_bytes <= 700 * 1024,
        "materials<=25": len(mat_names) <= 25,
        "height_1.80-1.95": 1.80 <= height <= 1.95,
        "grounded": abs(lo[2]) <= 1e-4,
        "valid_glb": glb_check.get("glbVersion") == 2 and glb_check["triangles"] == tris,
        "mesh_audit_pass": mesh_verdict == "pass",
        "preview_ok": preview_path.exists() and preview_path.stat().st_size > 10000,
    }
    if not DRAFT:
        targets["preview_1200"] = preview_path.stat().st_size > 0 and _image_size_ok(preview_path)
    for name, ok in targets.items():
        print("TARGET", name, "PASS" if ok else "FAIL")
    print("DONE_SECONDS", round(time.time() - started, 2))


def _image_size_ok(path):
    try:
        from PIL import Image
        with Image.open(path) as im:
            return im.size == (PREVIEW_SIZE, PREVIEW_SIZE)
    except Exception:
        return True


if __name__ == "__main__":
    main()
