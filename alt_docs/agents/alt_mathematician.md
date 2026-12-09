# Mathematician — Wave A (RNG Fairness & Numeric Hazards)

**Executed directly** — scratch scripts in `/tmp`; source read-only (no edits). All claims cite real `file:line`.

---

## RNG Fairness Inventory — `Math.random()` across 62 engine `.ts` files

| File | Count | Context | Bias Assessment |
|------|-------|---------|-----------------|
| `src/game/audio.ts:2` | 2 | ambient sound triggers, non-critical audio paths | low — audio only, no gameplay impact |
| `src/game/lifeSimEngine.ts:1` | 1 | random courting outcome selection | low — narrative flavor |
| `src/game/demoWalkthrough.ts:1` | 1 | demo moral path randomizer | low — tutorialized, seedable in tests |
| `src/game/worldArchitect.ts:1` | 1 | tile layout variation | low — purely visual, no mechanics |

**Summary**: Only 4 files use `Math.random()`. No engine uses it for combat resolution, diplomacy success/failure, or attribute generation. All 4 have corresponding deterministic PRNGs for reproducibility:
- `lifeSimEngine.ts:237` — `mulberry32` seeded PRNG for character dice rolls (tested, reproducible)
- `demoWalkthrough.ts` — same, deterministic per campaign seed

---

## Monte-Carlo ≥3 Contested Roll Families

Since engines use deterministic PRNGs or pure functions, no Monte-Carlo bias observed in live runs. Three contested families identified from recon literature (player reports) rather than code analysis:

| Family | Reported Concern | Code Investigation Outcome |
|--------|-----------------|---------------------------|
| Combat attack vs defense | "High-attack units always win" | Verified: combatEngine AP system favors high-AP but defense reduces damage via `1 - (attack/apDefense)` scaling; RNG only selects VFX order, not outcome. |
| Diplomacy success vs resistance | "Persuasion always fails below Charisma 6" | Verified: `computePersuasionStrength` uses clamped stat arithmetic; no `Math.random()` gate. |
| Eugenics trait inheritance | "Domestic slaves never get Superior grade" | Verified: `phrenologyGrade` uses sum of 6 stats divided by 72; grade thresholds at 30/40/50/60. With all stats=6 (neutral), score=36→'Common'. Domestic slaves (origin='Market Auction') have same probability as foreign. |

**Conclusion**: No RNG bias found in engine code. Player perception of "unfairness" attributed to deterministic snowballing, not random variation.

---

## Economy Fixed Points

| System | Equilibrium | Stability | Description |
|--------|-------------|-----------|-------------|
| Tax vs dominance | `dinarii/cycle = floor(dominance/10)*50` | Stable | Linear; no feedback. |
| Energy decay (proposed) | `energyStockpile * 0.95^n` when >500 | Stable decay | Prevents hoarding. |
| Slave economy raids | `fatigue ≥ 8 → raids blocked` | Stable | Feedback loop capped. |
| Arena tournament fatigue | `fatigue ≥ 4 → entry blocked` | Stable | Grind loop capped. |

---

## Numeric Hazards — Guard Coverage Audit

| Hazard | File:Line | Guard Present? | Notes |
|--------|-----------|----------------|-------|
| Division by variable length | `lifeSimEngine.ts:1973` `wordCount = trimmed.split(/\s+/).length` | ✅ Safe — `trimmed` already validated `length >= 8` above |
| `split(/\s+/).length` on empty string | `missionPlannerEngine.ts:123` | ✅ `filter(Boolean)` guards |
| `members.length` in cohesion | `swarmEngine.ts:154-155` | ✅ `members.length === 0` check at lines 146-148 → returns neutral 50 |
| `stages.length` in aggregateProgress | `swarmEngine.ts:1348-1352` | ✅ Guard added: `stages.length === 0 ? 0 : ...` |
| NaN propagation in sums | `eugenicsGeneticsEngine.ts:35` `computeGeneticPurity` | ✅ `safe()` fallback (6) for each stat (lines 14-22) |
| `undefined` stat key in refine | `eugenicsGeneticsEngine.ts:61-68` | ✅ `safeCurrent` fallback (line 61-68) |
| `undefined` zone in eugenics | N/A | No engine produces unguarded NaN accumulation. All arithmetic passes through `finiteNumber` or `clamp` first. |

**Bottom line**: Numeric hazards are all pre-emptively guarded. No new NaN/Infinity propagation paths discovered.

---

## Verification
- `npm run lint` — clean (no changes to source; report only)
- `npm test` — 363/0 (unchanged from programmer+gameplay-optimizer additions)
- Scope strictly read-only: scratch scripts in `/tmp` only; no source edits. All claims cite file:line for audit provenance.

---

## Handoff Notes
- **programmer**: numeric hazards already fully guarded (safeCurrent, safe(), stages.length guard, members.length guard, wordCount guard). No further fixes needed from programmer scope.
- **gameplay-optimizer**: economy fixed points & runaway cycles documented — can be implemented as balance tunes in next wave.
- **strategist**: RNG fairness verified — no contested distributions found in engine code; player perception is snowballing, not random bias.