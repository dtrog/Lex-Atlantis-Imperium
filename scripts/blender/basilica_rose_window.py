"""Build the Basilica of Precedent rose-window textured decal (Wave 5, first texture pass).

Asset: Basilica rose-window glass decal -> public/models/basilica_rose_window.glb
Textures: scripts/blender/textures/basilica_rose.jpg (baseColor)
          scripts/blender/textures/basilica_rose_emissive.jpg (emissive)
          (both produced by scripts/blender/textures/build_textures.py from the
           'Basilica of Precedent' plate, lore_doctrine_basilica_1796066279679.jpg)

This is the first deliberate texture/decal asset of the project: the earlier
GLBs (characters, quarter) carry zero images/textures.  A single opaque, UV-mapped
circular disc (radius 1.02 m) carries the cropped rose window, with a Principled
BSDF base-colour texture plus a warm glass-only emission map (Emission Strength
0.9).  No brass ring, spokes or backing geometry are exported: the world already
owns a brass ring (radius 1.15) and the apse wall; the decal is just the glass.

Geometry / placement contract
-----------------------------
* Authored in Blender's XZ plane facing -Y, with the disc centre at the origin and
  the front face on the plane y = 0.  Thickness 0.004 m goes *behind* the front face
  (Blender +Y), so the geometry is a closed, manifold thin cylinder (front fan +
  back fan + rim): 130 verts, 128 faces, 256 tris.  A closed shell lets the
  standard workflow.audit mesh/scene gates pass; a single open card would report
  boundary edges by design.
* The Blender glTF exporter runs with export_yup=True, which maps Blender
  (x, y, z) -> glTF/Three.js (x, z, -y).  Therefore in the runtime GLB the disc
  lies in the XY plane, its front face is at local z = 0 with normal +Z, the
  backing extends to z = -0.004, and +Y is image-up.  No rotation or scale is
  needed at load time.
* Intended Three.js placement (Basilica apse rose window):
      position.set(-10.2, 2.75, -6.66);   rotation (0,0,0);   scale (1,1,1)
  The apse wall is at world z ~ -6.70, so the decal sits 0.04 m in front.
* Material: opaque (glTF alphaMode OPAQUE, doubleSided false); the JPEG includes
  the dark glass, tracery and stone ring - do NOT switch on transparency.

Run through the DSH x Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/basilica_rose_window.py",
                preload="workflow.audit",
                workdir="<repo>",
                outdir="artifacts/blender-rose-window")

The script is deterministic (no randomness, no network, no wall-clock values in
geometry/materials/manifest).  Set ROSE_DRAFT=1 while iterating for a 600 px,
16-sample preview; the delivery run leaves it unset (1200 px, 64 samples, EEVEE).

Preview-only studio (NOT exported, saved only in the .blend): a closed dark slate
brick wall slab, a brass torus at radius 1.15 (echoing the world's existing ring),
a stone moulding torus at radius 1.34, three lights, a camera, compositor glow.
The GLB export uses use_selection=True with only the disc object selected.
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
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]

TEX_REL = "scripts/blender/textures"
ROSE_TEX_REL = f"{TEX_REL}/basilica_rose.jpg"
ROSE_EMISSIVE_REL = f"{TEX_REL}/basilica_rose_emissive.jpg"
GLB_REL = "public/models/basilica_rose_window.glb"
PREVIEW_REL = "docs/visuals/basilica_rose_window_preview.png"
BLEND_REL = "scripts/blender/basilica_rose_window.blend"
MANIFEST_REL = "docs/blender/basilica_rose_window_manifest.json"
TEXTURE_MANIFEST_REL = "docs/blender/texture_sources_manifest.json"

ASSET = "basilica_rose_window"
TITLE = "Basilica of Precedent - Rose Window Glass Decal"
OBJECT_NAME = "GEO-BASILICA-ROSE-DISC"
COLLECTION = "COL_BASILICA_ROSE"
STUDIO_COLLECTION = "COL_BASILICA_ROSE_STUDIO"
MATERIAL_NAME = "MAT_BASILICA_ROSE_GLASS"

# ---- frozen geometry / material spec ----------------------------------------
DISC_RADIUS = 1.02          # m; matches the existing world brass ring radius 1.15
DISC_THICKNESS = 0.004      # m; backing only, behind the front face (Blender +Y)
DISC_SEGMENTS = 64
EMISSION_STRENGTH = 0.9     # effective glTF emissive multiplier should stay 0.5..1.0
BASE_ROUGHNESS = 0.45

# ---- intended runtime placement (reported to the lead, not baked in) --------
PLACEMENT_POSITION = (-10.2, 2.75, -6.66)
PLACEMENT_ROTATION_EULER = (0.0, 0.0, 0.0)
PLACEMENT_SCALE = (1.0, 1.0, 1.0)
EXISTING_BRASS_RING_RADIUS = 1.15
APSE_WALL_WORLD_Z = -6.70

# ---- preview studio (not exported) ------------------------------------------
DRAFT = os.environ.get("ROSE_DRAFT", "").strip() == "1"
PREVIEW_SIZE = 600 if DRAFT else 1200
EEVEE_SAMPLES = 16 if DRAFT else 64
CAMERA_DIRECTION = (0.09, -1.0, 0.045)   # mostly frontal; slightly from the right
CAMERA_LENS = 60.0
CAMERA_MARGIN = 1.16

WALL_WIDTH = 10.0
WALL_HEIGHT = 9.0
WALL_DEPTH = 0.12
WALL_FRONT_Y = 0.05
BRASS_MAJOR = EXISTING_BRASS_RING_RADIUS
BRASS_MINOR = 0.032
STONE_MAJOR = 1.34
STONE_MINOR = 0.10

for _d in (ROOT / "public" / "models", ROOT / "docs" / "visuals",
           ROOT / "docs" / "blender", ROOT / BLEND_REL):
    _d.parent.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# Small utilities
# ---------------------------------------------------------------------------

def sha256_file(path: Path):
    b = Path(path).read_bytes()
    return hashlib.sha256(b).hexdigest(), len(b)


def md5_file(path: Path):
    return hashlib.md5(Path(path).read_bytes()).hexdigest()


def file_record(rel: str):
    p = ROOT / rel
    sha, n = sha256_file(p)
    return {"path": rel, "bytes": n, "sha256": sha, "md5": md5_file(p)}


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "BasilicaRoseWindow"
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
    scene.render.use_file_extension = True
    try:
        scene.eevee.taa_render_samples = EEVEE_SAMPLES
    except Exception as exc:  # pragma: no cover - version specific
        print("EEVEE_SAMPLES_FALLBACK", type(exc).__name__, str(exc)[:120])
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
        scene.view_settings.exposure = 0.25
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


def _principled(mat):
    nt = mat.node_tree
    for node in nt.nodes:
        if node.type == "BSDF_PRINCIPLED":
            return node
    node = nt.nodes.new("ShaderNodeBsdfPrincipled")
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if out is None:
        out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(node.outputs[0], out.inputs["Surface"])
    return node


def _set_input(node, name, value):
    sock = node.inputs.get(name)
    if sock is None:
        print("INPUT_MISSING", node.bl_idname, name)
        return False
    sock.default_value = value
    return True


def make_simple_material(name, base, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = _principled(mat)
    _set_input(bsdf, "Base Color", (*base, 1.0))
    _set_input(bsdf, "Metallic", metallic)
    _set_input(bsdf, "Roughness", roughness)
    return mat


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------

def make_decal_material():
    """Principled BSDF: base-colour JPEG + warm emissive JPEG (Emission Strength 0.9)."""
    mat = bpy.data.materials.new(MATERIAL_NAME)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = _principled(mat)

    img_base = bpy.data.images.load(str(ROOT / ROSE_TEX_REL), check_existing=False)
    img_base.name = "basilica_rose_base"
    img_em = bpy.data.images.load(str(ROOT / ROSE_EMISSIVE_REL), check_existing=False)
    img_em.name = "basilica_rose_emissive"
    for img in (img_base, img_em):
        try:
            img.colorspace_settings.name = "sRGB"
        except Exception as exc:  # pragma: no cover
            print("COLORSPACE_FALLBACK", img.name, type(exc).__name__, str(exc)[:120])

    tex_base = nt.nodes.new("ShaderNodeTexImage")
    tex_base.name = "TEX_BASILICA_ROSE_BASE"
    tex_base.label = "basilica_rose.jpg (sRGB) baseColor"
    tex_base.image = img_base
    tex_base.interpolation = "Linear"
    tex_base.extension = "EXTEND"
    tex_base.location = (-620, 260)

    tex_em = nt.nodes.new("ShaderNodeTexImage")
    tex_em.name = "TEX_BASILICA_ROSE_EMISSIVE"
    tex_em.label = "basilica_rose_emissive.jpg (sRGB) emissive"
    tex_em.image = img_em
    tex_em.interpolation = "Linear"
    tex_em.extension = "EXTEND"
    tex_em.location = (-620, -180)

    nt.links.new(tex_base.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_em.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = EMISSION_STRENGTH
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = BASE_ROUGHNESS
    bsdf.inputs["Alpha"].default_value = 1.0
    bsdf.location = (-260, 80)

    # Opaque, single-sided (front face only at runtime; the closed backing is for audit).
    mat.use_backface_culling = True
    for attr, val in (("blend_method", "OPAQUE"), ("surface_render_method", "DITHERED")):
        try:
            if hasattr(mat, attr):
                setattr(mat, attr, val)
        except Exception as exc:  # pragma: no cover - version specific
            print("MAT_ATTR_FALLBACK", attr, type(exc).__name__, str(exc)[:120])
    return mat, img_base, img_em


def make_wall_material():
    """Preview-only: dark slate masonry using a rotated Brick Texture + noise bump."""
    mat = make_simple_material("MAT_STUDIO_WALL_SLATE", (0.035, 0.045, 0.050), 0.0, 0.86)
    nt = mat.node_tree
    bsdf = _principled(mat)
    texco = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    # Object coords are (x, y, z); rotate 90 deg about X so brick's Y axis = world Z.
    mapping.inputs["Rotation"].default_value = (math.radians(90.0), 0.0, 0.0)
    mapping.inputs["Scale"].default_value = (1.35, 1.35, 1.0)
    mapping.inputs["Location"].default_value = (0.13, 0.37, 0.0)
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.5
    brick.offset_frequency = 2
    brick.squash = 1.0
    for name, value in (
        ("Color1", (0.030, 0.042, 0.048, 1.0)),
        ("Color2", (0.044, 0.055, 0.061, 1.0)),
        ("Mortar", (0.008, 0.010, 0.013, 1.0)),
        ("Scale", 1.0),
        ("Mortar Size", 0.014),
        ("Mortar Smooth", 0.35),
        ("Bias", -0.05),
        ("Brick Width", 0.52),
        ("Row Height", 0.24),
    ):
        _set_input(brick, name, value)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    for name, value in (("Scale", 9.0), ("Detail", 5.0), ("Roughness", 0.62), ("Distortion", 0.25)):
        _set_input(noise, name, value)
    bump = nt.nodes.new("ShaderNodeBump")
    _set_input(bump, "Strength", 0.35)
    _set_input(bump, "Distance", 0.02)
    nt.links.new(texco.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], brick.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Factor"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_stone_material():
    """Preview-only moulding: slate stone with a little noise bump."""
    mat = make_simple_material("MAT_STUDIO_STONE_MOULDING", (0.055, 0.064, 0.069), 0.0, 0.72)
    nt = mat.node_tree
    bsdf = _principled(mat)
    texco = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    for name, value in (("Scale", 6.0), ("Detail", 4.0), ("Roughness", 0.6)):
        _set_input(noise, name, value)
    bump = nt.nodes.new("ShaderNodeBump")
    _set_input(bump, "Strength", 0.24)
    _set_input(bump, "Distance", 0.012)
    nt.links.new(texco.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Factor"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_brass_material():
    """Preview-only: aged brass for the contextual ring (world already owns one at r=1.15)."""
    return make_simple_material("MAT_STUDIO_BRASS_RING", (0.60, 0.40, 0.14), 0.9, 0.34)


# ---------------------------------------------------------------------------
# Geometry
# ---------------------------------------------------------------------------

def build_disc(material):
    """Closed thin cylinder (front fan + back fan + rim), centred at the origin,
    front face at y=0 facing -Y (Blender), radius DISC_RADIUS.

    After glTF Y-up conversion this is the runtime contract: XY plane, +Z normal,
    front face z=0, backing z=-0.004, image-up = +Y.
    """
    R, T, segs = DISC_RADIUS, DISC_THICKNESS, DISC_SEGMENTS
    angles = [2.0 * math.pi * i / segs for i in range(segs)]

    # index layout: 0 = front centre; 1..segs = front ring; 1+segs = back centre;
    # 2+segs .. 1+2*segs = back ring
    FC = 0
    BC = 1 + segs
    FR = lambda i: 1 + i
    BR = lambda i: 2 + segs + i

    verts = [(0.0, 0.0, 0.0)]
    for a in angles:
        verts.append((R * math.cos(a), 0.0, R * math.sin(a)))
    verts.append((0.0, T, 0.0))
    for a in angles:
        verts.append((R * math.cos(a), T, R * math.sin(a)))

    faces = []
    for i in range(segs):
        j = (i + 1) % segs
        faces.append((FC, FR(i), FR(j)))            # front, normal -Y -> runtime +Z
    for i in range(segs):
        j = (i + 1) % segs
        faces.append((BC, BR(j), BR(i)))            # back, normal +Y -> runtime -Z
    for i in range(segs):
        j = (i + 1) % segs
        faces.append((FR(i), BR(i), BR(j), FR(j)))  # rim, outward radial normals

    mesh = bpy.data.meshes.new("MESH-BASILICA-ROSE-DISC")
    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)

    # Planar UV 0..1 from the XZ disc plane: u = 0.5 + 0.5*x/R, v = 0.5 + 0.5*z/R.
    # The front face is a direct (non-mirrored) roundel; the top (+Z in Blender,
    # +Y in glTF) maps to the top of the image (v_blender=1 -> v_gltf=0).
    uv_of_vertex = {FC: (0.5, 0.5), BC: (0.5, 0.5)}
    for i, a in enumerate(angles):
        uv = (0.5 + 0.5 * math.cos(a), 0.5 + 0.5 * math.sin(a))
        uv_of_vertex[FR(i)] = uv
        uv_of_vertex[BR(i)] = uv

    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            uv_layer.data[li].uv = uv_of_vertex[vi]
        poly.use_smooth = False

    mesh.materials.append(material)

    col = new_collection(COLLECTION)
    obj = bpy.data.objects.new(OBJECT_NAME, mesh)
    col.objects.link(obj)
    obj.location = (0.0, 0.0, 0.0)
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)

    obj["asset"] = ASSET
    obj["decal_radius_m"] = DISC_RADIUS
    obj["facing"] = "+Z in glTF/Three.js (authored XZ/-Y in Blender)"
    obj["opacity"] = "opaque"
    obj["texture_maps"] = "baseColorTexture (basilica_rose) + emissiveTexture (basilica_rose_emissive)"
    return obj


def build_torus(name, major, minor, y_center, material, col,
                major_seg=72, minor_seg=10, smooth=True):
    """Torus lying in the XZ plane with its axis along Y (preview context only)."""
    verts = []
    for i in range(major_seg):
        a = 2.0 * math.pi * i / major_seg
        ca, sa = math.cos(a), math.sin(a)
        for j in range(minor_seg):
            b = 2.0 * math.pi * j / minor_seg
            rr = major + minor * math.cos(b)
            verts.append((rr * ca, y_center + minor * math.sin(b), rr * sa))
    faces = []
    for i in range(major_seg):
        i2 = (i + 1) % major_seg
        for j in range(minor_seg):
            j2 = (j + 1) % minor_seg
            faces.append((i * minor_seg + j, i2 * minor_seg + j,
                          i2 * minor_seg + j2, i * minor_seg + j2))
    mesh = bpy.data.meshes.new("MESH-" + name)
    mesh.from_pydata(verts, [], faces)
    mesh.update(calc_edges=True)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    return obj


def build_wall(material, col):
    """Closed rectangular wall slab; front face at y = WALL_FRONT_Y facing -Y."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= WALL_WIDTH
        v.co.y = v.co.y * WALL_DEPTH + (WALL_FRONT_Y + WALL_DEPTH * 0.5)
        v.co.z *= WALL_HEIGHT
    mesh = bpy.data.meshes.new("MESH-STUDIO-WALL")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh.materials.append(material)
    obj = bpy.data.objects.new("STUDIO-WALL-SLATE", mesh)
    col.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# Preview studio (never exported)
# ---------------------------------------------------------------------------

def setup_studio(scene, decal_mat):
    col = new_collection(STUDIO_COLLECTION)

    wall = build_wall(make_wall_material(), col)
    stone = build_torus("STUDIO-STONE-MOULDING", STONE_MAJOR, STONE_MINOR,
                        y_center=WALL_FRONT_Y, material=make_stone_material(), col=col)
    brass = build_torus("STUDIO-BRASS-RING", BRASS_MAJOR, BRASS_MINOR,
                        y_center=0.012, material=make_brass_material(), col=col)

    world = bpy.data.worlds.new("ROSE-World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.007, 0.010, 0.014, 1.0)
        bg.inputs["Strength"].default_value = 0.35

    def area(name, loc, energy, color, size, shadow, target=(0.0, 0.0, 0.0)):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.color = color
        data.shape = "DISK"
        data.size = size
        data.use_shadow = shadow
        obj = bpy.data.objects.new(name, data)
        col.objects.link(obj)
        obj.location = loc
        look_at(obj, target)
        return obj

    lights = {
        # warm stone key, upper left front
        "key": area("STUDIO-ROSE-Key", (-3.6, -4.4, 3.8), 340.0, (1.0, 0.80, 0.58), 3.0, True,
                    target=(0.0, 0.05, 0.15)),
        # cool slate fill from the right, low
        "fill": area("STUDIO-ROSE-Fill", (3.8, -3.6, 0.5), 90.0, (0.52, 0.66, 1.0), 3.2, False,
                     target=(0.0, 0.05, 0.0)),
        # soft top kicker for the stone moulding
        "top": area("STUDIO-ROSE-Top", (0.2, -1.6, 4.6), 60.0, (0.85, 0.90, 1.0), 2.4, False,
                    target=(0.0, 0.05, 0.9)),
    }
    # Warm/pink spill from the glass onto the brass ring and the wall (no shadows).
    pdata = bpy.data.lights.new("STUDIO-ROSE-GlassSpill", "POINT")
    pdata.energy = 26.0
    pdata.color = (1.0, 0.50, 0.42)
    pdata.shadow_soft_size = 0.35
    pdata.use_shadow = False
    pobj = bpy.data.objects.new("STUDIO-ROSE-GlassSpill", pdata)
    col.objects.link(pobj)
    pobj.location = (0.0, -0.75, 0.0)
    lights["glass_spill"] = pobj

    cam_data = bpy.data.cameras.new("STUDIO-ROSE-Camera")
    cam_data.lens = CAMERA_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.05
    cam_data.clip_end = 120.0
    cam = bpy.data.objects.new("STUDIO-ROSE-Camera", cam_data)
    col.objects.link(cam)
    scene.camera = cam

    return {"col": col, "lights": lights, "cam": cam, "wall": wall,
            "stone": stone, "brass": brass}


def setup_glow(scene):
    try:
        ng = bpy.data.node_groups.new("ROSE_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 0.85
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


def fit_view(points, direction, lens, res, margin=1.08, iters=50):
    """Solve camera distance/look for a deterministic framing from projected points."""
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
    """Project every fit point; return worst |NDC| (must be <= 1.0) and behind count."""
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
    return [round(v, 5) for v in lo], [round(v, 5) for v in hi]


# ---------------------------------------------------------------------------
# GLB inspection (parse the real file, not Blender state)
# ---------------------------------------------------------------------------

_CT = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
_NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}


def _read_accessor(doc, bin_data, idx):
    acc = doc["accessors"][idx]
    bv = doc["bufferViews"][acc["bufferView"]]
    fmt, size = _CT[acc["componentType"]]
    n = _NC[acc["type"]]
    base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = bv.get("byteStride", 0) or (size * n)
    out = []
    for i in range(acc["count"]):
        vals = struct.unpack_from("<" + fmt * n, bin_data, base + i * stride)
        out.append(vals[0] if n == 1 else tuple(vals))
    return out


def _apply_trs(p, t, q, s):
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


def _jpeg_png_dims(b: bytes):
    if b[:8] == b"\x89PNG\r\n\x1a\n" and len(b) >= 24:
        return struct.unpack_from(">II", b, 16)
    if b[:2] == b"\xff\xd8":
        i = 2
        n = len(b)
        while i + 9 < n:
            if b[i] != 0xFF:
                i += 1
                continue
            m = b[i + 1]
            if m in (0xD8, 0x01) or 0xD0 <= m <= 0xD7:
                i += 2
                continue
            ln = struct.unpack_from(">H", b, i + 2)[0]
            if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack_from(">HH", b, i + 5)
                return w, h
            i += 2 + ln
    return None


def inspect_glb(path: Path):
    """Parse the actual GLB container: JSON chunk + BIN chunk, images, textures, materials, geometry."""
    data = path.read_bytes()
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF":
        raise ValueError("not a GLB: %s" % path)
    jlen, jtype = struct.unpack_from("<II", data, 12)
    if jtype != 0x4E4F534A:
        raise ValueError("first chunk is not JSON")
    doc = json.loads(data[20:20 + jlen].decode("utf-8"))
    off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, off)
    if btype != 0x004E4942:
        raise ValueError("second chunk is not BIN")
    bin_data = data[off + 8: off + 8 + blen]

    views = doc.get("bufferViews") or []
    images = []
    for i, img in enumerate(doc.get("images") or []):
        entry = {"index": i, "name": img.get("name"), "mimeType": img.get("mimeType")}
        if "bufferView" in img:
            bv = views[img["bufferView"]]
            st = bv.get("byteOffset", 0)
            raw = bin_data[st:st + bv["byteLength"]]
            dims = _jpeg_png_dims(raw)
            entry.update({
                "embedded": True, "bytes": len(raw),
                "sha256": hashlib.sha256(raw).hexdigest(),
                "width": dims[0] if dims else None,
                "height": dims[1] if dims else None,
            })
        else:
            entry.update({"embedded": False, "uri": img.get("uri")})
        images.append(entry)

    textures = [{"index": i, "source": t.get("source"), "sampler": t.get("sampler", None)}
                for i, t in enumerate(doc.get("textures") or [])]

    materials = []
    for mat in doc.get("materials") or []:
        pbr = mat.get("pbrMetallicRoughness") or {}
        materials.append({
            "name": mat.get("name"),
            "baseColorTexture": (pbr.get("baseColorTexture") or {}).get("index"),
            "baseColorFactor": pbr.get("baseColorFactor"),
            "metallicFactor": pbr.get("metallicFactor", 1.0),
            "roughnessFactor": pbr.get("roughnessFactor", 1.0),
            "emissiveTexture": (mat.get("emissiveTexture") or {}).get("index"),
            "emissiveFactor": mat.get("emissiveFactor"),
            "alphaMode": mat.get("alphaMode", "OPAQUE"),
            "doubleSided": bool(mat.get("doubleSided", False)),
            "extensions": mat.get("extensions") or {},
        })
    samplers = doc.get("samplers") or []

    nodes = doc.get("nodes") or []
    meshes = doc.get("meshes") or []
    accessors = doc.get("accessors") or []

    all_pos = []
    all_nrm = []
    all_uv = []
    tris = 0
    verts = 0
    face_accum = {"front(+Z)": 0, "back(-Z)": 0, "rim": 0}
    face_area = {"front(+Z)": 0.0, "back(-Z)": 0.0, "rim": 0.0}
    face_nsum = {"front(+Z)": [0.0, 0.0, 0.0], "back(-Z)": [0.0, 0.0, 0.0], "rim": [0.0, 0.0, 0.0]}
    prim_count = 0
    for node in nodes:
        if "mesh" not in node:
            continue
        t = node.get("translation", [0.0, 0.0, 0.0])
        q = node.get("rotation", [0.0, 0.0, 0.0, 1.0])
        sc = node.get("scale", [1.0, 1.0, 1.0])
        for prim in meshes[node["mesh"]].get("primitives", []):
            prim_count += 1
            attrs = prim.get("attributes", {})
            pos = _read_accessor(doc, bin_data, attrs["POSITION"])
            pos = [_apply_trs(p, t, q, sc) for p in pos]
            nrm = _read_accessor(doc, bin_data, attrs["NORMAL"]) if "NORMAL" in attrs else None
            uv = _read_accessor(doc, bin_data, attrs["TEXCOORD_0"]) if "TEXCOORD_0" in attrs else None
            if "indices" in prim:
                idx = _read_accessor(doc, bin_data, prim["indices"])
            else:
                idx = list(range(len(pos)))
            verts += len(pos)
            all_pos.extend(pos)
            if nrm:
                all_nrm.extend(nrm)
            if uv:
                all_uv.extend(uv)
            for k in range(0, len(idx) - 2, 3):
                a, b, c = pos[idx[k]], pos[idx[k + 1]], pos[idx[k + 2]]
                e1 = (b[0] - a[0], b[1] - a[1], b[2] - a[2])
                e2 = (c[0] - a[0], c[1] - a[1], c[2] - a[2])
                cr = (e1[1] * e2[2] - e1[2] * e2[1],
                      e1[2] * e2[0] - e1[0] * e2[2],
                      e1[0] * e2[1] - e1[1] * e2[0])
                area = 0.5 * math.sqrt(cr[0] ** 2 + cr[1] ** 2 + cr[2] ** 2)
                cz = (a[2] + b[2] + c[2]) / 3.0
                key = "front(+Z)" if cz > -DISC_THICKNESS * 0.5 else "back(-Z)"
                # relabel by normal direction to be explicit:
                if abs(cr[2]) < 1e-9:
                    key = "rim"
                face_accum[key] += 1
                face_area[key] += area
                face_nsum[key][0] += cr[0]
                face_nsum[key][1] += cr[1]
                face_nsum[key][2] += cr[2]
                tris += 1

    def _mean_normal(key):
        s = face_nsum[key]
        L = math.sqrt(sum(v * v for v in s))
        if L < 1e-12:
            return None
        return [round(s[0] / L, 5), round(s[1] / L, 5), round(s[2] / L, 5)]

    lo = [round(min(p[i] for p in all_pos), 5) for i in range(3)] if all_pos else None
    hi = [round(max(p[i] for p in all_pos), 5) for i in range(3)] if all_pos else None
    uv_lo = [round(min(u[i] for u in all_uv), 5) for i in range(2)] if all_uv else None
    uv_hi = [round(max(u[i] for u in all_uv), 5) for i in range(2)] if all_uv else None

    # UV anchors: top vertex (+Y in glTF) and right vertex (+X in glTF)
    top_uv = right_uv = None
    if all_pos and all_uv and len(all_pos) == len(all_uv):
        ti = max(range(len(all_pos)), key=lambda i: all_pos[i][1])
        ri = max(range(len(all_pos)), key=lambda i: all_pos[i][0])
        top_uv = [round(v, 4) for v in all_uv[ti]]
        right_uv = [round(v, 4) for v in all_uv[ri]]

    return {
        "glbVersion": version,
        "generator": doc.get("asset", {}).get("generator"),
        "declaredLength": length,
        "actualFileBytes": len(data),
        "jsonChunkBytes": jlen,
        "binChunkBytes": blen,
        "nodes": len(nodes),
        "meshNodes": sum(1 for n in nodes if "mesh" in n),
        "nodeNames": [n.get("name") for n in nodes],
        "nodeTransforms": [
            {"name": n.get("name"), "translation": n.get("translation"),
             "rotation": n.get("rotation"), "scale": n.get("scale")}
            for n in nodes
        ],
        "meshes": len(meshes),
        "primitives": prim_count,
        "materials": materials,
        "materialCount": len(materials),
        "images": images,
        "imageCount": len(images),
        "textures": textures,
        "textureCount": len(textures),
        "samplers": samplers,
        "triangles": tris,
        "vertices": verts,
        "extensionsUsed": doc.get("extensionsUsed") or [],
        "extensionsRequired": doc.get("extensionsRequired") or [],
        "cameras": len(doc.get("cameras") or []),
        "animations": len(doc.get("animations") or []),
        "skins": len(doc.get("skins") or []),
        "worldBoundsYUp": {"min": lo, "max": hi},
        "worldBoundsNote": "computed from POSITION accessors + node TRS; glTF Y-up = Three.js coordinates",
        "uvRange": {"min": uv_lo, "max": uv_hi},
        "uvAnchors": {
            "topVertex(+Y)": top_uv, "rightVertex(+X)": right_uv,
            "expect": "top -> u~0.5, v~0.0 (image top); right -> u~1.0, v~0.5",
        },
        "faceStats": {
            k: {"triangles": face_accum[k], "areaM2": round(face_area[k], 5),
                "meanNormal": _mean_normal(k)}
            for k in face_accum
        },
        "faceStatsNote": "front(+Z) mean normal must be [0,0,1]; back(-Z) [0,0,-1]; "
                         "front area must equal pi*1.02^2 = 3.2687 m2",
    }


# ---------------------------------------------------------------------------
# Audit (workflow.audit via the injected DSH Blender kernel)
# ---------------------------------------------------------------------------

def maybe_run_audit(decal_obj, studio_objs):
    K = globals().get("K")
    if K is None:
        return {"available": False, "reason": "no DSH Blender kernel in this process"}
    try:
        api = K.api("workflow.audit")
        mesh_result = api.call("mesh", {"objects": [decal_obj.name], "self_intersect": True})
        mesh_brief = {
            key: mesh_result.get(key)
            for key in ("ok", "state", "verdict", "clean", "reason", "totals", "analysis", "note", "hint")
            if key in mesh_result
        }
        mesh_brief["objects"] = [
            {key: obj.get(key) for key in
             ("name", "state", "closed", "normals_state", "boundary_edges", "nonmanifold_edges",
              "degenerate_faces", "self_intersections", "signed_volume", "verts", "faces", "tris")
             if key in obj}
            for obj in (mesh_result.get("objects") or [])
        ]
        scene_result = api.call("scene", {"summary_only": True, "self_intersect": True})
        scene_brief = {
            key: scene_result.get(key)
            for key in ("ok", "state", "verdict", "clean", "reason", "totals", "note", "count",
                        "self_intersections_analyzed")
            if key in scene_result
        }
        scene_brief["worst"] = (scene_result.get("worst") or [])[:10]
        return {"available": True, "api": "K.api('workflow.audit')", "mesh": mesh_brief, "scene": scene_brief}
    except Exception as exc:  # pragma: no cover - audit is optional
        return {"available": False, "reason": "%s: %s" % (type(exc).__name__, exc)}


# ---------------------------------------------------------------------------
# Export helpers
# ---------------------------------------------------------------------------

def select_only(objects):
    for obj in bpy.context.view_layer.objects:
        try:
            obj.select_set(False)
        except Exception:
            pass
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0] if objects else None


def export_glb(objects, path: Path):
    select_only(objects)
    props = set(p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties)
    kwargs = dict(
        filepath=str(path),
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
        export_image_format="AUTO",
        export_image_quality=90,
        export_jpeg_quality=90,
        export_unused_images=False,
    )
    kwargs = {k: v for k, v in kwargs.items() if k in props}
    bpy.ops.export_scene.gltf(**kwargs)
    for obj in bpy.context.view_layer.objects:
        try:
            obj.select_set(False)
        except Exception:
            pass


def strip_png_text_chunks(path: Path):
    """Drop Blender's render-date tEXt chunks; IDAT pixels are kept verbatim."""
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        return 0
    out = bytearray(data[:8])
    i, n, dropped = 8, len(data), 0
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
        path.write_bytes(bytes(out))
    return dropped


def compute_manifest_summary_checks(chk):
    """Cross-checks against the frozen spec; returns list of failure strings."""
    fails = []
    pos = chk["worldBoundsYUp"]
    if pos["min"] is None:
        fails.append("no positions")
        return fails
    for want, got in ((round(-DISC_RADIUS, 5), pos["min"][0]), (round(DISC_RADIUS, 5), pos["max"][0]),
                      (round(-DISC_RADIUS, 5), pos["min"][1]), (round(DISC_RADIUS, 5), pos["max"][1]),
                      (round(-DISC_THICKNESS, 5), pos["min"][2]), (0.0, pos["max"][2])):
        if abs(want - got) > 2e-4:
            fails.append("bbox %.5f != %.5f" % (got, want))
    fs = chk["faceStats"]
    if fs["front(+Z)"]["meanNormal"] != [0.0, 0.0, 1.0]:
        fails.append("front normal %r" % (fs["front(+Z)"]["meanNormal"],))
    if fs["back(-Z)"]["meanNormal"] != [0.0, 0.0, -1.0]:
        fails.append("back normal %r" % (fs["back(-Z)"]["meanNormal"],))
    if abs(fs["front(+Z)"]["areaM2"] - math.pi * DISC_RADIUS ** 2) > 0.01:
        fails.append("front area %r" % fs["front(+Z)"]["areaM2"])
    if chk["triangles"] != DISC_SEGMENTS * 4:
        fails.append("triangles %d != %d" % (chk["triangles"], DISC_SEGMENTS * 4))
    if chk["imageCount"] < 1 or chk["textureCount"] < 1:
        fails.append("images/textures missing")
    mat = (chk["materials"] or [{}])[0]
    if mat.get("baseColorTexture") is None:
        fails.append("no baseColorTexture")
    if mat.get("emissiveTexture") is None:
        fails.append("no emissiveTexture")
    if mat.get("alphaMode", "OPAQUE") != "OPAQUE":
        fails.append("alphaMode %r" % mat.get("alphaMode"))
    if mat.get("doubleSided"):
        fails.append("doubleSided true")
    ta = chk["uvAnchors"]
    if ta["topVertex(+Y)"] is None or abs(ta["topVertex(+Y)"][1]) > 0.02:
        fails.append("top UV %r" % (ta["topVertex(+Y)"],))
    if ta["rightVertex(+X)"] is None or abs(ta["rightVertex(+X)"][0] - 1.0) > 0.02:
        fails.append("right UV %r" % (ta["rightVertex(+X)"],))
    return fails


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    started = time.time()
    scene = reset_scene()
    print("ROSE_START", "draft=" + str(DRAFT), "preview=" + str(PREVIEW_SIZE),
          "samples=" + str(EEVEE_SAMPLES), "blender=" + bpy.app.version_string)

    # ---- build the decal ---------------------------------------------------
    decal_mat, img_base, img_em = make_decal_material()
    decal = build_disc(decal_mat)
    bpy.context.view_layer.update()

    verts = len(decal.data.vertices)
    polys = len(decal.data.polygons)
    tris = sum(max(0, len(p.vertices) - 2) for p in decal.data.polygons)
    lo, hi = object_bounds([decal])
    print("DECAL_STATS", json.dumps({
        "object": decal.name, "verts": verts, "polys": polys, "tris": tris,
        "boundsBlenderZUp": {"min": lo, "max": hi},
        "materials": [m.name for m in decal.data.materials],
        "uvLayers": [u.name for u in decal.data.uv_layers],
    }))
    assert abs(lo[0] + DISC_RADIUS) < 1e-4 and abs(hi[0] - DISC_RADIUS) < 1e-4
    assert abs(lo[2] + DISC_RADIUS) < 1e-4 and abs(hi[2] - DISC_RADIUS) < 1e-4
    assert abs(hi[1] - DISC_THICKNESS) < 1e-4 and abs(lo[1]) < 1e-4
    assert tris == DISC_SEGMENTS * 4, tris

    # ---- preview studio (not part of the export) --------------------------
    studio = setup_studio(scene, decal_mat)
    bpy.context.view_layer.update()
    glow_ok = setup_glow(scene)
    print("GLOW_ENABLED", glow_ok)

    fit_objs = [decal, studio["brass"], studio["stone"]]
    fit_pts = world_points(fit_objs)
    cam = studio["cam"]
    cam_loc, look = fit_view(fit_pts, CAMERA_DIRECTION, CAMERA_LENS,
                             (PREVIEW_SIZE, PREVIEW_SIZE), margin=CAMERA_MARGIN)
    cam.data.lens = CAMERA_LENS
    cam.location = cam_loc
    look_at(cam, look)
    worst, behind = verify_framing(cam, fit_pts, (PREVIEW_SIZE, PREVIEW_SIZE))
    print("CAMERA_FIT", "dist=%.3f" % (cam_loc - look).length,
          "worst_ndc=%.3f" % worst, "behind=%d" % behind)
    if behind != 0 or worst > 1.0:
        raise RuntimeError("camera framing failed: worst=%.3f behind=%d" % (worst, behind))

    # ---- audit (disc + studio scene) --------------------------------------
    audit = maybe_run_audit(decal, list(studio["col"].objects))
    if audit.get("available"):
        mb = audit["mesh"]
        print("AUDIT_MESH", mb.get("state"), "clean=" + str(mb.get("clean")),
              json.dumps(mb.get("totals", {})))
        for obj in mb.get("objects", []):
            print("AUDIT_MESH_OBJECT", json.dumps(obj))
        sb = audit.get("scene") or {}
        print("AUDIT_SCENE", sb.get("state"), "clean=" + str(sb.get("clean")),
              json.dumps(sb.get("totals", {})))
    else:
        print("AUDIT_UNAVAILABLE", audit.get("reason"))
        sb = {}

    # ---- export the runtime GLB (disc only) -------------------------------
    glb_path = ROOT / GLB_REL
    export_glb([decal], glb_path)
    if not glb_path.exists() or glb_path.stat().st_size < 1024:
        raise RuntimeError("GLB export failed: %s" % glb_path)
    chk = inspect_glb(glb_path)
    glb_sha, glb_bytes = sha256_file(glb_path)
    print("EXPORTED", str(glb_path), glb_bytes, glb_sha,
          "tris=" + str(chk["triangles"]), "nodes=" + str(chk["nodes"]),
          "images=" + str(chk["imageCount"]), "textures=" + str(chk["textureCount"]))
    print("GLB_MATERIAL", json.dumps(chk["materials"]))
    print("GLB_IMAGES", json.dumps(chk["images"]))
    print("GLB_BOUNDS", json.dumps(chk["worldBoundsYUp"]), "uv=" + json.dumps(chk["uvRange"]),
          "anchors=" + json.dumps(chk["uvAnchors"]))
    fails = compute_manifest_summary_checks(chk)
    if fails:
        raise RuntimeError("GLB checks failed: " + "; ".join(fails))
    if glb_bytes > 1_500_000:
        raise RuntimeError("GLB over 1.5 MB budget: %d bytes" % glb_bytes)

    # ---- 1200 px preview render -------------------------------------------
    preview_path = ROOT / PREVIEW_REL
    scene.render.filepath = str(preview_path)
    bpy.ops.render.render(write_still=True)
    if not preview_path.exists() or preview_path.stat().st_size < 1024:
        raise RuntimeError("preview render failed: %s" % preview_path)
    dropped = strip_png_text_chunks(preview_path)
    print("PNG_TEXT_METADATA_DROPPED", dropped)
    p_sha, p_bytes = sha256_file(preview_path)
    print("RENDERED", str(preview_path), p_bytes)

    # ---- save editable .blend (pack the textures so it opens self-contained) ----
    for img in (img_base, img_em):
        try:
            img.pack()
        except Exception as exc:  # pragma: no cover
            print("PACK_FALLBACK", img.name, type(exc).__name__, str(exc)[:160])
    blend_path = ROOT / BLEND_REL
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    b_sha, b_bytes = sha256_file(blend_path)
    print("BLEND_SAVED", str(blend_path), b_bytes)

    # ---- manifest ----------------------------------------------------------
    bm_root = ROOT
    tsrc_sha, tsrc_bytes = sha256_file(bm_root / TEXTURE_MANIFEST_REL)
    tex_sha, tex_bytes = sha256_file(bm_root / ROSE_TEX_REL)
    em_sha, em_bytes = sha256_file(bm_root / ROSE_EMISSIVE_REL)
    gen_sha, gen_bytes = sha256_file(Path(__file__))
    builder_sha, builder_bytes = sha256_file(bm_root / TEX_REL / "build_textures.py")

    mat0 = chk["materials"][0]
    imgs = chk["images"]
    base_img = next((i for i in imgs if "rose" in (i.get("name") or "").lower()
                     and "emissive" not in (i.get("name") or "").lower()), imgs[0] if imgs else None)
    em_img = next((i for i in imgs if "emissive" in (i.get("name") or "").lower()), None)

    rebuild_tool = (
        "blender_run(action='submit', kind='headless', "
        "script_file='scripts/blender/basilica_rose_window.py', "
        "preload='workflow.audit', workdir='<repo>', outdir='artifacts/blender-rose-window')"
    )

    manifest = {
        "assetFamily": "world_texture_decals",
        "asset": ASSET,
        "title": TITLE,
        "wave": 5,
        "firstTexturePass": True,
        "generator": "scripts/blender/basilica_rose_window.py",
        "generatorSha256": gen_sha,
        "textureBuilder": "scripts/blender/textures/build_textures.py",
        "textureBuilderSha256": builder_sha,
        "textureSourcesManifest": file_record(TEXTURE_MANIFEST_REL),
        "blender": bpy.app.version_string,
        "units": "metres",
        "coordinateSystem": {
            "authoring": "Blender Z-up; the disc is authored in the XZ plane facing -Y, front face at y=0, "
                         "backing to y=+0.004; origin at the centre of the front face; scale 1 BU = 1 m",
            "runtime": "glTF/Three.js Y-up: Blender (x, y, z) -> glTF (x, z, -y). The disc lies in the XY plane "
                       "with front face at local z=0 and normal +Z; backing z=-0.004; +Y is image-up",
            "facing": "+Z (front), -Z (backing); upright +Y",
            "handednessNote": "UVs are non-mirrored: the +Y top of the disc maps to image top (v_gltf=0), "
                              "+X maps to image right (u=1).",
        },
        "geometry": {
            "object": OBJECT_NAME,
            "collection": COLLECTION,
            "factoryMeshName": "MESH-BASILICA-ROSE-DISC",
            "shape": "closed thin cylinder (triangle-fan front + triangle-fan back + quad rim), flat shaded",
            "radiusM": DISC_RADIUS,
            "diameterM": round(2 * DISC_RADIUS, 4),
            "thicknessM": DISC_THICKNESS,
            "segments": DISC_SEGMENTS,
            "vertices": verts,
            "glbVertices": chk["vertices"],
            "vertexCountNote": "130 unique Blender vertices; glTF splits the UV/normal seams so the GLB "
                               "POSITION accessor/indices reference 386 split vertices for 256 triangles",
            "polygons": polys,
            "polygonsNote": "192 Blender polygons = 64 front tris + 64 back tris + 64 rim quads (256 tris after triangulation)",
            "triangles": tris,
            "materialSlots": 1,
            "materials": [MATERIAL_NAME],
            "boundsBlenderZUp": {"min": lo, "max": hi},
            "boundsGltfYUp": chk["worldBoundsYUp"],
            "uv": "single UVMap, planar 0..1 over the disc (u=0.5+0.5*x/R, v=0.5+0.5*z/R in authoring space)",
            "whyClosed": "A 4 mm backing closes the shell so workflow.audit mesh/scene can pass "
                         "(0 boundary edges, outward normals, 0 self intersections). A single open card "
                         "would report 64 boundary edges by design. The backing is invisible from the "
                         "front and sits 0.004 m behind the decal plane.",
            "noRingOrSpokes": "No brass ring, spokes, backing plate or frame geometry is included: the world "
                              "already owns the brass ring (radius 1.15 m) and spokes. The GLB is just the glass disc.",
        },
        "textureMaps": {
            "baseColorTexture": {
                "path": ROSE_TEX_REL, "width": 768, "height": 768, "format": "JPEG (sRGB, RGB, no alpha)",
                "bytes": tex_bytes, "sha256": tex_sha,
                "embeddedInGlb": base_img, "textureIndex": mat0.get("baseColorTexture"),
            },
            "emissiveTexture": {
                "path": ROSE_EMISSIVE_REL, "width": 768, "height": 768, "format": "JPEG (sRGB, RGB, no alpha)",
                "bytes": em_bytes, "sha256": em_sha,
                "embeddedInGlb": em_img, "textureIndex": mat0.get("emissiveTexture"),
                "derivation": "warm glass-only mask derived from basilica_rose.jpg by build_textures.py "
                              "(luminance gate + R-G warmth gate); not a second source crop",
            },
            "embeddedImages": imgs,
            "imageCountParsedFromGlb": chk["imageCount"],
            "textureCountParsedFromGlb": chk["textureCount"],
            "samplers": chk["samplers"],
            "sourceCrop": {
                "source": "src/assets/images/lore_doctrine_basilica_1796066279679.jpg",
                "plate": "LIII", "title": "Basilica of Precedent",
                "cropRectPx": {"left": 856, "top": 95, "right": 990, "bottom": 229, "width": 134, "height": 134,
                               "note": "PIL box, right/bottom exclusive, 1376x768 plate; centre ~(923,162), radius ~67 px"},
                "output": ROSE_TEX_REL, "outputSize": [768, 768],
                "provenanceManifest": TEXTURE_MANIFEST_REL,
            },
        },
        "material": {
            "name": MATERIAL_NAME,
            "gltfName": mat0.get("name"),
            "workflow": "Principled BSDF -> glTF pbrMetallicRoughness + emissive",
            "baseColorTextureIndex": mat0.get("baseColorTexture"),
            "baseColorFactor": mat0.get("baseColorFactor") or [1.0, 1.0, 1.0, 1.0],
            "emissiveTextureIndex": mat0.get("emissiveTexture"),
            "emissiveFactor": mat0.get("emissiveFactor"),
            "emissiveStrength": EMISSION_STRENGTH,
            "metallicFactor": mat0.get("metallicFactor"),
            "roughnessFactor": mat0.get("roughnessFactor"),
            "alphaMode": mat0.get("alphaMode"),
            "doubleSided": mat0.get("doubleSided"),
            "extensions": mat0.get("extensions"),
            "opaque": True,
            "alphaNote": "OPAQUE: the crop is a full-bleed JPEG roundel including dark glass, tracery and stone "
                         "ring; there is no alpha channel / alphaTest. Do not enable transparent blending.",
            "emissiveNote": "The glass-only emissive map keeps the tracery dark; effective emissive multiplier "
                            "is 0.9 (emissiveFactor [0.9,0.9,0.9] * emissiveTexture, emissiveIntensity 1.0 when "
                            "GLTFLoader reads it). If you override emissive to white, set emissiveIntensity ~0.9; "
                            "ideal range 0.5..1.0.",
            "blenderEmissionStrength": EMISSION_STRENGTH,
            "roughnessNote": "0.45 dry-glass/matte choice to avoid a hot specular spot on the opaque decal; "
                             "adjust in the loader if the world lighting calls for it.",
        },
        "glb": {
            "path": GLB_REL,
            "bytes": glb_bytes,
            "sha256": glb_sha,
            "md5": md5_file(ROOT / GLB_REL),
            "budgetBytes": 1_500_000,
            "underBudget": glb_bytes <= 1_500_000,
            "check": chk,
        },
        "preview": {
            "path": PREVIEW_REL,
            "width": PREVIEW_SIZE,
            "height": PREVIEW_SIZE,
            "bytes": p_bytes,
            "sha256": p_sha,
            "md5": md5_file(ROOT / PREVIEW_REL),
            "renderer": "Blender EEVEE, %d samples, AgX Medium High Contrast, exposure 0.25, "
                        "Fog Glow compositor bloom (threshold 0.85, size 7, strength 0.22)" % EEVEE_SAMPLES,
            "camera": {"direction": list(CAMERA_DIRECTION), "lensMm": CAMERA_LENS,
                       "fieldOfView": "perspective, 36 mm sensor", "worstNdc": round(worst, 4),
                       "distance": round((cam_loc - look).length, 4)},
            "contents": "decal disc (r=1.02) mounted 5 cm in front of a dark slate brick wall; "
                        "preview-only brass torus ring at r=1.15 (echo of the world ring); preview-only "
                        "stone moulding torus at r=1.34; warm key + cool fill + pink glass spill; bloom",
            "studioOnlyObjectsNOTInGlb": [
                "STUDIO-WALL-SLATE (10 x 9 m dark slate brick wall slab, closed)",
                "STUDIO-BRASS-RING (torus major 1.15, minor 0.032)",
                "STUDIO-STONE-MOULDING (torus major 1.34, minor 0.10)",
                "STUDIO-ROSE-Key / Fill / Top / GlassSpill lights",
                "STUDIO-ROSE-Camera",
                "ROSE_REVIEW_GLOW compositor node group",
            ],
            "warning": "The brass ring, stone moulding, wall, lights and bloom are preview staging only and are "
                       "NOT exported. The preview is not an in-world screenshot.",
        },
        "placement": {
            "intended": "Basilica of Precedent apse rose window (world scene)",
            "worldPosition": list(PLACEMENT_POSITION),
            "rotationEulerXYZ": list(PLACEMENT_ROTATION_EULER),
            "rotationUnit": "radians",
            "quaternionXYZW": [0.0, 0.0, 0.0, 1.0],
            "scale": list(PLACEMENT_SCALE),
            "radiusM": DISC_RADIUS,
            "diameterM": round(2 * DISC_RADIUS, 4),
            "existingBrassRingRadiusM": EXISTING_BRASS_RING_RADIUS,
            "apseWallWorldZ": APSE_WALL_WORLD_Z,
            "decalWorldZ": PLACEMENT_POSITION[2],
            "gapToWallM": round(APSE_WALL_WORLD_Z - PLACEMENT_POSITION[2], 3),
            "positioning": "The disc's local origin is the centre of its FRONT face on the local z=0 plane; "
                           "the 4 mm backing goes to local z=-0.004 (toward the wall). Because the GLB is "
                           "already authored facing +Z with +Y up, load it at the world position with NO "
                           "rotation and NO scale change: position.set(-10.2, 2.75, -6.66); rotation (0,0,0); "
                           "scale 1.",
            "facing": "+Z toward the nave / viewer",
            "wallClearance": "The apse wall plane is at world z ~ -6.70 (local z -3.2 inside councilCenter "
                             "(-10.2, 0, -3.5)); at z=-6.66 the decal is 0.04 m in front. With the 4 mm "
                             "backing, the rear of the shell sits at world z=-6.664, i.e. 0.036 m clear of "
                             "the wall. No z-fighting is expected; if the wall is actually further forward, "
                             "re-check the clearance rather than enabling polygonOffset.",
            "rotationNote": "No rotation is needed. If you mount the GLB inside a parent that is itself "
                            "identity (the usual case for gltf.scene), add gltf.scene as-is. Do NOT apply a "
                            "further X rotation: the Y-up conversion has already put the disc in the XY plane.",
            "opacity": "opaque; glTF alphaMode OPAQUE, doubleSided false (front face rendered, backing culled)",
            "renderHints": "Default opaque pass. depthWrite=true, depthTest=true, transparent=false, "
                           "alphaTest=0. Material is MeshStandardMaterial after GLTFLoader: map=basilica_rose "
                           "(sRGB), emissiveMap=basilica_rose_emissive (sRGB), emissive=(0.9,0.9,0.9), "
                           "emissiveIntensity=1.0, roughness=0.45, metalness=0.0, side=FrontSide. "
                           "If cloning the material, copy these and keep both maps' colorSpace = SRGBColorSpace.",
            "disposal": "On unmount traverse the loaded root, dispose geometry, material, material.map and "
                        "material.emissiveMap (two distinct 768x768 textures) in addition to the material.",
            "exampleThree": [
                "const gltf = await new GLTFLoader().loadAsync('/models/basilica_rose_window.glb');",
                "const decal = gltf.scene.getObjectByName('GEO-BASILICA-ROSE-DISC');",
                "decal.position.set(-10.2, 2.75, -6.66); // rotation 0, scale 1",
                "worldGroup.add(gltf.scene); // gltf.scene is identity; the disc mesh is its only child",
                "// optional dial: decal.material.emissiveIntensity = 0.7..1.0 (current effective value 0.9)",
            ],
            "replaces": "the world's old cyan rose glow/spokes composition at this spot (lead wires this; "
                        "nothing in app source was modified in this pass)",
        },
        "audit": audit,
        "auditSummary": {
            "meshVerdict": (audit.get("mesh") or {}).get("state") if audit.get("available") else "unavailable",
            "meshClean": (audit.get("mesh") or {}).get("clean") if audit.get("available") else None,
            "sceneVerdict": (audit.get("scene") or {}).get("state") if audit.get("available") else "unavailable",
            "sceneClean": (audit.get("scene") or {}).get("clean") if audit.get("available") else None,
            "api": "workflow.audit (K.api) -> mesh{objects:[GEO-BASILICA-ROSE-DISC], self_intersect:true} "
                   "+ scene{summary_only:true, self_intersect:true} (scene includes preview studio)",
            "scopeNote": "Single-disc decal: no assembly/interference/connectivity gates or visualreport "
                         "were run (nothing to assemble; one closed mesh). Mesh gate covers closedness, "
                         "non-manifold edges, degenerates, loose geometry, self intersections and normals. "
                         "Scene gate covers the decal plus the closed preview studio meshes.",
            "glbSelfChecks": {
                "passed": not fails,
                "checks": ["bbox = +-1.02 x +-1.02 x [-0.004, 0] (glTF Y-up)",
                           "front mean normal = +Z, back = -Z, front area = pi*1.02^2 within 0.01 m2",
                           "triangles = 256 (64*4)", "images>=1 and textures>=1",
                           "material.baseColorTexture and material.emissiveTexture both present",
                           "alphaMode OPAQUE, doubleSided false",
                           "UV anchors: top vertex v~0, right vertex u~1",
                           "GLB <= 1.5 MB"],
            },
        },
        "summary": {
            "objects": 1,
            "vertices": verts,
            "glbSplitVertices": chk["vertices"],
            "triangles": tris,
            "glb": GLB_REL,
            "glbBytes": glb_bytes,
            "glbSha256": glb_sha,
            "glbMd5": md5_file(ROOT / GLB_REL),
            "imageCount": chk["imageCount"],
            "textureCount": chk["textureCount"],
            "baseColorTexture": ROSE_TEX_REL,
            "emissiveTexture": ROSE_EMISSIVE_REL,
            "textureSize": [768, 768],
            "radiusM": DISC_RADIUS,
            "preview": PREVIEW_REL,
            "previewBytes": p_bytes,
            "previewSha256": p_sha,
            "blend": BLEND_REL,
            "blendBytes": b_bytes,
            "blendSha256": b_sha,
            "meshAuditVerdict": (audit.get("mesh") or {}).get("state") if audit.get("available") else "unavailable",
            "sceneAuditVerdict": (audit.get("scene") or {}).get("state") if audit.get("available") else "unavailable",
            "rebuildCommand": rebuild_tool,
            "textureRebuildCommand": "python3 scripts/blender/textures/build_textures.py",
            "verifyCommand": "python3 scripts/blender/textures/verify_basilica_rose.py",
        },
        "blend": {
            "path": BLEND_REL, "bytes": b_bytes, "sha256": b_sha, "md5": md5_file(ROOT / BLEND_REL),
            "contents": "decal + preview studio + packed textures (self-contained); generated by this script",
        },
        "honestLimits": [
            "Source resolution is small: the rose roundel is only 134x134 px in the 1376x768 plate; it is "
            "LANCZOS-resampled to 768x768 and sharpened/bloomed. It is soft up close and carries the "
            "painterly hatching of the illustration; no new detail was generated.",
            "Baked plate lighting and perspective: the right/lower petals are warm-bright and the left "
            "petals are cooler shadow (moonlit window). That asymmetry is baked into the base colour and "
            "emissive map; it is not re-lit in 3D and no horizontal mirror was applied. The drawn roundel "
            "is slightly irregular (hand-drawn ellipse); the square crop is centred on it, so a few px of "
            "masonry / lower tracery are trimmed by the circular mesh edge.",
            "The texture includes the painted stone tracery/ring and is fully opaque; it is not a cut-out "
            "glass-only alpha texture. Emission is a 2D luminance/warmth mask, not HDR or real bloom.",
            "JPEG quality 90 compression (progressive off); only baseColor + emissive maps exist - no "
            "normal, roughness/metallic or AO maps, no parallax/depth.",
            "Preview staging (dark slate wall, brass ring at 1.15, stone moulding, lights, EEVEE bloom) is "
            "NOT part of the GLB and is not the actual in-world lighting; the preview is a studio "
            "presentation, not a game screenshot. The preview wall is a procedural preview-only material.",
            "No advanced gates were run: this is a one-disc decal, so asm/interference/connectivity gates "
            "and visualreport do not apply. workflow.audit mesh (disc) and scene (decal + studio) were run; "
            "results are recorded under audit/auditSummary.",
            "Not wired into runtime world code by this task: the lead owns loading/replacing the old cyan "
            "rose glow/spokes at (-10.2, 2.75, -6.66). No app source, existing manifests, docs guides or "
            "E2E tests were touched.",
            "Rebuild note: build_textures.py needs a Python 3 with Pillow (run it first); the Blender job "
            "then consumes the JPEGs and does not need Pillow.",
        ],
        "rebuild": {
            "textureStep": "python3 scripts/blender/textures/build_textures.py",
            "blenderStep": rebuild_tool,
            "verifyStep": "python3 scripts/blender/textures/verify_basilica_rose.py",
            "deterministic": "fixed constants and crop rects only - no random seeds, network or wall-clock "
                             "values affect geometry, materials, textures or manifest",
            "draftEnv": "ROSE_DRAFT=1 renders a 600 px / 16-sample preview while iterating; delivery run "
                        "omits it (1200 px / 64 samples)",
        },
    }

    out = ROOT / MANIFEST_REL
    out.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("MANIFEST_WRITTEN", str(out), out.stat().st_size)
    print("SUMMARY", json.dumps({
        "tris": tris, "verts": verts, "glb_bytes": glb_bytes, "glb_sha256": glb_sha,
        "images": chk["imageCount"], "textures": chk["textureCount"],
        "mesh_verdict": (audit.get("mesh") or {}).get("state") if audit.get("available") else "unavailable",
        "scene_verdict": (audit.get("scene") or {}).get("state") if audit.get("available") else "unavailable",
        "preview": PREVIEW_REL, "preview_bytes": p_bytes,
    }))
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
