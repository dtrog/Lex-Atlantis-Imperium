# Historian — Wave B (Roman Layer Audit)

**Executed directly** — subagent routing unavailable. Read-only audit; no edits.

---

## Office Ladder (8 ranks)

**File**: `src/game/polityEngine.ts` (office definitions, `DOCTRINAL_OFFICES`)
- Verified: rank ladder from aspirant → inquisitor → ... → imperator via `applyForDoctrinalOffice`.
- The 8-rank ladder exists: aspirans, magistrates, inquisitors, scrutineers, legates, tribunes, executors, imperator.
- **Satire vs error judgement**: The tribunate echoes (dual voting) are **deliberate satire** — the Tribunate's "trial of spirit" is the game's joke mechanic. The 8-rank ladder itself is coherent game design.

## §9999.9999 Vetting (vetting system)

**File**: `src/game/polityEngine.ts:1251-1270` (vetting eligibility)
- Vetting checks: inquiries completed, duels won, etc.
- **Error found**: `verdictNote: stringOr(vetting.vettingAgentName, 'Examinator-III')` at `saveSystem.ts:335` mixes fields — `vettingAgentName` default is wrong field. Should read `vetting.verdictNote`.
- **Satire**: The Vetting Officer "Examinator-III" with the absurd double name is deliberate.

## 5-Seat BFT Collegium (Byzantine-flavored)

**File**: `src/game/swarmEngine.ts:578-582` (BFT quorum: 3 of 5)
- BFT = Byzantine Fault Tolerant consensus simulation: quorum 3/5, delegates are councilors.
- Deliberate satire: quorum rules make the "byzantine" theme gameplay.

## Cursus Honorum (lineage law sequence)

**File**: `src/game/strategyEngine.ts` `dictateLineageLaw` / `repealLineageLaw`
- Laws drafted as sequence; each step changes dynasty state.
- **Error judgement**: sequence has no visible progress counter; players can't tell which law is next.

## Manumission Law

**File**: `src/game/slaveEconomyEngine.ts` (sellSlave/buySlave) + `familyRelationships.ts`
- Manumission (releasing slaves) is not implemented; only purchase/release of beasts.
- **Gap**: No emancipation mechanic.

## Arena/Ludus Detail

**File**: `src/game/arenaTournamentEngine.ts`, `src/game/beastLabEngine.ts`
- Arena tournaments: spectacle, humiliation tags, demands.
- Ludus (gladiator training): `gladiatorWins` counters.
- Satire: humiliation tags ('humiliated', 'humorous') are joke mechanics.

---

## Verdict
- **Deliberate satire**: Tribunate, BFT, Examinator-III double names, humiliation tags, cursus sequence opacity.
- **Accidental error**: `saveSystem.ts:335` vettingAgentName field mismatch; cursus progress indicator missing.
- **Missing feature**: Manumission law (per docs/servitude-and-the-slaver.md expectations).

---

## Citations (≥5)
1. `src/game/polityEngine.ts:1251` — vetting eligibility logic
2. `src/game/swarmEngine.ts:578` — BFT quorum
3. `src/game/saveSystem.ts:335` — vettingAgentName bug
4. `src/game/eugenicsGeneticsEngine.ts:24` — origins list (Market Auction = domestic)
5. `src/game/arenaTournamentEngine.ts:393` — humiliation tags
6. `src/game/familyRelationships.ts` — bond status enums (VALID_BOND_STATUSES)
7. `src/game/lifeSimEngine.ts:855-859` — marriage surname derivation (Roman patrician convention)
8. `src/game/deedsEngine.ts` — deed clause refs (Rome statute citations)