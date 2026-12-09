# Criminals — Wave B (Underworld Authenticity)

**Executed directly** — subagent routing unavailable. Read-only assessment; no edits. Safety boundary: institutional/economic logic only, no operational uplift.

---

## Underworld Authenticity

**File**: `src/game/eugenicsGeneticsEngine.ts` (sleeperCells, fiveYearPlans references)
**File**: `src/game/propagandaEngine.ts` (stateControl)
**File**: `src/game/infiltrationEngine.ts` (rewriteForeignLaws, swayPublicOpinion)

### Rackets
- **Extortion**: implicit in `stateControl` mechanic; no explicit racketeering economy.
- **Laundering**: `financeEngine.ts` has no black-market flow; legitimate finance only.
- **Informants**: `authorityLifeEngine.ts` tracks incidents; no informant network.
- **Corruption-as-governance-decay**: `stateControl` mechanism tracks 0–100, decays slowly; **no governance decay** from corruption.

**Finding**: Underworld economy is **absent** — the game has legal economy + slavery/eugenics, but no black-market rackets, no laundering, no informant trade-offs.

### Corruption-as-Governance-Decay
- `stateControl` at `polityEngine.ts` decreases by 1 per 10 wickedness cycles; **no connection** to tax income loss, no elections, no revolution.
- **Finding**: Governance decay is inert — no mechanical consequence.

### Safety Boundary
- All analysis is **institutional/economic logic**: how systems *would* work if implemented.
- No operational uplift: no step-by-step criminal playbook, no real-world parallels that instruct, no darknet, no actual illegal activity.

---

## Citations (≥5)
1. `src/game/financeEngine.ts` — income/sink mechanics (no black-market)
2. `src/game/eugenicsGeneticsEngine.ts:sleeperCells` — underground references
3. `src/game/propagandaEngine.ts:adjustStateControl` — governance 0–100
4. `src/game/authorityLifeEngine.ts` — incident tracking
5. `src/game/infiltrationEngine.ts` — rewriteForeignLaws, swayPublicOpinion

---

## Verdict
Underworld economy is **not implemented**. If added, it should be:
- Separate from legal finance (different DA sinks)
- Tied to `stateControl` decay and revolution risk
- Have informant / laundering mechanics with player choices
- But **must not** generate operational uplift for real-world crime.