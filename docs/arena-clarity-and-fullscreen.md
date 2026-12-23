# Arena Clarity, Canonical Gender and Full-Screen Battles

> **Later pass for the real-time show:** the edge-to-edge theatre now has slim side-sheet overlays instead of a scrollable HUD, continues full-size after victory, dims its holo-ritual and nameplates for the skinned cast, and adds a staged Slay fatality. See [the real-time arena guide](arena-realtime-theatre-and-fatality.md).

The tactical arena now reads more clearly when the fight is the point. It also resolves two role-gender mistakes at the canonical source, and any battle can become an edge-to-edge viewport with one control. Everything here composes with the existing arena focus mode and all the old briefing, wager, crowd and ceremony interfaces remain available when requested.

## 1 · Mädchen are female; Unterkind are male

`src/game/combatEngine.ts` exports two small canonical helpers:

- `canonicalSpectatorGender(kind, fallback)` forces `madchen → 'female'` and `unterkind → 'male'`, and leaves other bout kinds on their existing fallback.
- `canonicalRoleGender(roleTag, fallback)` reads the role label (case-insensitive, including **Mädchen** and **Unterkind**) and applies the same precedence for records already in a save.

The player's Mädchen spectator branch now uses the canonical value instead of copying an heir gender. The `unterkind_practice` bout-stat template had the stale value `gender: 'female'` and now says male; the roster push lets the fighter kind override stats so a Mädchen bout cannot inherit the wrong value. Enemy results already had the right pair and remain unchanged.

The correction also reaches the presentation layer: `CombatArena3D` calls `canonicalRoleGender` before `skeletalModelForCombatUnit`, `buildCombatUnitRig` and `resolvePortraitForUnit`. A Mädchen gets the female vanguard skinned body and female portrait; an Unterkind gets the male citizen body and portrait. This repairs a legacy encounter that was created with a stale `gender` field without mutating saves. `src/game/spectatorGender.test.ts` exercises the pure helpers and the source wiring; the extended combat-engine tests confirm that a seeded roster Unterkind is male and the relevant Mädchen is female. Other categories (child_ludus, prisoner, asylum, generic ally) are left to their existing rules.

## 2 · Clean Field, Battle Intel and Full-Screen

The battle header in `CombatArena3D.tsx` (ordinary and spectacle battles) gains these controls:

- **Full Screen Battle / Exit Full Screen** (`combat-fullscreen-toggle`). It calls the element Fullscreen API on the arena root and also sets a full-viewport fixed shell as a fallback, so it works in a tab where native fullscreen is refused.
- **Clean Field / Full HUD** (`combat-clean-toggle`). Clean Field hides non-essential battle chrome while keeping the essential tactical controls.
- **Battle Intel / Hide Intel** (`combat-intel-toggle`) appears in Clean Field. It opens the advice, hostile telegraphs, chronicle and briefing cards when wanted, and widens the right side from 280 px to 350 px.

Entering full screen also enables Clean Field and remembers the previous clean state; leaving restores it. The root reports `data-battle-fullscreen`, `data-battle-clean` and `data-battle-intel` (closed/open). In Clean Field the following are display-hidden but stay in the DOM for keyboard tests and the old selectors: the instruction line, companion guidance, hostile-intent telegraph list, battlefield chronicle and the briefing/wager/campaign cards marked `data-battle-quiet`. The roster, unit cards, move button, ability buttons, End Turn button and all 30 3D radar tile buttons stay visible. The full-screen shell is `position: fixed; inset: 0; z-index: 1000; height: 100dvh` with safe-area padding; body scroll is locked while active. Escape is captured in the capture phase, exits the battle view and stops the app-level Escape handler from opening the Campaign Suspended modal. Unmounting also exits native fullscreen.

![Full-screen battle with the Clean Field: the stage spans the viewport, the roster and abilities remain below, and only the tactical radar occupies the right rail](screenshots/battle-fullscreen-clean-live.png)

![The same full-screen battle with Full HUD chosen: the advice, hostile intents and chronicle return without leaving the edge-to-edge view](screenshots/battle-fullscreen-hud-live.png)

![Battle Intel opened inside clean full-screen: telegraphs and guidance return in a wider aside while the stage still dominates](screenshots/battle-fullscreen-intel-live.png)

`tests/e2e/battle-fullscreen.mjs` passes in real Chrome at 1440×900. Before entering, it measured a normal in-page root at x=260, y=88, 1149×1081 and four visible quiet blocks. After clicking Full Screen Battle it measured **1440×900 at x=0, y=0**, computed position `fixed`, z-index 1000, `overflow: hidden` on body, **0** visible quiet blocks, 30 visible radar tiles, 4 visible ability buttons, and move/End Turn still visible. The right aside narrowed from 372 px to 280 px and returned to 350 px with Battle Intel open; document scroll width stayed at 1440 px with no horizontal overflow. Escape returned the root to its static 1149×1081 layout, restored Clean Field to its previous false value, unlocked body scroll and left no pause modal (`#pause-modal-title` absent). A second full-screen entry exited cleanly with the button. The script captured the three screenshots above.

## 3 · Verification and limits

- Focused new unit checks: `src/game/battleTheatre.test.ts` (fullscreen state, CSS edge-to-edge, Clean Field selectors, capture-phase Escape and body scroll lock), `src/game/spectatorGender.test.ts` and the extended combat-engine assertions. The full gate is `npm run lint && npm test` — **2,297 tests, 2,297 pass, 0 fail**.
- Real Chrome: `node tests/e2e/battle-fullscreen.mjs` exits 0 and prints the geometry/visibility evidence; `node tests/e2e/skeletal-battle.mjs` separately proves the skinned cast still drives move/attack/hit through the same battle. Existing arena focus mode and its pinned stylesheet markers were kept intact; a new separate style block supplies the clarity rules.
- **Limits.** Headless Chrome reported `document.fullscreenElement === null` after the clicked request, so the native top-layer transition was not observed here; the passed evidence is the edge-to-edge fixed shell with the Fullscreen API call still wired and guarded. In a normal visible browser the user gesture should be accepted only by the browser's own policy; if refused, the same full-viewport fallback remains. The Clean Field preserves all essential actions, but very narrow mobile windows still need scrolling for the roster; the tested viewport is 1440×900.
