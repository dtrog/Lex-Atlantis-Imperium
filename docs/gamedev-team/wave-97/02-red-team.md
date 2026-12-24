# Wave 97 — 02 red team · Adversarial review: the thumb's ledger, the chant price, the Mädchen slay

**Seat:** red-teamer (`rv-red-team`) · **Task:** t2 (Wave-97 doctrinal review) · **Tree:** HEAD `a53b784` + uncommitted Waves 94–96, read 2026-12-24 04:46–04:53 (Europe/Brussels) · **No commit.**

## Verdict

**One P1 stands: the Wave-96 verdict is not single-writer on a Mädchen card.** Driving the real thumbs flow
(`spectacleVerdict(...)` then `buildCombatOutcome` then `applyCombatOutcome`, the order `src/App.tsx` uses) on a
victorious Mädchen `unterkind_practice` bout ends with `deeds = execution,execution` and `remains = 2` for one
victim: the thumb writes both at `src/game/spectacleInterventions.ts:1064-1071` (with `withVerdictMemory` → the
`execution` deed at `:936-940`) and the Mädchen settlement writes them again at `src/game/strategyEngine.ts:3894-3908`.
The historian's "slay writes exactly one `execution` deed" is true only of the direct-state test path
(`src/game/firstBloodThumb.test.ts:84`) and of non-Mädchen cards; no E2E clicks slay on a Mädchen card
(`tests/e2e/madchen-arena-gameplay.mjs:121` clicks only `spare`). `spectacleVerdict` itself is guarded at `:970-972`
(`if (combat.spectacleVerdict) return`), so a second thumb call cannot re-fire the block.

The rest of the wave-96 mechanic survives attack:

- legacy and corrupt history is repaired — `normalizeCampaign` on `createInitialCampaign` → `arenaVerdictHistory: []`;
  a junk list → two repaired `{choice, cycle, victimName≤80}` entries; a string value → `[]`;
- the preview faces and the receipt agree with the engine because UI (`CombatArena3D.tsx:1761-1770`) and
  `spectacleVerdict` both call the same `verdictPayout`, and the receipt only renders when
  `stamped.choice === combat.spectacleVerdict` (`CombatArena3D.tsx:5025-5028`);
- `arenaVerdictHistory` has a sanitizer entry at `src/game/saveSystem.ts:1204` (the only test evidence for it is missing,
  see RT-97-05);
- a fresh campaign's first chant is `humiliate` (default branch), so there is no "no chant" dead state.

Four P2s follow: the satiety ladder is bypassed by a 1:1 alternation (the E2E pins that reset as intended), the chant
precedence overrides an explicit crowd demand, the finisher "contact stack" has no timeline (all cues start at the
same audio instant), and the only persistence assertions are unit-level — nothing reloads a save and reads the
history back. No P0 was found: no crash, no save corruption, no legacy-save failure survived the probes.
Recommendation: do not ship the Wave-96 satiety/chant claim as "sound" until RT-97-01 is fixed and its test runs
the real thumb path; RT-97-02 and RT-97-04 are one-line precedence/streak decisions for the lead to rule on.

## Evidence inspected

- `src/game/verdictMemory.ts` (new, read in full, 225 lines):
  - `VERDICT_SATIETY_LADDER` `{spare:[-10,-10,-10,-10], slay:[14,10,6,4], humiliate:[16,10,6,4]}` (`:44-48`), `VERDICT_CHANT_FAVOUR=6`, `VERDICT_CHANT_IGNORED=4`, `VERDICT_HISTORY_CAP=3`.
  - `verdictChant` (`:112-125`): bloodlust ≥ 50 → slay; boredom ≥ 40 → humiliate; `demand.kind==='showman'` → humiliate; `first_blood|butcher` → slay; fervor ≥ 55 → spare; else humiliate.
  - `verdictSatietyStreak` (`:128-140`): trailing-same run only, `spare` → 0.
  - `verdictPayout` → `{choice, streak, satiety, chant, chantLine, chantMatched, chantFavour, favour, applied, before, after}`; with a crowd `after = clamp(before + favour)` and `applied = after − before`.
  - `normalizeVerdictHistory` (drops unknown choices, trims `victimName` to 80, keeps the last 3).
- `src/game/spectacleInterventions.ts:888-942` — `withVerdictMemory`: history push (slice −3), one chronicle entry, `humiliate` → `recordDeed('arena_humiliation')`, `slay` → `recordDeed('execution')`, `spare` → none.
- `src/game/spectacleInterventions.ts:959-1114` — `spectacleVerdict`: guards (`:970-980`), `preCrowd = deriveCrowd({combat, events: combat.boutEvents ?? [], interventions: combat.spectacleLedger ?? [], card: combat.spectatorBout})` (`:987-993`), payout stamp `:994-999`, slay block `:1055-1081` (`recordRemains` at `:1064`, `withVerdictMemory` at `:1069`).
- `src/game/crowdMoodEngine.ts:271+` — `deriveCrowd`: seeds from `arenaRecord`, rejects a corrupt `applied`, honours `stamped.applied` only when `stamped.choice === verdict`, legacy `LEGACY_VERDICT_DELTAS` otherwise.
- `src/game/strategyEngine.ts:3887-3912` — Mädchen `slain = outcome.spectacleVerdict === 'slay'` → `recordRemains` at `:3896` + `recordDeed('execution')` at `:3904`; `:4064` — other spectator victories write only `harsh_punishment`.
- `src/game/saveSystem.ts:1204` — `arenaVerdictHistory: (value) => normalizeVerdictHistory(value)`; `normalizeCampaign` is exported at `:1437` and was called in the probe.
- `src/components/CombatArena3D.tsx`:
  - `:1748-1771` — `narrativeInput` uses `events: boutEvents ?? []`; `verdictPreviews` calls `verdictPayout` for spare/slay/humiliate with `recentChoices` from `normalizeVerdictHistory(campaign.arenaVerdictHistory)`, `crowd` and `combat.crowdDemand ?? null`.
  - `:5018-5028` — `verdictGiven` / `verdictReceipt`; `:7506-7650` — verdict card, three buttons (`slay` disabled only by `verdictGiven || isArenaTrial`), receipt shows `applied` when clamped.
  - `:4462` — finisher cue loop at the strike beat.
- `src/App.tsx:789-822` — the mirror effect writes `boutEvents`/`spectacleLedger` onto `combat` right after they change; `:804-806` `savedCombat` merges the same arrays so autosave/F5 never lags; `:901-907` load restores both from `payload.combat` (so a reload rebuilds the crowd the same way as the engine's `combat.boutEvents`).
- `src/game/arenaFinisher.ts:262-287` — `finisherImpactDelay`, `FINISHER_CONTACT_CUES` (imperial 3 cues, vanguard 2, maedchen 3, carnifex 3, gladiator 3, beast 2), `finisherContactCues`.
- `src/game/arenaAudio.ts:1550-1582` — `playCueInternal(cue, volume?, delaySeconds=0)`, `startAt = now + 0.005 + min(0.5, max(0, delaySeconds))`; `:1722-1729` — `playArenaCue(cue)` → `playCueInternal(cue)` (delay 0); `:1740-1742` — `playArenaVisualEvent` staggers `i * 0.045`.
- `src/game/deedsEngine.ts:20` — `execution: { … ethical: -18 }`; `:93-105` — `computeNotorietyFromDeeds` sums `-ethical` of every deed.
- `src/game/spectacleGrade.ts` — `gradeBout` weighted score includes `min(20, crowd.peakFervor / 5)`, `min(15, bloodlust / 6)`, `+10` humiliate / `+6` slay.
- Tests read: `src/game/verdictMemory.test.ts` (10 cases), `src/game/firstBloodThumb.test.ts:74-137`, `src/game/arenaFinisher.test.ts` (13 cases), `src/game/arenaHumiliation.test.ts` (3 cases); `tests/e2e/arena-humiliation.mjs` (chant/satiety faces, multi-bout ladder, `:507` "a slay resets the next humiliate to +16"), `tests/e2e/madchen-arena-gameplay.mjs:121` (feed loop clicks only `spectacle-verdict-spare`).
- Prior reports: `docs/gamedev-team/wave-97/01-historian.md` (claims one `execution` deed), `docs/gamedev-team/wave-96/02-test-parity-gate.md`, `docs/gamedev-team/LEARNINGS.md` (W2-PSY-91A was the deferred item now built).
- Probes written and run under `/tmp/wave97/` with `./node_modules/.bin/tsx`:
  - `probe-maedchen.ts` — victorious Mädchen `unterkind_practice` bout; `spectacleVerdict(before, won, choice)` → `buildCombatOutcome(res.combat, res.campaign)` → `applyCombatOutcome(res.campaign, outcome)` for spare, humiliate and slay.
  - `probe-satiety.ts` — 12 rolling `verdictPayout` calls, seed crowd `{fervor:40,boredom:20,bloodlust:20}`, `demand null`, history capped at 3, crowd = previous `payout.after`.
  - `probe-history.ts` — `normalizeCampaign` on a legacy campaign, a junk-filled history and a string history; `verdictChant` with a `showman` demand at bloodlust 49 and 60.
- Commands:
  - `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/firstBloodThumb.test.ts src/game/arenaFinisher.test.ts src/game/arenaHumiliation.test.ts` → 4 files, 0 fail (the P1 escapes the unit tree).
  - `grep -rln "arenaVerdictHistory" tests/e2e/` → no files.
  - `grep -n "spectacle-verdict-slay" tests/e2e/madchen-arena-gameplay.mjs` → no hit.

## Findings

| ID | Sev | Evidence file:line/command | Impact/repro | Recommended fix |
| --- | --- | --- | --- | --- |
| RT-97-01 | **P1** | `spectacleInterventions.ts:1064-1071` + `:936-940`; `strategyEngine.ts:3887-3912`; `tsx /tmp/wave97/probe-maedchen.ts` | Mädchen slay through the real thumb double-writes `execution` and double-queues remains: after thumb `deeds=execution, remains=1`; after settlement `deeds execution,execution \| remains 2`; notes "the fallen opponent was slain by the sovereign's thumb on the sand." and "Sexta Vex took her first kill — Branded Child probe died on the sand." Notoriety counts +18 instead of +9; two bodies for one victim. | Make the thumb the single writer: drop the `if (slain)` `recordRemains`/`recordDeed` block at `strategyEngine.ts:3894-3908` (keep unterkind removal + blood-rite ledger), or guard it with `campaign.arenaVerdictHistory?.at(-1)?.choice !== 'slay'`; make the test helper run `spectacleVerdict(...)` first and assert exactly 1 deed + 1 remains; add a Mädchen E2E slay click. |
| RT-97-02 | P2 | `verdictMemory.ts:127-140`; `tsx /tmp/wave97/probe-satiety.ts`; `tests/e2e/arena-humiliation.mjs:507` | Satiety ladder bypassed by alternating two thumbs: always-`humiliate` yields nominal favour 22,6,2,0,0… (total 30); alternating `humiliate`/`slay` yields 22,10,12,10,10… (total 142; meter at 100 by bout 5) because the trailing-same streak never exceeds 0. E2E `:507` pins the reset as intended, so the ladder never bites for any player who varies the thumb. `spare` never sates (−10 at every streak). | Use a per-choice count inside the last-3 window (order-independent), or decay the run by one step per non-spare verdict instead of resetting; let `spare` sate or say mercy never sates. Update `verdictMemory.test.ts` and the E2E reset assertions together. |
| RT-97-03 | P2 | `CombatArena3D.tsx:4462`; `arenaFinisher.ts:268-287`; `arenaAudio.ts:1550-1582,1722-1729,1740-1742` | Finisher "contact stack" has no timeline: the strike-beat loop calls `arenaAudio.playArenaCue(cue)` for every cue, and `playArenaCue` → `playCueInternal(cue)` with delay 0, so all 2–3 cues (e.g. maedchen `poleaxe_cleave, impact_flesh, cast_chime`) start at the same audio instant; "heaviest first" is inaudible and up to three cues sum at default gain on one frame. `playArenaVisualEvent` staggers by `i * 0.045`. | Add `playArenaCueStack(cues)` using `playCueInternal(cue, undefined, i * 0.045)` (or route the stack through the visual-event path) and a unit test asserting monotonic offsets. |
| RT-97-04 | P2 | `verdictMemory.ts:119-122`; `types.ts:1577`; `tsx /tmp/wave97/probe-history.ts` | Chant contradicts an explicit crowd demand: `verdictChant({fervor:30,boredom:10,bloodlust:60},{kind:'showman'})` → `slay` (bloodlust test runs first); at bloodlust 49 the same demand → `humiliate`. On a showman card with high bloodlust the banner says "the tiers bay for blood", so obeying the card's own demand is priced "chant ignored −4". `beast` and `swift_doom` demands fall through to the mood ladder. | Check `demand.kind` before the mood thresholds (showman → humiliate, first_blood/butcher → slay), or suppress the chant term when the demand names a different thumb; add a 3-assert unit test for demand × mood precedence. |
| RT-97-05 | P2 | `tests/e2e/madchen-arena-gameplay.mjs:121`; `grep -rln arenaVerdictHistory tests/e2e/` → none; `grep -n sanitiz src/game/verdictMemory.test.ts` → none; `tsx /tmp/wave97/probe-history.ts` | Blind spots around the persistence claim: no E2E reloads a save and reads `arenaVerdictHistory` back; no unit test touches the `saveSystem.ts:1204` sanitizer entry (probe shows it works: legacy → `[]`, junk list → 2 repaired entries, string → `[]`). No test clicks slay on a Mädchen card — that is why RT-97-01 escaped; the only slay clicks (`tests/e2e/arena-fatality.mjs:149`) are non-Mädchen. | Add a unit round-trip (`normalizeCampaign` with 4 valid + junk entries → 3 kept, no throw) and an E2E step that takes the slay thumb on a Mädchen bout and asserts one `execution` deed and one remains after Continue. |

### RT-97-01 — detail (P1, double-fired deed and remains on a Mädchen slay)

```
$ ./node_modules/.bin/tsx /tmp/wave97/probe-maedchen.ts
== verdict slay ok true The thumbs turn down — the fallen opponent is finished on th
 campaign after thumb: deeds execution | remains 1 | history ["slay"] | payout {"fervor":20,"boredom":-2,"bloodlust":6}
 outcome.spectacleVerdict slay victory true
 FINAL deeds execution,execution | remains 2 | unterkind
 deed notes execution: the fallen opponent was slain by the sovereign's thumb on the sand. || execution: Sexta Vex took her first kill — Branded Child probe died on the sand.
```

- The same probe run with `spare` gave `deeds '' | remains 0`, and with `humiliate` gave `deeds arena_humiliation | remains 0` — the duplicate is specific to `slay` on a `fighter.kind === 'madchen'` card.
- `src/game/firstBloodThumb.test.ts:126-137` asserts `remains.length === 1` and `executions.length === 1`, but its helper (`:74-89`) never calls `spectacleVerdict` — it seeds `spectacleVerdict: verdict` on the state (`:84`), so only the settlement writer runs there.
- Every Mädchen E2E bout of `tests/e2e/madchen-arena-gameplay.mjs:121` takes the `spare` thumb; `spectacle-verdict-slay` never appears in that file.
- Non-Mädchen cards write only `harsh_punishment` at settlement (`strategyEngine.ts:4064`), so the visible defect is confined to the Mädchen branch; the fix must not drop the deed/remains for any path where the thumb did not write them (legacy in-flight save).

### RT-97-02 — detail (P2, ladder bypass by alternation)

- Seed crowd `{fervor:40,boredom:20,bloodlust:20}`, 12 verdicts, `demand null`.
- Always humiliate: favour 22, 6, 2, 0, 0, … — the chant flips to `spare` after the first thumb and each later warning costs −4.
- Alternate humiliate/slay: 22, 10, 12, 10, 10, 10, 10, 10, 10, 10, 10, 10 — the streak is 0 on every call because the trailing choice always differs; satiety stays at 16 for humiliate and 14 for slay forever. Applied fervor reaches 100 by bout 5 (in the always-humiliate run it stops at 30).
- No-crowd check: `verdictPayout('humiliate', {recentChoices: [] | ['humiliate'] | ['humiliate','humiliate'] | ['humiliate','humiliate','humiliate'] | ['humiliate','humiliate','slay'] | ['humiliate','slay']}).favour` = `16, 10, 6, 4, 16, 16`.
- `verdictMemory.test.ts` asserts the reset as "a different thumb resets the run" and `arena-humiliation.mjs:507` asserts "a slay resets the next humiliate to +16" — so this is an accepted design the red team disputes rather than a coding slip.
- `spare` pays −10 at streak 0..3 (probe: `[-10,-10,-10,-10]`), i.e. the "mercy ladder" has no rungs.

### RT-97-03 — detail (P2, the finisher cue stack has no timeline)

- `CombatArena3D.tsx:4460-4463`: `for (const cue of finisherContactCues(finisher.id, cineKind)) arenaAudio.playArenaCue(cue);` inside `beat(strikeDelay, …)`.
- `arenaAudio.ts:1722-1729`: `playArenaCue(cue)` → `playCueInternal(cue)` (no delay argument); `:1582`: `startAt = now + 0.005 + min(0.5, max(0, delaySeconds))` → every cue starts at `now + 0.005`.
- `arenaFinisher.ts:268-283` comment: "heaviest blow first so the arena's loudest frame is a body" — the order is a test-visible array only; with zero stagger it has no audible consequence, and up to three default-gain cues land in one frame (masking / summed gain).
- `playArenaVisualEvent` (`arenaAudio.ts:1735-1745`) already implements the intended stagger (`i * 0.045`), so the fix is a one-helper change, not a new audio design.
- I could not listen to or capture the mix; the finding is read from code (see Confidence).

### RT-97-04 — detail (P2, chant vs demand precedence)

- `verdictChant` (`verdictMemory.ts:119-122`) checks `bloodlust ≥ 50` and `boredom ≥ 40` before the demand; a "showman" demand under high bloodlust is therefore outvoted by the tiers.
- Probe: `chant showman + bloodlust60 = slay`, `chant showman + bloodlust49 = humiliate`.
- `types.ts:1577`: demand kinds are `first_blood | butcher | showman | beast | swift_doom`; `beast` and `swift_doom` never map to a chant and land on fervor/default.
- Consequence is one-sided: the player who obeys the demand banner loses 4 favour ("chant ignored"), and the two on-screen instructions disagree at the exact moment the price face is read.

### RT-97-05 — detail (P2, evidence gaps)

- `tests/e2e/arena-humiliation.mjs` has no `localStorage` / slot-read / reload step; `grep -rln "arenaVerdictHistory" tests/e2e/` returns nothing, so the "the mob remembers" persistence claim has no browser-level witness.
- `src/game/verdictMemory.test.ts` has no `sanitiz`-named case; the `saveSystem.ts:1204` entry is exercised only by my probe (legacy → `[]`, junk → `[{"cycle":3,"choice":"slay","victimName":"xxx…"}]` truncated to 80 + `{"cycle":0,"choice":"spare","victimName":"the fallen opponent"}`, string → `[]`).
- `tests/e2e/arena-fatality.mjs:149` is the only E2E that clicks `spectacle-verdict-slay`, and it is not a Mädchen card; the Mädchen E2E never clicks it.
- Neither gap is a code bug by itself; both are the reason RT-97-01 survived Wave 96 and the reason a regression in the sanitizer or the reload mirror would be silent.

## Wave-2 task

**W2-RT97-VERDICT-SINGLE-WRITER-01 — one victim, one execution deed, one remains (Mädchen slay).**

- **Goal.** Make the slay thumb the only writer of the `execution` deed and the Libitinarius remains on a Mädchen card, so the real `spectacleVerdict → settlement` order yields exactly one of each; lock the real path in tests.
- **Files.**
  - `src/game/strategyEngine.ts` — Mädchen spectator branch `:3887-3912`: drop the duplicate `recordRemains`/`recordDeed` when the verdict already wrote them (or guard with `arenaVerdictHistory?.at(-1)?.choice !== 'slay'`); keep unterkind removal and `recordMadchenBloodRiteBout`.
  - `src/game/firstBloodThumb.test.ts` — helper calls `spectacleVerdict(...)` before `buildCombatOutcome`; keep "exactly one execution deed / one remains" assertions.
  - `src/game/verdictMemory.test.ts` — add a real-flow slay case.
  - `tests/e2e/madchen-arena-gameplay.mjs` — one bout takes the slay thumb.
- **Acceptance (command).** `./node_modules/.bin/tsx --test src/game/firstBloodThumb.test.ts src/game/verdictMemory.test.ts` is green, including a new assertion that after `spectacleVerdict(campaign, won, 'slay')` then `applyCombatOutcome(res.campaign, buildCombatOutcome(res.combat, res.campaign))` the deeds are exactly one `execution` and `remains.length === 1`; `npm test` and `npm run lint` stay green; the Mädchen E2E slay step shows one body on the Libitinarius roll and one deed in the chronicle.
- **Out of scope.** Satiety ladder re-design (RT-97-02), chant/demand precedence (RT-97-04), finisher audio stagger (RT-97-03), non-Mädchen spectator cards (their settlement writes only `harsh_punishment`), UI copy.
- **Runner-up.** W2-RT97-FINISHER-STAGGER-01 (RT-97-03): a `playArenaCueStack` helper with `i * 0.045` offsets plus a pure offset test — small, isolated, and it repairs the one claim in Wave 95's finisher timeline that no code currently honours.

## Confidence

High on RT-97-01 (reproduced end to end through the same engine calls App makes; contradicted only by a test that bypasses the thumb). High on RT-97-02, RT-97-04 and RT-97-05 (pure functions, greps and probe output). Medium on RT-97-03 (read from code, not heard).

**Unverified.**

- No browser/E2E run was performed in this seat: the UI double-click TOCTOU (two clicks before React re-renders the disabled button) and the audible mix level of RT-97-03 are unmeasured.
- Whether a legacy in-flight save made between the verdict and "Conclude" can be replayed through settlement without a verdict deed (the guard option in RT-97-01 would cover it) was not tested.
- The E2E `arena-humiliation.mjs` ladder was read, not re-run; `wave:check` was not run by me.
- A corrupted `combat.spectacleVerdictPayout` (non-object `applied`) is reasoned from `deriveCrowd`, not probed.
- Probe files live in `/tmp/wave97/` and are not committed; their outputs are quoted above.

Only this report was written: `docs/gamedev-team/wave-97/02-red-team.md`. No source, test, or git state changed.
