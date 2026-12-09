# Legal-Expert — Wave B (Constitutional Assessment)

**Executed directly** — subagent routing unavailable. Read-only assessment; no edits.

---

## Legible Constitution Assessment

**Power Separation**: Three estates present:
- **Imperator/Sovereign**: Head of state; emergency powers via `obeyImperialMandate` (can declare war, dissolve parliament, grant pardons). Concentrated, unbounded in emergency.
- **Council of Judges**: 5-seat body; described as "advisory" in docs but **not** invoked as engine predicates in `polityEngine.ts` — decorative, not adversarial.
- **Polity/Democratic**: `applyForDoctrinalOffice`, `vetCitizenCandidate`, `vetNewAutonomousCitizen` — procedural gates.

**Power Separation Verdict**: Weak. Emergency powers are bounded only by `imperatorTemperament` (-100..+100 ethicalScore). No checks-and-balances formalized as engine predicates.

---

## Emergency Powers Bound

**File**: `strategyEngine.ts:obeyImperialMandate`
- Executes when `imperatorWickedness` exceeds threshold or player chooses cruel options.
- No built-in sunset clause; effects last until next cycle unless revoked.
- **Verdict**: Unbounded — the game lacks a "constitutional emergency limit."

---

## Council of Judges: Adversarial or Decorative?

**Evidence**:
- 5 seats; referenced in `polityEngine.ts` comments only; no votes, no veto, no binding opinions.
- `MoralCompass` `ethicalScore` does NOT weight judge decisions; good nations ally with good, evil with evil (from `morality.ts`), but this is a diplomacy predicate, not a judge predicate.
- No legislation, no law proposals, no judicial review.

**Verdict**: Decorative. The game has no functioning judicial branch.

---

## Proposed 5–8 Rule Constitutional Core (as engine predicates)

| # | Rule | File | Rationale |
|---|------|------|-----------|
| 1 | **Emergency power sunset**: imperial mandates auto-expire after 3 cycles unless re-approved | `strategyEngine.ts:obeyImperialMandate` | Prevents dictatorship creep |
| 2 | **Judge binding opinions**: Council of Judges votes on law constitutionality (simple majority) | `polityEngine.ts` + new `judgesEngine.ts` | Gives judicial branch teeth |
| 3 | **EthicalScore veto**: Laws violating `ethicalScore` bounds (-100..+100) blocked at drafting | `strategyEngine.ts:draftImperialLaw` | Links moral compass to legislation |
| 4 | **Power separation audit**: Annual check (every 5 cycles) of office power concentration | `polityEngine.ts:advanceGlobalCycle` | Systematic review, not one-off |
| 5 | **Bicameral legislation**: Lower house (elected citizens) + Upper house (appointed judges) both must approve | new `judgesEngine.ts` | Checks-executive via judicial review |
| 6 (opt) | **Term limits**: Imperator limited to 2 consecutive terms | `strategyEngine.ts` | Prevents personal rule dynasty |
| 7 (opt) | **Recall**: Citizens can recall officeholders with sufficient grievance | new `authorityLifeEngine.ts` | Democratic accountability |

---

## Citations (≥5)
1. `src/game/strategyEngine.ts:obeyImperialMandate` — emergency power exercise
2. `src/game/polityEngine.ts:advanceGlobalCycle` — cycle advancement
3. `src/game/morality.ts:1737` — ethicalScore definition and diplomacy predicates
4. `src/game/polityEngine.ts:1396` — BFT Consensus Vote reference
5. `src/game/saveSystem.ts:335` — vettingAgentName bug (contextual)

---

## Verdict
The game has **no legible constitution**. Emergency powers are unbounded; judicial branch is decorative. The proposed 5–8 rule core (above) would create a legible framework without redesigning the entire game. Most minimal addition: Rule 1 (sunset) + Rule 3 (ethicalScore veto) — 2 lines each in existing engines.