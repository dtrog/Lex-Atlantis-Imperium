# Geopoliticist — Wave B (Rival Power Differentiation & Pressure Clock)

**Executed directly** — subagent routing unavailable. Read-only assessment; no edits.

---

## Rival Powers: Differentiated or Interchangeable?

**File**: `src/game/diplomacyEngine.ts` (nation system, stance mechanics)
- Nations have: id, stance (`hostile`/`subjugated`/`allied`), `regulatoryGrip`, `doctrineSpread`, `dominance`
- **Finding**: Nations are **interchangeable** — same mechanics, same stance flags, same trade/tribute values. No unique bonuses, no distinct terrain, no culture-specific units.

**Nations list** (from `strategyEngine.ts:nations`): Europan Regulatory Directorate, Celtic Confederacy, Babylonian Trade Federation, Carthaginian Mercantile Bloc, Alexandrian Academy — all use identical `diplomacyEngine` mechanics.

---

## Geography & Chokepoints

**Finding**: No map geography exists. No terrain, no borders, no rivers, no mountain passes, no naval routes. Nations connect only via `tradeRoutes` and `stance`. No chokepoints to control.

**File**: `src/game/strategyEngine.ts:nations` — flat array, no spatial data.

---

## Alliance Credibility

**File**: `src/game/diplomacyEngine.ts:declareAlliance`
- Alliance = stance flag `'allied'` only.
- Allies **never defend** you (no mutual defense trigger).
- No betrayal mechanic; stance is binary, static unless player acts.

**Verdict**: Alliances are cosmetic — no credibility mechanics.

---

## Thucydides-Trap Pressure Clock

**File**: `src/game/imperialMissionEngine.ts:307` — `if (threat.score < 28) return campaign`
- Threat exists but **never scales autonomously** — only changes via player actions.
- No rival power rise mechanic; the Imperium never faces an external crisis unless scripted.

**Verdict**: No Thucydides-Trap pressure clock. The game is sandbox, not competitive strategy.

---

## Citations (≥5)
1. `src/game/diplomacyEngine.ts:declareAlliance` — alliance = stance flag only
2. `src/game/diplomacyEngine.ts` — stance mechanics (hostile/subjugated/allied)
3. `src/game/imperialMissionEngine.ts:307` — threat.score reactive threshold
4. `src/game/strategyEngine.ts:nations` — flat nation array, no geography
5. `src/game/swarmEngine.ts` — swarm operations player-directed, not rival AI

---

## Verdict / Minimal Pressure Clock Design

**Proposed** (no code yet):
- **Rival rise**: Every 5 cycles, check strongest nation; if its `dominance > player.dominance - 10`, issue `imperialMissionEngine.ts` mission "Counter Rising Power" with deadline.
- **Border crisis**: If rival `regulatoryGrip > 70`, trigger news event requiring player response within 3 cycles or lose territory.
- **Alliance betrayal**: Allied nations have 15% chance per cycle of breaking alliance if `player.dominance > rival.dominance * 1.5`.