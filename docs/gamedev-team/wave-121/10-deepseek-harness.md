# Wave 121 — Harness: the whisper is green, the ghost stage dies at the 3D hand-off

## Verdict

**PARTIAL.** The reordered Acta hand-off is proven in a real browser: 121a printed `JUNGEN_SHADOW_PROOF_OK` and the whisper read from the fifth `acta-diurna-line-*`.

The Wave 121 harness extension — walking-ghost seed, ghost strike, and the rendered stage assertions for `world-stage`, `world-stage-technique`, `world-stage-gang`, `world-stage-ghost` at `impact`/`hold`, then `restored` — is written and syntax-clean but has **not** gone green.

Every run after the extension dies at `stage-open` with CDP 1006 at the moment the page mounts the 3D world. The chips are browser-**Unverified**; only seat-08's unit/SSR proof stands behind them.

## Evidence inspected

- `docs/gamedev-team/wave-121/00-brief.md` (60 lines) — contract and ownership.
- `tests/e2e/jungen-shadow-proof.mjs` — now 1066 lines (was 860 at the green 121a run).
- `tests/e2e/app-driver.mjs:311-323` — `npm run build` only on `build || !dist/index.html`.
- `tests/e2e/cdp-client.mjs:318-347` — launch flags and the swiftshader option.
- `tests/e2e/README.md` (144 lines at read) and `tests/e2e/fleet-manifest.json` counts: 78 files, 62 focused, 248 registered tests.
- `src/components/ImperiumWorld3DView.tsx:9860` stage root, `:9914` technique chip, `:9923` gang chip, `:9934` ghost chip, `:9944` skip, `:7063-7064` `__lexWorldStageQa`.
- `src/App.tsx:4024` `openWorldStage` in `onJungeStrike`, `:4038-4039` `ghost` / `humiliationAfter`, `:4606-4607` `stageRequest` wiring, `:4599` world view only when `theater === 'world3d'`.
- `src/components/PolityView.tsx:5176` — the Jungen strike panel renders in Polity only.
- `src/game/missionAudio.ts:32-40` — travel 600, impact 1020, hold 2220, restore 2670 ms.
- `src/game/worldStageDirector.ts:282` — `stageGhostLine`.
- `src/game/zersetzungResolver.ts:683` — the `a walking ghost, left in the street` notice bit; `:451` — an already-broken target is refused.
- Logs: `/tmp/jungen-shadow-proof-121a.log` (12:26), `-121b.log` (12:33), `-121c.log` (12:34), `-121d.log` (12:35), `-121e.log` (12:36).

## Findings

### Run ledger

| Run | Flags | Result | Where it stopped | Log |
| :--- | :--- | :--- | :--- | :--- |
| 121a | `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1` | **PASS** `JUNGEN_SHADOW_PROOF_OK` | — (860-line harness) | `/tmp/jungen-shadow-proof-121a.log` |
| 121b | same, first extension | FAIL | `ghost-seed`: `the seeded ghost victim psyche is 4` / `100 !== 4` | `/tmp/jungen-shadow-proof-121b.log` |
| 121c | same, Load-Autosave seed fix | FAIL | `stage-open`: CDP 1006, `Runtime.evaluate (#195)` | `/tmp/jungen-shadow-proof-121c.log` |
| 121d | `SWIFTSHADER=1` added | FAIL | `initial-state`: CDP 1006, `Runtime.evaluate (#51)`, GPU stall ReadPixels | `/tmp/jungen-shadow-proof-121d.log` |
| 121e | 121c + pre-strike reload | FAIL | `stage-open`: CDP 1006, `Runtime.evaluate (#197)` | `/tmp/jungen-shadow-proof-121e.log` |

**H-01 — 121a is green on the 860-line pre-extension harness.**

- Command: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs`.
- Log line 15: `[jungen] acta {"lines":5,"whisper":"A whisper in the Civic Quarter: Gladiator-XI is said to have turned on their friends."}`; line 17: `JUNGEN_SHADOW_PROOF_OK`.
- The whisper is read from `[data-testid^="acta-diurna-line-"]` after a fresh-browser Save → Load Autosave with theater `world3d`.
- That log predates every line added in Wave 121 (file mtime 12:20, log 12:26; extension written 12:33-12:36).

**H-02 — the extension is landed in `tests/e2e/jungen-shadow-proof.mjs`, not yet green.**

- **Ghost seed, :417-475.** Predicts the first landing strike from the same hashUnit coin the resolver uses (`:426`, seed `cycle|heir|target|zersetzung|technique|attempts`), asserts it is a non-default technique (`character_assassination` on `agent_gladiator`), sets the victim `psyche = 4`, appends three round-table records (30+24+16 = 70 humiliation) to `zersetzungRecords` and sets `payload.theater = 'polity'` inside the real Save dialog.
- The seed is applied by clicking **Load Autosave in the same evaluate** (`:443`); the run asserts victim psyche 4 and a 70 ledger after load (`:471-475`).
- **Polity reload, :478-504.** `resetAndBoot('')` → Quick Resume → asserts `worldMounted === false` (`:498-504`): this page has not mounted the 3D world yet.
- **Strike assertions, :751, :775, :790.** `strikeOp.targetId === ghostVictimId`; `ghost === true`, `removed === false`; notice includes `a walking ghost, left in the street`; plus the pre-existing gang / psyche / humiliation lines.
- **Stage block, :816-912.** After the strike deed is skipped: `clickNavTab(/^3D Imperium$/i)` (`:827`), wait for `[data-testid="world-stage"]`, then for `data-stage-phase` `impact` or `hold` (`:829-833`).
- One evaluate reads phase, school, method, target, target name, computed opacity + rect of the root, and each chip's text / opacity / display / visibility / width / height — plus `world-stage-skip`, legacy-room absence (`madchen-strike-cinematic`), `world3d-view`, and `window.__lexWorldStageQa()` (`:832-883`).
- Asserts (`:834-885`): school `jungen`, method `zersetzung`, target id + name, world view true, legacy room false, root and technique / gang / ghost chips visible (`opacity > 0.5`, non-zero box), `technique.text === tech.name + ' · ' + victim`, `gang.text === GANG_NAME + ' stands with him'`, ghost text matches `/walking ghost/i` and `/humiliation 100/i`, skip present, QA phase `impact|hold` with finite `pos` / `targetPos`.
- Then waits for `data-stage-phase === 'restored'`, sleeps 450 ms, asserts banner opacity 0, chip texts persist, skip gone, QA phase `restored` (`:887-912`).
- None of this block has executed past its first wait: 121c and 121e both die between the tab click and the first read.

**H-03 — 121b died at `ghost-seed` because a page reload clobbered the patched autosave; fixed.**

- Log `-121b.log`: `E2E FAIL [ghost-seed] AssertionError: the seeded ghost victim psyche is 4` / `100 !== 4`.
- Cause: localStorage write followed by `resetAndBoot` lost the patch to the app's pending autosave flush (debounced save / pagehide).
- Fix (now `:438-466`): open the real Save dialog via `activateButtonByText(/^Save$/i)`, patch the archive and click its `Load Autosave` button in the same evaluate — the same door step 0 uses.
- 121c shows the seed taking effect: `[jungen] ghost seed {"victimId":"agent_gladiator","victimName":"Gladiator-XI","psyche":4,"humiliation":70}`.

**H-04 — 121c: the walking-ghost seed and the ghost strike ARE browser-observed; the run dies at `stage-open`.**

- Log line 7: `[jungen] strike {"technique":"character_assassination","target":"Gladiator-XI","kind":"agent","psycheAfter":0,"humAfter":100,"ghost":true,"removed":false,"darkness":10,"heat":8,"gangDarkness":3,...}`.
- Log line 8: `[jungen] strike deed {"skipped":1,"nav":"clear"}` — the Censor's Ledger deed cinematic was dismissed and the theater nav is unobstructed.
- Log line 9: `E2E FAIL [stage-open] LivenessError: liveness: CDP WebSocket closed unexpectedly (code=1006) — CDP Runtime.evaluate (#195) aborted while in flight`.
- The drop lands on the click that switches Polity → `3D Imperium`: the first 3D mount after the strike, the same spot that killed the pre-Wave-120 proof.
- `ImperiumWorld3DView.tsx:9860` etc. were never read in 121c; no `world-stage` element was observed.

**H-05 — 121e: a pre-strike reload into a page that never mounted the world does not help.**

- Log line 3: `[jungen] polity reload {"worldMounted":false,"psyche":4,"humiliation":70}` — the seed survives the reload and the page resumes on Polity, so the reload is clean.
- Line 8 repeats the same ghost strike; line 10 is `E2E FAIL [stage-open] ... (code=1006) — CDP Runtime.evaluate (#197)`.
- This kills the 'second WebGL context in one page' theory and leaves the 3D mount itself as the trigger in this environment.

**H-06 — SWIFTSHADER=1 is not a workaround (121d).**

- `SWIFTSHADER=1 CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 ...` → `E2E FAIL [initial-state] ... (code=1006) — CDP Runtime.evaluate (#51) ... GPU stall due to ReadPixels ... gl_utils.cc:488`.
- Software GL dies earlier, before any seed observation. Do not use it for this proof.

**H-07 — what remains Unverified after the extension.**

- (a) the rendered stage banner and all three chip visibility / text assertions (`:834-885`) and the `restored` assertions (`:887-912`); `__lexWorldStageQa()` also unread.
- (b) every step after the stage on the extended harness: screenshot, round-trip, Acta whisper. 121a proved those on the 860-line harness only.
- The ghost, technique and gang chips rest on seat-08's source/SSR unit proof until a browser run reaches `impact`/`hold`.
- The same 3D-mount death means `tests/e2e/world-stage-proof.mjs` (597 lines, never run) cannot be assumed to pass either.

**H-08 — README build default and the fleet manifest are done.**

- `tests/e2e/README.md:84-89` now states `CIVIC_E2E_BUILD=1` is the documented default (AppDriver rebuilds only on that flag or a missing dist, `app-driver.mjs:311-323`) and runs both `jungen-shadow-proof.mjs` and `world-stage-proof.mjs` with it.
- `node --test tests/e2e/fleet-manifest.test.mjs` → tests 3, pass 3, fail 0.
- `node --check tests/e2e/jungen-shadow-proof.mjs` → clean after the final edit.
- No count change this wave: 78 files / 62 focused / 248 registered. `fleet-manifest.json` is dirty from Wave 120, not edited in Wave 121.

**H-09 — provenance note.**

- The 121a log (12:26) matches the 860-line file; the extension was written 12:33-12:36 and no run of the extended file has printed `JUNGEN_SHADOW_PROOF_OK`.
- Five runs, five distinct log files, fresh Chrome each time; no run was retried under the same log name and no assertion was weakened to get green.

## Wave-2 task

**W2-HARNESS-121-01 — Make the in-citadel ghost stage browser-provable: get a real Chrome past the 3D hand-off without losing the CDP socket.**

- Boot one fresh headless Chrome, seed the walking-ghost victim and land `character_assassination` with the gang brother as the proof already does (`tests/e2e/jungen-shadow-proof.mjs:417-475`).
- Reach `data-stage-phase` `impact`/`hold` after the Polity → 3D theater switch without CDP 1006: find the browser flag or harness step that stops the drop, or reorder so the 3D view is already mounted before the strike.
- Keep the existing chip, QA and `restored` assertions green, unweakened (`:834-912`). Deliverable: a green extended `jungen-shadow-proof.mjs`, or a recorded no-go with the exact browser flags tried. `world-stage-proof.mjs` then gets the same treatment.

## Confidence

- **High** on the 121a green run: the log, the 860-line file and the reordered hand-off agree (whisper line, 5 Acta lines, `JUNGEN_SHADOW_PROOF_OK`).
- **High** on the failure phases: each log names the phase (`ghost-seed`, `stage-open`, `initial-state`) and a CDP 1006; 121c and 121e show the ghost strike data before the drop.
- **High** on what the extension asserts, read from the file (`:417-912`) with `node --check` passing — a code fact, not a run.
- **Low** on anything rendered: the stage banner, the three chips, the QA probe and `restored` are Unverified in a browser.
- Swiftshader runs are not evidence either way; the Wave-116 in-session 3D remount death is now reproduced twice more (121c, 121e).

Files changed by seat-10 this wave: `tests/e2e/jungen-shadow-proof.mjs` (extended to 1066 lines), `tests/e2e/README.md` (lines 84-89) and `docs/gamedev-team/wave-121/10-harness.md`. No app/tests/git changes beyond those; no manifest edit this wave; no commit.
