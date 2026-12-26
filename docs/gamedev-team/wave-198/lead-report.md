# Wave 198 — Lead-solo proof report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-STAGE-197-01 is closed: a Jungen torture strike from the Polity screen opens the 3D Torture Dungeon on the struck target.**

## What landed
- `tests/e2e/jungen-torture-dungeon-proof.mjs` (227 lines): seed graduate Junge `heir_198` Octavius Vex (speculator, cycle 1, 1000 DA) → Polity → lineage → family → Jungen strike panel → click `jungen-strike-torture-heir_198`.
- Asserts h2 `Torture Dungeon — 3D`, Prisoner select value `0` with option `Aurelia-VII`, Technique `Cold Interrogation`, caption starting `Aurelia-VII · `, `Leave the Dungeon` present, and **no** `world-stage` / `world3d-view`.
- Autosave: dinarii 910, heat 10, darkness 10, `success:false`, last op kind `strike` / method `torture` / targetName Aurelia-VII / cycle 1, `lastStrikeCycle[agent_aurelia]=1`.
- `docs/screenshots/wave-198-jungen-torture-dungeon.png` 191,946 B; `Leave the Dungeon` closes it and the strike panel returns.

## Evidence inspected
- `/tmp/wave198-proof1.log` EXIT 0 12.3 s (boot 9.4): booted → seeded 10.3 → picked target 10.6 → torture clicked → dungeon 11.5 → strike state 11.5 → screenshot 12.3 → dungeon closed → `WAVE198_JUNGEN_TORTURE_DUNGEON_PROOF_OK`.
- npm test 315/315; npm run lint 0; parity OK (315 files / 32264); fleet-manifest.test 3/3; fleet 110 total / 94 focused (proof registered, README 110 / 94 / group 64).
- No production source changed. Code read: `src/App.tsx:4066`, `:5535-5548`; `src/components/TortureDungeon3D.tsx`.

## Unverified
- Successful-roll branch (the seed's roll missed), torture rite path, non-citizen victims, Mädchen stage.

## Wave-2 task
**W2-STAGE-198-01 — Browser-prove the Mädchen route from Polity: an assassinate or humiliate strike brings the 3D Imperium forward and plays the madchen world-stage with the right target, instead of staying on the Polity screen.**

## Confidence
High for the dungeon route; medium for the remaining Mädchen and victim-kind branches.
