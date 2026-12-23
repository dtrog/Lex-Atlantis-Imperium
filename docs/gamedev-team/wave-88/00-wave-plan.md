# Wave 88 — "The First Frame Bites" — implementation wave plan

*Lead wave plan · 2026-12-23 · follows the Wave 87 eighteen-seat review + asset-forge brief
(`docs/gamedev-team/wave-87/00-synthesis.md`).*

## Why this wave

Wave 87 said the same thing five ways: the build has more loops than ever, and several of
them lie about their price or never reach the player. Wave 88 funds the accepted queue from
the synthesis: one flagship Blender + GIMP + image-generation asset, the first-frame declutter
that lets the city own the screen, the sound of the finisher's contact, the Mädchen ladder's
real bloodlust price, the manual-step money faucet, the guided next step after the first
office, the 3D structural-key rebuild churn, and three ledger truth fixes (absolution
snapshot, heir Trait Standard, Chemist/house-show dependence).

## Accepted tasks and owners

| # | Task | Source seat | Owner (Wave 88) | Files (primary) | Status |
|---|---|---|---|---|---|
| 1 | **W2-ECLIPSE-CATHEDRAL-01** — Blender-built Eclipse Cathedral in the empty centre skyline gap; two generated plates GIMP-graded into albedo + emissive; manifest + asset test + wiring + pixel gate | 19 asset forge | blender-cathedral | scripts/blender/eclipse_cathedral.py, scripts/gimp/eclipse_cathedral_atlas.py, public/models/eclipse_cathedral.glb, public/textures/eclipse_cathedral_*.jpg, src/game/eclipseCathedralAsset.test.ts, ImperiumWorld3DView.tsx (seam), city-story-truth.mjs, docs/civic-art-direction.md | DONE |
| 2 | **W2-FIRST-FRAME-01** — `Travel ▾` disclosure; canvas top ≤260 px at 1440×900, ≥540 px stage, ≤3 controls above it; camera toggle in-canvas | 06 art director | world-first-frame | ImperiumWorld3DView.tsx (controls), tests/e2e/city-story-truth.mjs + landmark callers, docs/civic-art-direction.md | DONE |
| 3 | **W2-AUDIO-15** — `finisherContactCues(style, kind)` played at the existing `beat(strikeDelay)` contact; kill ≠ mockery | 09 audio engineer | audio-finisher | arenaFinisher.ts, arenaFinisher.test.ts, CombatArena3D.tsx, docs | DONE |
| 4 | **Mädchen ladder (merged)** — W2-DARK-01 bloodlust gate + +10 copy, and RT-W2-01 heat cool-down per cycle | 17 dark gamers + 01 red team | madchen-ladder | madchenOperations.ts, MadchenOperationsPanel.tsx, strategyEngine.ts (one call), tests, docs/madchen-first-blood-to-knife.md, madchen-arena-gameplay.mjs | DONE |
| 5 | **W2-ECON-02** — guarded manual polity step; no second da/ams/dominance payout outside the cycle | 16 economist | econ-faucet | polityEngine.ts, App.tsx, PolityView.tsx, SwarmCommandPanel.tsx, wave87PolityFaucet.test.ts, gameplay guide | DONE |
| 6 | **W2-GP-87-01** — after the first office guide names Arena, then courtship → Domus; objectives done/total by stage filter | 02 gameplay | guide-rearm | progressionGuide.ts, progressionGuideLayers.test.ts, CampaignObjectivesPanel.tsx | DONE (17/17 tests; lint clean; no browser run) |
| 7 | **W2-PROGRAMMER-01** — rival `influence` out of the structural scene key; `data-world-dynamic-rebuilds`; one cycle → zero rebuilds | 08 programmer | world-perf | worldSimulators.ts, ImperiumWorld3DView.tsx, world3dSimulation.test.ts, world-perf-budget.mjs | DONE |
| 8 | **W2-PSY-87A** — absolution is a snapshot of deed ids, not a kind immunity | 03 psychologist | psy-absolution | deedsEngine.ts, polityEngine.ts, familyRelationships.ts, types.ts, saveSystem.ts, tests | DONE (89 focused + full npm test 2444/2444; lint clean) |
| 9 | **W2-EUGENICS-HEREDITY-01** — Trait Standard reaches `welcomeHeir`; rejected traits never inherited; unfit heir blocked | 04 eugenicist | eugenics-heredity | lifeSimEngine.ts, bloodlineRegistry.ts, PolityView.tsx, types/save, tests | DONE |
| 10 | **W2-CHEM-LEDGER-88** — one dependence helper for both Chemist branches + `playerAddiction` for the sovereign's house-show dose | 13 chemist | chem-ledger | viceEngine.ts, officePractices.ts, spectacleInterventions.ts, OfficePracticesPanel.tsx, tests | DONE |

## Image-generation note

The default Google image provider returned `402 payment_required` (prepayment credits depleted)
and `openai` returned `429 insufficient_quota` at the start of this wave. Per the user's
instruction to "generate images via other models", the two Eclipse Cathedral source plates were
generated with the configured **google-sub** subscription provider (gemini-3.1-flash-image,
1K). The first front plate had a white background and was regenerated once on a black
background; the accepted sources are staged at `docs/art/eclipse-cathedral/source_front.png`
and `source_wall.png`.

## Validation to run after implementation

- `npm run lint`
- focused `tsx --test` per task (as named in each Wave-87 report's acceptance)
- full `npm test`
- `npm run build`
- E2E where the host allows: `city-story-truth.mjs`, `world-perf-budget.mjs`,
  `arena-fatality.mjs`, `arena-humiliation.mjs`, `madchen-arena-gameplay.mjs`
- Wave-88 report `docs/gamedev-team/wave-88/00-report.md` + LEARNINGS update


## Progress log (final)

- All 10 accepted tasks reported DONE; final combined verification: `npm run lint` clean;
  `npm test` **2,465 pass / 0 fail**; `npm run build` clean.
- Focused E2E on the final build: `city-story-truth.mjs` exit 0 (firstFrame canvasTop 204,
  visibleStage 696, controlsBeforeCanvas 1; Eclipse loaded marker; pickables 44),
  `arena-fatality.mjs` exit 0 (FATALITY strike, camera 16.9°/13.62° clearances),
  `world-dynamic-rebuilds.mjs` exit 0 (rebuilds 3→3, draws 2490→2490),
  `madchen-arena-gameplay.mjs` exit 0 with `MADCHEN_E2E_SKIP_SHOTS=1` (full ladder from 80
  bloodlust to 0, heat 39, dinarii 1043), `living-atmosphere.mjs` exit 0.
  Not green on this host: `world-perf-budget.mjs` (CDP/BTM) and ~33 E2Es only syntax-checked.
- Red-team review `redteam-88` (read-only, 181 focused tests): 1 HIGH (RT88-01 legacy
  advance-first double polity tick) + 4 LOW fixed (RT88-04 guide gating, RT88-05 eclipse
  dispose leak, RT88-02 swarm fallback functional update, ...), 2 LOW accepted as noted
  (RT88-03 demo walkthrough tick lock; RT88-06 duplicate suppressed laugh cue).
- Docs: `DOCUMENTATION.md` Team Wave 88 bullet, `docs/gamedev-team/LEARNINGS.md` Wave 88
  section, task-specific guides updated by each owner.
