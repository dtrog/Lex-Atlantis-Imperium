# 06 · Independent Review — Living Arena Sprint

> **Reviewer:** `reviewer-2` (independent verification; no source or test edits were made)
> **Reviewed:** the integrated working tree at HEAD `7b88ef7` + uncommitted sprint diff, against
> `docs/plans/living-arena/03-design-spec.md` (§9 acceptance) and
> `docs/plans/living-arena/04-integration-report.md`; the post-repair pass in §6 also reviewed
> `docs/plans/living-arena/07-repair-report.md`.
> **Date:** 2026-12-13
> **Verdict:** **NEEDS REVISION** (original review, see §4) — superseded by the post-repair
> re-review in **§6**, whose current verdict is **PASS WITH FINDINGS**.

---

## 1. Verification runs

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — 1053 tests / 1053 pass / 0 fail (~4.4 s) |
| `npm run build` | not re-run by this review (integration report claims exit 0) |
| E2E | **not verified.** `node tests/e2e/run-e2e.mjs --tier=3 --filter='Spectator' --swiftshader` matched 0 tests, and the driver failed at CDP bootstrap (`CDP WebSocket closed while waiting for Runtime.enable`). No E2E assertion for any new hook exists yet (§4 F9). |

Runtime reproductions were written as out-of-tree `/tmp` scripts only (not committed): a graded vs
ungraded settlement (`100 DA` vs `128 DA`), a defeat-grade settlement, a war→advance route check, a
mob re-buy after log eviction, and a spectator-launch event capture. Their outputs are quoted in the
findings.

The diff was inspected in full: `src/App.tsx`, `src/game/types.ts`, `src/game/strategyEngine.ts`,
`src/game/saveSystem.ts`, `src/game/arenaCircuitEngine.ts`, `src/game/spectacleInterventions.ts`,
`src/components/CombatArena3D.tsx`, all new `src/game/livingWorld/**`, `src/components/WorldDispatchInbox.tsx`,
the new/edited tests, and the docs.

---

## 2. Acceptance criteria — A-1 … A-14, W-1 … W-14

Legend: **PASS** = criterion demonstrated by code + an executed test; **PARTIAL** = code exists but the
criterion's test level was not met/run, or the letter passes while the end-to-end behaviour does not;
**FAIL** = reproducible violation.

### 2.1 Arena

| # | Status | Evidence |
| :-- | :-- | :--- |
| A-1 | **PASS** | `arenaBarker.ts:52,255` (FNV hash; no random/clock); `arenaBarker.test.ts:70` (byte-identical feed, `structuredClone`); `barkerLines` is a pure fold over the structured events (`arenaBarker.ts:425-458`). |
| A-2 | **PASS** | `arenaBarker.ts:285-415` (first blood once, kill before synthetic `card_close`, finisher <20 %, lull on a completed damage-free turn, 2-turn lull gate); `barkerLines` drops adjacent same kind/text except kill↔finisher (`:432-444`); tests `arenaBarker.test.ts:91,109,133,152,205`. |
| A-3 | **PASS** | `deriveBoutBeats` always emits `card_open` and reads `events` defensively (`arenaBarker.ts:311,345`); `arenaBarker.test.ts:181`. |
| A-4 | **PASS** | `deriveCrowd` is `createCrowd` then one `stepCrowd` per event (`crowdMoodEngine.ts:232-244`); every meter is clamped/rounded (`:91-99`); tests `crowdMoodEngine.test.ts:127,149`. |
| A-5 | **PASS** | `verdictBand` order and bounds (`crowdMoodEngine.ts:82-88`); boundary test `crowdMoodEngine.test.ts:180-200` (74/75, 54/55, 39/40, 59/60, bloodlust gate). |
| A-6 | **PASS** | `SPECTACLE_GRADES` (`spectacleGrade.ts:34-85`); `spectacleGrade.test.ts:86-126`; doc table parsed and compared at `arenaDocParity.test.ts:228-250`. |
| A-7 | **PASS** | `legacy = min(100, 30 + combos*8)`; victory `spectacle = max(legacy, weighted)` (`spectacleGrade.ts:146,168-170`); test `spectacleGrade.test.ts:128`. |
| A-8 | **PASS** | `bonusDinarii` formula + `floor(purse*0.35)` cap, `0` on defeat (`spectacleGrade.ts:175-179`); test `spectacleGrade.test.ts:153-211` (incl. the 90 DA ×1.35 → 31 DA rounding edge). |
| A-9 | **PASS** | Victory block pays the fixed purse and legacy fervor only when ungraded (`strategyEngine.ts:2997-3013`); test `arenaDocParity.test.ts:261-285`; review repro: plain `+100`, graded `+128`, fame/boredom unchanged for ungraded. |
| A-10 | **PARTIAL** | Card is rendered with `data-grade`/`data-spectacle`/`data-purse-bonus` before the existing conclude button (`CombatArena3D.tsx:2866-2920`, button after), and the grade is memoised once in App (`App.tsx:531-543`). No E2E was run and no E2E assertion exists for this hook; reachability within 1.6 s is inspection-only. |
| A-11 | **FAIL** | Cost, phase, deterministic messages, spawn rules and AP clamp are implemented (`spectacleInterventions.ts:270-640`; tests `spectacleInterventions.test.ts:270-387`), but the **once-per-bout guard for `buy_mob` is not durable**: it reads `combat.logs`, which is capped at 14 entries (`spectacleInterventions.ts:325`, `:100`, guard `:591`). After 14 subsequent log entries the marker is evicted and the same purchase is allowed again (repro: second laurels purchase succeeded, purse 9850→9700). See F2. |
| A-12 | **PASS** | `spectacleVerdict` guards victory/once, never touches `combat.phase`, and the sadistic Imperator grants no spare relief (`spectacleInterventions.ts` verdict block; tests `spectacleInterventions.test.ts:389-444`). |
| A-13 | **PARTIAL** | `FINISHER_HOLD_MS = 1200` and skip under `prefersReducedMotion()` / software GL (`CombatArena3D.tsx:172,1091-1117`); no E2E, so only component review supports it. |
| A-14 | **PARTIAL** | Camera presets, Pause/Resume and 1×/2× live in the spectacle header (`CombatArena3D.tsx:2410-2444`); auto-play predicate adds `!paused && !holdActive && !spectacleIntro` (`:1059-1088`), so a card can still resolve unattended. No E2E was run. |

### 2.2 Living world

| # | Status | Evidence |
| :-- | :-- | :--- |
| W-1 | **PASS** | `stepLivingWorld` is pure/ordered (`step.ts:49-86`); no random/clock in `livingWorld/**`; test `livingWorldModel.test.ts:171-181` (identical + JSON-cloned campaigns deep-equal). |
| W-2 | **PASS** | One nation then one character creation (`step.ts:72-73`), pending/live caps (`:99-101`), `seq` set only on creation (`:104-115`), `enforceActiveCap` (`:173-191`); tests `livingWorldModel.test.ts:183-229`. |
| W-3 | **PASS** | Nation gate `magistrate` (`nationAgency.ts:110`), character gate `citizen` with C6 `magistrate` (`characterAgency.ts:181,516`), nothing at vetting; tests `livingWorldNations.test.ts:130`, `livingWorldCharacters.test.ts:172`. |
| W-4 | **PASS** | All planners return 3–4 responses; affordability is checked at render and again at resolve; refusal returns the same campaign reference (`model.ts:1302-1324,1407-1431`); test `livingWorldModel.test.ts:231-253`. |
| W-5 | **PASS** | Resolver refuses non-`pending` and writes effects + status atomically (`model.ts:1286-1400`); test `livingWorldModel.test.ts:255-279`. |
| W-6 | **PARTIAL** | The response itself severs exactly the routes touching either belligerent and backing one side reopens it (`nationAgency.ts:541-544,420-497`; test `livingWorldNations.test.ts:347-392`). **But the next `advanceGlobalCycle` re-activates every route whose endpoints are not hostile** (`strategyEngine.ts:3677-3696`), and route income never checks `route.active`; the war's trade consequence is effectively erased (see F1). |
| W-7 | **PASS** | Expiry applies the lapse delta once, removes the dispatch, records `lapsed` in history, never touches `dinarii` (`step.ts:131-170`); test `livingWorldModel.test.ts:281-315`. |
| W-8 | **PASS** | `accept` returns exactly one launch with the dispatch id and marks `accepted` (`model.ts:1355-1400`); settlement guard `accepted && resolvedCycle === null` (`:1438-1480`); expiry pays the refuse tier once; tests `livingWorldModel.test.ts:450-563`, `livingWorldCharacters.test.ts:438-505`. |
| W-9 | **PASS** | `back_a` moves both agents and the bond by −15; vanished agent lapses without throwing (`characterAgency.ts:427-484`, `step.ts:226-237`); tests `livingWorldCharacters.test.ts:358-436`. |
| W-10 | **PASS** | `normalizeLivingWorld` is total, drops unknown kinds/sources/statuses, de-dupes ids, clamps every number, re-caps arrays, and is idempotent (`model.ts:331-815`); tests `livingWorldSave.test.ts:98-560`. |
| W-11 | **PASS** | `createInitialCampaign` seeds `livingWorld` (`strategyEngine.ts:499`); save registry row (`saveSystem.ts:1014-1015`); test `livingWorldSave.test.ts:120-135` uses the real `normalizeCampaign` and legacy-key parity. |
| W-12 | **PASS** | Finite guards in the resolver/normalizer (`model.ts:966-1274`); corrupt-response test `livingWorldModel.test.ts:317-366`; corrupt-save test `livingWorldSave.test.ts:752-788`. |
| W-13 | **PARTIAL** | Ordering is correct by inspection: `stepLivingWorld` wraps the life-sim chain *after* `applyEndingState` and before the Chancery tail (`strategyEngine.ts:3804-3839`), and `applyWorldEffects` never writes `endingReached`. However the acceptance test supposed to use an `advanceGlobalCycle` fixture does not: `livingWorldModel.test.ts:368-387` only calls the pure step/resolver, and no committed test asserts the `advanceGlobalCycle` insertion at all (integration-report smoke was out-of-tree). |
| W-14 | **PARTIAL** | Drawer + HUD button + badge exist, are hidden during vetting/demo, and resolve through the single resolver (`WorldDispatchInbox.tsx:106-330`, `App.tsx:1660-1694,1091-1125,3484-3492`); legacy/empty state is safe. No E2E was run/added, and the full-screen backdrop makes the "not a modal, the cycle can still be advanced behind it" claim a two-click interaction (see F6). |

---

## 3. Integration checklist

### 3.1 Correctness

- **Barker / crowd / grade determinism — PASS.** No `Math.random`/`Date.now` in the new narrative
  engines (grep clean); line/band selection is hash-derived (`arenaBarker.ts:52,255`); tests deep-equal
  across `structuredClone`.
- **Legacy fixed-purse behaviour — PASS.** `applyArenaOutcomePost` only adds the bonus/fame/boredom when
  a grade exists and only on victory (`strategyEngine.ts:2997-3013`); ungraded `applyCombatOutcome`
  pays exactly `dinariiEarned` and legacy fervor (review repro: 100 vs 128; test `arenaDocParity.test.ts:261`).
- **Exactly-once living-world resolution — PASS.** One resolver, atomic effects+status, `status !==
  'pending'` guard, second call returns the unchanged state (`model.ts:1286-1324`; W-5/W-7 tests).
- **Lapse & commands applied once — PASS.** `expireDispatches` removes records before/with the lapse
  write; `issue_standing_mission` de-dupes by mission id; re-stepping does not replay (`step.ts:131-190`).
- **N5 route severance / auto-peace — PARTIAL.** Auto-peace works (`nationAgency.ts:568-607`; test
  `:455-486`), but route severance is undone by the next cycle (F1).
- **C6 launch/settle idempotency — PASS.** Accept returns one launch intent with `challengeId ===
  dispatch.id`; settlement requires `accepted && resolvedCycle === null`; a lapsed accepted challenge
  pays the refuse tier once (`model.ts:1355-1480`; W-8 tests).
- **NaN / clamping — PASS for the living world** (finite guards at every scalar, W-12). `gradeBout`
  itself does not guard a non-finite `combat.turn` (`spectacleGrade.ts:141`), but its inputs are
  engine-owned numbers; residual only.

### 3.2 Integration safety

- **`advanceGlobalCycle` after ending evaluation — PASS.** `stepLivingWorld` is inserted around the
  existing life-sim chain, after `applyEndingState` and before `stepMarkusLedger/Damnatio/Census`
  (`strategyEngine.ts:3804-3839`); the `createStandingMission` closure is built inline and its stage
  uses `deriveProgressionStage(withMood)`.
- **App resets for `boutEvents`/`spectacleLedger` — PARTIAL.** Present in `applyLoadedPayload`
  (`App.tsx:611-613`), `launchCombatMission` (`:902-903`), `launchSpectatorArena` (`:924-925`),
  `launchSpectatorBout` (`:1006-1007`), `launchOwnFighterBout` (`:1054-1055`),
  `launchWorldArenaChallenge` (`:1079-1080`) and `handleConcludeCombat` (`:1192-1193`). **Not**
  reset in `startNewCampaign`/`startDemoWalkthrough`/`runDemoStepAtIndex`, which set a combat directly
  (`:742-760`); a pause→Title→Demo path can carry stale telemetry into a demo gladiator-games card
  (F5). **The launchers also fail to append the opening `executeNpcAlliesTurn` events** to `boutEvents`
  (F4), so the stream starts one exchange late.
- **Grade memo dependencies — PASS.** `[combat, campaign, boutEvents, spectacleLedger]` with the exact
  §7.4 input (`App.tsx:531-543`), used for both the card and settlement.
- **`handleConcludeCombat` attaches grade + settles challenge once — PASS.** `graded` is attached only
  when the memo produced a grade; `settleArenaChallenge` is called once after `applyCombatOutcome`
  (`App.tsx:1147-1195`); return-theater logic unchanged.
- **No stale-closure / double-apply paths — PASS with minor caveats.** The resolver guard makes a
  second answer a no-op; `appendBoutEvents` would duplicate the previous action if a handler were
  called with an unchanged `CombatState` (invalid move/ability), but the current UI guards those
  paths. The demo telemetry leak (F5) is the only state-carry-over found.
- **Stage gating / badge hidden in vetting and demo — PASS.** `progressionStage !== 'vetting' &&
  !demoActive` for the HUD button, and the same predicate gates the drawer (`App.tsx:1663-1694,3484-3492`).
- **Demo walkthrough untouched — PASS** (no diff to `demoWalkthrough.ts`; no auto-open; badge hidden),
  with the F5 telemetry caveat.
- **Return-theater logic unchanged — PASS.** Same `vetting_duel|brawl|gladiator_games → polity`, else
  `wartable` (`App.tsx:1166-1173`).

### 3.3 Player experience

- **Arena surfaces reachable — PASS for cinematic spectacle cards.** Barker panel, crowd meter, verdict
  card, show controls and the three showman verbs are all wired to `CombatArena3D` and the App handlers
  (`CombatArena3D.tsx:2410-2444,2604-2700,2800-2920`; `App.tsx:3162-3168`). Note: the memo grades
  *every* `gladiator_games` bout, but the card/barker/crowd only render when `combat.spectacle` is true,
  so the retinue spectator arena (no `spectatorBout`) and the C6 challenge bout are graded and paid
  without a verdict card (integration report §5.6/§5.7). That is per the §7.4 predicate, but it is a
  presentation gap worth a product decision.
- **Does not block auto-play — PASS by inspection.** The intro now waits instead of gating, the
  finisher banner is `pointer-events-none`, and the verdict card sits above the always-rendered
  `combat-conclude`; pause/speed only delay. E2E not run.
- **Inbox reachable / resolves / legacy+empty — PASS by inspection.** HUD button, drawer, tabs, priced
  responses, affordability reason, `Enter the sand`, empty text and *Yesterday's dispatches* are all
  present (`WorldDispatchInbox.tsx`); legacy campaigns read the empty container via
  `ensureLivingWorld` (`:82,181-189`). No E2E.
- **Does not hide the cycle advance without an obvious close — PASS, with the F6 caveat.** Close
  button, Escape and backdrop close exist, but the backdrop intercepts the first click on the HUD's
  Advance Cycle button (`WorldDispatchInbox.tsx:108-113`).
- **C6 enters the sand with the challenge id — PASS.** `launchWorldArenaChallenge` sets
  `livingWorldChallengeId: launch.challengeId` (`App.tsx:1063-1088`); `handleEnterSand` uses
  `dispatch.id` (`:1110-1125`); settlement looks the id up (`model.ts:1438-1446`).

### 3.4 Test quality

- Behavioural, not implementation trivia, in the main new suites: barker ordering/determinism, crowd
  prefix-fold equality, grade band boundaries and the purse cap, resolver exactly-once/lapse/NaN,
  planner stage gates, loss-of-target lapse, save normaliser idempotency and corrupt-input breadth.
- Weak spots: **A-11's tests only call the verb twice with no intervening logs** (`spectacleInterventions.test.ts:342-387`),
  so the capped-log eviction hole is invisible; **W-13** does not use the specified `advanceGlobalCycle`
  fixture; **W-6** asserts route flags only at response time and never advances a cycle; there is no
  committed test that `advanceGlobalCycle` even calls `stepLivingWorld` (the integration report's smoke
  was out-of-tree). A-8 re-derives the same formula in the test (acceptable because the exact rounding
  edge is also asserted). Doc parity is real: `arenaDocParity.test.ts:228` parses the markdown table and
  compares band-for-band to `SPECTACLE_GRADES`, and `docParityRegistry.test.ts` pins the living-world
  caps/stage gates against `WORLD_LIMITS`/`WORLD_STAGE_RANK`.
- No E2E test file/assertion was added for `barker-line`, `crowd-meter`, `spectacle-verdict`,
  `hud-world-inbox-btn` or `world-inbox`; the design's §10 E2E smoke expectations are therefore
  unverified.

### 3.5 Scope discipline

- **No forbidden edits found.** Central files (`types.ts`, `strategyEngine.ts`, `App.tsx`,
  `saveSystem.ts`, `arenaCircuitEngine.ts`, `docParityRegistry.ts`, `DOCUMENTATION.md`,
  `gameplay-complete-guide.md`, `feature-overview-good-and-evil.md`) are integrator-owned; the feature
  files (`arenaBarker.ts`, `crowdMoodEngine.ts`, `spectacleGrade.ts`, `spectacleInterventions.ts`,
  `CombatArena3D.tsx`, `livingWorld/**`, `WorldDispatchInbox.tsx`) are the owners' per §8. No
  `combatEngine.ts`, `PolityView.tsx`, `demoWalkthrough.ts`, `package.json` or `server.ts` change.
- **No new dependencies, no LLM/network calls, no new theater.** `package.json` is untouched; the
  living-world/barker engines import only local modules; no `Math.random`/`Date.now`; no `nav-tab-*`
  change.
- **Observation (not a defect):** `docs/family-relationships.md` is edited although it is not in the §8
  ownership map or the D-1…D-8 docs plan; the addition is accurate and harmless.
- `src/game/docParityRegistry.test.ts` was edited alongside its owner file; that is test-support, not a
  feature-file violation.

### 3.6 Residual risks

1. War route severance is cosmetic at the economic level (F1) — the player promise "a war severs trade
   routes" and the guide's "War Table's route economy is the visible bill" are not true.
2. A grade is paid on `gladiator_games` bouts that never show a verdict card (retinue spectator and C6);
   per the §7.4 predicate, but the player cannot audit the bonus.
3. Persisted `paused` in `localStorage` can stop auto-play after a reload until the user clicks Resume
   (intentional user control, but "resolves unattended" is conditional).
4. `gradeBout` trusts `combat.turn` (a non-finite turn would propagate NaN); inputs are engine-owned.
5. `beastSpawnTile` treats a tile holding a dead unit (`hp <= 0`) as free (`spectacleInterventions.ts`
   `occupied` filter), so a beast can share a tile with a corpse. Low.
6. Doc/engine wording drift: `docs/arena-breeding-gambling.md:79` omits the +18 fervor that the
   `buy_mob` crowd fold also applies to `chant` (`crowdMoodEngine.ts:211-214`); the "fixed
   `BOUT_PURSES`" parenthetical in the standard-rewards bullet now sits beside "multiplied by its
   spectacle grade".
7. Integration report count drift: 1051/1051 vs the actual 1053/1053 (two tests landed after the report).

---

## 4. Findings, ranked by severity

> No fix was applied. Each finding is file:line, failing scenario, and the minimal change the owner
> could make.

### F1 — HIGH — N5's war route severance is undone by the next `advanceGlobalCycle`

**Where:** `src/game/strategyEngine.ts:3677-3696` (the pre-existing route refresh: `isBlocked` is
`stance === 'hostile'` only; a non-blocked route is returned with `active: true`, and its income is
computed regardless of `route.active`), `src/game/livingWorld/nationAgency.ts:541-544` /
`:420-497` (N5/backing set `active: false`), `docs/living-world-dispatches.md:116` (claims the war
"strands the lanes" and the War Table is the visible bill).

**Scenario:** resolve an `inter_nation_war` response (`back_aggressor`, `back_defender`, `mediate` or
`sell_arms`; or let the declaration at creation sever both), then press **Advance Cycle**. Because
neither belligerent's `NationState.stance` changed, every route touching them is re-activated and its
gross income is counted again. The severance never costs a cycle of income.

**Repro (out-of-tree):** neutral belligerents, one route between them and one touching the defender;
declaration printed `r_war:false, r_b:false`; after `advanceGlobalCycle` it printed `r_war:true,
r_b:true`.

**Impact:** W-6 passes only at the instant of resolution; the feature's headline chain ("a war severs
trade routes", player promise §1.4) is not delivered. The guide overstates it.

**Minimal fix:** in `advanceGlobalCycle`, treat a route touching a nation with an active living-world
war pair as blocked (or preserve `active: false` while such a pair exists), and skip gross/income for
inactive routes. If a `severed` flag is preferred, add it to `TradeRoute` and have `set_trade_route`
clear it on peace/backing. Add a regression test that resolves a war, advances a cycle, and asserts
the route still has `active: false`.

### F2 — HIGH — `buy_mob`'s once-per-bout guard is a capped-log marker (A-11 FAIL)

**Where:** `src/game/spectacleInterventions.ts:325` (`spectacleMobBought` reads `combat.logs`),
`:100` (`pushSpectacleLog` caps logs at 14), `:591` (the guard in `spectacleBuyMob`); the dock uses the
same read at `CombatArena3D.tsx:2830-2855`.

**Scenario:** buy laurels (or chant), play on until 14 new combat log entries evict the marker
(`log_mob_laurels_*`/`log_mob_chant_*`), then buy the same mob kind again. The verb and the disabled
button both re-enable; the player pays DA again and gains another +18 fervor / +4 ethics (laurels) or
+1 AP / +2 suspicion (chant).

**Repro (out-of-tree):** first laurels purchase `ok:true`, marker present; after replacing the log with
14 newer entries, `spectacleMobBought` returned `false` and the second purchase returned `ok:true`
(purse 9850→9700).

**Impact:** explicit A-11 "once-per-bout" violation; the A-11 tests only call the verb consecutively
and miss it. The beast guard is unit-based and durable; the thumbs guard is a `CombatState` field and
durable — the mob is the outlier.

**Minimal fix (feature-owned):** pin the `log_mob_*` (and `log_verdict`) entries when trimming the log
in `pushSpectacleLog`, e.g. keep pinned entries + `slice(0, 14 - pinned.length)`; or, robustly,
add a durable `CombatState.spectacleMob?: { laurels?: true; chant?: true }` field (integrator, one
types block) and have both the verb and `spectacleInterventionAvailable` read it. Add a test that buys,
inserts >14 logs, and asserts the second buy is refused.

### F3 — MEDIUM — a defeat's verdict card shows Fervor/Fame deltas settlement never applies

**Where:** `src/components/CombatArena3D.tsx:2888` (terminal card always renders
`Fervor {grade.fervorDelta} · Fame {grade.fameDelta} ({fameTotal})`), `src/game/spectacleGrade.ts:196-198`
(returns non-zero `fameDelta`/`fervorDelta` for every band regardless of victory), and
`src/game/strategyEngine.ts:2997-3013` (fame/fervor/boredom are credited only inside
`if (outcome.victory)`).

**Scenario:** lose a spectacle card. The card says, e.g., "Fervor −6 · Fame +2"; settlement changes
neither `arenaRecord.crowdFervor` nor `arenaRecord.arenaFame`.

**Repro (out-of-tree):** forgettable defeat grade `damnatio`, `fervorDelta -6`, `fameDelta 2`;
`applyCombatOutcome` left `arenaFame 50→50` and `crowdFervor 20→20`.

**Impact:** violates player promise §1.5 ("every number shown on screen is the number the engine
pays"). On wins the card and treasury agree (verified: `+28` bonus, fame `+8`, boredom `−4`).

**Minimal fix:** in `gradeBout`, zero `fameDelta`, `fervorDelta` and `boredomDelta` when
`!victory` (the purse bonus is already zero), so the grade object is the single source of truth; or
render the Fervor/Fame line only for victories and label defeat deltas as "—". Add a defeat-card test.

### F4 — MEDIUM — the bout stream misses the opening ally/NPC exchange at launch

**Where:** every launcher sets `setCombat(executeNpcAlliesTurn(encounter, campaign))` without appending
it: `src/App.tsx:905` (combat mission), `:927` (retinue spectator), `:1008` (single-fighter spectator),
`:1056` (own fighter), `:1082` (C6 challenge). `appendBoutEvents` is only called in
`onExecuteMove`/`onExecuteAbility` (`:3125-3142`) and `handleEndCombatTurn` (`:1128-1145`).
`executeNpcAlliesTurn` acts every `controller:'npc'` unit and returns `lastActionEvents`
(`combatEngine.ts:2473-2555`), so the opening action exists but is never captured; the next
`executeEnemyTurn` replaces `lastActionEvents` (`:2752`).

**Scenario:** launch a single-fighter spectacle card. The fighter makes its opening attack
immediately inside `executeNpcAlliesTurn`; the Barker's Box opens with `card_open`, and the crowd
meter/grade never see the hit (and therefore never see first blood or a first-turn kill). The same
happens to the companion/retinue opening turn in non-spectacle bouts.

**Repro (out-of-tree):** `createCombatEncounter(..., { spectator: true, spectatorBout })` had 0 events;
after the launcher's `executeNpcAlliesTurn` it had 1 `move` event (in a real bout, the attack/hit);
the launcher does not append it.

**Impact:** the new show engines undercount every bout's first exchange, which is precisely the
exchange the title-card change was meant to preserve.

**Minimal fix:** in each launcher, after the telemetry reset, do
`const started = executeNpcAlliesTurn(encounter, campaign); setCombat(started); appendBoutEvents(started);`
(add `appendBoutEvents` to the callback deps). A `beginBoutTelemetry(started)` helper keeps the five
sites consistent. Add a test that a launched spectator bout's `boutEvents` contains the opening events.

### F5 — LOW — demo/restart paths can carry stale bout telemetry

**Where:** `src/App.tsx:742-760` (`runDemoStepAtIndex` sets `out.combat` directly),
`:723-730` (`startNewCampaign` sets `combat` null but not telemetry), `:3402` (`PauseModal` → Title).
`startDemoWalkthrough` does not reset `boutEvents`/`spectacleLedger`.

**Scenario:** pause mid-bout → Title → Watch Demo. The demo's `gladiator_games` combat is graded by
the App memo with the previous bout's events/ledger (the demo campaign's own state does not reset
App telemetry), so the demo card/barker can show unrelated beats. The integration report §5.10's
claim ("a manual demo launch happens from the title screen (empty telemetry)") is not always true.

**Impact:** presentation-only in the demo; no save corruption. Contradicts "demo walkthrough untouched".

**Minimal fix:** reset both arrays in `startDemoWalkthrough` and `startNewCampaign` (and in
`runDemoStepAtIndex` when `out.combat` is a new gladiator-games state), mirroring the launchers.

### F6 — LOW — the drawer's full-screen backdrop intercepts the cycle-advance click

**Where:** `src/components/WorldDispatchInbox.tsx:108-113` (`fixed inset-0 z-[59]` backdrop with
`onClick={onClose}`); `src/App.tsx:1777` (`hud-advance-cycle-btn`). The design spec §6.2 says the
drawer is "not a modal — the cycle can still be advanced behind it".

**Scenario:** with the drawer open, the first click on Advance Cycle closes the drawer and does not
advance; a second click advances. The header is visibly dimmed/blocked.

**Minimal fix:** remove the full-viewport blocker (keep the drawer's own Close/Escape, per the spec's
backdrop-close sentence, use a backdrop that leaves the header clickable), or accept and document the
two-click behaviour; at minimum add an E2E assertion that the cycle button is reachable with the
drawer open.

### F7 — LOW — `chant` also warms the crowd, but the arena doc lists +18 fervor only for laurels

**Where:** `src/game/crowdMoodEngine.ts:211-214` (`buy_mob` ⇒ +18 fervor for both buys);
`docs/arena-breeding-gambling.md:78-79` (laurels row has +18 fervor, chant row does not).

**Impact:** the guide's numbers and the meter disagree by 18 fervor for a chant purchase; the code
follows the design spec's single `buy_mob` rule, so the doc is the cheap fix.

**Minimal fix:** document "+18 fervor" on the chant row (and in the chant button tooltip), or add a
distinct ledger kind for laurels/chant (types change) and split the crowd deltas.

### F8 — LOW (test quality) — W-13/W-6/A-11 tests do not cover the integration seam

**Where:** `src/game/livingWorldModel.test.ts:368-387` (W-13 uses `stepLivingWorld` only, not
`advanceGlobalCycle`), `livingWorldNations.test.ts:347-392` (W-6 never advances a cycle),
`spectacleInterventions.test.ts:342-387` (no intervening logs for the mob guard). No committed test
asserts `advanceGlobalCycle().livingWorld.lastStepCycle` or a dispatch created at `magistrate`.

**Minimal fix:** add one `advanceGlobalCycle` fixture test (stage `magistrate`, one hostile nation)
that asserts the step ran, the ending is unchanged, and a lapsed/resolved dispatch lands next cycle;
add the war-then-advance route test and the mob-after-eviction test. These are small and would have
caught F1/F2/F3.

### F9 — PROCESS — A-10/A-13/A-14/W-14 remain unverified by tests

No E2E assertion was added for `barker-line`, `crowd-meter`, `spectacle-verdict`,
`hud-world-inbox-btn`, `world-inbox`, the camera/pause/speed controls or `finisher-banner`; the design
§10 E2E smoke expectations are therefore evidence-free. The integration report says no E2E was run per
instruction. An E2E attempt in this review could not attach to the browser (`CDP WebSocket closed while
waiting for Runtime.enable`), so this review marks those rows PARTIAL rather than PASS/FAIL.

**Minimal fix:** run the spec's filtered E2E in an environment with a working Chrome/CDP, and add the
five assertions the design already names (a Beast Hunt card has ≥1 `barker-line` and a `crowd-meter`;
`spectacle-verdict` exists before `combat-conclude`; at `magistrate` the HUD button opens a drawer with
a card and 2–4 response buttons; the card auto-resolves unattended).

### F10 — NIT — integration report baseline count

`04-integration-report.md` reports 1051/1051; the current tree runs 1053/1053. No functional impact;
update the report if it is kept as the record.

---

## 5. Verdict

**NEEDS REVISION.**

The sprint's architecture is strong: the single living-world resolver is exactly-once by
construction, normalisation is total, determinism holds (no random/clock in the new engines), the
legacy arena (fixed purse) is preserved, the central-file ownership discipline is clean, and the
unit/doc parity suite is green at 1053/1053. The blockers are narrow and each has a small,
owner-scoped fix:

1. **F1** makes the war→route chain cosmetic (W-6 end-to-end).
2. **F2** breaks A-11's once-per-bout guarantee for the mob.
3. **F3** makes the verdict card disagree with the treasury on defeats (player promise §1.5).
4. **F4** leaves every bout's opening exchange out of the barker/crowd/grade.

Fix F1–F4, add the three integration tests in F8, and run the E2E smoke in F9; the sprint should then
be a clean **PASS**. No source or test file was modified by this review; only this report was written.

---

## 6. Post-repair re-review — 2026-12-13

> **Repair reviewed:** `docs/plans/living-arena/07-repair-report.md` (`repair-dev`). This re-review
> read the *current bytes* (not the repair claims): `strategyEngine.ts`, `types.ts`,
> `spectacleInterventions.ts`, `spectacleGrade.ts`, `crowdMoodEngine.ts`, `App.tsx`, and the new
> tests. No source or test file was modified by this re-review.

### 6.1 Verification runs (re-run on the repaired tree)

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — **1061 tests / 1061 pass / 0 fail** (~3.2 s; baseline 1053, +8 repair cases) |
| `npm run build` (`vite build`) | **exit 0** — 171 modules, `2,620.61 kB` (gzip 737.38 kB), built in 448 ms; only the pre-existing >500 kB chunk warning |
| Out-of-tree repros | F1 route-pair survives a cycle with zero contribution; F2 second mob buy refused after log eviction; F3 defeat deltas 0 and settlement unchanged; F4 five launcher captures present |
| Browser E2E | **still not run.** No E2E assertion was added by the repair; the Chrome/CDP bootstrap limitation recorded in `05` §3 reproduces. A-10/A-13/A-14/W-14 remain inspection-only. |

### 6.2 Per-finding re-check (the four original blockers + NaN residuals)

| Finding | Status | Evidence (current bytes) |
| :--- | :-- | :--- |
| **F1** — N5 war route severance undone by the next cycle | **PASS** (war-pair lane) | `strategyEngine.ts:2390-2442`: `isTradeRouteBlocked` blocks a route when an endpoint is hostile **or** the route's unordered pair is an active living-world war pair; `refreshTradeRoutes` returns a blocked lane `active:false` with zero net, zero AMS tax and zero resource. `advanceGlobalCycle` consumes it (`:3733`). Regression test `livingWorldNations.test.ts:493-565` (pair lane shut across a cycle, economics zero, reopens after peace). Re-ran `/tmp/repro-route2.ts`: `after declaration r_war:false, r_b:false` → `after advance r_war:false, r_b:true`; the war-pair lane (`r_war`) is now durable. See F1-R for `r_b`. |
| **F2** — `buy_mob` once-per-bout not durable | **PASS** | `types.ts:1875-1881` adds optional `CombatState.spectacleMobBought`; `spectacleInterventions.ts:329-341` reads the durable field with the legacy `log_mob_*` fallback; `withMobBought` records on both success paths (`:645,:654`). Regression test `spectacleInterventions.test.ts:389-437` (both coins, 20-entry log flood, JSON round-trip, second buy refused). Re-ran `/tmp/repro-mob.ts`: after eviction `spectacleMobBought` is `true`, the second buy is `ok:false` and the purse is unchanged (`9850`). |
| **F3** — defeat verdict card shows deltas settlement never pays | **PASS** | `spectacleGrade.ts:194-210` returns `fervorDelta = fameDelta = boredomDelta = 0` whenever `phase !== 'victory'` (bonus already zero), while the grade/spectacle/verdict/Imperator lines remain. Victory path unchanged; regression `spectacleGrade.test.ts:153-181`; doc corrected at `docs/arena-breeding-gambling.md:108`. Re-ran `/tmp/repro-defeat-card.ts`: defeat `fervorDelta 0, fameDelta 0, bonus 0`; settlement `arenaFame 50→50`, `crowdFervor 20→20` — the card and the treasury now agree. |
| **F4** — opening ally/NPC exchange dropped by launchers | **PASS** | All five launchers now do `const started = executeNpcAlliesTurn(encounter, campaign); setBoutEvents(started.lastActionEvents ?? []); setCombat(started);` (`App.tsx:905-907,929-931,1012-1014,1062-1064,1089-1091`; the challenge launcher spreads `livingWorldChallengeId` onto `started`). `arenaOpeningTelemetry.test.ts` proves behaviourally that the opening events exist and pins the five captures structurally (no React harness). The `setBoutEvents([])` reset precedes the assignment. |
| **R2** — `gradeBout` NaN → purse | **PASS** | `spectacleGrade.ts:141-147` (`finiteInt`), `:163` (`?? []`), `:179-180` (finite purse guard), `:219-221`; test `spectacleGrade.test.ts:183-215`. |
| **R3** — `deriveCrowd` partial input | **PASS** | `crowdMoodEngine.ts:232-239` (`input.events ?? []`, `input.interventions ?? []`); `crowdMoodDefensive.test.ts:36-54` (partial `BoutNarrativeInput` equals the seeded crowd and grades finite). |

### 6.3 Acceptance table after repair

Only the rows whose status changed are called out explicitly; the rest are unchanged from §2.

| Area | Status | Note |
| :--- | :-- | :--- |
| A-1 … A-9 | **PASS** | unchanged. |
| A-10 | **PARTIAL** | unchanged: the card/hook code is present, but browser E2E is still not run and no E2E assertion was added. |
| **A-11** | **PASS** | durable `spectacleMobBought` guard + F2 regression; the beast and thumbs guards were already durable. |
| A-12 | **PASS** | unchanged. |
| A-13, A-14 | **PARTIAL** | code present; browser E2E still not run/no assertion added. |
| W-1 … W-5 | **PASS** | unchanged. |
| **W-6** | **PASS** (with F1-R) | The war-pair lane is severed at declaration, stays severed across `advanceGlobalCycle`, contributes zero, and reopens after peace. The wider third-party/backing-opponent lane residual is F1-R below. |
| W-7 … W-12 | **PASS** | unchanged. |
| W-13 | **PARTIAL** | unchanged: the test still uses `stepLivingWorld` rather than the specified `advanceGlobalCycle` fixture; the F1 test does call `advanceGlobalCycle` but does not assert the ending ordering. |
| W-14 | **PARTIAL** | unchanged: drawer/HUD code is present but E2E is unverified, and the backdrop swallows the first cycle click (F6). |

### 6.4 Remaining findings

- **F1-R — LOW/MEDIUM (new, narrowed): third-party lanes / backing-opponent durability.** The
  war-*pair* lane is fixed, but a lane from a belligerent to a **third court** is still only severed
  at declaration/backing time. Re-ran the backed scenario: after `back_aggressor` the response state
  is `r_both:false, r_aggressor:true, r_defender:false`; after one `advanceGlobalCycle` it is
  `r_both:false, r_aggressor:true, r_defender:true`. So the immediate "backing a side cuts the other
  side" is not durable for the opponent's third-party lane. The repair report documents that
  third-party lanes reopen "unless the player backed that side", but the backing-*opponent* case
  still contradicts the old W-6 immediate assertion. Optional fix: persist a per-route `severed`
  flag (or a `backedSide` marker on the war relation) and have `isTradeRouteBlocked` block the
  unbacked belligerent's third-party lanes; otherwise document the pair-only semantic explicitly.
  Not a blocker for the assigned pair-scoped repair.
- **F5 (LOW)** demo/restart stale bout telemetry — not fixed (repair report says out of scope).
- **F6 (LOW)** drawer backdrop swallows the first Advance Cycle click — not fixed.
- **F7 (LOW)** `chant` +18 fervor doc omission — not fixed (the F3 doc edit did not cover it).
- **F8 (LOW, test quality)** W-13 still lacks the specified `advanceGlobalCycle` fixture; W-6 now has
  the F1 coverage but not the backed-side-then-cycle case; A-11 now covered. F4 is a source-count
  pin plus an engine behaviour test because there is no React harness.
- **F9 (PROCESS)** browser E2E still not run and no E2E assertion added; A-10/A-13/A-14/W-14 remain
  inspection-only. This is the only condition on the verdict.
- **F10 (NIT)** `04-integration-report.md` still reports 1051/1051; the current suite is 1061/1061
  (and the repair report is accurate at 1061). Update the integration report if it is kept as the
  record.

### 6.5 Final verdict

**PASS WITH FINDINGS.**

All four blockers from §4 and both NaN residuals from `05` are fixed and regression-tested; lint,
the full unit suite (**1061/1061**) and the production build are green. No new blocking defect was
found in the repair. Remaining items are the narrowed F1-R route semantic gap, the previously known
F5–F8/F10, and the still-unexecuted browser E2E condition (F9). No source or test file was modified
by this re-review; the header verdict line and this section were the only edits.
