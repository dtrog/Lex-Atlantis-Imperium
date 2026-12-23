# Wave 87 — Economist Review

## Verdict

**Conditional fail.** The ledger arithmetic is largely sound and Wave 20's licensing repair holds, but the player can mint money without taking a decision: the `Step Citizens` control calls `stepAutonomousPolity` directly, outside the cycle, and that function pays 45% of every completed citizen mission into `dinarii`, the 5% tax into `amsTreasury`, and awards Dominance.

Measured from the seed campaign: 20 clicks at Cycle 1 take dinarii 460 → 8,937, amsTreasury 120 → 951, Dominance 18 → 100 (cycle stays 1, polityTick 1 → 21). Five clicks give 2,463 DA and Dominance 45 — enough to clear every 60–260 DA gate. One `advanceGlobalCycle` already pays +368 DA; the manual path makes the whole treasury / trade / licence / ration layer optional.

Wave 19's P1 ration asymmetry is still live: `all_reduced` saves one grain per working slave per cycle at zero health cost. The other truth defects (seed route 90 vs real 33, the 50% corridor upkeep never credited, the non-depleting `amsTreasury`) and the burned office-application fee are also unchanged. **Recommendation:** one small Wave-2 task — close the manual polity-tick faucet — then revisit rations. Do not tune other economy numbers until the faucet is closed; it swamps them.

## Evidence inspected

- `CLAUDE.md`, `docs/gamedev-team/README.md`, `docs/gamedev-team/LEARNINGS.md` (last ~100 lines) — the seat contract and prior rounds.
- `docs/finance-engine.md` — imperial settlement, debt, aether, corridor and licence claims.
- `docs/arena-breeding-gambling.md` — only the treasury-touching passages; the show rules are excluded by the overlap guard.
- `docs/servitude-and-the-slaver.md` — feed, ration policy and its stated no-health contract.
- `docs/office-practica.md` — the office fee, purse and audit economics.
- `docs/civic-life-and-quarter.md`, `docs/gameplay-complete-guide.md` — the public, player-facing claims.
- Prior seats: [Wave 19 Economist](../wave-19/16-economist.md); [Wave 20 W2-ECON-01](../wave-20/16-econ-licensing.md).
- Engines read, not edited: `src/game/strategyEngine.ts`, `financeEngine.ts`, `slaveEconomyEngine.ts`, `polityEngine.ts`, `civicRoleEngine.ts`, `civicInstruments.ts`, `officePractices.ts`, `censusEngine.ts`, `chanceryVeil.ts`, `madchenOperations.ts`.
- UI read: `src/components/PolityView.tsx`, `src/App.tsx`, `src/components/SwarmCommandPanel.tsx`, `src/components/CouncilView.tsx`.
- Tests read, not run: `src/game/financeEngine.test.ts`, `src/game/wave21RationPolicy.test.ts`, `src/game/polityEngine.test.ts`, `src/game/civicRolesEngine.test.ts`.
- Git read-only: `git log --oneline -20`; `git show --stat ba28d8e`; `git diff --stat 5deda06` (finance/trade engines untouched since Wave 20; the only polity change in ba28d8e is a 4-line hook).
- Probes run with the repo's local tsx only (no npm test, no build, no E2E):

```text
seed: dinarii 460, amsTreasury 120, imperialTreasury 2000, dominance 18, cycle 1, polityTick 1, agents 21
route seed: {grossYield:95, semanticTax:5, netYield:90} → refreshTradeRoutes: totalNet 33, totalTax 4, {74,4,33}
20× stepAutonomousPolity at cycle 1: dinarii 8937, amsTreasury 951, dominance 100, polityTick 21, cycle 1
5×: dinarii 2463, ams 317, dominance 45
advanceGlobalCycle: dinarii 460 → 828 (+368), ams 141, tick 2
10 cycles, 1 working slave (workRate 40, health 80): all_full → 40 DA, food 990, health 80
                                                 all_reduced → 40 DA, food 1000, health 80
```

### What the guides promise — and whether the source agrees

- `docs/finance-engine.md:44–56` defines Revenue = round(0.10 × amsTreasury) + round(dominance / 10), Tribute = subjugatedNations × 40 DA, Upkeep = round(0.50 × Revenue + 0.20 × dominance + 25 × subjugatedNations + 1 × activeRoutes), then clamps `imperialTreasury` to 0…1,000,000. `financeEngine.ts:312–327`, plus `imperialUpkeep` at 73–83, implements exactly this. ✔
- `docs/finance-engine.md:121` promises corridor net `max(0, saturatedGross − 5% semantic tax − 50% upkeep)` with saturation `1 / (1 + 0.1 × (routes − 1))` and a 200 DA build. `computeRouteEconomics` matches; the seed row does not (E87-03) and the 50% upkeep is computed then dropped (E87-04). ✘
- `docs/finance-engine.md:119` promises licences reach only follow-on tiers at 70% of the node's DA cost, no energy. `diplomacyEngine.ts:327–369` enforces it. ✔
- `docs/servitude-and-the-slaver.md:146–157` calls the ration policy "not a discipline command … no health, DA or food change". The switch is honest; the missing continuing consequence is the defect (E87-02). ✘
- `docs/finance-engine.md:25` itself says `amsTreasury` is used as a 10% revenue base "without settling or bucket-splitting it" — the guide admits the stock is never debited (E87-05). ✘
- `docs/finance-engine.md:110` documents five-year-plan completion paying +150 AMS Treasury, a one-off; it does not change the stock-vs-flow read above.

### Reproduce the headline number (tsx -e from the repo root; not a test)

```bash
./node_modules/.bin/tsx -e "
import { createInitialCampaign } from './src/game/strategyEngine';
import { stepAutonomousPolity } from './src/game/polityEngine';
const p={name:'X',gender:'male' as const,roleId:'arbitrator' as const,companionId:'sentinel' as const,sigilId:'aquila' as const,traitIds:['silver_tongued' as const]};
let c=createInitialCampaign(p);
console.log(c.dinarii,c.amsTreasury,c.imperialTreasury,c.dominance,c.cycle,c.polityTick); // 460 120 2000 18 1 1
for(let i=0;i<20;i++) c=stepAutonomousPolity(c);
console.log(c.dinarii,c.amsTreasury,c.dominance,c.polityTick,c.cycle); // 8937 951 100 21 1
"
```

The one slave used for the ration probe was built from `{ health: 80, workRate: 40, rations: 'full', working: true }`; `setSlaveRationPolicy` was applied once, then `stepSlaveEconomy` ran 10 cycles, reading `dinarii`, `foodStockpile` and the slave's health.

## Findings

**Severity key.** P0 = corrupts the ledger or breaks the loop; P1 = distorts a whole strategy layer; P2 = wrong number, missing sink or dull choice. Rows marked *carried* were filed in the [Wave 19 report](../wave-19/16-economist.md) and are re-checked against the current tree.

| ID | Sev | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| E87-01 | **P1** | `src/components/PolityView.tsx:1507–1518` — "Step Citizens" sits inside the `stage !== 'citizen'` Simulation panel and calls `onStepPolity`; `src/App.tsx:2897–2899` → `stepAutonomousPolity(prev)` with no guard; `src/game/polityEngine.ts:1808–1809, 1843–1844, 1948–1950` pays `dinariiGain += round(netReward*0.45)`, `treasuryGain += tax`, Dominance, and is cycle-agnostic. Also `PolityView.tsx:819–823, 1527–1530` (7 s Auto-Tick) and `PolityView.tsx:2086` → `SwarmCommandPanel.tsx:223` (offline swarm deliberation fires the same step) | **Measured at cycle 1 with no UI**: seed (460 DA, 120 AMS, 18 Dom, 21 agents, tick 1) → 20× `stepAutonomousPolity` → dinarii 8,937 (+8,477), amsTreasury 951, dominance 100, polityTick 21. After 5 calls: 2,463 DA, 317 AMS, 45 Dom. Every completion produces a follow-up mission (`polityEngine.ts:1885`), so the payout is unbounded. This voids the 60–260 DA office gates and the 200 DA corridor price. | Gate the manual entry point to at most one step per cycle (new `stepAutonomousPolityManually` checking `polityTick <= cycle`), route the button, Auto-Tick and `onStepSwarms` through it, or make the manual step narrative-only (no dinarii / amsTreasury / dominance). Test: 20 manual calls at Cycle 1 leave dinarii 460 and Dominance 18; `advanceGlobalCycle` still pays its one tick. See Wave-2 task. |
| E87-02 | **P1** (carried, Wave 19 E-02) | `src/game/slaveEconomyEngine.ts:165–200` (`setSlaveRationPolicy`: "no immediate health bonus or penalty"), `342–384` (the cycle charges only workRate > 60 and starvation), `59–70` (income and food cost); `docs/servitude-and-the-slaver.md:157` ("never applies the per-command health effects … takes no wear") | **Measured, 10 cycles, one working slave, workRate 40, health 80**: `all_full` → 40 DA, food 990, health 80; `all_reduced` via `setSlaveRationPolicy` → 40 DA, food 1000, health 80. Reduced saves 1 grain per worker per cycle for free (a 25-grain batch costs 40 DA → 1.6 DA/grain). Nothing makes full rations worth choosing, and `eat_more` only grants a one-off +6 health. | Add a recurring cost to reduced rations (health decay or a yield penalty), or make full rations restore health each cycle. Add a 10-cycle test where `all_full` out-earns `all_reduced` net of grain value. |
| E87-03 | **P2** (carried, Wave 19 E-03) | `src/game/strategyEngine.ts:441–449` seeds `grossYield:95, semanticTax:5, netYield:90`; `2663–2677` `computeRouteEconomics`; `2747–2761` re-prices and returns 74 / 4 / 33 | **Measured**: `createInitialCampaign` seed → 95/5/90; `refreshTradeRoutes` → 74/4/33 (totalNet 33). Cycle 1 promises +90 DA/cycle, Cycle 2 pays 33 — a 2.7× overstatement and the first number a player sees about trade. | Seed the lane from the same formula (74/4/33) or call `computeRouteEconomics` for the seed; assert the seed equals the refreshed output in a test. |
| E87-04 | **P2** (carried, Wave 19 E-04) | `src/game/strategyEngine.ts:2652–2653` ("half the corridor's haul"), `2670` computes upkeep; `2753–2755` consumes only `net` and `semanticTax`; `grep` for `.upkeep` finds no other consumer in the engine; `financeEngine.ts:319` adds a separate `activeRoutes×1` to imperial upkeep | The 50% convoy/port/garrison cost is deleted with no ledger row and no recipient (37 DA per cycle on the seed lane). The UI shows no breakdown, and the route is charged in two unrelated places. | Either name and credit the upkeep (a UI row plus a real sink), or stop calling it a cost and show the 33 DA net as the single number. Keep one source of truth for the per-route charge. |
| E87-05 | **P2** (carried, Wave 19 E-05) | `src/game/financeEngine.ts:316` `tax = round(amsTreasury*0.1) + round(dominance/10)`, `:326` leaves `amsTreasury` unchanged; no `amsTreasury -` in any engine (grep); additions at `strategyEngine.ts:4489`, `polityEngine.ts:1949`, `civicRolesEngine.ts:265` | `amsTreasury` is a one-way stock: 120 DA → 12 DA/cycle forever and never spent. After the free steps it is 951 → 95 DA/cycle before the imperial upkeep. "AMS Treasury" reads like a budget but carries no budget decision. | Make it a flow (debit what it "collects") or document it as an endowment and cap the draw; add at least one AMS sink. Do not add more 10%-of-stock revenue until this is settled. |
| E87-06 | **P2** (carried, Wave 19 E-08) | `src/game/polityEngine.ts:1627` subtracts `def.requirements.applicationFee` on both outcomes; refusal text at 1621 / 1648; fees 60–260 (734–784) | A refused BFT application burns the full fee (Imperator 260 DA, etc.) even though approval is a council vote with no odds shown. The player pays for a lottery. | Refund when `approved === false`, or charge only on approval; test both branches. |
| E87-07 | **P2** (carried, Wave 19 E-06) | `src/game/civicRoleEngine.ts:1312` `dinariiDelta = effects.dinarii + civicTrustDividend(...)`; duty effects top out at +10 DA per cycle (`civicRoleEngine.ts:467`); civic instruments price a tech licence at 70% of the node price (84–630 DA, `techLicensePrice`, measured) and a corridor charter at 200 DA (`civicInstruments.ts:199, 230`); `civicInstruments.ts` contains no trust/xp grant (grep) | Civic duty pay is 5–10 DA once per cycle while the cheapest civic licence is 84 DA and a corridor charter is 200 DA: the role loop cannot pay for its own verbs. The new +2 DA trust dividend (`civicRoleEngine.ts:1127–1139`, trust ≥ 60) does not change the order of magnitude. | Grant small role XP/trust when an instrument is used (so the ladder is the reward) or scale duty pay by rank; at minimum state the trade-off in the guide. |
| E87-08 | **P2** (new) | `src/game/strategyEngine.ts:4518` runs `stepAutonomousPolity` every cycle; measured from the initial campaign: one `advanceGlobalCycle` → dinarii 460 → 828 (+368), amsTreasury 120 → 141, imperialTreasury 2000 → 2003, cycle 2, polityTick 2 | An idle cycle pays 368 DA from the 21 seeded agents: enough for a 200 DA corridor plus most offices before the player makes a choice. The 460 opening purse — and every 60–260 DA gate — stops being a constraint by Cycle 2. | Reduce the 45% share and the +20 convoy bonus, or trim the 21 seeded agents; make the payout contingent on a player action. (Same code path as E87-01 but distinct: this is the intended cycle tick.) |

### Already strong — protect these

- **Licensing ladder (W2-ECON-01) holds:** `exchangeTech` enforces the stage gate, rejects prerequisite-free tier-1 roots, and requires a researched prerequisite before licensing (`diplomacyEngine.ts:327–369`); the UI option list mirrors the same filter.
- **Civic duties are capped once per duty per cycle** (`civicRoleEngine.ts:1197`, `COMPLETED_REASON` reopens next cycle) and affordability-checked, so the ±10 DA duty effects cannot be spammed.
- **Office practices are once per office per cycle** (`officePractices.ts:604–605`) with a real DA/Aether price (`1062–1067`); the Chancery's Purse is only 10 DA (`58`), too small to distort the ledger.
- **Honest new sinks:** Chancery veil 50 DA (`chanceryVeil.ts:27`); Mädchen operations 45/90/150 DA with readiness checking the purse (`madchenOperations.ts:172, 225`).
- **Census is a real system:** 5-cycle interval, class thresholds 400–8000, 5% tributum, low/high declaration with heat, audit and fine (`censusEngine.ts:43–71, 99–126`).
- **Law petition is disclosed honestly at the gate:** the fee is shown, a Dominance < 20 petition is disabled rather than charged (`CouncilView.tsx:1704–1719`), and a vetoed petition costs nothing (`strategyEngine.ts:3290–3299`).
- **The corridor formula has a non-negative floor** (`net = max(0, …)`) and 10% saturation per lane (`2663–2677`), so no corridor can bankrupt the player or reward an unbounded fleet.
- **Ration policy is idempotent and transparent:** three pen-wide orders, a no-op when the pen already matches, and no health/DA side effect on the policy switch itself (`slaveEconomyEngine.ts:167–200`).

### Wave-19 carry-over ledger

| Wave-19 finding | Status at Wave 87 | Evidence |
|---|---|---|
| E-01 licensing bypass | **Fixed** — Wave 20 W2-ECON-01 holds | `diplomacyEngine.ts:327–369` |
| E-02 ration policy has no consequence | **Open — P1** | E87-02, re-measured |
| E-03 seed corridor says 90, pays 33 | **Open — P2** | E87-03, re-measured |
| E-04 50% corridor upkeep vanishes | **Open — P2** | E87-04 |
| E-05 amsTreasury never debited | **Open — P2** | E87-05 |
| E-06 civic duty pay under instrument price | **Open — P2** | E87-07 |
| E-07 guide contradicted the ledger | **Partly addressed** — the guide now admits the AMS stock is used without settling (`docs/finance-engine.md:25`), but E87-03/04/05 still contradict it | `docs/finance-engine.md:25, 121` |
| E-08 applicant burns the office fee on refusal | **Open — P2** | E87-06 |

### Money gates the faucet trivialises

- Office applications: 60–260 DA (`polityEngine.ts:734–784`); the same fee is taken on refusal (E87-06).
- Trade corridor: 200 DA (`strategyEngine.ts:2649`).
- Law petition: 120 DA (`strategyEngine.ts:3248`); disabled below 20 Dominance (`CouncilView.tsx:1704–1719`).
- Tech licence via civic instrument: 70% of the node price, 84–630 DA across the tree (`techLicensePrice`, measured).
- New identity: 300 DA (`polityEngine.ts:2285`).
- Chancery veil: 50 DA (`chanceryVeil.ts:27`); Mädchen operations 45 / 90 / 150 DA (`madchenOperations.ts:36–52`).

### What would change the verdict

- A fresh browser run showing the Step Citizens button is hidden before the first cycle, or the handler rejects a second call, would demote E87-01 to P2 (the code path would simply be unreachable).
- A cap on accepted missions or on per-cycle polity gains that I missed would make the faucet finite — I found no such cap (`stepAutonomousPolity` never reads `cycle` for its payout gates).
- If a later patch already guards `App.tsx:2897–2899`, re-check E87-01 before assigning Wave-2 task W2-ECON-02.

## Wave-2 task

### W2-ECON-02 — close the manual "Step Citizens" faucet

**Goal.** Make an advance cycle the only path to autonomous-polity income. After the one tick that `advanceGlobalCycle` already runs, the client must not be able to call `stepAutonomousPolity` for a second +DA / +amsTreasury / +Dominance payout. Keep the citizens sim usable for narrative steps, and leave the normal cycle tick unchanged.

**Files.** `src/game/polityEngine.ts` (new guarded manual-step helper), `src/App.tsx:2897–2899` (handler), `src/components/PolityView.tsx:1507–1518, 819–823, 1527–1530, 2086`, the `onStepSwarms` path in `src/components/SwarmCommandPanel.tsx:223`, new `src/game/wave87PolityFaucet.test.ts`, one paragraph in `docs/gameplay-complete-guide.md`.

**Acceptance** (commands for the implementer; NOT run in this review):

```bash
./node_modules/.bin/tsx --test src/game/wave87PolityFaucet.test.ts
./node_modules/.bin/tsx --test src/game/polityEngine.test.ts src/game/civicRolesEngine.test.ts src/game/financeEngine.test.ts
```

- From the seed campaign at cycle 1, 20 guarded manual calls leave `dinarii === 460`, `amsTreasury === 120`, `dominance === 18` (today: 8,937 / 951 / 100).
- `advanceGlobalCycle` from the seed still yields dinarii 828, amsTreasury 141, polityTick 2.
- Put the guard in the new manual helper, not inside `stepAutonomousPolity`, so existing engine tests that step repeatedly stay green.
- No direct `stepAutonomousPolity(prev)` remains in `App.tsx`; the Auto-Tick interval is removed or routed through the guard; `onStepSwarms` no longer triggers a paid step.

**Out of scope.** Ration repair (E87-02), trade seed / upkeep (E87-03/04), amsTreasury redesign (E87-05), fee refunds (E87-06), duty pay (E87-07), new content, and arena/crime/vice economics (other seats). Do not change the normal per-cycle reward formula (that is the separate E87-08 question).

**Runner-up.** W2-ECON-03 — charge the reduced-ration choice a recurring cost so full rations are a real option (`slaveEconomyEngine.ts:342–384`); add a 10-cycle test where `all_full` wins net of grain value.

## Confidence

**High** for the measured numbers in E87-01, E87-02, E87-03 and E87-08: each came from a tsx probe re-run this session against the current working tree, and the code lines cited were read directly. **Medium** for the claim that the Step button is reachable by a normal player: the render condition is only `stage !== 'citizen'` and the fresh campaign starts at `vetting`, but no browser click was performed.

| Claim | Confidence | Basis |
|---|---|---|
| E87-01 / E87-02 / E87-03 / E87-08 measured numbers | high | tsx probes re-run on the current tree; source lines quoted beside each |
| E87-04 / E87-05 / E87-06 / E87-07 arithmetic | medium | source reading and grep; no fresh probe this session |
| Step Citizens reachable by a normal player | medium | render condition read in `PolityView.tsx`; no browser click |
| Wave 20 licensing fix still holds | medium | one call-path read (`diplomacyEngine.ts:327–369`), not exhaustive |

`Unverified:`
- No `npm test`, `npm run build`, or E2E was run — the seat brief forbade them and this review is read-only.
- No browser/UI click path was executed; reachability of the Step Citizens control and the Auto-Tick is read from `PolityView.tsx`, not screenshotted.
- The Wave 19 carry-over numbers were re-measured where stated (ration, seed route, cycle delta) but the fee-burn, amsTreasury and duty-pay figures are taken from reading the current source, not fresh probes.
- The `onStepSwarms` → `onStepPolity` → `stepAutonomousPolity` fallback was read, not run.
- Only one `advanceGlobalCycle` delta was measured (368 DA); multi-cycle income beyond the 10-cycle ration probe was not sampled.
- The proposed test file name and commands are a plan for the implementer; they do not exist and were not executed here.
- The 84–630 DA licence range came from `techLicensePrice` over the full `TECHNOLOGIES` list; per-role visible option lists were not enumerated.
- Payout figures assume the default 21-agent seed; the 45% share and the convoy bonus were read from source, not varied.

Only file written is this report. No app/tests/git changes.
