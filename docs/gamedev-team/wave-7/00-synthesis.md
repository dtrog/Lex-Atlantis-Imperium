# Wave 7 Synthesis — The Atlantis Gamedevelopment Team

## One-paragraph verdict
**Pass — three open unknowns are now measured and gated.** Wave 7 closed the label-title gate (all six overview district titles at **12.00 px em**, 0 overlaps, inside the safe area, with before/after evidence), recorded the first draw-call/triangle baseline (**7,508 calls / 214,841 triangles** at overview; 46.2% are GPU-only ink outlines), and ran a seam audit on every repeated texture sheet. Only the arena sand failed as used; a seam-free candidate was adopted (`public/textures/arena_sand.jpg`, 597,801 B) and the texture captures were re-run. The pulvinar crop was evaluated but not integrated. Full suite: **2133 pass / 0 fail**; **12 focused E2Es** pass sequentially; lint + build clean.

## Seat-by-seat readout
| Seat | Headline | Evidence | Task / outcome | Disposition |
| :--- | :--- | :--- | :--- | :--- |
| Label gate (06/06) | Before: 6 title em values 7.57–11.44 px, five under 11; after: 12.00 px em, 0 overlaps, safe area; close-up 14.96 px | `wave-7/01-label-gate.md`; `tests/e2e/world-label-legibility.mjs`; `label-legibility-{before,live,closeup}.png`; `__lexWorldLabelQa()` | `districtFarScale()` dynamic far tier (2.8–6.5× clamp, 12 px target); task-36 complete | accepted |
| Perf budget (08/01) | Overview 7,508 calls / 214,841 tris; heaviest runner-up Nocturne 6,010/179,673; SWIFTSHADER overview 4,041 → 3,467 calls (46.2%) are GPU-only outlines | `wave-7/02-perf-budget.md`; `tests/e2e/world-perf-budget.mjs`; `perf-budget-overview-live.png`; `data-world-*` attrs | Throttled after-render telemetry; task-37 complete | accepted — baseline only |
| Texture depth (06/07) | Only `arena_sand` had a visible seam; candidate passes both axes; 16 contact sheets; guard rails recorded | `wave-7/03-texture-depth.md`; `docs/blender/texture_seams_manifest.json`; `scripts/blender/textures/seam_audit.py`; `texture-seam-*.png` | Lead adopted candidate as `public/textures/arena_sand.jpg`; pulvinar evaluated, not integrated; task-38 complete | accepted |
| Lead | Docs, source map, verification and final report | `DOCUMENTATION.md` Wave 56; `civic-art-direction.md` Wave-7 section; `civic-life-and-quarter.md`; `README.md`; this file | lint/build/full tests/12 E2Es; captures reviewed | accepted |

## Cross-cutting themes
1. **Measure before claiming.** The Wave-4 "3/5 under 11 px" was a sample; re-measuring all six found five under 11 px, and the fix is a repeatable gate rather than a one-shot nudge. The performance numbers are explicit about scope (draw calls / triangles only, one machine, Asylum unsampled).
2. **Fix the tier that is broken.** The label fix touches only the far (>26 m) tier; mid/near tiers and venue/actor visibility are untouched, so close-ups kept their old proportions and the safe-area filter stayed unchanged. The remaining dip around 20–26 m is recorded, not hidden.
3. **Seams are now empirical.** The generated sheets are no longer called "seamless attempts" without measurement: one failed, one candidate passed both axes and is live; the other four are used with the wrap guard rails in `texture_seams_manifest.json`. No normal/roughness maps were added.
4. **A baseline is not a budget.** 7,508 calls at overview is recorded, with proposals (outline distance LOD/cull first; merge/instance statics; coalesce district outlines) and an indicative ≤4,500 target — not enforced and not claimed as met. No FPS/memory claim is made.

## Conflicts resolved
| Tension | Resolution |
| :--- | :--- |
| Wave-4 audit sampled five districts and reported 3/5 under 11 px | Wave 7 re-measured all six district plates with the actual fitted title size; baseline and after table in `01-label-gate.md`; the old number is superseded |
| Making labels bigger risks overlaps at the dense south edge | Dynamic per-plate far scale + live title metrics; measured 0 pairwise overlaps, tightest gap 9.64 px; no y-offset changed |
| "Seamless" generation prompt vs. real edge seams | `seam_audit.py` contact-sheet audit; only `arena_sand` failed; candidate adopted; wrap guard rails for the other sheets |
| `cursus_pulvinar_panel` crop could add an arena fresco | Evaluated as 1.3–1.5 m single-use framed fresco; not integrated; no new surface claim |
| Renderer telemetry could add per-frame DOM work | Throttled (~1 s), after render only, attributes removed on unmount |

## What changed (accepted deliverables)
- `ImperiumWorld3DView.tsx`: `districtFarScale()` + constants (206–243); far-tier LOD loop (5975–6011); read-only `__lexWorldLabelQa()` probe; `publishWorldPerfTelemetry()` (5608–5630) called after `renderFrame()` (5954–5958), attrs cleaned on unmount.
- New E2Es: `tests/e2e/world-label-legibility.mjs` (also `LABEL_GATE_MODE=before`, `LABEL_GATE_REPORT`), `tests/e2e/world-perf-budget.mjs`.
- New reports: `wave-7/01-label-gate.md`, `02-perf-budget.md`, `03-texture-depth.md`, `00-synthesis.md`.
- New captures: `label-legibility-{before,live,closeup}.png`, `perf-budget-overview-live.png`, 16 `texture-seam-*.png`, `texture-seam-cursus_pulvinar-mock.png`.
- `public/textures/arena_sand.jpg` replaced with the seam-free 1024² candidate (597,801 B, sha `032a7043…`); `docs/blender/generated_textures_manifest.json`, `texture_seams_manifest.json` updated; `texture-expansion-*` captures re-run after adoption.

## Still open (do not claim met)
- **Labels:** mid (16–26 m) and near tiers unchanged; fit-shrunk Nocturne dips below 11 px around 20–26 m; far 6.5× cap saturates under a ~490 px canvas height. Measured at DPR1/default GPU 1440×900/1440×1120 only; no OCR (title em from live fitted metrics, corroborated by screenshot glyph rows).
- **Performance:** 7,508 overview calls is a baseline, not a pass/fail gate; no FPS/memory sampling; Asylum camera unsampled; telemetry counts include shadows? — not claimed beyond the six sampled cameras.
- **Textures:** no normal/roughness maps; `cursus_pulvinar_panel.jpg` and `basilica_floor_ring.jpg` remain unused; seam audit is edge-statistics + contact sheets, not a solved UV normal map.
- **Carried from earlier waves:** structural invariant tests (W5-02/W5-03), real-device TTS/audio, gladiator/stadium 2D capture parity, native-build docs scan. See `wave-4/00-synthesis.md`, `wave-5/00-synthesis.md`, `wave-6/00-synthesis.md`.

## Confidence & limits
- **High:** label after measurements + overlap/safe-area gate, E2E before/after modes, renderer telemetry readings, arena-sand edge metrics and adoption, 2133 unit tests, and 12 sequential E2E passes re-confirmed on the final tree (16–19 s each).
- **Medium:** whether 12 px em is the right long-term art target (it meets the 11 px gate); whether the far-tier helper behaves at other viewport widths below ~490 px; aesthetic judgement of the new sand texture in motion.
- **Unverified:** other GPUs/browsers, sustained frame rate, seam visibility under close-up lighting, the unintegrated pulvinar fresco, and all earlier open items.
