# 04 · Integration Report — Living Arena Sprint

Status: **landed on the integration working tree, waiting for verifier sign-off.**
Writer: `integrator-2` (single integration writer for this task).
Scope of this change: `src/game/types.ts` (one additive block), `src/game/strategyEngine.ts`
(§7.2 + §7.3 only), `src/App.tsx` (§7.4), and this report. No feature file was edited.

Baseline before this pass: `npm run lint` green, `npm test` green at **1051/1051**
(schema, arena and living-world builds already landed). Both were re-run after the change.

---

## 1. `src/game/types.ts` — the one additive change

`WorldEffectDelta` now declares the plural effect groups that `livingWorld/model.ts` already
read through casts (`WorldExtraEffects` / `extraEffectsOf`). Nothing else in `types.ts` changed.

| What | Location |
| :--- | :--- |
| `WorldEffectDelta` (unchanged singular fields) | `src/game/types.ts:987` |
| `nations?: Array<NonNullable<WorldEffectDelta['nation']>>` | `src/game/types.ts:1027` |
| `agents?: Array<NonNullable<WorldEffectDelta['agent']>>` | `src/game/types.ts:1028` |
| `relations?: Array<NonNullable<WorldEffectDelta['relation']>>` | `src/game/types.ts:1029` |
| `bonds?: Array<NonNullable<WorldEffectDelta['bond']>>` | `src/game/types.ts:1030` |

Self-referential indexed access (`WorldEffectDelta['nation']`) is legal TS and was verified with a
minimal isolated `tsc --strict` compile before applying. The fields are optional, so no writer,
reader, fixture or save normalizer had to change. `WorldExtraEffects` in
`src/game/livingWorld/model.ts:906` stays structurally compatible (no edit to that file).

---

## 2. `src/game/strategyEngine.ts`

### 2.1 Imports

- `stepLivingWorld` — `src/game/strategyEngine.ts:16`
- `deriveProgressionStage` — `src/game/strategyEngine.ts:17`
  (`livingWorld/model` was already imported for `createEmptyLivingWorld`; unchanged.)

### 2.2 `advanceGlobalCycle` — §7.2 insertion

- `const cycled = stepLivingWorld(<existing stepMarkusTutor(…withEnding) chain>, { … })`
  — `src/game/strategyEngine.ts:3808`
- `stage: deriveProgressionStage(withMood)` — `src/game/strategyEngine.ts:3831`
- `createStandingMission` builder (`generateStandingMissions([nation], cycle, 1)[0] ?? null`)
  — `src/game/strategyEngine.ts:3832-3835`
- No existing step was reordered. Order is now: `applyEndingState` → all life-sim steps
  (`stepInfrastructureThreats … stepMarkusTutor`) → **`stepLivingWorld`** → Chancery tail
  (`stepMarkusLedger → stepDamnatio → stepCensus → syncApotheosisStage`, unchanged on the return line).

### 2.3 `applyArenaOutcomePost` — §7.3 settlement

- Function — `src/game/strategyEngine.ts:2988`; victory block — `:2997`.
- `legacy = min(100, 30 + combos * 8)` — `:2998`
- `displaySpectacle = max(legacy, clamp(outcome.spectacle ?? legacy, 0, 100))` — `:3002`
- `fervor = grade ? grade.fervorDelta : combos * 2 + 4` — `:3003`
- purse bonus, appended once on a graded victory — `dinarii: next.dinarii + (grade?.bonusDinarii ?? 0)` — `:3007`
- `arenaFame` credit — `:3012`; `crowdBoredom` credit — `:3013`
- `spectacleHigh: max(rec.spectacleHigh, displaySpectacle)` — `:3011`
- demand input is now `max(legacy, clamp(outcome.spectacle ?? legacy, 0, 100))`, floor/thresholds
  untouched — `:3029-3032`
- Ungraded outcomes (`spectacleGrade` absent) pay exactly the fixed `BOUT_PURSES`, credit legacy
  fervor and leave `arenaFame`/`crowdBoredom` unchanged (A-9 preserved).

---

## 3. `src/App.tsx`

### 3.1 State and shared wiring

| What | Location |
| :--- | :--- |
| `boutEvents`, `spectacleLedger`, `worldInboxOpen` state | `src/App.tsx:430-432` |
| `appendBoutEvents` (append `lastActionEvents`, cap 60) | `src/App.tsx:523-528` |
| `spectacleGrade` memo (exact §7.4 input) | `src/App.tsx:531-543` |
| `livingWorldDeps` memo (`deriveProgressionStage(campaign)` + `generateStandingMissions`) | `src/App.tsx:546-555` |
| Dose/sabotage ledger kind + cost maps | `src/App.tsx:307-338` |

`spectacleGrade` is the **only** place the grade is computed: condition
`combat && combat.missionType === 'gladiator_games'`, input
`{combat, campaign, events: boutEvents, interventions: spectacleLedger, card: combat.spectatorBout}`.
It feeds the arena card and settlement from the same value.

### 3.2 Event accumulation

| Hook | Location |
| :--- | :--- |
| `onExecuteMove` → `appendBoutEvents(next)` | `src/App.tsx:3125-3130` |
| `onExecuteAbility` → `appendBoutEvents(next)` | `src/App.tsx:3131-3142` |
| `handleEndCombatTurn` (enemy turn / ally turn) | `src/App.tsx:1128-1145` |

### 3.3 Resets (transient telemetry)

| Where | Location |
| :--- | :--- |
| `applyLoadedPayload` | `src/App.tsx:611-613` |
| `launchCombatMission` | `src/App.tsx:902-903` |
| `launchSpectatorArena` | `src/App.tsx:924-925` |
| `launchSpectatorBout` | `src/App.tsx:1006-1007` |
| `launchOwnFighterBout` | `src/App.tsx:1054-1055` |
| `launchWorldArenaChallenge` | `src/App.tsx:1079-1080` |
| `handleConcludeCombat` | `src/App.tsx:1192-1193` |

### 3.4 CombatArena3D contract (§6.1 / §7.4)

- Props passed (all optional on the component side): `boutEvents`, `spectacleLedger`,
  `grade={spectacleGrade}`, `onSpectacleUnleashBeast`, `onSpectacleBuyMob`, `onSpectacleVerdict`
  — `src/App.tsx:3162-3168`.
- Handlers: `handleUnleashBeast` `:1249-1273`, `handleBuyMob` `:1275-1301`,
  `handleSpectacleVerdict` `:1303-1317`. Each mirrors `handleSpectacleDose`: call the pure verb,
  toast on failure, audio seal, `setCampaign`/`setCombat`, then push
  `interventionEntry(kind, combat.turn, cost, res.message)`.
- `handleSpectacleDose` / `handleSpectacleSabotage` now also push ledger entries
  (`dose_*` / `sabotage_*`, costs from the verbs' own tables) — `:1206-1219`, `:1231-1244`.

### 3.5 `handleConcludeCombat` (§7.4 item 5)

- `:1147-1195`. Builds `outcome`, attaches `{...outcome, spectacle, spectacleGrade}` **only when the
  memo produced a grade**, calls `applyCombatOutcome(campaign, graded)`, then
  `settleArenaChallenge(next, combat.livingWorldChallengeId, {won, spectacle})` when the bout carries
  a challenge id. Prisoner capture, return-theater routing and `BattleSummary` are unchanged;
  `dinariiEarned` is still a diff, so it now includes the graded purse bonus.

### 3.6 Living-world handlers (§7.4 item 6)

| What | Location |
| :--- | :--- |
| `launchWorldArenaChallenge` (gate → `createCombatEncounter(nation,'gladiator_games',campaign,{})` → `executeNpcAlliesTurn` → `livingWorldChallengeId` → resets → `setTheater('combat')`) | `src/App.tsx:1063-1088` |
| `resolveDispatch` (`respondToWorldDispatch(…, livingWorldDeps)`, toast on failure, `setCampaign`, launch on `res.launch`) | `src/App.tsx:1091-1107` |
| `handleEnterSand` (`worldDispatchById` → launch accepted challenge's data, never re-resolve) | `src/App.tsx:1110-1125` |

### 3.7 Drawer, badge, Escape (§6.2 / §7.4 item 7)

| What | Location |
| :--- | :--- |
| `worldDispatchCount = pendingWorldDispatchCount(campaign)` | `src/App.tsx:1486` |
| HUD button `hud-world-inbox-btn` + `hud-world-inbox-count`, `aria-label`/`aria-expanded`, hidden when `progressionStage === 'vetting'` or `demoActive` | `src/App.tsx:1663-1694` |
| `<WorldDispatchInbox … />` mounted beside `<CycleLedgerDigest>` (`open` also gated on demo/vetting) | `src/App.tsx:3484-3492` |
| Escape closes the drawer (added to the app-level key chain, dep array updated) | `src/App.tsx:1367-1370`, `:1419` |

Backdrop close is the drawer's own (`WorldDispatchInbox.tsx`), untouched.

### 3.8 What was deliberately not touched

Demo walkthrough (`demoWalkthrough.ts`), stage gating helpers, theater routing, autosave,
`buildCombatOutcome`, `createCombatEncounter`, existing `data-testid` hooks, `markusBriefing`
strings, `saveSystem.ts`, `arenaCircuitEngine.ts`, and every feature file listed in the ownership map.

---

## 4. Verification — commands and exit codes

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — tests 1051, pass 1051, fail 0, cancelled 0, skipped 0 (~3.0 s) |
| `npm run build` (`vite build`) | **exit 0** — 171 modules; output ~2.62 MB JS (pre-existing >500 kB chunk-size warning only) |
| Runtime smoke (out-of-tree `/tmp` script, not committed) | **exit 0** — see below |

> **Post-review repair (docs/plans/living-arena/07-repair-report.md):** after the review round the suite grew to **1061/1061** passing (lint and build still green). The lines above record the state at integration time.

The runtime smoke exercised the two engine seams the unit suite cannot see from App:

- `createInitialCampaign` seeds `livingWorld`; **5 consecutive `advanceGlobalCycle` calls** each set
  `livingWorld.lastStepCycle === campaign.cycle` and never throw (seq 0 / 0 dispatches at the vetting
  stage, which is the documented stage gate — not a bug).
- Identical fresh campaigns settled with and without a synthetic `spectacleGrade`
  (`bonusDinarii: 20`, `fameDelta: 6`, `boredomDelta: -4`, `fervorDelta: 4`):
  graded purse delta − plain purse delta = **exactly 20** (bonus paid once);
  `arenaFame` 10 → 16; `crowdBoredom` 20 → 16.

No E2E suite was run (per instruction) and **no dev server was left running**.

---

## 5. Deviations, decisions and gaps for the verifier

1. **`handleEndCombatTurn` appends the ally-phase result once, not twice.** Spec §7.4 says append both
   staged results. `executeNpcAlliesTurn` starts from `[...state.lastActionEvents]` and returns enemy
   events + ally events (`src/game/combatEngine.ts:2477`, `:2549`). Appending `afterEnemy` *and*
   `afterAllies` would therefore duplicate every enemy-turn event (double barker beats / double crowd
   deltas). Implemented instead: append `afterEnemy` only on the defeat early-return (no ally phase
   runs), otherwise append `afterAllies` once — every event is still captured exactly once.
   See the in-code note at `src/App.tsx:1138-1141`.
2. **The thumbs are not a ledger entry.** `SpectacleInterventionKind` has no `verdict` member
   (`src/game/types.ts:932-941`), and durability is already `combat.spectacleVerdict` (survives save,
   cannot be spent twice). `handleSpectacleVerdict` follows the verb/toast/audio/set-state shape but
   does not push a ledger row.
3. **Dose/sabotage ledger costs mirror the verbs, not `SPECTACLE_INTERVENTION_COSTS`:** alcohol 25 DA,
   `soma`/`nectar`/`dust` 0 (they debit vice-supply stock, matching the `cost: 0 for vice supply`
   note); sabotage chemical/alcohol 120, comfort 150. The showman verbs use
   `SPECTACLE_INTERVENTION_COSTS` (`unleash_*`, `mob_*`) exactly as specified.
4. **`resolveDispatch` deps are built from a `livingWorldDeps` memo** whose `stage` is
   `deriveProgressionStage(campaign)` rather than the render-local `progressionStage`. App computes
   `progressionStage` after its title/customize early returns, and hooks cannot live there; the value
   is identical because both are the same pure call on the same `campaign`.
5. **Accepted C6 launches close the drawer.** `resolveDispatch` / `handleEnterSand` call
   `setWorldInboxOpen(false)` before `launchWorldArenaChallenge` so the battle theater is not hidden
   behind the drawer. Nothing in the spec forbids this; it is a UX decision.
6. **C6 challenge bout is a normal 3D card, not a cinematic spectator card.**
   `launchWorldArenaChallenge` uses the required `createCombatEncounter(nation,'gladiator_games',campaign,{})`,
   so `combat.spectator`/`combat.spectacle`/`spectatorBout` are all absent: the graded memo still
   applies and settlement still attaches `spectacleGrade`, but there is no Barker's Box, crowd meter,
   intervention dock or verdict card for that bout. Verify whether that is the intended C6 presentation
   (the grant opens "the sand" but plays as a standard fight).
7. **Grading also applies to non-spectacle `gladiator_games` cards.** The §7.4 memo condition is
   exactly `missionType === 'gladiator_games'`, so `launchCombatMission('gladiator_games')` bouts are
   graded and paid the bonus at settlement even though the cinematic verdict card only renders when
   `combat.spectacle` is true. This is per the spec's memo predicate, not an optimisation.
8. **`WorldDispatchInbox` has no internal Escape handler.** Close-on-Escape is supplied by App's global
   key chain (backdrop close is the drawer's own). Mounting it elsewhere would need its own listener.
9. **Feature-file observation, not a bug:** `WorldExtraEffects` (`livingWorld/model.ts:906`) is now a
   structural duplicate of the four new optional fields. Keeping it is harmless; the casts in
   `withExtraEffects`/`extraEffectsOf` could be simplified to direct field access in a later pass.
10. **Transient state on demo start.** `boutEvents`/`spectacleLedger` are only reset in launchers,
    `handleConcludeCombat` and `applyLoadedPayload`. A manual demo launch happens from the title
    screen (empty telemetry), so the demo path is unaffected; no `demoWalkthrough.ts` edit was made.

---

## 6. Acceptance-criteria cross-check (integration slice)

- **A-9** (legacy outcome pays fixed purse + legacy fervor): unit tests green; runtime smoke confirms
  a graded outcome adds exactly `bonusDinarii` on top and nothing else in the purse.
- **A-7 / A-8** (spectacle floor, bonus ≤ 35 %): owned by `spectacleGrade.ts`; the integration only
  consumes `displaySpectacle` and `bonusDinarii` once.
- **W-11 / W-13** (fresh `livingWorld`, step after ending): green in `livingWorldSave.test.ts` /
  `livingWorldModel.test.ts`; the cycle wiring is the seam those tests exercise.
- **W-14 / A-10 / A-14** (inbox E2E, verdict card, auto-play): require an E2E run, which this task was
  instructed not to execute. Hooks are in place: `hud-world-inbox-btn`, `hud-world-inbox-count`,
  `world-inbox`, `world-dispatch-*`, `spectacle-verdict`, `spectacle-unleash-*`,
  `spectacle-mob-*`, `spectacle-verdict-spare|slay`, `barker-line`, `crowd-meter`, `finisher-banner`.
