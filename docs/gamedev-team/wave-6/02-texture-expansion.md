# Wave 6 — Texture Expansion & Click-Truth Implementation Report

## Verdict
**Pass, with honest limits.** Wave 6 turns the texture programme from two Basilica surfaces into eight surfaces across five districts and makes the real canvas raycast click browser-proven. The implementation is evidence-backed by four in-world captures, eight success markers, seven blocked-URL fallback checks, one CDP mouse click, 3 new unit tests and the full suite (**2133 pass / 0 fail**). Characters, the Civic Quarter, structures and most props remain procedural colour/emission materials; the generated sheets are not tile-verified PBR sets.

## Evidence inspected
- `src/components/world3d/worldTextures.ts` (new): six-entry `WORLD_TEXTURE_SURFACES` manifest, `loadWorldTexture`, success/fallback markers, disposal.
- `docs/blender/generated_textures_manifest.json` (7 entries incl. prompts/hashes) and `docs/blender/basilica_rose_window_manifest.json`.
- `docs/gamedev-team/wave-6/01-pick-click-report.md` (pass), `03-wave5-review.md` (conditional pass).
- Captures viewed with `read_image`: `docs/screenshots/texture-expansion-{nocturne,arena,paving,marble}-live.png`, `basilica-rose-textured-live.png`, `world-click-pick-live.png`.
- `tests/e2e/texture-expansion.mjs`, `tests/e2e/world-click-pick.mjs`, `src/game/worldTextures.test.ts`, `src/game/textureDecalAsset.test.ts`.
- Commands run by lead: `npm run lint` (rc 0), `npm run build` (rc 0), `npm test` (**2133 / 0**), and ten focused E2Es sequentially (all rc 0, 16–20 s each).

## What landed (keep)
| Surface | Asset / source | Placement / mapping | Marker |
| :--- | :--- | :--- | :--- |
| Nocturne back-bar mural | `nocturne_bar_still.jpg` (562×768, 138,377 B), crop of `lore_tavern_vice_domus.jpg` | 1.33×1.82 m plane in brass frame behind Tapster | `data-nocturne-bar-texture-loaded` |
| Nocturne bar front | `gilded_bronze.jpg` (1,024², 1,257,783 B) | repeat 2×1, emissive 0.25 | `data-bar-bronze-texture-loaded` |
| Amphitheatrum sand | `arena_sand.jpg` (1,024², 1,382,941 B) | top cap of existing 7.8×7.8 m sand, repeat 2×2, +0.02 lift | `data-arena-sand-texture-loaded` |
| Palace plaza apron | `marble_opus.jpg` (1,024², 1,239,720 B) | 4.4×2.2×0.06 m at (0, 0.04, −0.05), repeat 2×1, tint 0xd9d2c1 | `data-marble-floor-texture-loaded` |
| Six banners | `oxblood_damask.jpg` (1,024², 1,254,683 B) | 2 Basilica + 4 Nocturne, repeat 1×2.8, emissive 0.22 | `data-damask-texture-loaded` |
| Marble columbarium wall | `basalt_ashlar.jpg` (1,024², 936,572 B) | plane around existing niches, repeat 2×1 | `data-basalt-texture-loaded` |

- **Loader:** `loadWorldTexture(renderer, spec, marker)` sets `SRGBColorSpace`, `RepeatWrapping`, anisotropy ≤4 and writes `data-<name>-texture-loaded="1"` on success / `data-<name>-texture-fallback="1"` on error; all textures are tracked in `textureDisposables` and disposed on unmount.
- **Wave-5 gap closed:** the marble apse plane now emits `data-marble-texture-loaded="1"`; blockers on the rose or marble paths produce `data-rose-texture-fallback` / `data-marble-texture-fallback`.
- **Click truth:** `world-click-pick.mjs` sends a real CDP mouse click at client (1012.4, 591.7) on the overview canvas; the dossier changes from `entity_examinator` to **`entity_gladiator_arena`**. A double-click on that pickable does **not** start a walk; clicking ground walks (HUD `IDLE→MOVE→IDLE`) and leaves the selected entity unchanged. `01-pick-click-report.md` found no app bug in the path.
- **Robustness exercised:** `texture-expansion.mjs` passed all 8 success markers at `overview`, `nocturne`, `arena`, `marble`; blocked texture URLs produced all 7 fallback markers and zero page errors. Stone/brass details, sand, mural and banners read clearly in the four captures.

## Findings, limits and truthfulness
| ID | Sev | Evidence | Impact / repro | Recommendation |
| :--- | :---: | :--- | :--- | :--- |
| T-01 | P2 | `generated_textures_manifest.json` prompts say "seamless"; only single placement or gentle repeats used | No tile seam was measured; UV repeats (2×2 sand, 2×1 bronze) could show seams on close cameras | tile-contrast measurement + seam test for any >1 repeat; keep placements ≤1× where possible |
| T-02 | P2 | `worldTextures.ts` uses `MeshStandardMaterial` maps only | No normal/roughness, so lighting response on new maps is flat | add optional normal/roughness generation pass for the top 3 surfaces |
| T-03 | P2 | `texture-expansion.mjs` marker checks are source-adjacent | Markers prove success at four fixed cameras, not pixel-diff against no-texture | add one pixel-diff baseline per surface when budgets allow |
| T-04 | P2 | `world-click-pick.mjs` clicks one target (arena) | Raycast proof is real but single-target; other pickables share the same codepath | add a second click target in a later pass (e.g. Marble) |
| T-05 | P3 | opus apron at (0, 0.04, −0.05) is 4.4×2.2 | Covers a 2.2 m stretch of the central ley road; intentional but visible | confirm with art if the ley line should continue across; if so split the apron |
| T-06 | P3 | `texture-decal.mjs` still waits only for its original markers | Wave-5 marble marker is asserted in `texture-expansion.mjs`, not in `texture-decal.mjs` | align if texture-decal is rerun alone |

## Wave-6 review follow-ups (from `03-wave5-review.md` and lead)
- Fixed: `textureDecalAsset.test.ts` no longer hard-codes manifest length 2 (names + every entry's bytes/sha + at least two entries); rose manifest placement corrected to −6.72 with 0.13 m clearance; marble marker gap closed; README/DOCUMENTATION/civic guide/art guide updated; Wave 5 manifest updated to 7 textures.
- Carried (do not claim met): label title-size gate (3/5 overview titles under 11 px at the Wave-4 audit; not re-measured with new labels), draw-call measurement on 300-mesh class characters, structural tests for five sigils/proximity/GLB parsing, real-device TTS/audio, `texture-expansion.mjs` not registered in `run-e2e.mjs` (focused scripts only).

## Next wave candidate (W7)
1. **W7-A — label gate:** measure actual rendered title pixel sizes at overview, raise only overlarge/illegible labels within the safe area, capture before/after.
2. **W7-B — draw-call diagnostics:** expose/detect draw calls for overview and two heavy districts, record a budget in the art guide.
3. **W7-C — texture depth:** seam measurement for repeated sheets; optional normal/roughness maps for sand and basalt; second click target.
4. **W7-D — TTS/audio real-device pass** or remaining 3D assets (Cursus pulvinar fresco candidate already in `scripts/blender/textures/`).

## Confidence
- **High:** all six surfaces visibly load and are placed as described; markers/fallback behaviour; click path; test counts (re-run by lead).
- **Medium:** visual quality judgement of generated textures (subjective); apron overlap severity.
- **Unverified:** seam continuity on any repeat, normal/roughness response, real-device audio/TTS, per-frame draw calls (renderer.info not instrumented), labels' measured pixel heights after Wave-6 changes.
