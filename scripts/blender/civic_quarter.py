"""Build the Civic Quarter environment kit and its review renders.

Run through the DSH × Blender headless job tool:

    blender_run(action="submit", kind="headless",
                script_file="scripts/blender/civic_quarter.py")

The kit is authored procedurally so the plaza, hall, insulae, gate, lamps and
planting can be regenerated after a design change.  Coordinates are Blender
metres (Z up, entry on -Y).  The game rotates the GLB to its own coordinate
system when it loads it at the former frontier island (x=0, z=-16.2).
"""

import hashlib
import json
import math
import os
import time
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT_GLB = ROOT / "public" / "models" / "civic_quarter.glb"
OUT_BLEND = ROOT / "scripts" / "blender" / "civic_quarter.blend"
OUT_HERO = ROOT / "docs" / "visuals" / "civic_quarter_hero.png"
OUT_AERIAL = ROOT / "docs" / "visuals" / "civic_quarter_aerial.png"
OUT_MANIFEST = ROOT / "docs" / "blender" / "civic_quarter_manifest.json"

for _dir in (OUT_GLB.parent, OUT_BLEND.parent, OUT_HERO.parent, OUT_MANIFEST.parent):
    _dir.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# Scene, collection and material helpers
# ---------------------------------------------------------------------------


def reset_scene() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    try:
        scene.eevee.taa_render_samples = 48
    except Exception as exc:  # pragma: no cover - version-specific
        print("EEVEE_SAMPLES_FALLBACK", type(exc).__name__, str(exc)[:120])
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception as exc:  # pragma: no cover - version-specific
        print("VIEW_TRANSFORM_FALLBACK", type(exc).__name__, str(exc)[:120])
    return scene


def make_material(
    name: str,
    base: tuple[float, float, float],
    metallic: float = 0.0,
    roughness: float = 0.5,
    emission: tuple[float, float, float] | None = None,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = (*base, 1.0)
    bsdf = next(
        (node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"),
        None,
    )
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = (*base, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission is not None:
            emission_input = bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission")
            if emission_input is not None:
                emission_input.default_value = (*emission, 1.0)
            strength_input = bsdf.inputs.get("Emission Strength")
            if strength_input is not None:
                strength_input.default_value = emission_strength
    return material


def _new_mesh_object(
    name: str,
    mesh: bpy.types.Mesh,
    material: bpy.types.Material | None,
    location: tuple[float, float, float],
    rotation: tuple[float, float, float],
    collection: bpy.types.Collection,
) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if material is not None:
        mesh.materials.append(material)
    return obj


_object_serial = 0


def _unique(name: str) -> str:
    global _object_serial
    _object_serial += 1
    return f"GEO-CQ-{name}-{_object_serial:03d}"


def add_box(
    name: str,
    dims: tuple[float, float, float],
    location: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    *,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    bevel: float = 0.0,
    bevel_segments: int = 2,
) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(dims), verts=bm.verts)
    if bevel > 0:
        try:
            bmesh.ops.bevel(
                bm,
                geom=list(bm.edges),
                offset=bevel,
                offset_type="OFFSET",
                segments=bevel_segments,
                profile=0.5,
                affect="EDGES",
                clamp_overlap=True,
            )
        except Exception as exc:  # pragma: no cover - bevel is decorative
            print("BEVEL_SKIPPED", name, type(exc).__name__, str(exc)[:120])
    mesh = bpy.data.meshes.new(_unique(name))
    bm.to_mesh(mesh)
    bm.free()
    return _new_mesh_object(_unique(name), mesh, material, location, rotation, collection)


def add_cylinder(
    name: str,
    radius_top: float,
    radius_bottom: float,
    depth: float,
    location: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    *,
    vertices: int = 24,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=radius_bottom,
        radius2=radius_top,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(_unique(name))
    bm.to_mesh(mesh)
    bm.free()
    return _new_mesh_object(_unique(name), mesh, material, location, rotation, collection)


def add_icosphere(
    name: str,
    radius: float,
    location: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    *,
    subdivisions: int = 2,
) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
    mesh = bpy.data.meshes.new(_unique(name))
    bm.to_mesh(mesh)
    bm.free()
    return _new_mesh_object(_unique(name), mesh, material, location, (0, 0, 0), collection)


def add_torus(
    name: str,
    major_radius: float,
    minor_radius: float,
    location: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
    *,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    major_segments: int = 32,
    minor_segments: int = 8,
) -> bpy.types.Object:
    verts: list[tuple[float, float, float]] = []
    faces: list[tuple[int, int, int, int]] = []
    for i in range(major_segments):
        theta = 2.0 * math.pi * i / major_segments
        ct, st = math.cos(theta), math.sin(theta)
        for j in range(minor_segments):
            phi = 2.0 * math.pi * j / minor_segments
            ring = major_radius + minor_radius * math.cos(phi)
            verts.append((ring * ct, ring * st, minor_radius * math.sin(phi)))
    for i in range(major_segments):
        ni = (i + 1) % major_segments
        for j in range(minor_segments):
            nj = (j + 1) % minor_segments
            faces.append(
                (
                    i * minor_segments + j,
                    ni * minor_segments + j,
                    ni * minor_segments + nj,
                    i * minor_segments + nj,
                )
            )
    mesh = bpy.data.meshes.new(_unique(name))
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    return _new_mesh_object(_unique(name), mesh, material, location, rotation, collection)


def add_triangle_prism(
    name: str,
    width: float,
    depth: float,
    height: float,
    location: tuple[float, float, float],
    material: bpy.types.Material,
    collection: bpy.types.Collection,
) -> bpy.types.Object:
    """Gabled roof: ridge runs along Y, gable faces face -Y / +Y."""
    w, d, h = width / 2.0, depth / 2.0, height
    verts = [
        (-w, -d, 0.0),
        (w, -d, 0.0),
        (0.0, -d, h),
        (-w, d, 0.0),
        (w, d, 0.0),
        (0.0, d, h),
    ]
    faces = [
        (0, 2, 1),
        (3, 4, 5),
        (0, 1, 4, 3),
        (0, 3, 5, 2),
        (1, 2, 5, 4),
    ]
    mesh = bpy.data.meshes.new(_unique(name))
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    return _new_mesh_object(_unique(name), mesh, material, location, (0, 0, 0), collection)


# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------


def create_materials() -> dict[str, bpy.types.Material]:
    return {
        "basalt": make_material("MAT-CQ-Basalt", (0.035, 0.038, 0.060), 0.20, 0.48),
        "basalt_light": make_material("MAT-CQ-BasaltLight", (0.075, 0.077, 0.105), 0.16, 0.54),
        "marble": make_material("MAT-CQ-MarbleWarm", (0.62, 0.58, 0.52), 0.10, 0.42),
        "plaster": make_material("MAT-CQ-Plaster", (0.24, 0.22, 0.25), 0.03, 0.78),
        "brass": make_material("MAT-CQ-Brass", (0.72, 0.42, 0.11), 0.86, 0.27),
        "terracotta": make_material("MAT-CQ-Terracotta", (0.26, 0.065, 0.035), 0.05, 0.68),
        "crimson": make_material("MAT-CQ-Crimson", (0.25, 0.015, 0.025), 0.0, 0.82),
        "teal": make_material("MAT-CQ-Cypress", (0.018, 0.11, 0.075), 0.05, 0.88),
        "warm": make_material(
            "MAT-CQ-WindowWarm",
            (0.9, 0.55, 0.22),
            0.0,
            0.32,
            emission=(1.0, 0.58, 0.20),
            emission_strength=4.5,
        ),
        "cyan": make_material(
            "MAT-CQ-HoloCyan",
            (0.08, 0.78, 0.72),
            0.2,
            0.28,
            emission=(0.12, 0.95, 0.88),
            emission_strength=6.0,
        ),
        "violet": make_material(
            "MAT-CQ-HoloViolet",
            (0.37, 0.18, 0.72),
            0.15,
            0.36,
            emission=(0.49, 0.24, 1.0),
            emission_strength=3.8,
        ),
        "amber": make_material(
            "MAT-CQ-LanternAmber",
            (0.95, 0.5, 0.14),
            0.0,
            0.34,
            emission=(1.0, 0.43, 0.10),
            emission_strength=5.0,
        ),
    }


# ---------------------------------------------------------------------------
# Geometry builders
# ---------------------------------------------------------------------------


def build_plaza(m: dict[str, bpy.types.Material], col: bpy.types.Collection) -> None:
    add_cylinder("PLAZA-BASE", 5.35, 5.35, 0.10, (0, 0, 0.05), m["basalt_light"], col, vertices=64)
    add_cylinder("PLAZA-INNER", 4.72, 4.72, 0.08, (0, 0, 0.13), m["marble"], col, vertices=64)
    add_torus("PLAZA-RING-BRASS", 3.96, 0.038, (0, 0, 0.19), m["brass"], col, major_segments=64)
    add_torus("PLAZA-RING-CYAN", 2.48, 0.022, (0, 0, 0.185), m["cyan"], col, major_segments=48)
    add_cylinder("PLAZA-DARK-CENTER", 1.75, 1.75, 0.03, (0, 0.38, 0.18), m["basalt"], col, vertices=48)
    add_torus("PLAZA-CENTER-GOLD", 1.92, 0.03, (0, 0.38, 0.195), m["brass"], col, major_segments=48)

    for i in range(8):
        angle = i * math.pi / 4.0 + math.pi / 8.0
        radius = 3.15
        add_box(
            f"PLAZA-SPOKE-{i}",
            (0.055, 1.22, 0.015),
            (math.sin(angle) * radius, math.cos(angle) * radius + 0.15, 0.18),
            m["brass"],
            col,
            rotation=(0, 0, -angle),
        )

    # Low stone bollards marking the walkable perimeter, with emissive caps.
    for i in range(12):
        angle = 2 * math.pi * i / 12.0 + math.pi / 12.0
        px, py = math.cos(angle) * 4.92, math.sin(angle) * 4.92
        add_cylinder(f"BOLLARD-{i}", 0.09, 0.12, 0.42, (px, py, 0.31), m["basalt"], col, vertices=12)
        add_cylinder(f"BOLLARD-CAP-{i}", 0.07, 0.07, 0.06, (px, py, 0.56), m["cyan"], col, vertices=12)


def build_obelisk(m: dict[str, bpy.types.Material], col: bpy.types.Collection) -> None:
    ox, oy = 0.0, 0.38
    add_cylinder("OBELISK-BASE-0", 1.05, 1.16, 0.17, (ox, oy, 0.30), m["basalt"], col, vertices=8)
    add_cylinder("OBELISK-BASE-1", 0.78, 0.90, 0.22, (ox, oy, 0.505), m["brass"], col, vertices=8)
    add_cylinder("OBELISK-BASE-2", 0.56, 0.68, 0.25, (ox, oy, 0.74), m["marble"], col, vertices=8)
    add_box("OBELISK-SHAFT", (0.52, 0.52, 3.15), (ox, oy, 2.44), m["basalt"], col, bevel=0.035)

    for z in (1.25, 2.05, 2.85, 3.65):
        add_torus(f"OBELISK-BAND-{z}", 0.34, 0.028, (ox, oy, z), m["cyan"], col, major_segments=24, minor_segments=5)
    for z in (1.62, 2.45, 3.25):
        add_box(f"OBELISK-TRIM-{z}", (0.57, 0.57, 0.035), (ox, oy, z), m["brass"], col)

    add_cylinder("OBELISK-NECK", 0.22, 0.37, 0.28, (ox, oy, 4.15), m["brass"], col, vertices=8)
    add_icosphere("OBELISK-CRYSTAL", 0.27, (ox, oy, 4.50), m["cyan"], col, subdivisions=1)
    add_torus(
        "OBELISK-HALO-A",
        0.55,
        0.018,
        (ox, oy, 4.42),
        m["brass"],
        col,
        rotation=(0.35, 0.0, 0.0),
        major_segments=28,
        minor_segments=5,
    )
    add_torus(
        "OBELISK-HALO-B",
        0.74,
        0.014,
        (ox, oy, 4.12),
        m["cyan"],
        col,
        rotation=(1.15, 0.0, 0.6),
        major_segments=28,
        minor_segments=5,
    )


def build_civic_hall(m: dict[str, bpy.types.Material], col: bpy.types.Collection) -> None:
    cy = 4.62
    add_box("HALL-PODIUM", (6.4, 2.32, 0.34), (0, cy, 0.17), m["basalt"], col, bevel=0.05)
    add_box("HALL-PODIUM-INLAY", (5.85, 0.06, 0.09), (0, cy - 1.17, 0.32), m["brass"], col)

    for i in range(3):
        add_box(
            f"HALL-STEP-{i}",
            (4.5 - i * 0.28, 0.44, 0.105),
            (0, 3.55 - i * 0.33, 0.06 + i * 0.105),
            m["marble"],
            col,
            bevel=0.02,
        )

    add_box("HALL-MAIN", (5.2, 1.8, 2.92), (0, cy + 0.15, 1.80), m["basalt"], col, bevel=0.045)
    add_box("HALL-BAND-L", (0.11, 1.9, 2.92), (-2.58, cy + 0.15, 1.80), m["brass"], col, bevel=0.012)
    add_box("HALL-BAND-R", (0.11, 1.9, 2.92), (2.58, cy + 0.15, 1.80), m["brass"], col, bevel=0.012)
    add_box("HALL-ATTIC", (3.9, 1.28, 0.86), (0, cy + 0.18, 3.68), m["basalt_light"], col, bevel=0.035)
    add_box("HALL-CORNICE", (5.52, 2.04, 0.13), (0, cy + 0.15, 3.27), m["marble"], col, bevel=0.03)
    add_box("HALL-ATTIC-CORNICE", (4.15, 1.48, 0.10), (0, cy + 0.18, 4.10), m["marble"], col, bevel=0.02)

    roof = add_triangle_prism("HALL-ROOF", 5.86, 2.16, 1.25, (0, cy + 0.16, 4.15), m["terracotta"], col)
    add_box("HALL-ROOF-RIDGE", (0.11, 2.28, 0.10), (0, cy + 0.16, 5.44), m["brass"], col)
    add_box("HALL-ROOF-TRIM-L", (0.10, 2.26, 0.055), (-2.9, cy + 0.16, 4.21), m["brass"], col)
    add_box("HALL-ROOF-TRIM-R", (0.10, 2.26, 0.055), (2.9, cy + 0.16, 4.21), m["brass"], col)

    column_xs = [-2.25, -1.35, -0.45, 0.45, 1.35, 2.25]
    for idx, x in enumerate(column_xs):
        add_box(f"HALL-COLUMN-BASE-{idx}", (0.44, 0.42, 0.18), (x, 3.52, 0.42), m["marble"], col, bevel=0.025)
        add_cylinder(f"HALL-COLUMN-{idx}", 0.135, 0.17, 2.79, (x, 3.52, 1.9), m["marble"], col, vertices=18)
        add_box(f"HALL-COLUMN-CAP-{idx}", (0.46, 0.44, 0.16), (x, 3.52, 3.36), m["brass"], col, bevel=0.02)

    # Portal + tall windows, placed proud of the front wall so the columns frame them.
    add_box("HALL-PORTAL-FRAME", (1.42, 0.15, 2.10), (0, 3.73, 1.30), m["brass"], col, bevel=0.025)
    add_box("HALL-PORTAL", (1.12, 0.08, 1.82), (0, 3.65, 1.28), m["cyan"], col)
    add_box("HALL-PORTAL-MULLION", (0.055, 0.11, 1.82), (0, 3.60, 1.28), m["basalt"], col)
    add_box("HALL-PORTAL-TRANSOM", (1.12, 0.11, 0.055), (0, 3.60, 1.78), m["basalt"], col)
    for side in (-1, 1):
        add_box(f"HALL-WINDOW-{side}", (0.48, 0.06, 1.05), (side * 1.8, 3.72, 2.25), m["warm"], col)
        add_box(f"HALL-WINDOW-SILL-{side}", (0.63, 0.14, 0.07), (side * 1.8, 3.7, 1.68), m["brass"], col)

    # Lunette / medallion on the attic gable.
    add_cylinder(
        "HALL-MEDALLION",
        0.47,
        0.47,
        0.09,
        (0, 3.77, 3.75),
        m["cyan"],
        col,
        vertices=32,
        rotation=(math.pi / 2, 0, 0),
    )
    add_torus(
        "HALL-MEDALLION-RING",
        0.55,
        0.045,
        (0, 3.80, 3.75),
        m["brass"],
        col,
        rotation=(math.pi / 2, 0, 0),
        major_segments=32,
    )
    add_box("HALL-MEDALLION-HAND", (0.045, 0.1, 0.39), (0, 3.72, 3.88), m["basalt"], col)
    add_box("HALL-MEDALLION-HAND-2", (0.3, 0.1, 0.045), (0.12, 3.71, 3.75), m["basalt"], col)

    # Aquila on the roof ridge: a compact bronze icon, readable at game distance.
    add_cylinder("HALL-EAGLE-PEDESTAL", 0.22, 0.32, 0.36, (0, cy + 0.16, 5.38), m["basalt"], col, vertices=8)
    add_icosphere("HALL-EAGLE-BODY", 0.23, (0, cy + 0.16, 5.91), m["brass"], col, subdivisions=2)
    add_box("HALL-EAGLE-WING-L", (0.86, 0.08, 0.26), (-0.47, cy + 0.16, 6.0), m["brass"], col, rotation=(0, 0.62, 0.18), bevel=0.025)
    add_box("HALL-EAGLE-WING-R", (0.86, 0.08, 0.26), (0.47, cy + 0.16, 6.0), m["brass"], col, rotation=(0, -0.62, -0.18), bevel=0.025)
    add_icosphere("HALL-EAGLE-HEAD", 0.13, (0, cy + 0.05, 6.19), m["brass"], col, subdivisions=1)

    # Side garlands: six warm globes and a run of small cyan lamps under the cornice.
    for side in (-1, 1):
        for i in range(3):
            x = side * (3.05 + i * 0.28)
            add_cylinder(f"HALL-SIDE-LAMP-{side}-{i}", 0.055, 0.055, 0.24, (x, cy - 0.25 + i * 0.25, 1.22), m["cyan"], col, vertices=10)


def build_tower(
    label: str,
    cx: float,
    cy: float,
    height: float,
    m: dict[str, bpy.types.Material],
    col: bpy.types.Collection,
    *,
    inner_side: int,
    accent: bpy.types.Material,
) -> None:
    z0 = 0.30
    add_box(f"{label}-PLINTH", (2.45, 2.45, 0.28), (cx, cy, 0.14), m["basalt_light"], col, bevel=0.035)
    add_box(f"{label}-BODY", (2.0, 2.0, height), (cx, cy, z0 + height / 2), m["basalt"], col, bevel=0.04)
    add_box(f"{label}-BAND-LOW", (2.16, 2.16, 0.10), (cx, cy, z0 + 0.35), m["marble"], col, bevel=0.015)
    add_box(f"{label}-BAND-MID", (2.14, 2.14, 0.09), (cx, cy, z0 + height * 0.58), m["marble"], col, bevel=0.015)
    add_box(f"{label}-BAND-TOP", (2.2, 2.2, 0.13), (cx, cy, z0 + height - 0.07), m["marble"], col, bevel=0.015)
    add_box(f"{label}-ATTIC", (1.55, 1.55, 1.06), (cx, cy, z0 + height + 0.56), m["basalt_light"], col, bevel=0.035)
    add_box(f"{label}-ATTIC-CAP", (1.75, 1.75, 0.12), (cx, cy, z0 + height + 1.14), m["marble"], col, bevel=0.02)
    add_triangle_prism(f"{label}-CAP-ROOF", 1.75, 1.75, 0.42, (cx, cy, z0 + height + 1.20), m["terracotta"], col)
    add_cylinder(f"{label}-AERIAL", 0.03, 0.055, 1.42, (cx + 0.28, cy + 0.18, z0 + height + 1.86), m["brass"], col, vertices=8)
    add_icosphere(f"{label}-AERIAL-LAMP", 0.10, (cx + 0.28, cy + 0.18, z0 + height + 2.62), m["cyan"], col, subdivisions=1)

    # Front facade (south, -Y): framed windows in pairs.
    front_y = cy - 1.012
    row_count = max(4, int((height - 1.3) / 0.74))
    for row in range(row_count):
        wz = z0 + 0.82 + row * 0.74
        for column in (-0.52, 0.52):
            mat = accent if (row + (0 if column < 0 else 1)) % 5 == 0 else m["warm"]
            add_box(f"{label}-WIN-F-{row}-{column}", (0.42, 0.055, 0.44), (cx + column, front_y, wz), mat, col)
            add_box(f"{label}-WIN-F-LINTEL-{row}-{column}", (0.53, 0.10, 0.055), (cx + column, front_y, wz + 0.26), m["brass"], col)

    # Inner elevation faces the plaza; give it balconies and a second window grid.
    inner_x = cx + inner_side * 1.012
    for row in range(row_count - 1):
        wz = z0 + 1.15 + row * 0.74
        for offset in (-0.5, 0.5):
            mat = accent if (row + (0 if offset < 0 else 1)) % 7 == 0 else m["warm"]
            add_box(f"{label}-WIN-I-{row}-{offset}", (0.055, 0.42, 0.44), (inner_x, cy + offset, wz), mat, col)
    for idx, bz in enumerate((z0 + 1.80, z0 + 3.26, z0 + 4.72)):
        if bz > z0 + height - 0.7:
            continue
        add_box(
            f"{label}-BALCONY-{idx}",
            (0.58, 1.34, 0.075),
            (cx + inner_side * 1.27, cy, bz),
            m["marble"],
            col,
            bevel=0.02,
        )
        add_box(
            f"{label}-BALCONY-RAIL-{idx}",
            (0.045, 1.34, 0.34),
            (cx + inner_side * 1.54, cy, bz + 0.19),
            m["brass"],
            col,
        )

    # Emissive corner piping, visible along both elevations.
    for yoff in (-0.86, 0.86):
        add_box(
            f"{label}-EDGE-NEON-{yoff}",
            (0.055, 0.055, height * 0.72),
            (cx + inner_side * 1.045, cy + yoff, z0 + height * 0.53),
            accent,
            col,
        )
    add_box(f"{label}-ROOF-BILLBOARD", (1.18, 0.05, 0.34), (cx, cy - 0.78, z0 + height + 0.74), accent, col)
    add_box(f"{label}-ROOF-BILLBOARD-FRAME", (1.30, 0.12, 0.08), (cx, cy - 0.76, z0 + height + 0.93), m["brass"], col)


def build_gate(m: dict[str, bpy.types.Material], col: bpy.types.Collection) -> None:
    gy = -4.36
    for side in (-1, 1):
        x = side * 2.18
        add_box(f"GATE-PLINTH-{side}", (1.02, 1.02, 0.26), (x, gy, 0.13), m["basalt_light"], col, bevel=0.035)
        add_box(f"GATE-PYLON-{side}", (0.69, 0.69, 3.32), (x, gy, 1.92), m["basalt"], col, bevel=0.045)
        for z in (0.64, 1.42, 2.20, 2.98, 3.55):
            add_box(f"GATE-BAND-{side}-{z}", (0.78, 0.78, 0.075), (x, gy, z), m["brass"], col, bevel=0.015)
        add_box(f"GATE-PYLON-LIGHT-{side}", (0.1, 0.05, 1.9), (x, gy - 0.375, 1.97), m["cyan"], col)
        add_box(f"GATE-BANNER-{side}", (0.46, 0.045, 1.24), (x + side * 0.05, gy - 0.41, 2.06), m["crimson"], col)
        add_box(f"GATE-BANNER-TRIM-{side}", (0.5, 0.055, 0.055), (x + side * 0.05, gy - 0.42, 2.70), m["brass"], col)
        add_icosphere(f"GATE-ORB-{side}", 0.14, (x, gy, 3.69), m["cyan"], col, subdivisions=1)

    add_box("GATE-LINTEL", (5.55, 0.75, 0.55), (0, gy, 3.86), m["basalt"], col, bevel=0.04)
    add_box("GATE-LINTEL-FACE", (5.24, 0.08, 0.32), (0, gy - 0.42, 3.86), m["basalt_light"], col)
    add_box("GATE-LINTEL-GOLD-A", (5.4, 0.10, 0.07), (0, gy - 0.43, 4.12), m["brass"], col)
    add_box("GATE-LINTEL-GOLD-B", (5.4, 0.10, 0.07), (0, gy - 0.43, 3.60), m["brass"], col)
    add_torus("GATE-SEAL-RING", 0.36, 0.04, (0, gy - 0.49, 3.86), m["brass"], col, rotation=(math.pi / 2, 0, 0))
    add_icosphere("GATE-SEAL-CORE", 0.18, (0, gy - 0.47, 3.86), m["cyan"], col, subdivisions=1)
    for i in range(5):
        add_box(
            f"GATE-DROP-LAMP-{i}",
            (0.11, 0.08, 0.17),
            (-1.2 + i * 0.6, gy - 0.46, 3.58),
            m["cyan"] if i % 2 == 0 else m["amber"],
            col,
        )
        add_box(
            f"GATE-DROP-STEM-{i}",
            (0.025, 0.025, 0.15),
            (-1.2 + i * 0.6, gy - 0.42, 3.4),
            m["brass"],
            col,
        )

    # The two end pedestals hold braziers, visible from the bridge approach.
    for side in (-1, 1):
        bx = side * 2.76
        add_box(f"GATE-BRAZIER-BASE-{side}", (0.24, 0.24, 0.65), (bx, gy, 0.33), m["marble"], col, bevel=0.02)
        add_cylinder(f"GATE-BRAZIER-BOWL-{side}", 0.32, 0.18, 0.2, (bx, gy, 0.75), m["brass"], col, vertices=16)
        add_icosphere(f"GATE-BRAZIER-FLAME-{side}", 0.19, (bx, gy, 0.98), m["amber"], col, subdivisions=1)
        add_cylinder(f"GATE-BRAZIER-POST-{side}", 0.04, 0.055, 0.68, (bx, gy, 1.28), m["brass"], col, vertices=8)


def build_street_furniture(m: dict[str, bpy.types.Material], col: bpy.types.Collection) -> None:
    lamp_positions = [(-3.55, -1.55), (3.55, -1.55), (-3.55, 2.75), (3.55, 2.75)]
    for i, (x, y) in enumerate(lamp_positions):
        add_cylinder(f"LAMP-BASE-{i}", 0.20, 0.28, 0.12, (x, y, 0.2), m["basalt_light"], col, vertices=16)
        add_cylinder(f"LAMP-POST-{i}", 0.045, 0.075, 2.6, (x, y, 1.56), m["brass"], col, vertices=12)
        add_box(f"LAMP-LANTERN-{i}", (0.24, 0.24, 0.34), (x, y, 2.96), m["amber"], col)
        add_box(f"LAMP-CAP-{i}", (0.34, 0.34, 0.07), (x, y, 3.18), m["brass"], col)
        add_cylinder(f"LAMP-CAP-CONE-{i}", 0.04, 0.26, 0.24, (x, y, 3.34), m["brass"], col, vertices=4)

    tree_positions = [(-3.15, -3.43), (3.15, -3.43), (-3.25, 3.36), (3.25, 3.36)]
    for i, (x, y) in enumerate(tree_positions):
        add_cylinder(f"TREE-POT-{i}", 0.36, 0.42, 0.38, (x, y, 0.26), m["basalt_light"], col, vertices=16)
        add_cylinder(f"TREE-TRUNK-{i}", 0.06, 0.09, 1.12, (x, y, 0.93), m["brass"], col, vertices=12)
        add_cylinder(f"TREE-TIER-A-{i}", 0.02, 0.56, 1.08, (x, y, 1.57), m["teal"], col, vertices=14)
        add_cylinder(f"TREE-TIER-B-{i}", 0.02, 0.45, 0.92, (x, y, 2.25), m["teal"], col, vertices=14)
        add_cylinder(f"TREE-TIER-C-{i}", 0.02, 0.30, 0.75, (x, y, 2.88), m["teal"], col, vertices=14)
        for j in range(3):
            add_icosphere(f"TREE-SPARK-{i}-{j}", 0.055, (x + (j - 1) * 0.28, y - 0.12, 1.39 + j * 0.66), m["cyan"], col, subdivisions=1)

    banner_positions = [(-3.94, 0.55), (3.94, 0.55)]
    for i, (x, y) in enumerate(banner_positions):
        add_cylinder(f"BANNER-POLE-{i}", 0.035, 0.055, 3.6, (x, y, 1.86), m["brass"], col, vertices=10)
        add_cylinder(f"BANNER-FINIAL-{i}", 0.02, 0.11, 0.26, (x, y, 3.78), m["brass"], col, vertices=8)
        add_box(f"BANNER-ARM-{i}", (0.62, 0.055, 0.055), (x - math.copysign(0.28, x), y, 3.37), m["brass"], col)
        add_box(f"BANNER-CLOTH-{i}", (0.46, 0.055, 1.26), (x - math.copysign(0.28, x), y - 0.05, 2.68), m["crimson"], col)
        add_box(f"BANNER-STRIPE-{i}", (0.09, 0.065, 1.26), (x - math.copysign(0.28, x), y - 0.075, 2.68), m["brass"], col)
        add_box(f"BANNER-TAIL-{i}", (0.46, 0.06, 0.11), (x - math.copysign(0.28, x), y - 0.05, 1.98), m["brass"], col)

    # Two lightweight market stalls at the outer edge of the plaza.
    for i, x in enumerate((-2.9, 2.9)):
        y = -2.75
        add_box(f"STALL-COUNTER-{i}", (1.28, 0.54, 0.70), (x, y, 0.55), m["basalt_light"], col, bevel=0.03)
        add_box(f"STALL-TOP-{i}", (1.42, 0.65, 0.08), (x, y, 0.94), m["marble"], col, bevel=0.02)
        for sx in (-0.57, 0.57):
            add_cylinder(f"STALL-POST-{i}-{sx}", 0.045, 0.055, 2.05, (x + sx, y + 0.22, 1.47), m["brass"], col, vertices=8)
        add_box(f"STALL-AWNING-{i}", (1.5, 0.9, 0.08), (x, y - 0.05, 2.33), m["terracotta"], col, rotation=(-0.16, 0, 0), bevel=0.02)
        for j in range(4):
            add_box(
                f"STALL-STRIPE-{i}-{j}",
                (0.14, 0.9, 0.085),
                (x - 0.52 + j * 0.35, y - 0.05, 2.345),
                m["brass"],
                col,
                rotation=(-0.16, 0, 0),
            )
        for j in range(3):
            add_icosphere(f"STALL-GOODS-{i}-{j}", 0.09, (x - 0.36 + j * 0.36, y - 0.08, 1.04), m["amber"] if j != 1 else m["crimson"], col, subdivisions=1)

    # Benches on the inner promenade.
    for i, x in enumerate((-1.82, 1.82)):
        add_box(f"BENCH-SEAT-{i}", (1.20, 0.32, 0.08), (x, 2.66, 0.55), m["brass"], col, bevel=0.02)
        add_box(f"BENCH-BACK-{i}", (1.20, 0.07, 0.34), (x, 2.83, 0.81), m["brass"], col, bevel=0.015)
        for sx in (-0.43, 0.43):
            add_box(f"BENCH-LEG-{i}-{sx}", (0.09, 0.27, 0.38), (x + sx, 2.67, 0.35), m["basalt"], col)


# ---------------------------------------------------------------------------
# Studio, camera, render, export, manifest
# ---------------------------------------------------------------------------


def look_at(obj: bpy.types.Object, target: tuple[float, float, float]) -> None:
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def setup_studio(scene: bpy.types.Scene, col: bpy.types.Collection) -> tuple[bpy.types.Object, bpy.types.Object]:
    # Review floor: separate from the model collection so it is never exported.
    floor = add_cylinder("STUDIO-FLOOR", 18.0, 18.0, 0.06, (0, 0, -0.05), make_material("MAT-CQ-Floor", (0.015, 0.018, 0.029), 0.25, 0.45), col, vertices=64)
    floor.hide_render = False

    world = bpy.data.worlds.new("CQ-World")
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    if background is not None:
        background.inputs["Color"].default_value = (0.013, 0.018, 0.040, 1.0)
        background.inputs["Strength"].default_value = 0.55

    def light(name: str, kind: str, loc: tuple[float, float, float], energy: float, color: tuple[float, float, float], size: float = 4.0) -> bpy.types.Object:
        data = bpy.data.lights.new(name, kind)
        data.energy = energy
        data.color = color
        if kind == "AREA":
            data.shape = "DISK"
            data.size = size
        obj = bpy.data.objects.new(name, data)
        col.objects.link(obj)
        obj.location = loc
        look_at(obj, (0, 0.1, 1.8))
        return obj

    sun_data = bpy.data.lights.new("STUDIO-SUN", "SUN")
    sun = bpy.data.objects.new("STUDIO-SUN", sun_data)
    col.objects.link(sun)
    sun_data.energy = 2.0
    sun_data.color = (1.0, 0.80, 0.57)
    sun_data.angle = math.radians(2.2)
    sun.rotation_euler = (math.radians(52), 0.0, math.radians(-38))

    light("STUDIO-KEY", "AREA", (9.5, -11.0, 11.0), 1150.0, (1.0, 0.70, 0.42), 7.0)
    light("STUDIO-COOL", "AREA", (-10.0, 1.5, 7.0), 820.0, (0.20, 0.58, 1.0), 7.0)
    light("STUDIO-MAGENTA", "AREA", (7.0, 8.0, 5.5), 560.0, (0.68, 0.30, 1.0), 5.0)
    light("STUDIO-CYAN-RIM", "AREA", (-6.5, -3.0, 3.0), 380.0, (0.12, 0.84, 0.80), 4.0)

    cam_data = bpy.data.cameras.new("STUDIO-CAMERA-HERO")
    cam_data.lens = 34.0
    cam = bpy.data.objects.new("STUDIO-CAMERA-HERO", cam_data)
    col.objects.link(cam)
    cam.location = (11.6, -17.4, 8.5)
    look_at(cam, (0.0, 0.2, 2.15))
    cam_data.clip_end = 120.0
    scene.camera = cam

    return cam, floor


def setup_glow(scene: bpy.types.Scene) -> bool:
    """Small EEVEE compositor Fog Glow for the review renders only."""
    try:
        ng = bpy.data.node_groups.new("CQ_REVIEW_GLOW", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        gl = ng.nodes.new("CompositorNodeGlare")
        gl.inputs["Type"].default_value = "Fog Glow"
        gl.inputs["Quality"].default_value = "High"
        gl.inputs["Threshold"].default_value = 1.1
        gl.inputs["Size"].default_value = 8.0
        gl.inputs["Strength"].default_value = 0.36
        out = ng.nodes.new("NodeGroupOutput")
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
        ng.links.new(gl.outputs["Image"], out.inputs["Image"])
        scene.render.use_compositing = True
        return True
    except Exception as exc:  # pragma: no cover - depends on Blender compositor shape
        print("COMPOSITOR_GLOW_FALLBACK", type(exc).__name__, str(exc)[:300])
        try:
            scene.render.use_compositing = False
        except Exception:
            pass
        return False


def render(scene: bpy.types.Scene, cam: bpy.types.Object, path: Path, *, location: tuple[float, float, float], target: tuple[float, float, float], lens: float) -> None:
    cam.location = location
    cam.data.lens = lens
    look_at(cam, target)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", path)


def model_objects(col: bpy.types.Collection) -> list[bpy.types.Object]:
    return [obj for obj in col.all_objects if obj.type == "MESH"]


def object_bounds(objects: list[bpy.types.Object]) -> tuple[list[float], list[float]]:
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph)
        for corner in evaluated.bound_box:
            world = evaluated.matrix_world @ Vector(corner)
            mins.x = min(mins.x, world.x)
            mins.y = min(mins.y, world.y)
            mins.z = min(mins.z, world.z)
            maxs.x = max(maxs.x, world.x)
            maxs.y = max(maxs.y, world.y)
            maxs.z = max(maxs.z, world.z)
    return [round(v, 3) for v in mins], [round(v, 3) for v in maxs]


def triangle_count(objects: list[bpy.types.Object]) -> int:
    total = 0
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for obj in objects:
        mesh = obj.evaluated_get(depsgraph).to_mesh()
        if mesh is None:
            continue
        total += sum(max(0, len(poly.vertices) - 2) for poly in mesh.polygons)
        obj.evaluated_get(depsgraph).to_mesh_clear()
    return total


def maybe_run_audit(objects: list[bpy.types.Object]) -> dict:
    """Use the DSH plugin's audit API when a headless preload supplied it."""
    K = globals().get("K")
    if K is None:
        return {"available": False, "reason": "no DSH Blender kernel in this process"}
    try:
        api = K.api("workflow.audit")
        names = [obj.name for obj in objects]
        mesh_result = api.call("mesh", {"objects": names, "self_intersect": True})
        scene_result = api.call("scene", {"summary_only": True, "self_intersect": True})

        mesh_brief = {
            key: mesh_result.get(key)
            for key in ("ok", "state", "verdict", "clean", "reason", "totals", "analysis", "note", "hint")
            if key in mesh_result
        }
        mesh_brief["nonpassObjects"] = [
            {
                key: obj.get(key)
                for key in (
                    "name",
                    "state",
                    "normals_state",
                    "normals_reason",
                    "signed_volume",
                    "boundary_edges",
                    "nonmanifold_edges",
                    "degenerate_faces",
                    "self_intersections",
                    "self_intersections_state",
                )
                if key in obj
            }
            for obj in (mesh_result.get("objects") or [])
            if obj.get("state") != "pass"
        ][:25]
        scene_brief = {
            key: scene_result.get(key)
            for key in ("ok", "state", "verdict", "clean", "reason", "totals", "note")
            if key in scene_result
        }
        scene_brief["worst"] = (scene_result.get("worst") or [])[:10]
        return {
            "available": True,
            "mesh": mesh_brief,
            "scene": scene_brief,
        }
    except Exception as exc:  # pragma: no cover - audit is optional
        return {"available": False, "reason": f"{type(exc).__name__}: {exc}"}


def main() -> None:
    started = time.time()
    scene = reset_scene()
    model_col = bpy.data.collections.new("COL_CIVIC_QUARTER")
    scene.collection.children.link(model_col)
    studio_col = bpy.data.collections.new("COL_STUDIO")
    scene.collection.children.link(studio_col)
    materials = create_materials()

    build_plaza(materials, model_col)
    build_obelisk(materials, model_col)
    build_civic_hall(materials, model_col)
    build_tower("TOWER-L", -5.05, 1.25, 5.25, materials, model_col, inner_side=1, accent=materials["cyan"])
    build_tower("TOWER-R", 5.05, 1.25, 4.55, materials, model_col, inner_side=-1, accent=materials["violet"])
    build_tower("TOWER-BL", -4.82, 4.32, 3.65, materials, model_col, inner_side=1, accent=materials["violet"])
    build_tower("TOWER-BR", 4.82, 4.32, 3.65, materials, model_col, inner_side=-1, accent=materials["cyan"])
    build_gate(materials, model_col)
    build_street_furniture(materials, model_col)

    # Drop the default cube if factory settings ever change.
    for obj in list(bpy.data.objects):
        if obj.name in {"Cube", "Light", "Camera"} and obj not in model_col.all_objects:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception:
                pass

    bpy.context.view_layer.update()
    model_meshes = model_objects(model_col)
    mins, maxs = object_bounds(model_meshes)
    tris = triangle_count(model_meshes)
    verts = sum(len(obj.data.vertices) for obj in model_meshes)
    print("MODEL_STATS", {"objects": len(model_meshes), "verts": verts, "tris": tris, "mins": mins, "maxs": maxs})

    # Select only the model for GLB export.
    for obj in bpy.context.view_layer.objects:
        obj.select_set(False)
    for obj in model_meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = model_meshes[0] if model_meshes else None
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_normals=True,
        export_tangents=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )
    print("EXPORTED", OUT_GLB, OUT_GLB.stat().st_size)

    for obj in bpy.context.view_layer.objects:
        obj.select_set(False)

    cam, _floor = setup_studio(scene, studio_col)
    glow_ok = setup_glow(scene)
    print("GLOW_ENABLED", glow_ok)

    render(
        scene,
        cam,
        OUT_HERO,
        location=(11.6, -17.4, 8.5),
        target=(0.0, 0.2, 2.15),
        lens=34.0,
    )
    render(
        scene,
        cam,
        OUT_AERIAL,
        location=(-9.8, -12.9, 12.8),
        target=(0.0, 0.7, 2.3),
        lens=38.0,
    )

    # Save the editable source scene with its studio setup.
    try:
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
    except Exception as exc:  # pragma: no cover
        print("BLEND_SAVE_FAILED", type(exc).__name__, str(exc)[:200])

    audit = maybe_run_audit(model_meshes)
    glb_bytes = OUT_GLB.read_bytes()
    manifest = {
        "asset": "civic_quarter",
        "generator": "scripts/blender/civic_quarter.py",
        "blender": bpy.app.version_string,
        "units": "metres",
        "coordinateSystem": {
            "authoring": "Blender Z-up; entry faces -Y",
            "runtime": "Three.js Y-up; loaded at x=0, z=-16.2 with no extra rotation (glTF maps Blender -Y to +Z, so the gate faces the bridge)",
            "scale": "1 unit = 1 m",
        },
        "objects": len(model_meshes),
        "vertices": verts,
        "triangles": tris,
        "bounds": {"min": mins, "max": maxs, "size": [round(maxs[i] - mins[i], 3) for i in range(3)]},
        "materials": sorted(m.name for m in bpy.data.materials if m.name.startswith("MAT-CQ-")),
        "exports": {
            "glb": {
                "path": "public/models/civic_quarter.glb",
                "bytes": len(glb_bytes),
                "sha256": hashlib.sha256(glb_bytes).hexdigest(),
            }
        },
        "previews": {
            "hero": "docs/visuals/civic_quarter_hero.png",
            "aerial": "docs/visuals/civic_quarter_aerial.png",
        },
        "audit": audit,
        "elapsedSec": round(time.time() - started, 2),
    }
    OUT_MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("MANIFEST_WRITTEN", OUT_MANIFEST)
    print("DONE_SECONDS", round(time.time() - started, 2))


if __name__ == "__main__":
    main()
