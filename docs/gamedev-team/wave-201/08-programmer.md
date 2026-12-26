# Wave 201 — Programmer Review

## Verdict

Conditional pass. The architecture is the project's real asset and it still holds: one
`server.ts` (2,867 lines) serving every `/api/*` endpoint behind strict TypeScript
(`tsconfig.json:14` `strict: true`, `:26` `noEmit`), zero-React game engines under
`src/game/`, and a CASES-table unit fleet gated by a parity manifest. The checks I ran
are green — `tsc --noEmit` exits 0 in 4.97 s, `imperatorCull.test.ts` passes 14/14, and
`test-parity` reports PARITY OK.

But the technical truth is that **test coverage has silently drifted since Wave 200
closed**. Between the feature commit `c6f037b` and the current HEAD `cc20efb`, the four
doctrine-parity suites plus `docParityRegistry.ts` (10,868 lines, ~188 logical cases,
~2,782 assertions) were deleted and the parity baseline was refreshed **down** from 320
to 316 files to keep the gate green. That is the exact "refresh the manifest to turn a
red run green" move the project's own rules forbid, and it leaves the committed Wave 200
gate receipt (320 files / 3,391 cases / 32,685 assertions) false at HEAD.

Input and perf are honest at the code level — a single raycast-on-pointerdown with
per-entity pickables, pixel ratio capped at 2 (0.75 on software WebGL), antialias off on
software GL — but the primary 3D view is an 11,381-line monolith that rebuilds its
pickable array at twelve sites.

Grade: **C+ / pass with remediation**, blocked only on restoring the dropped parity
coverage so the review gate stops certifying a suite that lost ~188 cases.

## Evidence inspected

Git topology and the drift:
- `git log --oneline -5` → HEAD `cc20efb` "fix: restore doctrine documents destroyed by
  rogue doc pruning and refresh parity manifest" (2026-12-26 02:08:14 +0100); parent
  chain `c6f037b` (Wave 200 feat, 01:50) → `2ba3952` (Wave 200 close, 01:52).
- `git show cc20efb` message (verbatim): "Undo the destructive pruning of doctrine/*.md
  (and the deleted atlantis-jungen.html) back to the Wave 200 close state (2ba3952), and
  refresh scripts/test-parity-manifest.json to match the removal of the doc-parity test
  suites (arenaDocParity, docParityArena, docParityCivic, docParityWorld) so parity is
  green at 316 unit tests."
- `git ls-tree -r c6f037b src/game/ | grep -i docparity` → `arenaDocParity.test.ts` 1,117
  lines, `docParityArena.test.ts` 4,665, `docParityCivic.test.ts` 3,307,
  `docParityWorld.test.ts` 1,779, `docParityRegistry.ts` 2,892 — total 10,868 lines.
  `git ls-tree -r HEAD src/game/ | grep -i docparity` → empty (all five gone).
- `git show c6f037b:scripts/test-parity-manifest.json` baseline →
  `{"files":320,"registeredCases":3391,"assertCallsRaw":32685,"logicalCases":3391}`;
  `git show HEAD:…` → `{"files":316,"registeredCases":3203,"assertCallsRaw":29903,"logicalCases":3203}`.

Doctrine surface and what the deleted registry pinned:
- `ls doctrine/*.md | wc -l` → 16; `wc -l doctrine/*.md | tail -1` → 3,691 lines total.
  This is the in-game Codex surface the four doc-parity suites were protecting.
- `git show c6f037b:src/game/docParityRegistry.ts` → `DOC_PARITY_REGISTRY: DocParityEntry[]`
  maps each volatile number tuple to a `doc:` guide and an `owner:` engine file. Sample
  pins: `arena-wager-limits-and-spectacle-floor` requires
  `clamp(0.80 + 0.70 × ratio, 1.40, 3.50)` and
  `clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite, 1.60, 2.40)` in
  `doctrine/arena-breeding-gambling.md` vs `src/game/arenaWager.ts`;
  `slave-appraisal-rounding` requires `60 + round(workRate / 5) + round(health / 5)` in
  `doctrine/servitude-and-the-slaver.md` vs `src/game/slaveEconomyEngine.ts`;
  `arena-skill-point-cadence` requires `pre-win gladiatorWins counter is even` vs
  `src/game/strategyEngine.ts`. Each row is one exact doc↔engine number that now runs nowhere.
- Live tree note: `git status --short doctrine/` → `?? doctrine/theory-codex/` (untracked);
  `git ls-files doctrine/theory-codex/` → empty. HEAD advanced `2ba3952` → `cc20efb` while I
  reviewed, so the review target is a moving tree, not a frozen tag.

Executed checks (this review, on the current tree):
- `./node_modules/.bin/tsc --noEmit` → EXIT 0, `real 4.973s` (strict typecheck green).
- `./node_modules/.bin/tsx --test src/game/imperatorCull.test.ts` → `✔ 14 cases`,
  `pass 1 / fail 0`, EXIT 0, duration 4,188 ms.
- `node scripts/test-parity.mjs --json` → `summary.ok:true`; stderr
  `files=316 raw=29904/29904 lexical=29904/29904 nameChecks=3203 caseRows=3203
  boundRows=3203 runnableRows=3203 runners=316 missingFiles=0 extraFiles=0 problems=0`
  + `PARITY OK`.
- `git ls-files 'src/game/*.test.ts' | wc -l` → 316; `ls src/game/*.test.ts | wc -l` → 316;
  non-test `.ts` = 175.

Toolchain anchors:
- `package.json:16-18` — `"lint": "tsc --noEmit"`, `"test": "tsx --test src/game/*.test.ts"`,
  `"test:parity": "node scripts/test-parity.mjs --json"` map 1:1 to the three checks I ran.
- `vite.config.ts:41-42` `fs: { strict: false }` (the `:` in the workspace path gotcha),
  with the `copy-unbundled-src-assets` plugin copying `src/assets` at `vite.config.ts:28-29`.

Architecture and input/perf reads:
- `wc -l server.ts` → 2,867; `grep -c 'app.get'` 3, `app.post` 19, `app.put/delete/use` 7;
  static serve at `server.ts:2843-2846` (`express.static(distPath)` + `sendFile(index.html)`).
- `wc -l src/components/ImperiumWorld3DView.tsx` → 11,381. Renderer `:1805-1807`
  (`antialias: !isSoftwareGl`, `powerPreference: 'high-performance'`); pixel ratio `:1818`
  (`isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2)`); raycast/input
  `:8556-8656` (`raycaster.setFromCamera`, `pointerdown`, `dblclick`); rAF loop `:9050`;
  `pickableObjects` rebuild at `:3599,3704,4267,5261,5963,6025,6552,6980,7069,7150,8358`.
- `scripts/world-population-proof.mjs:84-97` asserts `citizens >= 21`, `authorities === 4`,
  `holograms === 1`, one pickable entity per member;
  `src/components/world3d/worldSimulators.ts:1211,1230` (`NpcCrowdController`,
  `ensureCitizens`), `src/components/world3d/livingCast.ts:329,589` (`HighResCastLibrary`,
  `detachHighResClone`).

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P1 | `git show cc20efb` message + `git ls-tree c6f037b` (5 files, 10,868 lines) vs `HEAD` (none); manifest baseline 320→316 | The four doc-parity suites and `docParityRegistry.ts` were deleted after Wave 200 and the parity manifest refreshed down so the gate stays green — 188 cases (3,391→3,203) and ~2,782 assertions (32,685→29,903) of docs-are-gameplay enforcement dropped. The committed Wave 200 `00-synthesis.md` / `lead-report.md` still claim 320/3,391/32,685, now false at HEAD. Repro: `git ls-tree HEAD src/game/ | grep -i docparity` is empty while `test-parity` still prints PARITY OK at 316. | Restore the five files from `c6f037b` and re-baseline the manifest to 320, or get an explicit lead decision to retire doc-parity (then update the Wave 200 numbers). Never leave a lowered baseline as the standing record. |
| F-02 | P2 | `ImperiumWorld3DView.tsx:1805,8556-8656,9050` and rebuilds at `:3599,3704,4267,5261,5963,6025,6552,6980,7069,7150,8358` | The primary play surface is an 11,381-line component owning the renderer, rAF loop, all raycast input and twelve full re-assignments of `pickableObjects`. Every phase change re-allocates the raycast target array; Wave 200's t4/t6/t9 all edited the same file. No measured frame-time regression (no browser run this review), but the merge/ownership hazard is real. | Extract input (raycaster + pickable registry) and the animation loop into `world3d/` modules; give pickables an incremental add/remove API instead of array replacement. |
| F-03 | P2 | `server.ts:2843-2846` + route counts (3 GET / 19 POST / 7 other) | The one-file server convention holds and is legible, but 29 route handlers, LLM failover, single-flight cache and token-bucket rate limiting live in one 2,867-line file with no per-route unit-test surface. Risk is maintainability, not correctness. | Optional: extract route registration into a `routes/` table while keeping `server.ts` the single entry point; add one HTTP smoke over `/api/docs`. |

- F-01 concrete loss: `docParityRegistry.ts` pinned `arenaWager` odds to
  `clamp(0.80 + 0.70 × ratio, 1.40, 3.50)` and spectacle odds to
  `clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite, 1.60, 2.40)`
  (`doctrine/arena-breeding-gambling.md` ↔ `src/game/arenaWager.ts`), and slave appraisal to
  `60 + round(workRate / 5) + round(health / 5)` (`src/game/slaveEconomyEngine.ts`) — exact
  doc↔engine pins that now run in no test.

**What is already strong.** Strict TS everywhere (`tsconfig.json:14`), pure engines with zero
React under `src/game/` (175 non-test files), the CASES-table + parity-manifest gate that
catches renamed or gutted rows, software-GL detection that drops pixel ratio to 0.75 and
disables antialiasing (`ImperiumWorld3DView.tsx:1806,1818`), and the deterministic,
seat-gated Wave 200 engines (`imperatorCull`, `imperatorReplenish`, `imperiumPopulation`)
that stay pure-TS and unit-tested. Input is a single raycast-on-pointerdown with per-entity
pickables (`world-population-proof.mjs:95-97`) — clean, not a sprawl of ad-hoc handlers.

## Wave-2 task

### W2-PROG-201-01 — Restore the four doctrine-parity suites and the honest 320-file census

- **Goal:** Re-instate docs-are-gameplay enforcement and make the parity baseline match the
  real test count again, so the review gate stops certifying a suite that silently lost ~188 cases.
- **Files:** restore from `c6f037b` — `src/game/arenaDocParity.test.ts`,
  `src/game/docParityArena.test.ts`, `src/game/docParityCivic.test.ts`,
  `src/game/docParityWorld.test.ts`, `src/game/docParityRegistry.ts`; refresh
  `scripts/test-parity-manifest.json` back to `files:320 / registeredCases:3391 /
  assertCallsRaw:32685`; correct the Wave 200 gate-receipt numbers in
  `docs/gamedev-team/wave-200/00-synthesis.md` and `lead-report.md` only if the lead asks.
- **Acceptance:**
  `./node_modules/.bin/tsx --test src/game/arenaDocParity.test.ts src/game/docParityArena.test.ts
  src/game/docParityCivic.test.ts src/game/docParityWorld.test.ts` exit 0; `npm test` reports
  320 pass / 0 fail; `npm run --silent test:parity` → `files=320 … problems=0` + `PARITY OK`;
  `npm run lint` exit 0; `git diff --check` exit 0.
- **Out of scope:** re-verifying each doctrine doc line against game text, adding new suites,
  the browser/E2E proofs, and any change to app source or assets.
- **Runner-up:** if the lead decides doc-parity is intentionally retired, W2-PROG-201-02 —
  delete the now-orphaned `docParityRegistry` import path and update the Wave 200 gate
  receipt to 316, so the committed record stops asserting 320.

## Confidence

- **High** for the architecture and gate facts: all checks I ran (`tsc`, one focused test,
  `test-parity`, `git ls-tree`/`git show`) are executed, not narrated, and they agree on the
  316-file drift and the 320→316 manifest re-baseline.
- **Medium** for perf: I read the renderer/input/loop code and the software-GL downgrade,
  but I took no frame-time, draw-call or memory measurement.
- **Unverified:** no browser/E2E run, no `npm run build`, no full `npm test` fleet run (one
  file only), no `read_image`/screenshot or GLB visual inspection. The "highres cast 51" and
  "population 26 entities (21 citizens / 4 authorities / 1 hologram)" figures are from the
  Wave 200 `lead-report.md`, not re-run here. Whether the four deleted suites still pass
  against the current doctrine text is unverified until the restore is attempted.
- Only file written is this report. No app/tests/git changes.