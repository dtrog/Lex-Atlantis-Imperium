# Wave 201 — Economist (+ crime economics) Review

## Verdict

Trade, licences, fees, rations and the personal purse close as a sane economy: every one has
a tested guard, a bounded sink, or both. Trade corridors cost 200 DA to open, pay a 5 % semantic
tax, a 50 % upkeep and 10 %/lane saturation with net floored at zero
(src/game/strategyEngine.ts:2689–2724), and war plus chokepoint closure severs lanes in the same
cycle (src/game/corridorLedger.ts). Tech licences are a genuine sink — 70 % of the research price,
allied-only, stage-gated, tier-1 roots research-only and prerequisite-enforced
(src/game/diplomacyEngine.ts:217–381). Office filing and switch fees are charged once and debited
(src/game/polityEngine.ts:1386–1387, 1629, 1480–1491); the census tributum is carried from purse to
fiscus with an audited shortfall-to-debt path (src/game/censusEngine.ts:203–207, 253–288); slave
rations close through a 2× income divisor on reduced rations and a granary ledger that starves the
roster on shortage (src/game/slaveEconomyEngine.ts:67, 360–400).

Crime now mostly closes too: manipulate, pickpocket and extort debit the victim's own purse and are
hard-gated once per citizen per cycle (src/game/lifeSimEngine.ts:580, 642, 681, 774). But the economy
is not fully sane yet. A street brawl still mints 65 DA per click with no cooldown and no victim-purse
debit (P1). The AMS treasury is a one-way accumulator with no sink, so the imperial-credit ceiling
(10 × amsTreasury) compounds without bound (P2). And because victim purses refill from mission
rewards, coercion remains a renewable faucet whose reputation costs saturate at the −100 floor (P2).

Grade: conditional pass — close the brawl faucet before calling crime economics closed, and give
the AMS ledger a drain.

## Evidence inspected

- Read src/game/financeEngine.ts in full (487 lines). Constants: PERSONAL_INTEREST=0.05,
  IMPERIAL_INTEREST=0.03, DEBT_CRISIS_THRESHOLD=400, IMPERIAL_CREDIT_RATIO=10,
  EMBEZZLE_REFUSAL_ETHICS=-60, CENSUS_TRIBUTUM_RATE=0.05, CENSUS_CAPITIS=15
  (src/game/financeEngine.ts:49–51).
- personalUpkeep returns a flat 300 and chargePersonalUpkeep floors the purse at 0
  (src/game/financeEngine.ts:117–136); advanceGlobalCycle calls it each cycle
  (src/game/strategyEngine.ts:4852).
- stepImperialFinance closes the fiscus: tax = round(amsTreasury·0.1) + round(dominance/10), plus
  tribute, minus 50 %-share upkeep and interest, clamped to 1,000,000 (src/game/financeEngine.ts:434–486).
- imperialCreditRemaining = 10 × amsTreasury − imperialDebt (src/game/financeEngine.ts:263–266);
  embezzlement is refused at or below the ethics floor −60 and sealed while imperial debt stands
  (src/game/financeEngine.ts:320–356).
- Read src/game/strategyEngine.ts trade block. TRADE_ROUTE_COST=200, TRADE_ROUTE_TAX_RATE=0.05,
  TRADE_ROUTE_UPKEEP_RATE=0.5, TRADE_ROUTE_SATURATION=0.1 (src/game/strategyEngine.ts:2689–2695).
- computeRouteEconomics: saturation = 1/(1+(fleet−1)·0.1); semanticTax = max(1, round(gross·0.05));
  upkeep = round(gross·0.5); net = max(0, saturatedGross − semanticTax − upkeep) — a corridor can
  never become a money pit (src/game/strategyEngine.ts:2703–2724).
- advanceGlobalCycle wires the economic chain stepCorridors → refreshTradeRoutes → stepOperatives(
  stepLegioHunger(stepImperialFinance(stepSlaveEconomy(decayAetherHoarding(chargeAetherUpkeep(
  accrueEnergy(stepAutonomousPolity))))))) then chargePersonalUpkeep (src/game/strategyEngine.ts:4652–4860);
  amsTreasury += totalTax at src/game/strategyEngine.ts:4694.
- Read src/game/corridorLedger.ts in full (~340 lines): CORRIDOR_CLOSURE_CYCLES=3,
  CORRIDOR_CLOSURE_CHANCE=0.4, NAVAL_GARRISON_MIN=3, CORRIDOR_THREAT_PER_CLOSURE=6,
  OVERLAND_YIELD_MULTIPLIER=0.65 (src/game/corridorLedger.ts). stepCorridors is seeded and
  deterministic (mulberry32); isRouteClosedByCorridor severs any lane transiting a closed chokepoint.
- Read src/game/diplomacyEngine.ts: TECH_LICENSE_RATE=0.7 (src/game/diplomacyEngine.ts:217);
  POWER_PLANT_TIERS cost 180/320/560/900/1400 DA (:208–213); exchangeTech is allied-only,
  stage-gated, tier-1 roots research-only and prerequisite-enforced, priced at 70 % of research cost
  (:327–381).
- Read src/game/polityEngine.ts office/fee surface: applicationFee 0–260 across DOCTRINAL_OFFICES;
  OFFICE_SWITCH_FEE=50 (:1429) charged at :1480–1491; office application fee debited at :1629;
  agent mission income round(netReward·0.55) at :1900.
- Read src/game/censusEngine.ts: declarationMath computes tributum = censusTributum(declared, class),
  paid = min(purse, tributum), with a high declaration shortfall rolling into personalDebt
  (:203–207); applyCensusDeclaration carries the tributum from purse to fiscus (:253–288).
- Read src/game/slaveEconomyEngine.ts in full: SLAVE_REDUCED_RATION_INCOME_DIVISOR=2 (:67);
  slaveIncome/slaveFoodCost/slaveFoodYield (:74–108); stepSlaveEconomy pays income into the purse,
  draws food from the granary, and starves the roster proportional to the shortfall (:360–400).
- Read src/game/lifeSimEngine.ts crime verbs. manipulate guard :580, purse cap 55 (:587),
  +55 DA (:602), +1 ethical debt cap 30 (:610); pickpocket guard :642, loot cap 80, fail fine
  min(dinarii,45); extort guard :681, tribute cap 115 (:696), deterministic success; write-back
  debits the victim: dinarii: Math.max(0, a.dinarii − coercedTake) (:774).
- Read the brawl branch src/game/lifeSimEngine.ts:618–640: enemyMight 48/68 (:623), deterministic
  power ≥ enemyMight (:626), winnings=65 (:627), nextDinarii += winnings (:628) — no guard, no purse
  debit. stealMarketItem success/fine at :919–990.
- Read src/game/titheEngine.ts in full (47 lines): PRAGMATIC_TITHE_RATE=0.4; pragmaticTithe debits
  the purse and clamps ethicalScore −100..100.
- grep 'amsTreasury' across src/game/*.ts: every site is a read or an addition, no subtraction exists.
  Reads: src/game/financeEngine.ts:266 (credit base), :447–449 (tax base), :470 (written back
  unchanged). Additions: src/game/strategyEngine.ts:4694 (+totalTax), :1073 (+150), :1240
  (+effect.amount); src/game/civicRolesEngine.ts:265; src/game/swarmEngine.ts:1149, 1408;
  src/game/polityEngine.ts:1951; src/game/authorityLifeEngine.ts:110 (+5);
  src/game/worldArchitect.ts:364 (+gain·0.25).
- Executed: ./node_modules/.bin/tsx --test src/game/financeEngine.test.ts
  src/game/corridorLedger.test.ts src/game/lifeSimEngine.test.ts → tests 3, pass 3, fail 0,
  exit 0 (17 + 20 + 47 = 84 cases).

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
|----|----------|----------|----------------|-----------------|
| F1 | P1 | src/game/lifeSimEngine.ts:618–640 (brawl): winnings=65 (:627) then nextDinarii += winnings (:628); no lastCoercedCycle guard; coercedTake stays 0 so the victim's purse is never debited (write-back :774). Deterministic power ≥ enemyMight (:626), enemyMight 48/68 (:623). | A player past the stat threshold farms +65 DA per click with no cooldown. The only consequences are −12 ethics and −18/−14 affinity, both floored at −100, so after ~9 wins the meters sit at the floor and the faucet runs forever. Breaks the primary DA loop. Repro: set might/brawling so power ≥ 48, brawl a non-gladiator citizen twice in one cycle — both pay 65 DA. | Mint winnings from the victim's purse (coercedTake = min(65, agent.dinarii)) and add the same once-per-citizen-per-cycle guard used by manipulate (:580); refuse a broke victim before any ethics/affinity write. |
| F2 | P2 | src/game/financeEngine.ts:447–449 reads amsTreasury as the tax base; :470 writes it back unchanged; grep shows no subtraction anywhere in src/game (only the additions listed in Evidence inspected). | The AMS treasury grows monotonically (semantic tax + dictates + swarm + civic dividends + authority gifts) and is never spent. Because imperialCreditRemaining = 10 × amsTreasury − imperialDebt (src/game/financeEngine.ts:263–266), the imperial-credit ceiling compounds without bound while the fiscus and purse both close. Not directly exploitable for personal DA (embezzlement is sealed while imperialDebt > 0), but the ledger named 'treasury' does not close. | Make the §A.7 semantic tax draw the 5 % *from* amsTreasury (or add an AMS-side upkeep/drain each cycle), so the tax base and credit ceiling cannot compound forever. |
| F3 | P2 | src/game/polityEngine.ts:1900 credits agent.dinarii + round(netReward·0.55) on agent mission completion, so emptied victims refill. The coercion guards and purse debits are real (src/game/lifeSimEngine.ts:580, 642, 681, 774). | Once-per-cycle coercion is bounded in the short term, but over many cycles extortion yields up to n_citizens × 115 DA/cycle while ethics, affinity, shadow and tyranny all sit at their ±100 floors — the reputation costs stop biting and crime still pays forever. | Add a hard consequence at the alignment floor (an Infamia/exile brand after N coercions, diminishing returns per citizen, or crime feeding opposition/debt-crisis rather than only alignment meters). |

Severity rationale: F1 is P1 because it is an unbounded, deterministic DA mint with no cooldown and
no source, matching the wave-98 household-upkeep class of exploit that previously got P1 treatment.
F2 and F3 are P2 because the fiscus and the personal purse still close, and both loops are slow or
gated by an already-correct once-per-cycle debit — they degrade long-run sanity rather than break
the primary loop today.

Already strong (keep):

- Coercion is a real debit, not a mint: manipulate/pickpocket/extort take from the victim's purse
  (caps 55/80/115) and are hard-gated once per citizen per cycle
  (src/game/lifeSimEngine.ts:580, 642, 681, 774).
- Trade corridors are data-driven and bounded: 200 DA open, 5 % tax, 50 % upkeep, 10 %/lane
  saturation, net ≥ 0, war/chokepoint severance (src/game/strategyEngine.ts:2689–2724;
  src/game/corridorLedger.ts).
- Licences are a genuine sink: 70 % of research price, allied-only, stage-gated, tier-1 roots
  research-only, prerequisites enforced (src/game/diplomacyEngine.ts:217–381).
- Fees close end-to-end: office application fee debited once (src/game/polityEngine.ts:1386–1387,
  1629), office switch fee 50 (src/game/polityEngine.ts:1429, 1480–1491), census tributum carried
  from purse to fiscus with a debt path (src/game/censusEngine.ts:203–207, 253–288).
- Rations close: reduced slave rations halve income via divisor 2, grain is a real granary ledger
  drawn down each cycle, and starvation kills the roster proportionally
  (src/game/slaveEconomyEngine.ts:67, 360–400).
- The fiscus closes: tax + tribute in, 50 %-share upkeep + interest out, 1,000,000 clamp
  (src/game/financeEngine.ts:434–486).
- The personal purse closes: 300 DA household upkeep charged each cycle, floored at 0
  (src/game/financeEngine.ts:117–136, charged at src/game/strategyEngine.ts:4852).

## Wave-2 task

W2-ECON-201-01 — Make brawl a real coercion (victim-purse debit + once-per-cycle guard).

- Goal: a street brawl stops minting 65 DA from nothing. Winnings come out of the victim's own purse,
  and the same once-per-citizen-per-cycle guard as manipulate/pickpocket/extort applies, so a broke
  victim cannot be milked.
- Files: src/game/lifeSimEngine.ts (brawl branch :618–640, write-back :774),
  src/game/lifeSimEngine.test.ts, docs/gameplay-complete-guide.md (any line stating the flat 65 DA win).
- Acceptance: (1) brawling a 40 DA citizen pays 40 and leaves the citizen at 0; a 300 DA citizen pays
  65 and leaves 235. (2) a second same-cycle brawl on the same citizen returns success:false with state
  unchanged, while advancing the cycle re-allows it; brawl then extort, and extort then brawl, both
  refuse on the same citizen in one cycle. (3) a 0 DA victim refuses before any ethics/affinity write.
  (4) ./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts exits 0; npm run lint exits 0;
  grep -n "nextDinarii += winnings" src/game/lifeSimEngine.ts returns no match.
- Out of scope: the AMS-treasury drain (F2), coercion refill saturation (F3), tithe/bribe balance,
  src/game/financeEngine.ts, arena betting and purses.

Runner-up task (not this wave's single deliverable): W2-ECON-201-02 — give amsTreasury a sink by
drawing the §A.7 5 % semantic tax out of it instead of computing it as a free multiplier, so the
imperial-credit ceiling (10 × amsTreasury) stops compounding unbounded
(src/game/financeEngine.ts:263–266, 447–470).

## Confidence

High — for the closure claims that rest on read source plus a passing test run (trade, licences,
fees, rations, personal purse, and the three coercion verbs).

Unverified:

- I did not run the full `npm test` suite (only financeEngine, corridorLedger and lifeSimEngine:
  84 cases) or `npm run lint`; the F1 fix acceptance requires both.
- I did not play a live campaign, so the end-game saturations in F2 and F3 are arithmetic inferences
  from source, not measured playthroughs.
- I did not inspect docs/gameplay-complete-guide.md line-by-line this pass; the brawl documentation
  line referenced in the Wave-2 task must be located during implementation.
- I did not trace whether any UI calls brawl outside interactWithCitizen (e.g. arena or vetting), so
  other 65 DA mints may exist beyond src/game/lifeSimEngine.ts:618–640.

Read-only review; no app/tests/git changes — only file written is this report.
