# Wave 98 — Redteam + Testing Review

Seat 01 — Redteam + Testing · consolidated doctrinal review, review-only.
Read window: 2026-12-24 06:33–06:44 CET. Repo `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`, HEAD `e14e93d` (`feat: update arena gameplay systems, UI components, tests, and documentation`, 2026-12-24 05:38:57 +0100), worktree dirty (62 paths, peer streams + Wave-97 repair). Scope: the post-Wave-97 surfaces — verdict satiety ladder + pre-thumb chant, the arena patron `verdict` condition, `verdictActa` belief/chronicle, `finisherSoundTimeline`, prose receipts, patron sanctions, and the parity gate. Known-deferred RT-97-02..05 are not re-counted as new.

## Verdict

**PASS WITH FINDINGS — no new P0/P1.** On the exploit axes that mattered in Wave 97 the build holds: the thumb is refused before victory, after a verdict is already given, and for `slay` in an `arena_trial`; the stamped payout reaches `deriveCrowd` once and only when its choice matches; the patron purse is latched by request status; the Wave-97 deed double-fire (Mädchen slay) is fixed and regression-tested; the finisher audio has one timeline. The parity gate is green at 261 files / 25280 lexical assertions.

One new P2 is a rule-honesty defect in patron sanctions: a **verdict patron card settled on a plain defeat** (the player never reached the thumbs) is charged the full defiance price (−4, double the ordinary −2) and its outcome note says the thumb "was refused" when no thumb was ever asked for. The docs define refusal as "another thumb, or no thumb at all" (a won bout), the unit test only pins `evaluatePatronRequest → false` and never settles a defeat, and the board prints "refused −4". Three P3s are settlement/identity edges (belief is not latched, verdict chronicle ids collide at the 28 cap, the settlement act duplicates if any act tops the thumb act). None is reachable twice through today's single `applyCombatOutcome` call site.

## Evidence inspected

- Repo state: `git rev-parse --short HEAD` → `e14e93d`; `git log -1` → `2026-12-24 05:38:57 +0100`; `git status --porcelain | wc -l` → 62 at 06:38 CET. Dirty verdict-related paths: `src/components/CombatArena3D.tsx`, `src/game/arenaAudio.ts`, `src/game/verdictMemory.test.ts`, `src/game/arenaVerdictCamera.test.ts`, `scripts/test-parity-manifest.json`, `docs/arena-realtime-theatre-and-fatality.md`, `docs/screenshots/arena-*.png`.
- Commands: `npm run lint` exit 0; `npm test` → **261 pass, 0 fail** (~21.4 s); `node scripts/test-parity.mjs` → `files=261 assertionsRaw=25280/25280 assertionsLexical=25280/25280 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0 PARITY OK`.
- Source read: `src/game/verdictMemory.ts` (all 238 lines — `verdictChant` :120, `verdictSatietyStreak` :136, `verdictPayout` :175, `normalizeVerdictHistory` :94); `src/game/spectacleInterventions.ts:972–1141` (`spectacleVerdict`) and `:889–955` (`withVerdictMemory`); `src/game/crowdMoodEngine.ts:262–335` (`deriveCrowd` stamped payout); `src/game/arenaPatronage.ts:316–337` (`evaluatePatronRequest`), `:364–388` (`patronRequestEffect`, `lapsePatronRequestEffect`), `:392–407` (condition line); `src/game/arenaSeason.ts:1240–1429` (patron settle + laurels); `src/game/strategyEngine.ts:3794–3844` (`settleVerdictPropaganda`); `src/game/actaDiurna.ts:126–198` (`clipActaHeadline`, `verdictActa`); `src/game/arenaFinisher.ts:331+` (`finisherSoundTimeline`); `src/App.tsx:786–820, 1920–1950, 2175–2200, 2796–2811`; `src/components/CombatArena3D.tsx` verdict overlay (~:7461–7710) and audio scheduling (:4478–4491, :4616–4628); `src/components/ArenaSeasonBoard.tsx:397–398`; `src/components/PolityView.tsx:7500`; `scripts/consolidate-tests.mjs:170–279`; `scripts/test-parity.mjs`.
- Tests read: `src/game/verdictMemory.test.ts:308–340`, `src/game/arenaSeason.test.ts:1335–1600`, `src/game/arenaPatronage.test.ts:501–575`.
- Docs read: `docs/arena-breeding-gambling.md:629` (patron failure wording), `docs/arena-realtime-theatre-and-fatality.md` (dirty), `docs/gamedev-team/wave-97/02-red-team.md`, `docs/gamedev-team/wave-97/00-synthesis.md`, `docs/gamedev-team/wave-97/08-lead-closeout.md`, `docs/gamedev-team/wave-96/02-test-parity-gate.md`, `docs/gamedev-team/LEARNINGS.md` tail.
- Probes (outside the repo, run with `./node_modules/.bin/tsx`): `/tmp/w98/probe.ts` (defeat/ordinary/nil verdict card settlement; single vs double `applyCombatOutcome`; `verdictActa` long names), `/tmp/w98/probe2.ts` (double settlement with thumb history and with an intervening chronicle act).
- Diff since HEAD read: `scripts/test-parity-manifest.json` changes only the 4 new verdictMemory assertions (25276→25280 global, 261→265 in that file); `verdictMemory.test.ts` adds the strict-max mercy loop; `CombatArena3D.tsx` adds only the MORS `fontSize` cap.

## Findings

| ID | Sev | Evidence | Impact/repro | Recommended fix |
|---|---|---|---|---|
| RT-98-01 | **P2** | `src/game/arenaPatronage.ts:316–318` returns `false` whenever `outcome.victory !== true`; `src/game/arenaSeason.ts:1356–1365` picks `refusedThumb` from `requiredVerdict` alone and charges `patronRequestEffect` → `PATRON_DEFIANCE_FAVOR` (4) | A verdict card settled on a lost bout is charged −4 (ordinary failure is −2) and its note claims the thumb "was refused" although the bout never reached the victory thumbs; docs :629 define refusal as another thumb or no thumb at all. Probe: loyalty 40→36, stipend not paid, note `… asked for the spare thumb and it was refused; no coin is paid and favor falls.` No settlement-level test covers it | On `victory !== true` charge the ordinary −2 and write "the bout was lost before the thumbs"; keep −4 only for a won bout without the named thumb. Treat a verdict row with missing/unnamed `requiredVerdict` the same way. Add a `recordArenaSeasonBout` defeat test |
| RT-98-02 | P3 | `src/game/strategyEngine.ts:3838–3844` always adds `verdictBeliefDelta` (trust/fear/resentment +2) after the act latch; probe2: applying one outcome twice → `{trust:2}` then `{trust:4}` (fear for slay), verdict acts 1 then 2 when no thumb act exists | Re-settling the same outcome double-counts belief and (legacy/no-thumb states) duplicates the `arena_verdict_settled_*` act. Not reachable through today's UI: `applyCombatOutcome` is called only at `src/App.tsx:1943`; engine-level replay/double-invoke only | Latch verdict settlement on the outcome/combat (e.g. a settled marker or dedupe on a stable act id) so a second call returns the campaign unchanged; add a twice-applied test |
| RT-98-03 | P3 | `src/game/spectacleInterventions.ts` `withVerdictMemory`: entry id `arena_verdict_${cycle}_${chronicle.length}_${choice}`; `chronicle.length` stays 28 once capped (9 of 22 polityChronicle writers `.slice(0, 28)`, e.g. `polityEngine.ts:1954,2066,2192`) | Two same-choice verdicts in one cycle at the cap produce the same id; `src/components/PolityView.tsx:7500` keys by `item.id` → duplicate React key (warning, possible DOM reuse of the wrong row). Cosmetic | Include `polityTick` or a monotonic per-campaign counter / random suffix in the id; add a unit case at 28 entries |
| RT-98-04 | P3 | `src/game/strategyEngine.ts:3804–3822` `postedByThumb` is true only when the newest chronicle entry is the `arena_verdict_*` act; probe2 with `other_act_1` inserted on top → settlement posts a second act `arena_verdict_settled_…` (1 thumb act + 1 settled act) | Two acts for one thumb, 1 chronicle slot burned; reachability unproven (no UI path adds an act during the victory overlay) | Remember the posted act id(s) or match the verdict act anywhere in the recent entries; dedupe the settlement act on the same key |
| RT-98-05 | P3 | `src/game/arenaSeason.test.ts` has no `recordArenaSeasonBout` case for a defeated verdict card; `src/game/arenaPatronage.test.ts:501–575` exercises only `patronRequestEffect(false)` under the name "refusal"; `requiredVerdict` has zero hits under `tests/e2e/` | The regression in RT-98-01 is invisible to the suite. Separately, `countAssertionCalls` (`scripts/consolidate-tests.mjs:229–243`) counts tokens, not execution, and the manifest is co-edited — a case can keep its count while dead-coding assertions; accepted limitation from Wave 96 (PG-06), not new | Add the defeat settlement test + a win/wrong-thumb −4 test (and treat a dead-coded assertion as a review concern, since the gate cannot see reachability) |
| OK-98-A | — | `src/game/spectacleInterventions.ts:972–992`: rejects no spectator bout/arena show, `phase !== 'victory'`, an existing `combat.spectacleVerdict`, and `slay` in `arena_trial`; buttons are `disabled={verdictGiven}` and slay also disabled in trial | Early/again/lethal-trial thumbs stay closed; `verdictChant` ladder matches the on-button copy | Keep; `spare` still never accumulates satiety (mercy constant 8, streak 0) |
| OK-98-B | — | `withVerdictMemory` ledgers `arena_humiliation` / `execution` via `recordDeed` and `executionDeed !== false`; `verdictMemory.test.ts` strict-max loop (mercy 14 > mockery/blade for every 3-bout history) | Mädchen slay no longer double-counts the execution; mercy stays strictly best-paid, as the Wave-97 synthesis demands | Keep |
| OK-98-C | — | `crowdMoodEngine.ts:293–305`: the stamped payout is applied only when `stamped.choice === verdict` and all three deltas are finite; legacy saves fall back to fresh-crowd constants; `verdictPayout` clamps `after = clamp(before + favour)` | No double-sated crowd after reload/replay of a stamped bout; receipt figures equal what `deriveCrowd` applies | Keep |
| OK-98-D | — | `evaluatePatronRequest` requires `victory === true` and exact thumb; nameless/bogus thumbs never pay; `recordArenaSeasonBout` guards on request status; manifest parity diff is exactly the 4 new tests | No pay-on-refusal or purse re-claim path found; no manifest inflation beyond the approved assertions | Keep; fix the defeat branch per RT-98-01 |
| OK-98-E | — | `finisherSoundTimeline` returns cues at explicit `atMs`; the UI schedules `atMs >= s && atMs < s + 620` once per cue and the sting separately at `strikeDelay + 0.62` | Wave-97 RT-97-03 contact stacking is gone from the audio path (source read only — no audio run) | Keep |

### RT-98-01 in detail

- Setup (`/tmp/w98/probe.ts`): stage an accepted agent patron request with `condition: 'verdict'`, `requiredVerdict: 'spare'`, `payDinarii: 25`, `favor: 2`, card `kind: 'patron'`; agent loyalty 40; settle with `{victory: false, spectacle: 70, spectacleVerdict: 'spare'}`.
- Observed: `status=failed`, loyalty `40 → 36 (Δ −4)`, note `Justiciar-Prime asked for the spare thumb and it was refused; no coin is paid and favor falls.`; dinarii delta 0.
- Controls: `condition: 'spectacle'`, `minSpectacle: 99`, same defeat → Δ −2, note `…'s condition went unmet …`. A verdict row without `requiredVerdict`, victory with no thumb → failed, Δ −4, generic unmet note. A victory with the named thumb → met, +25 dinarii, loyalty +2.
- Root cause: the failure branch (`arenaSeason.ts:1356–1365`) derives the note and the price from the request's shape, not from whether the thumbs were ever reached; `patronRequestEffect` (`arenaPatronage.ts:364–381`) charges 4 for *every* failed verdict request.
- Why it matters: a player who loses the bout (legitimately common at low rank) pays double the ordinary penalty and is told, falsely, that they defied the crowd's thumb. The docs and the "every patron condition requires victory" test make defeat a failure, but nothing pins the −4 price or the "refused" prose to a defeat. The unnamed verdict row is also drawn on the board as `refused −4` (`ArenaSeasonBoard.tsx:397`) although it can never be met.

### RT-98-02 in detail

- Probe2: fresh campaign at cycle 3, outcome `{victory:true, missionType:'gladiator_games', spectacleVerdict:'slay'}`. One `applyCombatOutcome` → `propagandaBelief {fear:2}`, one act `arena_verdict_settled_3_3_slay`. Two calls → `{fear:4}`, two acts (`…_3_4_slay`, `…_3_3_slay`).
- With a real thumb posted (history newest `slay`, chronicle top `arena_verdict_3_0_slay`): one call → `{fear:2}` and one act (no settled act); two calls → `{fear:4}`, still the same single act. So the act latch works for the normal path; only the belief add has no latch.
- Severity P3 because the only production call site is the single settle handler at `App.tsx:1943` and no re-entry path was found. It is still an engine idempotency hole for any future replay, retry or migrated save.

### RT-98-03 / RT-98-04 in detail

- Chronicle ids: `arena_verdict_${cycle}_${chronicle.length}_${choice}`. Writers cap at 28 (`slice(0, 28)`), so the cap is the steady state; in one cycle two `slay` verdicts both get `arena_verdict_<cycle>_28_slay`. `PolityView` keyed rendering then hits duplicate keys.
- Settlement duplicate: `postedByThumb` requires `chronicleRaw[0]` to be the thumb act. Inserting any object chronicle entry (`other_act_1`) after the thumb makes the check false and `settleVerdictPropaganda` posts `arena_verdict_settled_3_5_slay` in addition to the thumb act. No UI path adds an entry between the verdict and the conclusion was found, hence P3.

### What is already strong

- The post-verdict surface is honest about money and crowd: receipt `data-*` values come from the stamped payout, `deriveCrowd` applies exactly that `applied` delta, and the buttons previews are hidden after the verdict.
- Deed ledger + the new strict-max mercy test close the two Wave-97 P1/P2 classes I could re-probe (double execution, mercy being outbid by a high-streak thumb).
- Patron met/failed is written to request status in the same settlement that pays; rejoining cannot re-pay the stipend.
- Parity gate: `files=261, raw=25280/25280, lexical=25280/25280, nameChecks=2654, PARITY OK`; the manifest delta since HEAD is exactly the 4 new verdictMemory assertions — no inflation.

### Covered vs uncovered (grep, 06:39 CET)

- `grep -n "victory: false" src/game/arenaSeason.test.ts` → 10 hits (lines 1113, 1117, 1118, 1121, 1127, 1133, 1140, 1180, 1202, 1231): all laurels/season-loss cases, none a patron verdict card.
- `grep -rn "requiredVerdict|condition: 'verdict'" src/game/*.test.ts` → only `arenaPatronage.test.ts` (511, 520–521, 530, 551) besides `arenaSeason.test.ts`.
- `grep -rln "requiredVerdict|PATRON_DEFIANCE|verdictHistory" tests/e2e/` → 10 files, none contains `requiredVerdict`; verdict E2E coverage is the thumb testids, not the patron card.
- The verdict patron settlement path therefore has no defeat test at either level; that is how RT-98-01 stayed green.

### Reproductions

Probe 1 — defeated verdict patron card (`/tmp/w98/probe3.ts`, identical to `/tmp/w98/probe.ts` plus a matching `spectacleVerdict: 'spare'` on the defeat outcome; run with `./node_modules/.bin/tsx`):

```text
=== A. patron verdict request, PLAIN DEFEAT (no thumb can exist) ===
status= failed | loyalty 40 -> 36 delta -4
note= Justiciar-Prime asked for the spare thumb and it was refused; no coin is paid and favor falls.
dinarii delta= 0 (stipend for win would be 25 )

=== A2. ordinary spectacle request, plain defeat (control) ===
status= failed | loyalty delta -2
note= Justiciar-Prime's condition went unmet; no coin is paid and favor falls.

=== A3. verdict row with bogus/missing requiredVerdict, win ===
status= failed | loyalty delta -4 | note= Justiciar-Prime's condition went unmet; no coin is paid and favor falls.
```

Setup: `openArenaSeason(magistrate())`; the first agent patron request is patched to `condition: 'verdict', requiredVerdict: 'spare', minSpectacle: 0`; the patron's agent loyalty is set to 40; `stageArenaSeasonCard(c, {kind:'patron', requestId})`; then `recordArenaSeasonBout(staged, {victory:false, spectacle:70, spectacleVerdict:'spare', arenaOpponent: launch.opponent, arenaStipulation: launch.stipulationId, arenaSeasonCard: launch.card})`. The A2 control changes only `condition` to `spectacle` + `minSpectacle: 99`. Probe 1 without the added `spectacleVerdict` prints the same four lines — the defeat branch never looks at the thumb.

Probe 2 — settlement idempotency (`/tmp/w98/probe2.ts`) on a fresh cycle-3 campaign:

```text
no thumb history (legacy/forged state)
  1x belief {"trust":0,"fear":2,"resentment":0} verdict acts ["arena_verdict_settled_3_3_slay"]
  2x belief {"trust":0,"fear":4,"resentment":0} verdict acts ["arena_verdict_settled_3_4_slay","arena_verdict_settled_3_3_slay"]
thumb applied (history newest = slay)
  1x belief {"trust":0,"fear":2,"resentment":0} verdict acts ["arena_verdict_3_0_slay"]
  2x belief {"trust":0,"fear":4,"resentment":0} verdict acts ["arena_verdict_3_0_slay"]
```

The outcome carries `victory:true, missionType:'gladiator_games', spectacleVerdict:'slay', nationId:'europa', xpEarned:100, dinariiEarned:0, enemiesDefeated:1, turnsTaken:3`; the seeded state adds `arenaVerdictHistory:[{cycle:3, choice:'slay', victimName:'Vex'}]` and a top chronicle entry `arena_verdict_3_0_slay` (`kind:'arena'`).

Probe 2b — chronicle-top sensitivity: inserting `other_act_1` above `arena_verdict_3_0_slay` gives `verdict acts 1, settled acts 1`, top id `arena_verdict_settled_3_5_slay`; without it, 0 settled acts.

### Parity gate re-check (known limitation, re-verified — not a new finding)

- `node scripts/test-parity.mjs` → `files=261 assertionsRaw=25280/25280 assertionsLexical=25280/25280 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0 PARITY OK`.
- The gate compares raw markers and the lexical assert count of each `src/game/*.test.ts` file against `scripts/test-parity-manifest.json` read from disk, checks the `CASES` entry count and literal case names, and lists missing/extra files. The manifest is the authority; it has no git anchor, so a co-edited test + manifest moves the baseline together (Wave-96 PG-06, unchanged).
- `countAssertionCalls` (`scripts/consolidate-tests.mjs:229–243`) counts any `assert` identifier followed by `.name(` or `(` in the token stream, regardless of whether the branch runs. An early `return`, a false guard, or a never-reached helper keeps the count green; execution count is not checked. I did not construct such a dead-coded assertion — this is a reading of the counter.
- Since HEAD the manifest moved by exactly the 4 new verdictMemory assertions (global 25276→25280; `verdictMemory.test.ts` 261→265). No case was renamed, removed or added, and `nameChecks=2654` is unchanged.

### Per-surface ledger

| Surface | How checked | Result |
|---|---|---|
| Thumb gating (pre-victory, twice, trial slay) | source :972–992 + overlay `disabled` flags | clean (OK-98-A) |
| Satiety ladder / pre-thumb chant / mercy strict max | `verdictMemory.ts` read + test at :308–340 + green suite | clean (OK-98-B) |
| Stamped payout applied once in crowd fold | `deriveCrowd` :293–305 + legacy fallback | clean (OK-98-C) |
| Patron met/failed pricing and note | probes 1/3 + `arenaPatronage.ts:364–388` + `arenaSeason.ts:1356–1365` | RT-98-01 |
| Belief on re-settlement | probe 2 | RT-98-02 |
| Chronicle id at the 28 cap | `withVerdictMemory` + 9 cap-writing call sites | RT-98-03 |
| Settlement act with an intervening entry | probe 2b | RT-98-04 |
| Defeat-path tests / E2E for verdict patron | grep + test reads | RT-98-05 |
| `verdictActa` long fighter / victim / props | probe + `actaDiurna.ts:126–198` | no clipping defect found |
| Finisher audio cue timeline | source read only | clean on read (OK-98-E) |

## Wave-2 task

**W2-PATRON-98A — Make a defeated verdict patron card honest, and pin it with settlement tests**

- **Goal.** A settled verdict request must price and describe the real event: victory with the named thumb → `met` (full pay + favor); victory with another thumb or none → `failed`, −4, note says the thumb was refused; a plain defeat before the thumbs → `failed`, ordinary −2, note says the bout was lost before the thumbs; a verdict row with no valid named thumb behaves as an ordinary unmet condition (never `refused`). Lock the rule with settlement-level tests for a defeated and a won verdict card.
- **Files.** `src/game/arenaSeason.ts` (failure branch / note), `src/game/arenaPatronage.ts` (split "defied" from "lost" in `patronRequestEffect` or a sibling helper), `src/game/arenaSeason.test.ts`, `src/game/arenaPatronage.test.ts`, `docs/arena-breeding-gambling.md` (one line under the patron section), `scripts/test-parity-manifest.json` (refresh through the normal script only).
- **Acceptance.**
  1. A new `arenaSeason.test.ts` case settles a spare verdict card with `{victory:false, spectacle:70, spectacleVerdict:'spare'}` and asserts `status === 'failed'`, loyalty/standing delta `−2`, and an outcome note that does not contain "refused"; a control with `victory:true` and the wrong thumb asserts delta `−4`; a control with `victory:true` and the named thumb asserts `met` plus the dinarii stipend.
  2. `./node_modules/.bin/tsx --test src/game/arenaSeason.test.ts src/game/arenaPatronage.test.ts src/game/verdictMemory.test.ts` passes, and `node scripts/test-parity.mjs` prints `PARITY OK` with the refreshed manifest; `npm run lint` exits 0.
  3. The unrelated `condition` rows keep their current −2 / met behaviour (existing assertions untouched and green).
- **Out of scope.** The belief latch (RT-98-02), chronicle id collision (RT-98-03), `postedByThumb` robustness (RT-98-04), any change to the −4 magnitude for a win-and-defy, satiety ladder tuning, E2E additions.
- **Runner-up.** RT-98-02's settlement latch: smaller diff and an engine-correctness win, but no reachable path today, so it loses to the player-visible P2.

## Confidence

- **High.** RT-98-01 (−4 on defeat and the "refused" note) was reproduced by a direct engine probe, not inferred. The guards, payout-once conditions, deed latch, and manifest delta were read directly; `npm run lint`, `npm test` (261 pass), and `node scripts/test-parity.mjs` were run at the HEAD/time above.
- **Medium.** RT-98-03's player impact assumes the 28-entry cap is the common steady state (9 of 22 writers slice to 28) and that a duplicate React key manifests as a wrong-row reuse; not observed in a browser. RT-98-04 assumes a non-thumb chronicle entry can land in the gap; no UI path was found. RT-98-05's "dead-coded assertion" is a reading of the token counter, not a constructed exploit.

Unverified:
- No browser/E2E run was made (seat instruction; peers were editing): current E2E green-ness for `arena-*.mjs` and any rendered effect of duplicate chronicle keys are unchecked.
- Double settlement was only performed through direct `applyCombatOutcome` calls in `/tmp/w98/probe2.ts`; no UI path to a second call was found, and no replay-from-save test was run.
- `scripts/consolidate-tests.mjs` `tokenize` comment handling was not exercised; the reachability limitation of `countAssertionCalls` follows from reading the function.
- `arenaSeason.ts` was read at :1240–1429 and overall behaviour judged through probes/tests, not a full read; `arenaFinisher.ts` audio was source-read only, never played; `docs/arena-realtime-theatre-and-fatality.md` was not diffed in full.
- The `verdictActa` long-name probe found no clipping defect; `clipActaHeadline` behaviour with multi-byte names is untested.

Only file written is this report. No app/tests/git changes.
