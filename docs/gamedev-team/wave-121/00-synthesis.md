# Wave 121 — Synthesis: the whisper lands, the floor holds

*Lead synthesis, 2026-12-25. An implementation wave after Wave 120's CONDITIONAL PASS. Four roles: the Programmer (stage), the Zersetzung Officer (engine), the Harness & AI role (browser proof) and Red-team & Testing (read-only verification). Report filenames keep their roster prefixes for the gate; the roles are named here without seat numbers.*

## Verdict

**CONDITIONAL PASS — the reordered Acta hand-off is green in a real browser, the 100-darkness gang floor pays no phantom share, and the walking-ghost ending is wired from the resolver to the world stage; the extended proof that must read the chips still dies at the 3D hand-off (CDP 1006).**

Wave 120 left the Acta whisper unproven and a `Math.max(1, …)` floor paying the gang brother a darkness point from a zero award. Both close here. `tests/e2e/jungen-shadow-proof.mjs` (860 lines) was re-run after the board-wait reorder and printed `JUNGEN_SHADOW_PROOF_OK`, reading the whisper from the fifth Acta line after a Quick Resume reload. The Zersetzung Officer removed the gang floor (100 → award 0 → share 0; 95 → 5/1; 99 → 1/0; 90 → 10/3) and ruled the proof-only `beliefErosion: 0` intended. The Programmer passed `ghost` and `humiliationAfter` into the stage request and renders `world-stage-ghost` in the banner (`walking ghost · humiliation 100`). Red-team & Testing verified the engine and wiring with an independent probe.

The Harness & AI role then extended the proof to 1066 lines — a ghost seed, ghost-strike assertions, and rendered chip assertions for technique, gang and ghost at `impact`/`hold`, then `restored`. Four runs (121b–e) all fail before those assertions: 121b at a seed clobbered by pagehide (fixed), 121c/e at `stage-open` with CDP 1006 when the 3D world mounts, 121d with SwiftShader at `initial-state`. Only the 121a log (860-line harness, no chips) is green. No green run has read a rendered chip. The wave is CONDITIONAL for that reason.

| Role | Close state |
| :--- | :--- |
| Zersetzung Officer | PASS — gang share rounds the strike's own award, floor gone; F8 ruled intended; `jungenZersetzung120.test.ts` 8 cases; report 80 lines |
| Programmer | PASS — `ghost` / `humiliationAfter` through the stage request and `world-stage-ghost` chip; worldStageDirector 28 cases, jungenUi 13; report 84 lines |
| Harness & AI | PARTIAL — reordered 860-line proof green (whisper); extension to 1066 lines landed and syntax-clean; 121c/e die at `stage-open` CDP 1006, chips Unverified; report 118 lines |
| Red-team & Testing | CONDITIONAL PASS — floor probe, ghost hand-off and 294/294 suite; browser chips Unverified; F5/F6/P0 notes; report 82 lines |
| Lead | brief, parity refresh, tsc, full suite, fleet check, gate, this synthesis and LEARNINGS |

## What landed

### Engine — Zersetzung Officer (`src/game/zersetzungResolver.ts`)

- **F4 closed.** `src/game/zersetzungResolver.ts:516` is now `gangShare = Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE);` — the `Math.max(1, …)` floor is gone. A striker at darkness 100 gets `darknessDelta` 0 and the brother 0. Share probes: 95 → 5/1, 99 → 1/0, 90 → 10/3; a legacy graduate's 28 → 3 and a sealed Elite's 10 → 3 still hold.
- **The proof-only rite stays zero.** `beliefErosion: 0` on a named-target Zersetzung rite is intended: the picker sends only `{targetId, targetName}` (`src/components/JungenOperationsPanel.tsx:239`), no technique or roll ran. The ruling is written as comments at `src/game/jungenEngine.ts:292-303` and `:546-551`; only the type (`src/game/types.ts:560`), the writer (`:551`) and the save normaliser (`src/game/saveSystem.ts:1612`) read or mention it. The resolver's auto-seal carries the real technique erosion (10).
- **Cases.** `src/game/jungenZersetzung120.test.ts:426-483` pins the cap: 100 → 0/0 with the brother unchanged, 95 → 5/1, 99 → 1/0, 10 → 3. Helper `withStrikerDarkness` at `:234`, re-derived floor assertion at `:317`. Suite 8 cases; 14 Jungen/Zersetzung files, 177 cases pass; tsc 0.

### Stage — Programmer (world + App)

- `src/game/worldStageDirector.ts`: `StageRequestInput` / `StageRequest` gain optional `ghost` and `humiliationAfter` (`:180-183`, `:214-217`); `stageRequest` keeps them only when `input.ghost === true`, `school === 'jungen'`, `method === 'zersetzung'` and the number is finite (`:244-248`); `stageGhostLine(request)` at `:282-289` returns null unless ghost, else `walking ghost · humiliation 100` (or `walking ghost` without a number). Site, clock and severity unchanged.
- `src/App.tsx:4032-4041` passes `ghost: duel.ghost === true` and `humiliationAfter: duel.humiliationAfter` in the Zersetzung duel spread only. `src/components/ImperiumWorld3DView.tsx:9930-9940` renders `<span data-testid="world-stage-ghost" data-stage-ghost="true" …>{stageGhostLine(...)}</span>` (text `#C6BAA6`); the root mirrors the attribute at `:9869`; the banner stays fully opaque through the stage until `restored` (`:9873-9875`).
- Tests: `src/game/worldStageDirector.test.ts:195` new case (28 total) and `src/game/jungenUi.test.ts:506` source-level hand-off case (13 total); `tsc --noEmit` exit 0. **The chip's browser visibility is Unverified** — source/SSR proof only.
- **Polity deferral ruling, no code change.** The single `worldStageRequest` slot is consumed once by the 3D view (`ImperiumWorld3DView.tsx:8814-8821`, cleared through `onStageRequestHandledRef` at `:7306`); all Polity callers share it (`App.tsx:3870,:3923,:3957,:4024,:4063`; hand-off `:4590,:4597-4598`). Documented as intended one-shot deferral: the last deed before entering 3D plays once. Not a rite-specific bug and not proven in a browser.

### Browser proof — Harness & AI

- **121a is green for the whisper.** `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs` on the 860-line harness (before the Wave 121 extension) printed `JUNGEN_SHADOW_PROOF_OK` at 12:26 (`/tmp/jungen-shadow-proof-121a.log:15,:17`): `[jungen] acta {"lines":5,"whisper":"A whisper in the Civic Quarter: Gladiator-XI is said to have turned on their friends."}`. The reordered board wait fixed Wave 120's Acta blocker.
- **Extension landed, 1066 lines.** Ghost seed at `:417-475` (victim psyche 4, three round-table records = 70 humiliation, `payload.theater = 'polity'`), applied through the real Save dialog + **Load Autosave** in one evaluate because a reload clobbered a raw localStorage write (`:443`; 121b `100 !== 4` fixed). Polity reload at `:478-504` asserts `worldMounted === false`. Ghost strike asserts at `:751-790` (`ghost === true`, `removed === false`, notice `a walking ghost, left in the street`). Stage block at `:816-912`: waits for `world-stage` and `data-stage-phase` `impact`/`hold`, reads computed opacity/box/text for root, technique, gang and ghost chips plus `world-stage-skip`, legacy room absence, `world3d-view` and `__lexWorldStageQa()` (`:834-885`); then waits for `restored`, opacity 0, chip text persists, skip gone (`:887-912`). `node --check` clean.
- **Run ledger.** 121b fails at `ghost-seed`; 121c passes seed (psyche 4, humiliation 70) and the ghost strike — `ghost true`, `psycheAfter 0`, `humAfter 100`, darkness 10, heat 8, gangDarkness 3 — then dies at `[stage-open]` CDP 1006 `Runtime.evaluate (#195)` on the click to 3D Imperium. 121d (`SWIFTSHADER=1`) dies at `initial-state` CDP 1006 on a GPU ReadPixels stall. 121e reloads into a page that never mounted the world (`worldMounted false`) and still dies at `stage-open` CDP 1006 `(#197)` — ruling out the second-WebGL-context theory. No extended run reached a chip assertion.
- **Docs.** `tests/e2e/README.md:84-89` documents `CIVIC_E2E_BUILD=1` as the default (`tests/e2e/app-driver.mjs:311-323` builds only on that flag or a missing dist). Fleet manifest untouched this wave: 78 files / 62 focused / 248 registered; `node --test tests/e2e/fleet-manifest.test.mjs` 3 pass / 0 fail. No manifest count changed.

### Integration — lead

- Parity manifest refreshed after all four reports: **294 files, 3160 cases, raw = lexical 31066, nameChecks 3160, problems 0 — PARITY OK**. `npx tsc --noEmit` exit 0. `npm test` **294 files / 294 pass / 0 fail**. Fleet manifest test 3/3. No commit made.
- `node scripts/gamedev-wave.mjs --wave 121 --implementation --require-synthesis --json` → exit 0; 4 reports checked, 0 missing, 0 issues, 0 warnings; reports 82/84/118/80 lines. The gate's CORE_SEATS name is `10-deepseek-harness.md`, so the Harness & AI report was written under that name rather than the brief's `10-harness.md`.

## Still open — do not mistake for shipped

- **No green extended browser run.** The only `JUNGEN_SHADOW_PROOF_OK` predates every Wave 121 assertion. The rendered `world-stage-ghost`, `world-stage-technique`, `world-stage-gang`, the QA probe and the `restored` state are Unverified in a browser; `tests/e2e/world-stage-proof.mjs` (never run) cannot be assumed either. The trigger is the first 3D mount after the strike in this Chrome environment (CDP 1006).
- **F5 (low).** `data-stage-ghost` exists on both the stage root (`ImperiumWorld3DView.tsx:9869`) and the chip (`:9935`); selectors should use the testids. `data-stage-technique` / `data-stage-gang` have the same duplication.
- **F6 (low).** `src/game/jungenZersetzung119.test.ts:408` still encodes the old `Math.max(1, Math.round(...))` share; it passes only because that case is a sealed Elite (10 → 3). Left stale by this wave — W2-ZERSETZUNG-121-01 takes the share from one exported helper.
- **Wiring note (unchanged).** A `worldStageRequest` can sit in state while the player is in Polity (`onPerformJungenRite`, `App.tsx:4063-4072`, cleared at `:4597-4598`); documented as the shared one-shot deferral, not reproduced in a browser.
- Carried from Waves 118–120: the citadel duel staging, the office writer (`applyZersetzung`) sharing this resolver, the witness beat and school receipts, mission audio, the collar/contact clock, the bid queue and onboarding. No commit.

## Wave-2 task

- **W2-HARNESS-121-01** — Make the in-citadel ghost stage browser-provable: get a real Chrome past the 3D hand-off without losing the CDP socket, keeping the chip, QA and `restored` assertions unweakened (`tests/e2e/jungen-shadow-proof.mjs:816-912`).
- **W2-RT-121-01** — Browser-prove the ghost and duel chips in a rendered stage, and drop the last stale floor formula (`src/game/jungenZersetzung119.test.ts:408`).
- **W2-ZERSETZUNG-121-01** — Give the gang share one exported pure helper and retire the last `Math.max(1, …)` expression from the 119 suite.
- **W2-UI-121-01** — Browser-prove the walking-ghost chip: a real Zersetzung leaving humiliation 100 must show `world-stage-ghost` at impact and hold, and be absent on torture and Mädchen stages.

## Confidence

- **High** on the integrated state: `tsc --noEmit` 0, `npm test` 294/294, parity OK 294 files / 3160 cases, fleet 3/3, gate exit 0.
- **High** on the engine edge: the new floor cases and Red-team & Testing's independent probe agree (100 → 0/0, 95 → 5/1, 99 → 1/0, 90 → 10/3; legacy 28 → 3; sealed 10 → 3).
- **Medium** on the stage wiring: pure director tests and source assertions are green; no browser has read the three chips. Ghost strike data itself was observed in 121c/e.
- **High** on the 121a green whisper run: fresh log, 860-line harness, 5 Acta lines and `JUNGEN_SHADOW_PROOF_OK` agree; it predates the extension.
 
---

## Wave 122 addendum — the 30-second BTM wall (lead solo, 2026-12-25)

*After the Wave 121 close: a lead-only diagnostic attempt to run the extended 1066-line proof. No roles were dispatched; no product code changed.*

**Outcome: still CONDITIONAL, now with an environmental root cause.** One more extended run (122a, `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-shadow-proof.mjs`, log `/tmp/jungen-shadow-proof-122a.log`) passed every phase through the ghost strike and the strike deed (darkness 10, heat 8, gangDarkness 3), then died at `[stage-open]` with `LivenessError: liveness: chrome exited (code=0, signal=null) — CDP Runtime.evaluate (#189) aborted while in flight`. A timing copy showed phase `initial` at 7.8 s, `strike` at 19.7 s, `strike deed` at 20.5 s, the click on the 3D Imperium tab returning at 26.0 s, then death in the first `waitFor` evaluate.

**Root cause: macOS Background Task Management.** The unified log around 122a (`/tmp/chrome-info-1243.txt`) shows Chrome receiving `(aevt,quit) target=loginwindow` at 12:43:18.019 and approving termination; `/tmp/loginwindow-1243.txt` shows loginwindow 12:43:18.013 `askBTM: ... BTM said this application is not allowed to run background processes.` → `application ... is not allowed to run non-foreground and has never been user-visible, so killing the process and its subordinate processes.` → `killPID: pid=25163`. `/tmp/btm-kills.txt` shows the pattern on every headless launch: an ask ~7 s after launch, then the kill ~30 s after the ask (12:42:46.803 → 12:43:18.013; 12:45:33.981 → 12:46:04.055). The 121a green run was simply shorter: its first Chrome's ask at 12:25:44.656 was followed by a new Chrome's ask at 12:26:12.130 and no kill. It was never a renderer, WebGL, CDP or product crash — and 121c/e hit the same wall.

**What was tried.** 122b (fresh `npm run build`, then no CIVIC_E2E_BUILD flag) was slower: it died at `darkness-roll` after 1m1.6s wall time. `SWIFTSHADER=1` had already died at `initial-state` in 121d. A headed launch (temporary `E2E_HEADED=1` branch around `--headless=new` in `tests/e2e/cdp-client.mjs`) died at boot with `CDP 1006` and stderr `Trying to load the allocator multiple times. This is *not* supported.`; the one-line branch was restored from `/tmp/cdp-client.pre-headed.mjs` (grep E2E_HEADED = 0). No other Chromium exists on this machine (only /Applications/Google Chrome.app; no Playwright/Puppeteer caches); the user's main Chrome (PID 92931, running since 11:12) was not touched. The temporary timing copy `tests/e2e/__debug-jungen-shadow-proof.mjs` was deleted.

**Therefore.** The three chips (`world-stage-technique`, `world-stage-gang`, `world-stage-ghost`), `__lexWorldStageQa()`, `data-stage-phase` at impact/hold and `restored` remain Unverified in a browser: 121a (860 lines) stays the last green run. The Wave 121 verdict and every other finding stand. A proof must either fit the BTM budget (e.g. boot a fresh Chrome from the post-strike autosave and carry/replay the pending stage request there — no 20 s prefix), run with Chrome allowed to run background processes, or run on a CI machine without BTM.

- **W2-HARNESS-122-01** — Fit the citadel chip proof inside the macOS BTM budget: read the stage chips from a fresh browser on the saved post-strike autosave (with the pending stage request carried into state), or run where Chrome may stay hidden, keeping the 1066-line assertions unweakened.


---

## Wave 123 addendum — the Load Autosave hand-off (lead solo, 2026-12-25)

*After Wave 122: one more lead-only attempt to make the three chips render. No roles were dispatched; no product code changed.*

**Idea.** `applyLoadedPayload` (src/App.tsx:915-948) sets the theater from the loaded autosave (`setTheater(payload.combat ? 'combat' : payload.theater)` at :928) and never touches `worldStageRequest` (:1258). So after a landed strike the Save dialog → Load Autosave could remount the 3D view in the same page with the one-shot StageRequest still armed — no `clickNavTab` and no reload. A temp copy of the 1066-line proof replaced only the stage-open block this way.

**Attempt 1 — the 1090-line hand-off copy.** `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/__tmp-stage-load-proof.mjs` (log `/tmp/jungen-shadow-proof-123-load.log`) died at `[darkness-roll]` right after the polity reload with `CDP WebSocket closed unexpectedly (code=1006)`. Two more (`-load2.log`, `-load3.log`) died at `[advance-cycle]` after the roll succeeded, same 1006. All three stopped before the new hand-off block.

**Attempt 2 — a short chips-only proof.** To reach the stage earlier: bump `campaign.cycle` by one inside the ghost-seed patch (cycle0 → cycle1=cycle0+1, so the predicted coin still matches), skip darkness-roll/advance-cycle/rite (set `riteTargetId = riteFirstId` so the target order still matches the prediction), and stop after stage-restore with `JUNGEN_SHADOW_STAGE_PROOF_OK` (round-trip/Acta phases trimmed). This reached the strike at ~10 s instead of ~20 s: `character_assassination` on Gladiator-XI (walking ghost), strike deed skipped 1, nav clear, `stage handoff clicked` — and then died at `[stage-open]` in the first waitFor after Load Autosave: `LivenessError: ... CDP Runtime.evaluate (#94) aborted while in flight` / `(#102)` (`/tmp/jungen-shadow-proof-123-short4-1.log`, `-2.log`). A boot-time 1006 also hit one retry (`-short3.log`). The Save → Load Autosave hand-off therefore mounts the world view, but Chrome has never survived the world mount that follows.

**Cause.** Not BTM this time: `/usr/bin/log show` for 12:57–13:01 has no `askBTM` and no loginwindow quitsupport entries, no Chrome crash report newer than 08:35, and the 123 logs never say `chrome exited`. Chrome's stderr shows `CVDisplayLinkCreateWithCGDisplay failed. CVReturn: -6670` again. The common factor of every failed run is a 3D world mount; the last green run (121a) is the 860-line proof without the chip assertions.

**Outcome.** Still CONDITIONAL PASS. The chips (`world-stage-technique`, `world-stage-gang`, `world-stage-ghost`), `__lexWorldStageQa()`, and the impact/hold → restored beat remain browser-Unverified. No production source change; no report counts change. Gates re-run after the addendum.

- **W2-HARNESS-123-01** — Get a browser context in which the 3D citadel survives (a visible/display-attached Chrome or a runner where Chrome is allowed to stay), then re-run the 1066-line ghost proof unchanged and record `JUNGEN_SHADOW_PROOF_OK`.
