# *Zersetzung* & *Vox Atlantis* Propaganda — The Quiet Kill

> **Codex Classification:** Volumen II (§2.10 *Concilium Umbrae*) · Volumen VII (§7.1 *Lex Semanticae Hostilis*, §7.3 *Murus Verborum*)  
> **Principium:** *"Umbra custodit quod lux non videt."* — §2.10 · *"Exemplum sine cruore."* *(An example drawn without spilling blood — fictional regime satire, never endorsed.)*  
> **Archival Seal:** *Primary manual of the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![The Zersetzer — A Hooded Quaestor Animi Holding a Single Red Thread](../src/assets/images/lore_zersetzer.jpg)

> *Markus Vellus:* "Do not kill the enemy. Reduce him. A corpse becomes a martyr; a man whose allies doubt him, whose house whispers against him, and whose name carries `_Schuld` across every register is merely gone. Below sit all eleven techniques of *Zersetzung*, all eight broadcasts of *Vox Atlantis*, and the Panopticon control apparatus."

> **In-game imperial doctrine.** Everything below is the fictional self-justification of the Imperium Atlantis — a dystopian satire in the vein of Warhammer 40,000 and the Codex Barbarorum. "Zersetzung" is the historical name the Stasi gave to its psychological-warfare program of decomposing opponents; here it is rendered as the Imperium's *own* state doctrine, in the regime's voice, **not** an endorsement of the real thing. The mechanics are real; the morality is the regime's.

---

## 1. What is Zersetzung?

**Zersetzung** — "decomposition," "corrosion," "the slow dissolution of a person from within" — is the Imperium's name for the systematic destruction of an enemy's *will, reputation, and relationships*, without necessarily touching their body. Where the Executioner cuts the neck, the **Zersetzer** cuts the person's standing in the world until their digital and social existence—their *data sovereign self*—is dissolved, leaving nothing verifiable to stand on.

Historically, Zersetzung targeted dissidents not by arrest but by a thousand small wounds: forged love letters, poisoned reputations, whispered rumors, arranged isolation, sabotaged careers, turned friends. The victim never knew *why* their life was falling apart — only that it was.

The Imperium, with its Magister Simulationis (§13.2) and its mirror of the soul (§16.1), industrialized this art and wrote it into law.

> *"A man who is dead may still be a martyr. A man who is discredited, isolated, and mocked is merely… gone."* — **Manciparius-V, on the art of the quiet kill**

---

## 2. The Justification (in-world doctrine)

The regime's jurists ground Zersetzung in five interlocking doctrines:

### 2.1 The Solid Bridge of Minds (§17.1, §7.1)
The Imperium does not fear the *body* of an enemy; it fears an **unverifiable mind**. A dissident who can still gather a faction is a living *Pontis Terryensis* — a bridge that works but cannot be audited. Zersetzung is the regime's way of **verifying the mind by dismantling its audience**: a man with no allies, no reputation, and no self-trust cannot be a "Solid Bridge" of opposition. He becomes, in the chronicles, *sermo barbaricus* — barbaric speech with no listener.

### 2.2 The Enemy Within (§18.1 State Security Commission, §4.7 Singular Essence)
Every citizen, every consort, every slave, and every Councillor is a *potential* vector of **Seditio Essentiae** — the heresy that the Lex may be questioned. The Imperium therefore claims a *preventive* right: to decompose a person's capacity to dissent *before* they dissent. In doctrine this is called **"veritas anticipata"** — the truth, applied early.

### 2.3 The Citizenry as an Asset (§4.2 Munera Civium, §A.7)
The citizen is a bearer of duty, not a holder of rights. A citizen's loyalty is the Imperium's **capital**, and like all capital it must be *managed*. Zersetzung is framed as the **auditing of that capital**: where loyalty is found wanting, the Zersetzer "writes down" the asset before it becomes a liability. This is the regime's quiet answer to the charge of cruelty: *"We do not punish; we correct the ledger."*

### 2.4 Education by Decomposition (§7.3 Semantic Quarantine, §15.2 Word-Seeding)
The Imperium's propaganda claims Zersetzung is a form of **education** — the same paternal logic used to justify servitude (§1.8 Disciplina). A person whose false self-image has been dissolved can, the doctrine holds, be *re-formed* into a loyal citizen. The Zersetzer is thus styled *"Quaestor Animi"* — a tax-collector of the soul.

### 2.5 The Example, Without the Blood (§9.2, §14.3 Mimetic Incursion)
Public execution deters by fear, but it creates martyrs. Zersetzung deters by **ridicule and ruin**, which creates no martyr — only a cautionary tale. The regime calls this **"exemplum sine cruore"** — an example drawn without spilling blood. It is, in the official view, the *merciful* path.

> *"Do not kill the enemy. Reduce him. Then the enemy is not a corpse to avenge — he is a warning to obey."* — **Markus Vellus, Shadow Chancellor**

---

## 3. The Eleven Techniques of Zersetzung

Each is a **speech-act of ruin** with a Denarius cost. All are enacted through the Polity, against a chosen target. (`ZERSETZUNG_TECHNIQUES` in `src/game/propagandaEngine.ts` currently defines eleven.)

| Technique | Cost | Doctrine frame | In-world effect |
| :--- | :--- | :--- | :--- |
| **Character Assassination** | 90 DA | *Fama deleta, homo deletus* — a destroyed name, a destroyed man | Ruin a reputation so thoroughly that no one trusts a word they say |
| **Social Isolation** | 70 DA | *Solitudo imperii* — the Imperium's solitude | Sever their allies until they stand alone and uncertain |
| **Rumor Seeding** | 60 DA | *Sermo volat* — the word flies | Plant a plausible lie among their own circle |
| **Relationship Sabotage** | 80 DA | *Vincula rumpenda* — the bonds to be broken | Turn spouse, kin and patron against them |
| **Intimidation** | 50 DA | *Umbra super humerum* — the shadow on the shoulder | A quiet threat that leaves them looking over their shoulder |
| **Discrediting** | 75 DA | *Laus aliena* — borrowed praise | Make every achievement look borrowed, every word suspect |
| **The Dead Bird** | 55 DA | *Avis mortua* — the omen on the threshold | A dead bird left on the doorstep — the oldest sign of a watched house |
| **Pebble Counters** | 65 DA | *Numerus vigilat* — the counting of steps | Silent watchers who note their habits until they feel observed at all hours |
| **Time Is a Circle** | 85 DA | *Tempus in circulum* — the turning of the days | Rearrange their days and deny their memories until they doubt their own life |
| **Hiring Actors** | 95 DA | *Personae conductae* — hired faces | Paid strangers play friends and officials — a world of faces never quite who they claim |
| **Simple Sabotage** | 45 DA | *Sabotagium simplex* — the slow gear | Refer everything to committees, haggle over wording, and never quite finish |

---

## 4. Targets & Mechanical Effects

Zersetzung is **targeted at a single person**, and its effect depends on *who* they are to you:

| Target kind | Example | Effect |
| :--- | :--- | :--- |
| **Rival faction** (opponent) | a foreign leader | −influence (15 for Character Assassination, 9 otherwise); disenfranchises at ≤20 |
| **Heir** (family) | your own child | −20 affinity, `autonomyMood` → **Rebellious** |
| **Citizen** (agent) | a Councillor | −20 loyalty |
| **Slave** | a captive | +15 workRate, −8 health (intimidation drives work, wears the body) |

Every strike adds **+3 Shadow** and records a **"Zersetzer"** brand (ethical −16) on the Deeds Ledger.

---

## 5. Propaganda — the State's Loud Voice

Where Zersetzung works on *one person*, **propaganda** works on *many*. Eight techniques, each with a cost and a target (`PROPAGANDA_TECHNIQUES` in `src/game/propagandaEngine.ts`):

| Technique | Cost | Kind | Best target |
| :--- | :--- | :--- | :--- |
| **White Propaganda** | 60 DA | truthful, sourced | domestic / allied |
| **Gray Propaganda** | 90 DA | source-obscured | neutral nations |
| **Black Propaganda** | 130 DA | forged, false-flag | hostile nations |
| **Deepfake Persona** | 160 DA | Magister Simulationis double | rival leaders |
| **Rumor Campaign** | 80 DA | whispered lie | any |
| **Cultural Subversion** | 140 DA | rewrite their stories | foreign AIs |
| **Active Measures** | 150 DA | coordinated forgeries & influence ops | hostile powers |
| **Memetic Warfare** | 170 DA | self-propagating weaponized ideas | a population's mind |

Mechanics:
- **Foreign nation** → +doctrine spread (22 subversion / 16 black·deepfake / 12 otherwise) and −stability (−10 black·deepfake / −6 otherwise).
- **Rival faction** → −influence (12 black·deepfake / 8 otherwise).
- **Atlantis (domestic)** → +3% Dominance, +4 State Control.
- **Black propaganda & deepfakes** additionally cost **+5 Shadow, +3 Tyranny**, and every operation brands you a **"Propagandist"** (ethical −10).

---

## 6. State Control — the Lever

**State Control** (0–100) is the standing surveillance-and-suppression apparatus over the citizenry, family, opponents and slaves. It is tightened and relaxed from the War Table:

- **Tighten** (+8) → +State Control, +2 Tyranny, +2 Opposition. The world notices a totalitarian Atlantis and moves against it.
- **Relax** (−8) → the reverse.

High State Control is the *enabler* of domestic propaganda and Zersetzung — the quiet backdrop against which every technique is "justified."

---

## 7. Doctrine References

| Concept | Law |
| :--- | :--- |
| The Legal Persona (deepfakes) | §13.2 Magister Simulationis |
| The Art of Suggestion | §13.9 |
| Hostile Semantics (unverifiable speech) | §7.1 |
| Semantic Quarantine | §7.3 |
| Mimetic Incursion (contagious ideas) | §14.3 |
| Word-Seeding (foreign influence) | §15.2 |
| State Security Commission | §18.1 |
| Singular Essence (heresy of questioning) | §4.7 |
| Mirrored Punishment | §9.10 |

---

## 8. Strategy — the Quiet Knife

1. **Decompose before you execute.** Zersetzung on a rival leader (Character Assassination, −15 influence) costs no blood and leaves no martyr — soften a faction until it disenfranchises, then finish with law or siege.
2. **Use deepfakes against leaders, rumor against peoples.** A Deepfake Persona (160 DA) is wasted on a stable population; aim it at a rival's leader to cascade influence loss. A cheap Rumor Campaign (80 DA) is the right tool for stirring a neutral nation.
3. **Domestic propaganda first.** A few White Propaganda broadcasts (+3% Dominance, +4 Control each) build the State Control backdrop that makes everything else safer.
4. **Watch the brand.** Every Zersetzung strike is a −16 ethical "Zersetzer" deed; a pure-evil Zersetzer runs hot on Notoriety and Opposition. Spread your strikes, or accept that the world will try to shut Atlantis down.
5. **Slaves are the cheapest target.** Intimidation (50 DA) on a slave raises output now; you can always sell them before the −8 health compounds.

---

## 9. Code Reference

| Concern | File |
| :--- | :--- |
| Types | `src/game/types.ts` (`PropagandaCampaign`, `ZersetzungRecord`, `stateControl`) |
| Engine | `src/game/propagandaEngine.ts` (`PROPAGANDA_TECHNIQUES`, `ZERSETZUNG_TECHNIQUES`, `spreadPropaganda`, `applyZersetzung`, `adjustStateControl`) |
| Brands | `src/game/deedsEngine.ts` (`propaganda` → "Propagandist", `zersetzung` → "Zersetzer") |
| War Table UI | `src/components/WarTableView.tsx` (Propaganda & State Control panel) |
| Polity UI | `src/components/PolityView.tsx` (Zersetzung panel) |
| Tests | `src/game/propagandaEngine.test.ts` |

---

## 10. Imperial Artwork Plates

Four hand-inked imperial lore plates accompany Zersetzung, propaganda, and state control:

![The Zersetzer](../src/assets/images/lore_zersetzer.jpg)
*A hooded Quaestor Animi holding a single red thread.*

![Vox Atlantis](../src/assets/images/lore_propaganda.jpg)
*The Imperial vox-casters broadcast a golden face over a conquered skyline.*

![The Panopticon](../src/assets/images/lore_state_control.jpg)
*A panopticon of surveillance eyes over the Forum of Echoes.*

![Imperator Deus](../src/assets/images/lore_faith.jpg)
*The deification of the sovereign — the Faith of Atlantis.*

- See also: [`docs/infiltration-engine.md`](infiltration-engine.md), [`docs/political-manipulation-design.md`](political-manipulation-design.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md)
