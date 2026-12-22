#!/usr/bin/env python3
"""Libitinarius — Undertaker of the Marble: a Blender-built hero character GLB.

From the portrait plate src/assets/images/office_libitinarius_undertaker_of_the_marble.jpg:
a tall (~1.98 m) hooded undertaker in a heavy charcoal/black pleated cassock with an
oxblood under-hem and a wide shoulder mantle trimmed in gilded braid; a deep cowl with
an oxblood lining framing a serene, closed-eyed brass face mask (with a gilded tear);
a long oxblood damask stole (embedded 512 px texture crop of public/textures/oxblood_damask.jpg)
with raised gold embroidery and three tassels at each pointed end; a chain of office with
a soul-weight pendant; a leather cincture with brass buckle and an ampulla of holy oil;
a brass balance scale with two hanging pans held in the right hand; and a pierced brass
incense censer with a glowing ember core and two thin smoke curls in the left hand.

Rebuild (headless, DSH Blender tools):
    blender_run(action='submit', kind='headless',
                script_file='scripts/blender/libitinarius_undertaker.py',
                preload='workflow.audit', workdir='<repo>',
                outdir='artifacts/libitinarius-undertaker-run')
Env: LIB_DRAFT=1  -> 800 px / 24-sample preview into artifacts/ (no deliverable overwrite)
     LIB_CAM='x,y,z' -> alternate preview camera direction for review only
Everything is deterministic: fixed constants only, no random seeds or clock.
The preview is a studio shot; the GLB contains only the character objects.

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
ASSET = "libitinarius_undertaker"
TITLE = "Libitinarius, Undertaker of the Marble"
COLLECTION = "COL_LIB_UNDERTAKER"
PLATE_REL = "src/assets/images/office_libitinarius_undertaker_of_the_marble.jpg"
TEXTURE_REL = "scripts/blender/textures/char_libitinarius_damask.jpg"

DRAFT = os.environ.get("LIB_DRAFT") == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

GLB_REL = "public/models/libitinarius_undertaker.glb"
PREVIEW_REL = "docs/visuals/character_libitinarius_preview.png"
DRAFT_PREVIEW_REL = "artifacts/libitinarius-draft/draft_preview.png"

# three-quarter view from the character's right / front (-X, -Y, above) so the
# balance scale, the mask and the stole all read in the hero shot
CAMERA_DIRECTION = (-0.30, -1.0, 0.205)
_env_cam = os.environ.get("LIB_CAM")
if _env_cam:
    CAMERA_DIRECTION = tuple(float(v) for v in _env_cam.split(","))
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.045
NORM_HEIGHT = 1.98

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
# Libitinarius — constants and cloth helpers
# ---------------------------------------------------------------------------
# Authored in metres, Blender Z-up, facing -Y, +X = the character's left.
# Ground is z = 0.  Raw build height = 1.980 m (hood crown apex).

CASSOCK_RINGS = [
    (0.030, 0.320, 0.268, 0.0, 0.030, 0.92, 0.060),
    (0.090, 0.312, 0.262, 0.0, 0.030, 0.92, 0.060),
    (0.300, 0.280, 0.236, 0.0, 0.026, 0.92, 0.055),
    (0.560, 0.246, 0.205, 0.0, 0.020, 0.92, 0.048),
    (0.820, 0.214, 0.174, 0.0, 0.014, 0.92, 0.040),
    (1.040, 0.190, 0.150, 0.0, 0.010, 0.93, 0.030),
    (1.180, 0.196, 0.153, 0.0, 0.006, 0.93, 0.022),
    (1.320, 0.220, 0.166, 0.0, 0.002, 0.93, 0.015),
    (1.460, 0.246, 0.172, 0.0, 0.000, 0.94, 0.010),
    (1.560, 0.262, 0.176, 0.0, 0.000, 0.95, 0.008),
    (1.630, 0.244, 0.170, 0.0, 0.000, 0.95, 0.006),
    (1.680, 0.150, 0.120, 0.0, -0.010, 0.95, 0.000),
    (1.720, 0.095, 0.085, 0.0, -0.020, 0.96, 0.000),
    (1.760, 0.000, 0.000, 0.0, -0.030, 1.00, 0.000),
]

# wide shoulder mantle (open at the front, 24 deg either side of -Y)
MANTLE_ROWS = [
    (1.330, 0.318, 0.236, 0.000),
    (1.390, 0.312, 0.228, 0.000),
    (1.460, 0.300, 0.214, 0.000),
    (1.530, 0.286, 0.198, 0.000),
    (1.590, 0.266, 0.184, -0.008),
    (1.640, 0.228, 0.166, -0.020),
    (1.685, 0.168, 0.136, -0.036),
    (1.715, 0.118, 0.104, -0.050),
]
MANTLE_A0, MANTLE_A1 = 24.0, 336.0

HOOD_ROWS = [
    (1.600, 0.196, 0.186, -0.036),
    (1.660, 0.204, 0.196, -0.050),
    (1.720, 0.205, 0.200, -0.062),
    (1.780, 0.198, 0.198, -0.075),
    (1.840, 0.184, 0.190, -0.085),
    (1.895, 0.160, 0.172, -0.090),
    (1.925, 0.130, 0.148, -0.090),
]
HOOD_A0, HOOD_A1 = 42.0, 318.0

HEAD_CENTER = Vector((0.0, -0.112, 1.800))
HEAD_NOD = math.radians(7.0)

STOLE_Z = [1.600, 1.548, 1.495, 1.440, 1.375, 1.305, 1.235, 1.160, 1.085, 1.000,
           0.915, 0.835, 0.755, 0.685, 0.625, 0.575, 0.540, 0.516]
STOLE_X = [0.104, 0.102, 0.099, 0.095, 0.091, 0.088, 0.087, 0.087, 0.088, 0.089,
           0.090, 0.091, 0.092, 0.0925, 0.093, 0.093, 0.093, 0.093]
STOLE_W = [0.066, 0.076, 0.084, 0.090, 0.094, 0.097, 0.100, 0.102, 0.104, 0.104,
           0.104, 0.104, 0.104, 0.104, 0.104, 0.102, 0.092, 0.050]

PLACKET_Z = [1.030, 0.945, 0.850, 0.745, 0.630, 0.500, 0.360, 0.230, 0.120]
PLACKET_W = [0.070, 0.074, 0.079, 0.084, 0.089, 0.095, 0.102, 0.110, 0.116]

SH_L = Vector((0.236, -0.026, 1.572))
EL_L = Vector((0.330, -0.090, 1.330))
WR_L = Vector((0.316, -0.228, 1.110))
SH_R = Vector((-0.236, -0.026, 1.572))
EL_R = Vector((-0.397, -0.112, 1.368))
WR_R = Vector((-0.379, -0.305, 1.462))

APEX_L = Vector((0.322, -0.256, 1.040))
CENSER_C = Vector((0.336, -0.290, 0.665))

BEAM_L = Vector((-0.494, -0.360, 1.504))   # lower end (character's right / viewer's left)
BEAM_R = Vector((-0.106, -0.360, 1.542))   # higher end
BEAM_C = (BEAM_L + BEAM_R) * 0.5


def _interp_rows(rows, z):
    if z <= rows[0][0]:
        return rows[0][1:]
    if z >= rows[-1][0]:
        return rows[-1][1:]
    for i in range(len(rows) - 1):
        a, b = rows[i], rows[i + 1]
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return tuple(a[k] + (b[k] - a[k]) * f for k in range(1, len(a)))
    return rows[-1][1:]


def _ring_at(z):
    """Interpolated (rx, ry, cx, cy, e) of the pleated cassock loft."""
    return _interp_rows(CASSOCK_RINGS, z)[0:5]


def _amp_at(z):
    rings = CASSOCK_RINGS
    if z <= rings[0][0]:
        return rings[0][6]
    if z >= rings[-1][0]:
        return rings[-1][6]
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return a[6] + (b[6] - a[6]) * f
    return 0.0


def front_y(z, x=0.0, pad=0.0):
    """Front (-Y) envelope of the cassock superellipse at (x, z)."""
    rx, ry, cx, cy, e = _ring_at(z)
    u = min(0.995, abs((x - cx) / rx))
    cc = u ** (1.0 / e)
    s = max(0.0, 1.0 - cc * cc) ** (0.5 * e)
    return cy - ry * s - pad


def _mantle_at(z):
    return _interp_rows(MANTLE_ROWS, z)[0:3]


def m_pt(a_deg, z, out=1.0):
    rx, ry, cy = _mantle_at(z)
    ar = math.radians(a_deg)
    return (rx * math.sin(ar) * out, cy - ry * math.cos(ar) * out, z)


def outer_front_y(z, x=0.0, pad=0.0):
    """Frontmost cloth y at (x, z): cassock or the overlying shoulder mantle."""
    y = front_y(z, x)
    if MANTLE_ROWS[0][0] <= z <= MANTLE_ROWS[-1][0]:
        rx, ry, cy = _mantle_at(z)
        if abs(x) < rx * 0.999:
            a = math.asin(abs(x) / rx)
            if math.degrees(a) >= MANTLE_A0 + 1.0:
                y = min(y, cy - ry * math.cos(a))
    return y - pad


def _hood_at(z):
    return _interp_rows(HOOD_ROWS, z)[0:3]


def hood_pt(a_deg, z, out=1.0):
    rx, ry, cy = _hood_at(z)
    ar = math.radians(a_deg)
    return (rx * math.sin(ar) * out, cy - ry * math.cos(ar) * out, z)


def ofy(z, x, pad=0.026):
    return outer_front_y(z, x, pad)


def ring_tube(label, pts, radius, mat, *, sides=4, overlap=2):
    """Closed braid ring built as two overlapping capped tubes (no coincident caps)."""
    n = len(pts)
    half = n // 2
    tube(label + "A", [pts[i % n] for i in range(0, half + 1 + overlap)], radius, mat, sides=sides)
    tube(label + "B", [pts[i % n] for i in range(half - overlap, n + 1)], radius, mat, sides=sides)


# ---------------------------------------------------------------------------
# Materials + the single embedded damask crop
# ---------------------------------------------------------------------------


def make_lib_texture(source_rel, box, size, out_name, out_rel):
    """Crop the oxblood damask (central eagle medallion) to 512 px and save it under scripts/."""
    import numpy as np
    src = ROOT / source_rel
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
    out_path = ROOT / out_rel
    out_path.parent.mkdir(parents=True, exist_ok=True)
    gen.file_format = "JPEG"
    gen.filepath_raw = str(out_path)
    try:
        gen.save(filepath=str(out_path), quality=82)
    except TypeError:
        gen.save()
    bpy.data.images.remove(gen)
    out = bpy.data.images.load(str(out_path), check_existing=False)
    out.name = out_name
    print("TEXTURE_CROP", out_name, source_rel, box, "size", tuple(out.size),
          "bytes", out_path.stat().st_size, "path", str(out_path))
    return out


def make_materials_libitinarius():
    m = {
        "robe": _new_material("MAT-LIB-RobeCharcoal", (0.026, 0.027, 0.034), 0.0, 0.88),
        "robe_dark": _new_material("MAT-LIB-RobeBlack", (0.010, 0.011, 0.015), 0.0, 0.92),
        "mantle": _new_material("MAT-LIB-MantleCharcoal", (0.046, 0.046, 0.056), 0.0, 0.76),
        "oxblood": _new_material("MAT-LIB-OxbloodVelvet", (0.160, 0.020, 0.026), 0.0, 0.72),
        "oxblood_dark": _new_material("MAT-LIB-OxbloodDeep", (0.046, 0.006, 0.010), 0.0, 0.80),
        "brass": _new_material("MAT-LIB-BrassGold", (0.55, 0.39, 0.12), 0.90, 0.36),
        "brass_hi": _new_material("MAT-LIB-BrassBright", (0.80, 0.57, 0.22), 0.95, 0.22),
        "brass_dark": _new_material("MAT-LIB-BrassPatina", (0.16, 0.11, 0.045), 0.80, 0.55),
        "mask": _new_material("MAT-LIB-MaskBrass", (0.62, 0.46, 0.18), 0.93, 0.26),
        "mask_shadow": _new_material("MAT-LIB-MaskShadow", (0.035, 0.028, 0.020), 0.72, 0.42),
        "leather": _new_material("MAT-LIB-LeatherChar", (0.030, 0.020, 0.014), 0.0, 0.60),
        "leather_dark": _new_material("MAT-LIB-LeatherDark", (0.012, 0.009, 0.008), 0.0, 0.55),
        "ember": _new_material("MAT-LIB-EmberGlow", (0.55, 0.16, 0.02), 0.0, 0.42,
                               emission=(1.0, 0.33, 0.05), emission_strength=2.2),
        "ember_bright": _new_material("MAT-LIB-EmberBright", (0.85, 0.32, 0.05), 0.0, 0.30,
                                      emission=(1.0, 0.52, 0.12), emission_strength=4.2),
        "smoke": _new_material("MAT-LIB-IncenseSmoke", (0.30, 0.275, 0.235), 0.0, 1.0,
                               emission=(0.22, 0.20, 0.17), emission_strength=0.10),
    }
    img = make_lib_texture("public/textures/oxblood_damask.jpg", (128, 128, 768, 768), 512,
                           "LIB_oxblood_damask", TEXTURE_REL)
    m["stole_tex"] = texture_material("MAT-LIB-StoleDamask", img, 0.16, 0.70)
    return m


# ---------------------------------------------------------------------------
# Boots peeking from the cassock hem
# ---------------------------------------------------------------------------


def build_boots(m):
    for sgn, side in ((1, "L"), (-1, "R")):
        box("Sabaton" + side, (0.086, 0.160, 0.058), (sgn * 0.088, -0.250, 0.029),
            m["leather"], bevel=0.014, segments=1)
        leaf("SabatonToe" + side, (sgn * 0.088, -0.318, 0.040), (sgn * 0.090, -0.374, 0.028),
             0.090, 0.052, m["leather"], normal=(0.0, 0.0, 1.0), widest=0.40)
        box("Sole" + side, (0.092, 0.170, 0.012), (sgn * 0.088, -0.250, 0.006), m["leather_dark"])
        box("BootStrap" + side, (0.094, 0.022, 0.062), (sgn * 0.088, -0.262, 0.042),
            m["leather_dark"], bevel=0.004, segments=1)


# ---------------------------------------------------------------------------
# Pleated cassock, oxblood under-hem, placket, cincture, ampulla
# ---------------------------------------------------------------------------


def build_cassock(m):
    pleat_loft("Cassock", CASSOCK_RINGS, m["robe"], segs=32, folds=10)

    pleat_loft("UnderHem", [
        (0.012, 0.326, 0.274, 0.0, 0.030, 0.92, 0.060),
        (0.050, 0.324, 0.272, 0.0, 0.030, 0.92, 0.060),
        (0.088, 0.319, 0.268, 0.0, 0.030, 0.92, 0.060),
    ], m["oxblood"], segs=32, folds=10)

    pleat_loft("HemBand", [
        (0.086, 0.320, 0.270, 0.0, 0.030, 0.92, 0.060),
        (0.150, 0.313, 0.263, 0.0, 0.030, 0.92, 0.058),
        (0.205, 0.303, 0.254, 0.0, 0.030, 0.92, 0.057),
    ], m["robe_dark"], segs=32, folds=10)

    def braid_pt(k):
        a = 2.0 * math.pi * k / 40.0
        c, s = math.cos(a), math.sin(a)
        pm = 1.0 + 0.060 * math.cos(10.0 * a)
        x = 0.320 * pm * (1 if c >= 0 else -1) * abs(c) ** 0.92
        y = 0.030 + 0.268 * pm * (1 if s >= 0 else -1) * abs(s) ** 0.92
        return (x, y, 0.100)

    ring_tube("HemBraid", [braid_pt(k) for k in range(40)], 0.0038, m["brass"], sides=4, overlap=2)

    seam = []
    for z in (0.22, 0.48, 0.75, 1.00, 1.24, 1.45, 1.58):
        rx, ry, cx, cy, e = _ring_at(z)
        seam.append((0.0, cy + ry * (1.0 - _amp_at(z)) + 0.004, z))
    tube("BackSeam", seam, 0.0062, m["robe_dark"], sides=4)

    # front fall with gilded piping and brass buttons
    pc = [(0.0, front_y(z, 0.0, 0.012), z) for z in PLACKET_Z]
    ribbon("Placket", pc, PLACKET_W, 0.010, m["robe_dark"])
    for sgn, tag in ((-1, "R"), (1, "L")):
        pts = [(sgn * (w * 0.5 - 0.004), front_y(z, 0.0, 0.015), z)
               for z, w in zip(PLACKET_Z, PLACKET_W)]
        tube("PlacketPipe" + tag, pts, 0.0032, m["brass"], sides=4)
    for bi, z in enumerate((0.900, 0.780, 0.650, 0.500, 0.340)):
        ellipsoid("PlacketButton%d" % (bi + 1), (0.011, 0.008, 0.011),
                  (0.0, front_y(z, 0.0, 0.024), z), m["brass_hi"], segs=8, rings=4)

    # leather cincture with a heavy brass buckle
    ellipse_band("Belt", 0.197, 0.158, 0.0115, m["leather"], loc=(0.0, 0.008, 1.078),
                 major_seg=28, minor_seg=4)
    by = front_y(1.078, 0.0, 0.026)
    box("Buckle", (0.054, 0.018, 0.044), (0.0, by, 1.078), m["brass"], bevel=0.006, segments=2)
    box("BuckleInset", (0.030, 0.010, 0.022), (0.0, by - 0.008, 1.078), m["leather_dark"])
    ellipsoid("BuckleBoss", (0.009, 0.006, 0.011), (0.0, by - 0.014, 1.078), m["brass_hi"], segs=8, rings=4)

    # knotted cincture cord + two tassels on the left hip
    cord = [(0.112, outer_front_y(1.070, 0.112, 0.030), 1.070),
            (0.118, outer_front_y(1.000, 0.118, 0.030), 1.000),
            (0.124, outer_front_y(0.935, 0.124, 0.032), 0.935),
            (0.130, outer_front_y(0.875, 0.130, 0.030), 0.875)]
    tube("CinctureCord", cord, 0.0065, m["leather_dark"], sides=5)
    ellipsoid("CinctureKnot", (0.014, 0.012, 0.015), cord[-1], m["brass"], segs=8, rings=4)
    for ti, dx in enumerate((-0.010, 0.010)):
        tx = 0.130 + dx
        ty = outer_front_y(0.860, tx, 0.032)
        limb("CinctureTassel%d" % ti, (tx, ty, 0.870), (tx + dx * 0.5, ty - 0.002, 0.800),
             0.0055, 0.0036, m["brass_dark"], segs=5)
        ellipsoid("CinctureBead%d" % ti, (0.007, 0.007, 0.009),
                  (tx + dx * 0.5, ty - 0.002, 0.792), m["brass"], segs=6, rings=3)

    # ampulla of holy oil at the right hip
    ax, az = -0.176, 1.000
    ay = outer_front_y(az, ax, 0.024)
    ellipsoid("AmpullaBody", (0.023, 0.023, 0.040), (ax, ay, az), m["oxblood_dark"], segs=10, rings=5)
    limb("AmpullaNeck", (ax, ay, az + 0.034), (ax, ay, az + 0.062), 0.009, 0.006, m["brass_dark"], segs=6)
    ellipsoid("AmpullaCap", (0.010, 0.010, 0.011), (ax, ay, az + 0.068), m["brass"], segs=8, rings=3)
    cuff("AmpullaBand", (ax, ay, az + 0.024), (0.0, 0.0, 1.0), 0.0115, 0.0032, m["brass_hi"],
         major_seg=10, minor_seg=3)
    torus("AmpullaLoop", 0.010, 0.0030, m["brass"], loc=(ax, ay - 0.012, az + 0.046),
          rot=(math.pi / 2, 0, 0), major_seg=10, minor_seg=3)


# ---------------------------------------------------------------------------
# Wide shoulder mantle: charcoal arc, oxblood band, gilded braids and studs
# ---------------------------------------------------------------------------


def build_mantle(m):
    wrap_sheet("Mantle", MANTLE_ROWS, MANTLE_A0, MANTLE_A1, 25, 0.016, m["mantle"])
    band_rows = []
    for z in (1.337, 1.362, 1.389):
        rx, ry, cy = _mantle_at(z)
        band_rows.append((z, rx + 0.0025, ry + 0.0025, cy))
    wrap_sheet("MantleBand", band_rows, MANTLE_A0, MANTLE_A1, 25, 0.0065, m["oxblood"])

    angles = [MANTLE_A0 + (MANTLE_A1 - MANTLE_A0) * i / 26.0 for i in range(27)]
    tube("MantleHemBraid", [m_pt(a, 1.334, 1.010) for a in angles], 0.0042, m["brass"], sides=4)
    tube("MantleBandBraid", [m_pt(a, 1.392, 1.014) for a in angles], 0.0036, m["brass_hi"], sides=4)

    for a_deg, tag in ((MANTLE_A0, "L"), (MANTLE_A1, "R")):
        pts = [m_pt(a_deg, r[0], 1.008) for r in MANTLE_ROWS]
        tube("MantleEdgeTrim" + tag, pts, 0.0052, m["brass"], sides=4)

    # gilded studs round the mantle + shoulder clasps at the front edges
    for a_deg in (52, 80, 108, 136, 164, 196, 224, 252, 280, 308):
        c = m_pt(a_deg, 1.468, 1.024)
        ellipsoid("MantleStud%03d" % int(a_deg), (0.008, 0.008, 0.011), c, m["brass"], segs=6, rings=3)

    for sgn, a_deg, tag in ((1, MANTLE_A0, "L"), (-1, MANTLE_A1, "R")):
        c = Vector(m_pt(a_deg, 1.575, 1.02))
        axis = Vector((sgn * 0.42, -0.90, 0.10)).normalized()
        cuff("MantleClasp" + tag, tuple(c + axis * 0.006), tuple(axis), 0.017, 0.0050,
             m["brass_hi"], major_seg=12, minor_seg=4)
        ellipsoid("MantleClaspBoss" + tag, (0.010, 0.010, 0.010), tuple(c + axis * 0.010),
                  m["brass"], segs=8, rings=3)
        for k, da in enumerate((-9.0, 9.0)):
            a2 = a_deg + (da if sgn > 0 else -da)
            p0 = Vector(m_pt(a2, 1.575, 1.022))
            p1 = Vector(m_pt(a2 + (da if sgn > 0 else -da) * 0.8, 1.556, 1.022))
            leaf("MantleClaspLeaf%s%d" % (tag, k), tuple(p0), tuple(p1), 0.016, 0.007,
                 m["brass"], normal=(sgn * 0.3, -1.0, 0.2))


# ---------------------------------------------------------------------------
# Deep hood: outer cowl, oxblood lining, crown, piped rim, rolled collar
# ---------------------------------------------------------------------------


def build_hood(m):
    wrap_sheet("Hood", HOOD_ROWS, HOOD_A0, HOOD_A1, 15, 0.022, m["robe"], bulge=1.02)

    wrap_sheet("HoodLining", [
        (1.640, 0.170, 0.166, -0.048),
        (1.700, 0.175, 0.171, -0.060),
        (1.770, 0.171, 0.171, -0.074),
        (1.835, 0.158, 0.162, -0.085),
    ], 50.0, 310.0, 11, 0.006, m["oxblood_dark"])

    loft("HoodCrown", [
        (1.905, 0.150, 0.168, 0.0, -0.088, 0.96),
        (1.940, 0.126, 0.144, 0.0, -0.082, 0.96),
        (1.965, 0.085, 0.106, 0.0, -0.072, 0.97),
        (1.978, 0.040, 0.058, 0.0, -0.064, 0.99),
        (1.980, 0.000, 0.000, 0.0, -0.060, 1.00),
    ], m["robe"], segs=20)

    hc = Vector((0.0, -0.208, 1.790))
    ex = Vector((0.134, 0.0, 0.0))
    ey = Vector((0.0, -0.006, 0.146))
    ez = ex.cross(ey).normalized()
    torus_axes("HoodRim", tuple(hc), tuple(ex), tuple(ey), tuple(ez), 1.0, 0.0165,
               m["robe"], major_seg=24, minor_seg=5)
    torus_axes("HoodRimPipe", tuple(hc + ez * 0.012), tuple(ex * 0.955), tuple(ey * 0.955),
               tuple(ez), 1.0, 0.0046, m["brass_hi"], major_seg=24, minor_seg=4)
    torus_axes("HoodRimPipeOuter", tuple(hc - ez * 0.012), tuple(ex * 1.040), tuple(ey * 1.040),
               tuple(ez), 1.0, 0.0036, m["brass"], major_seg=22, minor_seg=3)

    for a_deg, tag in ((HOOD_A0, "L"), (HOOD_A1, "R")):
        pts = [hood_pt(a_deg, r[0], 1.012) for r in HOOD_ROWS]
        tube("HoodEdgeTrim" + tag, pts, 0.0042, m["brass"], sides=4)

    loft("NeckCowl", [
        (1.500, 0.105, 0.075, 0.0, -0.085, 0.94),
        (1.545, 0.110, 0.078, 0.0, -0.092, 0.94),
        (1.590, 0.096, 0.072, 0.0, -0.098, 0.95),
        (1.620, 0.062, 0.052, 0.0, -0.104, 0.96),
        (1.640, 0.000, 0.000, 0.0, -0.104, 1.00),
    ], m["robe_dark"], segs=16, e=0.94)

    ellipse_band("HoodCollar", 0.186, 0.170, 0.022, m["mantle"], loc=(0.0, -0.045, 1.622),
                 major_seg=22, minor_seg=4)


# ---------------------------------------------------------------------------
# Serene brass face-mask inside the hood (closed downcast eyes, gilded tear)
# ---------------------------------------------------------------------------


def build_head(m):
    start = len(_ACTIVE.objects)

    ellipsoid("HoodVoid", (0.150, 0.090, 0.135), (0.0, 0.030, 0.002), m["oxblood_dark"],
              segs=14, rings=5)

    loft("MaskShell", [
        (-0.136, 0.018, 0.022, 0.0, -0.028, 0.92),
        (-0.120, 0.036, 0.036, 0.0, -0.024, 0.90),
        (-0.095, 0.050, 0.045, 0.0, -0.020, 0.89),
        (-0.060, 0.062, 0.052, 0.0, -0.016, 0.87),
        (-0.020, 0.070, 0.058, 0.0, -0.011, 0.86),
        (0.020, 0.074, 0.061, 0.0, -0.008, 0.86),
        (0.055, 0.075, 0.062, 0.0, -0.006, 0.87),
        (0.085, 0.069, 0.058, 0.0, -0.002, 0.89),
        (0.110, 0.053, 0.047, 0.0, 0.002, 0.92),
        (0.128, 0.028, 0.031, 0.0, 0.006, 0.96),
        (0.138, 0.000, 0.000, 0.0, 0.010, 1.00),
    ], m["mask"], segs=18)
    ellipsoid("MaskBack", (0.064, 0.068, 0.092), (0.0, 0.024, 0.004), m["robe_dark"],
              segs=12, rings=5)
    limb("MaskNeck", (0.0, 0.012, -0.190), (0.0, 0.004, -0.080), 0.040, 0.048,
         m["mask_shadow"], segs=10)

    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("EyeRecess" + side, (0.0235, 0.0080, 0.0100), (sgn * 0.0325, -0.0620, 0.0220),
                  m["mask_shadow"], segs=12, rings=4)
        leaf("Lid" + side, (sgn * 0.0150, -0.0705, 0.0248), (sgn * 0.0500, -0.0540, 0.0182),
             0.0140, 0.0160, m["mask"], normal=(0.0, -1.0, 0.25))
        leaf("Lash" + side, (sgn * 0.0145, -0.0720, 0.0174), (sgn * 0.0505, -0.0550, 0.0120),
             0.0032, 0.0056, m["mask_shadow"], normal=(0.0, -1.0, 0.20))
        leaf("BrowRidge" + side, (sgn * 0.0095, -0.0785, 0.0520), (sgn * 0.0600, -0.0490, 0.0585),
             0.0140, 0.0190, m["mask"], normal=(0.0, -1.0, 0.30))
        leaf("CheekPlate" + side, (sgn * 0.058, -0.043, -0.024), (sgn * 0.031, -0.0685, -0.054),
             0.020, 0.018, m["mask"], normal=(sgn * 0.35, -1.0, 0.0))
        ellipsoid("CheekRivet" + side, (0.0042, 0.0030, 0.0042), (sgn * 0.047, -0.0600, -0.036),
                  m["brass_hi"], segs=8, rings=3)
        ellipsoid("Hinge" + side, (0.0075, 0.010, 0.012), (sgn * 0.0695, -0.029, -0.008),
                  m["brass"], segs=8, rings=4)

    leaf("NoseRidge", (0.0, -0.0775, 0.048), (0.0, -0.0960, -0.014), 0.017, 0.024,
         m["mask"], normal=(0.0, -1.0, 0.15))
    ellipsoid("NoseTip", (0.0105, 0.0100, 0.0072), (0.0, -0.0915, -0.0165), m["mask"],
              segs=10, rings=4)
    for sgn, tag in ((1, "L"), (-1, "R")):
        ellipsoid("Nostril" + tag, (0.0042, 0.0030, 0.0028), (sgn * 0.0080, -0.0862, -0.0220),
                  m["mask_shadow"], segs=6, rings=3)

    ellipsoid("LipUpper", (0.0260, 0.0085, 0.0054), (0.0, -0.0655, -0.0475), m["mask"],
              segs=12, rings=4)
    ellipsoid("LipLower", (0.0215, 0.0080, 0.0062), (0.0, -0.0640, -0.0605), m["mask"],
              segs=12, rings=4)
    ellipsoid("MouthLine", (0.0200, 0.0035, 0.0024), (0.0, -0.0720, -0.0540), m["mask_shadow"],
              segs=10, rings=3)
    for sgn, tag in ((1, "L"), (-1, "R")):
        ellipsoid("MouthCorner" + tag, (0.0050, 0.0032, 0.0022), (sgn * 0.0250, -0.0650, -0.0566),
                  m["mask_shadow"], segs=6, rings=3)
    leaf("ChinGuard", (0.0, -0.0475, -0.088), (0.0, -0.0500, -0.134), 0.040, 0.032,
         m["mask"], normal=(0.0, -1.0, 0.0))

    # the undertaker's gilded tear + a small forehead seal
    ellipsoid("GildedTear", (0.0052, 0.0042, 0.0100), (0.0325, -0.0660, -0.0180), m["brass_hi"],
              segs=8, rings=4)
    ellipsoid("ForeheadSeal", (0.0090, 0.0040, 0.0090), (0.0, -0.0635, 0.0830), m["brass_hi"],
              segs=8, rings=3)

    m_head = (Matrix.Translation(HEAD_CENTER) @ Matrix.Rotation(HEAD_NOD, 4, "X")
              @ Matrix.Scale(1.06, 4))
    _xform_from(start, m_head)


# ---------------------------------------------------------------------------
# Oxblood damask stole (UV-mapped, embedded texture), gilded embroidery, tassels
# ---------------------------------------------------------------------------


def build_stole(m):
    for sgn, tag, voff in ((1, "L", 0.0), (-1, "R", 0.37)):
        centers = [(sgn * x, outer_front_y(z, sgn * x, 0.014), z) for z, x in zip(STOLE_Z, STOLE_X)]
        ribbon_uv("Stole" + tag, centers, STOLE_W, 0.012, m["stole_tex"],
                  normal=(0.0, -1.0, 0.0), tile=0.118, v_offset=voff)

        for es, etag in ((1, "A"), (-1, "B")):
            pts = []
            for z, x, w in zip(STOLE_Z, STOLE_X, STOLE_W):
                xe = sgn * x + es * w * 0.5 * 0.985
                pts.append((xe, outer_front_y(z, xe, 0.022), z))
            tube("StoleTrim%s%s" % (tag, etag), pts, 0.0036, m["brass"], sides=4)

        # gilded leafy embroidery rising from the pointed end
        for i in range(4):
            zc = 0.628 + i * 0.066
            xc = sgn * 0.0928
            for e, et in ((-1, "A"), (1, "B")):
                xb = xc + e * 0.002
                yb = ofy(zc - 0.014, xb)
                xt = xc + e * 0.031
                yt = ofy(zc + 0.024, xt)
                leaf("StoleLeaf%s%d%s" % (tag, i, et), (xb, yb, zc - 0.014),
                     (xt, yt, zc + 0.024), 0.0155, 0.0065, m["brass"],
                     normal=(e * 0.25, -1.0, 0.0), widest=0.46)
        stem = [(sgn * 0.0928, ofy(z, sgn * 0.0928), z)
                for z in (0.585, 0.625, 0.694, 0.760, 0.826, 0.870)]
        tube("StoleStem" + tag, stem, 0.0028, m["brass"], sides=4)

        # chest medallion with an equal-armed cross
        zc, xc = 1.345, sgn * 0.0885
        yc = ofy(zc, xc)
        torus("StoleMedal" + tag, 0.0245, 0.0040, m["brass"], loc=(xc, yc, zc),
              rot=(math.pi / 2, 0, 0), major_seg=14, minor_seg=4)
        leaf("StoleMedalV" + tag, (xc, yc - 0.003, zc - 0.017), (xc, yc - 0.003, zc + 0.019),
             0.0085, 0.0075, m["brass_hi"], normal=(0.0, -1.0, 0.0), widest=0.5)
        leaf("StoleMedalH" + tag, (xc - 0.016, yc - 0.003, zc + 0.004),
             (xc + 0.016, yc - 0.003, zc + 0.004), 0.0085, 0.0075, m["brass_hi"],
             normal=(0.0, -1.0, 0.0), widest=0.5)

        for i, zl in enumerate((1.200, 1.100, 0.985, 0.890)):
            xl = sgn * (0.0885 + i * 0.0011)
            ellipsoid("StoleLoz%s%d" % (tag, i), (0.0095, 0.0038, 0.0140),
                      (xl, ofy(zl, xl), zl), m["brass"], segs=6, rings=3)

        # three fringed gold tassels hanging from the pointed end
        for ti, dx in enumerate((-0.016, 0.0, 0.016)):
            xt = sgn * 0.093 + dx
            yt = ofy(0.518, xt, 0.024)
            limb("StoleTassel%s%d" % (tag, ti), (xt, yt, 0.522),
                 (xt + dx * 0.25, yt - 0.002, 0.462), 0.0052, 0.0034, m["brass_dark"], segs=5)
            ellipsoid("StoleTasselBead%s%d" % (tag, ti), (0.0068, 0.0068, 0.0088),
                      (xt + dx * 0.25, yt - 0.002, 0.456), m["brass"], segs=6, rings=3)
        ytip = ofy(0.532, sgn * 0.093, 0.029)
        leaf("StolePoint" + tag, (sgn * 0.093, ytip, 0.552), (sgn * 0.093, ytip - 0.002, 0.500),
             0.050, 0.012, m["brass"], normal=(0.0, -1.0, 0.0), widest=0.36)


# ---------------------------------------------------------------------------
# Sleeves with flared cuffs ending at the wrists; gloved hands
# ---------------------------------------------------------------------------


def _sleeve(tag, sh, el, wr, m):
    sh, el, wr = Vector(sh), Vector(el), Vector(wr)
    ellipsoid("ShoulderCap" + tag, (0.064, 0.064, 0.058), tuple(sh), m["mantle"], segs=12, rings=5)
    limb("SleeveUpper" + tag, tuple(sh), tuple(el), 0.064, 0.050, m["robe"], segs=12)
    ellipsoid("Elbow" + tag, (0.052, 0.052, 0.052), tuple(el), m["robe"], segs=10, rings=4)
    limb("SleeveFore" + tag, tuple(el), tuple(wr), 0.052, 0.043, m["robe"], segs=12)

    d = (wr - el).normalized()
    c0 = wr - d * 0.075
    c1 = wr + d * 0.006
    limb("Cuff" + tag, tuple(c0), tuple(c1), 0.050, 0.068, m["robe"], segs=14)
    cuff("CuffRim" + tag, tuple(c1 - d * 0.002), tuple(d), 0.0675, 0.0056, m["brass_hi"],
         major_seg=16, minor_seg=4)
    cuff("CuffOxblood" + tag, tuple(c1 - d * 0.026), tuple(d), 0.0645, 0.0062, m["oxblood"],
         major_seg=16, minor_seg=4)
    cuff("CuffPipe" + tag, tuple(c0 + d * 0.010), tuple(d), 0.0535, 0.0034, m["brass"],
         major_seg=14, minor_seg=3)


def build_arms(m):
    _sleeve("L", SH_L, EL_L, WR_L, m)
    _sleeve("R", SH_R, EL_R, WR_R, m)


def build_hands(m):
    # right hand: fist gripping the balance handle
    rstart = len(_ACTIVE.objects)
    ellipsoid("PalmR", (0.032, 0.028, 0.040), (-0.300, -0.330, 1.474), m["leather"],
              segs=10, rings=4, rot=(0.15, 0.0, 0.0))
    ellipsoid("WristR", (0.027, 0.027, 0.030), (-0.303, -0.306, 1.462), m["leather_dark"],
              segs=8, rings=4)
    cuff("GloveBandR", (-0.303, -0.312, 1.464), (0.048, -0.193, 0.092), 0.0305, 0.0048,
         m["brass"], major_seg=12, minor_seg=3)
    for i in range(4):
        zf = 1.446 + i * 0.0175
        pts = [(-0.287 - i * 0.0015, -0.334, zf), (-0.285, -0.362, zf),
               (-0.300, -0.376, zf), (-0.317, -0.360, zf)]
        tube("FingerR%d" % i, pts, 0.0082 - i * 0.0004, m["leather"], sides=6)
    tube("ThumbR", [(-0.319, -0.334, 1.489), (-0.327, -0.354, 1.499), (-0.312, -0.375, 1.502)],
         0.0090, m["leather"], sides=6)
    ellipsoid("KnuckleR", (0.0075, 0.0045, 0.0075), (-0.281, -0.343, 1.484), m["brass_hi"],
              segs=6, rings=3)
    _xform_from(rstart, Matrix.Translation((-0.075, 0.0, 0.0)))

    # left hand: holding the censer's hanging ring
    ellipsoid("PalmL", (0.032, 0.028, 0.040), (0.320, -0.244, 1.080), m["leather"],
              segs=10, rings=4, rot=(-0.15, 0.0, 0.0))
    ellipsoid("WristL", (0.027, 0.027, 0.030), (0.317, -0.230, 1.104), m["leather_dark"],
              segs=8, rings=4)
    cuff("GloveBandL", (0.318, -0.235, 1.096), (0.010, -0.146, -0.222), 0.0305, 0.0048,
         m["brass"], major_seg=12, minor_seg=3)
    for i in range(4):
        xf = 0.302 + i * 0.0125
        pts = [(xf, -0.254, 1.070), (xf, -0.264, 1.046), (xf + 0.002, -0.253, 1.031),
               (xf + 0.002, -0.240, 1.037)]
        tube("FingerL%d" % i, pts, 0.0076, m["leather"], sides=6)
    tube("ThumbL", [(0.340, -0.236, 1.072), (0.349, -0.252, 1.053), (0.339, -0.263, 1.043)],
         0.0084, m["leather"], sides=6)


# ---------------------------------------------------------------------------
# Brass balance scale in the right hand (two hanging pans, slight tilt)
# ---------------------------------------------------------------------------


def build_scale(m):
    start = len(_ACTIVE.objects)
    limb("ScaleHandle", (-0.300, -0.362, 1.445), (-0.300, -0.362, 1.512), 0.0088, 0.0088,
         m["brass"], segs=10)
    ellipsoid("ScalePommel", (0.0135, 0.0135, 0.0150), (-0.300, -0.362, 1.443), m["brass_hi"],
              segs=8, rings=4)
    limb("ScaleBeamA", tuple(BEAM_C), tuple(BEAM_L), 0.0078, 0.0050, m["brass"], segs=8)
    limb("ScaleBeamB", tuple(BEAM_C), tuple(BEAM_R), 0.0078, 0.0050, m["brass"], segs=8)
    ellipsoid("ScaleBoss", (0.021, 0.015, 0.019), tuple(BEAM_C), m["brass"], segs=10, rings=4)
    cuff("ScaleBossRing", tuple(BEAM_C), (1.0, 0.0, 0.0), 0.0195, 0.0042, m["brass_hi"],
         major_seg=14, minor_seg=3)
    limb("ScaleFinial", (BEAM_C.x, BEAM_C.y, BEAM_C.z + 0.016),
         (BEAM_C.x, BEAM_C.y, BEAM_C.z + 0.058), 0.0052, 0.0026, m["brass"], segs=6)
    ellipsoid("ScaleFinialBall", (0.0075, 0.0075, 0.0085), (BEAM_C.x, BEAM_C.y, BEAM_C.z + 0.063),
              m["brass_hi"], segs=8, rings=3)
    leaf("ScaleNeedle", (BEAM_C.x, BEAM_C.y - 0.014, BEAM_C.z - 0.010),
         (BEAM_C.x, BEAM_C.y - 0.014, BEAM_C.z - 0.078), 0.012, 0.0055, m["brass_hi"],
         normal=(0.0, -1.0, 0.0), widest=0.25)
    for tag, end in (("L", BEAM_L), ("R", BEAM_R)):
        cuff("ScaleEndRing" + tag, tuple(end + Vector((0.0, 0.0, 0.010))), (1.0, 0.0, 0.0),
             0.0105, 0.0032, m["brass_hi"], major_seg=10, minor_seg=3)

    pan_prof = [(0.0, -0.020), (0.024, -0.0185), (0.046, -0.0125), (0.060, -0.0040),
                (0.064, 0.0020), (0.064, 0.0060), (0.060, 0.0065), (0.056, 0.0020),
                (0.042, -0.0055), (0.022, -0.0115), (0.0, -0.0135)]
    for tag, end, pz in (("L", BEAM_L, 1.288), ("R", BEAM_R, 1.352)):
        pc = Vector((end.x, end.y, pz))
        revolve("ScalePan" + tag, pan_prof, m["brass"], segs=14, loc=tuple(pc))
        torus("ScalePanRim" + tag, 0.0635, 0.0032, m["brass_hi"], loc=(pc.x, pc.y, pz + 0.0065),
              major_seg=14, minor_seg=3)
        for ci, ca in enumerate((90.0, 210.0, 330.0)):
            ang = math.radians(ca)
            rim = Vector((pc.x + 0.0635 * math.cos(ang), pc.y + 0.0635 * math.sin(ang),
                          pz + 0.0065))
            top = Vector((end.x + 0.004 * math.cos(ang), end.y + 0.004 * math.sin(ang),
                          end.z - 0.004))
            pts = [top, top.lerp(rim, 0.30), top.lerp(rim, 0.65), rim]
            tube("ScaleChain%s%d" % (tag, ci), [tuple(p) for p in pts], 0.0022, m["brass"], sides=4)

    # a little soul-weight in the lower pan
    ellipsoid("ScaleWeight", (0.0145, 0.0145, 0.0175), (BEAM_L.x, BEAM_L.y, 1.296),
              m["brass_dark"], segs=8, rings=4)
    cuff("ScaleWeightRing", (BEAM_L.x, BEAM_L.y, 1.316), (0.0, 0.0, 1.0), 0.0075, 0.0024,
         m["brass_hi"], major_seg=8, minor_seg=3)
    _xform_from(start, Matrix.Translation((-0.075, 0.0, 0.0)))


# ---------------------------------------------------------------------------
# Pierced brass censer hanging from the left hand: ember core, ribs, chains, smoke
# ---------------------------------------------------------------------------


def build_censer(m):
    start = len(_ACTIVE.objects)

    ellipsoid("EmberCore", (0.050, 0.050, 0.056), (0.0, 0.0, 0.0), m["ember_bright"],
              segs=12, rings=5)
    rib_prof = [(0.038, -0.058), (0.054, -0.048), (0.064, -0.028), (0.066, -0.002),
                (0.060, 0.024), (0.045, 0.046), (0.026, 0.060)]
    for k in range(8):
        ph = math.radians(22.5 + 45.0 * k)
        c, s = math.cos(ph), math.sin(ph)
        tube("CenserRib%d" % k, [(r * c, r * s, z) for r, z in rib_prof], 0.0042,
             m["brass"], sides=4)
    torus("CenserBaseRing", 0.052, 0.0075, m["brass"], loc=(0.0, 0.0, -0.062),
          major_seg=16, minor_seg=4)
    revolve("CenserBaseDish", [(0.0, -0.098), (0.028, -0.094), (0.046, -0.082),
                               (0.060, -0.062), (0.060, -0.052), (0.0, -0.052)],
            m["brass_dark"], segs=14)
    limb("CenserFootStem", (0.0, 0.0, -0.140), (0.0, 0.0, -0.090), 0.015, 0.026, m["brass"], segs=10)
    revolve("CenserFoot", [(0.0, -0.154), (0.024, -0.150), (0.040, -0.140), (0.044, -0.130),
                           (0.032, -0.126), (0.0, -0.124)], m["brass"], segs=14)
    loft("CenserLid", [
        (0.048, 0.050, 0.050, 0.0, 0.0, 0.95),
        (0.062, 0.044, 0.044, 0.0, 0.0, 0.96),
        (0.076, 0.028, 0.028, 0.0, 0.0, 0.97),
        (0.086, 0.012, 0.012, 0.0, 0.0, 0.99),
        (0.092, 0.000, 0.000, 0.0, 0.0, 1.00),
    ], m["brass"], segs=16)
    torus("CenserLidCollar", 0.051, 0.0055, m["brass_hi"], loc=(0.0, 0.0, 0.048),
          major_seg=16, minor_seg=4)
    limb("CenserFinialStem", (0.0, 0.0, 0.090), (0.0, 0.0, 0.112), 0.0065, 0.0050,
         m["brass"], segs=6)
    ellipsoid("CenserFinialBall", (0.0125, 0.0125, 0.0140), (0.0, 0.0, 0.113), m["brass_hi"],
              segs=8, rings=4)
    cuff("CenserFinialLoop", (0.0, 0.0, 0.132), (0.0, 1.0, 0.0), 0.011, 0.0034, m["brass_hi"],
         major_seg=10, minor_seg=3)
    _xform_from(start, Matrix.Translation(CENSER_C))

    # hand ring, central link chain and two side chains
    torus("CenserHandRing", 0.019, 0.0048, m["brass"], loc=tuple(APEX_L),
          rot=(math.pi / 2, 0, 0), major_seg=14, minor_seg=4)
    chain("CenserChain", [(0.322, -0.258, 1.020), (0.329, -0.274, 0.910), (0.336, -0.290, 0.800)],
          m["brass"], major=0.0148, minor=0.0042, spacing=0.036, major_seg=8, minor_seg=4)
    for tag, sx in (("A", 1.0), ("B", -1.0)):
        top = Vector((0.322 + sx * 0.010, -0.256, 1.026))
        bottom = Vector((CENSER_C.x + sx * 0.052, CENSER_C.y, CENSER_C.z + 0.050))
        mid = (top + bottom) * 0.5 + Vector((0.0, -0.010, 0.0))
        pts = [top, top.lerp(mid, 0.5), mid, mid.lerp(bottom, 0.5), bottom]
        tube("CenserSideChain" + tag, [tuple(p) for p in pts], 0.0022, m["brass_dark"], sides=4)

    # thin incense smoke
    s1 = [(CENSER_C.x, CENSER_C.y, CENSER_C.z + 0.098),
          (CENSER_C.x + 0.008, CENSER_C.y - 0.007, 0.822),
          (CENSER_C.x + 0.022, CENSER_C.y - 0.012, 0.884),
          (CENSER_C.x + 0.042, CENSER_C.y - 0.020, 0.946),
          (CENSER_C.x + 0.038, CENSER_C.y - 0.030, 1.006),
          (CENSER_C.x + 0.050, CENSER_C.y - 0.038, 1.052),
          (CENSER_C.x + 0.078, CENSER_C.y - 0.048, 1.092),
          (CENSER_C.x + 0.108, CENSER_C.y - 0.058, 1.118)]
    tube("IncenseSmokeA", s1, 0.0042, m["smoke"], sides=5)
    s2 = [(CENSER_C.x, CENSER_C.y, CENSER_C.z + 0.098),
          (CENSER_C.x - 0.010, CENSER_C.y + 0.003, 0.800),
          (CENSER_C.x - 0.026, CENSER_C.y - 0.002, 0.848),
          (CENSER_C.x - 0.030, CENSER_C.y - 0.010, 0.902),
          (CENSER_C.x - 0.022, CENSER_C.y - 0.020, 0.952),
          (CENSER_C.x - 0.036, CENSER_C.y - 0.030, 0.996),
          (CENSER_C.x - 0.060, CENSER_C.y - 0.040, 1.032)]
    tube("IncenseSmokeB", s2, 0.0030, m["smoke"], sides=5)


# ---------------------------------------------------------------------------
# Chain of office swag + soul-weight pendant
# ---------------------------------------------------------------------------


def build_office_chain(m):
    path = [(-0.136, 1.562), (-0.108, 1.506), (-0.058, 1.450), (0.0, 1.426),
            (0.058, 1.450), (0.108, 1.506), (0.136, 1.562)]
    pts = [(x, outer_front_y(z, x, 0.020), z) for x, z in path]
    chain("OfficeChain", pts, m["brass"], major=0.0165, minor=0.0050, spacing=0.037,
          major_seg=8, minor_seg=4)
    for i, p in enumerate((pts[0], pts[-1])):
        ellipsoid("OfficeChainAnchor%d" % i, (0.011, 0.006, 0.012),
                  (p[0], p[1] + 0.002, p[2]), m["brass_hi"], segs=8, rings=3)

    pz = 1.335
    py = outer_front_y(pz, 0.0, 0.026)
    leaf("OfficePendant", (0.0, py, 1.378), (0.0, py - 0.004, 1.302), 0.036, 0.011,
         m["brass"], normal=(0.0, -1.0, 0.0), widest=0.40)
    ellipsoid("OfficeStone", (0.0085, 0.0050, 0.0155), (0.0, py - 0.006, 1.340),
              m["mask_shadow"], segs=8, rings=4)
    cuff("OfficePendantRing", (0.0, py, 1.388), (0.0, -1.0, 0.0), 0.0085, 0.0028, m["brass_hi"],
         major_seg=10, minor_seg=3)
    ellipsoid("OfficePendantDrop", (0.0070, 0.0070, 0.0080), (0.0, py - 0.004, 1.298),
              m["brass_hi"], segs=6, rings=3)


# ---------------------------------------------------------------------------
# Assemble the character
# ---------------------------------------------------------------------------


def build_libitinarius():
    global _ACTIVE
    col = new_collection(COLLECTION)
    m = make_materials_libitinarius()
    _ACTIVE = Ctx("LIB", col, m)
    build_boots(m)
    build_cassock(m)
    build_mantle(m)
    build_hood(m)
    build_head(m)
    build_stole(m)
    build_arms(m)
    build_hands(m)
    build_scale(m)
    build_censer(m)
    build_office_chain(m)
    return _ACTIVE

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
# ---------------------------------------------------------------------------
# Studio / render / export / audit library (same conventions as chancery_scribe.py)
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
    ex["libitinarius"] = payload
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
        ng = bpy.data.node_groups.new("LIB_REVIEW_GLOW", "CompositorNodeTree")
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

# ---------------------------------------------------------------------------
# Studio for the 1200 x 1200 preview (never exported) — warm candle-lit marble crypt
# ---------------------------------------------------------------------------


def setup_studio_libitinarius(scene):
    global _ACTIVE
    prev = _ACTIVE
    col = new_collection("COL_LIB_STUDIO")
    _ACTIVE = Ctx("LIBSTUDIO", col, {})
    floor_mat = _new_material("MAT-LIB-STUDIO-Cyc", (0.022, 0.017, 0.013), 0.06, 0.58)
    cyc = build_cyclorama("Cyc", floor_mat)

    world = bpy.data.worlds.new("LIB-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.010, 0.007, 0.0045, 1.0)
        bg.inputs["Strength"].default_value = 0.28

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
    lights["key"] = area("STUDIO-LIB-Key", (-2.4, -3.0, 3.3), 330.0, (1.0, 0.84, 0.66), 2.2)
    lights["fill"] = area("STUDIO-LIB-Fill", (2.8, -2.6, 1.8), 36.0, (0.62, 0.68, 0.90), 3.0)
    lights["rim_warm"] = area("STUDIO-LIB-RimWarm", (2.1, 2.1, 3.0), 540.0, (1.0, 0.62, 0.32), 1.6)
    lights["rim_cool"] = area("STUDIO-LIB-RimCool", (-2.2, 2.0, 2.8), 420.0, (0.32, 0.48, 0.92), 1.6)
    lights["top"] = area("STUDIO-LIB-Top", (0.2, 0.3, 4.4), 62.0, (1.0, 0.86, 0.72), 1.4)
    lights["back"] = area("STUDIO-LIB-Back", (0.0, 2.4, 4.0), 26.0, (0.62, 0.54, 0.72), 2.4)
    lights["face"] = area("STUDIO-LIB-MaskKey", (-0.78, -1.65, 2.16), 34.0, (1.0, 0.84, 0.66), 0.9)
    lights["ember"] = area("STUDIO-LIB-EmberBounce", (0.62, -0.95, 0.60), 7.0,
                           (1.0, 0.46, 0.14), 0.7)

    cam_data = bpy.data.cameras.new("STUDIO-LIB-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-LIB-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    _ACTIVE = prev
    return {"col": col, "lights": lights, "cam": cam, "cyc": cyc}


def position_lights_libitinarius(studio, height, target_z):
    k = height / 1.98
    pos = {
        "key": (-2.4 * k, -3.0 * k, 1.70 + 1.60 * k),
        "fill": (2.8 * k, -2.6 * k, 0.80 + 0.95 * k),
        "rim_warm": (2.1 * k, 2.1 * k, 1.35 + 1.62 * k),
        "rim_cool": (-2.2 * k, 2.0 * k, 1.10 + 1.45 * k),
        "top": (0.2, 0.3, 2.15 + 1.55 * k),
        "back": (0.0, 2.4, 2.0 + 1.5 * k),
        "face": (-0.80 * k, -1.62 * k, 2.12 * k),
        "ember": (0.64 * k, -0.96 * k, 0.58 * k),
    }
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        if key == "face":
            look_at(obj, (0.0, -0.17, 1.80 * k))
        elif key == "ember":
            look_at(obj, (0.33 * k, -0.28 * k, 0.66 * k))
        else:
            look_at(obj, (0.0, 0.0, target_z * 1.05))


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def main():
    started = time.time()
    scene = reset_scene()
    print("LIBITINARIUS_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_libitinarius()
    bpy.context.view_layer.update()

    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (1.90 <= raw_height <= 2.05):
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

    studio = setup_studio_libitinarius(scene)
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
        "generator": "scripts/blender/libitinarius_undertaker.py",
        "blender": bpy.app.version_string,
        "objects": len(ctx.objects), "vertices": verts, "triangles": tris,
        "heightM": round(height, 4),
        "materials": len(mat_names),
        "textureEmbedded": True,
        "textureImages": ["char_libitinarius_damask (512x512 JPEG, oxblood stole; crop of "
                          "public/textures/oxblood_damask.jpg)"],
        "coordinateSystem": "glTF Y-up; faces +Z; origin at feet on ground",
        "units": "metres", "rig": "none (static display model)",
        "sourcePlate": PLATE_REL,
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
    position_lights_libitinarius(studio, height, (lo[2] + hi[2]) * 0.5)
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
        "asset": ASSET, "title": TITLE, "generator": "scripts/blender/libitinarius_undertaker.py",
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
    print("LIBITINARIUS_MANIFEST_JSON " + json.dumps(manifest, ensure_ascii=False))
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

