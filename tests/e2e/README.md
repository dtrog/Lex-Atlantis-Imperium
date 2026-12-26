# tests/e2e — browser proof fleet

Real-browser proofs for Lex Atlantis: Imperium: the AppDriver spawns the real Express/Vite server on an
ephemeral port and drives headless Chrome over CDP (canvas/WebGL sampling, PNG diffs, DOM + autosave
assertions). Unit tests are a different fleet: `src/game/*.test.ts`, run by `npm test`.

**Fleet inventory:** 118 `.mjs` files — 7 registered suites, 6 harness modules, 1 smoke manifest, 2
self-tests, 102 focused standalone proofs. `fleet-manifest.json` is the machine-readable
classification of every file; `node --test tests/e2e/fleet-manifest.test.mjs` fails when the disk,
the manifest and this README drift apart, so keep it in sync when adding or retiring a script.

## Canonical suites (registered, 248 tests)

`run-e2e.mjs` imports these seven files and is the **only** way they run in the default gate (each
exports its registration; none has a `main` except `arena-animation-truth.mjs`, which also doubles
as a focused one-kind script with `--humiliation`). They share one browser/server and recycle it
between tests.

| File | Tier | Tests | Covers |
| :--- | :---: | ---: | :--- |
| `tier1-features.e2e.mjs` | 1 | 80 | Feature coverage F1–F16, 5 tests per feature (baseline interaction). |
| `tier2-boundaries.e2e.mjs` | 2 | 86 | Boundary / corner cases across F1–F17 (F16 has 6). |
| `tier3-combinations.e2e.mjs` | 3 | 20 | Cross-feature pairwise combinations. |
| `tier4-scenarios.e2e.mjs` | 4 | 8 | Real-world application scenarios S1–S8. |
| `overhaul-playthrough.e2e.mjs` | 4 | 6 | Whole-game overhaul playthrough. |
| `living-arena.e2e.mjs` | 1 | 46 | Living arena: show, wagers, Ludus Magni, real-time arena flows (`LA-*` ids). |
| `arena-animation-truth.mjs` | 1 | 2 | Animation truth (`ANIM-*` ids): 8-sample live-show motion + pixel proof, ordered verdict beat chain and clip-time hold (`last_breath` / `shame_writhe`), extra click + Escape immunity, attack contact key, timestamped pixel pair. 180 s deadline via `E2E_ANIMATION_TRUTH_TIMEOUT_MS`. |

Totals: 248 tests, no duplicate ids or names. By tier: 1 → 128, 2 → 86, 3 → 20, 4 → 14.
By track: `baseline_interaction` 77, `r1_tactical_anim` 40, `r2_world3d_anim` 41,
`r2_citadel_anim` 21, `r3_integration` 15, `overhaul_playthrough` 6, `living_arena` 46,
`animation_truth` 2.

## Harness and helpers (do not fork)

| File | Role |
| :--- | :--- |
| `run-e2e.mjs` | Orchestrator + process watchdog; exports `parseArgs`, `pinDriverToCdp`, timeouts. Owns suite registration, `--filter`/`--tier`, JSON output, retry/bail policy. |
| `app-driver.mjs` | `AppDriver`: server spawn, CDP browser, `resetAndBoot`, clicks, screenshots, WebGL sampling, console-error assertion. |
| `cdp-client.mjs` | Dependency-free CDP client with liveness detection (`LivenessError`). |
| `world-travel.mjs` | Helper `openWorldTravel()` shared by world proofs. |
| `png-diff.mjs` | Helpers `analyzePng`, `diffPng`, `compareFrameSequence` for pixel assertions. |
| `verb-smoke-manifest.mjs` | Seven-verb manifest (six eligible + one expected-disabled) consumed by `scripts/verb-smoke.mjs`. |
| `watchdog.test.mjs` | `node:test` self-test for the CDP/AppDriver watchdog. No browser by default; `E2E_WATCHDOG_REAL_CHROME=1` adds the real-Chrome case. |
| `arena-cinematic-wait.mjs` | Shared in-page `requestAnimationFrame` sampler for arena verdict cinematics (Slay/Humiliate stage transitions), installed before the thumb click by the arena proofs. |
| `fleet-manifest.test.mjs` | `node:test` self-test that fails when disk `*.mjs`, `fleet-manifest.json` counts and these README group lists drift apart. No browser. |

Changing the shared harness (`run-e2e.mjs`, `app-driver.mjs`, `cdp-client.mjs`) needs the watchdog
self-test plus one focused E2E; do not edit them from a feature/test-cleanup task.

## Focused standalone proofs (102)

One script = one feature proof, with its own `AppDriver.start` and hard `assert` exits. Run it directly.
They are referenced by docs, root `README.md`, and several `src/game/*.test.ts` source pins — check
before moving or retiring one.

- **Arena & character theatre (16):** `arena-fatality`, `arena-humiliation`, `arena-postfight`,
  `arena-return`, `arena-theatre`, `arena-trial`, `arena-verdict-auto`, `eugenics-cinematic`,
  `highres-cast-arena`, `immersive-cast-arena-t54`, `immersive-cast-face-pass-t85`, `luck-dice`,
  `madchen-arena-gameplay`, `madchen-blood-rites`, `madchen-strike-cinematic`, `wave-two-playtest`.
- **Civic, Domus & dark-verb proofs (72):** `acta-diurna`, `aether-overture`, `aether-sanctuary`,
  `asylum-discharge`, `asylum-twin-care`, `beast-breeding-cast`, `chancery-district`, `chancery-veil`,
  `city-story-truth`, `civic-instruments`, `civic-role-open-world`, `dark-verbs-full`,
  `deed-cinematic`, `deed-status-ledger`, `domus-ceremonies`, `domus-rite-poisoned`,
  `guide-dark-signpost`, `heir-household`, `heir-identity`, `heir-wardrobe`, `jungen-ledger-digest-proof`, `jungen-mission-stage-proof`, `jungen-seizure-bond-break-proof`, `jungen-seizure-stranger-fallback-proof`, `jungen-shadow-proof`, `jungen-torture-dungeon-proof`, `jungen-treat-cap-proof`,
  `madchen-stage-proof`, `madchen-yard`, `marble-remains`, `nocturne-district`, `office-cast`, `officina-rites`,
  `onboarding-codex-handoff`, `palace-throne`, `player-vice`, `propaganda-mood`, `torture-dungeon-citizen-roster-proof`, `vetting-in-world`,
  `war-table-return`, `zersetzung-asylum-reload-proof`, `zersetzung-cap-reset-proof`, `zersetzung-character-assassination-proof`, `zersetzung-cycle-two-cap-complete-proof`, `zersetzung-cycle-two-reload-proof`, `zersetzung-cycle-three-cap-complete-proof`, `zersetzung-cycle-three-reload-proof`, `zersetzung-cycle-three-reset-proof`, `zersetzung-cycle-three-strike-proof`, `zersetzung-cycle-four-cap-complete-proof`, `zersetzung-cycle-four-reload-proof`, `zersetzung-cycle-four-strike-proof`, `zersetzung-cycle-five-cap-complete-proof`, `zersetzung-cycle-five-reload-proof`, `zersetzung-cycle-five-strike-proof`, `zersetzung-dead-bird-proof`, `zersetzung-discrediting-proof`, `zersetzung-heir-slave-proof`, `zersetzung-hiring-actors-proof`, `zersetzung-intimidation-proof`, `zersetzung-ledger-boundary-proof`, `zersetzung-ledger-slice-proof`, `zersetzung-office-closed-by-junge-proof`, `zersetzung-pebble-counters-proof`, `zersetzung-relationship-sabotage-proof`, `zersetzung-rumor-seeding-proof`, `zersetzung-social-isolation-proof`, `zersetzung-symmetric-cap-proof`, `zersetzung-symmetric-reclose-proof`, `zersetzung-symmetric-reopen-proof`, `zersetzung-time-circle-proof`,
  `zersetzung-office-proof`.
- **World3D, art & perf (14):** `battle-fullscreen`, `living-atmosphere`, `living-world`,
  `skeletal-arena`, `skeletal-battle`, `skeletal-race`, `texture-decal`, `texture-expansion`,
  `texture-pass`, `world-click-pick`, `world-dynamic-rebuilds`, `world-label-legibility`,
  `world-perf-budget`, `world-stage-proof`.

## How to run

```bash
# Registered suites (tiers 1-4; comma list allowed). Focus with --filter (regex on id/feature/track/name).
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="LA-"
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1,2 --build --json=/tmp/e2e.json
# add --fail-fast / --bail=<n>, --test-timeout=<ms>, --living-arena-timeout=<ms> (defaults 35 s / 75 s)
# GPU-less host or software WebGL: add --swiftshader (a fallback, not the player-visible tier)

# One focused proof. CIVIC_E2E_BUILD=1 is the documented default: AppDriver only
# runs `npm run build` on that flag or when dist/index.html is missing
# (app-driver.mjs:311-323), so without it a stale dist silently proves old code.
# Add SWIFTSHADER=1 on GPU-less hosts. Not every focused script reads the flag.
CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs
CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs
CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-office-proof.mjs
CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-stage-proof.mjs

# Critical-verb smoke — separate runner + manifest
E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --json
E2E_CHROME_NO_SANDBOX=1 npm run --silent smoke:verbs -- --only madchen-op-first

# Watchdog self-test (fast, no browser)
node --test tests/e2e/watchdog.test.mjs
```

`E2E_CHROME_NO_SANDBOX=1` is only for sandboxed CI/agent shells (adds Chrome `--no-sandbox`); default
runs keep the sandbox. `run-e2e.mjs --help`-style usage is in its header comment. The runner prints
`[E2E] ... tests=<n>` before launching; from a clean tree a full run is several minutes because
`living-arena` alone was measured at ~291 s (42 tests, hardware GPU, 2026-12-20).

Reference timings and pass counts are snapshots, not guarantees; always read the current run's JSON.

## How to add

- **Suite test:** append a `register({ id, tier, feature, track, name, run })` in the owning
  `*.e2e.mjs` file (use the next free `T< tier >-...` id), then update the count in the README table
  above and `fleet-manifest.json`. No new file is needed for a normal feature assertion.
- **Focused proof:** new `kebab-case.mjs` importing `AppDriver` from `./app-driver.mjs`; boot with
  `resetAndBoot`, assert real state (DOM/autosave/canvas) with `node:assert/strict`, always
  `driver.stop()` in `finally`, and exit non-zero on failure. Add it to the matching group above and
  to `fleet-manifest.json`. Add `SWIFTSHADER=1` support (`swiftshader: process.env.SWIFTSHADER === '1'`).
- **Shared helper:** only if at least two proofs repeat the same logic; put it beside `world-travel.mjs`
  and list it under Harness above.
- Keep one-off screenshot walks out of the repo: a capture script that only writes `docs/screenshots/*.png`
  is not a test and becomes dead as soon as its images leave. Prefer an assertion in a canonical suite;
  if images must be kept, they belong to a named doc asset and the generator must be referenced by that doc.

## How to retire (evidence required)

1. Prove it is dead: no importers/callers, no references in `src`, `scripts`, `package.json`, active
   `docs/*.md` (root docs; historical `docs/gamedev-team/wave-*` reports are history, do not rewrite
   them), `README.md`, `DOCUMENTATION.md`, or `tests/e2e` itself; its output artifacts are gone from
   HEAD. A script read by a `src/game/*.test.ts` source pin or by a doc is **not** dead.
2. Check for overlap: a newer script/suite covering the same surface plus zero unique assertions is a
   candidate; say which one supersedes it in the retirement note.
3. Remove the file, then grep again by basename and fix remaining live references. Never leave a
   dangling `screenshots/...` link in a guide.
4. Update this README's counts, the group list, and `fleet-manifest.json`.
5. Record the removal, line count and evidence in the wave report (Wave 93 retired 17 zero-reference
   capture scripts: 16 `.mjs` + `capture-wave22-crests.py`; all their screenshot outputs had already
   been deleted from HEAD in `2900d5c`).

## Fleet hygiene

- Files under `tests/e2e/*.png`, `*.json` (run outputs) and `wave39-qa-*` are historical artifacts, not
  tests; `npm run tidy` removes only `tests/e2e/*.log`. Retention of those artifacts is a separate
  decision — do not delete evidence without it.
- Do not edit this folder's scripts in a review wave; the lead owns shared harness changes from a
  focused, disjoint task.
- 2026-12-24 Wave 93: retired 16 zero-reference capture scripts (4,185 lines) and one Python asset
  collage script (93 lines) — 4,278 lines removed. Current fleet: 79 `.mjs` (2026-12-25 Wave 116
  registered the four files Wave 115 found on disk but missing from the manifest —
  `arena-cinematic-wait.mjs`, `arena-verdict-auto.mjs`, `immersive-cast-arena-t54.mjs`,
  `immersive-cast-face-pass-t85.mjs` — plus `jungen-shadow-proof.mjs` and
  `fleet-manifest.test.mjs`; Wave 120 registered the untracked `world-stage-proof.mjs` draft);
  `node --test tests/e2e/fleet-manifest.test.mjs` guards the counts.
