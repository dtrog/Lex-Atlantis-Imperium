# Returning from the Show to the Living Arena

A gladiator show launched from the world used to finish in the Polity tab. The **Return to Arena** action now returns to the 3D Imperium with the Amphitheatrum focused, its beasts loaded and the arena’s entrance prompt ready. The distinction is carried by the combat state, not by which UI happens to be on screen.

## The two exits

- The world launch calls `launchCombatMission(..., theatreOnOpen=true)` and adds `arenaOrigin: 'world3d'` to the started arena show (`src/App.tsx`, around lines 1197–1235). The origin is copied into the combat state so a later simulation tick cannot lose it.
- `handleConcludeCombat` computes `returnToWorldArena = combat.missionType === 'gladiator_games' && combat.arenaOrigin === 'world3d'` (around line 1890). Only that origin returns the theatre to `world3d`. A show opened from Polity continues to resolve through the Polity arena, and its in-flow `combat-conclude` button remains the control.
- The world hand-off is a **one-shot nonce**. Concluding increments `arenaReturnFocusNonceRef`, stores `{ landmarkId: 'gladiators', nonce }` and passes it to the remounted `ImperiumWorld3DView`. Its effect calls `jumpToLandmark('gladiators')` once, then `onArenaReturnFocusHandled` clears the request. The active camera and its arena-focus diagnostics are visible as `data-world-active-landmark="gladiators"` and `data-world-arena-focus="1"`.

![The world-origin return: Amphitheatrum, the real-time entrance prompt, the lion and hound loaded, and the two armed Mädchen at the yard](/Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/screenshots/arena-return-world-live.png)

## Measured browser result

The final run of `tests/e2e/arena-return.mjs` completed all phases with exit code 0. It runs a real show from the world, presses the fullscreen theatre’s **Return to Arena** header control, finishes the battle summary with **Continue**, and checks the remounted view.

- World terminal phase: `victory`; control `arena-theatre-return`; visible `true`.
- After Continue: `view:true`, `hasCombat:false`, `hasPolityArena:false`, `active:"gladiators"`, `focus:"1"`. The control has been consumed (`hasContinue:false`).
- The returned world has **36/36** high-resolution actors applied, includes `lion` and `hound` in its loaded set, **50 skeletal animators**, **20 bones**, and non-zero motion (about 0.036 in the recorded run). Its world canvas is 1147×720 with body overflow empty.
- Polity negative control: its verdict offers the legacy **The Crowd Roars — Return to the Arena** control (`combat-conclude`). Pressing it lands on the Polity arena tab (`hasPolityArena:true`, `view:false`), with no lingering combat canvas. Both paths are therefore distinct rather than one being substituted for the other.

The screenshot above is refreshed by that same E2E run. Evidence and SHA-256 hashes for the guide, screenshot, test and changed source files are in [arena-return-humiliation-ledger-proof.json](art/arena-return-humiliation-ledger-proof.json). The broader real-time theatre contract remains in [the arena theatre guide](arena-realtime-theatre-and-fatality.md).

## Limits

- The focus request is intentionally one-shot: calling the callback clears it, so later unrelated arena mounts do not steal the camera.
- The browser proof uses headless software WebGL at 1440×900; the fullscreen theatre there is the CSS fixed fallback, not proof of native browser fullscreen.
- The Polity fallback is a negative control for origin routing, not an assertion that Polity’s own show layout matches the world-launched theatre.