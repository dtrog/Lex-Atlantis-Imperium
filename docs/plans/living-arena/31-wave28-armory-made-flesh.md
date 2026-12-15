# 31 · Wave 28 — Arena Armory Made Flesh

The user asked for the **Arena Armory — Spectacle & Humiliation Gear** to actually work and to be
visible on the gladiators. Before this wave only `attackBonus` reached the combat unit; the
spectacle/gear value was read from a single-fighter spectator card only, `infamyBonus` and the
comical/humiliation flags were unused in the arena, the `humiliations` ledger never moved, and the
3D rigs never showed any of the gear.

## 1. Gear resolves onto real units — `arenaGear.ts`

- `arenaWeaponForUnit(campaign, unitId)` maps live unit ids to the fitted loadout:
  `pet_<beastId>` → `beast:<id>`, `slave_<id>` → slave, `ally_<id>` → spouse (by
  `dynasty.spouseAgentId`) or heir (by `dynasty.heirs`), else the `ally/child/spouse` fallbacks.
  Hero, companion, turrets and enemies resolve to none.
- `arenaGearSummaryForCombat(campaign, combat, card?)` sums every player-side unit's gear
  (weapon id, attack/spectacle/infamy, comical, humiliation, unitIds), and also looks up the
  legacy spectator-card fighter when its weapon is not already counted. Pure, never throws.
- `ARENA_GEAR_WEAPON_KIND` maps gear to the 3D weapon kind it replaces:
  `gladius → sword`, `trident_net → trident`, `falx → axe`, `beast_goad → staff`,
  `caestus → none`, `rubber_chicken → none`, `pacifier_scepter → none`; all other pieces
  keep the fighter's own weapon (`null`) and add a prop.

## 2. Gear now moves the show — mechanics

- **Spectacle grade** (`spectacleGrade.ts`): replaces the old card-only `spectacleGearBonus`
  with gear from every fielded unit:
  `gearSpectacle = clamp(round(Σ spectacleBonus / 2) + min(10, Σ infamyBonus) + (comical ? 2 : 0) + (humiliation ? 2 : 0), 0, 20)`
  added to the weighted grade. House cards now benefit, not only single-fighter cards.
- **Crowd seed** (`crowdMoodEngine.ts` `createCrowd(campaign, card?, combat?)`): before the first
  blow `fervor + min(10, comical × 4 + min(6, infamy))`, `boredom − min(4, comical × 2)`,
  `bloodlust + min(8, humiliation × 4)`. The live crowd meter (`deriveCrowd`) passes the combat.
- **Humiliation ledger**: `combatEngine.buildCombatOutcome` attaches
  `gear: { spectacle, infamy, comical, humiliation }` (only when gear was fielded);
  `strategyEngine.applyArenaOutcomePost` books
  `humiliations = record.humiliations + (outcome.gear?.humiliation ? 1 : 0)`.
  Legacy outcomes without a gear summary are untouched.
- **Show text**: `buildArenaShowFighterState(unit, campaign?)` labels the fighter with the gear
  name; `startArenaShow` and `advanceArenaShow` pass the campaign. The fighter rail uses the
  gear name and carries `data-gear="<id>"`; tactical squad cards and the live-show log read the
  same label.

## 3. Visible on the 3D gladiators — `arenaGearProps.ts`

`attachArenaGear(rig, weapon)` adds `arena_gear_<id>` prop groups parented to the animated rig
parts (right arm, head, torso, pelvis, root); idempotent; disposed with the rig's normal
traverse.

- Weapon-shaped gear replaces the weapon mesh via the `weaponKind` override passed into
  `buildArticulatedHumanoid` (gladius sword, trident & net, axe, goad staff, none for chicken /
  scepter / caestus). The trident also gets a rope net coil.
- Props: **rubber chicken** (yellow body, red comb, beak, eyes, legs), **man-dress** (lavender
  stola skirt with frilled hem), **pacifier scepter** (gold shaft, glowing teal guard ring, pink
  bulb), **diaper of shame** (padded white diaper, gold waistband, pin), **gilded pram**
  (gilded body, hood, four wheels, ivory blanket, handle bars), **shock collar** (dark collar
  with cyan studs), **thorn crown** (barbed rust circlet with red gems), **gilded manacles**
  (gold shackles on both arms), **laurel of the dominator** (golden laurel + gem),
  **caestus** (iron gauntlets on both fists). Beasts also receive the prop (e.g. chicken on the
  hound).
- `buildCombatUnitRig` resolves gear with `arenaWeaponForUnit`, passes the weapon-kind override
  to the humanoid builder and calls `attachArenaGear` for both humanoids and beasts.

## 4. Armory shows its work — `PolityView.tsx`

- The fighter `<select>` options now read `Beast: Brutus (Molossian War Hound) — Ceremonial Rubber
  Chicken` (current fitting appended).
- New **Currently fitted** panel `arena-armory-fitted` with one chip per loadout
  (`arena-fitted-<kind:id>`), showing owner name + gear name; an empty armory shows
  "No arena gear fitted yet."

## 5. Tests

- `src/game/arenaGearShow.test.ts` (7): unit-id mapping, fielded-unit summary, comical /
  humiliation crowd seed, grade difference for a house card, outcome gear summary and
  `+1` humiliations settlement (and no change without gear), arena-show label, weapon-kind map.
- `src/game/arenaGearProps.test.ts` (5): all prop-bearing gear builds named groups with meshes,
  idempotent attach, weapon-only gear is left to the override, two-handed gear appears on both
  arms, beast rigs receive props, and all 14 gears have a visible treatment.
- Doc-parity row `arena-gear-worn-seen` with engine check.
- **Unit suite: 1666 / 1666 pass**, lint clean, production build green.
- **Browser E2E LA-31** (`E2E_CHROME_NO_SANDBOX=1 … --filter="LA-31"`): injects
  `arenaArmory: ['rubber_chicken']` + `arenaWeaponLoadouts: { 'beast:beast_molossian_hound':
  'rubber_chicken' }` into the autosave, loads it, asserts the **Currently fitted** panel names
  the gear and a fitted chip exists, launches the arena show, and asserts a fighter card with
  `data-gear="rubber_chicken"` and the **Ceremonial Rubber Chicken** label. PASS (~19 s).

## 6. Docs

`docs/arena-breeding-gambling.md` §III gets the full "Worn, Seen, Felt" table and visual list;
`docs/gameplay-complete-guide.md` a new bullet; `docs/feature-overview-good-and-evil.md` a new
row; `DOCUMENTATION.md` Wave 28 entry + parity sentence; parity registry and engine check.

## 7. Residuals

- The visual props are simple Three.js primitives (no physics/cloth); gear is attached once when
  the arena actor rig is built (changing a loadout mid-show is not a UI flow).
- Weapon-shaped gear maps to the closest existing weapon rig (e.g. falx uses the axe geometry)
  with the gear's own HUD name and prop extras.
- `infamyBonus` is used in the grade and crowd seed but does not separately add `arenaFame`.
- Only the roster the armory can equip (active beast, spouse, heirs, slaves) resolves gear;
  companions, sovereign and enemies have none.
