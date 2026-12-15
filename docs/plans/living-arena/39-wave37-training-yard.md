# 39 · Wave 37 — The Training Yard

Fighters earned combat XP on the sand (`ARENA_XP_PARTICIPATION 20`, `ARENA_XP_WIN 40`), but the
throne had no way to invest coin in the roster. Wave 37 adds the **Training Yard** to the Arena
Armory: one paid session per fighter per cycle, `+40 XP`, level-ups through the existing
`fighterPowerBonus` progression.

## 1. Engine — `src/game/arenaTraining.ts`

- Trainable roster: the **active beast**, the **consort** (a spouse agent that exists), **heirs**
  and **living slaves** (`health > 0`). Dead slaves and a missing consort are not offered.
  Fighter keys reuse the loadout convention: `beast:<id>`, `spouse:<id>`, `child:<id>`,
  `slave:<id>` (`hybrid` shares the `beast` key).
- `arenaTrainingOptions(campaign)` returns every trainable fighter with `level`, `xp`,
  `nextLevelXp` (`level × 100`), `cost`, `xpGain` and `trainedThisCycle` (from
  `campaign.arenaTraining[fighterKey] === campaign.cycle`).
- **Cost:** `arenaTrainingCost(level) = 30 + 10 × (level − 1)` DA (Level 1 = 30, Level 2 = 40,
  Level 3 = 50; corrupt/under-1 levels read as 1).
- **Gain:** `+40 XP` (`ARENA_TRAINING_XP = 40`) through `grantFighterXp`. Crossing
  `100 × level` XP raises `combatLevel`; each level is `+3` attack and `+3` max HP via the
  existing `fighterPowerBonus` used by `getFighterCombatStats`.
- **One session per fighter per cycle** (`ARENA_TRAINING_PER_CYCLE = 1`), stored in the new
  optional `campaign.arenaTraining: Record<string, number>` (fighter key → last trained cycle).
  `trainArenaFighter(campaign, fighterKey)` returns `{ ok, state, message, cost, xpGained,
  leveledUp, level }`; it refuses an unknown fighter, a fighter already trained this cycle, or a
  short purse **with the campaign untouched**. Different fighters may train in the same cycle.
- `normalizeArenaTraining` validates the save map (non-negative integers, `64`-entry cap); old
  saves read as never trained.
- `fighterProgression.ts` gains `getFighterXpProgress(campaign, kind, id)` → `{ xp, level,
  nextLevelXp }` (null for a missing entity), used by the yard and available to other UI.

## 2. Wiring / UI

- `saveSystem`: `arenaTraining: (value) => normalizeArenaTraining(value)`.
- `PolityView` Arena Armory: new **Training Yard — Invest in the Ludus** panel
  (`arena-training`) below the Rivals' Dossier. Each fighter chip (`arena-trainer-<fighterKey>`)
  shows `Lv N · XP/next XP` and a button `arena-train-<fighterKey>` reading
  `Train · <cost> DA (+40 XP)`; after a session it reads `Trained this cycle` and is disabled
  (also disabled with a reason when the purse is short). Empty state line when no one can train.
- `App.tsx` adds the `onTrainArenaFighter` handler: calls `trainArenaFighter`, toasts the returned
  message (`<name> trains with the Ludus: +40 XP, now Level N — level up!`), and stores the
  returned state (autosaved).

## 3. Tests

- New `src/game/arenaTraining.test.ts` (8): cost schedule / keys; default roster option (active
  beast, Lv 1, 0/100 XP, 30 DA, +40 XP); extended roster lists consort, heirs and living slaves
  but not a dead slave or missing consort; successful session (cost deducted, +40 XP, cycle
  marker, repeat refused, next cycle allowed); level-up from 80 XP (reports level-up, pet at
  120 XP / Lv 2, attack and max HP +3); poor purse and unknown fighter refusals untouched;
  slaves/heirs train through their own keys and other fighters stay untrained; normalizer
  repair/floor/cap.
- New parity row `arena-training-yard` with engine/source/doc check.
- **Unit suite: 1741 / 1741 pass**, lint clean, production build green.
- **Browser E2E LA-39 is written but was NOT verified in this session.** The test boots, seeds
  the active beast at `combatXp 90` / `combatLevel 1` and `dinarii 500` in the autosave, loads
  it, asserts the Training Yard chip `Lv 1 · 90/100 XP` and the button `Train · 30 DA (+40 XP)`,
  clicks train, then asserts the autosave has `130 XP`, `Lv 2`, `470 DA` and
  `arenaTraining[beast:<id>] === cycle`, and that the chip/button update to `Lv 2 · 130/200 XP`
  and disabled `Trained this cycle`. Every attempt failed at browser boot or immediately after
  loading the autosave (`CDP WebSocket closed ... CDP call timed out after 15000ms:
  Runtime.evaluate`) while other agents' SwiftShader LA suites/captures were running on this
  host; marker runs never reached the training button. Re-run
  `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-39"`
  on a quiet machine.

## 4. Docs

- `docs/arena-breeding-gambling.md` §III: **The Training Yard — invest coin in the Ludus
  (Wave 37)** with the cost/gain/caps table and UI hooks.
- `docs/gameplay-complete-guide.md`: Wave 37 bullet.
- `docs/feature-overview-good-and-evil.md`: **The Training Yard — XP for Coin** row.
- `DOCUMENTATION.md`: Wave 37 entry + parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `arena-training-yard`.

## 5. Residuals

- Only the active beast (not every tamed pet), an existing consort, heirs and living slaves are
  trainable; the sovereign and companion are not.
- Training grants XP only (no new stats beyond the existing per-level `+3` attack / `+3` max HP);
  there is no scheduled coach NPC and no multi-session queue.
- The panel lives inside the Arena Armory rather than a new screen; old saves read as never
  trained and a fighter trained in an earlier cycle can train again after `advanceGlobalCycle`.
