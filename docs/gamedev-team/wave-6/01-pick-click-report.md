# Wave 6 — Pick-by-click proof (`tests/e2e/world-click-pick.mjs`)

**Owner:** pick-click · **Task:** task-34 · **Verdict: PASS — no app bug found, no app/world source edited.**

## What the test proves

A real CDP mouse click (`Input.dispatchMouseEvent` mouseMoved → mousePressed → mouseReleased, sent by
`driver.cdp.mouseClick`) on the Three.js canvas raycasts a pickable and drives the dossier — not a roster
button, not a landmark chip.

Flow in `tests/e2e/world-click-pick.mjs`:

1. `resetAndBoot('?autostart=1', { unlockStage: 'citizen' })`, `navigateToWorld3D()`, wait for the
   `world3d-landmark-overview` chip and `civic_quarter.glb`.
2. Click the **Imperium Overview** landmark chip (camera only) to pin the camera to
   `LANDMARK_CAMERAS.overview` (`pos [2.5, 26, 36]`, `target [2.4, 1.0, -4.2]`, FOV 44 in
   `ImperiumWorld3DView.tsx:284`); dismiss the autosave toast via its `aria-label="Dismiss notification"` button.
3. Project the arena sand-floor centre (world `(10.2, 0.16, 6.2)`, `ARENA_CENTER_WORLD`; arena group attached
   as `entity_gladiator_arena` at `ImperiumWorld3DView.tsx:2064`) through that camera into canvas-relative
   pixels (three.js `PerspectiveCamera` basis + vertical FOV; aspect = canvas w/h read at runtime).
4. Assert `document.elementFromPoint(x, y)` is the world canvas (no DOM overlay intercepts the point), then
   send the real mouse click and wait for `[data-testid="world3d-dossier"]` `data-entity-id` to become
   `entity_gladiator_arena`.
5. **Double-click** the same point (`mouseClick` count 1 + count 2, i.e. real `click`/`dblclick`): poll for
   550 ms that `[data-testid="world3d-sovereign-state"]` never shows `MOVE` and the dossier stays on the arena
   (`onCanvasDblClick` returns early on a pick hit, `ImperiumWorld3DView.tsx:5193-5207`).
6. Click **open plaza ground** (world `(0, 0, 10.5)`): HUD flips `Sovereign: IDLE` → `Sovereign: MOVE`, the
   dossier stays on `entity_gladiator_arena` (ground clicks walk, they don't select), then the hero reaches the
   target and HUD returns to `Sovereign: IDLE`.
7. Capture evidence: canvas stats non-blank + full-page screenshot `docs/screenshots/world-click-pick-live.png`;
   `clearErrorsAndAssertClean('world-click-pick')`.

## Result (last run, `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-click-pick.mjs`, elapsed 7,788 ms)

| Field | Value |
| --- | --- |
| Canvas client rect at pick | x 261, y 89.5, 1147 × 720 (aspect 1.5931) |
| Arena projected ratio | u 0.6551, v 0.6976 |
| **Arena click point (client)** | **(1012.4, 591.7)** |
| Dossier before click | `entity_examinator` |
| Dossier after click | **`entity_gladiator_arena`** |
| Dossier text after click | “GLADIATOR ARENA · Amphitheatrum · Gladiator Duel & Arena Lion · Murmillo vs Retiarius · 0 Arena Triumphs …” (no NaN/undefined/null) |
| HUD after single click | `Sovereign: IDLE` |
| Double-click | `walkedOnDouble: false`, dossier still `entity_gladiator_arena`, HUD `Sovereign: IDLE` |
| **Open-ground click point (client)** | (773.2, 666.3) — ratio u 0.4465, v 0.801, world (0, 0, 10.5) |
| HUD during ground walk | **`Sovereign: MOVE`** (observed, then `Sovereign: IDLE` after arrival) |
| Dossier after ground click | unchanged `entity_gladiator_arena` |
| Canvas capture | 1147 × 720, nonBackgroundRatio 0.9467 (not blank) |
| Evidence screenshot | `docs/screenshots/world-click-pick-live.png` — 1440 × 1704, 961,625 B, sha256 `68bfedb435869ec3fbb31c92803cfc535f31550e2b09270f552d3afcaa25d322` |
| Console / page errors | none (`clearErrorsAndAssertClean` passed) |

The screenshot shows the overview world with the **Gladiator Arena** dossier card (tag `GLADIATOR ARENA`,
“Amphitheatrum Gladiator Duel & Arena Lion”) beside the roster, after the canvas click. Both the passing run
and an earlier run after a capture-only change passed (2/2); the same sequence also passed in a scratch probe.

## Findings / notes for the wave

- **No app bug to fix.** The raycast pick path (`onCanvasClick` → `raycaster.intersectObjects(runtime.pickableObjects, true)`
  → `hits[0].object.userData.entityId` → `selectEntityCallbackRef`, `ImperiumWorld3DView.tsx:5160-5183`) behaves as
  documented. The dblclick early-return on pickables and the ground-walk fallback both work through real mouse events.
- **Camera state matters.** With the `unlockStage: 'citizen'` flow the world mounts on the vetting close-up
  (`initialLandmark` uses `campaign.vetting.completed`, `:584`), not overview; a first scratch attempt at overview
  coordinates without clicking “Imperium Overview” hit `entity_palace_holo`/`entity_sovereign`. The test therefore
  always clicks the overview chip first and asserts the selected entity only after that.
- **Pick-point choice matters.** The overview projection puts world `(0.5, 0, 4.5)` on the Psychiatrist office
  pavilion (`entity_office_psychiatrist` at `(0, 4.4)`); the test’s open-ground point `(0, 10.5)` sits between the
  civic posts and The Marble and is clear of every static pickable.
- **Test coupling (low risk, deliberate):** projected pixel positions come from the overview camera constants
  + FOV 44 + vertical-FOV math, and the canvas rect is read at runtime. If `LANDMARK_CAMERAS.overview` or the camera
  FOV changes, the projected point moves — update `OVERVIEW_CAMERA` / `ARENA_PICK_WORLD` in the test. The test
  guards this fail-soft: it checks `elementFromPoint` is the canvas and reports the exact failed click point in
  the assertion message.
- Runtime ~7.8 s including boot, below the 25 s macOS non-foreground Chrome budget. Only one Chrome instance.

## Files changed (within task-34 write scope)

- `tests/e2e/world-click-pick.mjs` — **new** focused E2E (projection helper + real click / double-click / ground-walk / capture).
- `docs/screenshots/world-click-pick-live.png` — **new** evidence capture (1440 × 1704).
- `docs/gamedev-team/wave-6/01-pick-click-report.md` — **new** this report.
- `tests/e2e/app-driver.mjs` — **not touched** by this task (it shows as modified in `git status` from another
  teammate’s work; reusing existing `mouseClick`/`mouseDoubleClick`/`getCanvasInfo`/`captureCanvasPng` needed no
  helper changes). `npm run lint` was therefore not run for this task.

## Reproduce

```bash
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-click-pick.mjs
```

Prints a single JSON object `{ ok: true, pick, doubleClick, walk, canvas, screenshot, elapsedMs }`; exits 0.
JSON result of the recorded run (no extra `.json` file is in the task write scope, so it is inlined here):

```json
{
  "ok": true,
  "pick": {
    "clickClient": { "x": 1012.4, "y": 591.7 },
    "ratio": { "u": 0.6551, "v": 0.6976 },
    "canvas": { "x": 261, "y": 89.5, "width": 1147, "height": 720 },
    "beforeEntityId": "entity_examinator",
    "afterEntityId": "entity_gladiator_arena",
    "dossierText": "GLADIATOR ARENA Amphitheatrum Gladiator Duel & Arena Lion ♪ SPEAK Murmillo vs Retiarius · 0 Arena Triumphs Live cyber-Roman gladiator spectacle, auto-resolved i",
    "hud": "Sovereign: IDLE"
  },
  "doubleClick": { "walkedOnDouble": false, "entityId": "entity_gladiator_arena", "hud": "Sovereign: IDLE" },
  "walk": {
    "clickClient": { "x": 773.2, "y": 666.3 },
    "ratio": { "u": 0.4465, "v": 0.801 },
    "hudDuringWalk": "Sovereign: MOVE",
    "hudAfterWalk": "Sovereign: IDLE",
    "entityIdUnchanged": "entity_gladiator_arena"
  },
  "canvas": { "width": 1147, "height": 720, "nonBackgroundRatio": 0.9467402886757725 },
  "screenshot": {
    "path": "docs/screenshots/world-click-pick-live.png",
    "width": 1440,
    "height": 1704,
    "nonBackgroundRatio": 0.4756251630151278
  },
  "elapsedMs": 7788
}
```
