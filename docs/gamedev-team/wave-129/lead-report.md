# Wave 129 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the darkness scale now reaches the chooser and the interrogation cell.** `doctrine/atlantis-jungen.md:31` gives a Junge two scales: 3/1000 above ten on Zersetzung belief erosion (Wave 128), and 1.5/1000 above ten on the interrogation intelligence yield. This wave adds the second scale and prints the first where the player picks a technique.

## What landed

- `src/components/SchoolStrikePanel.tsx:67` new `zersetzungBeliefMoveLabel(t, darkness)`; `:83` new `zersetzungTechniqueLine(t, darkness)` → at 0 `45 DA · 74% · psyche −8 · humiliation +6 · erosion 8 · belief trust −1`, at 65 `erosion 9 (×1.165) · belief trust −2`, at 100 `erosion 10 (×1.270) · belief trust −2`; `:348` calls it with `heirJungenDarkness(heir)`.
- `src/game/jungenEngine.ts:82,84` `JUNGEN_INTERROGATION_YIELD_FLOOR = 10`, `JUNGEN_INTERROGATION_YIELD_STEP = 0.0015`; `:93` `jungenInterrogationYieldScale(darkness)`; `:103` `jungenInterrogationYield(baseYield, darkness)` (0 stays 0, else max(1, round(base × scale))).
- `checkRiteProof` interrogation branch `:640` reads darkness before the +15 and seals `infoYield: scaledYield`, `baseInfoYield`, `yieldScale`; `RiteProofOk.yieldNote` `:529`; the perform message `:792` appends `The interrogation yields 41 intelligence (base 40, darkness ×1.030).`
- `src/game/types.ts:569–570` optional fields; `src/game/saveSystem.ts:1626–1636` round-trips them and leaves a legacy record valid.
- Pins: `src/game/jungenUi.test.ts` (Elite at 100 → erosion 10 ×1.270, trust −2; FRESH 0 → erosion 8, trust −1); `tests/e2e/jungen-shadow-proof.mjs:400` initial line now ends `· belief trust −1`.
- **New `src/game/jungenDarkness129.test.ts` — 10 cases**: yield scale boundary table, rounding, walk the rites to darkness 30 → 41 (then 45), darkness 65 → 43 ×1.083 (then 80), darkness 10 plain sentence, save round-trip + legacy, picker line at 0/10/65/100 + dead bird at 80, belief label multi-axis, source wiring.

## Evidence inspected

- Focused 5 suites → 50 cases pass (10 + 13 + 9 + 11 + 7); `npx tsc --noEmit` → 0; parity → `PARITY OK`, files 301, cases 3236, raw=lexical 31492; `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass; `npm run build` → ✓ built in 12.80 s.
- `npm test` → 301 files, 298 pass, 3 fail — `docs.test.ts`, `artwork.test.ts`, `artworkCatalog.test.ts` are red from the user's concurrent manual/image edits (new `.png` concilium + darkness meter, deleted `.jpg` twins; ASSET_PATHS / catalogue / gallery / thumbnails not yet re-pointed). Not Wave 129 files; not touched.
- Gate full → exit 1 (unit 298/301, same three files); structural `--no-unit --no-parity` → exit 0, 0 issues.

## Unverified

- No browser run: picker line proven by SSR markup + helper equality; the changed AppDriver assertion was not executed (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-INTERROGATION-129-01 — Print the scaled interrogation yield where the prisoner is chosen, and show the booked yield, its base and its darkness factor on the Junge dossier.**

## Confidence

**High** on the arithmetic, receipt and save round-trip. **High** that darkness ≤ 10 is unchanged. **Medium** on the rendered picker line: SSR only this wave.
