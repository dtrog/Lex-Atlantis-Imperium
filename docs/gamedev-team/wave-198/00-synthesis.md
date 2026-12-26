# Wave 198 — Synthesis: the Torture Dungeon opens on the struck target

*Lead-solo proof wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-STAGE-197-01 is closed.** From the Polity screen, the Jungen torture button opens the full-screen 3D Torture Dungeon with the selected target as Prisoner, instead of a street world-stage.

## What landed
- New focused proof `tests/e2e/jungen-torture-dungeon-proof.mjs` (227 lines, group `civic-domus-dark-verbs`, fleet 110 total / 94 focused). Seed: graduate Junge `heir_198` Octavius Vex, speculator, cycle 1, 1000 DA; the target select offers 46 options and defaults to Aurelia-VII (`agent_aurelia`); the torture button is enabled.
- Click `jungen-strike-torture-heir_198` → h2 `Torture Dungeon — 3D`; Prisoner select value `0` and selected option `Aurelia-VII`; Technique `Cold Interrogation`; caption `Aurelia-VII · Cold Interrogation — …`; `Leave the Dungeon` present; no `[data-testid="world-stage"]` and no `[data-testid="world3d-view"]`.
- Strike state: dinarii 1000 → 910 (90 DA), heat 0 → 10, darkness 10, `success:false` (`Torture: slipped against Aurelia-VII (citizen).`) — the roll missed and the dungeon still opens; the strike is recorded (kind `strike`, method `torture`, targetName Aurelia-VII, cycle 1, `lastStrikeCycle[agent_aurelia]=1`).
- Screenshot: `docs/screenshots/wave-198-jungen-torture-dungeon.png` (1440×900, 191,946 B).
- The proof closes the dungeon with `Leave the Dungeon` and the Jungen strike panel returns. No source change this wave.

## Limits
- One seed, one target (Aurelia-VII), one technique (default Cold Interrogation); the roll resolved as a miss (`success:false`), so the successful-roll branch is not exercised here (the opening path is outcome-independent).
- The dungeon's prisoner list beyond the struck name is not asserted; the prisoner and technique selects are not changed by the proof.
- The screenshot is taken at the start of pressing (`IN PRESSING · Cold Interrogation`).

## Evidence inspected
- `/tmp/wave198-proof1.log` EXIT 0 at 12.3 s (boot 9.4 s): seeded 10.3; picked target 10.6 (46 options, name Aurelia-VII, torture button enabled); torture clicked 10.6; dungeon 11.5 (heading Torture Dungeon — 3D, prisonerIndex 0, prisonerName Aurelia-VII, technique Cold Interrogation, captionOk true, status ENTERING… · Cold Interrogation); strike state 11.5; screenshot 12.3; dungeon closed 12.3; marker `WAVE198_JUNGEN_TORTURE_DUNGEON_PROOF_OK`.
- `npm test` 315/315; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (315 files / 32264 raw); fleet-manifest.test 3/3; fleet 110 total / 94 focused.
- Code: `src/App.tsx:4066` (`onJungeStrike` torture branch → `setTortureDungeon3D({ prisonerName: outcome.targetName })`), `src/App.tsx:5535-5548` prisonerNames; `src/components/TortureDungeon3D.tsx` heading/selects.

## Unverified
- Torture rite path (`onPerformJungenRite` at `src/App.tsx:4118`); success branch; non-citizen victim; dungeon technique changes; Mädchen stage; all-citizens population.

## Wave-2 task
**W2-STAGE-198-01 — Browser-prove the Mädchen route from Polity: an assassinate or humiliate strike brings the 3D Imperium forward and plays the madchen world-stage with the right target, instead of staying on the Polity screen.**

## Confidence
High for the dungeon route (browser-proven); medium for the remaining Mädchen and victim-kind branches.
