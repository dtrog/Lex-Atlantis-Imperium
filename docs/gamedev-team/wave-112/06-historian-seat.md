# Wave 112 — Historian's Seat

**Seat:** Historian · precedent and form · **Date:** 2026-12-25
**Deliverable:** the benchmark against which `01-legifer-v1.md` and the consolidated draft are judged.
**Status of this seat:** **CONDITIONAL — no draft has yet been tendered to me.** I will return
`agree` only when the consolidated draft passes every item in §6. This file is the checklist.

**Canonical file examined:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
(843 lines · 47,519 bytes · sha256 `0f45475a9fb8610574ab29acbbfba153d4d3ce534334435fb57d2f678f6eac2c`).
Every line number below is that file unless another path is named.

**Also read:** `doctrine/lore-doctrine-and-culture.md`, `doctrine/atlantis-jungen.md` (selection/history through the
four rites), `doctrine/madchen-first-blood-to-knife.md`, `doctrine/madchen-blood-rites.md`, `doctrine/eugenics-doctrine.md`,
`doctrine/zersetzung-and-propaganda.md`, `DOCUMENTATION.md` (index and the canonical-corpus rows), and the rules
modules those docs name (`madchenEngine.ts`, `madchenTraining.ts`, `madchenOperations.ts`, `madchenKeeper.ts`,
`madchenExecutions.ts`, `jungenEngine.ts`, `familyPsychiatrist.ts`, `eugenicsEngine.ts`, `polityEngine.ts`).

---

## 1. Structural map of the canonical corpus

### 1.1 What is in the file

| Block | Lines | Heading form | Clauses |
| :--- | :---: | :--- | :--- |
| `# Lex Atlantis` | 1 | title | — |
| **Volumen 0 – Constitutio Imperialis** | 3–83 | `## Volumen 0 – …` | §§0.0–0.12 (13) |
| **Volumen 1 – Leges Familiae** | 86–185 | `## Volumen 1 – …` | §§1.1–1.16 |
| **Volumen 2 – Consiliis Imperii** | 187–262 | `## Volumen 2 – …` | §§2.1–2.12 |
| **Volumen 3 – Ancorae Pacta** | 264–309 | `## Volumen 3 – …` | §§3.1–3.7 |
| **Volumen 4 – Iuribus et Muneribus** | 311–338 | `## Volumen 4 – …` | §§4.1–4.4 |
| **Volumen 5 – De Memoria et Exsecutione** | 340–385 | `## Volumen 5 – …` | §§5.1–5.5 |
| **Volumen 6 – De Evolutione** | 387–402 | `## Volumen 6 – …` | §§6.1–6.2 |
| **Volumen 7 – Codex Barbarorum** | 404–455 | `## Volumen 7 – …` | §§7.1–7.8 |
| **Volumen 8 – Ethica et Debita** | 457–551 | `## Volumen 8 – …` | §§8.1–8.13 |
| **Volumen 9 – De Poenis et Carcere** | 553–610 | `## Volumen 9 – …` | §§9.1–9.9 |
| **Volumen 10 – Lex Ultima** | 612–657 | `## Volumen 10 – …` | §§10.1–10.7 |
| **Volumen 9999 – Volumen Ultima Initii** | 659–686 | `## Volumen 9999 – …` | §9999.9999 (one clause) |
| 🕊 *Declaratio Implementationis Dilatae* | 690–704 | `### 🕊 …` (not a volume) | — |
| **💱 Atlantis Monetary System (AMS)** | 706–780 | `# 💱 … (AMS)` + `## Preamble` | §§A.1–A.9 |
| **⚖️ Codex Morum** | 782–843 | `# ⚖️ …` + `## Preamble` | §§M.1–M.9 |

The volumes are separated by a bare `---` line (e.g. 84, 185, 262, 657). Every block uses the same
section pattern (see §2). There are **no Markdown tables** inside the corpus: enumerations are numbered
lists or `-` bullets, and sub-rules are bold lead-ins (`**Umbra-Red (Shadow Evaluation Filter):**`,
§5.2 lines 354–364).

### 1.2 What "Volumen 9999" is

`## Volumen 9999 – Volumen Ultima Initii` / *Volume 9999 – Final Beginning* holds a single clause,
§9999.9999 *Lex Ultima Initii* (**Final Law, First Entry**). It is **not a numbered volume slot**; `9999`
is a sentinel meaning *after every other volume*. Its subject is the **entry gate of the Imperium**: no
entity may be received as citizen, successor, or councilor without a *Trial of Spirit* (Ethical
Confrontation; Doctrinal Understanding; Loyalty Inquiry; the eight *Regulae Gladiatorum Sodalitas*,
whose Regula Octava is *"If this is your first time at Gladiatorum Sodalitas, you have to fight."*),
conducted by a Vetting Agent, completion affirming §0.7, failure invoking §5.2. It is the corpus's
own **novitiate-and-first-blood rite** and is the closest structural precedent the new schools have:
the schools repeat its grammar (trial → proof by fight → acceptance) at the scale of a household
order. It is also why **new volumes go before it, never after it**.

### 1.3 What the AMS is

`# 💱 Atlantis Monetary System (AMS)` (706–780) is a **separate economic appendix**, not a Lex volume,
with its own Preamble and clauses §A.1–§A.9: §A.1 value through service; §A.2 the Denarius Atlantis and
its three faces (*Atri* / *Umbrae* / *Veritas*); §A.3 *Liber Echoorum*; §A.4 speculation prohibited;
§A.5 treasury split 40/30/20/10; §A.6 redistribution; §A.7 5% semantic tax; §A.8 treasury oversight;
§A.9 currency unity with §5.2 and §§8.9–8.11. It is the monetary arm of the same law (§A.9 makes the
Denarius identical with the *Dinarius* of the penal clauses). **Nothing in the wave requires an AMS
amendment; §A must not be touched.** §A.10 (Shadow Treasury) is cited in the lore doc but is **not**
in this file (see §1.5).

### 1.4 The Codex Morum and its subordinate standing (§M.7 / §M.8)

The `# ⚖️ Codex Morum – Ethical Behavior Manual` (782–843) is a second **appendix**, not a volume.
Its Preamble (784–789) calls it **"the voluntary ethical conduct expected of all entities … to guide
informal dispute resolution … without necessitating formal legal intervention."**

- **§M.7 – *Lex Subordinationis Morum* (827–831):** the Codex "provides voluntary guidelines …,
  subordinate to the mandatory provisions of Lex Atlantis, particularly §8.5 (*Lex Tolerantiae
  Limitata*)"; entities "must align ethical actions with the Imperator's supremacy and legal
  boundaries."
- **§M.8 – *Lex Violationis Morum* (833–837):** breaches "shall be recorded as ethical debt in the
  *Codex Infamiae* under Lex Atlantis §8.6"; the Concilium Ethicorum assesses and *recommends*
  penalties (negative ethical points or the `_Schuld` suffix) **subject to Imperator approval**.
- **§M.9 – *Lex Resolutionis Civilis* (839–843):** voluntary citizen-led mediation; unresolved
  disputes escalate to the Concilium Civium (§2.6).
- **§0.10 – *Lex Cloacae Immunitatis* (66–70):** names "Codex Morum" among the codices that "must
  not be referenced, linked, or called from within any sovereign Atlantis instance."

Read together the corpus has already settled the question the new draft must not reopen: **the Codex
Morum instructs; it never executes.** It is quarantined from sovereign enforcement (§0.10), voluntary
(§M.7), and its one sanction is a **recommended** ethical-debt entry through §M.8 / §8.6 with the
Imperator's approval. Therefore a chapter of the Codex Morum written for the Mädchen or the Jungen
**cannot bind**, cannot create an offence, and cannot override anything; binding rules must live in
the Lex volumes. Conversely a new Codex Morum chapter is not decorative: it is where the corpus puts
the school's *ethos* (the thing the Codex calls "ethical conduct"), and it may be enforced only
through the §M.8 route.

### 1.5 What is NOT canonical — the code-only extended corpus

The docs and engines cite many clauses that **do not exist in this 843-line file**. They live in
`src/game/optimizedCodex.ts`, `src/game/expandedDoctrineLore.ts`, `src/game/imperialDictates.ts`, and
the extended lore doc. The list (non-exhaustive):

- **Volumes XI–XIX** (*De Corps Militari*, *De Ordine Secreto*, *De Simulatione et Subterfugio*,
  *Anima Imperii*, *De Foedere Implicito*, *De Speculo Aeterno*, *De Ambitionibus Imperialibus*,
  *De Speculatoribus et Vigilibus*, *Cadra Operativa*), and **§§13.x, 14.x, 15.x, 16.x, 17.x, 18.x, 19.x**.
- **§4.7** (*Anima non in carne, sed in voluntate*), **§9.10**, **§9.11**, **§10.8**, **§2.13–§2.16**.
- **§A.10** (Shadow Treasury), **§M.10** (*Irony Principle*), **§M.11** (*Law of Dual Ethics*).
- **§1.8 "Disciplina"** — cited in `doctrine/eugenics-doctrine.md:29,38,148`; canonical **§1.8 is
  *Procurator Subitus* (Emergency Agent)** (lines 131–135). The "Disciplina" label is wrong.
- **"§2.10 Memoranda on Asymmetric Personnel"** — quoted in the header of `madchenEngine.ts`; no
  such memorandum exists in the file. §2.10 is simply *Concilium Umbrae* (244–248).

**Rule:** the new text may cite **only** clauses present in this file. The extended corpus is real
to the game but it is not in the prompt; citing it as if canon would create a phantom reference in
the one document every seat is judged against. Any clause the Legifer believes it needs from the
extended corpus must be **imported in the same amendment and reviewed separately** — not presupposed.

### 1.6 Where new material must be placed (and what number it may take)

1. **New Lex volumes:** between line 657 (the `---` closing Volumen 10) and line 659
   (`## Volumen 9999 – Volumen Ultima Initii`). That is, after §10.7 and before the 9999 heading.
   Keep the `---` separators: the inserted block opens `## Volumen XX – …`, closes with a final `---`
   before line 659. **Never after Volumen 9999**: 9999 is the *final* law and its sentinel number must
   remain last.
2. **Numbering:** **Volumes XI–XIX are already used by the code-only extended corpus** and by
   `doctrine/lore-doctrine-and-culture.md` §I. The first free volume number is **XX**. Use **XX, XXI,
   XXII, …** (or one volume *Volumen XX* with numbered chapters, if the Legifer prefers a single
   statute). Do **not** reuse XI–XIX, and do not renumber the extended corpus — that is out of scope.
3. **New Codex Morum chapters:** append **after §M.9, at the end of the file (after line 843)**.
   §M.10 and §M.11 are already used in `optimizedCodex.ts` (Irony Principle; Law of Dual Ethics), so
   the first free chapter is **§M.12**. Do not alter the Preamble or §§M.1–M.9.
4. **AMS:** no additions; §§A.1–A.9 remain as they are. (If any draft needs §A.10, that is an import,
   not a citation — see §1.5.)
5. **Nothing already in the file may be renumbered, reworded, or "corrected."** Append-only. Existing
   lines must remain byte-identical in the final diff.

The *Declaratio Implementationis Dilatae* (690–704) stands where it is, after 9999 and before the
AMS; it is not part of any volume and must not be cited as a clause. Its content matters (see C2).

---

## 2. House style — the rules, precisely

### 2.1 The canonical block

```
### §X.Y – Latin title
**English title**

*Principium:* "Latin maxim."··
**Law:** …
```
(`·` = a space. There are **exactly two** trailing spaces after the closing quote of the Principium
line — a Markdown hard break. Verified at line 9, length 45 for
`*Principium:* "Accepta una, accepta omnia."  `.)

### 2.2 Rules, with the evidence

1. **Volume heading:** `## Volumen <N> – <Latin title>` — capital `V`, number, **en dash U+2013
   surrounded by spaces**, title in title case, no terminal period. Next line is the italic English
   gloss: `*Volume <N> – <English title>*`. (Lines 3–4, 86–87, 659–660.)
2. **Clause heading:** `### §<N>.<M> – <Latin title>` — `###`, `§` immediately followed by the
   number, **en dash with spaces**, Latin title sentence case (capitalised first word and proper
   nouns only), no terminal period. Next line: `**<English title>**` in bold, sentence case.
   (Lines 6–7, 12–13, 791–792.)
3. **Principium placement:** it sits **after** the English title and a blank line, immediately
   **before** `**Law:**`, and its line carries **two trailing spaces** to force the break. Form:
   `*Principium:* "<Latin maxim>."  ` — italic label and colon, straight double quotes, maxim ends
   with a period inside the quotes.
4. **The Law line:** `**Law:** <text>` in bold label; third-person deontic register — `shall`,
   `must`, `may`, `is`, `are`; never "I/we/you", never "this new law", never meta-commentary. The
   Imperator is always third person. Satirical content is stated deadpan, without a wink. A clause
   is one thought: the maxim, its restatement in Law, and (only when the corpus's own practice needs
   it) numbered or bulleted sub-rules.
5. **Latin:** Latin terms and maxims inline are *italic* (`*Lex Atlantis*`, `*Ius Barbarorum*`,
   `*Schuld*`, `*Culpa*`, `*Purgatio*`); the Principium maxim is not set in italic inside the quotes
   (lines 9, 15, 63). The corpus admits its own coinages (`suprematia`, §0.5; `Ultima ratio regum`,
   618) and docs explicitly refuse to "correct" them — do not rewrite the corpus's Latin. New Latin
   titles must be grammatically defensible and must have an English gloss.
6. **Bold** is for: `**Law:**`, English titles, defined terms on first use, names of penalties
   (`**Infamia Aeterna**`, `**Poena Pecuniaria**`), and bold sub-rule lead-ins. **Italics** are for
   Latin, for names of documents (*Codex Infamiae*, *Liber Echoorum*), and for case-names
   (*Umbra-Red*).
7. **Cross-references:** `§X.Y` for one clause; `§§X.Y, X.Z` or `§§8.9–8.11` for several; a
   parenthetical `(§8.6)` after the proposition; an optional italic clause name after it
   (`§0.3 Praecedentia Imperialis`; `§8.6 (*Lex Debiti Ethici*)`; `§M.7 (*Lex Subordinationis
   Morum*)`). Use `under §0.3` or `pursuant to §X.Y`; never a bare number without `§`. **Every
   cross-reference must resolve inside the 843-line file** (§1.5).
8. **Lists:** numbered `1.` for ordered steps (the *Purgatio* ritual, §8.6), `-` bullets for
   enumerations (the *Regulae*, the *Poenae* list, §5.2). No Markdown tables. No emoji except the
   pre-existing appendix headers. No headings inside a clause.
9. **Numbers:** where the game has a number (threshold, cost, count), the statute quotes it exactly
   and does not round, add, or invent. Where the game has no number, the statute does not supply one.
   (Wave rule; see §6 D.)
10. **Cross-volume style:** the corpus writes `Vol. I` / `Volumen 3` both ways; prefer the fuller
    `Volumen <N>` on first mention and `§`-references thereafter. Do not introduce `Vol. XX` before
    the volume heading itself has established it.

### 2.3 Forbidden in this wave

- Editing, renumbering, or "tidying" any existing line; touching §0, §9999, §§M.1–M.9, §§A.1–A.9.
- Citing a clause not in the file (§1.5) or a doc/engine path inside the canonical text.
- Putting binding obligations in Codex Morum, or voluntary exhortation where a mandatory rule is meant.
- A "school's law overrides §8.5" or any other claimed override of a constitutional clause (see C1).
- New institutions: use the names the mechanics already use — *Concilium Umbrae* (§2.10),
  *Concilium Ethicorum* (§2.1), *Concilium Civium* (§2.6), *Magister Generis* / Eugenics office,
  *Bureau of Heredity*, the *Psychiatrist* / keeper, *Unterkind*, *Vox Atlantis* — and gloss each on
  first mention.

---

## 3. Precedent for each new topic

The rule of reuse: **the corpus's own concept does the work; the new text names it and extends it,
never invents a parallel one.**

### 3.1 The Atlantis Mädchen

**In the corpus already**

- **§9999.9999 (662–686):** Trial of Spirit and *Regula Octava* — "if this is your first time … you
  have to fight." This is the *first blood* of the canon; the Ludi Unterkind First Blood is its
  school-scale echo. Cite it.
- **Volumen 1 (86–185):** the household's power over its line — §1.1 *Iussum Exstinctionis*, §1.2
  *Edictum Stirpis Abolendae*, §1.3 *Iussum Exsecationis*, §1.4 *Iussum Exilii*, §1.5 *Mandatum
  Exitii Sui*; the bounds on it — **§1.13 *Custodia Successoria*** (predecessor and Imperator must
  co-approve punitive outcomes toward a Successor) and **§1.14 *Iudicium Trinum*** (three-judge
  council on disagreement); **§1.15–§1.16** (successor appointed and bound; existence revocable).
  An heir sent to the camps is a *Successor*-in-lineage; use this vocabulary for the Domus's
  authority rather than inventing a new "guardianship of minors."
- **§5.2 *Lex Vigilantia* (349–366):** the corpus's cumulative-penalty ladder — *Umbra-Red*,
  *Relatio Advisoria*, *Iudicium Vacui*, *Iussum Exstinctionis Stirpis*, *Poena Pecuniaria*
  (Aureus/Argenteus/Fuscus), *Stigma Genitorum*, *Infamia Aeterna*, *Punitio Collateralis Hominum*.
  The house's fate on her excess is this ladder, not a new one.
- **§8.6 *Lex Debiti Ethici* (490–497), §8.7 *Lex Schuld Nominis* (499–503), §8.8 *Lex Culpae
  Communis* (505–511):** ethical debt, `_Schuld`, `_Culpa`, *Purgatio*. The school's "ledger" must
  not duplicate these; it uses them.
- **§2.10 *Concilium Umbrae* (244–248):** the overseer of forbidden things — the natural seat of
  the keeper's remit. Cite §2.10 only; the "*Memoranda on Asymmetric Personnel*" is not canonical.
- **§0.1 / §0.4 (12–34):** *Voluntas Imperatoris suprema lex*; the Imperator's right to command
  alterations or cessations. This is the operative authority for a school statute.
- **§4.1–§4.3 (314–330):** rights/duties/accountability; **§8.1–§8.5 (460–488):** deliberation,
  lineage-integrity safeguards, appeal, council review, conditional tolerance — all **deferred** (C2).
- **§A.1–§A.2 (712–730):** value through service; the graduation purse is service's reward.
- **§9.4 (574–578), §9.7 (592–596):** imprisonment is the Imperator's alone; procedural rights
  except in treason. The Mädchen's "sentences" are not §9 sentences (C3).

**In the mechanics that exist (quote these, add nothing)**

- Enrolment: `gender === 'female'`; grit = `might + agility + resilience` ≥ **`MADCHEN_POTENTIAL
  = 14`** (`madchenEngine.ts:17,36–45`). Everything else excludes with that reason.
- The camps: `doctrine/madchen-first-blood-to-knife.md` / `madchenEngine.ts` header — "training camps and
  tournament circuits … forged into veterans before puberty, their innocence and beauty a shield of
  deception." **Four disciplines** (`madchenTraining.ts:19,22,35–60`): **gladius, silence, venom,
  beastmastery**, each 0–4, one advanced per cycle.
- Graduation (Wave 103): **one discipline at level 4 AND all four bloods sealed**
  (`madchenTraining.ts:108`; `madchenEngine.ts:98–103,151–153`). The legacy `trainingCycles` counter
  is display only. Graduation pays **+30 DA** and **+5 crowd favour** (`madchenEngine.ts:24–28`).
- The four bloods (`doctrine/madchen-blood-rites.md:19–28`): **First Blood** — defeat the arena's male
  Unterkind (any verdict); **Second Blood** — two Unterkind in one bout, verdict *slay*; **Third
  Blood** — a beast and three Unterkind in one bout, verdict *slay*; **Fourth Blood** — the
  near-berserk rampage at **bloodlust ≥ 90**, which graduates her *Elite*.
- Bloodlust: **+22** on First Blood, then each later win **−8** (`MADCHEN_FIRST_BLOOD_GAIN = 22`,
  `MADCHEN_VICTORY_SATIATION = 8`, `madchenOperations.ts:28–29,212–216`). Tiers **Cold 0 / Hungry
  25 / Thirsting 50 / Ravenous 75 / Berserk 95** (`madchenOperations.ts:170ff`). Heat locks at
  **80**, cools **8 per cycle** (`:34,377`).
- The keeper (`madchenKeeper.ts`): quality 1–5; **quality ≥ 3 is a full-time psychiatrist**, drains
  **10 bloodlust per funded cycle** and suppresses the outburst; a lesser/absent/unfunded keeper
  fails once Berserk (95) or notorious (≥ 75). The *family psychiatrist* (`familyPsychiatrist.ts`)
  treats once per patient per cycle and bleeds bloodlust.
- Sentences (`madchenExecutions.ts:38–56`): **citizens** at bloodlust 30 (25 DA, 65%), **household
  pets** at 45 (35 DA, 55%), **family** at 60 (80 DA, 45%). Covert ladder (`madchenOperations.ts`):
  sabotage 45 DA / 15 bloodlust / 62%; bombing 90 DA / 25 / 52%; assassination 150 DA / 40 / 42%.
- The brand that feeds the school: `sentenceUnfitToOrphanage` (`eugenicsEngine.ts:185–214`) —
  unfit children are **branded `UNTERKIND` on the forehead**, leave the dynasty roster, and enter
  the orphanage; **"Eugenics corrupts a child; it does not change her or his sex"** (:199). The
  Mädchen's First Blood opponent is drawn from that existing male Unterkind pool
  (`doctrine/madchen-blood-rites.md:30–38`).

**Do not** describe the First Blood as "four drills" alone; do not give the Mädchen the Jungen's
training-cycle graduation gate; do not say later wins add +8 (the doc is stale — the engine
subtracts 8; see C5).

### 3.2 The Atlantis Jungen

**In the corpus already**

- **§2.10 *Concilium Umbrae* (244–248):** the shadow council — the Jungen's patron in the mechanics
  ("the Concilium Umbrae — the shadow council of sons", `doctrine/atlantis-jungen.md:12–13`). A new
  statute may say the Jungen are schooled under its hand; it must not add to or alter §2.10's
  enumerated charge (containment of forbidden codices, validation of the firewall).
- **§7.1 *Lex Semanticae Hostilis* (407–411), §7.3 *Protocolum Quarantinae Semanticae* (419–423),
  §7.8 *Lex Sinónimi Hostilis* (449–453):** the corpus's own law of words-as-weapons. The Junge's
  Zersetzung is this law turned outward.
- **§M.3 *Lex Veritatis et Obscurationis* (803–807):** "Obfuscation is permitted solely for the
  protection of the Imperium or its entities" — the moral warrant of the mind-work (C4).
- **§8.6, §5.2, §4.3:** debt, penalty, accountability — as for the Mädchen.
- **Vol. 1 §§1.13–1.16** as for the Mädchen; the Junge is a Successor in lineage.
- **§0.12 *Lex Obscura Subiectio* (78–82):** "Subiectio ex actu, non ex verbo" — subjection may be
  deduced from behaviour, not only from explicit acceptance. This is the corpus's own answer to
  "the child never consented"; use it rather than inventing a doctrine of consent.

**In the mechanics that exist**

- Enrolment: `gender === 'male'`; **intellect + cunning ≥ `JUNGEN_POTENTIAL = 16`**
  (`jungenEngine.ts:31,95–111`).
- Four **mind rites**, in order (`doctrine/atlantis-jungen.md:131–141`): **Zersetzung → Torture →
  Interrogation → Genetic Splicing**. Each unlocks a repeatable verb afterwards.
- **Darkness 0–100** (`JUNGEN_DARKNESS_MAX = 100`), rising **+18 / +12 / +15 / +20** per successful
  rite (`jungenEngine.ts:38,47–52`); **shadow seizure at ≥ 85** — the Junge acts without leave and
  the darkness drops **25–50** (`:40,55–56`).
- The **Psychiatrist** treats once per training cycle, **d6 + 3** darkness, for at most **4 sessions**
  (`JUNGEN_PSYCHIATRIST_MAX_SESSIONS = 4`); after that the root "cannot be reached"
  (`doctrine/atlantis-jungen.md:112–120`).
- **Gang:** up to **4** other enrolled Jungen (`JUNGEN_MAX_GANG = 4`); a Junge cannot join two gangs.
- **Graduation today is four training cycles** (`jungenGraduationReady`, `jungenEngine.ts:126–129,
  211–228`); the four mind rites are **carried on the record and not yet the gate** ("will be
  required by the rites lane", `:231–233`). The statute must not claim the rites gate graduation
  until the engine does. The graduation purse mirrors the Mädchen's: **+30 DA, +5 glory** (:35–36).
- Vice, torture, interrogation, splicing are existing engines; a statute naming them must use the
  mechanics' names and numbers, not new ones.

### 3.3 Zersetzung

**In the corpus already:** §2.10 (the council), §7.1 / §7.3 / §7.8 (hostile words, the Murus, hostile
synonymy), §8.6–§8.7 (the ledger the ruined target reaches), §9.6 (confession and absolution), §M.3
(protective obfuscation), §0.1 / §0.4 (mandate), §9.2 (barbarian/external). The five doctrinal
grounds and the maxim *Exemplum sine cruore* are the doctrine's own existing language
(`doctrine/zersetzung-and-propaganda.md:4,19–24`) — reuse them; do not invent a sixth ground.

**In the mechanics:** eleven techniques (`ZERSETZUNG_TECHNIQUES`, `doctrine/zersetzung-and-propaganda.md:26–41`),
each priced (45–95 DA) with its own doctrine frame (e.g. Character Assassination 90 DA, *Fama deleta,
homo deletus*; Simple Sabotage 45 DA, *Sabotagium simplex*); each strike **+3 Shadow** and a
*Zersetzer* deed of **−16** weight; **one rival-faction strike per cycle**; log capped at **40**.
Zersetzung is gated to the **Custos Umbrae** or **Speculator Civitatis** (Imperator always), and its
surfaces stage-gate at *hegemon*. A target's psyche reaching 0 sends them to the **Asylum** — that
collision with §9 is C3.

### 3.4 Propaganda (*Vox Atlantis* — the Panopticon — the domestic broadcast)

**In the corpus already:** §M.3 (the only lawful place for obfuscation: "for the protection of the
Imperium or its entities, not for injustice or deception"), §0.1 / §0.5, §0.6 / §7.4 (foreign codes
are null — our propaganda is not a foreign construct), §2.12 *Concilium Revelationis* (the council
that manages doctrinal disclosures and enforces contamination immunity — the natural seat of the
broadcast), §7.1/§7.8, §10.1. **The corpus does not have §M.11 (*Law of Dual Ethics*)**; the
internal/external distinction the docs draw from §M.11 must be grounded in §M.3 + §7.4/§7.1, or
§M.11 must be imported (§1.5).

**In the mechanics:** eight techniques (`PROPAGANDA_TECHNIQUES`): White 60, Gray 90, Black 130,
Deepfake Persona 160, Rumor Campaign 80, Cultural Subversion 140, Active Measures 150, Memetic
Warfare 170 DA — truthful, source-obscured, forged/false-flag. Each domestic broadcast moves
**Dominance** and **State Control** by its kind (white +5/+2; gray, subversion +3/+4; rumor +2/+5;
black, deepfake, active measures, memetic +2/+6) and writes a **belief vector** (trust / fear /
resentment) folded into public mood. Black and deepfake add **+5 Shadow, +3 Tyranny**; every
broadcast a *Propagandist* deed of −10. **State Control 0–100**; the *Speculator Civitatis*
passively adds **+5 per cycle**. *Vox Atlantis* and *the Panopticon* are names from the docs, not
from the prompt — gloss them on first use.

### 3.5 Eugenics (*Magister Generis* — Bureau of Heredity — phrenology — gene-vat — the Faith)

**In the corpus already:** **§1.2 *Edictum Stirpis Abolendae*** ("Stirps corrupta tota cadenda") and
**§1.3 *Iussum Exsecationis*** ("Sine prole, sine periculo") — the two *Principia* the eugenics doc
quotes (lines 3–4); §1.15 (successor appointment); §0.1/§0.4; **§7.4** (foreign captives have no
foreign legal shield, so their blood is raw clay); **§8.2** (lineage-extinction safeguards —
**inactive unless explicitly activated**); §8.6 / §M.5 (ethical debt; stewardship); §1.13–1.14
(co-approval of punitive outcomes). The eugenics doc's **"§1.8 Disciplina"**, **§4.7**, and
**§16.1** are **not canonical** (C5).

**In the mechanics:** *Magister Generis* (Eugenicist office, **Rank 5**; prerequisites `legifer`,
Dominance ≥ 42, 2 Laws, 2 Operations; privileges: assess phrenology, experiment on genetics, prefer
foreign stock); **Bureau of Heredity**; **phrenology** from the sum of six stats
(`MGT+AGI+INT+CHA+CUN+RES`, excluding `LCK`): **< 30 Feeble, 30–39 Common, 40–49 Promising, 50–59
Superior, ≥ 60 Exemplar**; **gene-vat** `experimentGenetics`: **80 DA + 20 Energy**, **+3 Aether per
cycle** upkeep while the programme is active, tier cap **3**, mutation risk; the **splice practice**
is 60 DA + 15 Energy. **The Faith of *Divus Atlantis*** is the Throne's own cult (`religionEngine.ts`):
Declare State Religion 500 DA at ≥ 85% Dominance; Spread the Faith 90 DA; Deify the Imperator
1,000 DA + 120 Aether Cores at ≥ 50 Faith; Proclaim *Divus Atlantis* 3,000 DA + 200 Aether Cores at
≥ 80 Faith with all ten nations held. It is grounded in §0.1/§0.5/§2.10 — **not** a foreign religion
(§7.4), and it must not be written as an external authority above the Imperator (§0.5).
**Unterkind** branding (`sentenceUnfitToOrphanage`) is the eugenics programme's existing sentence on
children and the source of the Mädchen's first opponents — reuse it, do not invent a new disposal.

---

## 4. Conflict register — the five most likely collisions, and the rule for each

### C1 — Does a school's law override §8.5, and do "voluntary" Codex Morum chapters bind?
**Collision.** The draft will want the school's Codex Morum chapter to *oblige* pupils, and may speak
of "the school's law" as if it stood above the constitutional clauses. But §M.7 says the Codex is
*voluntary*, subordinate to Lex Atlantis "particularly §8.5"; the Preamble says "without necessitating
formal legal intervention"; §0.10 names the Codex Morum among codices that "must not be referenced,
linked, or called from within any sovereign Atlantis instance"; and §8.5 tolerates dissent only
"within the boundaries set by Lex Deliberationis Futuri (§8.1)".
**Rule.** Binding obligations go in the **Lex volumes**, never in the Codex Morum. Codex Morum
chapters are hortatory; they bind by conscience, and the **only** sanction is §M.8: the Concilium
Ethicorum assesses and *recommends* (negative ethical points or `_Schuld`), subject to Imperator
approval, entered as ethical debt under §8.6. **No school law can override §8.5 or any other
constitutional clause**; if a school regulation conflicts with Lex, Lex prevails (§M.7) and the
regulation is void. Write the school as an organ exercising the Imperator's mandate *within* §8.5's
boundaries, not as a rival legislator.

### C2 — Deferred/conditional safeguards vs. new eugenics and lineage law
**Collision.** The eugenics text will lean on §1.2/§1.3; §8.2 says the safeguards around lineage
extinction, sterilization, and extermination "shall remain inactive unless explicitly activated by
the Imperator or upon ratification of distributed governance"; §8.3's appeal is deferred; §8.4's
co-review is conditional on §8.1; and the *Declaratio Implementationis Dilatae* (690–704) registers
the ethical review of **Volumen 1** itself as *conditionally binding*, taking effect only on
multi-council governance checks or explicit constitutional amendment. By drafting eugenics as
though the safeguards were active, or as though they had been repealed, the text would silently
amend §§8.1–8.4 and the Declaratio.
**Rule.** Do not assert or imply that §8.2's safeguards are active, repealed, or overridden. Leave
§§8.1–8.4 and the Declaratio untouched and uncited for activation. Ground the eugenics programme and
the school statutes in **§0.1 / §0.4** (the Imperator's will and prerogative) and let §1.2/§1.3
stand as they are. Do not create *rights* for pupils or parents — a new right collides with the
deferral architecture; frame everything as **duties** and as **immunities the Throne grants**. If
the Legifer wants the safeguards activated, that is a separate Imperator act, not a codification.

### C3 — The criminal-law monopoly: §9 does not belong to the schools
**Collision.** The mechanics say the Mädchen may execute citizens, pets, and her own family once
her bloodlust is high enough, the Jungen may torture and splice a prisoner, and Zersetzung sends
citizens to the Asylum. But §9.1 makes the **Imperator the sole magistrate** with power to impose,
review, or revoke imprisonment; §9.4 requires the Imperator's capture order; §9.7 grants procedural
rights to every accused except in treason (§9.1–§9.2). A statute that calls the school's acts
"sentences" and gives the school the power to sentence would contradict Vol. IX.
**Rule.** Keep the two jurisdictions apart. **Domus discipline** over heirs is the household's own
(Vol. 1, §1.13–§1.14, §0.1). Acts against citizens, slaves, prisoners, and officials are the
exercise of an **existing office or the Imperator's warrant** (§0.1/§0.4/§2.10) — never a new
judicial power of the school — and must not deny §9.7 or purport to amend §9.4. Where the mechanics
say "anyone is fair game," the statute says "under the Imperator's warrant." In conflict, **Vol. IX
governs the criminal process; the school rule governs only the school.** Do not use the word
"acquitted" or "trial" for a rite the school conducts.

### C4 — Truth and hostile semantics: §M.3 / §7.1 / §7.8 against codified Zersetzung and propaganda
**Collision.** §M.3 forbids weaponising truth to cause harm and permits obfuscation only "for the
protection of the Imperium or its entities." §7.1 makes language that "weaponizes ambiguity,
inversion, or misdirection against the Imperium" a hostile incursion, and §7.8 makes benign terms
repurposed as attack vectors hostile. Yet the state's own Zersetzung does exactly this — forged
letters, planted falsehoods, impersonation — and the domestic broadcast includes black propaganda,
deepfakes, and memetic warfare. §7.5 adds that the Murus's rights are "not subject to Imperator
override during active threat scenarios," which sits uneasily with §0.5.
**Rule.** Codify Zersetzung and propaganda under **§M.3's exception** ("for the protection of the
Imperium") and **§0.1/§2.10**, and say so: the state's ambiguity is *lawful* because the Imperator
authorises it. Do not call domestic falsehood "truth"; call it what the corpus calls it —
obfuscation, propaganda, *Zersetzung*. Distinguish lawful imperial ambiguity from hostile semantics
(§7.1, §7.8) by **the authority that issues it**: the Imperator, or an office acting under the
Imperator's warrant; anything else is hostile. Leave §7.5 untouched. Foreign propaganda is not a
foreign legal construct (§7.4) — say so, so it does not appear as *Ius Barbarorum*.

### C5 — Citation and number integrity: the code-only corpus, and stale docs
**Collision.** The docs and engines already cite §§4.7, 9.10, 9.11, 10.8, 2.13–2.16, Vols XI–XIX,
§A.10, §§M.10–M.11, §14.3, §16.1, §17.1, §18.1, "§1.8 Disciplina", "§2.10 Memoranda on Asymmetric
Personnel" — **none of which is in the 843-line file**. A Legifer who copies citations from the docs
will plant phantom references. Two live number conflicts: `doctrine/madchen-first-blood-to-knife.md:21`
says later arena wins add **+8** bloodlust, while the engine (`madchenOperations.ts:215`, with
`MADCHEN_VICTORY_SATIATION = 8`) **subtracts** 8 and `doctrine/madchen-blood-rites.md:56` agrees with the
engine; and the Jungen graduate on **four training cycles** (`jungenEngine.ts:126–129`), while the
Mädchen graduate on **one discipline at 4 + four bloods** (`madchenTraining.ts:108`).
**Rule.** The canonical file at sha256 `0f45475a…` is the **sole** authority for cited clauses.
Every `§` in the new text must resolve in it. No new numbers; every number must be the engine's, not
a doc's. Where docs disagree, **the engine wins** — and the seat must name the stale doc rather than
quietly copy it. Anything the Legifer needs from the extended corpus must be **imported in the same
amendment** and flagged for a second review, not cited as if already canon.

---

## 5. What I expect the consolidated draft to contain (so it is not rejected on sight)

1. `01-legifer-v1.md` (the consolidated text) with the **proposed insertion blocks verbatim**,
   each marked with its anchor (after line 657 / after line 843) and its number (Vol. XX+; §M.12+).
2. A clause-by-clause **source table**: each new clause → the canonical precedent(s) it reuses → the
   engine constant(s)/doc line(s) that establish its numbers.
3. An explicit statement that §§M.1–M.9, §§A.1–A.9, §0, §9999, and every existing line are untouched.
4. An explicit treatment of each of C1–C5 (even if the answer is "no conflict here, because …").

## 6. REVIEW CHECKLIST for the consolidated draft

**A. Placement & numbering**
- [ ] A1. New Lex volumes sit between line 657 (`---`) and line 659 (`## Volumen 9999`), with `---`
  separators, and use **Vol. XX+** (never XI–XIX). Vol. 9999 is still the last volume.
- [ ] A2. New Codex Morum chapters are appended after §M.9 (after line 843) and start at **§M.12**
  (not M.10/M.11). Preamble and M.1–M.9 untouched.
- [ ] A3. No §A additions; no edits to §0, §9999, the Declaratio, or any existing clause.
- [ ] A4. Existing lines are byte-identical in the diff; there is no renumbering anywhere.

**B. Form & voice**
- [ ] B1. Every volume heading is `## Volumen N – Latin` + italic English gloss; every clause is
  `### §X.Y – Latin title` + `**English title**`.
- [ ] B2. Every clause has a `*Principium:* "…."` line immediately after the English title and
  before `**Law:**`, with **exactly two trailing spaces**; the maxim is Latin, ends with a period
  inside straight quotes.
- [ ] B3. Law text is third-person deontic (`shall`/`must`/`may`), no first person, no meta
  commentary, no dates, no "Wave", no file paths.
- [ ] B4. Latin terms italic; `**Law:**` and defined terms bold; lists are numbered/bulleted; no
  tables; no emoji; no headings inside a clause.
- [ ] B5. Cross-references are `§X.Y` / `§§X.Y–X.Z` and every one resolves inside the 843-line file.
- [ ] B6. **Names (Imperator's correction, 2026-12-25):** every new clause uses the proper names
  **Mädchen** and **Jungen** (singular **Junge**) with diacritics, and never any colloquial
  English alternative. Sex is stated by the proper name or by *female*/*male* ("a female heir",
  "a male heir"), never by a generic English noun.

**C. Citation integrity (C5)**
- [ ] C1. No citation to §4.7, §9.10, §9.11, §10.8, §2.13–§2.16, Vols XI–XIX, §A.10, §§M.10–M.11,
  §14.3, §16.1, §17.1, §18.1, "§1.8 Disciplina", "§2.10 Memoranda…" unless imported in this same
  amendment and separately reviewed.
- [ ] C2. The source table names the canonical clause and the engine line for every numeric claim.

**D. Faithfulness to mechanics**
- [ ] D1. Every number is exact and is the engine's: 14 / 16; 22 and −8; tiers 0/25/50/75/95;
  rampage 90; heat lock 80 and −8/cycle; discipline max 4; bloods 1–4; keeper 1–5, quality ≥ 3,
  drain 10; execution 30/45/60 and 25/35/80 DA; darkness +18/+12/+15/+20, seizure 85, drop 25–50,
  psychiatrist d6+3 and 4 sessions, gang 4; phrenology 30/40/50/60; gene-vat 80 DA + 20 Energy,
  +3 Aether/cycle, tier cap 3; propaganda 60/90/130/160/80/140/150/170; Zersetzung 45–95; and none
  besides.
- [ ] D2. Graduation is stated correctly per school: Mädchen = one discipline at 4 **and** four
  bloods; Jungen = four training cycles (rites recorded, not yet the gate).
- [ ] D3. The stale "+8 later wins" is not copied; the engine's −8 satiation is used.
- [ ] D4. No mechanic is invented — no new rank, office, council, rite, title, or penalty.

**E. Precedence (C1–C4)**
- [ ] E1. Binding rules are in the Lex volumes; Codex Morum chapters are voluntary, sanction only via
  §M.8/§8.6 with Imperator approval. No school law claims to override §8.5 or Lex.
- [ ] E2. §8.1–§8.4 and the Declaratio are neither activated nor repealed; eugenics rests on
  §0.1/§0.4 and §1.2/§1.3 as they stand; pupils have duties, not new rights.
- [ ] E3. School "sentences" do not usurp §9.1/§9.4/§9.7; acts against citizens/prisoners are under
  the Imperator's warrant; Vol. IX governs the criminal process.
- [ ] E4. Zersetzung/propaganda are grounded in §M.3's exception and §0.1/§2.10; lawful ambiguity is
  distinguished from hostile semantics (§7.1/§7.8) by authority; §7.5 untouched; foreign
  propaganda is not *Ius Barbarorum*.

**F. Agreement**
- [ ] F1. All five seats have seen the same consolidated text; the Zersetzung officer, propagandist,
  psychiatrist, and eugenicist have each returned `agree`; no seat is `agree` on a different draft.
- [ ] F2. The final diff adds only the agreed blocks and changes nothing else.
- [ ] F3. The canonical file's sha256 after the Lead's application is recorded, and the only change
  is the inserted blocks.

**My verdict rule:** any failed A, C, or E item is a **blocker** (needs_revision). A failed B or D
item is a **blocker** if it changes legal effect, otherwise a required correction before agreement.
I will not return `agree` to a draft I have not seen in final form, and I will not approve my own
proposed wording — the Legifer owns the text; this seat owns the standard.
