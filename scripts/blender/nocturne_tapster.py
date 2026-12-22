"""Build The Nocturne's Tapster static display model + review render.

Asset: The Nocturne's Tapster  ->  public/models/nocturne_tapster.glb
Source plate: src/assets/images/lore_tavern_vice_domus.jpg
Reads as: the stocky hooded barkeep of the Nocturne tavern in the Vice Domus -
charcoal cassock under a deep charcoal hood lined with oxblood, a dark oxblood
leather apron buttoned in brass, a brass half-mask with cyan-glass eyes and a
curled moustache, a brass tray raised in the left hand carrying a glowing cyan
Soma vial, a green bottle and a brass jigger, and the right hand working the
brass tap of a small oak cask strapped to the hip.  A coin pouch, ring of keys
and a wooden-handled corkscrew hang from the belt.  The Nocturne crescent
brands the bib, buckle, cask and cowl badge.

Fictional-game prop only: Soma is an invented, glowing liquid; nothing here is
a real substance or a recipe.  No body horror, no children.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/nocturne_tapster.py",
                preload="workflow.audit",
                workdir="<repo>",
                outdir="artifacts/blender-tapster")

The generator is deterministic (no randomness, no network, geometry is a pure
function of the constants in this file).  Every mesh object is a closed
manifold shell named GEO-CH-TAP-...; rigid parts overlap at joints by design
(same convention as scripts/blender/civic_characters.py and
scripts/blender/magister_generis.py), while every single mesh is watertight,
consistently outward-facing and free of self-intersections.  The audit API is
called from the same job (preload `workflow.audit`).  No skeleton / rig /
armature / animation is authored: this is a static display model.

Set TAPSTER_DRAFT=1 in the job env while iterating for a faster 800 px /
24-sample preview; the delivery run leaves it unset (1200 px, 64 samples).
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
OUT_BLEND = ROOT / "scripts" / "blender" / "nocturne_tapster.blend"
OUT_MANIFEST = ROOT / "docs" / "blender" / "nocturne_tapster_manifest.json"

for _d in (OUT_MODELS, OUT_PREVIEWS, OUT_BLEND.parent, OUT_MANIFEST.parent):
    _d.mkdir(parents=True, exist_ok=True)

ASSET = "nocturne_tapster"
TITLE = "The Nocturne's Tapster"
COLLECTION = "COL_CH_TAPSTER"
GLB_REL = "public/models/nocturne_tapster.glb"
PREVIEW_REL = "docs/visuals/character_nocturne_tapster_preview.png"
BLEND_REL = "scripts/blender/nocturne_tapster.blend"
MANIFEST_REL = "docs/blender/nocturne_tapster_manifest.json"
SOURCE_ARTS = ["src/assets/images/lore_tavern_vice_domus.jpg"]

DRAFT = os.environ.get("TAPSTER_DRAFT", "").strip() == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64
RGB16 = "%02x%02x%02x"

# Hero camera: three-quarter from the character's left / front (+X, -Y, above),
# so the raised tray, the brass half-mask, the oxblood apron and the cask tap
# all read.  Distance is solved by fit_view(), not estimated from the AABB.
CAMERA_DIRECTION = tuple(float(v) for v in os.environ.get("TAPSTER_CAM", "0.30,-1.0,0.235").split(","))
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.06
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
# Tapster-specific helpers
# ---------------------------------------------------------------------------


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


# Blender Z-up, metres; the Tapster faces -Y; +X is the character's left.
# Stocky build (~1.80 m): short legs, barrel belly, broad shoulders, a slight
# lean toward the raised tray.  All geometry below is a pure function of the
# constants in this file (no randomness, no wall-clock, no network).

# Cassock shell: (z, rx, ry, cx, cy, e, pleat_amp).  cx drifts +0 -> +0.038 m
# from hem to chest, giving the slight lean toward the raised tray (+X side).
CASSOCK_RINGS = [
    (0.420, 0.292, 0.250, 0.000, 0.028, 0.92, 0.060),
    (0.520, 0.284, 0.242, 0.003, 0.026, 0.92, 0.054),
    (0.660, 0.270, 0.232, 0.005, 0.020, 0.91, 0.042),
    (0.800, 0.254, 0.224, 0.007, 0.012, 0.90, 0.030),
    (0.900, 0.250, 0.230, 0.008, 0.004, 0.90, 0.018),
    (1.000, 0.254, 0.240, 0.012, -0.010, 0.90, 0.008),
    (1.080, 0.248, 0.234, 0.016, -0.012, 0.90, 0.003),
    (1.160, 0.240, 0.208, 0.020, -0.004, 0.90, 0.000),
    (1.250, 0.246, 0.192, 0.026, 0.000, 0.90, 0.000),
    (1.340, 0.262, 0.190, 0.032, 0.000, 0.90, 0.000),
    (1.420, 0.272, 0.182, 0.038, 0.008, 0.90, 0.000),
    (1.470, 0.242, 0.158, 0.038, 0.012, 0.92, 0.000),
    (1.515, 0.152, 0.122, 0.036, 0.014, 0.95, 0.000),
    (1.550, 0.088, 0.084, 0.034, 0.010, 1.00, 0.000),
]

# Oxblood leather apron: rows (z, half-width, pad-off-front).
APRON_ROWS = [
    (0.482, 0.226, 0.020),
    (0.560, 0.222, 0.020),
    (0.680, 0.214, 0.020),
    (0.800, 0.206, 0.020),
    (0.920, 0.196, 0.020),
    (1.010, 0.180, 0.020),
    (1.060, 0.164, 0.020),
    (1.140, 0.132, 0.019),
    (1.230, 0.112, 0.019),
    (1.300, 0.102, 0.019),
    (1.345, 0.094, 0.019),
]

# Shoulder cowl / mantle: (z, rx, ry, cy) descending z, arc 30..330 deg.
MANTLE_ROWS = [
    (1.520, 0.135, 0.115, 0.030),
    (1.490, 0.190, 0.150, 0.022),
    (1.462, 0.262, 0.182, 0.014),
    (1.430, 0.322, 0.206, 0.012),
    (1.390, 0.340, 0.216, 0.010),
    (1.350, 0.334, 0.214, 0.008),
]
MANTLE_A0 = 30.0
MANTLE_A1 = 330.0

# Hood: open-front wrap around sides/back + closed crown + rolled oxblood rim.
HOOD_ROWS = [
    (1.480, 0.212, 0.190, 0.032),
    (1.530, 0.202, 0.180, 0.032),
    (1.650, 0.182, 0.170, 0.036),
    (1.710, 0.174, 0.166, 0.038),
    (1.760, 0.162, 0.158, 0.042),
    (1.795, 0.130, 0.132, 0.050),
]
HOOD_CX = 0.038
HOOD_RIM_CENTER = Vector((0.038, -0.110, 1.622))
HOOD_RIM_EX = Vector((0.114, 0.0, 0.0))
HOOD_RIM_EY = Vector((0.0, -0.040, 0.140))

# Head: local frame around the skull centre (face = -Y), then placed/tilted.
HEAD_CENTER = Vector((0.038, -0.070, 1.648))
HEAD_YAW = math.radians(9.0)     # turns the eyes slightly toward the tray/camera
HEAD_ROLL = math.radians(4.0)    # head tilts toward the raised tray (+X)
HEAD_NOD = math.radians(4.5)     # slight nod, down toward the tray

# Raised tray (left hand).  Local tray frame: origin = tray centre, top at z=0.
TRAY_CENTER = Vector((0.340, -0.418, 1.380))
TRAY_TILT_X = math.radians(8.0)  # tips the tray top toward the viewer (-Y)
TRAY_TILT_Y = math.radians(6.0)  # tips the tray top toward +X (camera side)

# Hip cask + brass tap (right hand works the lever).
CASK_C = Vector((-0.340, -0.045, 0.845))
CASK_HALF = 0.122
TAP_LEVER_A = Vector((-0.336, -0.174, 0.812))
TAP_LEVER_B = Vector((-0.309, -0.240, 0.922))

# Arms (shoulder, elbow, wrist, palm-centre).
ARM_L = {
    "shoulder": Vector((0.310, 0.000, 1.405)),
    "elbow": Vector((0.432, -0.075, 1.248)),
    "wrist": Vector((0.366, -0.298, 1.318)),
    "palm": Vector((0.342, -0.358, 1.354)),
}
ARM_R = {
    "shoulder": Vector((-0.240, 0.000, 1.405)),
    "elbow": Vector((-0.360, -0.070, 1.170)),
    "wrist": Vector((-0.330, -0.250, 0.985)),
    "palm": TAP_LEVER_A + (TAP_LEVER_B - TAP_LEVER_A) * 0.80,
}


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


def _apron_sheet(label, rows, thick, mat, cols=9):
    """Closed thick apron/bib sheet that hugs the cassock front."""
    outer, inner = [], []
    for z, hw, pad in rows:
        ccx = _ring_at(z)[2]
        ro, ri = [], []
        for c in range(cols):
            u = -1.0 + 2.0 * c / (cols - 1)
            x = ccx + u * hw
            y = front_y(z, x, pad)
            ro.append((x, y, z))
            ri.append((x, y + thick, z))
        outer.append(ro)
        inner.append(ri)
    return sheet(label, outer, inner, mat, smooth=True)


def crescent_prism(label, cx, cz, y, size, thick, mat, flip=False):
    """Flat crescent-moon emblem (the Nocturne mark), extruded in XZ at depth y."""
    R = 1.0
    ccx, ccy = 0.27, 0.13
    r = 1.0
    d = math.hypot(ccx, ccy)
    a = (R * R - r * r + d * d) / (2.0 * d)
    h = math.sqrt(max(0.0, R * R - a * a))
    ux, uy = ccx / d, ccy / d
    pA = (a * ux - h * uy, a * uy + h * ux)
    pB = (a * ux + h * uy, a * uy - h * ux)
    aA = math.atan2(pA[1], pA[0])
    aB = math.atan2(pB[1], pB[0])
    outer = []
    n1 = 14
    end = aB + 2.0 * math.pi
    for i in range(n1 + 1):
        ang = aA + (end - aA) * i / n1
        outer.append((math.cos(ang), math.sin(ang)))
    iA = math.atan2(pA[1] - ccy, pA[0] - ccx)
    iB = math.atan2(pB[1] - ccy, pB[0] - ccx)
    inner = []
    n2 = 10
    for i in range(1, n2):
        ang = iB + (iA - 2.0 * math.pi - iB) * i / n2
        inner.append((ccx + r * math.cos(ang), ccy + r * math.sin(ang)))
    pts = outer + inner
    if flip:
        pts = [(-u, v) for u, v in pts]
    outline = [(cx + u * size, cz + v * size) for u, v in pts]
    return prism(label, outline, thick, mat, origin=(0.0, y, 0.0))


def _sleeve(tag, sh, el, wr, m):
    """Cassock sleeve from shoulder to wrist, with oxblood cuff + brass piping."""
    ellipsoid("Shoulder" + tag, (0.086, 0.088, 0.082), tuple(sh), m["charcoal"],
              segs=10, rings=4)
    limb("UpperSleeve" + tag, tuple(sh), tuple(el), 0.086, 0.074, m["charcoal"], segs=10)
    ellipsoid("Elbow" + tag, (0.078, 0.080, 0.080), tuple(el), m["charcoal"], segs=8, rings=3)
    d = (wr - el).normalized()
    limb("ForeSleeve" + tag, tuple(el), tuple(wr - d * 0.030), 0.074, 0.062,
         m["charcoal"], segs=10)
    limb("Cuff" + tag, tuple(wr - d * 0.075), tuple(wr + d * 0.014), 0.064, 0.070,
         m["oxblood_dark"], segs=10)
    cuff("CuffBand" + tag, wr - d * 0.060, d, 0.068, 0.0065, m["brass"],
         major_seg=10, minor_seg=3)
    cuff("CuffBand2" + tag, wr + d * 0.006, d, 0.070, 0.0050, m["brass_patina"],
         major_seg=10, minor_seg=3)
    # two small brass cuff buttons
    for k, off in enumerate((-0.036, 0.006)):
        p = wr + d * off
        axis = d.cross(Vector((0, 1, 0))).normalized()
        ellipsoid("CuffButton%s%d" % (tag, k), (0.009, 0.009, 0.008),
                  tuple(p + axis * (0.069 if k == 0 else 0.071) + Vector((0, 0, 0.02))),
                  m["brass_hi"], segs=6, rings=3)


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------


def make_materials_tapster():
    return {
        "charcoal": _new_material("MAT-CH-TAP-Charcoal", (0.030, 0.030, 0.037), 0.0, 0.84),
        "charcoal_dark": _new_material("MAT-CH-TAP-CharcoalDark", (0.012, 0.012, 0.017), 0.0, 0.88),
        "oxblood": _new_material("MAT-CH-TAP-Oxblood", (0.185, 0.027, 0.022), 0.0, 0.52),
        "oxblood_dark": _new_material("MAT-CH-TAP-OxbloodDark", (0.070, 0.010, 0.011), 0.0, 0.62),
        "leather": _new_material("MAT-CH-TAP-Leather", (0.040, 0.026, 0.018), 0.0, 0.58),
        "oak": _new_material("MAT-CH-TAP-Oak", (0.150, 0.078, 0.034), 0.0, 0.60),
        "brass": _new_material("MAT-CH-TAP-BrassAged", (0.42, 0.27, 0.085), 0.90, 0.40),
        "brass_hi": _new_material("MAT-CH-TAP-BrassBright", (0.76, 0.52, 0.17), 0.94, 0.23),
        "brass_patina": _new_material("MAT-CH-TAP-BrassPatina", (0.15, 0.10, 0.038), 0.80, 0.54),
        "skin": _new_material("MAT-CH-TAP-Skin", (0.43, 0.30, 0.225), 0.0, 0.61),
        "skin_shadow": _new_material("MAT-CH-TAP-SkinShadow", (0.185, 0.105, 0.078), 0.0, 0.70),
        "hair": _new_material("MAT-CH-TAP-Hair", (0.050, 0.038, 0.031), 0.0, 0.74),
        "bottle_glass": _new_material("MAT-CH-TAP-BottleGlass", (0.025, 0.060, 0.042), 0.05, 0.16),
        "linen": _new_material("MAT-CH-TAP-Linen", (0.47, 0.40, 0.27), 0.0, 0.88),
        "cyan": _new_material("MAT-CH-TAP-CyanSoma", (0.04, 0.36, 0.30), 0.05, 0.22,
                              emission=(0.24, 0.95, 0.72), emission_strength=2.2),
        "cyan_glass": _new_material("MAT-CH-TAP-CyanGlass", (0.06, 0.30, 0.26), 0.10, 0.18,
                                    emission=(0.20, 0.78, 0.58), emission_strength=0.95),
    }


# ---------------------------------------------------------------------------
# Boots, stockings and short stocky legs
# ---------------------------------------------------------------------------


def build_boots_legs(m):
    for sgn, side in ((-1, "R"), (1, "L")):
        cx = 0.125 * sgn
        start = len(_ACTIVE.objects)
        box("Sole" + side, (0.130, 0.272, 0.026), (cx, -0.070, 0.013), m["charcoal_dark"],
            bevel=0.008, segments=1)
        box("Boot" + side, (0.112, 0.232, 0.092), (cx, -0.062, 0.072), m["leather"],
            bevel=0.024, segments=1)
        ellipsoid("BootToe" + side, (0.056, 0.072, 0.046), (cx, -0.170, 0.052),
                  m["leather"], segs=10, rings=4)
        leaf("BootToeCap" + side, (cx, -0.242, 0.028), (cx, -0.186, 0.084), 0.070, 0.020,
             m["brass_patina"], normal=(0, -0.35, 1.0))
        box("BootStrap" + side, (0.104, 0.030, 0.022), (cx, -0.090, 0.104),
            m["oxblood_dark"], bevel=0.007, segments=1)
        box("BootBuckle" + side, (0.024, 0.014, 0.024), (cx, -0.108, 0.108),
            m["brass_hi"], bevel=0.004, segments=1)
        limb("BootShaft" + side, (cx, -0.020, 0.100), (cx, -0.010, 0.345), 0.050, 0.060,
             m["charcoal_dark"], segs=8)
        ellipse_band("BootCuff" + side, 0.062, 0.066, 0.010, m["leather"],
                     loc=(cx, -0.012, 0.330), major_seg=12, minor_seg=3)
        # toes turn out 9 degrees about the heel
        mat = (Matrix.Translation((cx, 0.010, 0.0))
               @ Matrix.Rotation(math.radians(9.0 * sgn), 4, "Z")
               @ Matrix.Translation((-cx, -0.010, 0.0)))
        _xform_from(start, mat)
        # short stocky leg (mostly under the cassock)
        loft("Breech" + side, [
            (0.300, 0.060, 0.066, cx * 0.98, -0.010, 0.94),
            (0.400, 0.074, 0.080, cx * 0.99, -0.002, 0.94),
            (0.520, 0.086, 0.094, cx, 0.004, 0.94),
            (0.660, 0.100, 0.106, cx * 0.97, 0.008, 0.94),
            (0.800, 0.110, 0.116, cx * 0.94, 0.008, 0.94),
            (0.900, 0.112, 0.118, cx * 0.92, 0.008, 0.94),
        ], m["charcoal_dark"], segs=12, e=0.94)


# ---------------------------------------------------------------------------
# Cassock (barrel belly + pleated hem) and oxblood apron
# ---------------------------------------------------------------------------


def build_cassock(m):
    pleat_loft("Cassock", CASSOCK_RINGS, m["charcoal"], segs=24, folds=8)

    hem_rows = [
        (0.408, 0.299, 0.257, 0.000, 0.028, 0.92, 0.062),
        (0.432, 0.302, 0.260, 0.000, 0.028, 0.92, 0.064),
        (0.468, 0.294, 0.252, 0.001, 0.027, 0.92, 0.058),
    ]
    pleat_loft("HemBand", hem_rows, m["charcoal_dark"], segs=24, folds=8)

    def hem_pt(k):
        a = 2.0 * math.pi * k / 32.0
        pm = 1.0 + 0.062 * math.cos(8 * a)
        return (0.300 * pm * math.cos(a), 0.028 + 0.258 * pm * math.sin(a), 0.430)

    hk = [round(i * 32.0 / 10.0) % 32 for i in range(11)]
    tube("HemPipingA", [hem_pt(k) for k in hk[:6]], 0.0045, m["brass_patina"], sides=4)
    tube("HemPipingB", [hem_pt(k) for k in hk[5:]], 0.0045, m["brass_patina"], sides=4)

    # aged brass seam down the centre back
    seam_pts = [(_ring_at(z)[2], cassock_back_y(z) + 0.002, z)
                for z in (0.47, 0.58, 0.72, 0.86, 1.00, 1.12, 1.24)]
    tube("BackSeam", seam_pts, 0.0045, m["brass_patina"], sides=4)


def build_apron(m):
    # dark leather backing = border outline around the oxblood apron
    backing = [(0.460, 0.240, 0.009)] + [(z, hw + 0.014, 0.009) for z, hw, pad in APRON_ROWS] \
        + [(1.362, 0.101, 0.009)]
    _apron_sheet("ApronBacking", backing, 0.014, m["oxblood_dark"], cols=7)
    _apron_sheet("Apron", APRON_ROWS, 0.012, m["oxblood"], cols=7)

    # lower hem band + brass studs
    _apron_sheet("ApronHem", [
        (0.470, 0.238, 0.022),
        (0.500, 0.236, 0.022),
        (0.522, 0.231, 0.022),
    ], 0.012, m["oxblood_dark"], cols=7)
    for i, xo in enumerate((-0.180, -0.090, 0.0, 0.090, 0.180)):
        x = _ring_at(0.492)[2] + xo
        y = front_y(0.492, x, 0.036)
        ellipsoid("ApronHemStud%d" % i, (0.0085, 0.0065, 0.0085), (x, y, 0.492),
                  m["brass_hi"], segs=8, rings=3)

    # patch pocket with a folded linen bar-cloth tucked in its top edge
    _apron_sheet("ApronPocket", [
        (0.674, 0.112, 0.027),
        (0.760, 0.113, 0.027),
        (0.842, 0.117, 0.027),
    ], 0.009, m["oxblood_dark"], cols=5)
    _apron_sheet("ApronPocketBand", [
        (0.834, 0.119, 0.030),
        (0.856, 0.119, 0.030),
    ], 0.009, m["oxblood"], cols=5)
    for sgn, side in ((1, "L"), (-1, "R")):
        x = _ring_at(0.848)[2] + sgn * 0.100
        y = front_y(0.848, x, 0.041)
        ellipsoid("PocketRivet" + side, (0.008, 0.006, 0.008), (x, y, 0.848),
                  m["brass_hi"], segs=8, rings=3)
    cloth_x = _ring_at(0.83)[2] + 0.048
    ribbon("BarCloth", [
        (cloth_x, front_y(0.855, cloth_x, 0.046), 0.862),
        (cloth_x + 0.004, front_y(0.800, cloth_x + 0.004, 0.046), 0.800),
        (cloth_x + 0.010, front_y(0.745, cloth_x + 0.010, 0.044), 0.742),
    ], [0.062, 0.068, 0.064], 0.011, m["linen"], normal=(0, -1, 0))
    # two thin oxblood stripes on the cloth tail
    for k, dx in enumerate((-0.018, 0.018)):
        x0 = cloth_x + dx
        tube("BarClothStripe%d" % k, [
            (x0, front_y(0.847, x0, 0.0595), 0.848),
            (x0 + 0.002, front_y(0.800, x0 + 0.002, 0.0595), 0.800),
            (x0 + 0.006, front_y(0.752, x0 + 0.006, 0.0585), 0.752),
        ], 0.0032, m["oxblood"], sides=4)

    # ---- brass buttons: 2 x 3 on the bib, 3 down the apron skirt ----
    def apron_button(label, x, z):
        y = front_y(z, x, 0.023)
        ellipsoid(label, (0.0165, 0.0095, 0.0165), (x, y, z), m["brass_hi"], segs=10, rings=3)
        torus(label + "Rim", 0.0150, 0.0042, m["brass"], loc=(x, y - 0.004, z),
              rot=(math.radians(90), 0, 0), major_seg=10, minor_seg=3)
        ellipsoid(label + "Boss", (0.0055, 0.0050, 0.0055), (x, y - 0.009, z),
                  m["brass"], segs=6, rings=3)

    for row, z in enumerate((1.285, 1.215, 1.145)):
        ccx = _ring_at(z)[2]
        for sgn, side in ((1, "L"), (-1, "R")):
            apron_button("BibButton%s%d" % (side, row), ccx + sgn * 0.050, z)
    for row, z in enumerate((0.965, 0.868, 0.771)):
        apron_button("SkirtButton%d" % row, _ring_at(z)[2], z)

    # ---- Nocturne crescent badge on the bib ----
    ez = 1.322
    ecx = _ring_at(ez)[2]
    ey = front_y(ez, ecx, 0.024)
    crescent_prism("BibMoon", ecx, ez, ey, 0.046, 0.011, m["brass_hi"])
    ellipsoid("BibMoonGem", (0.0085, 0.0055, 0.0085), (ecx + 0.016, ey - 0.009, ez + 0.004),
              m["cyan"], segs=8, rings=3)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("BibMoonRivet" + side, (0.0060, 0.0045, 0.0060),
                  (ecx + sgn * 0.062, front_y(ez, ecx + sgn * 0.062, 0.022), ez - 0.004),
                  m["brass"], segs=6, rings=3)

    # ---- apron straps over the shoulders ----
    for sgn, side in ((1, "L"), (-1, "R")):
        xb = _ring_at(1.338)[2] + sgn * 0.076
        p_top = Vector((_ring_at(1.458)[2] + sgn * 0.078, -0.074, 1.470))
        bib = [
            (xb, front_y(1.335, xb, 0.034), 1.335),
            (_ring_at(1.375)[2] + sgn * 0.079, front_y(1.375, _ring_at(1.375)[2] + sgn * 0.079, 0.028), 1.380),
            (_ring_at(1.415)[2] + sgn * 0.080, front_y(1.415, _ring_at(1.415)[2] + sgn * 0.080, 0.022), 1.420),
            (_ring_at(1.445)[2] + sgn * 0.080, -0.130, 1.452),
            tuple(p_top),
        ]
        ribbon("BibStrap" + side, bib, 0.036, 0.012, m["leather"], normal=(0, -1, 0.25))
        back = [
            tuple(p_top),
            (_ring_at(1.47)[2] + sgn * 0.074, -0.020, 1.492),
            (_ring_at(1.47)[2] + sgn * 0.068, 0.060, 1.484),
            (_ring_at(1.43)[2] + sgn * 0.060, 0.128, 1.444),
            (_ring_at(1.39)[2] + sgn * 0.050, 0.180, 1.386),
        ]
        ribbon("ShoulderStrap" + side, back, 0.036, 0.012, m["leather"], normal=(0, 0, 1))
        # small brass buckle at the bib corner
        bx = xb
        by = front_y(1.344, bx, 0.040)
        box("StrapBuckle" + side, (0.040, 0.012, 0.026), (bx, by, 1.348), m["brass"],
            rot=(0, 0, 0), bevel=0.004, segments=1)
        ellipsoid("StrapBucklePin" + side, (0.0085, 0.006, 0.0085), (bx, by - 0.007, 1.348),
                  m["brass_hi"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Belt, crescent buckle, coin pouch, keys, corkscrew
# ---------------------------------------------------------------------------


def build_belt(m):
    loft("Belt", [
        (1.014, 0.262, 0.252, 0.011, -0.010, 0.90),
        (1.052, 0.271, 0.262, 0.011, -0.010, 0.90),
        (1.090, 0.262, 0.252, 0.011, -0.010, 0.90),
    ], m["leather"], segs=24, e=0.90)
    ellipse_band("BeltPipingTop", 0.264, 0.254, 0.0045, m["brass_patina"],
                 loc=(0.011, -0.010, 1.089), major_seg=18, minor_seg=3)
    ellipse_band("BeltPipingLow", 0.264, 0.254, 0.0045, m["brass_patina"],
                 loc=(0.011, -0.010, 1.016), major_seg=18, minor_seg=3)

    # ---- crescent buckle, front centre ----
    bx = 0.011
    bz = 1.052
    by = -0.010 - 0.262 - 0.010
    limb("BucklePlate", (bx, by + 0.022, bz), (bx, by - 0.012, bz), 0.054, 0.049,
         m["brass"], segs=12, smooth=False)
    torus("BuckleRim", 0.046, 0.0085, m["brass_hi"], loc=(bx, by - 0.016, bz),
          rot=(math.radians(90), 0, 0), major_seg=14, minor_seg=3)
    torus("BuckleInner", 0.031, 0.0035, m["brass_patina"], loc=(bx, by - 0.019, bz),
          rot=(math.radians(90), 0, 0), major_seg=10, minor_seg=3)
    crescent_prism("BuckleMoon", bx, bz, by - 0.023, 0.038, 0.010, m["brass_hi"])
    ellipsoid("BuckleGem", (0.009, 0.006, 0.009), (bx + 0.011, by - 0.030, bz + 0.002),
              m["cyan"], segs=8, rings=3)

    # small studs around the belt
    for i, a_deg in enumerate((54, 76, 104, 128, 232, 256, 286, 308)):
        a = math.radians(a_deg)
        x = 0.011 + 0.271 * math.sin(a) * 1.02
        y = -0.010 - 0.262 * math.cos(a) * 1.02
        ellipsoid("BeltStud%d" % i, (0.0075, 0.0075, 0.0075), (x, y, 1.052),
                  m["brass_hi"], segs=6, rings=3)


def build_coin_pouch(m):
    px = 0.109
    f_y = -0.010 - 0.262 * math.sqrt(max(0.0, 1.0 - ((px - 0.011) / 0.271) ** 2))
    py = f_y - 0.040
    tube("PouchLoop", [(px, f_y - 0.002, 1.026), (px, f_y - 0.020, 1.012),
                       (px, py - 0.006, 1.000)], 0.0075, m["leather"], sides=6)
    ellipsoid("PouchBag", (0.044, 0.032, 0.052), (px, py, 0.945), m["leather"],
              segs=12, rings=5)
    ellipsoid("PouchNeck", (0.030, 0.024, 0.020), (px, py + 0.006, 0.990), m["leather"],
              segs=10, rings=4)
    torus("PouchDrawstring", 0.029, 0.0048, m["brass_patina"], loc=(px, py + 0.006, 0.997),
          major_seg=10, minor_seg=3)
    limb("PouchCordA", (px - 0.024, py - 0.014, 0.994), (px - 0.038, py - 0.026, 0.958),
         0.0032, 0.0028, m["linen"], segs=5)
    limb("PouchCordB", (px + 0.022, py - 0.012, 0.994), (px + 0.038, py - 0.020, 0.966),
         0.0032, 0.0028, m["linen"], segs=5)
    ellipsoid("PouchCordBeadA", (0.0065, 0.0065, 0.0080), (px - 0.039, py - 0.027, 0.952),
              m["brass_hi"], segs=6, rings=3)
    ellipsoid("PouchCordBeadB", (0.0065, 0.0065, 0.0080), (px + 0.039, py - 0.021, 0.962),
              m["brass_hi"], segs=6, rings=3)
    leaf("PouchFlap", (px, py - 0.034, 1.000), (px, py - 0.038, 0.944), 0.074, 0.016,
         m["oxblood_dark"], normal=(0, -1, 0.05))
    ellipsoid("PouchClasp", (0.011, 0.006, 0.011), (px, py - 0.047, 0.955), m["brass_hi"],
              segs=8, rings=3)
    torus("PouchClaspRim", 0.011, 0.0030, m["brass_patina"], loc=(px, py - 0.047, 0.955),
          rot=(math.radians(90), 0, 0), major_seg=8, minor_seg=3)
    ellipsoid("PouchCoinA", (0.012, 0.004, 0.012), (px - 0.014, py - 0.002, 1.004),
              m["brass_hi"], segs=8, rings=3, rot=(0, math.radians(14), 0))
    ellipsoid("PouchCoinB", (0.012, 0.004, 0.012), (px + 0.012, py - 0.001, 1.007),
              m["brass_hi"], segs=8, rings=3, rot=(0, math.radians(-10), 0))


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


def build_keys(m):
    kx = 0.011 + 0.196
    f_y = -0.010 - 0.262 * math.sqrt(max(0.0, 1.0 - ((kx - 0.011) / 0.271) ** 2))
    ky = f_y - 0.024
    kz = 1.002
    tube("KeyLoop", [(kx, f_y - 0.002, 1.026), (kx, f_y - 0.014, 1.014),
                     (kx, ky, 1.004)], 0.0070, m["leather"], sides=6)
    torus("KeyRing", 0.027, 0.0046, m["brass_patina"], loc=(kx, ky, kz),
          rot=(math.radians(90), 0, math.radians(-16)), major_seg=10, minor_seg=3)
    _key("KeyA", kx - 0.010, ky - 0.003, kz - 0.024, -17.0, 0.092, m["brass"], bit=1)
    _key("KeyB", kx + 0.000, ky - 0.004, kz - 0.025, 2.0, 0.080, m["brass_hi"], bit=1)
    _key("KeyC", kx + 0.010, ky - 0.002, kz - 0.024, 19.0, 0.088, m["brass"], bit=-1)


def build_corkscrew(m):
    cx = 0.011 + 0.252
    f_y = -0.010 - 0.262 * math.sqrt(max(0.0, 1.0 - ((cx - 0.011) / 0.271) ** 2))
    cy = f_y - 0.030
    topz = 0.988
    tube("CorkLoop", [(cx, f_y - 0.004, 1.026), (cx, f_y - 0.020, 1.010),
                      (cx, cy, 0.998)], 0.0065, m["leather"], sides=6)
    ax = Vector((math.cos(math.radians(28)), -math.sin(math.radians(28)), 0.0))
    hc = Vector((cx, cy, topz))
    p0 = hc - ax * 0.040
    p1 = hc + ax * 0.040
    limb("CorkHandle", tuple(p0), tuple(p1), 0.0115, 0.0115, m["oak"], segs=8)
    ellipsoid("CorkKnobA", (0.018, 0.016, 0.016), tuple(p0 - ax * 0.004), m["brass_hi"],
              segs=8, rings=3)
    ellipsoid("CorkKnobB", (0.018, 0.016, 0.016), tuple(p1 + ax * 0.004), m["brass_hi"],
              segs=8, rings=3)
    cuff("CorkCollar", (cx, cy, topz), (0, 0, 1), 0.014, 0.0055, m["brass"],
         major_seg=10, minor_seg=3)
    limb("CorkShank", (cx, cy, topz - 0.006), (cx, cy, 0.918), 0.0065, 0.0055,
         m["brass_patina"], segs=6)
    pts = []
    turns = 2.5
    z0, z1 = 0.918, 0.820
    for i in range(25):
        t = i / 24.0
        ang = 2.0 * math.pi * turns * t
        r = 0.019 - 0.007 * t
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang), z0 + (z1 - z0) * t))
    tube("CorkWorm", pts, 0.0042, m["brass_hi"], sides=4)
    ellipsoid("CorkTip", (0.0055, 0.0055, 0.0080), (cx, cy, z1 - 0.005), m["brass_hi"],
              segs=6, rings=3)


# ---------------------------------------------------------------------------
# Hip cask + brass tap ("the other hand works the tap")
# ---------------------------------------------------------------------------


def build_cask(m):
    cxk, cyk, czk = CASK_C
    prof = [(0.0, -0.122), (0.056, -0.122), (0.078, -0.117), (0.090, -0.100),
            (0.096, -0.060), (0.099, 0.000), (0.096, 0.060), (0.090, 0.100),
            (0.078, 0.117), (0.056, 0.122), (0.0, 0.122)]
    revolve("Cask", prof, m["oak"], segs=16, loc=(cxk, cyk, czk), smooth=True)
    for i, (dz, rr) in enumerate(((-0.090, 0.0935), (-0.030, 0.0995),
                                   (0.030, 0.0995), (0.090, 0.0935))):
        torus("CaskHoop%d" % i, rr, 0.0065, m["brass"], loc=(cxk, cyk, czk + dz),
              major_seg=14, minor_seg=3)
    # bung / lid
    ellipsoid("CaskBung", (0.022, 0.022, 0.012), (cxk + 0.022, cyk + 0.024, czk + 0.124),
              m["oak"], segs=8, rings=4)
    torus("CaskBungRing", 0.020, 0.0045, m["brass_patina"],
          loc=(cxk + 0.022, cyk + 0.024, czk + 0.126), major_seg=10, minor_seg=3)

    # two leather straps from the belt down to the cask's upper hoop
    tube("CaskStrapA", [(-0.244, -0.101, 1.030), (-0.292, -0.104, 0.990),
                        (-0.330, -0.104, 0.955)], 0.0085, m["leather"], sides=6)
    tube("CaskStrapB", [(-0.243, 0.079, 1.030), (-0.290, 0.040, 0.990),
                        (-0.330, 0.032, 0.955)], 0.0085, m["leather"], sides=6)
    torus("CaskStrapRingA", 0.013, 0.0035, m["brass_hi"], loc=(-0.328, -0.104, 0.958),
          rot=(math.radians(90), 0, math.radians(20)), major_seg=10, minor_seg=3)
    torus("CaskStrapRingB", 0.013, 0.0035, m["brass_hi"], loc=(-0.328, 0.032, 0.958),
          rot=(math.radians(90), 0, math.radians(-20)), major_seg=10, minor_seg=3)

    # crescent brand on the cask face
    crescent_prism("CaskMoon", cxk, 0.888, cyk - 0.100, 0.032, 0.009, m["brass_hi"])
    ellipsoid("CaskMoonGem", (0.0065, 0.0045, 0.0065), (cxk + 0.011, cyk - 0.111, 0.891),
              m["cyan"], segs=6, rings=3)

    # ---- brass tap: flange, barrel, angled spout, lever, cyan drip ----
    limb("TapFlange", (cxk, -0.136, 0.800), (cxk, -0.160, 0.800), 0.026, 0.021,
         m["brass"], segs=10, smooth=False)
    limb("TapBody", (cxk, -0.158, 0.800), (cxk, -0.202, 0.800), 0.018, 0.014,
         m["brass_hi"], segs=10)
    limb("TapSpout", (cxk, -0.200, 0.800), (cxk, -0.230, 0.760), 0.0125, 0.0100,
         m["brass_hi"], segs=10)
    limb("TapSpoutLip", (cxk, -0.230, 0.760), (cxk, -0.233, 0.754), 0.0135, 0.0115,
         m["brass"], segs=10)
    d = TAP_LEVER_B - TAP_LEVER_A
    limb("TapLever", tuple(TAP_LEVER_A), tuple(TAP_LEVER_B), 0.0140, 0.0115,
         m["brass_patina"], segs=10)
    cuff("TapLeverCollar", TAP_LEVER_A + d * 0.10, d, 0.019, 0.0060, m["brass"],
         major_seg=12, minor_seg=4)
    ellipsoid("TapLeverKnob", (0.022, 0.022, 0.022), tuple(TAP_LEVER_B), m["brass_hi"],
              segs=12, rings=5)
    # glowing Soma at the spout mouth + a falling drop
    ellipsoid("TapDripMouth", (0.0095, 0.0095, 0.0060), (cxk, -0.233, 0.752), m["cyan"],
              segs=8, rings=3)
    ellipsoid("TapDripA", (0.0078, 0.0078, 0.0115), (cxk, -0.233, 0.732), m["cyan"],
              segs=8, rings=3)
    ellipsoid("TapDripB", (0.0050, 0.0050, 0.0075), (cxk, -0.233, 0.710), m["cyan_glass"],
              segs=6, rings=3)


# ---------------------------------------------------------------------------
# Arms and hands
# ---------------------------------------------------------------------------


def build_arms(m):
    # ---------------- left arm (+X): raised, bearing the brass tray ----------------
    shL, elL, wrL, paL = ARM_L["shoulder"], ARM_L["elbow"], ARM_L["wrist"], ARM_L["palm"]
    _sleeve("L", shL, elL, wrL, m)
    limb("WristL", tuple(wrL), tuple(paL + Vector((0.0, 0.012, 0.014))), 0.036, 0.032,
         m["skin"], segs=8)
    ellipsoid("PalmL", (0.040, 0.048, 0.019), tuple(paL), m["skin"], segs=10, rings=4)
    for i, dx in enumerate((-0.027, -0.009, 0.009, 0.027)):
        b = paL + Vector((dx, -0.036, -0.003))
        t = paL + Vector((dx * 1.08, -0.102, -0.006))
        limb("FingerL%d" % i, tuple(b), tuple(t), 0.0115, 0.0092, m["skin"], segs=6)
    leaf("ThumbL", tuple(paL + Vector((0.034, 0.004, 0.002))),
         tuple(paL + Vector((0.068, -0.034, 0.010))), 0.024, 0.020, m["skin"],
         normal=(0, 0, 1))

    # ---------------- right arm (-X): hand on the brass tap lever ----------------
    shR, elR, wrR = ARM_R["shoulder"], ARM_R["elbow"], ARM_R["wrist"]
    _sleeve("R", shR, elR, wrR, m)
    paR = ARM_R["palm"]
    limb("WristR", tuple(wrR), tuple(paR + Vector((-0.010, 0.018, 0.028))), 0.036, 0.032,
         m["skin"], segs=8)
    ellipsoid("PalmR", (0.036, 0.030, 0.044), tuple(paR + Vector((0.004, 0.004, -0.004))),
              m["skin"], segs=10, rings=4)
    ld = (TAP_LEVER_B - TAP_LEVER_A).normalized()
    for i, t in enumerate((0.66, 0.74, 0.82, 0.90)):
        c = TAP_LEVER_A + (TAP_LEVER_B - TAP_LEVER_A) * t
        cuff("FingerR%d" % i, c, ld, 0.020, 0.0085, m["skin"], major_seg=8, minor_seg=4)
    leaf("ThumbR", tuple(paR + Vector((0.024, -0.008, 0.030))),
         tuple(paR + Vector((-0.006, -0.026, 0.010))), 0.024, 0.020, m["skin"],
         normal=(0.3, -1, 0.2))


# ---------------------------------------------------------------------------
# Brass tray + Soma vial + bottle + brass jigger (built in tray-local frame)
# ---------------------------------------------------------------------------


def build_tray(m):
    start = len(_ACTIVE.objects)

    # ---- the tray lathe: shallow dish with raised rim ----
    prof = [(0.0, -0.012), (0.120, -0.012), (0.160, -0.010), (0.176, -0.004),
            (0.183, 0.008), (0.186, 0.020), (0.182, 0.027), (0.175, 0.026),
            (0.169, 0.016), (0.163, 0.006), (0.120, 0.000), (0.0, 0.000)]
    revolve("Tray", prof, m["brass"], segs=22, smooth=True)
    torus("TrayRim", 0.1835, 0.0062, m["brass_hi"], loc=(0.0, 0.0, 0.022),
          major_seg=18, minor_seg=3)
    torus("TrayInlay", 0.121, 0.0028, m["brass_patina"], loc=(0.0, 0.0, 0.0012),
          major_seg=14, minor_seg=3)
    # decorative under-knob
    ellipsoid("TrayFoot", (0.032, 0.032, 0.010), (0.0, 0.0, -0.016), m["brass_patina"],
              segs=8, rings=3)

    # ---- glowing Soma vial (front-right of the tray, nearest the camera) ----
    vx, vy = 0.058, 0.038
    revolve("SomaBody", [(0.0, 0.0), (0.030, 0.0), (0.042, 0.012), (0.045, 0.036),
                         (0.041, 0.056), (0.030, 0.070), (0.023, 0.076)],
            m["cyan"], segs=12, loc=(vx, vy, 0.001), smooth=True)
    revolve("SomaNeck", [(0.022, 0.074), (0.017, 0.084), (0.016, 0.098), (0.020, 0.104)],
            m["cyan_glass"], segs=10, loc=(vx, vy, 0.001), smooth=True)
    limb("SomaCap", (vx, vy, 0.102), (vx, vy, 0.122), 0.021, 0.018, m["brass"],
         segs=10, smooth=False)
    ellipsoid("SomaStopper", (0.010, 0.010, 0.012), (vx, vy, 0.128), m["brass_hi"],
              segs=8, rings=4)
    torus("SomaBand", 0.0275, 0.0045, m["brass"], loc=(vx, vy, 0.079), major_seg=12,
          minor_seg=3)
    torus("SomaBandLow", 0.0415, 0.0040, m["brass_patina"], loc=(vx, vy, 0.055),
          major_seg=12, minor_seg=3)
    torus("SomaBeadRing", 0.0460, 0.0040, m["brass_hi"], loc=(vx, vy, 0.016),
          major_seg=12, minor_seg=3)
    crescent_prism("SomaMoon", vx, 0.034, vy - 0.0435, 0.018, 0.005, m["brass_hi"])
    ellipsoid("SomaMoonGem", (0.0050, 0.0035, 0.0050), (vx + 0.007, vy - 0.0475, 0.036),
              m["cyan_glass"], segs=6, rings=3)

    # ---- dark green bottle with brass collar, cork and a parchment label ----
    bx, by = -0.062, 0.030
    revolve("Bottle", [(0.0, 0.0), (0.030, 0.0), (0.036, 0.008), (0.038, 0.032),
                       (0.037, 0.062), (0.030, 0.084), (0.016, 0.100), (0.013, 0.112),
                       (0.013, 0.132), (0.0, 0.132)],
            m["bottle_glass"], segs=12, loc=(bx, by, 0.001), smooth=True)
    ellipsoid("BottleCork", (0.0115, 0.0115, 0.015), (bx, by, 0.140), m["oak"],
              segs=8, rings=4)
    torus("BottleCollar", 0.0165, 0.0042, m["brass"], loc=(bx, by, 0.128), major_seg=10,
          minor_seg=3)
    torus("BottleBand", 0.0390, 0.0032, m["brass_patina"], loc=(bx, by, 0.096),
          major_seg=12, minor_seg=3)
    wrap_sheet("BottleLabel", [
        (0.034, 0.0384, 0.0384, by),
        (0.060, 0.0390, 0.0390, by),
        (0.086, 0.0378, 0.0378, by),
    ], -64.0, 64.0, 5, 0.003, m["linen"], cx=bx)
    crescent_prism("BottleMoon", bx, 0.060, by - 0.0425, 0.014, 0.004, m["brass_hi"])
    ellipsoid("BottleMoonGem", (0.0040, 0.0030, 0.0040), (bx + 0.0055, by - 0.0455, 0.061),
              m["cyan_glass"], segs=6, rings=3)
    leaf("BottleTag", (bx + 0.020, by - 0.010, 0.112), (bx + 0.044, by - 0.022, 0.070),
         0.024, 0.005, m["linen"], normal=(0.3, -1, 0.2))

    # ---- brass jigger cup with a cyan measure inside ----
    jx, jy = -0.016, -0.090
    revolve("Jigger", [(0.0, 0.0), (0.022, 0.0), (0.030, 0.006), (0.036, 0.050),
                       (0.038, 0.058), (0.036, 0.062), (0.032, 0.060), (0.030, 0.050),
                       (0.023, 0.016), (0.0, 0.014)],
            m["brass_hi"], segs=12, loc=(jx, jy, 0.001), smooth=True)
    revolve("JiggerLiquid", [(0.0, 0.020), (0.026, 0.020), (0.029, 0.030), (0.0, 0.030)],
            m["cyan"], segs=10, loc=(jx, jy, 0.001), smooth=True)
    torus("JiggerHandle", 0.0145, 0.0038, m["brass"], loc=(jx + 0.045, jy, 0.036),
          rot=(math.radians(90), 0, 0), major_seg=8, minor_seg=3)

    # ---- little spill, ring stain and a brass tab token ----
    ellipsoid("Spill", (0.018, 0.011, 0.0045), (0.088, -0.082, 0.005), m["cyan"],
              segs=10, rings=3)
    torus("SpillRing", 0.030, 0.0026, m["cyan_glass"], loc=(0.092, -0.086, 0.0035),
          major_seg=10, minor_seg=3)
    limb("TrayToken", (0.102, 0.058, 0.002), (0.102, 0.058, 0.009), 0.016, 0.014,
         m["brass_hi"], segs=12, smooth=False)
    torus("TrayTokenRim", 0.0115, 0.0022, m["brass_patina"], loc=(0.102, 0.058, 0.010),
          major_seg=8, minor_seg=3)

    # place + tilt the whole tray assembly
    mat = (Matrix.Translation(TRAY_CENTER)
           @ Matrix.Rotation(TRAY_TILT_X, 4, "X")
           @ Matrix.Rotation(TRAY_TILT_Y, 4, "Y"))
    _xform_from(start, mat)


# ---------------------------------------------------------------------------
# Head: broad, stubbled, wry face under a brass half-mask + hood
# ---------------------------------------------------------------------------


def build_head(m):
    start = len(_ACTIVE.objects)

    # ---- skull volumes (local: face = -Y) ----
    ellipsoid("Cranium", (0.081, 0.093, 0.099), (0.0, 0.014, 0.018), m["skin"],
              segs=14, rings=6)
    ellipsoid("Jaw", (0.064, 0.064, 0.058), (0.0, -0.012, -0.050), m["skin"],
              segs=12, rings=5)
    ellipsoid("Chin", (0.031, 0.027, 0.026), (0.0, -0.050, -0.096), m["skin"],
              segs=10, rings=4)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("Jowl" + side, (0.026, 0.026, 0.030), (sgn * 0.040, -0.036, -0.058),
                  m["skin"], segs=10, rings=4)
        ellipsoid("Cheek" + side, (0.024, 0.018, 0.024), (sgn * 0.050, -0.046, -0.014),
                  m["skin"], segs=10, rings=4)
        ellipsoid("Ear" + side, (0.012, 0.020, 0.030), (sgn * 0.078, 0.008, 0.010),
                  m["skin"], segs=8, rings=4)
        ellipsoid("EarInset" + side, (0.006, 0.012, 0.018), (sgn * 0.082, 0.004, 0.010),
                  m["skin_shadow"], segs=6, rings=3)

    # ---- nose ----
    leaf("NoseBridge", (0.0, -0.081, 0.038), (0.0, -0.106, 0.002), 0.022, 0.026,
         m["skin"], normal=(0, -1, 0.1))
    leaf("NoseTip", (0.0, -0.098, 0.000), (0.0, -0.138, -0.024), 0.034, 0.034,
         m["skin"], normal=(0, -1, 0.1))
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("NoseWing" + side, (0.012, 0.013, 0.011), (sgn * 0.014, -0.116, -0.024),
                  m["skin"], segs=8, rings=3)
        ellipsoid("Nostril" + side, (0.005, 0.006, 0.004), (sgn * 0.010, -0.126, -0.031),
                  m["skin_shadow"], segs=6, rings=3)

    # ---- waxed curled moustache, wry mouth with a brass tooth, pointed goatee ----
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("Moustache" + side, (sgn * 0.008, -0.109, -0.040),
             (sgn * 0.054, -0.090, -0.030), 0.026, 0.020, m["hair"],
             normal=(0, -1, 0.15))
        leaf("MoustacheCurl" + side, (sgn * 0.052, -0.091, -0.031),
             (sgn * 0.070, -0.084, -0.014), 0.013, 0.013, m["hair"],
             normal=(0, -1, 0.1))
        leaf("Sideburn" + side, (sgn * 0.072, -0.028, 0.022),
             (sgn * 0.062, -0.028, -0.036), 0.020, 0.018, m["hair"],
             normal=(sgn * 0.4, -1, 0))
        leaf("GoateeSide" + side, (sgn * 0.024, -0.066, -0.084),
             (sgn * 0.014, -0.060, -0.118), 0.028, 0.024, m["hair"],
             normal=(sgn * 0.2, -1, 0))
    leaf("Goatee", (0.0, -0.074, -0.082), (0.004, -0.068, -0.136), 0.050, 0.034,
         m["hair"], normal=(0, -1, 0.15))
    leaf("MouthLine", (-0.026, -0.0935, -0.063), (0.030, -0.090, -0.058), 0.007, 0.010,
         m["skin_shadow"], normal=(0, -1, 0))
    leaf("Smirk", (0.028, -0.090, -0.059), (0.042, -0.083, -0.049), 0.008, 0.009,
         m["skin_shadow"], normal=(0, -1, 0.1))
    ellipsoid("LowerLip", (0.018, 0.007, 0.006), (0.001, -0.0905, -0.0715), m["skin"],
              segs=8, rings=3)
    ellipsoid("BrassTooth", (0.0045, 0.0035, 0.0055), (0.018, -0.0955, -0.0615),
              m["brass_hi"], segs=6, rings=3)

    # ---- brass half-mask: contoured band over brow, eyes, upper cheeks ----
    wrap_sheet("Mask", [
        (0.030, 0.088, 0.095, 0.008),
        (0.044, 0.091, 0.099, 0.008),
        (0.064, 0.091, 0.099, 0.008),
        (0.082, 0.086, 0.096, 0.008),
    ], -80.0, 80.0, 13, 0.011, m["brass"], bulge=1.0)
    ellipse_band("MaskCirclet", 0.089, 0.097, 0.0060, m["brass_hi"], loc=(0.0, 0.008, 0.084),
                 major_seg=16, minor_seg=3)
    # nose guard running down the bridge
    leaf("MaskNoseGuard", (0.0, -0.097, 0.084), (0.0, -0.122, 0.026), 0.028, 0.021,
         m["brass"], normal=(0, -1, 0.2))
    ellipsoid("MaskNoseTip", (0.012, 0.010, 0.013), (0.0, -0.121, 0.023), m["brass_hi"],
              segs=8, rings=4)
    # forehead stud
    ellipsoid("MaskBrowStud", (0.009, 0.007, 0.010), (0.0, -0.104, 0.078), m["brass_hi"],
              segs=8, rings=3)

    for sgn, side in ((1, "L"), (-1, "R")):
        # dark almond eye slits set over the mask, with a cyan-glass glint
        leaf("EyeSlit" + side, (sgn * 0.014, -0.094, 0.046),
             (sgn * 0.067, -0.062, 0.058), 0.024, 0.012, m["charcoal_dark"],
             normal=(sgn * 0.25, -1, 0.1))
        ellipsoid("EyeIris" + side, (0.0085, 0.0045, 0.0080),
                  (sgn * 0.036, -0.089, 0.052), m["cyan_glass"], segs=8, rings=3)
        ellipsoid("EyePupil" + side, (0.0035, 0.0025, 0.0050),
                  (sgn * 0.036, -0.0925, 0.052), m["charcoal_dark"], segs=6, rings=3)
        # raised brass brow ridge above each slit
        leaf("BrowRidge" + side, (sgn * 0.012, -0.096, 0.070),
             (sgn * 0.070, -0.062, 0.080), 0.014, 0.014, m["brass_hi"],
             normal=(sgn * 0.25, -1, 0.15))
        # cheek guard wing sweeping down toward the jaw
        leaf("CheekGuard" + side, (sgn * 0.074, -0.046, 0.030),
             (sgn * 0.044, -0.084, -0.014), 0.036, 0.020, m["brass"],
             normal=(sgn * 0.45, -1, 0.1))
        ellipsoid("MaskRivetA" + side, (0.0065, 0.0050, 0.0065),
                  (sgn * 0.085, -0.034, 0.060), m["brass_hi"], segs=6, rings=3)
        ellipsoid("MaskRivetB" + side, (0.0055, 0.0045, 0.0055),
                  (sgn * 0.084, -0.032, 0.041), m["brass_hi"], segs=6, rings=3)
        # mask tie cord disappearing back under the hood
        tube("MaskTie" + side, [(sgn * 0.086, -0.030, 0.062),
                                (sgn * 0.089, -0.004, 0.064),
                                (sgn * 0.089, 0.022, 0.062)], 0.0035, m["leather"], sides=5)
        # dark fringe locks escaping at the temples
        leaf("Fringe" + side, (sgn * 0.070, -0.060, 0.082),
             (sgn * 0.084, -0.052, 0.030), 0.020, 0.014, m["hair"],
             normal=(sgn * 0.5, -1, 0.1))

    # place the head: nod, tilt toward the tray, yaw slightly toward the camera
    m_head = (Matrix.Translation(HEAD_CENTER)
              @ Matrix.Rotation(HEAD_YAW, 4, "Z")
              @ Matrix.Rotation(HEAD_ROLL, 4, "Y")
              @ Matrix.Rotation(HEAD_NOD, 4, "X"))
    _xform_from(start, m_head)

    # ---- neck + oxblood neckerchief knotted at the throat ----
    limb("Neck", (0.034, 0.008, 1.455), (0.038, -0.055, 1.575), 0.070, 0.058,
         m["skin"], segs=12)
    limb("NeckBase", (0.036, 0.012, 1.430), (0.036, -0.005, 1.490), 0.080, 0.072,
         m["skin_shadow"], segs=12)
    ellipse_band("Neckerchief", 0.090, 0.085, 0.022, m["oxblood"],
                 loc=(0.036, -0.030, 1.515), major_seg=14, minor_seg=4)
    ellipsoid("NeckerKnot", (0.024, 0.018, 0.024), (0.086, -0.104, 1.508), m["oxblood"],
              segs=10, rings=4)
    leaf("NeckerTailA", (0.088, -0.108, 1.500), (0.110, -0.150, 1.416), 0.046, 0.016,
         m["oxblood"], normal=(0, -1, 0.1))
    leaf("NeckerTailB", (0.080, -0.108, 1.498), (0.094, -0.170, 1.430), 0.036, 0.014,
         m["oxblood_dark"], normal=(0.15, -1, 0.1))


# ---------------------------------------------------------------------------
# Hood, shoulder cowl and Nocturne badge
# ---------------------------------------------------------------------------


def build_hood(m):
    # open-front hood wrapping the sides and back of the head
    wrap_sheet("HoodBack", HOOD_ROWS, 42.0, 318.0, 12, 0.020, m["charcoal"],
               cx=HOOD_CX, bulge=1.0)
    # closed crown that forms the deep brow overhang
    loft("HoodCrown", [
        (1.700, 0.172, 0.168, 0.038, 0.036, 0.96),
        (1.740, 0.170, 0.170, 0.038, 0.026, 0.96),
        (1.775, 0.156, 0.160, 0.038, 0.020, 0.97),
        (1.805, 0.124, 0.132, 0.038, 0.028, 0.98),
        (1.828, 0.078, 0.086, 0.038, 0.046, 0.99),
        (1.843, 0.030, 0.036, 0.038, 0.064, 1.00),
        (1.848, 0.000, 0.000, 0.038, 0.076, 1.00),
    ], m["charcoal"], segs=18, e=0.96)
    # rolled oxblood hood rim + brass piping around the face opening
    ex = HOOD_RIM_EX
    ey = HOOD_RIM_EY
    ez = ex.cross(ey).normalized()
    torus_axes("HoodRim", HOOD_RIM_CENTER, ex, ey, ez, 1.0, 0.0175, m["oxblood"],
               major_seg=22, minor_seg=5)
    torus_axes("HoodRimPipe", HOOD_RIM_CENTER + ez * 0.014, ex * 0.97, ey * 0.97,
               ez, 1.0, 0.0050, m["brass"], major_seg=18, minor_seg=4)
    # drooping hood point at the back
    leaf("HoodPeak", (0.038, 0.105, 1.820), (0.038, 0.238, 1.706), 0.088, 0.052,
         m["charcoal"], normal=(0, -0.25, 1.0))
    leaf("HoodPeakTrim", (0.038, 0.170, 1.768), (0.038, 0.236, 1.712), 0.030, 0.030,
         m["oxblood_dark"], normal=(0, -0.25, 1.0))


def build_mantle(m):
    wrap_sheet("Mantle", MANTLE_ROWS, MANTLE_A0, MANTLE_A1, 13, 0.024, m["charcoal"],
               cx=0.0, bulge=1.02)
    # oxblood lining strip peeking below the charcoal hem
    wrap_sheet("MantleLining", [
        (1.352, 0.334, 0.214, 0.008),
        (1.330, 0.326, 0.210, 0.007),
    ], 31.0, 329.0, 13, 0.018, m["oxblood_dark"], bulge=1.02)
    # brass hem piping following the mantle arc
    pts = []
    for i in range(13):
        f = i / 12.0
        a = math.radians(MANTLE_A0 + (MANTLE_A1 - MANTLE_A0) * f)
        pts.append((0.338 * math.sin(a), 0.009 - 0.217 * math.cos(a), 1.353))
    tube("MantleTrim", pts, 0.0065, m["brass_patina"], sides=4)
    for i, a_deg in enumerate((52.0, 86.0, 120.0, 240.0, 272.0, 308.0)):
        a = math.radians(a_deg)
        x = 0.338 * math.sin(a)
        y = 0.009 - 0.217 * math.cos(a)
        ellipsoid("MantleStud%d" % i, (0.0085, 0.0060, 0.0110), (x, y, 1.372),
                  m["cyan_glass"], segs=6, rings=3)

    # Nocturne crescent badge pinned to the wearer's left breast of the cowl
    a = math.radians(40.0)
    bx = 0.330 * math.sin(a) * 1.02
    by = 0.011 - 0.211 * math.cos(a) * 1.02
    bz = 1.405
    nrm = Vector((math.sin(a), -math.cos(a), 0.0)).normalized()
    c0 = Vector((bx, by, bz)) + nrm * 0.010
    limb("MantleBadge", tuple(c0), tuple(c0 + nrm * 0.016), 0.030, 0.026, m["brass"],
         segs=10, smooth=False)
    torus_axes("MantleBadgeRim", c0 + nrm * 0.018,
               Vector((0.026, 0, 0)) + nrm.cross(Vector((0, 0, 1))) * 0.008,
               Vector((0, 0, 0.026)), nrm, 1.0, 0.0050, m["brass_hi"],
               major_seg=10, minor_seg=3)
    ellipsoid("MantleBadgeGem", (0.0085, 0.0055, 0.0100), tuple(c0 + nrm * 0.022),
              m["cyan"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Assemble the character
# ---------------------------------------------------------------------------


def build_tapster():
    global _ACTIVE
    m = make_materials_tapster()
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("TAP", col, m)

    build_boots_legs(m)
    build_cassock(m)
    build_apron(m)
    build_belt(m)
    build_coin_pouch(m)
    build_keys(m)
    build_corkscrew(m)
    build_cask(m)
    build_arms(m)
    build_tray(m)
    build_head(m)
    build_hood(m)
    build_mantle(m)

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




# ---------------------------------------------------------------------------
# Manifest assembly + main
# ---------------------------------------------------------------------------


def _group_top(objects, prefixes):
    sel = [o for o in objects if o.name.replace("GEO-CH-TAP-", "").startswith(prefixes)]
    if not sel:
        return None
    return round(max(pt.z for pt in world_points(sel)), 4)


def main():
    started = time.time()
    scene = reset_scene()
    print("TAPSTER_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_tapster()
    bpy.context.view_layer.update()

    # Deterministic height gate: keep the natural build if it already sits in
    # the briefed 1.72-1.82 m band, otherwise scale uniformly about the ground.
    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (1.72 <= raw_height <= 1.82):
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
        reverse=True)[:8]
    print("TOP_OBJECTS", [(round(z, 4), n) for z, n in top_objs])

    hood_top = _group_top(ctx.objects, ("HoodCrown",))
    hood_peak_top = _group_top(ctx.objects, ("HoodPeak",))
    tray_top = _group_top(ctx.objects, ("Tray", "Soma", "Bottle", "Jigger", "Spill"))
    vial_top = _group_top(ctx.objects, ("Soma",))
    cask_top = _group_top(ctx.objects, ("Cask", "Tap", "Drip"))
    kerchief_top = _group_top(ctx.objects, ("Necker",))
    print("PROP_TOPS", "hood=" + str(hood_top), "tray=" + str(tray_top),
          "vial=" + str(vial_top), "cask=" + str(cask_top))

    height_note = (
        "Overall height measured from bounds: %.3f m (ground z=0.0 to the top of the "
        "hood crown, top object %s; the hood's drooping peak reaches z=%s m). The tray and its "
        "vial/bottle reach z=%s m (vial crown %s m), the hip cask tops out at z=%s m - "
        "all below the hood, so the hood crown is the overall top."
        % (height, top_objs[0][1].replace("GEO-CH-TAP-", ""), hood_peak_top, tray_top,
           vial_top, cask_top)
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
            "trayTopZ": tray_top,
            "somaVialTopZ": vial_top,
            "caskTapTopZ": cask_top,
            "neckerchiefTopZ": kerchief_top,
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
                    "script_file='scripts/blender/nocturne_tapster.py', "
                    "preload='workflow.audit', workdir='<repo>', "
                    "outdir='artifacts/blender-tapster')")
    manifest = {
        "assetFamily": "civic_characters",
        "asset": ASSET,
        "title": TITLE,
        "generator": "scripts/blender/nocturne_tapster.py",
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
        "character": char_entry,
        "characters": {"tapster": char_entry},
        "sceneAudit": scene_brief,
        "auditSummary": {
            "characterMeshPass": char_entry["auditVerdict"] == "pass",
            "sceneVerdict": (scene_brief or {}).get("state"),
            "sceneIncludesStudio": True,
            "auditApi": "workflow.audit (K.api) -> mesh{objects, self_intersect:true} + scene{summary_only:true, self_intersect:true}",
            "auditScopeNote": "mesh audit is per closed shell; rigid parts are separate closed objects that overlap at joints by design (same convention as scripts/blender/civic_characters.py and magister_generis.py). boundary/nonmanifold/degenerate/self-intersection/normals checks are per mesh object, not inter-object interference.",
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
            "Stylised, low/mid-poly original character interpretation: the source plate shows the Nocturne tavern interior and its hooded oxblood-robed staff rather than a single portrait, so the Tapster is built from the brief plus the plate's palette and architecture (hooded staff, oxblood, brass, cyan Soma glass, copper still).",
            "Static display model: no skeleton, rig or animation. Posed rigid parts only.",
            "No UVs or textures: all materials are Principled BSDF colour/metallic/roughness with sparing emission (emissive values and factors only, no texture maps).",
            "Rigid shells overlap at joints (shoulder/hip/neck/cuff overlaps, palm under the tray, fingers around the tap lever, straps behind the belt) by design; audit_mesh checks each mesh object's topology, not inter-object interference.",
            "Preview renders include a studio floor/backdrop/lights that are NOT part of the exported GLB.",
            "Soma is a fictional in-game compound: the glowing cyan vial, the tap drip and the jigger measure are stylised emissive props only - no real substance, recipe, dosage or instructions are depicted or implied.",
            "No body horror, no children, no nudity: the model is the Tapster alone with tray, bottle, cask, keys, corkscrew and coin pouch.",
        ],
        "rebuild": {
            "tool": rebuild_tool,
            "deterministic": "fixed constants only - no random seeds, network or wall-clock values affect geometry, materials or exported files",
            "draftEnv": "TAPSTER_DRAFT=1 renders an 800 px / 24-sample preview while iterating; the delivery run omits it (1200 px, 64 samples)",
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
