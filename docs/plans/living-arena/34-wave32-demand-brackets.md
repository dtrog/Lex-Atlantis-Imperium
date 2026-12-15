# 34 · Wave 32 — Demands Come Home

Wave 31 made the last three `ArenaCategory` cards playable. The Imperator's demand
templates still named general brackets because those cards did not exist yet:
*The Gilded Pram* asked for `slave_ludus`, *The Red Sand Mandate* for
`captivi_arena`, and *The Colossus Trial* / *A Useful Monster* for `beast_venatio`.
Wave 32 points each demand at the card it already names.

## Demand bracket map

| Demand (template key) | Before | Now |
| :--- | :--- | :--- |
| The Monstrum Edict (`monstrum`) | `beast_venatio` | `monstrum_match` (Ludi Monstrorum) |
| The Gilded Pram (`pram`) | `slave_ludus` | `pram_spectacle` |
| The Red Sand Mandate (`blood`) | `captivi_arena` | `cruelty_match` |
| The Colossus Trial (`colossus`) | `beast_venatio` | `hybrid_spectacle` |
| A Useful Monster (`hybrid`, pragmatic) | `beast_venatio` | `hybrid_spectacle` |

Unchanged: `A Clean Laurel` and `A Games the People Can Bear` stay `any`;
`requiredTags` stays empty for every generated demand; the spectacle floors
stay at most `30`; every bracket is now playable.

## Files

- `src/game/arenaCircuitEngine.ts` — template categories + the comment listing the
  playable spectator cards.
- `src/game/arenaCircuitEngine.test.ts` — the playable-bracket set grows to all
  twelve categories; new test `named demands ask for the card that bears their
  name (Wave 32)` pins the five mappings.
- `docs/arena-breeding-gambling.md` — Demand Brackets & Circuit Ranks now names
  the cards and says the named card is the bracket checked at settlement.
- `DOCUMENTATION.md`, `docs/gameplay-complete-guide.md` — Wave 32 bullets.
- `docParityRegistry.ts` / `docParityRegistry.test.ts` —
  `arena-wave32-demand-brackets` row + engine check.

## Verification

- `npm run lint` — clean.
- `npm test` — green.
