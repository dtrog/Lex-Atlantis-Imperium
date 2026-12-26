# Wave 131 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the scaled interrogation yield reaches the prisoner line and the sealed dossier.** Wave 129 minted the scale (`1 + max(0, darkness − 10) × 0.0015`); this wave prints it where the player chooses the prisoner and where the sealed record is read.

## What landed

- `src/game/jungenEngine.ts:115` new `jungenInterrogationYieldLabel(baseYield, darkness)` → `41 intelligence (base 40, darkness ×1.030)` at 30; plain at ≤ 10. `:128` new `jungenInterrogationBookedLabel(record)` reads only the sealed record (legacy → booked number alone).
- `src/components/JungenOperationsPanel.tsx:244` darkness read; `:308` the prisoner `<option>` ends `yields 41 intelligence (base 40, darkness ×1.030)`; `:315–319` new `jungen-interrogation-yield-<heir.id>` paragraph; `:481` reads the sealed record; `:623–629` new `jungen-interrogation-booked-<heir.id>` paragraph → `Interrogation booked: 41 intelligence (base 40, darkness ×1.030)`.
- Pin re-derived `src/game/jungenUi.test.ts:582–588` (was `yields 40`); new factor sentence asserted.
- **New `src/game/jungenInterrogation131.test.ts` — 8 cases**: labels, booked label ignores current darkness, SSR option, sealed 41 at 30 / unchanged at 70, darkness 10 plain, legacy record, save round-trip, source wiring.

## Evidence inspected

- `npx tsc --noEmit` → 0; 19 Jungen suites pass; parity → `PARITY OK` (302 files, 3244 cases, 31546 raw=lexical); `npm test` → 302 files / 302 pass / 0 fail (52.7 s); fleet-manifest 3 pass; gate exit 0.

## Unverified

- No browser run: option + paragraph proven by SSR markup and helper equality (CDP 1006 wall, W2-HARNESS-123-01). The sealed chip text is unchanged; the yield is the paragraph beneath the chips.

## Wave-2 task

**W2-INTERROGATION-131-01 — Put the booked intelligence yield on the sealed interrogation chip itself and prove the picker option, yield line and dossier in a rendered browser page.**

## Confidence

**High** on the arithmetic and the save facts. **Medium** on the rendered placement (SSR only).
