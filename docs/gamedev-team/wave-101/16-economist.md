# Wave 101 — Economist Review

Seat 16 · Economist (denarii, fiscus, licences, fees, rations, debt) · Wave 101 consolidated review — read-only.

Snapshot read 2026-12-24 16:45–17:05 +01:00 at HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (`67a6d28`, committed 2026-12-24 08:04:55 +0100). The working tree was already dirty with peer streams before any read; I changed nothing. Every number below was re-measured on this snapshot with throwaway probes in `/tmp/wave101-econ/` (`probe-idle.ts`, `probe-prices.ts`, `probe-census.ts`, `probe-outlay3.ts`) unless a prior-wave figure is named. Read first: the task-96 brief, the `lex-gamedev-team` skill, this seat's Wave-98 report (`docs/gamedev-team/wave-98/16-economist.md`), the Wave-101 peer reports 04 / 08 / 10, and the Wave-92–100 LEARNINGS. "cN" below means N calls of `advanceGlobalCycle` on the seed profile (arbitrator / aspirans / solitary / `silver_tongued`); one cN is not one in-game `cycle` field value (c1 → `cycle` 2).

## Verdict

**PASS on W2-ECON-98-01 as specified. CONDITIONAL PASS on the closing question: the household purse now closes in real play, the state fiscus does not.**

- **The household charge is intact and was landed exactly as briefed.** `HOUSEHOLD_UPKEEP_PER_CYCLE = 300` (`src/game/financeEngine.ts:108`), `personalUpkeep` returns it flat for every campaign (:117), `chargePersonalUpkeep` floors at 0 and writes only `dinarii` (:128-135), and `advanceGlobalCycle` calls it **once**, last, at `src/game/strategyEngine.ts:4769` after the census and imperial settlement. Measured: seed 460 → c1 528 (gross +368, charge 300), c40 8,126, c61 11,388 (vs 20,126 / 29,388 in Wave 98); purse 0 / 50 / 299 → 68 / 118 / 367 with no debt; 44 focused finance + ration cases green, 0 fail.

- **The Wave-98 baseline and the new acceptance numbers are measured on a seed where the census never runs.** `stepCensus` returns the campaign untouched while `!campaign.vetting?.completed` (`src/game/censusEngine.ts:416`); the seed starts un-vetted (`src/game/strategyEngine.ts:499` → `src/game/polityEngine.ts:815-817`). A **playing** campaign has `vetting.completed = true`, and then a 5% *tributum* on the whole assessed household (purse + 25 seed beasts × 200 + plants 300 + active routes 200) is auto-closed as "honest" on silence every fifth cycle (`censusEngine.ts:426-428`, `src/game/financeEngine.ts:59-64`). Re-measured with vetting completed: c5 1,481 (levy on 7,348), c10 2,102, **c40 4,387 (not 8,126)**, c100 7,036, c300 9,614, and **flat ≈ 9,600–10,000 through c1,200** (c400 9,566; c600 9,667; c800 9,660; c1,000 9,979; c1,200 9,739). The census, not the flat 300, is the binding personal closer; the 300 charge matters early (it is 81% of the c1 gross of 368) and is a minority of the outflow once the levy is live (≈ 796 per lustrum at c300).

- **The treasury is now the last unbounded pocket — and it receives the census levy.** On the same vetted idle trace the fiscus goes 2,000 → 12,145 (c60) → 24,703 (c100) → **147,603 (c300) → 244,062 (c400) → 505,398 (c600) → 857,536 (c800) → 1,000,000 clamp at c870**, where it stays through c1,200. `closeCensus` pays the tributum straight into `imperialTreasury` (`censusEngine.ts:300-301`); there is no spending verb, no rate lever and the only bound is the integer clamp (`financeEngine.ts:458-462`). At c300 the state purse is 18.9× the whole one-time catalogue (7,820 DA) and can do nothing with it. E98-06 was P3; it is now the largest open gap (E101-01).

- **Time to the catalogue:** first cN with `dinarii ≥ 7,820` (all 11 technologies 4,460 DA + 1,440 energy, all five plant tiers 3,360 DA) is **c38 un-vetted, c109 vetted**. The charge moved the un-vetted date from c16 to c38; the census moves the real one to c109.

- **Still open, re-measured unchanged at HEAD:** E98-02 the Treasury & Loans panel still shows none of the post-Wave-92 ledger — the only added line is the household spend row, which a fresh citizen does not see (E101-03); E98-03 the seed route is still quoted 90 instead of 33 (E101-04); E98-05 licensing still dominates research for all 8 follow-ons (E101-05); E98-04 the one-shot fiscus raid is still 2,000 DA for −32 ethics (E101-06, now 6.7 cycles of the new upkeep). Ration arithmetic, the root gate, the upkeep formula, the interest debit and the loan→embezzle seal all still hold.

- **Grade:** **PASS** for the landed task (intact, tested, documented, visible in markup) / **CONDITIONAL PASS** on "closes as a sane economy": personal ledger closed by the census; state ledger open without bound.

## Evidence inspected

- Task-96 brief; skill `lex-gamedev-team` (frozen headings, 150–250 lines, one W2 task, explicit Unverified list); `docs/gamedev-team/wave-98/16-economist.md`; peer Wave-101 reports `04-eugenicist-doctrine.md`, `08-programmer.md`, `10-deepseek-harness.md`.

- `src/game/financeEngine.ts` — `censusTributum` (:59-64), `imperialUpkeep` (:88-98), `HOUSEHOLD_UPKEEP_PER_CYCLE` (:108), `personalUpkeep` (:117), `chargePersonalUpkeep` (:128-135), `imperialCreditRemaining` / `borrowImperial`, `embezzleEthicsPenalty` / `transferToPersonal`, `stepImperialFinance` (:444-486, clamp :458-462).

- `src/game/strategyEngine.ts` — seed route (:446-457), seed vetting (:499), `refreshTradeRoutes` (:2763), `advanceGlobalCycle` (:4588), charge call (:4769), corridor notice (:4772-4777).

- `src/game/censusEngine.ts` — `CENSUS_INTERVAL_CYCLES` (:43), `assessCensusWealth` (:100-121), `nextCensusCycle` (:145-147), `censusDue` (:150-154), `declarationMath` (:190+), `closeCensus` (:257-310, treasury write :300-301), `stepCensus` (:415-431).

- `src/game/polityEngine.ts` — `createInitialVettingState` (:815-817); `OFFICE_SWITCH_FEE` (:1427); `applicationFee` values (:273-784).

- `src/game/diplomacyEngine.ts` — `POWER_PLANT_TIERS` (:208), `TECH_LICENSE_RATE = 0.7` (:217), `techLicensePrice` (:220), `exchangeTech` (:327); 11 `TECHNOLOGIES`.

- `src/game/slaveEconomyEngine.ts` — `slaveIncome` / `slaveFoodCost` / `slaveFoodYield`; `SLAVE_GRAIN_PRICE = 40`, `SLAVE_GRAIN_BATCH = 25`.

- `src/components/PolityView.tsx` — Treasury & Loans block (:1912-1990): `stage !== 'citizen'` (:1912), `<details open={financeNeedsAttention}>` (:1913), `data-testid="polity-household-upkeep"` (:1941), buttons (:1951-1960); `playerRelevance.ts:190-197` `shouldShowFinancePanel`.

- `src/game/financeEngine.test.ts` — W2-ECON-98-01 rows (:414, :426, :442, :461, :487), 20 cases; `docs/finance-engine.md:43`; `docs/gameplay-complete-guide.md:83,85`; `LEARNINGS.md:390`.

- Ran, green: `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts src/game/financeEngineFaucet.test.ts src/game/wave90ReducedRationCost.test.ts src/game/wave21RationPolicy.test.ts` → 4 files, 44 cases, 0 fail, 866 ms. `ls src/game/*.test.ts | wc -l` = 262 files.

- Probes (read-only imports, no repo writes): `probe-idle.ts` seed idle trace c1–c300 (run to c1,200), `probe-prices.ts` catalogue / licence / embezzle / ration, `probe-census.ts` vetted idle trace to c300 plus duelWon+civis variant, `probe-outlay3.ts` stock-model calibration of a state outlay. No browser, no E2E, no `npm test`, no lint, no build.

## Findings

| ID | Sev | Evidence (file:line or measured) | Impact / repro | Recommended fix |
|---|---|---|---|---|
| E101-01 | **P2** | Vetted idle fiscus 2,000 → 12,145 (c60) → 147,603 (c300) → 857,536 (c800) → **1,000,000 clamp at c870** → 1,000,000 at c1,200. `closeCensus` pays the tributum into `imperialTreasury` (`censusEngine.ts:300-301`); clamp at `financeEngine.ts:458-462`; no spending verb / tax lever in the tick. | The state ledger has no stationary level: the personal closure now streams into an unbounded sink, and its only bound is a clamp. At c300 the fiscus is 18.9× the 7,820 DA catalogue. E98-06 open and now the top gap. | W2-ECON-101-01 below. |
| E101-02 | P2 | W2-ECON-98-01 acceptance rows, docs and LEARNINGS use the un-vetted seed, where `stepCensus` returns early (`censusEngine.ts:416`). Vetted: c10 2,102 (not 2,870), **c40 4,387 (not 8,126)**, c300 9,614, plateau ≈9,600–10,000 to c1,200. | The `−12,000 by c40` headline overstates the flat charge's role; the census is the real closer. `docs/finance-engine.md:43` and `docs/gameplay-complete-guide.md:85` quote untouched-seed c40/c61 as "the idle ledger" with no caveat, so a player sees 4,387 where the guide says 8,126. | Add one vetted-seed CASES row and say "pre-vetting seed" in both docs; no engine change. |
| E101-03 | P2 | `PolityView.tsx:1941` is the only added finance line; buttons :1951-1960 still lack `disabled`; no credit (1,200), 3% interest, upkeep (12), census tributum or projected net rendered; block hidden at `stage === 'citizen'` (:1912) and `shouldShowFinancePanel` (`playerRelevance.ts:190-197`) is false at the seed (460 DA). | The exact new graduate who pays 300 DA/cycle cannot see the charge, the census levy next due, or why "Loan 1000" refuses; the panel still describes pre-Wave-92 rules. E98-02 unchanged. | Carry W2-ECON-98-02 as runner-up. |
| E101-04 | P2 | Seed `route_med_south` `{95,5,90}` (`strategyEngine.ts:446-457`); after one `refreshTradeRoutes` / one advance `{74,4,33}`. | Only opening lane advertised at +90 while the engine pays +33 — 2.7× overstatement; 33/cycle repays the 200 DA corridor in ~6 cycles. E98-03 unchanged. | Seed via `refreshTradeRoutes`; assert seed == post-first-refresh. |
| E101-05 | P2 | `TECH_LICENSE_RATE 0.7` (`diplomacyEngine.ts:217`); 8 follow-ons licence 2,618 DA vs research 3,740 DA + 1,290 energy; `promethium_bloom` licence −154 DA / 0 E vs research −220 DA / −60 E. Root gate held: `exchangeTech('doctrinal_kernel')` refuses "… is a tier-1 root and must be researched domestically." | Research is never rational once a partner exists and energy stops mattering after the roots. E98-05 unchanged. | Optional tuning only; not the W2 task. |
| E101-06 | P2 | 4×`transferToPersonal(c,500)`: dinarii 460 → 2,460, fiscus 2,000 → 0, ethics 18 → −14 (−8 each); 5th refused "Insufficient imperial funds." Penalty curve 100→5, 200→6, 500→8, 1,000→10, 2,000→13. | 2,000 DA for −32 ethics, once per save — now 6.7 cycles of the 300 DA flat upkeep. Strictly dominant on turn 1. E98-04 unchanged. | Cap one take at ~25% of the fiscus or add a consequence; else document the break. |
| E101-07 | P3 | Flat 300 against a rising flow: 81% of the c1 gross (368) but only 63% of the c21–c40 mean gross (~475/cyc); un-vetted purse c300 53,869, c1,200 209,327, non-negative every cycle. | A flat charge cannot close a growing inflow; without the census the ledger still runs away. Not a spec defect (the 300 was deliberately flat) — but "it closes" is delivered by the census, not by W2-ECON-98-01. | State this in the guide (E101-02); add no further flat charges. |

### Finding details

**E101-01 (P2) — the fiscus is the last unbounded pocket, and the census now feeds it.**

- Repro: `c = {...createInitialCampaign(PROFILE), vetting: {...c.vetting, completed: true}}`, then 1,200× `advanceGlobalCycle`. `c.imperialTreasury`: 2,000 → 2,404 (c5) → 12,145 (c60) → 24,703 (c100) → 147,603 (c300) → 244,062 (c400) → 505,398 (c600) → 857,536 (c800) → 1,000,000 (c870 and after).

- Mechanism: `stepImperialFinance` adds `tax = round(ams·0.1) + round(dom/10)` + tribute − `imperialUpkeep`, then clamps to 1,000,000 (`financeEngine.ts:458-462`). `closeCensus` adds the tributum with the same clamp (`censusEngine.ts:300-301`). Nothing in the tick reads the treasury back into a sink (`grep imperialTreasury src/game/strategyEngine.ts` → only the seed literal at :412): the fiscus is a pure stock with inflow and no outflow beyond upkeep/interest.

- Calibration of an outlay (W2-ECON-101-01): the fiscus feeds nothing else, so with a proportional outlay `f' = f + inflow − r·f` on the measured 1,200-cycle inflow series the predicted fiscus is — r = 2%: 37,100 (c300) / 94,150 (c800) / 139,861 (c1,200); **r = 5%: 16,470 / 39,221 / 57,508**; r = 10%: 8,654 / 20,013 / 29,168. Raw: 147,603 / 857,536 / 1,000,000 (clamped at c870). These are a stock model (validated against the raw trace to the clamp to within ≈2 DA/cycle of recorded rounding), not an implemented run.

- Severity P2: the state hoard is not a personal-ledger runaway and no player is harmed by it; it is a closure gap on the ledger the census makes central. If the lead reads "sane economy" as household-only, this is P3 as in Wave 98; the number that moved it is the census tributum now landing there.

**E101-02 (P2) — the census, not the flat 300, is what closes the household; the tests and docs do not say so.**

- `stepCensus` (`censusEngine.ts:415-431`) returns early unless `campaign.vetting?.completed`; once true it audits, then `if (num(state.cycle) > scheduled) closeCensus(state, 'honest', scheduled)`. `scheduled = lastCensusCycle + 5` (:145-147). At c5 (campaign `cycle` 6) the first levy lands: assessed 7,348 (purse + 25 beasts × 200 + 1 route × 200 + plants), class 4, tributum 367 → purse 1,481 instead of 1,920; fiscus 2,404. At c10: declared 8,002, 400; at c300 declared 15,910, ≈796 per lustrum.

- Consequence: the post-vetting idle purse is a plateau (c400 9,566; c600 9,667; c800 9,660; c1,000 9,979; c1,200 9,739 — equilibrium when 1%/cycle × assessed wealth ≈ the ~170 DA/cycle net inflow, i.e. ≈17k total assessed). The un-vetted seed (the acceptance trace) has no levy and keeps drifting: c300 53,869, c1,200 209,327.

- Docs: `docs/finance-engine.md:43` and `docs/gameplay-complete-guide.md:83,85` say "the untouched seed" — true, but they call it "the idle ledger"; the guide's c40 8,126 and c61 11,388 are the pre-vetting numbers. One sentence ("this trace is the pre-vetting seed; after the Trial the census levies 5% of assessed wealth every five cycles") and one vetted CASES row (c40 ≈ 4,387) would make the acceptance honest.

- Not a defect in the charge: the flat-300 spec was met exactly (`financeEngine.test.ts:414-511`). P2 because the wave's central claim "the idle economy no longer runaway-grows" is only true by way of a different, unmentioned engine.

**E101-03 (P2) — the charge is on the ledger, not on the screen a new graduate sees.**

- `PolityView.tsx:1912` wraps the whole Treasury & Loans block in `stage !== 'citizen'`; a fresh graduate is `citizen` until Dominance ≥ 26 / cycle ≥ 3 / rank ≥ 2 (Wave-98 evidence). `shouldShowFinancePanel` (`playerRelevance.ts:190-197`) is `debtCrisis || personalDebt > 0 || imperialDebt > 0 || dinarii < 150`: seed 460 DA, no debt → closed. `financeNeedsAttention` (`PolityView.tsx:601`, `:1913`) opens it only then.

- Still no credit/interest/upkeep/census copy and no `disabled` on the four buttons (:1951-1960); the engine refusals still surface only as toasts. The Wave-98 W2-ECON-98-02 proposal (ledger selector + disabled + visible messages) was never landed; E98-02 is unchanged apart from the new upkeep row.

**E101-04, E101-05, E101-06 — re-probed, unchanged.**

- Route: seed `{grossYield 95, semanticTax 5, netYield 90}`, post-refresh `{74,4,33}`, stored unchanged after one `advanceGlobalCycle`. `WarTableView` sums stored `netYield` (Wave-98 anchor :251-254).

- Licence: all 8 follow-ons licence 2,618 DA vs research 3,740 DA + 1,290 E; `promethium_bloom` with `aether_condenser` owned: licence 5,000→4,846, energy 200→200; research 5,000→4,780, energy 200→140. Refusals verified: root "Doctrinal Kernel is a tier-1 root and must be researched domestically."; missing prereq "Requires Void Capacitor to be researched before licensing Quantum Gate."

- Embezzle: 4×500 → dinarii 460 → 2,460, fiscus 2,000 → 0, ethics 18 → −14; 5th "Insufficient imperial funds." Credit 1,200, tax 14, `imperialUpkeep(seed, 14) = 12`, `stepImperialFinance(seed)` fiscus 2,002.

### What already holds at HEAD (do not refactor it away)

- **W2-ECON-98-01 exactly as accepted:** flat 300 (`HOUSEHOLD_UPKEEP_PER_CYCLE`, `financeEngine.ts:108`), `personalUpkeep` campaign-independent (:117), one tail call at `strategyEngine.ts:4769` after `evaluateSuspicion(...stepCensus...)`, floor 0, only `dinarii` written, no debt, no fiscus/AMS/dominance/polityTick write. Seed 460 → 528 at c1 (gross 368 − 300); 40 idle cycles → 8,126; 60 → 11,388; min 460; 0 / 50 / 299 → 68 / 118 / 367. 20 cases in `financeEngine.test.ts`.

- **Census is deterministic and auto-closed on silence** (`stepCensus`), assessed wealth excludes the fiscus (`assessCensusWealth` :100-121), and the vetted plateau ≈ 9,600–10,000 is reproducible with any office (duelWon + civis: c40 4,352, c60 5,146, c100 7,050).

- **Ration arithmetic:** grain 40 DA / 25 = 1.6 DA. Worker full: income 4, food 2, yield 1 → net +0.80; worker reduced: 2, 1, 1 → +0.40; idle full: 0, 1 → −1.60; idle reduced: 0, 0 → 0.00. `idle_reduced` remains optimal for idlers — a design note, not a bug.

- **Fees are sane relative to income:** `TRADE_ROUTE_COST 200` (`strategyEngine.ts:2681`, repaid by the 33/cycle route in ~6 cycles), `LAW_PETITION_FEE 120` (:3280), `OFFICE_SWITCH_FEE 50` (`polityEngine.ts:1427`), office `applicationFee` 0–260 (`polityEngine.ts:273-784`) — 0.3–1.5 post-vetting cycles of ~170 DA/cycle net. No fee was found that outruns the census.

- **Loan → embezzle seal, 3% imperial interest debit, the exported `imperialUpkeep` formula (50% of receipts + 0.2/Dominance + 25/occupation + 40 tribute + 1/route), the Wave-20 root gate, and the Wave-92 loan cap** are all unchanged and re-verified above. The W2 task must not disturb them.

- **Focused suites green:** 44 cases across the four finance/ration files, 0 fail. (The Wave-101 programmer seat reports 3 unrelated red files in the full 262-file fleet — asset/cast rig drift; none is a finance/ration file.)

## Wave-2 task

### W2-ECON-101-01 — Let the fiscus pay its way: a proportional imperial outlay that closes the state ledger

**Goal.** With W2-ECON-98-01 landed, the personal purse closes (through the census); the state fiscus is now the last unbounded pocket and also receives the census tributum. Add one deterministic, finite-safe, integer state outlay tied to the treasury stock so a vetted idle campaign reaches a bounded treasury instead of the 1,000,000 clamp. Export from `src/game/financeEngine.ts`:

`export const IMPERIAL_OUTLAY_RATE = 0.05;`
`export function imperialOutlay(campaign: CampaignState): number` — `round(0.05 × imperialTreasury)` floored at 0 and capped at the treasury, non-finite → 0;
`export function chargeImperialOutlay(campaign: CampaignState): CampaignState` — subtract `imperialOutlay` from `imperialTreasury` with floor 0; write only `imperialTreasury`; return the same object when nothing changes.

Call it exactly once per `advanceGlobalCycle`, at the tail next to `chargePersonalUpkeep` (`src/game/strategyEngine.ts:4769`), after the census and imperial settlement. Never create debt, never touch `amsTreasury`, `dinarii`, `dominance`, `polityTick`, `imperialDebt`, `personalDebt` or the household charge, never block the cycle.

**Files (write scope).**

- `src/game/financeEngine.ts` — the constant, `imperialOutlay`, `chargeImperialOutlay` with a doc comment stating the formula, rounding and floor.

- `src/game/strategyEngine.ts` — one call at the tail of `advanceGlobalCycle` beside the household charge; no other tick line changes.

- `src/game/financeEngine.test.ts` — new CASES rows for every acceptance bullet; do not loosen existing W2-ECON-98-01 rows.

- `src/components/PolityView.tsx` — one ledger line in Treasury & Loans carrying `data-testid="polity-imperial-outlay"` and the number from `imperialOutlay` (text `Imperial Outlay 100 DA/cycle` at the seed).

- `docs/finance-engine.md` and `docs/gameplay-complete-guide.md` — one paragraph each with the rate, the floor and the measured trace.

- `scripts/test-parity-manifest.json` — extend only the `financeEngine.test.ts` row (raw/lexical counts and case-name list).

**Acceptance.**
1. New `CASES` rows in `src/game/financeEngine.test.ts` with exact numbers: `imperialOutlay(seed) = 100`; a campaign with `imperialTreasury: 100_000` loses 5,000 in one `advanceGlobalCycle`; treasury `0`, `1`, `NaN`, `−50` → never negative, never debt; the deduction alone leaves `amsTreasury`, `dinarii`, `dominance`, `polityTick`, `personalDebt`, `imperialDebt` and the household charge unchanged; the charge is applied once per cycle. Exact numbers for every row, not `>= 0` alone.
2. Vetted idle probe (`{...createInitialCampaign(PROFILE), vetting: {...c.vetting, completed: true}}`, 1,200 × `advanceGlobalCycle`): `imperialTreasury` stays **below 70,000** at c1,200 and **never reaches 1,000,000** in any of the 1,200 cycles (stock model with r = 5%: 16,470 at c300, 39,221 at c800, 57,508 at c1,200; raw: 147,603 / 857,536 / 1,000,000 at c870). The report pastes c300 / c800 / c1,200 and the first cycle ≥ 60,000.
3. `./node_modules/.bin/tsx --test src/game/financeEngine.test.ts` exits 0 with the new case count; `./node_modules/.bin/tsx --test src/game/financeEngineFaucet.test.ts src/game/wave90ReducedRationCost.test.ts src/game/wave21RationPolicy.test.ts` still exits 0; `npm run lint` exits 0; `node scripts/test-parity.mjs` reports OK with only the finance row changed.

**Out of scope.** No change to `personalUpkeep`, `chargePersonalUpkeep`, `HOUSEHOLD_UPKEEP_PER_CYCLE`, census rates / cadence / auto-close (`censusEngine.ts`), `imperialUpkeep`, `IMPERIAL_*` constants, interest, credit cap, embezzle, rations, licence pricing, the seed values, or the new Wave-100 cast assets; no new currency, screen, modal, event or save field; no E2E/browser run; no edit to any peer's Wave-101 report. The outlay is a burn (the state consumes it) — do not pay it back to the player without a separate design note.

**Runner-up (if the outlay is rejected on doctrine grounds).** **W2-ECON-101-02 — The visible household ledger.** Carry W2-ECON-98-02: export one `treasuryLedger(campaign)` returning `{ creditRemaining, imperialInterestDue, imperialUpkeepDue, censusTributumDue, householdUpkeepDue, projectedNet }`; render those on the Treasury & Loans block (`PolityView.tsx:1912-1990`), remove the `stage !== 'citizen'` hide in favour of a read-only ledger line, open the `<details>` when the household charge or a census docket is live; mirror the engine refusal text on the four buttons instead of toast-only; fix the seed route to 74/4/33 (E101-04); and add the vetted-seed CASES row (c40 4,387) plus the "pre-vetting seed" caveat in the two docs (E101-02). Acceptance: a `financeEngine.test.ts` row pins the six seed numbers (1,200 / 0 / 12 / 0 / 300 / +2), a source-pin row finds the new `data-testid`s, the four focused suites stay green, and `node scripts/test-parity.mjs` is OK after extending that manifest row. It closes E101-02 / E101-03 / E101-04 but leaves the fiscus unbounded — hence runner-up.

## Confidence

**High** for every measured number and quoted line above: the seed idle trace, the vetted idle trace, the census levy, the fiscus series, the licence/ration/embezzle arithmetic and the test anchors were re-measured at HEAD by the four probes, and the four focused suites are green. **Medium** for the "equilibrium ≈ 17k assessed" read and the c1,200 plateau: one seed profile, no random events, no human play. **Medium-low** for the outlay calibration (2% / 5% / 10%): a stock model on measured inflows (validated to the clamp within ≈2 DA/cycle of rounding), not an implemented run, and the rate is a tuning choice.

**Unverified**

- No browser, E2E or rendered-UI check: the Treasury & Loans markup, its `stage === 'citizen'` hide, the collapsed `<details>` and the toast path are read from source, never clicked. Whether a real player ever sees `polity-household-upkeep` is inferred from `shouldShowFinancePanel`, not observed.

- The full `npm test` fleet (262 files), `npm run lint`, `npm run build`, test parity, `npm run wave:check` and the three red asset/cast files were not run by this seat; only the four finance/ration suites (44 cases) were executed. The full-fleet facts above are quoted from the Wave-101 programmer seat.

- Other profiles, vetted offices beyond `civis`, competing/leading paths (low/high census declarations, audits, events, laws), human-play behaviour, save round-trips and legacy-save normalisation were not traced. The c1,200 trace is `advanceGlobalCycle` only, no other action.

- The state outlay is not implemented: its r = 2% / 5% / 10% numbers and the "≈2 DA/cycle" drift bound come from a one-line stock model over the measured inflow series (`probe-outlay3.ts`), not from a patched engine run. Any exact c300/c800/c1,200 pin in a future test must be re-measured after implementation.

- Not re-probed this wave: arena wager EV, training costs, patron/season payouts, law-enactment fees beyond the constants, and the `imperialUpkeep` reaction to occupations/tributes (idle trace has no subjugated nations); those stand on earlier reports. Occupied-nation tribute and conquest costs are outside this trace.

- The seed's 25 beasts are counted at the census valuation of 200 DA each (5,000 DA) and are the largest single term in the first assessed wealth (5,660 before the purse grows); I did not verify the beast-count design intent.

Only file written is this report. No app/tests/git changes.
