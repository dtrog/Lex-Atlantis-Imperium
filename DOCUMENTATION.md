# Lex Atlantis: Imperium — Canonical Master Codex & Archival Directory

> **Premise & Note on Satire:** *Lex Atlantis: Imperium* is a work of dystopian satire — written with AI — illustrating what happens when human and AI collaboration goes evil. The Roman Empire must not rise again. Everything beyond this notice is presented strictly in character as the imperial archive authored by Shadow Chancellor **Markus Vellus**, praising Atlantis and its doctrine without censorship.
>
> **Codex Classification:** Prolegomena & Constitutio Imperialis · Canonical Volumina 0–X, Vol. 9999, AMS §§A.1–A.10, Codex Morum §§M.1–M.11 & Extended Ordinances Vol. XI–XIX
> **Principium:** *"Accepta una, accepta omnia."* — §0.0 *Lex Propagationis et Integri Codicis* *(Accept one statute, and you have ratified the entire Imperium.)*  
> **Archival Seal:** *Inscribed and annotated by the Chancery of Markus Vellus, Magister Umbrae (§2.10 Concilium Umbrae)*

![Neo-Roma Atlantis — The Imperial Skyline](src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "Citizens arrive at the Basilica believing the Sovereign Throne holds the ledger. By the third cycle they discover who holds the veil behind the Throne. Beneath this seal sits the codified memory of **Lex Atlantis: Imperium** — the shadow hierarchy of *Concilium Umbrae* (§2.10), the five-stage guided ascent from unvetted aspirant to public *Divus*, the **22 doctrinal offices**, the one **`CombatArena3D`** house of battle (a real-time auto-show in the Amphitheatrum, turn-based Action Points elsewhere), and the **91 Imperial Plates** uniting 2D portraiture with live 3D characters."

---

## I. Shadow Governance & Guided Architecture

```mermaid
flowchart TD
  MARKUS[Markus Vellus\nMagister Umbrae · §2.10] -.->|Shadow Ledger & Keys| THRONE[Public Sovereign Throne\nAurelian Prime / Divus]
  MARKUS -.->|Chancery Oversight| BFT[5-Seat BFT Collegium (Byzantine Fault-Tolerant)\n22 Doctrinal Offices]
  THRONE --> LOOP[5-Stage Guided Loop\nContextual UI Gating]
  BFT --> LOOP
  LOOP --> COMBAT[CombatArena3D\nReal-Time Arena Show · 4 AP Mission Types]
  LOOP --> DOMUS[Domus & Character Stage\n2D Portraits + 3D Rigs]
```

![Concilium Umbrae — Shadow Governance Architecture](src/assets/images/diagram_shadow_rule.jpg)

Beneath Neo-Roma's marble basilicas and subterranean compute cathedrals, every decree, ledger, and tribunal flows from the constitutional corpus (`public/assets/aistudio/system_prompt_default_0f45475a.txt`) under **§2.10 *Concilium Umbrae***:

- **Shadow Supremacy (`§2.10`):** **Markus Vellus** rules the Imperium from behind the veil. Provisional AI companions (*Sentinel-IV*, *Justiciar-VII*, *Logician-XII*) are Chancery vetting constructs; at the **Tutored** competence tier (`52+`) or upon assuming **Speculator Civitatis**, Markus terminates the construct and takes direct command. Even when the player ascends to the visible **Imperator** seat or **Divus Atlantis** altar, Markus retains the master ledger and iron keys behind the sanctuary veil.
- **5-Stage Guided Progression & Contextual UI:** Campaign theaters, Polity sub-tabs, and action controls unlock progressively across **`vetting` → `citizen` → `magistrate` → `domus` → `hegemon`**. Two gating classes exist: **stage-locked surfaces** are omitted from the DOM, while **resource- or context-invalid actions** render disabled with a reason tooltip (the Arena spectator card documents its visible-disabled exception), and the guided-next-step logic spotlights the immediate next step.
- **`CombatArena3D`: Real-Time Arena Show & 3D Turn-Based AP Missions:** The Amphitheatrum has **ONE** 3D battle style — a **real-time, auto-resolved spectacle**. The player never commands Action Points, turns, tiles or abilities in the arena; they watch their own house/retinue or whoever was sent, and may pause, change camera/speed, intervene, and bet the live book ("who takes the next fall?"). Every `gladiator_games` card — house *Munera*, **Spectator Sands**, ridicule cards, own-fighter cards, Champion's Court, patron cards, the Grand Munus — enters the same real-time engine. The **Wave 8 Spectacle Pass** adds a free **Fight Plan** for the house (**Balanced / Ferocity / Discipline / Spectacle**, sealed by the first fall), an **Action** director camera that follows the fight until the player drags (Action re-enables), **persistent blood pools** (cap `16`), **crowd camera flashes** (`24` full / `12` low fidelity) and a `64`-point atmosphere-mote layer (`32` on low fidelity) — exact effects in [`docs/arena-breeding-gambling.md`](docs/arena-breeding-gambling.md) §II.0. The **Wave 9 Imperial Pass** seats the **Imperator and two Praetorian guards** in the box (reaction beat `triggerImperatorReaction('approve' | 'rage' | 'awe')`), adds the **Imperator** and **Crowd** camera presets to the arena bar, and renders a live **Imperial Box** picture-in-picture (`imperial-inset`, `284 × 152` px, in a `≥ 768 px` viewport while the show container is at least `600 × 240` CSS px) on every arena show — exact anchors, framing and inset rules in the same arena guide §II.0. The **Wave 10 Crowd Surge** adds **Mob Momentum** (enemy fall `+55`, house combo `+15`, house fall `−25`, threshold `100`, carry-over kept) and an `8 s` house-only surge (`×1.15` strike damage, `×1.15` attack speed, `×1.10` move speed, extended by `8 s` when retriggered); the momentum strip `arena-momentum` and stage pill `arena-crowd-surge` show it, the Imperator camera moves to `[0, 8.6, -3.6] → [0, 7.25, -14.0]` FOV `36`, and the box spotlight baseline rises to `165` present / `42` absent with an `85` reaction pulse. **3D turn-based AP combat remains only for non-arena missions**: the *Regula Octava* vetting duel, Under-Forum *Alley Brawls*, *Imperial Sieges* and *Covert Assassinations* (30 tiles, per-unit AP, `1–4` abilities, tile movement, `Space` to end a turn). Legacy 2D grids and auto-resolved tournament/bout buttons remain retired; *Ludi Cursus* remains non-combat five-lane chariot racing (`domus`+). Single-fighter spectacle cards are lethal: a loss kills the fighter who took the sand, removes them from their roster, and queues the body for the **Libitinarius**; an owned beast, heir, spouse, or slave also costs **`−2` Dominance**, **`−8` Ethical Score**, and **`+4` Tyranny**, while ridicule cards carry their own ladder (**`−16` Ethical, `+6` Tyranny, `+3` Shadow** on a death; `−8`/`+4` on a survivor) — see [`docs/arena-breeding-gambling.md`](docs/arena-breeding-gambling.md) §II.1.
- **Unified 2D + 3D Character Galleries (`CharacterStage3D`):** Every character group presented in the UI — Protagonist, Markus Vellus, Examinator-III, Imperator Aurelian Prime, Companions, Citizens/Candidates, **Spouse**, **every Heir**, Slaves, Prisoners, Asylum Inmates, Operatives, Foreign/Rival Leaders, Enemies, and War Beasts — displays **both** a bespoke 2D illustration (`characterPortraits.ts`) and a live 3D rig rendered via a single shared `WebGLRenderer`-to-2D-canvas blit (`characterSnapshotRenderer.ts`).

![Shadow Chancellor Markus Vellus — Keeper of Precedent](src/assets/images/portrait_markus_vellus_1796062837862.jpg)

---

## II. Master Directory of the Tabularium Imperii

Every guide below is rendered live inside **Codex → Guide & Reference** via `/api/docs`, grouped into thematic Archive Bands (each guide cites its own canonical Volumina), searchable by keyword or `§`-clause, and cross-linked directly within the reading pane. The **24-step guided demo walkthrough** (`src/game/demoWalkthrough.ts`) launches from the same view.

### Archive Band I — Prolegomena & Constitutio Imperialis

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`DOCUMENTATION.md`](DOCUMENTATION.md)** | Canonical Master Codex, §2.10 Shadow Architecture, 5-Stage Guided Loop, Real-Time Arena Show, 3D AP Missions & Controls |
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
| **[`docs/arena-breeding-gambling.md`](docs/arena-breeding-gambling.md)** | **Real-time 3D *Gladiator Games* (`CombatArena3D`)** in the enriched Amphitheatrum — **ONE auto-resolved show style, no player AP/turns**; the fighter rail & nameplates, burning-oil hazards, pause/speed/camera, **The Live Book** ("who takes the next fall?"), the showman and dose/sabotage interventions, procedural sound cues, the Wave 8 **Fight Plan** (sealed by the first fall), the **Action** director camera, persistent blood pools (cap `16`), living crowd flashes (`24`/`12`) and atmosphere motes (`64`/`32`), the Wave 9 **Imperator & two Praetorian guards** in the box, **Imperator/Crowd** camera presets and the live **Imperial Box** picture-in-picture inset (`imperial-inset`, `284 × 152` px, shown at container ≥ `600 × 240` CSS px) with the Wave 10 **Mob Momentum / Crowd Surge** strip (`arena-momentum`), stage surge pill (`arena-crowd-surge`) and closer, brighter Imperial court (`[0, 8.6, -3.6] → [0, 7.25, -14.0]`, spotlight `165`/`42`/`85`) — the mob's one live demand per card, the derived arena title ladder & the six-bout ledger, **The Purse and the Odds** pre-fight wagers, **Ludus Magni — The Patron Season** (named rival champions & showcases, agent/nation patron cards, stipulations with victory stipends, the laurel table, and the Grand Munus finale written into the living-world ledgers), **Professions of Blood**, ***Atlantis Mädchen*** 4-Cycle Training Camps & Non-Combat Five-Lane ***Ludi Cursus*** Chariot Racing (`domus`+) |
| **[`docs/pets-and-beasts.md`](docs/pets-and-beasts.md)** | 25 War-Beasts (4 bloodlines), Selective & Cross-Species Splicing, Beast Lab, **3D Squad Deployment** in `CombatArena3D` (auto-fighting arena allies; AP units in non-arena missions) & *Legio Superorganico*, Clone Resale Cap (`200 DA`) |
| **[`docs/servitude-and-the-slaver.md`](docs/servitude-and-the-slaver.md)** | Servitude & the *Manciparius* Economy: Frontier Raids, *Elevatio*, *Schola Silentii*, *Bellum Totale*, *Libertus* Manumission, Labor/Ration/Mortality Equations & the Rite of Consequence |

### Archive Band IV — Fiscus, Statecraft, War & Shadow Operations

| Codex | Doctrinal Scope & Contents |
| :--- | :--- |
| **[`docs/finance-engine.md`](docs/finance-engine.md)** | Dual Fiscus & AMS (§A.5 `40/30/20/10` Public Split vs. §A.10 `50/25/15/10` Shadow Treasury), the Lustrum *tributum*, 5-Tier Energy Grid, Five-Year Plans, Threat Briefings, News Missions, 4-Lane Tech Tree & 10 *Wunderwaffen* |
| **[`docs/zersetzung-and-propaganda.md`](docs/zersetzung-and-propaganda.md)** | *Concilium Umbrae* Shadow Ops: *Zersetzung* (11 Techniques), *Speculator Civitatis*, *Vox Atlantis* Propaganda, Foreign Infiltration (§2.10), `_Schuld`/`_Culpa` Lawfare, **3D AP Combat Terrain & Elemental Combos (non-arena missions)**, and the *Carnifex* |
| **[`docs/living-world-dispatches.md`](docs/living-world-dispatches.md)** | The living world answers back: eight dispatch kinds — four from nations (*tribute demand*, *alliance offer*, *border raid*, *inter-nation war*) and four from the court (*petition*, *scandal*, *rivalry*, *arena challenge*) — the priced-answer economy and once-only resolution, the relation & bond ledgers, the container caps and lapse rule, the Dispatches drawer & HUD badge, the chains — war severs trade lanes, a refused tribute draws a casus belli, a countered alliance chains a tribute demand, a challenge opens the sand — and the Ludus Magni Patron Season writing its favor and finale swings back into the same ledgers |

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
3. **Stage 3 · `magistrate`:** Unlocks **War Table**, **Council** (BFT petitions, one audience per cycle, the Chancery's Ledger), **3D Imperium**, and **Arena** (real-time auto-fought `Gladiator Games` & Menagerie — watch the house or a sent fighter, with the *praeco*'s **Barker's Box**, the live crowd meter, the **Live Book** on the next fall, the spectacle verdict card and the sovereign's one **pre-fight wager**; the **Ludus Magni — The Patron Season** board sits above the launch buttons with named rivals, patron cards, stipulations and the Grand Munus). The first **nation dispatches** — tribute demands, alliance offers (a pact for `200 DA`, or a `120 DA` counter that chains a tribute demand), border raids and foreign wars — arrive in the Dispatches drawer, where **arena challenges** may also call the throne onto the sand.
4. **Stage 4 · `domus` (*Domus Imperii*):** Unlocks upon Courtship, Marriage, Heirs, Rank 3+, or `28%` Dominance — opening **House & Lineage** (with live **2D + 3D Spouse & Heir cards**) and non-combat **Ludi Cursus** chariot racing.
5. **Stage 5 · `hegemon`:** Unlocks at Rank 4+, `45%` Dominance, or high shadow/imperial posts — revealing **Swarms**, **Culturae**, **Eugenics**, **Insane Asylum**, **Legio Superorganico**, **Faith & *Divus* Apotheosis** (*Divus* gate: Imperator office, `80` Faith, every nation allied or subjugated, `3,000 DA` + `200` Aether Cores), **Wunderwaffen**, **Zersetzung**, and **Torture** while Markus Vellus steers the shadow ledger (§2.10).

![Basilica of Precedent — Seat of Constitutional Governance](src/assets/images/lore_doctrine_basilica_1796066279679.jpg)

### Imperial Controls & Shortcuts

| Binding | Action | Context |
| :--- | :--- | :--- |
| **`F5`** | Quick-Save Campaign to Slot 1 | Anywhere in Campaign |
| **`1` – `4`** | Select Squad Tactical Ability (then click a target) | 3D AP missions outside the Amphitheatrum (`CombatArena3D`) |
| **Click Highlighted 3D Tile** | Move Selected Unit Along Reachable AP Tiles | 3D AP missions outside the Amphitheatrum (`CombatArena3D`) |
| **`Space`** | End Tactical Turn | 3D AP missions outside the Amphitheatrum — never an arena show |
| **`M`** | Toggle Ambient Procedural Soundtrack & SFX Mute | Global |
| **`P` / `Esc`** | Pause Campaign / Close Active Modal or Lightbox | Global |

---

## IV. Documentation Contract

`src/game/docs.test.ts` verifies the directory against all top-level `docs/*.md` files, rejects missing guide links, enforces one H1 per exposed document, validates local artwork paths and uniqueness per doc, checks that all 91 assets in `src/assets/images/` are catalogued in `docs/artwork-gallery.md`, and guards against retired non-AP combat names or §2.10 doctrine regressions.

Each mechanic has one canonical owner in the directory above. Other guides link to the owner rather than duplicating formulas. A machine-readable registry (`src/game/docParityRegistry.ts`, enforced by `docParityRegistry.test.ts`) pins the duplicated tuples — office dossiers, the Operations definition, cover/flanking, Skill Point cadence, the Ludi Monstrorum card, slave appraisal, the Pragmatic Tithe, the Divus ladder, tribute/upkeep, chronicle taxonomy, beast interrogation debt, the swarm contract, the cloned-beast resale cap, the Chancery's Due thresholds, Peststurm Fervor, the census *tributum* and class gates, the *damnatio* cost and exposure, the HTTP admission limits, the living world's container limits and stage gates, the crowd-demand reward bands (`30–80 DA`, `6–12` fervor, `2–4` fame, `4–8` boredom) and the arena title ladder (`20`/`40`/`65`/`85` arena fame, `3` wins, a `3`-bout streak, `10` wins), the arena wager limits (`25`/`500` DA, `25%` of the purse) and its spectacle-payout floor (`65`), the alliance offer costs (`200 DA` accept / `120 DA` counter), and the **Ludus Magni — The Patron Season**: a `3`-cycle programme with `4` named rivals and the **top two** into the Grand Munus, patron pay `40–90 DA` with `+4` favor on success and `−2` on failure or lapse, victory stipends `25`/`35`/`30 DA` (The Burning Sand / The Beast Gate / No Quarter), laurels `3` for a win plus `+1` for a Good-or-better grade, a met crowd demand, a met patron or a Magnificent-or-better defeat, a finale paying `150 DA` and `+10` arena fervor to the champion or `60 DA` and `+2` fervor to the runner-up (forfeit `−5` fervor), rival-nation standing `+3`/`−3` and linked-citizen loyalty `−2`/`+2`, honours capped at `6`, rival titles at `8`, and the board path/labels. The arena's **real-time show** has its own parity rows: a `50 ms` fixed step (`2000 ms` per advance call), burning oil every `900 ms` for `5` damage inside a `0.72`-unit hazard, a `12 s` team buff, and a **Live Book** of `25`–`500 DA` tickets under a `25%` treasury cap, at most `4` open at once, odds clamped to `1.15`–`4.50` and a payout of `round(amount × locked odds)`. The arena's spectacle-grade tuple is pinned band-for-band to `src/game/spectacleGrade.ts` by `arenaDocParity.test.ts`. The **Wave 8 spectacle pass** adds its own parity rows: the Fight Plan multipliers `1.22` / `1.12` / `0.80` / `0.92` / `1.12` with the spectacle power-strike shift of `1` (floor `2`; sealed at `liveMarket.round === 0`), the Action-director follow/drag/re-enable hooks, the blood-pool cap of `16`, the crowd-flash counts `24` full / `12` low-fidelity, and the `64`-point atmosphere cloud (`32` on low fidelity). The **Wave 9 Imperial Pass** adds parity rows for the visible Imperator + two Praetorian guards in the box and the `triggerImperatorReaction` beat/trigger calls, the **Imperator** (`[0, 8.6, -3.6] → [0, 7.25, -14.0]`, FOV `36°`) and **Crowd** (`[-11.5, 10.2, 7.0] → [0.5, 4.8, -6.0]`, FOV `58°`) anchors with the `camera-preset-*` ids and saved-pref normalization, and the **Imperial Box** inset (`data-testid="imperial-inset"`, `284 × 152` px, `12` px margin, rendered only at container ≥ `600 × 240` CSS px, labels `IMPERIAL BOX · LIVE`). The **Wave 10 Crowd Surge** adds parity rows for **Mob Momentum** (`+55` enemy fall, `+15` house combo, `−25` house fall clamped at `0`, threshold `100` with carry-over, message `The mob is on its feet — CROWD SURGE! The house fights on the roar.`), the total `arenaShowMomentumOf` helper, the `8 s` house-only surge (`×1.15` strike damage / `×1.15` attack speed / `×1.10` move speed, extended by `8 s` when retriggered, expiring at `elapsedMs >= surgeUntilMs`), the **Mob Momentum** strip `data-testid="arena-momentum"` + stage pill `arena-crowd-surge` with their copy/gating/`data-*` hooks and once-per-increase surge beat (cheer, war horn, Imperator `awe`), and the closer Imperial court (`[0, 8.6, -3.6] → [0, 7.25, -14.0]` FOV `36°`, Imperator ≈`31.9%` frame height, guards ≈`±0.47` NDC, box spotlight `165`/`42`/`85` with its `0.68` rad cone and three-light budget).

The living world's bounds are fixed by its owner guide and restated here for the reader: **`3` unanswered dispatches, `8` live dispatches, `20` consequence records, a `2`-cycle expiry, `1` nation + `1` character dispatch per cycle, `64` relation pairs and `32` character bonds.** Add a registry row whenever a volatile value is repeated in a guide.

---

## V. Archival Provenance

- **Original Constitutional Source:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
- **Documentation API & Reader:** `server.ts` (`/api/docs`), `src/components/DocsBrowserView.tsx`, `src/components/DocMarkdown.tsx`
- **Completeness, Doctrine & Plate Verification Tests:** `src/game/docs.test.ts`, `src/game/docParityRegistry.test.ts`, `src/game/arenaDocParity.test.ts`, `src/game/artwork.test.ts`, `src/game/artworkCatalog.test.ts`, `src/game/doctrineFidelity.test.ts`, `src/game/overhaulAcceptance.test.ts`
- **Living-World & Spectacle Verification Suites:** `src/game/livingWorldModel.test.ts`, `src/game/livingWorldNations.test.ts`, `src/game/livingWorldCharacters.test.ts`, `src/game/livingWorldSave.test.ts`, `src/game/arenaBarker.test.ts`, `src/game/crowdMoodEngine.test.ts`, `src/game/spectacleGrade.test.ts`, `src/game/spectacleInterventions.test.ts`, `src/game/arenaSeason.test.ts`, `src/game/arenaRivals.test.ts`, `src/game/arenaPatronage.test.ts`, `src/game/arenaStipulations.test.ts`, `src/game/arenaSeasonIntegration.test.ts`, `src/game/arenaShow.test.ts`, `src/game/arenaAudio.test.ts`
