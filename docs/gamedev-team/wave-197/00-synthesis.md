# Wave 197 — Synthesis: the shadow leaves the ledger — Jungen mission staging, dungeon routing and groundwork

*Lead-solo implementation wave for the feature request (m11887, m11922). No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — the feature request is implemented and browser-proven.** A resolved Jungen mission now hands the player to the 3D Imperium and plays each target's chosen method as a world stage; torture is routed to the 3D Torture Dungeon; and the player can lay **12 DA groundwork** for **+8% per step, 2 steps per target per cycle**, on the mission board. The missing theatre switch that kept every stage requested from the Polity screen from mounting is fixed.

## What landed
- `src/App.tsx:1277-1289` — `openWorldStage` now calls `setTheater('world3d')`. This was the root gap: the world view only renders when `theater === 'world3d'`, so every `openWorldStage` call from Polity was stored but never shown. This fixes all existing callers (Jungen strikes and rites, Mädchen execution / operations / humiliation, mission outcomes).
- `src/App.tsx:1293-1310` — added `openWorldStageSequence` (a `worldStageQueueRef` queue) and `handleWorldStageHandled`, wired at `:4679`, so a multi-target petition plays its targets one after another.
- `src/App.tsx:4212` — `onResolveJungenMission` now builds `stagedInputs` from `res.outcomes` and calls `openWorldStageSequence`. `src/game/worldStageDirector.ts:150` StageMethod union gained `talk | extort | intimidate | hire_actors | destroy_character`; the existing `stageSiteFor` sends Jungen methods to `jungen_umbra`.
- Torture goes to the dungeon: `src/App.tsx:4066` (`onJungeStrike`) and `:4118` (`onPerformJungenRite`) now call `setTortureDungeon3D({ prisonerName })` instead of opening a street stage; the dungeon's `prisonerNames` includes the struck prisoner.
- Groundwork: constants at `src/game/jungenMissionBoard.ts:107-109` (cost 12, chance 0.08, max 2); the roll gains it at `:856-859`; `expectedNet` accepts `extraChance` at `:942-948`; `jungenMissionGroundworkCount` / `applyJungenMissionGroundwork` at `:1271-1335` (purse check, cap message, invalid target refusal, per-cycle reset). View wiring in `src/game/jungenBoardUi.ts:322-324`; count text and button per target in `src/components/JungenMissionBoardPanel.tsx:157-176`; prop plumbed through PolityView → JungenOperationsPanel and `src/App.tsx:4181`.
- Save gate: `normalizeJungenMissionBoard` returned only cycle, offers, resolutions, perks and patronFavours and silently dropped the new `groundwork` record on every autosave. `src/game/saveSystem.ts:1593-1610` now sanitises counts to 1..2 and returns `groundwork`; a unit case was appended (`src/game/jungenGroundwork197.test.ts`, 6 → 7 cases).
- New browser proof `tests/e2e/jungen-mission-stage-proof.mjs` (358 lines, focused, civic-domus-dark-verbs). Seed: graduate Junge `heir_197` Octavius Vex, cycle 1, 1000 DA, board drawn. Offer `jungen_mission_1_council_2f9g0`, target Director Vance Sterling: lay groundwork ×2 → chance **62 → 70 → 78**, expectedNet **11.42 → 12.89 → 14.36**, dinarii **1000 → 988 → 976**; the third button is disabled (the cap). Resolve with `talk` on both targets → the stage is caught in phase `hold` (school jungen, method talk, targetName Director Vance Sterling, world true, root opacity 1); then restored; the autosave records the resolution (2/2 broken, missionId, cycle 1, total 2, the same methods map, groundwork 2). Marker `WAVE197_JUNGEN_MISSION_STAGE_PROOF_OK`.
- Documentation: `doctrine/atlantis-jungen.md:46,98-99` add the Torture Dungeon 3D scene, **Groundwork — the player's extra action**, and **The stage follows the deed**; `doctrine/atlantis-maedchen.md:42` notes the 3D Imperium comes forward with the night stage when launched from Polity.
- Screenshots (1440×900): `wave-197-jungen-groundwork-2of2.png` 262,386 B; `wave-197-jungen-mission-stage.png` 331,179 B.

## Limits
- One seeded graduate, one offer, one target path, one method (`talk`); no beast / pet / slave mission target was exercised; the Mädchen theatre path and the torture-dungeon route are wired but not browser-proven in this wave.
- The browser evidence reads the stage overlay attributes at phase `hold`; it does not diff the rendered canvas. Only the first of the two queued stages is sampled; the second is not asserted.
- Groundwork is saved and asserted in the autosave inside the same session; no reload round-trip of groundwork is part of this proof.
- The first two runs failed because the autosave lost groundwork; the normalizer fix above closed that and the proof passed after it.

## Evidence inspected
- `/tmp/wave197-proof3.log` EXIT 0 at 19.8 s (boot 8.2 s): seeded 9.2; lineage 9.5; groundwork zero 9.7 (offer, 2 targets, count 0/2, chance 62, net 11.42); groundwork one 10.4 (1/2, 70, 12.89, notice); groundwork two 11.1 (2/2, 78, 14.36); screenshot 11.8; resolve clicked 12.2; deed dismissed 15.3; stage mid 15.6 (phase hold, school jungen, method talk, target Director Vance Sterling, rootOpacity 1, world true); screenshot 15.6; restored 19.7; resolution state 19.8; marker 19.8.
- `npm test` 315/315; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (files 315, raw 32264/32264, nameChecks 3351, problems 0); fleet-manifest.test 3/3; fleet 109 total / 93 focused after registering the new proof.

## Unverified
- Mädchen execution and humiliation after the theatre switch; the torture-dungeon opening from a landed Jungen torture strike; second/third queued stage order; pets / beasts / slaves on a mission target; groundwork reload round-trip.

## Wave-2 task
**W2-STAGE-197-01 — Browser-prove the dungeon route: from the Polity screen, a landed Jungen torture strike opens the 3D Torture Dungeon with the struck prisoner preselected instead of a street stage.**

## Confidence
High for the mission-stage path, groundwork and the normalizer repair; medium for the dungeon and Mädchen routes (wired, not yet browser-proven).
