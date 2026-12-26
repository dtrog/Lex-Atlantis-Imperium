# Wave 121 — Zersetzung Officer: the darkness floor holds

## Verdict

**PASS — engine lane only. F4 is closed and F8 is ruled intended; the focused and wider Jungen suites are green and `./node_modules/.bin/tsc --noEmit` exits 0.**

- **F4** — the `Math.max(1, …)` floor is gone. The gang share is now `Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE)` (`src/game/zersetzungResolver.ts:516`), read from the award the strike actually received at `:506` and before the auto-rite at `:522-531`: striker at 100 → award 0 → share 0; 95 → award 5 → 1; 99 → award 1 → 0; full reward 10 → 3; the legacy graduate still totals 28 with brother 3.
- **F8 ruling — INTENDED, not a bug.** `beliefErosion: 0` on the panel's proof-only named-target Zersetzung rite truthfully records that no technique ran (`src/components/JungenOperationsPanel.tsx:239` sends only `targetId` + `targetName`). The ruling now lives at `src/game/jungenEngine.ts:292-303` and `:546-551`; behaviour touched nothing.
- **Tests** — three new cases at `src/game/jungenZersetzung120.test.ts:426`, `:448`, `:467` (suite 8 cases); 5 focus files 58 cases, 14 focused Jungen files 177 cases, 0 fail.
- **No blockers.** Wiring notes (F6): the 119 suite's stale `Math.max(1, …)` expression was left as-is and is harmless at 10; `jungenEngine.ts` changed by comments only.

## Evidence inspected

- Brief: `docs/gamedev-team/wave-121/00-brief.md:11` (F4 statement, old floor at `src/game/zersetzungResolver.ts:508-509`), `:13` (F8 statement), `:24-29` (binding engine contract), `:52` (report contract), `:57` (seat-14 checks).
- Resolver before edit: `src/game/zersetzungResolver.ts:494-531` (the success block: reward, old share read, rite call), `:655-669` (gang block), `:25-31` (doc bullet), `:67` cap 2, `:69` reward 10, `:79` turns 2, `:81` erosion ×1.25, `:83` share 0.25, `:716-723` outcome fields.
- After edit: doc bullet `:29-31`, `gangShare = 0` `:502`, `addJungenDarkness(…, ZERSETZUNG_DARKNESS_REWARD)` `:506`, Wave 121 comment `:511-514`, `afterStrikeDark` `:515`, share `:516`, belief erosion `:517-519`, `performJungenRite` `:522-527`, `gangShare` paid `:666`, `gangDarkness = afterBrother - beforeBrother` `:668`.
- `src/game/jungenEngine.ts:62-63` (`JUNGEN_DARKNESS_RISE.zersetzung = 18`; legacy 10 + 18 = 28), `:141-150` (`sealedJungenRites`, `jungenRitesComplete` read only the sealed list), `:292-303` (`JungenRiteProof.beliefErosion` doc), `:546-551` (writer comment and `Math.max(0, proof.beliefErosion ?? 0)`).
- Outcome assembly read: `src/game/zersetzungResolver.ts:693-727` (every `ZersetzungRoundOutcome` field; `darknessDelta` `:719`, `gangDarkness` `:723`), message `:679-690`, deed `:671-674`.
- Fixtures used by the new cases: `src/game/jungenZersetzung120.test.ts:234-240` (helper `withStrikerDarkness` maps `dynasty.heirs` and sets `jungen.darkness`), plus `eliteFixture` and `withGangBrother` from Wave 120 in the same file.
- `src/game/jungenEngine.ts:145` filters sealed rites on `rites[kind]?.sealed === true` only — the graduation check never reads `beliefErosion`.
- F8 readers: grep of `beliefErosion` over `src/game`, `src/components`, `src/App.tsx` gives production matches only at `src/types.ts`-style declarations (`src/game/types.ts:560`, `:722`), save normalisation `src/game/saveSystem.ts:1612`, the writers (`src/game/jungenEngine.ts:551`, `src/game/zersetzungResolver.ts:526`, the board's separate ledger at `src/game/jungenMissionBoard.ts:866`) and round-table data. No display or gate reads the rite proof field; the one `src/components` hit (`SchoolStrikePanel.tsx:58`) is the round table's own erosion line.
- Suites read before editing: `src/game/jungenZersetzung120.test.ts:286-346` (legacy + sealed Elite gang cases, old floor encoded at `:306`), `:387-425` (refusals), and the 119 gang case `src/game/jungenZersetzung119.test.ts:408-411`.
- `docs/gamedev-team/wave-120/14-zersetzung-officer.md:8-9`, `:53` (what Wave 120 delivered: the floored share, read at `:508-509`).

Commands actually run from the repository root:

```text
./node_modules/.bin/tsx --test src/game/jungenZersetzung120.test.ts src/game/jungenZersetzung119.test.ts \
    src/game/zersetzungResolver.test.ts src/game/jungenEngine.test.ts src/game/jungenCareer.test.ts
  -> tests 5, pass 5, fail 0  (8 + 12 + 17 + 11 + 10 cases)
./node_modules/.bin/tsx --test src/game/jungeFairGame.test.ts src/game/jungenBoardUi.test.ts \
    src/game/jungenCareer.test.ts src/game/jungenEngine.test.ts src/game/jungenMissionBoard.test.ts \
    src/game/jungenOperations.test.ts src/game/jungenPalette.test.ts src/game/jungenProof118.test.ts \
    src/game/jungenStage.test.ts src/game/jungenStory.test.ts src/game/jungenUi.test.ts \
    src/game/jungenZersetzung119.test.ts src/game/jungenZersetzung120.test.ts src/game/zersetzungResolver.test.ts
  -> tests 14, pass 14, fail 0  (177 cases)
./node_modules/.bin/tsc --noEmit
  -> no output, exit 0
```

| # | Case in `src/game/jungenZersetzung120.test.ts` | Line |
| :--- | :--- | :--- |
| 1 | F4 at the cap: striker 100 → award 0 → `gangDarkness 0`, brother unchanged, striker stays 100, 45 DA paid, turns still 2 | `:426` |
| 2 | F4 near the cap: 95 → award 5 → brother 1; 99 → award 1 → brother 0 (rounded quarter of the actual award) | `:448` |
| 3 | F4 full reward: uncapped striker takes 10, brother takes round(10 × 0.25) = 3, unchanged | `:467` |
| — | Re-derived assertion (old floor removed): sealed-Elite case now asserts `Math.round(10 × 0.25)` with no floor; helper `withStrikerDarkness` | `:317`, `:234` |

## Findings

**F1 — F4 fixed at the source: the share is derived from the award actually booked.** `next = addJungenDarkness(next, heirId, ZERSETZUNG_DARKNESS_REWARD)` runs at `src/game/zersetzungResolver.ts:506`; `afterStrikeDark` is read at `:515`; `gangShare = Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE)` at `:516`; the comment at `:511-514` states there is NO floor of 1, and the doc comment at `:29-31` records the rule (10 → 3, 5 → 1, 0 → 0). Payment is the same block as before: `addJungenDarkness(next, gangBrotherId, gangShare)` at `:666`, with `gangDarkness = afterBrother - beforeBrother` at `:668`. A striker at 100 is awarded 0 by the clamp → share = round(0 × 0.25) = 0 → the brother's darkness does not move and the outcome field `gangDarkness` is 0 (`:723`). Constants untouched (`:69`, `:79`, `:81`, `:83`).

**F2 — pinned at the cap: 100 → award 0 → share 0, no phantom +1.** `src/game/jungenZersetzung120.test.ts:426-446` builds `eliteFixture` + `withGangBrother` + `withStrikerDarkness(…, 100)` (helper `:234`), lands `simple_sabotage` with brother `heir_g`, and asserts `ok:true`, `z.success:true`, `z.gangBrotherId === 'heir_g'`, `z.gangTurns === 2`, `z.darknessDelta === 0`, the striker stays 100, `z.gangDarkness === 0`, the brother's darkness is unchanged, dinarii still fall by 45, and `z.beliefErosion === 10` (erosion is not part of the share). Before this change the same call paid the brother 1.

**F3 — near the cap: the rounded quarter of the award actually given.** `src/game/jungenZersetzung120.test.ts:448-465` loops fresh fixtures over `[95, 5, 1]` and `[99, 1, 0]`: `darknessDelta === award`, the striker ends at `start + award` (clamped at 100), `gangDarkness === Math.round(award * 0.25) === share`, and the brother's darkness increases by exactly `share`. Arithmetic: 95 → `afterStrikeDark` 100, before 95 → delta 5 → round(1.25) = 1; 99 → delta 1 → round(0.25) = 0. Rounding follows `Math.round` at `src/game/zersetzungResolver.ts:516`; nothing else in the award, cost, erosion or turns changed.

**F4 — happy paths unchanged.** The full-reward case `src/game/jungenZersetzung120.test.ts:467-484` asserts the fixture starts with room (`beforeMain <= 90`), lands `simple_sabotage` with a gang brother, then `darknessDelta === 10`, striker `+10`, `gangDarkness === 3`, brother `+3`. The legacy-graduate case `:286-314` still gives `darknessDelta === 28` (10 reward + 18 rite, `src/game/jungenEngine.ts:62-63`) and brother 3; the sealed-Elite case `:315-337` still gives 10 → 3. The 119 gang case, `src/game/jungenZersetzung119.test.ts:408-411`, and `src/game/zersetzungResolver.test.ts` pass without edits.

**F5 — F8 ruling: intended, and now stated in the code.** `beliefErosion` on a `JungenMindRiteRecord` is the belief erosion of a landed Zersetzung technique, supplied only by the resolver's auto-seal (`src/game/zersetzungResolver.ts:517-527` passes the computed value; `src/game/jungenEngine.ts:551` reads it). The panel's named-target rite sends only `{ targetId, targetName }` (`src/components/JungenOperationsPanel.tsx:239`), so no technique ran, no roll was made, no coin was spent and no city belief moved — 0 is the honest record, not a missing contract. The proof doc block `src/game/jungenEngine.ts:292-303` and the writer comment `:546-551` say so; the `Math.max(0, …)` expression and the resolver's genuine `beliefErosion` path (`src/game/zersetzungResolver.ts:517-519`) are unchanged. No reader consumes the field: grep finds only types (`src/game/types.ts:560`, `:722`), save normalisation (`src/game/saveSystem.ts:1612`), writers and tests; the graduation gate reads sealed rites only (`src/game/jungenEngine.ts:142-150`). I invented no number and changed no behaviour.

**F6 — wiring notes and residual risk.**

- (a) `src/game/jungenZersetzung119.test.ts:408` still asserts `Math.max(1, Math.round(ZERSETZUNG_DARKNESS_REWARD * ZERSETZUNG_GANG_DARKNESS_SHARE))` with a '10 → 3' note next to a plain `=== 3` at `:409`. It was left untouched (not my suite to rewrite this wave) and passes because the value is 10 → 3; anyone copying that expression would re-introduce the floor. The 120 suite no longer carries a floor anywhere.
- (b) `src/game/jungenEngine.ts` changed by comments only (the proof doc `:292-303` and the writer comment `:546-551`); `src/game/jungenZersetzung120.test.ts` gained the helper `:234`, the re-derived assertion `:317` and the three cases; `src/game/zersetzungResolver.ts` gained the share formula `:516` and the doc rule `:29-31`.
- (c) Not edited: `src/game/jungenZersetzung119.test.ts`, `src/game/zersetzungResolver.test.ts`, `src/game/jungeTargetOps.ts`, `src/App.tsx`, UI, E2E, README, LEARNINGS, manifest, synthesis or another seat's report; no git commit.
- (d) No browser, stage or E2E run was made from this lane: the citadel's display of the ghost, technique and gang lines remains **Unverified** here (seat-08 and seat-10 own that surface). Only focused suites and `tsc` ran; the full `npm test` and the wave-wide gate were not run in this lane.

## Wave-2 task

### W2-ZERSETZUNG-121-01 — Give the gang share one exported pure helper and retire the last Math.max(1, …) expression from the 119 suite

Move the share arithmetic into one exported pure function in `src/game/zersetzungResolver.ts` — `gangShareForAward(award)` returning `Math.round(award * ZERSETZUNG_GANG_DARKNESS_SHARE)` with no lower floor — call it from `resolveZersetzung` at the current `:516` and from the tests, then rewrite `src/game/jungenZersetzung119.test.ts:408` to use the helper so no suite still teaches the phantom +1. Add one table case pinning the helper: award 0 → 0, award 5 → 1, award 1 → 0, award 10 → 3. Proof: the focused Jungen suites and `tsc --noEmit` at 0; the resolver's `10 → 3`, `28 → 3` legacy and cap behaviour must not move.

## Confidence

- **High** on F4: the cap, near-cap, full-reward and unchanged legacy/Elite paths are asserted by executed tests (14 focused files, 177 cases, 0 fail) and `tsc --noEmit` exits 0 with no diagnostics.
- **High** on the F8 ruling: the field has no reader outside save normalisation, no technique runs on the proof-only path, and the code comments now carry the ruling; behaviour was not altered.
- **Medium** on the surroundings: no browser/E2E proof ran here, so the citadel stage's ghost chip and the harness run are Unverified in this report; seat-08 and seat-10 own them.
- **Residual risk:** the stale `Math.max(1, …)` expression in the 119 suite stays green only because its fixture is the sealed Elite (10 → 3); the Wave-2 task retires it.

**Read-only footer — files changed by this seat:** `src/game/zersetzungResolver.ts` (F4 share formula + doc rule), `src/game/jungenEngine.ts` (F8 ruling comments on `JungenRiteProof` and the writer; no behaviour change), `src/game/jungenZersetzung120.test.ts` (helper, re-derived floor assertion, three new cases), and this report. No App, UI, E2E, README, LEARNINGS, manifest, synthesis or other seat's report was edited; no git commit.
