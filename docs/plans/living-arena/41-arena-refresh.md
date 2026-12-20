# 41 — Arena refresh: Wave 36–38 regression audit (current HEAD)

> **Status:** read-only audit, fresh against current HEAD. No game source or tests edited.
> **Supersedes nothing:** `01-arena-audit.md` is a point-in-time pre-implementation document. **All of its proposals are excluded here** — the codebase now ships `arenaShow.ts`, `arenaBarker.ts`, `crowdMoodEngine.ts`, `spectacleGrade.ts`, etc. This file only reports defects in the code that exists now.
> **Evidence:** every finding cites current `file:line`. Four throw-away probes (`/tmp/arena_audit_probe*.ts`, outside the repo) reproduced the key findings. `npm test` → **1765 pass / 0 fail**; `npm run lint` → clean.

## Current-state architecture map (file → role → hook)

| File | Role | Hook points |
|---|---|---|
| `src/game/arenaGear.ts` | Gear catalogue, loadouts, `arenaFighterKeyForUnit` (`:245-260`, `ally_` fallback → `ally:<id>`), unit gear reads | crowd/grade seeds; rail `arenaWeaponForUnit` (`CombatArena3D.tsx:4389`) |
| `src/game/arenaWounds.ts` | Persistent wounds from settled cards | `planArenaWounds` filters `survived` only (`:239`); `applyArenaWounds` (`strategyEngine.ts:3250`) |
| `src/game/arenaHonour.ts` | Per-fighter careers, epithets, byname boons | `recordArenaCareers` (`strategyEngine.ts:3252`); boons in `getFighterCombatStats`, `createCrowd`, `gradeBout` |
| `src/game/arenaFoes.ts` | **Wave 36 Rivals' Dossier** — enemy champion records + byname boons | `recordArenaRivals` (`strategyEngine.ts:3254`); `arenaRivalBoonForName` in `createCombatEncounter` (`combatEngine.ts:2091`); rail title (`CombatArena3D.tsx:4391`); Armory board (`PolityView.tsx:5475`) |
| `src/game/arenaTraining.ts` | **Wave 37 Training Yard** — paid XP session, one per fighter per cycle | `arenaTrainingOptions` (`PolityView.tsx:5510`); `trainArenaFighter` via `onTrainArenaFighter`; no tick hook |
| `src/game/arenaFallen.ts` | **Wave 38 Wall of Names** — fallen roster snapshot + opening-favor bonus | `recordArenaFallen` (`strategyEngine.ts:3256`); `arenaFallenFervor` in `createCrowd` (`crowdMoodEngine.ts:123`); Armory wall (`PolityView.tsx:5568`) |
| `src/game/crowdMoodEngine.ts` | Derived crowd fold (fervor/boredom/bloodlust) | `deriveCrowd` (`CombatArena3D.tsx:1379`, `spectacleGrade.ts:141`) |
| `src/game/spectacleGrade.ts` | Grade → purse/fame/verdict | `gradeBout` memo in `App.tsx:604-616`; settlement reads `outcome.spectacleGrade` |
| `src/game/arenaShow.ts` | Real-time auto-resolved show runtime (`advanceArenaShow`, `finishShow:1136`) | `startArenaShow` in `App.tsx:1174/1234/1324/1388` |
| `src/game/arenaBarker.ts` / `arenaDiplomacy.ts` / `arenaRivals.ts` | Barker feed / envoy ledger / Ludus Magni rival champions | barker `CombatArena3D.tsx:1378`; diplomacy only when graded (`strategyEngine.ts:3258-3260`); `brandGladiatorRival` (`arenaRivals.ts:199`, called `App.tsx:1381`) |
| `src/game/combatEngine.ts` | Encounter build + outcome build | `createCombatEncounter:561`; rival-boon loop `:2087-2097`; `buildCombatOutcome:2949`; `arenaFighters` `:3206-3224`; `arenaFoes` `:3225-3240`, attached `:3274` |
| `src/game/strategyEngine.ts` | Settlement chain | `applyCombatOutcome:3041` → `applyArenaOutcomePost:3118-3261`: wounds `:3250` → careers `:3252` → rivals `:3254` → fallen `:3256` → diplomacy `:3258` → season |
| `src/game/saveSystem.ts` | Normalizers | `:1028-1032` (`arenaWounds`, `arenaCareers`, `arenaRivals`, `arenaTraining`, `arenaFallen`); `isValidCombatState:113-124` only checks array-ness |
| `src/components/CombatArena3D.tsx` | Fighter rail | `:4380-4460`; `data-epithet` precedence `:4417` |
| `src/components/PolityView.tsx` | Armory panels | weapons `:5259-5336` → fitted `:5340` → wounds `:5380` → Roll of Honour `:5430` → Rivals `:5473` → Training `:5508` → Wall `:5566` |

## Findings

### HIGH

**H1 — Wall of Names carves ridicule victims (and any `ally:bout_*`) as "fallen of the Ludus", and their deaths add opening fervor.**
- `combatEngine.ts:1744`: a ridicule fighter's unit id is `ally_bout_${bout.fighter.id}` (asylum inmate, war captive, branded Unterkind).
- `arenaGear.ts:250-258`: `arenaFighterKeyForUnit` turns any `ally_` id into `spouse:`/`child:` or falls back to `ally:<suffix>` → `ally:bout_<id>`.
- `combatEngine.ts:3206-3224`: **every** player-faction unit of an arena card is reported in `outcome.arenaFighters`.
- `arenaFallen.ts:74-95`: any report with `survived === false` is carved; `arenaFallen.ts:99-101` + `crowdMoodEngine.ts:123`: each carved name is `+1` opening fervor (cap 5).
- Reproduced: a lost `ludi_asyli` card with inmate "Poor Fool" writes `arenaFallen: [{ fighterKey: 'ally:bout_inmate_1', name: 'Poor Fool', … }]` and `arenaCareers['ally:bout_inmate_1']`. The same leak already exists in Wave 33 careers; Wave 38 turns it into a persistent wall + crowd bonus.
- **Test idea:** settle a lost `ludi_asyli`/`captivi_arena`/`poultry_spectacle` card → assert `arenaFallen` is empty; settle a lost own-beast card → assert the beast is carved. Fix direction: only emit `arenaFighters` for roster-backed keys, or filter `ally:bout_` in `recordArenaFallen` (and careers).

**H2 — Rival boon is applied by the pre-brand name, then the unit is renamed: the boon leaks onto an unrelated champion and the original champion never gets the bout.**
- `combatEngine.ts:2087-2097` applies `arenaRivalBoonForName(campaign, foe.name)` while the card is still the stock `gladiator_games` roster.
- `App.tsx:1314-1324` (Champion's Court) and `App.tsx:1376-1383` (Ludus Magni cards) then call `brandChallengerChampion` / `brandGladiatorRival`, which **rename** the strongest enemy (`championCourt.ts:70-114`, `name` at `:103`; `arenaRivals.ts:199-256`, `name: text(rival.name…)` at `:234`).
- `combatEngine.ts:3231-3240` reports `arenaFoes` under the post-brand name.
- Reproduced: with a Scourge `Murmillo Arena Champion` (+3 attack in the dossier), branding produces `Lucius the Challenger` at attack 21 = 16 base + **3 murmillo boon** + 2 Champion's Court; outcome keys are `foe:lucius-the-challenger`, `foe:retiarius-trident-master`, `foe:caspian-arena-lion` — no murmillo entry, and the challenger is a fresh 0-win rival.
- **Test idea:** campaign with 5-win murmillo → `brandChallengerChampion(createCombatEncounter(...), 'X')`; assert the branded unit's attack equals base + `CHAMPION_BOOST.attack` only (no dossier bonus), or explicitly assert the post-brand champion accrues the bout. Fix direction: brand first, then apply the boon by the final name (or carry a stable `foeKey` on the unit).

### MEDIUM

**M1 — Rival identity is keyed by raw unit name; the same champion appears under different names per card, splitting its dossier and boon.**
- Names: `combatEngine.ts:749` "Murmillo Arena Champion" vs `:1385/:1506` "Murmillo Champion"; `:772/:1529` "Retiarius Trident-Master" vs `:1068/:1360` "The Retiarius"; `:795` "Caspian Arena Lion" vs `:1310/:1335/:1433/:1481` "Wild Caspian Lion".
- `arenaFoes.ts:30-36` (`arenaRivalKeyForName`), `:229-237` (lookup by name) → separate keys `foe:retiarius-trident-master` and `foe:the-retiarius`.
- **Test idea:** after the fix assert one canonical key per champion; a unit-level `foeKey` (or a canonical-name map) is preferable to slugging display names.

**M2 — Rivals' Dossier records non-champions: cockerels, wolves and each named Unterkind victim.**
- Every enemy unit is reported (`combatEngine.ts:3225-3240`), including `Starved Cockerel` (`:1213`) / `Battle-Fed Rooster` (`:1261`), `Starved Arena Wolf` (`:1022`), and the victim's personal name when the Mädchen fights (`:975-990`).
- Reproduced: a `ludi_asyli` card writes `foe:starved-arena-wolf`, `foe:ravenous-dire-wolf`, `foe:the-retiarius` into `arenaRivals`, and `arenaRivalBoard` (`arenaFoes.ts:248-266`) can show them as "Champions of the Sand".
- **Test idea:** settle a `poultry_spectacle` card → `arenaRivalBoard` contains no "Starved Cockerel"; a `madchen` Unterkind card adds no rival named after the victim.

**M3 — `recordArenaRivals` grows past its own 64 limit; the save normalizer keeps the OLDEST 64 and silently drops the newest (and the dropped ones vanish on the next reload).**
- `arenaFoes.ts:24` (`ARENA_RIVAL_LIMIT = 64`), `:121` (`Object.entries(...).slice(0, ARENA_RIVAL_LIMIT)`), `:161-201` (no trim on record).
- Reproduced: 70 recorded rivals stay 70 in play; `normalizeArenaRivals` returns 64 containing `foe:rival-0 … rival-63` and drops `rival-64 … rival-69`. Same first-64 pattern in `normalizeArenaCareers` (`arenaHonour.ts:106-110`), though careers are roster-bounded.
- **Test idea:** record 70 rivals, normalize, assert the retained set is the most recent/highest-ranked 64 (or that `recordArenaRivals` evicts the lowest-ranked on overflow).

**M4 — Duplicate-named enemies (two "Wild Caspian Lion", two "Starved Cockerel") collapse to one rival and the win/loss result depends on roster order.**
- `arenaFoes.ts:164-173` dedupes by `foeKey` and keeps the **first** report; `:184-195` derives `rivalWon`/`rivalLost` from that report's `survived`.
- Duplicate names: `combatEngine.ts:1310` + `:1335`, `:1433` + `:1481` (two lions); `:1213` + `:1237` (two cockerels).
- Reproduced: on a lost card with one lion dead and one alive, order `[dead, alive]` → 0W/1L; order `[alive, dead]` → 1W/0L.
- **Test idea:** outcome with two same-key foes, one alive → assert a deterministic rule (e.g. a rival counts as surviving if any of its namesakes survived, or attach distinct per-unit keys).

**M5 — Corrupt elements inside saved `boutEvents` / `spectacleLedger` crash the arena render and grading.**
- `crowdMoodEngine.ts:265-275` iterates `input.events` and `input.interventions` unfiltered; `stepCrowd` dereferences `event.damage` (`:165`), `crowdAfterIntervention` dereferences `entry.kind` (`:238`).
- `saveSystem.ts:113-124` (`isValidCombatState`) only checks `width/height/turn/tiles/units/logs`; `App.tsx:689-695` only checks `Array.isArray` and slices. Nothing filters element shapes before `deriveCrowd` (`CombatArena3D.tsx:1379`) or `gradeBout` (`App.tsx:604`).
- Reproduced: `deriveCrowd({events:[null]})` and `events:[undefined]` and `interventions:[null]` throw `Cannot read properties of null`; `[NaN-damage hit]` and strings survive.
- **Test idea:** add element-corruption cases (`[null]`, `[undefined]`, `[{}]`) to `crowdMoodDefensive.test.ts` and assert finite crowd/grade; filter non-object entries in `deriveCrowd` and/or the load path.

### LOW

**L1 — Training Yard does not require the active pet to be `tamed`.** `arenaTraining.ts:77-78` selects `campaign.pets.find(p => p.id === campaign.activePetId)` without `p.tamed`; every other consumer checks it (`strategyEngine.ts:3051`, `lifeSimEngine.ts:1733`, `arenaCallings.ts:484`) and `worldArchitect.ts:642-648` flags an untamed activePetId as an anomaly. Only reachable from a hand-edited/legacy save. **Test idea:** activePetId points at an untamed pet → `arenaTrainingOptions` offers nothing (or excludes it) for that pet.

**L2 — Test-id prefix overlap in the arena tab.** `PolityView.tsx:5488` uses `arena-rival-${foeKey}` (dossier chips, key contains `:`) while `ArenaSeasonBoard.tsx:267` uses `arena-rival-row-${rival.id}`. Exact ids are distinct, but any `[data-testid^="arena-rival-"]` selector matches both, and `foe:murmillo-arena-champion` needs quoting in attribute selectors. **Verification idea:** a small test enumerating `[data-testid]` in the mounted Arena tab asserting no exact duplicates and a documented prefix ownership.

## Areas explicitly checked — no findings

- **Shared catalogue isolation / boon mutation:** all enemy cards are fresh object literals per `createCombatEncounter` call (`combatEngine.ts:745-800`, `:993-1552`, `enemies.splice(...)` from a function-local map at `:1552`); the `const enemies` at `:646` is rebuilt each call. Boons only touch those local objects and pre-computed `enemies` before `computeEnemyIntents` (`:2098`). A second plain encounter is unaffected (probe: 16 → 19 with Scourge, then 16 again).
- **Non-arena isolation:** the boon loop is guarded by `isArenaEncounter = missionType === 'gladiator_games' || isSpectator || Boolean(spectatorBout)` (`combatEngine.ts:2087-2088`); siege/assassination/brawl/vetting are untouched.
- **Double application:** `arenaRivalBoonForName` has a single call site (`combatEngine.ts:2091`, defined `arenaFoes.ts:234-237`); `startArenaShow` (`arenaShow.ts:644-786`) does not apply it again; `brandChallengerChampion` (roleTag `champion`) and `brandGladiatorRival` (`arenaOpponent.rivalId`) are idempotent for their own boosts.
- **`buildCombatOutcome.arenaFoes` survival:** derived from `unit.hp > 0` (`combatEngine.ts:3231-3240`); `arenaShow` keeps dead units in `units` at `hp: 0` (`arenaShow.ts:674-681`, `:852-871`) and `finishShow` only declares victory when no enemy is alive (`:1136-1176`), so real shows report living/dead correctly.
- **`recordArenaRivals` win / loss / no-decision / streak rules:** `arenaFoes.ts:184-197` matches its docstring (rival wins only on house loss + survival; loss on `survived false`; survivor of a house win keeps streak; best streak high-water). Note only that a no-decision cannot arise from a real show wipe; it is a synthetic-path rule.
- **`arenaRivalTitleForName` on unknown names:** returns `null` (`arenaFoes.ts:229-231`); unknown names are not minted by lookup (only by `recordArenaRivals`). `arenaRivalKeyForName('')` gives `foe:unknown` but empty report names are skipped (`:167`).
- **Rail `data-epithet` precedence house vs rival:** `CombatArena3D.tsx:4390-4392`, `:4417`; enemy unit ids never match `arenaGear.ts:250-258` prefixes, so `railTitle` is null for enemies and `rivalTitle` wins; the rival epithet line renders only when present (`:4446-4451`). Correct, no collision.
- **Wall of Names ordering / idempotence / 24-cap / snapshot-after-careers / legacy saves:** newest-first `[...fresh, ...existing].slice(0, 24)` (`arenaFallen.ts:92-95`), duplicate keys skipped (`:72`, `:77`), snapshot reads careers after `recordArenaCareers` (`strategyEngine.ts:3252-3256`); `normalizeArenaFallen` (`arenaFallen.ts:26-57`) wired at `saveSystem.ts:1032`; old saves read `[]` (`:71`, `:100`).
- **`arenaFallenFervor` stacking in `createCrowd`:** added exactly once per fold at `crowdMoodEngine.ts:123`; `deriveCrowd` starts from `createCrowd` (`:266`) and `crowdAfterIntervention` (`:233-256`) does not re-add it; no caller accumulates a crowd across calls. No double counting.
- **Training Yard per-cycle marker, cost/XP/level arithmetic, refusal purity, normalizer:** `arenaTraining.ts:102-123` compares `last[key] === campaign.cycle`; `trainArenaFighter:148-204` re-reads the roster, refuses with the *same* `campaign` object on unknown/already-trained/short purse, charges `30 + 10×(level−1)` (`:39-43`) and grants 40 XP via `grantFighterXp`; `normalizeArenaTraining` (`:56-65`) wired at `saveSystem.ts:1031`. 8/8 tests pass. (Only L1 above.)
- **Armory ordering / duplication:** each panel is mounted exactly once, in the order weapons → fitted → wounds → Roll of Honour → Rivals → Training → Wall (`PolityView.tsx:5259-5590`); no duplicated exact `data-testid` for the new panels; `arena-boon-*` lives only inside the Roll of Honour (`:5453`). (Only L2 above.)

## Verification run (read-only)

- `npm test` — 1765 tests, 0 fail (includes `arenaFoes.test.ts`, `arenaFallen.test.ts`, `arenaTraining.test.ts`, `crowdMoodEngine.test.ts`, `crowdMoodDefensive.test.ts`, `spectacleGrade.test.ts`, `arenaShow.test.ts`).
- `npm run lint` — `tsc --noEmit` clean.
- Probes `/tmp/arena_audit_probe*.ts` (not in repo) reproduced H1, H2, M1/M2, M3, M4, M5; removed after use.

## Out of scope / excluded

- All proposals and `file:line` anchors from `01-arena-audit.md` (pre-implementation `CombatArena3D` AP-arena era) are stale and excluded; they were not re-audited.
- No audit of Ludus Magni season arithmetic (`arenaSeason.ts`), wagers (`arenaWager.ts`), callings, or diplomacy beyond their hook points.
- No code or test changes made; only this file created.
