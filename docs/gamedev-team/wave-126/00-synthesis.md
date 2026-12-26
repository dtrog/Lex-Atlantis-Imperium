# Wave 126 — Synthesis: the shadow sends its bill

*Lead-solo implementation wave, 2026-12-25 (goal round 9). No seats were dispatched: the standing instruction is that team waves are review-only and named by role. One owner of every file here: the lead. Two items landed: the last open W2-ECON-115-01 lines (the psychiatrist's fee, heat that is billed and cools, the panel's bill) and the heir-form sex bug the user reported (m04070).*

## Verdict

**PASS — the cure is a budget line and the welcome form speaks for the child the engine will actually make.** The psychiatrist now charges 25 DA a session and refuses a short purse whole; every Junge's heat above a free 40 is billed in DA at cycle settle (`min(purse, heat − 40)`) and cools 10; the Jungen panel shows the fee, the shortfall, a heat meter and the projected bill. In the same wave the heir form's name suggestions and Concilium birth bar now follow the birth ordinal instead of roster-length parity, so a daughter is never offered a son's names and the bar is the next son's real roll.

Closes **W2-ECON-115-01** (Wave 115, seat 16: the treatment was free, heat was write-only, the die was free) and the user's report of 2026-12-25 15:29.

## What landed

### The psychiatrist's fee — `src/game/jungenEngine.ts`

- **:59 — `JUNGEN_PSYCHIATRIST_FEE_DA = 25`**; **:61 — `JUNGEN_HEAT_FREE_ALLOWANCE = 40`**; **:63 — `JUNGEN_HEAT_COOL_PER_CYCLE = 10`**.
- **:826–846 — `treatJungeDarkness`** now reads the purse after the free checks (no psychiatrist, one session per cycle, the four-session cap, zero darkness) and refuses with `The psychiatrist's session costs 25 DA; the purse holds N DA.` before the die is rolled; a successful session subtracts the fee from `campaign.dinarii` and appends `Fee 25 DA paid.` to the message.
- **:101 — `JungenHeatSettlement`** `{ state, charged, cooled, billed, message }`.

### Heat is billed and cools — `src/game/jungenEngine.ts`

- **:869 — `jungeHeatBill(heat)`** = `Math.max(0, clampInt(heat, 0, 100) − 40)` — everything above the free allowance, before the purse cap.
- **:881 — `settleJungenHeat(campaign)`** — once per settle: every Junge's heat yields `min(purse, billed)` DA from the personal purse (the purse never goes negative); every hot Junge cools 10 (floor 0) whether or not a bill was due; a clean house returns the same state object and an empty message. Messages: `The shadow sends its bill: X DA of Y DA heat; the street cools Z.` / `... the purse is empty; heat cools Z.` / `The heat cools Z — no DA due.`
- **`src/game/strategyEngine.ts:4845`** — `settleJungenHeat(checkJungenShadowSeizure(stepJungenTraining(withKeeper))).state`, after drills and seizure, before `chargePersonalUpkeep` (one purse for both bills).

### The panel shows the bill — `src/components/JungenOperationsPanel.tsx`

- Heat meter: `jungen-heat-<id>` (`heat/100`), `jungen-heat-meter-<id>` (`role="meter"`, `aria-valuenow`, `aria-valuemin/max`), `jungen-heat-bill-<id>` with `data-heat-bill={heatBill}` — `Heat bill at cycle settle: X DA (Y DA from a purse of Z); heat cools 10.`
- Fee: `jungen-treat-fee-<id>` — `fee 25 DA · purse N DA`; button label `Psychiatrist session — 25 DA`; when the purse is short the button explains the shortfall and `jungen-treat-shortfall-<id>` prints `N DA short of the 25 DA session fee.`; `canPayFee` gates the title copy.
- New imports: `jungeHeatBill`, `JUNGEN_PSYCHIATRIST_FEE_DA`.

### The heir form speaks for the right child — `src/components/PolityView.tsx`

- **:241–264 — `previewSonMind`** now derives `nextIsDaughter` from `heirGenderForOrdinal(ordinal)` and seeds with `sonOrdinal = nextIsDaughter ? ordinal + 1 : ordinal`; `SonMindPreview` gains **`sonOrdinal: number`**.
- **:273 — new `suggestNextHeirNames(campaign, count = 3)`** returns `suggestHeirNames(campaign, heirGenderForOrdinal(nextHeirBirthOrdinal(campaign)), count)`; the suggest row calls it. Root cause: the old call passed `heirs.length % 2 === 0 ? 'female' : 'male'` — parity, not the birth ordinal (`heirGenderForOrdinal`, `lifeSimEngine.ts:1249-1251`), which drifts once an heir is removed (the `heirsBorn` counter stays).
- Copy: `Concilium Umbrae — the next son&apos;s mind at birth`; the daughter footnote now reads `The bar is the next son's roll under this Focus, after her.`; the son footnote is unchanged.

### Tests

- **New `src/game/jungenHeatBill.test.ts` — 12 cases**: the bill table (0/40→0, 41→1, 80→40, 100→60, NaN/negative→0), fee paid (dinarii −25, one session, darkness falls), short purse refused by reference, per-cycle latch, settle arithmetic, purse cap, two Junge heats, clean-house identity, `advanceGlobalCycle` hot-vs-cold 60 DA difference, and the panel source tokens (meter, bill, fee, shortfall).
- **New `src/game/heirBirthPreview.test.ts` — 5 cases**: a removed daughter (roster parity would say male) — `suggestNextHeirNames` gives the female pool and `welcomeHeir` makes a daughter; the preview equals the son actually born under every Focus; `sonOrdinal` progression 2→2→4; source-level wiring (no parity expression); the wording.

## Limits

- The fee and the heat bill are DA from the personal purse only — no household ledger, no enforcer, no other currency.
- The settle message is returned, but no cycle digest or Acta renders it; the player sees the DA and heat numbers move.
- No browser proof; the CDP 1006 wall (W2-HARNESS-123-01) stays open.

## Evidence inspected

- `./node_modules/.bin/tsx --test src/game/heirBirthPreview.test.ts` → `✔ heirBirthPreview.test.ts — 5 cases` (7.2 ms).
- `./node_modules/.bin/tsx --test src/game/jungenHeatBill.test.ts` → `✔ jungenHeatBill.test.ts — 12 cases`.
- `/tmp/heir-gender-probe.ts` — preview before the daughter `{intellect 11, cunning 6, mind 17, eligible true, nextIsDaughter true, sonOrdinal 2}`; daughter 10/10; after her the preview 11/6 equals the born son (ordinal 2); after removing the daughter (length 1) `nextHeirBirthOrdinal` 3 → female → `['Aurelia','Sabina','Valeria']` (all `HEIR_NAMES.female`) → `welcomeHeir` makes a daughter.
- `/tmp/refresh-parity.mjs` → `NEW FILE: src/game/heirBirthPreview.test.ts cases 5 raw 40 lexical 40`, `NEW FILE: src/game/jungenHeatBill.test.ts cases 12 raw 60 lexical 60`, `WROTE 298 files; cases 3211 raw 31314 lexical 31314`; `node scripts/test-parity.mjs` → files=298 raw=31314/31314 lexical=31314/31314 nameChecks=3211 caseRows=3211 boundRows=3211 runnableRows=3211 runners=298 missingFiles=0 extraFiles=0 problems=0 → **PARITY OK**.
- `npx tsc --noEmit` → exit 0. `npm test` → **298 files / 298 pass / 0 fail** (13.8 s). `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass. `npm run build` → exit 0 (1.59 s).
- `git status --short` → 88 entries.

## Unverified

- The panel's fee line, shortfall text, heat meter and projected bill are asserted at source level only; no rendered page was clicked (the CDP 1006 wall).
- Whether the player notices the bill: the settle message is not rendered anywhere.
- The removal path is proven through `suggestNextHeirNames` and `welcomeHeir`, not through a real save produced by a removal flow and loaded in the UI.

## Wave-2 task

**W2-ECON-126-01 — Put the shadow's bill and the psychiatrist's fee on a ledger the player reads (cycle digest or Acta line), and prove the fee, shortfall, heat meter and projected bill in a rendered browser page; the CDP wall (W2-HARNESS-123-01) stays open.**

## Confidence

**High** on the fee and heat arithmetic (12 direct cases, including `advanceGlobalCycle`). **High** on the heir-form fix: the preview equals the actually born son under all four Focuses, and the removed-heir case is pinned. **Medium** on the panel presentation (source-level tokens only, no browser). **Low** on the player-visible settle message — not rendered.
