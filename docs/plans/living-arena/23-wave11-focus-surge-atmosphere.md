# 23 · Wave 11 — Focus on the Sand & Surge Atmosphere

> Fifth arena pass. Two small, high-value improvements: a one-click **Focus on
> the Sand** mode that hides the pre-stage briefing so the fighter rail,
> momentum strip, 3D stage and camera controls fit on one screen; and a
> **Crowd Surge atmosphere boost** so the stadium visibly erupts (crowd bobbing,
> flashes, banner sway via existing `setCrowdFervor`) while a surge is active.
> Keep every Wave 7-10 behavior, testid and save path intact.

## 1. Focus on the Sand (`CombatArena3D.tsx`, UI owner)

### State and layout

- Add local state `const [focusMode, setFocusMode] = useState(false);` and a
  root ref `const arenaRootRef = useRef<HTMLDivElement | null>(null);` attach
  `ref={arenaRootRef}` to the `data-testid="combat-arena-3d"` root.
- Add an inline scoped `<style>` inside the root (or a class-based stylesheet)
  that hides only the pre-stage briefing when the root has class
  `arena-focus-mode` **and** an arena show exists. Use the existing testids:
  `arena-stipulation-banner`, `arena-rival-banner`, `arena-verdict`,
  `arena-fight-plan`, `arena-wager`, `arena-live-book`, `champion-court-banner`,
  `crowd-demand`, `arena-career`, `combat-combo-banner`. E.g.
  ```css
  .arena-focus-mode [data-testid="arena-fight-plan"],
  ... { display: none !important; }
  ```
  All elements stay mounted (tests/state still find them); only display
  changes. Wrappers with only hidden children collapse naturally (no extra
  gap). Do not hide the fighter rail (`arena-fighter-rail`), momentum strip
  (`arena-momentum`), 3D stage/canvas, sticky show header, camera bar,
  interventions/controls below the stage, or the conclusion flow. Tactical
  non-arena missions must never receive `arena-focus-mode` (gate the class on
  `arenaShow`) and must not show the Focus button.
- Add class to the existing root className expression: for `combat.spectacle`,
  append ` arena-focus-mode` only when `arenaShow && focusMode`. For
  non-spectacle leave unchanged.
- Add a header button inside the sticky show header’s action cluster (near the
  camera bar / Pause), rendered only when `arenaShow` exists:
  - `data-testid="arena-focus-toggle"`, `type="button"`, `aria-pressed={focusMode}`,
  - label **`Focus on the Sand`** when off, **`Show Briefing`** when on,
  - style consistent with the 10px mono pill buttons (gold border when active),
  - title/aria-label helpful: e.g. `Hide Fight Plan, wagers and briefings to
    watch the arena` when off / `Show the Fight Plan, wagers and briefings` when
    on.
  - onClick toggles `focusMode`. The button stays in the sticky header and
    keeps working while focus mode is on.
- When `focusMode` turns on (effect `[focusMode, arenaShow]`), scroll the root
  to the top after layout: `requestAnimationFrame(() => arenaRootRef.current?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }))`;
  cancel the rAF in cleanup. If `arenaShow` disappears, the class is gated and
  the briefing shows again; optionally reset `focusMode` on show absence (not
  required). Focus mode is local to the bout (no localStorage persistence).
- No change to existing focus handling (`pointerFocusRef`), modal z-index,
  keyboard shortcuts, or save behavior.

### Source tests (`src/game/arenaPlayability.test.ts`)

- New Wave 11 source test: state/ref exist; `arenaRootRef` attached to
  `combat-arena-3d`; scoped CSS hides all listed briefing testids while
  preserving rail/momentum/stage; class is gated on `arenaShow && focusMode`
  (non-arena missions unaffected); header button has testid, aria-pressed,
  both labels, title; scroll-to-top effect + reduced-motion behavior; button
  rendered only when `arenaShow`.
- Keep all existing tests green (add focus test to the source-test count).

## 2. Surge Atmosphere (`CombatArena3D.tsx`, UI owner)

- Add a local constant `const SURGE_FERVOR_BOOST = 0.22;` (near other UI
  constants) and use it in the existing stadium crowd-fervor sync effect:
  when `momentumView?.surgeActive` is true, add the boost to the computed
  fervor before clamping: `Math.min(1, base + boost)`. The boost applies to
  the stadium display only (not the crowd meter/ledger values, not engine
  combat stats, not save data) and ends when `surgeActive` becomes false.
  Include `momentumView?.surgeActive` in the effect dependency list (and keep
  existing dependencies), so the stadium updates when surge starts/ends even
  without a new event. Keep the no-show/tactical behavior unchanged (surge
  false → boost 0).
- This automatically drives existing `arenaEnvironment` crowd bob/flash/banner
  intensity through `setCrowdFervor`; do not add new render loops, lights,
  materials or assets. No new `ArenaStadiumHandle` method needed.
- Source test: `SURGE_FERVOR_BOOST = 0.22` exists; the stadium sync effect
  adds/uses it only when `momentumView?.surgeActive` and includes the
  dependency; no direct mutation of `crowd`/engine values.

## 3. Docs & parity (docs owner)

- `docs/arena-breeding-gambling.md`: add a **Focus on the Sand** paragraph and
  a **Surge atmosphere** paragraph (0.22 boost, what it feeds: crowd bob/
  flashes/banner sway through existing `setCrowdFervor`, ends with surge; HUD
  meter unaffected). Mention the header button testid/labels/aria-pressed,
  which testids hide, that elements stay mounted, root scrolls to top with
  reduced-motion `auto`, local-only (not saved), non-arena missions unchanged.
- Update `docs/gameplay-complete-guide.md` and `DOCUMENTATION.md` bullets with
  a short Wave 11 sentence.
- Add parity registry row(s) + ENGINE_CHECKS pinning: `SURGE_FERVOR_BOOST = 0.22`,
  the focus testids/class/effect, briefing selector list, labels, root ref,
  non-arena gating. Keep existing parity rows passing.

## 4. Verification (e2e owner + reviewer)

- `npm run lint`, `npm test`, `npm run build`.
- E2E: extend LA-01 (or LA-08) with a focus-mode check at 1440×900:
  - before toggle briefing panel(s) visible; click `[data-testid="arena-focus-toggle"]` → aria-pressed true/label changes to Show Briefing; compute styles/bounding boxes show all listed briefing testids `display:none`; fighter rail + momentum strip + stage/canvas remain visible; root scrollTop becomes 0 (after smooth scroll settles) and stage top is higher than before;
  - camera bar/Pause still present; toggle off restores briefing visibility and aria-pressed false.
  - optionally in LA-08 (surge active) check the focus toggle still works while surging; no DOM read of stadium fervor exists, so source test covers boost.
  - Keep quick-fall fixtures and Chrome ~32s lifetime in mind; asserts should be fast.
- Refresh `docs/screenshots/arena-realtime-show.png` (and
  `arena-imperial-box.png`) on the final build. Prefer a focused action/camera
  view showing header, rail, momentum strip, clean 3D stage and (if not
  Imperator) HUD; the key is showcasing the one-screen layout. Update the
  screenshot script copy in /tmp as needed.
- Run LA-* full (expected 8/8 or 9/9) and affected tiers (T1-F9-01, T1-F10-05,
  T3-08, T3-19) on final build; report JSON paths.
- Independent read-only review: focus CSS only hides intended panels; button
  works/stays sticky, no DOM removal, scroll behavior safe under reduced
  motion, non-arena unaffected, surge boost only display and ends correctly,
  tests/docs/parity consistent; then lead fixes confirmed findings and rechecks.

## 5. Ownership

- `p5-ui`: `src/components/CombatArena3D.tsx`, `src/game/arenaPlayability.test.ts`.
- `p5-docs`: docs + `docParityRegistry.ts` / tests / `arenaDocParity.test.ts`.
- `p5-e2e`: `tests/e2e/living-arena.e2e.mjs`, screenshots.
- No edits to engine/arenaShow, types, arenaEnvironment, or prior plans. No new assets/dependencies.
