# Wave 119 — The eleven voices reach the Shadow Palette

**Seat 08 · Programmer · UI/App owner.**
The technique and gang pickers in `src/components/SchoolStrikePanel.tsx`, the `SchoolStrikeOptions` prop chain
through `src/components/JungenOperationsPanel.tsx` and `src/components/PolityView.tsx`, the handler in
`src/App.tsx`, and the UI proof in `src/game/jungenUi.test.ts`.

## Verdict

**PASS for the UI/App lane: the Shadow Palette now offers all eleven Zersetzung techniques and the heir's own
gang brothers, and the chosen values reach `jungeStrike`'s resolver branch.**

A Junge · Elite picks a technique (default `simple_sabotage`), optionally a brother from his own gang, then the
Zersetzung button hands `{ techniqueId, gangBrotherId }` to `onStrike` (`src/components/SchoolStrikePanel.tsx:263-269`).
`src/App.tsx:3996-4006` passes both into `jungeStrike(...)` only for `'zersetzung'`; `'torture'` stays the
four-argument call. `./node_modules/.bin/tsc --noEmit` exits 0 after seat-14's engine landed, and
`jungenUi.test.ts` is 11/11 green.

## Evidence inspected

**Brief and contract**

- `docs/gamedev-team/wave-119/00-brief.md:30-36` — the binding UI/App contract.
- `docs/gamedev-team/wave-119/00-brief.md:47` — file ownership; `:51` — report contract.

**Engine that the UI feeds (read, not edited)**

- `src/game/zersetzungResolver.ts:156` — `ZERSETZUNG_ROUND_TECHNIQUES`, the eleven-row source the picker reads.
- `src/game/jungeTargetOps.ts:431-438` — landed
  `jungeStrike(..., techniqueId = 'simple_sabotage', gangBrotherId = null)`.
- `src/game/jungeTargetOps.ts:451-470` — the `'zersetzung'` branch calls `resolveZersetzung` and returns
  `outcome.method = 'zersetzung'`; `:172` — `zersetzung?: ZersetzungRoundOutcome`.

**UI and App (edited by this seat)**

- `src/components/SchoolStrikePanel.tsx:34-76` — `SchoolStrikeOptions`, default, label builders, `schoolStrikeOptions`.
- `src/components/SchoolStrikePanel.tsx:186-203` — row props and state; `:251-322` — buttons and both selects;
  `:343-437` — panel prop type, intro copy, gang resolution.
- `src/components/JungenOperationsPanel.tsx:36`, `:657` — widened `onJungeStrike` prop.
- `src/components/PolityView.tsx:109`, `:441` — widened prop and import.
- `src/App.tsx:311`, `:3982-4025` — handler type, six-argument Zersetzung call, unchanged stage open.
- `src/game/jungenUi.test.ts:403-471` — the new assertions; `:507` — the consolidated runner.

**Commands actually run**

- `./node_modules/.bin/tsx --test src/game/jungenUi.test.ts` — 11 cases, pass 1, fail 0, exit 0.
- `./node_modules/.bin/tsx --test src/game/jungenPalette.test.ts` — 13 cases, pass 1, fail 0, exit 0 (regression).
- `./node_modules/.bin/tsc --noEmit` — exit 0, no output.

Before seat-14 landed, the only error was `src/App.tsx(4003,23): error TS2554: Expected 4 arguments, but got 6`.
from the old four-argument `jungeStrike`; that error is gone now that the signature accepts both new fields.

## Findings

**1. One option type, one helper, one gate for the extra arguments.**
`SchoolStrikeOptions = { techniqueId?: string; gangBrotherId?: string | null }` is exported at
`src/components/SchoolStrikePanel.tsx:34`. The handler type is widened to
`(heirId, targetId, method, options?: SchoolStrikeOptions) => SchoolStrikeResult` in the row (`:187-192`) and on
the default export (`:351-356`). The pure helper `schoolStrikeOptions(school, method, techniqueId, gangBrotherId)`
(`:65-76`) returns `undefined` unless `school === 'jungen' && method === 'zersetzung'`, and normalises an
unknown technique to `simple_sabotage` through `chosenZersetzungTechnique` (`:44-49`). The click handler calls
`onStrike(heir.id, chosen, m.id, options)` only when the helper returned options, and the plain three-argument
call otherwise (`:263-268`).

**2. The technique select shows all eleven rows with real numbers.**
State defaults to `DEFAULT_ZERSETZUNG_TECHNIQUE = 'simple_sabotage'` (`src/components/SchoolStrikePanel.tsx:36`;
state at `:200-202`). The select at `:285-297` (`data-testid={`jungen-zersetzung-technique-${heir.id}`}`,
`data-technique-id={technique.id}`) maps `zersetzungTechniqueOptions()` (`:39-41` → `ZERSETZUNG_ROUND_TECHNIQUES`
at `src/game/zersetzungResolver.ts:156`). Each option label is built by `zersetzungTechniqueOptionLabel` (`:52-54`)
from the row's own `name`, `cost`, `chance`, `psycheHit` and `humiliation`. The small line under it
(`data-testid={`jungen-zersetzung-choice-${heir.id}`}`, `:318-320`) prints `zersetzungTechniqueLine` (`:57-59`); the
default renders exactly `45 DA · 74% · psyche −8 · humiliation +6 · erosion 8` (`src/game/jungenUi.test.ts:422-426`).

**3. The gang select appears only when the heir has a gang, and offers only his brothers.**
The panel resolves `heir.jungen?.gang ?? []` against `campaign.dynasty.heirs` and passes `gangBrothers`
(`src/components/SchoolStrikePanel.tsx:426-429`). The row renders `data-testid={`jungen-gang-call-${heir.id}`}` only
under `gangBrothers.length > 0` (`:299-316`). Its first option is `Alone — call no brother` (`value=""`), followed
by the brother names; state is `''` by default (`:201`) and `gangChoice` is validated against the offered ids
(`:203`), so a stale or foreign id degrades to alone. The SSR case proves the select is absent for a gang-less
heir and appears with exactly two options (alone + `Titus Vex`) after `addJungenGangBrother`
(`src/game/jungenUi.test.ts:428-440`).

**4. The elite gate and the other blades are untouched.**
The strike buttons keep `disabled={!elite || targets.length === 0}` (`src/components/SchoolStrikePanel.tsx:257`),
so a non-Elite row shows the picker but cannot fire. Only the Jungen school renders the picker block (`:280`); the
Mädchen palette receives no options and its `onStrike` stays three-argument (`src/components/PolityView.tsx:439-444`,
`src/components/SchoolStrikePanel.tsx:70-76`). No palette token was changed; only the Jungen intro copy at
`:395-402` was rewritten to say Zersetzung is an eleven-technique duel on a citizen or another heir, while torture
remains the blunt blade on anyone.

**5. The prop chain and the App branch are wired end to end.**
`src/components/JungenOperationsPanel.tsx:36` imports `SchoolStrikeOptions` and its `onJungeStrike` prop takes
`options?: SchoolStrikeOptions` at `:657`; `src/components/PolityView.tsx:109` imports it and its prop takes the
same optional argument at `:441`. `src/App.tsx:311` imports the type; the handler at `:3982-3987` accepts
`options?`, refuses any method other than zersetzung/torture (`:3991-3995`), and at `:3996-4006` calls
`jungeStrike(campaign, heirId, targetId, method, options?.techniqueId ?? 'simple_sabotage', options?.gangBrotherId ?? null)`
for `'zersetzung'` and the unchanged four-argument `jungeStrike(campaign, heirId, targetId, method)` otherwise.
The landed engine signature (`src/game/jungeTargetOps.ts:431-438`) accepts both; the resolver branch at `:451-455`
returns `outcome.method: 'zersetzung'` (`:466`), so the existing `outcome` world-stage open at `src/App.tsx:4014-4025`
still sees a Zersetzung outcome and the toast still shows `res.message` (`:4009`). The only non-test production
calls of `jungeStrike` in `src/` are these two App lines.

**6. What is proven and what is Unverified.**
The visible state and the option payload are proven by server-rendered markup and by the exported pure helper plus
source assertions — `src/game/jungenUi.test.ts:444-470` asserts `schoolStrikeOptions('jungen', 'zersetzung',
'dead_bird', 'heir_b')` yields both fields, that tortures and Mädchen blades yield `undefined`, and that the panel
and App source contain the hand-off. This package has no jsdom, happy-dom or testing-library (`package.json`), so
**a real browser click that flips the select, fires the button and reads the resolver's seeded roll is Unverified**;
the source-string assertions at `src/game/jungenUi.test.ts:461-470` are the stand-in. No browser was run here.
The engine's richer outcome fields (`humiliationAfter`, `ghost`, `gangTurns`) are returned to the caller but the
palette only prints the engine's `message`; no ledger readout was added, and that was not part of the brief.

## Wave-2 task

### Browser-prove the Zersetzung palette: click a technique and a gang brother, then assert the resolver's roll, debit and outcome notice render

Extend the AppDriver E2E harness so a real browser opens the Jungen Shadow Palette, sets
`[data-testid="jungen-zersetzung-technique-<heirId>"]` to a non-default technique (for example `dead_bird`),
optionally sets `[data-testid="jungen-gang-call-<heirId>"]` to a gang brother, clicks
`[data-testid="jungen-strike-zersetzung-<heirId>"]`, and asserts against the post-click state: exactly the chosen
technique's cost is debited, the resolver's seeded roll and chance match `resolveZersetzung`, humiliation and
psyche move per `ZERSETZUNG_ROUND_TABLE`, the notice equals the engine `message`, and `outcome.zersetzung` is
present. Repeat with and without a gang brother so the multiplier and darkness share are proven through the UI,
not only through the source assertions at `src/game/jungenUi.test.ts:461-470` that stand in for the missing click today.

## Confidence

**High** on the UI contract, the widened prop chain and the App branch: the project typechecks after seat-14's
engine landed, both focused UI test files are green, and the option payload is a pure, directly tested function.
**Medium** on the click path at runtime: React's server renderer proves the controls exist and the helper proves
the payload, but no real click was fired in this package, so the interactive hand-off remains Unverified.
**Low** on nothing claimed as landed; the missing browser proof and the absence of an outcome ledger readout are
stated above rather than hidden.

**Read-only footer — files changed by this seat:** `src/components/SchoolStrikePanel.tsx`,
`src/components/JungenOperationsPanel.tsx`, `src/components/PolityView.tsx`, `src/App.tsx`,
`src/game/jungenUi.test.ts`. No git commit; no engine file, other seat's test, README, LEARNINGS, manifest,
synthesis or other seat's report was edited. Beyond the five files named above, the only file written is this report.
