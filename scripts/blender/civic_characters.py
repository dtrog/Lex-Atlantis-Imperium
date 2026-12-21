"""Build the three civic character display models and their review renders.

Characters (static, rig-less display models; Blender Z-up, metres, facing -Y):
  * EXAMINATOR-III  -> public/models/examinator_iii.glb   (source: portrait_examinator.jpg)
  * Veteran Citizen -> public/models/civic_citizen.glb    (source: portrait_citizen_hero_1796062837927.jpg)
  * Markus Vellus   -> public/models/markus_vellus.glb    (source: portrait_markus_vellus_1796062837862.jpg)

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/civic_characters.py",
                preload="workflow.audit", workdir=<repo>,
                outdir="artifacts/blender-characters")

The generator is deterministic (no randomness, no network, geometry is a pure
function of the constants in this file).  Every mesh object is a closed manifold
shell named GEO-CH-...; rigid parts overlap at joints by design (like the
Civic Quarter kit), while every single mesh is watertight, consistently
outward-facing and free of self-intersections.  The audit API is called from
the same job (preload `workflow.audit`).  No skeleton / rig / animation is
authored: these are static display models.

Set CIVIC_CHAR_ONLY=examinator|civilian|markus in the job env to build just one
character while iterating (the final delivery run builds all three).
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
OUT_BLEND = ROOT / "scripts" / "blender" / "civic_characters.blend"
OUT_MANIFEST = ROOT / "docs" / "blender" / "civic_characters_manifest.json"

for _d in (OUT_MODELS, OUT_PREVIEWS, OUT_BLEND.parent, OUT_MANIFEST.parent):
    _d.mkdir(parents=True, exist_ok=True)

PREVIEW_SIZE = 1200
EEVEE_SAMPLES = 64
RGB16 = "%02x%02x%02x"

CHARACTER_SPECS = {
    "examinator": {
        "asset": "examinator_iii",
        "title": "EXAMINATOR-III",
        "collection": "COL_CH_EXAMINATOR",
        "glb": "public/models/examinator_iii.glb",
        "preview": "docs/visuals/character_examinator_preview.png",
        "sourceArt": "src/assets/images/portrait_examinator.jpg",
        "targetHeightM": 2.15,
        "cameraDirection": (0.36, -1.0, 0.30),
        "cameraLens": 62.0,
        "cameraMargin": 1.06,
        "lookingAtHeight": 1.48,
    },
    "citizen": {
        "asset": "civic_citizen",
        "title": "Veteran Citizen",
        "collection": "COL_CH_CITIZEN",
        "glb": "public/models/civic_citizen.glb",
        "preview": "docs/visuals/character_citizen_preview.png",
        "sourceArt": "src/assets/images/portrait_citizen_hero_1796062837927.jpg",
        "targetHeightM": 1.85,
        "cameraDirection": (-0.34, -1.0, 0.27),
        "cameraLens": 62.0,
        "cameraMargin": 1.06,
        "lookingAtHeight": 1.25,
    },
    "markus": {
        "asset": "markus_vellus",
        "title": "Markus Vellus, Shadow Chancellor",
        "collection": "COL_CH_MARKUS",
        "glb": "public/models/markus_vellus.glb",
        "preview": "docs/visuals/character_markus_preview.png",
        "sourceArt": "src/assets/images/portrait_markus_vellus_1796062837862.jpg",
        "targetHeightM": 1.85,
        "cameraDirection": (0.34, -1.0, 0.27),
        "cameraLens": 62.0,
        "cameraMargin": 1.06,
        "lookingAtHeight": 1.25,
    },
}


def _only():
    raw = os.environ.get("CIVIC_CHAR_ONLY", "").strip().lower()
    if not raw:
        return set(CHARACTER_SPECS.keys())
    if raw in ("civilian", "civic_citizen"):
        raw = "citizen"
    return {raw} & set(CHARACTER_SPECS.keys()) or set(CHARACTER_SPECS.keys())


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
              mat_bone, segs=14, rings=6)
    jaw = [(-0.036, -0.022), (0.036, -0.022), (0.028, -0.072), (0.014, -0.082),
           (-0.014, -0.082), (-0.028, -0.072)]
    prism(label + "-Jaw", [(cx + u * s, cz + v * s) for u, v in jaw], 0.056 * s, mat_bone,
          origin=(0, cy + 0.002 * s, 0))
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        ellipsoid("%s-Socket%s" % (label, side), (0.015 * s, 0.011 * s, 0.018 * s),
                  (cx + sgn * 0.021 * s, cy - 0.032 * s, cz + 0.010 * s), mat_socket, segs=10, rings=4)
    prism(label + "-Nose", [(cx - 0.008 * s, cz - 0.010 * s), (cx + 0.008 * s, cz - 0.010 * s),
                            (cx, cz - 0.030 * s)], 0.012 * s, mat_socket, origin=(0, cy - 0.034 * s, 0))
    for i, dx in enumerate((-0.015, 0.0, 0.015)):
        box("%s-Tooth%d" % (label, i), (0.007 * s, 0.010 * s, 0.020 * s),
            (cx + dx * s, cy - 0.026 * s, cz - 0.060 * s), mat_socket, bevel=0.002 * s)
    if rim_mat is not None:
        torus(label + "-Rim", 0.060 * s, 0.010 * s, rim_mat,
              loc=(cx, cy - 0.018 * s, cz + 0.002 * s), rot=(math.radians(90), 0, 0),
              major_seg=18, minor_seg=5)


def rivet(label, center, radius, mat, *, segs=8, rings=4):
    return ellipsoid(label, (radius, radius * 0.8, radius), center, mat, segs=segs, rings=rings)


# ---------------------------------------------------------------------------
# EXAMINATOR-III
# ---------------------------------------------------------------------------


def make_materials_examinator():
    return {
        "steel": _new_material("MAT-CH-EXA-Steel", (0.030, 0.034, 0.046), 0.86, 0.37),
        "steel_hi": _new_material("MAT-CH-EXA-SteelLight", (0.078, 0.090, 0.120), 0.88, 0.31),
        "gold": _new_material("MAT-CH-EXA-Gold", (0.72, 0.42, 0.085), 0.95, 0.24),
        "gold_deep": _new_material("MAT-CH-EXA-GoldDeep", (0.35, 0.185, 0.045), 0.90, 0.36),
        "crimson": _new_material("MAT-CH-EXA-Crimson", (0.22, 0.010, 0.022), 0.0, 0.74),
        "crimson_dark": _new_material("MAT-CH-EXA-CrimsonDark", (0.080, 0.004, 0.010), 0.0, 0.86),
        "leather": _new_material("MAT-CH-EXA-Leather", (0.024, 0.021, 0.022), 0.0, 0.66),
        "under": _new_material("MAT-CH-EXA-Under", (0.016, 0.018, 0.024), 0.15, 0.78),
        "cyan": _new_material("MAT-CH-EXA-Cyan", (0.02, 0.58, 0.80), 0.05, 0.22,
                              emission=(0.07, 0.76, 1.0), emission_strength=4.8),
        "ruby": _new_material("MAT-CH-EXA-Ruby", (0.55, 0.015, 0.015), 0.1, 0.20,
                              emission=(1.0, 0.08, 0.04), emission_strength=1.8),
    }


def build_examinator():
    global _ACTIVE
    m = make_materials_examinator()
    col = new_collection("COL_CH_EXAMINATOR")
    _ACTIVE = Ctx("EXA", col, m)

    # ---------------- legs & boots ----------------
    for sgn in (-1, 1):
        cx = 0.165 * sgn
        side = "L" if sgn > 0 else "R"
        box("EXA-Sole-" + side, (0.175, 0.32, 0.035), (cx, -0.065, 0.0175), m["under"], bevel=0.010)
        box("EXA-Boot-" + side, (0.155, 0.29, 0.115), (cx, -0.060, 0.085), m["leather"], bevel=0.030)
        ellipsoid("EXA-ToeCap-" + side, (0.078, 0.10, 0.062), (cx, -0.185, 0.075), m["steel_hi"],
                  segs=14, rings=6)
        leaf("EXA-ToeTrim-" + side, (cx, -0.245, 0.118), (cx, -0.13, 0.134), 0.055, 0.02,
             m["gold"], normal=(0, -0.5, 1.0))
        loft("EXA-Greave-" + side, [
            (0.10, 0.088, 0.100, cx, -0.010), (0.20, 0.095, 0.105, cx, -0.005),
            (0.34, 0.107, 0.118, cx, 0.000), (0.46, 0.112, 0.128, cx, 0.005),
            (0.51, 0.108, 0.122, cx, 0.005)], m["steel"], segs=12, e=0.9)
        leaf("EXA-ShinRidge-" + side, (cx, -0.108, 0.18), (cx, -0.128, 0.485), 0.085, 0.030,
             m["steel_hi"], normal=(0, -1, 0))
        leaf("EXA-ShinTrim-" + side, (cx, -0.130, 0.435), (cx, -0.142, 0.505), 0.070, 0.022,
             m["gold"], normal=(0, -1, 0))
        ellipse_band("EXA-AnkleBand-" + side, 0.101, 0.109, 0.016, m["gold_deep"],
                     loc=(cx, -0.005, 0.135), major_seg=14, minor_seg=5)
        ellipsoid("EXA-Knee-" + side, (0.088, 0.090, 0.085), (cx, -0.045, 0.555), m["steel_hi"],
                  segs=14, rings=6)
        limb("EXA-KneeBoss-" + side, (cx, -0.120, 0.555), (cx, -0.158, 0.555), 0.036, 0.026,
             m["gold"], segs=12, smooth=False)
        leaf("EXA-KneeFin-" + side, (cx, -0.108, 0.615), (cx, -0.098, 0.700), 0.060, 0.028,
             m["gold"], normal=(0, -1, 0))
        loft("EXA-Thigh-" + side, [
            (0.50, 0.100, 0.108, cx, 0.000), (0.62, 0.122, 0.128, cx, 0.005),
            (0.80, 0.137, 0.143, cx, 0.008), (0.93, 0.132, 0.143, cx, 0.010),
            (0.99, 0.118, 0.132, cx, 0.010)], m["under"], segs=12, e=0.92)

    loft("EXA-Pelvis", [
        (0.885, 0.180, 0.130, 0.0, 0.010), (0.96, 0.198, 0.144, 0.0, 0.010),
        (1.02, 0.196, 0.140, 0.0, 0.008)], m["under"], segs=18, e=0.9)

    # ---------------- cuirass & waist ----------------
    loft("EXA-Cuirass", [
        (0.985, 0.190, 0.132, 0.0, 0.008, 0.90), (1.030, 0.200, 0.142, 0.0, 0.008, 0.88),
        (1.100, 0.212, 0.152, 0.0, 0.006, 0.86), (1.200, 0.252, 0.178, 0.0, 0.002, 0.86),
        (1.320, 0.322, 0.204, 0.0, 0.000, 0.86), (1.430, 0.362, 0.214, 0.0, 0.000, 0.86),
        (1.510, 0.358, 0.202, 0.0, 0.000, 0.86), (1.575, 0.300, 0.172, 0.0, 0.004, 0.90),
        (1.625, 0.195, 0.132, 0.0, 0.008, 0.95), (1.660, 0.125, 0.105, 0.0, 0.010, 1.0)],
        m["steel"], segs=22, e=0.86)

    loft("EXA-AbBand0", [(1.070, 0.228, 0.166, 0.0, 0.006), (1.098, 0.236, 0.172, 0.0, 0.005),
                         (1.126, 0.246, 0.180, 0.0, 0.004)], m["steel_hi"], segs=22, e=0.86)
    loft("EXA-AbBand1", [(1.150, 0.252, 0.183, 0.0, 0.002), (1.182, 0.266, 0.191, 0.0, 0.002),
                         (1.212, 0.280, 0.198, 0.0, 0.000)], m["steel_hi"], segs=22, e=0.86)

    # belt + buckle
    loft("EXA-Belt", [(0.984, 0.207, 0.148, 0.0, 0.008), (1.010, 0.216, 0.154, 0.0, 0.008),
                      (1.048, 0.211, 0.150, 0.0, 0.008)], m["gold_deep"], segs=22, e=0.87)
    limb("EXA-Buckle", (0.0, -0.142, 1.018), (0.0, -0.176, 1.018), 0.056, 0.050, m["gold"],
         segs=18, smooth=False)
    torus("EXA-BuckleRim", 0.046, 0.011, m["gold_deep"], loc=(0.0, -0.180, 1.018),
          rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=5)
    ellipsoid("EXA-BuckleBoss", (0.024, 0.016, 0.024), (0.0, -0.186, 1.018), m["ruby"],
              segs=12, rings=5)

    # tassets around the hips
    tassets = [
        ("FL", (0.225, -0.110, 1.000), (0.268, -0.145, 0.790), (0.58, -0.82, 0.0), "steel"),
        ("FR", (-0.225, -0.110, 1.000), (-0.268, -0.145, 0.790), (-0.58, -0.82, 0.0), "steel"),
        ("SL", (0.255, -0.060, 1.000), (0.300, -0.070, 0.800), (0.55, -0.84, 0.0), "steel"),
        ("SR", (-0.255, -0.060, 1.000), (-0.300, -0.070, 0.800), (-0.55, -0.84, 0.0), "steel"),
        ("BL", (0.125, 0.150, 1.000), (0.140, 0.195, 0.810), (0.3, 0.95, 0.0), "steel"),
        ("BR", (-0.125, 0.150, 1.000), (-0.140, 0.195, 0.810), (-0.3, 0.95, 0.0), "steel"),
    ]
    for tag, base, tip, nrm, key in tassets:
        leaf("EXA-Tasset" + tag, base, tip, 0.165, 0.042, m[key], normal=nrm)
        v = Vector(tip) - Vector(base)
        leaf("EXA-TassetTrim" + tag, Vector(base) + v * 0.70, Vector(base) + v * 0.98,
             0.115, 0.030, m["gold"], normal=nrm)

    # front tabard
    ribbon("EXA-Tabard", [(0.0, -0.158, 1.005), (0.0, -0.182, 0.870), (0.0, -0.198, 0.730),
                          (0.0, -0.205, 0.610)], [0.180, 0.205, 0.225, 0.240], 0.032,
           m["crimson"], normal=(0, -1, 0))
    ribbon("EXA-TabardTrim", [(0.0, -0.211, 0.640), (0.0, -0.213, 0.585)],
           [0.240, 0.246], 0.035, m["gold_deep"], normal=(0, -1, 0))
    leaf("EXA-TabardMark", (0.0, -0.236, 0.80), (0.0, -0.240, 0.90), 0.060, 0.020, m["gold"],
         normal=(0, -1, 0))

    # chest eagle (large, crisp heraldic read)
    gold_eagle("EXA-ChestEagle", (0.0, -0.228, 1.305), 0.92, m["gold"], m["gold_deep"], m["steel"])
    # gold chain swag across the chest, under the cowl
    chain("EXA-ChestChain", [(-0.226, -0.214, 1.505), (-0.140, -0.246, 1.455), (0.0, -0.254, 1.432),
                             (0.140, -0.246, 1.455), (0.226, -0.214, 1.505)], m["gold"],
          major=0.020, minor=0.006, spacing=0.033, major_seg=8, minor_seg=4)
    # shoulder clasp / medallion (character's right = -X)
    limb("EXA-Clasp", (-0.226, -0.188, 1.512), (-0.226, -0.234, 1.512), 0.062, 0.056,
         m["gold"], segs=18, smooth=False)
    torus("EXA-ClaspRim", 0.052, 0.012, m["gold_deep"], loc=(-0.226, -0.238, 1.512),
          rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=5)
    limb("EXA-ClaspBoss", (-0.226, -0.234, 1.512), (-0.226, -0.254, 1.512), 0.028, 0.020,
         m["gold_deep"], segs=12, smooth=False)
    ellipsoid("EXA-ClaspGem", (0.018, 0.012, 0.018), (-0.226, -0.260, 1.512), m["ruby"],
              segs=10, rings=4)
    limb("EXA-ClaspL", (0.226, -0.180, 1.500), (0.226, -0.222, 1.500), 0.044, 0.040,
         m["gold"], segs=16, smooth=False)
    torus("EXA-ClaspRimL", 0.036, 0.010, m["gold_deep"], loc=(0.226, -0.226, 1.500),
          rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=5)

    # ---------------- cowl, cloak, tabard ----------------
    wrap_sheet("EXA-Cowl", [
        (1.735, 0.135, 0.122, 0.012), (1.690, 0.230, 0.170, 0.012),
        (1.640, 0.315, 0.212, 0.008), (1.590, 0.350, 0.228, 0.008),
        (1.545, 0.330, 0.220, 0.010)], 26, 334, 17, 0.040, m["crimson"], bulge=1.035)
    cowl_trim_pts = []
    for a_deg in range(30, 331, 12):
        ar = math.radians(a_deg)
        cowl_trim_pts.append((0.330 * math.sin(ar) * 1.04, 0.011 - 0.220 * math.cos(ar) * 1.04, 1.552))
    tube("EXA-CowlTrim", cowl_trim_pts, 0.011, m["gold_deep"], sides=5)
    leaf("EXA-CowlDrapeL", (0.292, -0.110, 1.600), (-0.050, -0.262, 1.462), 0.160, 0.040,
         m["crimson"], normal=(0, -1, 0.15))
    leaf("EXA-CowlDrapeR", (-0.292, -0.110, 1.600), (0.050, -0.262, 1.462), 0.160, 0.040,
         m["crimson_dark"], normal=(0, -1, 0.15))
    leaf("EXA-CowlDrapeTrim", (0.252, -0.160, 1.560), (0.0, -0.279, 1.455), 0.022, 0.026,
         m["gold_deep"], normal=(0, -1, 0.15))

    wrap_sheet("EXA-Cloak", [
        (1.640, 0.360, 0.230, 0.000), (1.450, 0.400, 0.268, 0.020),
        (1.150, 0.425, 0.300, 0.040), (0.800, 0.470, 0.330, 0.070),
        (0.450, 0.520, 0.360, 0.110), (0.180, 0.565, 0.380, 0.150)],
        72, 288, 13, 0.036, m["crimson"], bulge=1.04)
    wrap_sheet("EXA-CloakHem", [
        (0.235, 0.580, 0.393, 0.148), (0.175, 0.586, 0.397, 0.153)],
        73, 287, 13, 0.046, m["gold_deep"])
    wrap_sheet("EXA-CloakFoldA", [
        (1.50, 0.398, 0.262, 0.022), (1.10, 0.432, 0.302, 0.046), (0.70, 0.480, 0.335, 0.082),
        (0.30, 0.550, 0.372, 0.135)], 122, 138, 5, 0.060, m["crimson_dark"], bulge=1.10)
    wrap_sheet("EXA-CloakFoldB", [
        (1.50, 0.398, 0.262, 0.022), (1.10, 0.432, 0.302, 0.046), (0.70, 0.480, 0.335, 0.082),
        (0.30, 0.550, 0.372, 0.135)], 222, 238, 5, 0.060, m["crimson_dark"], bulge=1.10)

    # ---------------- arms ----------------
    # character's right arm (-X): relaxed, fist near hip
    arm_r = {"shoulder": (-0.415, 0.000, 1.555), "elbow": (-0.530, -0.035, 1.300),
             "wrist": (-0.470, -0.150, 1.075), "hand": (-0.452, -0.172, 1.010)}
    arm_l = {"shoulder": (0.415, 0.000, 1.555), "elbow": (0.565, -0.020, 1.360),
             "wrist": (0.640, -0.085, 1.290), "hand": (0.648, -0.100, 1.235)}
    for tag, arm, sgn in (("R", arm_r, -1), ("L", arm_l, 1)):
        sh, el, wr, hd = (Vector(arm[k]) for k in ("shoulder", "elbow", "wrist", "hand"))
        limb("EXA-UpperArm" + tag, sh, el, 0.084, 0.072, m["under"], segs=10)
        d = (el - sh).normalized()
        limb("EXA-Rerebrace" + tag, sh + d * 0.10, el - d * 0.04, 0.094, 0.081, m["steel"], segs=12)
        cuff("EXA-RerebraceTrim" + tag, sh + d * 0.29, d, 0.090, 0.012, m["gold_deep"], major_seg=12)
        ellipsoid("EXA-Couter" + tag, (0.077, 0.080, 0.077), el, m["steel_hi"], segs=12, rings=5)
        d2 = (wr - el).normalized()
        limb("EXA-Vambrace" + tag, el + d2 * 0.03, wr, 0.080, 0.060, m["steel"], segs=12)
        cuff("EXA-WristCuff" + tag, wr - d2 * 0.025, d2, 0.064, 0.018, m["gold"], major_seg=12)
        leaf("EXA-VambraceRidge" + tag, tuple(el + d2 * 0.10 + Vector((0, -0.070, 0))),
             tuple(wr - d2 * 0.04 + Vector((0, -0.055, 0))), 0.060, 0.025, m["steel_hi"],
             normal=(0, -1, 0))
        d3 = (hd - wr).normalized()
        limb("EXA-Gauntlet" + tag, wr, hd, 0.060, 0.055, m["steel_hi"], segs=10)

    # right fist (front of hip)
    box("EXA-FistR", (0.092, 0.100, 0.095), (-0.452, -0.190, 0.986), m["steel"],
        rot=(math.radians(18), 0, math.radians(-12)), bevel=0.022)
    for i in range(4):
        box("EXA-FistR-Finger%d" % i, (0.020, 0.070, 0.052),
            (-0.452 - 0.033 + i * 0.022, -0.232, 0.955), m["steel_hi"],
            rot=(math.radians(22), 0, 0), bevel=0.006)
    leaf("EXA-FistR-Thumb", (-0.408, -0.205, 1.010), (-0.425, -0.245, 0.965), 0.032, 0.030,
         m["gold_deep"], normal=(-1, -0.2, 0))

    # left hand grips the polearm shaft at (0.660, -0.100)
    box("EXA-GripPalmL", (0.070, 0.075, 0.125), (0.650, -0.063, 1.235), m["steel"],
        rot=(0, 0, math.radians(-8)), bevel=0.018)
    for i in range(4):
        z = 1.292 - i * 0.032
        torus("EXA-GripFingerL%d" % i, 0.050, 0.018, m["steel_hi"],
              loc=(0.660, -0.100, z), rot=(0, 0, 0), major_seg=10, minor_seg=6)
    leaf("EXA-GripThumbL", (0.612, -0.085, 1.285), (0.648, -0.155, 1.300), 0.034, 0.030,
         m["gold_deep"], normal=(-0.4, -1, 0.2))

    # ---------------- pauldrons ----------------
    for sgn, tag in ((-1, "R"), (1, "L")):
        tilt = math.radians(22.0 * sgn)
        cx = 0.445 * sgn
        dome("EXA-Pauldron" + tag, (cx, 0.0, 1.600), 0.200, 0.185, 0.205, tilt, m["steel"],
             segs=18)
        # rim band around the dome base (ellipse band in local dome frame -> use torus via matrix)
        ring_c = Vector((cx, 0.0, 1.600 + 0.018 * math.cos(tilt)))
        ring_c.x += 0.018 * math.sin(tilt)
        Rm = Euler((0, tilt, 0), "XYZ").to_matrix()
        ex = Rm @ Vector((0.205, 0, 0))
        ey = Rm @ Vector((0, 0.190, 0))
        ez = Rm @ Vector((0, 0, 1))
        torus_axes("EXA-PauldronRim" + tag, ring_c, ex, ey, ez, 1.0, 0.018, m["gold"],
                   major_seg=22, minor_seg=6)
        # second, lower lame
        dome("EXA-PauldronLame" + tag, (cx + 0.055 * sgn, 0.0, 1.505), 0.170, 0.160, 0.150,
             math.radians(32.0 * sgn), m["steel_hi"], segs=18)
        ring_c2 = Vector((cx + 0.070 * sgn, 0.0, 1.497))
        Rm2 = Euler((0, math.radians(32.0 * sgn), 0), "XYZ").to_matrix()
        torus_axes("EXA-PauldronLameRim" + tag, ring_c2, Rm2 @ Vector((0.173, 0, 0)),
                   Rm2 @ Vector((0, 0.163, 0)), Rm2 @ Vector((0, 0, 1)), 1.0, 0.014,
                   m["gold_deep"], major_seg=20, minor_seg=5)
        # gold boss on the dome front + a low gold crest along the dome top
        limb("EXA-PauldronBoss" + tag, (cx + 0.040 * sgn, -0.152, 1.615),
             (cx + 0.040 * sgn, -0.194, 1.615), 0.042, 0.034, m["gold_deep"], segs=14,
             smooth=False)
        torus("EXA-PauldronBossRim" + tag, 0.036, 0.008, m["gold"],
              loc=(cx + 0.040 * sgn, -0.198, 1.615), rot=(math.radians(90), 0, 0),
              major_seg=14, minor_seg=4)
        leaf("EXA-PauldronCrest" + tag, (cx - 0.034 * sgn, -0.115, 1.690),
             (cx + 0.060 * sgn, 0.085, 1.802), 0.070, 0.030, m["gold"], normal=(0, -0.3, 1.0))
        leaf("EXA-PauldronFeather" + tag, (cx + 0.055 * sgn, -0.152, 1.632),
             (cx + 0.148 * sgn, -0.088, 1.696), 0.050, 0.026, m["gold"], normal=(0.4 * sgn, -1, 0.4))
        # gold band around the dome middle so the shoulder reads in two armored tiers
        band_c = Vector((cx, 0.0, 1.600)) + Rm @ Vector((0.0, 0.0, 0.074))
        torus_axes("EXA-PauldronBand" + tag, band_c, Rm @ Vector((0.190, 0, 0)),
                   Rm @ Vector((0, 0.176, 0)), Rm @ Vector((0, 0, 1)), 1.0, 0.011,
                   m["gold_deep"], major_seg=22, minor_seg=5)
        # gold trim leaf trailing the shoulder edge
        leaf("EXA-PauldronEdge" + tag, (cx + 0.150 * sgn, -0.070, 1.680),
             (cx + 0.230 * sgn, 0.010, 1.585), 0.060, 0.028, m["gold"], normal=(0.4 * sgn, -1, 0.2))

    # ---------------- neck & helmet ----------------
    limb("EXA-Neck", (0.0, 0.008, 1.640), (0.0, 0.004, 1.865), 0.086, 0.076, m["under"], segs=12)
    ellipse_band("EXA-Gorget", 0.186, 0.138, 0.030, m["gold"], loc=(0.0, 0.006, 1.628),
                 major_seg=22, minor_seg=6)

    loft("EXA-HelmDome", [
        (1.835, 0.157, 0.170, 0.0, 0.010), (1.880, 0.170, 0.185, 0.0, 0.008),
        (1.950, 0.178, 0.195, 0.0, 0.004), (2.020, 0.172, 0.188, 0.0, 0.000),
        (2.080, 0.145, 0.165, 0.0, 0.000), (2.120, 0.095, 0.120, 0.0, 0.000),
        (2.142, 0.045, 0.060, 0.0, 0.000), (2.150, 0.0, 0.0, 0.0, 0.000)],
        m["steel"], segs=22, e=0.95)
    loft("EXA-HelmMask", [
        (1.795, 0.062, 0.062, 0.0, -0.088), (1.840, 0.104, 0.086, 0.0, -0.092),
        (1.900, 0.126, 0.100, 0.0, -0.095), (1.965, 0.138, 0.104, 0.0, -0.090),
        (2.025, 0.134, 0.096, 0.0, -0.084), (2.065, 0.110, 0.078, 0.0, -0.076)],
        m["steel"], segs=20, e=0.86)

    # T-visor: two large slanted cyan eyes + vertical nose slit + brow bar
    for sgn in (-1, 1):
        leaf("EXA-VisorEye" + ("L" if sgn > 0 else "R"),
             (sgn * 0.014, -0.206, 1.958), (sgn * 0.120, -0.185, 1.996),
             0.038, 0.020, m["cyan"], normal=(0, -1, 0.20))
        leaf("EXA-BrowGold" + ("L" if sgn > 0 else "R"),
             (sgn * 0.010, -0.205, 2.010), (sgn * 0.128, -0.179, 2.040),
             0.026, 0.026, m["gold"], normal=(0, -1, 0.20))
        leaf("EXA-CheekGold" + ("L" if sgn > 0 else "R"),
             (sgn * 0.118, -0.160, 1.985), (sgn * 0.070, -0.168, 1.842),
             0.028, 0.020, m["gold"], normal=(sgn * 0.6, -1, 0.0))
    leaf("EXA-VisorNose", (0.0, -0.212, 1.972), (0.0, -0.198, 1.862), 0.024, 0.018,
         m["cyan"], normal=(0, -1, 0))
    leaf("EXA-ChinGold", (0.0, -0.176, 1.850), (0.0, -0.160, 1.752), 0.082, 0.034,
         m["gold"], normal=(0, -1, 0))
    # jaw / cheek plates
    for sgn in (-1, 1):
        leaf("EXA-JawPlate" + ("L" if sgn > 0 else "R"),
             (sgn * 0.108, -0.110, 1.885), (sgn * 0.055, -0.150, 1.785),
             0.070, 0.034, m["steel_hi"], normal=(sgn * 0.4, -1, 0))

    # gold brow band around the helm
    ellipse_band("EXA-BrowBand", 0.181, 0.197, 0.020, m["gold"], loc=(0.0, 0.002, 2.022),
                 major_seg=24, minor_seg=6)

    # forehead medallion
    limb("EXA-ForeheadDisc", (0.0, -0.145, 2.098), (0.0, -0.205, 2.098), 0.050, 0.044,
         m["gold"], segs=18, smooth=False)
    torus("EXA-ForeheadRim", 0.048, 0.011, m["gold_deep"], loc=(0.0, -0.206, 2.098),
          rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=5)
    limb("EXA-ForeheadInset", (0.0, -0.200, 2.098), (0.0, -0.219, 2.098), 0.030, 0.026,
         m["gold_deep"], segs=14, smooth=False)
    ellipsoid("EXA-ForeheadGem", (0.022, 0.012, 0.022), (0.0, -0.224, 2.098), m["cyan"],
              segs=12, rings=5)

    # laurel wreath (two branches sweeping from temple to forehead)
    zs = [1.835, 1.880, 1.950, 2.020, 2.080, 2.120, 2.142, 2.150]
    rxs = [0.157, 0.170, 0.178, 0.172, 0.145, 0.095, 0.045, 0.0]
    rys = [0.170, 0.185, 0.195, 0.188, 0.165, 0.120, 0.060, 0.0]

    def helm_pt(z, a_deg, out=0.0):
        zc = max(zs[0], min(zs[-1] - 1e-4, z))
        for i in range(len(zs) - 1):
            if zs[i] <= zc <= zs[i + 1]:
                f = (zc - zs[i]) / (zs[i + 1] - zs[i])
                rx = rxs[i] + (rxs[i + 1] - rxs[i]) * f
                ry = rys[i] + (rys[i + 1] - rys[i]) * f
                break
        a = math.radians(a_deg)
        p = Vector((math.sin(a) * (rx + out), 0.004 - math.cos(a) * (ry + out),
                    zc))
        nrm = Vector((math.sin(a), -math.cos(a), 0.35)).normalized()
        return p, nrm

    for sgn in (-1, 1):
        tag = "L" if sgn > 0 else "R"
        stem_pts = []
        for i in range(7):
            f = i / 6.0
            a = sgn * (84.0 - 78.0 * f)
            z = 1.955 + 0.125 * f
            p, _ = helm_pt(z, a, out=0.012)
            stem_pts.append(tuple(p))
        tube("EXA-LaurelStem" + tag, stem_pts, 0.0085, m["gold_deep"], sides=5)
        for i in range(6):
            f = i / 5.0
            a = sgn * (78.0 - 70.0 * f)
            z = 1.975 + 0.110 * f
            p0, n0 = helm_pt(z, a, out=0.016)
            p1, _ = helm_pt(min(2.148, z + 0.050), a - sgn * 9.0, out=0.022)
            leaf("EXA-Laurel%s%d" % (tag, i), tuple(p0), tuple(p1), 0.050, 0.022, m["gold"],
                 normal=tuple(n0))
        # temple rosette
        p, n0 = helm_pt(1.955, sgn * 86.0, out=0.012)
        limb("EXA-TempleBoss" + tag, tuple(p), tuple(p + n0 * 0.030), 0.036, 0.028,
             m["gold"], segs=14, smooth=False)

    # ear discs + swept fins
    for sgn in (-1, 1):
        tag = "L" if sgn > 0 else "R"
        limb("EXA-EarDisc" + tag, (sgn * 0.170, 0.002, 1.940), (sgn * 0.232, 0.002, 1.940),
             0.062, 0.056, m["gold"], segs=18, smooth=False)
        limb("EXA-EarInset" + tag, (sgn * 0.228, 0.002, 1.940), (sgn * 0.244, 0.002, 1.940),
             0.038, 0.030, m["steel_hi"], segs=14, smooth=False)
        limb("EXA-EarBoss" + tag, (sgn * 0.240, 0.002, 1.940), (sgn * 0.256, 0.002, 1.940),
             0.018, 0.012, m["gold_deep"], segs=10, smooth=False)
        leaf("EXA-EarFin" + tag, (sgn * 0.196, 0.020, 1.985), (sgn * 0.238, 0.165, 2.075),
             0.075, 0.024, m["gold"], normal=(sgn * 1.0, 0.0, 0.25))

    # sagittal gold crest + cyan inlay (reads from above)
    leaf("EXA-CrestFront", (0.0, -0.150, 2.080), (0.0, -0.020, 2.158), 0.040, 0.034,
         m["gold"], normal=(0, -0.3, 1))
    leaf("EXA-CrestMid", (0.0, -0.020, 2.158), (0.0, 0.100, 2.150), 0.046, 0.034,
         m["gold"], normal=(0, 0, 1))
    leaf("EXA-CrestRear", (0.0, 0.100, 2.150), (0.0, 0.190, 2.085), 0.040, 0.034,
         m["gold"], normal=(0, 0.3, 1))
    leaf("EXA-CrestGlow", (0.0, -0.126, 2.106), (0.0, 0.086, 2.160), 0.014, 0.012,
         m["cyan"], normal=(0, 0, 1))
    # forehead pointer gem on the crest tip
    ellipsoid("EXA-CrestGem", (0.020, 0.028, 0.014), (0.0, -0.128, 2.096), m["cyan"],
              segs=12, rings=5)

    # crimson plume flowing from the crest down the back of the helmet
    plume = [
        ((0.0, 0.050, 2.140), (0.0, 0.290, 1.990), 0.085),
        ((0.0, 0.080, 2.130), (0.0, 0.360, 1.870), 0.095),
        ((0.0, 0.110, 2.105), (0.0, 0.330, 1.760), 0.085),
        ((0.040, 0.080, 2.120), (0.090, 0.300, 1.880), 0.070),
        ((-0.040, 0.080, 2.120), (-0.090, 0.300, 1.880), 0.070),
    ]
    for i, (b, tp, w) in enumerate(plume):
        leaf("EXA-Plume%d" % i, b, tp, w, 0.036, m["crimson"] if i % 2 == 0 else m["crimson_dark"],
             normal=(0, 1, 0.35))

    # ---------------- polearm ----------------
    px, py = 0.660, -0.100
    limb("EXA-Shaft", (px, py, 0.10), (px, py, 2.40), 0.030, 0.026, m["leather"], segs=12)
    leaf("EXA-ShaftButt", (px, py, 0.16), (px, py, 0.005), 0.078, 0.078, m["gold"],
         normal=(0, -1, 0))
    for i, z in enumerate((0.42, 0.78, 1.50, 2.06, 2.24)):
        torus("EXA-ShaftBand%d" % i, 0.036, 0.010, m["gold_deep"] if i % 2 else m["gold"],
              loc=(px, py, z), major_seg=14, minor_seg=5)
    loft("EXA-ShaftCollar", [(2.275, 0.040, 0.040, px, py), (2.320, 0.058, 0.058, px, py),
                             (2.370, 0.050, 0.050, px, py), (2.410, 0.030, 0.030, px, py)],
         m["gold"], segs=14)
    # spear tip
    leaf("EXA-SpearTip", (px, py, 2.420), (px, py, 2.910), 0.108, 0.050, m["gold"],
         normal=(0, -1, 0))
    leaf("EXA-SpearRidge", (px, py, 2.450), (px, py, 2.885), 0.034, 0.068, m["gold_deep"],
         normal=(0, -1, 0))
    leaf("EXA-SpearGuardL", (px, py, 2.420), (px - 0.100, py, 2.470), 0.048, 0.046, m["gold"],
         normal=(0, -1, 0))
    leaf("EXA-SpearGuardR", (px, py, 2.420), (px + 0.095, py, 2.470), 0.048, 0.046, m["gold"],
         normal=(0, -1, 0))
    # main crescent axe blade (-X side)
    blade = [(-0.115, 2.285), (-0.220, 2.300), (-0.330, 2.380), (-0.405, 2.500),
             (-0.360, 2.620), (-0.245, 2.715), (-0.105, 2.755), (-0.105, 2.675),
             (-0.150, 2.585), (-0.165, 2.500), (-0.150, 2.415), (-0.110, 2.330)]
    prism("EXA-AxeBlade", [(px + u, v) for u, v in blade], 0.046, m["gold"],
          origin=(0, py, 0))
    leaf("EXA-AxeInlay", (px - 0.340, py - 0.004, 2.500), (px - 0.205, py - 0.004, 2.500),
         0.060, 0.056, m["gold_deep"], normal=(0, -1, 0))
    ellipsoid("EXA-AxeGem", (0.022, 0.030, 0.030), (px - 0.272, py - 0.004, 2.500), m["ruby"],
              segs=12, rings=5)
    leaf("EXA-AxeHornTop", (px - 0.115, py, 2.720), (px - 0.160, py, 2.820), 0.038, 0.030,
         m["gold_deep"], normal=(0, -1, 0))
    leaf("EXA-AxeHornBot", (px - 0.120, py, 2.310), (px - 0.175, py, 2.220), 0.038, 0.030,
         m["gold_deep"], normal=(0, -1, 0))
    # rear spike blade (+X side)
    rear = [(0.040, 2.400), (0.140, 2.425), (0.215, 2.520), (0.155, 2.620),
            (0.055, 2.660), (0.068, 2.535)]
    prism("EXA-AxeRear", [(px + u, v) for u, v in rear], 0.042, m["gold"],
          origin=(0, py, 0))
    # crimson tassels under the head
    leaf("EXA-TasselA", (px - 0.060, py - 0.010, 2.270), (px - 0.110, py - 0.020, 2.010),
         0.060, 0.028, m["crimson"], normal=(0, -1, 0))
    leaf("EXA-TasselB", (px - 0.020, py - 0.010, 2.270), (px - 0.030, py - 0.020, 1.980),
         0.048, 0.026, m["crimson_dark"], normal=(0, -1, 0))

    bpy.context.view_layer.update()
    return _ACTIVE


# ---------------------------------------------------------------------------
# CITIZEN HERO (Veteran Citizen)
# ---------------------------------------------------------------------------


def make_materials_citizen():
    return {
        "charcoal": _new_material("MAT-CH-CTZ-Charcoal", (0.028, 0.032, 0.044), 0.0, 0.82),
        "worn": _new_material("MAT-CH-CTZ-CharcoalWorn", (0.062, 0.068, 0.084), 0.0, 0.74),
        "dark": _new_material("MAT-CH-CTZ-CharcoalDark", (0.014, 0.016, 0.022), 0.0, 0.88),
        "gold": _new_material("MAT-CH-CTZ-Gold", (0.70, 0.40, 0.085), 0.95, 0.26),
        "gold_deep": _new_material("MAT-CH-CTZ-GoldDeep", (0.34, 0.185, 0.045), 0.90, 0.38),
        "steel": _new_material("MAT-CH-CTZ-Steel", (0.050, 0.058, 0.074), 0.84, 0.38),
        "crimson": _new_material("MAT-CH-CTZ-Crimson", (0.215, 0.008, 0.020), 0.0, 0.72),
        "skin": _new_material("MAT-CH-CTZ-Skin", (0.33, 0.195, 0.125), 0.0, 0.64),
        "skin_dark": _new_material("MAT-CH-CTZ-SkinDark", (0.165, 0.090, 0.055), 0.0, 0.68),
        "hair": _new_material("MAT-CH-CTZ-Hair", (0.024, 0.022, 0.020), 0.0, 0.80),
        "grey": _new_material("MAT-CH-CTZ-Grey", (0.245, 0.225, 0.205), 0.0, 0.72),
        "leather": _new_material("MAT-CH-CTZ-Leather", (0.040, 0.026, 0.017), 0.0, 0.62),
        "eye": _new_material("MAT-CH-CTZ-Eye", (0.62, 0.58, 0.48), 0.0, 0.30),
        "parchment": _new_material("MAT-CH-CTZ-Parchment", (0.50, 0.41, 0.27), 0.0, 0.80),
    }


def _front_y(rings, z, x, e=0.86):
    zs = [r[0] for r in rings]
    if z <= zs[0]:
        i = 0
    elif z >= zs[-1]:
        i = len(zs) - 2
    else:
        i = 0
        while i < len(zs) - 2 and z > zs[i + 1]:
            i += 1
    f = (z - zs[i]) / (zs[i + 1] - zs[i])
    rx = rings[i][1] + (rings[i + 1][1] - rings[i][1]) * f
    ry = rings[i][2] + (rings[i + 1][2] - rings[i][2]) * f
    cy = rings[i][4] if len(rings[i]) > 4 else 0.0
    cy2 = rings[i + 1][4] if len(rings[i + 1]) > 4 else 0.0
    cy = cy + (cy2 - cy) * f
    q = min(abs(x) / rx, 0.995)
    c = q ** (1.0 / e)
    s = math.sqrt(max(0.0, 1.0 - c * c))
    return cy - ry * (s ** e)


def build_citizen():
    global _ACTIVE
    m = make_materials_citizen()
    col = new_collection("COL_CH_CITIZEN")
    _ACTIVE = Ctx("CTZ", col, m)

    # ---------------- boots & legs ----------------
    for sgn in (-1, 1):
        cx = 0.150 * sgn
        side = "L" if sgn > 0 else "R"
        box("BootSole-" + side, (0.168, 0.315, 0.032), (cx, -0.060, 0.016), m["dark"], bevel=0.008)
        box("Boot-" + side, (0.150, 0.285, 0.120), (cx, -0.050, 0.082), m["leather"], bevel=0.030)
        ellipsoid("BootToe-" + side, (0.072, 0.085, 0.060), (cx, -0.180, 0.065), m["steel"],
                  segs=12, rings=5)
        leaf("BootToeTrim-" + side, (cx, -0.235, 0.100), (cx, -0.130, 0.118), 0.050, 0.020,
             m["gold"], normal=(0, -0.5, 1.0))
        loft("BootShaft-" + side, [
            (0.10, 0.084, 0.094, cx, -0.008), (0.22, 0.094, 0.106, cx, -0.004),
            (0.36, 0.106, 0.118, cx, 0.0), (0.47, 0.112, 0.126, cx, 0.005),
            (0.51, 0.108, 0.122, cx, 0.005)], m["leather"], segs=12, e=0.9)
        leaf("ShinPlate-" + side, (cx, -0.112, 0.17), (cx, -0.128, 0.47), 0.105, 0.030,
             m["steel"], normal=(0, -1, 0))
        leaf("ShinPlateTrim-" + side, (cx, -0.132, 0.42), (cx, -0.140, 0.475), 0.085, 0.022,
             m["gold_deep"], normal=(0, -1, 0))
        ellipsoid("KneeGuard-" + side, (0.083, 0.085, 0.078), (cx, -0.050, 0.535),
                  m["steel"], segs=12, rings=5)
        leaf("KneeGold-" + side, (cx, -0.118, 0.535), (cx, -0.128, 0.610), 0.050, 0.024,
             m["gold"], normal=(0, -1, 0))
        loft("Thigh-" + side, [
            (0.48, 0.100, 0.108, cx, 0.0), (0.62, 0.122, 0.128, cx, 0.004),
            (0.80, 0.136, 0.144, cx, 0.008), (0.94, 0.132, 0.142, cx, 0.008),
            (1.00, 0.120, 0.132, cx, 0.008)], m["dark"], segs=12, e=0.92)

    for i, z in enumerate((0.66, 0.76)):
        ellipse_band("ThighStrapR%d" % i, 0.128, 0.134, 0.016, m["leather"],
                     loc=(-0.150, 0.006, z), major_seg=14, minor_seg=5)
        box("ThighBuckleR%d" % i, (0.035, 0.025, 0.028), (-0.278, -0.020, z), m["gold"],
            bevel=0.006)

    loft("TrouserHip", [(0.90, 0.185, 0.132, 0.0, 0.008), (0.97, 0.200, 0.145, 0.0, 0.008),
                        (1.02, 0.198, 0.142, 0.0, 0.008)], m["dark"], segs=18, e=0.9)

    # ---------------- trench coat torso ----------------
    torso = [
        (1.000, 0.200, 0.142, 0.0, 0.006, 0.90), (1.060, 0.210, 0.150, 0.0, 0.005, 0.88),
        (1.160, 0.235, 0.168, 0.0, 0.002, 0.86), (1.280, 0.285, 0.192, 0.0, 0.000, 0.86),
        (1.400, 0.322, 0.202, 0.0, 0.000, 0.86), (1.500, 0.330, 0.190, 0.0, 0.000, 0.86),
        (1.560, 0.272, 0.158, 0.0, 0.004, 0.90), (1.610, 0.155, 0.115, 0.0, 0.006, 0.95),
    ]
    loft("CoatTorso", torso, m["charcoal"], segs=22, e=0.86)
    te = 0.86
    ty = lambda z, x: _front_y(torso, z, x, te)

    # steel eagle cuirass at the open coat front
    cz_rows = [1.070, 1.180, 1.300, 1.420, 1.520, 1.575]
    cxs = [-0.150, -0.100, -0.050, 0.0, 0.050, 0.100, 0.150]
    cu_outer = [[(x, ty(z, x) - 0.024, z) for x in cxs] for z in cz_rows]
    cu_inner = [[(x, ty(z, x) + 0.022, z) for x in cxs] for z in cz_rows]
    sheet("ChestCuirass", cu_outer, cu_inner, m["steel"], smooth=True)
    for tag, xe in (("L", 0.150), ("R", -0.150)):
        tube("CuirassEdge" + tag, [(xe, ty(z, xe) - 0.028, z) for z in cz_rows], 0.009,
             m["gold_deep"], sides=5)
    tube("CuirassTop", [(x, ty(1.575, x) - 0.028, 1.575) for x in cxs], 0.009,
         m["gold"], sides=5)
    gold_eagle("ChestEagle", (0.0, ty(1.400, 0.0) - 0.060, 1.395), 0.72, m["gold"],
               m["gold_deep"], m["dark"])
    # small rivets on the cuirass
    for i, (rx_, rz_) in enumerate(((-0.12, 1.12), (0.12, 1.12), (-0.115, 1.52), (0.115, 1.52))):
        rivet("CuirassRivet%d" % i, (rx_, ty(rz_, rx_) - 0.036, rz_), 0.012, m["gold"])

    # ---------------- high collar, lapels, gorget ----------------
    gorget = [(1.50, 0.205, 0.155, 0.0, 0.006), (1.56, 0.200, 0.150, 0.0, 0.006),
              (1.62, 0.150, 0.120, 0.0, 0.006), (1.66, 0.100, 0.092, 0.0, 0.006)]
    loft("Gorget", gorget, m["steel"], segs=20, e=0.9)
    ellipse_band("GorgetTrim", 0.150, 0.118, 0.014, m["gold"], loc=(0.0, 0.006, 1.615),
                 major_seg=20, minor_seg=5)

    collar_rows = []
    cols = 13
    t_rows = (0.0, 0.5, 1.0)
    for t in t_rows:
        row = []
        irow = []
        for c in range(cols):
            f = c / (cols - 1.0)
            a_deg = 42.0 + f * (318.0 - 42.0)
            a = math.radians(a_deg)
            z_top = 1.735 - 0.090 * (abs(a_deg - 180.0) / 138.0) ** 2
            z = 1.50 + (z_top - 1.50) * t
            rx = 0.158 + (0.235 - 0.158) * t
            ry = 0.128 + (0.190 - 0.128) * t
            row.append((rx * math.sin(a), 0.006 - ry * math.cos(a), z))
            irow.append(((rx - 0.030) * math.sin(a), 0.006 - (ry - 0.030) * math.cos(a), z))
        collar_rows.append((row, irow))
    sheet("HighCollar", [r[0] for r in collar_rows], [r[1] for r in collar_rows],
          m["worn"], smooth=True)
    tube("CollarTrim", [p for p in collar_rows[-1][0]], 0.010, m["gold_deep"], sides=5)
    # rolled collar wings at the front opening
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        leaf("CollarWing" + side, (sgn * 0.140, -0.115, 1.52), (sgn * 0.175, -0.070, 1.715),
             0.090, 0.040, m["worn"], normal=(sgn * 0.3, -1, 0.2))
        leaf("CollarWingTrim" + side, (sgn * 0.162, -0.125, 1.63), (sgn * 0.176, -0.086, 1.715),
             0.030, 0.024, m["gold_deep"], normal=(sgn * 0.3, -1, 0.2))

    # lapels following the chest curve
    lp_rows = [
        (1.560, [0.070, 0.155, 0.235]), (1.500, [0.090, 0.185, 0.280]),
        (1.420, [0.110, 0.200, 0.285]), (1.340, [0.130, 0.190, 0.250]),
        (1.280, [0.145, 0.175, 0.205]),
    ]
    for sgn, side in ((1, "L"), (-1, "R")):
        outer, inner = [], []
        for z, xsr in lp_rows:
            orow, irow = [], []
            for x in xsr:
                xx = x * sgn
                y = ty(z, xx) - 0.026
                orow.append((xx, y, z))
                irow.append((xx, y + 0.038, z))
            outer.append(orow)
            inner.append(irow)
        sheet("Lapel" + side, outer, inner, m["worn"], smooth=True)
        tube("LapelTrim" + side, [row[-1] for row in outer], 0.009, m["gold_deep"], sides=5)
        # skull pin near the lapel top
        zz, xx = 1.500, 0.205 * sgn
        skull_ornament("LapelSkull" + side, (xx, ty(zz, xx) - 0.050, zz), 0.42,
                       m["gold"], m["dark"], rim_mat=m["gold_deep"])

    # ---------------- crimson sash & buckle ----------------
    sash_centres = [(0.265, ty(1.575, 0.265) - 0.020, 1.575), (0.235, -0.185, 1.530),
                    (0.150, -0.232, 1.450), (0.045, -0.256, 1.360),
                    (-0.060, -0.246, 1.250), (-0.145, -0.212, 1.140),
                    (-0.195, -0.170, 1.035)]
    ribbon("CrimsonSash", sash_centres, [0.080, 0.090, 0.100, 0.100, 0.100, 0.095, 0.090],
           0.024, m["crimson"], normal=(0, -1, 0.08))
    buckle_rot = (0, math.radians(38), 0)
    box("SashBuckle", (0.112, 0.034, 0.088), (0.045, -0.278, 1.372), m["gold"],
        rot=buckle_rot, bevel=0.014)
    box("SashBuckleInset", (0.074, 0.022, 0.052), (0.045, -0.296, 1.372), m["crimson"],
        rot=buckle_rot, bevel=0.008)
    box("SashBuckleProng", (0.014, 0.022, 0.072), (0.045, -0.308, 1.372), m["gold_deep"],
        rot=buckle_rot, bevel=0.004)
    leaf("SashTail", (-0.185, -0.165, 1.040), (-0.300, -0.175, 0.790), 0.075, 0.030,
         m["crimson"], normal=(0, -1, 0))
    leaf("SashTailTrim", (-0.285, -0.184, 0.830), (-0.302, -0.180, 0.780), 0.062, 0.026,
         m["gold_deep"], normal=(0, -1, 0))

    # purity seal on the chest
    leaf("PurityParchment", (0.188, -0.228, 1.315), (0.205, -0.240, 1.155), 0.050, 0.016,
         m["parchment"], normal=(0, -1, 0))
    leaf("PurityRibbon", (0.188, -0.236, 1.325), (0.170, -0.242, 1.215), 0.028, 0.014,
         m["crimson"], normal=(0, -1, 0))
    ellipsoid("PuritySeal", (0.025, 0.012, 0.025), (0.188, -0.246, 1.318), m["crimson"],
              segs=12, rings=5)
    torus("PuritySealRim", 0.022, 0.006, m["gold"], loc=(0.188, -0.252, 1.318),
          rot=(math.radians(90), 0, 0), major_seg=14, minor_seg=4)

    # ---------------- belt, pouches, holstered sidearm ----------------
    loft("Belt", [(0.985, 0.212, 0.155, 0.0, 0.006), (1.020, 0.224, 0.163, 0.0, 0.006),
                  (1.050, 0.214, 0.155, 0.0, 0.006)], m["leather"], segs=22, e=0.88)
    box("BeltBuckle", (0.096, 0.040, 0.078), (0.0, -0.170, 1.015), m["gold"], bevel=0.012)
    box("BeltBuckleInset", (0.058, 0.028, 0.042), (0.0, -0.192, 1.015), m["dark"], bevel=0.006)
    for sgn, side in ((1, "L"), (-1, "R")):
        box("BeltPouch" + side, (0.086, 0.058, 0.105), (sgn * 0.160, -0.150, 0.958),
            m["leather"], bevel=0.018)
        box("BeltPouchFlap" + side, (0.090, 0.066, 0.038), (sgn * 0.160, -0.153, 0.995),
            m["dark"], bevel=0.010)
        rivet("BeltPouchStud" + side, (sgn * 0.160, -0.191, 0.985), 0.013, m["gold"])

    # holster + ornate sidearm on the right hip
    box("Holster", (0.082, 0.112, 0.280), (-0.312, -0.068, 0.842), m["leather"],
        rot=(0, math.radians(-7), math.radians(-4)), bevel=0.022)
    leaf("HolsterTrim", (-0.314, -0.130, 0.965), (-0.314, -0.138, 0.730), 0.040, 0.022,
         m["gold_deep"], normal=(0, -1, 0))
    rivet("HolsterStud", (-0.314, -0.140, 0.930), 0.014, m["gold"])
    box("SidearmReceiver", (0.062, 0.124, 0.090), (-0.316, -0.068, 1.016), m["steel"],
        bevel=0.012)
    box("SidearmSidePlate", (0.018, 0.086, 0.060), (-0.352, -0.068, 1.016), m["gold"],
        bevel=0.006)
    box("SidearmGrip", (0.048, 0.064, 0.132), (-0.326, -0.022, 1.070), m["leather"],
        rot=(math.radians(-18), math.radians(-10), math.radians(-12)), bevel=0.014)
    ellipsoid("SidearmPommel", (0.032, 0.036, 0.022), (-0.342, -0.006, 1.138), m["gold"],
              segs=12, rings=5)
    box("SidearmHammer", (0.022, 0.036, 0.034), (-0.336, -0.106, 1.058), m["gold"],
        bevel=0.006)
    torus("SidearmGuard", 0.026, 0.007, m["gold_deep"], loc=(-0.314, -0.100, 0.984),
          rot=(math.radians(90), 0, 0), major_seg=12, minor_seg=4)
    box("HolsterBeltLoop", (0.062, 0.052, 0.052), (-0.286, -0.098, 0.992), m["leather"],
        bevel=0.010)

    # ---------------- coat skirts ----------------
    wrap_sheet("CoatSkirt", [
        (1.035, 0.232, 0.162, 0.004), (0.86, 0.252, 0.182, 0.008),
        (0.64, 0.284, 0.208, 0.014), (0.40, 0.315, 0.236, 0.022),
        (0.18, 0.335, 0.252, 0.030)], 38, 322, 17, 0.032, m["charcoal"], bulge=1.03)
    wrap_sheet("CoatHem", [
        (0.235, 0.344, 0.261, 0.030), (0.175, 0.349, 0.265, 0.031)],
        40, 320, 17, 0.040, m["worn"])
    tube("CoatHemGold", [(0.349 * math.sin(math.radians(a)) * 1.004,
                          0.031 - 0.265 * math.cos(math.radians(a)) * 1.004, 0.182)
                         for a in range(42, 319, 12)], 0.010, m["gold_deep"], sides=5)
    # front coat flaps
    for sgn, side in ((1, "L"), (-1, "R")):
        flap_centres = [(sgn * 0.150, -0.162, 1.040), (sgn * 0.185, -0.190, 0.840),
                        (sgn * 0.220, -0.220, 0.600), (sgn * 0.250, -0.236, 0.330)]
        ribbon("CoatFlap" + side, flap_centres, [0.145, 0.175, 0.200, 0.220], 0.030,
               m["charcoal"], normal=(0, -1, 0.05))
        edge = [(sgn * 0.092, -0.166, 1.040), (sgn * 0.112, -0.194, 0.840),
                (sgn * 0.135, -0.224, 0.600), (sgn * 0.155, -0.240, 0.330)]
        ribbon("CoatFlapEdge" + side, edge, 0.040, 0.034, m["worn"], normal=(0, -1, 0.05))
        for i, (bz, bx) in enumerate(((0.93, 0.162), (0.78, 0.186), (0.62, 0.214),
                                      (0.47, 0.236))):
            rivet("CoatButton%s%d" % (side, i), (sgn * bx, -0.216 - i * 0.004, bz),
                  0.017, m["gold"])
        tube("CoatFlapTrim" + side,
             [(sgn * 0.245, -0.250, 0.345), (sgn * 0.275, -0.234, 0.330)], 0.010,
             m["gold_deep"], sides=5)

    # ---------------- pauldrons ----------------
    for sgn, tag in ((-1, "R"), (1, "L")):
        tilt = math.radians(23.0 * sgn)
        cx = 0.415 * sgn
        dome("Pauldron" + tag, (cx, 0.0, 1.528), 0.198, 0.188, 0.172, tilt, m["gold"],
             segs=20)
        Rm = Euler((0, tilt, 0), "XYZ").to_matrix()
        ring_c = Vector((cx, 0.0, 1.528)) + Rm @ Vector((0.0, 0.0, 0.018))
        torus_axes("PauldronRim" + tag, ring_c, Rm @ Vector((0.203, 0, 0)),
                   Rm @ Vector((0, 0.193, 0)), Rm @ Vector((0, 0, 1)), 1.0, 0.016,
                   m["gold_deep"], major_seg=22, minor_seg=5)
        dome("PauldronLame" + tag, (cx + 0.058 * sgn, 0.0, 1.438), 0.166, 0.158, 0.128,
             math.radians(33.0 * sgn), m["gold_deep"], segs=18)
        Rm2 = Euler((0, math.radians(33.0 * sgn), 0), "XYZ").to_matrix()
        torus_axes("PauldronLameRim" + tag, Vector((cx + 0.070 * sgn, 0.0, 1.430)),
                   Rm2 @ Vector((0.169, 0, 0)), Rm2 @ Vector((0, 0.160, 0)),
                   Rm2 @ Vector((0, 0, 1)), 1.0, 0.013, m["gold"], major_seg=20, minor_seg=5)
        limb("PauldronBoss" + tag, (cx + 0.020 * sgn, -0.160, 1.560),
             (cx + 0.020 * sgn, -0.198, 1.560), 0.042, 0.034, m["gold_deep"], segs=14,
             smooth=False)
        for i in range(3):
            leaf("PauldronWing%s%d" % (tag, i),
                 (cx + 0.020 * sgn + 0.030 * sgn * i, -0.168 + 0.014 * i, 1.560 + 0.018 * i),
                 (cx + 0.065 * sgn + 0.054 * sgn * i, -0.132 + 0.022 * i, 1.625 + 0.020 * i),
                 0.044, 0.026, m["gold"] if i != 1 else m["gold_deep"],
                 normal=(0, -1, 0.4))
        leaf("PauldronRidge" + tag, (cx - 0.035 * sgn, -0.105, 1.630),
             (cx + 0.058 * sgn, 0.078, 1.718), 0.060, 0.028, m["gold"], normal=(0, -0.3, 1.0))
        if tag == "L":
            skull_ornament("PauldronSkull", (cx + 0.060, -0.186, 1.560), 0.40, m["gold"],
                           m["dark"])

    # ---------------- arms ----------------
    arm_r = {"shoulder": (-0.345, 0.000, 1.500), "elbow": (-0.490, -0.040, 1.270),
             "wrist": (-0.360, -0.135, 1.115), "hand": (-0.250, -0.175, 1.075)}
    arm_l = {"shoulder": (0.345, 0.000, 1.500), "elbow": (0.470, -0.040, 1.240),
             "wrist": (0.452, -0.118, 0.960), "hand": (0.438, -0.136, 0.890)}
    for tag, arm in (("R", arm_r), ("L", arm_l)):
        sh = Vector(arm["shoulder"])
        el = Vector(arm["elbow"])
        wr = Vector(arm["wrist"])
        hd = Vector(arm["hand"])
        limb("UpperSleeve" + tag, sh, el, 0.098, 0.086, m["charcoal"], segs=12)
        ellipsoid("ElbowPatch" + tag, (0.080, 0.082, 0.080), el, m["worn"], segs=12, rings=5)
        d = (wr - el).normalized()
        limb("ForeSleeve" + tag, el, wr - d * 0.085, 0.086, 0.072, m["charcoal"], segs=12)
        limb("Cuff" + tag, el + (wr - el) * 0.58, wr, 0.083, 0.078, m["worn"], segs=12)
        cuff("CuffGold" + tag, wr - d * 0.012, d, 0.080, 0.014, m["gold"], major_seg=14)
        leaf("CuffLeaf" + tag, tuple(el + (wr - el) * 0.62 + Vector((0, -0.078, 0))),
             tuple(wr - d * 0.08 + Vector((0, -0.062, 0))), 0.058, 0.026, m["gold_deep"],
             normal=(0, -1, 0))
        limb("GloveWrist" + tag, wr, hd, 0.062, 0.058, m["leather"], segs=10)

    # right hand resting on the belt / hip, leaving the holstered sidearm readable
    box("GlovePalmR", (0.086, 0.090, 0.084), (-0.242, -0.195, 1.062), m["leather"],
        rot=(math.radians(18), 0, math.radians(8)), bevel=0.022)
    for i in range(4):
        box("GloveFingerR%d" % i, (0.021, 0.070, 0.050),
            (-0.272 + i * 0.021, -0.238, 1.038), m["leather"],
            rot=(math.radians(28), 0, 0), bevel=0.007)
    leaf("GloveThumbR", (-0.204, -0.200, 1.084), (-0.224, -0.242, 1.044), 0.032, 0.030,
         m["dark"], normal=(-1, -0.3, 0))

    # left hand: hanging fist
    box("GlovePalmL", (0.088, 0.092, 0.090), (0.438, -0.148, 0.858), m["leather"],
        rot=(0, 0, math.radians(10)), bevel=0.024)
    for i in range(4):
        box("GloveFingerL%d" % i, (0.021, 0.072, 0.052),
            (0.402 + i * 0.022, -0.184, 0.822), m["leather"],
            rot=(math.radians(24), 0, 0), bevel=0.007)
    leaf("GloveThumbL", (0.482, -0.150, 0.880), (0.462, -0.190, 0.838), 0.032, 0.030,
         m["dark"], normal=(1, -0.4, 0))

    # ---------------- neck & head ----------------
    limb("Neck", (0.0, -0.006, 1.560), (0.0, -0.020, 1.700), 0.064, 0.058, m["skin"], segs=12)
    ellipsoid("Head", (0.086, 0.096, 0.112), (0.0, -0.030, 1.730), m["skin"], segs=18, rings=8)
    ellipsoid("Jaw", (0.064, 0.072, 0.058), (0.0, -0.056, 1.660), m["skin"], segs=14, rings=6)
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        ellipsoid("Cheek" + side, (0.022, 0.024, 0.028), (sgn * 0.050, -0.078, 1.712),
                  m["skin"], segs=12, rings=5)
        ellipsoid("Ear" + side, (0.016, 0.028, 0.038), (sgn * 0.089, -0.010, 1.728),
                  m["skin"], segs=10, rings=5)
        ellipsoid("EarInset" + side, (0.008, 0.014, 0.022), (sgn * 0.096, -0.018, 1.727),
                  m["skin_dark"], segs=8, rings=4)
        # deep-set narrow eyes under a heavy stern brow
        ellipsoid("EyeSink" + side, (0.022, 0.011, 0.012), (sgn * 0.036, -0.108, 1.752),
                  m["skin_dark"], segs=12, rings=5)
        ellipsoid("EyeWhite" + side, (0.012, 0.006, 0.006), (sgn * 0.036, -0.116, 1.750),
                  m["eye"], segs=10, rings=4)
        ellipsoid("EyeIris" + side, (0.0055, 0.004, 0.006), (sgn * 0.036, -0.121, 1.750),
                  m["hair"], segs=8, rings=4)
        leaf("EyeLid" + side, (sgn * 0.016, -0.120, 1.760), (sgn * 0.062, -0.102, 1.762),
             0.016, 0.018, m["skin_dark"], normal=(0, -1, 0.2))
        leaf("BrowRidge" + side, (sgn * 0.008, -0.122, 1.780), (sgn * 0.074, -0.096, 1.788),
             0.028, 0.026, m["skin"], normal=(0, -1, 0.3))
        leaf("Eyebrow" + side, (sgn * 0.010, -0.132, 1.786), (sgn * 0.078, -0.100, 1.793),
             0.022, 0.020, m["hair"], normal=(0, -1, 0.2))
    leaf("NoseBridge", (0.0, -0.117, 1.786), (0.0, -0.140, 1.730), 0.018, 0.026, m["skin"],
         normal=(0, -1, 0))
    leaf("NoseTip", (0.0, -0.124, 1.750), (0.0, -0.152, 1.696), 0.026, 0.032, m["skin"],
         normal=(0, -1, 0))
    for sgn in (-1, 1):
        ellipsoid("Nostril" + ("L" if sgn > 0 else "R"), (0.008, 0.009, 0.007),
                  (sgn * 0.012, -0.146, 1.690), m["skin_dark"], segs=8, rings=4)
    leaf("MouthLine", (-0.026, -0.124, 1.676), (0.026, -0.124, 1.676), 0.010, 0.016,
         m["skin_dark"], normal=(0, -1, 0))
    leaf("LowerLip", (-0.018, -0.122, 1.666), (0.018, -0.122, 1.666), 0.012, 0.014,
         m["skin"], normal=(0, -1, 0))
    # scar across the right brow and cheek (character right = -X)
    leaf("FaceScar", (-0.050, -0.120, 1.790), (-0.066, -0.114, 1.712), 0.010, 0.016,
         m["skin_dark"], normal=(0, -1, 0))
    # short dark swept-back hair with grey temples
    ellipsoid("HairCap", (0.094, 0.102, 0.066), (0.0, 0.000, 1.790), m["hair"], segs=16, rings=7)
    hair_locks = [
        ((0.000, -0.080, 1.838), (0.012, 0.050, 1.836), 0.046),
        ((0.040, -0.074, 1.830), (0.056, 0.046, 1.820), 0.044),
        ((-0.040, -0.074, 1.830), (-0.056, 0.046, 1.820), 0.044),
        ((0.072, -0.050, 1.806), (0.094, 0.044, 1.786), 0.044),
        ((-0.072, -0.050, 1.806), (-0.094, 0.044, 1.786), 0.044),
        ((0.086, -0.014, 1.790), (0.100, 0.052, 1.746), 0.038),
        ((-0.086, -0.014, 1.790), (-0.100, 0.052, 1.746), 0.038),
    ]
    for i, (b, tp, w) in enumerate(hair_locks):
        leaf("HairLock%d" % i, b, tp, w, 0.030, m["hair"], normal=(0, -1, 0.8))
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        leaf("TempleGrey" + side, (sgn * 0.080, -0.044, 1.786), (sgn * 0.086, 0.016, 1.754),
             0.022, 0.024, m["grey"], normal=(sgn * 1, -0.4, 0.3))
        leaf("JawBeard" + side, (sgn * 0.046, -0.072, 1.666), (sgn * 0.028, -0.108, 1.606),
             0.042, 0.032, m["hair"], normal=(sgn * 0.4, -1, -0.2))
        leaf("SideBeard" + side, (sgn * 0.076, -0.040, 1.700), (sgn * 0.062, -0.070, 1.628),
             0.030, 0.026, m["hair"], normal=(sgn * 1, -0.5, 0))
        leaf("Moustache" + side, (sgn * 0.006, -0.129, 1.698), (sgn * 0.042, -0.118, 1.679),
             0.018, 0.022, m["hair"], normal=(0, -1, 0))
    leaf("ChinBeard", (0.0, -0.070, 1.658), (0.0, -0.120, 1.596), 0.080, 0.046, m["hair"],
         normal=(0, -1, -0.25))
    leaf("ChinBeardGrey", (0.022, -0.094, 1.640), (0.016, -0.116, 1.602), 0.024, 0.030,
         m["grey"], normal=(0, -1, -0.25))

    bpy.context.view_layer.update()
    return _ACTIVE


# ---------------------------------------------------------------------------
# MARKUS VELLUS (Shadow Chancellor)
# ---------------------------------------------------------------------------


def make_materials_markus():
    return {
        "robe": _new_material("MAT-CH-MKV-Robe", (0.014, 0.013, 0.020), 0.0, 0.86),
        "fold": _new_material("MAT-CH-MKV-RobeFold", (0.032, 0.029, 0.044), 0.0, 0.80),
        "gold": _new_material("MAT-CH-MKV-Gold", (0.72, 0.42, 0.085), 0.93, 0.27),
        "gold_deep": _new_material("MAT-CH-MKV-GoldDeep", (0.34, 0.185, 0.045), 0.90, 0.40),
        "gold_hi": _new_material("MAT-CH-MKV-GoldBright", (0.90, 0.62, 0.20), 0.95, 0.18),
        "skin": _new_material("MAT-CH-MKV-Skin", (0.45, 0.33, 0.25), 0.0, 0.60),
        "hair": _new_material("MAT-CH-MKV-HairGrey", (0.20, 0.195, 0.180), 0.0, 0.62),
        "hair_dark": _new_material("MAT-CH-MKV-HairDark", (0.080, 0.076, 0.074), 0.0, 0.68),
        "leather": _new_material("MAT-CH-MKV-Leather", (0.038, 0.028, 0.022), 0.0, 0.60),
        "iron": _new_material("MAT-CH-MKV-Iron", (0.045, 0.047, 0.058), 0.85, 0.38),
        "lens": _new_material("MAT-CH-MKV-RedLens", (0.40, 0.015, 0.012), 0.10, 0.16,
                              emission=(1.0, 0.05, 0.02), emission_strength=2.4),
        "bone": _new_material("MAT-CH-MKV-Bone", (0.52, 0.45, 0.33), 0.05, 0.50),
    }


def build_markus():
    global _ACTIVE
    m = make_materials_markus()
    col = new_collection("COL_CH_MARKUS")
    _ACTIVE = Ctx("MKV", col, m)

    # ---------------- long black robe ----------------
    robe = [
        (0.004, 0.330, 0.280, 0.0, 0.020, 0.92), (0.060, 0.335, 0.285, 0.0, 0.020, 0.92),
        (0.220, 0.328, 0.277, 0.0, 0.020, 0.92), (0.460, 0.298, 0.247, 0.0, 0.020, 0.90),
        (0.720, 0.266, 0.214, 0.0, 0.018, 0.90), (0.950, 0.234, 0.184, 0.0, 0.014, 0.88),
        (1.060, 0.212, 0.166, 0.0, 0.010, 0.88), (1.200, 0.230, 0.174, 0.0, 0.006, 0.88),
        (1.340, 0.250, 0.180, 0.0, 0.002, 0.88), (1.460, 0.266, 0.180, 0.0, 0.000, 0.88),
        (1.550, 0.280, 0.170, 0.0, 0.000, 0.88), (1.610, 0.204, 0.138, 0.0, 0.004, 0.92),
        (1.650, 0.112, 0.096, 0.0, 0.008, 1.0),
    ]
    loft("Robe", robe, m["robe"], segs=24, e=0.9)
    re = 0.88
    loft("RobeHem", [(0.028, 0.344, 0.294, 0.0, 0.020, 0.92), (0.052, 0.349, 0.298, 0.0, 0.020, 0.92),
                     (0.095, 0.337, 0.287, 0.0, 0.020, 0.92)], m["gold_deep"], segs=24, e=0.92)

    # front stole panel with gold embroidery (follows the bell of the robe)
    stole_z = [1.480, 1.340, 1.180, 1.020, 0.860, 0.700, 0.540, 0.380, 0.220, 0.085]
    stole_xs = [-0.135, -0.100, -0.062, -0.026, 0.026, 0.062, 0.100, 0.135]
    so = [[(x, _front_y(robe, z, x, re) - 0.016, z) for x in stole_xs] for z in stole_z]
    si = [[(x, _front_y(robe, z, x, re) + 0.022, z) for x in stole_xs] for z in stole_z]
    sheet("FrontStole", so, si, m["fold"], smooth=True)
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = [(sgn * 0.135, _front_y(robe, z, 0.135, re) - 0.021, z) for z in stole_z]
        tube("StoleEdge" + side, pts, 0.009, m["gold"], sides=5)

    def band_y(x, z):
        return _front_y(robe, z, x, re) - 0.030

    for i, z in enumerate((1.36, 1.16, 0.96, 0.76, 0.56, 0.36, 0.18)):
        for sgn in (-1, 1):
            x = sgn * 0.088
            y = band_y(x, z)
            leaf("StoleDiamond%d%s" % (i, "L" if sgn > 0 else "R"), (x, y, z - 0.030),
                 (x, y, z + 0.030), 0.038, 0.020, m["gold"], normal=(0, -1, 0))
        if i in (1, 3, 5):
            y0 = band_y(0.0, z)
            leaf("StoleCrossV%d" % i, (0.0, y0, z - 0.052), (0.0, y0, z + 0.052),
                 0.024, 0.020, m["gold_hi"], normal=(0, -1, 0))
            leaf("StoleCrossH%d" % i, (-0.040, y0, z), (0.040, y0, z),
                 0.024, 0.020, m["gold_hi"], normal=(0, -1, 0))
    for sgn, side in ((1, "L"), (-1, "R")):
        spiral("StoleCurl" + side, (sgn * 0.082, band_y(0.082, 1.065), 1.065),
               (0, -1, 0), 0.012, 0.038, 1.25, 0.0055, m["gold"],
               start=(0.0 if sgn > 0 else math.pi), steps=24)

    # robe folds on the skirt
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("SkirtFold" + side, (sgn * 0.190, -0.132, 0.900), (sgn * 0.255, -0.200, 0.110),
             0.070, 0.028, m["fold"], normal=(sgn * 0.35, -1, 0.1))

    # ---------------- back cloak ----------------
    cloak_rows = [
        (1.560, 0.300, 0.190, 0.040), (1.300, 0.370, 0.235, 0.060),
        (0.950, 0.420, 0.270, 0.090), (0.550, 0.460, 0.300, 0.120),
        (0.200, 0.490, 0.325, 0.150),
    ]
    wrap_sheet("BackCloak", cloak_rows, 88, 272, 13, 0.034, m["robe"], bulge=1.03)
    hem_pts = []
    for i in range(13):
        f = i / 12.0
        a = math.radians(88.0 + (272.0 - 88.0) * f)
        hem_pts.append((0.490 * math.sin(a) * 1.036, 0.150 - 0.325 * math.cos(a) * 1.036, 0.222))
    tube("BackCloakHem", hem_pts, 0.009, m["gold_deep"], sides=5)
    for idx, tag in ((0, "L"), (12, "R")):
        edge = []
        for z, rx, ry, cy in cloak_rows:
            a = math.radians(88.0 if idx == 0 else 272.0)
            edge.append((rx * math.sin(a) * 1.036, cy - ry * math.cos(a) * 1.036, z))
        tube("BackCloakEdge" + tag, edge, 0.008, m["gold_deep"], sides=5)

    # ---------------- mantle / capelet ----------------
    mantle_rows = [
        (1.620, 0.150, 0.132, 0.010), (1.565, 0.245, 0.190, 0.010),
        (1.490, 0.315, 0.225, 0.010), (1.400, 0.365, 0.248, 0.012),
        (1.300, 0.392, 0.258, 0.014), (1.230, 0.400, 0.258, 0.016),
    ]
    wrap_sheet("Mantle", mantle_rows, 22, 338, 19, 0.032, m["fold"], bulge=1.035)

    def mantle_pt(a_deg, z, out=0.0):
        zs = [r[0] for r in mantle_rows]
        i = 0
        while i < len(zs) - 2 and z < zs[i + 1]:
            i += 1
        f = (z - zs[i]) / (zs[i + 1] - zs[i]) if i < len(zs) - 1 else 0.0
        rx = mantle_rows[i][1] + (mantle_rows[i + 1][1] - mantle_rows[i][1]) * f if i < len(zs) - 1 else mantle_rows[-1][1]
        ry = mantle_rows[i][2] + (mantle_rows[i + 1][2] - mantle_rows[i][2]) * f if i < len(zs) - 1 else mantle_rows[-1][2]
        cy = mantle_rows[i][3] + (mantle_rows[i + 1][3] - mantle_rows[i][3]) * f if i < len(zs) - 1 else mantle_rows[-1][3]
        a = math.radians(a_deg)
        return (rx * math.sin(a) * (1.035 + out), cy - ry * math.cos(a) * (1.035 + out), z)

    trim_pts = [mantle_pt(a, 1.232, out=0.006) for a in range(24, 337, 8)]
    tube("MantleTrim", trim_pts, 0.010, m["gold"], sides=5)
    for i, a_deg in enumerate((48, 76, 104, 132, 156, 180, 204, 228, 256, 284, 312)):
        bx, by, bz = mantle_pt(a_deg, 1.245)
        tx, ty_, tz = mantle_pt(a_deg, 1.150, out=0.05)
        leaf("MantleScallop%d" % i, (bx, by, bz), (tx, ty_, tz), 0.062, 0.026,
             m["gold"] if i % 2 == 0 else m["gold_deep"],
             normal=(math.sin(math.radians(a_deg)), -math.cos(math.radians(a_deg)), 0.2))
    for sgn, side in ((1, "L"), (-1, "R")):
        cx_, cy_, cz_ = mantle_pt(48.0 if sgn > 0 else 312.0, 1.465)
        spiral("MantleCurl" + side, (cx_, cy_ - 0.014, cz_), (0, -1, 0),
               0.014, 0.056, 1.35, 0.0068, m["gold"],
               start=(0.0 if sgn > 0 else math.pi), steps=28)
        cx2, cy2, cz2 = mantle_pt(70.0 if sgn > 0 else 290.0, 1.415)
        spiral("MantleCurlB" + side, (cx2, cy2 - 0.014, cz2), (0, -1, 0),
               0.010, 0.038, 1.1, 0.0052, m["gold_deep"],
               start=(math.pi if sgn > 0 else 0.0), steps=22)

    # ---------------- winged high collar ----------------
    ccols = 11
    c_outer, c_inner = [], []
    for t in (0.0, 0.35, 0.70, 1.0):
        orow, irow = [], []
        for c in range(ccols):
            f = c / (ccols - 1.0)
            a_deg = 45.0 + f * (315.0 - 45.0)
            a = math.radians(a_deg)
            e_end = abs(2.0 * f - 1.0)
            rx = 0.156 + (0.270 + 0.085 * e_end - 0.156) * t
            ry = 0.130 + (0.205 + 0.070 * e_end - 0.130) * t
            z = 1.555 + (1.790 + 0.095 * e_end - 1.555) * t
            orow.append((rx * math.sin(a), 0.008 - ry * math.cos(a), z))
            irow.append(((rx - 0.030) * math.sin(a), 0.008 - (ry - 0.030) * math.cos(a), z))
        c_outer.append(orow)
        c_inner.append(irow)
    sheet("HighCollar", c_outer, c_inner, m["robe"], smooth=True)
    tube("CollarTopTrim", c_outer[-1], 0.0095, m["gold"], sides=5)
    for idx, side in ((0, "L"), (ccols - 1, "R")):
        tube("CollarEdge" + side, [row[idx] for row in c_outer], 0.0085, m["gold_deep"], sides=5)
    for sgn, side in ((1, "L"), (-1, "R")):
        a = math.radians(45.0 if sgn > 0 else 315.0)
        tipx = 0.355 * math.sin(a)
        tipy = 0.008 - 0.275 * math.cos(a)
        leaf("CollarTipLeaf" + side, (tipx * 0.86, tipy * 0.86 - 0.004, 1.812),
             (tipx * 1.02, tipy * 1.02 - 0.006, 1.878), 0.048, 0.020, m["gold"],
             normal=(sgn * 0.5, -1, 0.2))
        leaf("CollarFan" + side, (sgn * 0.222, -0.152, 1.700),
             (sgn * 0.268, -0.180, 1.758), 0.038, 0.018, m["gold_deep"],
             normal=(sgn * 0.5, -1, 0.2))
        spiral("CollarCurl" + side, (sgn * 0.206, -0.165, 1.725), (0, -1, 0),
               0.012, 0.044, 1.25, 0.0062, m["gold"],
               start=(0.0 if sgn > 0 else math.pi), steps=24)

    # ---------------- gorget, chain, skull medallions ----------------
    loft("Gorget", [(1.460, 0.272, 0.186, 0.0, 0.004), (1.540, 0.278, 0.184, 0.0, 0.004),
                    (1.600, 0.210, 0.146, 0.0, 0.006), (1.640, 0.120, 0.100, 0.0, 0.008)],
         m["iron"], segs=22, e=0.88)
    for i, (rx_, rz_) in enumerate(((-0.090, 1.475), (0.0, 1.462), (0.090, 1.475),
                                   (-0.140, 1.535), (0.140, 1.535))):
        rivet("GorgetRivet%d" % i, (rx_, _front_y(robe, rz_, rx_, re) - 0.060, rz_),
              0.011, m["gold"])

    chain("ChestChain", [(-0.185, -0.182, 1.545), (-0.130, -0.218, 1.478),
                         (-0.055, -0.236, 1.420), (0.0, -0.242, 1.402),
                         (0.055, -0.236, 1.420), (0.130, -0.218, 1.478),
                         (0.185, -0.182, 1.545)], m["gold"],
          major=0.019, minor=0.0058, spacing=0.031, major_seg=8, minor_seg=4)
    skull_ornament("ChestSkull", (0.0, -0.262, 1.368), 0.98, m["gold"], m["robe"],
                   rim_mat=m["gold_deep"])
    # winged skull pendant below the main medallion
    gold_eagle("PendantEagle", (0.0, -0.242, 1.132), 0.58, m["gold"], m["gold_deep"],
               m["robe"])
    skull_ornament("PendantSkull", (0.0, -0.262, 1.158), 0.52, m["bone"], m["robe"])
    box("PendantScroll", (0.126, 0.036, 0.040), (0.0, -0.246, 1.048), m["bone"],
        bevel=0.012)
    rivet("PendantScrollEndL", (-0.064, -0.246, 1.048), 0.016, m["gold"])
    rivet("PendantScrollEndR", (0.064, -0.246, 1.048), 0.016, m["gold"])
    # shoulder skull clasps where the chain meets the mantle
    for sgn, side in ((1, "L"), (-1, "R")):
        skull_ornament("ClaspSkull" + side, (sgn * 0.204, -0.170, 1.538), 0.62,
                       m["gold"], m["robe"], rim_mat=m["gold_deep"])

    # ---------------- sleeves & hands ----------------
    arm_r = {"shoulder": (-0.295, 0.000, 1.505), "elbow": (-0.365, -0.055, 1.280),
             "wrist": (-0.245, -0.190, 1.205), "hand": (-0.165, -0.238, 1.185)}
    arm_l = {"shoulder": (0.295, 0.000, 1.505), "elbow": (0.375, -0.045, 1.300),
             "wrist": (0.490, -0.120, 1.245), "hand": (0.530, -0.145, 1.225)}
    for tag, arm, cuff_r in (("R", arm_r, 0.148), ("L", arm_l, 0.146)):
        sh = Vector(arm["shoulder"])
        el = Vector(arm["elbow"])
        wr = Vector(arm["wrist"])
        hd = Vector(arm["hand"])
        limb("UpperSleeve" + tag, sh, el, 0.084, 0.098, m["robe"], segs=12)
        ellipsoid("ElbowFold" + tag, (0.088, 0.090, 0.088), el, m["fold"], segs=12, rings=5)
        d = (wr - el).normalized()
        limb("BellSleeve" + tag, el, wr, 0.098, cuff_r, m["robe"], segs=14)
        cuff("SleeveCuff" + tag, wr - d * 0.012, d, cuff_r * 0.99, 0.013, m["gold"],
             major_seg=18, minor_seg=5)
        leaf("SleeveTrimLeaf" + tag, tuple(el + (wr - el) * 0.72 + Vector((0, -0.070, 0))),
             tuple(wr - d * 0.02 + Vector((0, -cuff_r * 0.8, 0))), 0.060, 0.026,
             m["gold_deep"], normal=(0, -1, 0))

    # left hand gripping the staff (bare, bony fingers wrapped around the shaft)
    sx, sy = 0.560, -0.155
    ellipsoid("GripPalmL", (0.040, 0.036, 0.050), (0.512, -0.138, 1.226), m["skin"],
              segs=12, rings=5)
    for i, z in enumerate((1.262, 1.232, 1.202, 1.172)):
        torus("GripFingerL%d" % i, 0.043, 0.0135, m["skin"], loc=(sx, sy, z),
              major_seg=10, minor_seg=5)
    leaf("GripThumbL", (0.512, -0.128, 1.262), (0.548, -0.190, 1.272), 0.028, 0.026,
         m["skin"], normal=(-0.4, -1, 0.2))

    # right hand reaching to the pendant
    ellipsoid("RightPalm", (0.036, 0.028, 0.046), (-0.164, -0.245, 1.186), m["skin"],
              segs=12, rings=5)
    for i in range(4):
        b = (-0.146 + i * 0.013, -0.262, 1.190 - i * 0.007)
        tp = (-0.094 + i * 0.014, -0.286, 1.160 - i * 0.010)
        limb("RightFinger%d" % i, b, tp, 0.0115, 0.0085, m["skin"], segs=6)
    limb("RightThumb", (-0.190, -0.236, 1.202), (-0.160, -0.270, 1.206),
         0.013, 0.009, m["skin"], segs=6)

    # ---------------- neck & gaunt head ----------------
    limb("Neck", (0.0, -0.004, 1.580), (0.0, -0.030, 1.690), 0.056, 0.052, m["skin"], segs=12)
    ellipsoid("Head", (0.080, 0.090, 0.104), (0.0, -0.040, 1.735), m["skin"], segs=18, rings=8)
    ellipsoid("Jaw", (0.056, 0.066, 0.054), (0.0, -0.060, 1.665), m["skin"], segs=14, rings=6)
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        ellipsoid("Cheek" + side, (0.020, 0.022, 0.026), (sgn * 0.045, -0.084, 1.714),
                  m["skin"], segs=12, rings=5)
        ellipsoid("Ear" + side, (0.015, 0.026, 0.037), (sgn * 0.082, -0.028, 1.730),
                  m["skin"], segs=10, rings=5)
        ellipsoid("EarInset" + side, (0.007, 0.013, 0.021), (sgn * 0.088, -0.034, 1.729),
                  m["hair_dark"], segs=8, rings=4)
        leaf("Brow" + side, (sgn * 0.010, -0.120, 1.797), (sgn * 0.070, -0.094, 1.800),
             0.020, 0.020, m["skin"], normal=(0, -1, 0.3))
        leaf("Eyebrow" + side, (sgn * 0.012, -0.130, 1.806), (sgn * 0.070, -0.101, 1.802),
             0.016, 0.014, m["hair_dark"], normal=(0, -1, 0.2))
        ellipsoid("EyeSocket" + side, (0.020, 0.010, 0.013), (sgn * 0.038, -0.119, 1.776),
                  m["hair_dark"], segs=12, rings=5)
    # left eye (no monocle)
    ellipsoid("LeftEyeWhite", (0.008, 0.0045, 0.0055), (0.038, -0.126, 1.773), m["bone"],
              segs=10, rings=4)
    ellipsoid("LeftEyeIris", (0.004, 0.003, 0.0045), (0.038, -0.130, 1.773), m["hair_dark"],
              segs=8, rings=4)
    leaf("LeftEyeLid", (0.022, -0.130, 1.783), (0.058, -0.112, 1.783), 0.012, 0.015,
         m["skin"], normal=(0, -1, 0.2))

    # brass monocle with glowing red lens over the character's right eye (-X)
    torus("MonocleRing", 0.042, 0.008, m["gold"], loc=(-0.039, -0.146, 1.778),
          rot=(math.radians(90), 0, 0), major_seg=22, minor_seg=6)
    limb("MonocleLens", (-0.039, -0.132, 1.778), (-0.039, -0.139, 1.778), 0.036, 0.036,
         m["lens"], segs=20, smooth=False)
    ellipsoid("MonoclePupil", (0.010, 0.004, 0.013), (-0.039, -0.142, 1.778), m["robe"],
              segs=10, rings=4)
    ellipsoid("MonocleHighlight", (0.005, 0.003, 0.006), (-0.046, -0.143, 1.786), m["bone"],
              segs=8, rings=4)
    ellipsoid("MonocleKnob", (0.010, 0.010, 0.010), (-0.084, -0.136, 1.784), m["gold"],
              segs=10, rings=4)
    limb("MonocleArm", (-0.078, -0.134, 1.784), (-0.092, -0.108, 1.794), 0.005, 0.004,
         m["gold_deep"], segs=6)
    chain("MonocleChain", [(-0.044, -0.138, 1.750), (-0.056, -0.148, 1.700),
                           (-0.090, -0.166, 1.640), (-0.150, -0.174, 1.582)],
          m["gold"], major=0.012, minor=0.0034, spacing=0.020, major_seg=6, minor_seg=3)

    # long hooked nose
    leaf("NoseBridge", (0.0, -0.116, 1.788), (0.0, -0.140, 1.740), 0.016, 0.024, m["skin"],
         normal=(0, -1, 0))
    leaf("NoseTip", (0.0, -0.122, 1.748), (0.0, -0.158, 1.696), 0.024, 0.030, m["skin"],
         normal=(0, -1, 0))
    for sgn in (-1, 1):
        ellipsoid("Nostril" + ("L" if sgn > 0 else "R"), (0.008, 0.009, 0.007),
                  (sgn * 0.011, -0.146, 1.692), m["hair_dark"], segs=8, rings=4)
    leaf("MouthLine", (-0.028, -0.128, 1.664), (0.028, -0.128, 1.664), 0.010, 0.015,
         m["hair_dark"], normal=(0, -1, 0))
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        leaf("MouthCorner" + side, (sgn * 0.026, -0.128, 1.664), (sgn * 0.040, -0.122, 1.650),
             0.009, 0.013, m["hair_dark"], normal=(0, -1, 0))

    # grey moustache + long forked beard (kept below the mouth so the face reads)
    leaf("BeardMain", (0.0, -0.086, 1.648), (0.0, -0.144, 1.480), 0.084, 0.048, m["hair"],
         normal=(0, -1, -0.25))
    leaf("BeardUnder", (0.0, -0.074, 1.654), (0.0, -0.116, 1.512), 0.082, 0.048,
         m["hair_dark"], normal=(0, -1, -0.25))
    leaf("BeardTip", (0.0, -0.124, 1.545), (0.0, -0.150, 1.462), 0.050, 0.034, m["hair"],
         normal=(0, -1, -0.2))
    for sgn in (-1, 1):
        side = "L" if sgn > 0 else "R"
        leaf("JawBeard" + side, (sgn * 0.046, -0.078, 1.652), (sgn * 0.034, -0.120, 1.520),
             0.046, 0.040, m["hair"], normal=(sgn * 0.4, -1, -0.2))
        leaf("SideBeard" + side, (sgn * 0.064, -0.056, 1.694), (sgn * 0.078, -0.074, 1.596),
             0.028, 0.026, m["hair"], normal=(sgn * 0.9, -0.6, 0))
        leaf("Moustache" + side, (sgn * 0.006, -0.132, 1.694), (sgn * 0.044, -0.124, 1.676),
             0.020, 0.024, m["hair"], normal=(0, -1, 0))
        leaf("MoustacheTip" + side, (sgn * 0.044, -0.124, 1.678), (sgn * 0.062, -0.122, 1.632),
             0.016, 0.022, m["hair"], normal=(sgn * 0.3, -1, 0))

    # swept-back grey hair: cap + broad soft locks
    ellipsoid("HairCap", (0.092, 0.100, 0.068), (0.0, 0.008, 1.790), m["hair"], segs=16, rings=7)
    hair_locks = [
        ((0.000, -0.072, 1.828), (0.010, 0.070, 1.830), 0.066),
        ((0.040, -0.066, 1.818), (0.066, 0.060, 1.812), 0.058),
        ((-0.040, -0.066, 1.818), (-0.066, 0.060, 1.812), 0.058),
        ((0.076, -0.042, 1.800), (0.102, 0.050, 1.768), 0.052),
        ((-0.076, -0.042, 1.800), (-0.102, 0.050, 1.768), 0.052),
        ((0.086, 0.000, 1.772), (0.108, 0.090, 1.690), 0.052),
        ((-0.086, 0.000, 1.772), (-0.108, 0.090, 1.690), 0.052),
        ((0.078, 0.050, 1.745), (0.094, 0.130, 1.615), 0.048),
        ((-0.078, 0.050, 1.745), (-0.094, 0.130, 1.615), 0.048),
        ((0.000, 0.086, 1.790), (0.000, 0.168, 1.610), 0.075),
    ]
    for i, (b, tp, w) in enumerate(hair_locks):
        leaf("HairLock%d" % i, b, tp, w, 0.034, m["hair"] if i % 3 else m["hair_dark"],
             normal=(0, -1, 0.85))
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("HairTemple" + side, (sgn * 0.090, -0.034, 1.802), (sgn * 0.108, 0.028, 1.738),
             0.026, 0.024, m["hair"], normal=(sgn, -0.4, 0.2))
        leaf("HairSideLong" + side, (sgn * 0.088, -0.010, 1.760), (sgn * 0.105, 0.060, 1.555),
             0.046, 0.032, m["hair"], normal=(sgn, 0.1, 0.2))

    # iron circlet with gold ornament and red lens gem
    ellipse_band("Circlet", 0.094, 0.103, 0.010, m["iron"], loc=(0.0, 0.004, 1.797),
                 major_seg=24, minor_seg=5)
    tube("CircletFront", [(-0.072, -0.082, 1.800), (-0.040, -0.110, 1.806),
                          (0.0, -0.121, 1.809), (0.040, -0.110, 1.806),
                          (0.072, -0.082, 1.800)], 0.0065, m["gold"], sides=5)
    leaf("CircletDiamond", (0.0, -0.128, 1.790), (0.0, -0.134, 1.834), 0.030, 0.020,
         m["gold"], normal=(0, -1, 0))
    ellipsoid("CircletGem", (0.010, 0.007, 0.013), (0.0, -0.140, 1.813), m["lens"],
              segs=10, rings=4)

    # ---------------- staff ----------------
    tube("StaffShaft", [(sx, sy, 0.035), (sx - 0.010, sy + 0.002, 0.52),
                        (sx + 0.008, sy - 0.004, 1.00), (sx - 0.006, sy + 0.002, 1.50),
                        (sx, sy, 1.93)], 0.028, m["leather"], sides=8)
    leaf("StaffButt", (sx, sy, 0.155), (sx, sy, 0.0), 0.068, 0.068, m["gold"],
         normal=(0, -1, 0))
    for i, z in enumerate((0.24, 0.84, 1.58, 1.88)):
        torus("StaffBand%d" % i, 0.033, 0.0095, m["gold_deep"] if i % 2 else m["gold"],
              loc=(sx, sy, z), major_seg=14, minor_seg=5)
    loft("StaffCollar", [(1.895, 0.032, 0.032, sx, sy), (1.925, 0.054, 0.054, sx, sy),
                         (1.955, 0.036, 0.036, sx, sy)], m["gold"], segs=14)
    torus("StaffHalo", 0.075, 0.017, m["gold"], loc=(sx, sy - 0.006, 2.025),
          rot=(math.radians(90), 0, 0), major_seg=24, minor_seg=6)
    skull_ornament("StaffSkull", (sx, sy - 0.020, 2.020), 0.82, m["bone"], m["robe"])
    ellipsoid("StaffGem", (0.016, 0.012, 0.018), (sx, sy - 0.070, 2.052), m["lens"],
              segs=10, rings=4)
    for sgn, side in ((1, "L"), (-1, "R")):
        for i in range(2):
            leaf("StaffWing%s%d" % (side, i),
                 (sx + sgn * 0.050, sy - 0.004, 2.036 + i * 0.026),
                 (sx + sgn * (0.150 + i * 0.022), sy - 0.006, 2.070 + i * 0.048),
                 0.052, 0.022, m["gold"] if i == 0 else m["gold_deep"],
                 normal=(0, -1, 0))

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
# Main
# ---------------------------------------------------------------------------


def main():
    started = time.time()
    scene = reset_scene()
    only = _only()
    print("CIVIC_CHARACTERS_START", sorted(only))

    builders = {
        "examinator": build_examinator,
        "citizen": build_citizen,
        "markus": build_markus,
    }
    ctxs = {}
    for key in ("examinator", "citizen", "markus"):
        if key in only:
            ctx = builders[key]()
            ctxs[key] = ctx
            bpy.context.view_layer.update()
            verts, tris = mesh_stats(ctx.objects)
            lo, hi = object_bounds(ctx.objects)
            print("MODEL_STATS", json.dumps({
                "character": key, "asset": CHARACTER_SPECS[key]["asset"],
                "objects": len(ctx.objects), "verts": verts, "tris": tris,
                "materials": sorted({m.name for o in ctx.objects for m in o.data.materials}),
                "min": lo, "max": hi,
                "size": [round(hi[i] - lo[i], 4) for i in range(3)],
            }))

    studio = setup_studio(scene)
    bpy.context.view_layer.update()
    glow_ok = setup_glow(scene)
    print("GLOW_ENABLED", glow_ok)

    # ---- audit (mesh per character + scene) ----
    audit_by_key = {}
    for key, ctx in ctxs.items():
        audit = maybe_run_audit(ctx.objects, None)
        audit_by_key[key] = audit
        if audit.get("available"):
            mb = audit["mesh"]
            print("AUDIT_MESH", key, mb.get("state"), "clean=" + str(mb.get("clean")),
                  json.dumps(mb.get("totals", {})), "nonpass=" + str(len(mb.get("nonpassObjects", []))))
            for bad in mb.get("nonpassObjects", []):
                print("AUDIT_NONPASS", key, json.dumps(bad))
        else:
            print("AUDIT_UNAVAILABLE", key, audit.get("reason"))

    all_mesh_objects = [o for c in ctxs.values() for o in c.objects] + list(studio["ctx"].objects)
    scene_audit = maybe_run_audit(all_mesh_objects, None)
    scene_brief = scene_audit.get("scene") if scene_audit.get("available") else None
    # The mesh call above covers every object; the scene call records the real scene-wide verdict.
    if scene_audit.get("available"):
        K = globals().get("K")
        try:
            api = K.api("workflow.audit")
            sr = api.call("scene", {"summary_only": True, "self_intersect": True})
            scene_brief = {k: sr.get(k) for k in (
                "ok", "state", "verdict", "clean", "reason", "totals", "note", "count",
                "self_intersections_analyzed") if k in sr}
            scene_brief["worst"] = (sr.get("worst") or [])[:10]
        except Exception as exc:
            scene_brief = {"available": False, "reason": "%s: %s" % (type(exc).__name__, exc)}
        print("AUDIT_SCENE", scene_brief.get("state"), "clean=" + str(scene_brief.get("clean")),
              json.dumps(scene_brief.get("totals", {})))
    else:
        print("AUDIT_SCENE_UNAVAILABLE", scene_audit.get("reason"))

    # ---- export GLBs + previews ----
    manifest_chars = {}
    for key, ctx in ctxs.items():
        spec = CHARACTER_SPECS[key]
        glb_path = ROOT / spec["glb"]
        preview_path = ROOT / spec["preview"]
        export_glb(ctx.objects, glb_path)
        if not glb_path.exists() or glb_path.stat().st_size < 1024:
            raise RuntimeError("GLB export failed: %s" % glb_path)
        glb_check = inspect_glb(glb_path)
        glb_sha, glb_bytes = sha256_file(glb_path)
        print("EXPORTED", key, str(glb_path), glb_bytes, glb_sha, "tris=" + str(glb_check["triangles"]))

        # render hero preview from the built scene: hide the other characters so only
        # this character + the studio are rendered
        cam = studio["cam"]
        for other_key, other in ctxs.items():
            other.collection.hide_render = (other_key != key)
        verts, tris = mesh_stats(ctx.objects)
        lo, hi = object_bounds(ctx.objects)
        height = hi[2] - lo[2]
        position_lights(studio, height, (lo[2] + hi[2]) * 0.5)
        pts = world_points(ctx.objects)
        cam_loc, look = fit_view(pts, spec["cameraDirection"], spec["cameraLens"],
                                 (PREVIEW_SIZE, PREVIEW_SIZE), margin=spec["cameraMargin"])
        cam.data.lens = spec["cameraLens"]
        cam.location = cam_loc
        look_at(cam, look)
        worst, behind = verify_framing(cam, pts, (PREVIEW_SIZE, PREVIEW_SIZE))
        print("CAMERA_FIT", key, "dist=%.3f" % (cam_loc - look).length if hasattr(cam_loc - look, "length") else "",
              "worst_ndc=%.3f" % worst, "behind=%d" % behind)
        scene.render.filepath = str(preview_path)
        bpy.ops.render.render(write_still=True)
        if not preview_path.exists() or preview_path.stat().st_size < 1024:
            raise RuntimeError("preview render failed: %s" % preview_path)
        p_sha, p_bytes = sha256_file(preview_path)
        print("RENDERED", key, str(preview_path), p_bytes)

        mat_names = sorted({m.name for o in ctx.objects for m in o.data.materials})
        audit = audit_by_key.get(key, {"available": False})
        prop_tokens = {"examinator": ("Shaft", "Spear", "Axe", "Tassel", "Horn"),
                       "citizen": (), "markus": ("Staff",)}[key]
        body_objs = [o for o in ctx.objects if not any(tok in o.name for tok in prop_tokens)]
        body_top = round(max(pt.z for pt in world_points(body_objs)), 4)
        height_notes = {
            "examinator": "Helmet dome top ring authored at z=2.150 m; raised gold crest/plume ornament reaches bodyTopZ=%.3f m. Overall maxZ (polearm spear tip) = %.2f m." % (body_top, hi[2]),
            "citizen": "Head/hair top at %.3f m; no raised prop (bodyTopZ == overall maxZ)." % body_top,
            "markus": "Head/hair top ~1.85 m; high collar wing tips reach bodyTopZ=%.3f m; staff finial reaches overall maxZ=%.2f m (excluded from bodyTopZ)." % (body_top, hi[2]),
        }
        manifest_chars[key] = {
            "asset": spec["asset"],
            "title": spec["title"],
            "sourceArt": spec["sourceArt"],
            "sourceArtSha256": sha256_file(ROOT / spec["sourceArt"])[0],
            "collection": spec["collection"],
            "objects": len(ctx.objects),
            "vertices": verts,
            "triangles": tris,
            "bounds": {
                "min": lo,
                "max": hi,
                "size": [round(hi[i] - lo[i], 4) for i in range(3)],
                "minZ": lo[2],
            },
            "bodyTopZ": body_top,
            "heightNote": height_notes[key],
            "materials": mat_names,
            "materialCount": len(mat_names),
            "glb": {
                "path": spec["glb"],
                "bytes": glb_bytes,
                "sha256": glb_sha,
                "check": glb_check,
            },
            "preview": {
                "path": spec["preview"],
                "width": PREVIEW_SIZE,
                "height": PREVIEW_SIZE,
                "bytes": p_bytes,
                "sha256": p_sha,
            },
            "audit": audit,
            "auditVerdict": (audit.get("mesh") or {}).get("state") if audit.get("available") else "unavailable",
        }

    # Layout-only offset for the editable .blend: the three characters share the origin
    # in the GLBs, so spread their collections apart for review in the saved scene.
    for oc in ctxs.values():
        oc.collection.hide_render = False
    blend_offsets = {}
    order = [k for k in ("examinator", "citizen", "markus") if k in ctxs]
    for idx, key in enumerate(order):
        dx = (idx - (len(order) - 1) * 0.5) * 2.6
        blend_offsets[key] = round(dx, 2)
        for obj in ctxs[key].objects:
            obj.location.x += dx
    bpy.context.view_layer.update()

    # save editable source scene (characters + studio rig)
    try:
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
        print("BLEND_SAVED", str(OUT_BLEND), OUT_BLEND.stat().st_size)
    except Exception as exc:  # pragma: no cover
        print("BLEND_SAVE_FAILED", type(exc).__name__, str(exc)[:300])

    gen_sha = sha256_file(Path(__file__))[0]
    manifest = {
        "assetFamily": "civic_characters",
        "generator": "scripts/blender/civic_characters.py",
        "generatorSha256": gen_sha,
        "blender": bpy.app.version_string,
        "units": "metres",
        "coordinateSystem": {
            "authoring": "Blender Z-up; character faces -Y; +X is the character's left; origin at feet centre on the ground plane z=0",
            "runtime": "glTF/Three.js Y-up: Blender (x, y, z) -> glTF (x, z, -y); the character faces glTF/Three +Z",
            "scale": "1 unit = 1 m",
            "grounding": "all characters stand with the lowest vertex at z=0.0 (measured bounds.minZ)",
        },
        "staticDisplayModels": True,
        "rig": {"skeleton": False, "armature": False, "animations": 0, "skins": 0,
                "note": "Static display models: no skeleton, rig, armature, skinning or animation is authored or exported."},
        "characters": manifest_chars,
        "sceneAudit": scene_brief,
        "auditSummary": {
            "allCharactersMeshPass": all(
                (c.get("audit") or {}).get("mesh", {}).get("state") == "pass" for c in manifest_chars.values()
            ),
            "sceneVerdict": (scene_brief or {}).get("state"),
            "sceneIncludesStudio": True,
            "auditApi": "workflow.audit (K.api) -> mesh{objects, self_intersect:true} + scene{summary_only:true, self_intersect:true}",
            "auditScopeNote": "mesh audit is per closed shell; rigid parts are separate closed objects that overlap at joints by design (same convention as scripts/blender/civic_quarter.py). boundary/nonmanifold/degenerate/self-intersection/normals checks are per mesh object, not inter-object interference.",
        },
        "blendLayout": {
            "note": "In the editable .blend the three character collections are spread 2.6 m apart on X for review. The exported GLBs all have their origin at feet centre (0,0,0) with the character facing -Y; the offset is applied after export/preview and does not affect the GLBs.",
            "offsetX": blend_offsets,
        },
        "honestLimits": [
            "Stylised, low/mid-poly interpretations of the 2D portraits - silhouettes, palette and iconography are matched, not facial likeness.",
            "Static display models: no skeleton, rig or animation. Posed rigid parts only.",
            "No UVs or textures: all materials are Principled BSDF colour/metallic/roughness with sparing emission (emissive values and factors only, no texture maps).",
            "Rigid shells overlap at joints (shoulder/neck/hip overlaps) by design; audit_mesh checks each mesh object's topology, not inter-object interference.",
            "Preview renders include a studio floor/backdrop/lights that are NOT part of the exported GLBs.",
        ],
        "rebuild": {
            "tool": "blender_run(action='submit', kind='headless', script_file='scripts/blender/civic_characters.py', preload='workflow.audit', workdir=<repo>, outdir='artifacts/blender-characters')",
            "deterministic": "fixed constants only - no random seeds, network or wall-clock values affect geometry, materials or exported files",
        },
    }
    OUT_MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("MANIFEST_WRITTEN", str(OUT_MANIFEST))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
