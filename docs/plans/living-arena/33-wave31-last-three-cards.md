# 33 · Wave 31 — The Last Three Cards

The `ArenaCategory` union named twelve card categories; ten had playable real-time
spectacle cards. Wave 31 makes the last three — `pram_spectacle`, `cruelty_match`
and `hybrid_spectacle` — playable lethal shows, launched from the Arena's
**Ridicule Bouts** grid.

## 1. Cards

| Category | Title | Purse | Fighter | Opponent card |
| :--- | :--- | ---: | :--- | :--- |
| `pram_spectacle` | The Gilded Pram — Humiliation on the Sand | 130 DA | first living slave | Starved Arena Wolf + Wild Caspian Lion |
| `cruelty_match` | The Red Sand Mandate — the Blood Game | 200 DA | first war captive (prisoner) | The Executor + Wild Caspian Lion |
| `hybrid_spectacle` | The Colossus Trial — the Hybrid's Champion | 180 DA | first tamed hybrid beast (`isHybridBeast`) | Murmillo Champion + Retiarius Trident-Master |

Each is a **real-time arena show** (`combat.arenaShow`, no AP/turns) and is
**lethal**: a fallen own-roster fighter is removed and queued for the
*Libitinarius*; a captive death uses the existing ridicule settlement path.

## 2. Engine

- `src/game/types.ts`: `SpectatorBout['category']` gains the three ids.
- `src/game/combatEngine.ts`: `boutOpponents` opponent cards, `boutStats`
  fallback entries, `BOUT_PURSES` (130 / 200 / 180) and `BOUT_TITLES`.
- `src/game/crowdMoodEngine.ts`: crowd seeding `CARD_BLOODLUST`
  (pram 8, cruelty 16, hybrid 12) and `CARD_BOREDOM` (0).
- `src/game/strategyEngine.ts`: the captives' settlement title names
  `cruelty_match` → *The Red Sand Mandate*.

## 3. Launch and UI

- `src/App.tsx` `launchSpectatorBout`: category union widened; fighter selection —
  `pram_spectacle` → first living slave, `cruelty_match` → first war captive,
  `hybrid_spectacle` → first tamed hybrid beast.
- `src/components/PolityView.tsx` **Ridicule Bouts** grid: three new buttons
  `arena-bout-pram`, `arena-bout-cruelty`, `arena-bout-hybrid`, each disabled
  when its roster is unavailable, with purse and lethal copy.

## 4. Docs and tests

- `docs/arena-breeding-gambling.md` §II: card list grown to **Eight lethal
  spectator cards**, with the three new entries.
- `DOCUMENTATION.md` and `docs/gameplay-complete-guide.md`: Wave 31 bullets.
- `docParityRegistry.ts` / `docParityRegistry.test.ts`: `arena-wave31-cards`.
- `src/game/combatEngine.test.ts`: `Wave 31 cards` test — one own fighter,
  correct opponent count, correct purse; plus the pinned `BOUT_PURSES` /
  `BOUT_TITLES` maps.

## 5. Verification

- `npm run lint` — clean.
- `npm test` — green.
- **Browser E2E LA-38** (`E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-38"`): seeds a slave, a prisoner and a `sentient_hybrid` mutation on the active pet in the autosave, loads it, asserts `arena-bout-pram` / `arena-bout-cruelty` / `arena-bout-hybrid` enable with their 130 / 200 / 180 DA purses, launches The Gilded Pram and asserts the Pram-Bearer slave is the house fighter on the rail (`data-side="house"`) and the show bill names The Gilded Pram. PASS.
