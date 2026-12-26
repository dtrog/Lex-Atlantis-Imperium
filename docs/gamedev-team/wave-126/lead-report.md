# Wave 126 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched: the lead owns every file changed in this wave. This report exists because `scripts/gamedev-wave.mjs --implementation` validates every non-`00-` markdown file as a report and needs at least one with the three required headings.*

## Verdict

**PASS — the shadow sends its bill and the heir form speaks for the child the engine will actually make.** The psychiatrist's session costs 25 DA and refuses a short purse whole; a Junge's heat above a free 40 is billed at cycle settle (`min(purse, heat − 40)` DA) and cools 10; the Jungen panel prints the fee, the shortfall, a heat meter and the projected bill. The heir-form name suggestions and the Concilium birth bar now follow the birth ordinal instead of roster parity.

## What landed

- `src/game/jungenEngine.ts`: `JUNGEN_PSYCHIATRIST_FEE_DA = 25` (:59), `JUNGEN_HEAT_FREE_ALLOWANCE = 40` (:61), `JUNGEN_HEAT_COOL_PER_CYCLE = 10` (:63); `treatJungeDarkness` (:826–846) charges the fee before the die and refuses a short purse by reference; `jungeHeatBill(heat)` (:869); `settleJungenHeat(campaign)` (:881); `JungenHeatSettlement` (:101).
- `src/game/strategyEngine.ts:4845`: `settleJungenHeat(checkJungenShadowSeizure(stepJungenTraining(withKeeper))).state`, after drills and seizure, before `chargePersonalUpkeep`.
- `src/components/JungenOperationsPanel.tsx`: heat meter, projected bill (`data-heat-bill`), fee line, shortfall line, fee on the treat button; new imports `jungeHeatBill`, `JUNGEN_PSYCHIATRIST_FEE_DA`.
- `src/components/PolityView.tsx`: `previewSonMind` seats its seed on `sonOrdinal`; new `suggestNextHeirNames(campaign, count = 3)` (:273); header and daughter footnote reworded.
- New `src/game/jungenHeatBill.test.ts` (12 cases) and `src/game/heirBirthPreview.test.ts` (5 cases).

## Evidence inspected

- `npx tsc --noEmit` → exit 0. `npm test` → 298 files / 298 pass / 0 fail. `node scripts/test-parity.mjs` → PARITY OK, 298 files / 3211 cases.
- `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → exit 0.
- Full detail: `00-synthesis.md` §What landed, §Evidence inspected, §Limits.

## Unverified

- The fee line, shortfall, heat meter and projected bill are asserted at source level only; no rendered page was clicked (the CDP 1006 wall, W2-HARNESS-123-01).
- The settle message is returned but rendered nowhere; the player sees the numbers move only.

## Wave-2 task

**W2-ECON-126-01 — Put the shadow's bill and the psychiatrist's fee on a ledger the player reads (cycle digest or Acta line), and prove the fee, shortfall, heat meter and projected bill in a rendered browser page; the CDP wall (W2-HARNESS-123-01) stays open.**

## Confidence

**High** on the fee and heat arithmetic (12 direct cases including `advanceGlobalCycle`). **High** on the heir-form fix (the preview equals the born son under all four Focuses). **Medium** on the panel presentation (source-level only). **Low** on the player-visible settle message (not rendered).
