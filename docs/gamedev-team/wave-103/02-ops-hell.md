# Wave 103 — Ops & Hell report

Lane B (w103-ops) · shared task task-106 · expansion E2 "Extra missions + hell escalation" · 2026-12-25

## Verdict

**PASS — Lane B scope is implemented and independently verified.**

- `npm run lint` → exit 0 (`tsc --noEmit`, no diagnostics).
- `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts src/game/madchenHell.test.ts` → exit 0;
  2 test files, 2 pass, 0 fail: `madchenOperations.test.ts — 18 cases` (was 12; +6 new E2 cases) and
  `madchenHell.test.ts — 7 cases` (new file).
- `chanceryVeil.test.ts` exit 0 (unaffected consumer).
- `progressionGuide.test.ts` exits 1 on exactly the predicted pin: `W2-ONBOARD-01 … 3 !== 1` (the panel now
  renders 7 ops → 3 blocked reason rows at its BL-22 fixture). The 7-button `MadchenOperationsPanel` gating
  and this pin are lead-integration items; not edited by Lane B.
- The new `stepMadchenHell` is **exported but not yet called in `strategyEngine.ts`** (lead owns the one-line
  cycle wiring). Until that lands, notoriety only accumulates on the Mädchen; no reprisal fires in a real cycle.
  This is the only reason the end-to-end verdict is "scope pass, integration pending", not "live complete".

## Evidence inspected

Sources read (before editing):

- `docs/gamedev-team/wave-103/00-design.md` §E2 (all frozen op numbers, notoriety table, reprisal lines,
  decay 5/cycle, heat lock 80, acceptance) and the Cross-cutting rules + lane map.
- `src/game/madchenOperations.ts` (289 lines before the edit): `MADCHEN_OPERATIONS` 3-rung ladder,
  `madchenOperationReadiness` gates, `performMadchenOperation` heat/bloodlust/nation-delta ternaries, message
  branches, `recordDeed` calls, `decayMadchenHeat`.
- `src/game/madchenOperations.test.ts` (470 lines before the edit): consolidated `CASES` harness
  (`test('madchenOperations.test.ts — 12 cases')`), fixtures `PROFILE`, `GIRL` (`heir_blade`), `campaign()`,
  `blooded()`, `withBloodlust()`, `withHeat()`, and the `DARK-87-02` copy pin (assassination `/\+10 notoriety/`,
  `/\+25 heat/`).
- `src/game/types.ts`: `MadchenOperationRecord`, `DynastyHeir.madchen`, `DynastyState`, `PolityChronicleEntry`,
  `EndingId`.
- `src/game/deedsEngine.ts`: `recordDeed`, deed catalogue (`execution` ethical −18, `zersetzung` ethical −16,
  `assassination` ethical −20), `computeNotorietyFromDeeds`.
- `src/game/strategyEngine.ts` cycle tail: `stepMadchenKeeper(cycled)` →
  `stepCensus(decayMadchenHeat(stepChanceryVeils(...)))` (the E2 hook is not there yet).
- `src/game/madchenKeeper.ts`: `madchenNotorietyOf` (line 210) and `keeperOutburstTier` (line 241) — E6 already
  reads Lane B's `madchen.notoriety`.
- `src/game/progressionGuide.test.ts` W2-ONBOARD-01, `src/game/progressionGuide.ts` next-rung picker,
  `src/components/MadchenOperationsPanel.tsx` (mapping `MADCHEN_OPERATIONS`),
  `scripts/test-parity-manifest.json` lines 3055–3075 (`madchenOperations.test.ts` entry: logicalCaseCount 12).

Commands run (final state):

- `npm run lint` → exit 0.
- `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts src/game/madchenHell.test.ts` → exit 0;
  `✔ madchenHell.test.ts — 7 cases`, `✔ madchenOperations.test.ts — 18 cases`; tests 2 / pass 2 / fail 0 (1.54 s).
- `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts` → exit 0; tests 1 / pass 1 / fail 0.
- `./node_modules/.bin/tsx --test src/game/madchenHell.test.ts` → exit 0; tests 1 / pass 1 / fail 0.
- `./node_modules/.bin/tsx --test src/game/chanceryVeil.test.ts` → exit 0.
- `./node_modules/.bin/tsx --test src/game/progressionGuide.test.ts` → exit 1, only the lead-owned `3 !== 1`
  count (`W2-ONBOARD-01 … one blocked rung, one reason`).

## Findings

### 1. Frozen E2 operation table — implemented (`src/game/madchenOperations.ts`)

`MADCHEN_OPERATIONS` (line 34) is now the ordered 7-rung list: sabotage, bombing, assassination, **kidnapping,
arson, garrison_turn, spectacle_execution** (new defs at lines 60, 68, 76, 84; appended after assassination,
all foreign-nation targets, no ladder prerequisite).

| kind | cost DA | baseChance | bloodCost | success nation deltas | heat on success | hell notoriety |
|---|---:|---:|---:|---|---:|---:|
| kidnapping | 70 | 0.58 | 20 | stability −8, infiltration +6 | 8 | 8 |
| arson | 80 | 0.55 | 22 | stability −12, garrisonPower −6 | 12 | 10 |
| garrison_turn | 120 | 0.48 | 30 | garrisonPower −15, infiltration +10 | 14 | 12 |
| spectacle_execution | 140 | 0.45 | 45 | stability −20 (regulator stays alive) | 25 | 18 |

- New single-source tables: `MADCHEN_OPERATION_NATION_DELTAS` (line 97), `MADCHEN_OPERATION_HEAT_ON_SUCCESS`
  (line 112), success copy `madchenOperationSuccessMessage` (line 123).
- `performMadchenOperation` now writes `madchen.notoriety` (lines 337–341, written at line 364):
  `clamp(madchenNotoriety(heir) + (success ? MADCHEN_OPERATION_NOTORIETY[kind] : 0), 0, 100)` — success only,
  failure leaves the value untouched. Per-kind values: sabotage 4, bombing 8, assassination 18, kidnapping 8,
  arson 10, garrison_turn 12, spectacle_execution 18.
- Shared heat lock 80 is the existing general `madchenHeat(heir) >= MADCHEN_OPERATION_HEAT_LOCK` check — no
  `kind` condition, so the new ops are gated by it without code changes (tested: heat 79 ok / 80 locked for all
  four).
- Standing refusal gates (Elite graduation, First Blood, bloodlust price, living regulator, coin, target
  existence) apply unchanged to the new kinds; the heat-lock reason text stays the existing one.
- Deeds: the three non-lethal ops record `zersetzung`; `spectacle_execution` records `execution` (it is a
  killing staged for the crowd) — line 379. The legacy deed-driven `campaign.notoriety` (−ethical/2) still moves
  as before; `DARK-87-02` ("assassination +10 notoriety, +25 heat") still passes unchanged.
- Original three descriptions were not changed; the new four each carry player-facing copy.

### 2. `madchenHell.ts` (new, 204 lines) — notoriety, reprisals, manhunt

Exports and anchors: notoriety constants lines 16–26 (`MADCHEN_NOTORIETY_MAX` 100,
`MADCHEN_NOTORIETY_DECAY_PER_CYCLE` 5, `MADCHEN_DYNASTY_FEAR_MAX` 100, `MADCHEN_REPRISAL_FINE_MIN` 25,
`MADCHEN_REPRISAL_RAID_MIN` 50, `MADCHEN_REPRISAL_MANHUNT_MIN` 75, `MADCHEN_FINE_PER_NOTORIETY` 1.5,
`MADCHEN_RAID_HEAT` 10, `MADCHEN_RAID_DOMINANCE_LOSS` 6, `MADCHEN_MANHUNT_HEAT` 20,
`MADCHEN_MANHUNT_DYNASTY_FEAR` 12); `MADCHEN_OPERATION_NOTORIETY` line 29; `MADCHEN_REPRISAL_TIERS` line 48;
`madchenNotoriety` line 59; `madchenReprisalTier` line 64; `madchenFineAmount` line 73; `madchenDynastyFear`
line 78; `stepMadchenHell` line 93.

- `madchenNotoriety(heir)` / `madchenDynastyFear(campaign)` clamp 0–100, tolerate missing fields (legacy 0),
  NaN → 0.
- Thresholds: fine 25 / raid 50 / manhunt 75. The highest crossed tier only — 49 is a fine, 50 a raid, 75 a
  manhunt, 100 a manhunt; tiers never stack.
- Fine = `min(round(n × 1.5), max(0, round(dinarii)))` → 25 → 38 DA, 49 → 74 DA, 100 → 150 DA; never negative.
- Raid = heat +10 (cap 100), dominance −6 (cap 0); no coin taken, no sibling named.
- Manhunt = heat +20, `dynasty.fear` +12 (cap 100), `madchen.manhunt = { cycle, siblingId, siblingName }`
  naming the **first other heir**; the sibling is never mutated or removed (structuredClone compare in the
  test); `manhunt: null` when the house has no other heir; no coin and no dominance movement.
- Tier is read from the pre-decay notoriety; decay is always 5 (floor 0) via `MADCHEN_NOTORIETY_DECAY_PER_CYCLE`;
  `lastReprisalCycle` is stamped even on a quiet (<25) cool.
- Record: prepends a `PolityChronicleEntry` (`kind: 'civic_life'`, id `madchen_hell_${cycle}_${heirId}_${tier}`,
  tick `polityTick + 1`) capped at 24 entries, and sets `markusBriefing` to the reprisal line(s); a quiet <25
  cool writes no chronicle line and no briefing.
- Idempotent: `madchen.lastReprisalCycle === campaign.cycle` → the heir is skipped; a second `stepMadchenHell`
  in the same cycle returns the **same campaign reference**. Guards: `endingReached`, non-enrolled heir,
  notoriety ≤ 0 (including legacy `undefined`), empty heir list → same reference.
- Multi-Mädchen: every enrolled heir with notoriety > 0 resolves in the same pass, each once, each with its
  own chronicle line (tested with a fine on the first and a manhunt on the second).

### 3. `types.ts` additions (E2 keys only; peer keys left untouched)

- `MadchenOperationRecord.kind` union extended with the four new kinds (lines 468–474).
- `DynastyHeir.madchen`: `notoriety?` (542), `lastReprisalCycle?` (544), `manhunt?: {cycle,siblingId,siblingName}
  | null` (546).
- `DynastyState.fear?: number` (line 1932) — 0–100, legacy reads 0.
- All optional → old saves load; Lane A's `disciplines` / `legend` (added concurrently to the same block) were
  preserved; the file stays the single shared types module.

### 4. Tests — exact counts and coverage

- `src/game/madchenOperations.test.ts`: 12 → **18 cases** (`CASES` lines 456, 485, 496, 542, 581, 594; test name
  updated to `— 18 cases`). New cases:
  1. order + frozen cost/chance/blood + ladder-free readiness + bloodlust gate;
  2. heat lock 79/80 for all four;
  3. success deltas, cost, bloodlust, heat, notoriety, deed per kind;
  4. failure burns coin, +14 heat, +5 bloodlust refund, no notoriety/nation/deed change;
  5. clamp at 100, failure doesn't move, legacy `undefined` → 0;
  6. legacy chain feeds 4/8/18, and Elite / First-Blood / coin / dead-regulator / missing-target gates still
     refuse the new ops.
- `src/game/madchenHell.test.ts` (new, 360 lines): **7 cases** (`test('madchenHell.test.ts — 7 cases')` line 342):
  defaults/clamps/thresholds/fine amounts/table; fine at 25 (38 DA, 20 after cool, once/cycle); raid at 50
  (−6 dominance, +10 heat, 45 after cool, next cycle at 45 → fine 68 DA); manhunt at 75 (sibling named, +20
  heat, +12 fear, no mutation, no-sibling null, first-of-many); threshold table 24/25/49/50/74/75/100 + only
  highest tier + once/cycle; legacy/un-enrolled/ending/empty-house no-ops + 20→15→10→5→0 quiet cool; two
  Mädchen resolve independently in one step (fine + manhunt, 2 chronicle lines).
- The `DARK-87-02` copy/ledger pin passes unmodified; random rolls are injected (`roll: 0` / `roll: 1`) so
  every assertion is deterministic; no test uses wall-clock time.

### 5. Cross-lane decisions & conflicts resolved

- **"−stability" on the raid**: `CampaignState` has no stability scalar; the lead approved mapping to
  `dominance` −6 (realm grip, the campaign-level stability analogue) + `heat` +10. `dynasty.fear` is a new
  optional 0–100 field; E6's keeper already reads `madchen.notoriety` (`madchenNotorietyOf`, keeper line 210)
  for its own notoriety tiers — one field, no duplicate.
- **Heat-decay test vs E6 keeper**: the existing `heat cools 8 per cycle…` case failed 8 ≠ 0 after Lane E's
  `stepMadchenKeeper(cycled)` ran before `decayMadchenHeat`: fixture bloodlust 100 + no keeper →
  `keeperOutburstTier(100, 0) = 3` → no sibling → tier 2 → +12 heat → 4 + 12 − 8 = 8. The lead approved
  isolating the pure-decay assertions on a sub-Berserk base (`const resting = withBloodlust(base, 0)`, line
  199; the four `advanceGlobalCycle(withHeat(resting, …))` asserts). Keeper behaviour untouched; the
  Berserk-with-no-keeper rise stays E6's test.
- **Two notoriety tracks**: legacy `campaign.notoriety` (deeds; assassination +10) is unchanged. New
  `heir.madchen.notoriety` is the hell track (assassination +18, spectacle_execution +18, all ops table).
  UI/docs must label the latter "hell notoriety".
- **Spec gaps decided here** (review welcome): heat-on-success for the new ops (8/12/14/25; failure stays +14;
  legacy 4/10/25 untouched); fine rate 1.5 DA per notoriety rounded, capped at the purse; raid/heat caps 100;
  dominance floor 0; manhunt picks the first other heir; no extra doom on failed ops; no graduation check inside
  `stepMadchenHell` (notoriety can only come from Elite-gated ops).
- **Lead-owned, NOT touched by me**: `src/game/strategyEngine.ts` cycle wiring (`stepMadchenHell`);
  `src/components/MadchenOperationsPanel.tsx` 7-button gating; `src/game/progressionGuide.test.ts`
  W2-ONBOARD-01 pin (1 → 3); `scripts/test-parity-manifest.json`; `docs/gameplay-complete-guide.md` /
  `DOCUMENTATION.md`; `madchenTraining.ts`, `spectacleInterventions.ts`, `madchenKeeper.ts`,
  `CombatArena3D.tsx` untouched.
- **Parity manifest rows added/changed: none by Lane B.** Lead must add `src/game/madchenHell.test.ts` (7 cases)
  and bump `src/game/madchenOperations.test.ts` from 12 → 18 cases with the six new case names + assert counts
  (lead-only file; not edited here).

### 6. Files changed by Lane B

| file | status | lines | note |
|---|---|---:|---|
| `src/game/madchenOperations.ts` | modified | 389 | +4 ops, delta/heat/notoriety tables, messages |
| `src/game/madchenHell.ts` | new | 204 | notoriety, reprisals, manhunt step |
| `src/game/madchenOperations.test.ts` | modified | 673 | 12 → 18 cases, heat fixture isolated |
| `src/game/madchenHell.test.ts` | new | 360 | 7 cases |
| `src/game/types.ts` | modified (E2 keys) | — | kind union, madchen fields, dynasty.fear |
| `docs/gamedev-team/wave-103/02-ops-hell.md` | new | — | this report |

No commit; no peer work reverted; `madchenTraining.ts`, `spectacleInterventions.ts`, `madchenKeeper.ts`,
`CombatArena3D.tsx`, `scripts/test-parity-manifest.json` were not edited by Lane B.

## Wave-2 task

1. Lead: wire `stepMadchenHell` into `advanceGlobalCycle` (exported, pure, returns the same reference when
   nothing changes; call once per cycle beside `decayMadchenHeat`; note the keeper step runs before decay
   today). Add a `strategyEngine` test proving a reprisal lands exactly once per cycle through the real path.
2. Lead: gate the four extra buttons in `MadchenOperationsPanel` (and update `progressionGuide.test.ts`
   W2-ONBOARD-01 count) so only the intended rung shows a reason at BL 22; regenerate the parity manifest
   (`madchenHell.test.ts` new; `madchenOperations.test.ts` 12 → 18).
3. UX: surface the hell notoriety meter (0–100), the next tier (25 / 50 / 75), the current `manhunt` name and
   `dynasty.fear` in the War Table / dynasty panel; label it apart from the legacy deed notoriety.
4. Balance pass: verify the new heat-on-success values (8/12/14/25) against the 80 lock and the 8/cycle rest;
   consider rank-based heat-decay resistance (E5) and whether the raid "−stability" should become a real
   campaign stability field later.
5. Docs: update `docs/gameplay-complete-guide.md`, the `DOCUMENTATION.md` completeness table and any Acta
   Diurna mention; add the new kinds and the reprisal table to the player guide (docs are gameplay).
6. Consider a `madchenHell` preview helper (tier + expected fine for the panel) and a save-normalizer test for
   legacy saves (optional fields already default to 0).

## Confidence

- **High** for the E2 engine behaviour only: every rule and number was exercised by deterministic tests (no
  RNG in `stepMadchenHell`); both focused suites exit 0; `npm run lint` exit 0.
- **Medium** for live-game behaviour until the lead wires `stepMadchenHell` into the cycle: the module is pure,
  exported and covered, but no real `advanceGlobalCycle` path calls it yet, so no reprisal can fire in play.
- **Not verified by Lane B**: UI rendering (no browser run), progressionGuide pin, parity manifest
  regeneration, docs. These are lead-owned and listed above with the exact expected changes.
- No commit made; no peer work reverted; working tree untouched outside the six E2 files.

---
_Read-only lane report — Lane B (w103-ops), Wave 103, task-106, 2026-12-25. Do not edit in place; add a new wave report for corrections._
