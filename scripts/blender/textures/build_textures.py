#!/usr/bin/env python3
"""First texture/decal crop pass for Lex Atlantis: Imperium (Wave 5).

Crops reusable, colour-corrected texture sources out of the existing 2D artwork
plates and writes docs/blender/texture_sources_manifest.json.  This is the PIL
half of the pipeline; scripts/blender/basilica_rose_window.py (Blender) consumes
scripts/blender/textures/basilica_rose.jpg + basilica_rose_emissive.jpg.

Run from the repository root with any Python 3 that has Pillow installed:

    python3 scripts/blender/textures/build_textures.py

The script is deterministic: fixed crop rects, fixed enhancement constants, no
randomness, no network.  Every number in the manifest (bytes, sha256, sizes) is
measured from the files written in this run.

What it produces
----------------
scripts/blender/textures/basilica_rose.jpg            768x768  hero rose window (used by the GLB)
scripts/blender/textures/basilica_rose_emissive.jpg   768x768  warm glass-only emissive mask (GLB emissive map)
scripts/blender/textures/basilica_floor_ring.jpg      768x478  candidate: Basilica dais / BFT floor ring
scripts/blender/textures/nocturne_bar_still.jpg       562x768  candidate: Nocturne bar, stills + automata
scripts/blender/textures/cursus_pulvinar_panel.jpg    678x768  candidate: Cursus pulvinar (Imperator's box) panel
docs/blender/texture_sources_manifest.json                      provenance + measured hashes/sizes
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[3]
TEX_DIR = ROOT / "scripts" / "blender" / "textures"
MANIFEST = ROOT / "docs" / "blender" / "texture_sources_manifest.json"
TEX_REL = "scripts/blender/textures"

SRC_BASILICA = "src/assets/images/lore_doctrine_basilica_1796066279679.jpg"
SRC_TAVERN = "src/assets/images/lore_tavern_vice_domus.jpg"
SRC_CURSUS = "src/assets/images/lore_ludi_cursus_racing.jpg"

JPEG_QUALITY = 90
ROSE_SIZE = 768

# PIL crop boxes are (left, upper, right, lower) with right/lower EXCLUSIVE.
# Rose: measured on the plate (1376x768).  The round stone ring of the rose
# window spans roughly x 856..990, y 95..229; centre ~ (923, 162), radius ~67 px.
# The square is centred on the roundel so the circular mesh disc (UV 0..1)
# trims the masonry corners and lands the stone ring on the decal rim.
ROSE_CROP = (856, 95, 990, 229)

# Candidate future decals (mild enhancement only; no GLB built yet).
FLOOR_CROP = (670, 535, 895, 675)        # Basilica dais ring + BFT emitter well
NOCTURNE_CROP = (400, 195, 660, 550)     # Nocturne stills / bottle shelf / automata / bar
CURSUS_CROP = (775, 58, 1015, 330)       # Cursus pulvinar: eagle pediment + crimson cloth


def sha256_file(path: Path):
    data = path.read_bytes()
    return hashlib.sha256(data).hexdigest(), len(data)


def smoothstep(a: float, b: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3.0 - 2.0 * t)


def enhance_rose() -> Image.Image:
    """Crop -> 768 LANCZOS -> brighten/contrast/saturate -> unsharp -> soft bloom."""
    src = Image.open(ROOT / SRC_BASILICA).convert("RGB")
    img = src.crop(ROSE_CROP).resize((ROSE_SIZE, ROSE_SIZE), Image.LANCZOS)
    img = ImageEnhance.Brightness(img).enhance(1.28)
    img = ImageEnhance.Contrast(img).enhance(1.18)
    img = ImageEnhance.Color(img).enhance(1.45)
    img = img.filter(ImageFilter.UnsharpMask(radius=2.4, percent=110, threshold=2))
    blurred = img.filter(ImageFilter.GaussianBlur(radius=11))
    img = ImageChops.screen(img, ImageEnhance.Brightness(blurred).enhance(0.55))
    return img


def make_emissive(rose: Image.Image) -> Image.Image:
    """Glass-only warm emissive mask derived from the enhanced rose texture.

    Luminance gates the stone tracery (dark, low emission); warmth (R-G) removes
    the cool teal masonry from the glow.  Output is a warm pink-white map that
    multiplies the GLB's emissiveFactor (0.9); it is not a second source crop.
    """
    w, h = rose.size
    src = rose.load()
    out = Image.new("RGB", (w, h))
    dst = out.load()
    for y in range(h):
        for x in range(w):
            rf, gf, bf = (v / 255.0 for v in src[x, y])
            lum = 0.2126 * rf + 0.7152 * gf + 0.0722 * bf
            warm = smoothstep(0.005, 0.20, rf - gf)
            light = smoothstep(0.07, 0.50, lum)
            mask = light * (0.30 + 0.70 * warm)
            er = min(1.0, rf * mask * 1.22)
            eg = min(1.0, gf * mask * 1.05) * 0.90
            eb = min(1.0, bf * mask * 1.05) * 0.84
            dst[x, y] = (int(er * 255), int(eg * 255), int(eb * 255))
    return out


def crop_candidate(source_rel: str, box, max_side: int, bright: float, contrast: float,
                   color: float, sharpen: float = 1.6) -> Image.Image:
    src = Image.open(ROOT / source_rel).convert("RGB")
    img = src.crop(box)
    w, h = img.size
    s = max_side / float(max(w, h))
    nw, nh = round(w * s), round(h * s)
    img = img.resize((nw, nh), Image.LANCZOS)
    img = ImageEnhance.Brightness(img).enhance(bright)
    img = ImageEnhance.Contrast(img).enhance(contrast)
    img = ImageEnhance.Color(img).enhance(color)
    img = img.filter(ImageFilter.UnsharpMask(radius=sharpen, percent=80, threshold=2))
    return img


def main() -> None:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)

    rose = enhance_rose()
    rose_path = TEX_DIR / "basilica_rose.jpg"
    rose.save(rose_path, quality=JPEG_QUALITY, optimize=True, progressive=False)

    emissive = make_emissive(rose)
    emissive_path = TEX_DIR / "basilica_rose_emissive.jpg"
    emissive.save(emissive_path, quality=JPEG_QUALITY, optimize=True, progressive=False)

    floor = crop_candidate(SRC_BASILICA, FLOOR_CROP, 768, 1.05, 1.05, 1.10)
    floor_path = TEX_DIR / "basilica_floor_ring.jpg"
    floor.save(floor_path, quality=JPEG_QUALITY, optimize=True, progressive=False)

    bar = crop_candidate(SRC_TAVERN, NOCTURNE_CROP, 768, 1.08, 1.06, 1.10)
    bar_path = TEX_DIR / "nocturne_bar_still.jpg"
    bar.save(bar_path, quality=JPEG_QUALITY, optimize=True, progressive=False)

    pulvinar = crop_candidate(SRC_CURSUS, CURSUS_CROP, 768, 1.08, 1.06, 1.10)
    pulvinar_path = TEX_DIR / "cursus_pulvinar_panel.jpg"
    pulvinar.save(pulvinar_path, quality=JPEG_QUALITY, optimize=True, progressive=False)

    # ---- provenance (all values measured from disk in this run) ----
    src_b_sha, src_b_bytes = sha256_file(ROOT / SRC_BASILICA)
    src_t_sha, src_t_bytes = sha256_file(ROOT / SRC_TAVERN)
    src_c_sha, src_c_bytes = sha256_file(ROOT / SRC_CURSUS)

    sources = [
        {"id": "lore_doctrine_basilica", "plate": "LIII", "title": "Basilica of Precedent",
         "path": SRC_BASILICA, "width": 1376, "height": 768, "bytes": src_b_bytes, "sha256": src_b_sha},
        {"id": "lore_tavern_vice_domus", "plate": "IV", "title": "Nocturne Tavern & Vice",
         "path": SRC_TAVERN, "width": 1344, "height": 756, "bytes": src_t_bytes, "sha256": src_t_sha},
        {"id": "lore_ludi_cursus_racing", "plate": "IX", "title": "The Ludi Cursus",
         "path": SRC_CURSUS, "width": 1344, "height": 756, "bytes": src_c_bytes, "sha256": src_c_sha},
    ]

    def out_entry(path: Path, source_id: str, source_path: str, source_sha: str,
                  box, out_w: int, out_h: int, transform: str, purpose: str,
                  intended_use: str, status: str, derived_from: str | None = None):
        sha, nbytes = sha256_file(path)
        img = Image.open(path)
        assert img.size == (out_w, out_h), (path, img.size)
        e = {
            "id": path.stem,
            "output": f"{TEX_REL}/{path.name}",
            "format": img.format,
            "mode": img.mode,
            "width": out_w,
            "height": out_h,
            "bytes": nbytes,
            "sha256": sha,
            "sourceId": source_id,
            "sourcePath": source_path,
            "sourceSha256": source_sha,
            "cropRectPx": None if box is None else {
                "left": box[0], "top": box[1], "right": box[2], "bottom": box[3],
                "width": box[2] - box[0], "height": box[3] - box[1],
                "note": "PIL box, right/bottom exclusive, pixel coords in the native source plate",
            },
            "transform": transform,
            "purpose": purpose,
            "intendedUse": intended_use,
            "status": status,
        }
        if derived_from:
            e["derivedFrom"] = derived_from
        return e

    rose_sha, rose_bytes = sha256_file(rose_path)
    emissive_sha, emissive_bytes = sha256_file(emissive_path)

    entries = [
        out_entry(
            rose_path, "lore_doctrine_basilica", SRC_BASILICA, src_b_sha,
            ROSE_CROP, ROSE_SIZE, ROSE_SIZE,
            "crop 134x134 -> LANCZOS 768x768; brightness x1.28, contrast x1.18, "
            "colour x1.45; unsharp (r2.4, 110%, thr2); screen-blend gaussian blur r11 @55% (soft bloom)",
            "Hero rose-window glass texture for the first textured decal GLB",
            "Basilica apse rose window decal (public/models/basilica_rose_window.glb): baseColorTexture",
            "delivered",
        ),
        out_entry(
            emissive_path, "lore_doctrine_basilica", SRC_BASILICA, src_b_sha,
            None, ROSE_SIZE, ROSE_SIZE,
            "derived per-pixel from basilica_rose.jpg: light=smoothstep(0.07..0.50, luma), "
            "warm=smoothstep(0.005..0.20, R-G); out=(R*1.22, G*1.05*0.90, B*1.05*0.84)*light*(0.30+0.70*warm)",
            "Warm glass-only emissive mask so the stone tracery stays dark while the petals glow",
            "Basilica apse rose window decal (public/models/basilica_rose_window.glb): emissiveTexture",
            "delivered", derived_from=f"{TEX_REL}/basilica_rose.jpg",
        ),
        out_entry(
            floor_path, "lore_doctrine_basilica", SRC_BASILICA, src_b_sha,
            FLOOR_CROP, floor.width, floor.height,
            "crop 225x140 -> LANCZOS 768x478; brightness x1.05, contrast x1.05, colour x1.10; unsharp (r1.6, 80%, thr2)",
            "Candidate decal source: cyan BFT emitter dais and concentric floor ring",
            "Future floor / dais glow decal under the BFT council well (Basilica interior); "
            "not wired, no GLB produced in this pass",
            "candidate",
        ),
        out_entry(
            bar_path, "lore_tavern_vice_domus", SRC_TAVERN, src_t_sha,
            NOCTURNE_CROP, bar.width, bar.height,
            "crop 260x355 -> LANCZOS 562x768; brightness x1.08, contrast x1.06, colour x1.10; unsharp (r1.6, 80%, thr2)",
            "Candidate decal source: Nocturne back-bar - copper Soma stills, cyan glassware, "
            "brass automaton tapsters, bottle shelf and carved bar front",
            "Future wall mural / back-bar panel decal for the Nocturne tavern interior; "
            "not wired, no GLB produced in this pass",
            "candidate",
        ),
        out_entry(
            pulvinar_path, "lore_ludi_cursus_racing", SRC_CURSUS, src_c_sha,
            CURSUS_CROP, pulvinar.width, pulvinar.height,
            "crop 240x272 -> LANCZOS 678x768; brightness x1.08, contrast x1.06, colour x1.10; unsharp (r1.6, 80%, thr2)",
            "Candidate decal source: Cursus pulvinar (Imperator's box) - gilded eagle pediment, "
            "crimson swags and banners, columns",
            "Future arena wall panel / box-front decal for the Circus Maximus (Ludi Cursus) grandstand; "
            "not wired, no GLB produced in this pass",
            "candidate",
        ),
    ]

    manifest = {
        "schema": "lex-atlantis-texture-sources/v1",
        "wave": 5,
        "pass": "first texture / decal crop pass",
        "generatedBy": "scripts/blender/textures/build_textures.py",
        "tool": "Pillow (PIL) crop + colour enhance + JPEG encode; no generative image model used",
        "runCommand": "python3 scripts/blender/textures/build_textures.py",
        "notes": [
            "All crops are derived from the existing 97-plate 2D artwork in src/assets/images; no new files were added there.",
            "Crop rects are PIL boxes (left, top, right, bottom) in native plate pixels, right/bottom exclusive.",
            "Output textures are sRGB 8-bit JPEG, opaque (no alpha channel). The rose texture is deliberately opaque: it includes the dark glass and stone tracery of the roundel.",
            "Primary delivered pair: basilica_rose.jpg (baseColorTexture) + basilica_rose_emissive.jpg (emissiveTexture), consumed by scripts/blender/basilica_rose_window.py.",
            "The other three JPEGs are candidate sources only for future decals; they are not referenced by any GLB or app code in this pass.",
            "Enhancement is baked into the pixels (brightness/contrast/saturation, unsharp mask, soft bloom on the rose) - it is not a live shader.",
        ],
        "sources": sources,
        "entries": entries,
        "delivered": {
            "asset": "basilica_rose_window",
            "glb": "public/models/basilica_rose_window.glb",
            "glbManifest": "docs/blender/basilica_rose_window_manifest.json",
            "generator": "scripts/blender/basilica_rose_window.py",
            "baseColorTexture": {
                "path": f"{TEX_REL}/basilica_rose.jpg", "width": ROSE_SIZE, "height": ROSE_SIZE,
                "bytes": rose_bytes, "sha256": rose_sha,
            },
            "emissiveTexture": {
                "path": f"{TEX_REL}/basilica_rose_emissive.jpg", "width": ROSE_SIZE, "height": ROSE_SIZE,
                "bytes": emissive_bytes, "sha256": emissive_sha,
            },
        },
    }
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print("TEXTURE_SOURCES_MANIFEST", str(MANIFEST), MANIFEST.stat().st_size, "bytes")
    for e in entries:
        print("TEXTURE", e["output"], f'{e["width"]}x{e["height"]}', e["bytes"], e["sha256"][:16])


if __name__ == "__main__":
    main()
