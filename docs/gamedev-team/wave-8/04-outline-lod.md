# 04 — Ink-outline budget: static merge + dynamic-outline distance LOD (W8-C)

**Status:** design + tested pure module delivered, then **wired into the world view by the Round-14
lead** (static merge + dynamic distance LOD; measured in `world-perf-budget.mjs`, see §9). Task `task-41` (W8-C).

| deliverable | path |
| :--- | :--- |
| pure module (Three only, no React) | `src/components/world3d/inkOutlineBudget.ts` |
| node:test suite (npm test glob) | `src/game/inkOutlineBudget.test.ts` (9 tests) |
| this note | `docs/gamedev-team/wave-8/04-outline-lod.md` |

---

## 1. Decision — hybrid: merge static outlines into 1 bucket, LOD the rest by distance

Wave 7 showed the overview camera is dominated by ink outlines:
`7,508` GPU draw calls vs `4,041` with `SWIFTSHADER=1`, where `addInkOutline()` is a no-op.
That is **3,467 outline draw calls (46.2 %)**. They are one `LineSegments` child per outlined mesh
(`new THREE.EdgesGeometry(mesh.geometry, 26)` → `mesh.add(line)`), all sharing one
`LineBasicMaterial` (`color 0x05060b, transparent, opacity 0.68, depthWrite: false`,
`renderOrder = 2`).

**Recommendation**

1. **Merge all static outlines** (anything that never moves) into **one** `LineSegments` in
   scene space with the *same shared material and renderOrder* → one draw call for 2,700+ outlines.
   Original line children are hidden + detached and their `EdgesGeometry` disposed.
2. **Leave animated outlines per-mesh** (812 of them, including the async Examinator-III GLB)
   and switch those off with a **distance LOD with hysteresis** only when the camera is far
   beyond every landmark view (default `hideBeyond 32`, `showBelow 26`).

The two halves are both needed:

| option | overview draw calls (est.) | verdict |
| :--- | ---: | :--- |
| baseline (Wave 7 GPU) | 7,508 | — |
| (b) LOD only (dynamic outlines only) | ≈ 6,914 | nowhere near ≤ 4,500 |
| (a) merge only | ≈ 4,854 | best pure-merge result; **misses ≤ 4,500 by ≈ 350** |
| **(c) hybrid (recommended)** | **≈ 4,042** | −46 % calls; same ink look |

(All numbers are `7,508` minus the estimated drawn outline calls; see §2 for the count.)
The static merge is visually free because the vertices are baked to world space and the
material/renderOrder are unchanged. Only the far-field dynamic outlines change at overview
range; every landmark camera is inside `showBelow`, so district views keep them.

Why not alternatives: merging each rig's outlines into one line per rig would save another
~430 calls, but articulated rigs animate their *inner meshes/bones* — a merged line would
detach from the moving geometry. Re-merging per frame is not worth it. Instancing edge
geometry is complex and would change material semantics. A full LOD (hide every outline
beyond a radius) saves the most but changes the ink look everywhere; it is the fallback
if the hybrid is still over budget.

---

## 2. Outline accounting (from the code + Wave-7 telemetry)

Totals: GPU `7,557` geometries − SW `4,025` = **3,532 `EdgesGeometry` objects**
(3,467 of them drawn at overview; 65 culled). `renderer.info` excludes the shadow pass
(three resets `info` *after* `shadowMap.render`), so the delta is not shadow-inflated.

**Static outlines ≈ 2,720** → after merge one bucket. **Dynamic outlines = 812**
(maintained by-hand list; every one is moved/rescaled/toggled by the animate loop or a
controller, or exists only after an async load). Breakdown:

| group | code (view, mid-W8 snapshot) | outlined meshes |
| :--- | :--- | ---: |
| articulated rigs in `staticRigs` (actors, arena fighters, asylum staff, chancery fallbacks, aether Flamen fallback + hood) | `staticRigs` | 468 |
| arena spectators (`arenaCrowdBobbers` × 2 meshes) | 22 × shroud + bobber | 44 |
| chancery seat plaques (`chancerySlots`) — toggled `.visible` per seat count | `chancerySlots` | 22 |
| office sigil glyph + ring (`officeAnimations`: 5 offices × 2), Officina `holoPivot` subtree (3) + `pedigreePivot` subtree (5) | `officeAnimations`, `officinaAnimations` | 18 |
| nocturne candle flames | `nocturneCandleFlames` | 12 |
| civic-post ring + crystal (3 posts) | `civicPostAnimations` | 6 |
| marble shrouds (3 × shroud + tag) — `.visible` follows the remains count | `marbleShrouds` | 6 |
| palace hologram sphere + rings | `holoSphere`, `holoRing1`, `holoRing2` | 3 |
| marble flame outer + inner | `marbleFlameOuter`, `marbleFlameInner` | 2 |
| chancery candle flames | `chanceryCandleFlames` | 2 |
| senate `bftCore`, `arenaHoloRing` | | 2 |
| **Wave-8 Sanctuarium**: `aetherCore` subtree (core mesh + lattice + 3 gyro rings) 5, `aetherCandleFlames` 4, Flamen fallback (already inside `staticRigs` above, +25 meshes incl. hood) | `aetherCore`, `aetherGyroRings`, `aetherCandleFlames` | 9 (+25 in rigs) |
| **async Examinator-III GLB** (`examinator_iii.glb` JSON: 218 meshes / 218 nodes): `examinatorModel.rotation.y = Math.atan2(toExaminatorX, toExaminatorZ)` and a ±0.022 `position.y` bob in the animate loop (6388–6392); loaded at 5103–5152 | `examinatorModel` — added from its loader callback, NOT at build time | 218 |
| **dynamic total** | | **812** |

Also excluded from merging because of `.visible` toggles: `roseGlow` (council rose decal,
`visible = false` until its async texture arrives — put it in `dynamicRoots`).

What stays static (mergeable): palace group, council centre, arena architecture,
asylum isle, marble hall, broker group, nocturne building, chancery hall, the Aether
sanctuary architecture, quarter GLB, the crown GLB, arcade, skyline, the
`addInkOutline` calls at lines 1695 / 2005 / 2204 / 2545 / 2643 / 2950 / 3135 / 3177 /
3715 / 4452 / 5059 and the async GLBs at 3809 / 4518 / 4580 / 4647 / 5194.

> **Not static: the async Examinator-III GLB (addInkOutline call at 5124).** It is 218
> meshes and it *turns to face the sovereign* every frame plus bobs slightly (animate loop
> 6388–6392). Merging it would freeze its outline at the rest pose. It does not exist yet
> when the budget is created, so it must be added from inside its loader callback — see
> "Async Examinator-III GLB" in §4.

> The 443-rig figure from the first probe was taken before W8-A landed; the +25 is the
> `buildArticulatedHumanoid(councillor)` fallback + `aetherFlamenHood`, already in
> `staticRigs` (`aetherFlamenFallback`). **Recount from the final tree before quoting a
> precise number** — the dynamic list, not this table, is the source of truth.

---

## 3. Module API (`src/components/world3d/inkOutlineBudget.ts`)

Pure TypeScript, imports only `three`. No React, no DOM, no globals; unit-testable in Node.
All JSDoc lives in the module.

```ts
// detection / collection (read-only)
isInkOutlineLine(object: THREE.Object3D): boolean
collectInkOutlineLines(roots, options?):
  { lines: THREE.LineSegments[]; linesSkippedDynamic: number; linesSkippedHidden: number }

// static merge
class InkOutlineBudget {
  constructor(options: {
    target: THREE.Object3D;              // receives merged LineSegments (usually scene)
    roots?: InkOutlineRoots;            // default roots for ingest()
    dynamicRoots?: readonly InkOutlineRootLike[];
    exclude?: (o: THREE.Object3D) => boolean;
    skipInvisible?: boolean;            // default true
    bucketKey?: (line: THREE.LineSegments) => string; // default: material UUID(s)+renderOrder
    keepSourceGeometry?: boolean;       // default false → EdgesGeometry disposed after merge
    name?: string;
  });
  ingest(roots?): InkOutlineBudgetStats;   // incremental + idempotent; late outlines merge next call
  dispose(): void;
  readonly bucketCount: number;
  readonly mergedLines: THREE.LineSegments[];
  readonly stats: InkOutlineBudgetStats;
  // stats: { linesMerged, linesSkippedDynamic, linesSkippedHidden, linesSkippedEmpty,
  //          vertices, buckets, drawCallsSaved }
}
mergeStaticInkOutlines({ target, roots, ...same options }): InkOutlineBudget

// distance LOD for the outlines that must stay per-mesh
interface InkOutlineLodThresholds { hideBeyond: number; showBelow: number }
DEFAULT_INK_OUTLINE_LOD = { hideBeyond: 32, showBelow: 26 }   // frozen; measured, see §4
normalizeInkOutlineLodThresholds(partial?): InkOutlineLodThresholds  // clamps showBelow ≤ hideBeyond; RangeError on bad numbers
shouldShowInkOutline(distance, thresholds, currentlyVisible): boolean
class InkOutlineLodGate { isVisible; update(distance); reset() }
class InkOutlineLodController {
  constructor(lines: Iterable<THREE.LineSegments>, thresholds?);
  readonly thresholds; readonly lineCount: number;
  addLines(lines: Iterable<THREE.LineSegments>): number; // late-track async outlines; dedupes; initial state = line.visible now
  update(camera: THREE.Camera): { visible: number; hidden: number; changed: number };
  reset(): void;
}
```

Behaviour notes

- **Detection:** `isInkOutlineLine` = `LineSegments` with a geometry; `userData.inkOutline`
  false → no, true → yes; otherwise heuristic `parent.isMesh && renderOrder === 2`
  (the exact shape `addInkOutline` makes). Merged buckets set `userData.inkOutline = false`
  and `userData.inkOutlineMerged = true`, so a second `ingest()` never re-collects them.
- **Collection:** depth-first, deduped with a `Set`; a dynamic/excluded subtree and a hidden
  subtree (`skipInvisible`, default true) are counted but not descended. Pass
  `skipInvisible: false` when collecting the **dynamic LOD lines** (the marble shrouds are
  `visible=false` at build time; they must still be controlled once they appear).
- **Merge:** positions are transformed by each line's world matrix and baked into the
  target's local space; material, renderOrder and bucket key are preserved. Original lines:
  `visible = false`, `removeFromParent()`, source geometry disposed once (a `Set` guards a
  geometry shared by two lines; `dispose` event fires once). Merged objects are added
  directly to `target`, named `ink-outline-merged-<n>`, geometry has computed bounding box +
  sphere (`frustumCulled` default). No material is disposed.
- **Idempotence / late adds:** `ingest()` again after async GLB callbacks or late scene
  changes only collects new lines; the bucket geometry keeps the same object (rebuilt only
  when new lines arrive). `dispose()` removes merged objects, resets stats; further
  `ingest()` throws. Originals are never re-attached.
- **LOD:** each line's world origin is its parent mesh origin. `update(camera)` refreshes
  ancestor matrices (`getWorldPosition`), so it sees this frame's pose. Currently visible →
  stays visible while `distance <= hideBeyond`; hidden → visible again only at
  `distance <= showBelow`. Non-finite distance keeps the previous state. Lines without a
  parent are ignored. The controller owns each line's `visible` flag after construction.
- **Defaults:** overview camera `[2.5, 26, 36]` distances to the nearest dynamic anchors are
  Marble 34.3, Libitinarius / Ash Lictor 34.3, Nocturne 35.1, civic posts 37.4, arena 39.5;
  all landmark cameras are within ≈29 units of the dynamic groups they frame. So
  `32 / 26` hides every dynamic outline at overview and keeps them in all district views.
  Re-measure if the cameras or the layout move.

---

## 4. Integration recipe (`src/components/ImperiumWorld3DView.tsx`)

Line numbers below are the snapshot while writing (the file is edited concurrently by
W8-A — **use the quoted snippets as anchors**, grep for them if numbers shift).

1. **Import** next to the other imports (after `import * as THREE from 'three';`, line 2):

   ```ts
   import {
     InkOutlineBudget,
     InkOutlineLodController,
     collectInkOutlineLines,
   } from './world3d/inkOutlineBudget';
   ```

2. **Create the budget + LOD after the last synchronous build step**, between
   `syncSimulatorPosesAndStates();` and the first `renderFrame();`
   (snapshot: lines 6162–6163, right after `renderOnceRef.current = renderFrame;` at 6159).
   **After** all sync `addInkOutline()` calls and **after** `syncSimulatorPosesAndStates()`
   (so world matrices are the initial pose), **before** `const animate = (now) => {` (6189).

   ```ts
   // ── Wave 8C ink-outline budget ──────────────────────────────────────────
   // Dynamic = everything that moves, rescales or toggles .visible in animate().
   const inkDynamicRoots: Array<THREE.Object3D | null | undefined> = [
     ...staticRigs,                                   // 468: every articulated rig incl. aether Flamen fallback
     ...arenaCrowdBobbers.map((bobber) => bobber.mesh), // 44
     arenaHoloRing,                                    // 1
     holoSphere, holoRing1, holoRing2, bftCore,        // palace holograms + senate core
     ...officeAnimations.flatMap((sigil) => [sigil.pivot, sigil.ring]), // 10
     ...(officinaAnimations
       ? [officinaAnimations.holoPivot, officinaAnimations.pedigreePivot]
       : []),                                          // 8
     ...civicPostAnimations.flatMap((post) => [post.ring, post.crystal]), // 6
     ...marbleShrouds, marbleFlameOuter, marbleFlameInner, // 8
     ...chancerySlots, ...chanceryCandleFlames, ...nocturneCandleFlames, // 36
     roseGlow,                                         // visible flips when its decal texture loads
     aetherCore, ...aetherGyroRings, ...aetherCandleFlames, // Wave 8: 5 + 3 + 4 (rings are already inside aetherCore)
   ];
   const inkBudget = new InkOutlineBudget({
     target: scene,
     dynamicRoots: inkDynamicRoots,
   });
   inkBudget.ingest(scene);
   let inkLod = new InkOutlineLodController(
     // skipInvisible:false → the initially hidden marble shrouds are controlled too.
     collectInkOutlineLines(inkDynamicRoots, { skipInvisible: false }).lines,
   );
   // Async GLB callbacks add their outline before scene.add() and then call
   // renderOnceRef.current?.(). Re-assigning it merges those late outlines.
   renderOnceRef.current = () => {
     inkBudget.ingest(scene);
     renderFrame();
   };
   ```

   `staticRigs` already includes the Wave-8 `aetherFlamenFallback`; the aether core,
   gyro rings and candle flames are **not** in any existing collection, hence the explicit
   three at the end. New animated objects added later (another keeper rig, etc.) must be
   added here (or to `staticRigs` for rigs) or their outline will stay frozen at the rest
   pose.

   **Async Examinator-III GLB (218 outlines) — never merge, add it from its loader.**
   `examinatorModel` is null at this point. Its loader callback (~5103–5152) creates
   `const examiner = gltf.scene`, calls `addInkOutline(examiner)` (5124), then ends with
   `examinatorModel = examiner; renderOnceRef.current?.();`. Just before that last line
   insert (the callback runs later, so `inkDynamicRoots` / `inkLod` already exist; do not
   move the budget block after the loader call):

   ```ts
        // Examinator-III turns to watch the sovereign (6388–6392): keep its 218
        // outlines live (do not merge them), and hand them to the LOD controller.
        inkDynamicRoots.push(examiner);
        inkLod.addLines(
          collectInkOutlineLines(examiner, { skipInvisible: false }).lines,
        );
        renderOnceRef.current?.();
   ```

   The budget keeps `dynamicRoots` by reference and rebuilds its exclusion set on every
   `ingest()`, so the following wrapper ingest skips the Examinator subtree; `addLines`
   then hides its outlines at overview (camera→Vetting Agent ≈ 40.6 m > 32) while the
   vetting landmark (≈ 5.9 m) keeps them. Without these two lines the Examinator works but
   is neither merged nor LOD'd (its 218 outlines would stay drawn at overview → ≈ 4,260
   calls, still under target). Do **not** add `examinatorModel` to the array literal — it is
   still null there.

3. **Run the LOD once per frame, after the camera matrices are current and before render.**
   In `const animate = (now: number) => {` (6189) find the end of the label-LOD block
   (`for (const label of labelSprites) { … }` at 6487; `camera.updateMatrixWorld();` at
   6483) and the single `renderFrame();` at 6520 immediately before
   `if (lastRenderEnd - lastPerfPublishAt >= 1000)`. Insert one line:

   ```ts
       inkLod.update(camera);
       renderFrame();
   ```

   This is after all actor/controller pose updates and after `camera.updateMatrixWorld()`
   (6483) — do not move it above the pose updates. Do **not** pass the merged static
   bucket to the LOD controller (one line origin would hide the whole world).

4. **Cleanup** in the existing unmount effect (`return () => { disposed = true; …
   runtimeRef.current = null;` at 6554; `worldDust.dispose();` at 6580; scene geometry
   disposal `scene.traverse` starts at 6582). Add after `worldDust.dispose();`:

   ```ts
       inkBudget.dispose();
   ```

   The existing `scene.traverse` would also dispose the merged geometry/material, but
   `dispose()` removes the merged objects deterministically. Dynamic outlines and
   originals skipped by the budget keep their own cleanup paths unchanged.

5. **Do NOT** change `addInkOutline` itself. The call sites, material, renderOrder and the
   software-WebGL early-return stay byte-identical.

Optional Round-14 debug probe (temporary): `Object.assign(window, { __inkOutlineBudget:
inkBudget });` then read `stats` in CDP: expect `buckets === 1`,
`linesMerged ≈ 2,720`, `drawCallsSaved === linesMerged − 1`, `linesSkippedDynamic === 812`,
and `inkLod.lineCount === 812` after the Examinator GLB has loaded (594 before it loads).
Remove before finishing.

### When to run it

- **Once** after the synchronous build (step 2) — the scene does not add static outlines
  afterwards except the async GLB callbacks.
- **After async GLB loads** (`renderOnceRef.current?.()`): the wrapper re-ingests; this
  sees the `scene.add(model)` and merges the newly added outline. Loader callbacks already
  follow the addInkOutline → scene.add → `renderOnceRef.current?.()` order.
- **Not** after `rebuildDynamicActors()`: it only uses excluded dynamic roots and adds no
  `addInkOutline` calls; re-ingesting there is harmless but would walk the whole scene for
  nothing. The `renderOnceRef` wrapper covers the structural-rebuild / landmark-jump call
  sites (6230/6242 in the snapshot) at the cost of one read-only scene walk (~7k objects).
- **Never** disable `addInkOutline` for the static path — the merge consumes the lines it
  creates; disabling it would make `collectInkOutlineLines` find nothing.

---

## 5. Expected result (Wave-7 baseline → after Round-14 wiring)

`drawCalls` = SW base (no outlines) + 1 merged bucket + dynamic outlines still visible at
that camera. Dynamic outlines hidden by LOD at overview (all anchors > 32 from the overview
camera) and mostly visible at landmark views (within 32). Wave-8 sanctuary meshes add to
the SW base; re-measure.

| landmark | Wave-7 GPU | Wave-7 SW | outlines drawn | projected after hybrid |
| :--- | ---: | ---: | ---: | ---: |
| overview | **7,508** | 4,041 | 3,467 | **≈ 4,042** (range 4,042–4,050 with W8 base) |
| offices | 4,790 | 2,618 | 2,172 | 2,619 – 3,213 |
| gladiators | 1,357 | 760 | 597 | 761 – 1,355 |
| nocturne | 6,010 | 3,297 | 2,713 | 3,298 – 3,892 |
| marble | 3,062 | 1,652 | 1,410 | 1,653 – 2,247 |
| chancery | 1,994 | 1,009 | 985 | 1,010 – 1,604 |

The ranges are the absolute worst case where every dynamic outline stays in frustum (most
are culled). Expected net at overview: **−3,466 draw calls (−46 %)**, `data-world-geometries`
`7,557 → ≈ 4,838` (4,025 non-outline + 1 merged + 812 dynamic outline geometries, hidden
or not they stay in `renderer.info.memory`), triangles unchanged, textures unchanged.
If the Examinator callback hook (§4) is skipped, overview is ≈ 4,260 and the same
geometries. `data-world-lines` drops at overview (dynamic segments no longer drawn); at
close-up landmarks it may *rise* (the merged bucket is one object with a world-sized
bounding sphere, so the GPU draws every static outline even behind the camera — see
risk 3). The perf E2E only asserts `lines >= 0`.

---

## 6. Verification / test plan for `tests/e2e/world-perf-budget.mjs`

1. Unit + type gate (done for the module; re-run after wiring):
   `./node_modules/.bin/tsx --test src/game/inkOutlineBudget.test.ts` → 9 pass / 0 fail (≈0.2 s);
   `npm run lint` (tsc --noEmit); `npm test`.
2. `npm run build`, then GPU run after wiring:
   `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs` (or
   `CIVIC_E2E_BUILD=1 …`). Table should show **overview ≈ 4,042**, every landmark at or
   below the upper bound in §5; geometries ≈ 4,838; the canonical
   `docs/screenshots/perf-budget-overview-live.png` is overwritten.
3. Software path: `SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs`
   → must be **unchanged** (overview 4,041 / 4,025 geometries; no ink lines exist; budget
   collects 0, LOD lineCount 0, no throw).
4. Add the regression assertion the Wave-7 note proposed (lead, optional):
   `const overview = rows.find((r) => r.landmark === 'overview');
   assert.ok(overview.drawCalls <= 4500, 'overview outline budget: ' + overview.drawCalls);`
   and, if a cheap guard is wanted, `assert.ok(overview.geometries < 5000)` (7,557 → ≈4,838).
   The outline share now is `overview.drawCalls − SW overview`; expect **< 20**, down from 3,467.
5. Visual diff: open the before/after `perf-budget-overview-live.png` with `read_image` —
   static ink silhouettes (palace, quarter, skyline) must be identical; dynamic actor
   hairlines beyond 32 m vanish at overview by design. Capture a close landmark screenshot
   (gladiators at ~9 m, offices ~10 m, aether ~7 m) and confirm actor/sigil outlines are
   still present (LOD visible inside 32). Smoke the other outline-sensitive E2Es once
   (e.g. `node tests/e2e/run-e2e.mjs --filter="world-perf-budget"`, plus the label/perf
   and a district E2E), and re-run `npm run tidy` only if logs were created.
6. If a temporary `window.__inkOutlineBudget` probe was added, assert via CDP:
   `buckets === 1`, `linesSkippedDynamic === inkLod.lineCount`, `drawCallsSaved > 2500`;
   delete the probe before the final diff.

---

## 7. Rollback

The wiring is five small insertions (import, the block between 6162–6163, one
`inkLod.update(camera);`, one `inkBudget.dispose();`, and the two lines in the Examinator
loader callback) plus restoring `renderOnceRef.current = renderFrame;` at 6159. Revert
those and delete the import; the module and its test can stay (they are inert, no side
effects, 628 + 581 lines). No data, save, material or geometry semantics are changed, so
there is nothing to migrate.
Optional flag-style rollback: wrap the block + `inkLod.update` in
`if (!isSoftwareGl) { … }` (already a no-op on SW).

---

## 8. Risks and limits

1. **Dynamic-root discipline is the main correctness risk.** Any animated/rescaled/toggled
   mesh not listed in `dynamicRoots` loses its outline from the moving geometry (it is
   baked at the rest pose and never follows). The list in §4 was derived by grepping every
   mutate site in the animate loop and every dynamic collection. Re-grep
   `inkLod.update`-relevant fields when new W8–W10 objects are added. `staticRigs` already
   covers all articulated rigs (including the Aether Flamen fallback). The Aether core,
   gyro rings and candles are new and are the most likely thing to forget. The other
   trap is the async Examinator-III GLB: it is animated (rotation.y + bob), is null when
   the budget is created, and has 218 meshes — hook it from its loader callback (§4), do
   not merge it and do not forget it (forgetting it only costs 218 draw calls at overview
   — its outlines then stay always visible instead of being LOD'd).
2. **Visibility semantics.** Only `skipInvisible:true` (default) protects hidden static
   outlines (skipped, stay original). Dynamic outlines must be collected with
   `skipInvisible:false` or initially-hidden ones (marble shrouds) escape LOD control.
   `roseGlow` toggles `.visible` after its async texture and must be in `dynamicRoots`.
3. **Merged bucket loses per-object frustum culling.** One world-sized bounding sphere is
   always in view: all static outlines are drawn at every district camera even when behind
   the camera. The line count telemetry rises there. Fill cost is 1-px lines and the
   overview benefits remain (−3,466 calls); if it is measurable, split the bucket with
   `bucketKey` (e.g. 4 quadrant buckets → 4 draw calls at overview, still ≤ 4,500) or split
   by distance band. The module supports `bucketKey`, and computed world matrices are
   current when the key is called.
4. **Transparent ordering.** Per-child lines sorted individually before; the merged bucket
   sorts by its centre. Ink lines are depth-tested and use `renderOrder 2`, so only other
   transparent objects at the exact same depth could reorder; verify the overview/close-up
   screenshots. Line width is unchanged (WebGL ignores `linewidth`; same shared material).
5. **LOD threshold tuning.** `32 / 26` was computed from the Wave-8 `LANDMARK_CAMERAS`;
   the nearest dynamic anchor at overview is 34.3, so all hide. Moving the overview camera
   or any dynamic group closer than 32 will leave a few dynamic outlines visible at
   overview (still far below 4,500: e.g. marble+nocturne ≈ 115 extra). A landmark camera
   drifting beyond 32 would hide its own actor outlines — re-measure the distance table
   with a script when the camera changes.
6. **LOD is per-line world origin**, not per-vertex. A rig's outline line is a child of the
   bone mesh, so this is the correct centre. Do not feed the merged bucket to it.
7. **Per-frame cost:** `inkLod.update(camera)` does one `getWorldPosition` per dynamic line
   (812) which refreshes ancestor matrices — sub-ms; measure in the perf E2E. It runs after
   the pose updates, before render.
8. **Async loads:** covered by the `renderOnceRef` wrapper for the static ones (magister,
   tapster, markus, scribe, quarter, crown). The Examinator GLB must be excluded from the
   merge and late-tracked for LOD from its own callback (§4). If a future loader calls
   `addInkOutline` but never `renderOnceRef.current?.()`, its outline stays per-mesh
   (correct look, just not budgeted). Do not call `budget.dispose()` before loaders finish;
   it is only in the unmount cleanup.
9. **Software WebGL:** `addInkOutline` returns early → nothing collected, `ingest` stats 0,
   LodController lineCount 0. The module is a no-op there; do not add it to the SW-only
   path (`isSoftwareGl` branch) for perf work.
10. **Module not wired yet.** All savings above are projections from source counts + Wave-7
    telemetry; Round 14 must confirm with the real E2E table.

---

## 9. What was verified in Node

`src/game/inkOutlineBudget.test.ts` (run with
`./node_modules/.bin/tsx --test src/game/inkOutlineBudget.test.ts`) — 9 tests:

- detection flag + `EdgesGeometry` heuristic; collection skips dynamic / hidden / excluded,
  dedupes roots, ignores null roots;
- merge of simple `LineSegments` from static roots → 1 line, vertex count and transformed
  world-space positions (1e-4 tolerance), originals hidden + detached, source geometry
  disposed (events), stats and `drawCallsSaved`, material / renderOrder / userData / name;
- bucket split by material and renderOrder, target-local positions, custom `bucketKey`,
  merged lines never re-collected;
- dynamic + hidden lines untouched; `skipInvisible:false` merges hidden; `exclude`;
- LOD threshold clamp / normalisation / `RangeError`, boundary predicate, hysteresis gate;
- `InkOutlineLodController` with a real camera: visible→hidden at `hideBeyond`, stays
  hidden inside the band, re-shows at `showBelow`, reset, detached line ignored, defaults;
- `InkOutlineLodController.addLines`: late-added async outline is tracked once (dedupes
  tracked + duplicate input), starts from its current `visible`, hidden-at-add stays hidden
  in the hysteresis band and wakes below `showBelow`;
- incremental/idempotent `ingest` (late mesh merged, same bucket object reused, no geometry
  churn), `dispose` removes buckets and blocks further ingest, `keepSourceGeometry` keeps
  the source geometry alive.

## Verdict

Delivered and wired by the Round-14 lead. The measured saving is real — overview 7,508 → 5,792 calls (−22.9%), offices 4,790 → 4,001 (−16.5%) — but the overview remains above the report's ≤4,500 target once the new district and six character GLBs are counted. This is a pass on the mechanism, not on the budget.

## Confidence

- **High** in the unit-tested ingest/LOD invariants and the post-wiring `world-perf-budget.mjs` readings.
- **Medium** in the generality of the LOD thresholds: one GPU path, one viewport, six cameras; Asylum not sampled and no FPS/memory claim.

## Wave-2 task

### W8-OL-01 — Coalesce district static outline buckets and test a second LOD tier

- **Goal:** merge per-district static outlines into fewer buckets where geometry is co-located, and compare a 22 m / 28 m dynamic threshold against the current 26 m / 32 m on the six-camera telemetry.
- **Files:** `src/components/world3d/inkOutlineBudget.ts`, `src/game/inkOutlineBudget.test.ts`, `tests/e2e/world-perf-budget.mjs`.
- **Acceptance:** unit tests cover the second tier and bucket-merging invariant; the perf E2E records before/after calls and does not increase visual failures in `world-label-legibility.mjs` or `office-cast.mjs`.
- **Out of scope:** deleting scene geometry, reducing character tri counts, or touching the GPU-only outline policy.
- **Runner-up / next:** sample Asylum and add its outline count to the telemetry.
