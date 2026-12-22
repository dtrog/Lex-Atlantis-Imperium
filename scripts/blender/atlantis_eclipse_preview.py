"""Atlantis — Aether Eclipse civic-quarter preview (authored through the live MCP for Blender bridge).

Blender 5.3.1 scene built from the existing public/models/civic_quarter.glb plus the
GIMP-polished plates in public/textures/living-atmosphere. 1 unit = 1 metre, Z up.
In the foreground Blender it reads the homefile and builds the scene in memory;
run headless (`blender -b -P thisfile.py`) it also saves the .blend and the still.
"""
import bpy, math, random
from mathutils import Vector, Matrix

ROOT = "/Users/damientrog/antigravity/Lex-Atlantis-Imperium"
CIVIC_GLB = ROOT + "/public/models/civic_quarter.glb"
TEX = ROOT + "/public/textures/living-atmosphere/"
OUT_BLEND = ROOT + "/docs/art/blender/atlantis-aether-eclipse.blend"
OUT_RENDER = ROOT + "/docs/art/blender/atlantis-aether-eclipse.png"
RES_X, RES_Y = 1600, 900
CAM_LOC = (9.0, -24.0, 5.0)
CAM_TARGET = (0.0, 0.2, 3.0)
CAM_LENS = 30.0
HOLO_LOC = (5.07, -0.55, 8.6)
HOLO_SIZE = 3.4

def move_to(obj, col):
    for old in list(obj.users_collection):
        old.objects.unlink(obj)
    col.objects.link(obj)

def look_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

def simple_material(name, color, metallic=0.0, roughness=0.45, emission=None, strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = [n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"][0]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat

def emission_material(name, color, strength):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1.0)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat

def add_cylinder(name, radius, depth, loc, mat, col, vertices=96, bevel=0.0, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    move_to(ob, col)
    ob.data.materials.append(mat)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    if bevel > 0:
        b = ob.modifiers.new("Soft carved edge", "BEVEL")
        b.width = bevel
        b.segments = 3
    return ob

def add_box(name, loc, dims, mat, col, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.dimensions = dims
    bpy.context.view_layer.update()
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    move_to(ob, col)
    ob.data.materials.append(mat)
    if bevel > 0:
        b = ob.modifiers.new("Soft carved edge", "BEVEL")
        b.width = bevel
        b.segments = 2
    return ob

def add_torus(name, major, minor, z, mat, col):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=128, minor_segments=10, location=(0.0, 0.0, z))
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    move_to(ob, col)
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob

def add_area_light(name, loc, target, energy, color, size, col):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = "DISK"
    data.size = size
    ob = bpy.data.objects.new(name, data)
    col.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob

def add_point_light(name, loc, energy, color, col, radius=0.35):
    data = bpy.data.lights.new(name, "POINT")
    data.energy = energy
    data.color = color
    data.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, data)
    col.objects.link(ob)
    ob.location = loc
    return ob

def add_stone_bump(mat, scale, strength):
    nt = mat.node_tree
    bsdf = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"][0]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 4.0
    noise.inputs["Roughness"].default_value = 0.66
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.07
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

def main():
    bpy.ops.wm.read_homefile(use_empty=True)
    scene = bpy.context.scene
    scene.name = "ATLANTIS · Aether Eclipse"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = RES_X
    scene.render.resolution_y = RES_Y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 20
    scene.render.film_transparent = False
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = 1
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.15
    scene.eevee.taa_render_samples = 64
    try:
        scene.eevee.use_raytracing = True
    except Exception as exc:
        print("RAYTRACE_FLAG", str(exc)[:120])

    # collections: preserve the GLB source separately from the staging additions
    c_city = bpy.data.collections.new("01 · CIVIC QUARTER (source GLB)")
    c_isle = bpy.data.collections.new("02 · ISLAND & CAUSEWAY")
    c_water = bpy.data.collections.new("03 · TIDAL CAUSTIC POOL")
    c_sky = bpy.data.collections.new("04 · AETHER ECLIPSE")
    c_holo = bpy.data.collections.new("05 · AQUILA HOLOGRAM")
    c_light = bpy.data.collections.new("06 · LIGHTS & CAMERA")
    c_motes = bpy.data.collections.new("07 · MOTES & EMBERS")
    for col in (c_city, c_isle, c_water, c_sky, c_holo, c_light, c_motes):
        scene.collection.children.link(col)

    bpy.ops.import_scene.gltf(filepath=CIVIC_GLB)
    imported = list(scene.objects)
    for ob in imported:
        for old in list(ob.users_collection):
            old.objects.unlink(ob)
        c_city.objects.link(ob)
    print("IMPORTED_CIVIC", len(imported))

    # Give the flat imported stone a barely-there broken surface for raking light.
    for name, scale, strength in (("MAT-CQ-Basalt", 6.0, 0.16), ("MAT-CQ-BasaltLight", 7.0, 0.13), ("MAT-CQ-MarbleWarm", 7.5, 0.10), ("MAT-CQ-Terracotta", 6.0, 0.12), ("MAT-CQ-Cypress", 8.0, 0.15), ("MAT-CQ-Brass", 12.0, 0.08)):
        mat = bpy.data.materials.get(name)
        if mat is not None:
            add_stone_bump(mat, scale, strength)

    # Image plates (the same GIMP-polished files used by the game).
    sky_img = bpy.data.images.load(TEX + "aether-eclipse-sky.jpg", check_existing=True)
    water_img = bpy.data.images.load(TEX + "tidal-caustics.jpg", check_existing=True)
    holo_img = bpy.data.images.load(TEX + "aquila-hologram.png", check_existing=True)
    sky_img.colorspace_settings.name = "sRGB"
    water_img.colorspace_settings.name = "sRGB"
    holo_img.colorspace_settings.name = "sRGB"

    # A soft ambient world; the visible sky is a dedicated matte plate aligned to camera.
    world = bpy.data.worlds.new("WORLD · Atlantis night ambience")
    world.use_nodes = True
    scene.world = world
    wn = world.node_tree.nodes
    wn.clear()
    wl = world.node_tree.links
    wout = wn.new("ShaderNodeOutputWorld")
    wbg = wn.new("ShaderNodeBackground")
    wenv = wn.new("ShaderNodeTexEnvironment")
    wenv.image = sky_img
    wbg.inputs["Strength"].default_value = 0.34
    wl.new(wenv.outputs["Color"], wbg.inputs["Color"])
    wl.new(wbg.outputs[0], wout.inputs["Surface"])

    # Camera is defined before the matte so its local axes can place the sky card.
    cam_data = bpy.data.cameras.new("CAM · Aether Eclipse opening")
    cam_data.lens = CAM_LENS
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 300.0
    cam = bpy.data.objects.new("CAM · Aether Eclipse opening", cam_data)
    c_light.objects.link(cam)
    cam.location = CAM_LOC
    look_at(cam, CAM_TARGET)
    scene.camera = cam
    bpy.context.view_layer.update()

    # 16:9 eclipse sky matte, overscanned and parallel to the camera, 45 m behind the city.
    sky_mat = emission_material("MAT · Aether Eclipse matte (GIMP)", (1, 1, 1), 1.0)
    nt = sky_mat.node_tree
    out_node = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
    em_node = [n for n in nt.nodes if n.type == "EMISSION"][0]
    stex = nt.nodes.new("ShaderNodeTexImage")
    stex.image = sky_img
    stex.interpolation = "Linear"
    nt.links.new(stex.outputs["Color"], em_node.inputs["Color"])
    D = 70.0
    hfov = 2.0 * math.atan(cam_data.sensor_width * 0.5 / cam_data.lens)
    SW = 2.0 * D * math.tan(hfov * 0.5) * 1.14
    SH = SW * RES_Y / RES_X
    verts = [(-SW/2, -SH/2, 0), (SW/2, -SH/2, 0), (SW/2, SH/2, 0), (-SW/2, SH/2, 0)]
    mesh = bpy.data.meshes.new("MESH · Eclipse sky card")
    mesh.from_pydata(verts, [], [(0,1,2,3)])
    uv = mesh.uv_layers.new(name="Sky UV")
    for i, uvco in enumerate(((0,0),(1,0),(1,1),(0,1))):
        uv.data[i].uv = uvco
    mesh.materials.append(sky_mat)
    sky = bpy.data.objects.new("SKY · Aether Eclipse matte (GIMP plate)", mesh)
    c_sky.objects.link(sky)
    sky.matrix_world = cam.matrix_world @ Matrix.Translation((0.0, 0.0, -D))

    # Tidal caustic pool: glossy dark water with the GIMP caustic plate as base + emission.
    water_mat = bpy.data.materials.new("MAT · Tidal caustics — GIMP plate on dark sea")
    water_mat.use_nodes = True
    wn2 = water_mat.node_tree.nodes
    wl2 = water_mat.node_tree.links
    wbsdf = [n for n in wn2 if n.type == "BSDF_PRINCIPLED"][0]
    wbsdf.inputs["Metallic"].default_value = 0.42
    wbsdf.inputs["Roughness"].default_value = 0.24
    wtc = wn2.new("ShaderNodeTexCoord")
    wmap = wn2.new("ShaderNodeMapping")
    wmap.inputs["Scale"].default_value = (0.060, 0.060, 1.0)
    wmap.inputs["Rotation"].default_value = (0.0, 0.0, 0.28)
    wl2.new(wtc.outputs["Object"], wmap.inputs["Vector"])
    wtex = wn2.new("ShaderNodeTexImage")
    wtex.image = water_img
    wtex.interpolation = "Linear"
    wl2.new(wmap.outputs["Vector"], wtex.inputs["Vector"])
    wl2.new(wtex.outputs["Color"], wbsdf.inputs["Base Color"])
    wl2.new(wtex.outputs["Color"], wbsdf.inputs["Emission Color"])
    wbsdf.inputs["Emission Strength"].default_value = 0.56
    wnoise = wn2.new("ShaderNodeTexNoise")
    wnoise.inputs["Scale"].default_value = 0.50
    wnoise.inputs["Detail"].default_value = 3.0
    wnoise.inputs["Roughness"].default_value = 0.60
    wl2.new(wtc.outputs["Object"], wnoise.inputs["Vector"])
    wbump = wn2.new("ShaderNodeBump")
    wbump.inputs["Strength"].default_value = 0.26
    wbump.inputs["Distance"].default_value = 0.14
    wl2.new(wnoise.outputs["Fac"], wbump.inputs["Height"])
    wl2.new(wbump.outputs["Normal"], wbsdf.inputs["Normal"])
    bpy.ops.mesh.primitive_plane_add(size=200.0, location=(0.0, 0.0, -0.48))
    water = bpy.context.view_layer.objects.active
    water.name = "SEA · Tidal caustics (GIMP atlas)"
    move_to(water, c_water)
    water.data.materials.append(water_mat)

    # Floating basalt terrace + lower tidal quay: city sits on something that casts a real waterline.
    basalt = bpy.data.materials["MAT-CQ-Basalt"]
    brass = bpy.data.materials["MAT-CQ-Brass"]
    add_cylinder("ISLAND · Basalt upper terrace", 8.27, 0.74, (0, 0, -0.365), basalt, c_isle, vertices=128, bevel=0.18)
    add_cylinder("ISLAND · Lower tidal quay", 8.82, 0.38, (0, 0, -0.56), basalt, c_isle, vertices=128, bevel=0.10)
    add_torus("ISLAND · Bronze rim inlay", 8.00, 0.038, 0.024, brass, c_isle)
    rune_mat = emission_material("MAT · Quay rune glow", (0.045, 0.62, 0.55), 2.7)
    add_torus("ISLAND · Aether meridian ring", 7.62, 0.026, 0.032, rune_mat, c_isle)
    # a shallow lip of the quay catches the rim light around the waterline
    quay_edge = emission_material("MAT · Quay edge glimmer", (0.03, 0.22, 0.26), 1.3)
    add_torus("ISLAND · Quay edge glimmer", 8.76, 0.024, -0.31, quay_edge, c_isle)

    # The causeway is the drawing leading line from the gate toward the viewer.
    add_box("BRIDGE · Basalt causeway deck", (0.0, -9.1, -0.28), (3.0, 8.4, 0.5), basalt, c_isle, bevel=0.11)
    add_box("BRIDGE · Left bronze inlay", (-0.74, -9.1, -0.018), (0.055, 8.2, 0.028), brass, c_isle)
    add_box("BRIDGE · Right bronze inlay", (0.74, -9.1, -0.018), (0.055, 8.2, 0.028), brass, c_isle)
    add_box("BRIDGE · Central aqua seam", (0.0, -9.1, -0.012), (0.028, 8.15, 0.026), rune_mat, c_isle)
    lamp_mat = emission_material("MAT · Causeway lantern", (1.0, 0.57, 0.22), 6.8)
    for side in (-1, 1):
        for i, py in enumerate((-6.05, -7.65, -9.25, -10.85, -12.45)):
            add_box("BRIDGE · Lantern plinth %s-%s" % (side, i), (side * 1.39, py, 0.09), (0.26, 0.26, 0.22), basalt, c_isle, bevel=0.035)
            add_cylinder("BRIDGE · Lantern stem %s-%s" % (side, i), 0.046, 0.56, (side * 1.39, py, 0.46), brass, c_isle, vertices=16)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.085, location=(side * 1.39, py, 0.775))
            orb = bpy.context.view_layer.objects.active
            orb.name = "BRIDGE · Lantern flame %s-%s" % (side, i)
            move_to(orb, c_isle)
            orb.data.materials.append(lamp_mat)
            for p in orb.data.polygons:
                p.use_smooth = True

    # Projected Aquila: camera-facing, additive emission driven by the GIMP plate luminance.
    holo_mat = bpy.data.materials.new("MAT · Aquila hologram (additive GIMP plate)")
    holo_mat.use_nodes = True
    hn = holo_mat.node_tree.nodes
    hl = holo_mat.node_tree.links
    hn.clear()
    hout = hn.new("ShaderNodeOutputMaterial")
    htex = hn.new("ShaderNodeTexImage")
    htex.image = holo_img
    htex.interpolation = "Linear"
    hbw = hn.new("ShaderNodeRGBToBW")
    hmath = hn.new("ShaderNodeMath")
    hmath.operation = "MULTIPLY"
    hmath.inputs[1].default_value = 1.65
    hmath.use_clamp = True
    htrans = hn.new("ShaderNodeBsdfTransparent")
    hemi = hn.new("ShaderNodeEmission")
    hemi.inputs["Strength"].default_value = 2.9
    hmix = hn.new("ShaderNodeMixShader")
    hl.new(htex.outputs["Color"], hbw.inputs["Color"])
    hl.new(hbw.outputs["Val"], hmath.inputs[0])
    hl.new(hmath.outputs[0], hmix.inputs[0])
    hl.new(htrans.outputs[0], hmix.inputs[1])
    hl.new(hemi.outputs[0], hmix.inputs[2])
    hl.new(htex.outputs["Color"], hemi.inputs["Color"])
    hl.new(hmix.outputs[0], hout.inputs["Surface"])
    try:
        holo_mat.surface_render_method = "BLENDED"
    except Exception as exc:
        print("HOLO_BLEND_FALLBACK", str(exc)[:120])
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=HOLO_LOC)
    holo = bpy.context.view_layer.objects.active
    holo.name = "HOLOGRAM · Aquila over the Civic Quarter"
    move_to(holo, c_holo)
    holo.scale = (HOLO_SIZE, HOLO_SIZE, 1.0)
    holo.rotation_euler = cam.rotation_euler
    holo.data.materials.append(holo_mat)
    holo.visible_shadow = False

    # Warm practicals from the source model + local colored accents.
    for ob in scene.objects:
        if ob.type != "MESH":
            continue
        if "LAMP-LANTERN" in ob.name or "GATE-BRAZIER-FLAME" in ob.name:
            p = sum((ob.matrix_world @ Vector(c) for c in ob.bound_box), Vector()) / 8.0
            add_point_light("LIGHT · Source practical " + ob.name, p, 75.0 if "LAMP-LANTERN" in ob.name else 135.0, (1.0, 0.53, 0.22), c_light, 0.28)
        elif "OBELISK-CRYSTAL" in ob.name:
            p = sum((ob.matrix_world @ Vector(c) for c in ob.bound_box), Vector()) / 8.0
            add_point_light("LIGHT · Obelisk aether core", p, 180.0, (0.16, 0.82, 0.9), c_light, 0.5)
            print("OBELISK_CORE", [round(v,2) for v in p])

    add_area_light("KEY · Warm civic wall", (9.5, -13.5, 11.0), (0, 0, 3.8), 1900.0, (1.0, 0.65, 0.36), 8.0, c_light)
    add_area_light("FILL · Moonlit facade", (-11.5, -6.5, 8.0), (0, 0, 3.5), 1250.0, (0.15, 0.45, 0.9), 7.0, c_light)
    add_area_light("RIM · Teal from the far shore", (-3.5, 9.5, 7.5), (0, 0, 4.0), 1150.0, (0.08, 0.75, 0.82), 4.5, c_light)
    add_area_light("RIM · Violet from the east", (9.0, 7.0, 6.0), (0, 0, 3.5), 850.0, (0.42, 0.17, 0.80), 4.5, c_light)

    # Aether motes and arena embers (small emissive ico spheres; cheap and readable through bloom).
    rng = random.Random(42)
    teal_mat = emission_material("MAT · Aetherlight", (0.10, 0.88, 0.82), 9.0)
    amber_mat = emission_material("MAT · Emberlight", (1.0, 0.38, 0.08), 10.0)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=(0.0, 0.0, 0.0))
    teal_tpl = bpy.context.view_layer.objects.active
    teal_tpl.name = "TEMPLATE tel"
    move_to(teal_tpl, c_motes)
    teal_tpl.data.materials.append(teal_mat)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=(0.0, 0.0, 0.0))
    amber_tpl = bpy.context.view_layer.objects.active
    amber_tpl.name = "TEMPLATE amb"
    move_to(amber_tpl, c_motes)
    amber_tpl.data.materials.append(amber_mat)
    for i in range(64):
        if i < 42:
            ang = rng.random() * 6.2831853
            rad = 3.0 + rng.random() * 9.2
            x = math.cos(ang) * rad
            y = 0.2 + math.sin(ang) * rad * 0.8
            z = 0.65 + rng.random() ** 1.3 * 11.2
            size = 0.022 + rng.random() * 0.046
            ob = teal_tpl.copy()
            ob.name = "MOTE · Aether %02d" % i
        else:
            bx = -2.76 if i % 2 == 0 else 2.76
            x = bx + (rng.random() - 0.5) * 1.3
            y = -4.36 + (rng.random() - 0.5) * 1.1
            z = 0.95 + rng.random() ** 1.2 * 4.4
            size = 0.022 + rng.random() * 0.040
            ob = amber_tpl.copy()
            ob.name = "EMBER · Gate %02d" % i
        ob.data = teal_tpl.data if i < 42 else amber_tpl.data
        c_motes.objects.link(ob)
        ob.location = (x, y, z)
        ob.scale = (size, size, size)
        ob.visible_shadow = False
    bpy.data.objects.remove(teal_tpl, do_unlink=True)
    bpy.data.objects.remove(amber_tpl, do_unlink=True)

    # Soft theatrical bloom on the brightest lanterns, hologram and sky edge.
    try:
        ng = bpy.data.node_groups.new("ATLANTIS · Aether glow", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 1.05
        gl.inputs["Size"].default_value = 8.0
        gl.inputs["Strength"].default_value = 0.34
        go = ng.nodes.new("NodeGroupOutput")
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
        ng.links.new(gl.outputs["Image"], go.inputs["Image"])
        scene.render.use_compositing = True
    except Exception as exc:
        print("COMPOSITOR_FALLBACK", str(exc)[:200])
        scene.render.use_compositing = False

    scene.render.filepath = OUT_RENDER
    scene["preview.title"] = "ATLANTIS · Aether Eclipse"
    scene["preview.source_model"] = "public/models/civic_quarter.glb"
    scene["preview.plates"] = "public/textures/living-atmosphere/{aether-eclipse-sky.jpg,tidal-caustics.jpg,aquila-hologram.png}"
    scene["preview.bridge"] = "Authored through DSH mcp__blender__execute_blender_code, Blender 5.3.1"

    # Screen-space sanity for the art team (1600x900 reference frame).
    inv = cam.matrix_world.inverted()
    fpx = RES_X * cam_data.lens / cam_data.sensor_width
    for label, pt in (("roof", (0, 0, 8.27)), ("holo", HOLO_LOC), ("eclipse", (0, 0, 11.0))):
        l = inv @ Vector(pt)
        sx = RES_X * 0.5 + l.x / (-l.z) * fpx
        sy = RES_Y * 0.5 - l.y / (-l.z) * fpx
        print("PROJECTED", label, round(sx), round(sy), "depth", round(-l.z, 1))
    print("SCENE_READY", {"objects": len(scene.objects), "meshes": len([o for o in scene.objects if o.type == "MESH"]), "lights": len([o for o in scene.objects if o.type == "LIGHT"]), "materials": len(bpy.data.materials), "resolution": [scene.render.resolution_x, scene.render.resolution_y], "engine": scene.render.engine})

def save_and_render():
    scene = bpy.context.scene
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    scene.render.filepath = OUT_RENDER
    bpy.ops.render.render(write_still=True)
    print("SAVED", OUT_BLEND, OUT_RENDER)

if __name__ == "__main__":
    main()
    if bpy.app.background:
        save_and_render()
