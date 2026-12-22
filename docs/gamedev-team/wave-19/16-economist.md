# Wave 19 — Economist Review

## Verdict

**Conditional pass — the legitimate economy is deterministic, documented and mostly readable, but it is not a closed loop and its three role-bound instruments are not peers.** Trade is the only instrument that pays the player; research and licensing both spend, and the Envoy's licence lane is 30% cheaper, energy-free and ungated by research, so it makes the Archivist's research window and the Aether grid optional (measured: 11 techs for 3,122 DA and 0 energy vs 4,460 DA and 1,440 energy to research; the three no-prereq tier-1 techs are licensable at vetting with 0 research). Two P1s stand between this and a legible civic economy: the research lane is bypassable, and reduced-ration slaves are an uncapped +4 DA/cycle faucet. The trade arithmetic itself is honest and monotone once the seed is refreshed; the initial route is the one place the UI lies (+90 vs true +33 DA/cycle).

- **Grade:** C+ (truthful core, unclosed loop). Strongest: `computeRouteEconomics` and the instrument panel share one pricing function. Weakest: every office/instrument cost is on one side of the ledger and every civic duty reward is tiny on the other.
- **Single highest-value task:** close the research bypass (W2-ECON-01). Runner-up: make the corridor ledger truthful (W2-ECON-02).

## Evidence inspected

All reads in `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`. No Chrome, no E2E, no `npm test`/`npm run lint`, no build. Cheap measurements were made with throwaway `./node_modules/.bin/tsx -e` / `/tmp` scripts calling the pure engine functions on `createInitialCampaign({roleId:'arbitrator', …})` (seed values `dinarii=460, amsTreasury=120, imperialTreasury=2000, dominance=18`); the scripts were deleted.

### Read

- **Finance:** `src/game/financeEngine.ts` (all 336 lines) — interest/upkeep constants `:22–36, 58–66`; `censusTributum` `:44–49`; `imperialUpkeep` `:73–83`; Aether hoarding/upkeep `:91–149`; `stepImperialFinance` `:311–336`.
- **Strategy/trade:** `src/game/strategyEngine.ts` — `getTradeMultiplier` `:170–180`; seed `tradeRoutes` `:438–449`; `SLAVE_RAID` costs `:2018–2025`; `TRADE_ROUTE_COST` `:2646`; `computeRouteEconomics` `:2660–2675`; `refreshTradeRoutes` `:2728–2762`; `establishTradeRoute` `:2764–2815`; `advanceGlobalCycle` `:4357–4453` (net/tax at `:4398–4399`).
- **Diplomacy:** `src/game/diplomacyEngine.ts` — `TECHNOLOGIES` `:66–150`; `POWER_PLANT_TIERS` `:208–214`; `techLicensePrice` `:220–222`; `researchTech` `:233–272`; `expandPowerPlant` `:275–320`; `exchangeTech` `:327–369`; `exchangeEnergy` `:372–400`.
- **Civic instruments:** `src/game/civicInstruments.ts` (all 228 lines) — role→instrument map `:44–84`; `techLicenseOptions` `:118–158`; `bestTradeRouteOffer` `:175–197`; `tradeRouteStats` `:212–228`. `src/components/CivicInstrumentsPanel.tsx` (all 330 lines) — trade card `:262–305`, licence card `:200–250`.
- **Offices:** `src/game/polityEngine.ts` — fee rows `:272–783`; `checkOfficeEligibility` `:1333–1393`; switch fee `:1426`; resume `:1477–1493`; `applyForDoctrinalOffice` fee `:1626–1631`. `src/game/civicRoleEngine.ts` — `OFFICE_ROLE_MAP` `:890–915`; duty effects `:204–884`. `src/game/civicRolesEngine.ts` `:134–270, 430–460`.
- **Other engines:** `src/game/slaveEconomyEngine.ts` `:1–200, 251–310`; `src/game/actionGating.ts:40–120`; `src/game/maintenance.ts` (all 72); `src/game/censusEngine.ts:200–310`; `src/game/progressionGuide.ts:296–330, 380–440, 520–640`; `src/game/data.ts:484–700`; `src/game/domusCeremony.ts:1–90`; `src/game/familyLifeEngine.ts:23–26, 211`.
- **War Table:** `src/components/WarTableView.tsx` — `unownedTechs` `:262`; research button gate `:1118–1124`; licence select `:1168–1188`; route totals `:250–252, 1788`; trade builder `:1746–1789`. `src/components/PolityView.tsx:1790–1812`.
- **Docs:** `docs/finance-engine.md` (44–58, 110–130, 255–294), `docs/civic-life-and-quarter.md` (13–15, 54–88, 221, 497), `docs/gameplay-complete-guide.md` (44, 72, 92–109, 117–150, 172–186, 225), `docs/gamedev-team/REPORT_TEMPLATE.md` (all 86).
- **Tests read for pins:** `src/game/financeEngine.test.ts:1–40`, `src/game/strategyEngine.test.ts` seed helper at `:3–50`; `grep` found no test pinning `route_med_south` or `netYield 90/95` (only `saveSystem.test.ts:1058` asserts finiteness).

### Measured — seed & trade

- Fresh state route: `{grossYield:95, semanticTax:5, netYield:90}`. `refreshTradeRoutes` on the same state → `{grossYield:74, semanticTax:4, netYield:33}` (mult 1, overland ×0.65, fleet 1). Trade multiplier at seed = 1.
- `listOpenableTradePairs` returns 20 pairs; top `north_atlantic↔pacific` gross 159; `bestTradeRouteOffer` at fleet 2 → net 66, payback `ceil(200/66) = 4` cycles (3.03 exact). `countOpenableTradeRoutes` at 460 DA → `{openable:20, affordable:2, affordableCost:400}`.
- `computeRouteEconomics(114, fleet)` at fleet `1/2/3/5/10/20/29/52` → `{gross, tax, upkeep, net}`:

| fleet | gross | semanticTax | upkeep | net |
| :---: | :---: | :---: | :---: | :---: |
| 1 | 114 | 6 | 57 | 51 |
| 2 | 104 | 5 | 52 | 47 |
| 3 | 95 | 5 | 48 | 42 |
| 5 | 81 | 4 | 41 | 36 |
| 10 | 60 | 3 | 30 | 27 |
| 20 | 39 | 2 | 20 | 17 |
| 29 | 30 | 2 | 15 | 13 |
| 52 | 19 | 1 | 10 | 8 |

### Measured — technology / licence

`TECHNOLOGIES.length = 11`; research total `4,460 DA + 1,440 energy`; `techLicensePrice` total `3,122 DA`; gap `1,338 DA` (30%) plus all 1,440 energy. Prereq column from the live definitions; price = `round(0.7 × costDinarii)`.

| tech | tier | DA | energy | licence DA | requires |
| :--- | :---: | :---: | :---: | :---: | :--- |
| aether_condenser | 1 | 120 | 20 | 84 | — |
| doctrinal_kernel | 1 | 260 | 40 | 182 | — |
| genetic_splicing | 1 | 340 | 90 | 238 | — |
| promethium_bloom | 2 | 220 | 60 | 154 | aether_condenser |
| monstrum_forge | 2 | 380 | 110 | 266 | genetic_splicing |
| wunderwaffe_ballistics | 2 | 300 | 80 | 210 | promethium_bloom |
| void_capacitor | 3 | 380 | 120 | 266 | promethium_bloom |
| semantic_quarantine | 3 | 320 | 80 | 224 | doctrinal_kernel |
| quantum_gate | 4 | 620 | 240 | 434 | void_capacitor |
| aether_phase | 4 | 620 | 240 | 434 | quantum_gate + wunderwaffe_ballistics |
| apotheosis_engine | 5 | 900 | 360 | 630 | quantum_gate + monstrum_forge |

Fresh campaign allied nations = `mediterranean` (seed stance, no alliance cost). After `vetting.completed=true`, `techLicenseOptions` returns 3 options with 0 research: `aether_condenser@84, doctrinal_kernel@182, genetic_splicing@238`.

### Measured — office entry costs (instrument offices)

| office | role → instrument | fee | dom | laws | missions | prior office |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| Libitinarius | archivist → research | 60 | 10 | 0 | 0 | civis |
| Debt Collector | steward → trade | 115 | 28 | 1 | 1 | civis |
| Diplomat | envoy → licensing | 125 | 30 | 1 | 1 | civis |
| Scientist | archivist → research | 130 | 34 | 1 | 2 | civis |
| Archivist | archivist → research | 105 | 24 | 1 | 1 | civis |
| Secret Agent | envoy → licensing | 145 | 36 | 1 | 2 | vetting_agent |
| Consiliarius Integritatis | steward → trade | 160 | 48 | 3 | 2 | legifer |
| Imperator | steward → trade | 260 | 72 | 4 | 4 | custos_umbrae |

`OFFICE_SWITCH_FEE=50` (`polityEngine.ts:1426`); the fee is deducted even when the BFT vote fails (`:1626`).

### Measured — slave loop

| workRate | rations | income | grain cost | grain yield | net grain | net DA/cycle (grain at 1.6 DA) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 40 | full | 4 | 2 | 1 | −1 | +2.4 |
| 40 | reduced | 4 | 1 | 1 | 0 | **+4.0** |
| 60 | full | 5 | 2 | 1 | −1 | +3.4 |
| 60 | reduced | 5 | 1 | 1 | 0 | +5.0 |
| 100 | full | 7 | 2 | 1 | −1 | +5.4 |
| 100 | reduced | 7 | 1 | 1 | 0 | +7.0 |

`SLAVE_MARKET_PRICE=60` (`:18`), resale cap 59 (`:21`), grain 40 DA / 25 = 1.6 DA (`:24–25`), `work_harder` +20 workRate / −4 health (`:132–160`). Payback at reduced-ration workRate 40: `60 / 4 = 15` cycles.

### Measured — imperial fisc

`stepImperialFinance` on the seed for 8 cycles: imperialTreasury `2000 → 2016` (+2/cycle), `amsTreasury` stays `120` (never debited). Dominance sweep at ams 120, 1 route: Δ = `+2` (dom 18, 20), `+1` (24–28), `0` (30–36), `−1` (38–42), `−2` (44–48), `−3` (50–54), `−10` (100). Break-even at dominance 30–36; first negative at 38.

### Ledger inventory (sampled; where each DA actually goes)

- **Personal purse `dinarii` sources:** trial +25/answer, +120 on Civis (`docs/gameplay-complete-guide.md:78`); trade corridor net `+33` seed / `+66` best lane (`strategyEngine.ts:4398`); civic duty `−4…+10` (`civicRoleEngine.ts:204–884`); citizen services `+15/+35/+65/+75` (`civicRolesEngine.ts:337–472`); bonded merchant patron `+8 DA/cycle` (max 3, `civicRolesEngine.ts:246–247`); contented spouse `+20 DA` per 3 cycles (`familyLifeEngine.ts:23–26, 211`). Arena/race/beast-sale income exists (`arenaCallings.ts:996`, `raceEngine.ts:1997`, `beastLabEngine.ts:845`) but was not audited.
- **Personal purse `dinarii` sinks:** research 120–900 + energy; licences 84–630; trade corridor 200; office application 60–260 / switch 50; slave 60; grain 40/25; power plant 180–1,400; census tributum (purse → fiscus); various War Table/covert actions.
- **`amsTreasury`:** in = 5% route semantic tax (seed +4/cycle) + `consiliarius_integritatis` patronage +10/cycle per bonded patron (max 3) + office service +80 (`civicRolesEngine.ts:448`); out = **none** (only its 10% yield feeds the fiscus, `financeEngine.ts:316, 326`).
- **`imperialTreasury`:** in = 10% of `amsTreasury` + `round(dominance/10)` + 40 per subjugated nation + census tributum transfer (`censusEngine.ts:300`); out = `imperialUpkeep` (50% of tax + 0.2/dominance + 25/subjugated + 1/active route, `financeEngine.ts:73–83`) and `applyMaintenance` obligations (`maintenance.ts:48–68`). Measured at seed: in 14, out 12, net +2.
- **Slave pen:** in = `slaveIncome` 2 + floor(workRate/20) per working slave (`slaveEconomyEngine.ts:59–62`); out = grain 1–2/cycle (`:65–68`) with 1 grain yield per working slave (`:76–78`); no per-cycle DA upkeep; purchase 60, resale ~59–84.

### Not run

No browser/E2E, no `npm test`/`npm run lint`/`npm run build`, no `npm run wave:check`. No app code edited.

## Findings

**Strengths (keep):** (1) `computeRouteEconomics` is a pure, monotone, non-negative formula shared by offer, establishment and cycle refresh (`strategyEngine.ts:2660–2675`), and `bestTradeRouteOffer` prices the next lane at `routes.length+1` exactly as `establishTradeRoute` does (`civicInstruments.ts:180–197`, `strategyEngine.ts:2790`), so the "+66 DA/cycle" offer is the number the player gets on opening — measured. (2) Every instrument card and action runs off the same engines — no second ledger (`CivicInstrumentsPanel.tsx:36–38`, imports at `:13–23`). (3) Costs are all named constants with docs tables (`financeEngine.ts:22–66`, `docs/finance-engine.md:110–130`). (4) The census tributum is a real transfer from purse to fiscus (`censusEngine.ts:299–300`), maintenance is a real imperial sink with teeth (`maintenance.ts:48–68`), and the docs are candid about the `amsTreasury` stock quirk (`docs/finance-engine.md:271`). (5) Slave rations/food/health form a real, inspectable loop (`slaveEconomyEngine.ts:59–78, 132–160`).

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| E-01 | **P1** | `diplomacyEngine.ts:327–369` `exchangeTech` checks only ally + prereqs + `dinarii >= 0.7×cost`; no vetting/stage gate, no energy. Tier-1 techs have no `requires` (`:66–116`); licence appends to `researchedTechs` (`:356`). `researchTech` is stage-gated and charges full DA + energy (`:233–272`). Measured: after vetting, `techLicenseOptions` offers `aether_condenser@84, doctrinal_kernel@182, genetic_splicing@238` with 0 research and `mediterranean` already allied at seed. All 11 techs: licence 3,122 DA/0 energy vs research 4,460 DA/1,440 energy. `WarTableView.tsx:262` lists every unresearched tech in the licence select (no prereq filter, no role gate; only the "Research Tech Tree" button is gated at `:1118–1124`). | Archivist research and energy are optional: a vetted Envoy (or any Magistrate+ role using War Table) can licence the three tier-1 roots, then every dependent tier, at 70% DA and zero energy — 30% cheaper and no Aether Coil needed. Choosing a locked tier-2 tech in the War Table select only errors after the click (`exchangeTech` prereq check). Research is strictly dominated for every tech once its prereq is held. | In `exchangeTech`: add `canUseStageGatedFeature(campaign)`; reject technologies with no prerequisites (tier-1 roots are research-only) or require at least one prerequisite researched. Reuse the same rule in `techLicenseOptions` and filter `WarTableView.unownedTechs` to licensable techs. Update the comment at `civicInstruments.ts:122–124` and `docs/finance-engine.md:119`. Add tests (see W2-ECON-01). |
| E-02 | **P1** | `slaveEconomyEngine.ts:18–27, 59–80`; `stepSlaveEconomy` (`:342–399`) charges grain from the same yield. Measured at workRate 40: full ration → 4 income − 1.6 DA missing grain = +2.4 DA/cycle; reduced → 4 income, 1 grain cost, 1 grain yield = **+4 DA/cycle, grain-neutral, no ongoing health penalty** (the only penalty is −4 health on the `eat_less` ordering; `setSlaveRationPolicy` applies no penalty, `:170–200`). `buySlave` has no roster cap and unlocks at Hegemon (`:251–306`). | Reduced rations strictly dominate full rations: same income, −1 grain/cycle, no health drift at workRate ≤ 60. A 60 DA slave pays back in 15 cycles and can be resold for ~59–84 DA (`:43–56`); N slaves = +4N DA/cycle with no cap, no saturation and no upkeep — an uncapped faucet that outscales trade in the endgame. Full-ration workers never starve here (they merely cost 1.6 DA more), so `full` is strictly worse without a compensating benefit. | Give reduced rations a real cost: e.g. working `reduced` yields 0 grain (net food cost 1 grain = 1.6 DA → +2.4 DA/cycle, equal to full) and/or health −1/cycle while reduced; cap the pens or scale purchase price with headcount. Add a table-driven test asserting reduced net ≤ full at the same workRate. |
| E-03 | **P2** | `strategyEngine.ts:438–449` seeds `{grossYield:95, semanticTax:5, netYield:90}`; measured `refreshTradeRoutes` on that state → `{74, 4, 33}`. `tradeRouteStats` sums stored `netYield` (`civicInstruments.ts:212–228`); `CivicInstrumentsPanel.tsx:271–278` prints "+{trade.net} DA/cycle"; `WarTableView.tsx:250–252, 1788` uses the same stored sum. | Cycle 1 shows "+90 DA/cycle" and "Advance Cycle (+90 DA)" for a corridor that actually pays +33; the offer's 2.2-cycle payback is really 6.1 cycles. Self-corrects on the first `refreshTradeRoutes` (line 4364), so the very first trade decision is made on a 2.7× overstatement. | Seed `createInitialCampaign` with the computed economics (74/4/33) — e.g. run the `refreshTradeRoutes` pricing over the seed route at construction. No test pins 90/95 (`grep` found none). Test: `createInitialCampaign(p).tradeRoutes[0]` equals 74/4/33. |
| E-04 | **P2** | `strategyEngine.ts:2660–2675` deducts `upkeep = round(gross×0.5)` from the payout; `advanceGlobalCycle` credits only `dinarii += totalNet` (`:4398`) and `amsTreasury += totalTax` (`:4399`). No ledger receives the upkeep. Measured: seed route gross 74 → dinarii +33, amsTreasury +4, **37 DA/cycle (50%) vanishes**; best lane (gross 159, fleet 2) → net 66, tax 7, upkeep 72 unaccounted. `imperialUpkeep` separately charges `activeRoutes×1` (`financeEngine.ts:73–83`). The player message calls it "50% convoy upkeep" (`strategyEngine.ts:2810`). | Money is conserved only if the burn is intended; the UI/docs describe an expense no one receives, and routes are charged twice (50% haircut + 1 DA/route in imperial upkeep). The panel never shows gross→tax→upkeep→net, so the player cannot audit the "+33". | Name the 50% share honestly and credit it: either `amsTreasury += upkeep` (AMS house share, raising the 10% base) or `imperialTreasury += upkeep` (convoy treasury), and drop/deduplicate the `activeRoutes×1` term. Expose `upkeep` on `TradeRouteOffer` and render the breakdown in `CivicInstrumentsPanel.tsx:271–278`. Update `docs/finance-engine.md:55–60`. |
| E-05 | **P2** | `financeEngine.ts:311–336`: `tax = round(amsTreasury*0.1) + round(dominance/10)`; `amsTreasury` is written back unchanged (`:326`). Starting 120 → 12 DA/cycle forever. Measured: 8 cycles from seed → imperial `2000→2016`, ams `120` fixed. Dominance sweep at ams 120/1 route: Δ `+2` (dom 20), `0` (30–36), `−1` (38), `−3` (50), `−10` (100). `amsTreasury` also grows from trade tax (`:4399`) and `consiliarius_integritatis` patronage (`civicRolesEngine.ts:246–247`, +10/cycle per bonded patron, max 3). Docs admit the stock quirk (`docs/finance-engine.md:271`). | The fisc has no stable equilibrium: a 120 DA base yields a perpetual 12 DA/cycle annuity that is never drawn down, while dominance upkeep (`+0.2/dominance`, `financeEngine.ts:58–66`) turns the fiscus structurally negative from dominance 38 — which several offices reach quickly (+2 trial, +5 per investiture). Long play is either a money printer or a slow slide to 0 (maintenance then fails → opposition, `maintenance.ts:52–59`). | Make the 10% a levy on a flow (e.g. `amsTreasury` is spent/decayed by the allocation) or explicitly label it "AMS base yield" and cap it; rebalance dominance upkeep (e.g. `0.1` per dominance) so the fiscus is positive around the mid-game dominance band. Lock the dom-38 crossover in a test. |
| E-06 | **P2** | Civic duty choices pay `−4…+10` DA (`civicRoleEngine.ts:204–884`, e.g. `:204 +6`, `:254 −4`, `:364 +10`), while the cheapest instrument-unlocking offices cost 60/115/125 DA (`polityEngine.ts:733/513/610`) and instrument actions cost 84–900 DA (`diplomacyEngine.ts:66–150`) or 200 DA (`strategyEngine.ts:2646`). `civicInstruments.ts` has no XP/trust output; it is imported only by `progressionGuide.ts:22` and `CivicInstrumentsPanel.tsx:13`. | The "role loop" is open at both ends: duty DA (~+45 for a 200 DA corridor only if every duty paid +10; average is single digits) cannot fund an instrument, and opening/researching/licensing/trading grants no role XP or trust. A player can hold a Steward office and never open a corridor without losing any civic progression; conversely the instrument ladder cannot be climbed from role play. | Add one feedback edge: a pure `applyInstrumentFeedback(campaign, outcome)` that grants the acting role +10 XP / +2 trust on a successful research, licence, or new corridor (called by the existing `onLicenseTech`/`onOpenTradeRoute`/tech-research handlers, not the panel), or at minimum route `getGuidedNextStep` (`progressionGuide.ts:392–394`) to the cheapest instrument office after the first office. Test the XP/trust delta in `civicRoleEngine.test.ts` and the handler wiring. |
| E-07 | **P2** | `progressionGuide.ts:392–394` → "Claim Your First Office: Vetting Agent" (role `vetting_agent`, no instrument); `:606–612` is the only instrument card; `:620` says "An Aether Coil is the Steward's charge". Actual gate: `actionGating.ts:70` `power_plant: 'scientist'`, enforced for tier > 1 at `diplomacyEngine.ts:283–292` (tier 1 is open to any vetted player). The Steward instrument is trade only (`civicInstruments.ts:44–84`). | A player who follows the guide's first office instruction gets a role with no economic instrument; the energy card then points at the wrong office (Steward/Debt Collector, 115 DA) when the gate is Scientist (130 DA) or research via Libitinarius. Wasted application/switch fees at 50–130 DA. | Rewrite `:620` to name Scientist (or state tier-1 is open) and extend `:392–394` with the instrument consequence of each office; add a guide test that the first-office detail and the `power_plant` gate agree. |
| E-08 | **P2** | `polityEngine.ts:1626` debits `applicationFee` unconditionally; `currentOfficeId`/`unlockedOfficeIds` change only when `approved` (`:1628–1631`). Fees 60–260 DA (`:272–783`). | A failed 5-voter BFT vote burns the full fee (e.g. 260 DA for Imperator) with no office and no refund; at duty-reward scale (≤+10 DA) that is a 26-duty loss and the player cannot tell from the vote result alone. Re-applying can repeat the loss. | Refund the fee (or charge only on approval), or show the fee as "non-refundable on failure" in the application dialog and cap re-applications per cycle. Add a test that a rejected application leaves `dinarii` unchanged (or documents the intentional burn). |

### Finding notes / cheap repro

- **E-01 repro:** create a campaign, set `vetting.completed = true`, keep `currentOfficeId` at a role whose `currentCivicRole` is `envoy` (e.g. `diplomat`); `techLicenseOptions(c).map(o => o.techId + '@' + o.price)` → `['aether_condenser@84','doctrinal_kernel@182','genetic_splicing@238']`. `exchangeTech(c,'mediterranean','aether_condenser')` succeeds with `energyStockpile` unchanged. Passing all 11 techs in order costs 3,122 DA.
- **E-02 repro:** `slaveIncome({working:true, workRate:40}) = 4`; `slaveFoodCost({workRate:40, rations:'reduced', working:true}) = 1`; `slaveFoodYield(same) = 1`. `stepSlaveEconomy` then adds 4 DA and leaves grain unchanged.
- **E-03 repro:** `createInitialCampaign(p).tradeRoutes[0].netYield === 90`; `refreshTradeRoutes(c).totalNet === 33`.
- **E-04 repro:** `refreshTradeRoutes(c)` returns `{totalNet: 33, totalTax: 4}` on a gross of 74 — `74 − 33 − 4 = 37` has no destination field in the returned shape (`strategyEngine.ts:2728–2731`).
- **E-05 repro:** `stepImperialFinance({...c, dominance: 38}).imperialTreasury - c.imperialTreasury === -1`; the same for `dominance: 30` is `0`.
- **E-06/E-07/E-08:** code/copy reads at the cited lines; not exercised in a live UI.

## Wave-2 task

### W2-ECON-01 — Close the research bypass: make licensing a tier ≥2 shortcut, never a door to the tree

- **Goal:** An Envoy (or War Table buyer) cannot acquire any technology that has no prerequisites, and licences obey the same vetting/stage gate as research; the Archivist's research window and the energy grid become the only way into the tree, with licensing as a 30%-cheaper, energy-free route for *follow-on* tiers.
- **Files (same scope for docs/tests):** `src/game/diplomacyEngine.ts`, `src/game/civicInstruments.ts`, `src/components/WarTableView.tsx`, `src/game/diplomacyEngine.test.ts`, `src/game/civicInstruments.test.ts`, `docs/finance-engine.md`, `docs/gameplay-complete-guide.md`.
- **Implementation notes:**
  - `exchangeTech`: after the ally check, add `const gate = canUseStageGatedFeature(campaign); if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };` (same call as `researchTech`, `diplomacyEngine.ts:240`). Reject when `tech.requires` is absent and `(tech.requiresAll ?? []).length === 0` — i.e. the three tier-1 roots and any future root are research-only. Keep the existing prereq checks; keep the 70% price and +3 doctrineSpread.
  - `techLicenseOptions`: skip techs with no prerequisites (mirror the new rule), so locked tiers never appear. `techLicensePrice` unchanged.
  - `WarTableView.tsx:262`: derive the select from `techLicenseOptions(campaign)` (or apply the same filter) instead of `TECHNOLOGIES.filter(!researched)`.
  - Update `docs/finance-engine.md:119` ("charges 70% of the DA cost only…") to state tier-1 roots are research-only and licences are stage-gated; leave `docs/gameplay-complete-guide.md:72` wording consistent.
- **Acceptance:**
  - On a vetted campaign with any ally, `exchangeTech(c, ally, 'aether_condenser' | 'doctrinal_kernel' | 'genetic_splicing')` returns `ok:false` and leaves `dinarii`, `energyStockpile`, `researchedTechs` unchanged; `techLicenseOptions(c)` is `[]` before any tier-1 is researched.
  - After `researchTech(c,'aether_condenser')` (120 DA + 20 energy), licensing `promethium_bloom` succeeds at 154 DA and leaves `energyStockpile` unchanged; a tier-3 tech still fails until its prerequisite is in `researchedTechs`.
  - `exchangeTech` refuses before `vetting.completed`, and the War Table licence select only lists techs `techLicenseOptions` would accept (no dead-end selection).
  - A full run of the tree still costs 4,460 DA + 1,440 energy to research, or 3,122 DA + 0 energy under the current licence schedule; under the fix at least 720 DA + 150 energy (the three tier-1 roots) must be paid through `researchTech` first.
  - `npm run lint` and `./node_modules/.bin/tsx --test src/game/diplomacyEngine.test.ts src/game/civicInstruments.test.ts src/game/strategyEngine.test.ts` pass; the focused `civic-instruments.mjs` E2E still proves the Envoy licensing a follow-on tech after its prereq is researched.
- **Out of scope:** no change to trade yield, office fees, slave rations, `amsTreasury`, or research energy costs; no new screen/dashboard; no rewrite of `docs/finance-engine.md` beyond §III's licence paragraph; no save-schema change.
- **Runner-up — W2-ECON-02 — Truthful corridor ledger:** seed the initial route through `refreshTradeRoutes` (74/4/33, killing the +90 vs +33 lie), add `upkeep` and `paybackCycles = Math.ceil(cost / netYield)` to `TradeRouteOffer`, render the gross→tax→upkeep→net breakdown and payback in `CivicInstrumentsPanel.tsx:271–290`/`WarTableView.tsx:1788`, credit the 50% share to a real ledger (E-04), and fix `progressionGuide.ts:620`'s Steward/Aether-Coil error (E-07). Files: `src/game/strategyEngine.ts`, `src/game/civicInstruments.ts`, `src/components/CivicInstrumentsPanel.tsx`, `src/components/WarTableView.tsx`, `src/game/progressionGuide.ts`, matching tests/docs. Acceptance: seed route == 74/4/33; offer at seed shows payback 4 cycles (ceil(200/66) = 4); `dinarii + amsTreasury` inflow equals gross on a route; a guide test agrees with `actionGating.ts:70`.
- **Rollback:** W2-ECON-01 is confined to one predicate in `exchangeTech`, the mirrored filter in `techLicenseOptions`/War Table, and docs/tests; reverting those lines restores current behaviour with no save migration (no state shape changes).

## Confidence

- **High:** E-01, E-02, E-03, E-04, E-05 — all numbers come from direct calls to the exported pure functions on the real seed (see Evidence inspected for exact inputs/outputs) and from constants/line reads. E-04's "vanishes" is a line-level read of `advanceGlobalCycle` (`strategyEngine.ts:4398–4399`) — I did not run a full `advanceGlobalCycle`; `grep` finds no other consumer of the 50% term.
- **Medium:** E-06, E-07, E-08 — the code paths and copy are read directly, but whether the UX makes the role loop feel open (and how often BFT votes actually fail) was not observed in a running app. The "~45 duties for a corridor" is an upper bound assuming every duty pays +10.
- **Unverified / not inspected:** no browser/E2E, so the War Table and Civic Instruments panel were not clicked; no `npm test`, `npm run lint`, `npm run build`, `npm run wave:check`. Did not audit in depth: arena/racing/beast economies, `eugenicsEngine` income, court/patronage stipend returns, dowry/household cost flows (only `domusCeremony.ts` — display-only; the real fee is in `polityEngine.ts:1626` — and `familyLifeEngine.ts:23–26, 211`'s +20 DA per 3 cycles), War Table fortify/sabotage/overthrow costs, `imperialMissionEngine` rewards, or covert income. Save-migration effects on the seed route were not tested.
- **Only file written in the workspace is this report** (`docs/gamedev-team/wave-19/16-economist.md`). No app, test, guide, other report or git changes; the two throwaway probe scripts lived in `/tmp` and were deleted.
