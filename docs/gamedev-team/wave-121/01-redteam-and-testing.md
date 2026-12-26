# Wave 121 — Red-team & testing: the floor holds, the ghost is wired, the browser proof is still Unverified

**Seat 01 · Red-team & testing · independent read-only verifier.** Timeline `tree-1bd51bfbcb118e66`, task `w121-verify`; brief `docs/gamedev-team/wave-121/00-brief.md:38-40`. This report is the only repo file I wrote; the probe lives in `/tmp`.

## Verdict

**CONDITIONAL PASS — F4, F8 and the ghost hand-off are verified by code, independent probe and tests; the browser proof is incomplete because no run has yet read a rendered chip.**

- **F4 is fixed and re-probed.** A striker at darkness 100 gets `darknessDelta` 0 and the gang brother gets `gangDarkness` 0 with his darkness unchanged; 95 → award 5 → share 1; 99 → award 1 → share 0; 90 → 10 → 3; a legacy graduate's 28 still pays 3 and a sealed Elite's 10 still pays 3. The floor is gone at `src/game/zersetzungResolver.ts:515-516` and the new cases pin it at `src/game/jungenZersetzung120.test.ts:426-483`.
- **F8 is ruled intended and documented.** `beliefErosion: 0` on a proof-only named-target rite is the truthful record (no technique ran) and nothing reads it: the ruling is written at `src/game/jungenEngine.ts:292-303` and `:546-551`, and a grep of `src` finds only the type (`src/game/types.ts:560`), the writer (`src/game/jungenEngine.ts:551`) and the save normaliser (`src/game/saveSystem.ts:1612`).
- **The ghost flag is correct at the request level.** A real `time_is_a_circle` strike that leaves psyche 0 and humiliation 100 produces `ghost: true` (`src/game/zersetzungResolver.ts:535`, `:716`); `App.tsx:4020` and `:4032-4041` pass it to the stage, `src/game/worldStageDirector.ts:244-248` keeps it only for a Junge Zersetzung, and my probe got `walking ghost · humiliation 100` from a real outcome.
- **Unverified: the three stage chips in a browser.** seat-10's harness now carries real chip assertions at `tests/e2e/jungen-shadow-proof.mjs:797-884` (computed visibility, exact technique/gang/ghost text, `opacity 0` at `restored`, skip gone) but no run has reached them green. The only `JUNGEN_SHADOW_PROOF_OK` (`/tmp/jungen-shadow-proof-121a.log`, 12:26) predates the chips; `/tmp/jungen-shadow-proof-121b.log:2-6` fails in the new ghost-seed assertion (100 !== 4); `/tmp/jungen-shadow-proof-121c.log:2-9` passes the seed (psyche 4, humiliation 70), lands the ghost strike (`ghost: true`, humiliation 100, psyche 0) and then dies at `stage-open` — CDP WebSocket closed (1006) while clicking `3D Imperium`. `10-harness.md` was still absent at 12:35.

## Evidence inspected

- `npx tsc --noEmit` → exit 0.
- Focused suites: 7 files, 99 named cases, 7/7 pass, exit 0 (`/tmp/wave121-focused.log:1-11`). Counts: `jungenCareer` 10, `jungenEngine` 11, `jungenUi` 13, `jungenZersetzung119` 12, `jungenZersetzung120` 8, `worldStageDirector` 28, `zersetzungResolver` 17.
- `npm test` → exit 0, 294 top-level tests, 294 pass, 0 fail (`/tmp/wave121-fulltest.log`, tail). `node --test tests/e2e/fleet-manifest.test.mjs` → 3/3 pass, exit 0 (`/tmp/wave121-fleet.log`).
- Parity manifest already matches the suites on disk: `scripts/test-parity-manifest.json:3033`, `:3074`, `:5439` record 13, 8 and 28 cases after the lead's refresh.
- Independent probe: `/tmp/wave121-probe.ts` → `/tmp/wave121-probe.log:1-16`. It rebuilds an elite fixture through real enrolment/training (`src/game/jungenEngine.ts:154-260`) with a gang brother and calls `jungeStrike` / `stageRequest` / `stageGhostLine` directly; it shares no helper with the suite.
- Read: `docs/gamedev-team/wave-121/00-brief.md`, `08-programmer.md`, `14-zersetzung-officer.md`; `src/game/zersetzungResolver.ts`, `src/game/jungenEngine.ts`, `src/game/worldStageDirector.ts`, `src/App.tsx:3982-4050`, `src/components/ImperiumWorld3DView.tsx:9855-9948`; tests `jungenZersetzung120.test.ts:225-500`, `jungenZersetzung119.test.ts:403-412`, `worldStageDirector.test.ts:190-300`, `jungenUi.test.ts:460-600`; `tests/e2e/jungen-shadow-proof.mjs:405-475`, `:778-884` (1038 lines at 12:33); logs `/tmp/jungen-shadow-proof-121a.log`, `/tmp/jungen-shadow-proof-121b.log:1-9`, `/tmp/jungen-shadow-proof-121c.log:1-12`; `scripts/test-parity-manifest.json` entries.

## Findings

### F1 — F4: the phantom share is gone; the numbers hold at and near the cap (verified)

My probe (`/tmp/wave121-probe.log:1-8`) at `simple_sabotage` with gang brother `heir_g`:

| Striker before | `darknessDelta` | `gangDarkness` | striker after | brother after |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 10 | 3 | 10 | 3 |
| 90 | 10 | 3 | 100 | 3 |
| 95 | 5 | 1 | 100 | 1 |
| 99 | 1 | 0 | 100 | 0 |
| 100 | 0 | 0 | 100 | 0 |

The share is now `Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE)` (`src/game/zersetzungResolver.ts:516`), read after `addJungenDarkness` (`:506`) and before the auto-seal (`:522-527`); `heirJungenDarkness` clamps at 0–100 (`src/game/jungenEngine.ts:108-109`), so `beforeDark` cannot exceed the cap. The legacy graduate probe pays 28 → 3 and the sealed Elite 10 → 3 (`/tmp/wave121-probe.log:7-8`), matching the tests at `src/game/jungenZersetzung120.test.ts:297-325` and `:326-360`. The suite's re-derived expectation replaces the old floor reading at `:316-318`. All three arrows of the contract are covered: cap `:426-447`, near-cap `:448-465`, full reward `:467-483`.

### F2 — F8: `beliefErosion: 0` is now a stated ruling, not a silent gap (verified)

`beliefErosion` is documented at `src/game/jungenEngine.ts:292-303` as "intended to be 0 on a proof-only named-target rite": the panel sends only `targetId` + `targetName`, so no technique ran and no city belief moved. The writer at `:551` still stores `Math.max(0, proof.beliefErosion ?? 0)`; the resolver's genuine path (`src/game/zersetzungResolver.ts:517-527`) still passes the technique's erosion. A grep of `src` shows no reader of `JungenMindRiteRecord.zersetzung.beliefErosion` beyond the type (`src/game/types.ts:560`) and normaliser (`src/game/saveSystem.ts:1612`); the E2E fixture still asserts 0 (`tests/e2e/jungen-shadow-proof.mjs:559`). I accept the ruling; this is not a defect.

### F3 — The ghost flows from a real outcome to `StageRequest` on the Zersetzung path only (verified at the pure level)

My probe seeded a citizen at psyche 30 with three prior humiliation records and landed `time_is_a_circle` (`/tmp/wave121-probe.log:9`): `ghost: true`, `humiliationAfter: 100`, `psycheAfter: 0`, `techniqueName: "Time Is a Circle"`, `removed: false`. Fed into `stageRequest` exactly as `App.tsx:4032-4041` does, it yields `ghost: true`, `humiliationAfter: 100`, `siteId: jungen_umbra`, line `walking ghost · humiliation 100` (`/tmp/wave121-probe.log:10`). Torture and Mädchen requests drop the flag (`:11-12`), a non-finite number degrades to the bare `walking ghost` (`:14`), `ghost: false` renders nothing (`:15`), and a second strike on the ghost is refused (`:16`). In code, `ghost` starts false at `src/game/zersetzungResolver.ts:498` and is only set inside `if (success)` (`:533-535`); `stageRequest` requires `school === 'jungen' && method === 'zersetzung'` (`src/game/worldStageDirector.ts:244`) and strips `humiliationAfter` when absent/non-finite (`:245-248`); `stageGhostLine` is defined at `:282-289`. The banner reads it at `src/components/ImperiumWorld3DView.tsx:9932-9940`.

### F4 — Blocking gap in the wave's browser claim: the chip assertions exist but no run has reached them (Unverified)

At 12:32 the harness had zero chip selectors and 56857 bytes; by 12:33 seat-10 had written the stage phase — `tests/e2e/jungen-shadow-proof.mjs:797-884`, 1038 lines, 70276 bytes. The assertions are not weakened: computed visibility (`:842-845`), exact `world-stage-technique` and `world-stage-gang` text (`:846-849`), ghost text `walking ghost` + `humiliation 100` (`:850-851`), the QA probe and camera arrays (`:853-856`), and at restored root opacity 0 with the skip gone (`:876-884`). None of that has run green:

- `/tmp/jungen-shadow-proof-121b.log:2-6` → `E2E FAIL [ghost-seed]` 'the seeded ghost victim psyche is 4' (100 !== 4), exit 1. The old seed wrote localStorage then reloaded; the app's `pagehide`/`visibilitychange` flush (`src/App.tsx:899-913`) is the likely clobber. seat-10's next edit removed the reload and clicks `Load Autosave` inside the same evaluate (`tests/e2e/jungen-shadow-proof.mjs:439-462`).
- `/tmp/jungen-shadow-proof-121c.log:2` → ghost seed OK (`agent_gladiator`, psyche 4, humiliation 70); `:7` → strike `psycheAfter: 0, humAfter: 100, ghost: true`; `:9` → `E2E FAIL [stage-open]` LivenessError, `CDP WebSocket closed unexpectedly (code=1006)` on the `3D Imperium` click (`tests/e2e/jungen-shadow-proof.mjs:797-798`). No `stage mid` line exists, so no chip was read.
- `/tmp/jungen-shadow-proof-121a.log` is the only green log (12:26): 5-line Acta whisper + `JUNGEN_SHADOW_PROOF_OK`, but it ran the 860-line harness of 12:20, which had zero chip selectors.
- `docs/gamedev-team/wave-121/10-harness.md` was not on disk at 12:35. The loudest claim in the brief (`docs/gamedev-team/wave-121/00-brief.md:20-21`) — a rendered, visible ghost chip — has no executed evidence.

### F5 — Selector and phase traps for the upcoming browser check (low; testing guidance)

`data-stage-ghost` now matches two nodes: the banner root at `src/components/ImperiumWorld3DView.tsx:9869` and the chip at `:9935`; the same is true of `data-stage-technique` (`:9867` and `:9915`), which the brief already warns about (`docs/gamedev-team/wave-121/00-brief.md:20`). Use `[data-testid="world-stage-ghost"]`. Also, at `restored` the root and its children stay in the DOM with `opacity-0` (`:9873-9875`); only the skip button is removed (`:9941`). A `presence` or `textContent` assertion would pass at `restored`; the check must be a computed-visibility check during `impact`/`hold`. The current unit proof for the chip is source-string reading plus pure helper calls (`src/game/jungenUi.test.ts:506-552`, e.g. `:526`), so it cannot catch either trap; seat-10's new browser assertions do check them (`tests/e2e/jungen-shadow-proof.mjs:842-845`, `:878`), but have not reached the stage (F4).

### F6 — The stale 119 formula still encodes the removed floor (low; drift risk)

`src/game/jungenZersetzung119.test.ts:408` still reads `Math.max(1, Math.round(ZERSETZUNG_DARKNESS_REWARD * ZERSETZUNG_GANG_DARKNESS_SHARE))` and `:409` asserts 3. It passes only because the reward is 10; it would demand a phantom 1 if the reward ever dropped to 0, contradicting `:426-447`. seat-14 deliberately left it untouched. Replace it with the plain rounded-quarter expression. No other `Math.max(1, Math.round(` floor remains in the resolver (`src/game/zersetzungResolver.ts:516`).

### F7 — Polity rite deferral is documented as intended, so no block here (informational)

seat-08's report records the decision to document rather than change the one-shot queue (`docs/gamedev-team/wave-121/08-programmer.md:51-55`, listing `src/App.tsx:4590`, `:4597-4598`, `:2998`, `:4063`). I did not execute that path; it is outside this wave's new engine/stage code and I take no position beyond noting no code changed there. No strike-stage behaviour depends on it (`src/App.tsx:4024-4042`).

## Wave-2 task

### W2-RT-121-01 — Browser-prove the ghost and duel chips in a rendered stage, and drop the last stale floor formula

After seat-10's stage phase lands, run `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs`, keep the log path and require `JUNGEN_SHADOW_PROOF_OK`: during `impact` and `hold` read a visible `[data-testid="world-stage-ghost"]` showing `walking ghost · humiliation 100` from the real `time_is_a_circle` outcome, plus a visible `world-stage-technique` (technique + target) and `world-stage-gang` (brother + `stands with him`) from a landed non-default Zersetzung with a gang brother; assert the ghost chip is absent on torture and Mädchen stages and hidden at `restored` by computed opacity, not DOM presence (`src/components/ImperiumWorld3DView.tsx:9873-9875`); never select by `data-stage-ghost` (two nodes, `:9869` and `:9935`); and rewrite `src/game/jungenZersetzung119.test.ts:408` without `Math.max(1, Math.round(...))` so no test still encodes the removed floor. Keep the 121c seed path (Load Autosave inside the same evaluate, `tests/e2e/jungen-shadow-proof.mjs:439-462`) — a reload after an in-page seed lets the `pagehide` flush (`src/App.tsx:899-913`) write the old campaign back.

## Confidence

- **High** on F1 and F2: read of the exact expression and comments, an independent probe with fresh fixtures, and the new named cases all agree.
- **High** on F3: a real resolver outcome (not a hand-built flag) drove `stageRequest` and `stageGhostLine`; the guard path and the drop cases were probed too.
- **High** on F6 and F5: direct file reads; the duplicate `data-stage-ghost` count and the zero harness hits were greps run at 12:32.
- **Low confidence in any browser claim:** the harness now asserts the chips (`tests/e2e/jungen-shadow-proof.mjs:797-884`) but no run has reached the stage — 121b fails at `ghost-seed`, 121c at `stage-open` with CDP 1006 — and the only green log predates the assertions. The rendered `world-stage-ghost`, `world-stage-technique` and `world-stage-gang` nodes are Unverified in a browser, as is the ghost chip's visibility at `restored`.
- **Not verified by me:** the `stage-open` → `stage-restore` path and `10-harness.md` (absent at 12:35); the Polity deferral path (F7). I did not run the browser harness; the gate ran only as `--implementation --no-unit --no-parity` (the lead owns the full gate).

Only file written is this report. No app/tests/git changes.
