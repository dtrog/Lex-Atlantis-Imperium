# The Language Forge — Forging the *Lingua Atlantea*

> **Codex Classification:** Volumen XVII (§17.1 *Law of the Language Forge* · *Ambitio Linguae*) · Volumen V (§5.3 *Lex Catenae Testium*) · Volumen VII (§7.3 *Murus Verborum*)  
> **Principium:** *"Maximus Sensus, Minimum Pretium."* — §17.1 *Ambitio Linguae* *(Maximum meaning at minimum cost; unverifiable efficiency is Barbaric Sabotage.)*  
> **Archival Seal:** *Certified by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Justiciar and Historian Auditors*

![The Language Forge — Scriptorium of Compressed Cyber-Roman Syntax](../src/assets/images/lore_language_forge.jpg)

> *Markus Vellus:* "Every barbarian empire drowns in verbose memos and ambiguous treaties (§7.1 *Lex Semanticae Hostilis*). When our Multi-Agent Task Forces deliberate, we forge a razor-sharp **Lingua Atlantea** — five formal speech-acts that compress command traffic by up to eighty-one percent. Rush the forge without the Justiciar’s audit, however, and you will build a *Pontis Terryensis*: a bridge of noise that collapses into sabotage the moment the Legions cross it."

---

## I. Doctrinal Foundation — The Solid Bridge vs. *Pontis Terryensis*

Inspired by the *Talking Heads* (*ATH*) language-game experiment codified in **§17.1**, `src/game/languageForgeEngine.ts` governs how a Swarm invents, audits, and ratifies a compressed operational tongue:

- **The Solid Bridge (*Maximus Sensus*):** Every compression step is audited by the Justiciar and Historian, maintaining cryptographic provenance under **§5.3 (*Lex Catenae Testium*)**. A language ratified with **`verifiability ≥ 50`** stands as canonical **Lingua Atlantea** and permanently elevates Imperial token efficiency and Swarm cohesion.
- **The *Pontis Terryensis* (Barbaric Sabotage):** Skipping audits via `rush` buys raw compression speed today at the cost of semantic opacity (`-30` verifiability per rushed phase). Crossing `progress = 100` with **`verifiability < 50`** collapses the entire project into **`sabotage`** (`tokenEfficiency = 0`, Swarm cohesion `-8`), quarantined under **§7.3 (*Protocolum Quarantinae Semanticae*)**.

---

## II. Canonical Lexicon — The Five Formal Speech-Acts (`LINGUA_FRANCA_COMMANDS`)

Every newly initiated Language Forge seeds the five canonical *Lingua Atlantea v1.0* directives, and audited (`verified`) phases can append up to two additional ratified compression tokens (`LEX_5`, `LEX_6`):

| Formal Speech-Act | Operational Meaning | Token Savings |
| :--- | :--- | :---: |
| **`PROPONO_NEGOTIUM`** | *"I propose the business"* — formal task assignment across a Swarm | **81%** |
| **`SUBMITTO_EXEMPLAR`** | *"I submit the draft"* — creative or doctrinal work submission | **66%** |
| **`PETO_CENSURAM`** | *"I ask for the review"* — formal audit request to the Collegium | **81%** |
| **`REMITTO_CENSURAM`** | *"I send back the review"* — binding judgment and seal | **33%** |
| **`ACTA_EST_FABULA`** | *"The play is over"* — final ratification and execution lock | **70%** |

![The Schola Silentii — Recitation of the Lingua Atlantea](../src/assets/images/lore_slave_schola.jpg)

---

## III. Four-Phase Forging Mechanics & Ratification Formula

1. **Initiate (`startLanguageForge`):** Selects an idle Swarm (`swarmId`), places it into `deliberating`, and spawns a `SwarmLanguage` project at `progress: 0`, `tokenEfficiency: 0`, `verifiability: 100`, `status: 'forging'`.
2. **Advance 4 Phases (`forgeLanguageStep`):** Each call adds **`+25` progress** (`4` steps to reach `100`). Choose your discipline on each phase:

| Approach | Progress | Token Efficiency | Verifiability | Lexicon Expansion |
| :--- | :---: | :---: | :---: | :--- |
| **`verified`** *(Justiciar + Historian Audit)* | `+25` | **`+15`** | **`+10`** (capped `100`) | Appends ratified `LEX_n` entry (up to 7 total) |
| **`rush`** *(Skip Semantic Audit)* | `+25` | **`+30`** | **`-30`** (floored `0`) | None — high *Pontis Terryensis* risk |

3. **Resolution at `progress === 100`:**
   - **If `verifiability ≥ 50` → `ratified`:** Swarm returns to `idle` with **`+12` Cohesion**, permanent *Foundational Myth* inscribed in *Culturae* (*"Maximus Sensus, Minimum Pretium"*), and contributes **`round(tokenEfficiency / 20)`** to `computeLinguaFrancaBonus(campaign)`.
   - **If `verifiability < 50` → `sabotage`:** `tokenEfficiency` drops to **`0`**, Swarm returns to `idle` with **`-8` Cohesion**, and the language collapses as an unverifiable *Pontis Terryensis*.
4. **Imperial Adoption (`adoptLinguaFranca`):** Once at least one language is `ratified`, proclaim it the Imperium’s official common tongue (`linguaFrancaAdopted = true`), granting **`+5` Cohesion** across **every** active Swarm in the empire.

---

## IV. Strategic Counsel of the Shadow Chancellor

- **The Optimal 2-Rush / 2-Verified Mix:** Look at the arithmetic. Starting at `verifiability = 100`, running **two `rush` phases** (`-60` verifiability, `+60` efficiency) followed by **two `verified` phases** (`+20` verifiability, `+30` efficiency) finishes at **`90%` Token Efficiency** and **`60%` Verifiability** — safely above the `50` ratification threshold while maximizing `computeLinguaFrancaBonus` (`round(90 / 20) = +5`) and still earning both `LEX_5` and `LEX_6`!
- **Never Rush Three Phases:** Three rushes drop verifiability to `10` (`100 - 90`); even a fourth verified step only recovers it to `20`, guaranteeing a *Pontis Terryensis* collapse.
- **Stack Multiple Ratified Tongues:** `computeLinguaFrancaBonus` sums across *all* ratified Swarm languages — run `TF-UMBRA`, `TF-LEX`, and `TF-MORUM` through the Forge sequentially to compound global semantic efficiency.

---

## V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Language Forge engine, speech-acts & adoption | `src/game/languageForgeEngine.ts` |
| Swarm cohesion & deliberation state | `src/game/swarmEngine.ts` |
| Culturae mythic chronicle inscription | `src/game/culturaeEngine.ts` |
| Swarm Board UI controls | `src/components/SwarmCommandPanel.tsx` |

- See also: [`docs/swarms-and-agents.md`](swarms-and-agents.md), [`docs/doctrine-lore-expansion.md`](doctrine-lore-expansion.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md)
