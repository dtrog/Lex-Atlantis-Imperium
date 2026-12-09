# The Fiscus & the Atlantis Monetary System (AMS)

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
- **Keep the Fiscus Above 200 DA:** Falling below `200 DA` adds `+6` to `assessImperialThreat`, provoking Markus Vellus or the Imperator to issue *The Replenished Fisc* emergency mission ([`docs/imperial-missions.md`](imperial-missions.md)).

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Dual treasuries, interest, standing upkeep & Aether decay | `src/game/financeEngine.ts` |
| Cycle integration & AMS trade tax (§A.7) | `src/game/strategyEngine.ts` |
| Debt crisis family-sale remedies | `src/game/familySale.ts` |
| Unit verification suite | `src/game/financeEngine.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/imperial-missions.md`](imperial-missions.md), [`docs/energy-and-diplomacy.md`](energy-and-diplomacy.md), [`docs/slaver-economy-guide.md`](slaver-economy-guide.md)
