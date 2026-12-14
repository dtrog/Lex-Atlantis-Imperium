# 17 · Wave 5 — Champion's Court

Living-world arena challenges were accepted, launched as anonymous Gladiator Games cards, and
settled with flat effects. Wave 5 puts the named challenger on the sand and makes the declared
stake matter.

## 1. The named champion on the sand

New `src/game/championCourt.ts`:

- `challengerChampionOf(combat)` picks the strongest living enemy (`hp + 2 × attack + armor`).
- `brandChallengerChampion(combat, challengerName)` renames that enemy to the dispatch's
  `challengerName` and boosts it once: **+20 % health, +2 attack, +1 armour**, appends the
  `champion` role tag, keeps the unit id. Idempotent (a unit already tagged `champion` is left
  alone); no name or no living enemy is a safe no-op. Constants exported as `CHAMPION_BOOST`.
- `challengeStakeEffect(stakes, won)` is the stake table below; `challengeTargetLabel` and
  `challengeStakeLabel` feed the banner copy.

`launchWorldArenaChallenge` (App.tsx) now brands the encounter before the opening ally turn, and
sets `livingWorldChallengeId` as before. `CombatArena3D` looks the accepted dispatch up with
`worldDispatchById(campaign, combat.livingWorldChallengeId)` and renders a
`champion-court-banner` naming the challenger, the called-out target and the stake.

The target is a **naming and narrative** target only: the bout is still fought by the sovereign's
retinue (the target does not replace the player's squad and no heir/consort is put on a lethal
spectator card).

## 2. Stakes settle for real

`settleArenaChallenge` (livingWorld/model.ts) already paid the base challenge result (+2
Dominance / +6 fervor on a win; −2 / −4 on a loss, plus the champion's ±6 / −4 loyalty). It now
adds the declared stake's own swing, exactly once, on top:

| Stake | Win | Loss |
| :--- | :--- | :--- |
| **Purse** | `+150 DA` | `−50 DA` (dinarii clamped at 0) |
| **Crowd's favour** | `+8` fervor | `−6` fervor |
| **Honour** | `+4` Dominance | `−3` Dominance |

`applyWorldEffects` keeps all clamps; a second settlement stays a no-op. The consequence note now
names the settled stake.

## 3. Tests

- New `src/game/championCourt.test.ts` (7 tests): champion selection, branding stats/idempotence,
  safe no-ops, the full stake table, a real `settleArenaChallenge` win and loss for each stake
  (base + stake, exactly once), and the dinarii floor under a purse loss.
- `livingWorldCharacters.test.ts` updated so the existing C6 settlement assertions include the
  actual stake swing (the old values encoded the pre-Wave-5 flat settlement).
- `arenaOpeningTelemetry.test.ts` updated for the branded launcher (still five captured opening
  turns; the challenge launcher must brand before the ally turn).
- Docs parity: new `champion-court-stakes` row + engine check in `docParityRegistry.test.ts`.
- **Unit suite: 1137 / 1137 passing.** Lint clean, production build green.

## 4. Browser proof — LA-03 added

`tests/e2e/living-arena.e2e.mjs` gains **LA-03**:

1. Boots a hegemon campaign, waits for the autosave, injects one `accepted` `arena_challenge`
   (`Cassius the Unbroken`, target player, purse stake, `beast_venatio`) into the autosave archive
   through localStorage, and loads it via the real Save & Load → **Load Autosave** button.
2. Opens the Dispatches drawer, switches to the Court (character) tab, clicks **Enter the sand**.
3. Waits for `CombatArena3D`, then asserts `champion-court-banner` exists, names the challenger,
   names the stake, and that the champion's name appears in the bout UI.

Full suite run (`E2E_CHROME_NO_SANDBOX=1 … --swiftshader --filter="LA-"`):

```
LA-01 PASS (24.4 s)
LA-02 PASS (35.7 s)
LA-03 PASS (14.2 s)
Total: 3/3 passed (75.4 s)
```

## 5. Docs

- `docs/arena-breeding-gambling.md` — new "Champion's Court — living-world challenges" section
  (branding, stake table, settlement-once).
- `docs/living-world-dispatches.md` — C6 bullet now names the champion on the sand and the stake
  swing.
- `docs/gameplay-complete-guide.md` — Champion's Court bullet.
- `docs/feature-overview-good-and-evil.md` — new Champion's Court ledger row.
- `src/game/docParityRegistry.ts` / `.test.ts` — `champion-court-stakes` parity row.

## 6. Residuals

- Target `heir`/`spouse` is displayed and named but not placed on the card; the squad fights.
  Putting them on a lethal spectator card remains future work.
- The challenge banner depends on the accepted dispatch staying in `dispatches` until settlement;
  after settlement the bout is already over (`combat` null), so the banner is never orphaned.
- Champion branding happens once per launch; an accepted challenge re-entered from the inbox
  re-brands the fresh encounter, not the old one.
- Wave 4 and Wave 5 changes are still uncommitted in the working tree.
