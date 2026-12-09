# Criminal-World Specialist — Underworld Mechanics Audit

> **Scope.** A criminological/historical review of Lex Atlantis: Imperium's shadow economy: crime, corruption, patronage, smuggling-adjacent trade, and the incentives that make criminal actors behave like actors rather than vending machines. Read-only audit; no source or existing docs were modified.
>
> **Caveat on line numbers.** The working tree is largely uncommitted (`src/game/viceEngine.ts` is untracked and grew from 415 to 437 lines between two reads during this audit — someone is actively editing it). Line references below are current at audit time; function names are stable.

---

## Verdict

**The underworld is not yet an economy — it is a set of money printers with a moral receipt.**

There is real *texture*: a vice market keyed to the Imperator's temperament, dealers, a comfort district, drug labs that poison their workers, blackmail, extortion, a deeds ledger that remembers, and a favour currency that actually buys votes. But almost nothing is *priced*: demand never moves, prices never move, risk is one-shot, and three separate actions print money faster than the entire legitimate economy earns it. Corruption exists as an *aesthetic* consequence (ethical debt, suspicion) and has almost no *institutional* consequence (no lost tax yield, no degraded enforcement, no administrative rot).

The single biggest structural problem is a negative-risk-premium arbitrage: you buy Soma at 18 DA and sell it at 1.6× immediately — **+54 DA per click, unlimited, price unchanged** (measured, see §3). Until that closes, no criminal mechanic added on top can feel like a business.

The good news: the underlying state model already has most of the hooks a criminal economy needs — `heat`, `ethicalDebt`, `notoriety`, `oppositionPower`, `imperialSuspicion`, floating `marketPrices`, a separate personal purse vs. state fiscus, and a working favour currency. This is a wiring problem, not a rewrite.

---

## Current criminal economy  (what exists)

### 1. The vice market — the most built-out system
- Three fictional substances, fixed base prices, morality weights: `src/game/viceEngine.ts:14-18`.
- Availability is a direct function of the throne: `src/game/viceEngine.ts:20-35` (`imperatorWickedness` ≥ 40 opens the dens; ≤ −40 closes them, dealers 0).
- Cycle stepper: heat accrues from labs (+3 each) and the comfort district (+2), decays 4 under a benevolent throne: `src/game/viceEngine.ts:49-58`. Labs produce stock and poison their assigned workers (addiction +3/cycle, health −2): `src/game/viceEngine.ts:75-141`.
- Comfort district pays a per-cycle tithe keyed only to arena crowd fervour — never to stock, price, or number of users: `src/game/viceEngine.ts:68-73`.
- Buy / sell / dose: `src/game/viceEngine.ts:170-196`, `198-225`, `227-297`.
- Heat ≥ 70 → +3 `imperialSuspicion` and a briefing line, then heat is knocked down 12: `src/game/viceEngine.ts:154-161`.
- Regulator bribe: flat 200 DA for −25 heat, no other trace: `src/game/viceEngine.ts:424-437`.
- UI: `src/components/HouseholdHubPanel.tsx:67-71` (Buy 5 / Sell 5 / Dose spouse|heir|slave), `:164-181` (heat·dealers·comfort status line, lab, bribe).

### 2. Street crime and extortion — a moral cash dispenser
- `manipulate` (+55 DA, favour): `src/game/lifeSimEngine.ts:502-519`.
- `brawl`: `:520-542`. `pickpocket`: `:543-565` (contested, −16 ethics, caught → fine).
- `extort`: **+115 DA unconditionally**, −30 affinity, −24 ethics, +2 debt: `src/game/lifeSimEngine.ts:566-575`.
- Market theft: fixed `buyPrice` / `stealDifficulty` per listing `src/game/lifeSimEngine.ts:83-186`; contested check `:691-711`; steal + lore `:784-830`.

### 3. Blackmail and scandal — a one-shot payout, not a tribute stream
- `executeSpyMission` — contested Cunning/Stealth/Charisma vs regulatory grip, blackmail gated on prior intel, failure → fine + blowback + enemy grip rises: `src/game/strategyEngine.ts:792-838`.
- Blackmail success: +160 DA, faction influence −18, reg power −12, and it correctly routes into §8.6 suspicion (`accrueImperialSuspicion(..., 10, '§8.6 Corruption & blackmail of imperial officials')`): `src/game/strategyEngine.ts:866-900`.
- Dossier → leverage: `uncoverRivalScandal` 90 DA `:2240-2274`; `leverageRivalScandal` with blackmail (+180 DA) / expose / imprison `:2276-2361`.

### 4. Patronage, favours, and bought office — genuinely good
- `owedFavors` is a real currency: a favour overrides the Justiciar's ethics vote `src/game/polityEngine.ts:1394` and bypasses the swarm vote score entirely `src/game/swarmEngine.ts:624`.
- Favours are earned by swearing bonds and manipulation (`src/game/lifeSimEngine.ts:502-519`, `:489-501`), and initial patrons hold favours over agents `src/game/polityEngine.ts:813`.
- This is authentic *clientela*: a claim on future compliance, not a payment.

### 5. Debt, embezzlement, and the "new identity"
- Personal 5%/cycle, imperial 3%/cycle, crisis at 400 for 2 cycles → `gambling_addict` brand: `src/game/financeEngine.ts:11-14`, `132-156`.
- Embezzlement: −4 ethics, +3 shadow, +1 ethical debt, **no audit, no trail, no repeat consequence**: `src/game/financeEngine.ts:92-110`.
- Forged identity: 300 DA clears the Torturer/Executioner brands — reputational laundering with a price tag: `src/game/polityEngine.ts:2136-2162`, documented at `docs/torturer-role.md:43-56`.
- Debt crisis unlocks "sell your house to survive": `src/components/PolityView.tsx:1187-1206`, `src/game/familySale.ts:10-40`.

### 6. Trade and tariffs — a tariff with nothing to evade
- AMS routes: 5% §A.7 "semantic tax" skimmed to the treasury each cycle: `src/game/strategyEngine.ts:3010-3059`, type at `src/game/types.ts:1445-1455`.
- Resource prices genuinely float (hostile count, cycle wave, route count, opposition, laws enacted): `src/game/strategyEngine.ts:3061-3068`.
- **But there is no buy/sell resource action anywhere** (grep: no `buyResource`/`sellResource`). The "Dynamic AMS Commodity Exchange" is display-only: `src/components/WarTableView.tsx:304-320`.

### 7. What does not exist at all
- No `latrones`, `collegia`, `publicani`, *de repetundis*, or *ambitus* anywhere (grep returns only a Cura Annonae lore line, `src/game/companionLore.ts:179`).
- No informant market, no witness protection, no per-jurisdiction smuggling, no cartel price discipline, no turf, no gang membership, no internal discipline or betrayal mechanic.
- "Cartel" is only a faction name: `docs/political-manipulation-design.md:12` ("Ural Promethium Cartel") with no price-fixing behaviour.
- No underground guide. `DOCUMENTATION.md:11-49` has no vice/underworld entry, and `docs/feature-overview-good-and-evil.md` has no vice row — the most developed criminal system in the game is undocumented.

---

## Is it a real economy or a button?  (evidence)

| Test | Verdict | Evidence |
| :--- | :--- | :--- |
| **Supply** | Partial | Labs produce abstractly (`viceEngine.ts:75-94`); no inputs, no precursor cost, no capacity constraint beyond 9999 stock cap. |
| **Demand** | Absent | Comfort district tithe is `20 + crowdFervor/4` (`:68-73`) — independent of stock, price, addiction, or number of users. No elastic demand. |
| **Pricing** | Absent | `price` is set once from `basePrice` (`:14-18`) and **never mutated**. Not by stock, quality (55 vs 100), heat, dealers, or volume. |
| **Arbitrage** | Broken — negative risk premium | Buy 5 = −90 DA, sell 5 = +144 DA (**1.6×**, `:208`). Measured: **+54 DA per click, price stays 18**. The UI wires both buttons side by side (`HouseholdHubPanel.tsx:67-68`). |
| **Risk / enforcement** | Near-zero | `heat` is the only detector and it *decays by itself*: at ≥70 → +3 suspicion and heat −12 (`:154-161`). Buying raises heat +1 (`:188`), selling +2/qty (`:217`), regulators erase 25 for 200 DA (`:424-437`). No raid event exists despite the briefing text at `:158`. |
| **Dispute resolution** | Absent | No turf, no third-party arbiter, no violence market, no contract enforcement. |
| **Trust / reputation** | Partial, and mis-targeted | Brands + notoriety exist (`deedsEngine.ts:11-34`, `61-64`) and raise opposition (`strategyEngine.ts:143-152`), but they attach to the *player's soul*, never to a counterparty's willingness to deal. |
| **Criminal NPC motivation** | Cosmetic | Operatives are bought once for 180–280 DA with `loyalty: 60` (`operativeEngine.ts:56-65`); loyalty is **set once at hiring, only ever displayed, and never consulted** by `runOperative` (`PolityView.tsx:1149`; grep: no mechanic). No defection, no flip, no skimming, no betrayal. |
| **Money laundering** | Absent in finance | Tainted and clean DA are the same object. The only "laundering" is reputational (new identity, 300 DA). |
| **Coherent scale** | No | Legitimate tax = `10% of amsTreasury + dominance/10` (`financeEngine.ts:141`) — about **14 DA/cycle** at start (120 DA treasury, 18% dominance: `strategyEngine.ts:329-331`). One extort = **115 DA** (≈8 cycles of state revenue); one vice click = **54 DA** (≈4 cycles). A slave costs 60 DA and nets ≈2 DA/cycle after food (`slaveEconomyEngine.ts:11-27`) — a ~30-cycle payback. Crime is 4–8× the return on capital of every legitimate holding. |

**The debt trap is not even legible as a trap.** `sellFamilyMember` adds 150–300 DA but **never reduces `personalDebt`** (`familySale.ts:10-40`; grep confirms `personalDebt` is only mutated in `financeEngine.ts`), while interest compounds 5%/cycle. The UI promises "Debt Crisis — sell your house to survive" (`PolityView.tsx:1195`) and the sale does not help. Meanwhile the extort button prints the money needed to repay the debt, so the sanctioned escape is both unnecessary and ineffective.

**Conclusion:** the shadow economy is a **button economy with good set-dressing**. The one genuinely economic mechanic in the whole criminal domain is *favours* — and it was built for patronage, not crime.

---

## Governance consequences of corruption  (present/absent)

### Present (real, and working)
- **Ethical debt is a terminal risk**: `ethicalDebt ≥ 24 && dominance < 85` → the `codex_infamiae_exile` ending `src/game/strategyEngine.ts:157-167`. Corruption can end a campaign.
- **Ethical debt degrades the state's survival odds**: −0.8 per point on `computeImperiumSurvivalScore` `src/game/strategyEngine.ts:135-142`.
- **Ethical debt buys votes away**: it subtracts 0.6× from every swarm voter's score `src/game/swarmEngine.ts:622-624` — corruption *does* cost you institutional consent.
- **Notoriety mobilises the opposition**: `computeOppositionIndex` adds `notoriety/4` `src/game/strategyEngine.ts:143-152`, so crime makes foreign regulators move against you.
- **Suspicion → interrogation**: at 100 the sovereign is summoned and must confess (absolution + shared family guilt) or resist (full punishment) `src/game/strategyEngine.ts:1224-1257`, `docs/latest-mechanics-guide.md:91-95`. Blackmail correctly feeds this `:894`.

### Absent (the gap)
- **No institutional decay.** Nothing reduces tax yield, administrative competence, official loyalty, garrison quality, or detection capacity as corruption accumulates. Embezzling 500 DA costs exactly 500 DA plus −4 ethics (`financeEngine.ts:92-110`); the state is not weakened, only the sovereign's soul is stained.
- **No enforcement cost curve.** Bribing regulators is 200 DA forever (`viceEngine.ts:424-437`) — the price never rises with heat, frequency, or the bribe-taker's appetite, and there is no paper trail, no second official, no rival who learns.
- **Corruption is *free* if you are winning.** Because the exile ending requires `dominance < 85` (`strategyEngine.ts:161-163`), a dominant empire can hold maximum ethical debt indefinitely. Whether that is a deliberate statement about impunity or an accident is **UNVERIFIED**, but mechanically it means the only anti-corruption guard has a dominance-shaped hole.
- **Patronage has no client cost.** `owedFavors` is spent to pass a vote (`swarmEngine.ts:624`) with no reciprocal obligation ever coming due — no patron who calls the favour back, which is the whole historical logic of *amicitia*.

---

## Proposed mechanics

All are institutional/economic. None teaches a harmful act — every row models *who bears the cost*, not *how to do it*.

| Mechanic | Real-world logic it models | Where (file) | S/M/L |
| :--- | :--- | :--- | :--- |
| **Bid/ask spread + moving price.** Sell at ~0.55× the buy price; price drifts with stock, heat, and dealer count; quality multiplies price. | Any illicit good has a wholesale/retail spread and a risk premium; a market with a guaranteed 60% intraday return cannot exist. | `src/game/viceEngine.ts` (`SUBSTANCE_META`, `buySubstance`, `sellSubstance`) | S |
| **Protection racket as tax substitute.** The comfort district pays a recurring tithe *only while* the player funds enforcers; unpaid protection → rival dealers take the turf, `heat` rises (disorder attracts the watch), and district revenue falls. | Extortion becomes governance when the racket supplies order; competition between protection providers sets the price. Rome's *collegia* and the bandit who taxes a village are the same bargain in different uniforms. | `src/game/viceEngine.ts` + one `protectionPayment` field in `types.ts:1650-1660` | M |
| **Laundering chain.** Split the purse into `clean` and `tainted` DA. Fronts (tavern, slave market, AMS route) convert tainted → clean at a haircut, capped by the front's *visible* turnover; heat rises if tainted volume exceeds that ceiling. | Placement → layering → integration. The cap is the whole point: a front that turns over 200 DA cannot launder 5,000. | new `src/game/launderingEngine.ts`; read by `src/game/financeEngine.ts` | M |
| **Informant market with credibility.** Buy tips on rival factions, heat sources, or regulators; each tip carries a credibility score that decays when it proves false; a trusted informant is a reusable asset, a burned one is a liability (and may be *sold* to the other side). | Snitching is a market with reputational capital; false intelligence is worse than none. Witness-protection logic: protecting an asset costs upkeep. | new `src/game/informantEngine.ts`, feeding `imperialSuspicion` and `heat` | M |
| **Patrol corruption with an escalating price.** Pay a watch cohort → slower heat growth for N cycles, then the cohort returns demanding more, and leaks to a rival if refused. | Corrupt officials are an annuity, not a purchase; the first bribe is cheap because it buys a permanent claim. Compare Rome's *publicani*: the tax-farmer's abuse grows with the contract. | `src/game/viceEngine.ts:424-437` → new `corruptWatch` state | S |
| **Debt bondage made legible.** Show principal, interest, and cycles-to-freedom every cycle; selling family reduces *principal*; a creditor NPC offers a "rescue loan" at worse terms. The trap should look like a trap on the tin and still be tempting. | Debt peonage works by making the arithmetic visible and the alternatives worse; *nexum* was a legal trap, not a secret. | `src/game/financeEngine.ts` + `src/game/familySale.ts` | S |
| **Cartel discipline / turf.** Dealers can be organised into a cartel that fixes prices; discipline raises margin but a defector undercuts, and disciplining the defector raises heat. | Price-fixing is a governance problem first (defection) and an enforcement problem second (violence). | `src/game/viceEngine.ts` (dealer model) | M |
| **Provincial extortion court (*de repetundae*).** A recurring tribunal: officials (including the player) can be prosecuted for extortion, with conviction costing office and reputation — and bribery of the jury as the counter-move. | Rome's *quaestio de repetundae* was the institutional answer to provincial governors looting; the answer to corruption was another corruption. | `src/game/polityEngine.ts` (office/trial surfaces) | L |
| **Make operative loyalty real.** Loyalty degrades when the operative is overworked, unpaid, or ordered against their own faction; at low loyalty they defect, skim, or sell the dossier to the enemy. | Criminal organisations run on trust plus credible threat; betrayal is the main failure mode, and it should be *predictable* from the number on the card. | `src/game/operativeEngine.ts:56-65`, `189-198` | S |

---

## Safety review  (drift toward how-to, and the fix)

**I found no operational uplift in the engines, and this is worth stating plainly.** The substances are explicitly fictional and abstract (`src/game/viceEngine.ts:1-9`), labs "produce" with no precursor or process named (`:75-94`), theft and bribery are stat checks with prices, blackmail is a dice roll against `regulatoryGrip` (`src/game/strategyEngine.ts:792-838`), and the market listings are fantasy arms with fixed shop prices. Nothing here would help a reader do anything real.

Two places sit closer to the line:

1. **`docs/feature-overview-good-and-evil.md:93` quotes the six OSS "citizen-saboteur" instructions verbatim** ("insist on doing everything through channels," "haggle over precise wording," "act stupid," …) and describes them as "reimplemented." It is historical, public-domain, and cited honestly — but it is the one passage in the corpus that is a *usable list of organisational-obstruction behaviours* rather than a description of a doctrine. The in-engine text is already abstract (`src/game/propagandaEngine.ts:63` paraphrases it as one clause), so the doc is stricter-supposed-to-be than the code.
   **One-line fix:** keep the citation, replace the six-item list with a single clause — *"bureaucratic sabotage: the deliberate slow-walking of ordinary procedure until the institution stops moving"* — and let the reader take the historical reference from the bibliography in §3.

2. **`docs/torturer-role.md:43-56` describes the forged identity as Markus Vellus "forging" a new name and persona.** That is fine as fiction, and it is conceptually reputation laundering, which is legitimate for a strategy game. It should stay at the level of *"the scribes produce a new persona; the old ledger is struck"* and never acquire any procedural gloss about documents, seals, or registries — the value of the mechanic is the price and the moral cost, not the method.

**Guardrail for the mechanics I propose above:** keep every one of them at the level of prices, ceilings, and institutions. Specifically — the laundering mechanic is *accounting* (a haircut, a throughput cap), never placement methods; the informant market is *credibility scores*, never tradecraft; the racket is *who pays whom and what happens when they stop*, never coercion technique; and no mechanic should model routes, concealment, or evasion from a real authority.

---

## Top 3 changes

1. **Close the money printer (S).** Sell below buy, move the price with stock/heat/quality, and make `extort` (`lifeSimEngine.ts:566-575`) and the comfort tithe (`viceEngine.ts:68-73`) scale to actual demand instead of paying a flat sum. This is the one change that converts the vice district from a "click for DA" button into a market with a risk premium — and everything else in this report depends on it.

2. **Add the laundering chain with a haircut and a ceiling (M).** Tainted revenue that must pass through a visible front at a loss is the mechanic that makes crime a *business*: it gives every criminal action a downstream cost, gives the tavern/slave-market/trade-route systems a criminal use, and finally makes "how much crime can you get away with" an accounting question rather than a click-count. It also gives `heat` a purpose beyond flavour.

3. **Give corruption an institutional bill (M).** A small `institutionalIntegrity` stat (lower tax yield, slower patrol response, higher future bribe prices, worse interrogation outcomes) that decays with embezzlement, bribery, and racket abuse, and is only partly repaired by Purgatio (`lifeSimEngine.ts:671-687`). Bribe escalation is the cheap first slice: the second bribe to the same regulators should cost more than the first, and the third should come with a witness. This is what turns "corruption buys short-term power at the cost of institutional decay" from a design intention into arithmetic.

*Bonus, for almost no code:* wire `loyalty` into `runOperative` (`operativeEngine.ts:116-198`) so an underpaid or overworked operative can defect. One field, one branch, and suddenly the Cadre has internal politics.
