# Wave 149 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-148-01 closed.** `applyZersetzung` now shares the school's twice-a-cycle per-target cap counted off `zersetzungRecords`, the Speculator's Commission adds +2 psyche to heir and citizen strikes with a named line, the Polity overview renders the Zersetzung Ledger, and the doctrine names the §9.4 warrant and spy-blackmail costs. New suite 10 cases; full suite 312/312.

## What landed

- `src/game/propagandaEngine.ts:166,169` — `ZERSETZUNG_TARGET_CYCLE_CAP = 2`, `ZERSETZUNG_SPECULATOR_PSYCHE_BONUS = 2`; `:172` `zersetzungOfficeStrikesThisCycle`; `:187` `zersetzungOfficePsycheHit`; `:488–496` cap check (same state by reference on refusal); `:505–508` `speculatorEdgeNote`.
- `src/game/zersetzungResolver.ts:52,72` — imports and re-exports the shared constant.
- `src/components/PolityView.tsx:2282` — `<details data-testid="zersetzung-ledger">` newest eight records, rows at :2291.
- `doctrine/zersetzung-and-propaganda.md:60,137,177` — shared cap paragraph, blackmail costs, warrant costs, Speculator edge.
- `src/game/zersetzungOffice149.test.ts` (269 lines, 10 cases) new; `src/game/psychwarEngine.test.ts:30` cycle-aware helper; `src/game/asylumDischarge.test.ts:217–219` collapse loop advances the cycle.

## Evidence inspected

- `/tmp/wave149-npmtest2.log` → 312 tests / 312 pass / 0 fail; parity 312 files / 3331 cases / 32143 raw=lexical; `npx tsc --noEmit` 0; build exit 0 (2.31 s); fleet 3/3.
- Focused: `tsx --test src/game/zersetzungOffice149.test.ts` → 10 cases pass; propagandaEngine 24, psychwarEngine 11.

## Unverified

- No browser proof (ledger is source-token asserted only), no screenshot, no third-strike refusal click-through, no 3D-stage chips.

## Wave-2 task

**W2-ZERSETZUNG-149-01 — Show the shared strike count and the Speculator edge beside the Coerce button, and browser-prove one refused third Zersetzung and one rendered Zersetzung Ledger row.**

## Confidence

**High** on the cap and edge arithmetic; **Medium** on the ledger presentation (no browser run).
