"""Skyline Gothic facade sheet — deterministic GIMP 3.2 batch crop/scale/grade.

Run from the repo root (GIMP 3.2.8, python-fu-eval batch interpreter):

  /Applications/GIMP.app/Contents/MacOS/gimp --no-interface \
    --batch-interpreter=python-fu-eval \
    -b "exec(open('scripts/gimp/skyline_facade_atlas.py').read())" --quit

Input  (staged generated plate, 768x1376 JPEG):
  docs/art/skyline-facade/source_a_768x1376.jpg
        3 vertical bays x 4 storeys, 12 lancets (amber + 2 cyan), full-bleed
        ink-black basalt, bottom fifth plain masonry. Chosen over source_b
        (brighter cyan load) and source_c (white sky margin).

Output (public/textures/):
  skyline_gothic_facade.jpg   768x1536   <= 900,000 B   (JPEG q86, 4:4:4)

Steps: load -> flatten -> crop the generated black side margin (14 px left,
14 px right) and the 4 px bottom lip (740x1372) -> Lanczos-family LOHALO scale
to exactly 768x1536 (the brief's 1:2 facade proportion; +3.8 % x, +12 % y) ->
shadows/midtones lift via one value curve so the ink-black basalt survives the
72 m FogExp2 pass as carved stone, windows kept warm -> JPEG.

The single sheet is used BOTH as `skylineMat.map` and `skylineMat.emissiveMap`
(on the shared material of all 8 skyline shells / 32 faces) at
`emissiveIntensity` 0.5; its dark stone sits below the glass, so no separate
thresholded emissive companion is shipped.

The curve points and quality below are the delivered grade. The script
raises (non-zero batch) when the output is not exactly 768x1536 or exceeds
the 900,000 B cap.
"""
import os

from gi.repository import Gimp, Gio

ROOT = os.environ.get("SKYLINE_FACADE_ROOT") or os.getcwd()
SRC = os.path.join(ROOT, "docs", "art", "skyline-facade", "source_a_768x1376.jpg")
OUT_DIR = os.path.join(ROOT, "public", "textures")
OUT = os.path.join(OUT_DIR, "skyline_gothic_facade.jpg")

GIMP_VERSION = "3.2.8"
SOURCE_SIZE = (768, 1376)
TARGET_SIZE = (768, 1536)
MAX_BYTES = 900_000
JPEG_QUALITY = 0.86

# Generated plate: pure black margins on the sides, a 4 px dark lip at the
# bottom. Crop to the masonry itself (x 14..754, y 0..1372).
CROP_X = 14
CROP_Y = 0
CROP_W = 740
CROP_H = 1372

# Value curve (input 0..1 -> output 0..1) applied after the scale.
# The generated plate is 47.4 % near-black (luma < 30 & max-min < 20, mean
# luma 45.7) — beautiful close up, but the overview's FogExp2 (transmittance
# ~0.5-0.7 on the eight towers) and the 0.95-roughness lighting wash pull it
# under the near-black mask. This curve lifts the soot floor to ~#2a2c38 and
# the mid courses to ~#4a4a58 while leaving the guardrail and the amber/cyan
# glass (>= 200) at their delivered warmth: same sheet, distance-graded.
CURVE_POINTS = [
    (0, 22),
    (16, 40),
    (32, 56),
    (64, 82),
    (96, 110),
    (128, 140),
    (160, 172),
    (200, 206),
    (235, 236),
    (255, 252),
]


def export_jpeg(image, path, quality):
    proc = Gimp.get_pdb().lookup_procedure("file-jpeg-export")
    cfg = proc.create_config()
    settings = [
        ("run-mode", Gimp.RunMode.NONINTERACTIVE),
        ("image", image),
        ("file", Gio.File.new_for_path(path)),
        ("quality", float(quality)),
        ("sub-sampling", "sub-sampling-1x1"),
        ("progressive", False),
        ("optimize", True),
        ("include-color-profile", False),
        ("include-exif", False),
        ("include-xmp", False),
        ("include-iptc", False),
        ("include-comment", False),
        ("include-thumbnail", False),
    ]
    for key, value in settings:
        cfg.set_property(key, value)
    result = proc.run(cfg)
    status = result.index(0)
    if status != Gimp.PDBStatusType.SUCCESS:
        raise RuntimeError("JPEG export failed for %s: %s" % (path, status))
    return os.path.getsize(path)


def main():
    print("SKYLINE_FACADE_START gimp=" + GIMP_VERSION, "root=" + ROOT)
    if not os.path.exists(SRC):
        raise RuntimeError("missing source plate: " + SRC)
    os.makedirs(OUT_DIR, exist_ok=True)

    image = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(SRC))
    if image is None:
        raise RuntimeError("GIMP could not load " + SRC)
    image.flatten()

    sw, sh = image.get_width(), image.get_height()
    if (sw, sh) != SOURCE_SIZE:
        raise RuntimeError("unexpected source size for %s: %dx%d" % (SRC, sw, sh))
    if (CROP_X + CROP_W > sw) or (CROP_Y + CROP_H > sh):
        raise RuntimeError("crop window is outside the source plate")

    # Drop the generated black side margins / bottom lip BEFORE scaling so the
    # delivered sheet is exactly the target size with no pure-black border.
    image.crop(CROP_W, CROP_H, CROP_X, CROP_Y)
    Gimp.context_set_interpolation(Gimp.InterpolationType.LOHALO)
    if not image.scale(TARGET_SIZE[0], TARGET_SIZE[1]):
        raise RuntimeError("scale failed for " + SRC)

    layer = image.get_layers()[0]
    spline = []
    for src, dst in CURVE_POINTS:
        spline.extend([src / 255.0, dst / 255.0])
    if not layer.curves_spline(Gimp.HistogramChannel.VALUE, spline):
        raise RuntimeError("skyline value curve failed")

    out_w, out_h = image.get_width(), image.get_height()
    if (out_w, out_h) != TARGET_SIZE:
        raise RuntimeError("graded sheet is %dx%d, expected %dx%d" % (out_w, out_h, *TARGET_SIZE))

    size = export_jpeg(image, OUT, JPEG_QUALITY)
    if size > MAX_BYTES:
        raise RuntimeError("skyline facade %s is %d bytes > cap %d" % (OUT, size, MAX_BYTES))

    print(
        "SKYLINE_FACADE_OK",
        "%dx%d" % (out_w, out_h),
        os.path.basename(OUT),
        size,
        "curvePts=%d" % len(CURVE_POINTS),
        "quality=%.2f" % JPEG_QUALITY,
    )
    image.delete()


main()
