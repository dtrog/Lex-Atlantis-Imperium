# 14 · Wave 3 Verification Report — The Crowd Has Demands

Status: **PASS** (engine, unit, docs and static UI evidence; browser E2E could not start in this
environment — see §6). Verifier: `wave3-verifier`. Repo: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`.
Spec: `docs/plans/living-arena/12-wave3-spec.md`. Integration report:
`docs/plans/living-arena/13-wave3-integration-report.md`. No source, test or doc file was modified
except this report; every probe ran in `/tmp` against the checked-out modules.

---

## 1. Commands

| Command | Exact result |
| :--- | :--- |
| `npm run lint` | exit 0; `tsc --noEmit` printed nothing. |
| `npm test` | `tests 1129`, `pass 1129`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, ~3.66 s, exit 0. |
| `npm run build` | exit 0; `174 modules transformed`; `dist/index.html` 1.41 kB; `dist/assets/index-CcJTze_Q.css` 122.67 kB (gzip 22.64 kB); `dist/assets/index-CkMIzgfk.js` 2,648.00 kB (gzip 745.06 kB); only the pre-existing >500 kB chunk-size advisory. |

Note: the integration report quotes **1127** tests; the suite now reports **1129**. The seven
settlement cases and every Wave 3 test file are present and green, so this is two tests that landed
after that report was written (doc-parity / later additions), not a regression. Both counts are
0-failure runs.

Wave 3 test inventory (direct `test(` counts): `crowdDemand.test.ts` 13, `arenaCareer.test.ts` 5,
`arenaWave3.test.ts` 5, `arenaDemandSettlement.test.ts` 7 — 30 cases.

---

## 2. Scope audit

`git status --porcelain` at verification time: **22 modified files, 13 untracked files** (38 rows).

### 2.1 Wave 3 files — as expected

| Expected | State |
| :--- | :--- |
| `src/game/crowdDemand.ts` + `.test.ts` | new, untracked |
| `src/game/arenaCareer.ts` + `.test.ts` | new, untracked |
| `src/game/combatEngine.ts` | modified (encounter draw + outcome fields only) |
| `src/components/CombatArena3D.tsx` | modified (demand banner, verdict line, career strip; also the Wave 2 wager dock) |
| `src/game/strategyEngine.ts` + `.test.ts` | modified (settlement block; one fixture pinned demandless) |
| `src/game/types.ts` | modified (`CrowdDemand`, `ArenaBoutRecord`, `lastBouts`, outcome fields) |
| `src/game/arenaCircuitEngine.ts` | modified (`normalizeArenaRecord` backfill/sanitize only) |
| `src/game/arenaWave3.test.ts`, `arenaDemandSettlement.test.ts` | new, untracked |
| `src/game/docParityRegistry.ts` + `.test.ts` | modified (Wave 3 tuples + Wave 2 rows) |
| `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md` | modified |
| `docs/plans/living-arena/12-wave3-spec.md`, `13-wave3-integration-report.md` | new, untracked |

### 2.2 `src/App.tsx` — modified, but not by Wave 3

The working tree is cumulative across waves: `src/App.tsx` is modified, contrary to the phrase
"App untouched" in the delegation. The diff is entirely Wave 2 work — `placeArenaWager` /
`settleArenaWager` imports and the `handlePlaceWager`/`handleConcludeCombat` wager seam, plus the
F5 telemetry-reset lines. It imports no `crowdDemand`/`arenaCareer` symbol and contains no demand or
ledger logic. The spec's "no App.tsx changes are expected" holds for Wave 3 itself; no Wave 3
behaviour depends on an App change.

### 2.3 Other modified/untracked files are Wave 2 carryover

`src/components/WorldDispatchInbox.tsx`, `src/game/livingWorld/{characterAgency,model,nationAgency,step}.ts`,
`livingWorldCharacters.test.ts`, `livingWorldNations.test.ts`, `livingWorldWave2.test.ts`,
`arenaWager.ts`/`arenaWager.test.ts`, `docs/living-world-dispatches.md`,
`docs/family-relationships.md`, and `docs/plans/living-arena/08–11` all belong to Wave 2. They are
present in the same uncommitted tree and were not touched by this verification beyond reading.

### 2.4 Forbidden files — clean

`package.json`, `server.ts`, `src/game/demoWalkthrough.ts` are **not** in `git status`. `dist/` is
`.gitignore`d (`git check-ignore` confirms); `npm run build` regenerated the same hashed artifacts
the integration report quotes, and no tracked `dist` file changed. No dependency or server change.

### 2.5 No suspicious edits inside expected files

`combatEngine.ts` only adds the draw and the outcome fields. `strategyEngine.ts` only adds imports,
the settlement block, and the `finiteOutcomeNumber` helper; the existing circuit advance, victory
fervor/fame/boredom, fixed purse (+85) and Imperator's-demand blocks are byte-identical. The one
test-file edit is the disclosed `strategyEngine.test.ts` fixture pin (`crowdDemand: undefined`) for
"a cinematic card satisfies a demand whose bracket it actually fields"; its arithmetic invariant is
unchanged and the demand payout has its own file.

---

## 3. Crowd demands (§1)

| Check | Result | Evidence |
| :--- | :--- | :--- |
| Set only for `gladiator_games` (sovereign + spectator) | PASS | `combatEngine.ts` diff: `if (missionType === 'gladiator_games') state.crowdDemand = createCrowdDemand(campaign, state)` after the state is built. Probe: sovereign and spectator cards carry a demand; `siege`, `assassination`, `brawl`, `vetting_duel` all `undefined`. |
| Determinism, no RNG/clock | PASS | `createCrowdDemand` hashes FNV-1a of cycle + arena record + nation + spectator flag + beast presence + category. Probe: two identical calls `deepEqual`; 400-cycle sweep reproducible. Test patches `Math.random`/`Date.now` and asserts zero calls. |
| Five kinds reachable | PASS | Probe sweep over 400 cycles collected `{beast, first_blood, butcher, swift_doom, showman}` — 5/5. |
| Reward ranges 30–80 / 6–12 / 2–4 / 4–8 | PASS | Probe observed exact min/max: dinarii 30/80, fervor 6/12, fame 2/4, boredom 4/8. |
| Evaluation boundaries | PASS | Probe: first_blood `kills 1,turn 3 = met` / `turn 4 = unmet`; butcher 1 = unmet / 2 = met; showman 0 = unmet / 1 = met; swift_doom victory turn 5 = met / turn 6 = unmet, defeat = unmet; beast only `beast_unleashed_*` (pet/soldier = unmet). |
| Met pays once at settlement | PASS for one settlement | Probe: a met `butcher` (45 DA/8/3) adds 360 DA = 230 base purse + 85 house + 0 circuit + 45 demand, exactly one ledger row. `dinariiEarned` stays 230; `crowdDemandBonus` is 45 and never folded in. |
| Failure adds boredom only | PASS | Probe/test: failed demand leaves the purse delta at the legacy 315, fervor at the legacy 24, fame 0, boredom +`failureBoredom`, no coin. |
| Legacy outcome unchanged | PASS | Demandless card: no demand fields on the outcome, purse delta unchanged, one row recorded `crowdDemandMet: false`. |
| Non-arena outcome unchanged | PASS | Probe: `siege` outcome appends no ledger row and moves no arena counters. |

Note: the payout is idempotent only per call, not across a re-run of the same outcome — see §7.2.

---

## 4. Ledger and career (§2)

| Check | Result | Evidence |
| :--- | :--- | :--- |
| `normalizeArenaRecord` backfills `lastBouts: []` | PASS | Legacy record probe returns every old counter plus `lastBouts: []`; `saveSystem.ts:1007` routes loaded `arenaRecord` through it, so old saves load. |
| Sanitizes corrupt rows and caps at 6 | PASS | Rows with wrong types, non-finite/negative cycle or purse, invalid grade, bad `crowdDemandMet` are dropped; spectacle clamps 0–100; order preserved; 9 rows → 6. `arenaWave3.test.ts` covers 25 corrupt shapes and JSON round-trip/idempotence. |
| One row on victory **and** defeat, documented fields | PASS | Probe victory row `{cycle:1,label:'gladiator_games',victory:true,spectacle:30,grade:null,purse:230,crowdDemandMet:true}`; defeat row `{...victory:false,spectacle:30,grade:null,purse:0,crowdDemandMet:false}`. Seven settlements keep 6 rows, newest first. |
| `purse` is base-only | PASS with semantic caveat | Row stores `outcome.dinariiEarned`; graded bonus, circuit % and demand bonus are excluded (test §5.3). A sovereign win credits 230 + 85 house = 315 before bonuses while the row says 230 — disclosed by the integrator, see §7.3. |
| Title ladder boundaries | PASS | Probe: 0/0 → Sand-Rookie; 19 fame/2 wins/2 streak → Sand-Rookie; 20 fame or 3 wins → Crowd's Darling; 40 fame or streak 3 → Champion; 64 → Champion, 65 → Pride; 85 fame + 10 wins → Legend, 85 + 9 wins (+ any streak) → Pride. Highest rung wins; ladder is a pure read. |
| No NaN reaches counters/ledger | PASS | Test injects NaN arena counters, NaN combos/spectacle and NaN cycle: every stored counter and row field is finite, spectacle falls back to 30, cycle to 1. Probe of corrupt row handling confirmed. |
| Legacy record safe in title/career reads | PASS | `arenaTitle(null|undefined|{})` = Sand-Rookie; `recentBouts(null)` = []; no throws. |

---

## 5. HUD inspection (`src/components/CombatArena3D.tsx`)

All eight required test ids exist exactly once:

- `crowd-demand` (:2786), `crowd-demand-label` (:2797), `crowd-demand-progress` (:2813),
  `crowd-demand-result` (:2430);
- `arena-career` (:2827), `arena-career-title` (:2839), `arena-career-bouts` (:2851).

Safety/consistency:

- The banner renders only when `combat.crowdDemand` exists; the verdict line only in a terminal
  phase; both read `evaluateCrowdDemand` against the same state `buildCombatOutcome` will judge, so
  the card and the settlement cannot disagree on met/failed.
- The career strip is gated by `isArenaBout`, then reads `normalizeArenaRecord(campaign.arenaRecord)`
  and `arenaTitle`/`recentBouts`; a legacy record renders Sand-Rookie / fame 0 / streak 0 / "No
  bouts settled yet" without throwing. `label` falls back through `BOUT_TITLES` (which has no
  `gladiator_games` key) to "Gladiator Games".
- `data-met`, `data-kind`, `data-bonus`, `data-title`, `data-fame`, `data-streak`, `data-label`,
  `data-victory`, `data-grade` attributes are present for E2E/DOM assertions.

---

## 6. E2E attempt

Command:

```
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="Gladiator Games renders|Hotkeys 1-4"
```

Exact failure (exit 1), after the runner announced `tiers=1, swiftshader=true, build=false, tests=2`:

```
[E2E] Fatal runner error: Error: CDP call timed out after 15000ms: Runtime.enable
    at Timeout._onTimeout (file:///.../tests/e2e/cdp-client.mjs:294:16)
    at listOnTimeout (node:internal/timers:685:17)
    at process.processTimers (node:internal/timers:618:11)
```

This is the expected environment block (headless Chromium/CDP never reached `Runtime.enable`), not a
test assertion failure: no app code executed and no test reported pass/fail.

Fallback, as instructed:

1. `PORT=3199 npm run dev` → ready in ~1 s.
2. `curl http://127.0.0.1:3199/` → **HTTP 200** with the Vite dev HTML; `curl /src/main.tsx` → **HTTP 200**.
3. Server stopped. Verification now shows **no listeners on 3199, 64141 or 3000** and no
   `tsx server.ts` process. (A leftover dev-server tree, including the listener on 3000 and the
   orphaned Vite HMR socket on 64141, was stopped during cleanup; port 3000 is free if you need to
   restart it.)

---

## 7. Residual risks

### 7.1 Browser E2E was not exercised (biggest gap)

The HUD evidence is static inspection plus engine/unit tests; no browser run confirmed the banner,
verdict line or career strip actually paint. The blocked CDP startup is environmental, but a future
verifier on a working Chromium should re-run the filter above (and a second bout to see the career
strip move). This is the one acceptance layer not independently demonstrated.

### 7.2 "Never double-pays across a re-run" is caller-owned, not engine-enforced

`applyCombatOutcome` is pure; a literal second call with the same outcome re-pays the base purse and
the demand and appends a second row. Probe: settling the same met `butcher` outcome twice added
360 DA twice and produced 2 ledger rows. The App nulls `combat` after settlement and the wager
engine guards `arenaWager.settled`, so the shipped UI cannot fire twice, but the spec acceptance
sentence is only structurally true. The integrator discloses this (13 §5.2); the alternative
(dedup by inspecting `lastBouts[0]`) would silently drop two legitimate identical bouts. Accepted
risk, documented — not a shipping bug, but the engine has no idempotence guard.

### 7.3 Ledger `purse` understates the sovereign credit

The row stores `dinariiEarned` (230) while settlement also credits the Amphitheatrum's +85 house
purse and the circuit percentage (315 before demand). This matches the delegated field shape and the
spec comment "paid base purse (before circuit/demand bonuses)", but the guide's "the purse paid
before circuit/demand bonuses" is loose, because the house purse is also excluded. Cosmetic/ledger
semantics only; no payout is wrong.

### 7.4 Duplicated ledger-cap constant

`ARENA_BOUT_LEDGER_CAP = 6` lives in `arenaCareer.ts` (used by settlement and `recentBouts`) while
`arenaCircuitEngine.ts` keeps its own private `ARENA_BOUT_LEDGER_CAP = 6` for the normalizer. Both
are 6 today; a future change to one would silently desynchronise sanitising from writing. Low risk,
no current behavioural difference.

### 7.5 Strict row sanitizer drops partially-shaped rows

`normalizeBoutRecord` returns `null` for any row missing/invalid any field (including
`grade: undefined`, where `null` would be the natural repair). That is correct for saves written by
this engine (which always writes all seven fields) but a future partial row would vanish rather
than be repaired. Low risk, deliberate fail-closed design.

---

## 8. Verdict

**PASS** on every engine/schema/docs acceptance item that can be exercised without a browser:

- demands are drawn only for `gladiator_games`, deterministic, five kinds, exact reward bands,
  boundary-correct evaluation, paid once per settlement, boredom-only on failure, legacy/non-arena
  unchanged;
- `normalizeArenaRecord` backfills and sanitizes the ledger, old saves load, one row is appended per
  arena outcome (win or loss) with the documented fields, newest-first cap 6, no NaN;
- the title ladder boundaries match the spec, the HUD ids are present and legacy-safe, docs and
  parity rows are updated;
- `npm run lint`, `npm test` (1129/1129) and `npm run build` are green with the previously reported
  artifact hashes.

The only unverified layer is the browser E2E, blocked by the Chromium/CDP environment. Treat the
wave as **PASS (engine + unit + static UI)** with that integration caveat and the four accepted
residual risks above.
