# Wave 1 — Programmer / Tech Lead Review

> **Seat:** Programmer / Tech Lead · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** can the 3D world carry the game technically, and what should Wave 2 fix first?
> **Snapshot:** working tree 22:57 CET; `src/components/ImperiumWorld3DView.tsx` sha256 `a99f6db6…` (3,643 lines, includes the uncommitted Asylum Isle work); `worldSimulators.ts` `6c83e0d2…`. Only this report was written.

## Verdict

**The engineering base is sound and the tiering works — but the first thirty seconds have a blocking input bug, and the hardware tier spends about a third of its draw calls on ink outlines.** Three things deserve the lead's attention before any refactor:

1. **WASD is dead exactly where the player starts.** At the vetting stage the in-world speech bubble is the only `role="dialog"` on the page, and the world's key handler treats *any* dialog as modal. Measured in headless Chrome: hold W for 500 ms → `Sovereign: IDLE`; remove the `role` attribute → hold W → `Sovereign: MOVE`. Click-to-walk works, so the bug hides. No test catches it because the existing WASD E2Es boot at `hegemon`, where vetting is auto-completed and the bubble never renders. **Fix this in Wave 2 (P-01).**
2. **2,873 draw calls/frame on the hardware tier, 835 of them line-mode draws from `addInkOutline` (~29%).** The four GLBs are 1,113 unmerged mesh primitives (413 / 218 / 255 / 227) and every one gets a second draw call for its `EdgesGeometry`. 60 fps on an M1 at DPR 1 hides it; that is not an integrated-GPU or mobile budget. This is the biggest perf lever (P-02), but it is an art/perf collaboration, not a Wave-2 quick fix.
3. **The "battle transition did not clear" flake is a timing bug in the E2E, not in `BattleTransition`.** The test's 4 s clock starts when `combat-arena-3d` enters the DOM; the 1.08 s transition timer only starts in a passive effect after the arena's expensive mount. The script is standalone and therefore not covered by `run-e2e.mjs`'s retry (P-03).

The 3,643-line component is the maintainability tax behind all three. A staged extraction — **input controller first**, then metadata/chrome JSX, static city, GLB loader, dynamic cast — is safe if the five test files that grep this file as text move in the same PR. **Do not rewrite it, do not reach for R3F/ECS.** Priority strip: **P1:** P-01, P-02, P-03. **P2:** P-04 … P-10. **P3:** P-11 … P-15. Effort: S ≤ ½ day, M ≤ 2 days, L > 2 days.

## Evidence inspected & measurements

**Read (whole files unless noted).**
- `src/components/ImperiumWorld3DView.tsx` — all 3,643 lines: mount effect `805–3004`, dynamic cast `2246–2597`, input `2618–2735`, loop/cleanup `2736–3004`, JSX `3070–3643`.
- `src/components/world3d/worldSimulators.ts` — all 1,048 lines; `VettingSpeechOverlay.tsx` 516; `BattleTransition.tsx` 63.
- `src/App.tsx` — transition effect `607–619`, `launchCombatMission` `1035–1082`, world mount `3703–3741`, transition mount `4695–4711`.
- `tests/e2e/` — `vetting-in-world`, `civic-role-open-world`, `app-driver`, `run-e2e`, `tier1-features`; `src/index.css:415–440`.
- `src/components/scene3d/characterSnapshotRenderer.ts` (the second WebGL context behind the dossier stage) and `scene3d/atmosphere.ts` (a shared `detectSoftwareWebGL` copy); peer `07-art-refiner.md` for label/small-part counts, cross-checked.
- Docs: `civic-art-direction.md`, `civic-life-and-quarter.md` E2E sections.

**Commands (read-only).**
- `npm run lint` → clean. `tsx --test src/game/world3dSimulation.test.ts` → **11/11 pass** (313 ms). Source-pinned world UI tests (`world3dOfficesUi`, `civicAtmosphere`, `vettingSpeechOverlayUi`, `civicRolePanelUi`) → **21/21 pass**.
- Sizes: `wc -l/-c`, `gzip -c`, sha256, GLB JSON-chunk parse in Node, esbuild of `three` alone to `/tmp`.
- Bundle read from the existing `dist/` build (22:44:44, after source mtime 22:44:13; contains the current `Medicus Animi` strings) — I did not rebuild. No workspace file other than this report was written; probes lived in `/tmp`.

**Runtime probes (headless Chrome + `AppDriver`, CDP, `/tmp` scripts).** A bare `tsx`/unit path cannot see input or draw calls, so I instrumented a real boot:
- *Input probe, stage vetting, SwiftShader:* `[role="dialog"]` = `vetting-speech-bubble` (activeElement = nav button); W 500 ms → **IDLE**; D 500 ms → **IDLE**; after `removeAttribute('role')` on the bubble, W 500 ms → **MOVE**, release → IDLE. Same result in two independent boots.
- *Draw-call probe, stage citizen, hardware tier* (`ANGLE (Apple, ANGLE Metal Renderer: Apple M1)`, canvas 1147×720, DPR 1, 3.12 s): patched `WebGL2RenderingContext` draw/clear/rAF → 188 rAF, 188 clears, 540,070 draws → **2,872.7 draws/frame; 835.1 line-mode; 2,037.6 other; 60.3 rAF/s**.
- *Software probe, stage vetting, SwiftShader* (0.75 pixel ratio, 5 s): **13 rAF / 5 s ≈ 2.6 rendered frames/s**, 720 draws/frame, 4 line draws/frame. (A citizen-stage SwiftShader probe stalled a 15 s `Runtime.evaluate` — treat as directional only.)
- *GLB parse:* quarter 413 meshes/prims, 22,112 tris; Examinator 218 / 15,042; Markus 255 / 16,746; citizen 227 / 15,708 → **1,113 primitives, 69,608 tris, 0 textures**, 2,894,832 B on disk (measured transfer ≈ 2.896 MB).
- *Bundle:* one JS chunk `index-ZlSCsvvS.js` **3,290,372 B / 923,062 B gzip** + 163,095 B CSS; no `manualChunks`, no lazy route; `three` alone minified by esbuild = 686,993 B / 175,392 B gzip.
- *Rig sizes* (`buildArticulatedHumanoid/Beast` at the shipped options): sovereign 30 meshes/30 geos, citizen 23, heir 29, hound 48; initial campaign has 4 rivals and 21 agents.

**At a glance.**

| Measure | Value | How |
| :--- | :--- | :--- |
| World view | 3,643 lines / 145,682 B; one mount effect 2,200 lines; JSX 574 lines | `wc -l/-c`; line ranges |
| Simulation split | 1,048 lines, 11/11 tests, 313 ms; lint clean; 21/21 source-pinned UI tests | `tsx --test`, `tsc --noEmit` |
| Hardware tier (M1) | **2,872.7 draws/frame**, 835.1 line-mode, 60.3 rAF/s at 1147×720, DPR 1 | CDP WebGL prototype counters, 3.12 s |
| Software tier | **~2.6 rendered frames/s**, 720 draws/frame at 0.75 ratio (vetting stage) | CDP rAF counters, 5 s |
| GLB assets | 1,113 primitives, 69,608 tris, **0 textures**, 2.895 MB; 413/218/255/227 meshes | GLB JSON chunk, resource timing |
| Labels | 15 static plates (8 call sites) + up to ~20 dynamic sprites; 320×84 canvas each | source count; peer cross-check |
| Bundle | 3,290,372 B JS / **923,062 B gzip** + 163,095 B CSS, one chunk; `three` 686,993 B / 175,392 B gzip | `dist/`, `gzip -c`, esbuild |

**Measured vs inferred.** Measured: WASD lock-out and its cause; draw-call/frame split, rAF rate, SW frame cadence; GLB counts, sizes, no textures; bundle/gzip; rig mesh counts; test/lint status. Inferred (not profiled): the E2E flake mechanism (timing code read against waitFor/CDP semantics — not reproduced); the cost of dynamic-cast rebuilds; context-loss/memory risk; first-load impact of the bundle; DPR-2/low-end extrapolation. Not run: the full E2E (`vetting-in-world.mjs` overwrites a committed screenshot — review-only), full unit suite, heap snapshots, mobile/integrated-GPU profiling.

## Strengths

- **Genuine two-tier rendering, not a gesture.** Software: DPR 0.75, no AA, no shadows, no PMREM, no fog, no point lights, Lambert procedural materials, no ink outlines, 80–220 ms adaptive post-render cooldown (`ImperiumWorld3DView.tsx:809–945, 986–1002, 2736–2792`; `worldSimulators.ts:63–101`). Hardware: 2048 shadow map, PMREM room environment, ACES, 4 point lights, DPR ≤ 2. My probes show the tier actually engages (2,873 vs 720 draws/frame; 60 vs ~2.6 fps on this machine).
- **Cleanup is mostly complete.** rAF and cooldown timeout cancelled, `ResizeObserver` disconnected, every pointer/key/blur/motion listener removed, `controls.dispose()`, dynamic rigs disposed, sprite textures/materials, static geometries/materials, env target, PMREM, `renderer.dispose()`, container cleared (`2939–3003`, `2246–2257`). Better than most prototypes; gaps are narrow (P-08, P-14).
- **There is already a context-loss pattern in the codebase.** The dossier-stage singleton (`scene3d/characterSnapshotRenderer.ts:76–92`) listens for `webglcontextlost`/`restored`, falls back per slot, gates rendering with an `IntersectionObserver` (`160–176`) and stops its loop at zero slots — exactly what the main view lacks (P-08, P-10). It is a shared second WebGL context, though: ~one more rAF loop and one small render slot while the dossier is on screen.
- **The simulation layer is already separated and tested.** `worldSimulators.ts` is 1,048 lines of React-free math: structural scene key, movement/bounds, patrol poses, software-tier helpers; 11 focused tests; `clampFinite`/NaN guards; a zero-allocation crowd-pose path and a pre-allocated follow vector (`2201–2244`, `2892`). This is the right seam to test against.
- **Graceful degradation.** WebGL creation failure shows the existing fallback (`3162–3170`); each GLB failure logs a warning and leaves the procedural cast standing (`2027–2030, 2116–2118, 2168`); late loads are guarded against unmount (`2004, 2062, 2137`); loaders are async so first paint is not blocked.
- **Input hygiene beyond the one bug.** 5 px drag-vs-click guard (`2631–2645`), modifier/`INPUT`/`TEXTAREA`/`SELECT`/contentEditable checks (`2686–2696`), key set cleared on `blur` (`2711–2717`), arrows-only `preventDefault`, `touch-action` left to OrbitControls. Shared static materials/geometries keep the procedural city cheap.
- **The hardest flows have real E2E proof** (four inquiries → duel CTA → transition → arena; role duty from a 3D post), with honest docs about what is and is not captured.

## Findings

| ID | Sev · Effort | Finding | Evidence | Impact → suggested fix |
| :--- | :--- | :--- | :--- | :--- |
| **P-01** | **P1 · S** | **WASD is locked out at the Trial of Spirit.** The in-world speech bubble has `role="dialog"` (non-modal) and the key handler bails on *any* dialog. Spawn (0, 1.8) is 2.88 u from the Examinator (−2.75, 0.95; radius 4.4), so the bubble is open from frame 1. | `ImperiumWorld3DView.tsx:2684`; `VettingSpeechOverlay.tsx:262–269`, `433–438`; `198–199`, `786–787`, `2857–2868`; probe above (W→IDLE, role removed→MOVE). | Contradicts the on-screen "Walk your city with WASD" line where the player starts. Add a non-modal marker on the two bubbles and exclude it from the guard; add an E2E press (Wave-2 task). |
| **P-02** | **P1 · M** | **Hardware draw budget ≈ 2.9k/frame; ink outlines are ~29%.** One `EdgesGeometry` + `LineSegments` is created per mesh (`addInkOutline`, 11 call sites, incl. all four GLBs via `2022, 2084, 2154`) although the GLBs are 1,113 separate primitives. | Measured 2,872.7 draws/frame, 835.1 line-mode, 60.3 rAF/s, M1/1147×720/DPR1; GLB parse; `992–1002`; call sites `1189, 1249, 1410, 1446, 1606, 1679, 1726, 1987, 2022, 2084, 2154`. | Fine on M1; risky on integrated GPUs, mobile and DPR 2 (4× pixels). Merge edges per root (`BufferGeometryUtils.mergeGeometries`), or outline only meshes with bbox > ~0.2 u, or skip outlines on the 413-part quarter; target < 1,000 line draws and re-measure. Do not also cut labels first (see notes). |
| **P-03** | **P1 · S** | **`vetting-in-world` transition-clear wait is a race.** Its 4 s clock starts when `combat-arena-3d` **DOM** appears; the arena mounts in the same React commit and its heavy WebGL init can run before `BattleTransition`'s `useEffect` gets its turn, so the 1,080 ms timer can start after the 4 s window has already begun. The standalone script is not registered in `run-e2e` (no retry), and `waitFor` can overrun its deadline by a 15 s evaluate. | `tests/e2e/vetting-in-world.mjs:171–189`; `BattleTransition.tsx:17–24`; `run-e2e.mjs:12–18, 154–156`; `app-driver.mjs:510–523`; fixed `sleep(220)` after Continue `131`. | Occasional red run on slow SwiftShader, exactly "did not clear". Wait for the combat **canvas** (`waitForCanvasReady`) first, then clear with 8–10 s; or have the overlay expose a done marker; pass the remaining budget to `evaluate`. Replace the 220 ms sleep with a waitFor. |
| **P-04** | **P2 · S** | **Full dynamic-cast rebuild for label text.** The structural key includes `rival.influence` and `gladiatorWins`; change either and the effect disposes and rebuilds every rig to re-render two labels. | `worldSimulators.ts:137–142, 158`; `ImperiumWorld3DView.tsx:3007–3013, 2246–2259`; labels `2374–2380, 2497–2503`; measured rigs 30/23/29/48 meshes. | ~20 rigs / several hundred meshes churn after each arena show (and council actions) → visible hitch. Keep text out of the key; update existing sprites in place or exclude `influence` (test at `world3dSimulation.test.ts:37–90` pins `gladiatorWins` — change deliberately). |
| **P-05** | **P2 · S** | **Raycast targets inside groups are over-broad.** `attachPickableTo` stamps every descendant; recursion then hit-tests ink `LineSegments` (three default Line threshold = **1 world unit**) and 2.35×0.62 `Sprite` quads including transparent pixels. | `961–967`, `2648`; `addStaticLabel` before attach e.g. `1566/1607`, `1678/1680`, `1725/1727`, `2097/2104`; outlines before attach `1606–1607`, `1726–1727`; `three/src/core/Raycaster.js:21`. | Clicks near edges or labels select an entity; label quads can steal ground-walk clicks. Set `raycast = () => {}` on outline/sprite descendants (or build a `pickMeshes` list); add an invisible low-poly hit volume only if pick feel suffers. |
| **P-06** | **P2 · M** | **Software tier still runs GLB `MeshStandardMaterial`.** Only procedural materials downgrade to Lambert; GLB callbacks only set `envMapIntensity`. | `907–910` vs `2013–2019, 2075–2081, 2147–2151`; SwiftShader probe ≈ 2.6 fps, 720 draws/frame at vetting; citizen-stage evaluate stalled 15 s. | The slowest tier stays slow and the E2E budget pays for it. Swap GLB materials to Lambert on `isSoftwareGl` (preserve color/emissive), and consider hiding far skyline layers there. Keep the 0.75 ratio/cooldown. |
| **P-07** | **P2 · M** | **Every theater switch unmounts the world and rebuilds it.** The view is conditionally mounted in `App`; hero position, camera landmark and selection are component-local, so a Polity round-trip re-parses 2.9 MB of GLBs, re-runs PMREM and the dynamic cast, and teleports the player to spawn. | `App.tsx:3703–3741`; `ImperiumWorld3DView.tsx:779–791, 431, 767, 2939–3003`; GLB loads `2000, 2058, 2133`. | Noticeable return-to-city hitch and lost spatial context. First hoist `{x, z, yaw, landmark, selectedEntityId}` to `App`/sessionStorage; only consider a keep-alive after measuring. |
| **P-08** | **P2 · S** | **No `forceContextLoss()` and no `webglcontextlost` handling** in the main view or the arena; world → combat → world re-creates contexts, and `run-e2e` already relaunches the browser after 6 WebGL tests to cope with accumulation. | `ImperiumWorld3DView.tsx:3001`; `CombatArena3D.tsx:2281`; `grep forceContextLoss src` empty; `run-e2e.mjs:129–138`; the proven pattern sits unused in `characterSnapshotRenderer.ts:76–92`. | Risk of blank canvas / increasing memory across long sessions and E2E runs. Call `renderer.forceContextLoss()` after dispose, copy the snapshot engine's lost/restored handlers, and add a mount/unmount stress check. |
| **P-09** | **P2 · M** | **One 3.29 MB JS chunk (923 KB gzip), no code split.** The Title screen pays for all 3D screens; `three` alone is 687 KB min / 175 KB gzip. | `dist/assets/index-ZlSCsvvS.js`; no manualChunks/lazy in `App.tsx`; esbuild `three` measurement. | Slower first load on mobile/Capacitor and any cold cache. Lazy + `Suspense` the 3D screens together (world, arena, citadel, race) with a shared vendor chunk; verify the E2E waits afterwards. Impact inferred — no throttled-load measurement. |
| **P-10** | **P2 · S** | **Hardware tier never idles and has no mid tier.** rAF loop renders even when the canvas is scrolled out of view or hidden; DPR cap is 2, plus 2048 shadows, 4 point lights and outlines. Software is the only tier test. | `2736–2792, 2919–2922`; `877–904`; `828`; `112–135`. | Scrolled-to-role-panel players, Retina and integrated GPUs pay 4× pixels for a canvas nobody sees. Add an IntersectionObserver/`document.hidden` gate; cap hardware DPR at 1.5; add a mid tier only after profiling. |
| **P-11** | **P3 · S** | **The Basilica/Concilium is not pickable.** `councilCenter` gets a label and an outline but never `attachPickableTo`; the `councils` landmark cameras to it, then selects the first agent. | `1290`, `1403–1410`; landmark `186`; mapping `3030`. | The most central landmark returns nothing on click and is absent from the roster. Attach with `entity_council`, add metadata, map the landmark to it. |
| **P-12** | **P3 · S** | **`worldEntities` memo never hits.** Its deps include newly allocated `civicRoleProgress` / `civicRoleDuties` objects computed on every render. | `445–447, 765`; `civicRoleEngine.ts:1125–1137, 1214+`; builder `455–765`. | ~310-line builder + `resolveVettingInquiries` runs on every state change. Memo the derived values by campaign (or drop to a coarser dep). Cheap, low impact. |
| **P-13** | **P3 · S** | **Software tier runs in slow motion.** `dt = min(0.05, …)` per frame at ~2.6 fps ⇒ ~0.05 s sim per ~0.38 s wall; walk and crowd animation crawl relative to hardware. | `2790`; `worldSimulators.ts:113–118`; SW probe. | Different game speed on the slowest machines (E2E tolerates it). Accumulate elapsed for locomotion/crowd or soft-cap at 0.1 s; keep a visual delta clamp. |
| **P-14** | **P3 · S** | **Stale/uncleared input & refs.** `pointerDownButton` is never reset on pointerup/cancel and ignores `pointerId`; `renderOnceRef` / `cameraRef` / `controlsRef` are not nulled on cleanup; the civic-duty `setTimeout(scrollIntoView)` is untracked. | `2621–2678`; `2939–3003`; `3340–3344`. | Latent: programmatic/keyboard-synthesised clicks can use a stale drag origin; late callbacks could render a disposed renderer. Reset state on pointerup/cancel, null refs, track the timeout. |
| **P-15** | **P3 · S** | **Software detection can give a false negative, and it is copied three times.** If `WEBGL_debug_renderer_info` is missing (privacy-hardened browsers), `detectSoftwareWebGL` returns `false`, so a masked SwiftShader fallback gets the full hardware path. Copies at view `112–135`, `CitadelScene3D.tsx:81`, and the cached shared `scene3d/atmosphere.ts:21–44` already disagree (cached vs per-mount probe). | `118–125`; no override path; three definitions. | Slow first render or E2E timeouts on locked-down browsers; drift between tiers in different views. Use the shared cached helper, treat an unknown renderer conservatively, add a `?tier=software` override. Detection was correct in my probes. |

**Notes on the asked-about risks (so they are not re-opened).**
- **Single-click vs camera drag is fine for mouse.** The 5 px guard (`2631–2645`) compares the click's `clientX/Y` against `pointerdown`; OrbitControls captures the pointer on the same canvas our listener uses, so `click` still fires and drags bail. Not runtime-tested for touch; residual gap is P-14. Do not redesign this with raycast-on-pointerup.
- **Renderer sizing/resize is correct.** Initial `setSize(w,h,false)` + 100%×100% CSS + `ResizeObserver` (`825–837, 2927–2937`) tracks layout; only DPR re-read is missing (P-10). No ResizeObserver loop risk.
- **Listener cleanup is complete.** All six listeners at `2676–2717` have matching removers (`2947–2959`), motion-query listener removed, rAF and cooldown timer cancelled, observer disconnected. Remaining gaps are P-08/P-14.
- **Labels are not the hot spot.** 15 static plates (8 call sites incl. office/post loops and the loaded-character helper) + up to ~20 dynamic (7 citizens, 4 heirs, 4 rivals, sovereign, spouse, 2 anchors) ≈ 30–35 sprites, each a 320×84 CanvasTexture (~107 KB RGBA) + one draw call. A sprite atlas is premature; the 835 line draws are the measured line item.
- **Disposal is mostly right.** Rigs, labels, dynamic geos/mats, static geos/mats, PMREM, env target and controls are all released (`2962–3001`), and the GLBs contain **0 textures**, so `material.dispose()` covers them. The only leak is a GLB that resolves after unmount: the guard returns without disposing (`2004, 2062, 2137`) — tiny, and best fixed by an AbortController-style loader in the extraction.

## Architecture target

One composition root + eight small modules (pure or React-only where possible); same exports, same props, same testids.

```text
src/components/ImperiumWorld3DView.tsx     ~400 lines, same export (App imports unchanged)
├─ world3d/worldEntities.ts      buildWorldEntities()              455–765   pure, testable
├─ world3d/WorldChrome.tsx       landmark bar, dossier, roster, atlas  3070–3643
├─ world3d/inputController.ts    pointer/click/dblclick/key/motion    2618–2735   returns dispose()
├─ world3d/useWorldScene.ts      renderer + scene + loop + ResizeObserver  805–3004
│  ├─ world3d/buildStaticCity.ts  sections 1–7a: geometry, labels, pickables, anim handles
│  ├─ world3d/loadWorldGlbs.ts     quarter + Examinator + Markus + citizen, abort/dispose
│  ├─ world3d/dynamicCast.ts       rebuildDynamicActors + disposeDynamicState  2246–2597
│  └─ world3d/tier.ts              detectSoftwareWebGL + helpers (moved from worldSimulators)
└─ world3d/worldSimulators.ts     unchanged; keep every public export via world3d/index.ts
```

**Extraction order — each a standalone PR with no visual change.**
1. **`inputController.ts` + the P-01 fix** (highest value, smallest cut): takes `{ canvas, camera, getPickables, getGround, onSelect, onWalk, isBlocked }`, needs no React DOM or renderer dependency (only `three` math), returns `dispose()`. This gives a DOM-free test seam for the modal predicate, the 5 px drag guard and pointercancel, and makes P-01 permanent. ~250 lines out; test it with fake events (node:test).
2. **`worldEntities.ts` + `WorldChrome.tsx`**: pure metadata and JSX can move without touching the Three scene; `main canvas` and all `data-testid`s stay.
3. **`buildStaticCity.ts`**: the biggest cut (~1,000 lines) and the riskiest (source-pinned tests). Returns handles (`roots`, `pickables`, `labels`, `animations`, `rigs`, `groundMeshes`) instead of reaching into the effect closure.
4. **`loadWorldGlbs.ts`**, then **`dynamicCast.ts`**. Do not cut the dynamic cast until after `buildStaticCity`, because the rebuild path and async `onLoaded` share closures.

**Tests are the contract.** Five test files read `ImperiumWorld3DView.tsx` **as text** and pin literal strings: `world3dOfficesUi.test.ts` (4 refs), `civicAtmosphere.test.ts` (2), `artworkCatalog.test.ts` (1), `redTeamOverhaul.test.ts` (1), `docParityRegistry.test.ts` (9). Each extraction PR must either leave the pinned literal in the view or move the assertion to the new module — never both silently. E2E selectors are also a hard API: `main canvas`, `[data-testid="world3d-sovereign-state"]`, `[data-testid^="civic-duty-"]`, `vetting-*`, `civic-role-panel`, `combat-arena-3d`, `battle-transition`. Keep `world3dSimulation.test.ts` green; add one new pure test per extracted module.

**Do not over-engineer.** No React Three Fiber, ECS, store library or Web Worker — the simulation is cheap (tests run in 313 ms; <20 rigs). No sprite atlas until the measured hot spot says so. No world cache/keep-alive before hoisting five scalars. No lazy chunking unless the 3D screens are split together (they all import `three`). No blanket outline deletion before the art director signs off; a size threshold is a cheaper first experiment. And do not split files just to lower the line count — only at seams a test can hold.

**Sequencing gates.**
- **Gate 0:** land P-01 with its E2E assertion before any extraction. No behaviour change outside the guard.
- **Gate 1:** the `inputController` PR moves event code only — no geometry, label, material, loop or disposal changes.
- **Gate 2:** `buildStaticCity` moves only after the existing landmark screenshots (`civic-role-open-world.mjs` already captures them) are pixel-comparable; fix the camera before moving code so a diff means something.
- **Gate 3:** perf work (P-02/P-06) only after the draw-call probe has a before number; re-run it after and record the delta.
- **One concern per PR.** Never mix extraction with a perf or visual change; `git blame` and bisecting are the only safety net for a file this central.
- **What stays whole on purpose:** the effect closure and its `runtime` object. Splitting a 2,200-line effect into six hooks in one pass is the classic way to break disposal order — the teardown sequence at `2962–3001` is load-bearing. Extract leaves, not the spine.

## Wave-2 task

### W2-PROG-01 — Make the Trial of Spirit non-modal for WASD (and lock it into the vetting E2E)

**Why this one.** P-01 is the only measured functional break in the first minute of play; the on-screen instruction promises WASD, and the existing keyboard E2Es cannot see it because they boot at `hegemon` with vetting auto-completed (`tests/e2e/app-driver.mjs:272, 368–369`; `tier1-features.e2e.mjs:857`). Estimated **S (½ day)**, four files, low risk.

1. `src/components/VettingSpeechOverlay.tsx` — add `data-world-overlay="true"` to the two in-world speech cards only: `vetting-speech-bubble` (`262–269`) and `vetting-duel-bubble` (`433–438`). Keep `role="dialog"` and the aria labels; do **not** add `aria-modal`.
2. `src/components/ImperiumWorld3DView.tsx:2684` — change the modal guard to ignore only those: `document.querySelector('[role="dialog"]:not([data-world-overlay="true"])')`. Leave the `body.dataset.state`, modifier and INPUT/TEXTAREA/SELECT/contentEditable checks untouched. Do not switch to `aria-modal` alone: Save/Load and CommandPalette are `role="dialog"` without it. Add a one-line comment with the W→IDLE→MOVE repro.
3. `tests/e2e/vetting-in-world.mjs` — after the first bubble and GLB settle (~line 64): `cdp.keyDown('KeyW')`, `waitFor` the `world3d-sovereign-state` text to match `/MOVE/` (≤1500 ms), `keyUp`, `waitFor` `/IDLE/`, assert the bubble is still mounted. Do **not** click the canvas first: the focused nav button does not block the handler (verified) and a canvas click would also set a walk target. W moves −z from (0, 1.8) toward the Examinator, so distance stays under 4.4 and the four-answer flow is unaffected; if it ever drifts out, click "Face Examinator-III" to reset. Optionally assert a non-zero canvas diff over the W hold.
4. `src/game/vettingSpeechOverlayUi.test.ts` — source-pin `data-world-overlay` on the two bubbles (the file already reads JSX as text), so `npm test` guards it without a browser.

**Acceptance.** `npm run lint` clean; the 21 source-pinned world tests + `world3dSimulation.test.ts` stay green; the new E2E assertion fails before the fix (W→IDLE, as I reproduced) and passes after (W→MOVE); the full `E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/vetting-in-world.mjs` still reaches all four inquiries, the duel CTA, the transition and `combat-arena-3d`; no change to the 4.4 radius, testids, speech copy or visuals.

**Verification recipe.**

```bash
npm run lint
./node_modules/.bin/tsx --test src/game/vettingSpeechOverlayUi.test.ts src/game/world3dSimulation.test.ts
E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/vetting-in-world.mjs
```

Write the assertion so the pre-fix failure names the cause (`role="dialog"` guard, not just "expected MOVE"), and fix + test in one commit. Rollback is two guard lines; the `data-world-overlay` attribute is inert without the selector.

**Out of scope (separate small follow-up):** P-03 (add `waitForCanvasReady(COMBAT_CANVAS_SELECTOR)` before the clear wait, raise to 8–10 s, bound evaluate by the remaining budget; replace `sleep(220)` with waitFor) and P-02 (outline merge). If Wave 2 has a second slot, **P-03 is the cheapest trust win** — three edits in `vetting-in-world.mjs` + `app-driver.mjs`.

**After this task:** P-03 → P-04 → P-08 → P-05 → P-06 → P-02 → P-09. That order buys test trust and lifecycle safety first, then removes the two measured waste sources (cast rebuilds, broad picks), then attacks draw calls, then first-load.

## Confidence

- **P-01 — high.** Direct cause and effect in two headless boots on the real built app at the real vetting stage (SwiftShader): bubble is the sole `[role="dialog"]`; W/D → IDLE; removing the role → MOVE; release → IDLE. Code path matches line-for-line (`[role="dialog"]` guard; spawn distance 2.88 < 4.4). Snapshot hash recorded above.
- **Measurements — high, with scope limits.** Draw calls/rAF/line-mode are counted by patching `WebGL2RenderingContext` prototypes in the page (one increment per call) over 3.12 s on an M1, 1147×720, DPR 1, headless. Software cadence is 13 rAF in a 5 s window at vetting, 0.75 ratio. Not measured: real integrated GPUs, mobile, DPR 2, thermal throttling, production network loading. GLB counts come from the files' JSON chunks; bundle/gzip from the existing `dist/` build that contains the current strings.
- **P-03 — medium.** The race is inferred from the wait/timer code and Chrome's task ordering; I did not reproduce the intermittent failure (it is intermittent, and the script overwrites a committed screenshot). The recommended waits are safe either way.
- **P-04, P-06, P-07, P-08, P-10, P-13 — medium.** Each rests on measured inputs (rig mesh counts, fps, GLB sizes, missing API calls) plus a read of the code path, but none was profiled in isolation. P-05, P-11, P-12, P-14, P-15 are code-level facts with smaller consequences.
- **What would change my mind.** If a 2024+ integrated GPU holds 60 fps at DPR 2 with the full cast, P-02 drops to P2 (the draw-call count is still real, the risk is not). If the vetting E2E is in practice green over 10+ runs, P-03 is still a latent race but drops to P2. If product decides the player should never WASD near the Examinator, P-01 becomes a copy fix instead — I would not assume that.
- **Not done:** full E2E run (would write `docs/screenshots/vetting-in-world-live.png`), full `npm test`, heap/canvas-context instrumentation, low-end hardware. The reviewed tree is uncommitted Wave work; if another agent edits the view, re-check line numbers against the recorded hash before applying the task.
