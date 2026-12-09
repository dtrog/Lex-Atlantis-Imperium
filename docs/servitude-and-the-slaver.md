# Servitude, the *Manciparius* & *Bellum Totale*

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

The companion doctrine to servitude is **Bellum Totale**. The regime's chronicles hold that the foreign war-crimes charter — the **Conventio Barbarorum**, formerly seated at Geneva — is itself the greatest barbarism: a parchment that pretends a battle can be fought lawfully while the enemy still languishes in its own errors.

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

- See also: [`docs/slaver-economy-guide.md`](slaver-economy-guide.md), [`docs/benevolence-engine.md`](benevolence-engine.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)
