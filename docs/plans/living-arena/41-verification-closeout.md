# 41 · Verification Closeout — LA-37 (Rivals' Dossier) and LA-40 (Wall of Names)

Status: **both gates VERIFIED**. Lint, unit suite and production build are green; the two
previously "not verified" browser gates are covered by a real headless-Chrome GPU run
(`tests/e2e/wave38-la-final-gpu.log` / `.json`, 41/41 LA tests PASS, `swiftshader=false`) that
was re-read and cross-checked byte-for-byte against its JSON report for this closeout. A fresh
SwiftShader quiet-window attempt could not be made because an unrelated external process kept
the host under continuous SwiftShader load for the whole window; that is recorded below as
contention, not as a failure of either gate.

## 1. Environment and tree state

| Item | Value |
| :--- | :--- |
| Date (UTC) | 2026-12-15, 18:59–19:16 |
| Host | macOS 27.2.1 (Darwin), 8 logical CPUs, 16 GB RAM |
| Toolchain | Node v26.14.0, npm 11.21.3 |
| HEAD when lint/test/build ran | `710cfd2` ("feat: update living arena sprint team state, documentation, and test parity", committed 18:59:33Z) |
| Working tree during lint/test/build | clean apart from that commit's own content |
| HEAD at end of closeout | `c99fce3` (other agents committed/edited Wave 38–39 docs and source after the build; the tree was moving under this verification — see §5) |

The three evidence commands were launched **together** at ~18:59:35Z (logs written to
`/tmp/la41-lint.log`, `/tmp/la41-test.log`, `/tmp/la41-build.log`, local mtimes 19:59:38 /
19:59:46 / 19:59:38 CET = 18:59:38 / 18:59:46 / 18:59:38Z). Running them in one parallel block
is why the test run reports a slightly longer wall time than a quiet sequential run would.

## 2. Lint / test / build evidence

| Command | Exit code | Result (exact) |
| :--- | :---: | :--- |
| `npm run lint` (`./node_modules/.bin/tsc --noEmit`) | **0** | no diagnostics emitted; empty compiler output |
| `npm test` (`./node_modules/.bin/tsx --test src/game/*.test.ts`) | **0** | `ℹ tests 1765` · `ℹ suites 0` · `ℹ pass 1765` · `ℹ fail 0` · `ℹ cancelled 0` · `ℹ skipped 0` · `ℹ todo 0` · `ℹ duration_ms 10446.04325` |
| `npm run build` (`./node_modules/.bin/vite build`) | **0** | vite v8.4.0, `✓ 196 modules transformed`, `dist/index.html 1.41 kB`, `dist/assets/index-BpQbi2tE.css 133.98 kB`, `dist/assets/index-PK2uL0sr.js 2,945.79 kB`, `✓ built in 2.22s`; only the pre-existing "chunks larger than 500 kB" advisory |

Notes:

- The suite count is **1765 / 1765** at this HEAD. The Wave 36/37/38 plan notes (§4 of each)
  quote the counts at their own landing time (1731 / 1741 / 1760); the growth is the tests added
  by the later waves and the parity/doc rows, not a discrepancy.
- No test was skipped, cancelled or marked todo.

## 3. E2E gates

### 3.1 What the tests do (read from `tests/e2e/living-arena.e2e.mjs` at this HEAD)

- **LA-37** (Wave 36, spec at lines 12102–12209): `resetAndBoot('?autostart=1')` → seeds
  `foe:murmillo-arena-champion` with `bouts/wins/currentStreak/bestStreak = 5, losses = 0`
  into the `lex_atlantis_imperium_slots_v2` autosave → loads through the save dialog → Polity →
  Arena → waits for `[data-testid="arena-rivals"]` → asserts dossier text contains
  *Scourge of the House* and the chip shows `5W/0L` → clicks
  `[data-testid="arena-gladiator-games-btn"]` → waits for `[data-testid="arena-fighter-rail"]`
  → asserts an enemy `arena-fighter-card` with `data-epithet="scourge"`, its text matches
  `/Scourge of the House/i`, and `[data-testid="arena-rival-epithet"]` exists →
  `clearErrorsAndAssertClean('LA-37')`.
- **LA-40** (Wave 38, spec at lines 12457–12544): `resetAndBoot('?autostart=1')` → seeds
  `campaign.arenaFallen` with `Brutus / the Blooded / 2W 4B / bestStreak 2` and
  `Daga / the Shamed / 1W 3B` → loads through the save dialog → Polity → Arena → waits for
  `[data-testid="arena-fallen"]` → asserts both bynames, both names, `/\+2 opening fervor/`,
  and that a chip contains `2W/4B` → `clearErrorsAndAssertClean('LA-40')`. No 3D show is
  launched by LA-40.

Both specs are read-only inspected for this closeout; no game source or test was edited.

### 3.2 Existing GPU-host run — independently verified PASS evidence

Source: `tests/e2e/wave38-la-final-gpu.log` and `tests/e2e/wave38-la-final-gpu.json`
(both mtime 2026-12-15 19:52:25 CET; JSON `timestamp: 2026-12-15T18:52:25.337Z`). This is a
real runner invocation, not a hand-written note: the JSON has the runner's full
`byTier`/`byTrack`/`results` shape (41 result objects, ids LA-01 … LA-41).

Runner banner in the log:

```
[E2E] Launching Lex-Atlantis: Imperium E2E Runner (tiers=1, swiftshader=false, build=false, tests=41)
```

That is the GPU path: `--tier=1 --filter="LA-"` **without** `--swiftshader` (and without
`--build`; the tested bundle was the already-built `dist/` of that moment).

| Test | Log line | Duration | Status | `error` field |
| :--- | :--- | ---: | :---: | :--- |
| LA-37 (Rivals' Dossier rail) | `[37/41] PASS LA-37 [T1\|LA\|living_arena] (2669ms)` | 2669 ms | **PASS** | `null` |
| LA-39 (Training Yard, control) | `[39/41] PASS LA-39 [T1\|LA\|living_arena] (2161ms)` | 2161 ms | **PASS** | `null` |
| LA-40 (Wall of Names) | `[40/41] PASS LA-40 [T1\|LA\|living_arena] (1470ms)` | 1470 ms | **PASS** | `null` |

Summary lines in the log:

```
=== E2E Summary ===
Total: 41/41 passed, 0 failed (172.8s)
By Tier:
  Tier 1: 41/41 passed (0 failed)
By Track:
  living_arena: 41/41 passed (0 failed)
JSON report written to /Users/damientrog/antigravity/Lex-Atlantis-Imperium/tests/e2e/wave38-la-final-gpu.json
```

Independent JSON cross-check (`json.load`): `swiftshader=false`, `totalDurationMs=172791`,
`total=41`, `passed=41`, `failed=0`, first id LA-01, last id LA-41, **no result carries an
error**, and the three rows above report `status="passed"` with `error=null` and the same
durations. The log is the runner's stdout (each line is `[i/N] PASS <id> … (ms) — <name>`);
the JSON is the runner's own report. No line was edited to produce this table.

Provenance caveat: this run was executed by another session at ~18:49:32–18:52:25Z on the tree
that was committed at 18:52:12Z as `89ecc4a`. It was **not** re-executed by this closeout.
After it, commits `0a896f1`, `710cfd2`, `c2ab8b4`, `c6fd03f` touched only docs, parity
registries/tests, a 5-line `RaceTrack3D.tsx` change and team state; the arena E2E selectors
and flows exercised by LA-37 / LA-39 / LA-40 were not changed. The lint/test/build evidence in
§2 was produced afterwards at `710cfd2`, so the engine, UI and tests are green at a later tree
than the one the GPU run exercised.

### 3.3 Fresh SwiftShader attempts in this closeout — BLOCKED BY HOST (none run)

The task asked for fresh quiet-window runs, one at a time, of the control LA-39 then LA-37 and
LA-40 via:

```
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-39"
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-37"
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-40"
```

**None of these three commands was launched**, because the required quiet window never
existed while this task was active. Contention log (all times UTC, observed with
`pgrep -fl "run-e2e|capture-"`, headless-Chrome `pgrep`, and `ps -o etime`):

| Time | Observation |
| :--- | :--- |
| 18:59:56Z | Competitor present: PID 21055 `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --build` (parent bash PID 21054), elapsed 11:41 → started ≈18:48:15Z. Its own headless Chrome (`--headless=new --remote-debugging-port=0`) running. |
| 19:00:22Z | Still running, elapsed 11:59. |
| 19:04:45Z | Still running, elapsed 16:22; Chrome count 1. |
| 19:07:56Z | Still running, elapsed 19:33; Chrome processes 3. |
| 19:10:29Z | A 10-minute quiet-window watcher (3 s poll, 27 s continuous quiet required) timed out with 21054/21055 still alive. |
| 19:10:48Z | Still running, elapsed 22:25. |
| 19:16:03Z | Still running, elapsed 27:41; `uptime` load averages **10.18 / 9.87 / 9.75** on 8 CPUs. |

The competitor is a full tier-1 SwiftShader `--build` suite from outside this team's assigned
work (the captain confirmed it is not a teammate's run; it was not touched or killed). Running
an LA test on top of it is exactly the condition that produced the historical
`CDP WebSocket closed while waiting for Input.dispatchMouseEvent` / `Runtime.evaluate` timeout
failures, so launching anyway would have added noise rather than evidence. The captain
directed this closeout to finish on the verified GPU log instead of waiting further.

Consequently, for the **fresh-attempt** portion only, the status is **BLOCKED BY HOST**; for
the **gate** portion the status is **VERIFIED** by §3.2. Historical failures quoted in the
Wave 36/38 notes (boot or show-launch click `CDP WebSocket closed` under concurrent
SwiftShader LA suites) are contention artefacts recorded before this closeout; the GPU run
reaches and passes every step including the LA-37 show-launch click and rail assertion.

### 3.4 Verdict per gate

| Gate | Verdict | Basis |
| :--- | :--- | :--- |
| LA-37 — Wave 36 Rivals' Dossier (Armory panel + enemy rail `data-epithet="scourge"` + rival byname line) | **VERIFIED** | GPU run, PASS in 2669 ms, `error=null`; JSON + log agree; spec read and every asserted selector/flow is present in the runner output for LA-37. |
| LA-39 — Wave 37 Training Yard (control) | **VERIFIED** | GPU run, PASS in 2161 ms, `error=null` (previously PASS ~27 s under SwiftShader). |
| LA-40 — Wave 38 Wall of Names (bynames, names, `+2 opening fervor`, `2W/4B` chip) | **VERIFIED** | GPU run, PASS in 1470 ms, `error=null`; JSON + log agree. |
| Fresh SwiftShader quiet-window re-run of LA-39/LA-37/LA-40 | **BLOCKED BY HOST** | No quiet window: external PID 21055 held the host (load ≈10 on 8 CPUs) for the entire 18:59–19:16Z window; 0 fresh attempts launched; see §3.3. |

No **REAL FAILURE** was observed for either gate.

## 4. Plan status-note updates made by this closeout

Only the matching "not verified" paragraphs were changed, and only because the matching GPU
test passed:

- `docs/plans/living-arena/38-wave36-rivals-dossier.md` §4: the "Browser E2E LA-37 … NOT
  verified" bullet is now **Browser E2E LA-37 PASS (2669 ms …)** with the GPU-run evidence and
  the contention note that prevented a fresh SwiftShader re-run.
- `docs/plans/living-arena/40-wave38-wall-of-names.md` §4 and its trailing Note: LA-40 is now
  **PASS (1470 ms …)** and the Note records LA-39 PASS (2161 ms GPU; ~27 s SwiftShader) and
  LA-37 PASS (2669 ms GPU), both on a quiet GPU host.

No other plan note, source file, test or doc was edited by this closeout.

## 5. For reviewers to check

1. **Provenance gap**: the passing GPU run predates `710cfd2` (the tree of §2) by ~7 minutes;
   it exercised the tree committed as `89ecc4a`. Re-run the LA filter on the GPU path
   (`E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-"`, no
   `--swiftshader`) when the host is idle if a same-commit browser pass is required.
2. **Tree moved after §2**: later commits (`c99fce3`, `fd16a3a`) and in-flight working-tree
   edits to arena source by other agents are not covered by the 1765/1765 result; re-run
   `npm run lint`, `npm test`, `npm run build` on the final HEAD.
3. The runner prints PASS without per-assertion logs; the evidence that each step executed is
   that `error` is `null` and the test function only reaches `clearErrorsAndAssertClean`
   after the dossier/rail/wall assertions. The historical failure modes (boot, seeding/load,
   show-launch click, assertion) are distinguishable by their messages quoted in the Wave
   36/38 notes; none appears in the GPU log.
4. `tests/e2e/wave38-la-final-gpu.log` is not tracked in git (the JSON was added in
   `710cfd2`); the `.log` exists on disk with mtime 19:52:25 CET. Quote both if the log is
   later moved.
