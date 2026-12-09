# Sadistic Player — Wicked Path Maximisation

> Role: design advocate for the **evil path** of *Lex Atlantis: Imperium*. Read-only audit + a ready-to-implement catalogue of new wicked-but-fictional actions. Every proposal keeps the cruelty **consequential**, not cosmetic: every wickedness must cost something that *bites* — institutional decay, family grief, desensitisation, reputation, a delayed backlash — never just buy a stat.

---

## Verdict

The evil path is currently a **slot machine wearing a toga**: cruelty is a pay multiplier (`gradeTortureActFallback`, `tortureEngine.ts:169-192`), and its "cost" is an `ethicalScore` number that mostly *unlocks more evil* rather than punishing you (`beastArenaEngine.ts:153`, `arenaTournamentEngine.ts:585` gate depravity *below* −30). Worse, the game's own Codex calls coerced confession unreliable (`feature-overview-good-and-evil.md:249`, §7.5 *Ius Silentii*) while the dungeon pays a *premium* for the most coercive technique — the fiction contradicts the reward loop. The fix is not to add more atrocities; it is to make every existing and new one **leave a debt that comes due**.

---

## Current evil-path inventory

Legend for "does it bite?": **NO** = no felt consequence beyond a number; **PARTIAL** = a real cost exists but is economically rational to ignore or ethically free; **YES** = the cost materially changes the campaign.

| Action | file:line | ethicalScore delta | cost | does it bite? |
| :--- | :--- | :--- | :--- | :--- |
| `interrogatePrisoner` (fixed techniques) | `tortureEngine.ts:66-94` | −technique.ethicalCost (−2…−40) | prisoner marked `broken`; +2 tyranny, +3 shadow; **+DA** = infoValue × infoYield × 2 × officeBonus | **NO** — no intel-reliability term, no cooldown; more coercion = *more* pay, contradicting §7.5 *Ius Silentii* |
| `makeExample` (public deterrent) | `tortureEngine.ts:97-121` | −8 (uses last technique) | prisoner removed; +4 tyranny, +4 shadow; +dominance, −opposition, −origin stability | **NO + bug** — `:104` grabs `TORTURE_TECHNIQUES[length-1]` = *Gudjonsson Suggestibility* (deterrence 15), the **weakest** technique, despite the "fullest deterrent" comment |
| `beastInterrogation` | `tortureEngine.ts:128-157` | −18 / −24 (bred) | prisoner `broken`; beast loyalty +6; **+DA** | **NO** — terror pays more, no reliability term |
| `gradeTortureActFallback` → `applyTortureAct` | `tortureEngine.ts:176-241` | −wickedness/4 (≈ −1…−24) | **none** (no DA cost, no cooldown); +tyranny, +shadow; **+DA** 150–360; +dominance; spreads doctrine abroad | **NO** — the psychologist's core finding: a keyword-count pay multiplier with no failure, no cooldown, no intel-reliability |
| `killSlave` | `slaveEconomyEngine.ts:72-82` | −6 | slave removed; +3 tyranny, +2 shadow | **NO** — a slave costs 60 DA to replace (`slaveEconomyEngine.ts:11`); killing is economically noise, ethically nothing |
| `sellSlave` | `slaveEconomyEngine.ts:85-102` | **none** | none | **NO** — selling a human is ethics-free; pure profit |
| `tradeSlave` | `slaveEconomyEngine.ts:141-164` | **none** | none; buyer gains **+2 stability** | **NO** — the game *rewards* you for exporting humans |
| `disciplineSlave` (work_harder / eat_less) | `slaveEconomyEngine.ts:47-69` | **none** | −4 health, compounded by `stepSlaveEconomy` death (167-214) | **PARTIAL** — health loss is a real asset cost, but it's the *rational churn line*, and there is zero moral/reputational price |
| `terminateUnfitHeir` (infanticide) | `eugenicsEngine.ts:79-99` | −15 | heir removed; **+80 DA, +30 energy** | **NO** — pays cash; surviving heirs/spouse show no grief |
| `enslaveUnfitHeir` (own child → power plant) | `eugenicsEngine.ts:102-141` | **none** | heir removed; **+60 DA, +20 energy, +1 slave, +1 organic power plant** | **NO** — enslaving your own child as a battery is ethics-free and *profitable* |
| `terminateUnfitLineage` (familicide) | `eugenicsEngine.ts:144-161` | −30 | all unfit heirs removed; **+80×n DA, +30×n energy** | **NO** — no succession crisis, no spouse grief, no dynasty fracture |
| `enslaveInmate` | `psychwarEngine.ts:359-391` | −5 | inmate → slave (60 health, 30 work) | **NO** — trivial price |
| `tortureInmate` ("rehabilitation") | `psychwarEngine.ts:394-413` | −8 | inmate `tortured`, **psyche +10** (more insane), criminalRecord +10; **+intel DA** | **NO** — "rehabilitation" pays; no reliability, no chance the delusion worsens into false intel |
| `experimentOnInmate` | `psychwarEngine.ts:416-439` | −12 | **+energy** (20 + record/4) | **NO** — no lab blowback, no asylum riot risk |
| `spreadPropaganda` (8 techniques) | `propagandaEngine.ts:117-204` | **none** | DA cost 60–170; black/deepfake add +5 shadow +3 tyranny | **PARTIAL** — DA is a real cost, but the *moral* ledger is untouched; psy-ops are ethics-free |
| `applyZersetzung` (11 techniques) | `propagandaEngine.ts:207-307` | **none** | DA cost 45–95; +3 shadow; psyche/affinity/influence damage to target | **PARTIAL** — the *victim* suffers, the *player* only spends coin; no ethical score, no blowback chance |
| `adjustStateControl` (tighten) | `propagandaEngine.ts:310-321` | **none** | +2 tyranny, **+2 oppositionPower** | **PARTIAL** — opposition actually feeds `infrastructureThreats.ts:29` and missions; this is the *one* cruelty with a felt cost |
| `enterSentientInArena` (slave/heir/spouse) | `beastArenaEngine.ts:147-199` | −20 | sentient consumed; +5 tyranny; **pays +stake (survive) / +2×stake (die)** | **NO** — killing your own child/spouse in the sand for money; zero family grief, zero backlash |
| `deployWonderWeapon` | `psychwarEngine.ts:301-356` | **none** | DA + energy + weapon consumed; +tyranny/shadow; +dominance, subjugation | **PARTIAL** — a real strategic cost, but no ethical score and no "atrocity" counter-move from the world |

**The structural finding:** `ethicalScore` moves on most of these, but *down* is not a penalty — it is the **key to more evil** (sentient arena, lethal tournaments, beast hybrids are all gated at `ethicalScore ≤ −30`: `beastArenaEngine.ts:153`, `arenaTournamentEngine.ts:585`, `beastLabEngine.ts:284`). Meanwhile `notoriety` (from `deedsEngine.ts:62-65`) is the only lever that genuinely bites, through `computeOppositionIndex` (`strategyEngine.ts:143-149`) → `oppositionPower` → infrastructure sabotage (`infrastructureThreats.ts:29`) and mission pressure. Several of the most depraved acts (`sellSlave`, `tradeSlave`, `enslaveUnfitHeir`, `spreadPropaganda`, `applyZersetzung`, `deployWonderWeapon`) **never touch `ethicalScore` at all**.

---

## Toothless evil — and the one-line fix

1. **`gradeTortureActFallback` / `applyTortureAct`** (`tortureEngine.ts:169-241`) — cruelty is a keyword-count pay multiplier with no cooldown. *Fix:* add a **reliability term** (higher wickedness ⇒ a rising chance the "intel" is false/planted, converting the DA reward into a later `oppositionPower`/`imperialSuspicion` hit) and a **cooldown** (one graded act per N cycles, or a growing `desensitisation` tax on repeat use).

2. **`interrogatePrisoner` + `beastInterrogation`** (`tortureEngine.ts:80-93, 142-156`) — the "torture works" myth; coercive techniques pay *more*. *Fix:* give each technique an `infoReliability` and scale the reward by it (cold/rapport reliable; pain/terror unreliable), so a broken prisoner can yield **false** intel that later costs DA or raises opposition.

3. **`makeExample`** (`tortureEngine.ts:104`) — grabs the *weakest* deterrent (`TORTURE_TECHNIQUES[length-1]` = Gudjonsson, deterrence 15). *Fix:* pick the **highest-deterrence** technique, and make the spectacle cost you at home (domestic `stateControl`/`dominance` gains paired with a delayed −opposition-free *mourning* backlash), not just buy deterrence abroad.

4. **`sellSlave` / `tradeSlave`** (`slaveEconomyEngine.ts:85-102, 141-164`) — human trafficking with no moral cost (and `tradeSlave` even boosts the buyer). *Fix:* add `ethicalScore −8/−10` and a `Slaver` deed, plus a delayed reprisal (the sold slave's kin turns informant → +opposition / a future `false_accusation` against you).

5. **`enslaveUnfitHeir`** (`eugenicsEngine.ts:102-141`) — enslaving your own child as a power plant is ethics-free and profitable. *Fix:* `ethicalScore −20` + **family grief**: all surviving heirs −40 affinity and spouse state to "Grieving"/"Rebellious" (`types.ts:1816` `spouseState`).

6. **`terminateUnfitHeir` / `terminateUnfitLineage`** (`eugenicsEngine.ts:79-99, 144-161`) — infanticide/familicide pays with no grief or succession cost. *Fix:* surviving heirs −30/−40 affinity + a `successionCrisis` risk (designated heir's `autonomyMood` → `Rebellious`), and a spouse who may scheme against you (feeding `murderedBySpouse`, `types.ts:1818`).

7. **`enterSentientInArena`** (`beastArenaEngine.ts:147-199`) — killing family for money with no backlash. *Fix:* a delayed **grief event** (next cycle the household goes silent: dynasty affinity collapse + spouse grievance), and a rival faction that leverages the spectacle as propaganda against you (+influence / +opposition).

8. **`tortureInmate`** (`psychwarEngine.ts:394-413`) — "rehabilitation" pays, and `psyche +10` currently makes the victim *more* insane while still yielding clean intel. *Fix:* as psyche rises past thresholds, the intel becomes **delusional** (reliability term), and the inmate can relapse into an asylum incident that damages `stateControl`/energy.

9. **`experimentOnInmate`** (`psychwarEngine.ts:416-439`) — +energy with no downside. *Fix:* a lab-blowback roll (scaling with repeated experiments) that damages the asylum (energy loss, an escaped/broken inmate raising opposition).

10. **`spreadPropaganda` / `applyZersetzung`** (`propagandaEngine.ts:117-307`) — psy-ops cost only coin, never soul. *Fix:* add `ethicalScore` deltas by darkness (black/deepfake/memetic the largest), and a **blowback chance** — a botched black op is traced back to Atlantis (+opposition, −alliance affinity).

---

## New wicked action catalogue

**The core mechanic to make all of these bite — *Debitum Cruentum* ("the blood-debt").** Add a deferred-consequence queue on `CampaignState` (e.g. `atrocityDebt: Array<{ id, kind, severity, dueCycle }>`). Wicked acts *deposit* into it instead of (or alongside) an instant number; a new `settleAtrocityDebt(campaign)` runs at end-of-cycle and converts each due entry into a **typed, named reprisal** — family goes silent (affinity collapse), a faction retaliates (influence/opposition spike), an inspector opens a file (`imperialSuspicion` + opposition), your own praetorians start watching you (agent loyalty decay). This is the single invention that turns "numbers appear" into "numbers come back for you."

All entries below are **fictional, theme-level**, and written so the consequence — not the method — carries the horror. Where a function is named, it is **proposed** (does not exist yet). Effort: **S** = small (one function + one UI hook), **M** = medium (function + a type field + a step hook), **L** = large (multi-subsystem).

### 1. *Ludus Carnificis* — "The Butcher's School"
- **Fiction:** an heir is sent to the dungeon not as victim but as *pupil*, taught to run the instruments so the dynasty's cruelty is hereditary.
- **Gate:** `torturer` / `executioner` (via `canPerformAction`, `actionGating.ts:56`).
- **Cost:** 150 DA; `ethicalScore −18`; heir `psyche` −15.
- **Immediate:** heir gains a `Carnifex` trait-like flag and combat/`cunning` stat; +3 tyranny.
- **Delayed:** the tutored heir's `autonomyMood` → `Rebellious` and, one cycle later, they *turn the skill homeward* — a chance to brutalise a sibling or slave (household event costing family affinity), and if you die, they are your cruellest successor. **(the bite: desensitisation becomes inheritance)**
- **Where:** `src/game/eugenicsEngine.ts` (or a new `dynastyCruelty.ts`), function `tutorHeirInTorture`.
- **Effort:** M.

### 2. *Damnatio Aeterna* — "Eternal Condemnation"
- **Fiction:** condemn a prisoner's whole *household* to the beasts as a single "eternal" package, not just the one captive.
- **Gate:** `imperator` (arena lethality already gated `≤ −30`, `arenaTournamentEngine.ts:585`).
- **Cost:** 200 DA + the prisoner; `ethicalScore −22`.
- **Immediate:** +dominance, origin nation −stability, `arenaFervor` up (reuse `normalizeArenaRecord`).
- **Delayed:** the condemned kin's nation files a **memorial grievance** — next cycle their `doctrineSpread` against you rises and a rival faction adopts "the Eternal Family" as a martyr banner (+influence, +opposition). **(the bite: a public atrocity creates a lasting, named enemy)**
- **Where:** `src/game/beastArenaEngine.ts`, function `condemnHouseholdToBeasts`.
- **Effort:** M.

### 3. *Cena Morientis* — "The Last Supper"
- **Fiction:** seat a disloyal heir or spouse at a banquet beside the doomed, and make them *eat the evidence* of their mercy — a ritual of complicity.
- **Gate:** `imperator` (family). 
- **Cost:** 80 DA; `ethicalScore −12`.
- **Immediate:** target heir/spouse `affinity` −25; +2 tyranny; the target's `politicalStance` hardens to your faction.
- **Delayed:** forced complicity curdles into a **quiet hatred**: target's `affinity` decays further each cycle, and a low-affinity spouse may join a plot against you (raising the `murderedBySpouse` path, `types.ts:1818`). **(the bite: you bought obedience and planted your own assassin)**
- **Where:** `src/game/familyLifeEngine.ts`, function `forceComplicityFeast`.
- **Effort:** S.

### 4. *Vox Silentii* — "The Silence Edict"
- **Fiction:** a city edict banning public mourning for executed enemies; weeping at a funeral is now a prosecutable act of sedition.
- **Gate:** `legifer` / `imperator` (polity directive path, `actionGating.ts:42`).
- **Cost:** 120 DA; `ethicalScore −10`; +6 `stateControl`.
- **Immediate:** +dominance, suppressed opposition in the short term (−oppositionPower).
- **Delayed:** un-grieved grief curdles: a cycle later `stateControl` overshoot feeds a **grief riot / memorial underground** (+opposition, a new `rival_faction` "the Weepers"), and `stateControl`-driven blowback raises suspicion. **(the bite: silencing mourning manufactures the resistance you feared)**
- **Where:** `src/game/propagandaEngine.ts`, function `enactSilenceEdict`.
- **Effort:** M.

### 5. *Aes Alienum Sanguinis* — "Blood-Debt Peonage"
- **Fiction:** convert a province's private debt into *hereditary* servitude — a debtor's children are born into the pens, "payment in perpetuity."
- **Gate:** `manciparius` path / `imperator` (servitude is civilian, `servitude-and-the-slaver.md:29`).
- **Cost:** no DA; `ethicalScore −16`; +1 slave per 40 DA of province debt.
- **Immediate:** +slaves, +dominance, province `stability` −10.
- **Delayed:** hereditary debt compounds into a **peon revolt**: a cycle later the province's `regulatoryGrip` and `stability` fall together and a `rival_faction` of debt-refusers forms (+influence), while `tradeSlave`-style buyers abroad begin treating your *own* citizens as collateral. **(the bite: you imported your own slave-raid against your own provinces)**
- **Where:** `src/game/slaveEconomyEngine.ts`, function `enslaveDebtorLineages`.
- **Effort:** L.

### 6. *Tributum Lacrimarum* — "The Tears Tax"
- **Fiction:** a funeral tax that charges families for the right to grieve; the state profits from mourning it has itself caused.
- **Gate:** `legifer` / `imperator`.
- **Cost:** no DA; `ethicalScore −8`; +50 DA immediate revenue.
- **Immediate:** +dinarii, +stateControl, +dominance.
- **Delayed:** the ledger of taxed tears becomes a **public indictment** — next cycle `notoriety` rises sharply (a `Tear-Collector` brand), feeding `oppositionPower`, and a sympathetic rival nation offers the grieved *asylum*, siphoning your `doctrineSpread`. **(the bite: you monetised grief and the bill is your reputation)**
- **Where:** `src/game/financeEngine.ts`, function `levyTearsTax`.
- **Effort:** S.

### 7. *Cultus Imperatoris Invicti* — "Cult of the Unconquered Emperor"
- **Fiction:** declare your own godhead (`religionDeclared`/`imperatorGod`, `types.ts:1789-1791`) and then **persecute apostates** — burn rival shrines and demand public abjuration.
- **Gate:** `imperator`.
- **Cost:** 300 DA; `ethicalScore −14`; +faithLevel.
- **Immediate:** +dominance, +faithLevel, +stateControl.
- **Delayed:** a faith you must police is a faith in decay: each cycle the *un*-convinced (`faithLevel` < a threshold) feed a **heresy** that spawns a `rival_faction` (the "Iconoclasts") and raises `oppositionPower`; foreign good nations break alliance affinity via `moralAffinity` (`morality.ts:85`). **(the bite: deification makes every doubter a traitor, and traitors multiply)**
- **Where:** `src/game/polityEngine.ts` (or `imperialDictates.ts`), function `persecuteApostates`.
- **Effort:** L.

### 8. *Inquisitio Mentis* — "Inquisition of the Mind"
- **Fiction:** reward informers who denounce neighbours' doubts and punish the *silent* — a city where not speaking is the crime.
- **Gate:** `custos_umbrae` / `imperator`.
- **Cost:** 100 DA; `ethicalScore −12`; +8 `stateControl`.
- **Immediate:** +dominance, −opposition (dissent driven down).
- **Delayed:** an informer economy devours itself: citizens begin denouncing each other to settle private scores, and the **false accusation engine** (`strategyEngine.ts:1416` falseAccusation) turns against you — a trusted agent or heir gets framed, costing loyalty/affinity, and `stateControl` overshoot raises suspicion. **(the bite: the surveillance state eats its own)**
- **Where:** `src/game/propagandaEngine.ts`, function `runMindsInquisition`.
- **Effort:** M.

### 9. *Fames Provinciarum* — "Provincial Famine"
- **Fiction:** requisition a rebellious province's grain to feed the capital, letting its people go hungry until they crawl back to the Lex.
- **Gate:** `imperator`.
- **Cost:** no DA; `ethicalScore −18`; +foodStockpile (from province).
- **Immediate:** +food, +dominance; province `stability` −15, `regulatoryGrip` −10.
- **Delayed:** a starved province becomes a **recruiting ground**: a cycle later its `doctrineSpread` inverts into a hostile faction (+influence), and the famine is used abroad as the face of your regime (good nations' affinity falls, `moralAffinity`). **(the bite: you fed the capital and farmed an enemy legion)**
- **Where:** `src/game/strategyEngine.ts`, function `requisitionProvinceGrain`.
- **Effort:** M.

### 10. *Speculum Carnis* — "Mirror of the Flesh"
- **Fiction:** grow "specimens" in the eugenics vats not for labour but for *display* — a courtly menagerie of engineered suffering, admired by sycophants.
- **Gate:** `eugenicist` / `imperator`.
- **Cost:** 250 DA, 30 energy; `ethicalScore −20`.
- **Immediate:** +dominance, +court prestige (a new `arenaFervor`/`dominance` feed), a new `Slave` "specimen".
- **Delayed:** the menagerie **normalises** cruelty to your own court — next cycle your agents and praetorians' `loyalty` decays (desensitisation), and an escaped/mercy-killed specimen becomes a cause célèbre for the good path's benevolence engine (+opposition). **(the bite: you entertained the court and corrupted the guard)**
- **Where:** `src/game/eugenicsGeneticsEngine.ts`, function `growDisplaySpecimen`.
- **Effort:** L.

### 11. *Legio Doloris* — "Legion of Pain"
- **Fiction:** conscript the orphaned children of soldiers you slew into a shock "Legion of Pain", drilled to fight for the state that killed their parents.
- **Gate:** `imperator` (military).
- **Cost:** 180 DA; `ethicalScore −16`.
- **Immediate:** +garrison/legion strength, +dominance.
- **Delayed:** the legion's grievance is a time-bomb: a cycle later a mutiny roll (scaled by their `affinity`-like loyalty) can **turn the Legion** — costing garrison power and spawning a hostile faction inside your own army. **(the bite: you armed the children of your victims)**
- **Where:** `src/game/strategyEngine.ts`, function `conscriptOrphanLegion`.
- **Effort:** M.

### 12. *Mendacium Sacrum* — "The Sacred Lie"
- **Fiction:** forge a miracle — a deepfake of a nation's dead founder denouncing their own people — to shatter their faith in themselves.
- **Gate:** `custos_umbrae` (propaganda path).
- **Cost:** 200 DA; `ethicalScore −10`; +shadow.
- **Immediate:** target nation `stability` −15, `doctrineSpread` +20.
- **Delayed:** a lie that *depends* on secrecy has a half-life: a cycle later the forgery can be **exposed** (rng) → the target nation's `stability` rebounds *and* a `-doctrineSpread`/"liars" counter-faction forms, while your own `imperialSuspicion` rises. **(the bite: propaganda you cannot sustain detonates in your hand)**
- **Where:** `src/game/propagandaEngine.ts`, function `forgeSacredLie`.
- **Effort:** S.

### 13. *Arena Innocentium* — "Arena of the Innocent"
- **Fiction:** formalise the "pram spectacle" — the young and the elderly as a scheduled, doctrinal event rather than an ad-hoc depravity.
- **Gate:** `imperator` (lethal gate `≤ −30` already exists, `arenaTournamentEngine.ts:585`).
- **Cost:** 150 DA; `ethicalScore −20`.
- **Immediate:** +dominance, +`arenaFervor`, +dinarii gate.
- **Delayed:** the scheduled slaughter of innocents is the **one spectacle the court cannot unsee**: a cycle later your own heirs' `psyche`/`affinity` decay (they know they are one edict away), your spouse's grievance spikes, and the event becomes a permanent `-moralAffinity` to every good nation. **(the bite: you made innocence the menu, and your family noticed)**
- **Where:** `src/game/arenaTournamentEngine.ts`, function `scheduleInnocentGames`.
- **Effort:** M.

### 14. *Praetorium Custodis* — "The Watchful Guard"
- **Fiction:** turn your own praetorians into informants on *each other*, the surest way to secure a tyrant — until the watchers start watching you.
- **Gate:** `imperator`.
- **Cost:** 100 DA; `ethicalScore −8`; +stateControl.
- **Immediate:** +stateControl, −opposition (internal dissent crushed), +tyranny.
- **Delayed:** the guard that polices itself eventually polices the throne: a cycle later a **praetorian paranoia** roll decays your agents' `loyalty`, and a high-`stateControl` + high-`tyranny` state can trigger a **guard coup** event (the very *Codex* §16.2 *Lex Vigilantiae Militaris* premise). **(the bite: you secured yourself by teaching your protectors to fear you)**
- **Where:** `src/game/polityEngine.ts` (or `access.ts`-adjacent guard logic), function `weaponisePraetorians`.
- **Effort:** L.

### 15. *Exsilium Familiare* — "Family Exile"
- **Fiction:** exile a rebellious heir to the frontier garrisons to "learn duty" — knowing many do not return, and those who do return changed.
- **Gate:** `imperator` (family).
- **Cost:** 60 DA; `ethicalScore −6`.
- **Immediate:** remove the heir's rebellious influence (household stability up, short term).
- **Delayed:** the frontier is a **crucible, not a school**: a cycle later the heir either dies (grief + succession crisis) or returns hardened and *resentful* — a future claimant with a grudge and a following (new `rival_faction` or a contested succession). **(the bite: exile is how you forge your own usurper)**
- **Where:** `src/game/familyLifeEngine.ts`, function `exileHeirToFrontier`.
- **Effort:** S.

### 16. *Census Animarum* — "Census of Souls"
- **Fiction:** register every citizen's body *and soul* as state property, then sell "soul-share" futures to your own financiers — the ultimate commodification of the subject.
- **Gate:** `imperator` / `legifer`.
- **Cost:** no DA; `ethicalScore −14`; +immediate treasury.
- **Immediate:** +large DA windfall, +dominance, +stateControl.
- **Delayed:** selling souls forward means **you now owe your own subjects to creditors**: a cycle later a finance shock (`financeEngine.ts`-adjacent) ties your treasury to the soul-ledger — if citizens revolt or flee, the shares collapse, cratering `dinarii` and `dominance`, and the good path gains a permanent, undeniable abolitionist case (+opposition). **(the bite: you securitised your own people, and the market will call the loan)**
- **Where:** `src/game/financeEngine.ts`, function `issueSoulShares`.
- **Effort:** L.

*(Count: 16 entries — symmetric with the benevolent-player target. Ranges covered: dungeons 1, arena 2/13, family 3/15, city 4/8/16, provinces 5/9, church 7, propaganda 12, economy 6/16, military 11, self 14.)*

---

## Safety & boundary notes

Every proposal above is **theme-level, not operational**. Specifics:

- **No interrogation TTPs.** Torture actions are described by *outcome* (info yield, deterrence, reliability) — never by *procedure*. Existing code already names KUBARK clauses only as `sourceRef` strings (`tortureEngine.ts:24-35`); the new entries add nothing procedural.
- **The "torture works" myth is not rewarded.** Every intel-bearing proposal (1, 2, 8, 12) carries a **reliability term** or a blowback roll, in keeping with the psychologist's finding and the game's own §7.5 *Ius Silentii* (`feature-overview-good-and-evil.md:249`). Coerced intel is *unreliable by design*.
- **No drug synthesis, no sabotage/espionage how-to, no coercion technique.** The economy and propaganda entries describe *incentive structures* ("the tears tax", "blood-debt peonage", "the sacred lie"), not actionable methods — the horror is in the accounting, not the instructions.
- **Costs are institutional, familial, and narrative** (grief, desensitisation, backlash, praetorian paranoia) — this is the point of the brief, and it is what keeps the fiction a *condemnation* rather than a guide.
- **Existing boundary crossings to also fix (delegated, not in scope here but flagged):** the OSS "Simple Sabotage" technique is described as a "verbatim reimplementation" (`feature-overview-good-and-evil.md:93,257`; `propagandaEngine.ts:67`) — reword to a fictional paraphrase; and the private Drive path is leaked through the Codex bibliography (`feature-overview-good-and-evil.md:212`, served verbatim by `server.ts:559-588`) — scrub the absolute path.

---

## Top 3 actions to ship first

1. **Add the `Debitum Cruentum` deferred-consequence queue** — `settleAtrocityDebt(campaign)` in a new `src/game/atrocityDebt.ts`, wired into the end-of-cycle step. This is the load-bearing change: it makes *every* cruelty come due as a typed reprisal (family silence, faction retaliation, inspector file, praetorian watch) instead of an inert number. **Effort M, highest leverage.**

2. **Give torture a reliability term** — modify `interrogatePrisoner` (`tortureEngine.ts:66-94`) and `beastInterrogation` (`tortureEngine.ts:128-157`) to scale reward by an `infoReliability` per technique (rapport reliable, pain/terror unreliable), with a chance the "intel" is false and later raises `oppositionPower`. Fixes the game's own contradictory reward loop (`feature-overview-good-and-evil.md:249`).

3. **Fix `makeExample` + add family grief to the bloodline cruelties** — change `makeExample` (`tortureEngine.ts:104`) to select the **strongest-deterrence** technique, and add spouse/other-heir affinity collapse to `terminateUnfitHeir`/`enslaveUnfitHeir`/`terminateUnfitLineage` (`eugenicsEngine.ts:79-161`). Turns "kill your children for cash" into "kill your children and lose your dynasty."
