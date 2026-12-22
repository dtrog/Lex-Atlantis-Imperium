# Wave 6 Synthesis — The Atlantis Gamedevelopment Team

## One-paragraph verdict
**Conditional pass, with the P1 fixed and the world measurably richer.** Wave 6 finished the texture programme: **eight** image-mapped environment surfaces now cover the Basilica, Nocturne, Amphitheatrum, palace plaza and Marble, backed by a single loader with success/fallback markers and disposal. The real CDP canvas click test proves pickables can be selected by mouse and double-click pickables do not walk. The fresh Wave-5 review found no P0 and one P1 (a brittle hard-coded test), which the lead fixed; the remaining P2s are quality/measurement gaps, not regressions. Full suite: **2133 pass / 0 fail**; ten focused E2Es pass sequentially.

## Seat-by-seat readout
| Seat | Headline | Evidence | Task / outcome | Disposition |
| :--- | :--- | :--- | :--- | :--- |
| Redteam + testing (03) | Wave 5 conditional pass: no P0; P1 `textureDecalAsset` length=2 assertion; marble marker gap; manifest clearance drift | `wave-6/03-wave5-review.md` | P1 fixed by lead; marble marker fixed; manifest corrected; P2s carried | accepted |
| Testing — pick truth (01) | Canvas raycast click works; no app bug | `wave-6/01-pick-click-report.md`; `tests/e2e/world-click-pick.mjs`; `world-click-pick-live.png` | new E2E committed to repo | accepted |
| Art + implementation (02) | Six more surfaces landed with mural crop, generated sheets, banners, sand, apron, basalt | `wave-6/02-texture-expansion.md`; `texture-expansion.mjs`; four captures | Wave-6 build; 3 new unit tests | accepted |
| Lead | Final integration, docs, evidence pass | `DOCUMENTATION.md` Wave 55; `civic-art-direction.md`; `civic-life-and-quarter.md`; `README.md` | tests/build/E2E re-run | accepted |

## Cross-cutting themes
1. **Real pixels beat more paper.** The strongest wave work is visible in-world: the tavern mural, bronze bar, blood-stained arena sand, opus paving, damask banners and basalt columbarium are all captured from the live build.
2. **Truthfulness first.** The Wave-5 review caught that the marble apse marker was never emitted and that a test assumed exactly two textures. Both are fixed; every loader success/fallback has a browser assertion.
3. **Pickability is now a tested promise.** A screenshot cannot prove interactivity; a real mouse click plus dossier transition can. The only gap left is breadth (one click target).
4. **Procedural is still the default.** Eight surfaces are textured; all character GLBs (six), the Blender Civic Quarter, most structures and props remain colour/emission. Do not describe the whole city as textured.

## Conflicts resolved
| Tension | Resolution |
| :--- | :--- |
| Nocturne back-bar mural crop includes two illustrated bartenders (from the 2D plate) | Placed as a framed mural *behind* the live Tapster; reads as tavern art and the live bar stays in front |
| Opus apron (4.4×2.2 m) covers part of the central ley road | Art decided to keep the 2.2 m stretch; recorded as T-05 for a later split if wanted |
| Wave-5 rose `data-marble-texture-loaded` absent | Lead added marker to the marble loader path; texture-expansion asserts all 8 markers in one run |
| Generated sheets claim "seamless" in prompts | Used once or with gentle repeats only; seam measurement is a Wave-7 task, not a claim |

## Wave 7 execution plan
**W7-A · Label legibility gate** — measure rendered title heights at the overview camera; adjust scale tiers within safe area; before/after capture. Files: `ImperiumWorld3DView.tsx`, `tests/e2e` or an image-measure script, `docs/civic-art-direction.md`. Acceptance: all five district titles ≥11 px at 1440×1120 overview, no safe-area clipping.
**W7-B · Draw-call / mesh budget** — instrument overview, offices, Nocturne and Marble for `renderer.info.render.calls` + triangles once per second or in a diagnostic marker; write the measured budget. Acceptance: numbers in docs, no regression gate.
**W7-C · Texture depth** — seam-contrast check on repeated sheets (sand 2×2, bronze 2×1, basalt 2×1, apron 2×1, banners 1×2.8); optional normal/roughness for sand/basalt; second click target (Marble) in `world-click-pick.mjs`.
**W7-D · Candidate props** — `cursus_pulvinar_panel.jpg` (Arena/Chancery fresco) and `basilica_floor_ring.jpg` (if a clean medallion crop can be made); otherwise next district/character.

## Confidence & limits
- **High:** texture load/fallback markers, click truth, tests 2133, ten E2E passes, six surfaces visible in captures.
- **Medium:** visual assessment, platform performance on real GPU, generated-texture seam quality.
- **Unverified:** seam continuity, normal/roughness response, draw calls, labels' pixel heights after Wave-6, real-device TTS, any use on mobile.
