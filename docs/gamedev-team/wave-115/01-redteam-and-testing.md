# Wave 115 — Red Team + Testing: The Atlantis Jungen

## Verdict
**Fail — not shippable as "The Shadow Blueprint" yet.** The pure engine layer is clean, deterministic and tightly ledger-bound (52 focused tests pass, `tsc --noEmit` is clean), but the loop the doctrine sells is both unreachable and save-unsafe: the mission board is wired to no UI and is discarded by save normalization (a reload re-arms an already-answered board for another full payout), graduation pays out after four drills with zero mind rites sealed, the Psychiatrist can be drained four times in one cycle, and neither a "fair-game" strike nor the darkness-85 seizure changes the victim's life at all.

Grade by layer:
- **Engine primitives / determinism — pass.** Seeded `hashUnit` rolls, immutable returns, clamped ledgers.
- **Loop integrity (rites, strike, seizure, psychiatry) — fail.** Gates either missing or untested; several are asserted as *desired* behaviour in tests.
- **Reachability & persistence — fail.** Mission board, vice dosing and the entire rite/mentor/gang surface have no UI; mission board state is lost on reload.

## Evidence inspected
- `doctrine/atlantis-jungen.md:1-497` — the six systems, thresholds (seizure 85, drop 25–50, psychiatrist d6+3 × 4, 4 training cycles, 30 DA + 5 glory graduation), rites order and graduate rewards.
- `src/game/jungenEngine.ts:1-416` — enrolment, drills, graduation, darkness, psychiatrist, seizure.
- `src/game/jungeTargetOps.ts:1-453` — darkness die, target pool, strike table and resolver.
- `src/game/jungenMissionBoard.ts:1-1092` — offers, bid ordering, outbid, resolve, rewards, heat escalation.
- `src/game/jungenOperations.ts:1-191` — vice dosing and shadows-strike conversions.
- `src/components/JungenOperationsPanel.tsx:1-303`, `src/components/SchoolStrikePanel.tsx:1-269`, `src/components/PolityView.tsx:4900-4920`, `src/game/saveSystem.ts:1466-1581`, `src/game/strategyEngine.ts:4833`.
- Prior-wave context: `docs/gamedev-team/wave-113/01-jungen-board.md`, `docs/gamedev-team/wave-114/01-junge-fair-game.md`, `docs/gamedev-team/wave-114/03-simplified-ui.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`.
- Commands actually run:
  - `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/jungeFairGame.test.ts src/game/jungenMissionBoard.test.ts src/game/jungenOperations.test.ts` → **4 files pass, 0 fail; 11 + 14 + 15 + 12 = 52 cases**.
  - `npm run lint` (`tsc --noEmit`) → **exit 0**, no diagnostics.
  - Ad-hoc read-only probe (`tsx` script in `/tmp`, deleted afterwards) calling the pure engine exports on fixtures; every measured claim below is from that probe (darkness delta in points, DA in denarii, queues/bids as returned).
  - `grep` over `src/**/*.{ts,tsx}` and `tests/e2e/*.mjs` for `jungenMissionBoard`, `doseJungeVice`, `mindRites` writes and `Jungen` — results quoted per finding.

## Findings

Severity: **P0** crash / data loss / exploit · **P1** breaks the primary loop · **P2** real but recoverable, or UI / test-truth.

### RT-01 — P0 — Save normalization drops `missionBoard`; reload re-arms answered petitions
- **Severity:** P0.
- **Evidence:** `src/game/saveSystem.ts:1466-1581` — `normalizeJungenRecord` whitelists fields but not `missionBoard`. Probe: after resolving the leader (paid 124 DA, +2 favour, +1 silence, perk `keep_post`), `normalizeJungenRecord(heir.jungen).missionBoard === undefined`; after normalize `jungenMissionCanServe(leader)` returns **true** again on the same queue.
- **Impact / repro:** Every reload/export-import loses resolutions, perks and sweeteners **and** resets the board: the player can re-answer the same leader petition each save for +124 DA and repeatable perks. Also erases paid sweeteners and patron favours.
- **Recommended fix:** Persist and normalize `missionBoard` (`cycle`, `offers`, `resolutions`, `patronFavours`, sweetener): either carry the field or rehydrate the current-cycle board *preserving* `resolutions`. Add a save round-trip test.

### RT-02 — P1 — Mission board, vice dosing and rites have no UI wiring
- **Severity:** P1.
- **Evidence:** `src/components/PolityView.tsx:4910-4916` renders `JungenOperationsPanel` with only `onEnrollJungen / onTreatJungen / onRollJungeDarkness / onJungeStrike`; props at `src/components/JungenOperationsPanel.tsx:216-230` expose no board callbacks. `grep` finds no `.tsx`/`App.tsx` import of `jungenMissionBoard`; only `src/game/jungeTargetOps.ts:31` imports `heirJungenHeat`. `doseJungeVice` (`src/game/jungenOperations.ts:80`) has no caller in `src/**/*.tsx` or `App.tsx`.
- **Impact / repro:** The whole "mission board" chapter (`ensureJungenMissionBoard`, `outbidJungenMission`, `resolveJungenMission`) is dead code in the running app; the Junge can only drill, roll, strike and be treated. Vice dosing (Nectar/Soma/Dust) and gang/mentor verbs are likewise unreachable, so the doctrine's core promise (5 methods, patronage, rewards) cannot be played.
- **Recommended fix:** Wire a mission-board panel (offers, bid, sweeten, resolve, favour/perk readout) and vice dosing into `JungenOperationsPanel`/`PolityView`, passing App-level handlers; add an E2E that resolves a petition.

### RT-03 — P1 — Graduation pays after four drills with zero mind rites sealed
- **Severity:** P1.
- **Evidence:** `src/game/jungenEngine.ts:124-128` — `jungenGraduationReady` is only `trainingCycles >= JUNGEN_TRAINING_CYCLES`; `:211-235` never reads `mindRites`; comment at `:227-231` says the rite gate "will be required … when those verbs are wired". Probe: enrolled, 4 × `stepJungenTraining`, `mindRites` = `{}` → `graduated=true`, `dinarii +30`. `grep mindRites` shows no production writer sets any `.sealed = true` (only enroll init, save normalization, type, and render at `JungenOperationsPanel.tsx:159-177`). Test `src/game/jungenEngine.test.ts:158-181` graduates with zero rites.
- **Impact / repro:** Doctrine `doctrine/atlantis-jungen.md:359-363`: "After all four rites are sealed, the graduate is paid thirty denarii and five measures of glory … bears the Junge · Elite label". Today four idle cycles pay and unlock Elite; the four rite chips in the panel can never seal; Zersetzung/Torture/Interrogation/Splicing verbs, the 20–40-line Zersetzung dialogue, gang joins and mentored double-speed training do not exist as actions.
- **Recommended fix:** Implement the four rite actions and require all four `sealed` (with targetId proof) in `jungenGraduationReady`, or explicitly re-scope the doctrine; add tests for "3 drills → not ready", "4 drills, 0 rites → not ready", "4 sealed rites → Elite + payout once".

### RT-04 — P2 — Psychiatrist has no once-per-training-cycle gate
- **Severity:** P2.
- **Evidence:** `src/game/jungenEngine.ts:273-315` — `treatJungeDarkness` only compares total `psychiatristSessions` to `JUNGEN_PSYCHIATRIST_MAX_SESSIONS` (4); no cycle field/gate. Probe on `cycle: 7`, darkness 80: 4 sessions all `ok`, reductions **8, 5, 8, 9** → darkness 50, sessions 4; 5th refused. Test `src/game/jungenEngine.test.ts:200-228` itself runs all 4 on an unchanged `campaign.cycle`.
- **Impact / repro:** Doctrine `doctrine/atlantis-jungen.md:91` — "once per training cycle … after four sessions the root cannot be reached". The player can buy all four root-draining sessions in a single turn, collapsing the pacing that makes darkness accumulate.
- **Recommended fix:** Record the cycle of each session (or a `lastPsychiatristCycle`) and refuse a second session in the same cycle; update the test to advance the cycle between sessions and add a same-cycle refusal assertion.

### RT-05 — P1 — Strikes can be spammed and never remove or break the victim
- **Severity:** P1.
- **Evidence:** `src/game/jungeTargetOps.ts:341-453` — `jungeStrike` has no per-cycle/per-target limit; roll at `:378` is `hashUnit()` over cycle | heirId | targetId | method | `junge_strike`, so repeating identical input repeats the outcome. Probe: graduate darkness 70, Zersetzung vs a citizen: **4/4 attempts `ok` and `success=true`**, darkness 70→100, heat +8 each, `removed=false` each, 240 DA spent, 4 deeds, 0 seizure ops that cycle. `applyStrikeSuccess` (`:286-332`) only moves affinity/grievance/loyalty/belief and returns `removed: false` at `:331`; imports `consumeSentient` (`:33`) and `recordRemains` (`:34`) are unused. Tests `src/game/jungeFairGame.test.ts:271`, `:345` assert "nothing is removed" / "breaks her will, not her life".
- **Impact / repro:** Doctrine `doctrine/atlantis-jungen.md:31-33, 79-80, 296-297, 354-357`: the fair-game loop is the Jungen's weapon; torture yields a broken/Asylum victim, Zersetzung erodes belief. In play the victim survives intact, the same successful strike can be spammed 4× in one cycle for 30 darkness, and no seizure is checked until the next cycle settlement (`src/game/strategyEngine.ts:4833`).
- **Recommended fix:** Enforce one strike per `(junge, target)` per cycle (or one strike per cycle) and make removal/broken outcomes real: mutate the victim (agent removal/Asylum flag, heir/spouse `consumeSentient`, `recordRemains`), or re-scope the doctrine. Check seizure after darkness rises. Add tests for the per-cycle refusal and for a lethal/broken result.

### RT-06 — P1 — The darkness-85 seizure names a victim and leaves them untouched
- **Severity:** P1.
- **Evidence:** `src/game/jungenEngine.ts:347-415` — `checkJungenShadowSeizure` only appends an operation, prepends a chronicle entry and sets the briefing; `pickJungenSeizureVictim` (`:323-337`) selects a name. Probe at darkness 90: operation `{kind:'seizure', targetId:'agent_aurelia', targetName:'Aurelia-VII', darknessDelta:-40}`, darkness 50, **victim agent unchanged = true**, chronicle +1. Test `src/game/jungenEngine.test.ts:237-303` checks ledger/victim choice only; its assertion "the victim is not made a Junge of darkness" literally expects an untouched heir.
- **Impact / repro:** Doctrine `doctrine/atlantis-jungen.md:74-83, 100-101`: above 85 the shadow takes the nearest victim, who "is sent to the Asylum a burnt-out husk, or is tortured to death underground if they resist"; the Psychiatrist "joins the Asylum's patient rolls". Today the victim is named in prose and untouched — no death, no removal, no Asylum roll, no remains, no grief.
- **Recommended fix:** Apply the chosen victim's consequence in `checkJungenShadowSeizure` (remove/consume the agent/heir/spouse/psychiatrist, book remains or Asylum record, adjust relationships per school), and assert the victim's post-state in tests.

### RT-07 — P2 — Darkness die is unthrottled and the engine/UI gates disagree
- **Severity:** P2.
- **Evidence:** `src/game/jungeTargetOps.ts:185-219` — `rollJungeDarkness` refuses only unknown/unenrolled, not non-graduates, and has no per-cycle counter; `:207` seed. Probe: 12 calls on one cycle all return roll **11** → darkness 0→100; an enrolled non-graduate rolls `ok=true` while `jungeStrike` on the same non-graduate is refused (`:352-358`). UI `src/components/SchoolStrikePanel.tsx:188-203` disables the die for non-Elite and its title says only Elite may roll; comment `JungenOperationsPanel.tsx:226` claims the engine "refuses before graduation".
- **Impact / repro:** Two mismatches: a player can click the die to 100 in one sitting (only total is clamped; seizure is checked at settlement only), and the engine/UI contract for who may roll is contradictory, so tests against the engine do not prove the UI contract.
- **Recommended fix:** Add a one-roll-per-cycle rule (or a cost/limit) in `rollJungeDarkness`, align the enrolment-vs-graduation gate with the doctrine, and fix the comment. Test both the second-roll refusal and the non-graduate refusal.

### RT-08 — P2 — Junge target options render with an empty `detail`
- **Severity:** P2.
- **Evidence:** `src/game/jungeTargetOps.ts:53-57` returns `JungeStrikeTarget {id,name,kind}` (probe keys = `id,name,kind`; first `{id:'agent_aurelia', name:'Aurelia-VII', kind:'citizen'}`); `src/components/SchoolStrikePanel.tsx:229` bridges it with `as unknown as SchoolTargetListFn` (the type at `:36-43` requires `detail: string`) and `:153-157` renders `{t.name} · {t.detail}`.
- **Impact / repro:** Every option in the Junge target dropdown reads "Aurelia-VII · " with a blank detail, while the Mädchen side supplies real details. The unsafe cast hides the contract drift from `tsc`.
- **Recommended fix:** Map `kind` to a human detail in the bridge and type `jungeTargetListFn` honestly (or widen `SchoolTarget.detail` to optional and render conditionally); add a component test for non-empty option text.

### RT-09 — P2 — A resolved leader keeps blocking the board queue
- **Severity:** P2.
- **Evidence:** `src/game/jungenMissionBoard.ts:721` — `const leader = queue[0]` does not skip resolved offers. Probe (cycle 3, offers `council_rival:224, authority_official:159, authority_private:153, neighbour_dispute:70`): after answering the leader, `jungenMissionCanServe(second)` is false with "…stands ahead — sweeten this bid by **66 DA** to jump the queue"; paying 66 DA via `outbidJungenMission` unlocks it; re-answering the leader is refused.
- **Impact / repro:** Once the leader is answered, every lower petition is deadlocked behind a phantom leader and costs a pointless sweetener to serve; the board silently taxes the player for answering in order.
- **Recommended fix:** Compute `leader` as the first offer in `queue` without a resolution, and add a test resolving the leader then serving the runner-up at no cost.

### RT-10 — P2 — Copy still advertises four methods for the Jungen
- **Severity:** P2.
- **Evidence:** `src/components/SchoolStrikePanel.tsx:9, 45-47, 240-243` and `src/components/JungenOperationsPanel.tsx:229-231` still advertise "Four methods … assassinate, Zersetzung, torture, humiliate" for both schools; the Wave-115 filter (`SchoolStrikePanel.tsx:48-53`, applied `:162`) gives the Jungen only `torture` + `zersetzung`, and the type doc still says "four-method strike".
- **Impact / repro:** The panel tells the player the Jungen can assassinate and humiliate, but only two buttons exist; the doctrine/UI and the wave-115 "disjoint blades" decision disagree in copy.
- **Recommended fix:** Update both copies to the two Jungen blades (and the Mädchen's two), and remove the four-method wording from the prop JSDoc.

### RT-11 — P2 — Tests are green while locking in the deviations
- **Severity:** P2.
- **Evidence:** Test set as executed: tests encode deviations — `src/game/jungenEngine.test.ts:158-181` (graduate with no rites), `:200-228` (four sessions, same cycle), `src/game/jungeFairGame.test.ts:271, 345` ("nothing is removed"); `grep missionBoard src/game/*.test.ts` only hits `jungenMissionBoard.test.ts` (no save round-trip); `grep -rl "Jungen" tests/e2e/*.mjs` is empty.
- **Impact / repro:** All 52 tests pass while RT-01, RT-03, RT-04, RT-05, RT-06 are true: there is no negative test for reload, same-cycle reuse, rites, victim mutation or repeated strike, and no E2E or component test for the Jungen UI at all, so "tests green" does not mean the doctrine holds.
- **Recommended fix:** Add the regression tests named in each fix above, plus an E2E that drills → seals rites → graduates → serves a board petition → reloads (board not re-armed).

### What is strong (keep)
- **Determinism and purity.** All mutating operations return a new `CampaignState`; probes confirmed inputs unchanged. Rolls are `hashUnit` over cycle/ids, never `Math.random` — replay-safe and unit-testable.
- **Ledger discipline.** Darkness goes only through `addJungenDarkness` with 0–100 clamp; graduation payout is latched so it cannot double-pay in one session (`jungenEngine.test.ts:180-181`); heat clamps; seizure drops 25–50 and sates below 85.
- **Thresholds are named constants** (`JUNGEN_TRAINING_CYCLES=4`, `JUNGEN_SHADOW_SEIZURE_THRESHOLD=85`, `JUNGEN_PSYCHIATRIST_MAX_SESSIONS=4`, drop min/max 25/50 at `jungenEngine.ts:33-56`), mirrored in the doctrine.
- **Seizure is actually settled at cycle advance** (`src/game/strategyEngine.ts:4833`) rather than being an orphan helper, and the victim ordering (gang brother → citizen → psychiatrist → guard) is coherent.
- **The mission board engine is rich and coherent in isolation** (bid weights, favour/silence/perk booking, heat escalation, rival influence, grants, 12-resolution cap) — it is the wiring/save layer, not the design, that fails it.


### Doctrine promise → reality (at a glance)

| Doctrine promise (`doctrine/atlantis-jungen.md`) | Engine | Unit cases | State in the running app |
| :--- | :--- | :--- | :--- |
| Enrol a son; drills advance each cycle (L51-60) | `enrollInJungen`, `stepJungenTraining` | yes | shipped |
| Four mind rites, sequential, with Zersetzung dialogue (L116-127) | none — no `sealed` writer | none | missing |
| Graduation only after four sealed rites (L359-363) | ignored (RT-03) | opposite asserted | broken |
| +30 DA, +5 glory, Elite label once (L359-363) | `stepJungenTraining` latch | yes | shipped |
| Darkness die 6–12, Elite only (L64-72) | `rollJungeDarkness` | yes | unthrottled, gate mismatch (RT-07) |
| Seizure at 85, drop 25–50, victim consequence (L74-83) | `checkJungenShadowSeizure` | ledger only | victim untouched (RT-06) |
| Psychiatrist once/cycle, d6+3, 4 sessions max (L89-94) | `treatJungeDarkness` | same-cycle encoded | per-cycle gate broken (RT-04) |
| Gang of up to four, join CTA, mentor, fly solo (L129-148, 369-374) | none | none | missing |
| Mission board: offers, bid, outbid, resolve, favours/perks (L150-215) | `jungenMissionBoard.ts` | 15 | unreachable + lost on reload (RT-01/02) |
| Vice dosing before missions (L219-239) | `doseJungeVice` | 12 (operations) | no caller |
| Fair-game strike, two blades after Wave 115 (L27-36, 281-309) | `jungeStrike` | 14 | spammable, victim survives (RT-05) |
| Graduated solo execution / street turn combat (L281-297) | none | none | missing |

Rows marked **missing** have no production writer or caller (grep-verified); none of the 52 passing cases exercise them.

### Probe log (read-only `tsx` against engine exports; script deleted after use)
Fixtures follow the helpers in `src/game/jungenEngine.test.ts`; values are printed by the running engines:
- **Graduation:** `enrolled()` → 4 × `stepJungenTraining` → `graduated=true`, `mindRites={}`, `dinariiGain=30`.
- **Psychiatrist:** `cycle:7`, darkness 80 → four `treatJungeDarkness` calls all `ok`: reductions `8,5,8,9` → darkness 50, sessions 4; fifth refused.
- **Board:** 4 offers (`council_rival:224`, `authority_official:159`, `authority_private:153`, `neighbour_dispute:70`); resolve leader ok → 4/4 broken, +124 DA, +2 favour, silence 1, perk `keep_post`; `canServe(second)=false`, reason costs `66 DA` to jump; `outbidJungenMission` ok at cost 66; `canServe(leader again)=false` ("already been answered"); after `normalizeJungenRecord`: `missionBoard=undefined`, `canServe(leader again)=true`.
- **Targets:** `jungeTargetList` returns 46 entries; first `{"id":"agent_aurelia","name":"Aurelia-VII","kind":"citizen"}` — keys `id,name,kind`, no `detail`.
- **Seizure:** darkness 90 → operation `{kind:'seizure', targetId:'agent_aurelia', targetName:'Aurelia-VII', darknessDelta:-40}`, darkness 50, victim agent deep-equal before/after (`true`), polity chronicle +1.
- **Strike spam:** darkness 70, Zersetzung on Examinator-III → 4 attempts all `ok=true success=true`, darkness 70→100, heat +8 each, `removed=false` each, 240 DA spent, 4 deeds, 0 seizure operations in the cycle.
- **Die spam:** 12 × `rollJungeDarkness` on one cycle → every roll `11`, darkness 0→100; enrolled non-graduate rolls `ok=true`; `jungeStrike` non-graduate `ok=false`.

## Wave-2 task
### W2-JUNGE-LOOP-01 — Make the Jungen loop save-safe, gated, and consequential
- **Goal:** A Junge cannot re-earn an answered petition by reloading, cannot graduate without four sealed rites, cannot farm darkness with repeat rolls/strikes in one cycle, and a strike or seizure produces a real, persisted victim outcome.
- **Files:** `src/game/saveSystem.ts`, `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/game/jungenMissionBoard.ts`, `src/game/jungenEngine.test.ts`, `src/game/jungeFairGame.test.ts`, `src/game/jungenMissionBoard.test.ts`, `src/game/saveSystem.test.ts`. (UI wiring is the runner-up below so diffs stay disjoint.)
- **Acceptance:**
  1. `normalizeJungenRecord` round-trips `missionBoard` (offers, resolutions, patron favours, sweeteners, cycle); resolving the leader, normalizing, then calling `jungenMissionCanServe` on the same mission returns `ok:false` "already answered"; `npm run lint` exit 0.
  2. `jungenGraduationReady` is false for 4 drills with any rite unsealed, true with all four sealed; payment stays once-only; tests for both directions in `jungenEngine.test.ts`.
  3. Second `treatJungeDarkness` in the same cycle is refused (`ok:false`, state unchanged); a session in the next cycle succeeds; a second `rollJungeDarkness` in the same cycle is refused; a second `jungeStrike` on the same target in the same cycle is refused.
  4. A landed torture/Zersetzung mutates the target through the documented ledger (victim removed/consumed or marked broken + remains/Asylum entry) and `checkJungenShadowSeizure` removes or consumes the named victim; tests assert the victim's post-state is not deep-equal to before.
  5. `jungenMissionCanServe` serves the highest *unresolved* offer after the leader is answered, without sweetening; `outbidJungenMission` still charges only to jump a live higher bid.
  6. Commands: `npm run lint`; `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/jungeFairGame.test.ts src/game/jungenMissionBoard.test.ts src/game/jungenOperations.test.ts src/game/saveSystem.test.ts` — all pass.
- **Out of scope:** React/UI wiring (mission-board panel, vice dosing, target detail), copy changes, Mädchen files, the doctrine rewrite, assets/art.
- **Runner-up / next:** **W2-JUNGE-UI-02** — wire the mission board + vice dosing into `JungenOperationsPanel`/`PolityView` with App handlers, fix `SchoolStrikePanel.tsx:229` `detail` (map `kind`) and the four-method copy, plus one E2E for drill → board petition → reload.

## Confidence
- **High** for RT-01, RT-03, RT-04, RT-05, RT-06, RT-07, RT-08, RT-09: each is backed by a direct source anchor and a deterministic probe on the pure engine, not inference. The probe reproduced: missing `missionBoard` after normalize; 4 drills and no rites → graduate; 8/5/8/9 reduction in one cycle; 4/4 identical successful strikes with `removed:false`; untouched seizure victim; 12 identical dice to 100; target keys `{id,name,kind}`; a 66 DA jump over a resolved leader.
- **High** for RT-02, RT-11: exhaustive `grep` over `src/**/*.{ts,tsx}` and `tests/e2e/*.mjs` plus the rendered call site in `PolityView.tsx`.
- **Medium** for RT-10: copy could be intentional foreshadowing for a later wave, but it contradicts the active Wave-115 filter and misleads players today.
- **Unverified:** no browser/E2E run and no React render (the mission-board UI does not exist to click); no full `npm test` or `npm run wave:check`; no visual inspection of the panels; no reading of the Mädchen lane, so the cross-school claims are scoped to the Jungen side; no measurement of runtime performance or real save-file size.
- Read-only review. Only file written is this report. No app, test, asset, or git changes.
