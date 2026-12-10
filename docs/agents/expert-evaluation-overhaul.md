# Lex Atlantis: Imperium — Consolidated Expert Evaluation & Overhaul Traceability Report

**Report Scope:** Synthesis of baseline audits by Expert #1 (Doctrine & Documentation), Expert #2 (UX, Guided Onboarding & Game Design), and Expert #3 (3D Graphics, Character Art & Tactical AP Combat), evaluated against `ORIGINAL_REQUEST.md` (R1–R5) and `SPEC.md` (§3 Rubric `E1–E6` & Critical Gates `G1–G6`).  
**Constitutional Source of Truth:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`

---

## 1. Baseline Evaluation Summary & Critical Gates (`G1–G6`)

| Criterion | Domain | Max Pts | Baseline Score | Gate | Baseline Verdict |
|---|---|---:|---:|:---:|---|
| **E1** | Atlantis Doctrine Fidelity (Markus Vellus Shadow Rule §2.10) | 20 | **10.0** | **G1** | **FAIL** — `ch3_iron_throne` dissolved Markus's cabal; `apotheosis_divus` & `proclaimDivus` had Markus bow & hand away keys; `imperator` solo-rule claims & switchable post-takeover `<select>` contradicted §2.10. |
| **E2** | Guided Step-by-Step Flow & Contextual UI Gating | 20 | **4.5** | **G2** | **FAIL** — 10+ panels & 8 sub-tabs rendered pre-vetting; 8-theater explosion post-vetting (`Skirmish` blind launch); `citizen` stage-skip (`18% → 24%`); low `INT/CHA` stat soft-locks; `/3` inquiry mismatch (`4` actual); disabled-button walls in Domus/WarTable; missing stage engine guards. |
| **E3** | 2D Illustrations & 3D Characters (All Characters, incl. Spouse & Heirs) | 20 | **7.0** | **G3** | **FAIL** — Zero 2D portraits or 3D canvases on Spouse and Heir cards in Domus; missing portraits for Examinator-III, Imperator Throne, individual companions, beasts, and enemies; no shared-WebGL blit renderer (`CharacterStage3D`); generic rigs in `CombatArena3D`. |
| **E4** | 3D Turn-Based AP Combat Only (`CombatArena3D`) | 20 | **8.0** | **G4** | **FAIL** — 6 non-AP combat modes active (`TacticalCombatView`, `ArenaTournament3D`, `BeastArenaBout3D`, `sendToFight`, `ImperiumWorld3DView` Space/F/Q strikes, `CitadelScene3D` skirmish); `CombatArena3D` missing `siege`/`assassination`, 30 3D terrain tiles, click-to-move, Guidance, Overwatch, and test IDs. |
| **E5** | Documentation Richness, Accuracy & Render Integrity | 10 | **5.0** | **G5** | **FAIL** — Docs cited retired 2D grids & auto-resolved tournaments/bouts; `eugenics-doctrine.md:142` echoed *"closes the ledger and bows"*; `DocMarkdown.tsx` dropped `-.->` Mermaid edges and `§U`/`§§` clauses; zero custom system diagram plates. |
| **E6** | Red-Team Adversarial & Regression Robustness | 10 | *Pending M6* | **G6** | **Target Gate** — Save-tampering hardening (`saveSystem.ts`), stage-gated engine guards (`actionGating.ts`), and full unit + E2E + adversarial `redTeamOverhaul.test.ts` verification in M6. |
| **Total** | **Combined Pre-Overhaul Baseline** | **100** | **34.5 / 90** *(excl. E6)* | **G1–G5 FAIL** | Overhaul required across M1–M6 to clear 100% of Critical Gates `G1–G6` and reach `≥ 90/100`. |

---

## 2. Point-by-Point Baseline Rubric Breakdown

### E1 — Atlantis Doctrine Fidelity (`10 / 20`, Expert #1)
- **(a) Shadow Rule (§2.10) Behind the Scenes (`3 / 6`):** `markusTutorEngine.ts` implemented Tier 2 takeover (`MARKUS_TAKEOVER_TIER = 2`), yet `audienceEngine.ts` treated `Imperator Aurelian Prime` and `Markus Vellus` as flat peers, `CompanionChatDrawer.tsx` allowed switching away from Markus post-takeover, and `server.ts` `/api/companion-chat` told Markus `"You serve ${playerName} loyally"`.
- **(b) No Dissolving / Subordinating Markus (`1 / 6`):** `data.ts` (`ch3_iron_throne`, `ch_3_betrayal`, `ch3_perpetual_dynasty`, `ENDINGS.apotheosis_divus`), `religionEngine.ts:194` (`proclaimDivus`), and `docs/eugenics-doctrine.md:142` explicitly dissolved Markus's cabal or had him bow and hand away the keys.
- **(c) Public *Imperator* / *Divus* Framed Under Shadow Chancery (`2 / 4`):** `PolityView.tsx:3429`, `strategyEngine.ts:2040`, `OfficeApplicationBanner.tsx:51`, and `polityEngine.ts:758-764` claimed absolute solo rule with zero mention of *Concilium Umbrae*.
- **(d) Ethics Quarantine & Corpus Alignment (`4 / 4`):** `doctrineQuarantine.test.ts` passed cleanly; `optimizedCodex.ts` needed explicit reconciliation between canonical `§A.5` (`40/30/20/10`) and covert `§A.10` (`50/25/15/10`).

### E2 — Guided Flow & Contextual UI Gating (`4.5 / 20`, Expert #2)
- **(a) Clean Stage 1 (`vetting`) Start (`1.0 / 5`):** `PolityView.tsx` stacked 6+ endgame panels (`ImperatorDispositionPanel`, `Legislative Authority`, `Professions of Blood`, `Operative Cadre`, `Finance`, `Servitude`), 8 sub-tabs, and 5 top-right buttons above the Trial of Spirit; `App.tsx` exposed `Manual`, `Swarms`, `Envoy`, and `CampaignObjectivesPanel`; Trial counter showed `/3` for 4 inquiries.
- **(b) Progressive Stage Unlocking (`0.0 / 5`):** No `ProgressionStage` state machine existed; all 8 theaters (including blind `Skirmish` launch) unlocked simultaneously post-vetting.
- **(c) Un-unlocked Actions Hidden From DOM (`1.5 / 5`):** `HouseholdHubPanel.tsx`, `PolityView.tsx` Domus/Citizens, `WarTableView.tsx`, and `CouncilView.tsx` rendered walls of disabled or invalid buttons (`Welcome Heir` when unmarried, `Dose/Serve/Strike` without targets/labs, `Zersetz Rival`, `Forge Alliance`, `Legio` at 0 strength, mislabeled `"Ratify Into Lex Atlantis"` petitions).
- **(d) Engine-Level Stage Enforcement (`2.0 / 5`):** `actionGating.ts` lacked `vetting.completed` / `ProgressionStage` checks, and pre-vetting calls to `buySlave`, `borrowPersonal`, `establishTradeRoute`, `researchTech`, etc. were unguarded.
- **Critical Math & Soft-Lock Catches:** `finalizeCitizenshipIfReady` (`+6%` → `24%`) would skip `citizen` if `magistrate` started at `22%`; `rollCharacterStats` allowed `INT=3`/`CHA=3..4` causing permanent Rank 3+ and Marriage soft-locks; `first_arena` checked retired `tournamentsHeld > 0`.

### E3 — 2D Illustrations & 3D Characters (`7 / 20`, Expert #3)
- **(E3.1) Complete 2D Portraits (`2 / 7`):** Missing bespoke portraits for Spouse (M/F), Heirs (Son/Daughter/Martial/Scholar), Examinator-III, Imperator Throne, Sentinel-IV, Justiciar-VII, Logician-XII, individual War Beasts, Gladiators, and Regulators.
- **(E3.2) Live 3D Characters Across UI (`2 / 7`):** Zero 3D characters on Spouse/Heir Domus cards, Customizer, Companion Drawer, or Council dossiers; `rigFactory.ts` ignored spouse gender and heir `doctrineFocus`/`madchen.enrolled`; `CombatArena3D` constructed generic rigs ignoring unit archetypes.
- **(E3.3) WebGL Context Safety (`1 / 3`):** No shared-offscreen-renderer 2D-canvas blit existed (`CharacterStage3D` absent), risking browser WebGL context exhaustion.
- **(E3.4) `artwork.test.ts` Compliance (`2 / 3`):** Zero `.svg` in `src/assets/images/`, though legacy `scripts/generate-lore-artwork.mjs` risked `.svg` generation.

### E4 — 3D Turn-Based AP Combat Only (`8 / 20`, Expert #3)
- **(E4.1) Removal of Non-AP Modes (`0 / 7`):** 6 non-AP modes live (`TacticalCombatView`, `ArenaTournament3D`, `BeastArenaBout3D`, `sendToFight`, `ImperiumWorld3DView` Space/F/Q strikes, `CitadelScene3D` skirmish/strike).
- **(E4.2) All 5 Mission Types Routed to `CombatArena3D` (`3 / 5`):** `siege` and `assassination` routed to `TacticalCombatView` instead of `CombatArena3D`.
- **(E4.3) 3D Tactical Board & Full Mechanics (`5 / 8`):** `combatEngine.ts` had full mechanics, but `CombatArena3D.tsx` lacked 30 3D terrain tiles, reachable-tile click-to-move, Companion Guidance, Swarm Overwatch, `ElementalPrime`/Shield HUD, `1–4`/`Space` hotkeys, and E2E `data-testid`s.

### E5 — Documentation Richness, Accuracy & Render Integrity (`5 / 10`, Expert #1)
- **(a) Accuracy (`1 / 4`):** Legacy 2D grid / tournament / bout references across 10 docs; `eugenics-doctrine.md:142` broke G1; zero coverage of 5-stage flow or 2D+3D Spouse/Heirs; wrong office count (`20` vs `22`).
- **(b) Visual Richness (`2 / 3`):** Missing custom `.jpg` architecture/system diagram plates and `README.md` Mermaid diagram.
- **(c) Render Integrity (`2 / 3`):** `DocMarkdown.tsx:149` broke Mermaid `-.->` dashed edges (`--(?:>|\.->|==>)`) and `:349` missed `§U.x` / `§§` clauses; `DocsBrowserView.tsx` had outdated `Vol. XVI–XVII` subtitles.

---

## 3. Prioritized Improvements (P0 / P1 / P2) & M1–M5 Traceability Matrix

| Priority | Finding / Recommendation | Target Gate | Implemented Milestone & Concrete Artifact |
|---|---|---|---|
| **P0** | Rewrite `ch3_iron_throne`, `ch_3_betrayal`, `ch3_perpetual_dynasty`, `ENDINGS.*`, `proclaimDivus`, `imperator` office/UI copy, `audienceEngine.ts`, and `/api/companion-chat` to preserve Markus Vellus's §2.10 shadow rule. | **G1 (E1)** | **M1** (`data.ts`, `religionEngine.ts`, `polityEngine.ts`, `strategyEngine.ts`, `audienceEngine.ts`, `server.ts`, `doctrineFidelity.test.ts`) + **M4** (`CompanionChatDrawer.tsx`, `PolityView.tsx`, `OfficeApplicationBanner.tsx`). |
| **P0** | Lock companion `<select>` post-takeover and prevent colliding `CompanionChatDrawer` auto-open over `BattleSummary`. | **G1 / G2** | **M4** (`src/components/CompanionChatDrawer.tsx`). |
| **P0** | Implement 5-stage `ProgressionStage` state machine (`vetting` → `citizen` → `magistrate` → `domus` → `hegemon`), fix `finalizeCitizenshipIfReady` to `+2%` (`20%` Dom) & `magistrate` (`Rank >= 2 \|\| Dom >= 26 \|\| Cycle >= 3`), fix `first_arena` (`gladiatorWins > 0`), and enforce `INT/CHA >= 5` playable floors. | **G2 (E2)** | **M1** (`types.ts`, `progressionGuide.ts`, `polityEngine.ts`, `lifeSimEngine.ts`, `attributes.ts`, `overhaulAcceptance.test.ts`). |
| **P0** | Harden `saveSystem.ts` (`coerceSavePayload` recomputing `progressionStage` & clamping `theater`) and `actionGating.ts` (`canPerformStageGatedAction`, `canLaunchCombatMission`) + pre-vetting engine guards. | **G2 / G6** | **M1** (`saveSystem.ts`, `actionGating.ts`, `polityEngine.ts`, `familyLifeEngine.ts`, `slaveEconomyEngine.ts`, `viceEngine.ts`, `warProfessionEngine.ts`). |
| **P0** | Enforce contextual DOM hiding across `App.tsx`, `PolityView.tsx`, `HouseholdHubPanel.tsx`, `WarTableView.tsx`, `CouncilView.tsx`, `CampaignObjectivesPanel.tsx` (`GuidedNextStepBanner`); remove `Skirmish` nav shortcut; dynamic `/4` vetting counter. | **G2 (E2)** | **M4** (`App.tsx`, `PolityView.tsx`, `HouseholdHubPanel.tsx`, `WarTableView.tsx`, `CouncilView.tsx`, `CampaignObjectivesPanel.tsx`). |
| **P0** | Generate all missing 2D character portraits (Spouse M/F, Heirs ×4, Examinator-III, Imperator Throne, Companions ×3, Beasts ×4, Enemies ×2, Citizens ×2) + 4 system diagram `.jpg` plates; build `characterPortraits.ts` and atomic `docs/artwork-gallery.md` (`91` plates). | **G3 (E3)** | **M1** (`characterPortraits.ts` base) + **M2** (`scripts/generate-character-and-diagram-assets.mjs`, `src/assets/images/*.jpg`, `data.ts`, `docs/artwork-gallery.md`). |
| **P0** | Build single-offscreen-`WebGLRenderer` blit (`characterSnapshotRenderer.ts` + `CharacterStage3D.tsx`) with `preserveDrawingBuffer`, `clearRect`, DPI scaling, Frame-0 paint, `IntersectionObserver`, SwiftShader throttle; enhance `rigFactory.ts`; render 2D+3D across all UI character groups (incl. Spouse & every Heir). | **G3 (E3)** | **M2** (`characterSnapshotRenderer.ts`, `CharacterStage3D.tsx`, `rigFactory.ts`, `scene3dAnimation.test.ts`) + **M4** (`PolityView.tsx`, `CharacterCustomizer.tsx`, `CompanionChatDrawer.tsx`, `CouncilView.tsx`, `WarTableView.tsx`, `CodexView.tsx`, `EnvoyDrawer.tsx`). |
| **P0** | Route all 5 mission types to `CombatArena3D`; upgrade `CombatArena3D` (30 3D tiles, click-to-move, unit/beast rigs, Guidance, Overwatch, Primes/Shields, `1–4`/`Space`, `data-testid`s); remove `TacticalCombatView`, `ArenaTournament3D`, `BeastArenaBout3D`, `sendToFight`, and real-time 3D attacks (`ImperiumWorld3DView`, `CitadelScene3D`), keeping `Ludi Cursus` non-combat racing. | **G4 (E4)** | **M3** (`CombatArena3D.tsx`, `App.tsx`, `ImperiumWorld3DView.tsx`, `CitadelScene3D.tsx`, `combatEngine.ts`, `swarmEngine.ts`, `demoWalkthrough.ts`, `companionGuide.ts`, `companionLore.ts`, `combatEngine.test.ts`). |
| **P0** | Purge retired non-AP combat references & `eugenics-doctrine.md:142` heresy across `DOCUMENTATION.md`, `README.md`, `docs/*.md`, `FieldManualModal.tsx`; document 5-stage loop, AP-only 3D combat, shadow rule, and 2D+3D galleries; add regression guards in `docs.test.ts`. | **G5 (E5)** | **M4** (`FieldManualModal.tsx`, `SwarmCommandPanel.tsx`) + **M5** (`DOCUMENTATION.md`, `README.md`, `docs/*.md`, `docs.test.ts`). |
| **P1** | Fix `DocMarkdown.tsx` Mermaid `-.->` dashed edge regex, `<br/>` split, and `§U`/`§§` clause highlighting; update `DocsBrowserView.tsx` `VOLUME_GROUPS` (`Vol. XVI–XIX`, 91 plates). | **G5 (E5)** | **M5** (`src/components/DocMarkdown.tsx`, `src/components/DocsBrowserView.tsx`). |
| **P1** | Embed 4 custom system diagram `.jpg` plates and compliant Mermaid `flowchart TD/LR` diagrams across `DOCUMENTATION.md`, `README.md`, and guides. | **G5 (E5)** | **M5** (`DOCUMENTATION.md`, `README.md`, `docs/lore-doctrine-and-culture.md`, `docs/gameplay-complete-guide.md`, `docs/family-relationships.md`, `docs/zersetzung-and-propaganda.md`, `docs/arena-breeding-gambling.md`). |
| **P1** | Declutter `TitleScreen` (`Watch Demo & Test` moved out of primary CTA), `CharacterCustomizer` (`Advanced Attributes & Dice` toggle), `Offices`/`Citizens` prioritization, and add `Advance Cycle` HUD/Overview access. | **G2 (E2)** | **M4** (`TitleScreen.tsx`, `CharacterCustomizer.tsx`, `PolityView.tsx`, `App.tsx`). |
| **P2** | Reconcile `§A.5` (`40/30/20/10`) vs. `§A.10` (`50/25/15/10` Shadow Treasury) in `optimizedCodex.ts` and docs; verify exact office (`22`) & plate (`91`) counts across all docs. | **G1 / G5** | **M1** (`optimizedCodex.ts`) + **M5** (`DOCUMENTATION.md`, `docs/lore-doctrine-and-culture.md`, `docs/finance-engine.md`, `docs/artwork-gallery.md`). |

---

## 4. Handoff to Milestone M6 (Verification & Red-Team Pass)

With M1–M5 landed:
1. Run `npm run lint`, `npm run build`, and `npm test` (including `docs.test.ts`, `artwork.test.ts`, `doctrineFidelity.test.ts`, `overhaulAcceptance.test.ts`, and `scene3dAnimation.test.ts`).
2. Update E2E suites (`tier1`–`tier4`, `app-driver.mjs`, and new `overhaul-playthrough.e2e.mjs`) plus `redTeamOverhaul.test.ts` to verify live WebGL blit frames across Spouse + Heirs, full 5-stage playthrough, AP-only `CombatArena3D` across all 5 mission types, `/api/docs` render integrity (`naturalWidth > 0`, non-zero Mermaid SVG bounding boxes), and adversarial bypass rejection to clear **G6** (`E6: 10/10`, total `≥ 90/100`).
