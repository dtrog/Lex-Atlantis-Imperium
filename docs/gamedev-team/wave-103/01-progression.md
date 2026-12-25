# Wave 103 — Progression report

Lane A · w103-progression · task-105 · E1 (discipline tree) + E5 (legend ladder)
2026-12-25 · HEAD cccca166 + shared lane working tree
Shared worktree: lanes B (`madchenOperations.ts`, `madchenOperations.test.ts`, `madchenHell.ts`) and E (`madchenKeeper.ts`, `officePractices.ts`) were editing concurrently; `types.ts` carries their optional fields beside this lane's `disciplines` / `legend`.

## Verdict

**PASS for E1 and E5 within the lane's file scope.** The Mädchen discipline tree is live in a new pure engine, the graduation gate now requires one discipline at level 4 plus all four bloods (the legacy `trainingCycles` counter never graduates her), and the derived legend ladder raises contract pay, plants a persisted snapshot and exposes bynames for the arena. `npm run lint` exits 0 and every focused suite this lane touched exits 0.

| Item | One-line verdict |
| --- | --- |
| E1 | `src/game/madchenTraining.ts` exports four disciplines (0–4), tolerant normalization, `advanceMadchenDiscipline`, the enriched graduation gate and four boon readers; `stepMadchenTraining(campaign, focus = 'gladius')` advances the CHOSEN discipline one level per cycle, caps at 4 and graduates only on level 4 + all four bloods. |
| E1 compat | A pre-Wave-103 Mädchen reads all-zero disciplines, keeps `trainingCycles` ticking for display, is not graduated by that counter, and a one-argument `stepMadchenTraining(state)` still completes the gladius in 4 cycles (so the strategy loop and the demo walkthrough keep working). |
| E5 | `MADCHEN_LEGEND_RANKS` + `madchenLegendRank` derive knife → silent_knife → night_regulator → legend from successful ops / contract wins / successful assassinations; graduation gates the ladder; settlement pays **100 / 110 / 125 / 150 DA** for an Elite Mädchen on gladius games and refreshes `heir.madchen.legend`. |
| E5 extras | Heat-decay resistance 0 / 10 / 25 / 40 % and the `request-anything` unlock at tier 2+ are exported helpers with tests; `fighterProgression.ts` adds the gladius effective-level boon and legend bynames. |

Verification (all commands run from the workspace root, after the approved fixture note below):

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | clean |
| `./node_modules/.bin/tsx --test src/game/madchenTraining.test.ts` | 0 | **12 / 12** cases pass (1 runner, 0 fail) |
| `./node_modules/.bin/tsx --test src/game/madchenEngine.test.ts` | 0 | **9 / 9** cases pass (was 7) |
| `./node_modules/.bin/tsx --test src/game/warProfessionEngine.test.ts` | 0 | **14 / 14** cases pass (was 9) |
| `./node_modules/.bin/tsx --test src/game/fighterProgression.test.ts` | 0 | **11 / 11** cases pass (was 9) |
| `./node_modules/.bin/tsx --test src/game/madchenBloodRites.test.ts` | 0 | **8 / 8** cases pass after the lead-approved one-line fixture patch |

## Evidence inspected

- `docs/gamedev-team/wave-103/00-design.md` §E1 (`:16–26`), §E5 (`:54–61`), cross-cutting (`:73–79`).
- `src/game/madchenEngine.ts` (pre-edit 153 lines): enrolment, `stepMadchenTraining`, `graduateMadchenIfReady`, `awardMadchenGraduation`, `madchenGraduateCombatBonus`.
- `src/game/madchenTraining.ts` (new, 165 lines): the discipline tree and every boon reader.
- `src/game/madchenBloodRites.ts` + `src/game/madchenBloodRites.test.ts` (legacy fixture at `:53`, assertions at `:144` / `:156`).
- `src/game/warProfessionEngine.ts` (pre-edit 212 lines): `settleWarProfessionContracts`, `stepWarProfessions`, elite Mädchen +30 DA / +5 Glory bonus.
- `src/game/fighterProgression.ts` (pre-edit 211 lines): `getFighterCombatStats` child branch, `fighterPowerBonus`, `madchenGraduateCombatBonus`.
- `src/game/types.ts`: `DynastyHeir.madchen` block, `MadchenOperationRecord`, `WarProfessional`.
- `src/game/madchenOperations.ts` (read only): `decayMadchenHeat` `:149–164`, `madchenOperationReadiness` `:180–210`; `MADCHEN_HEAT_DECAY_PER_CYCLE` is 8.
- `src/game/strategyEngine.ts:3997–3998` (`graduateMadchenIfReady` after a bout), `:4753–4754` (one-argument `stepMadchenTraining` inside the living-world chain).
- `src/game/demoWalkthrough.ts:78–84, 1819–1876` (four-cycle training + `combatLevel === min(6, startLevel + 4)` assertions).
- `src/game/progressionGuide.ts:629–630`, `src/game/madchenYardStory.ts:111` (display-only `trainingCycles` readers).
- Tests: `src/game/madchenEngine.test.ts`, `src/game/warProfessionEngine.test.ts`, `src/game/fighterProgression.test.ts`, `src/game/madchenBloodRites.test.ts`, `src/game/firstBloodAftermath.test.ts`, `src/game/progressionGuide.test.ts`.
- `scripts/test-parity.mjs` + `scripts/test-parity-manifest.json` read only (manifest **not edited**, parity not refreshed).
- Full-suite log of `npm test` before and after the fixture patch (see Findings).

## Findings

### E1 — the discipline tree

- `src/game/types.ts`: `MadchenDisciplineId = 'gladius' | 'silence' | 'venom' | 'beastmastery'`, `MadchenDisciplines { gladius, silence, venom, beastmastery }`, `MadchenLegendRankId`, `MadchenLegendRecord { rank, tier, updatedCycle? }`; `DynastyHeir.madchen` gains optional `disciplines?: MadchenDisciplines` and `legend?: MadchenLegendRecord` (disjoint from peers' `keeper` / `manhunt`).
- `src/game/madchenTraining.ts:19–61`: `MADCHEN_DISCIPLINES`, `MADCHEN_DISCIPLINE_MAX_LEVEL = 4`, `MADCHEN_DISCIPLINE_DEFS` (label, boon text, unlock level).
- `madchenTraining.ts:63–101`: `emptyMadchenDisciplines()`, `normalizeMadchenDisciplines(value: unknown)` — non-finite / negative / fractional / > 4 values clamp to integers 0–4; missing partial records default to 0; `madchenDisciplinesForHeir`, `madchenDisciplineLevel`, `madchenDisciplineComplete` (any discipline >= 4).
- `madchenTraining.ts:108–133`: `madchenTrainingGraduationReady(heir)` is the single enriched gate (enrolled, not graduated, discipline complete, `madchenBloodRitesComplete`); `advanceMadchenDiscipline(heir, discipline)` returns a new heir with one level added, or `null` for unenrolled / graduated / already-at-cap.
- `src/game/madchenEngine.ts:71–101`: `enrollInMadchen` now seeds `disciplines: emptyMadchenDisciplines()` alongside `trainingCycles: 0`.
- `madchenEngine.ts:143–187`: `stepMadchenTraining(campaign, focus = 'gladius')`, `MadchenTrainingFocus = MadchenDisciplineId | Partial<Record<string, MadchenDisciplineId>>`. Per enrolled, ungraduated girl: one chosen discipline advances; a maxed chosen discipline makes that girl a no-op for the cycle; the legacy `trainingCycles` still ticks (+1) and `combatLevel` still ticks (+1, cap `MADCHEN_MAX_COMBAT_LEVEL = 6`, kept to preserve the demo walkthrough). The backstop first graduates anyone already ready; after training, `madchenTrainingGraduationReady` decides who earns the purse. If no girl changed and nobody was ready, the input campaign reference is returned unchanged.
- `madchenEngine.ts:104–139`: `awardMadchenGraduation` unchanged in reward (30 DA + 5 crowd favour per graduate, once via the `graduated` latch) and now also plants `legend: { rank: 'knife', tier: 0, updatedCycle: campaign.cycle }` at graduation. `graduateMadchenIfReady` (`:189–193`) now delegates to `madchenTrainingGraduationReady`.
- Boons (`madchenTraining.ts:135–165`): gladius `madchenGladiusCombatBonus = floor(level / 2)` (2–3 → +1 level, 4 → +2); silence `MADCHEN_SILENCE_CHANCE_PER_LEVEL = 0.01`, `madchenSilenceOpChanceBonus = level × 0.01`; venom `MADCHEN_VENOM_UNLOCK_LEVEL = 1`, `madchenVenomUnlocked`; beastmastery `MADCHEN_BEASTMASTERY_UNLOCK_LEVEL = 1`, `madchenBeastmasteryUnlocked`, `MADCHEN_BEASTMASTERY_DAMAGE_BONUS = 0.1`, `madchenBeastBoutDamageMultiplier` → 1 or 1.1 (not cumulative).
- Legacy `trainingCycles = 4` with no disciplines: not complete, not ready, and one camp step only moves gladius to 1 (counter to 5) — asserted.
- `fighterProgression.ts:186`: child branch computes `fighterPowerBonus((heir.combatLevel ?? 1) + madchenGladiusCombatBonus(heir))`; the existing +8 Elite bonus (`madchenGraduateCombatBonus`) stacks untouched, so a graduate with gladius 0 still measures exactly +8 and a gladius-4 girl gains +6 attack / +6 maxHp over the same plain heir (levels 1→3). Verified for odd levels (gladius 1 and 3 give no extra level at combatLevel 1) and for a veteran at combatLevel 3 (+6 gladius + 8 Elite = +14 over the undisciplined veteran).

### E5 — the legend ladder

- `warProfessionEngine.ts:38–105`: `MadchenLegendRankDef { id, label, byname, tier, minOps, minContractWins, minAssassinations, payMultiplier, heatDecayResistance }`; `MADCHEN_LEGEND_RANKS` (frozen order), `MADCHEN_LEGEND_REQUEST_ANYTHING_TIER = 2`.

| Rung | Tier | Ops ≥ | Contract wins ≥ | Assassinations ≥ | Pay × | Heat-decay resistance | Byname |
| --- | --- | --- | --- | --- | --- | --- | --- |
| knife | 0 | — | — | — | 1.0 | 0 % | the Knife |
| silent_knife | 1 | 5 | 5 | — | 1.1 | 10 % | the Silent Knife |
| night_regulator | 2 | 15 | — | 3 | 1.25 | 25 % | the Night Regulator |
| legend | 3 | 30 | — | 8 | 1.5 | 40 % | the Legend |

- `warProfessionEngine.ts:119–135`: `madchenLegendProgress(campaign, heirId)` counts only successful operations (any kind), successful `assassination` operations, and the sum of `wins` on WarProfessionals whose `targetKind === 'heir'` and `targetId === heirId`; non-finite/negative wins count as 0.
- `warProfessionEngine.ts:138–166`: `normalizeMadchenLegend(value)` (unknown/missing → `{ rank: 'knife', tier: 0 }`, valid rank → canonical tier, finite `updatedCycle` kept) and `madchenLegendRank(campaign, heirId)` — returns the base Knife for non-enrolled / ungraduated / unknown heirs, otherwise the highest rung qualified by ops OR wins OR assassinations (ties resolved by tier). Convenience readers: `madchenLegendTier`, `madchenLegendPayMultiplier`, `madchenLegendUnlocksRequestAnything` (tier ≥ 2), `madchenLegendHeatDecayResistance`, `madchenLegendHeatDecay(campaign, heirId, baseDecay)` (rounded, garbage base → 0), `madchenLegendSnapshot(campaign, heirId, cycle)`.
- Settlement (`warProfessionEngine.ts:326–397`): for a deployed heir, `eliteMadchen = enrolled && graduated`; `basePay = pay + (elite ? 30 : 0)`; `contractPay = elite ? Math.round(basePay × madchenLegendRank(campaign, targetId).payMultiplier) : basePay`. The multiplier is the rank held **on entering** the bout: the win that crosses 5 wins is paid at 1.0 and the next settlement at 1.1 (asserted), while ops/assassinations already banked set the multiplier immediately. Glory is unchanged by the multiplier (3 + 5 elite on a win). After the ledger is written, every deployed graduated Mädchen gets `heir.madchen.legend = madchenLegendSnapshot(settled, id, campaign.cycle)`.
- `fighterProgression.ts:224–234`: `madchenLegendByname(campaign, heirId)` (null unless enrolled + graduated; else the rung's byname) and `fighterLegendByname(campaign, kind, id)` (only `'child'` delegates; other kinds return null).
- Tests lock the boundaries: 4 / 5 / 14 / 15 / 29 / 30 successful ops; 2 / 3 / 7 / 8 assassinations; 4 / 5 / 29 contract wins; failed ops and other people's wins ignored; candidate (30 ops), unenrolled and unknown-heir gating; pay 100 / 110 / 125 / 150 on real `applyCombatOutcome` settlements; snapshot rank/tier/cycle after settlement; resistance 0 / 0.1 / 0.25 / 0.4 and decay 8 → 8 / 7 / 6 / 5; request-anything false at tier 0–1 and true at tier 2–3.

### Cross-lane hooks exported, deliberately NOT wired here

Lane A must not edit `madchenOperations.ts` / `madchenArenaRequest.ts` / `CombatArena3D.tsx`. The helpers exist and are tested; the splice points are:

- Silence: in `madchenOperations.ts` `madchenOperationReadiness` (chance expression, ~line 204–208, the `clamp(def.baseChance + … )` call) add `+ madchenSilenceOpChanceBonus(heir)` before the clamp. Levels 1–4 give +1 / +2 / +3 / +4 percentage points.
- Heat-decay resistance: in `madchenOperations.ts` `decayMadchenHeat` (~line 159) replace `heat - MADCHEN_HEAT_DECAY_PER_CYCLE` with `heat - madchenLegendHeatDecay(campaign, heir.id, MADCHEN_HEAT_DECAY_PER_CYCLE)` so the rung she holds reduces the decay she suffers (8 → 8 / 7 / 6 / 5 per cycle).
- Venom / beastmastery: `madchenVenomUnlocked(heir)` is the level-1 predicate for the poisoning outcome (Lane B's operations); `madchenBeastmasteryUnlocked(heir)` unlocks the beast-opponent tier and `madchenBeastBoutDamageMultiplier(heir)` gives the ×1.1 beast-bout damage (Lane D / lead).
- Request-anything: `madchenLegendUnlocksRequestAnything(campaign, heirId)` is the tier-2+ gate for the arena request lane (`MADCHEN_LEGEND_REQUEST_ANYTHING_TIER === 2`); the byname helper for the arena UI is `fighterLegendByname` / `madchenLegendByname`.
- `progressionGuide.ts` / training UI (`MadchenOperationsPanel.tsx`, `PolityView.tsx`, `madchenYardStory.ts`) still read the legacy `trainingCycles`; the lead's UI/docs pass should render `MADCHEN_DISCIPLINE_DEFS`, a per-heir focus choice and `madchenLegendRank(...).label`. `strategyEngine.ts:4753` needs no signature change (default focus gladius) but may pass a per-heir map when the UI stores a chosen focus.

### Test rows added / changed — for the parity manifest refresh

Parity script run against the working tree reports the new rows as red until the manifest is refreshed (manifest was NOT touched by this lane). Raw = lexical assertion counts from `scripts/test-parity.mjs` / `consolidate-tests.mjs --scan`:

| File | Baseline raw/lexical → live raw/lexical | Baseline CASES → live CASES | Rows added or changed |
| --- | --- | --- | --- |
| `src/game/madchenTraining.test.ts` | new → **94 / 94** | new → **12** | all 12 rows below |
| `src/game/madchenEngine.test.ts` | 30 / 30 → **51 / 51** | 7 → **9** | rows 2, 4, 5, 6 rewritten in place (same names); rows 7–8 appended |
| `src/game/warProfessionEngine.test.ts` | 40 / 40 → **109 / 109** | 9 → **14** | rows 9–13 appended; title literal `— 14 cases` |
| `src/game/fighterProgression.test.ts` | 31 / 31 → **52 / 52** | 9 → **11** | rows 9–10 appended; title literal `— 11 cases` |
| `src/game/madchenBloodRites.test.ts` | 79 / 79 → **79 / 79** | 8 → **8** | no row/count change; approved one-line fixture at `:53` adds `disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 }` (parity still OK) |

New `madchenTraining.test.ts` rows in order (all append-only files keep their original rows 0..N−1 names byte-identical):

1. `enrolment seeds all four disciplines at zero and old saves read zero`
2. `the discipline normalizer clamps garbage into integers from zero to four`
3. `one chosen discipline advances per cycle and the cap is four`
4. `discipline completion and the graduation gate need one level four plus all four bloods`
5. `the gladius boon adds an effective combat level for every two levels`
6. `the silence boon adds one percent operation chance per level`
7. `venom and beastmastery boons unlock at level one`
8. `a per-heir focus map lets two girls train different disciplines`
9. `the gladius at four plus all four bloods graduates through the engine exactly once`
10. `the legacy trainingCycles counter is display-only and never completes a discipline`
11. `discipline definitions expose four disciplines with their unlock levels`
12. `advanceMadchenDiscipline refuses the unenrolled and the graduated`

Appended rows, existing files:

- `madchenEngine.test.ts` 7: `a legacy drill count alone never graduates her`; 8: `any one discipline at level four opens graduation, chosen per cycle`.
- `warProfessionEngine.test.ts` 9: `the legend ladder derives its rank from successful operations and exact thresholds`; 10: `only a graduated Mädchen climbs the legend ladder`; 11: `legend rank multiplies her contract pay on settlement and refreshes the snapshot`; 12: `the legend grants heat-decay resistance and unlocks request-anything from tier two`; 13: `the legend snapshot normalizes garbage and supports old saves`.
- `fighterProgression.test.ts` 9: `the gladius discipline adds an effective combat level for every two levels`; 10: `legend bynames ascend with rank and stay off candidates and other fighters`.

Changed rows (same names, new assertions): `madchenEngine.test.ts` row 2 ("four drills raise an elite candidate…") now also asserts the seeded zero disciplines, gladius = 4 after four default cycles, silence = 0 and the cap no-op; row 4 ("graduation pays…") asserts gladius 4 and the planted Knife legend; row 5 ("every graduate…") asserts both gladius 4; row 6 ("a graduated Mädchen adds +8…") adds a drilled-but-unblooded fixture that still gets 0 graduation bonus. The new `madchenTraining.test.ts` carries the `// @consolidated-by scripts/consolidate-tests.mjs` marker and one `test('madchenTraining.test.ts — ' + CASES.length + ' cases', …)` runner.

### Full-suite status observed (not hidden)

`npm test` snapshots during this lane (265 registered tests each time). **First run: 256 pass / 9 fail.** The only failure traceable to Lane A was `madchenBloodRites.test.ts` — 2 of 8 cases: "six wins seal the four bloods…" line 144 and "real combat settlements… graduate her on the sixth" line 156, both from the legacy fixture at `:53` that predated the discipline gate. After the lead-approved one-line fixture patch that file exits 0 (8 / 8) and parity for it stays OK (79 / 79 assertions, 8 rows). **Re-run after the patch: 259 pass / 6 fail** — `madchenHell.test.ts` and `madchenKeeper.test.ts` went green as lanes B and E progressed; the six remaining reds are unrelated to this lane and were left alone:

- Missing-GLB asset reds: `assetProvenance.test.ts`, `livingCast.test.ts`, `skinnedCastAnimation.test.ts`, `verdictClips.test.ts` (e.g. `ENOENT … public/models/rigged/guenevera_bare_rigged.glb`).
- Peer work-in-progress reds still red on the re-run: `madchenOperations.test.ts` (lane B mid-edit) and `progressionGuide.test.ts` (the panel now renders Lane B's four new operation kinds, so its "one blocked rung, one reason" count is 3 until the lead updates that test). Lane A did not touch either file.
- `test-parity.mjs` baseline is stale for the three modified test files and reports `madchenTraining.test.ts` as an unregistered extra file — expected until the manifest is refreshed with the rows above. The parity manifest was not edited by this lane.

### Files this lane changed

- New: `src/game/madchenTraining.ts`, `src/game/madchenTraining.test.ts`, `docs/gamedev-team/wave-103/01-progression.md`.
- Edited: `src/game/types.ts` (only the discipline/legend type block + two optional `madchen` fields), `src/game/madchenEngine.ts`, `src/game/madchenEngine.test.ts`, `src/game/warProfessionEngine.ts`, `src/game/warProfessionEngine.test.ts`, `src/game/fighterProgression.ts`, `src/game/fighterProgression.test.ts`, `src/game/madchenBloodRites.test.ts` (one lead-approved fixture line).
- Not touched: `madchenOperations.ts`, `madchenArenaRequest.ts`, `CombatArena3D.tsx`, `scripts/test-parity-manifest.json`, `strategyEngine.ts`, any UI or guide, any peer lane file.

## Wave-2 task

- **Finish the boon wiring in the owning lanes.** (i) `madchenOperations.ts` `madchenOperationReadiness` chance → add `madchenSilenceOpChanceBonus(heir)`; (ii) `decayMadchenHeat` → `madchenLegendHeatDecay(campaign, heir.id, MADCHEN_HEAT_DECAY_PER_CYCLE)`; (iii) `madchenVenomUnlocked` gates the poisoning outcome; (iv) `madchenBeastmasteryUnlocked` / `madchenBeastBoutDamageMultiplier` gate the beast tier and beast-bout damage; (v) `madchenLegendUnlocksRequestAnything` gates the arena "request anything" favour. Add one integration test per hook next to each owning engine's suite.
- **Training UI + guide.** Let the player choose a discipline per Mädchen per cycle (store the focus, pass a `MadchenTrainingFocus` map to `stepMadchenTraining`), show the four levels and boon text from `MADCHEN_DISCIPLINE_DEFS`, and replace legacy "x/4 drills" guidance in `progressionGuide.ts` / `PolityView.tsx` / `MadchenOperationsPanel.tsx` / `madchenYardStory.ts` with the discipline gate and the legend rung/byname. Update `docs/gameplay-complete-guide.md` + `DOCUMENTATION.md` completeness row for the new progression rules (docs are gameplay).
- **Arena naming.** Surface `fighterLegendByname(campaign, 'child', id)` wherever child bout nametags are composed, and decide whether epithets and legend bynames stack or the legend byname overrides the crowd epithet.
- **Retire the legacy counter in display.** Once no reader needs `trainingCycles`, drop it from new saves' display paths (keep it tolerated for old saves) and add a `normalizeMadchenDisciplines` call in the save normalizer so repaired saves never carry out-of-range levels.
- **Manifest + docs.** Refresh `scripts/test-parity-manifest.json` for the three changed test files and the new file (counts in the table above), update the parity baseline totals, and re-run `npm run test:parity`. Add the `madchenBloodRites.test.ts` fixture note to Lane D's brief so its later scope does not regress it.
- **Out of scope for that wave:** changing the rank thresholds, the pay multipliers, the heat-resistance percentages or the 4-level cap; making graduation terminal; giving non-graduated girls a legend rate.

## Confidence

**High** on E1. The gate is one pure predicate (`madchenTrainingGraduationReady`) called by both `stepMadchenTraining` and `graduateMadchenIfReady`; the legacy-counter probe, the four-discipline gate matrix, the cap no-op and reference-identity checks are all deterministic unit assertions. The one-argument strategy call and the demo walkthrough's `combatLevel + 4` assertion were preserved by keeping the per-cycle +1 combatLevel and defaulting focus to gladius.

**High** on E5's derivation and settlement maths: rank boundaries are asserted at every threshold, failed ops and other-contract wins are excluded, and pay is measured against a control campaign through `applyCombatOutcome` (100 → 110 → 125 → 150). The entry-rank rule (threshold-crossing win is paid at the old rank, snapshot already shows the new rung) is deliberate, documented and tested.

**Medium-high** on integration completeness: the silence/venom/beastmastery/heat-decay/request-anything helpers are exported and unit-tested but intentionally not spliced into Lane B/D engines or UI, so a player will not yet see their effect in a live operation or beast bout until the lead integration / Wave-2 list lands. No full `npm test` green state, no manifest refresh, no build or E2E was claimed; the parity script was only run read-only (output described above) and the full-suite numbers are a point-in-time snapshot while lanes B and E were editing.

**Footer:** the only files this lane wrote are `src/game/madchenTraining.ts`, `src/game/madchenTraining.test.ts`, the lane's edits to `src/game/types.ts`, `src/game/madchenEngine.ts`, `src/game/warProfessionEngine.ts`, `src/game/fighterProgression.ts`, their three sibling test files, the single approved fixture line in `src/game/madchenBloodRites.test.ts`, and this report. `scripts/test-parity-manifest.json`, `madchenOperations.ts`, `madchenArenaRequest.ts`, `CombatArena3D.tsx`, `strategyEngine.ts` and every other file were read-only for this lane. No commit; no peer work reverted.
