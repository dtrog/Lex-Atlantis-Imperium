#!/usr/bin/env python3
"""Junge Umbra — the shadow-council youth — a Blender-built character GLB.

A slim male youth of the Concilium Umbrae (docs/atlantis-jungen.md): hood up
over dark hair and a pale, watchful face, a tall standing collar swept behind
the hood, an ink-black cloak open at the front, an asymmetric shoulder mantle
swept long over the left shoulder, basalt-grey tunic and sleeves, a crimson
sash with two tails, wrapped forearms and tall strapped boots.  His signature
is the shadow-violet #5c3a72 thread motif: a thread drawn out of the eye of the
needle in his right fist, across his chest, to a small cyan holo spool above
his open left palm; a violet thread spiral sigil on the cloak back; a violet
hood lining; a wound spool at the right hip.

Counterpart silhouette to scripts/blender/madchen_vanguard.py: hooded and
cloaked rather than plumed and sword-bearing; 1.72 m against her 1.86 m.
Geometry, helper library and studio conventions follow that script and
scripts/blender/aether_flamen.py.

Rebuild (headless, from the repo root):
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \\
        -P scripts/blender/jungen_umbra.py
Env: JUNGEN_DRAFT=1   -> 800 px / 24-sample preview + draft GLB into artifacts/
     JUNGEN_CAM=x,y,z -> alternate preview camera direction (review only)
Deterministic constants only: no random seed, no clock-derived values.

Authoring frame: Blender Z-up, metres, faces -Y, +X is the character's left,
feet on z=0.  Runtime glTF is Y-up: (x, y, z) -> (x, z, -y); the character
faces +Z and stands on y=0.
"""

import hashlib
import json
import math
import os
import struct
import time
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "jungen_umbra"
TITLE = "Junge Umbra, Shadow-Council Aspirant"
COLLECTION = "COL_JU_UMBRA"

DRAFT = os.environ.get("JUNGEN_DRAFT") == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

GLB_REL = "public/models/jungen_umbra.glb"
DRAFT_GLB_REL = "artifacts/jungen-umbra/draft_jungen_umbra.glb"
PREVIEW_REL = "docs/visuals/character_jungen_umbra_preview.png"
DRAFT_PREVIEW_REL = "artifacts/jungen-umbra/draft_preview.png"

# three-quarter view from the character's left / front (+X, -Y, above)
CAMERA_DIRECTION = (0.40, -1.0, 0.235)
_env_cam = os.environ.get("JUNGEN_CAM")
if _env_cam:
    CAMERA_DIRECTION = tuple(float(v) for v in _env_cam.split(","))
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 1.72
HEIGHT_BAND = (1.70, 1.75)
TRI_BAND = (16000, 18000)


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


# ===========================================================================
# Junge Umbra — materials (hex palette; the shadow-violet thread is #5c3a72)
# ===========================================================================


def srgb_hex(value):
    value = value.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(value[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


VIOLET_HEX = "#5c3a72"
VIOLET = srgb_hex(VIOLET_HEX)


def make_materials_jungen():
    v = VIOLET
    v_hi = tuple(min(1.0, c * 2.6 + 0.015) for c in v)
    return {
        "ink": _new_material("MAT-JU-UMB-CloakInk", (0.011, 0.011, 0.016), 0.0, 0.80),
        "ink_dark": _new_material("MAT-JU-UMB-CloakLining", (0.004, 0.004, 0.006), 0.0, 0.90),
        "basalt": _new_material("MAT-JU-UMB-TunicBasalt", (0.052, 0.055, 0.064), 0.0, 0.66),
        "basalt_dark": _new_material("MAT-JU-UMB-TrouserBasalt", (0.024, 0.025, 0.030), 0.0, 0.85),
        "basalt_hi": _new_material("MAT-JU-UMB-WrapBasalt", (0.100, 0.098, 0.110), 0.0, 0.58),
        "gold": _new_material("MAT-JU-UMB-GoldPiping", (0.60, 0.41, 0.12), 0.92, 0.32),
        "gold_hi": _new_material("MAT-JU-UMB-GoldBright", (0.86, 0.64, 0.25), 0.95, 0.20),
        "gold_dark": _new_material("MAT-JU-UMB-GoldShadow", (0.18, 0.125, 0.045), 0.80, 0.52),
        "crimson": _new_material("MAT-JU-UMB-CrimsonSash", (0.21, 0.012, 0.020), 0.0, 0.62),
        "crimson_dark": _new_material("MAT-JU-UMB-CrimsonDeep", (0.068, 0.006, 0.010), 0.0, 0.72),
        "leather": _new_material("MAT-JU-UMB-LeatherBlack", (0.016, 0.012, 0.011), 0.0, 0.48),
        "leather_hi": _new_material("MAT-JU-UMB-LeatherCalf", (0.042, 0.030, 0.022), 0.0, 0.40),
        "violet": _new_material("MAT-JU-UMB-ThreadViolet5C3A72", v, 0.10, 0.42,
                                emission=(0.26, 0.11, 0.40), emission_strength=1.35),
        "violet_hi": _new_material("MAT-JU-UMB-ThreadVioletBright", v_hi, 0.05, 0.30,
                                   emission=v_hi, emission_strength=2.6),
        "violet_dim": _new_material("MAT-JU-UMB-HoodLiningViolet", tuple(c * 0.64 for c in v), 0.0, 0.78,
                                    emission=v, emission_strength=0.16),
        "cyan": _new_material("MAT-JU-UMB-HoloCyan", (0.010, 0.20, 0.24), 0.0, 0.30,
                              emission=(0.02, 0.62, 0.72), emission_strength=2.2),
        "cyan_hi": _new_material("MAT-JU-UMB-HoloCyanBright", (0.04, 0.40, 0.45), 0.0, 0.20,
                                 emission=(0.15, 0.92, 1.0), emission_strength=4.5),
        "cyan_dim": _new_material("MAT-JU-UMB-HoloCyanDim", (0.010, 0.08, 0.10), 0.0, 0.35,
                                  emission=(0.02, 0.30, 0.36), emission_strength=1.0),
        "skin": _new_material("MAT-JU-UMB-Skin", (0.50, 0.315, 0.225), 0.0, 0.56),
        "lips": _new_material("MAT-JU-UMB-Lips", (0.30, 0.085, 0.080), 0.0, 0.50),
        "hair": _new_material("MAT-JU-UMB-HairDark", (0.040, 0.026, 0.018), 0.0, 0.52),
        "hair_hi": _new_material("MAT-JU-UMB-HairLift", (0.085, 0.056, 0.034), 0.0, 0.42),
        "eye_white": _new_material("MAT-JU-UMB-EyeWhite", (0.56, 0.53, 0.49), 0.0, 0.30),
        "iris": _new_material("MAT-JU-UMB-IrisVioletGrey", (0.16, 0.12, 0.22), 0.0, 0.28),
        "black": _new_material("MAT-JU-UMB-PupilBrow", (0.004, 0.004, 0.005), 0.0, 0.40),
        "steel": _new_material("MAT-JU-UMB-NeedleSteel", (0.70, 0.74, 0.80), 1.0, 0.18),
    }


# ===========================================================================
# Junge Umbra — silhouette constants (Blender Z-up, metres, faces -Y, +X left)
# ===========================================================================
# A 1.72 m youth: hood up over a pale, watchful face, a tall standing collar
# swept back behind the hood, an ink-black cloak open in front and a short
# asymmetric shoulder mantle swept long over the left shoulder.  Basalt-grey
# tunic and sleeves, crimson sash, wrapped forearms, tall strapped boots.
# The shadow-violet thread: eye of the needle in the right fist -> across the
# chest -> a small cyan holo spool above the open left palm; a thread spiral
# sigil on the cloak back; violet hood lining; a wound spool at the right hip.

TUNIC_RINGS = [
    (0.845, 0.138, 0.108, 0.0, 0.000, 0.88),
    (0.880, 0.130, 0.104, 0.0, 0.000, 0.88),
    (0.960, 0.126, 0.100, 0.0, -0.002, 0.88),
    (1.030, 0.128, 0.100, 0.0, -0.002, 0.88),
    (1.090, 0.142, 0.108, 0.0, -0.006, 0.89),
    (1.160, 0.156, 0.116, 0.0, -0.012, 0.90),
    (1.240, 0.172, 0.124, 0.0, -0.018, 0.91),
    (1.310, 0.184, 0.128, 0.0, -0.018, 0.92),
    (1.370, 0.192, 0.116, 0.0, -0.012, 0.93),
    (1.410, 0.180, 0.104, 0.0, -0.008, 0.95),
    (1.440, 0.120, 0.082, 0.0, -0.004, 0.95),
    (1.465, 0.062, 0.056, 0.0, -0.004, 0.95),
]

CLOAK_E = 0.92
CLOAK_A0, CLOAK_A1 = 58.0, 302.0
CLOAK_ROWS = [
    (1.420, 0.204, 0.150, 0.000),
    (1.365, 0.236, 0.168, 0.000),
    (1.290, 0.248, 0.180, 0.004),
    (1.190, 0.254, 0.192, 0.008),
    (1.070, 0.256, 0.200, 0.012),
    (0.940, 0.262, 0.212, 0.018),
    (0.800, 0.268, 0.223, 0.022),
    (0.650, 0.278, 0.235, 0.026),
    (0.500, 0.290, 0.248, 0.028),
    (0.360, 0.303, 0.262, 0.031),
    (0.220, 0.320, 0.278, 0.034),
    (0.090, 0.338, 0.298, 0.036),
]

MANTLE_A0, MANTLE_A1 = 42.0, 318.0
MANTLE_SWEEP = 0.150
MANTLE_ROWS = [
    (1.452, 0.200, 0.128, 0.000),
    (1.412, 0.252, 0.166, 0.002),
    (1.356, 0.282, 0.192, 0.006),
    (1.300, 0.298, 0.210, 0.010),
]

HOOD_A0, HOOD_A1 = 46.0, 314.0
HOOD_ROWS = [
    (1.418, 0.188, 0.152, -0.012),
    (1.470, 0.198, 0.170, -0.028),
    (1.530, 0.196, 0.180, -0.040),
    (1.600, 0.186, 0.184, -0.044),
    (1.660, 0.176, 0.182, -0.042),
    (1.710, 0.156, 0.166, -0.034),
    (1.748, 0.112, 0.128, -0.024),
]
HOOD_LINING_ROWS = [
    (1.482, 0.176, 0.164, -0.040),
    (1.545, 0.182, 0.174, -0.048),
    (1.620, 0.176, 0.176, -0.048),
    (1.690, 0.160, 0.170, -0.040),
    (1.734, 0.126, 0.144, -0.028),
]
HOOD_CROWN = [
    (1.742, 0.118, 0.134, 0.0, -0.024, 0.96),
    (1.770, 0.088, 0.106, 0.0, -0.016, 0.97),
    (1.788, 0.046, 0.064, 0.0, -0.008, 0.98),
    (1.796, 0.000, 0.000, 0.0, 0.000, 1.00),
]
HOOD_CENTER = Vector((0.0, -0.092, 1.622))
HOOD_EY = Vector((0.0, -0.022, 0.126))

COLLAR_A0, COLLAR_A1 = 50.0, 310.0
COLLAR_ROWS = [
    (1.398, 0.214, 0.150, 0.004),
    (1.468, 0.210, 0.160, 0.010),
    (1.542, 0.202, 0.168, 0.018),
    (1.606, 0.194, 0.172, 0.024),
    (1.662, 0.184, 0.172, 0.030),
]
ICOL_A0, ICOL_A1 = 58.0, 302.0
ICOL_ROWS = [
    (1.432, 0.078, 0.066, 0.002),
    (1.480, 0.071, 0.061, 0.000),
    (1.522, 0.073, 0.063, 0.000),
    (1.552, 0.081, 0.071, 0.000),
]

FACE_RINGS = [
    (1.540, 0.020, 0.022, 0.0, -0.020, 1.00),
    (1.553, 0.040, 0.043, 0.0, -0.018, 0.95),
    (1.571, 0.055, 0.058, 0.0, -0.014, 0.93),
    (1.592, 0.066, 0.070, 0.0, -0.012, 0.91),
    (1.616, 0.073, 0.079, 0.0, -0.010, 0.90),
    (1.641, 0.077, 0.084, 0.0, -0.008, 0.90),
    (1.668, 0.078, 0.085, 0.0, -0.006, 0.90),
    (1.695, 0.075, 0.082, 0.0, -0.002, 0.90),
    (1.717, 0.064, 0.070, 0.0, 0.002, 0.92),
    (1.732, 0.042, 0.046, 0.0, 0.006, 0.95),
    (1.739, 0.000, 0.000, 0.0, 0.008, 1.00),
]

SASH_FOLDS = 8
SASH_RINGS = [
    (0.992, 0.137, 0.110, 0.0, 0.0, 0.90, 0.016),
    (1.026, 0.146, 0.119, 0.0, 0.0, 0.89, 0.020),
    (1.068, 0.150, 0.123, 0.0, 0.0, 0.88, 0.022),
    (1.106, 0.145, 0.117, 0.0, 0.0, 0.88, 0.019),
    (1.128, 0.134, 0.107, 0.0, 0.0, 0.89, 0.012),
]

NEEDLE_TOP = Vector((-0.302, -0.140, 1.085))
NEEDLE_TIP = Vector((-0.286, -0.160, 0.720))
HOLO_C = Vector((0.305, -0.222, 1.212))
HOLO_R = 0.088
HOLO_TILT = math.radians(12.0)


def _ring_at(rings, z):
    """Interpolate a ring tuple by z; accepts rings sorted either way."""
    seq = rings if rings[0][0] < rings[-1][0] else rings[::-1]
    if z <= seq[0][0]:
        return seq[0]
    if z >= seq[-1][0]:
        return seq[-1]
    for i in range(len(seq) - 1):
        a, b = seq[i], seq[i + 1]
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return tuple(a[k] + (b[k] - a[k]) * f for k in range(len(a)))
    return seq[-1]


def _super_y(ring, x, pad, sign):
    _, rx, ry, cx, cy, e = ring[0], ring[1], ring[2], ring[3], ring[4], ring[5]
    u = min(0.995, abs(x - cx) / rx)
    cc = u ** (1.0 / e)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * e)
    return cy + sign * (ry * s + pad)


def tunic_y(z, x=0.0, pad=0.0):
    return _super_y(_ring_at(TUNIC_RINGS, z), x, pad, -1.0)


def face_y(z, x=0.0):
    return _super_y(_ring_at(FACE_RINGS, z), x, 0.0, -1.0)


def cloak_pt(a_deg, z, out=1.0):
    _, rx, ry, cy = _ring_at(CLOAK_ROWS, z)
    a = math.radians(a_deg)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z)


def cloak_back_y(z, x, pad=0.0):
    _, rx, ry, cy = _ring_at(CLOAK_ROWS, z)
    u = min(0.995, abs(x) / rx)
    cc = u ** (1.0 / CLOAK_E)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * CLOAK_E)
    return cy + ry * s + pad


def hood_pt(a_deg, z, out=1.0):
    _, rx, ry, cy = _ring_at(HOOD_ROWS, z)
    a = math.radians(a_deg)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z)


def collar_pt(a_deg, z, out=1.0):
    _, rx, ry, cy = _ring_at(COLLAR_ROWS, z)
    a = math.radians(a_deg)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z)


def icol_pt(a_deg, z, out=1.0):
    _, rx, ry, cy = _ring_at(ICOL_ROWS, z)
    a = math.radians(a_deg)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z)


def _band(label, cx, cy, z, rx, ry, h, mat, *, segs=14, e=0.90):
    return loft(label, [
        (z - h * 0.5, rx, ry, cx, cy, e),
        (z + h * 0.5, rx, ry, cx, cy, e),
    ], mat, segs=segs, e=e)


# ---------------------------------------------------------------------------
# Boots and legs
# ---------------------------------------------------------------------------


def build_boots(m):
    for sgn, tag in ((1, "L"), (-1, "R")):
        cx = sgn * 0.088
        box("BootSole" + tag, (0.102, 0.252, 0.018), (cx, -0.050, 0.009), m["leather"], bevel=0.004, segments=1)
        loft("BootShoe" + tag, [
            (0.016, 0.049, 0.122, cx, -0.052, 0.72),
            (0.044, 0.052, 0.124, cx, -0.050, 0.72),
            (0.070, 0.051, 0.108, cx, -0.038, 0.78),
            (0.096, 0.048, 0.082, cx, -0.014, 0.85),
            (0.126, 0.048, 0.068, cx, 0.000, 0.90),
        ], m["leather"], segs=14, e=0.8)
        ellipsoid("BootToeCap" + tag, (0.045, 0.056, 0.034), (cx, -0.128, 0.046), m["leather_hi"], segs=10, rings=4)
        loft("BootShaft" + tag, [
            (0.112, 0.050, 0.066, cx, 0.000, 0.90),
            (0.220, 0.054, 0.070, cx, 0.002, 0.90),
            (0.340, 0.060, 0.077, cx, 0.004, 0.90),
            (0.440, 0.066, 0.081, cx, 0.006, 0.90),
            (0.505, 0.070, 0.081, cx, 0.006, 0.90),
        ], m["leather"], segs=14, e=0.90)
        loft("BootCuff" + tag, [
            (0.496, 0.072, 0.083, cx, 0.006, 0.90),
            (0.516, 0.081, 0.092, cx, 0.006, 0.90),
            (0.546, 0.080, 0.091, cx, 0.004, 0.90),
            (0.566, 0.070, 0.082, cx, 0.004, 0.90),
        ], m["leather_hi"], segs=14, e=0.90)
        _band("BootTopBand" + tag, cx, 0.004, 0.560, 0.0805, 0.0915, 0.009, m["gold"], segs=14)
        _band("BootStrapHigh" + tag, cx, 0.003, 0.300, 0.0600, 0.0770, 0.016, m["leather_hi"], segs=14)
        _band("BootStrapLow" + tag, cx, 0.000, 0.180, 0.0535, 0.0690, 0.016, m["leather_hi"], segs=14)
        ellipsoid("BootBuckleHigh" + tag, (0.006, 0.012, 0.010), (cx + sgn * 0.061, -0.010, 0.300), m["gold_hi"], segs=8, rings=3)
        ellipsoid("BootBuckleLow" + tag, (0.006, 0.010, 0.010), (cx + sgn * 0.055, -0.012, 0.180), m["gold_hi"], segs=8, rings=3)


def build_legs(m):
    for sgn, tag in ((1, "L"), (-1, "R")):
        cx = sgn * 0.086
        limb("Thigh" + tag, (cx, 0.004, 1.010), (cx, -0.004, 0.560), 0.079, 0.059, m["basalt_dark"], segs=12)
        limb("Knee" + tag, (cx, -0.004, 0.598), (cx, -0.002, 0.548), 0.061, 0.058, m["basalt_dark"], segs=12)


# ---------------------------------------------------------------------------
# Cloak, asymmetric mantle, tunic, collars, sash
# ---------------------------------------------------------------------------


def build_cloak(m):
    wrap_sheet("Cloak", CLOAK_ROWS, CLOAK_A0, CLOAK_A1, 25, 0.016, m["ink"])
    cols = 25
    hem = [cloak_pt(CLOAK_A0 + (CLOAK_A1 - CLOAK_A0) * c / (cols - 1), 0.095, 1.012) for c in range(cols)]
    tube("CloakHemTrim", hem, 0.0048, m["gold"], sides=4)
    hem2 = [cloak_pt(CLOAK_A0 + (CLOAK_A1 - CLOAK_A0) * c / (cols - 1), 0.155, 1.008) for c in range(cols)]
    tube("CloakHemLine", hem2, 0.0030, m["gold_dark"], sides=3)
    for a_deg, tag in ((CLOAK_A0, "L"), (CLOAK_A1, "R")):
        pts = [cloak_pt(a_deg, row[0], 1.008) for row in CLOAK_ROWS]
        tube("CloakFrontTrim" + tag, pts, 0.0046, m["gold"], sides=4)
    lin_rows = [(z, rx * 0.94, ry * 0.94, cy) for (z, rx, ry, cy) in CLOAK_ROWS[3:]]
    wrap_sheet("CloakLining", lin_rows, CLOAK_A0 + 0.6, CLOAK_A1 - 0.6, 17, 0.006, m["violet_dim"])
    # shoulder anchors: gold cloak claps at both front edges
    for a_deg, tag in ((CLOAK_A0, "L"), (CLOAK_A1, "R")):
        p = cloak_pt(a_deg, 1.405, 1.02)
        ellipsoid("CloakClasp" + tag, (0.012, 0.012, 0.012), (p[0], p[1] - 0.004, p[2]), m["gold_hi"], segs=8, rings=3)


def _mantle_point(ri, f, inset=0.0):
    z, rx, ry, cy = MANTLE_ROWS[ri]
    last = len(MANTLE_ROWS) - 1
    w = 0.0 if ri < last - 1 else (0.28 if ri == last - 1 else 1.0)
    a = math.radians(MANTLE_A0 + (MANTLE_A1 - MANTLE_A0) * f)
    zz = z - MANTLE_SWEEP * ((1.0 - f) ** 1.25) * w
    bulge = 1.0 + 0.030 * math.sin(math.pi * f)
    return ((rx - inset) * bulge * math.sin(a), cy - (ry - inset) * bulge * math.cos(a), zz)


def build_mantle(m):
    cols = 33
    outer, inner = [], []
    for ri in range(len(MANTLE_ROWS)):
        outer.append([_mantle_point(ri, c / (cols - 1), 0.0) for c in range(cols)])
        inner.append([_mantle_point(ri, c / (cols - 1), 0.016) for c in range(cols)])
    sheet("Mantle", outer, inner, m["ink"], smooth=True)
    li = len(MANTLE_ROWS) - 1
    hem = [_mantle_point(li, c / (cols - 1), -0.004) for c in range(cols)]
    tube("MantleHemTrim", hem, 0.0046, m["gold"], sides=4)
    for f, tag in ((0.0, "L"), (1.0, "R")):
        pts = [_mantle_point(ri, f, -0.003) for ri in range(len(MANTLE_ROWS))]
        tube("MantleEdgeTrim" + tag, pts, 0.0042, m["gold"], sides=4)
        p = _mantle_point(2, f, -0.003)
        ellipsoid("MantleStud" + tag, (0.008, 0.008, 0.008), (p[0] * 0.985, p[1], p[2] + 0.012), m["gold_hi"], segs=8, rings=3)


def build_mantle_clasp(m):
    for sgn, tag in ((1, "L"), (-1, "R")):
        p = _mantle_point(1, 0.0 if sgn > 0 else 1.0, 0.004)
        ellipsoid("MantleClasp" + tag, (0.014, 0.012, 0.014), (p[0], p[1] - 0.006, p[2] + 0.010), m["gold_hi"], segs=10, rings=4)
    sw = [(-0.168, 1.406), (-0.118, 1.383), (-0.062, 1.364), (0.0, 1.356),
          (0.062, 1.364), (0.118, 1.383), (0.168, 1.406)]
    pts = [(x, tunic_y(z, x, 0.019), z) for x, z in sw]
    tube("MantleChain", pts, 0.0036, m["gold"], sides=4)
    yc = tunic_y(1.356, 0.0, 0.024)
    ellipsoid("MantleMedallion", (0.030, 0.008, 0.030), (0.0, yc, 1.356), m["gold_dark"], segs=14, rings=5)
    torus("MantleMedallionRim", 0.029, 0.0048, m["gold_hi"], loc=(0.0, yc - 0.005, 1.356),
          rot=(math.pi / 2, 0.0, 0.0), major_seg=18, minor_seg=4)
    ellipsoid("MantleMedallionGem", (0.0095, 0.005, 0.0115), (0.0, yc - 0.011, 1.356), m["violet_hi"], segs=8, rings=3)


def build_tunic(m):
    loft("Tunic", TUNIC_RINGS, m["basalt"], segs=28, e=0.90)
    hem = [(0.1355 * math.cos(2 * math.pi * k / 18), 0.1065 * math.sin(2 * math.pi * k / 18), 0.860) for k in range(18)]
    tube("TunicHemTrim", hem + [hem[0]], 0.0030, m["gold_dark"], sides=3)

    zs = [1.392, 1.330, 1.266, 1.202, 1.140, 1.080, 1.020, 0.962, 0.905, 0.862]
    ws = [0.034, 0.040, 0.046, 0.050, 0.052, 0.052, 0.052, 0.052, 0.050, 0.046]
    centers = [(0.0, tunic_y(z, 0.0, 0.008), z) for z in zs]
    ribbon("Placket", centers, ws, 0.007, m["ink_dark"], normal=(0.0, -1.0, 0.0))
    for sgn, tag in ((1, "L"), (-1, "R")):
        pts = []
        for z, w in zip(zs, ws):
            x = sgn * w * 0.46
            pts.append((x, tunic_y(z, x, 0.0135), z))
        tube("PlacketPiping" + tag, pts, 0.0024, m["gold"], sides=3)
    # three gold studs above the thread crossing
    for k, z in enumerate((1.405, 1.340, 1.272)):
        ellipsoid("PlacketStud%d" % (k + 1), (0.0105, 0.0065, 0.0105),
                  (0.0, tunic_y(z, 0.0, 0.013), z), m["gold_hi"], segs=8, rings=3)
    # violet thread lacing (three X crossings) between sash and hem
    for k, (zt, zb) in enumerate(((0.985, 0.945), (0.945, 0.905), (0.905, 0.865))):
        zm = (zt + zb) * 0.5
        for sgn in (1, -1):
            pts = [(sgn * 0.040, tunic_y(zt, sgn * 0.040, 0.012), zt),
                   (0.0, tunic_y(zm, 0.0, 0.014), zm),
                   (-sgn * 0.040, tunic_y(zb, -sgn * 0.040, 0.012), zb)]
            tube("Lace%d%s" % (k + 1, "A" if sgn > 0 else "B"), pts, 0.0028, m["violet"], sides=4)
    for k, z in enumerate((0.985, 0.945, 0.905, 0.865)):
        for sgn in (1, -1):
            ellipsoid("LaceEyelet%d%s" % (k + 1, "L" if sgn > 0 else "R"), (0.0072, 0.0052, 0.0072),
                      (sgn * 0.040, tunic_y(z, sgn * 0.040, 0.013), z), m["gold_hi"], segs=8, rings=3)


def build_collars(m):
    wrap_sheet("StandingCollar", COLLAR_ROWS, COLLAR_A0, COLLAR_A1, 17, 0.010, m["ink"])
    top = [collar_pt(COLLAR_A0 + (COLLAR_A1 - COLLAR_A0) * c / 16, 1.662, 1.012) for c in range(17)]
    tube("StandingCollarPipe", top, 0.0042, m["gold"], sides=4)
    for a_deg, tag in ((COLLAR_A0, "L"), (COLLAR_A1, "R")):
        pts = [collar_pt(a_deg, row[0], 1.012) for row in COLLAR_ROWS]
        tube("StandingCollarEdge" + tag, pts, 0.0040, m["gold"], sides=3)
        p = collar_pt(a_deg, 1.60, 1.02)
        ellipsoid("StandingCollarStud" + tag, (0.007, 0.007, 0.009), (p[0], p[1] - 0.002, p[2]), m["gold_hi"], segs=8, rings=3)

    wrap_sheet("InnerCollar", ICOL_ROWS, ICOL_A0, ICOL_A1, 13, 0.008, m["ink"])
    itop = [icol_pt(ICOL_A0 + (ICOL_A1 - ICOL_A0) * c / 12, 1.552, 1.02) for c in range(13)]
    tube("InnerCollarRim", itop, 0.0030, m["gold"], sides=3)


def sash_pt(z, a_rad, out=1.0):
    _, rx, ry, cx, cy, e, amp = _ring_at(SASH_RINGS, z)
    c, s = math.cos(a_rad), math.sin(a_rad)
    pm = (1.0 + amp * math.cos(SASH_FOLDS * a_rad)) * out
    x = cx + rx * pm * (1.0 if c >= 0 else -1.0) * (abs(c) ** e)
    y = cy + ry * pm * (1.0 if s >= 0 else -1.0) * (abs(s) ** e)
    return (x, y, z)


def build_sash(m):
    pleat_loft("Sash", SASH_RINGS, m["crimson"], segs=40, folds=SASH_FOLDS)
    for z, tag in ((1.121, "Top"), (0.999, "Bottom")):
        pts = [sash_pt(z, 2 * math.pi * k / 30, 1.025) for k in range(30)]
        tube("SashBorder" + tag, pts + [pts[0]], 0.0034, m["gold"], sides=3)

    # knot on the left hip, two crimson tails
    ellipsoid("SashKnot", (0.040, 0.030, 0.036), (0.132, -0.074, 1.056), m["crimson"], segs=14, rings=5, rot=(0.0, 0.35, 0.45))
    ellipsoid("SashKnotBoss", (0.012, 0.007, 0.012), (0.141, -0.103, 1.060), m["gold_hi"], segs=10, rings=4)
    ellipsoid("SashKnotCord", (0.017, 0.013, 0.017), (0.113, -0.070, 1.058), m["crimson_dark"], segs=10, rings=4)

    tail_a = [(0.128, -0.088, 1.030), (0.150, -0.110, 0.960), (0.160, -0.122, 0.880),
              (0.166, -0.128, 0.800), (0.170, -0.130, 0.730), (0.172, -0.126, 0.670)]
    tail_b = [(0.114, -0.098, 1.020), (0.132, -0.118, 0.950), (0.141, -0.126, 0.880),
              (0.147, -0.130, 0.810), (0.150, -0.128, 0.760)]
    ribbon("SashTailA", tail_a, [0.048, 0.056, 0.058, 0.054, 0.048, 0.036], 0.006, m["crimson"], normal=(0.66, -0.75, 0.0))
    ribbon("SashTailB", tail_b, [0.040, 0.046, 0.044, 0.040, 0.030], 0.006, m["crimson_dark"], normal=(0.60, -0.80, 0.0))
    for tag, tail in (("A", tail_a), ("B", tail_b)):
        ex, ey, ez = tail[-1]
        ellipsoid("SashTailAglet" + tag, (0.019, 0.007, 0.006), (ex, ey - 0.002, ez - 0.004), m["gold"], segs=8, rings=3, rot=(0.0, 0.0, 0.6))
        for k in (-1, 0, 1):
            p0 = (ex + k * 0.010, ey - 0.002, ez - 0.010)
            p1 = (ex + k * 0.012, ey - 0.004, ez - 0.042)
            limb("SashFringe%s%d" % (tag, k + 2), p0, p1, 0.0030, 0.0012, m["crimson_dark"], segs=4)


def build_spool(m):
    """A wound spool of shadow-violet thread tucked at the right hip."""
    sx, sy = -0.152, -0.060
    limb("SpoolCore", (sx, sy, 0.936), (sx, sy, 1.010), 0.017, 0.017, m["leather"], segs=10)
    limb("SpoolThread", (sx, sy, 0.952), (sx, sy, 0.994), 0.0225, 0.0225, m["violet"], segs=12)
    for z in (0.958, 0.970, 0.982):
        ellipse_band("SpoolWind%03d" % int(z * 1000), 0.0232, 0.0232, 0.0024, m["violet_hi"],
                     loc=(sx, sy, z), major_seg=14, minor_seg=3)
    ellipsoid("SpoolFlangeTop", (0.026, 0.026, 0.004), (sx, sy, 1.012), m["gold_dark"], segs=12, rings=3)
    ellipsoid("SpoolFlangeBot", (0.026, 0.026, 0.004), (sx, sy, 0.930), m["gold_dark"], segs=12, rings=3)
    tube("SpoolLooseThread", [(sx - 0.012, sy + 0.002, 0.936), (sx - 0.020, sy + 0.004, 0.905),
                              (sx - 0.012, sy + 0.006, 0.878), (sx - 0.016, sy + 0.008, 0.850)], 0.0026, m["violet"], sides=4)


# ---------------------------------------------------------------------------
# Arms and hands
# ---------------------------------------------------------------------------


def build_arms(m):
    for tag, sh, el, wr in (
        ("L", (0.196, -0.006, 1.385), (0.262, 0.030, 1.135), (0.296, -0.150, 1.128)),
        ("R", (-0.196, -0.006, 1.385), (-0.262, 0.024, 1.135), (-0.280, -0.082, 0.985)),
    ):
        sh, el, wr = Vector(sh), Vector(el), Vector(wr)
        ellipsoid("ShoulderCap" + tag, (0.063, 0.060, 0.058), tuple(sh), m["basalt"], segs=12, rings=5)
        cuff("ShoulderRing" + tag, tuple(sh + (el - sh) * 0.22), tuple((el - sh).normalized()),
             0.0585, 0.0032, m["gold"], major_seg=14, minor_seg=3)
        limb("SleeveUpper" + tag, tuple(sh), tuple(el), 0.058, 0.046, m["basalt"], segs=12)
        ellipsoid("Elbow" + tag, (0.047, 0.047, 0.045), tuple(el), m["basalt"], segs=10, rings=4)
        limb("SleeveFore" + tag, tuple(el), tuple(wr), 0.046, 0.036, m["basalt"], segs=12)
        d = (wr - el).normalized()
        c0 = wr - d * 0.088
        c1 = wr - d * 0.002
        limb("Cuff" + tag, tuple(c0), tuple(c1), 0.039, 0.045, m["ink"], segs=12)
        cuff("CuffRim" + tag, tuple(c1), tuple(d), 0.046, 0.0042, m["gold"], major_seg=16, minor_seg=4)
        cuff("CuffBand" + tag, tuple(c0 - d * 0.004), tuple(d), 0.0405, 0.0034, m["gold_dark"], major_seg=16, minor_seg=3)
        for k, t in enumerate((0.22, 0.34, 0.46)):
            p = el + (wr - el) * t
            rr = 0.046 + (0.036 - 0.046) * t + 0.004
            limb("WrapBand%s%d" % (tag, k + 1), tuple(p - d * 0.007), tuple(p + d * 0.007), rr, rr,
                 m["basalt_hi"], segs=12)


def build_hands(m):
    # left: open palm turned up beneath the holo spool
    ellipsoid("PalmL", (0.031, 0.043, 0.019), (0.305, -0.199, 1.126), m["skin"], segs=12, rings=5, rot=(0.10, 0.0, -0.06))
    ellipsoid("WristL", (0.031, 0.024, 0.024), (0.297, -0.156, 1.128), m["skin"], segs=10, rings=4)
    for k in range(4):
        x = 0.305 + (k - 1.5) * 0.0145
        pts = [(x, -0.232, 1.126), (x, -0.252, 1.127), (x, -0.266, 1.134), (x, -0.271, 1.142)]
        tube("FingerL%d" % (k + 1), pts, 0.0064, m["skin"], sides=5)
    tube("ThumbL", [(0.281, -0.196, 1.124), (0.270, -0.214, 1.130), (0.272, -0.232, 1.139)], 0.0072, m["skin"], sides=5)

    # right: fist closed around the needle shaft
    ellipsoid("PalmR", (0.031, 0.026, 0.043), (-0.286, -0.113, 0.940), m["skin"], segs=12, rings=5, rot=(0.12, 0.08, 0.0))
    ellipsoid("WristR", (0.028, 0.026, 0.030), (-0.281, -0.088, 0.972), m["skin"], segs=10, rings=4)
    for k, z in enumerate((0.972, 0.951, 0.930, 0.911)):
        pts = [(-0.270, -0.118, z + 0.004), (-0.283, -0.146, z), (-0.298, -0.160, z),
               (-0.314, -0.151, z), (-0.316, -0.130, z + 0.003)]
        tube("FingerR%d" % (k + 1), pts, 0.0064, m["skin"], sides=5)
    tube("ThumbR", [(-0.267, -0.118, 0.968), (-0.283, -0.138, 0.982), (-0.300, -0.150, 0.978)], 0.0072, m["skin"], sides=5)


# ---------------------------------------------------------------------------
# Head, hair
# ---------------------------------------------------------------------------


def build_head(m):
    limb("Neck", (0.0, -0.004, 1.430), (0.0, -0.010, 1.570), 0.046, 0.040, m["skin"], segs=14)
    loft("Face", FACE_RINGS, m["skin"], segs=22, e=0.90)

    for sgn, tag in ((1, "L"), (-1, "R")):
        ellipsoid("Ear" + tag, (0.008, 0.017, 0.026), (sgn * 0.080, -0.002, 1.628), m["skin"],
                  segs=8, rings=4, rot=(0.0, 0.0, sgn * 0.25))
        ex = sgn * 0.030
        yw = face_y(1.637, ex) - 0.0015
        ellipsoid("EyeWhite" + tag, (0.0145, 0.0054, 0.0062), (ex, yw, 1.637), m["eye_white"], segs=12, rings=4)
        ellipsoid("Iris" + tag, (0.0058, 0.0030, 0.0058), (ex, yw - 0.0038, 1.637), m["iris"], segs=10, rings=4)
        ellipsoid("Pupil" + tag, (0.0028, 0.0018, 0.0028), (ex, yw - 0.0060, 1.637), m["black"], segs=8, rings=3)
        ellipsoid("EyeGlint" + tag, (0.0014, 0.0010, 0.0014), (ex - 0.0022, yw - 0.0070, 1.6388), m["eye_white"], segs=6, rings=3)
        lash = [(sgn * 0.0155, face_y(1.6428, 0.0155) - 0.0022, 1.6428),
                (sgn * 0.0225, face_y(1.6455, 0.0225) - 0.0028, 1.6454),
                (sgn * 0.0305, face_y(1.6458, 0.0305) - 0.0032, 1.6456),
                (sgn * 0.0395, face_y(1.6442, 0.0395) - 0.0026, 1.6442),
                (sgn * 0.0470, face_y(1.6400, 0.0470) - 0.0012, 1.6405)]
        tube("LashLine" + tag, lash, 0.0019, m["black"], sides=4)
        brow = [(sgn * 0.0125, face_y(1.6565, 0.0125) - 0.0018, 1.6565),
                (sgn * 0.0250, face_y(1.6610, 0.0250) - 0.0022, 1.6610),
                (sgn * 0.0385, face_y(1.6620, 0.0385) - 0.0022, 1.6620),
                (sgn * 0.0510, face_y(1.6578, 0.0510) - 0.0015, 1.6580)]
        tube("Brow" + tag, brow, 0.0025, m["hair"], sides=4)

    leaf("Nose", (0.0, face_y(1.660, 0.0) + 0.003, 1.660),
         (0.0, face_y(1.606, 0.0) - 0.012, 1.606), 0.020, 0.028, m["skin"],
         normal=(0.0, -1.0, 0.12), widest=0.38)
    ellipsoid("NoseTip", (0.0095, 0.0078, 0.0078), (0.0, face_y(1.608, 0.0) - 0.008, 1.608), m["skin"], segs=10, rings=4)
    ellipsoid("LipsUpper", (0.0160, 0.0056, 0.0038), (0.0, face_y(1.5940, 0.0) - 0.0010, 1.5948), m["lips"], segs=10, rings=4)
    ellipsoid("LipsLower", (0.0128, 0.0058, 0.0042), (0.0, face_y(1.5865, 0.0) - 0.0006, 1.5862), m["lips"], segs=10, rings=4)
    ellipsoid("Chin", (0.016, 0.008, 0.009), (0.0, face_y(1.5600, 0.0) + 0.004, 1.5590), m["skin"], segs=10, rings=4)


def build_hair(m):
    ellipsoid("HairTop", (0.076, 0.084, 0.038), (0.0, -0.002, 1.704), m["hair"], segs=16, rings=5)
    ellipsoid("HairFringeA", (0.040, 0.022, 0.018), (0.026, -0.074, 1.696), m["hair"], segs=12, rings=4, rot=(0.15, 0.25, 0.35))
    ellipsoid("HairFringeB", (0.030, 0.020, 0.016), (-0.022, -0.076, 1.693), m["hair"], segs=12, rings=4, rot=(0.12, -0.2, -0.3))
    ellipsoid("HairFringeC", (0.020, 0.018, 0.013), (0.053, -0.066, 1.684), m["hair_hi"], segs=10, rings=4, rot=(0.1, 0.3, 0.5))
    ellipsoid("HairFringeD", (0.018, 0.016, 0.012), (-0.048, -0.066, 1.684), m["hair"], segs=10, rings=4, rot=(0.1, -0.3, -0.5))
    for sgn, tag in ((1, "L"), (-1, "R")):
        ellipsoid("HairSide" + tag, (0.010, 0.024, 0.034), (sgn * 0.076, -0.024, 1.630), m["hair"], segs=10, rings=4)
        ellipsoid("HairLock" + tag, (0.008, 0.012, 0.026), (sgn * 0.064, -0.062, 1.668), m["hair"], segs=8, rings=3, rot=(0.2, 0.0, sgn * 0.3))


def build_hood(m):
    wrap_sheet("HoodBack", HOOD_ROWS, HOOD_A0, HOOD_A1, 19, 0.020, m["ink"])
    wrap_sheet("HoodLining", HOOD_LINING_ROWS, 54.0, 306.0, 15, 0.006, m["violet_dim"])
    loft("HoodCrown", HOOD_CROWN, m["ink"], segs=18, e=0.96)

    ex = Vector((0.104, 0.0, 0.0))
    ey = HOOD_EY
    ez = ex.cross(ey).normalized()
    torus_axes("HoodRim", HOOD_CENTER, ex, ey, ez, 1.0, 0.0145, m["ink"], major_seg=26, minor_seg=5)
    torus_axes("HoodRimPipe", HOOD_CENTER, ex * 1.035, ey * 1.035, ez, 1.0, 0.0038, m["gold"], major_seg=24, minor_seg=3)

    for a_deg, tag in ((HOOD_A0, "L"), (HOOD_A1, "R")):
        pts = [hood_pt(a_deg, row[0], 1.012) for row in HOOD_ROWS]
        tube("HoodEdgeTrim" + tag, pts, 0.0042, m["gold"], sides=3)

    seam = [hood_pt(180.0, z, 1.007) for z in (1.530, 1.600, 1.660, 1.710, 1.742)]
    seam += [(0.0, 0.092, 1.770), (0.0, 0.060, 1.786)]
    tube("HoodBackSeam", seam, 0.0030, m["violet"], sides=3)
    for k, i in enumerate((1, 3)):
        x, y, z = seam[i]
        ellipsoid("HoodSeamBead%d" % (k + 1), (0.0052, 0.0052, 0.0052), (x, y, z), m["violet_hi"], segs=8, rings=3)
    # crown seam ring + gold tip bead
    ring = []
    for k in range(18):
        a = 2.0 * math.pi * k / 18
        ring.append((0.118 * 1.008 * math.sin(a), -0.024 - 0.134 * 1.008 * math.cos(a), 1.744))
    tube("HoodCrownTrim", ring + [ring[0]], 0.0036, m["gold"], sides=3)
    ellipsoid("HoodTipBead", (0.0075, 0.0075, 0.0075), (0.0, 0.0, 1.7935), m["gold_hi"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Needle, thread, holo spool
# ---------------------------------------------------------------------------


def _needle_pt(t):
    return NEEDLE_TOP.lerp(NEEDLE_TIP, t)


def build_needle(m):
    d = (NEEDLE_TIP - NEEDLE_TOP).normalized()
    limb("NeedleShaftA", tuple(_needle_pt(0.05)), tuple(_needle_pt(0.42)), 0.0052, 0.0042, m["steel"], segs=8)
    limb("NeedleShaftB", tuple(_needle_pt(0.42)), tuple(_needle_pt(0.78)), 0.0042, 0.0024, m["steel"], segs=8)
    limb("NeedleTip", tuple(_needle_pt(0.78)), tuple(_needle_pt(1.0)), 0.0024, 0.0005, m["steel"], segs=8)
    eye_c = _needle_pt(0.033)
    ex = d * 0.0125
    ey = Vector((0.0, 1.0, 0.0))
    ey = (ey - d * ey.dot(d)).normalized() * 0.0058
    ez = ex.cross(ey).normalized()
    torus_axes("NeedleEye", eye_c, ex, ey, ez, 1.0, 0.0022, m["gold_hi"], major_seg=12, minor_seg=3)


def build_thread(m):
    pts = [
        (-0.304, -0.138, 1.086),
        (-0.293, -0.146, 1.104),
        (-0.252, -0.150, 1.116),
        (-0.196, -0.144, 1.126),
        (-0.130, tunic_y(1.140, -0.130, 0.017), 1.140),
        (-0.064, tunic_y(1.166, -0.064, 0.017), 1.166),
        (0.004, tunic_y(1.188, 0.004, 0.017), 1.188),
        (0.060, tunic_y(1.206, 0.060, 0.017), 1.206),
        (0.096, tunic_y(1.220, 0.096, 0.017), 1.220),
        (0.132, -0.115, 1.224),
        (0.168, -0.155, 1.226),
        (0.200, -0.196, 1.222),
        (HOLO_C.x - HOLO_R, HOLO_C.y, HOLO_C.z),
    ]
    tube("ThreadChest", pts, 0.0032, m["violet"], sides=4)
    for i, k in enumerate((4, 6, 8, 10, 12)):
        x, y, z = pts[k]
        ellipsoid("ThreadBead%d" % (i + 1), (0.0062, 0.0062, 0.0062), (x, y - 0.002, z),
                  m["violet_hi"], segs=8, rings=3)


def build_sigil(m):
    n = 28
    pts = []
    for i in range(n):
        t = i / (n - 1)
        ang = math.radians(205.0) + 2.0 * math.pi * 1.55 * t
        r = 0.010 + 0.070 * t
        x = r * math.cos(ang)
        z = 1.135 + r * math.sin(ang) * 1.10
        y = cloak_back_y(z, x, 0.010)
        pts.append((x, y, z))
    tube("ThreadSigilBack", pts, 0.0030, m["violet"], sides=4)
    for i, k in enumerate((0, 10, 18, 27)):
        x, y, z = pts[k]
        ellipsoid("SigilBead%d" % (i + 1), (0.0050, 0.0050, 0.0050), (x, y, z), m["violet_hi"], segs=8, rings=3)


def _holo_axes():
    ex = Vector((HOLO_R, 0.0, 0.0))
    ey = Vector((0.0, HOLO_R * math.cos(HOLO_TILT), HOLO_R * math.sin(HOLO_TILT)))
    ez = ex.cross(ey).normalized()
    return ex, ey, ez


def build_holo(m):
    ex, ey, ez = _holo_axes()
    torus_axes("HoloRing", HOLO_C, ex, ey, ez, 1.0, 0.0048, m["cyan"], major_seg=30, minor_seg=4)
    torus_axes("HoloRingInner", HOLO_C + Vector((0.0, 0.0, 0.004)), ex * 0.80, ey * 0.80, ez, 1.0,
               0.0022, m["cyan_dim"], major_seg=24, minor_seg=3)
    for k in range(3):
        a = math.radians(30.0 + 120.0 * k)
        p = HOLO_C + ex * math.cos(a) + ey * math.sin(a)
        ellipsoid("HoloNode%d" % (k + 1), (0.011, 0.011, 0.007), tuple(p), m["cyan_hi"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Assembly
# ---------------------------------------------------------------------------


def build_jungen():
    global _ACTIVE
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("JUN", col, {})
    m = make_materials_jungen()
    _ACTIVE.mats = m
    for fn in (build_boots, build_legs, build_cloak, build_mantle, build_mantle_clasp,
               build_tunic, build_collars, build_sash, build_spool, build_arms, build_hands,
               build_head, build_hair, build_hood, build_needle, build_thread, build_sigil,
               build_holo):
        fn(m)
    return _ACTIVE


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
    ex["jungenUmbra"] = payload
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
    tc_names = []
    for node in doc.get("nodes", []):
        if "mesh" in node:
            me = doc["meshes"][node["mesh"]]
            if any("TEXCOORD_0" in p["attributes"] for p in me["primitives"]):
                tc_names.append(node.get("name"))
    return {"imageCount": len(imgs), "images": imgs,
            "textureCount": len(doc.get("textures", [])),
            "samplers": doc.get("samplers", []),
            "meshesWithTexcoord0": len(tc_names),
            "allImagesEmbedded": (len(imgs) == 0) or (
                all(i["embedded"] for i in imgs)
                and all(i.get("mimeType") in ("image/jpeg", "image/png") for i in imgs)),
            "note": "no textures embedded (all PBR factors)" if not imgs else "textures embedded"}


def validate_glb_structure(path):
    """Independent structural read-back: header, chunk sizes, buffer views, accessors."""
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
        problems.append("buffer[0].byteLength %r > BIN chunk %d" % (
            bufs[0].get("byteLength") if bufs else None, blen))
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
    return {"ok": not problems, "problems": problems, "glbBytes": len(data),
            "jsonChunkBytes": jlen, "binChunkBytes": blen,
            "nodes": len(doc.get("nodes", [])), "meshes": len(doc.get("meshes", [])),
            "materials": len(doc.get("materials", [])),
            "images": len(doc.get("images", [])), "textures": len(doc.get("textures", [])),
            "extensionsUsed": doc.get("extensionsUsed", []),
            "extensionsRequired": doc.get("extensionsRequired", []),
            "animations": len(doc.get("animations", [])),
            "skins": len(doc.get("skins", [])),
            "cameras": len(doc.get("cameras", []))}


def roundtrip_import(path):
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path))
        objs = list(bpy.context.scene.objects)
        meshes = [o for o in objs if o.type == "MESH"]
        tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
        imgs = [i.name for i in bpy.data.images if i.name not in ("Render Result", "Viewer Node")]
        mats = sorted({m.name for o in meshes for m in o.data.materials if m})
        xs, ys, zs = [], [], []
        for o in meshes:
            for v in o.data.vertices:
                w = o.matrix_world @ v.co
                xs.append(w.x)
                ys.append(w.y)
                zs.append(w.z)
        return {"ok": True, "objects": len(objs), "meshes": len(meshes), "tris": tris,
                "materials": len(mats), "images": imgs,
                "boundsBlenderZUp": {
                    "min": [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)],
                    "max": [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)]},
                "height": round(max(zs) - min(zs), 4)}
    except Exception as exc:
        return {"ok": False, "error": "%s: %s" % (type(exc).__name__, exc)}


# ---------------------------------------------------------------------------
# Studio / render / export / audit library (same conventions as chancery_scribe.py)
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
        ny, nz = -dz, dy
        outer.append([(x, y, z) for x in xs])
        inner.append([(x, y - ny * thick, z - nz * thick) for x in xs])
    return sheet(label, outer, inner, mat, smooth=True)


def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("MA_VGD_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 0.9
        gl.inputs["Size"].default_value = 7.0
        gl.inputs["Strength"].default_value = 0.30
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
        export_image_format="AUTO",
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
    """Drop Blender's render-date tEXt chunks so the preview PNG bytes are stable."""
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
# Studio for the 1200 x 1200 preview (never exported)
# ---------------------------------------------------------------------------


def setup_studio_jungen(scene):
    global _ACTIVE
    prev = _ACTIVE
    col = new_collection("COL_JU_UMBRA_STUDIO")
    _ACTIVE = Ctx("JUNSTUDIO", col, {})
    floor_mat = _new_material("MAT-JU-UMB-STUDIO-Cyc", (0.020, 0.024, 0.040), 0.14, 0.40)
    cyc = build_cyclorama("Cyc", floor_mat)

    world = bpy.data.worlds.new("JU-UMB-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.011, 0.013, 0.025, 1.0)
        bg.inputs["Strength"].default_value = 0.34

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
    lights["key"] = area("STUDIO-JUN-Key", (-2.4, -3.1, 3.1), 340.0, (1.0, 0.87, 0.74), 2.2)
    lights["fill"] = area("STUDIO-JUN-Fill", (2.8, -2.7, 1.9), 70.0, (0.62, 0.74, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-JUN-RimWarm", (2.0, 2.1, 3.0), 450.0, (1.0, 0.72, 0.45), 1.6)
    lights["rim_cool"] = area("STUDIO-JUN-RimCool", (-2.1, 2.1, 2.8), 520.0, (0.35, 0.62, 1.0), 1.6)
    lights["top"] = area("STUDIO-JUN-Top", (0.3, 0.4, 4.3), 80.0, (1.0, 0.92, 0.82), 1.5)
    lights["back"] = area("STUDIO-JUN-Back", (0.0, 2.5, 3.9), 26.0, (0.55, 0.64, 0.88), 2.4)
    lights["face"] = area("STUDIO-JUN-FaceKey", (0.85, -2.1, 2.05), 26.0, (1.0, 0.94, 0.86), 1.2)
    lights["floor"] = area("STUDIO-JUN-FloorFill", (0.2, -1.4, 0.25), 22.0, (0.66, 0.62, 1.0), 1.8)

    cam_data = bpy.data.cameras.new("STUDIO-JUN-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-JUN-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    _ACTIVE = prev
    return {"col": col, "lights": lights, "cam": cam, "cyc": cyc}


def position_lights_jungen(studio, height, target_z, face_z):
    k = height / 2.0
    pos = {
        "key": (-2.5, -3.1, 1.55 + 1.70 * k),
        "fill": (2.8, -2.7, 0.80 + 0.95 * k),
        "rim_warm": (2.2, 2.3, 1.40 + 1.60 * k),
        "rim_cool": (-2.3, 2.2, 1.15 + 1.45 * k),
        "top": (0.3, 0.4, 2.05 + 1.55 * k),
        "back": (0.0, 2.5, 1.95 + 1.50 * k),
        "face": (0.80, -2.0, 1.55 + 0.40 * k),
        "floor": (0.2, -1.5, 0.22),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        if key == "face":
            look_at(obj, (0.0, -0.06, face_z))
        elif key == "floor":
            look_at(obj, (0.0, 0.0, 0.55))
        else:
            look_at(obj, (0.0, 0.0, target_z * 1.05))


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main():
    started = time.time()
    scene = reset_scene()
    print("JUNGEN_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_jungen()
    bpy.context.view_layer.update()

    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (HEIGHT_BAND[0] <= raw_height <= HEIGHT_BAND[1]):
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
    mat_names = sorted({m.name for o in ctx.objects for m in o.data.materials if m})
    top_objs = sorted(
        ((max((o.matrix_world @ v.co).z for v in o.data.vertices), o.name) for o in ctx.objects),
        reverse=True)[:8]
    tri_objs = sorted(
        ((sum(len(p.vertices) - 2 for p in o.data.polygons), o.name) for o in ctx.objects),
        reverse=True)[:14]
    print("MODEL_STATS", json.dumps({
        "asset": ASSET,
        "objects": len(ctx.objects),
        "verts": verts,
        "tris": tris,
        "materials": mat_names,
        "materialCount": len(mat_names),
        "min": [round(v, 4) for v in lo],
        "max": [round(v, 4) for v in hi],
        "size": [round(hi[i] - lo[i], 4) for i in range(3)],
        "height": round(height, 4),
    }))
    print("TOP_OBJECTS", [(round(z, 4), n) for z, n in top_objs])
    print("TRI_HEAVY", [(t, n) for t, n in tri_objs])
    low_objs = sorted((min((o.matrix_world @ v.co).z for v in o.data.vertices), o.name)
                      for o in ctx.objects)[:8]
    print("LOW_OBJECTS", [(round(z, 4), n) for z, n in low_objs])
    if abs(lo[2]) > 1e-4:
        raise RuntimeError("grounding check failed: minZ=%r (must be 0.0)" % (lo[2],))
    if not (HEIGHT_BAND[0] <= height <= HEIGHT_BAND[1]):
        raise RuntimeError("height band failed: %.4f (must be %.2f-%.2f)" % (height, HEIGHT_BAND[0], HEIGHT_BAND[1]))
    if not (TRI_BAND[0] <= tris <= TRI_BAND[1]):
        raise RuntimeError("triangle budget failed: %d (must be %d-%d)" % (tris, TRI_BAND[0], TRI_BAND[1]))
    if len(ctx.objects) > 400:
        raise RuntimeError("object budget exceeded: %d > 400" % len(ctx.objects))
    if len(mat_names) > 26:
        raise RuntimeError("material budget exceeded: %d > 26" % len(mat_names))

    studio = setup_studio_jungen(scene)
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
    glb_rel = DRAFT_GLB_REL if DRAFT else GLB_REL
    glb_path = ROOT / glb_rel
    glb_path.parent.mkdir(parents=True, exist_ok=True)
    export_glb(ctx.objects, glb_path)
    if not glb_path.exists() or glb_path.stat().st_size < 1024:
        raise RuntimeError("GLB export failed: %s" % glb_path)

    payload = {
        "asset": ASSET, "title": TITLE,
        "generator": "scripts/blender/jungen_umbra.py",
        "blender": bpy.app.version_string,
        "objects": len(ctx.objects), "vertices": verts, "triangles": tris,
        "heightM": round(height, 4),
        "materials": len(mat_names),
        "textureEmbedded": False,
        "coordinateSystem": "glTF Y-up; faces +Z; origin at feet on ground",
        "units": "metres", "rig": "none (static display model)",
        "palette": {"shadowViolet": VIOLET_HEX, "ink": "ink-black cloak",
                    "basalt": "basalt-grey tunic", "crimson": "crimson sash", "holo": "cyan"},
        "motifs": ["hood up + swept standing collar", "asymmetric left-swept shoulder mantle",
                   "violet thread from the needle eye to the holo spool",
                   "violet thread spiral sigil on the cloak back",
                   "violet hood lining", "wound spool at the right hip"],
    }
    embed_asset_extras(glb_path, payload)

    glb_check = inspect_glb(glb_path)
    glb_sha, glb_bytes = sha256_file(glb_path)
    tex_info = inspect_texture_embedding(glb_path)
    struct_info = validate_glb_structure(glb_path)
    print("EXPORTED", str(glb_path), glb_bytes, glb_sha,
          "tris=" + str(glb_check["triangles"]), "nodes=" + str(glb_check["nodes"]))
    print("TEXTURE_EMBEDDING", json.dumps(tex_info))
    print("GLB_STRUCTURE", json.dumps(struct_info))
    if not struct_info["ok"]:
        raise RuntimeError("GLB structure validation failed: %r" % struct_info["problems"])
    if not tex_info["allImagesEmbedded"]:
        raise RuntimeError("texture embedding check failed: %r" % tex_info)
    gb = glb_check["worldBoundsYUp"]
    print("GLB_BOUNDS_CHECK", "height=%.4f" % (gb["max"][1] - gb["min"][1]),
          "min_y=%.4f" % gb["min"][1],
          "center_xz=%.4f,%.4f" % ((gb["min"][0] + gb["max"][0]) * 0.5,
                                  (gb["min"][2] + gb["max"][2]) * 0.5))

    # ---- hero preview render ----
    cam = studio["cam"]
    face_z = 1.622 * (height / 1.796)
    position_lights_jungen(studio, height, (lo[2] + hi[2]) * 0.5, face_z)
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
    preview_rel = DRAFT_PREVIEW_REL if DRAFT else PREVIEW_REL
    preview_path = ROOT / preview_rel
    preview_path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(preview_path)
    bpy.ops.render.render(write_still=True)
    if not preview_path.exists() or preview_path.stat().st_size < 1024:
        raise RuntimeError("preview render failed: %s" % preview_path)
    dropped = strip_png_text_chunks(preview_path)
    print("PNG_TEXT_METADATA_DROPPED", dropped)
    p_sha, p_bytes = sha256_file(preview_path)
    print("RENDERED", str(preview_path), p_bytes)

    # ---- GLB round-trip: re-import the delivered file in a fresh scene ----
    rt = roundtrip_import(glb_path)
    print("GLB_ROUNDTRIP", json.dumps(rt))

    manifest = {
        "asset": ASSET, "title": TITLE, "generator": "scripts/blender/jungen_umbra.py",
        "generatorSha256": sha256_file(Path(__file__))[0],
        "blender": bpy.app.version_string,
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materials": mat_names, "materialCount": len(mat_names),
        "bounds": {"min": [round(v, 4) for v in lo], "max": [round(v, 4) for v in hi]},
        "heightM": round(height, 4),
        "glb": {"path": glb_rel, "bytes": glb_bytes, "sha256": glb_sha, "check": glb_check},
        "textures": tex_info, "glbStructure": struct_info,
        "preview": {"path": preview_rel, "bytes": p_bytes, "sha256": p_sha, "size": PREVIEW_SIZE},
        "audit": {"mesh": (audit.get("mesh") or {}),
                  "scene": (audit.get("scene") or {}),
                  "available": audit.get("available"), "reason": audit.get("reason")},
        "roundtrip": rt,
        "palette": {"shadowViolet": VIOLET_HEX},
        "topObjects": [{"name": n, "maxZ": round(z, 4)} for z, n in top_objs],
        "camera": {"direction": list(CAMERA_DIRECTION), "lensMm": CAMERA_LENS,
                   "margin": CAMERA_MARGIN},
    }
    print("JUNGEN_MANIFEST_JSON " + json.dumps(manifest, ensure_ascii=False))
    print("SUMMARY", json.dumps({
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materialCount": len(mat_names),
        "glb_bytes": glb_bytes, "glb_sha256": glb_sha,
        "heightM": round(height, 4),
        "mesh_verdict": (audit.get("mesh") or {}).get("state"),
        "scene_verdict": (scene_brief or {}).get("state"),
        "preview": preview_rel,
    }))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
