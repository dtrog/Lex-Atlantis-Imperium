"""Build the Chemist - Magister Chemiae: static display model + studio preview.

Asset: Chemist, Magister Chemiae  ->  public/models/chemist_magister_chemiae.glb
Brief: team task-42 (Wave 8, seat D1); portrait plate
       src/assets/images/office_chemist_magister_chemiae.jpg

The figure: a tall, hooded alchemist in ink-black robes with an oxblood tabard,
a deep mantle edged in cloth-of-gold, a pair of oxblood-and-gold damask stoles
(a cropped, embedded 512 px texture from public/textures/oxblood_damask.jpg),
a brass plague-style mask with two ringed violet lenses, a beak, a small
rebreather with twin filter canisters, a rope belt loaded with four glowing
vials and copper coil charms, a leather satchel, a glowing violet retort held
up in the right hand and a brass alembic with a copper neck-coil cradled in
the left hand.  No weapon, no gore.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/chemist_magister_chemiae.py",
                preload="workflow.audit",
                workdir="<repo>",
                outdir="artifacts/blender-chemist")

The generator is deterministic (no randomness, no network; geometry is a pure
function of the constants in this file).  Every mesh object is a closed
manifold shell named GEO-CH-CHM-...; rigid parts overlap at joints by design
(same convention as chancery_scribe.py / nocturne_tapster.py), while every
single mesh is watertight, consistently outward-facing and free of
self-intersections.  The audit API is called from the same job (preload
`workflow.audit`).  No skeleton / rig / armature / animation is authored: this
is a static display model.

Env switches:
  CHEMIST_DRAFT=1   faster 800 px / 24-sample preview while iterating
  CHEMIST_CAM=...   override the hero camera direction
  CHEMIST_NORENDER=1  skip the preview render (geometry / export iteration)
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
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
OUT_MODELS = ROOT / "public" / "models"
OUT_PREVIEWS = ROOT / "docs" / "visuals"
TEXTURE_DIR = ROOT / "scripts" / "blender" / "textures"
ARTIFACTS = ROOT / "artifacts" / "chemist"

for _d in (OUT_MODELS, OUT_PREVIEWS, TEXTURE_DIR, ARTIFACTS):
    _d.mkdir(parents=True, exist_ok=True)

ASSET = "chemist_magister_chemiae"
TITLE = "The Chemist — Magister Chemiae"
COLLECTION = "COL_CH_CHEMIST"
GLB_REL = "public/models/chemist_magister_chemiae.glb"
PREVIEW_REL = "docs/visuals/character_chemist_preview.png"
SOURCE_ART = "src/assets/images/office_chemist_magister_chemiae.jpg"
TEX_SRC_REL = "public/textures/oxblood_damask.jpg"
TEX_REL = "scripts/blender/textures/char_chemist_stole.jpg"

DRAFT = os.environ.get("CHEMIST_DRAFT", "").strip() == "1"
NORENDER = os.environ.get("CHEMIST_NORENDER", "").strip() == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

# Hero camera: three-quarter from the character's left/front (+X, -Y, above):
# the violet retort (right hand) sits on the viewer's left, the brass alembic
# (left hand) on the viewer's right, the mask and the gold stoles face the lens.
CAMERA_DIRECTION = tuple(
    float(v) for v in os.environ.get("CHEMIST_CAM", "0.46,-1.0,0.255").split(",")
)
CAMERA_LENS = 61.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 1.90
HEIGHT_BAND = (1.75, 1.95)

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


# ---------------------------------------------------------------------------
# Scribe-specific helpers
# ---------------------------------------------------------------------------


def pleat_loft(label, rings, mat, *, segs=40, folds=8, smooth=True):
    """Superellipse loft with radial pleats.  ring = (z, rx, ry, cx, cy, e, amp)."""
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


def rivet(label, center, radius, mat, *, segs=8, rings=4):
    return ellipsoid(label, (radius, radius, radius * 0.72), tuple(center), mat, segs=segs, rings=rings)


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
    col = new_collection("COL_CH_CHM_STUDIO")
    _ACTIVE = Ctx("CHMSTUDIO", col, {})
    floor_mat = _new_material("MAT-CH-CHM-STUDIO-Cyc", (0.010, 0.008, 0.018), 0.10, 0.46)
    cyc = build_cyclorama("Cyc", floor_mat)
    cyc.hide_render = False

    world = bpy.data.worlds.new("CH-CHM-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.009, 0.007, 0.018, 1.0)
        bg.inputs["Strength"].default_value = 0.36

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
    lights["key"] = area("STUDIO-CHM-Key", (-2.5, -3.0, 3.2), 255.0, (1.0, 0.86, 0.72), 2.2)
    lights["fill"] = area("STUDIO-CHM-Fill", (2.9, -2.6, 1.8), 36.0, (0.56, 0.62, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-CHM-RimWarm", (2.0, 2.0, 2.9), 470.0, (1.0, 0.70, 0.42), 1.6)
    lights["rim_cool"] = area("STUDIO-CHM-RimCool", (-2.1, 2.0, 2.5), 400.0, (0.45, 0.36, 1.0), 1.6)
    lights["top"] = area("STUDIO-CHM-Top", (0.3, 0.4, 4.4), 74.0, (1.0, 0.90, 0.78), 1.4)
    lights["back"] = area("STUDIO-CHM-Back", (0.0, 2.4, 4.0), 24.0, (0.55, 0.62, 0.85), 2.4)
    # book & face accents: a soft cool kicker on the ledger/hands and a cyan book bounce
    lights["accent"] = area("STUDIO-CHM-FrontAccent", (0.95, -1.45, 1.90), 36.0, (0.90, 0.92, 1.0), 1.4)
    lights["bounce"] = area("STUDIO-CHM-VioletBounce", (0.40, -1.05, 0.80), 7.0, (0.55, 0.32, 1.0), 1.4)
    lights["glow"] = area("STUDIO-CHM-RetortGlow", (-0.42, -0.56, 1.28), 7.0, (0.56, 0.34, 1.0), 0.30)
    lights["glow2"] = area("STUDIO-CHM-AlembicGlow", (0.44, -0.52, 1.10), 4.5, (0.52, 0.30, 1.0), 0.28)

    cam_data = bpy.data.cameras.new("STUDIO-CHM-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-CHM-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    studio = {"col": col, "ctx": _ACTIVE, "lights": lights, "cam": cam, "cyc": cyc}
    _ACTIVE = prev
    return studio


def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("CHM_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 0.90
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
        "accent": (0.95, -1.45, 1.90),
        "bounce": (0.40, -1.05, 0.80),
        "glow": (-0.42, -0.56, 1.28),
        "glow2": (0.44, -0.52, 1.10),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        if key in ("accent", "bounce"):
            look_at(obj, (0.0, -0.25, 1.32))
        elif key == "glow":
            look_at(obj, (-0.06, -0.22, 1.42))
        elif key == "glow2":
            look_at(obj, (0.10, -0.25, 1.18))
        else:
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
        export_texcoords=False,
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

# ---------------------------------------------------------------------------
# Embedded texture: 512 px crop of public/textures/oxblood_damask.jpg
# ---------------------------------------------------------------------------

TEX_SIZE = 512
TEX_CROP = (392, 0, 240, 1024)  # x, y (top-left, source pixels), w, h: a vertical orphrey strip
TEX_QUALITY = 82
TEX_BRIGHTEN = (1.16, 0.004)    # gain, lift applied to the strip before saving


def make_stole_texture():
    """Crop a 512x512 square out of the oxblood damask texture and embed it."""
    src = bpy.data.images.load(str(ROOT / TEX_SRC_REL), check_existing=False)
    w, h = src.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    src.pixels.foreach_get(buf)
    arr = buf.reshape(h, w, 4)
    x0, y0, cw, ch = TEX_CROP
    r0 = h - (y0 + ch)
    crop = np.ascontiguousarray(arr[r0:r0 + ch, x0:x0 + cw, :])
    gain, lift = TEX_BRIGHTEN
    crop[:, :, :3] = np.clip(crop[:, :, :3] * gain + lift, 0.0, 1.0)
    gen = bpy.data.images.new("CHEMIST_STOLE_GEN", cw, ch, alpha=False)
    gen.colorspace_settings.name = "sRGB"
    gen.pixels.foreach_set(crop.ravel())
    gen.scale(TEX_SIZE, TEX_SIZE)
    out_path = TEXTURE_DIR / "char_chemist_stole.jpg"
    tmp_dir = Path(tempfile.mkdtemp(prefix="chemist_tex_"))
    tmp = tmp_dir / "stole.jpg"
    gen.file_format = "JPEG"
    gen.save(filepath=str(tmp), quality=TEX_QUALITY)
    bpy.data.images.remove(gen)
    out_path.write_bytes(tmp.read_bytes())
    img = bpy.data.images.load(str(out_path), check_existing=False)
    img.name = "TEX_CH_CHEMIST_STOLE"
    img.colorspace_settings.name = "sRGB"
    img.pack()
    print("TEXTURE", TEX_REL, out_path.stat().st_size, "crop", TEX_CROP, "->", TEX_SIZE)
    return img


def make_damask_material(name, image, metallic=0.30, roughness=0.50):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.location = (-360, 240)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    mat.diffuse_color = (0.30, 0.045, 0.035, 1.0)
    return mat


def sheet_uv(label, outer, inner, mat, uvs, *, smooth=True):
    """Closed thick sheet (same topology as sheet()) with a UVMap from per-vertex (u, v)."""
    R = len(outer)
    C = len(outer[0])
    flat_uv = [uvs[r][c] for r in range(R) for c in range(C)]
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
    obj = _mesh_from(label, verts, faces, mat, smooth=smooth)
    me = obj.data
    layer = me.uv_layers.new(name="UVMap")
    per_vert = flat_uv + flat_uv
    for poly in me.polygons:
        for li in poly.loop_indices:
            layer.data[li].uv = per_vert[me.loops[li].vertex_index]
    return obj


def ellipsoid_axis(label, center, axis, radii, mat, *, segs=12, rings=6):
    """Ellipsoid whose local Z (third radius) is aligned with `axis`."""
    rot = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized()).to_euler()
    return ellipsoid(label, radii, tuple(center), mat, segs=segs, rings=rings, rot=tuple(rot))


def loop_tube(label, points, radius, mat, *, sides=4, smooth=True):
    """Closed torus-like tube around a closed polyline: no caps, no seam."""
    pts = [Vector(p) for p in points]
    n = len(pts)
    verts, rings = [], []
    for i in range(n):
        t = (pts[(i + 1) % n] - pts[(i - 1) % n]).normalized()
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((0, 1, 0))
        nrm = (ref - t * ref.dot(t)).normalized()
        b = t.cross(nrm).normalized()
        ids = []
        for k in range(sides):
            ang = 2.0 * math.pi * k / sides
            q = pts[i] + nrm * (math.cos(ang) * radius) + b * (math.sin(ang) * radius)
            ids.append(len(verts))
            verts.append(tuple(q))
        rings.append(ids)
    faces = []
    for i in range(n):
        A, B = rings[i], rings[(i + 1) % n]
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((A[k], A[k2], B[k2], B[k]))
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def make_materials_chemist(stole_img):
    """20 materials, all Principled BSDF (one carries the embedded damask texture)."""
    return {
        "robe": _new_material("MAT-CH-CHM-RobeBlack", (0.022, 0.021, 0.031), 0.0, 0.84),
        "robe_dark": _new_material("MAT-CH-CHM-RobeDark", (0.008, 0.008, 0.013), 0.0, 0.90),
        "mantle": _new_material("MAT-CH-CHM-MantleCharcoal", (0.041, 0.034, 0.052), 0.0, 0.70),
        "oxblood": _new_material("MAT-CH-CHM-Oxblood", (0.215, 0.024, 0.020), 0.0, 0.55),
        "oxblood_dark": _new_material("MAT-CH-CHM-OxbloodDark", (0.074, 0.010, 0.013), 0.0, 0.66),
        "lining": _new_material("MAT-CH-CHM-HoodLining", (0.034, 0.008, 0.013), 0.0, 0.80),
        "trim": _new_material("MAT-CH-CHM-ClothGold", (0.430, 0.290, 0.095), 0.35, 0.50),
        "brass": _new_material("MAT-CH-CHM-BrassAged", (0.44, 0.30, 0.105), 0.90, 0.42),
        "brass_hi": _new_material("MAT-CH-CHM-BrassBright", (0.78, 0.56, 0.19), 0.94, 0.24),
        "brass_dark": _new_material("MAT-CH-CHM-BrassPatina", (0.155, 0.102, 0.040), 0.82, 0.55),
        "mask": _new_material("MAT-CH-CHM-MaskBrass", (0.60, 0.43, 0.155), 0.92, 0.33),
        "leather": _new_material("MAT-CH-CHM-Leather", (0.045, 0.030, 0.021), 0.0, 0.56),
        "leather_dark": _new_material("MAT-CH-CHM-LeatherDark", (0.016, 0.012, 0.011), 0.0, 0.52),
        "skin": _new_material("MAT-CH-CHM-SkinPale", (0.43, 0.305, 0.235), 0.0, 0.58),
        "skin_shadow": _new_material("MAT-CH-CHM-SkinShadow", (0.175, 0.105, 0.076), 0.0, 0.66),
        "copper": _new_material("MAT-CH-CHM-Copper", (0.56, 0.225, 0.085), 0.92, 0.33),
        "glass": _new_material("MAT-CH-CHM-GlassSmoke", (0.030, 0.020, 0.060), 0.08, 0.07),
        "violet": _new_material("MAT-CH-CHM-VioletGlow", (0.145, 0.050, 0.40), 0.0, 0.20,
                                emission=(0.40, 0.135, 1.0), emission_strength=1.05),
        "violet_core": _new_material("MAT-CH-CHM-VioletCore", (0.40, 0.24, 0.88), 0.0, 0.16,
                                     emission=(0.52, 0.26, 1.0), emission_strength=1.45),
        "violet_dim": _new_material("MAT-CH-CHM-VioletDim", (0.080, 0.038, 0.20), 0.0, 0.42,
                                    emission=(0.27, 0.095, 0.60), emission_strength=0.55),
        "damask": make_damask_material("MAT-CH-CHM-StoleDamask", stole_img, 0.30, 0.50),
    }


# ---------------------------------------------------------------------------
# Design constants: the Chemist's body envelope
# ---------------------------------------------------------------------------

# pleat_loft ring: (z, rx, ry, cx, cy, e, amp)
CASSOCK_RINGS = [
    (0.035, 0.300, 0.228, 0.0, 0.008, 0.93, 0.026),
    (0.150, 0.290, 0.220, 0.0, 0.008, 0.93, 0.021),
    (0.360, 0.272, 0.206, 0.0, 0.006, 0.92, 0.016),
    (0.580, 0.248, 0.189, 0.0, 0.004, 0.92, 0.012),
    (0.800, 0.222, 0.172, 0.0, 0.000, 0.92, 0.009),
    (0.960, 0.201, 0.156, 0.0, -0.004, 0.92, 0.006),
    (1.070, 0.187, 0.144, 0.0, -0.006, 0.92, 0.004),
    (1.130, 0.187, 0.144, 0.0, -0.006, 0.92, 0.003),
    (1.230, 0.201, 0.153, 0.0, -0.005, 0.92, 0.002),
    (1.330, 0.217, 0.164, 0.0, -0.004, 0.92, 0.000),
    (1.420, 0.231, 0.171, 0.0, -0.002, 0.92, 0.000),
    (1.490, 0.223, 0.161, 0.0, 0.000, 0.92, 0.000),
    (1.540, 0.180, 0.134, 0.0, 0.004, 0.93, 0.000),
    (1.580, 0.120, 0.102, 0.0, 0.008, 0.95, 0.000),
    (1.615, 0.090, 0.084, 0.0, 0.008, 0.97, 0.000),
]
CASSOCK_FOLDS = 8


def _cassock_at(z):
    """Interpolated (rx, ry, cy, e, amp) of the cassock envelope at height z."""
    rings = CASSOCK_RINGS
    if z <= rings[0][0]:
        r = rings[0]
        return r[1], r[2], r[4], r[5], r[6]
    for a, b in zip(rings[:-1], rings[1:]):
        if a[0] <= z <= b[0]:
            t = (z - a[0]) / (b[0] - a[0])
            return (a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
                    a[4] + (b[4] - a[4]) * t, a[5] + (b[5] - a[5]) * t,
                    a[6] + (b[6] - a[6]) * t)
    r = rings[-1]
    return r[1], r[2], r[4], r[5], r[6]


def front_y(z, x, pad=0.0):
    """Y of the cassock's front surface at (z, x), minus pad (towards the viewer)."""
    rx, ry, cy, e, _amp = _cassock_at(z)
    xr = min(0.985, abs(x) / rx)
    c = xr ** (1.0 / e)
    s = math.sqrt(max(0.0, 1.0 - c * c))
    return cy - ry * (s ** e) - pad


def _pleat_point(a, z, pad=0.0):
    rx, ry, cy, e, amp = _cassock_at(z)
    pm = 1.0 + amp * math.cos(CASSOCK_FOLDS * a)
    c, s = math.cos(a), math.sin(a)
    x = (rx * pm + pad) * (1.0 if c >= 0 else -1.0) * abs(c) ** e
    y = cy + (ry * pm + pad) * (1.0 if s >= 0 else -1.0) * abs(s) ** e
    return (x, y, z)


# ---- mantle (shoulder capelet) ----
MANTLE_ROWS = [
    (1.548, 0.152, 0.130, 0.004),
    (1.520, 0.240, 0.172, 0.002),
    (1.490, 0.288, 0.198, 0.000),
    (1.446, 0.314, 0.214, 0.000),
    (1.388, 0.324, 0.222, 0.000),
    (1.322, 0.316, 0.218, 0.003),
    (1.258, 0.302, 0.210, 0.006),
]
MANTLE_A0, MANTLE_A1 = 36.0, 324.0

# ---- stoles (textured damask bands) ----
STOLE_Z = [1.525, 1.470, 1.415, 1.360, 1.305, 1.250, 1.205, 1.172, 1.150,
           1.128, 1.106, 1.082, 1.045, 1.000, 0.950, 0.900]


def _stole_cx(z):
    return 0.076 + (1.525 - z) * 0.055


def _stole_hw(z):
    return 0.044 + (1.525 - z) * 0.004


def _stole_pad(z):
    g = math.exp(-((z - 1.128) / 0.048) ** 2)
    return 0.013 + 0.031 * g


# ---- hood / head ----
HOOD_ROWS = [
    (1.470, 0.212, 0.196, 0.024),
    (1.530, 0.230, 0.214, 0.014),
    (1.600, 0.238, 0.226, 0.008),
    (1.680, 0.238, 0.230, 0.008),
    (1.760, 0.226, 0.224, 0.018),
    (1.820, 0.196, 0.204, 0.036),
    (1.862, 0.152, 0.168, 0.052),
]
HOOD_LINING_ROWS = [
    (1.505, 0.196, 0.176, -0.062),
    (1.570, 0.204, 0.188, -0.074),
    (1.640, 0.204, 0.194, -0.082),
    (1.710, 0.198, 0.192, -0.080),
    (1.775, 0.180, 0.180, -0.070),
    (1.815, 0.152, 0.162, -0.056),
]
HOOD_A0, HOOD_A1 = 52.0, 308.0
HOOD_RIM_CENTER = Vector((0.0, -0.156, 1.688))
HOOD_RIM_EX = Vector((0.160, 0.0, 0.0))
HOOD_RIM_EY = Vector((0.0, -0.030, 0.166))

HEAD_CENTER = Vector((0.0, -0.212, 1.700))
HEAD_YAW = math.radians(7.0)
HEAD_NOD = math.radians(4.0)
HEAD_ROLL = math.radians(2.0)

# ---- props / arms ----
ARM_R = {"sh": Vector((-0.214, -0.040, 1.446)), "el": Vector((-0.356, -0.150, 1.232)),
         "wr": Vector((-0.260, -0.262, 1.326))}
ARM_L = {"sh": Vector((0.214, -0.040, 1.446)), "el": Vector((0.355, -0.090, 1.232)),
         "wr": Vector((0.338, -0.228, 1.215))}
RETORT_B = Vector((-0.262, -0.384, 1.222))
RETORT_R = 0.074
ALEMBIC_B = Vector((0.278, -0.368, 1.120))
ALEMBIC_R = 0.068


# ---------------------------------------------------------------------------
# Feet
# ---------------------------------------------------------------------------


def build_boots(m):
    for sgn, side in ((-1, "R"), (1, "L")):
        cx = 0.112 * sgn
        start = len(_ACTIVE.objects)
        box("Sole" + side, (0.134, 0.292, 0.030), (cx, -0.074, 0.015), m["leather_dark"],
            bevel=0.010, segments=1)
        box("Boot" + side, (0.116, 0.238, 0.092), (cx, -0.068, 0.075), m["leather"],
            bevel=0.024, segments=1)
        ellipsoid("BootToe" + side, (0.058, 0.076, 0.050), (cx, -0.184, 0.055), m["leather"],
                  segs=10, rings=4)
        leaf("BootToeCap" + side, (cx, -0.266, 0.030), (cx, -0.186, 0.088), 0.090, 0.024,
             m["brass"], normal=(0, -0.35, 1.0))
        box("BootStrap" + side, (0.122, 0.034, 0.024), (cx, -0.094, 0.108), m["oxblood_dark"],
            bevel=0.008, segments=1)
        box("BootBuckle" + side, (0.030, 0.014, 0.030), (cx, -0.114, 0.112), m["brass_hi"],
            bevel=0.004, segments=1)
        _xform_from(start, Matrix.Translation((cx, -0.072, 0.0))
                    @ Matrix.Rotation(math.radians(10.0 * sgn), 4, "Z")
                    @ Matrix.Translation((-cx, 0.072, 0.0)))


# ---------------------------------------------------------------------------
# Cassock, hem piping, tabard, stoles
# ---------------------------------------------------------------------------


def build_cassock(m):
    pleat_loft("Cassock", CASSOCK_RINGS, m["robe"], segs=32, folds=CASSOCK_FOLDS)
    # gold hem piping following the pleated hem (closed loop tubes: no duplicated end vertex)
    n = 32
    pts = [_pleat_point(math.radians(360.0 * i / n), 0.052, pad=0.0062) for i in range(n)]
    loop_tube("HemPipe", pts, 0.0046, m["trim"], sides=4)
    # oxblood hem border band: a closed pleated ring hugging the cassock
    band_rings = []
    for zz in (0.048, 0.104):
        rx_, ry_, cy_, e_, amp_ = _cassock_at(zz)
        band_rings.append((zz, rx_ + 0.0040, ry_ + 0.0040, 0.0, cy_, e_, amp_))
    pleat_loft("HemBand", band_rings, m["oxblood_dark"], segs=36, folds=CASSOCK_FOLDS)
    # thin brass line above the band
    n2 = 24
    pts2 = [_pleat_point(math.radians(360.0 * i / n2), 0.114, pad=0.0072) for i in range(n2)]
    loop_tube("HemLine", pts2, 0.0034, m["brass"], sides=4)


TAB_Z = [1.090, 0.960, 0.820, 0.670, 0.520, 0.370, 0.220, 0.085]


def _tab_hw(z):
    return 0.052 + 0.016 * (1.090 - z) / 1.005


def build_tabard(m):
    outer, inner = [], []
    for z in TAB_Z:
        w = _tab_hw(z)
        outer.append([(x, front_y(z, x, 0.013), z) for x in (-w, 0.0, w)])
        inner.append([(x, front_y(z, x, 0.006), z) for x in (-w, 0.0, w)])
    sheet("Tabard", outer, inner, m["oxblood_dark"], smooth=True)
    for sgn, side in ((-1, "R"), (1, "L")):
        pts = [(sgn * _tab_hw(z), front_y(z, sgn * _tab_hw(z), 0.016), z) for z in TAB_Z]
        tube("TabardEdge" + side, pts, 0.0062, m["trim"], sides=5)
    w = _tab_hw(0.095)
    tube("TabardHem", [(-w, front_y(0.095, -w, 0.016), 0.095),
                       (0.0, front_y(0.095, 0.0, 0.020), 0.095),
                       (w, front_y(0.095, w, 0.016), 0.095)], 0.0062, m["trim"], sides=5)
    # four alchemical sigil studs down the tabard
    for i, z in enumerate((0.925, 0.745, 0.565, 0.385)):
        y = front_y(z, 0.0, 0.020)
        ellipsoid("TabardSigil%d" % (i + 1), (0.023, 0.007, 0.023), (0.0, y, z),
                  m["brass"], segs=10, rings=3)
        ellipsoid("TabardSigilGem%d" % (i + 1), (0.009, 0.007, 0.009), (0.0, y - 0.006, z),
                  m["violet_core"] if i % 2 == 0 else m["violet"], segs=8, rings=4)
        # small vertical diamond beneath each stud
        leaf("TabardSigilMark%d" % (i + 1), (0.0, y - 0.002, z - 0.032),
             (0.0, y - 0.002, z - 0.060), 0.016, 0.008, m["trim"], normal=(0, -1, 0))


def build_stole(m):
    R = len(STOLE_Z)
    C = 3
    for sgn, side in ((-1, "R"), (1, "L")):
        outer, inner, uvs = [], [], []
        for z in STOLE_Z:
            cx = sgn * _stole_cx(z)
            hw = _stole_hw(z)
            pad = _stole_pad(z)
            row_o, row_i, row_uv = [], [], []
            for c in range(C):
                f = c / (C - 1)
                x = cx + (f - 0.5) * 2.0 * hw
                y = front_y(z, x, pad)
                row_o.append((x, y, z))
                row_i.append((x, y + 0.007, z))
                row_uv.append((f if sgn > 0 else 1.0 - f,
                               (STOLE_Z[0] - z) / (STOLE_Z[0] - STOLE_Z[-1])))
            outer.append(row_o)
            inner.append(row_i)
            uvs.append(row_uv)
        sheet_uv("Stole" + side, outer, inner, m["damask"], uvs, smooth=True)

        # gold top bar and bottom bar
        zt = STOLE_Z[0] - 0.008
        hw = _stole_hw(zt)
        cxt = sgn * _stole_cx(zt)
        pts = [(cxt + (f - 0.5) * 2.0 * hw, front_y(zt, cxt + (f - 0.5) * 2.0 * hw, _stole_pad(zt) + 0.006), zt) for f in (0.0, 0.25, 0.5, 0.75, 1.0)]
        tube("StoleTop" + side, pts, 0.0065, m["trim"], sides=4)
        zb = STOLE_Z[-1] + 0.010
        hwb = _stole_hw(zb)
        cxb = sgn * _stole_cx(zb)
        pts = [(cxb + (f - 0.5) * 2.0 * hwb, front_y(zb, cxb + (f - 0.5) * 2.0 * hwb, _stole_pad(zb) + 0.008), zb) for f in (0.0, 0.25, 0.5, 0.75, 1.0)]
        tube("StoleBottom" + side, pts, 0.0075, m["trim"], sides=4)
        # three tassels hanging from the bottom bar
        for j, f in enumerate((0.16, 0.5, 0.84)):
            x = cxb + (f - 0.5) * 2.0 * hwb * 0.92
            y = front_y(zb, x, _stole_pad(zb) + 0.008)
            limb("StoleTassel%s%d" % (side, j), (x, y, zb - 0.002), (x, y - 0.004, zb - 0.050),
                 0.0062, 0.0042, m["trim"], segs=6)
            ellipsoid("StoleTasselBead%s%d" % (side, j), (0.0078, 0.0078, 0.0095),
                      (x, y - 0.004, zb - 0.058), m["brass_hi"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Mantle with cloth-of-gold edge bands, collar, swag cord and chest medallion
# ---------------------------------------------------------------------------


def _mantle_edge(a_deg, z, out=0.010):
    ar = math.radians(a_deg)
    rows = MANTLE_ROWS
    rx = ry = cy = None
    for i in range(len(rows) - 1):
        z0, z1 = rows[i][0], rows[i + 1][0]
        if z1 <= z <= z0:
            t = (z0 - z) / (z0 - z1)
            rx = rows[i][1] + (rows[i + 1][1] - rows[i][1]) * t
            ry = rows[i][2] + (rows[i + 1][2] - rows[i][2]) * t
            cy = rows[i][3] + (rows[i + 1][3] - rows[i][3]) * t
            break
    return (math.sin(ar) * (rx + out), cy - math.cos(ar) * (ry + out), z)


def build_mantle(m):
    wrap_sheet("Mantle", MANTLE_ROWS, MANTLE_A0, MANTLE_A1, 11, 0.020, m["mantle"], bulge=1.0)
    # cloth-of-gold trim following both front edges
    for sgn, side, a_deg in ((1, "L", MANTLE_A0), (-1, "R", MANTLE_A1)):
        centers = [_mantle_edge(a_deg, row[0], out=0.012) for row in MANTLE_ROWS]
        ribbon("MantleTrim" + side, centers, 0.052, 0.010, m["trim"], normal=(0, -1, 0))
        # bright piping running down the middle of the trim
        centers2 = [_mantle_edge(a_deg, row[0], out=0.024) for row in MANTLE_ROWS]
        tube("MantleTrimPipe" + side, centers2, 0.0036, m["brass_hi"], sides=4)
    # hem piping
    border = []
    for i in range(22):
        a = MANTLE_A1 + (360.0 + MANTLE_A0 - MANTLE_A1) * i / 21.0
        ar = math.radians(a)
        border.append((math.sin(ar) * 0.304, 0.006 - math.cos(ar) * 0.212, 1.260))
    tube("MantleHem", border, 0.0072, m["trim"], sides=4)
    # rolled gold collar band on the mantle's top edge
    ellipse_band("CollarBand", 0.150, 0.128, 0.018, m["trim"], loc=(0.0, 0.004, 1.552),
                 major_seg=16, minor_seg=4)
    ellipse_band("CollarBandPipe", 0.156, 0.134, 0.005, m["brass_hi"], loc=(0.0, 0.004, 1.528),
                 major_seg=14, minor_seg=3)

    # drooping chest chain from the mantle edges to the round medallion
    mc = Vector((0.0, -0.190, 1.386))
    for sgn, side in ((-1, "R"), (1, "L")):
        arc_x = (0.180, 0.162, 0.143, 0.121, 0.099, 0.078, 0.062, 0.055)
        arc_z = (1.470, 1.451, 1.431, 1.414, 1.402, 1.3975, 1.396, 1.396)
        pts = []
        for k, (xx, zz) in enumerate(zip(arc_x, arc_z)):
            if k == 0:
                yy = -0.173
            else:
                yy = front_y(zz, xx, 0.015)
            pts.append((sgn * xx, yy, zz))
        tube("ChestSwag" + side, pts, 0.0062, m["trim"], sides=5)
        rivet("ChestSwagStud" + side, (sgn * 0.180, -0.176, 1.470), 0.013, m["brass_hi"],
              segs=7, rings=3)
    ellipsoid("ChestClasp", (0.040, 0.013, 0.040), tuple(mc), m["brass"], segs=12, rings=4)
    torus_axes("ChestClaspRing", mc, (0.040, 0, 0), (0, 0, 0.040), (0, -1, 0), 1.0, 0.0075,
               m["brass_hi"], major_seg=14, minor_seg=4)
    ellipsoid("ChestClaspGem", (0.016, 0.011, 0.016), (mc.x, mc.y - 0.011, mc.z),
              m["violet_core"], segs=10, rings=4)
    leaf("ChestClaspDrop", (0.0, mc.y - 0.002, 1.343), (0.0, mc.y, 1.307), 0.024, 0.012,
         m["brass_hi"], normal=(0, -1, 0))

# ---------------------------------------------------------------------------
# Small placement helpers (cassock envelope + local frames)
# ---------------------------------------------------------------------------


def _cassock_pt(a_deg, z, pad=0.0):
    ar = math.radians(a_deg)
    rx, ry, cy, e, _amp = _cassock_at(z)
    x = rx * math.sin(ar)
    y = cy - ry * math.cos(ar)
    n = Vector((math.sin(ar) / rx, -math.cos(ar) / ry, 0.0)).normalized()
    return Vector((x, y, z)) + n * pad, n


def _local_xform(start, a_deg, P):
    _xform_from(start, Matrix.Translation(P) @ Matrix.Rotation(math.radians(a_deg), 4, "Z"))


def _coil_points(a_deg, z, R, turns, pitch, samples=20, zoff=0.0, pad=0.026):
    base, n = _cassock_pt(a_deg, z, 0.0)
    t = Vector((-n.y, n.x, 0.0))
    pts = []
    for i in range(samples + 1):
        f = i / samples
        ph = 2.0 * math.pi * turns * f
        pts.append(base + t * (R * math.cos(ph))
                   + Vector((0.0, 0.0, R * math.sin(ph) + zoff))
                   + n * (pad + pitch * f))
    return pts, base, n, t


# ---------------------------------------------------------------------------
# Belt, buckle, vials, pouches, copper coil charms
# ---------------------------------------------------------------------------


def build_belt(m):
    ellipse_band("BeltBand", 0.199, 0.157, 0.021, m["leather"], loc=(0.0, -0.006, 1.128),
                 major_seg=24, minor_seg=5)
    ellipse_band("BeltEdgeTop", 0.202, 0.160, 0.0052, m["trim"], loc=(0.0, -0.006, 1.148),
                 major_seg=22, minor_seg=4)
    ellipse_band("BeltEdgeBottom", 0.202, 0.160, 0.0052, m["trim"], loc=(0.0, -0.006, 1.108),
                 major_seg=22, minor_seg=4)
    # central buckle: oval brass plate + ring + violet gem + corner studs
    ellipsoid("BucklePlate", (0.055, 0.018, 0.055), (0.0, -0.186, 1.128), m["brass"],
              segs=14, rings=4)
    torus_axes("BuckleRing", (0.0, -0.200, 1.128), (0.050, 0.0, 0.0), (0.0, 0.0, 0.050),
               (0.0, -1.0, 0.0), 1.0, 0.0085, m["brass_hi"], major_seg=16, minor_seg=4)
    ellipsoid("BuckleGem", (0.021, 0.012, 0.021), (0.0, -0.199, 1.128), m["violet_core"],
              segs=9, rings=4)
    for j, ang in enumerate((45.0, 135.0, 225.0, 315.0)):
        ar = math.radians(ang)
        rivet("BuckleStud%d" % (j + 1),
              (0.060 * math.cos(ar), -0.186, 1.128 + 0.060 * math.sin(ar)), 0.0085,
              m["brass_hi"], segs=5, rings=3)
    # a second small hanging ring on the character's right hip
    ar = math.radians(-92.0)
    P = Vector((0.199 * math.sin(ar), -0.006 - 0.157 * math.cos(ar), 1.105))
    torus_axes("BeltRingR", tuple(P), (0.020, 0.0, 0.0), (0.0, 0.0, 0.020),
               (math.sin(ar), -math.cos(ar), 0.0), 1.0, 0.0048, m["brass_hi"],
               major_seg=12, minor_seg=3)


def _vial(tag, loc, rb, hgt, lmat, m, segs=9):
    """Opaque smoked glass carries only shoulder+neck; the glowing liquid is the bulb."""
    lx, ly, lz = loc
    prof_liq = [(0.0, 0.0), (rb * 0.64, 0.004), (rb * 0.94, 0.017), (rb * 0.95, 0.040),
                (rb * 0.80, 0.045), (0.0, 0.049)]
    revolve(tag + "Liquid", prof_liq, m[lmat], segs=segs, loc=loc, smooth=True)
    prof_glass = [(rb, 0.040), (rb, 0.0415), (rb * 0.44, 0.053), (rb * 0.42, hgt), (0.0, hgt)]
    revolve(tag + "Glass", prof_glass, m["glass"], segs=segs, loc=loc, smooth=True)
    revolve(tag + "Cork",
            [(0.0, 0.0), (rb * 0.44, 0.001), (rb * 0.50, 0.008), (rb * 0.50, 0.014), (0.0, 0.015)],
            m["leather"], segs=8, loc=(lx, ly, lz + hgt - 0.001))


def build_vials(m):
    # (angle, liquid material, bottom z, liquid fill fraction)
    specs = [
        (51.0, "violet", 0.956, 0.68),
        (67.0, "violet", 0.974, 0.58),
        (83.0, "violet_dim", 0.950, 0.72),
        (-52.0, "violet", 0.960, 0.64),
        (-67.0, "violet_dim", 0.974, 0.52),
        (-82.0, "violet", 0.950, 0.60),
    ]
    for i, (a_deg, lmat, zb, fill) in enumerate(specs):
        small = (i >= 4)
        rb = 0.0155 if small else 0.0195
        hgt = 0.050 if small else 0.058
        P, n = _cassock_pt(a_deg, zb + hgt * 0.5, 0.036 + rb - 0.0195)
        _vial("Vial%d" % (i + 1), (P.x, P.y, zb), rb, hgt, lmat, m, segs=9)
        # leather collar & strap up to the belt
        cuff("Vial%dCollar" % (i + 1), (P.x, P.y, zb + hgt - 0.011), (0.0, 0.0, 1.0),
             rb * 0.62, 0.0042, m["leather"], major_seg=8, minor_seg=3)
        B, nb = _cassock_pt(a_deg, 1.112, 0.010)
        tube("Vial%dStrap" % (i + 1),
             [(B.x, B.y, B.z), (P.x + n.x * 0.002, P.y + n.y * 0.002, zb + hgt + 0.004),
              (P.x, P.y, zb + hgt - 0.008)], 0.0036, m["leather"], sides=4)


def build_tabard_vials(m):
    """Two hero vials racked on the tabard just below the buckle so the vial belt reads."""
    zr = 1.050
    pts = [(x, front_y(zr, x, 0.043), zr) for x in (-0.048, 0.0, 0.048)]
    tube("VialRack", pts, 0.0072, m["leather"], sides=5)
    for i, (xx, lmat) in enumerate(((-0.0265, "violet"), (0.0265, "violet_core"))):
        rb, hgt, zb = 0.0172, 0.056, 0.984
        yy = front_y(zb + hgt * 0.5, xx, 0.030)
        _vial("TabVial%d" % (i + 1), (xx, yy, zb), rb, hgt, lmat, m, segs=10)
        cuff("TabVial%dCollar" % (i + 1), (xx, yy, zb + hgt - 0.011), (0.0, 0.0, 1.0),
             rb * 0.62, 0.0042, m["leather"], major_seg=8, minor_seg=3)
        ellipsoid("TabVial%dTag" % (i + 1), (0.0055, 0.0035, 0.0075),
                  (xx + (0.014 if i == 0 else -0.014), yy - 0.010, zb + 0.010),
                  m["brass_hi"], segs=6, rings=3)


def build_pouches(m):
    # left-front leather belt pouch
    start = len(_ACTIVE.objects)
    P, n = _cassock_pt(31.0, 1.000, 0.048)
    box("PouchL", (0.090, 0.046, 0.110), (0.0, 0.0, 0.0), m["leather"], bevel=0.012, segments=1)
    box("PouchLFlap", (0.094, 0.016, 0.042), (0.0, -0.022, 0.040), m["oxblood_dark"],
        bevel=0.006, segments=1)
    ellipsoid("PouchLStud", (0.010, 0.007, 0.010), (0.0, -0.033, 0.030), m["brass_hi"],
              segs=6, rings=3)
    ellipsoid("PouchLGem", (0.005, 0.005, 0.005), (0.0, -0.038, 0.030), m["violet_core"],
              segs=6, rings=3)
    box("PouchLStrap", (0.026, 0.012, 0.060), (0.0, 0.018, 0.075), m["leather"], bevel=0.004, segments=1)
    _local_xform(start, 31.0, P)

    # right-front small flat case (brass-edged, with violet vial window)
    start = len(_ACTIVE.objects)
    P, n = _cassock_pt(-44.0, 0.995, 0.042)
    box("CaseR", (0.070, 0.030, 0.086), (0.0, 0.0, 0.0), m["leather_dark"], bevel=0.010, segments=1)
    box("CaseRLid", (0.074, 0.010, 0.070), (0.0, -0.016, 0.002), m["brass_dark"], bevel=0.0024, segments=1)
    box("CaseRWindow", (0.030, 0.006, 0.040), (0.0, -0.021, 0.002), m["violet_dim"], bevel=0.002, segments=1)
    rivet("CaseRStudA", (0.026, -0.021, 0.030), 0.0055, m["brass_hi"], segs=5, rings=3)
    rivet("CaseRStudB", (-0.026, -0.021, 0.030), 0.0055, m["brass_hi"], segs=5, rings=3)
    box("CaseRStrap", (0.022, 0.012, 0.058), (0.0, 0.014, 0.060), m["leather"], bevel=0.004, segments=1)
    _local_xform(start, -44.0, P)


def build_coils(m):
    # 1) big copper coil charm on the right hip, hanging from the belt
    pts, base, n, t = _coil_points(-64.0, 1.002, 0.0305, 2.0, 0.019, samples=22, pad=0.018)
    tube("CoilBelt", pts, 0.0040, m["copper"], sides=4)
    top = pts[int(len(pts) * 0.0)] + Vector((0.0, 0.0, 0.0305)) + n * 0.006
    B, nb = _cassock_pt(-64.0, 1.112, 0.012)
    tube("CoilBeltStrap", [(B.x, B.y, B.z), (B.x, B.y, 1.075),
                           (top.x, top.y, top.z + 0.010), (top.x, top.y, top.z - 0.002)],
         0.0046, m["leather"], sides=5)
    torus_axes("CoilBeltRing", (top.x, top.y, top.z + 0.006), (0.010, 0.0, 0.0), (0.0, 0.0, 0.010),
               (n.x, n.y, 0.0), 1.0, 0.0036, m["brass_hi"], major_seg=10, minor_seg=4)

    # 2) smaller copper coil below it
    pts, base, n, t = _coil_points(-80.0, 0.900, 0.0225, 1.8, 0.016, samples=18, pad=0.016)
    tube("CoilHip", pts, 0.0035, m["copper"], sides=4)
    top = pts[0] + Vector((0.0, 0.0, 0.0225)) + n * 0.004
    B, nb = _cassock_pt(-80.0, 1.112, 0.012)
    tube("CoilHipStrap", [(B.x, B.y, B.z), (B.x, B.y, 1.060), (top.x, top.y, top.z + 0.014),
                          (top.x, top.y, top.z - 0.002)], 0.0040, m["leather"], sides=5)

    # 3) two little copper spiral charms on the left hip (in front of the vials)
    for i, (a_deg, z) in enumerate(((-24.0, 1.004), (-33.0, 0.990))):
        pts, base, n, t = _coil_points(a_deg, z, 0.0175, 1.6, 0.0115, samples=14, pad=0.024)
        tube("CoilCharm%d" % (i + 1), pts, 0.0029, m["copper"], sides=4)
        top = pts[0] + Vector((0.0, 0.0, 0.0175)) + n * 0.003
        B, nb = _cassock_pt(a_deg, 1.112, 0.034)
        tube("CoilCharmStrap%d" % (i + 1),
             [(B.x, B.y, B.z), (top.x, top.y, top.z + 0.012), (top.x, top.y, top.z - 0.002)],
             0.0034, m["brass"], sides=5)


# ---------------------------------------------------------------------------
# Sleeves, wrist cuffs and hands
# ---------------------------------------------------------------------------


def build_arms(m):
    for tag, arm, r_bell in (("R", ARM_R, 0.087), ("L", ARM_L, 0.086)):
        sh, el, wr = arm["sh"], arm["el"], arm["wr"]
        limb("UpperSleeve" + tag, tuple(sh), tuple(el), 0.094, 0.080, m["robe"], segs=12)
        ellipsoid("Elbow" + tag, (0.081, 0.081, 0.078), tuple(el), m["robe"], segs=10, rings=4)
        limb("ForeSleeve" + tag, tuple(el), tuple(wr), 0.080, 0.070, m["robe"], segs=12)
        d = (wr - el).normalized()
        b1 = wr + d * 0.014
        limb("SleeveBell" + tag, tuple(wr - d * 0.012), tuple(b1), 0.078, r_bell, m["robe"], segs=14)
        cuff("SleeveBand" + tag, tuple(b1 - d * 0.004), tuple(d), r_bell - 0.002, 0.0095,
             m["trim"], major_seg=14, minor_seg=4)
        cuff("SleeveBandHi" + tag, tuple(b1 - d * 0.019), tuple(d), r_bell - 0.007, 0.0048,
             m["brass_hi"], major_seg=12, minor_seg=3)
        # leather bracer ring + rivet on the forearm
        fm = el + (wr - el) * 0.30
        cuff("BracerBand" + tag, tuple(fm), tuple(d), 0.082, 0.0095, m["lining"],
             major_seg=10, minor_seg=3)
        cuff("BracerPipe" + tag, tuple(fm + d * 0.010), tuple(d), 0.0825, 0.0040,
             m["brass_hi"], major_seg=10, minor_seg=3)
        # gold shoulder rosette on the mantle
        rivet("ShoulderRosette" + tag, (0.246 if tag == "L" else -0.246,
                                        -0.086, 1.500), 0.015, m["brass_hi"], segs=7, rings=3)
        ellipsoid("ShoulderRosetteGem" + tag, (0.006, 0.006, 0.006),
                  (0.250 if tag == "L" else -0.250, -0.094, 1.504), m["violet"], segs=6, rings=3)


def _retort_neck(t):
    p0 = Vector((RETORT_B.x, RETORT_B.y, RETORT_B.z + RETORT_R - 0.012))
    p1 = Vector((RETORT_B.x, RETORT_B.y, RETORT_B.z + 0.250))
    p2 = Vector((RETORT_B.x + 0.060, RETORT_B.y + 0.052, RETORT_B.z + 0.326))
    return p0 * ((1 - t) ** 2) + p1 * (2 * t * (1 - t)) + p2 * (t ** 2)


def build_retort_and_hand(m):
    RB, R = RETORT_B, RETORT_R
    # --- glowing liquid (lower part of the bulb)
    rings_liq = [(RB.z - R, 0.0, 0.0, RB.x, RB.y, 1.0)]
    for j in range(1, 6):
        phi = -math.pi / 2 + (math.radians(16.0) + math.pi / 2) * j / 5.0
        rr = R * math.cos(phi)
        rings_liq.append((RB.z + R * math.sin(phi), rr, rr, RB.x, RB.y, 1.0))
    loft("RetortLiquid", rings_liq, m["violet"], segs=14, e=1.0, smooth=True)
    # --- smoked glass dome (upper part)
    rings_glass = []
    for j in range(5):
        phi = math.radians(14.0) + (math.pi / 2 - math.radians(14.0)) * j / 4.0
        rr = R * math.cos(phi)
        if j == 4:
            rings_glass.append((RB.z + R, 0.0, 0.0, RB.x, RB.y, 1.0))
        else:
            rings_glass.append((RB.z + R * math.sin(phi), rr, rr, RB.x, RB.y, 1.0))
    loft("RetortGlass", rings_glass, m["glass"], segs=14, e=1.0, smooth=True)
    # bright meniscus ring where the liquid meets the glass
    torus_axes("RetortMeniscus", (RB.x, RB.y, RB.z + R * math.sin(math.radians(16.0))),
               (R * math.cos(math.radians(16.0)) + 0.001, 0.0, 0.0),
               (0.0, R * math.cos(math.radians(16.0)) + 0.001, 0.0),
               (0.0, 0.0, 1.0), 1.0, 0.0038, m["violet_core"], major_seg=16, minor_seg=4)
    # --- swan neck
    tube("RetortNeck", [_retort_neck(t / 7.0) for t in range(8)], 0.0195, m["glass"], sides=8)
    top = _retort_neck(1.0)
    tan = (_retort_neck(1.0) - _retort_neck(0.94)).normalized()
    cuff("RetortLip", tuple(top - tan * 0.004), tuple(tan), 0.0265, 0.0065, m["brass_hi"],
         major_seg=12, minor_seg=4)
    cuff("RetortCollar", (RB.x, RB.y, RB.z + R - 0.004), (0.0, 0.0, 1.0), 0.0270, 0.0072,
         m["brass_hi"], major_seg=12, minor_seg=4)
    # --- three little rising violet puffs from the mouth
    for j, (dx, dy, dz, sx, sy, sz) in enumerate(((0.010, 0.008, 0.030, 0.023, 0.020, 0.016),
                                                  (0.028, 0.016, 0.054, 0.016, 0.014, 0.0115),
                                                  (0.043, 0.023, 0.073, 0.0095, 0.0085, 0.0068))):
        ellipsoid("RetortVapor%d" % (j + 1), (sx, sy, sz), (top.x + dx, top.y + dy, top.z + dz),
                  m["violet_dim"], segs=8, rings=4)

    # --- right hand gripping the neck
    G = _retort_neck(0.30)
    A = (_retort_neck(0.33) - _retort_neck(0.27)).normalized()
    wr = ARM_R["wr"]
    v = wr - G
    e1 = (v - A * v.dot(A)).normalized()
    e2 = -A.cross(e1)
    palm = G + e1 * 0.036
    limb("HandWristR", tuple(wr), tuple(palm - e1 * 0.012), 0.030, 0.027, m["skin"], segs=10)
    ellipsoid_axis("HandPalmR", tuple(palm - (palm - wr).normalized() * 0.002),
                   tuple(palm - wr), (0.031, 0.026, 0.044), m["skin"], segs=10, rings=4)
    for i, (dt, rad) in enumerate(((-0.033, 0.0115), (-0.011, 0.0124), (0.012, 0.0118),
                                    (0.034, 0.0104))):
        k0 = G + A * dt + e1 * 0.031 + e2 * 0.004
        k1 = G + A * dt + (e1 * math.cos(math.radians(50.0)) + e2 * math.sin(math.radians(50.0))) * 0.0345
        k2 = G + A * (dt * 0.92) + (e1 * math.cos(math.radians(112.0)) + e2 * math.sin(math.radians(112.0))) * 0.0295
        limb("FingerR%dA" % i, tuple(k0), tuple(k1), rad, rad * 0.93, m["skin"], segs=8)
        limb("FingerR%dB" % i, tuple(k1), tuple(k2), rad * 0.92, rad * 0.62, m["skin"], segs=8)
    tg = -A * 0.050
    t0 = G + tg + e1 * 0.029 + e2 * 0.004
    t1 = G + tg - A * 0.006 + (e1 * math.cos(math.radians(-42.0)) - e2 * math.sin(math.radians(42.0))) * 0.036
    t2 = G + tg - A * 0.016 + (e1 * math.cos(math.radians(-92.0)) - e2 * math.sin(math.radians(92.0))) * 0.0305
    limb("ThumbRA", tuple(t0), tuple(t1), 0.0135, 0.0125, m["skin"], segs=8)
    limb("ThumbRB", tuple(t1), tuple(t2), 0.0123, 0.0080, m["skin"], segs=8)


def build_alembic_and_hand(m):
    AB = ALEMBIC_B
    body_prof = [(0.0, -0.068), (0.034, -0.061), (0.057, -0.040), (0.068, -0.010),
                 (0.065, 0.022), (0.050, 0.050), (0.032, 0.066), (0.024, 0.082),
                 (0.024, 0.120), (0.031, 0.128), (0.0, 0.128)]
    revolve("AlembicBody", body_prof, m["brass"], segs=14, loc=tuple(AB), smooth=True)
    ellipse_band("AlembicBand", 0.0695, 0.0695, 0.0052, m["brass_hi"],
                 loc=(AB.x, AB.y, AB.z - 0.004), major_seg=16, minor_seg=4)
    ellipse_band("AlembicNeckBand", 0.0275, 0.0275, 0.0042, m["brass_hi"],
                 loc=(AB.x, AB.y, AB.z + 0.112), major_seg=12, minor_seg=4)
    # swan-neck tube leading to the receiver on the character's left
    rel = [(0.000, 0.000, 0.124), (0.000, 0.000, 0.180), (0.002, 0.001, 0.232),
           (0.012, 0.004, 0.276), (0.036, 0.010, 0.310), (0.070, 0.020, 0.326),
           (0.100, 0.030, 0.312), (0.118, 0.038, 0.282), (0.124, 0.042, 0.252)]
    neck_pts = [tuple(AB + Vector(p)) for p in rel]
    tube("AlembicNeck", neck_pts, 0.0145, m["brass"], sides=7)
    tip = Vector(neck_pts[-1])
    limb("AlembicNozzle", tuple(tip), (tip.x + 0.001, tip.y + 0.002, tip.z - 0.042),
         0.0130, 0.0105, m["brass_hi"], segs=8)
    # receiver bulb held by the left hand
    RX, RY = tip.x, tip.y
    revolve("ReceiverLiquid", [(0.0, 0.0), (0.011, 0.002), (0.019, 0.012), (0.0215, 0.030),
                               (0.021, 0.058), (0.0, 0.058)], m["violet"], segs=12,
            loc=(RX, RY, tip.z - 0.086), smooth=True)
    revolve("ReceiverGlass", [(0.0, 0.056), (0.0205, 0.056), (0.0215, 0.068), (0.019, 0.080),
                              (0.016, 0.086), (0.0, 0.086)], m["glass"], segs=12,
            loc=(RX, RY, tip.z - 0.086), smooth=True)
    ellipse_band("ReceiverBand", 0.0228, 0.0228, 0.0040, m["brass_hi"],
                 loc=(RX, RY, tip.z - 0.028), major_seg=12, minor_seg=4)
    # copper coil wrapped around the alembic neck
    coil = []
    for i in range(23):
        f = i / 22.0
        ph = 2.0 * math.pi * 2.3 * f
        coil.append((AB.x + 0.036 * math.cos(ph), AB.y + 0.036 * math.sin(ph),
                     AB.z + 0.142 + 0.050 * f))
    tube("AlembicCoil", coil, 0.0048, m["copper"], sides=4)

    # --- left hand cradling the alembic body
    e1 = Vector((0.60, 0.75, -0.20)).normalized()
    L = e1.cross(Vector((0.0, 0.0, 1.0))).normalized() * -1.0
    W = (Vector((0.0, 0.0, 1.0)) - e1 * e1.z).normalized()
    palm = AB + e1 * 0.080
    wr = ARM_L["wr"]
    limb("HandWristL", tuple(wr), tuple(palm - e1 * 0.010), 0.030, 0.027, m["skin"], segs=10)
    ellipsoid_axis("HandPalmL", tuple(palm - (palm - wr).normalized() * 0.002),
                   tuple(palm - wr), (0.032, 0.026, 0.046), m["skin"], segs=10, rings=4)
    for i, (l_off, rad) in enumerate(((-0.032, 0.0112), (-0.011, 0.0122), (0.011, 0.0120),
                                       (0.032, 0.0104))):
        def fp(theta_deg, rr):
            th = math.radians(theta_deg)
            return AB + (e1 * math.cos(th) + W * math.sin(th)) * rr + L * l_off
        p0 = fp(-26.0, 0.080)
        p1 = fp(12.0, 0.079)
        p2 = fp(52.0, 0.071)
        limb("FingerL%dA" % i, tuple(p0), tuple(p1), rad, rad * 0.93, m["skin"], segs=8)
        limb("FingerL%dB" % i, tuple(p1), tuple(p2), rad * 0.92, rad * 0.62, m["skin"], segs=8)
    t0 = AB + (e1 * math.cos(math.radians(-18.0)) + W * math.sin(math.radians(-18.0))) * 0.080 - L * 0.046
    t1 = AB + (e1 * math.cos(math.radians(-46.0)) + W * math.sin(math.radians(-46.0))) * 0.079 - L * 0.041
    t2 = AB + (e1 * math.cos(math.radians(-78.0)) + W * math.sin(math.radians(-78.0))) * 0.071 - L * 0.036
    limb("ThumbLA", tuple(t0), tuple(t1), 0.0135, 0.0125, m["skin"], segs=8)
    limb("ThumbLB", tuple(t1), tuple(t2), 0.0123, 0.0080, m["skin"], segs=8)


# ---------------------------------------------------------------------------
# Hood, lining, rim, peak, cowl; head void + brass plague mask
# ---------------------------------------------------------------------------


def build_hood(m):
    wrap_sheet("HoodBack", HOOD_ROWS, HOOD_A0, HOOD_A1, 13, 0.026, m["robe"], bulge=1.0)
    wrap_sheet("HoodLining", HOOD_LINING_ROWS, 54.0, 306.0, 9, 0.008, m["lining"],
               bulge=1.0)
    # crown cap closing the top of the hood
    loft("HoodCrown", [(1.856, 0.152, 0.168, 0.0, 0.052, 0.96),
                       (1.882, 0.122, 0.140, 0.0, 0.062, 0.96),
                       (1.900, 0.070, 0.086, 0.0, 0.076, 0.97),
                       (1.908, 0.0, 0.0, 0.0, 0.086, 1.0)], m["robe"], segs=16)
    center, ex, ey = HOOD_RIM_CENTER, HOOD_RIM_EX, HOOD_RIM_EY
    ez = ex.cross(ey).normalized()
    torus_axes("HoodRimRoll", tuple(center), tuple(ex), tuple(ey), tuple(ez), 1.0, 0.030,
               m["mantle"], major_seg=22, minor_seg=5)
    torus_axes("HoodRimBand", tuple(center), tuple(ex * 1.045), tuple(ey * 1.045), tuple(ez),
               1.0, 0.0115, m["trim"], major_seg=18, minor_seg=4)
    torus_axes("HoodRimPipe", tuple(center), tuple(ex * 1.085), tuple(ey * 1.085), tuple(ez),
               1.0, 0.0048, m["brass_hi"], major_seg=18, minor_seg=3)
    for i in range(6):
        th = math.radians(30.0 + 60.0 * i)
        p = center + ex * (1.045 * math.cos(th)) + ey * (1.045 * math.sin(th)) + ez * 0.006
        rivet("HoodRimStud%d" % i, tuple(p), 0.0095, m["brass_hi"], segs=5, rings=3)
    # draped peak falling behind
    limb("HoodPeakA", (0.0, 0.140, 1.852), (0.012, 0.232, 1.880), 0.088, 0.054, m["robe"], segs=10)
    limb("HoodPeakB", (0.012, 0.232, 1.880), (0.040, 0.300, 1.824), 0.054, 0.028, m["robe"], segs=8)
    limb("HoodPeakC", (0.040, 0.300, 1.824), (0.062, 0.332, 1.724), 0.028, 0.007, m["robe"], segs=7)
    ellipsoid("HoodPeakBead", (0.0135, 0.0135, 0.0155), (0.065, 0.336, 1.708), m["brass_hi"],
              segs=8, rings=4)
    axis_b = (Vector((0.040, 0.300, 1.824)) - Vector((0.012, 0.232, 1.880))).normalized()
    cuff("HoodPeakBand", (0.024, 0.258, 1.860), tuple(axis_b), 0.039, 0.0056, m["trim"],
         major_seg=12, minor_seg=4)
    # dark cowl filling the neck gap
    loft("NeckCowl", [(1.462, 0.132, 0.106, 0.0, -0.050, 0.95),
                      (1.530, 0.128, 0.106, 0.0, -0.076, 0.95),
                      (1.600, 0.108, 0.096, 0.0, -0.098, 0.96),
                      (1.652, 0.070, 0.070, 0.0, -0.104, 0.97)], m["robe_dark"], segs=12, e=0.95)


def build_head(m):
    # pitch-black filling of the hood opening (keeps the mask floating in shadow)
    ellipsoid("HeadVoid", (0.120, 0.082, 0.146), (0.0, -0.128, 1.700), m["robe_dark"],
              segs=10, rings=4)
    start = len(_ACTIVE.objects)
    # --- brass face plate
    ellipsoid("MaskPlate", (0.096, 0.058, 0.116), (0.0, 0.022, 0.0), m["mask"],
              segs=16, rings=7)
    torus_axes("MaskRim", (0.0, 0.022, 0.0), (0.096, 0.0, 0.0), (0.0, 0.0, 0.116),
               (0.0, -1.0, 0.0), 1.0, 0.0072, m["brass"], major_seg=18, minor_seg=4)
    tube("MaskBrow", [(-0.080, 0.006, 0.052), (-0.058, -0.026, 0.076), (0.0, -0.044, 0.088),
                      (0.058, -0.026, 0.076), (0.080, 0.006, 0.052)], 0.0090, m["brass_hi"],
         sides=5)
    # --- two ringed violet lenses
    for sgn, side in ((-1, "R"), (1, "L")):
        ex_ = sgn * 0.043
        ez_ = 0.036
        limb("EyeCup" + side, (ex_, -0.018, ez_), (ex_, -0.050, ez_), 0.042, 0.033,
             m["brass"], segs=10)
        torus_axes("EyeRim" + side, (ex_, -0.052, ez_), (0.030, 0.0, 0.0),
                   (0.0, 0.0, 0.030), (0.0, -1.0, 0.0), 1.0, 0.0082, m["brass_hi"],
                   major_seg=14, minor_seg=4)
        ellipsoid("EyeLens" + side, (0.0225, 0.0095, 0.0225), (ex_, -0.051, ez_),
                  m["violet"], segs=12, rings=4)
        torus_axes("EyeIris" + side, (ex_, -0.0598, ez_), (0.0122, 0.0, 0.0),
                   (0.0, 0.0, 0.0122), (0.0, -1.0, 0.0), 1.0, 0.0033, m["violet_core"],
                   major_seg=10, minor_seg=4)
        ellipsoid("EyePupil" + side, (0.0060, 0.0036, 0.0060), (ex_, -0.0608, ez_),
                  m["robe_dark"], segs=8, rings=3)
    # --- long brass beak
    loft("MaskBeak", [(0.006, 0.028, 0.030, 0.0, -0.034), (-0.018, 0.033, 0.044, 0.0, -0.048),
                      (-0.044, 0.026, 0.042, 0.0, -0.062), (-0.066, 0.017, 0.032, 0.0, -0.076),
                      (-0.086, 0.009, 0.016, 0.0, -0.090), (-0.098, 0.0, 0.0, 0.0, -0.098)],
         m["mask"], segs=14, e=0.95)
    tube("MaskBeakRidge", [(0.0, -0.052, 0.030), (0.0, -0.076, 0.004), (0.0, -0.088, -0.020),
                           (0.0, -0.098, -0.046), (0.0, -0.104, -0.074), (0.0, -0.100, -0.094)],
         0.0055, m["brass_hi"], sides=5)
    # --- small rebreather with twin filter canisters
    ellipsoid("RespiratorPlate", (0.034, 0.018, 0.029), (0.0, -0.088, -0.078), m["brass_dark"],
              segs=10, rings=4)
    torus_axes("RespiratorFrame", (0.0, -0.106, -0.078), (0.033, 0.0, 0.0),
               (0.0, 0.0, 0.0275), (0.0, -1.0, 0.0), 1.0, 0.0060, m["brass_hi"],
               major_seg=10, minor_seg=3)
    for i, zz in enumerate((-0.068, -0.078, -0.088)):
        box("RespiratorSlit%d" % (i + 1), (0.044, 0.005, 0.0052), (0.0, -0.110, zz),
            m["robe_dark"], bevel=0.0, segments=1)
    for sgn, side in ((-1, "R"), (1, "L")):
        a0 = Vector((sgn * 0.030, -0.058, -0.066))
        a1 = Vector((sgn * 0.074, -0.074, -0.106))
        axis = (a1 - a0).normalized()
        limb("FilterCan" + side, tuple(a0), tuple(a1), 0.0220, 0.0200, m["brass_dark"], segs=10)
        cuff("FilterRim" + side, tuple(a1), tuple(axis), 0.0203, 0.0045, m["brass_hi"],
             major_seg=10, minor_seg=3)
        ellipsoid_axis("FilterCap" + side, tuple(a1 + axis * 0.002), tuple(axis),
                       (0.0165, 0.0165, 0.0062), m["glass"], segs=8, rings=3)
    # --- forehead flame leaf + gem, cheek rivets
    leaf("MaskFlame", (0.0, -0.050, 0.070), (0.0, -0.040, 0.110), 0.030, 0.014,
         m["brass_hi"], normal=(0.0, -1.0, 0.2))
    ellipsoid("MaskFlameGem", (0.0075, 0.0050, 0.0105), (0.0, -0.055, 0.088),
              m["violet_core"], segs=8, rings=3)
    for sgn, side in ((-1, "R"), (1, "L")):
        rivet("MaskRivetA" + side, (sgn * 0.070, -0.016, -0.028), 0.0062, m["brass_hi"],
              segs=5, rings=3)
        rivet("MaskRivetB" + side, (sgn * 0.060, -0.0125, -0.060), 0.0062, m["brass_hi"],
              segs=5, rings=3)
    _xform_from(start, Matrix.Translation(HEAD_CENTER) @ Matrix.Rotation(HEAD_YAW, 4, "Z")
                @ Matrix.Rotation(HEAD_ROLL, 4, "Y") @ Matrix.Rotation(HEAD_NOD, 4, "X"))


# ---------------------------------------------------------------------------
# Assembly
# ---------------------------------------------------------------------------


def build_chemist():
    global _ACTIVE
    img = make_stole_texture()
    m = make_materials_chemist(img)
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("CHM", col, m)
    build_boots(m)
    build_cassock(m)
    build_tabard(m)
    build_stole(m)
    build_mantle(m)
    build_belt(m)
    build_vials(m)
    build_pouches(m)
    build_tabard_vials(m)
    build_coils(m)
    build_arms(m)
    build_retort_and_hand(m)
    build_alembic_and_hand(m)
    build_hood(m)
    build_head(m)
    bpy.context.view_layer.update()
    return _ACTIVE

# ---------------------------------------------------------------------------
# Export (with texture coordinates) + media inspection + main
# ---------------------------------------------------------------------------


def export_glb(objects, path, jpeg_quality=80):
    """GLB export with UVs enabled so the embedded damask texture survives."""
    select_only(objects)
    props = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    kwargs = dict(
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
    if "export_image_format" in props:
        kwargs["export_image_format"] = "AUTO"
    if "export_jpeg_quality" in props:
        kwargs["export_jpeg_quality"] = jpeg_quality
    bpy.ops.export_scene.gltf(**kwargs)
    for obj in bpy.context.view_layer.objects:
        try:
            obj.select_set(False)
        except Exception:
            pass


def inspect_glb_media(path):
    """Read the GLB JSON chunk and report embedded images / textures / UV usage."""
    data = Path(path).read_bytes()
    magic, edition, _length = struct.unpack_from("<4sII", data, 0)
    off = 12
    js = None
    bin_len = 0
    while off + 8 <= len(data):
        clen, ctype = struct.unpack_from("<I4s", data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == b"JSON":
            js = json.loads(chunk.decode("utf-8"))
        elif ctype == b"BIN\x00":
            bin_len = clen
        off += 8 + clen
    js = js or {}
    images = js.get("images", [])
    textures = js.get("textures", [])
    bvs = js.get("bufferViews", [])
    img_rows = []
    for im in images:
        bv = bvs[im["bufferView"]] if "bufferView" in im else None
        img_rows.append({"name": im.get("name"), "mimeType": im.get("mimeType"),
                         "bytes": bv.get("byteLength") if bv else None,
                         "uri": im.get("uri") is not None})
    tex_mats = []
    for mm in js.get("materials", []):
        pbr = mm.get("pbrMetallicRoughness") or {}
        if "baseColorTexture" in pbr:
            tex_mats.append(mm.get("name"))
    uv_prims = 0
    total_prims = 0
    for mesh in js.get("meshes", []):
        for prim in mesh.get("primitives", []):
            total_prims += 1
            if "TEXCOORD_0" in prim.get("attributes", {}):
                uv_prims += 1
    return {"magic": magic.decode("ascii", "replace"), "version": edition, "binBytes": bin_len,
            "images": img_rows, "imageCount": len(images), "textureCount": len(textures),
            "texturedMaterials": tex_mats, "primitivesWithUV": uv_prims,
            "primitives": total_prims, "samplers": js.get("samplers", []),
            "extensionsUsed": js.get("extensionsUsed", [])}


def main():
    t0 = time.time()
    K = globals().get("K")
    reset_scene()
    ctx = build_chemist()
    objects = list(ctx.objects)
    scene = bpy.context.scene

    # ---- height normalisation + grounding gate
    lo, hi = object_bounds(objects)
    h_raw = hi[2] - lo[2]
    print("RAW_HEIGHT %.4f LO %s HI %s" % (h_raw, lo, hi))
    if abs(h_raw - NORM_HEIGHT) > 0.03:
        k = NORM_HEIGHT / h_raw
        for obj in objects:
            obj.matrix_basis = Matrix.Scale(k, 4) @ obj.matrix_basis
        bpy.context.view_layer.update()
        print("SCALED_BY %.4f" % k)
    lo, hi = object_bounds(objects)
    height = round(hi[2] - lo[2], 4)
    if not (HEIGHT_BAND[0] <= height <= HEIGHT_BAND[1]):
        raise RuntimeError("HEIGHT_OUT_OF_BAND %.4f" % height)
    if abs(lo[2]) > 0.002:
        raise RuntimeError("NOT_GROUNDED min_z=%.4f" % lo[2])

    verts, tris = mesh_stats(objects)
    mats = sorted({o.data.materials[0].name for o in objects if o.data.materials})
    no_mat = [o.name for o in objects if not o.data.materials]
    if no_mat:
        raise RuntimeError("OBJECTS_WITHOUT_MATERIAL %s" % no_mat)
    stats = {"objects": len(objects), "verts": verts, "tris": tris,
             "triangles": sum(max(0, len(p.vertices) - 2) for o in objects for p in o.data.polygons),
             "materials": len(mats), "materialNames": mats, "heightM": height,
             "bboxMin": lo, "bboxMax": hi, "widthM": round(hi[0] - lo[0], 4),
             "depthM": round(hi[1] - lo[1], 4)}
    stats["triangles"] = tris
    print("MODEL_STATS", json.dumps(stats, ensure_ascii=False))
    if len(objects) > 360:
        print("WARN objects over target: %d" % len(objects))
    if tris > 18000:
        print("WARN tris over target: %d" % tris)
    if len(mats) > 25:
        raise RuntimeError("TOO MANY MATERIALS %d" % len(mats))

    # ---- studio, glow, audit
    studio = setup_studio(scene)
    setup_glow(scene)
    audit = maybe_run_audit(objects, list(scene.objects))
    print("AUDIT_AVAILABLE", audit.get("available"))
    if not audit.get("available"):
        print("AUDIT_REASON", audit.get("reason"))
    mesh_audit = audit.get("mesh") or {}
    scene_audit = audit.get("scene") or {}
    print("AUDIT_MESH", json.dumps(mesh_audit, ensure_ascii=False))
    print("AUDIT_SCENE", json.dumps(scene_audit, ensure_ascii=False))
    print("AUDIT_NONPASS", json.dumps(mesh_audit.get("nonpassObjects") or [], ensure_ascii=False))

    # ---- export GLB
    glb = ROOT / GLB_REL
    glb.parent.mkdir(parents=True, exist_ok=True)
    export_glb(objects, glb)
    info = inspect_glb(glb)
    media = inspect_glb_media(glb)
    print("GLB", json.dumps(info, ensure_ascii=False))
    print("GLB_MEDIA", json.dumps(media, ensure_ascii=False))
    glb_bytes = glb.stat().st_size
    glb_sha = sha256_file(glb)

    # ---- preview render
    preview_rel = PREVIEW_REL if PREVIEW_SIZE >= 1200 else "docs/visuals/character_chemist_preview_draft.png"
    preview_png = ROOT / preview_rel
    framing = None
    if not NORENDER:
        scene.render.resolution_x = PREVIEW_SIZE
        scene.render.resolution_y = PREVIEW_SIZE
        scene.render.resolution_percentage = 100
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGB"
        scene.render.film_transparent = False
        try:
            scene.eevee.taa_render_samples = EEVEE_SAMPLES
        except Exception as exc:  # pragma: no cover
            print("EEVEE_SAMPLES_SKIP", exc)
        position_lights(studio, height, (lo[2] + hi[2]) / 2.0)
        pts = world_points(objects)
        cam = studio["cam"]
        cam_loc, cam_look = fit_view(pts, CAMERA_DIRECTION, CAMERA_LENS,
                                     (PREVIEW_SIZE, PREVIEW_SIZE), margin=CAMERA_MARGIN)
        cam.data.lens = CAMERA_LENS
        cam.location = cam_loc
        look_at(cam, cam_look)
        bpy.context.view_layer.update()
        worst, behind = verify_framing(cam, pts, (PREVIEW_SIZE, PREVIEW_SIZE))
        framing = {"worstNdc": round(worst, 4), "behind": behind,
                   "cameraLocation": [round(v, 4) for v in cam_loc],
                   "lookAt": [round(v, 4) for v in cam_look]}
        print("FRAMING", json.dumps(framing))
        if behind or worst > 1.0:
            raise RuntimeError("FRAMING_FAIL worst=%.4f behind=%d" % (worst, behind))
        preview_png.parent.mkdir(parents=True, exist_ok=True)
        scene.render.filepath = str(preview_png)
        bpy.ops.render.render(write_still=True)
        dropped = strip_png_text_chunks(preview_png)
        print("PREVIEW", preview_rel, preview_png.stat().st_size, "strippedChunks", dropped)

    summary = {
        "asset": ASSET, "title": TITLE, "task": "task-42",
        "sourceArt": SOURCE_ART, "stats": stats, "glb": info, "glbMedia": media,
        "glbBytes": glb_bytes, "glbSha256": glb_sha,
        "audit": audit, "framing": framing,
        "preview": {"path": preview_rel, "size": PREVIEW_SIZE if not NORENDER else None,
                    "bytes": (preview_png.stat().st_size if (not NORENDER and preview_png.exists()) else None)},
        "textureSource": TEX_SRC_REL, "textureRel": TEX_REL,
        "textureCrop": list(TEX_CROP), "textureSize": TEX_SIZE,
        "elapsedSec": round(time.time() - t0, 1),
    }
    (ARTIFACTS / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("SUMMARY", json.dumps({"objects": stats["objects"], "tris": tris,
                                  "materials": stats["materials"], "heightM": height,
                                  "glbBytes": glb_bytes, "glbSha256": glb_sha,
                                  "previewBytes": summary["preview"]["bytes"],
                                  "auditState": mesh_audit.get("state"),
                                  "auditVerdict": mesh_audit.get("verdict"),
                                  "images": media["imageCount"], "textures": media["textureCount"],
                                  "elapsedSec": summary["elapsedSec"]}))
    print("DONE")


if __name__ == "__main__":
    main()

