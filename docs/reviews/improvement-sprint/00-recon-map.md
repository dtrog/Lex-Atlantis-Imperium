# 00 — Recon Map: Systems, Surfaces, Save Hazards & Ownership

**Sprint:** expert-panel improvement sprint · **Task:** t1 (recon) · **Author:** recon cartographer
**Repo:** `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`
**HEAD:** `4145777 feat: add artwork gallery, thumbnails, and generation scripts`
**Baseline captured:** 2026-12-13, working tree **mid-feature** (see §0.2).

> Purpose: give the historian, red team, psychologist, machiavellian and documentary writer one shared evidence pack, so each lens starts from how the game *actually* works rather than from the Codex. Every claim below was verified by reading code; anchors are `file:line`.

---

## 0. How to use this, and what changed under you

### 0.1 Ground rules for the five lenses

- Read `CLAUDE.md` first. Code is truth; `docs/*.md` are gameplay but can lag.
- Read-only on game source. Your only write is your own report in `docs/reviews/improvement-sprint/`.
- Never `git checkout` / `reset` / `stash` / `commit`. The tree already holds uncommitted work that is *not yours*.
- Cite `file:line`. "The docs say X" is not evidence that the engine does X — see §E.
- Files under `docs/reviews/` are **not served in-game and not validated by `docs.test.ts`** (`server.ts:716` recurses nothing; `docs.test.ts:7-14` lists top-level only). Your reports are safe to write, and also invisible to players.

### 0.2 Baseline (measured, not assumed)

| Check | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | **891 tests / 891 pass / 0 fail / 0 skipped**, ~3.9 s, exit 0 |
| Test files | 96 (`src/game/*.test.ts`); 0 component-level tests in `src/components/` |
| Engine sources | 81 non-test `.ts` files in `src/game/` (177 files total incl. tests) |
| React components | 46 `.tsx` in `src/components/`, 23,187 lines |
| Docs corpus | `DOCUMENTATION.md` (127 lines) + `README.md` + **12** top-level `docs/*.md` (~3,207 lines) |
| UI E2E | 5 tiers, 68 `test()` cases total (`tests/e2e/tier1..4` 21/21/10/9 + `overhaul-playthrough` 7) |
| Working tree | 19 porcelain lines: 16 modified, 3 untracked (`aetherCycle.ts`, `aetherCycle.test.ts`, `.agent-teams/`) |

**The tree is mid-feature, and this changes what implementers may assume.** Uncommitted work includes an "Aether upkeep + grid projection" change set:

- new `src/game/aetherCycle.ts` (`projectAetherCycle` at :33) and its test, imported by `src/components/WarTableView.tsx:5`;
- `src/game/financeEngine.ts` gains `aetherUpkeep` :115 and `chargeAetherUpkeep` :133;
- `src/game/strategyEngine.ts` (cycle pipeline) modified, `src/game/diplomacyEngine.ts` modified;
- `docs/finance-engine.md` and `docs/eugenics-doctrine.md` updated to describe the new upkeep draw.

Consequence: **HEAD is not the current behaviour.** Any audit that reads only git-tracked content, or that assumes the docs/finance claims match HEAD, will be wrong. Treat every uncommitted change as somebody else's in-flight work: never revert it, never "fix" it back to HEAD.

---

## A. The game loop **as implemented** (10 lines)

1. `TitleScreen` → character customisation → `startNewCampaign` (`src/App.tsx:587`) seeds one `CampaignState` via `createInitialCampaign` (`src/game/strategyEngine.ts:305`).
2. `GameScreen` is `title | customize | playing | paused | gameover` (`src/game/types.ts:1`); inside `playing`, 8 theaters `polity | world3d | wartable | combat | council | codex | skills | armory` (`src/game/types.ts:10`).
3. Every player action is a pure engine function returning a new `CampaignState`; React holds exactly one copy and autosaves it (debounced 900 ms class, `src/App.tsx:441-461`).
4. "Advance Cycle" calls `advanceGlobalCycle` (`src/App.tsx:572` → `src/game/strategyEngine.ts:3654`).
5. The cycle is one chained pipeline (`strategyEngine.ts:3739`): resources/tax/missions/dynasty ageing → suspicion if `tyranny ≥ 25` → autonomous polity → energy accrual → **aether upkeep** → hoard decay → imperial finance → slave economy → legio hunger → operatives.
6. Then: idle dominance cap, opposition easing with state-control suppression, atrocity-debt settlement, maintenance obligations, public mood/disposition narration, ending/epilogue evaluation, undertaker, Mädchen training, state security, Markus tutor.
7. Progression is **derived, never trusted from the save**: `deriveProgressionStage` (`progressionGuide.ts:132`) recomputes from vetting completion, highest held office rank, dominance, cycle and dynasty; the normalizer overwrites the persisted value (`saveSystem.ts:372`).
8. Every engine action gates twice: office (`actionGating.ts:84`) and stage feature (`progressionGuide.ts:236`); combat missions gate separately (`actionGating.ts:147`).
9. Tactical play exists only as the 3D AP arena (`combatEngine.ts`, encounter at :548); single-fighter losses are lethal by design.
10. The Codex is shipped from disk to the client (`GET /api/docs`, `server.ts:705`) and rendered at `CodexView → section === 'docs'` (`src/components/CodexView.tsx:414`) through `DocsBrowserView`.

---

## B. System → engine → docs → tests (30 rows)

| # | System | Engine entry point | Primary doc(s) | Tests |
| :-- | :--- | :--- | :--- | :--- |
| 1 | Stage machine (5 stages) | `progressionGuide.ts:132` `deriveProgressionStage` | DOCUMENTATION §III; `gameplay-complete-guide.md` §II | `progressionGuide.test.ts` |
| 2 | Guided next step / objectives | `progressionGuide.ts:288`, `:458` | `gameplay-complete-guide.md` §II | `progressionGuide.test.ts` |
| 3 | Office/action gating | `actionGating.ts:84`, requirements `:47` | `gameplay-complete-guide.md` §II; DOCUMENTATION §III | `actionGating.test.ts`, `roleGating.test.ts` |
| 4 | 22 doctrinal offices | `polityEngine.ts:255` `DOCTRINAL_OFFICES` (Vetting Agent `:299`, fee `:317`) | `gameplay-complete-guide.md` §II (22-Office Dossier Matrix), `feature-overview-good-and-evil.md` | `polityEngine.test.ts`, `docParityRegistry.test.ts` |
| 5 | Cycle advance | `strategyEngine.ts:3654` (pipeline `:3739`) | split: `finance-engine.md`, `family-relationships.md`, `feature-overview-good-and-evil.md` | `strategyEngine.test.ts` (27 cases) |
| 6 | 3D AP combat | `combatEngine.ts:548` `createCombatEncounter`; flanking `:244`; preview `:269` | `zersetzung-and-propaganda.md`; `gameplay-complete-guide.md` §VII | `combatEngine.test.ts`, `combatAnimation.test.ts` |
| 7 | Energy economy / Aether | `financeEngine.ts:71` decay, `:115` upkeep, `:133` charge | `finance-engine.md` | `financeEngine.test.ts`, `balanceTuning.test.ts`, `energyInfrastructure.test.ts` |
| 8 | Aether grid projection **(in-flight)** | `aetherCycle.ts:33` `projectAetherCycle` | `finance-engine.md` (uncommitted edit) | `aetherCycle.test.ts` |
| 9 | Courtship & marriage | `lifeSimEngine.ts:938` (progress ≥ 60), `:955` (affinity ≥ 45) | `family-relationships.md` | `lifeSimEngine.test.ts`, `familyRelationship.test.ts` |
| 10 | Household disputes | `lifeSimEngine.ts:2011` `resolveFamilyArgumentByChat` | `family-relationships.md` §II.4 | `familyChat.test.ts` |
| 11 | Slaves & mancipium | `slaveEconomyEngine.ts:28` `slaveValue`, cycle `:219` | `servitude-and-the-slaver.md` | `slaveEconomyEngine.test.ts`, `familySale.test.ts` |
| 12 | Torture & interrogation | `tortureEngine.ts:270` `applyTortureAct`, `:161` beast interrogation | `feature-overview-good-and-evil.md`; `zersetzung-and-propaganda.md` | `tortureEngine.test.ts`, `torturer.test.ts` |
| 13 | Religion & Divus | `religionEngine.ts:198` `proclaimDivus`; faith tier `:56` | `eugenics-doctrine.md` (Faith of Divus Atlantis) | `religionEngine.test.ts` |
| 14 | Eugenics | `eugenicsEngine.ts`; purity `eugenicsGeneticsEngine.ts:40` | `eugenics-doctrine.md` | `eugenicsEngine.test.ts`, `eugenicsGeneticsEngine.test.ts` |
| 15 | Zersetzung / propaganda | `propagandaEngine.ts:259` `applyZersetzung` | `zersetzung-and-propaganda.md` | `propagandaEngine.test.ts`, `psychwarEngine.test.ts` |
| 16 | State security / Speculator | `stateSecurityEngine.ts` (82 lines) | `zersetzung-and-propaganda.md` | `stateSecurityEngine.test.ts` |
| 17 | Arena & chariot racing | `raceEngine.ts:397` `startRace`; circuit `arenaCircuitEngine.ts:262` | `arena-breeding-gambling.md` | `raceEngine.test.ts`, `arenaCircuitEngine.test.ts` |
| 18 | Beasts & legio | `beastLabEngine.ts`; arena `beastArenaEngine.ts:70` `breedBeasts` | `pets-and-beasts.md` | `beastLabEngine.test.ts`, `beastArenaEngine.test.ts` |
| 19 | Diplomacy / nations | `diplomacyEngine.ts` (584 lines) | `gameplay-complete-guide.md` §VIII; `finance-engine.md` | `diplomacyEngine.test.ts` |
| 20 | Swarms / BFT | `swarmEngine.ts:571` `runBftConsensus`; endpoint `server.ts:2292` | `ai-architecture-multi-llm-and-testing.md` | `swarmEngine.test.ts` |
| 21 | LLM failover / refusal | `llmFailoverRouter.ts` (439), `llmReframe.ts` (110) | `ai-architecture-multi-llm-and-testing.md` | `llmFailoverRouter.test.ts`, `llmReframe.test.ts` |
| 22 | Saves / schema | `saveSystem.ts:48` v3, normalizers `:372`, `normalizeCampaign :1111`, migrations `:1260` | `gameplay-complete-guide.md` §VIII | `saveSystem.test.ts` (33 cases) |
| 23 | Culturae / chronicle | `culturaeEngine.ts:15` | `lore-doctrine-and-culture.md` | `culturaeEngine.test.ts` |
| 24 | Imperial dictates / laws | `imperialDictates.ts`; `strategyEngine.ts:1230` | `lore-doctrine-and-culture.md`; `feature-overview-good-and-evil.md` | `imperialDictates.test.ts` |
| 25 | Atrocity debt / maintenance | `atrocityDebt.ts:53`; `maintenance.ts` | `feature-overview-good-and-evil.md` | `atrocityDebt.test.ts`, `maintenance.test.ts` |
| 26 | Deeds / benevolence / tithe | `deedsEngine.ts`, `benevolenceEngine.ts`, `titheEngine.ts:47` | `feature-overview-good-and-evil.md` | `deedsEngine.test.ts`, `benevolenceEngine.test.ts`, `titheEngine.test.ts` |
| 27 | Docs contract & parity | `docs.test.ts:17-181`; `docParityRegistry.ts:23` | DOCUMENTATION §IV | `docs.test.ts` (24 cases), `docParityRegistry.test.ts` |
| 28 | Guided demo (24 steps) | `demoWalkthrough.ts:202` `DEMO_WALKTHROUGH_STEPS` | DOCUMENTATION:42; `ai-architecture-...` | `demoWalkthrough.test.ts` |
| 29 | Artwork / audio | `artworkCatalog.ts`; `audio.ts`; `musicEngine.test.ts` | `artwork-gallery.md` | `artwork.test.ts`, `artworkCatalog.test.ts`, `musicEngine.test.ts` |
| 30 | Screen router / UI state | `App.tsx:1082` (title), `:1118` (customize), `:3136` (playing), `:3169` (gameover) | DOCUMENTATION §III | **none** — E2E tiers only |

Server API surface: 22 routes, `server.ts:682-2292` (llm-config, docs, chat, maps, expand-doctrine, historical-search, agent-collaborate, explain-lore, geopolitics-news, courtship, vetting-candidates/questions, companion/family chat, companion-lore, architect-propose, audience, torture-act, swarm-deliberate) plus the SPA catch-all `:2507`.

---

## C. Save compatibility hazards

Protection model (verified):

- Envelope `SaveGamePayload` with `version`, plus `SAVE_SCHEMA_VERSION = 3` and `MIN_SUPPORTED_SAVE_VERSION = 1` (`saveSystem.ts:48-50`).
- Migration chain `SAVE_MIGRATIONS` (`:1260`) walked by `migrateSave` (`:1382`); old docs rejected only below v1.
- **Exhaustive compile-time normalizer registry**: `Record<keyof CampaignState, CampaignFieldNormalizer>` (`:372`) — adding a top-level field without a repair is a type error. Applied field-by-field in `normalizeCampaign` (`:1111-1119`).
- Core objects validated first; vetting completion is re-derived from the docket + duel, so a forged save cannot claim citizenship (`normalizeCampaign` cross-field repair, `:1111-1180`).
- Office ids sanitised through `normalizeOfficeId` (`:321`); unknown ids fall back rather than crash.
- Combat state separately validated (`isValidCombatState`, `:100` class).
- Writes go through one archive key (`SAVE_ARCHIVE_KEY`, `setItem` at `:1591`); quota/unavailable surfaces as a typed failure (`:1636`).

Hazards an implementer must respect:

1. **Nested objects are *not* exhaustive.** `dynasty`, `stats`, `alignment`, `vetting` etc. are normalizers that spread the raw object and then repair a hand-picked field list (`dynasty` at `:935-950`, `stats` at `:544-552`). A new field added inside a nested object and read unguarded yields `undefined` on old saves — silently, because the type system sees the current shape.
2. **Never rename persisted ids.** Office ids, tech ids, deed kinds, skill ids, nation ids, ending ids and item ids are written into saves and docs. Renaming an id orphans old saves and breaks parity tests that pin strings.
3. **Never widen a union without a normalizer branch.** `DoctrinalOfficeId`, `EndingId`, `Alignment`, `ProgressionStage` are persisted; a new member needs a save path and a docs update.
4. **`progressionStage` is derived** (`:372`). Persisted stage is ignored on load — never gate on the stored field; call `deriveProgressionStage`.
5. **Schema version discipline:** a field the loader cannot infer needs a `SAVE_MIGRATIONS` step *and* a version bump (`:48`, `:1260`). "Add optional field only" still needs a normalizer entry thanks to the exhaustive map.
6. **Array growth / quota:** chronicle, news, deeds, mission reports and household logs are appended. localStorage stores 6 slots + autosave; unbounded arrays are a quota risk surfaced only at write time.
7. **Uncommitted work is itself a compatibility variable.** `aetherCycle.ts` is untracked; a save produced by the current tree has the same schema, but code that assumes HEAD's `financeEngine` will mis-model the current cycle (accrual → upkeep → decay, `strategyEngine.ts:3739`).

---

## D. UI surfaces & gating map

### D.1 Screens and theaters

- `GameScreen`: `title`, `customize`, `playing`, `paused`, `gameover` (`types.ts:1`); rendered at `App.tsx:1082`, `:1118`, `:3136`, `:2857`, `:3169`.
- `ActiveTheater` (8): rendered at `App.tsx:1416` polity, `:2317` world3d, `:2331` wartable, `:2583` combat, `:2643` council, `:2757` codex, `:2790` skills, `:2800` armory.
- Overlays/drawers (not theaters): `CinematicOverlay`, `GameModals`, `SaveLoadModal`, `FieldManualModal`, `ImperialBriefingModal`, `DemoWalkthroughOverlay`, `EnvoyDrawer`, `CompanionChatDrawer`, `DiceRollOverlay`, `PunishmentCeremony`, `TechTreeModal`, lightbox.
- Theater switching is guarded by `canAccessStageTheater` (`App.tsx:429`); objectives by `canAccessObjective`.

### D.2 Stage → unlocked surfaces

| Stage | Derived when (`progressionGuide.ts:132-172`) | Theaters | Polity sub-tabs (`:220`) | Stage features (`:236`) | Combat missions (`actionGating.ts:147`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `vetting` | `!vetting.completed` | polity, codex | *(none)* | `vetting_trial`, `codex` | `vetting_duel` only |
| `citizen` | not yet rank 2 / 26% dominance / cycle 3 | polity, skills, armory, codex | overview, citizens, offices, chronicle | + skills, armory, alley_brawl, advance_cycle, polity_*, combat | `brawl`; arena/siege/assassination blocked |
| `magistrate` | rank ≥ 2 **or** dominance ≥ 26 **or** cycle ≥ 3 | + world3d, wartable, council | + arena | + wartable, council, world3d, polity_arena, courtship, five_year_plans | gladiator, siege, assassination |
| `domus` | spouse/heirs/courtship, rank ≥ 3, or dominance ≥ 28 | same + | + lineage | + polity_lineage, domus_household, ludi_cursus | same |
| `hegemon` | rank ≥ 4, dominance ≥ 45, or imperator/custos_umbrae/speculator | same + | + swarm, culturae | + eugenics, faith, swarms, wunderwaffen, zersetzung, torture, asylum, vice_economy, slave_economy, shadow_ops, legio, news_wire | same |

Two gating classes, both real in code: **stage-locked surfaces are omitted from the DOM**, while **resource/context-invalid actions render disabled with a reason tooltip** (e.g. `canUseStageGatedFeature` reasons at `actionGating.ts:113-130`). Gating consumers: `App.tsx`, `PolityView`, `WarTableView`, `CouncilView`, `HouseholdHubPanel`, `CompanionChatDrawer`.

### D.3 Office gating (orthogonal to stage)

- `canPerformAction` (`actionGating.ts:84`) requires an exact doctrinal office, `imperator` override, or a live `activeAuthorityGrant`; non-finite expiries authorise nothing (`:97-104`).
- Gated actions map at `:47`: declare_war/imperator, declare_alliance/diplomat, shadow-scheme cluster/custos_umbrae, enslave+torture/torturer, polity_directive/legifer, wonder weapons+swarm/imperator, power_plant/scientist.
- Zersetzung additionally accepts `speculator` (`:77-81`).

### D.4 Where docs render

`GET /api/docs` (`server.ts:705`) reads `DOCUMENTATION.md`, `README.md` and every **top-level** `docs/*.md` (non-recursive, `:716`) into `{ id, title, body }`. `CodexView` renders `DocsBrowserView` for the `docs` section (`CodexView.tsx:414`), which markdown-renders with `DocMarkdown.tsx` (clause spans, Mermaid, image lightbox). `docs/reviews/` and `docs/agents/` are **not served**.

### D.5 Where the demo sends a new player

`DEMO_WALKTHROUGH_STEPS` (`demoWalkthrough.ts:202`) is 24 numbered steps, each a `{ ui: { theater, politySubTab, envoyOpen, saveModalOpen } }` navigation directive plus narration. Order: identity/world → geopolitics/trade → vetting → audience → bazaar/laws/skills → dynasty → gladiator combat → companion lore → LLM config → architect/judges → save/docs/media → servitude/eugenics → torture/psyops → beasts/legio → operatives → religion/charity/deeds → asylum → office application → state security → law petition → Mädchen training → war-profession gladiator → undertaker → apotheosis/Divus.

---

## E. Doc/engine parity: mechanism and the highest-coupling values

### E.1 Mechanism

1. `src/game/docs.test.ts` (24 cases) enforces the *shape* of the corpus: directory completeness (`:17`), no dangling links (`:36`), one H1 + valid internal links (`:46`), artwork existence/uniqueness (`:66`), all 91 assets catalogued (`:94`), satire framing and banned boilerplate (`:111`), retired non-AP names and §2.10 heresy (`:143`), Mermaid/Markdown renderer contracts (`:184-336`).
2. `src/game/docParityRegistry.ts:23` pins volatile **tuples**; `docParityRegistry.test.ts` asserts each pattern/inclusion against the doc and names the engine owner.
3. Some parity is asserted directly in `docs.test.ts`: lethal-spectacle tuple in four docs (`:245-262`), Divus ladder in four docs (`:264-276`), Pragmatic Tithe `0.4` (`:279-281`), and **engine-source regexes** (`:338-356`: blackmail `dinariiGain = 180`, raid accrual rows, the `imperator` dossier row).
4. `DOCUMENTATION.md:119` states the contract: one canonical owner per mechanic; add a registry row when a value is repeated.

### E.2 Highest-coupling values — what breaks if the number changes

| Value | Owner | Copies | Enforcement |
| :--- | :--- | :--- | :--- |
| Office dossier matrix (`imperator` row `7 / 72 / 4 / 4 / 260 / 14`) | `polityEngine.ts:255` | `gameplay-complete-guide.md` §II.2 | `docs.test.ts:355` + registry `office-dossier-matrix` |
| "Operations" definition | `polityEngine.ts` | `gameplay-complete-guide.md` | registry `office-operations-definition` |
| Lethal spectacle `−2 Dominance / −8 Ethical / +4 Tyranny` | `combatEngine.ts` | DOCUMENTATION, feature-overview, artwork-gallery, gameplay | `docs.test.ts:245-262` |
| Divus ladder `500 / 1,000 / 3,000 DA + 120 / 200 Aether` | `religionEngine.ts:50` | eugenics, feature-overview, gameplay, lore | `docs.test.ts:264-276` + registry |
| Pragmatic Tithe `0.4 Ethical per DA` | `titheEngine.ts` | feature-overview, gameplay, lore | `docs.test.ts:279` + registry |
| Tribute `40 DA` / garrison upkeep `25 DA` | `financeEngine.ts` | `finance-engine.md` | registry `tribute-and-garrison-upkeep` |
| Slave appraisal `60 + round(workRate/5) + round(health/5)` | `slaveEconomyEngine.ts:28` | `servitude-and-the-slaver.md` | registry `slave-appraisal-rounding` (43/88 → 87) |
| Arena Skill Point cadence, Ludi Monstrorum `180 DA` | `strategyEngine.ts`, `combatEngine.ts` | `arena-breeding-gambling.md` | registry |
| Cover/flanking semantics | `combatEngine.ts:244` | `zersetzung-and-propaganda.md` | registry `combat-cover-flanking` |
| Blackmail `+180 DA`; raid rows `+5/+4/+2`, `+8/+6/+3` | `strategyEngine.ts` | zersetzung, servitude | `docs.test.ts:340-350` (engine-source regex) |
| Aether decay `> 500 → 5%` | `financeEngine.ts:71` | `finance-engine.md` | `docs.test.ts:284-294` prose regex |
| Swarm endpoint accepts `{ agenda, agents }`, cap 5 | `server.ts:2292` | `ai-architecture-...md` | `docs.test.ts:195-215` (reads server source) |

### E.3 Duplicates that are **not** pinned — drift already possible

- **Vetting Agent cost/dominance**: `polityEngine.ts:317` (`minDominance: 20`, `applicationFee: 80`), repeated verbatim in `DOCUMENTATION.md:95` and twice in `progressionGuide.ts:331,343`. No numeric parity row — the registry only checks the matrix heading and the string "Civis Aspirans".
- **Marriage thresholds 45 affinity / 60 courtship**: owned by `lifeSimEngine.ts:938,955`, re-typed in UI at `PolityView.tsx:2175`, `:2179`, `:3304`, `:3308`. A tuning change in the engine leaves the UI lying about the requirement.
- **Stage thresholds 26 / 28 / 45 dominance**: engine at `progressionGuide.ts:132-172`; `DOCUMENTATION.md:95-98` restates 28% and 45% but not 26%; the guided-step strings restate all three (`progressionGuide.ts:331,343`).
- **"22 offices", "30 skill nodes", "91 plates", "24 steps"** are prose counts verified only indirectly (matrix presence, artwork test, demo test length) — a new office/step breaks prose silently unless the count test happens to catch it.

### E.4 Why this matters for the sprint

A "balance" change is never local: it can flip a docs test, a registry row, and a guide's formula in the same breath. That is why NARRATIVE must run after SYSTEMS/UI and why `src/game/docs.test.ts` and `docParityRegistry.ts` sit outside the SYSTEMS scope even though they live under `src/game/`.

---

## F. Already-visible weak points (file:line evidence)

1. **`strategyEngine.ts` is a god module** — 3,811 lines, 87 exports, and the whole cycle is one composed call (`:3739`) with ~14 stages in a single expression. Ordering is load-bearing, untestable in isolation, and any throw in one stage loses the cycle.
2. **Dead engine surface** — `fighterLethality` (`fighterProgression.ts:38`) is exported and asserted in `fighterProgression.test.ts:137`, but has **zero** production consumers (repo-wide grep). Players are told progression changes lethality; nothing reads it.
3. **UI duplicates engine thresholds** — `PolityView.tsx:2175` hardcodes "courtship (60/100) + 45 Affinity" and `:3308` filters `affinity >= 45`, while the engine owns those numbers at `lifeSimEngine.ts:938,955`. Two sources of truth, no shared constant, no test.
4. **Unpinned economy constants** — the Vetting Agent `20% / 80 DA` pair is restated in three places (above) with no parity assertion.
5. **Docs tests parse engine *source text*** — `docs.test.ts:340-356` matches `/dinariiGain = 180/` and the imperator row string, so a pure refactor (renaming a local, reformatting a table) turns a documentation test red without any behaviour change. It also means a SYSTEMS edit to `strategyEngine.ts` or `server.ts` can fail a NARRATIVE-owned test.
6. **Nested-state normalizers are manual** — `saveSystem.ts:935-950` (`dynasty`) and `:544-552` (`stats`) spread raw data then repair a fixed list; the "cannot forget a field" guarantee only holds at the top level.
7. **"Theater" is overloaded** — 8 UI theaters (`types.ts:10`) vs 10 world nations routinely called "theaters" (`data.ts:467-684`; `docs/ai-architecture-...md:193` "all ten theaters"; `DOCUMENTATION.md:32` uses "Campaign theaters" for UI tabs). Narratives and audits will talk past each other unless the term is disambiguated.
8. **No component-level tests** — 0 test files under `src/components/`; the whole 23k-line React layer is covered only by 68 E2E cases that need headless Chrome (`tests/e2e/run-e2e.mjs`). Any UI-only change is effectively unverified in CI.
9. **In-flight work collides with the sprint's surfaces** — the uncommitted aether change set touches `financeEngine.ts`, `strategyEngine.ts`, `WarTableView.tsx`, `docs/finance-engine.md`, `docs/eugenics-doctrine.md`: all three proposed surfaces at once, before the sprint starts.
10. **Reports are invisible** — `docs/reviews/**` is neither served (`server.ts:716`) nor validated (`docs.test.ts:7-14`). Sprint output will not reach players unless NARRATIVE copies the conclusions into served guides.
11. **`docs.test.ts` sits in `src/game` but is not game logic** — it imports the React renderer (`../components/DocMarkdown`) and reads `server.ts` source; it is a cross-layer test living inside the engine glob, so `npm test` cannot run without a client-side module.

---

## G. Ownership split for parallel work — and the contested files

### G.1 Proposed scopes (disjoint)

| Surface | Owner files |
| :--- | :--- |
| **SYSTEMS** | `src/game/**` (engines, data, colocated `*.test.ts`) and `server.ts` — **except** the three parity/doc files below |
| **UI** | `src/components/**` and `src/App.tsx` |
| **NARRATIVE** | top-level `docs/*.md`, `DOCUMENTATION.md`, `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts`, `src/game/docs.test.ts` |

NARRATIVE must run **after** SYSTEMS and UI so text describes shipped behaviour. Sprint reports (`docs/reviews/improvement-sprint/**`) are owned per-task, not by a surface.

### G.2 Contested files (flag before parallel edits)

1. **`src/game/docParityRegistry.ts`, `docParityRegistry.test.ts`, `docs.test.ts`** live inside the SYSTEMS directory but belong to NARRATIVE. This is the one boundary that will be violated by accident.
2. **`docs.test.ts` reads `strategyEngine.ts` and `server.ts` source** (`:338-356`, `:195-215`). A SYSTEMS/server change to a pinned literal fails a NARRATIVE-owned test. Hand-off rule: the implementer reports the exact tuple; NARRATIVE updates the test/registry in the same sprint.
3. **`src/game/aetherCycle.ts` + `aetherCycle.test.ts` are untracked in-flight work**, already imported by UI (`WarTableView.tsx:5`). SYSTEMS owns the engine; UI owns the consumer; neither may "clean up" the other.
4. **`tests/e2e/*.mjs`** (2 modified) belong to **no** surface. Any change needed there must be an explicit decision, not a drive-by, because it silently alters the only UI regression net.
5. **Root/config files** (`package.json`, `vite.config.ts`, `tsconfig.json`, `.env*`, `.agent-teams/`) are out of scope for all three surfaces. No new dependencies.
6. **`docs/reviews/improvement-sprint/**`** — five auditors plus three implementers plus QA write here. Each task writes only its own named report; never edit a peer's report.
7. **`src/game/docs.test.ts` imports the React renderer** (`../components/DocMarkdown`), so a UI refactor of that component can break a NARRATIVE test. Treat `DocMarkdown.tsx` export surface as frozen unless UI explicitly coordinates.

### G.3 The uncommitted tree, attributed

| Surface | Modified / new files |
| :--- | :--- |
| SYSTEMS | `src/game/strategyEngine.ts`, `financeEngine.ts`, `financeEngine.test.ts`, `diplomacyEngine.ts`, **new** `aetherCycle.ts`, **new** `aetherCycle.test.ts` |
| UI | `src/App.tsx`, `ArmoryView.tsx`, `CampaignObjectivesPanel.tsx`, `GameModals.tsx`, `ImperiumWorld3DView.tsx`, `OfficeApplicationBanner.tsx`, `PolityView.tsx`, `WarTableView.tsx` |
| NARRATIVE | `docs/finance-engine.md`, `docs/eugenics-doctrine.md` |
| Unowned | `tests/e2e/tier2-boundaries.e2e.mjs`, `tests/e2e/tier3-combinations.e2e.mjs`, `.agent-teams/` |

Sprint rules that follow: no `git checkout/reset/stash/commit`; do not treat any of the above as "someone else's bug to revert"; record collisions in your report and message the owner.

---

## H. Fifteen focus questions (3 per lens)

### Historian — Rome, law, and the machinery of tyranny

1. `polityEngine.ts:255-400` advertises 22 "doctrinal offices" with Latin titles (`Agentis Examinationis`, `Legifer Concilii Legalis`). Which are recognisable Roman *cursus honorum* roles, which are invented-but-plausible, and which are malformed Latin or category errors (e.g. a rank ladder that mixes magistracies with priesthoods)?
2. The cycle's tyranny path is suspicion-from-conduct (`strategyEngine.ts:3725`, `tyranny ≥ 25 → +10 suspicion`) plus atrocity-debt settlement (`atrocityDebt.ts:53`). Real Roman precedents (Sullan/Triumviral proscriptions, *maiestas*, delatores, *damnatio memoriae*, frumentarii/agentes in rebus) — which existing engine would carry one of these with a formula change rather than a new system?
3. `deriveProgressionStage` (`progressionGuide.ts:132`) gates dynasty behind office rank. Real Roman elite advancement tied marriage and *domus* to censorial status and *patria potestas* — is the current ordering historically coherent, and where does the Codex claim a Roman institution while the engine implements a different one?

### Red team — break the loop, the save, and the server

1. `advanceGlobalCycle` (`strategyEngine.ts:3654-3739`) chains upkeep, decay, finance, slavery, legio hunger and operatives. Where can ordering be exploited for double accrual, negative upkeep, or a stat reset, and which NaN/Infinity guards are missing at the seams?
2. `canPerformAction` (`actionGating.ts:84-110`) accepts an `activeAuthorityGrant` whose expiry is finite and `>= cycle`. Can a hand-edited or LLM-generated `assignedMission` mint durable imperator authority, and what happens on `deadlineCycle` exactly equal to `cycle` after a cycle advance?
3. The 22 server routes take player text into LLM prompts (`server.ts:784` chat, `:2052` audience, `:2292` swarm). Which routes validate size/schema before the model call, which trust a JSON shape from the model back into engine state, and where would a prompt injection change a persisted `CampaignState` field rather than only prose?

### Psychologist — where the player learns, loses, and disengages

1. Stage 1 hides everything except the Trial (`progressionGuide.ts:178-198`); the citizen stage asks the player to spend skill points and claim Vetting Agent (20%, 80 DA) before War Table and Council exist. Walk that path in `App.tsx` and `PolityView` — where is the next action invisible, and where does the guided step (`getGuidedNextStep`) point at a surface the stage still hides?
2. Loss is heavy and partly irreversible (single-fighter arena deaths, heir deaths, debt crisis, `debtCrisis` at `personalDebt > 400` for 2 cycles, spouse murder `murderedBySpouse`). Which losses are telegraphed before commitment, which are attributable after the fact, and which read as arbitrary punishment because the number was hidden until the toast?
3. `PolityView.tsx` is 5,078 lines and `ArmoryView`/`OfficeApplicationBanner` were just reworked. On each stage's primary screen, how many independent numbers/decisions compete for attention, and which single change would most reduce cognitive load without removing the satire?

### Machiavellian — shadow rule, betrayal, and information

1. The Codex asserts Markus Vellus rules behind the throne (§2.10, `DOCUMENTATION.md:31`). In code, what does Markus actually do — `markusCorrectiveDirective` (`strategyEngine.ts:831`), `stepMarkusTutor`, `markusTakeover`, attention state — and where could the player resist, outmanoeuvre, or be *tempted* with existing fields rather than a new subsystem?
2. The BFT collegium (`swarmEngine.ts:571`) and 5-seat vote appear as ceremony. Is there any mechanic where a vote can fail against the player's interest, or where a bribed/leaked vote matters? If not, which existing office/audience screen could carry an unreliable-report channel (confidence, rumour, falsified ledger) with no new surface?
3. Tyranny compounds through suspicion (`strategyEngine.ts:3725`), opposition easing (`:3762-3772`), atrocity debts (`atrocityDebt.ts:53`) and maintenance (`maintenance.ts`). Model the actual feedback delay a player experiences: which consequence arrives too late to be learned from, and which could be moved one cycle earlier inside existing briefing text (`markusBriefing`)?

### Documentary writer — does the archive earn its premise?

1. `DOCUMENTATION.md:3` sets the frame (satire, in-character archive). Sample `DOCUMENTATION.md:29-34`, `gameplay-complete-guide.md` §II and one UI tooltip/empty state: where does the prose slip from in-world authority into dev-note register, and which three passages would you rewrite first?
2. The game uses Latin ornamentally across engines (`latinTitle`, `Lex`, `Culturae`, `Zersetzung`). Without a classical source in hand, which usages are safely decorative, which risk malformed Latin, and what usage policy would let SYSTEMS stop inventing new pseudo-Latin strings without checking?
3. The 24-step demo narrates the intended emotional arc (`demoWalkthrough.ts:202-760`). Where does the walkthrough promise a beat — ruthless choice, consequence, dread — that the mechanics do not actually deliver, and what single scene (built from an existing mechanic such as an audience, a census/ledger, or the Libitinarius) would close the gap?

---

## I. Quick reference: commands that matter

```bash
npm run lint                                   # tsc --noEmit — must stay 0
npm test                                       # 891 tests across src/game/*.test.ts (~4 s)
./node_modules/.bin/tsx --test src/game/docs.test.ts        # docs + server contracts (24 cases)
./node_modules/.bin/tsx --test src/game/saveSystem.test.ts  # save/migration (33 cases)
npm run build                                  # vite production build
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader           # headless UI (needs Chrome)
```

**Baseline to beat:** lint 0, 891/891 passing, build green. Any red introduced by the sprint must be attributable and fixed before integration.

---

*End of recon map. Findings are evidence-backed as of HEAD `4145777` plus the uncommitted tree described in §0.2; if the tree moves, re-check anchors before citing them.*
