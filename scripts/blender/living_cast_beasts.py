"""High-resolution beasts for the living cast: the Domus war hound and arena lion.

Reuses the same Blender mesh vocabulary as the prior office hero characters
(ellipsoid/limb/leaf/torus + principled materials), exports standalone Y-up GLBs
and renders 1200px studio previews. Deterministic; no randomness or network.
"""
import json, math, sys, time
from pathlib import Path
import bpy
from mathutils import Matrix
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import psychiatrist_medicus_mentis as psy

OUT_MODELS = ROOT / "public" / "models"
OUT_VIS = ROOT / "docs" / "visuals"
OUT_MAN = ROOT / "docs" / "blender" / "living_cast_manifest.json"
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
    # Torso masses. A long barrel, deep chest, draught-haunch and belly.
    psy.ellipsoid("Torso", (0.295, 0.57, 0.295), (0, 0.035, 0.86), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Chest", (0.325, 0.36, 0.355), (0, -0.37, 0.90), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Haunch", (0.305, 0.33, 0.31), (0, 0.43, 0.84), mats["coat"], segs=11, rings=4)
    psy.ellipsoid("Belly", (0.235, 0.44, 0.195), (0, 0.12, 0.76), mats["belly"], segs=10, rings=4)
    psy.ellipsoid("ShoulderMantle", (0.36, 0.28, 0.24), (0, -0.36, 1.04), mats["steel"], segs=11, rings=4)
    # Spine hackles, deliberately asymmetric in count for a jagged outline.
    for i in range(7):
        yy = -0.31 + i * 0.125
        zz = 1.15 - abs(i - 2.0) * 0.012
        psy.ellipsoid(f"Hackle{i}", (0.078, 0.15, 0.12 + (i % 2) * 0.02),
                      (0.11 if i % 2 else -0.11, yy, zz), mats["coat2"], segs=8, rings=3, rot=(0.22 if i % 2 else -0.18, 0, 0.12))
    # Deep neck and wedge-shaped head.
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
        # Three swept hackle blades on each cheek/neck side.
        for hi in range(4):
            xs = s * (0.18 + 0.03 * hi)
            ys = -0.69 + hi * 0.1
            zs = 1.39 - hi * 0.055
            psy.ellipsoid(f"Ruff{s}{hi}", (0.075, 0.12, 0.14), (xs, ys, zs), mats["coat2"], segs=8, rings=3, rot=(0.2, 0, s * 0.45))
    # War collar: two brass rings, crimson scarf, a medallion and gilded studs.
    psy.torus("Collar", 0.233, 0.036, mats["brass"], loc=(0, -0.61, 1.145), rot=(0.62, 0, 0), major_seg=18, minor_seg=6)
    psy.torus("CollarLower", 0.24, 0.028, mats["brass2"], loc=(0, -0.57, 1.085), rot=(0.62, 0, 0), major_seg=18, minor_seg=5)
    psy.ellipsoid("ScarfKnot", (0.138, 0.07, 0.17), (0, -0.72, 1.02), mats["crimson"], segs=9, rings=3)
    for si in range(5):
        stud(ctx, f"CollarStud{si}", (-0.17 + si * 0.085, -0.78 + abs(si - 2) * 0.025, 1.112 - abs(si - 2) * 0.014), 0.029, mats["brass"])
    stud(ctx, "CollarMedallion", (0, -0.777, 1.025), 0.086, mats["brass"])
    psy.torus("MedallionRim", 0.083, 0.015, mats["brass2"], loc=(0, -0.805, 1.025), rot=(math.pi / 2, 0, 0), major_seg=14, minor_seg=5)
    psy.ellipsoid("MedallionGem", (0.034, 0.024, 0.034), (0, -0.849, 1.025), mats["eye"], segs=8, rings=3)
    # Four legs: long haunches, bent hocks, broad paws and dark talons.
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
    # Tail: three articulated fur whips, a brass cuff and a dark tuft.
    psy.limb("TailBase", (0, 0.69, 0.98), (0, 0.94, 1.16), 0.085, 0.056, mats["coat"], segs=7)
    psy.limb("TailMid", (0, 0.94, 1.16), (0.09, 0.94, 1.39), 0.056, 0.041, mats["coat2"], segs=7)
    psy.limb("TailTip", (0.09, 0.94, 1.39), (0.02, 0.82, 1.56), 0.041, 0.013, mats["coat"], segs=7)
    psy.ellipsoid("TailTuft", (0.078, 0.07, 0.12), (0.015, 0.82, 1.58), mats["coat2"], segs=8, rings=3)
    psy.torus("TailCuff", 0.05, 0.015, mats["brass2"], loc=(0, 0.945, 1.165), rot=(1.15, 0, 0), major_seg=12, minor_seg=5)
    # Layer of gilded war plate over the right flank, plus buckles.
    psy.ellipsoid("FlankPlate", (0.19, 0.30, 0.20), (s if False else 0.0, 0.17, 1.09), mats["brass2"], segs=10, rings=3)
    for i in range(4):
        stud(ctx, f"FlankRivet{i}", (-0.1 + i * 0.066, 0.06 + i * 0.07, 1.18), 0.023, mats["brass"])
    return ctx

def build_lion():
    mats = {
        "fur": mat("MAT-LC-Lion-Fur", (0.30, 0.155, 0.055), 0.0, 0.72),
        "fur2": mat("MAT-LC-Lion-FurLight", (0.46, 0.26, 0.10), 0.0, 0.64),
        "belly": mat("MAT-LC-Lion-Belly", (0.55, 0.38, 0.21), 0.0, 0.68),
        "mane": mat("MAT-LC-Lion-Mane", (0.115, 0.045, 0.021), 0.0, 0.82),
        "mane2": mat("MAT-LC-Lion-ManeGold", (0.35, 0.18, 0.055), 0.05, 0.68),
        "nose": mat("MAT-LC-Lion-Nose", (0.028, 0.012, 0.014), 0.05, 0.42),
        "ivory": mat("MAT-LC-Lion-Fang", (0.87, 0.79, 0.60), 0.04, 0.33),
        "eye": mat("MAT-LC-Lion-EyeGlow", (1.0, 0.35, 0.08), 0.2, 0.18, (1.0, 0.27, 0.04), 5.5),
        "claw": mat("MAT-LC-Lion-Claw", (0.035, 0.028, 0.026), 0.25, 0.35),
        "brass": mat("MAT-LC-Lion-Brass", (0.64, 0.37, 0.08), 0.89, 0.3),
        "scar": mat("MAT-LC-Lion-Scar", (0.19, 0.02, 0.02), 0.0, 0.7),
        "crimson": mat("MAT-LC-Lion-Harness", (0.28, 0.012, 0.025), 0.0, 0.68),
    }
    ctx = begin("HRL", mats)
    psy.ellipsoid("Torso", (0.365, 0.70, 0.405), (0, 0.05, 1.03), mats["fur"], segs=11, rings=4)
    psy.ellipsoid("Chest", (0.405, 0.43, 0.445), (0, -0.39, 1.07), mats["fur2"], segs=11, rings=4)
    psy.ellipsoid("Haunch", (0.38, 0.42, 0.39), (0, 0.40, 0.97), mats["fur"], segs=11, rings=4)
    psy.ellipsoid("Belly", (0.285, 0.56, 0.25), (0, 0.16, 0.78), mats["belly"], segs=10, rings=4)
    psy.limb("Neck", (0, -0.48, 1.22), (0, -0.62, 1.50), 0.30, 0.225, mats["fur"], segs=8)
    # Head, muzzle, jaw and the dark mask-like face markings.
    psy.ellipsoid("Skull", (0.25, 0.28, 0.245), (0, -0.68, 1.64), mats["fur2"], segs=11, rings=4)
    psy.ellipsoid("Muzzle", (0.145, 0.215, 0.13), (0, -0.91, 1.55), mats["fur"], segs=10, rings=4)
    psy.ellipsoid("MuzzleTop", (0.12, 0.17, 0.08), (0, -0.85, 1.64), mats["fur2"], segs=10, rings=3)
    psy.ellipsoid("Nose", (0.073, 0.062, 0.053), (0, -1.086, 1.60), mats["nose"], segs=10, rings=4)
    psy.ellipsoid("LowerJaw", (0.115, 0.185, 0.058), (0, -0.86, 1.465), mats["fur"], segs=10, rings=3)
    psy.ellipsoid("MouthGape", (0.098, 0.135, 0.056), (0, -0.955, 1.51), mats["nose"], segs=10, rings=3)
    for s in (-1, 1):
        side = "L" if s > 0 else "R"
        psy.ellipsoid("EyeSocket" + side, (0.095, 0.08, 0.057), (s * 0.13, -0.80, 1.73), mats["mane"], segs=9, rings=3)
        psy.ellipsoid("Eye" + side, (0.038, 0.033, 0.03), (s * 0.132, -0.857, 1.722), mats["eye"], segs=10, rings=4)
        psy.ellipsoid("Pupil" + side, (0.014, 0.014, 0.02), (s * 0.14, -0.884, 1.72), mats["nose"], segs=8, rings=3)
        psy.limb("Ear" + side, (s * 0.19, -0.57, 1.80), (s * 0.265, -0.49, 1.92), 0.12, 0.025, mats["fur2"], segs=7)
        psy.ellipsoid("EarInner" + side, (0.058, 0.06, 0.08), (s * 0.216, -0.60, 1.825), mats["nose"], segs=8, rings=3)
        psy.limb("Fang" + side, (s * 0.077, -0.965, 1.57), (s * 0.09, -0.975, 1.43), 0.028, 0.002, mats["ivory"], segs=6)
        # Horizontal facial scar and a notch on the opposite ear.
        if s < 0:
            psy.box("FaceScarA", (0.024, 0.275, 0.025), (-0.207, -0.77, 1.715), mats["scar"], rot=(0.25, 0.12, -0.38))
            psy.box("FaceScarB", (0.014, 0.20, 0.015), (-0.16, -0.88, 1.64), mats["scar"], rot=(0.25, 0.12, -0.38))
    # The mane: 22 back-swept blades in three staggered crowns.
    for layer, (rx, rz, count, w) in enumerate([(0.35, 0.37, 10, 0.115), (0.43, 0.44, 12, 0.13), (0.27, 0.30, 8, 0.10)]):
        for k in range(count):
            a = (k / count) * math.pi * 2 + layer * 0.25
            bx = math.cos(a) * rx * 0.72
            bz = 1.63 + math.sin(a) * rz * 0.72
            tx = math.cos(a) * rx
            tz = 1.63 + math.sin(a) * rz
            by = -0.575 + 0.035 * math.sin(a)
            ty = -0.64 - 0.095 * math.cos(a) + layer * 0.02
            psy.leaf(f"Mane{layer}-{k}", (bx, by, bz), (tx, ty, tz), w, 0.10,
                     mats["mane2"] if k % 3 == 0 else mats["mane"], normal=(0.25 * math.sin(a), -1, 0.2 * math.cos(a)), smooth=True)
    # Chest ruff below the jaw makes the silhouette wide at the shoulders.
    for k in range(8):
        a = math.pi * 0.22 + k * (math.pi * 0.56 / 7)
        psy.ellipsoid(f"ChestRuff{k}", (0.11, 0.10, 0.20), (math.cos(a) * 0.29, -0.78, 1.25 - abs(k - 3.5) * 0.025),
                      mats["mane"] if k % 2 else mats["mane2"], segs=8, rings=3, rot=(0.35, 0, math.cos(a) * 0.25))
    # Battle harness, chain and bronze plates.
    psy.torus("HarnessNeck", 0.315, 0.035, mats["crimson"], loc=(0, -0.50, 1.46), rot=(0.6, 0, 0), major_seg=18, minor_seg=6)
    psy.ellipsoid("HarnessPlate", (0.27, 0.33, 0.16), (0, -0.45, 1.31), mats["brass"], segs=10, rings=3)
    for k in range(5):
        stud(ctx, f"HarnessBoss{k}", (-0.20 + k * 0.10, -0.77, 1.30 - abs(k - 2) * 0.018), 0.032, mats["mane2"])
    # Four heavy paws with black claws and brass brands.
    for s in (-1, 1):
        side = "L" if s > 0 else "R"
        for is_front, (hy, ky, ay) in enumerate([(-0.31, -0.18, -0.23), (0.40, 0.44, 0.35)]):
            prefix = ("Fore" if is_front else "Hind") + side
            hip = (s * 0.25, hy, 1.01 if is_front else 0.93)
            knee = (s * 0.30, ky, 0.58)
            ankle = (s * 0.275, ay, 0.19)
            paw = (s * 0.28, ay - 0.07, 0.078)
            psy.limb(prefix + "Upper", hip, knee, 0.165, 0.11, mats["fur"], segs=8)
            psy.ellipsoid(prefix + "Knee", (0.115, 0.13, 0.115), knee, mats["fur2"], segs=9, rings=3)
            psy.limb(prefix + "Shin", knee, ankle, 0.10, 0.073, mats["fur"], segs=8)
            psy.ellipsoid(prefix + "Paw", (0.16, 0.20, 0.085), paw, mats["fur2"], segs=10, rings=3)
            psy.torus(prefix + "AnkleBand", 0.085, 0.021, mats["brass"], loc=ankle, rot=(0.08, 0, 0), major_seg=12, minor_seg=5)
            for ci in (-1, 0, 1):
                cl = (s * 0.28 + ci * 0.086, ay - 0.215, 0.055)
                psy.ellipsoid(prefix + "Claw" + str(ci), (0.04, 0.078, 0.032), cl, mats["claw"], segs=8, rings=3, rot=(0.32, 0, 0))
    # Long tufted tail, curling right and up.
    psy.limb("TailBase", (0, 0.72, 0.98), (0, 1.00, 1.08), 0.10, 0.065, mats["fur"], segs=7)
    psy.limb("TailMid", (0, 1.00, 1.08), (0.11, 1.06, 1.30), 0.062, 0.038, mats["fur2"], segs=7)
    psy.limb("TailTip", (0.11, 1.06, 1.30), (0.07, 0.96, 1.46), 0.038, 0.012, mats["fur"], segs=7)
    psy.ellipsoid("TailTuft", (0.075, 0.075, 0.125), (0.06, 0.95, 1.49), mats["mane"], segs=8, rings=3)
    # Flank scars and the brass collar chain links.
    psy.box("FlankScarA", (0.018, 0.31, 0.028), (0.365, 0.25, 1.04), mats["scar"], rot=(0.15, 0.15, 0.58))
    psy.box("FlankScarB", (0.018, 0.26, 0.02), (0.367, 0.25, 1.04), mats["scar"], rot=(0.15, 0.15, -0.38))
    for i in range(6):
        stud(ctx, f"ChestChain{i}", (-0.05 + i * 0.055, -0.85, 1.20 - i * 0.044), 0.026, mats["brass"])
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
    # One Catmull-Clark pass multiplies the hand-built shell vocabulary into a
    # genuinely high-resolution silhouette while keeping the sculpted hard edges.
    for ob in ctx.objects:
        if ob.type != 'MESH': continue
        # Keep the sharp, hand-swept mane blades crisp; round the large flesh
        # volumes and armour instead of melting the silhouette's spikes.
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
    import hashlib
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

def main():
    started = time.time()
    result = {"schema": "lex-atlantis.living-cast-beasts.v1", "units": "metres", "blender": bpy.app.version_string,
              "workflow": "Blender 5.3.1 -> standalone Y-up GLB -> studio 1200px preview; static display meshes; deterministic",
              "assets": []}
    for asset, build, filename, preview, direction, lens in [
        ("sovereign_hound_highres", build_hound, "sovereign_hound_highres.glb", "living_cast_hound_preview.png", (0.42, -1.0, 0.24), 54.0),
        ("arena_lion_highres", build_lion, "arena_lion_highres.glb", "living_cast_lion_preview.png", (0.42, -1.0, 0.22), 55.0),
    ]:
        psy.reset_scene()
        ctx = build()
        info = export_one(asset, ctx, filename, preview, direction, lens)
        result["assets"].append(info)
    OUT_MAN.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print("LC_MANIFEST_WRITTEN " + str(OUT_MAN))
    print("DONE_SECONDS", round(time.time() - started, 2))

if __name__ == "__main__":
    main()
