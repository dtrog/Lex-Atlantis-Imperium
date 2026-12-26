# Wave 127 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the tray answers to stock, not to an office.** `checkJungeDose` no longer requires the Chemist office; `consumeSubstance` gates only the sovereign's own habit behind the Vice Economy stage feature, so a spouse, an heir, a slave or a Junge can be dosed from stock at any office. The hub opens a `Household Dosing` tab below Hegemon when stock and a doseable household exist; the Buy / Sell / Take buttons, the labs, the bribe and the treatment buttons stay behind `viceEconomyOpen`.

## What landed

- `src/game/jungenOperations.ts`: removed `JUNGEN_DOSE_OFFICE_MESSAGE`, `holdsChemistOffice` and the gate line; the tray checks substance, enrolment, cycle, rite, stock and purse only. `src/game/jungenOperations.test.ts` gate case rewritten for five offices; fixture office `chemist` → `aspirans`; 16 cases pass. `src/game/jungenUi.test.ts` fixture office → `aspirans` (13 cases).
- `src/game/viceEngine.ts:429–432`: `consumeSubstance` calls `blockedViceAction` only for `target === 'player'`; household dosing is supply-only. `buySubstance`, `sellSubstance`, `buildDrugLab`, `assignLabWorker` and `treatDrugAddiction` keep their stage gates.
- `src/components/HouseholdHubPanel.tsx:104–110`: `viceEconomyOpen`, `hasHouseholdDoseSupply`, `canDoseHousehold`, `showViceSection = viceEconomyOpen || canDoseHousehold`; `:328` buy/sell/take fenced by `viceEconomyOpen` (dose controls outside); `:766`, `:819`, `:912` economy blocks fenced; `:457` tab label and `:742` heading read `Household Dosing` when closed; `:758–761` `vice-dose-only-note`.
- **New `src/game/viceSupplyOnly.test.ts` — 6 cases** (Domus household, no Chemist office: still no market or self-dose; spouse / heir / slave dose from stock; no stock refuses; source fences; Jungen tray office-free).

## Evidence inspected

- `tsx --test src/game/viceSupplyOnly.test.ts` → 6 cases pass; `jungenOperations.test.ts` 16 cases; `jungenUi.test.ts` 13 cases.
- `npx tsc --noEmit` → exit 0. `npm test` → 299 files / 299 pass / 0 fail. `node scripts/test-parity.mjs` → PARITY OK, 299 files, 3217 cases, raw=lexical 31335. `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → exit 0.
- Full detail in `00-synthesis.md`.

## Unverified

- The `Household Dosing` tab, its note and the hidden market controls are source-token assertions only; no rendered page was clicked (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-VICE-127-01 — Browser-prove the Household Dosing tab: a Domus household with stock opens the Vice tab, reads Household Dosing, doses a spouse, an heir and a slave, and the Buy / Sell / Take / lab / treat controls stay hidden below Hegemon.**

## Confidence

**High** on the engine change (direct cases for all three targets and the still-gated sovereign). **High** on the Jungen office gate being gone. **Medium** on the hub presentation (source-level only).
