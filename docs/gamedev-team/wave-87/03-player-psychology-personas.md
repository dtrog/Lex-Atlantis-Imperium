# Wave 87 — Psychologist + Player Personas Review

Seat 03 · player psychology: motive, feedback, moral weight · 23 Dec 2026. Overlap guard observed: no asylum therapy (18), no per-kind verb coverage (11), no dark-triad deep dive (17).

## Verdict

**Conditional pass — P1.** The loop has never answered the player in more places. A stake is named before the wager; a blood debt comes due on a dated cycle; a brand is read once in 3D; civic trust pays a dividend; the arena's favourite verdict moves the next card's attack and armour. These are the right instincts: anticipation, disclosure, consequence with a face.

**Where it feels addictive.**
- The wager says the odds before it takes the money (threshold, luck-adjusted chance, grievance before → after, the brand by name). `previewDisciplineSpouse` and `previewAdultery` are the same functions the commit path calls. No hidden coin flip.
- Debitum Cruentum makes the player wait: the bill is filed now, `dueCycle` is printed, preflight warns on the advance. Dread has a date.
- The brand is the trophy: "Torturer", "Spouse-Beater", "Showman of Shame" land in a 3D chamber exactly once; the crowd answers the thumb with fervour, boredom and bloodlust that matter; the thumb also lands on the next bout's attack and armour.
- A small kindness can come back: trust ≥ 60 pays a +2 DA "Neighbourly Dividend", labelled on the exact choice.

**Where it feels hollow.**
- The strongest moves are off-ledger. After one 300 DA new identity, future torture, execution and harsh punishment add 0 Notoriety and never re-brand (PSY-87-01). The game stops answering the moment the player pays it to stop.
- The headline Humiliation verdict gets the best spectacle and biggest crowd swing, but writes no `arena_humiliation` deed, no brand, and no `arenaRecord.humiliations` count (PSY-87-02). The player who plays for the loudest answer finds a blank in the book.
- Virtue is announced with a DEED WEIGHT no meter reads (PSY-87-03). Once branded, only money turns the page.
- Only three of the six blood-debt families are ever deposited by a live act (PSY-87-04).

The game has a moral grammar now. Fix the two P1 leaks so that grammar is not optional.

## Evidence inspected

- Instructions and team frame: `CLAUDE.md`; `docs/gamedev-team/README.md:1-77`; `docs/gamedev-team/LEARNINGS.md` (last ~90 lines — Wave 84 landings, Wave 86 retest, open PSYCH-04/05/07); `docs/gamedev-team/wave-74/03-player-psychology-personas.md:1-98` (previous PSY-09…17 state).
- Required guides: `docs/civic-life-and-quarter.md` (580 lines; core loop 22–45, trust dividend 60–62, stakes-first Domus 377–385).
- `docs/civic-art-direction.md` (723 lines; the city-mood HUD 424–430; arena crowd, audio and the ink grammar 86–93, 521–522).
- `docs/family-relationships.md` (351 lines) — grievance economy, kindness table, abuse brands, asylum absolution.
- `docs/arena-humiliation-verdict.md` (38 lines) — the verdict's declared deltas and its 3D staging.
- `docs/return-to-world-arena.md` (28 lines) · `docs/ledger-announces-once.md` (24 lines) · `docs/zersetzung-and-propaganda.md` (311 lines; torture 249–300, New Identity 271–283) · `docs/madchen-first-blood-to-knife.md` (65 lines).
- Git reads: `git log --oneline -20`, head `ba28d8e` "feat: add asylum systems, madchen operations, and expand combat arena features"; `git show --stat ba28d8e`; focused diffs of `tortureEngine.ts`, `deedsEngine.ts`, `deedCinematic.ts`, `domusCeremony.ts`, `DeedCinematic3D.tsx`.
- Source read in full or in relevant range: `src/game/deedsEngine.ts:1-112`; `deedCinematic.ts:88-161`; `deedLaundering.test.ts:30-123`; `polityEngine.ts:2285-2319`; `familyRelationships.ts:235-270`; `spectacleInterventions.ts:769-863`; `spectacleGrade.ts:160-200`; `crowdMoodEngine.ts:270-300`; `strategyEngine.ts:200-206, 3680-3790, 4500-4560`; `atrocityDebt.ts:1-100`; `maintenance.ts:1-70`; `actionGating.ts:236-340, 396-420`; `madchenBloodRites.ts:100-160`; `arenaGear.ts:1-80`; `RiteOfConsequence.tsx:109-126`; `App.tsx:579-615, 880, 999-1024, 2110-2145`; `domusCeremony.ts:16-190`; `DeedCinematic3D.tsx:62-108`; `saveSystem.ts:870-872, 1422-1425`.
- `docs/gamedev-team/wave-87/` existed and was empty at start. No test, lint, build or E2E was run (Wave 87 read-only instruction); every behavioural statement below comes from reading code or docs.

## Findings

Severity: P1 = the seat's core promise (the game answers back) is broken; P2 = design debt. No P0 found. KEEP rows are strengths not to regress while fixing the P1s.

| ID | Sev | Evidence `file:line` or exact copy | Impact / repro | Recommended fix |
| :-- | :-- | :-- | :-- | :-- |
| PSY-87-01 | P1 | `src/game/deedsEngine.ts:69-79` filters every deed by `cleared.has(d?.kind)`; `:83-91` brands only `!cleared.has(d.kind)`; `:56` passes `campaign.clearedStigmaDeeds` on every later `recordDeed`. `src/game/polityEngine.ts:2300-2318` adds `torture`, `execution`, `harsh_punishment` for 300 DA; `src/game/familyRelationships.ts:251-268` adds `weakling`, `spouse_beater` for 120 DA. `deedLaundering.test.ts:30-123` has no test for a deed committed after clearing. | The absolution is a **kind-wide permanent filter**. After one 300 DA new identity, every future torture/execution/harsh_punishment adds 0 Notoriety and never re-earns its brand; after one 120 DA absolution, new spouse-beating never returns `Spouse-Beater`. Source repro: `requestNewIdentity` → `recordDeed(...,'torture')` → the sum still excludes that kind → +0. "The court will remember" becomes "pay once, never again". New; wave 74 did not flag it. | Absolution must be a snapshot, not immunity: store cleared deed **ids** (or a ledger-length watermark taken at the gate) and let `computeNotorietyFromDeeds` / `computeBrands` ignore only those ids. Treat a legacy `clearedStigmaDeeds` list as ids for deeds present at load, so old saves keep their laundered past but gain no future shield. Add regression tests (Wave-2 task) and amend `docs/zersetzung-and-propaganda.md:271-283` and `docs/family-relationships.md`. |
| PSY-87-02 | P1 | `src/game/spectacleInterventions.ts:787-816`: the `humiliate` branch sets Ethics −2, Dominance +2, Tyranny +1 and `arenaDestabilisation`, then returns with no `recordDeed`. `src/App.tsx:2124-2135` calls only `spectacleVerdict` and says "never a ledger entry (its own card)". The only `arena_humiliation` record is `src/game/strategyEngine.ts:3741-3742`, behind `outcome.gear?.humiliation`; `:3708` increments `humiliations` the same way. Deed def `deedsEngine.ts:33` (ethical −14). `spectacleGrade.ts:187` gives verdict-humiliate +10 Spectacle (slay +6). | Humiliation is the **best-paying thumb** — +16 crowd fervour vs +14 (slay), best spectacle, a next-bout −2 attack / −1 armour shock (`combatEngine.ts:2213,2247`), Ethics cost 2 instead of 6 — yet produces no brand, no Notoriety, no deed cinema and no `arenaRecord.humiliations`. The loudest answer is off the ledger. Only `madchenBloodRites.ts:139-140` counts verdict humiliations (one heir path), so the tallies disagree. | Record the deed once after a successful humiliate verdict (inside `spectacleVerdict` once `next` exists, or in `handleSpectacleVerdict`), increment `arenaRecord.humiliations`, and guard the existing pre-bout `gear.humiliation` path against a double count. Add both tests (verdict only → 1 deed; verdict + gear → 1 deed) and an exact count on humiliations. |
| PSY-87-03 | P2 | `src/game/deedsEngine.ts:76` sums only `Math.max(0, -(d.ethical))`; `:89-90` only `d.ethical < 0` become brands. `deedCinematic.ts:99-101,111` still prints `DEED WEIGHT` for a virtue and `NOTORIETY +0`. The only writes to `notoriety` are `deedsEngine.ts:56`, `familyRelationships.ts:268`, `polityEngine.ts:2318` and a fresh campaign at `strategyEngine.ts:515` — no decay, no offset. | Virtue is announced with a weight no derived meter reads. Fifty mercies never lower Notoriety; once branded, the only way back is the same paid absolution that PSY-87-01 turns into immunity. The ledger reads punishment-only, which dulls the pull to do good after a first evil act. | Product call: either give good weights a legible counterweight (a standing/mercy tally that costs opposition, or a capped Notoriety discount), or stop printing a DEED WEIGHT for virtues and say plainly that infamy is all the ledger tallies. Do not fake a second ethics number. |
| PSY-87-04 | P2 | `src/game/atrocityDebt.ts:5-12` names six reprisal families and states that purge, propaganda and betrayal wait for future call sites. `grep 'depositAtrocityDebt('` finds only `tortureEngine.ts:112,239`, `eugenicsEngine.ts:100,150`, `slaveEconomyEngine.ts:214`; the empty cases are `atrocityDebt.ts:74-98`. | "The wronged will remember" answers only torture, eugenics and slavery. Purge, propaganda and betrayal leave no dated bill, so a player can learn a selective moral timetable and exploit it. The file's comment is honest — this is unpaid design debt against the system's own promise, not a hidden lie. | Wire a deposit at the real purge, propaganda and betrayal act sites (or delete those kinds/branches and stop advertising six families). Add a test per family that `settleAtrocityDebt` yields its claimed reprisal. |
| KEEP-01 | — | `deedCinematic.ts:153-161`; `App.tsx:603-611, 880, 1024`; `docs/ledger-announces-once.md`. | One deed → one 3D reading; baseline reset on load/full-screen change; `deedCinematic.ts:103-110` makes a status scene print only CYCLE. No spam, no double announcement. Keep. | No change; retain the fresh-deed tests. |
| KEEP-02 | — | `atrocityDebt.ts:30-52` and `:53+`; `App.tsx:1000,1011`; `RiteOfConsequence.tsx:119`; `strategyEngine.ts:4541-4552`. | The bill has a date: filing shows kind / severity / due cycle; preflight warns before the cycle; settlement joins reprisals to the briefing. The best "game answers back" moment in the build. | No change. |
| KEEP-03 | — | `strategyEngine.ts:200-206`; `actionGating.ts:236-259, 326, 338, 396-420`. | Notoriety raises the opposition index; at ≥55 the Tribunus vetoes an eligible action once per cycle; the Imperator may override for 6 Dominance and +4 Tyranny. Reputation has procedural teeth and a price. | No change. |
| KEEP-04 | — | `polityEngine.ts:2285, 2300-2318`; `familyRelationships.ts:35, 251-268`. | Absolution is a priced, in-world complicity bargain (Markus's forge 300 DA; the Psychiatrist 120 DA), not a free undo. Fix PSY-87-01 without making it free again. | Keep the price; only shorten the immunity. |
| KEEP-05 | — | `docs/civic-life-and-quarter.md:377-385`; `spectacleInterventions.ts:797-805`; `combatEngine.ts:2213,2247`. | The wager shows threshold, chance and grievance before → after, and names the brand before commit; the verdict's next-bout price is real and is consumed. No hidden coin flips. | No change. |
| KEEP-06 | — | `domusCeremony.ts:184-190` (poisoned is the fatal branch); `DeedCinematic3D.tsx:62-64,107-108` (skippable after 1 s); `deedCinematic.ts:103-110`; `docs/civic-art-direction.md:424-430` (city-mood HUD speaks trust/fear/resentment). | Wave 84's PSY-13 and PSY-15 repairs are in `ba28d8e`; the status scene no longer fakes a deed; the city speaks its mood in the world HUD. Keep and re-run the E2E when host load allows. | No change. |
| KEEP-07 | — | `docs/civic-life-and-quarter.md:60-62` (Neighbourly Dividend, Wave 86 PK-03); `civicRoleEngine.ts` (`CIVIC_TRUST_DIVIDEND_THRESHOLD = 60`, +2 DA). | The quarter remembers small kindnesses: trust ≥ 60 adds +2 DA to a positive-trust choice, and the panel marks exactly which choices pay. Trust is still not a gate (the doc says so) — a legible nudge, not a wall. | No change. |

### Player persona reading — what each kind of player learns to do

- **The Believer** (civic, first run) takes the duty, reads its two answers, seals it, sees trust and the chronicle. At 60 the quarter pays back. Then she reads a DEED WEIGHT 20 for a mercy and watches a ledger that never moves. The warm loop is real; the ledger's silence on virtue teaches that good is its own reward, and the only "healing" is a receipt.
- **The Pragmatist** (optimiser) compares deltas: torture buys intel and a date with the wronged, opposition 55 costs a veto, an override costs 6/4. He then finds the 300 DA new identity is a one-off toll that never expires, and the +10-spectacle thumb costs no ledger line. His lesson: buy the mute and pick the loudest verdict.
- **The Sadist / Machiavellian** plays for the brand and the crowd. The brand chamber, the brawl diff, "Spouse-Beater", "Torturer", the humiliation props are the reward. But the verdict's props never mint "Showman of Shame" (PSY-87-02), while the paid absolution can delete the brand forever (PSY-87-01). The trophy exists and can be switched off by the same man who bought it.
- **The Repenter** wants a way back from a brand. There is no decay and no virtue offset (PSY-87-03): only the two paid absolutions. She pays, the brand lifts, and she learns that a later slip is free because the filter is by kind. Mercy did not save her; money did, forever.

What this adds up to: the loop is strongest **at the moment of the act** (disclosed odds, the named brand, the staged chamber) and weakest **after absolution** (the ledger reads only kind, not date). Fixing PSY-87-01/02 turns the signature moment from "the game answered once" into "the game keeps answering".

### Feedback map — the moments this seat was asked to judge

| Motive | Player action | What answers it | Answered? |
| :-- | :-- | :-- | :-- |
| Complicity | coercive interrogation | `tortureEngine.ts:112` files a torture debt; due later; brand `Torturer` | Answers — unless laundered (PSY-87-01) |
| Complicity | kill a slave | `slaveEconomyEngine.ts:214` deposits severity 35 → due next cycle (`cycle + 1 + floor(35/40)`) | Answers |
| Complicity | cull an heir | `eugenicsEngine.ts:100` deposits a eugenics debt and a brand | Answers |
| Justice feedback | arena verdict `humiliate` | crowd +16/−6/−2, spectacle +10, next-bout debuff, no deed | Half answers (PSY-87-02) |
| Justice feedback | arena verdict `slay` | Ethics −6, Tyranny +3, remains for the Libitinarius | Answers |
| Justice feedback | arena verdict `spare` | Ethics +4, Dominance −2, Suspicion −4 (0 if sadistic) | Answers |
| Attachment | spouse kindness / neglect | grievance ticks every cycle; moods and demands change at 25/60/80/100 | Answers |
| Attachment | adultery | `RiteOfConsequence` shows catch chance 50%, grievance 0 → 40, the `Adulterer` brand, a secret heir | Answers |
| Loss / risk | leave good works unfunded | `maintenance.ts:58-59`: 2+ missed cycles add `5 + missedCycles` opposition | Answers |
| Reward schedule | civic duty at trust ≥ 60 | +2 DA Neighbourly Dividend, printed on the choice | Answers (small) |
| Reward schedule | a virtuous deed | `DEED WEIGHT` printed; no derived meter moves | Hollow (PSY-87-03) |
| Reputation | Notoriety | raises the opposition index (`strategyEngine.ts:200-206`); at 55 the Tribunus vetoes | Answers, and can be bought off |
| Absolution | 300 DA new identity | erases the past — and the future, because the filter is by kind | Hollow (PSY-87-01) |

Read down the last column: the loop answers for the body, the family and the crowd, and goes quiet exactly where money or a missing ledger write stands in the way.

### Open questions for the lead (need a product ruling, not a patch)

- Is kind-permanent absolution intended? The code comment says "cleared kind", and no doc promises a future crime is shielded. If it is intended, the copy ("the court will remember") and the 300 DA price should say so; if not, PSY-87-01 is a straight bug.
- Is Humiliation supposed to be the one deed-less thumb? `App.tsx:2124` says "its own card". If yes, why is it also the best-paid (spectacle +10, +16 fervour, attack/armour shock)? The design comment reads like an exemption from an older, smaller verdict.
- Should Notoriety stay infamy-only, with virtue existing somewhere else, or should a mercy offset it? At present a player can be "Mostly Merciful" in Ethics (unseen by the ledger) and still carry 100 Notoriety.
- Should Debitum Cruentum ever bill purge, propaganda and betrayal? The three reprisal branches exist unused; either wire them or say in the guide that the blood debt is a three-family instrument.
- Does the +16 crowd fervour from Humiliation need a satiety term? The delta is constant per bout (`crowdMoodEngine.ts:287-289`), so repeating the same thumb never gets less rewarding. I did not measure whether the capped 0–100 meter gives repetition a natural ceiling.

### Small follow-ups a later seat should instrument

- A witness test that `recordDeed` after an absolution moves `notoriety`; there is none in `deedLaundering.test.ts`.
- A save round-trip test for the proposed `clearedDeedIds` field (old saves default to an empty migration, not to permanent kind immunity).
- A counter for "verdict humiliations vs `arenaRecord.humiliations`" to notice the day the two drift again.
- A source grep gate for `clearedStigmaDeeds` once ids replace kinds: there should be one migration read, zero live filters.
- A human playtest check after the fix: does the player re-read the ledger after a second offence, and does the brand return in the same 3D chamber?

### Wave-74 carry-over — spot check against the current tree

- PSY-13 (poison coercion): the `poisoned` outcome now has its own fatal branch (`domusCeremony.ts:184-190`); read, not runtime-exercised.
- PSY-14 (outcome staging): LEARNINGS Wave 84 records the landed staging in `DomusCeremony3D`; not re-verified this wave.
- PSY-15 (unskippable chamber): `DeedCinematic3D.tsx:62-64,107-108` skips after a one-second beat, by Esc or button; present.
- PSY-16 (status scene minted a deed weight): status scenes now print only CYCLE (`deedCinematic.ts:103-110`); verified in source.
- PSY-17: not re-checked here.
- Open queue from LEARNINGS (PSYCH-04/05/07, PK-03, PK-06): PK-03 landed as the trust dividend (KEEP-07); the rest are outside this seat's question.
- New this wave: PSY-87-01 and PSY-87-02; neither appears in earlier wave reports.

## Wave-2 task

### W2-PSY-87A — Absolution is a snapshot, not an immunity

**Goal.** `requestNewIdentity` (300 DA) and `clearSpouseStigma` (120 DA) must erase only the deeds already on the ledger. A deed committed afterwards must again carry its full Notoriety weight and re-earn its brand. Fix PSY-87-01 at the ledger, not at the two call sites.

**Files.** `src/game/deedsEngine.ts`, `src/game/types.ts`, `src/game/polityEngine.ts`, `src/game/familyRelationships.ts`, `src/game/saveSystem.ts`, `src/game/deedLaundering.test.ts`, `docs/zersetzung-and-propaganda.md`, `docs/family-relationships.md`.

**Shape.** Store the cleared **ids** (for example `clearedDeedIds: string[]`) taken from `campaign.deeds` at the gate; make `computeNotorietyFromDeeds` and `computeBrands` ignore those ids only. Keep legacy kind filtering solely as a load-time migration: an old `clearedStigmaDeeds` becomes ids for matching deeds present at load, so veterans keep their laundered past and gain no future shield. Update the save normaliser and both docs' New Identity / asylum paragraphs. Suggested tests (names are the contract):

- "a torture deed after requestNewIdentity is branded and adds its full weight" — `computeBrands` contains `Torturer`; `notoriety` rises by 11 for the −22 deed.
- "spouse_beater after clearSpouseStigma re-brands the sovereign" — `Spouse-Beater` returns and the −20 weight is counted again.
- "the deeds cleared by the gate stay cleared" — the historical torture/execution deeds remain excluded.
- "an old kind-only cleared save gains no future immunity" — load migration keeps Notoriety but a later deed is counted.

**Acceptance** (run from the repo root; these are the next wave's commands — I ran none of them):

```bash
./node_modules/.bin/tsx --test src/game/deedLaundering.test.ts
./node_modules/.bin/tsx --test src/game/deedsEngine.test.ts
npm run lint
npm test
```

All four named tests pass in the first command; lint and the full test suite stay green; `git diff --stat` shows no change to `src/components` or `src/App.tsx`.

**Out of scope.** No UI or wording redesign beyond the two docs. No re-pricing of 300/120 DA. No new deed kinds or brands. No touch of `spectacleVerdict`, `arenaRecord`, asylum rules, marriage, adoption or the blood-rite tallies. No change to the deed-cinema layout or its weight column.

**Runner-up.** W2-PSY-87B — make the Humiliation verdict leave a line: in the `humiliate` branch record exactly one `arena_humiliation` deed, increment `arenaRecord.humiliations`, and guard the pre-bout `gear.humiliation` path against double counting. Acceptance: `./node_modules/.bin/tsx --test src/game/spectacleInterventions.test.ts` with cases "a humiliate verdict records exactly one arena_humiliation" and "a humiliate verdict with a humiliation rig records one deed, not two". Take this immediately after 87A; it is the second P1.

## Confidence

**High** for PSY-87-01 and PSY-87-02: both are direct reads of the filter and call paths, checked against every call site I could find by grep. **Medium** for PSY-87-03/04: the mechanics are confirmed, but whether they are intended design or a missing one is a product judgement. **Medium** for the motivational claims overall — no live players were observed this wave.

**Unverified:**
- No `npm test`, `npm run lint`, build or E2E was run (Wave 87 read-only instruction); all behavioural claims are code-path reads, not runtime observations.
- The PSY-13 (poison staging) and PSY-15 (skip) repairs seen at `domusCeremony.ts:184-190` and `DeedCinematic3D.tsx:62-64,107-108` were not exercised at runtime; LEARNINGS warns the host is load-starved.
- Whether "absolution is permanent by kind" is intended: the code comment says "cleared kind" and no doc claims a future deed should be immune. I read it as an unintended exploit; this needs the lead's product ruling.
- No other `arena_humiliation` or `arenaRecord.humiliations` writer exists in the source I grepped; a dynamic path outside grep was not ruled out.
- I did not re-verify every wave-74 claim (PSY-09/10/11/12/17); these are taken from the report and the surviving source anchors.
- No human playtest of reward timing, the letdown after absolution, or repeated-Humiliation satiation was run.
- Feedback-map rows that cite the guide rather than a source line (grievance thresholds, adultery 50% chance) were taken from `docs/civic-life-and-quarter.md:377-385`; I did not trace each to its engine line.
- No other Wave 87 seat report existed in `docs/gamedev-team/wave-87/` at the times I read it; peer findings were not cross-checked.

Only file written is this report. No app/tests/git changes.
