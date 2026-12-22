#!/usr/bin/env python3
"""Mädchen Vanguard — adult elite officer of Atlantis — a Blender-built character GLB.

Built from the lore plate src/assets/images/lore_atlantis_madchen_vanguard.jpg
(the adult vanguard officer at centre: ink-black high-collar military coat with
gold piping and buttons, gold fringed epaulettes, crimson waist sash, braided
dark hair with a small brass laurel diadem, long dark boots and gauntlets, a
straight sword point-down in the left hand, and the Mädchen signature cyan holo
ring floating behind/above the shoulders — the plate shows cyan holo circles
over the city).

Rebuild (headless, DSH Blender tools):
    blender_run(action='submit', kind='headless',
                script_file='scripts/blender/madchen_vanguard.py',
                preload='workflow.audit', workdir='<repo>',
                outdir='artifacts/madchen-vanguard-run')
Env: MADCHEN_DRAFT=1     -> 800 px / 24-sample preview into artifacts/ (no deliverable overwrite)
     MADCHEN_CAM='x,y,z' -> alternate preview camera direction for review only
Everything is deterministic: fixed constants only, no random seeds or clock.

Authoring: Blender Z-up, metres, faces -Y, +X is the character's left, feet on z=0.
Runtime (glTF Y-up): Blender (x, y, z) -> glTF (x, z, -y); the character faces +Z.
Helper library adapted from scripts/blender/aether_flamen.py (same repo conventions).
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
ASSET = "madchen_vanguard"
TITLE = "Mädchen Vanguard, Officer of the Vanguard"
COLLECTION = "COL_MA_VANGUARD"
PLATE_REL = "src/assets/images/lore_atlantis_madchen_vanguard.jpg"

DRAFT = os.environ.get("MADCHEN_DRAFT") == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

GLB_REL = "public/models/madchen_vanguard.glb"
PREVIEW_REL = "docs/visuals/character_madchen_vanguard_preview.png"
DRAFT_PREVIEW_REL = "artifacts/madchen-vanguard/draft_preview.png"

# three-quarter view from the character's left / front (+X, -Y, above)
CAMERA_DIRECTION = (0.42, -1.0, 0.255)
_env_cam = os.environ.get("MADCHEN_CAM")
if _env_cam:
    CAMERA_DIRECTION = tuple(float(v) for v in _env_cam.split(","))
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 1.86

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
# Mädchen Vanguard — materials (23, no embedded textures)
# ===========================================================================


def make_materials_madchen():
    m = {
        "coat": _new_material("MAT-MA-VGD-CoatInkWool", (0.015, 0.016, 0.022), 0.0, 0.80),
        "coat_dark": _new_material("MAT-MA-VGD-CoatLining", (0.006, 0.006, 0.009), 0.0, 0.88),
        "trouser": _new_material("MAT-MA-VGD-TrouserCharcoal", (0.022, 0.022, 0.028), 0.0, 0.85),
        "gold": _new_material("MAT-MA-VGD-GoldBraid", (0.60, 0.41, 0.12), 0.92, 0.32),
        "gold_hi": _new_material("MAT-MA-VGD-GoldBright", (0.86, 0.64, 0.25), 0.95, 0.20),
        "gold_dark": _new_material("MAT-MA-VGD-GoldShadow", (0.18, 0.125, 0.045), 0.80, 0.52),
        "crimson": _new_material("MAT-MA-VGD-CrimsonSash", (0.21, 0.012, 0.020), 0.0, 0.62),
        "crimson_dark": _new_material("MAT-MA-VGD-CrimsonDeep", (0.068, 0.006, 0.010), 0.0, 0.72),
        "leather": _new_material("MAT-MA-VGD-LeatherBlack", (0.016, 0.012, 0.011), 0.0, 0.48),
        "leather_hi": _new_material("MAT-MA-VGD-LeatherCalf", (0.042, 0.030, 0.022), 0.0, 0.40),
        "brass": _new_material("MAT-MA-VGD-BrassGuard", (0.62, 0.43, 0.13), 0.90, 0.30),
        "steel": _new_material("MAT-MA-VGD-BladeSteel", (0.70, 0.74, 0.80), 1.0, 0.16),
        "steel_dark": _new_material("MAT-MA-VGD-BladeFuller", (0.22, 0.25, 0.30), 1.0, 0.32),
        "skin": _new_material("MAT-MA-VGD-Skin", (0.50, 0.315, 0.225), 0.0, 0.56),
        "lips": _new_material("MAT-MA-VGD-Lips", (0.34, 0.095, 0.09), 0.0, 0.50),
        "hair": _new_material("MAT-MA-VGD-HairDark", (0.040, 0.026, 0.018), 0.0, 0.52),
        "hair_hi": _new_material("MAT-MA-VGD-HairBraid", (0.085, 0.056, 0.034), 0.0, 0.42),
        "cyan": _new_material("MAT-MA-VGD-HoloCyan", (0.010, 0.20, 0.24), 0.0, 0.30,
                              emission=(0.02, 0.62, 0.72), emission_strength=2.2),
        "cyan_hi": _new_material("MAT-MA-VGD-HoloCyanBright", (0.04, 0.40, 0.45), 0.0, 0.20,
                                 emission=(0.15, 0.92, 1.0), emission_strength=4.5),
        "cyan_dim": _new_material("MAT-MA-VGD-HoloCyanDim", (0.010, 0.08, 0.10), 0.0, 0.35,
                                  emission=(0.02, 0.30, 0.36), emission_strength=1.0),
        "eye_white": _new_material("MAT-MA-VGD-EyeWhite", (0.56, 0.53, 0.49), 0.0, 0.30),
        "iris": _new_material("MAT-MA-VGD-IrisGrey", (0.085, 0.20, 0.22), 0.0, 0.28),
        "black": _new_material("MAT-MA-VGD-PupilBrow", (0.004, 0.004, 0.005), 0.0, 0.40),
    }
    return m


# ===========================================================================
# Body rings and surface helpers
# ===========================================================================

BODICE_RINGS = [
    (1.035, 0.148, 0.112, 0.0, 0.000, 0.86),
    (1.075, 0.136, 0.104, 0.0, 0.000, 0.86),
    (1.130, 0.140, 0.106, 0.0, -0.004, 0.86),
    (1.210, 0.160, 0.118, 0.0, -0.010, 0.87),
    (1.285, 0.176, 0.136, 0.0, -0.022, 0.88),
    (1.330, 0.180, 0.140, 0.0, -0.024, 0.90),
    (1.385, 0.188, 0.128, 0.0, -0.016, 0.91),
    (1.440, 0.204, 0.120, 0.0, -0.010, 0.93),
    (1.495, 0.222, 0.112, 0.0, -0.006, 0.95),
    (1.525, 0.196, 0.100, 0.0, -0.004, 0.96),
    (1.545, 0.126, 0.084, 0.0, -0.002, 0.96),
    (1.560, 0.072, 0.062, 0.0, -0.002, 0.95),
]

SKIRT_ROWS = [
    (0.300, 0.326, 0.247, 0.008),
    (0.395, 0.310, 0.234, 0.008),
    (0.520, 0.286, 0.216, 0.006),
    (0.680, 0.250, 0.188, 0.004),
    (0.830, 0.212, 0.160, 0.002),
    (0.960, 0.182, 0.136, 0.000),
    (1.070, 0.156, 0.118, 0.000),
]
SKIRT_GAP = 12.0

FACE_RINGS = [
    (1.612, 0.024, 0.026, 0.0, -0.020, 1.00),
    (1.626, 0.046, 0.050, 0.0, -0.018, 0.95),
    (1.645, 0.062, 0.066, 0.0, -0.014, 0.92),
    (1.665, 0.073, 0.077, 0.0, -0.012, 0.90),
    (1.690, 0.080, 0.086, 0.0, -0.010, 0.90),
    (1.715, 0.084, 0.091, 0.0, -0.008, 0.90),
    (1.745, 0.085, 0.092, 0.0, -0.006, 0.90),
    (1.780, 0.082, 0.089, 0.0, -0.002, 0.90),
    (1.808, 0.070, 0.076, 0.0, 0.002, 0.92),
    (1.828, 0.046, 0.050, 0.0, 0.006, 0.95),
    (1.838, 0.000, 0.000, 0.0, 0.008, 1.00),
]

COLLAR_ROWS = [
    (1.542, 0.106, 0.088, 0.000),
    (1.565, 0.092, 0.079, 0.000),
    (1.605, 0.085, 0.075, 0.000),
    (1.645, 0.087, 0.077, 0.000),
    (1.665, 0.092, 0.082, 0.000),
]
COLLAR_A0, COLLAR_A1 = 27.0, 333.0

HOLO_C = Vector((0.0, 0.380, 1.700))
HOLO_R = 0.320
HOLO_TILT = math.radians(24.0)


def _interp_rings(rings, z):
    if z <= rings[0][0]:
        return rings[0]
    if z >= rings[-1][0]:
        return rings[-1]
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return tuple(a[k] + (b[k] - a[k]) * f for k in range(len(a)))
    return rings[-1]


def front_y(z, x=0.0, pad=0.0):
    """Front (-Y) surface of the bodice at (x, z)."""
    _, rx, ry, cx, cy, e = _interp_rings(BODICE_RINGS, z)
    u = min(0.995, abs((x - cx) / rx))
    cc = u ** (1.0 / e)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * e)
    return cy - ry * s - pad


def back_y(z, x=0.0, pad=0.0):
    _, rx, ry, cx, cy, e = _interp_rings(BODICE_RINGS, z)
    u = min(0.995, abs((x - cx) / rx))
    cc = u ** (1.0 / e)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * e)
    return cy + ry * s + pad


def face_y(z, x=0.0):
    _, rx, ry, cx, cy, e = _interp_rings(FACE_RINGS, z)
    u = min(0.995, abs((x - cx) / rx))
    cc = u ** (1.0 / e)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * e)
    return cy - ry * s


def skirt_pt(z, a_deg, out=1.0):
    _, rx, ry, cy = _interp_rings(SKIRT_ROWS, z)
    a = math.radians(a_deg)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z)


def collar_pt(a_deg, z, out=1.0):
    _, rx, ry, cy = _interp_rings(COLLAR_ROWS, z)
    a = math.radians(a_deg)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z)


def resample_polyline(points, spacing):
    """Return [(centre, unit tangent)] sampled evenly along a polyline."""
    pts = [Vector(p) for p in points]
    segs = []
    total = 0.0
    for a, b in zip(pts[:-1], pts[1:]):
        L = (b - a).length
        if L < 1e-9:
            continue
        segs.append((a, b, L))
        total += L
    n = max(2, int(round(total / spacing)) + 1)
    out = []
    for i in range(n):
        d = total * i / (n - 1)
        acc = 0.0
        for a, b, L in segs:
            if d <= acc + L + 1e-9:
                t = (b - a) / L
                out.append((a + (b - a) * ((d - acc) / L), t))
                break
            acc += L
        else:
            out.append((pts[-1], (pts[-1] - pts[-2]).normalized()))
    return out


def braid_chain(label, pts, radial_fn, along, radial_r, across, mat_a, mat_b,
                *, tilt=math.radians(38.0), spacing=0.026, segs=8, rings=3):
    """Two interleaved, tilted bead chains -> a plaited braid."""
    samples = resample_polyline(pts, spacing)
    for i, (c, t) in enumerate(samples):
        n = Vector(radial_fn(c, t))
        n = n - t * n.dot(t)
        if n.length < 1e-6:
            n = Vector((0.0, 0.0, 1.0))
        n.normalize()
        b = t.cross(n).normalized()
        B = Matrix(((t.x, n.x, b.x), (t.y, n.y, b.y), (t.z, n.z, b.z)))
        for sgn2, mat, tag in ((1, mat_a, "a"), (-1, mat_b, "b")):
            R = Matrix.Rotation(sgn2 * tilt, 3, "Y")
            M = Matrix.Translation(c) @ (B @ R).to_4x4()
            start = len(_ACTIVE.objects)
            ellipsoid("%s-%02d%s" % (label, i, tag), (along, radial_r, across), (0.0, 0.0, 0.0),
                      mat, segs=segs, rings=rings)
            _xform_from(start, M)


# ===========================================================================
# Boots, legs, coat skirt
# ===========================================================================


def build_boots(m):
    for sgn, side in ((1, "L"), (-1, "R")):
        cx = sgn * 0.104
        box("Sole" + side, (0.110, 0.268, 0.020), (cx, -0.050, 0.010), m["leather"],
            bevel=0.005, segments=1)
        loft("Shoe" + side, [
            (0.016, 0.054, 0.128, cx, -0.054, 0.72),
            (0.045, 0.057, 0.130, cx, -0.052, 0.72),
            (0.072, 0.056, 0.114, cx, -0.040, 0.78),
            (0.100, 0.052, 0.088, cx, -0.014, 0.85),
            (0.135, 0.052, 0.072, cx, -0.002, 0.90),
        ], m["leather"], segs=14, e=0.8)
        ellipsoid("ToeCap" + side, (0.050, 0.064, 0.040), (cx, -0.132, 0.050), m["leather_hi"],
                  segs=12, rings=5)
        loft("BootShaft" + side, [
            (0.120, 0.054, 0.072, cx, 0.000, 0.90),
            (0.230, 0.058, 0.076, cx, 0.000, 0.90),
            (0.330, 0.067, 0.081, cx, 0.004, 0.90),
            (0.430, 0.075, 0.087, cx, 0.008, 0.90),
            (0.505, 0.077, 0.085, cx, 0.006, 0.90),
        ], m["leather"], segs=14, e=0.90)
        # folded leather cuff at the knee + braided gold trim
        loft("BootCuff" + side, [
            (0.500, 0.081, 0.089, cx, 0.006, 0.90),
            (0.520, 0.086, 0.094, cx, 0.006, 0.90),
            (0.550, 0.084, 0.092, cx, 0.004, 0.90),
            (0.570, 0.076, 0.084, cx, 0.004, 0.90),
        ], m["leather_hi"], segs=14, e=0.90)
        torus_axes("BootTrimTop" + side, (cx, 0.004, 0.563), (0.078, 0, 0), (0, 0.086, 0), (0, 0, 1),
                   1.0, 0.0042, m["gold"], major_seg=16, minor_seg=4)
        ellipse_band("BootStrap" + side, 0.079, 0.090, 0.0065, m["leather_hi"],
                     loc=(cx, 0.007, 0.365), major_seg=16, minor_seg=4)
        box("BootBuckle" + side, (0.024, 0.010, 0.024), (cx + sgn * 0.050, -0.061, 0.365),
            m["gold"], rot=(0.0, 0.0, sgn * 0.65), bevel=0.003, segments=1)


def build_legs(m):
    for sgn, side in ((1, "L"), (-1, "R")):
        cx = sgn * 0.098
        limb("Thigh" + side, (cx, 0.006, 1.060), (cx * 1.02, -0.004, 0.555), 0.090, 0.064,
             m["trouser"], segs=14)


def build_skirt(m):
    rows = [(z, rx, ry, cy) for (z, rx, ry, cy) in SKIRT_ROWS]
    wrap_sheet("SkirtL", rows, SKIRT_GAP, 180.0, 15, 0.018, m["coat"], cx=0.0)
    wrap_sheet("SkirtR", rows, 180.0, 360.0 - SKIRT_GAP, 15, 0.018, m["coat"], cx=0.0)

    # crimson inner lining peeking at the front split
    lin_rows = [(z, rx * 0.945, ry * 0.945, cy) for (z, rx, ry, cy) in SKIRT_ROWS[:-1]]
    wrap_sheet("SkirtLiningL", lin_rows, SKIRT_GAP + 0.6, 52.0, 6, 0.008, m["crimson_dark"])
    wrap_sheet("SkirtLiningR", lin_rows, 308.0, 360.0 - SKIRT_GAP - 0.6, 6, 0.008, m["crimson_dark"])

    # gold piping down both front edges and around the hem
    for a_deg, tag in ((SKIRT_GAP, "L"), (360.0 - SKIRT_GAP, "R")):
        pts = []
        for (z, rx, ry, cy) in SKIRT_ROWS:
            a = math.radians(a_deg)
            pts.append((rx * 1.004 * math.sin(a), cy - ry * 1.004 * math.cos(a), z))
        tube("SkirtEdgeTrim" + tag, pts, 0.0050, m["gold"], sides=5)
    for (z, out, r, tag) in ((0.307, 1.006, 0.0052, "A"), (0.336, 1.012, 0.0032, "B")):
        _, rx, ry, cy = _interp_rings(SKIRT_ROWS, z)
        for (a0, a1, side) in ((SKIRT_GAP, 180.0, "L"), (180.0, 360.0 - SKIRT_GAP, "R")):
            pts = []
            n = 15
            for k in range(n):
                a = math.radians(a0 + (a1 - a0) * k / (n - 1))
                pts.append((rx * out * math.sin(a), cy - ry * out * math.cos(a), z))
            tube("SkirtHem%s%s" % (tag, side), pts, r, m["gold"] if tag == "A" else m["gold_dark"],
                 sides=5)

    # small gold knot ornaments along the front edges of the skirt
    for k, z in enumerate((0.930, 0.790, 0.650, 0.510)):
        for a_deg, tag in ((SKIRT_GAP + 5.5, "L"), (360.0 - SKIRT_GAP - 5.5, "R")):
            _, rx, ry, cy = _interp_rings(SKIRT_ROWS, z)
            a = math.radians(a_deg)
            p = (rx * 1.012 * math.sin(a), cy - ry * 1.012 * math.cos(a), z)
            ellipsoid("SkirtKnot%s%d" % (tag, k), (0.0125, 0.008, 0.0165), p, m["gold_hi"],
                      segs=10, rings=4, rot=(0.0, 0.0, -a))
            ellipsoid("SkirtKnotCore%s%d" % (tag, k), (0.0062, 0.006, 0.0085),
                      (p[0] + 0.004 * math.sin(a), p[1] - 0.004 * math.cos(a), z),
                      m["crimson"], segs=8, rings=3, rot=(0.0, 0.0, -a))


# ===========================================================================
# Bodice, collar, placket, buttons, epaulettes, aiguillette
# ===========================================================================


def build_bodice(m):
    loft("Bodice", BODICE_RINGS, m["coat"], segs=24, e=0.9)
    # back seam gold piping
    pts = [(0.0, back_y(z, 0.0, 0.003), z) for z in (1.520, 1.450, 1.370, 1.290, 1.210, 1.130)]
    tube("BackSeam", pts, 0.0032, m["gold_dark"], sides=4)
    # side seams: slim gold piping from armpit to waist
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = []
        for z in (1.440, 1.380, 1.300, 1.220, 1.140):
            _, rx, ry, cx, cy, e = _interp_rings(BODICE_RINGS, z)
            pts.append((sgn * (rx + 0.003), cy + 0.010, z))
        tube("SideSeam" + side, pts, 0.0030, m["gold_dark"], sides=4)


def build_collar(m):
    wrap_sheet("Collar", COLLAR_ROWS, COLLAR_A0, COLLAR_A1, 19, 0.012, m["coat"])
    for a_deg, tag in ((COLLAR_A0, "L"), (COLLAR_A1, "R")):
        pts = [collar_pt(a_deg, z, 1.006) for (z, rx, ry, cy) in COLLAR_ROWS]
        tube("CollarEdgeTrim" + tag, pts, 0.0046, m["gold"], sides=5)
    for (z, out, r, mat, tag) in ((1.664, 1.006, 0.0048, "gold_hi", "Top"),
                                   (1.645, 1.004, 0.0030, "gold", "Mid"),
                                   (1.544, 1.004, 0.0044, "gold", "Base")):
        n = 19
        pts = []
        for k in range(n):
            a = COLLAR_A0 + (COLLAR_A1 - COLLAR_A0) * k / (n - 1)
            pts.append(collar_pt(a, z, out))
        tube("CollarRim" + tag, pts, r, m[mat], sides=5)
    # small laurel studs on the collar edge
    for k, z in enumerate((1.575, 1.612, 1.648)):
        for a_deg, tag in ((COLLAR_A0, "L"), (COLLAR_A1, "R")):
            p = collar_pt(a_deg, z, 1.02)
            ellipsoid("CollarStud%s%d" % (tag, k), (0.0075, 0.0075, 0.0075), p, m["gold_hi"],
                      segs=8, rings=3)
    # stock / cravat inside the open collar
    ellipsoid("Stock", (0.032, 0.024, 0.036), (0.0, -0.056, 1.586), m["gold_dark"], segs=12, rings=5)
    for k, z in enumerate((1.566, 1.586, 1.606)):
        tube("StockLine%d" % k, [(-0.020, -0.076 - 0.002 * k, z), (0.0, -0.081, z + 0.002),
                                 (0.020, -0.076 - 0.002 * k, z)], 0.0030, m["gold"], sides=4)
    ellipsoid("StockKnot", (0.013, 0.010, 0.011), (0.0, -0.079, 1.598), m["gold_hi"], segs=10, rings=4)


def build_front(m):
    placket_z = [1.505, 1.440, 1.360, 1.280, 1.200, 1.120, 1.060]
    placket_w = [0.050, 0.062, 0.074, 0.082, 0.086, 0.090, 0.092]
    centers = [(0.0, front_y(z, 0.0, 0.006), z) for z in placket_z]
    ribbon("Placket", centers, placket_w, 0.008, m["coat_dark"], normal=(0, -1, 0))
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = [(sgn * w * 0.5 * 0.96, front_y(z, sgn * w * 0.5 * 0.96, 0.012), z)
               for z, w in zip(placket_z, placket_w)]
        tube("PlacketPipe" + side, pts, 0.0044, m["gold"], sides=5)

    # two columns of gold buttons
    for i, z in enumerate((1.452, 1.384, 1.316, 1.248, 1.180, 1.112)):
        for sgn, side in ((1, "L"), (-1, "R")):
            x = sgn * 0.040
            y = front_y(z, x, 0.014)
            ellipsoid("Button%s%d" % (side, i), (0.0125, 0.0075, 0.0125), (x, y, z),
                      m["gold_hi"], segs=10, rings=4)
            torus("ButtonRim%s%d" % (side, i), 0.0130, 0.0028, m["gold"],
                  loc=(x, y - 0.001, z), rot=(math.pi / 2, 0, 0), major_seg=12, minor_seg=3)

    # gold frog bars across the placket between the button columns
    for k, z in enumerate((1.350, 1.282, 1.214)):
        pts = [(-0.045, front_y(z, -0.045, 0.017), z),
               (-0.020, front_y(z, -0.020, 0.019), z + 0.004),
               (0.020, front_y(z, 0.020, 0.019), z + 0.004),
               (0.045, front_y(z, 0.045, 0.017), z)]
        tube("FrogBar%d" % k, pts, 0.0036, m["gold"], sides=4)


def build_epaulette(m, sgn, tag):
    rot = Euler((0.0, sgn * math.radians(20.0), 0.0), "XYZ").to_matrix()
    center = Vector((sgn * 0.196, -0.002, 1.538))
    ex, ey, ez = rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0)), rot @ Vector((0, 0, 1))
    # pad
    start = len(_ACTIVE.objects)
    ellipsoid("EpaulettePad" + tag, (0.086, 0.058, 0.020), (0, 0, 0), m["gold"], segs=18, rings=5)
    _xform_from(start, Matrix.Translation(center) @ rot.to_4x4())
    torus_axes("EpauletteRim" + tag, center + ez * 0.004, ex * 0.086, ey * 0.058, ez, 1.0, 0.0060,
               m["gold_hi"], major_seg=22, minor_seg=4)
    # raised inner plate
    start = len(_ACTIVE.objects)
    ellipsoid("EpaulettePlate" + tag, (0.056, 0.036, 0.012), (0, 0, 0), m["gold_hi"], segs=14, rings=4)
    _xform_from(start, Matrix.Translation(center + ez * 0.008) @ rot.to_4x4())
    # inner button + crescent
    ellipsoid("EpauletteButton" + tag, (0.014, 0.014, 0.009),
              tuple(center + rot @ Vector((-sgn * 0.060, 0.0, 0.0)) + ez * 0.012),
              m["gold_hi"], segs=10, rings=4)
    ellipsoid("EpauletteStud" + tag, (0.008, 0.008, 0.006),
              tuple(center + rot @ Vector((sgn * 0.055, 0.0, 0.0)) + ez * 0.015),
              m["gold_hi"], segs=8, rings=3)

    # fringe: a curtain of gold bullion tassels around the outer rim
    n = 14
    for i in range(n):
        phi = math.radians(-98.0 + 196.0 * i / (n - 1))
        local = Vector((0.086 * math.cos(phi) * 0.97, 0.058 * math.sin(phi) * 0.99, -0.004))
        p0 = center + rot @ local
        p1 = p0 + Vector((sgn * 0.006 * math.cos(phi), 0.004 * math.sin(phi), -0.070))
        limb("EpauletteFringe%s%02d" % (tag, i), tuple(p0), tuple(p1), 0.0058, 0.0030,
             m["gold"], segs=6)
        ellipsoid("EpauletteFringeHead%s%02d" % (tag, i), (0.0080, 0.0080, 0.0070),
                  (p0.x, p0.y, p0.z - 0.008), m["gold_hi"], segs=8, rings=3)


def build_aiguillette(m):
    # double gold cord from the left epaulette across the chest to the buttons
    paths = [
        [(0.196, -0.028, 1.516), (0.176, -0.064, 1.503), (0.140, -0.095, 1.470),
         (0.098, -0.124, 1.430), (0.064, -0.140, 1.386), (0.046, -0.148, 1.336),
         (0.042, -0.150, 1.300)],
        [(0.196, -0.034, 1.510), (0.180, -0.072, 1.492), (0.150, -0.104, 1.455),
         (0.116, -0.128, 1.410), (0.088, -0.140, 1.362), (0.070, -0.148, 1.310),
         (0.052, -0.150, 1.260)],
    ]
    for k, path in enumerate(paths):
        pts = []
        for (x, y, z) in path:
            yy = min(y, front_y(z, x, 0.016)) if z < 1.52 else y
            pts.append((x, yy, z))
        tube("Aiguillette%d" % k, pts, 0.0052 + 0.0006 * k, m["gold"], sides=6)
    ellipsoid("AiguilletteTip0", (0.010, 0.008, 0.016), (0.042, -0.152, 1.290), m["gold_hi"],
              segs=8, rings=4)
    ellipsoid("AiguilletteTip1", (0.010, 0.008, 0.016), (0.052, -0.152, 1.247), m["gold_hi"],
              segs=8, rings=4)


# ===========================================================================
# Crimson sash, tails, buckle, hip pouch
# ===========================================================================


def closed_tube(label, pts, radius, mat, *, sides=5, smooth=True):
    """Closed-loop tube: rings around a non-repeating loop of points, no duplicate seam."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    tangents = []
    for i in range(n):
        t = pts[(i + 1) % n] - pts[(i - 1) % n]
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
    for i in range(n):
        A, B = rings[i], rings[(i + 1) % n]
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((A[k], A[k2], B[k2], B[k]))
    return _mesh_from(label, verts, faces, mat, smooth=smooth)


def build_sash(m):
    pleat_loft("Sash", [
        (1.000, 0.168, 0.130, 0.0, 0.002, 0.86, 0.016),
        (1.028, 0.174, 0.136, 0.0, 0.002, 0.86, 0.020),
        (1.058, 0.174, 0.136, 0.0, 0.002, 0.86, 0.022),
        (1.090, 0.168, 0.130, 0.0, 0.002, 0.86, 0.020),
        (1.118, 0.160, 0.124, 0.0, 0.002, 0.86, 0.016),
        (1.128, 0.150, 0.116, 0.0, 0.002, 0.86, 0.008),
    ], m["crimson"], segs=30, folds=10)
    pleat_loft("SashFold", [
        (0.985, 0.160, 0.124, 0.0, 0.002, 0.86, 0.020),
        (1.004, 0.170, 0.132, 0.0, 0.002, 0.86, 0.024),
        (1.020, 0.170, 0.132, 0.0, 0.002, 0.86, 0.018),
    ], m["crimson_dark"], segs=30, folds=10)
    # gold thread lines on the sash
    for z in (1.012, 1.104):
        rx, ry, cy = 0.175, 0.137, 0.002
        pts = []
        n = 32
        for k in range(n):
            a = 2.0 * math.pi * k / n
            pm = 1.0 + 0.020 * math.cos(10 * a)
            pts.append((rx * pm * math.cos(a), cy + ry * pm * math.sin(a), z))
        closed_tube("SashThread%03d" % int(z * 1000), pts, 0.0022, m["gold"], sides=5)

    # buckle at the front centre
    yb = -0.133 - 0.022 * 0.137 - 0.010
    torus_axes("BuckleFrame", (0.0, yb, 1.060), (0.048, 0, 0), (0, 0, 0.040), (0, -1, 0), 1.0, 0.0085,
               m["gold_hi"], major_seg=22, minor_seg=5)
    ellipsoid("BucklePlate", (0.042, 0.007, 0.034), (0.0, yb + 0.004, 1.060), m["gold_dark"],
              segs=16, rings=5)
    ellipsoid("BuckleBoss", (0.013, 0.008, 0.015), (0.0, yb - 0.004, 1.061), m["gold_hi"],
              segs=10, rings=4)
    for sgn, tag in ((1, "L"), (-1, "R")):
        leaf("BuckleWing" + tag, (sgn * 0.012, yb - 0.001, 1.057), (sgn * 0.037, yb - 0.001, 1.074),
             0.013, 0.008, m["gold"], normal=(0.0, -1.0, 0.0), widest=0.40)

    # two crimson sash tails trailing from the left hip
    tails = [
        ("A", [48.0, 49.0, 50.5, 52.0, 53.0, 53.5], [1.010, 0.940, 0.860, 0.780, 0.700, 0.625],
         [0.058, 0.064, 0.070, 0.074, 0.072, 0.050]),
        ("B", [37.0, 37.5, 38.5, 39.5, 40.0], [1.005, 0.940, 0.870, 0.800, 0.740],
         [0.050, 0.056, 0.060, 0.062, 0.040]),
    ]
    for (tag, angs, zs, ws) in tails:
        centers = [skirt_pt(z, a, 1.062) for (a, z) in zip(angs, zs)]
        ribbon("SashTail" + tag, centers, ws, 0.010, m["crimson"],
               normal=(math.sin(math.radians(48.0)), -math.cos(math.radians(48.0)), 0.0))
        # gold fringe at the tail tip
        (ax, az) = angs[-1], zs[-1]
        for k in range(5):
            t = (k - 2) / 2.0
            p = Vector(skirt_pt(az - 0.004, ax + t * 3.5, 1.062))
            limb("SashFringe%s%d" % (tag, k), tuple(p), (p.x, p.y - 0.002, p.z - 0.040),
                 0.0048, 0.0026, m["gold"], segs=5)
        p = Vector(skirt_pt(az + 0.018, ax, 1.070))
        ellipsoid("SashTailBand" + tag, (0.030, 0.010, 0.006), tuple(p), m["gold"],
                  segs=8, rings=3, rot=(0, 0, -math.radians(ax)))


def build_pouch(m):
    ang = math.radians(-42.0)
    base = Vector(skirt_pt(0.965, -42.0, 1.09))
    rot = Euler((0.0, 0.0, ang), "XYZ").to_matrix()
    c = base + Vector((0.0, 0.0, -0.030))
    start = len(_ACTIVE.objects)
    box("PouchBody", (0.086, 0.044, 0.092), (0, 0, 0), m["leather"], bevel=0.012, segments=2)
    _xform_from(start, Matrix.Translation(c) @ rot.to_4x4())
    start = len(_ACTIVE.objects)
    box("PouchFlap", (0.094, 0.050, 0.034), (0, 0, 0), m["leather_hi"], bevel=0.010, segments=2)
    _xform_from(start, Matrix.Translation(c + rot @ Vector((0.0, -0.002, 0.036))) @ rot.to_4x4())
    p = c + rot @ Vector((0.0, -0.028, 0.028))
    ellipsoid("PouchStud", (0.0085, 0.005, 0.0085), tuple(p), m["gold_hi"], segs=8, rings=3)
    start = len(_ACTIVE.objects)
    box("PouchStrap", (0.018, 0.010, 0.070), (0, 0, 0), m["leather"], bevel=0.003, segments=1)
    _xform_from(start, Matrix.Translation(c + rot @ Vector((0.0, 0.005, 0.082))) @ rot.to_4x4())


# ===========================================================================
# Sleeves, gauntlets, hands, sword
# ===========================================================================

SH_L = Vector((0.212, -0.004, 1.478))
EL_L = Vector((0.300, 0.022, 1.205))
WR_L = Vector((0.330, -0.108, 1.032))
SH_R = Vector((-0.212, -0.004, 1.478))
EL_R = Vector((-0.292, 0.022, 1.200))
WR_R = Vector((-0.256, -0.080, 1.012))

GRIP_X, GRIP_Y = 0.345, -0.160
GUARD_Z = 0.948


def _sleeve(tag, sh, el, wr, m):
    sh, el, wr = Vector(sh), Vector(el), Vector(wr)
    ellipsoid("ShoulderCap" + tag, (0.070, 0.068, 0.064), tuple(sh), m["coat"], segs=14, rings=6)
    limb("SleeveUpper" + tag, tuple(sh), tuple(el), 0.066, 0.054, m["coat"], segs=14)
    ellipsoid("Elbow" + tag, (0.054, 0.054, 0.052), tuple(el), m["coat"], segs=12, rings=5)
    limb("SleeveFore" + tag, tuple(el), tuple(wr), 0.054, 0.042, m["coat"], segs=14)
    d = (wr - el).normalized()
    c0 = wr - d * 0.095
    c1 = wr + d * 0.008
    limb("Cuff" + tag, tuple(c0), tuple(c1), 0.047, 0.053, m["coat_dark"], segs=14)
    cuff("CuffRimA" + tag, tuple(c1 - d * 0.004), tuple(d), 0.0535, 0.0052, m["gold"], major_seg=16,
         minor_seg=4)
    cuff("CuffRimB" + tag, tuple(c0 + d * 0.004), tuple(d), 0.0485, 0.0040, m["gold"], major_seg=16,
         minor_seg=4)
    # small gold chevrons across the front of the cuff
    up = Vector((0, 0, 1))
    side = d.cross(Vector((0, -1, 0)))
    if side.length < 1e-5:
        side = Vector((1, 0, 0))
    side.normalize()
    outn = side.cross(d).normalized()
    if outn.y > 0:
        outn = -outn
    cm = (c0 + c1) * 0.5
    for k, off in enumerate((-0.020, 0.020)):
        pa = cm + d * off + side * (-0.030) + outn * 0.050
        pb = cm + d * (off + 0.012) + outn * 0.050
        pc = cm + d * off + side * 0.030 + outn * 0.050
        tube("CuffChevron%s%d" % (tag, k), [tuple(pa), tuple(pb), tuple(pc)], 0.0030, m["gold_hi"],
             sides=4)


def build_arms(m):
    _sleeve("L", SH_L, EL_L, WR_L, m)
    _sleeve("R", SH_R, EL_R, WR_R, m)

    # ---- left gauntlet: grips the sword grip (grip axis vertical at GRIP_X, GRIP_Y) ----
    dL = (WR_L - EL_L).normalized()
    limb("GauntletL", tuple(WR_L - dL * 0.012), tuple(WR_L + dL * 0.052), 0.036, 0.040,
         m["leather"], segs=12)
    cuff("GauntletRimL", tuple(WR_L + dL * 0.010), tuple(dL), 0.0415, 0.0052, m["gold"], major_seg=14,
         minor_seg=4)
    cuff("GauntletCuffL", tuple(WR_L + dL * 0.040), tuple(dL), 0.0425, 0.0060, m["leather_hi"],
         major_seg=14, minor_seg=4)
    ellipsoid("PalmL", (0.036, 0.028, 0.050), (GRIP_X - 0.010, GRIP_Y + 0.012, 1.018), m["leather"],
              segs=14, rings=5, rot=(0.0, 0.10, 0.10))
    for k, z in enumerate((1.052, 1.033, 1.014, 0.995)):
        x0 = GRIP_X - 0.022 + 0.006 * abs(k - 1.5) * 0.5
        pts = [(x0, GRIP_Y + 0.006, z + 0.002),
               (GRIP_X - 0.004, GRIP_Y - 0.024, z),
               (GRIP_X + 0.026, GRIP_Y - 0.024, z - 0.002),
               (GRIP_X + 0.034, GRIP_Y + 0.004, z - 0.004)]
        tube("GripFingerL%d" % k, pts, 0.0092 - 0.0004 * k, m["leather"], sides=7)
        ellipsoid("GripKnuckleL%d" % k, (0.010, 0.0085, 0.0095), (x0 - 0.002, GRIP_Y + 0.004, z + 0.002),
                  m["leather_hi"], segs=8, rings=3)
    tube("GripThumbL", [(GRIP_X - 0.026, GRIP_Y + 0.012, 1.046), (GRIP_X - 0.020, GRIP_Y - 0.012, 1.060),
                        (GRIP_X + 0.004, GRIP_Y - 0.020, 1.064)], 0.0102, m["leather"], sides=7)

    # ---- right gauntlet: resting at the hip ----
    dR = (WR_R - EL_R).normalized()
    limb("GauntletR", tuple(WR_R - dR * 0.012), tuple(WR_R + dR * 0.052), 0.036, 0.040,
         m["leather"], segs=12)
    cuff("GauntletRimR", tuple(WR_R + dR * 0.010), tuple(dR), 0.0415, 0.0052, m["gold"], major_seg=14,
         minor_seg=4)
    cuff("GauntletCuffR", tuple(WR_R + dR * 0.040), tuple(dR), 0.0425, 0.0060, m["leather_hi"],
         major_seg=14, minor_seg=4)
    ellipsoid("PalmR", (0.033, 0.026, 0.044), (-0.246, -0.106, 0.985), m["leather"],
              segs=14, rings=5, rot=(0.25, 0.0, -0.15))
    for k in range(4):
        bx = -0.271 + k * 0.0165
        pts = [(bx, -0.111, 0.968), (bx + 0.002, -0.115, 0.942), (bx + 0.004, -0.100, 0.918),
               (bx + 0.004, -0.084, 0.908)]
        tube("FingerR%d" % k, pts, 0.0084 - 0.0005 * abs(k - 1.5), m["leather"], sides=6)
    tube("ThumbR", [(-0.220, -0.100, 0.995), (-0.208, -0.112, 0.982), (-0.212, -0.120, 0.962)],
         0.0096, m["leather"], sides=7)


def build_sword(m):
    gx, gy = GRIP_X, GRIP_Y
    # pommel
    ellipsoid("Pommel", (0.027, 0.027, 0.021), (gx, gy, 1.086), m["gold"], segs=14, rings=5)
    ellipsoid("PommelKnob", (0.013, 0.013, 0.015), (gx, gy, 1.108), m["gold_hi"], segs=10, rings=4)
    # grip
    limb("Grip", (gx, gy, 0.955), (gx, gy, 1.070), 0.0175, 0.0160, m["leather"], segs=12)
    for k, z in enumerate((1.071, 1.020, 0.968)):
        cuff("GripRing%d" % k, (gx, gy, z), (0, 0, 1), 0.0188, 0.0034, m["gold"], major_seg=12,
             minor_seg=4)
    cuff("GripFerrule", (gx, gy, 0.959), (0, 0, 1), 0.0225, 0.0048, m["gold_hi"], major_seg=12,
         minor_seg=4)
    # crossguard
    box("GuardBlock", (0.066, 0.036, 0.032), (gx, gy, GUARD_Z), m["brass"], bevel=0.007, segments=2)
    for sgn, tag in ((1, "L"), (-1, "R")):
        limb("Quillon" + tag, (gx + sgn * 0.020, gy, GUARD_Z), (gx + sgn * 0.090, gy, GUARD_Z - 0.012),
             0.0140, 0.0070, m["brass"], segs=8)
        ellipsoid("QuillonKnob" + tag, (0.012, 0.012, 0.012),
                  (gx + sgn * 0.094, gy, GUARD_Z - 0.014), m["gold_hi"], segs=8, rings=4)
    leaf("GuardLanget", (gx, gy - 0.004, GUARD_Z - 0.004), (gx, gy - 0.004, GUARD_Z - 0.062),
         0.040, 0.016, m["brass"], normal=(0.0, -1.0, 0.0), widest=0.38)
    ellipsoid("GuardGem", (0.010, 0.007, 0.012), (gx, gy - 0.022, GUARD_Z), m["gold_hi"], segs=8,
              rings=3)
    # knuckle bow
    bow = [(gx + 0.084, gy, GUARD_Z - 0.010), (gx + 0.100, gy, GUARD_Z + 0.040),
           (gx + 0.096, gy, GUARD_Z + 0.090), (gx + 0.070, gy, 1.092), (gx + 0.030, gy, 1.104)]
    tube("KnuckleBow", bow, 0.0058, m["brass"], sides=7)
    # blade
    loft("Blade", [
        (0.932, 0.024, 0.0058, gx, gy, 1.45),
        (0.880, 0.028, 0.0062, gx + 0.001, gy, 1.45),
        (0.720, 0.027, 0.0056, gx + 0.003, gy - 0.001, 1.45),
        (0.520, 0.025, 0.0050, gx + 0.007, gy - 0.003, 1.45),
        (0.350, 0.022, 0.0045, gx + 0.011, gy - 0.005, 1.45),
        (0.250, 0.017, 0.0038, gx + 0.015, gy - 0.007, 1.45),
        (0.185, 0.000, 0.000, gx + 0.019, gy - 0.009, 1.00),
    ], m["steel"], segs=8, e=1.45)
    # fuller down the front face
    ribbon("Fuller", [(gx + 0.001, gy - 0.0055, 0.898), (gx + 0.004, gy - 0.0058, 0.700),
                      (gx + 0.008, gy - 0.0058, 0.520), (gx + 0.012, gy - 0.0055, 0.360)],
           [0.011, 0.011, 0.010, 0.007], 0.0022, m["steel_dark"], normal=(0, -1, 0))


# ===========================================================================
# Head, face, hair, diadem, holo ring
# ===========================================================================


def build_head(m):
    limb("Neck", (0.0, -0.004, 1.545), (0.0, -0.010, 1.670), 0.047, 0.041, m["skin"], segs=14)
    loft("Face", FACE_RINGS, m["skin"], segs=22, e=0.9)

    for sgn, tag in ((1, "L"), (-1, "R")):
        # ear
        ellipsoid("Ear" + tag, (0.008, 0.017, 0.026), (sgn * 0.086, -0.002, 1.700), m["skin"],
                  segs=10, rings=4, rot=(0.0, 0.0, sgn * 0.25))
        # eyes
        ex = sgn * 0.033
        ellipsoid("EyeSocket" + tag, (0.0205, 0.0062, 0.0098), (ex, -0.0940, 1.7125), m["black"],
                  segs=12, rings=4)
        ellipsoid("EyeWhite" + tag, (0.0150, 0.0062, 0.0066), (ex, -0.0960, 1.7120), m["eye_white"],
                  segs=12, rings=4)
        ellipsoid("Iris" + tag, (0.0062, 0.0036, 0.0062), (ex, -0.1006, 1.7120), m["iris"],
                  segs=10, rings=4)
        ellipsoid("Pupil" + tag, (0.0035, 0.0022, 0.0035), (ex, -0.1030, 1.7120), m["black"],
                  segs=8, rings=3)
        ellipsoid("EyeGlint" + tag, (0.0016, 0.0012, 0.0016), (ex - 0.0024, -0.1042, 1.7142),
                  m["eye_white"], segs=6, rings=3)
        # upper lash line
        lash = [(sgn * 0.0165, face_y(1.7190, 0.0165) - 0.0028, 1.7190),
                (sgn * 0.0240, face_y(1.7225, 0.0240) - 0.0034, 1.7228),
                (sgn * 0.0330, face_y(1.7232, 0.0330) - 0.0040, 1.7234),
                (sgn * 0.0430, face_y(1.7218, 0.0430) - 0.0034, 1.7218),
                (sgn * 0.0510, face_y(1.7160, 0.0510) - 0.0016, 1.7168)]
        tube("LashLine" + tag, lash, 0.0021, m["black"], sides=5)
        # brow, gently arched
        brow = [(sgn * 0.0135, face_y(1.7330, 0.0135) - 0.0022, 1.7330),
                (sgn * 0.0260, face_y(1.7385, 0.0260) - 0.0026, 1.7388),
                (sgn * 0.0400, face_y(1.7402, 0.0400) - 0.0026, 1.7402),
                (sgn * 0.0540, face_y(1.7362, 0.0540) - 0.0018, 1.7365)]
        tube("Brow" + tag, brow, 0.0027, m["hair"], sides=5)

    # nose
    leaf("Nose", (0.0, face_y(1.738, 0.0) + 0.003, 1.738), (0.0, face_y(1.674, 0.0) - 0.013, 1.674),
         0.022, 0.030, m["skin"], normal=(0.0, -1.0, 0.12), widest=0.38)
    ellipsoid("NoseTip", (0.0105, 0.0085, 0.0085), (0.0, face_y(1.678, 0.0) - 0.008, 1.678),
              m["skin"], segs=10, rings=4)
    # lips
    ellipsoid("LipsUpper", (0.0175, 0.0062, 0.0042), (0.0, face_y(1.6640, 0.0) - 0.0012, 1.6648),
              m["lips"], segs=12, rings=4)
    ellipsoid("LipsLower", (0.0140, 0.0064, 0.0046), (0.0, face_y(1.6560, 0.0) - 0.0008, 1.6558),
              m["lips"], segs=12, rings=4)
    ellipsoid("Chin", (0.018, 0.012, 0.011), (0.0, face_y(1.6300, 0.0) + 0.002, 1.6285), m["skin"],
              segs=10, rings=4)


def build_hair(m):
    ellipsoid("HairBack", (0.092, 0.090, 0.098), (0.0, 0.024, 1.752), m["hair"], segs=18, rings=8)
    ellipsoid("HairTop", (0.086, 0.092, 0.040), (0.0, -0.004, 1.794), m["hair"], segs=18, rings=6)
    ellipsoid("HairSideL", (0.022, 0.070, 0.072), (0.078, 0.004, 1.735), m["hair"], segs=12, rings=5)
    ellipsoid("HairSideR", (0.022, 0.070, 0.072), (-0.078, 0.004, 1.735), m["hair"], segs=12, rings=5)
    ellipsoid("HairBun", (0.052, 0.048, 0.050), (0.0, 0.086, 1.722), m["hair"], segs=14, rings=6)
    # parted front waves (two swept locks from the centre part to the temples)
    for sgn, tag in ((1, "L"), (-1, "R")):
        ellipsoid("HairWave" + tag, (0.050, 0.028, 0.024),
                  (sgn * 0.040, -0.088, 1.806), m["hair"], segs=12, rings=4,
                  rot=(0.0, sgn * 0.30, sgn * 0.45))

    # crown braid arcing over the head, temple to temple
    R = 0.105
    zc = 1.745
    cp = []
    for k in range(17):
        th = math.radians(-102.0 + 204.0 * k / 16.0)
        cp.append((R * math.sin(th), 0.002 + 0.020 * math.sin(th) ** 2, zc + R * math.cos(th)))
    braid_chain("CrownBraid", cp, lambda c, t: Vector((c.x, 0.0, c.z - zc)), 0.0265, 0.0158, 0.0200,
                m["hair"], m["hair_hi"], tilt=math.radians(38.0), spacing=0.0255, segs=8, rings=3)

    # long braid over the left shoulder down the chest
    sp = [(0.090, 0.004, 1.712), (0.102, -0.026, 1.668), (0.116, -0.056, 1.610),
          (0.128, -0.084, 1.548), (0.130, front_y(1.495, 0.130, 0.022), 1.495),
          (0.130, front_y(1.435, 0.130, 0.024), 1.435), (0.128, front_y(1.375, 0.128, 0.025), 1.375),
          (0.125, front_y(1.315, 0.125, 0.026), 1.315), (0.121, front_y(1.268, 0.121, 0.027), 1.268)]
    braid_chain("SideBraid", sp, lambda c, t: Vector((0.45, -1.0, 0.0)), 0.0250, 0.0200, 0.0225,
                m["hair"], m["hair_hi"], tilt=math.radians(38.0), spacing=0.0260, segs=8, rings=3)
    ex, ey, ez = sp[-1]
    ellipsoid("BraidTie", (0.026, 0.026, 0.010), (ex, ey - 0.002, ez - 0.018), m["gold"], segs=12,
              rings=4)
    limb("BraidTail", (ex, ey - 0.002, ez - 0.028), (ex - 0.004, ey - 0.004, ez - 0.092),
         0.0180, 0.0060, m["hair_hi"], segs=8)
    ellipsoid("BraidTailTip", (0.0085, 0.0085, 0.010), (ex - 0.004, ey - 0.004, ez - 0.098),
              m["gold"], segs=8, rings=3)


def build_diadem(m):
    zc = 1.812
    rx, ry, cy = 0.092, 0.098, -0.006
    torus_axes("DiademBand", (0.0, cy, zc), (rx, 0, 0), (0, ry, 0), (0, 0, 1), 1.0, 0.0042,
               m["gold"], major_seg=28, minor_seg=4)
    n = 11
    for k in range(n):
        a_deg = -58.0 + 116.0 * k / (n - 1)
        a = math.radians(a_deg)
        sa, ca = math.sin(a), math.cos(a)
        lift = 0.040 * (0.55 + 0.45 * math.cos(a * 1.05))
        base = (rx * sa, cy - ry * ca, zc + 0.002)
        tip = ((rx + 0.016) * sa, cy - (ry + 0.016) * ca, zc + 0.002 + lift)
        leaf("DiademLeaf%02d" % k, base, tip, 0.0150, 0.0065, m["gold_hi"],
             normal=(sa, -ca, 0.35), widest=0.40)
    # centre medallion with a small cyan gem
    a = 0.0
    base = (0.0, cy - ry - 0.005, zc + 0.004)
    ellipsoid("DiademBoss", (0.014, 0.008, 0.016), base, m["gold"], segs=10, rings=4)
    ellipsoid("DiademGem", (0.0065, 0.004, 0.0078), (0.0, base[1] - 0.006, base[2]), m["cyan_hi"],
              segs=8, rings=3)


def build_holo(m):
    c = HOLO_C
    ex = Vector((1.0, 0.0, 0.0))
    ey = Vector((0.0, math.cos(HOLO_TILT), math.sin(HOLO_TILT)))
    ez = ex.cross(ey).normalized()
    R = HOLO_R
    torus_axes("HoloRingOuter", tuple(c), tuple(ex * R), tuple(ey * R), tuple(ez), 1.0, 0.0085,
               m["cyan"], major_seg=44, minor_seg=5)
    torus_axes("HoloRingInner", tuple(c), tuple(ex * R * 0.90), tuple(ey * R * 0.90), tuple(ez), 1.0,
               0.0032, m["cyan_dim"], major_seg=40, minor_seg=4)
    torus_axes("HoloRingMid", tuple(c), tuple(ex * R * 0.955), tuple(ey * R * 0.955), tuple(ez), 1.0,
               0.0022, m["cyan_dim"], major_seg=40, minor_seg=3)
    for i in range(8):
        th = 2.0 * math.pi * (i + 0.5) / 8.0
        p = c + ex * (R * math.cos(th)) + ey * (R * math.sin(th))
        ellipsoid("HoloNode%d" % i, (0.0165, 0.0165, 0.0105), tuple(p), m["cyan_hi"], segs=8, rings=3)
    # faint scan ticks on the ring (short radial dashes)
    for i in range(12):
        th = 2.0 * math.pi * i / 12.0
        if i % 3 == 0:
            continue
        p0 = c + ex * (R * 0.925 * math.cos(th)) + ey * (R * 0.925 * math.sin(th))
        p1 = c + ex * (R * 0.975 * math.cos(th)) + ey * (R * 0.975 * math.sin(th))
        limb("HoloTick%d" % i, tuple(p0), tuple(p1), 0.0022, 0.0022, m["cyan_dim"], segs=4)


# ===========================================================================
# Assembly
# ===========================================================================


def build_madchen():
    global _ACTIVE
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("MAD", col, {})
    m = make_materials_madchen()
    _ACTIVE.mats = m
    for fn in (build_boots, build_legs, build_skirt, build_bodice, build_collar, build_front,
               build_sash, build_pouch, build_arms, build_sword, build_head, build_hair,
               build_diadem, build_holo):
        fn(m)
    for sgn, tag in ((1, "L"), (-1, "R")):
        build_epaulette(m, sgn, tag)
    build_aiguillette(m)
    return _ACTIVE

# ---------------------------------------------------------------------------
# Studio for the 1200 x 1200 preview (never exported)
# ---------------------------------------------------------------------------


def setup_studio_madchen(scene):
    global _ACTIVE
    prev = _ACTIVE
    col = new_collection("COL_MA_VANGUARD_STUDIO")
    _ACTIVE = Ctx("MADSTUDIO", col, {})
    floor_mat = _new_material("MAT-MA-VGD-STUDIO-Cyc", (0.020, 0.026, 0.040), 0.14, 0.40)
    cyc = build_cyclorama("Cyc", floor_mat)

    world = bpy.data.worlds.new("MA-VGD-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.010, 0.014, 0.022, 1.0)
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
    lights["key"] = area("STUDIO-MAD-Key", (-2.4, -3.1, 3.1), 340.0, (1.0, 0.87, 0.74), 2.2)
    lights["fill"] = area("STUDIO-MAD-Fill", (2.8, -2.7, 1.9), 70.0, (0.62, 0.74, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-MAD-RimWarm", (2.0, 2.1, 3.0), 450.0, (1.0, 0.72, 0.45), 1.6)
    lights["rim_cool"] = area("STUDIO-MAD-RimCool", (-2.1, 2.1, 2.8), 520.0, (0.35, 0.62, 1.0), 1.6)
    lights["top"] = area("STUDIO-MAD-Top", (0.3, 0.4, 4.3), 80.0, (1.0, 0.92, 0.82), 1.5)
    lights["back"] = area("STUDIO-MAD-Back", (0.0, 2.5, 3.9), 26.0, (0.55, 0.64, 0.88), 2.4)
    lights["face"] = area("STUDIO-MAD-FaceKey", (0.85, -2.1, 2.05), 26.0, (1.0, 0.94, 0.86), 1.2)
    lights["floor"] = area("STUDIO-MAD-FloorFill", (0.2, -1.4, 0.25), 22.0, (0.72, 0.78, 1.0), 1.8)

    cam_data = bpy.data.cameras.new("STUDIO-MAD-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-MAD-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    _ACTIVE = prev
    return {"col": col, "lights": lights, "cam": cam, "cyc": cyc}


def position_lights_madchen(studio, height, target_z):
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
            look_at(obj, (0.0, -0.06, 1.70 * k / 1.0 * 0.97))
        elif key == "floor":
            look_at(obj, (0.0, 0.0, 0.55))
        else:
            look_at(obj, (0.0, 0.0, target_z * 1.05))


# ---------------------------------------------------------------------------
# GLB helpers: asset extras, structural read-back, round-trip
# ---------------------------------------------------------------------------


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
    ex["madchenVanguard"] = payload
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
# Main
# ---------------------------------------------------------------------------


def main():
    started = time.time()
    scene = reset_scene()
    print("MADCHEN_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_madchen()
    bpy.context.view_layer.update()

    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (1.84 <= raw_height <= 1.90):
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
    low_objs = sorted((min((o.matrix_world @ v.co).z for v in o.data.vertices), o.name)
                      for o in ctx.objects)[:8]
    print("LOW_OBJECTS", [(round(z, 4), n) for z, n in low_objs])
    if abs(lo[2]) > 1e-4:
        raise RuntimeError("grounding check failed: minZ=%r (must be 0.0)" % (lo[2],))
    if not (1.84 <= height <= 1.90):
        raise RuntimeError("height band failed: %.4f (must be 1.84-1.90)" % height)
    if tris > 25000:
        raise RuntimeError("triangle budget exceeded: %d > 25000" % tris)
    if len(ctx.objects) > 400:
        raise RuntimeError("object budget exceeded: %d > 400" % len(ctx.objects))
    if len(mat_names) > 26:
        raise RuntimeError("material budget exceeded: %d > 26" % len(mat_names))

    studio = setup_studio_madchen(scene)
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
    glb_path.parent.mkdir(parents=True, exist_ok=True)
    export_glb(ctx.objects, glb_path)
    if not glb_path.exists() or glb_path.stat().st_size < 1024:
        raise RuntimeError("GLB export failed: %s" % glb_path)

    payload = {
        "asset": ASSET, "title": TITLE,
        "generator": "scripts/blender/madchen_vanguard.py",
        "blender": bpy.app.version_string,
        "objects": len(ctx.objects), "vertices": verts, "triangles": tris,
        "heightM": round(height, 4),
        "materials": len(mat_names),
        "textureEmbedded": False,
        "coordinateSystem": "glTF Y-up; faces +Z; origin at feet on ground",
        "units": "metres", "rig": "none (static display model)",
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
    position_lights_madchen(studio, height, (lo[2] + hi[2]) * 0.5)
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
    preview_path = ROOT / (DRAFT_PREVIEW_REL if DRAFT else PREVIEW_REL)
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
        "asset": ASSET, "title": TITLE, "generator": "scripts/blender/madchen_vanguard.py",
        "generatorSha256": sha256_file(Path(__file__))[0],
        "blender": bpy.app.version_string,
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materials": mat_names, "materialCount": len(mat_names),
        "bounds": {"min": [round(v, 4) for v in lo], "max": [round(v, 4) for v in hi]},
        "heightM": round(height, 4),
        "glb": {"path": GLB_REL, "bytes": glb_bytes, "sha256": glb_sha, "check": glb_check},
        "textures": tex_info, "glbStructure": struct_info,
        "preview": {"path": (DRAFT_PREVIEW_REL if DRAFT else PREVIEW_REL),
                    "bytes": p_bytes, "sha256": p_sha, "size": PREVIEW_SIZE},
        "audit": {"mesh": (audit.get("mesh") or {}),
                  "scene": (audit.get("scene") or {}),
                  "available": audit.get("available"), "reason": audit.get("reason")},
        "roundtrip": rt,
        "topObjects": [{"name": n, "maxZ": round(z, 4)} for z, n in top_objs],
        "camera": {"direction": list(CAMERA_DIRECTION), "lensMm": CAMERA_LENS,
                   "margin": CAMERA_MARGIN},
    }
    print("MADCHEN_MANIFEST_JSON " + json.dumps(manifest, ensure_ascii=False))
    print("SUMMARY", json.dumps({
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materialCount": len(mat_names),
        "glb_bytes": glb_bytes, "glb_sha256": glb_sha,
        "heightM": round(height, 4),
        "mesh_verdict": (audit.get("mesh") or {}).get("state"),
        "scene_verdict": (scene_brief or {}).get("state"),
        "preview": (DRAFT_PREVIEW_REL if DRAFT else PREVIEW_REL),
    }))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
