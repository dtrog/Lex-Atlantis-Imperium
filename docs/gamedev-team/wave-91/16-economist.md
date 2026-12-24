# Wave 91 — Economist Review

Seat 16 · shared task `task-16` · read-only review · **HEAD `3817920`** at 2026-12-24 01:01 CET (other seats' reports and the lead's gate files are in the working tree; no `src/game` file differs from HEAD). Every number below comes from a `tsx` probe run this session against the current bytes, or from the cited source line. No test, build or git command was run beyond `git rev-parse`/`git status`/`git diff`.

## Verdict

**Fail — the economy is not closed, and the biggest leak is two buttons away from the seed.** Wave 87's manual Step Citizens faucet (`E87-01`) is genuinely shut: 20 `stepAutonomousPolityManual` calls on the seed leave dinarii 460, amsTreasury 120, Dominance 18, polityTick 1. Wave 90's reduced-ration fix is arithmetically honest but leaves no live decision (`E91-05`). Meanwhile a larger, unbounded faucet is open from the first screen: **Imperial Loan 1000 → 2 × Embezzle 500**, looped ten times from the seed, takes dinarii from 460 to 10,460 while the fiscus stays at 2,000, ethics floors at −100, and `imperialDebt` has no consequence at all (`E91-01`, P0). Even without it, idle cycles pay ~490 DA each (40 cycles: 460 → 20,126), which dwarfs every price in the game — offices 80–190, corridor 200, law 120, licences 84–630 DA — so after cycle 3 there is no scarcity left to make a choice interesting (`E91-02`). The fiscus has no discretionary job except being stolen (`E91-03`); there is no tax lever anywhere; there is no recurring personal living cost; and the seed's own trade-route numbers are still wrong (`E91-06`). The one high-impact Wave-2 task is **W2-ECON-91-01**: bound the loan, make theft cost something past the floor, and make the fiscus pay for its debt.

### The ledger at a glance

| Purse / lever | Seed | 40 idle cycles | Main inflow | Main outflow | Verdict |
| :--- | ---: | ---: | :--- | :--- | :--- |
| Personal purse (`dinarii`) | 460 | 20,126 | 45% of citizen mission rewards (~490/cycle); arena wins; duty pay | one-off prices (office fee, corridor 200, law 120, licence 84–630) | faucet; no recurring burn |
| Imperial fiscus (`imperialTreasury`) | 2,000 | 3,952 | census tributum; `round(ams·0.10) + round(dominance/10)`; 5% route tax; loans | good-path maintenance rows only (10/freed slave, 25 councils, 10/aid) | dead endowment |
| `amsTreasury` | 120 | 2,135 | 5% mission tax; 10% of itself per cycle | nothing — never debited | perpetual stock |
| `imperialDebt` | 0 | — | any loan, uncapped | 3% per cycle added to itself; never charged to the fiscus | costless |
| Taxes | — | — | automatic 10% ams + dominance/10, 5% mission, 5% route, 5% census | — | no player lever |
| Living cost | — | — | — | none found in code | missing sink |

### Wave-87 items: status at HEAD 3817920

- E87-01 Step Citizens faucet — **closed**: `stepAutonomousPolityManual` (`polityEngine.ts:1982`) pins the tick; 20 calls on the seed leave dinarii 460, ams 120, dominance 18, polityTick 1.
- E87-02 reduced-ration free saving — **redesigned** by Wave 90; now arithmetically sound but strategically inert (E91-05).
- E87-03 seed route 95/5/90 vs refreshed 74/4/33 — **open** (E91-06).
- E87-04 50% route upkeep credited to nobody — **open** (E91-06; still a burn, just unledgered).
- E87-05 `amsTreasury` never debited — **open** (the stock grows every cycle; `financeEngine.ts:344` taxes 10% of it).
- E87-06 office application fee burned on refusal — **open**; the fee table (`polityEngine.ts:273-441`) still deducts before the refusal path.
- E87-07 civic duty pay 5–10 DA vs licence 84–630 DA — **open, and worse in relative terms** against ~490 DA/cycle idle.
- E87-08 idle cycle pays +368 DA — **confirmed at scale**: 40 idle cycles pay +19,666 DA (E91-02).

### Overlap guard

This report does not price crime, vice, propaganda or substances. E91-01 is about the Treasury's own two buttons (`borrowImperial` / `transferToPersonal`), not a crime verb; `shadow` is noted only because the loop moves it. E91-05 is the macro read of the same Wave-90 ration mechanism seat 12 may read from the crime side. If seat 12 also flags the loan/embezzle bridge, implement W2-ECON-91-01 once, under whichever ID the lead ranks higher.

## Evidence inspected

| What | Source |
| :--- | :--- |
| Treasury, loans, embezzle, upkeep, cycle step | `src/game/financeEngine.ts:34-49, 73-108, 175-231, 232-252, 258-327, 326-362` |
| Fiscus UI and handler | `src/components/PolityView.tsx:1901-1950`, `src/App.tsx:3307-3320` |
| Stage derivation (seed is `vetting`) | `src/game/progressionGuide.ts:163-166`; probe `deriveProgressionStage(seed) === 'vetting'` |
| Autonomous polity payout | `src/game/polityEngine.ts:1841-1843, 1870, 1898, 1948-1950, 1961`; `stepAutonomousPolityManual` at `:1982`; `advanceGlobalCycle` at `src/game/strategyEngine.ts:4459, 4500-4501, 4530, 4535-4545` |
| Trade routes | `src/game/strategyEngine.ts:2651, 2656-2678, 2754-2756, 2799, 2923` |
| Census & tributum | `src/game/censusEngine.ts:49-115, 140-330, 340-454`; `src/game/financeEngine.ts:34-49` |
| Ration & grain | `src/game/slaveEconomyEngine.ts:15-23, 55-82, 357-414`; `src/game/wave90ReducedRationCost.test.ts:1-80` |
| Arena book | `src/game/arenaShow.ts:44-46, 840-855, 1713-1755`; `src/game/arenaWager.ts:42-46, 110-135` |
| Maintenance obligations | `src/game/maintenance.ts:43-74`; `src/game/benevolenceEngine.ts:38, 63, 98`; caller `src/game/strategyEngine.ts:4564` |
| Docs read | `docs/finance-engine.md:25, 44-56, 70-80, 121`, `docs/gameplay-complete-guide.md:83, 228, 528-541` |
| Probes (re-runnable) | `/tmp/wave91-econ/probe1.ts` … `probe5.ts`, run with `./node_modules/.bin/tsx` from the repo root |
| Prior trail | `docs/gamedev-team/wave-87/16-economist.md` (E87-01…08), `docs/gamedev-team/wave-91/00-wave-plan.md` |

Measured (seed profile: arbitrator / sentinel / aquila / silver_tongued; dinarii 460, amsTreasury 120, imperialTreasury 2,000, dominance 18, cycle 1, 21 agents, 1 route):

- **Idle `advanceGlobalCycle`, no clicks:** c2 828 (+368) · c3 1,489 (+661) · c6 3,420 (+638) · c11 5,870 (+253) · c21 10,629 (+408) · c41 20,126 (+504) · c61 29,388 (+510); ams 120→2,135→3,062; fiscus 2,000→3,952→6,372. One raw `stepAutonomousPolity(seed)`: dinarii +183, ams +17, dominance 18→20.
- **Loan/embezzle loop** (`borrowImperial(1000)` + 2×`transferToPersonal(500)` per round): dinarii 460 → 1,460 → 2,460 → … → 10,460 after 10 rounds; fiscus stays 2,000 every round; imperialDebt 10,000; ethics 18→2→−14→…→−100 by round 8 and −100 thereafter; shadow 10→70; after `stepImperialFinance` fiscus 2,002, imperialDebt 10,300, `debtCrisis: false`. `embezzleEthicsPenalty`: 500→8, 5,000→20, 100,000→81, 1e9→100. `investmentDominanceGain(100000)` = 100.
- **Census at cycle 5 after four idle cycles** (assessed 7,982, dinarii 2,782): honest → 7,982 declared, class 4, tributum 399, heat 0; low → 4,789, class 4, 239, heat 40; high → 11,973, class 5, 599, heat 17. Applied: honest dinarii 2,383 / fiscus 2,424; low 2,543 / 2,264; high 2,183 / 2,624.
- **Ration 10 cycles** (one slave, workRate 40, health 80): all_full → +40 DA and food 1000→990; all_reduced → +20 DA and food 1000; grain at 40/25 = 1.6 DA → net full 24 vs reduced 20.
- **Seed route:** stored gross 95 / tax 5 / net 90; `refreshTradeRoutes` → gross 74 / tax 4 / net 33 (totalNet 33, totalTax 4).
- **Seed stage** `deriveProgressionStage(seed)` = `vetting`, so `stage !== 'citizen'` (`PolityView.tsx:1902`) is true from the seed and the Treasury panel renders whenever PolityView is shown.

## Findings

Sev: P0 crash/data-loss/exploit · P1 breaks the primary loop · P2 real but recoverable or design debt.

| ID | Sev | Evidence `file:line` | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| E91-01 | **P0** | `financeEngine.ts:213-229` (`borrowImperial`: no stage gate, no cap, adds `amt` to both `imperialTreasury` and `imperialDebt`), `:270-294` (`transferToPersonal`), `:258-259` (penalty capped 100), `:326-362` (interest never debited to fiscus; `debtCrisis` from personalDebt only), `PolityView.tsx:1902, 1944, 1948`, `App.tsx:3313-3315`, `progressionGuide.ts:163-166` | **Unbounded money faucet from cycle 1.** Repro (measured): click Imperial Loan 1000, then Embezzle 500 twice; repeat. dinarii 460→10,460 in 10 rounds, fiscus net unchanged at 2,000, imperialDebt 10,000 with no crisis after `stepImperialFinance`, ethics floors at −100 by round 8 so rounds 9–10 cost nothing, shadow 10→70. The stolen money can be re-invested (`transferToImperial`) for +100 Dominance. Makes every office, corridor, licence and law price meaningless. `grep imperialDebt src/game` (non-test) hits only the seed, save normalisation, `playerRelevance.ts:194` and the PolityView readout | W2-ECON-91-01: seal the bridge — no embezzlement while `imperialDebt > 0`; credit limit `10 × amsTreasury − imperialDebt`; refuse embezzle once ethics ≤ a named floor; charge the interest to the fiscus; add a 10-round probe test |
| E91-02 | **P1** | `polityEngine.ts:1841-1843` (tax `max(3, round(reward·0.05))`, `dinariiGain += round(netReward·0.45)`), `:1948-1950`, `:1961`; `strategyEngine.ts:4459, 4500-4501, 4530, 4535-4545`; measured 40-cycle run | **The citizen tithe is the economy.** 40 idle cycles (no choices): dinarii 460→20,126 (+19,666), ams 120→2,135, fiscus 2,000→3,952. Reward share is 45% to the player and 5% to ams; trade route adds only 33 DA/cycle. By cycle 3 the click-free income (~500/cycle) exceeds every price in the game (offices 80–190, corridor 200, law 120, licence 84–630); Wave-87 E87-08 called this "+368 DA"; the 40-cycle measurement shows it compounds | Scale the 45% share with something the player does (office held, trade route through the city) or cap the subvention per cycle; or raise the big gates 10×. Runner-up W2-ECON-91-02 |
| E91-03 | **P1** | `maintenance.ts:43-74` (only `impTreasury -= costPerCycle`); `benevolenceEngine.ts:38, 63, 98` create all maintenance rows (10/freed slave, 25 open councils, 10/aid); debit sites for fiscus: `financeEngine.ts:232-252, 270-294`, `strategyEngine.ts:4564`; prices on dinarii: `strategyEngine.ts:2651, 3250`, `polityEngine.ts:273-441`, `civicInstruments.ts:113-140`; no `taxRate`/`taxPolicy` symbol anywhere | **The fiscus has no job and there is no tax lever.** Seed 2,000 DA; its only discretionary outflows are good-path upkeep (tens of DA) and repaying a loan that should never have been taken. Every player gate (office fee, corridor 200, law petition 120, tech licence 84–630) draws on dinarii. Taxes are automatic: 10% of the ams stock + dominance/10 (`financeEngine.ts:344`) and 5% of route gross; the player never chooses a rate, a base or an exemption. The "Imperial Treasury" is a number to steal, not a budget | Give the fiscus imperial-scale spending: route/corridor upkeep, office salaries drawn from it, or a public-works/tax-rate choice; route it through maintenance rows so the ledger shows who was paid |
| E91-04 | P2 | `censusEngine.ts:49-75, 140-330, 340-454`; measured cycle-5 docket | **Census: `low` is one free fraud, `high` buys nothing an office needs.** First `low`: saves 160 DA (399→239), stays class 4, heat 40 < audit threshold 50 — no consequence. Heat decays 10 per lustrum; a second low reaches 70 and is audited (fine `0.5×shortfall` capped 200, one class struck, +8 suspicion, possible seat vacated). `CENSUS_OFFICE_MIN_CLASS` tops out at class 4, so class 5 (8,000+) is required by no office: `high` only buys the class a few cycles early (declaring 11,973 at cycle 5) and its one-time +2 Dominance. `honest` is dominated on the first lustrum by 160 DA | Make the low-heat load hit threshold-adjacent (low heat cap ≥ 50 at a 0.6 declaration), or make class 5 the requirement for the highest offices; give `high` a visible privilege beyond +2 Dominance |
| E91-05 | P2 | `slaveEconomyEngine.ts:55-82, 357-414`; `wave90ReducedRationCost.test.ts`; measured 10-cycle probe | **Wave 90 is sound but the live choice is trivial.** Full net of grain 2.4 / 3.4 / 4.4 / 5.4 DA at pay 4/5/6/7 vs reduced 2 / 2 / 3 / 3: full is ≥0.4 DA/cycle better at every workRate while grain is buyable (40 DA buys 25, cap 10,000, no other grain sink). Idle slaves strictly prefer reduced → `idle_reduced` is the dominant policy and a working slave's `reduced` is strictly dominated except at granary 0 + purse < 40 DA. The 1 grain saved (1.6 DA) is always worth less than the halved pay | Add a real downside to full rations (grain scarcity: cap yields/harvest, spoilage) or a non-money benefit of reduced (fewer sick days is not enough); otherwise treat the policy as solved and say so in the guide |
| E91-06 | P2 | `strategyEngine.ts:2651-2678, 2754-2756, 2799, 2923`; measured seed route 95/5/90 vs refreshed 74/4/33 | **Carry-over E87-03 + E87-04 still open.** The seed route the player first sees quotes 90 net / 5 tax; the real route after `refreshTradeRoutes` pays 33 net / 4 tax — a 63 DA/cycle overstatement. The 50% upkeep is deducted from `net` but credited to no ledger row and no recipient (still a burn, but invisible). `docs/finance-engine.md:121`'s "net = max(0, gross − 5% tax − 50% upkeep)" matches the code; the seed does not | Build the seed route through `computeRouteEconomics` (or refresh before first render); add a compact ledger row for the upkeep or state in the guide that it burns |
| E91-07 | P2 | `arenaShow.ts:44-46` (`STAKES = [25,50,100,250]`, `OPEN_CAP = 4`), `:840-855` (`0.75 + enemyPower/housePower`, clamp 1.15–4.5); `arenaWager.ts:42-46` (`min 25, max 500, maxShare 0.25`, win odds 1.4–3.5) | **The arena book is too small to matter and overround at even power.** Max exposure is 4 tickets × 500 or 25% of purse; at equal power both sides quote 1.75 (implied 1.143 total → 14.3% overround if the bout is symmetric). By cycle 6 (3,420 DA) the 500 cap is 15% of the purse and a full win pays ~875 — less than two idle cycles. The book cannot be a sink or a force at any mid-game scale | Optional: scale the stake cap with the purse (or prestige) so the book bites; otherwise acknowledge it as a flavour market, not an economic lever |
| E91-08 | P2 | grep `livingCost`/`LIVING_COST`/`perCycle` cost → only Aether grid (`financeEngine.ts:111`) and slave grain (`slaveEconomyEngine.ts:357-414`); no household upkeep symbol; `docs/gameplay-complete-guide.md` has no recurring living line | **No personal living cost exists.** A 20,000 DA purse at cycle 41 pays nothing to live; the only recurring personal outflows are optional (maintenance) and grain for slaves. This is why the purse only ever climbs while no choice costs anything | If W2-ECON-91-01 lands, add one visible per-cycle household cost (e.g. 1% of style/standard, or a flat 25–100 DA by stage) so the idle income has a matched burn; declare it in the guide |

### Design read: which economic decisions are live

- **Live but broken:** embezzle vs invest (E91-01) — the only real risk/return trade in the Treasury, and it is a one-way faucet until sealed.
- **Weak:** census declaration (E91-04) — one free 160 DA fraud, then honest dominates; class 5 buys only +2 Dominance.
- **Solved:** ration policy (E91-05) — full for every working slave, reduced for every idle one (`idle_reduced`).
- **Dominated by the faucet:** corridor 200 DA returns 33 DA/cycle (break-even ~6 cycles), office fees 80–190, law 120, licences 84–630 — all cost less than 1.5 idle cycles by cycle 3, and 0.8 cycles at cycle 41.
- **Missing:** a tax rate, a fiscus budget choice, any recurring living cost, any sink that scales with wealth (E91-03, E91-08).
- **Decorative at scale:** the arena book, capped at 500/ticket and 25% of purse (E91-07).
- **After W2-ECON-91-01 lands:** the first ten cycles should again be a choice between an office fee and a corridor; until E91-02/E91-03 are touched, no later cycle will be.

### What would change the verdict (negative evidence)

- If the Treasury panel cannot be reached before a later stage, E91-01 drops from P0 to P1-engine-only. Seed stage was measured `vetting` and the guard read at `PolityView.tsx:1902`; no browser click was made.
- If `imperialDebt` has a consumer outside the `src/game` grep (a view built from a string template, a save migration elsewhere), the "debt is costless" leg weakens — but the 10-round dinarii result and the fiscus staying at 2,000 still stand.
- If the 45% citizen share is deliberate idle income and prices are meant to feel trivial, E91-02 is intent rather than defect; the recommendation to cap/scale it stays.
- If the arena's true win rate at equal power is far from 50%, the 14.3% overround in E91-07 is wrong; the cap-size point is unaffected.

## Wave-2 task

### W2-ECON-91-01 — Seal the Imperial Loan → Embezzle bridge and make the fiscus pay for its debt

- **Goal:** from the seed campaign no sequence of Treasury buttons turns state credit into personal dinarii; the ethics price of embezzlement never becomes free; borrowing is bounded by what the fiscus can plausibly service; and the interest on `imperialDebt` is actually debited from `imperialTreasury` (and `debtCrisis` sees imperial debt). After this task the 10-round probe from E91-01 must earn far less than the current 10,000 DA — ideally only what the honest fiscus holds, once.
- **Files:** `src/game/financeEngine.ts`; new `src/game/financeEngineFaucet.test.ts` (or `wave91FinanceFaucet.test.ts`); `src/game/financeEngine.test.ts` (update expectations only where the old behaviour was the leak); `src/components/PolityView.tsx` (disabled-reason copy for the two buttons only if the refusal is surfaced); `docs/finance-engine.md` (loan/embezzle/interest paragraph). No new screen, route, currency or save field unless strictly needed.
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/financeEngineFaucet.test.ts` passes and asserts:
    1. `borrowImperial(c, 1000)` from the seed is refused (or capped at the credit limit) once `imperialDebt + amt > IMPERIAL_CREDIT_RATIO × amsTreasury`; with the seed's amsTreasury 120 a named `IMPERIAL_CREDIT_RATIO` (≥ 5) leaves at most one 1,000 DA loan possible; a second `borrowImperial(c, 1000)` with no repayment returns `ok: false` and the same campaign state (or the same treasury/debt pair);
    2. `transferToPersonal` returns `ok: false` while `imperialDebt > 0` (the debt seal), so the E91-01 loop `[borrow 1000, embezzle 500 × 2]` repeated ten times ends with dinarii ≤ 460 and imperialTreasury unchanged net of the loan; the test also asserts a player cannot first repay and then embezzle more than the fiscus holds;
    3. once `ethicalScore <= EMBEZZLE_REFUSAL_ETHICS` (a named constant, e.g. −50), `transferToPersonal` refuses with a message and leaves state identical — no free zone after the floor; `embezzleEthicsPenalty` still rises with amount and never returns 0 for amount > 0;
    4. `stepImperialFinance` debits `round(imperialDebt × 0.03)` from `imperialTreasury` each cycle where the fiscus can cover it (a campaign with imperialDebt 1,000 ends one step ≥ 29 DA below the no-debt baseline), and `debtCrisis` becomes true for sustained imperial-only debt under the same rule that governs personal debt;
    5. `repayImperialDebt` still works for an honest borrower and no existing `financeEngine.test.ts` expectation about personal loans, tax or upkeep changes without a comment naming this task.
  - `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/polityEngine.test.ts src/game/wave87PolityFaucet.test.ts` passes.
  - `npm run lint` passes.
  - Manual/source check: `grep -n "IMPERIAL_CREDIT_RATIO\|EMBEZZLE_REFUSAL_ETHICS\|imperialDebt > 0" src/game/financeEngine.ts` shows the gate in `borrowImperial`/`transferToPersonal`, not only in the UI; `docs/finance-engine.md` describes the new loan cap, debt seal and interest debit.
- **Out of scope:** the passive citizen tithe / trade-route 45% share (E91-02, runner-up), tax-rate UI, census, ration policy, arena odds, maintenance costs, new assets or screens, LLM text. Do not raise the ethics penalty cap to a new number without the refusal gate — a capped penalty alone is still free past the floor.
- **Runner-up:** **W2-ECON-91-02** — cap or scale the 45% citizen subvention so that idle income no longer exceeds every price in the game (`polityEngine.ts:1841-1843`, `:1948-1950`; measured +19,666 DA over 40 idle cycles).

### Implementation sequence (suggested)

1. `financeEngine.ts`: add named constants `IMPERIAL_CREDIT_RATIO` and `EMBEZZLE_REFUSAL_ETHICS`; in `borrowImperial` refuse (`ok:false`, same state, message naming remaining credit) when `amt > max(0, IMPERIAL_CREDIT_RATIO × amsTreasury − imperialDebt)`.
2. `financeEngine.ts`: in `transferToPersonal` refuse when `imperialDebt > 0` (the debt seal) or `ethicalScore <= EMBEZZLE_REFUSAL_ETHICS`; keep the existing penalty formula for allowed calls.
3. `financeEngine.ts` `stepImperialFinance`: compute `interest = round(imperialDebt × 0.03)` after tax and upkeep, debit `min(imperialTreasury, interest)` from the fiscus, and let the crisis cycle count consider imperial debt as the brief decides (check `financeEngine.test.ts` expectations before extending `debtCrisis`).
4. `PolityView.tsx`: disable the two buttons with the engine's reason when refused — copy only, no new panel.
5. New `src/game/financeEngineFaucet.test.ts` with the five assertions in Acceptance; keep existing `financeEngine.test.ts`, `polityEngine.test.ts` and `wave87PolityFaucet.test.ts` green.
6. `docs/finance-engine.md`: one paragraph for the loan cap, debt seal, refusal floor and the interest debit; mention the refusals' wording beside the Treasury section of the guide if the UI copy changes.
7. Run the focused tests and `npm run lint`; record the probe output (dinarii after ten rounds) in the task output.

### Acceptance walkthrough (manual check after the W2 lands)

- Seed → `borrowImperial(seed, 1000)`: allowed only within the credit limit; a second loan without repayment is refused and leaves the state untouched.
- With `imperialDebt > 0`: `transferToPersonal(seed, 500)` returns `ok:false` and the same campaign; `repayImperialDebt` reduces debt and restores the fiscus to 2,000 after a 1,000 repayment.
- Repeat `embezzle 500` with debt 0: after ethics crosses the named floor the call refuses; total DA moved never exceeds the fiscus in hand and ethics never reaches −100 by embezzling.
- Hold imperialDebt 1,000 and step two cycles: the fiscus path is at least 59 DA below the no-debt baseline (30 + 30), while `tax`/`upkeep` stay as before.
- Ten rounds of `[borrow 1000, embezzle 500, embezzle 500]` end with dinarii 460 and the borrowed 1,000 still sitting in the fiscus (imperialTreasury 3,000 = 2,000 own + 1,000 debt) — the E91-01 headline number is gone.

## Confidence

**High** for E91-01, E91-02, E91-03 (cost side), E91-04, E91-05 and E91-06 seed numbers: each came from a `tsx` probe re-run this session on the current working tree and from source lines read directly. **Medium** for the claim that a normal player can reach the Treasury panel at the seed: `deriveProgressionStage(seed)` was measured as `vetting`, the panel guard `stage !== 'citizen'` was read at `PolityView.tsx:1902`, but no browser click was performed. **Medium/low** for E91-07's arena overround claim: odds formulas were read, but no bout was simulated to measure the true win rate. **Low/medium** for E91-08: absence of a symbol is negative evidence from a grep, not proof that no other code path charges a household cost.

| Claim | Confidence | Basis |
| --- | --- | --- |
| E91-01 loop numbers, penalty table, debt after step | high | `probe3.ts` run this session; financeEngine lines read |
| E91-02 40/60-cycle deltas | high | `probe4.ts`; payout lines read |
| E91-04 docket numbers | high | `probe4.ts`; censusEngine read |
| E91-05 ration arithmetic | high | `wave90ReducedRationCost.test.ts` read; constants checked |
| Panel reachable from seed | medium | stage measured; render guard read; no browser click |
| E91-07 overround | low/medium | formula read; no Monte Carlo |

`Unverified:`
- No `npm test`, `npm run build`, `npm run lint` or E2E was run — the seat brief forbids code/test/git writes and this review is read-only.
- No browser/UI click was performed; the loan/embezzle repro is at the engine level (`tsx`), with the UI call chain read in `PolityView.tsx:1944, 1948` and `App.tsx:3313-3315`.
- The arena book's true win probability was not simulated; the 14.3% overround assumes a symmetric bout.
- The claim "no living cost exists" is a grep plus a reading of the recurring-cost sites, not an exhaustive audit of every engine.
- The E91-03 "no tax lever" claim is a grep for `taxRate`/`taxPolicy` returning no source hit, not proof that no UI control mutates taxation indirectly.
- The `imperialDebt` consequence list comes from grep (only seed/save/display/interest), not from stepping a long debt history; pre-existing tests may depend on `debtCrisis` being personal-debt-only.
- Proposed test file names and commands are a plan for the implementer; they do not exist and were not executed.

Only file written is this report. No app/tests/git changes.
