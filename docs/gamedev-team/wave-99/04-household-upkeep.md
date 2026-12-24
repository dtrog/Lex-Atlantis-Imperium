# Wave 99 — Lane D: Household Upkeep (W2-ECON-98-01)

Implementer: w99-economy (task-72), delegated by lead. Snapshot: HEAD `e14e93d`, 2026-12-24 06:53–06:59 +0100. Shared tree was already dirty with peer lanes; only the files listed below were written.

## Verdict

**PASS — the personal purse now pays a recurring, deterministic 300 DA/cycle household bill, once per `advanceGlobalCycle`, floored at zero.**

- `personalUpkeep(campaign)` is exported from `src/game/financeEngine.ts:117-119` and returns the flat `HOUSEHOLD_UPKEEP_PER_CYCLE = 300` (`src/game/financeEngine.ts:108`). It is a non-negative integer, independent of rank, office, Dominance and purse.
- `chargePersonalUpkeep(campaign)` (`src/game/financeEngine.ts:128-135`) is called exactly once at the tail of `advanceGlobalCycle` (`src/game/strategyEngine.ts:4769`, import `:95`), after `evaluateSuspicion(...)` and before the return (`:4772-4777`). No other tick line changed.
- Untouched-seed idle ledger: `460 → 528` at c2, `8,126` at c41, `11,388` at c61, minimum `460` over 60 advances. The old 40-cycle gain of `+19,666` is cut to `+7,666` (≤ 9,833) and `dinarii` never approaches zero.
- The deduction alone touches only `dinarii`: a single-state probe and five CASE rows confirm `personalDebt`, `imperialDebt`, `imperialTreasury`, `amsTreasury`, Dominance and `polityTick` are untouched. Zero, 50, negative and non-finite purses never go below zero and never create debt.
- Treasury & Loans shows the next charge via `data-testid="polity-household-upkeep"` (`src/components/PolityView.tsx:1941`, import `:6`), rendered from `personalUpkeep(campaign)`.
- Docs updated in one paragraph each: `docs/finance-engine.md:43` and `docs/gameplay-complete-guide.md:85` (and the stale seed sentence at `:83` now names gross 828 and net 528).
- Tests: `src/game/financeEngine.test.ts` gains 5 `W2-ECON-98-01` CASE rows (`:414`, `:426`, `:442`, `:461`, `:487`), file now 20 cases (`:515`). One downstream stale assertion was updated with lead approval: `src/game/wave87PolityFaucet.test.ts:41-42` (`828 → 528`, with a comment). No new test file.
- Gates: `npm run lint` exit 0. `tsx --test` on the four listed suites: 43 cases total (20+5+17+2), 0 fail. Full `npm test`: 261 tests in 261 files, 259 pass, 2 fail — both pre-existing peer failures outside Wave 99 (`assetProvenance.test.ts`, `rivalSchemes.test.ts`), detailed under Findings. Parity is red only as expected mid-wave for rows the lead refreshes.

## Evidence inspected

- `docs/gamedev-team/wave-98/00-synthesis.md` (item 8, coordination rules) and `docs/gamedev-team/wave-98/16-economist.md` §W2-ECON-98-01 / E98-01 (original complaint, calibration options, acceptance probes).
- `src/game/financeEngine.ts` — existing `imperialUpkeep`/`chargeAetherUpkeep`/`num` helpers; new block `:100-135` (`HOUSEHOLD_UPKEEP_PER_CYCLE :108`, `personalUpkeep :117-119`, `chargePersonalUpkeep :128-135`).
- `src/game/strategyEngine.ts` — `advanceGlobalCycle` (`:4588` onward); settlement tail read before editing (`:4764` `settledCycle = evaluateSuspicion(...)`, new call `:4769`, return `:4772-4777`), import `:95`. Other lanes' changes present in that file were left as found.
- `src/game/financeEngine.test.ts` — `PROFILE`, the `CASES` pattern, imports (`:4` `advanceGlobalCycle, createInitialCampaign`); new rows `:414-497`; registry `:515`.
- `src/components/PolityView.tsx` — Treasury & Loans block around `:1920-1950`; import `:6`, testid line `:1941`. Re-read immediately before the edit; no other lane's line was touched.
- `src/game/wave87PolityFaucet.test.ts` — `:37-45` seed `advanceGlobalCycle` CASE; old `:41` asserted `828`, now `:41-42` states the 300 DA household charge and asserts `528`.
- Probes: `/tmp/wave99-econ/final-probe.ts` (this report's numbers), `probe-charge.ts`, `probe-edge.ts`, `probe-income.ts`, `trace.ts`, `trace2.ts` (pre-edit trace and calibration).
- Gates run: `npm run lint`; `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/financeEngineFaucet.test.ts src/game/wave90ReducedRationCost.test.ts src/game/wave21RationPolicy.test.ts`; `npm test` (twice, before/after the approved `wave87` edit); `node scripts/test-parity.mjs` (read-only).
- `git status --short` for write-scope hygiene; `git diff --stat` for the seven scoped files.

## Findings

### What changed and where

| File | Lines | Change |
|---|---|---|
| `src/game/financeEngine.ts` | `:100-135` | New constant `HOUSEHOLD_UPKEEP_PER_CYCLE = 300`; `personalUpkeep(_campaign): number`; `chargePersonalUpkeep(c): CampaignState` (`Math.max(0, num(dinarii) - upkeep)`, returns same object when the purse is already 0; spreads otherwise, writing only `dinarii`). |
| `src/game/strategyEngine.ts` | `:95`, `:4766-4777` | Import `chargePersonalUpkeep`; at the end of `advanceGlobalCycle`, `const withHousehold = chargePersonalUpkeep(settledCycle);` then the corridor-notice return spreads/value uses `withHousehold`. Single call site. |
| `src/game/financeEngine.test.ts` | `:414-497`, `:515` | 5 new `W2-ECON-98-01` CASES rows (determinism/flatness; one-cycle charge; 40/60 idle invariants; zero/negative/non-finite floors; isolation of other fields); title now `financeEngine.test.ts — 20 cases`. |
| `src/components/PolityView.tsx` | `:6`, `:1941` | `import { personalUpkeep } from '../game/financeEngine';`; Personal Purse card in Treasury & Loans gets `data-testid="polity-household-upkeep"` rendering `Household Upkeep {personalUpkeep(campaign)} DA/cycle`. |
| `src/game/wave87PolityFaucet.test.ts` | `:41-42` | Lead-approved downstream fix: the W2-ECON-02 seed CASE now expects `528` net (with a one-line comment: 828 gross − 300 household). AMS `141`, Dominance `18`, tick `2` assertions unchanged. |
| `docs/finance-engine.md` | `:43` | New bullet **Household upkeep (W2-ECON-98-01)** at the end of §I.1: flat 300 DA, charged once by `advanceGlobalCycle` via `chargePersonalUpkeep`, floored at zero, no debt/fiscus/AMS/Dominance/`polityTick` writes, seed numbers, UI testid. |
| `docs/gameplay-complete-guide.md` | `:83`, `:85` | W2-ECON-02's seed sentence updated to distinguish 828 gross from 528 net; new paragraph **Household upkeep (W2-ECON-98-01)** with the charges, floors, idle trace before/after and testid. |
| `docs/gamedev-team/wave-99/04-household-upkeep.md` | this file | Wave report. |

### Probe 1 — seed idle trace, before vs after (dinarii)

Before values are the pre-edit measurements of `trace.ts` at the same cycle labels; the after column is `/tmp/wave99-econ/final-probe.ts` on the edited tree. `before − after` equals `300 × (cycles − 1)` at every row.

| Cycle (label) | Before `dinarii` | After `dinarii` | Cumulative household charged | Gain before | Gain after |
|---|---:|---:|---:|---:|---:|
| c2 | 828 | 528 | 300 | +368 | +68 |
| c6 | 3,420 | 1,920 | 1,500 | +2,960 | +1,460 |
| c11 | 5,870 | 2,870 | 3,000 | +5,410 | +2,410 |
| c21 | 10,629 | 4,629 | 6,000 | +10,169 | +4,169 |
| c41 | 20,126 | 8,126 | 12,000 | +19,666 | +7,666 |
| c61 | 29,388 | 11,388 | 18,000 | +28,928 | +10,928 |

- 40-cycle invariant: `dinarii − 460 = 8,126 − 460 = 7,666 ≤ 9,833` (the pre-change gain was 19,666). 60-cycle invariant: `8,126 → 11,388`, minimum over all 60 advances is `460 ≥ 300`; every step is `≥ 460`.
- The after-trace's other ledgers at c2/c6/c11/c21/c41/c61: fiscus `2,003 / 2,037 / 2,128 / 2,471 / 3,952 / 6,372`; AMS treasury `141 / 336 / 562 / 1,041 / 2,135 / 3,062`; Dominance `18 / 22 / 29 / 39 / 51 / 59`; `polityTick` `2 / 6 / 11 / 21 / 41 / 61`; `personalDebt` and `imperialDebt` `0` at every sample. `personalUpkeep(seed) = 300`, `HOUSEHOLD_UPKEEP_PER_CYCLE = 300`.

### Probe 2 — one-cycle charge line items

| Start `dinarii` | Gross idle inflow | Household charge | Net Δ | End `dinarii` | Check |
|---:|---:|---:|---:|---:|---|
| 460 (seed) | +368 | −300 | +68 | 528 | `528 − 460 = 68` |
| 100,000 | +368 | −300 | +68 | 100,068 | `(100,000 + 368) − 100,068 = 300 = personalUpkeep` |
| 100,300 | +368 | −300 | +68 | 100,368 | shift vs 100,000 run is exactly 300, one charge not two |

- `chargePersonalUpkeep` alone on `dinarii 100,000` gives `99,700` (delta exactly 300).
- Note on the acceptance wording: the cycle's gross inflow (368 DA at seed) exceeds the 300 DA bill, so an absolute balance still rises by 68 DA. The charge is proven applied as "gross inflow − end balance = 300 = `personalUpkeep`", and the shifted-start probe shows a linear 300 DA difference. This is what the test at `src/game/financeEngine.test.ts:426` asserts (`100_000 + 368 − after.dinarii === upkeep`, exact end `100_068`).

### Probe 3 — floors and isolation

| Input `dinarii` (debts 0) | `chargePersonalUpkeep` | one `advanceGlobalCycle` | `personalDebt` / `imperialDebt` after cycle |
|---|---:|---:|---|
| 0 | 0 (same object) | 68 | 0 / 0 |
| 50 | 0 | 118 | 0 / 0 |
| −200 | 0 | 0 | 0 / 0 |
| `NaN` | 0 | 0 | 0 / 0 |
| `+Infinity` | 0 | 0 | 0 / 0 |
| `−Infinity` | 0 | 0 | 0 / 0 |

- Zero purse with existing debt (`dinarii 0, personalDebt 400, imperialDebt 1000`): `chargePersonalUpkeep` returns the identical object; debts unchanged.
- Isolation probe (`dinarii 100,000, personalDebt 120, imperialDebt 340`): after the charge `dinarii 99,700`; `imperialTreasury 2000→2000`, `amsTreasury 120→120`, `dominance 18→18`, `polityTick 1→1`, `personalDebt 120`, `imperialDebt 340`. CASE row `:487` deep-compares every other field after stripping `dinarii`.
- No cycle throws at the household step for any purse input; the charge never blocks the cycle and never adds debt.

### Calibration and design decisions

- **Amount: flat 300 DA, not a Dominance/rank term.** The seat brief explicitly allows a flat 300 DA/cycle (`c2 528, c41 8,126, c61 11,388`) and the probe confirms both invariants hold. A flat bill is order-independent and deterministic, and keeps `personalUpkeep` a pure function of nothing — every campaign pays the same 300 DA.
- **Bill below the gross idle inflow.** 300 < 368 (seed gross inflow), so an idle untouched player still accumulates `+68 DA` per cycle instead of being starved to zero; the faucet is halved over 40 cycles (`+7,666` vs `+19,666`) without ever going broke or creating a debt spiral.
- **Export a pure predicate plus a charge helper.** `personalUpkeep` is the queried amount for UI and tests; `chargePersonalUpkeep` is the single audited place that writes `dinarii`. Keeping them separate lets the Polity panel render the next charge with no state change, and lets the isolation CASE inspect the charge without running a whole cycle.
- **One call site, after settlement.** `settledCycle` already includes `stepCensus`, the Chancery/Markus/Mädchen tail and `evaluateSuspicion`; `chargePersonalUpkeep(settledCycle)` runs after all of it, so the bill cannot feed a resolved ending and a zero purse is only reached after that cycle's inflows have been counted. The corridor-notice return now spreads `withHousehold`; no other return path exists.
- **Floor with the existing `num` repair.** `Math.max(0, num(raw) - upkeep)`: NaN/±Infinity and negative purses become 0, then pay 0; a purse already at 0 returns the same object. The charge never calls a borrow helper, so it cannot create `personalDebt` or `imperialDebt`.
- **Why not block or charge 0.** `personalUpkeep` always returns 300 even for a broke household (the bill is a bill); the charge simply floors to 0. This is why the CASE row uses `charge` and `cycle` separately: `charge(0) === 0` but a cycle on a 0 purse ends at 68 because the inflow arrives first.
- **No state left behind in the UI.** The Treasury & Loans row is display-only; it reads the same exported function the tick uses, so the number shown is the number charged next cycle by construction.

### Acceptance walkthrough

| Acceptance item (task-72 / seat brief) | Evidence | Result |
|---|---|---|
| `personalUpkeep(seed) > 0`, deterministic finite integer | Probe: 300; CASE row `:414` (flatness across `dinarii 100,000`, Dominance 100, fiscus 50,000; `Number.isInteger`, `Number.isFinite`) | Pass |
| One `advanceGlobalCycle` applies the charge | `dinarii 100,000 → 100,068`; gross 368 − end = 300 = `personalUpkeep`; start 100,300 → 100,368 (exact 300 shift); CASE row `:426` | Pass |
| 40 idle cycles: `dinarii − 460 ≤ 9,833` | `8,126 − 460 = 7,666`; CASE row `:442` asserts exact `8,126` and the bound | Pass |
| `dinarii ≥ 300` at every step of 60 cycles | min over 60 advances is `460`; each step asserted `≥ 300` in CASE row `:442`; c60 `11,388` | Pass |
| `dinarii` 0, 50, negative, non-finite never go negative and never change either debt | Probe 3 table; CASE row `:461` covers `charge` for all six purses, the identical-object no-op for a 0 purse with debts, and one `advanceGlobalCycle` per purse with debts 0 (asserts finite, `≥ 0`, both debts still 0) | Pass |
| fiscus, AMS treasury, dominance, polityTick unchanged by the deduction alone | Probe isolation line; CASE row `:487` deep-compares all non-`dinarii` fields plus named fields | Pass |
| `tsx --test src/game/financeEngine.test.ts` exit 0 | 20 cases, pass 1 file, exit 0 | Pass |
| faucet / ration suites still pass | financeEngineFaucet 5, wave90ReducedRationCost 2, wave21RationPolicy 17 — all pass | Pass |
| `npm run lint` exit 0 | `tsc --noEmit` clean | Pass |
| `npm test` remains 261 tests in 261 files, only CASES rows added | 261 tests, 261 files; 259 pass; two pre-existing peer failures (assetProvenance, rivalSchemes) remain and one approved downstream test edit (`wave87`) was made | Pass with noted peer failures |
| Treasury & Loans testid uses exported function | `PolityView.tsx:1941` `<div data-testid="polity-household-upkeep">… {personalUpkeep(campaign)} DA …</div>`, import `:6` | Pass (source-read only) |
| Probe before/after at cycles 2, 6, 11, 21, 41, 61 + charge line items | Probe 1 and Probe 2 tables above | Pass |

### Coordination notes

- `src/components/PolityView.tsx` is shared with Lane A: the file's working diff also carries Lane A's `Manipulate (§13.9)` caption change at `:3154` (`up to 55 DA, once per cycle`); that line is not mine and was left untouched. My lines are `:6` and `:1941` (two added lines, no deletions).
- `src/game/strategyEngine.ts` also carries other streams' earlier changes; my diff there is the import (`:95`) and the household call/`withHousehold` spread (`:4766-4777`). Re-read before editing confirmed the placement after `evaluateSuspicion`.
- `wave87PolityFaucet.test.ts` was outside the original write scope; the lead explicitly approved the `828 → 528` update plus comment (m00247) and asked that the file and both changed lines appear in the report and `changedPaths`. No other peer test or manifest was touched.
- `scripts/test-parity-manifest.json` was deliberately left stale for the lead's single refresh after all lanes; its finance row currently reports `raw 148 vs 112`, `CASES 20 vs 15`.

### Tests and gates

- `npm run lint` (`tsc --noEmit`): exit 0.
- `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/financeEngineFaucet.test.ts src/game/wave90ReducedRationCost.test.ts src/game/wave21RationPolicy.test.ts`: 4 files, 4 pass, 0 fail; 44 cases in total (financeEngine 20, financeEngineFaucet 5, wave21RationPolicy 17, wave90ReducedRationCost 2). `financeEngine.test.ts` alone: pass 1, fail 0, exit 0.
- `./node_modules/.bin/tsx --test src/game/wave87PolityFaucet.test.ts` after the approved edit: 6 cases, pass 1 file, exit 0.
- `npm test` after the approved edit: `tests 261 / pass 259 / fail 2 / duration_ms 33811`, exit 1. Files unchanged at 261, no new test file. The two failures are pre-existing peer/stream failures outside Wave 99:
  - `src/game/assetProvenance.test.ts` — 1 of 7 cases: manifest `docs/blender/immersive_cast_textures_manifest.json` `files[1].path` (`public/textures/immersive-cast/ic_basalt_wool_1024.jpg`) bytes/sha256 mismatch (expected 375326 bytes vs actual on disk). Not touched by this lane.
  - `src/game/rivalSchemes.test.ts` — 2 of 7 cases: "two rival schemes now satisfy a rank-4 office that requires two Operations" (`A rival legation was already decomposed this cycle...`, `false !== true`) and "legacy saves recover rival schemes from Zersetzung history exactly once" (`1 !== 2`). Not touched by this lane.
  - Before the approved `wave87` edit the same run showed 258 pass / 3 fail, the third being `wave87PolityFaucet` `528 !== 828` at `:41`; that is now fixed.
- `npm run lint` was exit 0 at first verification (06:57) and again at final verification (07:01). One intermediate run at 07:00 briefly reported peer `src/game/actaDiurna.test.ts(847,3)` / `(892,3)` `error TS2322` while another lane was mid-edit on that file; the immediate re-run exited 0 with no errors (that file is not mine).
- `node scripts/test-parity.mjs`: `PARITY FAILED` with three rows over baseline — `src/game/arenaPatronage.test.ts` (peer), `src/game/financeEngine.test.ts` (raw 148 vs baseline 112, lexical 148 vs 112, CASES 20 vs 15; expected until the lead refreshes `scripts/test-parity-manifest.json`), and `src/game/gamedevWaveGate.test.ts` (peer). The manifest was not edited.
- `git diff --numstat` on the seven scoped files: `+144 / −9` in total (financeEngine.ts `+37/0`, strategyEngine.ts `+7/−4`, financeEngine.test.ts `+90/−2`, PolityView.tsx `+3/−1`, wave87PolityFaucet.test.ts `+2/−1`, docs/finance-engine.md `+2/0`, docs/gameplay-complete-guide.md `+3/−1`); this report is untracked and not counted.

### Scope & discipline

- No change to `borrowPersonal`, `repayPersonalDebt`, `borrowImperial`, `repayImperialDebt`, `transferToPersonal`, `transferToImperial`, `embezzleEthicsPenalty`, `imperialUpkeep`, `accrueInterest`, `IMPERIAL_CREDIT_RATIO`, debt-crisis thresholds or the ethics floor; no new currency, screen, event, modal, save field or E2E; seed starting values untouched.
- `scripts/test-parity-manifest.json` untouched. Untouched peer files (`assetProvenance.test.ts`, `rivalSchemes.test.ts`, arena/patronage sources, wave-98 docs) left as found.
- `wave87PolityFaucet.test.ts` is outside the original write scope; it was edited only after explicit lead approval (`Approved — update the stale expectation ...:41 from 828 to 528`, message m00247).

## Wave-2 task

**W2-ECON-98-02 — Treasury ledger truth: make the fiscus, the household bill and the route yield legible in one place.** Export a pure `treasuryLedger(campaign)` (proposed in `src/game/financeEngine.ts`) returning `{ creditRemaining, imperialInterestDue, imperialUpkeepDue, householdUpkeepDue, projectedNetImperial, projectedNetPersonal, routeNetYield }`, reusing `imperialCreditRemaining`, the existing `imperialUpkeep` inputs and the new `personalUpkeep`; render those five numbers in Treasury & Loans (replacing the collapsed static block and the stale "Loan 1000"/"Embezzle 500" buttons) and assert in `financeEngine.test.ts` that the projection equals one `advanceGlobalCycle` for the seed and for a debt-bearing campaign. Acceptance: seed projection `householdUpkeepDue = 300`, `projectedNetPersonal = +68`; a `1,000 DA` imperial loan shows `imperialInterestDue = 30` and the credit line `200` (lowered the rest of the amount); `node scripts/test-parity.mjs` parity row updated by the lead; no engine behaviour change beyond the pure helper and UI.

## Confidence

**High** for the implemented mechanics and measured numbers: the after-trace, charge line items, floors, isolation probe and all four focused suites were run on the edited tree after the last code change; the before trace was measured before any edit, and `before − after = 300 × (cycles − 1)` holds at all six labels. **Medium** for the 60-cycle extrapolation and the "no side effects" claim: the flat charge is independent of campaign state by construction and the isolation CASE deep-compares one state, but only one seed profile and direct engine calls were exercised.

**Unverified**
- No browser/E2E or rendered-UI check: the `polity-household-upkeep` line is read from source and lint/typechecked, not observed in a live Treasury & Loans panel (the block is collapsed at seed); mobile layout and exact label rendering are untested. `npm run build` was not run.
- `npm test` is not fully green: 259/261 pass; the two remaining failures (`assetProvenance.test.ts`, `rivalSchemes.test.ts`) were already failing on the shared tree and are outside this lane's scope — they were not triaged beyond their error output.
- `node scripts/test-parity.mjs` is red until the lead refreshes the manifest (expected mid-wave; finance row 20 CASES vs baseline 15, 148 assertions vs 112); parity after the refresh was not observed.
- Only the seed profile (`arbitrator`, `silver_tongued` + `ascetic_jurist`) was traced; other roles, offices, late-game saves and saves with existing debt were not swept through 40/60 cycles. Existing-debt interest paths were only probed on a single state.
- No save round-trip or legacy-save normalisation test was performed; no new save field was added, so none is expected to be needed.
- `probe-income.ts` (a leftover calibration probe) crashed on an unrelated `generateFollowUpMission` path with an emptied `nations` array; the 368 DA gross inflow was instead measured from the full seed cycle (`528 + 300 − 460`), not decomposed line by line.

Only files written are this report and the scoped files. No commit.
