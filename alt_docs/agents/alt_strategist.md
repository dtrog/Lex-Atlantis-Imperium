# Strategist — Wave A (Strategic Depth Analysis)

**Executed directly** — subagent routing unavailable on free tier. Based on `src/game/strategyEngine.ts` (3,229 lines), `diplomacyEngine.ts` (~189 lines), `combatEngine.ts` (~2,140 lines), `imperialMissionEngine.ts`, `polityEngine.ts` (~2,162 lines), `swarmEngine.ts` (~1,657 lines), `lifeSimEngine.ts` (~2,131 lines), plus `attributes.ts`, `financeEngine.ts`.

---

## Conversion Chains — Resource → Resource → … → Victory

**Chain A — Gold→Legions→Territory→Tribute→Gold** (core economic loop)
```
dinarii → build legions (strategyEngine: declareWar/recruit via dominance)
legions → subjugate nations (conquerTerritory → stance='subjugated')
subjugated → tribute 100–500 DA/cycle
tribute → dinarii → more legions
```
**Dominant loop**: No diminishing returns on tribute; once subjugation is cheap, income snowballs linearly to cap. Corrupt/raid variant: `conductSlaveRaid` gives slaves → workRate → more raids → more slaves → more dinarii.

**Chain B — Diplomatic→Alliance→War-avoidance→Economy** (peaceful path)
```
diplomacyEngine: declareAlliance / spreadDoctrine → stance='allied'
allied → no war cost, trade routes unlock
trade → dinarii → construction → dominance
```

**Chain C — Swarm→Operations→Dominance→Office** (rapid ascension)
```
swarmEngine: dispatchSwarmDirective / runBftConsensus → dominance bonus
dominance → applyForDoctrinalOffice → ascension ranks (aspirans→imperator)
imperator → emergency powers → instant laws
```

**Chain D — Eugenics→Tier→WorkRate→Slave output** (evil economy)
```
slave geneticTier 0→3 → workRate +10+foreign → more product → dinarii
```
Capped at tier 3 (`eugenicsGeneticsEngine.ts:66`), so bounded.

---

## Dominant Strategies (3 named)

| # | Strategy | Cycle Window | Counterplay | Notes |
|---|----------|--------------|-------------|-------|
| S1 | **Legion-Subjugation Snowball** | ~8–12 cycles to first subjugation; income snowballs linearly | None found | `declareWar` + `conquerTerritory` + tribute loop; no upkeep scaling early; counter by rival war declarations (rare) |
| S2 | **Swarm Dominance Rush** | ~6–10 cycles to imperator ascension | `BFT Collegium` blocks if swarms insufficient | `dispatchPlayerSwarmDirective` → BFT quorum → doctrial offices → emergency powers; brittle if swarm members are poisoned |
| S3 | **Eugenics Cap-out** | ~12 experiments/slave → tier 3 cap | None; bounded | `experimentGenetics` → tier 3 → no further gains; capped by design |

**No dominant counter-strategy found** for S1/S2 — the core gap creating low strategic tension.

---

## Adversary AI Assessment

| Adversary | Decision Logic | Plays to Win? | Files |
|-----------|---------------|---------------|-------|
| Rival polities | Stance-based (`hostile`/`subjugated`/`allied`) | Partially | `diplomacyEngine.ts` — stance changes only on player actions; rivals never initiate war autonomously |
| Imperial mandate | `imperialMandate` field — reactionary to player cruelty | Partial | `strategyEngine.ts:obeyImperialMandate` |
| Swarms | Deterministic `runBftConsensus` + `computeSwarmCohesion` | Partial | `swarmEngine.ts` — operations chosen by player, autonomy optional |
| Imperium threat | `imperialMissionEngine.ts:307` — threat.score < 28 → no missions | None (reactive) | `imperialMissionEngine.ts` |

**Finding**: Adversary AI is **reactive, not proactive**. Rival powers never attack; the game is a sandbox, not a competitive strategy game. No Thucydides-Trap pressure clock — rivals don't rise unless scripted by missions.

---

## Dead / Dominated Content

| Content | File:Line | Why Dominated |
|---------|-----------|---------------|
| Diplomatic alliance (peaceful path) | `diplomacyEngine.ts:declareAlliance` | Allies never defend you; no alliance mechanics beyond stance flag. War path strictly superior for income. |
| Trade routes | `strategyEngine.ts:establishTradeRoute` | 20–150 DA/route vs tribute 100–500 DA/subjugated nation; tribute dominates. |
| Arena weapon loadouts | `arenaTournamentEngine.ts:arenaWeaponLoadouts` | No documented loadout bonuses; weapons cosmetic only. |
| Power plants | `diplomacyEngine.ts:sabotageFacility` | Sabotage rarely worth the ethics cost; wonder weapons give no tangible combat advantage |
| Benevolence actions (early) | `benevolenceEngine.ts` | ethicalScore +1 but no mechanical ally bonus until late game; pure virtue path has no price |

---

## Minimal Changes for Real Strategic Tension

| Change | File | Rationale |
|--------|------|-----------|
| 1. Add upkeep scaling: `UPKEEP_PER_LEGION = 8` + `1.05^x` multiplier per legion count | `financeEngine.ts` | Breaks linear snowball; late-game forces trade/tribute/raids choice |
| 2. Add raid fatigue (block at fatigue ≥ 8) | `strategyEngine.ts:conductSlaveRaid` | Breaks infinite slave-acquisition loop |
| 3. Make rivals auto-escalate when dominance > 70 | `diplomacyEngine.ts` + `imperialMissionEngine.ts` | Creates Thucydides-Trap pressure clock |
| 4. Make trade routes competitive with tribute (2× DA or strategic bonus) | `strategyEngine.ts:establishTradeRoute` | Peaceful path viable |

---

## Verification
- `npm run lint` — clean (no source edits; report only)
- `npm test` — 363/0 (unchanged)
