# 43 · Ludi Cursus Championship Series — Implementation-Ready Spec (Wave 40 candidate)

**Status:** design spec, task t1 of the *ludi-cursus-sprint*. This pass writes documentation only; no game code is edited. Downstream: t2 (cruelty/vice/mercy brief) and t3 (3D/HUD art brief) extend this document; t4 implements; t5 verifies and red-teams.
**Baseline read:** `src/game/raceEngine.ts` (1328 lines), `src/components/PolityView.tsx` racing panel (lines ~4530–4689), `RaceTrack3D.tsx`, `App.tsx` race handlers, `src/game/types.ts` race types, `src/game/saveSystem.ts` race normalizers, `src/game/raceEngine.test.ts`, `docs/arena-breeding-gambling.md` §IV and §VII, and plans 37/40/41/42/43-candidate. Anchors are symbol names as well as line numbers; re-read before editing.
**One-sentence pitch:** *Three races, one laurel* — the sovereign proclaims a three-round Cursus Championship against four named rival champions, enters a single house champion, plays the mob's **live Hilarity** with comedy, cruelty and vice, carries **Crowd Momentum** from round to round, and crowns a **Cursus Champion** who takes the **Golden Cursus** trophy.

---

## 1. Scope of this increment

1. **Cursus Championship Series**: three rounds, fixed championship card (1 house champion + 4 named rivals), points table, per-round placement purses, hilarity dividend, final series awards, title and trophy.
2. **Live Hilarity + Crowd Momentum**: a deterministic, event-driven hilarity meter on every race, converted in Championship rounds into a small DA dividend and into persistent Momentum with concrete in-race teeth (the *roar boon*). It rewards live streaks (applause runs and the house win streak), comedy (acts + the funny field) and cruelty (blood, hazards, humiliation).
3. **Track-condition card**: the three Championship tracks are fixed at proclamation and interact with hilarity and with the existing pace rules; byname/career boons come in unchanged through `listRaceEntrants`.
4. **Persistence**: one new optional `CampaignState` field (`cursusChampionship`), two optional `RaceEvent` fields (`hilarity`, `cursus`) and one optional `RaceCareer` field (`cursusTitles`), all legacy-safe.

**Non-goals (do not touch):** open-race economy, spectacle/prize/odds/hazard/dose/sabotage formulas, byname thresholds or boons, `raceRecord` field semantics, `arenaShow.ts` / `CombatArena3D` / Ludus Magni season / arena circuit, new 3D scenes (t3 brief), new cruelty actions (t2 brief may extend the action table), server endpoints. Rival entrants still never write `raceCareers` or the Libitinarius ledger.

---

## 2. The Championship

### 2.1 Rounds and the track card

`CURSUS_ROUNDS` (in new `src/game/cursusChampionship.ts`):

| Round | id | Name | Race title (`RaceEvent.title`) |
| :---: | :---: | :--- | :--- |
| 1 | `1` | **The Trial** | `Cursus Championship — Round 1 of 3: The Trial` |
| 2 | `2` | **The Ordeal** | `Cursus Championship — Round 2 of 3: The Ordeal` |
| 3 | `3` | **The Crown** | `Cursus Championship — Round 3 of 3: The Crown` |

**Track card.** At proclamation the three round conditions are fixed and visible for the whole series: `conditions = cursusConditionCard(series, campaign.cycle)` = the three successive entries of `RACE_CONDITION_SEQUENCE = ['clear', 'mud', 'heat', 'night']` starting at `(series + cycle) mod 4` (always three *different* tracks; the fourth is left out). Example: series 1 at cycle 1 → `heat`, `night`, `clear`; series 1 at cycle 0 → `mud`, `heat`, `night`.
- While a Championship is active, `raceConditionFor(campaign)` returns `championship.conditions[round - 1]` (the panel's existing *Next track* line and the race HUD therefore stay truthful with no extra plumbing). When no Championship is active it keeps today's formula `RACE_CONDITION_ORDER[(cycle + racesHeld) % 4]`.
- `RACE_CONDITION_SEQUENCE` lives in `cursusChampionship.ts`; `raceEngine.ts` imports it in place of its private `RACE_CONDITION_ORDER` (one source of truth). `RACE_CONDITIONS` is untouched.
- Cycle changes between rounds do **not** change the card; only a new proclamation draws a new one.

### 2.2 Entry rules and proclamation

`proclaimCursusChampionship(campaign, championKey)` in `raceEngine.ts`. The UI gates the panel with the existing `canAccessStageFeature(campaign, 'ludi_cursus')` (Domus/Hegemon); the engine adds no stage gate (same as `startRace`).

Proclamation **fails** (returns `{ state: campaign, ok: false, message }`, same reference, no mutation) when:

| Check (in this order) | Message |
| :--- | :--- |
| `getCursusChampionship(campaign).phase === 'active'` | `A Cursus Championship is already underway. Finish it or withdraw first.` |
| `campaign.lastRace?.status === 'running'` | `A race is already running.` |
| `championKey` is not in `listRaceEntrants(campaign)` | `That racer is not on your roster.` |
| `!Number.isFinite(campaign.dinarii)` or `campaign.dinarii < 120` | `The Cursus Championship bond costs 120 DA.` |

**On success it charges a one-time, non-refundable bond of `CURSUS_BOND_DA = 120` DA** and writes:
- `series = previous.series + 1` (0 when the field has never existed → Series 1), `phase: 'active'`, `round: 1`.
- `championKey`, `championName` from the chosen entrant (the racer currently selected in *Your Racer*).
- `activeRivalKeys` = the four starting rivals for this series, in lane order; `reserveKeys` = the other eight, in substitution order (§2.3).
- `conditions = cursusConditionCard(series, campaign.cycle)`.
- `standings` = five rows (`champion` with `house: true`, four rivals with `house: false`), each `finishes: [0,0,0]`.
- `momentum = cursusMomentumStart(houseTitles)` = `clamp(20 + 2 × min(5, houseTitles), 0, 100)` → 20 for a fresh house, up to 30 at five Golden Cursus trophies.
- `lastResult: null`; `honours` and `houseTitles` preserved.
- Message: `The Cursus Championship Series {series} is proclaimed. {championName} carries the house colours. Round 1 of 3 — The Trial.`

**While a Championship is active:**
- Every `startRace` call is the next Championship round: the field is **only** `[your champion, ...the four active rivals]` (no other household racers are fielded, and rivals are rebuilt fresh each round).
- `startRace(campaign, otherHouseholdKey, …)` is refused: `Only {championName} carries the house colours in this Championship.`
- Open (non-Championship) races are not available until the series concludes or is withdrawn.
- Normal entry fee (`60 DA`), opening wager clamp (`10–1000`), side bets, hazards, doses, sabotage and all interventions are unchanged. The wager/fee math in `startRace` is the existing code path.

### 2.3 The named rivals — `CURSUS_RIVALS` (12)

Rivals are static data in `cursusChampionship.ts` (no RNG, no wall clock). Key = `rival:cursus_<slug>`; the `rival:` key prefix keeps them out of `raceCareers`, `removeRacerEntity` and the Libitinarius ledger exactly like today's `rival:0…`. Each round builds a fresh `RaceEntrant` from the profile (alive `true`, `humiliation: 0`, `doses: 0`, `withdrawal: 0`, `spectacleTags: [kind, 'rival', 'cursus', ...extra]`, `model: 'beast'` for beast/hybrid and `'humanoid'` for child/slave). `entrantNote` = the blurb.

| # | slug | Name | Kind | Spd | Sta | Comedy | Fat | Hunger | Extra tags | Colours (fur/skin, barding, eye) |
| :-: | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- | :--- |
| 0 | `numidian_storm` | Numidian Storm | beast | 64 | 56 | 8 | 12 | 18 | — | `0xc9a15a / 0x6b1f24 / 0xffb347` |
| 1 | `vat_born_bicorn` | The Vat-Born Bicorn | hybrid | 58 | 72 | 24 | 22 | 15 | `spliced` | `0x6d8f7a / 0x2f4a3c / 0x9dff6e` |
| 2 | `patricians_tears` | The Patrician's Tears | child | 54 | 48 | 30 | 14 | 10 | `fearful` | `0xe0b48c / 0x6a4c93 / 0x8fd3ff` |
| 3 | `debt_bound_dancer` | The Debt-Bound Dancer | slave | 58 | 56 | 24 | 46 | 24 | — | `0x9a6b4f / 0xb8862f / 0xd9d2c5` |
| 4 | `bronze_bucephalus` | Bronze Bucephalus | beast | 66 | 50 | 6 | 10 | 20 | — | `0xb87333 / 0x3b2a1a / 0xffd36e` |
| 5 | `gilded_wretch` | The Gilded Wretch | slave | 52 | 62 | 28 | 58 | 12 | — | `0xd8b37a / 0xd4af37 / 0xfff1a8` |
| 6 | `consuls_shame` | The Consul's Shame | child | 54 | 46 | 32 | 18 | 14 | `fearful` | `0xe6c1a0 / 0x8c2f36 / 0x9ecfff` |
| 7 | `spliced_senator` | The Spliced Senator | hybrid | 56 | 68 | 20 | 26 | 22 | `spliced` | `0x8f7fae / 0x3a2c5a / 0xc8ff7a` |
| 8 | `red_sands_courser` | Red Sands Courser | beast | 62 | 58 | 12 | 16 | 28 | — | `0xa14a2a / 0xd4a44a / 0xff6b3d` |
| 9 | `twin_fanged_horror` | Twin-Fanged Horror | hybrid | 60 | 64 | 26 | 20 | 30 | `monstrous` | `0x4f6b5a / 0x7a1f2b / 0xff3a24` |
| 10 | `starving_auditor` | The Starving Auditor | slave | 56 | 46 | 18 | 6 | 60 | — | `0xbfa58f / 0x4b4b55 / 0xd0e0ff` |
| 11 | `unclaimed_urchin` | The Unclaimed Urchin | child | 50 | 54 | 26 | 12 | 20 | — | `0xd1a37a / 0x2e6f73 / 0xb3ffe6` |

Blurbs (`entrantNote`): 0 *A desert champion bought at a price no honest man pays.* · 1 *Two hearts, one horn, no dignity.* · 2 *A rival house's least favourite child, weeping for the crowd.* · 3 *Heavy with debt and banquet scraps; the mud loves them.* · 4 *Gilded hooves and a temper that burns out fast.* · 5 *Overfed, overdressed, over here for the mob's amusement.* · 6 *A disgraced house runs its own blood for a chance at the laurel.* · 7 *Votes for itself; gallops on a committee of legs.* · 8 *A half-starved racer that sprints on spite.* · 9 *The Colosseum's rejected darling, all fang and farce.* · 10 *Has not eaten since the last audit; runs early, collapses late.* · 11 *Nobody's heir; everybody's underdog.*

**Draw for series `n`:** `start = ((n - 1) * 4) mod 12`. `activeRivalKeys` = pool indices `start, start+1, start+2, start+3` (in that lane order, lanes 2–5 after your champion in lane 1). `reserveKeys` = the remaining eight in cyclic order `start+4 … start+11`. So Series 1 fields #0–#3 with reserves #4–#11; Series 2 fields #4–#7 with reserves #8–#11,#0–#3; Series 3 fields #8–#11; Series 4 starts again at #0.

**Deaths and substitutions.** Resolve at the end of each round (rounds 1 and 2 only): any active rival with `alive === false` (decapitated, overdosed, dragged down by a hazard, caught by a familicide aimed at rival children) is replaced in its lane slot by the next key popped from the front of `reserveKeys`. The new rival starts at 0 points. The fallen rival **stays on the standings board** with their earned points and a DNF (0) for that round; they can still be crowned posthumously. Eight reserves cover the worst case (four rival deaths in round 1 + four in round 2 = 8); round-3 deaths need no substitute. Defensive fallback for a corrupt save with no reserve left: drop the dead key from `activeRivalKeys` and let `startRace` fill short lanes with the legacy `rivalEntrant(cycle, i)` (its `rival:i` key is upserted into the standings as non-house at settlement).

### 2.4 Starting a Championship round

`startRace(campaign, playerKey, wager, unleashHellhound)` keeps its signature. When `champ.phase === 'active'`:
1. If `championKey` is not in the freshly built `listRaceEntrants(campaign)` (dead, decapitated, consumed, untamed): refuse `{ok:false}` with `{championName} can no longer run. Nominate a successor before Round {round}.` — no fee is charged.
2. If `playerKey !== championKey`: refuse with `Only {championName} carries the house colours in this Championship.` — no fee.
3. Field = `[championEntrant, ...activeRivalKeys.map(k => cursusRivalEntrant(k))]`, in that order (lane 1 is the house champion). No other household racers, no generic `rivalEntrant` fillers while four active rivals exist.
4. **Roar boon** (§3.4): add the momentum tier's `speed` and `comedy` to the champion entrant (`clamp` 5–100 / 0–100) and append ` The roar carries them: +N Speed, +N Comedy.` to `entrantNote` when N > 0. Rivals get nothing.
5. Fee and wager: existing `60 DA + clamp(wager, 10, 1000)` up-front charge; existing `purse: 300 + racesWon × 40`; existing `imperatorPresent`, `imperatorMood`, `crowdChant`, `hazards`, `bets`. `starvingHellhound = unleashHellhound`; `hazards = unleashHellhound ? [hellhound] : []` exactly as today.
6. Race fields: `title` from §2.1; `condition = raceConditionFor(campaign)` (= card condition for this round); `cursus: { series: champ.series, round: champ.round }`; `hilarity` = 0, or the pre-race hellhound gain (§3.2) when `unleashHellhound` is true.
7. Message: `Race started with {championName}. Cursus Championship Round {round} of 3: {RoundName}.` (open races keep `Race started with {name}.`).

The round counter (`champ.round`) advances only at settlement; `proclaim`, `nominate` and `abandon` mutations must not be available while `lastRace.status === 'running'`.

### 2.5 Points, standings and tiebreaks

**Points table** `CURSUS_POINTS = [10, 6, 4, 2, 1]` for 1st–5th **among survivors**; a racer with `alive === false` scores **0** (DNF). Because `resolveRace` ranks living racers ahead of dead ones in `finish`, a survivor's place is `finish.indexOf(key) + 1`; a dead racer's is `0`.

| Official place | 1st | 2nd | 3rd | 4th | 5th | DNF / out |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: |
| Points | **10** | **6** | **4** | **2** | **1** | **0** |

- `CursusStanding.finishes` is always a 3-slot array indexed by round − 1: `0` = did not race or did not finish, `1..5` = finishing place among survivors. Points are derived: `cursusStandingPoints(finishes) = Σ cursusPointsForPlace(f)`. Maximum 30 points (three wins); a full board holds ≤ 15 rows in valid play (1 house + 12 rivals at most; cap 16).
- Every entrant in the round gets its `finishes[round − 1]` written at settlement; a missing row is upserted (`house = !key.startsWith('rival:')`). A nominated successor is upserted at nomination with `finishes: [0,0,0]`, `house: true`.
- **Rivals may win the series.** The champion is simply the top-ranked row after Round 3.
- **Posthumous champion.** A dead racer keeps their points and can be crowned *in absentia*. The house still receives the trophy and Champion's Purse; the title is written to the dead racer's `RaceCareer`.

**Final (and live display) ranking — `rankCursusStandings(standings)`**, a pure function returning `CursusRankedStanding[]` sorted by this total, transitive order:
1. total **points** descending;
2. **round wins** (count of finishes equal to 1) descending;
3. **best finish** ascending (lowest non-zero finish; 6 when none);
4. **countback**: sum of `(finish === 0 ? 6 : finish)` over the three slots, ascending (lower is better);
5. entrant `key` ascending by `localeCompare` (stable, arbitrary fallback).

**No-contest rule:** if every row has 0 points after Round 3 (nobody survived a race), no champion is crowned: the series closes with `championKey: null`, no title, no trophy, no series awards, and an honour row with `house:false`, `championKey:null`.

### 2.6 Purses

**Costs:** 120 DA bond once; then each round the ordinary 60 DA entry + opening wager (clamped 10–1000) paid up front.

**Incoming each round** (all added to `dinarii` at settlement):
1. **The normal Ludi Cursus prize** — exactly today's formula: win `round((purse + 250 + round(spectacle × 2) + wager × 2) × boredomPenalty × (1 + streakBonus) × favorMultiplier)`; loss `min(round(spectacle × 2), 59)`; plus existing bet payouts. Unchanged; `race.prizePaid` still reports only this.
2. **Championship placement purse** — paid to the house champion by finishing place (`CURSUS_ROUNDS[r − 1].placementPurse`, DNF pays 0):

| Place | Round 1 · The Trial | Round 2 · The Ordeal | Round 3 · The Crown |
| :--- | :-: | :-: | :-: |
| 1st | **60** | **90** | **150** |
| 2nd | **30** | **45** | **80** |
| 3rd | **15** | **20** | **40** |
| 4th | 0 | 0 | 15 |
| 5th | 0 | 0 | 0 |
| DNF / out | 0 | 0 | 0 |

3. **Hilarity dividend** — `round(finalHilarity × 0.3)` DA, i.e. **0–30 DA**, paid whatever the champion's placing (even DNF), based on the final hilarity of §3.3.

**Final series awards** — paid once at the Round 3 settlement to **each house racer in the final top three** (rank 1/2/3 of `rankCursusStandings`):

| Final rank | Award |
| :---: | :--- |
| 1st (Cursus Champion) | **Champion's Purse 500 DA** + the Golden Cursus + title |
| 2nd | **Runner-up's Purse 200 DA** |
| 3rd | **Third Laurel 75 DA** |

Rival ranks earn the house nothing. Example: a dead former champion ranked 1st and a successor ranked 3rd pays 500 + 75. `CURSUS_FINAL_AWARDS = [500, 200, 75]`.

**Bounds:** all new amounts are non-negative integers; no championship path may make `dinarii` non-finite; the dividend alone can never exceed half a round's entry fee. The bond is never refunded (including withdrawal).

### 2.7 The title and the trophy

- **Title:** `Cursus Champion, Series {n}` — held by the racer ranked 1st after Round 3 when that racer is a house racer (including posthumous). Recorded as `RaceCareer.cursusTitles += 1` on the champion's career (`RaceCareer.cursusTitles?: number`, default/absent = 0) and on the house honour roll. Racer line and Hall of the Course append `Cursus Champion ×N`. It does **not** change `raceBynameFor` or `raceCareerBoon` (bynames stay earned by career thresholds).
- **Trophy:** **The Golden Cursus** — literally a gilded chariot wheel wreathed in laurel, one per house championship. Each adds an honour row with `house: true`; `houseTitles` is the all-time count (not capped).
- **Trophy teeth:** `cursusMomentumStart(houseTitles)` adds **+2 starting Momentum per Golden Cursus, capped at +10 (five trophies)** to every future series: fresh house starts at 20 (Cold), one trophy at 22, five or more at 30 (Warming, so the champion begins the first round with +1 Speed / +1 Comedy from the roar boon).
- A rival champion earns the title only in the honour row (`house: false`, `championKey` = rival key, `championName`); no trophy, no purse, no career record.
- Withdrawing or a no-contest never awards the title or the trophy.

`CursusHonour` rows are newest first, capped at **8** (`CURSUS_HONOUR_CAP`); dropped oldest rows never reduce `houseTitles`.

### 2.8 Succession, withdrawal and abandonment

**`nominateCursusChampion(campaign, newKey)`** — allowed only when a Championship is active and no race is running:
- Refuse if the current champion is still in `listRaceEntrants(campaign)`: `{championName} can still run. The house does not change horses mid-Cursus.`
- Refuse if `newKey` is not in `listRaceEntrants(campaign)` (`That racer is not on your roster.`) or equals the current key (`They already carry the house colours.`).
- Otherwise set `championKey`/`championName` to the new racer and upsert their standing `{ key, name, house: true, finishes: [0,0,0] }`. Free. The predecessor keeps their own points and rows. The successor inherits no points but the house Momentum carries over.
- Message: `{newName} takes up the house colours for Round {round} of 3.`

**No successor exists** (no eligible household racer remains): the house cannot start the next round; the only exit is withdrawal. The UI keeps the Withdraw button visible whenever no eligible successor is listed.

**`abandonCursusChampionship(campaign)`** — active championship + no race running only:
- No refund, no title, no trophy, no awards. Prepend honour `{ series, cycle: campaign.cycle, championKey: null, championName: '', house: false, points: 0, momentum: currentMomentum }`, keep `houseTitles`, set `lastResult = { kind: 'abandoned', series, round, cycle }`, then reset to the idle shape (§5).
- Message: `The house withdraws from the Cursus Championship. The bond and all honours are forfeit.`
- Not active → refuse `No Cursus Championship is underway.`

---

## 3. Live Hilarity and Crowd Momentum

Two meters, two scopes:
- **Hilarity** is *live and per race*: `RaceEvent.hilarity`, integer **0–100**, missing/legacy = 0. It is shown in the race HUD (t3) and changes on every accepted intervention, hazard, dose or sabotage.
- **Momentum** is *persistent and per series*: `CursusChampionship.momentum`, integer **0–100**. It rises or falls at round settlement and gives the house champion the *roar boon* at the next round start.

### 3.1 Hilarity starts at 0
- `startRace` writes `hilarity: 0` (or the pre-race hellhound gain, below). No hilarity is granted for merely opening the race or for the passage of time; the engine has no wall-clock events.
- Open races track hilarity too (same mutators, same HUD hook) but never pay a dividend or touch Momentum.

### 3.2 The live action table and gain formula

`CURSUS_HILARITY_BASE: Record<RaceInterventionKind, number>`:

| Category | Action (`RaceInterventionKind`) | Base hilarity |
| :--- | :--- | :-: |
| **applause** | `decapitate` | **14** |
| applause | `familicide` | **20** |
| applause | `humiliate` | **8** |
| applause | `enter_track` | **8** |
| applause | `beat` | **6** |
| applause | `unleash_beast` (via `interveneInRace` → hellhound) | **4** |
| **scheme** | `dose_alcohol` · `dose_nectar` | **5** each |
| scheme | `dose_soma` · `dose_dust` | **1** each |
| scheme | `sabotage_alcohol` · `sabotage_comfort` | **6** each |
| scheme | `sabotage_chemical` | **4** |
| **mercy** | `aid` · `nourish` | **−3** each |
| mercy | `motivate` | **−2** |

`CURSUS_HAZARD_HILARITY: Record<RaceHazardKind, number>` (all **applause**; passed as `kind:'unleash_beast'` + `hazardKind`): `hellhound 4`, `mauling_beast 8`, `breeding_beast 12`, `angry_spouse 10`, `ravens 8`, `cannibals 12`.

**`cursusHilarityAct(args)`** — pure, in `cursusChampionship.ts`:
```ts
cursusHilarityAct({
  kind: RaceInterventionKind,          // intervention being applied
  hazardKind?: RaceHazardKind,         // only for unleashHazard()
  priorKinds: RaceInterventionKind[],  // race.interventions.map(i => i.kind) BEFORE this act
  priorSameHazard?: number,            // race.hazards already holding this hazardKind (0 in valid play)
  houseStreak: number,                 // prior raceRecord.streak (consecutive wins before this race)
  condition: RaceConditionId,          // race.condition ?? 'clear'
}): number
```
- `base = hazardKind ? CURSUS_HAZARD_HILARITY[hazardKind] : CURSUS_HILARITY_BASE[kind]` (0 for unknown).
- `category`: **mercy** = {aid, nourish, motivate}; **scheme** = every `dose_*` and `sabotage_*`; everything else with a base is **applause**.
- `trailing` = number of consecutive **applause** entries at the end of `priorKinds` (a mercy or scheme act breaks the run).
- `priorSame` = `hazardKind ? (priorSameHazard ?? 0) : priorKinds.filter(k => k === kind).length` (hazard repeats is by hazard kind, not by the shared `unleash_beast` id).
- `heat = 1 + 0.1 × min(6, max(0, houseStreak))`.
- `combo = 1 + 0.1 × min(6, trailing)` (applause only).
- `conditionFactor` (see §4.1): 1.25 for applause in `mud`; 1.25 for the cruelty acts `decapitate`, `familicide`, `unleash_beast` (including hazards) in `heat`; 1.5 for scheme acts in `night`; otherwise 1.

```
base < 0                      → gain = base                    (mercy cools; no decay, no factors)
base > 0, category = applause → gain = Math.round(base × 0.5^priorSame × heat × combo × conditionFactor)
base > 0, category = scheme   → gain = Math.round(base × 0.5^priorSame × heat × conditionFactor)   (no combo)
base = 0                      → gain = 0
```

**Applying it:** every accepted mutator computes one gain from the race state *before* the act is appended, then writes
`hilarity = clamp((race.hilarity ?? 0) + gain, 0, 100)` on the race it returns. Called from: `interveneInRace` (all branches, including its own `unleash_beast` branch), `unleashHazard` (with `hazardKind` and `priorSameHazard` = count of that hazard already in `race.hazards`), `doseRacer`, `sabotageRacer`; `houseStreak = getRaceRecord(campaign).streak ?? 0`; `condition = race.condition ?? 'clear'`; `priorKinds` = current `race.interventions.map(i => i.kind)`. Refused actions (not enough coin, duplicate hazard, dead target, already running) never change hilarity.
- `startRace(..., unleashHellhound = true)` writes the hound's own gain with `hazardKind:'hellhound'`, `priorKinds: []`, `priorSameHazard: 0`: `round(4 × heat × conditionFactor)` (≤ 8). The pre-race hound is not in `interventions`, so it neither counts toward nor breaks the later applause run.
- Repeated acts of the same kind halve: e.g. `humiliate` on a clear track with streak 0 pays 8, then 4, then 2, then 1… so button-mashing cannot fill the meter; variety, a trailing run and a house win streak pay best.
- **Worked gains (clear unless stated, `priorKinds` shown before the act, streak 0):** `humiliate` → 8 · `humiliate` after `['humiliate']` → 4 · `beat` after `['humiliate']` → round(6 × 1.1) = 7 · `decapitate` after `['humiliate','enter_track']` → round(14 × 1.2) = 17 · `decapitate` with streak 3 → round(14 × 1.3) = 18 · `humiliate` on **mud** → round(8 × 1.25) = 10 · `decapitate` on **heat** → round(14 × 1.25) = 18 · `decapitate` on **night** → 14 · `dose_alcohol` on **night** → round(5 × 1.5) = 8 · `sabotage_alcohol` on **night** after `['humiliate','humiliate']` → 6 × 1.5 = 9 · hazard `cannibals` on **heat** → round(12 × 1.25) = 15 · `aid` with streak 6 on night → −3 (never below 0 in total).

### 3.3 Resolution: final hilarity, dividend, Momentum

At `resolveRace`, using the existing settlement totals `comedy` (Σ entrant comedy + hazard comedy) and `humiliation` (Σ entrant humiliation + hazard humiliation):
```
finalHilarity = clamp((race.hilarity ?? 0) + Math.round(comedy / 30) + Math.round(humiliation / 60), 0, 100)
resolved.hilarity = finalHilarity          // written on every resolved race
```
The two static terms are the *funny field*: high-comedy entrants (inbred/monstrous stock, overfed or starving slaves, comedic gear, career comedy boons) and accumulated humiliation pay even with no button pressed. Hilarity never feeds `spectacle`, `imperatorScore`, `prizePaid` or any odds — those formulas are untouched (open-race parity tests stay valid because they never read hilarity).

**Only in a Championship round** (`race.cursus` matches the active series and round):
```
dividend      = Math.round(finalHilarity × 0.3)                                   // 0–30 DA, paid always
swing         = place === 1 ? +10 : place === 2 ? +5 : place === 3 ? +2 : place === 4 ? −4 : −8   // place 0 (DNF) → −8
momentumAfter = clamp(momentumBefore + Math.round(finalHilarity / 10) + swing, 0, 100)
```
`place` is the house champion's place that round (0 for DNF). Max gain per round is +20 (hilarity 100 + a win); a DNF gains at most +2 Momentum, and only on a 90+ hilarity round. The final round also updates Momentum (recorded in the honour and `lastResult`) before the series resets.

### 3.4 Momentum tiers and the roar boon

`cursusMomentumTier(momentum)` (pure; non-finite → Cold):

| Momentum | id | Tier | Roar boon to the house champion at the next round start |
| :--- | :--- | :--- | :--- |
| 0–24 | `cold` | **Cold** | none |
| 25–49 | `warming` | **Warming** | **+1 Speed, +1 Comedy** |
| 50–74 | `roaring` | **Roaring** | **+2 Speed, +2 Comedy** |
| 75–100 | `frenzied` | **Frenzied** | **+3 Speed, +3 Comedy** |

Applied once to the champion's race-local entrant at `startRace` (§2.4 step 4); it never modifies `raceCareers`, `listRaceEntrants` or persistent roster stats. The HUD/panel prints `Crowd momentum {momentum}/100 · {Tier}` and the boon (or `no favour`).

### 3.5 What the hook deliberately does not do
- It does not alter the 10-segment simulation, finish order, prize formula, odds or spectacle; it is a settlement-time reward plus the start-of-round roar boon.
- It does not reward repeating one button (0.5^k decay), and mercy does not build applause.
- It does not introduce RNG: every value is derived from the campaign/race state, so `resolveRace(startedState)` is deterministic and may be previewed twice.

---

## 4. Interactions

### 4.1 Track conditions

| Condition | Existing pace rule (untouched) | New Championship/hilarity interaction |
| :--- | :--- | :--- |
| **Clear Skies** `clear` | none | none — the honest baseline |
| **Churned Mud** `mud` | fatness ×0.12 + 2 for beast/hybrid per segment | **applause acts ×1.25 hilarity**: the mob laughs at every mud-caked stumble. Fat, funny rivals (*Gilded Wretch*, fatness 58; *Debt-Bound Dancer*, 46) and beasts pay for the extra laughter in pace |
| **Imperial Heat** `heat` | −4 per segment after segment 5 for everyone | **cruelty acts ×1.25 hilarity**: `decapitate`, `familicide`, any `unleash_beast`/hazard. Humiliating a rival verbally (non-cruelty) gets no heat bonus. Low-stamina racers (*Starving Auditor*, 46) fade later |
| **Eclipse Night** `night` | beasts/hybrids +2 per segment, `fearful` racers +4 | **scheme acts ×1.5 hilarity**: doses and sabotage in the shadows. Non-scheme acts unchanged. Fearful rivals (*Patrician's Tears*, *Consul's Shame*) and beast/hybrid rivals run faster |

- One condition applies at a time, so the factors never stack with each other; they multiply with the decay, combo and heat factors inside `Math.round` (heat is a condition and also the name of the streak factor — in code call the condition factor `conditionFactor`).
- The condition card is drawn at proclamation (§2.1); since all three tracks are visible in the panel before the champion is committed, the player can pick a racer for the schedule: a fat/beast racer fears mud, a fearful heir or a beast loves night, high-stamina racers weather heat and the late segments best.
- The 3D sky/fog/lighting tints for `mud`/`heat`/`night` already exist in `RaceTrack3D`; no new engine condition is added.

### 4.2 Byname boons and race careers
- `listRaceEntrants(campaign)` is still the single source for the house champion's entrant: `raceCareerBoon` (Course Regular +2 Stamina, Laurel Chaser +2 Speed, Unbroken +3 Stamina, Course Tyrant +4 Speed/+2 Comedy, stacking), the `byname` tag/note, gear effects, mutations, spousal grievance, slave rations and heir fear all apply before the roar boon.
- Every Championship round still runs the existing career update for every entrant whose key does not start with `rival:` — i.e. only the house champion(s). Wins, races, current/best streak, `lastRaceCycle`, `byname` update exactly as in an open race, so a series can be the thing that earns a racer *the Unbroken* or *the Course Tyrant* mid-series, and the new boon is live from the next round's `listRaceEntrants`.
- New `RaceCareer.cursusTitles` (optional, integer ≥ 0) counts Cursus championships; `saveSystem` normalizes it with default 0. `raceBynameFor`, `raceCareerBoon`, `topRaceCareers` sort order are unchanged.
- Rival keys start with `rival:` so `raceCareers`, `removeRacerEntity` and `topRaceCareers` ignore them, as today.

### 4.3 `raceRecord`
- Championship rounds are real races: `racesHeld`, `racesWon`, `spectacleHigh`, `crowdFervor`, `humiliations`, `familicides`, `streak` and `crowdBoredom` update through the existing code unchanged.
- `record.streak` **before** the round is the `houseStreak` in the hilarity formula (heat factor up to +60% at streak 6+) and still drives the existing purse `streakBonus = min(0.25, streak × 0.05)`. A win in the Championship extends the same streak as an open win; a loss breaks it.
- `crowdBoredom` still penalises the winning purse (`1 − min(0.3, boredom × 0.05)`) and still rises by 1 after a round with spectacle < 40 (resets to 0 on ≥ 70). A dull Championship round can bore the mob like any race.
- `race.purse` stays `300 + racesWon × 40` from the pre-race record; the Championship adds its own placement purse and dividend on top, so the existing §VII.2 parity formula remains literally true for every race, Championship or not.
- `raceConditionFor` switches to the card only while active and resumes the `(cycle + racesHeld) % 4` formula afterwards (with `racesHeld` three higher).
- `imperatorArenaFavor`, `imperatorScore`, `imperatorReaction`, `raceRecord.crowdFervor` and awards are untouched by the Championship.

### 4.4 Extension points for the t2/t3 briefs
- **t2 (cruelty/vice/mercy):** the action table is the plug-in point. New actions must be added to `CURSUS_HILARITY_BASE` (or `CURSUS_HAZARD_HILARITY`), placed in exactly one category set, and wired to an accepted mutator that writes hilarity once. The engine treats unknown kinds as base 0. t2 may also specify extra flavour lines for the bands below; it must not change the core numbers without saying so explicitly.
- **t3 (3D/HUD):** read-only hooks available: `race.hilarity` (0–100 live), `race.cursus` (`{series, round}`), `race.condition`, `championship.momentum` + `cursusMomentumTier()`, `championship.standings` + `rankCursusStandings()`, `championship.conditions`, `championship.houseTitles`, `championship.honours`, and `championship.lastResult` (after a round/final/abandon). The artist brief owns visuals, ceremony beats, audio and any extra testids in `RaceTrack3D`; the engine needs only what is listed in §6–§7.

---

## 5. Data model, new optional save fields, defaults, normalizer

### 5.1 `src/game/types.ts` additions
```ts
export type CursusRoundNumber = 1 | 2 | 3;

export interface CursusStanding {
  key: string;            // entrant key; rivals 'rival:cursus_<slug>'
  name: string;
  house: boolean;         // true only for a house racer (champion or nominated successor)
  finishes: number[];     // always length 3, index = round-1; 0 = no race/DNF, 1..5 = place among survivors
}

export interface CursusRankedStanding extends CursusStanding {
  rank: number; points: number; roundWins: number; bestFinish: number;
}

export interface CursusRoundResult {
  kind: 'round' | 'final' | 'abandoned';
  series: number; round: CursusRoundNumber; cycle: number;
  raceId?: string; condition?: RaceConditionId;
  housePlace?: number;        // 0 = DNF, 1..5 among survivors
  pointsAwarded?: number; placementPurse?: number;
  hilarity?: number;          // finalHilarity 0..100
  dividend?: number; momentumBefore?: number; momentumAfter?: number;
  standings?: CursusRankedStanding[];   // final ranked board, present when kind === 'final'
  championKey?: string | null; championName?: string | null;
  houseChampion?: boolean; houseTrophy?: boolean;
  seriesAwards?: Array<{ rank: number; key: string; name: string; amount: number }>;
  seriesAwardTotal?: number;
}

export interface CursusHonour {
  series: number; cycle: number;
  championKey: string | null;  // null = abandoned or no contest
  championName: string;        // '' when no champion
  house: boolean;              // true = a Golden Cursus
  points: number; momentum: number;
}

export interface CursusChampionship {
  phase: 'active' | 'idle';
  series: number;               // active series number; idle = last series number (0 = never)
  round: CursusRoundNumber;     // active: next round to run; idle: 1
  championKey: string;          // active only; '' when idle
  championName: string;
  activeRivalKeys: string[];    // active only; exactly 4, lane order
  reserveKeys: string[];        // active only; ordered queue, up to 8
  conditions: RaceConditionId[];// active only; 3 distinct, round order
  standings: CursusStanding[];  // active only
  momentum: number;             // active only 0..100; idle 0
  houseTitles: number;          // all-time Golden Cursus count (monotonic, not capped)
  honours: CursusHonour[];      // newest first, <= 8
  lastResult?: CursusRoundResult | null;
}
```
Edits to existing interfaces:
- `RaceEvent`: `hilarity?: number;` (live 0–100; at resolution final 0–100; legacy absent = 0) and `cursus?: { series: number; round: CursusRoundNumber };`.
- `RaceCareer`: `cursusTitles?: number;`.
- `CampaignState` (beside `raceCareers`): `cursusChampionship?: CursusChampionship;`.

All fields are optional on old saves; the helper `getCursusChampionship(campaign)` returns the canonical **idle default** when absent or invalid:
```js
{ phase: 'idle', series: 0, round: 1, championKey: '', championName: '', activeRivalKeys: [], reserveKeys: [],
  conditions: [], standings: [], momentum: 0, houseTitles: 0, honours: [], lastResult: null }
```

### 5.2 `normalizeCursusChampionship(value: unknown): CursusChampionship | undefined` (in `cursusChampionship.ts`)
Total (never throws), pure and idempotent. Wired in `saveSystem.ts` normalizer map beside `raceRecord`: `cursusChampionship: (value) => normalizeCursusChampionship(value),`.
- Not a plain non-array object, or `phase` neither `'active'` nor `'idle'` → `undefined` (campaign reads as the idle default).
- `series`, `houseTitles`: floor finite, ≥ 0, ≤ 9999; default 0. `honours`: validate every row first, keep the first **8 valid**, dedupe by `series` (first wins); a valid row has integer `series` 1–9999, integer `cycle` ≥ 0, `championKey` null or non-empty string, `championName` string, boolean `house`, `points` clamped 0–30, `momentum` clamped 0–100; a row with `house: true` requires a non-empty non-rival `championKey`. Drop invalid rows **without consuming a slot**. Then `houseTitles = max(houseTitles, count of house-true honours kept)`.
- `lastResult`: keep only a plain object whose `kind` is `'round' | 'final' | 'abandoned'`, `series` ≥ 1, `round` in 1–3, `cycle` ≥ 0; copy only the declared fields, coercing numbers to finite integers in range (hilarity 0–100, momentum 0–100, non-negative purses), booleans, strings; invalid nested `standings`/`seriesAwards` become `[]` (cap 16 / 3). Anything else → `null`.
- **Idle:** return `{ phase:'idle', series, round: 1, championKey:'', championName:'', activeRivalKeys:[], reserveKeys:[], conditions:[], standings:[], momentum:0, houseTitles, honours, lastResult }`. Active-only arrays are always cleared on idle.
- **Active** requires all of: `round` exactly 1, 2 or 3; `championKey` a string matching `^(beast|hybrid|child|spouse|slave):.+`; non-empty string `championName`; `activeRivalKeys` an array of known rival keys (from `CURSUS_RIVALS`) that, after dedupe, has length exactly 4; `reserveKeys` an array of known rival keys, deduped, at most 8, disjoint from the active keys. If any requirement fails → return the **idle** result above (honours and `houseTitles` survive; nothing is paid on load).
- Active `conditions`: exactly 3 pairwise-distinct valid `RaceConditionId` values, else `cursusConditionCard(series, 0)`.
- Active `standings`: validate rows then cap at 16 valid — `key` non-empty string, `name` string (fallback `key`), `house` boolean (fallback `!key.startsWith('rival:')`), `finishes` an array coerced to exactly 3 slots each a finite integer clamped 0–5 (missing/invalid → 0); dedupe by `key`, first wins.
- Active `momentum`: finite → round and clamp 0–100; non-finite → `cursusMomentumStart(houseTitles)`.
- Output contains only the declared fields; leading garbage never evicts valid rows before the caps.

### 5.3 Existing normalizers touched
- `saveSystem.ts` `raceCareers`: add `cursusTitles: Math.max(0, Math.floor(finiteNumber(raw.cursusTitles, 0)))` (type optional; old entries read 0).
- `saveSystem.ts` `lastRace`: after the existing `isRawRecord(value) && Array.isArray(value.entrants)` guard, return a shallow copy with `hilarity` clamped to a finite integer 0–100 (default 0) and `cursus` kept only when it is `{ series: positive integer, round: 1|2|3 }`; otherwise drop `cursus`. Engine code still guards (`race.hilarity ?? 0`, type-check `cursus`).
- No other save field changes; no destructive migration; no effect is applied while loading.

---

## 6. Engine API and wiring

### 6.1 New `src/game/cursusChampionship.ts` (pure; imports only types from `./types`)
```ts
export const RACE_CONDITION_SEQUENCE: RaceConditionId[] = ['clear', 'mud', 'heat', 'night'];
export const CURSUS_POINTS: readonly number[];            // [10, 6, 4, 2, 1]
export const CURSUS_BOND_DA = 120;
export const CURSUS_HILARITY_CAP = 100;
export const CURSUS_HILARITY_DIVIDEND_RATE = 0.3;
export const CURSUS_MOMENTUM_START = 20;
export const CURSUS_TROPHY_MOMENTUM = 2;
export const CURSUS_TROPHY_MOMENTUM_CAP = 10;
export const CURSUS_TROPHY_COUNT_CAP = 5;
export const CURSUS_HONOUR_CAP = 8;
export const CURSUS_STANDING_CAP = 16;
export const CURSUS_FINAL_AWARDS: readonly number[];     // [500, 200, 75]
export const CURSUS_ROUNDS: readonly CursusRoundDef[];   // round, name, placementPurse
export const CURSUS_RIVALS: readonly CursusRivalDef[];   // 12 rows of §2.3
export const CURSUS_HILARITY_BASE: Record<RaceInterventionKind, number>;
export const CURSUS_HAZARD_HILARITY: Record<RaceHazardKind, number>;
export const CURSUS_MOMENTUM_TIERS: readonly CursusMomentumTier[];
export function cursusRoundDef(round: 1 | 2 | 3): CursusRoundDef;
export function cursusConditionCard(series: number, cycle: number): RaceConditionId[];
export function cursusRivalsForSeries(series: number): { activeRivalKeys: string[]; reserveKeys: string[] };
export function cursusRivalEntrant(key: string): RaceEntrant | null;   // null for an unknown key
export function cursusPointsForPlace(place: number): number;
export function cursusStandingPoints(finishes: number[]): number;
export function rankCursusStandings(standings: CursusStanding[]): CursusRankedStanding[];
export function cursusMomentumTier(momentum: number): CursusMomentumTier;   // { id, name, min, max, speed, comedy }
export function cursusMomentumStart(houseTitles: number): number;
export function cursusPlacementSwing(place: number): number;                 // 1:+10 2:+5 3:+2 4:−4 else −8
export function cursusActCategory(kind: RaceInterventionKind): 'applause' | 'scheme' | 'mercy';
export function cursusHilarityAct(args: { kind: RaceInterventionKind; hazardKind?: RaceHazardKind; priorKinds: RaceInterventionKind[]; priorSameHazard?: number; houseStreak: number; condition: RaceConditionId }): number;
export function cursusHilarityFinal(liveHilarity: number, comedyTotal: number, humiliationTotal: number): number;
export function cursusHilarityDividend(finalHilarity: number): number;
export function cursusIdleChampionship(): CursusChampionship;
export function normalizeCursusChampionship(value: unknown): CursusChampionship | undefined;
```
`cursusConditionCard`: `start = ((floor(series) + floor(cycle)) % 4 + 4) % 4`; return `[seq[start], seq[(start+1)%4], seq[(start+2)%4]]`. `cursusRivalsForSeries` uses `start = (((series - 1) * 4) % 12 + 12) % 12` and returns pool keys in the order of §2.3. Guard every number with finite checks and `Math.floor`. No imports from `raceEngine.ts` (no cycle).

### 6.2 `src/game/raceEngine.ts` edits
Imports from `./cursusChampionship`. `raceConditionFor(campaign)` gains at the top: `const champ = campaign.cursusChampionship; if (champ?.phase === 'active' && Array.isArray(champ.conditions) && champ.conditions[champ.round - 1]) return champ.conditions[champ.round - 1];` then the existing formula using `RACE_CONDITION_SEQUENCE`. Add and export:
```ts
export function getCursusChampionship(campaign: CampaignState): CursusChampionship;   // normalized-or-idle view, never throws
export function proclaimCursusChampionship(campaign: CampaignState, championKey: string): { state: CampaignState; ok: boolean; message: string };
export function nominateCursusChampion(campaign: CampaignState, newKey: string): { state: CampaignState; ok: boolean; message: string };
export function abandonCursusChampionship(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string };
```
- `proclaimCursusChampionship` — rules and exact messages in §2.2; builds the state from `cursusRivalsForSeries(series)` and `cursusConditionCard(series, campaign.cycle)`; charges 120 DA; returns `next` (new object) on success, the same `campaign` reference on refusal.
- `nominateCursusChampion`, `abandonCursusChampionship` — §2.8.
- **`startRace`** — if `getCursusChampionship(campaign).phase === 'active'`, apply §2.4 **before** the generic `player` lookup, so the two championship refusals (champion no longer eligible → successor message; wrong `playerKey` → house-colours message) win over the generic `That racer is not on your roster.`: champion eligibility → `playerKey` equality → running-race guard → fee/wager checks → field = `[champion entrant, ...four cursusRivalEntrant(activeRivalKeys[i])]` → roar boon → title, `cursus`, initial `hilarity`, message. If the championship is not active, keep today's code path exactly (player lookup, running guard, fee/wager, field builder) and only add `hilarity` (0 or pre-race hellhound gain), leaving `cursus` absent. Fee/wager/purse lines stay identical in both paths.
- **`interveneInRace` / `unleashHazard` / `doseRacer` / `sabotageRacer`** — add the hilarity write described in §3.2 to the race object they return; nothing else changes. Follow the race's own `condition` and the existing `race.interventions`/`race.hazards` for prior state.
- **`resolveRace`** — after the existing `comedy`/`humiliation`/`spectacle`/prize/career/bets computations, run the Championship settlement exactly when `champ.phase === 'active' && race.cursus && race.cursus.series === champ.series && race.cursus.round === champ.round` (else treat as an open race; still write `resolved.hilarity = finalHilarity`):
  1. copy the championship state (never mutate inputs); write `finishes[round-1]` for all five entrants (place among survivors or 0), upserting missing rows;
  2. `finalHilarity`, `dividend`, `housePlace`, `pointsAwarded = cursusPointsForPlace(housePlace)`, `placementPurse` (§2.6), Momentum update (§3.3);
  3. rounds 1–2: replace dead active rivals from `reserveKeys` and upsert the new rivals' standings; set `round = round + 1`; `lastResult = { kind:'round', … }`; phase stays active;
  4. round 3: rank the board; apply the no-contest rule; compute `seriesAwards`/`seriesAwardTotal` for house rows in ranks 1–3; crown `ranked[0]`; if `houseChampion` attach `cursusTitles += 1` to that racer's career in the new `raceCareers` map (create a defensive entry if missing: kind from key prefix, name from the standing, zero counters) and increment `houseTitles`; prepend the honour row (cap 8); set `lastResult = { kind:'final', standings: ranked, … }`; reset to idle shape keeping `series`, `houseTitles`, `honours`, `lastResult`;
  5. money: `dinarii = campaign.dinarii + prize + betPayout + placementPurse + dividend + seriesAwardTotal`; `lastRace.hilarity = finalHilarity`;
  6. append the championship sentence(s) to `markusBriefing` (the existing Victory/defeat sentence, `betNote`, `boredomNote`, `favorNote` and `imperatorReaction` stay as they are): non-final: ` Cursus Championship, Round {round} of 3: {championName} places {placeLabel} for {pointsAwarded} points. Hilarity {finalHilarity} (+{dividend} DA), round purse +{placementPurse} DA. Momentum {before} → {after}.` Final: add ` The Golden Cursus is yours: {championName} is Cursus Champion, Series {series}, with {championPoints} points (+{seriesAwardTotal} DA).` when house, else ` {championName} is Cursus Champion, Series {series}, with {championPoints} points; the laurel leaves the house.` (no-contest: ` The Cursus Championship ends without a champion.`). `placeLabel` = `1st`…`5th` or `DNF`. The returned `message` stays `Race won.` / `Race lost.` (plus favour note) as today.
  - Existing fields (`prizePaid`, `imperatorScore`, `imperatorReaction`, `awards`, `bets`, `eulogies`, `raceRecord`, `imperatorArenaFavor`, `raceCareers`, `markusBriefing` base) are computed exactly as today; only the additions above are new.

### 6.3 `src/App.tsx` and UI wiring
- `PolityView` gains three props and handlers wired in `App.tsx` beside `onStartRace`/`onResolveRace`: `onProclaimCursus(championKey)`, `onNominateCursusChampion(key)`, `onAbandonCursus()`; each calls the engine function on `campaign`, toasts `res.message` on failure, and otherwise `setCampaign(res.state)` (autosave persists it) and toasts `res.message`.
- Existing `onStartRace`/`onResolveRace` handlers need no change (same engine signatures). `RaceTrack3D` may receive the championship/lastResult for ceremony (t3); engine data are already on `campaign`.

---

## 7. Functional UI and hooks (`PolityView.tsx` racing panel, lines ~4530–4689)

These are the minimum functional controls and test ids; visual design, ceremony copy, extra 3D elements belong to t3. Add a full-width **Cursus Championship** block (`data-testid="cursus-championship"`) at the top of the existing `ludi_cursus` section, above the three current cards; keep every existing test id and control.

**Idle panel (inside `cursus-championship`):**
- Heading `Cursus Championship Series — Three races. One laurel.`
- `cursus-why` line: `Your selected racer carries the house colours against four named rivals for three rounds. The mob's hilarity pays; the crowd's momentum carries.`
- Button `data-testid="cursus-proclaim-btn"`: `Proclaim the Cursus Championship — 120 DA`. Disabled when there is no `selectedRaceEntrant`, `campaign.dinarii < 120`, or `lastRace?.status === 'running'`; its title explains why. Calls `onProclaimCursus(selectedRaceEntrant.key)`. Hint `cursus-bond-hint`: `Bond 120 DA · each round still costs 60 DA + wager.`
- Trophy cabinet `data-testid="cursus-trophies"`: `The Golden Cursus ×{houseTitles}` when > 0, else `No Golden Cursus yet.` plus `+{2 × min(5, houseTitles)} starting momentum` when > 0. `cursus-honours` lists honours newest first: `Series {n} · {championName || 'no champion'} · {points} pts{· abandoned}` (≤ 8).
- If `lastResult` exists: `data-testid="cursus-last-result"`. For `kind === 'final'`: `Cursus Champion, Series {n}: {championName} — {points} pts` plus ` — the Golden Cursus is yours.` when `houseChampion` (or ` — the laurel leaves the house.` otherwise); for `abandoned`: `Series {n} was abandoned. No champion; bond and honours forfeit.`

**Active panel:**
- Header: `Cursus Championship Series {series} · Round {round} of 3 — {roundName}`.
- `cursus-card`: `The Championship card: Round 1 {name(conditions[0])} · Round 2 {name(conditions[1])} · Round 3 {name(conditions[2])}` (names from `RACE_CONDITIONS`). The existing *Next track* line continues to show `raceConditionFor(campaign)` = this round's card condition.
- `cursus-champion`: `Champion of the House: {championName}` when the champion is eligible, else `{championName} can no longer run. Nominate a successor.`
- `cursus-momentum`: `Crowd momentum {momentum}/100 · {tier.name} — {tier.speed && tier.comedy ? `+${tier.speed} Speed, +${tier.comedy} Comedy to your champion` : 'no favour'}`.
- `cursus-standings` with one row per ranked standing, `data-testid="cursus-standing-{key}"`: `{rank}. {name}{house ? ' (house)' : ''} — {points} pts · {finishes.map(f => f > 0 ? f : '—').join(' · ')}`. Rows come from `rankCursusStandings(champ.standings)`.
- **Successor controls** only when the champion is no longer in `raceEntrants`: select `data-testid="cursus-successor-select"` listing eligible racers other than the current champion (value = key, default first), button `data-testid="cursus-successor-btn"` `Nominate for the House` → `onNominateCursusChampion(selectValue)`; disabled while `lastRace?.status === 'running'`.
- **Withdraw** `data-testid="cursus-abandon-btn"`: `Withdraw (forfeit bond and all honours)` → `onAbandonCursus()`; disabled while a race is running.
- **Your Racer select while active:** only the current champion is offered (`raceEntrants.find(e => e.key === champ.championKey)`), and local `raceEntrantKey` is kept in sync with `champ.championKey` (e.g. `useEffect`) after proclamation/nomination. If the champion is ineligible, show no selection and disable the begin button. Begin button keeps calling `onStartRace(effectiveKey, raceWager, raceHellhound)`; its label may append `· Round {round} of 3`. The Entry/Purse line remains `Entry 60 DA · Purse {300 + racesWon × 40} DA`; add `cursus-round-purse` line `Round purse to your champion: 1st {…} · 2nd {…} · 3rd {…} DA · Hilarity dividend up to 30 DA`.
- **Hall of the Course** chips and the selected racer career line append `Cursus Champion ×{career.cursusTitles}` when `cursusTitles > 0`.

**Race HUD (`RaceTrack3D.tsx`, engine hooks; final look in t3):** while `race.hilarity !== undefined` render `data-testid="race-hilarity"` showing `Hilarity {hilarity}/100` with a bar and the current tier word (e.g. Cold <25, Chuckling <50, Roaring <75, Hysterical 75+ — t3 may name the live bands; do not confuse them with the Momentum tiers of §3.4). When `race.cursus` exists show `Cursus Championship · Round {round} of 3 — {RoundName}` (`data-testid="race-cursus-round"`). After a final round the overlay receives `championship.lastResult` for ceremony (t3).

---

## 8. Edge cases and failure modes

| # | Case | Required behaviour |
| :-: | :--- | :--- |
| 1 | Old save without `cursusChampionship` / old `lastRace` without `hilarity` | Idle default; hilarity reads 0; open races and all existing tests unchanged. |
| 2 | Proclaim while active / race running / unknown champion / `dinarii < 120` or non-finite | Refusal message from §2.2, same state reference, no charge. |
| 3 | `startRace` for a non-champion while active | Refusal, no charge. |
| 4 | Champion dead/removed before a round | `startRace` refuses before charging; only `nominateCursusChampion` (eligible successor) or `abandonCursusChampionship` progresses. Nomination when the champion is still eligible is refused. |
| 5 | Champion dies mid-round (decapitation, hazard, overdose, familicide if an heir) | DNF = 0 points that round, place 0, placement purse 0, swing −8; the row stays on the board. Rounds 1–2: the next round waits for a successor. Round 3: the dead racer can still be crowned posthumously (title to career, trophy + 500 DA to the house). |
| 6 | Household has no eligible successor | Only withdraw remains; withdrawal records an abandoned honour, no awards. |
| 7 | Rival dies in rounds 1–2 | Replaced in its lane by the next reserve; fallen rival keeps points and can still be champion. 8 reserves cover the maximum 8 replacements; if a corrupt save has none left, the dead key is dropped and legacy `rivalEntrant` fills the lane (upserted non-house at settlement). |
| 8 | All five racers dead in a round | Every place is 0, no points; the round still settles (dividend paid, momentum −8 + hilarity term, rivals replaced). Existing ranking of the dead is deterministic and unused for points. |
| 9 | Every racer on 0 points after Round 3 | No-contest rule: no champion, no trophy, no title, no awards; honour row with `championKey:null, house:false`; series goes idle. |
| 10 | Ties in the final table | `rankCursusStandings` total order: points → round wins → best finish → countback → key. Deterministic and transitive (no pairwise head-to-head). |
| 11 | Successor finishes beside dead predecessor in the top three | Each house racer in ranks 1–3 earns its own rank award (e.g. 500 + 75); only rank 1 gets the title; one trophy for the series. |
| 12 | `resolveRace` called twice / page reload after resolve | Existing `status === 'resolved'` guard returns `ok:false`; settlement runs only on the running→resolved transition, so no double purse, dividend, award or title. `lastResult` is never re-applied. |
| 13 | `race.cursus` missing or mismatched with the active championship (corrupt/edited save) | Treated as an open race: hilarity final still written, no championship settlement, no payout changes. |
| 14 | Cycle advances or `racesHeld` changes between rounds | Card conditions, rival draw, points and momentum are fixed in state and unaffected; `cycle` on results/honours is the settlement cycle. |
| 15 | Hilarity spam (repeat `humiliate`, repeated doses, etc.) | Same-kind gains halve per prior use; combo/heat factors capped at +60% each; total capped 0–100; mercy cools. Hilarity never changes finish, odds or prize. The pre-existing free-action seams (repeat `aid` stat boosts, calling `familicide` without heirs, `unleash_beast` via `interveneInRace`) are unchanged by this spec and are flagged for t5 rather than silently rewritten. |
| 16 | Hilarity math with absent/NaN values | `(race.hilarity ?? 0)` coerced through finite check; gains rounded; dividend/purses rounded integers; `momentum` clamped; `dinarii` stays finite. |
| 17 | Corrupt `cursusChampionship` / `raceCareers.cursusTitles` / `lastRace.hilarity` | Normalizers in §5: garbage field → absent/idle; invalid active card → idle keeping honours; corrupt leading rows never evict valid rows; loading never pays or mutates game state. |
| 18 | Champion renamed or a racer id reused after death | Standings are keyed by entrant key and keep the name snapshot from the last written round; new racers with a reused id would share the career/standing key — same existing key-reuse rule as `raceCareers`, no new migration. |
| 19 | Championship active below the `ludi_cursus` stage gate (edited save) | State is inert (panel hidden); engine does not gate stage, consistent with `startRace`. |
| 20 | Non-finite / negative inputs to pure helpers | Every helper clamps/falls back (`cursusMomentumTier(NaN)` → Cold, `cursusPointsForPlace('x')` → 0, `cursusStandingPoints` ignores out-of-range slots); no helper throws. |

---

## 9. Acceptance tests

Run: `npm run lint`, `npm test`, `npm run build`. New suite `src/game/cursusChampionship.test.ts` (pure) plus engine tests (same file or `raceEngine.test.ts`); fixture `campaign = withHousehold(createInitialCampaign(PROFILE))` with `dinarii ≥ 5000` (copy the helper from `raceEngine.test.ts`), entrant `Brutus` = key `beast:beast_molossian_hound`, rivals by `activeRivalKeys`. All tests must be deterministic and pure (no `Date.now` dependence).

### 9.1 Pure helpers
1. **Points:** `cursusPointsForPlace(1..5)` = 10, 6, 4, 2, 1; `0, 6, −1, NaN` = 0. `cursusStandingPoints([1,0,3])` = 14; `cursusStandingPoints([10,2,2])` = 12 (slot 10 is out of range and worth 0).
2. **Ranking:** points first; equal points → more round wins; then best finish; then countback; then key. Include at least: A `[2,2,0]` (12) above B `[1,5,0]` (11); C `[1,4,0]` (12) above D `[2,2,0]` (12, no wins); E `[2,3,4]` (12 pts, best finish 2, countback 2+3+4=9) above F `[2,2,0]` (12 pts, best finish 2, countback 2+2+6=10); identical rows → key order. Returns `rank` 1..n and derived `points/roundWins/bestFinish`; input not mutated.
3. **Momentum:** `cursusMomentumStart(0)=20`, `(1)=22`, `(5)=30`, `(9)=30`, `(NaN)=20`. Tiers at `0,24 → cold (0/0)`, `25,49 → warming (1/1)`, `50,74 → roaring (2/2)`, `75,100 → frenzied (3/3)`, `NaN → cold`. `cursusPlacementSwing`: 1→10, 2→5, 3→2, 4→−4, 5→−8, 0→−8.
4. **Condition card:** `cursusConditionCard(1,0) = ['mud','heat','night']`, `(1,1) = ['heat','night','clear']`, `(2,1) = ['night','clear','mud']`; always three distinct valid ids.
5. **Rival draw:** `cursusRivalsForSeries(1)` active = `numidian_storm, vat_born_bicorn, patricians_tears, debt_bound_dancer`; reserves = the next eight in order ending `unclaimed_urchin`; `(2)` active starts `bronze_bucephalus`; all 12 keys unique across active+reserves; `cursusRivalEntrant(key)` has the table's stats/tags/colours and `alive: true`, and `null` for unknown keys.
6. **Hilarity formula:** every worked value of §3.2 (8, 4, 7, 17, 18, 10, 18, 14, 8, 9, 15, −3), plus: `aid` alone = −3; `nectar` night = 8; `dust` clear = 1; `ravens` = 8; `angry_spouse` = 10; `priorKinds` `['humiliate','dose_alcohol']` then `humiliate` → no trailing applause, priorSame 1 → 4; `priorKinds` `['humiliate','humiliate']` then `sabotage_comfort` night → round(6×1.5)=9; streak 6 vs 7 both heat 1.6; `cursusHilarityFinal(90, 60, 60)` = 93; `(100, 60, 60)` = 100 (clamped); `(0, 30, 60)` = 2; `cursusHilarityDividend(100)=30`, `(5)=2`, `(0)=0`; `(NaN)=0`.
7. **Normalizer:** non-objects → `undefined`; bad `phase` → `undefined`; valid active state round-trips deep-equal and twice-normalized equals once; idle clears active-only fields; active with wrong `activeRivalKeys` length, non-pool keys, bad round or bad championKey falls back to idle keeping `honours`/`houseTitles`; 10 leading garbage standings rows do not evict the 5 valid rows; finishes repaired to length 3 and clamped 0–5; > 16 valid rows capped; `honours` deduped by series and capped at 8 valid; `houseTitles` raised to at least the count of house honours; bad `conditions` replaced by `cursusConditionCard(series, 0)`; `momentum` clamp and NaN fallback; `lastResult` garbage → null.

### 9.2 Engine flow
8. **Proclaim:** `proclaimCursusChampionship(base, BRUTUS)` → `ok`, `dinarii − 120`, `phase:'active'`, `series:1`, `round:1`, `championKey: BRUTUS`, `activeRivalKeys.length === 4`, `reserveKeys.length === 8`, `conditions === cursusConditionCard(1, base.cycle)`, `momentum === 20`, `standings.length === 5` with exactly one `house:true` row and all `finishes: [0,0,0]`, `getCursusChampionship(next).phase === 'active'`, message from §2.2. Refusals each leave the state reference unchanged: second proclaim while active; a running race (`{...base, lastRace: runningRace}`); unknown champion; `dinarii: 119`; `dinarii: NaN`.
9. **Conditions in the championship:** after proclaim at a cycle where the open formula would give a different track, `raceConditionFor(campaign)` equals `conditions[0]`; after resolving round 1 it equals `conditions[1]`; after the series it returns the open `(cycle + racesHeld) % 4` value.
10. **Starting a round:** `startRace(campaign, BRUTUS, 50)` → `ok`, charged 110; `lastRace.entrants.length === 5`; keys `[BRUTUS, ...activeRivalKeys]`; `lastRace.cursus = {series:1, round:1}`; `title` exact; `condition === conditions[0]`; `purse === 300`; `hilarity === 0`; no championship result is stored on the RaceEvent (the round result lives in `championship.lastResult`). `startRace(campaign, otherRosterKey, 50)` → `ok:false`, state reference and `dinarii` unchanged. With the champion removed from the roster, `startRace` → `ok:false` and message names the champion and successor requirement, no charge. `unleashHellhound = true` seeds `hilarity` to the computed hound gain (e.g. clear, streak 0 → 4; heat → 5).
11. **Roar boon:** with `momentum: 24` the champion's race entrant equals `listRaceEntrants`' speed/comedy and the note has no roar sentence; `momentum: 25` adds +1/+1 and appends the note; `55` +2/+2; `80` +3/+3 (clamped at 100). `listRaceEntrants(campaign)` is unchanged afterwards (boon is race-local). Momentum 20 (fresh house) = Cold, no boon.
12. **Live hilarity through mutators:** on a started championship round: `interveneInRace(state, 'humiliate', rivalKey)` → `race.hilarity === 8`; again → 12 (priorSame 1, trailing 1: round(8×0.5×1.1)=4); `enter_track` on the champion → gain round(8×1.2)=10 → 22; `aid` on the champion → −3 → 19; `doseRacer(... 'soma')` (with stock) → scheme gain 1 (no combo) → 20; `sabotageRacer(rival,'chemical')` → priorSame 0, scheme no combo → 4 → 24; `unleashHazard('ravens')` must add exactly `cursusHilarityAct({ kind:'unleash_beast', hazardKind:'ravens', priorKinds, priorSameHazard:0, houseStreak:0, condition })` computed from the same prior state (trailing applause is 0 after the scheme act, so on a clear track the gain is 8). Verify refused actions (poor treasury, duplicate hazard, dead target) leave hilarity untouched. Start a fresh open race and check `hilarity` starts 0 and tracks identically; a legacy race object without `hilarity` (+1 intervention) yields a finite 0–100 value, never NaN. Clamp test: drive `hilarity` to 100 and an act keeps it 100.
13. **Round settlement:** use a fixture where the house wins round 1 by decapitating all four rivals before `resolveRace`. Assert with the resolved race's own `comedy` and `humiliation` totals and the live hilarity captured before resolution: `finalHilarity === cursusHilarityFinal(live, comedy, humiliation)`; `dividend === Math.round(finalHilarity×0.3)`; `housePlace === 1`; `pointsAwarded === 10`; `placementPurse === 60`; `momentumAfter === clamp(20 + round(finalHilarity/10) + 10, 0, 100)`; `dinarii` increased by `prizePaid + betPayout + 60 + dividend`; `raceRecord.racesHeld === 1`, `racesWon === 1`, `streak === 1`; `raceCareers[BRUTUS].wins === 1`, `cursusTitles` still 0; `championship.round === 2`, `phase === 'active'`; `lastResult.kind === 'round'` with `housePlace/pointsAwarded/placementPurse/hilarity/dividend/momentumBefore/momentumAfter`; standings: house `finishes[0] === 1`, dead rivals `finishes[0] === 0`, the four active rivals replaced by the first four old reserves, `reserveKeys` now length 4; `lastRace.hilarity === finalHilarity`.
14. **DNF and succession:** after proclaiming with Brutus, `interveneInRace('decapitate', BRUTUS)` then `resolveRace` → `housePlace === 0`, points 0, placementPurse 0, `momentumAfter === clamp(20 + round(finalHilarity/10) − 8, 0, 100)`; championship still active with `round === 2` and `championKey === BRUTUS`; `startRace(campaign, BRUTUS, 50)` refused (champion gone); `nominateCursusChampion(campaign, other)` → ok, `championKey` updated, a second `house:true` standing with `[0,0,0]`, Brutus row keeps its `[0,0,0]`; nominating while the current champion lives → refused; `startRace(campaign, other, 50)` ok and fields `[other, ...activeRivalKeys]`. (Base fixture also has spouse/heir/slaves.)
15. **Posthumous crown:** with a household fixture, win rounds 1 and 2 by decapitating all rivals (house 20 pts). In round 3, decapitate the champion first and let the rivals finish (round-3 winner gets 10). Final: house racer still ranked 1st with 20 points → `houseChampion === true`, `houseTrophy === true`, `honours[0].house === true`, `houseTitles === 1`, `raceCareers[championKey].cursusTitles === 1`, `seriesAwards` contains `{rank: 1, amount: 500}`, `seriesAwardTotal === 500`, phase idle. The title string is documented as `Cursus Champion, Series 1`.
16. **Full series incl. rival replacement and trophy teeth:** win all three rounds by decapitating the rivals each round (4 + 4 + 4 deaths). After round 1 reserves 8→4; after round 2 reserves 4→0, all 12 rivals have appeared and the board has 13 rows (1 house + 12 rivals); round 3 needs no reserves. Final state: `phase:'idle'`, `series:1`, `round:1`, `championKey:''`, `activeRivalKeys:[]`, `reserveKeys:[]`, `conditions:[]`, `standings:[]`, `momentum:0`; `houseTitles:1`; `honours[0] = {series:1, cycle, championKey: BRUTUS, championName: 'Brutus…', house:true, points:30, momentum: finalMomentum}`; `lastResult.kind === 'final'`, `standings[0].points === 30`, `seriesAwards = [{rank:1, key: BRUTUS, name, amount:500}]`, `seriesAwardTotal === 500`; `raceCareers[BRUTUS].cursusTitles === 1`; a second `proclaimCursusChampionship` → `series === 2`, `momentum === 22` (trophy teeth), a different four-rival card.
17. **Rival champion:** proclaim, then each round decapitate the house champion before resolving (nominate a fresh successor for rounds 2 and 3, since a dead champion must be replaced). With the house always DNF, the final champion is a rival: `houseChampion === false`, `houseTitles === 0`, `honours[0].house === false` and `championKey` starts with `rival:`, no `cursusTitles` on any career, `seriesAwards === []`, `seriesAwardTotal === 0`; only the round purses/dividends for the DNF place 0 were paid.
18. **Points follow survivors:** in any resolved round (normal deterministic run), for each of the five entrants, `standing.finishes[round-1]` equals `entrant.alive === false ? 0 : finish.indexOf(key) + 1`, and `points === cursusPointsForPlace(place)`; points sum over each round's rows equals the sum of the table entries for the number of survivors (23 when all five finish).
19. **Condition hilarity on the card:** seed a championship (or edit `conditions`) so the round is `mud`: `humiliate` → +10 not +8; `night`: a scheme first act (`dose_alcohol`, with stock) → +8 (not 5) while `humiliate` stays +8; `heat`: `decapitate` → +18 while `humiliate` stays +8. Card conditions still drive `race.condition`.
20. **Withdrawal / no-contest:** `abandonCursusChampionship` mid-series → `ok`, phase idle, `lastResult.kind === 'abandoned'`, an honour row with `championKey: null, house: false`, `houseTitles` unchanged, `dinarii` unchanged; refusing when idle. A synthetic all-DNF three-round series (or unit test on settlement with all finishes 0) ends with `championKey: null`, no awards, honour `house:false`.
21. **Idempotence/purity:** calling `proclaim`/`nominate`/`abandon`/`startRace`/mutators does not mutate the input object (deep-compare a clone); resolving twice returns `ok:false` the second time and leaves `dinarii`, `houseTitles`, `honours`, `raceCareers` unchanged; the same call sequence on a fresh copy of the same input gives deep-equal championship state and result fields.
22. **Persistence:** a campaign with an active championship and a `lastRace` carrying `hilarity` survives `saveSystem` normalization unchanged in meaning (via `normalizeCursusChampionship` round-trip and the `lastRace` / `raceCareers` normalizers); a save whose `cursusChampionship` is `"garbage"`, `42`, or has an invalid `phase` loads as idle with no crash; a valid active championship preceded by corrupt standings/honours rows keeps all valid rows; existing `raceRecord`, `raceEngine.test.ts`, `arenaDocParity.test.ts` and `wave26FinePrint.test.ts` assertions stay green unmodified.

### 9.3 UI / E2E acceptance (after implementation; t5 runs it)
- `npm run lint` clean; `npm test` green (existing 1765 + new tests; count recorded by the engineer); `npm run build` green.
- Browser smoke (armory pattern, no SwiftShader needed for the panel assertions): seed an autosave with an active championship (`series:1, round:2`, momentum 55, standings with mixed finishes and one dead rival) → load → Polity → Arena (`polity-subtab-arena`): `cursus-championship` visible; header reads `Cursus Championship Series 1 · Round 2 of 3 — The Ordeal`; `cursus-card` lists the three card tracks; `cursus-momentum` reads `Crowd momentum 55/100 · Roaring — +2 Speed, +2 Comedy to your champion`; `cursus-standing-{key}` rows show rank, points and `—` for DNF slots; `cursus-successor-select`/`cursus-successor-btn` appear when the champion is absent from the roster; the racer select offers only the champion when present. A second fixture (idle, `dinarii 500`, a selected racer) clicks `cursus-proclaim-btn` and waits for the autosave to carry `cursusChampionship.phase === 'active'` with `series:1` and `dinarii` reduced by 120; then `cursus-abandon-btn` returns it to idle with an abandoned honour row.
- 3D/HUD check (GPU host or SwiftShader as available): opening a running championship race renders `race-hilarity` 0 and `race-cursus-round`; after clicking a Humiliate action on a clear-track fixture the meter rises to 8 (a mud round gives 10); the final overlay shows the champion ceremony from t3. Exact selectors are fixed by the t3 brief; keep `race-hilarity` and `race-cursus-round`.

---

## 10. Docs, parity, ownership

- **New code files:** `src/game/cursusChampionship.ts`, `src/game/cursusChampionship.test.ts`. **Changed:** `src/game/types.ts`, `src/game/raceEngine.ts`, `src/game/saveSystem.ts`, `src/components/PolityView.tsx` (racing panel block + 3 props), `src/App.tsx` (3 handlers, optional ceremony prop), `src/components/RaceTrack3D.tsx` (t3 HUD/ceremony). **Tests/docs:** `src/game/raceEngine.test.ts` (optional additions), `tests/e2e/living-arena.e2e.mjs` (new LA test), `docs/arena-breeding-gambling.md` (new §VII.4 **The Cursus Championship Series — three races, one laurel (Wave 40)** with the tables of §2–§4, exact formulas and test ids; keep §VII.1–VII.3 intact), `docs/gameplay-complete-guide.md` bullet, `docs/feature-overview-good-and-evil.md` row, `DOCUMENTATION.md` completeness entry, `src/game/docParityRegistry.ts` new row `arena-cursus-championship` (owner `src/game/raceEngine.ts`; `includes` pin the subsection heading, `cursusHilarityAct`, `CURSUS_POINTS`, the Golden Cursus sentence, `cursusChampionship` and the key test ids) without breaking existing `arena-race-careers` includes.
- **Coordination:** t2 and t3 read this file first; t2 may only add rows/sets to the action table + flavour copy, t3 may only add presentation and hooks on the data contract of §4.4. t4 owns code; t5 owns tests/red-team; t6 docs/integration. No other arena engine (`arenaShow.ts`, `arenaSeason.ts`, `arenaGear.ts`, etc.) is edited.
- **Known seams flagged for t5 (not fixed here):** existing free stat boosts from repeated `aid`/`motivate`; `interveneInRace('familicide')` with no heirs still logs an intervention and can set a non-heir target `alive:false`; `interveneInRace('unleash_beast')` adds no hazard entry (unlike `unleashHazard`); these predate the Championship and only affect it through the existing semantics.
- **Open decisions left to t2/t3/t4 (all have safe defaults here):** t2 may add named comic bands for live Hilarity (default band names in §7); t3 owns the 3D ceremony staging, the exact look of the Golden Cursus prop and crowd reactions per Momentum/Hilarity tier; t4 owns the exact TypeScript module layout inside `cursusChampionship.ts` as long as the exported names/constants and numbers above are honoured.
