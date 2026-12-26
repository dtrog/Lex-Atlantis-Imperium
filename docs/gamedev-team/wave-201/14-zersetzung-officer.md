# Wave 201 — Zersetzunger Review

## Verdict

Conditional pass. The covert operator can run a legible subversion loop, and
rival schemes do count. `applyZersetzung` (src/game/propagandaEngine.ts:497) is
the single funnel for every rival-faction strike — the sovereign office, the
Zersetzer operative, the Whisper world rite, and the demo walkthrough — so one
shared guard set (office gate → once-per-cycle rival ceiling → 2-per-target
cap → DA check) governs all of them, and on a rival success the engine stamps
`stats.schemesExecuted + 1` and `stats.rivalSchemesExecuted + 1`
(src/game/propagandaEngine.ts:677-691). The office-path readouts are legible
for the agent/heir/slave target kinds: the "Strikes this cycle" count line and
the Speculator edge line are wired and test-asserted. The Wave-99 acceptance
(one rival decomposition per cycle) is implemented at
src/game/propagandaEngine.ts:514-526 and exercised by the green suite.

Grade: pass with conditions — two P2 legibility gaps, no P0/P1. F1: the Whisper
world rite previews a ready −9-influence offer even when the once-per-cycle
ceiling will refuse it. F2: the rival once-per-cycle ceiling has no pre-click
readout at all. Neither bug spends resources (the rival guard fires before the
DA check, src/game/propagandaEngine.ts:514-526 vs :527-529), but both break
the covert page's stated truth contract
(doctrine/zersetzung-and-propaganda.md:112).

## Evidence inspected

Files read line-by-line (executed read anchors):

- src/game/propagandaEngine.ts (731 lines).
  - `applyZersetzung(campaign, targetId, targetKind, techniqueId)` at :497-696.
  - Guard order: `canPerformAction(campaign, 'zersetzung')` at :503;
    technique/target-kind validation at :505-509; once-per-cycle rival guard at
    :514-526 (`campaign.stats?.rivalStrikeCycle === campaign.cycle` → refuse
    "A rival legation was already decomposed this cycle — the legation is
    watching until the next cycle." at :524); DA check at :527-529.
  - 2-per-target cap via `zersetzungOfficeStrikesThisCycle` at :531-543, with
    `ZERSETZUNG_TARGET_CYCLE_CAP = 2` at :166.
  - Rival branch at :557-574: disenfranchised refuse at :562; influence drop
    15 for character_assassination else 9 at :566; disenfranchise at
    influence ≤ 20.
  - Rival success stamps `schemesExecuted + 1`, `rivalSchemesExecuted + 1`,
    `rivalStrikeCycle = campaign.cycle` at :677-691.
  - `ZERSETZUNG_TECHNIQUES` (11 rows, cost 45–95) at :119-131.
  - `zersetzungStrikeCountLine` at :204-215 (full strings at :212 and :214).
  - `zersetzungSpeculatorEdgeLine` at :221-228 (+2 psyche, heir/agent only,
    only when Speculator office).
  - `ZERSETZUNG_LEDGER_VISIBLE = 8` at :235; `zersetzungLedgerCountLabel` at
    :237-244.

- src/game/operativeEngine.ts:234-251 — `runOperative` `'zersetzung'` case
  builds `{...campaign, currentOfficeId: 'custos_umbrae'}` then calls
  `applyZersetzung(assumed, faction.id, 'rival_faction',
  zersetzerTechniqueId(op))`. Zersetzer archetype cost 260 at :34;
  `ZERSETZER_DEFAULT_TECHNIQUE = 'pebble_counters'` at :133.

- src/game/zersetzungResolver.ts:483-806 — the separate Junge-school path
  `resolveZersetzung` (targets `'citizen' | 'heir'` only; `ZersetzungTargetKind`
  at :100). Re-exports `ZERSETZUNG_TARGET_CYCLE_CAP` at :72; walking-ghost
  (`psyche <= 0 && humiliation >= 100`) at :399-403; excluded
  consort/psychiatrist/pet/beast via `findZersetzungTarget` at :333-346. This
  path shares the `zersetzungRecords` ledger and the 2-cap constant but has
  different target kinds and does not use the rival once-per-cycle guard.

- src/game/worldRites.ts:735-835 — `whisperOffer`. Gates at :745 (stage+office),
  :754-766 (findRival), :770-775 (disenfranchised → `no_rival`), :777-783
  (technique exists), :786-790 (affordable). It never checks
  `campaign.stats?.rivalStrikeCycle === campaign.cycle`.
- src/game/worldRites.ts:386-422 — `measureWhisperApplied` calls
  `applyZersetzung(campaign, rival.id, 'rival_faction', RUMOR_SEEDING_ID)` and
  on `!applied.ok` returns a fallback of the nominal deltas (influence −9,
  shadow +3, dinarii cost) without signalling the refusal (:404-406).
- src/game/worldRites.ts:218-222 — `RUMOR_SEEDING_ID = 'rumor_seeding'`,
  `RUMOR_SEEDING_INFLUENCE_DROP = 9`, `RUMOR_SEEDING_SHADOW = 3`.

- src/game/actionGating.ts:67 — `ACTION_OFFICE_REQUIREMENTS.zersetzung =
  'custos_umbrae'`; :92 — `ACTION_ADDITIONAL_OFFICES.zersetzung =
  ['speculator']`; `canPerformAction` at :96-122 (imperator OR allowed offices
  OR an unexpired `activeAuthorityGrant`); `canPerformStageGatedAction` at
  :145-156 adds Trial-of-Spirit + stage gate.

- src/game/saveSystem.ts:608-632 — stats normalization;
  `rivalStrikeCycle: finiteNumber(stats.rivalStrikeCycle, 0)` at :632; legacy
  rival-scheme recovery at :616-631.

- doctrine/zersetzung-and-propaganda.md:58 ("One rival strike per cycle… A
  disenfranchised rival cannot be targeted."), :60 ("Twice a cycle per
  target"), :112 ("…always tell the truth… promise no strike the sovereign's
  purse cannot deliver.").

- docs/gamedev-team/wave-98/00-synthesis.md — accepted W2-ZERSETZUNG-98-01 (one
  rival-side Zersetzung per cycle); Wave 98 finding Z-98-01 (7 simple_sabotage
  clicks disenfranchised a rival in one cycle).

- src/components/WorldRitesPanel.tsx — `sealWhisper` at :504-522 calls
  `onWorldWhisper(offer.rivalId)` and surfaces `result.message` on `!ok` at
  :521; offer preview renders influence `{before} → {after}` at :872 and detail
  `"{cost} DA · influence −9 · Shadow +3"` at :822; status pill/gate handling
  at :544-555.

Loop walkthrough (traced, not narrated): pick a rival legation → pick a
technique (11 options, 45–95 DA) → `applyZersetzung` checks office → checks the
once-per-cycle rival ceiling → checks the 2-cap → checks DA → applies the
influence drop (or disenfranchises at ≤ 20) → records the strike in
`zersetzungRecords` → stamps the counters. The same function is what the
operative, the Whisper rite, and the demo walkthrough all call.

Executed test runs (all green, via `./node_modules/.bin/tsx --test`):

- `tsx --test src/game/propagandaEngine.test.ts` → 24 cases, 0 fail (asserts
  `rivalStrikeCycle` set at :507).
- `tsx --test src/game/zersetzungOffice149.test.ts` → 9 cases, 0 fail (2-cap,
  speculator +2, ledger rendering).
- `tsx --test src/game/operativeEngine.test.ts` → 20 cases, 0 fail (rival stamp
  +1 asserted at :258-259; no phantom strike at :243-244).
- `tsx --test src/game/rivalSchemes.test.ts` → 7 cases, 0 fail (rival counts as
  executed scheme at :66-67, :82-83; refusal leaves counters untouched at
  :161-162; normalization idempotent at :127-128).
- `tsx --test src/game/zersetzungResolver.test.ts` → 17 cases, 0 fail.

Grep evidence (executed):

- `grep applyZersetzung src/game` → call sites demoWalkthrough.ts:1355,
  operativeEngine.ts:248, worldRites.ts:404 (all `rival_faction`) — confirming
  the shared funnel for the once-per-cycle guard and the 2-cap.
- `grep zersetzungStrikeCountLine` → wired only at PolityView.tsx:3519 (agent),
  :5266 (heir), :5706 (slave); rival_faction is absent, and
  src/game/zersetzungCount150.test.ts:128 asserts exactly 3 call sites.
- `grep rivalStrikeCycle src/game` → propagandaEngine.ts:514 (:688 write),
  saveSystem.ts:632 (normalize), types.ts:3910 (type),
  propagandaEngine.test.ts:507 (assert).

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| F1 | P2 | src/game/worldRites.ts:735-835 (no `rivalStrikeCycle` check) + :404-406 (fallback hides refusal) vs src/game/propagandaEngine.ts:514-526 (the guard it misses) | After any rival Zersetzung this cycle, a Whisper against any rival still renders status "ready" with "influence −9 · Shadow +3" (worldRites.ts:822). Sealing then shows the refusal (WorldRitesPanel.tsx:521) and spends nothing — so no resource loss, but the card promises a strike the engine will not deliver, violating the truth contract at doctrine/zersetzung-and-propaganda.md:112. Reproduces whenever the once-per-cycle ceiling is already spent. | In `whisperOffer`, add the `campaign.stats?.rivalStrikeCycle === campaign.cycle` check and return a non-ready status (e.g. a new `'already_struck'`), or surface `applied.ok === false` from `measureWhisperApplied` so the preview renders the refusal instead of the nominal deltas. |
| F2 | P2 | src/components/PolityView.tsx:3519 / :5266 / :5706 (count line only for agent/heir/slave); rival ceiling enforced at src/game/propagandaEngine.ts:514-526 | The rival once-per-cycle ceiling (effective cap 1 via `rivalStrikeCycle`) has no pre-click readout, so the player discovers the lock only through the post-click refusal. Reusing the existing "Strikes this cycle: N/2" line would mis-describe rivals (their true cap is 1, not 2), so a rival-specific hint must be authored rather than borrowed. | Add a rival-specific pre-click hint (e.g. "A rival legation was already decomposed this cycle") on rival_faction target rows; do not reuse `zersetzungStrikeCountLine`. |

F1 repro steps: (1) on cycle N, run any rival strike to success (office, or
operative, or a first Whisper); (2) open the World Rites panel and inspect a
Whisper against a different rival; (3) the offer still shows "ready" and
"influence −9 · Shadow +3"; (4) seal it — the refusal message appears and no
DA/influence/shadow change. The preview lied about all three deltas.

F2 repro steps: (1) on cycle N, run one rival strike to success; (2) inspect the
rival target row in PolityView before clicking again; (3) there is no "already
decomposed this cycle" hint (unlike agent/heir/slave, which show the count
line); (4) the refusal is discovered only on click.

Already strong (no action needed):

- Rival schemes count. `applyZersetzung` stamps both `schemesExecuted` and the
  rival subset on success (src/game/propagandaEngine.ts:677-691); verified by
  rivalSchemes.test.ts:66-67, :82-83 and operativeEngine.test.ts:258-259, and
  refusal leaves counters untouched (rivalSchemes.test.ts:161-162).
- The once-per-cycle rival guard and the 2-per-target cap are shared across
  office, operative, Whisper, and demo walkthrough because all four paths
  funnel through `applyZersetzung` (call sites demoWalkthrough.ts:1355,
  operativeEngine.ts:248, worldRites.ts:404).
- The 2-cap and the zersetzung ledger are shared between the office path and
  the Junge school via `zersetzungRecords`, and the ledger renders in PolityView
  (data-testid `zersetzung-ledger`, asserted by zersetzungOffice149.test.ts:
  226-240).
- The office-path readouts are legible: the strike-count line and the Speculator
  edge line are wired and asserted (zersetzungCount150.test.ts,
  zersetzungOffice149.test.ts), and legacy saves recover rival schemes without
  double-counting (rivalSchemes.test.ts:119-128).

## Wave-2 task

Goal: make the rival once-per-cycle ceiling legible and truthful before the
click, closing F1 and F2.

Files:
- src/game/worldRites.ts — add the `rivalStrikeCycle === cycle` guard to
  `whisperOffer` (or surface `applied.ok` from `measureWhisperApplied`) so a
  Whisper returns a non-ready status when the cycle ceiling is already spent.
- src/components/WorldRitesPanel.tsx — map the new status to a pill and gate
  line, extending `WHISPER_PILL` and the `whisperGate` switch at :544-555 to
  match the existing `no_rival`/`office`/`purse` handling.
- src/components/PolityView.tsx — author a rival-specific pre-click hint for
  rival_faction target rows (do not reuse `zersetzungStrikeCountLine`).
- src/game/worldRites.test.ts (or colocated whisper test) and
  src/game/zersetzungCount150.test.ts — extend coverage for the tripped-ceiling
  cases.

Acceptance:
- `whisperOffer` returns a non-ready status (not "ready") when
  `campaign.stats?.rivalStrikeCycle === campaign.cycle`, for any rival,
  including a rival that was not the earlier strike target.
- The Whisper panel renders that status with no −9 influence preview, and
  sealing is impossible in that state.
- A rival_faction row shows a pre-click hint that the cycle ceiling is already
  spent.
- All existing focused tests still pass, and new tests assert both the
  refusal/status and the rival hint.

Out of scope: any change to office/Junge mechanics, the once-per-cycle guard
itself, DA costs, the technique table, or the save-compatibility repair (the
`rivalStrikeCycle` normalization at saveSystem.ts:632 already shipped and is
correct for fresh campaigns).

## Confidence

High. Every finding is anchored to files I read line-by-line and to five test
runs I executed green; the shared funnel (one `applyZersetzung` for all rival
strikes) is confirmed by grep call-site enumeration, so the guard/reach claims
are not inferred from stale narration.

Unverified:
- I did not run the full `npm test` suite, the wave gate (`npm run wave:check
  -- --wave 201`), `npm run lint`, or any e2e/browser pass — the five focused
  test files are the only executed evidence.
- I did not click the Whisper rite in a live UI; the F1 repro is inferred from
  `whisperOffer` + `measureWhisperApplied` source and the WorldRitesPanel
  sealing path, not a browser session.
- Whether a hand-edited cycle-0 save could collide `rivalStrikeCycle = 0` with
  `cycle = 0` (saveSystem.ts:632 defaults to 0; createInitialCampaign starts at
  cycle 1, strategyEngine.ts:413) — a marginal legacy-save edge I did not
  construct.
- doctrine/zersetzung-and-propaganda.md is uncommitted in the working tree; I
  reviewed its current content, not a committed snapshot.

Read-only review; no app/tests/git changes — only file written is this report.
