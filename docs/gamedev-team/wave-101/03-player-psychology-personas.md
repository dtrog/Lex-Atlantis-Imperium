# Wave 101 — Psychologist + Player Personas Review

Seat 03 · task-83 · includes merged Seat 17 (Wicked / Sadistic / Machiavellian Gamers) and Seat 18 (Psychiatrist) · baseline `HEAD 67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`, read 2026-12-24 15:44–16:10Z (16:44–17:10 CET) · worktree dirty · read-only

## Verdict

**Conditional pass — the thumb is now legible to the player; the inner cost still is not.**

Wave 99 fixed the legibility hole this seat opened in Wave 98: the tiers' chant and the staged patron's ask are now on screen before the thumb (header strip `CombatArena3D.tsx:6056-6078`, victory banner `:7859-7872`, patron card `:7840-7858`), preview and settlement both come from the single pure `verdictPayout` (`:1811-1819`; `spectacleInterventions.ts:1022`), and the thumb faces name their immediate price. Wave 100's keyboard contract is right for the auto-opening gate: the sheet is a dialog with the heading focused, Tab trapped, Escape returning focus to the Verdict chip, and the gate still shut until a thumb is recorded (`:5393-5467`, `:5672-5681`, `:7705-7723`, `:8047-8060`). On "do criminal / sadistic / Machiavellian players feel agency?" the arena answer is now yes: the payout is public before the click and the receipt after it restates the crowd's response.

The inner-cost half of my brief is where this wave is still red, on three of the four named channels. **Bonds:** Manipulate's success path silently takes −6 Affinity (`lifeSimEngine.ts:573`), but neither the Coerce button copy (`PolityView.tsx:3157`) nor the success toast (`lifeSimEngine.ts:576`) says so — Ruthless Extortion by contrast narrates "−30 Affinity -> <bond>" (`:669`). **Asceticism:** a dose voids the Vow of the Empty Cup (`asceticEngine.ts:232-260`) and the confirmation rite is fed the post-void state, yet `diffConsequences` (`RiteOfConsequence.tsx:42-121`) prints neither Auctoritas nor the streak; a synthetic void diff returns only `Ethical standing −5` and `Your dependence +8`. **Humiliation:** the cheapest dark path in ethics still hides its −2 Ethics / +2 Dominance / +1 Tyranny (`spectacleInterventions.ts:1039-1043`), while the slay and spare faces print their costs (`CombatArena3D.tsx:7894`, `:7932`, `:7966`). **Trauma:** there is no player-side psychological state at all — only physical `arenaWounds` with 35% / 55% odds and 2–5 cycle heals (`arenaWounds.ts:34-38`).

**Scorecard (read at HEAD, not taken from any summary)**

| Question | Grade | Basis in one line |
| :--- | :--- | :--- |
| Do criminal / sadistic / Machiavellian players feel agency? | pass | Live chant forecast + patron ask before the thumb; three priced outcomes; receipt and crowd deltas after. |
| Does the dark-triad payoff satisfy? | pass with caveat | Slay 20 then 16/12/10; humiliate 22 then 6/2/0 at a jest crowd; but mercy is still flat +14 and alternation still dodges satiety. |
| Does the inner cost land — bonds? | fail | Manipulate's −6 Affinity is absent from its face and its success receipt; only failure names −16. |
| Does the inner cost land — asceticism? | fail | The Empty Cup void is real and tested (18 passing cases) but invisible in the Rite that asks for confirmation. |
| Does the inner cost land — humiliation? | fail | Title at `CombatArena3D.tsx:7961` and face at `:7966` carry only the rivals' debuff; no ethics / tyranny / dominance. |
| Does the inner cost land — bloodlust? | mixed | The crowd's bloodlust is real and priced; the player's own has no persistent state (`crowdMoodEngine.ts:1-15` "never-persisted"). |
| Does the inner cost land — trauma? | fail | No player psychological state; only physical `arenaWounds`. |
| Wave-100 keyboard verdict dialog | pass (code read) | role=dialog, aria-modal, aria-labelledby heading, heading focus, Tab trap, Escape -> chip, gate locked (`:5393-5467`, `:7705-7723`, `:8047-8060`). |

**Bottom line for the lead:** the "who pays?" half of the thumb is fixed; the "what did it do to me?" half is still only half-built. W2-PSYCH-101-01 below is a display-only change (one pure diff helper plus three copy strings), cheap enough to land without touching any engine rule.

## Evidence inspected

- `git rev-parse HEAD` → `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`; `git log --oneline -3` → `67a6d28`, `e14e93d`, `501e822`; `git diff e14e93d..HEAD -- src/game/lifeSimEngine.ts` shows the only manipulate-block change is the once-per-cycle coercion + `${purse}` interpolation (the −6 Affinity line is unchanged context).
- `src/game/verdictMemory.ts` (read in full): `VERDICT_SATIETY_LADDER` `:52-56`, `verdictChant` `:120-133`, `verdictSatietyStreak` `:136-147`, `verdictPayout` `:175-238`.
- `src/components/CombatArena3D.tsx`: `verdictPreviews` `:1811-1819`; `patronAsk` `:5162-5165`; `patronNamedThumb` `:5168-5171`; focus / Tab / Escape effects `:5375-5467`; auto-open `:5672-5681`; theatre header `:6056-6078`; meter forecast `:7378-7386`; victory sheet read verbatim `:7840-8060`; dialog attributes `:7705-7723`.
- `src/game/spectacleInterventions.ts`: `verdictPayout` call `:1022`; humiliate branch `:1021-1060` (ethics `:1039`, dominance `:1040`, tyranny `:1043`); slay `:1086`; spare `:1127`.
- `src/game/asceticEngine.ts`: `OBSERVANCES` / stipend `:31-64`; `voidEmptyCupOnDose` `:232-260`; `canKeepObservance` `:279-284`. `src/game/viceEngine.ts:480-515` (player dose then void; message appended after commit). `src/components/HouseholdHubPanel.tsx:249-290` (`requestDose`, `diffConsequences` at `:265`). `src/components/RiteOfConsequence.tsx:42-121` full `diffConsequences`.
- `src/game/lifeSimEngine.ts:545-585` (manipulate, esp. `:573`, `:576`, `:581`), `:649-670` (extort, `:669`), `computeBondStatus` `:448-455`. `src/components/PolityView.tsx:3151-3165` (manipulate click + copy at `:3157`), `:3184-3190` (extort copy).
- `src/game/crowdMoodEngine.ts:1-15` ("derived, never-persisted read of the bout"), `INITIAL_CROWD` `:32-37`, `CARD_BLOODLUST` `:41-60`. `src/game/arenaWounds.ts:34-38`, `:40-113`. `src/game/types.ts:3599` (`arenaVerdictHistory`), `:3225` (bloodlust belongs to a WarProfessional). `src/game/strategyEngine.ts:3780-3830` (`settleVerdictPropaganda`). `docs/gameplay-complete-guide.md:404-409` (documentation matches forecast, patron ask, auto-open and the keyboard contract). `grep -ri "trauma|PTSD|nightmare" src` → only prose in `raceEngine` / `cursusChampionship` / `RaceTrack3D`; no state.
- **Executed — outcome probe** (`/tmp/w101-psych-probe.ts`, `./node_modules/.bin/tsx /tmp/w101-psych-probe.ts`, run at HEAD):
  - `A mercy x16` from crowd `{62,12,22}` with accumulating history: `14(s8+c,spare)` ×14, then `-14(s-10-c,humiliate)` ×2 → after `{fervor 72, boredom 44, bloodlust 0}`.
  - `B alt humiliate:22(s16,streak0) slay:10(s14,streak0) humiliate:22(s16,streak0) slay:10(s14,streak0)`.
  - `C humiliate x5` from `{40,45,10}`: `22(s16+c,humiliate) 6(s10-c,spare) 2(s6-c,spare) 0(s4-c,spare) 0(s4-c,spare)`.
  - `D slay x5` from `{40,10,70}`: `20 16 12 10 10` (satiety 14/10/6/4 + chant +6).
  - `E` chant map: `{35,0,0}->humiliate`; `{62,12,22}->spare`; `{35,45,10}->humiliate`; `{90,10,20}->spare`; `{54,39,49}->humiliate`.
  - `F spare vs jest crowd {40,45,10}` → `favour -14` (satiety −10 + chant −4), after `{26,47,2}`.
  - `G fresh crowd`: humiliate `22`, slay `10`, spare `-14`.
  - `H slay x5` from `{35,0,0}`: `10(s14-c,humiliate) 6 2 0 0`.
- **Executed — Rite diff probe** (`/tmp/w101-psych-probe2.ts`, tsx importing `diffConsequences`, synthetic before/after matching an Empty-Cup void: auctoritas 55→50, ethics 40→35, streak 2→0, addiction 20→28): stdout `[ 'Ethical standing −5', 'Your dependence +8' ]`, `mentions vow/auctoritas: false`.
- **Executed — focused suites**: `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/asceticEngine.test.ts src/game/arenaPatronage.test.ts` → 3 files pass (12 + 18 + 18 cases), 0 fail, 1.48 s.

## Findings

| ID | Sev | Finding | Evidence | Impact / repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PSY-101-01 | P1 | Manipulate's success path takes −6 Affinity and never says so; button copy and success toast name only Ethics. | `lifeSimEngine.ts:573`, `:576`; `PolityView.tsx:3157`; contrast extort `lifeSimEngine.ts:669` names "−30 Affinity -> <bond>". | A Machiavellian reads "−11 Ethics" as the whole price, is told the success summary, then watches the bond drop unexplained. The failure path (`:581`) names −16; success does not. | Append `−6 Affinity -> ${computeBondStatus(nextAffinity)}` to the success summary and add `−6 Affinity` to the button line. |
| PSY-101-02 | P1 | The Empty Cup is voided by a dose, but the Rite of confirmation shows no Auctoritas loss, no streak rollback, no vow-void line. | `viceEngine.ts:480-515`; `asceticEngine.ts:232-260`; `HouseholdHubPanel.tsx:265`; `RiteOfConsequence.tsx:42-121`; probe 2 output above. | The ascetic's whole drama is the visible temptation; instead the confirm box shows only "Ethical standing −5"/"Your dependence +8" and the loss is announced after the seal ("The Vow of the Empty Cup is broken…"). A 3-cycle chain (stipend 25–50 DA, +2 ethics) can be lost without warning. | In `diffConsequences` push the Auctoritas delta and an explicit Ascetic vow line when `asceticVow` differs (voided by dose, streak before→after). |
| PSY-101-03 | P2 | Humiliate's face and title still omit the act's inner cost (−2 Ethics, +2 Dominance, +1 Tyranny) the engine charges. | `spectacleInterventions.ts:1039-1043`; `CombatArena3D.tsx:7958-7962` (title), `:7966` (face) vs slay `:7932` and spare `:7894`. | Carried, unresolved from PSY-98-03. The jest is the cheapest dark path on paper and the most expensive to the soul in fact; a player choosing from the face alone cannot know. | Prefix the face with `humiliate · −2 ethics · +2 dominance · +1 tyranny · rivals −2 atk / −1 arm` (or put the three costs first in the title). |
| PSY-101-04 | P2 | Mercy still has no satiety ladder: +14 per spare for 14 straight bouts, then −14 once boredom ≥40 flips the chant. | probe A; `verdictMemory.ts:52-56`, `:175-238`; `CombatArena3D.tsx:7888`. | Carried from PSY-98-04. Repetition is now warned by the live forecast, so the harm is no longer opacity — but +14-for-14 makes mercy both kind and numerically dominant for most of a run. | Give spare a ladder (e.g. +10/+8/+6/+4 or an escalating boredom add) and re-run the same probe. |
| PSY-101-05 | P2 | Alternation still resets the satiety ladder: humiliate/slay alternating yields 22 and 10 forever. | probe B; `verdictSatietyStreak` trailing-run only `verdictMemory.ts:136-147`. | Carried from PSY-98-07. A player who never repeats a thumb never sates the mob, so the designed diminishing return is opted out by the optimal sadist. | Count same-thumb occurrences in the last three history entries instead of only the trailing run. |
| PSY-101-06 | P2 | "The mob remembers" still names no remembered thumbs: the 3-entry history is never rendered. | `types.ts:3599`; `CombatArena3D.tsx:8002-8019` (receipt shows only the choice and prose; "They have tasted this before"); receipt data attrs `:7988-7999`. | Carried from PSY-98-05. A player planning the next thumb cannot see whether the mob has tasted this once, twice or thrice; the `sates` state is told in prose only after the thumb. | Render the last ≤3 verdict labels (MORS / HUMILIATION / MERCY) in the receipt line. |
| PSY-101-07 | P2 | The player has no persistent appetite or trauma state: durable thumb effects are ethics / tyranny / dominance counters, epithets and a 3-entry `arenaVerdictHistory`; crowd bloodlust is re-seeded to `INITIAL_CROWD` every bout and the player's own is never stored. | `crowdMoodEngine.ts:1-15`, `:32-37`; `types.ts:3225`; `arenaWounds.ts:34-38`; grep for trauma / PTSD / nightmare → prose only. | Seat 18's core question: ordering death costs the character nothing they can feel beyond a tally. A sadist plays twenty cards and no one — not the character, not the domus — is different. | Decide it in Wave 2: either one minimal marker (a receipt "dread/relish" line or a decaying bloodlust streak), or record it explicitly as out of scope. |
| PSY-101-08 | P2 | The receipt's numbers are data attributes only; after the click the three buttons (with their favour lines) are replaced by prose. | `CombatArena3D.tsx:7988-8039`; `verdictFavourLine` `:641-654`; buttons disabled `:7884`, `:7921`, `:7957`. | Before the thumb one can read "favour +14 · satiety +8 · chant +6"; after it only "They have tasted this before, and it sates them" remains on screen (the numbers survive in `data-*` for tests, not for the player). | Add the chosen payout's `favour / satiety / chant` numbers to the receipt line (values already in `verdictReceipt`). |

**What is already strong (do not regress)**

- **Forecast before the thumb, in the clean theatre and the full HUD.** `arena-theatre-chant-forecast` and `arena-theatre-patron-ask` ride the header while the fight is live (`CombatArena3D.tsx:6056-6078`), the victory banner restates the same chant (`:7859-7872`), and the patron card (`:7840-7858`) quotes its ask with "−4 favour" for a named-thumb refusal. Closes PSY-98-01/02.
- **One pure source for display and settlement.** `verdictPreviews` (`:1811-1819`) and `applySpectacleVerdict` (`spectacleInterventions.ts:1022`) both call `verdictPayout`; the probe reproduces the ladder exactly, so the forecast cannot promise a number the grader does not pay.
- **The keyboard dialog keeps the gate honest.** `role="dialog"`, `aria-modal="true"`, `aria-labelledby` the heading (`:7705-7723`), heading focus on auto-open and reopen (`:5393-5400`), Tab trap that ignores the tabindex−1 heading, Escape returning focus to the Verdict chip (`:5375-5467`), and Conclude/Return disabled with a named reason (`:8047-8060`). Escape is not a way out of the verdict.
- **The gate itself is the strongest dark-triad beat of the wave.** Every victory now ends on a forced moral act; the Trial of the Thumb refuses slay in both copy and `disabled` (`:7921`, `:7926`) and the gate refuses a silent exit. Agency as compulsion, and it lands.

### Probe matrix (executed at HEAD)

| Crowd seed (fervor, boredom, bloodlust) | Thumb sequence | Favour per bout | Reading |
| :--- | :--- | :--- | :--- |
| `{62,12,22}` | spare ×16 | `+14` ×14, then `−14` ×2 | Mercy never sates; the chant flips to jest at boredom 40. |
| `{40,10,30}` | humiliate / slay alternating | `+22, +10, +22, +10` | Satiety ladder resets on every switch. |
| `{40,45,10}` | humiliate ×5 | `+22, +6, +2, 0, 0` | Jest ladder; chant flips to spare after the first bout. |
| `{40,10,70}` | slay ×5 | `+20, +16, +12, +10, +10` | Slay ladder with the baying chant's +6. |
| `{35,0,0}` | slay ×5 | `+10, +6, +2, 0, 0` | The ladder sates even while the chant is ignored (−4). |
| `{40,45,10}` | spare ×1 | `−14` | −10 satiety plus −4 for refusing the jest chant. |
| fresh `{35,0,0}` | first thumb | humiliate 22 · slay 10 · spare −14 | The first-button advantage belongs to the jest and the kill. |

Repro commands (executed at HEAD from the repo root):

```sh
./node_modules/.bin/tsx /tmp/w101-psych-probe.ts
./node_modules/.bin/tsx /tmp/w101-psych-probe2.ts
./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/asceticEngine.test.ts src/game/arenaPatronage.test.ts
```

**Design note — the gate is a forced moral act.** Wave 99's gate leaves no fourth thumb: after every arena victory the player must judge the fallen. A role-player who would rather not judge has only "spare", and it still pays −10 satiety when the crowd wants blood. That is a legitimate choice with a real cost — some players will feel the game took the abstention away — and it is not a defect, because the gate is documented and the reason is named on the disabled button (`CombatArena3D.tsx:8047-8060`). Worth watching in playtests, not worth "fixing" with a skip button that would dissolve the one mandatory moral act in the arena.

### Wave 99–100 changes re-tested in this lane

- **Chant forecast** is in the clean-theatre header while live (`CombatArena3D.tsx:6056-6066`) and in the full HUD meter (`:7378-7386`); both read `verdictPreviews.humiliate.chant`, which is `verdictPayout`'s own `chant` — display and settle agree.
- **Patron ask** is in the header (`:6067-6078`) and the victory card (`:7840-7858`); the "−4 if refused" tag appears only when `requiredVerdict` names a thumb and differs from the chant (`:5168-5171`). No mismatch found.
- **Auto-open** fires once per load/mission/phase at victory or defeat (`:5672-5681`); on defeat the thumbs are absent and the "Silent" copy leads back, consistent with no verdict being possible.
- **Gate**: `combat-conclude` is `disabled={verdictThumbDue}` with the named reason (`:8047-8060`); the trial's slay is separately disabled (`:7921`).
- **Keyboard contract**: attributes (`:7705-7723`), heading focus (`:5393-5400`), Tab trap (`:5406-5447`), Escape (`:5375-5387`), focus return to the chip (`:5453-5467`). The heading is the first focused element, so a screen reader hears "The Verdict" before the card.
- **Docs**: `docs/gameplay-complete-guide.md:409` describes the forecast, patron ask, auto-open and keyboard contract as read in code; no drift found in this lane.

### Seat 17 — Wicked / Sadistic / Machiavellian Gamers

The payoff satisfies on agency and on the first two payoff questions, and is skewed on the third.

- **Agency: pass.** Before the thumb there are three faces, three favour lines, the live chant and the patron's named thumb; after it a receipt records obeyed/refused, whether the crowd sates, and whether it leaves warmer or colder (`CombatArena3D.tsx:8010-8039`). The variety I measured is real: against a jest crowd `{40,45,10}` the first humiliate pays 22, the third 2, the fourth 0 (probe C); the chant can flip to spare mid-run and turn a humiliate into 6 then 2.
- **Sadist maths (probe D, `{40,10,70}`).** Slay: 20, 16, 12, 10, 10 — ladder plus the baying chant's +6 makes first blood the best single number in the system; slay is also the only thumb that adds a body for the Libitinarius. The fantasy is rewarded, then it sates, then it only pays if the tiers actually bay.
- **Machiavellian maths.** Manipulate is the quiet version of extort, now per-cycle coerced (55 DA cap, once per citizen); its bond price is the thing that does not land (PSY-101-01). Extort stays the loud, correctly narrated option (`lifeSimEngine.ts:669`).
- **The alternation exploit (PSY-101-05, probe B) and the flat mercy economy (PSY-101-04, probe A)** mean the optimal dark player is an alternator, not a specialist. Both stay P2 because the forecast now makes the trade visible — but a warning on a skewed price is still a skewed price.
- **The jest's price is hidden (PSY-101-03).** The humiliate face sells the rivals' −2 atk / −1 arm, the sadistic fun, and buries its own moral cost.

### Seat 18 — Psychiatrist (inner cost)

- **Asceticism.** The Vow of the Empty Cup is the best-designed inner-cost device in the build: free (no DA), asks you to forgo a dose for a cycle, and a slip voids the cycle and rolls back the streak (`asceticEngine.ts:232-260`). It is undone in the player's eye at the one moment that matters, because the Rite that asks for confirmation never mentions it (PSY-101-02, probe 2). The vow is tested (18 passing cases); this is an interface blind spot, not an engine bug.
- **Bonds.** The bond ledger exists (`computeBondStatus` `lifeSimEngine.ts:448-455`: Nemesis ≤−50, Rival ≤−15, Acquaintance <25, Friend <55, Confidant <80, Sworn ≥80) and is named in the extort, bribe and betray receipts; Manipulate's success is the lone silent deduction (PSY-101-01). The Wave-99 coercion rewrite was the moment to fix it and did not.
- **Bloodlust.** The crowd's bloodlust is a genuine per-bout state with price: it seeds cards (cruelty_match 16), gates the chant (≥50, `verdictMemory.ts:78-80`), feeds the spectacle grade, and rises/falls in the receipt. The player's own bloodlust has no state, and the crowd's never persists past the bout (`crowdMoodEngine.ts:1-15`): each card restarts at `INITIAL_CROWD {35,0,0}`. The only persistent trace of what the player did is `arenaVerdictHistory` (3 entries) and the ±2 belief delta in `settleVerdictPropaganda` (`strategyEngine.ts:3780-3830`).
- **Trauma.** Not modelled for the player: no nightmares, no aversion, no change to the domus, the spouse or the character's voice. The only mark a victor carries home is physical `arenaWounds` (35% / 55% chance, max 2 active, 2–5 cycle heals, 30 DA to treat — `arenaWounds.ts:34-38`). For a game whose civic frame calls this the Tribunal of the Soul, the soul bookkeeping is Ethics/Tyranny only.

**Carried Wave-98 status in this lane**

| ID | Wave-98 finding | Wave 101 status |
| :--- | :--- | :--- |
| PSY-98-01 | Chant invisible before victory | Fixed (Wave 99) — header + victory banner + meter forecast |
| PSY-98-02 | Patron ask invisible | Fixed (Wave 99) — header + bill + victory card |
| PSY-98-03 | Humiliate inner cost hidden | Open — PSY-101-03 |
| PSY-98-04 | Mercy flat, no ladder | Open — PSY-101-04 |
| PSY-98-05 | "The mob remembers" names nothing | Open — PSY-101-06 |
| PSY-98-06 | Receipt prose carries no numbers | Partly fixed before the click (favour lines); after it, prose only — PSY-101-08 |
| PSY-98-07 | Alternation resets satiety | Open — PSY-101-05 |

## Wave-2 task

**W2-PSYCH-101-01 — Make the inner cost visible at the moment of choice (display-only)**

- **Goal.** Every irreversible act that charges the character's inner cost names that cost next to its reward: (a) a player dose's confirmation shows the Empty Cup void (Auctoritas and streak, or "no vow held"); (b) Manipulate's success names its −6 Affinity and resulting bond status, and its button copy names the bond price; (c) the Humiliate face/title names its −2 Ethics / +2 Dominance / +1 Tyranny beside the rivals' debuff.
- **Files.** `src/components/RiteOfConsequence.tsx` (`diffConsequences` only), `src/game/lifeSimEngine.ts` (the manipulate success `summary` string only), `src/components/PolityView.tsx:3157` (button copy only), `src/components/CombatArena3D.tsx:7958-7966` (humiliate copy only). Tests: `src/game/asceticEngine.test.ts` (a vow-aware diff case, or a new Rite-diff unit test) and `src/game/lifeSimEngine.test.ts` (assert the success summary contains `−6 Affinity` and the bond status).
- **Acceptance.** A probe calling `diffConsequences(before, voidEmptyCupOnDose(before).state)` on a campaign holding a 3-cycle chain returns a line naming Auctoritas (at least `Auctoritas −5`) and the streak rollback; `interactWithCitizen(..., 'manipulate').summary` on a successful pull contains `−6 Affinity` and the computed bond status; the three verdict faces name their ethics/tyranny/dominance price in text a sighted and a screen-reader player can get without hovering (face text or `aria-label`); the focused suites pass and `npm run test:parity` stays green; no `verdictPayout`, `voidEmptyCupOnDose`, or `consumeSubstance` arithmetic changes. No new state, no new save field.
- **Out of scope.** Any change to the payout ladder, mercy/alternation maths, crowd persistence, or a new trauma state (PSY-101-04/05/07 are a separate design decision for the lead).
- **Runner-up — W2-PSYCH-101-02 "Let the mob's memory be read".** Render the ≤3 remembered verdicts and the chosen receipt's numbers (`favour`, `satiety`, `chant ±`) in the receipt (`CombatArena3D.tsx:7988-8039`; the values are already in `verdictReceipt`). Acceptance: the receipt shows the remembered labels before a new thumb and the numbers after it; parity unaffected. Closes PSY-101-06 and PSY-101-08.

## Confidence

**Medium-high for code-reading claims; high for the executed probes and focused suites.** I read the current worktree at HEAD rather than the Wave-99 synthesis and re-derived every number with the tsx probes instead of trusting the report. The limit is that this was a read-only pass: no browser was driven.

**Unverified**

- No browser / E2E run: the keyboard flow (heading focus, Tab wrap, Escape to the Verdict chip, chip reopen, gate lock) is read from `CombatArena3D.tsx:5375-5467`, `:5672-5681`, `:7705-7723`, `:8047-8060` and `docs/gameplay-complete-guide.md:409`, not observed live.
- No screen-reader test of aria-labelledby / aria-modal or the new focus order (heading is tabindex −1; the first Tab stop is the close button).
- No full `npm test`, `npm run lint`, `npm run test:parity` or build — only the three focused suites named above (3 files, 48 cases, 0 fail).
- No playthrough of a real save through the Wave-99 auto-open gate and Wave-100 keyboard fix; the receipt showing chosen payout numbers to a sighted player was judged from `:7988-8039` (data attributes only), not observed in a browser.
- `consumeSubstance` was not executed end-to-end; its preview reading the void follows from `viceEngine.ts:505-511` and the synthetic diff probe, not a live dose.
- Did not verify `arenaVerdictHistory` migration on a legacy save, nor patron-request resolution timing (`stagedPatronAsk` read only).
- No `wave:check --wave 101` run: peer reports were still landing (seat 04 existed; the rest had not).

Read-only review: only file written is this report; no app, test or git changes. Probe scripts live in `/tmp` only.
