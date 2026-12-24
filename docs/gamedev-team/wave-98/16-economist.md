# Wave 98 — Economist Review

Seat 16 · Economist (denarii, fiscus, wages, rents, prices, debt) · WAVE 98 consolidated doctrinal review — review only.

Snapshot read 2026-12-24 06:42–06:47 +01:00 (05:42–05:47Z) at HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0` (`e14e93d`, committed 2026-12-24 05:38:57 +0100). The tree was already dirty with Wave-97 repairs and peer streams; I changed nothing. Every number below was re-measured on this snapshot with three throwaway probes in `/tmp/wave98-econ/` unless a prior-wave figure is named. Read first: the task-68 brief, the `lex-gamedev-team` skill, this seat's Wave-91 report (`docs/gamedev-team/wave-91/16-economist.md`), and the Wave 92–97 LEARNINGS for what landed.

## Verdict

**CONDITIONAL PASS — the ledger arithmetic is now honest, but the economy still does not close.**

- **Sealed (E91-01, P0):** the loan → embezzlement bridge is closed at the engine boundary. Ten rounds end at dinarii 460, fiscus 3,000, imperialDebt 1,000 — not 10,460. Interest is debited; credit is 10× the AMS treasury less what is owed.
- **Open and now the top P1 (E91-02):** an untouched seed still gains **+19,666 dinarii over 40 idle cycles** (460 → 20,126; 29,388 by cycle 60). There is **no recurring personal cost** anywhere in the tick.
- **The catalogue is small next to the faucet:** all 11 technologies = 4,460 DA + 1,440 energy; all five power-plant tiers = 3,360 DA → **7,820 DA** for everything one-time in the game. That is under 17 idle cycles at the 40-cycle mean (492/cycle). Scarcity ends before the arena loop is reached.
- **Still open from Wave 91:** E91-03 the fiscus has no job (2,000 → 6,372 after 60 idle cycles, no player sink); E91-05 the ration decision is trivial (reduced rations strictly best for idlers); E91-06 the seed trade route is quoted stale (net 90 stored vs 33 after the first refresh); E91-08 no living cost.
- **New this wave:** E98-02 the Treasury & Loans panel never shows the post-Wave-92 rules (no credit, interest, upkeep or projected net; "Loan 1000" and "Embezzle 500" are never disabled, and the whole block is collapsed at seed). E98-05 licensing is still strictly cheaper than research for every follow-on (2,618 DA + 0 energy vs 3,740 DA + 1,290 energy), though Wave 20's root gate is intact.
- **What holds:** the Wave-92 seal, the 3%/cycle interest debit, the exported `imperialUpkeep` formula, the 50%-of-receipts + 0.2/Dominance + 1/route pricing, the honest post-Wave-90 ration arithmetic, and the Wave-20 root gate. Do not let the sink wave disturb any of them.
- **Direction:** keep the Wave-92 seal untouched. The next move is one named, deterministic personal sink (W2-ECON-98-01 below), not another sweep of loan logic. This is a tuning + wiring wave; no new system is needed.
- **Grade:** CONDITIONAL PASS — pass on the Wave-92 repairs and on arithmetic; fail on closure until a recurring personal cost exists and the ledger is shown to the player.

## Evidence inspected

- Task-68 brief; skill `lex-gamedev-team` (report contract: frozen headings, 150–250 lines, one W2 task, explicit Unverified list); `docs/gamedev-team/wave-91/16-economist.md`; LEARNINGS Waves 92–97.
- `src/game/financeEngine.ts` — `imperialCreditRemaining` (:228-230), `borrowImperial` (:237-262), `embezzleEthicsPenalty` / `transferToPersonal` (:302-347), `IMPERIAL_UPKEEP_*` constants and `imperialUpkeep` (:75-110), tick (:407-449).
- `src/game/strategyEngine.ts` — `advanceGlobalCycle` (:4588-4648), route refresh / `totalTax` (:2766-2796), route tax to AMS (:4630); `stepAutonomousPolity` in `src/game/polityEngine.ts`.
- `src/game/slaveEconomyEngine.ts` (:59-81, :104-120); `src/game/arenaPatronage.ts` (:31); `src/game/maintenance.ts` (:43-72); `src/game/diplomacyEngine.ts` (:217-222, `TECH_LICENSE_RATE`); `src/game/progressionGuide.ts` (:170-203); `src/game/censusEngine.ts` (:43).
- `src/components/PolityView.tsx` (:1901-1988); `src/components/WarTableView.tsx` (:251-254); `src/game/playerRelevance.ts` (:190-196); `src/App.tsx` (:3322-3345, the toast path for refused finance actions).
- Tests read, not edited: `financeEngine.test.ts` (15 cases; the interest case at :127), `financeEngineFaucet.test.ts` (5), `wave21RationPolicy.test.ts` (17), `wave90ReducedRationCost.test.ts` (2).
- Ran, green: `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/financeEngineFaucet.test.ts src/game/wave90ReducedRationCost.test.ts src/game/wave21RationPolicy.test.ts` → 4 files, 39 cases, 0 fail, 886 ms.
- Probes `/tmp/wave98-econ/probe3.ts`, `probe4.ts`, `probe5.ts`: seed credit/upkeep/tax, idle trace c1–c61, route before/after, licence vs research for all 8 follow-ons, embezzle and transfer sequences, progress-stage helper.
- Read-only shell commands only; no browser, no E2E, no repo writes. `git status --porcelain` shows only this untracked report from my seat.

Questions this seat asked, in order:
- Does the Wave-92 seal hold end to end? Checked by the loan → embezzle trace, the refusal strings and the interest CASES row.
- What does the personal purse pay every cycle? Checked by grepping costs across `src/game` and reading the tick, `maintenance.ts` and the upkeep block.
- What does the player actually see of the enforced ledger? Checked by reading the PolityView finance block, `playerRelevance.ts` and the App toast path.
- Are any two sinks out of line with each other? Checked licence vs research, embezzle vs imperial transfer, full vs reduced rations.
- Out of scope for inspection: `server.ts`, the LLM seams and the 3D components — nothing there prices the personal purse. Census, enacted-law fees, office fees and training were left at earlier reports' numbers.

### Ledger at a glance (measured on the seed profile)

| Purse / lever | Seed | Idle, c61 | Main inflow | Main outflow |
|---|---|---|---|---|
| Personal `dinarii` | 460 | 29,388 | autonomous-polity dividends (+183 in c2 alone); ~492/cycle mean over 40 cycles | one-time purchases only; no recurring cost |
| Imperial fiscus | 2,000 | 6,372 | tax `round(ams·0.1)+round(dom/10)` = 14 at seed, plus tribute | upkeep 12 at seed; interest 3%/cycle on debt |
| `amsTreasury` | 120 | 3,062 | 5% mission tax + route tax; 10%/cycle self-growth | nothing debits it |
| `imperialDebt` | 0 | 0 when idle | `borrowImperial` up to 10×AMS − debt = 1,200 at seed | 3%/cycle interest paid from the fiscus |
| Personal debt | 0 | 0 when idle | `borrowPersonal` 500 @ 5%/cycle | repay only |
| Household upkeep | — | — | — | **does not exist** |

- `dinarii`: 460 → 828 (c2) → 1,489 (c3) → 2,091 (c4) → 2,782 (c5) → 3,420 (c6) → 4,026 (c7) → 5,870 (c11) → 10,629 (c21) → 20,126 (c41) → 29,388 (c61).
- Fiscus: 2,000 → 2,003 → 2,008 → 2,015 → 2,025 → 2,037 → 2,051 … 6,372.
- AMS treasury: 120 → 141 → 197 → 238 → 290 → 336 → 381 … 3,062.
- Dominance: 18 → 18 → 18 → 20 → 22 → 22 → 24 … 59 at c41.
- Seed credit: `creditRemaining = 1,200`; tax at seed 14; `imperialUpkeep(seed, 14) = 12`; interest 0. `stepImperialFinance` alone moves the fiscus 2,000 → 2,002.
- Seed route: `{id:'route_med_south', grossYield:95, semanticTax:5, netYield:90}` → after one `advanceGlobalCycle` `{74,4,33}`.
- `stepAutonomousPolity(seed)` alone: dinarii +183, AMS treasury +17, fiscus 0, `polityTick` 1 → 2 (probe5), so the rest of the +368 in c2 comes from the other tick steps.

## Findings

| ID | Sev | Evidence | Impact | Recommended fix |
|---|---|---|---|---|
| E98-01 | **P1** | Idle trace above: +19,666 DA over 40 cycles at zero clicks; no `dinarii` deduction in `advanceGlobalCycle` (:4588-4648); no recurring personal cost in `src/game`; `maintenance.ts:43-72` charges the fiscus only. | Untouched player owns the whole tech + power tree in ~16 cycles; every later DA sink is under 2 cycles of income. E91-02/E91-08 open. | W2-ECON-98-01 below. |
| E98-02 | P2 | `PolityView.tsx:1901-1988`: buttons at :1949 / :1953 / :1955 / :1957 / :1958, none disabled; no credit / interest / upkeep text in the file outside the granary; panel closed at seed by `playerRelevance.ts:190-196`; hidden at `stage === 'citizen'` (`PolityView.tsx:1905`). | Player never sees credit 1,200, 3%/cycle interest, upkeep 12 or the projected net; second Loan click is refused by toast only. Screen still describes pre-Wave-92 rules. | Export a ledger selector and render it; disable with the engine's own message as visible text. |
| E98-03 | P2 | Seed route `{95,5,90}`; after one cycle `{74,4,33}`; `WarTableView.tsx:251-254` sums the stored `netYield`. | Only opening lane advertised at +90 while the engine computes +33 — 63 DA/cycle, 2.7× overstatement. E91-06 open. | Seed via `refreshTradeRoutes` or store 74/4/33; assert seed == post-refresh. |
| E98-04 | P2 | 4×`transferToPersonal(c,500)`: dinarii 460 → 2,460, fiscus 2,000 → 0, ethics 18 → −14; fifth call refused "Insufficient imperial funds."; no debt, so no seal. | 2,000 DA for −32 ethics once per save: costs ~3.3 idle cycles of income, buys ~4 cycles of purchases. Strictly dominant on turn 1. | Cap one take at ~25% of the fiscus, or add a dominance/credit consequence and state the price; otherwise document it as a deliberate break. |
| E98-05 | P2 | `TECH_LICENSE_RATE = 0.7`; with `aether_condenser` researched, licence `promethium_bloom` = −154 DA / 0 energy, research = −220 DA / −20 energy; all 8 follow-ons 2,618 DA vs 3,740 DA + 1,290 energy; root gate intact. | For every tier-2+ node research is never rational once an ally exists; energy stops mattering after the roots. | Optional tuning (not the W2 task): charge a share of the research energy cost, or one licence per ally per cycle; else document the alliance discount. |
| E98-06 | P3 | Fiscus 2,000 → 6,372 by c61; only mandatory outflows upkeep (12 at seed), maintenance obligations and interest; no tax-rate or spending lever; `imperialUpkeep` has no display consumer; census every 5 cycles. | The imperial treasury is a scoreboard, not a decision. E91-03 open. | After the ledger is shown, design one tax/spend lever in a W3 note; out of scope for Wave 2. |

### Finding details

**E98-01 (P1) — the idle faucet and the missing household bill.**
- Evidence: the c1–c61 idle trace above; `advanceGlobalCycle` at `strategyEngine.ts:4588-4648` never writes `dinarii`; grep for livingCost / personalUpkeep / rent across non-test `src/game` finds nothing real; `maintenance.ts:43-72` debits `imperialTreasury` only.
- Reproduction: `createInitialCampaign(PROFILE)` then call `advanceGlobalCycle` 40 times; nothing else. Result 20,126 DA. `stepAutonomousPolity` alone already pays +183 in c2 (probe5).
- Why P1: 7,820 DA (all 11 techs at 4,460 + 1,440 energy; all five plant tiers at 3,360) is the whole one-time catalogue, so by roughly cycle 13–16 the economy has no unaffordable object left. Every later sink is priced for a penniless aspirant: licence 154–630, corridor 200, grain 40, training 30.
- Fix: W2-ECON-98-01. A flat 300 DA/cycle or a flat base plus a Dominance/rank term both pass the stated invariants; see the task's acceptance numbers.

**E98-02 (P2) — the Treasury & Loans panel is still the pre-Wave-92 UI.**
- Evidence: `PolityView.tsx:1901-1988`. The block renders four balance cards then the buttons; none has `disabled`, `title` or explanatory copy. `grep -n 'credit\|interest\|upkeep' PolityView.tsx` matches only the granary section.
- Default visibility: `shouldShowFinancePanel` (`playerRelevance.ts:190-196`) is true only when `debtCrisis || personalDebt > 0 || imperialDebt > 0 || dinarii < 150`. The seed has 460 DA and no debt, so the block starts collapsed. It is also hidden while `stage === 'citizen'` (`PolityView.tsx:1905`), which is where a fresh graduate lands until Dominance ≥ 26, cycle ≥ 3 or rank ≥ 2.
- Refusal path: a second "Imperial Loan 1000" at seed is refused by `borrowImperial` with `The Imperium's credit is exhausted: only 1,200 DA remains (10× the AMS treasury less 0 DA owed).` — shown only as a toast (`App.tsx:3322-3345`). Nothing on the panel says 1,200, 3%, 12 or "net +2".
- Fix: one exported selector (credit remaining, interest this cycle, upkeep this cycle, projected net) rendered in the block, with the engine message mirrored as helper text and the same `disabled` predicate. A read-only ledger line should replace the `citizen` hide rather than removing the guard.

**E98-03 (P2) — the first route quotation is stale.**
- Evidence: probe print of `createInitialCampaign(PROFILE).tradeRoutes[0]` → `{id:'route_med_south', grossYield:95, semanticTax:5, netYield:90}`. After a single `advanceGlobalCycle` the same route is `{74,4,33}`. `WarTableView.tsx:251-254` sums `r.netYield` of active routes into what the player reads as income.
- Impact: the only opening corridor shows +90/cycle in War Table and Civic Instruments (`CivicInstrumentsPanel.tsx:278`) while the engine will pay +33. The understatement of the stored tax (5 vs 4) and net (90 vs 33) is E91-06, still open at HEAD.
- Fix: seed through the refresh helper, or store the refreshed numbers; pin seed == post-first-refresh in a CASES row. The seed-value change touches no other test if done in the seed factory.

**E98-04 (P2) — a one-time fiscus raid is still the best non-idle click.**
- Evidence: 4×`transferToPersonal(c, 500)` from seed: dinarii 460 → 2,460, `imperialTreasury` 2,000 → 0, `ethicalScore` 18 → −14 (penalty 8 per 500; `embezzleEthicsPenalty` gives 13 for a single 2,000), fifth call refused "Insufficient imperial funds."; the debt seal never applies because no debt exists. `transferToImperial(c, 500)` raises dominance 18 → 19.
- Impact: 2,000 DA is ~3.3 idle cycles of mean income and ~4 cycles' worth of purchases; −32 ethics buys the whole licence tree at seed prices. The fiscus then recovers at only +3/cycle, so the raid cannot be repeated but it permanently hollows the treasury. It is priced like a crime, yet a rational player takes it on turn 1.
- Fix: if tuned, cap a single take at ~25% of the fiscus, or add a dominance/credit consequence and name it in the confirmation; otherwise record it as a deliberate one-time break in the guide. Not part of W2-ECON-98-01.

**E98-05 (P2) — licensing dominates research for every tier-2+ technology.**
- Evidence: probe4 on seed with `vetting.completed = true` and `aether_condenser` researched: `exchangeTech(c,'mediterranean','promethium_bloom')` → ok, dinarii 5,000 → 4,846, energy 200 → 200; `researchTech(c,'promethium_bloom')` → dinarii 5,000 → 4,780, energy 200 → 140.
- Aggregate: `techLicenseOptions(seed)` = 0 before roots; after the 3 roots it returns 3 options totalling 644 DA (Promethium Bloom 154, Semantic Quarantine 224, Monstrum Forge 266). All 8 follow-ons licensed = 2,618 DA; researched = 3,740 DA + 1,290 energy. The saved 1,122 DA and 1,290 energy are large relative to seed income.
- What holds: `exchangeTech` refuses tier-1 roots (`… is a tier-1 root and must be researched domestically.`), missing prerequisites (`Requires … to be researched before licensing …`) and short funds (`Requires 154 DA to license tech.`); a licence adds `doctrineSpread` +3. Wave 20's gate is real.
- Fix: optional — charge a share of the research energy cost, or limit one licence per ally per cycle. If accepted as an alliance perk, state it in the guide. Not the W2 task.

**E98-06 (P3) — the fiscus has no job.**
- Evidence: 60 idle cycles take the fiscus 2,000 → 6,372; `imperialUpkeep` is exported but no component displays it; there is no tax-rate, budget or spending verb; `shouldShowFinancePanel` means most players never see the fiscus at all. Census is every 5 cycles (`censusEngine.ts:43`).
- Impact: the state purse cannot be steered, only raided once (E98-04). E91-03 stays open.
- Fix: ledger first (W2-ECON-98-02 surface), then a W3 design note for one tax/spend lever. Out of scope for Wave 2.

### What already holds at HEAD (do not refactor it away)

- **Loan → embezzle is sealed.** Ten rounds end 460 / 3,000 / 1,000 where Wave 91 measured 10,460. `borrowImperial` refuses above credit with `The Imperium's credit is exhausted: only 1,200 DA remains (10× the AMS treasury less 0 DA owed).`
- **Embezzle refusals are explicit.** `transferToPersonal` refuses while `imperialDebt > 0` (`The fiscus owes … DA in imperial debt. No embezzlement is permitted until the state ledger is settled.`) and at/below the −60 ethics floor (`Your Ethical Score (…) is at the floor of … Every hand in the fiscus is watched; embezzlement is refused.`).
- **Interest is real and pinned.** `financeEngine.test.ts:127`: "the fiscus pays round(1000 × 3%) = 30 DA interest, ending 30 DA below the debt-free baseline." One `stepImperialFinance` on the seed moves the fiscus 2,000 → 2,002 (tax 14 − upkeep 12).
- **Upkeep is formula-driven and exported.** `imperialUpkeep`: 50% of revenue + 0.2/Dominance + 25/occupation + 1/active route; +40 tribute per subjugated nation. All four constants are exported and read by the same function.
- **Route tax is routed correctly.** `strategyEngine.ts:4630` adds `totalTax` to `amsTreasury`, not the fiscus; the route refresh itself computes the honest 74 − 4 − 37 = 33 once it runs.
- **Ration arithmetic is honest after Wave 90** (`slaveEconomyEngine.ts:59-81`; grain 40 DA / 25 = 1.6 DA): worker on full rations 4 − 3.2 = +0.8; reduced 2 − 1.6 = +0.4; idle full −3.2 vs reduced 0. The 19 ration cases pass. `all_reduced` is a trap only for workers and `idle_reduced` is optimal for idlers — a design note (E91-05), not a bug.
- **The Wave-20 root gate holds:** no tier-1 root can be licensed; prerequisites and price are both checked; a licence raises `doctrineSpread` by 3. Patron payouts (40–90 DA, at most two season requests ⇒ ≤180/cycle) cannot fund the early game.
- **Focused suites are green:** 39 cases across the four finance/ration files, 0 fail. Nothing in this review asks for a change to those existing expectations beyond the new rows named in the task.

## Wave-2 task

### W2-ECON-98-01 — Charge the court: a recurring personal household upkeep

**Goal.** Make power cost money every cycle on the personal ledger. Export a deterministic, finite-safe `personalUpkeep(campaign): number` from `src/game/financeEngine.ts` (non-negative, integer DA) and charge it exactly once per `advanceGlobalCycle`, deducted from `dinarii` at the end of settlement with a floor of 0. It must never create personal or imperial debt, never touch the fiscus or AMS treasury, and never block the cycle. Calibrate its constants so an untouched seed still ends 40 cycles meaningfully poorer than today while never going broke: after 40 idle cycles from seed, `dinarii − 460 ≤ 9,833` (at most half of today's +19,666), and `dinarii ≥ 300` at every one of 60 idle cycles. A flat 300 DA/cycle meets both (c2 528, c41 8,126, c61 11,388); a flat base plus a Dominance or rank term is also acceptable if it passes the invariants. Surface the next charge in the Treasury & Loans block.

**Files (write scope).**
- `src/game/financeEngine.ts` — new exported constant(s) and `personalUpkeep` with a one-paragraph doc comment stating the formula and units.
- `src/game/strategyEngine.ts` — one call inside `advanceGlobalCycle`, after settlement and before the return; no other line in the tick changes.
- `src/game/financeEngine.test.ts` — new CASES rows for every acceptance bullet; touch no existing expectation except where the task explicitly changes it and say so in the row name.
- `src/components/PolityView.tsx` — one line in the Treasury & Loans block carrying `data-testid="polity-household-upkeep"`, number sourced from the same exported function.
- `docs/finance-engine.md` and `docs/gameplay-complete-guide.md` — one paragraph each: what is charged, when, how it is floored.
- `scripts/test-parity-manifest.json` — extend the `financeEngine.test.ts` row only to the new raw/lexical counts and case-name list; no other row loosened.
- No `README.md`, `LEARNINGS.md` or task-board edit from the implementer: the lead transcribes this section into the Wave-2 list.

**Acceptance.**
1. New `CASES` rows in `src/game/financeEngine.test.ts` prove, with exact numbers: `personalUpkeep(seed) > 0`; one `advanceGlobalCycle` on a campaign with `dinarii: 100_000` lowers `dinarii` by at least `personalUpkeep(campaign)` (the charge is applied, not just computed); 40 consecutive idle cycles from a seed end with `dinarii − 460 ≤ 9,833` and `dinarii ≥ 300` at every step of 60 cycles; campaigns with `dinarii: 0`, `dinarii: 50`, and a negative or non-finite `dinarii` never go negative and never change `personalDebt` or `imperialDebt` (charge floors at 0); the fiscus, AMS treasury, dominance and `polityTick` are unchanged by the deduction alone.
2. `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts` exits 0 with the new case count, and `./node_modules/.bin/tsx --test src/game/financeEngineFaucet.test.ts src/game/wave90ReducedRationCost.test.ts src/game/wave21RationPolicy.test.ts` still exits 0.
3. `npm run lint` exits 0; `node scripts/test-parity.mjs` prints `PARITY OK` with only the finance row changed; `npm test` reports 261 pass, 0 fail (same file count as HEAD — no new test file).
4. The wave report pastes a `/tmp` probe of the seed idle trace before vs after at cycles 2, 6, 11, 21, 41 and 61, plus one cycle showing the charge line items (tax, upkeep, interest, household, net).

**Out of scope.** No change to `borrowImperial`, `borrowPersonal`, `repayPersonal`, `transferToPersonal`, `transferToImperial`, `embezzleEthicsPenalty`, `imperialUpkeep`, `accrueInterest`, `IMPERIAL_CREDIT_RATIO`, the `debtCrisis` thresholds or the ethics floor; no new currency, screen, event, modal or save field (if the design needs one, stop and return it as a W3 note); no edits to arena, patron, licence, route or ration tuning; no E2E or browser run (engine tests plus one source-pinned UI line); do not touch the seed's `dinarii`, `amsTreasury`, `dominance` or starting values; do not edit any peer's Wave-98 report.

**Runner-up (if the sink is rejected on doctrine grounds).** **W2-ECON-98-02 — Treasury ledger truth.** Export `treasuryLedger(campaign)` from `financeEngine.ts` returning `{ creditRemaining, imperialInterestDue, imperialUpkeepDue, projectedNet }`; render those four numbers in the `PolityView.tsx` block (:1901-1988); disable "Loan 1000" / "Embezzle 500" when the engine would refuse and show the same sentence as visible helper text (not only as a toast); replace the `stage !== 'citizen'` hide with a read-only ledger line; and fix the seed route to store 74/4/33 (E98-03 rides along). Acceptance: a `financeEngine.test.ts` row pins the four numbers on the seed to 1,200 / 0 / 12 / +2; a source-pin row finds the four `data-testid`s in `PolityView.tsx`; `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts` exits 0; `node scripts/test-parity.mjs` is OK after extending that manifest row. It closes E98-02/E98-03 and makes E98-01 visible, but it does not itself close the 19,666 DA faucet — hence runner-up.

## Confidence

**High** for every measured number and quoted line above: the idle trace, credit cap, upkeep, licence prices, embezzle sequence and stage gate were re-measured on this snapshot by the three probes, and the four focused suites are green at HEAD. **Medium** for the systemic read: one seed profile, no human-play or persona simulation, and the "~16 idle cycles" figure is a ceiling against the full catalogue rather than a behavioural prediction. **Medium-low** for the tuning suggestions (flat 300 DA, 25% cap): arithmetic checks, but balance is a playtest question.

**Unverified**
- No browser, E2E or rendered-UI check: the Treasury & Loans markup and its default-collapsed state are read from source, not clicked (per the brief, no concurrent E2E). Toast rendering, button hit areas and mobile layout of the block are untested.
- The full `npm test` (18 files, 261 cases), `npm run build`, `npm run test:parity` and `npm run wave:check` were not re-run by this seat; only the four finance/ration suites (39 cases) were executed. Peers' Wave-98 reports quote the full-gate numbers.
- Not every dinarii mutation in the game was re-probed this wave: census collection, enacted-law fees, office application fees, arena wager EV, calling/season payouts and training costs are taken from earlier reports or read-only constants, not measured here.
- One seed profile only (`PROFILE` = arbitrator, aspirans, solitary, `silver_tongued`); other roles, office holdings and late-game saves were not traced.
- The licence probe used a synthetic `vetting.completed = true` on the seed and direct engine calls; no browser-level Tech purchase was exercised, so the panel's own enabling logic for licences is unverified.
- Save round-trip and legacy-save normalisation: no new save field is proposed and none was tested.
- The 300 DA flat-sink calibration assumes the idle payout holds its current shape for 60 cycles; a mid-run law or event that changes dividends (not simulated) would move the c61 figure.

Only file written is this report. No app/tests/git changes.
