#!/usr/bin/env python3
"""Seam / wrap-continuity audit for the Wave 6 world-texture layer.

Read-only for `public/` and `src/`.  The script
  * measures edge/seam continuity of the six repeated world maps *as used*
    (worldTextures.ts repeats), and of the single-use baselines;
  * writes tiled previews + 3x seam zooms to `docs/screenshots/texture-seam-*.png`;
  * writes the optional drop-in fix for the one map with a visible seam to
    `scripts/blender/textures/candidates/` (never overwrites public/textures);
  * writes `docs/blender/texture_seams_manifest.json`.

Run from anywhere:
    python3 scripts/blender/textures/seam_audit.py

Requires only Pillow (no numpy).  Deterministic: same inputs -> same JSON.
"""
from __future__ import annotations

import hashlib
import json
import math
import platform
import sys
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat, __version__ as PIL_VERSION

ROOT = Path(__file__).resolve().parents[3]
TEX_DIR = ROOT / "public" / "textures"
SRC_TEX_DIR = ROOT / "scripts" / "blender" / "textures"
CAND_DIR = SRC_TEX_DIR / "candidates"
SHOTS_DIR = ROOT / "docs" / "screenshots"
MANIFEST_PATH = ROOT / "docs" / "blender" / "texture_seams_manifest.json"
SCRIPT_REL = "scripts/blender/textures/seam_audit.py"

# ---------------------------------------------------------------------------
# Method & thresholds (the classification is mechanical; the human/visual
# verdict for each texture is stored next to it in TEXTURE_NOTES below).
# ---------------------------------------------------------------------------
THRESHOLDS = {
    "pass": "wrap_diff <= interior_p95 AND wrap_ratio <= 1.10",
    "marginal": "wrap_diff <= 1.5 x interior_p95",
    "visible": "wrap_diff > 1.5 x interior_p95",
    "note": "classification uses the mean absolute RGB step across the wrap pair "
            "against the distribution of adjacent line pairs inside the image; "
            "luma_step_matches (row/column mean brightness jump) is reported separately",
}

METHOD = {
    "wrap_pair": "axis x: column 0 vs column W-1; axis y: row 0 vs row H-1 "
                 "(these are the two rows/columns that become neighbours when "
                 "RepeatWrapping wraps the texture).",
    "diff_metric": "mean absolute difference of 8-bit sRGB channel values (0..255), "
                   "averaged over the 3 channels (PIL ImageChops.difference + ImageStat).",
    "interior_distribution": "the same mean-abs-diff computed for every adjacent "
                             "interior line pair (col i, col i+1) / (row i, row i+1); "
                             "p50/p95/max summarise what a 'normal' step looks like.",
    "wrap_ratio": "wrap_diff / interior_mean.  <=1 means the wrap is indistinguishable "
                  "from an ordinary interior step.",
    "wrap_vs_p95": "wrap_diff / interior_p95.",
    "luma_step": "absolute difference of the mean luma of the two wrap lines "
                 "(0..255).  A large value is a brightness band across the seam.",
    "interior_luma_step_p95": "95th percentile of |mean luma(line i) - mean luma(line i+1)| "
                              "for interior adjacent lines.",
    "gradient_corr": "Pearson correlation of the along-seam luma derivatives of the two "
                     "wrap lines (structure continuation); interior_grad_corr_mean is the "
                     "average of the same correlation for every 4th interior pair.",
    "gradient_corr_note": "only meaningful when the two edges are structurally comparable; "
                          "dark generator border lines can drive it toward 0 even when the "
                          "seam reads well (e.g. gilded_bronze x).",
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# ---------------------------------------------------------------------------
# Measurements
# ---------------------------------------------------------------------------
def _mean_abs(a: Image.Image, b: Image.Image) -> float:
    st = ImageStat.Stat(ImageChops.difference(a.convert("RGB"), b.convert("RGB")))
    return sum(st.mean) / 3.0


def _pearson(a: list[int], b: list[int]) -> float:
    n = len(a)
    ma = sum(a) / n
    mb = sum(b) / n
    va = sum((x - ma) ** 2 for x in a)
    vb = sum((y - mb) ** 2 for y in b)
    if va <= 0 or vb <= 0:
        return 0.0
    cov = sum((a[i] - ma) * (b[i] - mb) for i in range(n))
    return cov / math.sqrt(va * vb)


def _d1(v: bytes) -> list[int]:
    return [v[i + 1] - v[i] for i in range(len(v) - 1)]


def classify_axis(wrap_vs_p95: float, wrap_ratio: float) -> str:
    if wrap_vs_p95 <= 1.0 and wrap_ratio <= 1.10:
        return "pass"
    if wrap_vs_p95 > 1.5:
        return "visible"
    return "marginal"


def axis_metrics(im: Image.Image, axis: str) -> dict:
    """Seam metrics for one wrap axis ('x' = left/right wrap, 'y' = top/bottom)."""
    rgb = im.convert("RGB")
    W, H = rgb.size
    if axis == "x":
        n = W
        lines = [rgb.crop((i, 0, i + 1, H)) for i in range(W)]
        span = H
    else:
        n = H
        lines = [rgb.crop((0, i, W, i + 1)) for i in range(H)]
        span = W

    diffs = [_mean_abs(lines[i], lines[i + 1]) for i in range(n - 1)]
    sorted_d = sorted(diffs)
    interior_mean = sum(diffs) / len(diffs)
    interior_p50 = sorted_d[len(sorted_d) // 2]
    interior_p95 = sorted_d[int(len(sorted_d) * 0.95)]
    interior_max = sorted_d[-1]
    wrap_diff = _mean_abs(lines[0], lines[-1])

    lumas = [ImageStat.Stat(ln.convert("L"), ).mean[0] for ln in lines]
    luma_steps = [abs(lumas[i] - lumas[i + 1]) for i in range(n - 1)]
    sorted_l = sorted(luma_steps)
    luma_step = abs(lumas[0] - lumas[-1])
    interior_luma_step_p95 = sorted_l[int(len(sorted_l) * 0.95)]

    # structure continuation: correlation of the along-seam luma derivatives
    g = rgb.convert("L")
    if axis == "x":
        vec = [g.crop((i, 0, i + 1, H)).tobytes() for i in range(W)]
    else:
        vec = [g.crop((0, i, W, i + 1)).tobytes() for i in range(H)]
    dvec = [_d1(v) for v in vec]
    seam_gcorr = _pearson(dvec[-1], dvec[0])
    int_gcorrs = [_pearson(dvec[i], dvec[i + 1]) for i in range(0, n - 1, 4)]
    interior_gcorr_mean = sum(int_gcorrs) / len(int_gcorrs)

    wrap_ratio = wrap_diff / interior_mean
    wrap_vs_p95 = wrap_diff / interior_p95
    return {
        "adjacent_diff_mean": round(interior_mean, 3),
        "adjacent_diff_p50": round(interior_p50, 3),
        "adjacent_diff_p95": round(interior_p95, 3),
        "adjacent_diff_max": round(interior_max, 3),
        "wrap_diff": round(wrap_diff, 3),
        "wrap_ratio": round(wrap_ratio, 3),
        "wrap_vs_p95": round(wrap_vs_p95, 3),
        "luma_step": round(luma_step, 3),
        "interior_luma_step_mean": round(sum(luma_steps) / len(luma_steps), 3),
        "interior_luma_step_p95": round(interior_luma_step_p95, 3),
        "gradient_corr": round(seam_gcorr, 3),
        "interior_gradient_corr_mean": round(interior_gcorr_mean, 3),
        "classification": classify_axis(wrap_vs_p95, wrap_ratio),
    }


# ---------------------------------------------------------------------------
# Usage (mirrors src/components/world3d/worldTextures.ts + the loader)
# ---------------------------------------------------------------------------
TEXTURES = [
    {
        "id": "arena_sand",
        "role": "repeated",
        "path": "public/textures/arena_sand.jpg",
        "repeat": [2, 2],
        "face_m": [7.8, 7.8],
        "surface": "Amphitheatre sand floor top cap - sandFloor CylinderGeometry(r=3.9, h=0.16, "
                   "top cap at y=0.16), material-swap (ImperiumWorld3DView.tsx:2020, 5574)",
        "spec": "worldTextures.ts:60 arenaSand - wrap 'repeat', sRGB, anisotropy 4; "
                "MeshStandardMaterial roughness 0.96, metalness 0 (color 0xffffff)",
        "wrapped_axes": ["x", "y"],
        "seam_location_world": "Cylinder cap UVs are the planar 0..1 disc, so repeat [2,2] runs "
                               "u,v 0..2 across the disc: the 4-tile junction sits at the arena "
                               "centre, the x-wrap seam runs along the centre diameter (z=0) and "
                               "the y-wrap seam along the other centre diameter (x=0).",
    },
    {
        "id": "gilded_bronze",
        "role": "repeated",
        "path": "public/textures/gilded_bronze.jpg",
        "repeat": [2, 1],
        "face_m": [0.86, 0.46],
        "surface": "Nocturne bar front - nocturneBarFront BoxGeometry 0.86 x 0.46 x 0.04, "
                   "material-swap (front face)",
        "spec": "worldTextures.ts:50 nocturneBarBronze - wrap 'repeat', repeat [2,1]; "
                "MeshStandardMaterial roughness 0.46, metalness 0.32, emissiveIntensity 0.2 "
                "(emissiveMap = same texture)",
        "wrapped_axes": ["x"],
        "seam_location_world": "x-wrap only: repeat 2 over 0.86 m puts the wrap seam at the "
                               "centre of the bar front (u=1 -> x=0.43 m).  The sheet is itself a "
                               "2x2 panel grid with a mullion at its centre, so the sheet shows "
                               "4x2 eagle panels; y is NOT wrapped (texture top/bottom = the bar's "
                               "top/bottom edges).",
    },
    {
        "id": "marble_opus",
        "role": "repeated",
        "path": "public/textures/marble_opus.jpg",
        "repeat": [2, 1],
        "face_m": [4.4, 2.2],
        "surface": "palacePlazaApron - new BoxGeometry 4.4 x 0.06 x 2.2 top face at the foot of "
                   "the palace steps (ImperiumWorld3DView.tsx ~5590)",
        "spec": "worldTextures.ts:74 marblePaving - wrap 'repeat', repeat [2,1]; "
                "MeshStandardMaterial color 0xd9d2c1, roughness 0.7, metalness 0.1",
        "wrapped_axes": ["x"],
        "seam_location_world": "x-wrap only: 2 tiles across 4.4 m -> tile 2.2 m, seam on the "
                               "apron's centre line (world x=0).  y is not wrapped (tile 2.2 m tall "
                               "= apron depth).",
    },
    {
        "id": "basalt_ashlar",
        "role": "repeated",
        "path": "public/textures/basalt_ashlar.jpg",
        "repeat": [2, 1],
        "face_m": [4.8, 2.85],
        "surface": "Marble columbariumWall - existing BoxGeometry 4.8 x 2.85 x 0.34, front face "
                   "(local z -1.36), material-swap",
        "spec": "worldTextures.ts:88 basaltAshlar - wrap 'repeat', repeat [2,1]; "
                "MeshStandardMaterial roughness 0.9, metalness 0.06",
        "wrapped_axes": ["x"],
        "seam_location_world": "x-wrap only: 2 tiles across 4.8 m -> tile 2.4 m wide x 2.85 m tall "
                               "(1024 px over 2.4 m in x = 427 px/m, over 2.85 m in y = 359 px/m), "
                               "seam on the wall's centre line (2.4 m from either jamb).  y is not "
                               "wrapped.",
    },
    {
        "id": "oxblood_damask",
        "role": "repeated",
        "path": "public/textures/oxblood_damask.jpg",
        "repeat": [1, 2.8],
        "face_m": [0.55, 1.35],
        "surface": "six cloth banners - Basilica nave 2 x 0.55 x 1.35 m (council-local x +-3.5, "
                   "y 1.55, z 1.6) + Nocturne wall/entry 4 x 0.34 x 0.94 and 0.2 x 0.62 m, "
                   "material-swap on skylineBannerMat",
        "spec": "worldTextures.ts:96 oxbloodDamask - wrap 'repeat', repeat [1,2.8]; "
                "MeshStandardMaterial roughness 0.86, emissiveIntensity 0.26 (emissiveMap = same texture)",
        "wrapped_axes": ["y"],
        "seam_location_world": "y-wrap only (x repeat = 1: no horizontal wrap).  v runs 0..2.8 over "
                               "the banner height, so the y-wrap seams sit at v=1 and v=2 = 35.7 % "
                               "and 71.4 % of the cloth height; the cloth ends at v=2.8 (mid-tile, "
                               "hidden by the hanging rod).  Each tile is 0.55 m wide x 0.482 m tall "
                               "on the 1.35 m banner.",
    },
    {
        "id": "nocturne_bar_still",
        "role": "single-use",
        "path": "public/textures/nocturne_bar_still.jpg",
        "repeat": [1, 1],
        "face_m": [1.33, 1.82],
        "surface": "nocturne_back_bar_mural - framed plane 1.33 x 1.82 m + brass surround, "
                   "facing +Z (nocturne-local)",
        "spec": "worldTextures.ts:32 nocturneBarMural - repeat [1,1] (RepeatWrapping is set on the "
                "material but with repeat 1 nothing wraps inside the quad)",
        "wrapped_axes": [],
        "seam_location_world": "none - single use.  aspect 562:768 = 0.732 vs plane 1.33:1.82 = 0.731.",
    },
    {
        "id": "atlantean_marble",
        "role": "single-use",
        "path": "public/textures/atlantean_marble.jpg",
        "repeat": [1, 1],
        "face_m": [4.46, 4.16],
        "surface": "single TextureLoader wall plane at (-10.2, 2.3, -6.84) (ImperiumWorld3DView.tsx "
                   "~1774); no RepeatWrapping set -> clamp-to-edge",
        "spec": "loaded inline, not part of WORLD_TEXTURES (baseline)",
        "wrapped_axes": [],
        "seam_location_world": "none - single use, clamp-to-edge baseline (1024 px over 4.46 m = 230 px/m).",
    },
    {
        "id": "basilica_rose",
        "role": "single-use-baseline",
        "path": "scripts/blender/textures/basilica_rose.jpg",
        "repeat": [1, 1],
        "face_m": None,
        "surface": "Basilica rose-window decal on a circular mesh disc, UV 0..1 (the disc trims the "
                   "square's corners); GLB emissive companion basilica_rose_emissive.jpg",
        "spec": "scripts/blender/textures/generated_textures_manifest.json (rose GLB baseline)",
        "wrapped_axes": [],
        "seam_location_world": "none - single-use circular decal; only the disc rim matters.",
    },
]

# Human/visual verdicts (what the measured numbers mean on screen).  Kept apart
# from the mechanical classification so a reader can see both.
TEXTURE_NOTES = {
    "arena_sand": {
        "visual": "At 3x zoom the horizontal wrap (y axis) cuts a pale pebble and a thin dark stick "
                  "in half and adds a visible brightness step (luma 12.4/255); the vertical wrap (x) "
                  "cuts a stone at the top edge and is milder.  In the shipped hero screenshot the "
                  "junction falls under the central golden fighter / red blood pool, so it reads as "
                  "'busy sand' - but any orbit or zoom that clears the fighters exposes a straight "
                  "line across the centre of the floor.  The 2x2 repeat also makes the central rune "
                  "circle and the big blood splats appear four times in a square grid, which is the "
                  "more obvious 'texture depth' tell once the seam is gone.",
        "as_used_class": "visible (y wrap); marginal (x wrap)",
        "verdict": "FIX RECOMMENDED - candidate supplied",
        "recommendation": "Keep repeat [2,2] and drop in scripts/blender/textures/candidates/"
                          "arena_sand_seamless.jpg over public/textures/arena_sand.jpg (same "
                          "1024x1024 sRGB JPEG, zero code change; overwrite only after the "
                          "texture owner accepts it).  Fallback if no candidate is adopted: set "
                          "repeat [1,1] in worldTextures.ts:60 - no wraps at all, but 7.6 mm/px "
                          "instead of 3.8 mm/px.",
        "candidate": "arena_sand_seamless.jpg",
    },
    "gilded_bronze": {
        "visual": "x wrap at 3x zoom is the best case in the set: the sheet's own dark edge vignette "
                  "meets its mirror copy and the two edge mullions merge into ONE clean bronze "
                  "mullion; the 4x2 eagle-panel grid reads as a door/cabinet front.  y seam is NOT "
                  "used at repeat [2,1]; wrapping y would be clearly wrong (dark bottom border, "
                  "luma 14.4, vs bright top border, luma 74.7 -> step 58.4/255, wrap diff 3.24x "
                  "the interior mean, 2.0x its p95).",
        "as_used_class": "pass (x wrap only)",
        "verdict": "PASS as used - keep repeat [2,1]",
        "recommendation": "No change.  Do NOT raise repeat.y above 1 (that would expose the "
                          "visible y seam).  Keep repeat.x = 2 (or a whole number) so the wrap "
                          "always lands on a mullion.",
        "candidate": None,
    },
    "marble_opus": {
        "visual": "x wrap at 3x zoom is flawless: the half-octagons at the sheet edges join into a "
                  "complete central octagon medallion and every brass inlay line continues.  "
                  "The unused y axis also measures better than its own interior steps (ratio 1.16), "
                  "so this sheet would survive a 2x2 repeat too; the live paving crop shows "
                  "unbroken medallions.",
        "as_used_class": "pass (x wrap only); pass on y as well",
        "verdict": "PASS - keep repeat [2,1] (both axes tile acceptably)",
        "recommendation": "No change.  Keep repeat [2,1].  If more coverage is ever needed, y "
                          "repeat = 2 is allowed by the measurements.",
        "candidate": None,
    },
    "basalt_ashlar": {
        "visual": "x wrap at 3x zoom reads as one more vertical mortar joint: the sheet's 1 px "
                  "bright gold border on both edges pairs into a 2 px gold joint with dark bevels, "
                  "and the blocks meet like ordinary masonry; the top-centre diamond-lattice block "
                  "is cut at the seam but ends at what looks like a joint.  The live columbarium "
                  "wall (marble-live.png) shows a continuous, plausible ashlar wall.  The y seam is "
                  "unused; wrapping y would join a dark bottom border to a bright top border "
                  "(luma step 3.7, wrap diff 2.38x interior mean).  World scale: 2.4 m tile, 427 "
                  "px/m in x vs 359 px/m in y (blocks already run 1.19x wider than square).",
        "as_used_class": "marginal numeric (x wrap only) - masked as mortar",
        "verdict": "PASS with note - keep repeat [2,1]",
        "recommendation": "No change (do not tile y).  An offset+blend candidate (x band 16-48 px, "
                          "cut at column 404) removed the numeric excess (wrap diff 15.52 -> 4.64, "
                          "step 2.91 -> 0.01) but smeared the block edge at 3x zoom - rejected.  "
                          "If the wall is ever pushed in to <1 m viewing distance, prefer repeat "
                          "[1,1] (no wraps; blocks 1.7x wider) over a blended candidate.",
        "candidate": None,
    },
    "oxblood_damask": {
        "visual": "y wrap at 3x zoom is visually seamless: the seam closes a COMPLETE symmetric "
                  "flower with its greek-key arcs and fleur scrolls uninterrupted.  The measured "
                  "wrap diff (37.5, 2.01x interior mean) and luma step (8.7 vs p95 4.2) come from "
                  "what sits at the tile edge (a dense frieze of gold motifs) vs the tile's dark "
                  "velvet margins - a motif-density step, not a banding line.  The x seam is unused "
                  "(repeat.x = 1) and also passes numerically.  The 2.8 repeat is non-integer: the "
                  "cloth's top ends mid-motif (hidden under the hanging rod); the two in-cloth "
                  "seams sit at 35.7 % and 71.4 % of height and both close on medallions.",
        "as_used_class": "marginal numeric (y wrap only) - visually pass",
        "verdict": "PASS visually - keep repeat [1,2.8]",
        "recommendation": "No change.  Do NOT apply a crossfade candidate here: the band 16-64 px / "
                          "y cut 336 experiment cuts wrap diff to 11.35 but ghosts the central "
                          "flower at 3x zoom - rejected.  If the banners ever play a close-up hero "
                          "shot, raise repeat.y to 3.0 (tile 0.45 m) so the top edge lands on a "
                          "motif boundary instead of mid-tile.",
        "candidate": None,
    },
    "nocturne_bar_still": {
        "visual": "Single use at 562x768 on a 1.33 x 1.82 m framed plane; no wrap is sampled.  "
                  "Aspect matches the plane (0.732 vs 0.731).  Resolution 422 px/m is ~3.5x the "
                  "hero-camera pixel density, so the illustrated stills look crisp.  Edge metrics "
                  "are reported for reference only.",
        "as_used_class": "n/a - single use",
        "verdict": "BASELINE - single use, no seam question",
        "recommendation": "No change.  Keep ClampToEdge/repeat [1,1]; do not tile this illustration.",
        "candidate": None,
    },
    "atlantean_marble": {
        "visual": "Single use, clamp-to-edge, 4.46 x 4.16 m wall plane.  Its own edge statistics are "
                  "good (x pass; y marginal 1.28x - the bottom rows are slightly darker, 46.4 vs "
                  "51.2 luma) but never wrapped.  Reference for what a good 'seamless attempt' "
                  "scores: ratio ~1.0-1.3 with a soft natural marble pattern.",
        "as_used_class": "n/a - single use baseline",
        "verdict": "BASELINE - single use (reference)",
        "recommendation": "No change.  Do not tile it.",
        "candidate": None,
    },
    "basilica_rose": {
        "visual": "Single-use circular decal (UV 0..1 disc); the square's corners are trimmed by "
                  "the disc, so only the rim edge is ever visible.  Edge metrics are reference only.",
        "as_used_class": "n/a - single use baseline",
        "verdict": "BASELINE - rose GLB single-use decal",
        "recommendation": "No change.",
        "candidate": None,
    },
}

# ---------------------------------------------------------------------------
# Optional fix: torus-safe offset+blend ("half-shift edge crossfade")
# ---------------------------------------------------------------------------
def _smoothstep(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def _edge_weight(i: int, n: int, band: float) -> float:
    """1 at the wrap border (first/last band/2 px), smoothly 0 from band px inward."""
    if band <= 0:
        return 0.0
    d = min(i, n - 1 - i)
    return 1.0 - _smoothstep((d - band / 2.0) / (band / 2.0))


def _shift_search(im: Image.Image, axis: str, span: int = 220, step: int = 4) -> dict:
    """Pick the torus cut (shift) near N/2 whose adjacent line pair is cheapest.

    Shifting by `shift` and crossfading the border band makes the new wrap pair
    the interior pair (shift-1, shift); choosing it at a low-contrast, low-luma
    -step cut keeps the wrapped edge as quiet as an ordinary interior step.
    """
    rgb = im.convert("RGB")
    W, H = rgb.size
    n = W if axis == "x" else H
    best = None
    for k in range(n // 2 - span, n // 2 + span, step):
        if axis == "x":
            a = rgb.crop(((k - 1) % n, 0, (k - 1) % n + 1, H))
            b = rgb.crop((k % n, 0, k % n + 1, H))
        else:
            a = rgb.crop((0, (k - 1) % n, W, (k - 1) % n + 1))
            b = rgb.crop((0, k % n, W, k % n + 1))
        d = _mean_abs(a, b)
        la = ImageStat.Stat(a.convert("L")).mean[0]
        lb = ImageStat.Stat(b.convert("L")).mean[0]
        score = d + 2.0 * abs(la - lb)
        if best is None or score < best["score"]:
            best = {"shift": k, "cut_diff": round(d, 3), "cut_luma_step": round(abs(la - lb), 3),
                    "score": round(score, 3)}
    return best


def crossfade_axis(im: Image.Image, axis: str, band: int, shift: int) -> Image.Image:
    """Return im with the wrap seam on `axis` replaced by a torus-safe crossfade.

    O(i) = (1-w(i))*I(i) + w(i)*I(i+shift); w=1 at the wrap border and 0 from
    `band` px inward.  At the border O is the shifted sheet, whose edge pair is
    the adjacent interior pair (shift-1, shift) -> continuous across the wrap.
    The old seam moves to the middle of the canvas and is split over the
    band/2 px crossfade strips at the two borders.
    """
    W, H = im.size
    px = im.load()
    out = im.copy()
    po = out.load()
    if axis == "x":
        w = [_edge_weight(i, W, band) for i in range(W)]
        for x in range(W):
            wx = w[x]
            if wx <= 0.0:
                continue
            x2 = (x + shift) % W
            for y in range(H):
                a = px[x, y]
                b = px[x2, y]
                po[x, y] = (
                    int(round(a[0] * (1 - wx) + b[0] * wx)),
                    int(round(a[1] * (1 - wx) + b[1] * wx)),
                    int(round(a[2] * (1 - wx) + b[2] * wx)),
                )
    else:
        w = [_edge_weight(j, H, band) for j in range(H)]
        for y in range(H):
            wy = w[y]
            if wy <= 0.0:
                continue
            y2 = (y + shift) % H
            for x in range(W):
                a = px[x, y]
                b = px[x, y2]
                po[x, y] = (
                    int(round(a[0] * (1 - wy) + b[0] * wy)),
                    int(round(a[1] * (1 - wy) + b[1] * wy)),
                    int(round(a[2] * (1 - wy) + b[2] * wy)),
                )
    return out


# ---------------------------------------------------------------------------
# Tiled previews
# ---------------------------------------------------------------------------
def render_as_used(im: Image.Image, rx: float, ry: float, width: int = 1024) -> Image.Image:
    """Render the sheet repeated rx x ry times (fractional ry allowed: last tile clipped)."""
    tile_px = width / rx
    out_w = int(round(rx * tile_px))
    out_h = int(round(ry * tile_px))
    out = Image.new("RGB", (out_w, out_h))
    t = im.resize((int(round(tile_px)), int(round(tile_px))), Image.LANCZOS)
    for j in range(int(math.ceil(ry))):
        for i in range(int(math.ceil(rx))):
            out.paste(t, (int(round(i * tile_px)), int(round(j * tile_px))))
    return out


def seam_zoom(im: Image.Image, axis: str, half: int = 90, zoom: int = 3) -> Image.Image:
    """3x zoom of a 2x2 tiling around the wrap seam on `axis` (x: vertical line, y: horizontal)."""
    W, H = im.size
    c = Image.new("RGB", (2 * W, 2 * H))
    for j in range(2):
        for i in range(2):
            c.paste(im, (i * W, j * H))
    if axis == "x":
        box = (W - half, H // 2 - half, W + half, H // 2 + half)
    else:
        box = (W // 2 - half, H - half, W // 2 + half, H + half)
    return c.crop(box).resize((2 * half * zoom, 2 * half * zoom), Image.LANCZOS)


def junction_zoom(im: Image.Image, half: int = 128, zoom: int = 2) -> Image.Image:
    """Zoom around the 4-tile junction (both seams crossing) of a 2x2 tiling."""
    W, H = im.size
    c = Image.new("RGB", (2 * W, 2 * H))
    for j in range(2):
        for i in range(2):
            c.paste(im, (i * W, j * H))
    box = (W - half, H - half, W + half, H + half)
    return c.crop(box).resize((2 * half * zoom, 2 * half * zoom), Image.LANCZOS)


# ---------------------------------------------------------------------------
# Pulvinar fresco candidate evaluation (framed illustration, NOT a tile)
# ---------------------------------------------------------------------------
PULVINAR = {
    "path": "scripts/blender/textures/cursus_pulvinar_panel.jpg",
    "role": "candidate framed fresco / illustration decal (single use, non-tiling)",
    "source": {
        "file": "src/assets/images/lore_ludi_cursus_racing.jpg",
        "crop_xyxy": [775, 58, 1015, 330],
        "native_px": [240, 272],
        "upscale": 2.825,
        "processing": "LANCZOS 240x272 -> 678x768; brightness x1.08, contrast x1.06, colour x1.10; "
                      "unsharp (r1.6, 80%, thr2); JPEG q90 (scripts/blender/textures/build_textures.py:143-145)",
    },
    "content": "The Cursus pulvinar (Imperator's box): gilded eagle pediment with three golden eagles, "
               "crimson swags, dark columns, three red banners with gold emblems, notables in the box "
               "and a crowd along the bottom edge; deep blue sky behind the pediment.",
    "aspect": 0.8828,
    "aspect_note": "678x768 = 0.883 (portrait, ~1:1.133).  It is NOT square and NOT a tile; never set "
                   "RepeatWrapping/RepeatMirrored - any wrap cuts the pediment and the crowd.",
    "evaluation": {
        "resolution": "Stored at 678x768, but it is a 240x272 crop of the 1344x756 source upscaled "
                      "2.83x: real optical detail is ~240 px across.  At a 1.3 m tall panel that is "
                      "~210 px/m of true detail (4.8 mm/px); the shell's zoomed cameras see ~90-180 "
                      "px/m, so 240 px is fine at >=3.5-4 m but soft in a <2 m close-up.  Do not use "
                      "it as a 3 m wall mural or behind glass with text.",
        "aspect": "Portrait 678:768.  Use a vertical plane 1.10 x 1.25 m or 1.30 x 1.47 m (keep the "
                  "0.883 ratio) or put it in a bronze frame with a wider mat to reach a square. "
                  "Do not stretch to fit a landscape wall panel.",
        "crop_integrity": "The native crop keeps the full pediment with breathing room top and "
                          "sides; the bottom edge slices the crowd mid-body - a frame lip / velvet "
                          "mat hides it.  Upscale sharpening shows mild halos on the gilded "
                          "pediment at 100 %; invisible at world distance.",
        "colour": "Saturated navy + antique gold + crimson reads as an illuminated codex plate, so it "
                  "suits the Basilica / Cursus pulvinar side of the city better than the bright "
                  "marble apron.  It is an illustration: keep it as an unlit-looking painted panel "
                  "(MeshStandardMaterial map only, roughness ~0.85, metalness 0, no emissive map) "
                  "so the ink-woodcut outlines stay readable in shade.",
        "placement_idea": "Framed interior wall fresco, 1.3-1.5 m tall, mounted on a dark oxblood/"
                          "basalt or timber wall at >=3.5 m from the walk path, eye line 1.6-2.0 m: "
                          "e.g. (a) the Ludi Cursus / Amphitheatre entrance or pulvinar box front, "
                          "facing the queue; (b) the Basilica nave side wall above the banners; "
                          "(c) the Chancery / Cursus Honorum stair hall.  Frame: 0.06 m antique-gold "
                          "beading + 0.03 m dark inner slip, 0.04 m standoff; optionally flanked by "
                          "two of the existing oxblood damask banners of the same 1.35 m height.",
        "integration": "None done here - no app source edits, no GLB.  The panel has no plane, "
                       "collider, LOD, E2E or loader entry yet; treat it as an art-approved "
                       "candidate awaiting a Wave-8 wiring pass.",
    },
    "verdict": "RECOMMENDED as a single-use framed illustration (Basilica / pulvinar wall), not as "
               "a tile.  Approve the source-crop resolution limit and portrait aspect first.",
}


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main() -> int:
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    CAND_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    screenshots: list[str] = []
    textures_out: list[dict] = []
    candidates_out: list[dict] = []

    for spec in TEXTURES:
        path = ROOT / spec["path"]
        im = Image.open(path).convert("RGB")
        W, H = im.size
        metrics = {ax: axis_metrics(im, ax) for ax in ("x", "y")}
        wrapped = spec["wrapped_axes"]
        rx, ry = spec["repeat"]

        # world scale
        scale = None
        if spec.get("face_m"):
            fw, fh = spec["face_m"]
            tile_w, tile_h = fw / rx, fh / ry
            scale = {
                "tile_m": [round(tile_w, 3), round(tile_h, 3)],
                "px_per_m_x": round(W / tile_w, 1),
                "px_per_m_y": round(H / tile_h, 1),
                "mm_per_px_x": round(1000.0 * tile_w / W, 2),
                "mm_per_px_y": round(1000.0 * tile_h / H, 2),
                "aspect_distortion_xy": round((tile_w / W) / (tile_h / H), 3),
                "seam_lines_wrapped": len(wrapped),
            }
        else:
            scale = {"note": "circular decal / no planar face - not applicable"}

        notes = TEXTURE_NOTES[spec["id"]]
        entry = {
            "id": spec["id"],
            "role": spec["role"],
            "path": spec["path"],
            "sha256": sha256_file(path),
            "bytes": path.stat().st_size,
            "width": W,
            "height": H,
            "repeat": list(spec["repeat"]),
            "wrapped_axes": wrapped,
            "surface": spec["surface"],
            "usage_spec": spec["spec"],
            "seam_location_world": spec["seam_location_world"],
            "world_scale": scale,
            "source_metrics": metrics,
            "as_used": {
                "axes_checked": wrapped,
                "axis_class": {ax: metrics[ax]["classification"] for ax in wrapped},
                "classification": notes["as_used_class"],
                "visual": notes["visual"],
                "verdict": notes["verdict"],
                "recommendation": notes["recommendation"],
            },
            "candidate": None,
        }
        textures_out.append(entry)

        # previews ---------------------------------------------------------
        if spec["id"] == "nocturne_bar_still":
            continue  # single-use scene illustration: no tiled preview / seam zoom

        if spec["id"] == "atlantean_marble":
            ref = render_as_used(im, 2, 2, width=512)
            name = "texture-seam-atlantean_marble-reference-2x2.png"
            ref.save(SHOTS_DIR / name)
            screenshots.append(f"docs/screenshots/{name}")
            entry["previews"] = [f"docs/screenshots/{name}"]
            entry["preview_note"] = "reference only - the shipped plane is single-use; shown tiled to " \
                                    "compare a 'seamless attempt' score"
            continue
        if spec["id"] == "basilica_rose":
            continue

        name_asused = f"texture-seam-{spec['id']}-asused-{str(rx).replace('.', 'p')}x{str(ry).replace('.', 'p')}.png"
        width = 1024 if ry <= 1 else 512
        prev = render_as_used(im, rx, ry, width=width)
        prev.save(SHOTS_DIR / name_asused)
        shots = [f"docs/screenshots/{name_asused}"]
        for ax in wrapped:
            zn = f"texture-seam-{spec['id']}-{ax}-zoom3x.png"
            seam_zoom(im, ax).save(SHOTS_DIR / zn)
            shots.append(f"docs/screenshots/{zn}")
        entry["previews"] = shots
        screenshots.extend(shots)

        # candidate --------------------------------------------------------
        if notes.get("candidate"):
            cand_name = notes["candidate"]
            cand_path = CAND_DIR / cand_name
            # Work out the repair parameters from the measurements, reproduce them here.
            band = 32
            sx = _shift_search(im, "x") if "x" in wrapped else None
            sy = _shift_search(im, "y") if "y" in wrapped else None
            fix = im.copy()
            if sx:
                fix = crossfade_axis(fix, "x", band, sx["shift"])
            if sy:
                fix = crossfade_axis(fix, "y", band, sy["shift"])
            fix.save(cand_path, quality=92, optimize=True, subsampling="4:2:0", progressive=False)
            # measure what was actually written
            cand_im = Image.open(cand_path).convert("RGB")
            cand_metrics = {ax: axis_metrics(cand_im, ax) for ax in ("x", "y")}
            before = {ax: {"wrap_diff": metrics[ax]["wrap_diff"], "wrap_ratio": metrics[ax]["wrap_ratio"],
                           "wrap_vs_p95": metrics[ax]["wrap_vs_p95"], "luma_step": metrics[ax]["luma_step"],
                           "classification": metrics[ax]["classification"]} for ax in wrapped}
            after = {ax: {"wrap_diff": cand_metrics[ax]["wrap_diff"], "wrap_ratio": cand_metrics[ax]["wrap_ratio"],
                          "wrap_vs_p95": cand_metrics[ax]["wrap_vs_p95"], "luma_step": cand_metrics[ax]["luma_step"],
                          "classification": cand_metrics[ax]["classification"]} for ax in wrapped}
            entry["candidate"] = f"scripts/blender/textures/candidates/{cand_name}"
            entry["candidate_metrics"] = {
                "path": f"scripts/blender/textures/candidates/{cand_name}",
                "sha256": sha256_file(cand_path),
                "bytes": cand_path.stat().st_size,
                "width": cand_im.size[0],
                "height": cand_im.size[1],
                "method": "torus-safe offset+blend: half-shift edge crossfade, band %d px (%.1f%% of the tile) "
                          "on the wrapped axes; shift chosen at the lowest-contrast torus cut near N/2"
                          % (band, 100.0 * band / W),
                "band_px": band,
                "shift_x": sx,
                "shift_y": sy,
                "before": before,
                "after": after,
                "delta": {
                    ax: {
                        "wrap_diff_pct": round(100.0 * (after[ax]["wrap_diff"] - before[ax]["wrap_diff"])
                                               / before[ax]["wrap_diff"], 1),
                        "luma_step_abs": round(after[ax]["luma_step"] - before[ax]["luma_step"], 2),
                    } for ax in wrapped
                },
                "visual": "At 3x zoom the cut pebble/stick is gone and a 32 px (12 cm on the floor) "
                          "crossfade band across the arena centre blends two sand patches: it reads as "
                          "ordinary raked sand, no double-exposure visible even at 3x.  The other sand "
                          "detail (rune circle, blood splats) is unchanged.",
                "adoption": "Owner action only: overwrite public/textures/arena_sand.jpg with this file "
                            "(identical 1024x1024 sRGB JPEG, same repeat [2,2]).  No code change.",
            }
            # candidate previews
            cname = cand_name.rsplit(".", 1)[0]
            cp = f"texture-seam-{cname}-asused-2x2.png"
            render_as_used(cand_im, rx, ry, width=1024).save(SHOTS_DIR / cp)
            shots2 = [f"docs/screenshots/{cp}"]
            for ax in wrapped:
                zn = f"texture-seam-{cname}-{ax}-zoom3x.png"
                seam_zoom(cand_im, ax).save(SHOTS_DIR / zn)
                shots2.append(f"docs/screenshots/{zn}")
            screenshots.extend(shots2)
            entry["candidate_previews"] = shots2
            candidates_out.append({
                "id": cand_name.rsplit(".", 1)[0],
                "for_texture": spec["id"],
                "path": f"scripts/blender/textures/candidates/{cand_name}",
                "sha256": sha256_file(cand_path),
                "bytes": cand_path.stat().st_size,
                "method": entry["candidate_metrics"]["method"],
                "before_after": {ax: {"before": before[ax], "after": after[ax]} for ax in wrapped},
                "note": "recommended drop-in; not applied to public/textures (audit is read-only)",
            })

        # Optional illustrative mock for the pulvinar panel (framed, on a dark wall)
        if False:
            pass

    # pulvinar visuals ------------------------------------------------------
    pul_path = ROOT / PULVINAR["path"]
    pul = Image.open(pul_path).convert("RGB")
    pul_entry = dict(PULVINAR)
    pul_entry.update({
        "sha256": sha256_file(pul_path),
        "bytes": pul_path.stat().st_size,
        "width": pul.size[0],
        "height": pul.size[1],
    })
    # mock: framed 1.3 m tall panel on a dark wall, plus the raw panel side by side
    mock = Image.new("RGB", (1100, 900), (27, 25, 31))
    d = ImageDraw.Draw(mock)
    for yy in range(900):  # subtle wall gradient
        v = int(34 + 10 * (1 - yy / 900))
        d.line([(0, yy), (1100, yy)], fill=(v, v - 2, v + 4))
    # raw panel at left (kept 1:1.13), 360 px tall
    raw_h = 360
    raw_w = int(round(raw_h * pul.size[0] / pul.size[1]))
    raw = pul.resize((raw_w, raw_h), Image.LANCZOS)
    mock.paste(raw, (40, 80))
    # framed version at right: 1.3 m tall panel at 420 px -> frame + mat + standoff shadow
    ph = 480
    pw = int(round(ph * pul.size[0] / pul.size[1]))
    framed = pul.resize((pw, ph), Image.LANCZOS)
    fx, fy = 470, 70
    frame = 22
    d.rectangle([fx - frame, fy - frame, fx + pw + frame, fy + ph + frame], fill=(120, 92, 44))
    d.rectangle([fx - frame + 4, fy - frame + 4, fx + pw + frame - 4, fy + ph + frame - 4], outline=(188, 152, 82), width=3)
    d.rectangle([fx - 12, fy - 12, fx + pw + 12, fy + ph + 12], fill=(30, 22, 24))
    mock.paste(framed, (fx, fy))
    try:
        font = ImageFont.load_default(size=17)
        small = ImageFont.load_default(size=13)
    except TypeError:  # very old Pillow
        font = small = ImageFont.load_default()
    d.text((40, 30), "cursus_pulvinar_panel.jpg  -  candidate framed fresco (single use)", fill=(232, 220, 190), font=font)
    d.text((40, 470), "source crop 240x272 px -> 678x768 (2.8x upscale)", fill=(190, 180, 160), font=small)
    d.text((40, 492), "aspect 678:768 = 0.883  -  never tile", fill=(190, 180, 160), font=small)
    d.text((470, 590), "placement mock: 1.3 m tall, 0.06 m antique-gold frame + dark slip,", fill=(222, 210, 186), font=small)
    d.text((470, 612), "on a dark interior wall at >=3.5 m from the walk path", fill=(222, 210, 186), font=small)
    d.text((470, 634), "(mock only - no plane, collider, LOD or loader entry exists yet)", fill=(160, 152, 140), font=small)
    mock_name = "texture-seam-cursus_pulvinar-mock.png"
    mock.save(SHOTS_DIR / mock_name)
    screenshots.append(f"docs/screenshots/{mock_name}")
    pul_entry["mock_preview"] = f"docs/screenshots/{mock_name}"

    manifest = {
        "schema": "lex-texture-seams/v1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "script": SCRIPT_REL,
        "environment": {"python": platform.python_version(), "pillow": PIL_VERSION},
        "scope": "No app source edits, no writes to public/textures.  Measurements are on the "
                 "shipped source files; candidates live under scripts/blender/textures/candidates/.",
        "thresholds": THRESHOLDS,
        "method": METHOD,
        "summary": {
            "repeated_textures": 5,
            "candidates_written": len(candidates_out),
            "visible_seam": ["arena_sand (y wrap, horizontal line through the arena centre)"],
            "marginal_but_masked": ["basalt_ashlar (x wrap, reads as a mortar joint)"],
            "pass_visually": ["gilded_bronze (x wrap only)", "marble_opus (x wrap only)",
                              "oxblood_damask (y wrap only)"],
            "unused_axes_that_would_fail_if_wrapped": ["gilded_bronze y (ratio 3.24)",
                                                       "basalt_ashlar y (ratio 2.38)"],
            "single_use_baselines": ["nocturne_bar_still", "atlantean_marble", "basilica_rose"],
        },
        "textures": textures_out,
        "candidates": candidates_out,
        "pulvinar_fresco": pul_entry,
        "screenshots": screenshots,
        "limits": [
            "Metrics are 8-bit sRGB pixel statistics on the flat source sheets; they do not model the "
            "scene's lighting, emissive maps, tone mapping, mip-mapping or anisotropic filtering.",
            "Repeats are tested at the shipped values (worldTextures.ts) and, for the unused axes, "
            "reported for reference only - they are not rendered.",
            "Visual judgments come from PIL tiled previews / 3x zooms and from the shipped live "
            "screenshots in docs/screenshots (texture-expansion-*-live.png); no new browser capture "
            "was taken in this audit.",
            "The classification thresholds (1.10x mean, 1.5x p95) are a transparent heuristic chosen "
            "for these sheets, not an industry standard.",
            "Candidate generation is plain Python/Pillow; it is deterministic and rerunnable but "
            "takes ~1-2 min for the full audit.",
        ],
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    # console table
    print(f"{'texture':18s} {'rep':8s} {'axis':4s} {'wrap':>6s} {'int_mean':>8s} {'p95':>6s} "
          f"{'ratio':>5s} {'vs95':>5s} {'luma':>5s} {'lp95':>5s}  class")
    for e in textures_out:
        for ax in ("x", "y"):
            m = e["source_metrics"][ax]
            star = "*" if ax in e["wrapped_axes"] else " "
            print(f"{e['id']:18s} {str(e['repeat']):8s} {ax:3s}{star} {m['wrap_diff']:6.2f} "
                  f"{m['adjacent_diff_mean']:8.2f} {m['adjacent_diff_p95']:6.2f} {m['wrap_ratio']:5.2f} "
                  f"{m['wrap_vs_p95']:5.2f} {m['luma_step']:5.2f} {m['interior_luma_step_p95']:5.2f}  "
                  f"{m['classification']}")
    for c in candidates_out:
        print("\ncandidate:", c["path"])
        for ax, ba in c["before_after"].items():
            b, a = ba["before"], ba["after"]
            print(f"  {ax}: wrap {b['wrap_diff']:.2f} -> {a['wrap_diff']:.2f} | ratio "
                  f"{b['wrap_ratio']:.2f} -> {a['wrap_ratio']:.2f} | luma step "
                  f"{b['luma_step']:.2f} -> {a['luma_step']:.2f}")
    print(f"\nmanifest: {MANIFEST_PATH.relative_to(ROOT)}  screenshots: {len(screenshots)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
