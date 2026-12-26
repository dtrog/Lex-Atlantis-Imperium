# Wave 129 — Synthesis: the darker he learns

*Lead-solo implementation wave, 2026-12-25. No seats were dispatched: the lead owns every file changed in this wave. It closes W2-PROPAGANDIST-128-01 — the Zersetzung picker still printed the flat table row, and the interrogation intelligence yield ignored the second half of `doctrine/atlantis-jungen.md:31`: one and a half parts in a thousand per darkness point above ten.*

## Verdict

**PASS — the darkness scale now reaches the chooser and the interrogation cell.** The Zersetzung technique line prints the scaled erosion and the scaled city-belief move for this Junge's darkness (with the factor named above the floor), and a sealed interrogation now books the scaled intelligence yield, keeps its base and factor in the proof, and says the number in the receipt. At darkness 10 or lower both lines are unchanged from the authored table.

## What landed

### The picker line — `src/components/SchoolStrikePanel.tsx`

- New exported pure `zersetzungBeliefMoveLabel(t, darkness)` (:67): runs `scaleJungenBeliefMove(t.belief, jungenBeliefErosionScale(darkness))` and prints the axes in trust / fear / resentment order with the resolver's sign (`trust −2, resentment +2`), or `unchanged`.
- New exported pure `zersetzungTechniqueLine(t, darkness)` (:83): `45 DA · 74% · psyche −8 · humiliation +6 · erosion 8 · belief trust −1` at darkness 0; at 65 the same row reads `erosion 9 (×1.165) · belief trust −2`; at 100 `erosion 10 (×1.270) · belief trust −2`. The factor note appears only above the floor.
- The choice paragraph at :348 now calls `zersetzungTechniqueLine(technique, heirJungenDarkness(heir))`; imports `heirJungenDarkness` and the two Wave 128 scale helpers from `../game/zersetzungResolver`. `zersetzungTechniqueOptionLabel` (the option text) is untouched.

### The interrogation yield — `src/game/jungenEngine.ts`

- Constants `JUNGEN_INTERROGATION_YIELD_FLOOR = 10` (:82) and `JUNGEN_INTERROGATION_YIELD_STEP = 0.0015` (:84), quoted from the doctrine.
- New exported pure `jungenInterrogationYieldScale(darkness)` (:93): `1 + max(0, darkness − 10) × 0.0015`, clamped 0..100, non-finite → 1; 65 → 1.0825, 100 → 1.135.
- New exported pure `jungenInterrogationYield(baseYield, darkness)` (:103): 0 stays 0, otherwise `Math.max(1, Math.round(base × scale))`; 40 at 30 → 41, at 65 → 43, at 100 → 45; 100 at 100 → 114.
- `checkRiteProof` interrogation branch (:640) reads darkness BEFORE the rite's own +15, like the belief scale's `beforeDark`; the sealed record carries `infoYield: scaledYield`, `baseInfoYield`, `yieldScale`; `RiteProofOk` gains optional `yieldNote` (:529).
- `performJungenRite`'s message now appends the note (:792): `The interrogation yields 41 intelligence (base 40, darkness ×1.030).`; at darkness 10 it is the plain `The interrogation yields 40 intelligence.`
- `src/game/types.ts:569–570` adds optional `baseInfoYield` / `yieldScale`; `src/game/saveSystem.ts:1626–1636` round-trips both and leaves a legacy record (fields absent) valid.

### Pins re-derived, not loosened

- `src/game/jungenUi.test.ts`: the picker case loops the Elite-at-100 and the fresh-at-0 Junge; the expected string now names darkness, the scaled erosion + factor and the belief move (`45 DA · 74% · psyche −8 · humiliation +6 · erosion 10 (×1.270) · belief trust −2` for JUNGE; `… erosion 8 · belief trust −1` for FRESH) and still equals the helper's own line.
- `tests/e2e/jungen-shadow-proof.mjs:400`: the initial-state line for the seeded Elite at darkness 0 now ends `· belief trust −1`.

### New suite — `src/game/jungenDarkness129.test.ts` (10 cases)

Boundary table for the yield scale (floor 10, step 0.0015, 65 → 1.0825, 100 → 1.135, 250 clamps, negative / NaN / Infinity → 1); rounding of the yield (40 → 41 / 43 / 45; 10 → 10 / 11; 100 → 114; 0 / negative / NaN stay 0); walking zersetzung + torture before the interrogation at darkness 30 → yield 41, `baseInfoYield` 40, `yieldScale` 1.03, receipt text, then darkness 45; at 65 → 43, ×1.083, then darkness 80; at 10 → plain sentence, scale 1; save round-trip through `normalizeCampaign` keeps the three fields and a legacy record survives; the picker line at 0 / 10 / 65 / 100 and dead bird at 80; belief label multi-axis at 0 and 80; a source-level check that the panel passes `heirJungenDarkness(heir)` to the line.

## Limits

- No browser run this wave: the line is asserted by SSR markup in `jungenUi.test.ts` (helper equals markup) and the harness pin was updated on disk, but the AppDriver proof was not re-run (CDP 1006 wall, W2-HARNESS-123-01).
- The interrogation receipt is on the perform message and the sealed record; the rite panel opens no preview of the expected scaled yield on the prisoner option (next wave).
- `zersetzungTechniqueOptionLabel` (the select option) stays the flat name/cost/chance label by design; only the choice line names the scaled numbers.
- City belief is still rounded up (Wave 128); the picker prints the same scale the resolver applies, so the two cannot drift.

## Evidence inspected

- Focused: `tsx --test` `jungenDarkness129.test.ts` 10, `jungenUi.test.ts` 13, `jungenBelief128.test.ts` 9, `jungenEngine.test.ts` 11, `jungenProof118.test.ts` 7 → 5 files, 50 cases pass.
- `npx tsc --noEmit` → exit 0. `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → ✓ built in 12.80 s.
- `/tmp/refresh-parity.mjs` → `NEW FILE: src/game/jungenDarkness129.test.ts cases 10 raw 72 lexical 72`; `COUNT: src/game/jungenUi.test.ts 168 -> 169`; `WROTE 301 files; cases 3236 raw 31492 lexical 31492`; `node scripts/test-parity.mjs` → files=301 raw=31492/31492 lexical=31492/31492 nameChecks=3236 caseRows=3236 boundRows=3236 runnableRows=3236 runners=301 missingFiles=0 extraFiles=0 problems=0 → PARITY OK.
- `npm test` → **301 files, 298 pass, 3 fail** — `docs.test.ts` (16 cases), `artwork.test.ts` (3), `artworkCatalog.test.ts` (7) are red from the user's concurrent manual/image edits that landed during this wave: `doctrine/atlantis-jungen.md` now embeds `lore_atlantis_jungen_concilium.png`, `lore_atlantis_jungen_darkness_meter.png`, and new `asylum_march.jpg` / `psychiatrist.jpg`; the two old `.jpg` files were deleted, `two_schools.jpg` was replaced, and `src/game/data.ts`, `artworkCatalog.ts`, `docs/dev/artwork-gallery.md` and the thumbnails still name the `.jpg` files. None is a Wave 129 file; not fixed from here. The user's files were still being written at 16:13 (two_schools.jpg), so re-run when the edit settles.
- Gate full: `node scripts/gamedev-wave.mjs --wave 129 --implementation --require-synthesis --json` → exit 1 — report + synthesis + parity ok, unit 298/301 (the three user-edit files above). Structural gate `--no-unit --no-parity` → exit 0, 0 issues, 0 warnings.

## Unverified

- No browser click, no ear, no screen: the SSR markup check and the helper equality are the proof of the picker line. The AppDriver harness assertion that reads it was changed on disk but never executed this wave.
- The yield scale is read from darkness before the rite; this reading of the doctrine line is an interpretation pinned by the darkness-65 case (scale must be 1.0825, not 1.06 from the post-rite 80).

## Wave-2 task

**W2-INTERROGATION-129-01 — Print the scaled interrogation yield where the prisoner is chosen, and show the booked yield, its base and its darkness factor on the Junge dossier.**

## Confidence

**High** on the arithmetic, the receipt and the save round-trip (10 new cases, boundary and walk-through alike, plus the re-derived pins). **High** that darkness ≤ 10 is unchanged. **Medium** on the player seeing the scaled picker line in a rendered page: SSR and source-level only this wave (CDP wall).
