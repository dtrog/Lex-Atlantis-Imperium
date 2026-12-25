# Wave 116 — Lane E: Jungen browser proof + an honest fleet manifest

Date: 2026-12-25. Lane owner: lane-e-harness. Scope: `tests/e2e/jungen-shadow-proof.mjs` (new),
`tests/e2e/fleet-manifest.json`, `tests/e2e/README.md`, `tests/e2e/fleet-manifest.test.mjs` (new),
`docs/screenshots/jungen-shadow-proof-live.png` (new). No engine/component file was touched, no
`data-testid` was added, no git commit was made.

## Verdict

**PARTIAL — the fleet and static gates pass; the browser proof is written and observed green
through its first five stages, but a single fully green run through the post-reload Acta whisper
was NOT observed in this seat.** Lead's time-box (m00758) said: one more retry, then report.

What is proven on disk / in logs:

- Fleet honesty: `tests/e2e/fleet-manifest.json` now lists all 77 `tests/e2e/*.mjs` files (was 71);
  total 77 / suites 7 / harness 6 / manifest 1 / selftest 2 / focused 61 / registeredTests 248.
  The four orphans are registered: `arena-cinematic-wait.mjs` (harness), `arena-verdict-auto.mjs`,
  `immersive-cast-arena-t54.mjs`, `immersive-cast-face-pass-t85.mjs` (focused, group arena-theatre).
  `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass, 0 fail (exit 0).
- `npx tsc --noEmit` → exit 0 (final run 10:25, `TSC_EXIT=0` in `/tmp/lane-e-tsc.log`).
- `npm test` → `ℹ tests 283` / `ℹ pass 283` / `ℹ fail 0`, NPM_EXIT=0 (`/tmp/lane-e-npm-test.log`).
- Browser, steps 1–5 (seed → darkness die → cycle → Zersetzung rite → landed torture strike →
  strike-deed dismissed): observed green with real autosave assertions, see the log excerpt below.
- Round-trip: in the run before the app was rebuilt mid-wave (dist before 10:07) all post-reload
  assertions passed and the test printed `[jungen] reloaded operation method undefined`; after the
  10:07 rebuild the reload reached `[jungen] round-trip campaign nav present` (Quick Resume clicked)
  and the diagnostic showed `state:"playing"`, `nav-tab-polity:page`, no dialog, hit = Polity tab.

What is NOT proven: a single exit-0 run of the whole script. Every complete attempt after the 10:07
rebuild ended in a Chrome/CDP death (`code=1006` WebSocket close; once `chrome exited (code=0)`) at
a moving step — including `[round-trip]`, `[screenshot]` and (final retry) `[rite]`. The exact
failure strings are listed under Evidence; the machine was at load average 113 → 258 with ~69 MB
free RAM, 25–26 Chrome processes and 76–98 `tsx` processes from parallel lane gates at the time.
The step 6 Acta whisper after reload is therefore **UNVERIFIED**, not passed.

## What the proof asserts (file map, `tests/e2e/jungen-shadow-proof.mjs`, 696 lines)

- Constants :30–41 — `JUNGE = 'heir_e2e_jungen'` (Cassian Umbra), `ELITE = 'heir_e2e_jungen_elite'`
  (Draco Umbra), `RITE_ORDER` zersetzung→torture→interrogation→splicing, `RITE_RISE` 18/12/15/20,
  `STRIKE` (torture 90 DA, +12 darkness, +15 heat), whisper prefix `A whisper in the Civic Quarter: `.
- :43 `AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: … })`.
- :57 `hashUnit` — the engine's FNV-1a (`src/game/madchenKeeper.ts:96`) copied so a landed coin can
  be predicted: `hashUnit(cycle|heirId|targetId|method|junge_strike) < chance`.
- :66 `clipWhisper` — the 140-char ellipsis rule of `actaDiurna`.
- :74 `clickTestId`, :84 `readSave` (reads localStorage `lex_atlantis_imperium_slots_v2.autosave`),
  :116 `readDom` (textContent, not innerText: CSS uppercase is presentation only), :171 `openPanel`
  (Polity → Domus & Lineage tab → `jungen-shadow-work` details → BOTH heir cards visible),
  :197 `setStrikeTarget` (native select setter + change), :221 `settleCycleOverlays`,
  :249 `dismissDeedCinematics`.
- `phase = 'seed'` :274 — seeds via the Save/Load dialog: dynasty heirs with a JUNGE (2 drills,
  darkness 0, no rites) and a JUNGE · ELITE (4 drills, graduated, all four rites sealed cycle 1).
- `initial-state` :302 — enrolled/elite data-jungen-state, Drills 2/4 vs 4/4, 0/100, four unsealed
  rites and `jungen-rite-next-${JUNGE}` with data-rite-kind zersetzung + darkness +18, elite all
  sealed, junge strike buttons disabled (not Elite), targets 48.
- `darkness-roll` :346 — DOM-clicks `jungen-darkness-roll-${JUNGE}`; the roll reports via the App
  toast `role=status` (not the strike notice): `Cassian Umbra rolls the darkness die: +12 → 12/100.`;
  autosave: darkness 6..12, `darknessRollCycle === cycle0`, `darknessRollCount === 1`, no operation,
  no dinarii spent. Current rule (jungeTargetOps.ts:201): the die is repeatable — a second roll in
  the same cycle takes the next seed off the counter: +9 → 21/100, `darknessRollCount === 2`, bar
  aria-valuenow 21, no new operation.
- `advance-cycle` :393 — `hud-advance-cycle-btn`; settles the Chancery preflight / Censor's ledger /
  Imperial Briefing (accept → Return to the Imperium), dismisses the awarded deed cinematic with
  Escape or `deed-cinematic-skip`; asserts the nav has no pointer-blocking overlay, cycle 1→2,
  trainingCycles 2→3, `darknessRollCycle` still cycle0 (so the die is fresh).
- `rite` :464 — `jungen-rite-next-${JUNGE}`: mindRites.zersetzung `{sealed:true, cycle:2,
  targetId:'heir_e2e_jungen', beliefErosion:0}`, other rites unsealed, operations[0] kind zersetzung
  with darknessDelta 18 and id `jungen_rite_zersetzung_…`, darkness 21→39, DOM reads 39/100 and
  `Drills 3/4`, next rite is Torture (+12 darkness), notice `seals the zersetzung rite. Darkness
  +18 → 39/100.` and the card ledger `Ops: zersetzung ✓ …`.
- `strike` :506 — predicts the landing target (48 candidates) with `hashUnit`, picks torture or
  zersetzung, real clicks `jungen-strike-<method>-${ELITE}`; asserts the autosave operation
  (kind strike, success true, targetId/targetName, cycle 2, darknessDelta 12, heatDelta 15, detail
  `Torture: landed against …`), elite darkness/heat/lastStrikeCycle/dinarii-90, junge state untouched;
  DOM: strike notice `… lands torture upon Aurelia-VII. Darkness 12/100, heat 15/100.` and
  `strike ✓ <name>` in the elite ledger.
- `strike-deed` :578 — the landed torture mints the brand **Torturer** and opens a second deed
  cinematic; asserts it appears and is skipped (observed `{skipped:1, nav:'clear'}`).
- `screenshot` :597 — `docs/screenshots/jungen-shadow-proof-live.png`, 1440×900, 270406 bytes
  (10:13): cycle 2; Cassian JUNGE Drills 3/4, 39/100, `1. ZERSETZUNG · SEALED`, `2. TORTURE ·
  UNSEALED`, purple button `SEAL THE TORTURE RITE · DARKNESS +12`; Draco JUNGE · ELITE Drills 4/4
  with all four rites sealed; the strike notice as a banner; toast still showing the strike message.
- `round-trip` :608 — `driver.resetAndBoot('', { clearStorage: false })` → title → Quick Resume →
  nav `Campaign Theaters` → `openPanel` → asserts cycle 2, darkness 39, one operation, training 3,
  zersetzung sealed/cycle 2/targetId, darknessRollCycle 1, elite darkness 12, heat 15, operation
  round-trip (kind/success/target/cycle/deltas/detail), dinarii, DOM 39/100, Torture next, `Drills
  3/4`, elite `strike ✓ <name>`, elite state.
- `acta` :664 — after the reload: clickNavTab 3D Imperium → `world3d-view` → `world3d-acta-diurna` →
  roster row `world3d-roster-entity_acta_diurna` → dossier `data-entity-id="entity_acta_diurna"`;
  five `acta-diurna-line-*` lines, one of them the exact whisper
  `A whisper in the Civic Quarter: Aurelia-VII is said to have fallen silent.` (torture ending),
  `doesNotMatch /undefined|NaN|\[object Object\]/` on the whole block. **Not reached post-reload.**
- :677 catch prints the phase, CDP fatal info, browser errors and the autosave snapshot.

## Evidence inspected

### Browser runs (`E2E_CHROME_NO_SANDBOX=1`, from the repo root)

| run | command | outcome |
|---|---|---|
| 1st (build) | `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1 node tests/e2e/jungen-shadow-proof.mjs` | rebuilt stale dist; failures fixed: innerText uppercase rank, roll notice → toast, method dropped by the normalizer, overlay on nav |
| pre-rebuild | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs` | steps 1–5 + round-trip asserts + `reloaded operation method undefined`; then `E2E FAIL [acta]` WS close 1006 at clickNavTab 3D |
| post-rebuild | same | green to `strike deed {skipped:1, nav:'clear'}` + screenshot; `E2E FAIL [round-trip]` `chrome exited (code=0, signal=null) — CDP Input.dispatchMouseEvent (#145) aborted while in flight` |
| + logs | same | green to `round-trip {title screen reached, Quick Resume visible, clicked Quick Resume, campaign nav present}`; `E2E FAIL [round-trip]` WS close 1006 at `Input.dispatchMouseEvent (#147)` (openPanel nav click) |
| probe copy | `node /tmp/jungen-probe2.mjs` | `after resume diag {state:'playing', nav-tab-polity:'page', view3d:false, dialogs:[], canvases:3, hit:'BUTTON.nav-tab-polity'}` OK; a second run died at `[screenshot]` `Page.captureScreenshot refused: browser connection is dead` |
| final retry | same as above | green through `cycle {cycle:2, drills:3}`; `E2E FAIL [rite]` WS close 1006 `CDP Runtime.evaluate refused: browser connection is dead` in `readSave` (line 85, from line 473) |

Excerpt of the best run (10:13, `/tmp/jungen-shadow-proof.log`):

```
[jungen] initial {"cycle":1,"targets":48,"junge":"enrolled","elite":"elite"}
[jungen] roll {"roll":12,"secondRoll":9,"darkAfterRolls":21,"cycle":1,"toast":"Cassian Umbra rolls the darkness die: +12 → 12/100. The Atlantis Jungen shadow deepens.×"}
[jungen] cycle overlays {"settledOverlays":["accept-briefing","return-from-briefing"],"deedsSkipped":1}
[jungen] cycle {"cycle":2,"drills":3}
[jungen] rite {"zersetzung":{"sealed":true,"cycle":2,"targetId":"heir_e2e_jungen","beliefErosion":0},"darkness":39}
[jungen] strike {"method":"torture","target":"Aurelia-VII","darkness":12,"heat":15,"tried":[{"method":"torture","target":"agent_aurelia","success":true}]}
[jungen] strike deed {"skipped":1,"nav":"clear"}
[jungen] screenshot docs/screenshots/jungen-shadow-proof-live.png
[jungen] round-trip title screen reached
[jungen] round-trip Quick Resume visible
[jungen] round-trip clicked Quick Resume
[jungen] round-trip campaign nav present
```

Every failing run ended with `BROWSER ERRORS {"consoleErrors":[],"exceptions":[]}` — no page error,
only the transport/process death. `driver.close()` was always reached (finally). No crash report was
found in `~/Library/Logs/DiagnosticReports` for the Chrome exits.

### Probes (temporary, /tmp only)

- `/tmp/remount-probe.mjs`: autostart → `world3d-view` → clickNavTab Polity → clickNavTab 3D →
  `REMOUNT_OK` (a plain 3D→Polity→3D remount does not kill Chrome).
- `/tmp/resume-probe.mjs`: autostart → autosave → `resetAndBoot('', {clearStorage:false})` → title →
  Quick Resume → nav → `RESUME_OK state playing`, exit 0.
- `/tmp/jungen-probe2.mjs` (copy of the proof, stops after resume): state dump above, exit 0.
- Load while the failures happened: `10:17` 113.69, `10:19` 158.62, `10:21` 210.83, `10:24` 258.39;
  `vm_stat` free 4311 pages × 16 KB ≈ 69 MB; 25–26 `chrome` processes. This is the working
  hypothesis for the deaths (resource starvation of a headless Chrome under parallel lane gates),
  NOT a proven root cause.

### Static gates

- `node --test tests/e2e/fleet-manifest.test.mjs` → `tests 3`, `pass 3`, `fail 0`, exit 0.
- `npx tsc --noEmit` → `TSC_EXIT=0` (10:25).
- `npm test` → `tests 283`, `pass 283`, `fail 0`, `NPM_EXIT=0` (10:08, `/tmp/lane-e-npm-test.log`).
- `node --check tests/e2e/jungen-shadow-proof.mjs` → SYNTAX_OK.

## Findings

1. **The save normalizer drops `operation.method`.** `createSavePayload` calls
   `normalizeCampaign(campaign, safeLaws)` (`src/game/saveSystem.ts:2114`); `normalizeJungenRecord`
   (`src/game/saveSystem.ts:1595`) maps each operation at :1644–1658 with id, kind, targetId,
   targetName, cycle, success, darknessDelta, heatDelta, detail — never `method` (the record written
   by `jungeStrike`, `src/game/jungeTargetOps.ts:455`). The autosave therefore never stores it; the
   story falls back to the detail label. The test tolerates both (`if (strikeOp.method !== undefined)`
   assert equal; logs `reloaded operation method undefined`). App code NOT changed.
2. **The darkness-die answer is a toast, not a panel notice.** `SchoolStrikePanel` sets its notice
   only for strikes; the roll path goes through `setSystemToast` (`src/App.tsx:794–799`, markup
   :5216–5229, role=status, auto-dismiss 4200 ms). The test reads the toast right after the click.
3. **A cycle stacks overlays and the landed strike opens a second cinematic.** Accepting the
   Imperial commission (auto-opened by `App.tsx:658–664` when a new mission is offered) awards a deed,
   whose `DeedCinematic3D` (data-testid `deed-cinematic`, Escape closes when skippable) blocked the
   nav; the landed torture then mints the brand **Torturer** and opens another one. The test settles
   them via `settleCycleOverlays()` (:221) and `dismissDeedCinematics()` (:249). Earlier the first
   screenshot accidentally captured that cinematic; the current PNG is the Jungen panel (inspected).
4. **The darkness die became repeatable mid-wave** (wave-117 brief, user m01064): `rollJungeDarkness`
   (`src/game/jungeTargetOps.ts:201`) now reads `darknessRollCycle`/`darknessRollCount` and feeds the
   count into the seed (`…|junge-darkness-roll|N`); `src/game/types.ts:633`, `saveSystem.ts:1718–1719`.
   `src/components/SchoolStrikePanel.tsx` dropped the per-cycle disable. The test was re-adapted:
   12 + 9 → 21 and `darknessRollCount` 1→2 with assertions.
5. **After Quick Resume the app is already on the Polity theater** (`nav-tab-polity`
   `aria-current=page`, 3 canvases, no dialog). `openPanel` no longer re-clicks the active tab
   (test-only change, :171); it moves straight to the Domus & Lineage subtab via a DOM click.
6. **Chrome/CDP deaths are the only reason the final assertions are unproven.** They hit different
   await points (click, screenshot, evaluate) and once exited code 0 during a click; no page
   exception was ever recorded. Suspected environment (load 113–258, ~69 MB free), not proven.
7. **Fleet drift** (Wave 115 seat 10): 75 `.mjs` on disk vs 71 manifest vs 71 README. Now 77/77/77:
   the four orphans are registered (see manifest lines 397–412) plus `jungen-shadow-proof.mjs`
   (:417, focused, group civic-domus-dark-verbs) and `fleet-manifest.test.mjs` (:422, selftest).
   Counts moved 71→77 total, 57→61 focused, 5→6 harness, 1→2 selftest (`fleet-manifest.json:6–14`).
   README inventory :7–9, harness table row :46, `## Focused standalone proofs (61)` :51, tail :144.
   Validator (`tests/e2e/fleet-manifest.test.mjs`, 111 lines, no browser): :35 disk set == manifest
   set (no dupes); :45 counts vs entries/kind tallies and README inventory regex; :72 README group
   lists vs manifest focused groups. No orphan file was deleted.

## Files changed (Lane E only)

- `tests/e2e/jungen-shadow-proof.mjs` — NEW, 696 lines (focused proof, group civic-domus-dark-verbs).
- `tests/e2e/fleet-manifest.test.mjs` — NEW, 111 lines, 3 node:test cases (honest-fleet guard).
- `tests/e2e/fleet-manifest.json` — +6 entries, counts (total 77 … focused 61), note, generated date.
- `tests/e2e/README.md` — inventory line, harness rows, focused heading (61), 4 names added to the
  arena (3) and civic (1) group lists, tail count.
- `docs/screenshots/jungen-shadow-proof-live.png` — NEW, 1440×900, 270406 bytes (pre-reload).
- `docs/gamedev-team/wave-116/lane-e-harness.md` — this report.

Temporary artefacts (not committed, outside the repo): `/tmp/update-fleet-116.mjs`, `/tmp/remount-
probe.mjs`, `/tmp/resume-probe.mjs`, `/tmp/jungen-probe2.mjs`, `/tmp/jungen-shadow-proof.log`,
`/tmp/lane-e-tsc.log`, `/tmp/lane-e-npm-test.log`.

## Unverified

- A single exit-0 run of `tests/e2e/jungen-shadow-proof.mjs` (step 6 Acta whisper after reload and
  the closing asserts) — never observed end to end after the last edits. The whisper text itself is
  computed from the app rule in the test; the DOM assertion was reached only before the reload.
- Whether Chrome's death is purely load-induced (no root cause proven; no crash report found).
- The screenshot is pre-reload (the post-reload panel was not re-captured).
- The test is a standalone focused proof and is not wired into `run-e2e.mjs` tiers (by convention
  for focused proofs); it was not run via the suite runner.
- Concurrent lanes kept editing `src/App.tsx`, `src/components/SchoolStrikePanel.tsx`,
  `src/game/jungeTargetOps.ts`, `saveSystem.ts`, `types.ts` during this lane; the last green
  `tsc`/`npm test` are from 10:25/10:08 and include their changes.

## Wave-2 task

**W2-JUNGEN-E2E-HONEST-GREEN-116-01 — re-run the Jungen shadow proof on an idle machine to record one exit-0 run through the Acta whisper and the reload round-trip, and save its full log as the evidence artefact.**

## Confidence

High for the fleet/static gates (observed: validator 3/3, tsc exit 0, npm test 283/283, counts and
README cross-checked by the new test). High that the first five browser stages hold (seen in
repeated runs with autosave + DOM assertions). Low for the full browser pass: the last two stages
die on transport loss under machine load; treat them as unverified until one clean run exists.

Footer: no app behaviour changed (no engine/component edit by Lane E, no data-testid added); no git
commit. Fleet manifest/README/test edits and the screenshot are Lane E's own deliverables.
