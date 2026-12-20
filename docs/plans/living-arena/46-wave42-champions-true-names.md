# 46 · Wave 42 — The Champions' True Names (rival identity & dossier integrity)

One champion, one name, one record. Wave 42 closes the rival-identity defects found
by the Wave 41 refresh audit (M1–M5): display aliases no longer split a champion into
two rivals, stock beasts and fowl never enter the Rivals' Dossier, duplicate
namesakes on a single card count as one rival regardless of report order, the
64-record cap keeps the strongest rivals instead of the oldest, and corrupt entries
inside saved crowd events cannot crash the crowd fold.

Owner guide: [`docs/arena-breeding-gambling.md`](../../arena-breeding-gambling.md) §III
(*The Rivals' Dossier — named champions of the sand (Wave 36)* and the Wave 42
subsection *The Champions' True Names — one identity per rival*). Source owners:
`src/game/arenaFoes.ts`, `src/game/combatEngine.ts`, `src/game/crowdMoodEngine.ts`.

## 1. Canonical champion table and aliases (`src/game/arenaFoes.ts`)

- `ARENA_RIVAL_CHAMPIONS` (`ArenaRivalChampionDef { key, name, aliases }`):

  | Canonical champion | Canonical key | Display aliases folded in |
  | :--- | :--- | :--- |
  | **Murmillo Arena Champion** | `foe:murmillo-arena-champion` | `Murmillo Champion` |
  | **Retiarius Trident-Master** | `foe:retiarius-trident-master` | `The Retiarius` |
  | **Caspian Arena Lion** | `foe:caspian-arena-lion` | `Wild Caspian Lion` |
  | **The Executor** | `foe:the-executor` | — |
  | **Barbarian Champion** | `foe:barbarian-champion` | — |

- `arenaRivalKeyForName(name)` / `arenaRivalCanonicalName(name)` resolve canonical
  names and aliases case- and space-insensitively (`  THE RETIARIUS  ` →
  `foe:retiarius-trident-master` / `Retiarius Trident-Master`). An unknown name keeps
  its own slug (`Elite Guard` → `foe:elite-guard`); an empty name becomes
  `foe:unknown` / `Unknown Champion`.
- `isArenaRivalChampionName(name)` is true only for a canonical stock champion or
  one of its aliases. `ARENA_NON_CHAMPION_NAMES` lists the stock non-champions:
  `Starved Arena Wolf`, `Ravenous Dire Wolf`, `Starved Cockerel`, `Battle-Fed
  Rooster`, `Rival Captive`, `Mädchen Cadet`, `Chimeric Arena Horror`.
- `isArenaRivalChampionUnit(unit)` is the single champion policy: true when the
  unit's name is a canonical champion/alias **or** its `roleTag` matches
  `/\bchampion\b/i` (Champion's Court appends `champion`; the Ludus Magni brands
  `Rival Champion`). Null/undefined/kind-less units are false.

## 2. Champion-only reports (`src/game/combatEngine.ts`)

- `buildCombatOutcome` now pushes to `outcome.arenaFoes` only units passing
  `isArenaRivalChampionUnit`, keyed by `arenaRivalKeyForName(unit.name)`.
- A plain arena card reports its three stock champions under canonical keys
  (`Murmillo Arena Champion` → `foe:murmillo-arena-champion`, `Retiarius
  Trident-Master` → `foe:retiarius-trident-master`, `Caspian Arena Lion` →
  `foe:caspian-arena-lion`).
- Champion's Court (`brandChallengerChampion`, e.g. `Lucius the Challenger` →
  `foe:lucius-the-challenger`) and Ludus Magni (`brandGladiatorRival`, e.g.
  `Drusa Vell` → `foe:drusa-vell`) rivals still count — under their **final name**
  — and the stock champion they replaced is neither reported nor double-counted.
- Beast cards (`monstrum_match`, `beast_venatio`), fowl (`poultry_spectacle`),
  captives (`captivi_arena`) and cadets (`unterkind_practice`) report no
  non-champion names; a card with no champion reports no `arenaFoes` and
  `recordArenaRivals` returns the campaign untouched.
- `applyArenaRivalBoons` / `arenaRivalBoonForName` are unchanged (Wave 39 final-name
  rule still holds).

## 3. Recording: duplicate namesakes and legacy alias folds (`recordArenaRivals`)

- Reports sharing a canonical key on one card (duplicate namesakes, alias +
  canonical spelling) collapse into one group: `bouts + 1` once; the rival is
  survived if **any** namesake survived (`survived = OR`, missing `survived` reads as
  survived). House loss + surviving group = one rival win and `currentStreak + 1`;
  every namesake dead = one rival loss and streak reset; survivor of a house victory
  = no-decision (bout only, streak kept). Report order never changes the result.
- `recordArenaRivals` normalizes the persisted `campaign.arenaRivals` map **first**
  (`normalizeArenaRivals(campaign.arenaRivals ?? {})`), so a legacy alias-keyed
  record (`foe:the-retiarius`, `foe:murmillo-champion`, `foe:wild-caspian-lion`)
  folds into the canonical rival before the new bout is added. The stored record
  carries the canonical `foeKey` and display name.
- `recordArenaRivals` ignores stock non-champions even from a legacy outcome.
- Cap: the merged map is sorted by `compareRivalStrength` — **wins → bouts → best
  streak → last bout cycle → insertion order** — and sliced to
  `ARENA_RIVAL_LIMIT = 64`.

## 4. Save hygiene (`normalizeArenaRivals`)

- Resolves the champion from the display name, or for a legacy key-only record
  (`foe:the-retiarius` with no `name`) from the key's slug (`keySlug`).
- Writes the canonical `foeKey` and canonical name for aliases.
- Merges two records for the same champion: `bouts`, `wins`, `losses` sum (wins and
  losses clamped within bouts); `bestStreak` is the max of both records and the
  merged current streak; `currentStreak` comes from the record with the newer
  `lastBoutCycle` (max on tie) — a newer loss resets it even if an older record was
  hot; `lastBoutCycle` is the newest.
- Drops stock non-champions by display name **or** legacy key (`foe:starved-cockerel`,
  `foe:rival-captive`, `foe:mädchen-cadet`, arbitrary key + `Starved Arena Wolf`
  name).
- Corrupt entries still drop; counters are repaired as before (non-negative
  integers, wins/losses within bouts, streaks clamped to wins with
  `bestStreak ≥ currentStreak`), then the map is ranked and capped at 64.

## 5. Corrupt crowd-event tolerance (`src/game/crowdMoodEngine.ts`)

- `deriveCrowd` guards both `input.events` and `input.interventions` with
  `Array.isArray`, skips `null`, primitive and non-object entries, and skips any
  entry whose `kind` is not a string (events) or not a string (interventions).
- A corrupt placeholder contributes nothing; clean inputs produce exactly the same
  crowd as before (the single fold `stepCrowd` and `crowdAfterIntervention` are
  unchanged).

## 6. Tests

- New `src/game/arenaRivalsTrueNames.test.ts` — **15 tests**: canonical alias table
  (case/space stability, unknown/empty names), champion policy (branded roleTags,
  non-champion names), canonical recording through aliases, legacy alias fold on
  settle, stock non-champion drop, champion-only `buildCombatOutcome` for all six
  spectator categories, branded Champion's Court / Ludus Magni rivals under final
  names, alias merge math and order-independence, key-only records, 64-cap ranking
  and tie-breaks in both normalizer and `recordArenaRivals`, duplicate namesakes
  (all report orders), and duplicate lions on a real card.
- `src/game/crowdMoodDefensive.test.ts` — **+3 M5 tests**: corrupt event elements
  skipped and clean bout matched; corrupt intervention entries skipped and clean
  ledger matched; `gradeBout` tolerates corrupt events/ledger entries without a
  crash or poisoned purse.

## 7. Documentation, parity and E2E (t3 — integrator)

- `docs/arena-breeding-gambling.md` §III: new subsection *The Champions' True Names —
  one identity per rival (Wave 42)* (canonical alias table, champion-only
  `arenaFoes` incl. roleTag-champion branded rivals, duplicate namesake any-survived
  rule, 64-cap ranking, alias merge + stock non-champion drop, corrupt crowd-event
  tolerance), a Wave 36 pointer note, and the verification-suites row updated with
  `arenaRivalsTrueNames.test.ts` and `crowdMoodDefensive.test.ts`.
- `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`,
  `DOCUMENTATION.md`: Wave 42 entry bullet + parity sentence/row.
- `src/game/docParityRegistry.ts`: new row `arena-rivals-true-names` (owner
  `src/game/arenaFoes.ts`); updated notes of `arena-rivals-dossier`,
  `arena-clean-sand`, `arena-ludus-roll-call` to point at Wave 42.
- `src/game/docParityRegistry.test.ts`: `ENGINE_CHECKS['arena-rivals-true-names']`
  pins aliases, champion policy, champion-only reports (incl. branded rivals and a
  championless card), duplicate namesakes, legacy fold, alias merge, stock drop,
  ranked 64 cap in both paths, `deriveCrowd` corrupt guard and the source wiring.
- `tests/e2e/living-arena.e2e.mjs`: **LA-45** — seeds an autosave with the legacy
  alias key `foe:the-retiarius` (`The Retiarius`, 5 wins / 0 losses / 5 bouts,
  current & best streak 5, `lastBoutCycle = cycle`) plus non-champion
  `foe:starved-cockerel` (`Starved Cockerel`, bouts 3, wins 2), loads through the
  Save dialog, opens the Armory Rivals' Dossier and asserts the single canonical
  chip `arena-rival-foe:retiarius-trident-master` shows `Retiarius Trident-Master`,
  `Scourge of the House`, `5W/0L`, `best streak 5`, with no alias-keyed chip and no
  mention of `Starved Cockerel`.

## 8. Residuals (documented, not fixed in Wave 42)

- `src/game/spectacleGrade.ts` still counts the raw intervention array length for
  one weighted term: corrupt placeholders in `interventions` can add weight to the
  grade, but never crash or produce `NaN` from the `deriveCrowd` fold.
- `src/components/CombatArena3D.tsx` still reads the raw `spectacleLedger` /
  `boutEvents` on its render path (display only; corrupt placeholders cannot crash
  the crowd fold).
- `arenaFoes.ts` remains separate from the Ludus Magni patron-season rivals in
  `arenaRivals.ts`; the two rival systems share no keys by design.
