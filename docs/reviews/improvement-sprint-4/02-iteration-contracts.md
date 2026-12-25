# 02 — Iteration 4 contracts: accepted findings, UI/docs obligations, verification

> **Task:** t2 · **Author:** architect · **Attempt:** 21d8100d-6426-443e-a270-4bbd547fd569 · **Date:** 2026-12-23, 21:17–21:40 CET
> **Baseline:** `HEAD = ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (`ba28d8e feat: add asylum systems, madchen operations, and expand combat arena features`). At contract time (21:35 CET) `git status --short` had **49 entries** (45 modified tracked files incl. 9 screenshots + 4 untracked) — **another stream is actively editing the tree while this contract was written** (44 entries at 21:17, 47 at 21:30, 49 at 21:36; `src/components/CivicRolePanel.tsx`, `src/game/civicRoleEngine.ts/.test.ts` appeared mid-read). No file was edited or reverted by t2; the only write is this document.
> **Test count at contract time:** `npm test` → **2376 pass / 0 fail / 0 cancelled / 0 skipped**, exit 0, 27.1 s (run on this working tree, 21:26 CET).
> **Inputs actually read:** `docs/reviews/improvement-sprint-4/01-rf-revalidation.md` (282 lines; t1 verdict: RF-1..RF-7 all STILL PRESENT), `CLAUDE.md`, and the current source of every anchor named below (re-read in the working tree, not copied from t1). **`docs/reviews/improvement-sprint-3/01-red-team-audit.md` and `02-iteration-contracts.md` do not exist in this checkout** (`docs/reviews/` contains only `improvement-sprint-4/`); the contract therefore follows the structure in the t2 brief and never cites those files.
> **Working-tree snapshot (sha256 prefix · lines):** `strategyEngine.ts f12fa5a1fd35 · 4567` · `arenaTraining.ts 7c58beb25b2c · 219` · `raceEngine.ts bf94d1414869 · 2012` · `saveSystem.ts 45eebfc3d6b8 · 1987` · `arenaFallen.ts 74950c9aa797 · 197` · `arenaHonour.ts 20a6d5ab0363 · 405` · `arenaGear.ts dcf493a068f5 · 599` · `combatEngine.ts 091d739b146c · 3401` · `doctrine/arena-breeding-gambling.md baf08439838e · 887` · `docParityRegistry.ts 77b6ddb3d81f · 3063` · `docs.test.ts d1ed8a924948 · 356` · `DOCUMENTATION.md 5e330fbb14e1 · 263`.
> **Anchor rule for every implementer:** line numbers are anchors at contract time, not addresses. The tree is moving; re-read the named function (search its name) immediately before editing, and never hand-edit by line number alone.

---

## 0. Bottom line

| Finding | Severity | Decision | Effort | UI | One-line contract |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **RF-3** Ludi Cursus hazard deaths are cosmetic | P1 | **ACCEPT** | S | No | `resolveRace` removes every `hazardDead` from the household via `removeRacerEntity` and returns the settled roster. |
| **RF-1** Regular Gladiator Games fall is carved on the Wall but stays on the roster | P1 | **ACCEPT** | S–M | No | `applyArenaOutcomePost` removes every `survived === false` house fighter via a new idempotent `removeFallenHouseFighter` before `applyArenaWounds`. |
| **RF-2** Training Yard 64-key eviction re-opens the per-cycle lock | P1 | **ACCEPT** | S–M | No | `trainArenaFighter` never evicts a living fighter's marker; `normalizeArenaTraining(value, campaign)` drops unowned keys and keeps every living marker. |
| RF-4 Arena normalizer caps below production | P2 | Deferred | — | — | Four-normalizer cap/pruning policy is M and only its training member is needed for RF-2. |
| RF-5 Release-on-fall covers only arena falls | P2 | Deferred | — | — | Needs a roster-wide purge at many exit points **plus** a Roll of Honour UI predicate; RF-3 widens its input set, not its scope. |
| RF-6 Rolled-off dead fighters re-advertise a live boon | P2 | Deferred | — | — | Roll of Honour fallen predicate is a UI change whose form depends on RF-1/RF-5 removal semantics. |
| RF-7 Legacy `ally:bout_*` rows survive normalization | P2 | Deferred | — | — | Independent legacy-save hygiene (S) — no capacity this iteration; nothing accepted depends on it. |

**Three findings accepted (all P1, all S or S–M, all STILL PRESENT in t1's re-validation).** None needs a new screen, subsystem, save field or UI change → **t4 (UI) is a documented no-op** (§3). Nothing is closed as already-fixed.

---

## 1. Accepted findings

### RF-3 · P1 · Ludi Cursus hazard deaths are eulogised but never leave the roster (the Cursus Championship amplifies it)

**State.** STILL PRESENT (t1 §RF-3, re-probed on this tree). Anchors re-read: `src/game/raceEngine.ts:955-976` (`removeRacerEntity`; `rival:` no-op at `:958`; beast/child/spouse/slave branches at `:960-975`), `:1068-1075` (`interveneInRace` `decapitate` — the only caller, at `:1073`), `:1588-1591` (`target.alive = false; casualtyOrder.push(target.key)`), `:1709-1728` (`nextRaceCareers` records every non-rival entrant), `:1753-1959` (Cursus Championship settlement), `:1961-1965` (`hazardDeaths` + eulogies), `:1994-2008` (returned state spreads the original `campaign`), `:310-325` (`listRaceEntrants`), `:708-743` (`nominateCursusChampion`), `:803-820` (`startRace` champion guard).

**Defect and player-visible effect.** When a hazard reaches `killsAt`, the racer is marked `alive = false`, eulogised and (in the Championship) gets place 0 — but the returned campaign spreads the untouched `campaign`. A hellhound-killed slave or beast stays in `slaves`/`pets` (and as `activeSlaveId`/`activePetId`), is still offered by `listRaceEntrants`, can be entered in the next race, and — in the Cursus Championship — the eulogised house champion keeps carrying the colours into Round 2 while `nominateCursusChampion` refuses a successor with "…can still run. The house does not change horses mid-Cursus." The race eulogy says the racer is dead; the roster says it is alive.

**Exact fix (`src/game/raceEngine.ts` only).**

1. Widen `removeRacerEntity` with one optional third parameter; **when it is omitted the existing behaviour and every existing cause string must stay byte-identical** (the `decapitate` call at `:1073` passes no third argument):

```ts
function removeRacerEntity(campaign: CampaignState, entrant: RaceEntrant, cause?: string): CampaignState {
  if (entrant.key.startsWith('rival:')) return campaign;
  if (entrant.kind === 'beast' || entrant.kind === 'hybrid') {
    const withoutBeast = {
      ...campaign,
      pets: campaign.pets.filter((p) => p.id !== entrant.id),
      ...(campaign.activePetId === entrant.id ? { activePetId: null } : {}),
    };
    return recordRemains(withoutBeast, {
      name: entrant.name,
      kind: 'other',
      cause: cause ?? 'decapitated at the Ludi Cursus',
      location: 'the circus track',
    });
  }
  if (entrant.kind === 'child') return consumeSentient(campaign, entrant.id, 'heir', cause ?? 'killed at the Ludi Cursus');
  if (entrant.kind === 'spouse') return consumeSentient(campaign, entrant.id, 'spouse', cause ?? 'killed at the Ludi Cursus');
  return consumeSentient(campaign, entrant.id, 'slave', cause ?? 'killed at the Ludi Cursus');
}
```

2. In `resolveRace`, **immediately after** the `hazardDeaths` const (`:1961-1964`), build the settled roster:

```ts
let settledRoster: CampaignState = campaign;
for (const hazardDead of hazardDeaths) {
  settledRoster = removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus');
}
```

3. In the returned object (`:1994-2008`) change **only** the first spread `...campaign,` → `...settledRoster,`. Leave every other field expression (`dinarii: campaign.dinarii + …`, `imperatorArenaFavor: clamp((campaign.imperatorArenaFavor ?? 0) + Math.round(imperatorScore / 10), -100, 200)`, `raceCareers: finalRaceCareers`, `lastRace: resolved`, …) **unchanged** — `docParityRegistry.test.ts:8464` pins several of these tokens, and `raceCareers` must be built from `entrants` **before** removal so the fatal race still counts.
4. Do **not** touch `HAZARD_DEFS`, the simulation loop, the `existingEulogies` filter, the `decapitate`/`familicide` intervention paths or the Cursus standings logic. Already-eulogised racers (decapitated/familicide) are excluded from `hazardDeaths` by the eulogy-name test, so there is no double removal and no duplicate `remains`. `rival:` entrants are skipped inside `removeRacerEntity` (unchanged).

**Tests that fail without the change** (`src/game/raceEngine.test.ts`; Cursus case in `src/game/cursusChampionship.test.ts` or `src/game/cursusRedTeam.test.ts`). Use independent fixtures:

- **(a) Hazard-killed slave.** Slave `slave_slow` with all stats `1` (entrant speed 24), cycle with the hellhound hazard: `startRace(campaign, 'slave:slave_slow', 10, true)` then `resolveRace(state, race)`. Assert: player entrant `alive === false`; `state.slaves` excludes `slave_slow`; `state.activeSlaveId !== 'slave_slow'` (null when it was the active slave); `listRaceEntrants(state)` offers no `slave:slave_slow`; `state.remains` adds **exactly one** record with `cause === 'killed by a hazard at the Ludi Cursus'`; an eulogy for the racer is present; `state.raceCareers['slave:slave_slow']` still exists with `races: 1`, `wins: 0`; a second `startRace(state, 'slave:slave_slow', …)` is refused.
- **(b) Hazard-killed pet.** Active tamed pet low enough to die: `state.pets` excludes the pet id, `state.activePetId === null` when it was active, exactly one remains record with kind `'other'`, cause `'killed by a hazard at the Ludi Cursus'`, location `'the circus track'`.
- **(c) Rival.** A hazard-killed `rival:` entrant leaves `pets`/`slaves`/`dynasty` untouched and adds no `remains`.
- **(d) Decapitation regression.** `interveneInRace(campaign, 'decapitate', targetKey)` on a beast still removes it once with the original cause `'decapitated at the Ludi Cursus'`; a later hazard on the same (already eulogised) entrant adds no second remains.
- **(e) Cursus Championship.** Proclaim, start Round 1 with the hellhound, resolve until the house champion is hazard-dead: after `resolveRace` the champion is out of the roster and out of `listRaceEntrants`; `startRace` for the dead champion for Round 2 is refused; `nominateCursusChampion(campaign, successorKey)` for a living roster racer returns `ok: true`. Do not assert any change to standings/points semantics (see follow-up).

**Follow-up recorded, not in scope.** A dead house champion's banked points remain in `standings` and only rival rows are replaced (`:1831-1851`); `nominateCursusChampion` adds the successor without deleting the dead champion's row, so the round-3 crown could still rank the dead ex-champion. Whether that is forfeit, vacate or transfer is a Cursus rule question for a later iteration — RF-3 fixes the roster defect only.

**Save compatibility.** No new or changed save field; no migration. Old saves keep working. A pre-fix save that still carries a hazard-dead racer in the roster is not retroactively repaired (it is repaired the next time that racer is hazard-killed/removed); `raceCareers` rows for dead racers stay by design (Hall of the Course).

**UI needed:** No. **Docs hand-off:** §4 D1 (Ludi Cursus hazard paragraph). **Effort:** S (≈15 LOC + tests). **Risk:** low–medium — intended behaviour change (the roster shrinks on a hazard death); existing tests that assumed the dead racer stays rostered must be corrected, not worked around; the `...settledRoster` spread must stay the first key of the returned object so `docParityRegistry.test.ts:8464` tokens survive.

**Residual after RF-3 (accepted, deferred to RF-4/RF-5).** A hazard-killed racer that had arena gear/wounds/a training marker exits the roster but its `arenaWeaponLoadouts`/`arenaWounds`/`arenaTraining` rows remain as orphan rows (they are invisible in the ledger and only count against RF-4's caps). RF-3 does not prune them.

---

### RF-1 · P1 · A retinue fall in a regular Gladiator Games card is carved on the Wall but never leaves the roster

**State.** STILL PRESENT (t1 §RF-1, re-probed on this tree). Anchors re-read: `src/game/combatEngine.ts:3315-3338` (`arenaFighters` built for player-side roster-backed units; `isLudusFighterKey` gate `:3327`; `ally:bout_` guard `:3330`; **`survived: unit.hp > 0` at `:3335`**; returned `:3393`) · `src/game/strategyEngine.ts:3494-3495` (`applyCombatOutcome = settleWarProfessionContracts(applyArenaOutcomePost(applyCombatOutcomeBase(campaign, outcome), outcome), outcome)`) · `:3574-3740` (`applyArenaOutcomePost`; `:3575` `isArena` gate) · `:3694-3714` (`settled`) · `:3718` `const withWounds = applyArenaWounds(settled, outcome);` · `:3720` `const withCareers = recordArenaCareers(withWounds, outcome);` · `:3722` `const withRivals = recordArenaRivals(withCareers, outcome);` · `:3724` `const withFallen = recordArenaFallen(withRivals, outcome);` · `:3761-3890` spectator branch (own roster fighter defeat branch runs `:3853-3890`: `pets.filter` + `activePetId` `:3867-3869`, `recordRemains` `:3872`, `consumeSentient` `:3876-3883`, `spouseState: null` `:3885`) · `:3991-4012` regular defeat branch and `:4103` regular victory branch (neither removes a fallen report) · `src/game/arenaFallen.ts:83-141` `pruneFallenFighterState`, `:151-187` `recordArenaFallen` (prunes gear/training/wounds only) · `src/game/arenaLedger.ts:56-62` · `src/game/arenaTraining.ts:76-103, 106-127` · `src/game/beastLabEngine.ts:323-…` `consumeSentient` · `src/game/undertakerEngine.ts:19-37` `recordRemains`.

**Defect and player-visible effect.** On a regular `gladiator_games` card (victory **or** defeat) `applyArenaOutcomePost` records the career, carves the name on the Wall, strips gear/wounds/training via `pruneFallenFighterState` — and stops. The fighter stays in `pets`/`slaves`/`dynasty` (and as `activePetId`/`activeSlaveId`). The Wall and the Roll-Call say fallen while the fighter is still roster: it fights the next card, keeps earning arena careers and XP, is offered (and accepts) a paid Training Yard session because its marker was just pruned, is still fieldable in the Ludi Cursus through `listRaceEntrants`, and its byname boon still enters `arenaBoonsForCombat` / crowd / spectacle / purse grading.

**Exact fix (`src/game/strategyEngine.ts` only; `combatEngine.ts` is not edited).**

1. Add one exported pure helper next to `applyArenaOutcomePost` (name and default cause are contractual):

```ts
/**
 * Iteration 4 (RF-1): a house fighter reported fallen on ANY arena card leaves the
 * roster and queues one body. Idempotent: a missing fighter returns the same
 * campaign reference and records nothing, so spectator cards (already removed by
 * applyCombatOutcomeBase) and repeated settlements never double-book remains.
 */
export function removeFallenHouseFighter(
  campaign: CampaignState,
  fighterKey: string,
  cause = 'slain on the sand'
): CampaignState
```

Branch table (parse `fighterKey` at its first `:` into `kind`/`id`; malformed or empty → return `campaign` unchanged):

| key | presence check (must be true or return the same `campaign`) | action |
| :--- | :--- | :--- |
| `beast:<id>` or `hybrid:<id>` | `campaign.pets` has a pet with `p.id === id` | `const without = { ...campaign, pets: campaign.pets.filter(p => p.id !== id), ...(campaign.activePetId === id ? { activePetId: null } : {}) }; return recordRemains(without, { name: pet.name || id, kind: 'other', cause });` |
| `slave:<id>` | `campaign.slaves` has a slave with `s.id === id` | `return consumeSentient(campaign, id, 'slave', cause);` (it clears `activeSlaveId` when equal and records one remains) |
| `child:<id>` | `campaign.dynasty.heirs` has an heir with `h.id === id` | `return consumeSentient(campaign, id, 'heir', cause);` |
| `spouse:<id>` | `campaign.dynasty?.spouseAgentId === id` | `return { ...consumeSentient(campaign, id, 'spouse', cause), spouseState: null };` |
| `ally:*`, `foe:*`, anything else | — | return `campaign` unchanged |

The presence check is load-bearing: `consumeSentient` records remains unconditionally when given a cause (`beastLabEngine.ts`), and `recordRemains` has no dedupe. A second call on an already-removed fighter must return the **same reference** and add no remains.

2. In `applyArenaOutcomePost`, replace the single line `const withWounds = applyArenaWounds(settled, outcome);` (`:3718`) with this exact block (variable name `withFallenRemoved` is contractual so the DOCS source-pin can match it), then leave the `withCareers` → `withRivals` → `withFallen` → `withDiplomacy` → `return recordArenaSeasonBout(...)` chain **byte-identical**:

```ts
  // Iteration 4 (RF-1): every house fighter reported fallen leaves the roster on
  // any arena card. Spectator cards already removed theirs in
  // applyCombatOutcomeBase; the presence check makes those calls no-ops.
  let withFallenRemoved: CampaignState = settled;
  for (const report of outcome.arenaFighters ?? []) {
    if (report && report.survived === false && typeof report.fighterKey === 'string') {
      withFallenRemoved = removeFallenHouseFighter(withFallenRemoved, report.fighterKey);
    }
  }
  const withWounds = applyArenaWounds(withFallenRemoved, outcome);
```

Order rationale: removal happens **before** `applyArenaWounds` and before `recordArenaCareers`/`recordArenaFallen`, so wounds are planned on the post-removal campaign, the career is still recorded from the outcome report (the fatal bout counts), and `recordArenaFallen` still reads the updated career to snapshot wins/bouts/byname including the last bout. `applyArenaOutcomePost` runs after `applyCombatOutcomeBase` (`:3495`), so for regular cards the fighter is still present when the helper runs; for spectator cards it is already gone and the helper no-ops (exactly one remains record).

Do **not** change the spectator branch, `combatEngine.ts` (`survived: unit.hp > 0` stays), `arenaHonour.ts` boons, `recordArenaFallen`, or the UI.

**Tests that fail without the change** — new `src/game/arenaRetinueDeath.test.ts`:

- **T1 regular victory, pet.** Initial campaign; active tamed pet `beast_molossian_hound`; `arenaCareers['beast:beast_molossian_hound'] = { wins: 5, bouts: 6, bestStreak: 2, currentStreak: 0, lastBoutCycle: <prev> }` (→ byname *the Crowd's Own*); a fitted `gladius` in `arenaWeaponLoadouts`; a training marker in `arenaTraining`; `cycle: 4`, ample `dinarii`. `const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, { spectator: false })`; set the pet unit (`pet_beast_molossian_hound`) `hp = 0`, every enemy unit `hp = 0`, `combat.phase = 'victory'`; `const outcome = buildCombatOutcome(combat)`; `const next = applyCombatOutcome(campaign, outcome)`. Assert:
  - `outcome.arenaFighters` contains `{ fighterKey: 'beast:beast_molossian_hound', survived: false }`;
  - `arenaFallenKeySet(next).has('beast:beast_molossian_hound')`; `next.arenaFallen[0]` has `wins: 5`, `bouts: 7`, `byname: "the Crowd's Own"`;
  - `next.pets` excludes the id; `next.activePetId === null`;
  - `arenaTrainingOptions(next)` excludes the key; `trainArenaFighter(next, key)` → `ok: false`, `state === next` (the yard no longer accepts a paid session for a walled fighter);
  - `arenaBoonSummaryForCombat` for a card fielding `pet_beast_molossian_hound` is the zero boon (no byname boon for the removed fighter);
  - `next.arenaWeaponLoadouts?.[key] === undefined`, `next.arenaTraining?.[key] === undefined`;
  - exactly **one** `remains` record for the pet's name, with `cause === 'slain on the sand'`.
- **T2 regular victory, slave.** Active slave `slave_<id>`, same pipeline with the slave unit at `hp = 0`: `next.slaves` excludes the id; `next.activeSlaveId !== id` (null when it was active); Wall contains `slave:<id>`; exactly one remains of kind `'slave'` with cause `'slain on the sand'`.
- **T3 regular defeat.** Build the outcome and apply with the house defeated (`victory: false`, e.g. the hero also at `hp = 0`): the same fallen report is removed — both the `:3991-4012` defeat branch and the `:4103` victory branch run through `applyArenaOutcomePost`.
- **T4 controls.** A living pet (`hp > 0`) on a regular card stays in `pets`, keeps `activePetId`, gets no Wall entry and no new remains. `removeFallenHouseFighter(campaign, 'beast:not_owned') === campaign`; `'ally:x'`/`'foe:1'`/`'garbage'` return the same reference.
- **T5 idempotence + spectator regression.** `const once = removeFallenHouseFighter(campaign, key); const twice = removeFallenHouseFighter(once, key);` → `twice === once` and exactly one remains. An own-fighter lethal spectacle defeat (the existing spectator fixture/tests in `arenaFallen.test.ts` / `strategyEngine.test.ts`, which must stay green) still removes the fighter once with exactly one remains — no duplicate from the new loop.

**Save compatibility.** No new state, no schema change. Old saves with a walled-but-rostered fighter are not retroactively repaired (out of scope); the next settlement or helper call is idempotent. `remains` gains the same one-record-per-death it already got on spectator cards.

**UI needed:** No (the Training Yard, Roll-Call, ledger and Cursus entrant lists are pure reads of the roster and update by themselves). **Docs hand-off:** §4 D2 (Wall of Names / Release on fall). **Effort:** S–M (≈30–40 LOC + new test file). **Risk:** medium-low — double remains on spectator cards is the main hazard (presence check + T5); intentionally changes what the roster holds after a regular-card fall; `docParityRegistry.test.ts:6929` pins the settlement chain source and is updated by DOCS in the same iteration.

---

### RF-2 · P1 · Training Yard 64-key eviction evicts a same-cycle marker, re-opening the per-cycle lock

**State.** STILL PRESENT (t1 §RF-2). Anchors re-read: `src/game/arenaTraining.ts:19-23` (`ARENA_TRAINING_XP = 40`, `ARENA_TRAINING_BASE_COST = 30`, `ARENA_TRAINING_LEVEL_COST = 10`, **`ARENA_TRAINING_LIMIT = 64`**, `ARENA_TRAINING_PER_CYCLE = 1`) · `:56-67` (`normalizeArenaTraining(value: unknown)` keeps the first 64 valid entries) · `:76-103` (`trainingCandidates`: active tamed beast, existing consort, heirs, living slaves) · `:106-127` (`arenaTrainingOptions`; `trainedThisCycle: last[fighterKey] === campaign.cycle` at `:123`) · `:168-178` (already-trained refusal) · `:194-204` (write path: `training` copied from `normalizeArenaTraining(campaign.arenaTraining)`, eviction of the oldest entry at `:201`, `training[fighterKey] = campaign.cycle` at `:204`) · `src/game/saveSystem.ts:394` (`type CampaignFieldNormalizer = (value: unknown, raw: CampaignState) => unknown`), `:1143` (`arenaTraining: (value) => normalizeArenaTraining(value)`), `:1352-1354` (registry calls every normalizer as `(cloned[key], cloned)`) · `:1140-1144` (other arena wrappers, untouched).

**Defect and player-visible effect.** With 65 living slaves + the active tamed pet = 66 trainable fighters, the first 64 sessions fill the map. The 65th paid session deletes the **oldest cycle**, which at that roster size is a marker written this very cycle; the evicted fighter becomes trainable again immediately, so every further paid session evicts another same-cycle marker and the "one session per fighter per cycle" lock dissolves into a round-robin: 66 initial sessions, then one extra paid session per fighter forever, at `30 + 10 × (level − 1)` DA for `+40 XP` each. Reload does not help: `normalizeArenaTraining` keeps only 64 entries. The guide's invariant "One session per fighter per cycle" is false at this roster size.

**Exact fix (`src/game/arenaTraining.ts` + one line of `src/game/saveSystem.ts`).**

1. Add an internal key set derived from the **same** candidate list the yard uses (so normalizer and UI can never disagree), and make `trainingCandidates` safe for raw saves (guard `pets`/`heirs`/`slaves`/`autonomousAgents` with `Array.isArray(...)` before iterating; a corrupt non-array roster reads as empty, never throws inside `normalizeCampaign`):

```ts
function trainingCandidateKeys(campaign: CampaignState): Set<string> {
  const keys = new Set<string>();
  for (const candidate of trainingCandidates(campaign)) {
    keys.add(arenaTrainingKey(candidate.kind, candidate.id));
  }
  return keys;
}
```

2. Change the normalizer signature (the second parameter is optional — **existing direct calls `normalizeArenaTraining(value)` keep their exact behaviour and their pinned 64-entry cap**):

```ts
export function normalizeArenaTraining(value: unknown, campaign?: CampaignState): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const owned = campaign ? trainingCandidateKeys(campaign) : null;
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!owned && Object.keys(out).length >= ARENA_TRAINING_LIMIT) break;
    if (!key) continue;
    const cycle = nonNegativeCycle(raw);
    if (cycle === null) continue;
    if (owned && !owned.has(key)) continue;
    out[key] = cycle;
  }
  return out;
}
```

Exact semantics: **without `campaign`** — today's validate-then-cap-at-64 (unchanged, keeps `ARENA_TRAINING_LIMIT = 64`, `arenaTraining.test.ts:225-250` and `docParityRegistry.test.ts:7878-7892, 8232-8242` green). **With `campaign`** — no length cap; keep every valid marker whose key is in `trainingCandidateKeys(campaign)` (active tamed beast, existing consort in `autonomousAgents`, heirs, slaves with `health > 0`); drop orphans (`slave:ghost`, `ally:*`, `foe:*`, an inactive/untamed beast, a dead slave).

3. `src/game/saveSystem.ts:1143` → `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw),`. Leave the other arena wrappers untouched (RF-4 deferred). Note the registry passes `cloned` (the raw, not-yet-normalized clone) — step 1's `Array.isArray` guards are what make that safe.

4. In `trainArenaFighter`, **delete the eviction block (`:194-204`) entirely** and write:

```ts
  const training: Record<string, number> = { ...normalizeArenaTraining(campaign.arenaTraining, campaign) };
  training[fighterKey] = campaign.cycle;
```

That is: the write path is roster-aware too — unowned/stale legacy markers are dropped (they can no longer occupy a slot), every living fighter's marker is kept regardless of its cycle, the trained fighter's marker is set to `campaign.cycle`, and **no marker of a currently offered fighter is ever evicted**. Because the roster-aware path has no length cap there is no "all entries are current-cycle" case to refuse: the already-trained refusal at `:168-178` (`${offer.name} has already trained this cycle.`, `state: campaign`, same reference) is and remains the only per-cycle lock. Cost/XP formulas (`30 + 10 × (level − 1)`, `+40 XP`), `ARENA_TRAINING_PER_CYCLE = 1`, the returned message and all other fields are unchanged.

**Tests that fail without the change** (`src/game/arenaTraining.test.ts`; **replace** the obsolete test at `:253-274` "trainArenaFighter at the 64-key cap evicts the oldest cycle…" — its synthetic 64-key map is no longer the contract):

- **(a) 66 trainable fighters.** Fixture: 65 living slaves (`health > 0`) + active tamed pet, `cycle: 3`, `dinarii: 1_000_000`, `combatXp: 0`. `arenaTrainingOptions(campaign).length === 66`. Loop `trainArenaFighter(state, option.fighterKey)` once for each option (recompute options from the evolving state or use the frozen key list): every call `ok: true`; after the loop `Object.keys(state.arenaTraining).length === 66`; `state.dinarii === 1_000_000 - 66 * 30` (998020); every option reports `trainedThisCycle === true`. Then `trainArenaFighter(state, firstKey)` → `ok: false`, `message` equals `${firstName} has already trained this cycle.`, `result.state === state`, `dinarii` unchanged; all 66 markers still present (no eviction).
- **(b) Roster-aware normalizer.** Map with 66 living keys (cycles 2 and 3) plus `slave:ghost`, `ally:x`, `foe:1`, `beast:<inactive pet>` and an empty key: `normalizeArenaTraining(map, campaign)` returns exactly the 66 living keys with their cycles; `normalizeCampaign({ ...campaign, arenaTraining: map })` keeps all 66; `normalizeArenaTraining(map)` **without** the campaign still returns 64 (existing cap tests at `:225-250` stay unchanged and green).
- **(c) Legacy stale markers cannot evict.** Campaign whose roster is the pet + one living slave, `arenaTraining` = 64 stale `slave:ghost*` keys at cycle 1 + the pet's current-cycle marker (cycle 3): `trainArenaFighter(campaign, 'slave:<living>')` → `ok: true`; the ghost keys are gone; the pet's marker is still present with value 3; the slave's marker is 3; the map has exactly 2 keys.
- **(d) Existing first-session / refusal tests** (already trained, short purse, unknown fighter, dead slave not offered, missing consort not offered) must remain green unchanged.

**Save compatibility.** No new or changed save field; `campaign.arenaTraining` stays `Record<string, number>` (key → last trained cycle). Old saves: markers for fighters the yard can no longer offer are dropped at load (they were never shown anyway), every living fighter's marker is kept regardless of count (a legacy 65+ marker map loses nothing), and a save written by the old build that was already evicted cannot be recovered (the evicted fighter legitimately reads as untrained once). `normalizeArenaTraining(value)` without a campaign is unchanged for legacy callers/tests.

**UI needed:** No. **Docs hand-off:** §4 D3 (Training Yard). **Effort:** S–M (≈20 LOC + tests + the one wrapper line). **Risk:** medium-low — the normalizer now reads the raw `cloned` campaign before its own roster fields are normalized (mitigated by `Array.isArray` guards in `trainingCandidates`, covered by a corrupt-roster test: pass `{ ...campaign, pets: {} as never }` to `normalizeCampaign` and assert no throw); removes the 64-cap from the write path for living markers (intended; bounded by roster size); two source pins in `docParityRegistry.test.ts` (settlement chain is RF-1, training wrapper at `:7926`) and the registry notes (`docParityRegistry.ts:2512`, `:2569`) must be updated by DOCS; `ARENA_TRAINING_LIMIT === 64` stays exported and pinned.

---

## 2. Deferred / rejected / closed findings — one line each

- **RF-4 (P2, M) — deferred.** The four-normalizer roster-aware pruning + cap raise (loadouts/careers/wounds/training) is an M policy change; RF-2 ships only the `arenaTraining` member of that family, and the loadout/wound/career caps are left as found.
- **RF-5 (P2, S–M, UI) — deferred.** Needs a roster-wide purge helper at many exit points *and* a Roll of Honour UI predicate; out of this iteration's UI-free contract. RF-3 adds one more exit (hazard deaths) that will feed it next time.
- **RF-6 (P2, S, UI) — deferred.** The Roll of Honour "fallen = on wall OR not owned" predicate is a components change whose exact form depends on RF-1/RF-5 removal semantics (and the `arenaLedger` benched-beast caveat).
- **RF-7 (P2, S, no UI) — deferred.** Legacy `ally:bout_*` loader purge + defensive reader skips is independent save hygiene; no capacity this iteration and no accepted fix depends on it.
- **Closed as already fixed:** none — t1 re-validated all seven as STILL PRESENT.

---

## 3. UI obligations — none; t4 is a documented no-op

None of the three accepted findings changes a component: the Training Yard, Roll of Honour, Roll-Call, ledger and entrant lists are pure reads of the roster/map state the engines now keep correct. **t4 must not edit `src/components/**` or `src/App.tsx`.**

t4's contract (write scope: **only** `docs/reviews/improvement-sprint-4/04-ui.md`) is:

1. Read the post-SYSTEMS `src/components/PolityView.tsx` Training Yard block (at contract time `:6925`, `const trainees = arenaTrainingOptions(campaign);`) and confirm it derives the trainees and the per-fighter `trainedThisCycle`/button-disabled state from `arenaTrainingOptions(campaign)` — no local copy, no local counter, no re-implementation of the cap/eviction. Confirm the Roll of Honour / Wall / Roll-Call render from `arenaLegendBoard`, `arenaFallenKeySet`, `arenaLedger` (no local roster cache).
2. Confirm no test id, label, gating rule, keyboard shortcut or stage gate (`polity_arena`, `magistrate`+) is affected and no new surface is needed: the legible consequence of RF-1 is that a fallen fighter simply stops being listed/trainable; of RF-2 that a trained fighter's button stays `Trained this cycle` at 65+ roster; of RF-3 that a hazard-killed racer stops being offered in the racing panel — all through the existing engine reads.
3. Record the checked anchors (file:line) and the sentence **"No UI change required — engine reads suffice"** in `04-ui.md`; if a genuine contradiction with this contract is found, stop and report to the captain instead of editing components.

No UI obligation for RF-1/RF-2/RF-3 = **yes/no: no / no / no**.

---

## 4. DOCS obligations (owner: DOCS task, after SYSTEMS + UI)

Each accepted finding is documented **once**, in its canonical guide `doctrine/arena-breeding-gambling.md`, with the exact values below. Append/extend; do **not** rewrite the phrases already pinned as `includes` by `docParityRegistry.ts` (the Training Yard row pins e.g. `**One session per fighter per cycle.** \`campaign.arenaTraining\` maps a fighter key`, `Refusals (already trained, short purse, unknown fighter) return the campaign untouched`, `\`campaign.arenaTraining?: Record<string, number>\` is optional and normalized by \`normalizeArenaTraining\``; the Wall row pins `A fresh fall releases the fighter's gear, wounds and training marker after the Wall snapshot.`). Keep those substrings intact and add the new sentences around them.

### D1 — RF-3 → `doctrine/arena-breeding-gambling.md` §VII Ludi Cursus (hazard/eulogy paragraph at `:781`, hazards `:788-806`, Championship §4 `:807`)

Add, once (e.g. at the end of the §3 hazards paragraph or a short `**Hazard deaths leave the roster (Iteration 4).**` paragraph after it):

> In `resolveRace`, every hazard death — an entrant with `alive === false` and no existing eulogy — is removed from the household by `removeRacerEntity(settled, entrant, 'killed by a hazard at the Ludi Cursus')`: a beast leaves `pets` (and `activePetId` is cleared when it was the active companion) and queues one Libitinarius `remains` record (kind `'other'`, location `'the circus track'`); a slave/heir/spouse goes through `consumeSentient` with the same cause; a foreign `rival:` entrant is untouched and leaves no record. The eulogy is still written, the fatal race still counts in `raceCareers` (`races: 1`, `wins: 0`), and the decapitation/familicide intervention wording and causes are unchanged. A hazard-killed Cursus house champion therefore leaves the roster: `startRace` refuses them in the next round and `nominateCursusChampion` accepts a living successor. (Standings/points of a dead ex-champion are unchanged by this fix.)

### D2 — RF-1 → `doctrine/arena-breeding-gambling.md` §The Wall of Names (`:477-483`) and §Release on fall (`:499`)

Add, once (e.g. right after the Wall of Names first paragraph and/or after "Release on fall"):

> **Fallen means off the roster (Iteration 4).** In `applyArenaOutcomePost`, before `applyArenaWounds`, every `outcome.arenaFighters` report with `survived === false` on **any** arena card (regular `gladiator_games` victories and defeats as well as spectator cards) is passed to `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')`: `beast:<id>`/`hybrid:<id>` → the pet is filtered out of `pets`, `activePetId` cleared when equal, one `recordRemains` with kind `'other'`; `slave:<id>` → `consumeSentient(…, 'slave', cause)` (clears `activeSlaveId` when equal); `child:<id>` → `consumeSentient(…, 'heir', cause)`; `spouse:<id>` → `consumeSentient(…, 'spouse', cause)` with `spouseState: null`. A fighter no longer present is a no-op returning the same campaign (so spectator cards, which already removed theirs in `applyCombatOutcomeBase`, never record a second body, and a repeat settlement changes nothing); `ally:*`/`foe:*` keys are ignored. The career is still recorded from the report (the fatal bout counts) and the Wall snapshot keeps its last-bout wins/bouts/byname; gear, training marker and wounds are pruned as before; after the settlement the fighter is no longer offered by the Training Yard, the Roll-Call or `listRaceEntrants`.

### D3 — RF-2 → `doctrine/arena-breeding-gambling.md` §The Training Yard (`:468-475`)

Edit the "One session per fighter per cycle" bullet / "Save" bullet (keeping the pinned substrings above) to state exactly:

> `trainArenaFighter` never evicts another offered fighter's marker — the `64`-key eviction is gone. On load, `normalizeArenaTraining(value, campaign)` (wired at `saveSystem.ts`, which forwards the cloned campaign) keeps every valid marker whose key is a fighter the yard can currently offer (active tamed beast, existing consort, heirs, living slaves) with **no length cap**, and drops markers for keys it can no longer offer (`slave:ghost`, `ally:*`, an inactive or dead fighter). The bare `normalizeArenaTraining(value)` call without a campaign keeps its legacy validate-then-cap-at-`64` behaviour and `ARENA_TRAINING_LIMIT = 64` is still exported. The write path uses the same roster-aware filter, so an unowned legacy marker can never take a slot and no living fighter's marker is ever dropped; the only per-cycle refusal remains `${name} has already trained this cycle.` with the campaign untouched. Cost `30 DA` at Level 1 + `10 DA` per level, `+40 XP` per session, one session per fighter per cycle — now true at any roster size.

### D4 — close the deferred Iteration 3 parity row (canonical route matching + 512 cap)

The doc text already exists in `doctrine/ai-architecture-multi-llm-and-testing.md:25`; the parity registry row and its test did not follow.

1. `src/game/docParityRegistry.ts` — extend the existing row `id: 'http-admission-limits'` (`:193-205`, `doc: 'doctrine/ai-architecture-multi-llm-and-testing.md'`, `owner: 'src/game/httpRateLimit.ts'`): append to `includes` literal substrings that exist in the doc, e.g. `'canonicalises the path before the exact lookup'`, `'case-insensitive, with an optional trailing slash and any query or fragment stripped'`, `'hard-capped at **512** tracked addresses'`; extend `note` to: tier matching canonicalises the path (case-insensitive, optional trailing slash, query/fragment stripped, duplicate slashes collapsed, trailing slashes removed) before the exact `LLM_ROUTES` lookup — Express routes the canonical spellings and the limiter charges the LLM tier for every spelling that canonicalises to one of the 18 paid routes; the bucket map is hard-capped at `MAX_TRACKED_KEYS = 512` (idle sweep first, then least-recently-seen, ties lexicographic), keyed by the real peer address with `trust proxy` never enabled.
2. `src/game/docParityRegistry.test.ts` — import `MAX_TRACKED_KEYS`, `RATE_LIMIT_IDLE_MS`, `canonicalRoutePath`, `isLlmRoute`, `createTokenBucket` from `./httpRateLimit` and extend the `'http-admission-limits'` case (`:615-627`) with: `assert.equal(MAX_TRACKED_KEYS, 512)`; `isLlmRoute` true for `/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`, `/api//chat` (defence-in-depth duplicate slash) and false for `/api/docs`, `/api/llm-config`, `/api/chatty`; `canonicalRoutePath('/API/CHAT/?x=1#f') === '/api/chat'`; a fake-clock `createTokenBucket` run that fills 512 distinct keys at `t = 0` (`size() === 512`), admits a 513th without exceeding 512, evicts the least-recently-seen (ties by ascending key), never evicts an existing key that just made a request, and reuses freed slots after `RATE_LIMIT_IDLE_MS + 1 ms`. (This is the "canonical route matching + 512 cap" half of the deferred row.)
3. `src/game/docParityRegistry.test.ts` — **update the two source pins that the accepted fixes move** (they are parity-test ownership, not SYSTEMS):
   - `:6929` settlement-chain regex → expect the RF-1 block: `let withFallenRemoved: CampaignState = settled;` … `const withWounds = applyArenaWounds(withFallenRemoved, outcome);` … then the unchanged `withCareers` → `withRivals` → `withFallen` → `withDiplomacy` chain (keep the same bounded-gap style).
   - `:7926` → `/arenaTraining: \(value, raw\) => normalizeArenaTraining\(value, raw\)/` (the RF-2 wrapper).
   - Update the registry notes that still describe the old behaviour: `docParityRegistry.ts:2512` (Training Yard note "normalizeArenaTraining caps 64 … trainArenaFighter at the 64-key cap evicts the oldest cycle") and `:2569` (Roll-Call note, same sentence) → roster-aware filter, no cap for living markers, no eviction, bare call still caps 64. Do **not** change `ARENA_TRAINING_LIMIT === 64` assertions (`docParityRegistry.test.ts:7885, 8239`).
4. `src/game/docs.test.ts` — add one test asserting the Iteration 4 row exists: `DOCUMENTATION.md` contains `'Wave 86'` and, within that bullet, `'doctrine/arena-breeding-gambling.md'` and the three strings `'removeFallenHouseFighter'`, `'killed by a hazard at the Ludi Cursus'`, `'normalizeArenaTraining(value, campaign)'`. Keep the existing directory checks green (the new bullet only references existing guides; `docs/reviews/**` is not a guide and must not be added to the master directory).

### D5 — V-1 wording nuance (same guide as D4, `doctrine/ai-architecture-multi-llm-and-testing.md:25`)

The bullet currently says "Every other `/api/*` request — `/api/docs`, `/api/llm-config`, any unknown path — stays on the general tier", which over-claims: `/api//chat` or `/api/chat///` is an unknown path to Express (404) yet canonicalises to a paid route and is charged the LLM tier as defence in depth. Replace that clause with the precise rule, wiring the limiter's action to *matching/charging* and not to *routing* (Express routes):

> Every other `/api/*` request whose canonicalised path is **not** one of the 18 paid routes — `/api/docs`, `/api/llm-config`, or any unknown path that does not canonicalise to a paid route — stays on the general tier. A malformed spelling that canonicalises to a paid route (e.g. `/api//chat`, `/api/chat///`) is still charged the LLM tier as defence in depth even though Express itself would answer it 404: the limiter classifies and charges the canonicalised path, it does not route the request.

Then re-scan the two rate-limit paragraphs (`:25` and `:196`) for any wording that says the limiter "routes" a request; use "matches/classifies/charges". If after re-reading there is no such wording left, record "V-1 wording checked, no further edit" in the DOCS log. Do not change the `httpRateLimit.ts` code or any numeric value.

### D6 — `DOCUMENTATION.md` rows (HOT file — another stream also edited it)

- Insert **one** new bullet at the top of the Wave list, immediately before the current `- **Wave 85 — Wave 38: the sheet still names your traits …` (`:36`), titled `- **Wave 86 — Iteration 4: the arena tells the truth (RF-1, RF-2, RF-3 closed; …):**`. Content: the three exact rules above (fallen retinue removed by `removeFallenHouseFighter` on regular `gladiator_games` cards too; `trainArenaFighter` no longer evicts a living marker and `normalizeArenaTraining(value, campaign)` is roster-aware with the bare 64 cap kept; hazard deaths call `removeRacerEntity(..., 'killed by a hazard at the Ludi Cursus')` and the Cursus successor flow becomes reachable), the files touched, the focused test files, and a **Proof** clause with the counts measured when DOCS runs `npm test` (full suite, ≥ 2376 expected) plus lint/build/docs-parity results; end with `Guide: doctrine/arena-breeding-gambling.md.` and the deferred list (RF-4..RF-7).
- Update the Archive Band III row for `doctrine/arena-breeding-gambling.md` (`:154`) with one clause pointing to the new rules, and the `doctrine/ai-architecture-multi-llm-and-testing.md` row (`:177`) with "canonical route matching + 512-address cap parity closed".
- Do not touch any other stream's Wave rows; re-read `DOCUMENTATION.md` right before editing (its line numbers drift).

**DOCS log:** `docs/reviews/improvement-sprint-4/05-docs.md` — list each edit, the exact strings added/changed, the parity test run (`./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts src/game/artworkCatalog.test.ts src/game/artwork.test.ts`, expected all pass), and the V-1 check result.

---

## 5. Ownership map (disjoint) and sequencing

**Sequence: SYSTEMS → UI (no-op) → DOCS → verification → reviews → integration.** Each task writes only its scope, runs its focused tests, records its log, then stops; the next task is released by the scheduler. Never claim two tasks. `docs/reviews/improvement-sprint-4/` is split by filename, so every task's `outOfScope` excludes the other logs, never the whole `docs/` tree.

| Role | inScope (write) | outOfScope (do not write) |
| :--- | :--- | :--- |
| **SYSTEMS** | `src/game/strategyEngine.ts`, `src/game/arenaTraining.ts`, `src/game/saveSystem.ts` (line 1143 only), `src/game/raceEngine.ts`; tests `src/game/arenaRetinueDeath.test.ts` (new), `src/game/arenaTraining.test.ts`, `src/game/raceEngine.test.ts`, and only if a real failing assertion demands it `src/game/cursusChampionship.test.ts` / `src/game/cursusRedTeam.test.ts` / `src/game/strategyEngine.test.ts`; log `docs/reviews/improvement-sprint-4/03-systems.md` | `src/components/**`, `src/App.tsx`, `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts`, `src/game/docs.test.ts`, `docs/**` except `docs/reviews/improvement-sprint-4/03-systems.md`, `DOCUMENTATION.md`, `docs/plans/living-arena/**`, `server.ts`, `package.json`, `package-lock.json`, all files not listed in inScope (esp. `src/game/combatEngine.ts`, `src/game/types.ts`) |
| **UI** | log only: `docs/reviews/improvement-sprint-4/04-ui.md` (documented no-op, §3) | everything else, including `src/components/**`, `src/App.tsx`, `src/game/**`, `docs/**` except its log, `DOCUMENTATION.md`, `server.ts` |
| **DOCS** | `doctrine/arena-breeding-gambling.md`, `doctrine/ai-architecture-multi-llm-and-testing.md`, `DOCUMENTATION.md` (hot, append-only), `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts`, `src/game/docs.test.ts`; log `docs/reviews/improvement-sprint-4/05-docs.md` | `src/game/**` except the three parity files, `src/components/**`, `src/App.tsx`, `server.ts`, `docs/**` except the two named guides and its own log, `docs/plans/living-arena/**`, `package.json`, `package-lock.json`, all other logs |
| **Verification** | log `docs/reviews/improvement-sprint-4/06-verification.md` only (read-only over the tree) | every product file, `DOCUMENTATION.md`, all other logs |
| **Reviews / integration** | their own logs under `docs/reviews/improvement-sprint-4/` (e.g. `07-*.md`, `08-*.md`); integration is a tree audit + synthesis, no product edit | product files unless a review finding explicitly reopens a scoped repair task |

Notes:
- SYSTEMS edits `src/game/strategyEngine.ts`, which is **hot** (another stream already modified it). Restrict the edit to the anchored `applyArenaOutcomePost` region + the inserted helper; no reformat, no reorder, no touching unrelated functions or the spectator branch.
- DOCS edits `DOCUMENTATION.md`, which is **hot**. Insert the Wave 86 bullet before the current top Wave bullet after re-reading; never modify or reorder another stream's rows.
- Cold files at contract time (safe to edit in place): `arenaTraining.ts`, `arenaTraining.test.ts`, `saveSystem.ts`, `raceEngine.ts`, `raceEngine.test.ts`, `doctrine/arena-breeding-gambling.md`, `doctrine/ai-architecture-multi-llm-and-testing.md`, `docParityRegistry.ts`, `docParityRegistry.test.ts`, `docs.test.ts`.
- SYSTEMS must record red evidence per fix in `03-systems.md`: each new test failed against the pre-fix engine (restore-by-copy while testing, then restore the fix; do not commit/stash) with the failing assertion quoted, then passed after the fix. Also run the focused files and the full suite, and record the exact counts.
- DOCS must not start until SYSTEMS and UI have completed (the parity source pins and notes describe post-SYSTEMS source).
- Verification must not start until DOCS completes.

---

## 6. Non-goals and tree state

- **No new npm dependencies** (`package.json` / `package-lock.json` untouched); no tooling/config changes.
- **No commits, no `git add`, no stash, no checkout/reset, no branch operations.** `HEAD` stays `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` for the whole iteration; the iteration's diff lives in the working tree only. Never revert another stream's dirty files.
- **No save-breaking change:** no new required field, no schema/version bump, no changed save key; only load-time normalisation (`arenaTraining`) and roster/remains behaviour change. Old saves must load unchanged; the new normalizer keeps every living marker and drops only keys the yard could not offer anyway.
- **No unrelated refactor/formatting**, no broad rename, no touching `combatEngine.ts`, `arenaFallen.ts`, `arenaHonour.ts`, `arenaGear.ts`, `arenaWounds.ts`, `arenaLedger.ts`, `types.ts`, `PolityView.tsx`, `App.tsx`. No new screen, no new subsystem.
- **Satire stance preserved:** docs edits stay in the archive's in-world voice; the "Premise & Note on Satire" headers and tone are not altered; the game's dystopian satire is neither softened nor used as an excuse for real-world instructions.
- **Not in scope:** RF-4, RF-5, RF-6, RF-7; the Cursus banked-points/dead-champion rule; the orphan arena rows left by RF-3 (RF-5); any E2E spec or screenshot change; `docs/plans/living-arena/`; `server.ts`.
- **Tree state at contract time:** `HEAD = ba28d8e`; `npm test` 2376 pass / 0 fail; working tree **dirty and moving** by another stream (49 entries at 21:36 CET: `DOCUMENTATION.md`, `README.md`, `doctrine/civic-art-direction.md`, `docs/gamedev-team/LEARNINGS.md`, `doctrine/gameplay-complete-guide.md`, 9 screenshots, `src/App.tsx`, 7 `src/components/*.tsx`, ~20 `src/game/*.ts/.test.ts` incl. `strategyEngine.ts`, `combatEngine.ts`, `types.ts`, 2 `tests/e2e/*`, untracked `src/game/characterTraits.test.ts`, `madchenBloodRites.ts`, `madchenBloodRites.test.ts`, `docs/reviews/`). **Other streams must not be collided with:** write only the inScope files of your task, in hot files touch only your anchored hunk, re-read before every edit, and re-run your focused test after editing because the shared suite result can move under you. A downstream task that finds a named anchor moved must locate it by symbol and report the new line in its log.

---

## 7. Verification gates (verifier task; also run locally by SYSTEMS/DOCS as noted)

All commands from the repo root. Record exact exit codes and the last summary lines in `06-verification.md`.

1. **Lint:** `npm run lint` (`tsc --noEmit`) → exit 0.
2. **Unit tests:** `npm test` → exit 0; single summary line with `pass`/`fail`. Baseline at contract time: **2376 pass / 0 fail**. Final expected = 2376 + the new tests added by the iteration (RF-1 new file, RF-2 replaced + new cases, RF-3 cases, parity/docs tests); record the exact number and confirm `fail 0`. Focused first: `./node_modules/.bin/tsx --test src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts src/game/cursusChampionship.test.ts src/game/arenaFallen.test.ts src/game/strategyEngine.test.ts`, then the docs/parity files `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts src/game/artworkCatalog.test.ts src/game/artwork.test.ts`.
3. **Build:** `npm run build` → exit 0 (dist/ is generated output; do not commit or delete it; `npm run tidy` is not required).
4. **Targeted probes for each accepted finding — independent fixtures, not importing the new tests.** Re-run the t1-style probes (fresh files under `/tmp/i4/`, never committed) against the post-fix working tree and record the output lines:
   - RF-1: regular `gladiator_games` victory with `pet_beast_molossian_hound.hp = 0` → after `applyCombatOutcome`: `still in campaign.pets? false`, `activePetId null`, `in Training Yard? false`, `trainArenaFighter ok? false`, `arenaBoonSummaryForCombat {}`/zero, `remains` count for the pet `1`, wall entry `bouts 7 wins 5`.
   - RF-2: 65 living slaves + active tamed pet, `cycle: 3`, `dinarii 1_000_000`; train all 66 once → `training keys 66`, `dinarii 998020`; extra session for the first → `ok false` with `has already trained this cycle.`, dinarii unchanged; `normalizeCampaign` round-trip keeps 66; bare `normalizeArenaTraining(map)` still 64.
   - RF-3: slow slave + hellhound, `resolveRace` → `dead house entrants …`, `slave still in campaign.slaves? false`, `activeSlaveId null`, `listRaceEntrants offers? false`, `remains cause 'killed by a hazard at the Ludi Cursus'`, `raceCareers row still present`, Cursus: round 2 `startRace` refused and `nominateCursusChampion` succeeds for a living successor.
   - Also record the before/after proof from the SYSTEMS log (tests failed pre-fix) plus t1's `/tmp/rt4/*` reproduction as the "without the fix" baseline; the verifier's own probes are the independent "with the fix" check.
5. **E2E attempt:** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` — must be **attempted** and the outcome recorded (path/pass count or the exact failure/timeout text). No new E2E spec is required (no UI change); an environment/GPU/browser failure is recorded as such and does not fail the iteration by itself, a product assertion failure does.
6. **Tree audit:** `git rev-parse HEAD` still `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`; `git status --short` and `git diff --stat` show only inScope paths from §5 plus the new untracked test/log files — explicitly confirm `package.json`/`package-lock.json`/`server.ts`/`src/components/**`/`src/App.tsx` were not touched by the iteration (their pre-existing dirty state from the other stream is not ours; the verifier compares against the contract-time note and the SYSTEMS/DOCS logs, not against a clean tree); no `/tmp/i4` files or other stray untracked product files in the repo; `docs/reviews/improvement-sprint-4/` contains `01`..`06` (+ review logs); no commits created.
7. **Docs/parity:** the three/four docs tests in gate 2 pass, and the new registry includes + the V-1 wording + Wave 86 bullet are present.

A gate failure stops the sequence: the verifier records the exact failing command/assertion in `06-verification.md` and reports to the captain; the owning role fixes in its own scope and the gates re-run.

---

## 8. Definition of done

Iteration 4 is done only when all of these hold:

- [ ] RF-1: `removeFallenHouseFighter` exists and is called from `applyArenaOutcomePost` before `applyArenaWounds` for every `survived === false` report; `arenaRetinueDeath.test.ts` covers the regular-card pet/slave, defeat, controls, idempotence and spectator-no-duplicate cases; those tests fail without the fix.
- [ ] RF-2: `trainArenaFighter` never evicts a living marker at any roster size; `normalizeArenaTraining(value, campaign)` is roster-aware with no living-marker cap and the bare call keeps the 64 cap; the `saveSystem.ts` wrapper forwards the campaign; tests cover 66 fighters, the round-trip, stale markers and the existing refusals; `ARENA_TRAINING_LIMIT` stays 64.
- [ ] RF-3: `resolveRace` removes every hazard death via `removeRacerEntity(..., 'killed by a hazard at the Ludi Cursus')` and spreads `settledRoster`; tests cover slave, pet, rival, decapitation regression, race-career retention and the Cursus successor flow; intervention causes unchanged.
- [ ] No UI change was made; `04-ui.md` records the no-op check with anchors.
- [ ] `doctrine/arena-breeding-gambling.md` states D1, D2, D3 once with the exact values; `doctrine/ai-architecture-multi-llm-and-testing.md` carries the V-1 precise wording; `DOCUMENTATION.md` has the Wave 86 bullet + updated Band III / architecture rows; parity registry row + tests close canonical route matching and the 512 cap; the two moved source pins and registry notes are updated; `docs.test.ts` checks the Wave 86 row.
- [ ] `npm run lint`, `npm test` (0 fail), `npm run build` all exit 0 and the verifier recorded the exact counts; targeted probes for RF-1/RF-2/RF-3 pass independently; the E2E tier-1 attempt is recorded.
- [ ] Tree audit passes: no new dependency, no commit, HEAD unchanged, only inScope files changed by the iteration, no other stream's files reverted, the satire headers intact.
- [ ] `03-systems.md`, `04-ui.md`, `05-docs.md`, `06-verification.md` exist with evidence; reviews have run and integration has confirmed the final diff.
