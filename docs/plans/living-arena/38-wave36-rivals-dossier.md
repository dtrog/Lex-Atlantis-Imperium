# 38 · Wave 36 — The Rivals' Dossier

The house has careers, bynames and boons (Waves 33/35). Wave 36 gives the **other side** of
the sand a memory: the named enemy champions — the Murmillo Arena Champion, the Retiarius
Trident-Master, the Caspian Arena Lion and the wild beasts of the other cards — keep a record
against the house, earn their own bynames, and bring a byname boon into the next encounter.

The engine lives in `src/game/arenaFoes.ts`; the pre-existing `src/game/arenaRivals.ts` (Ludus
Magni patron-season rival champions, used by `arenaSeason.ts`) is untouched.

## 1. Engine — `arenaFoes.ts`

- `arenaRivalKeyForName(name)` → `foe:<slug>`: `Murmillo Arena Champion` →
  `foe:murmillo-arena-champion`, `Retiarius Trident-Master` → `foe:retiarius-trident-master`,
  `Caspian Arena Lion` → `foe:caspian-arena-lion`; punctuation/whitespace collapse to dashes,
  empty names become `foe:unknown`.
- `ArenaRivalRecord` (in `types.ts`): `{ foeKey, name, bouts, wins, losses, currentStreak,
  bestStreak, lastBoutCycle }`, stored in the new optional `campaign.arenaRivals` map.
- `recordArenaRivals(campaign, outcome)` folds `outcome.arenaFoes` (a Wave-36 addition to the
  outcome, built from the enemy units' names/ids/survival): one entry per named champion per
  card; `bouts + 1`; a rival win when the house lost and the champion survived; a rival loss
  when it fell; a champion that survived a house victory is a **no-decision** (bout only,
  streak kept). `currentStreak` extends on a win and resets on a loss; `bestStreak` is the
  high-water mark; `lastBoutCycle` is the settling cycle. Outcomes with no `arenaFoes` return
  the same campaign reference.
- `normalizeArenaRivals` drops corrupt entries, caps at `ARENA_RIVAL_LIMIT = 64`, clamps
  `wins`/`losses` within `bouts` and both streaks to `wins`, repairs names/keys.
- **Bynames** (`ARENA_RIVAL_TITLES`, first match wins):

| Byname | id | Earned by | Boon on the enemy unit |
| :--- | :--- | :--- | :--- |
| the Scourge of the House | `scourge` | `5` wins vs the house | `+3` attack |
| the House-Breaker | `house_breaker` | `3` wins vs the house | `+2` attack |
| the Unfallen | `unfallen` | at least one bout, `0` losses | `+4` max HP (and current HP) |
| the Blooded | `blooded` | at least `1` win vs the house | `+1` attack |
| the Fallen | `fallen` | at least `1` loss to the house | none |

  `arenaRivalTitlesFor`, `arenaRivalTitleFor`, `arenaRivalTitleForName`,
  `getArenaRivalBoon`, `arenaRivalBoonForName`, `arenaRivalBoard` (top `5` by wins → best
  streak → bouts) are the pure read helpers.

## 2. Wiring

- `buildCombatOutcome` (combatEngine) adds `outcome.arenaFoes`: every enemy unit on an arena
  card as `{ fighterKey: arenaRivalKeyForName(name), unitId, name, survived: hp > 0 }`.
- `createCombatEncounter` applies `arenaRivalBoonForName(campaign, foe.name)` to the enemy
  units of arena encounters only (`gladiator_games`, spectator bouts); the enemy catalog is
  rebuilt fresh inside each encounter, so boons never leak between cards or tests.
- `applyArenaOutcomePost` chain: `withWounds` → `withCareers` → `withRivals` → graded
  diplomacy → season recorder. The Wave-27 parity regex follows `withRivals`.
- `saveSystem` adds `arenaRivals: (value) => normalizeArenaRivals(value)`; old saves read as
  an empty map.

## 3. UI / visibility

- `CombatArena3D` fighter rail: enemy cards now compute `rivalTitle =
  arenaRivalTitleForName(campaign, unit.name)`; `data-epithet` is
  `railTitle?.id ?? rivalTitle?.id ?? 'none'` (house byname first, then rival), and an
  `arena-rival-epithet` italic line shows the rival byname under the enemy's name. House
  cards keep the Wave-33 `arena-fighter-epithet` line.
- `PolityView` Arena Armory: new **Rivals' Dossier — Champions of the Sand** panel
  (`arena-rivals`) below the Roll of Honour: chips `arena-rival-<foeKey>` with champion name,
  byname, `W/L vs the house`, best streak; empty state "No rival champions recorded. The sand
  has not yet named an enemy."

## 4. Tests

- New `src/game/arenaFoes.test.ts` (7): key slugs and title catalog; normalizer repairs;
  record rules (win/loss/no-decision/dedupe/streak reset & high-water); title thresholds &
  priority with matching boons; dossier ranking; rival boon applied to enemy units (attack /
  max HP / current HP) and catalog freshness; full `buildCombatOutcome` → `applyCombatOutcome`
  victory recording a fallen rival, plus legacy outcomes leaving `arenaRivals` untouched.
- New parity row `arena-rivals-dossier` with engine/source/doc check.
- **Unit suite: 1731 / 1731 pass**, lint clean, production build green.
- **Browser E2E LA-37 PASS (2669 ms, headless-Chrome GPU run).** The test seeds a 5-win rival
  record for `foe:murmillo-arena-champion` in the autosave, loads it, asserts the Armory
  Rivals' Dossier shows *Scourge of the House* and a `5W/0L` chip, launches the gladiator
  show and asserts an enemy rail card with `data-epithet="scourge"`, the byname text and the
  `arena-rival-epithet` line — all steps passed with `error=null`. Evidence:
  `tests/e2e/wave38-la-final-gpu.log` line `[37/41] PASS LA-37 [T1|LA|living_arena]
  (2669ms)` and `tests/e2e/wave38-la-final-gpu.json` (runner `--tier=1 --filter="LA-"`,
  `swiftshader=false`, 41/41 LA tests PASS in 172.8 s, timestamp 2026-12-15T18:52:25Z),
  independently re-read for `docs/plans/living-arena/41-verification-closeout.md`. Earlier
  attempts failed at browser boot or the show-launch click with `CDP WebSocket closed` only
  while other SwiftShader LA suites were running; a fresh SwiftShader quiet-window re-run was
  not possible during closeout because an external full tier-1 SwiftShader `--build` run kept
  the host loaded (see the closeout's §3.3). The engine, outcomes, UI hooks and rail markup
  remain covered by the unit tests and parity source checks above.

## 5. Docs

- `docs/arena-breeding-gambling.md` §III: **The Rivals' Dossier — named champions of the sand
  (Wave 36)** with record rules, byname table and boons.
- `docs/gameplay-complete-guide.md`: Wave 36 bullet.
- `docs/feature-overview-good-and-evil.md`: **The Rivals' Dossier — Champions of the Sand**
  row.
- `DOCUMENTATION.md`: Wave 36 entry + parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `arena-rivals-dossier`.

## 6. Residuals

- Rival records only cover named enemy units of arena cards (`arenaFoes`); non-arena missions
  do not touch the dossier.
- The rival boon applies to enemy units on arena encounters only; enemy companions/summons
  without a tracked name get no boon.
- The dossier shows the top `5`; the full map stays in `campaign.arenaRivals`.
- Rival streaks are tracked per named champion (same-name duplicates in one card share one
  entry).
