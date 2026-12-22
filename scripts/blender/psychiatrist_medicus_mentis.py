"""Build the Psychiatrist - Medicus Mentis: hero static display model + 1200 px review render.

Asset: psychiatrist_medicus_mentis (Medicus Mentis, physician of the mind)
Portrait plate: src/assets/images/office_psychiatrist_medicus_mentis.jpg
Output: public/models/psychiatrist_medicus_mentis.glb

The figure: a gaunt elderly physician-scientist with swept-back grey hair, a brass
headband carrying a round temple mirror/lens over his left temple, small round wire
spectacles, a high-collared slate-blue/charcoal frock coat with brass piping, a
double-breasted placket of brass buttons and a brass-buttoned hem over dark trousers
and pointed boots.  In his left hand he carries the "neural mirror": a brass-rimmed
blue glass disc (embedded gilded-bronze texture on the rim / backing) holding a faint
glowing mind-network of nodes and links.  In his right hand he carries the little
brass dial/dynamo device with two gauges, a winding coil and a crank.  Blue glow
accents: the mind-network, the mirror glass, the sternum brooch, the dial needle and
the vial elixirs.  No face mask, no weapon, no gore.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/psychiatrist_medicus_mentis.py",
                preload="workflow.audit",
                workdir="<repo>",
                outdir="artifacts/blender-psychiatrist")

The generator is deterministic (no randomness, no network; geometry is a pure
function of the constants in this file).  Every mesh object is a closed manifold
shell named GEO-PSY-MM-...; rigid parts overlap at joints by design (same convention
as scripts/blender/chancery_scribe.py, magister_generis.py and nocturne_tapster.py),
while every single mesh is watertight, consistently outward-facing and free of
self-intersections.  The audit API is called from the same job (preload
`workflow.audit`).  No skeleton / rig / armature / animation is authored: this is a
static display model.

One 512 px crop of public/textures/gilded_bronze.jpg is written to
scripts/blender/textures/char_psychiatrist_gilded_bronze.jpg and embedded in the GLB
as a JPEG image (textured brass on the mirror backing, satchel plaque and dynamo
faceplate).  Set PSYCH_DRAFT=1 in the job env while iterating for a faster 800 px /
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
OUT_TEXTURES = ROOT / "scripts" / "blender" / "textures"

for _d in (OUT_MODELS, OUT_PREVIEWS, OUT_TEXTURES):
    _d.mkdir(parents=True, exist_ok=True)

ASSET = "psychiatrist_medicus_mentis"
TITLE = "Medicus Mentis, the Psychiatrist"
COLLECTION = "COL_PSY_MEDICUS"
GLB_REL = "public/models/psychiatrist_medicus_mentis.glb"
PREVIEW_REL = "docs/visuals/character_psychiatrist_preview.png"
PLATE_REL = "src/assets/images/office_psychiatrist_medicus_mentis.jpg"
TEXTURE_REL = "scripts/blender/textures/char_psychiatrist_gilded_bronze.jpg"
TEXTURE_SRC_REL = "public/textures/gilded_bronze.jpg"

DRAFT = os.environ.get("PSYCH_DRAFT", "").strip() == "1"
PREVIEW_SIZE = 800 if DRAFT else 1200
EEVEE_SAMPLES = 24 if DRAFT else 64

# Hero camera: three-quarter from the character's left/front (+X, -Y, slightly above)
# so the face, temple mirror, spectacles, neural mirror and dial device all read.
CAMERA_DIRECTION = tuple(
    float(v) for v in os.environ.get("PSYCH_CAM", "0.40,-1.0,0.225").split(",")
)
CAMERA_LENS = 62.0
CAMERA_MARGIN = 1.05
NORM_HEIGHT = 1.88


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
    base = "GEO-PSY-%s-%s" % (ctx.code, label)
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
    segs = min(segs, 20)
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


def ellipsoid(label, radii, center, mat, *, segs=8, rings=3, rot=(0, 0, 0), smooth=True):
    segs = min(segs, 11)
    rings = min(rings, 4)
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


def box(label, size, center, mat, *, rot=(0, 0, 0), bevel=0.0, segments=1, smooth=False):
    segments = min(segments, 2)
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
    segs = min(segs, 8)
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
    major_seg = max(8, int(round(major_seg * 0.62)))
    minor_seg = min(minor_seg, 5 if minor / max(major, 1e-6) >= 0.05 else 4)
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
    if radius < 0.0066:
        sides = 4
    elif sides >= 5:
        sides = 5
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


def chain(label, points, mat, *, major=0.021, minor=0.0062, spacing=0.036, major_seg=6, minor_seg=4):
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

# Frock-coat silhouette: flared knee-length skirt, narrow waist, high shoulders.
# ring = (z, rx, ry, cx, cy, e, pleat_amp)
COAT_RINGS = [
    (0.455, 0.268, 0.215, 0.0, 0.020, 0.92, 0.052),
    (0.520, 0.262, 0.210, 0.0, 0.021, 0.92, 0.052),
    (0.640, 0.246, 0.196, 0.0, 0.020, 0.91, 0.052),
    (0.800, 0.222, 0.176, 0.0, 0.016, 0.91, 0.046),
    (0.940, 0.200, 0.156, 0.0, 0.010, 0.90, 0.034),
    (1.030, 0.180, 0.138, 0.0, 0.004, 0.90, 0.016),
    (1.085, 0.168, 0.126, 0.0, 0.000, 0.90, 0.006),
    (1.150, 0.172, 0.128, 0.0, -0.005, 0.90, 0.005),
    (1.260, 0.186, 0.136, 0.0, -0.010, 0.90, 0.005),
    (1.360, 0.202, 0.140, 0.0, -0.008, 0.90, 0.005),
    (1.430, 0.206, 0.132, 0.0, 0.000, 0.90, 0.005),
    (1.490, 0.176, 0.115, 0.0, 0.006, 0.90, 0.004),
    (1.535, 0.105, 0.088, 0.0, 0.008, 0.92, 0.000),
]

HEAD_CENTER = Vector((0.0, -0.050, 1.752))
HEAD_YAW = 0.085
HEAD_ROLL = -0.030
HEAD_NOD = 0.060

# Neural mirror (left hand): disc plane faces -Y, slight yaw toward the camera.
MIRROR_C = Vector((0.258, -0.398, 1.438))
MIRROR_YAW = math.radians(14.0)
MIRROR_TILT = math.radians(6.0)
MIRROR_M = (Matrix.Translation(MIRROR_C)
            @ Matrix.Rotation(MIRROR_YAW, 4, "Z")
            @ Matrix.Rotation(MIRROR_TILT, 4, "X"))

# Brass dial / dynamo (right hand).
DYNAMO_C = Vector((-0.228, -0.405, 1.100))
DYNAMO_YAW = math.radians(16.0)
DYNAMO_M = Matrix.Translation(DYNAMO_C) @ Matrix.Rotation(DYNAMO_YAW, 4, "Z")

ARM_L = {
    "shoulder": Vector((0.205, -0.020, 1.432)),
    "elbow": Vector((0.300, -0.075, 1.205)),
    "wrist": Vector((0.272, -0.318, 1.122)),
    "palm": Vector((0.272, -0.350, 1.130)),
}
ARM_R = {
    "shoulder": Vector((-0.205, -0.020, 1.432)),
    "elbow": Vector((-0.305, -0.072, 1.210)),
    "wrist": Vector((-0.262, -0.320, 1.178)),
    "palm": Vector((-0.218, -0.374, 1.196)),
}

# World position of the point on the mirror shaft that the left hand grips.
_m_grip_local = Vector((0.0, 0.0, -0.310))
MIRROR_GRIP = MIRROR_M @ _m_grip_local
# shaft axis pointing DOWN (disc-local -Z carried into world)
MIRROR_AXIS = (MIRROR_M.to_3x3() @ Vector((0.0, 0.0, -1.0))).normalized()

PLACKET_Z = [1.455, 1.390, 1.320, 1.250, 1.180, 1.100, 1.030, 0.950,
             0.860, 0.770, 0.680, 0.600, 0.530, 0.470]
PLACKET_HW = [0.070, 0.074, 0.078, 0.082, 0.084, 0.080, 0.082, 0.088,
              0.096, 0.104, 0.112, 0.120, 0.126, 0.130]


def _interp_ring(rs, z):
    if z <= rs[0][0]:
        return rs[0][1:]
    if z >= rs[-1][0]:
        return rs[-1][1:]
    for a, b in zip(rs[:-1], rs[1:]):
        if a[0] <= z <= b[0]:
            f = (z - a[0]) / (b[0] - a[0])
            return tuple(a[i] + (b[i] - a[i]) * f for i in range(1, len(a)))
    return rs[-1][1:]


def coat_ring_at(z):
    rx, ry, cx, cy, e, amp = _interp_ring(COAT_RINGS, z)
    return rx, ry, cx, cy, e, amp


def front_y(z, x, pad=0.0):
    """Front surface y of the bare coat at (x, z), pushed forward by pad."""
    rx, ry, cx, cy, e, amp = coat_ring_at(z)
    n = 2.0 / e
    u = min(0.985, abs(x - cx) / rx)
    return cy - ry * (max(0.0, 1.0 - u ** n) ** (1.0 / n)) - pad


def _placket_off(z):
    """Forward clearance that keeps the placket panel in front of the pleat crests."""
    rx, ry, cx, cy, e, amp = coat_ring_at(z)
    return 0.004 + amp * ry * 0.82


def _placket_width(z):
    return float(_interp_ring(list(zip(PLACKET_Z, PLACKET_HW)), z)[0])


# ---------------------------------------------------------------------------
# Textures (cropped in-process with bpy + numpy, saved as JPEG, embedded in GLB)
# ---------------------------------------------------------------------------


def make_crop_texture(src_rel, box, size, out_rel, name):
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
    gen = bpy.data.images.new(name + "_gen", width=cw, height=ch, alpha=False)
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
        gen.save(filepath=str(out_path), quality=84)
    except TypeError:
        gen.save()
    bpy.data.images.remove(gen)
    out = bpy.data.images.load(str(out_path), check_existing=False)
    out.name = name
    print("TEXTURE_CROP", name, src_rel, box, "size", tuple(out.size),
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


def uv_planar(obj, ax_u="x", ax_v="z"):
    """Normalised planar UV over two local coordinate axes (for flat textured plates)."""
    me = obj.data
    comp = {"x": 0, "y": 1, "z": 2}
    iu, iv = comp[ax_u], comp[ax_v]
    us = [v.co[iu] for v in me.vertices]
    vs = [v.co[iv] for v in me.vertices]
    u0, u1 = min(us), max(us)
    v0, v1 = min(vs), max(vs)
    uvl = me.uv_layers[0].data if me.uv_layers else me.uv_layers.new(name="UVMap").data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvl[li].uv = ((co[iu] - u0) / max(1e-6, u1 - u0),
                          (co[iv] - v0) / max(1e-6, v1 - v0))


def _set_alpha(mat, alpha):
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is not None and bsdf.inputs.get("Alpha") is not None:
        bsdf.inputs["Alpha"].default_value = alpha
    for attr, val in (("blend_method", "BLEND"), ("surface_render_method", "BLENDED")):
        try:
            setattr(mat, attr, val)
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Materials (22 including the one embedded-texture material)
# ---------------------------------------------------------------------------


def make_materials_medicus():
    m = {
        "coat": _new_material("MAT-PSY-CoatSlate", (0.031, 0.045, 0.069), 0.0, 0.72),
        "coat_light": _new_material("MAT-PSY-CoatSlateLight", (0.060, 0.083, 0.115), 0.0, 0.62),
        "coat_dark": _new_material("MAT-PSY-CoatCharcoal", (0.011, 0.015, 0.025), 0.0, 0.82),
        "leather": _new_material("MAT-PSY-Leather", (0.030, 0.020, 0.014), 0.0, 0.56),
        "leather_dark": _new_material("MAT-PSY-LeatherDark", (0.012, 0.009, 0.008), 0.0, 0.55),
        "brass": _new_material("MAT-PSY-BrassAged", (0.55, 0.39, 0.12), 0.90, 0.36),
        "brass_hi": _new_material("MAT-PSY-BrassBright", (0.78, 0.56, 0.22), 0.95, 0.22),
        "brass_dark": _new_material("MAT-PSY-BrassPatina", (0.17, 0.12, 0.045), 0.80, 0.55),
        "skin": _new_material("MAT-PSY-SkinPale", (0.43, 0.305, 0.225), 0.0, 0.56),
        "skin_shadow": _new_material("MAT-PSY-SkinShadow", (0.165, 0.100, 0.072), 0.0, 0.62),
        "hair": _new_material("MAT-PSY-HairGrey", (0.185, 0.195, 0.215), 0.0, 0.56),
        "hair_light": _new_material("MAT-PSY-HairSilver", (0.31, 0.32, 0.335), 0.0, 0.48),
        "eye_white": _new_material("MAT-PSY-EyeWhite", (0.60, 0.575, 0.515), 0.0, 0.30),
        "iris": _new_material("MAT-PSY-IrisBlue", (0.035, 0.16, 0.25), 0.0, 0.22,
                              emission=(0.02, 0.12, 0.22), emission_strength=0.35),
        "pupil": _new_material("MAT-PSY-Pupil", (0.004, 0.005, 0.007), 0.0, 0.18),
        "lens": _new_material("MAT-PSY-SpectacleLens", (0.24, 0.42, 0.60), 0.10, 0.06,
                              emission=(0.08, 0.22, 0.34), emission_strength=0.08),
        "glass_blue": _new_material("MAT-PSY-MirrorGlass", (0.014, 0.044, 0.092), 0.25, 0.14,
                                    emission=(0.016, 0.13, 0.30), emission_strength=0.42),
        "cyan": _new_material("MAT-PSY-MindCyan", (0.020, 0.24, 0.34), 0.0, 0.25,
                              emission=(0.03, 0.50, 0.80), emission_strength=1.6),
        "cyan_bright": _new_material("MAT-PSY-MindCyanBright", (0.10, 0.45, 0.65), 0.0, 0.18,
                                     emission=(0.10, 0.70, 1.0), emission_strength=3.0),
        "cyan_dim": _new_material("MAT-PSY-MindCyanDim", (0.010, 0.075, 0.11), 0.0, 0.35,
                                  emission=(0.00, 0.20, 0.34), emission_strength=0.85),
        "vellum": _new_material("MAT-PSY-DialVellum", (0.46, 0.41, 0.29), 0.0, 0.80),
    }
    _set_alpha(m["lens"], 0.09)
    img = make_crop_texture(TEXTURE_SRC_REL, (18, 18, 476, 476), 512, TEXTURE_REL,
                            "PSY_gilded_bronze")
    m["brass_tex"] = texture_material("MAT-PSY-BrassGilded", img, 0.62, 0.40)
    return m


# ---------------------------------------------------------------------------
# Feet, legs
# ---------------------------------------------------------------------------


def build_boots(m):
    for sgn, side in ((1, "L"), (-1, "R")):
        cx = sgn * 0.098
        limb("BootShaft" + side, (cx, 0.018, 0.075), (cx, 0.010, 0.255), 0.052, 0.060,
             m["leather"], segs=12)
        cuff("BootBand" + side, (cx, 0.012, 0.250), (0, 0, 1), 0.062, 0.007,
             m["brass_dark"], major_seg=14, minor_seg=4)
        cuff("BootTop" + side, (cx, 0.010, 0.282), (0, 0, 1), 0.064, 0.008,
             m["leather_dark"], major_seg=14, minor_seg=4)
        ellipsoid("BootFoot" + side, (0.050, 0.118, 0.044), (cx, -0.095, 0.050),
                  m["leather"], segs=14, rings=5)
        ellipsoid("BootToe" + side, (0.047, 0.052, 0.034), (cx, -0.196, 0.040),
                  m["leather_dark"], segs=12, rings=4)
        ellipsoid("BootToeCap" + side, (0.036, 0.026, 0.024), (cx, -0.228, 0.034),
                  m["brass"], segs=10, rings=4)
        box("BootHeel" + side, (0.072, 0.064, 0.048), (cx, 0.045, 0.024),
            m["leather_dark"], bevel=0.008)
        box("BootSole" + side, (0.098, 0.295, 0.016), (cx, -0.098, 0.008),
            m["leather_dark"], bevel=0.005)
        box("BootStrap" + side, (0.104, 0.030, 0.018), (cx, -0.060, 0.082),
            m["leather_dark"], bevel=0.005)
        box("BootBuckle" + side, (0.022, 0.020, 0.024), (cx + sgn * 0.040, -0.062, 0.086),
            m["brass"], bevel=0.003)


def build_legs(m):
    for sgn, side in ((1, "L"), (-1, "R")):
        cx = sgn * 0.096
        limb("Thigh" + side, (cx, 0.010, 0.95), (cx, 0.010, 0.52), 0.078, 0.060,
             m["coat_dark"], segs=12)
        ellipsoid("Knee" + side, (0.058, 0.060, 0.060), (cx, 0.006, 0.515),
                  m["coat_dark"], segs=12, rings=4)
        limb("Calf" + side, (cx, 0.010, 0.52), (cx, 0.016, 0.20), 0.058, 0.048,
             m["coat_dark"], segs=12)


# ---------------------------------------------------------------------------
# Frock coat: pleated body, hem trim, tails, curved front placket, buttons, pockets
# ---------------------------------------------------------------------------


def build_coat(m):
    pleat_loft("CoatBody", COAT_RINGS, m["coat"], segs=28, folds=10)

    pleat_loft("UnderHem", [
        (0.418, 0.248, 0.198, 0.0, 0.022, 0.93, 0.048),
        (0.440, 0.256, 0.205, 0.0, 0.021, 0.93, 0.050),
        (0.470, 0.262, 0.210, 0.0, 0.020, 0.93, 0.050),
    ], m["coat_dark"], segs=36, folds=12)

    pleat_loft("HemTrim", [
        (0.462, 0.2695, 0.2165, 0.0, 0.020, 0.92, 0.052),
        (0.470, 0.2712, 0.2180, 0.0, 0.020, 0.92, 0.052),
        (0.484, 0.2672, 0.2142, 0.0, 0.020, 0.92, 0.052),
    ], m["brass_dark"], segs=36, folds=12)

    # split frock-coat tails hanging at the back
    for sgn, side in ((1, "L"), (-1, "R")):
        ribbon("Tail" + side, [
            (sgn * 0.058, 0.180, 0.985), (sgn * 0.063, 0.212, 0.840),
            (sgn * 0.075, 0.238, 0.660), (sgn * 0.086, 0.256, 0.500),
            (sgn * 0.094, 0.262, 0.395),
        ], [0.10, 0.125, 0.125, 0.095, 0.040], 0.018, m["coat_dark"],
            normal=(0, 1, 0.12))

    # curved front placket panel (rows = z, cols = x) following the coat surface
    cols = 7
    outer, inner = [], []
    for z, hw in zip(PLACKET_Z, PLACKET_HW):
        off = _placket_off(z)
        ro, ri = [], []
        for c in range(cols):
            x = -hw + 2.0 * hw * c / (cols - 1)
            y = front_y(z, x) - off
            ro.append((x, y, z))
            ri.append((x, y + 0.010, z))
        outer.append(ro)
        inner.append(ri)
    sheet("Placket", outer, inner, m["coat_light"], smooth=True)

    # brass piping down both placket edges
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = []
        for z, hw in zip(PLACKET_Z, PLACKET_HW):
            x = sgn * hw * 0.90
            pts.append((x, front_y(z, x) - _placket_off(z) - 0.0065, z))
        tube("PlacketTrim" + side, pts, 0.0040, m["brass"], sides=5)

    # double-breasted brass buttons: three chest rows, five skirt rows
    btn_rows = [(1.400, 0.050), (1.316, 0.050), (1.232, 0.052),
                (1.060, 0.050), (0.955, 0.052), (0.835, 0.056),
                (0.715, 0.060), (0.605, 0.064)]
    for r, (z, hx) in enumerate(btn_rows):
        for sgn, side in ((1, "L"), (-1, "R")):
            x = sgn * hx
            y = front_y(z, x) - _placket_off(z) - 0.0075
            ellipsoid("CoatButton%d%s" % (r, side), (0.0125, 0.0100, 0.0125),
                      (x, y, z), m["brass_hi"], segs=7, rings=3)

    # waist adjustment strap on the back of the coat
    box("BackStrap", (0.150, 0.016, 0.030), (0.0, 0.134, 1.088), m["coat_light"], bevel=0.006)

    # hip pocket flaps + button
    for sgn, side in ((1, "L"), (-1, "R")):
        z = 0.800
        x = sgn * 0.150
        y = front_y(z, x) - 0.006
        box("PocketFlap" + side, (0.096, 0.020, 0.036), (x, y, z), m["coat_light"],
            rot=(0.14, 0, sgn * 0.42), bevel=0.005)
        xb = x + sgn * 0.004
        zb = z - 0.030
        ellipsoid("PocketButton" + side, (0.0100, 0.0080, 0.0100),
                  (xb, front_y(zb, xb) - 0.010, zb), m["brass_hi"], segs=8, rings=3)

    # epaulette boards with a brass button at the shoulder seam
    for sgn, side in ((1, "L"), (-1, "R")):
        box("Epaulette" + side, (0.105, 0.070, 0.016), (sgn * 0.150, -0.006, 1.487),
            m["coat_light"], rot=(0, sgn * 0.16, 0), bevel=0.006)
        ellipsoid("EpauletteButton" + side, (0.012, 0.012, 0.009),
                  (sgn * 0.195, -0.012, 1.474), m["brass_hi"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# High swept collar with brass piping round the top edge
# ---------------------------------------------------------------------------


def build_collar(m, z_bot=1.497):
    N = 21
    K = 4
    a0 = math.radians(27.0)
    a1 = math.radians(333.0)
    outer, inner = [], []
    for i in range(N):
        f = i / (N - 1)
        a = a0 + (a1 - a0) * f
        mid = abs(math.radians(180.0) - a) / math.radians(153.0)   # 1 at front edge, 0 at back
        top = 1.752 - 0.155 * (mid ** 1.15)
        bot = z_bot - 0.008 * mid
        ro, ri = [], []
        for k in range(K):
            t = k / (K - 1)
            z = bot + (top - bot) * t
            rx = 0.132 + 0.022 * t - 0.020 * mid * t
            ry = 0.112 + 0.020 * t - 0.008 * mid * t
            cy = 0.016 + 0.010 * t
            ro.append((rx * math.sin(a), cy - ry * math.cos(a), z))
            ri.append(((rx - 0.013) * math.sin(a), cy - (ry - 0.013) * math.cos(a), z - 0.001))
        outer.append(ro)
        inner.append(ri)
    sheet("Collar", outer, inner, m["coat_light"], smooth=True)

    top_pts = []
    for i in range(N):
        x, y, z = outer[i][-1]
        l = math.hypot(x, y - 0.02) or 1.0
        top_pts.append((x + x / l * 0.004, y + (y - 0.02) / l * 0.004, z + 0.002))
    tube("CollarTrimTop", top_pts, 0.0052, m["brass"], sides=6)
    for edge, tag in ((0, "L"), (N - 1, "R")):
        pts = []
        for k in range(K):
            x, y, z = outer[edge][k]
            l = math.hypot(x, y - 0.02) or 1.0
            pts.append((x + x / l * 0.004, y + (y - 0.02) / l * 0.004, z))
        tube("CollarTrimFront" + tag, pts, 0.0042, m["brass"], sides=5)
        x, y, z = outer[edge][K - 2]
        ellipsoid("CollarClasp" + tag, (0.011, 0.008, 0.011),
                  (x * 1.02, y - 0.004, z), m["brass_hi"], segs=8, rings=3)


# ---------------------------------------------------------------------------
# Belt, buckle, hip kit (satchel with textured plaque, vials, hanging probe)
# ---------------------------------------------------------------------------


def build_belt(m):
    ellipse_band("Belt", 0.178, 0.134, 0.0155, m["leather"], loc=(0.0, 0.0, 1.092),
                 major_seg=30, minor_seg=6)
    by = -0.147
    torus("BuckleRing", 0.036, 0.0075, m["brass"], loc=(0.0, by, 1.092),
          rot=(math.radians(90), 0, 0), major_seg=20, minor_seg=6)
    ellipsoid("BucklePlate", (0.031, 0.006, 0.031), (0.0, by + 0.004, 1.092),
              m["brass_dark"], segs=16, rings=4)
    ellipsoid("BuckleEye", (0.017, 0.006, 0.017), (0.0, by - 0.006, 1.092),
              m["glass_blue"], segs=12, rings=4)
    torus("BuckleEyeRim", 0.018, 0.0032, m["brass_hi"], loc=(0.0, by - 0.010, 1.092),
          rot=(math.radians(90), 0, 0), major_seg=14, minor_seg=4)
    ellipsoid("BucklePupil", (0.006, 0.004, 0.006), (0.0, by - 0.012, 1.092),
              m["cyan_bright"], segs=8, rings=3)


def build_hip_kit(m):
    # leather satchel on his right hip, with a textured gilded plaque
    SC = Vector((-0.176, -0.116, 0.925))
    ang = math.radians(-32.0)
    start = len(_ACTIVE.objects)
    box("Satchel", (0.105, 0.050, 0.128), (0, 0, 0), m["leather"], bevel=0.012)
    box("SatchelFlap", (0.112, 0.020, 0.070), (0, -0.026, 0.036), m["leather_dark"], bevel=0.008)
    plaque = box("SatchelPlaque", (0.058, 0.010, 0.058), (0, -0.039, 0.034), m["brass_tex"],
                 bevel=0.004)
    uv_planar(plaque, "x", "z")
    ellipsoid("SatchelClasp", (0.010, 0.008, 0.010), (0, -0.047, -0.002), m["brass_hi"],
              segs=8, rings=3)
    box("SatchelStrap", (0.022, 0.016, 0.075), (0.030, 0.012, 0.085), m["leather_dark"],
        bevel=0.004)
    _xform_from(start, Matrix.Translation(SC) @ Matrix.Rotation(ang, 4, "Z"))

    # two glass vials of blue elixir clipped at the right hip
    for i, (vy, vz) in enumerate(((0.004, 0.945), (0.050, 0.936))):
        vx = -0.224 - 0.006 * i
        limb("VialElixir%d" % i, (vx, vy, vz - 0.034), (vx, vy, vz + 0.026), 0.0115, 0.0115,
             m["cyan"], segs=10)
        limb("VialNeck%d" % i, (vx, vy, vz + 0.028), (vx, vy, vz + 0.052), 0.0085, 0.0075,
             m["glass_blue"], segs=8)
        ellipsoid("VialCap%d" % i, (0.0105, 0.0105, 0.0095), (vx, vy, vz + 0.058),
                  m["brass_hi"], segs=8, rings=4)
        cuff("VialRing%d" % i, (vx, vy, vz + 0.030), (0, 0, 1), 0.0105, 0.0030,
             m["brass"], major_seg=10, minor_seg=3)

    # brass diagnostic probe hanging from the belt at the right front
    chain("ProbeChain", [(-0.110, -0.130, 1.080), (-0.112, -0.146, 1.045),
                         (-0.113, -0.150, 1.005)], m["brass"], major=0.008, minor=0.0025,
          spacing=0.024, major_seg=8, minor_seg=3)
    limb("ProbeShaft", (-0.113, -0.150, 0.995), (-0.116, -0.156, 0.845), 0.0060, 0.0042,
         m["brass"], segs=8)
    ellipsoid("ProbeBulb", (0.0105, 0.0105, 0.0125), (-0.113, -0.150, 0.992), m["brass_hi"],
              segs=8, rings=4)
    ellipsoid("ProbeTip", (0.0060, 0.0060, 0.0080), (-0.116, -0.156, 0.838), m["cyan_bright"],
              segs=8, rings=3)
    cuff("ProbeBand", (-0.115, -0.154, 0.875), (0.0, 0.013, -1.0), 0.0075, 0.0028,
         m["brass_hi"], major_seg=10, minor_seg=3)


# ---------------------------------------------------------------------------
# Chest: mind's-eye brooch + swagged chain from the shoulders
# ---------------------------------------------------------------------------


def build_chest(m):
    bz = 1.345
    by = front_y(bz, 0.0) - 0.020
    torus("SternumBroochRim", 0.034, 0.0065, m["brass"], loc=(0.0, by, bz),
          rot=(math.radians(90), 0, 0), major_seg=20, minor_seg=6)
    ellipsoid("SternumBroochFace", (0.030, 0.006, 0.030), (0.0, by + 0.003, bz),
              m["glass_blue"], segs=16, rings=5)
    torus("SternumBroochRing", 0.020, 0.0030, m["brass_hi"], loc=(0.0, by - 0.006, bz),
          rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=4)
    ellipsoid("SternumBroochHub", (0.0075, 0.005, 0.0075), (0.0, by - 0.008, bz),
              m["cyan_bright"], segs=8, rings=3)
    for sgn, side in ((1, "L"), (-1, "R")):
        pts = [
            (sgn * 0.160, front_y(1.462, sgn * 0.12) - 0.022, 1.462),
            (sgn * 0.115, front_y(1.430, sgn * 0.09) - 0.022, 1.425),
            (sgn * 0.067, front_y(1.392, sgn * 0.055) - 0.020, 1.390),
            (sgn * 0.030, by - 0.004, bz + 0.028),
        ]
        chain("ChestChain" + side, pts, m["brass_hi"], major=0.0085, minor=0.0026,
              spacing=0.027, major_seg=8, minor_seg=3)


# ---------------------------------------------------------------------------
# Arms and hands
# ---------------------------------------------------------------------------


def _sleeve(tag, sh, el, wr, m):
    ellipsoid("Shoulder" + tag, (0.064, 0.066, 0.070), tuple(sh), m["coat"], segs=12, rings=5)
    limb("UpperSleeve" + tag, tuple(sh), tuple(el), 0.058, 0.060, m["coat"], segs=12)
    ellipsoid("Elbow" + tag, (0.060, 0.062, 0.064), tuple(el), m["coat"], segs=12, rings=4)
    d = (wr - el).normalized()
    limb("ForeSleeve" + tag, tuple(el), tuple(wr - d * 0.020), 0.058, 0.047, m["coat"], segs=12)
    limb("Cuff" + tag, tuple(wr - d * 0.075), tuple(wr + d * 0.020), 0.044, 0.058,
         m["coat_light"], segs=12)
    cuff("CuffBand" + tag, wr - d * 0.052, d, 0.049, 0.0065, m["brass"],
         major_seg=12, minor_seg=4)
    cuff("CuffBand2" + tag, wr + d * 0.014, d, 0.058, 0.0048, m["brass_dark"],
         major_seg=12, minor_seg=4)
    axis = d.cross(Vector((0, 1, 0))).normalized()
    for k, off in enumerate((-0.068, -0.030)):
        p = wr + d * off
        ellipsoid("CuffButton%s%d" % (tag, k), (0.008, 0.008, 0.007),
                  tuple(p + axis * 0.050 + Vector((0, 0, 0.012))), m["brass_hi"],
                  segs=6, rings=3)
    # brass piping seam along the outer side of the sleeve
    out = axis * (1.0 if tag == "L" else -1.0)
    tube("SleeveSeam" + tag, [
        tuple(sh + out * 0.060 + Vector((0, -0.035, 0.015))),
        tuple((sh + el) * 0.5 + out * 0.058 + Vector((0, -0.030, 0.004))),
        tuple(el + out * 0.060 + Vector((0, -0.026, 0.000))),
        tuple(el.lerp(wr, 0.55) + out * 0.056 + Vector((0, -0.020, 0.000))),
        tuple(wr - d * 0.060 + out * 0.048 + Vector((0, 0, 0.010))),
    ], 0.0034, m["brass_dark"], sides=5)


def build_arms(m):
    shL, elL, wrL, paL = ARM_L["shoulder"], ARM_L["elbow"], ARM_L["wrist"], ARM_L["palm"]
    _sleeve("L", shL, elL, wrL, m)
    # ---- left hand grips the vertical shaft of the neural mirror ----
    limb("HandWristL", tuple(wrL), tuple(paL), 0.026, 0.023, m["skin"], segs=9)
    ellipsoid("HandPalmL", (0.030, 0.030, 0.030), tuple(paL + Vector((0.010, 0.006, 0.002))),
              m["skin"], segs=10, rings=4)
    for i, t in enumerate((-0.036, -0.014, 0.008, 0.030)):
        c = MIRROR_GRIP + MIRROR_AXIS * t
        cuff("HandFingerL%d" % i, tuple(c), tuple(MIRROR_AXIS), 0.0268, 0.0070, m["skin"],
             major_seg=12, minor_seg=5)
        knuckle = c + Vector((0.022, 0.010, 0.0))
        ellipsoid("HandKnuckleL%d" % i, (0.0085, 0.0095, 0.0095), tuple(knuckle), m["skin"],
                  segs=8, rings=3)
    leaf("HandThumbL", tuple(paL + Vector((0.018, -0.008, 0.020))),
         tuple(MIRROR_GRIP + Vector((0.006, -0.020, 0.048))), 0.019, 0.015, m["skin"],
         normal=(0.3, -1, 0.3))

    shR, elR, wrR, paR = ARM_R["shoulder"], ARM_R["elbow"], ARM_R["wrist"], ARM_R["palm"]
    _sleeve("R", shR, elR, wrR, m)
    # ---- right hand rests on the dynamo, fingers draped over its top front edge ----
    limb("HandWristR", tuple(wrR), tuple(paR), 0.026, 0.023, m["skin"], segs=9)
    ellipsoid("HandPalmR", (0.036, 0.032, 0.019), tuple(paR), m["skin"], segs=10, rings=4,
              rot=(math.radians(-12), 0, math.radians(8)))
    for i, xoff in enumerate((-0.026, -0.009, 0.008, 0.025)):
        base = paR + Vector((xoff, -0.019, -0.006))
        mid = base + Vector((0.0, -0.023, -0.010))
        tip = mid + Vector((0.0, -0.005, -0.027))
        limb("HandFingerRA%d" % i, tuple(base), tuple(mid), 0.0088, 0.0080, m["skin"], segs=8)
        limb("HandFingerRB%d" % i, tuple(mid), tuple(tip), 0.0080, 0.0066, m["skin"], segs=8)
    leaf("HandThumbR", tuple(paR + Vector((0.030, 0.002, -0.002))),
         tuple(paR + Vector((0.040, -0.036, -0.034))), 0.019, 0.015, m["skin"],
         normal=(0.7, -0.6, 0.3))


# ---------------------------------------------------------------------------
# Neck, high stock
# ---------------------------------------------------------------------------


def build_neck(m):
    limb("Neck", (0.0, 0.008, 1.455), (0.0, -0.022, 1.650), 0.050, 0.042, m["skin"], segs=12)
    ellipsoid("Throat", (0.023, 0.020, 0.028), (0.0, -0.030, 1.590), m["skin"], segs=10, rings=4)
    loft("Stock", [
        (1.520, 0.060, 0.058, 0.0, 0.006, 0.95),
        (1.555, 0.062, 0.060, 0.0, 0.000, 0.95),
        (1.595, 0.060, 0.058, 0.0, -0.006, 0.95),
        (1.628, 0.053, 0.052, 0.0, -0.012, 0.95),
        (1.650, 0.045, 0.045, 0.0, -0.014, 0.95),
    ], m["coat"], segs=18, e=0.95)
    cuff("StockFold", (0.0, 0.0, 1.556), (0, 0, 1), 0.0615, 0.0040, m["coat_light"],
         major_seg=18, minor_seg=3)
    ellipsoid("StockPin", (0.010, 0.006, 0.010), (0.0, -0.067, 1.575), m["brass_hi"],
              segs=8, rings=3)
    ellipsoid("StockPinGem", (0.0048, 0.0030, 0.0048), (0.0, -0.0715, 1.575), m["cyan"],
              segs=7, rings=3)


# ---------------------------------------------------------------------------
# Head: gaunt elderly physician-scientist (head-local; face = -Y; then placed)
# ---------------------------------------------------------------------------


def _head_m():
    return (Matrix.Translation(HEAD_CENTER)
            @ Matrix.Rotation(HEAD_YAW, 4, "Z")
            @ Matrix.Rotation(HEAD_ROLL, 4, "Y")
            @ Matrix.Rotation(HEAD_NOD, 4, "X")
            @ Matrix.Scale(1.09, 4))


def build_head(m):
    start = len(_ACTIVE.objects)

    # ---- gaunt skull volumes ----
    ellipsoid("Cranium", (0.070, 0.082, 0.086), (0.0, 0.010, 0.028), m["skin"], segs=18, rings=8)
    ellipsoid("FaceMass", (0.050, 0.052, 0.062), (0.0, -0.032, -0.004), m["skin"], segs=16, rings=7)
    ellipsoid("Jaw", (0.040, 0.045, 0.046), (0.0, -0.028, -0.058), m["skin"], segs=14, rings=6)
    ellipsoid("Chin", (0.023, 0.015, 0.013), (0.0, -0.045, -0.092), m["skin"], segs=12, rings=5)

    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("Cheekbone" + side, (sgn * 0.047, -0.046, 0.006), (sgn * 0.026, -0.067, -0.008),
             0.020, 0.016, m["skin"], normal=(sgn * 0.5, -1, 0.2))
        ellipsoid("CheekHollow" + side, (0.0085, 0.0050, 0.019), (sgn * 0.034, -0.0615, -0.030),
                  m["skin_shadow"], segs=10, rings=4)
        ellipsoid("TempleHollow" + side, (0.008, 0.015, 0.021), (sgn * 0.0585, -0.026, 0.050),
                  m["skin_shadow"], segs=10, rings=4)
        ellipsoid("Ear" + side, (0.010, 0.020, 0.030), (sgn * 0.0705, 0.002, 0.010),
                  m["skin"], segs=10, rings=5)
        ellipsoid("EarInset" + side, (0.0045, 0.0095, 0.016), (sgn * 0.0745, -0.002, 0.010),
                  m["skin_shadow"], segs=8, rings=4)
        ellipsoid("EarLobe" + side, (0.0075, 0.009, 0.010), (sgn * 0.0705, -0.004, -0.018),
                  m["skin"], segs=8, rings=3)
        leaf("JawLine" + side, (sgn * 0.018, -0.070, -0.088), (sgn * 0.044, -0.034, -0.048),
             0.020, 0.018, m["skin"], normal=(sgn * 0.6, -0.7, 0.1))

    # ---- brow, deep sockets, pale eyes, lower lids, crows feet ----
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("BrowRidge" + side, (sgn * 0.007, -0.082, 0.031), (sgn * 0.050, -0.064, 0.035),
             0.020, 0.019, m["skin"], normal=(0, -1, 0.2))
        leaf("Eyebrow" + side, (sgn * 0.010, -0.0875, 0.0305), (sgn * 0.052, -0.0695, 0.0335),
             0.0135, 0.0135, m["hair"], normal=(0, -1, 0.25))
        ellipsoid("EyeSocket" + side, (0.017, 0.0075, 0.0125), (sgn * 0.0305, -0.0700, 0.0105),
                  m["skin_shadow"], segs=10, rings=4)
        ellipsoid("Sclera" + side, (0.0125, 0.0075, 0.0094), (sgn * 0.0305, -0.0738, 0.0105),
                  m["eye_white"], segs=12, rings=5)
        ellipsoid("Iris" + side, (0.0058, 0.0024, 0.0058), (sgn * 0.0305, -0.0804, 0.0105),
                  m["iris"], segs=10, rings=4)
        ellipsoid("Pupil" + side, (0.0025, 0.0013, 0.0025), (sgn * 0.0305, -0.0821, 0.0105),
                  m["pupil"], segs=8, rings=3)
        leaf("UpperLid" + side, (sgn * 0.014, -0.0815, 0.0200), (sgn * 0.047, -0.0700, 0.0168),
             0.0130, 0.0120, m["skin"], normal=(0, -1, 0.3))
        leaf("LashLine" + side, (sgn * 0.016, -0.0835, 0.0172), (sgn * 0.045, -0.0735, 0.0142),
             0.0032, 0.0050, m["pupil"], normal=(0, -1, 0.2))
        leaf("LowerLid" + side, (sgn * 0.017, -0.0790, 0.0015), (sgn * 0.045, -0.0695, 0.0030),
             0.0055, 0.0065, m["skin"], normal=(0, -1, 0.15))
        leaf("EyeBag" + side, (sgn * 0.018, -0.0795, -0.0035), (sgn * 0.046, -0.0700, -0.0020),
             0.0050, 0.0060, m["skin_shadow"], normal=(0, -1, 0.1))
        leaf("CrowFootA" + side, (sgn * 0.047, -0.066, 0.012), (sgn * 0.057, -0.057, 0.020),
             0.0028, 0.0042, m["skin_shadow"], normal=(sgn * 0.3, -1, 0.1))
        leaf("CrowFootB" + side, (sgn * 0.048, -0.064, 0.010), (sgn * 0.059, -0.054, 0.008),
             0.0028, 0.0042, m["skin_shadow"], normal=(sgn * 0.3, -1, 0.1))

    # ---- strong aquiline nose ----
    leaf("NoseBridge", (0.0, -0.079, 0.032), (0.0, -0.102, -0.004), 0.017, 0.021,
         m["skin"], normal=(0, -1, 0.15))
    ellipsoid("NoseHump", (0.0105, 0.0125, 0.0125), (0.0, -0.094, 0.020), m["skin"],
              segs=10, rings=4)
    leaf("NoseTip", (0.0, -0.100, -0.004), (0.0, -0.128, -0.031), 0.023, 0.027,
         m["skin"], normal=(0, -1, 0.1))
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("NoseWing" + side, (0.0078, 0.0105, 0.0080), (sgn * 0.0098, -0.108, -0.030),
                  m["skin"], segs=9, rings=4)
        ellipsoid("Nostril" + side, (0.0042, 0.0048, 0.0032), (sgn * 0.0068, -0.1145, -0.0355),
                  m["skin_shadow"], segs=8, rings=3)

    # ---- thin closed mouth, nasolabial folds, chin ----
    leaf("MouthLine", (-0.021, -0.0735, -0.053), (0.021, -0.0735, -0.053), 0.0046, 0.0075,
         m["skin_shadow"], normal=(0, -1, 0))
    leaf("UpperLip", (-0.014, -0.0770, -0.0475), (0.014, -0.0770, -0.0475), 0.0052, 0.0075,
         m["skin"], normal=(0, -1, 0.15))
    ellipsoid("LowerLip", (0.0135, 0.0060, 0.0048), (0.0, -0.0738, -0.0590), m["skin"],
              segs=10, rings=4)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("MouthCorner" + side, (0.0030, 0.0040, 0.0035), (sgn * 0.0215, -0.0710, -0.0558),
                  m["skin_shadow"], segs=6, rings=3)
        leaf("Nasolabial" + side, (sgn * 0.016, -0.0795, -0.031), (sgn * 0.027, -0.0705, -0.055),
             0.0034, 0.0055, m["skin_shadow"], normal=(sgn * 0.4, -1, 0))
        leaf("Marionette" + side, (sgn * 0.023, -0.0695, -0.060), (sgn * 0.027, -0.0635, -0.080),
             0.0030, 0.0045, m["skin_shadow"], normal=(sgn * 0.4, -1, 0))
    leaf("ChinCrease", (-0.015, -0.0710, -0.0765), (0.015, -0.0710, -0.0765), 0.0040, 0.0060,
         m["skin_shadow"], normal=(0, -1, 0.1))

    # ---- forehead lines, glabella furrows, age spots ----
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("ForeheadLineA" + side, (sgn * 0.004, -0.0690, 0.0555), (sgn * 0.030, -0.0605, 0.0570),
             0.0035, 0.0050, m["skin_shadow"], normal=(0, -1, 0.3))
        leaf("ForeheadLineB" + side, (sgn * 0.004, -0.0655, 0.0655), (sgn * 0.028, -0.0570, 0.0670),
             0.0032, 0.0045, m["skin_shadow"], normal=(0, -1, 0.3))
        ellipsoid("GlabellaLine" + side, (0.0018, 0.0045, 0.0085), (sgn * 0.0040, -0.0790, 0.028),
                  m["skin_shadow"], segs=6, rings=3)
        ellipsoid("AgeSpot" + side, (0.0070, 0.0030, 0.0080), (sgn * 0.049, -0.047, 0.039),
                  m["skin_shadow"], segs=8, rings=3)
    ellipsoid("AgeSpotCheek", (0.0055, 0.0028, 0.0055), (-0.039, -0.058, -0.014),
              m["skin_shadow"], segs=8, rings=3)

    # ---- swept-back grey hair, sideburns, goatee, moustache ----
    ellipsoid("HairCap", (0.0745, 0.082, 0.047), (0.0, 0.030, 0.094), m["hair"], segs=18, rings=6)
    ellipsoid("HairBack", (0.067, 0.044, 0.072), (0.0, 0.060, 0.030), m["hair"], segs=16, rings=6)
    for sgn, side in ((1, "L"), (-1, "R")):
        ellipsoid("HairSide" + side, (0.019, 0.044, 0.038), (sgn * 0.0625, 0.040, 0.050),
                  m["hair"], segs=12, rings=4)
        leaf("Sideburn" + side, (sgn * 0.0675, -0.004, 0.048), (sgn * 0.0630, -0.017, -0.020),
             0.014, 0.010, m["hair"], normal=(sgn * 0.8, -0.5, 0.1))
    for nm, b, tp, w, th, mat in (
        ("A", (0.0, -0.046, 0.088), (0.003, 0.066, 0.126), 0.030, 0.014, m["hair_light"]),
        ("B1", (0.024, -0.042, 0.086), (0.031, 0.070, 0.116), 0.026, 0.014, m["hair"]),
        ("B2", (-0.024, -0.042, 0.086), (-0.031, 0.070, 0.116), 0.026, 0.014, m["hair"]),
        ("C1", (0.046, -0.028, 0.080), (0.053, 0.064, 0.090), 0.024, 0.014, m["hair_light"]),
        ("C2", (-0.046, -0.028, 0.080), (-0.053, 0.064, 0.090), 0.024, 0.014, m["hair_light"]),
        ("D1", (0.063, -0.008, 0.068), (0.062, 0.056, 0.052), 0.020, 0.013, m["hair"]),
        ("D2", (-0.063, -0.008, 0.068), (-0.062, 0.056, 0.052), 0.020, 0.013, m["hair"]),
    ):
        leaf("HairSweep" + nm, b, tp, w, th, mat, normal=(0.0, -0.35, 1.0))
    leaf("Forelock", (0.008, -0.054, 0.090), (0.020, -0.042, 0.124), 0.026, 0.016,
         m["hair_light"], normal=(0, -0.7, 0.7))
    leaf("TempleLockL", (0.066, -0.024, 0.076), (0.074, -0.030, 0.008), 0.016, 0.012,
         m["hair"], normal=(0.6, -0.8, 0.2))
    for sgn, side in ((1, "L"), (-1, "R")):
        leaf("Moustache" + side, (sgn * 0.004, -0.083, -0.0445), (sgn * 0.029, -0.075, -0.0505),
             0.011, 0.009, m["hair"], normal=(0, -1, 0.1))

    # place the head on the neck: slight nod, small turn toward the camera
    _xform_from(start, _head_m())


# ---------------------------------------------------------------------------
# Brass headband with a blue brow cabochon and the temple mirror / lens
# ---------------------------------------------------------------------------


def build_headband(m):
    start = len(_ACTIVE.objects)
    wrap_sheet("Headband", [
        (0.058, 0.0750, 0.0745, 0.010),
        (0.072, 0.0760, 0.0755, 0.010),
        (0.086, 0.0740, 0.0725, 0.010),
    ], -102.0, 102.0, 15, 0.006, m["brass"], bulge=1.0)
    pts = []
    for i in range(17):
        a = math.radians(102.0 + (258.0 - 102.0) * i / 16)
        pts.append((0.0790 * math.sin(a), 0.012 - 0.0930 * math.cos(a), 0.072))
    tube("HeadbandRear", pts, 0.0060, m["brass"], sides=6)
    box("HeadbandCrest", (0.042, 0.016, 0.038), (0.0, -0.0705, 0.072), m["brass_dark"], bevel=0.006)
    torus("HeadbandCrestRim", 0.0145, 0.0035, m["brass_hi"], loc=(0.0, -0.0795, 0.072),
          rot=(math.radians(90), 0, 0), major_seg=16, minor_seg=4)
    ellipsoid("HeadbandCrestGem", (0.0115, 0.0055, 0.0115), (0.0, -0.0795, 0.072),
              m["cyan"], segs=10, rings=4)
    _xform_from(start, _head_m())


def build_temple_lens(m):
    start = len(_ACTIVE.objects)
    torus("TempleLensBezel", 0.033, 0.0055, m["brass_hi"], rot=(math.radians(90), 0, 0),
          major_seg=24, minor_seg=6)
    revolve("TempleLensDish", [
        (0.0, 0.004), (0.026, 0.003), (0.030, 0.000), (0.030, -0.010), (0.022, -0.015),
        (0.008, -0.018), (0.0, -0.019),
    ], m["brass_dark"], segs=24, rot=(math.radians(90), 0, 0))
    ellipsoid("TempleLensGlass", (0.0285, 0.0040, 0.0285), (0.0, -0.002, 0.0),
              m["glass_blue"], segs=20, rings=5)
    torus("TempleLensRing", 0.018, 0.0022, m["brass"], loc=(0.0, -0.0060, 0.0),
          rot=(math.radians(90), 0, 0), major_seg=18, minor_seg=4)
    ellipsoid("TempleLensGlint", (0.0085, 0.0022, 0.0045), (0.009, -0.0065, 0.010),
              m["cyan_bright"], segs=8, rings=3, rot=(0, math.radians(-30), 0))
    box("TempleLensHinge", (0.026, 0.022, 0.030), (-0.036, 0.006, -0.004), m["brass_dark"],
        bevel=0.005)
    ellipsoid("TempleLensScrew", (0.006, 0.006, 0.006), (-0.036, -0.006, -0.004),
              m["brass_hi"], segs=8, rings=3)
    M = (Matrix.Translation((0.0800, 0.000, 0.084))
         @ Matrix.Rotation(math.radians(64.0), 4, "Z")
         @ Matrix.Rotation(math.radians(-10.0), 4, "X"))
    _xform_from(start, _head_m() @ M)


def build_spectacles(m):
    start = len(_ACTIVE.objects)
    for sgn, side in ((1, "L"), (-1, "R")):
        torus("SpectacleRim" + side, 0.0255, 0.0028, m["brass_hi"],
              loc=(sgn * 0.0305, -0.0955, 0.0105), rot=(math.radians(90), 0, 0),
              major_seg=20, minor_seg=5)
        ellipsoid("SpectacleLens" + side, (0.0235, 0.0013, 0.0235),
                  (sgn * 0.0305, -0.0955, 0.0105), m["lens"], segs=18, rings=4)
        ellipsoid("SpectaclePad" + side, (0.0030, 0.0050, 0.0070),
                  (sgn * 0.0105, -0.0910, -0.0020), m["brass_dark"], segs=7, rings=3)
        tube("SpectacleTemple" + side, [
            (sgn * 0.0560, -0.0935, 0.0135), (sgn * 0.0700, -0.0700, 0.0150),
            (sgn * 0.0770, -0.0300, 0.0160), (sgn * 0.0770, 0.0100, 0.0130),
            (sgn * 0.0745, 0.0330, 0.0040),
        ], 0.0022, m["brass_hi"], sides=5)
    tube("SpectacleBridge", [
        (-0.0060, -0.0958, 0.0140), (-0.0030, -0.0985, 0.0170), (0.0, -0.0992, 0.0180),
        (0.0030, -0.0985, 0.0170), (0.0060, -0.0958, 0.0140),
    ], 0.0025, m["brass_hi"], sides=5)
    _xform_from(start, _head_m())


# ---------------------------------------------------------------------------
# Neural mirror: brass-rimmed blue glass disc with a glowing mind-network on a shaft
# ---------------------------------------------------------------------------


def build_neural_mirror(m):
    start = len(_ACTIVE.objects)
    RX = (math.radians(90), 0, 0)

    torus("MirrorRim", 0.176, 0.011, m["brass"], rot=RX, major_seg=36, minor_seg=8)
    torus("MirrorRimInner", 0.160, 0.0045, m["brass_hi"], loc=(0, -0.004, 0), rot=RX,
          major_seg=36, minor_seg=6)

    # blue glass disc (domed front, flat back), lathe axis +Z -> rotated to face -Y
    revolve("MirrorGlass", [
        (0.0, 0.012), (0.060, 0.011), (0.120, 0.007), (0.156, 0.001), (0.160, -0.004),
        (0.150, -0.010), (0.060, -0.013), (0.0, -0.014),
    ], m["glass_blue"], segs=36, rot=RX)

    # textured gilded brass backing disc (also visible from behind)
    back = revolve("MirrorBack", [
        (0.0, -0.014), (0.100, -0.016), (0.165, -0.020), (0.173, -0.026),
        (0.166, -0.034), (0.090, -0.040), (0.0, -0.042),
    ], m["brass_tex"], segs=32, rot=RX)
    uv_planar(back, "x", "y")

    # rear hub / mount boss and the vertical shaft
    revolve("MirrorBoss", [
        (0.0, -0.040), (0.050, -0.040), (0.057, -0.050), (0.048, -0.062),
        (0.022, -0.068), (0.0, -0.070),
    ], m["brass_dark"], segs=20, rot=RX)
    ellipsoid("MirrorKnuckle", (0.032, 0.030, 0.028), (0.0, 0.0, -0.196), m["brass"],
              segs=14, rings=5)
    cuff("MirrorKnuckleBand", (0.0, 0.0, -0.196), (0, 0, 1), 0.033, 0.0050, m["brass_hi"],
         major_seg=16, minor_seg=4)

    limb("MirrorShaft", (0.0, 0.0, -0.205), (0.0, 0.0, -0.500), 0.0140, 0.0190,
         m["brass_dark"], segs=10)
    limb("MirrorGrip", (0.0, 0.0, -0.272), (0.0, 0.0, -0.348), 0.0185, 0.0185,
         m["leather"], segs=12)
    cuff("MirrorGripTop", (0.0, 0.0, -0.270), (0, 0, 1), 0.0185, 0.0055, m["brass_hi"],
         major_seg=14, minor_seg=4)
    cuff("MirrorGripLow", (0.0, 0.0, -0.350), (0, 0, 1), 0.0185, 0.0055, m["brass_hi"],
         major_seg=14, minor_seg=4)
    cuff("MirrorShaftBand", (0.0, 0.0, -0.420), (0, 0, 1), 0.0200, 0.0050, m["brass"],
         major_seg=14, minor_seg=4)
    ellipsoid("MirrorFinial", (0.026, 0.026, 0.024), (0.0, 0.0, -0.512), m["brass"],
              segs=12, rings=4)
    ellipsoid("MirrorFinialGem", (0.010, 0.010, 0.010), (0.0, 0.0, -0.534), m["cyan"],
              segs=8, rings=3)

    # rim rivets / gem studs
    for i in range(4):
        a = 2.0 * math.pi * (i + 0.5) / 4
        ellipsoid("MirrorRivet%d" % i, (0.0075, 0.0060, 0.0075),
                  (0.176 * math.cos(a), -0.0105, 0.176 * math.sin(a)), m["brass_hi"],
                  segs=8, rings=3)

    # faint mind-network: nodes, links, concentric neural rings, central hub
    nodes = [
        (-0.098, 0.045, 0.0105), (-0.064, 0.090, 0.0125), (-0.018, 0.105, 0.0115),
        (0.034, 0.098, 0.0135), (0.085, 0.066, 0.0115), (0.108, 0.010, 0.0105),
        (0.092, -0.050, 0.0120), (0.050, -0.092, 0.0115), (-0.010, -0.108, 0.0120),
        (-0.068, -0.086, 0.0130), (-0.106, -0.034, 0.0115), (-0.040, 0.008, 0.0150),
        (0.032, 0.012, 0.0145), (0.000, -0.044, 0.0115), (-0.060, -0.040, 0.0110),
    ]
    edges = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 7), (7, 8), (8, 9),
             (9, 10), (10, 0), (0, 11), (11, 12), (12, 13), (13, 7), (11, 14), (14, 9)]
    for i, (u, v, r) in enumerate(nodes):
        bright = (i in (3, 11, 12, 13, 7))
        ellipsoid("MindNode%d" % i, (r, r * 0.62, r), (u, -0.0115, v),
                  m["cyan_bright"] if bright else m["cyan"], segs=8, rings=3)
    for i, (a, b) in enumerate(edges):
        ua, va, _ = nodes[a]
        ub, vb, _ = nodes[b]
        tube("MindLink%d" % i, [(ua, -0.0085, va),
                                ((ua + ub) * 0.5, -0.0110, (va + vb) * 0.5),
                                (ub, -0.0085, vb)], 0.0021,
             m["cyan"] if i % 3 else m["cyan_bright"], sides=4)
    torus("MindRingOuter", 0.126, 0.0022, m["cyan_dim"], loc=(0, -0.0045, 0), rot=RX,
          major_seg=36, minor_seg=4)
    torus("MindRingMid", 0.086, 0.0018, m["cyan_dim"], loc=(0, -0.0088, 0), rot=RX,
          major_seg=28, minor_seg=4)
    torus("MindRingHub", 0.032, 0.0026, m["cyan"], loc=(0, -0.0125, 0), rot=RX,
          major_seg=20, minor_seg=4)
    ellipsoid("MindHubPupil", (0.0090, 0.0040, 0.0090), (0.0, -0.0145, 0.0),
              m["cyan_bright"], segs=10, rings=4)
    # occasional bright glint on the glass
    ellipsoid("MirrorGlint", (0.010, 0.0020, 0.030), (-0.128, -0.0080, 0.086),
              m["cyan_dim"], segs=8, rings=3, rot=(0, math.radians(35), 0))

    _xform_from(start, MIRROR_M)


# ---------------------------------------------------------------------------
# Brass dial / dynamo device held in the right hand
# ---------------------------------------------------------------------------


def build_dynamo(m):
    start = len(_ACTIVE.objects)
    RX = (math.radians(90), 0, 0)

    box("DynamoCase", (0.190, 0.080, 0.120), (0, 0, 0), m["brass_dark"], bevel=0.012)
    face = box("DynamoFace", (0.172, 0.014, 0.102), (0, -0.040, 0), m["brass_tex"], bevel=0.005)
    uv_planar(face, "x", "z")
    box("DynamoTop", (0.186, 0.074, 0.014), (0, 0, 0.062), m["brass"], bevel=0.004)
    box("DynamoBase", (0.200, 0.086, 0.014), (0, 0, -0.066), m["brass_dark"], bevel=0.004)
    box("DynamoHandle", (0.078, 0.018, 0.018), (0.010, 0.0, 0.079), m["leather_dark"],
        bevel=0.006)

    # main vellum dial
    dc = (-0.046, 0.004)
    torus("DialBezel", 0.036, 0.0060, m["brass_hi"], loc=(dc[0], -0.054, dc[1]), rot=RX,
          major_seg=24, minor_seg=6)
    revolve("DialFace", [(0.0, 0.002), (0.030, 0.002), (0.032, 0.000), (0.032, -0.004),
                         (0.0, -0.004)], m["vellum"], segs=24, loc=(dc[0], -0.052, dc[1]),
            rot=RX)
    for i in range(6):
        a = 2.0 * math.pi * i / 6
        r0, r1 = 0.018, 0.029
        leaf("DialTick%d" % i, (dc[0] + r0 * math.cos(a), -0.0570, dc[1] + r0 * math.sin(a)),
             (dc[0] + r1 * math.cos(a), -0.0570, dc[1] + r1 * math.sin(a)), 0.0032, 0.0024,
             m["pupil"] if i % 2 else m["brass_dark"], normal=(0, -1, 0))
    an = math.radians(55.0)
    leaf("DialNeedle", (dc[0], -0.0585, dc[1]),
         (dc[0] + 0.024 * math.cos(an), -0.0585, dc[1] + 0.024 * math.sin(an)), 0.0050, 0.0030,
         m["cyan_bright"], normal=(0, -1, 0))
    ellipsoid("DialHub", (0.0060, 0.0040, 0.0060), (dc[0], -0.060, dc[1]), m["brass_hi"],
              segs=8, rings=3)

    # small cyan gauge
    gc = (0.058, 0.008)
    torus("GaugeBezel", 0.021, 0.0042, m["brass_hi"], loc=(gc[0], -0.054, gc[1]), rot=RX,
          major_seg=18, minor_seg=5)
    revolve("GaugeFace", [(0.0, 0.002), (0.016, 0.002), (0.018, 0.000), (0.018, -0.004),
                          (0.0, -0.004)], m["cyan_dim"], segs=18, loc=(gc[0], -0.052, gc[1]),
            rot=RX)
    leaf("GaugeNeedle", (gc[0], -0.0580, gc[1]),
         (gc[0] + 0.013 * math.cos(-0.5), -0.0580, gc[1] + 0.013 * math.sin(-0.5)), 0.004, 0.0025,
         m["cyan_bright"], normal=(0, -1, 0))

    # glowing indicator gem below the dials
    torus("DynamoGemRim", 0.012, 0.0032, m["brass_hi"], loc=(0.004, -0.049, -0.040), rot=RX,
          major_seg=14, minor_seg=4)
    ellipsoid("DynamoGem", (0.0090, 0.0040, 0.0090), (0.004, -0.051, -0.040), m["cyan_bright"],
              segs=10, rings=3)

    # induction coil on the top-left
    limb("CoilCore", (0.046, 0.008, 0.064), (0.046, 0.008, 0.112), 0.011, 0.011,
         m["brass_dark"], segs=10)
    for i in range(3):
        cuff("CoilRing%d" % i, (0.046, 0.008, 0.084 + 0.011 * i), (0, 0, 1), 0.0190, 0.0048,
             m["brass_hi"] if i == 1 else m["brass"], major_seg=16, minor_seg=4)
    ellipsoid("CoilKnob", (0.0100, 0.0100, 0.0100), (0.046, 0.008, 0.118), m["brass_hi"],
              segs=8, rings=3)
    # two binding posts with cyan beads on the right of the top
    for i, bx in enumerate((0.078, 0.094)):
        limb("DynamoPost%d" % i, (bx, 0.004, 0.066), (bx, 0.004, 0.092), 0.0055, 0.0045,
             m["brass"], segs=8)
        ellipsoid("DynamoPostBead%d" % i, (0.0060, 0.0060, 0.0060), (bx, 0.004, 0.098),
                  m["cyan"], segs=8, rings=3)

    # winding crank on the right side: shaft, arm, knob
    limb("CrankShaft", (0.095, 0.0, 0.014), (0.128, 0.0, 0.014), 0.0060, 0.0055,
         m["brass_hi"], segs=8)
    box("CrankArm", (0.012, 0.016, 0.062), (0.130, 0.0, -0.012), m["brass"], bevel=0.004)
    ellipsoid("CrankKnob", (0.0125, 0.0140, 0.0125), (0.130, -0.014, -0.042), m["brass_hi"],
              segs=10, rings=4)

    _xform_from(start, DYNAMO_M)


def build_medicus():
    global _ACTIVE
    coll = new_collection(COLLECTION)
    mats = make_materials_medicus()
    _ACTIVE = Ctx("MM", coll, mats)
    build_boots(mats)
    build_legs(mats)
    build_coat(mats)
    build_collar(mats)
    build_belt(mats)
    build_hip_kit(mats)
    build_chest(mats)
    build_arms(mats)
    build_neck(mats)
    build_head(mats)
    build_headband(mats)
    build_temple_lens(mats)
    build_spectacles(mats)
    build_neural_mirror(mats)
    build_dynamo(mats)
    bpy.context.view_layer.update()
    return _ACTIVE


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
    col = new_collection("COL_PSY_STUDIO")
    _ACTIVE = Ctx("PSYSTUDIO", col, {})
    floor_mat = _new_material("MAT-PSY-STUDIO-Cyc", (0.007, 0.009, 0.013), 0.12, 0.44)
    cyc = build_cyclorama("Cyc", floor_mat)
    cyc.hide_render = False

    world = bpy.data.worlds.new("PSY-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.006, 0.009, 0.013, 1.0)
        bg.inputs["Strength"].default_value = 0.24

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
    lights["key"] = area("STUDIO-PSY-Key", (-2.5, -3.0, 3.2), 232.0, (1.0, 0.87, 0.74), 2.2)
    lights["fill"] = area("STUDIO-PSY-Fill", (2.9, -2.6, 1.8), 26.0, (0.56, 0.70, 1.0), 3.0)
    lights["rim_warm"] = area("STUDIO-PSY-RimWarm", (2.0, 2.0, 2.9), 400.0, (1.0, 0.70, 0.42), 1.6)
    lights["rim_cool"] = area("STUDIO-PSY-RimCool", (-2.1, 2.0, 2.5), 410.0, (0.32, 0.58, 1.0), 1.6)
    lights["top"] = area("STUDIO-PSY-Top", (0.3, 0.4, 4.4), 50.0, (1.0, 0.90, 0.78), 1.4)
    lights["back"] = area("STUDIO-PSY-Back", (0.0, 2.4, 4.0), 20.0, (0.55, 0.62, 0.85), 2.4)
    # face kicker and a cool mirror bounce
    lights["face"] = area("STUDIO-PSY-Face", (0.85, -1.55, 1.95), 11.0, (0.95, 0.97, 1.0), 1.2)
    lights["glow"] = area("STUDIO-PSY-MirrorGlow", (0.62, -1.35, 1.32), 9.0, (0.42, 0.72, 0.95), 1.2)

    cam_data = bpy.data.cameras.new("STUDIO-PSY-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-PSY-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam
    studio = {"col": col, "ctx": _ACTIVE, "lights": lights, "cam": cam, "cyc": cyc}
    _ACTIVE = prev
    return studio


def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("PSY_REVIEW_GLOW", "CompositorNodeTree")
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
        "face": (0.85, -1.55, 1.95),
        "glow": (0.62, -1.35, 1.32),
    }
    aims = {"face": (0.02, -0.16, 1.70), "glow": (0.24, -0.36, 1.42)}
    for key, obj in studio["lights"].items():
        obj.location = pos[key]
        look_at(obj, aims.get(key, (0.0, 0.0, target_z * 1.05)))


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
# GLB helpers: texture inspection, structural validation, asset extras, round-trip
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
    ex["psychiatristMedicusMentis"] = payload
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
            "meshesWithTexcoord0": len(tc_names), "texcoordMeshes": tc_names[:12],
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
        problems.append("buffer[0].byteLength > BIN chunk")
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


def _group_top(objects, prefixes):
    sel = [o for o in objects if o.name.replace("GEO-PSY-MM-", "").startswith(prefixes)]
    if not sel:
        return None
    return round(max(pt.z for pt in world_points(sel)), 4)


# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------


def main():
    started = time.time()
    scene = reset_scene()
    print("PSYCH_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES))

    ctx = build_medicus()
    bpy.context.view_layer.update()

    lo0, hi0 = object_bounds(ctx.objects)
    raw_height = hi0[2] - lo0[2]
    if not (1.83 <= raw_height <= 1.93):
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
    mat_names = sorted({m.name for o in ctx.objects for m in o.data.materials})
    top_objs = sorted(
        ((max((o.matrix_world @ v.co).z for v in o.data.vertices), o.name) for o in ctx.objects),
        reverse=True)[:10]
    print("MODEL_STATS", json.dumps({
        "asset": ASSET, "objects": len(ctx.objects), "verts": verts, "tris": tris,
        "materials": mat_names, "min": lo, "max": hi,
        "size": [round(hi[i] - lo[i], 4) for i in range(3)], "height": round(height, 4),
    }))
    if abs(lo[2]) > 1e-4:
        raise RuntimeError("grounding check failed: minZ=%r (must be 0.0)" % (lo[2],))
    print("TOP_OBJECTS", [(round(z, 4), n) for z, n in top_objs])

    studio = setup_studio(scene)
    bpy.context.view_layer.update()
    glow_ok = setup_glow(scene)
    print("GLOW_ENABLED", glow_ok)

    audit = maybe_run_audit(ctx.objects, None)
    if audit.get("available"):
        mb = audit["mesh"]
        print("AUDIT_MESH", mb.get("state"), "clean=" + str(mb.get("clean")),
              json.dumps(mb.get("totals", {})), "nonpass=" + str(len(mb.get("nonpassObjects", []))))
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
    tex_info = inspect_texture_embedding(glb_path)
    struct_info = validate_glb_structure(glb_path)
    print("TEXTURE_EMBEDDING", json.dumps(tex_info))
    print("GLB_STRUCTURE", json.dumps(struct_info))

    payload = {
        "asset": ASSET, "title": TITLE, "objects": len(ctx.objects), "triangles": tris,
        "materials": len(mat_names), "heightM": round(height, 4),
        "staticDisplayModel": True, "skeleton": False, "animations": 0, "skins": 0,
        "texturedMaterials": ["MAT-PSY-BrassGilded"],
        "embeddedTexture": "scripts/blender/textures/char_psychiatrist_gilded_bronze.jpg (512x512 JPEG, crop of public/textures/gilded_bronze.jpg)",
        "background": "Psychiatrist - Medicus Mentis, Lex Atlantis: Imperium",
        "sourcePlate": PLATE_REL,
    }
    embed_asset_extras(glb_path, payload)
    glb_check = inspect_glb(glb_path)
    struct_info = validate_glb_structure(glb_path)
    tex_info = inspect_texture_embedding(glb_path)
    glb_sha, glb_bytes = sha256_file(glb_path)
    print("EXPORTED", str(glb_path), glb_bytes, glb_sha, "tris=" + str(glb_check["triangles"]),
          "nodes=" + str(glb_check["nodes"]), "materials=" + str(glb_check["materialCount"]))
    print("GLB_FINAL", json.dumps({"glb_check": glb_check, "structure_ok": struct_info["ok"],
                                   "problems": struct_info["problems"],
                                   "texture_all_embedded": tex_info["allImagesEmbedded"]}))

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
          "worst_ndc=%.3f" % worst, "behind=%d" % behind, "loc", tuple(round(v, 3) for v in cam_loc))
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

    prop_tops = {
        "hairTopZ": _group_top(ctx.objects, ("HairCap", "HairSweep", "Forelock")),
        "mirrorTopZ": _group_top(ctx.objects, ("MirrorRim",)),
        "mirrorBackTopZ": _group_top(ctx.objects, ("MirrorBack",)),
        "templeLensTopZ": _group_top(ctx.objects, ("TempleLensBezel",)),
        "dynamoTopZ": _group_top(ctx.objects, ("CoilKnob",)),
        "collarTopZ": _group_top(ctx.objects, ("Collar",)),
        "overallTopZ": round(height, 4),
    }
    # ---- round-trip import check (destroys the scene, so last) ----
    rt = roundtrip_import(glb_path)
    print("ROUNDTRIP", json.dumps(rt))

    print("PROP_TOPS", json.dumps(prop_tops))

    summary = {
        "asset": ASSET, "title": TITLE, "generator": "scripts/blender/psychiatrist_medicus_mentis.py",
        "blender": bpy.app.version_string, "objects": len(ctx.objects), "vertices": verts,
        "triangles": tris, "materials": mat_names, "materialCount": len(mat_names),
        "heightM": round(height, 4), "min": lo, "max": hi,
        "size": [round(hi[i] - lo[i], 4) for i in range(3)],
        "glb": {"path": GLB_REL, "bytes": glb_bytes, "sha256": glb_sha},
        "glbCheck": glb_check, "textureEmbedding": tex_info, "glbStructure": struct_info,
        "preview": {"path": PREVIEW_REL, "width": PREVIEW_SIZE, "height": PREVIEW_SIZE,
                    "bytes": p_bytes, "sha256": p_sha},
        "audit": audit, "propTops": prop_tops, "roundtrip": rt,
        "sourcePlate": PLATE_REL, "sourceTexture": TEXTURE_SRC_REL,
        "embeddedTextureFile": TEXTURE_REL,
        "topObjects": [{"name": n, "maxZ": round(z, 4)} for z, n in top_objs],
        "seconds": round(time.time() - started, 2),
    }
    print("SUMMARY", json.dumps(summary, ensure_ascii=False))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
