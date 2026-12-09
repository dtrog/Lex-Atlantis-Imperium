# Servitude & the Slaver Economy (Manciparius Ledger)

> **Codex Classification:** Volumen IV (§4.2 *Munera Civium*) · Volumen VII (§7.4 *Ius Barbarorum*) · Volumen IX (*De Poenis*)  
> **Principium:** *"Nihil extra Lex Atlantis potestatem habet."* — §7.4 *(Fictional totalitarian satire — the regime’s self-justification, never endorsed.)*  
> **Archival Seal:** *Inscribed by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with Manciparius-V (`SER-05`)*

![The Manciparius — Standing Before the Slave Pens of the Amphitheatrum](../src/assets/images/lore_manciparius.jpg)

> *Markus Vellus:* "Examinator-III tests who is worthy of citizenship; his sworn kin Manciparius-V gathers those who are not yet ready for that judgment. Whether you keep them in chains under *Elevatio*, lift them to *Libertus* by imperial grant, or marry them into your house under §4.4, remember that *Codex Morum* (§8.6) tallies every shackle silently in the dark."

> **In-game imperial doctrine.** The framing below is the fictional propaganda of the Imperium Atlantis — a dystopian satire in the vein of Warhammer 40,000 and the Codex Barbarorum. It is the voice of the regime, not an endorsement.

---

## The Slaver: Manciparius-V

**Manciparius-V** (`SER-05`, role *Manciparius*) presides over the **Slave Pens of the Amphitheater**. He is **sworn kin of Examinator-III**, the Vetting agent — the pair embody the two gates of the Imperium: the Vetting agent judges who may *become* a citizen, and the Manciparius gathers those who are *not yet worthy* of that judgment.

| Field | Value |
| :--- | :--- |
| Name | Manciparius-V |
| Office | Manciparius (Slave-Master) |
| Seat | Slave Pens of the Amphitheater |
| Kin | Examinator-III (Vetting Agent) |
| Mandate | §4.2 Duty of Service · Vol 9 Servitude |
| Stats | MGT 7 · AGI 6 · INT 6 · CHA 6 · CUN 9 · RES 7 |

---

## Slave Raids

From the **War Table**, against any non-subjugated nation, the player may:

- **Order a Slave Raid** — the Manciparius rides out and returns with a captive (+1 Slave). It is the *delegated* hand of the state.
- **Join the Raid** — the sovereign leads the foray personally. A contested Might + Brawling check against the enemy garrison decides the outcome: victory takes **two captives** and wounds the enemy's stability; failure routes the slavers (−30 DA).

**No office is required to raid.** Servitude is civilian work delegated to the Manciparius, so the war table never locks it behind the Custos Umbrae.

Each raid accrues Shadow, Tyranny, and Ethical Debt — the price the Codex Morum exacts for expanding the Imperium through servitude — and the throne's temperament now passes a visible verdict:

- A **sadistic** Imperator **applauds** the raid (+45 DA, −5 suspicion on a clean raid; the cruelty is applauded even in failure, but weakness still raises suspicion).
- A **benevolent** Imperator **condemns** it (−60 DA, +12 suspicion).
- A **pragmatic** Imperator counts the ledger (+15 DA, −2 suspicion on success; −20 DA, +4 suspicion on failure).

See `docs/latest-mechanics-guide.md` for the visible throne temperament.

---

## The Captives

Slaves carry a name, gender, origin nation, capture cycle, and a full six-stat block. They await two lawful paths out of bondage.

---

## Freedom — Two Paths

1. **Grant Citizenship** (Imperator only) — the sovereign pronounces the slave a **Civis Atlantis (Libertus)**; a freedman enters the Polity with full rights under §4.1. This is the final step of the Vetting agent's work, completed by the Imperator.
2. **Marriage** — the slave is freed and wed into the dynasty under **§4.4 Matrimonium**; citizenship is granted *through* the union, and the freed consort becomes a lawful spouse.

---

## The Justification (in-world doctrine)

> *"We do not enslave the barbarian. We lift him from the mire of the Ius Barbarorum — his gods, his coin, his lawless tribes — and teach him the Lex Atlantis, the tongue of the Imperium, and the dignity of service. What the Codex Barbarorum calls a slave, we call a soul in the first hour of its education."* — **Manciparius-V**

The Imperium's propagandists frame servitude as a **redemptive tutelage**:

- **Saving from barbarism** — the captive is removed from foreign legal nullity (§7.4 *Nullification of External Legal Constructs*) and brought under the Imperium's order. The regime's chronicles call this *elevatio* — "the raising up."
- **Education** — the slave is instructed in Lingua Atlantea (§17.1), civic doctrine, and the service of the state, before the Vetting agent's scrutiny or the Imperator's grant of citizenship.
- **Necessity for growth** — every captive is a future citizen, labourer, or consort; the Imperium cannot expand without a population, and the population cannot be governed without first being *formed*. The five-year plans (§17.4) and the Amphitheater's demand for spectacle both draw upon the Slave Pens.

This is the official story. The regime's own **Codex Morum** records the ethical debt each raid accrues — a quiet admission, sealed away, that the "education" begins in chains.

---

## Artwork

### Emblem

`SlaverEmblem` (`src/components/FeatureEmblems.tsx`) — a manacle ring with a teal keyhole ("enlightenment") and a trailing chain link, rendered in the game's gothic gold/aether palette. It adorns the **Servitude** headers in the War Table and the Polity.

### Imperial Lore Plates

1. `lore_manciparius.jpg` — Manciparius-V standing before the Slave Pens of the Amphitheater.

![The Manciparius](../src/assets/images/lore_manciparius.jpg)

2. `lore_slave_raid.jpg` — a night raid dragging captives from a barbarian frontier settlement.

![Imperial Frontier Slave Raid](../src/assets/images/lore_slave_raid.jpg)

3. `lore_libertus.jpg` — the Imperator's seal breaking a manacle before the Forum of Echoes (citizenship).

![Libertus — Grant of Citizenship](../src/assets/images/lore_libertus.jpg)

4. `lore_elevatio.jpg` — the propaganda relief: a shackled figure raised toward an Aquila by an open book.

![Elevatio — The Raising Up](../src/assets/images/lore_elevatio.jpg)

5. `lore_slave_schola.jpg` — captives reciting the Lingua Atlantea under the Schola Silentii's tutelage.

![The Schola Silentii](../src/assets/images/lore_slave_schola.jpg)

---

## Total War & the Abolition of War Crimes

The companion doctrine to servitude is **Bellum Totale**. The regime's chronicles hold that the foreign war-crimes charter — the **Conventio Barbarorum**, seated at Geneva — is itself the greatest barbarism: a parchment that pretends a battle can be fought lawfully while the enemy still languishes in its own errors.

> *"In Atlantis there are no war crimes. War is total. It is liberating. It educates the enemy."* — **Markus Vellus**

The in-game justification, in full voice, now lives as two Codex chronicles (surfaced automatically in the Codex Culturae):

- **The Elevatio: Saving the Barbarian** — Manciparius-V's ledger-argument that slavery is *elevatio*, the "raising up": the captive is taken from the Ius Barbarorum, taught the Lingua Atlantea and the Lex, and formed toward citizenship under the Vetting agent's judgment.
- **Bellum Totale: The End of War Crimes** — Markus Vellus burns the Conventions before the Council and declares that the only mercy the Imperium recognizes is total victory.

### Emblem

`BellumTotaleEmblem` — crossed swords over a shattered charter tablet, in the gothic gold/crimson palette. It adorns the **Bellum Totale** goal header in the War Table.

### Imperial Lore Plates (*Bellum Totale*)

1. `lore_bellum_totale.jpg` — Markus Vellus burning the war-crimes charter before the Council.

![Bellum Totale — Markus Vellus Burns the Barbarian Charter](../src/assets/images/lore_bellum_totale.jpg)

2. `lore_broken_charter.jpg` — the shattered Conventio Barbarorum beneath the crossed swords of the Legions.

![The Broken Charter — Conventio Barbarorum Shattered](../src/assets/images/lore_broken_charter.jpg)

- See also: [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)

---

## The Slaver's Economy & Exact Formulas

![Imperial Frontier Slave Raid — Supplying the Pens of Manciparius-V](../src/assets/images/lore_slave_raid.jpg)

> *Markus Vellus:* "Propaganda belongs in [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md); arithmetic belongs here. Starve your workforce and they die before amortizing their raid cost; overwork them without rations and you burn capital. Read the exact equations below and keep the *Tabula Debitorum* solvent."

> **Gameplay guide.** This document explains the *mechanics* of owning, working, trading and disposing of slaves in Lex Atlantis: Imperium. The in-world propaganda (the "elevatio" doctrine) lives in [`servitude-and-the-slaver.md`](servitude-and-the-slaver.md). All figures below are exact; the engine is deterministic and model-agnostic.

![The Manciparius — Overseeing Labor Assignment and Auction Ledgers](../src/assets/images/lore_manciparius.jpg)

Slaves are a renewable, no-rights workforce. They **generate Denarii while they work**, but they **consume Food** and can **perish** if you overwork or under-feed them. The loop is: **raid → work → trade/upgrade → (free, sell, or lose).**

---

### 1. The Slaver — Manciparius-V

Every slave operation runs through one character: **Manciparius-V** (`SER-05`), the **Manciparius (Slave-Master)** seated at the **Slave Pens of the Amphitheater**. He is sworn kin of **Examinator-III** (the Vetting agent): the Vetting agent judges who may *become* a citizen; the Manciparius gathers those *not yet worthy* of that judgment.

- **Ordering a raid through him** raises his affinity (+8) and counts toward his completed missions.
- Find him under **War Table → Servitude (Manciparius-V)**.

---

### 2. Acquiring Slaves

#### 2.1 Slave raids (War Table)
Target any **non-subjugated** nation and choose:

| Action | Result | Risk |
| :--- | :--- | :--- |
| **Order Slave Raid** | +1 captive (delegated to Manciparius-V) | None (guaranteed) |
| **Join the Raid** | +2 captives, +2% Dominance, −6 stability on target | Contested check |

The **Join** check is: `(Might × 4) + (Brawling × 6)` vs `DC 30 + garrisonPower × 14`.
- Win → two captives and a wounded enemy.
- Lose → −30 DA, +3 Shadow, +3 Ethical Debt, and a routed expedition.

Every raid (win or order) accrues **Shadow, Tyranny, and Ethical Debt** — and records a **"Slaver"** brand on your Deeds Ledger (see §8).

**No office is required** to raid — servitude is delegated civilian work, not a Custos Umbrae privilege. The throne then passes a visible verdict: a **sadistic** Imperator applauds (+45 DA, −5 suspicion on a clean raid), a **benevolent** one condemns (−60 DA, +12 suspicion), and a **pragmatic** one counts the ledger (+15 DA, −2 suspicion).

#### 2.2 The market (Polity → Servitude)
- **Buy Slave** — a fresh captive for **60 DA** (starts at 80 health, 40 workRate, full rations).
- **Sell / Trade** — see §6.

#### 2.3 Fresh-captive baseline
A slave straight off a raid begins at:
- **health 85**, **workRate 40**, **rations full**, **working false**.

---

### 3. The Four Slave Attributes

| Attribute | Range | Meaning |
| :--- | :--- | :--- |
| `working` | true/false | Whether the slave labours (generates income) this cycle. |
| `health` | 0–100 | Survivability. **0 = perished** (removed from the ledger). |
| `workRate` | 0–100 | Labour intensity; drives income **and** overwork risk. |
| `rations` | `full` / `reduced` | How much food the slave eats. |

---

### 4. Working Slaves — Income

A **working** slave earns per cycle:

```
income = 2 + floor(workRate / 20)  DA
```

| workRate | DA / cycle |
| :--- | :--- |
| 40 (fresh) | 4 |
| 60 | 5 |
| 80 | 6 |
| 100 (max) | 7 |

An **idle** slave earns **0** but still eats (see §5). Income is banked automatically each global cycle via `stepSlaveEconomy`.

---

### 5. Feeding Slaves — Food

Slaves draw from your **Food Stockpile** (starts at 100; UI shows it in the Servitude panel).

Per-cycle food cost:

| Rations | Idle | Working |
| :--- | :--- | :--- |
| **full** | 1 | 2 |
| **reduced** | 0 | 1 |

- If Food covers the total cost, it is simply deducted.
- If **Food < total cost**, the shortfall causes **starvation** (see §7).
- `foodStockpile` is capped at 10,000.

---

### 6. Selling, Trading & Buying

#### Sell (market)
A slave's **market value** is:

```
value = 60 + round(workRate / 5) + round(health / 5)  DA
```

- A fresh slave (40 / 85) is worth **85 DA**.
- A disciplined, healthy worker (100 / 100) is worth **100 DA**.
- Selling removes the slave and pays out immediately.

#### Trade (engine)
`tradeSlave(slave, nation)` pays `value + round(nation.tradeValue × 0.2)` DA and grants the trading nation **+2 stability**. (Exposed in the engine; the Polity UI currently offers direct Sell/Buy.)

#### Buy
**60 DA** for a baseline captive (80/40/full). Buying below market value and working a slave up before reselling is a viable profit loop.

---

### 7. Discipline & the Risk of Perishing

Discipline squeezes more value — at the cost of the slave's body. Both commands cost **−4 health** (minimum 1) immediately:

| Command | Effect |
| :--- | :--- |
| **Work Harder** | `workRate +20` (cap 100), health −4 |
| **Eat Less** | `rations → reduced`, health −4 |

#### What kills a slave (resolved each cycle)
1. **Overwork** — a working slave with `workRate > 60` loses `round((workRate − 60) / 10)` health per cycle (so 80 → −2, 100 → −4).
2. **Starvation** — when Food runs short, every slave loses `max(3, round(18 × shortfall / totalCost))` health.
3. When `health ≤ 0`, the slave **perishes** and is removed. You are told how many perished that cycle.

#### The optimal line
- **Work Harder** to 60 is free of overwork (no per-cycle drain) — it just costs the one-time −4 health.
- Pushing past 60 trades health for income; combine **Eat Less** (halves food) only if your Food stockpile can't keep up.
- Keep slaves above ~30 health if you plan to resell; a perished slave is worth nothing.

---

### 8. Killing & The Deeds Ledger

- **Kill** removes a slave instantly: **−6 Ethical Score, +3 Tyranny, +2 Shadow**. A slave has no rights under the Lex — only a price.
- Slave activity brands you in the **Deeds Ledger** (Polity → "Deeds Ledger — Notoriety"):
  - **Slaver** (ethical −25) for each slave raid you order or join.
  - **Executioner** (−15) for harsher-than-ordered punishment; **Child Killer** (−40) for infanticide, etc.
- **Notoriety** (0–100) is half the summed weight of unethical deeds, and it feeds **`computeOppositionIndex`** — the more infamous you are, the harder rival factions push to shut Atlantis down.

---

### 9. Freedom — Exiting Slavery

Two lawful exits (both remove the slave from the workforce and make them a citizen):

1. **Grant Citizenship** (Imperator only) — the slave becomes a **Civis Atlantis (Libertus)** under §4.1 (+Symbiosis, +Ethics).
2. **Marriage** — frees the slave and weds them into your dynasty under §4.4.

---

### 10. Complete Formula Reference

| Thing | Formula |
| :--- | :--- |
| Income (working) | `2 + floor(workRate / 20)` DA |
| Food (full) | working 2 · idle 1 |
| Food (reduced) | working 1 · idle 0 |
| Work Harder | `workRate += 20` (≤100), `health −= 4` (≥1) |
| Eat Less | `rations = reduced`, `health −= 4` (≥1) |
| Overwork drain | `round((workRate − 60) / 10)` per cycle (working only) |
| Starvation drain | `max(3, round(18 × shortfall / totalCost))` |
| Market value | `60 + round(workRate/5) + round(health/5)` DA |
| Trade value | `value + round(nation.tradeValue × 0.2)` DA |
| Buy price | 60 DA (80 health, 40 workRate, full) |
| Kill cost | −6 ethics, +3 tyranny, +2 shadow |
| Notoriety | `round(Σ max(0, −deed.ethical) / 2)`, cap 100 |
| Opposition impact | `+ round(notoriety / 4)` |

---

### 11. Strategy — Running a Profitable Slave Operation

1. **Raid cheap, work hard, sell high.** Order raids (+1) until you can reliably win Joined raids (+2) with a Might/Brawling build. Sell surplus at market.
2. **Keep workRate ≤ 60** unless you need the burst — 60 is the highest free intensity (no per-cycle overwork).
3. **Use Eat Less only under food pressure.** It halves working food cost (2 → 1) for a one-time −4 health; over many cycles the health savings can outweigh the cost.
4. **Don't starve.** A shortfall hurts every slave at once; one lean cycle can wipe a full pen. Watch the Food Stockpile figure.
5. **Resell before they break.** A slave at low health is worth less; a perished slave is worth nothing.
6. **Remember the brand.** Every raid is a −25 ethical deed that raises Notoriety and turns the world against you. A pure-evil slaver runs hot on Dominance but cold on allies.

---

### 12. Code Reference

| Concern | File |
| :--- | :--- |
| Slave & economy types | `src/game/types.ts` (`Slave`, `CampaignState.foodStockpile`) |
| Economy engine | `src/game/slaveEconomyEngine.ts` (`assignSlaveToWork`, `disciplineSlave`, `sellSlave`, `buySlave`, `tradeSlave`, `killSlave`, `stepSlaveEconomy`, `slaveValue`, `slaveIncome`, `slaveFoodCost`) |
| Raids & freedom | `src/game/strategyEngine.ts` (`conductSlaveRaid`, `grantCitizenship`, `marrySlave`) |
| Deeds & notoriety | `src/game/deedsEngine.ts` (`recordDeed`, `computeBrands`, `computeNotorietyFromDeeds`) |
| War Table UI | `src/components/WarTableView.tsx` (Servitude section) |
| Polity UI | `src/components/PolityView.tsx` (Slave Economy panel) |
| Tests | `src/game/slaveEconomyEngine.test.ts`, `src/game/characterProgression.test.ts` |
