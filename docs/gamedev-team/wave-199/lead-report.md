# Wave 199 — Lead-solo proof report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-STAGE-198-01 is closed: an Elite Mädchen's humiliate strike from the Polity screen brings the 3D Imperium forward and plays the madchen world-stage on the chosen heir.**

## What landed
- `tests/e2e/madchen-stage-proof.mjs` (275 lines): seed Elite Mädchen `heir_199` Lyra Corvus (bloodlust 95, heat 0) + rival heir `heir_199_brutus` Brutus Corvus (speculator, cycle 1, 1000 DA) → Polity → lineage → family → `madchen-strike-panel` → choose `heir_199_brutus` in `madchen-strike-target-heir_199` → click `madchen-strike-humiliate-heir_199`.
- Before the click: no `world3d-view`, heading `The Strike Palette · Atlantis Mädchen`, both Mädchen blades present, 52 target options, selected `Brutus Corvus · Family`.
- Stage caught at `impact`: data-stage-school `madchen`, data-stage-method `humiliate`, data-stage-target `heir_199_brutus`, data-stage-target-name `Brutus Corvus`, palette `Crimson Strike`, the world view true, banner 1147×41 at opacity 1, text `Mädchen humiliate · Brutus Corvus Skip`; then restored.
- Autosave outcome (landed): bloodlust 85, heat 4, notoriety 6, dinarii 975, briefing `Lyra Corvus humiliated Brutus Corvus — her own blood. Bloodlust 85/100, heat 4, notoriety 6. Belief: trust −1, fear +1, resentment +2.`
- `docs/screenshots/wave-199-madchen-stage.png` (1440×900, 464,842 B); the deed cinematic is skipped on the way.

## Evidence inspected
- `/tmp/wave199-proof1.log` EXIT 0 at 16.3 s (boot 9.4): seeded 10.3 → lineage/panel 10.7 → target chosen 10.7 → deed dismissed skipped 13.4 → stage mid 14.8 → screenshot 14.8 → restored 16.2 → outcome 16.3 → `WAVE199_MADCHEN_STAGE_PROOF_OK`.
- npm test 315/315; npm run lint 0; parity OK (315 files / 32264); fleet-manifest.test 3/3; fleet 111 total / 95 focused (proof registered, README 111 / 95 / group 65).
- No production source changed. Code read: `src/components/SchoolStrikePanel.tsx:131-136`, `:263`, `:285`; `src/components/PolityView.tsx:5261`; `src/game/madchenExecutions.ts:371`; `src/game/madchenOperations.ts:537`; `src/App.tsx:1289`.

## Unverified
- Assassinate blade; non-heir victims; the miss branch; Mädchen operations; wider all-citizens and Imperator-cull work.

## Wave-2 task
**W2-STAGE-199-01 — Browser-prove the Mädchen's other blade: an Elite Mädchen at 95 bloodlust uses ASSASSINATE on her rival heir from the Polity screen; the 3D Imperium world-stage opens with school madchen, method assassinate and the chosen target, and a landed roll removes the target from House & Heirs.**

## Confidence
High for the humiliate route; medium for the remaining Mädchen and victim-kind branches.
