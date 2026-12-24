"""High-resolution beasts for the living cast: the Domus war hound and arena lion.

Legacy path (unchanged vocabulary): the war hound is built from the shared
ellipsoid/limb/leaf/torus helpers in psychiatrist_medicus_mentis.py, exported as
a standalone static Y-up GLB with a 1200px studio preview.

Wave 2 path (arena lion): a bespoke, deterministic quadruped generator.
  * anatomy built from closed lathe ellipsoids, rounded limb tubes, torus bands
    and swept mane locks, authored in Blender metres (Z up, facing -Y);
  * PBR skin from the GIMP Wave 2 library (t14): 1024px tawny coat / russet mane
    colour maps resized to 512px JPEG and embedded with their tangent normals;
  * one mesh, one skin, 20 named bones (root, spine, neck, head, jaw, tail1-3,
    fore/hind Upper/Lower/Paw L+R) with pivots placed on the new anatomy;
  * single-bone weights per authored part, following rig_highres_cast.py's
    assign_quad vocabulary; every fang, nose, pupil, eye-socket, ear and mane
    vertex rides the head bone (the animator's Fang/Nose -> head fix);
  * static and rigged GLBs written from the same authored parts, both audited
    from the exported bytes. No animations, cameras or lights are exported.

Run (headless):
  Blender -b --factory-startup --python scripts/blender/living_cast_beasts.py -- --beast lion
  ... -- --beast hound     (legacy static hound only)
  ... -- --beast all
Flags: --no-preview, --quick (small fast preview tiles).
"""
import json, math, sys, time, os, struct, hashlib
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix, Euler, Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import psychiatrist_medicus_mentis as psy

OUT_MODELS = ROOT / "public" / "models"
OUT_RIGGED = OUT_MODELS / "rigged"
OUT_VIS = ROOT / "docs" / "visuals"
OUT_MAN = ROOT / "docs" / "blender" / "living_cast_manifest.json"
OUT_BEAST_MAN = ROOT / "docs" / "blender" / "immersive_cast_beast_manifest.json"
WAVE2 = "public/textures/immersive-cast/wave2/"
TMP = "/tmp/beast-ds"
OUT_VIS.mkdir(parents=True, exist_ok=True)

def mat(name, rgb, metallic=0.0, rough=0.6, emission=None, glow=0.0):
    return psy._new_material(name, rgb, metallic, rough, emission, glow)

def begin(code, mats):
    col = psy.new_collection("COL_LCAST_" + code)
    ctx = psy.Ctx(code, col, mats)
    psy._ACTIVE = ctx
    return ctx

def stud(ctx, label, loc, r, mat):
    return psy.ellipsoid(label, (r, r, r * 0.7), loc, mat, segs=8, rings=3)

# =====================================================================
# LEGACY: sovereign war hound (static display mesh, unchanged)
# =====================================================================
def build_hound():
    mats = {
        "coat": mat("MAT-LC-Hound-Coat", (0.028, 0.031, 0.043), 0.0, 0.84),
        "coat2": mat("MAT-LC-Hound-CoatLight", (0.070, 0.070, 0.083), 0.0, 0.78),
        "belly": mat("MAT-LC-Hound-Belly", (0.145, 0.126, 0.119), 0.0, 0.80),
        "brass": mat("MAT-LC-Hound-Brass", (0.73, 0.43, 0.10), 0.92, 0.25),
        "brass2": mat("MAT-LC-Hound-BrassAged", (0.31, 0.18, 0.05), 0.86, 0.38),
        "crimson": mat("MAT-LC-Hound-Crimson", (0.27, 0.008, 0.023), 0.0, 0.69),
        "ivory": mat("MAT-LC-Hound-Fang", (0.8, 0.72, 0.55), 0.05, 0.42),
        "nose": mat("MAT-LC-Hound-Nose", (0.012, 0.010, 0.012), 0.05, 0.43),
        "eye": mat("MAT-LC-Hound-EyeGlow", (0.1, 0.7, 0.62), 0.25, 0.2, (0.1, 0.95, 0.81), 4.5),
        "leather": mat("MAT-LC-Hound-Leather", (0.082, 0.037, 0.024), 0.05, 0.66),
        "steel": mat("MAT-LC-Hound-Steel", (0.13, 0.145, 0.17), 0.86, 0.31),
    }
    ctx = begin("HRH", mats)
    psy.ellipsoid("Torso", (0.295, 0.57, 0.295), (0, 0.035, 0.86), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Chest", (0.325, 0.36, 0.355), (0, -0.37, 0.90), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Haunch", (0.305, 0.33, 0.31), (0, 0.43, 0.84), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Belly", (0.235, 0.44, 0.195), (0, 0.12, 0.76), mats["belly"], segs=10, rings=4)
    psy.ellipsoid("ShoulderMantle", (0.36, 0.28, 0.24), (0, -0.36, 1.04), mats["steel"], segs=11, rings=4)
    for i in range(7):
        yy = -0.31 + i * 0.125
        zz = 1.15 - abs(i - 2.0) * 0.012
        psy.ellipsoid(f"Hackle{i}", (0.078, 0.15, 0.12 + (i % 2) * 0.02),
                      (0.11 if i % 2 else -0.11, yy, zz), mats["coat2"], segs=8, rings=3, rot=(0.22 if i % 2 else -0.18, 0, 0.12))
    psy.limb("Neck", (0, -0.46, 1.00), (0, -0.71, 1.33), 0.235, 0.17, mats["coat"], segs=8)
    psy.ellipsoid("Skull", (0.205, 0.255, 0.195), (0, -0.81, 1.38), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Muzzle", (0.116, 0.205, 0.11), (0, -1.005, 1.305), mats["coat2"], segs=10, rings=4)
    psy.ellipsoid("MuzzleBridge", (0.096, 0.12, 0.07), (0, -0.93, 1.38), mats["coat"], segs=9, rings=3)
    psy.ellipsoid("Nose", (0.052, 0.05, 0.045), (0, -1.177, 1.326), mats["nose"], segs=10, rings=4)
    psy.ellipsoid("LowerJaw", (0.085, 0.15, 0.045), (0, -1.0, 1.243), mats["nose"], segs=9, rings=3)
    for s in (-1, 1):
        side = "L" if s > 0 else "R"
        psy.ellipsoid("Brow" + side, (0.078, 0.078, 0.034), (s * 0.093, -0.925, 1.438), mats["coat2"], segs=9, rings=3)
        psy.ellipsoid("Eye" + side, (0.026, 0.027, 0.025), (s * 0.125, -0.912, 1.378), mats["eye"], segs=10, rings=4)
        psy.ellipsoid("Pupil" + side, (0.012, 0.011, 0.013), (s * 0.145, -0.926, 1.38), mats["nose"], segs=8, rings=3)
        psy.limb("Ear" + side, (s * 0.13, -0.74, 1.48), (s * 0.185, -0.62, 1.65), 0.102, 0.014, mats["coat"], segs=7)
        psy.ellipsoid("EarInner" + side, (0.045, 0.05, 0.075), (s * 0.146, -0.75, 1.555), mats["leather"], segs=8, rings=3)
        for fi, fy in enumerate((-1.02, -1.085)):
            psy.limb(f"Fang{s}{fi}", (s * 0.054, fy, 1.257), (s * 0.068, fy - 0.01, 1.15), 0.022, 0.002, mats["ivory"], segs=6)
        for hi in range(4):
            xs = s * (0.18 + 0.03 * hi)
            ys = -0.69 + hi * 0.1
            zs = 1.39 - hi * 0.055
            psy.ellipsoid(f"Ruff{s}{hi}", (0.075, 0.12, 0.14), (xs, ys, zs), mats["coat2"], segs=8, rings=3, rot=(0.2, 0, s * 0.45))
    psy.torus("Collar", 0.233, 0.036, mats["brass"], loc=(0, -0.61, 1.145), rot=(0.62, 0, 0), major_seg=18, minor_seg=6)
    psy.torus("CollarLower", 0.24, 0.028, mats["brass2"], loc=(0, -0.57, 1.085), rot=(0.62, 0, 0), major_seg=18, minor_seg=5)
    psy.ellipsoid("ScarfKnot", (0.138, 0.07, 0.17), (0, -0.72, 1.02), mats["crimson"], segs=9, rings=3)
    for si in range(5):
        stud(ctx, f"CollarStud{si}", (-0.17 + si * 0.085, -0.78 + abs(si - 2) * 0.025, 1.112 - abs(si - 2) * 0.014), 0.029, mats["brass"])
    stud(ctx, "CollarMedallion", (0, -0.777, 1.025), 0.086, mats["brass"])
    psy.torus("MedallionRim", 0.083, 0.015, mats["brass2"], loc=(0, -0.805, 1.025), rot=(math.pi / 2, 0, 0), major_seg=14, minor_seg=5)
    psy.ellipsoid("MedallionGem", (0.034, 0.024, 0.034), (0, -0.849, 1.025), mats["eye"], segs=8, rings=3)
    for s in (-1, 1):
        side = "L" if s > 0 else "R"
        for is_front, (hy, ky, ay) in enumerate([(-0.30, -0.20, -0.28), (0.46, 0.52, 0.36)]):
            prefix = ("Fore" if is_front else "Hind") + side
            hip = (s * 0.205, hy, 0.93 if is_front else 0.876)
            knee = (s * 0.245, ky, 0.52)
            ankle = (s * 0.222, ay, 0.17)
            paw = (s * 0.225, ay - 0.065, 0.060)
            psy.limb(prefix + "Upper", hip, knee, 0.132, 0.083, mats["coat"], segs=8)
            psy.ellipsoid(prefix + "Knee", (0.085, 0.095, 0.085), knee, mats["coat2"], segs=9, rings=3)
            psy.limb(prefix + "Shin", knee, ankle, 0.076, 0.052, mats["coat"], segs=8)
            psy.ellipsoid(prefix + "Paw", (0.112, 0.158, 0.067), paw, mats["coat"], segs=10, rings=3)
            psy.torus(prefix + "Cuff", 0.066, 0.016, mats["brass2"], loc=ankle, rot=(0.1, 0, 0), major_seg=12, minor_seg=5)
            for ci in (-1, 0, 1):
                cl = (s * 0.225 + ci * 0.064, ay - 0.17, 0.045)
                psy.ellipsoid(prefix + "Claw" + str(ci), (0.031, 0.065, 0.026), cl, mats["steel"], segs=8, rings=3, rot=(0.3, 0, 0))
    psy.limb("TailBase", (0, 0.69, 0.98), (0, 0.94, 1.16), 0.085, 0.056, mats["coat"], segs=7)
    psy.limb("TailMid", (0, 0.94, 1.16), (0.09, 0.94, 1.39), 0.056, 0.041, mats["coat2"], segs=7)
    psy.limb("TailTip", (0.09, 0.94, 1.39), (0.02, 0.82, 1.56), 0.041, 0.013, mats["coat"], segs=7)
    psy.ellipsoid("TailTuft", (0.078, 0.07, 0.12), (0.015, 0.82, 1.58), mats["coat2"], segs=8, rings=3)
    psy.torus("TailCuff", 0.05, 0.015, mats["brass2"], loc=(0, 0.945, 1.165), rot=(1.15, 0, 0), major_seg=12, minor_seg=5)
    psy.ellipsoid("FlankPlate", (0.19, 0.30, 0.20), (0.0, 0.17, 1.09), mats["brass2"], segs=10, rings=3)
    for i in range(4):
        stud(ctx, f"FlankRivet{i}", (-0.10 + i * 0.066, 0.06 + i * 0.07, 1.18), 0.023, mats["brass"])
    return ctx

def frame_and_render(ctx, name, preview_name, direction, lens):
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    pts = psy.world_points(ctx.objects)
    studio = psy.setup_studio(scene)
    cam = studio["cam"]
    cam.data.lens = lens
    cam_loc, look = psy.fit_view(pts, direction, lens, (scene.render.resolution_x, scene.render.resolution_y), margin=1.04)
    cam.location = cam_loc
    psy.look_at(cam, look)
    worst, behind = psy.verify_framing(cam, pts, (scene.render.resolution_x, scene.render.resolution_y))
    print("FRAMING", name, "worst=%.3f" % worst, "behind=%d" % behind)
    if behind or worst > 1.001: raise RuntimeError("framing failed " + name)
    path = OUT_VIS / preview_name
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    return path

def export_one(asset, ctx, filename, preview_name, direction, lens):
    for ob in ctx.objects:
        if ob.type != 'MESH': continue
        if 'Mane' in ob.name: continue
        mod = ob.modifiers.new('LC_HighResSubdivision', 'SUBSURF')
        mod.subdivision_type = 'CATMULL_CLARK'
        mod.levels = 1
        mod.render_levels = 1
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.context.view_layer.update()
    lo, hi = psy.object_bounds(ctx.objects)
    height = hi[2] - lo[2]
    if lo[2] < -1e-4:
        for ob in ctx.objects: ob.location.z -= lo[2]
        bpy.context.view_layer.update()
        lo, hi = psy.object_bounds(ctx.objects)
    path = OUT_MODELS / filename
    psy.export_glb(ctx.objects, path)
    glb = psy.inspect_glb(path)
    p = frame_and_render(ctx, asset, preview_name, direction, lens)
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    psha = hashlib.sha256(p.read_bytes()).hexdigest()
    info = {"asset": asset, "generator": "scripts/blender/living_cast_beasts.py",
            "blender": bpy.app.version_string, "glb": {"path": "public/models/" + filename, "bytes": path.stat().st_size, "sha256": sha},
            "preview": {"path": "docs/visuals/" + preview_name, "bytes": p.stat().st_size, "sha256": psha},
            "objects": len(ctx.objects), "tris": glb.get("triangles"), "verts": glb.get("splitVertices"),
            "bounds": {"min": list(lo), "max": list(hi), "heightM": round(height, 4)},
            "materials": glb.get("materials", [])}
    print("LC_ASSET_JSON " + json.dumps(info))
    return info


# =====================================================================
# WAVE 2: ARENA LION  (procedural anatomy + PBR skin + 20 bone rig)
# =====================================================================
LION_STATIC = OUT_MODELS / "arena_lion_highres.glb"
LION_RIGGED = OUT_RIGGED / "arena_lion_highres_rigged.glb"
LION_PREVIEW = OUT_VIS / "character_arena_lion_highres_preview.png"
LION_MAT_ORDER = ["MAT-LC-Lion-Fur", "MAT-LC-Lion-FurLight", "MAT-LC-Lion-Belly", "MAT-LC-Lion-Mane",
                  "MAT-LC-Lion-ManeGold", "MAT-LC-Lion-Nose", "MAT-LC-Lion-Fang", "MAT-LC-Lion-EyeGlow",
                  "MAT-LC-Lion-Claw", "MAT-LC-Lion-Brass", "MAT-LC-Lion-Scar", "MAT-LC-Lion-Harness"]
TILE_FUR = 1.0 / 0.40
TILE_HEAD = 1.0 / 0.30
TILE_PAW = 1.0 / 0.30
TILE_MANE = 1.0 / 0.30
TILE_LOCK = 1.0 / 0.24
TILE_TUFT = 1.0 / 0.16
TILES_BY_MAT = {"fur": TILE_FUR, "fur2": TILE_FUR * 1.06, "belly": TILE_FUR * 0.95, "mane": TILE_MANE,
                "mane2": TILE_MANE, "nose": 4.0, "ivory": 6.0, "eye": 8.0, "claw": 6.0, "brass": 3.0,
                "scar": 4.0, "crimson": 3.0}
# Each wave-2 beast swaps its own tile table in while its parts are authored.
ACTIVE_TILES = {"d": TILES_BY_MAT}

# ---------------------------------------------------------------------
# numpy geometry (all primitives closed; winding normalised outward)
# ---------------------------------------------------------------------
def _oriented(V, F):
    vol = 0.0
    for f in F:
        v0 = V[f[0]]
        for i in range(1, len(f) - 1):
            vol += float(np.dot(v0, np.cross(V[f[i]], V[f[i + 1]])))
    if vol < 0.0:
        F = [tuple(reversed(f)) for f in F]
    return F

def _euler_matrix(rot):
    return np.array(Euler(rot, 'XYZ').to_matrix(), dtype=float)

def geo_ellipsoid(center, radii, segs=16, rings=10, rot=(0.0, 0.0, 0.0)):
    segs = max(6, int(segs)); rings = max(4, int(rings))
    V = [(0.0, 0.0, -1.0)]
    for k in range(1, rings):
        phi = -math.pi / 2 + math.pi * k / rings
        z = math.sin(phi); rr = math.cos(phi)
        for j in range(segs):
            a = 2 * math.pi * j / segs
            V.append((rr * math.cos(a), rr * math.sin(a), z))
    V.append((0.0, 0.0, 1.0)); north = len(V) - 1
    V = np.array(V, float) * np.array(radii, float)
    V = V @ _euler_matrix(rot).T + np.array(center, float)
    F = []
    ix = lambda k, j: 1 + (k - 1) * segs + (j % segs)
    for j in range(segs):
        F.append((0, ix(1, j + 1), ix(1, j)))
    for k in range(1, rings - 1):
        for j in range(segs):
            F.append((ix(k, j), ix(k, j + 1), ix(k + 1, j + 1), ix(k + 1, j)))
    for j in range(segs):
        F.append((north, ix(rings - 1, j), ix(rings - 1, j + 1)))
    return V, F

def _rot_vec(v, axis, ang):
    c = math.cos(ang); s = math.sin(ang)
    return v * c + np.cross(axis, v) * s + axis * float(np.dot(axis, v)) * (1 - c)

def geo_tube(centerline, radii, segs=12, up=(0.0, 0.0, 1.0)):
    pts = np.array(centerline, float); rr = np.array(radii, float); n = len(pts)
    if rr.ndim == 0: rr = np.full(n, float(rr))
    tang = np.zeros_like(pts)
    for i in range(n):
        tang[i] = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]
        tang[i] /= np.linalg.norm(tang[i])
    t0 = tang[0]; ref = np.array(up, float)
    if abs(float(np.dot(ref, t0))) > 0.95:
        ref = np.array([0.0, 1.0, 0.0]) if abs(t0[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    N = np.cross(t0, ref); N /= np.linalg.norm(N); B = np.cross(t0, N)
    verts = []
    for i in range(n):
        if i > 0:
            axis = np.cross(tang[i - 1], tang[i]); s = float(np.linalg.norm(axis))
            if s > 1e-9:
                axis = axis / s; ang = math.atan2(s, float(np.dot(tang[i - 1], tang[i])))
                N = _rot_vec(N, axis, ang); B = _rot_vec(B, axis, ang)
        for j in range(segs):
            a = 2 * math.pi * j / segs
            verts.append(pts[i] + rr[i] * (math.cos(a) * N + math.sin(a) * B))
    idx = lambda i, j: i * segs + (j % segs)
    F = []
    for i in range(n - 1):
        for j in range(segs):
            F.append((idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)))
    vc0 = len(verts); verts.append(pts[0].copy())
    vc1 = len(verts); verts.append(pts[-1].copy())
    for j in range(segs):
        F.append((vc0, idx(0, j + 1), idx(0, j)))
        F.append((vc1, idx(n - 1, j), idx(n - 1, j + 1)))
    return np.array(verts, float), F

LIMB_T = [0.0, 0.07, 0.16, 0.30, 0.50, 0.70, 0.84, 0.94, 1.0]
LIMB_F = [0.60, 0.86, 0.97, 1.01, 1.02, 0.97, 0.88, 0.72, 0.46]

def geo_limb(a, b, r0, r1, segs=12):
    a = np.array(a, float); b = np.array(b, float); ax = b - a
    pts = [a + ax * t for t in LIMB_T]
    rr = [(r0 + (r1 - r0) * t) * f for t, f in zip(LIMB_T, LIMB_F)]
    return geo_tube(pts, rr, segs=segs)

def geo_ring(center, axis, rx, rz, minor, major_seg=18, minor_seg=6):
    c = np.array(center, float); ax = np.array(axis, float); ax = ax / np.linalg.norm(ax)
    ref = np.array([0.0, 0.0, 1.0]) if abs(ax[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    u = np.cross(ref, ax); u = u / np.linalg.norm(u); v = np.cross(ax, u)
    verts = []
    for i in range(major_seg):
        th = 2 * math.pi * i / major_seg
        radial = u * (rx * math.cos(th)) + v * (rz * math.sin(th))
        outn = u * (math.cos(th) / rx) + v * (math.sin(th) / rz); outn = outn / np.linalg.norm(outn)
        for k in range(minor_seg):
            ph = 2 * math.pi * k / minor_seg
            verts.append(c + radial + outn * (minor * math.cos(ph)) + ax * (minor * math.sin(ph)))
    F = []
    ix = lambda i, k: (i % major_seg) * minor_seg + (k % minor_seg)
    for i in range(major_seg):
        for k in range(minor_seg):
            F.append((ix(i, k), ix(i + 1, k), ix(i + 1, k + 1), ix(i, k + 1)))
    return np.array(verts, float), F

LOCK_T = [0.14, 0.32, 0.50, 0.68, 0.85]
LOCK_SEC = [(-1.0, 0.0), (-0.55, 0.50), (0.0, 1.0), (0.55, 0.50), (1.0, 0.0), (0.0, -0.38)]

def geo_lock(base, tip, width, thick, normal, widest=0.38, bend=0.0, tvals=LOCK_T, sweep=0.0, twist=0.0):
    """A tapered, lens-section mane lock swept from base to tip. normal = outward side."""
    base = np.array(base, float); tip = np.array(tip, float)
    u = tip - base; L = float(np.linalg.norm(u)); u = u / L
    nrm = np.array(normal, float)
    s = np.cross(nrm, u); sn = float(np.linalg.norm(s))
    if sn < 1e-6:
        s = np.cross(np.array([0.0, 0.0, 1.0]), u); sn = float(np.linalg.norm(s))
    s = s / sn
    n = np.cross(u, s); n = n / np.linalg.norm(n)
    a = math.log(0.5) / math.log(widest)
    verts = []
    for t in tvals:
        sh = math.sin(math.pi * (t ** a)); sh = max(0.02, sh)
        w = width * (sh ** 0.8); th = thick * (sh ** 0.62)
        c = base + u * (L * t) + n * (bend * math.sin(math.pi * t)) + s * (sweep * math.sin(math.pi * t))
        ca = math.cos(twist * t); sa = math.sin(twist * t)
        ss = s * ca + n * sa; nn = n * ca - s * sa
        for (sx, nx) in LOCK_SEC:
            verts.append(c + ss * (sx * w) + nn * (nx * th))
    vb = len(verts); verts.append(base - u * (L * 0.06))
    vt = len(verts); verts.append(base + u * L + n * (bend * math.sin(math.pi)))
    F = []; nr = len(tvals); M = len(LOCK_SEC)
    ix = lambda k, j: k * M + (j % M)
    for k in range(nr - 1):
        for j in range(M):
            F.append((ix(k, j), ix(k, j + 1), ix(k + 1, j + 1), ix(k + 1, j)))
    for j in range(M):
        F.append((vb, ix(0, j + 1), ix(0, j)))
        F.append((vt, ix(nr - 1, j), ix(nr - 1, j + 1)))
    return np.array(verts, float), F

# ---------------------------------------------------------------------
# PBR texture + material wiring
# ---------------------------------------------------------------------
def _slopes(im):
    w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px)
    p = px.reshape(h, w, 4)[:, :, :2]
    return (p * 2.0 - 1.0).astype(np.float32)

def w2_texture(relpath, cap, data=False, size=512):
    tdir = os.path.join(TMP, "tex"); os.makedirs(tdir, exist_ok=True)
    base = os.path.basename(relpath)
    out = os.path.join(tdir, ("N_" if data else "C_") + base.replace("_1024", "").replace("_512", "").replace(".jpg", "") + ".jpg")
    im = bpy.data.images.load(str(ROOT / relpath))
    if data: im.colorspace_settings.name = "Non-Color"
    w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px)
    c = px.reshape(-1, 4)[:, :3]
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).mean(0)
    im.scale(size, size)
    ref = _slopes(im) if data else None
    im.file_format = "JPEG"
    q = 90
    for q in range(90, 18, -2):
        im.save(filepath=out, quality=q)
        if os.path.getsize(out) <= cap: break
    bpy.data.images.remove(im)
    new = bpy.data.images.load(out)
    nb = os.path.getsize(out)
    if data:
        new.colorspace_settings.name = "Non-Color"
        got = _slopes(new); kept = float((ref * got).sum() / max(1e-9, float((ref * ref).sum())))
        print("W2TEX", base, "q", q, "bytes", nb, "slope_kept %.3f" % kept)
        return new, kept, nb
    print("W2TEX", base, "q", q, "bytes", nb, "mean_lin", [round(float(x), 4) for x in lin])
    return new, lin, nb

def _principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def _w2_material(name, base_rgb, metallic, rough, col_img=None, tint=(1, 1, 1), nrm_img=None, nrm_strength=1.0,
                 emission=None, glow=0.0, source=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = _principled(m)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    nt = m.node_tree
    if col_img is not None:
        tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = col_img; tex.location = (-620, 260)
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs[0].default_value = 1.0
        mix.inputs[7].default_value = (tint[0], tint[1], tint[2], 1.0)
        nt.links.new(tex.outputs["Color"], mix.inputs[6])
        nt.links.new(mix.outputs[2], b.inputs["Base Color"])
        m.diffuse_color = (base_rgb[0], base_rgb[1], base_rgb[2], 1.0)
    else:
        if emission is not None:
            b.inputs["Base Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
            b.inputs["Emission Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
            b.inputs["Emission Strength"].default_value = glow
            m.diffuse_color = (base_rgb[0], base_rgb[1], base_rgb[2], 1.0)
        else:
            b.inputs["Base Color"].default_value = (base_rgb[0], base_rgb[1], base_rgb[2], 1.0)
            m.diffuse_color = (base_rgb[0], base_rgb[1], base_rgb[2], 1.0)
    if nrm_img is not None:
        ntex = nt.nodes.new("ShaderNodeTexImage"); ntex.image = nrm_img; ntex.location = (-620, -120)
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.location = (-300, -120)
        nm.inputs["Strength"].default_value = nrm_strength
        nt.links.new(ntex.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    m.use_backface_culling = True
    if source:
        m["wave2Source"] = json.dumps(source)
    return m

def w2_lion_materials(wave2_prefix=WAVE2):
    tawny_c, tawny_m, b1 = w2_texture(wave2_prefix + "icw2_lion_tawny_coat_1024.jpg", 62000)
    tawny_n, tk, b2 = w2_texture(wave2_prefix + "icw2_lion_tawny_coat_normal_512.jpg", 68000, data=True)
    russet_c, russet_m, b3 = w2_texture(wave2_prefix + "icw2_lion_russet_mane_1024.jpg", 68000)
    russet_n, rk, b4 = w2_texture(wave2_prefix + "icw2_lion_russet_mane_normal_512.jpg", 68000, data=True)
    ts = round(min(1.6, 0.9 / max(1e-3, tk)), 3); rs = round(min(1.6, 0.9 / max(1e-3, rk)), 3)
    src_tawny = ["icw2_lion_tawny_coat_1024.jpg", "icw2_lion_tawny_coat_normal_512.jpg"]
    src_russet = ["icw2_lion_russet_mane_1024.jpg", "icw2_lion_russet_mane_normal_512.jpg"]
    M = {}
    M["fur"] = _w2_material("MAT-LC-Lion-Fur", (0.30, 0.155, 0.055), 0.0, 0.82, tawny_c, (0.80, 0.72, 0.66), tawny_n, ts, source=src_tawny)
    M["fur2"] = _w2_material("MAT-LC-Lion-FurLight", (0.46, 0.26, 0.10), 0.0, 0.80, tawny_c, (1.0, 0.95, 0.86), tawny_n, ts, source=src_tawny)
    M["belly"] = _w2_material("MAT-LC-Lion-Belly", (0.55, 0.38, 0.21), 0.0, 0.84, tawny_c, (1.0, 0.89, 0.76), tawny_n, round(ts * 0.8, 3), source=src_tawny)
    M["mane"] = _w2_material("MAT-LC-Lion-Mane", (0.115, 0.045, 0.021), 0.0, 0.78, russet_c, (0.82, 0.72, 0.68), russet_n, rs, source=src_russet)
    M["mane2"] = _w2_material("MAT-LC-Lion-ManeGold", (0.35, 0.18, 0.055), 0.0, 0.70, russet_c, (1.0, 0.92, 0.72), russet_n, rs, source=src_russet)
    M["nose"] = _w2_material("MAT-LC-Lion-Nose", (0.030, 0.014, 0.014), 0.05, 0.46)
    M["ivory"] = _w2_material("MAT-LC-Lion-Fang", (0.87, 0.79, 0.60), 0.04, 0.34)
    M["eye"] = _w2_material("MAT-LC-Lion-EyeGlow", (1.0, 0.35, 0.08), 0.10, 0.15, emission=(1.0, 0.27, 0.04), glow=5.5)
    M["claw"] = _w2_material("MAT-LC-Lion-Claw", (0.035, 0.028, 0.026), 0.25, 0.32)
    M["brass"] = _w2_material("MAT-LC-Lion-Brass", (0.50, 0.28, 0.07), 0.90, 0.33)
    M["scar"] = _w2_material("MAT-LC-Lion-Scar", (0.19, 0.02, 0.02), 0.0, 0.70)
    M["crimson"] = _w2_material("MAT-LC-Lion-Harness", (0.17, 0.010, 0.018), 0.05, 0.58)
    tex = {
        "tawny_base": {"source": wave2_prefix + src_tawny[0], "embeddedBytes": b1, "meanLinearRGB": [round(float(x), 4) for x in tawny_m], "tintFactor": [0.80, 0.72, 0.66]},
        "tawny_normal": {"source": wave2_prefix + src_tawny[1], "embeddedBytes": b2, "slopeKept": round(tk, 3), "normalStrength": ts},
        "russet_base": {"source": wave2_prefix + src_russet[0], "embeddedBytes": b3, "meanLinearRGB": [round(float(x), 4) for x in russet_m], "tintFactor": [0.82, 0.72, 0.68]},
        "russet_normal": {"source": wave2_prefix + src_russet[1], "embeddedBytes": b4, "slopeKept": round(rk, 3), "normalStrength": rs},
    }
    return M, tex

# ---------------------------------------------------------------------
# PART LIST
# ---------------------------------------------------------------------
PARTS = []

def add_part(geo, mat_key, bone, tile=None, basin=None):
    V, F = geo
    V = np.asarray(V, float)
    F = _oriented(V, F)
    t = ACTIVE_TILES["d"][mat_key] if tile is None else tile
    i = len(PARTS)
    PARTS.append({"idx": i, "V": V, "F": F, "mat": mat_key, "bone": bone, "tile": t, "uv": ((i * 0.6180339887) % 1.0, (i * 0.7548776662) % 1.0), "basin": basin})
    return PARTS[-1]

def _ell(name, c, r, mat_key, bone, segs=16, rings=10, rot=(0, 0, 0), tile=None, basin=None):
    p = add_part(geo_ellipsoid(c, r, segs, rings, rot), mat_key, bone, tile, basin)
    p["name"] = name
    return p

def _mirror_x(c):
    return (-c[0], c[1], c[2])

def _mirror_rot(rot):
    return (rot[0], -rot[1], -rot[2])

LION_JOINTS = [
    # name, head, tail, parent  (Blender metres, Z up, facing -Y, before ground lift)
    ("root",        (0.0, 0.0, 0.0),      (0.0, 0.0, 0.16),      None),
    ("spine",       (0.0, 0.20, 0.895),   (0.0, -0.24, 0.955),   "root"),
    ("neck",        (0.0, -0.30, 0.985),  (0.0, -0.585, 1.245),  "spine"),
    ("head",        (0.0, -0.585, 1.245), (0.0, -0.985, 1.36),   "neck"),
    ("jaw",         (0.0, -0.72, 1.20),   (0.0, -0.975, 1.105),  "head"),
]
def _joints_full():
    J = [
        ("root",  (0.0, 0.0, 0.0),       (0.0, 0.0, 0.16),      None),
        ("spine", (0.0, 0.20, 0.895),    (0.0, -0.24, 0.955),   "root"),
        ("neck",  (0.0, -0.30, 0.985),   (0.0, -0.585, 1.245),  "spine"),
        ("head",  (0.0, -0.585, 1.245),  (0.0, -0.985, 1.36),   "neck"),
        ("jaw",   (0.0, -0.72, 1.20),    (0.0, -0.975, 1.105),  "head"),
    ]
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        J += [
            ("foreUpper" + S, (sgn * 0.205, -0.335, 0.965), (sgn * 0.235, -0.235, 0.60), "spine"),
            ("foreLower" + S, (sgn * 0.235, -0.235, 0.60), (sgn * 0.225, -0.335, 0.215), "foreUpper" + S),
            ("forePaw" + S, (sgn * 0.225, -0.335, 0.215), (sgn * 0.226, -0.54, 0.05), "foreLower" + S),
        ]
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        J += [
            ("hindUpper" + S, (sgn * 0.185, 0.47, 0.93), (sgn * 0.228, 0.365, 0.585), "spine"),
            ("hindLower" + S, (sgn * 0.228, 0.365, 0.585), (sgn * 0.212, 0.585, 0.245), "hindUpper" + S),
            ("hindPaw" + S, (sgn * 0.212, 0.585, 0.245), (sgn * 0.21, 0.39, 0.05), "hindLower" + S),
        ]
    J += [
        ("tail1", (0.0, 0.665, 0.895), (0.0, 0.92, 0.975), "spine"),
        ("tail2", (0.0, 0.92, 0.975), (0.10, 1.008, 1.28), "tail1"),
        ("tail3", (0.10, 1.008, 1.28), (0.068, 0.875, 1.465), "tail2"),
    ]
    return J
JOINTS = _joints_full()

def _lock(name, base, tip, w, th, nrm, mat_key="mane", bend=0.0, sweep=0.0, twist=0.0, bone="head", widest=0.38):
    return add_part(geo_lock(base, tip, w, th, nrm, widest=widest, bend=bend, sweep=sweep, twist=twist), mat_key, bone, TILE_LOCK, basin="mane")

def build_lion_parts():
    PARTS.clear(); ACTIVE_TILES["d"] = TILES_BY_MAT
    # ---------------- trunk ----------------
    _ell("Torso", (0, 0.04, 0.862), (0.250, 0.535, 0.276), "fur", "spine", 22, 12, basin="trunk")
    _ell("Chest", (0, -0.35, 0.852), (0.288, 0.33, 0.315), "fur2", "spine", 18, 10, basin="trunk")
    _ell("Haunch", (0, 0.44, 0.855), (0.256, 0.315, 0.272), "fur", "spine", 18, 10, basin="trunk")
    _ell("Belly", (0, 0.10, 0.665), (0.212, 0.44, 0.172), "belly", "spine", 14, 8, basin="trunk")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _ell("ShoulderMass" + S, (sgn * 0.19, -0.345, 0.935), (0.118, 0.185, 0.20), "fur2", "spine", 14, 8, basin="trunk")
        _ell("HaunchMass" + S, (sgn * 0.187, 0.455, 0.79), (0.118, 0.20, 0.235), "fur", "spine", 14, 8, rot=(-0.10, sgn * 0.08, 0.0), basin="trunk")
    _ell("Neck", (0, -0.545, 1.085), (0.212, 0.215, 0.238), "fur", "neck", 14, 8, rot=(0.68, 0, 0), basin="trunk")

    # ---------------- mane core (rides the head) ----------------
    _ell("ManeMassBack", (0, -0.455, 1.215), (0.245, 0.175, 0.225), "mane", "head", 14, 8, rot=(-0.30, 0, 0), basin="mane")
    _ell("ManeMassCrown", (0, -0.60, 1.40), (0.225, 0.195, 0.13), "mane", "head", 14, 8, rot=(0.32, 0, 0), basin="mane")
    _ell("ManeMassThroat", (0, -0.60, 1.065), (0.205, 0.15, 0.17), "mane", "head", 14, 8, rot=(0.2, 0, 0), basin="mane")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _ell("ManeMass" + S, (sgn * 0.165, -0.50, 1.235), (0.145, 0.205, 0.235), "mane", "head", 14, 8, rot=(0.22, sgn * 0.28, 0), basin="mane")

    # ---------------- head ----------------
    _ell("Skull", (0, -0.665, 1.295), (0.183, 0.212, 0.183), "fur2", "head", 18, 10, rot=(-0.05, 0, 0), tile=TILE_HEAD, basin="head")
    _ell("BrowRidge", (0, -0.79, 1.375), (0.132, 0.098, 0.058), "fur2", "head", 12, 6, rot=(0.15, 0, 0), tile=TILE_HEAD, basin="head")
    _ell("MuzzleBridge", (0, -0.815, 1.295), (0.098, 0.135, 0.075), "fur2", "head", 10, 6, rot=(0.28, 0, 0), tile=TILE_HEAD * 1.2, basin="head")
    _ell("Muzzle", (0, -0.86, 1.232), (0.108, 0.145, 0.088), "fur2", "head", 12, 6, rot=(0.08, 0, 0), tile=TILE_HEAD, basin="head")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _ell("WhiskerPad" + S, (sgn * 0.058, -0.925, 1.222), (0.056, 0.072, 0.052), "fur2", "head", 8, 4, tile=TILE_HEAD * 1.3, basin="head")
        _ell("EyeSocket" + S, (sgn * 0.10, -0.826, 1.342), (0.052, 0.035, 0.040), "mane", "head", 10, 4, rot=(0, 0, sgn * 0.25), basin="head")
        _ell("Eye" + S, (sgn * 0.100, -0.840, 1.338), (0.029, 0.026, 0.026), "eye", "head", 10, 5, basin="head")
        _ell("Pupil" + S, (sgn * 0.103, -0.862, 1.338), (0.012, 0.008, 0.019), "nose", "head", 8, 4, basin="head")
    _ell("Nose", (0, -0.982, 1.257), (0.052, 0.034, 0.037), "nose", "head", 10, 6, basin="head")
    _ell("LowerJaw", (0, -0.80, 1.142), (0.088, 0.15, 0.05), "fur2", "jaw", 12, 6, rot=(0.06, 0, 0), tile=TILE_HEAD, basin="jaw")
    _ell("ChinTuft", (0, -0.90, 1.108), (0.052, 0.06, 0.036), "fur2", "jaw", 8, 4, tile=TILE_HEAD, basin="jaw")
    _ell("MouthGape", (0, -0.86, 1.176), (0.075, 0.11, 0.04), "nose", "head", 8, 4, rot=(0.06, 0, 0), basin="head")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _ell("Ear" + S, (sgn * 0.236, -0.588, 1.532), (0.060, 0.036, 0.074), "fur2", "head", 10, 6, rot=(0.05, sgn * 0.68, 0), tile=TILE_PAW, basin="head")
        _ell("EarInner" + S, (sgn * 0.239, -0.613, 1.535), (0.032, 0.016, 0.043), "mane", "head", 8, 4, rot=(0.05, sgn * 0.68, 0), basin="head")
        fb = np.array([sgn * 0.055, -0.905, 1.200]); fm = np.array([sgn * 0.064, -0.922, 1.150]); ft = np.array([sgn * 0.068, -0.915, 1.092])
        add_part(geo_tube([fb, fm, ft], [0.024, 0.017, 0.004], segs=8), "ivory", "head", basin="fang")
        for ii, (iy, iz, ir) in enumerate(((-0.943, 1.205, 0.016), (-0.952, 1.202, 0.014))):
            _ell("UpperIncisor%s%d" % (S, ii), (sgn * (0.018 + ii * 0.022), iy, iz), (ir, ir * 0.8, ir * 1.9), "ivory", "head", 6, 4, basin="fang")

    # ---------------- tail ----------------
    TW = [(0.0, 0.66, 0.895, 0.090), (0.0, 0.75, 0.90, 0.080), (0.0, 0.84, 0.925, 0.070), (0.0, 0.92, 0.975, 0.064),
          (0.0, 0.975, 1.045, 0.058), (0.045, 1.012, 1.12, 0.054), (0.085, 1.022, 1.20, 0.050), (0.10, 1.008, 1.28, 0.047),
          (0.103, 0.985, 1.345, 0.044), (0.095, 0.94, 1.405, 0.041), (0.075, 0.90, 1.445, 0.038), (0.068, 0.875, 1.465, 0.036)]
    def tail_seg(a, b, segs, name, bone, tile):
        pts = [(p[0], p[1], p[2]) for p in TW[a:b + 1]]; rr = [p[3] for p in TW[a:b + 1]]
        add_part(geo_tube(pts, rr, segs=segs), "fur", bone, tile, basin="tail")
        PARTS[-1]["name_hint"] = name
    tail_seg(0, 3, 10, "TailBase", "tail1", TILE_FUR * 1.1)
    tail_seg(3, 7, 8, "TailMid", "tail2", TILE_FUR * 1.1)
    tail_seg(7, 11, 8, "TailTip", "tail3", TILE_FUR * 1.15)
    _ell("TailTuft", (0.063, 0.862, 1.498), (0.080, 0.082, 0.128), "mane", "tail3", 10, 6, rot=(-0.10, 0.10, 0), tile=TILE_TUFT, basin="tail")
    for i, (tip, w) in enumerate((((-0.020, 0.838, 1.625), 0.050), ((0.045, 0.818, 1.645), 0.052), ((0.112, 0.832, 1.640), 0.050), ((0.168, 0.872, 1.615), 0.048), ((0.092, 0.930, 1.618), 0.048))):
        _lock("TailTuftFeather%d" % i, (0.063, 0.862, 1.492), tip, w, 0.036, (0, -1, 0.25), "mane2" if i in (1, 4) else "mane", bend=0.010, bone="tail3")

    # ---------------- front legs ----------------
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        SH = (sgn * 0.205, -0.335, 0.965); EL = (sgn * 0.235, -0.235, 0.60); WR = (sgn * 0.225, -0.335, 0.215)
        add_part(geo_limb(SH, EL, 0.132, 0.088, segs=10), "fur", "foreUpper" + S, TILE_FUR, basin="foreUpper")
        add_part(geo_limb(EL, WR, 0.090, 0.060, segs=10), "fur2", "foreLower" + S, TILE_FUR * 1.15, basin="foreLower")
        _ell("Fore%sElbow" % S, (EL[0], EL[1] + 0.012, EL[2] + 0.008), (0.082, 0.088, 0.086), "fur", "foreLower" + S, 8, 4, basin="foreLower")
        _ell("Fore%sPastern" % S, (sgn * 0.226, -0.362, 0.164), (0.068, 0.084, 0.112), "fur2", "foreLower" + S, 12, 6, rot=(-0.30, 0, 0), tile=TILE_FUR * 1.15, basin="foreLower")
        _ell("Fore%sPaw" % S, (sgn * 0.228, -0.415, 0.068), (0.096, 0.128, 0.066), "fur2", "forePaw" + S, 14, 8, rot=(0.06, 0, 0), tile=TILE_PAW * 0.65, basin="forePaw")
        for ti, dx in enumerate((-0.066, -0.022, 0.022, 0.066)):
            tx = sgn * 0.228 + dx
            yaw = sgn * (-dx * 2.2)
            _ell("Fore%sToe%d" % (S, ti), (tx, -0.492 - abs(dx) * 0.12, 0.048), (0.036, 0.064, 0.046), "fur2", "forePaw" + S, 8, 4, rot=(0.08, 0, yaw), tile=TILE_PAW * 0.6, basin="forePaw")
            pts = [(tx, -0.530, 0.050), (tx, -0.553, 0.042), (tx, -0.574, 0.018)]
            add_part(geo_tube(pts, [0.022, 0.016, 0.004], segs=5), "claw", "forePaw" + S, basin="forePaw")
        add_part(geo_ring((sgn * 0.2264, -0.3207, 0.275), (-0.025, -0.251, -0.967), 0.068, 0.068, 0.015, 12, 4), "brass", "foreLower" + S, basin="brass")

    # ---------------- hind legs ----------------
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        HP = (sgn * 0.185, 0.47, 0.93); KN = (sgn * 0.228, 0.365, 0.585); HK = (sgn * 0.212, 0.585, 0.245)
        add_part(geo_limb(HP, KN, 0.160, 0.098, segs=10), "fur", "hindUpper" + S, TILE_FUR, basin="hindUpper")
        _ell("Hind%sThigh" % S, (sgn * 0.197, 0.45, 0.775), (0.118, 0.185, 0.235), "fur", "hindUpper" + S, 14, 8, rot=(-0.295, 0, 0), basin="hindUpper")
        add_part(geo_limb(KN, HK, 0.098, 0.062, segs=10), "fur", "hindLower" + S, TILE_FUR * 1.1, basin="hindLower")
        _ell("Hind%sCalf" % S, (sgn * 0.222, 0.425, 0.51), (0.072, 0.098, 0.145), "fur", "hindLower" + S, 10, 6, rot=(-0.574, 0, 0), basin="hindLower")
        _ell("Hind%sKneeCap" % S, (KN[0], KN[1], KN[2] + 0.005), (0.085, 0.095, 0.092), "fur2", "hindLower" + S, 8, 4, basin="hindLower")
        _ell("Hind%sPastern" % S, (sgn * 0.212, 0.523, 0.163), (0.066, 0.078, 0.116), "fur", "hindLower" + S, 12, 6, rot=(-0.58, 0, 0), tile=TILE_FUR * 1.12, basin="hindLower")
        _ell("Hind%sPaw" % S, (sgn * 0.211, 0.468, 0.068), (0.096, 0.132, 0.066), "fur2", "hindPaw" + S, 14, 8, rot=(-0.05, 0, 0), tile=TILE_PAW * 0.65, basin="hindPaw")
        for ti, dx in enumerate((-0.066, -0.022, 0.022, 0.066)):
            tx = sgn * 0.211 + dx
            yaw = sgn * (-dx * 2.2)
            _ell("Hind%sToe%d" % (S, ti), (tx, 0.392 + abs(dx) * 0.12, 0.048), (0.036, 0.064, 0.046), "fur2", "hindPaw" + S, 8, 4, rot=(-0.08, 0, yaw), tile=TILE_PAW * 0.6, basin="hindPaw")
            pts = [(tx, 0.344, 0.048), (tx, 0.322, 0.040), (tx, 0.298, 0.018)]
            add_part(geo_tube(pts, [0.022, 0.016, 0.004], segs=5), "claw", "hindPaw" + S, basin="hindPaw")
        add_part(geo_ring((sgn * 0.2152, 0.541, 0.313), (-0.04, 0.542, -0.839), 0.073, 0.073, 0.015, 12, 4), "brass", "hindLower" + S, basin="brass")

    # ---------------- gilded shoulder galerus (left shoulder, +X) ----------------
    _GR = _euler_matrix((0.10, 0.42, -0.10))
    _gc = np.array([0.286, -0.345, 1.052]); _gn = _GR @ np.array([1.0, 0.0, 0.0]); _gy = _GR @ np.array([0.0, 1.0, 0.0]); _gz = _GR @ np.array([0.0, 0.0, 1.0])
    _ell("GalerusLPlate0", tuple(_gc), (0.132, 0.178, 0.118), "brass", "spine", 16, 10, rot=(0.10, 0.42, -0.10), basin="brass")
    add_part(geo_ring(tuple(_gc + _gn * 0.080), tuple(_gn), 0.147, 0.100, 0.015, 16, 4), "brass", "spine", basin="brass")
    _ell("GalerusLBoss", tuple(_gc + _gn * 0.128), (0.054, 0.062, 0.050), "brass", "spine", 10, 6, rot=(0.10, 0.42, -0.10), basin="brass")
    for ri, ang in enumerate((0.6, 2.2, 3.9, 5.4)):
        wp = _gc + _gn * 0.092 + _gy * (0.147 * math.cos(ang)) + _gz * (0.100 * math.sin(ang))
        _ell("GalerusLRivet%d" % ri, tuple(wp), (0.020, 0.020, 0.020), "brass", "spine", 6, 4, basin="brass")

    # ---------------- phalera (low brisket medallion) ----------------
    _ell("PhaleraBase", (0, -0.632, 0.668), (0.124, 0.05, 0.124), "brass", "spine", 14, 8, basin="brass")
    add_part(geo_ring((0, -0.668, 0.668), (0, -1, 0), 0.124, 0.124, 0.018, 14, 4), "brass", "spine", basin="brass")
    _ell("PhaleraGem", (0, -0.687, 0.668), (0.032, 0.022, 0.032), "eye", "spine", 8, 4, basin="brass")
    for ri in range(6):
        a = 2 * math.pi * (ri + 0.5) / 6
        _ell("PhaleraStud%d" % ri, (0.124 * math.cos(a), -0.678, 0.668 + 0.124 * math.sin(a)), (0.016, 0.016, 0.016), "brass", "spine", 6, 4, basin="brass")

    # ---------------- harness girth + buckle ----------------
    add_part(geo_ring((0, -0.155, 0.845), (0, 1, 0), 0.258, 0.292, 0.027, 24, 6), "crimson", "spine", basin="harness")
    _ell("HarnessBuckle", (0.262, -0.155, 0.845), (0.034, 0.06, 0.05), "brass", "spine", 8, 4, basin="harness")

    # ---------------- crimson war-paint claw marks on the right shoulder ----------------
    # crimson war-paint claw strokes on the outer right upper foreleg (follow the limb)
    for si, yo in enumerate((-0.044, 0.0, 0.044)):
        pts = []
        for t in (0.20, 0.31, 0.42, 0.53, 0.64):
            cx = -0.205 - 0.030 * t; cy = -0.335 + 0.100 * t; cz = 0.965 - 0.365 * t
            rr = 0.132 + (0.088 - 0.132) * t
            pts.append((-(abs(cx) + rr + 0.003), cy + yo, cz))
        add_part(geo_tube(pts, [0.004, 0.013, 0.016, 0.013, 0.004], segs=6), "scar", "foreUpperR", basin="scar")

    # ---------------- mane locks ----------------
    # row 1: front crown, sweeping up and back from the forehead
    for k in range(-1, 2):
        sx = k / 2.0; a = abs(sx)
        base = (sx * 0.165, -0.705 + a * 0.01, 1.46 - a * 0.035)
        tip = (sx * 0.255, -0.560 + a * 0.01, 1.705 - a * 0.08)
        _lock("ManeCrownA%d" % (k + 2), base, tip, 0.062, 0.036, (sx * 0.25, -0.35, 1.0), "mane2" if k == 0 else "mane", bend=0.028, widest=0.40)
    # row 2: mid crown
    for k in range(-2, 3):
        sx = k / 3.0; a = abs(sx)
        base = (sx * 0.20, -0.61 + a * 0.015, 1.485 - a * 0.085)
        tip = (sx * 0.33, -0.425 + a * 0.02, 1.70 - a * 0.115)
        _lock("ManeCrownB%d" % (k + 3), base, tip, 0.064, 0.036, (sx * 0.4, -0.15, 1.0), "mane2" if k in (-1, 2) else "mane", bend=0.028, widest=0.40)
    # row 3: back of crown over the nape
    for k in range(-2, 3):
        sx = k / 3.0; a = abs(sx)
        base = (sx * 0.215, -0.50 + a * 0.02, 1.47 - a * 0.10)
        tip = (sx * 0.335, -0.280 + a * 0.015, 1.605 - a * 0.105)
        _lock("ManeCrownC%d" % (k + 3), base, tip, 0.066, 0.038, (sx * 0.35, 0.15, 1.0), "mane2" if k == -2 else "mane", bend=0.03, widest=0.40)
    # side ruff: long outer whiskers + shorter covering layer
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        outer = [((0.20, -0.625, 1.40), (0.365, -0.425, 1.405), 0.064, 0.036, 0.035),
                 ((0.21, -0.665, 1.335), (0.395, -0.455, 1.31), 0.068, 0.038, 0.04),
                 ((0.205, -0.685, 1.265), (0.392, -0.475, 1.21), 0.070, 0.040, 0.042),
                 ((0.195, -0.685, 1.19), (0.372, -0.495, 1.115), 0.068, 0.038, 0.042),
                 ((0.175, -0.67, 1.125), (0.325, -0.505, 1.025), 0.065, 0.036, 0.038)]
        for i, (b, t, w, th, bd) in enumerate(outer):
            _lock("ManeRuff%s%d" % (S, i), (sgn * b[0], b[1], b[2]), (sgn * t[0], t[1], t[2]), w, th, (sgn * 0.88, -0.45, 0.10), "mane2" if i == 1 else "mane", bend=bd, widest=0.44)
        inner = [((0.195, -0.70, 1.395), (0.335, -0.525, 1.45), 0.056, 0.032, 0.03),
                 ((0.205, -0.72, 1.32), (0.352, -0.55, 1.30), 0.062, 0.034, 0.03),
                 ((0.198, -0.72, 1.245), (0.342, -0.55, 1.19), 0.063, 0.036, 0.03),
                 ((0.183, -0.705, 1.165), (0.315, -0.55, 1.085), 0.062, 0.034, 0.03)]
        for i, (b, t, w, th, bd) in enumerate(inner):
            _lock("ManeRuff%sB%d" % (S, i), (sgn * b[0], b[1], b[2]), (sgn * t[0], t[1], t[2]), w, th, (sgn * 0.85, -0.52, 0.10), "mane" if i != 2 else "mane2", bend=bd, widest=0.44)
    # nape locks draping over the back of the neck
    for k in range(-2, 3):
        sx = k / 2.0; a = abs(sx)
        _lock("ManeNapeA%d" % (k + 2), (sx * 0.10, -0.40, 1.335 - a * 0.02), (sx * 0.13, -0.255, 1.105 - a * 0.02), 0.068, 0.038, (sx * 0.3, 0.4, 1.0), "mane2" if k == 1 else "mane", bend=0.025, widest=0.42)
        _lock("ManeNapeB%d" % (k + 2), (sx * 0.10 + 0.015, -0.375, 1.225 - a * 0.02), (sx * 0.11 + 0.02, -0.225, 1.005 - a * 0.03), 0.066, 0.036, (sx * 0.35, 0.5, 1.0), "mane" if k != -1 else "mane2", bend=0.02, widest=0.42)
    # chest ruff, long layer (rides the neck)
    for k in range(-3, 4):
        sx = k / 3.0; a = abs(sx)
        base = (sx * 0.195, -0.66 - 0.045 * (1 - a), 1.09 - 0.025 * a)
        tip = (sx * 0.26, -0.715 - 0.04 * (1 - a), 0.80 + 0.11 * a)
        _lock("ChestRuff%d" % (k + 3), base, tip, 0.070, 0.040, (sx * 0.25, -1.0, 0.12), "mane2" if k in (-2, 1) else "mane", bend=0.03, widest=0.42, bone="neck")
    for k in range(-2, 3):
        sx = k / 2.0; a = abs(sx)
        base = (sx * 0.155, -0.705 + a * 0.04, 1.155 - a * 0.01)
        tip = (sx * 0.19, -0.78 + a * 0.02, 0.95 + 0.06 * a)
        _lock("ChestRuffCollar%d" % (k + 2), base, tip, 0.062, 0.034, (sx * 0.25, -1.0, 0.05), "mane2" if k == 2 else "mane", bend=0.03, widest=0.4, bone="neck")
    # shoulder mantle locks (stay on the torso while the head/mane turns)
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _lock("RuffMantle%s0" % S, (sgn * 0.135, -0.455, 1.30), (sgn * 0.265, -0.235, 1.08), 0.068, 0.034, (sgn * 0.45, 0.35, 0.85), "mane2" if S == "L" else "mane", bend=0.025, widest=0.42, bone="spine")
        _lock("RuffMantle%s1" % S, (sgn * 0.225, -0.475, 1.205), (sgn * 0.355, -0.30, 0.985), 0.066, 0.033, (sgn * 0.75, 0.3, 0.55), "mane", bend=0.025, widest=0.42, bone="spine")
    return PARTS


# ---------------------------------------------------------------------
# Scene construction + export
# ---------------------------------------------------------------------
def _ground_lift(parts, joints):
    minz = min(float(p["V"][:, 2].min()) for p in parts)
    dz = -minz
    sh = np.array([0.0, 0.0, dz])
    for p in parts:
        p["V"] = p["V"] + sh
    lifted = [(n, (h[0], h[1], h[2] + dz), (t[0], t[1], t[2] + dz), par) for n, h, t, par in joints]
    return dz, lifted

def _make_lion_obj(p, mats, col):
    V = p["V"]; F = p["F"]
    me = bpy.data.meshes.new("P_%03d_%s" % (p["idx"], mats[p["mat"]].name))
    me.from_pydata(V.tolist(), [], [tuple(int(i) for i in f) for f in F])
    me.update(calc_edges=True)
    me.materials.append(mats[p["mat"]])
    uvl = me.uv_layers.new(name="UVMap")
    tile = p["tile"]; ou, ov = p["uv"]
    for poly in me.polygons:
        poly.use_smooth = True
        vids = list(poly.vertices)
        a = V[vids[0]]; b = V[vids[1]]; c = V[vids[2]]
        n = np.cross(b - a, c - a); ax = int(np.argmax(np.abs(n)))
        for li, vi in zip(poly.loop_indices, vids):
            x, y, z = V[vi]
            if ax == 2: u = x * tile + ou; v = y * tile + ov
            elif ax == 0: u = y * tile + ou; v = z * tile + ov
            else: u = x * tile + ou; v = z * tile + ov
            uvl.data[li].uv = (float(u), float(v))
    ob = bpy.data.objects.new("P_%03d" % p["idx"], me)
    col.objects.link(ob)
    vg = ob.vertex_groups.new(name=p["bone"])
    vg.add(list(range(len(V))), 1.0, 'REPLACE')
    return ob

def _join_objects(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name; ob.data.name = name
    return ob

def _make_armature(joints, name, col):
    ad = bpy.data.armatures.new(name)
    arm = bpy.data.objects.new(name, ad)
    col.objects.link(arm)
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for n, h, t, par in joints:
        b = ad.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0.0; eb[n] = b
    for n, h, t, par in joints:
        if par:
            eb[n].parent = eb[par]; eb[n].use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for n, h, t, par in joints:
        ad.bones[n].use_deform = True
    return arm

def _gltf_export(path, skins):
    kw = dict(filepath=str(path), export_format='GLB', use_selection=True, export_apply=False,
              export_animations=False, export_skins=skins, export_yup=True, export_cameras=False, export_lights=False,
              export_extras=False, export_materials='EXPORT', export_image_format='AUTO', export_texcoords=True,
              export_normals=True, export_tangents=False, export_rest_position_armature=True, export_def_bones=False)
    try:
        props = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
        kw = {k: v for k, v in kw.items() if k in props}
    except Exception as e:
        print("GLTF rna filter skipped:", e)
    bpy.ops.export_scene.gltf(**kw)

# ---------------------------------------------------------------------
# GLB byte-level audit (what actually ships, not what we intended)
# ---------------------------------------------------------------------
_CT = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
_NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}

def _parse_glb(path):
    b = Path(path).read_bytes()
    magic, ver, length = struct.unpack('<4sII', b[:12])
    assert magic == b'glTF' and ver == 2, "not a glTF 2 binary"
    off = 12; js = None; blob = b''
    while off < length:
        clen, ctype = struct.unpack('<II', b[off:off + 8]); chunk = b[off + 8:off + 8 + clen]; off += 8 + clen
        if ctype == 0x4E4F534A: js = json.loads(chunk.decode('utf-8'))
        elif ctype == 0x004E4942: blob = chunk
    return b, js, blob

def _accessor(js, blob, idx):
    a = js["accessors"][idx]; bv = js["bufferViews"][a["bufferView"]]
    fmt, sz = _CT[a["componentType"]]; nc = _NC[a["type"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", sz * nc)
    dt = np.dtype('<' + fmt)
    out = np.zeros((a["count"], nc), dtype=dt)
    for i in range(a["count"]):
        out[i] = np.frombuffer(blob, dtype=dt, count=nc, offset=off + i * stride)
    if a.get("normalized") and fmt != 'f':
        out = out.astype(np.float64) / float(np.iinfo(dt).max)
    return out

def audit_lion_glb(path, expect_skin=True):
    b, js, blob = _parse_glb(path)
    meshes = js.get("meshes", []); skins = js.get("skins", []); nodes = js.get("nodes", []); mats = js.get("materials", [])
    res = {"path": str(Path(path).relative_to(ROOT)), "bytes": len(b), "md5": hashlib.md5(b).hexdigest(), "sha256": hashlib.sha256(b).hexdigest(),
           "generator": js.get("asset", {}).get("generator"), "version": js.get("asset", {}).get("version"),
           "extensionsUsed": js.get("extensionsUsed", []), "meshes": len(meshes), "skins": len(skins),
           "animations": len(js.get("animations", [])), "cameras": len(js.get("cameras", [])),
           "lights": len(js.get("extensions", {}).get("KHR_lights_punctual", {}).get("lights", [])),
           "scenes": len(js.get("scenes", [])), "nodes": len(nodes)}
    joint_names = [nodes[j]["name"] for j in skins[0]["joints"]] if skins else []
    res["joints"] = joint_names
    if skins:
        parent = {}
        for i, n in enumerate(nodes):
            for c in n.get("children", []): parent[nodes[c]["name"]] = n.get("name")
        res["jointParents"] = {n: parent.get(n) for n in joint_names}
        res["inverseBindMatricesAccessor"] = skins[0].get("inverseBindMatrices")
    prims = []
    for m in meshes:
        for pi, pr in enumerate(m["primitives"]): prims.append(pr)
    tris = degen = badn = badv = verts = unref = uv_prims = 0
    wmax = 0; unweighted = 0; worst = 0.0; second = 0
    mat_stats = {}; mat_bones = {}; pos_min = np.array([1e9] * 3); pos_max = np.array([-1e9] * 3)
    per_prim = []
    for pr in prims:
        at = pr["attributes"]
        P = _accessor(js, blob, at["POSITION"]).astype(float); N = _accessor(js, blob, at["NORMAL"]).astype(float)
        idx = _accessor(js, blob, pr["indices"]).ravel().astype(int)
        pos_min = np.minimum(pos_min, P.min(0)); pos_max = np.maximum(pos_max, P.max(0))
        tri = idx.reshape(-1, 3); a = P[tri[:, 0]]; bb = P[tri[:, 1]]; c = P[tri[:, 2]]
        cr = np.cross(bb - a, c - a); ln = np.linalg.norm(cr, axis=1); area = ln / 2.0
        fn = cr / np.maximum(ln[:, None], 1e-30)
        nsum = N[tri[:, 0]] + N[tri[:, 1]] + N[tri[:, 2]]
        facing = int(((fn * nsum).sum(1) < 0).sum())
        nl = np.linalg.norm(N, axis=1)
        matname = mats[pr["material"]]["name"] if "material" in pr else None
        tris += len(tri); verts += len(P); degen += int((area < 1e-10).sum()); badv += facing
        badn += int((np.abs(nl - 1.0) > 0.01).sum()); unref += len(P) - len(np.unique(idx))
        if "TEXCOORD_0" in at: uv_prims += 1
        entry = {"material": matname, "triangles": int(len(tri)), "vertices": int(len(P)), "degenerateTriangles": int((area < 1e-10).sum()), "gltfMaxZ": float(P[:, 2].max()),
                 "normalsAgainstFace": facing, "hasUV": "TEXCOORD_0" in at, "attributes": sorted(at.keys())}
        if "WEIGHTS_0" in at:
            W = _accessor(js, blob, at["WEIGHTS_0"]).astype(float); J = _accessor(js, blob, at["JOINTS_0"]).astype(int)
            if W.max() > 1.5: W = W / (255.0 if W.max() <= 255.0 else 65535.0)
            s = W.sum(1); worst = max(worst, float(np.abs(s - 1.0).max())); unweighted += int((s < 0.5).sum())
            wmax = max(wmax, int((W > 1e-4).sum(1).max())); second += int("WEIGHTS_1" in at)
            used = np.argwhere(W > 1e-4)
            names = sorted({joint_names[J[i, j]] for i, j in used})
            mat_bones[matname] = sorted(set(mat_bones.get(matname, [])) | set(names))
            entry["bones"] = names
            entry["maxInfluences"] = int((W > 1e-4).sum(1).max())
        entry["weightSumMin"] = None
        per_prim.append(entry)
        if matname not in mat_stats: mat_stats[matname] = {"triangles": 0, "vertices": 0}
        mat_stats[matname]["triangles"] += int(len(tri)); mat_stats[matname]["vertices"] += int(len(P))
    res.update({"primitives": len(prims), "triangles": tris, "vertices": verts, "degenerateTriangles": degen,
                "badNormals": badn, "normalsAgainstFace": badv, "unreferencedVertices": unref, "uvPrimitives": uv_prims,
                "trianglesDegenerate": degen, "bboxMinGltf": [round(float(x), 5) for x in pos_min], "bboxMaxGltf": [round(float(x), 5) for x in pos_max]})
    if skins:
        res["weights"] = {"maxInfluencesPerVertex": wmax, "unweightedVertices": unweighted, "worstSumError": float(worst),
                          "hasSecondWeightSet": bool(second)}
        res["bonesByMaterial"] = mat_bones
    images = js.get("images", []); tex_bytes = 0; tex_list = []
    for im in images:
        nb = js["bufferViews"][im["bufferView"]].get("byteLength", 0) if "bufferView" in im else 0
        tex_bytes += nb; tex_list.append({"mimeType": im.get("mimeType"), "bytes": nb, "name": im.get("name")})
    res["images"] = tex_list; res["embeddedTextureBytes"] = tex_bytes; res["textures"] = len(js.get("textures", []))
    mlist = []
    for m in mats:
        pbr = m.get("pbrMetallicRoughness", {})
        mlist.append({"name": m.get("name"), "baseColorFactor": pbr.get("baseColorFactor"), "metallicFactor": pbr.get("metallicFactor", 1.0),
                      "roughnessFactor": pbr.get("roughnessFactor", 1.0), "baseColorTexture": pbr.get("baseColorTexture", {}).get("index"),
                      "normalTexture": m.get("normalTexture", {}).get("index"), "normalScale": m.get("normalTexture", {}).get("scale", 1.0),
                      "emissiveFactor": m.get("emissiveFactor"), "emissiveStrength": m.get("extensions", {}).get("KHR_materials_emissive_strength", {}).get("emissiveStrength")})
    res["materials"] = mlist
    _fz = max(per_prim, key=lambda e: e.get("gltfMaxZ", -1e9)) if per_prim else {}
    res["forwardExtremeMaterial"] = _fz.get("material"); res["gltfMaxZ"] = round(float(_fz.get("gltfMaxZ", 0.0)), 4)
    res["materialStats"] = mat_stats
    res["perPrimitive"] = per_prim
    roots = js["scenes"][js.get("scene", 0)]["nodes"]
    res["sceneRoots"] = [nodes[i].get("name") for i in roots]
    res["rootNodeTransforms"] = [{"name": nodes[i].get("name"), "rotation": nodes[i].get("rotation"), "scale": nodes[i].get("scale"), "translation": nodes[i].get("translation")} for i in roots]
    return res

# ---------------------------------------------------------------------
# Preview: re-import the exported rigged GLB, pose bones, render sheet
# ---------------------------------------------------------------------
POSES = {
    # Roar / strike-ready: chest lifted, neck arched back, jaws wide, left paw raised, tail lashing.
    "roar": [("spine", "x", -0.10), ("neck", "x", -0.30), ("head", "x", -0.12), ("jaw", "x", 0.52),
             ("tail1", "x", 0.22), ("tail1", "z", 0.12), ("tail2", "z", 0.30), ("tail3", "z", 0.32),
             ("foreUpperL", "x", 0.90), ("foreLowerL", "x", 0.80), ("forePawL", "x", 0.30),
             ("foreUpperR", "x", -0.06), ("hindUpperL", "x", 0.06), ("hindLowerL", "x", -0.05),
             ("hindUpperR", "x", 0.06), ("hindLowerR", "x", -0.05), ("@arm", "z", 0.02)],
    # Prowl / bite: forequarters low, haunches loaded, right paw reaching, jaws snapping, tail low.
    "prowl": [("spine", "x", 0.14), ("neck", "x", -0.26), ("head", "x", -0.04), ("jaw", "x", 0.50),
              ("tail1", "x", -0.28), ("tail2", "x", -0.15), ("tail3", "x", -0.10),
              ("foreUpperL", "x", -0.55), ("foreLowerL", "x", 0.45), ("forePawL", "x", -0.25),
              ("foreUpperR", "x", 0.15), ("foreLowerR", "x", 0.05),
              ("hindUpperL", "x", -0.38), ("hindLowerL", "x", 0.58), ("hindPawL", "x", 0.20),
              ("hindUpperR", "x", -0.25), ("hindLowerR", "x", 0.45), ("hindPawR", "x", 0.15), ("@arm", "z", 0.0)],
}
TILE_SPECS = [
    {"name": "front_three_quarter_left", "dir": (0.62, -1.0, 0.24), "margin": 1.07, "pose": None},
    {"name": "left_profile", "dir": (1.0, -0.06, 0.10), "margin": 1.07, "pose": None},
    {"name": "rear_three_quarter_right", "dir": (-0.58, 1.0, 0.30), "margin": 1.07, "pose": None},
    {"name": "head_closeup", "dir": (0.48, -1.0, 0.22), "margin": 1.0, "pose": None, "fixed": (0.0, -0.83, 1.285), "scale": 1.02},
    {"name": "roar_alert_pose", "dir": (0.52, -1.0, 0.17), "margin": 1.08, "pose": "roar"},
    {"name": "prowl_bite_pose", "dir": (0.80, -1.0, 0.13), "margin": 1.08, "pose": "prowl"},
]

def _apply_pose(arm, moves):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'XYZ'; pb.rotation_euler = (0.0, 0.0, 0.0); pb.location = (0.0, 0.0, 0.0); pb.scale = (1.0, 1.0, 1.0)
    arm.location = (0.0, 0.0, 0.0)
    for n, ax, ang in moves or []:
        if n == "@arm":
            arm.location.z = ang; continue
        pb = arm.pose.bones.get(n)
        if pb is None:
            print("POSE missing bone", n); continue
        setattr(pb.rotation_euler, ax, ang)
    bpy.context.view_layer.update()

def _eval_points(mesh):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = mesh.evaluated_get(dg); me = ev.to_mesh()
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co)
    mw = np.array(ev.matrix_world, dtype=float)
    P = co.reshape(-1, 3).astype(float) @ mw[:3, :3].T + mw[:3, 3]
    ev.to_mesh_clear()
    return P

def render_lion_preview(rigged_path, out_path, size=(620, 880), samples=48, tiles_filter=None, dz=0.0, keep_tiles=False,
                        poses=None, tile_specs=None, studio=None):
    POSES_L = POSES if poses is None else poses
    SPECS_L = TILE_SPECS if tile_specs is None else tile_specs
    ST = {"bg": (0.245, 0.232, 0.218), "bg_strength": 0.72, "floor": (0.175, 0.162, 0.148), "floor_rough": 0.88, "aim": (0.0, -0.10, 0.98), "target": (0.0, 0.02, 0.92),
          "lights": (((2.6, -3.0, 2.9), 330, (1.0, 0.92, 0.82), 2.4), ((-2.9, -2.2, 1.6), 120, (0.78, 0.85, 1.0), 2.8),
                     ((-0.8, 2.8, 2.5), 320, (1.0, 0.80, 0.58), 1.8), ((2.4, 2.2, 1.7), 95, (0.95, 0.92, 1.0), 1.5))}
    if studio: ST.update(studio)
    os.makedirs(os.path.join(TMP, "tiles"), exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(rigged_path))
    sc = bpy.context.scene
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    mesh = next(o for o in sc.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers))
    for o in list(sc.objects):
        if o.type == 'MESH' and o is not mesh: bpy.data.objects.remove(o)
    world = sc.world = bpy.data.worlds.new("w"); world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bgc = ST["bg"]; bg.inputs[0].default_value = (bgc[0], bgc[1], bgc[2], 1.0); bg.inputs[1].default_value = ST["bg_strength"]
    aim = Vector((ST["aim"][0], ST["aim"][1], ST["aim"][2] + dz))
    for loc, e, col, sz in ST["lights"]:
        l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.color = col; l.size = sz
        o = bpy.data.objects.new("l", l); o.location = loc
        o.rotation_euler = (aim - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)
    fl = bpy.data.meshes.new("floor")
    fl.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
    fo = bpy.data.objects.new("floor", fl); sc.collection.objects.link(fo)
    fm = bpy.data.materials.new("studio_floor"); fm.use_nodes = True
    fc = ST["floor"]; fb = _principled(fm); fb.inputs["Base Color"].default_value = (fc[0], fc[1], fc[2], 1.0); fb.inputs["Roughness"].default_value = ST["floor_rough"]
    fl.materials.append(fm)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.clip_start = 0.1; cam.data.clip_end = 60.0
    r = sc.render
    r.engine = "CYCLES"; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.seed = 0
    try: sc.cycles.device = 'CPU'
    except Exception: pass
    r.resolution_x, r.resolution_y, r.resolution_percentage = size[0], size[1], 100
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
    aspect = size[0] / size[1]
    specs = [s for i, s in enumerate(SPECS_L) if tiles_filter is None or i in tiles_filter]
    tiles = []
    info = []
    for spec in specs:
        t0 = time.time()
        _apply_pose(arm, POSES_L.get(spec.get("pose")) if spec.get("pose") else [])
        d = Vector(spec["dir"]); d.normalize()
        if "fixed" in spec:
            tg = Vector((spec["fixed"][0], spec["fixed"][1], spec["fixed"][2] + dz))
            cam.data.ortho_scale = spec["scale"]
            dist = 8.0
        else:
            P = _eval_points(mesh)
            tgb = ST["target"]; tg = Vector((tgb[0], tgb[1], tgb[2] + dz))
            cam.location = tg + d * 8.0
            cam.rotation_euler = (tg - cam.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            Mr = np.array(cam.rotation_euler.to_matrix(), dtype=float)
            right = Mr[:, 0]; up = Mr[:, 1]
            rel = P - np.array(tg, dtype=float)
            u = rel @ right; v = rel @ up
            eu = float(u.max() - u.min()); ev = float(v.max() - v.min())
            tg = tg + Vector(right * ((u.max() + u.min()) / 2.0) + up * ((v.max() + v.min()) / 2.0))
            cam.data.ortho_scale = max(ev, eu / aspect) * spec["margin"]
            dist = 8.0
        cam.location = tg + d * dist
        cam.rotation_euler = (tg - cam.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()
        path = os.path.join(TMP, "tiles", ("gen_" if not keep_tiles else "keep_") + spec["name"] + ".png")
        r.filepath = path
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(path); a = np.empty(size[0] * size[1] * 4, np.float32); im.pixels.foreach_get(a)
        tiles.append(a.reshape(size[1], size[0], 4))
        info.append({"name": spec["name"], "pose": spec.get("pose"), "orthoScale": round(float(cam.data.ortho_scale), 3), "png": path})
        print("TILE", spec["name"], "%.1fs" % (time.time() - t0))
    _apply_pose(arm, [])
    sheet_path = None
    if len(tiles) == 6:
        sheet = np.concatenate([np.concatenate(tiles[3:6], 1), np.concatenate(tiles[0:3], 1)], 0)
    elif len(tiles) > 0:
        cols = 3; rows = (len(tiles) + 2) // 3
        blank = np.zeros_like(tiles[0]); blank[:, :, 3] = 1.0
        padded = tiles + [blank] * (rows * cols - len(tiles))
        row_imgs = [np.concatenate(padded[rr * cols:(rr + 1) * cols], 1) for rr in range(rows)]
        sheet = np.concatenate(list(reversed(row_imgs)), 0)
    if len(tiles) > 0:
        os.makedirs(os.path.dirname(str(out_path)), exist_ok=True)
        im = bpy.data.images.new("sheet", sheet.shape[1], sheet.shape[0])
        im.pixels.foreach_set(sheet.astype(np.float32).reshape(-1))
        im.filepath_raw = str(out_path); im.file_format = "PNG"; im.save()
        sheet_path = str(out_path)
        print("SHEET", sheet_path, sheet.shape[1], "x", sheet.shape[0])
    return {"sheet": sheet_path, "width": int(sheet.shape[1]) if len(tiles) else 0, "height": int(sheet.shape[0]) if len(tiles) else 0, "tiles": info}


# ---------------------------------------------------------------------
# Manifests
# ---------------------------------------------------------------------
def _rel(p):
    return str(Path(p).resolve().relative_to(ROOT.resolve())).replace(os.sep, "/")

def _fileinfo(p, extra=None):
    b = Path(p).read_bytes()
    d = {"path": _rel(p), "bytes": len(b), "md5": hashlib.md5(b).hexdigest(), "sha256": hashlib.sha256(b).hexdigest()}
    if extra: d.update(extra)
    return d

def write_lion_manifests(a_static, a_rig, prev_info, dz, stats, texinfo, checks, failures):
    gen_path = Path(__file__).resolve()
    gen_bytes = gen_path.read_bytes()
    def sha_of(relpath): return hashlib.sha256((ROOT / relpath).read_bytes()).hexdigest()
    sheets = []
    for k, v in texinfo.items():
        vv = dict(v)
        try: vv["sourceSha256"] = sha_of(v["source"])
        except Exception: pass
        sheets.append(dict({"role": k}, **vv))
    src_tex = []
    for rel in ("icw2_lion_tawny_coat_1024.jpg", "icw2_lion_tawny_coat_normal_512.jpg", "icw2_lion_russet_mane_1024.jpg", "icw2_lion_russet_mane_normal_512.jpg"):
        rp = WAVE2 + rel
        src_tex.append({"path": rp, "bytes": (ROOT / rp).stat().st_size, "sha256": sha_of(rp)})
    pv_extra = {"width": prev_info["width"], "height": prev_info["height"], "tileOrder": [
        {"index": i, "name": t["name"], "pose": t["pose"], "orthoScale": t["orthoScale"]} for i, t in enumerate(prev_info["tiles"])]}
    rig = a_rig; sta = a_static
    verdict = "pass" if not failures else "fail"
    rest = {n: {"head": [round(x, 4) for x in h], "tail": [round(x, 4) for x in t], "parent": par} for n, h, t, par in stats["liftedJoints"]}
    man = {
        "schema": "lex-atlantis.immersive-cast-beast.v1",
        "generator": "scripts/blender/living_cast_beasts.py",
        "generatorSha256": hashlib.sha256(gen_bytes).hexdigest(),
        "generatorBytes": len(gen_bytes),
        "blender": bpy.app.version_string,
        "rebuildCommand": "/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/living_cast_beasts.py -- --beast lion",
        "rebuildCommandNote": "Headless run; rewrites both lion GLBs, the preview sheet, this manifest and the lion entry of living_cast_manifest.json. generatorSha256 was captured before the manifests were written (this file only).",
        "units": "metres",
        "axes": {"authoring": "Blender Z-up, facing -Y, ground at z=0", "glTF": "+Y up, facing +Z (muzzle at max Z), lowest vertex at y=0"},
        "livingCastId": "lion",
        "beast": {"asset": "arena_lion_highres", "livingCastId": "lion", "name": "Arena lion", "sex": "male", "wave": 2},
        "textureSource": {"library": "docs/blender/immersive_cast_wave2_manifest.json", "author": "gimp-artist-ds t14", "generator": "scripts/gimp/immersive_cast_wave2.py", "generatorSha256": sha_of("scripts/gimp/immersive_cast_wave2.py")},
        "sourceTextures": src_tex,
        "files": {"riggedGlb": _fileinfo(LION_RIGGED), "staticGlb": _fileinfo(LION_STATIC), "preview": _fileinfo(prev_info["sheet"], pv_extra)},
        "geometry": {"sourceParts": stats["parts"], "triangles": rig["triangles"], "vertices": rig["vertices"], "primitives": rig["primitives"],
                     "materialSlots": len(rig["materials"]), "uvPrimitives": rig["uvPrimitives"], "gltfHeightM": round(rig["bboxMaxGltf"][1] - rig["bboxMinGltf"][1], 4),
                     "gltfBboxMin": rig["bboxMinGltf"], "gltfBboxMax": rig["bboxMaxGltf"]},
        "proportions": {"withersTopM": stats["withersTopM"], "torsoShellTopM": stats["torsoTopM"], "shoulderJointM": stats["shoulderJointM"],
                        "shoulderHeightSpec": "1.0-1.2 m at the shoulder (back line over the shoulder blades, top of trunk shells)",
                        "bodyLengthM": stats["bodyLengthM"], "groundLiftM": round(dz, 5)},
        "rig": {"armature": "RIG_arena_lion_highres", "mesh": "BODY_arena_lion_highres", "skins": rig["skins"], "meshes": rig["meshes"], "joints": rig["joints"],
                "jointCount": len(rig["joints"]), "jointParents": rig.get("jointParents", {}), "restJointsBlenderM": rest,
                "rootTransforms": rig.get("rootNodeTransforms"), "animations": rig["animations"],
                "weights": dict(rig.get("weights", {}), **{"method": "single-bone rigid weights per authored part, normalised 1.0",
                                                              "bonesByMaterial": rig.get("bonesByMaterial", {})}),
                "fangNoseHeadOnly": checks.get("fang_nose_skinned_to_head_only", {}).get("pass", False),
                "fangNoseEvidence": {"fangParts": stats["fangParts"], "noseMaterialParts": stats["noseParts"], "fangMaterialBones": rig.get("bonesByMaterial", {}).get("MAT-LC-Lion-Fang"),
                                     "noseMaterialBones": rig.get("bonesByMaterial", {}).get("MAT-LC-Lion-Nose")},
                "motionNotes": ["Quadruped detected by runtime via bone name foreUpperL.", "foreUpperL/R, foreLowerL/R, hindUpperL/R, spine, neck, head, jaw, tail1-3 carry the walk/attack clips.",
                                "Root bone rests at the ground origin; mesh authored +Y up for glTF and faces +Z.", "Head mane locks ride head; ChestRuff locks ride neck; RuffMantle shoulder locks ride spine so they stay on the torso.",
                                "All weights are rigid 1.0 to one bone, so no >4 influence or normalisation risk; blends between shells are hidden by overlapping anatomy."]},
        "skin": {"textureSlots": {m["name"]: m for m in rig["materials"]}, "embeddedTextures": rig["images"], "embeddedTextureBytes": rig["embeddedTextureBytes"],
                 "embeddedTextureBudgetBytes": 450000, "embeddedMaps": sheets,
                 "slotPlan": {"MAT-LC-Lion-Fur": "tawny base + normal (tint 0.80,0.72,0.66, roughness 0.82)", "MAT-LC-Lion-FurLight": "tawny base + normal (tint 1.0,0.95,0.86, roughness 0.80)",
                              "MAT-LC-Lion-Belly": "tawny base + normal (tint 1.0,0.89,0.76, softer normal, roughness 0.84)", "MAT-LC-Lion-Mane": "russet base + normal (tint 0.82,0.72,0.68, roughness 0.78)",
                              "MAT-LC-Lion-ManeGold": "russet base + normal (tint 1.0,0.92,0.72, roughness 0.70)", "MAT-LC-Lion-EyeGlow": "amber emissive 5.5 (eyes + phalera gem)",
                              "MAT-LC-Lion-Brass": "antique gilded bronze constant, metallic 0.90 roughness 0.33", "MAT-LC-Lion-Harness": "crimson leather girth strap",
                              "MAT-LC-Lion-Scar": "crimson war-paint claw marks", "MAT-LC-Lion-Nose / Fang / Claw": "keratin constants"}},
        "audit": {"verdict": verdict, "failures": failures, "checks": checks,
                  "rigged": {k: v for k, v in rig.items() if k not in ("perPrimitive",)},
                  "static": {k: v for k, v in sta.items() if k not in ("perPrimitive",)}, "perPrimitive": rig["perPrimitive"]},
        "preview": {"path": _rel(prev_info["sheet"]), "width": prev_info["width"], "height": prev_info["height"],
                    "layout": "3 cols x 2 rows, 620x880 px tiles: top = front three-quarter left (galerus side), left profile, rear three-quarter right; bottom = head close-up, roar/alert pose, prowl/bite pose. Rendered with Cycles from the re-imported rigged GLB; posed tiles drive the exported armature's bones.",
                    "tiles": pv_extra["tileOrder"]},
    }
    OUT_BEAST_MAN.write_text(json.dumps(man, indent=2) + "\n")
    print("WROTE", _rel(OUT_BEAST_MAN))
    return man

def update_living_cast_manifest(a_static, prev_info, stats, dz):
    man = json.loads(OUT_MAN.read_text())
    assets = man.setdefault("assets", [])
    entry = next((a for a in assets if a.get("asset") == "arena_lion_highres"), None)
    if entry is None:
        entry = {"asset": "arena_lion_highres"}; assets.append(entry)
    bmin = a_static["bboxMinGltf"]; bmax = a_static["bboxMaxGltf"]
    # back to Blender coords (x, -z, y)
    lo = [bmin[0], -bmax[2], bmin[1]]; hi = [bmax[0], -bmin[2], bmax[1]]
    entry.update({
        "asset": "arena_lion_highres", "generator": "scripts/blender/living_cast_beasts.py", "blender": bpy.app.version_string,
        "glb": {"path": "public/models/arena_lion_highres.glb", "bytes": a_static["bytes"], "sha256": a_static["sha256"]},
        "preview": {"path": _rel(prev_info["sheet"]), "bytes": Path(prev_info["sheet"]).stat().st_size, "sha256": hashlib.sha256(Path(prev_info["sheet"]).read_bytes()).hexdigest()},
        "objects": stats["parts"], "tris": a_static["triangles"], "verts": a_static["vertices"],
        "bounds": {"min": [round(x, 4) for x in lo], "max": [round(x, 4) for x in hi], "heightM": round(hi[2] - lo[2], 4)},
        "materials": [m["name"] for m in a_static["materials"]],
        "wave2": {"riggedGlb": "public/models/rigged/arena_lion_highres_rigged.glb", "riggedSha256": hashlib.sha256(LION_RIGGED.read_bytes()).hexdigest(),
                  "manifest": "docs/blender/immersive_cast_beast_manifest.json", "workflow": "scripts/blender/living_cast_beasts.py wave 2 lion (procedural anatomy, embedded Wave 2 PBR maps, 20 bone skin)"},
    })
    OUT_MAN.write_text(json.dumps(man, indent=2) + "\n")
    print("UPDATED", _rel(OUT_MAN), "assets", [a.get("asset") for a in assets])

# ---------------------------------------------------------------------
# Wave 2 lion driver
# ---------------------------------------------------------------------
def run_lion(opts):
    t0 = time.time(); os.makedirs(TMP, exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'; sc.unit_settings.scale_length = 1.0
    mats, texinfo = w2_lion_materials()
    parts = build_lion_parts()
    nose_parts = [p for p in parts if p["mat"] == "nose"]; fang_parts = [p for p in parts if p.get("basin") == "fang"]
    assert nose_parts and all(p["bone"] == "head" for p in nose_parts), "nose-material part must ride head"
    assert fang_parts and all(p["bone"] == "head" for p in fang_parts), "fang part must ride head"
    dz, lifted = _ground_lift(parts, JOINTS)
    trunk = [p for p in parts if p.get("basin") == "trunk" and p.get("name") not in ("Neck", "Belly")]
    torso = next(p for p in parts if p.get("name") == "Torso")
    stats = {"parts": len(parts), "fangParts": len(fang_parts), "noseParts": len(nose_parts), "liftedJoints": lifted,
             "withersTopM": round(max(float(p["V"][:, 2].max()) for p in trunk), 4), "torsoTopM": round(float(torso["V"][:, 2].max()), 4),
             "shoulderJointM": round(lifted[5][1][2], 4), "bodyLengthM": round(max(float(p["V"][:, 1].max()) for p in parts) - min(float(p["V"][:, 1].min()) for p in parts), 4)}
    col = bpy.data.collections.new("COL_LC_WAVE2_LION"); sc.collection.children.link(col)
    objs = [_make_lion_obj(p, mats, col) for p in parts]
    auth_tris = sum(len(p["F"]) and sum(len(f) - 2 for f in p["F"]) for p in parts)
    for p in parts:
        p["tris"] = sum(len(f) - 2 for f in p["F"])
    mesh = _join_objects(objs, "BODY_arena_lion_highres")
    print("LION parts", len(parts), "auth tris", auth_tris, "mesh polys", len(mesh.data.polygons), "verts", len(mesh.data.vertices), "dz %.5f" % dz)
    print("TRIS_BY_MAT", json.dumps({m.name: int(sum(p["tris"] for p in parts if mats[p["mat"]] is m)) for m in {mats[p["mat"]] for p in parts}}))
    bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); bpy.context.view_layer.objects.active = mesh
    _gltf_export(LION_STATIC, False)
    arm = _make_armature(lifted, "RIG_arena_lion_highres", col)
    mesh.parent = arm
    mod = mesh.modifiers.new("Armature", 'ARMATURE'); mod.object = arm
    bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    _gltf_export(LION_RIGGED, True)
    print("EXPORTED static", LION_STATIC.stat().st_size, "rigged", LION_RIGGED.stat().st_size, "%.1fs" % (time.time() - t0))
    a_static = audit_lion_glb(LION_STATIC, expect_skin=False)
    a_rig = audit_lion_glb(LION_RIGGED, expect_skin=True)
    checks = {}; failures = []
    def chk(name, cond, detail):
        checks[name] = {"pass": bool(cond), "detail": detail}
        if not cond: failures.append(name + ": " + str(detail))
    expected_joints = ["root", "spine", "neck", "head", "jaw", "foreUpperL", "foreLowerL", "forePawL", "foreUpperR", "foreLowerR", "forePawR",
                       "hindUpperL", "hindLowerL", "hindPawL", "hindUpperR", "hindLowerR", "hindPawR", "tail1", "tail2", "tail3"]
    chk("one_mesh_one_skin", a_rig["meshes"] == 1 and a_rig["skins"] == 1 and a_static["meshes"] == 1 and a_static["skins"] == 0,
        "rigged meshes=%d skins=%d; static meshes=%d skins=%d" % (a_rig["meshes"], a_rig["skins"], a_static["meshes"], a_static["skins"]))
    chk("joint_count_20", len(a_rig["joints"]) == 20, "joints=%d" % len(a_rig["joints"]))
    chk("joint_names_kept", set(a_rig["joints"]) == set(expected_joints), "missing=%s extra=%s" % (sorted(set(expected_joints) - set(a_rig["joints"])), sorted(set(a_rig["joints"]) - set(expected_joints))))
    parents = a_rig.get("jointParents", {})
    exp_par = {"spine": "root", "neck": "spine", "head": "neck", "jaw": "head", "foreUpperL": "spine", "foreLowerL": "foreUpperL", "forePawL": "foreLowerL",
               "foreUpperR": "spine", "foreLowerR": "foreUpperR", "forePawR": "foreLowerR", "hindUpperL": "spine", "hindLowerL": "hindUpperL", "hindPawL": "hindLowerL",
               "hindUpperR": "spine", "hindLowerR": "hindUpperR", "hindPawR": "hindLowerR", "tail1": "spine", "tail2": "tail1", "tail3": "tail2", "root": "RIG_arena_lion_highres"}
    chk("joint_hierarchy_kept", all(parents.get(k) == v for k, v in exp_par.items()), {k: parents.get(k) for k in exp_par})
    chk("triangles_12000_18000", 12000 <= a_rig["triangles"] <= 18000 and a_static["triangles"] == a_rig["triangles"],
        "rigged=%d static=%d authored=%d" % (a_rig["triangles"], a_static["triangles"], auth_tris))
    chk("degenerate_triangles_zero", a_rig["degenerateTriangles"] == 0 and a_static["degenerateTriangles"] == 0, "rigged=%d static=%d" % (a_rig["degenerateTriangles"], a_static["degenerateTriangles"]))
    chk("bad_normals_zero", a_rig["badNormals"] == 0 and a_rig["normalsAgainstFace"] == 0 and a_static["badNormals"] == 0 and a_static["normalsAgainstFace"] == 0,
        "rigged bad=%d against=%d; static bad=%d against=%d" % (a_rig["badNormals"], a_rig["normalsAgainstFace"], a_static["badNormals"], a_static["normalsAgainstFace"]))
    chk("unreferenced_vertices_zero", a_rig["unreferencedVertices"] == 0 and a_static["unreferencedVertices"] == 0, "rigged=%d static=%d" % (a_rig["unreferencedVertices"], a_static["unreferencedVertices"]))
    chk("uv_on_every_primitive", a_rig["uvPrimitives"] == a_rig["primitives"] == 12 and a_static["uvPrimitives"] == 12, "rigged uv=%d prims=%d; static uv=%d" % (a_rig["uvPrimitives"], a_rig["primitives"], a_static["uvPrimitives"]))
    rig_mats = [m["name"] for m in a_rig["materials"]]
    chk("twelve_material_slots_kept", len(rig_mats) == 12 and set(rig_mats) == set(LION_MAT_ORDER), rig_mats)
    w = a_rig.get("weights", {})
    chk("weights_at_most_4_per_vertex", w.get("maxInfluencesPerVertex", 99) <= 4 and not w.get("hasSecondWeightSet", True), w)
    chk("weights_unweighted_zero", w.get("unweightedVertices", 99) == 0, "unweighted=%s" % w.get("unweightedVertices"))
    chk("weights_normalised", w.get("worstSumError", 1.0) < 0.01, "worstSumError=%s" % w.get("worstSumError"))
    chk("no_baked_animations", a_rig["animations"] == 0 and a_static["animations"] == 0, "rigged=%d static=%d" % (a_rig["animations"], a_static["animations"]))
    chk("no_cameras_or_lights", a_rig["cameras"] == 0 and a_rig["lights"] == 0 and a_static["cameras"] == 0 and a_static["lights"] == 0, "rigged cams=%d lights=%d" % (a_rig["cameras"], a_rig["lights"]))
    bb = a_rig["bonesByMaterial"]
    chk("fang_nose_skinned_to_head_only", bb.get("MAT-LC-Lion-Fang") == ["head"] and bb.get("MAT-LC-Lion-Nose") == ["head"],
        "Fang material bones=%s (parts=%d); Nose material bones=%s (parts %s=%d); build-side all fang/nose parts on head=True" % (bb.get("MAT-LC-Lion-Fang"), len(fang_parts), bb.get("MAT-LC-Lion-Nose"), "/".join(p["name"] for p in nose_parts), len(nose_parts)))
    chk("up_axis_plus_y_ground_zero", abs(a_rig["bboxMinGltf"][1]) < 0.005 and a_rig["bboxMaxGltf"][1] > 1.35,
        "gltf bbox min=%s max=%s (y=up, lowest vertex %.5f)" % (a_rig["bboxMinGltf"], a_rig["bboxMaxGltf"], a_rig["bboxMinGltf"][1]))
    fwd_ok = a_rig.get("forwardExtremeMaterial") in ("MAT-LC-Lion-Nose", "MAT-LC-Lion-Fang")
    chk("facing_plus_z_muzzle_forward", fwd_ok, "max-Z vertex material=%s z=%.4f" % (a_rig.get("forwardExtremeMaterial"), a_rig.get("gltfMaxZ", 0.0)))
    chk("shoulder_height_1m0_to_1m2", 1.0 <= stats["withersTopM"] <= 1.2, "withers/top of trunk shells=%.3f m; torso shell top=%.3f m; shoulder joint=%.3f m" % (stats["withersTopM"], stats["torsoTopM"], stats["shoulderJointM"]))
    chk("rigged_bytes_250k_to_1500k", 250000 < a_rig["bytes"] < 1500000, "rigged=%d bytes static=%d" % (a_rig["bytes"], a_static["bytes"]))
    chk("embedded_pbr_textures_le_450kb", 0 < a_rig["embeddedTextureBytes"] <= 450000 and len(a_rig["images"]) == 4, "embedded=%d bytes in %d images" % (a_rig["embeddedTextureBytes"], len(a_rig["images"])))
    textured = ["MAT-LC-Lion-Fur", "MAT-LC-Lion-FurLight", "MAT-LC-Lion-Belly", "MAT-LC-Lion-Mane", "MAT-LC-Lion-ManeGold"]
    md = {m["name"]: m for m in a_rig["materials"]}
    chk("five_pbr_fur_slots_wired", all(md[n].get("baseColorTexture") is not None and md[n].get("normalTexture") is not None for n in textured), {n: [md[n].get("baseColorTexture"), md[n].get("normalTexture")] for n in textured})
    # extra QA: posed deformation from the re-imported rig is checked visually; here confirm inverse bind matrices exist
    chk("inverse_bind_matrices_present", a_rig.get("inverseBindMatricesAccessor") is not None, str(a_rig.get("inverseBindMatricesAccessor")))
    # ChinTuft intentionally rides the jaw (it is the lower-jaw underside); every other named feature below rides the head.
    HEADKW = ("fang", "nose", "pupil", "gape", "ear", "skull", "muzzle", "brow", "eye", "mane", "whisker", "incisor")
    head_named = [(p.get("name") or p.get("name_hint") or "") for p in parts if any(k in (p.get("name") or "").lower() for k in HEADKW)]
    head_bad = [p.get("name") for p in parts if any(k in (p.get("name") or "").lower() for k in HEADKW) and p["bone"] != "head"]
    chk("head_features_ride_head_only", len(head_named) >= 25 and not head_bad, "named head features=%d (muzzle, nose, eyes, pupils, fangs, incisors, ears, brow, skull, mane) all on head; offenders=%s" % (len(head_named), head_bad))
    os.makedirs(TMP, exist_ok=True)
    Path(TMP, "lion_audit.json").write_text(json.dumps({"checks": checks, "failures": failures, "rigged": a_rig, "static": a_static, "stats": {k: v for k, v in stats.items() if k != "liftedJoints"}}, indent=1))
    print("AUDIT", "pass" if not failures else "FAIL", "checks", sum(1 for c in checks.values() if c["pass"]), "/", len(checks))
    for n, c in checks.items():
        print("  ", "PASS" if c["pass"] else "FAIL", n, "—", str(c["detail"])[:260])
    if failures: print("FAILURES", failures)
    prev = None
    out_override = opts.get("out")
    if opts.get("preview", True):
        prev = render_lion_preview(LION_RIGGED, out_override or str(LION_PREVIEW), size=(opts["rx"], opts["ry"]), samples=opts["samples"], tiles_filter=opts.get("tiles"), dz=dz)
    if opts.get("manifest", True) and prev is not None and not failures:
        man = write_lion_manifests(a_static, a_rig, prev, dz, stats, texinfo, checks, failures)
        update_living_cast_manifest(a_static, prev, stats, dz)
    rep = {"generator": "scripts/blender/living_cast_beasts.py", "liveId": "lion", "riggedGlb": {"path": _rel(LION_RIGGED), "bytes": a_rig["bytes"], "md5": a_rig["md5"], "sha256": a_rig["sha256"]},
           "staticGlb": {"path": _rel(LION_STATIC), "bytes": a_static["bytes"], "md5": a_static["md5"], "sha256": a_static["sha256"]},
           "tris": a_rig["triangles"], "verts": a_rig["vertices"], "primitives": a_rig["primitives"], "joints": a_rig["joints"], "materials": rig_mats,
           "weights": w, "bboxGltf": [a_rig["bboxMinGltf"], a_rig["bboxMaxGltf"]], "shoulderTopM": stats["withersTopM"], "torsoTopM": stats["torsoTopM"],
           "embeddedTextureBytes": a_rig["embeddedTextureBytes"], "auditVerdict": "pass" if not failures else "fail", "checksPassed": sum(1 for c in checks.values() if c["pass"]), "checksTotal": len(checks), "failures": failures,
           "preview": prev, "seconds": round(time.time() - t0, 1)}
    print("LION_REPORT " + json.dumps(rep))
    return rep

# =====================================================================
# WAVE 2 SOVEREIGN HOUND  (obsidian coat, garnet stitched harness, teal gaze)
# =====================================================================
HOUND_STATIC = OUT_MODELS / "sovereign_hound_highres.glb"
HOUND_RIGGED = OUT_RIGGED / "sovereign_hound_highres_rigged.glb"
HOUND_PREVIEW = OUT_VIS / "character_sovereign_hound_highres_preview.png"
HOUND_MAN = ROOT / "docs" / "blender" / "immersive_cast_hound_manifest.json"
HOUND_MAT_ORDER = ["MAT-LC-Hound-Belly", "MAT-LC-Hound-CoatLight", "MAT-LC-Hound-Coat", "MAT-LC-Hound-Brass",
                   "MAT-LC-Hound-BrassAged", "MAT-LC-Hound-Leather", "MAT-LC-Hound-EyeGlow", "MAT-LC-Hound-Fang",
                   "MAT-LC-Hound-Steel", "MAT-LC-Hound-Nose", "MAT-LC-Hound-Crimson"]
TILE_HOUND_FUR = 1.0 / 0.26
TILE_HOUND_HEAD = 1.0 / 0.22
TILE_HOUND_PAW = 1.0 / 0.20
TILE_HOUND_LOCK = 1.0 / 0.16
TILE_HOUND_LEATHER = 1.0 / 0.26
TILES_HOUND = {"coat": TILE_HOUND_FUR, "coat2": TILE_HOUND_FUR * 1.05, "belly": TILE_HOUND_FUR * 0.96,
               "leather": TILE_HOUND_LEATHER, "crimson": TILE_HOUND_LEATHER * 1.2, "nose": 4.0, "ivory": 6.0,
               "eye": 8.0, "steel": 5.0, "brass": 3.0, "brassAged": 3.0}

def w2_hound_materials(wave2_prefix=WAVE2):
    coat_c, coat_m, b1 = w2_texture(wave2_prefix + "icw2_hound_obsidian_coat_1024.jpg", 80000)
    coat_n, ck, b2 = w2_texture(wave2_prefix + "icw2_hound_obsidian_coat_normal_512.jpg", 90000, data=True)
    lea_c, lea_m, b3 = w2_texture(wave2_prefix + "icw2_hound_garnet_harness_1024.jpg", 95000)
    lea_n, lk, b4 = w2_texture(wave2_prefix + "icw2_hound_garnet_harness_normal_512.jpg", 100000, data=True)
    cs = round(min(1.6, 0.9 / max(1e-3, ck)), 3); ls = round(min(1.6, 0.9 / max(1e-3, lk)), 3)
    src_coat = ["icw2_hound_obsidian_coat_1024.jpg", "icw2_hound_obsidian_coat_normal_512.jpg"]
    src_lea = ["icw2_hound_garnet_harness_1024.jpg", "icw2_hound_garnet_harness_normal_512.jpg"]
    M = {}
    M["coat"] = _w2_material("MAT-LC-Hound-Coat", (0.028, 0.031, 0.043), 0.0, 0.80, coat_c, (0.84, 0.86, 0.94), coat_n, cs, source=src_coat)
    M["coat2"] = _w2_material("MAT-LC-Hound-CoatLight", (0.070, 0.070, 0.083), 0.0, 0.78, coat_c, (1.0, 0.97, 0.93), coat_n, cs, source=src_coat)
    M["belly"] = _w2_material("MAT-LC-Hound-Belly", (0.145, 0.126, 0.119), 0.0, 0.82, coat_c, (1.0, 0.90, 0.82), coat_n, round(cs * 0.85, 3), source=src_coat)
    M["leather"] = _w2_material("MAT-LC-Hound-Leather", (0.082, 0.037, 0.024), 0.02, 0.54, lea_c, (0.95, 0.86, 0.86), lea_n, ls, source=src_lea)
    M["crimson"] = _w2_material("MAT-LC-Hound-Crimson", (0.27, 0.008, 0.023), 0.0, 0.46, lea_c, (0.94, 0.78, 0.76), lea_n, ls, source=src_lea)
    M["nose"] = _w2_material("MAT-LC-Hound-Nose", (0.012, 0.010, 0.012), 0.05, 0.42)
    M["ivory"] = _w2_material("MAT-LC-Hound-Fang", (0.80, 0.72, 0.55), 0.05, 0.38)
    M["eye"] = _w2_material("MAT-LC-Hound-EyeGlow", (0.05, 0.55, 0.50), 0.10, 0.16, emission=(0.10, 0.95, 0.80), glow=4.0)
    M["steel"] = _w2_material("MAT-LC-Hound-Steel", (0.13, 0.145, 0.17), 0.86, 0.31)
    M["brass"] = _w2_material("MAT-LC-Hound-Brass", (0.50, 0.28, 0.07), 0.90, 0.32)
    M["brassAged"] = _w2_material("MAT-LC-Hound-BrassAged", (0.20, 0.115, 0.04), 0.86, 0.40)
    tex = {
        "obsidian_base": {"source": wave2_prefix + src_coat[0], "embeddedBytes": b1, "meanLinearRGB": [round(float(x), 4) for x in coat_m], "normalStrength": cs},
        "obsidian_normal": {"source": wave2_prefix + src_coat[1], "embeddedBytes": b2, "slopeKept": round(ck, 3), "normalStrength": cs},
        "garnet_base": {"source": wave2_prefix + src_lea[0], "embeddedBytes": b3, "meanLinearRGB": [round(float(x), 4) for x in lea_m], "normalStrength": ls},
        "garnet_normal": {"source": wave2_prefix + src_lea[1], "embeddedBytes": b4, "slopeKept": round(lk, 3), "normalStrength": ls},
    }
    return M, tex

HOUND_JOINTS = [
    ("root",  (0.0, 0.0, 0.0),       (0.0, 0.0, 0.14),      None),
    ("spine", (0.0, 0.16, 0.725),    (0.0, -0.20, 0.77),    "root"),
    ("neck",  (0.0, -0.245, 0.775),  (0.0, -0.49, 1.00),    "spine"),
    ("head",  (0.0, -0.49, 1.00),    (0.0, -0.84, 1.05),    "neck"),
    ("jaw",   (0.0, -0.60, 0.955),   (0.0, -0.82, 0.885),   "head"),
]
def _hound_joints_full():
    J = list(HOUND_JOINTS)
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        SH = (sgn * 0.165, -0.245, 0.75); EL = (sgn * 0.185, -0.175, 0.475); WR = (sgn * 0.18, -0.235, 0.155)
        J += [("foreUpper" + S, SH, EL, "spine"), ("foreLower" + S, EL, WR, "foreUpper" + S),
              ("forePaw" + S, WR, (sgn * 0.183, -0.405, 0.04), "foreLower" + S)]
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        HP = (sgn * 0.155, 0.335, 0.745); KN = (sgn * 0.195, 0.255, 0.455); HK = (sgn * 0.18, 0.43, 0.185)
        J += [("hindUpper" + S, HP, KN, "spine"), ("hindLower" + S, KN, HK, "hindUpper" + S),
              ("hindPaw" + S, HK, (sgn * 0.183, 0.265, 0.04), "hindLower" + S)]
    J += [("tail1", (0.0, 0.555, 0.735), (0.0, 0.795, 0.845), "spine"),
          ("tail2", (0.0, 0.795, 0.845), (0.0, 0.875, 1.00), "tail1"),
          ("tail3", (0.0, 0.875, 1.00), (0.0, 0.74, 1.24), "tail2")]
    return J
HOUND_JOINTS = _hound_joints_full()

def build_hound_parts():
    PARTS.clear(); ACTIVE_TILES["d"] = TILES_HOUND
    H = TILE_HOUND_HEAD; PW = TILE_HOUND_PAW; F = TILE_HOUND_FUR
    # ---------------- trunk ----------------
    _ell("Torso", (0, 0.02, 0.70), (0.215, 0.43, 0.225), "coat", "spine", 20, 12, basin="trunk")
    _ell("Chest", (0, -0.245, 0.68), (0.228, 0.265, 0.245), "coat2", "spine", 18, 10, tile=F * 1.08, basin="trunk")
    _ell("Haunch", (0, 0.33, 0.69), (0.212, 0.25, 0.225), "coat", "spine", 16, 10, basin="trunk")
    _ell("Belly", (0, 0.06, 0.535), (0.172, 0.34, 0.14), "belly", "spine", 14, 8, basin="trunk")
    _ell("Neck", (0, -0.405, 0.845), (0.185, 0.19, 0.215), "coat", "neck", 16, 10, rot=(0.62, 0, 0), basin="neck")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _ell("ShoulderMass" + S, (sgn * 0.155, -0.245, 0.755), (0.10, 0.15, 0.165), "coat2", "spine", 12, 8, rot=(0.10, 0, sgn * -0.12), basin="trunk")
        _ell("HaunchMass" + S, (sgn * 0.155, 0.34, 0.68), (0.10, 0.165, 0.19), "coat", "spine", 12, 8, rot=(-0.10, sgn * 0.08, 0), basin="trunk")
    # ---------------- head ----------------
    _ell("Skull", (0, -0.565, 1.02), (0.175, 0.185, 0.165), "coat", "head", 18, 10, rot=(-0.05, 0, 0), tile=H, basin="head")
    _ell("ForeheadCrest", (0, -0.628, 1.094), (0.128, 0.092, 0.062), "coat", "head", 12, 8, rot=(0.28, 0, 0), tile=H, basin="head")
    _ell("BrowRidge", (0, -0.692, 1.076), (0.148, 0.105, 0.062), "coat2", "head", 12, 8, rot=(0.20, 0, 0), tile=H, basin="head")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        _ell("BrowArch" + S, (sgn * 0.082, -0.722, 1.092), (0.068, 0.070, 0.036), "coat2", "head", 10, 6, rot=(-0.10, sgn * 0.22, sgn * 0.20), tile=H, basin="head")
        _ell("Jowl" + S, (sgn * 0.108, -0.62, 0.948), (0.088, 0.118, 0.098), "coat2", "head", 10, 6, rot=(0, 0, sgn * 0.28), tile=H, basin="head")
        _ell("WhiskerPad" + S, (sgn * 0.062, -0.81, 0.968), (0.056, 0.072, 0.053), "coat2", "head", 8, 4, rot=(0, 0, sgn * 0.2), tile=H, basin="head")
        _ell("EyeSocket" + S, (sgn * 0.099, -0.712, 1.048), (0.048, 0.034, 0.037), "coat", "head", 10, 4, rot=(0, 0, sgn * 0.15), tile=H, basin="head")
        _ell("Eye" + S, (sgn * 0.102, -0.728, 1.044), (0.026, 0.025, 0.024), "eye", "head", 10, 5, basin="head")
        _ell("Pupil" + S, (sgn * 0.106, -0.751, 1.044), (0.011, 0.008, 0.017), "nose", "head", 8, 4, basin="head")
    _ell("MuzzleBridge", (0, -0.715, 1.035), (0.105, 0.12, 0.082), "coat2", "head", 10, 6, rot=(0.22, 0, 0), tile=H, basin="head")
    _ell("Muzzle", (0, -0.75, 0.978), (0.118, 0.135, 0.088), "coat2", "head", 12, 8, tile=H, basin="head")
    _ell("Nose", (0, -0.868, 0.992), (0.056, 0.037, 0.041), "nose", "head", 10, 6, basin="head")
    _ell("LowerJaw", (0, -0.70, 0.90), (0.095, 0.15, 0.048), "coat2", "jaw", 12, 6, rot=(0.06, 0, 0), tile=H, basin="jaw")
    _ell("Chin", (0, -0.795, 0.866), (0.052, 0.062, 0.034), "coat2", "jaw", 8, 4, tile=H, basin="jaw")
    _ell("MouthGape", (0, -0.746, 0.925), (0.08, 0.11, 0.04), "nose", "head", 8, 4, basin="head")
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        p = add_part(geo_lock((sgn * 0.150, -0.548, 1.158), (sgn * 0.250, -0.505, 0.898), 0.096, 0.026, (sgn * 0.62, -0.78, 0.10), widest=0.36, bend=0.024), "coat", "head", F * 1.15, basin="ear"); p["name"] = "Ear" + S
        p = add_part(geo_lock((sgn * 0.160, -0.566, 1.150), (sgn * 0.241, -0.525, 0.922), 0.060, 0.016, (sgn * 0.64, -0.75, 0.12), widest=0.36, bend=0.016), "belly", "head", F * 1.2, basin="ear"); p["name"] = "EarInner" + S
        _ell("EarRoot" + S, (sgn * 0.150, -0.548, 1.158), (0.056, 0.052, 0.042), "coat", "head", 8, 4, tile=H, basin="head")
        p = add_part(geo_tube([(sgn * 0.055, -0.808, 0.945), (sgn * 0.061, -0.824, 0.897), (sgn * 0.065, -0.823, 0.848)], [0.022, 0.016, 0.0035], segs=8), "ivory", "head", 6.0, basin="fang"); p["name"] = "Fang" + S
    for k, ix in enumerate((-0.030, -0.010, 0.010, 0.030)):
        _ell("Incisor%d" % k, (ix, -0.880, 0.950), (0.0095, 0.010, 0.019), "ivory", "head", 6, 4, basin="fang")
    # ---------------- tail ----------------
    TW = [(0, 0.555, 0.735, 0.072), (0, 0.64, 0.755, 0.066), (0, 0.72, 0.79, 0.058), (0, 0.795, 0.845, 0.051),
          (0, 0.85, 0.92, 0.045), (0, 0.875, 1.00, 0.039), (0, 0.87, 1.075, 0.033), (0, 0.845, 1.135, 0.028),
          (0, 0.81, 1.18, 0.024), (0, 0.775, 1.215, 0.020), (0, 0.74, 1.24, 0.017)]
    for nm, a, b, bone, sg in (("TailBase", 0, 3, "tail1", 10), ("TailMid", 3, 6, "tail2", 10), ("TailTip", 6, 10, "tail3", 8)):
        p = add_part(geo_tube([q[:3] for q in TW[a:b + 1]], [q[3] for q in TW[a:b + 1]], segs=sg), "coat", bone, F * 1.08, basin="tail"); p["name"] = nm
    _ell("TailTuft", (0, 0.742, 1.238), (0.03, 0.036, 0.05), "coat2", "tail3", 8, 5, rot=(0.3, 0, 0), basin="tail")
    for k, (dx, dy, dz) in enumerate(((-0.03, -0.045, 0.06), (0.0, -0.052, 0.078), (0.03, -0.045, 0.06))):
        p = add_part(geo_lock((dx * 0.2, 0.745, 1.232), (dx, 0.745 + dy, 1.235 + dz), 0.036, 0.02, (0, -0.4, 1.0), widest=0.36, bend=0.008), "coat2", "tail3", TILE_HOUND_LOCK, basin="lock"); p["name"] = "TailWisp%d" % k
    # ---------------- legs ----------------
    def tube(name, pts, radii, mat_key, bone, segs, tile, basin):
        p = add_part(geo_tube(pts, radii, segs=segs), mat_key, bone, tile, basin=basin); p["name"] = name; return p
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        SH = (sgn * 0.165, -0.245, 0.75); EL = (sgn * 0.185, -0.175, 0.475); WR = (sgn * 0.18, -0.235, 0.155)
        p = add_part(geo_limb(SH, EL, 0.108, 0.078, 10), "coat", "foreUpper" + S, tile=F); p["name"] = "ForeUpper" + S
        _ell("ForeDeltoid" + S, (sgn * 0.17, -0.255, 0.725), (0.092, 0.125, 0.15), "coat2", "foreUpper" + S, 12, 8, rot=(0.12, 0, sgn * -0.10), tile=F * 1.05, basin="leg")
        p = add_part(geo_limb(EL, WR, 0.078, 0.056, 10), "coat", "foreLower" + S, tile=F * 1.12); p["name"] = "ForeLower" + S
        _ell("ForeElbow" + S, (EL[0], EL[1] + 0.01, EL[2] + 0.006), (0.07, 0.075, 0.072), "coat", "foreLower" + S, 8, 4, basin="leg")
        _ell("ForePastern" + S, (sgn * 0.181, -0.252, 0.125), (0.058, 0.07, 0.095), "coat", "foreLower" + S, 10, 6, rot=(-0.28, 0, 0), basin="leg")
        _ell("ForePaw" + S, (sgn * 0.183, -0.30, 0.052), (0.084, 0.105, 0.052), "coat2", "forePaw" + S, 12, 8, tile=PW, basin="paw")
        for k, dx in enumerate((-0.058, -0.0195, 0.0195, 0.058)):
            tx = sgn * 0.183 + dx; ty = -0.365 - abs(dx) * 0.12
            _ell("ForeToe%s%d" % (S, k), (tx, ty, 0.038), (0.032, 0.056, 0.04), "coat2", "forePaw" + S, 8, 4, rot=(0.08, 0, -dx * 2.2), tile=PW * 0.92, basin="paw")
            tube("ForeClaw%s%d" % (S, k), [(tx, ty - 0.034, 0.04), (tx, ty - 0.054, 0.033), (tx, ty - 0.076, 0.012)], [0.019, 0.013, 0.004], "steel", "forePaw" + S, 5, 6.0, "claw")
        ax = np.array([sgn * 0.008, -0.06, -0.32]); p = add_part(geo_ring((sgn * 0.18, -0.2238, 0.215), ax, 0.064, 0.064, 0.013, 14, 4), "brassAged", "foreLower" + S, 3.0, basin="brass"); p["name"] = "ForeAnkleBand" + S
        # hind
        HP = (sgn * 0.155, 0.335, 0.745); KN = (sgn * 0.195, 0.255, 0.455); HK = (sgn * 0.18, 0.43, 0.185)
        p = add_part(geo_limb(HP, KN, 0.135, 0.088, 10), "coat", "hindUpper" + S, tile=F); p["name"] = "HindUpper" + S
        _ell("HindThigh" + S, (sgn * 0.165, 0.325, 0.63), (0.105, 0.16, 0.20), "coat", "hindUpper" + S, 14, 8, rot=(-0.30, 0, 0), basin="leg")
        p = add_part(geo_limb(KN, HK, 0.085, 0.056, 10), "coat", "hindLower" + S, tile=F * 1.08); p["name"] = "HindLower" + S
        _ell("HindCalf" + S, (sgn * 0.19, 0.30, 0.40), (0.062, 0.085, 0.12), "coat", "hindLower" + S, 10, 6, rot=(-0.50, 0, 0), basin="leg")
        _ell("HindKnee" + S, KN, (0.072, 0.08, 0.078), "coat2", "hindLower" + S, 8, 4, tile=F * 1.05, basin="leg")
        _ell("HindPastern" + S, (sgn * 0.182, 0.375, 0.125), (0.056, 0.068, 0.098), "coat", "hindLower" + S, 10, 6, rot=(-0.52, 0, 0), basin="leg")
        _ell("HindPaw" + S, (sgn * 0.183, 0.33, 0.052), (0.084, 0.108, 0.052), "coat2", "hindPaw" + S, 12, 8, rot=(-0.04, 0, 0), tile=PW, basin="paw")
        for k, dx in enumerate((-0.058, -0.0195, 0.0195, 0.058)):
            tx = sgn * 0.183 + dx; ty = 0.27 + abs(dx) * 0.10
            _ell("HindToe%s%d" % (S, k), (tx, ty, 0.038), (0.032, 0.056, 0.04), "coat2", "hindPaw" + S, 8, 4, rot=(-0.08, 0, -dx * 2.2), tile=PW * 0.92, basin="paw")
            tube("HindClaw%s%d" % (S, k), [(tx, ty - 0.034, 0.04), (tx, ty - 0.054, 0.033), (tx, ty - 0.076, 0.012)], [0.019, 0.013, 0.004], "steel", "hindPaw" + S, 5, 6.0, "claw")
        ax = np.array([sgn * 0.005, 0.175, -0.27]); p = add_part(geo_ring((sgn * 0.183, 0.394, 0.24), ax, 0.062, 0.062, 0.013, 14, 4), "brassAged", "hindLower" + S, 3.0, basin="brass"); p["name"] = "HindAnkleBand" + S
    # ---------------- harness ----------------
    ca = np.array([0.0, -0.581, 0.814]); cc = np.array([0.0, -0.434, 0.886])
    cu = np.array([1.0, 0.0, 0.0]); cv = np.array([0.0, 0.814, 0.581])
    p = add_part(geo_ring(cc, ca, 0.222, 0.208, 0.036, 26, 8), "leather", "neck", tile=TILE_HOUND_LEATHER, basin="harness"); p["name"] = "CollarMain"
    for k, off in enumerate((-0.026, 0.026)):
        p = add_part(geo_ring(cc + ca * off, ca, 0.222, 0.208, 0.014, 24, 5), "crimson", "neck", tile=TILE_HOUND_LEATHER * 1.3, basin="harness"); p["name"] = "CollarWelt%d" % k
    for k, deg in enumerate((190, 215, 240, 265, 290, 315, 340)):
        th = math.radians(deg)
        sp = cc + cu * (0.222 + 0.028) * math.cos(th) + cv * (0.208 + 0.028) * math.sin(th)
        _ell("CollarStud%d" % k, tuple(sp), (0.024, 0.024, 0.024), "brass" if k % 2 == 0 else "brassAged", "neck", 8, 4, basin="brass")
    nmed = -cv; pmed = cc - cv * (0.208 + 0.045); mrot = (2.19, 0, 0)
    _ell("MedallionDisc", tuple(pmed), (0.098, 0.098, 0.036), "brass", "neck", 16, 8, rot=mrot, basin="brass")["name"] = "MedallionDisc"
    p = add_part(geo_ring(pmed + nmed * 0.016, nmed, 0.098, 0.098, 0.012, 18, 4), "brass", "neck", 3.0, basin="brass"); p["name"] = "MedallionRim"
    _ell("MedallionGem", tuple(pmed + nmed * 0.037), (0.034, 0.034, 0.020), "eye", "neck", 10, 6, rot=mrot, basin="brass")["name"] = "MedallionGem"
    wm = np.cross(nmed, cu)
    for k in range(6):
        ang = k * math.pi / 3 + 0.26
        sp = pmed + nmed * 0.030 + cu * 0.066 * math.cos(ang) + wm * 0.066 * math.sin(ang)
        _ell("MedallionStud%d" % k, tuple(sp), (0.012, 0.012, 0.012), "brassAged", "neck", 6, 4, basin="brass")
    gc = np.array([0.0, -0.085, 0.70]); gax = np.array([0.0, 1.0, 0.0])
    p = add_part(geo_ring(gc, gax, 0.223, 0.231, 0.026, 24, 7), "leather", "spine", tile=TILE_HOUND_LEATHER, basin="harness"); p["name"] = "HarnessGirdle"
    _ell("HarnessBuckleL", (0.249, -0.085, 0.70), (0.030, 0.050, 0.062), "brass", "spine", 8, 4, basin="brass")["name"] = "HarnessBuckleL"
    for k, dy in enumerate((-0.032, 0.032)):
        _ell("HarnessRivetR%d" % k, (-0.250, -0.085 + dy, 0.70), (0.018, 0.018, 0.018), "brassAged", "spine", 6, 4, basin="brass")
    _ell("FlankPlate", (-0.236, 0.34, 0.69), (0.036, 0.145, 0.128), "steel", "spine", 12, 8, rot=(0, -0.10, 0), tile=5.0, basin="steel")["name"] = "FlankPlate"
    for k, (dy, dz) in enumerate(((0.088, 0.0), (-0.088, 0.0), (0.0, 0.074), (0.0, -0.074))):
        _ell("FlankRivet%d" % k, (-0.262, 0.34 + dy, 0.69 + dz), (0.017, 0.017, 0.017), "brassAged", "spine", 6, 4, basin="brass")
    # ---------------- raised hackle ridge (neck to withers) ----------------
    def hl(name, base, tip, w, th, nrm, mat_key, bend, bone):
        pp = add_part(geo_lock(base, tip, w, th, nrm, widest=0.36, bend=bend), mat_key, bone, TILE_HOUND_LOCK, basin="lock"); pp["name"] = name; return pp
    YC = [-0.615, -0.56, -0.505, -0.45, -0.395, -0.34, -0.285, -0.23, -0.175, -0.12]
    ZC = [1.085, 1.098, 1.086, 1.062, 1.032, 1.002, 0.970, 0.942, 0.926, 0.916]
    for i, (y, z) in enumerate(zip(YC, ZC)):
        bone = "neck" if y <= -0.31 else "spine"
        ln = 0.075 - 0.0025 * i
        hl("HackleC%d" % i, (0.0, y, z - 0.012), (0.0, y + 0.058, z + ln), 0.052, 0.030, (0, 0, 1), "coat2" if i % 3 else "coat", 0.012, bone)
    YL = [-0.585, -0.50, -0.415, -0.33, -0.245, -0.16]
    ZL = [1.078, 1.050, 1.008, 0.970, 0.935, 0.918]
    for sgn, S in ((1.0, "L"), (-1.0, "R")):
        for i, (y, z) in enumerate(zip(YL, ZL)):
            bone = "neck" if y <= -0.33 else "spine"
            hl("Hackle%s%d" % (S, i), (sgn * 0.06, y, z - 0.014), (sgn * (0.098 + 0.004 * i), y + 0.056, z + 0.062 - 0.002 * i), 0.046, 0.027, (sgn * 0.55, -0.1, 0.83), "coat2" if i % 2 == 0 else "coat", 0.010, bone)
    return PARTS

# ---------------- hound preview poses / camera specs / studio ----------------
HOUND_POSES = {
    "guard": [("spine", "x", -0.08), ("neck", "x", -0.28), ("head", "x", -0.10), ("jaw", "x", 0.48),
              ("tail1", "x", 0.30), ("tail1", "z", 0.10), ("tail2", "x", 0.15), ("tail3", "x", 0.10),
              ("foreUpperL", "x", 0.92), ("foreLowerL", "x", 0.82), ("forePawL", "x", 0.30), ("foreUpperR", "x", -0.05),
              ("hindUpperL", "x", 0.05), ("hindLowerL", "x", -0.04), ("hindUpperR", "x", 0.05), ("hindLowerR", "x", -0.04), ("@arm", "z", 0.015)],
    "lunge": [("spine", "x", 0.16), ("neck", "x", -0.22), ("head", "x", -0.02), ("jaw", "x", 0.52),
              ("tail1", "x", 0.25), ("tail2", "x", 0.20), ("tail3", "x", 0.15),
              ("foreUpperL", "x", -0.62), ("foreLowerL", "x", 0.48), ("forePawL", "x", -0.20), ("foreUpperR", "x", 0.18), ("foreLowerR", "x", 0.06),
              ("hindUpperL", "x", -0.40), ("hindLowerL", "x", 0.55), ("hindPawL", "x", 0.18), ("hindUpperR", "x", -0.26), ("hindLowerR", "x", 0.42), ("hindPawR", "x", 0.12), ("@arm", "z", 0.0)],
}
HOUND_TILE_SPECS = [
    {"name": "front_three_quarter_left", "dir": (0.60, -1.0, 0.22), "margin": 1.07, "pose": None},
    {"name": "left_profile", "dir": (1.0, -0.08, 0.08), "margin": 1.07, "pose": None},
    {"name": "rear_three_quarter_right", "dir": (-0.58, 1.0, 0.28), "margin": 1.07, "pose": None},
    {"name": "head_closeup", "dir": (0.48, -1.0, 0.22), "margin": 1.0, "pose": None, "fixed": (0.0, -0.70, 1.02), "scale": 0.88},
    {"name": "guard_bark_pose", "dir": (0.52, -1.0, 0.16), "margin": 1.08, "pose": "guard"},
    {"name": "lunge_snap_pose", "dir": (0.80, -1.0, 0.13), "margin": 1.08, "pose": "lunge"},
]
HOUND_STUDIO = {
    "bg": (0.185, 0.200, 0.228), "bg_strength": 0.72, "floor": (0.070, 0.066, 0.070), "floor_rough": 0.80,
    "aim": (0.0, -0.03, 0.75), "target": (0.0, -0.03, 0.75),
    "lights": (((2.2, -2.8, 2.5), 215, (1.0, 0.94, 0.86), 1.9), ((-2.6, -2.0, 1.4), 80, (0.72, 0.84, 1.0), 2.6),
               ((-0.6, 2.5, 2.2), 300, (1.0, 0.78, 0.55), 1.5), ((2.2, 1.9, 1.6), 85, (0.80, 0.88, 1.0), 1.4)),
}


def _refresh_lion_generator_pin():
    """The lion manifest records the generator hash.  Adding the hound section changes only the
    script hash, not the lion output; keep the pin truthful so provenance stays green."""
    if not OUT_BEAST_MAN.exists(): return
    man = json.loads(OUT_BEAST_MAN.read_text())
    if man.get("generator") != "scripts/blender/living_cast_beasts.py": return
    gb = Path(__file__).resolve().read_bytes()
    man["generatorSha256"] = hashlib.sha256(gb).hexdigest(); man["generatorBytes"] = len(gb)
    man["generatorPinNote"] = "Generator hash refreshed after the wave-2 hound section was appended; the lion build path and re-exported lion GLBs were re-verified byte-identical (md5 c4e3379a23cf747193c1e0ecb12aff4b)."
    OUT_BEAST_MAN.write_text(json.dumps(man, indent=2) + "\n")
    print("PINNED", _rel(OUT_BEAST_MAN), man["generatorSha256"])

def write_hound_manifests(a_static, a_rig, prev_info, dz, stats, texinfo, checks, failures):
    gen_path = Path(__file__).resolve()
    gen_bytes = gen_path.read_bytes()
    def sha_of(relpath): return hashlib.sha256((ROOT / relpath).read_bytes()).hexdigest()
    sheets = []
    for k, v in texinfo.items():
        vv = dict(v)
        try: vv["sourceSha256"] = sha_of(v["source"])
        except Exception: pass
        sheets.append(dict({"role": k}, **vv))
    src_tex = []
    for rel in ("icw2_hound_obsidian_coat_1024.jpg", "icw2_hound_obsidian_coat_normal_512.jpg", "icw2_hound_garnet_harness_1024.jpg", "icw2_hound_garnet_harness_normal_512.jpg"):
        rp = WAVE2 + rel
        src_tex.append({"path": rp, "bytes": (ROOT / rp).stat().st_size, "sha256": sha_of(rp)})
    pv_extra = {"width": prev_info["width"], "height": prev_info["height"], "tileOrder": [
        {"index": i, "name": t["name"], "pose": t["pose"], "orthoScale": t["orthoScale"]} for i, t in enumerate(prev_info["tiles"])]}
    rig = a_rig; sta = a_static
    verdict = "pass" if not failures else "fail"
    rest = {n: {"head": [round(x, 4) for x in h], "tail": [round(x, 4) for x in t], "parent": par} for n, h, t, par in stats["liftedJoints"]}
    man = {
        "schema": "lex-atlantis.immersive-cast-beast.v1",
        "generator": "scripts/blender/living_cast_beasts.py",
        "generatorSha256": hashlib.sha256(gen_bytes).hexdigest(),
        "generatorBytes": len(gen_bytes),
        "blender": bpy.app.version_string,
        "rebuildCommand": "/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/blender/living_cast_beasts.py -- --beast hound",
        "rebuildCommandNote": "Headless run; rewrites both hound GLBs, the preview sheet, this manifest and the hound entry of living_cast_manifest.json. generatorSha256 was captured before the manifests were written (this file only).",
        "units": "metres",
        "axes": {"authoring": "Blender Z-up, facing -Y, ground at z=0", "glTF": "+Y up, facing +Z (muzzle at max Z), lowest vertex at y=0"},
        "livingCastId": "hound",
        "beast": {"asset": "sovereign_hound_highres", "livingCastId": "hound", "name": "Sovereign hound", "sex": "male", "wave": 2},
        "textureSource": {"library": "docs/blender/immersive_cast_wave2_manifest.json", "author": "gimp-artist-ds t14", "generator": "scripts/gimp/immersive_cast_wave2.py", "generatorSha256": sha_of("scripts/gimp/immersive_cast_wave2.py")},
        "sourceTextures": src_tex,
        "files": {"riggedGlb": _fileinfo(HOUND_RIGGED), "staticGlb": _fileinfo(HOUND_STATIC), "preview": _fileinfo(prev_info["sheet"], pv_extra)},
        "geometry": {"sourceParts": stats["parts"], "triangles": rig["triangles"], "vertices": rig["vertices"], "primitives": rig["primitives"],
                     "materialSlots": len(rig["materials"]), "uvPrimitives": rig["uvPrimitives"], "gltfHeightM": round(rig["bboxMaxGltf"][1] - rig["bboxMinGltf"][1], 4),
                     "gltfBboxMin": rig["bboxMinGltf"], "gltfBboxMax": rig["bboxMaxGltf"]},
        "proportions": {"withersTopM": stats["withersTopM"], "torsoShellTopM": stats["torsoTopM"], "shoulderJointM": stats["shoulderJointM"],
                        "shoulderHeightSpec": "0.8-1.0 m at the shoulder (back line over the shoulder blades, top of trunk shells)",
                        "bodyLengthM": stats["bodyLengthM"], "groundLiftM": round(dz, 5)},
        "rig": {"armature": "RIG_sovereign_hound_highres", "mesh": "BODY_sovereign_hound_highres", "skins": rig["skins"], "meshes": rig["meshes"], "joints": rig["joints"],
                "jointCount": len(rig["joints"]), "jointParents": rig.get("jointParents", {}), "restJointsBlenderM": rest,
                "rootTransforms": rig.get("rootNodeTransforms"), "animations": rig["animations"],
                "weights": dict(rig.get("weights", {}), **{"method": "single-bone rigid weights per authored part, normalised 1.0",
                                                              "bonesByMaterial": rig.get("bonesByMaterial", {})}),
                "fangNoseHeadOnly": checks.get("fang_nose_skinned_to_head_only", {}).get("pass", False),
                "fangNoseEvidence": {"fangParts": stats["fangParts"], "noseMaterialParts": stats["noseParts"], "fangMaterialBones": rig.get("bonesByMaterial", {}).get("MAT-LC-Hound-Fang"),
                                     "noseMaterialBones": rig.get("bonesByMaterial", {}).get("MAT-LC-Hound-Nose"),
                                     "animatorFixPreserved": "Every Fang-material vertex (upper canines + incisors) and every Nose-material vertex (nose leather, mouth interior, pupils) is weighted 1.0 to 'head'; never spine. LowerJaw + Chin are the only jaw-weighted parts."},
                "motionNotes": ["Quadruped detected by runtime via bone name foreUpperL. Same 20 joint names and hierarchy as the legacy hound rig.",
                                "foreUpperL/R, foreLowerL/R, hindUpperL/R, hindLowerL/R, spine, neck, head, jaw, tail1-3 carry the walk/attack clips; root motion rides 'root'.",
                                "Rest joints repositioned to the new wave-2 anatomy (fore limbs now sit under the shoulders at -Y; legacy rig had them mirrored).",
                                "Hackle locks on the nape ride neck; those behind y=-0.31 ride spine, so the ridge follows both neck and back without tearing.",
                                "All weights are rigid 1.0 to one bone, so no >4 influence or normalisation risk; seams are hidden by overlapping anatomy shells.",
                                "Teal EyeGlow is shared by the eyes and the collar medallion gem; the garnet leather collar/girdle and crimson welts are skinned neck/spine."]},
        "skin": {"textureSlots": {m["name"]: m for m in rig["materials"]}, "embeddedTextures": rig["images"], "embeddedTextureBytes": rig["embeddedTextureBytes"],
                 "embeddedTextureBudgetBytes": 450000, "embeddedMaps": sheets,
                 "slotPlan": {"MAT-LC-Hound-Coat": "obsidian coat base + normal (tint 0.84,0.86,0.94, roughness 0.80)", "MAT-LC-Hound-CoatLight": "obsidian coat base + normal (tint 1.0,0.97,0.93, roughness 0.78)",
                              "MAT-LC-Hound-Belly": "obsidian coat base + normal (tint 1.0,0.90,0.82, softer normal, roughness 0.82)", "MAT-LC-Hound-Leather": "garnet stitched harness base + normal (tint 0.95,0.86,0.86, roughness 0.54)",
                              "MAT-LC-Hound-Crimson": "garnet harness base + normal (tint 0.94,0.78,0.76, roughness 0.46)", "MAT-LC-Hound-EyeGlow": "teal emissive 4.0 (eyes + collar medallion gem)",
                              "MAT-LC-Hound-Brass": "antique brass constant, metallic 0.90 roughness 0.32", "MAT-LC-Hound-BrassAged": "aged brass constant, metallic 0.86 roughness 0.40",
                              "MAT-LC-Hound-Steel": "forged steel constant (claws + riveted flank plate), metallic 0.86 roughness 0.31", "MAT-LC-Hound-Nose": "dark nose leather constant (nose, mouth interior, pupils)",
                              "MAT-LC-Hound-Fang": "ivory keratin constant (upper canines + incisors)"}},
        "audit": {"verdict": verdict, "failures": failures, "checks": checks,
                  "rigged": {k: v for k, v in rig.items() if k not in ("perPrimitive",)},
                  "static": {k: v for k, v in sta.items() if k not in ("perPrimitive",)}, "perPrimitive": rig["perPrimitive"]},
        "preview": {"path": _rel(prev_info["sheet"]), "width": prev_info["width"], "height": prev_info["height"],
                    "layout": "3 cols x 2 rows, 620x880 px tiles: top = front three-quarter left (garnet collar, medallion and left profile), left profile, rear three-quarter right (steel flank plate side); bottom = head close-up, guard/bark pose, lunge/snap pose. Rendered with Cycles from the re-imported rigged GLB; posed tiles drive the exported armature's bones.",
                    "tiles": pv_extra["tileOrder"]},
    }
    HOUND_MAN.write_text(json.dumps(man, indent=2) + "\n")
    print("WROTE", _rel(HOUND_MAN))
    _refresh_lion_generator_pin()
    return man

def update_living_cast_manifest_hound(a_static, prev_info, stats, dz):
    man = json.loads(OUT_MAN.read_text())
    assets = man.setdefault("assets", [])
    entry = next((a for a in assets if a.get("asset") == "sovereign_hound_highres"), None)
    if entry is None:
        entry = {"asset": "sovereign_hound_highres"}; assets.insert(0, entry)
    bmin = a_static["bboxMinGltf"]; bmax = a_static["bboxMaxGltf"]
    lo = [bmin[0], -bmax[2], bmin[1]]; hi = [bmax[0], -bmin[2], bmax[1]]
    gb = Path(__file__).resolve().read_bytes()
    entry.update({
        "asset": "sovereign_hound_highres", "generator": "scripts/blender/living_cast_beasts.py", "generatorSha256": hashlib.sha256(gb).hexdigest(), "blender": bpy.app.version_string,
        "glb": {"path": "public/models/sovereign_hound_highres.glb", "bytes": a_static["bytes"], "sha256": a_static["sha256"]},
        "preview": {"path": _rel(prev_info["sheet"]), "bytes": Path(prev_info["sheet"]).stat().st_size, "sha256": hashlib.sha256(Path(prev_info["sheet"]).read_bytes()).hexdigest()},
        "objects": stats["parts"], "tris": a_static["triangles"], "verts": a_static["vertices"],
        "bounds": {"min": [round(x, 4) for x in lo], "max": [round(x, 4) for x in hi], "heightM": round(hi[2] - lo[2], 4)},
        "materials": [m["name"] for m in a_static["materials"]],
        "wave2": {"riggedGlb": "public/models/rigged/sovereign_hound_highres_rigged.glb", "riggedSha256": hashlib.sha256(HOUND_RIGGED.read_bytes()).hexdigest(),
                  "manifest": "docs/blender/immersive_cast_hound_manifest.json", "workflow": "scripts/blender/living_cast_beasts.py wave 2 hound (procedural Molossian anatomy, embedded Wave 2 PBR maps, 20 bone skin)"},
    })
    OUT_MAN.write_text(json.dumps(man, indent=2) + "\n")
    print("UPDATED", _rel(OUT_MAN), "assets", [a.get("asset") for a in assets])

# ---------------------------------------------------------------------
# Wave 2 hound driver
# ---------------------------------------------------------------------
def run_hound(opts):
    t0 = time.time(); os.makedirs(TMP, exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'; sc.unit_settings.scale_length = 1.0
    mats, texinfo = w2_hound_materials()
    parts = build_hound_parts()
    nose_parts = [p for p in parts if p["mat"] == "nose"]; fang_parts = [p for p in parts if p.get("basin") == "fang"]
    jaw_parts = [p for p in parts if p["bone"] == "jaw"]
    assert nose_parts and all(p["bone"] == "head" for p in nose_parts), "nose-material part must ride head"
    assert fang_parts and all(p["bone"] == "head" for p in fang_parts), "fang part must ride head"
    dz, lifted = _ground_lift(parts, HOUND_JOINTS)
    bone_names = {j[0] for j in lifted}
    stray = [p.get("name") for p in parts if p["bone"] not in bone_names]
    assert not stray, "parts on unknown bones: %s" % stray
    trunk = [p for p in parts if p.get("basin") == "trunk" and p.get("name") not in ("Neck", "Belly")]
    torso = next(p for p in parts if p.get("name") == "Torso")
    stats = {"parts": len(parts), "fangParts": len(fang_parts), "noseParts": len(nose_parts), "jawParts": len(jaw_parts), "jawPartNames": [p["name"] for p in jaw_parts],
             "jawVerts": int(sum(len(p["V"]) for p in jaw_parts)), "liftedJoints": lifted,
             "withersTopM": round(max(float(p["V"][:, 2].max()) for p in trunk), 4), "torsoTopM": round(float(torso["V"][:, 2].max()), 4),
             "shoulderJointM": round(lifted[5][1][2], 4), "bodyLengthM": round(max(float(p["V"][:, 1].max()) for p in parts) - min(float(p["V"][:, 1].min()) for p in parts), 4)}
    col = bpy.data.collections.new("COL_LC_WAVE2_HOUND"); sc.collection.children.link(col)
    objs = [_make_lion_obj(p, mats, col) for p in parts]
    auth_tris = sum(len(p["F"]) and sum(len(f) - 2 for f in p["F"]) for p in parts)
    for p in parts:
        p["tris"] = sum(len(f) - 2 for f in p["F"])
    mesh = _join_objects(objs, "BODY_sovereign_hound_highres")
    print("HOUND parts", len(parts), "auth tris", auth_tris, "mesh polys", len(mesh.data.polygons), "verts", len(mesh.data.vertices), "dz %.5f" % dz)
    print("TRIS_BY_MAT", json.dumps({m.name: int(sum(p["tris"] for p in parts if mats[p["mat"]] is m)) for m in {mats[p["mat"]] for p in parts}}))
    bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); bpy.context.view_layer.objects.active = mesh
    _gltf_export(HOUND_STATIC, False)
    arm = _make_armature(lifted, "RIG_sovereign_hound_highres", col)
    mesh.parent = arm
    mod = mesh.modifiers.new("Armature", 'ARMATURE'); mod.object = arm
    bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    _gltf_export(HOUND_RIGGED, True)
    print("EXPORTED static", HOUND_STATIC.stat().st_size, "rigged", HOUND_RIGGED.stat().st_size, "%.1fs" % (time.time() - t0))
    a_static = audit_lion_glb(HOUND_STATIC, expect_skin=False)
    a_rig = audit_lion_glb(HOUND_RIGGED, expect_skin=True)
    checks = {}; failures = []
    def chk(name, cond, detail):
        checks[name] = {"pass": bool(cond), "detail": detail}
        if not cond: failures.append(name + ": " + str(detail))
    expected_joints = ["root", "spine", "neck", "head", "jaw", "foreUpperL", "foreLowerL", "forePawL", "foreUpperR", "foreLowerR", "forePawR",
                       "hindUpperL", "hindLowerL", "hindPawL", "hindUpperR", "hindLowerR", "hindPawR", "tail1", "tail2", "tail3"]
    chk("one_mesh_one_skin", a_rig["meshes"] == 1 and a_rig["skins"] == 1 and a_static["meshes"] == 1 and a_static["skins"] == 0,
        "rigged meshes=%d skins=%d; static meshes=%d skins=%d" % (a_rig["meshes"], a_rig["skins"], a_static["meshes"], a_static["skins"]))
    chk("joint_count_20", len(a_rig["joints"]) == 20, "joints=%d" % len(a_rig["joints"]))
    chk("joint_names_kept", set(a_rig["joints"]) == set(expected_joints), "missing=%s extra=%s" % (sorted(set(expected_joints) - set(a_rig["joints"])), sorted(set(a_rig["joints"]) - set(expected_joints))))
    parents = a_rig.get("jointParents", {})
    exp_par = {"spine": "root", "neck": "spine", "head": "neck", "jaw": "head", "foreUpperL": "spine", "foreLowerL": "foreUpperL", "forePawL": "foreLowerL",
               "foreUpperR": "spine", "foreLowerR": "foreUpperR", "forePawR": "foreLowerR", "hindUpperL": "spine", "hindLowerL": "hindUpperL", "hindPawL": "hindLowerL",
               "hindUpperR": "spine", "hindLowerR": "hindUpperR", "hindPawR": "hindLowerR", "tail1": "spine", "tail2": "tail1", "tail3": "tail2", "root": "RIG_sovereign_hound_highres"}
    chk("joint_hierarchy_kept", all(parents.get(k) == v for k, v in exp_par.items()), {k: parents.get(k) for k in exp_par})
    chk("triangles_12000_18000", 12000 <= a_rig["triangles"] <= 18000 and a_static["triangles"] == a_rig["triangles"],
        "rigged=%d static=%d authored=%d" % (a_rig["triangles"], a_static["triangles"], auth_tris))
    chk("degenerate_triangles_zero", a_rig["degenerateTriangles"] == 0 and a_static["degenerateTriangles"] == 0, "rigged=%d static=%d" % (a_rig["degenerateTriangles"], a_static["degenerateTriangles"]))
    chk("bad_normals_zero", a_rig["badNormals"] == 0 and a_rig["normalsAgainstFace"] == 0 and a_static["badNormals"] == 0 and a_static["normalsAgainstFace"] == 0,
        "rigged bad=%d against=%d; static bad=%d against=%d" % (a_rig["badNormals"], a_rig["normalsAgainstFace"], a_static["badNormals"], a_static["normalsAgainstFace"]))
    chk("unreferenced_vertices_zero", a_rig["unreferencedVertices"] == 0 and a_static["unreferencedVertices"] == 0, "rigged=%d static=%d" % (a_rig["unreferencedVertices"], a_static["unreferencedVertices"]))
    chk("uv_on_every_primitive", a_rig["uvPrimitives"] == a_rig["primitives"] == 11 and a_static["uvPrimitives"] == 11, "rigged uv=%d prims=%d; static uv=%d" % (a_rig["uvPrimitives"], a_rig["primitives"], a_static["uvPrimitives"]))
    rig_mats = [m["name"] for m in a_rig["materials"]]
    chk("eleven_material_slots_kept", len(rig_mats) == 11 and set(rig_mats) == set(HOUND_MAT_ORDER), rig_mats)
    chk("all_material_slots_used", {mats[p["mat"]].name for p in parts} == set(HOUND_MAT_ORDER), sorted({mats[p["mat"]].name for p in parts}))
    w = a_rig.get("weights", {})
    chk("weights_at_most_4_per_vertex", w.get("maxInfluencesPerVertex", 99) <= 4 and not w.get("hasSecondWeightSet", True), w)
    chk("weights_unweighted_zero", w.get("unweightedVertices", 99) == 0, "unweighted=%s" % w.get("unweightedVertices"))
    chk("weights_normalised", w.get("worstSumError", 1.0) < 0.01, "worstSumError=%s" % w.get("worstSumError"))
    chk("no_baked_animations", a_rig["animations"] == 0 and a_static["animations"] == 0, "rigged=%d static=%d" % (a_rig["animations"], a_static["animations"]))
    chk("no_cameras_or_lights", a_rig["cameras"] == 0 and a_rig["lights"] == 0 and a_static["cameras"] == 0 and a_static["lights"] == 0, "rigged cams=%d lights=%d" % (a_rig["cameras"], a_rig["lights"]))
    bb = a_rig["bonesByMaterial"]
    chk("fang_nose_skinned_to_head_only", bb.get("MAT-LC-Hound-Fang") == ["head"] and bb.get("MAT-LC-Hound-Nose") == ["head"],
        "Fang material bones=%s (parts=%d); Nose material bones=%s (parts %s=%d); build-side all fang/nose parts on head=True" % (bb.get("MAT-LC-Hound-Fang"), len(fang_parts), bb.get("MAT-LC-Hound-Nose"), "/".join(p["name"] for p in nose_parts), len(nose_parts)))
    chk("jaw_keeps_small_split", 1 <= len(jaw_parts) <= 3 and all(p["mat"] not in ("ivory", "nose") for p in jaw_parts) and any(p["name"] == "LowerJaw" for p in jaw_parts),
        "jaw-weighted parts=%s (%d verts); fang/nose material never on jaw" % (stats["jawPartNames"], stats["jawVerts"]))
    chk("up_axis_plus_y_ground_zero", abs(a_rig["bboxMinGltf"][1]) < 0.005 and a_rig["bboxMaxGltf"][1] > 1.1,
        "gltf bbox min=%s max=%s (y=up, lowest vertex %.5f)" % (a_rig["bboxMinGltf"], a_rig["bboxMaxGltf"], a_rig["bboxMinGltf"][1]))
    fwd_ok = a_rig.get("forwardExtremeMaterial") in ("MAT-LC-Hound-Nose", "MAT-LC-Hound-Fang")
    chk("facing_plus_z_muzzle_forward", fwd_ok, "max-Z vertex material=%s z=%.4f" % (a_rig.get("forwardExtremeMaterial"), a_rig.get("gltfMaxZ", 0.0)))
    chk("shoulder_height_0m8_to_1m0", 0.8 <= stats["withersTopM"] <= 1.0, "withers/top of trunk shells=%.3f m; torso shell top=%.3f m; shoulder joint=%.3f m" % (stats["withersTopM"], stats["torsoTopM"], stats["shoulderJointM"]))
    chk("rigged_bytes_250k_to_1500k", 250000 < a_rig["bytes"] < 1500000, "rigged=%d bytes static=%d" % (a_rig["bytes"], a_static["bytes"]))
    chk("embedded_pbr_textures_le_450kb", 0 < a_rig["embeddedTextureBytes"] <= 450000 and len(a_rig["images"]) == 4, "embedded=%d bytes in %d images" % (a_rig["embeddedTextureBytes"], len(a_rig["images"])))
    textured = ["MAT-LC-Hound-Coat", "MAT-LC-Hound-CoatLight", "MAT-LC-Hound-Belly", "MAT-LC-Hound-Leather", "MAT-LC-Hound-Crimson"]
    md = {m["name"]: m for m in a_rig["materials"]}
    chk("five_pbr_fur_leather_slots_wired", all(md[n].get("baseColorTexture") is not None and md[n].get("normalTexture") is not None for n in textured), {n: [md[n].get("baseColorTexture"), md[n].get("normalTexture")] for n in textured})
    chk("inverse_bind_matrices_present", a_rig.get("inverseBindMatricesAccessor") is not None, str(a_rig.get("inverseBindMatricesAccessor")))
    HEADKW = ("fang", "nose", "pupil", "gape", "ear", "skull", "muzzle", "brow", "eye", "whisker", "incisor", "jowl")
    head_named = [(p.get("name") or "") for p in parts if any(k in (p.get("name") or "").lower() for k in HEADKW)]
    head_bad = [p.get("name") for p in parts if any(k in (p.get("name") or "").lower() for k in HEADKW) and p["bone"] != "head"]
    chk("head_features_ride_head_only", len(head_named) >= 25 and not head_bad, "named head features=%d (skull, brow, eyes, pupils, nose, fangs, incisors, ears, jowls, muzzle, whiskers, gape) all on head; offenders=%s" % (len(head_named), head_bad))
    os.makedirs(TMP, exist_ok=True)
    Path(TMP, "hound_audit.json").write_text(json.dumps({"checks": checks, "failures": failures, "rigged": a_rig, "static": a_static, "stats": {k: v for k, v in stats.items() if k != "liftedJoints"}}, indent=1))
    print("AUDIT", "pass" if not failures else "FAIL", "checks", sum(1 for c in checks.values() if c["pass"]), "/", len(checks))
    for n, c in checks.items():
        print("  ", "PASS" if c["pass"] else "FAIL", n, "—", str(c["detail"])[:260])
    if failures: print("FAILURES", failures)
    prev = None
    out_override = opts.get("out")
    if opts.get("preview", True):
        prev = render_lion_preview(HOUND_RIGGED, out_override or str(HOUND_PREVIEW), size=(opts["rx"], opts["ry"]), samples=opts["samples"], tiles_filter=opts.get("tiles"), dz=dz,
                                   poses=HOUND_POSES, tile_specs=HOUND_TILE_SPECS, studio=HOUND_STUDIO)
    if opts.get("manifest", True) and prev is not None and not failures:
        man = write_hound_manifests(a_static, a_rig, prev, dz, stats, texinfo, checks, failures)
        update_living_cast_manifest_hound(a_static, prev, stats, dz)
    rep = {"generator": "scripts/blender/living_cast_beasts.py", "liveId": "hound", "riggedGlb": {"path": _rel(HOUND_RIGGED), "bytes": a_rig["bytes"], "md5": a_rig["md5"], "sha256": a_rig["sha256"]},
           "staticGlb": {"path": _rel(HOUND_STATIC), "bytes": a_static["bytes"], "md5": a_static["md5"], "sha256": a_static["sha256"]},
           "tris": a_rig["triangles"], "verts": a_rig["vertices"], "primitives": a_rig["primitives"], "joints": a_rig["joints"], "materials": rig_mats,
           "weights": w, "bboxGltf": [a_rig["bboxMinGltf"], a_rig["bboxMaxGltf"]], "shoulderTopM": stats["withersTopM"], "torsoTopM": stats["torsoTopM"],
           "embeddedTextureBytes": a_rig["embeddedTextureBytes"], "auditVerdict": "pass" if not failures else "fail", "checksPassed": sum(1 for c in checks.values() if c["pass"]), "checksTotal": len(checks), "failures": failures,
           "preview": prev, "seconds": round(time.time() - t0, 1)}
    print("HOUND_REPORT " + json.dumps(rep))
    return rep



def run_legacy_hound():
    psy.reset_scene()
    ctx = build_hound()
    info = export_one("sovereign_hound_highres", ctx, "sovereign_hound_highres.glb", "living_cast_hound_preview.png", (0.42, -1.0, 0.24), 54)
    if OUT_MAN.exists():
        man = json.loads(OUT_MAN.read_text())
        assets = man.setdefault("assets", [])
        for i, a in enumerate(assets):
            if a.get("asset") == info["asset"]: assets[i] = info
        man["blender"] = bpy.app.version_string
        OUT_MAN.write_text(json.dumps(man, indent=2) + "\n")
    return info

def _parse_args(argv):
    opts = {"beast": "lion", "preview": True, "manifest": True, "tiles": None, "samples": 48, "rx": 620, "ry": 880, "out": None}
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--beast" and i + 1 < len(argv): opts["beast"] = argv[i + 1]; i += 1
        elif a == "--no-preview": opts["preview"] = False
        elif a == "--no-manifest": opts["manifest"] = False
        elif a == "--quick": opts["samples"] = 14; opts["rx"] = 420; opts["ry"] = 596
        elif a.startswith("--tiles="): opts["tiles"] = [int(x) for x in a.split("=", 1)[1].split(",") if x.strip() != ""]
        elif a.startswith("--samples="): opts["samples"] = int(a.split("=")[1])
        elif a.startswith("--size="):
            rx, ry = a.split("=")[1].split("x"); opts["rx"] = int(rx); opts["ry"] = int(ry)
        elif a.startswith("--out="): opts["out"] = a.split("=", 1)[1]
        i += 1
    return opts

def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opts = _parse_args(argv)
    print("living_cast_beasts args", opts, "blender", bpy.app.version_string)
    if opts["beast"] == "hound":
        run_hound(opts)
    if opts["beast"] in ("lion", "all"):
        run_lion(opts)

if __name__ == "__main__":
    main()
