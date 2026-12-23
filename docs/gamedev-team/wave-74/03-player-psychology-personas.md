# Wave 74 — Psychologist + Player Personas Review

Refresher verdict, seat 03. Scope: re-grade the Wave 19 findings (PSY-09…PSY-18) against the
current source after Waves 20/22/24/25/29 landed. Settled ground is not re-argued; every
"fixed" claim below cites current `file:line` I read this session. No app, test or git run was
performed by this seat.

## Verdict

The psychological contract of the Domus has been genuinely rebuilt: the wager-before-the-click
rite (PSY-12), one-act-one-number ledger truth (PSY-09), outcome-honest chamber rows (PSY-11),
zero-suppression (PSY-10) and the sovereign's own drug habit with withdrawal economics (new
since Wave 19) are all real, verified in engine and UI. What remains is the last hop of the
same disease: the *stage* still does not act on the outcome it just reported — and the one
fatal outcome the engine now produces, `poisoned`, is actively erased at the App boundary
(`App.tsx:2995` coerces it to `caught`). The tally: 6 fixed, 2 papered over, 1 open as filed,
1 fixed-with-caveat.

## Evidence inspected

- `CLAUDE.md`; `docs/gamedev-team/REPORT_TEMPLATE.md`; my Wave 19 report
  `docs/gamedev-team/wave-19/03-player-psychology-personas.md`.
- `src/game/spouseDynamics.ts` (629 lines, full) — preview/commit parity.
- `src/game/deedCinematic.ts` (175 lines, full) — ledger row rebuild.
- `src/game/viceEngine.ts` (704 lines, full) — player habit/withdrawal.
- `src/game/domusCeremony.ts` (393 lines, full) — outcome builders.
- `src/game/deedsEngine.ts` (102 lines, full) — brands/notoriety.
- `src/components/PolityView.tsx` — RiteOfConsequence wiring (imports :68-69, wager builders
  :644-747, buttons :4311/:4319/:4924-4948, rite render :7388-7400).
- `src/components/HouseholdHubPanel.tsx` (800 lines, full) — brawl/dose previews, vice tab.
- `src/components/DomusCeremony3D.tsx` and `src/components/DeedCinematic3D.tsx` — skip/lock
  behaviour (grep-scoped).
- `src/components/EugenicsExperiment3D.tsx` — cost/ethics/progeny rows (grep-scoped).
- `src/App.tsx` — announce sites :597-615, :2941-3004, :3150-3157, eugenics scenes :3699-3776.
- `docs/family-relationships.md` (lines 1-120) and `docs/arena-humiliation-verdict.md` (full).

## Findings

| ID | Sev | Evidence (file:line) | Impact | Recommended fix |
| :-- | :-- | :-- | :-- | :-- |
| PSY-09 | ✅ fixed | `deedCinematic.ts:93-105` — one `DEED WEIGHT` row = \|ethical\| of the same deed, plus `NOTORIETY +gain · N/100`; comment :94-96 names the contract | The two-numbers lie is gone; deed cinema and chamber now quote one arithmetic | none — keep the comment as a regression tripwire |
| PSY-10 | ✅ fixed | `domusCeremony.ts:80-85` "A zero is not a result"; `HouseholdHubPanel.tsx:174-177` add() skips 0/non-finite | No more phantom rows for nothing-acts; outcomes carry the row instead | none |
| PSY-11 | ✅ fixed | `domusCeremony.ts:300-310` ("A no-roll act must never be labelled HELD"), `:330-332` ceremonyForStrike `outcome:'struck'`, `:347-372` ceremonyForSlaveOrder with before/after diffs; hub brawl feeds real deed+brand (`HouseholdHubPanel.tsx:204-217`) | Deterministic acts now say STRUCK / THE ORDER CARRIED OUT with the rows that moved | none |
| PSY-12 | ✅ fixed | `spouseDynamics.ts:305-357` previewDisciplineSpouse (threshold 0.2/0.5 + luck tilt :311-315), `:436-534` previewAdultery (threshold 0.5 :450, poisonRisk :454); commit `disciplineSpouse:360-362` and `attemptAdultery:536-538` literally return the preview; UI builds the wager before the click (`PolityView.tsx:644-747`, buttons :4311/:4319/:4924-4948) | The coin flip is now a wager the player prices in advance; preview==commit by construction | none — the strongest fix of the wave |
| PSY-16 (secondary) | ✅ fixed | `deedCinematic.ts:146-154` takeFreshDeeds; `App.tsx:597-605` announces every fresh deed | Multi-deed cycles no longer swallow all but the last brand | none |
| PSY-17 | ✅ fixed (wiring) | `App.tsx:3774` passes engine-applied `res.ethicsDelta`; `EugenicsExperiment3D.tsx:1099` shows `−{res.cost} DA`, :1105 the applied delta; fallen card names the subject :1123-1140; progeny named :1146-1158 | The theatre now bills what the ledger charged, and the spent person is named | none observed in code; see Unverified |
| PSY-13 | ⚠️ papered over | Engines return structured outcomes (`spouseDynamics.ts:410-430` incl. `'poisoned'` :513-525), but `App.tsx:2995` coerces: `outcome: res.outcome === 'hidden' ? 'hidden' : 'caught'` | The wife's murder of the sovereign is staged as a mere discovery. The worst domestic outcome is erased at the last hop — precisely the "chamber tells a luckier story than the ledger" pattern Wave 19 flagged | Pass `res.outcome` verbatim; add `'poisoned'` to `AdulteryCeremonyInput.outcome` (`domusCeremony.ts:259-282`) and stage a fatal branch |
| PSY-16 (primary) | ⚠️ papered over | `statusCinematicScene` still mints 'Alcoholic' with ethical −8 (`deedCinematic.ts:70-89`) → ledger prints `DEED WEIGHT 8` / `NOTORIETY +4` (`:97-104`), yet `deedsEngine.ts` has no alcoholic deed kind (`DEED_DEFINITIONS :11-34`) and `computeBrands :75-84` reads deeds only | The status film still claims a brand, a deed weight and a notoriety gain that nothing records — the relabel fixed the *number*, not the *claim* | Record a real `alcoholic` deed on first Alcoholic status (or drop weight/notoriety rows from status scenes) |
| PSY-14 | ❌ open | `DomusCeremony3D.tsx` uses `outcome` only for the luck label (:478-479, :557); no caught/hidden/backfired staging divergence | Both rite endings still play the same scene; the row says CAUGHT, the stage shrugs | Branch phase copy + blocking (witness/lamp/kneel) on `outcome` |
| PSY-15 | ❌ open | `DomusCeremony3D.tsx:28` DONE_AT 6.6, Escape only when done :115; `DeedCinematic3D.tsx:28/:101/:401-404` same 6.6s lock, close disabled until done | The 13.2s unskippable chain survives every wave; repeat offenders are taxed hardest | Global skip (Escape/click after 1s) + a "brief rites" preference |

**What is already strong (do not touch):** the stakes-first rite pattern (`PolityView.tsx:644-747`
+ `RiteOfConsequence` render :7388) with fresh-commit discipline (`HouseholdHubPanel.tsx:51-56`);
the sovereign's own vice loop — `Take {label}` / withdrawal / Aether-grid cost / Treat Yourself
(`viceEngine.ts:50-54,424-435,651-661`; `HouseholdHubPanel.tsx:615-663`) — is exactly the
first-person consequences Wave 19 asked for; humiliation-as-verdict receipts
(`docs/arena-humiliation-verdict.md:10-12`); zero-suppression; deed-queue honesty.

## Wave-2 task

**W2-PSY-01 — Name the poison: honor the structured outcome end-to-end, and let the player skip the rite.**

- **Goal:** The chamber must never tell a luckier story than the engine result it was handed.
  Concretely: the `poisoned` adultery outcome reaches the stage as a fatal scene, and both
  household cinematics become skippable.
- **Files:** `src/App.tsx:2974-3004` (pass `res.outcome` verbatim); `src/game/domusCeremony.ts`
  (add `'poisoned'` to `AdulteryCeremonyInput.outcome` :271 and a fatal branch in
  `domusCeremonyCopy` :164-190); `src/components/DomusCeremony3D.tsx` (outcome-staged copy for
  caught/hidden/poisoned; skip affordance); `src/components/DeedCinematic3D.tsx` (skip
  affordance); `docs/family-relationships.md` §II (one line: the poisoned bed is staged).
- **Acceptance:**
  - Focused test `src/game/domusCeremony.test.ts` → `"poisoned outcome is staged as the fatal branch and never coerced to caught"`:
    `ceremonyForAdultery({outcome:'poisoned', …})` yields a scene whose copy names the poisoning
    (assert on the phase-III line and a `DISCIPLINE`/`THE HOUSE` row ≠ `CAUGHT`), and
    `ceremonyForDiscipline` with no roll still never labels HELD (regression guard for PSY-11).
  - E2E `tests/e2e/domus-rite-poisoned.mjs`: force an evil spouse + `poisoned` roll, assert the
    chamber shows the fatal heading and that Escape after 1s closes both the chamber and the
    deed cinema (`data-domus-skip` present).
- **Out of scope:** new 3D assets or animation clips; eugenics staging; arena verdicts; any
  softening of consequences.
- **Runner-up:** record the `alcoholic` deed (finish PSY-16 primary) so the status film's
  brand/weight rows stop claiming unrecorded notoriety.

## Confidence

- PSY-09 / PSY-10 / PSY-11 / PSY-12 / PSY-16(secondary): **high** — engine + UI read in full this session.
- PSY-13 / PSY-16(primary) / PSY-14 / PSY-15: **high** on the code claims (the coercion at
  `App.tsx:2995`, the missing deed kind, the lock timers are one-line verifiable).
- PSY-17: **medium** — wiring verified in source; the rendered frame itself was not.
- **Unverified:**
  - Visual content of `docs/screenshots/deed-cinematic-live.png`, `domus-wager-live.png`,
    `player-vice-live.png`, `propaganda-mood-live.png` — the files exist (globbed this session)
    but this seat's model cannot read images, so no screenshot claim is made.
  - `docs/arena-humiliation-verdict.md` test/E2E claims (2,323 unit tests, arena-humiliation.mjs
    exit 0) — doc assertions, not re-run here.
  - Runtime behaviour of the wager previews in a live browser (no app run performed).

Only file written is this report. No app/tests/git changes.
