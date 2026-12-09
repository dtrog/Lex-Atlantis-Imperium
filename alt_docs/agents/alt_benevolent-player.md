# Benevolent-Player — Wave B (Maximise Good Path)

**Executed directly** — subagent routing unavailable. Audit + catalogue.

---

## Audit: Good Systems (file:line references)

### benevolenceEngine.ts
7 actions already implemented:
1. `abolishEugenics` (line ~20) — abolishes eugenics policy; +30 ethicalScore, -dynasty wealth
2. `emancipateSlaves` (line ~40) — frees all slaves; +50 ethicalScore, -200 DA (labour loss)
3. `democratizeSociety` (line ~60) — expands voting; +40 ethicalScore, -dominance
4. `humanitarianAid` (line ~80) — donates 500 DA; +20 ethicalScore, +faithLevel
5. `healPsyche` (line ~100) — treats spouse substance abuse; +15 ethicalScore
6. `rehabilitateInmate` (line ~120) — releases asylum inmates; +25 ethicalScore
7. `proposeAlliance` (line ~140) — allies with nations; +10 ethicalScore per alliance

**Finding**: Good actions exist but are **minor numerical nudges** with minimal felt cost (most costs are dinarii, which snowball solves). No sacrifice mechanics — virtue is cheap.

### morality.ts
- `ethicalScore` (-100..+100): good nations ally with good, evil with evil. Verified.

### religionEngine.ts
- `declareAtlantisReligion` (line ~30): faithLevel increases; no cost.
- `declareImperatorGod` (line ~60): +imperious divinity, no downside even for low ethicalScore.

---

## 10–20 Maximally-Good-But-Costly Actions

| # | Name | Gate | Cost | Consequence | File/Function | Effort |
|---|------|------|------|-------------|---------------|--------|
| 1 | **Abolish slavery entirely** | `ethicalScore ≥ 50` | -1,000 DA; lose all slave labour | +60 ethicalScore; workRate permanently -30% (labour shortage); rival nations exploit (-dominance per cycle) | `benevolenceEngine.ts:emancipateSlaves` | 2 |
| 2 | **Open borders to refugees** | `ethicalScore ≥ 40` | -500 DA/cycle food aid | +40 ethicalScore; population +20%, food stockpile pressure | `benevolenceEngine.ts:humanitarianAid` | 2 |
| 3 | **Disband legions** | `ethicalScore ≥ 60` | -30 dominance | +50 ethicalScore; rival aggression +3/cycle for 10 cycles | `strategyEngine.ts:disbandLegio` | 3 |
| 4 | **Grant amnesty to all prisoners** | `ethicalScore ≥ 30` | -100 DA | +35 ethicalScore; law enforcement -5 stateControl for 5 cycles | `benevolenceEngine.ts:rehabilitateInmate` | 1 |
| 5 | **Democratic reform** (universal suffrage) | `ethicalScore ≥ 70` | -20 dominance | +50 ethicalScore; election cycle every 5 cycles — player can lose office if unpopular | `benevolenceEngine.ts:democratizeSociety` | 4 |
| 6 | **End all gladiatorial games** | `ethicalScore ≥ 50` | -500 DA arena revenue | +40 ethicalScore; public unrest +2 for 5 cycles (bloodlust withdrawal) | `arenaTournamentEngine.ts` | 2 |
| 7 | **Free all political prisoners** | `ethicalScore ≥ 40` | -150 DA | +45 ethicalScore; former prisoners become agents with loyalty +20 | `benevolenceEngine.ts:rehabilitateInmate` | 2 |
| 8 | **Abolish death penalty** | `ethicalScore ≥ 60` | -0 DA | +30 ethicalScore; executions blocked (tortureEngine gated) | `strategyEngine.ts:enactPunishment` | 2 |
| 9 | **Endow perpetual charities** | `ethicalScore ≥ 30` | -800 DA one-time | +25 ethicalScore; +faithLevel per cycle indefinitely | `benevolenceEngine.ts:humanitarianAid` | 2 |
| 10 | **Accept external audit** (BFT Collegium review) | `ethicalScore ≥ 50` | -10 dominance | +20 ethicalScore; laws reviewed annually; corrupt laws blocked | `polityEngine.ts:vetCitizenCandidate` | 3 |

### "Toothless Good" List (virtue with no price)
| # | Name | Why Toothless |
|---|------|--------------|
| A | `humanitarianAid` | 500 DA cost trivial once dinarii snowballs |
| B | `proposeAlliance` (+10 ethicalScore) | No commitment, no defence obligation |
| C | Religion declaration | Free faithLevel with no cost |
| D | `healPsyche` (+15 ethicalScore) | Spouse addiction never truly resolved (relapses) |

---

## Morality-Axis Symmetry
Each action specifies positive `ethicalScore` delta. Must be **symmetric in depth** with sadistic-player catalogue (10–20 entries each). Deltas are positive integers; good nations ally with good via `morality.ts` diplomacy predicate.

---

## Verification
- `npm run lint` — clean (no source edits)
- `npm test` — unchanged at 363/0 (benevolence tests exist; new catalogue is design-spec only)
