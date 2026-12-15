# 32 · Wave 30 — The Sand Remembers

Wave 28 made the gear visible; Wave 30 lets the sand leave a mark. Arena fights now leave
**persistent wounds** on the surviving roster: they show on the 3D gladiators, weaken the next
bout, heal over cycles, and can be treated by the Medicus from the Armory.

## 1. Engine — `src/game/arenaWounds.ts`

- **Catalog:** eight wounds, each with an attack penalty, optional max-HP penalty, heal time
  and 3D visual:
  `split_brow` (−1 atk, 3 cycles), `black_eye` (−1, 2), `bandaged_arm` (−2, 4),
  `rib_wrap` (−1 atk / −6 max HP, 5), `gored_shoulder` (−3 / −4, 5), `leg_splint` (−2, 4),
  `knuckle_wrap` (−2, 3), `bandaged_eye` (−2, 3).
- **Roll:** `planArenaWounds(campaign, fighters, victory)` is deterministic per
  `cycle|fighterKey|unitId`: survivors roll under `35 %` on a victory / `55 %` after a defeat.
  A victory always leaves at least one mark (lowest-rolling survivor). Fallen fighters never
  get one; at most `2` active wounds per fighter, at most one new wound per fighter per cycle;
  a re-settlement at the same cycle is idempotent. A fighter never gets the same wound twice
  while it is already active.
- **Apply:** `applyArenaWounds(campaign, outcome)` appends fresh wounds; `planArenaWounds`
  itself is pure.
- **Effects:** `arenaWoundModifiers` / `arenaWoundModifiersForFighter` sum active penalties
  (`campaign.cycle < healOnCycle`); `arenaWoundKey` makes `hybrid:<id>` share `beast:<id>`.
  `getFighterCombatStats` subtracts them from attack and max HP (floored at `1`), so they bite in
  the next arena show *and* tactical fight.
- **Healing:** a wound's `healOnCycle = gainedCycle + healCycles`; `tickArenaWounds` prunes
  expired wounds and is called from `advanceGlobalCycle`; expired wounds stop applying even
  before pruning. `remainingWoundCycles` powers the UI.
- **Medicus:** `treatArenaWounds(campaign, fighterKey)` costs `30 DA` per active wound on that
  fighter and removes all of that fighter's wounds at once. Refused (campaign untouched) with
  no wounds or a short purse.
- **Save:** new optional `campaign.arenaWounds?: ArenaWound[]`; `normalizeArenaWounds` drops
  unknown ids / corrupt entries and repairs a bad `healOnCycle` to at least `gainedCycle + 1`.
  Old saves read as unwounded.

## 2. Settlement wiring

- `CombatOutcome.arenaFighters?: ArenaFighterReport[]` carries each player-side roster unit
  (`fighterKey`, `unitId`, `name`, `survived`) of an arena card; built in
  `buildCombatOutcome` with the new `arenaFighterKeyForUnit` mapping (`pet_*`, `slave_*`,
  `ally_*` → `beast:`/`slave:`/`spouse:`/`child:`/`ally:`).
- `applyArenaOutcomePost` runs `applyArenaWounds(settled, outcome)` before diplomacy/season
  recording, so a graded card's wound lands in the same settlement.
- `saveSystem` adds `arenaWounds: (value) => normalizeArenaWounds(value)`.

## 3. Visible on the gladiators — `arenaWoundProps.ts` + `CombatArena3D.tsx`

- `attachArenaWound(rig, woundId)` adds `arena_wound_<id>` groups parented to animated rig
  parts: brow cut (head), black eye (head), eye patch + strap (head), arm wraps (right arm),
  rib wrap (torso), shoulder pad (left arm), leg splint (right leg), knuckle wrap (right hand).
  Idempotent by name; beast rigs receive the prop on the head; disposed with the rig.
- `buildCombatUnitRig` looks up `arenaWoundForUnit(campaign, unit.id)` and attaches the wound
  prop to humanoids and beasts.
- The arena fighter rail carries `data-wound="<id>"` and a new `arena-fighter-wound` line
  (`Cracked Ribs · −1 attack, −6 max HP`); `data-gear` and the weapon label stay as in Wave 28.

## 4. Armory UI

`PolityView` gains a **Wounds & the Medicus** panel (`arena-wound-list`) beneath the gear
fittings: one chip per active wound (`arena-wound-<fighterKey>-<woundId>`) with fighter name,
wound name + effect + remaining cycles, and a **Medicus · N DA** button
(`arena-treat-<fighterKey>-<woundId>`) that calls `onTreatArenaWounds(fighterKey)` wired in
`App.tsx`. The armory says "No active wounds. The sand has been kind." when clean.

## 5. Tests

- New `src/game/arenaWounds.test.ts` (9): catalog, normalizer, expiry/modifiers/remaining
  cycles, deterministic guaranteed victory roll, caps + idempotence + avoid-active-kind, apply
  + ignore non-arena, Medicus cost/refusal and one-fighter isolation, stat reduction + heal,
  full `buildCombatOutcome` → `applyCombatOutcome` wound and `advanceGlobalCycle` healing.
- New `src/game/arenaWoundProps.test.ts` (3): every wound has a named prop group with real
  meshes and is idempotent, props sit on the right body part, beast rigs + unknown id handling.
- New parity row `arena-wounds-sand-remembers` with engine/source check.
- **Unit suite: 1691 / 1691 pass**, lint clean, production build green.
- **Browser E2E LA-33** (`E2E_CHROME_NO_SANDBOX=1 … --filter="LA-33"`): seeds an active
  `rib_wrap` on the active beast in the autosave, loads it, asserts the Armory wound panel names
  *Cracked Ribs* with a chip and a Medicus button, launches the arena show and asserts a
  fighter card with `data-wound="rib_wrap"` and the `arena-fighter-wound` line. PASS.

## 6. Docs

- `docs/arena-breeding-gambling.md` §III: **The Sand Remembers — arena wounds (Wave 30)** with
  the full rules and eight-wound table.
- `docs/gameplay-complete-guide.md`: new Wave 30 bullet.
- `docs/feature-overview-good-and-evil.md`: new ledger row.
- `DOCUMENTATION.md`: Wave 30 entry + parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `arena-wounds-sand-remembers`.
- Also updated the old Wave 27 parity regex in `docParityRegistry.test.ts` because the
  diplomacy call now receives `withWounds` instead of `settled` (same graded-only semantics).

## 7. Residuals

- Wounds only land on roster fighters the arena can equip (`pet_*`, `slave_*`, `ally_*`);
  the sovereign and companion never carry arena wounds. In a real arena defeat every house unit
  is fallen, so the guaranteed mark matters on victories/surviving tactical outcomes.
- Wounds are cosmetic primitives (no cloth simulation); only the first active wound per fighter
  is drawn on the rig, while the rail/armory list all active wounds.
- The Medicus is an Armory action (not a separate office/practica); `advanceGlobalCycle`
  healing is automatic.
