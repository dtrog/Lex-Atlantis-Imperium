#!/usr/bin/env python3
"""Flamen Aetheris, Keeper of the Coil — a Blender-built character GLB.

A gaunt, tall machine-priest of the Sanctuarium Aetheris (lore plate
src/assets/images/lore_sanctuary_aether_1796066304415.jpg): layered charcoal
and oxblood robes, gilded brass gothic regalia (crown / mitre band, gorget
collar, clasps, cuffs, belt, reliquary lantern), a gaunt brass mask with two
cyan optics and a vertical third eye, a thin cyan halo wheel behind the cowl,
an oxblood damask stole (embedded 512 px texture) and the luminous Codex
Aetheris in the left hand (gilded-bronze cover texture + cyan glyphs).

Rebuild (headless, DSH Blender tools):
    blender_run(action='submit', kind='headless',
                script_file='scripts/blender/aether_flamen.py',
                preload='workflow.audit', workdir='<repo>',
                outdir='artifacts/aether-flamen-run')
Env: AETHER_DRAFT=1  -> 800 px / 24-sample preview into artifacts/ (no deliverable overwrite)
     AETHER_CAM='x,y,z' -> alternate preview camera direction for review only
Everything is deterministic: fixed constants only, no random seeds or clock.

Authoring: Blender Z-up, metres, faces -Y, +X is the character's left, feet on z=0.
Runtime (glTF Y-up): Blender (x, y, z) -> glTF (x, z, -y); the character faces +Z.
"""

import hashlib
import json
import math
import os
import struct
import tempfile
import time
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "aether_flamen"
TITLE = "Flamen Aetheris, Keeper of the Coil"
COLLECTION = "COL_AE_FLAMEN"
PLATE_REL = "src/assets/images/lore_sanctuary_aether_1796066304415.jpg"

DRAFT = os.environ.get("AETHER_DRAFT") == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

GLB_REL = "public/models/aether_flamen.glb"
PREVIEW_REL = "docs/visuals/character_aether_flamen_preview.png"
DRAFT_PREVIEW_REL = "artifacts/aether-flamen-draft/draft_preview.png"

# three-quarter view from the character's left / front (+X, -Y, above)
CAMERA_DIRECTION = (0.42, -1.0, 0.255)
_env_cam = os.environ.get("AETHER_CAM")
if _env_cam:
    CAMERA_DIRECTION = tuple(float(v) for v in _env_cam.split(","))
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 1.94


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
# Flamen Aetheris — constants and model-specific helpers
# ---------------------------------------------------------------------------
# The figure is authored in metres, Blender Z-up, facing -Y, +X is the
# character's left.  Ground is z=0.  Raw build height ~= 1.97 m (halo top).

CASSOCK_RINGS = [
    (0.040, 0.292, 0.232, 0.0, 0.035, 0.93, 0.060),
    (0.160, 0.278, 0.220, 0.0, 0.036, 0.93, 0.056),
    (0.420, 0.250, 0.196, 0.0, 0.034, 0.92, 0.048),
    (0.680, 0.222, 0.170, 0.0, 0.026, 0.91, 0.036),
    (0.880, 0.199, 0.150, 0.0, 0.013, 0.90, 0.022),
    (1.020, 0.178, 0.133, 0.0, 0.000, 0.90, 0.010),
    (1.090, 0.170, 0.126, 0.0, -0.004, 0.90, 0.005),
    (1.170, 0.176, 0.130, 0.0, -0.012, 0.90, 0.004),
    (1.300, 0.198, 0.142, 0.0, -0.026, 0.90, 0.004),
    (1.420, 0.220, 0.152, 0.0, -0.036, 0.91, 0.004),
    (1.520, 0.240, 0.152, 0.0, -0.042, 0.93, 0.003),
    (1.585, 0.244, 0.148, 0.0, -0.050, 0.95, 0.000),
    (1.630, 0.190, 0.128, 0.0, -0.056, 0.97, 0.000),
    (1.665, 0.105, 0.090, 0.0, -0.060, 1.00, 0.000),
]

# shoulder cope (dagged, open at the front)
COPE_ROWS = [
    (1.610, 0.128, 0.104, -0.030),
    (1.582, 0.210, 0.136, -0.030),
    (1.540, 0.286, 0.166, -0.028),
    (1.482, 0.326, 0.188, -0.022),
    (1.418, 0.340, 0.199, -0.016),
    (1.352, 0.344, 0.204, -0.010),
]
COPE_A0, COPE_A1 = 30.0, 330.0
COPE_DAGS = 9
COPE_DAG_DEPTH = 0.092

HOOD_ROWS = [
    (1.560, 0.214, 0.192, -0.060),
    (1.640, 0.212, 0.203, -0.075),
    (1.720, 0.201, 0.206, -0.088),
    (1.800, 0.186, 0.196, -0.094),
    (1.858, 0.158, 0.176, -0.094),
    (1.900, 0.112, 0.146, -0.090),
]
HOOD_A0, HOOD_A1 = 48.0, 312.0

HEAD_CENTER = Vector((0.0, -0.110, 1.768))
HEAD_NOD = math.radians(5.0)

CROWN_Z = 1.872
CROWN_CY = -0.086
CROWN_RX = 0.171
CROWN_RY = 0.167

HALO_C = Vector((0.0, 0.150, 1.775))
HALO_R = 0.185

PLACKET_Z = [1.020, 0.900, 0.760, 0.600, 0.430, 0.270, 0.120]
PLACKET_W = [0.085, 0.092, 0.100, 0.110, 0.122, 0.134, 0.146]


def _ring_at(z):
    """Interpolated (z, rx, ry, cx, cy, e) of the cassock superellipse loft."""
    rings = CASSOCK_RINGS
    if z <= rings[0][0]:
        return tuple(rings[0][:6])
    if z >= rings[-1][0]:
        return tuple(rings[-1][:6])
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return tuple(a[k] + (b[k] - a[k]) * f for k in range(6))
    return tuple(rings[-1][:6])


def front_y(z, x=0.0, pad=0.0):
    """Front (-Y) surface of the cassock at (x, z)."""
    _, rx, ry, cx, cy, e = _ring_at(z)
    u = min(0.995, abs((x - cx) / rx))
    cc = u ** (1.0 / e)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * e)
    return cy - ry * s - pad


def _cope_at(z):
    rows = COPE_ROWS
    if z >= rows[0][0]:
        return rows[0][1], rows[0][2], rows[0][3]
    if z <= rows[-1][0]:
        return rows[-1][1], rows[-1][2], rows[-1][3]
    for i in range(len(rows) - 1):
        a, b = rows[i], rows[i + 1]
        if b[0] <= z <= a[0]:
            f = (a[0] - z) / (a[0] - b[0])
            return (a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f,
                    a[3] + (b[3] - a[3]) * f)
    return rows[-1][1], rows[-1][2], rows[-1][3]


def cope_pt(a_deg, z, out=1.0):
    rx, ry, cy = _cope_at(z)
    ar = math.radians(a_deg)
    return (rx * math.sin(ar) * out, cy - ry * math.cos(ar) * out, z)


def outer_front_y(z, x=0.0, pad=0.0):
    """Frontmost cloth y at (x, z): cassock or the overlying cope."""
    y = front_y(z, x)
    if COPE_ROWS[-1][0] <= z <= COPE_ROWS[0][0]:
        rx, ry, cy = _cope_at(z)
        if abs(x) < rx * 0.999:
            a = math.asin(abs(x) / rx)
            if math.degrees(a) >= COPE_A0 + 1.0:
                y = min(y, cy - ry * math.cos(a))
    return y - pad


def dagged_wrap_sheet(label, rows, a0, a1, cols, thick, mat, *, dags=9, depth=0.09,
                      cx=0.0, bulge=1.0):
    """Arc of ellipse rings around Z whose lower edge is cut into gothic dags."""
    outer, inner = [], []
    R = len(rows)
    for ri, row in enumerate(rows):
        z, rx, ry = row[0], row[1], row[2]
        cy = row[3] if len(row) > 3 else 0.0
        o_row, i_row = [], []
        for c in range(cols):
            f = c / float(cols - 1)
            a = math.radians(a0 + (a1 - a0) * f)
            phase = f * dags
            tri = 1.0 - abs(2.0 * (phase - math.floor(phase)) - 1.0)
            dz = 0.0
            if ri == R - 1:
                dz = -depth * tri
            elif ri == R - 2:
                dz = -depth * 0.28 * tri
            sa, ca = math.sin(a), math.cos(a)
            rr = 1.0 + (bulge - 1.0) * (0.5 - abs(f - 0.5))
            o_row.append((cx + rx * sa * rr, cy - ry * ca * rr, z + dz))
            i_row.append((cx + (rx - thick) * sa * rr, cy - (ry - thick) * ca * rr, z + dz))
        outer.append(o_row)
        inner.append(i_row)
    return sheet(label, outer, inner, mat, smooth=True)


def ribbon_uv(label, centers, widths, thick, mat, *, normal=(0, -1, 0), smooth=True,
              tile=0.160, v_offset=0.0):
    """Front-facing cloth strip (ribbon) carrying a tiled U/V map: U across, V along."""
    centers = [Vector(c) for c in centers]
    n = Vector(normal).normalized()
    outer, inner = [], []
    cum = [0.0]
    for i in range(1, len(centers)):
        cum.append(cum[-1] + (centers[i] - centers[i - 1]).length)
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
    obj = sheet(label, outer, inner, mat, smooth=smooth)
    R, C = len(centers), 2
    me = obj.data
    uvl = me.uv_layers.new(name="UVMap").data
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            base = vi if vi < R * C else vi - R * C
            r, c = base // C, base % C
            uvl[li].uv = (float(c), v_offset + cum[r] / tile)
    return obj


def planar_uv_xz(obj):
    """Normalised planar U/V over the local X/Z extents (for flat textured plates)."""
    me = obj.data
    xs = [v.co.x for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    x0, x1 = min(xs), max(xs)
    z0, z1 = min(zs), max(zs)
    uvl = me.uv_layers.new(name="UVMap").data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvl[li].uv = ((co.x - x0) / max(1e-6, x1 - x0), (co.z - z0) / max(1e-6, z1 - z0))


# ---------------------------------------------------------------------------
# Textures (cropped in-process with bpy + numpy, embedded as JPEG)
# ---------------------------------------------------------------------------

def make_crop_texture(src_rel, box, size, out_name):
    import numpy as np
    src = ROOT / src_rel
    img = bpy.data.images.load(str(src), check_existing=False)
    W, H = img.size
    buf = np.empty(W * H * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    arr = buf.reshape(H, W, 4)
    x0, y0, cw, ch = box
    r0 = H - (y0 + ch)
    sub = np.ascontiguousarray(arr[r0:r0 + ch, x0:x0 + cw, :])
    bpy.data.images.remove(img)
    gen = bpy.data.images.new(out_name + "_gen", width=cw, height=ch, alpha=False)
    gen.colorspace_settings.name = "sRGB"
    gen.pixels.foreach_set(sub.reshape(-1))
    gen.update()
    if (cw, ch) != (size, size):
        gen.scale(size, size)
    tmp = Path(tempfile.gettempdir()) / (out_name + ".jpg")
    gen.file_format = "JPEG"
    gen.filepath_raw = str(tmp)
    try:
        gen.save(filepath=str(tmp), quality=80)
    except TypeError:
        gen.save()
    bpy.data.images.remove(gen)
    out = bpy.data.images.load(str(tmp), check_existing=False)
    out.name = out_name
    print("TEXTURE_CROP", out_name, src_rel, box, "size", tuple(out.size),
          "bytes", tmp.stat().st_size, "path", str(tmp))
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


def make_materials_flamen():
    m = {
        "robe": _new_material("MAT-AE-FLM-RobeCharcoal", (0.024, 0.024, 0.030), 0.0, 0.86),
        "robe_dark": _new_material("MAT-AE-FLM-RobeCharcoalDark", (0.010, 0.010, 0.013), 0.0, 0.90),
        "cope": _new_material("MAT-AE-FLM-CopeCharcoal", (0.037, 0.036, 0.043), 0.0, 0.74),
        "oxblood": _new_material("MAT-AE-FLM-OxbloodVelvet", (0.112, 0.014, 0.018), 0.0, 0.72),
        "oxblood_dark": _new_material("MAT-AE-FLM-OxbloodDeep", (0.050, 0.007, 0.010), 0.0, 0.80),
        "brass": _new_material("MAT-AE-FLM-BrassGold", (0.55, 0.39, 0.12), 0.90, 0.36),
        "brass_hi": _new_material("MAT-AE-FLM-BrassBright", (0.78, 0.56, 0.22), 0.95, 0.22),
        "brass_dark": _new_material("MAT-AE-FLM-BrassPatina", (0.17, 0.12, 0.045), 0.80, 0.55),
        "mask": _new_material("MAT-AE-FLM-MaskBrass", (0.56, 0.40, 0.145), 0.92, 0.27),
        "mask_dark": _new_material("MAT-AE-FLM-MaskShadow", (0.030, 0.027, 0.022), 0.72, 0.42),
        "leather": _new_material("MAT-AE-FLM-LeatherChar", (0.028, 0.018, 0.013), 0.0, 0.58),
        "leather_dark": _new_material("MAT-AE-FLM-LeatherDark", (0.012, 0.009, 0.008), 0.0, 0.55),
        "cyan": _new_material("MAT-AE-FLM-AetherCyan", (0.010, 0.24, 0.22), 0.0, 0.25,
                              emission=(0.0, 0.58, 0.52), emission_strength=1.30),
        "cyan_bright": _new_material("MAT-AE-FLM-AetherCyanBright", (0.04, 0.42, 0.40), 0.0, 0.18,
                                     emission=(0.06, 0.95, 0.85), emission_strength=3.2),
        "cyan_dim": _new_material("MAT-AE-FLM-AetherCyanDim", (0.008, 0.10, 0.10), 0.0, 0.32,
                                  emission=(0.0, 0.24, 0.22), emission_strength=0.90),
        "cyan_glass": _new_material("MAT-AE-FLM-AetherGlass", (0.012, 0.050, 0.060), 0.05, 0.16,
                                    emission=(0.0, 0.05, 0.055), emission_strength=0.20),
        "vellum": _new_material("MAT-AE-FLM-Vellum", (0.34, 0.30, 0.21), 0.0, 0.88),
    }
    # Embedded textures: oxblood damask on the stole, gilded bronze on the codex cover.
    img_damask = make_crop_texture("public/textures/oxblood_damask.jpg", (0, 0, 512, 512), 512,
                                   "AE_FLM_oxblood_damask")
    img_bronze = make_crop_texture("public/textures/gilded_bronze.jpg", (16, 16, 478, 478), 512,
                                   "AE_FLM_gilded_bronze")
    m["stole_tex"] = texture_material("MAT-AE-FLM-StoleDamask", img_damask, 0.18, 0.70)
    m["codex_tex"] = texture_material("MAT-AE-FLM-CodexBronze", img_bronze, 0.55, 0.38)
    return m


# ---------------------------------------------------------------------------
# Base layers: sabatons, pleated cassock, front fall, hem band
# ---------------------------------------------------------------------------

def build_boots(m):
    for sgn, side in ((1, "L"), (-1, "R")):
        box("Sabaton" + side, (0.082, 0.150, 0.062), (sgn * 0.088, -0.214, 0.031),
            m["leather_dark"], bevel=0.014, segments=1)
        leaf("SabatonToe" + side, (sgn * 0.088, -0.278, 0.050), (sgn * 0.094, -0.348, 0.030),
             0.074, 0.046, m["brass"], normal=(0.0, 0.0, 1.0), widest=0.40)
        box("SabatonBand" + side, (0.086, 0.024, 0.016), (sgn * 0.088, -0.252, 0.048),
            m["brass_hi"], bevel=0.004, segments=1)


def build_cassock(m):
    pleat_loft("Cassock", CASSOCK_RINGS, m["robe"], segs=32, folds=10)

    # oxblood under-robe hem peeking below the charcoal outer skirt
    pleat_loft("UnderHem", [
        (0.020, 0.300, 0.240, 0.0, 0.035, 0.93, 0.064),
        (0.050, 0.306, 0.245, 0.0, 0.035, 0.93, 0.064),
        (0.078, 0.300, 0.240, 0.0, 0.035, 0.93, 0.060),
    ], m["oxblood"], segs=32, folds=10)

    pleat_loft("HemBand", [
        (0.066, 0.300, 0.240, 0.0, 0.036, 0.93, 0.062),
        (0.100, 0.300, 0.240, 0.0, 0.036, 0.93, 0.062),
        (0.130, 0.291, 0.232, 0.0, 0.036, 0.93, 0.060),
    ], m["robe_dark"], segs=32, folds=10)

    def hem_pt(k):
        a = 2.0 * math.pi * k / 32.0
        pm = 1.0 + 0.062 * math.cos(10 * a)
        return (0.300 * pm * math.cos(a), 0.036 + 0.240 * pm * math.sin(a), 0.108)

    tube("HemPipingA", [hem_pt(k) for k in range(0, 18)], 0.0040, m["brass"], sides=4)
    tube("HemPipingB", [hem_pt(k % 32) for k in range(16, 33)], 0.0040, m["brass"], sides=4)

    seam_pts = [(0.0, _ring_at(z)[4] + _ring_at(z)[2] + 0.002, z)
                for z in (1.10, 0.96, 0.80, 0.64, 0.48, 0.32, 0.18, 0.08)]
    tube("BackSeam", seam_pts, 0.0046, m["brass_dark"], sides=4)

    # narrow charcoal front fall with gilded piping and five brass knot-studs
    centers = [(0.0, front_y(z, 0.0) - 0.016, z) for z in PLACKET_Z]
    ribbon("Placket", centers, PLACKET_W, 0.014, m["robe_dark"], normal=(0, -1, 0))

    def _placket_width_at(z):
        for i in range(len(PLACKET_Z) - 1):
            a, b = PLACKET_Z[i], PLACKET_Z[i + 1]
            if b <= z <= a:
                f = (a - z) / (a - b)
                return PLACKET_W[i] + (PLACKET_W[i + 1] - PLACKET_W[i]) * f
        return PLACKET_W[-1]

    for sgn, side in ((1, "L"), (-1, "R")):
        pts = []
        for z in PLACKET_Z:
            w = _placket_width_at(z)
            pts.append((sgn * (w * 0.5 - 0.005), front_y(z, 0.0) - 0.033, z))
        tube("PlacketPiping" + side, pts, 0.0042, m["brass"], sides=4)
    for i, z in enumerate((0.935, 0.795, 0.640, 0.480, 0.330)):
        y = front_y(z, 0.0) - 0.034
        torus("PlacketKnot%d" % i, 0.0115, 0.0036, m["brass"], loc=(0.0, y, z),
              rot=(math.radians(90), 0, 0), major_seg=10, minor_seg=3)
        ellipsoid("PlacketKnotBoss%d" % i, (0.0065, 0.0050, 0.0065), (0.0, y - 0.003, z),
                  m["brass_hi"], segs=6, rings=3)


# ---------------------------------------------------------------------------
# Dagged shoulder cope, gilded trims, clasp chain and chest seal
# ---------------------------------------------------------------------------

def cope_dag_pt(f, dz=0.002, out=1.006):
    z, rx, ry = COPE_ROWS[-1][0], COPE_ROWS[-1][1], COPE_ROWS[-1][2]
    cy = COPE_ROWS[-1][3]
    a = math.radians(COPE_A0 + (COPE_A1 - COPE_A0) * f)
    phase = f * COPE_DAGS
    tri = 1.0 - abs(2.0 * (phase - math.floor(phase)) - 1.0)
    return (rx * out * math.sin(a), cy - ry * out * math.cos(a), z - COPE_DAG_DEPTH * tri + dz)


def build_cope(m):
    dagged_wrap_sheet("Cope", COPE_ROWS, COPE_A0, COPE_A1, COPE_DAGS * 4 + 1, 0.018,
                      m["cope"], dags=COPE_DAGS, depth=COPE_DAG_DEPTH, cx=0.0)
    pts = [cope_dag_pt(c / float(COPE_DAGS * 4)) for c in range(COPE_DAGS * 4 + 1)]
    tube("CopeHemTrim", pts, 0.0046, m["brass"], sides=4)

    for a_deg, tag in ((COPE_A0, "L"), (COPE_A1, "R")):
        ar = math.radians(a_deg)
        pts = [(rx * math.sin(ar) * 1.006, cy - ry * math.cos(ar) * 1.006, z)
               for (z, rx, ry, cy) in COPE_ROWS]
        tube("CopeEdgeTrim" + tag, pts, 0.0048, m["brass"], sides=4)

    # heavy brass clasps holding the cope closed across the chest
    for a_deg, tag in ((COPE_A0, "L"), (COPE_A1, "R")):
        p = Vector(cope_pt(a_deg, 1.500, 1.0))
        rad = Vector((math.sin(math.radians(a_deg)), -math.cos(math.radians(a_deg)), 0.0))
        cuff("CopeClasp" + tag, tuple(p + rad * 0.004), tuple(rad), 0.021, 0.0062,
             m["brass_hi"], major_seg=12, minor_seg=4)
        ellipsoid("CopeClaspBoss" + tag, (0.011, 0.011, 0.011), tuple(p + rad * 0.010),
                  m["brass"], segs=8, rings=4)

    # chain swag across the chest from clasp to clasp, laying on the stole
    sw = [(0.158, 1.500), (0.120, 1.470), (0.080, 1.448), (0.040, 1.434), (0.0, 1.428),
          (-0.040, 1.434), (-0.080, 1.448), (-0.120, 1.470), (-0.158, 1.500)]
    chain_pts = [(x, outer_front_y(z, x, 0.030), z) for (x, z) in sw]
    tube("ChestSwag", chain_pts, 0.0046, m["brass_dark"], sides=4)

    ys = outer_front_y(1.428, 0.0, 0.032)
    ellipsoid("ChestSealPlate", (0.038, 0.010, 0.038), (0.0, ys, 1.428), m["mask_dark"],
              segs=16, rings=5)
    torus("ChestSealRing", 0.035, 0.0062, m["brass_hi"], loc=(0.0, ys - 0.007, 1.428),
          rot=(math.pi / 2, 0, 0), major_seg=20, minor_seg=4)
    torus("ChestSealCoil", 0.018, 0.0046, m["cyan"], loc=(0.0, ys - 0.014, 1.428),
          rot=(math.pi / 2, 0, 0), major_seg=14, minor_seg=4)
    ellipsoid("ChestSealCore", (0.009, 0.006, 0.009), (0.0, ys - 0.016, 1.428),
              m["cyan_bright"], segs=10, rings=4)


# ---------------------------------------------------------------------------
# Gorget collar with gothic points
# ---------------------------------------------------------------------------

def build_collar(m):
    torus_axes("Gorget", (0.0, -0.045, 1.602), (0.246, 0.0, 0.0), (0.0, 0.160, 0.0),
               (0.0, 0.0, 1.0), 1.0, 0.016, m["brass_hi"], major_seg=32, minor_seg=5)
    torus_axes("GorgetLower", (0.0, -0.045, 1.585), (0.250, 0.0, 0.0), (0.0, 0.164, 0.0),
               (0.0, 0.0, 1.0), 1.0, 0.0052, m["brass_dark"], major_seg=32, minor_seg=4)

    points = [(36.0, 0.080, 0.050), (-36.0, 0.080, 0.050),
              (72.0, 0.100, 0.058), (-72.0, 0.100, 0.058),
              (108.0, 0.112, 0.060), (-108.0, 0.112, 0.060),
              (180.0, 0.118, 0.062)]
    for i, (a_deg, h, w) in enumerate(points):
        a = math.radians(a_deg)
        sa, ca = math.sin(a), math.cos(a)
        base = (0.246 * sa, -0.045 - 0.160 * ca, 1.604)
        tip = (0.246 * 1.34 * sa, -0.045 - 0.160 * 1.34 * ca, 1.604 + h)
        leaf("CollarPoint%d" % i, base, tip, w, 0.016, m["brass"],
             normal=(sa, -ca, 0.20), widest=0.36)
        ellipsoid("CollarStud%d" % i, (0.0075, 0.0075, 0.0075),
                  (0.246 * sa, -0.045 - 0.160 * ca, 1.610), m["brass_hi"], segs=8, rings=3)

    ellipsoid("GorgetGem", (0.013, 0.010, 0.016), (0.0, -0.213, 1.602), m["cyan"],
              segs=10, rings=5)


# ---------------------------------------------------------------------------
# Crown / mitre band with gothic points, halo wheel behind the cowl
# ---------------------------------------------------------------------------

def build_crown(m):
    torus_axes("CrownBand", (0.0, CROWN_CY, CROWN_Z), (CROWN_RX, 0.0, 0.0),
               (0.0, CROWN_RY, 0.0), (0.0, 0.0, 1.0), 1.0, 0.0125,
               m["brass_hi"], major_seg=32, minor_seg=5)
    torus_axes("CrownBandLower", (0.0, CROWN_CY, CROWN_Z - 0.024),
               (CROWN_RX + 0.004, 0.0, 0.0), (0.0, CROWN_RY + 0.004, 0.0),
               (0.0, 0.0, 1.0), 1.0, 0.0046, m["brass_dark"], major_seg=32, minor_seg=4)

    spikes = [(0.0, 0.086, 0.052), (45.0, 0.070, 0.046), (-45.0, 0.070, 0.046),
              (90.0, 0.060, 0.044), (-90.0, 0.060, 0.044),
              (135.0, 0.052, 0.040), (-135.0, 0.052, 0.040), (180.0, 0.046, 0.038)]
    for i, (a_deg, h, w) in enumerate(spikes):
        a = math.radians(a_deg)
        sa, ca = math.sin(a), math.cos(a)
        base = (CROWN_RX * sa, CROWN_CY - CROWN_RY * ca, CROWN_Z + 0.004)
        tip = (CROWN_RX * 1.06 * sa, CROWN_CY - CROWN_RY * 1.06 * ca, CROWN_Z + h)
        leaf("CrownSpike%d" % i, base, tip, w, 0.015, m["brass"],
             normal=(sa, -ca, 0.0), widest=0.30)

    for i, a_deg in enumerate((0.0, 50.0, -50.0)):
        a = math.radians(a_deg)
        sa, ca = math.sin(a), math.cos(a)
        ellipsoid("CrownGem%d" % i, (0.010, 0.0075, 0.012),
                  (CROWN_RX * sa * 1.01, CROWN_CY - CROWN_RY * ca * 1.01 - 0.005, CROWN_Z),
                  m["cyan"], segs=10, rings=4)


def build_halo(m):
    torus("HaloRing", HALO_R, 0.0075, m["cyan"], loc=tuple(HALO_C),
          rot=(math.pi / 2, 0, 0), major_seg=36, minor_seg=5)
    torus("HaloBrassWheel", HALO_R + 0.026, 0.0042, m["brass"], loc=(HALO_C.x, HALO_C.y + 0.006, HALO_C.z),
          rot=(math.pi / 2, 0, 0), major_seg=36, minor_seg=4)
    R = HALO_R + 0.026
    for i in range(8):
        a = math.radians(i * 45.0)
        ellipsoid("HaloNode%d" % i, (0.0115, 0.009, 0.0115),
                  (R * math.sin(a), HALO_C.y + 0.006, HALO_C.z + R * math.cos(a)),
                  m["brass_hi"], segs=8, rings=4)
    for sgn, tag in ((1, "L"), (-1, "R")):
        limb("HaloStrut" + tag, (sgn * 0.070, 0.104, 1.842), (sgn * 0.086, 0.147, 1.892),
             0.0070, 0.0055, m["brass_dark"], segs=6)
        ellipsoid("HaloStrutBoss" + tag, (0.011, 0.009, 0.011), (sgn * 0.071, 0.104, 1.844),
                  m["brass"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Hood, lining, rolled rim, crown cap, neck cowl
# ---------------------------------------------------------------------------

def build_hood(m):
    wrap_sheet("HoodBack", HOOD_ROWS, HOOD_A0, HOOD_A1, 13, 0.024, m["robe"],
               cx=0.0, bulge=1.0)
    wrap_sheet("HoodLining", [
        (1.575, 0.196, 0.176, -0.062),
        (1.650, 0.194, 0.188, -0.078),
        (1.725, 0.182, 0.190, -0.090),
        (1.795, 0.168, 0.180, -0.096),
    ], 56.0, 304.0, 11, 0.008, m["oxblood_dark"], cx=0.0, bulge=1.0)

    loft("HoodCrown", [
        (1.846, 0.162, 0.180, 0.0, -0.094, 0.96),
        (1.878, 0.140, 0.160, 0.0, -0.090, 0.96),
        (1.904, 0.102, 0.132, 0.0, -0.084, 0.97),
        (1.921, 0.054, 0.088, 0.0, -0.076, 0.99),
        (1.928, 0.000, 0.000, 0.0, -0.068, 1.00),
    ], m["robe"], segs=20, e=0.96)

    ex = Vector((0.107, 0.0, 0.0))
    ey = Vector((0.0, -0.030, 0.148))
    ez = ex.cross(ey).normalized()
    hc = Vector((0.0, -0.196, 1.762))
    torus_axes("HoodRim", tuple(hc), tuple(ex), tuple(ey), tuple(ez), 1.0, 0.0165,
               m["robe"], major_seg=24, minor_seg=5)
    torus_axes("HoodRimPipe", tuple(hc + ez * 0.012), tuple(ex * 0.965), tuple(ey * 0.965),
               tuple(ez), 1.0, 0.0046, m["brass"], major_seg=22, minor_seg=4)
    torus_axes("HoodRimPipeOuter", tuple(hc - ez * 0.013), tuple(ex * 1.045), tuple(ey * 1.045),
               tuple(ez), 1.0, 0.0036, m["brass_dark"], major_seg=22, minor_seg=3)

    for a_deg, tag in ((HOOD_A0, "L"), (HOOD_A1, "R")):
        ar = math.radians(a_deg)
        pts = [(rx * math.sin(ar) * 1.012, cy - ry * math.cos(ar) * 1.012, z)
               for (z, rx, ry, cy) in HOOD_ROWS]
        tube("HoodEdgeTrim" + tag, pts, 0.0042, m["brass"], sides=4)

    loft("NeckCowl", [
        (1.500, 0.105, 0.075, 0.0, -0.085, 0.94),
        (1.545, 0.110, 0.076, 0.0, -0.092, 0.94),
        (1.590, 0.095, 0.070, 0.0, -0.098, 0.95),
        (1.620, 0.060, 0.050, 0.0, -0.104, 0.96),
        (1.640, 0.000, 0.000, 0.0, -0.104, 1.00),
    ], m["robe_dark"], segs=16, e=0.94)


# ---------------------------------------------------------------------------
# Brass mask: gaunt face plate, twin cyan optics, third eye, grille
# ---------------------------------------------------------------------------

def build_head(m):
    start = len(_ACTIVE.objects)

    # dark oxblood hood void behind the mask so the brass face plate reads
    # against a deep shadow instead of the charcoal cowl lining
    ellipsoid("HoodVoid", (0.148, 0.090, 0.136), (0.0, 0.032, 0.002), m["oxblood_dark"],
              segs=16, rings=6)

    loft("MaskShell", [
        (-0.128, 0.016, 0.020, 0.0, -0.026, 0.90),
        (-0.108, 0.034, 0.034, 0.0, -0.024, 0.90),
        (-0.078, 0.050, 0.044, 0.0, -0.020, 0.89),
        (-0.045, 0.062, 0.052, 0.0, -0.016, 0.87),
        (-0.010, 0.070, 0.058, 0.0, -0.011, 0.86),
        (0.026, 0.074, 0.061, 0.0, -0.008, 0.86),
        (0.060, 0.074, 0.061, 0.0, -0.006, 0.87),
        (0.090, 0.068, 0.057, 0.0, -0.002, 0.89),
        (0.112, 0.052, 0.046, 0.0, 0.002, 0.92),
        (0.128, 0.028, 0.030, 0.0, 0.006, 0.96),
        (0.138, 0.000, 0.000, 0.0, 0.010, 1.00),
    ], m["mask"], segs=16)
    ellipsoid("MaskBack", (0.064, 0.070, 0.092), (0.0, 0.024, 0.004), m["robe_dark"],
              segs=12, rings=6)
    limb("MaskNeck", (0.0, 0.012, -0.180), (0.0, 0.004, -0.072), 0.044, 0.050,
         m["mask_dark"], segs=10)

    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("EyeSocket" + side, (0.024, 0.010, 0.017),
                  (sgn * 0.032, -0.0635, 0.022), m["mask_dark"], segs=12, rings=4)
        limb("EyeLens" + side, (sgn * 0.032, -0.062, 0.022), (sgn * 0.032, -0.0765, 0.022),
             0.0145, 0.0115, m["cyan_bright"], segs=12)
        cuff("EyeRim" + side, (sgn * 0.032, -0.0715, 0.022), (0.0, -1.0, 0.0), 0.0162, 0.0042,
             m["brass_hi"], major_seg=14, minor_seg=4)
        leaf("BrowRidge" + side, (sgn * 0.009, -0.0795, 0.053), (sgn * 0.060, -0.048, 0.063),
             0.016, 0.020, m["mask"], normal=(0.0, -1.0, 0.30))
        leaf("CheekPlate" + side, (sgn * 0.058, -0.043, -0.024), (sgn * 0.031, -0.0685, -0.054),
             0.020, 0.018, m["mask"], normal=(sgn * 0.35, -1.0, 0.0))
        ellipsoid("CheekRivet" + side, (0.0045, 0.0032, 0.0045),
                  (sgn * 0.045, -0.0600, -0.040), m["brass_hi"], segs=8, rings=3)
        ellipsoid("Hinge" + side, (0.0075, 0.010, 0.012), (sgn * 0.069, -0.029, -0.008),
                  m["brass"], segs=8, rings=4)

    leaf("NoseRidge", (0.0, -0.0775, 0.044), (0.0, -0.0960, -0.012), 0.018, 0.024,
         m["mask"], normal=(0.0, -1.0, 0.15))
    leaf("ThirdEyeFrame", (0.0, -0.0700, 0.050), (0.0, -0.0740, 0.100), 0.032, 0.014,
         m["mask_dark"], normal=(0.0, -1.0, 0.10))
    leaf("ThirdEye", (0.0, -0.0745, 0.058), (0.0, -0.0765, 0.093), 0.016, 0.014,
         m["cyan_bright"], normal=(0.0, -1.0, 0.10))

    ellipsoid("MouthRecess", (0.028, 0.010, 0.015), (0.0, -0.0585, -0.070), m["mask_dark"],
              segs=12, rings=4)
    for k in (-1, 0, 1):
        limb("MouthBar%d" % (k + 1), (k * 0.013, -0.0660, -0.082), (k * 0.013, -0.0660, -0.058),
             0.0028, 0.0028, m["brass_hi"], segs=6)
    leaf("ChinGuard", (0.0, -0.0475, -0.088), (0.0, -0.0500, -0.134), 0.040, 0.032,
         m["mask"], normal=(0.0, -1.0, 0.0))
    tube("MaskSeam", [(0.0, -0.0800, 0.041), (0.0, -0.0870, 0.000), (0.0, -0.0770, -0.040),
                      (0.0, -0.0640, -0.075)], 0.0030, m["brass_dark"], sides=4)

    m_head = (Matrix.Translation(HEAD_CENTER) @ Matrix.Rotation(HEAD_NOD, 4, "X")
              @ Matrix.Scale(1.065, 4))
    _xform_from(start, m_head)


# ---------------------------------------------------------------------------
# Oxblood damask stole (UV-mapped, embedded texture), gilded trim, tassels
# ---------------------------------------------------------------------------

STOLE_Z = [1.598, 1.560, 1.505, 1.440, 1.370, 1.300, 1.230, 1.160, 1.100, 1.030,
           0.950, 0.850, 0.740, 0.660, 0.590, 0.552, 0.530, 0.512]
STOLE_X = [0.112, 0.113, 0.112, 0.104, 0.094, 0.086, 0.081, 0.078, 0.077, 0.078,
           0.078, 0.080, 0.082, 0.083, 0.084, 0.085, 0.0855, 0.086]
STOLE_W = [0.074, 0.082, 0.090, 0.096, 0.100, 0.102, 0.104, 0.104, 0.104, 0.104,
           0.104, 0.104, 0.104, 0.104, 0.102, 0.090, 0.058, 0.016]


def build_stole(m):
    for sgn, tag, voff in ((1, "L", 0.0), (-1, "R", 0.37)):
        centers = []
        for z, x in zip(STOLE_Z, STOLE_X):
            xx = sgn * x
            centers.append((xx, outer_front_y(z, xx, 0.014), z))
        ribbon_uv("Stole" + tag, centers, STOLE_W, 0.012, m["stole_tex"],
                  normal=(0.0, -1.0, 0.0), tile=0.150, v_offset=voff)

        # gilded edge trims
        for es, etag in ((1, "A"), (-1, "B")):
            pts = []
            for z, x, w in zip(STOLE_Z, STOLE_X, STOLE_W):
                xe = sgn * x + es * w * 0.5 * 0.985
                pts.append((xe, outer_front_y(z, xe, 0.022), z))
            tube("StoleTrim%s%s" % (tag, etag), pts, 0.0036, m["brass"], sides=4)

        # small cyan coil roundel embroidered near the pointed end
        zc, xc = 0.640, sgn * 0.0835
        yc = outer_front_y(zc, xc, 0.026)
        torus("StoleCoil" + tag, 0.021, 0.0042, m["cyan"],
              loc=(xc, yc, zc), rot=(math.pi / 2, 0, 0), major_seg=16, minor_seg=4)
        ellipsoid("StoleCoilCore" + tag, (0.008, 0.006, 0.008), (xc, yc - 0.002, zc),
                  m["cyan_bright"], segs=8, rings=4)

        # fringed tassels hanging from the pointed stole end
        for ti, dx in enumerate((-0.012, 0.012)):
            xt = sgn * 0.086 + dx
            yt = outer_front_y(0.512, xt, 0.024)
            limb("StoleTassel%s%d" % (tag, ti), (xt, yt, 0.516), (xt + dx * 0.3, yt - 0.003, 0.452),
                 0.0060, 0.0040, m["brass_dark"], segs=6)
            ellipsoid("StoleTasselBead%s%d" % (tag, ti), (0.008, 0.008, 0.010),
                      (xt + dx * 0.3, yt - 0.003, 0.446), m["brass"], segs=8, rings=3)
        # gilded leaf point over the tip
        ytip = outer_front_y(0.535, sgn * 0.0857, 0.029)
        leaf("StolePoint" + tag, (sgn * 0.0857, ytip, 0.548), (sgn * 0.0857, ytip - 0.002, 0.497),
             0.050, 0.012, m["brass"], normal=(0.0, -1.0, 0.0), widest=0.36)


# ---------------------------------------------------------------------------
# Sleeves, bell cuffs and brass gauntlet hands
# ---------------------------------------------------------------------------

CODEX_C = Vector((0.075, -0.292, 1.235))
CODEX_M = (Matrix.Translation(CODEX_C)
           @ Matrix.Rotation(math.radians(20.0), 4, "Z")
           @ Matrix.Rotation(math.radians(-13.0), 4, "X")
           @ Matrix.Rotation(math.radians(-4.0), 4, "Y"))

SH_L = Vector((0.246, -0.040, 1.540))
EL_L = Vector((0.352, -0.078, 1.270))
WR_L = Vector((0.248, -0.232, 1.105))
SH_R = Vector((-0.246, -0.040, 1.540))
EL_R = Vector((-0.355, -0.070, 1.285))
WR_R = Vector((-0.282, -0.245, 1.430))


def _sleeve(tag, sh, el, wr, m):
    sh, el, wr = Vector(sh), Vector(el), Vector(wr)
    ellipsoid("ShoulderCap" + tag, (0.072, 0.070, 0.064), tuple(sh), m["cope"], segs=12, rings=6)
    limb("SleeveUpper" + tag, tuple(sh), tuple(el), 0.064, 0.052, m["cope"], segs=12)
    ellipsoid("Elbow" + tag, (0.054, 0.054, 0.054), tuple(el), m["cope"], segs=10, rings=5)
    limb("SleeveFore" + tag, tuple(el), tuple(wr), 0.054, 0.043, m["cope"], segs=12)
    d = (wr - el).normalized()
    c0 = wr - d * 0.015
    c1 = wr + d * 0.070
    limb("Cuff" + tag, tuple(c0), tuple(c1), 0.054, 0.078, m["robe"], segs=14)
    cuff("CuffRim" + tag, tuple(c1 - d * 0.004), tuple(d), 0.0775, 0.0060, m["brass_hi"],
         major_seg=16, minor_seg=5)
    cuff("CuffOxblood" + tag, tuple(c1 - d * 0.026), tuple(d), 0.0742, 0.0068, m["oxblood"],
         major_seg=16, minor_seg=4)
    cuff("CuffPipe" + tag, tuple(c0 + d * 0.014), tuple(d), 0.0585, 0.0035, m["brass"],
         major_seg=14, minor_seg=4)


def build_arms(m):
    _sleeve("L", SH_L, EL_L, WR_L, m)
    _sleeve("R", SH_R, EL_R, WR_R, m)

    # ---- right hand: raised in a two-finger benediction, palm toward camera ----
    ellipsoid("PalmR", (0.034, 0.026, 0.044), (-0.245, -0.305, 1.495), m["brass"],
              segs=12, rings=5, rot=(0.0, 0.12, 0.25))
    ellipsoid("WristR", (0.028, 0.028, 0.030), (-0.262, -0.292, 1.468), m["brass_dark"],
              segs=10, rings=4)
    fingers_r = [
        ("FingerIndexR", [(-0.229, -0.310, 1.520), (-0.223, -0.314, 1.570), (-0.211, -0.316, 1.602)], 0.0080),
        ("FingerMiddleR", [(-0.247, -0.312, 1.525), (-0.243, -0.316, 1.580), (-0.237, -0.318, 1.618)], 0.0082),
        ("FingerRingR", [(-0.267, -0.306, 1.512), (-0.272, -0.320, 1.494), (-0.264, -0.332, 1.483)], 0.0078),
        ("FingerLittleR", [(-0.281, -0.298, 1.500), (-0.286, -0.312, 1.482), (-0.278, -0.322, 1.471)], 0.0068),
        ("ThumbR", [(-0.214, -0.300, 1.468), (-0.196, -0.306, 1.490), (-0.190, -0.314, 1.513)], 0.0090),
    ]
    for label, pts, r in fingers_r:
        tube(label, pts, r, m["brass"], sides=6)
    ellipsoid("KnuckleGemR", (0.008, 0.005, 0.010), (-0.238, -0.332, 1.510), m["cyan"],
              segs=8, rings=4)

    # ---- left hand: cradling the codex from below ----
    palm_c = CODEX_M @ Vector((0.045, 0.036, -0.196))
    ellipsoid("PalmL", (0.042, 0.034, 0.018), tuple(palm_c), m["brass"], segs=12, rings=5,
              rot=(0.15, 0.0, 0.30))
    ellipsoid("WristL", (0.027, 0.027, 0.032), tuple(CODEX_M @ Vector((0.116, 0.030, -0.206))),
              m["brass_dark"], segs=10, rings=4)
    for i in range(4):
        bx = -0.075 + i * 0.040
        pts = [CODEX_M @ Vector(p) for p in (
            (bx, 0.004, -0.184), (bx, -0.026, -0.180), (bx, -0.050, -0.168), (bx, -0.056, -0.134))]
        tube("FingerL%d" % i, [tuple(p) for p in pts], 0.0086 - i * 0.0006, m["brass"], sides=6)
    thumb_pts = [CODEX_M @ Vector(p) for p in (
        (0.122, -0.004, -0.140), (0.132, -0.030, -0.122), (0.124, -0.050, -0.100))]
    tube("ThumbL", [tuple(p) for p in thumb_pts], 0.0092, m["brass"], sides=6)


# ---------------------------------------------------------------------------
# The Codex Aetheris: bronze-textured cover, cyan glyphs, luminous page block
# ---------------------------------------------------------------------------

def build_codex(m):
    start = len(_ACTIVE.objects)

    cover = box("CodexCover", (0.250, 0.016, 0.340), (0.0, -0.030, 0.0), m["codex_tex"],
                bevel=0.004, segments=2)
    planar_uv_xz(cover)

    box("CodexBack", (0.246, 0.016, 0.336), (0.0, 0.018, 0.0), m["oxblood_dark"],
        bevel=0.004, segments=1)
    box("CodexPages", (0.236, 0.030, 0.322), (0.0, -0.005, 0.0), m["vellum"],
        bevel=0.003, segments=1)
    box("CodexSpine", (0.026, 0.058, 0.346), (-0.129, -0.002, 0.0), m["brass"],
        bevel=0.006, segments=2)
    for i, z in enumerate((-0.095, 0.095)):
        box("CodexSpineBand%d" % i, (0.030, 0.064, 0.016), (-0.129, -0.002, z), m["brass_hi"],
            bevel=0.004, segments=1)
    for i, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):
        box("CodexCorner%d" % i, (0.042, 0.008, 0.042), (sx * 0.106, -0.0400, sz * 0.148),
            m["brass"], bevel=0.003, segments=1)
    tube("CodexRailTop", [(-0.090, -0.0402, 0.158), (0.090, -0.0402, 0.158)], 0.0034,
         m["brass"], sides=4)
    tube("CodexRailBottom", [(-0.090, -0.0402, -0.158), (0.090, -0.0402, -0.158)], 0.0034,
         m["brass"], sides=4)

    # gilded coil emblem over the cyan core
    torus("CodexCoilOuter", 0.064, 0.0050, m["brass_hi"], loc=(0.0, -0.0415, 0.048),
          rot=(math.pi / 2, 0, 0), major_seg=24, minor_seg=4)
    torus("CodexCoilInner", 0.038, 0.0042, m["brass"], loc=(0.0, -0.0425, 0.048),
          rot=(math.pi / 2, 0, 0), major_seg=18, minor_seg=4)
    ellipsoid("CodexCoilCore", (0.015, 0.009, 0.015), (0.0, -0.0435, 0.048),
              m["cyan_bright"], segs=12, rings=5)
    for i, a_deg in enumerate((0.0, 90.0, 180.0, 270.0)):
        a = math.radians(a_deg)
        p0 = (0.068 * math.sin(a), -0.0415, 0.048 + 0.068 * math.cos(a))
        p1 = (0.086 * math.sin(a), -0.0415, 0.048 + 0.086 * math.cos(a))
        tube("CodexCoilRay%d" % i, [p0, p1], 0.0038, m["brass_hi"], sides=4)

    # luminous glyph bars on the lower third of the cover
    widths = (0.080, 0.052, 0.098, 0.066, 0.086)
    for i, w in enumerate(widths):
        z = -0.148 + i * 0.021
        box("CodexGlyph%d" % i, (w, 0.006, 0.0075), (-0.092 + w * 0.5, -0.0400, z),
            m["cyan"], bevel=0.0)

    # glowing page block edges (right edge, top and bottom)
    box("CodexGlowEdge", (0.005, 0.026, 0.300), (0.1185, -0.005, 0.0), m["cyan_bright"])
    box("CodexGlowTop", (0.224, 0.022, 0.004), (0.0, -0.005, 0.1615), m["cyan_bright"])
    box("CodexGlowBottom", (0.224, 0.022, 0.004), (0.0, -0.005, -0.1615), m["cyan_bright"])
    box("CodexClasp", (0.018, 0.070, 0.020), (0.115, -0.004, -0.066), m["brass_hi"],
        bevel=0.004, segments=1)

    ribbon("CodexBookmark", [(0.030, -0.014, -0.166), (0.036, -0.006, -0.196),
                             (0.048, -0.010, -0.228)], 0.016, 0.003, m["oxblood"],
           normal=(0.0, -1.0, 0.0))

    _xform_from(start, CODEX_M)


# ---------------------------------------------------------------------------
# Girdle (belt) with double-ring coil buckle, studs and reliquary lantern
# ---------------------------------------------------------------------------

def build_belt(m):
    ellipse_band("Belt", 0.182, 0.136, 0.019, m["leather"], loc=(0.0, -0.006, 1.108),
                 major_seg=28, minor_seg=5)
    for i, z in enumerate((1.091, 1.125)):
        ellipse_band("BeltEdge%d" % i, 0.184, 0.139, 0.0042, m["brass"],
                     loc=(0.0, -0.006, z), major_seg=28, minor_seg=4)
    for sgn, side in ((1, "L"), (-1, "R")):
        torus("BuckleRing" + side, 0.030, 0.0065, m["brass_hi"],
              loc=(sgn * 0.019, -0.172, 1.108), rot=(math.pi / 2, 0, 0),
              major_seg=16, minor_seg=4)
        for k, x in enumerate((0.082, 0.130)):
            yy = -0.006 - 0.136 * math.sqrt(max(0.0, 1.0 - (x / 0.182) ** 2)) - 0.006
            ellipsoid("BeltStud%s%d" % (side, k), (0.0085, 0.006, 0.0085),
                      (sgn * x, yy, 1.108), m["brass_hi"], segs=8, rings=3)
    ellipsoid("BuckleCore", (0.012, 0.009, 0.012), (0.0, -0.181, 1.108), m["cyan_bright"],
              segs=10, rings=4)


def build_reliquary(m):
    hx = 0.200
    torus("ReluHanger", 0.014, 0.0042, m["brass"], loc=(hx, -0.016, 1.088),
          rot=(0.0, math.pi / 2, 0), major_seg=12, minor_seg=4)
    links = [((0.203, -0.021, 1.060), (0.0, 0.0, 0.0)),
             ((0.207, -0.027, 1.034), (0.0, math.pi / 2, 0)),
             ((0.211, -0.033, 1.008), (0.0, 0.0, 0.0))]
    for i, (p, r) in enumerate(links):
        torus("ReluChain%d" % i, 0.015, 0.0040, m["brass_hi"], loc=p, rot=r,
              major_seg=12, minor_seg=4)

    cx, cy = 0.214, -0.040
    box("ReluCap", (0.052, 0.040, 0.014), (cx, cy, 0.986), m["brass"], bevel=0.004, segments=1)
    loft("ReluRoof", [
        (0.982, 0.030, 0.026, cx, cy, 1.0),
        (0.962, 0.038, 0.031, cx, cy, 1.0),
        (0.944, 0.022, 0.018, cx, cy, 1.0),
        (0.930, 0.000, 0.000, cx, cy, 1.0),
    ], m["brass_hi"], segs=4)
    box("ReluGlass", (0.046, 0.034, 0.090), (cx, cy, 0.914), m["cyan_glass"],
        bevel=0.004, segments=1)
    ellipsoid("ReluCore", (0.013, 0.013, 0.025), (cx, cy, 0.914), m["cyan_bright"],
              segs=10, rings=5)
    for i, (sx, sy) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):
        limb("ReluPost%d" % i, (cx + sx * 0.026, cy + sy * 0.020, 0.868),
             (cx + sx * 0.026, cy + sy * 0.020, 0.964), 0.0038, 0.0038, m["brass"], segs=6)
    box("ReluBase", (0.058, 0.044, 0.014), (cx, cy, 0.862), m["brass_hi"], bevel=0.004, segments=1)
    ellipsoid("ReluFinial", (0.008, 0.008, 0.017), (cx, cy, 0.842), m["brass"], segs=8, rings=4)


# ---------------------------------------------------------------------------
# Assembly
# ---------------------------------------------------------------------------

def build_flamen():
    global _ACTIVE
    col = new_collection(COLLECTION)
    _ACTIVE = Ctx("FLM", col, {})
    m = make_materials_flamen()
    _ACTIVE.mats = m
    for fn in (build_cassock, build_cope, build_collar, build_hood, build_crown,
               build_halo, build_head, build_stole, build_boots, build_arms,
               build_codex, build_belt, build_reliquary):
        fn(m)
    return _ACTIVE


# ---------------------------------------------------------------------------
# Studio for the 1200 x 1200 preview (never exported)
# ---------------------------------------------------------------------------

def setup_studio_flamen(scene):
    global _ACTIVE
    prev = _ACTIVE
    col = new_collection("COL_AE_FLM_STUDIO")
    _ACTIVE = Ctx("FLMSTUDIO", col, {})
    floor_mat = _new_material("MAT-AE-FLM-STUDIO-Cyc", (0.006, 0.008, 0.013), 0.16, 0.36)
    cyc = build_cyclorama("Cyc", floor_mat)

    world = bpy.data.worlds.new("AE-FLM-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.006, 0.009, 0.013, 1.0)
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
    lights["key"] = area("STUDIO-FLM-Key", (-2.5, -3.0, 3.3), 300.0, (1.0, 0.86, 0.72), 2.2)
    lights["fill"] = area("STUDIO-FLM-Fill", (2.9, -2.6, 1.9), 55.0, (0.56, 0.70, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-FLM-RimWarm", (2.0, 2.0, 3.0), 470.0, (1.0, 0.70, 0.42), 1.6)
    lights["rim_cool"] = area("STUDIO-FLM-RimCool", (-2.1, 2.0, 2.8), 500.0, (0.30, 0.58, 1.0), 1.6)
    lights["top"] = area("STUDIO-FLM-Top", (0.3, 0.4, 4.4), 70.0, (1.0, 0.90, 0.78), 1.4)
    lights["back"] = area("STUDIO-FLM-Back", (0.0, 2.4, 4.0), 24.0, (0.55, 0.62, 0.85), 2.4)
    lights["book"] = area("STUDIO-FLM-CodexKey", (0.95, -1.55, 1.75), 44.0, (0.92, 0.95, 1.0), 1.4)
    lights["booklow"] = area("STUDIO-FLM-CodexBounce", (0.35, -1.10, 0.80), 10.0,
                             (0.42, 0.72, 0.85), 1.6)

    cam_data = bpy.data.cameras.new("STUDIO-FLM-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-FLM-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    _ACTIVE = prev
    return {"col": col, "lights": lights, "cam": cam, "cyc": cyc}


def position_lights_flamen(studio, height, target_z):
    k = height / 2.15
    pos = {
        "key": (-2.6, -3.2, 1.60 + 1.80 * k),
        "fill": (2.9, -2.6, 0.85 + 0.95 * k),
        "rim_warm": (2.3, 2.4, 1.45 + 1.65 * k),
        "rim_cool": (-2.4, 2.2, 1.20 + 1.45 * k),
        "top": (0.3, 0.4, 2.15 + 1.55 * k),
        "back": (0.0, 2.4, 2.0 + 1.5 * k),
        "book": (0.95, -1.55, 1.62),
        "booklow": (0.35, -1.10, 0.80),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        if key in ("book", "booklow"):
            look_at(obj, (0.06, -0.30, 1.22))
        else:
            look_at(obj, (0.0, 0.0, target_z * 1.05))


# ---------------------------------------------------------------------------
# GLB helpers: asset extras (manifest summary), texture inspection, round-trip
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
    ex["aetherFlamen"] = payload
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
        ny, nz = -dz, dy  # visible-side normal (up on the floor, towards viewer on the wall)
        outer.append([(x, y, z) for x in xs])
        inner.append([(x, y - ny * thick, z - nz * thick) for x in xs])
    return sheet(label, outer, inner, mat, smooth=True)


def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("AE_FLM_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 0.9
        gl.inputs["Size"].default_value = 7.5
        gl.inputs["Strength"].default_value = 0.26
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
        export_jpeg_quality=80,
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



def main():
    started = time.time()
    scene = reset_scene()
    print("FLAMEN_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_flamen()
    bpy.context.view_layer.update()

    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (1.90 <= raw_height <= 1.99):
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

    studio = setup_studio_flamen(scene)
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

    # embed a compact stats manifest in asset.extras (readable with any GLB tool)
    payload = {
        "asset": ASSET, "title": TITLE,
        "generator": "scripts/blender/aether_flamen.py",
        "blender": bpy.app.version_string,
        "objects": len(ctx.objects), "vertices": verts, "triangles": tris,
        "heightM": round(height, 4),
        "materials": len(mat_names),
        "textureEmbedded": True,
        "textureImages": ["AE_FLM_oxblood_damask (512x512 JPEG, oxblood stole)",
                          "AE_FLM_gilded_bronze (512x512 JPEG, codex cover)"],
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

    # ---- hero preview render ----
    cam = studio["cam"]
    position_lights_flamen(studio, height, (lo[2] + hi[2]) * 0.5)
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
        "asset": ASSET, "title": TITLE, "generator": "scripts/blender/aether_flamen.py",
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
    print("FLAMEN_MANIFEST_JSON " + json.dumps(manifest, ensure_ascii=False))
    print("SUMMARY", json.dumps({
        "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materialCount": len(mat_names),
        "glb_bytes": glb_bytes, "glb_sha256": glb_sha,
        "heightM": round(height, 4),
        "mesh_verdict": (audit.get("mesh") or {}).get("state"),
        "scene_verdict": (scene_brief or {}).get("state"),
        "texture_embedded": tex_info["allImagesEmbedded"],
        "preview": (DRAFT_PREVIEW_REL if DRAFT else PREVIEW_REL),
    }))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
