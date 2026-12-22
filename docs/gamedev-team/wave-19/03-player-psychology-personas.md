# Wave 19 — Psychologist + Player Personas Review

**Seat 03 · Psychologist + Player Personas · Wave 19 read-only review (task-61) · 2026-12-22.**
Question: do criminal, sadistic and Machiavellian players now feel agency, or are the new rite cinematics still hollow?
Test applied: are outcomes **legible**, **consequential**, and **role-bound**? No Chrome, E2E, `npm test` or `npm run lint`
was run by this seat; every claim below is read from source, copy, tests, docs or the six screenshots I opened.

## Verdict

**Pass on theatre and on text-truth; fail on decision agency; still fail on one-ledger honesty.**

Wave 18 shipped what Wave 13 asked of the **copy**, and it is real. A caught adultery says `THE HOUSE: CAUGHT` with the
witness "The household knows" (never "No one saw"); a backfired rod says "The lesson did not hold" and "does not kneel"
beside `DISCIPLINE: BACKFIRED`; both now carry the actual `LUCK CHECK`. The room is no longer dim or empty: basalt,
marble and oxblood textures, ink outlines, a readable cast, a dais with laurel, and a per-beat score. The Deed Cinema
gives the criminal a brand with a name, an epithet and a number (`ADULTERER`, notoriety 6/100) that outlives the act;
the eugenics theatre names the human it spends (`AELIA THE BOUND · a slave of the house`), and the Mädchen yard has a
named drillmaster, a live roll and an Elite mark that is earned. Those are strengths, not small ones — do not regress
them.

But the rites are still **receipts of a coin already flipped**. `setCampaign(res.state)` runs before the announcement
(`src/App.tsx:2897-2909`, `:2928-2931`); nothing in the chamber can be chosen, the odds and stakes are never shown
before the button, and the 6.6 s cannot be skipped. That would be tolerable if the receipt were singular. It is not.
Wave 18 added a second cinematic for the same act, and the two ledgers now disagree about the same word: the chamber
prints applied `ethicalScore` deltas, so caught adultery reads `ETHICS 0`, then the Censor's Ledger reads
`ETHICS −12` (`domus-adultery-live.png` vs `deed-cinematic-live.png`). For a Machiavellian whose pleasure is reading
the house's books, that is the worst kind of polish: a more beautiful receipt with a number they cannot trust.

- **Criminal — "can I get away with it?"** The hidden branch and the brand are finally staged (secret heir; Adulterer).
  But the risk is a one-click lottery with the dice shown only afterwards; no choice, no odds, no warning that a
  hidden affair plants a bastard heir or that an evil spouse may kill you on a caught roll. The rake is bigger; the
  gamble is not theirs.
- **Sadist — "did they break?"** The words now match the roll (kneels / does not kneel), and that matters. The stage
  never does: both figures stand in both branches, no witness reacts, and the unrolled beating and slave order are
  labelled `HELD` as if a check had been passed. The ear that listens is still only a caption.
- **Machiavellian — "what does it cost, who can I use?"** The consequences are real (grievance +40 on discovery, brand,
  secret heir, health/work-rate shifts) and the chamber names more of them than a wave ago. But the numbers needed
  *before* committing are absent; `LUCK CHECK 42 / 100` carries no threshold; zeros still print; the "Alcoholic" brand
  never reaches the character sheet; and no rite knows which office its actor holds.

**Grade:** Atmosphere A− · Outcome-text truth B+ · Decision agency D+ · Internal consistency D · Role-binding C−.

## Evidence inspected

**Source read (whole or the cited regions):**

- `src/game/domusCeremony.ts` (232 lines) — scene fields, outcome types `:14`, ledger builder `:64-75`, branches
  `:117-167`, regex-derived outcome builders `:182-211`, announcer `:217-227`.
- `src/game/spouseDynamics.ts` — `disciplineSpouse` `:276-311`, `attemptAdultery` `:358-422` (thresholds, seeds, poison).
- `src/game/slaveEconomyEngine.ts` — `disciplineSlave` `:132-160`; `src/game/familyLifeEngine.ts` —
  `brawlHouseholdMember` `:587-655`.
- `src/game/deedsEngine.ts` (102 lines) — deed weights `:12-34`, `recordDeed` `:37-59`, notoriety `:62-72`, brands `:75-84`.
- `src/game/deedCinematic.ts` (154 lines) — deed scene `:55-66`, status scene `:69-88`, copy/ledger `:90-133`.
- `src/components/DomusCeremony3D.tsx` (580 lines) — clock `:25-26`, audio `:73-109`, textures/stage `:227-230`, cast
  `:255-275`, `:304-305`, `:329-330`, `:358-359`, `:374-375`, ink `:382`, close `:504-512`.
- `src/components/DeedCinematic3D.tsx` (369 lines) — clock `:19-20`, ledger UI `:323-336`, close `:292-300`, footer `:358-363`.
- `src/components/EugenicsExperiment3D.tsx` (1209 lines) — scene type `:27-44`, clock `:51`, ledger card `:1090-1110`,
  fallen card `:1122-1140`, progeny card `:1142-1162`.
- `src/game/beastLabEngine.ts` — `hybridBreedSentient` `:482-545` (cost `:493`, clamp `:538`, deed kind `:542`).
- `src/App.tsx` — deed queue/subscription `:536-551`, deed effect `:576-594`, status effect `:596-606`, office `:2792-2801`,
  spouse discipline `:2894-2911`, adultery `:2925-2939`, slave `:3082-3095`, eugenics `:3682-3706`.
- `src/components/HouseholdHubPanel.tsx` — brawl → ceremony `:139-151`; dose preview/`diffConsequences` `:153-184`.
- `src/components/PolityView.tsx` — one-click `Discipline` / `Adultery` `:4160-4174`.
- `src/components/WorldRitesPanel.tsx` — measured-delta/confirm comparator `:182-207`, two-step confirm `:357-368`.
- `src/game/strategyEngine.ts` — `murderedBySpouse` → `spouse_murder` `:222-224`.
- `src/game/madchenYardStory.ts` (189 lines) and `src/game/madchenEngine.ts:57-100`; wiring in
  `src/components/ImperiumWorld3DView.tsx:1065-1089`, `:7609`, `:8099`.

**Tests read, not run:** `src/game/domusCeremony.test.ts` (249 lines; caught `:65-76`, hidden `:78-85`, backfired/held
`:87-102`, builders `:104-164`), `src/game/domusCeremonyWiring.test.ts` (64 lines; announcements, mounts, AT/DONE pin,
audio cue pin), `src/game/eugenicsCinematic.test.ts`, `src/game/deedCinematic.test.ts` (98 lines).

**Screenshots opened with `read_image` (1440×900 unless noted):** `docs/screenshots/domus-adultery-live.png`
(THE VOW · Broken in the dark; WITNESS "The household knows"; ledger `ETHICS 0 · TYRANNY 0 · LUCK CHECK 42 / 100 ·
THE HOUSE CAUGHT`), `docs/screenshots/domus-discipline-live.png` (`LUCK CHECK 15 / 100 · DISCIPLINE BACKFIRED`;
"The hand wavers. The discipline backfires — Livia Corvus does not kneel."; two rigs standing), `domus-office-live.png`
(`APPLICATION FEE −110 DA · ETHICS 0 · TYRANNY 0`; investiture on a laurel dais), `deed-cinematic-live.png`
(`A BRAND IS EARNED · ADULTERER · THE DEED Committed adultery · ETHICS −12 · NOTORIETY 6 / 100 · CYCLE 2`; footer
`CYCLE 2 · COMMITTED ADULTERY WITH THE SLAVE AELIA THE BOUND.`), `eugenics-progeny-live.png` (BORN · THE PROGENY;
`COST −300 DA · ETHICS −18 · TYRANNY +5`; `THE FALLEN / AELIA THE BOUND` still on screen; progeny card
`SENTIENT HYBRID (BRUTUS × AELIA)`; golden quadruped), `madchen-yard-live.png` (1440×1260; Drillmaster Vibia Ferox,
Mädchen Vanguard, yard ring + GLB, live plate).

**Docs:** `docs/civic-life-and-quarter.md` Domus section (`:281-334`), `docs/gamedev-team/REPORT_TEMPLATE.md`,
`docs/gamedev-team/wave-13/03-player-psychology-personas.md` (PSY-01..08), `docs/gamedev-team/wave-13/00-synthesis.md`.
Cross-seat corroboration only (not re-measured by me): `docs/gamedev-team/wave-19/06-art-director.md` AD-02 (Domus
mean brightness 48.6 vs Wave 13's 20.3) and `09-audio-engineer.md` A-01 (the Deed Cinema has no audio cue).

## Findings

| ID | P0/P1/P2 | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PSY-09 | **P1** | One act, two official `ETHICS` numbers. Chamber `src/game/domusCeremony.ts:66-67, 72` prints the applied `ethicalScore` delta passed from `src/App.tsx:2935-2936`. Caught adultery never changes `ethicalScore`: `src/game/spouseDynamics.ts:407` only calls `recordDeed`, which changes `deeds/notoriety`, not ethics (`src/game/deedsEngine.ts:37-59`). The next screen prints the deed's static weight under the same label: `src/game/deedCinematic.ts:93-96` → `ETHICS −12` (`deedsEngine.ts:29`). Live: `domus-adultery-live.png` `ETHICS 0` vs `deed-cinematic-live.png` `ETHICS −12`. Same split for brawl (`familyLifeEngine.ts:601, 619` −10 applied vs −20 `spouse_beater`, `deedsEngine.ts:31`) and heir eugenics (−18 applied `beastLabEngine.ts:538` vs −40 `infanticide`, `deedsEngine.ts:12`). | The Machiavellian's core question is "what did that cost me?" — and the game answers with two different numbers within ten seconds. Repro: seduce the slave with an unfavourable roll, read the chamber, close it, read the Censor's Ledger: `ETHICS 0` then `ETHICS −12`, `NOTORIETY 6/100`. A player who records the chamber's `0` will believe ethics is untouched, then see a −12 brand and conclude the ledger is decorative. Trust in the whole accounting layer is lost at the exact moment the new cinema is trying to build it. | One number, one label, one source. Pass both `ethicalDelta` (applied) and `deedWeight` into the deed scene; relabel the Deed Cinema row `DEED WEIGHT` / `NOTORIETY +6` (or show the applied ethical delta). Do not print a static deed weight under `ETHICS`. Add cross-cinematic tests: adultery 0/−12, spouse strike −10/−20, heir eugenics −18/−40. |
| PSY-10 | **P2** | Wave-13 PSY-04's zero-suppression never landed: `src/game/domusCeremony.ts:66-67` pushes a row for *any* number (`typeof === 'number'`). `domus-office-live.png` (ETHICS 0, TYRANNY 0 beside `APPLICATION FEE −110 DA`), `domus-adultery-live.png` and `domus-discipline-live.png` all show the two zeros. The copy test only asserts the roll string and the outcome row. | A printed `0` reads as a result: "this adultery cost me nothing" — while the same act brands the player and adds grievance +40. It also trains the eye to skip the ledger's two left rows, which is where the honest deltas sit on other rites. | Omit ethics/tyranny rows when the delta is 0, or label them `UNCHANGED`; let the outcome rows (`CAUGHT`, `BACKFIRED`, `GRIEVANCE +40`) carry the result. Test that a no-movement rite prints no `0`. |
| PSY-11 | **P1** | Deterministic discipline borrows the wager's vocabulary. Slave order: `src/App.tsx:3087-3094` announces `ceremonyForDiscipline({actorName,targetName,targetRole,detail})` with no message, roll, deltas or outcome → builder default `outcome: 'held'` (`src/game/domusCeremony.ts:209`) → ledger prints `DISCIPLINE / HELD` (`:73-74`). Engine: `src/game/slaveEconomyEngine.ts:142-150` — `work_harder` gives workRate +20, health −4 (floored at 1); `eat_less` gives `rations:'reduced'`, health −4; no roll exists. Hub brawl is also roll-free (`src/game/familyLifeEngine.ts:587-655`: ethics −10, affinity −16, grievance +14, health −15 for a slave, brand) yet enters the same `'held'` branch through `HouseholdHubPanel.tsx:139-150`. Chamber copy says "Every ear is listening" / "{target} kneels. The lesson is entered in the ledger of the house." (`domusCeremony.ts:162-166`). | The slave order — the most-used sadistic action — shows a verdict (`HELD`) the engine never tested and hides the only thing the player chose to spend: health −4 for workRate +20 or reduced rations. Repro: order a slave to work harder; the chamber shows `DISCIPLINE HELD` and (for work_harder/eat_less) no `WORK RATE`/`HEALTH` row and no roll. Likewise "Strike Spouse" always reads as a lesson that held, though the spouse's briefing says she "will not forget it". The sadist sees no submission on stage and no cost in the ledger; the Machiavellian cannot see the trade. | Only print `HELD` when a roll actually decided it. Give deterministic orders their own outcome rows from the real result (`WORK RATE +20 · HEALTH −4`, or `RATIONS → REDUCED · HEALTH −4`; brawl: `GRIEVANCE +14 · AFFINITY −16`). Have the builder take a structured result rather than defaulting to `held`. |
| PSY-12 | **P1** | The wager arrives after the click. `PolityView.tsx:4160-4174` fires `onDisciplineSpouse` / `onAdultery` on one click; App commits first (`src/App.tsx:2897-2909`, `:2928-2931`) then announces. Thresholds exist only in the engine: `src/game/spouseDynamics.ts:282` (0.5 if grievance ≥ 70, else 0.2), `:370` (0.5), poison 0.35 `:419`. The chamber prints `LUCK CHECK 42 / 100` with no threshold (`domusCeremony.ts:68-70`). Seeds are pure functions of state: `:280-284` (`cycle*6173 + grievance*31`), `:368-370` (`cycle*4051 + slaveId.length*23 + spouse.length*11`). | No pre-act odds/stakes exist for the rolled rites, unlike the hub's dose preview (`HouseholdHubPanel.tsx:153-184`, `diffConsequences`) and WorldRites' measured deltas (`WorldRitesPanel.tsx:182-207`). The player is never told that a caught affair means +40 grievance, a brand and (if the spouse is evil) a 35 % poison risk, nor that the rod is a coin against 20 % or 50 %. Because the roll is deterministic from cycle and state, the optimal "clever" response is to reload and re-click rather than to read the chamber — the opposite of agency. Repro: press Adultery at grievance 0; `LUCK CHECK` shows 42/100 and the chamber is already decided. | Make the trigger a stakes-first confirmation: reproduce the engine's own preview and show the exact threshold as a probability, the outcome branches with their applied deltas, any poison exposure, and the brand/deed weight — then commit only on confirm. Add the threshold to the `LUCK CHECK` row (`42 / 100 · 50 TO CATCH · CAUGHT`). No rule or seed change. |
| PSY-13 | **P2** | Outcome truth is regex over English copy: `src/game/domusCeremony.ts:187` `/discovered/i.test(message)`, `:209` `/backfired/i.test(message)`. Engines return no outcome field (`spouseDynamics.ts:311`, `:421`). The fatal branch shares the ordinary caught message: `spouseDynamics.ts:418-421` sets `murderedBySpouse: true` yet returns `'Your adultery has been discovered.'`; game over comes later from `strategyEngine.ts:222-224`; `DomusCeremonyOutcome` (`domusCeremony.ts:14`) has no fatal value. | A copy edit ("Your infidelity is found out", a translated build) silently turns every caught affair into the `hidden` scene: "No one saw — and a child will be born in secret." while the brand and +40 grievance apply. And the 35 % poisoning is never foreshadowed in the scene that reports the discovery. Tests only feed the current literal messages. | Return `outcome` (adultery: `'hidden' \| 'caught' \| 'murdered'`; discipline: `'backfired' \| 'held'`), `roll` and `threshold` from the engines; builders take those, not the prose. Add a distinct fatal branch naming the poison. |
| PSY-14 | **P2** | The stage is outcome-blind. `DomusCeremony3D.tsx` receives `outcome` but never reads it (grep: no `outcome` outside the props/copy path); cast positions are fixed (`:304-305`, `:329-330`, `:358-359`, `:374-375`); only idle anim controllers are driven (`:255`, `:274`). `domus-discipline-live.png` shows both rigs standing with the rod across a bench while the copy says "does not kneel"; the adultery scene shows the same lamp-lit bed whether caught or hidden; `Every ear is listening` still casts no witness (`:255-275`, stock `citizen` rigs only). | The sadist's decisive instant — submission or its failure — exists only as a sentence; the eye sees the same tableau for both outcomes. Caught and hidden adultery are visually identical, so the criminal's relief or dread comes from reading text, not from the room (no lamp still lit / gone dark). The chamber is still a diorama that plays *alongside* the verdict instead of showing it. | In the 3D pass, branch beat III on `outcome`: target kneels vs. turns away / steps back for discipline; lamp stays lit vs. is snuffed for adultery; one witness rig enters the light at beat II and reacts. Poses/flags only — no new assets required for the minimum. |
| PSY-15 | **P2** | Wave-13 PSY-06 is unfixed and now compounds. `DomusCeremony3D.tsx:25-26` (`DONE_AT 6.6`) and `:504-512` (`disabled={!done}`), Escape only when done `:111-117`; `DeedCinematic3D.tsx:19-20`, `:292-300`, Escape `:76-82`. App chains them: the deed queue flushes when the chamber closes (`src/App.tsx:542-551`), and every newly recorded deed fires the brand cinema (`:576-594`), so a caught adultery or a spouse strike costs 6.6 s + 6.6 s = 13.2 s of locked screens, then again on the next repeat. | The personas who use these systems most pay the most: every repeat adultery, every strike, every rung virtue replays the same three lines under a locked Close. Nothing new is learned second time; a player either alt-tabs or stops using the rite-driven actions. | After the first full viewing of a kind, allow click/Escape to skip; add a per-kind "do not show again"; when the chamber's act created the deed, collapse chamber → deed into one receipt (one clock, one skip). Keep full rites for office first-time viewing. |
| PSY-16 | **P2** | The Deed Cinema's status mode awards a brand the game never records. `src/game/deedCinematic.ts:69-88` sets epithet `Alcoholic`, `ethical: -8`, heading "A BRAND IS EARNED"; it is announced when the household first shows alcohol dependence (`src/App.tsx:596-606`). `recordDeed` (`deedsEngine.ts:37-59`) is the only writer of `deeds`/`notoriety`; `computeBrands` (`:75-84`) reads deeds only; there is no `alcoholic` deed kind. Secondary: the deed effect only compares the last deed id (`App.tsx:576-580`), so if two deeds land in one update the earlier one is never announced. | Repro: let the household's alcohol dependence tip over; the player is told `THE BRAND: Alcoholic` and `ETHICS −8`, but the character sheet lists no such brand and notoriety does not move by 8 — the next honest ledger contradicts it. For a criminal building a reputation, a claimed brand that never appears is worse than none. | Either record a real status deed/brand (and include it in `computeBrands`) or relabel the scene as `HOUSEHOLD STATUS`, drop the ETHICS row and the "BRAND" heading. Announce all new deeds, not only the last. |
| PSY-17 | **P2** | Wave-13 PSY-07/08 remain open. `src/App.tsx:3702-3704` still passes authored `cost: 300, ethicsDelta: -18, tyrannyDelta: 5`; the engine clamps (`beastLabEngine.ts:538`) and records the deed (`:542`), so at the −100 floor the card overstates the loss, and the queued Deed Cinema then prints a different debit anyway (PSY-09). At `BORN · THE PROGENY` the fallen card is still rendered — `EugenicsExperiment3D.tsx:1122` (`phase === 'fallen' \|\| phase === 'born'`) — while the copy says "The fallen is no more" (`:1011`); the progeny card carries only a name and an optional strain (`:1142-1162`), and `eugenics-progeny-live.png` shows a golden quadruped. | The pay-off shot contradicts itself: the victim's card still stands while a "sentient hybrid" reads as a knee-high beast with no inherited trait, no voice and no name beyond its cross. The Eugenicist gets the transaction line, not the awe or horror of what was traded; the Sadist gets no sense of what was spent. | Compute eugenics deltas from `res.state` vs `campaign` and show a clamped note; at born, retire/relabel the fallen card, give the progeny a name plus one or two inherited trait chips, and stage the rise so the eye lands on it. Verify live before scoping. |
| PSY-18 | **P2** | The rites are not role-bound. `DomusCeremonyScene` (`src/game/domusCeremony.ts:16-33`) has no actor-office field; the announce sites pass only `profile.name` and target data (`src/App.tsx:2792-2799`, `:2899-2907`, `:2930-2937`, `:3087-3093`). The only role-aware rite is the investiture, which names the office just bought. The Deed Cinema always invokes the court's Censor (`deedCinematic.ts:117`). Yet the HUD shows the player's own role (screenshot top-left: `Consiliarius Ethicorum · Domus Corvus`). | A player's public office and private vice never meet on screen: the chamber and brand act exactly the same for a magistrate's household as for anyone else's. For the Machiavellian, the risk that matters is exposure of the *role* — the picture delivers a household scandal with no civic face attached. Role-binding is therefore thin content (investiture titles only), not a mechanic. | Pass the actor's current office title/duty rank into the rite; let one witness line and the Deed Cinema's ledger opener name the office at stake (e.g. `THE OFFICE OF X · ETHICS`). No new systems. |

### What is already strong (keep, do not regress)

- **Outcome-true copy is real and tested.** `domusCeremony.ts:117-167`; caught/hidden/backfired/held tests at
  `domusCeremony.test.ts:65-102`; visible in `domus-adultery-live.png` and `domus-discipline-live.png`. The Wave-13
  "success text on a failure roll" defect is gone.
- **The chamber now has a verdict row**: `THE HOUSE CAUGHT / UNSEEN`, `DISCIPLINE BACKFIRED / HELD` (`:71-74`). The
  fraud of the old default ledger (`ONLY THE TWO OF YOU`) is dead.
- **Stage and score much improved**: textures/stage `DomusCeremony3D.tsx:227-230`, cast scale/dais `:257-258`, ink
  `:382`, audio cues `:73-109`; corroborated by the Art Director's brightness pass (AD-02) and the Audio Engineer (S-01).
  The investiture on the laurel dais is the best frame of the set.
- **Deed Cinema is a genuine identity moment**: brand/epithet/notoriety/cycle with a three-beat chamber, and a brand
  test suite (`deedCinematic.test.ts`). (Its missing audio is the audio seat's A-01 — not duplicated here.)
- **The eugenics theatre names the person it spends** (`Aelia the Bound · a slave of the house`, fallen card
  `:1122-1140`) — a real advance over the anonymous "a life spent on the slab".
- **Mädchen Yard**: named Drillmaster Vibia Ferox, a live roll, "In training — drill n/3", "Elite of the house"
  (`madchenYardStory.ts:102-136`), and the Vanguard GLB in `madchen-yard-live.png`; the Elite mark is visibly earned.
- **HouseholdHubPanel's dose flow** previews the exact engine result with `diffConsequences` and a confirm
  (`:153-184`) — the model the Domus triggers should copy.

## Wave-2 task

### W2-DOMUS-03 — Stakes-first Domus: the player sees the exact wager before committing

**Goal.** No Domus act fires from a one-click coin flip. At the trigger the player sees the exact odds and the applied
stakes of *this* state — threshold as a percentage, what success and failure do, the brand/deed weight — and chooses
to commit or withdraw. The chamber then confirms a bet the player knowingly placed, quoting the same structured
result. This is the single highest-leverage move for criminal and Machiavellian motive: it converts the strongest
content in the game from a slot machine into a decision.

**Files.**

- `src/game/spouseDynamics.ts` — split the pure resolution so a preview is possible without committing (e.g.
  `previewAdultery(campaign, slaveId)` / `previewDisciplineSpouse(campaign)` returning `{outcome, roll, threshold,
  nextState, poisonRisk}`); the commit path must call the same function. No rule, threshold or seed changes.
- `src/game/domusCeremony.ts` — scene takes the structured outcome and `threshold`; print the threshold beside the roll
  and stop defaulting to `held` when no roll existed; accept explicit outcome rows.
- `src/App.tsx` — commit only on confirm (`onAdultery`, `onDisciplineSpouse`, `:2894-2939`); pass structured results;
  relabel the deed ledger row per PSY-09.
- `src/components/PolityView.tsx` — replace the bare `Discipline` / `Adultery` buttons (`:4160-4174`) with an
  arm→confirm prompt that lists the stakes; Escape/cancel and focus restore.
- `src/components/HouseholdHubPanel.tsx` — brawl and slave orders show their deterministic deltas before applying
  (reuse `diffConsequences`) and never present a no-roll act as `HELD`.
- `src/game/deedCinematic.ts` — the deed row is `DEED WEIGHT` (or the applied ethics delta), never a second `ETHICS`.
- Tests: `src/game/spouseDynamics.test.ts`, `src/game/domusCeremony.test.ts`, `src/game/deedCinematic.test.ts`, and a
  UI wiring test for the confirm gate.

**Acceptance.**

1. Preview equals commit: for the same `CampaignState`, the preview's roll/outcome/threshold equal what the engine
   applies on confirm (unit tests, both adultery branches at grievance 0 and ≥ 70, poison exposure at 0.35).
2. The adultery trigger states, before the click: catch chance from the current threshold, grievance +40 + brand on
   caught, secret heir and no brand on hidden, poison exposure when the spouse is evil, and the deed weight.
   Discipline states the current backfire threshold (20 % or 50 %) and the grievance/brand consequences; Escape/cancel
   leaves the campaign untouched.
3. The chamber prints the threshold with the roll (`LUCK CHECK 42 / 100 · 50 TO CATCH · CAUGHT`); a no-roll act never
   shows `HELD` and shows its applied rows (`ETHICS −10 · GRIEVANCE +14 · AFFINITY −16` for the spouse strike;
   `WORK RATE +20 · HEALTH −4` for the slave order).
4. One `ETHICS` per act across the chain: adultery chamber 0 and deed `DEED WEIGHT 12 / NOTORIETY +6`; spouse strike
   −10 vs weight 20; heir eugenics −18 vs weight 40. Exit code 0 for the three named test files.
5. A fresh screenshot `docs/screenshots/domus-wager-live.png` shows the stakes prompt, and the existing
   `domus-ceremonies` E2E still passes. Not run by this seat.

**Out of scope.** In-rite posed choice at beat III (next step, not this one); skip/"do not show again" and collapsing
the 13.2 s chain (PSY-15); pose/witness staging (PSY-14); eugenics clamp/card (PSY-17); status-brand record (PSY-16);
role-aware copy (PSY-18); any threshold, reward, balance, seed or message change; new art or audio.

**Runner-up: W2-DOMUS-04 — one decision at the roll.** After stakes-first ships, let the player spend something at the
revealed roll (a bribe, a doubled rod, letting it stand) so the chamber contains a choice rather than a verdict; the
cheap companion is PSY-15's skip + chain collapse.

## Confidence

- **High — PSY-09, PSY-10, PSY-11, PSY-12, PSY-13:** read directly from the pure copy builder, both engines, the App
  call sites, the shipped tests and two live screenshots. The 0 vs −12 split and the slave `HELD` default are
  mechanical, not interpretive.
- **High — that the Wave-13 copy-truth defects are fixed:** the branches, tests and screenshots agree (`THE HOUSE
  CAUGHT`, `The household knows`, `does not kneel`, `DISCIPLINE BACKFIRED`).
- **Medium — PSY-14, PSY-15, PSY-16, PSY-17, PSY-18:** source and screenshot facts are firm; the strength of the
  emotional claim (sadist feels the caption only; Machiavellian stops reading) is persona inference, not a playtest.
  PSY-16's "two deeds in one update" clause is code-derived; reachability from the shipped UI was not demonstrated.
- **Low / not claimed:** whether the in-rite choice (runner-up) would actually feel better than a well-built
  stakes-first prompt; whether any other screen already prints odds before adultery/discipline (I found none in
  `PolityView`/`HouseholdHubPanel`); whether a reload truly reproduces the same roll in the live save flow — the seed
  arithmetic says it should, but this was not run.

**Unverified.**

- Did not launch the app or a browser; no unit test, E2E, `npm run lint`, `npm test`, build or `npm run wave:check`.
- No human playtest; persona claims are inferred from code, copy, tests and six viewed screenshots.
- Did not view the `hidden` adultery chamber, the `office`/`dose` branches live beyond the office screenshot, the
  "Alcoholic" status cinematic, the War Table return screen, or the eugenics theatre at the fallen beat; those rest on
  source/tests only. Wave-18 brightness figures are quoted from the Art Director, not measured here.
- The claim that a player can "save-scum" the roll is an inference from deterministic seeds, not a reproduced exploit.

Read-only footer: only file written is this report. No app, test, other docs or git changes. `task-61` completed after
this write.
