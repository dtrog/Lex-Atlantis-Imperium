"""Build The Margin, the Chancery of the Veil's scribe: static display model + review render.

Asset: The Margin (Chancery scribe)  ->  public/models/chancery_scribe.glb
Brief: docs/gamedev-team/wave-1/05-storyteller-lore.md section 2 ("Chancery of the
Veil", the silent scribe labelled "The Margin") and the lead's Wave-4 task-28.

The figure: a slender, slightly stooped ink-black/charcoal-robed clerk, a deep hood
with muted brass trim over a bowed, pale, secretive face, a brass chain of office
with a round lacuna seal at the sternum, long thin pale hands with ink-stained
fingertips, an open ledger held in the left hand whose left page carries a glowing
cyan "witness hash", a stylus poised in the right hand, a ring of brass keys, a
small ink flask and a chancery "lacuna plaque" (one blank + one cyan hash) hanging
from the belt at the left hip, a wax seal and ribbon bookmark on the ledger, and a
slim scroll case tucked at the far hip.  No weapon, no gore.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/chancery_scribe.py",
                preload="workflow.audit",
                workdir="<repo>",
                outdir="artifacts/blender-scribe")

The generator is deterministic (no randomness, no network, geometry is a pure
function of the constants in this file).  Every mesh object is a closed manifold
shell named GEO-CH-SCR-...; rigid parts overlap at joints by design (same
convention as scripts/blender/civic_characters.py, magister_generis.py and
nocturne_tapster.py), while every single mesh is watertight, consistently
outward-facing and free of self-intersections.  The audit API is called from the
same job (preload `workflow.audit`).  No skeleton / rig / armature / animation is
authored: this is a static display model.

Set SCRIBE_DRAFT=1 in the job env while iterating for a faster 800 px / 24-sample
preview; the delivery run leaves it unset (1200 px, 64 samples).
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
OUT_BLEND = ROOT / "scripts" / "blender" / "chancery_scribe.blend"
OUT_MANIFEST = ROOT / "docs" / "blender" / "chancery_scribe_manifest.json"

for _d in (OUT_MODELS, OUT_PREVIEWS, OUT_BLEND.parent, OUT_MANIFEST.parent):
    _d.mkdir(parents=True, exist_ok=True)

ASSET = "chancery_scribe"
TITLE = "The Margin, Chancery Scribe"
COLLECTION = "COL_CH_SCRIBE"
GLB_REL = "public/models/chancery_scribe.glb"
PREVIEW_REL = "docs/visuals/character_chancery_scribe_preview.png"
BLEND_REL = "scripts/blender/chancery_scribe.blend"
MANIFEST_REL = "docs/blender/chancery_scribe_manifest.json"
SOURCE_ARTS = ["docs/gamedev-team/wave-1/05-storyteller-lore.md"]

DRAFT = os.environ.get("SCRIBE_DRAFT", "").strip() == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

# Hero camera: three-quarter from the character's left/front (+X, -Y, above),
# so the open ledger, witness hash, stylus hand, chain seal and hip keys all read.
CAMERA_DIRECTION = tuple(
    float(v) for v in os.environ.get("SCRIBE_CAM", "0.42,-1.0,0.255").split(",")
)
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 1.80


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
# Geometry constants (metres; Blender Z-up; character faces -Y; +X = his left)
# ---------------------------------------------------------------------------

# Slender, stooped cassock silhouette: hips sit back over the feet, the chest and
# neck carry forward over the ledger.  ring = (z, rx, ry, cx, cy, e, pleat_amp).
CASSOCK_RINGS = [
    (0.045, 0.262, 0.205, 0.0, 0.030, 0.92, 0.058),
    (0.160, 0.252, 0.196, 0.0, 0.031, 0.92, 0.058),
    (0.380, 0.238, 0.184, 0.0, 0.031, 0.91, 0.054),
    (0.600, 0.221, 0.170, 0.0, 0.028, 0.91, 0.046),
    (0.800, 0.205, 0.156, 0.0, 0.020, 0.90, 0.034),
    (0.950, 0.188, 0.143, 0.0, 0.010, 0.90, 0.018),
    (1.020, 0.176, 0.134, 0.0, 0.004, 0.90, 0.008),
    (1.070, 0.172, 0.130, 0.0, 0.000, 0.90, 0.006),
    (1.130, 0.176, 0.132, 0.0, -0.008, 0.90, 0.006),
    (1.210, 0.190, 0.144, 0.0, -0.028, 0.90, 0.006),
    (1.300, 0.212, 0.158, 0.0, -0.052, 0.90, 0.006),
    (1.380, 0.228, 0.166, 0.0, -0.075, 0.90, 0.004),
    (1.450, 0.224, 0.160, 0.0, -0.090, 0.91, 0.004),
    (1.500, 0.190, 0.142, 0.0, -0.102, 0.93, 0.0),
    (1.545, 0.135, 0.110, 0.0, -0.110, 0.96, 0.0),
    (1.580, 0.080, 0.072, 0.0, -0.114, 1.0, 0.0),
    (1.598, 0.060, 0.056, 0.0, -0.116, 1.0, 0.0),
]

# Shoulder capelet (open at the front, 32..328 deg measured from the front -Y).
MANTLE_ROWS = [
    (1.545, 0.088, 0.078, -0.060),
    (1.505, 0.150, 0.112, -0.062),
    (1.455, 0.215, 0.140, -0.058),
    (1.405, 0.252, 0.158, -0.046),
    (1.360, 0.266, 0.165, -0.028),
    (1.300, 0.272, 0.168, -0.010),
]
MANTLE_A0 = 32.0
MANTLE_A1 = 328.0

# Standing collar under the hood (open at the throat).
COLLAR_ROWS = [
    (1.478, 0.114, 0.098, -0.140),
    (1.520, 0.108, 0.092, -0.144),
    (1.556, 0.106, 0.092, -0.146),
    (1.588, 0.114, 0.100, -0.148),
]
COLLAR_A0 = 46.0
COLLAR_A1 = 314.0

# Deep hood wrapping the sides and back of the head.
HOOD_ROWS = [
    (1.452, 0.206, 0.184, -0.097),
    (1.520, 0.202, 0.192, -0.113),
    (1.600, 0.190, 0.196, -0.127),
    (1.672, 0.178, 0.190, -0.133),
    (1.732, 0.160, 0.176, -0.137),
    (1.776, 0.132, 0.152, -0.137),
]
HOOD_A0 = 48.0
HOOD_A1 = 312.0
HOOD_CX = 0.012
HOOD_RIM_CENTER = Vector((0.012, -0.243, 1.630))
HOOD_RIM_EX = Vector((0.112, 0.0, 0.0))
HOOD_RIM_EY = Vector((0.0, -0.036, 0.136))

# Bowed head (built around the local origin, face = -Y, then nodded + yawed).
HEAD_CENTER = Vector((0.012, -0.200, 1.606))
HEAD_NOD = math.radians(17.0)   # bowed toward the ledger (reads under the hood brim)
HEAD_YAW = math.radians(7.0)    # turns the face slightly toward the ledger (+X side)
HEAD_ROLL = math.radians(3.0)   # slight tilt toward the ledger side

# Open ledger held in the left hand, pages facing the bowed face and the camera.
LEDGER_CENTER = Vector((0.078, -0.322, 1.212))
LEDGER_TILT = math.radians(24.0)   # tops lean back toward the chest
LEDGER_YAW = math.radians(12.0)    # turns the pages toward the camera (+X side)
LEDGER_M = (Matrix.Translation(LEDGER_CENTER)
            @ Matrix.Rotation(-LEDGER_TILT, 4, "X")
            @ Matrix.Rotation(LEDGER_YAW, 4, "Z"))
PAGE_DIHEDRAL = math.radians(8.0)  # open-book V, outer edges forward
PAGE_U0 = 0.004
PAGE_U1 = 0.128
PAGE_V = 0.138
PAGE_THICK = 0.014


def pg(sgn, u, v, out=0.0):
    """Ledger page-local point.  u = distance from spine, v = height, out = toward viewer."""
    a = PAGE_DIHEDRAL
    ca, sa = math.cos(a), math.sin(a)
    return Vector((sgn * (u * ca + out * sa), -u * sa - out * ca, v))


def LW(p):
    """Ledger-local point -> world."""
    return LEDGER_M @ Vector(p)


# Stylus: a slim brass-ferruled pen nibbing cyan ink, held in the right hand.
STYLUS_TIP = LW(pg(-1, 0.060, 0.026, 0.016))
STYLUS_BUTT = STYLUS_TIP + Vector((-0.085, 0.035, 0.250))
STYLUS_DIR = (STYLUS_BUTT - STYLUS_TIP).normalized()

# Arms (shoulder, elbow, wrist, palm-centre).  Left cradles the ledger from below;
# right reaches across to hold the stylus over the far (right-hand) page.
ARM_L = {
    "shoulder": Vector((0.188, -0.068, 1.405)),
    "elbow": Vector((0.286, -0.135, 1.205)),
    "wrist": Vector((0.300, -0.305, 1.098)),
    "palm": Vector((0.212, -0.360, 1.055)),
}
ARM_R = {
    "shoulder": Vector((-0.188, -0.068, 1.405)),
    "elbow": Vector((-0.272, -0.155, 1.238)),
    "wrist": Vector((-0.100, -0.305, 1.352)),
    "palm": Vector((-0.026, -0.330, 1.340)),
}

# Round lacuna seal of office at the sternum, above the ledger top edge.
SEAL_C = Vector((0.0, -0.224, 1.392))


def _ring_at(z):
    """Interpolate CASSOCK_RINGS at height z -> (rx, ry, cx, cy, e, amp)."""
    rs = CASSOCK_RINGS
    if z <= rs[0][0]:
        r = rs[0]
        return r[1], r[2], r[3], r[4], r[5], r[6]
    if z >= rs[-1][0]:
        r = rs[-1]
        return r[1], r[2], r[3], r[4], r[5], r[6]
    for a, b in zip(rs[:-1], rs[1:]):
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return (
                a[1] + (b[1] - a[1]) * f,
                a[2] + (b[2] - a[2]) * f,
                a[3] + (b[3] - a[3]) * f,
                a[4] + (b[4] - a[4]) * f,
                a[5] + (b[5] - a[5]) * f,
                a[6] + (b[6] - a[6]) * f,
            )
    r = rs[-1]
    return r[1], r[2], r[3], r[4], r[5], r[6]


def front_y(z, x, pad=0.0):
    """Front surface y of the bare cassock at (x, z), pushed forward by pad."""
    rx, ry, cx, cy, e, amp = _ring_at(z)
    n = 2.0 / e
    u = min(0.985, abs(x - cx) / rx)
    return cy - ry * (max(0.0, 1.0 - u ** n) ** (1.0 / n)) - pad


def cassock_back_y(z):
    rx, ry, cx, cy, e, amp = _ring_at(z)
    return cy + ry * (1.0 + amp)


def _mantle_at(z):
    """Interpolate MANTLE_ROWS at z -> (rx, ry, cy)."""
    rs = MANTLE_ROWS
    if z >= rs[0][0]:
        return rs[0][1], rs[0][2], rs[0][3]
    if z <= rs[-1][0]:
        return rs[-1][1], rs[-1][2], rs[-1][3]
    for a, b in zip(rs[:-1], rs[1:]):
        if b[0] <= z <= a[0]:
            f = (a[0] - z) / (a[0] - b[0])
            return (
                a[1] + (b[1] - a[1]) * f,
                a[2] + (b[2] - a[2]) * f,
                a[3] + (b[3] - a[3]) * f,
            )
    r = rs[-1]
    return r[1], r[2], r[3]


def _mantle_pt(a_deg, z, out=0.0):
    rx, ry, cy = _mantle_at(z)
    ar = math.radians(a_deg)
    return Vector((rx * math.sin(ar) + out * math.sin(ar),
                   cy - ry * math.cos(ar) - out * math.cos(ar), z))


def _sleeve(tag, sh, el, wr, m):
    """Slender cassock sleeve from shoulder to wrist with muted brass cuff bands."""
    ellipsoid("Shoulder" + tag, (0.060, 0.062, 0.066), tuple(sh), m["robe"], segs=10, rings=4)
    limb("UpperSleeve" + tag, tuple(sh), tuple(el), 0.054, 0.058, m["robe"], segs=12)
    ellipsoid("Elbow" + tag, (0.060, 0.062, 0.066), tuple(el), m["robe_dark"], segs=10, rings=4)
    d = (wr - el).normalized()
    limb("ForeSleeve" + tag, tuple(el), tuple(wr - d * 0.020), 0.058, 0.046, m["robe"], segs=12)
    limb("Cuff" + tag, tuple(wr - d * 0.056), tuple(wr + d * 0.020), 0.045, 0.057,
         m["robe_dark"], segs=12)
    cuff("CuffBand" + tag, wr - d * 0.034, d, 0.049, 0.0064, m["brass"], major_seg=12, minor_seg=4)
    cuff("CuffBand2" + tag, wr + d * 0.016, d, 0.057, 0.0046, m["brass_dark"], major_seg=12, minor_seg=3)
    for k, off in enumerate((-0.030, 0.004)):
        p = wr + d * off
        axis = d.cross(Vector((0, 1, 0))).normalized()
        ellipsoid("CuffButton%s%d" % (tag, k), (0.0078, 0.0078, 0.0068),
                  tuple(p + axis * (0.051 if k == 0 else 0.057) + Vector((0, 0, 0.010))),
                  m["brass_hi"], segs=6, rings=3)


def _key(label, x, y, z, ang_deg, length, mat, bit=1):
    start = len(_ACTIVE.objects)
    torus(label + "Bow", 0.0135, 0.0038, mat, loc=(0.0, 0.0, -0.0135),
          rot=(math.radians(90), 0, 0), major_seg=8, minor_seg=3)
    limb(label + "Shaft", (0.0, 0.0, -0.027), (0.0, 0.0, -length), 0.0052, 0.0042,
         mat, segs=6)
    box(label + "Bit", (0.026, 0.006, 0.018), (bit * 0.013, 0.0, -length + 0.022), mat)
    box(label + "Tooth", (0.010, 0.006, 0.010), (bit * 0.019, 0.0, -length + 0.040), mat)
    ellipsoid(label + "Tip", (0.0050, 0.0040, 0.0060), (0.0, 0.0, -length - 0.004),
              mat, segs=6, rings=3)
    mat4 = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(ang_deg), 4, "Y")
    _xform_from(start, mat4)


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------


def make_materials_scribe():
    return {
        "robe": _new_material("MAT-CH-SCR-RobeInk", (0.026, 0.027, 0.035), 0.0, 0.86),
        "robe_dark": _new_material("MAT-CH-SCR-RobeInkDark", (0.012, 0.013, 0.018), 0.0, 0.88),
        "mantle": _new_material("MAT-CH-SCR-MantleCharcoal", (0.040, 0.042, 0.052), 0.0, 0.72),
        "teal": _new_material("MAT-CH-SCR-VeilTeal", (0.028, 0.100, 0.105), 0.0, 0.62),
        "teal_dark": _new_material("MAT-CH-SCR-VeilTealDark", (0.014, 0.050, 0.055), 0.0, 0.70),
        "leather": _new_material("MAT-CH-SCR-Leather", (0.045, 0.031, 0.022), 0.0, 0.55),
        "leather_dark": _new_material("MAT-CH-SCR-LeatherDark", (0.018, 0.014, 0.012), 0.0, 0.50),
        "brass": _new_material("MAT-CH-SCR-BrassMuted", (0.44, 0.31, 0.115), 0.88, 0.46),
        "brass_hi": _new_material("MAT-CH-SCR-BrassBright", (0.72, 0.52, 0.20), 0.93, 0.26),
        "brass_dark": _new_material("MAT-CH-SCR-BrassPatina", (0.145, 0.105, 0.042), 0.80, 0.56),
        "skin": _new_material("MAT-CH-SCR-SkinPale", (0.310, 0.242, 0.202), 0.0, 0.58),
        "skin_shadow": _new_material("MAT-CH-SCR-SkinShadow", (0.112, 0.080, 0.064), 0.0, 0.68),
        "skin_ink": _new_material("MAT-CH-SCR-SkinInkStained", (0.026, 0.042, 0.066), 0.0, 0.42),
        "hair": _new_material("MAT-CH-SCR-HairLank", (0.055, 0.050, 0.052), 0.0, 0.72),
        "paper": _new_material("MAT-CH-SCR-Parchment", (0.395, 0.355, 0.265), 0.0, 0.86),
        "paper_edge": _new_material("MAT-CH-SCR-PaperEdge", (0.275, 0.245, 0.180), 0.0, 0.90),
        "ink": _new_material("MAT-CH-SCR-Ink", (0.011, 0.012, 0.020), 0.0, 0.36),
        "cyan": _new_material("MAT-CH-SCR-WitnessCyan", (0.012, 0.260, 0.240), 0.05, 0.22,
                              emission=(0.000, 0.640, 0.550), emission_strength=1.35),
        "cyan_dim": _new_material("MAT-CH-SCR-WitnessCyanDim", (0.010, 0.130, 0.125), 0.05, 0.28,
                                  emission=(0.000, 0.300, 0.270), emission_strength=0.85),
        "wax": _new_material("MAT-CH-SCR-WaxSeal", (0.030, 0.085, 0.085), 0.0, 0.40),
        "ink_glass": _new_material("MAT-CH-SCR-InkGlass", (0.012, 0.030, 0.045), 0.05, 0.12),
    }


# ---------------------------------------------------------------------------
# Feet / boots / hidden legs
# ---------------------------------------------------------------------------


def build_boots(m):
    for sgn, side in ((-1, "R"), (1, "L")):
        cx = 0.094 * sgn
        box("Sole" + side, (0.098, 0.226, 0.024), (cx, -0.146, 0.012), m["leather_dark"],
            bevel=0.007, segments=1)
        box("Boot" + side, (0.090, 0.206, 0.076), (cx, -0.146, 0.056), m["leather"],
            bevel=0.018, segments=1)
        ellipsoid("BootToe" + side, (0.043, 0.052, 0.034), (cx, -0.250, 0.044),
                  m["leather"], segs=10, rings=4)
        leaf("BootToeCap" + side, (cx, -0.296, 0.026), (cx, -0.256, 0.062),
             0.048, 0.014, m["brass_dark"], normal=(0, -0.45, 1.0))
        box("BootStrap" + side, (0.076, 0.022, 0.018), (cx, -0.186, 0.086),
            m["teal_dark"], bevel=0.005, segments=1)
        ellipsoid("BootStud" + side, (0.007, 0.005, 0.007), (cx, -0.196, 0.090),
                  m["brass"], segs=8, rings=3)
        limb("BootShaft" + side, (cx, -0.098, 0.082), (cx, -0.020, 0.300),
             0.042, 0.050, m["robe_dark"], segs=8)
        # slender leg largely hidden under the robe
        loft("Breech" + side, [
            (0.280, 0.048, 0.052, cx * 0.92, -0.020, 0.94),
            (0.450, 0.058, 0.062, cx * 0.95, -0.012, 0.94),
            (0.650, 0.070, 0.076, cx * 0.95, 0.000, 0.94),
            (0.850, 0.080, 0.086, cx * 0.92, 0.006, 0.94),
            (0.950, 0.084, 0.090, cx * 0.90, 0.008, 0.94),
        ], m["robe_dark"], segs=10, e=0.94)


# ---------------------------------------------------------------------------
# Cassock (pleated ink-black robe), teal hem lining, front fall and piping
# ---------------------------------------------------------------------------

PLACKET_Z = [1.030, 0.960, 0.860, 0.740, 0.600, 0.460, 0.320, 0.180, 0.085]
PLACKET_W = [0.085, 0.088, 0.092, 0.098, 0.108, 0.118, 0.130, 0.142, 0.150]


def _placket_width_at(z):
    for i in range(len(PLACKET_Z) - 1):
        a, b = PLACKET_Z[i], PLACKET_Z[i + 1]
        if b <= z <= a:
            f = (a - z) / (a - b)
            return PLACKET_W[i] + (PLACKET_W[i + 1] - PLACKET_W[i]) * f
    return PLACKET_W[-1]


def build_cassock(m):
    pleat_loft("Cassock", CASSOCK_RINGS, m["robe"], segs=32, folds=8)

    # thin muted-teal hem lining peeking out below the charcoal band
    pleat_loft("HemLining", [
        (0.026, 0.262, 0.205, 0.0, 0.031, 0.92, 0.058),
        (0.054, 0.273, 0.214, 0.0, 0.030, 0.92, 0.062),
    ], m["teal"], segs=32, folds=8)

    hem_rows = [
        (0.050, 0.274, 0.214, 0.0, 0.030, 0.92, 0.062),
        (0.074, 0.276, 0.216, 0.0, 0.030, 0.92, 0.064),
        (0.106, 0.268, 0.210, 0.0, 0.030, 0.92, 0.058),
    ]
    pleat_loft("HemBand", hem_rows, m["robe_dark"], segs=32, folds=8)

    # aged-brass piping following the pleated hem edge (two overlapping arcs)
    def hem_pt(k):
        a = 2.0 * math.pi * k / 32.0
        pm = 1.0 + 0.063 * math.cos(8 * a)
        return (0.275 * pm * math.cos(a), 0.030 + 0.215 * pm * math.sin(a), 0.070)

    tube("HemPipingA", [hem_pt(k) for k in range(0, 18)], 0.0046, m["brass_dark"], sides=4)
    tube("HemPipingB", [hem_pt(k % 32) for k in range(16, 33)], 0.0046, m["brass_dark"], sides=4)

    # aged-brass seam piping down the centre back
    seam_pts = [(0.0, cassock_back_y(z) + 0.002, z) for z in
                (1.150, 1.050, 0.930, 0.800, 0.660, 0.520, 0.380, 0.250, 0.140, 0.075)]
    tube("BackSeam", seam_pts, 0.0048, m["brass_dark"], sides=4)

    # narrow front fall from below the belt to the hem, with piping and frog studs
    centers = [(0.0, front_y(z, 0.0) - 0.004, z) for z in PLACKET_Z]
    ribbon("Placket", centers, PLACKET_W, 0.014, m["robe_dark"], normal=(0, -1, 0))
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = []
        for z in PLACKET_Z:
            w = _placket_width_at(z)
            pts.append((sgn * (w * 0.5 - 0.005), front_y(z, 0.0) - 0.019, z))
        tube("PlacketPiping" + side, pts, 0.0045, m["brass_dark"], sides=4)
    for i, z in enumerate((0.945, 0.800, 0.635, 0.470, 0.305)):
        y = front_y(z, 0.0) - 0.023
        torus("PlacketKnot%d" % i, 0.0115, 0.0036, m["brass"], loc=(0.0, y, z),
              rot=(math.radians(90), 0, 0), major_seg=10, minor_seg=3)
        ellipsoid("PlacketKnotBoss%d" % i, (0.0065, 0.0050, 0.0065), (0.0, y - 0.003, z),
                  m["brass_hi"], segs=6, rings=3)

    # small muted brass studs down the left side seam
    for i, z in enumerate((1.000, 0.930, 0.860, 0.790)):
        rx, ry, cx, cy, e, amp = _ring_at(z)
        ellipsoid("SideStud%d" % i, (0.0075, 0.0075, 0.0080), (rx * 1.012, cy, z),
                  m["brass"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Mantle / collar / thin braided belt, chain of office and lacuna seal
# ---------------------------------------------------------------------------


def build_mantle(m):
    wrap_sheet("Mantle", MANTLE_ROWS, MANTLE_A0, MANTLE_A1, 15, 0.026, m["mantle"],
               cx=0.0, bulge=1.0)
    # muted teal lining peeking below the charcoal hem
    wrap_sheet("MantleLining", [
        (1.310, 0.273, 0.169, -0.012),
        (1.288, 0.269, 0.167, -0.008),
    ], 33.0, 327.0, 15, 0.018, m["teal"], bulge=1.0)

    trim_pts = []
    for i in range(17):
        f = i / 16.0
        a = math.radians(MANTLE_A0 + 2.0 + (MANTLE_A1 - MANTLE_A0 - 4.0) * f)
        trim_pts.append((0.2735 * math.sin(a), -0.011 - 0.1685 * math.cos(a), 1.296))
    tube("MantleTrim", trim_pts, 0.0060, m["brass_dark"], sides=5)

    # teal + brass studs along the capelet hem
    for i, (a_deg, mat_key) in enumerate(((54.0, "teal"), (84.0, "brass_hi"), (120.0, "brass_hi"),
                                           (240.0, "brass_hi"), (276.0, "brass_hi"), (306.0, "teal"))):
        ar = math.radians(a_deg)
        p = (0.271 * math.sin(ar) * 1.014, -0.012 - 0.169 * math.cos(ar) * 1.014, 1.318)
        ellipsoid("MantleStud%d" % i, (0.0085, 0.0062, 0.0105), p, m[mat_key],
                  segs=6, rings=3)

    # lapel rosette brooches that anchor the chain of office
    for sgn, side in ((1, "L"), (-1, "R")):
        a_deg = 36.0 if sgn > 0 else 324.0
        b = _mantle_pt(a_deg, 1.447, out=0.002)
        nrm = Vector((math.sin(math.radians(a_deg)), -math.cos(math.radians(a_deg)), 0.0))
        limb("LapelBrooch" + side, tuple(b - nrm * 0.010), tuple(b + nrm * 0.018),
             0.027, 0.022, m["brass"], segs=12, smooth=False)
        torus_axes("LapelRim" + side, b + nrm * 0.020,
                   Vector((0.020, 0, 0)) + nrm.cross(Vector((0, 0, 1))) * 0.006,
                   Vector((0, 0, 0.020)), nrm, 1.0, 0.0048, m["brass_hi"],
                   major_seg=12, minor_seg=4)
        ellipsoid("LapelGem" + side, (0.0075, 0.0045, 0.0090), tuple(b + nrm * 0.024),
                  m["teal"], segs=8, rings=3)

    # chain of office: two brass swags from the lapel brooches to the lacuna seal
    for sgn, side in ((1, "L"), (-1, "R")):
        a_deg = 36.0 if sgn > 0 else 324.0
        b = _mantle_pt(a_deg, 1.447, out=0.020)
        pts = [(b.x, b.y - 0.004, b.z - 0.016),
               (sgn * 0.102, -0.208, 1.404),
               (sgn * 0.064, -0.236, 1.414),
               (sgn * 0.028, SEAL_C.y - 0.016, 1.422)]
        chain("ChestSwag" + side, pts, m["brass"], major=0.0110, minor=0.0032,
              spacing=0.0265, major_seg=5, minor_seg=3)

    # standing collar under the hood
    wrap_sheet("Collar", COLLAR_ROWS, COLLAR_A0, COLLAR_A1, 13, 0.018, m["robe_dark"], bulge=1.0)
    collar_pts = []
    for i in range(13):
        f = i / 12.0
        a = math.radians(COLLAR_A0 + (COLLAR_A1 - COLLAR_A0) * f)
        collar_pts.append((0.114 * math.sin(a), -0.148 - 0.100 * math.cos(a), 1.589))
    tube("CollarTrim", collar_pts, 0.0045, m["brass_dark"], sides=4)

    # rounded stooped upper back peeking behind the mantle
    ellipsoid("StoopHump", (0.140, 0.085, 0.105), (0.0, 0.078, 1.425), m["robe"],
              segs=16, rings=6)


def build_chain_seal(m):
    cx, cy, cz = SEAL_C
    # round brass seal disc with a raised rim
    limb("SealDisc", (cx, cy + 0.020, cz), (cx, cy - 0.014, cz), 0.044, 0.038,
         m["brass"], segs=18, smooth=False)
    torus("SealRim", 0.0365, 0.0066, m["brass_hi"], loc=(cx, cy - 0.016, cz),
          rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=4)
    # black lacuna field
    limb("SealField", (cx, cy - 0.013, cz), (cx, cy - 0.020, cz), 0.0258, 0.0248,
         m["robe_dark"], segs=14, smooth=False)
    torus("SealFieldRim", 0.0248, 0.0022, m["brass_dark"], loc=(cx, cy - 0.0215, cz),
          rot=(math.radians(90), 0, 0), major_seg=14, minor_seg=3)
    # the lacuna glyph: a brass bar with a deliberate gap and a cyan witness bead
    for sgn in (-1, 1):
        box("SealBar%d" % (1 if sgn > 0 else 0), (0.017, 0.004, 0.0052),
            (cx + sgn * 0.0150, cy - 0.0225, cz), m["brass_hi"])
    ellipsoid("SealWitnessBead", (0.0045, 0.0028, 0.0045), (cx, cy - 0.0235, cz),
              m["cyan"], segs=8, rings=3)
    for i, ang in enumerate((45.0, 135.0, 225.0, 315.0)):
        ar = math.radians(ang)
        ellipsoid("SealPin%d" % i, (0.0038, 0.0024, 0.0038),
                  (cx + 0.0295 * math.cos(ar), cy - 0.0220, cz + 0.0295 * math.sin(ar)),
                  m["brass"], segs=6, rings=3)
    # short drop chain with a tiny margin plaque under the seal
    chain("SealDropChain", [(cx, cy - 0.004, cz - 0.040), (cx, cy - 0.002, cz - 0.052)],
          m["brass"], major=0.0062, minor=0.0020, spacing=0.016, major_seg=5, minor_seg=3)
    box("SealDrop", (0.018, 0.006, 0.024), (cx, cy - 0.004, cz - 0.066), m["brass"],
        bevel=0.002, segments=1)
    box("SealDropSlot", (0.009, 0.003, 0.0040), (cx, cy - 0.008, cz - 0.066), m["ink"])


def build_belt(m):
    belt_rows = [
        (1.022, 0.184, 0.141, 0.0, 0.005, 0.90, 0.007),
        (1.046, 0.189, 0.146, 0.0, 0.004, 0.90, 0.007),
        (1.070, 0.183, 0.140, 0.0, 0.001, 0.90, 0.007),
    ]
    pleat_loft("Belt", belt_rows, m["leather"], segs=32, folds=8)
    ellipse_band("BeltEdgeTop", 0.186, 0.144, 0.0044, m["brass_dark"],
                 loc=(0.0, 0.001, 1.066), major_seg=24, minor_seg=4)
    ellipse_band("BeltEdgeLow", 0.186, 0.144, 0.0044, m["brass_dark"],
                 loc=(0.0, 0.004, 1.026), major_seg=24, minor_seg=4)

    # square brass lacuna buckle with a muted teal gem
    yb = 0.004 - 0.146 * 1.008
    box("BucklePlate", (0.074, 0.016, 0.050), (0.0, yb - 0.004, 1.046), m["brass"],
        bevel=0.006, segments=1)
    box("BuckleInset", (0.050, 0.006, 0.028), (0.0, yb - 0.013, 1.046), m["robe_dark"])
    ellipsoid("BuckleGem", (0.014, 0.006, 0.018), (0.0, yb - 0.016, 1.046),
              m["teal"], segs=10, rings=4)
    for i, (dx, dz) in enumerate(((0.030, 0.018), (0.030, -0.018), (-0.030, 0.018), (-0.030, -0.018))):
        ellipsoid("BuckleRivet%d" % i, (0.0042, 0.0032, 0.0042),
                  (dx, yb - 0.013, 1.046 + dz), m["brass_hi"], segs=6, rings=3)


# ---------------------------------------------------------------------------
# Belt kit: key ring, keys, ink flask, lacuna plaque (+X hip) and scroll case
# ---------------------------------------------------------------------------


def build_belt_kit(m):
    # ---- leather loop + brass key ring on the left (+X) hip ----
    tube("KeyLoop", [(0.168, front_y(1.040, 0.168, 0.008), 1.040),
                     (0.174, front_y(1.010, 0.174, 0.014), 1.012),
                     (0.178, -0.090, 0.996)], 0.0070, m["leather"], sides=6)
    torus("KeyRing", 0.026, 0.0045, m["brass_dark"], loc=(0.180, -0.094, 0.984),
          rot=(math.radians(90), 0, math.radians(-16)), major_seg=12, minor_seg=4)
    _key("KeyA", 0.168, -0.097, 0.960, -18.0, 0.086, m["brass"], bit=1)
    _key("KeyB", 0.180, -0.098, 0.959, 2.0, 0.077, m["brass_hi"], bit=1)
    _key("KeyC", 0.191, -0.096, 0.960, 18.0, 0.083, m["brass"], bit=-1)

    # ---- small ink flask on a cord from the key ring ----
    ix, iy, iz = 0.214, -0.056, 0.958
    tube("InkCord", [(0.192, -0.086, 0.980), (0.206, -0.072, 0.982),
                     (0.214, -0.060, 0.990)], 0.0038, m["leather"], sides=5)
    revolve("InkFlask", [(0.0, 0.0), (0.018, 0.0), (0.022, 0.008), (0.023, 0.036),
                         (0.016, 0.050), (0.011, 0.058), (0.011, 0.066), (0.0, 0.066)],
            m["ink_glass"], segs=12, loc=(ix, iy, iz - 0.030), smooth=True)
    limb("InkFlaskCollar", (ix, iy, iz + 0.034), (ix, iy, iz + 0.047), 0.0145, 0.0130,
         m["brass"], segs=10, smooth=False)
    torus("InkFlaskBand", 0.0225, 0.0030, m["brass_dark"], loc=(ix, iy, iz - 0.004),
          major_seg=12, minor_seg=3)
    ellipsoid("InkFlaskStopper", (0.0080, 0.0080, 0.0100), (ix, iy, iz + 0.052),
              m["brass_hi"], segs=8, rings=3)
    # ink level line visible through the glass
    ellipse_band("InkFlaskLevel", 0.0208, 0.0208, 0.0016, m["cyan_dim"],
                 loc=(ix, iy, iz + 0.002), major_seg=12, minor_seg=3)

    # ---- chancery lacuna plaque hanging at the front-left of the belt ----
    px, pz = 0.128, 0.905
    py = front_y(pz, px, 0.024)
    for k, lx in enumerate((0.104, 0.152)):
        pts = [(lx, front_y(1.036, lx, 0.008), 1.036),
               (lx, front_y(0.996, lx, 0.018), 0.996),
               (lx, py + 0.004, 0.950)]
        tube("PlaqueStrap%d" % k, pts, 0.0042, m["leather"], sides=5)
        torus("PlaqueRing%d" % k, 0.0075, 0.0022, m["brass_hi"],
              loc=(lx, py - 0.002, 0.947), rot=(math.radians(90), 0, 0),
              major_seg=8, minor_seg=3)
    box("PlaquePlate", (0.060, 0.010, 0.082), (px, py, pz), m["brass_dark"],
        bevel=0.004, segments=1)
    box("PlaqueField", (0.046, 0.004, 0.060), (px, py - 0.006, pz + 0.002), m["robe_dark"])
    # chiselled border bars around the blank field
    for k, (w, h, dz) in enumerate(((0.050, 0.004, 0.031), (0.050, 0.004, -0.027))):
        box("PlaqueBorderH%d" % k, (w, 0.004, h), (px, py - 0.007, pz + dz), m["brass"])
    for k, dx in enumerate((-0.026, 0.026)):
        box("PlaqueBorderV%d" % k, (0.004, 0.004, 0.058), (px + dx, py - 0.007, pz + 0.002),
            m["brass"])
    # the chiselled "lacuna" - one empty slot, one cyan witness hash
    box("PlaqueBlankSlot", (0.026, 0.003, 0.0060), (px - 0.006, py - 0.0095, pz + 0.015),
        m["brass_dark"])
    box("PlaqueHashA", (0.020, 0.003, 0.0050), (px - 0.002, py - 0.0095, pz - 0.002),
        m["cyan"])
    box("PlaqueHashB", (0.011, 0.003, 0.0050), (px + 0.008, py - 0.0095, pz - 0.012),
        m["cyan_dim"])
    for k, dx in enumerate((-0.010, 0.000, 0.010)):
        ellipsoid("PlaqueTick%d" % k, (0.0024, 0.0016, 0.0024),
                  (px + dx, py - 0.0095, pz - 0.024), m["brass_hi"], segs=6, rings=3)
    # two small brass tacks pinning the plaque corners
    for k, (dx, dz) in enumerate(((-0.024, 0.035), (0.024, 0.035))):
        ellipsoid("PlaqueTack%d" % k, (0.0040, 0.0030, 0.0040),
                  (px + dx, py - 0.007, pz + dz), m["brass_hi"], segs=6, rings=3)

    # ---- slim scroll case tucked at the far (-X) hip ----
    a = Vector((-0.206, 0.060, 0.992))
    b = Vector((-0.252, 0.036, 0.668))
    d = (b - a).normalized()
    limb("ScrollCase", tuple(a), tuple(b), 0.028, 0.026, m["leather"], segs=12)
    limb("ScrollCapTop", tuple(a - d * 0.016), tuple(a + d * 0.030), 0.031, 0.030,
         m["brass_dark"], segs=12, smooth=False)
    limb("ScrollCapBot", tuple(b - d * 0.030), tuple(b + d * 0.016), 0.030, 0.029,
         m["brass_dark"], segs=12, smooth=False)
    cuff("ScrollBand", a + (b - a) * 0.40, d, 0.0295, 0.0042, m["brass"], major_seg=12, minor_seg=4)
    cuff("ScrollBand2", a + (b - a) * 0.72, d, 0.0285, 0.0042, m["brass"], major_seg=12, minor_seg=4)
    ellipsoid("ScrollCapBead", (0.0085, 0.0085, 0.0085), tuple(a - d * 0.022),
              m["brass_hi"], segs=8, rings=3)
    tube("ScrollStrap", [(-0.160, front_y(1.036, 0.160, 0.004) * 0.30 - 0.045, 1.036),
                         (-0.196, 0.070, 1.000), (-0.210, 0.060, 0.976)],
         0.0062, m["leather"], sides=6)
    # an ink-marked paper tag tied to the scroll case
    leaf("ScrollTag", (-0.238, 0.030, 0.790), (-0.268, 0.010, 0.742), 0.030, 0.006,
         m["paper"], normal=(0, -1, 0.2))
    torus("ScrollTagTie", 0.011, 0.0024, m["brass"], loc=(-0.240, 0.036, 0.800),
          rot=(0, math.radians(90), 0), major_seg=8, minor_seg=3)


# ---------------------------------------------------------------------------
# Arms, sleeves, hands, ink stains, stylus
# ---------------------------------------------------------------------------


def build_arms(m):
    shL, elL, wrL, paL = ARM_L["shoulder"], ARM_L["elbow"], ARM_L["wrist"], ARM_L["palm"]
    _sleeve("L", shL, elL, wrL, m)

    # ---- left hand cradles the ledger from below ----
    limb("HandWristL", tuple(wrL), tuple(paL + Vector((0.004, 0.004, 0.004))), 0.026, 0.022,
         m["skin"], segs=8)
    ellipsoid("HandPalmL", (0.032, 0.035, 0.016), tuple(paL), m["skin"],
              segs=10, rings=4, rot=(math.radians(8), 0, math.radians(-18)))
    finger_u = (0.082, 0.097, 0.111, 0.124)
    finger_v = (-0.098, -0.100, -0.102, -0.106)
    for i, (u, v) in enumerate(zip(finger_u, finger_v)):
        tip = LW(pg(1, u, v, 0.0105))
        base = Vector((paL.x - 0.008 - 0.010 * i, paL.y - 0.002, paL.z + 0.012))
        elbow = base.lerp(tip, 0.46) + Vector((-0.004, -0.006, 0.003))
        limb("HandFingerLA%d" % i, tuple(base), tuple(elbow), 0.0090, 0.0080, m["skin"], segs=7)
        limb("HandFingerLB%d" % i, tuple(elbow), tuple(tip), 0.0080, 0.0066, m["skin_ink"], segs=7)
        # ink-stained fingertip resting on the page
        ellipsoid("HandFingerInkL%d" % i, (0.0064, 0.0052, 0.0080),
                  tuple(tip + Vector((0.002, 0.000, 0.003))), m["skin_ink"], segs=8, rings=3)
    leaf("HandThumbL", tuple(paL + Vector((0.030, 0.008, 0.014))),
         tuple(LW(pg(1, 0.134, -0.082, 0.004))), 0.018, 0.015, m["skin"],
         normal=(0.3, -1, 0.25))
    ellipsoid("HandThumbInkL", (0.0056, 0.0046, 0.0070),
              tuple(LW(pg(1, 0.134, -0.082, 0.008))), m["skin_ink"], segs=8, rings=3)

    # ---- left sleeve drape (pointed scholar's sleeve) ----
    drape = [(0.303, -0.298, 1.080), (0.307, -0.286, 1.020), (0.312, -0.272, 0.960),
             (0.316, -0.262, 0.910)]
    ribbon("SleeveDrapeL", drape, [0.048, 0.068, 0.072, 0.050], 0.022, m["robe_dark"],
           normal=(0, -1, 0))
    leaf("SleeveDrapeEndL", drape[-1], (0.319, -0.254, 0.862), 0.046, 0.020,
         m["robe_dark"], normal=(0, -1, 0.3))
    ellipsoid("SleeveDrapeBeadL", (0.0055, 0.0055, 0.0062), (0.318, -0.256, 0.870),
              m["brass"], segs=6, rings=3)

    # ---- right arm reaches across to the stylus ----
    shR, elR, wrR, paR = ARM_R["shoulder"], ARM_R["elbow"], ARM_R["wrist"], ARM_R["palm"]
    _sleeve("R", shR, elR, wrR, m)
    limb("HandWristR", tuple(wrR), tuple(paR + Vector((0.004, -0.002, -0.004))), 0.026, 0.022,
         m["skin"], segs=8)
    ellipsoid("HandPalmR", (0.026, 0.028, 0.031), tuple(paR), m["skin"],
              segs=10, rings=4, rot=(0, math.radians(-14), 0))

    sd = STYLUS_DIR
    for i, t in enumerate((0.245, 0.290, 0.335, 0.380)):
        c = STYLUS_TIP + (STYLUS_BUTT - STYLUS_TIP) * t
        fmat = m["skin_ink"] if i == 2 else m["skin"]
        cuff("HandFingerR%d" % i, tuple(c), tuple(sd), 0.0128, 0.0064, fmat,
             major_seg=9, minor_seg=4)
        ellipsoid("HandFingerInkR%d" % i, (0.0058, 0.0050, 0.0062),
                  tuple(c + Vector((-0.002, -0.0125, 0.001))), m["skin_ink"],
                  segs=7, rings=3)
    leaf("HandThumbR", tuple(paR + Vector((-0.006, -0.008, 0.020))),
         tuple(STYLUS_TIP + (STYLUS_BUTT - STYLUS_TIP) * 0.225 + Vector((0.014, -0.004, 0.002))),
         0.018, 0.015, m["skin"], normal=(-0.3, -1, 0.2))
    ellipsoid("HandThumbInkR", (0.0062, 0.0052, 0.0068),
              tuple(STYLUS_TIP + (STYLUS_BUTT - STYLUS_TIP) * 0.225 + Vector((0.012, -0.010, 0.002))),
              m["skin_ink"], segs=7, rings=3)

    # right sleeve drape hangs beside the book's far edge
    drapeR = [(-0.098, -0.300, 1.334), (-0.092, -0.288, 1.272), (-0.084, -0.276, 1.208),
              (-0.080, -0.266, 1.150)]
    ribbon("SleeveDrapeR", drapeR, [0.046, 0.066, 0.070, 0.048], 0.022, m["robe_dark"],
           normal=(0, -1, 0))
    leaf("SleeveDrapeEndR", drapeR[-1], (-0.077, -0.258, 1.102), 0.044, 0.020,
         m["robe_dark"], normal=(0, -1, 0.3))
    ellipsoid("SleeveDrapeBeadR", (0.0055, 0.0055, 0.0062), (-0.078, -0.260, 1.110),
              m["brass"], segs=6, rings=3)

    # ---- ink smudges on the writing cuff and sleeve hem ----
    cuff_pt = wrR - (wrR - elR).normalized() * 0.012
    ellipsoid("InkCuffSmudge", (0.018, 0.009, 0.013), (cuff_pt.x - 0.020, cuff_pt.y - 0.046,
              cuff_pt.z + 0.012), m["skin_ink"], segs=8, rings=3)
    ellipsoid("InkCuffSmudge2", (0.010, 0.006, 0.008), (cuff_pt.x - 0.042, cuff_pt.y - 0.040,
              cuff_pt.z + 0.020), m["skin_ink"], segs=7, rings=3)
    ellipsoid("InkDrapeSmudge", (0.008, 0.006, 0.014), (-0.086, -0.276, 1.240),
              m["skin_ink"], segs=7, rings=3)

    # ---- the stylus: brass ferrule, inked nib, dark shaft, leather grip ----
    T, B = STYLUS_TIP, STYLUS_BUTT
    limb("StylusShaft", tuple(T + sd * 0.030), tuple(B - sd * 0.008), 0.0052, 0.0072,
         m["ink"], segs=8)
    limb("StylusGrip", tuple(T + sd * 0.064), tuple(T + sd * 0.122), 0.0080, 0.0078,
         m["leather"], segs=10)
    for i, off in enumerate((0.062, 0.124)):
        cuff("StylusGripRing%d" % i, tuple(T + sd * off), tuple(sd), 0.0082, 0.0022,
             m["brass_dark"], major_seg=10, minor_seg=3)
    limb("StylusFerrule", tuple(T + sd * 0.020), tuple(T + sd * 0.046), 0.0062, 0.0074,
         m["brass_hi"], segs=10)
    cuff("StylusFerruleRing", tuple(T + sd * 0.044), tuple(sd), 0.0074, 0.0022,
         m["brass"], major_seg=10, minor_seg=3)
    leaf("StylusNib", tuple(T), tuple(T + sd * 0.040), 0.0125, 0.0115, m["brass_hi"],
         normal=(0, -1, 0.3))
    ellipsoid("StylusInkTip", (0.0036, 0.0036, 0.0042), tuple(T + sd * 0.0025),
              m["cyan"], segs=8, rings=3)
    ellipsoid("StylusButt", (0.0095, 0.0095, 0.0125), tuple(B), m["brass"], segs=10, rings=4)
    cuff("StylusButtBand", tuple(B - sd * 0.020), tuple(sd), 0.0078, 0.0026,
         m["brass_hi"], major_seg=10, minor_seg=3)


# ---------------------------------------------------------------------------
# Open ledger: parchment leaves, covers, spine, ink + cyan witness hash, seals
# ---------------------------------------------------------------------------


def _ink_line(label, sgn, u0, u1, v, mat, *, out=0.0018, h=0.0046, t=0.0026, tilt=0.0):
    p = pg(sgn, (u0 + u1) * 0.5, v, out)
    return box(label, (u1 - u0, t, h), tuple(p), mat,
               rot=(0, 0, -sgn * PAGE_DIHEDRAL + math.radians(tilt)))


def build_ledger(m):
    start = len(_ACTIVE.objects)
    a = PAGE_DIHEDRAL

    # ---- page leaves + slightly bigger page blocks, closed thick sheets ----
    us = [PAGE_U0, 0.036, 0.070, 0.101, PAGE_U1]
    vs = [-PAGE_V, -0.046, 0.046, PAGE_V]
    for sgn, side in ((1, "L"), (-1, "R")):
        outer = [[tuple(pg(sgn, u, v, 0.0)) for u in us] for v in vs]
        inner = [[tuple(pg(sgn, u, v, -0.0045)) for u in us] for v in vs]
        sheet("PageLeaf" + side, outer, inner, m["paper"], smooth=True)
        outer2 = [[tuple(pg(sgn, u, v, -0.0050)) for u in us] for v in vs]
        inner2 = [[tuple(pg(sgn, u, v, -0.0200)) for u in us] for v in vs]
        sheet("PageBlock" + side, outer2, inner2, m["paper_edge"], smooth=True)

    # ---- dark leather covers behind the pages ----
    cu = [0.0, 0.066, 0.128, 0.144]
    cv = [-0.152, -0.076, 0.0, 0.076, 0.152]
    for sgn, side in ((1, "L"), (-1, "R")):
        outer = [[tuple(pg(sgn, u, v, -0.022)) for u in cu] for v in cv]
        inner = [[tuple(pg(sgn, u, v, -0.036)) for u in cu] for v in cv]
        sheet("Cover" + side, outer, inner, m["leather_dark"], smooth=True)
        # brass corner protectors on the two outer cover corners
        for j, v in enumerate((0.140, -0.140)):
            p = pg(sgn, 0.136, v, -0.021)
            box("CoverCorner%s%d" % (side, j), (0.030, 0.010, 0.026), tuple(p),
                m["brass"], rot=(0, 0, -sgn * a), bevel=0.003, segments=1)

    # ---- spine roll + raised brass bands ----
    limb("SpineRoll", (0.0, 0.006, -0.150), (0.0, 0.006, 0.150), 0.020, 0.020,
         m["leather_dark"], segs=10)
    for i, z in enumerate((-0.095, 0.0, 0.095)):
        torus("SpineBand%d" % i, 0.0210, 0.0052, m["brass"],
              loc=(0.0, 0.006, z), major_seg=12, minor_seg=3)
    ellipsoid("SpineCap", (0.012, 0.012, 0.010), (0.0, 0.006, 0.158),
              m["brass_dark"], segs=8, rings=3)

    # ==================================================================
    # Right-hand page (sgn -1, viewer's left): the roll of names & lacunae
    # ==================================================================
    _ink_line("PageRHeader", -1, 0.024, 0.104, 0.108, m["ink"], h=0.0070, t=0.0030)
    _ink_line("PageRRule", -1, 0.020, 0.116, 0.095, m["ink"], h=0.0024, t=0.0022)
    row_v = (0.070, 0.050, 0.030, 0.010, -0.010, -0.050, -0.070)
    row_u1 = (0.110, 0.086, 0.116, 0.098, 0.112, 0.074, 0.090)
    for i, (v, u1) in enumerate(zip(row_v, row_u1)):
        _ink_line("PageRRow%d" % i, -1, 0.026, u1, v, m["ink"], h=0.0048)
        _ink_line("PageRTick%d" % i, -1, 0.012, 0.019, v, m["ink"], h=0.0062, t=0.0026)
    # struck-through entry + a solid redaction bar ("lacuna")
    _ink_line("PageRStrike", -1, 0.018, 0.116, 0.010, m["ink"], out=0.0038,
              h=0.0052, t=0.0028, tilt=2.4)
    _ink_line("PageRRedact", -1, 0.018, 0.120, -0.030, m["ink"], out=0.0018,
              h=0.0110, t=0.0036)
    # small ink stamp ring low on the page
    _s = pg(-1, 0.088, -0.084, 0.0026)
    torus("PageRStamp", 0.0135, 0.0020, m["ink"], loc=tuple(_s),
          rot=(math.radians(90), 0, -a), major_seg=12, minor_seg=3)
    ellipsoid("PageRStampDot", (0.0036, 0.0022, 0.0036), tuple(pg(-1, 0.088, -0.084, 0.0042)),
              m["ink"], segs=6, rings=3)
    # wax seal at the foot of the right page, with a brass ring
    _w = pg(-1, 0.100, -0.112, 0.004)
    ellipsoid("PageWaxSeal", (0.0165, 0.0055, 0.0165), tuple(_w), m["wax"], segs=12, rings=4)
    torus("PageWaxRing", 0.0120, 0.0022, m["brass_dark"], loc=tuple(pg(-1, 0.100, -0.112, 0.0086)),
          rot=(math.radians(90), 0, -a), major_seg=12, minor_seg=3)
    ellipsoid("PageWaxBead", (0.0036, 0.0024, 0.0040), tuple(pg(-1, 0.100, -0.112, 0.0108)),
              m["brass_hi"], segs=6, rings=3)

    # ==================================================================
    # Left-hand page (sgn +1, viewer's right): the cyan WITNESS HASH
    # ==================================================================
    _ink_line("PageLTitleA", 1, 0.026, 0.070, 0.114, m["ink"], h=0.0072, t=0.0030)
    _ink_line("PageLTitleB", 1, 0.078, 0.108, 0.114, m["ink"], h=0.0072, t=0.0030)
    _ink_line("PageLRule", 1, 0.022, 0.120, 0.101, m["cyan_dim"], out=0.0022,
              h=0.0020, t=0.0020)

    # lacuna ring sigil (upper-right of the page), with inner ring + witness dot
    _sig = pg(1, 0.094, 0.073, 0.0028)
    torus("HashRing", 0.0180, 0.0024, m["cyan"], loc=tuple(_sig),
          rot=(math.radians(90), 0, -a), major_seg=16, minor_seg=4)
    _sig2 = pg(1, 0.094, 0.073, 0.0036)
    torus("HashRingInner", 0.0082, 0.0019, m["cyan_dim"], loc=tuple(_sig2),
          rot=(math.radians(90), 0, -a), major_seg=12, minor_seg=3)
    ellipsoid("HashRingDot", (0.0038, 0.0020, 0.0038), tuple(pg(1, 0.094, 0.073, 0.0046)),
              m["cyan"], segs=8, rings=3)
    # four small hash ticks at the ring's cardinal points
    for i, (du, dv) in enumerate(((0.0, 0.026), (0.026, 0.0), (0.0, -0.026), (-0.026, 0.0))):
        _ink_line("HashRingTick%d" % i, 1, 0.094 + du - 0.004, 0.094 + du + 0.004,
                  0.073 + dv, m["cyan"], out=0.0028, h=0.0034, t=0.0024)

    # the witness hash: six rows of cyan digest bars with deliberate gaps
    hash_rows = (
        (0.042, ((0.022, 0.040), (0.046, 0.069), (0.076, 0.086), (0.092, 0.116))),
        (0.029, ((0.022, 0.032), (0.038, 0.058), (0.064, 0.080), (0.086, 0.098), (0.104, 0.118))),
        (0.016, ((0.022, 0.050), (0.056, 0.066), (0.072, 0.094), (0.100, 0.110))),
        (0.003, ((0.022, 0.036), (0.042, 0.062), (0.068, 0.078), (0.084, 0.106), (0.112, 0.118))),
        (-0.010, ((0.022, 0.044), (0.050, 0.072), (0.078, 0.090), (0.096, 0.116))),
        (-0.023, ((0.022, 0.030), (0.036, 0.054), (0.060, 0.084), (0.090, 0.102), (0.108, 0.118))),
    )
    for ri, (v, spans) in enumerate(hash_rows):
        for si, (u0, u1) in enumerate(spans):
            mat = m["cyan"] if (ri + si) % 3 else m["cyan_dim"]
            _ink_line("HashBar%d_%d" % (ri, si), 1, u0, u1, v, mat, out=0.0024,
                      h=0.0074, t=0.0030)
    # bottom hash ticks: a short three-dot "signature"
    for i, u in enumerate((0.028, 0.040, 0.052)):
        ellipsoid("HashDot%d" % i, (0.0032, 0.0018, 0.0032),
                  tuple(pg(1, u, -0.038, 0.0038)), m["cyan"], segs=8, rings=3)
    _ink_line("HashFootnote", 1, 0.062, 0.108, -0.038, m["cyan_dim"], out=0.0022,
              h=0.0040, t=0.0022)

    # lower margin of the left page: a few written lines + a blacked-out lacuna
    _ink_line("PageLLine0", 1, 0.026, 0.112, -0.062, m["ink"], h=0.0046)
    _ink_line("PageLLine1", 1, 0.026, 0.094, -0.076, m["ink"], h=0.0046)
    _ink_line("PageLLine2", 1, 0.026, 0.104, -0.090, m["ink"], h=0.0046)
    _ink_line("PageLMarginMark", 1, 0.014, 0.020, -0.076, m["ink"], h=0.0080, t=0.0026)
    _ink_line("PageLRedact", 1, 0.020, 0.118, -0.106, m["ink"], out=0.0018,
              h=0.0105, t=0.0036)

    # brass page clip on the top edge of the witness-hash page
    box("PageClip", (0.040, 0.012, 0.012), tuple(pg(1, 0.104, 0.140, 0.0045)), m["brass"],
        rot=(0, 0, -a), bevel=0.003, segments=1)
    ellipsoid("PageClipBead", (0.0050, 0.0045, 0.0050), tuple(pg(1, 0.104, 0.140, 0.0115)),
              m["brass_hi"], segs=6, rings=3)

    # teal ribbon bookmark hanging from the foot of the spine, brass sigil bead
    ribbon("Bookmark", [(0.010, -0.018, -0.146), (0.020, -0.022, -0.190),
                        (0.032, -0.018, -0.236), (0.042, -0.010, -0.276)],
           [0.022, 0.022, 0.022, 0.020], 0.004, m["teal"], normal=(0, -1, 0))
    leaf("BookmarkTip", (0.042, -0.010, -0.272), (0.048, -0.008, -0.316),
         0.022, 0.008, m["teal_dark"], normal=(0, -1, 0))
    ellipsoid("BookmarkBead", (0.0075, 0.0055, 0.0080), (0.044, -0.012, -0.298),
              m["brass"], segs=8, rings=3)
    ellipsoid("BookmarkBeadInk", (0.0030, 0.0026, 0.0034), (0.044, -0.0185, -0.298),
              m["cyan"], segs=6, rings=3)

    _xform_from(start, LEDGER_M)


# ---------------------------------------------------------------------------
# Head: thin, pale, downcast face under the deep hood
# ---------------------------------------------------------------------------


def build_head(m):
    start = len(_ACTIVE.objects)
    # (all coordinates below are head-local: head centre = origin, face = -Y)

    # ---- gaunt skull volumes ----
    ellipsoid("Cranium", (0.072, 0.084, 0.088), (0.0, 0.012, 0.024), m["skin"],
              segs=16, rings=7)
    ellipsoid("FaceMass", (0.056, 0.056, 0.060), (0.0, -0.028, 0.004), m["skin"],
              segs=14, rings=6)
    ellipsoid("Jaw", (0.046, 0.050, 0.048), (0.0, -0.022, -0.052), m["skin"],
              segs=12, rings=5)
    ellipsoid("Chin", (0.021, 0.024, 0.020), (0.0, -0.050, -0.090), m["skin"],
              segs=10, rings=4)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("CheekHollow" + side, (0.011, 0.006, 0.018),
                  (sgn * 0.038, -0.053, -0.026), m["skin_shadow"], segs=8, rings=3)
        leaf("CheekBone" + side, (sgn * 0.050, -0.046, 0.002),
             (sgn * 0.028, -0.066, -0.006), 0.016, 0.014, m["skin"],
             normal=(sgn * 0.5, -1, 0.2))
        ellipsoid("Ear" + side, (0.010, 0.019, 0.028), (sgn * 0.069, 0.004, 0.008),
                  m["skin"], segs=8, rings=4)
        ellipsoid("EarInset" + side, (0.0045, 0.009, 0.015), (sgn * 0.073, 0.000, 0.008),
                  m["skin_shadow"], segs=6, rings=3)

    # ---- brow, lowered lids, downcast lash slits (no eye contact) ----
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("Brow" + side, (sgn * 0.010, -0.080, 0.032), (sgn * 0.052, -0.064, 0.036),
             0.018, 0.020, m["skin"], normal=(0, -1, 0.25))
        leaf("Eyebrow" + side, (sgn * 0.012, -0.087, 0.043), (sgn * 0.050, -0.072, 0.044),
             0.010, 0.010, m["hair"], normal=(0, -1, 0.2))
        ellipsoid("EyeSocket" + side, (0.017, 0.009, 0.012), (sgn * 0.031, -0.071, 0.008),
                  m["skin_shadow"], segs=8, rings=3)
        # heavy upper lid dropping towards the outer corner
        leaf("UpperLid" + side, (sgn * 0.015, -0.082, 0.016), (sgn * 0.048, -0.072, 0.008),
             0.015, 0.012, m["skin"], normal=(0, -1, 0.25))
        # thin dark lash slit beneath it, slanting down and out
        leaf("LashSlit" + side, (sgn * 0.017, -0.086, 0.008), (sgn * 0.047, -0.076, 0.002),
             0.0048, 0.007, m["ink"], normal=(0, -1, 0.15))
        leaf("EyeBag" + side, (sgn * 0.018, -0.079, -0.004), (sgn * 0.048, -0.070, -0.002),
             0.0055, 0.007, m["skin_shadow"], normal=(0, -1, 0.1))

    # ---- narrow straight nose, nasolabial folds, thin closed mouth ----
    leaf("NoseBridge", (0.0, -0.078, 0.030), (0.0, -0.098, -0.002), 0.014, 0.018,
         m["skin"], normal=(0, -1, 0.1))
    leaf("NoseTip", (0.0, -0.094, -0.002), (0.0, -0.118, -0.026), 0.020, 0.024,
         m["skin"], normal=(0, -1, 0.1))
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("NoseWing" + side, (0.0075, 0.010, 0.0075), (sgn * 0.009, -0.105, -0.026),
                  m["skin"], segs=8, rings=3)
        ellipsoid("Nostril" + side, (0.0040, 0.0046, 0.0032), (sgn * 0.0065, -0.113, -0.031),
                  m["skin_shadow"], segs=6, rings=3)
        leaf("Nasolabial" + side, (sgn * 0.017, -0.095, -0.030),
             (sgn * 0.026, -0.082, -0.046), 0.0030, 0.005, m["skin_shadow"],
             normal=(sgn * 0.4, -1, 0))
    leaf("MouthLine", (-0.020, -0.077, -0.052), (0.020, -0.077, -0.052), 0.0046, 0.008,
         m["skin_shadow"], normal=(0, -1, 0))
    leaf("UpperLip", (-0.014, -0.081, -0.046), (0.014, -0.081, -0.046), 0.0048, 0.007,
         m["skin"], normal=(0, -1, 0))
    ellipsoid("LowerLip", (0.013, 0.0055, 0.0046), (0.0, -0.076, -0.059), m["skin"],
              segs=8, rings=3)
    leaf("ChinCrease", (-0.016, -0.070, -0.074), (0.016, -0.070, -0.074), 0.0040, 0.006,
         m["skin_shadow"], normal=(0, -1, 0))
    # ---- ink smudges on the cheek and temple ----
    ellipsoid("CheekInkSmudge", (0.010, 0.0038, 0.015), (0.039, -0.060, -0.012),
              m["skin_ink"], segs=8, rings=3)
    ellipsoid("CheekInkSmudge2", (0.0055, 0.0030, 0.0075), (0.046, -0.050, 0.006),
              m["skin_ink"], segs=8, rings=3)
    ellipsoid("TempleInkSmudge", (0.0045, 0.0028, 0.0100), (0.053, -0.044, 0.032),
              m["skin_ink"], segs=8, rings=3)

    # ---- lank dark hair escaping the hood at the temples ----
    for nm, b, tp, w, th in (
        ("L", (0.056, -0.044, 0.058), (0.066, -0.056, -0.026), 0.020, 0.013),
        ("R", (-0.056, -0.044, 0.058), (-0.064, -0.058, -0.018), 0.018, 0.013),
        ("L2", (0.048, -0.054, 0.070), (0.062, -0.068, 0.006), 0.013, 0.011),
        ("R2", (-0.048, -0.054, 0.070), (-0.060, -0.068, 0.012), 0.012, 0.011),
    ):
        leaf("HairLock" + nm, b, tp, w, th, m["hair"], normal=(0, -1, 0.1))

    # place the head: nod deeply, turn and tilt slightly toward the ledger
    m_head = (Matrix.Translation(HEAD_CENTER)
              @ Matrix.Rotation(HEAD_YAW, 4, "Z")
              @ Matrix.Rotation(HEAD_ROLL, 4, "Y")
              @ Matrix.Rotation(HEAD_NOD, 4, "X"))
    _xform_from(start, m_head)

    # ---- thin neck leaning forward out of the collar ----
    limb("Neck", (0.006, -0.098, 1.455), (0.012, -0.195, 1.545), 0.050, 0.043,
         m["skin"], segs=10)
    limb("NeckBase", (0.004, -0.085, 1.425), (0.008, -0.135, 1.485), 0.056, 0.050,
         m["skin_shadow"], segs=10)


# ---------------------------------------------------------------------------
# Deep hood, rolled rim, muted brass trim, drooping peak, neck cowl
# ---------------------------------------------------------------------------


def build_hood(m):
    # open-front hood wrapping the sides and back of the head
    wrap_sheet("HoodBack", HOOD_ROWS, HOOD_A0, HOOD_A1, 13, 0.024, m["robe"],
               cx=HOOD_CX, bulge=1.0)
    # dark teal lining just inside the opening
    wrap_sheet("HoodLining", [
        (1.478, 0.180, 0.166, -0.099),
        (1.540, 0.180, 0.170, -0.111),
        (1.612, 0.168, 0.174, -0.121),
        (1.676, 0.154, 0.168, -0.121),
        (1.726, 0.138, 0.158, -0.113),
    ], 54.0, 306.0, 11, 0.008, m["teal_dark"], cx=HOOD_CX, bulge=1.0)

    # closed crown that forms the deep brow / crown of the hood
    loft("HoodCrown", [
        (1.700, 0.176, 0.194, 0.012, -0.131, 0.96),
        (1.740, 0.166, 0.186, 0.012, -0.139, 0.96),
        (1.775, 0.140, 0.172, 0.012, -0.145, 0.97),
        (1.800, 0.106, 0.150, 0.012, -0.145, 0.98),
        (1.816, 0.070, 0.120, 0.012, -0.135, 0.99),
        (1.827, 0.035, 0.075, 0.012, -0.120, 1.0),
        (1.833, 0.000, 0.000, 0.012, -0.100, 1.0),
    ], m["robe"], segs=20, e=0.96)

    # rolled charcoal hood rim around the face opening + muted brass piping
    ex, ey = HOOD_RIM_EX, HOOD_RIM_EY
    ez = ex.cross(ey).normalized()
    torus_axes("HoodRim", HOOD_RIM_CENTER, ex, ey, ez, 1.0, 0.0175, m["robe"],
               major_seg=24, minor_seg=5)
    torus_axes("HoodRimPipe", HOOD_RIM_CENTER + ez * 0.012, ex * 0.970, ey * 0.970,
               ez, 1.0, 0.0048, m["brass"], major_seg=20, minor_seg=4)
    torus_axes("HoodRimPipeOuter", HOOD_RIM_CENTER - ez * 0.013, ex * 1.045, ey * 1.045,
               ez, 1.0, 0.0036, m["brass_dark"], major_seg=20, minor_seg=3)

    # brass strips following the two front edges of the hood wrap
    for sgn, side in ((1, "L"), (-1, "R")):
        a_deg = HOOD_A0 if sgn > 0 else HOOD_A1
        ar = math.radians(a_deg)
        pts = []
        for z, rx, ry, cy in HOOD_ROWS:
            pts.append((HOOD_CX + rx * math.sin(ar) * 1.012,
                        cy - ry * math.cos(ar) * 1.012, z))
        tube("HoodEdgeTrim" + side, pts, 0.0046, m["brass"], sides=4)

    # drooping pointed peak sweeping out over the character's left shoulder:
    # reads as a talon / quill-like hood tail in the hero 3/4 view
    leaf("HoodPeak", (0.040, 0.030, 1.775), (0.200, 0.150, 1.590), 0.085, 0.046,
         m["robe"], normal=(0.58, -0.81, 0.02), widest=0.40)
    leaf("HoodPeakTrim", (0.136, 0.102, 1.664), (0.192, 0.144, 1.599), 0.030, 0.028,
         m["teal_dark"], normal=(0.58, -0.81, 0.02))
    cuff("HoodPeakBand", (0.165, 0.124, 1.631), (0.60, 0.41, -0.69), 0.021, 0.0045,
         m["brass"], major_seg=10, minor_seg=3)
    ellipsoid("HoodPeakBead", (0.010, 0.010, 0.012), (0.207, 0.155, 1.582),
              m["brass_hi"], segs=8, rings=3)
    # a tiny hanging brass seal-weight at the peak tip
    ellipsoid("HoodPeakDrop", (0.0065, 0.0065, 0.010), (0.214, 0.162, 1.560),
              m["brass"], segs=8, rings=3)

    # dark neck cowl filling the space between collar and head inside the hood
    loft("NeckCowl", [
        (1.450, 0.100, 0.070, 0.010, -0.085, 0.94),
        (1.520, 0.108, 0.078, 0.010, -0.110, 0.94),
        (1.585, 0.096, 0.074, 0.010, -0.130, 0.95),
        (1.630, 0.066, 0.056, 0.010, -0.140, 0.96),
        (1.660, 0.000, 0.000, 0.010, -0.140, 1.0),
    ], m["robe_dark"], segs=16, e=0.94)


# ---------------------------------------------------------------------------
# Assemble the character
# ---------------------------------------------------------------------------


def build_scribe():
    global _ACTIVE
    m = make_materials_scribe()
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("SCR", col, m)

    build_boots(m)
    build_cassock(m)
    build_mantle(m)
    build_chain_seal(m)
    build_belt(m)
    build_belt_kit(m)
    build_ledger(m)
    build_arms(m)
    build_head(m)
    build_hood(m)

    bpy.context.view_layer.update()
    return _ACTIVE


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
    col = new_collection("COL_CH_SCR_STUDIO")
    _ACTIVE = Ctx("SCRSTUDIO", col, {})
    floor_mat = _new_material("MAT-CH-SCR-STUDIO-Cyc", (0.007, 0.009, 0.013), 0.12, 0.44)
    cyc = build_cyclorama("Cyc", floor_mat)
    cyc.hide_render = False

    world = bpy.data.worlds.new("CH-SCR-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.006, 0.009, 0.013, 1.0)
        bg.inputs["Strength"].default_value = 0.32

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
    lights["key"] = area("STUDIO-SCR-Key", (-2.5, -3.0, 3.2), 275.0, (1.0, 0.87, 0.74), 2.2)
    lights["fill"] = area("STUDIO-SCR-Fill", (2.9, -2.6, 1.8), 40.0, (0.56, 0.70, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-SCR-RimWarm", (2.0, 2.0, 2.9), 470.0, (1.0, 0.70, 0.42), 1.6)
    lights["rim_cool"] = area("STUDIO-SCR-RimCool", (-2.1, 2.0, 2.5), 470.0, (0.32, 0.58, 1.0), 1.6)
    lights["top"] = area("STUDIO-SCR-Top", (0.3, 0.4, 4.4), 74.0, (1.0, 0.90, 0.78), 1.4)
    lights["back"] = area("STUDIO-SCR-Back", (0.0, 2.4, 4.0), 24.0, (0.55, 0.62, 0.85), 2.4)
    # book & face accents: a soft cool kicker on the ledger/hands and a cyan book bounce
    lights["book"] = area("STUDIO-SCR-BookKey", (0.95, -1.45, 1.85), 32.0, (0.92, 0.95, 1.0), 1.4)
    lights["booklow"] = area("STUDIO-SCR-BookBounce", (0.35, -1.10, 0.72), 10.0, (0.42, 0.72, 0.85), 1.6)

    cam_data = bpy.data.cameras.new("STUDIO-SCR-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-SCR-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    studio = {"col": col, "ctx": _ACTIVE, "lights": lights, "cam": cam, "cyc": cyc}
    _ACTIVE = prev
    return studio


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


def position_lights(studio, height, target_z):
    k = height / 2.15
    pos = {
        "key": (-2.6, -3.2, 1.60 + 1.80 * k),
        "fill": (2.9, -2.6, 0.85 + 0.95 * k),
        "rim_warm": (2.3, 2.4, 1.45 + 1.65 * k),
        "rim_cool": (-2.4, 2.2, 1.20 + 1.45 * k),
        "top": (0.3, 0.4, 2.15 + 1.55 * k),
        "back": (0.0, 2.4, 2.0 + 1.5 * k),
        "book": (0.95, -1.45, 1.85),
        "booklow": (0.35, -1.10, 0.72),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        if key in ("book", "booklow"):
            look_at(obj, (0.06, -0.33, 1.20))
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
# Manifest assembly + main
# ---------------------------------------------------------------------------


def _group_top(objects, prefixes):
    sel = [o for o in objects if o.name.replace("GEO-CH-SCR-", "").startswith(prefixes)]
    if not sel:
        return None
    return round(max(pt.z for pt in world_points(sel)), 4)


def main():
    started = time.time()
    scene = reset_scene()
    print("SCRIBE_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_scribe()
    bpy.context.view_layer.update()

    # Deterministic height gate: keep the natural build if it already sits in
    # the briefed 1.72-1.82 m band, otherwise scale uniformly about the ground.
    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (1.72 <= raw_height <= 1.81):
        k = NORM_HEIGHT / raw_height
        for obj in ctx.objects:
            obj.matrix_basis = Matrix.Scale(k, 4) @ obj.matrix_basis
        bpy.context.view_layer.update()
        print("HEIGHT_NORMALIZED", "raw=%.4f" % raw_height, "k=%.6f" % k)
    else:
        print("HEIGHT_IN_BAND", "raw=%.4f" % raw_height)

    verts, tris = mesh_stats(ctx.objects)
    lo, hi = object_bounds(ctx.objects)
    height = hi[2] - lo[2]
    print("MODEL_STATS", json.dumps({
        "asset": ASSET,
        "objects": len(ctx.objects),
        "verts": verts,
        "tris": tris,
        "materials": sorted({m.name for o in ctx.objects for m in o.data.materials}),
        "min": lo,
        "max": hi,
        "size": [round(hi[i] - lo[i], 4) for i in range(3)],
        "height": round(height, 4),
    }))
    if abs(lo[2]) > 1e-4:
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
    dropped = strip_png_text_chunks(preview_path)
    print("PNG_TEXT_METADATA_DROPPED", dropped)
    p_sha, p_bytes = sha256_file(preview_path)
    print("RENDERED", str(preview_path), p_bytes)

    # ---- save editable source scene (character + studio rig) ----
    blend_path = ROOT / BLEND_REL
    try:
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        print("BLEND_SAVED", str(blend_path), blend_path.stat().st_size)
    except Exception as exc:  # pragma: no cover
        print("BLEND_SAVE_FAILED", type(exc).__name__, str(exc)[:300])
        raise
    b_sha, b_bytes = sha256_file(blend_path)

    # ---- manifest ----
    mat_names = sorted({m.name for o in ctx.objects for m in o.data.materials})
    src_entries = []
    for rel in SOURCE_ARTS:
        ssha, sbytes = sha256_file(ROOT / rel)
        src_entries.append({"path": rel, "bytes": sbytes, "sha256": ssha})

    top_objs = sorted(
        ((max((o.matrix_world @ v.co).z for v in o.data.vertices), o.name) for o in ctx.objects),
        reverse=True)[:10]
    print("TOP_OBJECTS", [(round(z, 4), n) for z, n in top_objs])

    hood_top = _group_top(ctx.objects, ("HoodCrown",))
    hood_peak_top = _group_top(ctx.objects, ("HoodPeak",))
    ledger_top = _group_top(ctx.objects, ("PageLeaf", "Cover", "Spine", "PageClip"))
    stylus_top = _group_top(ctx.objects, ("Stylus",))
    key_ring_top = _group_top(ctx.objects, ("KeyRing", "KeyA", "KeyB", "KeyC"))
    plaque_top = _group_top(ctx.objects, ("Plaque",))
    seal_top = _group_top(ctx.objects, ("Seal", "ChestSwag"))
    ledger_bottom = min((o.matrix_world @ vert.co).z
                        for o in ctx.objects
                        if o.name.replace("GEO-CH-SCR-", "").startswith(("Page", "Cover", "Spine", "Bookmark"))
                        for vert in o.data.vertices)
    print("PROP_TOPS", "hood=" + str(hood_top), "peak=" + str(hood_peak_top),
          "ledger=" + str(ledger_top), "stylus=" + str(stylus_top),
          "keys=" + str(key_ring_top), "plaque=" + str(plaque_top), "seal=" + str(seal_top))

    height_note = (
        "Overall height measured from bounds: %.3f m (ground z=0.0 to the top of the "
        "hood crown, top object %s; the drooping hood peak reaches z=%s m, below the crown). "
        "The ledger assembly (open pages, covers and the hanging bookmark ribbon) spans "
        "z=%s..%s m; the stylus butt tops out at z=%s m, the chain "
        "seal at z=%s m, the belt key ring at z=%s m and the lacuna plaque at z=%s m - all "
        "below the hood crown, so the crown is the overall top."
        % (height, top_objs[0][1].replace("GEO-CH-SCR-", ""), hood_peak_top, round(ledger_bottom, 4),
           ledger_top, stylus_top, seal_top, key_ring_top, plaque_top)
    )

    char_entry = {
        "asset": ASSET,
        "title": TITLE,
        "sourceArt": SOURCE_ARTS,
        "sourceArtSha256": {e["path"]: e["sha256"] for e in src_entries},
        "collection": COLLECTION,
        "objects": len(ctx.objects),
        "vertices": verts,
        "triangles": tris,
        "bounds": {
            "min": lo,
            "max": hi,
            "size": [round(hi[i] - lo[i], 4) for i in range(3)],
            "minZ": lo[2],
        },
        "heightM": round(height, 4),
        "propTops": {
            "hoodCrownTopZ": hood_top,
            "hoodPeakTopZ": hood_peak_top,
            "ledgerTopZ": ledger_top,
            "ledgerBottomZ": round(ledger_bottom, 4),
            "stylusTopZ": stylus_top,
            "sealTopZ": seal_top,
            "keyRingTopZ": key_ring_top,
            "plaqueTopZ": plaque_top,
            "overallTopZ": round(height, 4),
            "topObjects": [{"name": n, "maxZ": round(z, 4)} for z, n in top_objs],
        },
        "heightNote": height_note,
        "materials": mat_names,
        "materialCount": len(mat_names),
        "glb": {
            "path": GLB_REL,
            "bytes": glb_bytes,
            "sha256": glb_sha,
            "check": glb_check,
        },
        "preview": {
            "path": PREVIEW_REL,
            "width": PREVIEW_SIZE,
            "height": PREVIEW_SIZE,
            "bytes": p_bytes,
            "sha256": p_sha,
        },
        "audit": audit,
        "auditVerdict": (audit.get("mesh") or {}).get("state") if audit.get("available") else "unavailable",
    }

    gen_sha = sha256_file(Path(__file__))[0]
    rebuild_tool = ("blender_run(action='submit', kind='headless', "
                    "script_file='scripts/blender/chancery_scribe.py', "
                    "preload='workflow.audit', workdir='<repo>', "
                    "outdir='artifacts/blender-scribe')")
    manifest = {
        "assetFamily": "civic_characters",
        "asset": ASSET,
        "title": TITLE,
        "characterLabel": "The Margin",
        "role": "Silent scribe of the Chancery of the Veil (Storyteller brief section 2)",
        "generator": "scripts/blender/chancery_scribe.py",
        "generatorSha256": gen_sha,
        "blender": bpy.app.version_string,
        "units": "metres",
        "coordinateSystem": {
            "authoring": "Blender Z-up; character faces -Y; +X is the character's left; origin at feet centre on the ground plane z=0",
            "runtime": "glTF/Three.js Y-up: Blender (x, y, z) -> glTF (x, z, -y); the character faces glTF/Three +Z",
            "scale": "1 unit = 1 m",
            "grounding": "lowest vertex (boot soles) at z=0.0 (measured bounds.minZ)",
        },
        "staticDisplayModels": True,
        "rig": {"skeleton": False, "armature": False, "animations": 0, "skins": 0,
                "note": "Static display model: no skeleton, rig, armature, skinning or animation is authored or exported."},
        "sourceArt": src_entries,
        "sourceNote": "No portrait plate exists for the scribe: the design is built from the written Storyteller brief (Chancery of the Veil - 'the Scribe (silent, label The Margin)') plus the ink/charcoal/brass/cyan art direction; the brief file's sha256 is recorded above.",
        "design": {
            "summary": "The Margin: a slender, slightly stooped ink-black-robed clerk with a deep hood, muted brass trim, a brass chain of office with a lacuna seal, ink-stained fingers, an open ledger carrying a glowing cyan witness hash, a stylus, and a belt ring of keys, ink flask and lacuna plaque.",
            "silhouette": "Narrow shoulders, forward-bowed head and rounded upper back under a shoulder capelet; long pleated ink-black cassock with a thin muted-teal hem lining; a drooping pointed hood peak with a brass bead.",
            "palette": ["ink-black / charcoal cloth", "muted aged brass", "dark veil-teal lining", "pale parchment", "pale skin with blue-black ink stains", "cyan witness-hash emission"],
            "distinctFrom": {
                "magister_generis": "Magister is red-brown robed with a bare silver head, monocle and caliper; The Margin is hooded in ink-black with no monocle, no caliper, no skull.",
                "nocturne_tapster": "The Tapster is stocky with an oxblood apron, brass half-mask and tray; The Margin is slender, hood-shrouded, empty-handed but for a ledger and stylus.",
            },
            "props": ["open ledger with cyan witness hash", "brass-ferruled stylus with cyan-inked nib", "brass chain of office + round lacuna seal", "key ring with three keys", "ink flask", "lacuna plaque (blank slot + cyan hash)", "wax seal + teal bookmark ribbon", "scroll case at the far hip"],
            "explicitlyAbsent": ["no weapon", "no gore / blood", "no body horror", "no children"],
            "expression": "head bowed 24 degrees, eyes lowered to slits, thin closed mouth: silent and secretive.",
            "camera": {"direction": list(CAMERA_DIRECTION), "lensMm": CAMERA_LENS, "margin": CAMERA_MARGIN,
                       "note": "three-quarter from the character's left/front (+X, -Y, above), framing solved by fit_view() and verified by projecting every vertex"},
        },
        "character": char_entry,
        "characters": {"scribe": char_entry},
        "sceneAudit": scene_brief,
        "auditSummary": {
            "characterMeshPass": char_entry["auditVerdict"] == "pass",
            "sceneVerdict": (scene_brief or {}).get("state"),
            "sceneIncludesStudio": True,
            "auditApi": "workflow.audit (K.api) -> mesh{objects, self_intersect:true} + scene{summary_only:true, self_intersect:true}",
            "auditScopeNote": "mesh audit is per closed shell; rigid parts are separate closed objects that overlap at joints by design (same convention as scripts/blender/civic_characters.py, magister_generis.py and nocturne_tapster.py). boundary/nonmanifold/degenerate/self-intersection/normals checks are per mesh object, not inter-object interference.",
        },
        "blend": {"path": BLEND_REL, "bytes": b_bytes, "sha256": b_sha},
        "summary": {
            "objects": len(ctx.objects),
            "vertices": verts,
            "triangles": tris,
            "glbBytes": glb_bytes,
            "glbSha256": glb_sha,
            "previewBytes": p_bytes,
            "previewSha256": p_sha,
            "heightM": round(height, 4),
            "materialCount": len(mat_names),
            "meshAuditVerdict": char_entry["auditVerdict"],
            "sceneAuditVerdict": (scene_brief or {}).get("state"),
            "sourceArt": SOURCE_ARTS,
            "glb": GLB_REL,
            "rebuildCommand": rebuild_tool,
        },
        "honestLimits": [
            "Original stylised low/mid-poly interpretation built from the written Storyteller brief (there is no 2D portrait plate for the scribe): the face, ink smudges and prop arrangement are the artist's reading of 'slender, stooped, ink-black robes, deep hood, bowed head, secretive, ink-stained fingers, ledger with a cyan witness hash + stylus, brass chain/seal and belt key ring or lacuna plaque'.",
            "Static display model: no skeleton, rig or animation. Posed rigid parts only.",
            "No UVs or textures: all materials are Principled BSDF colour/metallic/roughness with sparing emission (cyan witness hash, stylus tip, seal bead, plaque hash); no texture maps.",
            "Rigid shells overlap at joints (shoulder/elbow/wrist/cuff overlaps, neck under the jaw, fingers around the stylus shaft, straps behind the belt, chain links) by design; audit_mesh checks each mesh object's topology, not inter-object interference.",
            "Preview renders include a studio floor/backdrop/lights that are NOT part of the exported GLB; a fog-glow compositor pass adds a little bloom to the emissive cyan.",
            "The witness hash is decorative geometry (cyan emissive bars, ring and ticks), not readable text; the ledger 'writing' is represented by ink bars.",
            "No weapon, no gore, no body horror, no nudity, no children: the model is the scribe alone with ledger, stylus and belt kit.",
        ],
        "rebuild": {
            "tool": rebuild_tool,
            "deterministic": "fixed constants only - no random seeds, network or wall-clock values affect geometry, materials or the exported GLB. Three consecutive delivery runs (jobs 4bc51ab4, 1e0c5296, 5b1126a4) produced the identical GLB sha256 69d3653a...; preview pixels were identical across runs (the PNG tEXt timestamp chunk is stripped in-script so the preview bytes are stable too) and the .blend differs by only a few bytes of transcript/session metadata.",
            "draftEnv": "SCRIBE_DRAFT=1 renders an 800 px / 24-sample preview while iterating; the delivery run omits it (1200 px, 64 samples)",
            "cameraEnv": "SCRIBE_CAM='x,y,z' overrides the hero camera direction for review renders only; the delivery run uses the default 0.42,-1.0,0.255",
        },
    }
    OUT_MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
                            encoding="utf-8")
    print("MANIFEST_WRITTEN", str(OUT_MANIFEST))
    print("SUMMARY", json.dumps({
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "glb_bytes": glb_bytes, "glb_sha256": glb_sha,
        "heightM": round(height, 4),
        "mesh_verdict": char_entry["auditVerdict"],
        "scene_verdict": (scene_brief or {}).get("state"),
        "preview": PREVIEW_REL,
    }))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
