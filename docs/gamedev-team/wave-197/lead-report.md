# Wave 197 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only. This wave answers the user feature request (m11887, m11922).*

## Verdict
**PASS — the feature request landed: Jungen mission resolution now plays on the 3D Imperium stage, torture routes to the Torture Dungeon, and the player can lay 12 DA groundwork for +8% per step (2 per target per cycle).**

## What landed
- Fixed `openWorldStage` (`src/App.tsx:1277-1289`) to call `setTheater('world3d')` — previously stages requested from the Polity screen were stored but never mounted. Added `openWorldStageSequence` + `handleWorldStageHandled` (`src/App.tsx:1293-1310`, `:4679`) and wired `onResolveJungenMission` (`:4212`) to stage every outcome; extended the StageMethod union (`src/game/worldStageDirector.ts:150`).
- Torture: `src/App.tsx:4066` and `:4118` call `setTortureDungeon3D({ prisonerName })`; the dungeon shows the struck prisoner.
- Groundwork: `src/game/jungenMissionBoard.ts:107-109,856-859,942-948,1271-1335`; view `jungenBoardUi.ts:322-324`; panel button/count `JungenMissionBoardPanel.tsx:157-176`; prop plumbing through PolityView/JungenOperationsPanel and `App.tsx:4181`.
- Save: `normalizeJungenMissionBoard` now keeps sanitised `groundwork` (`src/game/saveSystem.ts:1593-1610`); new 7th case in `src/game/jungenGroundwork197.test.ts`.
- New proof `tests/e2e/jungen-mission-stage-proof.mjs` (358 lines); screenshots `wave-197-jungen-groundwork-2of2.png` (262,386 B) and `wave-197-jungen-mission-stage.png` (331,179 B); doctrine updated in `doctrine/atlantis-jungen.md` and `doctrine/atlantis-maedchen.md`.

## Evidence inspected
- `/tmp/wave197-proof3.log` EXIT 0 19.8 s (boot 8.2 s): groundwork 0/2 chance 62 → 70 → 78, expectedNet 11.42 → 14.36, dinarii 1000 → 976; stage hold caught at 15.6 with school jungen, method talk, target Director Vance Sterling, world true, opacity 1; restored 19.7; resolution 19.8; WAVE197_JUNGEN_MISSION_STAGE_PROOF_OK.
- `npm test` 315/315; `npm run lint` 0; parity OK (315 files / 32264); fleet-manifest.test 3/3; fleet 109 total / 93 focused.

## Unverified
- Mädchen staging after the theatre switch; torture-dungeon browser proof; the second queued stage; mission targets beyond citizens; groundwork after reload.

## Wave-2 task
**W2-STAGE-197-01 — Browser-prove the dungeon route: from the Polity screen, a landed Jungen torture strike opens the 3D Torture Dungeon with the struck prisoner preselected instead of a street stage.**

## Confidence
High for the stage hand-off, groundwork and the normalizer fix; medium for the dungeon and Mädchen routes.
