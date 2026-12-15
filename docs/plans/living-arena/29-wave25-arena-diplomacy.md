# 29 · Wave 25 — The World in the Stands (arena diplomacy)

The arena and the living world were two ledgers that barely spoke: the arena paid the throne,
the world sent dispatches. Wave 25 makes **graded arena cards move the living-world relation
ledger** and puts foreign envoys in the stands where the player can see them.

## 1. Engine — `src/game/arenaDiplomacy.ts`

- `arenaEnvoys(campaign)` deterministically seats up to **3** non-subjugated courts at the show:
  largest absolute pair standing with the Imperium first, ties broken by a cycle-seeded hash.
  Each envoy carries `nationId, nationName, envoyName, envoyTitle, standing, mood, moodLabel`.
  Mood bands: Admiring `>= 35`, Warm `>= 10`, Neutral `>= -10`, Wary `>= -35`, Scornful below
  `-35`. Pure read; legacy saves with no `livingWorld` give neutral three-envoy seating.
- `arenaImpression({victory, spectacle})` →
  - **triumph**: victory and spectacle `>= 65`
  - **win**: victory and spectacle `40–64`
  - **dull_win**: victory and spectacle `< 40`
  - **brave_loss**: defeat and spectacle `>= 40`
  - **disgrace**: defeat and spectacle `< 40`
- `ARENA_DIPLOMACY_DELTAS`: triumph `+6`, win `+3`, dull_win `−1`, brave_loss `−2`, disgrace `−5`.
- `arenaDiplomacyShifts(campaign, result)` gives each attending envoy the impression delta.
- `applyArenaDiplomacy(campaign, result)` writes those shifts through
  `applyWorldEffects` (`relations` plural effect; clamps `−100..100`, seeds missing pair records,
  updates `lastEventCycle`). It does not mutate its input and adds no save field.

## 2. Settlement hook — `src/game/strategyEngine.ts`

`applyArenaOutcomePost` now ends with:

```ts
const withDiplomacy = outcome.spectacleGrade
  ? applyArenaDiplomacy(settled, { victory: bout.victory, spectacle: bout.spectacle })
  : settled;
return recordArenaSeasonBout(withDiplomacy, outcome);
```

Only **graded** cards move the ledger (the live game attaches `spectacleGrade` to every
`gladiator_games` outcome), so legacy ungraded fixtures and every non-arena mission stay exactly
as before. The impression uses the settled `bout.spectacle` (which already falls back to the
legacy combo-derived score for old outcomes).

## 3. UI — `CombatArena3D.tsx`

A new arena HUD strip, always rendered on `gladiator_games` cards:

- `data-testid="arena-envoys"` with `data-envoy-count`, the title **The World in the Stands**,
  and one chip per envoy: `data-testid="arena-envoy-<nationId>"`, `data-mood`, `data-standing`,
  the envoy name, court name and mood label.
- On an empty list (all subjugated / no nations) it shows "No foreign envoy attends — the stands
  are yours alone." rather than hiding the panel.
- The strip sits with the show-bill blocks (crowd demand, career) and does not intercept input
  or the arena show.

## 4. Tests

- New `src/game/arenaDiplomacy.test.ts` (8 tests): deterministic envoy order, subjugation
  exclusion, legacy/no-nation safety, mood bands, every impression boundary (65/64, 40/39,
  victory/defeat, NaN/Infinity/clamping), the delta table, resolver-backed shifts (only
  attendees move, clamping, legacy seeding, no input mutation), and a real graded
  `applyCombatOutcome` that moves attending courts while an ungraded outcome leaves the ledger
  inert.
- New doc-parity row `arena-diplomacy-impressions` with its engine check in
  `docParityRegistry.test.ts`.
- New browser test **LA-29**: boots a hegemon campaign, launches the Gladiator Games show, waits
  for `arena-envoys`, and asserts three envoy chips with valid moods, numeric standing and names
  (passes alone).
- **LA-01** also asserts `arena-envoys` and `data-envoy-count > 0`.
- Final unit suite: **1621 / 1621 pass**; lint clean; production build green.

Browser note: the heavy real-time LA-01 show test occasionally loses its Chrome CDP socket under
SwiftShader in this sandbox (`CDP WebSocket closed …`, seen on repeat runs before and after this
wave). LA-29 is a short, targeted browser proof for the Wave 25 strip and passed.

## 5. Docs

- Arena guide: new **The World in the Stands — arena diplomacy** section with the impression table,
  attendance rule, mood bands and `arena-envoys` strip.
- Living-world guide: "What chains" bullet ("The world watches the sand").
- Gameplay guide: new arena-diplomacy bullet.
- Feature ledger: new **The World in the Stands** row.
- `DOCUMENTATION.md`: Wave 25 wave-log entry and parity-row sentence.
- `docParityRegistry.ts`: `arena-diplomacy-impressions` pins the table literals, 3-envoy count,
  mood/impression thresholds, deltas and graded-only settlement hook.

## 6. Residuals

- Envoys attend and respond to the *result*; they do not yet send a follow-up dispatch from the
  show (that would be a new `WorldDispatch` kind — a natural Wave 26 candidate).
- The relation shift is applied once per graded settlement; like the rest of
  `applyArenaOutcomePost` the engine is pure and a literal second call would re-apply (the UI
  settles once).
- No new save fields; old saves get neutral envoys and gain relations only when they next settle
  a graded card.
- The working tree also carries earlier uncommitted Wave 24 documentation/parity fixes from the
  prior iteration.
