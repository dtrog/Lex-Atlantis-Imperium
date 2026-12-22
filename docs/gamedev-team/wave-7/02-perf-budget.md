# Wave 7 — 02 Perf Budget: renderer draw-call & triangle telemetry

## Verdict

Measured, pass. `ImperiumWorld3DView.tsx` now publishes `renderer.info` on the world
container at most once per ~1 s (after `renderFrame()`, never per frame), and
`tests/e2e/world-perf-budget.mjs` boots the real production client, visits six
landmark cameras, waits >1.5 s after each jump, asserts the telemetry is numeric
non-zero and prints a table. **Baseline on the default GPU path: overview =
7,508 draw calls / 214,841 triangles; heaviest sampled landmark = overview on both
metrics (runner-up: nocturne 6,010 calls / 179,673 tris).** A single auxiliary
`SWIFTSHADER=1` run shows 4,041 calls at overview (outlines are skipped there),
which attributes roughly 3.5 k calls (~46 % of overview calls) to the ink-outline
`LineSegments` pass. No reduction was implemented; three proposals follow.

## What changed (only perf telemetry)

- `src/components/ImperiumWorld3DView.tsx:5608-5630` — additive telemetry block next
  to the render loop: `lastPerfPublishAt`, `WORLD_PERF_ATTRS` (the seven attribute
  names) and `const publishWorldPerfTelemetry = (nowMs: number) => { ... }`.
  It reads `renderer.info.render.calls`, `.triangles`, `.lines`, `.points` and
  `renderer.info.memory.geometries`, `.textures` and writes them on
  `containerRef.current` as `data-world-draw-calls`, `data-world-triangles`,
  `data-world-lines`, `data-world-points`, `data-world-geometries`,
  `data-world-textures`, `data-world-perf-at` (epoch-ms, `Math.round`).
- `src/components/ImperiumWorld3DView.tsx:5954-5958` — after `renderFrame()` in
  `animate`: `if (lastRenderEnd - lastPerfPublishAt >= 1000) { lastPerfPublishAt = lastRenderEnd; publishWorldPerfTelemetry(lastRenderEnd); }`.
  One `setAttribute` burst per ~1 s; nothing runs per frame except the subtraction.
- `src/components/ImperiumWorld3DView.tsx:5979` — unmount cleanup:
  `for (const attr of WORLD_PERF_ATTRS) container.removeAttribute(attr);`.
- `tests/e2e/world-perf-budget.mjs` — new focused E2E (contract in its header).
- `docs/screenshots/perf-budget-overview-live.png` — GPU overview screenshot
  (1440×900 full viewport) captured by the E2E; the E2E never lets a SwiftShader
  run overwrite it.
- **Not touched:** label LOD / `createLabelSprite` / label lines around the render
  call, texture code, other agents' files, guides. Line numbers above may shift by
  a few lines as the concurrent label-LOD edit lands; search for
  `publishWorldPerfTelemetry` and `WORLD_PERF_ATTRS` instead.

## Measurement protocol

- `driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' })`, open the 3D
  world, wait for `[data-testid="world3d-view"]`, `main canvas` ready and the
  landmark bar. Landmarks clicked: `world3d-landmark-{overview, offices,
  gladiators, nocturne, marble, chancery}`.
- For every landmark the test records the current `data-world-perf-at`, clicks the
  landmark, waits for a **new** `data-world-perf-at` (a publish that happened after
  the camera jump) and then sleeps until at least 1600 ms have elapsed since the
  click before reading the attributes.
- Assertions: `drawCalls`, `triangles`, `geometries`, `textures` finite and `> 0`;
  `lines`, `points` finite and `>= 0`; `perfAt` fresher than before the jump;
  canvas laid out ≥300×300.
- Script: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs`.

## Environment

| Item | Value |
| :--- | :--- |
| Renderer (UNMASKED_RENDERER_WEBGL) | `ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)` |
| Vendor / WebGL | `Google Inc. (Apple)` / `WebGL 2.0 (OpenGL ES 3.0 Chromium)` |
| Browser | HeadlessChrome/159.0.0.0, macOS 10_15_7, viewport 1440×900, DPR 1 |
| Canvas | CSS 1147×720, drawing buffer 1147×720 (GPU; DPR 1), 1147×720 CSS / 860×540 buffer on SwiftShader (`setPixelRatio(0.75)`, `ImperiumWorld3DView.tsx:1171`) |
| SwiftShader renderer string | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)` |
| `renderer.info` semantics | `autoReset` default, so numbers describe the last `renderFrame()` only; `lines` counts line *segments* (three.js `WebGLInfo.update`: `gl.LINES` → `count / 2`) |

Note: the shared CDP driver forces a 1440×900 metrics override
(`tests/e2e/cdp-client.mjs:276`), so this run measured viewport 1440×900, not the
1440×1120 mentioned in the task text. Canvas 1147×720 matches the 80 vh of 900.

## Measured table — default GPU (required proof)

`renderer.info` sampled once per ~1 s after `renderFrame()`, read ≥1.6 s after each
landmark jump. Second GPU run after the final `npm run build` (exit 0):

| landmark | drawCalls | triangles | geometries | textures | lines (segments) | points |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| overview | **7508** | **214841** | 7557 | 37 | 117582 | 300 |
| offices | 4790 | 148722 | 7557 | 42 | 74204 | 300 |
| gladiators | 1357 | 51772 | 7558 | 43 | 22601 | 300 |
| nocturne | 6010 | 179673 | 7558 | 44 | 88942 | 300 |
| marble | 3062 | 100950 | 7558 | 45 | 52848 | 300 |
| chancery | 1994 | 49578 | 7558 | 45 | 30202 | 300 |

First GPU run (before the final rebuild) agreed exactly on overview / marble /
chancery and differed by ≤0.1 % elsewhere: offices 4793 / 149170, gladiators
1355 / 51736, nocturne 6012 / 179753. That rebuild picked up the concurrent
label-LOD edit, so the small non-overview deltas may be labels or live actors
(gladiator fight phase, crowd, VFX), not telemetry.

## Auxiliary table — SwiftShader (`SWIFTSHADER=1`, same telemetry code, exit 0)

Auxiliary only — the GPU table above is the required proof. This run used the
same source telemetry but the build from before the final label-LOD rebuild.

| landmark | drawCalls | triangles | geometries | textures | lines | points |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| overview | 4041 | 203185 | 4025 | 34 | 3386 | 90 |
| offices | 2618 | 141522 | 4025 | 39 | 532 | 90 |
| gladiators | 760 | 48846 | 4025 | 40 | 24 | 90 |
| nocturne | 3297 | 171101 | 4025 | 41 | 494 | 90 |
| marble | 1652 | 93060 | 4025 | 42 | 2052 | 90 |
| chancery | 1009 | 49258 | 4025 | 42 | 36 | 90 |

## Budget statement

- **Measured baseline (Apple M1, ANGLE Metal, 1440×900 viewport, 1147×720 canvas):**
  overview = **7,508 draw calls / 214,841 triangles / 7,557 geometries / 37 textures**;
  the heaviest sampled landmark is **overview** (runner-up nocturne: 6,010 calls /
  179,673 triangles). Lowest sampled: chancery (1,994 calls / 49,578 tris).
- **Proposed regression statement (not yet enforced in CI):** any landmark must
  stay at or below the measured baseline above, and a future reduction wave should
  target overview ≤ 4,500 draw calls (≈ −40 %) via the outline pass without
  regressing the ink-woodcut read. This target is a proposal, not a measurement.

## Interpretation

- **Outlines roughly double mesh draw calls.** `addInkOutline`
  (`src/components/ImperiumWorld3DView.tsx:1391-1402`) creates a
  `THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 26), inkOutlineMaterial)`
  child for every mesh and returns early on software GL
  (`if (isSoftwareGl) return;` line 1392). GPU overview = 7,508 calls vs
  SwiftShader overview = 4,041 calls → **≈3,467 calls (46.2 % of GPU overview calls)**
  are attributable to the ink-outline pass, with the caveat below. Line segments
  drop from 117,582 (GPU) to 3,386 (SW) at overview.
- **Geometries are near 1:1 with draw calls.** `geometries` is 7,557–7,558 at
  every sampled camera (scene-wide GPU memory counter) while overview draws only
  7,508 calls; the GPU scene holds 7,557 geometries vs 4,025 under SwiftShader
  (≈3,532 extra `EdgesGeometry` objects from `addInkOutline`). Static meshes are
  mostly unshared, unmerged individual geometries.
- **Triangles are modest; draw-call and line-segment count is the cost.**
  Overview's 214,841 triangles are fine for the M1 GPU, but 7,508 calls plus
  117,582 line segments per frame is where CPU submit cost lives.
- **Textures grow with nearby districts:** 37 at overview → 45 at marble/chancery
  as landmark GLBs/textures stream in. Points stay constant at 300 (GPU) / 90 (SW).

## Reduction proposals (NOT implemented — for a follow-up wave)

1. **Outline distance LOD / overview cull.** Gate the ink-outline
   `LineSegments` visibility (`addInkOutline`, `ImperiumWorld3DView.tsx:1391-1402`)
   on camera distance: keep outlines for hero/close-up objects, hide or merge them
   at the overview / far districts. Evidence: GPU 7,508 calls / 117,582 line
   segments vs SwiftShader 4,041 / 3,386 with outlines skipped → **up to ≈3.5 k
   draw calls and ≈114 k line segments recoverable at overview**, less at close
   landmarks (gladiators is already only 1,357 calls). Risk: the overview's
   ink-woodcut silhouette read is a deliberate art choice; require before/after
   screenshots and art-director sign-off. Outlines must not be removed from
   close-up hero objects.
2. **Merge static district geometry per material / share repeated prop
   geometries.** Use `BufferGeometryUtils.mergeGeometries` on non-interactive
   static meshes (civic quarter, buildings, colonnades, window bars) at load/build
   time, or `InstancedMesh` for repeated columns/arches/plaques. Evidence:
   7,557 geometries for 7,508 overview calls, 7,558 geometries scene-wide at every
   camera → merging N decorative meshes into one material batch removes ~N−1
   draw calls and ~N−1 geometry registrations. Risk: raycaster picking for the
   dossier relies on individual meshes (`entity_*`), so merge only decorative
   meshes or add invisible pick proxies. Needs a pilot on one district measured
   with this telemetry before/after.
3. **Cheaper ink-line geometry & a per-pass attribution counter.** (a) Coalesce
   each static district's outline positions into one `LineSegments` per district
   (or raise the 26° `EdgesGeometry` threshold / drop outlines on sub-pixel props)
   to cut both outline draw calls and the 117,582 line segments at overview;
   (b) in the same follow-up, add a temporary per-pass counter (mesh vs
   LineSegments vs Sprite vs Points) so the ≈3.5 k outline estimate becomes an
   exact attribution instead of the GPU-vs-SW delta. Risk: fewer crease lines
   reduces the woodcut detail; measure visual diff per landmark.

## Honest limits

- `renderer.info` is point-sampled once per ~1 s and read once per landmark after
  ≥1.6 s — not a max/percentile over time; a worst frame between publishes is not
  captured.
- Counts only — **no frame time / FPS / GPU memory bytes** were measured. These
  numbers do not prove a frame-rate target.
- The GPU-vs-SwiftShader delta is an attribution **estimate**: the software path
  also changes pixel ratio (0.75), ocean segments (`isSoftwareGl ? 20 : 48`,
  line ~1408) and other software-only branches, so ≈3,467 outline calls is not an
  exact per-object count.
- `memory.geometries` / `memory.textures` are three.js resource counters, not
  bytes.
- Run-to-run variance exists (see two GPU runs above: ≤0.1 % on three landmarks),
  driven by live actors, async landmark GLB/texture loads and the concurrent
  label-LOD edit; the table is one snapshot per landmark.
- One machine only (Apple M1, macOS, HeadlessChrome 159); no Windows/Linux,
  mobile, or low-end GPU measurements. Asylum was not sampled — the run is kept
  under ~30 s because macOS BTM force-quits headless Chrome around then.
- The SwiftShader run predates the final rebuild (same telemetry source, earlier
  dist) and is auxiliary; the required proof is the default GPU run.
- The E2E asserts numeric non-zero + freshness only; it does not fail on a budget
  threshold and is not wired into CI.

## Verification (all run in this session)

| Command | Result |
| :--- | :--- |
| `node --check tests/e2e/world-perf-budget.mjs` | pass |
| `npm run lint` (`tsc --noEmit`) | pass, no output |
| `./node_modules/.bin/tsx --test src/game/{artworkCatalog,bloodlineRegistry,chanceryStory,civicAtmosphere,nocturneStory,vettingSpeechOverlayUi,world3dOfficesUi,world3dSimulation}.test.ts` | 63 tests, 63 pass, 0 fail |
| `npm run build` | pass (vite, ~1.1–1.7 s; bundle contains `data-world-draw-calls`) |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs` | exit 0 (run twice; table above), screenshot written |
| `SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs` | exit 0 (auxiliary table) |
