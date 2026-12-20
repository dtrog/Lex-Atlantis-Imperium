# 43 · Wave 39 — The Ludus Roll-Call (implemented with The Clean Sand)

**Status:** implemented and verified as part of Wave 39 alongside The Clean Sand (`42-wave39-clean-sand.md`). This spec was originally deferred as a candidate; the sprint then took both it and the Clean Sand in the same wave, so the design-time notes in §1/§9 are preserved as history. Final result and evidence: §11. Not committed by the implementation task; staged for the captain's final gate.
**Baseline:** `main` @ `c6fd03f` (clean except `.agent-teams/`), `npm run lint` clean, `npm test` 1765 / 1765, arena suites re-run for this spec 48 / 48, LA E2E last recorded 41 / 41 on the GPU host (`tests/e2e/wave38-la-final-gpu.log`).
**Source of the recommendation:** `41-next-iteration-brief.md` §b–c, independently re-checked against the tree (line anchors below re-read on the baseline commit; trust symbol names over line numbers).

## 1. Why this one

| Candidate | Verdict |
| :--- | :--- |
| **The Ludus Roll-Call** (this wave) | **Chosen.** One panel answers "how is this fighter doing?"; dead fighters stop haunting the fitted/wound/roll-of-honour panels and can no longer be charged for by the Medicus; a fitted rig can be stripped; a corrupt loadout can no longer crash the Armory. Medium-small, pure TS + one Armory block + one App handler, unit- and browser-verifiable with existing tooling. |
| Court Ledger on the War Table (`41-world-refresh.md` #1) | Strong, smaller, but display-only and a living-world / `WarTableView` change; deferred to its own wave. Closes the "visible at the War Table" doc drift; record as follow-up. |
| `favor_called` dispatch / rival-faction leaders | Larger (new dispatch kind / widened actor union); deferred. |
| Crowd readability, grade/boredom mismatch | Moves settled grade math and ~20 tests; out of scope. |

Already shipped (Waves 1–38) and **not** re-proposed: the real-time show, crowd demand, graded verdicts, gear shop, wounds/Medicus, careers & bynames with boons, Rivals' Dossier, Training Yard, Wall of Names, racing careers, office dockets and Chemist/Eugenicist outcome previews.

## 2. Scope

1. **Roll-call panel** at the top of the Arena Armory: one chip per living roster fighter with name, byname + boon (or none), fitted gear (or `bare`), active wounds, level/XP, W/B, trained-this-cycle marker.
2. **Release on fall:** a fresh fall prunes the dead fighter's loadout (and hybrid twin), training marker and wound rows *after* the Wall snapshot is taken. Careers and the wall are kept. Orphans already in old saves are simply not rendered; no migration, no new save field.
3. **Living-only panels:** equip dropdown, *Currently fitted*, *Wounds & the Medicus* list only living roster fighters. Roll of Honour marks fallen names `fallen` with the wall snapshot byname and **no** live boon span.
4. **Strip a rig:** `Strip` (`arena-unequip-<fighterKey>`) on each *Currently fitted* chip; `unequipArenaWeapon` in `arenaGear.ts`.
5. **Defensive persistence:** `normalizeArenaWeaponLoadouts` wired at `saveSystem.ts:1027`; validate-then-cap normalizers for training / careers / rivals / wounds / fallen; bounded `trainArenaFighter` write.

### Non-goals / do not touch
- No 3D, rail, show, camera, prop, audio or screenshot work; no change to `CombatArena3D.tsx`, `arenaShow.ts`, `crowdMoodEngine.ts`, `spectacleGrade.ts`, `arenaDiplomacy.ts`, `arenaSeason.ts`, `arenaCircuitEngine.ts`, `raceEngine.ts`, `RaceTrack3D.tsx`, office panels/engines, `strategyEngine.ts`, `combatEngine.ts`, `types.ts`.
- No change to `createCrowd`, `gradeBout`, purse/circuit/demand/season/diplomacy numbers, byname thresholds or boons, rival rules, training cost/XP, wound odds/healing, or the `applyArenaOutcomePost` order (wounds → careers → rivals → fallen → diplomacy → season).
- No new `CampaignState` field, no destructive load-time migration, no widening of the roster to non-active pets, contracted professionals, the sovereign, the companion or `ally:` keys (existing `ally:` loadouts remain inert, honoured by neither new code nor UI).
- No tab/accordion reorganisation of the Armory, no new screen.
- Existing LA tests stay green unmodified (their fixtures are living fighters; verify with grep before touching shared selectors).

## 3. Files

- **New:** `src/game/arenaLedger.ts`, `src/game/arenaLedger.test.ts`, `docs/plans/living-arena/42-wave39-ludus-roll-call.md` (this file).
- **Changed (engine, `src/game/`):** `arenaGear.ts`, `arenaFallen.ts`, `arenaTraining.ts`, `arenaHonour.ts`, `arenaFoes.ts`, `arenaWounds.ts`, `saveSystem.ts` (import + line 1027 only).
- **Changed (UI/wiring):** `src/components/PolityView.tsx` (imports ~96–97, props ~282–285 / 457–460, Arena Armory block 5260–5608), `src/App.tsx` (import line ~250, handler beside `onEquipArenaWeapon` ~3006–3013).
- **Changed (parity/docs, later tasks):** `docParityRegistry.ts` (row after `arena-fallen-wall`, ~2489–2520), `docParityRegistry.test.ts` / `arenaDocParity.test.ts` only if they count rows, `tests/e2e/living-arena.e2e.mjs` (append **LA-42** after LA-41 at the end of the registration function), `docs/arena-breeding-gambling.md` §III, `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`, `DOCUMENTATION.md`.

## 4. Engine API (exact)

```ts
// src/game/arenaLedger.ts — imports arenaTrainingOptions (arenaTraining), arenaTitleForFighter /
// arenaEpithetBoonForKey / ARENA_BOON_ZERO / arenaEpithetBoonLabel / arenaCareerFor (arenaHonour),
// activeArenaWounds (arenaWounds), arenaWeaponForFighter (arenaGear), arenaFallenKeySet (arenaFallen).
export interface ArenaLedgerEntry {
  fighterKey: string;
  kind: 'beast' | 'spouse' | 'child' | 'slave';   // ArenaTrainingOption.kind never yields 'hybrid'
  id: string;
  name: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  trainedThisCycle: boolean;
  title: ArenaEpithetDef | null;
  boon: ArenaEpithetBoon;        // ARENA_BOON_ZERO when title is null
  weapon: ArenaWeaponDef | null; // arenaWeaponForFighter(campaign, kind, id) ?? null
  wounds: ArenaWound[];          // active only (cycle < healOnCycle), save order, this fighterKey
  career: ArenaCareer | null;    // null when absent or bouts === 0
}
export function arenaLedger(campaign: CampaignState): ArenaLedgerEntry[];
export function arenaLedgerEntry(campaign: CampaignState, fighterKey: string): ArenaLedgerEntry | null;
```
- **Roster rule:** `arenaLedger` walks `arenaTrainingOptions(campaign)` in that order (active beast, existing consort, heirs, living slaves → `slave.health > 0`) and **skips any key in `arenaFallenKeySet(campaign)`**. A wall key is never in the ledger, even if its id is somehow still in the roster (wall wins).
- `title = arenaTitleForFighter(campaign, key)`; `boon = title ? arenaEpithetBoonForKey(campaign, key) : ARENA_BOON_ZERO`.
- `wounds = activeArenaWounds(campaign).filter(w => w.fighterKey === fighterKey)` (save order).
- `career = arenaCareerFor(campaign, key)`; treat `bouts === 0` as `null`.
- Pure: never mutate `campaign`; two calls deep-equal; no randomness, no cycle side effects.

```ts
// src/game/arenaFallen.ts
export function arenaFallenKeySet(campaign: CampaignState): Set<string>;
export function pruneFallenFighterState(campaign: CampaignState, fighterKeys: Iterable<string>): CampaignState;
```
- `arenaFallenKeySet` = set of `arenaFallen[].fighterKey` (old saves → empty set).
- `pruneFallenFighterState`: for each key remove `arenaWeaponLoadouts[key]`, any `arenaWounds` row with `fighterKey === key`, and `arenaTraining[key]`. A `beast:<id>` key also removes `hybrid:<id>` from `arenaWeaponLoadouts` and vice versa. **Never** touch `arenaFallen`, `arenaCareers`, `arenaRivals`, or any other fighter's entries. Return the **same reference** when nothing was removed; otherwise a shallow copy with only the changed maps/arrays replaced.
- `recordArenaFallen`: build the wall exactly as today (snapshot `byname`/W/B **before** pruning; `fresh.length === 0` → return `campaign` unchanged). Then run the prune for the fresh fallen keys on the state that carries the new wall. A fall therefore keeps its wall snapshot and its career, and loses gear/wounds/training marker. Repeat settlement is a no-op (already on wall → `fresh` empty → same reference).

```ts
// src/game/arenaGear.ts
export interface ArenaArmoryResult { /* export the existing interface, shape unchanged */ }
export function normalizeArenaWeaponLoadouts(value: unknown): Record<string, ArenaWeaponId>;
export function unequipArenaWeapon(campaign: CampaignState, loadoutKey: string): ArenaArmoryResult;
```
- `normalizeArenaWeaponLoadouts`: plain non-array object only; accept key matching `^(beast|hybrid|spouse|child|slave|ally):(.+)$` with non-empty id; accept value only when it is a string and `getArenaWeapon(value)` resolves; copy accepted `[key, weaponId]` in iteration order; cap at **64 valid** entries. Bad leading entries never consume a slot. Wire at `saveSystem.ts:1027`: `arenaWeaponLoadouts: (value) => normalizeArenaWeaponLoadouts(value),`.
- `unequipArenaWeapon`: nothing fitted under `loadoutKey` (and, for `beast:`/`hybrid:`, its twin) → `{ state: campaign, ok: false, message: 'No arena gear fitted to that fighter.' }` **same reference**. Otherwise a shallow copy of `campaign` with the direct key removed; for `beast:<id>` / `hybrid:<id>` also remove the twin so a legacy twin fitting is really stripped. Other keys untouched. `equipArenaWeapon` / `buyArenaWeapon` unchanged (they do not gain a liveness check; the UI offers only living roster keys).

### Normalizers (validate first, then cap)
- `normalizeArenaTraining` (`arenaTraining.ts:59`): iterate all entries, keep valid keys/cycles up to 64 valid; drop the raw `.slice(0, 64)`.
- `normalizeArenaCareers` (`arenaHonour.ts:109`): same, cap at `ARENA_CAREER_LIMIT` (64) **unique output** entries; keep the existing stat repair.
- `normalizeArenaRivals` (`arenaFoes.ts:121`): same, cap at `ARENA_RIVAL_LIMIT` (64) output entries; keep the existing counter repair.
- `normalizeArenaWounds` (`arenaWounds.ts:124`): iterate all rows, keep valid ones up to 64; drop the raw `.slice(0, 64)`.
- `normalizeArenaFallen` (`arenaFallen.ts:30`): iterate all rows, keep valid unique keys up to `ARENA_FALLEN_LIMIT` (24); drop the raw `.slice(0, 48)`.
- `trainArenaFighter` (`arenaTraining.ts:180–200`): when the new key would make the map exceed 64 keys, evict the existing entry with the **oldest stored cycle** (tie: insertion order) until 63 remain, then insert the fresh marker, so the fresh marker always survives `normalizeArenaTraining` on reload (no second paid session in one cycle). Existing behaviour/cost/XP/refusals unchanged.

## 5. UI wiring and testids (`PolityView.tsx`, `App.tsx`)

- **New panel** `data-testid="arena-roll-call"` immediately above the gear buttons (after the *Arena Armory — Spectacle & Humiliation Gear* heading), heading *The Ludus Roll-Call — every fighter, one line*.
  - One chip per `arenaLedger(campaign)` entry: `data-testid={`arena-rollcall-${entry.fighterKey}`}`:
    `<strong>{name}</strong>`, then if `title` `· <em>{title.label}</em>`, then if `title` a `data-testid={`arena-rollcall-boon-${entry.fighterKey}`}` span `· {arenaEpithetBoonLabel(entry.boon)}`; then `· {weapon.name}` or `· bare`; then each active wound's def name (`· Cracked Ribs`, falling back to the raw id); then `· Lv {level}`; `· {xp}/{nextLevelXp} XP`; `· {wins}W/{bouts}B` (`0W/0B` when `career` null); and when `trainedThisCycle` `· trained this cycle`.
  - Empty state exact copy: `The Ludus stands empty. Take a beast, a consort, an heir or a slave to the sand.`
- **Equip dropdown** (current `equipOptions`, 5266–5291): options from `arenaLedger(campaign)`; labels keep today's shape (`Beast: <name> — <weapon>`, `Consort:`, `Heir:`, `Slave:`); no dead, wall or non-roster fighter is offered. `arenaEquipTargets` keeps its existing default-to-first-option behaviour (`target` fallback must use the ledger's first key).
- ***Currently fitted*** (`arena-armory-fitted`, 5340–5379): iterate ledger entries with `weapon !== null`. Keep the empty line when none. Chip stays `data-testid={`arena-fitted-${entry.fighterKey}`}` with owner name `· {weapon.name}`; add `<button type="button" data-testid={`arena-unequip-${entry.fighterKey}`} onClick={() => onUnequipArenaWeapon(entry.fighterKey)}>Strip</button>`. New prop `onUnequipArenaWeapon: (loadoutKey: string) => void`; `App.tsx` handler mirrors `onEquipArenaWeapon`: `audioEngine.playClick()`, `setCampaign(prev => { const res = unequipArenaWeapon(prev, loadoutKey); if (!res.ok) showToast(res.message); return res.state; })` (autosave persists it).
- ***Wounds & the Medicus*** (`arena-wound-list`, 5381–5429): render only wounds whose `fighterKey` is in the living ledger set. Testids unchanged (`arena-wound-<fighterKey>-<woundId>`, `arena-treat-<fighterKey>-<woundId>`); the Medicus button can never be shown for a corpse. Empty line unchanged.
- ***Roll of Honour*** (`arena-roll-of-honour`, 5435–5470): keep `arena-career-<fighterKey>` and living chips exactly as today (`arena-boon-<fighterKey>` for living title holders — LA-35 depends on it). If `arenaFallenKeySet(campaign).has(career.fighterKey)`: prefix the name with `† `, show `<span data-testid={`arena-career-fallen-${fighterKey}`}>fallen</span>`, display the wall snapshot `byname` (italic) if the wall has one instead of the recomputed `title`, and render **no** `arena-boon-<fighterKey>` span. (Look the wall entry up from `campaign.arenaFallen`; the wall snapshot wins for fallen names.)
- Rivals' Dossier, Training Yard, Wall of Names panels unchanged.

## 6. Tests

**New `src/game/arenaLedger.test.ts`:**
- roster order equals `arenaTrainingOptions(campaign)` order; kind/id/name carried through.
- full entry (case A): 5W/6B career + `gladius` + `rib_wrap` active wound + `combatXp 130` → title `the Crowd's Own` (priority 10 outranks scarred 60); `boon` equals `arenaEpithetBoonForKey(campaign, key)`; `weapon.name === 'Arena Gladius'`; `wounds` holds `rib_wrap` only (a row with `healOnCycle <= cycle` is excluded); `Lv 2`, `xp 130`, `nextLevelXp 200`; `trainedThisCycle` follows `arenaTraining[key] === cycle`.
- title case B: 1W/2B + `gladius` + `rib_wrap` → title `the Scarred`, boon deep-equals `{ attack: 1, maxHp: 0, spectacle: 2, fervor: 2, bloodlust: 0 }`; with a humiliation rig fitted instead (e.g. `shock_collar` — Obedience Collar, humiliation, not comical → `shamed`, priority 40; `rubber_chicken` is comical → `jester`, priority 50),
  the gear byname outranks `scarred` (priority 60) per `ARENA_EPITHETS` order.
- no career (or career with `bouts: 0`) → `career: null`, `0W/0B`, no byname → `title: null`, `boon` deep-equals `ARENA_BOON_ZERO`.
- dead slave (`health: 0`), missing consort (`spouseAgentId` not in `autonomousAgents`), and a key present in `arenaFallen` are absent from the ledger; `arenaLedgerEntry` returns the entry for a living key and `null` for missing / dead / wall key.
- purity: input campaign untouched (deep clone compare), two calls deep-equal.

**`arenaFallen.test.ts` additions:** fresh fall of a geared + wounded + trained beast removes `beast:<id>` and `hybrid:<id>` loadouts, its wound rows and its training marker while the wall keeps the pre-prune byname and W/B and `arenaCareers[key]` stays; a second settlement (and a `recordArenaFallen` with no fresh survivors) returns the same campaign reference; another fighter's gear/wound/marker survives; legacy campaign (no `arenaFallen`) no-op returns same reference; `pruneFallenFighterState` with unknown keys returns same reference.

**`arenaGear.test.ts` additions:** `normalizeArenaWeaponLoadouts` drops unknown weapon ids, bad keys (`noColon`, `nope:x`, `:x`, `beast:`), non-string values (`42`, `{}`, `null`) and array/primitive inputs; accepts all six kinds; caps at 64 **valid** entries placed after corrupt leading entries; `unequipArenaWeapon` removes only the target (plus beast/hybrid twin), refuses an unfitted/unknown key with the same reference, leaves other keys and `arenaArmory` intact.

**Normalizer round-trips:** training / careers / rivals / wounds / fallen each keep their full limit of valid entries placed after corrupt leading rows; `trainArenaFighter` at the 64-key cap with a new fighter keeps the fresh marker after `normalizeArenaTraining` (and the fighter cannot train twice that cycle); existing tests that assert exact output for corrupt leading entries are updated deliberately, never the limits.

**Commands:** `npm run lint`; `npm test` (expect ≥1765 + new tests, 0 fail); `npm run build`; registry tests (`docParityRegistry.test.ts`, `arenaDocParity.test.ts`, `arenaDocParity` file) after t4.

## 7. E2E plan — **LA-42** (armory-only; no show launch, no SwiftShader)

Append to `tests/e2e/living-arena.e2e.mjs` after LA-41 (end of registration function), tier 1, feature `LA`, track `living_arena`. Copy the LA-39/LA-40 shape: `resetAndBoot('?autostart=1')` → `dismissTransientModals(driver)` → seed loop against `localStorage['lex_atlantis_imperium_slots_v2']` (`archive.autosave.payload.campaign`) → `loadAutosaveThroughSaveDialog(driver, 'LA-42')` → Polity → `polity-subtab-arena` → assertions. **Never** click `arena-gladiator-games-btn` or mount `CombatArena3D`.

**Fixture** (mutate the booted campaign, return `'ok'` only when the active pet exists):
- living active beast (Brutus, `beast:<petId>`): `combatXp = 90`, `dinarii = 500`, `arenaCareers['beast:<petId>'] = { fighterKey, name: 'Brutus', bouts: 4, wins: 2, currentStreak: 1, bestStreak: 2, lastBoutCycle: 1 }`, `arenaArmory` includes `'gladius'`, `arenaWeaponLoadouts = { 'beast:<petId>': 'gladius' }`, `arenaWounds = [{ woundId: 'rib_wrap', fighterKey: 'beast:<petId>', fighterName: 'Brutus', gainedCycle: 1, healOnCycle: 6 }]`, `arenaTraining = {}`, `arenaFallen` = the ghost wall entry below, `cycle = 1`. Expected entry: title *the Scarred* (wound outranks Blooded; gladius is neither comical nor humiliating), boon label `+1 attack, +2 spectacle, +2 fervor`, weapon `Arena Gladius`, wound `Cracked Ribs`, `Lv 1`, `90/100 XP`, `2W/4B`.
- ghost fixture (a dead slave no longer in the roster): `arenaWeaponLoadouts['slave:gone_daga'] = 'gladius'`, `arenaWounds` also holds `{ woundId: 'rib_wrap', fighterKey: 'slave:gone_daga', fighterName: 'Daga', gainedCycle: 1, healOnCycle: 6 }`, `arenaTraining['slave:gone_daga'] = 1`, `arenaCareers['slave:gone_daga'] = { fighterKey: 'slave:gone_daga', name: 'Daga', bouts: 3, wins: 1, currentStreak: 0, bestStreak: 1, lastBoutCycle: 1 }`, and `arenaFallen = [{ fighterKey: 'slave:gone_daga', name: 'Daga', byname: 'the Shamed', wins: 1, bouts: 3, bestStreak: 1, fellCycle: 1 }]`. Ensure no slave with id `gone_daga` exists (filter it out of `campaign.slaves`). Board: beast (2 wins) then Daga (1 win) — both in the top 5.

**Assertions**
1. `[data-testid="arena-roll-call"]` renders; the beast chip `arena-rollcall-beast:<id>` contains *the Scarred*, its boon text `+1 attack, +2 spectacle, +2 fervor`, `Arena Gladius`, `Cracked Ribs`, `Lv 1`, `90/100 XP`, `2W/4B`, and does **not** contain `trained this cycle`; no `arena-rollcall-slave:gone_daga` exists.
2. Ghost absent from `arena-armory-fitted` (no `arena-fitted-slave:gone_daga`) and from `arena-wound-list` (no `arena-wound-slave:gone_daga-rib_wrap`, no `arena-treat-slave:gone_daga-rib_wrap` button). The beast's `arena-wound-beast:<id>-rib_wrap` and `arena-treat-beast:<id>-rib_wrap` still render.
3. Roll of Honour: Daga's `arena-career-slave:gone_daga` chip contains `fallen` and `the Shamed` and has **no** `[data-testid="arena-boon-slave:gone_daga"]`; the beast's `arena-boon-beast:<id>` remains; `arena-career-fallen-slave:gone_daga` exists.
4. Click `[data-testid="arena-unequip-beast:<id>"]`; poll (≤ ~15 × 250 ms) the autosave `archive.autosave.payload.campaign.arenaWeaponLoadouts` until `'beast:<id>'` is absent (and for a beast fixture assert no `'hybrid:<id>'`); assert `arena-fitted-beast:<id>` is gone and the beast's roll-call chip now reads `bare`; the ghost fixture's stored key is untouched in the save (no destructive migration) yet still not rendered.
5. `await driver.clearErrorsAndAssertClean('LA-42')`.

**Commands:** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-42"` (no `--swiftshader` on the Mac GPU host), then a quiet-host `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-"` regression expecting **42 / 42**. Save JSON/log as `tests/e2e/wave39-*.json|log` and record the result in this plan (qa task).

## 8. Docs and doc-parity rows (docs task, after implementation)

- New row `arena-ludus-roll-call` in `docParityRegistry.ts` **directly after** `arena-fallen-wall`, `doc: 'docs/arena-breeding-gambling.md'`, `owner: 'src/game/arenaLedger.ts'`, `includes` pinning: `### The Ludus Roll-Call — one roster, one story (Wave 39)`, `` `arenaLedger(campaign)` ``, `` `arena-roll-call` ``, `` `arena-rollcall-<fighterKey>` ``, `` `arena-rollcall-boon-<fighterKey>` ``, `` `arena-unequip-<fighterKey>` ``, `` `normalizeArenaWeaponLoadouts` ``, `` `arena-career-fallen-<fighterKey>` ``, and the sentence that a fall releases the fighter's gear, wounds and training marker.
- Update `includes` only where the sentence changes, keeping every existing included string in the doc: `arena-fallen-wall` (release-on-fall rule), `arena-gear-worn-seen` (living-only *Currently fitted* + Strip), `arena-wounds-sand-remembers` (living only; the copy exists at two registry ids — check both), `arena-roll-of-honour` (fallen marker, wall snapshot byname, no boon).
- `docs/arena-breeding-gambling.md` §III: new subsection after the Wall of Names (before the menagerie image) with roll-call rules, release-on-fall, Strip and testids. `docs/gameplay-complete-guide.md` Wave 39 bullet; `docs/feature-overview-good-and-evil.md` row (*The Ludus Roll-Call — One Roster, One Line*); `DOCUMENTATION.md` Wave 39 entry + parity sentence.

## 9. Risks / coordination

- **Shared files:** `PolityView.tsx`, `docParityRegistry.ts`, `living-arena.e2e.mjs`, docs. Re-read right before editing; keep the new panel inside the Arena Armory block; insert the parity row after `arena-fallen-wall`; append LA-42 at the end of the registration function; `git diff --stat` must list only the files above.
- **Normalizer tests that count output:** validate-then-cap only changes maps/arrays with corrupt leading entries; update such tests deliberately, never change limits (64/64/64/64/64/24).
- **Beast/hybrid key:** reports and training use `beast:<id>`; legacy loadouts may sit under `hybrid:<id>`. Strip and prune must clear the twin; the ledger resolves via `arenaWeaponForFighter(campaign, kind, id)` which already falls back to the twin.
- **Key reuse:** a key on the wall never appears in the ledger; on the Roll of Honour the wall wins (unit-tested).
- **Host load:** full LA suite flakes under concurrent SwiftShader runs; run LA-42 armory-only without `--swiftshader` first, full `LA-` regression on a quiet host.

## 10. Acceptance checklist

- [x] `arenaLedger` / `arenaLedgerEntry` exist and match §4 (order, fields, wall excluded, purity).
- [x] A fresh fall releases gear (incl. hybrid twin), wounds and training marker after the wall snapshot; no-op paths return the same reference; other fighters untouched.
- [x] Armory shows `arena-roll-call` with the specified chips and empty state; equip dropdown, *Currently fitted* and *Wounds & the Medicus* list living fighters only; `Strip` works and persists; Roll of Honour marks fallen names with `fallen`, the wall snapshot byname and no boon.
- [x] `unequipArenaWeapon` and `normalizeArenaWeaponLoadouts` exist and are wired at `saveSystem.ts` (`arenaWeaponLoadouts: (value) => normalizeArenaWeaponLoadouts(value)`; the line number drifts with concurrent edits elsewhere in the file).
- [x] Validate-then-cap normalizers and the capped training write hold; round-trip tests pass.
- [x] `npm run lint` clean; `npm test` green with the new suites; `npm run build` green. (Wave-39-scoped gates green; final shared-tree gate is the captain's to re-run — see §11 release caveat.)
- [x] New parity row + updated `includes`; docs (arena guide §III, gameplay guide, feature overview, `DOCUMENTATION.md`) landed; registry tests green.
- [x] LA-42 passes on the GPU host without `--swiftshader`; quiet-host `LA-` regression 42 / 42; logs saved and this plan updated with the result.

## 11. Closeout result (Wave 39, final)

**Implementation.** Landed in `fd16a3a` (engine/UI/parity) with final gap fixes on top of `668326c` in the working tree, staged for the captain: `arenaLedger` (`src/game/arenaLedger.ts`) treats `bouts === 0` careers as null and reads boons through `arenaEpithetBoonForKey`; `unequipArenaWeapon` strips `beast:`/`hybrid:` twins both ways and refuses with the exact `No arena gear fitted to that fighter.` message and same reference; `pruneFallenFighterState` releases beast/hybrid twin rows (loadouts, training, wounds) after the Wall snapshot; `trainArenaFighter` evicts the oldest cycle with insertion-order tie-break; the Roll-Call boon span carries `arena-rollcall-boon-<fighterKey>`; the Roll of Honour prefixes fallen names with `† ` and uses the wall snapshot byname (falling back to the recomputed title only if the wall has none); the App unequip handler toasts only on failure.

**Verification (t2 verifier, PASS) and review (t3 reviewer, APPROVE, no blocking findings).** `npm run lint` exit 0; `npm test` 1797/1797 pass, 0 fail; targeted arena + parity suites 592/592 pass; LA-42 pass on the hardware GPU path; full `LA-` regression **42/42 pass** (292.2 s). The four LOW review findings are closed in t4: twin-only Strip message names the fitted twin's weapon; fallen byname fallback; `normalizeArenaCareers`/`normalizeArenaRivals` reject array-valued rows; LA-42 asserts the ghost loadout key is preserved and no `hybrid:<petId>` key remains after Strip. QA artifacts: `tests/e2e/wave39-qa-summary.md`, `wave39-qa-targeted-gpu.json`, `wave39-la-gpu.json`, `wave39-la-final-gpu.json`, `wave39-la42-verify-gpu.json`; logs under `/tmp/wave39-verifier-*` and `tests/e2e/wave39-*`.

**Release caveat.** Unrelated concurrent workstream edits share the tree and are excluded from the staged Wave 39 set. Shared-tree `npm run lint` at t4 closeout fails only on unrelated untracked `src/game/cursusChampionship.test.ts:305` and `src/game/corridorLedger.test.ts:170,178`; re-run the final gate after other work lands or in an isolated snapshot.
