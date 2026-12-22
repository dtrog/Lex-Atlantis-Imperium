# Wave 1 — Redteam & Testing Review

> **Seat:** Redteam + Testing · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** can the 3D city be the primary play surface without the player, the keyboard, or the test
> suite falling through the floor?

## Verdict

**Conditional pass — no P0 and no exploitable injection found; two P1 interaction defects block "the 3D city
is the primary play surface" until they are fixed.**

- **State machine: sound.** Vetting → citizen → combat gating is re-derived from live state (never trusted
  from the save), four distinct inquiries **and** `duelWon` are required before `completed`,
  forged/empty/duplicate dockets are discarded, and save loading re-gates `theater`/`combat`. The suite backs
  this: **2,006/2,006 unit tests pass**, `tsc --noEmit` is clean.
- **Input: not sound yet.** The keyboard is locked out at the exact moment Stage 1 spawns the player in the
  Examinator's non-modal speech bubble (**R-01**), and the rectangular walkable bounds plus straight-line
  click walking put the hero in the ocean — the new `maxX: 27.5` east extension makes this worse (**R-02**).
- **Transitions/saves: mostly sound with two leaks.** The FF7 transition does not block pointer or
  `Space`/`1–4` hotkeys (**R-04**), and Escape is double-owned, so closing the atlas lightbox or an expanded
  civic duty also pauses the game (**R-05**). Save normalization itself is genuinely hardened.
- **Tests: broad, but mostly non-interactive.** No unit or E2E test dispatches a pointer or key event to the
  canvas, or asserts click-to-walk. The Asylum "dossier" assertions are vacuous (all three strings are in the
  always-rendered roster) and the transition E2E is timing-fragile under SwiftShader.

**One-line priority:** P1 → **R-01** (WASD lockout), **R-02** (water walk / no bridge routing). P2 →
R-03…R-11.

## Evidence inspected

- `src/components/ImperiumWorld3DView.tsx` (3,643 lines) — pointer + drag guard 2631–2678, keyboard 2680–2715,
  proximity 2855–2869, `approachExaminator` 3049–3061, landmark map 3015–3046, entity list 460–765, civic
  posts 1689–1730, Asylum 1732–1990, ink outlines 986–997, atlas 3440–3598, lightbox 3600–3643, footer
  3250–3255.
- `src/components/world3d/worldSimulators.ts` — `SOVEREIGN_BOUNDS` 211–218, `computeSovereignStep` 232–330,
  `computeStructuralSceneKey` 123–160.
- `src/components/VettingSpeechOverlay.tsx` — focus effect 174–184, branches 217–510;
  `src/components/BattleTransition.tsx` 17–34; `src/components/BattleSummary.tsx` 27.
- `src/App.tsx` — transition effect 605–619, Escape 1928–1959, combat hotkeys 1972–1996, conclude 1668–1720,
  transition mount 4695–4711, world wiring 3710–3745; `CivicRolePanel.tsx` 96–104; `CommandPalette.tsx` 51–59;
  `PolityView.tsx` 2531–2534.
- `src/game/progressionGuide.ts` 133–220, 240–290; `src/game/actionGating.ts` 157–190;
  `src/game/saveSystem.ts` 202–239, 1330–1380, 1505–1554; `src/game/polityEngine.ts` 1210–1330.
- Tests: `world3dSimulation.test.ts`, `vettingSpeechOverlayUi.test.ts`, `civicAtmosphere.test.ts`,
  `progressionGuide.test.ts`, `saveSystem.test.ts`, `tests/e2e/vetting-in-world.mjs`,
  `tests/e2e/civic-role-open-world.mjs`, `tests/e2e/app-driver.mjs`.
- Docs: `docs/civic-life-and-quarter.md` 41, 178–193; `docs/civic-art-direction.md` 66–111, 189–216;
  `docs/gamedev-team/README.md`.
- **Runs:** focused 8-file unit run **94/94**; full `tsx --test src/game/*.test.ts` **2,006/2,006** (≈20 s);
  `tsc --noEmit` clean. A `tsx` probe of the real `computeSovereignStep` with an `onLand` predicate mirroring
  the five ground meshes produced the R-02 numbers below.
- **Not verified live:** the headless E2E/browser probe was attempted twice and failed before navigation
  (`CDP Runtime.enable` 15 s timeout, then WebSocket closed) with host load 12–17 on 8 cores. No E2E
  screenshots were written and no repo file was touched. R-09 is therefore static analysis; other findings
  follow from code paths (R-02 from the numeric probe).

## What is strong

- **Vetting is hard to forge and hard to soft-lock.** `answerVettingInquiry` / `finalizeCitizenshipIfReady`
  require four distinct passed inquiries *and* `duelWon` before `completed` (`polityEngine.ts:1213–1330`);
  `normalizeVettingInquiries` discards empty/duplicate/short dockets (`saveSystem.ts:202–239`);
  `progressionStage` is always recomputed (`saveSystem.ts:397, 1380`) and `coerceSavePayload` re-gates
  `theater`/`combat` (`saveSystem.ts:1505–1554`). Forged-completion, forged-docket and forged-grant tests
  exist and pass.
- **Click-vs-orbit-drag is the right model on the single-click path.** 5 px `pointerdown`→`click` guard,
  button-0 tracking, pickables-before-ground raycast, `hits[0]` entity lookup (`2631–2655`). Only the sibling
  `dblclick` handler forgets it (R-03).
- **Overlay a11y is unusually careful.** Real `<button type="button">`s, `focus-visible` rings,
  `role=status aria-live` verdict, Continue→next-balloon focus handoff, `aria-describedby` question,
  `motion-safe:` pulses / `motion-reduce:transition-none`; `pendingId`/`expectedPendingId` holds the verdict
  correctly across the campaign update and double answers are refused (`VettingSpeechOverlay.tsx:160–187`).
  Reduced motion is honoured by actors, the transition timer (240 ms) and the transition CSS
  (`index.css:433–440`).
- **The transition itself is small and derived.** One state value from the theater change (`App.tsx:607–619`),
  timer cleared on unmount/mode change (`BattleTransition.tsx:17–24`), labels by mission type, `data-mode` for
  tests. No timer owns game state.
- **Scene work is contained and disposable.** Asylum and Basilica are one `Group` each; ink outlines are real
  geometry (`EdgesGeometry` + `LineSegments`, 26°, `986–997`), hard-skipped on software GL, added before
  `attachPickableTo`, and disposed through the scene traversal (`2975–3008`); every label sprite is truncated
  (24/30 chars) and tracked. The new east geometry joins ground raycasts and landmark maps consistently. The
  80vh canvas and collapsed atlas (`434–435`, `3176–3178`) are covered by the vetting E2E's height/overflow
  assertions (`80–90`).
- **Security on the touched surface is clean.** No `dangerouslySetInnerHTML`/`eval`; the only `innerHTML`
  writes clear the container (`838, 3002`); campaign/LLM text reaches the DOM as JSX text or Canvas2D
  `fillText` (truncated). `/api/docs` reads a fixed top-level list; `express.json` is capped at 1 MB
  (`server.ts:802`); LLM-config POST is loopback-gated (`server.ts:866–875`). `/api/vetting-questions` bounds
  question/option text but leaves `pillar`/`clauseRef` raw (`1702–1703`) — React-escaped and pillar
  re-validated on save; not exploitable, and the client does not call it.
- **The E2E suite that exists is ambitious:** full Trial-of-Spirit loop and real duel launch
  (`vetting-in-world.mjs`), duty seal + autosave read + save/load office switch + 3 GLB requests
  (`civic-role-open-world.mjs`). The blind spots are in "Missing tests".

## Findings

Severity: **P0** crash / data loss / exploit · **P1** breaks the primary loop · **P2** real but recoverable,
or a11y/test truthfulness.

| ID | Sev | Evidence | Repro / impact | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| **R-01** | **P1** | `ImperiumWorld3DView.tsx:2684` returns for **any** `[role="dialog"]`; the speech bubble and duel bubble are `role="dialog"` with no `aria-modal` (`VettingSpeechOverlay.tsx:264, 435`). Spawn (0, 1.8) `:785–790` vs Examinator (−2.75, 0.95) `:198` radius 4.4 `:199` → distance 2.88, so the bubble is up at spawn. `approachExaminator` forces near `:3058–3059`. The overlay test asserts non-modal / "3D world stays interactive" (`vettingSpeechOverlayUi.test.ts:407`). | With `?autostart=1` at vetting, open 3D Imperium: the bubble mounts immediately (the vetting E2E relies on this, `vetting-in-world.mjs:52–57`). Hold `W`/`ArrowUp` 1 s → `world3d-sovereign-state` stays `IDLE`; click the ground → the hero walks (mouse only). WASD is dead in the whole 4.4-unit radius; **"Face Examinator-III" sets `near=true`, so keyboard-only players can never walk away** (they can only answer the four inquiries or switch theater and respawn near him again). | Gate only true modals — e.g. `[role="dialog"][aria-modal="true"]`, or a `data-world-modal` flag on real modals — not the non-modal vetting bubbles; clear `pressedKeysRef` when a modal/pause opens; skip movement input while `body.dataset.state !== 'playing'`. Add the E2E W-held regression (R-01 must fail before / pass after). |
| **R-02** | **P1** | `worldSimulators.ts:211–218` is a rectangle only; clamping at `238–258` and `301–312` has no land mask. Ground meshes: `ImperiumWorld3DView.tsx:1012–1042`; click target `2657–2662` is a straight line (no bridge routing). Docs promise "the whole quarter is walkable" (`civic-art-direction.md:73`). | Verified with `computeSovereignStep`: holding `D` from main-island (10, 8) clamps at (27.50, 8.00) — 8.5 from the Asylum centre, above the ocean surface (top y −0.30; mesh y −0.45, `:1005–1009`) while the hero is at y 0.02. Single-click Asylum centre from (8, 9): the line is off land for 21/101 samples, 11 walking steps, ends (21.42, 2.04); the bridge exists only at x 13.9–18.9, z 0.9–3.1. Corners (27.5, 14) and (27.5, −24) are in bounds and in water. | Add `isWalkableWorldPoint(x,z)` (island discs + both bridge rects) and enforce it per-step and on targets instead of the rectangle clamp; route click targets across the bridge via waypoints, or refuse water targets. Unit-test the mask + bridge route. |
| **R-03** | **P2** | `onCanvasClick` returns on a pickable hit (`2648–2654`), but `onCanvasDblClick` (`2665–2674`) raycasts **ground only**, checks no pickables and applies no 5 px `pointerDownButton` guard. Two `click` events always precede `dblclick`. | Double-click any character/building (Examinator, an office, the Asylum group): the first click selects, the `dblclick` then sets a target straight through the model → the hero walks underneath/into it. A double-click-drag (>5 px) also walks because the guard is not applied. | Share one hit-test for click and dblclick: pickables first, `return` on an entity hit; run the drag guard in both; extract a pure `classifyCanvasPointer` helper and test it. |
| **R-04** | **P2** | `BattleTransition.tsx:33` is `pointer-events-none fixed … z-[95]` for 1080 ms (`:22`). App's hotkey block (`App.tsx:1972–1996`) never checks `battleTransition`; combat starts in `phase: 'player'` (`combatEngine.ts:2103–2106`; `executeNpcAlliesTurn` keeps phase, `2685–2756`). The exit transition covers `BattleSummary` (z-60, `BattleSummary.tsx:27`). | Click "Enter the Regula Octava Duel" and press `Space` (or `1–4`) inside 1.08 s: the first turn ends / an ability is selected **unseen**; clicks at the centre can hit the covered combat UI. Same class on exit: the victory summary's buttons are clickable through the swirl. | Make the overlay intercept pointer events (drop `pointer-events-none`, or set `inert`/`aria-hidden` and block input until `onDone`); add `battleTransition !== null` to the hotkey guard; test. |
| **R-05** | **P2** | App's Escape handler (`App.tsx:1928–1959`) knows only its own state and falls through to `setScreen('paused')`. Lightbox (`ImperiumWorld3DView.tsx:3601–3607`, `aria-modal="true"`) has no key handler, focus trap or initial focus. `CivicRolePanel.tsx:96–104` listens on window with no `stopPropagation`; `CommandPalette.tsx:53–58` only `preventDefault()`s. Contrast the capture-phase `stopPropagation` used by `CycleLedgerDigest.tsx:131–137`. | 3D → Imperial Plate Archive → open a plate → `Esc`: **Pause opens and the lightbox stays mounted**; Resume → still open. Expanded civic duty → `Esc`: closes the decision **and** opens Pause. `Ctrl+K` → `Esc`: palette closes **and** Pause opens. The `aria-modal` lightbox leaves focus on the plate behind and the rest of the page tabbable. | Give Escape one owner: check `event.defaultPrevented`, or have overlays `preventDefault`/capture and stop; add Esc-to-close, initial focus, focus trap and focus return for the lightbox; test in a real DOM. |
| **R-06** | **P2** | Three Civic Posts are built unconditionally (`1689–1730`), labelled (`1725`) and made pickable (`1727`), while their entity entries exist only `if (campaign.vetting.completed)` (`736–762`). Selection falls back to `worldEntities[0]` (`767–771`). Docs: posts absent while vetting is incomplete (`civic-life-and-quarter.md:182`) and mounted once it completes (`:41`). | At the vetting stage, click a "Civic Post II" pillar/label: the raycast selects `entity_civic_post_1`, which is not in `worldEntities`, so the dossier silently shows **`entity_sovereign`** (first entry) and `selectedEntityId` stays an invalid id that flips to a post the moment vetting completes. The world also advertises role-duty posts before the role exists. | Hide/omit the post groups until `campaign.vetting.completed` (and keep `staticPickables` in sync), or include post entities from the start; never let a pickable id fall outside `worldEntities` (guard the fallback). |
| **R-07** | **P2** | Asylum entities are added unconditionally (`509–535`); their CTA is only `{kind:'theater', theater:'polity'}` (`521, 534`) and `onNavigateTheater` merely `setTheater` (`App.tsx:3716–3720`) with no sub-tab. The Asylum UI needs `canAccessStageFeature(campaign,'asylum')` (`PolityView.tsx:2532`) → **hegemon** (`progressionGuide.ts:280–282`) **and** inmates. The Asylum E2E deliberately runs at **citizen** (`civic-role-open-world.mjs:36, 239–266`). | Citizen-stage 3D → Asylum landmark → "Open Polity · Asylum": lands on Polity's default tab; the Asylum section is absent (needs hegemon + an inmate) and no tab/tab-request is passed. The new district and its CTA are advertised from Stage 1 although the feature is gated to hegemon, and the CTA can never deliver. | Decide policy: lore-only (say so, drop the CTA) or gated (hide entity/CTA/landmark before hegemon). If the CTA stays, pass a target Polity sub-tab via the existing `guidePolityTab` one-shot; assert stage gating in the test. |
| **R-08** | **P2** | Footer still reads "Double-click terrain or press WASD to walk" and "Click any 3D character/building to inspect" (`3251`), while the headline says click (`3086`) and docs say single-click (`civic-art-direction.md:71`). The new Basilica (`councilCenter`, 1289–1431) has no `attachPickableTo` and no entity; a click falls through to ground (`2657`). | Click the Basilica → no dossier; the hero gets a target under the building (still no dossier after R-03 is fixed). The newest building contradicts "click any building"; the footer contradicts the header and docs. | Update the footer to "Click ground to walk · click a character/building to inspect"; make the Basilica pickable with an entity id (e.g. `entity_basilica` / councils) or soften the claim; test a canvas pick. |
| **R-09** | **P2** | `vetting-in-world.mjs:171–189`: 3,000 ms to catch a 1,080 ms node at 20 ms poll, then 8,000 ms for the arena, then **4,000 ms** for removal at 40 ms poll. Timer is `BattleTransition.tsx:22`; the transition has no stable signal; `waitFor` is wall-clock + CDP round-trip (`app-driver.mjs:510–526`) while SwiftShader mounts the heavy `CombatArena3D`; docs run this with `SWIFTSHADER=1` (`civic-life-and-quarter.md:193`). | On a loaded SwiftShader host: either the `enter` node is already gone before the first poll lands (missed / "did not start"), or the 1.08 s timer is delayed past the 4 s removal budget → "Battle transition overlay did not clear". Failure gives no elapsed time or phase. This is the known flake, not a product state bug. | Install an in-page `MutationObserver` before the CTA click and record start/removal timestamps in a sticky `window.__transitionLog`; wait on state (or `data-transition` counter) not a transient node; raise to ≥12 s for enter and ≥12–15 s for removal under SwiftShader; include elapsed + `data-mode` in the error. |
| **R-10** | **P2** | `civic-role-open-world.mjs:251–258` asserts `/Insane Asylum/`, `/Medicus Animi/`, `/Speculum Mentis/` in `document.body.innerText`. All three are in the **always-rendered** roster: entity names `ImperiumWorld3DView.tsx:512` and `:525`, mapped by the roster at `3394–3429`; no dossier `data-testid` exists. | Remove `setSelectedEntityId(targetEnt)` from `jumpToLandmark`, or break the landmark's selection: the test still passes because the three strings are already on screen in the roster before the click. The claimed "select its dossier" proof is vacuous. | Add `data-testid="world3d-dossier"` with `data-entity-id={selectedEntity.id}` and assert `entity_asylum` (and then `entity_medicus_animi`) plus the CTA; assert the roster alone cannot satisfy the check. |
| **R-11** | **P2** | Focus effect reacts only to `activeVerdict` (`VettingSpeechOverlay.tsx:174–184`, "No initial autofocus"); the hint branch unmounts when `nearAgent` flips (`217–260`); `approachExaminator` flips it (`3049–3061`). The "focus hand-off" test only greps source (`vettingSpeechOverlayUi.test.ts:422–427`). | Tab to "Face Examinator-III", press Enter: the hint (and the focused button) unmounts and the bubble appears with no focus move — `document.activeElement` becomes `<body>`, and the next Tab restarts at the page top (nav). Keyboard context is lost on the primary onboarding path. | When `nearAgent` flips true because of the approach action, focus `speechRef` (or the first reply); keep "no autofocus" only for first mount. Verify with a real DOM focus test. |

**Below the bar (not filed as findings):** `canLaunchCombatMission` returns `allowed: true` for `vetting_duel`
unconditionally (`actionGating.ts:172–174`); every current CTA hides after `duelWon`, so no repro today — add
the guard when touching gating. `SOVEREIGN_BOUNDS` and the E2E localStorage stage edits are not security
boundaries (single-player, by design).

## Missing tests

1. **Click-to-walk / drag guard — zero coverage.** No test to my knowledge dispatches a pointer event to the
   canvas; the E2Es click DOM buttons via `element.click()`. Add `tests/e2e/world3d-interaction.mjs`: real CDP
   `mousePressed`/`mouseMoved`/`mouseReleased` on ground → `world3d-sovereign-state` `MOVE`→`IDLE`; 40 px drag
   → no `MOVE`, no select; right/middle click → nothing; click on Examinator → dossier id `entity_examinator`;
   click-after-drag → no select.
2. **WASD vs dialogue state.** Hold `W` with the bubble open (after R-01: `MOVE`); click-walk out of the 4.4
   radius → bubble becomes the approach hint → `W` works; hold `W`, press Esc → hero must stop under the Pause
   modal; typing in an input/textarea must not move.
3. **Walkability unit tests** (`world3dSimulation.test.ts`): currently `158–170` only asserts clamped x/z
   *inside the rectangle* — a test that passes on water. Add `isWalkableWorldPoint` cases for both islands,
   both bridges, the ocean corners `(27.5, 8)`, `(27.5, 14)`, `(27.5, −24)`, and refuse/route for a
   cross-water click.
4. **Double-click on a pickable / double-click-drag** (unit on the extracted classifier + E2E) — currently
   untested; R-03.
5. **Transition state machine + races.** Extract `nextBattleTransition(prev, theater, screen)` and unit-test
   enter/exit/no re-fire/pause-resume; assert `battleTransition !== null` blocks `Space`/`1–4` and pointer
   input; assert the exit overlay does not let the victory summary be clicked through; test the 240 ms
   reduced-motion path (today only string-checked).
6. **Transition E2E hardening.** MutationObserver-based sticky log, sticky `data-mode`, ≥12 s enter/removal
   budgets for SwiftShader, elapsed time in the error — R-09.
7. **Asylum proof that can fail.** `data-testid="world3d-dossier"` + selected id (`entity_asylum`, then
   `entity_medicus_animi`), an in-canvas Medicus pick, a bridge-respecting walk to the isle, and non-hegemon
   gating of the CTA — R-07/R-10.
8. **Basilica pick test** (or an explicit "not pickable" assertion + copy fix) — only token presence is tested
   (`civicAtmosphere.test.ts:22–51`).
9. **Ink-outline branch:** hardware adds `LineSegments` to the outlined groups, SwiftShader adds none
   (`addInkOutline` early return). The current source-token test cannot catch a broken switch.
10. **Pre-vetting civic posts:** post groups hidden, pickable no longer returns a Sovereign fallback; post
    entity appears on completion.
11. **Real-DOM Escape/focus/overlay tests** (not SSR + regex): Esc in lightbox / duty decision / command
    palette affects only that layer; lightbox focus trap/initial focus/return; focus after "Face
    Examinator-III"; focus after Continue; tab order inside the bubble. Existing overlay tests use
    `renderToStaticMarkup` (`vettingSpeechOverlayUi.test.ts:7`), so effects and focus never run.
12. **Save/load around the transition seams:** `theater='world3d'` round-trip at vetting and post-vetting;
    partial docket + reload with the overlay open; F9 during the 1.08 s transition; loading a `combat` payload
    with stale combat; ensure no orphaned overlay / blank theater. (Normalizer + war-table redirect tests
    exist; these UI seams do not.)
13. **Touch + responsive:** 390×844 tap-to-walk vs one-finger orbit vs pinch; 1366×768; whether bubble +
    verdict clip inside the 80vh / `overflow-hidden` panel at small heights. No mobile viewport E2E exists.
14. **Accessibility labels & reduced motion:** the canvas has no role/accessible name or move/arrival live
    announcement (roster buttons are the fallback); reduced-motion is only token-checked for the world
    (`civicAtmosphere.test.ts`), not exercised.

## Wave-2 task

**"Make the 3D input layer tell the truth: unlock WASD, make land walkable, guard double-click."** One pass,
~3 source files + 1 test.

1. **`src/components/world3d/worldSimulators.ts`** — add `isWalkableWorldPoint(x, z)` (main disc r15.2 @
   (0,1), civic disc r7.2 @ (0,−16.2), asylum disc r4.8 @ (21.5,2), north bridge |x| ≤ 1.4, z ∈ [−14.3, −8.1],
   east bridge x ∈ [13.9, 18.9], z ∈ [0.9, 3.1]); enforce it in `computeSovereignStep` for per-step motion and
   targets instead of the rectangle clamp; add a bridge-waypoint `routeWalkTarget` (or refuse water). Export a
   pure `isCanvasClickSuppressed(downX, downY, upX, upY, button)` so the 5 px/button rule is testable.
2. **`src/components/ImperiumWorld3DView.tsx`** — (a) replace `document.querySelector('[role="dialog"]')` with
   modal-only gating (`[role="dialog"][aria-modal="true"]`, or a `data-world-modal` opt-in), clear
   `pressedKeysRef` on modal/pause, and skip movement input while `body.dataset.state !== 'playing'`; (b) in
   `onCanvasDblClick` resolve pickables first, bail on an entity hit, and reuse the drag guard/ground-target
   helper; (c) fix footer copy; optionally hide the three `postGroup`s until `vetting.completed` (keep
   pickables in sync).
3. **`src/game/world3dSimulation.test.ts`** — the failing-first cases from Missing tests #2–#4: hold-D from
   (10,8) ends on land; click-walk (8,9)→asylum centre is bridge-routed or refused; ocean corners rejected;
   drag >5 px suppressed; dblclick on a pickable leaves `targetX/targetZ` null.
4. **`tests/e2e/vetting-in-world.mjs`** (or a new `tests/e2e/world3d-interaction.mjs`) — **real CDP events**,
   not `element.click()`: boot vetting → 3D; hold `w` with the bubble open and assert
   `world3d-sovereign-state` shows `MOVE`; mouse-click ground → `MOVE`→`IDLE` and the bubble flips to the
   approach hint; 40 px drag → no `MOVE`; click Examinator → dossier `entity_examinator`; double-click
   Examinator → no walk target. Add a tiny `data-hero-pos` test hook if the position needs asserting.

**Acceptance:** `W` moves the hero while the Stage-1 bubble is showing; no sampled hero position inside the
bounds is off land; single-click ground still walks; orbit-drag and double-click-on-entity never walk; 2,006
unit tests + `tsc` stay green; the new tests fail before and pass after; one SwiftShader run of the vetting
E2E stays green (apply R-09 if it is the flaky one).

## Confidence

- **High** — R-01, R-02, R-06, R-07, R-08, R-10: direct reads and measured arithmetic; R-01 is corroborated by
  the E2E waiting for the bubble at spawn and by the overlay test asserting non-modality; R-02 was checked
  against the real `computeSovereignStep` with an `onLand` predicate matching the mesh dimensions.
- **Medium** — R-03, R-04, R-05, R-11: the code paths are explicit but were not executed in a browser this
  pass. R-04 needs input inside the 1.08 s window; R-05 holds regardless of listener order (no capture
  `stopImmediatePropagation`; App never checks `defaultPrevented`).
- **Low / not reproduced** — R-09 (static timing analysis; live E2E blocked by host load). R-07 has a
  design-intent question (should the Asylum be visible before hegemon?); the dead CTA and the stage mismatch
  are factual either way.
- **Not covered:** touch/mobile, real-GPU vs SwiftShader visual parity, LLM prompt/rate-limit bypass, and 2D
  Polity flows beyond the in-world path. No app/test/doc files were modified and no screenshots were written;
  the only artifact is this report. Host load averaged 12–17 during review, so re-run any browser check on an
  idle machine.
