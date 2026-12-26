# Wave 120 — The duel's own names on the citadel stage

**Seat 08 · Programmer · citadel-stage lane.** The optional `techniqueName` / `gangBrotherName` display fields on the
stage request, the Zersetzung hand-off in `src/App.tsx`, the two conditional banner chips in
`src/components/ImperiumWorld3DView.tsx`, and their tests.

## Verdict

**PASS for the seat-08 stage lane.** A landed or slipped Junge Zersetzung now carries the chosen technique's name and
the called gang brother's name from `jungeStrike`'s outcome into the walking world's stage banner, behind two guarded
hooks (`world-stage-technique`, `world-stage-gang`). Every other stage — Mädchen, torture, rites — carries neither
label and renders neither chip. `worldStageDirector.test.ts` is 27/27 green, `jungenUi.test.ts` is 12/12 green, and
`./node_modules/.bin/tsc --noEmit` exits 0. A real browser render of the banner is **Unverified** here (seat-10 owns
the browser proof).

## Evidence inspected

**Brief and contract**

- `docs/gamedev-team/wave-120/00-brief.md:22-27` — the binding seat-08 contract (fields, App hand-off, banner hooks).
- `docs/gamedev-team/wave-120/00-brief.md:45` — file ownership; `:50` — report contract.

**Engine read, not edited**

- `src/game/zersetzungResolver.ts:347-383` — `ZersetzungRoundOutcome`: `techniqueName` (`:349`) and `gangBrotherId`
  (`:374`); the outcome is built at `:675-704` with `techniqueName: effect.name` (`:677`) and the id (`:699`). It
  carries no brother name, which is why App resolves it from the dynasty.
- `src/game/propagandaEngine.ts:126` — technique display names come from here (e.g. `The Dead Bird`).

**Edited by this seat**

- `src/game/worldStageDirector.ts:177`, `:179` — the inputs; `:207`, `:209` — the resolved request; `:251-252` —
  trim-or-absent normalisation inside `stageRequest`.
- `src/App.tsx:4016-4033` — the Zersetzung-only hand-off inside the existing `outcome` block.
- `src/components/ImperiumWorld3DView.tsx:9866-9867` — root data attributes; `:9905-9927` — heading plus chips.
- `src/game/worldStageDirector.test.ts:153-193` — new defaults/preserve case; `:483` — runner.
- `src/game/jungenUi.test.ts:473-502` — new App/banner source case; `:537` — runner.

**Commands actually run**

- `./node_modules/.bin/tsx --test src/game/worldStageDirector.test.ts` — `✔ worldStageDirector.test.ts — 27 cases`,
  pass 1, fail 0, exit 0.
- `./node_modules/.bin/tsx --test src/game/worldStageDirector.test.ts src/game/jungenUi.test.ts` — `✔ jungenUi.test.ts
  — 12 cases`, `✔ worldStageDirector.test.ts — 27 cases`, tests 2, pass 2, fail 0, exit 0.
- `./node_modules/.bin/tsc --noEmit` — exit 0, no output, after all edits.

## Findings

**1. The stage request carries the duel labels as optional, display-only fields.**
`StageRequestInput` gains `techniqueName?: string` and `gangBrotherName?: string` (`src/game/worldStageDirector.ts:177`,
`:179`) and `StageRequest` mirrors them as optional (`:207`, `:209`). `stageRequest` copies them through
`input.techniqueName?.trim() || undefined` / `input.gangBrotherName?.trim() || undefined` (`:251-252`), so a missing or
blank label is `undefined` and the banner has nothing to render. No other field, site, camera, severity or clock
reads the names. The new case (`src/game/worldStageDirector.test.ts:153-193`) asserts defaults are `undefined`, the
names are preserved, whitespace is trimmed, a blank brother is absent, technique-only and gang-only both work, an
everyday Mädchen request and a torture request carry neither, and — after masking the two labels — the duel request
deep-equals the plain one (`:168`), with an identical `stageAudioRequest` (`:192`). `siteId` stays `jungen_umbra`
and `severity` stays `wound` (`:169-170`).

**2. App fills the labels only on the Zersetzung path, from the resolver outcome and the dynasty.**
Inside the existing `if (outcome)` block (`src/App.tsx:4015`), `const duel = outcome.method === 'zersetzung' ?
outcome.zersetzung : undefined;` (`:4020`) gates everything. `techniqueName` is the resolver's own
`duel.techniqueName`; the brother's name is `campaign.dynasty.heirs.find((h) => h.id === duel.gangBrotherId)?.name`
(`:4021-4023`) because the outcome carries only his id. Both ride the `openWorldStage({...})` call through
`...(duel ? { techniqueName: duel.techniqueName, gangBrotherName } : {})` (`:4032`). Torture outcomes have no
`zersetzung`, so the spread adds nothing; the Mädchen execution/operation/palette handlers never mention either field.
The new source case (`src/game/jungenUi.test.ts:473-502`) slices the `onJungeStrike` handler and asserts these lines
(`:479-482`), then proves exactly one `openWorldStage({` block in the whole of `src/App.tsx` carries `techniqueName`
and that it is the `method: outcome.method` call (`:484-487`). A slipped Zersetzung (`ok: true`, `success: false`)
still carries the labels, because the resolver returns its outcome on a miss too; the banner then names the attempt
on a bloodless stage, which matches the brief's "on the Zersetzung path" wording.

**3. The banner shows the technique and the gang line only when present, with stable hooks.**
The existing school/method/target heading (`src/components/ImperiumWorld3DView.tsx:9905-9907`) is unchanged. After it,
`{stageUi.request.techniqueName ? (...)}` (`:9910`) renders a `<span data-testid="world-stage-technique"
data-stage-technique={stageUi.request.techniqueName}>` whose visible text is `{techniqueName} · {targetName}` (e.g.
`The Dead Bird · Marcus`), and `{stageUi.request.gangBrotherName ? (...)}` (`:9919`) renders
`<span data-testid="world-stage-gang" data-stage-gang={gangBrotherName}>` with `{gangBrotherName} stands with him`
(`:9916`, `:9925`). Both tests of the truthy field return `null` when absent, so ordinary stages add no node and no
text. The overlay root also mirrors `data-stage-technique` / `data-stage-gang` (`:9866-9867`) so the browser proof can
read them after the chips fade at `restored`. No palette token was changed; the chips reuse existing mono type and
existing colours (`#8CF5E7` technique, `#A4AEBF` gang — both already used in this file).

**4. The tests pin the hand-off at source level because the world view needs a real canvas.**
`src/game/jungenUi.test.ts:490-501` reads `ImperiumWorld3DView.tsx` and asserts both `data-testid`s, both
`data-stage-*` bindings, both visible strings and both truthiness guards. The pre-existing 11 `jungenUi.test.ts`
cases and 26 `worldStageDirector.test.ts` cases were left intact; the runners now say 12 and 27
(`src/game/jungenUi.test.ts:537`, `src/game/worldStageDirector.test.ts:483`). This is a source stand-in, not a render:
no unit test mounts `ImperiumWorld3DView` (Three.js / WebGL), so the banner's actual DOM and the stage clock's
travel → impact → hold → restore — with these chips present — are **Unverified** until seat-10's browser run. The
director's own clock, framing and audio tests remain the proof that those fields change nothing else.

**5. Wiring note for the lead — the test-parity manifest now names stale case lists for my two files.**
`scripts/test-parity-manifest.json` (lead-owned, not edited) still records 11 cases for `src/game/jungenUi.test.ts`
(`:3033` onward) and 26 for `src/game/worldStageDirector.test.ts` (`:5421` onward). The new case names are:
`the Zersetzung duel labels its stage: App passes the resolver’s technique and the dynasty’s gang name, and the banner hooks are conditional`
and `the duel’s technique and gang names are optional display fields preserved by stageRequest`. File names did not
change; no other manifest entry is affected by this seat.

**6. Not in this lane.**
The resolver fixes the wave asks of seat-14 (F8 gang-darkness share, F9 graduation guard, cross-heir cap) live in
`src/game/zersetzungResolver.ts`, which this seat did not read for correctness or edit. Seat-10 owns
`tests/e2e/*` and the manifest; I did not run a browser, so no browser pass is claimed.

## Wave-2 task

### Browser-prove the duel labels: a real Zersetzung click must show world-stage-technique and world-stage-gang, then restore the walked camera

Extend `tests/e2e/world-stage-proof.mjs` (seat-10's file) so a real browser opens the Junge Shadow Palette, sets the
technique select to a non-default row such as `dead_bird` (`The Dead Bird`) and the gang-call select to a brother,
clicks `jungen-strike-zersetzung-<heirId>`, and reads the stage: `[data-testid="world-stage-technique"]` must show
the resolver outcome's `techniqueName` and target, `[data-testid="world-stage-gang"]` must show the resolved
brother's name, the root `data-stage-technique` / `data-stage-gang` attrs must equal them and stay readable at
`data-stage-phase="restored"`; then click a torture strike and a Mädchen blade and assert neither hook exists in the
DOM. Finally assert the camera position, target and fov return to the pre-stage values after restore and the world
canvas count stays 1. This closes the source-only gap at `src/game/jungenUi.test.ts:490-501` and the Unverified
banner render noted in Finding 4.

## Confidence

**High** on the request fields, the App branch and the typecheck: the pure `stageRequest` behaviour is asserted by
direct equality plus a masked deep-equal of every other field, the App source is pinned inside the handler slice, and
`tsc --noEmit` exits 0.
**Medium** on the banner in the live viewport: the JSX conditions and hook strings are source-asserted only; a real
render during `travel → impact → hold → restore` is Unverified until the Wave-2 browser proof runs.
**Low** on nothing claimed as landed; the limits above are stated rather than hidden.

**Read-only footer — files changed by this seat:** `src/game/worldStageDirector.ts`,
`src/game/worldStageDirector.test.ts`, `src/App.tsx`, `src/components/ImperiumWorld3DView.tsx`,
`src/game/jungenUi.test.ts`. No git commit; no engine file (`zersetzungResolver.ts` untouched), no E2E file, README,
LEARNINGS, manifest, synthesis or other seat's report was edited. Beyond the five files named above, the only file
written is this report.
