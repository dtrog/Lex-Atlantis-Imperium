# Wave 116 — Lane B: Jungen UI reachability (W2-JUNGEN-UI-116-01)

## Verdict

PASS — the Atlantis Jungen path is reachable from the Domus UI end to end: enrol → four ordered mind rites → darkness meter / psychiatrist → gang → dosing → mission board for Junge · Elite → strike palette, with three Stage-4 guide steps pointing at the Jungen panel and mission board. `npx tsc --noEmit` exits 0; the new tests and all Jungen/guide tests pass. Full `npm test` is 280/282 with only two pre-existing asset-provenance failures unrelated to this lane (see Verified).

## Shipped

### New pure helper — `src/game/jungenBoardUi.ts` (325 lines, zero React)
- `STRIKE_TARGET_KIND_LABELS` + `strikeTargetKindLabel(kind)` + `strikeTargetDetail(target)` — map the engine's `JungeStrikeTarget.kind` (citizen/beast/pet/heir/spouse/psychiatrist) to the readable target detail the SchoolStrikePanel used to get from its local fallback; a non-empty `detail` still wins.
- `JUNGEN_RITE_LABELS`, `jungenRiteSteps(heir)` → ordered `{kind,label,sealed,next,rise,order}` for the four rites (`JUNGEN_RITE_ORDER` / `JUNGEN_DARKNESS_RISE`), `nextJungenRite(heir)`, `jungenGraduationHint(heir)` — names the next rite and remaining drills; returns ready / all-rites-sealed-but-drills-left / null outside the school.
- `JUNGEN_DOSE_ORDER`, `jungenDoseOptions(campaign, heirId)` → per-substance `{substance,label,rite,stock,cost,available,reason}` using `JUNGEN_DOSE_TABLE` + `jungeViceStock` and the engine's price/darkness formula (round(price × darkness / 20)), plus once-per-cycle and not-of-Jungen checks; `jungenGangView(campaign, heirId)` → current members with rank, eligible enrolled brothers (not self, not already in the gang, not full), `count`/`max: JUNGEN_MAX_GANG`.
- `jungenBoardView(campaign, jungeId)` → lock state (verbatim engine reason), heat, offers ranked by bid with `leader`, `canServe`, `serveReason`, shortfall, reward line, resolved flag + resolution, `boardDrawn`; `defaultJungenMissionMethods(offer)` → all `talk`.

### New component — `src/components/JungenMissionBoardPanel.tsx`
- Rendered inside the Concilium Umbrae panel. For each enrolled heir: board lock reason before graduation, heat, queue draw button (`ensureJungenMissionBoard`), perks and resolution history for graduates.
- Each offer card shows rank, bid (incl. sweetener), patron class label + name, title, brief, target list with a method select per target (`JUNGEN_MISSION_METHODS`), escalate checkbox, reward line, outbid button (cost shown), resolve button gated on `jungenMissionCanServe` with the engine's queue reason, and the resolution outcome summary.

### `src/components/JungenOperationsPanel.tsx` (wiring + copy; palette pass by lane-d)
- Four rites in order with sealed state, darkness rise per rite, and a single next-rite button calling `onPerformJungenRite(heirId, kind)`; `jungen-graduation-hint` when `jungenGraduationReady`; graduation is completed by the App handler calling `graduateJungenIfReady` after the rite.
- Gang block: current members (name · rank), count of four, eligible brother select + add button calling `onAddJungenGangBrother`; full / none states.
- Dosing tray: Nectar / Soma / Dust buttons showing stock and cost, disabled with reason when unavailable, calling `onDoseJungeVice`.
- Mission board mounted under the enrolled cards; the old summary copy is rewritten (rites in order, graduate-only strike, the Jungen methods, the board, “the psychiatrist”), no four-method / “himself” wording survives.

### `src/components/SchoolStrikePanel.tsx`
- Target options and detail now use `strikeTargetDetail` (engine target has `kind`, no `detail`) — fixes the trailing `·` / empty detail; `target.kind` is the source.
- Strike buttons stay gated on Junge · Elite (engine `jungeStrike` requires graduation; tested in `jungeFairGame.test.ts`), but the darkness die is now open to any enrolled Junge (engine `rollJungeDarkness` is enrolment-gated and once per cycle); stale gate titles updated.
- Copy enumerates each school's real methods (Jungen: Zersetzung + torture; Mädchen: assassinate + humiliate) and “the psychiatrist”. Also fixes the school-key filter (`schools: 'junge'` vs prop `'jungen'`) that had hidden all Jungen method buttons (one-line fix applied by lane-d during their palette pass). Mädchen branch untouched.

### `src/App.tsx` + `src/components/PolityView.tsx`
- Direct engine imports replace the stale `jungeStrikeFn` / `jungeDarknessRollFn` bridges and their “still being carved/drawn” toasts; new handlers `onPerformJungenRite` (+`graduateJungenIfReady`), `onAddJungenGangBrother`, `onDoseJungeVice`, `onEnsureJungenMissionBoard`, `onOutbidJungenMission`, `onResolveJungenMission`, all `setCampaign(res.state)` + toast.
- PolityView threads the six new callbacks to JungenOperationsPanel; comments corrected (roll enrolment-gated, Jungen strike two-method).
- `GUIDE_ANCHORS` gains `jungen-panel` and `jungen-mission-board`.

### `src/game/progressionGuide.ts`
- `GuideAnchor` adds `'jungen-panel' | 'jungen-mission-board'`.
- Three Stage-4 Domus steps after the Mädchen branches and before the generic Domus Hub fallback: (1) eligible son → “Send him to the Atlantis Jungen” (anchor jungen-panel); (2) enrolled, not graduated → next-rite / all-rites-sealed step with sealed count, order, graduation hint (anchor jungen-panel); (3) graduated → “answer a petition on the mission board”, outbid/method/resolve copy (anchor jungen-mission-board). Female-fixture guide tests unaffected.
- `progressionGuide.test.ts`: 10th case covering eligible → enrolled → sealed → graduated transitions (label 9 → 10 cases).

### Tests added
- `src/game/jungenBoardUi.test.ts` — 16 consolidated cases: kind labels/detail fallback, rite order/rise/next, sealing advances darkness, graduation hints, dose options/cost/stock/once-per-cycle, gang view eligibility/full, board lock, ranking/leader/shortfall, draw state, outbid re-rank, default methods, resolve → history → next leader.
- `src/game/jungenUi.test.ts` — 8 SSR (`renderToStaticMarkup`) cases: rites order + next button + graduation hint, sealing advances the next rite, ready hint, gang count/add, dosing tray disable, mission board offers/draw/lock/history, and copy/listing of the Shadow Palette target kinds (plus `jungen-strike-zersetzung-*` / `jungen-strike-torture-*` only, roll open to a non-graduate).
- `src/game/progressionGuide.test.ts` — new Wave 116 guide case.

## Files changed
- NEW `src/game/jungenBoardUi.ts`
- NEW `src/game/jungenBoardUi.test.ts`
- NEW `src/game/jungenUi.test.ts`
- NEW `src/components/JungenMissionBoardPanel.tsx`
- `src/components/JungenOperationsPanel.tsx` (rites / gang / dosing / board mount / copy)
- `src/components/SchoolStrikePanel.tsx` (target kind detail, gates, copy, school-key filter)
- `src/components/PolityView.tsx` (new props + threading)
- `src/App.tsx` (direct engine handlers + toasts, GUIDE_ANCHORS)
- `src/game/progressionGuide.ts` + `src/game/progressionGuide.test.ts`
- `docs/gamedev-team/wave-116/lane-b-ui.md` (this report)

## New testids
- Rites: `jungen-rite-next-${heirId}` (+`data-rite-kind`), `jungen-mind-rite-${kind}-${heirId}` (now `data-rite-order`, `data-rite-rise`, `data-rite-state`), `jungen-graduation-hint-${heirId}` (`data-graduation-ready`)
- Gang: `jungen-gang-${heirId}`, `jungen-gang-count-${heirId}`, `jungen-gang-members-${heirId}`, `jungen-gang-member-${memberId}`, `jungen-gang-full-${heirId}`, `jungen-gang-none-${heirId}`, `jungen-gang-select-${heirId}`, `jungen-gang-add-${heirId}`
- Dosing: `jungen-dose-${heirId}`, `jungen-dose-${substance}-${heirId}` (`data-dose-available`)
- Board: `jungen-mission-board`, `jungen-board-notice`, `jungen-board-junge-${heirId}`, `jungen-board-heat-${heirId}`, `jungen-board-lock-${heirId}`, `jungen-board-drawn-${heirId}`, `jungen-board-draw-${heirId}`, `jungen-board-perks-${heirId}`, `jungen-board-perk-${heirId}-${perk}`, `jungen-board-queue-${heirId}`, `jungen-board-history-${heirId}`, `jungen-board-offer-${offerId}` (`data-board-state`), `jungen-board-rank-${offerId}`, `jungen-board-bid-${offerId}`, `jungen-board-reward-${offerId}`, `jungen-board-targets-${offerId}`, `jungen-board-method-${offerId}-${targetId}`, `jungen-board-escalate-${offerId}`, `jungen-board-resolution-${offerId}`, `jungen-board-outbid-${offerId}`, `jungen-board-resolve-${offerId}`, `jungen-board-serve-reason-${offerId}`
- Strike palette: `jungen-strike-zersetzung-${heirId}`, `jungen-strike-torture-${heirId}` now render (were hidden by the school-key bug), `jungen-strike-target-${heirId}` options show `Name · Kind label`, `jungen-darkness-roll-${heirId}` open to every enrolled Junge.

## Verified
- `npx tsc --noEmit` → exit 0.
- `./node_modules/.bin/tsx --test src/game/jungenUi.test.ts` → 8/8 cases pass; `jungenBoardUi.test.ts` → 16/16; `progressionGuide.test.ts` → 10/10; the Jungen engine/ops/story/career/stage/fair-game suites and progressionGuideLayers all pass in the full run.
- `npm test` → `ℹ tests 282`, `ℹ pass 280`, `ℹ fail 2`: `assetProvenance.test.ts` (7 cases) and `livingAtmosphere.test.ts` (3 cases) fail because `docs/art/living-atmosphere-manifest.json` references `dsh-image-gen/image-9f973c45.jpg` and `image-692cc4ed.jpg` that are absent from that path (they sit under `./.dsh-image-gen/`). These two failures were already present in the same tree before any Lane B edits (281/279 at that time) and are an asset-lane/manifest condition, not Lane B.
- Scratch files used for an SSR smoke render were deleted.

## Notes / boundaries
- Did not touch `src/game/jungenStory.ts`, `src/components/Zersetzung3D.tsx` palette or ThreadGlyph work. Lane-d-thread did a palette-only sweep of the Jungen panels and owns `tests/e2e/jungen-umbra-look.mjs`; all Lane B testids/copy preserved.
- No browser E2E for the new board was authored (lane-d's E2E covers the look); behaviour is covered by SSR tests plus engine tests.

## Wave-2 task

W2-JUNGEN-BOARD-SEED-116-01 — seed Jungen mission-board petitions from real household grudges (named patron, rival and target) so a sweetened winning bid triggers an authored consequence beat and a visible Acta whisper.

## Confidence

High: tsc exit 0; 24 new SSR/helper cases + the 10-case guide suite green; all Jungen/guide tests pass in the full run; only two pre-existing, unrelated asset-manifest failures remain. Residual risk is browser-only interaction detail (focus/scroll for the new anchors), not exercised here.