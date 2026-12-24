# Wave 97 — Machiavellian Review: the thumb has no owner

**Seat:** Machiavellian (power, betrayal and faction levers) · Wave 97 · read-only review
**Tree:** HEAD `a53b784` + uncommitted Waves 94–96 (Wave 96 = "The Thumb Remembers", W2-PSY-91A)

## Verdict

**CONDITIONAL — the thumb is a precise machine that moves nobody.**

Wave 96 gave the arena verdict an internal memory (satiety ladder, pre-thumb chant, a stamped payout: `src/game/verdictMemory.ts`) and the engine guards are clean (`spectacleVerdict` refuses illegal states, `src/game/spectacleInterventions.ts:964–979`). But around the verdict there is no politics at all: nobody in the city gains or loses anything when the sovereign's thumb falls.

- **Who gains today: nobody named.** A grep of the verdict file for any political recipient (`rivalFactions|loyalty|relation`) returns **0**. The only movers are anonymous counters: `ethicalScore` (−2 / −6 / +4), `alignment.tyranny` (+1 / +3 / 0), `dominance` (+2 / 0 / −2), `imperialSuspicion` (−4 on a non-sadistic spare).
- **Who loses today: nobody named.** No patron is refused, no faction is insulted by a slaying, no throne is touched by mercy, no envoy reads the thumb (`arenaDiplomacy.ts:93–104` looks only at spectacle and victory).
- **What the thumb actually pays is discarded.** Measured on a first `humiliate`: the overlay pays `favour 22` (fervor 25 → 47), and after `applyCombatOutcome` the campaign holds `crowdFervor 0`, `imperatorArenaFavor undefined`, `propagandaBelief undefined`. The next bout reseeds from the same `crowdFervor 0` (`crowdMoodEngine.ts:122`).
- **Patrons never ask for a thumb.** `arenaPatronage.ts`, `arenaSeason.ts`, `arenaDiplomacy.ts` never read `spectacleVerdict` or `arenaVerdictHistory` (**0** hits each). Patrons pay 40–90 DA for cards and never take a position on the one arena decision the whole city watches; refusing a patron costs the same −2 as a dull show.
- **No Senate exists to lean on.** `grep -rni "senate\|senator" src/game src/components` returns prose only. The real counterpowers are `RivalFaction.influence`, `nations` relations and `autonomousAgents[].loyalty` — and of those three only loyalty/relation has a channel the verdict could use today.

Strategic depth around the verdict is therefore **zero-sum in name only**: neither risk nor reward is borne by anyone the player can name. The costs that exist are private, anonymous counters plus a one-card enemy debuff (`arenaDestabilisation`, `spectacleInterventions.ts:1021` → `combatEngine.ts:2217,2251–2252`). Fix with `W2-MACH-97-01` (The Patron's Thumb), a lever where selling the verdict is lucrative and refusing a named patron costs double.

## Evidence inspected

### The verdict path

- `src/game/spectacleInterventions.ts:888–1114` — `withVerdictMemory` (:888): capped history append, one `PolityChronicleEntry`, one `recordDeed`; **no belief write, no faction write**.
- `src/game/spectacleInterventions.ts:964–979` — guards: needs `spectatorBout || arenaShow`, `phase === 'victory'`, no existing verdict; trial refuses slay.
- `src/game/spectacleInterventions.ts:1000–1050` — humiliate: `ethicalScore −2`, `dominance +2`, `tyranny +1`, `arenaDestabilisation {cycle, attack:2, armor:1, source:'humiliation'}` (:1021); no remains.
- `src/game/spectacleInterventions.ts:1052–1081` — slay: `ethicalScore −6`, `tyranny +3`, one `recordRemains(name,'other',…)`.
- `src/game/spectacleInterventions.ts:1083–1111` — spare: `sadistic = getImperatorMood(campaign.imperatorWickedness) === 'sadistic'`, `suspicionDelta = sadistic ? 0 : -4` (:1084), `ethicalScore +4`, `dominance −2`.
- `src/game/verdictMemory.ts:1–225` — `VERDICT_HISTORY_CAP = 3`; `VERDICT_CHANT_FAVOUR = 6` / `VERDICT_CHANT_IGNORED = 4`; `VERDICT_SATIETY_LADDER` (humiliate/slay 16/14 → 10 → 6 → 4, spare −10); `verdictChant` (bloodlust ≥ 50 → slay, boredom ≥ 40 → humiliate, fervor ≥ 55 → spare); `verdictPayout` returns `favour = satiety + chantFavour` and `applied {fervor,boredom,bloodlust}`.
- `src/game/strategyEngine.ts:3705–3745` — arena settlement: `imperatorArenaFavor + humiliationFavor` (:3727–3730), `crowdFervor: clamp(record.crowdFervor + (demandPayout?.fervor ?? 0) + humiliationEcho, 0, 100)` (:3732), `recordArenaSeasonBout(withHumiliationDeed, outcome)` (:3773). **No read of `spectacleVerdictPayout` (grep: 0 hits).**
- `src/game/strategyEngine.ts:3820–3990` — `applyCombatOutcomeBase`: `arena_trial` early-return; madchen blood-rite path uses `outcome.spectacleVerdict === 'slay'` (:3887).
- `src/game/crowdMoodEngine.ts:116–142` — `createCrowd` seeds `fervor = round(25 + (record?.crowdFervor ?? 0) / 4)` (:122), `boredom = record?.crowdBoredom + CARD_BOREDOM` (:125). `deriveCrowd` (:271–310) is the only consumer of `combat.spectacleVerdictPayout.applied`.
- `src/game/combatEngine.ts:3391` — `spectacleVerdict` carried into the outcome; `:2217`, `:2251–2252` — `arenaDestabilisation` applied then cleared.
- `src/App.tsx:1924–1946` — `handleConcludeCombat`: build outcome after the thumbs → `applyCombatOutcome` → `spendArenaDestabilisation` (:1945).
- `src/components/CombatArena3D.tsx:5024–5032` (`verdictGiven` / `verdictReceipt`), `:5952` (trial Conclude gated on the thumb), `:7508–7533` (buttons expose `data-favour`, `data-satiety`, `data-chant`).

### Patrons, envoys and the arena ledger

- `src/game/arenaPatronage.ts:1–10` — header: deterministic hash of season/cycle/patron ids, no clock or RNG; generation pure and total.
- `src/game/arenaPatronage.ts:23–28` — `PATRON_REQUEST_LIMIT = 4`, `PATRON_SUCCESS_FAVOR = 4`, `PATRON_FAILURE_FAVOR = 2`, `PATRON_PAY_RANGE {min:40,max:90}`; `CONDITIONS = ['victory','spectacle','crowd_demand']`.
- `src/game/arenaPatronage.ts:176` — `generatePatronRequests` (candidates: autonomous agents with an office title, and nations); condition pick around :234.
- `src/game/arenaPatronage.ts:293–305` — `evaluatePatronRequest`: input `Pick<CombatOutcome,'victory'|'spectacle'|'crowdDemandMet'>`; victory required for every condition.
- `src/game/arenaPatronage.ts:334–355` — `patronRequestEffect` (+4 favor and pay on success; failure `-PATRON_FAILURE_FAVOR` :344); `lapsePatronRequestEffect` (−2); `patronRequestConditionLine` (:357–368).
- `src/game/arenaSeason.ts:90–91` — `PATRON_CONDITIONS`; `:262–311` — `normalizeRequest`, `clampedInt(rawFavor,1,10,4)` (:309).
- `src/game/arenaSeason.ts:1214–1251` — `recordArenaSeasonBout` early-returns on spectator/cinematic bouts.
- `src/game/arenaSeason.ts:1313–1342` — patron settlement: `evaluatePatronRequest(request, {victory, spectacle, crowdDemandMet})` (:1317–1321); failure note :1331.
- `src/game/arenaDiplomacy.ts:93–104` — `arenaImpression` reads only spectacle + victory; `:179–205` — `applyArenaDiplomacy` writes the relation ledger (the existing channel a verdict could speak through).
- `src/game/types.ts:1174–1196` — `ArenaRecord.crowdFervor` ("persistent popularity of your games") / `crowdBoredom`.
- `src/game/types.ts:1254` — `ArenaPatronCondition`; `:1262–1282` — `ArenaPatronRequest`; `:2552` — `CombatOutcome.spectacleVerdict`; `:2626` — `SpectacleVerdict`; `:3587` — `arenaVerdictHistory`.
- `src/components/ArenaSeasonBoard.tsx:373` — `patronRequestConditionLine`; `:391` — "Favor +{request.favor} / −2".

### The wider power map

- `src/game/types.ts:2826–2837` — `RivalFaction { id, name, leaderName, baseNationId, influence /* drives Global Opposition */, disenfranchised, ideology, scandal }`; weighted average → opposition (`data.ts:1479`); readers `infrastructureThreats.ts:29`, `imperatorTemperament.ts:49`.
- `src/game/types.ts:3501` — `campaign.imperatorArenaFavor?: number`; readers only `raceEngine.ts:1666–1667` prize multiplier and `officePractices.ts:1231`, `strategyEngine.ts:3728` writers.
- `src/game/npcSentiment.ts:29–96` — `computePublicMood`: `propagandaBelief` is one term among five; consumers only display/voice (`cityChronicle.ts:41–44` → HUD/Acta, `strategyEngine.ts:4635`).
- `src/game/livingWorld/characterAgency.ts:184–188`, `:677`, `:723–725`, `:283`, `:417` — what a loyalty/relation move buys: scandals target agents below loyalty 60; rivalry pool below 60; petition size `clamp(40 + loyalty, 60, 140)`.
- `grep -rni "senate\|senator" src/game src/components` → prose only (`data.ts:1328`, `audienceEngine.ts:238`, `polityEngine.ts:1670`, `companionLore.ts:283`, `lifeSimEngine.ts:157`).
- `grep -rn "dominance\s*[<>]=" src/game` → real thresholds exist (`progressionGuide.ts:190,201,208`, `strategyEngine.ts:236,3329,4513`, `religionEngine.ts:71`, `actionGating.ts:327,407`, `polityEngine.ts:1366,1559`), so dominance is not a dead counter — it is just not a *named* actor.

### Prior waves re-read

- `docs/gamedev-team/wave-91/00-synthesis.md` — W2-PSY-91A and W2-PROP-04 accepted; PSY-91-04 accepted/deferred.
- `docs/gamedev-team/wave-91/15-propagandist.md:129` — W2-PROP-04 "Acta Diurna act from every arena spectacle verdict" (believed not landed; Wave 96 wrote chronicle/deed only).
- `docs/gamedev-team/wave-96/02-test-parity-gate.md` — parity gate green, `npm test` 258/258.
- `docs/gamedev-team/wave-94/01-test-parity-gate.md`, `wave-95` README rows — Wave 94/95 items landed; W2-PROP-04 and W2-MACH-97-01 are not among them.

### Commands run (measured, read-only)

```
./node_modules/.bin/tsx -e '<fresh campaign + heir; createCombatEncounter child_ludus
  {spectator:true}; set phase victory; spectacleVerdict(c0, combat, "humiliate");
  gradeBout; applyCombatOutcome>'
  verdict ok true payout {"favour":22,"before":{"fervor":25,"boredom":0,"bloodlust":8},
    "after":{"fervor":47,"boredom":0,"bloodlust":6}}
  outcome.spectacleVerdict = humiliate grade.fervorDelta = -2
  c0 {"eth":17,"dom":18,"tyr":10,"sus":0,"chr":3}
  c1 {"eth":15,"dom":20,"tyr":11,"sus":0,"hist":1,"chr":4}
  c2 {"eth":11,"dom":22,"tyr":11,"sus":0,"cf":0,"hist":1,"chr":4}
  grade mediocre spectacle 40 fervorDelta -2

grep -c "rivalFactions\|loyalty\|relation" src/game/spectacleInterventions.ts        → 0
grep -c "spectacleVerdict\|arenaVerdictHistory" src/game/arenaSeason.ts \
       src/game/arenaPatronage.ts src/game/arenaDiplomacy.ts                       → 0 / 0 / 0
grep -n "spectacleVerdictPayout" src/game/strategyEngine.ts src/game/arenaSeason.ts → (no output, 0)
grep -rn "arenaVerdictHistory" src --include="*.ts" --include="*.tsx" | grep -v test
  → verdictMemory.ts, saveSystem.ts:1204, types.ts:3587, spectacleInterventions.ts:897,930,994,
    CombatArena3D.tsx:1764,1771
grep -rni "senate\|senator" src/game src/components                                 → prose only
grep -rn "imperatorArenaFavor" src/game src/components | grep -v test              → readers only
  raceEngine.ts:1666-1667, officePractices.ts:1231, strategyEngine.ts:3728
```

**Probe reading.** `c0 → c1`: humiliate moves `eth 17→15`, `dom 18→20`, `tyr 10→11`, `chr 3→4` — the entire direct political footprint is three anonymous integers and one chronicle row. `c1 → c2` (settlement): `eth 15→11`, `dom 20→22`, `hist 1`, and `cf: 0` — the stamped payout's `applied.fervor` (47 − 25 = +22) is not written into the record. `belief` stays `undefined`. Neither `rivalFactions`, any patron, nor any nation is touched at any step.

## Findings

| ID | Sev | Evidence file:line/command | Impact | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| MACH-97-01 | P1 | Probe above: payout `favour 22`, fervor 25→47; after settle `cf:0`, `imperatorArenaFavor undefined`, `belief undefined`. `strategyEngine.ts:3732` adds only `demandPayout?.fervor ?? 0` + `humiliationEcho`; `grep -n "spectacleVerdictPayout" strategyEngine.ts arenaSeason.ts` → 0. `crowdMoodEngine.ts:122` reseeds `25 + crowdFervor/4`. | The one meter the thumb moves is thrown away when the card closes; the next bout opens at the same 25. Satiety (`verdictMemory`) is the only durable remnant, so the chant's +6/−4 has no stock behind it and the thumb's "memory" is a counter, not a crowd. | Fold the stamped `payout.applied.fervor` / `applied.boredom` into `arenaRecord.crowdFervor` / `crowdBoredom` in the once-only settled branch (`strategyEngine.ts:3732`), clamped 0–100; legacy combats without a stamp stay byte-identical. (Runner-up W2 item.) |
| MACH-97-02 | P1 | `grep -c "rivalFactions\|loyalty\|relation" src/game/spectacleInterventions.ts` → 0; `grep -c "spectacleVerdict\|arenaVerdictHistory" arenaSeason.ts arenaPatronage.ts arenaDiplomacy.ts` → 0/0/0. Verdict writes only `ethicalScore`, `alignment.tyranny`, `dominance`, `imperialSuspicion` (`spectacleInterventions.ts:1000–1111`). | No named actor can thank, resent, reward, or betray the sovereign for the thumb. "Power" around the verdict is an anonymous spreadsheet; the player cannot feel leverage because there is nobody on the other end. | `W2-MACH-97-01`: give named patrons a `verdict` condition and price refusal. Later: let `arenaImpression` read the thumb (`arenaDiplomacy.ts:93`). |
| MACH-97-03 | P1 | `arenaPatronage.ts:28` `CONDITIONS = ['victory','spectacle','crowd_demand']`; `arenaSeason.ts:90` same; `evaluatePatronRequest` input type `Pick<CombatOutcome,'victory'|'spectacle'|'crowdDemandMet'>` (`arenaPatronage.ts:293–299`); settle call passes only those three (`arenaSeason.ts:1317–1321`) although `CombatOutcome.spectacleVerdict` exists (`types.ts:2552`; carried `combatEngine.ts:3391`). | Patrons — the only named living actors who already pay for arena cards (40–90 DA, `arenaPatronage.ts:26`; loyalty/relation +4, :24) — never take a position on the one arena decision the whole city watches. There is no market for the thumb. | `W2-MACH-97-01`. |
| MACH-97-04 | P1 | `arenaPatronage.ts:344`: unmet = `-PATRON_FAILURE_FAVOR` (=2), same as a dull show; lapse also −2 (`:351–355`). `characterAgency.ts:188,677,723–725`: loyalty only starts to matter below 60. `arenaSeason.ts:309` clamps `favor` to 1..10. | Taking a patron's coin and giving a different thumb is indistinguishable from failing a spectacle check: no betrayal, no retaliation, no named consequence. A patron's "favor" is a one-way gift once the card is staged. | In the `verdict` condition raise refusal to the new `PATRON_DEFIANCE_FAVOR = 4` (agent loyalty / nation relation) and name the refusal in the outcome note and a chronicle line; ordinary conditions keep −2. |
| MACH-97-05 | P2 | `grep -rni "senate\|senator" src/game src/components` → prose only (`data.ts:1328`, `audienceEngine.ts:238`, `polityEngine.ts:1670`, `companionLore.ts:283`). Real counterpowers: `RivalFaction.influence` (`types.ts:2826–2837`; opposition weighted from it, `data.ts:1479`; readers `infrastructureThreats.ts:29`, `imperatorTemperament.ts:49`), `nations` relations, `autonomousAgents[].loyalty`. | "Leverage over senate/factions/patronage" exists in copy, not in state. Of the three, only patronage has any channel the verdict could use today (loyalty/relation). Faction influence and envoys are deaf to the thumb. | Do not build a fake Senate for this. Use the patrons that exist (W2-MACH-97-01) and make the UI copy name them; add faction/envoys in a later, separately reviewed item. |
| MACH-97-06 | P2 | `spectacleInterventions.ts:1021` writes `arenaDestabilisation {cycle, attack:2, armor:1, source:'humiliation'}`; readers `combatEngine.ts:2217`, cleared `combatEngine.ts:2251–2252` and `App.tsx:1945`. Only consumer is the next arena card's enemy stats. | The "shaken rivals" of a humiliation lasts exactly one card and is invisible to factions, patrons, envoys, the chronicle. It is a combat debuff, not a political act. | Keep the one-card shock; do not count it as a political cost in copy. If a later wave wants reach, let it linger on the `arenaRecord`/rivals ledger rather than the combat state. |
| MACH-97-07 | P2 | `spectacleInterventions.ts:1083–1084`: `sadistic ? 0 : -4` suspicion; spare = ethicalScore +4, dominance −2 and the −10 crowd favour that is discarded (MACH-97-01). Slay = ethicalScore −6, tyranny +3, one `recordRemains`; humiliate = ethicalScore −2, tyranny +1, dominance +2, one-card shock. No faction/nation/patron read anywhere. | For any non-sadistic sovereign mercy is the dominant thumb: it relieves suspicion for free and nothing that matters punishes it. Cruelty has no constituency to buy it, and no enemy to make. The choice is a mood, not a move. | Covered by `W2-MACH-97-01` (a patron with a thumb to sell makes both directions cost something). Do not retune the numbers in the same wave. |
| MACH-97-08 | P2 | Probe `c2` has `belief undefined` and `chr:4` (one new chronicle row from `withVerdictMemory`, `spectacleInterventions.ts:888`); `grep -c propagandaBelief src/game/spectacleInterventions.ts` → 0. W2-PROP-04 accepted/deferred (`wave-91/15-propagandist.md:129`). | The one durable "what the city believes" vector — trust/fear/resentment — never moves for a show the whole city watched. The public trace is a single chronicle line nobody is shown to read mechanically. | Do not duplicate W2-PROP-04. Let the patron's refusal/chronicle line later feed the same belief write, or land W2-PROP-04 immediately after this lever. |

**What is already strong (do not break):**

- Verdict guards are strict and pure (`spectacleInterventions.ts:964–979`): needs a live show, victory phase, one thumb only, trial refuses slay. They are the right place to hang a new precondition.
- The satiety ladder and chant price are computed once and stamped (`verdictMemory.ts`, `verdictMemory.test.ts`), and the buttons expose them (`CombatArena3D.tsx:7529–7533`).
- The verdict is save-normalised (`saveSystem.ts:1204`); `arenaVerdictHistory` is legacy-safe.
- Patron generation is a pure hash with no clock or RNG (`arenaPatronage.ts:1–10`), so a new condition is deterministic and save-safe.
- `applyArenaDiplomacy` (`arenaDiplomacy.ts:179`) is an existing relation-writing channel — the new cost does not need a new ledger.
- `arenaRecord.crowdFervor` is already described as "persistent popularity of your games" (`types.ts:1178`).

## Wave-2 task

### W2-MACH-97-01 — The Patron's Thumb: a named patron buys the verdict, and defiance costs double

**Goal.** Add a fourth Ludus Magni patron condition, `verdict`: a named patron (the agent with an office title, or a foreign throne) pays 40–90 DA and `favor` (+1..+10, already clamped `arenaSeason.ts:309`) for a specific thumb — `slay`, `humiliate` or `spare` — on its staged card. Met (victory **and** the thumb matches `requiredVerdict`): the existing `patronRequestEffect` pays the purse and +favor loyalty/relation. Defied on the card (victory, but another thumb, or no thumb given): no pay and the new `PATRON_DEFIANCE_FAVOR = 4` (double the ordinary 2) is taken from that agent's loyalty or that nation's relation; the outcome note says the patron's thumb was refused. The board line must read like a bid and a threat, e.g. `Win under the Titan's Chain and give the patron's thumb: spare` and `Favor +6 / refused −4`.

**Why this is the lever.** The player can sell the verdict to a patron, but the crowd's chant (`verdictMemory.ts`: +6 obey / −4 ignore) and the patron's thumb may demand opposite thumbs; either way a named actor remembers. A patron offer is public before the bout (board line) and the chant is public during it (buttons), so the player always sees the trap before choosing.

**Touchpoints.**

| Layer | Today | After W2-MACH-97-01 |
| :--- | :--- | :--- |
| Patron condition | `victory` / `spectacle` / `crowd_demand` (`arenaPatronage.ts:28`) | + `verdict` with `requiredVerdict: SpectacleVerdict` |
| Evaluation input | `{victory, spectacle, crowdDemandMet}` (`arenaPatronage.ts:293`) | + `spectacleVerdict` from `CombatOutcome` (`types.ts:2552`) |
| Defiance price | `-2` favor, same as a dull show (`arenaPatronage.ts:344`) | `-4` for defied verdict patrons (`PATRON_DEFIANCE_FAVOR`), −2 for the rest |
| Named recipients | agent `loyalty` / nation `relation` (+4 on success) | same channels, now also on refusal |
| Board copy | `Favor +N / −2` (`ArenaSeasonBoard.tsx:391`) | verdict rows read `Favor +N / refused −4` |
| Save shape | request has no thumb field | optional `requiredVerdict`; absent on old rows = unchanged |

**Files (expected, disjoint).**

- `src/game/types.ts` — `ArenaPatronCondition` adds `'verdict'` (:1254); `ArenaPatronRequest.requiredVerdict?: SpectacleVerdict` (:1262–1282).
- `src/game/arenaPatronage.ts` — `CONDITIONS` (:28) adds `'verdict'`; `generatePatronRequests` picks a required thumb deterministically from the existing seed (:234 area) and posts verdict cards at a lower rate than the other three (no RNG, no clock); `evaluatePatronRequest` outcome pick adds `spectacleVerdict` and returns `outcome.victory === true && outcome.spectacleVerdict === request.requiredVerdict`; export `PATRON_DEFIANCE_FAVOR = 4`; `patronRequestEffect` uses it only when `request.condition === 'verdict' && met !== true`; `patronRequestConditionLine` words the verdict condition (:357–368).
- `src/game/arenaSeason.ts` — `PATRON_CONDITIONS` (:90) adds `'verdict'`; `normalizeRequest` (:262–311) keeps `requiredVerdict` only for verdict rows (validated against `spare|slay|humiliate`; absent otherwise → old saves unchanged); settlement (:1317–1321) passes `spectacleVerdict: outcome.spectacleVerdict`; failure note (:1331) distinguishes a refused thumb.
- `src/components/ArenaSeasonBoard.tsx` — only if needed: the Favor line (:391) must show the refusal price for verdict rows; the condition line (:373) already comes from `patronRequestConditionLine`.
- `src/game/arenaPatronage.test.ts`, `src/game/arenaSeason.test.ts` — add cases inside the existing files (do not remove or rename any existing case; do not add a new test file: the parity manifest census is by file).

**Acceptance (each with its command).**

1. `./node_modules/.bin/tsx --test src/game/arenaPatronage.test.ts src/game/arenaSeason.test.ts` exits 0 with added cases asserting: a `verdict` request with `requiredVerdict:'spare'` is met by `{victory:true, spectacleVerdict:'spare'}` and failed by `{victory:true, spectacleVerdict:'slay'}` and by `{victory:true}` (no thumb); `{victory:false, spectacleVerdict:'spare'}` is failed; a non-verdict request behaves exactly as before.
2. Same command: `patronRequestEffect(verdictRequest, false)` returns `agent.loyalty === -4` (agent patron) or `relation.delta === -4` (nation patron); `patronRequestEffect(verdictRequest, true)` returns `player.dinarii === payDinarii` and `+favor`; an ordinary `spectacle` request still fails at −2.
3. Same command, `arenaSeason` settle: a staged verdict patron card settled with `spectacleVerdict:'humiliate'` for `requiredVerdict:'humiliate'` → status `met`, purse paid; with `'slay'` → status `failed`, loyalty/relation −4, note names the refusal; a second settle of the same card is a no-op (existing resolved guard `arenaSeason.ts:1248`).
4. `npm run lint` exits 0 and `npm test` is all green.
5. `npm run --silent test:parity` exits 0 with `summary.ok: true` (assertions only added, file census unchanged).
6. Legacy safety: `normalizeArenaSeason` round-trips a stored request without `requiredVerdict` unchanged, and rejects a verdict row with a bogus `requiredVerdict` (falls back to failed-not-met rather than paying). No new save field is required beyond the optional request property.

**Out of scope.**

- No change to the verdict arithmetic, satiety ladder, chant, or `crowdMoodEngine` (W2-PSY-91A settled in Wave 96).
- No `arenaRecord.crowdFervor` persistence (runner-up below).
- No `rivalFactions` influence change; no Senate entity.
- No `propagandaBelief` / Acta write (W2-PROP-04).
- No new `SpectacleVerdict` value.
- No new screen, panel or overlay (existing recent lines on `ArenaSeasonBoard.tsx` only).

**Runner-up.** W2-MACH-97-02 — "the favour is not thrown away": in the once-only settled branch at `strategyEngine.ts:3732`, add the stamped `spectacleVerdictPayout.applied.fervor` / `applied.boredom` to `arenaRecord.crowdFervor` / `crowdBoredom` (clamped 0–100) so `createCrowd` (`crowdMoodEngine.ts:122`) opens the next bout where the last thumb left the crowd. Smaller (one file + one test file) but it makes the crowd stock move monotonically toward cruelty unless the satiety step is also carried, so it needs a design sign-off on the numbers first.

## Confidence

**High** on the measured claims: the settlement probe output, the zero-touch greps, the condition enums and the settlement call shape were read or run directly. **Medium** on the political read (how a patron's bid feels in play) and on the claim that the loyalty/relation move is a real cost — the thresholds exist (`characterAgency.ts:677,723–725`) but the typical starting loyalty of the named agents was not measured. **Medium-low** on the UI effort estimate: `ArenaSeasonBoard.tsx:373,391` was read but not rendered.

**Unverified.**

- No browser, E2E, or `npm test` run (read-only seat; the tree is being edited by other seats and Waves 94–96 are uncommitted). `npm run wave:check -- --wave 97` not run.
- Did not playtest whether a verdict-conditioned patron card can be reached in the Ludus Magni flow (patron cards are staged through `arenaSeason`; read only).
- Did not verify whether a non-trial `gladiator_games` show can be concluded without a thumb (saw `verdictGiven` gate only the trial's Conclude at `CombatArena3D.tsx:5952`); the proposed acceptance treats "no thumb" as refused, which should be confirmed against the live flow.
- Did not audit `arenaVerdictHistory` readers beyond grep (only `verdictMemory.ts`, the two `spectacleInterventions.ts` call sites and `CombatArena3D.tsx:1764–1771`).
- Did not measure the starting loyalty/relation of the agents and nations that `generatePatronRequests` actually picks, nor the frequency of patron cards in a season.
- Did not check how long the new condition string renders in the board at narrow widths.

*Footer: the only file written by this seat is `docs/gamedev-team/wave-97/04-machiavellian.md`. No source, test or git state was modified; no commit was made.*
