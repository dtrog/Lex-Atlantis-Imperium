# Merged Corpus Design Review

**Target:** `/tmp/lex-atlantis-codex-merged.md` — `DOCUMENTATION.md` + `README.md` + all `docs/*.md`
**Mode:** REVIEW · Reviewer: `egm-design` · Standard: `feature-spec-standard.md` (EGM 0.2.0)
**Status:** Complete. No new Blocker. 5 Major and 3 Nit novel findings; the merged consistency review's torture-act Blocker and other per-document findings are carry-forward, not re-scored.

---

## Verdict

The unreviewed material contains no new Blocker. The corpus's shared counts and constants are broadly coherent, but a fresh engineer cannot always confirm built behavior from the text, and the corpus's own Documentation Contract is not enforced.

**Standard applicability:** the Feature Specification Standard's Alternatives Rule and proposal-template sections are not meaningful for as-built manuals, and their absence is not a defect.

**Dedup note:** findings already recorded under `docs/reviews/` are excluded — the torture-act API row, 22-vs-21 office matrix, cover/flanking contradiction, five-seat roster serial collisions, Psychiatrist-as-alcoholism-treatment, demo-table sub-tab labels, treasury/Aether terminology, heir-doctrine labels, race-sabotage omissions, and Peststurm's omitted Arena Fervor.

---

## Findings

### 1. [Major] Live Swarm orchestration contract under-delivers the documented 2–5 agent pool and uses a different request field

**FILE:** `docs/ai-architecture-multi-llm-and-testing.md` · IV. Multi-Agent Task Forces & BFT Swarms; VI.5 API Wire Contracts

The guide says a Swarm pools "2–5" agents and that `/api/swarm-deliberate` takes `{ directive, agents }`. The server destructures `agenda` (not `directive`) and truncates agents with `safeAgents.slice(0, 4)`. The in-game client sends `agenda` and all roster members, but a five-member custom Swarm (allowed by `swarmEngine.ts:775`) loses its fifth member's live LLM turn, and any client built from the wire table silently loses its directive because `agenda` defaults to the generic fallback.

**Engine evidence:** `src/game/swarmEngine.ts:775` (2–5 member limit); `src/components/SwarmCommandPanel.tsx:179-196` (client sends `agenda` and every member); `server.ts:2292-2338` (reads `agenda`; slices to 4).

**Minimal fix:** accept both `agenda` and `directive`; raise the cap to 5 or document "up to 4 live deliberators" and make the client drop the rest explicitly; correct the VI.5 row to `{ agenda, agents, ... }`; add a test that a 5-agent payload produces 5 agent turns.

### 2. [Major] Office "Ops/Missions" metric is undefined and collides with the separately defined Markus "missions" metric

**FILE:** `docs/gameplay-complete-guide.md` · The 22-Office Dossier Matrix; IX. Markus Vellus — Escalating Attention; `docs/eugenics-doctrine.md` · I; `docs/family-relationships.md` · VIII

The matrix's "Ops" column and the narrative "completed Operations" are never defined. The code counts only `siegesWon + regulatorsAssassinated + schemesExecuted`. The eugenics and family extracts call the same requirement "2 Missions" / "Missions ≥ 2", while the same gameplay guide defines Markus's `missions` as `stats.autonomousMissionsCompleted` and explicitly says it is "not a general mission count". A fresh reader cannot tell which stat satisfies an office.

**Engine evidence:** `src/game/polityEngine.ts:1371-1376` (office eligibility uses sieges/assassinations/schemes); `src/game/markusTutorEngine.ts:80` (`autonomousMissionsCompleted`).

**Minimal fix:** define "Operations" once in the matrix as "sieges won + regulators assassinated + schemes executed"; rename it consistently in the extracts; consider calling the Markus input "Civic Missions" to avoid the collision.

### 3. [Major] Arena guide's Skill Point timing is one win off from the engine

**FILE:** `docs/arena-breeding-gambling.md` · II.1 Squad Deployment & Rewards

The guide says a Skill Point is granted "on every even-numbered win". The engine checks `campaign.gladiatorWins % 2 === 0` before incrementing `gladiatorWins`, so the point lands on the first, third, and fifth victories (when the pre-win counter is even), not the second and fourth. `arenaDocParity.test.ts` does not pin this claim.

**Engine evidence:** `src/game/strategyEngine.ts:3371` (counter parity check), `:3375` (increment).

**Minimal fix:** change the prose to "on every victory whose pre-win `gladiatorWins` counter is even (wins 1, 3, 5, ...)" or change the engine if even-numbered wins are intended; add a parity assertion.

### 4. [Major] Ludi Monstrorum is advertised as a tech-gated bracket/eligibility but has no playable path

**FILE:** `docs/eugenics-doctrine.md` · IV.1 Gene-Vat Refinement; `docs/finance-engine.md` · III. The Four-Lane Technology Tree; `docs/arena-breeding-gambling.md` · I

The eugenics guide says `geneticTier ≥ 2` "unlocks Ludi Monstrorum eligibility"; the finance tech table and Monstrum Forge effect say it unlocks the "Ludi Monstrorum bracket"; the arena guide lists Ludi Monstrorum among spectacle cards. There is no Ludi Monstrorum card, button, or `SpectatorBout` category. The only implementation is a `spliced` race tag; the `monstrum_match` ArenaCategory literal is unused.

**Engine evidence:** `src/game/types.ts:530-542` (`monstrum_match` declared, unused), `:1607-1616` (spectator categories exclude it); `src/game/diplomacyEngine.ts:123-125` (effect text promises the bracket); `src/game/raceEngine.ts:230-231` (only a race tag); `src/game/strategyEngine.ts:3163-3170` (only four ridicule cards); `src/components/PolityView.tsx:4435-4490` (only Asyli/Captivorum/Unterkind/poultry buttons).

**Minimal fix:** implement a Ludi Monstrorum card or reword the tech effect and eugenics eligibility to "spliced-slave race entrants"; remove it from the arena spectacle list or label it condemnation lore. Add a docs test that every tech `unlocks`/`effect` string names a reachable mode or is explicitly lore.

### 5. [Major] The master Documentation Contract overstates what the parity tests actually pin

**FILE:** `DOCUMENTATION.md` · IV. Documentation Contract

The contract says "Each mechanic has one canonical owner" and "where a volatile constant is repeated for standalone in-readability, docs.test.ts asserts numeric parity with the owner." The test is an allowlist, not a general registry: it pins the spectacle tuple, Divus ladder, tithe rate, aether decay, beast origin pricing, the raid table, and one Imperator office row. It does not pin the 22-office matrix's other extracted rows, the zersetzung vs gameplay combat table, the stage thresholds repeated across DOCUMENTATION/README/gameplay/family, the arena skill-point timing, or the slave-value formula. Two current drifts (findings 3 and 7) already demonstrate that manual consistency checking is not sufficient.

**Engine evidence:** `src/game/docs.test.ts:237-278` (four tuple groups), `:334-352` (raid table; office heading and Imperator row only). The corpus has no build/commit stamp in `DOCUMENTATION.md` §V.

**Minimal fix:** narrow the contract to the exact pinned tuples, or add a machine-readable owner/parity registry with a test per duplicated tuple (office dossiers vs `polityEngine`, combat table vs `combatEngine`, stage thresholds vs `progressionGuide`, skill point, slave value). Add a "verified against <git sha>/build" stamp to §V.

### 6. [Nit] Family guide both denies and describes an heir "loyalty fissure" mechanic

**FILE:** `docs/family-relationships.md` · V. Cyber-Domus Data Sovereignty, Dialogic Kinship & Deterministic Dice

Bullet 1 says "there is no Domus-server infiltration, heir loyalty-fissure, or Data Integrity Score mechanic in the current build." The next bullet describes a loyalty fissure opening inside the Domus and a Psychiatrist adjudicating it, with no "Lore only" label. No engine implements it, and the first bullet's caveat does not cover the second.

**Minimal fix:** label the second bullet "Lore only" or delete it; adopt one explicit lore-only convention across the corpus and enforce it in `docs.test.ts`.

### 7. [Nit] Servitude's "exact" appraisal formula contradicts its own §IV and the engine's term-wise rounding

**FILE:** `docs/servitude-and-the-slaver.md` · VII. Complete Formula Reference; IV. Market Valuation

Section VII says `round(60 + workRate/5 + health/5)`; Section IV says `60 + round(workRate / 5) + round(health / 5)`. The engine rounds each term before summing, so a 43-workRate / 88-health captive appraises at 87 DA, not 86.

**Engine evidence:** `src/game/slaveEconomyEngine.ts:33-40`.

**Minimal fix:** change the §VII table to the term-wise formula and add a fractional-stat test.

### 8. [Nit] The blanket "enforced at engine/save-load boundaries" claim is not true for several actions

**FILE:** `docs/gameplay-complete-guide.md` · XII.4 Contextual UI & Engine Stage Gating; `docs/servitude-and-the-slaver.md` · I

The guide says locked actions are "enforced at engine/save-load boundaries." `conductSlaveRaid` has no stage gate (the test suite intentionally asserts an aspirans campaign may raid), and `disposeRemains` never calls `canTendTheDead`; both are gated only by their UI surfaces. The Ludi Cursus entry already discloses its UI-only gate, so the corpus knows how to state this boundary; the servitude/undertaker cases do not.

**Engine evidence:** `src/game/strategyEngine.ts:1741` (no stage-gate call); `src/game/strategyEngine.test.ts:41-45` (aspirans raid allowed); `src/game/undertakerEngine.ts:42-44` (gate function), `:47` (dispose ignores it); `src/components/PolityView.tsx:1508` (UI uses the gate).

**Minimal fix:** either add the engine guards or reword §XII.4 to "UI-gated, with engine guards where listed"; disclose each UI-only gate next to its feature as Ludi Cursus does.

---

## Checked and consistent

91 plates (68 foundational + 19 portraits + 4 diagrams); 24 demo steps; 30-node/54-SP Schola totals; 25 beasts/4 bloodlines; 9 music moods/5 layers; 11 Zersetzung techniques; 8 propaganda techniques; 9 swarm specialties and 9 operative roles; five stage thresholds; office numeric rows; faith gates; 40/25 tribute-upkeep; Pragmatic Tithe 0.4; Purgatio 60/+22/−5; arena card purses; standard gladiator rewards except Skill Point timing; race odds/purse formulas; slave income/rations/mortality; beast training/breeding/splicing/cloning; Wunderwaffen costs and effects except Peststurm; AI router model names, 35s/120s timeouts, and 45s/5m/30s cooldowns; 2D+3D gallery claims.

---

## Paths read

`/tmp/lex-atlantis-codex-merged.md`, `DOCUMENTATION.md`, `README.md`, all `docs/*.md`, and the engines/UI/tests listed in the reviewer's full pass — including `src/game/polityEngine.ts`, `progressionGuide.ts`, `actionGating.ts`, `strategyEngine.ts`, `combatEngine.ts`, `financeEngine.ts`, `diplomacyEngine.ts`, `psychwarEngine.ts`, `swarmEngine.ts`, `slaveEconomyEngine.ts`, `raceEngine.ts`, `eugenicsGeneticsEngine.ts`, `eugenicsEngine.ts`, `religionEngine.ts`, `familyRelationships.ts`, `spouseDynamics.ts`, `familyLifeEngine.ts`, `familySale.ts`, `undertakerEngine.ts`, `propagandaEngine.ts`, `tortureEngine.ts`, `stateSecurityEngine.ts`, `maintenance.ts`, `titheEngine.ts`, `arenaCircuitEngine.ts`, `markusTutorEngine.ts`, `operativeEngine.ts`, `imperialMissionEngine.ts`, `missionPlannerEngine.ts`, `infrastructureThreats.ts`, `musicEngine.ts`, `docs.test.ts`, `artwork.test.ts`, `arenaDocParity.test.ts`, `gladiatorRewards.test.ts`, `strategyEngine.test.ts`, `data.ts`, `types.ts`, `server.ts`, `src/components/SwarmCommandPanel.tsx`, `PolityView.tsx`, `CombatArena3D.tsx`, `WarTableView.tsx`, `App.tsx`, plus the existing review reports.
