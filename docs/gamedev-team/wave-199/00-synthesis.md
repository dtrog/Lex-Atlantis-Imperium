# Wave 199 — Synthesis: the Mädchen strike from the Polity screen arrives in the 3D Imperium

*Lead-solo proof wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-STAGE-198-01 is closed.** From the Polity screen, the Elite Mädchen's HUMILIATE strike on her rival heir switched the app to the 3D Imperium and opened the world-stage with school `madchen`, method `humiliate` and the chosen target Brutus Corvus — the `openWorldStage` route that now calls `setTheater('world3d')` (App.tsx:1289).

## What landed
- New focused proof `tests/e2e/madchen-stage-proof.mjs` (275 lines, group `civic-domus-dark-verbs`, fleet 111 total / 95 focused). Seed: Elite Mädchen `heir_199` Lyra Corvus (`firstBloodCycle` 1, bloodlust 95, heat 0, notoriety 0) and her rival heir `heir_199_brutus` Brutus Corvus, speculator, cycle 1, 1000 DA.
- Before the click the app is on the Polity screen (`world3d-view` absent); the palette heading is `The Strike Palette · Atlantis Mädchen`, both `madchen-strike-assassinate-heir_199` and `madchen-strike-humiliate-heir_199` exist; the target select offers 52 options and can be set to `heir_199_brutus` (`Brutus Corvus · Family`).
- Click `madchen-strike-humiliate-heir_199` → a deed cinematic is dismissed (`skipped`, 13.4 s) → the world-stage is caught at phase `impact`, `data-stage-school='madchen'`, `data-stage-method='humiliate'`, `data-stage-target='heir_199_brutus'`, `data-stage-target-name='Brutus Corvus'`, palette `Crimson Strike`; the 3D Imperium view is live and the banner is 1147×41 at opacity 1, text `Mädchen humiliate · Brutus Corvus Skip`.
- Outcome (the rolled strike landed, `success:true`): bloodlust 95 → 85, heat 0 → 4, notoriety 0 → 6, dinarii 1000 → 975 (25 DA); `markusBriefing` = `Lyra Corvus humiliated Brutus Corvus — her own blood. Bloodlust 85/100, heat 4, notoriety 6. Belief: trust −1, fear +1, resentment +2.`
- Screenshot `docs/screenshots/wave-199-madchen-stage.png` (1440×900, 464,842 B): the 3D Imperium theatre with the MÄDCHEN · HUMILIATE · BRUTUS CORVUS banner and the strike toast. No source change this wave.

## Limits
- One seed, one target (a rival heir), one method (humiliate). The second blade (assassinate: Berserk, bloodlust 95, 120 DA) is not exercised in the browser; nor is the miss branch (the roll landed), the non-heir target kinds (citizens, pets, beasts, psychiatrist), or the 3D scene geometry beyond the mounted world + banner.
- The stage is proved to mount after a Polity-screen click; re-entering from other screens or a reload mid-stage is not covered.
- The wider user request (all citizens in 3D, the Imperator cull, the palace dungeon roster) is unchanged and still staged for approval.

## Evidence inspected
- `/tmp/wave199-proof1.log` EXIT 0 at 16.3 s (boot 9.4 s): seeded 10.3 (heirs [Lyra Corvus, Brutus Corvus], madchen enrolled/graduated, bloodlust 95, heat 0); lineage 10.7; panel 10.7 (`world3d:false`, heading `The Strike Palette · Atlantis Mädchen`, hasAssassinate true, hasHumiliate true); target chosen 10.7 (52 options, `Brutus Corvus · Family`); deed dismissed skipped 13.4; stage mid 14.8 (`phase:'impact'`, school madchen, method humiliate, target heir_199_brutus, targetName Brutus Corvus, palette Crimson Strike, rootW 1147, rootH 41, rootOpacity 1, world true, text `Mädchenhumiliate · Brutus CorvusSkip`); screenshot 14.8; stage restored 16.2; outcome 16.3 (success true, bloodlust 85, heat 4, notoriety 6, dinarii 975, briefing as above); marker `WAVE199_MADCHEN_STAGE_PROOF_OK`.
- `npm test` 315/315; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (315 files / 32264 raw); fleet-manifest.test 3/3; fleet 111 total / 95 focused (README 111 / 95 / group 65).
- Code: `src/components/SchoolStrikePanel.tsx:131-136` SCHOOL_METHODS; `:263` target select `madchen-strike-target-<heir>`; `:285` button `madchen-strike-<method>-<heir>`; `src/components/PolityView.tsx:5261` `<SchoolStrikePanel school="madchen" …>`; `src/game/madchenExecutions.ts:371` `madchenStrike`; `src/game/madchenOperations.ts:537` method table; `src/App.tsx:1289` `setTheater('world3d')` inside `openWorldStage`; `src/App.tsx:~3994` `onMadchenStrike` → `openWorldStage`.

## Unverified
- Assassinate blade route from Polity; non-heir victims; the miss branch; Mädchen operations (spectacle execution); a second strike after the heat/bloodlust bookkeeping; the all-citizens / Imperator-cull request.

## Wave-2 task
**W2-STAGE-199-01 — Browser-prove the Mädchen's other blade: an Elite Mädchen at 95 bloodlust uses ASSASSINATE on her rival heir from the Polity screen; the 3D Imperium world-stage opens with school madchen, method assassinate and the chosen target, and a landed roll removes the target from House & Heirs.**

## Confidence
High for the Mädchen humiliate route (browser-proven); medium for the remaining blade, victim kinds and cull requests.
