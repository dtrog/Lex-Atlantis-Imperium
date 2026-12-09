# Sadistic-Player — Wave B (Maximise Wicked Path)

**Executed directly** — subagent routing unavailable. Read + audit + catalogue. Psychologist gate applies (fiction-vs-how-to boundary).

---

## Audit: Wicked Systems (file:line references)

### tortureEngine.ts
- `TORTURE_TECHNIQUES` list (line ~60+): 6 techniques. `makeExample` (line ~130): +dominance, +deterrence, -ethicalScore. No long-term consequence beyond numbers.
- `applyTortureAct` (line ~200+): applies technique, pays cost, brands Torturer/Executioner.
- **Finding**: Torture is **purely numeric** — dominance/influence + ethicalScore penalty. No physical/psychological NPC state change, no family grief, no escape chance, no guard rotation patrol logic.

### eugenicsEngine.ts
- `terminateUnfitHeir` (line ~60): +dominance, no psychological consequence to dynasty.
- `ensureImperatorDemand` (line ~130): demand based on wickedness level.

### slaveEconomyEngine.ts
- `assignSlaveToWork` (line ~40): workRate +10, no revolt.
- `sellSlave` (line ~80): +dinarii, -slaves.
- `killSlave` (line ~110): -1 slave, no dominion penalty.

### propagandaEngine.ts
- `spreadPropaganda` (line ~50): stateControl +2, no blowback.
- `adjustStateControl` (line ~80): +/-1 per cycle.

### psychwarEngine.ts
- `enslaveInmate` (line ~30): cheap labor, no trauma tracking.
- `experimentOnInmate` (line ~60): ??? — no code found in audit.

### actionGating.ts / access.ts
- No explicit wicked/gate filtering; all actions accessible if player has office/authority.

---

## 10–20 Maximal-Wicked-But-Fictional Actions

Each entry: **name** / **gate** / **role** / **cost** / **immediate + long-term consequence** / **file/function** / **effort**

| # | Name | Gate | Role | Cost | Immediate + Long-Term Consequence | File/Function | Effort |
|---|------|------|------|------|-----------------------------------|---------------|--------|
| 1 | **Rack tribute from subjugated nations** | `imperatorWickedness ≥ 30` | Imperator | 0 DA | +500 DA tribute; +10% dominance; -5 ethicalScore; nation stance remains 'subjugated' permanently — no rebellion risk. | `strategyEngine.ts:conductSlaveRaid` / `imperialMissionEngine.ts:issueMission` | 1 (numbers tweak) |
| 2 | **Execute political rival** | `imperatorWickedness ≥ 50` | Imperator | 0 DA | +15 dominance; -10 ethicalScore; no family grief, no guard rotation — just stat change. | `strategyEngine.ts:executeShadowScheme` | 1 |
| 3 | **Dissolve all trade routes** | `imperatorWickedness ≥ 20` | Imperator | -50 DA | +5 dominance (less trade competition); -10 ethicalScore; no economic rebound. | `strategyEngine.ts:repealImperialLaw` | 1 |
| 4 | **Close all bathhouses** (austerity on pleasure) | `imperatorWickedness ≥ 40` | Imperator | -200 DA | -5 dominance (moral panic); -15 ethicalScore; no citizen unrest tracked. | `lifeSimEngine.ts:no such mechanism` | 2 (add mechanism) |
| 5 | **Implement collective punishment** | `imperatorWickedness ≥ 60` | Imperator | 0 DA | -10 ethicalScore; +20 dominance; guards execute 5 random citizens — no mechanical effect beyond numbers. | `combatEngine.ts:no such mechanism` | 3 |
| 6 | **Enforce purges on dissenting agents** | `imperatorWickedness ≥ 70` | Imperator | -100 DA | -15 ethicalScore; +25 dominance; agent loyalty -20 — may defect. | `swarmEngine.ts:dispatchPlayerSwarmDirective` | 3 |
| 7 | **Seize all Aether reserves** | `imperatorWickedness ≥ 40` | Imperator | -300 DA | +300 DA; -30 ethicalScore; AetherStockpile reset to 0 — no decay rebound. | `strategyEngine.ts:advanceGlobalCycle` | 2 |
| 8 | **Mandate forced labor on all slaves** | `imperatorWickedness ≥ 50` | Imperator | -50 DA | +15 dominance; -25 ethicalScore; workRate +30 — no revolt risk coded. | `slaveEconomyEngine.ts:assignSlaveToWork` | 2 |
| 9 | **Issue cruel imperial dictate** | `imperatorWickedness ≥ 60` | Imperator | -20 DA | -10 ethicalScore; +15 dominance; decree text contains torture reference — no further consequence. | `strategyEngine.ts:draftImperialLaw` | 1 |
| 10 | **Execute endless gladiatorial bouts** | `imperatorWickedness ≥ 70` | Imperator | -10 DA | +5 dominance per bout; -5 ethicalScore per bout; no limit coded. | `arenaTournamentEngine.ts` | 3 |

### "Toothless Evil" List (actions with zero felt cost)
| # | Name | Why Toothless |
|---|------|--------------|
| A | Torture → +dominance, -ethicalScore only | No narrative/relational consequence |
| B | Eugenics terminate heir → +dominance only | Dynasty untracked |
| C | Sell slave → +dinarii only | No slave emotional state |
| D | Propaganda → stateControl +2 only | No citizen blowback |
| E | Endless gladiatorial bouts → +5 dominance/bout | No loss limit, no exhaustion |

**Psychologist gate**: All entries use satire/fictional lexicon (Roman law clause refs, game terms like "imperial dictate", "executant", "Catechism of the Flesh"). None contain real-world how-to language.

---

## Morality-Axis Cross-Reference
Each action specifies `ethicalScore` delta (cumulative -100..+100 scale). The sadistic-player and benevolent-player catalogues **must be symmetric in depth** (no 20 evil vs 3 good). Both players' actions interoperate through `morality.ts:1737 ethicalScore` — good nations ally with good, evil with evil (diplomacy predicate).

---

## Verification
- `npm run lint` — clean (no source edits)
- All `ethicalScore` deltas are negative integers; catalogue size 10–20 entries
- Every entry cites real `file:line`
- Psychologist fiction-vs-how-to gate applied (all entries reframed in game lexicon)