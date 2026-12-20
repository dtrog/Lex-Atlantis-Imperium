# 45 · Wave 41 — The Stewards' Inquiry (Wave 40 follow-ups closed)

Scope: close the open follow-ups recorded in `44-wave40-integration-and-open-followups.md` — F1 (HIGH), F2 (LOW), F3 (INFO). Design decision on F1: **any recorded intervention voids the race's book at settlement**.

## F1 — risk-free track betting closed ("The Stewards' Inquiry")

**Was:** `placeRaceBet` accepted unlimited tickets at locked odds while `interveneInRace('decapitate', …)` was free. Backing the house champion then decapitating every rival returned a guaranteed `stake × odds`; the opening wager was also doubled into the winning prize, so a maxed 1000 DA wager was a second risk-free premium.

**Now (design rule):** the tote prices a race left to run itself. If any intervention is recorded in `race.interventions` — aid, beat, humiliate, nourish, motivate, enter_track, decapitate, familicide, any dose, any sabotage, or a bought hazard — the stewards **void the book** at settlement in `resolveRace`:

- every side ticket (`race.bets`) is refunded with **no winnings**: `won: false`, `payout = stake` (stake returned; nothing on top);
- the opening wager (`race.wager`) is **returned to the treasury** and the `2 × wager` term is dropped from the winning prize formula (no double premium);
- the briefing says the side book was voided and the opening wager returned;
- a race with **no recorded interventions** settles exactly as before: odds lock at placement, `payout = round(stake × locked odds)` on the winner, opening wager counted per the documented formula.

Net: a bet + decapitation round trip returns the stakes and nothing more; the ordinary purse still pays on a manipulated win. The rule is symmetric across open races and Cursus Championship rounds.

## F2 — legacy `unleash_beast` now puts a real hazard on the track

`interveneInRace(campaign, 'unleash_beast', …)` adds `HAZARD_DEFS.hellhound` to `race.hazards` when absent (never duplicated) alongside `starvingHellhound: true` and the Hilarity write. The legacy path's Hilarity therefore requires a hound that actually runs.

## F3 — spec wording fixed

`43-ludi-cursus-championship.md` §3.3 now reads: "a DNF gains at most +2 Momentum, and only on a 90+ hilarity round" — matching the formula `momentumBefore + round(finalHilarity / 10) − 8 − booPenalty` and the shipped tests.

## Files

- `src/game/raceEngine.ts` — `bookVoided` (top of `resolveRace`), void branch in the bets mapping, wager refund + dropped wager term in the prize, void/wager notes in the settlement briefing; hellhound hazard in the legacy `unleash_beast` branch.
- `src/game/raceEngine.test.ts` — 3 new regression tests (void+refund, opening-wager premium parity, legacy hellhound hazard once) and one Cursus settlement expectation updated for the returned wager.
- `docs/arena-breeding-gambling.md` §VII.2 (Odds Lock & Stewards' Inquiry bullet; formula caveat; Wave 41 follow-up closure paragraph), `docs/gameplay-complete-guide.md` (Wave 40 bullet follow-up line), `docs/plans/living-arena/43-ludi-cursus-championship.md` §3.3.

## Verification

- `npm run lint` — clean
- `npm test` — **1895 / 1895 pass**, 0 fail
- `npm run build` — passes (chunk-size warning only)
