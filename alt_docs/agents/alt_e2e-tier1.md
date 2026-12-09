# E2E Tier-1 Run Report

Date: 2026-12-09
Repo: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`

## Exact command

```bash
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --json=/tmp/e2e-tier1.json
```

Run window: started ~2026-12-09T12:18:39Z, finished 2026-12-09T12:34:53Z (973.8 s, ~16.2 min).
Raw artifacts: `/tmp/e2e-tier1.json` (structured results) and `/tmp/e2e-tier1.log` (console log).
No source or test files were modified. Probing scripts were kept in `/tmp/e2e-inspect/`.

## Result

| Metric | Value |
|---|---|
| Total tests | 80 |
| Passed | 61 |
| Failed | 19 |
| Exit code | 1 |

By track:

| Track | Passed |
|---|---|
| `baseline_interaction` | 24/34 (10 failed) |
| `r1_tactical_anim` | 8/17 (9 failed) |
| `r2_world3d_anim` | 19/19 (0 failed) |
| `r2_citadel_anim` | 8/8 (0 failed) |
| `r3_integration` | 2/2 (0 failed) |

All 3D/WebGL rendering tracks passed. Failures are concentrated in tactical-grid DOM/animation checks and baseline interactions.

## Environment / build caveat (important)

- `AppDriver.start()` runs the server with `NODE_ENV=production` and serves the prebuilt `dist/`. It rebuilds only when `--build` is passed or `dist/index.html` is missing. This run used the existing `dist/`, built at 2026-12-09 12:29:43 CET (11:29:43Z), about 49 minutes before the suite started.
- The tested `dist/` autostart path is **not equivalent to the current source**. After the run, booting `?autostart=1` against the same `dist/` produced an autosave with `campaign.vetting.completed=true`, `duelWon=true`, `currentOfficeId='civis'`, full 8-tab navigation and "Civis Atlantis" branding. The current source's `createInitialCampaign()` returns `vetting.completed=false`, `currentOfficeId='aspirans'` (verified directly with `tsx`).
- Consequence: results describe the prebuilt bundle, not necessarily the current working tree. Rerun with `--build` for current-source results. Some failures below are test/contract mismatches that predate this run; others are bundle-staleness effects.

## Failing tests and root-cause notes

| ID | Test | Observed error | Root-cause note |
|---|---|---|---|
| T1-F1-04 | Gladiator Games renders animated Murmillo, Retiarius, and Arena Lion visuals | `waitFor timed out (after 6000ms)` | Confirmed: gladiator games now mount `CombatArena3D` (`data-testid="combat-arena-3d"`), not `TacticalCombatView`. Reproduction after clicking "Enter Roman Gladiator Games": `grid=false, arena=true`. Test still waits for `[data-testid="tactical-grid"]` and samples tile aria-labels. Stale test contract. |
| T1-F1-05 | War Table Siege renders animated Bastion Enforcer and Siege Turret visuals | `waitFor timed out (after 6000ms)` | Siege still mounts the tactical grid. Fresh reproduction passed. In one run, the driver's coordinate click was intercepted by a transient overlay (`elementFromPoint` returned "Affinity50" instead of "Launch Tactical Siege"); a direct DOM `.click()` launched the siege and the grid mounted. Intermittent click/hit-testing flake. |
| T1-F3-02 | Casting [2] Promethium Lance emits transient Pyro attack/projectile VFX | `Expected transient Pyro attack/VFX nodes beyond float-damage ...` | VFX fingerprint mismatch. The sampler only saw idle WAAPI animations plus `floatDamage`; an `ellipse.` transient node was present but the test regex (`svg|path|circle|vfx|beam|proj|slash|ring`) does not match `ellipse`. Likely SVG VFX not recognized by the test heuristic. |
| T1-F3-04 | Promethium Lance on Charged Regulator triggers Overload Detonation banner and AoE VFX | `Expected Overload combo VFX & floating callout` | Banner assertion passed; the transient/floating-text fingerprint did not. Same VFX-detection gap as F3-02 (no matching node/class token, no "OVERLOAD" floating text captured). |
| T1-F3-05 | Companion [2] Semantic Breach on Charged enemy triggers Lex Annihilation VFX | `Expected Lex Annihilation Void VFX` | Banner passed; void-VFX fingerprint not detected by the same node/anim regex. Detection gap, not confirmed missing gameplay VFX. |
| T1-F4-04 | Enemy turn triggers hit reaction and board shake on player units | `rootTransformChanges=0, filterChanges=0`, only idle + `floatDamage` animations | No board shake/hit-flash observed in the 750 ms sample window. Could be timing (enemy turn playback completes/misses within the window) or a missing reaction. `T1-F4-05` (multi-enemy sequential playback, 950 ms) passed, so this is timing-sensitive and possibly flaky. |
| T1-F5-01 | Defeating an enemy at 0 HP plays transient collapse/defeat ghost animation | `clickButton(Enter Gladiatorum Duel): target not found` | Setup mismatch. The tested build boots `?autostart=1&keepVetting=1` already past vetting (full nav, `Civis Atlantis`), so the collapsed Vetting panel never renders the duel button. `keepVetting` is not handled anywhere in source or the bundle. Additionally, `vetting_duel` now renders `CombatArena3D`, so tile/telegraph helpers would not work even if launched. |
| T1-F5-02 | Defeated enemy disappears from Hostile Intent Telegraphs immediately | `clickButton(Enter Gladiatorum Duel): target not found` | Same F5 setup mismatch (button absent because campaign already vetted). |
| T1-F5-03 | Defeating final enemy transitions battle to Claim Victory & Loot | `clickButton(Enter Gladiatorum Duel): target not found` | Same F5 setup mismatch. |
| T1-F5-04 | Defeating enemy via Overload splash damage also plays defeat visual transition | `Expected Overload splash kill to play defeat transition on (4,2)` | Skirmish launched, but the defeat-transition fingerprint was not detected. Same VFX/defeat marker detection gap as F3/F5. |
| T1-F5-05 | Defeat animation never blocks immediate subsequent unit/ability clicks | `clickButton(Enter Gladiatorum Duel): target not found` | Same F5 setup mismatch. |
| T1-F6-03 | Highlight Recommended Move toggles tactical advice overlay button state | `Expected values to be strictly equal: false !== true` | After clicking "Highlight Recommended Move", "Hide Recommended Tiles" was not found. Isolated reproduction toggled correctly (`Hide? true`), so this is an intermittent click/state flake, not a reproducible logic failure. |
| T1-F6-04 | War Table Deploy Swarm Strike spawns Swarm Overwatch charges and executes cleanly | `waitFor timed out (after 6000ms)` | Same War Table path as F1-05 (swarm strike launches a siege). Fresh reproduction of the underlying siege launch mounted the grid, so this is the same intermittent War Table click interception/timing issue. |
| T1-F12-04 | Enter Gladiator Fight Now from 3D World launches Roman Gladiator Games | `timed out after 35000ms` | Isolated reproduction mounted `combat-arena-3d` in under 8 s (`arena=true`). Failure under the full suite is a slow/flaky 3D arena mount (WebGL/Chrome load), not a selector mismatch. |
| T1-F12-05 | Crush Frontier Raiders from 3D World launches Imperial Siege | `timed out after 35000ms` | Reproducing this step caused `CDP WebSocket closed while waiting for Input.dispatchMouseEvent`, the same browser/CDP instability seen in F13-02. Likely infrastructure/resource exhaustion under SwiftShader rather than a product assertion. |
| T1-F13-02 | All 8 landmark fast-travel presets switch views cleanly with non-blank output | `CDP WebSocket closed while waiting for Page.captureScreenshot (#57)` | Browser/CDP crash mid-suite, not a DOM/WebGL assertion failure. F13-01, F13-03..05 and all other 3D tracks passed. |
| T1-F15-01 | Citadel camera presets (Overview, Aether Spire, Planetary Ring) change viewport | `Aether Spire preset must change view` | Confirmed sampling-window issue: at the test's 80 ms settle the diffs were 0.21% and 0.16%; after 1.2 s the same presets produced 19.66% and 22.12% canvas diffs. The camera tween is slower than the test's sample delay. |
| T1-F15-02 | OrbitControls drag on CitadelScene3D orbits diorama smoothly | `Expected Citadel orbit diff > 1.5%, got 1.16%` | Marginal/threshold flake. Isolated reproduction measured 15.85% diff, well above the 1.5% threshold. Adjacent Citadel tests (wheel zoom, presets + controls) passed. |
| T1-F16-04 | Watch Demo & Test launches overlay and executes Combat Step 7 cleanly | `Tactical grid did not mount (after 20000ms)` | Confirmed stale expectation. Demo step `gladiator_tactical_combat` builds a combat with `missionType='gladiator_games'` (`src/game/demoWalkthrough.ts:828-866`), which `src/App.tsx:2228` renders with `CombatArena3D`, not `TacticalCombatView`. The step therefore never mounts `[data-testid="tactical-grid"]`. |

## Root-cause groups

1. **Stale tactical-grid assumptions after the 3D CombatArena migration** (confirmed): T1-F1-04, T1-F16-04, and the T1-F5 group. `App.tsx` renders `CombatArena3D` for `missionType` `brawl`, `vetting_duel`, and `gladiator_games`; the tests still expect `TacticalCombatView`'s grid/aria-labels. Tests need updating, not the app.
2. **F5 vetting-state contract mismatch** (confirmed): the tested bundle autostarts in a post-vetting sandbox. `keepVetting=1` is unhandled in both source and bundle, so "Enter Gladiatorum Duel" is never rendered. This may also be a stale-bundle effect (see caveat).
3. **VFX/defeat marker detection gaps** (likely test heuristics): T1-F3-02, T1-F3-04, T1-F3-05, T1-F5-04. Transient SVG/defeat markers appear to exist but do not match the sampler's class/animation regexes (e.g. `ellipse` not recognized).
4. **Timing-sensitive DOM sampling**: T1-F4-04 (enemy-turn sample window) and T1-F15-01 (camera tween sampled too early).
5. **Intermittent click/hit-testing flakes**: T1-F1-05, T1-F6-03, T1-F6-04. Each passed in isolated reproduction. One run showed a transient overlay intercepting the War Table button center; direct DOM clicks worked.
6. **Browser/CDP/WebGL instability under SwiftShader**: T1-F12-04 (passes in isolation), T1-F12-05, T1-F13-02. Reproduced `CDP WebSocket closed` during a launch-flow probe.
7. **Marginal canvas threshold**: T1-F15-02 (1.16% vs 1.5% in suite; 15.85% in isolation).

## Recommendations

1. Re-run with `--build` (or after `npm run build`) so the suite exercises the current source rather than the prebuilt `dist/`.
2. Update or quarantine the tier-1 tests that assume `tactical-grid` for `gladiator_games` / `vetting_duel` / demo Step 7; point them at `[data-testid="combat-arena-3d"]` or re-scope the assertions to the 3D arena.
3. Fix the F5 tests' setup (`keepVetting` is a no-op) and route them through the current 3D arena.
4. Broaden VFX fingerprint regexes (e.g. `ellipse`, `polygon`, SVG `use`, plus canvas/WAAPI markers) or assert on gameplay state rather than DOM decoration.
5. Increase settle windows for camera tweens (F15-01) and enemy-turn playback (F4-04); relax or stabilize the F15-02 orbit threshold.
6. Investigate intermittent overlay/hit-testing on the War Table action buttons ("Affinity 50" element observed at the button center) and harden the driver for SwiftShader browser restarts (F12/F13).
