# Wave 87 — Psychiatrist Review

Seat 18 of 18 · Wave 87 · review-only · one question: **is the mind of Atlantis real as gameplay** — do psyche states, asylum therapy, the court psychiatrist and the Psychiatrist office change what the player can do and see? Scope: clinical psychiatry only (asylum ward, court psychiatrist operative, Psychiatrist office). General moral feedback is seat 03's; dark-triad triads seat 17's; player-kind breadth seat 11's.

## Verdict

**Conditional pass — the ward has a door now; the court psychiatrist has no key, and the person who comes back is not the one who went in.**

The Wave 74 P1s are genuinely fixed. Care writes the enslaved twin as well as the row (`benevolenceEngine.ts:138-177`), `dischargeInmate` exists at `psyche >= 100` and `steady` (`benevolenceEngine.ts:184-227`), the consulting fee is flat and psyche-neutral (`arenaCallings.ts:789-795`), and the Asylum Isle dossiers now name the ward they hold (`asylumWard.ts:1-41`). That is no longer a fee meter: the recovery ladder has a destination, three named refusals, and a button. Those are real, reviewable improvements.

But the one loop the fiction promises — a mind broken by the Zersetzung, cured by the ward, returned to the household — returns a **replacement**. Every real commitment removes the heir from `dynasty.heirs` (`propagandaEngine.ts:350`, `operativeEngine.ts:318` → `beastLabEngine.ts:357`); nothing keeps the old record. So `dischargeInmate`'s `existing heir` branch is dead in play and the rebuild path runs: age 1, always `female`, default `stats` 6/7, no traits, no persona, no Mädchen, no combat XP (`benevolenceEngine.ts:238-276`). Both new tests seed `heirs: []`, so they cannot see it.

And the court psychiatrist — the only doctor a player without the Psychiatrist office has — heals to 100 and never discharges (`operativeEngine.ts:342-352`). Once the first inmate is at 100 it picks the same row every cycle and still books `+2` Ethical Score and a `mercy` deed for a patient who is already whole. That is the loop still not closing for most players, plus an ethics trickle.

PSYCH-04, PSYCH-05 and PSYCH-07 remain as Wave 74 described: `psychState` still only reaches the arena statline, the two mind ledgers still do not meet, and a state is still a switch rather than an arc.

**The four questions, answered.**

- **Do psyche states change what the player can do?** Yes, twice now: `psyche` gates the discharge at 100 and drives the recovery ladder; `psychState` changes the arena statline through one shared helper. Nothing else in the Polity reads it (PSYCH-04).

- **Does the ward loop close?** Only for a player who holds the Psychiatrist office (or is Imperator) and only manually. Admission → care (4 cycles: 30/60/90/100) → Discharge works there. The autonomous court psychiatrist and every non-office player have no exit (PSYCH-87-02).

- **Does the court psychiatrist have stakes?** It does work automatically under Reform and tortures under Terror, but it cannot finish: it pins the first inmate at 100 and keeps "caring" for them (PSYCH-87-02, -03). It is an employee with a repeat prescription, not a colleague.

- **Is the Psychiatrist office legible?** Yes: protocol prices, before-boons preview, effective-state labels, care cap, ward roll, toasts, mercy deed. It costs 10 DA per practice; the "stakes" are still mostly the sand. The office's heal is worth more than the cured patient's identity, which is missing (PSYCH-87-01).

## Evidence inspected

**Docs read.**

- [CLAUDE.md](../../../CLAUDE.md) — project frame, commands, architecture, save-compat rule.

- [gamedev-team README](../README.md) and [REPORT_TEMPLATE.md](../REPORT_TEMPLATE.md) — seat roster, wave-87 log, frozen headings, Wave-2 fields.

- [LEARNINGS.md](../LEARNINGS.md) — Wave 74/84/86 tail; the open PSYCH-04/05/07 queue.

- [civic-life-and-quarter.md](../../civic-life-and-quarter.md) — civic role frame; Psychiatrist among the 22 offices.

- [civic-art-direction.md](../../civic-art-direction.md) — Asylum Isle, Medicus Animi, ward board art direction.

- [family-relationships.md](../../family-relationships.md) — commitment at :197-236, Wave 24/31 care, Wave 30 "the ward lets go" at :310.

- [arena-humiliation-verdict.md](../../arena-humiliation-verdict.md) — arena spectacle context; no clinical mechanic found in it.

- [office-practica.md](../../office-practica.md) — Psychiatrist protocols §XIII, Wave 39 discharge §XIX.

- [arena-callings.md](../../arena-callings.md) — Ludi Asyli psychiatrist trade and spectacle subject.

- [DOCUMENTATION.md](../../../DOCUMENTATION.md):47-48 — Wave 75/76 feature summaries.

- [Wave 74 seat-18 report](../wave-74/18-psychiatrist.md) — the prior PSYCH-01…07 ledger this review carries forward.

**Engine source read (line ranges).**

- `src/game/benevolenceEngine.ts` 120-349 — care, twin stamp, `DISCHARGE_PSYCHE_MIN`, `dischargeInmate`, the heir rebuild.

- `src/game/asylumWard.ts` — all 41 lines — `asylumWardBoard`, its `stateOf` reads, `enslaved` flag.

- `src/game/officePractices.ts` 425-600, 1055-1120, 1270-1370 — `stateOf`, psychiatrist subjects, protocols, preview/live statline.

- `src/game/arenaCallings.ts` 43, 455-500, 570-660, 780-800, 1013-1025 — patients, psychiatrist trade, flat fee, +12 heal.

- `src/game/operativeEngine.ts` 125-128, 250-372 — `firstAsylumInmate`, court psychiatrist branch, `stepOperatives`.

- `src/game/propagandaEngine.ts` 166-186, 325-400 — `makeInmate`, heir collapse, `consumeSentient`, commitment.

- `src/game/familyRelationships.ts` 37-46, 197-300 — spouse commitment, `clearSpouseStigma` (120 DA, office-gated).

- `src/game/civicRolesEngine.ts` 522-570 — operative readiness (the psychiatrist operative's target count).

- `src/game/access.ts` 15-17 — `canUseOffice` = current office or Imperator.

- `src/game/types.ts` 141-157, 425-477, 1866, 2305 — `AsylumInmate`, `DynastyHeir`, `SpouseState`, `AutonomousAgent`.

- `src/game/saveSystem.ts` 885-905 — `asylumInmates` normaliser spreads `...inmate`, so optional fields survive.

- `src/game/deedsEngine.ts` 37-59 — `recordDeed` and the `mercy` deed.

- `src/game/beastLabEngine.ts` 323-372 — `consumeSentient` heir filter at :357.

- `src/game/strategyEngine.ts` 4485-4519 — cycle advance calls `stepOperatives` at :4518.

- `src/game/psychwarEngine.ts` — torture / experiment / enslavement exits from the ward (torture/experiment do not discharge).

- `src/game/officePractices.ts` 1282, 1321, 1339 — the only mechanical `psychState` consumer chain.

**UI, wiring, tests read (not run).**

- `src/components/PolityView.tsx` 2725-2790 — asylum card, Rehabilitate cap, Discharge button and its `canUseOffice` gate.

- `src/App.tsx` 1416, 1478, 3536-3543 — statline application; `onDischargeInmate` toast/state handler.

- `src/components/ImperiumWorld3DView.tsx` 938-952, 9005-9040 — Asylum Isle / Medicus Animi dossiers and ward board.

- `src/components/OfficePracticesPanel.tsx` 93-105 — psychiatrist practice preview statline.

- `src/game/asylumDischarge.test.ts` — 157 lines, 4 tests, both heir fixtures seed `heirs: []`.

- `src/game/asylumWard.test.ts` — 90 lines; `src/game/asylumTwinCare.test.ts` — 124 lines.

- `tests/e2e/asylum-discharge.mjs` and `tests/e2e/asylum-twin-care.mjs` — read to see what they assert (not executed).

**Commands actually run.** Read-only only: `git log --oneline -20` (HEAD `ba28d8e`, "feat: add asylum systems, madchen operations, and expand combat arena features"); `grep -rn` across `src/game`, `src/components`, `src/App.tsx`, `docs`; `sed -n` ranges; `wc -l`; a Node one-liner to check this report's local links and H2 headings. **Not run:** `npm test`, `npm run build`, lint, any E2E, server, browser or screenshot inspection. All behaviour below is source inference.

## Findings

Severity: P0 crash/data loss/exploit · P1 breaks the primary loop · P2 real but recoverable or a truth/test gap. `PSYCH-87-*` are new this wave; `PSYCH-04/05/07` are the still-open Wave 74 items, revalidated; `S-*` is what must not regress.

| ID | Sev | Evidence (`file:line` or exact copy) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| **PSYCH-87-01** | **P1** | [benevolenceEngine.ts:238-276](../../../src/game/benevolenceEngine.ts): the `existing = state.dynasty.heirs.find(...)` branch :238 is reached only if the heir is still on the roster; the else rebuild is :252-275 — `gender: 'female'` :255, `stats` 6/7 :256, `generation: state.dynasty.generation + 1` :257, `ageCycles: 1` :259, `inheritedTraitIds: []`, `tutoringLevel: 0`, `affinity: 40`, `politicalStance: 'Civic Reform'`. Commit removes the heir: [propagandaEngine.ts:350,356](../../../src/game/propagandaEngine.ts) `consumeSentient(withHeirUpdate, targetId, 'heir')` → [beastLabEngine.ts:357](../../../src/game/beastLabEngine.ts) `heirs: campaign.dynasty.heirs.filter((h) => h.id !== targetId)`; same at [operativeEngine.ts:318](../../../src/game/operativeEngine.ts). No `heirSnapshot`/archive exists. Both tests start empty: [asylumDischarge.test.ts:36](../../../src/game/asylumDischarge.test.ts) and [asylum-discharge.mjs:112](../../../tests/e2e/asylum-discharge.mjs) seed `heirs: []`; assertions stop at `psychState`/`psyche`/`disorder` :50-52. | **The cured heir is a fabricated newborn.** Repro from source: give a male heir `ageCycles: 14`, `stats.might: 19`, a `persona`, `combatXp: 80`, `madchen.graduated: true`, `isDesignatedHeir: true`; drive `applyZersetzung(..., 'heir', ...)` to `psyche <= 0`; care 4× (30/60/90/100); `dischargeInmate` → the heir is `female`, age 1, stats 6/7, no traits, no persona, no Mädchen, no combat XP, no designation if another heir exists. That is unrecoverable progress loss at the loop's reward moment. The docs say "under the same id" and "no save field is added, because the destination roster is the record" (`family-relationships.md:310`) — true, and that is the bug. | Capture the full `DynastyHeir` at both commit sites (optional `heirSnapshot?: DynastyHeir` on `AsylumInmate`), restore that record on discharge with `psyche: 100, disorder: null, psychState: 'steady'`; the game may still clear crime/disorder. Keep the rebuild only for legacy inmates. Add identity round-trip assertions (gender, ageCycles, stats, inheritedTraitIds, persona, combatXp, madchen, isDesignatedHeir). The save normaliser spreads `...inmate` at `saveSystem.ts:890-900`, so the optional field survives. This is the Wave-2 task below. |
| **PSYCH-87-02** | **P1** | [operativeEngine.ts:342-352](../../../src/game/operativeEngine.ts): `const inmate = firstAsylumInmate(campaign)` :342; reform branch :344-347 calls `rehabilitateInmate(campaign, inmate.id)` and never `dischargeInmate` (grep: 0 hits in this file). `firstAsylumInmate` is `campaign.asylumInmates[0]` :125-127. Discharge appears only behind `canUseOffice(campaign, 'psychiatrist')` at [PolityView.tsx:2774-2786](../../../src/components/PolityView.tsx), i.e. `currentOfficeId === 'psychiatrist' or isImperator` ([access.ts:15-17](../../../src/game/access.ts)). | **The court psychiatrist never opens the door, and it pins the first patient.** In a reform playthrough (tyranny < 25) the 220 DA operative heals inmate #0 to 100, then re-selects `asylumInmates[0]` every cycle; it cannot discharge it and never reaches inmate #1. A non-Psychiatrist/non-Imperator player has no discharge button, so their only "cure" path ends in a permanent resident. `firstAsylumInmate` also includes enslaved rows, so an enslaved #0 blocks every later patient even though the office practice filter is `!p.enslaved`. | In the reform branch, when care leaves the patient at `psyche >= 100` and steady, call `dischargeInmate`; otherwise skip complete rows when choosing the next patient. For non-office players this is the only way the loop closes. Add a test: first inmate 100, second 20 → one `advanceGlobalCycle` discharges the first and treats the second. |
| **PSYCH-87-03** | **P2** | [benevolenceEngine.ts:141-159](../../../src/game/benevolenceEngine.ts): the only gate is `inmate.lastCareCycle === campaign.cycle` :141; `psyche: clamp(i.psyche + 30, 0, 100)` and `ethicalScore: clamp(campaign.ethicalScore + 2, -100, 100)` :152,159 are granted even at 100; `recordDeed(state, 'mercy', ...)` :177. The operative repeats it every cycle: [strategyEngine.ts:4518](../../../src/game/strategyEngine.ts) calls `stepOperatives` inside `advanceGlobalCycle`. The player's Rehabilitate button is disabled only by `caredThisCycle` ([PolityView.tsx:2764-2768](../../../src/components/PolityView.tsx)), never by psyche. | **Care at 100 is a free, renewable ethics tap.** A patient at 100 receives `+2` Ethical Score and a new `mercy` deed every cycle, at zero DA, forever; the reform operative does it automatically on its pinned patient. Repro: inmate `psyche: 100, psychState: 'steady'`, `lastCareCycle` = previous cycle → call `rehabilitateInmate` → `ok: true`, ethics +2, new deed. Nothing tells the player the person is already whole; the button invites the click instead of the discharge. | At `psyche >= 100` and effective state steady, return `ok:false` with "already whole — discharge them instead" and award nothing; have the operative call `dischargeInmate` there instead. Only award ethics/mercy when psyche, record or state actually changed. Keep the once-per-cycle refusal unchanged. |
| **PSYCH-04** (carried) | **P2** | `grep -rn psychState src` non-test: the one mechanical consumer is `applyPsychStateToStatline` ([officePractices.ts:1282](../../../src/game/officePractices.ts)) via live `applySubjectPsychologyToEncounter` :1339 (called `App.tsx:1416,1478`) and preview :1321. Everything else is label/readback: `stateOf` :433-451, `PolityView.tsx:2746`, `arenaCallings.ts:647`, `asylumWard.ts:35`. No reader in `familyLifeEngine.ts`, `operativeEngine.ts`, `propagandaEngine.ts`, `raceEngine.ts`, `civicRolesEngine.ts` or `strategyEngine.ts`. | **The mind is still only a combat modifier.** A feral slave's `workRate` is unchanged, a serene spouse's grievance is unchanged, a devout citizen's loyalty is unchanged. Repro: set `slave.psychState = 'feral'`, read workRate before/after a cycle → same. The only place a `PsychState` ever becomes a consequence is a bout statline. | Let one non-arena reader see the mind (e.g. feral slave −10% workRate, serene citizen +loyalty), or say plainly in the Codex that `psychState` changes only the sand. Do not add a second statline path — the current preview/live helper is the model. |
| **PSYCH-05** (carried) | **P2** | Two fields: `AsylumInmate.psychState?` [types.ts:154](../../../src/game/types.ts) vs a `DynastyHeir` that has `psyche`/`disorder` (:445-446) and `psychState` only as a discharge output (:447); `SpouseState.psychState?` :1866; `AutonomousAgent.psychState?` :2305. The commitment drops the mind: `makeInmate` ([propagandaEngine.ts:166-186](../../../src/game/propagandaEngine.ts)) sets a fresh `psyche: 0`, `disorder: 'Mental breakdown'`, no `psychState`; the heir's own `psyche`/`disorder` (computed :332-344) is not carried (only the name goes to :356). | **Two ledgers, no bridge — and the ward cannot read the mind it receives.** An heir's actual `disorder` text and psyche band are discarded at the ward door and re-created as the constant "Mental breakdown"/0; a spouse is committed at `psyche: 20` with "Domestic derangement" regardless of their pre-existing psyche (`familyRelationships.ts:208-221`). After discharge the incoming ledger is rebuilt with the same loss (PSYCH-87-01). "Whose mind is this?" has no continuous answer. | When committing, put the patient's existing `psyche` and `disorder` on the inmate (one source of truth; `disorder` stays display text), rather than `makeInmate`'s constants. Record this and the `psychState`→arena-only limit together in `docs/office-practica.md` if the bridge is deferred. |
| **PSYCH-07** (carried) | **P2** | [officePractices.ts:1089-1115](../../../src/game/officePractices.ts): the psychiatrist branch sets `psychState: 'serene'/'devout'/'feral'` and `psyche ±20/−15/−5` in the same record without consulting the other; `rehabilitateInmate` sets `psychState: 'steady'` regardless of psyche ([benevolenceEngine.ts:149-153](../../../src/game/benevolenceEngine.ts)); no cycle tick touches `psychState` (grep). | **A state is a switch, not an arc.** A `Catharsis` at psyche 0 makes the patient `serene`; a psyche-95 patient can stay `feral` forever; a 100-psyche patient is blocked from discharge while `devout`/`feral`/`serene` until one more paid protocol or care buys "steady". The state has no onset, decay or threshold — it is a button we like the label of. | Tie one small rule between the two ledgers (e.g. a state decays one band when psyche crosses a threshold, or only permits positive states above a psyche band), or rename the state in the UI as a temporary arena condition rather than a "lasting mind". Keep it a single helper in `officePractices.ts`. |
| **S-01** (strong) | — | `dischargeInmate` [benevolenceEngine.ts:184-227](../../../src/game/benevolenceEngine.ts): `DISCHARGE_PSYCHE_MIN = 100`; refusals for not-found, enslaved, `psyche < 100`, and non-steady each return the **same** state reference with a named sentence; [asylumDischarge.test.ts:77](../../../src/game/asylumDischarge.test.ts) covers the refusals. | Kept: the gate is a real, legible, three-part rule (non-enslaved / 100 / steady) and no dead-end click mutates the campaign. The button reads the same `stateOf`. | Do not regress: any new gate should keep the same-ref refusal and named message contract. |
| **S-02** (strong) | — | [arenaCallings.ts:789-795](../../../src/game/arenaCallings.ts) `payout: arenaCallingTradePayout(ARENA_CALLING_PSYCH_BASE, ...)` with the comment "the consulting fee is neutral in psyche"; `ARENA_CALLING_PSYCH_HEAL = 12` :43; the trade adds `+12` psyche :1020. | Kept: the Wave 74 monotonic "healthier pays more" fee is gone; the Ludi Asyli psychiatrist trade is a real alternative ladder step that never punishes recovery. | Do not reintroduce a psyche term in the price. |
| **S-03** (strong) | — | [asylumWard.ts:1-41](../../../src/game/asylumWard.ts) `asylumWardBoard` reads via `stateOf` (twin-aware) and carries `psyche N · <label>` plus `enslaved`; `psychWardTally` [officePractices.ts:476-516](../../../src/game/officePractices.ts); world board [ImperiumWorld3DView.tsx:9005-9040](../../../src/components/ImperiumWorld3DView.tsx); `asylumWard.test.ts` 90 lines. | Kept: both Asylum Isle dossiers now speak the same ward ledger as the Polity card; an enslaved twin's condition reads correctly. No new verb, no new dashboard. | Do not reduce it back to a count string. |
| **S-04** (strong) | — | [benevolenceEngine.ts:164-175](../../../src/game/benevolenceEngine.ts) writes `slave_asylum_<id>` `psychState: 'steady'` + `lastCareCycle`; [asylumTwinCare.test.ts](../../../src/game/asylumTwinCare.test.ts) 124 lines; `stateOf` :441-449. | Kept: PSYCH-01 is closed for real — the toast and the arena now agree on an enslaved patient. | Do not regress the twin stamp when adding the discharge snapshot. |
| **S-05** (strong) | — | [officePractices.ts:1321-1360](../../../src/game/officePractices.ts): `previewPsychArenaStats` and `applySubjectPsychologyToEncounter` both call `applyPsychStateToStatline`; [OfficePracticesPanel.tsx:93-105](../../../src/components/OfficePracticesPanel.tsx) prints the exact before-boons statline. | Kept: the one place the mind matters mechanically has preview/live parity and a legible label; the five states have distinct, quoted effects. | Keep as the one source of truth. |
| **S-06** (strong) | — | The once-per-cycle care cap [benevolenceEngine.ts:139-142](../../../src/game/benevolenceEngine.ts) `Already received care this cycle.`; UI disable title [PolityView.tsx:2764-2768](../../../src/components/PolityView.tsx); the twin stamp shares the cap :174. | Kept: no care spam; the refusal is exact and leaves the state untouched. | Do not change the cap while closing PSYCH-87-03. |
| **S-07** (strong) | — | [App.tsx:3536-3543](../../../src/App.tsx) `onDischargeInmate` toasts `res.message` and stores `res.state`; the engine sets `markusBriefing` = message and records the `mercy` deed [benevolenceEngine.ts:342-349](../../../src/game/benevolenceEngine.ts); the button appears only on the eligible card [PolityView.tsx:2774-2786](../../../src/components/PolityView.tsx). | Kept: successful-discharge feedback is legible — toast, briefing, deed — and the patient disappears from the spectacle list because `asylumInmates` is the source. | Keep the copy truthful once the returned record is no longer a lookalike. |

**Prior-wave ledger.**

- PSYCH-01 (twin care) — closed; `benevolenceEngine.ts:164-175` now writes the `slave_asylum_<id>` twin, and the toast, label and arena agree (S-04).

- PSYCH-02 (no discharge) — closed; `dischargeInmate` exists (S-01) but the heir branch is dead (PSYCH-87-01) and the court psychiatrist never calls it (PSYCH-87-02).

- PSYCH-03 (psyche as fee meter) — closed for the fee: flat payout (`arenaCallings.ts:789-795`) and the 100 gate. `psyche` still has no effect outside that gate and the arena.

- PSYCH-06 (Asylum Isle is a doorway) — closed for readback: `asylumWardBoard` on the world dossier (S-03). Still a doorway for verbs, by design.

- PSYCH-04, PSYCH-05, PSYCH-07 — unchanged; carried rows above.

**Loop arithmetic (source-only repro, not executed).**

1. Zersetzung hits the heir until `psyche <= 0`; `applyZersetzung` calls `consumeSentient` and pushes a `makeInmate` row (`psyche 0`, "Mental breakdown") — the heir is gone from the roster.
2. A player with the Psychiatrist office opens the asylum card and clicks Rehabilitate: +30 psyche, +2 ethics, `psychState: 'steady'`, `lastCareCycle` stamped. Repeat on three later cycles → 30, 60, 90, 100.
3. At 100/steady the Discharge button renders (non-enslaved); the engine removes the row and rebuilds the heir — as a lookalike newborn (PSYCH-87-01).
4. Without the office: the court psychiatrist under Reform calls care on `asylumInmates[0]` each cycle; at 100 it keeps calling it (PSYCH-87-02/-03); no discharge exists.
5. On the sand the returned `steady` fighter has no condition modifier; the same patient's former `feral` state was only ever a statline change.

## Wave-2 task

### W2-PSYCH-87-01 — "The same mind comes back": carry the heir through the ward

- **Goal.** The patient who walks out is the one who went in. Snapshot the full `DynastyHeir` at both commitment sites, and restore that record on `dischargeInmate` with `psyche: 100`, `disorder: null`, `psychState: 'steady'` — gender, age, stats, traits, persona, combat XP, Mädchen, designation and known habits survive admission → care → discharge. The legacy minimal rebuild stays only for inmates that have no snapshot.

- **Files.**
  - `src/game/types.ts` — add `heirSnapshot?: DynastyHeir` to `AsylumInmate` (near :154).
  - `src/game/propagandaEngine.ts` — at the heir-branch `makeInmate` call :356 pass the pre-collapse `heir` record (it is still in scope at :332-344).
  - `src/game/operativeEngine.ts` — the inmate literal at :319-331 carries the same snapshot.
  - `src/game/benevolenceEngine.ts` — :238-276 prefers the snapshot over both the `existing` branch and the rebuild.
  - `src/game/asylumDischarge.test.ts` (+ `tests/e2e/asylum-discharge.mjs` only if the fixture can assert identity fields after reload).
  - Docs: `docs/family-relationships.md:310`, `docs/office-practica.md` §XIX — say "full record restored", not "rebuilt".

- **Acceptance** (commands stated, **not run** in this review).
  - `./node_modules/.bin/tsx --test src/game/asylumDischarge.test.ts` passes with a test that seeds a male heir (`ageCycles:14`, `stats.might:19`, `inheritedTraitIds`, `persona`, `combatXp:80`, `madchen.graduated:true`, `isDesignatedHeir:true`), drives the real collapse (`applyZersetzung(campaign, heirId, 'heir', technique)` until `psyche <= 0`, or the operative collapse), asserts exactly one `asylumInmates` row and no roster heir, cares ×4 to 100/steady, calls `dischargeInmate`, and asserts the returned heir equals the input on gender, ageCycles, stats, traits, persona, combatXp, madchen and designation (only psyche/disorder/psychState cleared). A second test pins the legacy rebuild for an inmate with no snapshot.
  - `./node_modules/.bin/tsx --test src/game/saveSystem.test.ts` gains a round-trip assertion that `normalizeCampaign` keeps `heirSnapshot` intact.
  - `git diff --check` is clean; `grep -n "heirSnapshot" src/game/benevolenceEngine.ts src/game/propagandaEngine.ts src/game/operativeEngine.ts` shows all three reads/writes.

- **Out of scope.** No change to `psychState` mechanics, discharge thresholds, fees, care +30/+2, the spouse/citizen paths, the court-psychiatrist branch, the ward board, or any UI redesign. No new save slot or migration beyond the optional field pass-through. No edits outside the file list.

- **Runner-up.** **W2-PSYCH-87-02 — the court psychiatrist opens the door.** In `operativeEngine.ts:342-352`, after care succeeds at `psyche >= 100` and steady call `dischargeInmate`; select the first not-yet-whole inmate (`asylumInmates.find(i => i.psyche < 100 || stateOf(...) !== 'steady')`). Acceptance: an `advanceGlobalCycle` with first inmate 100/steady and second 20 leaves the first discharged and the second at 50; a reform operative never calls `rehabilitateInmate` on a 100/steady patient (this also closes PSYCH-87-03). Files: `operativeEngine.ts` plus an `operativeEngine.test.ts` case. Smaller than the snapshot task; the snapshot task wins because the reward moment is currently a data loss.

## Confidence

- **High — PSYCH-87-01.** The removed-heir path, the rebuild defaults and the empty-heir tests are independent source reads. `benevolenceEngine.ts:238` cannot match after `propagandaEngine.ts:350` / `operativeEngine.ts:318` remove the heir; no archiver exists anywhere else in the repo.

- **High — PSYCH-87-02.** `operativeEngine.ts` contains no `discharge` call; `firstAsylumInmate` is index 0; the UI gate is `canUseOffice`; there is exactly one discharge button.

- **High — PSYCH-87-03.** `rehabilitateInmate`'s guard checks only `lastCareCycle`; `ethicalScore +2` and the mercy deed are unconditional on success; the cycle wiring is `strategyEngine.ts:4518`.

- **Medium — PSYCH-04/05/07.** Source grep and read; behaviour is inferred from the absence of readers, not a runtime probe. PSYCH-07 is partly a design judgment (the switch may be deliberate), so its fix is a small rule or a wording change, not a new system.

- **Unverified:** no test, lint, build, E2E, server, browser or screenshot was run; the reported `advanceGlobalCycle` outcomes and the `applyZersetzung` state sequence are not observed. The "4 care cycles to 100" arithmetic assumes reform doctrine for the whole span and no other care caller. I did not inspect the `docs/screenshots/asylum-*` pixels. I did not read the other Wave-87 reports beyond scanning their asylum mentions, and did not judge seat 03's stigma-clear overlap (`clearSpouseStigma`, 120 DA) as my own finding. The e2e fixture's save state is read from source only.

Only file written is this report. No app/tests/git changes.
