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

The AMS allocation has three separate layers. The **§A.5 (*Divisio Aerarii*)** split — **40%** Strategic Defense, **30%** Research & Semantic Infrastructure, **20%** Social Redistribution, **10%** Contingency Reserves (`AMS_CANONICAL_ALLOCATION` in `src/game/optimizedCodex.ts`) — is canonical Codex doctrine: it is codified as law text and appears in no UI. The War Table renders only the **§A.10 (*Shadow Treasury*)** lens (`AMS_REVISED_ALLOCATION`: **50%** Strategic & Covert Operations, **25%** Mimetic & Cultural Warfare [§14.3], **15%** Systemic Dependency Projects [§13.6], **10%** Internal Civic Merit [§A.6]). Applied flows are separate again: the semantic tax (§A.7) accrues into `amsTreasury`, which `stepImperialFinance` uses as a revenue base (**10%**) without settling or bucket-splitting it; the resulting `imperialTreasury` is the fiscus that pays upkeep.

### 1. Personal Purse vs. State Fiscus (`financeEngine.ts`)
Neo-Roma enforces a strict legal wall between personal funds (`dinarii`, `personalDebt`) and the state fiscus (`imperialTreasury`, `imperialDebt`):

| Operation | Function | Cost / Rate | Political & Ethical Effect |
| :--- | :--- | :--- | :--- |
| **Personal Loan** | `borrowPersonal(c, amt)` | **`+5%` interest / cycle** (`PERSONAL_INTEREST`) | Adds `dinarii` & `personalDebt`; Debt Crisis above `400 DA` |
| **Repay Personal** | `repayPersonalDebt(c, amt)` | `1:1` from `dinarii` | Reduces `personalDebt` down to `0` |
| **Imperial Loan** | `borrowImperial(c, amt)` | **`+3%` interest / cycle** (`IMPERIAL_INTEREST`); credit line `IMPERIAL_CREDIT_RATIO × amsTreasury − imperialDebt` (`10×`; seed `120` → `1,200 DA`) | Cheaper sovereign credit, but bounded: a loan above the remaining line is refused with the state untouched and the message names the credit left; otherwise adds `imperialTreasury` & `imperialDebt` |
| **Repay Imperial** | `repayImperialDebt(c, amt)` | `1:1` from `imperialTreasury` | Cleans the state ledger |
| **Embezzle to Purse** | `transferToPersonal(c, amt)` | `imperialTreasury` → `dinarii` | **`−clamp(round(2 + sqrt(amt)/4), 4, 100)` Ethical Score** (`−4` at 1 DA, `−8` at 500, `−20` at 5,000), **`+3` Shadow**, **`+1` Ethical Debt** (§8.10). **Refused while `imperialDebt > 0` (the debt seal), at/below `EMBEZZLE_REFUSAL_ETHICS = −60`, or when the penalty would breach that floor** — the refusal leaves the state identical |
| **Invest Into Fiscus** | `transferToImperial(c, amt)` | `dinarii` → `imperialTreasury` | **`+clamp(floor(amt/500), 0, 100)` Global Dominance** — one point per full `500 DA`, capped at 100; below 500 DA earns none |
| **Net Worth Audits** | `personalNetWorth` / `imperialNetWorth` | `assets - debt` | Test-only helpers; the Finance panel displays the raw purse, debt, fiscus and imperial-debt fields |

- **Repayment Discipline:** A repayment clamps to the outstanding balance — `repayPersonalDebt(c, 500)` against a `100 DA` debt moves `100 DA`, provided the purse covers the debt — and an already-settled ledger is refused. Non-finite amounts (`NaN`, `±Infinity`) are rejected before any treasury field is touched, and `stepImperialFinance` treats non-finite `amsTreasury`, `dominance`, `imperialTreasury`, `personalDebt` and `imperialDebt` as `0`. A non-finite crisis counter is also treated as `0` before use, then re-derived from the repaired debt — so high debt yields `1`, not `0`.
  - **W2-ECON-91-01 — no free loop:** the Imperial Loan → Embezzle bridge is closed at the engine boundary. Borrowing is limited to `IMPERIAL_CREDIT_RATIO × amsTreasury − imperialDebt` (`IMPERIAL_CREDIT_RATIO = 10`; the seed's `amsTreasury 120` gives a `1,200 DA` line, so one `1,000 DA` loan fits and a second without repayment is refused with the same campaign state). While `imperialDebt > 0`, `transferToPersonal` refuses with a message naming the debt; `repayImperialDebt` still works and lifts the seal. Embezzlement is refused once `ethicalScore <= EMBEZZLE_REFUSAL_ETHICS` (`−60`) or when the take's ethics penalty would push the score below that floor, so the old crawl to `−100` and the free-theft zone past it are gone (a −60 floor rather than the report's example −50 keeps the existing census worked-example fixture — a profile that starts at −46 — able to make its single 500 DA embezzlement observation) — `embezzleEthicsPenalty` is unchanged (`−4` at 1 DA, `−8` at 500, `−20` at 5,000, capped at 100). `imperialCreditRemaining(c)` exposes the line to UI callers.

- **Household upkeep (W2-ECON-98-01):** the personal ledger is not free to hold either. `personalUpkeep(campaign)` returns a flat **`300 DA`** per cycle (`HOUSEHOLD_UPKEEP_PER_CYCLE = 300`) for every campaign — rank, Dominance, office and purse do not move it. `advanceGlobalCycle` charges it **once**, through `chargePersonalUpkeep(campaign)`, at the end of the cycle after the imperial settlement and the other personal-ledger flows. The charge is floored at zero: a `50 DA` purse pays `50` and sits at `0`, never in debt, and a non-finite purse is repaired to `0`; the deduction never creates `personalDebt` and never writes `imperialDebt`, `imperialTreasury`, `amsTreasury`, Dominance or `polityTick`. On the untouched seed (`dinarii 460`, gross idle inflow `368 DA`/cycle) the household turns the idle ledger into `+68 DA` net: after 40 cycles the purse is `8,126 DA` (not `20,126`) and after 60 cycles `11,388 DA` (not `29,388`), never falling below its starting `460 DA`. Treasury & Loans surfaces the next charge as `data-testid="polity-household-upkeep"` (`Household Upkeep 300 DA/cycle`). The charge runs after `stepImperialFinance` — the §I.2 formula below is the state fiscus only and stays pre-maintenance.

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

**W2-ECON-91-01 — the fiscus pays its interest.** After tax, tribute and upkeep, the state's accrued interest is debited from the fiscus and applied to the debt instead of merely compounding in `imperialDebt`:

```text
Interest      = min(treasury after tax/tribute/upkeep, round(imperialDebt_before_accrual × 0.03))
next treasury = clamp(imperialTreasury + Revenue + Tribute − Upkeep, 0, 1,000,000) − Interest
next imperialDebt = max(0, accrueInterest(imperialDebt) − Interest)
```

`accrueInterest` still capitalises 3 % (`1,000 → 1,030`); paying the `30 DA` back from the fiscus leaves the principal at `1,000` and the treasury `30 DA` lower than the debt-free baseline (`2,002 → 1,972` at the seed). If the fiscus cannot cover the interest, it pays what it has, the treasury floors at zero, and the unpaid interest stays in `imperialDebt` (`treasury 0, debt 1,000 → treasury 0, debt 1,028`). Sustained imperial-only debt now feeds `debtCrisisCycles` under the personal-debt rule (`(personalDebt + imperialDebt) > 400` for `2` consecutive cycles); see §I.3.

| Constant | Value | Doctrinal Rationale |
| :--- | :---: | :--- |
| `IMPERIAL_UPKEEP_REVENUE_SHARE` | `50%` | Curia, offices, and Basilica consume half of gross receipts |
| `IMPERIAL_UPKEEP_PER_DOMINANCE` | `0.2 DA` | Cohorts and magistrates on standing payroll |
| `IMPERIAL_UPKEEP_PER_OCCUPATION` | `25 DA` | Permanent garrison per conquered province |
| `IMPERIAL_TRIBUTE_PER_SUBJUGATION` | `40 DA` | Conquered nations yield **net `+15 DA/cycle`** after garrison upkeep |
| `IMPERIAL_UPKEEP_PER_ROUTE` | `1 DA` | Escort overhead per active AMS trade corridor |

![Imperial Forum & Commercial Ledger Promenade](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

The census *tributum* is a separate levy, not part of this per-cycle settlement — see §I.4.

### 3. Debt Crisis, `_Schuld` Intersection & Aether Hoarding Decay
- **Personal Debt Crisis (§8.7 / §8.9):** `personalDebt > 400 DA` for **2 consecutive cycles** (`DEBT_CRISIS_THRESHOLD` / `DEBT_CRISIS_CYCLES`) sets `debtCrisis = true`, inscribes **`gambling_addict`**, and unlocks optional family liquidation ([`docs/family-relationships.md`](family-relationships.md) §IV). **W2-ECON-91-01:** the crisis counter now reads total debt — `personalDebt + imperialDebt > 400` for two consecutive `stepImperialFinance` calls also sets `debtCrisis` from sustained imperial-only debt (and clears on the next step after the debt is settled). The `gambling_addict` brand stays tied to ruinous *personal* debt. Monetary debt and Ethical Debt are separate ledgers: repayment clears the debt, but the `debtCrisis` flag itself clears only on the next `stepImperialFinance`, and the `gambling_addict` deed and its Notoriety persist. Playable *Purgatio* is instead a flat **`60 DA`**, granting **`+22` Ethical Score** and **`−5` Ethical Debt**; it has no monetary-debt prerequisite.
- **Aether Hoarding Decay (`decayAetherHoarding`):** The decay threshold is a flat **`500`**, independent of the accrual cap: normal accrual clamps at `300` (`500` with `void_capacitor`), so the decay fires only on imported or otherwise over-cap stock — energy between `300` and `500` cannot arise from ordinary accrual without `void_capacitor`. `energyStockpile` above **`500`** bleeds **`5%` of the excess per cycle** (`AETHER_HOARDING_DECAY_RATE = 0.05`), after facility upkeep is charged; `aetherCores` never decay. Spend energy on tech and *Wunderwaffen* before entropy claims an imported hoard.

### 4. The Lustrum — *tributum* on the Declaration (`censusTributum`)

The census is the Chancery's fifth-cycle valuation of the **household**; its cadence, its declarations, its classes and its audit are owned by [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) §II. This guide owns only what the declaration costs:

- The *tributum* is **`5%` of the declared valuation**, **uncapped**. It is a levy on a sworn sum — not the §A.7 semantic tax and not the 10% revenue line of `stepImperialFinance`: the two mechanisms have two owners, and neither route reads the other's base. The declaration never touches `amsTreasury`.
- A **class-0** declaration (`capite census`) pays the fixed **`15 DA` *capitis* poll** instead of the percentage; a household with nothing to declare is still billed the poll.
- The bill is paid from the purse to the fiscus — `paid = min(purse, tributum)` — so the **purse never goes negative**. Any part an **over-declaration** (*professio* at `150%`) cannot cover is added to **`personalDebt`**; an honest or low declaration whose purse cannot pay simply leaves the remainder unpaid.
- The class boundaries are a **Chancery doubling ladder on a Denarius Atlantis scale** — `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` — and the class is the number of boundaries the declared sum clears. Rome's figures (asses, sesterces) are not used. The Latin ordinals are Rome's and `classis prima` is the richest class in both systems; only the **stored class index** runs opposite to the Latin (`0` = *capite census* … `5` = *classis prima*) as a Chancery convenience, and the engine prints the Latin, never the integer. The ladder, not the *tributum*, is what the higher office gates read.
- Two neighbouring sums are not *tributum*: the audit's fine of up to `200 DA` is a **fine** taken from the purse (it does not enter the fiscus), while the *damnatio memoriae*'s `150 DA` is a **transfer** to the fiscus. Both are documented once in the gameplay manual.

---

## II. The Five-Tier Energy Grid & Five-Year Plans (`diplomacyEngine.ts`, `strategyEngine.ts`)

![Sanctuarium Aetheris — Subterranean Compute & Power Cathedral](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

Every system below runs **deterministically and LLM-free**; the power grid and diplomacy are unit-tested in `diplomacyEngine.test.ts` and `energyInfrastructure.test.ts`, and the Five-Year Plans in `energyInfrastructure.test.ts`:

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

- **Output Multipliers (applied when a plant is built):** `promethium_bloom` adds **`+50%`** and `quantum_gate` **`+30%`** to a new plant's stored output. The multipliers apply sequentially with per-step rounding — `round(round(base × 1.5) × 1.3)` when both are researched, not a flat ×1.8. `aether_condenser` instead grants **`+25` energy to the stockpile whenever a plant is constructed** (clamped to the current cap: at `490` of `500` it adds `10`), and `quantum_gate` also adds **`+2` energy/cycle** to the grid.
- **Per-Cycle Accrual (`accrueEnergy`):** Adds **`round(totalOutput / 5)`** to `energyStockpile`, capped at **`300`** (`500` with `void_capacitor`). The Quantum Gate trickle is a flat **`+2`** on top; `energyAccrualPerCycle` and `aetherCapacity` are the shared exports the UI reads.
- **Per-Cycle Aether Upkeep (`chargeAetherUpkeep`):** The grid is not free to hold in standby. Every cycle, after accrual and before hoard decay, standing facilities draw Aether: **`1` per power plant** (sabotaged plants still draw maintenance until repaired), **`2` per player-built drug laboratory**, and **`3` while the eugenics programme is active** (heated gene-vats; abolishing it stops the draw). Upkeep is deterministic, floored at zero — a grid that cannot pay browns out rather than going negative, and the unpaid amount is surfaced in the War Table projection. Tuning constants: `AETHER_UPKEEP_PER_PLANT`, `AETHER_UPKEEP_PER_DRUG_LAB`, `AETHER_UPKEEP_GENE_VATS` in `financeEngine.ts`; the cycle order is accrual → upkeep → hoarding decay.
- **Grid Projection (`projectAetherCycle`, `src/game/aetherCycle.ts`):** One pure calculation drives the **War Table → Realm** readout: gross gain, upkeep breakdown, net Aether/cycle, storage cap, hoard decay and the projected reserve after one silent cycle, plus a brownout flag when upkeep exceeds the reserve. The projection and the cycle engine are asserted to agree in `aetherCycle.test.ts`.
- **Five-Year Plans (`startFiveYearPlan` / `investInFiveYearPlan` / `completeFiveYearPlan`):** Every campaign begins with both plans already drafted; `startFiveYearPlan` also supports a **`200 DA`** fee path, but it has no UI call site. Each investment call takes **1–10 units** — repeatable while stock lasts; there is no per-cycle investment cap — at **`+8` progress per unit**. The energy plan consumes `promethium`; the wonder plan consumes `aetherCores`. Plans also accrue **`+4` passive progress per cycle** and auto-complete. Completion of **Energy Sovereignty** grants `−15%` Promethium/Aether prices, `+150` AMS Treasury and **`+6` Dominance**. Completion of **Aether Cores → Wunderwaffen Research** grants the first catalog weapon whose tech gates are already met — with no tech, the gate-free *Sonnengewehr* — or **`+8` Dominance** if every weapon is already developed; this acquisition path does not require the Imperator office, though deployment does. Codified under **§17.4**, **§2.16**, and **§18.5**.
- **Infrastructure Defense (`infrastructureThreats.ts`):** A cycle is **threatened** when any nation is hostile or `oppositionPower > 50`; each threatened cycle carries a **~`40%`** attack chance. Enemy operators may sabotage a plant (output halved) or breach a data sanctuary (**up to `20` energy, `−2` Dominance**); a **Scientist** or **Imperator** may `fortifyInfrastructure` for **`120 DA`**, repairing sabotage and suppressing attacks for **`6` cycles**. Each new plant adds another output source, so totals stack; a plant of a tier lower than the current maximum is refused.

![The Five-Year Plan — Industrial Mobilization & Energy Independence](../src/assets/images/lore_five_year_plan.jpg)

---

## III. The Four-Lane Technology Tree (11 Nodes)

Research is permanent, non-refundable, funded jointly by **DA + Energy**, and supports **Allied Exchange** (`exchangeEnergy`, `exchangeTech`): `exchangeTech` obeys the same Trial-of-Spirit stage gate as `researchTech`, requires an allied nation, refuses any technology without prerequisites — **the three tier-1 roots are research-only** — enforces the target node's prerequisites (including every `requiresAll` lane), charges **70% of the node's DA cost** (`TECH_LICENSE_RATE`) and **no energy**, and raises that ally's Doctrine Spread by **`+3`**; a licence is therefore a shortcut into a *follow-on* tier, never a door into the tree. `exchangeEnergy` requires an allied nation and **≥ 40 energy**, pays **`round(tradeValue × 0.9)` DA** and raises that ally's stability by **`+3`**. In the current play surface `exchangeTech` is reachable from the **Envoy** role's Civic Instruments → **Legation Licences** card after vetting (and from the restored War Table at Magistrate+); the same engine call backs both, and both selects list only the options `techLicenseOptions` would accept.

Trade corridors cost **`200 DA`** to establish (`TRADE_ROUTE_COST`). Net yield is `max(0, saturatedGross − 5% semantic tax − 50% upkeep)`, where saturation is **`1 / (1 + 0.1 × (routes − 1))`** — reciprocal, not a flat 10% per route. Corridors are severed when either endpoint turns hostile. A pair of nations sharing no chokepoint trades overland at a flat **`−35%`** yield (`× 0.65`) and is immune to naval closure; sea lanes are also severed while any Corridor Ledger chokepoint they transit is closed by a hostile naval power (see [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) §VIII).

| Lane | Latin Designation | Strategic Focus |
| :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Power output, storage cap, grid throughput (`Quantum Gate`, `500`-energy cap) |
| **Lex Machine** | *Machina Legis* | Soft power, propaganda & semantic warfare (`Schattenlegion`, `Traumchor`) |
| **Vivarium** | *Vivarium Imperii* | Genetic splicing, monstrosity & husbandry (`Monstrum Forge`, spliced-slave race entrants, bio-weapons) |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering (`Donnergeschütz`, `Aetherspitze`, `Koloss`, `Chronos-Anker`) |

| Node | Lane | Tier | Prerequisite(s) | Cost (`DA` / `En`) | Mechanical Effect / Unlock |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Aether Condenser** | Aether Grid | `1` | — | `120 / 20` | `+25` energy to the stockpile when a power plant is built |
| **Doctrinal Kernel** | Lex Machine | `1` | — | `260 / 40` | ×`1.5` doctrine spread; unlocks **Schattenlegion** |
| **Genetic Splicing** | Vivarium | `1` | — | `340 / 90` | Beast Lab splicing & sentient hybrids |
| **Promethium Bloom** | Aether Grid | `2` | `Aether Condenser` | `220 / 60` | `+50%` power-plant output |
| **Monstrum Forge** | Vivarium | `2` | `Genetic Splicing` | `380 / 110` | **Ludi Monstrorum** card, spliced-slave race entrants, bio-weapons |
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

| Weapon | Branch | Tech Gate | Cost (`DA` / `En`) | Mechanical Impact on Target |
| :--- | :--- | :--- | :---: | :--- |
| **Sonnengewehr** *(Sun Gun)* | Solar | — *(no tech prerequisite)* | `900 / 300` | **Subjugates:** `−40` stability, `−30` grip, `+14` dominance, `+25` doctrine |
| **Donnergeschütz** *(Thunder Cannon)* | Ballistic | `Wunderwaffe Ballistics` | `1200 / 420` | **Subjugates:** `−35` stability, `−35` grip, `+12` dominance, `+18` doctrine |
| **Peststurm** *(Plague Storm)* | Bio | `Monstrum Forge` | `700 / 180` | **Weakens:** `−30` stability, `−15` grip, `+20` doctrine, **`+6` Arena Fervor**, `+8` dominance |
| **Schattenlegion** *(Shadow Legion)* | Psych | `Doctrinal Kernel` | `1000 / 260` | **Destabilizes:** `−25` stability, `−20` grip, `+40` doctrine, `+10` dominance |
| **Aetherspitze** *(Aether Spire)* | Void | `Quantum Gate` **+** `Aether Phase` | `1500 / 560` | **Subjugates:** `−45` stability, `−40` grip, `+16` dominance, `+30` doctrine |
| **Fleischgarten** *(Flesh Garden)* | Bio | `Monstrum Forge` | `1300 / 480` | **Terror:** `−35` stability, `−20` grip, `+15` doctrine, **`+18` Arena Fervor**, `+11` dominance |
| **Traumchor** *(Dream Choir)* | Psych | `Semantic Quarantine` | `1100 / 380` | **Pacifies:** `−30` stability, `−25` grip, **`+50` doctrine**, `+9` dominance |
| **Wolkengrab** *(Cloud Grave)* | Void | `Quantum Gate` | `1000 / 340` | **Cyber Strike:** `−30` stability, **`−50` grip**, `+10` doctrine, `+8` dominance |
| **Koloss von Atlantis** *(Bio-Titan)* | Bio | `Monstrum Forge` **+** `Apotheosis Engine` | `1800 / 700` | **Catastrophic Subjugation:** `−55` stability, `−35` grip, `+20` doctrine, `+20` dominance, **`+12` Arena Fervor** |
| **Chronos-Anker** *(Time Anchor)* | Chronal | `Aether Phase` | `2000 / 800` | **Subjugates:** `−50` stability, `−45` grip, **`+22` dominance**, `+25` doctrine |

- **Additive Potency:** `1 + 0.10 + 0.15 + 0.25` (*Wunderwaffe Ballistics* / *Aether Phase* / *Apotheosis Engine*), yielding `round(weapon.dominance × potency)` (max `1.5×`).
- **Deployer Alignment:** Every deployment also adds the weapon's `tyranny`/`shadow` values from `WUNDERWAFFEN_CATALOG` to the sovereign — *Chronos-Anker* `+9` Tyranny/`+12` Shadow, *Koloss* `+12`/`+6`, for example. Tyranny `≥ 25` adds `+10` Imperial Suspicion per cycle, so repeated deployments can start the interrogation path. Any non-subjugated nation — including an ally — is a valid target.
- **Bio-Arena Coupling:** *Peststurm* (`+6`), *Fleischgarten* (`+18`) and *Koloss von Atlantis* (`+12`) raise **Arena Crowd Fervor**, which feeds tavern drink sales and the vice Comfort District's take — not the arena purse; circuit purse bonuses derive from `tournamentsWon` rank, not Fervor.

![Bellum Totale — Burning the Barbarian Charter Before Deployment](../src/assets/images/lore_bellum_totale.jpg)

---

## V. Covert Foreign Diplomacy & Regime Destabilization

![Barbarian Warlord — Hostile Foreign Leadership Subject to Covert Destabilization](../src/assets/images/portrait_barbarian_warlord.jpg)

| Operation | Function | Strategic Effect |
| :--- | :--- | :--- |
| **Sabotage Facility** | `sabotageFacility` | **`90 DA`**; `−12` Reg Grip, `−6` stability, `+5` Shadow |
| **Corrupt Data Centers** | `corruptDataCenters` | **`130 DA`**; `−14` stability, `−8` Reg Grip, `+6` doctrine, `+6` Shadow |
| **Overthrow Government** | `overthrowGovernment` | **`260 DA`**, requires target stability `≤ 32`; subjugates the nation, `+8` Dominance, `+8` Tyranny, `+6` Shadow |
| **Spread Doctrine** | `spreadDoctrine` | **`110 DA`**; exports *Lex Atlantis* abroad (×`1.5` with `Doctrinal Kernel`; ×`1.25` with `Semantic Quarantine`; both multiply to ×`1.875`, so the 18-point base becomes 34); requires **≥ 30% infiltration** of the target; at **100 Doctrine Spread** the nation flips to `allied` |

All three domestic operations (`sabotageFacility`, `corruptDataCenters`, `overthrowGovernment`) reject an allied target.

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
- **Auto-Issuance (`stepImperialMissions`):** At **Watch** or worse, `ImperialBriefingModal.tsx` offers a mandate once vetting is complete and no mission is currently offered or accepted. Deadline is **`assigned cycle + 3`** at Watch, **`+4`** at Strained, and **`+5`** at Critical; the six templates themselves are band-independent — only the deadline lengthens.

![Shadow Chancellor Markus Vellus — Analytical Verdict on Competence and Deniability](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

### 2. The Six Imperial Mission Templates & Lifecycle

| Template | Issuer | Numbered Objectives | Reward (`DA`) | Refuse Opposition |
| :--- | :---: | :--- | :---: | :---: |
| **The Leash of Threat** | Imperator (`IMP`) | Spread doctrine to `2` nations · plant a sleeper cell | `700` | `+6` |
| **The Iron Writ** | Imperator (`IMP`) | Raise Dominance by `+8%` · subjugate a nation | `900` | `+8` |
| **The Quiet Ledger** | Markus Vellus (`MV`) | Reduce Opposition by `12` points · hold Ethical Debt `≤ 12` | `600` | `+5` |
| **The Seeded Word** | Markus Vellus (`MV`) | Spread the Lex to `3` nations · keep personal purse `≥ 600 DA` | `650` | `+4` |
| **The Fanged Legio** | Imperator (`IMP`) | Muster a legion-ready beast · field an Operative | `800` | `+6` |
| **The Replenished Fisc** | Markus Vellus (`MV`) | Hold `1,200 DA` personal purse · keep hostile nations `≤ 2` | `500` | `+5` |

**Eligibility:** *The Leash of Threat* requires a hostile nation; *The Quiet Ledger* requires Opposition `> 30`; *The Fanged Legio* requires at least `4` pets. Doctrine objectives require Doctrine Spread `≥ 40`. These six templates populate `assignedMission` and are distinct from the `standingMissions` board (`Council → Standing Mandates`, below).

**Lifecycle:** **Accept** (tracks live on Polity banner) · **Refuse** (immediate Opposition penalty) · **Complete** (DA + `+3` Dominance payout) · **Fail** (deadline penalty) · **Acknowledge** (clears slot for next mandate). Accepting a mandate also confers its `requiredAuthorityOffice` (**The Leash of Threat** → `custos_umbrae`; **The Iron Writ** → `imperator`) until the mission resolves; acknowledging revokes it.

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
Success Chance = clamp(round(25 + 0.25×Strength + 0.22×Insight + 0.28×Strategy − 0.25×Blowback + 0.25×(PlanQuality − 50)), 5, 95)
```

- **PlanQuality** is the planner's internal `0–100` prose score (multi-step clarity, keyword hits, risk language); `assessMissionPlan` rounds the final chance before clamping. `executeMissionPlan` also charges an operational cost (`30 + min(80, counterCost × 0.3) × costFactor`) and rolls a deterministic seeded value.

![The Operative Cadre — Executing Written Plans Across Hostile Posts](../src/assets/images/lore_operatives.jpg)

Every executed report (`campaign.missionReports`) carries **two independent verdicts**:
- **Imperator’s Verdict:** Evaluates moral method against live Throne temperament (**Sadistic** rewards brutality; **Benevolent** condemns cruelty). The pragmatic temperament disapproves only when blowback exceeds `65`.
- **Markus Vellus’s Verdict:** Alignment-neutral audit of **deniability, concrete leverage, fallbacks, and low blowback**.

---

## VII. Strategic Counsel of the Shadow Chancellor

- **Borrow Imperial for State Costs, Personal for Purse Costs:** Imperial debt (`3%`) is cheaper and has no crisis or penalty path. Most player actions — research, plants, covert operations, clemency, arena and beast purchases — debit the personal `dinarii`; personal debt (`5%`) is stage-gated and, above `400 DA` for two consecutive cycles, brands the house **Gambling Addict**. Tribute is an imperial inflow: each subjugated nation offsets `15 DA/cycle` of imperial interest, never personal interest. `transferToPersonal` is the only bridge — its ethics cost scales with the take (`clamp(round(2 + sqrt(amt)/4), 4, 100)`: `4` at 1 DA, `8` at 500, `20` at 5,000), plus `+1` Ethical Debt and `+3` Shadow. The way back, `transferToImperial`, awards `floor(amt/500)` Dominance per call (cap 100): 500 DA earns `+1%`, while 100 × 1 DA and one 100-DA transfer both earn `0`.
- **Keep the Personal Purse Above `200 DA`:** Falling below `200 DA` adds `+6` Threat Score. The mandate that follows is not automatic: `issueImperialMission` requires total threat `≥ 28`, vetting complete, and no mission currently offered or accepted; rotation then draws from the eligible pool.
- **Build the Aether Spine Early:** Erect the civilian Aether Coil on Cycle 1 only if you also complete the Trial of Spirit and claim a Rank-2 office in that same cycle. The **War Table** opens at `magistrate` (otherwise Cycle 3), but the **Archivist** role's Civic Instruments → **Officina Scientiae** research window is usable from vetting, so claim the **Scientist** seat early and research `Aether Condenser → Promethium Bloom → Void Capacitor → Quantum Gate` alongside Five-Year Plans; the **Envoy** role's Legation Licences and **Steward** role's Port Ledger cover licensing and trade before the War Table returns.
- **Reserve Subjugating *Wunderwaffen* for High-Value Targets:** Subjugation is unconditional for any non-subjugated nation — grip, stability and garrison are not inputs. Pick the weapon by dominance-per-DA and tech gate; pick the target by political value. To convert without subjugating, *Traumchor* (`+50` doctrine) + *Schattenlegion* (`+40`) raise Doctrine Spread to `90`, then finish with `spreadDoctrine` (`110 DA`, ≥ `30%` infiltration) at `100`; "peacefully" still omits their `−30`/`−25` stability and grip damage and the tyranny/shadow cost.

---

## VIII. Scope, Non-Goals & Known Limits

This guide owns the dual fiscus, the census *tributum* on a declaration, energy grid, tech tree, *Wunderwaffen*, covert diplomacy and imperial missions. It does not own the census itself — its cadence, classes, declarations and audit live in [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) — benevolence upkeep (`maintenance.ts`; see the moral-spectrum guide), the Pragmatic Tithe (`titheEngine.ts`), or the arena/vice economies.

- **Imperial debt is non-crisis debt:** it accrues `3%` interest, but no crisis, debt service or penalty path reads `imperialDebt`; only personal debt has a crisis brand.
- **`amsTreasury` is a stock base, not a settled ledger:** `stepImperialFinance` takes `10%` of it as revenue and never decrements or splits it; the §A.5/§A.10 allocations are display-only.
- **The §I.2 formula is pre-maintenance:** `advanceGlobalCycle` runs `applyMaintenance` after `stepImperialFinance`, debiting `imperialTreasury` and adding Opposition when obligations go unfunded.
- **The six mission templates are a separate system** from the `standingMissions` board shown under `Council → Standing Mandates`.

---

## IX. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Dual treasuries, interest, upkeep & Aether decay | `src/game/financeEngine.ts` |
| Power plants, 4-lane tech tree & covert diplomacy | `src/game/diplomacyEngine.ts` |
| *Wunderwaffen* development & deployment | `src/game/psychwarEngine.ts` |
| Threat assessment, 6 standing templates & news mission planner | `src/game/imperialMissionEngine.ts`, `src/game/missionPlannerEngine.ts` |
| Five-Year Plans, AMS trade tax (§A.7) & debt crisis family sales | `src/game/strategyEngine.ts`, `src/game/familySale.ts` |
| Infrastructure threats & fortification | `src/game/infrastructureThreats.ts` |
| Strategic-counsel and news mapping | `src/game/strategicCounselEngine.ts` |
| Office/stage action gates | `src/game/actionGating.ts` |
| AMS allocation constants | `src/game/optimizedCodex.ts` |
| Finance, Polity & Council HUD | `src/components/PolityView.tsx`, `src/components/CouncilView.tsx` |
| Tech Tree, *Wunderwaffen*, Briefing & War Table UI | `src/components/TechTreeModal.tsx`, `src/components/WunderwaffenPanel.tsx`, `src/components/ImperialBriefingModal.tsx`, `src/components/WarTableView.tsx` |
| Unit verification suites | `src/game/financeEngine.test.ts`, `src/game/diplomacyEngine.test.ts`, `src/game/energyInfrastructure.test.ts`, `src/game/imperialMissionEngine.test.ts`, `src/game/missionPlannerEngine.test.ts`, `src/game/psychwarEngine.test.ts`, `src/game/strategyEngine.test.ts`, `src/game/infrastructureThreats.test.ts`, `src/game/actionGating.test.ts`, `src/game/familySale.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md)
