# Eugenics, Phrenology & the Eugenicist — The Blood of Atlantis

> **Codex Classification:** Volumen I (*Leges Familiae* — §1.2 *Stirpis Abolendae*, §1.3 *Exsecationis*) · Office of *Magister Generis* (Rank 5)  
> **Principium:** *"Stirps corrupta tota cadenda."* — §1.2 · *"Sine prole, sine periculo."* — §1.3 *(Fictional satirical regime doctrine — rendered in-world, never endorsed.)*  
> **Archival Seal:** *Recorded under clinical quarantine by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Magister Generis — The Phrenology Table & Cranial Calipers](../src/assets/images/lore_eugenicist.jpg)

> *Markus Vellus:* "Where the *Manciparius* counts bodies and the *Zersetzer* dissolves reputations, the *Magister Generis* turns the imperial calipers upon blood itself. Know every threshold in this dossier — whether you wield the trait standard to breed Tier-3 arena stock, or abolish it outright via `abolishEugenics` (`+12` Ethical Score) to purchase the goodwill of the Basilica."

> **In-game imperial doctrine.** Everything below is the fictional self-justification of the Imperium Atlantis — a dystopian satire in the vein of Warhammer 40,000 and the Codex Barbarorum. The eugenics program is a real historical crime rendered here as the regime's own doctrine, **not** an endorsement. The mechanics are playable; the morality is the regime's.

---

## 1. What is the Atlantean Eugenics Program?

The Imperium holds that a civilization is only as strong as the **blood** it is built from. Where the Manciparius gathers the bodies and the Zersetzer decomposes the minds, the **Eugenicist** refines the *genome itself* — deciding which traits and bloodlines are worthy of Atlantis, and which must be pruned or enslaved.

Eugenics in the Imperium has three branches:

1. **Selection** — the trait standard set with Markus Vellus, which marks heirs `fit` or `unfit`.
2. **Phrenology** — the cranial reading of a subject's genetic "worth".
3. **Genetic experimentation** — the lab where the stock is improved, preferably using captives drawn from lesser nations.

> *"We are not cruel. We are gardeners. The Imperium is the garden; the unfit are the weeds; and no gardener is blamed for the pruning."* — **Magister Generis (Eugenicist)**

---

## 2. The Justification (in-world doctrine)

The regime's jurists ground eugenics in four doctrines:

### 2.1 The Lineage is the Law (Vol 1 *Leges Familiae*)
The dynasty is the Imperium incarnate. §1.8 (*Disciplina*) commands that every heir be formed to the imperial requirement; §1.3 (*Order of Sterilization*) establishes the state's right to seal a bloodline. If a child cannot carry the Lex, the state reasons, it should not carry the name.

### 2.2 The Garden and the Weed (§4.7 Singular Essence, §1.15 Successor Appointment)
The Imperium claims a **preventive** right over heredity: to ensure the next generation is *capable* of obedience before it is born. The unfit are framed not as people but as *resource waste* — to be terminated, or granted "eternal enslavement" as an act of benevolence and rendered into the organic power plants.

### 2.3 The Borrowed Blood (§7.4 *Ius Barbarorum* nullified)
Captives from lesser nations are considered **raw stock**: their barbaric law is void, but their *bodies* are useful. The doctrine holds that Atlantean refinement *elevates* foreign blood — the same paternal logic as servitude and the "elevatio" of the slave pens — while conveniently supplying the laboratory with subjects who possess no rights to object.

### 2.4 Phrenology as Truth (§16.1 *Speculum Mentis*)
The Bureau of Heredity reads the skull as the *Speculum* reads the soul: a measurable substrate of worth. The cranium is said to reveal **potential** — the degree to which a subject can be refined toward Atlantean perfection. What the scales call cruelty, the Bureau calls *diagnosis*.

> *"The skull does not lie. It simply tells us who was born to kneel, and who was born to be improved."* — **Bureau of Heredity**

---

## 3. Phrenology — Reading the Skull

Every slave may be assessed by the Eugenicist. The reading is **deterministic** (computed from the six raw stats) and yields a **grade**:

| Grade | Score (sum of stats) | In-world meaning |
| :--- | :--- | :--- |
| **Feeble** | < 30 | Waste stock — fit only for the organic plants |
| **Common** | 30–39 | Serviceable labour |
| **Promising** | 40–49 | Worth refining |
| **Superior** | 50–59 | Strong candidate for improvement |
| **Exemplar** | ≥ 60 | Prized breeding stock |

The bureau also flags **foreign stock**: a captive taken from another nation (as opposed to a market auction, asylum, or eternal enslavement) is the *preferred* material, because their blood is "unformed" and can be remade.

---

## 4. Genetic Experimentation

The Eugenicist may run a **genetic experiment** on any slave (requires the office of **Eugenicist** or the Imperator):

- **Cost:** 80 DA and 20 energy per experiment.
- **Effect:** raises a stat (rotating by cycle) and **workRate**; health may rise.
- **Foreign bonus:** a captive of foreign stock receives a **larger** refinement (+2 to the stat, +15 workRate vs. +1 / +10 for domestic stock).
- **Risk:** frail subjects (health < 45) face a much higher **mutation** chance — a botched procedure costs **−15 health** and can be fatal.
- **Brand:** every experiment records a **"Eugenicist"** deed (ethical −30) in the Deeds Ledger.

The end goal is an improved populace: higher workRate, better stats, and a "genetic purity" gauge the Bureau reports to the throne.

---

## 5. The Eugenicist — Imperial Office

| Field | Value |
| :--- | :--- |
| Office | **Eugenicist** (*Magister Generis*) |
| Rank | 5 |
| Requires | Legifer · Dominance 42 · 2 Laws · 2 Missions |
| Doctrine | Vol 1 *Leges Familiae* · §1.8 *Disciplina* |
| Council | Bureau of Heredity |
| Privileges | Assess phrenology · Experiment on genetics · Prefer foreign stock |

Holding the office is what unlocks the genetic laboratory — without it, the Eugenics trait standard can still be petitioned, but the *refinement* of the stock requires the Magister Generis.

---

## 6. The Full Pipeline

1. **Set the standard** — petition Markus Vellus for approved/rejected traits (Polity → Eugenics).
2. **Raid for stock** — the Manciparius brings captives from other nations (preferred foreign stock).
3. **Read the skull** — phrenology grades each captive.
4. **Refine or discard** — experiment on genetics to improve the stock; terminate or eternally enslave the unfit heirs.
5. **Brand the rejects** — unfit children are sent to the orphanages branded **UNTERKIND**, the mark burned into the forehead (`sentenceUnfitToOrphanage`), fodder for the **Ludi Unterkind** where the Atlantis Mädchen practise their first kills.
6. **Render the waste** — the unfit and the broken feed the organic power plants.

---

## 7. Doctrine References

| Concept | Law |
| :--- | :--- |
| Lineage laws & sterilization | Vol 1 §1.3, §1.8 |
| Nullification of foreign law | §7.4 *Ius Barbarorum* |
| Singular Essence | §4.7 |
| Mirrored Soul / Speculum | §16.1 |
| Ethical Debt | §8.6 |
| Mirrored Punishment | §9.10 |

---

## 8. Code Reference

| Concern | File |
| :--- | :--- |
| Eugenics standard & heirs | `src/game/eugenicsEngine.ts` (`chooseEugenicsTraits`, `terminateUnfitHeir`, `enslaveUnfitHeir`, `terminateUnfitLineage`, `sentenceUnfitToOrphanage`) |
| Phrenology & genetics | `src/game/eugenicsGeneticsEngine.ts` (`phrenologyGrade`, `isForeignSlave`, `experimentGenetics`, `computeGeneticPurity`) |
| Eugenicist office | `src/game/polityEngine.ts` (`DOCTRINAL_OFFICES`, `eugenicist`) + `src/game/types.ts` |
| UI | `src/components/PolityView.tsx` (Eugenics panel + slave phrenology/experiment) |
| Tests | `src/game/eugenicsEngine.test.ts`, `src/game/eugenicsGeneticsEngine.test.ts` |

---

## 9. Imperial Artwork Plates

Four hand-inked imperial lore plates accompany the eugenics systems (served from `src/assets/images/` and viewable in **Codex → Artwork**):

![Magister Generis](../src/assets/images/lore_eugenicist.jpg)
*The Magister Generis at the phrenology table — calipers and skull.*

![The Gene-Vats](../src/assets/images/lore_genetics_lab.jpg)
*Glass vats and genetic strands, the laboratory where the stock is refined.*

![The Bloodline Ledger](../src/assets/images/lore_breeding_ledger.jpg)
*A great ledger of bloodlines, the failures struck through in red.*

![Organic Power Plants](../src/assets/images/lore_organic_plants.jpg)
*Rows of "benevolent" organic power generators feeding energy back into the Imperium.*

- See also: [`docs/benevolence-engine.md`](benevolence-engine.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md)
