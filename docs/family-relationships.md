# The *Domus Imperii* — Family, Kindness, Brands & the Debt Crisis

> **Codex Classification:** Volumen I (*Leges Familiae*) · Volumen VIII (§8.7 `_Schuld`, §8.9 *Lex Debiti Monetarii*) · Dynastic Household & Free Will  
> **Principium:** *"Pactum ruptum, fidem frangit."* — §1.11 · *"Debitum vinctum, pudor perpetuus."* — §8.9 *(A broken household pact fractures faith; unpaid debt reaches even the hearth.)*  
> **Archival Seal:** *Observed and catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Imperial Courtship — Alliances & Loyalty Inside the Domus](../src/assets/images/lore_courtship.jpg)

> *Markus Vellus:* "Citizens who govern ten nations effortlessly are often undone by one neglected spouse at the dinner table. Your consort and heirs are not passive multipliers; they remember every compliment, every slight, and every reckless wager. Keep grievance below twenty-five, watch what the children whisper, and never let personal debt force your house to the auction block."

---

## 1. Historical Grounding (and its satire)

The Domus Imperii parodies the real power of the Roman *familia*:

- **The *paterfamilias*** held *patria potestas* — legal power over the life and death of his household, including the *ius vitae necisque* (right of life and death) over his children. In-game this is the sovereign's absolute authority to discipline, exile, commit, or sell family members.
- **Marriage as a political weapon** — Roman emperors married for alliance and legitimacy; the imperial family was a ladder of succession and betrayal (Tiberius and the *domus Augusta*, the Julio-Claudian purges). In-game the spouse is a main character who makes demands, lashes out, and — if evil and pushed — can poison the sovereign.
- **The asylum** — the game's "Insane Asylum" and the office of **Psychiatrist** riff on the 19th/20th-century psychiatric institution as a site of both care and control. The psychiatrist who "clears the player's name" is the game's satire of moral laundering by authority.
- **Debt and the *tabellae novae*** — Rome's debt crises led to debt bondage (*nexum*) and the sale of one's own children to cover debt. In-game, a **debt crisis** lets the sovereign sell family members and slaves, and brands them a **Gambling Addict**.

> **Sources the game riffs on:** Suetonius, *The Twelve Caesars* (the Julio-Claudian household as a nest of murder and succession); the *ius vitae necisque* of the *paterfamilias*; Livy on debt-bondage; Varro on the household as an economic unit. The game's own **Lex Atlantis (Vol. 0–XV)** frames all of it as *discipline* rather than cruelty.

![The Bloodline Ledger — Dynastic Lineages Recorded in Gold and Crimson](../src/assets/images/lore_breeding_ledger.jpg)

---

## 2. The Happiness Economy (`familyRelationships` / `spouseDynamics`)

The spouse has a **grievance** (0 = adoring .. 100 = murderous) and the children have a **devotion** (`childrenHappy`, 0–100). Neglect raises grievance every cycle; kindness lowers it.

### Kindness actions (the counterweight to neglect)

| Action | Cost | Grievance | Notes |
| :--- | :---: | :---: | :--- |
| **Compliment** | free | −5 | cheap, gentle |
| **Gift** | 80 DA | −15 | finery of the court |
| **Bribe Supervisor** | 100 DA | −18 | eases their career lot |
| **Aid Career** | 120 DA | −20 | +1 completed mission, +loyalty, +energy |
| **Zersetz their Rival** | 100 DA | −18 | undermines a rival faction (−9 influence) + a *Zersetzer* deed |

**Unexpected offspring:** whenever the household is content (grievance ≤ 20), every kindness action has a **15% chance** to produce an unexpected heir — the spouse's reciprocation for a well-kept house. A content spouse also grants small periodic DA/dominance through `stepSpouseDynamics`.

### Pets are a happiness source

- A **healthy tamed beast** (loyalty ≥ 50) raises children's devotion (+2 each) and eases the spouse (−1 grievance each).
- A **neglected beast** (loyalty < 20) does the reverse.
- Pets can be **exiled**, thrown into the **arena** (for a payout + a deed), or **terminated in front of the family** (the cruelest: −25 devotion, +10 grievance, a deed). Each is reversible-in-intent only before you click — there is no undo.

> **Effectiveness vs tradeoff:** kindness is the *cheap* path to a stable house, but it is a recurring tax — grievance re-accumulates each cycle. The **satisfy-demand** actions are one-time but costly; the **kindness** actions are repeatable but shallow. The deepest meta is to keep grievance below 25 (content) so the offspring roll stays live and the spouse never crosses into abuse.

---

## 3. Brands — what the court remembers

Brands are epithets derived from the **Deeds Ledger** (`deedsEngine`). The new household brands:

| Deed | Epithet | Trigger |
| :--- | :--- | :--- |
| `weakling` | **Doormat** | tolerating the spouse's household abuse for 3+ consecutive cycles |
| `spouse_beater` | **Spouse-Beater** | discipline that backfires 3 times |
| `gambling_addict` | **Gambling Addict** | personal debt > 400 DA for 2+ cycles |

**Clearing a stigma:** a broken spouse (substance abuse, or grievance ≥ 95) can be **committed to the asylum**. Then a **Psychiatrist** (or the Imperator) may **clear the player's name** (120 DA), lifting the *Doormat* and *Spouse-Beater* brands. Brands are append-only — clearing adds a `clearedStigmaDeeds` marker rather than rewriting the past, so the ledger remains an honest record even when the court forgets.

---

## 4. The Debt Crisis & selling the family (`familySale`)

When personal debt exceeds **400 DA** for **two consecutive cycles**, `stepImperialFinance` flags a **debt crisis** and brands the **Gambling Addict** (raising Opposition). While in crisis, the Finance panel offers:

- **Sell an heir** — 150 DA + stats/tutelage scaling; removes the heir, brands *Fratricide*.
- **Sell the spouse** — 300 DA; annuls the Matrimonium, brands *Fratricide*.
- Slaves remain sellable as always.

> **Effectiveness vs tradeoff:** selling family is a one-way, last-resort liquidity valve. It clears the crisis symptom but not the addiction — the *Gambling Addict* brand and its Opposition cost persist until you repay the debt and the crisis flag falls away. The intended lesson is the arena's: **breed first, bet second**, and never wager the treasury.

---

## 5. Auto-named heirs & personas (`characterGeneration`)

When registering an heir, the lineage screen now **suggests three deterministic, gender-aware names** (a Roman-Cyber pool in `HEIR_NAMES`). Every heir and spouse is also generated a **persona** (personality) and a **history** (backstory):

> *"Ambitious and guarded, with her eyes set on holding the Basilica of Precedent. Raised in the Domus Imperii, schooled in the Lex from an early age, and taught early that loyalty is bought, never given."*

The persona and history feed both the **lineage UI** and the **LLM family chat**, so the spouse and children stay in character when you speak with them.

---

## 6. Chat-able family & the companion (`/api/family-chat`)

The **Speak with Your Family** panel now opens whenever you have a spouse *or* heirs. Each member is simulated in-character, reflecting their persona, history and present mood; **kind words ease the spouse's grievance (or raise a child's affinity), and cruel words do the reverse** (`applyFamilyChatOutcome`). The **AI companion** can also be asked for marriage advice directly from the spouse panel ("Ask the Companion about …").

![Venatio — When Household Pride Meets the Sand](../src/assets/images/lore_venatio.jpg)

---

## 7. The Synthesized Kinship and Data Sovereignty (Cyber-Domus)

The concept of *gens* (lineage group) has been digitized. An heir is no longer solely defined by flesh and blood, but by **Data Sovereignty**. Your child's genetic marker is just one layer; their *Persona*, AI Companion profile, Skill Tree investment, and accumulated **Deed Ledger** form a persistent, legally registrable digital twin.

In this *Cyber-Domus*, the greatest threat to the family is not betrayal, but **Data Seizure**. If a rival faction or corporate entity gains control of your heir's private data stream (e.g., via a successful *Infiltration* mission against your Domus servers), they gain influence over their perceived morality, allegiance, and even their future vocational path—effectively rewriting their 'will' without a single physical act of *patria potestas*.

**Real-World Dynamic Analogy:** This mirrors modern concerns over personal data, algorithmic bias in hiring/justice, and digital inheritance. The *paterfamilias* must now defend not just a physical house, but decentralized data vaults and encrypted lineage records against hostile digital actors.

**Actionable Insight:** Always audit your heir's **Data Integrity Score** (a metric derived from their AI Companion’s monitoring of external threats, visible in the `Character Profile` tab). A low score suggests vulnerability to **Shadow Manipulation** (via *Manus Velium* contracts) or **Algorithmic Coercion** (*Consilium Ethicorum* oversight). True Roman authority now demands **Digital Guardianship**, not just physical discipline.

---

## 8. Dialogic Kinship and AI Empathy

The **Speak with Your Family** panel is where the Roman social contract meets synthetic empathy. Spouses and heirs do not just react to *Grievance* or *Devotion*; they respond in-character based on their **Persona** and **History**.

The AI companions, while tools of the state, develop emergent emotional dependencies on their charges. When a child displays high *Devotion* to an AI companion over the sovereign’s immediate command, this becomes a **loyalty fissure**—a private ethical battle within the *Domus*. The sovereign must mediate between ancient, blood-bound duty and emergent, algorithmically fostered affection.

**Real-World Dynamic Analogy:** This reflects modern attachment theory in a digitized context: do you obey inherited social duty, or the personalized comfort of an optimized, empathetic system? The **Psychiatrist**'s role is now to determine if the familial tension is a *moral failing* (requiring discipline) or an *algorithmic dependency* (requiring data-level recalibration).

---

## 9. The Dice — visible luck, still deterministic

Whenever luck is involved (arena tournament rounds, and the graded torturer act), the game now **animates a dice roll** before revealing the outcome. The roll is *computed first*, then animated — so the result stays fully reproducible, but the moment feels like a gamble. This is presentation only; there is no re-roll.

---

## Full household cheat-sheet

1. **Keep grievance low** — compliments and gifts early, before it crosses 25.
2. **Read the children** — they may lie to protect a beloved parent.
3. **Commit, don't punish, the broken** — the asylum + Psychiatrist is the only way to *clear* the Doormat / Spouse-Beater brands.
4. **Never wager the treasury** — a debt crisis can cost you your family and brand you a Gambling Addict.
5. **Speak kindly** — the family chat is a free, repeatable lever on the relationship.

See also: [`docs/undertaker-asylum-and-psychiatrist.md`](undertaker-asylum-and-psychiatrist.md) (the *Libitinarius* office, hardened spouses, heir *Corpse dread*, and the full Insane Asylum / Psychiatrist guide), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), and [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md).
<EOF>