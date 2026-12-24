# Wave 93 — e2e-fleet audit: tests/e2e inventory and legacy capture retirement

**Implementer:** `e2e-fleet` (`task-31`) · Wave 93 · HEAD `3817920` + uncommitted working-tree changes · no commit made.
**Scope touched:** `tests/e2e/` (17 deletions, 2 header-comment fixes, new `README.md`, new `fleet-manifest.json`), `docs/arena-breeding-gambling.md`, `docs/madchen-first-blood-to-knife.md`, this report. I did **not** edit `tests/e2e/run-e2e.mjs`, `app-driver.mjs`, `cdp-client.mjs` (e2e-watchdog owns them), app source, `src/game`, or any peer change. `run-e2e.mjs`/`app-driver.mjs`/`cdp-client.mjs`/`acta-diurna.mjs`/`arena-fatality.mjs`/`arena-humiliation.mjs`/`madchen-arena-gameplay.mjs` were already modified by peers and are untouched by me.

## Verdict

**PASS — the E2E fleet is fully classified and the dead capture tail is removed with evidence; two guides and two suite headers were corrected; a README and machine-readable manifest now define the fleet.** Before my edits: **84 `tests/e2e/*.mjs` / 42,352 lines** (at 02:38 local; includes e2e-watchdog's untracked `verb-smoke-manifest.mjs`). I deleted **17 zero-reference capture scripts — 16 `.mjs` (4,185 lines) + `capture-wave22-crests.py` (93 lines) = 4,278 lines** — and changed no live proof or harness file. After, at 02:44 local: **69 `*.mjs` / 38,613 lines**; the arithmetic is 84 − 16 + 1 = 69 (e2e-watchdog added its 446-line `watchdog.test.mjs` during the audit) and 42,352 − 4,185 + 446 = 38,613. Registered suites are unchanged: **6 suites, 246 tests, 0 duplicate ids or names** — estimated runtime delta is **0** (no deleted script is imported by `run-e2e.mjs` or by any live proof). For scale, prior artifacts put living-arena alone at 291.3 s for 42 GPU tests (≈ 320 s for today's 46 — an estimate) and 381 s SwiftShader for 45; no full 246-test timing artifact exists, so I do not claim a full-suite runtime. After the edits `npm test` exited 0 with **2,574 tests, 2,574 pass, 0 fail** (15.1 s), `node --check` passed on all 69 remaining `.mjs`, and `node --test tests/e2e/watchdog.test.mjs` gave **8 tests, 7 pass, 1 skipped (real-Chrome case gated), 0 fail**. The user's "more than 2500" count is the **unit** suite (`src/game/*.test.ts`), not E2E (246 tests). Conditional on four lead follow-ups (historical-report references, artifact retention, root README unit count, historical proof JSON) listed in Findings / Wave-2 task.

### Deliverables

| File | What it is |
| :--- | :--- |
| `tests/e2e/README.md` | 133-line canonical fleet guide: registered suites table, harness/helper ownership, all 56 focused proofs grouped, run commands, how to add, evidence-required retirement checklist. |
| `tests/e2e/fleet-manifest.json` | 383 lines, schema 1, machine-readable classification of all 69 `.mjs` (`kind`: suite/harness/manifest/selftest/focused; `tier`/`tests` for suites; group for focused). |
| `docs/gamedev-team/wave-93/02-e2e-fleet-audit.md` | This report. |
| 17 deleted capture scripts | Listed below; nothing else removed. |

## Evidence inspected

- `ls tests/e2e/*.mjs | wc -l` → **84** before (02:38) / **69** after (02:44); `wc -l` → **42,352** / **38,613**.
- Registered inventory: imported the six suite modules and called `registerTests` → `{ total: 246, perSuite: { tier1 80, tier2 86, tier3 20, tier4 8, overhaul 6, living-arena 46 }, dupIds: 0, dupNames: 0 }`; by tier `{1:126, 2:86, 3:20, 4:14}`; tracks `baseline_interaction 77, r1_tactical_anim 40, r2_world3d_anim 41, r2_citadel_anim 21, r3_integration 15, overhaul_playthrough 6, living_arena 46`. Test shape: `{id, tier, feature, track, name, run}`.
- `for f in tests/e2e/*.mjs; do node --check "$f"; done` → 0 failures before and after the deletions. Import graph: every standalone script imports `./app-driver.mjs`; helpers `world-travel.mjs` (`openWorldTravel`), `png-diff.mjs` (`analyzePng`, `diffPng`, `compareFrameSequence`); `scripts/verb-smoke.mjs` imports `verb-smoke-manifest.mjs`; `scripts/generate-character-and-diagram-assets.mjs` imports `cdp-client.mjs`; no script imports a deleted file.
- Reference sweep for the 17 deleted basenames (`rg --hidden -g '!.git' -g '!node_modules' -F`): zero live references outside `tests/e2e/`. Only remaining mentions are historical proof JSON inside `tests/e2e/` (`wave18-browser-proof.json`: `capture-arena-simple-tournament.mjs`, `capture-office-practica.mjs`, `capture-world3d-offices.mjs`; `wave19-browser-proof.json`: `capture-arena-callings.mjs`, `capture-arena-simple-tournament.mjs`) — left as historical artifacts. `docs/arena-breeding-gambling.md` had the only live doc references (fixed, below).
- Output-artifact proof: every screenshot named in the 17 scripts is **absent from HEAD** and from `docs/screenshots/` (138 files, 135 tracked); `git cat-file -e HEAD:docs/screenshots/<out>` fails for all, and commit `2900d5c` removed 43 `docs/screenshots/*.png` (2026-12-15). No active guide links them after my edits (`grep -o 'screenshots/...png' docs/arena-breeding-gambling.md` + existence loop → 0 missing).
- Scripts inspected: headers/body of all 84 `.mjs` before deletion; `run-e2e.mjs` (args/parse/registration/watchdog), `app-driver.mjs` (start/relaunch), `cdp-client.mjs`, `world-travel.mjs`, `png-diff.mjs`; `scripts/clean-workspace.mjs:69` (only `tests/e2e/*.log` is tidied); `package.json` (no e2e script; `"smoke:verbs": "node scripts/verb-smoke.mjs"`); `README.md:50` (33 focused proofs list), `README.md:121-124`; `DOCUMENTATION.md`; all `docs/*.md` refs via `git grep`; `src/game/*.test.ts` source pins and `docParityRegistry.ts:2255`.
- Prior runtime evidence (artifacts): `tests/e2e/wave39-qa-summary.md` and `wave39-la-gpu.json` — living-arena **42 tests, 291.3 s** on hardware GPU (2026-12-20), **45 tests, 381 s** SwiftShader; runner defaults `DEFAULT_TEST_TIMEOUT_MS=35_000`, `LIVING_ARENA_TIMEOUT_MS=75_000`, relaunch after 15 tests / 6 WebGL / 1 LA test. These are snapshots, not re-measured by me.
- After edits: `npm test` → 2574 pass / 0 fail; `node --test tests/e2e/watchdog.test.mjs` → 7 pass, 1 skipped; `node --check` 69/69; `git diff --stat` on the two edited guides → `arena-breeding-gambling.md | 8 ++--`, `madchen-first-blood-to-knife.md | 2 +-`.

## Findings

| ID | Severity | Evidence | Impact / repro | Fix / status |
| :--- | :---: | :--- | :--- | :--- |
| E2E-01 | P1 | 16 `capture-*.mjs`/`arena-visual-capture.mjs` + `capture-wave22-crests.py`; zero callers/importers; outputs absent from HEAD; `2900d5c` removed 43 screenshots | 4,278 lines of screenshot-only scripts (most `try/catch` + `process.exit`, no assertions) rot in the fleet; 2 are renamed duplicates (`capture-office-practica` → wave22/wave24; `capture-world3d-offices` → capture-wave22-world3d-offices) | **Deleted** (table below); no test coverage lost |
| E2E-02 | P2 | `docs/arena-breeding-gambling.md:158,172,178,186` had 7 links to 6 non-existent `docs/screenshots/*.png`; 172/186 named two deleted scripts | Rendered in-game docs show broken links; guide advertised dead generators | Fixed: capture lines rewritten as "retired in Wave 93", broken image links removed (line 172 now points at `tests/e2e/README.md`) |
| E2E-03 | P2 | `docs/madchen-first-blood-to-knife.md:58` said `node tests/e2e/tier3-combinations.e2e.mjs` passes T3-19; suite file only exports `registerTests` (no `main`) → `node` exits 0 doing nothing | False green; copy-pasted command proves nothing | Fixed to `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter=T3-19` |
| E2E-04 | P2 | `tier2-boundaries.e2e.mjs:2` said "80 tests" (actual **86**; F1–F17, F16 has 6); `tier3-combinations.e2e.mjs:2` said "18 tests" (actual **20**) | Misleading inventory | Fixed both header comments; tier1 "80" and living-arena/tier4 headers were already correct |
| E2E-05 | P2 | 8 refs to scripts absent from HEAD live only in historical reports: `docs/gamedev-team/wave-1/01-redteam-and-testing.md:120,181` (`world3d-interaction.mjs`), `wave-1/05-storyteller-lore.md:165` (`marble-story.mjs`), `wave-19/08-programmer.md:106-111` (`domus-harness-lib.mjs`, `domus-harness-lib.test.mjs`, `domus-gpu-probe.mjs`), `wave-74/11-player-kinds.md:113` (`onboarding-guide.mjs`), `wave-74/17-wicked-sadistic-machiavellian-gamers.md:42` (`identity-launder-ledger.mjs`), `docs/reviews/improvement-sprint-4/07-verification-report.md:274` + `09-integration-report.md:258` (`_debug_shroud.mjs`) | Dead names in history; not live refs | Left untouched (history is evidence); lead decides policy in Wave-2 |
| E2E-06 | P2 | Non-script artifacts before: 77 JSON + 12 txt + 1 md + 1 png + 1 py; after: 78 JSON (incl. new manifest) + 12 txt + 2 md + 1 png | ~1.1 MB of run outputs; `npm run tidy` only removes `*.log`; retention unowned | Documented in README; **not deleted** — needs a retention decision (Wave-2) |
| E2E-07 | P3 | Root `README.md` says the unit suite has 2,544 tests; measured `npm test` → **2,574** | stale headline count | Out of my file scope; lead follow-up |
| E2E-08 | P3 | `docs/art/madchen-arena-gameplay-proof.json:64` command string `node tests/e2e/tier3-combinations.e2e.mjs (T3-19)` | Historical proof artifact names a command that runs nothing | Left as historical evidence; note for future proof regeneration |
| E2E-09 | — (strong) | 246 registered tests, unique ids/names; `run-e2e.mjs` has process/WS liveness watchdog; every live script has ≥1 live reference (doc, `src/game` source pin, `docParityRegistry.ts:2255`, or harness import) | Fleet is healthy apart from the removed capture tail | Keep; do not delete referenced old arena/domus scripts without replacing their refs |

### Deleted — 17 files, 4,278 lines

| File | Lines | Last commit | What it did (all outputs absent from HEAD) |
| :--- | ---: | :--- | :--- |
| `capture-arena-broadcast.mjs` | 94 | `697fbf3` 2026-12-15 | `arena-broadcast-{action,focus,cinematic}.png` |
| `capture-arena-finisher.mjs` | 91 | `5d7ca86` | `arena-finisher-{cam,after}.png` |
| `capture-arena-callings.mjs` | 399 | `c68eb61` | `arena-callings.png` |
| `capture-arena-defeat.mjs` | 178 | `bfbb7af` | `arena-defeat-tableau{,-late}.png` |
| `capture-arena-laurel.mjs` | 91 | `3d22a9d` | `arena-laurel-shower{,-late}.png` |
| `capture-arena-simple-tournament.mjs` | 263 | `c68eb61` | `arena-simple-tournament.png` |
| `capture-arena-victory.mjs` | 80 | `3d22a9d` | `arena-victory-tableau{,-late}.png` |
| `capture-office-practica.mjs` | 391 | `c68eb61` | `office-practica.png` (superseded by wave22/wave24 office captures) |
| `capture-servitude-grain.mjs` | 181 | `c68eb61` | `servitude-grain.png` |
| `capture-wave22-office-practica.mjs` | 334 | `b478bf0` | `office-practica-wave22.png` |
| `capture-wave22-world3d-offices.mjs` | 301 | `d20d073` | `world3d-offices-wave22.png` |
| `capture-wave24-office-aether.mjs` | 398 | `5d7ca86` | `inmate-care-wave24.png`, `office-aether-pips-wave24.png` |
| `capture-wave26-office-executioner.mjs` | 372 | `5d7ca86` | `office-executioner-preview{,-intel100}-wave26.png` |
| `capture-wave29-psych-arena-preview.mjs` | 426 | `18f1065` | `psych-arena-preview{,-steady}-wave29.png` |
| `capture-world3d-offices.mjs` | 254 | `d20d073` | `world3d-offices.png` (superseded by capture-wave22-world3d-offices) |
| `arena-visual-capture.mjs` | 332 | `7b88ef7` 2026-12-13 | `arena-{wide,closeup,battle,clash-alt,enemy-turn,loadout,spectacle,spectacle-sky,spectacle-later,battle-aftermath}.png` |
| `capture-wave22-crests.py` | 93 | `b478bf0` | Pillow collage `docs/screenshots/office-crests-wave22.png`; no browser, never a test |
| **Total** | **4,278** | | 16 `.mjs` = 4,185 lines; 1 `.py` = 93 lines |

### Complete classification of the post-change fleet — 69 `.mjs`

Full file-level records (kind, group, registeredBy/tier/tests, purpose) are in `tests/e2e/fleet-manifest.json`;
the same grouping is in `tests/e2e/README.md`.

- **Registered suites (6, 246 tests)** — `tier1-features.e2e.mjs` 80, `tier2-boundaries.e2e.mjs` 86,
  `tier3-combinations.e2e.mjs` 20, `tier4-scenarios.e2e.mjs` 8, `overhaul-playthrough.e2e.mjs` 6,
  `living-arena.e2e.mjs` 46. Only `run-e2e.mjs` executes them.
- **Harness/helper modules (5, not runnable alone)** — `run-e2e.mjs` (539 lines at 02:44, orchestrator + watchdog),
  `app-driver.mjs` (1,635), `cdp-client.mjs` (724), `world-travel.mjs` (54), `png-diff.mjs` (291).
- **Manifest (1)** — `verb-smoke-manifest.mjs` (727; consumed by `scripts/verb-smoke.mjs`, not an E2E script).
- **Self-test (1)** — `watchdog.test.mjs` (446 at 02:44; node:test, added concurrently by e2e-watchdog).
- **Focused standalone browser proofs (56)** — arena/character theatre (12): `arena-fatality`, `arena-humiliation`,
  `arena-postfight`, `arena-return`, `arena-theatre`, `arena-trial`, `eugenics-cinematic`, `highres-cast-arena`,
  `luck-dice`, `madchen-arena-gameplay`, `madchen-blood-rites`, `wave-two-playtest`;
  civic/Domus/dark-verbs (31): `acta-diurna`, `aether-overture`, `aether-sanctuary`, `asylum-discharge`,
  `asylum-twin-care`, `beast-breeding-cast`, `chancery-district`, `chancery-veil`, `city-story-truth`,
  `civic-instruments`, `civic-role-open-world`, `dark-verbs-full`, `deed-cinematic`, `deed-status-ledger`,
  `domus-ceremonies`, `domus-rite-poisoned`, `guide-dark-signpost`, `heir-household`, `heir-identity`,
  `heir-wardrobe`, `madchen-yard`, `marble-remains`, `nocturne-district`, `office-cast`, `officina-rites`,
  `onboarding-codex-handoff`, `palace-throne`, `player-vice`, `propaganda-mood`, `vetting-in-world`,
  `war-table-return`; world3d/art/perf (13): `battle-fullscreen`, `living-atmosphere`, `living-world`,
  `skeletal-arena`, `skeletal-battle`, `skeletal-race`, `texture-decal`, `texture-expansion`, `texture-pass`,
  `world-click-pick`, `world-dynamic-rebuilds`, `world-label-legibility`, `world-perf-budget`.
  All have at least one live reference (root README list, active guide, `src/game/*.test.ts` source pin,
  `docParityRegistry.ts:2255`, or harness import); 37 of the 56 accept `SWIFTSHADER=1`.

**Reference changes I made:** `docs/arena-breeding-gambling.md:172` (capture sentence → retirement note + link to
`tests/e2e/README.md`), `:186` (Capture paragraph → retired note), removed broken-image sentences at `:158` and
the trailing `:178` sentence; `docs/madchen-first-blood-to-knife.md:58` (direct suite command → `run-e2e.mjs --filter=T3-19`);
`tests/e2e/tier2-boundaries.e2e.mjs:2`, `tests/e2e/tier3-combinations.e2e.mjs:2` (counts). **No changes are needed in
`run-e2e.mjs`, `app-driver.mjs` or `cdp-client.mjs`** for this retirement — none referenced a deleted file.

## Wave-2 task

**W93-E2E-02 — settle the residual reference and artifact debt** (one seat, ~8 doc/artifact edits, no harness change).
**Goal:** close the 8 historical dangling script refs, the stale unit count and the artifact-retention question without
deleting evidence. **Files:** `README.md` (unit count 2,544 → measured 2,574), `docs/art/madchen-arena-gameplay-proof.json`
(annotate `:64` as historical or fix command), and the 7 historical report files in E2E-05; a new short section in
`tests/e2e/README.md` if a retention rule is chosen. **Acceptance:** `rg` for E2E-05 names either returns nothing
outside a file that is explicitly labelled `(retired)` or the lead records a "leave history verbatim" decision;
root README shows 2,574 and `npm test` confirms 2,574; artifact retention is decided per class (wave proof JSON / txt
hashes / PNG / md) with a documented keep/archive rule and `npm run tidy -- --dry-run` unchanged or explicitly updated;
no file in E2E-01–E2E-09 still contradicts the tree. **Out of scope:** `run-e2e.mjs`/`app-driver.mjs`/`cdp-client.mjs`,
registered suites, 56 focused proofs, `src/game`. **Runner-up:** add a tiny `scripts/e2e-fleet-check.mjs` that compares
`ls tests/e2e/*.mjs` to `fleet-manifest.json` and fails on drift — worth it only if the fleet keeps changing every wave.

## Confidence

**High** that the 17 removed files were dead: zero callers/importers, zero live references, outputs absent from HEAD
and removed in `2900d5c`, every remaining import resolves, `node --check` 69/69, `npm test` 2574/2574 and the watchdog
self-test remain green. **Medium** on judging any *kept* old script as legacy: I kept every script with a live
reference (docs, root README, `src/game` source pins, `docParityRegistry.ts:2255`) rather than deleting on age or
overlap alone. **Unverified:** I did not run any browser E2E (registered or focused) after the deletions — none of the
deleted files are imported by a runner and no live file was edited except comments/docs; the last measured E2E timings
are prior artifacts (wave39, 2026-12-20). The real-Chrome watchdog test (`E2E_WATCHDOG_REAL_CHROME=1`) was skipped.
Peer files modified concurrently (`run-e2e.mjs`, `app-driver.mjs`, `cdp-client.mjs`, `acta-diurna.mjs`,
`arena-fatality.mjs`, `arena-humiliation.mjs`, `madchen-arena-gameplay.mjs`, new `watchdog.test.mjs`) were not
reviewed or altered by me.

**Files written by e2e-fleet:** 17 deletions in `tests/e2e/`, `tests/e2e/README.md` (new), `tests/e2e/fleet-manifest.json`
(new), comment edits at `tests/e2e/tier2-boundaries.e2e.mjs:2` and `tests/e2e/tier3-combinations.e2e.mjs:2`,
`docs/arena-breeding-gambling.md`, `docs/madchen-first-blood-to-knife.md`, and this report. No commit.
