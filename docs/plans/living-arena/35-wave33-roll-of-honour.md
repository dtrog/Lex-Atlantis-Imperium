# 35 · Wave 33 — The Roll of Honour

Wave 28 put gear on the fighters, Wave 30 let the sand leave wounds; Wave 33 gives every roster
fighter a **career** and lets the crowd name them. Bouts, wins and streaks persist on the roster,
and seven derived bynames — the Crowd's Own, the Unbroken, the Veteran of the Sand, the Shamed,
the Laughing-Stock, the Scarred, the Blooded — are read from that career, the current fitting
and any active wound.

(Numbered Wave 33 because the concurrent Wave 32 sprint, *Demands Come Home*, landed the
evening this sprint started.)

## 1. Engine — `src/game/arenaHonour.ts`

- `ArenaCareer` (in `types.ts`): `{ fighterKey, name, bouts, wins, currentStreak, bestStreak,
  lastBoutCycle }`, stored in the new optional `campaign.arenaCareers?: Record<string, ArenaCareer>`.
  This is separate from `arenaCareer.ts` (the global `arenaTitle` ladder / recent-bout strip).
- `recordArenaCareers(campaign, outcome)` reads the outcome's `arenaFighters` report (built by
  `buildCombatOutcome`, Wave 30): each fighter counts once per outcome; `bouts + 1`; a winner
  (`victory && survived !== false`) gets `wins + 1` and `currentStreak + 1`; a fallen fighter
  or a losing survivor gets the bout only and `currentStreak = 0`; `bestStreak` is the
  high-water mark; `lastBoutCycle = campaign.cycle`. Outcomes with no report (legacy) return
  the same campaign reference.
- `normalizeArenaCareers` (save normalizer): drops corrupt entries, caps the map at
  `ARENA_CAREER_LIMIT = 64`, clamps `wins <= bouts` and both streaks `<= wins`,
  `bestStreak >= currentStreak`, repairs missing names/keys.
- **Epithets** (`ARENA_EPITHETS`, priority low wins):

| Byname | id | Condition |
| :--- | :--- | :--- |
| the Crowd's Own | `crowd_own` | `wins >= 5` |
| the Unbroken | `unbroken` | `bestStreak >= 3` |
| the Veteran of the Sand | `veteran` | `bouts >= 8` |
| the Shamed | `shamed` | equipped weapon is `humiliation` |
| the Laughing-Stock | `jester` | equipped weapon is `comical` |
| the Scarred | `scarred` | an active arena wound (Wave 30) |
| the Blooded | `blooded` | `wins >= 1` |

  `arenaEpithetsForFighter` returns every matching epithet in priority order;
  `arenaTitleForFighter` returns the first (the byname).
  `arenaTitleForUnit` maps a live unit id through `arenaFighterKeyForUnit` (`pet_*`, `slave_*`,
  `ally_*`). `arenaLegendBoard` ranks recorded careers (bouts > 0) by wins, then best streak,
  then bouts, then key, top `5` by default.

## 2. Wiring

- `strategyEngine.applyArenaOutcomePost`: `withWounds = applyArenaWounds(settled, outcome)` →
  `withCareers = recordArenaCareers(withWounds, outcome)` → graded diplomacy
  (`applyArenaDiplomacy(withCareers, …)`) → season recorder.
- `saveSystem.ts`: `arenaCareers: (value) => normalizeArenaCareers(value)`.
- The old Wave 27 parity regex was updated to follow the settlement chain through
  `withCareers` (graded-only diplomacy semantics unchanged).

## 3. UI / visibility

- `CombatArena3D` arena rail: `data-epithet="<id>"` on each fighter card and an italic
  `arena-fighter-epithet` line under the name showing the byname (e.g. *the Crowd's Own*).
  This joins Wave 28's `data-gear` and Wave 30's `data-wound`.
- `PolityView` Arena Armory: new **Roll of Honour — Arena Careers** panel
  (`arena-roll-of-honour`) listing the top five by wins → best streak → bouts, each chip
  `arena-career-<fighterKey>` with name, byname, `W/B` and best streak; empty state
  "No bouts recorded. The sand is waiting."

## 4. Tests

- New `src/game/arenaHonour.test.ts` (9): catalog/priority, normalizer repair/clamps, career
  recording (win/loss/fall/streak/dedupe/legacy), threshold epithets and tie priority,
  gear/wound bynames (Shamed > Laughing-Stock > Scarred), `arenaTitleForUnit` mapping,
  board ranking/limit, and a full `buildCombatOutcome` → `applyCombatOutcome` victory that
  records the career (and notices the Wave 30 victory wound outranks the Blooded).
- New parity row `arena-roll-of-honour` + engine/source check.
- **Unit suite: 1706 / 1706 pass**, lint clean, production build green.
- **Browser E2E LA-34 PASS (~22 s):** injects a 5-win / 6-bout / best-streak-3 career for the
  active beast into the autosave, loads it, asserts the Armory Roll of Honour shows the
  Crowd's Own byname and a `5W/6B` chip, launches the arena show and asserts a fighter card
  with `data-epithet="crowd_own"`, the byname text and the `arena-fighter-epithet` line.

## 5. Docs

- `docs/arena-breeding-gambling.md` §III: **The Roll of Honour — arena careers & epithets
  (Wave 33)** with rules, byname table and on-screen hooks.
- `docs/gameplay-complete-guide.md`: Wave 33 bullet.
- `docs/feature-overview-good-and-evil.md`: new Roll of Honour row.
- `DOCUMENTATION.md`: Wave 33 entry + parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `arena-roll-of-honour`.

## 6. Residuals

- Bynames are derived and not stored; a fighter's byname changes with gear/wounds (the career
  itself is durable).
- Only fighters that appear in `arenaFighters` are tracked (the equippable roster: beast, slave,
  consort, heir, ally/professional); hero and companion never carry careers.
- No new 3D prop: the byname is on the arena rail and the Armory panel, not a floating mesh.
- The Roll of Honour shows the top 5; the full careers map stays in `campaign.arenaCareers`.
