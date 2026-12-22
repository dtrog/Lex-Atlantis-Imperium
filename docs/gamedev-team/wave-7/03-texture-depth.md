# Wave 7 — 03 · Texture depth: wrap-seam audit of the Wave 6 world textures

**Seat:** texture-depth · **Task:** task-38 · **Date:** 2026-12-22
**Scope:** audit of the shipped texture sheets and their *as-used* repeats, read-only inside the
audit itself. No app source edits, no writes under `public/textures/` by the audit; candidates
live under `scripts/blender/textures/candidates/`. **Lead handoff:** the one recommended drop-in
(`arena_sand`) was adopted after the audit — see §5 and the adoption note at the end.

**Deliverables**

| what | where |
|---|---|
| reusable audit (Pillow only, no numpy, ~5 s) | [`scripts/blender/textures/seam_audit.py`](../../../scripts/blender/textures/seam_audit.py) |
| machine-readable manifest | [`docs/blender/texture_seams_manifest.json`](../../blender/texture_seams_manifest.json) |
| tiled previews + 3× seam zooms (16 PNGs) | `docs/screenshots/texture-seam-*.png` |
| optional drop-in fix for the one visible seam | [`scripts/blender/textures/candidates/arena_sand_seamless.jpg`](../../../scripts/blender/textures/candidates/arena_sand_seamless.jpg) |
| this report | `docs/gamedev-team/wave-7/03-texture-depth.md` |

---

## TL;DR

* Of the **5 repeated maps**, only **`arena_sand`** has a seam you can actually see once the
  camera clears the fighters: the horizontal wrap (y axis) runs straight through the centre of the
  arena floor, cuts a pale pebble and a thin stick in half and adds a **12.4/255 brightness step**.
* **Candidate supplied and adopted** for `arena_sand` only:
  `candidates/arena_sand_seamless.jpg` (1024×1024 JPEG q92, 597 801 B,
  sha256 `032a7043…03ae8c7`). Wrap step **32.72 → 16.86** on y (−48.5 %), **12.43 → 0.48** luma
  step, x step **25.07 → 14.57** (−41.9 %); both axes now classify **pass**. At 3× zoom the cut
  pebble is gone and the 32 px (≈ 12 cm on the floor) crossfade band reads as ordinary raked sand.
  `public/textures/arena_sand.jpg` now equals this candidate (sha256 `032a7043…03ae8c7`, 597 801 B);
  the numbers below are the pre-adoption baseline vs candidate.
* The other four repeated maps **pass as used** and need no change:
  `gilded_bronze` (x wrap only — the two dark edge vignettes merge into one clean bronze mullion),
  `marble_opus` (x wrap only — half octagons join into a complete central medallion),
  `basalt_ashlar` (x wrap only — 1 px gold borders pair into a 2 px mortar joint; marginal
  numerically, masked visually), `oxblood_damask` (y wrap only — the seam closes a complete
  symmetric flower with its greek-key arcs; the measured luma step is motif density, not banding).
* **Guard rails:** never wrap `gilded_bronze` in y (ratio 3.24, 60/255 luma step) or
  `basalt_ashlar` in y (ratio 2.38). Keep x repeats whole so the wrap always lands on a mullion /
  medallion / joint.
* `cursus_pulvinar_panel.jpg` is a good **single-use framed illustration** (not a tile): 678×768
  portrait (0.883) from a 240×272 native crop (2.83× upscale) → crisp at ≥ 3.5 m on a dark interior
  wall at 1.3–1.5 m tall, soft in a < 2 m close-up. Approve it as a framed fresco on a dark
  Basilica / Ludi Cursus / Chancery wall, never as a repeated or stretched surface.

---

## 1 · What was measured

The repeats audited are exactly the ones shipped in `src/components/world3d/worldTextures.ts`
(loaded by `loadWorldTexture()` in `ImperiumWorld3DView.tsx`: `RepeatWrapping` + `texture.repeat.set(rx, ry)`,
sRGB, anisotropy ≤ 4).

| texture | repeat (x×y) | surface / face (m) | wrapped axes as used | seam's place in the world |
|---|---|---|---|---|
| `arena_sand.jpg` | 2 × 2 | Amphitheatre sand floor top cap, Cylinder r = 3.9 → 7.8 × 7.8 m | **x and y** | cap UVs are the planar 0..1 disc, so repeat 2 puts the 4-tile junction at the arena centre and the two wrap seams on the centre diameters (`z = 0`, `x = 0`) |
| `gilded_bronze.jpg` | 2 × 1 | Nocturne bar front, 0.86 × 0.46 m | **x only** | u = 1 at the bar front's centre (0.43 m); sheet = 2×2 eagle-panel grid → 4×2 panels on the bar; y edges are the bar's top/bottom |
| `marble_opus.jpg` | 2 × 1 | palace plaza apron, 4.4 × 2.2 m | **x only** | u = 1 on the apron's centre line (world x = 0) |
| `basalt_ashlar.jpg` | 2 × 1 | columbariumWall, 4.8 × 2.85 m | **x only** | u = 1 at 2.4 m from either jamb |
| `oxblood_damask.jpg` | 1 × 2.8 | 6 banners: 2 × 0.55 × 1.35 m (Basilica nave) + 4 × 0.34 × 0.94 / 0.2 × 0.62 m (Nocturne) | **y only** | v runs 0..2.8 → in-cloth seams at **35.7 %** and **71.4 %** of the cloth height; the top ends mid-tile at v = 2.8 (under the hanging rod) |
| `nocturne_bar_still.jpg` | 1 × 1 | framed back-bar mural plane 1.33 × 1.82 m | none | single use (baseline) |
| `atlantean_marble.jpg` | 1 × 1 | single wall plane 4.46 × 4.16 m, clamp-to-edge | none | single use (baseline) |
| `basilica_rose.jpg` | 1 × 1 | rose-window decal on a circular disc (GLB baseline) | none | single-use decal, disc trims the corners |

### Metrics (per axis)

* **wrap pair** — x: column 0 vs column W−1; y: row 0 vs row H−1. These are the lines that become
  neighbours when `RepeatWrapping` wraps the sheet.
* **wrap ΔRGB** — mean absolute 8-bit channel difference across that pair (0–255, averaged over RGB).
* **interior mean / p95** — the same difference for every adjacent interior line pair; this is what a
  "normal" step inside the texture looks like. **ratio** = wrap / interior mean; **vs p95** = wrap /
  interior p95.
* **luma step / p95** — |mean luma of the two wrap lines| versus the 95th percentile of interior
  adjacent-line luma steps. A large value = a brightness band across the seam.
* **gradient corr / mean** — Pearson correlation of the along-seam luma derivatives (structure
  continuation) versus the average of every 4th interior pair. Informational only: dark generator
  border lines drive it to 0 even where the seam reads perfectly (see bronze x).
* **class** (mechanical): `pass` = wrap ≤ interior p95 and ratio ≤ 1.10 · `marginal` = wrap ≤ 1.5 ×
  p95 · `visible` = wrap > 1.5 × p95.
* **visual verdict** is separate: tiled previews at the shipped repeat, 3× LANCZOS seam zooms, and the
  shipped live screenshots `texture-expansion-{arena,marble,nocturne,paving}-live.png`.

---

## 2 · Measured table (full)

Rows marked **used = yes** are the axes that actually wrap in game; other rows are shown so we know
what a future repeat change would do.

| texture | repeat | axis | used | wrap ΔRGB | interior mean | interior p95 | ratio | vs p95 | luma step / p95 | grad corr / mean | class |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| arena_sand | 2×2 | x | yes | 25.07 | 17.93 | 21.04 | 1.40 | 1.19 | 0.26 / 2.93 | 0.32 / 0.55 | marginal |
| arena_sand | 2×2 | y | yes | 32.72 | 18.92 | 21.32 | 1.73 | 1.53 | **12.43** / 3.17 | 0.09 / 0.48 | **visible** |
| gilded_bronze | 2×1 | x | yes | 7.54 | 17.32 | 25.30 | 0.43 | 0.30 | 6.26 / 17.11 | 0.00 / 0.60 | pass |
| gilded_bronze | 2×1 | y | no | 58.47 | 18.04 | 29.02 | 3.24 | 2.02 | 60.11 / 18.78 | 0.01 / 0.52 | visible |
| marble_opus | 2×1 | x | yes | 13.68 | 20.61 | 56.36 | 0.66 | 0.24 | 0.74 / 38.91 | 0.85 / 0.65 | pass |
| marble_opus | 2×1 | y | no | 23.50 | 20.23 | 51.46 | 1.16 | 0.46 | 0.56 / 38.69 | 0.57 / 0.66 | marginal |
| basalt_ashlar | 2×1 | x | yes | 15.52 | 7.98 | 10.97 | 1.94 | 1.42 | 2.91 / 4.96 | 0.56 / 0.82 | marginal |
| basalt_ashlar | 2×1 | y | no | 23.76 | 10.00 | 16.62 | 2.38 | 1.43 | 3.74 / 11.48 | 0.01 / 0.69 | marginal |
| oxblood_damask | 1×2.8 | x | no | 13.71 | 18.95 | 26.29 | 0.72 | 0.52 | 2.14 / 4.21 | 0.66 / 0.41 | pass |
| oxblood_damask | 1×2.8 | y | yes | 37.49 | 18.68 | 25.25 | 2.01 | 1.48 | **8.50** / 4.42 | 0.14 / 0.42 | marginal |
| nocturne_bar_still | 1×1 | x | no | 52.55 | 13.02 | 19.55 | 4.04 | 2.69 | 8.82 / 9.09 | 0.03 / 0.89 | visible* |
| nocturne_bar_still | 1×1 | y | no | 39.25 | 11.73 | 18.59 | 3.35 | 2.11 | 15.32 / 5.26 | 0.01 / 0.91 | visible* |
| atlantean_marble | 1×1 | x | no | 11.59 | 11.15 | 13.62 | 1.04 | 0.85 | 1.37 / 1.70 | 0.42 / 0.47 | pass* |
| atlantean_marble | 1×1 | y | no | 14.28 | 11.16 | 13.10 | 1.28 | 1.09 | 2.17 / 1.48 | 0.15 / 0.46 | marginal* |
| basilica_rose | 1×1 | x | no | 51.49 | 5.38 | 8.16 | 9.57 | 6.31 | 0.82 / 2.33 | 0.06 / 0.96 | visible* |
| basilica_rose | 1×1 | y | no | 42.62 | 5.45 | 8.22 | 7.82 | 5.19 | 23.59 / 1.93 | 0.09 / 0.96 | visible* |

\* single-use baseline: the class only says what *would* happen if wrapped; nothing wraps there.
That is the point of a baseline — an illustration's dark border (same picture at two different
sizes) produces ratio 4–10 and is fine, while the "seamless attempts" score 0.43–2.0.

**Reading the table**

* `gilded_bronze` x: ratio 0.43 — the wrap is quieter than an average interior step because the
  sheet's own ~3 px dark edge vignette meets its mirror and synthesises a mullion (this is also why
  gradient-corr is 0.00 there: both edges are dark lines, no structure to correlate).
* `marble_opus` x: ratio 0.66 with high gradient correlation 0.85 — geometric inlays continue across
  the wrap. Best structural pass in the set.
* `basalt_ashlar` x: ratio 1.94 / vs p95 1.42 — the seam is a stronger step than 95 % of interior
  steps (the 1 px bright gold border on both edges pairs into a 2 px joint) but the **luma step is
  only 2.91** (p95 4.96), i.e. no brightness band. Reads as a mortar joint.
* `oxblood_damask` y: ratio 2.01 / vs p95 1.48 → *marginal* mechanically, and luma step 8.50 (p95
  4.42). The visual check explains why it is still fine: the two edge rows contain the dense gold
  frieze (flower/greek-key arcs) while the tile margins are plain velvet, so the *row means* differ
  although the artwork is symmetric about the wrap line. At 3× zoom the seam closes a complete
  flower — see `texture-seam-oxblood_damask-y-zoom3x.png`.
* `arena_sand` y: the only row that is visibly wrong (class **visible**, vs p95 1.53, luma step
  12.43 vs p95 3.17). See §5 for before/after.

---

## 3 · How the seams look at world scale

World-scale conversion comes from the manifest `world_scale` blocks (tile metres = face ÷ repeat;
pixels/m = 1024 ÷ tile). "Screen px" uses the shipped live captures, where the arena disc is ≈ 700 px
wide (≈ 90 px/m), the columbarium wall ≈ 430 px for 4.8 m (≈ 90 px/m) and the paving apron ≈ 600 px
for 4.4 m (≈ 136 px/m); the free orbit/zoom can get 2–4× closer.

| texture | tile (m) | px/m | mm/px | seam in world | what a player sees |
|---|---|---|---|---|---|
| arena_sand | 3.90 × 3.90 | 262.6 | 3.81 | two seams along the centre diameters; junction exactly at arena centre | at hero distance the junction sits under the central golden fighter and the big blood pool → reads as busy sand. Orbit/zoom that clears them exposes a **straight horizontal line** across the floor: a ~25 cm pebble sliced in two (~20 screen px at hero zoom) and a 12.4/255 brightness step = a faint band; the x seam is milder (cut stone at the edge). Also: the 2×2 repeat puts the central rune circle and the large blood splats on a 4-up grid — that repetition is more noticeable than any seam |
| gilded_bronze | 0.43 × 0.46 | 2381 × 2226 | 0.42 | u = 1 at the bar front's centre | 0.42 mm/px — far beyond screen resolution at any sane distance. The wrap lands on a mullion and the 4×2 eagle panels read as a cabinet front; y never wraps. No seam visible in nocturne-live.png (the bar front is partly behind the tapster and glasses) |
| marble_opus | 2.20 × 2.20 | 465.5 | 2.15 | u = 1 on the apron centre line (x = 0) | the seam completes a central octagon medallion, 2.15 mm/px → ~0.3 screen px at hero; the paving-live.png crop shows unbroken octagons; the eye is drawn to the motif, not a line |
| basalt_ashlar | 2.40 × 2.85 | 426.7 × 359.3 | 2.34 × 2.78 | u = 1 at 2.4 m from either jamb | the wrap synthesises a 2 px gold joint (= 4.7 mm wide) like the other joints in the sheet; the marble-live.png wall shows continuous masonry; the tiles are slightly anisotropic (blocks run 1.19× wider than tall) which is consistent with ashlar. No visible hard line |
| oxblood_damask | 0.55 × 0.482 (1.35 m banner) | 1862 × 2124 | 0.54 × 0.47 | y seams at 35.7 % and 71.4 % of the cloth height | the banner is ~45 px wide in nocturne-live.png; seams sit at motif centres where a flower completes → no line. Emissive (intensity .26) lifts the gold; the seam's 8.5 luma step is invisible at that size |
| single-use baselines | — | nocturne 422; atlantean 230 | — | none | nothing wraps; edge statistics are reference only |

The most legible "texture depth" issue at world scale is therefore **not a seam line but motif
repetition**: arena sand's rune-circle/blood-splat 4-up grid at 2×2, and the 8 identical eagle panels
on the bar front. Those come with the repeats and are left as is (out of scope: recommend the
texture owner consider a quieter sand sheet if a larger arena is ever built).

---

## 4 · Exact recommendation per texture

1. **arena_sand — FIX ADOPTED (candidate supplied, then applied by the lead).** Keep `repeat [2,2]`;
   `public/textures/arena_sand.jpg` is now the candidate `scripts/blender/textures/candidates/arena_sand_seamless.jpg`
   (same 1024×1024 sRGB JPEG; zero code change). The audit itself did not overwrite it. If the candidate were rejected, the zero-asset fallback
   is `repeat [1,1]` in `worldTextures.ts:60`: no wraps at all, at 7.6 mm/px instead of 3.81 mm/px
   (already ~1.5× oversampled in the hero shot; would soften at 2× zoom).
2. **gilded_bronze — keep `repeat [2,1]`.** Do not change. **Never set repeat.y > 1**: the sheet's
   bottom border is dark (luma 14.4) against a bright top border (74.7) → step 60/255, ratio 3.24.
   Keep repeat.x a whole number (wrap must land on the mullion).
3. **marble_opus — keep `repeat [2,1]`.** No change. Both axes actually pass/are safe
   (y: ratio 1.16, vs p95 0.46); a future y repeat = 2 is allowed by the numbers.
4. **basalt_ashlar — keep `repeat [2,1]`.** No change; do not tile y (ratio 2.38). The numeric
   `marginal` is masked as mortar. A crossfade candidate was tried and rejected (§5).
   If the wall is ever viewed from < 1 m, prefer `repeat [1,1]` (single sheet, no wraps) over a
   blended candidate — at the cost of 1.7× wider blocks.
5. **oxblood_damask — keep `repeat [1,2.8]`.** No change; do not tile x (unused, pass anyway).
   Do not "fix" the marginal y row with a crossfade — it ghosts the flower (§5). If the banners ever
   get a close-up hero shot, `repeat.y = 3.0` (tile 0.45 m) makes the top edge land on a motif
   boundary instead of mid-tile.
6. **nocturne_bar_still, atlantean_marble, basilica_rose — single use, no change.** Keep them
   un-tiled (ClampToEdge / repeat 1).

---

## 5 · The candidate: `arena_sand_seamless.jpg`

**File** `scripts/blender/textures/candidates/arena_sand_seamless.jpg`
— 1024×1024, 597 801 B, JPEG q92 4:2:0, sha256 `032a704354fecdc8fa4e29d1bfd46ff1dab44e319febc89a464b07c6903ae8c7`.
Produced deterministically by `seam_audit.py`.

**Method — torus-safe offset + blend (half-shift edge crossfade).** Per wrapped axis: pick a torus
cut `shift` near N/2 whose adjacent line pair is the lowest-contrast, lowest-luma-step cut
(scored `diff + 2·luma_step`, step 4 px search over N/2 ± 220):
x → `428` (cut diff 14.32, luma step 0.17), y → `664` (cut diff 16.15, luma step 0.07).
Then `O(i) = (1−w(i))·I(i) + w(i)·I(i+shift)` with `w = 1` over the outer 16 px and a smoothstep
fall-off to 0 at 32 px. At the wrap border the output is the shifted sheet, whose edge pair is the
adjacent interior pair `(shift−1, shift)` → continuous; the original seam moves into the canvas and
is spread over the two 16 px blend strips.

**Before → after** (measured on the JPEG actually written; full metrics in the manifest):

| axis | wrap ΔRGB | ratio | vs p95 | luma step | class |
|---|---|---|---|---|---|
| x | 25.07 → **14.57** (−41.9 %) | 1.40 → 0.81 | 1.19 → 0.69 | 0.26 → 0.40 | marginal → **pass** |
| y | 32.72 → **16.86** (−48.5 %) | 1.73 → 0.89 | 1.53 → 0.79 | 12.43 → **0.48** | visible → **pass** |

Visual: at 3× zoom the sliced pebble and stick are gone; the 32 px band = 12 cm on the 3.9 m tile
blends two sand patches and reads as ordinary raked sand — no double-exposure even at 3×, unlike the
structured-texture attempts below. The rest of the sheet is unchanged (so the rune circle / splat
repetition stays — that is inherent to 2×2).

Adoption: the lead overwrote `public/textures/arena_sand.jpg` with the candidate (identical size and
format). No source or repeat change was needed. `docs/blender/generated_textures_manifest.json`
records the new sha256/bytes under `wave7`; `docs/blender/texture_seams_manifest.json` keeps the
pre-adoption audit and marks the candidate `adopted`. Re-running `seam_audit.py` now would measure
the already-fixed sheet and rebuild this baseline, so the before/after table above is the preserved
audit record.

### Alternatives evaluated and rejected

| texture | attempt | metric result | why rejected |
|---|---|---|---|
| basalt_ashlar x | crossfade, cut col 404, band 16 / 32 / 48 | wrap 15.52 → 4.64; ratio 0.59; luma step 2.91 → 0.01 | at 3× zoom the 16 px band smears the block edge / ghosts two spiral borders; the base seam already reads as a mortar joint |
| oxblood_damask y | crossfade, cut row 336, band 16 / 32 / 48 | wrap 37.49 → 11.35; ratio 0.61; luma step 8.50 → 0.20 | ghosts the central flower's petals at 3× zoom; the base seam closes the flower crisply — the fix is visually worse than the "problem" |
| gilded_bronze / marble_opus | — | already pass | nothing to fix; any blend would only add ghosting to crisp carvings / inlays |

A mirror-safe (half-mirrored) tile was not produced: the only failing texture is noise-like sand
where the crossfade is already invisible, and mirroring the structured sheets would duplicate
motifs visibly.

---

## 6 · `cursus_pulvinar_panel.jpg` — candidate framed fresco

* **File** `scripts/blender/textures/cursus_pulvinar_panel.jpg` — 678×768, 128 991 B, JPEG q90,
  sha256 `5fb5a17a20bf8aabad3b0151d40fa18a4b782888a932f43ad7ddf82506430d22`, aspect **0.883** (portrait).
* **Source** `src/assets/images/lore_ludi_cursus_racing.jpg`, crop `(775, 58, 1015, 330)` = **240×272**
  native pixels, upscaled 2.83× (plus brightness ×1.08, contrast ×1.06, colour ×1.10, unsharp) in
  `build_textures.py:143-145`.
* **Content** the Cursus pulvinar (Imperator's box): gilded eagle pediment with three golden eagles,
  crimson swags, dark columns, three red banners with gold emblems, notables in the box and a crowd
  along the bottom edge against a deep blue sky. It is an illustrated codex plate, not a photograph
  and not a tile.
* **Resolution** stored 678×768, but real optical detail is ~240 px across. At a 1.3 m tall panel
  that is ~185 px/m true detail (5.4 mm/px) vs the live world camera's ~90–180 px/m → fine at
  **≥ 3.5–4 m**, soft in a **< 2 m** close-up. Do not use it as a 3 m wall mural or behind readable
  text.
* **Aspect / crop** portrait 678:768; keep the 0.883 ratio (e.g. 1.10 × 1.25 m or 1.30 × 1.47 m) or
  extend with a wider mat to a square. Do not stretch to a landscape panel. The crop keeps the full
  pediment with breathing room; the bottom edge slices the crowd mid-body → hide with the frame lip /
  velvet slip. Unsharp halos on the gilding are only visible at 100 %.
* **Placement idea (no integration done):** a framed interior wall fresco **1.3–1.5 m tall**, on a
  dark oxblood / basalt / timber wall, eye line 1.6–2.0 m, **≥ 3.5 m from the walk path**, e.g.
  (a) Ludi Cursus / Amphitheatre entrance or pulvinar box front facing the queue; (b) Basilica nave
  side wall above the banners; (c) Chancery / Cursus Honorum stair hall. Frame: 0.06 m antique-gold
  beading + 0.03 m dark inner slip, 0.04 m standoff; optionally flanked by two existing
  0.55 × 1.35 m oxblood-damask banners for a matching 1.35 m height. Material: `MeshStandardMaterial`
  map only, roughness ≈ 0.85, metalness 0, **no emissive map** (keep the ink outlines readable in
  shade), sRGB, ClampToEdge, single use.
  Mock: `docs/screenshots/texture-seam-cursus_pulvinar-mock.png`.
* **Verdict:** RECOMMENDED as a single-use framed illustration (Basilica / pulvinar wall), not as a
  tile. Approve the source-crop resolution limit and portrait aspect first. It has no plane, frame,
  collider, LOD, loader entry or E2E yet — that is a future wiring pass, out of scope here.

![cursus_pulvinar_panel framed placement mock](../../screenshots/texture-seam-cursus_pulvinar-mock.png)

---

## 7 · Limits

* Metrics are 8-bit sRGB pixel statistics of the flat sheets; they do not model scene lighting,
  emissive maps, tone mapping, mip-mapping or anisotropic filtering.
* Only shipped repeats are rendered; unused axes are numbers for reference, not rendered seams.
* Visual judgments come from PIL tiled previews at the shipped repeats, 3× LANCZOS seam zooms and
  the existing live captures `docs/screenshots/texture-expansion-*-live.png`; **no new browser
  capture / E2E was run** in this audit.
* Classification thresholds (1.10 × mean, 1.5 × p95) are a transparent heuristic tuned to these
  sheets, not an industry standard; the visual verdict sits next to the mechanical one for that
  reason.
* The candidate was adopted by the lead after the audit; the Wave-6 live arena capture was taken
  before adoption (old sheet). A fresh `texture-expansion` E2E was run after adoption to refresh
  the live capture, but the audit's own numbers remain flat-sheet measurements, not a fresh
  in-scene seam measurement.
* The audit does not touch `src/`, `public/textures/` or any shared world view; `git` is the source
  of truth for the diff (new files only under `docs/blender/`, `docs/gamedev-team/wave-7/`,
  `docs/screenshots/texture-seam-*`, `scripts/blender/textures/seam_audit.py`,
  `scripts/blender/textures/candidates/`).

---

## 8 · Reproduce & files

```bash
cd /Users/damientrog/antigravity/Lex-Atlantis-Imperium
python3 scripts/blender/textures/seam_audit.py
# -> prints the table, rewrites docs/blender/texture_seams_manifest.json,
#    docs/screenshots/texture-seam-*.png and candidates/arena_sand_seamless.jpg
```

Run this on the pre-adoption sheet (sha256 `37f0435c…`) to reproduce the before/after audit.
On the adopted live file it would document the fixed sheet instead.

Needs only Pillow (ran on Python 3.15 / Pillow 13.0.0, ~4.8 s). Deterministic.

**Previews written** (all under `docs/screenshots/`):

| texture | shipped repeat | seam zoom (3×) | candidate |
|---|---|---|---|
| arena_sand | `texture-seam-arena_sand-asused-2x2.png` | `…-x-zoom3x.png`, `…-y-zoom3x.png` | `texture-seam-arena_sand_seamless-asused-2x2.png`, `…-x-zoom3x.png`, `…-y-zoom3x.png` |
| gilded_bronze | `texture-seam-gilded_bronze-asused-2x1.png` | `…-x-zoom3x.png` | — |
| marble_opus | `texture-seam-marble_opus-asused-2x1.png` | `…-x-zoom3x.png` | — |
| basalt_ashlar | `texture-seam-basalt_ashlar-asused-2x1.png` | `…-x-zoom3x.png` | — |
| oxblood_damask | `texture-seam-oxblood_damask-asused-1x2p8.png` | `…-y-zoom3x.png` | — |
| atlantean_marble (reference only) | `texture-seam-atlantean_marble-reference-2x2.png` | — | — |
| pulvinar mock | `texture-seam-cursus_pulvinar-mock.png` | — | — |

Before / after at 3× zoom on the arena floor (left: shipped sheet, seam at centre; right: candidate):

| shipped `arena_sand` y seam | candidate y seam |
|---|---|
| ![arena sand y seam before](../../screenshots/texture-seam-arena_sand-y-zoom3x.png) | ![arena sand y seam after](../../screenshots/texture-seam-arena_sand_seamless-y-zoom3x.png) |
