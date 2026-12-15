# 42 · Wave 39 — The Ludus Roll-Call (plus the H1 ridicule-victim fix)

One living roster, one line per fighter. The Arena Armory now opens with a roll-call
that reads the whole roster from one pure ledger, the dead stop haunting the living
ledgers (a fresh fall releases gear, wounds and training after the Wall snapshot), a
fitted rig can be stripped, and ridicule-bout victims never enter careers, the wall
or wounds.

## 1. New engine — `src/game/arenaLedger.ts`

- `ArenaLedgerEntry`: `{ fighterKey, kind: 'beast' | 'spouse' | 'child' | 'slave', id,
  name, level, xp, nextLevelXp, trainedThisCycle, title: ArenaEpithetDef | null,
  boon: ArenaEpithetBoon, weapon: ArenaWeaponDef | null, wounds: ArenaWound[],
  career: ArenaCareer | null }`.
- `arenaLedger(campaign)` returns one entry per **living** roster fighter in
  `arenaTrainingOptions(campaign)` order (active tamed beast, existing consort, heirs,
  living slaves). Any key carved on the Wall of Names is excluded even if a legacy
  save still carries that id. `title` is the current byname (`arenaTitleForFighter`),
  `boon` the byname's boon or `ARENA_BOON_ZERO`; `weapon` is the fitted
  `ArenaWeaponDef` (null when bare); `wounds` are active wounds only in save order;
  `career` is null when the fighter has never fought.
- `arenaLedgerEntry(campaign, fighterKey)` returns one entry or `null` (unknown,
  empty or fallen key). Pure: no mutation, no new save field.

## 2. Gear, release-on-fall, normalizers, H1

- `arenaGear.ts`: exported `ArenaArmoryResult`; new
  `normalizeArenaWeaponLoadouts(value)` (plain object only; keys `<kind>:<id>` with
  kind `beast|hybrid|spouse|child|slave|ally` and non-empty id; values known
  `ArenaWeaponId` strings; validate first then cap at `64` valid entries) wired into
  `saveSystem.ts`'s `arenaWeaponLoadouts` normalizer; new
  `unequipArenaWeapon(campaign, loadoutKey)` — refuses empty/unfitted/unknown keys
  (and their `beast:`/`hybrid:` twins) with the same campaign reference and the
  exact `No arena gear fitted to that fighter.` message, otherwise a copy without
  that key and its twin.
- `arenaFallen.ts`: `arenaFallenKeySet(campaign)`; `pruneFallenFighterState(campaign,
  fighterKeys)` removes the fallen fighter's `arenaWeaponLoadouts[key]` plus the
  `hybrid:<id>` twin for a `beast:<id>` fitting, `arenaTraining[key]`, and every
  `arenaWounds` row with that `fighterKey`. Careers and the wall stay; other fighters'
  state is untouched; no-ops return the same reference. `recordArenaFallen` builds the
  Wall snapshot first (byname read pre-prune) and then prunes the fresh keys; repeat
  settlement and legacy outcomes still return the same reference.
- Normalizer hardening (validate first, then cap at the existing limits):
  `normalizeArenaTraining` / `normalizeArenaCareers` / `normalizeArenaRivals` /
  `normalizeArenaWounds` / `normalizeArenaFallen` (`64 / 64 / 64 / 64 / 24`), so
  corrupt leading rows never evict valid entries behind them.
  `trainArenaFighter` normalizes its map and, at the 64-key cap with a new key,
  evicts the entry with the oldest cycle (ties: insertion order) before inserting, so the
  fresh marker survives `normalizeArenaTraining` after a reload and the paid session
  cannot repeat that cycle. `arenaTrainingOptions` requires the active beast to be
  `tamed` (legacy corrupt saves only).
- **H1 (captain-required):** ridicule-bout victims (`ally_bout_*` units,
  `ally:bout_*` keys) never enter the arena ledgers. `buildCombatOutcome`'s
  `arenaFighters` loop skips them; `recordArenaCareers`, `recordArenaFallen` and
  `planArenaWounds` guard against them defensively. A lost card reporting only
  `{ fighterKey: 'ally:bout_inmate_1', survived: false }` adds no career, wall name
  or wound; a real active-beast fall on the same card carves only the beast. (The
  concurrent Clean Sand work added `isLudusFighterKey` in the same loop; both guards
  are kept and no other `combatEngine` behaviour was changed by this task.)

## 3. UI wiring

- `PolityView.tsx`: new **The Ludus Roll-Call — every fighter, one line** panel
  `arena-roll-call` above the weapons, chips `arena-rollcall-<fighterKey>` showing
  name, byname + `arenaEpithetBoonLabel` (or `no byname yet`), fitted weapon or
  `bare`, active wound names with cycles left, `Lv N · XP/next XP`, `W/B`, and
  `trained this cycle`; empty state *The Ludus stands empty. Take a beast, a consort,
  an heir or a slave to the sand.* Equip dropdown options come from `arenaLedger`
  (only living roster fighters; stale remembered targets fall back to the first
  living option). *Currently fitted* (`arena-armory-fitted`) iterates living ledger
  entries with a weapon, keeps `arena-fitted-<fighterKey>` and adds `Strip` button
  `arena-unequip-<fighterKey>`. *Wounds & the Medicus* lists only living roster
  keys (same `arena-wound-…` / `arena-treat-…` testids). *Roll of Honour* marks
  fallen careers `†` + `fallen` (`arena-career-fallen-<fighterKey>`), prints the
  Wall's snapshot byname and renders no `arena-boon-<fighterKey>`; living chips are
  unchanged. Rivals' Dossier, Training Yard and Wall of Names panels untouched.
- `App.tsx`: `onUnequipArenaWeapon` handler calls `unequipArenaWeapon(prev,
  loadoutKey)`, toasts the message and stores `res.state` (autosaved). New
  `onUnequipArenaWeapon` prop on `PolityView`.

## 4. Tests

- New `src/game/arenaLedger.test.ts` (5): roster order = `arenaTrainingOptions`
  order; full entry (5W/6B → the Crowd's Own boon, rubber chicken, active rib_wrap
  only, Lv 2 / 130 XP); no-career entry (null career/title, zero boon, no weapon or
  wounds); dead slave / missing consort / wall key / unknown key absent; purity
  (input untouched, repeated calls deep-equal).
- `arenaFallen.test.ts` additions (5): key set; fresh fall releases loadout + hybrid
  twin, training marker and all wounds after the Wall snapshot (the Shamed snapshot
  survives the stripped rig), career + wall stay, repeat settlement and legacy no-op,
  other fighter state survives; validate-then-cap with corrupt leading rows; H1
  ridicule victims (no career/wall/wound, surviving victim not wounded, only the
  beast carved on a mixed lost card); `buildCombatOutcome` leaves `ally_bout_*` units
  out and the settled campaign contains no `ally:bout_` key.
- `arenaGear.test.ts` additions (3): `unequipArenaWeapon`; `normalizeArenaWeaponLoadouts`
  valid/invalid shapes; cap 64 valid entries with corrupt leading rows.
- `arenaTraining.test.ts` additions (3): validate-then-cap with corrupt leading rows;
  `trainArenaFighter` at the 64-key cap evicts oldest cycle (ties: insertion order), fresh
  marker survives normalization, reload still blocks the repeat session; untamed
  active beast excluded.
- `arenaHonour.test.ts` / `arenaFoes.test.ts` / `arenaWounds.test.ts` additions (1
  each): validate-before-cap with corrupt leading rows.
- `docParityRegistry.test.ts`: new `arena-ludus-roll-call` engine check (ledger,
  fallen exclusion, release-on-fall, normalizers, unequip, H1, UI/App source pins,
  doc includes); imports for the new helpers.
- Targeted arena engine run: `tsx --test` over arenaLedger, arenaFallen, arenaGear,
  arenaTraining, arenaHonour, arenaFoes, arenaWounds — **67 / 67 pass**.
- Unit suite: the implementation-time t15 run on `668326c` + working tree measured
  **1794 / 1794 pass** (includes the concurrent Clean Sand `arenaCleanSand.test.ts`
  additions) with `npm run lint` clean and `npm run build` green. The independent
  t16 **S1** verification (isolated snapshot of HEAD `668326c` + the Wave 39 files)
  measured **1797 / 1797 pass**, `npm run lint` exit 0 and `npm run build` exit 0;
  the count grew from 1794 because the follow-up validation refinements added tests
  (`arenaLedger` 6, `arenaFallen` 12, `arenaGear` 13, `arenaTraining` 11 test cases
  at S1). t16's GPU-path E2E on the same work measured LA-42 **1 / 1 PASS** (4004 ms)
  and the full `LA-` regression **42 / 42 PASS** (292.6 s). See
  `docs/plans/living-arena/43-wave39-verification.md` §3–§4.
- E2E LA-42 (armory-only, no show launch, no `--swiftshader`, GPU host):
  `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-42"` →
  **1 / 1 PASS** (twice; 4.4 s and 3.6 s). Log `tests/e2e/wave39-la42-gpu.log`, JSON
  `tests/e2e/wave39-la42-gpu.json`.
- Full LA regression on the GPU host without `--swiftshader`:
  `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-"`
  → **42 / 42 PASS** (291.3 s). Log `tests/e2e/wave39-la-gpu.log`, JSON
  `tests/e2e/wave39-la-gpu.json`.

## 5. Docs and parity

- `docs/arena-breeding-gambling.md` §III: new subsection **The Ludus Roll-Call — one
  roster, one story (Wave 39)** right after the Wall of Names (after the concurrent
  Clean Sand subsection), covering the ledger API, panel/testids, living-only
  *Currently fitted* + Strip, living-only *Wounds & the Medicus*, fallen Roll of
  Honour chips, release-on-fall, the H1 ridicule-victim rule, and the save
  normalizers. Existing gear/wounds/honour armory lines updated to the living-only
  behaviour while keeping every previously pinned string.
- `docs/gameplay-complete-guide.md`: Wave 39 bullet.
- `docs/feature-overview-good-and-evil.md`: *The Ludus Roll-Call — One Roster, One
  Line* row.
- `DOCUMENTATION.md`: Wave 39 entry + Wave 39 parity sentence.
- `src/game/docParityRegistry.ts`: new row `arena-ludus-roll-call` (owner
  `src/game/arenaLedger.ts`) with the brief's includes; `arena-fallen-wall`,
  `arena-gear-worn-seen`, `arena-wounds-sand-remembers` and `arena-roll-of-honour`
  includes/notes updated for release-on-fall, living-only panels, Strip and fallen
  chips.

## 6. Deviations and notes

- The concurrent Clean Sand work (separate agent, task t2/t3) landed in the same
  shared files during this task. Its `isLudusFighterKey`, `applyArenaRivalBoons`,
  `arenaShow.ts` and `arenaCleanSand.test.ts` changes are preserved; in the current
  registry the order is `arena-fallen-wall` → `arena-clean-sand` →
  `arena-ludus-roll-call` (Clean Sand inserted its row after the Wall first), and the
  arena guide subsection order is Wall of Names → The Clean Sand → The Ludus
  Roll-Call. No clean-sand changes were reverted.
- Added a defensive `ally:bout_*` guard to `planArenaWounds` as well as the three
  places named in the brief, so a crafted legacy outcome cannot wound a ridicule
  victim.
- No new save field; `types.ts`, `strategyEngine.ts`, `crowdMoodEngine.ts`,
  `spectacleGrade.ts`, `arenaDiplomacy.ts`, `arenaShow.ts`, `CombatArena3D.tsx` and
  race/office files were not changed by this task. `combatEngine.ts` change was
  limited to the H1 `arenaFighters` guard line (plus the concurrent Clean Sand
  edits already on the tree).

## 7. Final closeout

The earlier counts in §4 are the implementation-time record. Final verified state
(t2 verifier PASS, t3 reviewer APPROVE, t4 review closures on top of `668326c`):
`npm run lint` exit 0 on Wave 39's files, `npm test` **1797 / 1797** pass (0 fail),
targeted arena + parity suites 592 / 592 pass, full `LA-` regression **42 / 42**
pass including LA-42 on the hardware GPU path. Review LOW findings closed in t4:
twin-only Strip message, fallen-byname fallback to the recomputed title only when
the wall snapshot is null, array-valued rows rejected by `normalizeArenaCareers` /
`normalizeArenaRivals`, and LA-42 asserting the ghost's stored loadout key survives
Strip and no `hybrid:<petId>` key remains. See
`docs/plans/living-arena/43-wave39-verification.md` and
`tests/e2e/wave39-qa-summary.md`.
