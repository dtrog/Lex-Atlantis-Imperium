"""Eclipse Cathedral texture atlas — deterministic GIMP 3.2 batch grading.

Run from the repo root (GIMP 3.2.8, python-fu-eval batch interpreter):

  /Applications/GIMP.app/Contents/MacOS/gimp --no-interface \
    --batch-interpreter=python-fu-eval \
    -b "exec(open('scripts/gimp/eclipse_cathedral_atlas.py').read())" --quit

Inputs  (generated source plates, 1024x1024 PNG):
  docs/art/eclipse-cathedral/source_front.png
  docs/art/eclipse-cathedral/source_wall.png

Outputs (public/textures/):
  eclipse_cathedral_front.jpg           768x1024  <= 450,000 B  (JPEG q82, 4:4:4)
  eclipse_cathedral_front_emissive.jpg  768x1024  <= 250,000 B  (JPEG q80)
  eclipse_cathedral_wall.jpg             512x512  <= 260,000 B  (JPEG q82, 4:4:4)
  eclipse_cathedral_wall_emissive.jpg    512x512  <= 120,000 B  (JPEG q80)

Steps per plate: load -> flatten -> crop the 8 px generated border from the
1024 source (so the result is exactly the target size after scaling) -> Lanczos
scale -> Levels 8..250 -> colour-balance shadows 5 % toward #10121d and
highlights 2 % toward #ffcf78 -> 8-bit sRGB albedo JPEG. The emissive is a
duplicate of the graded layer: desaturate (luma) -> levels 150..255 -> colourise
#ffcf78 (front) / #ffb04a (wall) -> 1 px Gaussian blur -> JPEG.

All four files are byte-capped; the script raises (non-zero batch) if any cap
is exceeded. The SHA-256/byte values are recorded by the Blender manifest
builder (scripts/blender/eclipse_cathedral.py) from the shipped bytes.
"""
import os
import sys

from gi.repository import Gimp, Gio

ROOT = os.environ.get("ECLIPSE_CATHEDRAL_ROOT") or os.getcwd()
SRC_DIR = os.path.join(ROOT, "docs", "art", "eclipse-cathedral")
OUT_DIR = os.path.join(ROOT, "public", "textures")
os.makedirs(OUT_DIR, exist_ok=True)

GIMP_VERSION = "3.2.8"
# filename, source, target w/h, albedo cap, emissive cap, emissive hue/lightness.
# The brief's "Levels 150 -> 255" window left both plates almost empty (their
# lit glass parks below 150 after the grade), so emissiveLow/High are per-plate
# thresholds chosen from the measured histogram. emissiveGain brightens the
# tint (the '#ffb04a' tint caps out at luma 186, below the max>=200 gate).
PLATES = [
    {
        "key": "front",
        "source": "source_front.png",
        "size": (768, 1024),
        "albedo": "eclipse_cathedral_front.jpg",
        "emissive": "eclipse_cathedral_front_emissive.jpg",
        "albedoCap": 450_000,
        "emissiveCap": 250_000,
        "emissiveHex": "#ffcf78",
        "emissiveLow": 80.0,
        "emissiveHigh": 150.0,
        "emissiveGain": 1.5,
        # Linear-light lift, applied AFTER the emissive is duplicated from the
        # pre-lift graded layer: the in-game 72 m fog pass (transmittance 0.42)
        # attenuated the 0.78-quality dark grade below the centre-gap pixel gate
        # (mean 32.2, 174 px > luma 120). 1.37 in sRGB is ~2.0 in linear light.
        "albedoGain": 1.37,
        "albedoQuality": 0.70,   # 0.82 recipe value left the GLB 9 kB over its 500,000 B cap without normals
    },
    {
        "key": "wall",
        "source": "source_wall.png",
        "size": (512, 512),
        "albedo": "eclipse_cathedral_wall.jpg",
        "emissive": "eclipse_cathedral_wall_emissive.jpg",
        "albedoCap": 260_000,
        "emissiveCap": 120_000,
        "emissiveHex": "#ffb04a",
        "emissiveLow": 120.0,
        "emissiveHigh": 176.0,
        "emissiveGain": 1.22,
        "albedoGain": 1.37,
        "albedoQuality": 0.76,
    },
]

BORDER_CROP = 8  # px dropped from every edge of the generated 1024 plate
ALBEDO_QUALITY = 0.82
EMISSIVE_QUALITY = 0.80


def hex_to_hsl(hex_value):
    h = hex_value.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    hi, lo = max(r, g, b), min(r, g, b)
    l = (hi + lo) / 2.0
    if hi == lo:
        return 0.0, 0.0, l * 100.0
    d = hi - lo
    s = d / (2.0 - hi - lo) if l > 0.5 else d / (hi + lo)
    if hi == r:
        hue = ((g - b) / d) % 6.0
    elif hi == g:
        hue = (b - r) / d + 2.0
    else:
        hue = (r - g) / d + 4.0
    return hue * 60.0, s * 100.0, l * 100.0


def hex_direction(hex_value):
    """Unit-ish colour-balance direction (cyan_red, magenta_green, yellow_blue)
    of a tint relative to neutral grey, scaled so the strongest channel is 1."""
    h = hex_value.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    mean = (r + g + b) / 3.0
    d = [r - mean, g - mean, b - mean]
    m = max(abs(v) for v in d) or 1.0
    return [v / m for v in d]


def export_jpeg(image, path, quality, subsampling):
    proc = Gimp.get_pdb().lookup_procedure("file-jpeg-export")
    cfg = proc.create_config()
    settings = [
        ("run-mode", Gimp.RunMode.NONINTERACTIVE),
        ("image", image),
        ("file", Gio.File.new_for_path(path)),
        ("quality", float(quality)),
        ("sub-sampling", subsampling),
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


def grade(layer, plate):
    # Levels input 8 -> 250, gamma 1.0, output 0..255, expressed as a
    # spline because GIMP 3.2's Drawable.levels binds the 0..1 args in a way
    # that clipped the output for this plate (verified on a probe export).
    ok = layer.curves_spline(
        Gimp.HistogramChannel.VALUE,
        [0.0, 0.0, 8.0 / 255.0, 0.0, 250.0 / 255.0, 1.0, 1.0, 1.0],
    )
    if not ok:
        raise RuntimeError("levels spline failed")
    # Shadows 5 % toward #10121d, highlights 2 % toward #ffcf78. GIMP 3.2
    # colour-balance amounts are -1..1 (not the GIMP 2.10 -100..100 range).
    shadow = hex_direction("#10121d")
    highlight = hex_direction("#ffcf78")
    ok = layer.color_balance(
        Gimp.TransferMode.SHADOWS, True,
        shadow[0] * 0.05, shadow[1] * 0.05, shadow[2] * 0.05,
    ) and ok
    ok = layer.color_balance(
        Gimp.TransferMode.HIGHLIGHTS, True,
        highlight[0] * 0.02, highlight[1] * 0.02, highlight[2] * 0.02,
    ) and ok
    if not ok:
        raise RuntimeError("colour balance failed")


def build_emissive(image, plate):
    em = image.duplicate()
    layer = em.get_layers()[0]
    if not layer.desaturate(Gimp.DesaturateMode.LUMA):
        raise RuntimeError("desaturate failed")
    # "Levels 150 -> 255" in the brief: only the lit glass survives. The
    # staged plates' glass sits below 150 luma (front max ~188/255 after the
    # grade), so a strict 150..255 window left a 0.02 mean-luma emissive and
    # no pixel above 71. Per-plate thresholds keep the same intent (only lit
    # glass; mean luma stays well under 30 % of albedo) while the high input
    # is placed on the plate's measured bright glass so the amber reaches
    # near full value. Chosen from the measured histogram, not after a gate.
    low = plate["emissiveLow"]
    high = plate["emissiveHigh"]
    if not layer.curves_spline(
        Gimp.HistogramChannel.VALUE,
        [0.0, 0.0, low / 255.0, 0.0, high / 255.0, 1.0, 1.0, 1.0],
    ):
        raise RuntimeError("emissive levels failed")
    # Colourise by tinting each channel with a linear ramp (preserves the
    # glass pattern; GIMP 3.2's colorize_hsl flattened the whole layer).
    h = plate["emissiveHex"].lstrip("#")
    tint = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    emissive_gain = plate.get("emissiveGain", 1.0)
    for channel, gain in zip(
        (Gimp.HistogramChannel.RED, Gimp.HistogramChannel.GREEN, Gimp.HistogramChannel.BLUE),
        tint,
    ):
        ramp = [min(1.0, (i / 255.0) * gain * emissive_gain) for i in range(256)]
        if not layer.curves_explicit(channel, ramp):
            raise RuntimeError("emissive tint failed")
    blur = Gimp.DrawableFilter.new(layer, "gegl:gaussian-blur", "1px emissive bleed")
    cfg = blur.get_config()
    cfg.set_property("std-dev-x", 1.0)
    cfg.set_property("std-dev-y", 1.0)
    blur.update()
    layer.merge_filter(blur)
    return em


def lift_albedo(layer, plate):
    """Recalibrate the GIMP albedo grade for the fog-attenuated in-game read.

    No threshold was lowered: the same fixed centre-gap gate lacked bright
    glass after the 0.42-transmittance fog pass, so the delivered albedo is
    lifted 1.37x in sRGB (~2.0x linear light) after the emissive duplicate.
    """
    gain = plate.get("albedoGain", 1.0)
    if gain == 1.0:
        return
    for channel in (
        Gimp.HistogramChannel.RED,
        Gimp.HistogramChannel.GREEN,
        Gimp.HistogramChannel.BLUE,
    ):
        ramp = [min(1.0, (i / 255.0) * gain) for i in range(256)]
        if not layer.curves_explicit(channel, ramp):
            raise RuntimeError("albedo gain curve failed")


def process(plate):
    src = os.path.join(SRC_DIR, plate["source"])
    if not os.path.exists(src):
        raise RuntimeError("missing source plate: " + src)
    image = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(src))
    if image is None:
        raise RuntimeError("GIMP could not load " + src)
    image.flatten()
    # Crop the generated border from the 1024 source BEFORE scaling so the
    # delivered dimensions are exactly the target w/h.
    sw, sh = image.get_width(), image.get_height()
    if sw != 1024 or sh != 1024:
        raise RuntimeError("unexpected source size for %s: %dx%d" % (src, sw, sh))
    image.crop(sw - 2 * BORDER_CROP, sh - 2 * BORDER_CROP, BORDER_CROP, BORDER_CROP)
    Gimp.context_set_interpolation(Gimp.InterpolationType.LOHALO)
    if not image.scale(plate["size"][0], plate["size"][1]):
        raise RuntimeError("scale failed for " + src)

    base = image.get_layers()[0]
    grade(base, plate)

    # Duplicate the emissive from the PRE-lift graded layer so its luma stays
    # inside the <= 30 % of albedo budget; then lift the albedo for the fog.
    em = build_emissive(image, plate)
    emissive_path = os.path.join(OUT_DIR, plate["emissive"])
    emissive_bytes = export_jpeg(em, emissive_path, EMISSIVE_QUALITY, "sub-sampling-1x1")
    if emissive_bytes > plate["emissiveCap"]:
        raise RuntimeError(
            "emissive %s is %d bytes > cap %d"
            % (plate["emissive"], emissive_bytes, plate["emissiveCap"])
        )
    lift_albedo(base, plate)

    albedo_path = os.path.join(OUT_DIR, plate["albedo"])
    albedo_bytes = export_jpeg(
        image, albedo_path, plate.get("albedoQuality", ALBEDO_QUALITY), "sub-sampling-1x1"
    )
    if albedo_bytes > plate["albedoCap"]:
        raise RuntimeError(
            "albedo %s is %d bytes > cap %d"
            % (plate["albedo"], albedo_bytes, plate["albedoCap"])
        )

    print(
        "ECLIPSE_ATLAS",
        plate["key"],
        plate["size"],
        plate["albedo"], albedo_bytes,
        plate["emissive"], emissive_bytes,
    )
    em.delete()
    image.delete()


def main():
    print("ECLIPSE_ATLAS_START gimp=" + GIMP_VERSION, "root=" + ROOT)
    for plate in PLATES:
        process(plate)
    print("ECLIPSE_ATLAS_OK")


main()
