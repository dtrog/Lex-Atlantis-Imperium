# Wave 4 — Synthesis (Chancery, The Margin, rites hardening + Wave-3 review, 2026-12-22)

## Verdict

**Conditional pass.** Four parallel seats landed a new shadow district and hardened the Three Dark Verbs while one fresh redteam/art seat reviewed the Wave-3 snapshot:

- **Chancery of the Veil** at `(-6.0, -9.9)` — handle-less basalt door, 22 live Cursus Honorum plaques, 12 Lacuna plaques + witness strip, desk map/ledger, seated Markus, the **The Margin** GLB (`chancery_scribe.glb`, 358 objects, 16,200 tris, 21 materials, 1.80 m, 603,476 B, audit pass/pass, sha256 `69d3653a…`, `data-scribe-loaded`, procedural fallback), live `chanceryStory.ts` ledger (7 tests), sixth district plate, `chancery-district.mjs` pass, `chancery-live.png`.
- **Rites hardening** — `worldRitesMachine.ts` idle→armed→confirm reducer (9 tests) with focus restore and auto-disarm on selection/subject changes; `worldRites.ts` (28 tests) now reports clamp-true applied deltas with boundary parity and a typed `WorldRiteOutcome`; App callbacks typed.
- **Wave-4 review** — `01-review.md`: conditional pass, no P0/P1, P2/P3 truthfulness and structural findings (V-01 false Nocturne caption, V-02 3/5 label titles under the 11 px gate, V-03 Broker plinth cut, V-04 overstated art quick wins, V-05 five-sigil structure untested, V-06 unmeasured GLB draw calls, V-07 Nocturne proximity bubble untested, V-08 GLB tests don't parse the payload, V-09 no real 3D-pickable click, V-10…V-13 P3s).

The lead corrected the truthfulness and framing findings that were cheap and safe in Wave 4: the Nocturne caption now quotes the fresh-campaign ledger (`Soma 12 / Nectar 6 / Dust dry`, licensed 35 regulars), The Broker's Scale moved from `(-3.4, 8.5)` to **`(-3.0, 7.6)`** (inside the offices frame), world lighting was lifted (`0x0b1220` bg/fog, hemi `1.15`/`1.65` SW, sun `2.35`/`2.75` SW, basalt `0x2a2936`, marble `0x454154`), and the Chancery plates got a 0.62 safe-area scale.

**Still open (do not call the art or structural gates met):** 3/5 overview district titles are still below the 11 px target; the Magister/Tapster/Margin draw-call bill is unmeasured on a real GPU; no focused E2E raycasts the canvas for a pickable; the five-sigil/proximity/GLB-parse invariants lack the structural tests W5-02 asks for; TTS/audio remain unverified on real devices. These are Wave-5/6 candidates, not regressions of Wave 4.

Wave 5 used the next slot for two things instead: the **first image-mapped surfaces** (Basilica rose-window decal from the 2D plate + generated Atlantean marble backdrop; see `docs/civic-art-direction.md` §Textures and `DOCUMENTATION.md` Wave 54) and the **E2E split** (`marble-remains.mjs` owns the Marble flow after macOS BTM began killing headless Chrome at ~30 s; `civic-role-open-world.mjs` keeps role/duty/office/Asylum).

## Wave-2 task

The next wave should take the fresh review's queue rather than adding another district first:

1. **W5-01 — truth + label/offices gate:** finish the measured label gate (title ≥11 px on all five district plates, atlas mipmaps/anisotropy, plate count/edge clipping), and record before/after numbers; keep the corrected Nocturne caption pinned by exact ledger assertions. Broker re-frame/lighting (V-03/V-04 partial) are done in Wave 4.
2. **W5-02 — structural invariants:** pure `labelKindFor()` / `isNearNocturne` helpers, five-sigil descriptor count, real GLB JSON parse for Tapster/Magister/Margin/Scribe, and a canvas-raycast pickable click proof.
3. **W5-03 — draw-call budget:** measure `renderer.info.render.calls` at overview/offices/Nocturne before adding another character; merge static shells per material or record a budget.

## Confidence

**High** for the Wave-4 build claims reproduced by the lead: `chancery-district.mjs` passes, `chancery-live.png` reviewed, the Margin manifest/hash/audit match, `worldRitesMachine` reducer tests pass, full `npm test` **2128 pass / 0 fail** at the Wave-4 freeze, lint clean. **Medium** for the review's pixel measurements (captures, not a live DOM audit) and for the reviewer's inability to run build/E2E/Blender. **Unverified:** real-GPU draw calls and frame time, 3D pickable click, real-device TTS/audio. Wave 5 then reached **2130 pass** with the texture tests; both split E2Es pass in 16–20 s.
