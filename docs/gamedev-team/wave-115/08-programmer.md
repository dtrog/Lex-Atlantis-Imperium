# Wave 115 — Programmer Review

## Verdict

**PASS with conditions (P1 gates are not yet true).** The Jungen engine constants match the Shadow Blueprint closely — the 0–100 darkness clamp, the 16-mark intellect+cunning gate, the d6+3 psychiatrist roll, the 30 denarii + 5 glory graduation reward and the 85 seizure threshold all read the doctrine's numbers back exactly. The shared helper layer works: `./node_modules/.bin/tsx --test` over the five Jungen test files gives **5 files, 56 cases, 0 failures**, and `npm run lint` (`tsc --noEmit`) exits 0. The normalizer is careful about mind-rite provenance and clamps darkness, sessions and training cycles.

But the central promise of the blueprint is a ladder whose rungs are gated, and three rungs are open: the Psychiatrist can take four sessions in a single cycle, a Junge graduates after four training cycles with zero rites sealed, and the "gang of four, one gang per boy" is a declared constant nobody reads. The seizure also records a victim without changing him, and the vice tray books its darkness immediately instead of "next mission". A 1092-line mission board has no caller at all.

Conditions before Wave 116 closes the review: **F1, F2, F3, F4** (P1) fixed in the engine with a failing-then-green test each; **F5–F8** scheduled into the same task or explicitly deferred by the lead. The doctrine and engine agree on most numbers, so no redesign is needed — this is a gate-integrity wave, not a rewrite.

## Evidence inspected

| File / line | What it tells us |
| :--- | :--- |
| `doctrine/atlantis-jungen.md:60-66` | Darkness 0–100; each point above 10 adds 3/1000 to Zersetzung belief erosion, 1.5/1000 to interrogation yield. |
| `doctrine/atlantis-jungen.md:74-83` | "above 85" triggers shadow seizure; victim order gang → citizen → guard → Psychiatrist; victim sent to Asylum a husk or tortured to death; darkness resets 25–50. |
| `doctrine/atlantis-jungen.md:91-94` | Psychiatrist treats "once per training cycle", −(d6+3); "after four sessions, treatment stops having effect". |
| `doctrine/atlantis-jungen.md:131-135` | Gang of up to 4 enrolled Jungen, one-click CTA in the lineage card, "a boy cannot join two gangs". |
| `doctrine/atlantis-jungen.md:224-233` | Vice table: Nectar → next Zersetzung (+6), Soma → next interrogation (+4), Dust → next torture act (+8); cost = substance price × current darkness / 20; "No fourth substance". |
| `doctrine/atlantis-jungen.md:361-363` | Graduation "after all four rites are sealed" → 30 denarii, 5 glory, label "Junge · Elite". |
| `src/game/jungenEngine.ts:31-56` | Constants: potential 16, training 4, reward 30/5, max 100, seizure 85, psychiatrist cap 4, `JUNGEN_MAX_GANG = 4`, rise table 18/12/15/20, drop 25–50. |
| `src/game/jungenEngine.ts:124-128` | `jungenGraduationReady` = enrolled && !graduated && trainingCycles ≥ 4 — **no mind-rites check**. |
| `src/game/jungenEngine.ts:227-237` | Engine's own comment: "the four mind rites (mindRites) are carried on the record and will be required by the rites lane when those verbs are wired" — the gap is acknowledged, not hidden. |
| `src/game/jungenEngine.ts:273-315` | `treatJungeDarkness`: refuses only at lifetime sessions ≥ 4; no cycle stamp on `JungenRecord`, so four sessions in one cycle pass. |
| `src/game/jungenEngine.ts:323-337` | Seizure victim pick: gang brother → first autonomous agent → hired `familyPsychiatrist` → `palace_watch` guard. |
| `src/game/jungenEngine.ts:347-415` | `checkJungenShadowSeizure` records the operation + chronicle + briefing; **the victim's state is never touched**; op kind always `seizure`. |
| `src/game/strategyEngine.ts:4833` | Seizure is checked once per cycle, right after `stepJungenTraining`. |
| `src/game/jungeTargetOps.ts:89-114` | Strike table has only `zersetzung` (+10 darkness) and `torture` (+12 darkness); doctrine rise 18 for Zersetzung. |
| `src/game/jungeTargetOps.ts:185-219` | `rollJungeDarkness` = 6–12 via `hashUnit(cycle|heirId|junge-darkness-roll)` — deterministic per cycle, no per-cycle use limit. |
| `src/game/jungeTargetOps.ts:341-453` | `jungeStrike` gates on `isGraduatedJunge`, seeded units, records the deed; `applyStrikeSuccess` has no psychiatrist branch and always returns `removed: false`. |
| `src/game/jungeTargetOps.ts:33-34` | `consumeSentient`, `recordRemains` imported and never used. |
| `src/game/jungenOperations.ts:52-56` | `JUNGEN_DOSE_TABLE` — Nectar/Soma/Dust, live plus psyche/dependence/ethical deltas. |
| `src/game/jungenOperations.ts:97-113` | One dose per cycle per Junge; cost `Math.round(price × darknessBefore / 20)`. |
| `src/game/jungenOperations.ts:165-170` | `addJungenDarkness` is applied at dose time — the "next mission" duration is not modelled; `consumedCycle` is never written. |
| `src/game/jungenMissionBoard.ts:58-97` | Board: 4 offers, 2–4 targets, five methods, talk scaling 0.003/point of darkness; locked to Elite at `:684-695`. |
| `src/game/saveSystem.ts:1457` | `JUNGEN_VICE_SUBSTANCES` still contains `'morphia'` (doctrine drops the fourth substance). |
| `src/game/saveSystem.ts:1531` | `gang = Array.from(new Set(stringArray(value.gang)))` — dedupe only: no cap, no enrolment validation, no one-gang-per-boy check. |
| `src/game/saveSystem.ts:1558-1565` | `graduated` is read straight from the save with no rite check; `trainingCycles` clamped 0–4, sessions 0–4, darkness 0–100. |
| `src/game/types.ts:589-596` | `substance` union still includes `'morphia'`; `consumedCycle?: number` is written nowhere. |
| `src/App.tsx:3783-3802` | `onEnrollJungen` / `onTreatJungen` call the engine directly — no per-cycle guard in the handler either. |
| `src/components/JungenOperationsPanel.tsx:179-206` | Treat button disabled only at lifetime cap; message "Four mind drills complete — Junge · Elite". |
| `src/components/JungenOperationsPanel.tsx:246-250` | Stale copy: "four methods answer: assassinate, Zersetzung, torture, humiliate" and "the psychiatrist himself". |
| `src/components/SchoolStrikePanel.tsx:48-53` | Wave 115 correction: `SCHOOL_METHODS` gives Mädchen assassinate+humiliate, Jungen torture+Zersetzung. |
| `src/components/PolityView.tsx:4785-4802,4910-4915` | Lineage card Enrol CTA + panel mount; no gang UI anywhere. |
| `src/game/jungenEngine.test.ts:158-182,200-236,237-306` | Tests pin graduation after 4 cycles with no rites; the psychiatrist test never advances cycle; seizure test pins victim order and that the victim is not enrolled. |
| `src/game/jungenOperations.test.ts` (12 cases) | Dove dose, one-per-cycle, cost, vice darkness, psyche/dependence, no fourth substance, ethical debt, stock check, refusal cases. |
| `src/game/jungenMissionBoard.test.ts` (15 cases), `src/game/jungeFairGame.test.ts` (14), `src/game/jungenStage.test.ts` (4) | Board fairness/E2E-free determinism; sealed strike gates; Junge Umbra GLB entity present. |

**Executed evidence**

- `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/jungenOperations.test.ts src/game/jungenMissionBoard.test.ts src/game/jungeFairGame.test.ts src/game/jungenStage.test.ts` → 5 files, 56 cases, 0 fail.
- `npm run lint` (`tsc --noEmit`) → exit 0.
- Probe `/tmp/w115_probe.ts` (tsx, no repo writes), outputs quoted in F1–F4: four same-cycle `treatJungeDarkness` calls ok; `normalizeJungenRecord` accepts `graduated:true` at `trainingCycles:0` and a 5-id gang; seizure leaves the victim object identical; a Zersetzung strike adds 10 darkness where `JUNGEN_DARKNESS_RISE.zersetzung` is 18; two same-cycle seizure calls with re-raised darkness keep darkness at 68 and duplicate the op id `jungen_seizure_1_heir_j`.
- Import scan: no module outside tests and `jungenMissionBoard.ts` imports `jungenMissionBoard`; no UI caller for `doseJungeVice`; no writer of `mindRites` or `firstDemolitionCycle` outside the normalizer/tests.

## Findings

| ID | Sev | Finding | Evidence |
| :--- | :--- | :--- | :--- |
| F1 | P1 | Psychiatrist's "once per training cycle" gate is missing; four sessions in one cycle pass | `src/game/jungenEngine.ts:273-315`; probe 1 |
| F2 | P1 | Graduation ignores the four sealed rites; engine comment admits it | `src/game/jungenEngine.ts:124-128,227-237` |
| F3 | P1 | Gang of four: `JUNGEN_MAX_GANG` unread, no writer, no UI, normalizer uncapped | `src/game/jungenEngine.ts:44`; `src/game/saveSystem.ts:1531`; probe 2 |
| F4 | P1 | Shadow seizure records a victim but changes no victim state, no per-lane consequence | `src/game/jungenEngine.ts:347-415`; probe 3 |
| F5 | P2 | Vice darkness is booked immediately, not "next mission"; `consumedCycle` dead; `doseJungeVice` has no UI caller; morphia still accepted | `src/game/jungenOperations.ts:165-170`; `src/game/saveSystem.ts:1457` |
| F6 | P2 | Mission board (1092 lines) has no UI caller — engine-only | `src/game/jungenMissionBoard.ts:646-730`; import scan |
| F7 | P2 | Zersetzung strike adds 10 darkness vs the 18 in `JUNGEN_DARKNESS_RISE`; unused kill helpers; strikes never remove a target | `src/game/jungeTargetOps.ts:89-114,33-34,285-332` |
| F8 | P2 | Normalizer lets a save forge `graduated:true` and an oversized/unrelated gang | `src/game/saveSystem.ts:1531,1559`; probe 2 |
| F9 | P2 | Panel copy contradicts the Wave 115 school split and the blueprint's psychiatrist pronoun | `src/components/JungenOperationsPanel.tsx:246-250` |
| F10 | P2 | Darkness roll is unlimited and yields the same 6–12 for every click in a cycle | `src/game/jungeTargetOps.ts:185-219` |
| F11 | low | Doctrine says "above 85" once but "Seized 85+" elsewhere; code uses ≥85 | `doctrine/atlantis-jungen.md:74,465`; `src/game/jungenEngine.test.ts:237-263` |

### F1 · Psychiatrist is not capped per training cycle (P1)

The blueprint is explicit: "The Psychiatrist can treat the Junge **once per training cycle**" (`doctrine/atlantis-jungen.md:91`). `treatJungeDarkness` refuses only when `jungen.psychiatristSessions >= JUNGEN_PSYCHIATRIST_MAX_SESSIONS` (`src/game/jungenEngine.ts:286-300`), and `JungenRecord` carries no cycle stamp at all. Probe 1: four calls on the same `state` at `cycle = 1` all return `ok`, `sessionCount` ends at 4, the fifth is refused — a player can burn the entire psychiatrist allowance in one cycle by clicking the button four times (`src/components/JungenOperationsPanel.tsx:179-201` disables on lifetime cap only; `src/App.tsx:3783-3802` adds no guard). The existing test (`src/game/jungenEngine.test.ts:200-236`) drives four treats without ever advancing the cycle, so it silently encodes the bug.

**Fix:** add `lastTreatCycle?: number` to `JungenRecord`, set it in `treatJungeDarkness`, refuse when it equals `state.cycle` with a distinct refine message, repair it in `normalizeJungenRecord` (`src/game/saveSystem.ts:1466-1572`), and change the test to: one treat ok → second same-cycle refused (`not_ready`) → `advanceGlobalCycle` → treat ok.

### F2 · Graduation does not require the four sealed rites (P1)

Doctrine: "After all four rites are sealed, the Junge graduates" (`doctrine/atlantis-jungen.md:361`). Code: `jungenGraduationReady` checks only `trainingCycles >= 4` (`src/game/jungenEngine.ts:124-128`), and the engine comment at `:227-237` says the rites "will be required … when those verbs are wired". Result: every current graduate is a "Junge · Elite" with `mindRites: {}` and zero dark deeds — the exactly opposite of "earned by a trail of bodies". The existing test at `src/game/jungenEngine.test.ts:158-182` and the mission-board `eliteFixture` (`src/game/jungeFairGame.test.ts:109-115`) both graduate through that gate, so fixing F2 requires a shared test fixture that seals the four rites explicitly.

**Fix:** `jungenGraduationReady` requires `enrolled && !graduated && trainingCycles >= 4 && JUNGEN_RITE_KINDS.every(k => !!(jungen.mindRites?.[k]?.sealedBy))`; expose a test-only helper `sealJungenRiteForTest` or a `sealJungenMindRite(campaign, heirId, rite, provenance)` writer; update the three fixtures. If the lead prefers to ship rites later, the doctrine line must change to "after four cycles" in the same commit — do not leave code and doctrine disagreeing.

### F3 · The gang of four exists as a constant and nothing else (P1)

`JUNGEN_MAX_GANG = 4` is exported at `src/game/jungenEngine.ts:44` and read by nothing (grep across `src/`). No engine function writes `jungen.gang`; no component renders a gang list; `normalizeJungenRecord` only dedupes (`src/game/saveSystem.ts:1531`). Probe 2: a save with `gang: ['x1','x2','x3','x4','x5']` normalizes to five unknown ids — the cap, the "must be an enrolled Junge" rule, and the "one boy cannot join two gangs" rule are all absent. The lineage CTA promised at `doctrine/atlantis-jungen.md:131-135` is not on `PolityView.tsx:4785-4802`.

**Fix:** one function `jungenGangFor(campaign, heirId): DynastyHeir[]` returning the other enrolled Jungen capped at 4 (deterministic order: enrolment order in `dynasty.heirs`); in `normalizeJungenRecord` filter ids to enrolled Jungen, drop self, slice to `JUNGEN_MAX_GANG`, and remove any id that appears in another Junge's gang (first claimant wins in `heirs` order); add the line to the lineage card. Tests: fifth member refused; two-boy overlap collapses to one; unknown id dropped.

### F4 · The shadow seizure records a victim but does not touch him (P1)

`checkJungenShadowSeizure` picks the nearest victim, computes the 25–50 drop, pushes a `JungenOperationRecord` whose kind is always `seizure` and whose headline is "The shadow took him" (`src/game/jungenEngine.ts:347-415`), and stops. Probe 3: the victim object is identical before and after — no `asylumInmates` entry (the array exists on `CampaignState`), no psyches change, no removal, and the victim's own `jungen` record is untouched. Doctrine's "the victim wakes in the Asylum a husk or is tortured to death" (`doctrine/atlantis-jungen.md:74-83`) is unimplemented, and the branch "executes Zersetzung if beliefs exist, otherwise torture" has no belief model to read. Two lesser points: the victim order puts the Psychiatrist before the guard (`:323-337`) while the doctrine lists guard first (the test at `jungenEngine.test.ts:264-306` pins psychiatrist-before-guard, so one of the two must move); and on repeated calls in one cycle the same darkness re-triggers and the op id `jungen_seizure_1_heir_j` is duplicated (probe 5). The real flow calls the check once per `advanceGlobalCycle`, so the duplicate is only reachable through direct calls — still worth an id guard.

**Fix (bounded):** keep the abstract "shadow" but make it concrete: on seizure push an `asylumInmates` record for the victim (existing `AsylumInmate` shape), set `kind` to `'seizure'` plus a `seizureLane: 'zersetzung' | 'torture'` field derived from whether the victim has belief fields (skip the lane decision until a belief model exists — use the hired Psychiatrist/citizen case as torture by default and say so), remove the victim from `autonomousAgents` or set the consort's `committedToAsylum` flag, and guard the push by `operations.some(o => o.id === id)`. Align the guard/Psychiatrist order in either code or doctrine and update the order test.

### F5 · Vice doses are booked immediately, not for "the next mission" (P2)

Doctrine's table column is "Duration: 1 mission" (`doctrine/atlantis-jungen.md:224-233`): the bonus should be pending until the named rite happens. `doseJungeVice` applies `addJungenDarkness` at dose time (`src/game/jungenOperations.ts:165-170`), so a Nectar dose raises darkness even if no Zersetzung dialogue ever occurs; `JungenViceDose.consumedCycle` (`src/game/types.ts:596`) is never written, and no UI calls `doseJungeVice` at all (the panel has no vice tray). The normalizer's `JUNGEN_VICE_SUBSTANCES` still includes `'morphia'` (`src/game/saveSystem.ts:1457`), which the doctrine explicitly dropped ("No fourth substance").

**Fix:** make dosing pure bookkeeping — push the dose, do not touch darkness; in the rite resolver, read the pending dose for that rite and add its `bonus` once, then set `consumedCycle = state.cycle` (expire doses whose cycle is older than the current one); drop `morphia` from `JUNGEN_VICE_SUBSTANCES` and `types.ts:589`; mount a small vice tray in `JungenOperationsPanel` next to the Psychiatrist row.

### F6 · The mission board has no caller (P2)

`src/game/jungenMissionBoard.ts` is 1092 lines with a deliberate "queue leader only" rule (`:708-730`), a deterministic 4-offer per-cycle generator (`:646-676`) and an Elite-only lock (`:684-695`), and 15 passing tests — but the only importer in `src/` is `src/game/jungeTargetOps.ts:31` (for `heirJungenHeat`). No component shows offers, no `App.tsx` callback calls `ensureJungenMissionBoard` or `resolveJungenMission`. This is the largest engine-only surface in the wave; it is not a number bug, but it means the "Operation" layer the blueprint sells at `doctrine/atlantis-jungen.md:131-135` is invisible to the player.

**Fix:** new `JungenMissionBoard.tsx` reading `campaign.jungenMissionBoard`, wired through `PolityView` next to the strike panel; `App.tsx` handlers for serve/outbid/resolve → setState; one focused E2E that seeds an Elite and clicks Serve on the queue leader. Schedule this after F1–F4; if Wave 116 is capacity-limited, defer it with an explicit note.

### F7 · Zersetzung strike darkness disagrees with the rise table (P2)

`JUNGE_STRIKE_METHOD_TABLE.zersetzung.darkness = 10` (`src/game/jungeTargetOps.ts:89-114`) while the engine's own `JUNGEN_DARKNESS_RISE.zersetzung = 18` (`src/game/jungenEngine.ts:47-52`) — the rise table appears to be meant for the full rite (a 20–40-line dialogue), not the single strike. Probe 4: `jungeStrike(..., 'zersetzung')` adds 10. Torture matches (12 = 12). Either is defensible if documented; today two exports disagree with no comment. Separately, `consumeSentient` and `recordRemains` are imported at `:33-34` and never called, and `applyStrikeSuccess`/`jungeStrike` always return `removed: false` — a strike is a deed, not a kill. Clean that up so a reader doesn't assume kills exist.

**Fix:** rename or annotate: define `JUNGE_STRIKE_DARKNESS = { zersetzung: 10, torture: 12 }` in `jungeTargetOps.ts` with a comment that the full rite uses `JUNGEN_DARKNESS_RISE`; remove the two unused imports or use them; add a test asserting strike darkness equals the strike table (and that a success never removes a target).

### F8 · Normalizer accepts a forged graduate and an invalid gang (P2)

Two save-repair holes at `src/game/saveSystem.ts:1531,1559`: `graduated` is `booleanOr(value.graduated)` with no rite check, and `gang` is deduped but not validated. Probe 2 output: `normalizeJungenRecord({enrolled:true,trainingCycles:0,graduated:true,gang:['x1','x2','x3','x4','x5']})` → `gang.length = 5`, `graduated = true` at 0 cycles. The hand-edited-save path is exactly where the docstring promises "cannot forge a sealed rite without provenance" (`:1474-1513` covers rites well) — the same standard should cover graduation and gang.

**Fix:** clamp `gang` as in F3 and recompute `graduated` as `value.graduated === true && enrolled && trainingCycles >= 4 && allRitesSealed` (after F2), with a normalizer test for each forged case.

### F9 · Panel copy contradicts the Wave 115 school split (P2)

`src/components/JungenOperationsPanel.tsx:246-250` still says "four methods answer: assassinate, Zersetzung, torture, humiliate" and "the psychiatrist himself". Wave 115 split the schools (`src/components/SchoolStrikePanel.tsx:48-53`: Mädchen assassinate+humiliate, Jungen torture+Zersetzung), so the panel claims two verbs it cannot offer; the blueprint uses "she" for the Psychiatrist (`doctrine/atlantis-jungen.md:91`). Same file `:14` comment points `rollJungeDarkness` at `jungenEngine` — it lives in `jungeTargetOps`.

**Fix:** copy string "two methods answer: Zersetzung, torture" (or the blueprint's "four methods" only for the full rites); pronoun "she"; fix the comment. One-line edits, a component test would be nice but a snapshot is enough.

### F10 · Darkness roll has no cycle use limit and repeats its value (P2)

`rollJungeDarkness` (`src/game/jungeTargetOps.ts:185-219`) is available to every Elite (the UI gates it at `SchoolStrikePanel.tsx:188-203`), adds 6–12 forever, and uses `hashUnit(cycle|heirId|junge-darkness-roll)` — so every click in the same cycle yields the same value. An Elite can click "Darkness roll" from 0 to 85 inside one cycle with no cost and then hit the seizure at cycle end. The Mädchen bloodlust die has a similar free-roll shape, so this may be intentional parity; flagging it because "reach 85 in one sitting" undermines a 0–100 corruption meter.

**Fix:** store `lastRollCycle` on `JungenRecord` and allow one roll per cycle (return a friendly refine message otherwise), or include a per-roll counter in the hash so the value changes. A test asserting the second same-cycle roll is refused.

### F11 · "Above 85" vs "Seized 85+" is a doctrine ambiguity (low)

`doctrine/atlantis-jungen.md:74` says "above 85"; the tier table at `:465` says "Seized 85+" and the marker "at 85". Code uses `>= JUNGEN_SHADOW_SEIZURE_THRESHOLD` and the test pins 84 calm / 85 seized (`src/game/jungenEngine.test.ts:237-263`). Behaviour is fine; fix the prose to "at or above 85" so the next reader doesn't file the same bug.

### What is already strong

- Every doctrine constant sampled — 16, 4 cycles, 30/5, 100, 85, 4 sessions, 25–50 drop, 18/12/15/20 rise, 6–12 die, 5 idle offers, 0.003 talk scaling — matches the engine.
- Determinism is well designed: seeded `hashUnit` for strikes, psychiatrist die, seizure drop and board generation; previews equal settlement and tests are free of `Math.random`.
- `normalizeJungenRecord` handles partial legacy saves, rite provenance and numeric clamps (`src/game/saveSystem.ts:1466-1572`).
- Seizure runs from `advanceGlobalCycle` (`src/game/strategyEngine.ts:4833`) and is recorded in the chronicle, so a future victim-state effect has one natural call site.
- 56 tests, green; lint green.

## Wave-2 task

**W2-PROGRAMMER-115-01 · Make the Jungen gates true (cycle cadence, rites-gated graduation, gang of four, seizure-to-asylum, forged-save repair)**

- **Goal.** Close F1–F4 and F8 so that the four promises a player is shown — "one Psychiatrist session per cycle", "graduation after all four rites are sealed", "a gang of four, one gang per boy", "the seized victim is sent to the Asylum" — are enforced by the engine and re-proved by tests.
- **Files.** `src/game/jungenEngine.ts` (`lastTreatCycle?: number`, `jungenGraduationReady` rites check, gang helpers, seizure victim effect, dedupe op id); `src/game/saveSystem.ts:1466-1572` (`lastTreatCycle` repair, `graduated` recomputation, gang validation, drop `morphia`); `src/game/types.ts:589-609` (`lastTreatCycle`); `src/components/JungenOperationsPanel.tsx:246-250` + `SchoolStrikePanel.tsx` (copy); `src/App.tsx:3783-3802` (optional second guard). Tests in `src/game/jungenEngine.test.ts`, `jungenOperations.test.ts`, `jungeFairGame.test.ts`, `jungenStage.test.ts`; new fixture that seals the four rites; new focused E2E `tests/e2e/jungen-gates.mjs` driven through `tests/e2e/app-driver.mjs` with a seeded autosave (enrol → one treat → second treat disabled → cycle tick → treat enabled).
- **Acceptance.** New tests fail before the change and pass after: same-cycle second session refused; four cycles with zero rites do not graduate; four sealed rites + four cycles graduate with 30 DA / 5 glory and the "Junge · Elite" label; fifth gang member and an id from a non-Jungen are dropped/rejected; the victim arrives in `asylumInmates` and the seizure op id is unique; a save with `graduated:true, trainingCycles:0` normalizes to `graduated:false`. `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/jungenOperations.test.ts src/game/jungenMissionBoard.test.ts src/game/jungeFairGame.test.ts src/game/jungenStage.test.ts` → 0 fail; `npm run lint` → exit 0; the E2E run is green with a stable seeded save.
- **Out of scope.** Wiring the mission board (F6) and the vice tray (F5) — those are a separate UI wave; do not retune the 85 threshold, the rise table or the board's 4 offers. Do not touch `doctrine/atlantis-jungen.md` numbers except the single "above 85" wording (F11).
- **Runner-up (if the lead wants one task only for the UI layer):** W2-PROGRAMMER-115-02 · Surface the Jungen Operation layer — mount `JungenMissionBoard` and the vice tray in `PolityView`, add App handlers and one focused E2E click-through on the queue leader. This is the largest invisible surface but has no correctness bug; the gate task above is the one that must land first.

## Confidence

**High on the four P1s.** Each was reproduced against the real engine with a probe run, not inferred: four same-cycle treats returned `ok`, a zero-rite graduate passed the real `stepJungenTraining` gate, a five-id gang survived the normalizer, and the seizure left the victim object byte-identical. The constants and the passing 56-case suite were verified in the same session. Confidence is **medium** on F10's severity — the free darkness roll mirrors the Mädchen die and may be deliberate, so treat it as a designer question rather than a bug fix; and **medium** on F4's exact desired shape, because "Asylum a husk or tortured to death" needs an `AsylumInmate` record (its fields live in `src/game/types.ts` and the existing intake writers were not fully read).

### Unverified

- Whether `AsylumInmate` intake has a function that can be called with a citizen/heir/guard victim without breaking spouse links — the array and its type were confirmed but the existing intake writers were not read in full.
- Whether any other cycle step (martial/police) already lowers or reads `jungen.darkness` between the treat calls — only `stepJungenTraining` was traced in `advanceGlobalCycle`.
- Whether the "beliefs" needed for the seizure's Zersetzung-vs-torture branch exist on agents in another shape (e.g. per-office `belief` records) — no agent field was found in `types.ts`, but the belief subsystem was not searched exhaustively.
- Whether the mission board's 1092 lines contain a hidden defect beyond having no caller — only the section headers, constants and test names were inspected, not every line.
- Whether `jungen_umbra.glb`'s 1.72 m height or the shore-lane placement is visually correct in the running 3D scene — the asset test is green, but the scene was not rendered for this review.

---
*Wave 115 · Seat 08 (Programmer) · 2026-12-25 · Read-only review — only file written is this report; no app/tests/git changes.*
