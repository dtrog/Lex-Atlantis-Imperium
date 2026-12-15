# 44 · Wave 40 Integration, Verification & Open Follow-ups — The Cursus Championship Series

Author: integrator (t6). Scope: docs, parity, final lint/test/build and diff review for the Wave 40 Cursus Championship Series. No gameplay balance rule was changed in this pass; the only source edits carried into the final tree are the red-team hardening already made in t5 (`src/game/raceEngine.ts`, `src/game/raceEngine.test.ts`, `src/game/cursusRedTeam.test.ts`).

Source material: `43-ludi-cursus-championship.md` (t1 spec), `43a-cursus-cruelty-brief.md` (t2 rules R1–R9), `43b-cursus-art-brief.md` (t3 HUD/3D/ceremony brief), t4 engine/UI implementation, t5 audit report.

## 1. What shipped (Wave 40)

- **Cursus Championship Series** — three rounds (**The Trial / The Ordeal / The Crown**) against four named rivals drawn from a twelve-rival pool with eight reserves. Non-refundable **120 DA** bond (`CURSUS_BOND_DA`), normal **60 DA** entry + opening wager each round, only the nominated house champion may run, dead champions require a free successor or withdrawal forfeits bond and honours.
- **Scoring and purses** — `CURSUS_POINTS = [10, 6, 4, 2, 1]` for 1st–5th among survivors (DNF `0`); standings rank by points → round wins → best finish → countback → key. Placement purses `60/30/15` (R1), `90/45/20` (R2), `150/80/40/15` (R3) on top of the normal Ludi Cursus prize; **Hilarity dividend** `round(finalHilarity × 0.3)` DA (`0–30`) every Championship round; Round 3 final awards `CURSUS_FINAL_AWARDS = [500, 200, 75]` DA (Champion's / Runner-up / Third) to house racers in the final top three. All-zero points is a no-contest (no title, trophy or awards).
- **Title and trophy** — house champion earns `Cursus Champion, Series N` (`RaceCareer.cursusTitles += 1`, posthumously included) and the house gains the **Golden Cursus** (`houseTitles += 1`, honour row newest first, cap `8`); a rival champion earns only an honour row. `cursusMomentumStart(houseTitles) = clamp(20 + 2 × min(5, houseTitles), 0, 100)` — each trophy adds +2 starting Momentum, capped at +10 at five.
- **Live Hilarity (`0–100`, `RaceEvent.hilarity`)** — written by `interveneInRace`, `unleashHazard`, `doseRacer` and `sabotageRacer`; `Math.round(base × 0.5^priorSame × heat × combo × conditionFactor)` with `heat = 1 + 0.1 × min(6, houseStreak)`, applause combo `1 + 0.1 × min(6, trailingApplauseRun)`, same-kind `0.5^k` decay, **mud** applause `×1.25`, **heat** cruelty/hazards `×1.25`, **night** schemes `×1.5`; final Hilarity `clamp(live + round(comedy/30) + round(humiliation/60), 0, 100)`.
- **Crowd Momentum (`0–100`, persistent per series)** — `clamp(before + round(finalHilarity/10) + swing − booPenalty, 0, 100)` at Championship settlement (`swing` `+10/+5/+2/−4/−8`); the **roar boon** applies only to the house champion at the next `startRace`: Cold `0–24` none, Warming `25–49` `+1/+1`, Roaring `50–74` `+2/+2`, Frenzied `75–100` `+3/+3` Speed/Comedy.
- **43a cruelty, vice and mercy hooks** — `cursusSoftnessBoos` (**Boo Ledger**: `−2` pragmatic, cap `6`, threshold after a run of `≥2`; `−4` sadistic, cap `12`, threshold `≥1`; benevolent counted but waived), `cursusThroneLedger` (mirrors `imperatorScore`), `cursusRoundLedger`, `cursusHazardPreview` (six-hazard spree `1230 DA`, `+69` Hilarity clear / `+87` heat), `cursusOverdoseRisk`, `cursusOverdoseHilarityBonus` (`+6` staggering / `+12` collapse), `tavernForecast`, Championship-only tavern-regular `+1` (cap `200`) and vice-heat `+1` nudges, live Hilarity bands (`cold 0–24` **Stony** · `chuckling 25–49` **Tittering** · `roaring 50–74` **Howling** · `hysterical 75–100` **Hysterical**), `cursusCrowdReaction` and `cursusPostRaceBeat`.
- **3D and HUD** — Polity → Arena `cursus-championship` panel (`cursus-*` test ids); race HUD `race-cursus-banner/steps/momentum`, Laughter Ledger (`race-hilarity*`), condition/byname/throne/vice/tavern/hazard/overdose hooks; `race-ceremony` podium, Golden Cursus prop and laurel shower (`src/components/raceCeremony.ts`), crowd arms/ola/laugh ripple and condition atmosphere in `raceStage.ts`.
- **Save compatibility** — `normalizeCursusChampionship` is total, pure and idempotent; `saveSystem` normalizes `lastRace.hilarity` / `lastRace.cursus` and `raceCareers[*].cursusTitles`; legacy saves read idle and active cards round-trip.

## 2. Files in the Wave 40 slice

New: `src/game/cursusChampionship.ts`, `src/game/cursusChampionship.test.ts`, `src/game/cursusRedTeam.test.ts`, `src/components/raceCeremony.ts`, `src/components/raceArt.ts`, `src/components/CursusGlyphs.tsx`, `docs/plans/living-arena/43-ludi-cursus-championship.md`, `docs/plans/living-arena/43a-cursus-cruelty-brief.md`, `docs/plans/living-arena/43b-cursus-art-brief.md`, this note.

Modified: `src/game/raceEngine.ts`, `src/game/raceEngine.test.ts`, `src/game/saveSystem.ts`, `src/game/types.ts`, `src/game/tavernEngine.ts`, `src/components/RaceTrack3D.tsx`, `src/components/raceStage.ts`, `src/components/PolityView.tsx`, `src/App.tsx`, `docs/arena-breeding-gambling.md` §VII.4, `DOCUMENTATION.md`, `docs/gameplay-complete-guide.md`, `src/game/docParityRegistry.ts`, `src/game/docParityRegistry.test.ts`.

Some of those shared files also carry concurrent work landed on this branch (constitutional core, corridor ledger, rate limits). The integration pass left all unrelated pending changes untouched: `README.md`, `docs/ai-architecture-multi-llm-and-testing.md`, `docs/reviews/improvement-sprint-3/*`, `docs/plans/living-arena/41-arena-refresh.md`, `42-wave39-clean-sand.md`, `43-candidate-ludus-roll-call.md`, and team state under `.agent-teams/`.

## 3. Red-team hardening (t5, carried in final tree)

1. **Non-finite treasury refused at every race money sink** — `startRace` (open and Championship), `placeRaceBet`, `doseRacer` (alcohol), `sabotageRacer`, `unleashHazard` return `ok: false` with the state unchanged when `dinarii` is not finite.
2. **Prototype-key hazard names rejected** — `unleashHazard`, `raceHazardCost` and `cursusHazardPreview` use own-property checks, so `toString`, `__proto__`, `constructor` and `valueOf` no longer produce NaN cost/hilarity/ethics or a bogus hazard entry.
3. **Fabricated races refused** — `resolveRace` returns `ok: false` for a race with no entrants or without the player's entrant, closing a 40 DA consolation payout on a player-less card.

`src/game/cursusRedTeam.test.ts` holds **7** deterministic regression tests: non-finite treasury refusal across all sinks; zero/negative/exact-price boundaries; prototype hazard rejection without charge or corruption; empty-roster and fabricated-race refusal; once-only settlement including save/reload; legacy save idle + active round-trip/tamper; free-applause cap/dividend bound. It is part of the final tree and referenced from the arena guide, DOCUMENTATION.md and the gameplay guide.

## 4. Verification (final tree, t6)

| Gate | Command | Result |
| :--- | :--- | :--- |
| Typecheck | `npm run lint` | **exit 0** (`tsc --noEmit`) |
| Doc parity, docs and Cursus targets | `./node_modules/.bin/tsx --test src/game/docParityRegistry.test.ts src/game/docs.test.ts src/game/arenaDocParity.test.ts src/game/cursusChampionship.test.ts src/game/cursusRedTeam.test.ts src/game/raceEngine.test.ts` | **261 / 261 pass**, exit 0 |
| Full unit suite | `npm test` | **1891 / 1891 pass**, 0 fail, exit 0 (13.5 s) |
| Production build | `npm run build` | **exit 0** — 202 modules, built in 1.44 s; only the existing >500 kB chunk-size warning (`dist/assets/index-*.js` 3,048.25 kB, gzip 860.36 kB) |

The Cursus unit coverage is `cursusChampionship.test.ts` (15 pure tests) plus `raceEngine.test.ts` (41 tests in total, 20 added by Wave 40) and the 7 red-team regressions. The existing race E2E `T3-20` was last run on GPU by t5 (PASS 1/1); E2E was not re-run in t6 because only documentation changed after t5's green tree.

## 5. Open follow-ups (not changed in this pass)

### F1 — HIGH, pre-existing: risk-free track-betting money printer

`placeRaceBet` accepts unlimited repeated tickets at locked odds, while `interveneInRace('decapitate', …)` is free and removes a rival. The player can therefore back their own champion to Win and then decapitate every rival. Verified on the final tree with a throwaway `tsx` probe (no code changes):

- Start with `dinarii = 10000`, `startRace(player, 50)` → `9890`. Ten `placeRaceBet(state, playerKey, 500, 'win')` tickets at locked odds **2.28** cost `5000 DA` (treasury `4890`). Four free decapitations leave the player the sole survivor (`hazards: []`, live hilarity `36`).
- `resolveRace` pays ten × `1140 DA` = **11400 DA** on the bets (**+6400 DA** bet profit) plus an `850 DA` open-race prize; final treasury **17140 DA**, i.e. **+7140 DA** against the starting 10000 (bet profit `6400`, race returns `850 − 60 entry − 50 opening wager = 740`). A single ticket returns **+1380 DA** overall (`+640` bet profit, `+740` race returns).
- The same path works in Championship rounds, where the Hilarity dividend and final awards stack on top. Thinned fields have the same defect (e.g. Place tickets on every surviving entrant).

**Why not fixed here:** closing it requires a design decision that rewrites documented §VII.2 odds-lock/ticket rules (for example one ticket per market or per entrant, re-pricing sure-thing markets after eliminations, or charging for eliminations), which is outside the t6 docs/integration scope. The odds rules in §VII.2 are deliberately unchanged. Follow-up tests should pin the chosen cap/pricing at the engine level.

### F2 — LOW, pre-existing legacy path: `interveneInRace(..., 'unleash_beast')` grants free Hilarity without a hazard

The legacy `unleash_beast` intervention branch appends an applause intervention and Hilarity (base `4`, `0.5^k` repeat decay) but never adds an entry to `race.hazards`. Probe: six calls on the final tree cost **0 DA**, leave `hazards: []` with `starvingHellhound: true`, and raise live Hilarity to **11** (final `12` after the funny field). In a Championship round that can raise the Hilarity dividend even though no hound runs; the `30 DA` dividend cap and decay bound it. It is not reachable from the race HUD (which uses `unleashHazard`). Follow-up: route the legacy kind through the hazard pipeline or remove the branch, then add a regression that hilarity from this path requires a real hazard.

### F3 — INFO, spec wording: §3.3 DNF/Momentum sentence contradicts the adopted formula

The spec sentence “a DNF can never raise Momentum above `before`” contradicts its own formula and spec test 14 (also flagged as 43a audit note A1). The implementation and the arena guide follow `momentumAfter = clamp(before + round(finalHilarity/10) − 8 − booPenalty, 0, 100)`: with `finalHilarity ≥ 90` a DNF can net **+1** (`90–94`) or **+2** (`95–100`) Momentum. The guide's wording (“a DNF gains at most +2 Momentum, only on a 90+ hilarity round”) describes the shipped engine. Follow-up: correct the sentence in `43-ludi-cursus-championship.md` (docs-only); no code change is implied unless the design intends DNF to be strictly non-positive, in which case the formula and tests 14 would need a deliberate change.

### F4 — INFO residuals

- `race.id` still embeds `Date.now()` (pre-existing); settlement itself is deterministic and the once-only test strips only that wall-clock suffix.
- A non-finite `dinarii` already inside an imported save is repaired to a finite value by `normalizeCampaign` on load; the new guards return NaN-in/NaN-out unchanged for a raw un-normalized in-memory state rather than mutating it.
- E2E: t4/t5 report existing race E2E `T3-20` passing on GPU; no Cursus-specific browser E2E was added in this sprint (unit/engine coverage only).

## 6. Documentation changes in this pass (t6)

- `docs/arena-breeding-gambling.md` §VII.4: added the red-team hardening paragraph, the known-seams/open-follow-ups paragraph, and `src/game/cursusRedTeam.test.ts` to the coverage line; all pinned parity literals preserved.
- `DOCUMENTATION.md`: added the **Wave 40 — The Cursus Championship Series** feature bullet, extended the arena-guide row, and added the Wave 40 parity narrative for the `arena-cursus-championship` registry row.
- `docs/gameplay-complete-guide.md`: added the Wave 40 **Cursus Championship Series** feature bullet before §VIII.
- `src/game/docParityRegistry.ts` / `docParityRegistry.test.ts`: the `arena-cursus-championship` row (added by t4/lead) remains the parity contract and passes unchanged in t6.
