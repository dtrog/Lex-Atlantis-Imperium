# Wave 127 — Synthesis: a dose needs supply, not a Chemist's office

*Lead-solo implementation wave, 2026-12-25. No seats were dispatched: the lead owns every file changed in this wave. Two user reports arrived back to back: the Jungen tray refused every dose unless the player held the Chemist office (m04174), and a spouse, an heir or a slave could not be dosed below the Vice Economy stage gate (m04233). Both gates are gone; stock is the only gate left.*

## Verdict

**PASS — the tray answers to stock, not to an office.** `checkJungeDose` no longer asks who holds the Chemist's seal; `consumeSubstance` gates only the player's own habit behind the Vice Economy stage feature. Any player at any office can dose a Junge, a spouse, an heir or a slave from stock. The market, the labs, the bribe and the treatment buttons stay behind `viceEconomyOpen`; below Hegemon the household hub still opens its Vice tab — as `Household Dosing` — when a doseable household member and stock exist.

## What landed

### The Junge tray — `src/game/jungenOperations.ts`

- Removed `JUNGEN_DOSE_OFFICE_MESSAGE`, `holdsChemistOffice` and the gate line in `checkJungeDose`. Header comment now: the tray answers to no office — the Chemist's shop sells the substance, but the player does not have to hold that office to dose a son.
- `checkJungeDose` / `jungeDoseRefusal` (:176) / `doseJungeVice` (:189) now refuse only on substance, heir, enrolment, one dose per cycle, graduation, a sealed rite, a pending dose, stock, cost and the purse.
- Grep after the edit: `Chemist` remains only in the two comments (`:16`, `:22`); no other consumer of the removed message existed except its test.

### The household — `src/game/viceEngine.ts`

- `consumeSubstance` (:419) now runs `blockedViceAction` only when `target === 'player'` (:429–432). A spouse, an heir or a slave can be dosed with no `vice_economy` stage feature and no Chemist office.
- The gate still guards the market, the labs, the bribe and the treatment: `buySubstance`, `sellSubstance`, `buildDrugLab`, `assignLabWorker`, `treatDrugAddiction` keep their `blockedViceAction` calls; `buildDrugLab` still requires the Chemist or Imperator (:583).

### The hub — `src/components/HouseholdHubPanel.tsx`

- `:104` `viceEconomyOpen = canAccessStageFeature(campaign, 'vice_economy') || canUseOffice(campaign, 'chemist')` (the old `showViceSection` condition, renamed).
- `:106–110` new `hasHouseholdDoseSupply` (any of soma / nectar / dust has stock > 0), `canDoseHousehold = (hasSpouse || hasHeirs || hasSlaves) && hasHouseholdDoseSupply`, `showViceSection = viceEconomyOpen || canDoseHousehold`. The tab list (:453) and the reset effect (:113) both read it; the tab is now reachable at Domus for dosing only.
- `:328` the Buy 5 / Sell 5 / Take buttons are wrapped in `{viceEconomyOpen && (<>…</>)}`; the Dose spouse / heir / slave controls are outside the fence and still render.
- `:766` the build-lab / bribe / treat block is fenced by `viceEconomyOpen`; `:819` and `:912` the `hasDrugLabs` blocks likewise.
- `:457` tab label `viceEconomyOpen ? 'Vice & Labs' : 'Household Dosing'`; `:742` the in-panel heading the same; `:758–761` a `vice-dose-only-note` line: `Dosing only — buying, selling, labs and treatment open at Hegemon.`

### Tests

- `src/game/jungenOperations.test.ts`: the Chemist-gate case (:375) became `no office gate: any office may dose a Junge when stock and the rites allow it` — aspirans, civis, eugenicist, chemist and imperator each dose a Junge and read no refusal; no stock still refuses. Fixture default office `chemist` → `aspirans`; the `JUNGEN_DOSE_OFFICE_MESSAGE` import is gone. 16 cases pass.
- `src/game/jungenUi.test.ts`: fixture office `chemist` → `aspirans` (13 cases).
- **New `src/game/viceSupplyOnly.test.ts` — 6 cases**: fixture is a Domus household (civis office, no rank-4 office, `deriveProgressionStage` domus, `canAccessStageFeature('vice_economy')` false) that still cannot buy, self-dose or build a lab; spouse (addiction 10), heir (12) and slave (14) dose from 5 → 2 stock with no office change; zero stock refuses and books nothing; the `consumeSubstance` source keeps only the player gate; the hub carries the `viceEconomyOpen` fence tokens and the Buy 5 / Take buttons sit inside it; the Jungen tray has no office symbol.

## Limits

- The hub itself is still hidden at stages below Domus unless the household has a spouse or heirs (`stageUnlocked` = domus household stage). A citizen with slaves only and no spouse or heirs has no hub to open.
- `viceEconomyOpen` is a UI fence only for the market controls; the engine's own stage gate on `buySubstance` / `buildDrugLab` / `treatDrugAddiction` is unchanged.
- The sovereign's own dose (`target === 'player'`) is still behind the stage gate in the engine and its Take button is hidden below Hegemon.
- Treatment buttons are hidden below Hegemon; the user report concerned dosing only.

## Evidence inspected

- `./node_modules/.bin/tsx --test src/game/viceSupplyOnly.test.ts` → `✔ viceSupplyOnly.test.ts — 6 cases`.
- `./node_modules/.bin/tsx --test src/game/jungenOperations.test.ts src/game/jungenUi.test.ts` → 16 + 13 cases pass.
- `npx tsc --noEmit` → exit 0. `npm test` → **299 files / 299 pass / 0 fail** (19.7 s).
- `/tmp/refresh-parity.mjs` → `NEW FILE: src/game/viceSupplyOnly.test.ts cases 6 raw 32 lexical 32`, `WROTE 299 files; cases 3217 raw 31335 lexical 31335`; `node scripts/test-parity.mjs` → files=299 raw=31335/31335 lexical=31335/31335 nameChecks=3217 caseRows=3217 boundRows=3217 runnableRows=3217 runners=299 missingFiles=0 extraFiles=0 problems=0 → **PARITY OK**.
- `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → see the gate run recorded in `lead-report.md`.

## Unverified

- No rendered page was clicked: the Household Dosing tab, the label and the hidden market buttons are asserted from source tokens only (the CDP 1006 wall, W2-HARNESS-123-01, is still open).
- No save produced by the real UI flows back with a dosing disabled state; the Domain fixture is built directly.

## Wave-2 task

**W2-VICE-127-01 — Browser-prove the Household Dosing tab: a Domus household with stock opens the Vice tab, reads Household Dosing, doses a spouse, an heir and a slave, and the Buy / Sell / Take / lab / treat controls stay hidden below Hegemon.**

## Confidence

**High** on the engine change (direct cases for all three targets, stock arithmetic, no-stock refusal, and the player gate still refusing). **High** on the Jungen office gate being gone (the five-office case, the suite's own aspirans fixture). **Medium** on the hub presentation (source-level tokens and the tab condition; no render).
