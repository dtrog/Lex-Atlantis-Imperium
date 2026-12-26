# Wave 128 — Synthesis: the darker he speaks

*Lead-solo implementation wave, 2026-12-25. No seats were dispatched: the lead owns every file changed in this wave. It closes the belief half of the Wave 115 review item W2-PROPAGANDIST-115-01 — a probe then measured trust −1 / resentment +1 for a landed Zersetzung at darkness 0 and at darkness 80 alike. `doctrine/atlantis-jungen.md:31` says the darker the Junge, the sharper his techniques: every point above ten adds three parts in a thousand to his belief-erosion.*

## Verdict

**PASS — a Junge's belief move now scales with his darkness.** `jungenBeliefErosionScale` reads the doctrine line exactly (1 + max(0, darkness − 10) × 0.003, capped at 1.27 at 100): the same scale lands on the technique's belief erosion, the city-belief move and the rite proof. At darkness ≤ 10 the authored numbers are untouched; at 80 simple sabotage reads `belief: trust -2; erosion 10` instead of trust −1.

## What landed

### The scale — `src/game/zersetzungResolver.ts`

- Constants `ZERSETZUNG_DARKNESS_BELIEF_STEP = 0.003` (:85) and `ZERSETZUNG_DARKNESS_BELIEF_FLOOR = 10` (:87), quoted from the doctrine.
- New exported pure `jungenBeliefErosionScale(darkness)` (:183–186): clamps 0..100, non-finite → 1; 10 → 1, 65 → 1.165, 100 → 1.27.
- New exported pure `scaleJungenBeliefMove(belief, scale)` (:195–207): keeps each axis's sign, rounds the scaled magnitude up to the next whole point (`Math.ceil(|v| × s − 1e-9)`, minimum 1), leaves a zero axis absent and returns the authored value exactly at scale 1.
- New exported pure `zersetzungBeliefNote(before, after, beliefErosion)` (:214–228): the landed receipt sentence, e.g. `belief: trust -2, resentment +2; erosion 29`, or `belief: unchanged; erosion 0`.
- Landed block (:583–586): `beliefScale = jungenBeliefErosionScale(beforeDark)` (the pre-strike darkness); `beliefErosion = Math.round(effect.beliefErosion × beliefScale × (gang ? 1.25 : 1))`; the rite proof records that scaled erosion; city belief is `addPropagandaBelief(..., scaleJungenBeliefMove(effect.belief, beliefScale))` (:676).
- `ZersetzungRoundOutcome` gains `beliefScale` (:425) and optional `beliefNote` (:427); a landed message ends `Darkness N/100, heat N/100. ${beliefNote}.` (:757). A slip's message carries no belief sentence and its scale stays 1.

### Pins re-derived, not loosened

- `src/game/jungenZersetzung119.test.ts`: its Elite sits at 65 darkness → scale 1.165; simple sabotage erosion 8 → 9 and trust −2 (was −1); dead bird fear +3, resentment +2, erosion 16; gang erosion 12 (8 × 1.165 × 1.25). Imports `jungenBeliefErosionScale`.
- `src/game/jungeFairGame.test.ts:398`: trust −2, message carries `trust falls 2 — 1 scaled by the 1.165 of 65 darkness`.
- `src/game/jungenZersetzung120.test.ts:446`: at darkness 100 with the gang, beliefErosion 13 (8 × 1.27 × 1.25).
- `src/game/zersetzungResolver.test.ts` untouched: its legacy graduates sit at darkness 0 → scale 1.

### New suite — `src/game/jungenBelief128.test.ts` (9 cases)

Doctrine arithmetic at every boundary (0 and 10 → 1, 11 → 1.003, 65 → 1.165, 100 → 1.27, negative and non-finite dark); `scaleJungenBeliefMove` including a non-finite scale; the note shapes; landed simple sabotage at darkness 0 and 10 exactly as authored; at 80 → scale 1.21, erosion 10, trust −2, receipt note and message, auto-sealed proof beliefErosion 10; character assassination at 80 → erosion 29, trust −3, resentment +3; a slip leaves the belief JSON and scale alone and its message never says 'belief'; the gang multiplies after the scale (12, not 10); the four-rite Elite at 65 → 9.

## Limits

- The other half of the doctrine line is not done: the interrogation intelligence yield is still unscaled (1.5 parts per thousand per point above 10).
- `SchoolStrikePanel.tsx:56–58` still prints the authored, unscaled `erosion N` label in the technique picker. The outcome and the message carry the scaled number; the chooser does not.
- City belief is rounded up, so at darkness 11 a −1 trust move becomes −2: the first point above the floor is already visible. Deliberate (a fractional point of belief is still a point of belief) and pinned in the suite.
- `beliefScale` / `beliefNote` exist only on the Zersetzung round outcome; the proof-only named-target rite (`JungenOperationsPanel.tsx:239`) still records beliefErosion 0 as before.
- No UI change and no browser run this wave: the CDP 1006 wall (W2-HARNESS-123-01) is still open.

## Evidence inspected

- `./node_modules/.bin/tsx --test src/game/jungenBelief128.test.ts src/game/jungenZersetzung119.test.ts src/game/jungeFairGame.test.ts src/game/jungenZersetzung120.test.ts src/game/zersetzungResolver.test.ts` → 5 files, 60 cases pass (9 + 12 + 14 + 8 + 17).
- `npx tsc --noEmit` → exit 0. `npm test` → **300 files / 300 pass / 0 fail**. `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → exit 0.
- `/tmp/refresh-parity.mjs` → `NEW FILE: src/game/jungenBelief128.test.ts cases 9 raw 80 lexical 80`; `COUNT jungenZersetzung119.test.ts 229→233`; `WROTE 300 files; cases 3226 raw 31419 lexical 31419`; `node scripts/test-parity.mjs` → files=300 raw=31419/31419 lexical=31419/31419 nameChecks=3226 caseRows=3226 boundRows=3226 runnableRows=3226 runners=300 missingFiles=0 extraFiles=0 problems=0 → **PARITY OK**.
- Gate: `node scripts/gamedev-wave.mjs --wave 128 --implementation --require-synthesis --json` → **exit 1**: parity OK (300 files), unit 299/300 — `docs.test.ts` red because the user's concurrent manual/image edits landed mid-gate (`doctrine/atlantis-jungen.md` now points at the new `.png` artwork, the old `lore_atlantis_jungen_concilium.jpg` is gone, a `-compressed.png` is new). `artwork.test.ts` and `artworkCatalog.test.ts` fail on the same concurrent edits (ASSET_PATHS still names the `.jpg`, 113-plate count). None of these files is Wave 128's; NOT fixed from here. Re-run the gate when the user's edit settles. Recorded in `lead-report.md`.

## Unverified

- No rendered page was clicked and no browser run was made: the receipt sentence exists on the round outcome and message, not in an E2E assertion (CDP 1006 wall).
- The doctrine line's own reading of 'darkness' as the pre-strike value is an interpretation; pinned by `jungenBeliefErosionScale(beforeDark)` at `:583` and the darkness-80 cases.

## Wave-2 task

**W2-PROPAGANDIST-128-01 — Show the darkness scale where the player chooses: the Zersetzung technique picker prints the scaled erosion and belief move for this Junge's darkness, and scale the interrogation intelligence yield on the same 1.5/1000-above-10 doctrine line.**

## Confidence

**High** on the scale arithmetic and its wiring (boundary, landed, slip, gang and seat-order cases in the new suite and the re-derived pins). **High** that the authored numbers at darkness ≤ 10 are unchanged (the full 60-case focused run and the 300-file suite). **Medium** on the player seeing the number before the strike: the picker still prints the unscaled label.
