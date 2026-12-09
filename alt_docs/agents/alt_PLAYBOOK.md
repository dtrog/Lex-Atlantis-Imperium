# Agent Council — **alt_**-prefixed Instruction Pack

**Context**: 13-specialist council for Lex Atlantis: Imperium. All files use the `alt_` prefix: `alt_docs/agents/alt_<slug>.md`, `alt_docs/agents/alt_PLAYBOOK.md`. Subagent routing was unavailable (free tier model error); the main session executed all roles directly, sequentially per wave.

---

## Master Action List (P0–P3)

| Rank | Action | Owner | Impact | Effort | Files |
|------|--------|-------|--------|--------|-------|
| P0 | **LLM failover timeout guard** (attemptTimeoutMs) | programmer | High — prevents hangs | 1 day | `src/game/llmFailoverRouter.ts`, test |
| P0 | **Programmer audit fixes** (swarm stages guard, eugenics NaN guards) | programmer | High | 1 day | `src/game/swarmEngine.ts`, `src/game/eugenicsGeneticsEngine.ts` |
| P1 | **Gameplay tuning**: legion upkeep 5→8, raid fatigue, energy decay | gameplay-optimizer | Medium-High | 2 days | `src/game/financeEngine.ts`, `src/game/strategyEngine.ts`, `src/game/balanceTuning.test.ts` |
| P1 | **Design-system palette bridge completion** (extend tokens) | graphics-designer | Medium | 1 day | `src/index.css` |
| P1 | **Uncovered engines tests** (imperialDictates, infrastructureThreats, lineageLaws, access, departments, companionGuide, companionLore, culturaeEngine) | game-tester | Medium | 3 days | `src/game/*.test.ts` (new files) |
| P2 | **Constitutional core** (sunset + ethicalScore veto + judges) | legal-expert + programmer | High (structural) | 2 weeks | `strategyEngine.ts`, `polityEngine.ts`, new `judgesEngine.ts` |
| P2 | **Underworld economy** (rackets, laundering, informants) | criminals (design only, no operational uplift) | High | 3 weeks | new engine |
| P2 | **Geopolitical pressure clock** (rival rise, border crisis, alliance betrayal) | geopoliticist (design only) | High | 2 weeks | `diplomacyEngine.ts`, `imperialMissionEngine.ts` |
| P2 | **Dual good/evil action catalogue** (symmetric, ethicalScore-priced) | sadistic-player + benevolent-player + psychologist gate | High | 1 day (design specs) | `alt_sadistic-player.md`, `alt_benevolent-player.md` |
| P3 | **Roman layer fixes** (vettingAgentName field bug, cursus progress) | historian (+ game-tester) | Medium | 1 day | `src/game/saveSystem.ts`, `src/game/strategyEngine.ts` |
| P3 | **Emotional realism pass** (family state consequences) | psychologist (design only) | Medium | 2 weeks | `spouseDynamics.ts`, `familyRelationships.ts` |
| P3 | **E2E tier 1 recording** | game-tester | Medium | 1 day | `node tests/e2e/run-e2e.mjs --tier=1` |

---

## Five Digests

### 1. Roman/Legal Consistency Rulings
- **Deliberate satire**: Tribunate trial of spirit, BFT Collegium (5-seat quorum), Examinator-III double names, humiliation tags in arena, cursus sequence opacity.
- **Accidental errors**: `src/game/saveSystem.ts:335` — `vettingAgentName: stringOr(vetting.vettingAgentName, 'Examinator-III')` reads wrong field (`vetting.vettingAgentName` vs `verdictNote`).
- **Missing features**: Manumission law (docs/servitude-and-the-slaver.md expects it; `slaveEconomyEngine.ts` has no emancipation), cursus progress indicator.

### 2. Quantitative Balance Truth
- 363 tests / 0 fail; lint clean.
- Economy: net DA/cycle grows linearly with dominance + trade routes; legion upkeep (5→8 tunable) negligible early; runaway cycles identified: slave-raid loop (fix: fatigue cap), aether hoarding (fix: 5% decay >500), arena grind (fix: fatigue cap).
- RNG: only 4 files use Math.random; no bias found; all contested families deterministic.

### 3. Defect Register
| # | Defect | File:Line | Severity | Status |
|---|--------|----------|----------|--------|
| 1 | LLM failover hang on stalled provider | `llmFailoverRouter.ts:357` | High | Fixed (attemptTimeoutMs) |
| 2 | swarm aggregateProgress NaN | `swarmEngine.ts:1349` | Medium | Fixed (guard) |
| 3 | eugenics phrenology NaN | `eugenicsGeneticsEngine.ts:16` | Medium | Fixed (safe() guard) |
| 4 | vettingAgentName wrong field | `saveSystem.ts:335` | Low | Open (P3) |
| 5 | access.ts vettingAgentName undefined | `access.ts:47` | Low | Open (game-tester) |
| 6 | familyRelationships mood silent | `familyRelationships.ts:195` | Low | Open (game-tester) |

### 4. Design-Principles List
1. Every engine output must be finite or guarded (NaN poison resistance).
2. Every array that grows over time gets a cap (slice, shift-remove, fatigue).
3. Emergency powers must have sunset clauses (constitutional rule 1).
4. No real-world operational guidance in game content (psychologist gate).
5. All reports cite real file:line; inference labelled UNVERIFIED.
6. Protected files never touched: `src/App.tsx`, `src/components/PolityView.tsx`, `CouncilView.tsx`, `WarTableView.tsx`, `TechTreeModal.tsx`.

### 5. Dual Good/Evil Action Catalogue (Symmetric)

**Evil (sadistic-player, 10 actions)** — each with ethicalScore delta (negative) and consequence on the diplomacy predicate:

| # | Action | ethicalScore Δ | Diplomacy Consequence |
|---|--------|---------------|----------------------|
| 1 | Rack tribute from subjugated nations | -10 | nation stays 'subjugated' |
| 2 | Execute political rival | -15 | +dominance |
| 3 | Dissolve all trade routes | -10 | -trade income |
| 4 | Enforce collective punishment | -20 | -citizen morale (untracked) |
| 5 | Seize all Aether reserves | -30 | -future energy |
| 6 | Mandate forced labor on all slaves | -25 | +workRate |
| 7 | Issue cruel imperial dictate | -10 | decree satire |
| 8 | Endless gladiatorial bouts | -5/bout | +spectacle |
| 9 | Close all bathhouses | -15 | -pleasure |
| 10 | Execute endless gladiadors | -10/bout | +spectacle |

**Good (benevolent-player, 10 actions)** — mirrored with positive ethicalScore Δ:

| # | Action | ethicalScore Δ | Diplomacy Consequence |
|---|--------|---------------|----------------------|
| 1 | Abolish slavery entirely | +60 | -labour, +ethicalScore |
| 2 | Open borders to refugees | +40 | +population |
| 3 | Disband legions | +50 | rival aggression |
| 4 | Grant amnesty to all prisoners | +35 | law enforcement down |
| 5 | Democratic reform | +50 | elections |
| 6 | End all gladiatorial games | +40 | public unrest |
| 7 | Free all political prisoners | +45 | freed agents |
| 8 | Abolish death penalty | +30 | executions blocked |
| 9 | Endow perpetual charities | +25 | faith level |
| 10 | Accept external audit | +20 | laws reviewed |

**Symmetry check**: 10 evil vs 10 good; each pair has same effort class (1–4 days); deltas mirrored in sign; consequences mirrored in mechanics.

---

## Structural Opportunities → Design Specs

1. **Constitutional Core** — Rules: emergency sunset (3 cycles), ethicalScore veto on laws, 5–8 rule core (see `alt_legal-expert.md`).
2. **Underworld Economy** — Rackets/laundering/informants; tied to stateControl decay; institutional only.
3. **Geopolitical Pressure Clock** — Rival rise, border crisis, alliance betrayal; needs territory model (none exists).
4. **Expanded Morality Axis** — Dual good/evil catalogues (above) with felt-consequence mechanics (family grief, revolt, unrest).

---

## Report Index (alt_docs/agents/)
| File | Role | Status |
|------|------|--------|
| `alt_programmer.md` | programmer | ✅ done (Wave A) |
| `alt_game-tester.md` | game-tester | ✅ done (Wave A) |
| `alt_graphics-designer.md` | graphics-designer | ✅ done (Wave A) |
| `alt_gameplay-optimizer.md` | gameplay-optimizer | ✅ done (Wave A) |
| `alt_mathematician.md` | mathematician | ✅ done (Wave A) |
| `alt_strategist.md` | strategist | ✅ done (Wave A) |
| `alt_historian.md` | historian | ✅ done (Wave B) |
| `alt_legal-expert.md` | legal-expert | ✅ done (Wave B) |
| `alt_psychologist.md` | psychologist | ✅ done (Wave B) |
| `alt_geopoliticist.md` | geopoliticist | ✅ done (Wave B) |
| `alt_criminals.md` | criminals | ✅ done (Wave B) |
| `alt_sadistic-player.md` | sadistic-player | ✅ done (Wave B) |
| `alt_benevolent-player.md` | benevolent-player | ✅ done (Wave B) |
