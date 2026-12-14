# 16 · Wave 4 — Browser Proof (E2E under the agent sandbox)

Wave 4 was a verification-and-fix wave: unlock the real browser E2E harness under the agent
sandbox, cover the new arena/world surfaces with real clicks, and fix the two player-facing bugs
the browser immediately found.

## 1. Harness: opt-in no-sandbox Chrome

`tests/e2e/cdp-client.mjs` now reads `E2E_CHROME_NO_SANDBOX=1` and, only when set, adds
`--no-sandbox --disable-setuid-sandbox --disable-gpu-sandbox --disable-dev-shm-usage` to the
headless Chrome launch. Default runs keep Chrome's sandbox. Without this, the agent sandbox killed
Chrome before CDP could attach (`sandbox initialization failed: Operation not permitted`).

Documented in `CLAUDE.md` (E2E command line), `README.md`, and the `run-e2e.mjs` usage header.
Verified first with the existing `T1-F6-01` hotkey test (PASS), then with the new suite.

## 2. New browser tests — `tests/e2e/living-arena.e2e.mjs`

Registered in `run-e2e.mjs`; tier 1, track `living_arena`; filter `--filter="LA-"`.

- **LA-01** boots a hegemon campaign, launches a normal **Gladiator Games** card and asserts the
  arena show surfaces are actually painted: `barker-box`, `crowd-meter`, `crowd-demand`
  (label + live progress), `arena-career` (title + ledger), `arena-wager`. It then picks the Win
  market and a 25 DA stake, asserts the placed summary (`data-kind=win`, `data-amount=25`), and
  checks the locked odds are inside `1.4–3.5`.
- **LA-02** boots hegemon, asserts the HUD Dispatches button exists, advances cycles (handling the
  ledger digest/briefing modals), waits for a pending dispatch count > 0, opens the drawer, asserts
  real `world-dispatch-card` elements and no empty state, clicks the first enabled response, and
  asserts the dispatch was consumed (card count drops / empty state) or the challenge launched a
  bout. It closes the drawer cleanly.

Results (with `E2E_CHROME_NO_SANDBOX=1 --swiftshader`):

```
LA-01 PASS (~21 s)
LA-02 PASS (~7 s)
Total: 2/2 passed
```

## 3. Bugs the browser found (both fixed)

### 3.1 The wager dock was unreachable (LA-01, first run)

`launchCombatMission` / the spectator launchers call `executeNpcAlliesTurn(...)` before the first
render, and that sets `lastActionSeq > 0` while the bout is still on turn 1. Both
`placeArenaWager` and the dock's `wagerDockOpen` required `!lastActionSeq`, so no real player could
ever place a wager. Fixed by keying eligibility on **player phase + turn 1** (the opening ally
exchange is not a player action); `hasActed` was removed. The unit test that pinned the old
behaviour now asserts the turn-1 opener still allows a wager; the arena guide was corrected.

### 3.2 Barker/crowd meter were hidden in the normal Gladiator Games (LA-01, second run)

`barker-box`, `crowd-meter` and the finisher banner were rendered only inside
`{combat.spectacle && …}`. `spectacle` is true only for spectator/own-fighter cinematic cards
(`createCombatEncounter` sets `spectacle: Boolean(options?.spectatorBout)`), so the main tactical
Gladiator Games card showed none of the Wave 1 show HUD. Fixed: the show HUD now renders for every
`missionType === 'gladiator_games'` card; the pre-fight card bill and intro overlay remain
spectacle-only. In tactical mode the crowd meter is offset below the top mode pill and the barker
sits lower on the right (`md:top-16`) to avoid the buff badge. No new props.

## 4. Regression E2E (existing arena suite)

Run with the same env flag and `--swiftshader`, filter
`Gladiator Games renders animated Murmillo|AP-Only 3D Combat end-to-end|Defeating final enemy transitions|Gladiator Arena Fight renders animated articulated`:

- `T1-F1-04` Gladiator Games renders animated Murmillo, Retiarius, Arena Lion — **PASS**
- `T1-F5-03` Defeating final enemy transitions battle to Claim Victory & Loot — **PASS**
- `T1-F7-02` Gladiator Arena Fight renders animated articulated gladiators and Arena Lion — failed
  in the 3-test run with `CDP WebSocket closed while waiting for Input.dispatchMouseEvent` (Chrome
  process died under accumulated SwiftShader load), then **PASSED alone** (16.7 s). Treated as a
  harness resource flake, not a product regression; the runner's recycle threshold could be
  lowered for heavy WebGL tests in a future pass.

## 5. Final checks

- `npm run lint` — clean.
- `npm test` — **1130 / 1130 pass**.
- `npm run build` — green (pre-existing chunk-size advisory only).
- New E2E files/lines: `tests/e2e/living-arena.e2e.mjs`; `cdp-client.mjs`; `run-e2e.mjs`.
- Fix files: `src/game/arenaWager.ts` (+ test), `src/components/CombatArena3D.tsx`,
  `docs/arena-breeding-gambling.md`; docs: `CLAUDE.md`, `README.md`.

## 6. Residuals

- The E2E no-sandbox path is opt-in and must be set in sandboxed environments; ordinary CI keeps
  Chrome's sandbox.
- SwiftShader multi-test runs can still crash Chrome between tests; single-test reruns pass.
- Not yet covered in the browser: the verdict card after a real victory, intervention buttons, and
  the full living-world response flow for every dispatch kind (LA-02 covers the first enabled
  response only).
