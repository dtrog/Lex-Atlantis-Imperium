# Wave 103 — Verification report

Independent verifier `w103-verifier` · shared task `task-110` · 2026-12-25 · workspace `/Users/damientrog/antigravity/Lex-Atlantis-Imperium` · HEAD `ccca166` + shared lane working tree.

Scope: read-only verification of the six Wave 103 expansions (E1–E6) against the frozen spec `docs/gamedev-team/wave-103/00-design.md`. Every acceptance criterion is re-checked from the actual source and tests (spot-read, not the lane reports), the static gates are re-run, and the spec's "prove" clauses are exercised with independent `/tmp` probes. No source, test, or parity-manifest edit was made.

Method: read `00-design.md` and the five lane reports plus `00-synthesis.md`; spot-read the new engines and the edited sections of the shared files; ran the five static gates; ran all thirteen focused suites; wrote and ran three `/tmp` probes (ESM via `tsx`) that import the real engines and assert the spec's "prove" points. Only `/tmp/*` scratch and this report were written.

## Verdict

**PASS.** All six expansions (E1 discipline tree, E2 extra ops + hell, E3 family executions, E4 arena opponent-request, E5 legend ladder, E6 keeper) are implemented and each meets its frozen acceptance criteria without weakened assertions. The five static gates are green; the single red in `npm test` is the peer immersive-cast `assetProvenance.test.ts` (jovia `_bare_` provenance), attributed as external to Wave 103. The two arena/launcher surfaces (E3 "Family execution (public)" CTA and the E4 non-Unterkind "Demand opponent" launcher) are engine-complete but intentionally deferred to Wave 2 and honestly disclosed in the lane reports and `00-synthesis.md`.

| Gate | Expected | Observed |
| --- | --- | --- |
| `npm run lint` | exit 0 | exit 0 |
| `npm test` | 265/266, one peer red | 266 tests · 265 pass · 1 fail (`assetProvenance.test.ts`) |
| `node scripts/test-parity.mjs` | PARITY OK (266 files) | PARITY OK · 266 files · 27090/27090 raw · 27090/27090 lexical · 2778 nameChecks · 0 missing/extra/problems |
| `npm run build` | exit 0 | exit 0 (✓ built in 5.77s) |
| `node scripts/gamedev-wave.mjs --wave 103 --implementation --require-synthesis --no-unit` | PASS (6 checked, unit skipped) | PASS · 6 reports checked · missing 0 · issues 0 · parity PASS |

## Per-criterion results

### E1 — Elaborate training (Lane A)

Frozen acceptance: `npm run lint` 0; `madchenTraining.test.ts` (new, ≥8 cases) + `madchenEngine.test.ts` exit 0; a probe graduates her only when one discipline = 4 and all bloods are done, and never on the legacy counter alone.

- `src/game/madchenTraining.ts` exports the four disciplines (line 19 `MADCHEN_DISCIPLINES`, line 22 `MADCHEN_DISCIPLINE_MAX_LEVEL = 4`), `emptyMadchenDisciplines`, the tolerant `normalizeMadchenDisciplines` (non-finite / negative / fractional / >4 clamp to integers 0–4), `advanceMadchenDiscipline`, the boon readers, and the single gate `madchenTrainingGraduationReady` (line 108) — enrolled, not graduated, `madchenDisciplineComplete` (any discipline ≥ 4) AND `madchenBloodRitesComplete`. The legacy `trainingCycles` field is deliberately ignored by the gate.
- `madchenEngine.ts` `stepMadchenTraining(campaign, focus = 'gladius')` advances one chosen discipline per cycle and graduates via the enriched gate; `enrollInMadchen` seeds all-zero disciplines. A maxed chosen discipline is a no-op; a one-argument call still completes gladius in 4 cycles.
- Boons match the spec: gladius `floor(level/2)` (line 137; +1 at 2–3, +2 at 4), silence `level × 0.01` (line 141), venom unlock at level 1 (line 148), beastmastery unlock at level 1 with `MADCHEN_BEASTMASTERY_DAMAGE_BONUS = 0.1` (line 156; ×1.1, non-cumulative).
- Test evidence: `madchenTraining.test.ts` **12 cases** (≥8) exit 0; `madchenEngine.test.ts` **9 cases** exit 0. Case 10 is named "the legacy trainingCycles counter is display-only and never completes a discipline".
- Independent probe: legacy `{ trainingCycles: 4 }` → `madchenTrainingGraduationReady` false; `gladius 4` without bloods → false; `gladius 4` + all four bloods → true. **PASS.**

### E2 — Extra missions + "hell" escalation (Lane B)

Frozen acceptance: `npm run lint` 0; `madchenOperations.test.ts` (≥6 new) + `madchenHell.test.ts` (≥6) exit 0; probes show each new op's stat deltas and each reprisal tier firing exactly once per cycle.

- `src/game/madchenOperations.ts` `MADCHEN_OPERATIONS` is the ordered 7-rung ladder with the four new kinds appended (lines 72–101), matching the frozen table exactly: kidnapping (70 / 0.58 / 20, stability −8, infiltration +6), arson (80 / 0.55 / 22, stability −12, garrison −6), garrison_turn (120 / 0.48 / 30, garrison −15, infiltration +10), spectacle_execution (140 / 0.45 / 45, stability −20, notoriety +18). The nation-delta table (lines 112–118) and heat-on-success table (lines 128–131: 8/12/14/25) back the copy. All share the existing heat lock 80; the original three ops are unchanged.
- `src/game/madchenHell.ts` adds `madchen.notoriety` (0–100), per-op notoriety (lines 29–37: sabotage 4 / bombing 8 / assassination 18 / kidnapping 8 / arson 10 / garrison_turn 12 / spectacle_execution 18), reprisal tiers fine ≥25 / raid ≥50 / manhunt ≥75 (highest tier only, never stacked), decay 5/cycle, and `stepMadchenHell` (line 93) idempotent via the `lastReprisalCycle` guard (line 112) — a second call in the same cycle returns the same reference. A manhunt names a sibling but never mutates or removes them. The "−stability" ledger is `campaign.dominance` (no scalar stability field exists; documented in `02-ops-hell.md`).
- `stepMadchenHell` is wired into the cycle at `strategyEngine.ts:4797` (`stepMadchenHell(stepMadchenKeeper(cycled))`), so reprisals fire once per cycle in real play.
- Test evidence: `madchenOperations.test.ts` **20 cases** (+6 new) exit 0; `madchenHell.test.ts` **7 cases** (≥6) exit 0.
- Independent probe: `madchenReprisalTier(24) → null`, `25/49 → fine`, `50/74 → raid`, `75 → manhunt`. **PASS.**

### E3 — Execute bastard children & the spouse (Lane C)

Frozen acceptance: `npm run lint` 0; `madchenOperations.test.ts` + `familyRelationship.test.ts` + `spectacleInterventions.test.ts` extended; a probe proves (a) gate refuses at bloodlust <95 or keeper ok, (b) a legitimate heir is refused, (c) a bastard or the spouse is removed on success, (d) the spectacle bout resolves to a public-execution outcome.

- Covert `familicide` (`madchenOperations.ts`): constants lines 408–420 (cost 200, chance 0.40, blood 50, +25 notoriety, +20 heat, −20 ethics, +10 suspicion, +10 fear); gate `madchenFamilicideReadiness` (line 440) requires Berserk (bloodlust ≥ 95, imported `MADCHEN_KEEPER_BERSERK`) AND `madchenKeeperFailing(campaign, heir)` (Lane E's canonical predicate, not a local approximation). Success removes the target via `consumeSentient` (no cause → no remains), books the numbers, a `familicide` deed and an Acta headline ("A quiet death in the house…").
- Target resolver `resolveFamilyExecutionTarget` (`familyRelationships.ts`): bastard heirs (`isBastard` flag or `heir_bastard_*` id) and the consort (by `spouseAgentId` / `spouseName` / `spouse`) only; the Imperator (`imperium`/handles/sovereign name), legitimate heirs and the blade herself are refused with distinct texts.
- Spectacle `createMadchenFamilicideCombat` (`spectacleInterventions.ts`) builds a `createCombatEncounter` special-case card (`spectatorBout.familicide`, category `cruelty_match`); `spectacleVerdict(..., 'slay')` → `settleMadchenFamilicideSpectacle` removes the same target, books the same numbers, feeds the blood rite (`slay`, deduped by `boutId`) and writes the "Public execution" Acta headline. Spare/humiliate leaves the target alive.
- Test evidence: `madchenOperations.test.ts` **20 cases**, `familyRelationship.test.ts` **14 cases**, `spectacleInterventions.test.ts` **45 cases**, `spouseDynamics.test.ts` **22 cases** — all exit 0.
- Independent probe: (a) bloodlust 94 refused, staffed quality-3 keeper refused, bloodlust 96 + no keeper opens; (b) self and a non-bastard heir refused; (c) `performMadchenFamilicide(..., { roll: 0 })` removes the bastard heir. (d) is exercised end-to-end in `spectacleInterventions.test.ts` (card staged → `slay` → target removed + "Public execution" Acta). **PASS.**

### E4 — Arena opponent-request (Lane D)

Frozen acceptance: `npm run lint` 0; `madchenArenaRequest.test.ts` (≥8) + `madchenBloodRites.test.ts` extended exit 0; a probe proves each tier unlocks exactly at its threshold and the request spends the right bloodlust.

- `src/game/madchenArenaRequest.ts` `requestMadchenOpponent(campaign, heirId, class)` resolves a class-appropriate opponent and spends class-scaled bloodlust. Tier doors: captives at enrolment (Unterkind pre-First-Blood, stock captives after), beasts at bloodlust ≥30 (`MADCHEN_BEAST_OPPONENT_BLOODLUST = 30`, line 41) OR Beastmastery ≥1, pets at ≥50 (line 43), named_rivals at ≥75 (line 45) OR legend tier ≥2, anything at legend tier ≥3 (`MADCHEN_ANYTHING_OPPONENT_LEGEND_TIER = 3`, line 47).
- Bloodlust costs `MADCHEN_OPPONENT_BLOODLUST_COST` (lines 58–64) = captives 5 / beasts 10 / pets 15 / named_rivals 20 / anything 25; a refusal returns the same campaign reference and spends nothing. `recordMadchenBloodRiteBout` credits beast/pet slays +2 crowd favour (cap 100) and consumes the pending latch (replay deduped by `boutId`).
- Test evidence: `madchenArenaRequest.test.ts` **8 cases** (≥8) exit 0; `madchenBloodRites.test.ts` **11 cases** (was 8) exit 0. Case 1 is "the five opponent tiers open exactly at their thresholds"; case 5 is "each class spends its own bloodlust cost".
- Independent probe: captives open at lust 0; beasts 29 locked / 30 open; Beastmastery 1 opens beasts at lust 0; pets 49/50; named_rivals 74/75; legend tier 2 opens named_rivals (not anything), tier 3 opens anything; costs 5/10/15/20/25 at a full purse (bloodlust 100). **PASS.**

### E5 — Assassin & mercenary legend (Lane A)

Frozen acceptance: `npm run lint` 0; `warProfessionEngine.test.ts` (≥4) + `fighterProgression.test.ts` extended; a probe proves the rank thresholds and the pay multiplier apply on contract settlement.

- `src/game/warProfessionEngine.ts` `MADCHEN_LEGEND_RANKS` (lines 57–102): knife (0) → silent_knife (≥5 ops or 5 contract wins, ×1.1) → night_regulator (≥15 ops or ≥3 assassinations, ×1.25) → legend (≥30 ops or ≥8 assassinations, ×1.5); heat-decay resistance 0 / 0.1 / 0.25 / 0.4; request-anything at tier 2 (`MADCHEN_LEGEND_REQUEST_ANYTHING_TIER = 2`, line 105). Graduation gates the ladder (`madchenLegendRank`, line 152, returns Knife for unenrolled / ungraduated); Elite is the entry, Legend the ceiling.
- Settlement (`settleWarProfessions`, lines 340–342): `contractPay = eliteMadchen ? Math.round(basePay × madchenLegendRank(campaign, targetId).payMultiplier) : basePay`; the rank held on entering the bout sets the multiplier, and the derived snapshot is refreshed after the ledger is written (`madchenLegendSnapshot`, lines 364–371).
- `fighterProgression.ts` adds the gladius effective-level boon and legend bynames (`madchenLegendByname` / `fighterLegendByname`).
- Test evidence: `warProfessionEngine.test.ts` **14 cases** (+5) exit 0; `fighterProgression.test.ts` **11 cases** (+2) exit 0. Case 11 is "legend rank multiplies her contract pay on settlement".
- Independent probe: 0/5/15/30 ops and 3/8 assassinations map to knife / silent_knife / night_regulator / legend; multipliers `[1, 1.1, 1.25, 1.5]`. **PASS.**

### E6 — Full-time psychiatrist / Keeper (Lane E)

Frozen acceptance: `npm run lint` 0; `madchenKeeper.test.ts` (≥8) + `asylumWard.test.ts` extended exit 0; a probe proves each tier fires only when the keeper fails, and a quality ≥3 keeper suppresses the roll and drains bloodlust.

- `src/game/madchenKeeper.ts`: `keeper = { staffed, quality 0–5, cycles }`; stipend `[0, 6, 14, 26, 40, 60]` DA/cycle (line 43); quality ≥3 is a full-time psychiatrist (`MADCHEN_KEEPER_FULL_TIME_QUALITY = 3`, line 34) that drains −10 bloodlust (`MADCHEN_KEEPER_BLOODLUST_DRAIN = 10`, line 36) and suppresses the outburst roll. Gate (`keeperOutburstTier`, lines 242–247) is Berserk (≥95) OR notoriety ≥75, with `madchenKeeperFailing` (lines 271–282) true when absent / lapsed / unfunded / quality below the max bloodlust/notoriety tier index. Tiered outbursts: citizen (+8 suspicion, `torture` deed) → authority (+12 heat, −6 dominance) → sibling (+8 dynasty fear, +6 imperialSuspicion, possible `black_eye` wound).
- `stepMadchenKeeper` is wired at `strategyEngine.ts:4797`; `asylumWardBoard` gains `keeperLines` / `keeperCount`; shared wording lives in `officePractices.ts`.
- Test evidence: `madchenKeeper.test.ts` **16 cases** (≥8) exit 0; `asylumWard.test.ts` **7 cases** (was 4) exit 0. Cases 3–4 cover drain and suppression at Berserk + notoriety 80.
- Independent probe: no-keeper Berserk heir → failing; staffed funded quality-3 → not failing; outburst tiers 75 → citizen / 85 → authority / 95 → sibling; Berserk 96 → authority, 99 → sibling. **PASS.**

### Focused suites (all exit 0)

Re-run by the verifier with `tsx --test` across the thirteen Wave 103 files; every case count meets or exceeds the spec's minimums.

| Suite | Cases | Spec minimum | Covers |
| --- | --- | --- | --- |
| `madchenTraining.test.ts` | 12 | ≥8 new | E1 |
| `madchenEngine.test.ts` | 9 | exit 0 | E1 |
| `madchenOperations.test.ts` | 20 | ≥6 new | E2 (+6), E3 (+2) |
| `madchenHell.test.ts` | 7 | ≥6 new | E2 |
| `madchenKeeper.test.ts` | 16 | ≥8 new | E6 |
| `asylumWard.test.ts` | 7 | extended | E6 |
| `madchenArenaRequest.test.ts` | 8 | ≥8 new | E4 |
| `madchenBloodRites.test.ts` | 11 | extended | E4 |
| `warProfessionEngine.test.ts` | 14 | ≥4 new | E5 |
| `fighterProgression.test.ts` | 11 | extended | E5 |
| `familyRelationship.test.ts` | 14 | extended | E3 |
| `spouseDynamics.test.ts` | 22 | extended | E3 |
| `spectacleInterventions.test.ts` | 45 | extended | E3 |

### Static gates

- `npm run lint` → exit 0 (tsc `--noEmit`, no diagnostics).
- `npm test` → **266 tests · 265 pass · 1 fail**. The single failure is `src/game/assetProvenance.test.ts — 7 cases` on the peer immersive-cast jovia provenance: `docs/blender/immersive_cast_jovia_manifest.json` lists six artifacts, and the `_bare_` trio — `public/models/jovia_bare.glb`, `public/models/rigged/jovia_bare_rigged.glb`, `docs/visuals/character_jovia_bare_preview.png` — is absent from the tree (7 mismatches on that manifest). This is a peer asset red, not a Wave 103 regression; every Wave 103 / madchen / war-profession suite passes in the same run.
- `node scripts/test-parity.mjs` → PARITY OK (266 files, 27090/27090 raw, 27090/27090 lexical, 2778 nameChecks, 0 missing, 0 extra, 0 problems). The lead's manifest refresh is correct and does not drift.
- `npm run build` → exit 0.
- `node scripts/gamedev-wave.mjs --wave 103 --implementation --require-synthesis --no-unit` → PASS (6 checked, unit skipped via `--no-unit` because of the peer assetProvenance red; parity PASS).

### Cross-cutting rules (save-compat + types)

- `src/game/types.ts` carries each lane's disjoint, optional, normalized fields — `madchen.disciplines`, `madchen.notoriety` / `manhunt` / `lastReprisalCycle`, `madchen.legend`, `madchen.keeper`, `madchen.arenaRequests`, `madchen.familicides` — plus `isBastard?` on `DynastyHeir` and `dynasty.fear?`. All are optional; the tolerant readers (`normalizeMadchenDisciplines`, `normalizeMadchenKeeper`, `normalizeMadchenLegend`, `normalizeMadchenArenaRequests`, `madchenNotoriety`, `madchenDynastyFear`) default garbage to 0/knife/no-keeper, so old saves load without a crash. No legacy field was renamed or removed.
- `scripts/test-parity-manifest.json` was edited only by the lead; parity is green (266 files, 0 missing/extra/problems), so the manifest is in sync with the tree and no drift is reported.

### Deferred launcher wiring — honestly disclosed

The E3 "Family execution (public)" CTA and the E4 non-Unterkind "Demand opponent" launcher are engine-complete and tested, but no UI/`combatEngine` path calls them yet. This is a documented Wave-2 follow-up, not a hidden gap:

- `00-synthesis.md` "Deferred (Wave-2, lead-owned launcher wiring)" names the E4 opponent launcher (`W2-MADCHEN-OPPONENT-01`), the E3 spectacle launcher, and the keeper UI, and states they "are documented, not hidden".
- `00-design.md` "Wave-2 task" carries `W2-MADCHEN-OPPONENT-01` (wire `App.launchSpectatorBout` + `createCombatEncounter` + the panel card) and the "Family execution (public)" CTA, with `App.tsx` / `PolityView.tsx` / `combatEngine.ts` named as lead-owned files.
- `04-family-executions.md` ("Wire the launcher + card face") and `05-opponent-request.md` (F5 "Bout setup is the launcher seam — only Unterkind is launchable today" and its Wave-2 task) disclose the same seams explicitly.

Neither the E3 nor E4 acceptance criteria require the launcher; the acceptance is on the engine contracts, which pass. Two further boon helpers are exported and unit-tested but not yet spliced into gameplay, and are likewise disclosed in `01-progression.md` (Wave-2 items iii and iv): the venom "poisoning op outcome" (`madchenVenomUnlocked` has no E2 counterpart in the spec, so no op consumes it) and the beastmastery ×1.1 beast-bout damage (`madchenBeastBoutDamageMultiplier` is not applied by the combat damage path). Neither fails an acceptance criterion.

Cross-lane hooks that the lead DID wire at integration (verified in source, not just reported):

| Hook | Expansion | Wired at |
| --- | --- | --- |
| silence op-chance `madchenSilenceOpChanceBonus` | E1 | `madchenOperations.ts:305` (op readiness chance) |
| legend heat-decay `madchenLegendHeatDecay` | E5 | `madchenOperations.ts:259` (`decayMadchenHeat`) |
| `stepMadchenHell` | E2 | `strategyEngine.ts:4797` |
| `stepMadchenKeeper` | E6 | `strategyEngine.ts:4797` |

Two boon helpers remain exported-and-tested but unwired (both disclosed, see below): `madchenVenomUnlocked` (E1 venom) and `madchenBeastBoutDamageMultiplier` (E1 beastmastery).

## Blocking findings

None. No acceptance criterion in the frozen spec is unmet, and no assertion was weakened.

Non-blocking observations (recorded for the lead's Wave-2 list, not verdict-changing):

- `VENOM-UNWIRED` (low) — the E1 venom boon "unlocks a poisoning op outcome" is implemented only as `madchenVenomUnlocked`; no op kind consumes it (E2 has no poisoning outcome). Required fix: define and gate a poisoning outcome, or amend the spec. `src/game/madchenTraining.ts:150`, `src/game/madchenOperations.ts`. Disclosed in `01-progression.md` Wave-2 item iii.
- `BEAST-DAMAGE-UNWIRED` (low) — `madchenBeastBoutDamageMultiplier` (×1.1) is not applied by the beast-bout damage path. Required fix: multiply her damage in beast bouts. `src/game/madchenTraining.ts:163`, combat engine. Disclosed in `01-progression.md` Wave-2 item iv and `05-opponent-request.md` F8.
- `E3-LAUNCHER-DEFERRED` (info) — no "Family execution (public)" CTA calls `createMadchenFamilicideCombat` yet. Documented Wave-2.
- `E4-LAUNCHER-DEFERRED` (info) — only the Unterkind victim shape is launchable; non-Unterkind opponents need `createCombatEncounter` resolution. Documented `W2-MADCHEN-OPPONENT-01`.

## Wave-2 task

`W2-MADCHEN-OPPONENT-01 — Put the requested opponent on the sand.` Wire the E4 "Demand opponent" launcher and the E3 "Family execution (public)" CTA: `App.launchSpectatorBout` + `combatEngine.createCombatEncounter` must resolve captives/beasts/pets/named-rivals/"anything" from `requestMadchenOpponent`'s opponent, and a panel card must call `familyExecutionTargets` → `createMadchenFamilicideCombat` → `startArenaShow`. Also wire the E1 venom poisoning outcome and the beast ×1.1 damage multiplier (both helper-only today). Files: `src/App.tsx`, `src/components/PolityView.tsx`/`MadchenOperationsPanel.tsx`, `src/game/combatEngine.ts`, `src/game/madchenOperations.ts`; pet removal and `arenaRivals` reputation stay out of scope.

## Confidence

Reproduce (workspace root): `npm run lint`; `npm test`; `node scripts/test-parity.mjs`; `npm run build`; `node scripts/gamedev-wave.mjs --wave 103 --implementation --require-synthesis --no-unit`; and the thirteen focused suites via `./node_modules/.bin/tsx --test <file>`.

High on the six engine contracts: each acceptance criterion was re-read from the source, the thirteen focused suites all exit 0 with the required case counts (training 12, engine 9, warProfession 14, fighterProgression 11, operations 20, hell 7, keeper 16, asylumWard 7, arenaRequest 8, bloodRites 11, familyRelationship 14, spouseDynamics 22, spectacleInterventions 45), the five static gates are green (the lone `npm test` red is the peer jovia provenance), and independent `/tmp` probes reproduced the graduation gate, the legend thresholds and multipliers, the reprisal tiers, the opponent-tier doors and costs, the keeper gate/tiers, and the familicide gate/target removal. High that the deferred launcher wiring is honestly disclosed, not hidden: it is named in `00-design.md`, `00-synthesis.md` and the C/D lane reports, and none of it is required by the acceptance criteria. Medium on live UI surfaces, which are explicitly lead-owned and out of the engine lanes' scope.

Only file written is this report. No source/test/parity edits.
