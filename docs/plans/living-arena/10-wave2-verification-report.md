# 10 · Wave 2 Verification Report — *The Purse and More Voices*

**Verdict: PASS** — with two non-blocking residual risks documented in §10 (no failing test, no scope
violation, no production rewrite needed).

- **Verifier:** `wave2-verifier` (independent; source, tests and docs untouched except this report).
- **Tree verified:** working tree on `main` at `c19f385` + Wave 2 changes, 2026-12-13.
- **Scope verified:** Wave 2 §1 (arena wagers), §2 (`alliance_offer`), §3 (`npc_scandal`), §4.1
  (durable backed-side lanes, F1-R), §4.2 (telemetry reset, F5), §4.3 (W-13), §5 (schema/normalizer),
  §6 (docs + parity), §7 (ownership) against `08-wave2-spec.md` and `09-wave2-integration-report.md`.
- **Method:** read every changed production file and every new test; ran the three gates; re-derived
  the F1-R scenario in an independent throwaway script (outside the repo, `/tmp/wave2-verify.ts`, not
  committed); ran Chrome E2E and, after the documented environment block, the dev-server fallback.

---

## 1. Commands and exact results

| Command | Exit | Exact result |
| :--- | :---: | :--- |
| `npm run lint` | 0 | `./node_modules/.bin/tsc --noEmit`, no output — clean. |
| `npm test` | 0 | `tests 1096 · pass 1096 · fail 0 · cancelled 0 · skipped 0 · todo 0 · duration_ms 3602.72` |
| `npm run build` | 0 | vite v8.4.0, `✓ 172 modules transformed`, `✓ built in 475ms`; `dist/index.html 1.41 kB`, `dist/assets/index-CcJTze_Q.css 122.67 kB`, `dist/assets/index-B-1S4fFx.js 2,636.94 kB (gzip 741.60 kB)`; only the pre-existing `> 500 kB` chunk advisory. |

Targeted re-runs:

- `tsx --test src/game/arenaWager.test.ts src/game/livingWorldWave2.test.ts` → **23/23 pass** (17 + 6).
- `tsx --test --test-name-pattern "W-13: a dispatch" src/game/strategyEngine.test.ts` → **1/1 pass**.
- HEAD baseline for the count reconciliation: `git archive HEAD` → temp tree + symlinked
  `node_modules` → `tsx --test src/game/*.test.ts` → **1061/1061 pass**. Wave 2 therefore adds
  **+35 passing tests** (33 new `test(` call sites: 17 `arenaWager`, 6 `livingWorldWave2`, 5
  `livingWorldNations`, 4 `livingWorldCharacters`, 1 `strategyEngine`; two extra cases from
  table/loop expansion). `09-wave2-integration-report.md` §2 records **1094**; that figure is stale
  by two tests (tests continued to land after that report) — not a removed test.

---

## 2. Scope audit

`git status --short` (after verification; only this report is new):

```
 M DOCUMENTATION.md
 M docs/arena-breeding-gambling.md
 M docs/family-relationships.md
 M docs/feature-overview-good-and-evil.md
 M docs/gameplay-complete-guide.md
 M docs/living-world-dispatches.md
 M src/App.tsx
 M src/components/CombatArena3D.tsx
 M src/game/docParityRegistry.test.ts
 M src/game/docParityRegistry.ts
 M src/game/livingWorld/characterAgency.ts
 M src/game/livingWorld/model.ts
 M src/game/livingWorld/nationAgency.ts
 M src/game/livingWorld/step.ts
 M src/game/livingWorldCharacters.test.ts
 M src/game/livingWorldNations.test.ts
 M src/game/strategyEngine.test.ts
 M src/game/strategyEngine.ts
 M src/game/types.ts
?? docs/plans/living-arena/08-wave2-spec.md
?? docs/plans/living-arena/09-wave2-integration-report.md
?? src/game/arenaWager.test.ts
?? src/game/arenaWager.ts
?? src/game/livingWorldWave2.test.ts
?? docs/plans/living-arena/10-wave2-verification-report.md   (this report)
```

`git diff --stat` totals **19 files, +1749 / −55**; `git diff --name-only` matches the list above.
Every file is inside the assignment's expected surface (arena wager engine/tests, `CombatArena3D`,
the four `livingWorld/` modules, the three living-world test files, `types.ts`/`model.ts` schema,
`App.tsx`, `strategyEngine.ts` + test, six docs, parity registry + test, plan files).

**Out-of-scope files confirmed untouched:** `package.json`, `package-lock.json`, `server.ts`,
`src/game/demoWalkthrough.ts`, `tests/e2e/*`, `src/game/saveSystem.ts`,
`src/components/WorldDispatchInbox.tsx`, `vite.config.ts`. `dist/` is untracked build output (absent
from `git ls-files dist`). No new dependencies, no network/LLM calls, no React imports or `console`
calls in `arenaWager.ts`, `nationAgency.ts`, `characterAgency.ts`. Nothing suspicious found.

**One ownership deviation (accepted).** `livingWorldNations.test.ts` (world-dev's file) was edited by
the integrator to update the pre-existing F1 test (`:766-848`): Wave 1 asserted an *unanswered* war
severed only the pair lane; Wave 2 §4.1 requires that an unbacked belligerent's lanes stay cut, so the
test now asserts the three severed lanes and compares whole-cycle net/tax/resource against their sum.
The original intent (a severed lane pays no net, no AMS tax, no resource) is preserved and *stronger*.
The edit is semantically required by the spec, not a weakening; accepted.

---

## 3. Arena wagers (`src/game/arenaWager.ts`, App seam, dock)

**Engine (read in full, 323 lines).**
- `WAGER_LIMITS = { min: 25, max: 500, maxShare: 0.25 }`; `SPECTACLE_PAYOUT_FLOOR = 65`.
- `computeWagerOdds` — win `round2(clamp(0.80 + 0.70 × ratio, 1.40, 3.50))` with
  `ratio = enemyPower / max(1, playerPower)`; spectacle
  `round2(clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite, 1.60, 2.40))`, `elite` from living
  enemy `roleTag` markers (`elite|chief|arbiter|executioner|warlord`, case-insensitive). Dead units
  (`hp > 0`) excluded; `NaN`/missing stats count as `0`, so both values are always finite and clamped.
- `placeArenaWager` gates in order: mission `gladiator_games` → phase `player` → `turn === 1` →
  `lastActionSeq === 0` → no existing wager → kind ∈ {win, spectacle} → integer stake → `25 ≤ amount
  ≤ 500` → `amount ≤ floor(dinarii × 0.25)`. Rejections return the input objects untouched. Success
  deducts the stake **once** and locks `{ kind, amount, odds, placedTurn }` on `CombatState.arenaWager`.
- `settleArenaWager` is a no-op without a wager, guards `wager.settled`, pays
  `round(amount × locked odds)` into `dinarii` only on the winning market, marks `settled: true` on
  every settlement (win or lose), and finite-guards corrupt amounts/odds.

**Independent probe (outside the test suite):** a 2-enemy card yielded `{ win: 1.67, spectacle: 1.75 }`;
placing 100 DA on `win` took `dinarii 1000 → 900`; a second placement was rejected; settling a victory
paid `167` (`900 + 167 = 1067`); a second settlement paid `0`.

**App seam (`src/App.tsx`).** `handlePlaceWager` (`:1169-1184`) calls the engine, toasts rejections
without state change, and on success seals/stores both `campaign` (debited) and `combat` (wager). The
dock receives `onPlaceWager={handlePlaceWager}` (`:3208`). `handleConcludeCombat` settles at
`:1217-1221`, *after* `applyCombatOutcome` and `settleArenaChallenge` and *before* the summary diff
(`:1233`), so `dinariiEarned = next.dinarii − campaign.dinarii` includes the payout; `combat` is nulled
at `:1241` and the settlement message is toasted.

**Dock (`CombatArena3D.tsx`).** Live only for `gladiator_games` at turn 1, player phase, before any
action; after placement it renders as a read-only placed card (`:999-1006`, test ids `arena-wager`
`:2589`, `arena-wager-placed` `:2611`, plus `arena-wager-win`, `arena-wager-spectacle`,
`arena-wager-amount-{25,50,100,250}`). Stake buttons disable above `floor(purse × 0.25)` or when the
prop is absent, with a reason in `title`; the placed card shows market, stake, locked odds and payout.
Odds shown are `computeWagerOdds(combat)` recomputed per render, and the engine locks the same formula
at click time.

**Save path.** `createSavePayload` deep-clones the whole `CombatState` (`saveSystem.ts:1505`);
`isValidCombatState` validates required fields only and does not strip extras, so `arenaWager` (and
`settled`) survives autosave/quicksave/export-import. Covered by `arenaWager.test.ts:389` and
`livingWorldWave2.test.ts:358`.

**Verdict:** one wager before action ✓, stake deducted once ✓, finite/clamped odds ✓, spectacle pays
only at `grade.spectacle >= 65` (65 pays, 64 and ungraded lose — `arenaWager.test.ts:328`) ✓,
settle-once ✓, payout in summary diff ✓, mid-bout save preserves `combat.arenaWager` ✓.

---

## 4. Durable backed-side war lanes (F1-R)

- `nationAgency.ts:808` `latestWarBacking` reads the **newest** `inter_nation_war` record across live
  dispatches **and** history, keyed on `resolvedCycle ?? cycle`, then maps `back_aggressor` /
  `back_defender` to the payload's `aggressorId` / `defenderId`; silence, mediation, arms sales and
  lapses yield `backedNationId: null`. Total and pure.
- `nationAgency.ts:854` `isNationTradeBlockedByWar`: a nation is cut by war only if it is a belligerent
  in a **non-player** pair and it is the unbacked side (or no side is backed).
- `nationAgency.ts:872` `isTradeRouteBlockedByWar`: route blocked if either endpoint is cut.
- `strategyEngine.ts:2407` wires it as a thin caller inside `isTradeRouteBlocked`, after the
  hostile-endpoint check, keeping the pair-ledger check as the documented invariant.

**Independent re-run** (my own script, through `applyWarDeclaration` → `respondToWorldDispatch` →
`advanceGlobalCycle`, asserting actual `tradeRoutes[].active`):

```
afterDeclare  { r_both:false, r_aggressor:false, r_defender:false, r_other:true }  // silence cuts both
aggNext       { r_both:false, r_aggressor:true,  r_defender:false, r_other:true }  // back aggressor
defNext       { r_both:false, r_aggressor:false, r_defender:true,  r_other:true }  // back defender
peaceNext     { r_both:true,  r_aggressor:true,  r_defender:true,  r_other:true }  // mediate/peace
```

This is exactly the required F1-R behaviour: unanswered war blocks both belligerents' lanes; backing
one side opens its other lanes, keeps the defender's and the pair lane blocked; peace reopens all.

**Do the existing tests assert through `advanceGlobalCycle`?** Yes, in two layers: the F1 regression
(`livingWorldNations.test.ts:766-848`) compares whole-cycle net/tax/resource through
`refreshTradeRoutes`/`advanceGlobalCycle` and asserts the lane stays shut next cycle, then reopens after
peace; the F1-R test (`:850-942`) asserts the helper results *and* their persistence across
`advanceGlobalCycle` (`lastStepCycle`-driven cycles) for both backings, plus the response-time route
flags in the pre-existing W-6 test (`:625-670`). My probe adds the missing route-activity-through-cycle
assertion for backed sides.

---

## 5. Alliance offers and court scandals

**Alliance offer (`nationAgency.ts:375-500`).**
- Planner order: countered-offer follow-up → tribute → **alliance** → raid → war (`:147-152`), so it
  competes for the single nation dispatch; the offer rolls `clamp(0.3 + standing/200, 0.3, 0.75)` per
  nation in standing order (deterministic `worldDispatchSeed`).
- Eligibility: stance exactly `neutral` (never hostile/allied/subjugated), pair standing `≥ 20`, not at
  war with the player, no pending `alliance_offer` from that nation.
- Three responses: **accept** `200 DA` → stance `allied`, standing `+15`, Opposition `−3`; **decline**
  free → standing `−8`, court stability `−2`, no stance change; **counter** `120 DA` → standing `+8`,
  stance stays neutral.
- Chain: a countered offer is picked up by `planCounteredAllianceFollowUp` on the *next* step (not a
  `WorldCommand`), materialising a real tribute demand with `chainId = parent.id`, guarded against
  duplicate chains, skipped if the court became allied/subjugated or a tribute is already pending.
- Lapse: `NATION_DISPATCH_LOGIC.alliance_offer` = standing `−5`, no treasury, no stance change,
  bound to the actor in `step.ts:208`.

Tests (`livingWorldNations.test.ts:262-503`) cover stage gate (`citizen`/`vetting` silent), stance,
standing `19` vs `20`, war-with-player, pending suppression, determinism, all three deltas exactly once
(a repeated answer is `ok:false` and state-identical), the chained follow-up firing exactly once and
never replaying, and the lapse.

**Court scandal (`characterAgency.ts:412-570`).**
- Citizen gate (`planCharacterDispatch`), one live scandal at a time, same pair not reused for three
  cycles; actor must have ambition or cruelty `≥ 60`; target must be vulnerable (affinity `< 30` or
  loyalty `< 60`); pairs are built as `actor !== target` over id-sorted agents, and agents are only
  pruned from `campaign.autonomousAgents`, so "two distinct living agents" holds.
- `severity = 20 + seed % 41` → `20–60`, deterministic.
- Three responses apply the documented deltas via the existing effect bag plus a new `agents` extras
  list: expose (`Opposition +4`, ethics `+2`, target loyalty `−12`, bond `−10`), blackmail (`+80 DA`,
  Shadow `+4`, Suspicion `+3`, target loyalty `−8`), suppress (target loyalty `+10`, bond `+8`, ethics
  `−2`, Opposition `+2`). Lapse: `−2` loyalty to both names while they stand, no treasury.
- Missing-participant safety: `applyAgentEffect` no-ops on absent ids, so an orphaned answer still
  applies the player-side effect and records "found nothing to act on"; an orphaned lapse still charges
  the survivor (`livingWorldCharacters.test.ts:539-594`).

**Normalizer (`livingWorld/model.ts`).** Both kinds added to `DISPATCH_KINDS`; `alliance_offer`
requires a non-empty `nationId` and a `terms` in `{pact, trade, tribute}`; `npc_scandal` requires an
`agentId`, accepts nullable `targetId`, clamps `severity` to `0..100`; malformed records drop whole,
valid ones survive JSON round-trips and are idempotent (`livingWorldWave2.test.ts`). My probe confirmed
`terms:'pact'` accepted, `terms:'counter'` dropped, `severity:999 → 100`, `targetId:null` preserved.

---

## 6. W-13 fixture (`strategyEngine.test.ts:291-361`)

The fixture is behavioural, not a source-order assertion. It builds `ethicalDebt = 24` (terminal for
`codex_infamiae_exile`) with `dominance = 85` (one above the `< 85` half), plus a pending
`arena_challenge` that lapses inside the step and takes 2 Dominance. It asserts: `evaluateEnding` is
`null` before; the world stepped (`lastStepCycle === 2`); `history[0].status === 'lapsed'`; the ending
is still `null`; `dominance < 85` (the lapse really crossed the line); and a **second**
`advanceGlobalCycle` reaches `codex_infamiae_exile`. That last assertion proves the first cycle
survived on ordering alone — a source-order-assertion-style test could not fail if the ordering broke.
Confirmed by reading `advanceGlobalCycle` (`strategyEngine.ts:3856` `applyEndingState` before
`stepLivingWorld` at `:3861`).

---

## 7. E2E attempt and fallback

Requested command:

```
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="Gladiator Games renders|Hotkeys 1-4"
```

Exact result (reproduced twice, including a single-test retry):

```
[E2E] Launching Lex-Atlantis: Imperium E2E Runner (tiers=1, swiftshader=true, build=false, tests=2)
[E2E] Fatal runner error: Error: CDP WebSocket closed while waiting for Runtime.enable (#1)
    at WebSocket.<anonymous> (file:///…/tests/e2e/cdp-client.mjs:175:22)
```

Root cause (reproduced by launching the same headless Chrome manually): Chromium's own sandbox cannot
initialise under this harness sandbox — `sandbox initialization failed: Operation not permitted`,
`aperitif: Failed to initialize sandbox`, plus Crashpad `Operation not permitted`. The DevTools endpoint
comes up, then the browser target dies, so `Runtime.enable` never answers. **This is an environment
limitation, not a product failure**; the E2E runner and driver are untouched by Wave 2.

Fallback executed and cleaned up:

- `PORT=3199 npm run dev` → server on `http://127.0.0.1:3199`; `GET /` → **HTTP 200** (Vite React shell);
  `GET /api/docs` → **HTTP 200**.
- Killed the PID; `curl` to `:3199` afterwards → `000` (connection refused). **No server left running.**
- Incidental log line: `WebSocket server error: Port 24678 is already in use` — Vite's HMR websocket port
  was already owned by a pre-existing process on this machine; the HTTP server was unaffected and the
  process was not touched.

Because Chromium cannot start here, the UI seam (dock rendering, disabled stakes, placed card, toast,
summary) is verified by reading the components and engine tests only, not by a live browser.

---

## 8. Telemetry reset (F5)

`startNewCampaign` (`App.tsx:720-739`) now clears `setBoutEvents([])` (`:730`), `setSpectacleLedger([])`
(`:731`) and `setWorldInboxOpen(false)` (`:732`) immediately after `setCombat(null)`. State exists
(`:432-434`). Loading a save does not need it: telemetry is not part of the payload and
`applyLoadedPayload` already clears the bout streams. No test covers this (App-level), see §10 R2.

---

## 9. Findings summary

| Area | Result |
| :--- | :--- |
| Gates | lint 0 · test 1096/1096 · build 0 |
| Scope | only expected files; no `package.json`/`server.ts`/demo/`dist` changes |
| Wagers | PASS — one wager, once-deducted, clamped finite odds, 65-floor, settle-once, summary payout, save-safe |
| Backed-side lanes | PASS — helpers + wiring correct; independent route-activity probe matches spec exactly |
| Alliance / scandal | PASS — gates, 2–4→3 responses, exactly-once, chain, lapse, distinct agents, missing-participant safety, normalizer |
| W-13 | PASS — behavioural, crosses a real terminal line, next cycle flips |
| E2E | BLOCKED by Chromium sandbox init (environment); dev-server fallback HTTP 200, no server left |
| Docs / parity | PASS — six docs updated accurately; two new parity rows pin wager limits/floor and alliance costs; suite green |

---

## 10. Residual risks

1. **Backed-side derivation is single-war (functional, low likelihood).** `latestWarBacking` looks only
   at the newest `inter_nation_war` record. With two simultaneously active foreign wars (or a
   hand-edited/legacy save), backing in the older war is forgotten once a newer war declaration or
   resolution exists, and its backed side is treated as unbacked — extra lanes cut, never fewer. Normal
   play cannot overlap wars (four-cycle declaration cooldown vs three-cycle auto-peace) and the bias is
   conservative (no money created), so this is not a blocker, but it is the sharpest edge in Wave 2.
2. **No automated App-level test for the wager seam or telemetry reset (coverage).** Placement,
   settlement ordering, `dinariiEarned`, the summary toast, and the F5 reset are verified by reading
   `App.tsx` and by engine tests only; `handleConcludeCombat` has no unit test. With E2E unavailable in
   this environment, the browser layer is unverified at runtime.
3. **`settled` guard vs. the App's pre-settlement `combat`.** The engine guard protects a *persisted*
   settled wager, but `handleConcludeCombat` passes the pre-settlement `combat`; a caller able to invoke
   it twice with the same closure would pay twice. The UI cannot do this (`setCombat(null)` + theater
   change on the first call, discrete click flushes), so it is defense-in-depth only — worth a comment
   fix, not a code change.
4. **`09-wave2-integration-report.md` is stale in two places:** §2 reports 1094 tests (now 1096), and
   §4.3 says the living-world/DOCUMENTATION/parity docs are still unmodified — they are now updated and
   green. The verifier notes this; no action needed beyond awareness.
5. **Fixed stake ladder.** With a purse below 100 DA every stake button disables (`floor × 0.25 < 25`)
   and no custom amount exists; this follows the spec's fixed stakes, but such a player simply cannot
   wager on that bout. Documented behaviour, not a bug.
6. **F1 test edited outside the integrator's owned list** (see §2) — accepted as spec-required and
   stronger than before.

---

## 11. Verdict

**PASS.** Every Wave 2 acceptance criterion in `08-wave2-spec.md` §6 is met and evidenced: the wager
engine's gates/odds/payout/save behaviour, the durable backed-side lanes through `advanceGlobalCycle`,
the two new dispatch kinds end-to-end (planner → normalizer → responses → lapse/chain), the W-13
behavioural proof, the telemetry reset, and the documentation/parity surface. All three gates are green
(1096/1096 tests). E2E could not run because Chromium's sandbox cannot initialise in this environment;
the dev-server fallback returned HTTP 200 on both the shell and `/api/docs`, and the server was stopped.
Residual risk #1 is the only functional edge worth tracking into Wave 3.
