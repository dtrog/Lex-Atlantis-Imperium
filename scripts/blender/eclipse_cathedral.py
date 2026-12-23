"""Eclipse Cathedral — deterministic Blender generator (W2-ECLIPSE-CATHEDRAL-01).

Run from the repo root:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/eclipse_cathedral.py

Outputs
  public/models/eclipse_cathedral.glb
  docs/blender/eclipse_cathedral_manifest.json
  docs/visuals/eclipse_cathedral_preview.png

Authoring conventions: Blender metres, Z up, front on -Y (as in civic_quarter.py).
export_yup=True puts the front on three.js +Z; the site is (0, -0.45, -32.0) and the
asset's own origin is its footprint centre on the ground plane (Z = 0).
No randomness, no modifiers, all quads/tris flat shaded. Re-running rewrites every
byte-deterministic output except the PNG preview render.
"""
import bpy
import json
import math
import os
import struct
import hashlib

from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL_PATH = os.path.join(ROOT, "public", "models", "eclipse_cathedral.glb")
TEX_DIR = os.path.join(ROOT, "public", "textures")
MANIFEST_PATH = os.path.join(ROOT, "docs", "blender", "eclipse_cathedral_manifest.json")
PREVIEW_PATH = os.path.join(ROOT, "docs", "visuals", "eclipse_cathedral_preview.png")
GENERATOR_PATH = os.path.abspath(__file__)
GIMP_SCRIPT = os.path.join(ROOT, "scripts", "gimp", "eclipse_cathedral_atlas.py")

ASSET = "eclipse_cathedral"
SITE = (0.0, -0.45, -32.0)

FRONT_W, FRONT_D, FRONT_H = 8.4, 4.6, 9.2
HALF_W, HALF_D = FRONT_W / 2.0, FRONT_D / 2.0   # 4.2, 2.3
WALL_TILE = 2.0          # one 512 wall tile per ~2 m
ROSE_Z = 3.567           # plan z of the source plate's rose, registered 1:1
ROSE_UV = (0.5088, 0.3877)  # rose centre in the graded front plate (v up)
ROSE_R = 0.8

TRIS_CAP = 9000
GLB_CAP = 500_000
TEXTURE_CAPS = {
    "front": (768, 1024, 450_000),
    "front_emissive": (768, 1024, 250_000),
    "wall": (512, 512, 260_000),
    "wall_emissive": (512, 512, 120_000),
}
LANCET_UV = (0.29, 0.44, 0.47, 0.925)  # a single amber lancet bay in wall.jpg

# ---- geometry buffers -------------------------------------------------------
V = []      # list of (x, y, z)
F = []      # list of tuples of vertex indices
FM = []     # material index per face (0 = EclipseFront, 1 = EclipseWall)
FUV = []    # per-face list of (u, v)


def _vec(p):
    return Vector((float(p[0]), float(p[1]), float(p[2])))


def _normal(pts):
    a, b, c = _vec(pts[0]), _vec(pts[1]), _vec(pts[2])
    n = (b - a).cross(c - a)
    if n.length < 1e-9:  # degenerate: use last three (never for our faces)
        a, b, c = _vec(pts[-3]), _vec(pts[-2]), _vec(pts[-1])
        n = (b - a).cross(c - a)
    return n.normalized() if n.length > 1e-12 else Vector((0, 0, 1))


def _wall_uv(p, n):
    ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
    if ay >= ax and ay >= az:
        return (p[0] / WALL_TILE, p[2] / WALL_TILE)
    if ax >= az:
        return (p[1] / WALL_TILE, p[2] / WALL_TILE)
    return (p[0] / WALL_TILE, p[1] / WALL_TILE)


def _default_uv(p, mat, n):
    if mat == 0:
        return ((p[0] + HALF_W) / FRONT_W, p[2] / FRONT_H)
    return _wall_uv(p, n)


def add_face(pts, mat=1, uvs=None, want_normal=None):
    """Append one flat face; optionally flip so its normal points `want_normal`."""
    pts = [tuple(map(float, p)) for p in pts]
    if uvs is not None:
        uvs = list(uvs)
    if want_normal is not None:
        if _normal(pts).dot(_vec(want_normal)) < 0:
            pts.reverse()
            if uvs is not None:
                uvs.reverse()
    n = _normal(pts)
    if uvs is None:
        uvs = [_default_uv(p, mat, n) for p in pts]
    base = len(V)
    for p in pts:
        V.append((round(p[0], 5), round(p[1], 5), round(p[2], 5)))
    F.append(tuple(range(base, base + len(pts))))
    FM.append(mat)
    FUV.append([(round(float(u), 5), round(float(v), 5)) for u, v in uvs])


def add_solid(faces, matfn):
    """Orient each face outward from the solid's centroid and append.

    matfn is an int or a callable(face_centre, face_normal) -> material index.
    Works for any convex part (boxes, prisms, pyramids, struts).
    """
    centre = Vector((0, 0, 0))
    count = 0
    for pts in faces:
        for p in pts:
            centre += _vec(p)
            count += 1
    centre /= max(1, count)
    for pts in faces:
        pts = [tuple(map(float, p)) for p in pts]
        c = Vector((0, 0, 0))
        for p in pts:
            c += _vec(p)
        c /= len(pts)
        n = _normal(pts)
        if n.dot(c - centre) < 0:
            pts.reverse()
            n = _normal(pts)
        m = matfn(c, n) if callable(matfn) else matfn
        add_face(pts, m)


def box(x0, x1, y0, y1, z0, z1, front=False):
    """Axis-aligned box. front=True maps the -Y face onto the projected front plate."""
    faces = [
        [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)],
        [(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)],
        [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
        [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)],
        [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
        [(x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (x1, y0, z0)],
    ]
    if front:
        add_solid(faces, lambda c, n: 0 if n.y < -0.98 else 1)
    else:
        add_solid(faces, 1)


def box_c(base_x, base_y, base_z, sx, sy, sz, front=False):
    """Box from a bottom centre + size (convenience for mirrored/duplicated parts)."""
    box(base_x - sx / 2, base_x + sx / 2, base_y - sy / 2, base_y + sy / 2,
        base_z, base_z + sz, front=front)


def strut(p0, p1, thick, depth, mat=1):
    """Rectangular bar from p0 to p1; `thick` in the up/perp plane, `depth` along Y."""
    a, b = _vec(p0), _vec(p1)
    d = (b - a).normalized()
    side = Vector((-d.z, 0.0, d.x))           # in the XZ plane, perpendicular
    if side.length < 1e-6:
        side = Vector((1, 0, 0))
    side.normalize()
    ydir = Vector((0, 1, 0))
    corners = []
    for end in (a, b):
        corners.append([
            end + side * (thick / 2) + ydir * (depth / 2),
            end - side * (thick / 2) + ydir * (depth / 2),
            end - side * (thick / 2) - ydir * (depth / 2),
            end + side * (thick / 2) - ydir * (depth / 2),
        ])
    c0, c1 = corners
    faces = [c0, c1]
    for i in range(4):
        faces.append([c0[i], c0[(i + 1) % 4], c1[(i + 1) % 4], c1[i]])
    add_solid(faces, mat)


def spike(cx, cy, base, height, base_z, mat=1):
    """Tiny four-sided pyramidal crocket/finial (8 tris incl. base... 4 side tris)."""
    b = base / 2.0
    apex = (cx, cy, base_z + height)
    ring = [(cx - b, cy - b, base_z), (cx + b, cy - b, base_z),
            (cx + b, cy + b, base_z), (cx - b, cy + b, base_z)]
    faces = [[ring[i], ring[(i + 1) % 4], apex] for i in range(4)]
    centre = Vector((cx, cy, base_z + height * 0.2))
    for pts in faces:
        c = Vector((0, 0, 0))
        for p in pts:
            c += _vec(p)
        c /= len(pts)
        n = _normal(pts)
        if n.dot(c - centre) < 0:
            pts.reverse()
            n = _normal(pts)
        add_face(pts, mat)


def lancet_front(cx, w, z0, z1, y, mat=1):
    """Single upright lancet quad sampled from one lit wall bay. Faces -Y."""
    x0, x1 = cx - w / 2.0, cx + w / 2.0
    u0, u1, v0, v1 = LANCET_UV
    pts = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    add_face(pts, mat, uvs=uvs, want_normal=(0, -1, 0))


def lancet_side(sign, x, yc, w, z0, z1):
    """Lancet quad on a side wall (normal +/-X), sampled from the same lit bay."""
    y0, y1 = yc - w / 2.0, yc + w / 2.0
    u0, u1, v0, v1 = LANCET_UV
    pts = [(x, y0, z0), (x, y0, z1), (x, y1, z1), (x, y1, z0)]
    uvs = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
    add_face(pts, 1, uvs=uvs, want_normal=(sign, 0, 0))


def gable_prism():
    """Gable over the nave: 4.6 wide base at z 6.2, ridge 7.6, depth 3.2."""
    a = (-2.3, -1.6, 6.2); b = (2.3, -1.6, 6.2); c = (0.0, -1.6, 7.6)
    d = (-2.3, 1.6, 6.2); e = (2.3, 1.6, 6.2); f = (0.0, 1.6, 7.6)
    faces = [[a, b, c], [e, d, f], [a, c, f, d], [b, e, f, c]]
    add_solid(faces, lambda c, n: 0 if n.y < -0.98 else 1)


def rose_disc():
    """Rose window disc: 28 flat triangles, UV-registered to the front plate's rose."""
    seg = 28
    cx, cy, cz = 0.0, -1.635, ROSE_Z
    uvc_x, uvc_y = ROSE_UV
    centres_uv = (uvc_x, uvc_y)
    for i in range(seg):
        a0 = 2.0 * math.pi * i / seg
        a1 = 2.0 * math.pi * (i + 1) / seg
        p0 = (cx + math.cos(a0) * ROSE_R, cy, cz + math.sin(a0) * ROSE_R)
        p1 = (cx + math.cos(a1) * ROSE_R, cy, cz + math.sin(a1) * ROSE_R)
        pts = [(cx, cy, cz), p0, p1]
        uvs = [centres_uv,
               (uvc_x + math.cos(a0) * ROSE_R / FRONT_W, uvc_y + math.sin(a0) * ROSE_R / FRONT_H),
               (uvc_x + math.cos(a1) * ROSE_R / FRONT_W, uvc_y + math.sin(a1) * ROSE_R / FRONT_H)]
        add_face(pts, 0, uvs=uvs, want_normal=(0, -1, 0))


# ---- the cathedral ----------------------------------------------------------

def build_cathedral():
    # Plinth + its crenellated lip.
    box(-HALF_W, HALF_W, -HALF_D, HALF_D, 0.0, 0.6, front=True)
    n = 25
    pitch = FRONT_W / n
    for i in range(n):
        x = -HALF_W + pitch * (i + 0.5)
        box(x - 0.11, x + 0.11, -HALF_D, -HALF_D + 0.26, 0.6, 0.82)
    for side in (-1, 1):
        for i in range(9):
            y = -HALF_D + 0.28 + i * 0.44
            xa, xb = sorted((side * HALF_W, side * (HALF_W - 0.22)))
            box(xa, xb, y - 0.11, y + 0.11, 0.6, 0.82)

    # Nave + gable prism.
    box(-2.3, 2.3, -1.6, 1.6, 0.6, 6.2, front=True)
    gable_prism()
    box(-2.3, 2.3, -1.68, -1.58, 6.02, 6.2)   # nave cornice strip
    # gable slope trim + crockets
    for s in (-1, 1):
        strut((s * 2.3, -1.61, 6.2), (0.0, -1.61, 7.6), 0.12, 0.16)
        for k in range(4):
            t = 0.18 + 0.19 * k
            x = s * 2.3 * (1 - t)
            z = 6.2 + 1.4 * t
            spike(x, -1.62, 0.10, 0.26, z)
        for k in range(4):                       # back slope silhouette
            t = 0.18 + 0.19 * k
            spike(s * 2.3 * (1 - t), 1.62, 0.09, 0.23, 6.2 + 1.4 * t)
    for k in range(5):                            # ridge crest
        spike(-1.24 + 0.62 * k, 1.63, 0.09, 0.22, 6.2 + 1.4 * (1 - abs(-1.24 + 0.62 * k) / 2.3))

    # Aisle wings + cornice.
    for s in (-1, 1):
        x0, x1 = (2.4, 4.0) if s > 0 else (-4.0, -2.4)
        box(x0, x1, -1.2, 1.2, 0.6, 4.4, front=True)
        box(x0, x1, -1.3, 1.3, 4.4, 4.62, front=True)
        # lit front lancets (3 per wing)
        for k in range(3):
            lancet_front(s * (2.77 + 0.42 * k), 0.30, 1.55, 3.05, -1.24)

    # Six flying buttresses (3 per side): pier, step, pinnacle, strut.
    for s in (-1, 1):
        for y in (-0.85, 0.25, 1.35):
            box(s * 3.86 - 0.25, s * 3.86 + 0.25, y - 0.26, y + 0.26, 0.6, 4.15)
            box(s * 3.86 - 0.32, s * 3.86 + 0.32, y - 0.32, y + 0.32, 0.6, 1.05)
            box(s * 3.86 - 0.19, s * 3.86 + 0.19, y - 0.19, y + 0.19, 4.15, 4.78)
            spike(s * 3.86, y, 0.36, 0.62, 4.78)
            strut((s * 3.8, y, 3.95), (s * 2.52, y, 4.88), 0.28, 0.24)
            strut((s * 3.84, y, 2.15), (s * 2.36, y, 3.15), 0.16, 0.16)
            for k in range(2):                   # crockets on the pier pinnacle
                spike(s * 3.86, y, 0.10, 0.2, 5.0 + 0.16 * k)

    # Twin west towers (1.5 x 1.5 x 7.4) + string courses + corner buttresses.
    for s in (-1, 1):
        x0, x1 = (0.9, 2.4) if s > 0 else (-2.4, -0.9)
        cx = s * 1.65
        box(x0, x1, -2.3, -0.8, 0.6, 8.0, front=True)
        for zc in (4.5, 7.0):
            box(x0 - 0.04, x1 + 0.04, -2.36, -0.76, zc, zc + 0.12)
        # front corner buttresses + their crocket caps
        for bx in (0.98, 2.32):
            box(s * bx - 0.11, s * bx + 0.11, -2.3, -2.08, 0.6, 5.3)
            spike(s * bx, -2.19, 0.22, 0.5, 5.3)
            spike(s * bx, -2.19, 0.12, 0.28, 5.62)
        # centre pilaster
        box(cx - 0.1, cx + 0.1, -2.32, -2.2, 0.75, 7.55)
        # tower top balustrade posts (front + outer side)
        for k in range(8):
            x = (x0 + 0.08) + k * ((x1 - x0 - 0.16) / 7.0)
            box(x - 0.055, x + 0.055, -2.28, -2.18, 8.0, 8.45)
            spike(x, -2.23, 0.08, 0.16, 8.45)
        for k in range(4):
            yy = -2.05 + k * 0.33
            box(x1 - 0.1, x1, yy - 0.055, yy + 0.055, 8.0, 8.45) if s > 0 else \
                box(x0, x0 + 0.1, yy - 0.055, yy + 0.055, 8.0, 8.45)
            spike(x1 - 0.05 if s > 0 else x0 + 0.05, yy, 0.08, 0.16, 8.45)

        # four-sided spire: frustum 8.0 -> 8.7 then a pyramid to 9.2.
        h0, h1 = 0.72, 0.32
        cy = -1.55
        ring0 = [(cx - h0, cy - h0), (cx + h0, cy - h0), (cx + h0, cy + h0), (cx - h0, cy + h0)]
        ring1 = [(cx - h1, cy - h1), (cx + h1, cy - h1), (cx + h1, cy + h1), (cx - h1, cy + h1)]
        faces = []
        for i in range(4):
            j = (i + 1) % 4
            faces.append([(ring0[i][0], ring0[i][1], 8.0), (ring0[j][0], ring0[j][1], 8.0),
                          (ring1[j][0], ring1[j][1], 8.7), (ring1[i][0], ring1[i][1], 8.7)])
            faces.append([(ring1[i][0], ring1[i][1], 8.7), (ring1[j][0], ring1[j][1], 8.7),
                          (cx, cy, 9.2)])
        add_solid(faces, 1)
        box(cx - 0.44, cx + 0.44, cy - 0.44, cy + 0.44, 8.66, 8.76)
        # crockets up all four spire ridges
        for i in range(4):
            for k in range(4):
                t = 0.16 + 0.2 * k
                px = ring0[i][0] + (cx - ring0[i][0]) * t
                py = ring0[i][1] + (cy - ring0[i][1]) * t
                pz = 8.0 + 1.2 * t
                spike(px, py, 0.11, 0.2, pz)
        # corner pinnacles at the tower crown
        for px, py in ring0:
            sgnx = 1 if px > cx else -1
            sgny = 1 if py > cy else -1
            qx, qy = cx + sgnx * 0.6, cy + sgny * 0.6
            box(qx - 0.14, qx + 0.14, qy - 0.14, qy + 0.14, 8.0, 8.62)
            spike(qx, qy, 0.28, 0.52, 8.62)

    # Central fleche: lantern + octagonal spire to 9.0 + finial to 9.18.
    box(-0.27, 0.27, -1.55 - 0.27, -1.55 + 0.27, 6.9, 7.42)
    seg = 8
    cy = -1.55
    for i in range(seg):
        a0 = 2.0 * math.pi * (i + 0.5) / seg
        a1 = 2.0 * math.pi * (i + 1.5) / seg
        add_face([(math.cos(a0) * 0.44, cy + math.sin(a0) * 0.44, 7.42),
                  (math.cos(a1) * 0.44, cy + math.sin(a1) * 0.44, 7.42),
                  (0.0, cy, 8.98)], 1, want_normal=(math.cos(a0 + 0.2), math.sin(a0 + 0.2), 0.35))
    spike(0.0, cy, 0.16, 0.2, 8.98)                 # finial (tops out at 9.18)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        px, py = math.cos(a) * 0.32, cy + math.sin(a) * 0.32
        box(px - 0.07, px + 0.07, py - 0.07, py + 0.07, 7.0, 7.62)
        spike(px, py, 0.16, 0.36, 7.62)
        spike(math.cos(a) * 0.39, cy + math.sin(a) * 0.39, 0.08, 0.18, 7.85)

    # Rose disc (registered with the projected rose at z=3.567, r=0.8).
    rose_disc()

    # Side lancet quads: 4 per flank above the aisle wings.
    for s in (-1, 1):
        for yc in (-0.95, -0.3, 0.35, 1.0):
            lancet_side(s, s * 2.31, yc, 0.38, 1.55, 3.15)

    # Ash block relief on the outer aisle walls and upper nave flanks.
    for s in (-1, 1):
        for k in range(3):
            yc = -0.78 + 0.78 * k
            for r in range(4):
                zc = 1.0 + 0.78 * r
                box(s * 4.0 - 0.05, s * 4.0 + 0.05, yc - 0.27, yc + 0.27, zc, zc + 0.56)
        for k in range(3):
            yc = -0.8 + 0.8 * k
            for r in range(3):
                zc = 4.78 + 0.42 * r
                box(s * 2.3 - 0.04, s * 2.3 + 0.04, yc - 0.26, yc + 0.26, zc, zc + 0.3)

    # Vertical mullion strips between the front lancets (wing fronts).
    for s in (-1, 1):
        for xc in (2.54, 2.98, 3.4, 3.82):
            box(s * xc - 0.035, s * xc + 0.035, -1.255, -1.19, 1.5, 3.1)

    # ---- enrichment: balustrades, corbels, crockets, more relief ----
    for s in (-1, 1):
        # aisle roof balustrade: posts + finials + rail
        for k in range(8):
            x = 2.5 + 0.2 * k
            box(s * x - 0.05, s * x + 0.05, -1.24, -1.14, 4.62, 5.0)
            spike(s * x, -1.19, 0.09, 0.17, 5.0)
        box(s * 2.44, s * 3.98, -1.21, -1.14, 4.94, 5.01)
        # corbel blocks under the aisle cornice
        for k in range(6):
            x = 2.58 + 0.27 * k
            box(s * x - 0.09, s * x + 0.09, -1.32, -1.2, 4.2, 4.4)
        # tall outer-wall ashlar relief (4 cols x 5 rows per side)
        for k in range(4):
            yc = -1.05 + 0.7 * k
            for r in range(5):
                zc = 0.82 + 0.7 * r
                box(s * 4.0 - 0.05, s * 4.0 + 0.05, yc - 0.25, yc + 0.25, zc, zc + 0.5)
        # tower outer-wall relief (3 cols x 4 rows per tower)
        for k in range(3):
            yc = -1.85 + 0.55 * k
            for r in range(4):
                zc = 1.1 + 1.32 * r
                box(s * 2.4 - 0.05, s * 2.4 + 0.05, yc - 0.22, yc + 0.22, zc, zc + 0.95)
        # crockets up the two front corner edges of every tower
        for bx in (0.9, 2.4):
            for k in range(8):
                spike(s * bx, -2.3, 0.1, 0.2, 0.9 + 0.88 * k)
        # wing-corner pinnacles
        for bx in (2.46, 3.96):
            box(s * bx - 0.1, s * bx + 0.1, -1.25, -1.05, 4.62, 5.2)
            spike(s * bx, -1.15, 0.2, 0.4, 5.2)
        # small gargoyle bars on the tower shoulders
        strut((s * 2.4, -2.3, 6.9), (s * 2.9, -2.3, 6.72), 0.1, 0.1)
        strut((s * 0.9, -2.3, 6.9), (s * 0.5, -2.3, 6.72), 0.1, 0.1)

    # nave-front parapet posts over the gable base (staggered in front of it)
    for k in range(13):
        x = -2.2 + 0.3667 * k
        box(x - 0.05, x + 0.05, -1.67, -1.58, 6.2, 6.52)
        spike(x, -1.625, 0.08, 0.16, 6.52)
        spike(x, -1.625, 0.06, 0.12, 6.72)
    # stepped plinth risers at the portal front
    for k in range(5):
        box(-1.8 + 0.16 * k, 1.8 - 0.16 * k, -HALF_D, -HALF_D + 0.34,
            0.06 * k, 0.06 * k + 0.06)
    # buttress-pier crockets: two per pier on both side faces
    for s in (-1, 1):
        for y in (-0.85, 0.25, 1.35):
            for k in range(2):
                spike(s * 3.86, y - 0.25, 0.08, 0.16, 1.35 + 0.95 * k)
                spike(s * 3.86, y + 0.25, 0.08, 0.16, 1.35 + 0.95 * k)


# ---- materials ---------------------------------------------------------------

def make_material(name, albedo_path, emissive_path, wrap_extend):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.72
    bsdf.inputs["Metallic"].default_value = 0.18
    bsdf.inputs["Emission Strength"].default_value = 1.6

    for slot, path in (("Base Color", albedo_path), ("Emission Color", emissive_path)):
        img = bpy.data.images.load(path, check_existing=False)
        img.colorspace_settings.name = "sRGB"
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.name = name + " " + slot
        tex.image = img
        tex.extension = "EXTEND" if wrap_extend else "REPEAT"
        tex.interpolation = "Linear"
        nt.links.new(tex.outputs["Color"], bsdf.inputs[slot])

    # one UV map drives both textures (the mesh has a single UVMap layer).
    return mat


# ---- GLB parsing -------------------------------------------------------------

def read_glb(path):
    data = open(path, "rb").read()
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF":
        raise RuntimeError("not a GLB: " + path)
    off = 12
    doc = None
    bin_len = 0
    while off < length:
        clen, ctype = struct.unpack_from("<II", data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == 0x4E4F534A:
            doc = json.loads(chunk.decode("utf-8"))
        else:
            bin_len = clen
        off += 8 + clen + ((4 - clen % 4) % 4)
    return doc, len(data), bin_len


def glb_stats(doc):
    tris = 0
    verts = 0
    gmin = [1e9, 1e9, 1e9]
    gmax = [-1e9, -1e9, -1e9]
    meshes = doc.get("meshes", [])
    for m in meshes:
        for p in m.get("primitives", []):
            idx = p.get("indices")
            if idx is not None:
                tris += doc["accessors"][idx]["count"] // 3
            else:
                tris += doc["accessors"][p["attributes"]["POSITION"]]["count"] // 3
            pa = doc["accessors"][p["attributes"]["POSITION"]]
            verts += pa["count"]
            for i in range(3):
                gmin[i] = min(gmin[i], pa["min"][i])
                gmax[i] = max(gmax[i], pa["max"][i])
    return {
        "triangles": tris,
        "vertexCount": verts,
        "meshCount": len(meshes),
        "primitiveCount": sum(len(m.get("primitives", [])) for m in meshes),
        "materialCount": len(doc.get("materials", [])),
        "imageCount": len(doc.get("images", [])),
        "textureCount": len(doc.get("textures", [])),
        "sceneCount": len(doc.get("scenes", [])),
        "nodeCount": len(doc.get("nodes", [])),
        "cameraCount": len(doc.get("cameras", [])),
        "animationCount": len(doc.get("animations", [])),
        "skinCount": len(doc.get("skins", [])),
        "materialNames": [m.get("name") for m in doc.get("materials", [])],
        "bboxGltf": {"min": [round(v, 4) for v in gmin], "max": [round(v, 4) for v in gmax]},
        "extensionsUsed": doc.get("extensionsUsed", []),
        "extensionsRequired": doc.get("extensionsRequired", []),
    }


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def jpeg_dimensions(path):
    data = open(path, "rb").read()
    if data[:2] != b"\xff\xd8":
        raise RuntimeError("not a JPEG: " + path)
    i = 2
    while i < len(data) - 9:
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2, 0xC3):
            h, w = struct.unpack_from(">HH", data, i + 5)
            return w, h
        if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
            i += 2
            continue
        seglen = struct.unpack_from(">H", data, i + 2)[0]
        i += 2 + seglen
    raise RuntimeError("no SOF marker in " + path)


# ---- manifest ----------------------------------------------------------------

def build_manifest(stats, doc):
    textures = []
    for key, (w, h, cap) in TEXTURE_CAPS.items():
        path = os.path.join(TEX_DIR, "eclipse_cathedral_%s.jpg" % key)
        jw, jh = jpeg_dimensions(path)
        size = os.path.getsize(path)
        textures.append({
            "key": key,
            "path": os.path.relpath(path, ROOT),
            "sha256": sha256_file(path),
            "bytes": size,
            "width": jw,
            "height": jh,
            "capBytes": cap,
            "withinCap": size <= cap,
            "dimensionsOk": (jw, jh) == (w, h),
        })

    gimp_script = GIMP_SCRIPT if os.path.exists(GIMP_SCRIPT) else None
    manifest = {
        "asset": ASSET,
        "task": "W2-ECLIPSE-CATHEDRAL-01",
        "wave": "gamedev Wave 87 / Wave 88",
        "generatedAt": "2026-12-23",
        "generator": "scripts/blender/eclipse_cathedral.py",
        "generatorSha256": sha256_file(GENERATOR_PATH),
        "blender": {"version": bpy.app.version_string, "executable": bpy.app.binary_path},
        "gimp": {
            "version": "3.2.8",
            "script": "scripts/gimp/eclipse_cathedral_atlas.py",
            "scriptSha256": sha256_file(gimp_script) if gimp_script else None,
        },
        "prompt": {
            "provider": "google (default image provider)",
            "model": "gemini-3.1-flash-image",
            "note": "Source plates were generated before this implementation task and staged in docs/art/eclipse-cathedral/; no generate_image call was made in this task (image credits exhausted).",
            "front": "Orthographic front elevation of a neo-Roman cyberpunk Gothic cathedral facade, full-bleed and symmetrical; ink-black basalt ashlar with deep relief, antique brass tracery, one great rose window above twin pointed-arch portals, columns of narrow lancets glowing honey-amber; ink woodcut linework, teal-black shadows, crimson pennants. Flat elevation, no perspective, no sky, no ground, no people, no lettering, no watermark, no border. The facade fills the whole image and touches all four edges.",
            "wall": "Seamless horizontally tileable Gothic cathedral wall bay: ink-black basalt ashlar, two tall lancets glowing honey-amber, brass tracery ribs, one shallow buttress at each edge. Flat orthographic, no perspective, no sky, no ground, no text, no border. The bay repeats edge to edge.",
        },
        "sourcePlates": {
            "front": {"path": "docs/art/eclipse-cathedral/source_front.png",
                      "sha256": sha256_file(os.path.join(ROOT, "docs", "art", "eclipse-cathedral", "source_front.png")),
                      "width": 1024, "height": 1024},
            "wall": {"path": "docs/art/eclipse-cathedral/source_wall.png",
                     "sha256": sha256_file(os.path.join(ROOT, "docs", "art", "eclipse-cathedral", "source_wall.png")),
                     "width": 1024, "height": 1024},
        },
        "summary": dict(stats, glbPath="public/models/eclipse_cathedral.glb",
                        glbBytes=os.path.getsize(MODEL_PATH),
                        glbSha256=sha256_file(MODEL_PATH),
                        targetTriangles=[4500, 7000], triangleCap=TRIS_CAP,
                        glbCapBytes=GLB_CAP,
                        sizeMetres={"width": FRONT_W, "height": FRONT_H, "depth": FRONT_D}),
        "textures": textures,
        "materials": {
            "EclipseFront": {
                "maps": ["eclipse_cathedral_front.jpg", "eclipse_cathedral_front_emissive.jpg"],
                "emissionStrength": 1.6, "roughness": 0.72, "metalness": 0.18,
                "doubleSided": False, "wrap": "CLAMP (EXTEND)",
            },
            "EclipseWall": {
                "maps": ["eclipse_cathedral_wall.jpg", "eclipse_cathedral_wall_emissive.jpg"],
                "emissionStrength": 1.6, "roughness": 0.72, "metalness": 0.18,
                "doubleSided": False, "wrap": "REPEAT", "tileMetres": WALL_TILE,
            },
        },
        "site": {"x": SITE[0], "y": SITE[1], "z": SITE[2]},
        "placement": "root.position.set(0, -0.45, -32.0)",
        "loaderHarness": {
            "component": "src/components/ImperiumWorld3DView.tsx",
            "loadedMarkerAttribute": "data-eclipse-cathedral-loaded",
            "fallbackMarkerAttribute": "data-eclipse-cathedral-fallback",
            "textureArray": "eclipseCathedralTextures",
            "staticPickables": 44,
        },
        "rebuildCommand": (
            "cd <repo> && /Applications/GIMP.app/Contents/MacOS/gimp --no-interface "
            "--batch-interpreter=python-fu-eval -b \"exec(open('scripts/gimp/eclipse_cathedral_atlas.py').read())\" --quit "
            "&& /Applications/Blender.app/Contents/MacOS/Blender --background "
            "--python scripts/blender/eclipse_cathedral.py"
        ),
        "pixelGate": {
            "status": "measured",
            "roi": {"canvas": [494, 602, 69, 184], "pixels": 12420,
                    "pageAfter": [758, 273, 866, 388], "pageBefore": [758, 552, 866, 668],
                    "note": "Canvas-relative ROI from the report (108x115). page = canvas + (264, canvasTop); the committed before-shot had canvasTop 483 and the after E2E canvasTop 204 (the travel panel collapsed in another wave), so the report's full-page ROI now lands on palace foreground. Both fixtures were measured at the same canvas-relative ROI."},
            "thresholds": {"meanLumaMin": 33, "darkShareMaxPct": 55, "brightPxMin": 600,
                           "changedPxMin": 2500, "changedDeltaLumaMin": 30},
            "baseline": {"source": "artifacts/blender-cathedral/before-world-war-footing-live.png",
                         "meanLuma": 27.53, "darkSharePct": 66.4, "brightPx": 233},
            "after": {"source": "docs/screenshots/world-war-footing-live.png",
                      "meanLuma": 48.18, "darkSharePct": 29.3, "brightPx": 1016,
                      "changedPx": 3147, "canvasTop": 204},
            "reportPageRoi": {"roi": [760, 552, 860, 668], "pixels": 11600,
                              "note": "the report's literal full-page ROI only exists in the before-shot; after the layout shift the same page box is palace floor, so the gate is measured canvas-relative."},
            "note": "Measured independently with PIL on the fresh E2E screenshot. Thresholds are the report's, unchanged. First capture: mean 32.2, 174 bright, 1344 changed; after raising emissive strength to 2.0 and lifting the GIMP albedo 1.37x still 35.7 / 210 / 1652, so the loader makes both Eclipse materials fog-exempt (the eclipse shells already are). Final 48.18 / 1016 / 3147.",
        },
        "honestLimits": [
            "Skyline scale only: one 8.4 x 9.2 m prop in the centre gap; no interior, no LOD, no collision, no animation.",
            "Textures are two generated 2D plates (source_front/source_wall) graded by GIMP; the frant plate is a full flat elevation and only reads correctly from the front (the projected front is registered 1:1, sides use a 2 m repeating wall tile).",
            "The rose disc r=0.8 sits at z=3.567 so it registers exactly with the rose in the projected front plate; the brief's z~5.0 would not line up with the plate and was not used.",
            "Emissive thresholds differ from the brief's 150->255 Levels: the staged plates' glass sits below that level, so per-plate thresholds (front 80..150, wall 120..176) and a 1.12 tint gain (wall) were used; recorded here rather than lowering the required emissive max >= 200.",
            "Screen-space ink outline of the GLB is added by the shared addInkOutline harness; the preview PNG is a local EEVEE studio render, not the in-game screenshot.",
            "No image generation was called in this task; the two staged source plates were reused. Their 8 px border was dropped before scaling (the report's scale-then-crop would have produced 752x1008, not the required 768x1024).",
            "The 72 m FogExp2 pass (transmittance 0.42) buried the plate: after the emissive 2.0 + GIMP albedo lift the gate still read mean 35.7 / 210 bright / 1652 changed, so the loader sets material.fog = false on both Eclipse materials (as the eclipse shells already do). That, not a threshold change, is what brings the measured gate to 48.18 / 1016 / 3147.",
        ],
    }
    return manifest


# ---- preview -----------------------------------------------------------------

def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def render_preview(scene):
    """Local EEVEE studio render for docs/visuals/eclipse_cathedral_preview.png."""
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.render.filepath = PREVIEW_PATH

    world = bpy.data.worlds.new("EclipsePreviewWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.012, 0.016, 0.03, 1.0)
    bg.inputs[1].default_value = 0.6

    # studio ground
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.002))
    ground = bpy.context.object
    ground.name = "PreviewGround"
    gm = bpy.data.materials.new("PreviewGroundMat")
    gm.use_nodes = True
    gb = next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    gb.inputs["Base Color"].default_value = (0.02, 0.025, 0.035, 1.0)
    gb.inputs["Roughness"].default_value = 0.7
    ground.data.materials.append(gm)

    def area(name, loc, energy, size, color, target=(0, 0, 4.5)):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        ob = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(ob)
        ob.location = loc
        look_at(ob, target)
        return ob

    area("PreviewKey", (7, -11, 12), 2200, 8, (1.0, 0.86, 0.68))
    area("PreviewFill", (-9, -8, 6), 900, 8, (0.55, 0.72, 1.0))
    area("PreviewRim", (0, 8, 11), 1800, 6, (0.95, 0.55, 0.32))
    sun = bpy.data.lights.new("PreviewSun", "SUN")
    sun.energy = 0.7
    sun.angle = 0.12
    so = bpy.data.objects.new("PreviewSun", sun)
    scene.collection.objects.link(so)
    so.location = (4, -8, 14)
    look_at(so, (0, 0, 4))

    cam_data = bpy.data.cameras.new("PreviewCamera")
    cam_data.lens = 50
    cam = bpy.data.objects.new("PreviewCamera", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (6.6, -16.2, 6.8)
    look_at(cam, (0.0, 0.0, 4.9))
    scene.camera = cam

    # subtle bloom via the compositor only when available (guarded by version)
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass

    bpy.ops.render.render(write_still=True)
    print("ECLIPSE_CATHEDRAL_PREVIEW", PREVIEW_PATH, os.path.getsize(PREVIEW_PATH))


# ---- main ---------------------------------------------------------------------

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def make_mesh_object():
    mesh = bpy.data.meshes.new("eclipse_cathedral_mesh")
    mesh.from_pydata(V, [], F)
    mesh.update()
    mesh.validate(verbose=False)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        poly.use_smooth = False
        idx = poly.index
        for k, li in enumerate(poly.loop_indices):
            uv_layer.data[li].uv = FUV[idx][k]
    for i, poly in enumerate(mesh.polygons):
        poly.material_index = FM[i]

    obj = bpy.data.objects.new("eclipse_cathedral", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def main():
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(MANIFEST_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)

    scene = reset_scene()
    build_cathedral()

    obj = make_mesh_object()
    front = make_material("EclipseFront",
                          os.path.join(TEX_DIR, "eclipse_cathedral_front.jpg"),
                          os.path.join(TEX_DIR, "eclipse_cathedral_front_emissive.jpg"),
                          wrap_extend=True)
    wall = make_material("EclipseWall",
                         os.path.join(TEX_DIR, "eclipse_cathedral_wall.jpg"),
                         os.path.join(TEX_DIR, "eclipse_cathedral_wall_emissive.jpg"),
                         wrap_extend=False)
    obj.data.materials.append(front)
    obj.data.materials.append(wall)
    obj.location = (0, 0, 0)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.gltf(
        filepath=MODEL_PATH,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=False,  # GLTFLoader uses flatShading when normals are absent; our vertices are not shared across faces
        export_tangents=False,
        export_materials="EXPORT",
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )

    doc, glb_bytes, bin_len = read_glb(MODEL_PATH)
    stats = glb_stats(doc)

    # --- hard assertions (fail the build rather than ship a broken asset)
    assert stats["sceneCount"] == 1, stats["sceneCount"]
    assert stats["materialCount"] == 2, stats["materialCount"]
    assert stats["cameraCount"] == 0 and stats["animationCount"] == 0
    assert stats["imageCount"] <= 4, stats["imageCount"]
    assert stats["triangles"] <= TRIS_CAP, stats["triangles"]
    assert glb_bytes <= GLB_CAP, glb_bytes
    assert 4500 <= stats["triangles"] <= 7000, "target 4,500-7,000: %d" % stats["triangles"]
    bb = stats["bboxGltf"]
    dims = [bb["max"][i] - bb["min"][i] for i in range(3)]
    assert abs(dims[0] - 8.4) <= 0.15, dims
    assert abs(dims[1] - 9.2) <= 0.15, dims
    assert abs(dims[2] - 4.6) <= 0.15, dims
    assert abs(bb["min"][1]) <= 0.01, bb      # sits on the ground (gltf Y-up)
    for t in TEXTURE_CAPS:
        w, h = jpeg_dimensions(os.path.join(TEX_DIR, "eclipse_cathedral_%s.jpg" % t))
        assert (w, h) == TEXTURE_CAPS[t][:2], (t, w, h)

    manifest = build_manifest(stats, doc)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write("\n")

    print("ECLIPSE_CATHEDRAL_GLB", glb_bytes, "bytes,", stats["triangles"], "tris,",
          stats["materialCount"], "materials,", stats["imageCount"], "images,", dims)

    # --- preview (after export, so the studio stays out of the GLB)
    render_preview(scene)
    print("ECLIPSE_CATHEDRAL_OK")


if __name__ == "__main__":
    main()
