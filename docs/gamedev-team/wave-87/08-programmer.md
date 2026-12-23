# Wave 87 — Programmer Review

## Verdict

**Conditional pass — a sound architecture with one field breaking its own optimisation contract.**

- `computeStructuralSceneKey` promises to hash only structural 3D inputs (its comment at `src/components/world3d/worldSimulators.ts:118-122`: "the WebGL scene never rebuilds on campaign ticks").
- It still hashes `rivalFactions[].influence` at `worldSimulators.ts:140`, and `advanceGlobalCycle` adds +3 to that number every cycle (`src/game/strategyEngine.ts:4470-4473`).
- A one-off tsx computation confirmed the key changes after one cycle and returns to equality only when influence is reverted — so **every Advance Cycle disposes and rebuilds the dynamic cast** (≈20 articulated rigs, labels, high-res clones): the exact churn the key exists to prevent.
- **No P0 found.** The one measurable improvement with the best payoff is a one-field structural-key fix (P-01, Wave-2 task).
- Second truth: the "perf budget" has no budget — `tests/e2e/world-perf-budget.mjs:128-147` asserts only finite/positive counters, and nothing runs it in a suite (`package.json:6-15`).
- Only recorded draw-call numbers are Wave 8's (overview 5,792 calls / 324,593 tris against a ≤4,500 target); no later measurement exists, so today's truth is unmeasured.
- The other structural wins are real and should be protected: click-only raycast, capped pixel ratio, software-GL fallback, 1 s-throttled telemetry, complete teardown, pure simulator module, debounced autosave.

## Evidence inspected

Source files (`wc -l` counts from this session):

- `src/components/ImperiumWorld3DView.tsx` — 9,669 lines; read ranges 1526–1640, 6582–7107, 7202–7294, 7590–7714, 8195–8372.
- `src/components/CombatArena3D.tsx` — 7,275; perf reads 1978, 2032–2036, 2235–2314.
- `src/components/world3d/worldSimulators.ts` — 1,232 (structural key 118–174; software cooldown 73).
- `src/components/world3d/index.ts` — 37; `src/components/world3d/livingCast.ts` — 470.
- `src/components/scene3d/rigFactory.ts` — 2,475 (dispose plumbing 500–575; `buildArticulatedHumanoid` 1329; dispose result 1848).
- `src/game/strategyEngine.ts` — 4,619 (cycle 4447–4619); `src/game/world3dSimulation.test.ts` — 561 (key tests 41–94).
- `src/game/saveSystem.ts` — 2,017 (import 15, livingWorld normaliser 1156, theatre list 1581/1624).
- `src/App.tsx` — 5,219 (autosave 836–873; advance 994–1016; world mount 4115–4120).
- `tests/e2e/world-perf-budget.mjs` — 215 (assertions 128–147, landmark list 39, `SETTLE_MS` 1600); world E2E listing.

Docs: `docs/gamedev-team/README.md` (52), `LEARNINGS.md` (155, 164, Wave 84/86 tail), `wave-8/00-synthesis.md` (34–41), `docs/civic-art-direction.md`, `docs/civic-life-and-quarter.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`.

Commands actually run:

- `git log --oneline -20` — head `ba28d8e feat: add asylum systems, madchen operations, and expand combat arena features`.
- `wc -l` on the files above; `grep`/`sed`/read-tool source reads; `grep` for `data-world-draw-calls` in CombatArena3D (0 hits) and for `useEffect(` / `useState<|useRef<` in the view (8 / 23 lines).
- One `./node_modules/.bin/tsx -e` computation (not a test command) comparing `computeStructuralSceneKey` on `createInitialCampaign` before and after one `advanceGlobalCycle`.
- Result: `changed: true`; rival influence 78,70,64,68 → 81,73,67,71; after reverting only influence, `still changed: false`. Counts: rivals 4, agents 21 (view renders `slice(0,7)` → 7), heirs 0, slaves 0, remains 0.

Not run, per the brief: `npm test`, `npm run lint`, `npm run build`, any E2E or browser/GPU capture. No FPS or frame-time figure exists in the tree to read.

Coverage notes:

- Draw-call provenance: `wave-8/00-synthesis.md:34-41` and `LEARNINGS.md:155,164`; no later figures were found in `LEARNINGS.md`, `wave-19`, or `wave-74`.
- Suite membership: `run-e2e.mjs` pulls in tier1-4, overhaul-playthrough and living-arena; the world-perf script is standalone.
- Latest recorded suite size in `LEARNINGS.md`: 2,368 unit tests pass, 185 docs/parity/artwork checks — historic, not re-run today.
- Acceptance seams re-used below: `[data-testid="hud-advance-cycle-btn"]` (`tests/e2e/living-arena.e2e.mjs:833`); `world3dSimulation.test.ts:22` imports the key directly.
- No other agent's report was read; this seat's result is independent of seats 01–07 and 15.

## Findings

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| P-01 | P1 | `worldSimulators.ts:140` `${r.id}\|${r.disenfranchised ? 1 : 0}\|${r.leaderName}\|${r.stigmatizedSuffix}\|${r.influence}`; `strategyEngine.ts:4470-4473` `influence: clamp(f.influence + 3, 0, 100)`; gate `ImperiumWorld3DView.tsx:8366-8372`; measured `changed: true` | Press Advance Cycle once in the 3D world → key changes → `rebuildDynamicActors` (6595) → `disposeDynamicState` (6582–6593): ≈20 rigs disposed + re-cloned via `refreshLivingCast` (7035), though the doc comment (118–122) says ticks must never rebuild. Repeats forever. | Delete `r.influence` from `rivalsKey`; if «Rival · Inf N%» (6938) must stay live, keep a label handle and rewrite that texture in place. Add a key test (Wave-2). |
| P-02 | P1 | `tests/e2e/world-perf-budget.mjs:128-147` checks finite and >0 only; no `perf` script in `package.json:6-15`; `run-e2e.mjs` imports no world-perf-budget; `LEARNINGS.md:164` "a measured saving, not a met budget" | Any draw-call regression (even 10×) passes. The name promises a gate nobody enforces. Only numbers on record are Wave 8: overview 5,792 calls / 324,593 tris vs target ≤4,500; offices 4,001; Nocturne 5,093; Marble 3,279; arena 1,255; Chancery 1,034. | Freeze per-landmark ceilings from a fresh capture, fail with measured-vs-limit, add an `npm run perf:world` entry (Runner-up, below). |
| P-03 | P2 | `livingCast.ts:163-164` "SkeletonUtils shares GPU geometry", clone 282; `rigFactory.ts:545-571` disposes every material/geometry under the root; `ImperiumWorld3DView.tsx:6586` rig.dispose + `:7035,7054` reattach; `livingCast.ts:250-261` library dispose covers geometry only (no materials) | Each rebuild disposes the *shared* high-res geometries/materials the library still holds, so the next frame must re-upload/recompile; the library itself also leaks materials at teardown. Source semantics are unambiguous; GPU cost is unmeasured. | Treat attached high-res clones as borrowed: skip `userData.hires_cast_override` descendants in rig.dispose. Let the library own and dispose both geometry and material. |
| P-04 | P2 | `ImperiumWorld3DView.tsx:7622-7629` wraps `renderer.render` in `performance.now()` and keeps only `lastRenderDuration` — exposed nowhere; `7597-7620` publishes counters only; hardware loop is unthrottled rAF (`7686-7688`) | No way to know whether a 16.6 ms frame fits; counter telemetry cannot see CPU sim or GPU time; `LEARNINGS.md:155` already caveats "counts only — no FPS". | Publish `data-world-frame-ms` (rAF-delta EMA) plus a sim-CPU ms, and gate it with P-02. |
| P-05 | P2 | `CombatArena3D.tsx:2254` `renderer.shadowMap.needsUpdate = true` every frame (autoUpdate false at 2036); 2252–2287 renders the scene twice via `renderer.render(scene, insetCamera)` 2277 when the arena-show PiP is live (hardware every frame; software every 3rd at 2267); zero `data-world-draw-calls` hits in the file | Arena show on a hardware GPU pays a shadow pass + a second full scene each frame, and no counter can prove it. | Add arena counters through the shared telemetry; refresh the shadow map every Nth frame; step the PiP at half rate. |
| P-06 | P2 | `ImperiumWorld3DView.tsx:1527-8363` one effect closes over the whole scene (2,837 lines; file 9,669); `world3dSimulation.test.ts:41-94` volatile list omits influence; no E2E or test mentions the structural key | The P-01 bug shipped because only the pure module was tested, not the cycle→key contract. Any edit costs high regression risk; no seam to test rebuild decisions. | Extract the rebuild decision into the pure module and test it (part of Wave-2). Later split the mount effect by concern. |
| P-07 | P2 | `.material =` swaps at 7434, 7448, 7475, 7491, 7503, 7529, 7544, 7556, 7571, 7588, 7802; cleanup 8306–8329 walks only currently attached objects; Wave-19 P-08 still unresolved | Every texture-pass swap orphaned the previous material (bounded per mount, repeated on every tab switch). GPU memory only grows. | Push replaced materials into a Set and dispose them in cleanup (or reuse one material instance). |
| P-08 | P2 | `App.tsx:4120` renders the view only when `theater === 'world3d'`; the mount effect (`1527-8363`) builds everything from scratch with no cache | Any tab switch away and back tears the whole world down and rebuilds: static city, materials, textures, cast. | Keep the view mounted and pause the loop when hidden, or state the remount cost explicitly as accepted. |

### Already strong — keep, do not regress

- The structural-key pattern itself is right (`worldSimulators.ts:118-122`) and the volatile-field matrix is explicitly tested (`world3dSimulation.test.ts:41-94`) — the fix is to complete it, not replace it.
- Picking is click-only: `intersectObjects(runtime.pickableObjects, true)` on pointerdown/dblclick (7246, 7259), 5-pixel drag guard (7241–7243), no pointermove raycast — cost scales with clicks, not frames.
- Software-GL adaptive quality: pixel ratio 0.75 vs a capped 2 (`1550`), antialias/shadow off (`1538,1555`), viewport-throttle cooldown (`worldSimulators.ts:73`), throttled frame scheduling (7686–7700).
- Telemetry is time-boxed to 1 s (`7597-7620`, 8209) and published as `data-world-*` attrs.
- Teardown is unusually complete and ordered (`8229-8362`: listeners, timers, controls, dynamic state, static rigs, scene materials/geometries, env target, PMREM, renderer).
- Simulator layer is pure and 1,232 lines; `world3d/index.ts` is a 37-line barrel; type-only imports — the right test seam.
- Autosave is debounced 700 ms (`App.tsx:850`) with a pagehide flush (861–873).
- Outline LOD already delivered a measured 22.9 % call cut in Wave 8 — the mechanism is proven.

### Finding notes (exact lines / repro details)

**P-01 — the structural key hashes rival influence.**

- `worldSimulators.ts:137-142` builds `rivalsKey`; line 140 ends with `|${r.influence}`.
- `strategyEngine.ts:4470-4473` returns `{ ...f, influence: clamp(f.influence + 3, 0, 100) }` for every non-disenfranchised, non-stigmatised rival; line 4493 assigns `rivalFactions: nextFactions`.
- No other field in the key changes across the cycle (heirs are aged but not keyed by age).
- Repro (measured, one-off tsx): compare the key before/after one `advanceGlobalCycle` → `changed: true`; set only influence back to the four base numbers → `still changed: false`.
- UI path: the HUD Advance Cycle button -> `onAdvanceCycle` (4115) -> effect 8366-8372 -> mismatch -> rebuild.
- Influence is visible in the view only in the rival label text at 6938 (``Rival · Inf ${rival.influence}%``); disenfranchised already drives cloak colour (6912–6928).

**P-02 — "budget" with no floor or ceiling.**

- The assert block 128–147 accepts any finite positive draw calls/triangles/geometries/textures; it never compares to a target.
- Script is standalone (`node tests/e2e/world-perf-budget.mjs`, optional `SWIFTSHADER=1`, `CIVIC_E2E_BUILD=1`), not imported by `run-e2e.mjs`, no npm script.
- Repro: inflate any mesh count → the script still passes.

**P-03 — borrowed high-res resources.**

- The library's own comment (136–137) says SkeletonUtils clones share GPU geometry; `SkeletonUtils.clone` is at 282.
- `rigFactory.ts` dispose (545–571) traverses the whole rig root, so after `attachHighResClone` the clone is inside that root.
- `HighResCastLibrary.dispose` (250–261) disposes model geometries only and leaves materials.
- Reading is not a measurement: a GPU run (devtools memory or renderer.info) is needed to size this.

**P-04 / P-05 — what the counters do and do not show.**

- `lastRenderDuration` (~7622-7629) is a CPU-submit measure and is never turned into an attribute.
- Arena: shadow map forced (`needsUpdate = true` 2254) although `autoUpdate=false` (2036); PiP render (2277) re-renders the same scene/camera with scissor, only when the show is active and `container ≥ 600×240`.
- No arena counter exists (grep 0) → candidate for the Runner-up.
- Wave 8's reported method: `world-perf-budget.mjs` after `renderFrame` sets throttled sensors; numbers are counts only, no FPS/memory claim (`LEARNINGS.md:155`).

**P-06 — size, seam, tests.**

- `ImperiumWorld3DView.tsx` is 9,669 lines; the mount effect 1527–8363; 8 `useEffect(` call sites; 23 lines of typed `useState<`/`useRef<`.
- `worldEntities` useMemo spans 871–1406 (~535 lines) and recomputes on any campaign change.
- No test in `world3dSimulation.test.ts` advances the cycle and asserts a stable key.
- Suggested seam: move the key-equality decision into the pure module, then test the cycle once.

**P-07 — old material references.**

- 12 `.material = ` assignments listed in the table; cleanup traversal (8306–8329) only reaches objects currently in the scene.
- Dispose ordering: dynamic rigs first, then static, then the scene traverse; replaced materials are not retained anywhere (no capture found via grep).

**P-08 — remount cost.**

- `App.tsx:4120`: the view is conditional on `theater === 'world3d'`; leaving the theatre unmounts it.
- The mount effect owns renderer, PMREM, scene, all THREE objects; none are cached across mounts.

## Wave-2 task

### W2-PROGRAMMER-01 — Make the structural scene key actually structural (one Advance Cycle, zero cast rebuilds)

- **Goal:** advancing one Imperium Cycle in the 3D world must not rebuild the dynamic cast. `computeStructuralSceneKey` stops hashing rival `influence`; if the «Rival · Inf N%» label must show the new value, update that one label texture in place rather than rebuilding the actor.
- **Files:**
  - `src/components/world3d/worldSimulators.ts` — drop `r.influence` from `rivalsKey`.
  - `src/components/ImperiumWorld3DView.tsx` — add a monotonically increasing `data-world-dynamic-rebuilds` attribute (increment in `rebuildDynamicActors` after success) and the in-place rival-label update.
  - `src/game/world3dSimulation.test.ts` — new cases.
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/world3dSimulation.test.ts` passes and contains two new named cases: mutating only `rivalFactions[0].influence` leaves `computeStructuralSceneKey` equal; running one `advanceGlobalCycle` on `createInitialCampaign` also leaves it equal (existing `disenfranchised` flip must still change it).
  2. `npm run lint` exits 0.
  3. In the 3D world, read `data-world-dynamic-rebuilds`, click `[data-testid="hud-advance-cycle-btn"]` (exists: `tests/e2e/living-arena.e2e.mjs:833` already clicks it), dismiss the cycle digest, wait — the attribute is unchanged. Extend `tests/e2e/world-perf-budget.mjs` (or a small new world E2E) to assert this after one cycle; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs` still exits 0.
  4. Draw-call counts before/after the cycle are equal for the `overview` landmark (they are already logged by the script); no new console errors.
- **Out of scope:** high-res resource ownership (P-03), draw-call ceilings and frame-time telemetry (P-02/P-04), arena rendering (P-05), any art or visual change.
- **Why this has the best payoff:** deleting one interpolation from one template string removes a per-cycle rebuild of the largest dynamic graph, is already numerically proven, and creates the first test tying campaign ticks to 3D rebuilds. No save-schema change, no new dependency.
- **Risk / rollback:** if the rival influence label must be live, the in-place texture rewrite is local to one label; the fallback is to rebuild that label only. Revert is the one deleted interpolation.
- **Runner-up / next:** W2-PROGRAMMER-02 — turn the "budget" into a gate: per-landmark maxima (from a fresh `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs`), fail with measured-vs-limit, register as `npm run perf:world`, and add a `data-world-frame-ms` EMA.

## Confidence

- **High:** P-01 (source plus the computed before/after key: the only new state from one `advanceGlobalCycle` that is in the key is influence); P-02, P-04, P-05 (direct source reads); P-06/P-08 (line counts and control flow).
- **Medium:** P-03 (three.js shared-resource semantics are stated in the file and rig.dispose walks the whole root, but no GPU run measured the re-upload); P-07 (read from code; consequences unmeasured).
- **Unverified:**
  - no `npm test`, `npm run lint`, build, E2E, or browser/GPU run was executed (18 concurrent seats; source reading only per the brief);
  - current draw calls, triangles and frame time are unknown — the latest recorded numbers are Wave 8 (5,792 calls / 324,593 tris; target ≤4,500 unmet);
  - the one-off tsx result is fresh-campaign-only, not an in-UI capture;
  - I did not read all 9,669 lines of `ImperiumWorld3DView.tsx`;
  - no other seat's report was consulted.
- **Overall:** medium-high — the headline finding is source-verified and numerically confirmed; the rest is static reading with the caveats above.
- Only file written is this report. No app/tests/git changes.
