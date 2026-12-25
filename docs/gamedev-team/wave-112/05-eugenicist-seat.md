# Wave 112 — Seat 04, the Eugenicist (eugenicist-doctrine)

**Seat:** eugenicist-doctrine · **Round:** 1 (candidate codification for review)
**Written:** 2026-12-25 · **File owned:** this file only
**Proposed new volume:** `## Volumen XX – Lex Generis` (*Volume XX – Law of the Bloodline*), sections **§§20.1–20.10**, placed after `Volumen 10 – Lex Ultima` and before `Volumen 9999`. The Legifer owns the number: if XX collides with the extended lore (Vols. XI–XIX in `expandedDoctrineLore.ts` / `doctrine/lore-doctrine-and-culture.md`), only the volume heading, the §20.x codes and the cross-references in the notes change — the law text stands.

**What this seat owns:** the Eugenics programme only — office, trait standard, phrenology, foreign stock, gene-vat, splice strains, disposition of the unfit, the eugenic boundary of the schools, independent operation, and the Faith in so far as the eugenics doctrine ties to it. The psychiatrist owns mind/darkness/bloodlust, the Zersetzung officer owns Zersetzung, the propagandist owns propaganda, the Legifer owns the school statute and numbering.

**Terminology (Imperator's correction, applied 2026-12-25):** the proper names are **Mädchen** and **Jungen** (singular **Junge**), always with diacritics; the colloquial English words for the two sexes of children are not used anywhere in this file. Re-checked after the correction: zero occurrences; the only plain-ASCII forms are code identifiers such as `MADCHEN_POTENTIAL`, `JUNGEN_POTENTIAL` and `madchenFirstBloodOpponent`.

---

<!-- BEGIN CANDIDATE TEXT — paste verbatim, preserving the two trailing spaces after each Principium -->

## Volumen XX – Lex Generis
*Volume XX – Law of the Bloodline*

### §20.1 – De Officio Magister Generis
**Office of the Magister Generis**

*Principium:* "Qui sanguinem regit, imperium regit."  
**Law:** The **Eugenicist** (*Magister Generis*) is an office of **Rank 5** in the Polity of the Imperium, exercised under the **Bureau of Heredity** and the authority of Vol. I (*Leges Familiae*). A candidate must already hold the office of **legifer**, have attained **Dominance `≥ 42`**, and have enacted **`2` Laws** and **`2` Operations**; the application fee is **`165 DA`**, and the office admits no applicant whose ethical debt exceeds **`24`**. Its three privileges are: to assess the phrenological and genetic worth of any subject; to experiment on genetics to improve slaves; and to prefer foreign stock to strengthen the Atlantean line. The office of *eugenicist*, or the office of the Imperator, unlocks the genetic laboratory; without it the Trait Standard may still be petitioned, while vat-refinement remains sealed.

### §20.2 – De Censura Stirpis
**The Trait Standard**

*Principium:* "Stirps probata manet; improba cadit."  
**Law:** The *Magister Generis*, in counsel with Markus Vellus, may set the trait standard by naming **approved traits** and **rejected traits** among the six: **Silver-Tongued, Iron-Blooded, Shadow-Fingered, Ascetic Jurist, Ruthless Machiavellian, Benevolent Steward**. An heir is **fit** if the standard is inactive, or if the heir carries no rejected trait and — where approved traits are listed — at least one approved trait; where no approved traits are listed, any heir without a rejected trait is fit. A trait named in both lists is a rejected trait. An heir who fails the standard is **UNFIT**; the Domus prints the FIT or UNFIT verdict beside the inherited traits, and the designation of an UNFIT heir as *Heres Designatus*, or the passing of the mantle to one, requires explicit confirmation. **The standard reaches the birth:** while the standard is active and approved traits are listed, a rejected parent trait is never inherited; if neither surviving parent trait is approved, the first approved trait in the policy's order replaces the second parent trait; while the standard is inactive or no approved trait is listed, the child inherits the parent-trait pair unchanged. The standard may be petitioned, replaced, or abolished through the clemency path; abolition restores every heir to fitness.

### §20.3 – De Phrenologia
**On Phrenology and Cranial Grading**

*Principium:* "Cranium non mentitur."  
**Law:** Every slave may be graded deterministically by the sum of the six classic statistics — **Might, Agility, Intellect, Charisma, Cunning, Resilience** — excluding Luck; a missing or corrupt statistic reads as **`6`**. The grades are: **Feeble** (`< 30`) — waste stock, fit only for organic power plants; **Common** (`30–39`) — serviceable labour; **Promising** (`40–49`) — worth refining; **Superior** (`50–59`) — a strong candidate for gene-vat refinement; and **Exemplar** (`≥ 60`) — prized breeding stock. The Bureau of Heredity keeps the Bloodline Ledger, whose genetic purity is the mean of the slave population's phrenology scores, normalised by **`72`** and rendered as a rounded percentage. Phrenology is a diagnostic, available independently of breeding and of the gene-vats.

### §20.4 – De Sanguine Externo
**On Foreign Stock**

*Principium:* "Sanguis alienus, materia prima."  
**Law:** A captive is **foreign stock** when seized from another nation — that is, when taken by any origin other than **Market Auction**, **Insane Asylum**, or **Eternal Enslavement**. Foreign stock is the Bureau's preferred raw material for the laboratory: in the gene-vat it receives **`+2`** to the rotated statistic and **`+15`** work rate, where domestic stock receives **`+1`** and **`+10`**; on a non-mutation it gains **`+8`** health, where domestic stock gains **`+5`**. Under §0.6 (*Lex Unitas Imperii*) and §7.4 (*Nullificatio Constructuum Externorum*), no foreign law shields the captive; the borrowed blood is clay for Atlantean refinement.

### §20.5 – De Vasis Geneticis
**On Gene-Vat Refinement**

*Principium:* "Natura corrigenda est."  
**Law:** Gene-vat refinement is performed only by the office of *eugenicist* or by the Imperator, upon a living subject whose splice tier is below **`3`**. Each procedure costs **`80 DA` + `20` Energy**. The vat raises by **`+2`** (foreign stock) or **`+1`** (domestic) whichever of the six classic statistics the cycle determines — `STAT_KEYS[(cycle + slave.id.length) % 6]` — clamping it to **`1–12`**, and raises the subject's splice tier by one to the cap of **`3`**; work rate rises by **`+15`** (foreign) or **`+10`** (domestic), clamped to `0–100`, and health by **`+8`** (foreign) or **`+5`** (domestic) unless mutation occurs. Mutation is determined by `roll = (cycle × 31 + slave.id.length × 17 + health) % 100`: a subject below **`45`** health mutates when `roll < 55`; otherwise when `roll < 20`. A mutation costs **`−15`** health and may be fatal; the dead are struck from the roll. A living slave at tier **`3`** is refused before any cost is charged: **"Splice Tier 3 is complete — the Office Practica has no further strain to give."** The vat shares the once-per-cycle practice lock with the splice of §20.6: a successful player procedure stamps the eugenicist lock, and any later call that cycle is refused with **"Already practised this cycle."**; a failed experiment never stamps it. The autonomous Eugenicist operative of the Cadre selects the first living slave below tier `3` (its empty note: **"No living slave below Splice Tier 3 to refine."**), neither checks nor consumes the cycle lock, pays the same cost, and still obeys the tier-3 ceiling. While the eugenics programme is active the heated vats draw **`3` Aether per cycle** from the grid (`AETHER_UPKEEP_GENE_VATS`); abolition stops the draw. Every procedure logs a **Eugenicist** deed (**`−30`** ethical weight for Notoriety — not a deduction of 30 from the Ethical Score).

### §20.6 – De Seminibus Experimentalibus
**On the Experimental Strains**

*Principium:* "Ex homine, monstrum."  
**Law:** Once per cycle the Eugenicist may perform the office's splice practice (requiring the office or the Imperium, costing **`60 DA` + `15` Energy**) upon a living slave below splice tier **`3`**. The subject receives a lasting **experimental strain** and rises one splice tier to the cap of **`3`**; statistics are clamped to `1–12` and health to `1–100`:
- **Legion Strain** (*legion*): **`might +3`, `resilience +3`, `health −10`**; the arena condition is **Steady**, which clears any prior condition.
- **Venator Strain** (*venator*): **`agility +4`, `might +2`, `health −8`**; the arena condition is **Steady** (no Cunning is granted).
- **Oracle Strain** (*oracle*): **`intellect +4`, `resilience +3`, `health −6`**; the arena condition is **Lucid** (no Charisma is granted).

The splice is the same office practice as the gene-vat and shares its one-per-cycle lock. A living slave at splice tier **`≥ 2`**, whether raised by the vat or by the splice, is eligible for the **Ludi Monstrorum** (purse **`180 DA`**) and for the arena races; the spliced creature is made for the sand.

### §20.7 – De Iudicio Improborum
**On the Disposition of the Unfit**

*Principium:* "Non crudeles sumus; hortulani sumus."  
**Law:** An UNFIT heir may be disposed of by one of four lawful acts, each at the Imperator's election and none a mandatory step in a sequence:
1. **Termination** (*infanticide*): the heir is struck from the dynasty, yielding **`+80 DA`** and **`+30` Energy**, deducting **`15`** from the Ethical Score, recording a deed of *infanticide*, entering a **Debitum Cruentum** of severity **`60`**, and delivering the body to the Libitinarius.
2. **Purge of the unfit lineage** (*familicide*): every UNFIT heir is struck at once, yielding **`+80 DA`** and **`+30` Energy** each (the Energy stockpile capped at `500`), deducting **`30`** from the Ethical Score for the purge, recording a deed of *familicide*, and delivering every body to the Libitinarius.
3. **Eternal enslavement**: the heir is bound as a slave of origin *Eternal Enslavement* (health `80`, work rate `50`) and rendered into an **Organic Power Plant** of tier `1` and output **`25`**; the act yields **`+60 DA`** and **`+20` Energy**, the plant yields **`25` Energy per cycle**, a deed of *eugenics* is recorded, and a Debitum Cruentum of severity **`70`** is entered.
4. **Branding UNTERKIND**: the UNFIT children are branded *UNTERKIND* on the forehead, leave the dynasty, and enter the orphanage roll (*Unterkind*); they are fodder for the Atlantis Mädchen's first kills. Branding does not change a child's sex: the orphanage roster remains mixed, and only the Mädchen's **First Blood** is fought against a **male** Unterkind.

### §20.8 – De Selectione Liberorum Signatorum
**On the Selection of the Marked Children**

*Principium:* "Mens ante vires."  
**Law:** The Trait Standard is not an enrolment gate; the schools of the marked children select by sex and by statistic alone, at the Domus. A **daughter** is eligible for the **Atlantis Mädchen** when her *grit* — **Might + Agility + Resilience** — reaches **`MADCHEN_POTENTIAL = 14`**; a **son** is eligible for the **Atlantis Jungen** when his *mind* — **Intellect + Cunning** — reaches **`JUNGEN_POTENTIAL = 16`** (two statistics, not three). A child branded UNTERKIND has left the dynasty and cannot be enrolled. The full law of the schools is reserved to the Lex of the marked children.

### §20.9 – De Operibus Liberis
**On Independent Operations**

*Principium:* "Quodlibet per se stat."  
**Law:** The bloodline operations are independent, not a pipeline. The Trait Standard may be petitioned or abolished without the laboratory; phrenology may be graded without breeding; gene-vat refinement and the splice may be worked without a prior disposition; and no operation of this volume requires another as its precondition unless its own section says so. UNTERKIND, the arena's *Ludi Monstrorum* and *Slave Games*, the non-arena missions, labour, and organic power are consequences reached through their own law and their own interfaces, not mandatory steps of any eugenic proceeding. The Bloodline Ledger is read-only: it records the standard, the heirs judged by it, the graded stock, and the remains of eugenics, and writes nothing.

### §20.10 – De Fide Atlantis
**On the Faith of Divus Atlantis**

*Principium:* "Ubi lex fatigat, fides imperat."  
**Law:** Above the Bureau stands the Faith. Faith (*faithLevel*) is graded in five liturgical tiers: **`0` No Faith**; **`1–19` Whispered Creed**; **`20–49` Spreading Sect**; **`50–79` Established Cult**; **`80–100` Universal Faith**. The Faith ascends by **three gated proclamation rites** and one supporting act, each performed from the Sovereign Throne:
- **Declare State Religion** (*Imperium ut Religio*): requires **`≥ 85%` Global Dominance** and an undeclared creed; costs **`500 DA`**; grants **`+40` Faith**, **`+5%` Dominance**, **`+5` Symbiosis**, **`+3` Tyranny**; inscribes the *Culturae*.
- **Spread the Faith**: requires the creed declared; costs **`90 DA`**; grants **`+4` Faith** and, to the target nation, **`+9` Spread** (**`+14`** if *Imperator Deus*) and **`+2` Stability** (**`+4`** if *Imperator Deus*); at **`100`** Spread the nation becomes **allied**; records a *propaganda* deed.
- **Deify the Imperator** (*Imperator Deus*): requires the creed, the office of **Imperator**, and **`≥ 50` Faith**; costs **`1,000 DA` + `120` Aether Cores**; grants **`+30` Faith**, **`+10%` Dominance**, **`+8` Tyranny**; inscribes the *Culturae*.
- **Proclaim *Divus Atlantis***: requires the creed, the deified Imperator, the office of **Imperator**, **`≥ 80` Faith**, and **all `10` nations allied or subjugated**; costs **`3,000 DA` + `200` Aether Cores**; sets Faith to **`100`**, Dominance to **`100`**, the apotheosis to stage **`4`**, and ends the campaign with `apotheosis_divus`. It is the one liturgical act that ends the campaign.

Under §0.1, §0.5 and §2.10, no external ethic or foreign deity stands above the Imperator; Ethical Score never blocks the creed, the deification, or the *Divus*, and the doctrinal stance is **Terror** at **`tyranny ≥ 25`** and **Reform** otherwise. The Faith is the sanctuary veil of the Eugenics programme: the Bureau of Heredity keeps the master ledger behind it, and when the sovereign is crowned *Divus* upon the golden altar, Markus Vellus turns a fresh page and keeps the iron keys. Each subjugated nation pays **`40 DA`** tribute against **`25 DA`** garrison upkeep (**`+15 DA` per cycle net**) toward that ascent.

---

<!-- END CANDIDATE TEXT -->

---

## Agreement conditions — reconciliation notes for the Legifer (not part of the candidate text)

These are places where `doctrine/eugenics-doctrine.md` and the canonical corpus disagree, or where the new volume would touch existing law. **I did not cite any clause in the candidate text that does not exist in the canonical corpus.**

1. **Stale clause numbers in `doctrine/eugenics-doctrine.md`.** The doctrine's table and the `eugenicist` office's own `clauseRef` cite **“Vol 1 Leges Familiae & §1.8 Disciplina”**; canonical **§1.8 is *Procurator Subitus* (Emergency Agent)** and there is no *Disciplina* clause in the corpus. Likewise the doctrine cites **§4.7** and **§1.15** for “The Garden and the Weed” — Vol. IV ends at **§4.4** (no §4.7) and §1.15 is *Lex Nominatio Successoris*; **§16.1 *Speculum Mentis*** (there is no §16.1 in the corpus; Vol. X ends at §10.7, then Vol. 9999, AMS, Codex Morum); and **“§7.4 *Ius Barbarorum* Nullified”** — canonical §7.4 is ***Nullificatio Constructuum Externorum***, while *Ius Barbarorum* is named in §0.6 and §1.12. The candidate therefore cites only §0.1, §0.5, §0.6, §2.10, §7.4 by their real canonical titles. If the Legifer wants the doctrine's citations preserved, they must be enacted as new clauses, not quoted as if they existed.
2. **§8.2 / §8.3 are deferred law.** §8.2 *Praesidium Stirpis* (procedural safeguards for lineage extinction, sterilization, extermination) and §8.3 *Appellatio Artificialis* “remain inactive unless explicitly activated by the Imperator or upon ratification of distributed governance.” The candidate does not activate them and does not purport to repeal them. Because the eugenics programme culls heirs, the Legifer should decide whether to add an express non-derogation clause. My recommendation: state that §20 is enacted under §0.1/§0.5 and §10.1, and **does not activate** §§8.1–8.4. Do not write “notwithstanding §8.2”, which would read as a silent activation.
3. **Ethical accounting is three different things — do not merge them.** (a) The engine's **Ethical Score** movement: **−15** on a single termination, **−30** on a lineage purge (`eugenicsEngine.ts`); (b) the **deed ethical weights for Notoriety**: `eugenics` **−30**, `infanticide` **−40**, `familicide` **−40** (`deedsEngine.ts`) — §20.5 states expressly that the deed is *not* a 30-point Ethical Score deduction; (c) **§8.6 *Lex Debiti Ethici*** ethical debt / *Codex Infamiae* — the eugenics volume does **not** write to that ledger and creates no `_Schuld`/`_Culpa` consequence. A eugenics **Debitum Cruentum** (atrocity debt, severity 60/70, `atrocityDebt.ts`) is *not* §8.6 debt.
4. **Codex Morum.** The candidate adds no §M section and rewrites none of §§M.1–M.9. Under **§M.7** the Codex Morum is voluntary and subordinate to mandatory Lex Atlantis; so in any conflict §20 prevails. In particular, culling an UNFIT heir under §20.7 is lawful and is **not** a breach of §M.2 (fairness) or §M.5 (stewardship), and therefore not an §M.8 ethical-debt event. If the Legifer wishes the Codex Morum to say so explicitly, a one-line §M addendum is the cleanest place — not an edit inside §20.
5. **The school gate is not a eugenic gate.** Verified in `madchenEngine.ts` / `jungenEngine.ts`: eligibility is sex + stat only (`MADCHEN_POTENTIAL = 14` for might+agility+resilience; `JUNGEN_POTENTIAL = 16` for intellect+cunning). Neither engine reads `eugenicsPolicy` or `isHeirFit`. A FIT or UNFIT child still meets the school gate; only branding UNTERKIND removes a child from the dynasty and beyond enrolment. §20.8 states this boundary so it cannot be contradicted by the Lex of the marked children or the psychiatrist's selection language.
6. **UNTERKIND / First Blood.** Branding preserves the child's sex (`gender: h.gender`); only the Mädchen's First Blood opponent is constrained to a **male** Unterkind (`madchenFirstBloodOpponent`), the ordinary roster stays mixed. §20.7.4 says exactly that and nothing more about the blood rites (the psychiatrist/legifer own them).
7. **Faith–eugenics linkage is doctrinal, not mechanical.** No engine gates any eugenics act on Faith, nor any Faith rite on the Eugenics programme. The link is the doctrine's own: the Bureau of Heredity sits behind the sanctuary veil of the Faith, §2.10 Shadow Chancery, and the *Divus* is its terminal rite. §20.10 states the rites as they exist (`religionEngine.ts`) and makes no mechanical claim tying them to the vats. It also carries the non-mechanical facts the doctrine states (Ethical Score never blocks; `doctrineStance` Terror at tyranny ≥ 25, Reform otherwise; tribute 40 − 25 = +15). If the historian objects that this is too much Faith for a eugenics volume, I will accept a cross-reference-only §20.10 — but the Imperator asked for the Faith to be included.
8. **Vol. I §1.3 is separately implemented.** `lineageLaws.ts` gives §1.3 *Iussum Exsecationis* a playable effect (no new heirs while the law stands). The candidate does not duplicate or amend it; §20.2's birth rule is the separate Wave-88 Trait Standard inheritance rule. No conflict.
9. **Rejects counted from the corpus, not from the doctrine.** §20.2's “a trait named in both lists is a rejected trait” reflects `isHeirFit` and `inheritedHeirTraits` (a trait in both lists cannot serve as the approving trait). This is a small precision the doctrine prose omits.
10. **No invented numbers.** Every number in the candidate text was read from the engine or the doctrine's verified table; the exact sources are listed below.

---

## Sources checked

| File | What was read / verified |
| :--- | :--- |
| `doctrine/eugenics-doctrine.md` | Whole (169 lines): office, Bureau, phrenology, gene-vat, splice, dispositions, Faith tiers/rites, governing clauses. Its stale citations are recorded above. |
| `public/assets/aistudio/system_prompt_default_0f45475a.txt` | House style and existing law: §§0.1, 0.5, 0.6, 1.2, 1.3, 1.8, 2.3, 2.10, 7.4, 8.2, 8.6, 10.1, §M.7–M.8, AMS, Vol. 9999. Not edited. |
| `src/game/eugenicsEngine.ts` | `isHeirFit`, `chooseEugenicsTraits`, `terminateUnfitHeir` (+80 DA, +30 energy, −15 ethicalScore, atrocity 60, `recordRemains`), `enslaveUnfitHeir` (+60 DA, +20 energy, plant output 25, atrocity 70, slave health 80/workRate 50), `terminateUnfitLineage` (+80/+30 each, −30 ethicalScore, no atrocity call), `sentenceUnfitToOrphanage` (UNTERKIND, gender preserved). |
| `src/game/eugenicsGeneticsEngine.ts` | Whole: `phrenologyGrade` bands, six stats, missing = 6, `isForeignSlave` non-foreign origins, purity `/72`, `experimentGenetics` cost 80 DA + 20 energy, clamp 1–12, mutation formula and thresholds, −15 health, tier cap 3, lock messages. |
| `src/game/lifeSimEngine.ts` (l. 1206–1226) | `inheritedHeirTraits`: rejected never inherited, first usable approved trait replaces the second parent trait, inactive/empty list unchanged. |
| `src/game/polityEngine.ts` (l. 691–712) | `eugenicist` office: rank 5, latinTitle *Magister Generis*, councilBody *Bureau of Heredity*, privileges, requirements `legifer` / dominance 42 / 2 laws / 2 missions / fee 165 DA / max ethical debt 24. |
| `src/game/religionEngine.ts` | `faithTier` bands; `declareAtlantisReligion` (85% dominance, 500 DA, +40 faith, +5 dominance, +5 symbiosis, +3 tyranny); `spreadFaith` (90 DA, +4 faith, +9/+14 spread, +2/+4 stability, allied at 100, propaganda deed); `declareImperatorGod` (50 faith, 1,000 DA, 120 cores, +30 faith, +10 dominance, +8 tyranny); `proclaimDivus` (80 faith, 3,000 DA, 200 cores, 10 nations, faith 100 / dominance 100 / stage 4). |
| `src/game/financeEngine.ts` (l. 173, 194–198) | `AETHER_UPKEEP_GENE_VATS = 3`; gene-vats draw only while `eugenicsPolicy.active`. |
| `src/game/officePractices.ts` (l. 186–215, 741–765) | Eugenicist practice 60 DA + 15 energy, target living slave below tier 3; `EUGENICIST_EFFECTS` Legion/Venator/Oracle stats, health loss, psychState steady/steady/lucid. |
| `src/game/deedsEngine.ts` | Deed weights: `eugenics` −30, `infanticide` −40, `familicide` −40. |
| `src/game/atrocityDebt.ts` | *Debitum Cruentum*: severity clamped 0–100, due cycle = cycle + 1 + floor(severity/40). |
| `src/game/bloodlineRegistry.ts` | Read-only Bloodline Ledger: projects `eugenicsPolicy`, `isHeirFit`, `phrenologyGrade`, remains; writes nothing; no save fields. |
| `src/game/madchenEngine.ts` (l. 17, 35–45) · `src/game/jungenEngine.ts` (l. 31, 92–108) | `MADCHEN_POTENTIAL = 14` (might+agility+resilience, female only); `JUNGEN_POTENTIAL = 16` (intellect+cunning, male only); neither reads eugenics policy. |
| `doctrine/atlantis-jungen.md` (l. 33–53, 357–369) | “Selection — the mind before the muscle”; Officina Generis splicing rite (the Junge's fourth mind rite — the psychiatrist owns that rite). |
| `doctrine/madchen-blood-rites.md` (l. 30–32, 46–49) | Unterkind orphanage holds both sexes; First Blood opponent must be male; **no** rewriting of the roster. |
| `doctrine/lore-doctrine-and-culture.md` | Extended Vols. XI–XIX (why Vol. XX does not collide); Shadow Chancery; Divus ledger. |
| `src/game/lineageLaws.ts` | §1.3 implemented as a lineage law (no new heirs while it stands) — flagged, not duplicated. |

---

## REVIEW CHECKLIST — what I will check in the consolidated draft before I say “agree”

1. **All ten sections present and unchanged in substance** (or their Legifer-renumbered equivalents): office of the *Magister Generis*; Trait Standard; phrenology; foreign stock; gene-vat; splice strains; disposition of the unfit; school selection boundary; independent operations; Faith.
2. **Every number matches the engines:** 42 dominance · 2 Laws · 2 Operations · 165 DA · max ethical debt 24 · 80 DA + 20 Energy · 60 DA + 15 Energy · 3 Aether/cycle · tier cap 3 · bands 30/40/50/60 · purity ÷72 · +2/+1 stat · +15/+10 work rate · +8/+5 health · mutation 55 (health < 45) / 20 · −15 health · Legion/Venator/Oracle stat and health values · +80/+30, +80/+30 each, +60/+20, output 25/cycle · −15 / −30 Ethical Score · atrocity 60 / 70 · Ludi Monstrorum 180 DA · 85% / 500 DA / +40 Faith · 90 DA / +4 Faith / +9 or +14 Spread / +2 or +4 Stability · 50 Faith / 1,000 DA / 120 Cores / +30 Faith · 80 Faith / 3,000 DA / 200 Cores / 10 nations · Faith & Dominance 100, stage 4.
3. **No invented mechanic:** no new rite or tier, no Faith gate on the vats, no eugenics gate on the schools, no mandatory sequence, no new penalty or reward, no new save field, no mandatory cull.
4. **No stale clause numbers survive** in the consolidated text: §1.8 *Disciplina*, §4.7, §16.1 and “§7.4 *Ius Barbarorum* Nullified” are absent, or the Legifer has lawfully enacted them as new clauses rather than quoting them as existing.
5. **§8.2 / §8.3 remain deferred:** §20 does not activate them; any precedence statement is made under §0.1/§0.5/§10.1 and does not read as a silent activation or repeal of §8.2.
6. **Ethical accounting kept distinct:** Ethical Score movement (−15 / −30), deed weights for Notoriety (eugenics −30, infanticide −40, familicide −40), §8.6 ethical debt / *Codex Infamiae*, and eugenics *Debitum Cruentum* are not conflated; §20.5's “not a deduction of 30 from the Ethical Score” sentence is intact.
7. **Codex Morum untouched:** no §M.1–M.9 rewrite; §M.7 subordination intact; culling under §20.7 is not recorded as an §M.8 breach.
8. **Schools and the psychiatrist:** the text still says the Trait Standard is **not** an enrolment gate, quotes `MADCHEN_POTENTIAL = 14` and `JUNGEN_POTENTIAL = 16` as the schools' own gates, and leaves mind/bloodlust/darkness and the Junge's splicing rite to the psychiatrist's sections; the psychiatrist's sections do not claim the vat, strains or UNTERKIND roster rules.
9. **Faith limited to what exists:** three gated rites + Spread the Faith + five tiers with exact costs/effects; the sanctuary-veil / master-ledger link is stated as doctrine, not as a mechanic; the propagandist's Spread-the-Faith text (propaganda deed) agrees with §20.10.
10. **No existing clause text is edited** (Vols. 0–10, 9999, AMS, §§M.1–M.9); the eugenics additions are a new volume only, and the final canonical file is changed by the Lead alone after all five seats agree.

---

*Seat 04, the Eugenicist — candidate only; no canonical file has been edited.*
