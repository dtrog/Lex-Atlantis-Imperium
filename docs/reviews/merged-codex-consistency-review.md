# Merged Corpus Consistency Review

**Target:** `/tmp/lex-atlantis-codex-merged.md` — `DOCUMENTATION.md` + `README.md` + all `docs/*.md`
**Mode:** REVIEW · Reviewer: `egm-style` · Scope: cross-document consistency against the repo baseline engines.
**Status:** Complete. 1 Blocker, 5 Major, 5 Nit findings; the rest of the corpus's shared counts and constants checked consistent.

---

## Findings

### 1. Blocker — Torture API request contract is wrong

**FILE:** `docs/ai-architecture-multi-llm-and-testing.md` · §VI.5 API Wire Contracts (server.ts)

**Quote:** "| `/api/torture-act` | `POST` | `{ wickedness, deterrence }` (0–100) | Graded verdict with `dinariiReward` clamped `150–500` | Deterministic fallback grade |"

The same corpus's owner doc says the opposite request shape: **FILE:** `docs/zersetzung-and-propaganda.md` · §VII.2 The Graded Act: "author the act in free text, pick a target foreign nation, and submit through the Multi-LLM failover router."

**Engine evidence:** `server.ts:2222-2237` destructures `playerName`, `officeTitle`, `targetName`, `targetNationName`, `description`; an empty `description` returns HTTP 400 (`server.ts:2237`). `wickedness` and `deterrence` are response fields (`server.ts:2265-2266`), not request fields. A client built from the table sends no `description` and always gets 400.

**Fix:** document the request as `{ description, targetNationName, targetName?, playerName?, officeTitle? }` and list the response fields (`wickedness`, `deterrence`, `dinariiReward`, `ethicalDelta`, `spreadAbroad`, `speech`).

### 2. Major — "22 doctrinal offices" headline vs the 21-row "complete" matrix

**FILE:** `DOCUMENTATION.md` · §I Shadow Governance & Guided Architecture and §II Master Directory of the Tabularium Imperii; **FILE:** `docs/gameplay-complete-guide.md` · §II The 5-Stage Guided Campaign Loop, Trial of Spirit (§9999.9999) & Office Ascent

**Quotes:** DOCUMENTATION.md: "the **22 doctrinal offices**" and mermaid label "22 Doctrinal Offices"; gameplay guide: "the **22 doctrinal offices**", "**Office Ladder (22 Doctrinal Offices)**", "### The 22-Office Dossier Matrix".

The matrix itself (merged corpus lines 2257-2277) has 21 rows, from Civis Atlantis (Rank 1) through Imperator Atlantis (Rank 7). **Engine evidence:** `polityEngine.ts:255-786` defines 22 entries only because it includes the Rank 0 `aspirans` status; 21 entries begin at `civis` (`polityEngine.ts:276`). `PolityView.tsx:2447` also prints `DOCTRINAL_OFFICES.length` (22).

**Fix:** either add the missing Rank 0 Aspirans row (its maxEthicalDebt is 30 per `polityEngine.ts:257-272`) or change the headline to "21 offices plus the Rank 0 Aspirans status" and stop calling the 21-row table "22-Office".

### 3. Major — Chronicle counts and provenance disagree (9 vs 10 vs 11)

**FILE:** `docs/lore-doctrine-and-culture.md` · §IV Scholium Culturae Atlantidis — The Eleven Canonical Chronicles; §I The Canonical Constitution (Volumen XIV row); opening epigraph

**Quotes:** "every citizen learns these **eleven canonical chronicles** — nine profiled below"; "memorize the nine chronicles of *Culturae*"; Volumen XIV row: "delivered through nine canonical chronicles drawn from ten seeded vignettes (`NEW_CODEX_STORIES`)."

**Engine evidence:** `culturaeEngine.ts:17-162` builds 11 fixed canonical entries (the nine profiled plus *Dual Ethics* and *Manus Velium*) and then appends 10 doctrine entries from `NEW_CODEX_STORIES`, for 21 initial entries. `doctrineFidelity.test.ts:169` asserts `NEW_CODEX_STORIES.length === 10`. The nine profiled entries are not drawn from `NEW_CODEX_STORIES`, so the Volumen XIV row is both a count error and a provenance error.

**Fix:** use one formula everywhere: "eleven canonical chronicles (nine profiled here plus Dual Ethics and Manus Velium), alongside ten doctrine chronicles seeded by `NEW_CODEX_STORIES`." Correct the Volumen XIV row and the opening "nine chronicles" line.

### 4. Major — Cover and flanking descriptions contradict the mechanics contract

**FILE:** `docs/gameplay-complete-guide.md` · §VII Amphitheatrum & 3D Turn-Based AP Combat Only (CombatArena3D) vs **FILE:** `docs/zersetzung-and-propaganda.md` · §VI Tactical Field Execution — 3D Turn-Based AP Combat

**Quotes:** gameplay guide: "Cover `×0.7` (target in ruins and attacked from distance > 1 — **not** ranged-only)" and "Flanking `×1.35` (attacker adjacent to the target's far side, or any living same-faction ally adjacent to the target)". Zersetzung: "**Cathedral Ruins (Cover)** | Broken marble pillars: **`−30%`** incoming ranged damage" and "**Flanking Geometry** | Attacking adjacent to your AI Companion or from behind deals **`+35%` Flanking Strike`".

**Engine evidence:** `combatEngine.ts:282-283` sets cover from `terrain === 'ruins' && manhattan(...) > 1` (not a ranged check) and `combatEngine.ts:297` applies `raw *= 0.7`. Flanking is `isFlankingAttack` (`combatEngine.ts:244-255`): true when any living same-faction ally is adjacent to the target, or the attacker is behind the target's facing vector — not only "your AI Companion". The engine's own UI string at `combatEngine.ts:2065` repeats the stale "Ranged DMG" wording.

**Fix:** make the Zersetzung tile table and the in-game UI string distance-based; make the flanking wording "any living same-faction ally adjacent to the target."

### 5. Major — Three overlapping five-seat rosters, with Justiciar and Sentinel serial collisions

**FILE:** `docs/gameplay-complete-guide.md` · §I Citizen Creation & the Moral Ledger; §II ... Filing an Office Application — The Council BFT Vote; §III Council Theater & Imperial Audience Hall

**Quotes:** §I: "companion *Justiciar-VII* vs the Ethics seat *Justiciar-Prime* — each is its own construct"; §II voter table: "**Justiciar-Prime** (Ethics)"; §III: "alongside council seats (*Justiciar-VII*, *Sentinel-IV*, *Logician-IX*, *Historian-II*, *Atlantis Genitrix*)."

**Engine evidence:** `polityEngine.ts:936` names the BFT Ethics voter `Justiciar-Prime`; `departments.ts:96` names the Consilium Ethicorum council seat `Justiciar-VII`; `data.ts:178` also names the provisional companion `Justiciar-VII`. `Sentinel-IV` is likewise both a companion (`data.ts`) and a council seat (`departments.ts:104`). The audience table gives the Ethics authority a third name, Magistra Livia Veritas (`audienceEngine.ts:94`). The §I note disambiguates Logician-XII/IV/IX but silently omits the Justiciar and Sentinel collisions.

**Fix:** state the three bodies explicitly (audience authorities, CouncilView department seats, BFT office voters) and either add serials to the departments seats or rename them so no construct name is reused.

### 6. Major — Psychiatrist is described as an alcoholism treatment path that does not exist

**FILE:** `docs/family-relationships.md` · §III.1 The Living Domus Imperii and §VI.1 The Imperial Tavern & Alcohol

**Quotes:** §III.1: "curable via Tavern treatment (`100 DA`, `treatAlcoholism`) or Vice rehab (`150 DA`, `treatDrugAddiction`) — the **Psychiatrist** treats psyche and disorder, not addiction." §VI.1: "**Sobering Treatment:** Costs **`100 DA`** (or **Psychiatrist** intervention), restoring household stability and Ludi Cursus stamina."

**Engine evidence:** `tavernEngine.ts:259-285` exposes only `treatAlcoholism`, costing 100 DA; it has no psychiatrist branch. `operativeEngine.ts:196-260` handles the Psychiatrist operative's psyche/disorder/asylum work only. The §III.1 statement is correct; §VI.1 is not.

**Fix:** delete "(or Psychiatrist intervention)" or replace it with the actual operative action if one is intended.

### 7. Nit — Demo-walkthrough table names a non-existent sub-tab and the wrong theater

**FILE:** `DOCUMENTATION.md` · §VII Interactive Demo Walkthrough, Verification Suites & E2E Playthroughs

**Quotes:** row 12 "Polity (`Servitude`)"; rows 18 and 19 "Council (`Offices`)".

**Engine evidence:** `demoWalkthrough.ts:447` (step 12) sets `theater: 'polity', politySubTab: 'offices'`; `demoWalkthrough.ts:539` and `:555` (steps 18/19) do the same. `PolityView.tsx:289` defines no `servitude` sub-tab; the Slave Economy is rendered inside the `lineage` sub-tab (`PolityView.tsx:3665`). Offices are Polity content (gameplay guide §II: "Open Polity → Doctrinal Offices & Applications"), and the same table already says "Polity (`Offices`)" for row 3.

**Fix:** change rows 18/19 to Polity (`Offices`) and change row 12 to the actual target (or drop the fictional `Servitude` tab name).

### 8. Nit — Personal purse is called "treasury" in mission templates

**FILE:** `docs/finance-engine.md` · §VI.2 The Six Standing Mission Templates & Lifecycle vs §I.1 Personal Purse vs. State Fiscus (financeEngine.ts)

**Quotes:** "keep treasury `≥ 600 DA`" (The Seeded Word) and "Hold `1,200 DA`" (The Replenished Fisc); §I.1: "a strict legal wall between personal funds (`dinarii`, `personalDebt`) and the state fiscus (`imperialTreasury`, `imperialDebt`)."

**Engine evidence:** `imperialMissionEngine.ts:230` and `:267` create `dinarii_at_least` objectives, and `:127` checks `campaign.dinarii >= target`; `:265` even renders "The treasury holds ${c.dinarii} DA." These objectives test the personal purse, not `imperialTreasury`.

**Fix:** say "personal purse (`dinarii`)" in both objective labels, or change the engine objective to use `imperialTreasury` if the state fiscus is intended.

### 9. Nit — Aether / Aether Cores / Aether Energy are used interchangeably

**FILE:** `DOCUMENTATION.md` · §III.5 Stage 5; **FILE:** `docs/eugenics-doctrine.md` · §VI.2 Gated Rites; **FILE:** `docs/gameplay-complete-guide.md` · §XI Endgame; **FILE:** `docs/lore-doctrine-and-culture.md` · §IV.9; **FILE:** `docs/family-relationships.md` · §IX Strategic Counsel

**Quotes:** "`3,000 DA` + `200` Aether" (DOCUMENTATION and gameplay); "`3,000 DA` + `200 Aether Cores`" (eugenics); "extract Aether Energy via `experimentOnInmate`" (family).

**Engine evidence:** `religionEngine.ts:117-124` and `:223-231` check and deduct `resources.aetherCores`; `psychwarEngine.ts:444-449` adds `energyStockpile`, not Aether Cores. The finance guide correctly distinguishes the two ledgers at §II ("Aether Cores vs. Energy").

**Fix:** use "Aether Cores" for the Divus costs and "Energy" for `energyStockpile`; reserve "Aether" for the fictional substance, not a resource quantity.

### 10. Nit — Heir doctrine names drift in the Domus diagram

**FILE:** `docs/family-relationships.md` · §II The Domestic Ledger, 2D+3D Gallery & Succession (domus Stage)

**Quotes:** mermaid: "Tutor Heirs · 4 Doctrines Martial · Law · Intrigue · Trade"; same section's table: "Martial, Jurisprudence, Intrigue, Commerce". **FILE:** `docs/gameplay-complete-guide.md` · §VI House, Lineage & War Beasts: "4 doctrines (*Martial*, *Jurisprudence*, *Intrigue*, *Commerce*)."

**Engine evidence:** `types.ts:311` defines `HeirDoctrineFocus = 'Martial' | 'Jurisprudence' | 'Intrigue' | 'Commerce'`.

**Fix:** change the diagram labels to Jurisprudence and Commerce.

### 11. Nit — Race-sabotage table omits engine costs and effects

**FILE:** `docs/arena-breeding-gambling.md` · §VII.2 Wagering, Doping & Mid-Race Sabotage

**Quote:** "**Rival Sabotage (Target Any Rival Lane):** **Chemicals** (`120 DA`; `−14` Speed, `−18` Stamina, `−5` Ethical Score, `+3` Imperial Suspicion), **Alcohol** (`120 DA`; `−8` Speed, `−10` Stamina, `+14` Comedy, `+12` Humiliation, `+1` Imperial Suspicion), or **Comfort District Distraction** (`150 DA`; public shame and a lane stall...)"

**Engine evidence:** `raceEngine.ts:845-853` applies additional values the table omits: chemicals also add `+6` Comedy and `+5` Humiliation; alcohol applies `−2` Ethical Score; the comfort-district sabotage applies `−10` Speed, `−12` Stamina, `+10` Comedy, `+18` Humiliation, `−3` Ethical Score, and `+2` Imperial Suspicion. `raceEngine.ts:874` applies the Ethical Score delta.

**Fix:** complete the row values (or make this a summary and point to `raceEngine.ts` as the owner).

---

## Checked and consistent

No conflict found in: the 91-plate count (68 foundational + 19 portraits + 4 diagrams; section plate ranges total 91); the 24-step demo count; the 30-node/54-SP Schola totals; the 25-beast/4-bloodline roster count; the 9-mood/5-layer soundtrack; the 11 Zersetzung techniques and 8 propaganda techniques; the 9 swarm specialties and 9 operative roles; the five stage thresholds in DOCUMENTATION/gameplay versus `progressionGuide.ts` (18% start; 20% citizen; Rank 2/26%/Cycle 3; Rank 3/28%; Rank 4/45%); the office numeric rows themselves (Dominance, Laws, Ops, fee, max Ethical Debt, alignment, passives) versus `polityEngine.ts`; the Ethical Debt versus Atrocity Debt distinction; the faith gates (85%/500; 50/1,000/120; 80/3,000/200); the 40/25 tribute-upkeep pair; the Pragmatic Tithe 0.4 rate; Purgatio 60/+22/−5; arena card purses; standard Gladiator Games rewards; race odds/purse formulas; slave income/valuation formulas; beast training/breeding/splice formulas; and the Wunderwaffen table.

---

## Paths read

- `/Users/damientrog/.claude/plugins/cache/egm/egm/0.2.0/agents/style.md`
- `/tmp/lex-atlantis-codex-merged.md`
- `server.ts`, `src/game/polityEngine.ts`, `culturaeEngine.ts`, `expandedDoctrineLore.ts`, `combatEngine.ts`, `strategyEngine.ts`, `raceEngine.ts`, `tavernEngine.ts`, `operativeEngine.ts`, `psychwarEngine.ts`, `religionEngine.ts`, `demoWalkthrough.ts`, `departments.ts`, `data.ts`, `imperialMissionEngine.ts`, `types.ts`, `arenaGear.ts`, `arenaCircuitEngine.ts`, `financeEngine.ts`, `diplomacyEngine.ts`, `slaveEconomyEngine.ts`, `beastArenaEngine.ts`, `beastLabEngine.ts`, `madchenEngine.ts`, `warProfessionEngine.ts`, `benevolenceEngine.ts`, `atrocityDebt.ts`, `tortureEngine.ts`, `markusTutorEngine.ts`, `companionGuide.ts`, `companionLore.ts`, `musicEngine.ts`, `undertakerEngine.ts`, `undertakerLifeEngine.ts`, `familyRelationships.ts`, `familyLifeEngine.ts`, `familySale.ts`, `eugenicsGeneticsEngine.ts`, `propagandaEngine.ts`, `stateSecurityEngine.ts`, `actionGating.ts`, `progressionGuide.ts`, `docs.test.ts`, `doctrineFidelity.test.ts`, `lifeSimEngine.ts`, `audienceEngine.ts`, `titheEngine.ts`, `fighterProgression.ts`
- `src/components/PolityView.tsx`, `CouncilView.tsx`, `HouseholdHubPanel.tsx`, `CombatArena3D.tsx`, `RaceTrack3D.tsx`
