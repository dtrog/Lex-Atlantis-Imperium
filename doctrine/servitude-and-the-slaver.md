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

Raid cost is **`min(200, 40 + 20 × prior slave_raid deeds) DA`**, so repeated raiding has escalating fatigue pricing rather than a permanent flat fee. A successful raid also seizes grain for the granary, keeping the pens and the Legio fed — **but raids are not the only food source**: every working slave tends grain each cycle (§III.3) and the granary market sells an emergency batch for DA with no stage gate (§III.4).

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
Income = 2 + floor(workRate / 20) DA                       (full rations)
Income = floor((2 + floor(workRate / 20)) / 2) DA          (reduced rations)
```

| `workRate` | `40` (fresh) | `60` (no-overwork threshold) | `80` | `100` (max) |
| :--- | :---: | :---: | :---: | :---: |
| **DA / cycle — full rations** | `4 DA` | `5 DA` | `6 DA` | `7 DA` |
| **DA / cycle — reduced rations** | `2 DA` | `2 DA` | `3 DA` | `3 DA` |

**Wave 90 — reduced rations cost income.** A half-starved worker on `reduced` rations (whether by `Eat Less` or a pen-wide ration policy) banks only `floor(base / 2)` DA per cycle (`SLAVE_REDUCED_RATION_INCOME_DIVISOR = 2`): a `workRate-40` slave brings in `2 DA` instead of `4 DA`. Each cycle the reduced ration saves 1 grain, worth `1.6 DA` (`40 DA` per `25`-grain batch), so the cheap ration is no longer free: over ten cycles on one working slave (`workRate 40`, `health 80`, `1000` grain) `all_full` ends at `40 DA` + `990` grain (`+24 DA` net of grain value) while `all_reduced` ends at `20 DA` + `1000` grain (`+20 DA` net) — full rations come out ahead by `4 DA`. Reduced rations remain the emergency brake when the granary is empty: the working slave's `1` tended pays their `1` meal, where a full-ration worker would starve.

Slaves draw from `foodStockpile` (starts at `100`, capped at `10,000`), but **working slaves also tend the granary plots**: each living worker yields **`1` grain per cycle**, while idle slaves yield `0`. The yield is summed and added to the clamped stockpile (cap `10,000`) **before** the cycle's meals are counted, so the table below is the gross ration and the field yield offsets it:

| Rations | Idle eats | Working eats |
| :--- | :---: | :---: |
| **`full`** | `1` food | `2` food |
| **`reduced`** | `0` food | `1` food |

| Rations | Idle net | Working net |
| :--- | :---: | :---: |
| **`full`** | `−1` | `−1` (tends `1`, eats `2`) |
| **`reduced`** | `0` | `0` (tends `1`, eats `1`) |

A working full-ration slave nets **−1** food (yields 1, eats 2); a working reduced-ration slave nets **0** (yields 1, eats 1); an idle full-ration slave still eats 1 with no yield; an idle reduced-ration slave eats 0. **Worked example:** ten grain in the granary and one working, full-ration slave (`workRate 40`) leave the cycle with `10 + 1 yielded − 2 eaten = 9` grain, `+4 DA`, unchanged health, and the brief `Slaves worked (+4 DA), tended 1 grain and consumed 2 food.`

### 2. Discipline, Recovery & Mortality
The four work/ration commands are immediate and deliberately symmetrical — but they are **idempotent at their limits**: a command that would not change `workRate` or `rations` returns the same slave with **no health effect** (no free heal and no extra wear). The limit guard runs before the health adjustment; dead slaves are untouched. Each call still records its command briefing in `markusBriefing`.

| Command | Normal effect | At the limit (no-op) |
| :--- | :--- | :--- |
| **Work Harder** | `workRate +20` (cap `100`), `health −4` (floored at `1`) | `workRate >= 100`: slave unchanged, **no** health loss |
| **Eat Less** | `rations → reduced`, `health −4` (floored at `1`) | already `reduced`: slave unchanged, **no** `−4` |
| **Work Less** | `workRate −20` (floored at `0`), `health +6` (capped at `100`) | `workRate <= 0`: slave unchanged, **no** healing |
| **Eat More** | `rations → full`, `health +6` (capped at `100`) | already `full`: slave unchanged, **no** `+6` |

**Per-Cycle Mortality:**
1. **Overwork Drain:** Working slaves with `workRate > 60` lose `round((workRate − 60) / 10)` health per cycle (`80 → −2`, `100 → −4`). Keeping `workRate ≤ 60` incurs zero per-cycle overwork drain.
2. **Starvation Drain:** Whenever `foodStockpile + totalYield < totalCost` (after the field yield is added, before meals), every slave loses `max(3, round(18 × shortfall / totalCost))` health.
3. **Perishing:** At `health ≤ 0`, the slave perishes and is removed from the ledger.

### 3. Fields — Grain Yield (Wave 20)

`slaveFoodYield(slave)` returns `SLAVE_GRAIN_YIELD_PER_WORKER = 1` for a living working slave and `0` for an idle one; only living slaves (`health > 0`) are summed. `stepSlaveEconomy` computes `foodYield = Σ slaveFoodYield(slave)`, adds it to the clamped stockpile (cap `10,000`) **before** counting the cycle's meals, then consumes `foodCost = Σ slaveFoodCost(slave)` with the same starvation and health-loss rules. The ordering matters: a working full-ration slave drains **1** net (`10 → 9`), a working reduced-ration slave feeds their own keep from the fields (`0` net, survives an empty granary), an idle full-ration slave still starves without stock, and an idle reduced-ration slave eats `0`.

- The non-perished briefing is `Slaves worked (+${income} DA), tended ${foodYield} grain and consumed ${foodCost} food.`; when `starvation > 0` but nobody perished it appends ` — the granary ran short and the pen is weakened.` The perished message (`N slave(s) perished this cycle — starved or worked to death. The ledger notes the loss.`) is unchanged.
- No save shape change.

### 4. The Granary Market — Buy Grain (Wave 20)

`buySlaveGrain(campaign)` is a deliberate emergency valve for food shortages with **no stage gate** (unlike `buySlave`, it works below `hegemon`). Its constants are `SLAVE_GRAIN_BATCH = 25`, `SLAVE_GRAIN_PRICE = 40`, `SLAVE_GRAIN_CAP = 10,000`.

- **Clamping & refusals:** stock is clamped to `0..10,000` (a non-finite `foodStockpile` — e.g. `NaN` — is treated as `0`). At the cap (`stock >= 10,000`) it refuses with `The granary is already full.`; with fewer than `40` DA it refuses with `Requires 40 DA to buy grain.` (a non-finite purse counts as `0`). Both refusals return the campaign untouched.
- **Success:** it adds `min(25, 10000 − stock)` grain for exactly `40` DA — a partial batch near the cap still costs the full `40 DA` — deducts `40` DA, and sets `markusBriefing`/message to `Bought ${added} grain for 40 DA — the pens are fed.` The full-batch case reads `Bought 25 grain for 40 DA — the pens are fed.`
- The input campaign is not mutated, and no save shape changes.

**Servitude header (`PolityView.tsx`).** The Servitude panel header computes `livingSlaves`, `granaryUpkeep` (`Σ slaveFoodCost`), `granaryYield` (`Σ slaveFoodYield`), `granaryStock` (finite, non-negative), `granaryShortfall = max(0, upkeep − stock − yield)`, `granaryFull` (`stock >= 10000`), `granaryPurse` (finite `dinarii`, else `0`) and `grainUnaffordable` (`granaryPurse < 40`). It displays `data-testid="slave-grain-status"`: `Food {granaryStock} · fields +{granaryYield} · upkeep {granaryUpkeep}`, appending **`· short {granaryShortfall}`** whenever `granaryShortfall > 0`. Beside it, `data-testid="slave-buy-grain"` — **Buy Grain (+25 · 40 DA)** — calls `onBuySlaveGrain` and is `disabled` when `granaryFull || grainUnaffordable`, with the titles `The granary is already full.` / `Requires 40 DA to buy grain.` / `Buy 25 grain for 40 DA.`. `App.tsx` imports `buySlaveGrain` and uses a functional `setCampaign((prev) => …)` updater: calls `buySlaveGrain(prev)`, shows the result toast, plays the coin cue only on success and returns `res.state` — so rapid purchases cannot overwrite a queued campaign update. The header shows the sanitized finite stock, not a raw `NaN`/negative value.

### 5. Ration Policy Orders (Wave 21)

`SlaveRationPolicy = 'all_full' | 'idle_reduced' | 'all_reduced'`, and `SLAVE_RATION_POLICIES` lists those three ids in that order. `setSlaveRationPolicy(campaign, policy)` is a pen-wide **administrative order**, not a discipline command: it sets `rations` only, with **no health, DA or food change** and no save-shape change. It returns `{ state, ok, message }` and never mutates the input campaign; the returned state carries the message in `markusBriefing`.

| Policy id | Polity button | Label used in messages | Living workers | Living idle |
| :--- | :--- | :--- | :---: | :---: |
| `all_full` | **Full rations** | `full rations for the whole pen` | `full` | `full` |
| `idle_reduced` | **Workers full · idle reduced** | `full rations for workers and reduced rations for the idle` | `full` | `reduced` |
| `all_reduced` | **All reduced** | `reduced rations for the whole pen` | `reduced` | `reduced` |

- **Refusals:** an unknown policy returns `ok: false`, message `Unknown ration policy.`, campaign untouched. With no living slaves (`health > 0`; non-finite health counts as dead) it returns `ok: false`, message `No living slaves in the pens.`, campaign untouched.
- **Living only:** only living slaves have `rations` rewritten — dead slaves are left exactly as they were. `changed` counts living slaves whose `rations` actually changed.
- **Messages:** when `changed > 0` the message is `Ration policy set — ${label}; ${changed} slave(s) changed.` (exactly `1 slave changed.` for a single change); when `changed === 0` it is `The pen already follows the ration policy: ${label}.` The label is inserted from the table above.
- **Administration vs discipline:** the policy never applies the per-command health effects — a pen switched to `all_full` or `all_reduced` gains no healing and takes no wear. Only a per-slave discipline command that actually changes `workRate`/`rations` moves health, and at its limit it is a no-op (above). So repeated **Eat More** on a full-ration slave gives no free heal, repeated **Eat Less** on a reduced slave costs no `−4`, **Work Harder** at `100` costs no health, and **Work Less** at `0` heals nothing.

**Servitude ration-policy row & roster (`PolityView.tsx`).** The Servitude tab takes the prop `onSetSlaveRationPolicy: (policy: SlaveRationPolicy) => void`. It renders `data-testid="slave-ration-policy"` with the label **Ration policy** and three buttons `data-testid={`slave-ration-policy-${policy}`}` — labels **Full rations**, **Workers full · idle reduced**, **All reduced** — each calling `onSetSlaveRationPolicy(policy)` and carrying a descriptive `title` (**Full rations for every living slave.** / **Working slaves keep full rations; idle slaves go to reduced rations.** / **Reduced rations for every living slave.**). `App.tsx` imports `setSlaveRationPolicy` and wires the prop through a functional updater: `onSetSlaveRationPolicy={(policy) => { setCampaign((prev) => { const res = setSlaveRationPolicy(prev, policy); showToast(res.message); return res.state; }); }}` — rapid orders cannot overwrite a queued campaign update. Each slave's stats row now shows `Eats {slaveFoodCost(slave)} · tends {slaveFoodYield(slave)}`, and the four discipline buttons are disabled at their limits — **Work Harder** at `workRate >= 100`, **Eat Less** at `rations === 'reduced'`, **Work Less** at `workRate <= 0`, **Eat More** at `rations === 'full'` — with `disabled:opacity-40 disabled:cursor-not-allowed`. No save field is added.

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
| **Income (Working)** | `2 + floor(workRate / 20)` DA/cycle; **reduced rations halve it** (`floor(base / 2)`, `SLAVE_REDUCED_RATION_INCOME_DIVISOR = 2`) |
| **Food Cost** | `full`: working `2` · idle `1` · `reduced`: working `1` · idle `0` |
| **Field Yield** | `1` grain/cycle per living working slave (`slaveFoodYield`), `0` idle; added to the granary (cap `10,000`) **before** meals |
| **Net Food** | `full`: working `−1` (`10 → 9`) · idle `−1` · `reduced`: working `0` · idle `0` |
| **Grain Market** | `25` grain for `40 DA` (`buySlaveGrain`, **no stage gate**), cap `10,000`; full `40 DA` even on a partial batch near the cap; refuses at cap or under `40 DA` |
| **Work/Ration Commands** | Harder/Less: `workRate ±20`; Eat Less/More: `reduced`/`full`. Only when the value changes: Harder/Eat Less `health −4`, Work Less/Eat More `health +6`; at the limit (`workRate` `100`/`0`, `rations` `reduced`/`full`) the slave is returned untouched, no health change |
| **Ration Policy (Wave 21)** | `setSlaveRationPolicy(campaign, policy)`: `all_full` → all living `full`; `idle_reduced` → living workers `full`, idle `reduced`; `all_reduced` → all living `reduced`. Dead untouched; **no health/DA/food change**. Refusals `Unknown ration policy.` / `No living slaves in the pens.`; message `Ration policy set — ${label}; ${changed} slave(s) changed.` or `The pen already follows the ration policy: ${label}.` |
| **Overwork / Starvation** | `round((workRate − 60) / 10)` / cycle · starvation `max(3, round(18 × shortfall / totalCost))` |
| **Market Value / Trade** | Appraisal `60 + round(workRate / 5) + round(health / 5)` DA (term-wise rounding); auction stock capped at `59 DA` · trade `sale value + round(nation.tradeValue × 0.2)` DA (auction total capped at `59`) |
| **Slave Identity** | Raid `slave_<cycle>_<slot>`; auction `slave_bought_<cycle>_<slot>` — the first slot whose id *and* name are unused (joined raid shares one `SlaveIdentityReservations` bucket) |
| **Duplicate-Slave Load Repair** | Same string `id` collapses to the **first occurrence** (first-wins), other fields/references kept; idempotent |
| **Buy / Kill** | `60 DA` (`80 HP`, `40 workRate`, `full`; requires `slave_economy`/hegemon) \| `−6` ethics, `+3` tyranny, `+2` shadow, `+35`-severity `slavery` atrocity debt (Opposition `severity/5 = 7` next cycle, no Suspicion) |
| **Notoriety / Opposition** | `round(Σ max(0, −deed.ethical) / 2)` (cap `100`) · Opposition `+round(notoriety / 4)` |

- **Hold `workRate` at `60` for Perpetual Output:** `60` yields `5 DA/cycle` with zero per-cycle overwork drain.
- **Deploy `Eat Less` Under Granary Pressure Only:** Halving working food (`2 → 1`) makes a working slave **food-neutral** (tends `1`, eats `1`), while a full-ration worker still drains `1` net (`10 → 9` at ten grain). Reduced rations also halve the worker's income each cycle (`4 → 2 DA` at `workRate 40`), so keep the pen on full rations while the granary can pay for them. Never allow a shortfall — starvation strikes the entire pen at once.
- **Use the Ration Policy for Batch Orders:** `setSlaveRationPolicy` flips the whole living pen in one order with no health or DA side-effect; `idle_reduced` is the pen-wide grain saver (working full, idle reduced). The order is administration, not discipline — it never heals and never hurts — but the rations it sets carry their per-cycle effect on the next `stepSlaveEconomy` (reduced rations halve a worker's income).
- **Repeated `Eat More` Buys No Free Heal:** at full rations the command is a no-op (same slave, no `+6`). Likewise `Eat Less` on a reduced slave costs no `−4`, `Work Harder` at `100` no health, and `Work Less` at `0` no healing — the per-slave buttons are disabled at those limits.
- **Fields Do Not Feed the Idle:** only working slaves tend grain; an idle full-ration slave still eats `1` with no yield, and an idle reduced-ration slave eats nothing.
- **Buy Grain at the Shortfall, Not at the Cap:** `buySlaveGrain` sells `25` grain for `40 DA` with no stage gate, so an early pen can be fed below `hegemon`; a batch near the cap still costs the full `40 DA` and is clipped at `10,000`, so buy only when the granary is genuinely short.
- **Sell Before Health Collapses:** A dead slave pays nothing; liquidate aging captives while their appraisal stays near `85–100 DA`. Auction-bought stock is worth at most `59 DA` on resale, so buy it to work or refine — never to flip.
- **Killing Is Sealed, Not Clicked:** Killing a slave is confirmed through the **Rite of Consequence**, which names the body, prices the immediate consequences — the ethics, the tyranny, the Dominance and the coin — and, when the act files one, names the *Debitum Cruentum* with its severity and due cycle. The debt itself still lands **1–3 cycles later**, and **Advance Cycle**'s pre-flight telegraphs it when the bill is about to fall due.

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Slave & food types | `src/game/types.ts` (`Slave`, `CampaignState.foodStockpile`) |
| Slave labor, rations, discipline, ration policy, market & trade engine | `src/game/slaveEconomyEngine.ts` (`SlaveRationPolicy`, `SLAVE_RATION_POLICIES`, `setSlaveRationPolicy`, `disciplineSlave`) |
| Fields yield, granary market, ration-policy row & roster UI | `src/game/slaveEconomyEngine.ts` (`slaveFoodCost`, `slaveFoodYield`, `buySlaveGrain`, `stepSlaveEconomy`), `src/components/PolityView.tsx`, `src/App.tsx` |
| Slave identity allocation (`SlaveIdentityReservations`, `generateSlave`, `buySlave`) & duplicate-id load repair | `src/game/strategyEngine.ts`, `src/game/slaveEconomyEngine.ts`, `src/game/saveSystem.ts` |
| Slave raids, *Bellum Totale*, manumission & marriage | `src/game/strategyEngine.ts` |
| Deeds, brands & notoriety | `src/game/deedsEngine.ts` |
| War Table, Polity UI & Emblems | `src/components/WarTableView.tsx`, `src/components/PolityView.tsx`, `src/components/FeatureEmblems.tsx` |
| Unit verification suites | `src/game/slaveEconomyEngine.test.ts`, `src/game/characterProgression.test.ts`, `src/game/strategyEngine.test.ts`, `src/game/saveSystem.test.ts`, `src/game/wave20SlaveFood.test.ts`, `src/game/wave20SlaveFoodUi.test.ts`, `src/game/docParityRegistry.test.ts` |

- See also: [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md)
