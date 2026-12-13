# 13 · Wave 3 Integration Report — The Crowd Has Demands, and the Mob Remembers

Status: **integrated, green**. Writer: `wave3-integrator`. Scope: Wave 3 §1
(crowd-demand payout at settlement) and §2 (arena bout ledger + title ladder
seam) as seen from `strategyEngine`. Deterministic, save-safe, no new
dependencies, no UI/theater/LLM changes.

The Wave 3 build files (`crowdDemand.ts`, `arenaCareer.ts`, the
`ArenaRecord`/`ArenaBoutRecord` schema, the `CombatState.crowdDemand` field, the
`CombatOutcome` demand fields, `createCombatEncounter`'s draw, the HUD banner and
career strip) were landed by their writers before this pass. This report covers
only the settlement seam, the one additive field this writer needed, and the
evidence for it.

---

## 1. Wiring points

### 1.1 The demand rides on the outcome (§1)

| Point | Location | Behaviour |
| :--- | :--- | :--- |
| Encounter draw | `src/game/combatEngine.ts:1988` | `createCombatEncounter` sets `state.crowdDemand = createCrowdDemand(campaign, state)` for `gladiator_games` only (sovereign and spectator cards). Untouched by this pass. |
| Outcome fields | `src/game/combatEngine.ts:3012-3021` | `buildCombatOutcome` evaluates the terminal state once (`evaluateCrowdDemand`) and reports `crowdDemandMet` + `crowdDemandBonus` — the bonus is **reported only**, never folded into `dinariiEarned`. |
| Full demand | `src/game/combatEngine.ts:3041` | **New:** `...(crowdDemand && isArena ? { crowdDemand } : {})` — the whole `CrowdDemand` rides on the outcome so settlement pays exactly the rewards the verdict card showed. |
| Type | `src/game/types.ts:1881` | **New:** `CombatOutcome.crowdDemand?: CrowdDemand` — transient, like `spectacle`, absent on legacy and non-arena outcomes. |

`dinariiEarned`, `circuitBonus`, `xpEarned`, `lootDrop`, materials and spectator
lethality are unchanged by these edits.

### 1.2 Settlement pays the demand once and writes the ledger (§2)

`applyArenaOutcomePost` (`src/game/strategyEngine.ts:3064-3167`) now ends with one
Wave 3 block that runs for **every** arena outcome (victory and defeat):

| Step | Location | Behaviour |
| :--- | :--- | :--- |
| Imports | `:15-16` | `ARENA_BOUT_LEDGER_CAP` from `./arenaCareer`, `crowdDemandPayout` from `./crowdDemand`; `normalizeArenaRecord` added to the existing `./arenaCircuitEngine` import (`:12`). |
| Demand payout | `:3138-3141` | `demandPayout = outcome.crowdDemand ? crowdDemandPayout(outcome.crowdDemand, Boolean(outcome.crowdDemandMet)) : null`. Computed once, applied once. |
| Ledger row | `:3142-3154` | Exactly one `ArenaBoutRecord`: `cycle: campaign.cycle`, `label: outcome.spectatorBout?.category ?? 'gladiator_games'`, `victory`, `spectacle: outcome.spectacle ?? min(100, 30 + combos*8)`, `grade: outcome.spectacleGrade?.grade ?? null`, `purse: outcome.dinariiEarned`, `crowdDemandMet`. |
| Apply | `:3156-3166` | `dinarii += payout.dinarii`; `crowdFervor`/`arenaFame` clamped at 0–100 with `payout.fervor`/`payout.fame`; `crowdBoredom` clamped with `payout.boredom`; `lastBouts = [bout, ...record.lastBouts].slice(0, 6)`. |
| Guards | `:3138`, `:3170-3172` | The record goes through `normalizeArenaRecord` (missing `arenaRecord`, legacy saves, corrupt counters), and `finiteOutcomeNumber` keeps every stored value finite — a NaN outcome or campaign cannot poison the ledger. |

Ordering: the block runs **after** the existing circuit advance, victory
fervor/fame/boredom credit and the Imperator's-demand fulfilment, so the appended
row reflects the settled bout (a matched Imperator's Purse never changes the row's
`purse`, which stays the card purse). Nothing above the block was reordered or
retuned: fixed purses, the circuit bonus, demand thresholds and spectator
lethality behave exactly as before, and `import`/`export` shapes are unchanged.

Then `applyCombatOutcome` (`:2984`) keeps its shape:
`settleWarProfessionContracts(applyArenaOutcomePost(applyCombatOutcomeBase(...)))`,
so contract pay still lands on top of the demand payout.

### 1.3 UI seam (not owned here, listed for the verifier)

`handleConcludeCombat` (`src/App.tsx:1185-1244`) builds the outcome, attaches the
grade **once** (`:1190-1191`) and calls `applyCombatOutcome(campaign, graded)`.
The grade spread preserves `crowdDemand`, so the purse settled equals the purse
the verdict card displayed. The conclusion nulls `combat` (`:1241`) and
`settleArenaWager` guards `arenaWager.settled`, so a re-fired conclusion cannot
pay the demand or append a second row. The banner, the verdict line and the
career strip read the same state (`data-testid` targets in §4).

---

## 2. Commands (run from the repo root)

| Command | Result |
| :--- | :--- |
| `npm run lint` | clean (`tsc --noEmit`, no output). |
| `npm test` | **1127 pass / 0 fail** (baseline 1120 + 7 new cases in `arenaDemandSettlement.test.ts`). |
| `npm run build` | green: `dist/assets/index-CkMIzgfk.js` 2,648.00 kB (gzip 745.06 kB), `dist/assets/index-CcJTze_Q.css` 122.67 kB (gzip 22.64 kB); only the pre-existing chunk-size advisory. |
| `./node_modules/.bin/tsx --test src/game/arenaDemandSettlement.test.ts` | 7 pass / 0 fail. |

---

## 3. Tests — `src/game/arenaDemandSettlement.test.ts` (flat, `node:test`)

Every case settles a real `createCombatEncounter(..., 'gladiator_games', ...)`
card through `buildCombatOutcome` + `applyCombatOutcome`; the demand is pinned to
one fixed `butcher` demand (met by two kills) so only the terminal counters
decide met/unmet while the rewards stay known constants. The campaign record is a
low-sand record (circuit tier 0) so the circuit bonus is 0 and the deltas are
exact.

| Test | Asserts |
| :--- | :--- |
| a met crowd demand pays dinarii, fervor and fame once and records a met bout | `dinarii` delta = base purse + demand's `rewardDinarii` (once); `crowdFervor` = legacy 4 + `rewardFervor`; `arenaFame` = `rewardFame`; no boredom; one row with `crowdDemandMet: true`, `label: 'gladiator_games'`, `purse === dinariiEarned`, `spectacle: 30`, `grade: null`; `dinariiEarned` itself stays 230. |
| a failed crowd demand adds boredom only and records an unmet bout | purse unchanged by the demand; fervor = legacy 4 only; fame 0; boredom = `failureBoredom`; row `crowdDemandMet: false`. |
| a defeat still appends a ledger row and pays no victory rewards | `victory: false`, `dinariiEarned: 0`, only the normal consolation is credited; fame 0, fervor unchanged, boredom = `failureBoredom`; row `purse: 0`. |
| the bout ledger keeps the last six bouts newest-first | seven settlements → 6 rows, cycles strictly descending, oldest dropped, every row keeps its own verdict. |
| a legacy outcome without a demand still appends a row and moves no purse | a card with `crowdDemand: undefined` reports `crowdDemandMet === undefined`, changes no purse, and still appends a row recorded as `crowdDemandMet: false`. |
| a corrupt record and corrupt counters never put NaN in the ledger | NaN `arenaRecord` counters, NaN combos/spectacle and NaN `campaign.cycle`: every stored counter and row field is finite, spectacle falls back to 30, cycle to 1. |
| a graded bout stores its grade and graded spectacle, keeping the purse base-only | real `gradeBout()` output: row stores `grade`/graded `spectacle`; graded purse bonus + demand payout each pay once; graded fervor/fame stack with the demand rewards (clamped); row `purse` stays the base `dinariiEarned`. |

Regression carried by the existing suite: `strategyEngine.test.ts`, `combatEngine.test.ts`,
`crowdDemand.test.ts`, `arenaCareer.test.ts`, `arenaWave3.test.ts` and the E2E-adjacent
doc-parity tests all stay green with the new settlement block.

---

## 4. Verifier targets

Engine/behaviour:

1. `applyArenaOutcomePost` pays a met demand exactly once (`dinarii`, `crowdFervor`,
   `arenaFame`) and a failed demand adds `crowdBoredom` only — on victory **and**
   defeat (a `butcher`/`first_blood`/`showman` demand can be met in a lost bout).
2. Exactly one `ArenaBoutRecord` per arena outcome, newest first, cap 6, no row for
   non-arena missions.
3. `purse` in the row is the card purse (`outcome.dinariiEarned`): graded purse
   bonus, circuit bonus and demand bonus stay out of it (see §5.3).
4. Legacy outcomes (no `crowdDemand`) settle exactly as before plus one row.
5. No double settle: the App nulls `combat` and the wager engine guards
   `arenaWager.settled`; settlement is a pure function of one outcome.
6. NaN/corrupt saves: no NaN reaches `dinarii`, `crowdFervor`, `arenaFame`,
   `crowdBoredom` or the ledger.

UI (`src/components/CombatArena3D.tsx`, owned by `arena-dev`): banner
`crowd-demand`, `crowd-demand-label`, `crowd-demand-progress`; verdict line
`crowd-demand-result`; career strip `arena-career`, `arena-career-title`,
`arena-career-bouts` (title from `arenaTitle`, last three from `recentBouts`).
E2E: a `gladiator_games` card shows a demand banner, the verdict line agrees with
the settlement toast, and a second bout moves the career strip.

Docs (`docs-dev`): parity tuples for the demand kinds/labels and the five title
rungs; `DOCUMENTATION.md` completeness row; `docs/feature-overview-good-and-evil.md`.

---

## 5. Deviations and notes

1. **One pre-existing test fixture adjusted.**
   `src/game/strategyEngine.test.ts` — "a cinematic card satisfies a demand whose
   bracket it actually fields" asserted an exact `dinarii` delta for a spectator
   card. Every Gladiator Games card now draws a crowd demand, and a met demand
   paid 45 DA on top, so the fixture was pinned to a demandless card
   (`crowdDemand: undefined`) with a comment; the intended invariant (card purse +
   Imperator's Purse) is unchanged and the demand payout has its own coverage in
   `arenaDemandSettlement.test.ts`. The Wave 3 spec (§3) assigns this test file to
   the integrator; the delegation message did not list it, so this is disclosed.

2. **"Never double-pays across a re-run" is structural, not stateful.** The engine
   is pure: it computes `crowdDemandPayout` once and applies it once per
   `applyCombatOutcome` call. A literal second call with the same outcome would
   also re-pay the base purse, exactly as before this wave; the non-idempotence is
   owned by the caller. The App nulls `combat` after settlement and the wager
   engine guards `arenaWager.settled`, so the UI cannot fire twice. Deduping
   inside the engine by inspecting `lastBouts[0]` was rejected: two legitimate
   identical bouts in one cycle (same card, same purse, same verdict) would be
   silently dropped and would break "exactly one row per arena outcome".

3. **Ledger `purse` understates a sovereign card.** As instructed, the row stores
   `outcome.dinariiEarned`. Settlement additionally credits the Amphitheatrum's
   fixed +85 house purse and the circuit percentage (`strategyEngine.ts:3498-3500`),
   neither of which is part of `dinariiEarned` or of the demand bonus. So a
   sovereign victory row reads e.g. `purse: 230` while 315 DA is credited before
   the demand. This matches the delegated shape and the spec comment "paid base
   purse (before circuit/demand bonuses)"; if the ledger should instead show the
   full pre-demand credit, the one-line change is
   `purse: dinariiEarned + (spectator ? 0 : 85) + circuitBonus` in
   `applyArenaOutcomePost`. Flagged for the lead/verifier rather than changed
   unilaterally.

4. **Cross-engine imports are read-only.** `strategyEngine` now imports
   `normalizeArenaRecord` (arenaCircuitEngine), `ARENA_BOUT_LEDGER_CAP`
   (arenaCareer) and `crowdDemandPayout` (crowdDemand); no file outside this
   writer's ownership was modified. `crowdDemand.ts`, `arenaCareer.ts`,
   `arenaCircuitEngine.ts`, `App.tsx`, `CombatArena3D.tsx`, `livingWorld/**` and
   `docs/*.md` (guide) were left untouched.

5. **Guide pointer not written.** The Wave 3 spec's integrator row mentions a
   `docs/gameplay-complete-guide.md` pointer "if needed"; the delegation
   explicitly forbids editing `docs/*.md`, so the guide row is left to `docs-dev`.
   This report is the only doc this writer added.
