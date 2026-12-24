# Wave 92 — verb-smoke: W2-VERB-SMOKE-01 (critical-verb smoke)

**Implementer:** `verb-smoke` (`task-25`) · Wave 92 · HEAD `3817920` + uncommitted working-tree changes · no commit made.
**Scope touched:** `scripts/verb-smoke.mjs` (new, 643 lines), `tests/e2e/verb-smoke-manifest.mjs` (new, 727 lines), `package.json` (`"smoke:verbs": "node scripts/verb-smoke.mjs"` at line 14), `.agents/skills/lex-gamedev-team/SKILL.md` (lifecycle step 5 + the verification-gate bullet), `docs/gamedev-team/README.md` (after-the-wave checklist item 4), this report. Peer changes in the working tree were left alone.

## Verdict

**PASS — W2-VERB-SMOKE-01 is implemented and measured under the 120 s budget on the default hardware-GPU path.**
`E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --json --out <file>` exited **0** at 01:34:25 local (24 Dec 2026) with
`verbs: 7 · passed: 6 · failed: 0 · expectedDisabled: 1 · jobs: 1 · distStale: false · durationMs: 104664` (104.7 s wall, load average 15.4 → 12.4).
Each verb gets its own fresh headless Chrome + real server through `tests/e2e/app-driver.mjs`, one `?autostart=1` boot, a seed loaded through the visible
Save → "Load Autosave" dialog, a real pointer click on the primary CTA, and a next-state marker read back from the DOM or the autosave.
The seven manifest verbs cover the six named wave-91 critical verbs plus one deliberately ineligible Mädchen seed that is reported `expected-disabled`
(found, disabled, refusal text shown, never clicked, not counted as a pass). `--only madchen-op-first --json` exited 0 in 10.8 s.
Guard proof is honest-by-fixture: the pre-fix tree is gone, so `--guard-fixture` feeds 11 synthetic observations through the same exported classifier and
exits **1** by design (1 passed, 9 failed, 1 expected-disabled → simulated `exitCode: 1`). `npm run lint` exited 0.

### Deliverables

| File | What it is |
| :--- | :--- |
| `scripts/verb-smoke.mjs` | Runner: `--json`, `--out <file>`, `--only <id>[,<id>]`, `--list`, `--shots <dir>`, `--jobs <n>` (default **1**), `--build`, `--swiftshader`, `--guard-fixture`, `--help`. |
| `tests/e2e/verb-smoke-manifest.mjs` | The manifest (`VERBS` at line 151), page-side seeder (`seedCampaignInPage` line 507), pure verdict (`classifyOutcome` line 616), `exitCodeFor` line 643, `guardFixtureCases` line 653. |
| `package.json:14` | `"smoke:verbs": "node scripts/verb-smoke.mjs"`. |
| `.agents/skills/lex-gamedev-team/SKILL.md` | Lifecycle step 5 (run the smoke both ways when a primary verb changed or was fixed) + verification-gate bullet with the exact flags, failure classes and caveats. |
| `docs/gamedev-team/README.md:72` | After-the-wave checklist item 4 names `smoke:verbs -- --json`, `--only`, `--guard-fixture`, the manifest and this report. |
| `docs/gamedev-team/wave-92/06-verb-smoke.md` | This report. |

### Manifest entries (all seven)

Every `VERBS` entry carries `id`, `goal`, `seed` (human text), `seedSpec` (plain JSON for `seedCampaignInPage`), optional `verifySeed`, `selector`,
`enabledBeforeClick`, `marker`, `expect` (`expected-disabled` on one), and `prepare` / `run` functions. `run` only executes after the runner has probed the
CTA as found, visible, not disabled, and performs `driver.clickSelector` (real CDP pointer events) before waiting for the marker.

| # | id | selector | expect | marker read after the click |
| ---: | :--- | :--- | :--- | :--- |
| 1 | `madchen-first-blood-domus` | `[data-testid="madchen-blood-rite-enter-heir_e2e_lyra"]` | enabled | Domus → the blood-rite CTA opens the real-time first-blood show: combat arena `data-arena-theatre="true"`, stage bill names the Mädchen, `data-arena-elapsed > 500`, phase not post-fight |
| 2 | `madchen-first-blood-arena` | `[data-testid="arena-bout-unterkind"]` | enabled | same first-blood marker reached from the Arena card |
| 3 | `madchen-op-first` | `[data-testid="madchen-op-sabotage-heir_e2e_lyra"]` | enabled | the sabotage operation is billed: `opsBefore 0 → opsAfter 1`, `dinariiDelta -45`, bloodlust charged, operation notice rendered |
| 4 | `madchen-op-first-ineligible` | `[data-testid="madchen-op-sabotage-heir_e2e_lyra"]` | **expected-disabled** | none (never clicked) — CTA found + disabled + refusal text matching the designed gate ("She must ascend to Mädchen · Elite …") |
| 5 | `arena-fatality-show` | `[data-testid="world3d-launch-ap-combat"]` | enabled | World → Travel → "Gladiator Arena Fight" → "Enter the Real-Time Show": victory verdict sheet → `spectacle-verdict-slay` thumb → `combat-arena-3d[data-arena-fatality="wind-up"]`, `data-combat-phase="victory"`, `data-arena-fatality-style="imperial"` |
| 6 | `advance-cycle` | `[data-testid="hud-advance-cycle-btn"]` | enabled | autosaved `campaign.cycle` increments exactly once (`cycleBefore 1 → cycleAfter 2`) |
| 7 | `enter-civic-quarter` | `[data-testid="world3d-landmark-forum"]` | enabled | World Travel → "Civic Quarter & Forum": `[data-world-canvas][data-world-active-landmark="forum"]` (was `vetting`/`palace`), `civicRolePanel` present |

### Measured — full manifest, final script (hardware GPU, sequential)

Command (01:32:40 → 01:34:25 local): `E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --json --out /tmp/verb-smoke-evidence/verb-smoke-lightboot-full.json > …stdout.json 2> …stderr.log`
Result: **exit 0** · `durationMs 104664` · 7 verbs · 6 passed · 0 failed · 1 expected-disabled · `jobs 1` · `distStale false` · no `bootNoise` on any verb.

| id | status | wall ms | driver/boot/prepare/probe/action ms | CTA text as probed | observed marker |
| :--- | :--- | ---: | :--- | :--- | :--- |
| `madchen-first-blood-domus` | passed | 12,829 | 2943 / 6903 / 679 / 1 / 2296 | "To the sand · win First Blood" | bill "Ludi Unterkind — the Mädchen's First Blood · Lyra Corvus vs Corrupted Brother…", elapsed 574, phase `player` |
| `madchen-first-blood-arena` | passed | 11,934 | 1926 / 6847 / 810 / 8 / 2330 | "Ludi Unterkind — the Mädchen's First Blood…" | same bill, elapsed 526, phase `player` |
| `madchen-op-first` | passed | 10,666 | 2060 / 7079 / 670 / 7 / 835 | "Sabotage · 45 DA · 15 bloodlust" | notice "Lyra Corvus sabotages Europan Regulatory Directorate: grain roads and payrolls severed. −10 stability, +5 infiltration. Heat 4."; ops 0→1; dinariiΔ −45; bloodlustAfter 15 |
| `madchen-op-first-ineligible` | expected-disabled | 9,409 | 1794 / 6948 / 664 / 1 / 0 | "Sabotage · 45 DA · 15 bloodlust" (disabled) | reason "She must ascend to Mädchen · Elite — four drills and all four bloods — before she works in the dark." |
| `arena-fatality-show` | passed | 28,619 | 2617 / 9716 / 2457 / 72 / 13556 | "Enter the Real-Time Show" | verdict "MEDIOCRIS · Mediocre…", phase `victory`, fatality `wind-up`, style `imperial` |
| `advance-cycle` | passed | 19,931 | 6018 / 11237 / 100 / 64 / 2241 | "Advance Cycle →" | cycleBefore 1 → cycleAfter 2 |
| `enter-civic-quarter` | passed | 9,447 | 1880 / 6235 / 561 / 53 / 522 | "Civic Quarter & Forum" | landmarkBefore `vetting` → landmarkAfter `forum`, civicRolePanel true |

`--only` run (final script): `E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --only madchen-op-first --json --out …/verb-smoke-lightboot-only.json` → **exit 0**,
`verbs 1 · passed 1 · failed 0 · expectedDisabled 0 · durationMs 10834 · jobs 1`; marker `{"notice":"Lyra Corvus's sabotage in Europan Regulatory Directorate fails. The coin is gone; heat rises to 14.","opsBefore":0,"opsAfter":1,"dinariiDelta":-45,"bloodlustAfter":20}`; CTA enabled true.

### Measured — guard proof (no browser; honest fixture mode)

The pre-fix tree no longer exists in this working copy (the wave-91 verbs were fixed before this task started, and peer work is uncommitted so no stash /
checkout was possible or authorised). Guard proof is therefore unit/fixture mode on the *same* classifier the real run uses:

`node scripts/verb-smoke.mjs --guard-fixture --json --out /tmp/verb-smoke-evidence/verb-smoke-guard.json` → **exit 1** (by design), `allChecksPassed: true`,
`simulated: { verbs 11, passed 1, failed 9, expectedDisabled 1, exitCode 1 }`; without `--json` it prints
`[guard-fixture] 11 classifier cases, 11 as expected. Simulated run: 11 cases → passed 1, failed 9, expected-disabled 1 → exit code 1`.

| synthetic observation | classified | error text (excerpt) |
| :--- | :--- | :--- |
| browser exception during eligible verb | failed | `browser exception: TypeError: Cannot read properties of undefined (reading 'id')` |
| eligible CTA disabled | failed | `CTA disabled for an eligible seed: [data-testid="madchen-op-sabotage-heir_e2e_lyra"] — She must ascend to Mädchen · Elite…` |
| missing CTA for eligible seed | failed | `missing CTA: no element matches [data-testid="madchen-op-sabotage-heir_e2e_lyra"]` |
| post-click `console.error` | failed | `console.error: GL ERROR :GL_INVALID_OPERATION` |
| WebGL context error | failed | `webgl: canvas[0]: WebGL context lost` |
| click did not advance the marker | failed | `no operation notice appeared after the Sabotage click` |
| healthy eligible verb | passed | — |
| gated ineligible seed with refusal text | expected-disabled | — |
| ineligible seed whose CTA is enabled (gate leak) | failed | `ineligible seed did not gate the CTA: … is enabled` |
| ineligible seed whose CTA is hidden | failed | `missing CTA for the deliberately ineligible seed: …` |
| ineligible seed disabled with no refusal text | failed | `disabled CTA shows no refusal reason: …` |

## Evidence inspected

- `scripts/verb-smoke.mjs` — full new runner: `bootAndSeed` (line 274), `probeCTA` (247), `runtimeErrorText` (229), `runVerb` (369), `main` (489), `runGuardFixture` (183), `distIsStale` (165).
- `tests/e2e/verb-smoke-manifest.mjs` — full new manifest: `VERBS` (151), `seedCampaignInPage` (507), `classifyOutcome` (616), `exitCodeFor` (643), `guardFixtureCases` (653); seed constants `FIRST_BLOOD_SEED`, `OPERATIONS_READY_SEED`, `OPERATIONS_INELIGIBLE_SEED`, `ADVANCE_CYCLE_SEED`, `HEGEMON_FRESH_SEED` (all carry `hegemon: true`).
- `tests/e2e/app-driver.mjs` — `resetAndBoot` (183), `dismissStartupModalsAndUnlockTheaters` (≈285): the hegemon promotion fields replicated by `seedCampaignInPage`; `clickSelector` / `clickNavTab` / `waitFor` / `checkWebGlErrors` / `hasButton` / `clickButton` / `activateButtonByText`.
- `src/App.tsx:499-589` — only `?autostart=1` exists (no stage/unlock URL parameter), so the seed itself promotes the autostart campaign to hegemon through the Save/Load dialog.
- `package.json:14`, `.agents/skills/lex-gamedev-team/SKILL.md` (lifecycle step 5, "Verification gates" critical-verb bullet), `docs/gamedev-team/README.md` (After-the-wave item 4), the wave-92 task list (`task-25`) and a peer report (`05-docparity-split.md`) for the report shape.
- Raw evidence files in `/tmp/verb-smoke-evidence/`: `verb-smoke-lightboot-full.json` + `.stdout.json` + `.stderr.log` (104.7 s pass), `verb-smoke-lightboot-only.json` + logs (10.8 s pass), `verb-smoke-guard.json` (exit 1 fixture), `lint.log` (`LINT_EXIT=0`), `verb-smoke-jobs2.json` (2-lane crash), `verb-smoke-final.*` (pre-lightboot 249 s contention failure), `verb-smoke.json` (first 144.5 s pass), `npm-test.log`, plus `.before-jobs` / `.before-lightboot` copies of the runner and manifest.
- `uptime` readings: 01:30 34.5; 01:31 25.9; 01:32 19.0 → 15.4; 01:34 12.4 on an 8-core / 16 GB host with peer agents building and running E2E concurrently.

### Other commands actually run

| Command | Result |
| :--- | :--- |
| `node --check scripts/verb-smoke.mjs` and `node --check tests/e2e/verb-smoke-manifest.mjs` | both exit 0 |
| `E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --json --out …` | **exit 0**, 104,664 ms — 7 verbs, 6 passed, 0 failed, 1 expected-disabled (details above) |
| `E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --only madchen-op-first --json --out …` | **exit 0**, 10,834 ms — 1 passed |
| `node scripts/verb-smoke.mjs --guard-fixture --json --out …` | **exit 1 by design** — 11/11 checks as expected; simulated exitCode 1 |
| `node scripts/verb-smoke.mjs --guard-fixture` (human output) | exit 1; final line `[guard-fixture] exit code 1 is the proof: …` |
| `node scripts/verb-smoke.mjs --list` | lists the 7 verbs with selector/seed |
| `npm run lint` (`tsc --noEmit`) | **exit 0** |
| `npm test` (full suite, concurrent working tree) | **exit 0** — tests 2568, pass 2568, fail 0, cancelled 0, skipped 0, duration_ms 85518.299958 (concurrent working tree) |

### Honest history of the timing work (all measured this session, same host)

1. **First full run** (before `--out` and before light boot, two lanes by default): exit 0, **144,477 ms** — over the 120 s budget. Verbatim JSON on stdout breaks under `npm run` because npm prints a two-line banner; `npm run --silent …` or `--out <file>` gives a pure document.
2. **Second full run** (same script, sequential flag): **exit 1, 249,216 ms** — `arena-fatality-show` failed with `the gladiator show never produced a verdict (after 75000ms)` after a `CDP call timed out after 15000ms: Runtime.evaluate`; host load average was **34.5**. Re-running just that verb passed in 25.9 s. The failure is the honest classification (no softening, no retry): the arena verb's 13.6–23 s 3D show times out when the host is starved.
3. **Two lanes** (`--jobs 2`): exit 1 in 121.6 s, 4 verbs failed with `CDP WebSocket closed while waiting for Runtime.evaluate` / `Input.dispatchMouseEvent` (domus, arena, arena-fatality, advance-cycle) — both Chromes' GPU channels died together under load. **Default is now `jobs: 1`**; `--jobs >1` stays as an experimental escape hatch, not the contract.
4. **Light boot**: replaced the `resetAndBoot` stage-unlock round trip (Save Here → edit slot_1 → Load → remove → pagehide flush; boot 6.1–10.5 s per verb) with one `?autostart=1` navigation and a seed that carries `hegemon: true`; the seed is loaded through the app's own Save dialog. Boot dropped to 6.2–11.2 s per verb and the full run landed at **104.7 s**.
5. A timing probe (`/tmp/verb-smoke-evidence/probe-timing.mjs`, single `madchen-op-first` through the old resetAndBoot flow) measured driver 2,542 ms · resetAndBoot 6,078 ms · seeding via Save→Load dialog ~1.45 s · prepare 491 ms · run 841 ms.

## Findings

| ID | Severity | Finding | Evidence | Impact / repro | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| V-01 | — (done) | The seven manifest entries each run in a fresh Chrome + server against the current `dist`; six eligible verbs click the real CTA and reach their next-state marker; the ineligible twin stays gated by design and is never clicked. | full run JSON above; `scripts/verb-smoke.mjs:369` (`runVerb`), manifest `VERBS` line 151 | `E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --json` → exit 0 in 104,664 ms | keep as the wave gate; rerun when any primary verb changes |
| V-02 | P1 (residual) | On a heavily contended host a 3D verb can time out honestly and fail the run (no retry/softening by design). | pre-lightboot run: exit 1, 249,216 ms, arena-fatality-show 128.9 s with `CDP call timed out after 15000ms: Runtime.evaluate \| the gladiator show never produced a verdict (after 75000ms)`; alone it passed in 25.9 s; load avg 34.5 at failure vs 15.4 at the pass | one flaky-looking red run under peer load; wall time also grows (144 s earlier) | run the smoke when peers are not building/E2E-ing; treat a red run as a real red, read `entries[].error`, rerun `--only <id>` to separate contention from product; do not add silent retries |
| V-03 | P2 (done) | `npm run smoke:verbs -- --json` is not pure JSON on stdout: npm prints its banner before the document. | run 1 stdout; `package.json:14`; `--out` added in script (`main`) | piping stdout to a JSON parser fails unless `--silent` or `--out <file>` | documented in `--help`, SKILL.md gate bullet and README item; use `npm run --silent smoke:verbs -- --json --out <file>` |
| V-04 | P1 (done) | Parallel lanes are not safe on this host: both WebGL Chromes lost their CDP sockets at once. | `verb-smoke-jobs2.json`: 4 failed with `CDP WebSocket closed…`, exit 1, 121.6 s | `--jobs 2` would make the gate flaky | default 1 lane (`--jobs 1`); `--jobs >1` labelled experimental in `--help`; per-verb fresh Chrome kept |
| V-05 | P1 (done) | The first passing full run was 144.5 s, over the spec's 120 s | run 1 JSON `durationMs 144477` | budget miss | light boot (V-06) → 104.7 s with `jobs:1`, no build step |
| V-06 | P2 (design) | Seeding does not use AppDriver's unlock flow: `seedCampaignInPage` writes the hegemon promotion itself (`vetting.duelWon/completed/passedInquiryIds`, `unlockedOfficeIds`, `currentOfficeId`, `dominance ≥ 52`, `dinarii ≥ 600`, `assignedMission.status`), after an `?autostart=1` boot, then Load Autosave via the visible dialog. It is the same set of fields `dismissStartupModalsAndUnlockTheaters` writes to slot_1. | manifest `seedCampaignInPage` line 507; `app-driver.mjs:330-440`; every run's `bootNoise none` and verified markers | if progression rules change, seeds could stop unlocking theater tabs or arrive at the wrong stage; the runner then reports `setup/prepare failed: …` for that verb | when touching unlock logic, update both `app-driver.mjs` and `seedCampaignInPage`; the expected error is explicit (nav/CTA wait), never a silent pass |
| V-07 | — (strong) | The guard is structural, not narrated: `classifyOutcome` + `exitCodeFor` are exported and reused by `--guard-fixture`; an eligible disabled CTA, missing CTA, browser exception, `console.error`, WebGL error, dead marker, leaked gate, hidden ineligible CTA, or a disabled CTA with no reason all produce `failed` and a non-zero process exit; expected-disabled is neither pass nor failure. | manifest 616–727; guard JSON (exit 1; `simulated.exitCode 1`) | — | keep the fixture in the verification bullet; extend cases when a new failure class appears |
| V-08 | P2 (honesty) | Guard proof is fixture mode, not a pre-fix replay: the broken wave-91 tree is gone | this report's guard section; git working tree has peer changes | cannot show "fix reverted → real smoke exits 1" | if a regression appears, capture its failed entry as a new `guardFixtureCases()` entry; never claim a pre-fix browser run |

## Wave-2 task

**W3-VERB-SMOKE-02 — archive the critical-verb smoke and let the wave gate surface it (owner: `verb-smoke` seat, 1 focused session).**

- **Goal:** make the smoke's result part of the wave record without turning it into a flaky gate: when a primary-verb file changed, `scripts/gamedev-wave.mjs` runs `npm run --silent smoke:verbs -- --json --out docs/gamedev-team/wave-<N>/evidence/06-verb-smoke.json` once, prints the one-line summary, and refuses to mark the wave complete if `failed > 0` or the file is missing. Add `entries[].errorClass` (`browser-exception | console-error | webgl | missing-cta | disabled-elig | marker | timeout`) in `classifyOutcome` so a timeout is visibly "host contention" without hiding it.
- **Files:** `scripts/gamedev-wave.mjs`, `tests/e2e/verb-smoke-manifest.mjs` (`classifyOutcome` 616–641, `guardFixtureCases`), `scripts/verb-smoke.mjs` (entry errorClass plumbing), `docs/gamedev-team/README.md` checklist, `.agents/skills/lex-gamedev-team/SKILL.md` gate bullet. No app code.
- **Acceptance:** (1) `node scripts/verb-smoke.mjs --guard-fixture --json` still exits 1, `allChecksPassed: true`, and every `checks[]` row carries an `errorClass`; (2) a forced gate run with a synthetic failed entry (fixture) exits non-zero and names the verb; (3) a clean run of `npm run --silent smoke:verbs -- --json --out <evidence>` writes the JSON under `wave-<N>/evidence/` and the wave gate accepts it; (4) the default stays `jobs: 1`, no retries, no timeout threshold lowered; (5) docs checklist updated in the same change.
- **Out of scope:** app/gameplay code, arena or Mädchen engines, changing the 120 s budget or the 75 s arena-show wait, commit.
- **Runner-up:** add a `--since <ref>` mode that runs only manifest verbs whose selector's component changed — needs a stable selector→file map, so only worth it once the gate owns the archive.

## Confidence

**High** for the 104.7 s exit-0 full run, the 10.8 s `--only` run, the exit-1 guard fixture and `npm run lint` (all measured on this working tree in this session, raw JSON retained in `/tmp/verb-smoke-evidence/`).
**Medium** for wall-time stability while peers build and run E2E on the same 8-core host: two earlier attempts failed under load average up to 34.5 (one arena-show timeout; four `CDP WebSocket closed` with two lanes), hence default one lane and no silent retries.

**Unverified (did not run):** a real pre-fix browser replay (pre-fix tree gone — guard proof is fixture/unit mode only); SWIFTSHADER=1 mode; screenshots (`--shots`); `--build` path in a clean full run (the first run rebuilt dist once inside AppDriver before the flag existed; peers rebuilt dist afterwards); Wave-92 peers' app changes under a *fresh* full run after my 01:35 pass (the passing run tested `dist` from 01:29:23 local, peers continued editing `src` afterwards); full `npm test` result is in the table row above (exit 0 this session).
