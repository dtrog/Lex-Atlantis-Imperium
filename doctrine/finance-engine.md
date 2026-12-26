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

The AMS allocation has three separate layers. The **§A.5 (*Divisio Aerarii*)** split — **40%** Strategic Defense, **30%** Research & Semantic Infrastructure, **20%** Social Redistribution, **10%** Contingency Reserves — is canonical Codex doctrine: it is codified as law text and appears in no UI. The War Table renders only the **§A.10 (*Shadow Treasury*)** lens (**50%** Strategic & Covert Operations, **25%** Mimetic & Cultural Warfare [§14.3], **15%** Systemic Dependency Projects [§13.6], **10%** Internal Civic Merit [§A.6]). Applied flows are separate again: the semantic tax (§A.7) accrues into the AMS treasury, which the per-cycle settlement uses as a revenue base (**10%**) without settling or bucket-splitting it; the resulting state fiscus is the treasury that pays upkeep.

### 1. Personal Purse vs. State Fiscus

Neo-Roma enforces a strict legal wall between the personal purse (its funds and its debt ledger) and the state fiscus (its treasury and its imperial debt):

| Operation | Cost / Rate | Political & Ethical Effect |
| :--- | :--- | :--- |
| **Personal Loan** | **`+5%` interest / cycle** | Adds purse funds & personal debt; Debt Crisis above `400 DA` |
| **Repay Personal** | `1:1` from the purse | Reduces personal debt down to `0` |
| **Imperial Loan** | **`+3%` interest / cycle**; credit line `10 × AMS treasury − imperial debt` (the seed's `120` → `1,200 DA`) | Cheaper sovereign credit, but bounded: a loan above the remaining line is refused with the state untouched and the message names the credit left; otherwise adds to the fiscus & imperial debt |
| **Repay Imperial** | `1:1` from the fiscus | Cleans the state ledger |
| **Embezzle to Purse** | fiscus → purse | **`−clamp(round(2 + sqrt(amt)/4), 4, 100)` Ethical Score** (`−4` at 1 DA, `−8` at 500, `−20` at 5,000), **`+3` Shadow**, **`+1` Ethical Debt** (§8.10). **Refused while imperial debt stands (the debt seal), at/below `−60` Ethical Score, or when the penalty would breach that floor** — the refusal leaves the state identical |
| **Invest Into Fiscus** | purse → fiscus | **`+clamp(floor(amt/500), 0, 100)` Global Dominance** — one point per full `500 DA`, capped at 100; below 500 DA earns none |
| **Net Worth** | assets − debt | The Finance panel displays the raw purse, debt, fiscus and imperial-debt fields |

- **Repayment Discipline:** A repayment clamps to the outstanding balance — a `500 DA` repayment against a `100 DA` debt moves `100 DA`, provided the purse covers the debt — and an already-settled ledger is refused. Malformed amounts are rejected before any treasury field is touched, and the per-cycle settlement treats a non-finite ledger entry as `0`. A non-finite crisis counter is likewise treated as `0` before use, then re-derived from the repaired debt — so high debt yields `1`, not `0`.
  - **No free loop:** the Imperial Loan → Embezzle bridge is closed at the engine boundary. Borrowing is limited to the credit line — `10 × AMS treasury − imperial debt` (the seed's AMS treasury of `120` gives a `1,200 DA` line, so one `1,000 DA` loan fits and a second without repayment is refused with the same campaign state). While imperial debt stands, embezzlement refuses with a message naming the debt; repaying imperial debt still works and lifts the seal. Embezzlement is refused once Ethical Score sits at `−60` or when the take's ethics penalty would push the score below that floor, so the old crawl to `−100` and the free-theft zone past it are gone — a `−60` floor rather than `−50` keeps the existing census worked example (a profile that starts at `−46`) able to make its single 500 DA embezzlement observation. The penalty ladder is unchanged (`−4` at 1 DA, `−8` at 500, `−20` at 5,000, capped at 100).
  - **Household upkeep:** the personal ledger is not free to hold either. Household upkeep is a flat **`300 DA`** per cycle for every campaign — rank, Dominance, office and purse do not move it. The global cycle charges it **once**, at the end of the cycle after the imperial settlement and the other personal-ledger flows. The charge is floored at zero: a `50 DA` purse pays `50` and sits at `0`, never in debt, and a malformed purse is repaired to `0`; the deduction never creates personal debt and never writes the fiscus, the AMS treasury, Dominance or the polity tick. On the untouched seed (purse `460`, gross idle inflow `368 DA`/cycle) the household turns the idle ledger into `+68 DA` net: after 40 cycles the purse is `8,126 DA` (not `20,126`) and after 60 cycles `11,388 DA` (not `29,388`), never falling below its starting `460 DA`. Treasury & Loans surfaces the next charge as **Household Upkeep 300 DA/cycle**. The charge runs after the per-cycle settlement — the §I.2 formula below is the state fiscus only and stays pre-maintenance.

### 2. Standing Upkeep, Tribute & Per-Cycle Settlement

```text
Revenue = round(0.10 × AMS treasury) + round(Dominance / 10)
Tribute = subjugated nations × 40 DA
Upkeep = round(0.50 × Revenue + 0.20 × Dominance + 25 × subjugated nations + 1 × active routes)
next fiscus = clamp(fiscus + Revenue + Tribute − Upkeep, 0, 1,000,000)
```

**The fiscus pays its interest.** After tax, tribute and upkeep, the state's accrued interest is debited from the fiscus and applied to the debt instead of merely compounding in the debt ledger:

```text
Interest      = min(fiscus after tax/tribute/upkeep, round(imperial debt before accrual × 0.03))
next fiscus   = clamp(fiscus + Revenue + Tribute − Upkeep, 0, 1,000,000) − Interest
next debt     = max(0, accrued debt − Interest)
```

The debt ledger still capitalises 3% (`1,000 → 1,030`); paying the `30 DA` back from the fiscus leaves the principal at `1,000` and the treasury `30 DA` lower than the debt-free baseline (`2,002 → 1,972` at the seed). If the fiscus cannot cover the interest, it pays what it has, the treasury floors at zero, and the unpaid interest stays in the debt (`treasury 0, debt 1,000 → treasury 0, debt 1,028`). Sustained imperial-only debt now feeds the debt-crisis counter under the personal-debt rule (`(personal debt + imperial debt) > 400` for `2` consecutive cycles); see §I.3.

| Constant | Value | Doctrinal Rationale |
| :--- | :---: | :--- |
| Upkeep share of gross receipts | `50%` | Curia, offices, and Basilica consume half of gross receipts |
| Upkeep per point of Dominance | `0.2 DA` | Cohorts and magistrates on standing payroll |
| Upkeep per occupied province | `25 DA` | Permanent garrison per conquered province |
| Tribute per subjugated nation | `40 DA` | Conquered nations yield **net `+15 DA/cycle`** after garrison upkeep |
| Upkeep per active trade corridor | `1 DA` | Escort overhead per active AMS trade corridor |

![Imperial Forum & Commercial Ledger Promenade](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

The census *tributum* is a separate levy, not part of this per-cycle settlement — see §I.4.

### 3. Debt Crisis, `_Schuld` Intersection & Aether Hoarding Decay
- **Personal Debt Crisis (§8.7 / §8.9):** Personal debt above `400 DA` for **2 consecutive cycles** sets the debt crisis, inscribes **Gambling Addict**, and unlocks optional family liquidation ([`docs/family-relationships.md`](family-relationships.md) §IV). The crisis counter now reads total debt — personal + imperial above `400` for two consecutive settlements also sets the crisis from sustained imperial-only debt (and clears on the next settlement after the debt is settled). The **Gambling Addict** brand stays tied to ruinous *personal* debt. Monetary debt and Ethical Debt are separate ledgers: repayment clears the debt, but the crisis flag itself clears only on the next settlement, and the **Gambling Addict** deed and its Notoriety persist. Playable *Purgatio* is instead a flat **`60 DA`**, granting **`+22` Ethical Score** and **`−5` Ethical Debt**; it has no monetary-debt prerequisite.
- **Aether Hoarding Decay:** The decay threshold is a flat **`500`**, independent of the accrual cap: normal accrual clamps at `300` (`500` with the Void Capacitor), so the decay fires only on imported or otherwise over-cap stock — energy between `300` and `500` cannot arise from ordinary accrual without the Void Capacitor. `energyStockpile` above **`500`** bleeds **`5%` of the excess per cycle**, after facility upkeep is charged; aether cores never decay. Spend energy on tech and *Wunderwaffen* before entropy claims an imported hoard.

### 4. The Lustrum — *tributum* on the Declaration

The census is the Chancery's fifth-cycle valuation of the **household**; its cadence, its declarations, its classes and its audit are owned by [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) §II. This guide owns only what the declaration costs:

- The *tributum* is **`5%` of the declared valuation**, **uncapped**. It is a levy on a sworn sum — not the §A.7 semantic tax and not the 10% revenue line of the per-cycle settlement: the two mechanisms have two owners, and neither route reads the other's base. The declaration never touches the AMS treasury.
- A **class-0** declaration (*capite census*) pays the fixed **`15 DA` *capitis* poll** instead of the percentage; a household with nothing to declare is still billed the poll.
- The bill is paid from the purse to the fiscus, so the **purse never goes negative**. Any part an **over-declaration** (*professio* at `150%`) cannot cover is added to the personal debt; an honest or low declaration whose purse cannot pay simply leaves the remainder unpaid.
- The class boundaries are a **Chancery doubling ladder on a Denarius Atlantis scale** — `400 / 1,000 / 2,000 / 4,000 / 8,000 DA` — and the class is the number of boundaries the declared sum clears. Rome's figures (asses, sesterces) are not used. The Latin ordinals are Rome's and `classis prima` is the richest class in both systems; only the **stored class index** runs opposite to the Latin (`0` = *capite census* … `5` = *classis prima*) as a Chancery convenience, and the Chancery prints the Latin, never the integer. The ladder, not the *tributum*, is what the higher office gates read.
- Two neighbouring sums are not *tributum*: the audit's fine of up to `200 DA` is a **fine** taken from the purse (it does not enter the fiscus), while the *damnatio memoriae*'s `150 DA` is a **transfer** to the fiscus. Both are documented once in the gameplay manual.

---

## II. The Five-Tier Energy Grid & Five-Year Plans

![Sanctuarium Aetheris — Subterranean Compute & Power Cathedral](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

Every system below runs **deterministically and LLM-free**:

- **Starting Reserve:** Every campaign initializes with **`60 Energy`**.
- **Aether Cores vs. Energy:** Aether cores (a tradeable AMS commodity with base price `72`, produced by several theaters and earned from mission materials) are **not** the energy stockpile: they never decay, and Five-Year-Plan "Promethium/Aether units" are investment inputs, not a third ledger.
- **Five Power-Plant Tiers:** Tier 1 **Aether Coil** is buildable after the Trial of Spirit (exposed from the `magistrate` stage onward); **Tiers 2–5** are office-gated to the **Scientist** at Rank 4 or **Imperator** at Rank 7.

| Tier | Plant | Cost (`DA`) | Output | Tech Gate |
| :---: | :--- | :---: | :---: | :--- |
| `1` | Aether Coil | `180` | `20` | — |
| `2` | Promethium Reactor | `320` | `45` | — |
| `3` | Void Furnace | `560` | `85` | **Promethium Bloom** |
| `4` | Quantum Cradle | `900` | `140` | **Quantum Gate** |
| `5` | Singularity Spire | `1400` | `220` | **Quantum Gate** |

- **Output Multipliers (applied when a plant is built):** **Promethium Bloom** adds **`+50%`** and **Quantum Gate** **`+30%`** to a new plant's stored output. The multipliers apply sequentially with per-step rounding — `round(round(base × 1.5) × 1.3)` when both are researched, not a flat ×1.8. **Aether Condenser** instead grants **`+25` energy to the stockpile whenever a plant is constructed** (clamped to the current cap: at `490` of `500` it adds `10`), and Quantum Gate also adds **`+2` energy/cycle** to the grid.
- **Per-Cycle Accrual:** Adds **`round(totalOutput / 5)`** to the energy stockpile, capped at **`300`** (`500` with the Void Capacitor). The Quantum Gate trickle is a flat **`+2`** on top.
- **Per-Cycle Aether Upkeep:** The grid is not free to hold in standby. Every cycle, after accrual and before hoard decay, standing facilities draw Aether: **`1` per power plant** (sabotaged plants still draw maintenance until repaired), **`2` per player-built drug laboratory**, and **`3` while the eugenics programme is active** (heated gene-vats; abolishing it stops the draw). Upkeep is deterministic, floored at zero — a grid that cannot pay browns out rather than going negative, and the unpaid amount is surfaced in the War Table projection. The cycle order is accrual → upkeep → hoarding decay.
- **Grid Projection:** One pure calculation drives the **War Table → Realm** readout: gross gain, upkeep breakdown, net Aether/cycle, storage cap, hoard decay and the projected reserve after one silent cycle, plus a brownout flag when upkeep exceeds the reserve.
- **Five-Year Plans:** Every campaign begins with both plans already drafted; starting a plan also supports a **`200 DA`** fee path, but it has no UI call site. Each investment call takes **1–10 units** — repeatable while stock lasts; there is no per-cycle investment cap — at **`+8` progress per unit**. The energy plan consumes Promethium; the wonder plan consumes aether cores. Plans also accrue **`+4` passive progress per cycle** and auto-complete. Completion of **Energy Sovereignty** grants `−15%` Promethium/Aether prices, `+150` AMS Treasury and **`+6` Dominance**. Completion of **Aether Cores → Wunderwaffen Research** grants the first catalog weapon whose tech gates are already met — with no tech, the gate-free *Sonnengewehr* — or **`+8` Dominance** if every weapon is already developed; this acquisition path does not require the Imperator office, though deployment does. Codified under **§17.4**, **§2.16**, and **§18.5**.
- **Infrastructure Defense:** A cycle is **threatened** when any nation is hostile or Opposition Power exceeds `50`; each threatened cycle carries a **~`40%`** attack chance. Enemy operators may sabotage a plant (output halved) or breach a data sanctuary (**up to `20` energy, `−2` Dominance**); a **Scientist** or **Imperator** may fortify infrastructure for **`120 DA`**, repairing sabotage and suppressing attacks for **`6` cycles**. Each new plant adds another output source, so totals stack; a plant of a tier lower than the current maximum is refused.

![The Five-Year Plan — Industrial Mobilization & Energy Independence](../src/assets/images/lore_five_year_plan.jpg)

---

## III. The Four-Lane Technology Tree (11 Nodes)

Research is permanent, non-refundable, funded jointly by **DA + Energy**, and supports **Allied Exchange** (energy and technology): tech exchange obeys the same Trial-of-Spirit stage gate as research, requires an allied nation, refuses any technology without prerequisites — **the three tier-1 roots are research-only** — enforces the target node's prerequisites (including every dual-lane requirement), charges **70% of the node's DA cost** and **no energy**, and raises that ally's Doctrine Spread by **`+3`**; a licence is therefore a shortcut into a *follow-on* tier, never a door into the tree. Energy exchange requires an allied nation and **≥ 40 energy**, pays **`round(tradeValue × 0.9)` DA** and raises that ally's stability by **`+3`**. In the current play surface tech exchange is reachable from the **Envoy** role's Civic Instruments → **Legation Licences** card after vetting (and from the restored War Table at Magistrate+); the same engine backs both, and both lists show only the licences the rules would accept.

Trade corridors cost **`200 DA`** to establish. Net yield is `max(0, saturatedGross − 5% semantic tax − 50% upkeep)`, where saturation is **`1 / (1 + 0.1 × (routes − 1))`** — reciprocal, not a flat 10% per route. Corridors are severed when either endpoint turns hostile. A pair of nations sharing no chokepoint trades overland at a flat **`−35%`** yield (`× 0.65`) and is immune to naval closure; sea lanes are also severed while any Corridor Ledger chokepoint they transit is closed by a hostile naval power (see [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) §VIII).

| Lane | Latin Designation | Strategic Focus |
| :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Power output, storage cap, grid throughput (Quantum Gate, `500`-energy cap) |
| **Lex Machine** | *Machina Legis* | Soft power, propaganda & semantic warfare (Schattenlegion, Traumchor) |
| **Vivarium** | *Vivarium Imperii* | Genetic splicing, monstrosity & husbandry (Monstrum Forge, spliced-slave race entrants, bio-weapons) |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering (Donnergeschütz, Aetherspitze, Koloss, Chronos-Anker) |

| Node | Lane | Tier | Prerequisite(s) | Cost (`DA` / `En`) | Mechanical Effect / Unlock |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Aether Condenser** | Aether Grid | `1` | — | `120 / 20` | `+25` energy to the stockpile when a power plant is built |
| **Doctrinal Kernel** | Lex Machine | `1` | — | `260 / 40` | ×`1.5` doctrine spread; unlocks **Schattenlegion** |
| **Genetic Splicing** | Vivarium | `1` | — | `340 / 90` | Beast Lab splicing & sentient hybrids |
| **Promethium Bloom** | Aether Grid | `2` | Aether Condenser | `220 / 60` | `+50%` power-plant output |
| **Monstrum Forge** | Vivarium | `2` | Genetic Splicing | `380 / 110` | **Ludi Monstrorum** card, spliced-slave race entrants, bio-weapons |
| **Wunderwaffe Ballistics** | Wunderwerk | `2` | Promethium Bloom | `300 / 80` | **Donnergeschütz**; `+10%` Wunderwaffe dominance |
| **Void Capacitor** | Aether Grid | `3` | Promethium Bloom | `380 / 120` | Raises energy cap from `300` to **`500`** |
| **Semantic Quarantine** | Lex Machine | `3` | Doctrinal Kernel | `320 / 80` | ×`1.25` doctrine spread (multiplies to ×`1.875`); unlocks **Traumchor** |
| **Quantum Gate** | Aether Grid | `4` | Void Capacitor | `620 / 240` | `+30%` plant output, `+2` energy/cycle; unlocks **Wolkengrab** |
| **Aether Phase** | Wunderwerk | `4` | Quantum Gate **+** Wunderwaffe Ballistics | `620 / 240` | `+15%` Wunderwaffe dominance; **Aetherspitze**, **Chronos-Anker** |
| **Apotheosis Engine** | Wunderwerk | `5` | Quantum Gate **+** Monstrum Forge | `900 / 360` | `+25%` Wunderwaffe dominance; **Koloss von Atlantis** |

Tier 4–5 Wunderwerk nodes enforce dual-lane convergence — both prerequisites are required.

---

## IV. The Ten *Wunderwaffen* (*Officina Mirabilis*)

![Wunderwaffe — Imperial Super-Weapon Engineering](../src/assets/images/lore_wonder_weapon.jpg)

Each *Wunderwaffe* is developed with DA + Energy (gated to the **Imperator** or an imperial mandate) and **deployed once** against a foreign power permanently:

| Weapon | Branch | Tech Gate | Cost (`DA` / `En`) | Mechanical Impact on Target |
| :--- | :--- | :--- | :---: | :--- |
| **Sonnengewehr** *(Sun Gun)* | Solar | — *(no tech prerequisite)* | `900 / 300` | **Subjugates:** `−40` stability, `−30` grip, `+14` dominance, `+25` doctrine |
| **Donnergeschütz** *(Thunder Cannon)* | Ballistic | Wunderwaffe Ballistics | `1200 / 420` | **Subjugates:** `−35` stability, `−35` grip, `+12` dominance, `+18` doctrine |
| **Peststurm** *(Plague Storm)* | Bio | Monstrum Forge | `700 / 180` | **Weakens:** `−30` stability, `−15` grip, `+20` doctrine, **`+6` Arena Fervor**, `+8` dominance |
| **Schattenlegion** *(Shadow Legion)* | Psych | Doctrinal Kernel | `1000 / 260` | **Destabilizes:** `−25` stability, `−20` grip, `+40` doctrine, `+10` dominance |
| **Aetherspitze** *(Aether Spire)* | Void | Quantum Gate **+** Aether Phase | `1500 / 560` | **Subjugates:** `−45` stability, `−40` grip, `+16` dominance, `+30` doctrine |
| **Fleischgarten** *(Flesh Garden)* | Bio | Monstrum Forge | `1300 / 480` | **Terror:** `−35` stability, `−20` grip, `+15` doctrine, **`+18` Arena Fervor**, `+11` dominance |
| **Traumchor** *(Dream Choir)* | Psych | Semantic Quarantine | `1100 / 380` | **Pacifies:** `−30` stability, `−25` grip, **`+50` doctrine**, `+9` dominance |
| **Wolkengrab** *(Cloud Grave)* | Void | Quantum Gate | `1000 / 340` | **Cyber Strike:** `−30` stability, **`−50` grip**, `+10` doctrine, `+8` dominance |
| **Koloss von Atlantis** *(Bio-Titan)* | Bio | Monstrum Forge **+** Apotheosis Engine | `1800 / 700` | **Catastrophic Subjugation:** `−55` stability, `−35` grip, `+20` doctrine, `+20` dominance, **`+12` Arena Fervor** |
| **Chronos-Anker** *(Time Anchor)* | Chronal | Aether Phase | `2000 / 800` | **Subjugates:** `−50` stability, `−45` grip, **`+22` dominance**, `+25` doctrine |

- **Additive Potency:** `1 + 0.10 + 0.15 + 0.25` (*Wunderwaffe Ballistics* / *Aether Phase* / *Apotheosis Engine*), yielding `round(weapon dominance × potency)` (max `1.5×`).
- **Deployer Alignment:** Every deployment also adds the weapon's Tyranny and Shadow values to the sovereign — *Chronos-Anker* `+9` Tyranny / `+12` Shadow, *Koloss* `+12` / `+6`, for example. Tyranny `≥ 25` adds `+10` Imperial Suspicion per cycle, so repeated deployments can start the interrogation path. Any non-subjugated nation — including an ally — is a valid target.
- **Bio-Arena Coupling:** *Peststurm* (`+6`), *Fleischgarten* (`+18`) and *Koloss von Atlantis* (`+12`) raise **Arena Crowd Fervor**, which feeds tavern drink sales and the vice Comfort District's take — not the arena purse; circuit purse bonuses derive from tournaments won, not Fervor.

![Bellum Totale — Burning the Barbarian Charter Before Deployment](../src/assets/images/lore_bellum_totale.jpg)

---

## V. Covert Foreign Diplomacy & Regime Destabilization

![Barbarian Warlord — Hostile Foreign Leadership Subject to Covert Destabilization](../src/assets/images/portrait_barbarian_warlord.jpg)

| Operation | Strategic Effect |
| :--- | :--- |
| **Sabotage Facility** | **`90 DA`**; `−12` Reg Grip, `−6` stability, `+5` Shadow |
| **Corrupt Data Centers** | **`130 DA`**; `−14` stability, `−8` Reg Grip, `+6` doctrine, `+6` Shadow |
| **Overthrow Government** | **`260 DA`**, requires target stability `≤ 32`; subjugates the nation, `+8` Dominance, `+8` Tyranny, `+6` Shadow |
| **Spread Doctrine** | **`110 DA`**; exports *Lex Atlantis* abroad (×`1.5` with Doctrinal Kernel; ×`1.25` with Semantic Quarantine; both multiply to ×`1.875`, so the 18-point base becomes 34); requires **≥ 30% infiltration** of the target; at **100 Doctrine Spread** the nation flips to `allied` |

All three domestic operations (sabotage, data corruption, overthrow) reject an allied target.

---

## VI. Threat-Driven Imperial Missions & News Briefings

![Imperial Dictate & Threat Briefing — The Sovereign Mandate](../src/assets/images/lore_imperial_dictate.jpg)

> *The Imperator Throne:* "Do not mistake this for a pardon. It is a leash. You are a weapon the Throne is now aiming back at the heart of the enemy."
> *Markus Vellus:* "When the Imperium’s threat score crosses twenty-eight, the Chancery stops waiting for your initiative. You receive a post, numbered objectives, a strict deadline, and a verdict. And when live news hits the War Table, you will draft the operational plan yourself — where the Public Throne’s temperament judges your method, and I judge whether your plan survives contact with reality (§2.10)."

### 1. Threat Assessment

| Threat Source | Contribution to Threat Score (`0–100`) |
| :--- | :--- |
| **Imperial Dominance** `< 70%` | `+round(0.7 × points below 70)` (each source rounds before summing) |
| **Opposition Power** `> 35%` | `+round(0.9 × points above 35)` |
| **Hostile Nations** | `+7` per hostile power |
| **Ethical Debt** `> 10` | `+round(1.2 × points above 10)` |
| **Zero Allied or Subjugated Nations** | `+8` |
| **Vetting (§9999.9999) Incomplete** | `+10` |
| **Personal purse `< 200 DA`** | `+6` |
| **Unresolved threat News Events** | `+3` each |
| **Average national Regulatory Grip `> 40`** | `+round((average grip − 40) / 10)` |

- **Threat Bands:** **Stable** (`< 28`) · **Watch** (`28–49`) · **Strained** (`50–74`) · **Critical** (`≥ 75`).
- **Auto-Issuance:** At **Watch** or worse, the Chancery offers a mandate once vetting is complete and no mission is currently offered or accepted. Deadline is **the cycle of assignment `+ 3`** at Watch, **`+ 4`** at Strained, and **`+ 5`** at Critical; the six templates themselves are band-independent — only the deadline lengthens.

![Shadow Chancellor Markus Vellus — Analytical Verdict on Competence and Deniability](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

### 2. The Six Imperial Mission Templates & Lifecycle

| Template | Issuer | Numbered Objectives | Reward (`DA`) | Refuse Opposition |
| :--- | :---: | :--- | :---: | :---: |
| **The Leash of Threat** | Imperator | Spread doctrine to `2` nations · plant a sleeper cell | `700` | `+6` |
| **The Iron Writ** | Imperator | Raise Dominance by `+8%` · subjugate a nation | `900` | `+8` |
| **The Quiet Ledger** | Markus Vellus | Reduce Opposition by `12` points · hold Ethical Debt `≤ 12` | `600` | `+5` |
| **The Seeded Word** | Markus Vellus | Spread the Lex to `3` nations · keep personal purse `≥ 600 DA` | `650` | `+4` |
| **The Fanged Legio** | Imperator | Muster a legion-ready beast · field an Operative | `800` | `+6` |
| **The Replenished Fisc** | Markus Vellus | Hold `1,200 DA` personal purse · keep hostile nations `≤ 2` | `500` | `+5` |

**Eligibility:** *The Leash of Threat* requires a hostile nation; *The Quiet Ledger* requires Opposition `> 30`; *The Fanged Legio* requires at least `4` pets. Doctrine objectives require Doctrine Spread `≥ 40`. These six templates populate the live mandate slot and are distinct from the **Standing Mandates** board (**Council → Standing Mandates**, below).

**Lifecycle:** **Accept** (tracks live on Polity banner) · **Refuse** (immediate Opposition penalty) · **Complete** (DA + `+3` Dominance payout) · **Fail** (deadline penalty) · **Acknowledge** (clears slot for next mandate). Accepting a mandate also confers its office authority (**The Leash of Threat** → **Custos Umbrae**; **The Iron Writ** → **Imperator**) until the mission resolves; acknowledging revokes it.

- **Auto-Appearing Standing Mandates (`Council → Standing Mandates`):** Alongside threat-triggered briefings, each global cycle generates **Standing Mandates** directly from the geopolitical board — **War Table** sieges, **Markus Vellus** assassinations, and **IAC** (Imperial Advisory Council) watchman strikes — while live news headlines map automatically to mission approaches: `AI Regulation` → law (→ *Statutory Nullification Writ*, a **sabotage** mission), `Compute & Trade` → blackmail (→ *Scandal Leverage Operation*, an **assassination** mission), and other categories → warfare when the local garrison is strong enough (→ *Total War Siege*), else sabotage.

### 3. Free-Text News Missions

When live geopolitical news arrives on the **War Table**, draft your operational plan in free text. The plan is scored against your live campaign capabilities alongside tactical prose:

| Scoring Axis | Live Drivers & Plan Keywords |
| :--- | :--- |
| **Strength** | Might, Brawling, arena wins, beasts, agents, kinetic assets (legion, swarm, drone, strike) |
| **Insight** | Intellect, Jurisprudence, scandals, operatives, sleeper cells, intel craft (recon, source, records) |
| **Strategy** | Cunning, Persuasion, executed schemes and drafted laws, multi-step clarity, levers (cover, timing, fallback, sanction) |
| **Blowback** | Garrison, Opposition, Ethical Debt, high-heat words (massacre, terror, purge), reduced by cover/deniability |

```text
Success Chance = clamp(round(25 + 0.25×Strength + 0.22×Insight + 0.28×Strategy − 0.25×Blowback + 0.25×(Plan quality − 50)), 5, 95)
```

- **Plan quality** is the planner's internal `0–100` prose score (multi-step clarity, keyword hits, risk language); the final chance is rounded before clamping. The mission also charges an operational cost (`30 + min(80, counter-cost × 0.3) × cost factor`) and rolls a deterministic seeded value.

![The Operative Cadre — Executing Written Plans Across Hostile Posts](../src/assets/images/lore_operatives.jpg)

Every executed report carries **two independent verdicts**:
- **Imperator’s Verdict:** Evaluates moral method against live Throne temperament (**Sadistic** rewards brutality; **Benevolent** condemns cruelty). The pragmatic temperament disapproves only when blowback exceeds `65`.
- **Markus Vellus’s Verdict:** Alignment-neutral audit of **deniability, concrete leverage, fallbacks, and low blowback**.

---

## VII. Strategic Counsel of the Shadow Chancellor

- **Borrow Imperial for State Costs, Personal for Purse Costs:** Imperial debt (`3%`) is cheaper and has no crisis or penalty path. Most player actions — research, plants, covert operations, clemency, arena and beast purchases — debit the personal purse; personal debt (`5%`) is stage-gated and, above `400 DA` for two consecutive cycles, brands the house **Gambling Addict**. Tribute is an imperial inflow: each subjugated nation offsets `15 DA/cycle` of imperial interest, never personal interest. Embezzlement is the only bridge — its ethics cost scales with the take (`clamp(round(2 + sqrt(amt)/4), 4, 100)`: `4` at 1 DA, `8` at 500, `20` at 5,000), plus `+1` Ethical Debt and `+3` Shadow. The way back, investing in the fiscus, awards `floor(amt/500)` Dominance per call (cap 100): 500 DA earns `+1%`, while 100 × 1 DA and one 100-DA transfer both earn `0`.
- **Keep the Personal Purse Above `200 DA`:** Falling below `200 DA` adds `+6` Threat Score. The mandate that follows is not automatic: issuance requires total threat `≥ 28`, vetting complete, and no mission currently offered or accepted; rotation then draws from the eligible pool.
- **Build the Aether Spine Early:** Erect the civilian Aether Coil on Cycle 1 only if you also complete the Trial of Spirit and claim a Rank-2 office in that same cycle. The **War Table** opens at `magistrate` (otherwise Cycle 3), but the **Archivist** role's Civic Instruments → **Officina Scientiae** research window is usable from vetting, so claim the **Scientist** seat early and research **Aether Condenser → Promethium Bloom → Void Capacitor → Quantum Gate** alongside Five-Year Plans; the **Envoy** role's Legation Licences and **Steward** role's Port Ledger cover licensing and trade before the War Table returns.
- **Reserve Subjugating *Wunderwaffen* for High-Value Targets:** Subjugation is unconditional for any non-subjugated nation — grip, stability and garrison are not inputs. Pick the weapon by dominance-per-DA and tech gate; pick the target by political value. To convert without subjugating, *Traumchor* (`+50` doctrine) + *Schattenlegion* (`+40`) raise Doctrine Spread to `90`, then finish with doctrine spread (`110 DA`, ≥ `30%` infiltration) at `100`; "peacefully" still omits their `−30`/`−25` stability and grip damage and the tyranny/shadow cost.

---

## VIII. Scope, Non-Goals & Known Limits

This guide owns the dual fiscus, the census *tributum* on a declaration, energy grid, tech tree, *Wunderwaffen*, covert diplomacy and imperial missions. It does not own the census itself — its cadence, classes, declarations and audit live in [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) — benevolence upkeep (see the moral-spectrum guide), the Pragmatic Tithe, or the arena/vice economies.

- **Imperial debt is non-crisis debt:** it accrues `3%` interest, but no crisis, debt service or penalty path reads it; only personal debt has a crisis brand.
- **The AMS treasury is a stock base, not a settled ledger:** the per-cycle settlement takes `10%` of it as revenue and never decrements or splits it; the §A.5/§A.10 allocations are display-only.
- **The §I.2 formula is pre-maintenance:** the global cycle runs facility maintenance after the per-cycle settlement, debiting the fiscus and adding Opposition when obligations go unfunded.
- **The six mission templates are a separate system** from the Standing Mandates board shown under **Council → Standing Mandates**.

> *Markus Vellus:* "Coin is the only prayer that is always answered. Guard the purse, and the rest will kneel."


---

## IX. Archival Provenance & Cross-References

The record above is attested by the Chancery of Markus Vellus, Magister Umbrae (§2.10), and audited against the living engines under the Concilium Integritatis (§A.8).

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md)
