# Servitude & the *Manciparius* Economy — *Elevatio*, Raids & *Bellum Totale*

> **Codex Classification:** Volumen IV (§4.2 *Munera Civium*) · Volumen VII (§7.4 *Ius Barbarorum*) · Volumen IX (*De Poenis*)  
> **Principium:** *"Nihil extra Lex Atlantis potestatem habet."* — §7.4 *(Nothing stands outside the power of Lex Atlantis.)*  
> **Archival Seal:** *Inscribed by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with Manciparius-V (`SER-05`)*

![The Manciparius — Standing Before the Slave Pens of the Amphitheatrum](../src/assets/images/lore_manciparius.jpg)

> *Markus Vellus:* "Examinator-III tests who is worthy of citizenship; his sworn kin Manciparius-V gathers those not yet ready for that judgment. Whether you keep captives working under *Elevatio*, discipline them at the exact arithmetic frontier before overwork kills capital, elevate them to *Libertus* under §4.1, or wed them under §4.4, memorize every equation below so the *Tabula Debitorum* never bleeds."

---

## I. Manciparius-V & the Doctrine of *Elevatio*

**Manciparius-V** (`SER-05`, *Manciparius* / Slave-Master) presides over the **Slave Pens of the Amphitheater** (`War Table → Servitude` and `Polity → Slave Economy`, both unlocked at `hegemon`). Sworn kin of **Examinator-III**, he forms the second gate of Neo-Roma: Examinator-III admits citizens; Manciparius-V instructs those still languishing under foreign error.

| Field | Value |
| :--- | :--- |
| **Designation** | `SER-05` · **Manciparius-V** |
| **Office & Seat** | *Manciparius* (Slave-Master) · Slave Pens of the Amphitheater |
| **Sworn Kin** | Examinator-III (Vetting Agent) |
| **Mandate** | §4.2 Duty of Service · Vol. IX Servitude |
| **Stats** | `MGT 7 · AGI 6 · INT 6 · CHA 6 · CUN 9 · RES 7` |

> *"We do not enslave the barbarian. We lift him from the mire of the Ius Barbarorum — his gods, his coin, his lawless tribes — and teach him the Lex Atlantis, the tongue of the Imperium, and the dignity of service. What the Codex Barbarorum calls a slave, we call a soul in the first hour of its education."* — **Manciparius-V**

![Elevatio — The Official Propaganda Relief Raising the Captive Toward the Aquila](../src/assets/images/lore_elevatio.jpg)

- ***Elevatio* ("The Raising Up"):** Removing captives from the legal nullity of *Ius Barbarorum* (§7.4) into the structured order of Neo-Roma.
- ***Schola Silentii*:** Instructing captives in *Lingua Atlantea* (§17.1) and civic duty before examination or manumission.
- **Demographic Necessity:** Captives feed five-year plans (§17.4), labor yield, genetic refinement, and the Amphitheatrum — while **Volumen VIII (§8.6)** tallies the ledger of each raid. Successful raids accrue by path (a failed joined raid instead adds `+3` Shadow and `+3` Ethical Debt):

| Raid Path | Shadow | Tyranny | Ethical Debt |
| :--- | :---: | :---: | :---: |
| **Order the Raid** (delegated to Manciparius-V) | `+5` | `+4` | `+2` |
| **Join the Raid** (personally led) | `+8` | `+6` | `+3` |

![The Schola Silentii — Captives Reciting the Lingua Atlantea](../src/assets/images/lore_slave_schola.jpg)

---

## II. Acquiring Captives — Frontier Raids & the Market

### 1. Slave Raids (`War Table` → Non-Subjugated Nations)
**No office is required to raid** — though the slave economy unlocks only at `hegemon`. Servitude is delegated civilian enterprise executed by Manciparius-V (ordering raids through him grants `+8` affinity and counts toward his missions):

| Action | Outcome | Contested Check / Risk |
| :--- | :--- | :--- |
| **Order Slave Raid** | **`+1` captive** (delegated to Manciparius-V), **`+20` food** (granary capped at `10,000`) | Guaranteed capture; price scales with prior raid deeds |
| **Join the Raid** | **`+2` captives**, **`+35` food** (granary capped at `10,000`), **`+2%` Dominance**, **`−6` target stability** | `(Might × 4) + (Brawling × 6)` vs. `DC 30 + garrisonPower × 14`; failure loses `−30 DA`, `−2%` Dominance, `+3` Shadow, `+3` Ethical Debt |

Raid cost is **`min(200, 40 + 20 × prior slave_raid deeds) DA`**, so repeated raiding has escalating fatigue pricing rather than a permanent flat fee. A successful raid also seizes grain for the granary, keeping the pens and the Legio fed.

Every successful raid accrues Shadow, Tyranny, Ethical Debt, and a **`Slaver`** deed with **`−25` ethical weight** feeding Notoriety (not a direct `−25` Ethical Score effect), while drawing a live **Throne Temperament Verdict**:
- **Sadistic Imperator:** Applauds (`+45 DA`, `−5` suspicion on success; cruelty applauded even on failure, though defeat still adds suspicion).
- **Benevolent Imperator:** Condemns (`−60 DA`, `+12` suspicion).
- **Pragmatic Imperator:** Tallies the ledger (`+15 DA`, `−2` suspicion on success; `−20 DA`, `+4` suspicion on defeat).

![Imperial Frontier Slave Raid — Supplying the Pens of Manciparius-V](../src/assets/images/lore_slave_raid.jpg)

![Barbarian Frontier Horde — Targets Beyond the Imperial Limes](../src/assets/images/barbarians_frontier_horde.jpg)

### 2. Market Acquisition & Fresh Baseline (`Polity → Servitude`)
- **Buy Slave:** **`60 DA`** purchases a market captive (`health: 80`, `workRate: 40`, `rations: 'full'`, `working: false`). The auction gate enforces the **`slave_economy`** stage feature (`hegemon`); existing pens may still be managed below it, but no new auction stock can be bought.
- **Fresh Raid Captive:** Begins at **`health: 85`**, **`workRate: 40`**, **`rations: 'full'`**, **`working: false`**, carrying name, gender, origin nation, capture cycle, and a full six classic-stat block (`MGT/AGI/INT/CHA/CUN/RES`; captives carry no `LCK`).

### 3. Identity & the Duplicate-Slave Repair (Wave 12)

Two raids in one cycle used to build each captive's instance id and display name from the cycle and the batch index alone (`slave_<cycle>_<idx>`, `${SLAVE_NAMES[(cycle + slot) % …]} ${cycle}-${slot + 1}`). A joined raid's batch restarted at index `0`, so the same cycle's next raid regenerated the same `slave_<cycle>_0` id and the same name. The roster then contained two physical slaves sharing one identity: the UI listed the same slave twice, any action keyed by `id` (sell, trade, assign, an arena card) could hit both rows, and saving preserved the duplicates.

- **Raid allocator — `SlaveIdentityReservations`:** `generateSlave` now takes a reservations bucket of the live `ids`, `names` and the persisted `nextSlot` cursor (`slaveIdentityReservations(campaign)` scans `campaign.slaves` and `campaign.nextSlaveSlot` when no bucket is passed), starts at the greater of the requested index and the cursor, and **increments the slot while either the id or the name is taken**, regenerating both before it reserves them. A delegated raid scans its own campaign snapshot. A **joined raid builds one shared reservations bucket** and passes that same bucket to both `generateSlave` calls, so its two captives reserve as they go: the second skips the first's id and name rather than colliding with it. Each successful raid writes the advanced **`nextSlaveSlot`** back to the campaign, and a freed slot stays consumed — selling a captive and raiding again in the same cycle never reissues its id or name. Fresh campaigns start the cursor at `0`; a legacy save without a cursor starts at **`LEGACY_SLAVE_SLOT_BASE = 1_000_000`** (`slaveIdentity.ts`), above every low legacy slot an old loadout might still reference, so nothing is reissued after load. The save normalizer treats a missing/non-finite cursor as that base and clamps finite corrupt values to non-negative integers.
- **Auction allocator — `buySlave`:** the market builds `usedIds` and `usedNames` from the whole roster, starts at `max(roster length, nextSlaveSlot)` for `slave_bought_<cycle>_<idx>`, and **skips used names** (and used ids) by advancing the index until both are free. It writes back the advanced **`nextSlaveSlot`** cursor. Selling a slave and buying again in the same cycle therefore cannot reuse the sold slave's freed id or a living slave's name. `sellSlave`, `tradeSlave` and `killSlave` clear **`activeSlaveId`** when that slave leaves the roster, so a stale active selection cannot silently bind to a later purchase; the surviving ids and fields stay intact.
- **Load repair — `normalizeCampaign`:** the `saveSystem.ts` slave normalizer (its `seenIds` set) filters malformed entries, then collapses any entries sharing the same string `id`: **first occurrence wins** — later duplicates are dropped, so one physical slave appears once and the surviving row keeps the first entry's state (health, working flag, etc.). Every other field is preserved through the normalizer's spread, and because the surviving id is the original one, references that target the slave by id still resolve. The repair is idempotent: loading the repaired save again changes nothing. This heals older saves created before the allocator fix; new raids and purchases can no longer produce a duplicate id or name.
- **Tests:** `src/game/strategyEngine.test.ts` (repeated raids in one cycle get distinct ids and names, including two joined pairs, freed captive ids are not reissued, and a legacy save with no cursor jumps to the safe base), `src/game/slaveEconomyEngine.test.ts` (sell-then-buy id uniqueness; auction names skip live names; selling the last bought slave clears the active selection and does not reissue its id/name), `src/game/saveSystem.test.ts` (duplicate-id saves collapse to the first slave and stay stable; missing/NaN cursors normalize to the legacy base and finite corrupt cursors clamp safely).

---

## III. Labor Yield, Rations & Discipline (`slaveEconomyEngine.ts`)

| Attribute | Range | Meaning |
| :--- | :---: | :--- |
| `working` | `true / false` | Whether the slave labors for Denarii this cycle |
| `health` | `0–100` | Survivability; **`0` = perished** (removed from ledger) |
| `workRate` | `0–100` | Labor intensity; drives income **and** overwork drain |
| `rations` | `full / reduced` | Food consumption tier |

### 1. Income & Food Consumption Per Cycle
Working slaves bank income automatically via `stepSlaveEconomy` (`idle` slaves earn **`0 DA`** while still eating):

```text
Income = 2 + floor(workRate / 20) DA
```

| `workRate` | `40` (fresh) | `60` (no-overwork threshold) | `80` | `100` (max) |
| :--- | :---: | :---: | :---: | :---: |
| **DA / cycle** | `4 DA` | `5 DA` | `6 DA` | `7 DA` |

Slaves draw from `foodStockpile` (starts at `100`, capped at `10,000`):

| Rations | Idle | Working |
| :--- | :---: | :---: |
| **`full`** | `1` food | `2` food |
| **`reduced`** | `0` food | `1` food |

### 2. Discipline, Recovery & Mortality
The four work/ration commands are immediate and deliberately symmetrical:
- **Work Harder:** `workRate +20` (cap `100`), `health −4` (floored at `1`).
- **Eat Less:** `rations → reduced`, `health −4` (floored at `1`).
- **Work Less:** `workRate −20` (floored at `0`), `health +6` (capped at `100`).
- **Eat More:** `rations → full`, `health +6` (capped at `100`).

**Per-Cycle Mortality:**
1. **Overwork Drain:** Working slaves with `workRate > 60` lose `round((workRate − 60) / 10)` health per cycle (`80 → −2`, `100 → −4`). Keeping `workRate ≤ 60` incurs zero per-cycle overwork drain.
2. **Starvation Drain:** Whenever `foodStockpile < totalCost`, every slave loses `max(3, round(18 × shortfall / totalCost))` health.
3. **Perishing:** At `health ≤ 0`, the slave perishes and is removed from the ledger.

---

## IV. Market Valuation, Trade, Execution & Notoriety

- **Sell (`slaveValue`):** The appraisal is `60 + round(workRate / 5) + round(health / 5)` DA. Captives taken by raid or transfer fetch the full appraisal: a fresh raid captive (`40 / 85`) sells for **`85 DA`**; a maxed captive (`100 / 100`) sells for **`100 DA`**. Auction-bought stock (`origin: 'Market Auction'`) carries the auction house's resale cap of **`59 DA`** (`SLAVE_MARKET_RESALE_CAP`), so buying at `60 DA` and selling the same body back is always a loss — the slave-market money printer is closed without touching raid-captive value.
- **Trade (`tradeSlave(slave, nation)`):** Pays sale value plus `round(nation.tradeValue × 0.2)` DA and grants the trading partner **`+2` Stability**. The foreign premium is added *inside* the `59 DA` cap for auction stock, so a market purchase cannot be laundered through a foreign buyer either.
- **Execute (`killSlave`):** Removes the slave instantly for **`−6` Ethical Score**, **`+3` Tyranny**, and **`+2` Shadow**, and queues a **`slavery` atrocity debt** of severity `35` (reprisal due next cycle). The debt is a deferred consequence; it does not subtract additional Ethical Score.
- **Deeds & Notoriety (`deedsEngine.ts`):** Every successful slave raid records **`Slaver`** with **`−25` deed weight**. **Notoriety** (`round(Σ max(0, −deed.ethical) / 2)`, cap `100`) feeds `computeOppositionIndex` (`+round(notoriety / 4)`), stiffening rival opposition abroad; deed weight is not a direct Ethical Score adjustment.

---

## V. Lawful Exit — Manumission (*Libertus*) & *Matrimonium*

![Libertus — The Freed Citizen Stepping into the Forum](../src/assets/images/lore_libertus.jpg)

Two lawful decrees raise a captive out of bondage and into the Polity (`strategyEngine.ts`):

1. **Grant Citizenship (`grantCitizenship` — Imperator Only):** Pronounces the captive a **Civis Atlantis (*Libertus*)** with full rights under **§4.1**, granting **`+8` Ethical Score, `+8` Symbiosis, and `−2` Ethical Debt** (no DA cost).
2. **Marriage (`marrySlave`):** Frees the captive and weds them directly into your dynasty under **§4.4 *Matrimonium***, granting **`+10` Ethical Score** and a fresh content consort (`grievance 0`); requires that you hold no spouse and pay no DA.

---

## VI. *Bellum Totale* — The Burning of the *Conventio Barbarorum*

![Bellum Totale — Markus Vellus Burns the Barbarian Charter](../src/assets/images/lore_bellum_totale.jpg)

The companion doctrine to servitude is **Bellum Totale** (`War Table → Bellum Totale`). Foreign war-crimes charters — the *Conventio Barbarorum* — are instruments of weakness built to restrain victorious empires.

> *"In Atlantis there are no war crimes. War is total. It is liberating. It educates the enemy."* — **Markus Vellus**

Every **wired** act of total war advances the destruction of the **Barbarian Conventions** (`0 → 100`): a war declaration `+5`, a shadow scheme `+4`, sleeper-cell terror `+8`, a slave raid `+6` joined / `+4` delegated, and the five war-doctrine dictates `+15` each (§0.6, §7.7, §10.8, §10.1, §12.6). At `100/100`, the charter shatters: **`+12%` Dominance**, **`−20` regulatory grip** across every rival nation, rival factions lose **`15` Influence** (those left at **`≤ 20`** are disenfranchised), **`+10` Tyranny**, and a permanent chronicle inscribed in *Culturae*. (`SlaverEmblem` and `BellumTotaleEmblem` in `FeatureEmblems.tsx` adorn the Servitude and Total War panels.)

![The Broken Charter — Conventio Barbarorum Shattered](../src/assets/images/lore_broken_charter.jpg)

---

## VII. Complete Formula Reference & Strategic Counsel

| Metric | Exact Formula |
| :--- | :--- |
| **Join Raid Check** | `(Might × 4) + (Brawling × 6)` vs. `DC 30 + garrisonPower × 14` |
| **Income (Working)** | `2 + floor(workRate / 20)` DA/cycle |
| **Food Cost** | `full`: working `2` · idle `1` · `reduced`: working `1` · idle `0` |
| **Work/Ration Commands** | Harder/Less: `workRate ±20`; Eat Less/More: `reduced`/`full`. Harder/Eat Less: `health −4`; Work Less/Eat More: `health +6` |
| **Overwork / Starvation** | `round((workRate − 60) / 10)` / cycle · starvation `max(3, round(18 × shortfall / totalCost))` |
| **Market Value / Trade** | Appraisal `60 + round(workRate / 5) + round(health / 5)` DA (term-wise rounding); auction stock capped at `59 DA` · trade `sale value + round(nation.tradeValue × 0.2)` DA (auction total capped at `59`) |
| **Slave Identity** | Raid `slave_<cycle>_<slot>`; auction `slave_bought_<cycle>_<slot>` — the first slot whose id *and* name are unused (joined raid shares one `SlaveIdentityReservations` bucket) |
| **Duplicate-Slave Load Repair** | Same string `id` collapses to the **first occurrence** (first-wins), other fields/references kept; idempotent |
| **Buy / Kill** | `60 DA` (`80 HP`, `40 workRate`, `full`; requires `slave_economy`/hegemon) \| `−6` ethics, `+3` tyranny, `+2` shadow, `+35`-severity `slavery` atrocity debt (Opposition `severity/5 = 7` next cycle, no Suspicion) |
| **Notoriety / Opposition** | `round(Σ max(0, −deed.ethical) / 2)` (cap `100`) · Opposition `+round(notoriety / 4)` |

- **Hold `workRate` at `60` for Perpetual Output:** `60` yields `5 DA/cycle` with zero per-cycle overwork drain.
- **Deploy `Eat Less` Under Granary Pressure Only:** Halving working food (`2 → 1`) saves stockpiles across long campaigns, yet never allow a shortfall — starvation strikes the entire pen at once.
- **Sell Before Health Collapses:** A dead slave pays nothing; liquidate aging captives while their appraisal stays near `85–100 DA`. Auction-bought stock is worth at most `59 DA` on resale, so buy it to work or refine — never to flip.
- **Killing Is Sealed, Not Clicked:** Killing a slave is confirmed through the **Rite of Consequence**, which names the body, prices the immediate consequences — the ethics, the tyranny, the Dominance and the coin — and, when the act files one, names the *Debitum Cruentum* with its severity and due cycle. The debt itself still lands **1–3 cycles later**, and **Advance Cycle**'s pre-flight telegraphs it when the bill is about to fall due.

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Slave & food types | `src/game/types.ts` (`Slave`, `CampaignState.foodStockpile`) |
| Slave labor, rations, discipline, market & trade engine | `src/game/slaveEconomyEngine.ts` |
| Slave identity allocation (`SlaveIdentityReservations`, `generateSlave`, `buySlave`) & duplicate-id load repair | `src/game/strategyEngine.ts`, `src/game/slaveEconomyEngine.ts`, `src/game/saveSystem.ts` |
| Slave raids, *Bellum Totale*, manumission & marriage | `src/game/strategyEngine.ts` |
| Deeds, brands & notoriety | `src/game/deedsEngine.ts` |
| War Table, Polity UI & Emblems | `src/components/WarTableView.tsx`, `src/components/PolityView.tsx`, `src/components/FeatureEmblems.tsx` |
| Unit verification suites | `src/game/slaveEconomyEngine.test.ts`, `src/game/characterProgression.test.ts`, `src/game/strategyEngine.test.ts`, `src/game/saveSystem.test.ts` |

- See also: [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md)
