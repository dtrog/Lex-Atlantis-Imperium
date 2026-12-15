# 40 · Wave 38 — The Wall of Names

The arena is lethal and the roster is finite. Wave 33 recorded every fighter's career; now the
ones who do not come back are remembered too. **The Wall of Names** carves each fallen house
fighter into the Ludus, shows them in the Arena Armory, and lends the house a little of their
fervor every time it fights.

## 1. Engine — `src/game/arenaFallen.ts`

- `ArenaFallRecord` (in `types.ts`): `{ fighterKey, name, byname: string | null, wins, bouts,
  bestStreak, fellCycle }`, stored in the new optional `campaign.arenaFallen` array (newest
  first).
- `recordArenaFallen(campaign, outcome)` — called in `applyArenaOutcomePost` AFTER careers are
  recorded (so the snapshot includes the last bout). Only `outcome.arenaFighters` reports with
  `survived === false` are remembered: `wins`/`bouts`/`bestStreak` come from
  `campaign.arenaCareers[fighterKey]`; the byname is the label `arenaTitleForFighter` returns at
  the time of death (or null); `fellCycle` is the settlement cycle. A fighter already on the wall
  is never carved twice (repeat settlement is a no-op), survivors carve nothing, and outcomes
  without an `arenaFighters` report (legacy) leave the wall untouched. The wall holds at most
  `ARENA_FALLEN_LIMIT = 24` names; older names fall off the end.
- **The wall has teeth:** `arenaFallenFervor(campaign)` = `min(5, arenaFallen.length)` —
  each name lends **+1 opening fervor, capped at `ARENA_FALLEN_FERVOR_CAP = 5`**. `createCrowd`
  adds this to its opening fervor (stacked with the record seed, gear seed, byname boons and
  card reputation). It is a flat campaign-wide fervor contribution, so it applies both without
  and with a combat object (live show, derived crowd).
- `normalizeArenaFallen` validates the persisted wall: drops corrupt entries, collapses
  duplicate fighter keys (first wins), clamps `wins` to `bouts` and `bestStreak` to `wins`,
  repairs null/non-string bynames to null, caps at 24. Old saves read as an empty wall.

## 2. Wiring

- `strategyEngine.applyArenaOutcomePost` chain: `withWounds` → `withCareers` → `withRivals` →
  `withFallen = recordArenaFallen(withRivals, outcome)` → graded diplomacy (on `withFallen`) →
  season recorder. The Wave-27 parity regex follows `withFallen`.
- `crowdMoodEngine.createCrowd`: after the record-seed fervor, `fervor = clamp(fervor +
  arenaFallenFervor(campaign), 0, 100)`.
- `saveSystem`: `arenaFallen: (value) => normalizeArenaFallen(value)`.

## 3. UI

`PolityView` Arena Armory gains **The Wall of Names — the fallen of the Ludus** panel
(`arena-fallen`) below the Training Yard. Fallen chips (`arena-fallen-<fighterKey>`) show the
name, the byname at death (italic, if any), `W/B` and `fell cycle`; a line reads
`· the wall lends +N opening fervor`; an empty wall says *No names on the wall. May it stay
bare.* No new screen, no 3D prop.

## 4. Tests

- New `src/game/arenaFallen.test.ts` (6): normalizer (duplicates collapse, stat repair, cap,
  corrupt entry drop); record rules (fallen only, career/byname snapshot, idempotent, no-report
  same reference, bare fighter → null byname); 24-name cap newest-first; `arenaFallenFervor`
  values + cap; `createCrowd` legacy fervor stacking with combat seeding; full
  `buildCombatOutcome` → `applyCombatOutcome` victory where the beast fell (carved, career
  snapshot incl. last bout, null byname at 0 wins), a healthy victory carving nothing, and a
  legacy outcome leaving `arenaFallen` undefined.
- New parity row `arena-fallen-wall` with engine/source/doc check.
- **Unit suite: 1760 / 1760 pass**, lint clean, production build green.
- **Browser E2E LA-40 PASS (1470 ms, headless-Chrome GPU run).** It seeds two fallen names
  (`Brutus / the Blooded / 2W 4B` and `Daga / the Shamed`) into the autosave, loads it, opens
  Polity → Arena and asserts the Wall of Names panel shows both bynames, both names, `2W/4B`
  and the `+2 opening fervor` line (no 3D show launch) — all steps passed with `error=null`.
  Evidence: `tests/e2e/wave38-la-final-gpu.log` line `[40/41] PASS LA-40 [T1|LA|living_arena]
  (1470ms)` and `tests/e2e/wave38-la-final-gpu.json` (runner `--tier=1 --filter="LA-"`,
  `swiftshader=false`, 41/41 LA tests PASS in 172.8 s, timestamp 2026-12-15T18:52:25Z),
  independently re-read for `docs/plans/living-arena/41-verification-closeout.md`. The earlier
  attempt failed with `CDP WebSocket closed while waiting for Input.dispatchMouseEvent` only
  while another agent's `LA-41` SwiftShader run was active; a fresh SwiftShader quiet-window
  re-run was not possible during closeout because an external full tier-1 SwiftShader
  `--build` run kept the host loaded (see the closeout's §3.3).

Note: **LA-39 (Wave 37 Training Yard) PASS** — 2161 ms on the GPU run above (previously
~27 s under SwiftShader in a quiet window), and **LA-37 (Wave 36 rivals) PASS** — 2669 ms on
the same GPU run; the Wave 37 report and the Wave 36 report were updated from "unverified" to
PASS. The earlier boot/`CDP WebSocket closed` failures were contention from concurrent
SwiftShader LA suites, not assertion failures.

## 5. Docs

- `docs/arena-breeding-gambling.md` §III: **The Wall of Names — the fallen of the Ludus
  (Wave 38)** with the carve rules, fervor teeth and UI hooks.
- `docs/gameplay-complete-guide.md`: Wave 38 bullet.
- `docs/feature-overview-good-and-evil.md`: **The Wall of Names — The Fallen of the Ludus** row.
- `DOCUMENTATION.md`: Wave 38 entry + parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `arena-fallen-wall`.

## 6. Residuals

- Only house roster fighters in `arenaFighters` (beast/slave/consort/heir/ally) can be carved;
  hero/companion death is handled by the game's ending rules and not by this wall.
- The byname is a snapshot at death — later gear/career changes never rewrite a carved name.
- The wall is display + opening fervor; there is no revival, no funeral interaction and no 3D
  memorial prop.
