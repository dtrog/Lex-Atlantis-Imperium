# Stage 7 Critic Review: arena-breeding-gambling.md

**Target:** `docs/arena-breeding-gambling.md`. FeatureRange = 1..End.

**Mode:** single pass. Each reviewer was a separate agent with a fresh context.

**Reviewers:**
- `egm-design`, using `feature-spec-standard`
- `egm-structural`, using `feature-spec-standard`
- `egm-style`, with no standard

**Goldfish context:**
- Docs: `artwork-gallery.md`, `eugenics-doctrine.md`, `family-relationships.md`, `finance-engine.md`, `pets-and-beasts.md`
- Engine: `src/game/arenaGear.ts`, `arenaCircuitEngine.ts`, `beastArenaEngine.ts`, `raceEngine.ts`, `imperatorTemperament.ts`
- Omitted: 18 image links. The target has no URLs.

**Failed reviewers:** none.

**Coordinator verification legend:**
- **V**: checked against the code by the coordinator.
- **R**: verified by the reviewer from the supplied context.
- **U**: unverified, because the source file was not in context.
- **C**: contested by the coordinator. See the note on the finding.

> **Calibration note: standard mismatch.** `feature-spec-standard` assumes a forward-looking design proposal. This document is a player-facing manual for a game that is already built. The game serves it in the Codex through `/api/docs`, and CLAUDE.md says it is authoritative "Docs are gameplay". The design and structural Blockers for the missing Problem Statement, Goals/Non-Goals, Alternatives Considered and Risks sections are recorded as written. The coordinator classes them as a **genre mismatch**, not a defect. In the consolidated report they are downgraded to one decision item for the owner.

---

## egm-design (1 Blocker · 8 Major · 7 Nit)

**Verified matches (R):**
- All 14 gear rows.
- Circuit ranks: 3/8/15 wins, 10/20/35% bonus.
- The five odds formulas.
- The 60 DA entry fee.
- The overdose-risk formula.
- The six hazards.
- The Imperator mood thresholds.

**Unverified (U):** claims sourced from `combatEngine`, `warProfessionEngine`, `madchenEngine`, `spectacleInterventions` and `viceEngine`.

1. **Blocker (C, genre mismatch).** The mandatory sections are missing: Problem Statement, Goals/Non-Goals, Alternatives Considered, and Risks & Mitigations. The design choices left unaddressed are:
   - Auto-resolved vs AP vs cinematic combat.
   - Deterministic vs stochastic racing.
   - Lethal vs non-lethal household stakes.
   - Fixed odds vs pari-mutuel betting.
2. **Major (R).** The wagering model can be exploited, yet the doc calls it "Safe Wagers" (§IV, §VII.2).
   - Odds are fixed when the bet is placed, but the player can still steer the outcome afterwards:
     - Bet on Last Place or Spectacle, then Humiliate the racer.
     - Bet on First Blood, then release the Mauling Beast.
     - Bet, then Aid your own racer.
   - Race resolution is deterministic, so the game is solved.
   - First Blood odds (`max(1.6, 4.6 − hazards×0.7)`) ignore which entrant is bet on.
   - First Blood can never pay when no lethal hazard is loaded, but the odds still sit at their 4.6 maximum.
3. **Major (V).** Ludi Cursus is an uncapped money faucet, and the doc understates the prize (§VII.2: "winner's purse is 300 + 40 × prior races won").
   - The real prize is `(purse + 250 + 2×spectacle + 2×wager) × boredomPenalty × (1+streakBonus)` (`raceEngine.ts:1056`).
   - The doc also omits the loss payout and the boredom and streak modifiers.
   - There is no per-cycle race limit.
   - Side bets are append-only, so save files grow without bound.
4. **Major (R).** The doc covers loan-funded gambling in one line (§IV, "No Betting-Created Debt").
   - A 5%/cycle personal loan that funds a near-certain win is profitable.
   - The "Gambling Addict" deed is cosmetic beside that payoff.
5. **Major (V).** Market stake limits and settlement rules are wrong or missing (§VII.2).
   - Side bets clamp to 10–500, not 10–1000 (`raceEngine.ts:680`).
   - The doc never defines the Spectacle market's win condition. The code settles it at `humiliation >= 40` (`:1089`).
   - Last Place ranks by `humiliation + comedy/2` (`:1075`).
6. **Major (V/R).** Demand lore does not match the mechanics (§II.2).
   - The spectacle floor is capped at 30 (`arenaCircuitEngine.ts:267`), so a cinematic win always meets it, and `requiredTags` is empty.
   - Every sadistic demand names a bracket, and only the lethal cinematic cards satisfy one. That pushes the player toward lethal spectacle.
   - Benevolent and pragmatic thrones also issue demands, which contradicts "A sadistic throne issues arena demands".
   - The doc omits the demand lifetime, the mood bands, the rewards, and the mapping from card to bracket.
7. **Major (R/U).** Killing household members cannot be undone, and the doc states no safeguards (§II.1, §VII.3).
   - It does not say whether there is a confirmation step or a guard for the last heir.
   - It does not say what happens to succession.
   - It gives no win odds before the player commits.
   - "every body for the Libitinarius" is inaccurate. `removeRacerEntity` removes rival entrants with no remains record.
   - The deed and ethics/suspicion side effects are undocumented.
8. **Major (R).** Spectator mode contradicts the "AP-only" premise (§I vs §II.1, §V.2). Watching the Sands auto-resolves every turn, and spectator wins still feed `gladiatorWins` and `first_arena`. The doc does not say which counters spectator and cinematic wins feed.
9. **Major (owner decision).** Content, policy and rating risk is not addressed.
   - The design includes lethal arena violence against children: Ludi Unterkind, an heir against a lion, child racers doped and decapitated, and Mädchen cadets.
   - This creates exposure with app stores, payment processors and LLM providers.
   - There is no content rating, age gate, or opt-out.
10. **Nit.** Breeding appears in the filename and title but the doc has no breeding content. Inbreeding at generation 3 or higher helps a racer, which contradicts "Inbred: unlucky rolls". The code has no "unlucky rolls", because its noise is deterministic.
11. **Nit.** Armory behaviour is undefined (§III).
    - One weapon purchase can arm every fighter.
    - Loadouts are not cleared when a fighter dies, so a recycled progeny id can inherit dead gear.
    - `infamyBonus` is undocumented.
    - The doc does not map tiers to win counts.
12. **Nit.** Crowd Fervor, Arena Favor, Glory and Dominance collide as terms. The code keeps separate `arenaRecord.crowdFervor`, `raceRecord.crowdFervor` and `imperatorArenaFavor` meters.
13. **Nit (V).** The Ludi Cursus stage gate exists only in the UI. `raceEngine.ts` has no stage check.
14. **Nit.** Determinism is overstated.
    - `race.id` uses `Date.now()`.
    - The doc omits the sabotage and alcohol costs.
    - An overdose causes a collapse only when one more condition also holds.
    - The doc gives no recovery path for a race left in `running` state.
15. **Nit.** Dead or legacy code remains: the `ArenaTournament`/`ArenaFighter`/`ArenaCategory` types, the `tournamentsWon` naming, Ludi Monstrorum with no spec, and `fighterLethality` with no consumer.
16. **Nit.** Mädchen economics are incomplete. The enrollment cost, camp upkeep and starting combat level are missing. The "exception to the owned-fighter tuple" sentence mislabels the ridicule tuple.

---

## egm-structural (3 Blocker · 7 Major · 5 Nit)

**Verified (R):**
- All 18 image links resolve.
- Every source file named in §VIII exists.

The reviewer did not check numeric claims.

1. **Blocker (C, genre mismatch).** The doc has no Alternatives Considered section, so it fails the standard's Alternatives Rule.
2. **Blocker (C, genre mismatch).** The doc has no Risks & Mitigations or Limits section. Candidates for it:
   - Wager and doping loops.
   - Lethal removal of household members.
   - Unbounded `gladiatorWins`.
   - Ethics tuning that depends on several engines.
3. **Blocker (C, genre mismatch).** The doc has no Problem Statement and no Goals/Non-Goals. The H1 is followed by a lore epigraph and then a description of behaviour.
4. **Major.** The doc has no Proposed Architecture section.
   - The only diagram is a mermaid chart that covers Gladiator Games only.
   - §VIII is a file index. It omits `viceEngine.ts`, `fighterProgression.ts` and the `arenaGear` consumers.
5. **Major.** The filename and headings do not match the content. Breeding is delegated to another doc, §VII.1 "Breeding" is a phenotype table, and the H1 leaves out gambling.
6. **Major.** §IV "Gambling & Economics" is thin and in the wrong place.
   - It has two bullets and a forward reference to §VII.
   - It never defines "Safe Wagers".
   - §VII.2 groups three topics under one H3.
7. **Major.** §II.1 is overloaded (lines 38–57).
   - Seven sub-modes are written as one flat list.
   - The reward tuples for ridicule and for owned fighters overlap and conflict.
   - The reviewer recommends separate H3/H4 headings and a reward table.
8. **Major.** Heading hierarchy is inconsistent.
   - §II and §V–§VII use numbered H3 headings.
   - §III has one unnumbered H3.
   - §I and §IV have no subsections.
9. **Major.** `§` is ambiguous. It is used both for document sections (`§VII below`) and for Codex clauses (`§0.5`). The reviewer recommends anchor links and a distinct prefix for clauses.
10. **Major.** Cross-references to other docs are bare file links with no section anchors (lines 79 and 250).
11. **Nit/Major.** Some images sit next to the wrong section:
    - `lore_breeding_ledger.jpg` is under Demands.
    - `lore_manciparius.jpg` is under Gambling.
    - `lore_menagerie.jpg` follows the armory table.
12. **Nit.** Formatting is inconsistent.
    - The gear Effect column mixes effects and requirements.
    - Table alignment varies.
    - Mermaid labels use `\n`.
    - Minus signs mix `−` and `-`.
    - Some bold-italic nesting is fragile.
13. **Nit.** Line 41 holds a style-guide note in the middle of the spec: "DOM-omission rule".
14. **Nit.** Some content is repeated. The humiliation and Supplicium lore appears three times, and the gambling and race basics appear three times.
15. **Nit.** Lore epigraphs and Markus Vellus quotes sit among the spec text without a marker that says they are non-normative.

---

## egm-style (0 Blocker · 5 Major · 9 Nit)

**Verified (R):**
- The gear table.
- Circuit ranks.
- The five odds formulas.
- The 60 DA fee.
- The `300+40n` purse term. This is the base purse only; see design finding 3.

1. **Major (V).** The stake limit contradicts the code. The opening wager is capped at 10–1000 (`raceEngine.ts:410`) and mid-race bets at 10–500 (`:680`). CALIBRATE by stating both ranges.
2. **Major.** §IV and §VII.2 describe the gambling scope twice, at different levels of detail. DROP the repetition from §IV.
3. **Major.** The title does not match the content. The doc has no breeding or economics content, §VII.1 "Breeding" is a table of stock types, and §VIII lists beast engines that the doc does not use. CALIBRATE.
4. **Major (U).** Claims sourced from engines outside the context are unverifiable: combo purses, BOUT_PURSES, the ethics tuples, the overdose formula, and the Mädchen numbers. CALIBRATE by tying each one to a named constant or test.
5. **Major.** §VIII claims test coverage but does not say what the tests verify.
6. **Nit.** Intensifiers stand in for numbers in mechanical lines: "massive", "huge", "steep", "high". The doc also has marketing-style lines such as "honest steel" and "The oldest humiliation on the sand".
7. **Nit.** The two Vellus quotes at the top and the "Archival Seal" and "Principium" lines are decorative and restate §I.
8. **Nit.** Some phrases are synonyms or filler. "retired" appears twice, "non-combat" appears five or more times, and "like the races" appears three times.
9. **Nit.** §II.1 has wordy hedges. The DOM-omission and `disabled`-button explanation should be cut down to the condition.
10. **Nit (C).** The reviewer says "Four lethal spectator cards" introduces five cards. *Coordinator: the section lists four cards: Asyli, Captivorum, Unterkind and Gallinaceum. The fifth bullet holds the lethality rules, not a card, and Stage 6 read it the same way. The structural reviewer (finding 7) makes the narrower point that the rules bullet sits at the same level as the cards and so reads like one. That point is kept; the count error is rejected.*
11. **Nit.** The Mädchen lethality note says "no runtime consumer" without explaining why the rating is documented at all.
12. **Nit.** The Cannibal Pack row says "the slowest does not finish", which reads as deterministic. The other hazard rows are probabilistic.
13. **Nit.** The §V.1 table of eras is flavour with no mechanics.
14. **Nit.** Some terms are inconsistent.
    - Mädchen appears with and without the umlaut.
    - The race is called both Ludi Cursus and "Race".
    - "spectacle" means a combat mode, a betting market, and a bonus value.
