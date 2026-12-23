"""Build the Wave-40 (AD-09) oxblood shroud for the Eugenecist's Frankenstein stage.

Asset: Eugenics operating-theatre shroud
  ->  public/models/eugenics_shroud.glb
  ->  docs/visuals/eugenics_shroud_preview.png

The stage used to cover the consumed body with a flat white slab.  This is a
draped oxblood linen shroud laid over the same body: the head, shoulders,
chest, hips and feet are modelled into the cloth so the silhouette reads at
the fallen beat; the hem has gold braid and the chest a brass seal.

The cloth texture was generated via the image pipeline and graded in GIMP
3.2.8 (brightness/contrast + saturation; see the Wave-40 art note).  The
1024px public copy lives at public/textures/eugenics_oxblood_shroud.jpg and
the 512px embedded copy at scripts/blender/textures/char_eugenics_shroud_oxblood_512.jpg.

Run inside the visible Blender GUI session:

    blender_py(file="scripts/blender/eugenics_shroud.py", session_id="user-gui:...")

The generator is deterministic.  Blender Z-up, +X along the body, origin at
the slab top centre.  In Three.js X is the body axis, Z is depth and Y is up;
the mesh sits on the slab at eugenics_shroud.position (0, 1.055, 0.7).
"""

import math
import os
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = ROOT / "public" / "models" / "eugenics_shroud.glb"
OUT_BLEND = ROOT / "scripts" / "blender" / "eugenics_shroud.blend"
TEX_EMBED = ROOT / "scripts" / "blender" / "textures" / "char_eugenics_shroud_oxblood_512.jpg"
OUT_PREVIEW = ROOT / "docs" / "visuals" / "eugenics_shroud_preview.png"
for d in (OUT_GLB.parent, OUT_BLEND.parent, OUT_PREVIEW.parent):
    d.mkdir(parents=True, exist_ok=True)

t0 = time.time()
scene = bpy.context.scene

# Do NOT call read_factory_settings here: it unloads the DSH Blender Bridge
# addon for this GUI session (auto-start is a registered timer).  Clean the
# startup scene in place instead so the visible window (and bridge) stay alive.
for _ob in list(bpy.data.objects):
    bpy.data.objects.remove(_ob, do_unlink=True)
for _block in (bpy.data.meshes, bpy.data.materials, bpy.data.images,
               bpy.data.lights, bpy.data.cameras, bpy.data.curves):
    for _d in list(_block):
        if _d.users == 0:
            _block.remove(_d)

# ----------------------------------------------------------------- materials
def make_material(name, color, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


linen = make_material("Shroud_OxbloodLinen", (0.30, 0.04, 0.06), 0.0, 0.84)
if TEX_EMBED.exists():
    img = bpy.data.images.load(str(TEX_EMBED))
    teximg = linen.node_tree.nodes.new("ShaderNodeTexImage")
    teximg.image = img
    teximg.interpolation = "Cubic"
    teximg.extension = "REPEAT"
    lin_bsdf = linen.node_tree.nodes.get("Principled BSDF")
    linen.node_tree.links.new(teximg.outputs["Color"], lin_bsdf.inputs["Base Color"])
    for key, val in (("Sheen Weight", 0.2), ("Sheen Roughness", 0.55)):
        if key in lin_bsdf.inputs:
            lin_bsdf.inputs[key].default_value = val
else:
    print("SHROUD_WARN no embedded texture at", TEX_EMBED)

trim = make_material("Shroud_BrassTrim", (0.64, 0.43, 0.14), 0.88, 0.34)
wax = make_material("Shroud_SealEnamel", (0.23, 0.02, 0.035), 0.15, 0.42)
seal_brass = make_material("Shroud_SealBrass", (0.72, 0.47, 0.15), 0.9, 0.28)

# --------------------------------------------------------- cloth height field
# x runs head (-0.82) to feet (1.6); heights in metres above the slab top.
KEY_X = [-1.60, -1.52, -1.42, -1.28, -1.10, -0.96, -0.82, -0.68, -0.56,
         -0.40, -0.18, 0.02, 0.22, 0.42, 0.60, 0.82, 1.05, 1.26, 1.44, 1.56, 1.62]
KEY_H = [0.02, 0.10, 0.18, 0.26, 0.29, 0.30, 0.31, 0.30, 0.31,
         0.36, 0.37, 0.37, 0.35, 0.30, 0.31, 0.29, 0.26, 0.24, 0.22, 0.15, 0.02]
KEY_W = [0.30, 0.26, 0.22, 0.19, 0.18, 0.18, 0.19, 0.20, 0.24,
         0.34, 0.36, 0.36, 0.36, 0.31, 0.32, 0.30, 0.28, 0.27, 0.28, 0.26, 0.27]

NX, NY = 97, 31
xs = np.linspace(-1.60, 1.62, NX)
ys = np.linspace(-0.64, 0.64, NY)


def smooth_arr(a, n=9):
    k = np.ones(n) / n
    return np.convolve(np.pad(a, (n // 2, n // 2), mode="edge"), k, mode="valid")


hs = smooth_arr(np.interp(xs, KEY_X, np.array(KEY_H)), 11)
ws = smooth_arr(np.interp(xs, KEY_X, np.array(KEY_W)), 9)
es = 0.60 + 0.035 * np.sin(xs * 8.0 + 0.6)  # hem line wanders a little


def height_scalar(h, w, e, x, y):
    ay = abs(y)
    if ay <= w:
        # The body under the cloth: crown at centre, falling roundly to the side.
        zb = h * (0.24 + 0.76 * max(0.0, 1.0 - (ay / w) ** 2) ** 0.62)
    elif ay >= e:
        zb = 0.018
    else:
        t = (ay - w) / max(1e-5, e - w)
        zb = h * 0.24 * (1.0 - t * t * (3.0 - 2.0 * t)) + 0.018
        # vertical pleats where the cloth hangs over the table edge
        zb += 0.052 * t * max(0.0, math.sin(x * 10.5 + (1.0 if y >= 0 else -1.0) * 1.2 + t * 3.0))
        zb += 0.016 * t * math.sin(x * 24.0 + (1 if y >= 0 else -1) * 2.0 + t * 1.7)
    # fine wrinkles across the cloth
    rip = 0.010 * math.sin(x * 12.0 + y * 8.0 + 1.3) + 0.006 * math.sin(x * 21.0 - y * 13.0 + 0.4)
    zb += rip * (0.35 + 0.65 * min(1.0, ay / max(w, 0.01)))
    return max(0.012, zb)


def height_at(x, y):
    h = float(np.interp(x, xs, hs))
    w = float(np.interp(x, xs, ws))
    e = float(np.interp(x, xs, es))
    return height_scalar(h, w, e, x, y)


def new_mesh_object(name, verts, faces, mat, smooth=True, uv_fn=None):
    me = bpy.data.meshes.new(name + "_mesh")
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if uv_fn is not None:
        layer = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                layer.data[li].uv = uv_fn(verts[vi][0], verts[vi][1])
    return ob


def make_cylinder(name, radius, depth, segs, loc, mat):
    """Closed cylinder along Z, via plain from_pydata (no bpy.ops context)."""
    cx, cy, cz = loc
    verts = []
    for zz in (cz - depth / 2, cz + depth / 2):
        for i in range(segs):
            a = 2 * math.pi * i / segs
            verts.append((cx + radius * math.cos(a), cy + radius * math.sin(a), zz))
    faces = []
    for i in range(segs):
        j = (i + 1) % segs
        faces.append((i, j, segs + j, segs + i))
    verts.append((cx, cy, cz + depth / 2))
    top = len(verts) - 1
    verts.append((cx, cy, cz - depth / 2))
    bottom = len(verts) - 1
    for i in range(segs):
        j = (i + 1) % segs
        faces.append((top, segs + i, segs + j))
        faces.append((bottom, j, i))
    ob = new_mesh_object(name, verts, faces, mat, True)
    # caps must not smooth-shade across the rim
    for p in ob.data.polygons:
        if p.index >= segs:
            p.use_smooth = False
    return ob


def make_torus(name, R, r, segR, segr, loc, mat):
    cx, cy, cz = loc
    verts = []
    for i in range(segR):
        th = 2 * math.pi * i / segR
        for j in range(segr):
            ph = 2 * math.pi * j / segr
            rr = R + r * math.cos(ph)
            verts.append((cx + rr * math.cos(th), cy + rr * math.sin(th), cz + r * math.sin(ph)))
    faces = []
    for i in range(segR):
        for j in range(segr):
            a = i * segr + j
            b = ((i + 1) % segR) * segr + j
            c = ((i + 1) % segR) * segr + (j + 1) % segr
            d = i * segr + (j + 1) % segr
            faces.append((a, b, c, d))
    return new_mesh_object(name, verts, faces, mat, True)


def make_sphere(name, radius, segs, rings, loc, mat, zscale=1.0):
    cx, cy, cz = loc
    verts = [(cx, cy, cz + radius * zscale)]
    for i in range(1, rings):
        lat = -math.pi / 2 + math.pi * i / rings
        z = math.sin(lat) * radius * zscale
        rr = math.cos(lat) * radius
        for j in range(segs):
            a = 2 * math.pi * j / segs
            verts.append((cx + rr * math.cos(a), cy + rr * math.sin(a), cz + z))
    verts.append((cx, cy, cz - radius * zscale))
    south = len(verts) - 1
    faces = []
    for j in range(segs):
        faces.append((0, 1 + j, 1 + (j + 1) % segs))
    for i in range(rings - 2):
        a0 = 1 + i * segs
        b0 = 1 + (i + 1) * segs
        for j in range(segs):
            faces.append((a0 + j, b0 + j, b0 + (j + 1) % segs, a0 + (j + 1) % segs))
    last = 1 + (rings - 2) * segs
    for j in range(segs):
        faces.append((south, last + (j + 1) % segs, last + j))
    return new_mesh_object(name, verts, faces, mat, True)


# ----------------------------------------------------------------------- cloth
verts = []
for x in xs:
    for y in ys:
        verts.append((float(x), float(y), height_at(float(x), float(y))))
faces = []
for i in range(NX - 1):
    for j in range(NY - 1):
        a = i * NY + j
        b = (i + 1) * NY + j
        c = (i + 1) * NY + j + 1
        d = i * NY + j + 1
        faces.append((a, b, c, d))


def cloth_uv(x, y):
    return ((x + 1.60) / 3.22 * 1.6, (y + 0.64) / 1.28 * 0.62)


cloth = new_mesh_object("ShroudCloth", verts, faces, linen, True, cloth_uv)
# No solidify modifier: the cloth is a single height-field sheet.  The Three.js
# material is set to DoubleSide after loading, and the draped underside is
# never visible from the stage camera.

# ------------------------------------------------------------------ gold hems
def grid_object(name, rows, mat):
    nr = len(rows)
    nc = len(rows[0])
    vs = [tuple(p) for row in rows for p in row]
    fs = []
    for i in range(nr - 1):
        for j in range(nc - 1):
            a = i * nc + j
            b = (i + 1) * nc + j
            c = (i + 1) * nc + j + 1
            d = i * nc + j + 1
            fs.append((a, b, c, d))
    ob = new_mesh_object(name, vs, fs, mat, True, None)
    return ob


trim_objects = []
for side in (1.0, -1.0):
    rows = []
    for x in np.linspace(-1.58, 1.60, 65):
        e = float(np.interp(x, xs, es))
        y0 = side * (e - 0.085)
        y1 = side * (e - 0.022)
        rows.append([(float(x), y0, height_at(float(x), y0) + 0.013),
                     (float(x), y1, height_at(float(x), y1) + 0.013)])
    trim_objects.append(grid_object("ShroudHemTrim", rows, trim))

for x0, x1 in ((-1.60, -1.545), (1.545, 1.60)):
    ysamp = np.linspace(-0.55, 0.55, 25)
    rows = []
    for x in (x0, x1):
        rows.append([(float(x), float(y), height_at(float(x), float(y)) + 0.013) for y in ysamp])
    trim_objects.append(grid_object("ShroudEndTrim", rows, trim))

# ------------------------------------------------------------------ chest seal
seal_x = 0.06
zc = height_at(seal_x, 0.0)
seal_objects = []


seal_objects.append(make_cylinder("ShroudSealDisc", 0.098, 0.018, 48,
                                  (seal_x, 0.0, zc + 0.032), wax))
seal_objects.append(make_torus("ShroudSealRim", 0.100, 0.015, 48, 10,
                               (seal_x, 0.0, zc + 0.049), seal_brass))
seal_objects.append(make_torus("ShroudSealInnerRing", 0.060, 0.009, 40, 8,
                               (seal_x, 0.0, zc + 0.056), seal_brass))
seal_objects.append(make_sphere("ShroudSealEye", 0.036, 24, 12,
                                (seal_x, 0.0, zc + 0.056), seal_brass, zscale=0.55))

# Keep the cloth / trims / seal as separate meshes: no bpy.ops.object.join or
# transform_apply (operator contexts are fragile inside the live GUI and the
# GLB only needs one root object).
all_parts = [cloth] + trim_objects + seal_objects
cloth["asset"] = "eugenics_shroud"
cloth["wave"] = "Wave 40 / AD-09"
cloth["parts"] = len(all_parts)
bpy.context.view_layer.update()

tri_total = sum(max(0, len(p.vertices) - 2) for ob in all_parts for p in ob.data.polygons)
pts = [ob.matrix_world @ v.co for ob in all_parts for v in ob.data.vertices]
lo = [min(p[i] for p in pts) for i in range(3)]
hi = [max(p[i] for p in pts) for i in range(3)]
print("SHROUD_STATS", {
    "parts": len(all_parts), "verts": sum(len(ob.data.vertices) for ob in all_parts), "tris": tri_total,
    "materials": sorted({m.name for ob in all_parts for m in ob.data.materials if m is not None}),
    "min": [round(v, 3) for v in lo], "max": [round(v, 3) for v in hi],
    "embeds_texture": TEX_EMBED.exists(),
})

# --------------------------------------------------------------------- export
for ob in bpy.context.view_layer.objects:
    ob.select_set(False)
for ob in all_parts:
    ob.select_set(True)
bpy.context.view_layer.objects.active = cloth
bpy.ops.export_scene.gltf(
    filepath=str(OUT_GLB),
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_materials="EXPORT",
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_extras=True,
)
print("SHROUD_EXPORTED", str(OUT_GLB), OUT_GLB.stat().st_size, "bytes")

# ------------------------------------------- preview studio (not in exported GLB)
def add_area(name, loc, color, power, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = power
    data.color = color
    data.size = size
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    direction = Vector((0.0, 0.0, 0.2)) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return ob


add_area("Key_Warm", (-2.4, -3.4, 4.2), (1.0, 0.84, 0.68), 650.0, 3.2)
add_area("Rim_Violet", (3.0, 2.7, 2.8), (0.58, 0.48, 1.0), 520.0, 2.6)
add_area("Fill", (2.2, -3.0, 1.8), (0.9, 0.8, 0.95), 190.0, 2.4)

# dark studio floor
fm = make_material("Preview_Floor", (0.045, 0.038, 0.050), 0.1, 0.9)
floor = new_mesh_object("PREVIEW_Floor",
                        [(-15.0, -15.0, 0.0), (15.0, -15.0, 0.0),
                         (15.0, 15.0, 0.0), (-15.0, 15.0, 0.0)],
                        [(0, 1, 2, 3)], fm, False)

cam_data = bpy.data.cameras.new("PREVIEW_Camera")
cam = bpy.data.objects.new("PREVIEW_Camera", cam_data)
bpy.context.scene.collection.objects.link(cam)
cam.location = (-0.95, -5.25, 2.85)
look_at_pt = Vector((0.0, 0.0, 0.17))
cam.rotation_euler = (look_at_pt - cam.location).to_track_quat("-Z", "Y").to_euler()
cam_data.lens = 50.0
scene.camera = cam

world = bpy.data.worlds.new("PREVIEW_World")
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.012, 0.009, 0.020, 1.0)
bg.inputs[1].default_value = 0.5
scene.world = world

for _eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
    try:
        scene.render.engine = _eng
        break
    except Exception as exc:
        print("PREVIEW_ENGINE_MISS", _eng, repr(exc))
scene.render.resolution_x = 1200
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.film_transparent = False
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
scene.view_settings.exposure = 0.55

bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
print("SHROUD_BLEND_SAVED", str(OUT_BLEND))

scene.render.filepath = str(OUT_PREVIEW)
try:
    bpy.ops.render.render(write_still=True)
    print("SHROUD_PREVIEW", str(OUT_PREVIEW), OUT_PREVIEW.stat().st_size if OUT_PREVIEW.exists() else 0)
except Exception as exc:
    print("SHROUD_PREVIEW_FAILED", repr(exc))

print("SHROUD_DONE", round(time.time() - t0, 2), "s")
