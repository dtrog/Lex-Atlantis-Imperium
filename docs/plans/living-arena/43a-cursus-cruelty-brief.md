# 43a · Cursus Cruelty, Vice & Mercy Brief — the mob’s palate and the throne’s price (Wave 40 companion to 43)

**Status:** design brief, task t2 of *ludi-cursus-sprint* (cruelty-chemist). Documentation only; no game code edited. It extends `43-ludi-cursus-championship.md` (hereafter **the spec**); every rule below is additive, named, and has a safe default. t3 (3D/HUD art) owns final visuals, ceremony staging and testids; t4 implements; t5 verifies and red-teams; t6 documents.

**Baseline read (anchors are symbol names, not line numbers — re-read before editing):** `src/game/raceEngine.ts` (`startRace`, `interveneInRace`, `unleashHazard`, `doseRacer`, `sabotageRacer`, `placeRaceBet`, `resolveRace`, `raceHazardCost`, `HAZARD_DEFS`, `RACE_HAZARD_BASE_COSTS`, `doseEffect`, `arenaFavorPrizeMultiplier`, `arenaFavorTier`, `getRaceRecord`), `src/components/RaceTrack3D.tsx` (10-second race loop, `crowdLine`, `imperatorLine`, action/hazard/dose/sabotage/bet button rows, results overlay), `src/game/viceEngine.ts` (`stepVice`, `initialViceState`, `buySubstance`, `sellSubstance`, `bribeViceRegulators`), `src/game/tavernEngine.ts` (`stepTavern`, `buyTavernStock`, `serveDrink`, `buyRound`, `treatAlcoholism`), `src/game/imperatorTemperament.ts` (`getImperatorMood`, `stepImperatorTemperament`, `initialImperatorWickedness`, `throneRegister`), `src/game/types.ts` (`RaceInterventionKind`, `RaceHazardKind`, `RaceEvent`, `RaceEntrant`, `RaceIntervention`, `RaceHazard`, `ViceState`, `TavernState`).

**Thesis.** Cruelty is the loudest currency and the worst investment; mercy is the quietest and the most reliable. This brief makes both legible at the rail: the mob boos softness after a run of applause, then pays for it anyway; the throne pays in favour what the mob declines to pay in roar; the vice economy prices every shortcut in stock, heat and addiction; and the results scroll gives every round a verdict, not just a payout.

**Tone charter (applies to every rule).** Everything is fictional, satirical and non-graphic. The comedy aims at the spectacle economy, the mob’s appetite and the throne’s mood — never at real people or real pharmacology. Alcohol, soma, nectar and dust are invented game tokens; every number here is a balance value, not real-world guidance. Death stays at the engine’s existing theatrical register (eulogies about finches and terrible lyre playing); new copy never lingers on bodies. Decapitation and familicide are existing action labels and keep their names.

---

## 1. Contract with the spec

1. **No new persisted fields.** Every rule reads existing `RaceEvent`, `RaceIntervention`, `RaceHazard`, `TavernState`, `ViceState` and `CampaignState` fields. No `types.ts` addition, no `saveSystem.ts` change, no normalizer change; every value is derived by a pure helper or a transient race write.
2. **Core numbers untouched.** `CURSUS_HILARITY_BASE`, `CURSUS_HAZARD_HILARITY`, `cursusHilarityAct`, `cursusHilarityFinal`, the dividend and `cursusMomentumTier` keep the spec’s values. Three *explicitly flagged additive terms* are proposed: the **boo penalty** (R1, Momentum only), the **overdose hilarity bonus** (R5, Hilarity only) and a Championship-only **alcohol regulars bump** (R6). All three are zero in every spec §9 settlement fixture (tests 13–17 use no mercy act, no overdose and no alcohol act); test 12’s live-Hilarity sequence includes one `aid` but never settles (see A9). Spec tests 1–22 therefore remain valid as written.
3. **Pure helpers live in `cursusChampionship.ts`** (spec §6.1: imports types only, never `raceEngine.ts`). Helpers that need engine tables (`HAZARD_DEFS`, `RACE_HAZARD_BASE_COSTS`, `raceHazardCost`, `doseEffect`) are exported from `raceEngine.ts`. A pure tavern forecast helper lives in `tavernEngine.ts`.
4. **Presentation hooks** (band names, copy, testids) default to what is written here; t3 may restyle them. Thresholds, ids and numbers stay authoritative.
5. **Non-goals.** No behaviour change to `viceEngine.ts` or `imperatorTemperament.ts`; `tavernEngine.ts` gains only a pure forecast helper (and optional refactor of `stepTavern` to call it with identical output); no change to prize, spectacle, odds or finish math; no new actions beyond the existing 16 `RaceInterventionKind` values and 6 hazards; no new RNG (only the existing deterministic `roll01` overdose roll); no graphic copy.

## 2. The loop this brief tunes

```
act (intervene / hazard / dose / sabotage)
  └─ live Hilarity gain [spec §3.2] → band cold → chuckling → roaring → hysterical (labels per 43b) → crowd reaction (R8)
       ├─ mercy act after ≥2 applause acts → BOO (R1) → Momentum penalty at settlement
       └─ overdose / collapse → farce bonus (R5)
settlement [resolveRace]
  ├─ finalHilarity = live + round(comedy/30) + round(humiliation/60)  → dividend round(final × 0.3) DA
  ├─ momentumAfter = clamp(before + round(final/10) + placement swing − booPenalty, 0, 100)   (R1)
  ├─ imperatorScore (unchanged) → imperatorArenaFavor += round(score/10) → future win purse ×(1 + 5% per 25 favour)   (R2)
  ├─ ethics / suspicion deltas (R3) → stepImperatorTemperament → mood may harden → vice opens or closes   (R2, R7)
  └─ post-race verdict, receipts and overlay beats   (R9)
```

Two ledgers must stay distinct in code, copy and HUD:

| Ledger | Source | Scope | Pays |
| :--- | :--- | :--- | :--- |
| **The mob’s ledger** | live Hilarity → band; final Hilarity → dividend; Momentum → roar boon | Hilarity race-local, Momentum series-persistent | DA (0–30 per round) and roars (+1…+3 Speed & Comedy at next round start) |
| **The throne’s ledger** | `imperatorScore` → `imperatorArenaFavor`; suspicion → `stepImperatorTemperament` | score race-local, favour/suspicion campaign-persistent | future winning-purse multiplier (±5% per 25 favour tier, 0.80–1.40) and the mood that decides whether cruelty or mercy scores at all |

Mercy tends to win the second ledger under a benevolent throne and always cools the first under every throne; cruelty does the reverse, except under a benevolent throne where it loses both. That asymmetry is the whole design.

## 3. Rule map

| # | Name | Theme | New named helpers | Engine / UI touch points |
| :-: | :--- | :--- | :--- | :--- |
| R1 | **The Boo Ledger** | crowd boos softness | `cursusSoftnessBoos` | `resolveRace` settlement; `RaceTrack3D` live line |
| R2 | **The Throne’s Two Ledgers** | Imperator mood & mercy’s payoff | `cursusThroneLedger` | `resolveRace` (parity refactor), `RaceTrack3D` HUD |
| R3 | **The Cruelty Spiral** | suspicion → mood → vice → more cruelty | `cursusRoundLedger` | `resolveRace` / overlay receipt; `stepImperatorTemperament`, `stepVice` (read-only) |
| R4 | **The Hazard Paddock** | hazard cost / benefit | `cursusHazardPreview` (in `raceEngine.ts`) | `unleashHazard`, `RaceTrack3D` hazard buttons |
| R5 | **The Apothecary’s Roulette** | dose ladder & overdose farce | `cursusOverdoseRisk` (in `raceEngine.ts`), `cursusOverdoseHilarityBonus` | `doseRacer`, `RaceTrack3D` dose buttons |
| R6 | **The Cup and the Track** | alcohol & tavern economy | `tavernForecast` (in `tavernEngine.ts`) | `doseRacer`; HUD forecast line |
| R7 | **The Underworld’s Track Pass** | vice supply, heat, sabotage | *(none — existing `viceEngine` API)* | `sabotageRacer`, `doseRacer`, `RaceTrack3D` |
| R8 | **Crowd Laughs and Cheers** | live laugh / cheer triggers | `CURSUS_HILARITY_BANDS`, `cursusHilarityBand`, `cursusCrowdReaction` | `RaceTrack3D` crowd line and band word |
| R9 | **The Verdict and the Receipt** | post-race emotional beats | `cursusPostRaceBeat` | `RaceTrack3D` results overlay; `markusBriefing` |

---

## 4. Rules

### R1 — The Boo Ledger (the mob boos softness)

**Comedy beat.** The crowd loves a tender moment only until it remembers it came for a nightmare. Mercy is never blocked, never taxed in DA and never hidden — it is simply *booed*, and the boo costs Momentum.

**Definition.** A **boo** is a mercy act (`aid`, `nourish`, `motivate`) performed when the applause run immediately before it — the count of consecutive applause acts at the end of `race.interventions` — is at least the mood threshold. A scheme act (`dose_*`, `sabotage_*`) or unknown kind resets the run; an applause act (`decapitate`, `familicide`, `humiliate`, `enter_track`, `beat`, `unleash_beast`) extends it.

**New pure helper (in `cursusChampionship.ts`):**

```ts
export interface CursusBooResult { count: number; penalty: number; perBoo: number; threshold: number; lastWasBoo: boolean; }
export function cursusSoftnessBoos(
  interventions: ReadonlyArray<Pick<RaceIntervention, 'kind'>>,
  mood: 'benevolent' | 'pragmatic' | 'sadistic' | undefined
): CursusBooResult;
```

| Mood (from `getImperatorMood`) | Applause run before the mercy act must be ≥ | Momentum per boo | Cap | Threshold for the live line |
| :--- | :-: | :-: | :-: | :--- |
| `benevolent` (wickedness ≤ −40) | 2 | **0** (waived) | 0 | boos still counted and shown |
| `pragmatic` (−39…39, or unknown) | 2 | **2** | **6** | 2 |
| `sadistic` (wickedness ≥ 40) | **1** | **4** | **12** | 1 |

**Scan (one pass, deterministic):** `run = 0; count = 0`; for each intervention kind in order: mercy → `if (run >= threshold) count += 1`, then `run = 0`; applause → `run += 1`; anything else → `run = 0`. `penalty = min(cap, count × perBoo)`. `lastWasBoo` is true when the last entry is mercy and the run before it met the threshold (the live line uses it). Non-array input or unknown kinds never throw; an unknown kind is treated like a scheme (it breaks the run).

**Settlement hook (t2 extension to spec §3.3 — flagged).** In `resolveRace`, inside the Championship settlement block, replace the spec’s Momentum line with:

```ts
const boo = cursusSoftnessBoos(race.interventions, race.imperatorMood ?? mood);
const momentumAfter = clamp(
  momentumBefore + Math.round(finalHilarity / 10) + swing - boo.penalty, 0, 100,
);
```

`finalHilarity`, the dividend, live Hilarity and the roar boon are **unchanged**; only Momentum can fall. `boo.penalty` is 0 whenever no mercy follows an applause run, so spec §9 tests 13–17 keep their expected values. The final round applies the penalty before the series resets (recorded in the honour and `lastResult`). Open races have no Momentum: there a boo is reaction copy only (R8), never a penalty.

**Worked boos (threshold 2 unless stated):**

| Intervention sequence (oldest → newest) | pragmatic | sadistic | benevolent |
| :--- | :--- | :--- | :--- |
| `aid` (opener) | 0 boos | 0 boos (run 0) | count 0 |
| `humiliate, aid` | 0 boos (run 1) | **1 boo, −4** (run 1 ≥ 1) | count 0 |
| `humiliate, humiliate, aid` | **1 boo, −2** | **1 boo, −4** | count 1, penalty 0 |
| `humiliate, aid, aid` | 0 boos (second aid follows mercy, run 0) | 1 boo | count 0 |
| `humiliate, humiliate, aid, beat, aid` | **2 boos, −4** | **2 boos, −8** | count 2, penalty 0 |
| `humiliate, dose_soma, aid` | 0 boos (scheme broke the run) | 0 boos | count 0 |
| `humiliate, humiliate, aid, nourish, motivate` | **1 boo, −2** | **1 boo, −4** | count 1, penalty 0 |
| five qualifying boos | 6 (cap) | 12 (cap) | 0 |

**Copy (t3 may restyle, keep the numbers):** live reaction line — `The mob boos the tenderness. “We came for a nightmare, not a lullaby!”` · sadistic — `The Imperator’s smile curdles. Mercy, after a roar?` · benevolent — the crowd boos, but the line adds `The Imperator silences the rabble.` Post-race append when `penalty > 0`: ` The mob booed softness {count}× (Momentum −{penalty}).` When benevolent and `count > 0`: ` The mob booed {count}×, but the Imperator’s glare waived the price.`

**Guards.** Boos never change live Hilarity, `finalHilarity`, `dividend`, `imperatorScore` or `spectacle`. Mercy still counts in the existing `mercyCount` term of `imperatorScore` (R2). A refused mercy action (dead target) is never appended to `race.interventions`, so it can never create a boo.

---

### R2 — The Throne’s Two Ledgers (Imperator mood and mercy’s real payoff)

**Why.** The existing `resolveRace` already scores the throne’s appetite but only the engine sees it. This rule makes it a legible, testable second ledger and exposes it live in the HUD, without changing any settlement output.

**Existing mood facts (do not re-derive; read them):**

| Fact | Value | Source |
| :--- | :--- | :--- |
| `getImperatorMood(wickedness)` | `≤ −40` benevolent · `−39…39` pragmatic · `≥ 40` sadistic | `imperatorTemperament.ts` |
| `startRace` stamps `race.imperatorMood` | `getImperatorMood(campaign.imperatorWickedness ?? 0)` | `raceEngine.ts` |
| `race.imperatorPresent` | `Boolean(campaign.imperatorArenaDemand) \|\| (wickedness ?? 0) > 35` | `raceEngine.ts` |
| Starting wickedness | deterministic from profile fields, clamped to −45…45; missing/NaN reads 0 | `initialImperatorWickedness`, `imperatorWickedness` |
| Per-cycle drift | target = `min(hostileCount × 1.5, 45)` + (oppositionPower ≥ 60 ? 15 : 0) + (imperialSuspicion ≥ 40 ? 5 : 0) − (hostileCount === 0 ? 15 : 0); step `clamp(target − wickedness, −4, 4)`, rounded, clamped −100…100 | `stepImperatorTemperament` |
| Favour translation | `imperatorScore` → `imperatorArenaFavor += round(imperatorScore / 10)` (clamped −100…200); winning purse × `1 + 0.05 × clamp(floor(favour / 25), −4, 8)` = ×0.80 at −100 … ×1.40 at 200; each 25 favour = **+5%** | `resolveRace`, `arenaFavorTier`, `arenaFavorPrizeMultiplier` |
| HUD presence caveat | wickedness 36–39: the Imperator **attends** (`> 35`) but scores as **pragmatic** (`< 40`). HUD must print `race.imperatorMood`, never infer mood from presence | `startRace` |

**New pure helper (in `cursusChampionship.ts`)** — mirrors `resolveRace`’s existing terms exactly (`PLACEMENT_POINTS` and `round(spectacle × 0.5)` are added separately by the engine):

```ts
export interface CursusThroneLedger {
  delta: number; crueltyTerm: number; humiliationTerm: number; hazardTerm: number; mercyTerm: number; line: string;
}
export function cursusThroneLedger(args: {
  mood: 'benevolent' | 'pragmatic' | 'sadistic' | undefined;
  crueltyCount: number; mercyCount: number; hazardBonus: number; humiliation: number; playerWon: boolean;
}): CursusThroneLedger;
```

| Mood | `delta` added to `imperatorScore` | Terms |
| :--- | :--- | :--- |
| `sadistic` | `+15 × crueltyCount + round(humiliation / 2) + hazardBonus − 5 × mercyCount` | crueltyTerm `15×c`, humiliationTerm `round(h/2)`, hazardTerm `+hazardBonus`, mercyTerm `−5×m` |
| `benevolent` | `+10 × mercyCount − 15 × crueltyCount − hazardBonus` | crueltyTerm `−15×c`, mercyTerm `+10×m`, hazardTerm `−hazardBonus`, humiliationTerm `0` |
| `pragmatic` / unknown | `playerWon ? +25 : 0` | all detail terms `0` |

All inputs pass through `finite` guards (`Math.max(0, Math.floor(n))`, non-finite → 0). `hazardBonus` is the engine’s existing `hazards.length × 10 + (hazards.some(h => h.kind === 'hellhound') ? 10 : 0)` (a pre-race hound counts, because `startRace` puts it in `race.hazards`). `crueltyCount` = count of `decapitate` + `familicide`; `mercyCount` = count of `aid` + `nourish` + `motivate`; `humiliation` = Σ entrant `humiliation` + hazard-bite humiliation accrued in `resolveRace`.

**t4 refactor (optional, recommended):** replace the inline `if (mood === 'sadistic') … else if (mood === 'benevolent') …` terms in `resolveRace` with `cursusThroneLedger({...}).delta`. Outputs must be bit-identical; parity test 5 of §7 pins it. The HUD projection in `RaceTrack3D` calls the same helper with `humiliation = Σ race.entrants[].humiliation`, `hazardBonus` from `race.hazards`, `playerWon = false`, labelled `Throne ledger (projected)`; hazard-bite humiliation is only known at settlement and the label must say so. Pragmatic projection prints `+25 if your champion wins`.

**Worked ledgers (delta only):**

| Mood | crueltyCount | mercyCount | hazardBonus | humiliation | won | delta |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: |
| sadistic | 3 | 0 | 0 | 60 | yes | 45 + 30 = **+75** |
| sadistic | 0 | 2 | 0 | 40 | no | 20 − 10 = **+10** |
| benevolent | 0 | 3 | 0 | 40 | no | **+30** |
| benevolent | 1 | 2 | 0 | 40 | yes | −15 + 20 = **+5** |
| benevolent | 2 | 0 | 20 | 0 | yes | −30 − 20 = **−50** |
| pragmatic | any | any | any | any | yes / no | **+25 / 0** |

**Mercy’s real payoff — the exact existing deltas of each act (no change proposed):**

| Act (mercy) | Stats (existing `interveneInRace`) | Ethics | Live Hilarity | Benevolent throne delta | Sadistic throne delta |
| :--- | :--- | :-: | :-: | :-: | :-: |
| `aid` | +10 speed · +10 stamina | +1 | −3 | +10 | −5 |
| `motivate` | +8 speed · +8 stamina · +8 affinity if the target is an heir | +1 | −2 | +10 | −5 |
| `nourish` | +4 speed · +10 stamina · hunger −40 · fatness +10 · slave health +8 and rations set `full` | +2 | −3 | +10 | −5 |

| Act (cruelty) | Effect (existing) | Ethics | Suspicion | Live Hilarity base (applause) | Benevolent throne delta | Sadistic throne delta |
| :--- | :--- | :-: | :-: | :-: | :-: | :-: |
| `decapitate` | target `alive:false`, +25 comedy, +30 humiliation; house roster entity removed and a eulogy recorded | −15 | +6 | 14 | −15 | +15 (and its humiliation feeds `round(humiliation / 2)`) |
| `familicide` | all heirs `alive:false`, +20 comedy, +40 humiliation; a house deed recorded | −30 | +12 | 20 | −15 | +15 |
| `beat` | +6 speed · −15 stamina · +8 comedy · +10 humiliation · slave health −10 when the target is a slave | −4 | +2 | 6 | 0 | only via `round(humiliation / 2)` |
| `humiliate` | −5 speed · +15 comedy · +20 humiliation | −3 | 0 | 8 | 0 | only via `round(humiliation / 2)` |
| `unleash_beast` via `interveneInRace` | adds no hazard entry, so no fear/penalty/bites at settlement (existing seam; `race.hazards` is already an array, so the `starvingHellhound` fallback in `resolveRace` does not fire); only the log entry and the ethics/suspicion deltas | −5 | +2 | 4 | 0 (no `hazardBonus`) | 0 (no `hazardBonus`) |
| any hazard via `unleashHazard` | per R4 table; adds to `race.hazards` | per R4 (−1…−8) | per R4 (0…+4) | per R4 (4…12) | −10 / −20 with the hound | +10 / +20 with the hound |

**Read this with R1:** under a benevolent throne mercy buys +10 throne score, +1…+2 ethics, a faster racer and **no** boo penalty; it costs live Hilarity and therefore a little dividend and Momentum. Under a sadistic throne mercy is priced at −5 score per act and a boo at −4 Momentum per qualifying act, while cruelty pays +15 score per killing act and opens the dens (R7). Pragmatic thrones pay only for winning (+25) and boo at the middle rate.

**Copy:** mood word in the header: `Benevolent`, `Pragmatic`, `Sadistic`; one-liners for the projected ledger: sadistic `The Imperator counts cruelty as piety.` · benevolent `The Imperator is keeping a ledger of mercies.` · pragmatic `The Imperator reads the odds, not the suffering.` These replace the static `imperatorLine` in `RaceTrack3D` when a ledger projection exists; lines already there for “leans forward / cold silence / studies the odds” may be kept as the idle variant.

---

### R3 — The Cruelty Spiral (what the house spends when it cheers itself on)

**Why.** Cruelty is not free at the campaign level: every act moves the two persistent numbers that decide which mood greets the next round. This rule writes the loop down, adds one audit helper so the UI can show the bill, and changes no existing engine formula.

**The loop, with exact numbers:**

```
cruelty acts / hazards / sabotage
  → imperialSuspicion += suspicionDelta        (decapitate +6, familicide +12, beat +2, intervene unleash_beast +2,
                                                hazards +0…+4, sabotage chemical +3 / alcohol +1 / comfort +2)
  → stepImperatorTemperament: if imperialSuspicion ≥ 40 then target += 5;  wickedness moves ≤ 4 per cycle
  → wickedness ≥ 40  → getImperatorMood = sadistic  → cruelty pays +15 score per act; boo becomes 4 per act at run ≥ 1
  → stepVice (wicked): dealers +1 per cycle (cap 12); comfort district open; each lab +3 heat; comfort +2 heat
  → vice heat ≥ 70 → imperialSuspicion += 3, heat −12   → loop closes
```

Counter-forces already in the code: wickedness drifts down when `hostileCount === 0` (target −15) and benevolent thrones lose 4 heat per cycle and 2 dealers per cycle (`stepVice`). The player’s own virtue does **not** move the throne (§0.5 in `imperatorTemperament.ts`): a good house cannot make a sadistic Imperator benevolent by being kind — it can only out-earn the throne’s disdain or wait for a quieter world. Write that on the tin.

**New pure helper (in `cursusChampionship.ts`):**

```ts
export interface CursusRoundLedger {
  crueltyCount: number; mercyCount: number; schemeCount: number; booCount: number; hazardCount: number;
  ethicsDelta: number; suspicionDelta: number;
}
export function cursusRoundLedger(
  race: Pick<RaceEvent, 'interventions' | 'hazards'> & Partial<Pick<RaceEvent, 'imperatorMood'>>,
): CursusRoundLedger;
```

- `crueltyCount` = `decapitate` + `familicide`; `mercyCount` = `aid` + `nourish` + `motivate`; `schemeCount` = every `dose_*` and `sabotage_*`; `hazardCount` = `(race.hazards ?? []).length`; `booCount` = `cursusSoftnessBoos(race.interventions, race.imperatorMood).count`.
- `ethicsDelta` = Σ `intervention.ethicsDelta`; `suspicionDelta` = Σ `intervention.suspicionDelta` (both finite-guarded, can be negative for mercy). These sums equal what `interveneInRace`, `doseRacer`, `sabotageRacer` and `unleashHazard` already write to `ethicalScore` / `imperialSuspicion` (hazard entries carry the hazard’s own `ethics` / `suspicion`).
- Worked example: interventions `decapitate` (−15, +6), `humiliate` (−3, 0), `aid` (+1, 0) and `race.hazards = [cannibals]` (the unleash entry logs −8, +4) → `{ crueltyCount: 1, mercyCount: 1, schemeCount: 0, booCount: 0, hazardCount: 1, ethicsDelta: −25, suspicionDelta: +10 }`. With `interventions` ending `…, humiliate, humiliate, aid` and pragmatic mood, `booCount` is 1.

**Receipt copy (used by R9):** `The Price of the Sand — cruelty {c} · mercy {m} · schemes {s} · hazards {h} · ethics {+n or −n} · suspicion +{n}`. In `markusBriefing`, the existing `imperatorReaction` and Championship sentences are followed by nothing new except R1’s boo sentence; the ledger lives in the overlay (R9) to keep the briefing short.

**No engine change.** `stepImperatorTemperament`, `stepVice`, `interveneInRace` deltas and `imperialSuspicion` handling are untouched. This rule is the map and the receipt.

---

### R4 — The Hazard Paddock (the true price of a louder race)

**Comedy beat.** Every hazard is a hired appetite: it makes the whole field run faster, it makes the mob laugh at whoever is behind, and it does not care whose colours that racer wears. The bill is cash, reputation and the chance that the joke eats your own champion.

**The price list (existing `HAZARD_DEFS`, `RACE_HAZARD_BASE_COSTS`, `raceHazardCost` — no change):**

| Kind | Name | First cost | Hilarity base | fearBonus (pace + every live racer, per segment) | penalty (score − target, per segment) | comedy / humiliation per bite | killsAt (bites to out) | target | Ethics | Suspicion |
| :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :--- | :-: | :-: |
| `hellhound` | Starving Hellhound | 90 DA | 4 | +7 | −6 | +4 / +6 | 3 | slowest | −5 | +2 |
| `mauling_beast` | Mauling Beast | 140 DA | 8 | +9 | −9 | +6 / +10 | 2 | slowest | −7 | +3 |
| `breeding_beast` | Breeding Beast | 160 DA | 12 | +5 | −7 | +14 / +16 | 4 | slowest | −6 | +2 |
| `angry_spouse` | Angry Spouse | **20 DA** | 10 | +4 | −5 | +12 / +14 | 99 (never) | spouse | −2 | +1 |
| `ravens` | Ravens | **40 DA** | 8 | +2 | −4 | +9 / +4 | 99 (never) | leader | −1 | 0 |
| `cannibals` | Cannibal Pack | 180 DA | 12 | +10 | −10 | +8 / +12 | 2 | slowest | −8 | +4 |

- **Escalation:** `raceHazardCost(kind, hazardsOnTrack) = base + 40 × hazardsOnTrack`, where `hazardsOnTrack = (race.hazards ?? []).length`. A pre-race hellhound (`startRace(..., true)`) already sits in `race.hazards`, so it raises every later hazard’s price by 40 DA and blocks a second `hellhound` (“… is already on the track.”). One hazard of each kind is the maximum (6 on track).
- **Timing:** hazard effects are applied once per segment for all 10 `SEGMENTS`: every live racer gets `+fearBonus` pace; the hazard re-picks its target among the living each segment and subtracts `penalty`, adding its comedy/humiliation to the race totals (they feed `finalHilarity` via the funny field and feed `spectacle`). A hazard with `killsAt < 99` sets `alive:false` when a target’s cumulative bites reach `killsAt`; `killsAt: 99` can never remove a racer.
- **Targeting trap:** `target` is in `HAZARD_DEFS`. `slowest` hunts whoever is behind — usually your own champion if you are losing. `angry_spouse` looks for a `spouse`-kind entrant and, if none is on the track, falls back to `race.playerKey` (the house champion) or the first living racer — the 20-DA laugh can land on your own champion. `ravens` only pecks the leader and never kills. (A `player` branch exists in `resolveRace` but no hazard uses it.)
- **Winnings link:** `hazardBonus = hazards.length × 10 + (any hellhound ? 10 : 0)` is added to `spectacle` and to `imperatorScore` (positively under a sadistic throne, negatively under a benevolent one). `first_casualty` side bets pay only when a **hazard** removes a racer (the `casualtyOrder` list is filled from hazards only): decapitation, familicide and overdose never cash that bet. Bet odds for `first_casualty` = `max(1.6, 4.6 − 0.7 × hazards.length)`; stakes are clamped 10–500 DA.

**New exported helper (in `raceEngine.ts`, because it reads `HAZARD_DEFS` and `raceHazardCost`; `cursusChampionship.ts` must stay engine-free):**

```ts
export interface CursusHazardPreview { cost: number; hilarity: number; target: RaceHazard['target']; killsAt: number; warning: string; }
export function cursusHazardPreview(args: { kind: RaceHazardKind; hazardsOnTrack: number; priorKinds: RaceInterventionKind[]; houseStreak: number; condition: RaceConditionId; }): CursusHazardPreview;
```

- `cost = raceHazardCost(kind, max(0, floor(hazardsOnTrack)))`; `hilarity = cursusHilarityAct({ kind: 'unleash_beast', hazardKind: kind, priorKinds, priorSameHazard: 0, houseStreak, condition })`; `target`/`killsAt` from `HAZARD_DEFS[kind]`. Unknown kind → `{ cost: 0, hilarity: 0, target: 'slowest', killsAt: 99, warning: 'Unknown hazard.' }`, never throws.
- `warning`: `slowest` → `Hunts the slowest racer each segment — out after ${killsAt} bites.`; `leader` → `Pecks the leader each segment; never kills.`; `spouse` → `Goes for the consort; with no consort on the track it falls back to your champion.`
- `RaceTrack3D` hazard buttons: keep the existing `label · cost DA` / `✓` text, add `title` (or a small second line) with `+{hilarity} hilarity · {target} · out after {killsAt} bites · {ethics} Ethics · +{suspicion} suspicion`; recommended testid `race-hazard-preview-{kind}`. Values come from `cursusHazardPreview` using the race’s own `condition`, `hazards.length`, `interventions.map(i => i.kind)` and `getRaceRecord(campaign).streak` (passed into the component as props or computed where the campaign is already in scope).

**Worked sequential buys (streak 0, all prior acts are the hazards themselves, so the trailing applause run before hazard *i* is *i*):**

| Purchase order | Costs paid (DA) | Hilarity gains, clear | Hilarity gains, heat or mud |
| :--- | :--- | :--- | :--- |
| `hellhound, mauling_beast, breeding_beast, angry_spouse, ravens, cannibals` (table order) | 90, 180, 240, 140, 200, 380 → **1230** | 4, 9, 14, 13, 11, 18 → **+69** | 5, 11, 18, 16, 14, 23 → **+87** |
| `hellhound, mauling_beast, ravens, angry_spouse, breeding_beast, cannibals` (ascending base) | same **1230** (escalation total is 600 either way) | 4, 9, 10, 13, 17, 18 → **+71** | ×1.25 on each rounded gain |
| One hazard at a time, fresh track, clear, run 0 | 90 / 140 / 160 / 20 / 40 / 180 | 4 / 8 / 12 / 10 / 8 / 12 | ×1.25 on the first cast if the condition applies |

**Tactics worth printing next to the buttons:** hilarity per DA at first cast (clear, run 0) is `angry_spouse` 10/20 = **0.50**, `ravens` 8/40 = **0.20**, `breeding_beast` 12/160 = 0.075, `cannibals` 12/180 = 0.067, `mauling_beast` 8/140 = 0.057, `hellhound` 4/90 = 0.044. Cheap laughs first, the big jaws last: because the trailing-applause combo multiplies later gains (and every hazard is a fresh kind, there is no 0.5 repeat decay among them), ordering low bases before high bases adds +2 hilarity on the full set. On a Championship **heat** round every hazard and `decapitate`/`familicide` gets the ×1.25 cruelty factor; on **mud** every applause act gets ×1.25. The full six-hazard spree costs 1230 DA — more than the 500-DA Champion’s Purse — so the mob’s meter is not a profit centre; it is a settlement-time gamble. `unleashHazard` refuses duplicates before touching hilarity or the treasury.

---

### R5 — The Apothecary’s Roulette (dose ladder and overdose farce)

**Comedy beat.** The first dose is a sporting wager; the second is a confession; the fifth is a punchline with legs. Existing `doseRacer` already resolves a deterministic overdose and a collapse; this rule makes the ladder visible, pays the farce in Hilarity, and keeps every number already in the engine.

**Dose effects (existing `doseEffect`, unchanged):**

| Substance | Speed | Stamina | Comedy | Humiliation | Ethics | Addiction added on a normal dose | Base overdose risk | Cost / stock consumed |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :--- |
| `alcohol` | +8 | −12 | +10 | +5 | −1 | 0 (spouse/heir `alcoholism +8` instead) | 6% | **25 DA** + 1 `tavernState.stock` (if `tavernState` exists) |
| `soma` | +12 | +8 | +2 | 0 | −3 | `drugAddiction +10` | 18% | 1 `viceState.substances.soma.stock` (base street price 18 DA) |
| `nectar` | +6 | +4 | +12 | 0 | −2 | `drugAddiction +8` | 12% | 1 `nectar` stock (base 35 DA) |
| `dust` | +16 | −18 | +6 | 0 | −4 | `drugAddiction +14` | **30%** | 1 `dust` stock (base 70 DA) |

- `doseRacer` accepts any live entrant, house or rival (`target.doses` starts undefined → first dose = 1). Refusals: not running, dead/unknown target, not enough DA for alcohol (`Not enough DA for a round.`), dry tavern (`The tavern is dry.`), no vice stock (`No {substance} in the vice supply…`). Refused doses never append an intervention and never touch hilarity.
- Household cost of a normal dose (existing): spouse `alcoholism +8` for alcohol else `drugAddiction +effect.addiction`; heir `alcoholism +8` for alcohol and `drugAddiction +effect.addiction`; slave `drugAddiction +effect.addiction` and `health −2`. Rivals receive none of these (they have no household record).

**Overdose risk (existing formula, exported for the UI):**

```
risk%  = base + (doses − 1) × 15 + withdrawal × 0.1          // doses = the dose just taken (first = 1)
roll   = roll01(campaign.cycle×733 + hashString(targetKey)×31 + doses×17 + hashString(substance)×7) × 100
overdosed = roll < risk%
collapsed = overdosed && (doses >= 2 || target.stamina <= 20 || target.withdrawal >= 50)
```

| Substance | dose 1 | dose 2 | dose 3 | dose 4 | dose 5 | dose 6 | dose 7 | dose 8 |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| `alcohol` | 6% | 21% | 36% | 51% | 66% | 81% | 96% | 111% (always overserved) |
| `nectar` | 12% | 27% | 42% | 57% | 72% | 87% | 102% (always) | — |
| `soma` | 18% | 33% | 48% | 63% | 78% | 93% | 108% (always) | — |
| `dust` | 30% | 45% | 60% | 75% | 90% | 105% (always) | — | — |

Add `withdrawal × 0.1` percentage points to every cell (e.g. withdrawal 40 turns a first nectar dose into 16%). Collapse on a **first** dose needs `stamina ≤ 20` (or `withdrawal ≥ 50`); from the second dose any overdose collapses. The roll is fixed per (cycle, targetKey, dose number, substance): the same dose number on the same target in the same cycle always resolves the same way; a new cycle re-rolls.

**Overdose outcomes (existing):** a non-collapsed overdose keeps the normal effect but the intervention is still labelled `Dose {name} with {substance}`, its `effectHint` ends `· overdose`, and the outcome line is `{name} takes a hot dose and staggers; the fix is visibly too strong.` A collapse uses `{ speed: +3, stamina: −40, comedy: +25, humiliation: +20, ethics: base.ethics − 2, addiction: base.addiction }`, labels the act `Overdose {name} with {substance}`, sets `target.alive = false` and prints `{name} takes a hot dose, collapses frothing on the sand, and the crowd howls with laughter.` (existing copy — t3 may restyle; keep it theatrical, not clinical).

**t2 extension (flagged): the farce bonus.** In `doseRacer`, after the spec scheme gain has been computed and added to hilarity, add:

```ts
export function cursusOverdoseHilarityBonus(overdosed: boolean, collapsed: boolean): number; // 0 | 6 | 12
hilarity = clamp((race.hilarity ?? 0) + cursusHilarityAct({...}) + cursusOverdoseHilarityBonus(overdosed, collapsed), 0, 100);
```

- `+6` when `overdosed && !collapsed` (the wobble), `+12` when `collapsed`, `0` otherwise. It is additive after rounding, not multiplied by decay/heat/combo/condition. Applies in every race (open races track hilarity per spec §3.1); has no Momentum effect outside the Championship.
- Worked clear-track first doses (streak 0, run 0): `alcohol` normal `+5`, overdosed-and-staggering `5 + 6 = 11`, collapsed `5 + 12 = 17`; `nectar` `+5 / 11 / 17`; `soma` `+1 / 7 / 13`; `dust` `+1 / 7 / 13`. On an Eclipse Night round apply the ×1.5 night factor to the scheme gain first: alcohol/nectar `8 / 14 / 20`, soma/dust `2 / 8 / 14`.
- **Collateral:** a collapsed rival is `alive:false` and scores DNF (0) in the Championship round, replaced from `reserveKeys` after rounds 1–2 (spec §2.3); a collapsed house champion is a DNF (0 points, placement purse 0, swing −8) and needs a successor. Overdose deaths are **not** hazard casualties, so the `first_casualty` bet does not pay on them. The existing `casualtyOrder` comment in `resolveRace` already says so.

**New exported helper (in `raceEngine.ts`, beside `doseEffect`):**

```ts
export function cursusOverdoseRisk(substance: 'alcohol' | 'soma' | 'nectar' | 'dust', nextDose: number, withdrawal: number): number;
```

Returns percentage points: `base + (max(1, floor(nextDose)) − 1) × 15 + max(0, finite(withdrawal)) × 0.1`; non-finite inputs fall back to `base` (6/12/18/30). `RaceTrack3D` dose buttons become `alcohol · 6%` (round the value, cap the label at 100%) using the selected target’s `(target.doses ?? 0) + 1` and `target.withdrawal ?? 0`; `title` reads `Next dose: {risk}% overdose · collapses at dose ≥ 2 (or stamina ≤ 20, withdrawal ≥ 50)`. Recommended testid `race-overdose-risk-{substance}`. Refused doses show no preview change.

---

### R6 — The Cup and the Track (alcohol and the tavern ledger)

**Comedy beat.** The same cellar that sells the mob its courage sells the racer its wobble. Every cup poured on the sand is a cup missing from the tap-room, and every wild round the crowd witnesses makes the next night’s tavern fuller.

**Existing wiring (numbers unchanged):**

- `doseRacer(campaign, targetKey, 'alcohol')`: **25 DA**, decrements `tavernState.stock` by 1 (if `tavernState` exists; a legacy campaign without one skips the stock check — existing behaviour), uses the alcohol row of R5. `stepTavern` sells from the same stock.
- `tavernEngine.ts`: `INITIAL_TAVERN_STOCK = 120`, `TAVERN_STOCK_CAP = 2000`, `INITIAL_DRINK_PRICE = 8` (settable 1–40), `regulars` initial 35, cap 200. `buyTavernStock` adds `qty` drinks at **4 DA each**. `buyRound` costs 40 DA for +8 regulars. `serveDrink` credits the till `pricePerDrink`, stock −1, regulars +1, and raises household alcoholism: spouse +6 (grievance −3 on that pour), heir +7 (affinity +2), slave +8 (health +2); player −1 ethics, slave pour −2 ethics. `treatAlcoholism` costs 100 DA and removes 35 (spouse) / 30 (heir) / 25 (slave) alcoholism.
- `stepTavern` (once per `cycle`, guarded by `lastStepCycle`):

```
crowd     = clamp(arenaRecord?.crowdFervor ?? 20, 0, 100)
moodDrink = wickedness > 40 ? 1.15 : wickedness < −40 ? 0.9 : 1
sold      = min(stock, max(0, round(regulars × (0.45 + crowd / 250) × moodDrink)))
revenue   = sold × pricePerDrink;  dinarii += revenue;  regulars += revenue > 0 ? +1 : −2
```

- `crowdFervor` is fed by racing: `resolveRace` adds `round(spectacle / 8)` to `raceRecord.crowdFervor` (clamped 0–100) — a spectacle-80 round adds +10. Tavern alcoholism drift every cycle: spouse `+2` if `grievance ≥ 50` plus `+1` if any drink was sold; each heir `+2` if `affinity < 0` else `+1`.

**Worked demand (regulars 35, price 8 DA, stock ample):**

| crowdFervor | moodDrink | cups sold | revenue |
| :--- | :--- | :-: | :-: |
| 20 | 1 (pragmatic) | 19 | 152 DA |
| 60 | 1 (pragmatic) | 24 | 192 DA |
| 60 | 1.15 (sadistic, wickedness > 40) | 28 | 224 DA |
| 60 | 0.9 (benevolent, wickedness < −40) | 22 | 176 DA |

(Note the mood thresholds differ by one point from `getImperatorMood`: tavern `moodDrink` uses `> 40` / `< −40`, while the Imperator is sadistic at `≥ 40` and benevolent at `≤ −40`. At exactly ±40 moodDrink is 1. Existing behaviour; do not “fix” it silently.)

**New pure helper (in `tavernEngine.ts`):**

```ts
export interface TavernForecast { sold: number; revenue: number; pricePerDrink: number; crowdFervor: number; moodDrink: number; }
export function tavernForecast(campaign: CampaignState): TavernForecast;
```

Mirrors the four lines above with the same clamps and number guards (non-finite → initial values). `stepTavern` may be refactored to read from it; outputs must stay identical. `RaceTrack3D` (or the racing panel) can print `Tavern forecast next cycle: {sold} cups × {price} DA = {revenue} DA · crowd fervor {crowd} · ×{moodDrink} mood` — recommended testid `race-tavern-forecast`.

**t2 extension (flagged, Championship only): race-day thirst bump.** In `doseRacer`, when `substance === 'alcohol'`, the dose is accepted and `race.cursus` exists, also add `+1` to `tavernState.regulars` (clamp 200) — the mob wants what the racer had. Open races do not get the bump. One regular is worth roughly one more cup at crowdFervor 60 (36 regulars → round(24.84) = 25 cups, +8 DA at price 8); across a three-round series this is flavour and a small nudge, not a money printer. Repeated `doseRacer('alcohol')` also drains stock at one drink per act, so a dry tavern refuses with `The tavern is dry.` until restocked at 4 DA a drink.

**Read with R9:** the cellar receipt line appears whenever the round included `dose_alcohol` or `sabotage_alcohol` (R9 receipt 6), after the verdict beat: `The cellar: {alcoholActs} cup(s) on the sand; next cycle’s forecast {sold} cups × {price} DA = {revenue} DA.` New copy is flavour only; `stepTavern`’s selling logic is untouched.

---

### R7 — The Underworld’s Track Pass (vice supply, heat and sabotage)

**Comedy beat.** The dens are not a shop; they are a weather system that follows the throne. A sadistic Imperator leaves the cellar door open and the comfort district lit; a benevolent one boards it shut, and the house chemist discovers the wine of poverty. Night rounds are the vice round: schemes near-double in hilarity while the mob squints.

**Availability by mood (existing `initialViceState`, `stepVice` — no change):**

| Field | Benevolent (wickedness ≤ −40) | Pragmatic (−39…39) | Sadistic (≥ 40) |
| :--- | :--- | :--- | :--- |
| flags in `initialViceState` / `stepVice` | `benevolent = true` | neither | `wicked = true` |
| `dealers` (initial; drift per cycle) | 0; −2 (clamp 0–12) | 2; 0 | 4; +1 (clamp 0–12) |
| `soma` / `nectar` / `dust` stock (initial) | 0 / 0 / 0 | 12 / 6 / 0 | 30 / 18 / 8 |
| `comfortDistrict` | closed (false) | whatever it was (initial false) | open (forced true) |
| `heat` (initial; drift per cycle) | 45; −4 | 25; −1 | 10; 0, plus +3 per drug lab, +2 for the comfort district |

- `buySubstance` refuses when `dealers ≤ 0` (`No dealer will touch this market under the current Imperator.`); each accepted buy adds `+1` heat, moves street price by 0.3 per unit (bounded 0.6×–2× the base price 18/35/70 for soma/nectar/dust) and uses average-price slippage. `sellSubstance` adds `+2` heat per unit. `stepVice` at `heat ≥ 70` adds `imperialSuspicion += 3` and drops heat by 12 (`A regulator raid is becoming likely.`). `bribeViceRegulators` costs **200 DA** (through `pragmaticTithe`) and removes **25 heat**. `treatDrugAddiction` costs 150 DA and removes 35 (player / spouse / heir) or 25 (slave).
- Drug labs (`buildDrugLab`: 600 DA + 3 Promethium + 2 Aether Cores, Chemist or Imperator office): each cycle a staffed lab produces `max(1, round(capacity / 8 + workerCount × 2))` units into `substances[produces].stock`; each lab adds +3 heat; workers accrue `drugAddiction +3` per cycle (slaves also `health −2`). Stock is the only thing `doseRacer` needs for soma/nectar/dust.

**Sabotage of rivals (existing `sabotageRacer`; cannot target `race.playerKey`, message `Sabotage a rival, not your own racer.`):**

| Method | Cost | Requires | Speed / Stamina / Comedy / Humiliation | Ethics / Suspicion | Hilarity base, clear → night |
| :--- | :-: | :--- | :--- | :-: | :-: |
| `chemical` | 120 DA | — | −14 / −18 / +6 / +5 | −5 / +3 | 4 → **6** |
| `alcohol` | 120 DA | — | −8 / −10 / +14 / +12 | −2 / +1 | 6 → **9** |
| `comfort` | 150 DA | `viceState.comfortDistrict` or `dealers > 0`, else refusal `The comfort district is closed under this Imperator.` | −10 / −12 / +10 / +18 | −3 / +2 | 6 → **9** |

Extras (existing): a slave target loses `health −8` under any method; a spouse target gains `alcoholism +10` under `alcohol`.

**Scheme hilarity ladder (spec §3.2 bases × Eclipse Night 1.5, first use, streak 0):**

| Action | Clear (base) | Night (×1.5) | Effective price |
| :--- | :-: | :-: | :--- |
| `dose_alcohol` | 5 | **8** | 25 DA + 1 tavern stock (R6) |
| `dose_nectar` | 5 | **8** | 1 nectar stock |
| `dose_soma` | 1 | **2** | 1 soma stock |
| `dose_dust` | 1 | **2** | 1 dust stock |
| `sabotage_chemical` | 4 | **6** | 120 DA |
| `sabotage_alcohol` | 6 | **9** | 120 DA |
| `sabotage_comfort` | 6 | **9** | 150 DA (district/dealers gate) |

Schemes never receive the trailing-applause combo (spec §3.2), only the ×0.5 repeat decay of the same kind, the house win-streak heat factor (up to ×1.6 at streak 6+) and the night ×1.5. Example: two `dose_alcohol` on a night round → 8, then `round(5 × 0.5 × 1.5) = 4`; two `sabotage_comfort` on a night round → 9, then `round(6 × 0.5 × 1.5) = 5`. On a clear round they are 5, 2 and 6, 3.

**t2 extension (flagged, Championship only): vice heat tick.** In `doseRacer` (for `soma`, `nectar`, `dust` only — alcohol is the tavern’s business, R6) and in `sabotageRacer`, when the action is accepted and `race.cursus` exists, add `+1` to `viceState.heat` (ensure the state with `ensureVice`-style defaults; clamp 0–100). Open races do not tick heat. Over a three-round series with, say, six vice acts that is +6 heat on top of the cycle drift — enough to matter with labs running, never enough to raid by itself. This closes the R3 loop: vice acts → heat → raid at ≥ 70 → suspicion +3 → the throne hardens → dens open wider.

**Copy / HUD:** in the HUD, show `Vice heat {heat}/100` (recommended testid `race-vice-heat`) beside the dose/sabotage rows when `campaign.viceState` exists; the panel’s existing vice section already explains supply. Under a benevolent Imperator the comfort button must visibly explain its refusal; do not hide it (the refusal message is the joke).

---

### R8 — Crowd Laughs and Cheers (live bands and reactions)

**Why.** The spec leaves live band names and flavour copy to t2/t3. This rule fixes the bands, gives a pure priority-ordered reaction selector, and wires a second line into the `crowdLine` block of `RaceTrack3D` so every act gets an instant verdict instead of only its `outcomeText`.

**Live Hilarity bands (in `cursusChampionship.ts`):**

```ts
export type CursusHilarityBandId = 'cold' | 'chuckling' | 'roaring' | 'hysterical';
export const CURSUS_HILARITY_BANDS: ReadonlyArray<{ id: CursusHilarityBandId; min: number; max: number }> = [
  { id: 'cold', min: 0, max: 24 },
  { id: 'chuckling', min: 25, max: 49 },
  { id: 'roaring', min: 50, max: 74 },
  { id: 'hysterical', min: 75, max: 100 },
];
// Stable id + index for t3's label map (43b): cold → Stony, chuckling → Tittering, roaring → Howling, hysterical → Hysterical.
export function cursusHilarityBand(hilarity: number): { id: CursusHilarityBandId; min: number; max: number; index: 0 | 1 | 2 | 3 };
```

`cursusHilarityBand` floors and clamps to 0–100; non-finite or missing → `cold` (index 0). This helper is the **single band table**: the HUD takes its display label from t3’s 43b id→label map (`cold → Stony`, `chuckling → Tittering`, `roaring → Howling`, `hysterical → Hysterical`) and prints it beside the existing `race-hilarity` readout as `Hilarity {h}/100 · {Label}` (recommended testid `race-hilarity-band`; per 43b). Live bands must never display the words Cold or Roaring — those belong to the Momentum tiers (Cold / Warming / Roaring / Frenzied). The `{Label}` placeholders in this brief resolve through that 43b map; the helper returns only `id`, `index` and thresholds, so t4 keeps one table.

**Reaction selector (pure, in `cursusChampionship.ts`):**

```ts
export type CursusCrowdReactionKind = 'boo' | 'gasp' | 'cheer' | 'laugh' | 'silence';
export interface CursusCrowdReaction { kind: CursusCrowdReactionKind; band: CursusHilarityBandId; tierUp: boolean; line: string; }
export function cursusCrowdReaction(args: {
  before: number; after: number;            // live Hilarity immediately before / after this act (after clamp)
  kind: RaceInterventionKind;
  comedyDelta: number;                      // the new intervention entry’s comedyDelta (a hazard entry carries hazard.comedy)
  casualty: boolean;                        // this act newly set a racer alive:false (decapitate, familicide, overdose collapse)
  boo: boolean;                             // cursusSoftnessBoos(race.interventions, mood).lastWasBoo for this act
}): CursusCrowdReaction;
```

**Priority — first match wins:**

| Order | Condition | Kind | Copy default |
| :-: | :--- | :--- | :--- |
| 1 | `boo` | `boo` | `The mob boos the tenderness. “We came for a nightmare, not a lullaby!”` |
| 2 | `casualty` | `gasp` | `A thousand held breaths — then a roar. The sand has its gasp.` |
| 3 | band index after > band index before | `cheer` (`tierUp: true`) | `The stands rise. Hilarity {after} — {Label}.` |
| 4 | `comedyDelta ≥ 8` | `laugh` | `A wave of laughter rolls down the cheap seats.` |
| 5 | `after − before < 0` (and not a boo) | `silence` | `A polite cough from the back rows.` |
| 6 | otherwise | `silence` | `The mob watches. It has seen worse — recently.` |

`band` is the band of `after`. `tierUp` is true only for row 3. `comedyDelta` is finite-guarded (non-finite → 0). Unknown `kind` is allowed and simply cannot cause a casualty. Pick copy deterministically among two or three variants per kind via the band index (e.g. `lines[band.index % lines.length]`); no clocks, no RNG.

**Worked sequence — clear track, streak 0, pragmatic Imperator, live Hilarity starts at 0:**

| # | Act (target) | Gain | Hilarity | Band | `comedyDelta` | Reaction | Why |
| :-: | :--- | --: | :--- | :--- | --: | :--- | :--- |
| 1 | `humiliate` rival | +8 | 0 → 8 | cold | +15 | **laugh** | comedy ≥ 8 |
| 2 | `humiliate` rival again | +4 | 8 → 12 | cold | +15 | **laugh** | repeat decay; still ≥ 8 |
| 3 | `enter_track` champion | +10 | 12 → 22 | cold | +10 | **laugh** | trailing run 2 → round(8×1.2) = 10 |
| 4 | `beat` rival | +8 | 22 → 30 | cold → chuckling | +8 | **cheer** | first crossing of 25 beats the laugh rule |
| 5 | `decapitate` rival | +20 | 30 → 50 | chuckling → roaring | +25 | **gasp** | casualty beats the tier crossing |
| 6 | `aid` champion | −3 | 50 → 47 | roaring → chuckling | 0 | **boo** | run before the act is 5 ≥ 2 → boo, −2 Momentum |

Other checks: a lone `nourish` at 0 → −3, clamped to 0 → `silence` (no boo, run 0); `dose_soma` first use at 0 (gain 1, `comedyDelta` 2) → `silence`; `dose_alcohol` at 20 → 25 on a clear track (gain 5) → `cheer`; a pre-race hellhound seeds Hilarity (e.g. 4 on a clear track) before the first act, so the first act’s `before` is that seed.

**Wiring in `RaceTrack3D.tsx`:**

- Keep `crowdLine` = last act’s `outcomeText` (or the hazard-names / waiting fallback) as the first line. Add a second `crowdReactionLine` in `#E6C7F5` whenever the race is running and `race.interventions.length > 0`; recommended testid `race-crowd-reaction`.
- `before`/`after` are tracked in the component from successive `race.hilarity` values (a ref initialised to `race.hilarity ?? 0`, updated in the render loop or a `useEffect([race.interventions.length, race.hilarity])`): when `interventions.length` grows, `before` = the previous stored value, `after` = `race.hilarity ?? 0`, then store `after`. Do **not** recompute gains in React; the engine already wrote the value.
- `casualty` = the new act’s `kind` is `decapitate` or `familicide`, or its `label` starts with `Overdose ` (the existing collapse label — `doseRacer` prefixes it that way), or the newly acted-on entrant is now `alive === false` and was alive before. `boo` = `cursusSoftnessBoos(race.interventions, race.imperatorMood).lastWasBoo`. `comedyDelta` = last intervention entry’s `comedyDelta`.
- The live band word uses `cursusHilarityBand(race.hilarity ?? 0)`; after resolution the overlay uses `cursusHilarityBand(finalHilarity)`.

---

### R9 — The Verdict and the Receipt (post-race emotional beats)

**Why.** The overlay already shows finish order, spectacle, imperatorScore, prize, awards, eulogies and `imperatorReaction`. This rule adds a deterministic **verdict beat** (what the round meant) and a **receipt** (what the house spent to get it), so a DNF, a booed win and a 500-DA crowning all read as story, not just numbers.

**New pure selector (in `cursusChampionship.ts`):**

```ts
export type CursusPostRaceBeatId =
  | 'final_house_champion' | 'final_rival_champion' | 'final_no_contest'
  | 'house_dnf_overdose' | 'house_dnf'
  | 'house_win_with_boo' | 'house_win_hysterical' | 'house_win'
  | 'house_placed' | 'open_race';
export interface CursusPostRaceBeat { id: CursusPostRaceBeatId; headline: string; subline: string; }
export function cursusPostRaceBeat(args: {
  isChampionship: boolean; isFinal: boolean;
  houseChampion: boolean; championExists: boolean;
  series: number; championName: string; championPoints: number;
  houseName: string; houseWon: boolean; housePlace: number;        // 0 = DNF, 1..5 = place among survivors
  houseDnfCause?: 'overdose' | 'hazard' | 'cruelty' | 'unknown';
  finalHilarity: number; booCount: number; booPenalty: number;
  dividend: number; placementPurse: number;
}): CursusPostRaceBeat;
```

**Beat table (first matching row wins; numbers are filled from the args, never recomputed; rows 4–9 apply only inside a Championship, `isChampionship === true`, so an open race always lands on `open_race`):**

| # | id | Condition | Headline | Subline |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `final_house_champion` | championship round 3, a champion exists (`championExists`), `houseChampion` (incl. posthumous, spec §2.5) | **THE GOLDEN CURSUS IS YOURS** | `Cursus Champion, Series {series}: {championName} — {championPoints} points. The laurel stays in the house.` t3 owns the ceremony staging around it |
| 2 | `final_rival_champion` | round 3, a champion exists, not house | **THE LAUREL LEAVES THE HOUSE** | `{championName} is Cursus Champion, Series {series}, with {championPoints} points. The bookmakers send their regards.` |
| 3 | `final_no_contest` | round 3, no champion (all zero, spec §2.5) | **A SERIES WITHOUT A CHAMPION** | `Nobody finished with a point. The Cursus closes without a laurel.` |
| 4 | `house_dnf_overdose` | `isChampionship`, not round 3 (or no champion beat applies), `housePlace === 0`, `houseDnfCause === 'overdose'` | **THE CUP WINS** | `{houseName} is out (DNF, 0 points, −8 Momentum). The crowd howled anyway: Hilarity {finalHilarity}, dividend +{dividend} DA.` |
| 5 | `house_dnf` | `isChampionship`, `housePlace === 0` | **THE SAND KEEPS ITS OWN** | `{houseName} does not finish (DNF, 0 points, −8 Momentum). Hilarity {finalHilarity} still paid +{dividend} DA.` |
| 6 | `house_win_with_boo` | `isChampionship`, `houseWon`, `booCount > 0` | **A WIN THE MOB BOOED** | `{houseName} takes the finish — and the mob booed your softness {booCount}× (Momentum −{booPenalty}). Hilarity {finalHilarity}.` |
| 7 | `house_win_hysterical` | `isChampionship`, `houseWon`, `finalHilarity ≥ 75` | **A HOWLING WIN** | `{houseName} wins while the stands lose their minds. Hilarity {finalHilarity} — Hysterical.` |
| 8 | `house_win` | `isChampionship`, `houseWon` | **VICTORY IN THE CURSUS** | `{houseName} takes the finish. Hilarity {finalHilarity}; dividend +{dividend} DA; round purse +{placementPurse} DA.` |
| 9 | `house_placed` | `isChampionship`, `housePlace > 0` | **THE MOB HAS DECIDED** | `{houseName} places {place}. Hilarity {finalHilarity}; dividend +{dividend} DA.` |
| 10 | `open_race` | anything else | `Official Finish` | empty string — the existing overlay headline logic stays for open races |

`houseDnfCause` is supplied by the caller: `'overdose'` when the last intervention on the house champion has kind `dose_*` and label starting `Overdose `, `'cruelty'` when the house champion was removed by `decapitate`/`familicide`, `'hazard'` otherwise. For the final round, beats 1–3 take precedence over the DNF/win beats; the receipts below still print the house’s round lines.

**Receipts (rendered under the beat, in this order; each only when its count > 0):**

1. **Hilarity dividend line** (Championship only): `Hilarity dividend +{dividend} DA (final Hilarity {finalHilarity} · {Label}).`
2. **Boo line:** R1 copy; benevolent version has no number.
3. **Throne ledger line** from `cursusThroneLedger`: e.g. `Throne ledger +{delta}: cruelty {15×c or −15×c} · humiliation {round(h/2) or 0} · hazards {+hazardBonus or −hazardBonus} · mercy {−5×m or +10×m}.` For pragmatic: `Throne ledger +25: the Imperator nods at a winning ledger.` / `+0: the Imperator shrugs.`
4. **Price of the Sand line** from `cursusRoundLedger`: `The Price of the Sand — cruelty {c} · mercy {m} · schemes {s} · hazards {h} · ethics {signed} · suspicion +{n}.`
5. **Mercy receipt** (when `mercyCount > 0`): `Mercy {m}×: the mob cooled {3×aid + 2×motivate + 3×nourish} Hilarity; the Imperator {+10 each under benevolent · −5 each under sadistic · 0 pragmatic}.` and the stat grants in short form (`aid +10/+10`, `motivate +8/+8`, `nourish +4/+10`).
6. **Cellar line** (when the round had `dose_alcohol` or `sabotage_alcohol`): `The cellar: {alcoholActs} cup(s) on the sand; next cycle’s forecast {tavernForecast.sold} cups × {price} DA = {revenue} DA.` (uses `tavernForecast`, R6).

**Overlay wiring (`RaceTrack3D.tsx`, results panel):** keep the existing finish list, spectacle/imperatorScore/prize/wager grid, awards grid, eulogy box and `imperatorReaction`. Replace the `YOUR RACER WINS` / `THE CROWD HAS DECIDED` line with `beat.headline` and, below it, `beat.subline` when `beat.id !== 'open_race'`. Put the receipts in one bordered monospace box below `imperatorReaction`. Recommended testids: `race-post-race-beat`, `race-post-race-receipt`. t3 owns the ceremony visual for beat 1 (trophy, crowd roar) and may restyle copy; ids and priority stay. Per 43b, the verdict beat and the receipt block are hosted in the ceremony/result footer as a sibling block above the Return button, with the testids fixed there (`race-post-race-beat`, `race-post-race-receipt`).

**`markusBriefing`:** the spec’s Championship settlement sentence runs first; append only ` The mob booed your tenderness {count}× (Momentum −{penalty}).` when `booPenalty > 0`. Everything else lives in the overlay; `resolveRace`’s returned `message` stays `Race won.` / `Race lost.`

**Worked beats:** round 2, house placed 2nd, hilarity 58, no boos → `house_placed` (`58 × 0.3 = 17.4 → 17 DA` dividend). Round 3, house champion with 30 points → `final_house_champion`. Round 3, rival on 24 points → `final_rival_champion`. House champion collapsed by the third dust dose → `house_dnf_overdose`. Win with one qualifying boo under a pragmatic throne → `house_win_with_boo`, not `house_win`. Win at hilarity 80 with no boos → `house_win_hysterical`. Open race (no `race.cursus`) → `open_race`.

---

## 5. Spec audit notes and reconciliations (flagged while reading 43)

These are findings for the spec owner / t5; none changes an engine number. Where a rule above touches the spec, the reconciliation is stated here.

| # | Finding | Handling in this brief |
| :-: | :--- | :--- |
| A1 | Spec §3.3 says “a DNF can never raise Momentum above `before`”, but its own formula gives `+10 − 8 = +2` when a DNF round reaches `finalHilarity ≥ 90` (and spec test 14 asserts that exact formula). | Keep the formula; correct the sentence in the spec/docs to “a DNF gains at most +2 Momentum and only on a 90+ hilarity round”. R1’s boo penalty can only lower it. t5 should not assert the old sentence. |
| A2 | `startRace` sets `imperatorPresent` at wickedness `> 35` but `getImperatorMood` returns `sadistic` only at `≥ 40`: 36–39 is a present but pragmatic Imperator. The tavern’s `moodDrink` also uses `> 40` / `< −40`, one point different from the mood buckets at exactly ±40. | Read `race.imperatorMood` in every rule and in the HUD; never infer mood from presence. Do not “fix” the thresholds here. |
| A3 | `mercyCount` in `resolveRace` counts `aid`, `nourish` and `motivate` alike, though their stat grants differ (+10/+10, +4/+10 with hunger/fatness changes, +8/+8 with heir affinity). | R1/R2 use the same set; the mercy receipt (R9) prints the real grants, not a flat number. |
| A4 | Spec §3.1 says open races track Hilarity too. | Rules that write Hilarity apply in every race (R5 farce bonus; R8 reactions; live boo copy). Championship-only terms: R1 Momentum penalty, R6 regulars bump, R7 heat tick. R2/R3/R4/R9 receipts work in both. |
| A5 | `angry_spouse` targets a `spouse`-kind entrant and, if none is on the track, `resolveRace` falls back to `race.playerKey` (or the first living racer). `ravens` targets the leader and `killsAt: 99` can never remove anyone. | Documented in R4 preview warnings and the targeting trap. No engine change. |
| A6 | `interveneInRace(..., 'unleash_beast')` appends an intervention but does not add a hazard to `race.hazards` (already flagged in spec §10); because `startRace` always writes a `hazards` array, the `starvingHellhound` fallback in `resolveRace` never fires for it, so the act has no race-simulation effect — only the log entry, the ethics/suspicion deltas and (from the spec table) the applause hilarity base 4. | `cursusRoundLedger.hazardCount` counts `race.hazards` only; the Hilarity base 4 applies via `CURSUS_HILARITY_BASE`. No new amplification; `cursusHazardPreview` is for `unleashHazard` kinds only. |
| A7 | `doseRacer` accepts rivals; a collapsed rival is `alive:false`. | In the Championship this is an ordinary DNF (0 points) and triggers reserve substitution after rounds 1–2 per spec §2.3. Overdose is never a hazard casualty, so `first_casualty` bets do not pay on it. |
| A8 | Live band names in spec §7 (“Cold, Chuckling, Roaring, Hysterical”) risk colliding with Momentum tier names (Cold, Warming, Roaring, Frenzied). | 43b (t3) maps the ids to display labels **Stony / Tittering / Howling / Hysterical**; ids and thresholds live only in this brief’s `CURSUS_HILARITY_BANDS`. See R8. |
| A9 | Spec test 12’s sequence (`humiliate, humiliate, enter_track, aid, …`) contains a boo-triggering mercy act under R1. | Test 12 asserts live Hilarity values only, which R1 does not touch (`aid` still −3 → 19). If anyone resolves that fixture and checks Momentum, expect the pragmatic boo penalty of −2. |
| A10 | Spec §3.2 says “mercy cools; no decay, no factors”; R1 must not alter the live Hilarity write. | R1 lives entirely at settlement (Momentum) and in copy. `cursusHilarityAct` is untouched. |

---

## 6. Edge cases and failure modes

| # | Case | Required behaviour |
| :-: | :--- | :--- |
| 1 | Mercy as the opener, or immediately after a mercy | `run` before the act is 0 → no boo, even under a sadistic throne. Second mercy in a row never boos unless a new applause run preceded it. |
| 2 | Mercy after a scheme | Scheme resets the run → no boo. `humiliate, dose_soma, aid` → 0 boos. |
| 3 | Applause run interrupted then resumed | Only the current trailing run counts: `humiliate, humiliate, dose_soma, aid` → run 0 → no boo. |
| 4 | Unknown or missing intervention kind | Treated as non-applause, resets the run; never throws. Non-array `interventions` → `{count: 0, penalty: 0, lastWasBoo: false}`. |
| 5 | Legacy race without `imperatorMood` | `cursusSoftnessBoos` / `cursusRoundLedger` default to pragmatic; no penalty surprises. |
| 6 | Benevolent boo | Counted and shown, `penalty` always 0. Sadistic cap 12, pragmatic cap 6, Momentum floored at 0. |
| 7 | Boo on the final round | Penalty applies before the series resets; stored in the honour row’s `momentum` and `lastResult.momentumAfter` via the spec’s existing fields. No new field. |
| 8 | Mercy on a rival | Still a mercy act (`mercyCount`, boo count inclusive); the mob dislikes aiding the opposition as much as aiding your own. |
| 9 | Hazard already on track / not enough DA / unknown kind | Refused before any write: hilarity, treasury, suspicion untouched; preview returns safe zeros for unknown kinds. |
| 10 | `angry_spouse` with no spouse entrant / a spouse-kind house champion | Targets the `spouse` entrant wherever it is, else falls back to `race.playerKey` — the 20-DA laugh can bite the house. Preview warning says so. |
| 11 | Hazard kills the house champion | `alive:false` → DNF (0 points, swing −8, no placement purse) and a successor is required next round (spec §2.8); `first_casualty` bets on that racer pay, unlike decapitation or overdose. |
| 12 | Overdose risk ≥ 100 | Always overdosed; collapse still requires `doses ≥ 2 \|\| stamina ≤ 20 \|\| withdrawal ≥ 50` (always true at dose ≥ 2). Display caps the label at 100%. |
| 13 | Deterministic roll | Same cycle, target key, dose number and substance → same result on re-preview; different cycle → new roll. Hilarity bonus is added only for an accepted dose. |
| 14 | Refused dose / sabotage / hazard | No intervention entry, no farce bonus, no heat tick, no regulars bump; hilarity unchanged. |
| 15 | Collapsed house champion in round 3 | DNF; the dead racer keeps earlier points and can still be crowned posthumously (spec §2.5); beat 1–3 (final) takes precedence over `house_dnf_overdose`, receipts still print. |
| 16 | Collapsed rival in rounds 1–2 | Replaced from `reserveKeys`; the fallen rival stays on the board with 0 for that round. |
| 17 | Open race (no `race.cursus`) | No Momentum, no boo penalty, no regulars bump, no heat tick; farce bonus still applies to tracked hilarity; beat selects `open_race` (existing overlay headline kept); receipts limited to throne ledger, price line, mercy line, cellar line. |
| 18 | Legacy campaign without `tavernState` / `viceState` | `doseRacer('alcohol')` keeps its existing skip of the stock check; no regulars bump is applied; `tavernForecast` uses `initialTavernState()` values; heat tick is skipped when `viceState` is absent. `stepTavern` still calls `ensureTavern` itself. |
| 19 | HUD reaction after resolution | Once `race.status === 'resolved'`, stop live reaction tracking; show `cursusHilarityBand(finalHilarity)` and the R9 beat/receipts instead. |
| 20 | Corrupt / NaN numbers in helper inputs | Every helper finite-guards (`Math.max(0, Math.floor(...))`, non-finite → 0 or mood default). `cursusHilarityBand(NaN)` → cold. No helper throws or returns NaN. |
| 21 | Same mercy sequence, different thrones | Penalty and threshold change with `race.imperatorMood` frozen at `startRace`; `stepImperatorTemperament` mid-race cannot change the mood of a race already started. |

---

## 7. Tests (for t4 implementation, t5 verification)

All deterministic and pure. Add a `cursusCruelty` describe-block in `src/game/cursusChampionship.test.ts` (pure helpers) and engine assertions in `src/game/raceEngine.test.ts` (or the same new file). Use the spec’s fixture (`withHousehold(createInitialCampaign(PROFILE))`, `dinarii ≥ 5000`, Brutus `beast:beast_molossian_hound`).

**Pure — R1 boos**
1. `cursusSoftnessBoos([], 'pragmatic')` → `{count: 0, penalty: 0, perBoo: 2, threshold: 2, lastWasBoo: false}`; undefined mood behaves as pragmatic.
2. Worked table of R1: pragmatic `[humiliate, humiliate, aid]` → count 1, penalty 2, `lastWasBoo` true; `[humiliate, aid]` → 0; `[humiliate, aid, aid]` → 0; `[humiliate, humiliate, aid, nourish, motivate]` → 1; `[humiliate, dose_soma, aid]` → 0; `[humiliate, humiliate, beat, aid]` → 1; five qualifying boos → penalty 6 (cap).
3. Sadistic: threshold 1, perBoo 4, cap 12 (`[humiliate, aid]` → 1, 4; `[humiliate, humiliate, aid, beat, aid]` → 2, 8; four qualifying boos → 12). Benevolent: count is still computed with threshold 2, penalty always 0. Unknown kind breaks the run; non-array input is safe.

**Pure — R2 throne ledger**
4. `cursusThroneLedger` matches every worked row of R2 (75, 10, 30, 5, −50, +25/0); unknown mood → pragmatic; non-finite inputs → 0, no NaN.
5. Parity: for a deterministic sweep of ~200 argument tuples, `(PLACEMENT_POINTS[place] ?? 10) + Math.round(spectacle × 0.5) + delta` equals the existing `resolveRace` `imperatorScore` formula rounded and clamped 0–200 (after t4’s optional refactor).

**Pure — R3 round ledger**
6. `cursusRoundLedger` worked example of R3 → `{crueltyCount: 1, mercyCount: 1, schemeCount: 0, booCount: 0, hazardCount: 1, ethicsDelta: −25, suspicionDelta: +10}`; with a trailing `humiliate, humiliate, aid` the pragmatic `booCount` is 1; missing `hazards` → 0; non-finite deltas ignored.

**Pure — R8 bands and reactions**
7. `cursusHilarityBand`: 0, 24 → cold; 25, 49 → chuckling; 50, 74 → roaring; 75, 100 → hysterical; −5 → cold; 999 → hysterical; NaN/undefined → cold; returns the stable `index` 0–3 and `id`.
8. `cursusCrowdReaction` worked sequence of R8 (laugh, laugh, laugh, cheer with `tierUp`, gasp, boo) using the engine-computed gains; priority checks: boo + casualty → boo; casualty + tierUp → gasp; tierUp + comedy ≥ 8 → cheer; negative gain without boo → silence; `dose_soma` 0→1 with comedyDelta 2 → silence; non-finite `comedyDelta` → treated as 0; `band` always equals `cursusHilarityBand(after).id`.

**Pure — R9 beats**
9. `cursusPostRaceBeat` priority: final house champion beats win_hysterical; final rival champion; final no-contest; DNF overdose beats plain DNF; win + booCount>0 → `house_win_with_boo` before `house_win_hysterical`/`house_win`; hilarity 80 win → `house_win_hysterical`; win at 60 → `house_win`; placed round 2 at 58 → `house_placed` with dividend 17; open race → `open_race`. Headlines/subtitles interpolate the args verbatim; non-finite numbers render 0, never NaN.

**Engine — settlement**
10. Boo penalty at settlement: start a Championship round, apply `humiliate` ×2 on a rival then `aid` on the champion, resolve; `momentumAfter === clamp(before + Math.round(finalHilarity / 10) + swing − 2, 0, 100)` for pragmatic; repeat under a sadistic and a benevolent Imperator fixture (set `imperatorWickedness` ±60): −4 per boo (cap 12) and 0 respectively. Live Hilarity and `dividend` equal the spec formula exactly (`Math.round(finalHilarity × 0.3)`).
11. Spec preservation: all spec §9 engine tests 8–22 stay green unmodified; in particular test 13–17 fixtures have no mercy act, so their `momentumAfter` equals the spec formula.

**Engine — dose farce**
12. `cursusOverdoseRisk`: alcohol/nectar/soma/dust first dose 6/12/18/30; dose 2 with withdrawal 0: 21/27/33/45; withdrawal 40 adds 4 to every value; non-finite → base; dose ≤ 1 → first-dose value.
13. `cursusOverdoseHilarityBonus`: (false,false) 0, (true,false) 6, (true,true) 12, (false,true) 0. Engine test: find a deterministic (cycle, targetKey, dose, substance) that yields `overdosed && !collapsed` and one that yields `collapsed` (e.g. a fresh rival with stamina ≤ 20 or a second dose); assert hilarity gains `spec scheme gain + 6` and `+ 12` respectively, clamped at 100; a non-overdosed dose equals the spec gain only. Refused dose (poor treasury / zero stock / dead target) leaves `hilarity` and `interventions` untouched.

**Engine — tavern / vice**
14. `tavernForecast` matches `stepTavern` `sold` for the four worked rows of R6 (35 regulars: 19, 24, 28, 22 at crowdFervor 20/60/60/60 and moodDrink 1/1/1.15/0.9). `stepTavern` output unchanged after any refactor (deep-equal on two fresh campaigns).
15. Championship `doseRacer('alcohol')` on a fixture with tavern stock: `dinarii −25`, stock −1, `tavernState.regulars +1` (clamped 200); an open race (no `race.cursus`) leaves `regulars` unchanged; when `regulars` is already 200 it stays 200.
16. Championship vice heat tick: accepted `doseRacer('soma')` or `sabotageRacer(..., 'chemical')` adds +1 `viceState.heat`; alcohol dose does not; refused sabotage (comfort closed, not enough DA) adds none; open race adds none; missing `viceState` does not crash.
17. Mood availability sanity (read-only): `initialViceState` at wickedness 60 gives dealers 4, dust stock 8, comfortDistrict true; at −60 gives dealers 0 and all vice stocks 0, and `sabotageRacer(..., 'comfort')` refuses with the closed-district message unless dealers > 0.

**UI / E2E hooks (recommended for t3, smoke-tested by t5)**
- `race-hilarity-band` reads `{Label}` from the 43b id→label map (Stony / Tittering / Howling / Hysterical) and updates after each act; `race-crowd-reaction` shows `boo` copy after the worked sequence `humiliate, humiliate, enter_track, beat, decapitate, aid`.
- Hazard button titles / `race-hazard-preview-{kind}` show cost and hilarity before purchase (e.g. `ravens · 40 DA` with `+8 hilarity` on a clear round, `+10` after one prior applause act, `+9` cost `80 DA` with one hazard already out).
- Dose buttons / `race-overdose-risk-{substance}` show `6% / 12% / 18% / 30%` for a fresh target and rise after each accepted dose.
- Results overlay shows `race-post-race-beat` with the expected id’s headline and `race-post-race-receipt` containing the Price of the Sand line; a Championship win with a qualifying boo shows the booed-win headline and the Momentum penalty sentence in the briefing.

---

## 8. Files, ownership and handoff

**Written by t2 (this task):** only `docs/plans/living-arena/43a-cursus-cruelty-brief.md`. No source, test, registry or other doc touched.

**Expected t4 file map (in scope of the spec’s file list, plus one pure helper in `tavernEngine.ts`):**

| File | Changes |
| :--- | :--- |
| `src/game/cursusChampionship.ts` | `CURSUS_HILARITY_BANDS` (ids/min/max), `cursusHilarityBand`, `cursusSoftnessBoos`, `cursusCrowdReaction`, `cursusThroneLedger`, `cursusRoundLedger`, `cursusOverdoseHilarityBonus`, `cursusPostRaceBeat`; types for each. Still imports only from `./types`. |
| `src/game/raceEngine.ts` | Settlement: boo penalty in the Championship Momentum line; `cursusRoundLedger` copy; optional `cursusThroneLedger` parity refactor. `doseRacer`: farce bonus, Championship alcohol `regulars +1`, Championship non-alcohol vice `heat +1`, risk helper. `sabotageRacer`: Championship `heat +1`. `unleashHazard`: no formula change. New exports `cursusHazardPreview`, `cursusOverdoseRisk`, `cursusOverdoseHilarityBonus` (or import the last from `cursusChampionship`). `markusBriefing` boo sentence. |
| `src/game/tavernEngine.ts` | `tavernForecast` pure helper; optional `stepTavern` refactor to call it (outputs identical). No other behaviour change. |
| `src/components/RaceTrack3D.tsx` | Live band word (`cursusHilarityBand`), `race-crowd-reaction` line from `cursusCrowdReaction`, projected `cursusThroneLedger` line, hazard preview titles, overdose-risk labels, post-race beat + receipts, `race-tavern-forecast` / `race-vice-heat` if t3 places them. All visuals/testids per 43b. |
| `src/game/cursusChampionship.test.ts`, `src/game/raceEngine.test.ts` | Tests of §7. |
| Docs/parity (t6) | `docs/arena-breeding-gambling.md` §VII.4, `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`, `DOCUMENTATION.md`, `src/game/docParityRegistry.ts` (pin the new helper names and `race-crowd-reaction` / `race-post-race-beat` once implemented). |

**Not touched by these rules:** `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/viceEngine.ts`, `src/game/imperatorTemperament.ts`, `src/game/arenaShow.ts`, `src/game/arenaSeason.ts`; any existing `CURSUS_*` constant or `cursusHilarityAct` formula from the spec; the 16 existing intervention kinds, 6 hazards and their base costs.

**Handoff notes.**
- **t3:** R8 ids/thresholds are fixed (`cold 0–24`, `chuckling 25–49`, `roaring 50–74`, `hysterical 75–100`, helper returns `index` 0–3); display labels come from 43b (Stony / Tittering / Howling / Hysterical). R9 beat headlines/subtitles and receipt strings are defaults to host in the ceremony/result footer; ids and priority are fixed.
- **t4:** implement helpers pure and guard every number; do not move engine tables into `cursusChampionship.ts`; the only additive settlement term is R1’s boo penalty; the only additive hilarity terms are R5’s +6/+12; the only non-Championship-safe campaign writes are R6’s `regulars +1` and R7’s `heat +1`, both gated on `race.cursus`. Keep `stepTavern` outputs identical.
- **t5:** assert all spec §9 tests untouched plus tests 1–17 above; red-team the DNF Momentum sentence (A1), the presence/mood gap (A2), the `angry_spouse` fallback (A5) and the pre-existing free-mercy seam flagged in spec §10 (R1 now prices softness in Momentum and R2 shows its throne value; the stat grants themselves are unchanged by design).
- **t6:** the player-facing story is: “The mob pays for what it cannot forgive. Mercy buys the throne and loses the roar; cruelty buys the roar and mortgages the throne; the cellar keeps the ledger either way.”

