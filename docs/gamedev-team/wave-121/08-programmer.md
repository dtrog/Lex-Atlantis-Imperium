# Wave 121 — The walking ghost speaks in the citadel stage

## Verdict

PASS for the seat-08 lane. A landed Junge Zersetzung that leaves humiliation 100 and psyche 0 now carries `ghost` (and the number it was left at) from the resolver outcome, through `stageRequest`, into the world-stage banner as a `world-stage-ghost` chip; every Mädchen, torture and plain Zersetzung stage is unchanged. Focused tests pass and `tsc --noEmit` exits 0. The chip's visibility in a real browser is **Unverified**: this seat ran no browser and wrote source-level assertions only.

## Evidence inspected

- Brief: `docs/gamedev-team/wave-121/00-brief.md:31-36` (seat contract), `:52` (report contract); the gap is named at `:12`.
- Engine already produced the ending: `src/game/zersetzungResolver.ts:535` computes `ghost` after the landed humiliation; the outcome declares `humiliationAfter` at `:363` and `ghost` at `:370`, and emits them at `:710` and `:716`.
- Director: `src/game/worldStageDirector.ts:180-183` (input fields), `:214-217` (request fields), `:244-248` (gating), `:270-271` (return), `:282-289` (display helper).
- App hand-off: `src/App.tsx:4032-4041`, inside `onJungeStrike`.
- View: import at `src/components/ImperiumWorld3DView.tsx:191`; banner root attr at `:9869`; chip at `:9930-9940`; banner opacity by phase at `:9873-9875`.
- Tests: `src/game/worldStageDirector.test.ts:195` (new case) with runner `:538`; `src/game/jungenUi.test.ts:35`, `:483-485` (widened Wave-120 assertion) and `:506` (new case) with runner `:587`.
- Contract text for the chip: `docs/gamedev-team/wave-121/00-brief.md:34` (visible chip, testid, `data-stage-ghost="true"`, existing type scale, nothing when absent). The optional `humiliationAfter` was taken because it keeps the line truthful to the outcome (`:34` allows this).
- Existing path the edit rides on: `onJungeStrike` builds a `stageRequest` in `src/App.tsx:3982-4048`, and the duel outcome spread already carried `techniqueName` and `gangBrotherName` at `:4032-4041`.
- Reads answered by tests rather than assumptions: the banner's phase is `stageUi.phase` (`src/components/ImperiumWorld3DView.tsx:9861`), its root carries `data-testid="world-stage"` and the school/method/target hooks (`:9860-9872`).
- Commands run from the repository root after the last edit:
  - `./node_modules/.bin/tsx --test src/game/worldStageDirector.test.ts src/game/jungenUi.test.ts` → `jungenUi.test.ts — 13 cases`, `worldStageDirector.test.ts — 28 cases`; tests 2, pass 2, fail 0.
  - `./node_modules/.bin/tsc --noEmit` → exit 0, no output.
- Not run in this seat: any E2E proof, any browser launch, `npm test` (the lead's gate runs the unit/parity pass).

## Findings

### The ending is display-only and cannot leak onto another path

- `StageRequestInput` and `StageRequest` gain optional `ghost` and `humiliationAfter` (`src/game/worldStageDirector.ts:180-183`, `:214-217`). The contract comment says "Display only"; neither field is read by the site, camera path, palette, beats or audio (`:244-271`).
- `stageRequest` keeps them only when the request is a Junge Zersetzung: `const ghost = input.ghost === true && input.school === 'jungen' && input.method === 'zersetzung'` (`src/game/worldStageDirector.ts:244`). `humiliationAfter` survives only with that flag and only when it is a finite number (`:245-248`); the returned object writes `ghost: ghost ? true : undefined` and `humiliationAfter` (`:270-271`).
- App only reaches the ghost fields on a successful Zersetzung: the stage opens inside `if (res.ok)` with an outcome (`src/App.tsx:4007-4015`), and `duel` is defined only when `outcome.method === 'zersetzung'` (`:4020`). A failed roll opens no stage at all, and torture takes the same `openWorldStage` call without those fields.
- Both new fields are optional, so every existing caller compiles unchanged: the 27 earlier director cases run beside the new one under the same runner (`src/game/worldStageDirector.test.ts:538`), and neither field is consulted by `stageSiteFor`, the light rig, framing or audio (`src/game/worldStageDirector.ts:244-271`).
- The new case (`src/game/worldStageDirector.test.ts:195`) pins: plain request has both fields undefined; `ghost: true` with `humiliationAfter: 100` yields site `jungen_umbra`, severity `wound`, equal `depth` and an identical `stageAudioRequest` to the same request without the flag — the beat clock is untouched; a ghost flag on a Mädchen or Junge torture/interrogation request is dropped; `ghost: false`, `ghost` absent, a bare number and a non-finite number are all absent; a bare `ghost: true` still reads "walking ghost".
- App passes the ending only from the duel outcome: `ghost: duel.ghost === true` and `humiliationAfter: duel.humiliationAfter` ride the existing `...(duel ? { ... } : {})` spread (`src/App.tsx:4032-4041`), so Mädchen, torture and failed strikes do not get them. `jungenUi.test.ts:506` slices that spread and asserts both lines; it also splits `App.tsx` on `openWorldStage({` and asserts exactly one call site carries `ghost:` and that it is the `method: outcome.method` stage.
- Which paths carry the ending after the edit:

| Deed | Outcome has `ghost` | Stage request keeps it | Banner chip |
| :--- | :--- | :--- | :--- |
| Landed Zersetzung at humiliation 100, psyche 0 | yes (`src/game/zersetzungResolver.ts:535`) | yes (`src/game/worldStageDirector.ts:244`) | renders (`src/components/ImperiumWorld3DView.tsx:9932`) |
| Landed Zersetzung below the threshold | false | absent (`:244`) | nothing |
| Torture, any Mädchen strike, rite | no such field | absent (`:244`) | nothing |
| Any caller passing `ghost: true` on another method | n/a | stripped (`:244`) | nothing |

### The banner chip

- `stageGhostLine` (`src/game/worldStageDirector.ts:282-289`) is a pure helper: `null` unless `ghost === true`; `walking ghost · humiliation 100` when the finite number rode along; plain `walking ghost` otherwise. Keeping it in the director let the unit test exercise the real text without rendering React.
- In the view, the chip renders only inside `{stageUi.request.ghost ? ( ... ) : null}` (`src/components/ImperiumWorld3DView.tsx:9932-9940`), after the existing technique and gang chips and before Skip. It uses `data-testid="world-stage-ghost"`, `data-stage-ghost="true"` and the authored text `{stageGhostLine(stageUi.request)}` (`:9934-9938`).
- Styling reuses the existing stage type scale: `font-mono-num text-[10px] uppercase tracking-[0.14em]` with the existing colour literal `#C6BAA6` (`src/components/ImperiumWorld3DView.tsx:9936`); no new palette token. The palette, ThreadGlyph and blade marker above it are untouched (`:9881-9900`).
- The banner root also mirrors the flag as `data-stage-ghost={stageUi.request.ghost ? 'true' : undefined}` (`src/components/ImperiumWorld3DView.tsx:9869`). This is deliberate for QA, but it means `[data-stage-ghost]` matches two nodes — use the testid.
- When no ghost is present the ternary yields nothing, so every other stage's banner is byte-for-byte the Wave-120 markup. Source assertions for one chip and its guard are in `src/game/jungenUi.test.ts:506`.
- The banner is `opacity-100` until the phase becomes `restored`, then `opacity-0` (`src/components/ImperiumWorld3DView.tsx:9873-9875`). Assert the chip as visible during `impact` or `hold`; the root attribute and text stay in the DOM at `restored`. CSS uppercases the text visually; the authored textContent is lowercase `walking ghost · humiliation 100`.

### The Polity rite deferral is the existing one-shot queue, and is intended

- Decision: **document, do not change code**. The deferral is not specific to `onPerformJungenRite`; it is how every stage opener in the Polity tree reaches the 3D view.
- The world stage state lives in App until the 3D view mounts: the `world3d` branch is at `src/App.tsx:4590` and receives the request at `:4597-4598`, while `PolityView` mounts under the `theater === 'polity'` branch at `:2998`. The Mädchen, Junge strike and rite openers all sit inside the PolityView prop tree (`src/App.tsx:3870`, `:3923`, `:3957`, `:4024`, `:4063`), so a deed worked on Polity queues a one-shot stage that plays the next time the player enters the 3D theater.
- The 3D view consumes it once: `requestedStage && requestedStage.nonce !== lastStageNonce && !stageRuntime` opens the stage (`src/components/ImperiumWorld3DView.tsx:8814-8821`), and `beginCitadelStage` calls `onStageRequestHandledRef.current?.()` (`:7306`) which clears the App slot (`setWorldStageRequest(null)`). There is a single state slot, so if several deeds are worked before entering the theater only the most recent survives; it plays once and is never replayed.
- Changing this would mean touching the shared strike-path stage timing, which the brief repeatedly fences off (`docs/gamedev-team/wave-121/00-brief.md:35`). It is recorded here and in the lead wiring notes so the briefing can name it as intended.

### Wiring notes for the lead

- Parity baselines need the lead's refresh: `jungenUi.test.ts` is now 13 cases (was 12) with changed raw/lexical assertion counts after the widened Wave-120 assertion; `worldStageDirector.test.ts` is now 28 cases (was 27). The gate run before that refresh reports these as parity mismatches only; the report contract is unaffected.
- For seat-10: select `[data-testid="world-stage-ghost"]`; expect it visible in `impact`/`hold`, text `walking ghost · humiliation 100`. Do not select `[data-stage-ghost]`: it matches the banner root (`src/components/ImperiumWorld3DView.tsx:9869`) and the chip (`:9935`). The root keeps the attribute at `restored`; the banner is faded at that phase (`:9873-9875`). No testid or text differs from the brief's example.
- The chip renders for any request whose `ghost` survived `stageRequest`; the director's gate (`src/game/worldStageDirector.ts:244`) is what keeps it off every other path, so a future caller bypassing `stageRequest` would bypass that guard.
- Out of lane and untouched: `src/game/zersetzungResolver.ts`, the E2E folder, the E2E manifest, `scripts/test-parity-manifest.json`, doctrine and other seats' reports.

### Limits of this proof

- The UI test is a source-string read of `ImperiumWorld3DView.tsx` plus a pure call of `stageGhostLine`, not a rendered mount. It can prove the guard, the testid, the attribute and the text source exist and that only one chip site exists; it cannot prove layout, opacity transitions, contrast or that React actually paints the chip. Those remain **Unverified** until the browser proof.
- There is no React test renderer in this repository's test setup (`src/game/jungenUi.test.ts` uses node:test with plain imports), so SSR was not used for this chip; the precedent in the seat is direct source assertions for banner hooks.
- "Absent on other stages" is proven at three levels only: the resolver only sets the flag on the landed branch (`src/game/zersetzungResolver.ts:535`), the director strips it outside the Junge Zersetzung path (`src/game/worldStageDirector.ts:244`), and the view renders the chip only behind the truthiness guard (`src/components/ImperiumWorld3DView.tsx:9932`). A rendered non-ghost stage was not exercised.
- `walking ghost` with no number is reachable only by a hand-built request; the App always passes `duel.humiliationAfter`, which the resolver fills on the same branch that sets `ghost` (`src/game/zersetzungResolver.ts:710`, `:716`).
- No test here pins the CSS visibility rule itself; that is a one-line class toggle (`src/components/ImperiumWorld3DView.tsx:9873-9875`), and it is the exact thing the Wave-2 browser task asks seat-10 to observe.
- The source-string assertions will fail loudly if the chip is moved, renamed or its guard removed, because they count the literal `data-testid="world-stage-ghost"` occurrence (`src/game/jungenUi.test.ts:506`); they are a regression net, not a rendering proof.

## Wave-2 task

**Title: Browser-prove the walking-ghost chip: a real Zersetzung leaving humiliation 100 must show world-stage-ghost in impact and hold, absent on torture and Mädchen stages**

Description (seat-10, `tests/e2e/world-stage-proof.mjs`): extend the real-browser proof so a landed Zersetzung that leaves the victim a walking ghost asserts `[data-testid="world-stage-ghost"]` is visible during `impact` and `hold` with text `walking ghost · humiliation 100`, and that a torture stage and a Mädchen stage render no chip; select by testid, never `[data-stage-ghost]`, which matches the banner root too.

## Confidence

High that the data flow is correct and confined: the pure director tests cover default, preserved, stripped and non-finite cases, the new case compares a ghost request's site, severity, depth and audio request with the plain one, the widened source assertions read the actual `App.tsx` spread, and `tsc --noEmit` exits 0 over the edited files. Medium on presentation: the chip's visibility, banner fade timing and uppercase rendering are read from source, not observed in a browser — explicitly **Unverified** until seat-10's proof runs. No blocker for this seat; the only follow-up outside this lane is the lead's parity baseline refresh.

Read-only footer: the only files changed by seat-08 this wave are `src/game/worldStageDirector.ts`, `src/game/worldStageDirector.test.ts`, `src/App.tsx`, `src/components/ImperiumWorld3DView.tsx`, `src/game/jungenUi.test.ts`, and this report `docs/gamedev-team/wave-121/08-programmer.md`. No engine, E2E, doctrine, manifest or other seat's report was edited; no git commit was made.
