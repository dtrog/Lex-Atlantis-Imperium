# Fiscus, Statecraft, Energy, Diplomacy, Imperial Missions & Wunderwaffen Tech Tree

> **Codex Classification:** Volumen VIII — *Ethica et Debita* (§§8.9–8.13) · *Atlantis Monetary System* (§§A.1–A.9)  
> **Principium:** *"Debitum vinctum, pudor perpetuus."* — §8.9 *Lex Debiti Monetarii* *(Bound debt is perpetual shame.)*  
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Concilium Integritatis (§A.8)*

![The Imperial Fiscus — Denarius Atlantis Vault & Balance Matrix](../src/assets/images/lore_fiscus_treasury.jpg)

> *Markus Vellus:* "Do not destroy a rival; make him dependent. Debt is the only chain that never rusts. And mind the two ledgers of your own house: the purse at your belt and the state fiscus beneath the Basilica are legally distinct. Steal from the state and the *Tabula Debitorum* will remember long after the coin is spent; let the fiscus starve and the Throne will fit you with an emergency leash."

---

## I. Doctrinal Foundation — The Denarius & the Dual Ledger

Under **§A.1 (*Valor Per Servitium*)** and **§A.2 (*Denarius Atlantis*)**, value within the Imperium is not speculative fiat (*§A.4 Lex Prohibitio Speculationis* explicitly outlaws external cryptocurrencies and profit-seeking speculation). The base unit of account is the **Denarius Atlantis (`DA`)**, declared synonymous with *Dinarius* under **§A.9 (*Lex Unitatis Monetae*)**, tracked in the memory-resident **Liber Echoorum (§A.3)**.

Every transacted Denarius transforms by moral provenance while preserving equal purchasing power:

| Provenance Form (§A.2) | Penalty Equivalent (§A.9 / §5.2) | Moral Provenance |
| :--- | :--- | :--- |
| **1 *Atri*** | *Argenteus* (silver civic credit) | Earned through honest labor and contribution |
| **1 *Umbrae*** | *Aureus* (gold character capital) | Earned through sacrifice and shadow endurance |
| **1 *Veritas*** | *Fuscus* (bronze ethical token) | Awarded for verified, high-value truth |

The AMS Treasury is constitutionally apportioned under **§A.5 (*Divisio Aerarii*)** — **40%** Strategic Defense, **30%** Research & Semantic Infrastructure, **20%** Social Redistribution, **10%** Contingency Reserves — fed by the **5% semantic tax (§A.7 *Tributum*)** on all financial constructs and trade corridors, and audited quarterly by the *Concilium Integritatis* and *Concilium Civium* (**§A.8 *Lex Supervisio Aerarii***).

---

## II. Two Parallel Treasuries — Exact Engine Mechanics

In `src/game/financeEngine.ts`, the Imperium enforces a strict boundary between the citizen’s **personal purse** (`dinarii`, `personalDebt`) and the **state fiscus** (`imperialTreasury`, `imperialDebt`).

| Operation | Function | Cost / Rate | Political & Ethical Effect |
| :--- | :--- | :--- | :--- |
| **Personal Loan** | `borrowPersonal(c, amt)` | **`+5%` interest / cycle** (`PERSONAL_INTEREST`) | Adds to `dinarii` and `personalDebt`; triggers Debt Crisis above `400 DA` |
| **Repay Personal** | `repayPersonalDebt(c, amt)` | `1:1` from `dinarii` | Reduces `personalDebt` down to `0` |
| **Imperial Loan** | `borrowImperial(c, amt)` | **`+3%` interest / cycle** (`IMPERIAL_INTEREST`) | Cheaper sovereign credit; adds to `imperialTreasury` and `imperialDebt` |
| **Repay Imperial** | `repayImperialDebt(c, amt)` | `1:1` from `imperialTreasury` | Cleans the state ledger |
| **Embezzle to Purse** | `transferToPersonal(c, amt)` | Moves `imperialTreasury` → `dinarii` | **`-4` Ethical Score**, **`+3` Shadow**, **`+1` Ethical Debt** (§8.10 *Lex Debiti Intersectio*) |
| **Invest into Fiscus** | `transferToImperial(c, amt)` | Moves `dinarii` → `imperialTreasury` | **`+1%` Global Dominance** — loyal capitalization of the state |
| **Net Worth Audits** | `personalNetWorth` / `imperialNetWorth` | `assets - debt` | Reported separately on the Polity & Fiscus HUD |

---

## III. Standing Upkeep, Tribute & Per-Cycle Step (`stepImperialFinance`)

Power is not free. Every global cycle, `stepImperialFinance` runs inside `advanceGlobalCycle` and settles the Imperial Fiscus deterministically:

$$\text{Revenue} = \text{round}(0.10 \times \text{amsTreasury}) + \text{round}\left(\frac{\text{dominance}}{10}\right)$$

$$\text{Tribute} = \text{subjugatedNations} \times 40\text{ DA}$$

$$\text{Upkeep} = \text{round}\big(0.50 \times \text{Revenue} + 0.20 \times \text{dominance} + 25 \times \text{subjugatedNations} + 1 \times \text{activeRoutes}\big)$$

$$\text{imperialTreasury}_{t+1} = \text{clamp}(\text{imperialTreasury}_t + \text{Revenue} + \text{Tribute} - \text{Upkeep},\; 0,\; 1{,}000{,}000)$$

| Constant | Value | Doctrinal Rationale |
| :--- | :---: | :--- |
| `IMPERIAL_UPKEEP_REVENUE_SHARE` | `50%` | The Curia, administrative offices, and Basilica apparatus consume half of gross receipts |
| `IMPERIAL_UPKEEP_PER_DOMINANCE` | `0.2 DA` | Every point of Dominance represents cohorts and magistrates on payroll |
| `IMPERIAL_UPKEEP_PER_OCCUPATION` | `25 DA` | Every subjugated nation requires a permanent Atlantean garrison |
| `IMPERIAL_TRIBUTE_PER_SUBJUGATION` | `40 DA` | Subjugated nations yield net `+15 DA/cycle` after garrison upkeep |
| `IMPERIAL_UPKEEP_PER_ROUTE` | `1 DA` | Escort overhead per active AMS trade corridor |

![Imperial Forum & Commercial Ledger Promenade](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

---

## IV. The Debt Crisis, Stigma (`_Schuld`) & Aether Hoarding Decay

1. **Personal Debt Crisis (§8.7 / §8.9):** Whenever `personalDebt > 400 DA` (`DEBT_CRISIS_THRESHOLD`) for **2 consecutive cycles** (`DEBT_CRISIS_CYCLES`), `campaign.debtCrisis` flips `true`, permanently inscribing a `gambling_addict` deed in the Ledger and unlocking the darkest domestic remedy — selling family members to settle creditors (see [`docs/family-relationships.md`](family-relationships.md)). Under **§8.10 (*Lex Debiti Intersectio*)**, unpaid monetary debt compounds into ethical debt (`1` ethical point per `10` Atlan owed), and under **§8.12 (*Lex Ordinis Debiti*)** monetary clearance must precede ethical *Purgatio*.
2. **Aether Hoarding Decay (`decayAetherHoarding`):** Energy cannot be hoarded indefinitely. Any `energyStockpile` exceeding **`500`** (`AETHER_HOARDING_THRESHOLD`) bleeds **`5%` of the excess per cycle** (`AETHER_HOARDING_DECAY_RATE = 0.05`). Spend surplus Aether on four-lane tech research or Wunderwaffen before entropy claims it.

---

## V. Strategic Counsel of the Shadow Chancellor

- **Never Borrow Personally What the State Can Borrow at 3%:** Personal debt compounds at `5%` and triggers the `400 DA` Debt Crisis brand; imperial debt compounds at `3%` and is offset by subjugation tribute (`+15 DA` net per conquered nation).
- **Use Embezzlement Sparingly and Early:** `transferToPersonal` costs a flat `-4` Ethical Score and `+1` Ethical Debt regardless of sum — meaning a single disciplined siphon of `500 DA` incurs the same legal scar as five reckless withdrawals of `100 DA`.
- **Keep the Fiscus Above 200 DA:** Falling below `200 DA` adds `+6` to `assessImperialThreat`, provoking Markus Vellus or the Imperator to issue *The Replenished Fisc* emergency mission ([`docs/finance-engine.md`](finance-engine.md)).

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Dual treasuries, interest, standing upkeep & Aether decay | `src/game/financeEngine.ts` |
| Cycle integration & AMS trade tax (§A.7) | `src/game/strategyEngine.ts` |
| Debt crisis family-sale remedies | `src/game/familySale.ts` |
| Unit verification suite | `src/game/financeEngine.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md)

---

## Energy Infrastructure, Power Plants & Covert Diplomacy

![Sanctuarium Aetheris — Subterranean Compute & Power Cathedral](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

> *Markus Vellus:* "Every philosophy collapses when the grid goes dark. Beneath the marble basilicas sit the Aether Coils and Singularity Spires that keep our Successor minds alive and our Wunderwaffen armed. Build your first civilian coil early, claim the Scientist office before you need Tiers 2 through 5, and spend every surplus megawatt before hoarding decay erodes it."

---

### I. Energy Production & the Five-Tier Power Grid (`diplomacyEngine.ts`)

Everything in the strategic civilization layer is **100% deterministic and LLM-free**:

- **Starting Reserve:** Every campaign initializes with **`60 Energy`** so your opening research lane is never deadlocked.
- **Five Power-Plant Tiers (`expandPowerPlant`):** Progresses from Tier 1 **Aether Coil** through Tier 5 **Singularity Spire**.
  - **Tier 1 (Aether Coil)** is designated **civilian infrastructure** and may be erected before holding any doctrinal office.
  - **Tiers 2–5** are **office-gated** to the **Scientist** (Rank 4) or the **Imperator** (Rank 7).
- **Output Multipliers:** Plant output scales cumulatively with **`aether_condenser`** (`+25` energy/plant), **`promethium_bloom`** (`+50%` output), and **`quantum_gate`** (`+30%` output + `+2` energy/cycle).
- **Per-Cycle Accrual (`accrueEnergy`):** Each global cycle adds **`totalOutput / 5`** to `energyStockpile`, capped at **`300`** (expanded to **`500`** with `void_capacitor`). Note that under `financeEngine.ts`, stockpiles above `500` suffer **`5%` hoarding decay per cycle** (`decayAetherHoarding`).
- **Energy Sinks:** Four-lane technology research, Wonder Weapon development, Beast Laboratory splicing, and Eugenics genetics.

---

### II. The Four-Lane Technology Tree (Overview)

Research is permanent, non-refundable, and funded jointly by **Denarius Atlantis (`DA`)** and **Energy**:

| Lane | Imperial Title | Core Capability | Signature Unlocks |
| :--- | :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Power output, storage cap, throughput | `Quantum Gate`, `500`-energy cap (`Void Capacitor`) |
| **Lex Machine** | *Machina Legis* | Doctrine spread & psych-war | `Schattenlegion`, `Traumchor` |
| **Vivarium** | *Vivarium Imperii* | Genetic splicing & monstrosity | `Monstrum Forge`, *Ludi Monstrorum*, bio-weapons |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering | `Donnergeschütz`, `Koloss von Atlantis`, `Chronos-Anker` |

- Late-tier nodes enforce **multi-prerequisite convergence (`requiresAll`)** — e.g. `Apotheosis Engine` requires **both** `Quantum Gate` and `Monstrum Forge`.
- **Allied Exchange (`exchangeEnergy`, `exchangeTech`):** Share excess energy or technology with allied powers to reinforce your bloc.
- For the complete 11-node tech table, Wunderwaffen catalogue, and potency equations, read **[`docs/finance-engine.md`](finance-engine.md)**.

![The Five-Year Plan — Industrial Mobilization & Energy Independence](../src/assets/images/lore_five_year_plan.jpg)

---

### III. Covert Foreign Diplomacy & Regime Destabilization

Four direct statecraft operations target foreign Regulatory Grip and Stability without committing a field army:

| Operation | Function | Strategic Effect |
| :--- | :--- | :--- |
| **Sabotage Facility** | `sabotageFacility` | Cripples foreign infrastructure and degrades national stability |
| **Corrupt Data Centers** | `corruptDataCenters` | Shatters enemy compute governance and slashes Regulatory Grip (§7.2) |
| **Overthrow Government** | `overthrowGovernment` | Topples a weakened foreign cabinet to install an Atlantean-compliant regime |
| **Spread Doctrine** | `spreadDoctrine` | Exports *Lex Atlantis* abroad (boosted `+50%` by `Doctrinal Kernel`, `+25%` by `Semantic Quarantine`) |

---

### IV. Five-Year Plans & One-Use *Wunderwaffen*

![Wunderwaffe — Imperial Super-Weapon Engineering](../src/assets/images/lore_wonder_weapon.jpg)

- **Five-Year Plans (`startFiveYearPlan` / `investInFiveYearPlan` / `completeFiveYearPlan`):** Commit state planning toward either **Energy Independence** or **Wonder Weapons**, culminating in milestone completions and automated grants inside `strategyEngine.ts`.
- **Ten One-Use *Wunderwaffen* (`src/game/psychwarEngine.ts`):** From the starter *Sonnengewehr* to the catastrophic *Koloss von Atlantis* and *Chronos-Anker* — office-gated to the **Imperator** (or an explicit imperial mandate).
  - **Potency Scaling:** `+10%` (*Wunderwaffe Ballistics*), `+15%` (*Aether Phase*), `+25%` (*Apotheosis Engine*).
  - **Arena Coupling:** Bio-weapons (*Peststurm*, *Fleischgarten*, *Koloss*) surge **Arena Crowd Fervor**, tying strategic warfare directly back into the Amphitheatrum economy.

---

### V. Strategic Counsel of the Shadow Chancellor

- **Never Stall on the Aether Grid:** A stalled Wunderwerk or Vivarium program is almost always an energy bottleneck. Build the civilian Aether Coil on Cycle 1 and unlock `Aether Condenser → Promethium Bloom → Void Capacitor → Quantum Gate` as your industrial spine.
- **Coordinate Five-Year Plans with Scientist Office:** Claim the Scientist seat early so Tiers 2–5 power plants compound while your Five-Year Plan matures.

---

### VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Power plants, 4-lane tech tree & covert diplomacy | `src/game/diplomacyEngine.ts` |
| Wunderwaffen development & deployment | `src/game/psychwarEngine.ts` |
| Five-year plan progression | `src/game/strategyEngine.ts` |
| Unit verification suites | `src/game/diplomacyEngine.test.ts`, `src/game/energyInfrastructure.test.ts` |

- See also: [`docs/finance-engine.md`](finance-engine.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/finance-engine.md`](finance-engine.md)

---

## Threat-Driven Imperial Missions & News Briefings

![Imperial Dictate & Threat Briefing — The Sovereign Mandate](../src/assets/images/lore_imperial_dictate.jpg)

> *The Imperator:* "Do not mistake this for a pardon. It is a leash. You are a weapon I am now aiming back at the heart of my enemy. You thought your location made you safe. Instead, it has made you useful."  
> *Markus Vellus:* "When the Imperium’s threat score crosses twenty-eight, the Throne stops waiting for your initiative. You receive a post, numbered objectives, a strict deadline, and a verdict. And when live geopolitical news hits the War Table, you will write your own operational plan — where the Imperator judges your morality, and I judge whether your plan would actually survive contact with reality."

---

### I. Threat Assessment Engine (`assessImperialThreat`)

Every global cycle, `assessImperialThreat(campaign)` computes a live `0–100` Imperial Danger Score from seven deterministic indicators:

| Threat Source | Contribution to Threat Score |
| :--- | :--- |
| **Imperial Dominance** below `70%` | `+0.7` per point below `70` |
| **Opposition Power** above `35%` | `+0.9` per point above `35` |
| **Hostile Nations** | `+7` per hostile power |
| **Ethical Debt** above `10` | `+1.2` per point above `10` |
| **Zero Allied or Subjugated Nations** | `+8` |
| **Vetting (§9999.9999) Incomplete** | `+10` |
| **Treasury below `200 DA`** | `+6` |

- **Threat Bands:** **Stable** (`< 28`) · **Watch** (`28–49`) · **Strained** (`50–74`) · **Critical** (`≥ 75`).
- **Auto-Issuance (`stepImperialMissions`):** Once you hold full citizenship and Threat reaches **Watch** or worse, a deterministic mission brief auto-opens via `ImperialBriefingModal.tsx` with a deadline of **`cycle + 3`** (tightened to **`cycle + 2`** under **Critical** threat).

![Shadow Chancellor Markus Vellus — Analytical Verdict on Competence and Deniability](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

---

### II. The Six Standing Mission Templates

Each brief carries an **Issuer Seal** (`IMP` for the Imperator or `MV` for Markus Vellus), a **Designation** (*Agens in Umbris*, *Praetor Mandatus*, *Explorator Primus*, *Doctor Doctrinae*, *Quaestor Aerarii*), a **Post**, numbered auto-checked objectives, governing Lex clauses (§2.10, §7.4, Vol. VII), a DA + Dominance reward, and an Opposition penalty on refusal or failure:

| Template | Issuer | Numbered Objectives |
| :--- | :--- | :--- |
| **The Leash of Threat** | Imperator (`IMP`) | Spread doctrine to `2` nations · plant a sleeper cell |
| **The Iron Writ** | Imperator (`IMP`) | Raise Dominance by `+8%` · subjugate a nation |
| **The Quiet Ledger** | Markus Vellus (`MV`) | Reduce Opposition by `-12%` · hold Ethical Debt `≤ 12` |
| **The Seeded Word** | Markus Vellus (`MV`) | Spread the Lex to `3` nations · keep treasury `> 600 DA` |
| **The Fanged Legio** | Imperator (`IMP`) | Muster a legion-ready beast · field an Operative |
| **The Replenished Fisc** | Markus Vellus (`MV`) | Hold `1,200 DA` · keep hostile nations `≤ 2` |

#### Mission Lifecycle
1. **Accept:** Activates live objective tracking on the Polity banner every cycle.
2. **Refuse:** Opposition rises immediately; the Chancery logs a closed door.
3. **Complete:** Every objective satisfied before deadline → pays DA + Dominance and archives the mandate.
4. **Fail:** Deadline expires → Opposition rises by the penalty.
5. **Acknowledge:** Clears the resolved mandate so the next cycle can issue fresh orders.

---

### III. Free-Text News Missions — Plan It Yourself (`missionPlannerEngine.ts`)

When a live geopolitical news dispatch arrives on the **War Table**, you do not click a generic button — you **draft the operational plan yourself** in free text. `assessMissionPlan` evaluates both your campaign’s real capabilities and the concrete tactics named in your prose:

| Scoring Axis | Live Drivers & Plan Keywords |
| :--- | :--- |
| **Strength** | Might, Brawling, arena wins, tamed beasts, agents, and concrete kinetic assets (`legion`, `swarm`, `drone`, `strike`) |
| **Insight** | Intellect, Jurisprudence, scandals uncovered, operatives, sleeper cells, and intelligence craft (`recon`, `source`, `records`) |
| **Strategy** | Cunning, Persuasion, enacted schemes/laws, multi-step plan clarity, and operational levers (`cover`, `timing`, `fallback`, `sanction`) |
| **Blowback** | Target garrison, Opposition, Ethical Debt, high-heat words (`massacre`, `terror`, `purge`), reduced by explicit cover and deniability |

$$\text{Success Chance} = \text{clamp}\Big(25 + 0.25 \cdot \text{Strength} + 0.22 \cdot \text{Insight} + 0.28 \cdot \text{Strategy} - 0.25 \cdot \text{Blowback} + 0.25 \cdot (\text{PlanQuality} - 50),\; 5\%,\; 95\%\Big)$$

![The Operative Cadre — Executing Written Plans Across Hostile Posts](../src/assets/images/lore_operatives.jpg)

#### Dual Verdicts — Throne vs. Shadow Chancellor
Every executed plan persists an after-action dossier (`campaign.missionReports`) containing **two independent verdicts**:
- **The Imperator’s Verdict (Temperament-Driven):** Judges moral method against the Throne’s current temperament — a **Sadistic** Imperator applauds brutal deterrence; a **Benevolent** Imperator condemns cruelty even when it succeeds.
- **Markus Vellus’s Verdict (Alignment-Neutral Competence):** Completely indifferent to moral righteousness; judges **Machiavellian competence** — deniability, concrete leverage, fallback contingencies, and low blowback. A principled but naive plan earns Markus’s cold contempt regardless of the Imperator’s praise.

---

### IV. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Threat assessment, 6 templates & cycle lifecycle | `src/game/imperialMissionEngine.ts` |
| Free-text news mission scoring & execution | `src/game/missionPlannerEngine.ts` |
| Briefing modal & War Table planner UI | `src/components/ImperialBriefingModal.tsx`, `src/components/WarTableView.tsx` |
| Unit verification suites | `src/game/imperialMissionEngine.test.ts`, `src/game/missionPlannerEngine.test.ts` |

- See also: [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)

---

## Four-Lane Technology Tree & Wunderwaffen

![Wunderwaffe — Imperial Super-Weapon Assembly in the Officina Mirabilis](../src/assets/images/lore_wonder_weapon.jpg)

> *Markus Vellus:* "The four-lane technology tree is deliberately wide at the base and unforgivingly convergent at the summit. Research is permanent and never refunded. If your *Officina Mirabilis* stalls before the *Koloss von Atlantis* or *Chronos-Anker* leaves the bay, do not blame the engineers — look at your Aether Grid. Every super-weapon is an energy problem wearing a brass helmet."

---

### I. Four Lanes, One Budget (`TECHNOLOGIES` in `diplomacyEngine.ts`)

| Lane | Latin Designation | Strategic Role | Concrete Unlocks |
| :--- | :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Plant output, storage cap, throughput | `Quantum Gate`, `500`-energy cap — **gates every late node** |
| **Lex Machine** | *Machina Legis* | Soft power, propaganda, semantic warfare | `+50%` / `+25%` doctrine spread; `Schattenlegion`, `Traumchor` |
| **Vivarium** | *Vivarium Imperii* | Splicing, monstrosity, husbandry | Sentient hybrids, *Ludi Monstrorum*, bio-*Wunderwaffen* |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering | `Donnergeschütz`, `Aetherspitze`, `Koloss`, `Chronos-Anker` |

---

### II. Complete Eleven-Node Technology Matrix

| Node | Lane | Tier | Prerequisite(s) | Exact Effect / Unlock |
| :--- | :--- | :---: | :--- | :--- |
| **Aether Condenser** | Aether Grid | `1` | — | `+25` energy per power plant |
| **Doctrinal Kernel** | Lex Machine | `1` | — | `+50%` doctrine spread; unlocks **Schattenlegion** |
| **Genetic Splicing** | Vivarium | `1` | — | Beast Lab splicing & sentient hybrids |
| **Promethium Bloom** | Aether Grid | `2` | `Aether Condenser` | `+50%` power-plant output |
| **Monstrum Forge** | Vivarium | `2` | `Genetic Splicing` | *Ludi Monstrorum*, spliced-slave entrants, bio-weapons |
| **Wunderwaffe Ballistics** | Wunderwerk | `2` | `Promethium Bloom` | **Donnergeschütz**; `+10%` Wunderwaffe dominance |
| **Void Capacitor** | Aether Grid | `3` | `Promethium Bloom` | Raises energy cap from `300` to **`500`** |
| **Semantic Quarantine** | Lex Machine | `3` | `Doctrinal Kernel` | `+25%` doctrine spread (stacks); unlocks **Traumchor** |
| **Quantum Gate** | Aether Grid | `4` | `Void Capacitor` | `+30%` plant output, `+2` energy/cycle; unlocks **Wolkengrab** |
| **Aether Phase** | Wunderwerk | `4` | `Quantum Gate` **+** `Wunderwaffe Ballistics` | `+15%` Wunderwaffe dominance; **Aetherspitze**, **Chronos-Anker** |
| **Apotheosis Engine** | Wunderwerk | `5` | `Quantum Gate` **+** `Monstrum Forge` | `+25%` Wunderwaffe dominance; **Koloss von Atlantis** |

![Sanctuarium Aetheris — Powering the Four-Lane Convergence](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

#### Convergence Prerequisites (`requiresAll`)
Tier 4 and Tier 5 Wunderwerk nodes enforce **dual-lane convergence** — `Aether Phase` requires both `Quantum Gate` and `Wunderwaffe Ballistics`, while `Apotheosis Engine` fuses `Quantum Gate` with `Monstrum Forge`. `researchTech` validates every prerequisite explicitly.

---

### III. Complete *Wunderwaffen* Catalogue (`WUNDERWAFFEN_CATALOG`)

Every Wunderwaffe is **developed** with Denarii + Energy (office-gated to the **Imperator** or an explicit imperial mandate) and **deployed once** against a foreign nation — permanent, irreversible, and immediately recorded on the imperial ledger:

| Weapon | Branch | Tech Gate | Exact Strategic Impact on Target |
| :--- | :--- | :--- | :--- |
| **Sonnengewehr** *(Sun Gun)* | Solar | — *(starter)* | **Subjugates:** `-40` stability, `-30` grip, `+14` dominance |
| **Donnergeschütz** *(Thunder Cannon)* | Ballistic | `Wunderwaffe Ballistics` | **Subjugates:** `-35` stability, `-35` grip, `+12` dominance |
| **Peststurm** *(Plague Storm)* | Bio | `Monstrum Forge` | **Weakens:** `-30` stability, `-15` grip, `+20` doctrine, `+8` dominance |
| **Schattenlegion** *(Shadow Legion)* | Psych | `Doctrinal Kernel` | **Destabilizes:** `-25` stability, `-20` grip, `+40` doctrine, `+10` dominance |
| **Aetherspitze** *(Aether Spire)* | Void | `Quantum Gate` **+** `Aether Phase` | **Subjugates:** `-45` stability, `-40` grip, `+16` dominance |
| **Fleischgarten** *(Flesh Garden)* | Bio | `Monstrum Forge` | **Terror:** `-35` stability, `-20` grip, **`+18` Arena Fervor**, `+11` dominance |
| **Traumchor** *(Dream Choir)* | Psych | `Semantic Quarantine` | **Pacifies:** `-30` stability, `-25` grip, **`+50` doctrine**, `+9` dominance |
| **Wolkengrab** *(Cloud Grave)* | Void | `Quantum Gate` | **Cyber Strike:** `-30` stability, **`-50` grip**, `+10` doctrine, `+8` dominance |
| **Koloss von Atlantis** *(Bio-Titan)* | Bio | `Monstrum Forge` **+** `Apotheosis Engine` | **Catastrophic Subjugation:** `-55` stability, `+20` dominance, **`+12` Arena Fervor** |
| **Chronos-Anker** *(Time Anchor)* | Chronal | `Aether Phase` | **Subjugates:** `-50` stability, `-45` grip, **`+22` dominance** |

#### Potency & Arena Coupling Formula
- **Multiplicative Potency:** `+10%` (*Wunderwaffe Ballistics*) × `+15%` (*Aether Phase*) × `+25%` (*Apotheosis Engine*).
- **Final Dominance Gain:** `round(weapon.dominance × potency)`.
- **Bio-Arena Feedback:** Deploying *Peststurm*, *Fleischgarten*, or *Koloss von Atlantis* floods **Arena Crowd Fervor**, supercharging Amphitheatrum purses and crowd loyalty.

![Bellum Totale — Burning the Barbarian Charter Before Deployment](../src/assets/images/lore_bellum_totale.jpg)

---

### IV. Strategic Counsel of the Shadow Chancellor

- **Never Waste a Subjugating Weapon on a Weak State:** Subjugated powers exit the valid target list permanently and begin paying `+40 DA` tribute (`-25 DA` garrison = `+15 DA` net). Reserve *Chronos-Anker* and *Koloss von Atlantis* for high-grip superpowers that resist infiltration.
- **Chain Psych Weapons Into Peaceful Conversion:** Firing *Traumchor* (`+50` doctrine) + *Schattenlegion* (`+40` doctrine) pushes a stubborn target to `90+` Doctrine Spread — one `spreadFaith` or `swayPublicOpinion` finishes the conversion cleanly.

---

### V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| 4-lane `TECHNOLOGIES`, `TECH_BRANCHES`, `researchTech` | `src/game/diplomacyEngine.ts` |
| `WUNDERWAFFEN_CATALOG`, `developWonderWeapon`, `deployWonderWeapon` | `src/game/psychwarEngine.ts` |
| Five-Year Plan automated weapon grants | `src/game/strategyEngine.ts` (`advanceFiveYearPlan`) |
| Interactive Tech Tree & Wunderwaffen UI | `src/components/TechTreeModal.tsx`, `src/components/WunderwaffenPanel.tsx` |

- See also: [`docs/finance-engine.md`](finance-engine.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md)
