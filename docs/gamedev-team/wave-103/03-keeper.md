# Wave 103 — Keeper report

Lane E · w103-keeper · task-107 · E6 (full-time psychiatrist / keeper)
2026-12-25 · HEAD ccca166 + shared lane working tree
Shared worktree: lanes B (madchenOperations.ts, madchenHell.ts), C and the lead's integration were editing types.ts and strategyEngine.ts concurrently; this lane's cycle-step edit is the two surgical hunks listed below.

## Verdict

**PASS for E6 within the lane's file scope.** `src/game/madchenKeeper.ts` is a new pure engine: a staffed, funded quality-3+ keeper is a full-time psychiatrist who is charged a quality-scaled stipend, drains **−10 bloodlust per cycle** and suppresses the outburst roll; any failing keeper lets a Berserk (bloodlust ≥95) or notorious (≥75) Mädchen have **exactly one outburst per cycle**, escalating citizen → authority figure → sibling. The step is spliced at the end of the cycle pipeline, and `asylumWardBoard` now returns one keeper line per enrolled Mädchen.

| Item | One-line verdict |
| --- | --- |
| Data model | `MadchenKeeper { staffed, quality 0–5, cycles }`, optional `madchen.keeper`, tolerant readers; legacy saves read as "no keeper". |
| Assignment | `staffMadchenKeeper` / `setMadchenKeeper` / `dismissMadchenKeeper` clamp quality, refuse non-enrolled girls, charge nothing themselves; stipend `[0, 6, 14, 26, 40, 60]` DA/cycle by quality. |
| Gate | Berserk (≥95) **or** notoriety ≥75, **and** keeper failing (absent, `staffed:false`, unfunded, or quality below max(bloodlust tier, notoriety tier)). |
| Outbursts | At most one per girl per cycle: citizen (+8 suspicion, a `torture` deed), authority (+12 heat, dominance −6), sibling (dynasty.fear +8, imperialSuspicion +6, possible `black_eye` wound). |
| Suppression | Staffed, funded quality ≥3: −10 bloodlust (floor 0), roll suppressed, no deed, no heat, no fear; cycles +1. |
| Ward board | `asylumWardBoard(campaign)` gains `keeperLines` / `keeperCount` (enrolled heirs only); the inmate roll is untouched. |
| Wiring | `strategyEngine.ts:91` import + `:4796` `const withKeeper = stepMadchenKeeper(cycled)` immediately before the `evaluateSuspicion(...)` tail. |
| Verify | `npm run lint` exit 0 · madchenKeeper.test.ts **16/16** · asylumWard.test.ts **7/7** · full suite snapshot 260/265 (5 unrelated asset/peer suites, list below). |

## Evidence inspected

- `docs/gamedev-team/wave-103/00-design.md` §E6 (`:63–71`), cross-cutting (`:73–79`), lane map.
- `src/game/madchenKeeper.ts` (new, 597 lines): constants `:32–69`, normalization `:113–138`, assignment `:140–202`, risk/failing/standing `:210–307`, public types `:314–353`, victim pools `:69–85`, `:361–372`, `applyKeeperOutburst` `:386–504`, `runMadchenKeeperStep` `:516–592`, `stepMadchenKeeper` `:595–597`.
- `src/game/types.ts`: `export interface MadchenKeeper` at `:486`, `madchen.keeper?: MadchenKeeper` at `:548` (next to lane B's `manhunt` / `notoriety` fields; no competing dynasty field added by this lane — `dynasty.fear?: number` at `:1917` is lane B's, read here).
- `src/game/officePractices.ts`: `KeeperStanding` `:154`, `KEEPER_STATE_LABELS` `:156–162`, `keeperStandingOf` / `keeperStandingLabel` `:435–443` (shared wording for the ward and any future card).
- `src/game/asylumWard.ts` (78 lines): `AsylumWardKeeperLine` `:27–38`, `AsylumWardBoard.keeperLines/keeperCount` `:44–45`, derived in `asylumWardBoard` `:50–64`.
- `src/game/strategyEngine.ts`: `:87` madchen import block, `:91` keeper import, `:4796` `withKeeper`, `:4797–4799` the unchanged `evaluateSuspicion(reconcileAsceticVow(...))` chain ending in `stepMarkusLedger(withKeeper)`.
- `src/game/arenaWounds.ts`: `arenaWoundKey` (`child:<id>`) `:185–187`; `getArenaWound('black_eye')` `healCycles: 2`; `ARENA_WOUND_MAX_ACTIVE`; `activeArenaWounds`. `src/game/deedsEngine.ts:37–59` `recordDeed(campaign, kind, note)` (recomputes `campaign.notoriety` from the ledger).
- `src/game/madchenOperations.ts` (read only): `MADCHEN_BLOODLUST_TIERS` mins `[0, 25, 50, 75, 95]`, `MADCHEN_HEAT_DECAY_PER_CYCLE = 8`. `src/game/madchenHell.ts` (read only, lane B): `MADCHEN_RAID_HEAT = 10`, `MADCHEN_RAID_DOMINANCE_LOSS = 6`, manhunt heat/fear `:23–26`; the "−stability" of a reprisal raid is written on `campaign.dominance` (`:140–141`) — the reason this lane maps "−stability" there too.
- `src/game/data.ts:482–545` `INITIAL_NATIONS`: ids `europa`, `north_atlantic`, `mediterranean`, `eurasia` — there is **no** `'imperium'` nation and no `dynasty.standing` field on the campaign.
- Tests: `src/game/madchenKeeper.test.ts` (new, 529 lines, 16 cases, 220 assertions), `src/game/asylumWard.test.ts` (224 lines, 7 cases, 39 assertions), full-suite log `/tmp/w103-keeper-full-test.log`.
- `scripts/test-parity.mjs`, `scripts/consolidate-tests.mjs --count`, `scripts/test-parity-manifest.json` — read only; manifest **not edited** (lead-only).

## Findings

### Data model and tolerance

- `MadchenKeeper = { staffed: boolean; quality: number; cycles: number }`; `quality` clamped/rounded 0–5, `cycles` floored ≥0 in `normalizeMadchenKeeper` (`madchenKeeper.ts:113–119`). Non-object/missing keeper → `undefined`; `staffed: 'yes'` reads `false`; `NaN`/infinite numbers read `0`.
- `madchenKeeperOf(heir)` is the only reader; `madchenNotorietyOf(heir)` tolerantly reads lane B's optional `madchen.notoriety` (missing → 0, clamped 0–100). No new save path is required: old saves simply have no keeper and read as "none"/failing.
- No import of `madchenOperations.ts` in the engine (it duplicates the 5 bloodlust tier mins locally as `BLOODLUST_TIER_MINS`), so lane C or the lead can import `madchenKeeper.ts` without a cycle.

### Assignment, quality and cost

- `MADCHEN_KEEPER_COST_BY_QUALITY = [0, 6, 14, 26, 40, 60]` (`madchenKeeper.ts:43`); `keeperCycleCost(q)` clamps out-of-range/NaN to 0..5/0 (`:126–129`). Assignment itself moves no coin — the step charges once per cycle.
- `setMadchenKeeper(campaign, heirId, { staffed?, quality? })` (`:152–187`): refuses a missing heir or a non-enrolled girl with `ok:false` and the **same campaign reference**; clamps quality; `cycles` resets only when the post goes from not-staffed to staffed; writes a `markusBriefing` line. `staffMadchenKeeper(...)` / `dismissMadchenKeeper(...)` are thin wrappers (`:190–202`) that keep the recorded quality when dismissing.
- `keeperIsFullTime` = staffed **and** quality ≥ 3, ignoring funding (`:132–138`); `madchenKeeperSuppressing` = the same plus `campaign.dinarii >= cost` (`:260–264`).

### Behaviour of one keeper cycle (`runMadchenKeeperStep(campaign, opts?)` → `KeeperCycleReport`)

For each enrolled Mädchen, in dynasty order:

1. **Stipend.** `keeper.staffed` → `cost = keeperCycleCost(quality)`. If `dinarii >= cost`: deduct, `paid.push({heirId, cost})`, `keeper.cycles + 1`. Otherwise `underfunded.push(heirId)` and the keeper is deemed unfunded/failing for this cycle. `paid`, `underfunded`, `drains`, `suppressed`, `outbursts` are all reported.
2. **Full-time psychiatrist (staffed + funded + quality ≥3).** Bloodlust becomes `max(0, bloodlust − 10)`; `drains` records `{before, after}`; `suppressed` records the heir; the outburst roll is skipped entirely, even at Berserk/notoriety 100 (case: bloodlust 4 → 0, quality-5 girl at notoriety 99 has no outburst).
3. **Gate.** Otherwise `tier = keeperOutburstTier(bloodlust, notoriety)`; tier 0 → nothing. Gate = `bloodlust ≥ 95` OR `notoriety ≥ 75` (`:242–247`). The higher of two ladders wins:

| Ladder | Resulting tier |
| --- | --- |
| notoriety 75–84 | 1 · citizen |
| notoriety 85–94 | 2 · authority figure |
| notoriety ≥95 | 3 · sibling |
| bloodlust 95–98 (Berserk) | at least 2 · authority figure |
| bloodlust 99–100 | 3 · sibling |

4. **Keeper failing.** `!keeper?.staffed || !funded || keeper.quality < max(keeperBloodlustTierIndex(bloodlust), keeperNotorietyTier(notoriety))` (`:570–575`, predicate `madchenKeeperFailing` `:271–282`, alias `keeperFailing`). Tier index uses mins `[0,25,50,75,95]` → 0..4; notoriety tier is 0/1/2/3 at 75/85/95. A staffed, funded quality-3+ girl never reaches this branch (step 2). A funded attending keeper of quality 1 at notoriety 85 is below the required 2 → authority outburst; quality 2 at 85 meets the bar → no outburst but **no** drain/suppression (not full-time); quality 1 at notoriety 75–84 meets the required 1 and copes. `madchenKeeperFailing(campaign, heirOrId)` returns `false` for a non-enrolled girl.
5. **One outburst.** `resolvedTier`: if tier 3 and she is the only heir in the household → tier 2 (authority figure), since there is no sibling to assault; otherwise the tier as computed. Deterministic roll: `opts.roll` (clamped 0..0.999999) when injected, else FNV-1a unit hash of `` `${campaign.cycle}|${heirId}|${ordinal}|${deeds.length}|keeper-outburst` `` (`:349–358`, `:580–584`). One roll per girl chooses the victim and the sibling injury; a fixed `{roll}` makes probes reproducible.

### The three tiers and where the consequences land

| Tier | Victim | Writes | Proof in tests |
| --- | --- | --- | --- |
| citizen | a seeded citizen name (`CITIZEN_VICTIMS`, 6 entries), picked by the roll | `imperialSuspicion +8` (clamp 0–100); `recordDeed(next, 'torture', note)` → one new deed, briefing rewritten, `campaign.notoriety` recomputed by the existing deed engine | notoriety 75, roll 0 → "a fishmonger of the Subura", suspicion 12→20, deed kind `torture` with her name |
| authority | current held practice office title (`eugenicist`/`chemist`/`psychiatrist`/`executioner`/`libitinarius` while `campaign.currentOfficeId` is one of them), else a living foreign Regulator (`<regulatorName>, Regulator of <nation>`), fallback "a Regulator of the Watch" | `madchen.heat +12` (clamp 0–100); `campaign.dominance −6` (clamp 0–100) | notoriety 85, heat 4→16, dominance −6, no suspicion, no deed; Berserk 96 with notoriety 5 also authority; Berserk 96 + no sibling → authority and heat 0→12; with `advanceGlobalCycle` heat rises (12 − 8 = net +4) |
| sibling | a randomly chosen other heir in `dynasty.heirs` (enrolled or not) | `dynasty.fear +8` (0–100, lane B's shared field); `imperialSuspicion +6` (the stand-in for "−dynasty standing"); if roll < 0.5 and the sibling has fewer than `ARENA_WOUND_MAX_ACTIVE` (=2) active wounds → append `ArenaWound { woundId: 'black_eye', fighterKey: 'child:<siblingId>', fighterName, gainedCycle: cycle, healOnCycle: cycle + 2 }` | notoriety 95 roll 0.1 → fear 4→12, suspicion 20→26, one `black_eye` on `child:heir_sibling` healing at cycle+2, affinity untouched; roll 0.6 → same fear/suspicion, no wound; Berserk 99 with a sibling reaches this tier; no sibling → authority |

Ledger-mapping rationale (each forced by what exists on the campaign):

- **"dynasty fear"** is exactly lane B's `dynasty.fear?: number` (0–100, legacy 0) per the lead's message; this lane creates no competing field and does not touch `propagandaBelief.fear`.
- **"−stability"** is `campaign.dominance` (0–100%), the same axis lane B's reprisal raid uses (`MADCHEN_RAID_DOMINANCE_LOSS = 6` in `madchenHell.ts`). There is no `imperium` nation in `INITIAL_NATIONS`; writing a foreign nation's stability instead would have been fictional. `KeeperOutburst.stabilityDelta = −6` reports it.
- **"−dynasty standing"** has no campaign field. It is carried on `imperialSuspicion` (+6) — the throne's standing read of the house — and flagged here as a proxy for Wave 2.
- The citizen deed reuses the existing `DeedKind 'torture'` (no new deed kind, no deed for the other tiers); `recordDeed` overwrites `markusBriefing`, then the step appends every outburst `line` to the briefing so the register survives.
- No sibling is ever removed or killed; `affinity` is left at its value. "Possible sibling injury" is the `black_eye` arena wound only (respects the wound cap; `healOnCycle` from `getArenaWound`).

### Cycle-step wiring (surgical)

- `src/game/strategyEngine.ts:91` adds `import { stepMadchenKeeper } from './madchenKeeper';` after the existing madchenOperations import.
- `src/game/strategyEngine.ts:4796` adds `const withKeeper = stepMadchenKeeper(cycled);` and the existing tail becomes `...stepMarkusLedger(withKeeper)...` — nothing else in `advanceGlobalCycle` was edited. The lead will splice `stepMadchenHell` beside this call at integration.
- Order consequence: the keeper settles **before** `decayMadchenHeat` (−8 heat) and before `evaluateSuspicion`. A Berserk girl with a failing/no keeper therefore raises heat by +12 and nets **+4 heat** through a cycle (`madchenKeeper.test.ts` case 16 asserts this through the real `advanceGlobalCycle`). The lead confirmed this is correct per E6; lane B isolated the pre-existing pure heat-decay test in `madchenOperations.test.ts` to a sub-Berserk fixture, and that suite now passes (18/18).
- `advanceGlobalCycle` registration: keeper cost 26 is charged once; the funded quality-3 girl drains 50 → 40, `keeper.cycles` 0 → 1, `dinarii` is exactly 26 below the identical no-keeper control, with no outburst, no deed, unchanged dynasty fear.
- Calling `runMadchenKeeperStep` twice in one cycle would charge twice (no idempotence latch); the pipeline calls it once. Noted in Wave-2.

### Asylum board

- `asylumWardBoard(campaign)` keeps `count`, `lines`, `emptyLine` byte-identical to Wave 82 and adds `keeperLines: AsylumWardKeeperLine[]` + `keeperCount`. It lists **every enrolled Mädchen in heir order** (graduated or not; independent of asylum inmates), each `{ id, name, detail, standing, quality, cycles, staffed }`.
- `detail = madchenKeeperLine(campaign, heir)` → `keeper: <standing label> · quality n/5 · n cycle(s) · n DA/cycle`; a girl with no keeper record prints `keeper: No keeper assigned`. The plural is `cycle` for 1 and `cycles` otherwise. A staffed quality-3 keeper whose stipend the purse cannot cover reads `Keeper unfunded` (state over staffed) — `madchenKeeperStanding` precedence: none → lapsed → unfunded → full_time (`quality ≥3`) → attending.
- Shared wording lives in `officePractices.ts` (`KEEPER_STATE_LABELS`, `keeperStandingOf`, `keeperStandingLabel`) next to `PSYCH_STATE_LABELS`, so the ward and any future card cannot drift.
- The 3D world view (`ImperiumWorld3DView.tsx`, out of this lane's scope) does not yet render `keeperLines`; see Wave-2.

### Tests and verification

Commands run from the workspace root, final state:

| Command | Exit | Result |
| --- | --- | --- |
| `npm run lint` | 0 | clean (`tsc --noEmit`) |
| `./node_modules/.bin/tsx --test src/game/madchenKeeper.test.ts` | 0 | **16 / 16** cases pass (1 runner, 0 fail) |
| `./node_modules/.bin/tsx --test src/game/asylumWard.test.ts` | 0 | **7 / 7** cases pass (4 prior + 3 new; 1 runner, 0 fail) |
| `./node_modules/.bin/tsx --test src/game/madchenKeeper.test.ts src/game/asylumWard.test.ts` | 0 | **2 / 2** files, 23 cases pass |
| `npm test` (snapshot `/tmp/w103-keeper-full-test.log`) | 1 | **265 tests, 260 pass, 5 fail** — all 5 unrelated to E6 |

- The focused keeper cases cover: tolerant normalization; cost table, clamping and refusal; funded full-time charge/drain/cycles; suppression at Berserk + notoriety 80; below-gate no-op; citizen tier (suspicion + deed); authority tier (heat + dominance, plus Berserk 95–98); sibling tier low roll (fear + standing + wound) and high roll (no wound); quality-below-required failing vs quality-2 coping; underfunded full-time keeper fails without drain or charge; drain clamp at 0 and suppression at notoriety 99; independent processing of two enrolled girls (one outburst each, non-enrolled untouched); standing/label/line helpers; the `advanceGlobalCycle` control probe; and the explicit tier-resolution case requested by the lead (Berserk + no sibling → authority → heat rises; Berserk 99 with a sibling → sibling tier; notoriety 75/85/95 → citizen/authority/sibling).
- `asylumWard.test.ts` appends 3 cases: full-time keeper line (`keeper: Full-time psychiatrist … quality 3/5 · 2 cycles · 26 DA/cycle`), only enrolled Mädchen listed with missing keeper read as none (inmate roll untouched), unfunded staffed keeper reads unfunded with its 40 DA/cycle cost.
- Full-suite snapshot failures (unrelated): `assetProvenance.test.ts` 1/7 (asset manifest), `livingCast.test.ts` 1/9 (`/models/rigged/guenevera_bare_rigged.glb` missing), `verdictClips.test.ts` 1/10 (same missing GLB), `skinnedCastAnimation.test.ts` 1/7 (ancilla GLB skinned-mesh count 2 ≠ 1), `progressionGuide.test.ts` 1/9 (blocked-rung count 3 ≠ 1, a peer/UI fixture). Every madchen/asylum/strategy suite passed in that run: madchenKeeper 16, asylumWard 7, madchenHell 7, madchenOperations 18, madchenEngine 9, madchenTraining 12, madchenBloodRites 8, madchenYardStory 4, strategyEngine 31.
- `node scripts/consolidate-tests.mjs --count src/game/madchenKeeper.test.ts src/game/asylumWard.test.ts --json`: madchenKeeper `assertCallsRaw 220`, `assertCallsLexical 220`; asylumWard `assertCallsRaw 39`, `assertCallsLexical 39`.

### Manifest hand-off (manifest not edited by this lane)

`scripts/test-parity-manifest.json` is lead-only and remains untouched. Rows the lead must add/refresh:

- **Add** `src/game/madchenKeeper.test.ts`: `assertCallsRaw: 220`, `assertCallsLexical: 220`, `logicalCaseCount: 16`, `registeredCaseCount: 16` (baseline convention; live registered runner = 1), `caseNames` in file order:
  1. `E6 — keeper normalization is tolerant of legacy saves and corrupted values`
  2. `E6 — the stipend is quality-scaled and assignment clamps, refuses non-enrolled girls`
  3. `E6 — a funded full-time keeper is paid 26 DA, counts the cycle and drains bloodlust by 10`
  4. `E6 — a full-time keeper suppresses the roll even at Berserk bloodlust and notoriety 80`
  5. `E6 — below the gate a failing keeper loses no outburst (bloodlust 94, notoriety 74)`
  6. `E6 — citizen tier at notoriety 75: a random citizen attacked, suspicion +8, a deed recorded`
  7. `E6 — authority tier at notoriety 85 (or Berserk 95–98): heat +12 and stability −6`
  8. `E6 — sibling tier at notoriety 95: dynasty fear +8, standing −6 and a possible wound on a low roll`
  9. `E6 — sibling tier on a high roll: same fear and standing cost, no wound`
  10. `E6 — an attending keeper fails when her bloodlust tier index outstrips his quality; quality 2 copes at 85`
  11. `E6 — an underfunded full-time keeper neither drains nor suppresses and the outburst fires`
  12. `E6 — bloodlust drain clamps at zero and a full-time keeper suppresses even a notorious Berserk girl`
  13. `E6 — two enrolled girls are settled independently, at most one outburst each`
  14. `E6 — keeper standing, labels, failing and the ward line`
  15. `E6 — the cycle step settles the keeper last: stipend, cycles and −10 bloodlust hold through advanceGlobalCycle`
  16. `E6 — tier resolution: Berserk with no sibling present falls on an authority figure and raises heat`
- **Change** `src/game/asylumWard.test.ts`: raw 13 → **39**, lexical 13 → **39**, logical 4 → **7**, registered 4 → **7**; keep the first four `caseNames` and append `Wave 103 (E6) — an enrolled Mädchen prints her full-time keeper line on the ward board`, `Wave 103 (E6) — the keeper roll lists only enrolled Mädchen and reads a missing keeper as none`, `Wave 103 (E6) — an unfunded keeper post reads unfunded rather than full-time`.
- **Baseline totals** from the manifest's `baseline` (`files 262, registeredCases 2647, logicalCases 2708, assertCallsRaw/Lexical 26059`): files → 263, raw/lexical → 26305 (+220 +26), logical → 2727 (+16 +3), registered → 2666 under the same +19 convention (other files' drift in the same wave is the lead's to fold in). At snapshot `node scripts/test-parity.mjs` still reports PARITY FAILED for the unrefreshed peer rows (madchenEngine, madchenOperations, warProfessionEngine) plus this new/changed pair — expected until the lead refreshes it.

## Wave-2 task

- **Render the keeper on the ward.** `ImperiumWorld3DView.tsx` (not this lane's scope) should print `board.keeperLines` under the asylum board with a stable test id and show emptiness only when `keeperCount === 0`; add a staffing control (quality picker 0–5 with `keeperCycleCost` and full-time threshold 3 explained) calling `staffMadchenKeeper` / `dismissMadchenKeeper`, and show `madchenKeeperStanding` labels from `KEEPER_STATE_LABELS`.
- **A first-class standing field.** Replace the `imperialSuspicion` proxy for "−dynasty standing" with an explicit `dynasty.standing` (or the product-agreed ledger), and re-point the sibling tier; keep the `dynasty.fear` write as is.
- **Idempotence.** The step has no per-cycle latch; if any caller can run it outside `advanceGlobalCycle` (e.g. a preview/probe that also advances), add a `madchen.lastKeeperCycle` latitude or fold it into the lead's single settlement call. Do not double-charge the stipend.
- **Save normalizer + tolerances.** Call `normalizeMadchenKeeper` from the save-load normalizer so repaired saves never carry out-of-range quality/cycles; legacy saves already read safely.
- **Lane C gate.** The familicide gate ("Mädchen Berserk AND keeper failing") should import `madchenKeeperFailing` / `keeperFailing` from `./madchenKeeper` rather than re-deriving it; `madchenKeeperSuppressing` is the suppression predicate.
- **Docs are gameplay.** Update `docs/gameplay-complete-guide.md` and the `DOCUMENTATION.md` completeness row with the keeper post (cost table, quality-3 full-time threshold, gate thresholds, three tiers, ward line); this lane did not edit guides (out of scope).
- **Citizen deed kind.** Decide whether a keeper-failure citizen attack should keep reusing `DeedKind 'torture'` or get its own deed definition so `campaign.notoriety` from `recordDeed` reflects the right weight; this lane reuses the existing kind to avoid a new `DeedKind` outside its scope.
- **Parity + docs follow-up.** Lead refreshes `scripts/test-parity-manifest.json` with the rows above and re-runs `npm run test:parity`; the five unrelated full-suite red suites (four cast-GLB asset fixtures, one blocked-rung UI count) belong to their asset/UI owners.

## Confidence

**High** on the engine semantics. Every threshold is a pure function asserted at and beside its boundary: gate `(94, 74)` vs `(0, 75)` vs `(95, 0)` vs `(99, 0)`; notoriety 75/85/95; required quality vs staffed quality 1/2/3; cost table 0–5 and clamping; drain floor at 0; suppression at notoriety 99; the sibling injury roll on both sides of 0.5; unfunded and below-tier failing; and a real `advanceGlobalCycle` control diff (`dinarii −26`, bloodlust −10, cycles +1, no deed/fear). The three effects land on existing, observable ledgers (`imperialSuspicion`, `dominance`, `dynasty.fear`, `madchen.heat`, `deeds`, `arenaWounds`).

**High** on save compatibility and scope discipline: `madchen.keeper` is optional, only tolerant readers were added, no peer field was renamed or removed, and no forbidden file (madchenOperations.ts, madchenTraining.ts, spectacleInterventions.ts, CombatArena3D.tsx, madchenOperations.test.ts, manifest) was edited by this lane.

**Medium-high** on integration completeness. The keeper step is live in the cycle pipeline and the data is live on the asylum board, but no UI renders `keeperLines` yet and no in-game control calls the assignment helpers; the "−dynasty standing" and "−stability" mappings are deliberate proxies to existing ledgers (`imperialSuspicion`, `dominance`) documented above for the lead to confirm. The full suite is not claimed green: 260/265 at snapshot, with the 5 failures listed and unrelated; parity remains the lead's refresh. The shared worktree moved under lanes B/C/lead during verification, so `strategyEngine.ts` and `types.ts` line numbers are point-in-time.

**Footer:** this lane wrote only `src/game/madchenKeeper.ts`, `src/game/madchenKeeper.test.ts`, `src/game/asylumWard.ts`, `src/game/asylumWard.test.ts`, its edits to `src/game/officePractices.ts` (keeper labels), `src/game/types.ts` (`MadchenKeeper` + `madchen.keeper?`), `src/game/strategyEngine.ts` (import + `withKeeper` hunk), and this report. `scripts/test-parity-manifest.json`, `madchenOperations.ts`, `madchenOperations.test.ts`, `madchenTraining.ts`, `spectacleInterventions.ts`, `CombatArena3D.tsx`, `ImperiumWorld3DView.tsx` and all peer files were read-only for this lane. No commit; no peer work reverted.
