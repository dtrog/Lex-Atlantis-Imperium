# 21 · Wave 9 — Imperator, Crowd & Camera

> Third arena presentation pass. Make the Imperial box a visible part of every
> real-time show: add the Imperator and two Praetorian guards as animated 3D
> figures, a live picture-in-picture **Imperial Box** inset during shows,
> dedicated **Imperator** and **Crowd** camera presets, and show-beat reactions.
> Preserve all Wave 7/8 behavior, wager/live-book/Fight Plan rules, tests and
> save compatibility.

## 0. Camera anchors (shared constants — visuals owner exports, UI owner imports)

Add to `src/components/scene3d/arenaEnvironment.ts`:

```ts
export const ARENA_CAMERA_ANCHORS = {
  /** Main-stage Imperator shot: his box, guards and the tiers around/behind. */
  imperator: {
    position: [0, 8.8, 1.0] as const,
    target: [0, 7.2, -14.0] as const,
    fov: 36,
  },
  /** Seat-level crowd view across the cavea toward the far tiers/box. */
  crowd: {
    position: [-11.5, 10.2, 7.0] as const,
    target: [0.5, 4.8, -6.0] as const,
    fov: 58,
  },
  /** Inset frame size (CSS pixels); same camera as `imperator`, aspect 1.868. */
  inset: { width: 284, height: 152, margin: 12 },
} as const;
```

The exact numbers may be tuned visually by the visuals owner, but the exported
object shape and keys must exist so the UI can import it. If tuned, tell the
docs owner and record final numbers in docs/parity.

## 1. Visible Imperial box (`arenaEnvironment.ts`, visuals owner)

The box currently holds an empty throne and a holo ring. Add actual figures:

- **Imperator** at the centre front of the box, world y ≈ 6.24 above the box
  floor, in front of the throne (boxGroup is positioned at `(0,0,-14)`), built
  with the existing `buildArticulatedHumanoid` from `./rigFactory`:
  `archetype: 'imperator'`, `visualTheme: 'imperial_gold'`, `weaponKind: 'none'`
  (or a small sceptre if supported without breaking silhouettes),
  `hasShield: false`, `scale: 1.22–1.3`, facing the sand (+Z). A red-and-gold
  ruler must be unmistakably visible from the box camera, lit by the existing
  box spotlight. Drive a slow idle with `createActorAnimController` (or
  equivalent existing animator) so he is alive, not a mannequin.
- **Two Praetorian guards** flanking him (x ≈ ±2.6, z ≈ 0.35, y ≈ 6.24),
  `buildArticulatedHumanoid` with `archetype: 'praetorian'`,
  `visualTheme: 'imperial_gold'`, halberds + shields, slightly smaller
  (`scale 1.05`), at attention with subtle idle conflict-free.
- Keep the existing throne, canopy, banners, holo ring, spotlight and crowd
  layout. Do not increase the light count. All new rigs must dispose through
  the existing `dispose()` path (traversal or handles); no leaked
  geometries/materials/textures after `dispose()`. Low-fidelity path may keep
  the same figures with reduced materials/shadows; no per-frame allocations.
- **Imperator reactions** — extend `ArenaStadiumHandle` with:
  ```ts
  triggerImperatorReaction(kind: 'approve' | 'rage' | 'awe'): void;
  ```
  A short (≈1.2–1.8 s) visible beat: approve = raised arm/gesture/cheer pulse,
  rage = sharp gesture/slam or recoil, awe = lean/arms wide. Implement using
  the animator or direct arm/root pose offsets in `update`; return to idle
  afterwards. Safe before mount/after dispose and when called repeatedly
  (latest reaction wins, bounded). Also add a small holo/spot pulse for the
  reaction. Existing callers must not need to pass anything new.
- If the rigs are too costly for `lowFidelity`, a simpler static-arm figure
  is acceptable, but the Imperator and guards must still be present.
- Tests: extend `arenaAtmosphere.test.ts` (or a new `arenaImperator.test.ts`)
  to verify via `root.getObjectByName`/new named objects or exported counts
  that the Imperator and two guards exist, are positioned in the box, react
  safely (no NaN/throw), and are disposed with the arena. Do not rely on real
  WebGL; `buildArticulatedHumanoid` works headless (existing tests build rigs).

## 2. Camera presets & live inset (`CombatArena3D.tsx`, UI owner)

### 2.1 New full-stage camera presets

- Extend the local `CameraPreset` union with `'imperator'` and `'crowd'`.
- `CAMERA_FRAMINGS` includes both using `ARENA_CAMERA_ANCHORS` (import from
  `./scene3d` or directly from `./scene3d/arenaEnvironment`; avoid new circular
  imports). When `arenaShow` exists, the camera bar shows:
  **Action · Close · Imperator · Crowd · Top · Cinematic**
  (for non-arena shows keep the old Tactical/Close/Top layout). Use flex-wrap
  so the extra buttons fit on narrow headers.
- Selecting Imperator/Crowd sets the static desired camera/target/FOV with the
  existing smooth `cameraAnimating` move and turns `directorFollowRef` off;
  Action re-arms the director. `readArenaPrefs` accepts the new preset values
  in localStorage v2. A saved `imperator`/`crowd` pref reopens on that view
  (director off). Saved tactical/close from earlier behaviour still normalize
  to Action for arena shows (per Wave 8).
- `Imperator` framing: the Imperial box and its figures should fill roughly
  the centre third/upper half, with the far cavea crowd visible around them
  and the sand out of the way. `Crowd` framing: rows of spectators, banners
  and braziers dominate, with the Imperial box visible toward the back.
- Update `arenaPlayability` / docs parity pins for the new presets/bar.

### 2.2 Picture-in-picture Imperial Box (`imperial-inset`)

Render a second viewport into the same 3D canvas at the bottom-right of the
stage while an `arenaShow` exists:

- Add a second `THREE.PerspectiveCamera` to the scene context
  (`insetCamera`) with the `imperator` camera transform and aspect
  `inset.width / inset.height`.
- After the main `renderer.render(scene, camera)` inside `renderFrame`, when
  the show root container is at least **600 CSS px** wide and height is at
  least **240 px** (a CSS media rule mirrors visibility):
  ```ts
  const w = container.clientWidth, h = container.clientHeight;
  const iw = ARENA_CAMERA_ANCHORS.inset.width;
  const ih = ARENA_CAMERA_ANCHORS.inset.height;
  const x = Math.max(0, w - iw - margin);
  const y = margin; // WebGL origin is bottom-left → bottom-right inset
  renderer.setScissorTest(true);
  renderer.setViewport(x, y, iw, ih);
  renderer.setScissor(x, y, iw, ih);
  renderer.clearDepth();
  renderer.render(scene, insetCamera);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  ```
  Ensure the main canvas still renders normally before/after, `renderer`
  state is restored, and the inset never interferes with OrbitControls,
  screenshot canvas capture or resize. Clamp when canvas is smaller; no inset
  drawn below the threshold. Dispose only the camera (no GPU allocations of
  its own).
- Add an HTML overlay on the 3D stage with **exactly** the same rect:
  `data-testid="imperial-inset"`, absolute bottom-3 right-3,
  `w-[284px] h-[152px]`, `hidden sm:block` (mirrors ≥640 viewport; can use
  Tailwind arbitrary media classes to match the 600 px threshold if preferred,
  but hide when canvas condition hides the render), `pointer-events-none`,
  gold border, subtle top/bottom gradient bands. Top label:
  **"IMPERIAL BOX · LIVE"**; bottom strip shows the current
  `spectacleImperatorLine` (or a short crowd/Imperator reaction line) and
  possibly the crowd verdict. Keep the overlay above the canvas (z-20) but
  below barker/controls if overlapping; bottom-right should not collide with
  barker (top-right).
- The inset should be visible on both house shows and sent-fighter/ridicule/
  patron/finale shows (every arenaShow), including software-WebGL tests. Use
  `data-testid`/`data-inset` hooks for browser tests. Do not add
  `requestAnimationFrame` loops of its own.

### 2.3 Reactions on show beats

- In the existing visual-event handler (when new `lastActionEvents` are
  played), call `sceneRef.current?.stadium.triggerImperatorReaction?.(...)`:
  - enemy falls (`defeat` event, victim faction enemy) → `'approve'`
  - house falls (player faction) → `'rage'`
  - a `combo` event (if no fall handled in the same event) → `'awe'`
- Keep it guarded with `?.` so older handles/tests remain safe. Do not
  trigger from non-arena missions. Sound/crowd hooks already exist.

## 3. Docs, tests, verification

- Update `docs/arena-breeding-gambling.md` owner section for the visible
  Imperial box figures, Imperator reactions, Imperator/Crowd camera presets
  and the PiP inset; update the show-on-screen camera list (which currently
  says Action/Close/Top/Cinematic). Cross-reference in gameplay guide and
  DOCUMENTATION if needed. Add parity rows + engine checks for:
  camera anchor numbers (`imperator`/`crowd` FOV/positions + inset 284×152),
  presence of `imperial-inset` testid, presence of `triggerImperatorReaction`,
  and the hidden/visible threshold. Keep docs tests green.
- Unit tests: visuals tests for figures/reactions/disposal; UI source tests
  for new presets, inset render, rect/testid, reaction calls; preserve all
  Wave 8 tests. `npm run lint`, `npm test`, `npm run build`.
- Browser tests (`tests/e2e/living-arena.e2e.mjs` + arena tier tests):
  - assert `imperial-inset` is visible during a live show (1440×900) and
    hidden/not visible at 375×667 (or top-level absence of the rendered inset;
    no console errors);
  - assert camera buttons `camera-preset-imperator` and
    `camera-preset-crowd` exist in an arena show and activate (`data-active`);
    maybe capture canvas frames after selecting Crowd to confirm motion/nonblank;
  - verify `imperial-inset` survives Fight Plan/sealed state and conclude;
  - run LA-* (7/7 or 8/8) and key arena tier tests on the final build, refresh
    `docs/screenshots/arena-realtime-show.png` with the inset visible.
- Independent reviewer checks:
  - rigs appear in the correct box position and do not occlude the throne,
  - inset viewport/scissor restore correctness (no main-render corruption),
  - camera presets and saved prefs/director interactions,
  - reactions triggered properly for house/enemy/combo events,
  - disposal/leak safety, test pins and docs consistency.

## 4. Ownership

- `p3-visuals`: `src/components/scene3d/arenaEnvironment.ts`,
  `src/game/arenaAtmosphere.test.ts` (or new test) + optional barrel export in
  `src/components/scene3d/index.ts` if needed for UI imports.
- `p3-ui`: `src/components/CombatArena3D.tsx`, `App.tsx` only if a prop is
  needed (likely none), `src/game/arenaPlayability.test.ts`,
  `src/game/arenaOpeningTelemetry.test.ts` only if needed.
- `p3-docs`: docs + `docParityRegistry.ts` / tests/arenaDocParity.
- `p3-e2e`: `tests/e2e/living-arena.e2e.mjs`, affected arena tier tests,
  screenshot refresh.
- Do not edit `docs/plans/**` outside this file. No new external assets or
  network dependencies.
