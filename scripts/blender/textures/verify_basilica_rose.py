#!/usr/bin/env python3
"""Independent verification of the Basilica rose-window decal delivery.

Reads the files on disk (NOT Blender state), recomputes every hash/size, parses
the actual GLB JSON + BIN chunks and decodes the embedded images with Pillow, and
cross-checks docs/blender/basilica_rose_window_manifest.json plus the texture
provenance manifest.  Exits 0 only if all checks pass.

    python3 scripts/blender/textures/verify_basilica_rose.py

No third-party dependency beyond Pillow (used only to decode the embedded JPEGs
and confirm 768x768 dimensions).
"""

from __future__ import annotations

import hashlib
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
MANIFEST_REL = "docs/blender/basilica_rose_window_manifest.json"
TEX_MANIFEST_REL = "docs/blender/texture_sources_manifest.json"

fails: list[str] = []
warns: list[str] = []


def check(cond, msg):
    if cond:
        print("  ok   ", msg)
    else:
        print("  FAIL ", msg)
        fails.append(msg)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def md5(path: Path) -> str:
    return hashlib.md5(path.read_bytes()).hexdigest()


def parse_glb(path: Path):
    data = path.read_bytes()
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    jlen, jtype = struct.unpack_from("<II", data, 12)
    doc = json.loads(data[20:20 + jlen].decode("utf-8"))
    off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, off)
    bin_data = data[off + 8: off + 8 + blen]
    return data, version, length, doc, bin_data


def image_bytes(doc, bin_data, idx):
    img = doc["images"][idx]
    bv = doc["bufferViews"][img["bufferView"]]
    st = bv.get("byteOffset", 0)
    return bin_data[st:st + bv["byteLength"]], img.get("mimeType")


def read_vec(doc, bin_data, idx, n):
    """Read an unnormalised float accessor (n components per element)."""
    a = doc["accessors"][idx]
    bv = doc["bufferViews"][a["bufferView"]]
    base = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride", 0) or (4 * n)
    return [struct.unpack_from("<" + "f" * n, bin_data, base + i * stride)
            for i in range(a["count"])]


def main() -> int:
    mp = ROOT / MANIFEST_REL
    if not mp.exists():
        print("MISSING manifest", mp)
        return 1
    m = json.loads(mp.read_text(encoding="utf-8"))
    print("== files on disk vs manifest ==")

    # ---- every hashed file in the manifest ----
    file_checks = [
        ("glb", m["glb"]["path"], m["glb"]["sha256"], m["glb"]["bytes"], True),
        ("baseColor texture", m["textureMaps"]["baseColorTexture"]["path"],
         m["textureMaps"]["baseColorTexture"]["sha256"],
         m["textureMaps"]["baseColorTexture"]["bytes"], True),
        ("emissive texture", m["textureMaps"]["emissiveTexture"]["path"],
         m["textureMaps"]["emissiveTexture"]["sha256"],
         m["textureMaps"]["emissiveTexture"]["bytes"], True),
        ("preview", m["preview"]["path"], m["preview"]["sha256"], m["preview"]["bytes"], True),
        ("blend", m["blend"]["path"], m["blend"]["sha256"], m["blend"]["bytes"], True),
        ("generator", m["generator"], m["generatorSha256"], None, False),
        ("texture builder", m["textureBuilder"], m["textureBuilderSha256"], None, False),
        ("texture sources manifest", m["textureSourcesManifest"]["path"],
         m["textureSourcesManifest"]["sha256"], m["textureSourcesManifest"]["bytes"], True),
    ]
    for label, rel, want_sha, want_bytes, want_md5 in file_checks:
        p = ROOT / rel
        check(p.exists(), f"{label} exists: {rel}")
        if not p.exists():
            continue
        got_sha = sha256(p)
        check(got_sha == want_sha, f"{label} sha256 matches manifest ({got_sha[:16]}...)")
        if want_bytes is not None:
            check(p.stat().st_size == want_bytes, f"{label} bytes matches manifest ({p.stat().st_size})")
        if label == "glb":
            check(md5(p) == m["glb"]["md5"], "GLB md5 matches manifest")
        elif label == "preview":
            check(md5(p) == m["preview"]["md5"], "preview md5 matches manifest")
        elif label == "blend":
            check(md5(p) == m["blend"]["md5"], "blend md5 matches manifest")

    # ---- GLB structure ----
    print("== GLB JSON/BIN ==")
    glb = ROOT / m["glb"]["path"]
    data, version, declared, doc, bin_data = parse_glb(glb)
    check(version == 2, "GLB version 2")
    check(declared == len(data), f"GLB declared length == actual ({len(data)})")
    check(len(data) <= 1_500_000, f"GLB <= 1.5 MB ({len(data)} bytes)")
    images = doc.get("images") or []
    textures = doc.get("textures") or []
    materials = doc.get("materials") or []
    check(len(images) >= 1, f"GLB images >= 1 (parsed {len(images)})")
    check(len(textures) >= 1, f"GLB textures >= 1 (parsed {len(textures)})")
    check(len(materials) == 1, f"GLB has 1 material ({len(materials)})")
    mat = materials[0]
    pbr = mat.get("pbrMetallicRoughness") or {}
    bct = pbr.get("baseColorTexture")
    emt = mat.get("emissiveTexture")
    check(isinstance(bct, dict) and "index" in bct, "material.pbrMetallicRoughness.baseColorTexture present")
    check(isinstance(emt, dict) and "index" in emt, "material.emissiveTexture present")
    check(mat.get("alphaMode", "OPAQUE") == "OPAQUE", "material alphaMode == OPAQUE")
    check(mat.get("doubleSided", False) is False, "material doubleSided == false")
    ef = mat.get("emissiveFactor")
    check(isinstance(ef, list) and len(ef) == 3 and 0.5 <= max(ef) <= 1.0,
          f"emissiveFactor present and in 0.5..1.0 ({ef})")
    check((mat.get("extensions") or {}) == {}, "no material extensions needed (KHR emissive strength not required)")

    # textures -> images
    base_idx = bct["index"] if isinstance(bct, dict) else None
    emit_idx = emt["index"] if isinstance(emt, dict) else None
    img_of_base = textures[base_idx].get("source") if base_idx is not None else None
    img_of_em = textures[emit_idx].get("source") if emit_idx is not None else None
    check(img_of_base is not None and img_of_em is not None, "texture indices resolve to image sources")
    check(img_of_base != img_of_em, "baseColorTexture and emissiveTexture are distinct images")

    # embedded image bytes / dims / equality with the texture files
    embedded = {}
    for idx, img in enumerate(images):
        raw, mime = image_bytes(doc, bin_data, idx)
        check(img.get("mimeType") == "image/jpeg", f"image[{idx}] {img.get('name')} is JPEG ({mime})")
        im = Image.open(io.BytesIO(raw))
        check(im.size == (768, 768), f"image[{idx}] {img.get('name')} decodes to 768x768 (got {im.size})")
        check(im.mode == "RGB", f"image[{idx}] is opaque RGB (mode {im.mode}, no alpha)")
        embedded[idx] = {"bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
                         "size": list(im.size), "mode": im.mode, "name": img.get("name")}
    if img_of_base is not None:
        check(embedded[img_of_base]["sha256"] == m["textureMaps"]["baseColorTexture"]["sha256"],
              "embedded baseColor image bytes == scripts/blender/textures/basilica_rose.jpg")
    if img_of_em is not None:
        check(embedded[img_of_em]["sha256"] == m["textureMaps"]["emissiveTexture"]["sha256"],
              "embedded emissive image bytes == scripts/blender/textures/basilica_rose_emissive.jpg")

    # geometry
    g = m["glb"]["check"]
    acc = doc.get("accessors") or []
    meshes = doc.get("meshes") or []
    nodes = doc.get("nodes") or []
    prims = [p for me in meshes for p in me.get("primitives", [])]
    check(len(prims) == 1, f"1 primitive ({len(prims)})")
    check(len(nodes) == 1 and "mesh" in nodes[0], "1 mesh node, no camera/light nodes")
    check("cameras" not in doc and "KHR_lights_punctual" not in (doc.get("extensionsUsed") or []),
          "no cameras/lights in GLB")
    pos = acc[prims[0]["attributes"]["POSITION"]]
    check([round(v, 4) for v in pos["min"]] == [-1.02, -1.02, -0.004]
          and [round(v, 4) for v in pos["max"]] == [1.02, 1.02, 0.0],
          f"POSITION bounds (Y-up) == +-1.02 x +-1.02 x [-0.004, 0] ({pos['min']} .. {pos['max']})")
    tris = acc[prims[0]["indices"]]["count"] // 3 if "indices" in prims[0] else pos["count"] // 3
    check(tris == 256, f"triangle count == 256 ({tris})")
    check(m["geometry"]["vertices"] == 130, "Blender unique vertex count == 130")
    check(pos["count"] == m["geometry"]["glbVertices"] == g["vertices"],
          f"GLB POSITION count == manifest glbVertices ({pos['count']} split vertices)")
    check("TEXCOORD_0" in prims[0]["attributes"], "TEXCOORD_0 present")
    check("NORMAL" in prims[0]["attributes"], "NORMAL present")
    uvs = read_vec(doc, bin_data, prims[0]["attributes"]["TEXCOORD_0"], 2)
    usize = read_vec(doc, bin_data, prims[0]["attributes"]["POSITION"], 3)
    u0 = min(u[0] for u in uvs); u1 = max(u[0] for u in uvs)
    v0 = min(u[1] for u in uvs); v1 = max(u[1] for u in uvs)
    check(abs(u0) < 1e-4 and abs(v0) < 1e-4 and abs(u1 - 1.0) < 1e-4 and abs(v1 - 1.0) < 1e-4,
          f"TEXCOORD_0 spans 0..1 ({u0:.4f}..{u1:.4f}, {v0:.4f}..{v1:.4f})")
    top_i = max(range(len(usize)), key=lambda i: usize[i][1])
    right_i = max(range(len(usize)), key=lambda i: usize[i][0])
    check(abs(uvs[top_i][0] - 0.5) < 0.01 and abs(uvs[top_i][1]) < 0.01,
          f"top vertex (+Y) UV = {tuple(round(x, 4) for x in uvs[top_i])} -> image top (v=0)")
    check(abs(uvs[right_i][0] - 1.0) < 0.01 and abs(uvs[right_i][1] - 0.5) < 0.01,
          f"right vertex (+X) UV = {tuple(round(x, 4) for x in uvs[right_i])} -> image right (u=1)")
    # front face normal (+Z) faces the viewer at z=0; backing is at z=-0.004
    nrm = read_vec(doc, bin_data, prims[0]["attributes"]["NORMAL"], 3)
    front = [n for p, n in zip(usize, nrm) if abs(p[2]) < 1e-5 and abs(n[2] - 1.0) < 1e-3]
    check(len(front) >= 64, f"front-face vertices at z=0 carry +Z normals ({len(front)} verts)")
    check(all(n[2] < 0.0 for p, n in zip(usize, nrm) if p[2] < -0.0039 and abs(n[2]) > 0.9),
          "backing vertices at z=-0.004 carry -Z normals")

    # ---- manifest cross-checks ----
    print("== manifest cross-checks ==")
    g = m["glb"]["check"]
    check(g["imageCount"] == len(images), f"manifest glb.check.imageCount == parsed ({len(images)})")
    check(g["textureCount"] == len(textures), f"manifest glb.check.textureCount == parsed ({len(textures)})")
    check(g["triangles"] == tris and m["summary"]["triangles"] == tris, "triangles consistent everywhere")
    check(g["vertices"] == pos["count"], "vertices consistent")
    check(g["materialCount"] == 1 and g["materials"][0].get("baseColorTexture") == base_idx
          and g["materials"][0].get("emissiveTexture") == emit_idx,
          "manifest material brief matches parsed material")
    check(abs(g["materials"][0]["emissiveFactor"][0] - 0.9) < 1e-4, "manifest emissiveFactor 0.9 matches")
    check(m["summary"]["glbBytes"] == len(data) and m["glb"]["bytes"] == len(data),
          "GLB bytes consistent")
    pl = m["placement"]
    check(pl["worldPosition"] == [-10.2, 2.75, -6.66], "placement worldPosition (-10.2, 2.75, -6.66)")
    check(pl["rotationEulerXYZ"] == [0.0, 0.0, 0.0] and pl["scale"] == [1.0, 1.0, 1.0],
          "placement rotation (0,0,0), scale (1,1,1)")
    check(pl["radiusM"] == 1.02, "placement radius 1.02")
    check(m["material"]["opaque"] is True and mat.get("alphaMode", "OPAQUE") == "OPAQUE",
          "material opaque (no alpha)")

    # preview dimensions
    pv = Image.open(ROOT / m["preview"]["path"])
    check(pv.size == (m["preview"]["width"], m["preview"]["height"]),
          f"preview is {m['preview']['width']}x{m['preview']['height']} (got {pv.size})")
    check(pv.size == (1200, 1200), "final preview is 1200x1200")
    check(pv.format == "PNG", "preview is PNG")
    check(m["audit"]["mesh"]["state"] == "pass" and m["audit"]["scene"]["state"] == "pass",
          "workflow.audit mesh + scene verdicts are pass")

    # ---- texture provenance manifest ----
    print("== texture_sources_manifest.json ==")
    tm = json.loads((ROOT / TEX_MANIFEST_REL).read_text(encoding="utf-8"))
    src_by_id = {s["id"]: s for s in tm["sources"]}
    for s in tm["sources"]:
        p = ROOT / s["path"]
        check(p.exists() and sha256(p) == s["sha256"] and p.stat().st_size == s["bytes"],
              f"source {s['id']} sha256/bytes match original plate")
    entries_by_out = {e["output"]: e for e in tm["entries"]}
    for rel in (m["textureMaps"]["baseColorTexture"]["path"],
                m["textureMaps"]["emissiveTexture"]["path"]):
        e = entries_by_out.get(rel)
        check(e is not None, f"texture_sources_manifest lists {rel}")
        if e:
            p = ROOT / rel
            check(sha256(p) == e["sha256"] and p.stat().st_size == e["bytes"],
                  f"{rel} sha256/bytes match texture_sources_manifest")
    hero = entries_by_out.get(m["textureMaps"]["baseColorTexture"]["path"], {})
    check(hero.get("cropRectPx", {}).get("left") == 856 and hero.get("cropRectPx", {}).get("top") == 95
          and hero.get("cropRectPx", {}).get("right") == 990 and hero.get("cropRectPx", {}).get("bottom") == 229,
          "rose crop rect 856,95,990,229 recorded")
    check(hero.get("outputSize") == [768, 768] or hero.get("width") == 768, "rose output 768x768 recorded")
    cands = [e for e in tm["entries"] if e.get("status") == "candidate"]
    check(len(cands) == 3, f"3 candidate future-decal crops documented ({len(cands)})")
    for c in cands:
        p = ROOT / c["output"]
        src_ok = c["cropRectPx"]["right"] <= src_by_id[c["sourceId"]]["width"] and \
            c["cropRectPx"]["bottom"] <= src_by_id[c["sourceId"]]["height"]
        check(p.exists() and sha256(p) == c["sha256"] and p.stat().st_size == c["bytes"] and src_ok,
              f"candidate {c['output']} hash/bytes/crop rect valid (crop {c['cropRectPx']['width']}x{c['cropRectPx']['height']} -> {c['width']}x{c['height']})")
    check(tm["delivered"]["baseColorTexture"]["sha256"] == m["textureMaps"]["baseColorTexture"]["sha256"],
          "texture manifest delivered baseColor sha matches decal manifest")
    check(tm["delivered"]["emissiveTexture"]["sha256"] == m["textureMaps"]["emissiveTexture"]["sha256"],
          "texture manifest delivered emissive sha matches decal manifest")

    print()
    print("RESULT", "PASS" if not fails else "FAIL", "-", f"{len(fails)} failures, {len(warns)} warnings")
    for w in warns:
        print("  warn", w)
    for f in fails:
        print("  FAIL", f)
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main())
