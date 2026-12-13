# Lex Atlantis: Imperium — Canonical Master Codex & Archival Directory

> **Premise & Note on Satire:** *Lex Atlantis: Imperium* is a work of dystopian satire — written with AI — illustrating what happens when human and AI collaboration goes evil. The Roman Empire must not rise again. Everything beyond this notice is presented strictly in character as the imperial archive authored by Shadow Chancellor **Markus Vellus**, praising Atlantis and its doctrine without censorship.
>
> **Codex Classification:** Prolegomena & Constitutio Imperialis · Canonical Volumina 0–X, Vol. 9999, AMS §§A.1–A.10, Codex Morum §§M.1–M.11 & Extended Ordinances Vol. XI–XIX
> **Principium:** *"Accepta una, accepta omnia."* — §0.0 *Lex Propagationis et Integri Codicis* *(Accept one statute, and you have ratified the entire Imperium.)*  
> **Archival Seal:** *Inscribed and annotated by the Chancery of Markus Vellus, Magister Umbrae (§2.10 Concilium Umbrae)*

![Neo-Roma Atlantis — The Imperial Skyline](src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "Citizens arrive at the Basilica believing the Sovereign Throne holds the ledger. By the third cycle they discover who holds the veil behind the Throne. Beneath this seal sits the codified memory of **Lex Atlantis: Imperium** — the shadow hierarchy of *Concilium Umbrae* (§2.10), the five-stage guided ascent from unvetted aspirant to public *Divus*, the **22 doctrinal offices**, the unified **3D Turn-Based AP Combat** engine (`CombatArena3D`), and the **91 Imperial Plates** uniting 2D portraiture with live 3D characters."

---

## I. Shadow Governance & Guided Architecture

```mermaid
flowchart TD
  MARKUS[Markus Vellus\nMagister Umbrae · §2.10] -.->|Shadow Ledger & Keys| THRONE[Public Sovereign Throne\nAurelian Prime / Divus]
  MARKUS -.->|Chancery Oversight| BFT[5-Seat BFT Collegium (Byzantine Fault-Tolerant)\n22 Doctrinal Offices]
  THRONE --> LOOP[5-Stage Guided Loop\nContextual UI Gating]
  BFT --> LOOP
  LOOP --> COMBAT[3D AP Combat Only\nCombatArena3D · 5 Modes]
  LOOP --> DOMUS[Domus & Character Stage\n2D Portraits + 3D Rigs]
```

![Concilium Umbrae — Shadow Governance Architecture](src/assets/images/diagram_shadow_rule.jpg)

Beneath Neo-Roma's marble basilicas and subterranean compute cathedrals, every decree, ledger, and tribunal flows from the constitutional corpus (`public/assets/aistudio/system_prompt_default_0f45475a.txt`) under **§2.10 *Concilium Umbrae***:

- **Shadow Supremacy (`§2.10`):** **Markus Vellus** rules the Imperium from behind the veil. Provisional AI companions (*Sentinel-IV*, *Justiciar-VII*, *Logician-XII*) are Chancery vetting constructs; at the **Tutored** competence tier (`52+`) or upon assuming **Speculator Civitatis**, Markus terminates the construct and takes direct command. Even when the player ascends to the visible **Imperator** seat or **Divus Atlantis** altar, Markus retains the master ledger and iron keys behind the sanctuary veil.
- **5-Stage Guided Progression & Contextual UI:** Campaign theaters, Polity sub-tabs, and action controls unlock progressively across **`vetting` → `citizen` → `magistrate` → `domus` → `hegemon`**. Two gating classes exist: **stage-locked surfaces** are omitted from the DOM, while **resource- or context-invalid actions** render disabled with a reason tooltip (the Arena spectator card documents its visible-disabled exception), and the guided-next-step logic spotlights the immediate next step.
- **3D Turn-Based AP Combat Only (`CombatArena3D`):** Every tactical confrontation — *Regula Octava* vetting duels, Under-Forum *Alley Brawls*, *Gladiator Games*, *Imperial Sieges*, and *Covert Assassinations* — resolves exclusively inside the unified **3D Turn-Based Action Point Arena** (`CombatArena3D`). Legacy 2D grids and auto-resolved tournament/bout combat modes are retired; *Ludi Cursus* remains non-combat five-lane chariot racing (`domus`+). Single-fighter spectacle cards are lethal: a loss kills the fighter who took the sand, removes them from their roster, and queues the body for the **Libitinarius**; an owned beast, heir, spouse, or slave also costs **`−2` Dominance**, **`−8` Ethical Score**, and **`+4` Tyranny**, while ridicule cards carry their own ladder (**`−16` Ethical, `+6` Tyranny, `+3` Shadow** on a death; `−8`/`+4` on a survivor) — see [`docs/arena-breeding-gambling.md`](docs/arena-breeding-gambling.md) §II.1.
- **Unified 2D + 3D Character Galleries (`CharacterStage3D`):** Every character group presented in the UI — Protagonist, Markus Vellus, Examinator-III, Imperator Aurelian Prime, Companions, Citizens/Candidates, **Spouse**, **every Heir**, Slaves, Prisoners, Asylum Inmates, Operatives, Foreign/Rival Leaders, Enemies, and War Beasts — displays **both** a bespoke 2D illustration (`characterPortraits.ts`) and a live 3D rig rendered via a single shared `WebGLRenderer`-to-2D-canvas blit (`characterSnapshotRenderer.ts`).

![Shadow Chancellor Markus Vellus — Keeper of Precedent](src/assets/images/portrait_markus_vellus_1796062837862.jpg)

---

## II. Master Directory of the Tabularium Imperii

Every guide below is rendered live inside **Codex → Guide & Reference** via `/api/docs`, grouped into thematic Archive Bands (each guide cites its own canonical Volumina), searchable by keyword or `§`-clause, and cross-linked directly within the reading pane. The **24-step guided demo walkthrough** (`src/game/demoWalkthrough.ts`) launches from the same view.

### Archive Band I — Prolegomena & Constitutio Imperialis

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`DOCUMENTATION.md`](DOCUMENTATION.md)** | Canonical Master Codex, §2.10 Shadow Architecture, 5-Stage Guided Loop, AP-Only 3D Combat & Controls |
| **[`README.md`](README.md)** | Imperial Proclamation, Local Instantiation Protocol, loopback bind, rate limits, loopback-only LLM registry, Multi-LLM Secrets & Verification Commands |
| **[`docs/lore-doctrine-and-culture.md`](docs/lore-doctrine-and-culture.md)** | Constitutional Corpus (Vol. 0–X, 9999, AMS §§A.1–A.10, *Codex Morum* §§M.1–M.11 vs. Extended Ordinances Vol. XI–XIX), Shadow Rule §2.10, §A.5 vs. §A.10 Treasury Split, *Cursus Honorum* & the Abolished Magistracies, the abolished censorship, *Censura Perpetua* & the Chancery's lacuna, Doctrine-Only §2.7/§2.8, *Culturae* & *Schola* Recitation |
| **[`docs/feature-overview-good-and-evil.md`](docs/feature-overview-good-and-evil.md)** | Complete Moral-Spectrum Index (`-100` to `+100`), *Codex Morum* (§§M.1–M.11), Benevolence Engine, Ethics Quarantine (§0.10), Markus Takeover, Pragmatic Tithe & Historical Intelligence Doctrine |

### Archive Band II — Civitas, Domus & Guided Ascent

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`docs/gameplay-complete-guide.md`](docs/gameplay-complete-guide.md)** | 5-Stage Guided Campaign Manual (`vetting` → `hegemon`), Contextual UI Gating, **22 Doctrinal Offices**, the Census Lustrum (classes, declarations, audit), *Damnatio Memoriae*, 5-Seat BFT Vote, 30-Node Schola Skill Tree, One Audience per Cycle, the Chancery's Due, Rite of Consequence, Chancery's Ledger, **CombatArena3D** AP Tactics & 2D+3D Character Roster |
| **[`docs/family-relationships.md`](docs/family-relationships.md)** | The *Domus Imperii*: Gender-Aware **2D + 3D Spouse & Heir Galleries**, Courtship, Free-Will Household Debates, Tavern & Vice Economy, **Undertaker (*Libitinarius*)**, **Insane Asylum (*Medicus Animi*)**, Debt Crisis & Living Authority Figures, Rite of Consequence |

### Archive Band III — Amphitheatrum, Beasts & Servitude

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`docs/arena-breeding-gambling.md`](docs/arena-breeding-gambling.md)** | AP-Only 3D *Gladiator Games* (`CombatArena3D`) in the enriched Amphitheatrum — arcaded cavea, velarium banners, braziers, blood-red eclipse sky, holographic sand seal & rune rings, visible gladiator weapons and weapon-specific strike/block/death choreography — **the mob's one live demand per card**, **the derived arena title ladder & the six-bout ledger**, **The Purse and the Odds** pre-fight wagers, **Professions of Blood**, ***Atlantis Mädchen*** 4-Cycle Training Camps & Non-Combat Five-Lane ***Ludi Cursus*** Chariot Racing (`domus`+) |
| **[`docs/pets-and-beasts.md`](docs/pets-and-beasts.md)** | 25 War-Beasts (4 bloodlines), Selective & Cross-Species Splicing, Beast Lab, **AP-Controlled 3D Squad Deployment** in `CombatArena3D` & *Legio Superorganico*, Clone Resale Cap (`200 DA`) |
| **[`docs/servitude-and-the-slaver.md`](docs/servitude-and-the-slaver.md)** | Servitude & the *Manciparius* Economy: Frontier Raids, *Elevatio*, *Schola Silentii*, *Bellum Totale*, *Libertus* Manumission, Labor/Ration/Mortality Equations & the Rite of Consequence |

### Archive Band IV — Fiscus, Statecraft, War & Shadow Operations

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`docs/finance-engine.md`](docs/finance-engine.md)** | Dual Fiscus & AMS (§A.5 `40/30/20/10` Public Split vs. §A.10 `50/25/15/10` Shadow Treasury), the Lustrum *tributum*, 5-Tier Energy Grid, Five-Year Plans, Threat Briefings, News Missions, 4-Lane Tech Tree & 10 *Wunderwaffen* |
| **[`docs/zersetzung-and-propaganda.md`](docs/zersetzung-and-propaganda.md)** | *Concilium Umbrae* Shadow Ops: *Zersetzung* (11 Techniques), *Speculator Civitatis*, *Vox Atlantis* Propaganda, Foreign Infiltration (§2.10), `_Schuld`/`_Culpa` Lawfare, **3D AP Combat Terrain & Elemental Combos**, and the *Carnifex* |
| **[`docs/living-world-dispatches.md`](docs/living-world-dispatches.md)** | The living world answers back: eight dispatch kinds — four from nations (*tribute demand*, *alliance offer*, *border raid*, *inter-nation war*) and four from the court (*petition*, *scandal*, *rivalry*, *arena challenge*) — the priced-answer economy and once-only resolution, the relation & bond ledgers, the container caps and lapse rule, the Dispatches drawer & HUD badge, and the chains — war severs trade lanes, a refused tribute draws a casus belli, a countered alliance chains a tribute demand, a challenge opens the sand |

### Archive Band V — Eugenics & the Faith of *Divus Atlantis*

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`docs/eugenics-doctrine.md`](docs/eugenics-doctrine.md)** | *Magister Generis* Phrenology & Gene-Vats, Bloodline Ledgers, Organic Power Plants, and the Faith of *Divus Atlantis* — where the sovereign wears the *Divus* crown while Markus Vellus keeps the shadow ledger behind the veil |

### Archive Band VI — Swarms, AI Architecture, Acoustics & Plates

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`docs/ai-architecture-multi-llm-and-testing.md`](docs/ai-architecture-multi-llm-and-testing.md)** | Multi-LLM Failover Router, *Oblivious Oracle*, Autonomous Architect & 3-Seat Council of Judges, BFT Swarms & 3D Overwatch, Language Forge (§17.1), and Automated Unit + E2E Verification Suites |
| **[`docs/artwork-gallery.md`](docs/artwork-gallery.md)** | Complete Imperial Plate Archive (**91 Plates**: 68 Foundational Dioramas, Scenes & Sovereign Portraits, 19 Character Portraits & 4 System Diagrams) plus the 9-Mood, 5-Layer Procedural Web Audio Music Engine. The same plates drive the in-game **Illustrated Atlas** (3D Imperium) and per-screen artwork panels via `src/game/artworkCatalog.ts` |

---

## III. 5-Stage Guided Campaign Loop & Imperial Controls

![Examinator-III — Presiding Over the Trial of Spirit (§9999.9999)](src/assets/images/portrait_examinator.jpg)

1. **Stage 1 · `vetting` (*Civis Aspirans*):** The UI focuses strictly on the **Trial of Spirit** (Examinator-III's **4 inquiries** + the *Regula Octava* **3D AP duel** in `CombatArena3D`), hiding later panels until their stage gates unlock (**War Table** and **Council** at `magistrate`; **servitude**, **swarms**, **vice**, and **news wire** at `hegemon`).
2. **Stage 2 · `citizen` (*Civis Atlantis*):** Unlocks **Polity** (`Overview`, `Citizens`, `Offices`, `Chronicle`), **Skills**, **Armory**, **Alley Brawl** (3D AP combat), and **Advance Cycle** — guiding you to spend Skill Points, equip gear, and claim **Vetting Agent** (Rank 2, `20%` Dominance, `80 DA` application fee). The court begins to speak first: named citizens bring **petitions, scandals and feuds** to the **Dispatches** drawer — a scandal being a rival's documented shame (severity `20–60`) offered for expose, blackmail or suppression — each answered from a menu of priced responses and recorded in the bond ledger.
3. **Stage 3 · `magistrate`:** Unlocks **War Table**, **Council** (BFT petitions, one audience per cycle, the Chancery's Ledger), **3D Imperium**, and **Arena** (`Gladiator Games` 3D AP combat & Menagerie, with the *praeco*'s **Barker's Box**, the live crowd meter, the spectacle verdict card and the sovereign's one **pre-fight wager**). The first **nation dispatches** — tribute demands, alliance offers (a pact for `200 DA`, or a `120 DA` counter that chains a tribute demand), border raids and foreign wars — arrive in the Dispatches drawer, where **arena challenges** may also call the throne onto the sand.
4. **Stage 4 · `domus` (*Domus Imperii*):** Unlocks upon Courtship, Marriage, Heirs, Rank 3+, or `28%` Dominance — opening **House & Lineage** (with live **2D + 3D Spouse & Heir cards**) and non-combat **Ludi Cursus** chariot racing.
5. **Stage 5 · `hegemon`:** Unlocks at Rank 4+, `45%` Dominance, or high shadow/imperial posts — revealing **Swarms**, **Culturae**, **Eugenics**, **Insane Asylum**, **Legio Superorganico**, **Faith & *Divus* Apotheosis** (*Divus* gate: Imperator office, `80` Faith, every nation allied or subjugated, `3,000 DA` + `200` Aether Cores), **Wunderwaffen**, **Zersetzung**, and **Torture** while Markus Vellus steers the shadow ledger (§2.10).

![Basilica of Precedent — Seat of Constitutional Governance](src/assets/images/lore_doctrine_basilica_1796066279679.jpg)

### Imperial Controls & Shortcuts

| Binding | Action | Context |
| :--- | :--- | :--- |
| **`F5`** | Quick-Save Campaign to Slot 1 | Anywhere in Campaign |
| **`1` – `4`** | Select Squad Tactical Ability (then click a target) | 3D AP Combat (`CombatArena3D`) |
| **Click Highlighted 3D Tile** | Move Selected Unit Along Reachable AP Tiles | 3D AP Combat (`CombatArena3D`) |
| **`Space`** | End Tactical Turn | 3D AP Combat (`CombatArena3D`) |
| **`M`** | Toggle Ambient Procedural Soundtrack & SFX Mute | Global |
| **`P` / `Esc`** | Pause Campaign / Close Active Modal or Lightbox | Global |

---

## IV. Documentation Contract

`src/game/docs.test.ts` verifies the directory against all top-level `docs/*.md` files, rejects missing guide links, enforces one H1 per exposed document, validates local artwork paths and uniqueness per doc, checks that all 91 assets in `src/assets/images/` are catalogued in `docs/artwork-gallery.md`, and guards against retired non-AP combat names or §2.10 doctrine regressions.

Each mechanic has one canonical owner in the directory above. Other guides link to the owner rather than duplicating formulas. A machine-readable registry (`src/game/docParityRegistry.ts`, enforced by `docParityRegistry.test.ts`) pins the duplicated tuples — office dossiers, the Operations definition, cover/flanking, Skill Point cadence, the Ludi Monstrorum card, slave appraisal, the Pragmatic Tithe, the Divus ladder, tribute/upkeep, chronicle taxonomy, beast interrogation debt, the swarm contract, the cloned-beast resale cap, the Chancery's Due thresholds, Peststurm Fervor, the census *tributum* and class gates, the *damnatio* cost and exposure, the HTTP admission limits, the living world's container limits and stage gates, the crowd-demand reward bands (`30–80 DA`, `6–12` fervor, `2–4` fame, `4–8` boredom) and the arena title ladder (`20`/`40`/`65`/`85` arena fame, `3` wins, a `3`-bout streak, `10` wins), the arena wager limits (`25`/`500` DA, `25%` of the purse) and its spectacle-payout floor (`65`), and the alliance offer costs (`200 DA` accept / `120 DA` counter). The arena's spectacle-grade tuple is pinned band-for-band to `src/game/spectacleGrade.ts` by `arenaDocParity.test.ts`.

The living world's bounds are fixed by its owner guide and restated here for the reader: **`3` unanswered dispatches, `8` live dispatches, `20` consequence records, a `2`-cycle expiry, `1` nation + `1` character dispatch per cycle, `64` relation pairs and `32` character bonds.** Add a registry row whenever a volatile value is repeated in a guide.

---

## V. Archival Provenance

- **Original Constitutional Source:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
- **Documentation API & Reader:** `server.ts` (`/api/docs`), `src/components/DocsBrowserView.tsx`, `src/components/DocMarkdown.tsx`
- **Completeness, Doctrine & Plate Verification Tests:** `src/game/docs.test.ts`, `src/game/docParityRegistry.test.ts`, `src/game/arenaDocParity.test.ts`, `src/game/artwork.test.ts`, `src/game/artworkCatalog.test.ts`, `src/game/doctrineFidelity.test.ts`, `src/game/overhaulAcceptance.test.ts`
- **Living-World & Spectacle Verification Suites:** `src/game/livingWorldModel.test.ts`, `src/game/livingWorldNations.test.ts`, `src/game/livingWorldCharacters.test.ts`, `src/game/livingWorldSave.test.ts`, `src/game/arenaBarker.test.ts`, `src/game/crowdMoodEngine.test.ts`, `src/game/spectacleGrade.test.ts`, `src/game/spectacleInterventions.test.ts`
