---
name: gimpi-modeling
description: 'GIMP 3.2 batch texture/image pipeline for Lex Atlantis: Imperium — grade, emissive-map, atlas and polish game art with GIMP 3.2 Python-Fu (no GUI), then land it in public/textures with a manifest and Three.js wiring.'
whenToUse: 'Use when producing, grading, downscaling, atlasing or emissive-mapping 2D game art for Lex Atlantis: Imperium with GIMP, when editing the repo GIMP scripts under scripts/gimp, or when turning an image-gen output into a shipped texture with provenance.'
---

# Lex Atlantis — GIMPI Modeling (GIMP 3.2 batch art)

Repo-specific companion to the image tools (`generate_image`, `edit_image`) and the
Blender skills (`blender-modeling`, `lex-blender-world-art`). GIMP is the batch
2D step between a generated/source plate and a shipped texture. This file covers
only how that work lands in this repository; for GIMP's own batch semantics see the
scripts in `scripts/gimp/` and `scripts/gimp-polish-atlantis-art.py` (they are the
working reference implementations).

## When to reach for GIMP vs the image tools

- **`generate_image` / `edit_image`** first when the asset needs to be *synthesized*
  (new plate, restyle, identity-preserving edit). Google default may 402 on
  prepayment; the logged-in `google-sub` subscription provider works and is the
  fallback that has been used in this repo.
- **GIMP** when the asset needs *deterministic, reproducible* grading: crop borders,
  fixed-resolution rescale, tone/colour grading, luma→alpha/emissive maps, atlasing,
  JPEG export with byte caps, and anything that must be identical every run and
  survive an `npm run asset:check` audit.

## Tool & host

- GIMP 3.2.8 at `/Applications/GIMP.app/Contents/MacOS/gimp`. Batch uses Python-Fu,
  not Script-Fu (`--batch-interpreter=python-fu-eval`).
- **Command (always use `-n` when a GUI GIMP may be running, otherwise the batch can
  hand off to the GUI instance and hang):**

```bash
cd /Users/damientrog/antigravity/Lex-Atlantis-Imperium
/Applications/GIMP.app/Contents/MacOS/gimp -n -i -d -f --no-shm \
  --batch-interpreter=python-fu-eval \
  -b "exec(open('scripts/gimp/<script>.py').read())" \
  --quit
```

## Repo locations

- Source/seed plates: `docs/art/<family>/` (reference only, not shipped).
- Generator/polish scripts: `scripts/gimp/*.py` (the `-b` entry points) and
  `scripts/gimp-polish-atlantis-art.py`.
- Shipped textures: `public/textures/` (referenced by `/textures/<name>` at runtime
  and by `ASSET_PATHS` / `worldTexturesWave*.ts`). Do **not** add new art under
  `src/assets/images` — a 97-plate test asserts that set stays fixed.
- Provenance/manifest: `npm run asset:check` validates manifests under `docs/assets`
  against the files in `public/textures` and `public/models`.

## Pipeline (grade → emissive → export)

1. **Freeze the spec** in the script: per-plate source path, target size, border
   crop px, tone/colour targets, emissive thresholds, JPEG quality and a byte cap.
2. **Load & flatten:** `Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(path))`
   then `image.flatten()` (or `image.duplicate()` to keep the source layer).
3. **Crop** borders: `image.crop(width, height, offset_x, offset_y)`.
4. **Rescale** with LOHALO: `Gimp.context_set_interpolation(Gimp.InterpolationType.LOHALO)`
   then `image.scale(w, h)`.
5. **Grade** (verified 3.x API):
   - levels spline: `layer.curves_spline(Gimp.HistogramChannel.VALUE, [x,y, x,y, ...])`
   - per-channel tone: `layer.curves_explicit(channel, ramp256)` (256 ints 0..255)
   - colour balance: `layer.color_balance(mode, True, r, g, b)` (amounts −1..1;
     `Gimp.TransferMode.SHADOWS | Gimp.TransferMode.HIGHLIGHTS` for mode)
   - saturation: `layer.hue_saturation(Gimp.HueRange.ALL, 0.0, 0.0, saturation, 0.0)`
     (six args)
   - brightness/contrast: `layer.brightness_contrast(brightness, contrast)`
   - desaturate: `layer.desaturate(Gimp.DesaturateMode.LUMA)`
6. **Emissive map** (from `eclipse_cathedral_atlas.py`): duplicate layer →
   `desaturate(LUMA)` → `curves_spline(VALUE, [...])` threshold → per-channel tint via
   `curves_explicit` → 1 px `gegl:gaussian-blur`:
   ```python
   f = Gimp.DrawableFilter.new(layer, "gegl:gaussian-blur", "blur")
   cfg = f.get_config(); cfg.set_property("std-dev-x", 1.0); cfg.set_property("std-dev-y", 1.0)
   layer.merge_filter(f)
   ```
7. **Export JPEG** through PDB (no `file_jpeg_save` op):
   ```python
   proc = Gimp.get_pdb().lookup_procedure("file-jpeg-export")
   cfg = proc.create_config()
   cfg.set_property("run-mode", Gimp.RunMode.NONINTERACTIVE)
   cfg.set_property("image", image)
   cfg.set_property("file", Gio.File.new_for_path(out))
   cfg.set_property("quality", 0.78)
   cfg.set_property("sub-sampling", "sub-sampling-1x1")
   cfg.set_property("optimize", True)
   for flag in ("color-profile", "exif", "xmp", "iptc", "comment", "thumbnail"):
       cfg.set_property(flag, False)
   res = proc.run(cfg)
   assert res.index(0) == Gimp.PDBStatusType.SUCCESS, res.index(1)
   ```
8. **Verify and fail loud**: assert final pixel dimensions, `os.path.getsize(out)`
   within the byte cap, and print a structured `NAME_OK <path>` line. "Ran without
   error" is not evidence — assert the numbers.

## Landing the texture in the game

- Put the file under `public/textures/`, wire it into a `worldTexturesWave*.ts`
  manifest or a `THREE.TextureLoader` call, set `texture.colorSpace` and
  `texture.wrapS/wrapT` for tiling, and always keep a fallback (solid colour or the
  previous texture) plus a `data-*-texture-loaded="1|fallback"` marker so E2E and the
  world can see which path loaded.
- Dispose unused `THREE.Texture`/`MeshStandardMaterial` in component cleanup; keep the
  ink outline (`EdgesGeometry`) on top of any texture change — the look is ink +
  material + lighting, never a full-screen softening overlay.
- Run `npm run asset:check` and the focused E2E that samples that texture; capture a
  `docs/screenshots/*-live.png` and reference it from the matching guide.

## Checklist

1. Script is under `scripts/gimp/` and is the exact `-b` entry point (no inline
   `exec` drift); run it once and confirm the printed `NAME_OK` + dims + bytes.
2. Output lands in `public/textures/`, not `src/assets/images`.
3. Manifest updated so `npm run asset:check` passes.
4. Game wiring has a fallback + a `data-*-texture-loaded` marker and disposes cleanly.
5. Screenshot captured and embedded in the right `docs/*.md`; docs test still passes.
6. `npm run lint`, `npm run build`, focused unit test and the focused E2E are green.
