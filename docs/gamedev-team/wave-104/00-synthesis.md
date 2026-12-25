# Wave 104 — Synthesis: Hunger Has Teeth

**Wave.** Direct lead-engineered pass (no sixteen-seat review). Two halves: (1) the
bloodlust *polarity flip* — the Mädchen hungers passively and the arena eases her;
(2) the *Elite blood-rite redesign* — the old `30/45/60 + fatality/humiliation`
ladder is replaced by the owner's four milestones. Everything here was confirmed
with the owner before implementation.

## The polarity flip (owner-confirmed)

1. **Passive hunger.** Every enrolled Mädchen past First Blood gains **+6–12
   bloodlust per cycle** (a random roll; deterministic via `hashUnit`). New
   `stepMadchenHunger` in `src/game/madchenOperations.ts`.
2. **Arena satiation.** Ordinary victories **ease** hunger by 8; First Blood still
   ignites at **+22** (`recordMadchenArenaVictory`).
3. **Precision over excess.** Operation success peaks at *exactly* the required
   bloodlust; each point of excess costs **0.004** chance
   (`MADCHEN_EXCESS_PENALTY_PER_BLOODLUST`). Refusal reason is now
   "She is too calm to take this work — let her hunger rise."
4. **Keeper rogue gate.** A berserk (**≥95**) Mädchen can no longer be drained or
   suppressed — she outbursts regardless (`madchenKeeper.ts`).
5. **Feed-the-ledger copy removed.** The obsolete "Feed the ledger — N wins to go /
   each win adds 8 bloodlust" onboarding prompt (progression guide + operations
   panel) is replaced by a passive hunger hint, because wins no longer raise
   bloodlust.

## The four bloods (owner-confirmed)

- **Rite 1 — First Blood.** Defeat the arena's male Unterkind (unchanged; tracked by
  `firstBloodCycle`).
- **Rite 2 — Second Blood.** A single bout that slays **two Unterkind at once**
  (`SpectatorBout.bloodRite === 2`, `victims` carries the two Unterkind).
- **Rite 3 — Third Blood.** A single bout against **one beast and three Unterkind
  together** (`bloodRite === 3`, `victims` carries the beast + three Unterkind).
- **Rite 4 — Fourth Blood.** At **bloodlust ≥ 90**, a **scripted rampage**
  (`stepMadchenRampage`) randomly slays or humiliates citizens / the spouse / heirs /
  pets, then sets `graduated: true` and `completed: 4`.

Settlement (`recordMadchenBloodRiteBout`) gained an optional 6th `bout` parameter;
`lastBoutId` dedup and the Wave-103 beast/pet crowd-favour credit are unchanged;
`fatalities`/`humiliations` still tick but gate nothing. Rites 2/3 advance only from
their rite bout, and Rite 4 only from the rampage.

## Files changed

- `src/game/madchenBloodRites.ts` (rite definitions + settlement rewrite)
- `src/game/madchenRampage.ts` (new — Rite 4 rampage)
- `src/game/types.ts` (`SpectatorBout.bloodRite` / `victims`)
- `src/game/strategyEngine.ts` (pipeline `stepMadchenRampage(stepMadchenKeeper(stepMadchenHunger(...)))` + call site)
- `src/game/madchenOperations.ts`, `src/game/madchenKeeper.ts` (polarity flip)
- `src/game/progressionGuide.ts`, `src/components/MadchenOperationsPanel.tsx` (hunger copy)
- `src/game/progressionGuide.test.ts`, `src/game/firstBloodAftermath.test.ts`, `src/game/chanceryVeil.test.ts` (repinned)
- `src/game/madchenBloodRites.test.ts` (13 cases), `src/game/madchenRampage.test.ts` (7 cases, consolidated)
- `docs/madchen-blood-rites.md`, `DOCUMENTATION.md`

## Verification (lead)

`npm run lint` 0; `npm test` 267/267 pass; `npm run build` exit 0;
`node scripts/test-parity.mjs` PARITY OK — files 267, raw/lexical 27,130/27,130,
logical 2,787.

## Deferred (not this wave)

- `W2-MADCHEN-DISCIPLINE-DEFIANCE-01` — when Markus/the Imperator demands a Mädchen
  be disciplined, the player may refuse and threaten to loose her on the Imperator;
  the demand can be withdrawn, but if not dropped the player must carry it out.
  Owner marked this "not affecting the mechanics here"; file for a later wave.
- `tests/e2e/madchen-arena-gameplay.mjs` — the E2E still scripts the inverted
  "win → +8 bloodlust / Feed the ledger" flow; needs a passive-hunger rewrite
  (`W2-MADCHEN-E2E-HUNGER-104-01`). E2E is environment-blocked this session.
