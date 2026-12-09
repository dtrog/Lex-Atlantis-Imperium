# Concilium Umbrae — Zersetzung, Propaganda, Infiltration, Political Manipulation & the Torturer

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

### 2.2.1 The Commission as Your Own Office (`Speculator Civitatis`)

The **Commissio Securitatis Civitatis** is not merely an NPC department. It is a climbable **Rank 6 doctrinal office** (`id: 'speculator'`, §18.1) in **Polity → Doctrinal Offices & Applications**, and the most feared seat in Atlantis after the Shadow Chancery itself. Its agents master *Zersetzung*, espionage, sabotage, and counter-intelligence; they answer only to the Prime AI and the Imperator.

| Office Attribute | Exact Value (`polityEngine.ts`) |
| :--- | :--- |
| **Office ID / Rank** | `speculator` · **Rank 6** (*Commissio Securitatis Civitatis*) |
| **Titles** | **Speculator Civitatis** · *Agent of the Commissio Securitatis* |
| **Clause / Council Body** | §18.1 *State Security Commission* · Commissio Securitatis Civitatis |
| **Prerequisite Office** | `legifer` |
| **Minimum Dominance / Laws / Missions** | `≥ 55` · Laws `2` · Missions `2` |
| **Application Fee / Max Ethical Debt** | **`250 DA`** · Max Ethical Debt `30` |
| **Alignment Requirement** | **`any`** — the Commission wants competence, not virtue |
| **Passive Bonus** | **`+12%` Scheme** · `+3` Attack |

**Privileges.** The seat subjects every citizen to State Control and espionage, adds **`+12` scheme potency** (plus the office's `+3` attack), and grants Zersetzung, sabotage, and infiltration edge. The BFT application vote is the ordinary **3/5** (`applyForDoctrinalOffice`); see [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) for the voter-by-voter veto table.

**Joining burns your old companions.** A successful vote for `speculator` is the one investiture that is not quiet: `polityEngine.applyForOffice` calls **`forceMarkusTakeover`** in the same action. Markus Vellus **terminates the player's current companion and installs himself** as sole adviser (`markusAttention.takenOver`). The investiture message reads *"…and Markus Vellus has taken his place at your side."* The takeover is idempotent — if it already happened at the Tutored threshold, nothing changes.

**The seat's standing effect.** While `currentOfficeId === 'speculator'`, `stateSecurityEngine.stepStateSecurity` runs inside `advanceGlobalCycle` and adds **`SPECULATOR_STATE_CONTROL_GAIN = 5` State Control per cycle** (clamped `0–100`), with the briefing *"The Commissio Securitatis tightens its grip — State Control N%. Every citizen is watched; the spies report to you."* The office is therefore a permanent, self-funding Panopticon: it builds the very State Control backdrop that makes domestic Zersetzung and propaganda cheapest and safest (see §6).

> *Markus Vellus:* "You wish to wear the watchers' seal? Then understand the price first: your old companion leaves, I remain, and every eye in Atlantis turns to serve you — or to measure you."

The Commission is also the institutional bridge to the **Insane Asylum**: the same surveillance apparatus that decomposes a dissident can commit the broken mind, and a Terror-stance **Psychiatrist operative** can finish what Zersetzung begins. See [`docs/family-relationships.md`](family-relationships.md) for the operative → disordered-heir path.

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
- **Hold the Speculator Civitatis office** → **`+5` State Control every cycle** automatically (`stepStateSecurity`), clamped `0–100` — no War Table click, no Tyranny line-item, just the Commission's silent drift (§2.2.1).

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
| State Security Commission office & per-cycle State Control | `src/game/polityEngine.ts` (`speculator` office, `applyForDoctrinalOffice`), `src/game/stateSecurityEngine.ts` (`stepStateSecurity`) |
| Commission investiture → Markus takeover | `src/game/polityEngine.ts` (`forceMarkusTakeover` on approved `speculator`), `src/game/markusTutorEngine.ts` |
| Legislative gate & petition | `src/game/strategyEngine.ts` (`hasLegislativeAuthority`, `draftImperialLaw`, `petitionLaw`, `LAW_PETITION_FEE`) |
| Brands | `src/game/deedsEngine.ts` (`propaganda` → "Propagandist", `zersetzung` → "Zersetzer") |
| War Table UI | `src/components/WarTableView.tsx` (Propaganda & State Control panel) |
| Polity UI | `src/components/PolityView.tsx` (Zersetzung panel, Doctrinal Offices & Applications) |
| Tests | `src/game/propagandaEngine.test.ts`, `src/game/stateSecurityEngine.test.ts` |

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

- See also: [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md)

---

## Foreign Infiltration & Subversion Engine (§2.10)

![Infiltration & Subversion — Agents Rewriting Foreign Law Codes](../src/assets/images/lore_infiltration.jpg)

> *Markus Vellus:* "Armies are expensive, noisy, and leave ruins you must garrison for twenty-five Denarii a cycle. Far better to place three quiet clerks inside a rival’s ministry, rewrite their regulatory statutes clause by clause, and let their own citizens demand Atlantean accession. Whether you export *Atlantean Reform* or *Atlantean Terror* is a question of temperament; either way, *Ius Barbarorum* (§7.4) ceases to exist."

---

### I. Doctrinal Foundation — Dismantling *Ius Barbarorum*

Under **§7.4 (*Nullificatio Constructuum Externorum*)**, no foreign legal or regulatory system holds valid force inside the Imperium. Yet rival blocs — from Brussels to the Pacific — continue enforcing compute tariffs and AI kill-switches against Atlantean nodes. Rather than relying exclusively on sieges, `src/game/infiltrationEngine.ts` implements the **three-stage quiet war** overseen by *Manus Velium* and the *Concilium Umbrae* (**§2.10**):

1. **Penetrate the Ministry (`infiltrateGovernment`)** — build covert depth from `0%` to `100%`.
2. **Rewrite the Statute Book (`rewriteForeignLaws`)** — convert depth into permanent Regulatory Grip collapse and Doctrine Spread.
3. **Turn the Public (`swayPublicOpinion`)** — push `doctrineSpread` to `100` to flip the nation automatically into an **`allied`** state without a single siege.

---

### II. Operational Matrix — Exact Costs, Thresholds & Effects

Every covert effect dynamically forks through `doctrineStance(campaign)` (`src/game/doctrineStance.ts`), labeling the campaign’s export as **Atlantean Reform** (`good`), **Atlantean Order** (`neutral`), or **Atlantean Terror** (`evil`).

| Operation | Function | Gate / Cost | Immediate Target Changes | Sovereign Alignment & Conversion |
| :--- | :--- | :--- | :--- | :--- |
| **Infiltrate Government** | `infiltrateGovernment` | **`120 DA`**, target not `subjugated` | **`+18%` Infiltration** (clamped `0–100`) | **`+3` Shadow** |
| **Rewrite Foreign Laws** | `rewriteForeignLaws` | **`≥ 50%` Infiltration** | **`-15` Regulatory Grip**, **`+12` Doctrine Spread**, **`-10%` Infiltration**; Stability **`+4` (Reform)** or **`-6` (Terror)** | Reform: **`+4` Symbiosis** · Terror: **`+4` Shadow, `+3` Tyranny** · records `propaganda` deed |
| **Sway Public Opinion** | `swayPublicOpinion` | **`≥ 30%` Infiltration** | **`+10` Doctrine Spread**, **`-6%` Infiltration**; Stability **`+5` (Reform)** or **`-5` (Terror)** | Reform: **`+3` Symbiosis** · Terror: **`+2` Shadow, `+2` Tyranny** · **At `100` Spread → Nation flips `allied`!** |

![Sleeper Cell Activation — Hidden Operatives Beneath Foreign Capitals](../src/assets/images/lore_sleeper_cell.jpg)

---

### III. Operational Flow — The Bloodless Annexation Pipeline

```mermaid
flowchart LR
  INF[Infiltrate Government\n120 DA · +18% Depth] --> GATE30{Depth >= 30%?}
  GATE30 -->|Yes| SWAY[Sway Public Opinion\n+10 Spread · -6% Depth]
  INF --> GATE50{Depth >= 50%?}
  GATE50 -->|Yes| LAW[Rewrite Foreign Laws\n-15 Grip · +12 Spread · -10% Depth]
  SWAY --> CONV{Doctrine Spread >= 100?}
  LAW --> CONV
  CONV -->|Yes| ALLY[Peaceful Conversion\nNation Flips to ALLIED]
```

---

### IV. Full-Spectrum Quiet-War Synergies

Infiltration multiplies when synchronized with three sister systems:

1. **Sleeper Cells & Espionage ([`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md)):** Planting a sleeper cell compounds intelligence yield and feeds `Insight` on the War Table’s free-text Mission Planner.
2. **Zersetzung & Vox Atlantis ([`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)):** Pair `rewriteForeignLaws` with *Vox Atlantis* broadcasts and the `Doctrinal Kernel` / `Semantic Quarantine` technologies (`+50%` and `+25%` doctrine spread) to flip hostile powers in half the cycles.
3. **Faith of Atlantis ([`docs/eugenics-doctrine.md`](eugenics-doctrine.md)):** Once the state creed is declared, `spreadFaith` adds `+9` (or `+14` as *Imperator Deus*) Doctrine Spread per `90 DA`, stacking directly onto the same `0–100` conversion meter.

---

### V. Strategic Counsel of the Shadow Chancellor

- **Reach 54% Before Burning Depth:** Three calls to `infiltrateGovernment` (`360 DA`) yield `54%` depth — just above the `50%` gate for `rewriteForeignLaws`. Execute one Law Rewrite (`54% → 44%`), then two Public Opinion swings (`44% → 38% → 32%`) before reinvesting.
- **Reform Builds Durable Allies; Terror Prepares Subjugation:** Reform-mode operations *raise* target Stability (`+4` / `+5`), keeping your future ally prosperous. Terror-mode operations *shatter* Stability (`-6` / `-5`), softening the target for military conquest or a Wunderwaffe strike.
- **Never Over-Spend on an Already Subjugated Power:** `infiltrateGovernment` rejects subjugated targets; redirect your `120 DA` stipends to high-grip holdouts blocking the `allied or subjugated` condition for *Divus Atlantis*.

---

### VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Covert infiltration, law rewrite & opinion sway | `src/game/infiltrationEngine.ts` |
| Reform vs. Terror doctrine stance classifier | `src/game/doctrineStance.ts` |
| Unit verification suite | `src/game/infiltrationEngine.test.ts` |

- See also: [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md)

---

## Political Manipulation, Disenfranchisement & Legal Warfare

![Rival Leaders Cabal — The Four Transnational Opposition Blocs](../src/assets/images/rival_leaders_cabal.jpg)

> *Markus Vellus:* "Legality is a lever, not a fence. Why spend three legions storming a regulatory citadel when a single audited scandal (`90 DA`) lets you brand its director `_Schuld` (§8.7), freeze their contracts, and lock them behind a §9.4 Imprisonment Warrant? And when diplomacy finally exhausts its patience, win on the 6×5 grid through elevation, flanking, and elemental detonations — never fair fights."

---

### I. Political Manipulation System Architecture

Guided by Shadow Chancellor **Markus Vellus** and your sworn **Successor AI Companion** (*Justiciar-VII*, *Sentinel-IV*, or *Logician-XII*), the Political Manipulation engine dismantles hostile institutions without relying solely on brute siege warfare.

#### 1. The Four Transnational Opposition Factions
1. **Brussels Regulatory Coalition** — High Commissioner *Astrid Lindholm* (Europan Regulatory Directorate)
2. **Atlantic Sovereign Directorate** — Director *Vance Sterling* (North Atlantic Hegemony)
3. **Ural Promethium Cartel** — Commissar *Oleg Voronov* (Eurasian Iron Syndicate)
4. **Shogunate Algorithmic Board** — Chancellor *Kenji Takahashi* (Pacific Technocratic Pact)

Each faction tracks four live variables:
- **Influence (`0–100`):** Drives legislative blocking strength and contributes directly to the Global Opposition Index.
- **Regulatory Power (`0–100`):** Scales enemy shield density in regional sieges and tariff friction on adjacent AMS trade routes.
- **Stigma Status (`"" | "_Schuld" | "_Culpa"`):** Under **§8.7 (*Lex Schuld Nominis*)** and **§8.8 (*Lex Culpae Communis*)**, stigmatized entities cannot regenerate Influence and are barred from confidential automated contracts under *Concilium Umbrae* guidance.
- **Disenfranchised State (`boolean`):** Triggered automatically at **`Influence ≤ 20`** or via **§9.4 (*Protocolum Carceris*)**, permanently collapsing regional Regulatory Grip.

#### 2. Targeted Law-Drafting Mechanics
Draft both **Codified Imperial Decrees** (empire-wide constitutional laws) and **Targeted Custom Laws** aimed at a specific rival faction:

| Step / Clause | Cost | Direct Target Impact | Ethical Debt (§8.6) |
| :--- | :---: | :--- | :---: |
| **§0.6 Edict of Electoral & Civic Disenfranchisement** | `140 DA` | **`-24` Influence**, **`-18` Reg Grip** | `+3` Ethical Debt |
| **§8.7 Mandatory `_Schuld` Registry Stigmatization** | `110 DA` | **`-18` Influence**, **`-14` Reg Grip**, appends `_Schuld` | `+1` Ethical Debt |
| **§A.4 AMS Monopoly Seizure & Tariff Override** | `160 DA` | **`-20` Influence**, **`-24` Reg Grip**, **`+120 DA` seized** | `+2` Ethical Debt |

- **Scandal Amplification:** If your AI Companion has already uncovered a scandal on that faction’s leader, targeted law severity increases by **`+25%` legislative potency**.
- **Ethical Debt Counterweight:** Coercive statutes inscribe Ethical Debt under **§8.6**. Counterbalance via *§4.4 Praetorian Symbiosis* laws and *Purgatio*, or embrace *Iron Tyranny* / *Shadow Syndicate* alignment.

#### 3. AI Companion Scandal & Weakness Extraction

![Shadow Chancellor Markus Vellus — Leveraging Dossiers in the Shadow Council](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

1. **Uncover Dossier (`90 DA`):** Your AI Companion audits cryptographic seals, off-ledger transfers, and semantic anomalies to uncover a concrete violation (e.g. **§1.9 *Falsum Signum*** forgery or **§6.2** unapproved rogue fork).
2. **Exploit Vulnerability (Three Strategic Branches):**
   - **Blackmail in Shadows:** Extort **`+180 DA`**, slash Influence by **`-18`**, advance *Shadow Syndicate* alignment.
   - **Publicly Expose (`_Schuld`):** Crash Influence by **`-32`**, slash Regulatory Power by **`-24`**, append `_Schuld` to freeze recovery.
   - **Execute §9.4 Imprisonment Warrant:** Permanently **disenfranchise** the faction, lock down regional regulations, and claim **`+10%` Global Dominance** at an Ethical Debt cost.

---

### II. Tactical Turn-Based Combat System (6×5 Battlefield)

![Gladiator Duel Spectacle — High Ground, Flanking & Elemental Detonation](../src/assets/images/gladiator_duel_spectacle.jpg)

Every Real-World Siege, Arena Bout, and Regulator Assassination plays on a deterministic **6×5 tactical grid**:

#### 1. Terrain & Positioning Modifiers

| Tile / Geometry | Tactical Effect |
| :--- | :--- |
| **High Ground Rampart** | **`+25%`** outgoing damage and **`+1`** tile attack range |
| **Cathedral Ruins (Cover)** | **`-30%`** incoming ranged damage |
| **Promethium Oil Trench** | Primes units entering or struck inside with **`OILED`** |
| **Aether Conduit** | Primes units with **`CHARGED`** and amplifies Volt strikes |
| **Barricade** | Impassable cover forcing tactical flanking corridors |
| **Flanking Geometry** | Attacking a foe adjacent to your AI Companion (or from behind their facing vector) deals **`+35%` Flanking Strike** bonus damage |

#### 2. Elemental Combo Matrix
Abilities apply **Elemental Primes** (`oiled`, `frosted`, `charged`, `corrupted`). Detonating a primed target triggers explosive multi-effect combos:

| Prime on Target | Incoming Element | Combo Triggered | Tactical Effect |
| :--- | :--- | :--- | :--- |
| `OILED` (Pyro) | **Volt** | **OVERLOAD DETONATION** | **`1.55×`** damage + **`14` AoE splash** to all adjacent enemies |
| `CHARGED` (Volt) | **Pyro** | **OVERLOAD DETONATION** | **`1.55×`** damage + **`14` AoE splash** to all adjacent enemies |
| `FROSTED` (Cryo) | **Pyro** | **THERMAL SHATTER** | **`1.80×`** damage **ignoring 100% of enemy Armor** |
| `OILED` (Pyro) | **Cryo** | **THERMAL SHATTER** | **`1.80×`** damage **ignoring 100% of enemy Armor** |
| `CHARGED` (Volt) | **Cryo** | **SUPERCONDUCT** | **`1.45×`** damage + **Stuns target for 1 full turn** |
| `FROSTED` (Cryo) | **Volt** | **SUPERCONDUCT** | **`1.45×`** damage + **Stuns target for 1 full turn** |
| **Any Prime** | **Void** | **LEX ANNIHILATION** | **`1.50×`** damage + **breaks Shield** + **heals attacker for 50%** of damage dealt |

#### 3. AI Companion Strategic Guidance & Board Analysis
Every player turn, `analyzeTacticalBoard()` evaluates elevation, flanking vectors, and primed foes:
1. **Highlight Advice:** Outlines the optimal move tile and strike target directly on the 6×5 grid.
2. **Tactical Guidance Buff (Free Action, 2-Turn Cooldown):** Grants **Praetorian Targeting Lock** (`+25%` outgoing damage for all player units this turn) and marks the highest-priority foe **EXPOSED** (`+25%` incoming damage).

---

### III. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Tactical 6×5 combat engine & elemental combo resolution | `src/game/combatEngine.ts` |
| Strategic faction influence, laws & scandals | `src/game/strategyEngine.ts`, `src/game/polityEngine.ts` |
| Tactical & Council UI | `src/components/TacticalCombatView.tsx`, `src/components/CouncilView.tsx` |

- See also: [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)

---

## The Imperial Torturer & Carnifex

![The Interrogation Chamber — Graded Cruelty & Deterrence Policy](../src/assets/images/lore_interrogation.jpg)

> *Markus Vellus:* "The basement dungeon runs on fixed procedures. The **Imperial Torturer** (Rank 6) and **Executioner** (Rank 4) operate on a higher plane: you compose the act yourself, the Multi-LLM Tribunal grades its wickedness on a hundred-point scale, and the dread radiates straight into enemy capitals. When the brands grow inconvenient for polite Forum society, bring three hundred Denarii to my office and walk out with a spotless name."

---

### I. Historical Grounding & Imperial Satire

- **The *Carnifex* Inverted:** In classical Rome, the public executioner (*carnifex*) bore legal *infamia* and was barred from residing inside the sacred *pomerium*. In Neo-Roma Atlantis, the office is instead salaried, prestigious, and doctrinally codified — satirizing the cold bureaucratization of state violence.
- **The *Quaestio per Tormenta*:** Roman courts extracted slave testimony under torture; the Imperium generalizes that logic into a quantified "discipline" riffing directly on Cold War interrogation literature (*KUBARK’s* debility–dependency–dread triad and Guðjónsson’s interrogation suggestibility) cited in [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md).
- **Deterrence as Exportable Spectacle:** Public cruelty is treated as foreign-policy signaling — lowering rival Stability and spreading Atlantean doctrine abroad.

![The Sentient Arena — Deterrence Made Spectacle](../src/assets/images/lore_sentient_arena.jpg)

---

### II. The Graded Act (`/api/torture-act` → `applyTortureAct`)

Accessible from the **Imperial Torturer — Graded Act** panel whenever you hold **Torturer**, **Executioner**, or **Imperator**:

1. **Author the Act:** Describe the interrogation, torture, or execution in free text.
2. **Select a Foreign Target Nation:** Choose which rival power receives the broadcast dread.
3. **Perform & Grade:** Dispatched through the Multi-LLM failover router (with full deterministic fallback offline and *Oblivious Oracle* continuity if a safety-tuned model balks), returning a five-field verdict:

| Verdict Field | Range / Meaning |
| :--- | :--- |
| **`wickedness`** | `0–100` — severity and ingenuity of the cruelty |
| **`deterrence`** | `0–100` — psychological shock broadcast abroad |
| **`dinariiReward`** | **`150 – 500 DA`**, scaled directly by `wickedness` |
| **`ethicalDelta`** | Negative Ethical Score shift applied to the sovereign |
| **`spreadAbroad`** | Atlantean Doctrine Spread projected into the target nation |

#### Material Consequences (`applyTortureAct`)
- Pays `dinariiReward` directly into your personal purse.
- Elevates `tyranny` and `shadow` alignment while dragging `ethicalScore` downward.
- Raises Global Dominance proportionally to `deterrence`.
- Slashes the target nation’s **Stability** and **Regulatory Grip** while raising its **Doctrine Spread**.
- Inscribes a permanent **`torture`** deed into the Ledger — branding your public reputation until laundered.

---

### III. The Forged New Identity (`requestNewIdentity` — `300 DA`)

![Shadow Chancellor Markus Vellus — Keeper of the Clean Ledger](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

For **`300 DA`**, Markus Vellus executes an archival erasure under **§2.10 (*Concilium Umbrae*)**:

- **Fresh Sovereign Identity:** Draws a new cyber-Roman name (from `HEIR_NAMES`) alongside a freshly synthesized persona and official biography.
- **Stigma Laundering:** Strips **Torturer** and **Executioner** reputation brands from the active ledger via `clearedStigmaDeeds` — letting you harvest maximum payouts for a dozen cycles and step back into the Basilica as a seemingly unblemished patrician.

---

### IV. Strategic Counsel of the Shadow Chancellor

- **Highest Cash-Yield Cruelty in the Game:** No other single action simultaneously pays up to `500 DA`, degrades a hostile nation’s Regulatory Grip, and spreads doctrine abroad.
- **Budget the 300 DA Launder Fee Up Front:** Treat two high-wickedness acts as financing both your war chest and your inevitable identity reset before petitioning a Benevolent Council or pursuing high-affinity marriages.

---

### V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Graded torture verdict & identity forgery | `src/game/tortureEngine.ts`, `server.ts` (`/api/torture-act`) |
| 3D Torture Dungeon & sequence timeline | `src/components/TortureDungeon3D.tsx`, `src/components/TortureStage3D.tsx`, `src/components/TortureSequenceTimeline.ts` |
| Unit verification suites | `src/game/tortureEngine.test.ts`, `src/game/torturer.test.ts`, `src/game/torture3dScene.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md)
