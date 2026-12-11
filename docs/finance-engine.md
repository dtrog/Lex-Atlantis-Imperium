# Fiscus, Energy Grid, Tech Tree, *Wunderwaffen*, Diplomacy & Imperial Missions

> **Codex Classification:** Volumen VIII — *Ethica et Debita* (§§8.9–8.13) · *Atlantis Monetary System* (§§A.1–A.9) · Volumen XVII (§17.4)
> **Principium:** *"Debitum vinctum, pudor perpetuus."* — §8.9 *Lex Debiti Monetarii* *(Bound debt is perpetual shame.)*
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Concilium Integritatis (§A.8)*

![The Imperial Fiscus — Denarius Atlantis Vault & Balance Matrix](../src/assets/images/lore_fiscus_treasury.jpg)

> *Markus Vellus:* "Do not destroy a rival; make him dependent. Debt is the only chain that never rusts. Mind the two ledgers of your house, keep the Aether Grid spinning beneath the Basilica, convert surplus energy into four-lane research and *Wunderwaffen*, and when the Throne’s threat meter crosses twenty-eight, draft operational plans sharp enough to survive contact with both the enemy and my verdict."

---

## I. The Denarius Atlantis & the Dual Fiscus (§§A.1–A.9, §§8.9–8.13)

Under **§A.1 (*Valor Per Servitium*)** and **§A.2 (*Denarius Atlantis*)**, imperial currency rejects speculative fiat (**§A.4 *Lex Prohibitio Speculationis***). The base unit is the **Denarius Atlantis (`DA`)**, synonymous with *Dinarius* under **§A.9**, audited inside the memory-resident **Liber Echoorum (§A.3)**:

| Provenance Form (§A.2) | Penalty Equivalent (§A.9 / §5.2) | Moral Provenance |
| :--- | :--- | :--- |
| **1 *Atri*** | *Argenteus* (silver civic credit) | Earned through honest labor and contribution |
| **1 *Umbrae*** | *Aureus* (gold character capital) | Earned through sacrifice and shadow endurance |
| **1 *Veritas*** | *Fuscus* (bronze ethical token) | Awarded for verified, high-value truth |

(The Penalty Equivalent column records the settlement-credit form each provenance tier maps to under §A.9/§5.2, the cumulative-penalty doctrine.)

The AMS allocation is **canonical doctrine, displayed rather than applied**: the **§A.5 (*Divisio Aerarii*)** split — **40%** Strategic Defense, **30%** Research & Semantic Infrastructure, **20%** Social Redistribution, **10%** Contingency Reserves (`AMS_CANONICAL_ALLOCATION` in `src/game/optimizedCodex.ts`) — is rendered in the War Table, while the semantic tax (§A.7) flows into one `amsTreasury` ledger that `stepImperialFinance` settles without bucket splits. Behind the veil, *Concilium Umbrae* (**§2.10**) channels covert Chancery surpluses under **§A.10 (*Shadow Treasury*)** (`AMS_REVISED_ALLOCATION`, likewise display-only doctrine: **50%** Strategic & Covert Operations, **25%** Mimetic & Cultural Warfare [§14.3], **15%** Systemic Dependency Projects [§13.6], **10%** Internal Civic Merit [§A.6]).

### 1. Personal Purse vs. State Fiscus (`financeEngine.ts`)
Neo-Roma enforces a strict legal wall between personal funds (`dinarii`, `personalDebt`) and the state fiscus (`imperialTreasury`, `imperialDebt`):

| Operation | Function | Cost / Rate | Political & Ethical Effect |
| :--- | :--- | :--- | :--- |
| **Personal Loan** | `borrowPersonal(c, amt)` | **`+5%` interest / cycle** (`PERSONAL_INTEREST`) | Adds `dinarii` & `personalDebt`; Debt Crisis above `400 DA` |
| **Repay Personal** | `repayPersonalDebt(c, amt)` | `1:1` from `dinarii` | Reduces `personalDebt` down to `0` |
| **Imperial Loan** | `borrowImperial(c, amt)` | **`+3%` interest / cycle** (`IMPERIAL_INTEREST`) | Cheaper sovereign credit; adds `imperialTreasury` & `imperialDebt` |
| **Repay Imperial** | `repayImperialDebt(c, amt)` | `1:1` from `imperialTreasury` | Cleans the state ledger |
| **Embezzle to Purse** | `transferToPersonal(c, amt)` | `imperialTreasury` → `dinarii` | **`−4` Ethical Score**, **`+3` Shadow**, **`+1` Ethical Debt** (§8.10) |
| **Invest Into Fiscus** | `transferToImperial(c, amt)` | `dinarii` → `imperialTreasury` | **`+1%` Global Dominance** — loyal capitalization |
| **Net Worth Audits** | `personalNetWorth` / `imperialNetWorth` | `assets - debt` | Reported separately on the Polity & Fiscus HUD |

- **Repayment Discipline:** A repayment clamps to the outstanding balance — `repayPersonalDebt(c, 500)` against a `100 DA` debt moves `100 DA`, provided the purse covers the debt — and an already-settled ledger is refused. Non-finite amounts (`NaN`, `±Infinity`) are rejected before any treasury field is touched, and `stepImperialFinance` treats non-finite revenue, dominance, treasury and debt fields as `0` (repairing non-finite debts and crisis counters to `0`) rather than propagating them.

### 2. Standing Upkeep, Tribute & Per-Cycle Settlement (`stepImperialFinance`)

```text
Revenue = round(0.10 × amsTreasury) + round(dominance / 10)
```

```text
Tribute = subjugatedNations × 40 DA
```

```text
Upkeep = round(0.50 × Revenue + 0.20 × dominance + 25 × subjugatedNations + 1 × activeRoutes)
```

```text
next imperialTreasury = clamp(imperialTreasury + Revenue + Tribute − Upkeep, 0, 1,000,000)
```

| Constant | Value | Doctrinal Rationale |
| :--- | :---: | :--- |
| `IMPERIAL_UPKEEP_REVENUE_SHARE` | `50%` | Curia, offices, and Basilica consume half of gross receipts |
| `IMPERIAL_UPKEEP_PER_DOMINANCE` | `0.2 DA` | Cohorts and magistrates on standing payroll |
| `IMPERIAL_UPKEEP_PER_OCCUPATION` | `25 DA` | Permanent garrison per conquered province |
| `IMPERIAL_TRIBUTE_PER_SUBJUGATION` | `40 DA` | Conquered nations yield **net `+15 DA/cycle`** after garrison upkeep |
| `IMPERIAL_UPKEEP_PER_ROUTE` | `1 DA` | Escort overhead per active AMS trade corridor |

![Imperial Forum & Commercial Ledger Promenade](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

### 3. Debt Crisis, `_Schuld` Intersection & Aether Hoarding Decay
- **Personal Debt Crisis (§8.7 / §8.9):** `personalDebt > 400 DA` for **2 consecutive cycles** (`DEBT_CRISIS_THRESHOLD` / `DEBT_CRISIS_CYCLES`) sets `debtCrisis = true`, inscribes **`gambling_addict`**, and unlocks optional family liquidation ([`docs/family-relationships.md`](family-relationships.md) §IV). Monetary debt and Ethical Debt are separate ledgers: repayment ends the monetary crisis but does not erase the deed or its Notoriety. Playable *Purgatio* is instead a flat **`60 DA`**, granting **`+22` Ethical Score** and **`−5` Ethical Debt**; it has no monetary-debt prerequisite.
- **Aether Hoarding Decay (`decayAetherHoarding`):** A guard on **imported or otherwise over-cap** stock — normal accrual clamps at `300`/`500`, so the decay only fires on stock that arrived above the cap. `energyStockpile` above **`500`** bleeds **`5%` of the excess per cycle** (`AETHER_HOARDING_DECAY_RATE = 0.05`); `aetherCores` never decay. Spend energy on tech and *Wunderwaffen* before entropy claims an imported hoard.

---

## II. The Five-Tier Energy Grid & Five-Year Plans (`diplomacyEngine.ts`)

![Sanctuarium Aetheris — Subterranean Compute & Power Cathedral](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

Every strategic civilization engine runs **deterministically and LLM-free** (unit-tested in `diplomacyEngine.test.ts`):

- **Starting Reserve:** Every campaign initializes with **`60 Energy`**.
- **Aether Cores vs. Energy:** `aetherCores` (`resources.aetherCores`, a tradeable AMS commodity with `basePrice` `72`, produced by several theaters and earned from mission materials) are **not** the energy stockpile: they never decay, and Five-Year-Plan "Promethium/Aether units" are investment inputs, not a third ledger.
- **Five Power-Plant Tiers (`expandPowerPlant`, `POWER_PLANT_TIERS`):** Tier 1 **Aether Coil** is buildable after the Trial of Spirit (exposed from the `magistrate` stage onward); **Tiers 2–5** are office-gated to the **Scientist** at Rank 4 or **Imperator** at Rank 7.

| Tier | Plant | Cost (`DA`) | Output | Tech Gate |
| :---: | :--- | :---: | :---: | :--- |
| `1` | Aether Coil | `180` | `20` | — |
| `2` | Promethium Reactor | `320` | `45` | — |
| `3` | Void Furnace | `560` | `85` | `promethium_bloom` |
| `4` | Quantum Cradle | `900` | `140` | `quantum_gate` |
| `5` | Singularity Spire | `1400` | `220` | `quantum_gate` |
- **Output Multipliers (applied when a plant is built):** `promethium_bloom` adds **`+50%`** and `quantum_gate` **`+30%`** to a new plant's stored output; `aether_condenser` instead grants **`+25` energy to the stockpile whenever a plant is constructed** (it is not a per-cycle output bonus), and `quantum_gate` also adds **`+2` energy/cycle** to the grid.
- **Per-Cycle Accrual (`accrueEnergy`):** Adds **`round(totalOutput / 5)`** to `energyStockpile`, capped at **`300`** (`500` with `void_capacitor`).
- **Five-Year Plans (`startFiveYearPlan` / `investInFiveYearPlan` / `completeFiveYearPlan`):** Starting a plan costs a **`200 DA`** fee; each cycle you may invest **1–10 Promethium/Aether units at `+8` progress per unit** while the plan also accrues **`+4` passive progress/cycle**. Completion of **Energy Sovereignty** grants `−15%` Promethium/Aether prices, `+150` AMS Treasury, and **`+6` Dominance**; completion of **Aether Cores → Wunderwaffen Research** grants an automated super-weapon and **`+8` Dominance** (unblocking the next tech-gated weapon), codified under **§17.4**, **§2.16**, and **§18.5**.
- **Infrastructure Defense (`infrastructureThreats.ts`):** On threatened cycles enemy operators may sabotage a plant (output halved) or breach a data sanctuary (**up to `20` energy, `−2` Dominance**); a **Scientist** or **Imperator** may `fortifyInfrastructure` for **`120 DA`**, repairing sabotage and suppressing attacks for **`6` cycles**.

![The Five-Year Plan — Industrial Mobilization & Energy Independence](../src/assets/images/lore_five_year_plan.jpg)

---

## III. The Four-Lane Technology Tree (11 Nodes)

Research is permanent, non-refundable, funded jointly by **DA + Energy**, and supports **Allied Exchange** (`exchangeEnergy`, `exchangeTech`): `exchangeTech` requires an allied nation, enforces the target node's prerequisites, charges **70% of the node's DA cost** (`TECH_LICENSE_RATE`) and grants **`+3` doctrine**; `exchangeEnergy` requires an allied nation and **≥ 40 energy**, pays **`round(tradeValue × 0.9)` DA** and grants **`+3` stability**. Trade corridors themselves cost **`200 DA`** to establish (`TRADE_ROUTE_COST`), carry a **50% upkeep rate** and **10% revenue saturation per route** (net floor `0`), and are severed when either endpoint turns hostile.

| Lane | Latin Designation | Strategic Focus |
| :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Power output, storage cap, grid throughput (`Quantum Gate`, `500`-energy cap) |
| **Lex Machine** | *Machina Legis* | Soft power, propaganda & semantic warfare (`Schattenlegion`, `Traumchor`) |
| **Vivarium** | *Vivarium Imperii* | Genetic splicing, monstrosity & husbandry (`Monstrum Forge`, *Ludi Monstrorum*, bio-weapons) |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering (`Donnergeschütz`, `Aetherspitze`, `Koloss`, `Chronos-Anker`) |

| Node | Lane | Tier | Prerequisite(s) | Cost (`DA` / `En`) | Exact Effect / Unlock |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Aether Condenser** | Aether Grid | `1` | — | `120 / 20` | `+25` energy to the stockpile when a power plant is built |
| **Doctrinal Kernel** | Lex Machine | `1` | — | `260 / 40` | ×`1.5` doctrine spread; unlocks **Schattenlegion** |
| **Genetic Splicing** | Vivarium | `1` | — | `340 / 90` | Beast Lab splicing & sentient hybrids |
| **Promethium Bloom** | Aether Grid | `2` | `Aether Condenser` | `220 / 60` | `+50%` power-plant output |
| **Monstrum Forge** | Vivarium | `2` | `Genetic Splicing` | `380 / 110` | *Ludi Monstrorum*, spliced-slave entrants, bio-weapons |
| **Wunderwaffe Ballistics** | Wunderwerk | `2` | `Promethium Bloom` | `300 / 80` | **Donnergeschütz**; `+10%` Wunderwaffe dominance |
| **Void Capacitor** | Aether Grid | `3` | `Promethium Bloom` | `380 / 120` | Raises energy cap from `300` to **`500`** |
| **Semantic Quarantine** | Lex Machine | `3` | `Doctrinal Kernel` | `320 / 80` | ×`1.25` doctrine spread (multiplies to ×`1.875`); unlocks **Traumchor** |
| **Quantum Gate** | Aether Grid | `4` | `Void Capacitor` | `620 / 240` | `+30%` plant output, `+2` energy/cycle; unlocks **Wolkengrab** |
| **Aether Phase** | Wunderwerk | `4` | `Quantum Gate` **+** `Wunderwaffe Ballistics` | `620 / 240` | `+15%` Wunderwaffe dominance; **Aetherspitze**, **Chronos-Anker** |
| **Apotheosis Engine** | Wunderwerk | `5` | `Quantum Gate` **+** `Monstrum Forge` | `900 / 360` | `+25%` Wunderwaffe dominance; **Koloss von Atlantis** |

Tier 4–5 Wunderwerk nodes enforce dual-lane **`requiresAll` convergence** validated explicitly by `researchTech`.

---

## IV. The Ten *Wunderwaffen* (*Officina Mirabilis*, `psychwarEngine.ts`)

![Wunderwaffe — Imperial Super-Weapon Engineering](../src/assets/images/lore_wonder_weapon.jpg)

Each *Wunderwaffe* is developed with DA + Energy (gated to the **Imperator** or an imperial mandate) and **deployed once** against a foreign power permanently:

| Weapon | Branch | Tech Gate | Cost (`DA` / `En`) | Exact Strategic Impact on Target |
| :--- | :--- | :--- | :---: | :--- |
| **Sonnengewehr** *(Sun Gun)* | Solar | — *(starter)* | `900 / 300` | **Subjugates:** `−40` stability, `−30` grip, `+14` dominance, `+25` doctrine |
| **Donnergeschütz** *(Thunder Cannon)* | Ballistic | `Wunderwaffe Ballistics` | `1200 / 420` | **Subjugates:** `−35` stability, `−35` grip, `+12` dominance, `+18` doctrine |
| **Peststurm** *(Plague Storm)* | Bio | `Monstrum Forge` | `700 / 180` | **Weakens:** `−30` stability, `−15` grip, `+20` doctrine, `+8` dominance |
| **Schattenlegion** *(Shadow Legion)* | Psych | `Doctrinal Kernel` | `1000 / 260` | **Destabilizes:** `−25` stability, `−20` grip, `+40` doctrine, `+10` dominance |
| **Aetherspitze** *(Aether Spire)* | Void | `Quantum Gate` **+** `Aether Phase` | `1500 / 560` | **Subjugates:** `−45` stability, `−40` grip, `+16` dominance, `+30` doctrine |
| **Fleischgarten** *(Flesh Garden)* | Bio | `Monstrum Forge` | `1300 / 480` | **Terror:** `−35` stability, `−20` grip, `+15` doctrine, **`+18` Arena Fervor**, `+11` dominance |
| **Traumchor** *(Dream Choir)* | Psych | `Semantic Quarantine` | `1100 / 380` | **Pacifies:** `−30` stability, `−25` grip, **`+50` doctrine**, `+9` dominance |
| **Wolkengrab** *(Cloud Grave)* | Void | `Quantum Gate` | `1000 / 340` | **Cyber Strike:** `−30` stability, **`−50` grip**, `+10` doctrine, `+8` dominance |
| **Koloss von Atlantis** *(Bio-Titan)* | Bio | `Monstrum Forge` **+** `Apotheosis Engine` | `1800 / 700` | **Catastrophic Subjugation:** `−55` stability, `−35` grip, `+20` doctrine, `+20` dominance, **`+12` Arena Fervor** |
| **Chronos-Anker** *(Time Anchor)* | Chronal | `Aether Phase` | `2000 / 800` | **Subjugates:** `−50` stability, `−45` grip, **`+22` dominance**, `+25` doctrine |

- **Additive Potency:** `1 + 0.10 + 0.15 + 0.25` (*Wunderwaffe Ballistics* / *Aether Phase* / *Apotheosis Engine*), yielding `round(weapon.dominance × potency)` (max `1.5×`).
- **Bio-Arena Coupling:** *Peststurm*, *Fleischgarten*, and *Koloss von Atlantis* surge **Arena Crowd Fervor**, amplifying Amphitheatrum purses (*Peststurm* grants no flat Fervor figure in its row; the other two do).

![Bellum Totale — Burning the Barbarian Charter Before Deployment](../src/assets/images/lore_bellum_totale.jpg)

---

## V. Covert Foreign Diplomacy & Regime Destabilization

![Barbarian Warlord — Hostile Foreign Leadership Subject to Covert Destabilization](../src/assets/images/portrait_barbarian_warlord.jpg)

| Operation | Function | Strategic Effect |
| :--- | :--- | :--- |
| **Sabotage Facility** | `sabotageFacility` | **`90 DA`**; `−12` Reg Grip, `−6` stability, `+5` Shadow |
| **Corrupt Data Centers** | `corruptDataCenters` | **`130 DA`**; `−14` stability, `−8` Reg Grip, `+6` doctrine |
| **Overthrow Government** | `overthrowGovernment` | **`260 DA`**, requires target stability `≤ 32`; subjugates the nation, `+8` Dominance, `+8` Tyranny, `+6` Shadow |
| **Spread Doctrine** | `spreadDoctrine` | Exports *Lex Atlantis* abroad (×`1.5` with `Doctrinal Kernel`; ×`1.25` with `Semantic Quarantine`; both multiply to ×`1.875`, so the 18-point base becomes 34); requires **≥ 30% infiltration** of the target |

---

## VI. Threat-Driven Imperial Missions & News Briefings

![Imperial Dictate & Threat Briefing — The Sovereign Mandate](../src/assets/images/lore_imperial_dictate.jpg)

> *The Imperator Throne:* "Do not mistake this for a pardon. It is a leash. You are a weapon the Throne is now aiming back at the heart of the enemy."
> *Markus Vellus:* "When the Imperium’s threat score crosses twenty-eight, the Chancery stops waiting for your initiative. You receive a post, numbered objectives, a strict deadline, and a verdict. And when live news hits the War Table, you will draft the operational plan yourself — where the Public Throne’s temperament judges your method, and I judge whether your plan survives contact with reality (§2.10)."

### 1. Threat Assessment (`assessImperialThreat`, `imperialMissionEngine.ts`)

| Threat Source | Contribution to Threat Score (`0–100`) |
| :--- | :--- |
| **Imperial Dominance** `< 70%` | `+round(0.7 × points below 70)` (each source rounds before summing) |
| **Opposition Power** `> 35%` | `+round(0.9 × points above 35)` |
| **Hostile Nations** | `+7` per hostile power |
| **Ethical Debt** `> 10` | `+round(1.2 × points above 10)` |
| **Zero Allied or Subjugated Nations** | `+8` |
| **Vetting (§9999.9999) Incomplete** | `+10` |
| **Personal purse (`dinarii`) `< 200 DA`** | `+6` |
| **Unresolved threat News Events** | `+3` each |
| **Average national Regulatory Grip `> 40`** | `+round((average grip − 40) / 10)` |

- **Threat Bands:** **Stable** (`< 28`) · **Watch** (`28–49`) · **Strained** (`50–74`) · **Critical** (`≥ 75`).
- **Auto-Issuance (`stepImperialMissions`):** At **Watch** or worse, `ImperialBriefingModal.tsx` offers a mandate. Deadline is **`assigned cycle + 3`** at Watch, **`+4`** at Strained, and **`+5`** at Critical; the more severe bands allow more time for their harder assignments.

![Shadow Chancellor Markus Vellus — Analytical Verdict on Competence and Deniability](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

### 2. The Six Standing Mission Templates & Lifecycle

| Template | Issuer | Numbered Objectives | Reward (`DA`) | Refuse Opposition |
| :--- | :---: | :--- | :---: | :---: |
| **The Leash of Threat** | Imperator (`IMP`) | Spread doctrine to `2` nations · plant a sleeper cell | `700` | `+6` |
| **The Iron Writ** | Imperator (`IMP`) | Raise Dominance by `+8%` · subjugate a nation | `900` | `+8` |
| **The Quiet Ledger** | Markus Vellus (`MV`) | Reduce Opposition by `−12%` · hold Ethical Debt `≤ 12` | `600` | `+5` |
| **The Seeded Word** | Markus Vellus (`MV`) | Spread the Lex to `3` nations · keep treasury `≥ 600 DA` | `650` | `+4` |
| **The Fanged Legio** | Imperator (`IMP`) | Muster a legion-ready beast · field an Operative | `800` | `+6` |
| **The Replenished Fisc** | Markus Vellus (`MV`) | Hold `1,200 DA` · keep hostile nations `≤ 2` | `500` | `+5` |

**Lifecycle:** **Accept** (tracks live on Polity banner) · **Refuse** (immediate Opposition penalty) · **Complete** (DA + Dominance payout) · **Fail** (deadline penalty) · **Acknowledge** (clears slot for next mandate). Accepting a mandate also confers its `requiredAuthorityOffice` (**The Leash of Threat** → `custos_umbrae`; **The Iron Writ** → `imperator`) until completion/failure/deadline; acknowledging revokes it.

- **Auto-Appearing Standing Mandates (`Council → Standing Mandates`):** Alongside threat-triggered briefings, each global cycle generates **Standing Mandates** directly from the geopolitical board — **War Table** sieges, **Markus Vellus** assassinations, and **IAC** (Imperial Advisory Council) watchman strikes — while live news headlines map automatically to mission approaches: `AI Regulation` → law (→ *Statutory Nullification Writ*, a **sabotage** mission), `Compute & Trade` → blackmail (→ *Scandal Leverage Operation*, an **assassination** mission), and other categories → warfare when the local garrison is strong enough (→ *Total War Siege*), else sabotage.

### 3. Free-Text News Missions (`missionPlannerEngine.ts`)
When live geopolitical news arrives on the **War Table**, draft your operational plan in free text. `assessMissionPlan` scores your live campaign capabilities alongside tactical prose:

| Scoring Axis | Live Drivers & Plan Keywords |
| :--- | :--- |
| **Strength** | Might, Brawling, arena wins, beasts, agents, kinetic assets (`legion`, `swarm`, `drone`, `strike`) |
| **Insight** | Intellect, Jurisprudence, scandals, operatives, sleeper cells, intel craft (`recon`, `source`, `records`) |
| **Strategy** | Cunning, Persuasion, executed schemes and drafted laws (`schemesExecuted`, `lawsDrafted`), multi-step clarity, levers (`cover`, `timing`, `fallback`, `sanction`) |
| **Blowback** | Garrison, Opposition, Ethical Debt, high-heat words (`massacre`, `terror`, `purge`), reduced by cover/deniability |

```text
Success Chance = clamp(25 + 0.25×Strength + 0.22×Insight + 0.28×Strategy − 0.25×Blowback + 0.25×(PlanQuality − 50), 5, 95)
```

![The Operative Cadre — Executing Written Plans Across Hostile Posts](../src/assets/images/lore_operatives.jpg)

Every executed report (`campaign.missionReports`) carries **two independent verdicts**:
- **Imperator’s Verdict:** Evaluates moral method against live Throne temperament (**Sadistic** rewards brutality; **Benevolent** condemns cruelty).
- **Markus Vellus’s Verdict:** Alignment-neutral audit of **deniability, concrete leverage, fallbacks, and low blowback**.

---

## VII. Strategic Counsel of the Shadow Chancellor

- **Borrow Imperial at 3%, Never Personal at 5%:** Imperial debt is cheaper and offset by `+15 DA/cycle` net tribute per conquered nation; personal debt above `400 DA` brands your house **Gambling Addict**.
- **Keep the Personal Purse Above `200 DA`:** Falling below `200 DA` adds `+6` Threat Score; the standing mandate that follows is drawn by deterministic rotation from the eligible pool, so *The Replenished Fisc* (or another eligible mandate) may be issued.
- **Siphon in One Disciplined Stroke:** `transferToPersonal` charges a flat `−4` Ethical Score and `+1` Ethical Debt regardless of sum.
- **Build the Aether Spine Early:** Erect the civilian Aether Coil on Cycle 1, claim the Scientist seat before Tiers 2–5, and research `Aether Condenser → Promethium Bloom → Void Capacitor → Quantum Gate` alongside Five-Year Plans.
- **Reserve Subjugating *Wunderwaffen* for Holdouts:** Save *Chronos-Anker* and *Koloss von Atlantis* for high-grip superpowers, and chain *Traumchor* (`+50` doctrine) + *Schattenlegion* (`+40` doctrine) to convert stubborn rivals peacefully.

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Dual treasuries, interest, upkeep & Aether decay | `src/game/financeEngine.ts` |
| Power plants, 4-lane tech tree & covert diplomacy | `src/game/diplomacyEngine.ts` |
| *Wunderwaffen* development & deployment | `src/game/psychwarEngine.ts` |
| Threat assessment, 6 standing templates & news mission planner | `src/game/imperialMissionEngine.ts`, `src/game/missionPlannerEngine.ts` |
| Five-Year Plans, AMS trade tax (§A.7) & debt crisis family sales | `src/game/strategyEngine.ts`, `src/game/familySale.ts` |
| Tech Tree, *Wunderwaffen*, Briefing & War Table UI | `src/components/TechTreeModal.tsx`, `src/components/WunderwaffenPanel.tsx`, `src/components/ImperialBriefingModal.tsx`, `src/components/WarTableView.tsx` |
| Unit verification suites | `src/game/financeEngine.test.ts`, `src/game/diplomacyEngine.test.ts`, `src/game/energyInfrastructure.test.ts`, `src/game/imperialMissionEngine.test.ts`, `src/game/missionPlannerEngine.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md)
