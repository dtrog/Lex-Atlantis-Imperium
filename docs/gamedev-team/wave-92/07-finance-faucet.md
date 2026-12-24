# Wave 92 — finance-faucet: W2-ECON-91-01 (seal the Imperial Loan → Embezzle bridge)

**Implementer:** `finance-faucet` (`task-26`) · Wave 92 · HEAD `3817920` + uncommitted working-tree changes · no commit made.
**Scope touched:** `src/game/financeEngine.ts`, `src/game/financeEngine.test.ts`, new `src/game/financeEngineFaucet.test.ts`, the finance guide paragraph in `docs/finance-engine.md`, and this report. `PolityView.tsx`, `strategyEngine.ts`, `lifeSimEngine.ts`, `types.ts`, `saveSystem.ts` were not edited by me.

## Verdict

**PASS — W2-ECON-91-01 is implemented and the Imperial Loan → Embezzle faucet is closed at the engine boundary.** The ten-round probe that used to mint **10,000 DA** now leaves the purse at its seed value. Borrowing is bounded by a named credit ratio, embezzlement is refused while the fiscus owes money and at/below a named ethics floor, the fiscus actually pays the 3 % interest, and sustained imperial-only debt raises `debtCrisis`. All five acceptance assertions are pinned in `src/game/financeEngineFaucet.test.ts`; `npm run lint` and every finance-adjacent suite pass.

### Before / after — the reproducer from `16-economist.md` (E91-01)

10 × `[borrowImperial 1000, transferToPersonal 500, transferToPersonal 500]` from `createInitialCampaign(PROFILE)`:

| Measure after 10 rounds | Before (HEAD `3817920`) | After (this change) |
| :--- | ---: | ---: |
| `dinarii` | 460 → **10,460** | **460** (unchanged) |
| `imperialTreasury` | 2,000 (net unchanged) | 3,000 (seed 2,000 + the one granted loan) |
| `imperialDebt` | **10,000** | **1,000** (only the first in-limit loan) |
| `ethicalScore` | 36 → **−100** | **36** (no allowed theft) |
| Loans granted | 10 | 1 (2nd refused: “only 200 DA remains”) |
| After one `stepImperialFinance` | fiscus 2,002, debt 10,300, `debtCrisis: false` | fiscus **2,972**, debt **1,000**, `debtCrisis: true` after the 2nd step |

Additional measured numbers (post-fix): seed credit line `10 × 120 = 1,200 DA`; debt-1,000 step ends **30 DA** below the debt-free baseline (`2,002 → 1,972`), debt stays `1,000`; a fiscus with `0` DA and `1,000` debt ends with `treasury 0`, `debt 1,028`; repeated 500 DA embezzlement from the seed succeeds **11** times (5,500 DA) and stops at **−52** ethics with the next call refused (old path reached −100 and kept going).

## Evidence inspected

- `docs/gamedev-team/wave-91/00-synthesis.md` (task row 16 → accepted) and `docs/gamedev-team/wave-91/16-economist.md` §W2-ECON-91-01 (acceptance 1–5, implementation sequence, walkthrough).
- `src/game/financeEngine.ts` (pre-fix: `borrowImperial` 213–229, `transferToPersonal` 270–294, `embezzleEthicsPenalty` 258–259, `accrueInterest` 326–336, `stepImperialFinance` 339–364).
- `src/game/financeEngine.test.ts` (398 lines), `src/game/censusEngine.test.ts` T13 (embezzlement observation on a profile whose `ethicalScore` is −46), `src/game/familySale.test.ts` (debt-crisis rule), `src/game/balanceTuning.test.ts`, `src/game/religionEngine.test.ts`.
- `src/App.tsx:3306–3321` (`onFinanceAction` already calls `showToast(res.message)` when `!res.ok`), `src/components/PolityView.tsx:1899–1955` (read-only: the four buttons are still unconditional).
- `docs/finance-engine.md` §I.1 table, §I.2 settlement formulas, §I.3 debt crisis.
- Baseline probe before edits at HEAD `3817920` (reproduced the 10,460 result), `/tmp/wave92-finance/probe.ts` after edits, and the focused test runs below.

## Findings

- **Credit limit — `src/game/financeEngine.ts:32,228–253`.** Added `IMPERIAL_CREDIT_RATIO = 10` and `imperialCreditRemaining(c) = max(0, ratio × amsTreasury − imperialDebt)`. `borrowImperial` refuses (`ok:false`, same `state` reference) when `amt > remaining`, message names the remaining credit and debt owed. Seed: line 1,200 → one 1,000 DA loan accepted (`debt 1000`, remaining 200), a second 1,000 DA loan refused with `state === first.state`.
- **Debt seal — `src/game/financeEngine.ts:307–318`.** `transferToPersonal` refuses whenever `num(c.imperialDebt) > 0`, before ethics/funds checks, returning the exact input state and a message naming the imperial debt. The seal is lifted only by `repayImperialDebt`. Embezzlement can therefore never exceed what the fiscus holds after repayment (tested with `2001` and `2000` against a `2,000`/`1,500` fiscus).
- **Ethics floor — `src/game/financeEngine.ts:38–40,319–334`.** `EMBEZZLE_REFUSAL_ETHICS = −60`. Refuses when `ethicalScore <= floor` **and** when `ethicalScore − embezzleEthicsPenalty(amt) <= floor`. `embezzleEthicsPenalty` is untouched (4 minimum, 8 at 500, 20 at 5,000, capped 100) and the allowed-call message still reports the lost score. **Why −60 not the report's example −50:** the existing census worked-example profile (`inquisitor` / `shadow_fingered` / `ruthless_machiavellian`) starts at `ethicalScore −46`, and `censusEngine.test.ts` T13 (outside my write scope) expects a 500 DA embezzlement to succeed there. A −50 floor with the breaching-take pre-check would refuse it; −60 lets it land on −54 and still shuts the tap (the floor is a named constant, as the acceptance allows “e.g. −50”). No out-of-scope test was edited.
- **Interest is paid, not just capitalised — `src/game/financeEngine.ts:402–437`.** `stepImperialFinance` keeps `accrueInterest` (1,000 → 1,030), then computes `imperialInterest = round(imperialDebt_before_accrual × 0.03)`, debits `min(treasury after tax+tribute−upkeep, interest)` from the fiscus, and subtracts that payment from the accrued debt. Seed: baseline step `2,002`; with debt 1,000 → `1,972` (−30), debt back to `1,000`. When the fiscus cannot cover it: `treasury 0, debt 1,028`. No debt ⇒ behaviour identical to before.
- **Imperial debt now feeds `debtCrisis` — `src/game/financeEngine.ts:428–447`.** `debtCrisisCycles` counts cycles where `personalDebt + imperialDebtAfter > DEBT_CRISIS_THRESHOLD` (400), `>= 2` sets `debtCrisis`. Imperial-only debt 1,000: cycle 1 → `debtCrisis false, cycles 1`; cycle 2 → `true, cycles 2`; settling the debt clears it on the next step. The `gambling_addict` deed remains tied to ruinous **personal** debt (`personalDebt > 400`) so an imperial-only crisis does not brand the player a gambling addict; it still raises the flag and its existing consequences (family-sale gate, Treasury warning, `playerRelevance` agenda). `familySale.test.ts`, `balanceTuning.test.ts`, `religionEngine.test.ts` stay green.
- **Existing tests changed only where the old behaviour was the leak** (both carry a `W2-ECON-91-01` comment in `src/game/financeEngine.test.ts`): (a) “the imperium borrows, repays…” now asserts the embezzlement is refused while the loan is outstanding, repays first, then embezzles; (b) “interest accrues…” now compares the debt-carrying step with the debt-free baseline (30 DA lower) instead of asserting the fiscus grows, and asserts the 30 DA is applied to the debt. No personal-loan, tax or upkeep expectation changed.
- **UI hook (deferred, out of scope).** `PolityView.tsx` buttons remain enabled; `App.tsx:3306–3321` already surfaces `res.message` as a toast when the engine refuses, so the new refusal strings are visible without UI edits. Disabling buttons / showing the remaining credit line in `PolityView.tsx` is the follow-up. `imperialCreditRemaining(c)` and the exported constants are the hooks.
- **Docs.** `docs/finance-engine.md` §I.1 table (loan cap + debt seal + ethics floor), §I.2 (interest-debit formulas and seed arithmetic), §I.3 (imperial debt in the crisis rule).
- **Out of scope, untouched:** passive citizen tithe (E91-02), tax lever, maintenance, arena, ration, `PolityView.tsx`, `strategyEngine.ts`, `lifeSimEngine.ts`, `types.ts`, `saveSystem.ts`. No new save field, screen, route or currency.

## Wave-2 task

| Acceptance assertion | Status | Where pinned |
| :--- | :---: | :--- |
| 1. `borrowImperial(c, 1000)` bounded by named `IMPERIAL_CREDIT_RATIO` (≥5) × `amsTreasury − imperialDebt`; seed allows one 1,000 loan; 2nd returns `ok:false` with same state | **PASS** | `financeEngineFaucet.test.ts` “A1 — imperial borrowing is bounded…” |
| 2. `transferToPersonal` returns `ok:false` while `imperialDebt > 0`; ten-round `[borrow 1000, embezzle 500 ×2]` ends `dinarii ≤ 460`, fiscus unchanged net of loan; repay-then-embezzle cannot exceed fiscus | **PASS** | “A2 — the debt seal closes…” |
| 3. At/below `EMBEZZLE_REFUSAL_ETHICS` refuses with message and identical state; breaching take refused; penalty still rises, never 0 for amount > 0 | **PASS** | “A3 — embezzlement refuses at the ethics floor…” |
| 4. `stepImperialFinance` debits `round(imperialDebt × 0.03)` where the fiscus covers it (debt 1,000 ends 30 DA below baseline); `debtCrisis` true for sustained imperial-only debt | **PASS** | “A4 — stepImperialFinance debits 3% interest…” |
| 5. `repayImperialDebt` still works; existing finance test expectations changed only with a comment naming this task | **PASS** | “A5 — repayImperialDebt works…”; `financeEngine.test.ts` comments |

### Verification (run on the live working tree; concurrent peer edits present)

| Command | Result |
| :--- | :--- |
| `./node_modules/.bin/tsx --test src/game/financeEngineFaucet.test.ts` | **5 tests, 5 pass, 0 fail** |
| `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/polityEngine.test.ts src/game/wave87PolityFaucet.test.ts` | **41 tests, 41 pass, 0 fail** |
| Finance-adjacent batch: the 20 finance tests + `familySale` + `censusEngine` + `balanceTuning` + `religionEngine` + `playerRelevance` | **88 tests, 88 pass, 0 fail** |
| `npm run lint` (`tsc --noEmit`) | **exit 0** (a transient peer edit in `PolityView.tsx` produced one TS2554 mid-wave; the peer fixed it and the re-run is clean) |
| `npm test` (full `src/game/*.test.ts`, concurrent peer edits present) | **2556 tests, 2554 pass, 2 fail** (exit 1) — both failures are peer-scope, in-flight `src/game/combatEngine.test.ts`: “the player's Mädchen fights an Unterkind as a first-kill spectacle” (`combatEngine.test.ts:437`, “the Unterkind victim is removed from the roster”, 1 !== 0) and “a Mädchen can take her first blood against an arena-supplied Unterkind” (`combatEngine.test.ts:1007`, “the body is queued for the Libitinarius”). Re-running `combatEngine.test.ts` alone: 20 tests, 18 pass, 2 fail. Zero finance / census / familySale failures in the log. |
| Source check | `grep -n "IMPERIAL_CREDIT_RATIO\|EMBEZZLE_REFUSAL_ETHICS\|imperialDebt > 0" src/game/financeEngine.ts` → lines 32, 40, 228–229, 243, 311 (gates in `borrowImperial`/`transferToPersonal`, not UI-only) |

## Confidence

**High** on the engine gates, the probe delta and the test results: the reproducer was measured before and after, and each acceptance assertion has a dedicated test. **Medium-high** on tuning of the floor value (−60 vs the report's example −50, explained above; both close the free zone, −60 keeps an out-of-scope existing test green). Residual risks: `PolityView.tsx` still renders enabled buttons for refused actions (engine refuses and App toasts the reason); `imperialDebt` remains usable by other systems to bypass the credit line only via direct state writes (no other engine writes it — grep confirmed); `debtCrisis` now includes imperial debt so an imperial-only crisis can unlock the family-sale interaction, which is the intended “same rule as personal debt”. Out-of-scope economy leaks (E91-02/03/05) remain open and are not addressed by this task.
