# 09 · Wave 2 Integration Report — The Purse and More Voices

Status: **integrated, green**. Writer: `wave2-integrator`. Scope: Wave 2 §1 (arena
wagers), §4.1 (durable backed-side lanes, F1-R), §4.2 (telemetry reset, F5),
§4.3 (W-13 fixture). Deterministic, save-safe, no new dependencies.

All Wave 2 build files (arena wager engine, arena dock, living-world dispatch
kinds, schema, normalizer) were landed by their writers before this pass; this
report covers only the integration seam and the evidence for it.

---

## 1. Wiring points

### 1.1 Arena wagers (§1)

| Point | Location | Behaviour |
| :--- | :--- | :--- |
| Module import | `src/App.tsx:72` | `placeArenaWager`, `settleArenaWager` from `./game/arenaWager`. |
| Type import | `src/App.tsx:271` | `ArenaBetKind` added to the `./game/types` import block. |
| Placement handler | `src/App.tsx:1169-1187` | `handlePlaceWager(kind, amount)` → `placeArenaWager(campaign, combat, kind, amount)`. On `!ok`: toast and no state change. On success: `playSealStamp`, `setCampaign(res.campaign)` (stake debited), `setCombat(res.combat)` (wager written), success toast. |
| Dock prop | `src/App.tsx:3208` | `onPlaceWager={handlePlaceWager}` on `<CombatArena3D …>` (optional prop, now supplied). |
| Settlement | `src/App.tsx:1213-1221` | In `handleConcludeCombat`, after `applyCombatOutcome` (`:1206`) and `settleArenaChallenge` (`:1208`), and before the summary diff (`:1233`): `settleArenaWager(next, combat, graded, spectacleGrade)`; its `campaign` becomes `next`. |
| Settlement toast | `src/App.tsx:1243` | Win/loss message toasted after the existing victory/defeat audio, alongside the other conclusion state writes. |

Properties of the seam:

- `graded` is the single graded outcome already used by the verdict card
  (`spectacle` attached once), so the purse pays the same grade the player saw.
- The summary diff at `src/App.tsx:1233` is `next.dinarii - campaign.dinarii`, and
  `next` already includes the payout, so `dinariiEarned` reports the purse.
- No double settlement: the block is entered only when `combat.arenaWager` exists,
  and `settleArenaWager` guards `arenaWager.settled`; the conclusion also nulls
  `combat` (`:1241`), so the handler cannot pay a second time.
- The dock itself only renders for `gladiator_games` and before the first blow
  (`src/components/CombatArena3D.tsx:999-1006`), so no other mission or stage sees
  the purse. When `onPlaceWager` is absent the dock is inert (`:2677-2686`,
  `:2708-2711`).

### 1.2 Durable backed-side war lanes — F1-R (§4.1)

| Point | Location | Behaviour |
| :--- | :--- | :--- |
| Import | `src/game/strategyEngine.ts:17` | `isTradeRouteBlockedByWar` from `./livingWorld/nationAgency`. |
| Predicate | `src/game/strategyEngine.ts:2407` | `if (isTradeRouteBlockedByWar(campaign, route)) return true;` inside `isTradeRouteBlocked`, after the hostile-endpoint check (`:2404`) and before the retained pair-ledger check (`:2408-2410`). |

`refreshTradeRoutes` (`:2409`, predicate call at `:2422`) and every
`advanceGlobalCycle` therefore honour the
backed side: the pair lane stays severed, the backed side's other lanes stay open,
the non-backed side's other lanes stay severed, and peace (which clears
`atWarWith`) reopens everything through the same predicate. The pair-ledger check
is kept deliberately: at least one belligerent is always the non-backed side, so a
pair lane can never reopen while the war lasts.

### 1.3 Telemetry reset — F5 (§4.2)

`startNewCampaign` (`src/App.tsx:720-739`) now clears all three transient fields
immediately after `setCombat(null)`:

- `setBoutEvents([])` (`:730`) — barker/crowd event stream;
- `setSpectacleLedger([])` (`:731`) — intervention ledger feeding the grade;
- `setWorldInboxOpen(false)` (`:732`) — living-world drawer chrome.

`applyLoadedPayload` already clears the two bout streams (`:614-615`) because
telemetry is not part of a save payload; loading a wager save therefore shows the
placed dock from `combat.arenaWager`, not stale telemetry.

### 1.4 W-13 fixture (§4.3)

`src/game/strategyEngine.test.ts:291-363` —
`W-13: a dispatch that resolves inside the cycle cannot flip the ending in the same cycle`.

A behavioural fixture was chosen over the order guard (see §4 below). It builds a
knife-edge realm from `createInitialCampaign`:

- `alignment.ethicalDebt = 24` (terminal for `codex_infamiae_exile`);
- `dominance = 85` (one above the `dominance < 85` half of the same ending);
- one pending `arena_challenge` dispatch with `expiresCycle = 1`, so it **lapses
  inside `stepLivingWorld`** on the next `advanceGlobalCycle` and applies its
  documented lapse delta (`-2 dominance`, plus the arena/suspicion effects).

Assertions:

1. `evaluateEnding(state) === null` — exactly 85 is not yet exile.
2. `advanceGlobalCycle(state).livingWorld.lastStepCycle === 2` — the world stepped.
3. `history[0].status === 'lapsed'` — the dispatch really resolved in the step.
4. `endingReached === null` — the ending was evaluated before the step, so the
   same-cycle dominance loss cannot flip it in place.
5. `dominance < 85` — the lapse genuinely crossed the line (the guarantee is
   ordering, not an inert effect).
6. A second `advanceGlobalCycle` sets `endingReached === 'codex_infamiae_exile'` —
   proof the first cycle survived on ordering alone.

### 1.5 Dispatch kinds, stage gating, demo, auto-play

- New kinds (`alliance_offer`, `npc_scandal`) are answered through the existing
  generic host path: `resolveDispatch` (`src/App.tsx:1106-1128`) calls
  `respondToWorldDispatch` and stores the returned full state, so no per-kind App
  handler is needed. The inbox stays stage-gated to non-`vetting`
  (`src/App.tsx:3534`) and generation is gated by the engine planners
  (magistrate+/citizen+), so no new App gate was introduced.
- The wager dock cannot bypass stage gating: it exists only inside an already
  stage-legal `gladiator_games` combat, and gate/cap checks live in
  `placeArenaWager`.
- Demo: the gladiator demo step concludes through the demo engine
  (`src/game/demoWalkthrough.ts:1000-1072`, `buildCombatOutcome` →
  `applyCombatOutcome`), not `handleConcludeCombat`; no wager is placed, so no
  settlement path runs. The optional `onPlaceWager` prop does not affect the
  step's assertions (unit counts/logs/companion topics).
- Auto-play/title card: untouched; the dock is an independent panel and is not
  tied to the title-card timer.
- Autosave/load: the debounced autosave includes `combat`
  (`src/App.tsx:571-575`), and `createSavePayload` deep-clones the whole
  `CombatState` (`src/game/saveSystem.ts:1505`), so `arenaWager` is persisted and
  restored verbatim; the F5 quicksave uses the same payload path.

---

## 2. Commands and results

Run from the repo root on the integrated working tree:

| Command | Exit | Result |
| :--- | :---: | :--- |
| `npm run lint` | 0 | `tsc --noEmit`, clean (no output). |
| `npm test` | 0 | Final tree: `tests 1097 · pass 1097 · fail 0` (`tsx --test src/game/*.test.ts`, ~3.9 s). At the moment of this integration pass it was 1094. |
| `npm run build` | 0 | `vite build`, 172 modules, `✓ built in 518ms`; only the pre-existing >500 kB chunk advisory. |

Test count moved from the Wave 2 build baseline of 1093 to **1097** across the
integration + docs pass: the new W-13 fixture, two doc-parity tests, and the
live-war cooldown regression (no test was removed).

Additional engine-level probes (not committed; run through `tsx` during this pass
to validate the seam):

- Wager lifecycle on a real `createCombatEncounter(..., 'gladiator_games', …)`:
  placement debits once, a second placement is rejected, a spectacle wager at
  odds 1.9 pays 190 on a graded 70, `dinariiEarned` includes the payout, and a
  second `settleArenaWager` pays 0 with the purse unchanged; an ungraded spectacle
  wager loses.
- Mid-bout save: `createSavePayload` → `serializeSaveForExport` →
  `parseImportedSaveJson` on a legitimate magistrate-stage campaign preserves
  `combat.arenaWager` losslessly (`{"kind":"win","amount":100,"odds":1.4,"placedTurn":1}`)
  along with dinarii and stage.
- F1-R through the real predicate: with an `inter_nation_war` pair at war and a
  `back_aggressor` answer in history, `isTradeRouteBlocked` returns true for the
  pair lane and the unbacked side's other lane, false for the backed side's other
  lane; `refreshTradeRoutes` yields `r_both:false, r_a:true, r_b:false`; clearing
  the war reopens everything.

---

## 3. Test additions

1. **New** — `src/game/strategyEngine.test.ts:291` (W-13 fixture described in
   §1.4). This is the only addition to the test file, per the assignment.
2. **Adjusted** — `src/game/livingWorldNations.test.ts:790-816` (F1 test). Its
   Wave 1 expectation was that an **unanswered** foreign war severs only the pair
   lane, so it compared the whole-cycle net difference against `r_both`'s yield.
   Wave 2 §4.1 and the landed `isTradeRouteBlockedByWar` deliberately sever every
   lane touching a belligerent while no side is backed (the throne's silence is
   the war's bill for both courts), and the seam now applies that helper. The test
   now asserts the three severed lanes explicitly and compares net/tax/resource
   differences against their sum. Intent (a severed lane pays no net, no AMS tax
   and no resource) is unchanged; see §4 for the ownership deviation.

---

## 4. Deviations and gaps

1. **Ownership deviation — one test edited outside the owned list.**
   The assignment owns `strategyEngine.test.ts` (W-13 only). The F1 test in
   `src/game/livingWorldNations.test.ts` is world-dev's file, but its Wave 1
   assertion is unsatisfiable once F1-R is wired: my first full `npm test` failed
   it with `93 !== 31` because the unanswered war now also severs
   `r_aggressor`/`r_defender`. I made the minimal semantic update described in §3
   rather than leave the suite red or weaken the wiring. Rationale: the helper and
   its dedicated F1-R test (world-dev, `livingWorldNations.test.ts:850-929`)
   encode the Wave 2 rule, and `nationAgency.ts` documents `strategyEngine` as its
   thin caller. **Verifier: please confirm this adjustment is acceptable to
   world-dev, or reassign it.**
2. **Behavioural W-13 fixture chosen over the order guard.** A source-order guard
   (`applyEndingState` before `stepLivingWorld`) would only restate the code; the
   behavioural fixture exercises `advanceGlobalCycle` itself, proves the step ran
   and the dispatch lapsed, proves the lapse crossed a real terminal threshold, and
   proves the next cycle flips — the exact acceptance shape the Wave 1 review
   asked for. No production code was changed to make it pass.
3. **Doc updates were completed by the follow-up docs pass.** `docs/living-world-dispatches.md`
   (eight kinds, alliance offer, court scandal), `docs/arena-breeding-gambling.md`
   (wager markets), `DOCUMENTATION.md`, and the two new `docParityRegistry` rows
   now cover the Wave 2 surface.
4. **No E2E run.** The assignment asked for lint/test/build only; no E2E suite was
   executed in this pass. The verifier should exercise the UI seam below.

---

## 5. What the verifier should exercise

1. **Wager placement (UI).** Enter a `gladiator_games` bout at turn 1, player
   phase. Confirm the dock shows both markets with live odds, that stakes above
   `floor(dinarii × 0.25)` or 500 DA are disabled, place one stake, and confirm
   the dinarii drop immediately and the dock becomes a read-only "Riding on the
   sand" summary.
2. **Wager settlement.** Conclude a won bout with a `win` stake and a graded-65+
   bout with a `spectacle` stake: the toast reports the payout after the
   victory audio, and `BattleSummary.dinariiEarned` includes it. Conclude a lost /
   ungraded bout: the stake stays lost, the toast says so, and no second payout
   occurs on any re-fired conclusion.
3. **One wager / late wager.** Attempt a second wager and attempt placement after
   the first action (action executed, end turn) — both must be rejected with a
   message and no dinarii change.
4. **Mid-bout save/load.** Place a wager, force an autosave (wait ~1 s), reload,
   load the autosave: the placed dock and locked odds return, and settling pays
   once.
5. **F1-R lanes.** In a campaign with an active `inter_nation_war` dispatch,
   answer `back_aggressor`: on the War Table, the aggressor's non-pair lanes stay
   active, the defender's and the pair lane stay inactive across +Cycle, and a
   mediated/auto-peace reopens them.
6. **Telemetry reset.** With a populated bout ledger / open world inbox, start a
   new campaign: the barker/ledger state and the inbox must be empty/closed.
7. **New dispatch kinds.** At magistrate+, answer an `alliance_offer` (accept costs
   200 DA, sets allied; decline/counter apply their deltas and the counter chains);
   at citizen+, answer an `npc_scandal` with expose/blackmail/suppress and confirm
   the documented deltas — all through the same inbox, with no stage gating
   regressions for vetting/citizen.
8. **Demo + autosave.** Run the demo walkthrough to the gladiator step: the arena
   renders with the dock but no assertion fails and no wager is placed; confirm
   autosave/load still round-trips through `saveSystem` without dropping
   `combat.arenaWager`.
