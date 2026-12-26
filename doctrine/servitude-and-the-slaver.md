# Servitude & the *Manciparius* Economy — *Elevatio*, Raids & *Bellum Totale*

> **Codex Classification:** Volumen IV (§4.2 *Munera Civium*) · Volumen VII (§7.4 *Ius Barbarorum*) · Volumen IX (*De Poenis*)
> **Principium:** *"Nihil extra Lex Atlantis potestatem habet."* — §7.4 *(Nothing stands outside the power of Lex Atlantis.)*
> **Archival Seal:** *Inscribed by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with Manciparius-V*

![The Manciparius — Standing Before the Slave Pens of the Amphitheatrum](../src/assets/images/lore_manciparius.jpg)

> *Markus Vellus:* "Examinator-III tests who is worthy of citizenship; his sworn kin Manciparius-V gathers those not yet ready for that judgment. Whether you keep captives working under *Elevatio*, discipline them at the exact arithmetic frontier before overwork kills capital, elevate them to *Libertus* under §4.1, or wed them under §4.4, memorize every equation below so the *Tabula Debitorum* never bleeds."

---

## I. Manciparius-V & the Doctrine of *Elevatio*

**Manciparius-V** (*Manciparius*, the Slave-Master) presides over the **Slave Pens of the Amphitheater**. Sworn kin of **Examinator-III**, he forms the second gate of Neo-Roma: Examinator-III admits citizens; Manciparius-V instructs those still languishing under foreign error.

| Field | Value |
| :--- | :--- |
| **Designation** | **Manciparius-V** |
| **Office & Seat** | *Manciparius* (Slave-Master) · Slave Pens of the Amphitheater |
| **Sworn Kin** | Examinator-III (Vetting Agent) |
| **Mandate** | §4.2 Duty of Service · Vol. IX Servitude |
| **Stats** | MGT 7 · AGI 6 · INT 6 · CHA 6 · CUN 9 · RES 7 |

> *"We do not enslave the barbarian. We lift him from the mire of the Ius Barbarorum — his gods, his coin, his lawless tribes — and teach him the Lex Atlantis, the tongue of the Imperium, and the dignity of service. What the Codex Barbarorum calls a slave, we call a soul in the first hour of its education."* — **Manciparius-V**

![Elevatio — The Official Propaganda Relief Raising the Captive Toward the Aquila](../src/assets/images/lore_elevatio.jpg)

- ***Elevatio* ("The Raising Up"):** Removing captives from the legal nullity of *Ius Barbarorum* (§7.4) into the structured order of Neo-Roma.
- ***Schola Silentii*:** Instructing captives in *Lingua Atlantea* (§17.1) and civic duty before examination or manumission.
- **Demographic Necessity:** Captives feed five-year plans (§17.4), labor yield, genetic refinement, and the Amphitheatrum — while **Volumen VIII (§8.6)** tallies the ledger of each raid. Successful raids accrue by path (a failed joined raid instead adds +3 Shadow and +3 Ethical Debt):

| Raid Path | Shadow | Tyranny | Ethical Debt |
| :--- | :---: | :---: | :---: |
| **Order the Raid** (delegated to Manciparius-V) | `+5` | `+4` | `+2` |
| **Join the Raid** (personally led) | `+8` | `+6` | `+3` |

![The Schola Silentii — Captives Reciting the Lingua Atlantea](../src/assets/images/lore_slave_schola.jpg)

---

## II. Acquiring Captives — Frontier Raids & the Market

### 1. Slave Raids

**No office is required to raid** — though the slave economy unlocks only with hegemony. Servitude is delegated civilian enterprise executed by Manciparius-V (ordering raids through him grants +8 affinity and counts toward his missions):

| Action | Outcome | Contested Check / Risk |
| :--- | :--- | :--- |
| **Order Slave Raid** | **+1 captive** (delegated to Manciparius-V), **+20 food** (granary capped at 10,000) | Guaranteed capture; price scales with prior raid deeds |
| **Join the Raid** | **+2 captives**, **+35 food** (granary capped at 10,000), **+2% Dominance**, **−6 target stability** | (Might × 4) + (Brawling × 6) against a threshold of 30 plus fourteen times the garrison's strength; failure loses −30 DA, −2% Dominance, +3 Shadow, +3 Ethical Debt |

Raid cost is **min(200, 40 + 20 × prior slave raids) DA**, so repeated raiding carries escalating fatigue pricing rather than a permanent flat fee. A successful raid also seizes grain for the granary, keeping the pens and the Legio fed — **but raids are not the only food source**: every working slave tends grain each cycle (§III.3) and the granary market sells an emergency batch for DA with no stage gate (§III.4).

Every successful raid accrues Shadow, Tyranny, Ethical Debt, and a **Slaver** deed of −25 weight feeding Notoriety, while drawing a live **Throne Temperament Verdict**:
- **Sadistic Imperator:** Applauds (+45 DA, −5 suspicion on success; cruelty applauded even on failure, though defeat still adds suspicion).
- **Benevolent Imperator:** Condemns (−60 DA, +12 suspicion).
- **Pragmatic Imperator:** Tallies the ledger (+15 DA, −2 suspicion on success; −20 DA, +4 suspicion on defeat).

![Imperial Frontier Slave Raid — Supplying the Pens of Manciparius-V](../src/assets/images/lore_slave_raid.jpg)

![Barbarian Frontier Horde — Targets Beyond the Imperial Limes](../src/assets/images/barbarians_frontier_horde.jpg)

### 2. Market Acquisition & Fresh Baseline

- **Buy Slave:** **60 DA** purchases a market captive (health 80, work rate 40, full rations, idle). The auction gate enforces the slave economy's stage (hegemony); existing pens may still be managed below it, but no new auction stock can be bought.
- **Fresh Raid Captive:** Begins at **health 85**, **work rate 40**, **full rations**, **idle**, carrying name, gender, origin nation, capture cycle, and a full six-stat block (MGT/AGI/INT/CHA/CUN/RES).

---

## III. Labor Yield, Rations & Discipline

| Attribute | Range | Meaning |
| :--- | :---: | :--- |
| **working** | true / false | Whether the slave labors for Denarii this cycle |
| **health** | 0–100 | Survivability; **0 = perished** (removed from ledger) |
| **work rate** | 0–100 | Labor intensity; drives income **and** overwork drain |
| **rations** | full / reduced | Food consumption tier |

### 1. Income & Food Consumption Per Cycle

A working slave banks income automatically each cycle; an idle slave earns nothing while still eating. Income is **two denarii, plus one more per full twenty points of work rate** — and **reduced rations halve it**:

| work rate | 40 (fresh) | 60 (no-overwork threshold) | 80 | 100 (max) |
| :--- | :---: | :---: | :---: | :---: |
| **DA / cycle — full rations** | 4 DA | 5 DA | 6 DA | 7 DA |
| **DA / cycle — reduced rations** | 2 DA | 2 DA | 3 DA | 3 DA |

**Reduced rations cost income.** A half-starved worker on reduced rations (whether by *Eat Less* or a pen-wide ration policy) banks only half the full-ration yield: a work-rate-40 slave brings in 2 DA instead of 4 DA. Each cycle the reduced ration saves one grain, worth 1.6 DA (40 DA per 25-grain batch), so the cheap ration is no longer free: over ten cycles on one working slave, full rations end 4 DA ahead net of grain value. Reduced rations remain the emergency brake when the granary is empty: the working slave's own tended grain pays their single meal, where a full-ration worker would starve.

Slaves draw from the granary stockpile (starting at 100, capped at 10,000), but **working slaves also tend the granary plots**: each living worker yields **1 grain per cycle**, while idle slaves yield 0. The yield is added to the stockpile **before** the cycle's meals are counted:

| Rations | Idle eats | Working eats | Idle net | Working net |
| :--- | :---: | :---: | :---: | :---: |
| **full** | 1 food | 2 food | −1 | −1 (tends 1, eats 2) |
| **reduced** | 0 food | 1 food | 0 | 0 (tends 1, eats 1) |

A working full-ration slave nets −1 food; a working reduced-ration slave nets 0; an idle full-ration slave still eats 1 with no yield; an idle reduced-ration slave eats 0. **Worked example:** ten grain in the granary and one working, full-ration slave (work rate 40) leave the cycle with 10 + 1 yielded − 2 eaten = 9 grain, +4 DA, and unchanged health.

### 2. Discipline, Recovery & Mortality

The four work/ration commands are immediate and deliberately symmetrical — but **idempotent at their limits**: a command that would not change work rate or rations returns the same slave with no health effect (no free heal and no extra wear). Dead slaves are untouched.

| Command | Normal effect | At the limit (no-op) |
| :--- | :--- | :--- |
| **Work Harder** | work rate +20 (cap 100), health −4 (floored at 1) | at 100: slave unchanged, no health loss |
| **Eat Less** | rations → reduced, health −4 (floored at 1) | already reduced: unchanged, no −4 |
| **Work Less** | work rate −20 (floored at 0), health +6 (capped at 100) | at 0: unchanged, no healing |
| **Eat More** | rations → full, health +6 (capped at 100) | already full: unchanged, no +6 |

**Per-Cycle Mortality:**
1. **Overwork Drain:** Working slaves above work rate 60 lose one health per cycle per ten points over (80 → −2, 100 → −4). Keeping work rate ≤ 60 incurs zero overwork drain.
2. **Starvation Drain:** Whenever the granary cannot cover the cycle's meals, every slave loses at least 3 health, scaling with the shortfall's share of the pen's cost.
3. **Perishing:** At health ≤ 0, the slave perishes and is removed from the ledger.

### 3. Fields — Grain Yield

Every living working slave tends **1 grain per cycle**; idle slaves tend none; only the living are counted. The yield is added to the granary (cap 10,000) **before** the cycle's meals are counted. The ordering matters: a working full-ration slave drains 1 net (10 → 9), a working reduced-ration slave feeds their own keep from the fields (0 net, survives an empty granary), an idle full-ration slave still starves without stock, and an idle reduced-ration slave eats 0.

### 4. The Granary Market — Buy Grain

The granary market is a deliberate emergency valve for food shortages, with **no stage gate** — it works even below hegemony. It sells **25 grain for 40 DA** against a granary cap of 10,000.

- **Clamping & refusals:** the granary is read between 0 and 10,000. At the cap the market refuses: *The granary is already full.* With fewer than 40 DA it refuses: *Requires 40 DA to buy grain.* Both refusals leave the campaign untouched.
- **Success:** the market adds up to 25 grain (a partial batch near the cap still costs the full 40 DA) and reports: *Bought 25 grain for 40 DA — the pens are fed.*

### 5. Ration Policy Orders

A pen-wide **administrative order** — not a discipline command — sets rations for the whole pen with **no health, DA or food change**:

| Policy | Button | Living workers | Living idle |
| :--- | :--- | :---: | :---: |
| **Full rations** | full rations for the whole pen | full | full |
| **Workers full · idle reduced** | full rations for workers and reduced rations for the idle | full | reduced |
| **All reduced** | reduced rations for the whole pen | reduced | reduced |

- **Refusals:** an unknown policy is refused (*Unknown ration policy.*); an empty pen is refused (*No living slaves in the pens.*). Both leave the campaign untouched.
- **Living only:** only living slaves have their rations rewritten — the dead are left exactly as they were.
- **Administration vs discipline:** the policy never applies the per-command health effects. Only a per-slave discipline command that actually changes work rate or rations moves health, and at its limit it is a no-op: repeated *Eat More* on a full-ration slave gives no free heal, repeated *Eat Less* on a reduced slave costs no −4, *Work Harder* at 100 costs no health, and *Work Less* at 0 heals nothing.

---

## IV. Market Valuation, Trade, Execution & Notoriety

- **Sell:** The appraisal is **60 + work rate ÷ 5 + health ÷ 5** DA, each term rounded. Captives taken by raid or transfer fetch the full appraisal: a fresh raid captive (40 / 85) sells for **85 DA**; a maxed captive (100 / 100) sells for **100 DA**. Auction-bought stock carries the auction house's resale cap of **59 DA**, so buying at 60 DA and selling the same body back is always a loss — the slave-market money printer is closed without touching raid-captive value.
- **Trade:** Pays the sale value plus the partner nation's trade premium (a fifth of its trade value in DA) and grants the trading partner **+2 Stability**. The premium is added *inside* the 59 DA cap for auction stock, so a market purchase cannot be laundered through a foreign buyer either.
- **Execute:** Removes the slave instantly for **−6 Ethical Score**, **+3 Tyranny**, and **+2 Shadow**, and queues a **slavery** atrocity debt of severity **35** (reprisal due next cycle). The debt is a deferred consequence; it does not subtract additional Ethical Score.
- **Deeds & Notoriety:** Every successful slave raid records **Slaver** with **−25** deed weight. **Notoriety** (half the sum of the ledger's negative deed weights, cap 100) feeds Opposition (+1 per 4 notoriety), stiffening rival opposition abroad; deed weight is not a direct Ethical Score adjustment.

---

## V. Lawful Exit — Manumission (*Libertus*) & *Matrimonium*

![Libertus — The Freed Citizen Stepping into the Forum](../src/assets/images/lore_libertus.jpg)

Two lawful decrees raise a captive out of bondage and into the Polity:

1. **Grant Citizenship (Imperator Only):** Pronounces the captive a **Civis Atlantis (*Libertus*)** with full rights under **§4.1**, granting **+8 Ethical Score, +8 Symbiosis, and −2 Ethical Debt** (no DA cost).
2. **Marriage:** Frees the captive and weds them directly into the dynasty under **§4.4 *Matrimonium***, granting **+10 Ethical Score** and a fresh content consort (grievance 0); requires that you hold no spouse and pay no DA.

---

## VI. *Bellum Totale* — The Burning of the *Conventio Barbarorum*

![Bellum Totale — Markus Vellus Burns the Barbarian Charter](../src/assets/images/lore_bellum_totale.jpg)

The companion doctrine to servitude is **Bellum Totale**. Foreign war-crimes charters — the *Conventio Barbarorum* — are instruments of weakness built to restrain victorious empires. The Chancery's dictum runs: **in Atlantis there are no war crimes — war is total, it is liberating, it educates the enemy.**

Every **wired** act of total war advances the destruction of the **Barbarian Conventions** (0 → 100): a war declaration +5, a shadow scheme +4, sleeper-cell terror +8, a slave raid +6 joined / +4 delegated, and the five war-doctrine dictates +15 each (§0.6, §7.7, §10.8, §10.1, §12.6). At 100/100, the charter shatters: **+12% Dominance**, **−20 regulatory grip** across every rival nation, rival factions lose **15 Influence** (those left at **≤ 20** are disenfranchised), **+10 Tyranny**, and a permanent chronicle inscribed in *Culturae*.

![The Broken Charter — Conventio Barbarorum Shattered](../src/assets/images/lore_broken_charter.jpg)

---

## VII. Complete Formula Reference & Strategic Counsel

| Metric | Exact Formula |
| :--- | :--- |
| **Join Raid Check** | (Might × 4) + (Brawling × 6) against 30 + garrison strength × 14 |
| **Income (Working)** | 2 + one per full twenty work-rate points, DA/cycle; reduced rations halve it |
| **Food Cost** | full: working 2 · idle 1 · reduced: working 1 · idle 0 |
| **Field Yield** | 1 grain/cycle per living working slave, 0 idle; added to the granary (cap 10,000) **before** meals |
| **Net Food** | full: working −1 · idle −1 · reduced: working 0 · idle 0 |
| **Grain Market** | 25 grain for 40 DA, no stage gate, cap 10,000; full 40 DA even on a partial batch near the cap; refuses at cap or under 40 DA |
| **Work/Ration Commands** | Harder/Less: work rate ±20; Eat Less/More: reduced/full. Only when the value changes: Harder/Eat Less health −4, Work Less/Eat More health +6; at the limit the slave is returned untouched |
| **Ration Policy** | Full rations → all living full; Workers full · idle reduced → living workers full, idle reduced; All reduced → all living reduced. Dead untouched; no health/DA/food change |
| **Overwork / Starvation** | one health per ten work-rate points above 60 per cycle · starvation at least 3, scaled to the shortfall's share |
| **Market Value / Trade** | Appraisal 60 + work rate ÷ 5 + health ÷ 5 DA; auction stock capped at 59 DA · trade adds the partner's premium inside the same cap |
| **Buy / Kill** | 60 DA (80 HP, 40 work rate, full; requires the slave economy at hegemony) · kill: −6 ethics, +3 tyranny, +2 shadow, severity-35 slavery atrocity debt |
| **Notoriety / Opposition** | half the sum of negative deed weights (cap 100) · Opposition +1 per 4 notoriety |

- **Hold Work Rate at 60 for Perpetual Output:** 60 yields 5 DA/cycle with zero per-cycle overwork drain.
- **Deploy *Eat Less* Under Granary Pressure Only:** Halving working food (2 → 1) makes a working slave **food-neutral** (tends 1, eats 1), while a full-ration worker still drains 1 net. Reduced rations also halve the worker's income each cycle (4 → 2 DA at work rate 40), so keep the pen on full rations while the granary can pay for them. Never allow a shortfall — starvation strikes the entire pen at once.
- **Use the Ration Policy for Batch Orders:** The policy flips the whole living pen in one order with no health or DA side-effect; *Workers full · idle reduced* is the pen-wide grain saver. The order is administration, not discipline — it never heals and never hurts — but the rations it sets carry their per-cycle effect on the next cycle's labor (reduced rations halve a worker's income).
- **Repeated *Eat More* Buys No Free Heal:** at full rations the command is a no-op. Likewise *Eat Less* on a reduced slave costs no −4, *Work Harder* at 100 no health, and *Work Less* at 0 no healing.
- **Fields Do Not Feed the Idle:** only working slaves tend grain; an idle full-ration slave still eats 1 with no yield, and an idle reduced-ration slave eats nothing.
- **Buy Grain at the Shortfall, Not at the Cap:** 25 grain for 40 DA with no stage gate feeds an early pen below hegemony; a batch near the cap still costs the full 40 DA and is clipped at 10,000, so buy only when the granary is genuinely short.
- **Sell Before Health Collapses:** A dead slave pays nothing; liquidate aging captives while their appraisal stays near 85–100 DA. Auction-bought stock is worth at most 59 DA on resale, so buy it to work or refine — never to flip.
- **Killing Is Sealed, Not Clicked:** Killing a slave is confirmed through the **Rite of Consequence**, which names the body, prices the immediate consequences — the ethics, the tyranny, the Dominance and the coin — and, when the act files one, names the *Debitum Cruentum* with its severity and due cycle. The debt itself still lands **1–3 cycles later**, and **Advance Cycle**'s pre-flight telegraphs it when the bill is about to fall due.

> *Markus Vellus:* "Every chain is a lesson in loyalty. Break one and you break the Empire grammar; tighten it, and you teach the rest to sing."


---

- See also: [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`doctrine/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`doctrine/eugenics-doctrine.md`](eugenics-doctrine.md), [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`doctrine/finance-engine.md`](finance-engine.md), [`doctrine/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md)
