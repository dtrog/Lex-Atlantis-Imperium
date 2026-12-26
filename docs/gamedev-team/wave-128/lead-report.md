# Wave 128 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — a Junge's belief move now scales with his darkness.** `doctrine/atlantis-jungen.md:31` says every point above ten adds three parts in a thousand to his belief-erosion in Zersetzung dialogue. `jungenBeliefErosionScale` (1 + max(0, darkness − 10) × 0.003, cap 1.27 at 100) now scales the technique's belief erosion, the city-belief move and the recorded rite proof. At darkness ≤ 10 nothing moves from what was authored.

## What landed

- `src/game/zersetzungResolver.ts:85,87` — `ZERSETZUNG_DARKNESS_BELIEF_STEP = 0.003`, `ZERSETZUNG_DARKNESS_BELIEF_FLOOR = 10`, both quoted from the doctrine.
- `:183–186` new `jungenBeliefErosionScale(darkness)`; `:195–207` new `scaleJungenBeliefMove(belief, scale)` (sign kept, scaled magnitude rounded up, absent axes stay absent, authored exactly at scale 1); `:214–228` new `zersetzungBeliefNote(before, after, beliefErosion)` → `belief: trust -2, resentment +2; erosion 29`.
- `:583–586` landed block: `beliefScale = jungenBeliefErosionScale(beforeDark)`; `beliefErosion = Math.round(effect.beliefErosion × beliefScale × (gang ? 1.25 : 1))`; the auto-sealed proof stores that erosion. `:676` city belief through `scaleJungenBeliefMove`. `:425`, `:427` outcome gains `beliefScale` / `beliefNote`; `:757` landed message ends with the note. A slip is untouched.
- Pins re-derived: `jungenZersetzung119.test.ts` (Elite at 65 → 1.165: erosion 9, trust −2, dead bird 16, gang 12), `jungeFairGame.test.ts:398` (message `trust falls 2 — 1 scaled by the 1.165 of 65 darkness`), `jungenZersetzung120.test.ts:446` (darkness 100 + gang → erosion 13). `zersetzungResolver.test.ts` unchanged (darkness 0).
- **New `src/game/jungenBelief128.test.ts` — 9 cases**: boundary table; move scaling; note shapes; darkness 0 and 10 exactly authored; darkness 80 simple sabotage (1.21 / erosion 10 / trust −2 / message / proof 10); character assassination at 80 (erosion 29, trust −3, resentment +3); a slip leaves belief and scale 1; gang multiplies after the scale; four-rite Elite at 65 → 9.

## Evidence inspected

- `tsx --test` the 5 focused suites → 5 files, 60 cases pass (9 + 12 + 14 + 8 + 17).
- `npx tsc --noEmit` → exit 0. `npm test` → 300 files / 300 pass / 0 fail. `node scripts/test-parity.mjs` → PARITY OK, 300 files, 3226 cases, raw=lexical 31419. `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → exit 0.
- Gate: `node scripts/gamedev-wave.mjs --wave 128 --implementation --require-synthesis --json` → **exit 1**: one report, synthesis present, parity OK, unit 299/300 — `docs.test.ts` red from the user's concurrent manual/image edits (new concilium `.png`, `-compressed.png`, doctrine rewording). `artwork.test.ts` + `artworkCatalog.test.ts` fail on the same edits. Not Wave 128 files; not fixed from here. Re-run the gate when the user's edit settles.

## Unverified

- No browser run: the receipt sentence lives on the outcome and message, not in an E2E assertion (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-PROPAGANDIST-128-01 — Show the darkness scale where the player chooses: the Zersetzung technique picker prints the scaled erosion and belief move for this Junge's darkness, and scale the interrogation intelligence yield on the same 1.5/1000-above-10 doctrine line.**

## Confidence

**High** on the scale arithmetic and its wiring (boundary, landed, slip, gang and seat-order cases). **High** that darkness ≤ 10 is unchanged. **Medium** on the player seeing the number before the strike: the picker still prints the unscaled label.
