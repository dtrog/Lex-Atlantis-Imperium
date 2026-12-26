# Wave 131 — Synthesis: the yield on the prisoner's line

Lead-solo implementation wave, 2026-12-25. No seats were dispatched (the owner's Wave 115 review is the source: W2-INTERROGATION-129-01, opened by Wave 129). This wave closes that task: the scaled interrogation yield now shows where the player chooses the prisoner and on the sealed dossier.

## Verdict

**PASS** — the darkness-scaled interrogation yield that Wave 129 booked in the engine is printed where the choice is made and where the sealed record is read. No formula changed: every label calls the same `jungenInterrogationYield` / `jungenInterrogationYieldScale` pair the rite itself uses. New `jungenInterrogation131.test.ts` (8 cases) plus a re-derived `jungenUi.test.ts` pin; 302/302 test files, parity 302 files / 3244 cases, tsc 0, gate exit 0.

## What landed

### The picker line

- `src/game/jungenEngine.ts:115` new `jungenInterrogationYieldLabel(baseYield, darkness)` → `41 intelligence (base 40, darkness ×1.030)` at darkness 30, base 40; plain `40 intelligence` at darkness ≤ 10. It clamps and rounds through `jungenInterrogationYield` / `jungenInterrogationYieldScale` (`:93`, `:103`), so the line cannot drift from the number the rite books.
- `src/components/JungenOperationsPanel.tsx:244` reads `darkness = heirJungenDarkness(heir)`; the prisoner `<option>` at `:308` ends `yields 41 intelligence (base 40, darkness ×1.030)` instead of the bare `40`.
- New paragraph under the prisoner `<select>` (`:312–325`), `data-testid="jungen-interrogation-yield-<heir.id>"`: with a target selected `Interrogation yield: 41 intelligence (base 40, darkness ×1.030).`; before any is chosen `Darkness 30 scales the yield ×1.030 — each point above 10 adds 1.5/1000.`

### The dossier line

- `src/game/jungenEngine.ts:128` new `jungenInterrogationBookedLabel(record)` → reads only the sealed record (`infoYield`, optional `baseInfoYield` / `yieldScale`), never the Junge's current darkness; a legacy record with no audit fields prints `41 intelligence` alone.
- `src/components/JungenOperationsPanel.tsx:481` lifts `heir.jungen?.mindRites?.interrogation`; the new paragraph after the mind-rite chips (`:623–629`), `data-testid="jungen-interrogation-booked-<heir.id>"`, reads `Interrogation booked: 41 intelligence (base 40, darkness ×1.030)`. It is the same seal the rite message reported.

### Tests

- **New `src/game/jungenInterrogation131.test.ts` — 8 cases** (261 lines, consolidated runner): label table at 0 / 10 / 11 / 30 / 65 / 100 / clamp; booked label reads the record and does not follow a later darkness change; the SSR option prints the scaled yield; the sealed record at darkness 30 is 41 and the dossier text is exact, still 41 at darkness 70; darkness 10 leaves the option plain and prints a factor of one; legacy record; `normalizeCampaign` round-trip keeps 41 / 40 / 1.03; source wiring.
- Pin re-derived: `src/game/jungenUi.test.ts:582–588` — `Crixus · Prisoner · yields 41 intelligence (base 40, darkness ×1.030)` (FRESH is at darkness 30 after zersetzung + torture); the factor paragraph asserted as `Darkness 30 scales the yield ×1.030`. `jungenUi.test.ts` 13 cases pass.

## Limits

- The sealed mind-rite chip label itself is unchanged (`✓ 3. Interrogation · sealed · +15`); the booked yield sits in the paragraph beneath the chips.
- Legacy interrogation records sealed before Wave 129 have no `baseInfoYield` / `yieldScale` and print the booked number alone — no backfill.
- The factor is shown only when the scale is above 1 (darkness ≤ 10 is plain). Only the Junge's own darkness at the moment of the rite factors in.
- No other surface (Acta Diurna, world bubble, cycle digest) prints the yield; grep shows the only readers are the rite, the save normalizer and this panel.
- UI proof is server-side render markup and source assertions only — no browser click.

## Evidence inspected

- `src/game/jungenEngine.ts:93`, `:103`, `:115`, `:128`; `checkRiteProof` interrogation branch `:663–691` (scaled yield, base, factor, message).
- `src/components/JungenOperationsPanel.tsx:244`, `:308`, `:315–319`, `:481`, `:623–629`.
- `src/game/jungenUi.test.ts:582–588`; `src/game/jungenInterrogation131.test.ts:124–261`.
- `npx tsc --noEmit` → 0; 19 Jungen suites pass; `/tmp/refresh-parity.mjs` → NEW FILE 8 cases 53 lexical, `jungenUi` 169→170, WROTE 302 files / 3244 cases / 31546 raw=lexical → `PARITY OK`; `npm test` → 302 files / 302 pass / 0 fail (52.7 s); `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass; gate exit 0.

## Unverified

- No rendered-browser pass of the new paragraph or the option text (the CDP 1006 / macOS BTM wall, W2-HARNESS-123-01, still stands).
- No real-playthrough screenshot.

## Wave-2 task

**W2-INTERROGATION-131-01 — Put the booked intelligence yield on the sealed interrogation chip itself and prove the picker option, yield line and dossier in a rendered browser page.**

## Confidence

**High** on the label arithmetic, the record-vs-current distinction and the save round-trip. **High** that darkness ≤ 10 is unchanged. **Medium** on the rendered placement: SSR markup only this wave.
