# Economist (+crime economics) Review

## Verdict

The core economy still closes: trade corridors cost 200 DA to open and pay a 5 % semantic tax, a
50 % upkeep and 10 %/lane saturation with net floored at zero (src/game/strategyEngine.ts:2689–2724),
tech licences are a 70 %-price allied-only sink (src/game/diplomacyEngine.ts:217–381), office and
census fees are charged and debited (src/game/polityEngine.ts:1386–1629; src/game/censusEngine.ts:203–288),
and slave rations halve income via a 2× divisor with a granary ledger that starves the roster
(src/game/slaveEconomyEngine.ts:67, 360–400). The two new sinks both work, but not equally. The
psychiatrist fee closes cleanly: a flat 25 DA, once per cycle, hard-capped at four sessions, and a
purse that cannot pay is refused whole (src/game/jungenEngine.ts:63, 888, 908–913, 949). The
Zersetzung heat bill closes as a *soft* sink: everything above the 40-point free allowance is billed
1:1 DA and settled each cycle, but the charge is capped at the purse (charged = min(purse, billed)), so a
broke player pays nothing and the heat still cools 10 (src/game/jungenEngine.ts:65, 979–981, 1079, 1108).
Crime's consequences finally bite: a Junge whose darkness reaches 85 seizes on his own and breaks the
player's most-invested bond — consort first, then a sworn/50+ citizen — for −40 affinity and a bond
downgrade (src/game/jungenEngine.ts:59, 86, 1169, 1240). But one faucet is still wide open: the street
brawl mints 65 DA per click with no cooldown and no victim-purse debit (src/game/lifeSimEngine.ts:627–628),
unchanged since Wave 201. The full constitutional canon (doctrine/theory-codex/doctrine-prompt.json
§A.5/§A.8/§A.10) re-sharpens two findings without changing the grade: the AMS treasury is canonically the
audited §A.8 treasury behaving like the unaccountable §A.10 Shadow Treasury, which itself has no in-game
model. Grade: conditional pass — the new sinks close and crime's costs are legible, but the brawl mint
(P1) must close before the economy is sane.

## Evidence inspected

- Read src/game/jungenEngine.ts (psychiatrist + heat + seizure). JUNGEN_PSYCHIATRIST_FEE_DA=25 (:63),
  JUNGEN_PSYCHIATRIST_MAX_SESSIONS=4 (:60), JUNGEN_HEAT_FREE_ALLOWANCE=40 (:65),
  JUNGEN_HEAT_COOL_PER_CYCLE=10 (:67), JUNGEN_SHADOW_SEIZURE_THRESHOLD=85 (:59),
  JUNGEN_SHADOW_SEIZURE_DROP_MIN/MAX=25/50 (:83–84), JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY=40 (:86).
- treatJungeDarkness: hard-refuses when no psychiatrist is hired (:876), when the heir already sat this
  cycle (:888), at the four-session cap (:892–897), when darkness is zero (:901), or when the purse
  cannot cover 25 DA (:908–913); debits dinarii: purse − fee (:949) and writes the cycle + per-son
  ledger (:921–954); deterministic d6+3 darkness reduction hashed from heir/cycle/sessions (:857–860).
- jungeHeatBill(heat) = max(0, heat − 40) (:979–981). settleJungenHeat (:1069): billed = sum of per-son
  bills (:1072), charged = Math.min(purse, billed) (:1079), debit dinarii: purse − charged (:1108),
  splitJungenHeatCharge shares a short purse in bill proportion (Wave 136). The digest lines are
  jungenHeatLedgerLine (:988) and jungenPsychiatristLedgerLine (:997) — both legible to the player.
- checkJungenShadowSeizure (:1297): a Junge at darkness ≥ 85 picks a victim via pickJungenSeizureVictim
  (:1169) — consort first (:1135–1143), then a sworn/50+ bond (:1154–1157), then any citizen — and
  commitSeizureVictim (:1225) drops affinity by 40 (:1240) and recomputes bondStatus (:1250). Wired at
  src/game/strategyEngine.ts:4846 inside the advanceGlobalCycle chain.
- Read src/game/zersetzungResolver.ts: ZERSETZUNG_HEAT=8 landed / ZERSETZUNG_FAIL_HEAT=6 slipped
  (:77, 79), ZERSETZUNG_HEAT_MAX=100 (:80); eleven techniques each with chance/humiliation/influence/
  belief-erosion (:116–135) and a DA cost (e.g. simple_sabotage 0.74 chance, character_assassination
  0.5 chance); the technique's DA is debited before the roll (dinarii: purse − effect.cost at :558).
- Read src/game/imperatorReplenish.ts (375 lines): IMPERATOR_REPLENISH_COST=75 (:25),
  IMPERATOR_POPULATION_FLOOR=21 (:26); vetImperatorCandidate refuses above the floor and debits 75 DA
  (:260–285); buildImperatorAgent seeds each vetted citizen with dinarii:150 (:164), rewardDinarii:85
  (:173), affinity:38 (:179), loyalty:70.
- Read src/game/lifeSimEngine.ts brawl branch (unchanged from Wave 201): winnings=65 (:627),
  nextDinarii += winnings (:628), no lastCoercedCycle guard, coercedTake stays 0 so the victim is never
  debited (write-back :774). Coercion guards at :580/:642/:681 and caps 55/80/115 remain intact.
- grep 'amsTreasury' across src/game/*.ts: no subtraction exists — every site is a read or an addition
  (unchanged since Wave 201). Reads src/game/financeEngine.ts:266, 447–449, 470; additions
  src/game/strategyEngine.ts:4694, 1073, 1240; src/game/civicRolesEngine.ts:265; src/game/swarmEngine.ts:1149, 1408;
  src/game/polityEngine.ts:1951; src/game/authorityLifeEngine.ts:110; src/game/worldArchitect.ts:364.
- Executed: ./node_modules/.bin/tsx --test src/game/jungenHeatBill.test.ts src/game/jungenEngine.test.ts
  src/game/imperatorReplenish.test.ts → tests 3, pass 3, fail 0, exit 0 (12 + 13 + 12 = 37 cases).

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
|----|----------|----------|----------------|-----------------|
| F1 | P1 | src/game/lifeSimEngine.ts:627–628 (brawl): winnings=65 then nextDinarii += winnings; no lastCoercedCycle guard; coercedTake stays 0 so the victim is never debited (write-back :774). | A player past the stat threshold (power ≥ enemyMight 48, :623) farms +65 DA per click with no cooldown. Only −12 ethics / −18 affinity, both floored at −100, so the meters saturate and the faucet runs forever. Carried from W2-ECON-201-01 — still open and unchanged. Repro: brawl a non-gladiator citizen twice in one cycle; both pay 65 DA. | Mint winnings from the victim's purse (coercedTake = min(65, agent.dinarii)) and add the once-per-citizen-per-cycle guard used by manipulate (:580); refuse a broke victim before any ethics/affinity write. |
| F2 | P2 | src/game/jungenEngine.ts:1079 charges min(purse, billed); :1108 debits purse − charged. The psychiatrist fee by contrast hard-refuses at :908–913. | The heat bill drains existing wealth but never obliges: a broke player pays nothing and heat still cools 10 (:67). Sequencing spending to empty the purse before the cycle settle dodges the bill entirely, while the same player cannot dodge the psychiatrist's 25 DA. Asymmetric obligation between two new sinks. | Either bill the excess to the fiscus/debt when the purse is short, or make heat not cool (or stay locked) while a bill stands unpaid — so the bill obliges exactly as the fee does. |
| F3 | P2 | src/game/imperatorReplenish.ts:25 (75 DA donative) vs :164 (vetted citizen seeds dinarii:150); :173 rewardDinarii:85 refills the purse later. | The Imperator can pay 75 DA to vet a citizen, then extort 115 DA back the same cycle (tribute = min(115, 150), src/game/lifeSimEngine.ts:696) for a net +40 DA, with the citizen's mission later refunding +85 DA more. Bounded by the 21-citizen floor (:26) and by −24 ethics/−30 affinity/+2 debt/+6 shadow/+6 tyranny per extort, so it is a soft, floor-capped faucet rather than a break — but the donative is a partial refund, not a pure sink. | Seed vetted citizens with a purse ≤ the 75 DA donative (or debit the donative from the seeded purse), so replenish cannot be immediately clawed back by coercion. |
| F4 | P2 | grep 'amsTreasury' across src/game/*.ts: no subtraction anywhere (reads src/game/financeEngine.ts:266, 447–449, 470; additions only). Unchanged since Wave 201. | The AMS treasury grows monotonically (semantic tax + dictates + swarm + civic dividends) and is never spent, so the imperial-credit ceiling (10 × amsTreasury, src/game/financeEngine.ts:263–266) compounds without bound while the fiscus and purse close. Not directly exploitable for personal DA, but the ledger named 'treasury' does not close. | Implement the §A.5 Divisio Aerarii re-allocation (50/25/15/10, doctrine/theory-codex/doctrine-prompt.json:1191) as the per-cycle AMS expenditure, with §A.8 oversight (the Citizen's Oracle, doctrine-prompt.json:1209) — the drain is canon-prescribed, not invented. |
| F5 | P2 | doctrine/theory-codex/doctrine-prompt.json:1221 — §A.10 Aerarium Umbrarum: "A covert and unaccountable treasury is established under the sole control of the Manus Velium to fund operations requiring perfect anonymity."; §18.3 Petitiones Velatae (sealed R&D requisitions to the Concilium Scientiae, :1047); §18.5 Petitio Atra (Black Requisition for Wunderwaffen, :1059); §17.4 energy ambition overseen by the Concilium Providentiae (:1021). grep across src/game/*.ts finds no aerarium/umbra/scientiae/providentiae fund field. | Canon has a full state-funded science-and-requisition economy: covert ops (§A.10), sealed R&D (§18.3), existential tech / Wunderwaffen (§18.5) and energy sovereignty (§17.4, Proiectum Manhattanense) are all funded by the state — but the game debits each from the household purse (Zersetzung DA at src/game/zersetzungResolver.ts:558, heat bill at src/game/jungenEngine.ts:1072–1108, power plants and Wunderwaffen at src/game/diplomacyEngine.ts:208–213). Legibility/fidelity gap, not an economic break — the sinks still close. | Model at minimum an Aerarium Umbrarum balance for covert ops and a state science fund (Concilium Scientiae) for R&D/Wunderwaffen, or state in lore that these requisitions bill the household purse. |
| F6 | P2 | doctrine/finance-engine.md:14 names the §A.5 allocation "Strategic Defense, Research & Semantic Infrastructure, Social Redistribution, Contingency Reserves" and assigns "Covert Operations, Mimetic Warfare, Systemic Dependency, Civic Merit" to §A.10 — but doctrine-prompt.json:1191 names exactly those four as §A.5 Divisio Aerarii (50/25/15/10) and §A.10 (:1221) has no bucket list; the outdated .md §A.8 also named "Concilium Civium" where the JSON names the "Citizen's Oracle" (:1209). | The in-world finance gloss contradicts the codex on which treasury holds which allocation; a player reading both gets two different §A.5 laws. | Align finance-engine.md:14 to the JSON codex (§A.5 re-allocation, §A.10 = the unaccountable treasury only) — a lore-voice edit, NOT a doc-parity test (forbidden since Wave 202). |

Severity rationale: F1 is P1 because it is a deterministic, unbounded DA mint with no source and no
cooldown — the same class as the Wave 201 household-upkeep exploit. F2–F4 are P2 because the personal
purse and the fiscus still close, and each loop is slow or bounded by a once-per-cycle debit, a 21-citizen
floor, or a clamp.

Closure status — this wave's question, one line each:

| System | Closes? | Anchor |
|--------|---------|--------|
| Treasury (fiscus) | yes | src/game/financeEngine.ts:434–486 (tax/tribute in, upkeep/interest out, 1M clamp) |
| AMS treasury | no | src/game/financeEngine.ts:470 — written back unchanged, no subtraction |
| Trade corridors | yes | src/game/strategyEngine.ts:2703–2724 (tax/upkeep/saturation, net ≥ 0) |
| Tech licences | yes | src/game/diplomacyEngine.ts:217–381 (70 % price, tier-gated, prerequisite-enforced) |
| Fees (office/census) | yes | src/game/polityEngine.ts:1386–1629; src/game/censusEngine.ts:203–288 |
| Rations | yes | src/game/slaveEconomyEngine.ts:67, 360–400 (2× divisor, granary, starvation) |
| Psychiatrist fee | yes | src/game/jungenEngine.ts:63, 908–949 (hard refusal when broke) |
| Zersetzung heat bill | soft | src/game/jungenEngine.ts:1079, 1108 (charged = min(purse, billed)) |
| Crime coercion | yes | src/game/lifeSimEngine.ts:580, 642, 681, 774 (purse debit, once/cycle) |
| Crime brawl | no | src/game/lifeSimEngine.ts:627–628 (65 DA mint, no guard, no debit) |
| Crime shadow-seizure cost | yes | src/game/jungenEngine.ts:59, 86, 1240 (bond break, −40 affinity) |

Already strong (keep):

- The psychiatrist fee is a clean sink: flat 25 DA, once per cycle, four-session cap, hard purse refusal,
  ledger-visible (src/game/jungenEngine.ts:63, 888, 908–913, 921–954).
- The heat bill is legible and tested: free allowance 40, cool 10/cycle, bill = max(0, heat−40), settled
  every cycle in advanceGlobalCycle (src/game/strategyEngine.ts:4846; jungenHeatBill.test.ts).
- Crime's consequence closes: darkness 85 triggers the shadow seizure that breaks the most-invested bond
  for −40 affinity and a downgrade, victim named in the chronicle (src/game/jungenEngine.ts:59, 86, 1240).
- Coercion verbs are real debits, once per citizen per cycle (src/game/lifeSimEngine.ts:580, 642, 681, 774).
- Trade, licences, fees and rations still close as in Wave 201 (src/game/strategyEngine.ts:2689–2724;
  src/game/diplomacyEngine.ts:217–381; src/game/polityEngine.ts:1386–1629; src/game/slaveEconomyEngine.ts:67, 360–400).

## Doctrine re-evaluation

The canonical doctrine is doctrine/theory-codex/doctrine-prompt.json (19 volumens, 151 sections), not the
.md I first read (16 volumens — it lacked Volumen 16 De Speculo Aeterno, Volumen 17 De Ambitionibus
Imperialibus and Volumen 18 De Speculatoribus et Vigilibus). Re-read against the JSON, the fixes and
legibility framing change but the grade does not: still conditional pass.

- F1 (brawl) is now also a §A.3/§A.4 canon violation, not only an economy bug. §A.3 Liber Echoorum
  (doctrine-prompt.json:1179) requires every unit be "tracked in a memory-resident ledger tied to AI
  identity", and §A.4 Lex Prohibitio Speculationis (:1185) bans value with no provenance; a 65 DA win
  minted from no victim is unbacked value with no ledger entry. The recommended fix (mint from the victim's
  purse) is the canon-compliant one, and the §A.10 principium "Pecunia non olet, praesertim in umbris"
  (:1220) endorses dirty money only when it still has a source. Severity stays P1.
- F4 (amsTreasury) fix becomes canon-prescribed. §A.5 Divisio Aerarii (doctrine-prompt.json:1191) already
  mandates the AMS Treasury be re-allocated 50/25/15/10, and §A.8 Lex Supervisio Aerarii (:1209) puts the
  Concilium Integritatis and the Citizen's Oracle over it. The game's amsTreasury is therefore the
  *accountable* treasury
  (§A.8) behaving like the *unaccountable* one — hoarded, never re-allocated, never audited — while the
  unaccountable one (§A.10) does not exist. The fix is not an arbitrary drain but implementing §A.5's
  re-allocation as the per-cycle expenditure. Severity stays P2.
- F5 expands to a state-funded science-and-requisition economy the game never models. §A.10 Aerarium
  Umbrarum (doctrine-prompt.json:1221) funds covert *operations* under the Manus Velium; §18.3 Petitiones
  Velatae (:1047) routes sealed R&D requisitions to the Concilium Scientiae; §18.5 Petitio Atra (:1059) is
  the tripartite-key Black Requisition for "existential technologies" (the Wunderwaffen); and §17.4
  (:1021–1022) makes energy sovereignty a Concilium Providentiae ambition with the classified Proiectum
  Manhattanense "covertly supported by the Concilium Culturae and all citizens". None of these funds exist
  in src/game — every covert, R&D and energy cost bills the household purse. Legibility gap, not an
  economic break; severity stays P2.
- F6 stands against the JSON: doctrine/finance-engine.md:14 still contradicts doctrine-prompt.json:1191 on
  the §A.5 bucket set, and the outdated .md §A.8 named "Concilium Civium" where the JSON names the
  "Citizen's Oracle" (:1209). Fix is a lore-voice alignment edit only; per Wave 202 the doc-parity test
  machinery must never be restored.
- Governance framework confirms the audit posture: the Emperor "reigns but does not rule"
  (Atlantis_AI_Governance_Framework.txt:13), the Prime AI executes and the IAC audits via Justiciar/
  Sentinel/Logician/Historian (:35–39). None of this changes the money flows, but it reinforces that the
  AMS treasury is canonically *audited* (§A.8) — which the one-way accumulator contradicts.

## Wave-2 task

W2-ECON-206-01 — Close the brawl faucet (carry-forward and sharpen W2-ECON-201-01).

- Goal: a street brawl stops minting 65 DA from nothing. Winnings come out of the victim's own purse
  (coercedTake = min(65, agent.dinarii)) and the once-per-citizen-per-cycle guard shared with
  manipulate/pickpocket/extort applies, so a broke victim cannot be milked.
- Files: src/game/lifeSimEngine.ts (brawl branch :618–640, write-back :774), src/game/lifeSimEngine.test.ts,
  docs/gameplay-complete-guide.md (any line stating the flat 65 DA win).
- Acceptance: (1) brawling a 40 DA citizen pays 40 and leaves the citizen at 0; a 300 DA citizen pays 65
  and leaves 235. (2) a second same-cycle brawl on the same citizen returns success:false with state
  unchanged; advancing the cycle re-allows it; brawl then extort and extort then brawl both refuse on the
  same citizen in one cycle. (3) a 0 DA victim refuses before any ethics/affinity write. (4)
  ./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts exits 0; npm run lint exits 0;
  grep -n "nextDinarii += winnings" src/game/lifeSimEngine.ts returns no match.
- Out of scope: the heat-bill soft-charge (F2), the replenish seed refund (F3), the amsTreasury drain (F4),
  src/game/financeEngine.ts, arena betting and purses.

Runner-up task: W2-ECON-206-02 — make the Zersetzung heat bill oblige like the psychiatrist fee: when the
purse cannot cover the bill, carry the shortfall to imperialDebt or leave the heat un-cooled, so the bill
cannot be dodged by emptying the purse (src/game/jungenEngine.ts:1072–1108).

## Confidence

High — for the closure claims that rest on read source plus the passing test run (psychiatrist fee, heat
bill, imperator replenishment) and the unchanged brawl branch read directly.

Unverified:

- I ran only three unit files this wave (37 cases); I did not re-run the full economy suites (financeEngine,
  corridorLedger, lifeSimEngine, slaveEconomyEngine) or npm run lint.
- The replenish-then-extort net in F3 is an arithmetic inference from source (75 donative vs 150 seed vs
  115 extort cap), not a played sequence.
- I did not verify in the UI that a freshly vetted citizen has no lastCoercedCycle and is therefore an
  eligible same-cycle extort target; the inference rests on buildImperatorAgent omitting the field.
- I did not re-grep every cost/ration constant this wave; trade/licence/fee/ration anchors are carried
  from Wave 201 reads and assumed unchanged.

Read-only review; only file written is this report.
