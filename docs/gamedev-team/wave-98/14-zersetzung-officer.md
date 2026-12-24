# Wave 98 — Zersetzunger Review

**Seat 14 of 16 · Wave 98 · review-only.** Baseline HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0`, read 2026-12-24
06:42–06:58 +01:00; dirty worktree (peer reports under `docs/gamedev-team/wave-98/` plus peer-owned files; none reverted,
none attributed to this seat). Wave-91 baseline `3817920`. Since `501e822` nothing has touched `applyZersetzung` or
`adjustStateControl`; the Wave-91 suspicion work did land.

**Question:** after W2-ZERSETZUNG-91-01 fixed the interrogation grace, is the Zersetzer's own instrument — the strike,
the ledger, State Control — priced and bounded like a political weapon, or is it still a click faucet?

## Verdict

**NO — the three-cycle suspension is fixed, but the instrument is not. A first-cycle Arbitrator can disenfranchise a
rival with seven clicks and mint seven Operations; at Hegemon, State Control's clamp still pays Tyranny and Opposition
for free at both ends.**

- **P1, Z-98-01 — one rival can be erased in one cycle for 315 DA.** `src/game/propagandaEngine.ts:377-539` gates a
  strike by office, technique id and `dinarii >= cost`, then never consults cycle or target again. Seven
  `simple_sabotage` (45 DA) clicks on the 78-influence Brussels Regulatory Coalition take it 78→69→60→51→42→33→24→15,
  disenfranchise it at `<=20` on cycle 1, and add `schemesExecuted = 7` (`:522-536`). Probe: a fresh campaign starts
  with **460 DA**; after seven clicks it had **145 DA left, 7 deeds, Shadow 31, suspicion 0**. Because every higher
  office reads `siegesWon + regulatorsAssassinated + schemesExecuted` (`polityEngine.ts:1368-1379`), 315 DA at cycle 1
  buys the Operations that a siege or a regulator assassination is supposed to cost. No per-cycle cap is documented,
  and the Wave-91 task explicitly put a new cap out of scope.
- **P2, Z-98-02 — State Control's clamp still pays for a no-op.** `src/game/propagandaEngine.ts:543-585` computes the
  clamped `stateControl` and then applies the Tyranny/Opposition delta unconditionally. Eight `Tighten` clicks at
  Control 100 leave Control at 100 but raise Tyranny 10→26 and Opposition 70→86; eight `Relax` clicks at Control 0
  leave Control at 0 but cut Tyranny 80→72 and Opposition 70→62. Both buttons are free and unlimited
  (`WarTableView.tsx:1283-1285`, wired in `App.tsx:4336-4348`), inside a panel shown only to Hegemons. The comment on
  `:547` calls a zero/no-op delta "untouched", but only an exact `delta === 0` is.
- **P2, Z-98-03 — ten of eleven techniques are the same rival strike.** `src/game/propagandaEngine.ts:411-412`:
  `drop = technique.id === 'character_assassination' ? 15 : 9`. Every other technique costs 45–95 DA and does exactly
  the same −9 influence to a rival. Probe: `dead_bird` (55 DA) and `social_isolation` (70 DA) both take 78→69; two
  `simple_sabotage` (90 DA total) give −18, so `character_assassination` (90 DA, −15) is strictly dominated. Only
  non-rival targets see the technique differentiation (psyche hits, workRate/health).
- **P2, Z-98-04 — success is still silent and the cost is still hidden.** `App.tsx:3446-3456` toasts only failures and
  then returns the next state. The agent buttons carry `title={tech.description}` with no visible DA price
  (`PolityView.tsx:3204-3221`); heir and slave buttons put the cost in a hover title only (`:4760-4778`, `:5143-5162`).
  `zersetzungRecords` has zero readers under `src/components`; the only Zersetzung feedback is the operative's
  `lastResult` row and the CouncilView inline notice on its own path. Wave-91 Z-05 is unchanged.
- **P3, Z-98-05 — the Hegemon gate is enforced by callers, not by the strike.** `applyZersetzung` checks only
  `canPerformAction` (office), and the autonomous Zersetzer branch assumes `custos_umbrae` and calls
  `applyZersetzung` without any stage check (`operativeEngine.ts:244-253`). Probe on a fresh campaign whose
  `canPerformStageGatedAction(campaign,'zersetzung','zersetzung').allowed` is `false`: `spawnOperative(...,'zersetzung')`
  succeeds and `stepOperatives` lands a strike (78→69, +1 scheme, 4740→4675 DA, Shadow 10→13). No normal button
  reaches this pre-Hegemon, but the kernel and operative engine permit it.
- **What already holds.** The suspicion grace is real (`strategyEngine.ts:1377-1420`: three cycles after a resolved
  interrogation; legacy records without `resolvedCycle` are eligible immediately). A disenfranchised rival is refused
  before any DA, Shadow, record or scheme write (`propagandaEngine.ts:405-409`; probe's 8th click returned the refusal
  with all counters frozen). Every successful strike adds Shadow +3 and one Zersetzer deed (−16 ethics). The 40-record
  cap, refusal on unknown targets, and the 0–100 clamp on influence are in place. Rival influence never goes
  below 0.
- **Verdict in one line for the synthesis:** Zersetzung needs one bounded ceiling (W2-ZERSETZUNG-98-01) and one honesty
  fix at State Control's bounds (runner-up); the suspicion fix can be closed.

## Evidence inspected

- `HEAD` + `git status --porcelain` at 06:42 +01:00: `e14e93d985c545f7b36413e2498ce67b5a6373d0`; only
  `docs/gamedev-team/wave-98/` and peer-owned paths dirty. Wave-91 report read at
  `docs/gamedev-team/wave-91/14-zersetzung-officer.md`; `docs/zersetzung-and-propaganda.md:36-76,213`.
- Strike kernel: `src/game/propagandaEngine.ts:26` (`ZERSETZUNG_LOG_LIMIT = 40`), `:377-539` (`applyZersetzung`),
  `:543-585` (`adjustStateControl`). Read `:402-419` (rival branch, refusals, drop, disenfranchise), `:502-536`
  (record, Operations counters), `:536-539` (deed, briefing, return).
- Cycle and suspicion: `src/game/strategyEngine.ts:1377-1420` (`SUSPICION_GRACE_CYCLES = 3`, `evaluateSuspicion`,
  `triggerInterrogation`, `resolveInterrogation`), `:1369` (Treason charge at `schemesExecuted >= 2`), `:4651-4659`
  (tyranny ≥ 25 adds +10 suspicion), `:4755-4777` (cycle tail; `evaluateSuspicion` runs after the autonomous step).
  Also `:656` and `:871` (the two legacy `schemesExecuted` writers), `:4764` (settlement call).
- Other readers: `polityEngine.ts:1368-1379` (office gates), `missionPlannerEngine.ts:177` (strategy),
  `src/components/ImperiumWorld3DView.tsx:1204` (Schemes Executed stat line).
- Operatives: `src/game/operativeEngine.ts:234-252` (Zersetzer run), `:393-404` (`stepOperatives` increments
  `missionsRun` every cycle). `src/game/operativeEngine.test.ts:208-224` (operative embodies Custos Umbrae; a fresh
  `rich()` state is expected to strike once).
- UI callers: `src/App.tsx:1588-1603` (world whisper), `:3446-3456` (PolityView), `:3719-3744` (spawn/direct),
  `:4336-4348` (State Control), `:4736-4744` (second success callback). `src/components/PolityView.tsx:914-915`
  (`canApplyZersetzung`), `:2440-2640` (cadre/operative rows/lastResult), `:3204-3221`, `:4760-4778`, `:5143-5162`.
  `src/components/WarTableView.tsx:283` (`showPropaganda = isHegemon`), `:1270-1295` (Tighten/Relax/Sweep).
  `src/components/CouncilView.tsx:1072-1123`; `src/game/worldRites.ts:735-835`; `src/game/actionGating.ts:66,91,144`;
  `src/game/civicRolesEngine.ts:534-650` (readiness copy).
- Docs: `docs/zersetzung-and-propaganda.md:36-56` (technique and target tables; rival `−15` only for Character
  Assassination, `−9` otherwise), `:61-76` (Speculator +5/cycle, Sweep gating), `:213` (interrogation).
- Probe ``/tmp/w98-zersetzung/probe.ts`` run from the repo with `./node_modules/.bin/tsx`: a fresh profile,
  `currentOfficeId: 'custos_umbrae'`, `dinarii: 5000` unless noted. Exact lines:
  - `TIGHTEN@100 x8: {"control":100,"tyranny":26,"opposition":86,"ident":false}` (from 100/10/70).
  - `RELAX@0 x8: {"control":0,"tyranny":72,"opposition":62}` (from 0/80/70); `RELAX@0 once` from 10/6 → 9/5.
  - `START-PURSE SPAM: {"startDinarii":460,"strikes":7,"influence":15,"disenfranchised":true,"schemes":7,"spent":315}`
    after seven `simple_sabotage` on one rival; `suspicion:0`, `shadow:31`, `deeds:7`, `records:7`.
  - Eighth click: `{"n":7,"spent":315,"ok":false,"lastMsg":"A disenfranchised rival cannot be targeted.",...,"influence":15,...,"suspicion":0}`.
  - `RIVAL TECH EQUIV: {"a":69,"b":69,"sameDamage":true}` for `dead_bird` vs `social_isolation`.
- Probe ``/tmp/w98-zersetzung/stage-probe.ts``: `{"hegemonGate":false,"gateReason":"Complete the Trial of Spirit (Vetting) before exercising imperial authority.","spawnOk":true,"operativeCount":1,"influenceBefore":78,"influenceAfter":69,"schemes":1,"dinariiBefore":4740,"dinariiAfter":4675,"shadowBefore":10,"shadowAfter":13,"lastResult":"Pebble Counters against High Commissioner Astrid Lindholm (-9 influence)."}`.
- Peer wiring read only: `docs/gamedev-team/wave-98/08-programmer.md`, `12-crime-economics.md` (format and
  peer-reported 261-test baseline; not reproduced here).

## Findings

| ID | Sev | Evidence | Impact / reproduction | Recommended fix |
|---|---|---|---|---|
| Z-98-01 | P1 | `src/game/propagandaEngine.ts:377-539`: only gates are office, technique, kind, `dinarii >= cost`; rival branch `:411-418`; counters `:522-536`. Probe: 7 × `simple_sabotage` from 460 DA → 145 DA, influence 78→15, disenfranchised cycle 1, `schemesExecuted 7`, suspicion 0. `polityEngine.ts:1368-1379` reads that counter for every higher office. | One rival is removed in one cycle and the player buys seven Operations at 315 DA with no time, war or exposure cost. Works on every role that can reach Hegemon; the starting purse alone funds it. Under a one-strike-per-cycle rule the same rival would take seven cycles and 315 DA and give the state seven chances to respond. | Add a persisted per-cycle rival-strike stamp (cycle number, not a decrementing counter) checked in `applyZersetzung` before any DA/Shadow/record/counter write; refuse a second rival-faction strike in the same cycle with one message. Cover manual, whisper and operative callers (the operative must idle without paying). Tests: first strike lands, next six refuse with dinarii/Shadow/deeds/schemes unchanged, next cycle allows again, legacy save without the field still strikes once. |
| Z-98-02 | P2 | `src/game/propagandaEngine.ts:543-585`: clamp computed at `:551-553`, then `:555-565` adds +2 Tyranny/+2 Opposition even when `stateControl` is unchanged; `:566-579` subtracts at the floor. Probe numbers above; no DA/cycle cost at `WarTableView.tsx:1283-1285`. | At Hegemon, Control 100 is a Tyranny+Opposition pump and Control 0 is a free Tyranny eraser (−1 per click, unlimited). The two alignments are supposed to be the price of the meter, and the clamp currently decouples price from movement. | After computing `stateControl`, `if (stateControl === current) return campaign;` before any alignment or briefing write; add tests: Tighten ×8 at 100 leaves Tyranny/Opposition untouched, Relax ×8 at 0 leaves both untouched, movement from 96→100 still applies one +2/+2 step and movement from 4→0 applies one −1/−1 step. |
| Z-98-03 | P2 | `src/game/propagandaEngine.ts:411-412` binary drop (15 only for `character_assassination`, else 9); `:419` summary; probe `RIVAL TECH EQUIV` 55 DA and 70 DA both → 69. | Ten techniques are cosmetic on the one target kind that advances Operations; two `simple_sabotage` (90 DA) dominate `character_assassination` (90 DA, −15) with −18. The technique table promises distinct doctrine but the rival payoff has two values. | Replace the binary with a per-technique rival effect (for example a table keyed by cost tier, plus distinct secondary effects such as Shadow/record/disenfranchise thresholds) so every price buys something; or, if two tiers are intended, say so in `docs/zersetzung-and-propaganda.md:44-56` and remove the dominated options from the rival picker. |
| Z-98-04 | P2 | `src/App.tsx:3446-3456` toasts failures only; `PolityView.tsx:3204-3221` agent buttons show only `title={tech.description}`; heir/slave cost only in `title`; `zersetzungRecords` has no reader under `src/components`. | The player pays DA and Shadow and sees no persistent confirmation on the Polity surface; the agent picker does not show the DA price before the click. Wave-91 Z-05 unchanged. | On `res.ok`, toast or render an inline row with technique, target, influence before→after, DA spent, Shadow +3; render the latest `zersetzungRecords` (cycle, summary) near the Zersetzung block; show `({tech.costDinarii} DA)` in the agent button label, not only its hover title. |
| Z-98-05 | P3 | `src/game/propagandaEngine.ts:383-392` has no stage check; `operativeEngine.ts:244-253` assumes the office and calls it; probe shows `hegemonGate:false` but a spawn + strike succeed on a fresh campaign. UI callers gate today (`PolityView.tsx:914-915`, `CouncilView.tsx:1072-1078`, `worldRites.ts:735-835`). | The documented Hegemon gate lives only in callers. Any future caller, save-repair path or pre-existing operative can invoke the strike outside the stage. The operative test at `operativeEngine.test.ts:208` already exercises a strike from a bare `rich()` state. | Check `canAccessStageFeature(campaign,'zersetzung')` (or the equivalent stage helper) inside `applyZersetzung` before the office gate, and inside `spawnOperative`/the Zersetzer run; let callers keep their current, earlier refusal copy. |

## Wave-2 task

**W2-ZERSETZUNG-98-01 — One rival strike per cycle: make a Zersetzung cost a cycle, not a click.**

- **Goal.** In `src/game/propagandaEngine.ts:377-539`, refuse a `rival_faction` Zersetzung before any DA, Shadow,
  record, deed or `schemesExecuted` write when the campaign has already landed a rival-faction strike in the current
  cycle. Stamp the campaign with that cycle on the first success. The ceiling must hold across PolityView, CouncilView,
  the world whisper and `stepOperatives`: a Zersetzer whose master already struck this cycle idles without paying its
  65 DA. Use the campaign cycle number, so no reset hook is needed; a legacy save without the field may strike once.
- **Files.** `src/game/propagandaEngine.ts`, `src/game/types.ts` (`CampaignState`, near `rivalSchemesExecuted` at
  `:3421`), `src/game/saveSystem.ts` (normalise the new field to `0` when absent/non-finite, near the stats
  backfill at `:584-599`), `src/game/propagandaEngine.test.ts`, `src/game/operativeEngine.test.ts`,
  `docs/zersetzung-and-propaganda.md` (state the ceiling in the Operations paragraph at `:61-76`).
- **Acceptance.**
  - `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/operativeEngine.test.ts` passes.
  - `npm run lint` passes.
  - A fresh campaign with 460 DA and a 78-influence rival: after 7 × `simple_sabotage` clicks, exactly the first is
    `ok`, the other six return `ok: false` with the same refusal message, `dinarii === 415`, `shadow === 13`,
    `schemesExecuted === 1`, `rivalSchemesExecuted === 1`, one deed, one record, influence 69 and
    `disenfranchised === false`.
  - Advancing `campaign.cycle` by one makes the next rival strike succeed again.
  - A Zersetzer operative stepped after a manual strike in the same cycle leaves state unchanged and reports the idle
    reason; stepped alone, it lands its one strike and a second `stepOperatives` in the same cycle does not.
  - A legacy campaign without the new stamp is accepted by the save normaliser and can strike once.
  - Heir, agent and slave targets are not blocked by the rival ceiling (existing tests stay green).
- **Out of scope.** State Control clamp fixes, technique-tier rebalancing, suspicion changes for Zersetzung, the
  success toast/ledger UI, and any per-cycle cap on non-rival targets.
- **Runner-up.** **W2-ZERSETZUNG-98-02 — State Control charges only for movement.** In
  `adjustStateControl` (`src/game/propagandaEngine.ts:543-585`) return `campaign` unchanged when the clamped
  `stateControl` equals the current value, so Tighten at 100 and Relax at 0 cannot move Tyranny or Opposition; add the
  boundary tests listed under Z-98-02 and run `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts`.

## Confidence

**Verified by reading HEAD and by direct engine probes (no browser):** line-level claims about `applyZersetzung`,
`adjustStateControl`, the cycle tail, suspicion grace, the Operations readers, UI gating and feedback, and every
number quoted from the two probe scripts. The probe states were built with the repo's own `createInitialCampaign`
and `spawnOperative`, not hand-written mocks.

**Unverified:**

- No `npm test`, `npm run lint`, `npm run build`, or E2E/browser run by this seat. The peer-noted 261-test baseline
  was not reproduced; the repo-wide green state is unconfirmed here.
- No live click-through: Hegemon-only reachability of the Tighten/Relax panel and the pre-Hegemon UI hiding are
  inferred from `WarTableView.tsx:283` and `PolityView.tsx:914-915`, not from a rendered session.
- No full turnover cycle with a passive Zersetzer, no save→load round-trip of a post-strike state, and no test of the
  40-record cap's id reuse (`zers_${cycle}_${length}`) was executed; the probes call the functions directly.
- Heir, agent and slave spam was not probed (the fresh campaign has no heirs); those branches were only read. Their
  repeated-strike balance is not part of this verdict.
- Whether a saved campaign can regress below Hegemon with an operative already in `operatives` was not established;
  that would turn Z-98-05 from latent to reachable. The stage-probe only shows the engine permits it on a fresh state.

Only file written is this report. No app/tests/git changes.
