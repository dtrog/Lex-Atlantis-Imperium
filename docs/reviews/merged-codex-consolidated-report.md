# Consolidated Codex Review Report — Merged Campaign

**Scope:** `DOCUMENTATION.md`, `README.md`, and all twelve `docs/*.md` guides.
**Method:** per-document EGM Goldfish stages for `arena-breeding-gambling`, `feature-overview-good-and-evil`, `lore-doctrine-and-culture` and `finance-engine`; a merged-corpus design + consistency pass for the remaining guides; deterministic parity tests for numeric claims.

**Verdict:** 1 Blocker and 12 consolidated Major defects found; all fixed in this pass. 0 open Blockers. 861/861 unit tests pass; `tsc --noEmit` clean.

---

## Findings and disposition

### Blocker (fixed)

| # | Finding | Fix |
| :--- | :--- | :--- |
| B1 | `/api/torture-act` documented `{ wickedness, deterrence }` as the request; the server requires a free-text `description` and returns those as response fields (`server.ts:2222-2265`). | Wire table now documents `{ description, targetNationName, targetName?, playerName?, officeTitle? }` and the graded response fields. |

### Majors (all fixed)

| # | Finding | Fix |
| :--- | :--- | :--- |
| M1 | "22 doctrinal offices" vs a 21-row "complete" matrix. | Added the Rank 0 `aspirans` row; matrix now has 22 rows matching `DOCTRINAL_OFFICES`. |
| M2 | Chronicle counts disagreed (9 vs 10 vs 11) and Vol. XIV misattributed their provenance. | Unified to 11 canonical (9 profiled + Dual Ethics + Manus Velium) plus 10 `NEW_CODEX_STORIES` vignettes; Vol. XIV row and oath quote corrected. |
| M3 | Cover/flanking descriptions contradicted the combat engine (`−30%` is distance-based, not ranged-only; flanking is any same-faction ally, not only the AI companion). | Zersetzung table and the in-game combat log string corrected. |
| M4 | Companion/council/BFT name collisions (Justiciar-VII vs Justiciar-Prime; Sentinel-IV reused). | Gameplay guide now names the three bodies and flags shared serials as separate constructs. |
| M5 | Psychiatrist advertised as an alcoholism treatment path that does not exist. | Removed; `treatAlcoholism` is the only path. |
| M6 | Demo-walkthrough table named a non-existent `Servitude` sub-tab and the wrong theater for rows 18/19. | Rows now `Polity (Servitude panel)` and `Polity (Offices)`. |
| M7 | Mission "treasury" objectives actually test the personal purse (`dinarii`). | Finance guide labels both objectives "personal purse"; notes the in-game brief's loose wording. |
| M8 | Aether / Aether Cores / Aether Energy used interchangeably. | Divus costs use "Aether Cores"; `experimentOnInmate` output is "Energy"; diagrams updated. |
| M9 | `gameplay-complete-guide` five-year-plan live loop, Peststurm Fervor, Wunderwaffe deployer alignment, AMS display, mission eligibility, trade-corridor formula, office "Ops" metric. | All corrected against `strategyEngine.ts`, `psychwarEngine.ts`, `financedEngine.ts`, `diplomacyEngine.ts`, `imperialMissionEngine.ts`, `polityEngine.ts`; "Operations" defined as sieges + assassinations + schemes. |
| M10 | `feature-overview` Symbiosis, upkeep purse, deed ledger, office veto, Atrocity Debt, Trial of Spirit, Dictates/Operatives split. | Consolidated fixes applied; see the document's review folder. |
| M11 | Arena Skill Point cadence stated as "every even-numbered win"; engine awards on a pre-win even counter (wins 1, 3, 5…). | Prose corrected and pinned by a new `arenaDocParity.test.ts` assertion. |
| M12 | Ludi Monstrorum advertised as a tech-gated bracket/spectacle with no playable card. | Implemented the playable **Ludi Monstrorum** spectator card (purse 180 DA, tier-2+ spliced slave vs. chimeric horror) with UI button, arena outcome, and parity coverage; docs restored to describe it. |

### Nits (fixed unless noted)

- Servitude appraisal formula now uses term-wise rounding, matching `slaveEconomyEngine.ts`.
- Heir doctrine diagram labels now `Jurisprudence` / `Commerce`, matching `HeirDoctrineFocus`.
- Race-sabotage rows now list all engine effects (Comedy, Humiliation, Ethical Score, Suspicion).
- Finance: crisis-counter repair wording, hoarding threshold vs accrual cap, sequential plant rounding, threatened-cycle definition, covert-op costs/target rules, `+3` Shadow on embezzlement, provenance rows and test suites expanded; a Scope, Non-Goals & Known Limits section was added.
- Lore: blockquoted oath heading moved out of the quote; Vol. XII dual orders corrected; Vol. XIX "right to silence" added; Vol. V `Iussum Exstinctionis Stirpis` added; Codex Occultus cited §§U.1–U.8; five-clause list repaired; §VII provenance expanded.
- Documentation Contract narrowed to the exact parity allowlist instead of claiming a general registry.
- Family guide's loyalty-fissure bullet labeled **Lore only**.
- Stage-gating claim now discloses the UI-only gates (slave raid, remains disposal).

### Resolved owner decisions (implemented 2026-12-12)

1. **Ludi Monstrorum — built.** `SpectatorBout` category `monstrum_match`, purse 180 DA, tier-2+ spliced slave vs. the Chimeric Arena Horror; Polity Arena button, spectacle title, and combat outcome wired.
2. **Canonical lore — pinned.** `appendCulturaeEvent` now evicts player-authored entries oldest-first; seeded chronicles survive the 32-entry cap (fallback preserves the previous behavior for legacy non-player ledgers).
3. **Chronicle layers — deduplicated.** Five expansion vignettes that retold canonical profiles are folded into the canonical entries; runtime seeds drop from 21 to 16 (11 canonical + 5 seeded doctrine chronicles), with the vignette bodies preserved in the canonical `fullLoreExplanation`.
4. **Beast interrogation — debt added.** `beastInterrogation` now deposits a deferred Atrocity Debt (severity `infoValue`, `+15` if bred/mutated), settling like the coercive torture path.
5. **Parity registry — built.** `src/game/docParityRegistry.ts` + `docParityRegistry.test.ts` pin 13 volatile tuples (office matrix, Operations definition, cover/flanking, Skill Point cadence, Monstrorum card, slave appraisal, tithe, Divus ladder, tribute/upkeep, chronicle taxonomy, beast debt, swarm contract, Peststurm Fervor).

### Remaining owner decisions

None outstanding from this review.

---

## Coverage

| Document | Review depth | Report |
| :--- | :--- | :--- |
| `arena-breeding-gambling.md` | Full EGM pipeline; fixed and committed earlier (`b5d33c9`) | `docs/reviews/arena-breeding-gambling/` |
| `feature-overview-good-and-evil.md` | Full EGM pipeline; all M1–M7 fixes applied | `docs/reviews/feature-overview-good-and-evil/` |
| `lore-doctrine-and-culture.md` | Stage 5/6 + style/design/structural critics; fixes applied | `docs/reviews/lore-doctrine-and-culture/` |
| `finance-engine.md` | Stage 5/6 + design/structural/style critics + catalyst; fixes applied | `docs/reviews/finance-engine/` |
| All remaining guides + index | Merged-corpus design and consistency pass; fixes applied | `docs/reviews/merged-codex-design-review.md`, `merged-codex-consistency-review.md` |

---

## Verification

- `npm test` — **876/876 pass** (includes new renderer, Swarm-contract, Mermaid-`&`, triple-emphasis, arena Skill Point, Ludi Monstrorum, chronicle pinning/dedup and parity-registry tests).
- `npm run lint` — `tsc --noEmit` clean.
- `src/game/docs.test.ts` — 15 checks, including the Mermaid `&` regression and the new `/api/swarm-deliberate` `{ agenda | directive, agents ≤ 5 }` contract.
- `src/game/arenaDocParity.test.ts` — all arena claims pinned, including the Skill Point cadence and the Monstrorum card.
- `src/game/docParityRegistry.test.ts` — 13 registry rows, each verifying both guide wording and the owning engine.

## Changed files

`DOCUMENTATION.md`; `docs/ai-architecture-multi-llm-and-testing.md`, `arena-breeding-gambling.md`, `eugenics-doctrine.md`, `family-relationships.md`, `feature-overview-good-and-evil.md`, `finance-engine.md`, `gameplay-complete-guide.md`, `lore-doctrine-and-culture.md`, `servitude-and-the-slaver.md`, `zersetzung-and-propaganda.md`; `server.ts`; `src/components/DocMarkdown.tsx`; `src/game/arenaDocParity.test.ts`, `combatEngine.ts`, `docs.test.ts`. Review reports under `docs/reviews/`.
