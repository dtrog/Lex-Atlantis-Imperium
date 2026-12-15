# 37 · Wave 35 — Bynames With Teeth

Wave 33 gave fighters bynames from their careers, gear and wounds; Wave 35 makes those names
count. Only a fighter's **current byname** (the highest-priority epithet) grants its boon, and
the boon lands in the places an arena card is decided — combat stats, the spectacle grade and
the opening crowd.

## 1. Boon table — `ARENA_EPITHET_BOONS` in `arenaHonour.ts`

| Byname | Attack | Max HP | Spectacle | Opening fervor | Opening bloodlust |
| :--- | ---: | ---: | ---: | ---: | ---: |
| the Crowd's Own | — | — | `+3` | `+6` | — |
| the Unbroken | `+2` | — | — | — | — |
| the Veteran of the Sand | — | `+4` | — | `+2` | — |
| the Shamed | — | — | `+4` | — | `+3` |
| the Laughing-Stock | — | — | `+2` | `+4` | — |
| the Scarred | `+1` | — | `+2` | `+2` | — |
| the Blooded | `+1` | — | `+1` | — | — |

Boon objects are frozen; `getArenaEpithetBoon(id)` returns the shared `ARENA_BOON_ZERO` for
unknown ids. `arenaEpithetBoonForKey`, `arenaEpithetBoonForFighter(kind, id)` (`hybrid` shares
the `beast` key), `arenaEpithetBoonForUnit(unitId)`, `arenaBoonsForCombat`,
`arenaBoonSummaryForCombat` and `arenaEpithetBoonLabel` are the read helpers. The combat
summary iterates the player-side units once per fighter and falls back to a legacy spectator
card's fighter key when no unit matched.

## 2. Wiring

- **Stats** — `fighterProgression.getFighterCombatStats`: adds `boon.attack` / `boon.maxHp`
  beside the Wave 30 wound penalties (floored at 1). Every unit built from the roster reads it,
  as do arena power/odds.
- **Grade** — `spectacleGrade.gradeBout`: `boonSpectacle = clamp(min(12, boonSummary.spectacle),
  0, 12)` added to the weighted grade, counted from the fielded house units' current bynames
  (legacy card fallback).
- **Crowd** — `crowdMoodEngine.createCrowd`: with combat, adds `min(10, boons.fervor)` fervor
  and `min(8, boons.bloodlust)` on top of the Wave 28 gear seed. `deriveCrowd` already passes
  the combat.
- **Armory** — each Roll of Honour chip prints its boon in a `arena-boon-<fighterKey>` span
  (`arenaEpithetBoonLabel(arenaEpithetBoonForKey(campaign, key))`, e.g. `+3 spectacle, +6
  fervor`). No new save field, no new rail attribute (the byname `data-epithet` from Wave 33
  still names the title that is paying).

## 3. Deliberate interactions

- A wounded fighter's **Scarred** byname (+1 attack) offsets a `rib_wrap` wound's −1 attack;
  the −6 max HP remains. A champion's **Crowd's Own** outranks the Scarred.
- The **Laughing-Stock** (+4 fervor) stacks on top of comical gear's +4 fervor, so a rubber
  chicken now opens at +8 fervor; the **Shamed** (+3 bloodlust) stacks on humiliation gear's +4.
- Only one byname pays: a 1-win fighter in a rubber chicken is the Laughing-Stock, not also the
  Blooded. Comical/humiliation gear bynames still require no career (the bare-chicken beast is
  already the Laughing-Stock).
- The three tests that hard-coded the pre-boon crowd/stats now account for the boons
  (`arenaGearShow.test.ts`, `arenaWounds.test.ts`, the Wave 28 parity check).

## 4. Tests

- New `src/game/arenaBoon.test.ts` (6): boon table + frozen values; label formatting;
  current-byname selection (priority and gear/wound interplay); per-combat summary with legacy
  card fallback; `getFighterCombatStats` attack/max-HP effects and wound cancellation;
  grade and crowd seeding effects.
- New parity row `arena-epithet-boons` with engine/source/doc check.
- **Unit suite: 1721 / 1721 pass**, lint clean, production build green.
- **Browser E2E LA-35** (`E2E_CHROME_NO_SANDBOX=1 … --filter="LA-35"`): seeds the 5-win career
  for the active beast, loads it, asserts the Armory shows `arena-boon-beast:…` with
  `+3 spectacle, +6 fervor` and the Crowd's Own byname, launches the arena show and asserts the
  `data-epithet="crowd_own"` rail card with its byname text; PASS.

## 5. Docs

- `docs/arena-breeding-gambling.md` §III: **Bynames with teeth (Wave 35)** boon table + wiring.
- `docs/gameplay-complete-guide.md`: Wave 35 bullet.
- `docs/feature-overview-good-and-evil.md`: **Bynames With Teeth — Epithet Boons** row.
- `DOCUMENTATION.md`: Wave 35 entry + parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `arena-epithet-boons`.

## 6. Residuals

- Boons are intentionally small and only the current byname applies; losing a title after a
  fall or healing a wound changes the active boon immediately.
- The rail shows the byname, not the boon; the boon line lives in the Armory Roll of Honour.
- No new save field: boons are pure reads of `arenaCareers`, gear and wounds.
- This wave does not alter the record-wide `arenaTitle` ladder or the settlement purse — boons
  tilt stats, grade and crowd only.
