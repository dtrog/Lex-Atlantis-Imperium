# 07 · Repair Report — Living Arena Sprint

> **Repair implementer:** `repair-dev`
> **Repo:** `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`
> **Input:** `docs/plans/living-arena/06-review-report.md` (F1–F4, R2/R3) and
> `05-verification-report.md` (R2/R3), against the integrated sprint tree at HEAD `7b88ef7` + working diff.
> **Date:** 2026-12-13
> **Verdict:** all five assigned defects fixed with regression tests. `lint` / `test` / `build` green.
> No other files were modified; no dependencies added; dose/sabotage numbers and the legacy
> fixed-purse behaviour are untouched.

---

## 1. Verification runs (after every fix)

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — **tests 1061 · pass 1061 · fail 0** · cancelled 0 · skipped 0 · todo 0 · `duration_ms` 3123.56 (baseline was 1053/1053; **+8 new cases**) |
| `npm run build` (`vite build`) | **exit 0** — 171 modules transformed, `dist/assets/index-CHVzvelD.js` 2,620.61 kB (gzip 737.38 kB), built in 459 ms; only the pre-existing >500 kB chunk warning |
| Targeted repair files | **48 tests · 48 pass · 0 fail** (`spectacleGrade`, `spectacleInterventions`, `livingWorldNations`, `crowdMoodDefensive`, `arenaOpeningTelemetry`) |

Browser E2E was **not** run (out of this assignment's scope and the known Chrome-sandbox limitation
recorded in 05 §3). No E2E assertion was added.

---

## 2. FIX 1 — N5 war route severance survives cycles (F1 / W-6)

**Files:** `src/game/strategyEngine.ts:2390-2442`, `:3732-3742`; `src/game/livingWorldNations.test.ts:493-565`.

- Extracted `isTradeRouteBlocked(campaign, route)` (`:2390`): a lane is severed when either endpoint is
  `stance === 'hostile'` **or** the route's unordered pair (`worldPairKey`, ids sorted) appears in
  `livingWorld.relations` with `atWarWith !== null`. Only an *active* war blocks, so auto-peace /
  mediated peace (both clear `atWarWith`) lets the next cycle reopen it.
- Extracted `refreshTradeRoutes(campaign)` (`:2409`): blocked lanes stay `active:false` and contribute
  **zero** net, zero semantic tax and zero resource tick; open lanes are re-priced exactly as before.
  `advanceGlobalCycle` (`:3732`) now consumes it, so the war severance is no longer overwritten with
  `active:true` on the following cycle.
- Import switched to `ensureLivingWorld, worldPairKey` (`src/game/livingWorld/model`).

**Regression test** (`livingWorldNations.test.ts:493`, `F1: an N5 war keeps its lane severed across cycles…`):
declares N5 between two neutral nations with `r_both` touching both belligerents, then:
1. `isTradeRouteBlocked` is `true` at war and `false` before the declaration;
2. `refreshTradeRoutes` keeps `r_both.active === false`, and clearing only the war reopens it adding
   exactly `openLane.netYield` / `.semanticTax` / one resource — the war lane pays nothing;
3. `advanceGlobalCycle(declared)` still has `r_both.active === false`;
4. after the war flag is cleared a later `advanceGlobalCycle` sets `r_both.active === true`.

The exact-economics assertions use the extracted pure refresh so they cannot be masked by the
polity/census engines that also write `dinarii`.

**Residual risk:** only the belligerent **pair** is blocked across cycles. A lane from a belligerent to a
*third* court is still severed only at declaration/backing time and is re-activated by the next refresh
unless the player backed that side (`set_trade_route` commands). A durable per-route severance flag
would be needed for the wider reading of "the war strands the lanes"; `TradeRoute` was out of the
allowed edit scope and `back_*` deliberately reopens one side's lanes (W-6), so pair-scoped blocking is
the behaviour the assignment specified and is now documented/tested.

---

## 3. FIX 2 — `buy_mob` once-per-bout guard is durable (F2 / A-11)

**Files:** `src/game/types.ts:1875-1881`; `src/game/spectacleInterventions.ts:321-341`, `:645`, `:654`; `src/game/spectacleInterventions.test.ts:389-437`.

- Added optional, save-safe `CombatState.spectacleMobBought?: Array<'laurels' | 'chant'>` with a doc
  comment (`types.ts:1881`). `createSavePayload` deep-clones the combat state and
  `isValidCombatState` does not strip optional fields, so a mid-bout save keeps it.
- `spectacleMobBought` (`spectacleInterventions.ts:329`) returns `true` when the durable field includes
  the kind **or** when a legacy `log_mob_*` marker still exists (mid-bout/pre-fix saves).
- `withMobBought` (`:337`) records the purchase on both success paths (laurels `:654`, chant `:645`).
  `spectacleInterventionAvailable` and the dock keep reading `spectacleMobBought`, so their behaviour is
  unchanged apart from now being durable.

**Regression test** (`spectacleInterventions.test.ts:389`, `F2: the buy_mob guard survives log eviction…`):
for **both** `laurels` and `chant` it buys once, asserts the durable field, then prepends 20 synthetic
entries and trims to 14 (marker provably evicted), and asserts the second buy is refused with unchanged
`dinarii` and byte-identical combat state. It then round-trips the combat state through
`JSON.parse(JSON.stringify(...))` (the save/load shape) and refuses the purchase again; the other mob
kind remains independently purchasable.

**Residual risk:** a combat state saved *before* this fix with the marker already evicted has no durable
record — same as the pre-fix behaviour for those old saves only.

---

## 4. FIX 3 — defeat verdict card numbers match settlement (F3)

**Files:** `src/game/spectacleGrade.ts:194-210`; `src/game/spectacleGrade.test.ts:138-181`; `docs/arena-breeding-gambling.md:108`.

- `gradeBout` now returns `fervorDelta = 0`, `fameDelta = 0`, `boredomDelta = 0` whenever
  `combat.phase !== 'victory'`, while still returning the computed `grade`, `spectacle`,
  `purseMultiplier`, verdict line and Imperator line (`bonusDinarii` was already 0 on defeat). This
  matches `applyArenaOutcomePost`, which credits fervor/fame/boredom only inside `if (outcome.victory)`.
- The victory path is byte-for-byte unchanged (same band deltas and boredom formula).
- The existing defeat assertion in `a spectacular victory grades above the legacy floor…` was **updated**
  from `fervorDelta < 0` to the new exact contract `fervorDelta === 0` (the old assertion encoded the
  defect and could not stay green with the fix; nothing else was weakened).
- New test `F3: a defeat grades the show but pays no fame, fervor or boredom` (`:153`) pins all three
  deltas at 0, keeps bonus 0 and the verdict/Imperator lines populated, and re-derives the victory
  deltas (`band.fervorDelta`, `band.fameDelta`, boredom formula) to prove wins are untouched.
- `docs/arena-breeding-gambling.md:108` corrected: the grades table's Fame/Fervor columns now state that
  a defeat's card reads zero and the verdict settles on a victory (the parity-tested table values were
  not changed).

---

## 5. FIX 4 — the opening ally/NPC exchange is captured (F4)

**Files:** `src/App.tsx:905-907`, `:929-931`, `:1012-1014`, `:1062-1064`, `:1089-1091`; new
`src/game/arenaOpeningTelemetry.test.ts`.

All five launchers (`launchCombatMission`, `launchSpectatorArena`, `launchSpectatorBout`,
`launchOwnFighterBout`, `launchWorldArenaChallenge`) now do:

```ts
setBoutEvents([]);
setSpectacleLedger([]);
const started = executeNpcAlliesTurn(encounter, campaign);
setBoutEvents(started.lastActionEvents ?? []);
setCombat(started);                       // challenge launcher keeps `livingWorldChallengeId` on `started`
```

The bout stream is *set* from the opening turn (not appended twice), and the challenge launcher still
attaches `livingWorldChallengeId` to the same state. `appendBoutEvents` keeps handling later moves.

**Regression test** (`arenaOpeningTelemetry.test.ts:23,45`):
1. behavioural — a fresh spectator encounter has 0 events, and `executeNpcAlliesTurn` really returns a
   non-empty `lastActionEvents` (the exchange that was being dropped);
2. source-level — App.tsx contains exactly five `const started = executeNpcAlliesTurn(encounter,
   campaign);` captures and five `setBoutEvents(started.lastActionEvents ?? [])` writes, and no launcher
   still does `setCombat(executeNpcAlliesTurn(...))` / `{ ...executeNpcAlliesTurn(...) }`.

**Residual risk:** there is no React component-test harness in this repo, so the launcher half is pinned
structurally rather than through a rendered click; the engine half is behavioural. If a sixth launcher
is added it must repeat the pattern (the test will fail on the count, which is intentional).

---

## 6. FIX 5 — NaN hardening (R2 / R3)

**Files:** `src/game/spectacleGrade.ts:141-147`, `:163`, `:179-180`, `:219-221`;
`src/game/crowdMoodEngine.ts:232-239`; new `src/game/crowdMoodDefensive.test.ts`;
`src/game/spectacleGrade.test.ts:183-215`.

- `gradeBout` funnels `combat.turn`, `combat.enemiesDefeated`, `combat.combosTriggered` through
  `finiteInt` (`:219`: non-finite ⇒ 0, then `max(0, round)`), guards `input.interventions` with `?? []`,
  and funnels `buildCombatOutcome(...).dinariiEarned` into `purse` with `Number.isFinite` (NaN/Infinity ⇒ 0).
  `spectacle`, `bonusDinarii`, `purse` and every returned delta are therefore finite under corrupt
  in-memory state.
- `deriveCrowd` iterates `input.events ?? []` and `input.interventions ?? []` (`:234,:237`), matching its
  docstring.

**Regression tests:**
- `R2: gradeBout stays finite under corrupt NaN combat state` (`spectacleGrade.test.ts:183`): NaN turn /
  kills / combos ⇒ every returned number finite, `spectacle` in 0..100, `bonusDinarii` 0; also a NaN
  defeat.
- `R3: deriveCrowd tolerates missing events/interventions…` and `R3: gradeBout tolerates a partial
  input…` (`crowdMoodDefensive.test.ts:36,43`): partial `BoutNarrativeInput` (no `events`,
  `interventions`, `card`) does not throw, equals the seeded crowd, and grades to finite numbers.

**Residual risk:** `buildCombatOutcome` itself still trusts other engine-owned combat scalars; the new
funnel guarantees the *purse/bonus/deltas* cannot go non-finite even if it returns NaN, which is the
write path to `dinarii`. `applyArenaOutcomePost`'s pre-existing `Math.min` clamp on `spectacleHigh`
remains (out of scope; `normalizeCampaign` self-heals persisted state).

---

## 7. Scope / files changed

- Source: `src/game/strategyEngine.ts`, `src/game/types.ts` (the one optional field), `src/game/spectacleInterventions.ts`, `src/game/spectacleGrade.ts`, `src/game/crowdMoodEngine.ts`, `src/App.tsx`.
- Tests: `src/game/spectacleInterventions.test.ts`, `src/game/spectacleGrade.test.ts`, `src/game/livingWorldNations.test.ts`, new `src/game/crowdMoodDefensive.test.ts`, new `src/game/arenaOpeningTelemetry.test.ts`.
- Docs: `docs/arena-breeding-gambling.md` (defeat-reward sentence made true), this report.
- Not touched: `src/components/CombatArena3D.tsx`, `saveSystem.ts`, `combatEngine.ts`, `package.json`, `server.ts`, any other guide, any other test.

**Not fixed (outside the assigned five):** F5 (demo/restart stale bout telemetry), F6 (drawer backdrop
swallows the first Advance Cycle click), F7 (chant row omits the +18 fervor the crowd fold applies), F8/F9
(missing E2E assertions), F10 (integration-report count drift). Each remains as described in
`06-review-report.md`.
