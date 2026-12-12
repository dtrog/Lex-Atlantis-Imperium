# Stage 5: Initial Zoom Out Report

Target: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/docs/arena-breeding-gambling.md (full file)
Reviewers: egm-zoom-out (zoom-out-standard), egm-inventive-catalyst (Mode: REVIEW). Raw reviewer output is reproduced below, lightly reformatted only.

---

## Part A: Zoom Out (egm-zoom-out)

The document is a canonical codex and reference page, not a proposal. It states the objective (the 3D AP arena, the *Ludi Cursus* racing and wagering lanes, professions of blood, and the Mädchen camps), so it passes the context-sufficiency check. The findings concern simplicity, drift risk, reuse and architectural fit.

Not verified by the reviewer: `combatEngine.ts` (§II.1 purse and reward formulas, `BOUT_PURSES` values), `spectacleInterventions.ts`, `warProfessionEngine.ts` and `madchenEngine.ts` were not in the supplied context. Their numbers are unchecked. All race, gear and circuit figures the reviewer checked match the code unless listed below.

**ZO-1. Major. §VII.2 (lines 205-217), wagering and economy figures that disagree with `raceEngine.ts`.**
- Line 215 says "stakes clamp to 10-1000 DA". That is true only for the opening wager in `startRace`. Side bets in `placeRaceBet` clamp to 10-500.
- The doc gives the winner's purse as `300 + 40 × prior races won`. That is only `race.purse`. The real win payout in `resolveRace` is `(purse + 250 + 2×spectacle + 2×wager) × boredomPenalty × (1 + streakBonus)`.
- A loss pays `min(2×spectacle, 59)`. The doc omits this, along with the boredom and streak modifiers.
- The overdose collapse rule is incomplete: collapse needs `doses ≥ 2`, `stamina ≤ 20`, or `withdrawal ≥ 50`. The doc only says "an overdose that collapses the racer".
- Rationale: the doc copies formula-level values from code and has already drifted.

**ZO-2. Major. §VII.1-3 and §III, altitude (weeds) and drift risk.**
- The doc embeds odds formulas, overdose arithmetic, per-gear stat rows and hazard tables that duplicate `raceEngine.ts` and `arenaGear.ts` line for line. ZO-1 shows this already causes drift.
- Suggested fix: keep formulas in one place, or add a test that asserts doc values against exported constants (`ARENA_WEAPONS`, `ARENA_CIRCUIT_RANKS`). If exact-value docs are the project convention, flag this section as highest-churn.

**ZO-3. Major. Two parallel "circuit" ledgers are blurred. Lines 62 and 233; `arenaCircuitEngine.ts` vs `raceEngine.ts`.**
- Rank progression, purse bonuses and gear gating come from `arenaRecord.tournamentsWon`, advanced via `advanceArenaCircuit` at `strategyEngine.ts:2987`.
- `raceRecord` is a separate structure duplicating `spectacleHigh`, `crowdFervor`, `streak`, `crowdBoredom` and `humiliations`.
- Line 233 says race interventions persist in "the Circuit Ledger alongside Arena Favor". That name collides with the arena Circuit Rank, and races do not advance circuit rank.
- Neither the doc nor the engine headers say races are a separate track from `gladiatorWins` and `tournamentsWon`. Document the split explicitly.

**ZO-4. Major. Line 172 and §VI, documented dead data.**
- The doc admits `fighterLethality` (8% vs 15%) has no runtime consumer. Grep confirms the only hit outside tests is its definition in `fighterProgression.ts`.
- Same for `infamyBonus` on the six humiliation and shackle gear items (`arenaGear.ts`, values 4-10): defined and typed, never read. The doc is silent on it.
- Recommendation: delete the stat and doc line, or wire it in.

**ZO-5. Major. Cross-document contradiction on arena disposition.**
- `family-relationships.md` §II.2 (line 83) says pets can be "sent to the **arena** (payout + deed)". `beastArenaEngine.ts` and this doc (§I, §IV) say instant-resolution arena outcomes are retired.
- `artwork-gallery.md` line 154 says every spectacle card costs -2 Dominance / -8 Ethical / +4 Tyranny. This doc line 47 says the four ridicule cards cost -16/+6/+3. The Mädchen-loss "exception" tuple is identical to the general ridicule-death tuple except for +1 Dominance; the parenthetical is confusing.
- This doc should be the single source of truth for lethal-card penalties; the others should link to it.

**ZO-6. Nit. Lines 38-54 and 62, lore versus enforced mechanics.** In `arenaCircuitEngine.ts` every generated demand has `requiredTags: []`, so any card in the right bracket with spectacle ≥ 30 satisfies it. Demand flavour text ("A slave in a diaper and pacifier, wheeled in a gilded pram", "inbred, enormous") reads as a requirement but is not enforced. State this plainly.

**ZO-7. Nit. Line 41, process note.** "an exception to the corpus's usual DOM-omission rule" is a UI convention note and belongs elsewhere.

**ZO-8. Nit. Title, §III and line 71, scope mismatch.** Title and filename say "breeding" but breeding lives in `pets-and-beasts.md`. The doc contains a pointer sentence and a reused `lore_breeding_ledger.jpg` image with no breeding content beside it. Retitle or drop the orphan image. Positive: the §III delegation to `pets-and-beasts.md` and §IV delegation to `finance-engine.md` are the right reuse pattern.

**ZO-9. Nit. Line 233 ("queue every body for the Libitinarius").** In code, rival entrants (`rival:*`) and hazard or overdose casualties are not queued. Only decapitate and familicide victims are, via `removeRacerEntity` and `consumeSentient`. "every body" should read "every household victim of Decapitate/Familicide".

What works well (reviewer): "AP-only, no auto-resolve" stated once and applied consistently; real reuse of `arenaWeaponForFighter` and `isHybridBeast`; race odds, overdose risk, gear stats, circuit ranks and purse percentages otherwise match the code.

Files read by reviewer: target, raceEngine.ts, arenaGear.ts, arenaCircuitEngine.ts, beastArenaEngine.ts, imperatorTemperament.ts.

---

## Part B: Inventive Catalyst (egm-inventive-catalyst, Mode: REVIEW)

Review basis: reviewer read the persona, target and all ten context files and checked numbers against the five engine files. Gear table, odds formulas, overdose formula, circuit ranks and entry fee match the code. `combatEngine.ts`, `spectacleInterventions.ts`, `warProfessionEngine.ts`, `madchenEngine.ts`, `beastLabEngine.ts` were not supplied; claims depending on them are unverified.

False compromises were detected. Findings are advisory.

**IC-1. Major. §IV and §VII.2 "Safe Wagers".**
- False compromise: live mid-race betting and sovereign intervention are treated as compatible, with deterministic odds as the only safeguard.
- `placeRaceBet` snapshots odds at placement. Afterwards the sovereign can change the outcome via `interveneInRace`, `doseRacer`, `sabotageRacer`, `unleashHazard`. Aid, Motivate, Humiliate and Enter Track have no DA cost and no per-race cap. No cap on side-bet count (10-500 DA per bet only). `resolveRace` is deterministic and the doc says it "may be previewed twice".
- Exploits: bet `win` on own racer then Aid/Motivate/Enter Track to speed 100 at roughly 2.2:1 locked odds; bet `first_casualty` at 4.6:1 with zero hazards then unleash the Cannibal Pack (`killsAt` 2, targets slowest); bet `last_place` or `spectacle` then Humiliate twice to reach 40 humiliation. "No Betting-Created Debt" bounds the downside, not the upside.
- Proposed resolution: closed betting window or target lock after placement; reprice at settlement or after each intervention; per-race exposure ceiling and a "tainted bet" rule voiding or halving payout when the bettor intervened on the bet's target.
- Secondary liabilities: removes advertised mid-race betting; unstable odds are harder to explain; voiding adds bookkeeping; caps need tuning.

**IC-2. Major. §II.2 Demand Brackets.**
- False compromise: "demands must be satisfiable" resolved against "demands must test the build" by deleting the test. `arenaCircuitEngine.ts` sets `requiredTags: []` for every demand; demand spectacle clamped `Math.min(30, ...)` and settlement credits a base 30, so the "spectacle floor reachable by a cinematic victory" is vacuous.
- Demand text still promises content never checked: Monstrum Edict ("a cross-bred, inbred or spliced horror"), Gilded Pram ("a slave in a diaper and pacifier, wheeled in a gilded pram"), Colossus Trial ("a champion bred until the bloodline screams"). Breeding, splicing and humiliation gear have no demand consumer in the arena.
- Proposed resolution: arena settlement emits a facts record (fighter tags, mutations, generation, gear tags, spectacle earned); demands become predicates over it; reinstate real `requiredTags` and a non-auto-satisfied spectacle floor.
- Liabilities: new settlement event schema in both modes, save compatibility, purse re-tuning, need a satisfiability test.

**IC-3. Major. §I headline claim, §II.1 Spectator Sands and Ridicule/Spectacle cards, §II.2 demand expiry.**
- The doc declares "all arena fighting is 3D Turn-Based AP... auto-resolved brackets are retired" then supplies two auto-resolving modes: Spectator Sands and cinematic cards ("clash and fall on their own").
- `stepArenaDemand` gives a demand a lifespan of about one cycle (`cycle <= existing.cycle + 1`) then applies a suspicion penalty. Cheapest suspicion relief is idle spectating, and spectator wins still count toward `gladiatorWins`: effectively the retired auto-resolve loop renamed. Demand lifespan is not documented.
- Proposed resolution: one engine with a control-level parameter (full AP, one unit per turn, watch); scale rewards, `gladiatorWins` credit and circuit progress by control level; document lifespan.
- Liabilities: reward-scaling tests, perceived nerf, `CombatArena3D` refactor risk.

**IC-4. Major. §II.1 lethal "send your own" cards vs §III and §VII.1 (cross-document: `pets-and-beasts.md` §II, §V).**
- (a) A 250 DA multi-generation beast exposed to lethal Beast Hunt; loss costs only -2 Dominance, -8 Ethical, +4 Tyranny, no hedge. Not connected to cloning (`cloneBeast`, 200 DA + 60 Energy) which already exists as insurance.
- (b) The doc says Inbred Stock has "unlucky rolls". In `raceEngine.ts` there is no randomness for beast entrants: generation ≥ 2 subtracts 4 speed, generation ≥ 3 adds 6 speed, 4 stamina and 10 comedy (net +2 at gen 1, 0 at gen 2, +8 at gen 3). Optimal play is to breed to gen 3. The race "inbred" label comes from `generation >= 2`, not `areRelated`, conflicting with `pets-and-beasts.md` (inbreeding is relatedness-driven, 70% blight, 30% monster). `breedBeasts` consumes no parents, flat 250 DA, no cooldown.
- Proposed resolution: clone understudy or salvage credit for (a); relatedness-based penalty and diminishing generation bonus for (b); remove or implement "unlucky rolls".
- Liabilities: clone farming, lineage lookups, save-value rebalance.

**IC-5. Major. §III Arena Armory table and §III "Ludi Cursus" bullet.**
- One gear stat (`attackBonus`) serves two domains. In Cursus it becomes raw pace, so Falx (+12) is the best racer upgrade and Gladius (+8) beats dedicated humiliation rigs. A fighter holds one loadout (`${kind}:${id}`), so pace gear and combat gear compete for one slot.
- Laurel of the Dominator (180 DA, circuit tier 2, +10 attack) is dominated in combat by Falx (130 DA, no gate, +12); its +10 spectacle is "a market/comedy value, not bonus damage".
- Humiliation rigs are strictly negative in the arena (-2 to -4 attack, spectacle unused, no demand reads it) and useful only in Cursus. The Pram's tier-1 gate (3 arena wins) forces arena play to unlock a Cursus item; Cursus wins never advance the circuit.
- `arenaWeaponForFighter` has a beast/hybrid lookup patch; the loadout key encodes a mutable classification (`isHybridBeast`), so a stale `beast:<id>` entry can linger. `infamyBonus` exists in code but not in the table.
- Proposed resolution: separate `combat`/`pace`/`comedy` projections and per-discipline loadouts; key loadouts by stable entity id; make tier gear genuinely better.
- Liabilities: save migration of `arenaWeaponLoadouts`, doubled UI, per-discipline balance, depends on IC-2.

**IC-6. Major. §IV "No Betting-Created Debt" (cross-document: `finance-engine.md` §I.3, `family-relationships.md` header quote and §IV).**
- "Safety" is bought by removing every consequence of gambling. The `gambling_addict` deed requires `personalDebt > 400 DA` for 2 cycles; wagers cannot cause debt, so the brand is unreachable through gambling. `family-relationships.md` promises households "remember every reckless wager" but no wager-to-household path exists. Combined with IC-1, a sovereign can fund wagers with a 5% personal loan (`borrowPersonal`), exploit locked odds, repay, and never hit the 400 DA threshold.
- Proposed resolution: emit `wager_settled` onto a household/finance bus; heavy-loss streaks raise non-monetary "gambling heat" feeding spouse grievance or heir devotion; `gambling_addict` can trigger on heat.
- Liabilities: new cross-engine coupling, tuning, double punishment, more save fields.

**IC-7. Nit. §VII.2 payout line.** Actual prize `(purse + 250 + 2×spectacle + 2×wager) × boredomPenalty × (1 + streakBonus)`; boredom penalty up to -30%, streak bonus up to +25%; losing finish capped at 59 DA (`ENTRY_FEE - 1`); 10-1000 clamp applies to the opening wager, side bets clamp 10-500; the opening wager is not odds-priced (adds `2× wager` to a win, lost otherwise).

**IC-8. Nit. Crowd boredom (undocumented).** Spectacle under 40 raises boredom (-5% purse per point, cap 30%); spectacle of 70 or more resets it. Safe races are taxed independent of Imperator mood. Cruelty is the fastest route to 70; comedy and humiliation gear is the non-lethal route. Make threshold mood-relative or document it.

**IC-9. Nit. §VI.2 "8% Lethality Rating".** The doc says it has "no runtime consumer"; reads as a survival bonus. Remove from the player-facing table or wire as a death-save (breaks "card rules are deterministic").

**IC-10. Nit. §II.2 and §I repetition.** Lethal tuples, Mädchen rules, `rubber_chicken` and other humiliation items repeat across §II.1, §II.2, §III. One canonical table per concept.

**IC-11. Nit. Provenance table.** Sources not verifiable in this review: `spectacleInterventions.ts`, `combatEngine.ts`, `warProfessionEngine.ts`, `madchenEngine.ts`, `beastLabEngine.ts`.

No further false compromises found in the Imperator mood and demand structure, circuit ranks, or Cursus hazard and removal rules (match `imperatorTemperament.ts`, `arenaCircuitEngine.ts`, `raceEngine.ts`).
