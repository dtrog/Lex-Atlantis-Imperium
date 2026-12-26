# Psychologist + Player Personas Review

*Seat 03 · Wave 216 elicitation review (review only) · owner `player-psychology`*

## Verdict

**Conditional pass — grade B−.** Criminal, sadistic and Machiavellian players have real, legible agency here, but the dark-triad payoff is still a resource ledger rather than a psychology: the inner cost does not land, and the one line that could make it land does not name the deed.

- **Agency — yes.** Ten interrogation techniques with distinct `ethicalCost`, `infoYield`, `deterrence` and office gates (`src/game/tortureEngine.ts:36-47`), bloodlust-priced Mädchen operations (`src/game/madchenOperations.ts:440`), the keeper → outburst → rampage ladder, Zersetzung through office and Junge, culls, slavery and the Debitum Cruentum. The player picks the instrument, reads a readiness line and watches numbers move.
- **Payoff — conditional.** Bloodlust is not a pure reward: an execution spends it (`src/game/madchenExecutions.ts:239`), a funded full-time keeper drains 10 per cycle, and a Berserk girl can still outburst and then rampage (`src/game/madchenRampage.ts:155-198`). But the sentence that described the act is overwritten the moment the deed is recorded (`src/game/deedsEngine.ts:57`), and the cycle digest — the one screen every player reads — has no atrocity, rampage or trauma note at all (`src/components/CycleLedgerDigest.tsx:81-148`).
- **Inner cost — no.** No player-side trauma, conscience, guilt, stress or shame field exists. The only `trauma` in the tree is an asylum diagnosis given to Zersetzung victims (`src/game/zersetzungResolver.ts:643`, `:674`). `ethicalScore` is a public reputation stat, not a conscience: `src/game/tortureEngine.ts:142-148` moves a number and a briefing that the next call replaces.
- **The consistency gap that stings.** At Berserk (bloodlust ≥ 95) with a funded quality-3 keeper, `madchenKeeperFailing` returns false, so the familicide gate refuses with “keeper still holds her” (`src/game/madchenOperations.ts:638`), while `runMadchenKeeperStep` still fires the authority outburst: +12 heat, −6 dominance (probe below; `src/game/madchenKeeper.ts:572-576`). The player pays 26 DA for a protection the same tick proves is not holding.
- **Asceticism is not a counterweight.** It is an optional 30 DA → 8 Auctoritas side-economy paying 25–50 DA every third cycle (`src/game/asceticEngine.ts:31-53`, `:178-180`). Auctoritas has no consumer beyond its own stipend and the vows have no coupling to cruelty: a torturer can keep the Vow of the Empty Cup in the same cycle.
- **Doctrine frame.** Canon §8.6 “Law of Ethical Debt” treats an ethical balance as formal guilt and shame that compounds (`doctrine/theory-codex/doctrine-prompt.json:553-556`). The working tree models the debt as an anonymous, one-shot reprisal line — no named debtor, no compounding, no shame that follows the player.

## Evidence inspected

### Read first

- `.agents/skills/lex-gamedev-team/SKILL.md`; `docs/gamedev-team/REPORT_TEMPLATE.md`.
- `docs/gamedev-team/wave-206/03-player-psychology-personas.md` (PSY-206-01…04); `docs/gamedev-team/wave-206/00-synthesis.md`; `docs/gamedev-team/wave-215/00-synthesis.md`; `docs/gamedev-team/README.md:188-197` (rows 206–215); `docs/gamedev-team/LEARNINGS.md:1250-1373`.
- Canon: `doctrine/theory-codex/doctrine-prompt.json:553-556` (read this wave); the Wave-206 doctrine reads (§U.8, §2.10) are taken as given.

### Closure ledger — what 207–215 actually changed (working tree `5c90f73`)

| Item | Read this wave |
| :--- | :--- |
| PSY-206-01 severed bond invisible | Closed 207–210: consort/citizen/heir/guard archives (`src/game/jungenEngine.ts:1237-1261`), digest notes `:1380-1390` wired at `src/components/CycleLedgerDigest.tsx:135`. |
| PSY-206-02 bloodlust pure reward | Withdrawn as written: keeper, outburst, rampage and bloodlust spend already exist (`src/game/madchenKeeper.ts:516-597`, `src/game/madchenRampage.ts:155-198`, `src/game/madchenExecutions.ts:239`). The residual is that the cost is numeric only (PSY-216-02/04). |
| PSY-206-03 anonymous Debitum | Still open — PSY-216-01. |
| PSY-206-04 no player trauma state | Still open — PSY-216-02. |
| Waves 211–215 | Zersetzung shared cap and proofs only; no trauma, asceticism, keeper or atrocity change touches this seat's findings. |

### Source read (current working tree)

- `src/game/atrocityDebt.ts:1-111` (`label` stored `:43`; settlement `:53-111`; generic lines `:72`, `:82`, `:86`, `:90`, `:94`, `:98`; only `purge` touches a relationship, `spouseState.grievance` `:76-81`); `src/game/tortureEngine.ts:116-161` (deposit label `:151`, deed `:153`, briefing `:148`); `:61-87` (roster).
- `src/game/strategyEngine.ts:4754-4767` (reprisals appended to `markusBriefing` only); `src/components/RiteOfConsequence.tsx:128-139` (debt line drops `label`); `src/App.tsx:1065-1066`, `:1071-1081` (generic toast/preflight).
- `src/components/CycleLedgerDigest.tsx:22-63` (`CycleSnapshot` has no debt), `:81-148` (notes list; no debt, rampage or trauma).
- `src/game/madchenKeeper.ts:32-58`, `:242-285` (`madchenKeeperFailing` `:271-282`, early return `:280`), `:288-308`, `:516-597` (drain `:556-565`, local failing `:572-576`, briefing only `:589-594`); `src/game/madchenKeeper.test.ts:178-199`.
- `src/game/madchenOperations.ts:303-355` (hunger +6–12/cycle), `:440` (bloodlust spend), `:617-656` (familicide gate, refusal line `:639`); `src/game/madchenExecutions.ts:44-72`, `:171-260`; `src/game/madchenRampage.ts:31-37`, `:74-77`, `:115-202` (`stepMadchenRampage` drops the report `:201-202`); `src/game/strategyEngine.ts:4839` (step order).
- `src/game/deedsEngine.ts:37-58` (briefing overwritten `:57`); `src/game/deedCinematic.ts:56-149`; `src/components/DeedCinematic3D.tsx:481-486` (the only victim wording is a 10px `note` line).
- `src/game/asceticEngine.ts:1-200` (`OBSERVANCES` `:31-53`, `asceticStipend` `:178-180`); `grep asceticAuctoritas(` → consumers only display (`src/components/HouseholdHubPanel.tsx:508`, `src/components/CodexView.tsx:1123`, `src/components/RiteOfConsequence.tsx:92`) and save normalisation.

### Commands run

- `grep -rn 'trauma' src` → 7 hits: two production strings at `src/game/zersetzungResolver.ts:643`, `:674` (`'Zersetzung trauma'`), a comment at `src/game/jungeTargetOps.ts:454`, four test hits. No player trauma field.
- `grep 'stress|mentalHealth|sanity|nightmare|insomnia|haunt' src/game` → 8 non-test hits, none a state field (prose only).
- `grep 'spouseState|affinity|grievance|relation' src/game/tortureEngine.ts` → 0 matches.
- `./node_modules/.bin/tsx /tmp/wave216-psy-probe.ts` → keeper contradiction (stdout below).
- `./node_modules/.bin/tsx /tmp/wave216-psy-probe-debt.ts` → stored label vs reprisal (stdout below).
- **Not run by this seat:** `npm test`, `npx tsc --noEmit`, browser E2E and the fleet manifest. Peer seat 01 reports 318/318 pass, tsc exit 0 and fleet 3/3 at this HEAD; that is taken as reported, not re-run.

### Probe transcripts (verbatim, HEAD `5c90f73`)

`/tmp/wave216-psy-probe.ts` — girl bloodlust 97, notoriety 0, keeper `{staffed:true, quality:3}`, 1000 DA, bastard target present:

```text
bloodlust 97
keeperFailing false
familicideReadiness ok false | reason Sexta Vex's keeper still holds her — no family execution while the post holds.
keeperStep costs [{"heirId":"heir_blade","cost":26}] drains [] outbursts 1
after bloodlust 97 heat 12
outburst line Sexta Vex publicly harasses Warden Marlowe Ashby, Regulator of Terra Australis Containment Authority — heat +12, dominance -6.
```

`/tmp/wave216-psy-probe-debt.ts` — deposit `torture` severity 40, label `Interrogated Marcus with The Wheel.`, then cycle = `dueCycle`:

```text
label stored: "Interrogated Marcus with The Wheel."
reprisals: ["A torture debt came due: the families remember."]
label appears in reprisal: false
```

### Tests read

- `src/game/madchenKeeper.test.ts:178-199` — a quality-4 keeper at bloodlust 97 still permits one outburst; this is the behaviour the gate predicate contradicts.
- `src/game/madchenOperations.test.ts:740-793` — a quality-3 keeper at bloodlust 95 closes the familicide gate (the “keeper still holds her” path), so both sides are pinned by tests.
- `src/game/atrocityDebt.test.ts:26-43`, `:66-92` — settlement asserts the generic reprisal text only; no assertion names the label.

### What I checked and did not find

- **No kin-aware interrogation.** `tortureDungeonRoster` offers heirs, the consort, officials, slaves and pets (`src/game/tortureEngine.ts:61-87`), yet `tortureEngine.ts` has no `spouseState`, `affinity`, `grievance` or `relation` reference (grep: 0 matches): the act is processed exactly like any other prisoner's.
- **No player-side aftermath field.** `grep -rn 'trauma' src` returns `src/game/zersetzungResolver.ts:643` and `:674` (victim diagnosis), `src/game/jungeTargetOps.ts:454` (comment) and four test hits only. The same search for `guilt`, `remorse`, `conscience`, `sanity`, `nightmare`, `insomnia` finds prose, not state.
- **No compounding ethical debt.** Doctrine §8.6 describes a balance that goes negative and grows (`doctrine/theory-codex/doctrine-prompt.json:553-556`); no `ethicaInDebito` or equivalent field is present in `src/game/types.ts`, and `atrocityDebt.ts` settles once and is removed from the list.
- **No debt, rampage or vow in the digest.** `grep -n 'atrocity|rampage|ascetic' src/components/CycleLedgerDigest.tsx` returns 0 matches; the notes list closes after the Jungen seizure notes (`:133-137`). `CycleSnapshot` (`:22-34`) also has no debt or vow field for a delta row.
- **No Auctoritas consumer beyond asceticism.** `grep 'asceticAuctoritas('` reaches only `src/game/asceticEngine.ts` logic plus display sites (`src/components/HouseholdHubPanel.tsx:508`, `src/components/CodexView.tsx:1123`, `src/components/RiteOfConsequence.tsx:92`) and save normalisation in `src/game/saveSystem.ts`.
- **Vow voiding is one-way.** `voidEmptyCupOnDose` is imported by `src/game/viceEngine.ts:14` and `src/game/spectacleInterventions.ts:36` only; no interrogation or execution path calls it.
- **Tests only pin the generic text.** `src/game/atrocityDebt.test.ts:66-92` asserts the anonymous reprisal line; no digest test reads a debt, no rampage digest test exists, and no test runs `madchenKeeperFailing` and `runMadchenKeeperStep` on the same state.

## What is strong (keep)

- The interrogation ladder gives sadistic players real choice: 10 techniques differ in cost, yield, deterrence and office (`src/game/tortureEngine.ts:36-47`), and coercive picks halve the intel and plant a deferred debt (`:133-153`). That is genuine agency.
- Bloodlust has a real economy: operations spend it (`src/game/madchenOperations.ts:440`), hunger adds 6–12 per cycle (`:338-355`), and the keeper is a pricey brake (`src/game/madchenKeeper.ts:43`).
- The keeper → outburst → rampage ladder gives consequence without randomness (`src/game/madchenRampage.ts:155-198`, seeded `hashUnit`), including named victims and `consumeSentient`.
- Mädchen readiness lines are copied honestly into the refusal (“not Berserk — bloodlust 94/100 must reach 95”). The agency is legible at the point of choice.
- Wave 207–210's Mirror archive is a real improvement; Wave 206's first finding is properly closed.

### Persona read

- **Sadist in the interrogation room.** The strongest agency in this seat's slice: ten techniques with legible cost, yield and deterrence trade-offs and a real coercive penalty. What is missing is the morning after — no victim name on the bill (PSY-216-01) and no relationship feedback (`src/game/tortureEngine.ts:61-87`).
- **Sadist on the Mädchen path.** Bloodlust is a real economy: spend on operations, hunger every cycle, keeper as brake, rampage as explosion. The keeper contradiction at 95+ (PSY-216-03) is the one place where the fiction and the arithmetic disagree.
- **Machiavellian.** Zersetzung, culls, purges, slavery and propaganda all post a price and defer it. The debt pays out in `oppositionPower` and `imperialSuspicion` (e.g. `src/game/atrocityDebt.ts:69-73`), so the state feels it; the player only ever reads “the families remember”, so the actor does not.
- **Ascetic shadow.** A vow loop that never touches the dark path cannot reassure the player who wants a clean conscience after a purge (PSY-216-05); it is a separate optimisation, not a counterweight.
- **Net:** the personas have verbs, costs and readiness gates — agency is there. What is thin is the feedback that turns a cost into a feeling: named, personal and legible after the fact.

## Findings

| ID | Severity | Evidence (file:line or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PSY-216-01 | P2 | `src/game/atrocityDebt.ts:43`, `:69-99`; label planted at `src/game/tortureEngine.ts:151`; dropped at `src/components/RiteOfConsequence.tsx:137`; `src/App.tsx:1066`, `:1077`; debt probe stdout | The stored `label` (`Interrogated Marcus with The Wheel.`) is read nowhere: settlement answers “A torture debt came due: the families remember.” (`:72`); the Rite shows kind/severity/dueCycle only; the toast and preflight are generic; the digest never mentions the debt. The player cannot connect the price to the act — the dark-triad cost is anonymous. | Interpolate `entry.label` into the settlement reprisal (fallback to today's line when blank); carry the reprisal into the digest notes; show the label in the Rite debt line. This is W2-PSY-216-01. |
| PSY-216-02 | P2 | `grep -rn trauma src` → only `src/game/zersetzungResolver.ts:643`, `:674`; `src/game/tortureEngine.ts:142-148` changes `ethicalScore`/alignment; no stress, guilt or conscience field found | After a coercive interrogation the visible change is a number and a one-line briefing that `recordDeed` replaces (`src/game/deedsEngine.ts:57`); there is no after-effect on the player. The “inner cost” cannot land because nothing owns it. Wave 206's PSY-206-04 is unchanged by 207–215. | At minimum surface the ethical/dread movement as a named digest note; beyond that, a small aftermath state (a haunted or hardened flag) is a design decision. Keep the Wave-2 task one concrete change. |
| PSY-216-03 | P2 | `src/game/madchenKeeper.ts:280` (quality ≥3 never fails) vs `:556`, `:572-576` (bloodlust ≥95 always fails, no drain); `src/game/madchenOperations.ts:638-639`; probe stdout; `src/game/madchenKeeper.test.ts:178-199` | At Berserk 97 with a funded quality-3 keeper: `madchenKeeperFailing` false; the familicide readiness refuses with “keeper still holds her”; the same cycle still pays 26 DA, drains nothing and fires an authority outburst (+12 heat, −6 dominance). Contradictory promises; the player is paying for a brake the game then ignores. | Pick one contract. Simplest: make `madchenKeeperFailing` true at bloodlust ≥95 (mirror the step) and update the Wave-103 expectations and refusal copy; or let a funded full-time keeper suppress the Berserk outburst and keep the gate. Add one cross-file assertion both ways. |
| PSY-216-04 | P2 | `src/game/madchenRampage.ts:155-198`, `:201-202`; `src/game/strategyEngine.ts:4839`; `src/components/CycleLedgerDigest.tsx:81-148`; victim wording only at `src/game/madchenRampage.ts:74-77` → `src/components/DeedCinematic3D.tsx:481-486` | A Fourth-Blood rampage (≥90 bloodlust, 3 blood rites) kills a named consort, heir or sibling, adds +6 suspicion and +5 heat per victim and +8 fear, then `stepMadchenRampage` returns only state. `buildCycleDigest` has no note; the only naming is a 10px `CYCLE n ·` line under a generic brand title. Repro: put an enrolled, ungraduated girl at 90 bloodlust with three blood rites and advance — read the digest. | Return the rampage records from the step (`src/game/strategyEngine.ts:4839` discards them), add one digest note naming the heir and the victims, and put the note in the main cinematic copy, not only the footer. |
| PSY-216-05 | P2 | `src/game/asceticEngine.ts:31-53`, `:178-180`; `grep asceticAuctoritas(` consumers = display only (`src/components/HouseholdHubPanel.tsx:508`, `src/components/CodexView.tsx:1123`, `src/components/RiteOfConsequence.tsx:92`) | Asceticism is an opt-in side income (30 DA → 8 Auctoritas; stipend 25 + floor(Auctoritas/5), cap 50, every third cycle) with no consumer beyond the stipend and no coupling to the dark path: keep the Vow of the Empty Cup, then interrogate coercively in the same cycle; the vow still pays. It never reads as a counterweight or an inner cost. | Either give the vow economy one dark-path interaction (for example a coercive interrogation in the same cycle voids the active vow, reusing `voidEmptyCupOnDose`'s rollback shape) or stop presenting asceticism as a cost of the dark path. |

### Missing tests, highest value first

- **PSY-216-01:** no test asserts the settlement string contains `label`; `src/game/atrocityDebt.test.ts:66-92` only checks the generic text. No digest test reads a debt.
- **PSY-216-03:** no test calls `madchenKeeperFailing` and `runMadchenKeeperStep` on the same bloodlust ≥95, quality ≥3 state; `src/game/madchenKeeper.test.ts:178-199` and `src/game/madchenOperations.test.ts:747-755` pin opposite readings.
- **PSY-216-04:** no digest test covers a rampage; the rampage tests stop at the state.
- **PSY-216-05:** no test couples an ascetic vow to a coercive act in the same cycle.

### Severity rationale

- All five findings are P2: the dark path is fully playable; no crash, no data loss, no exploit — these are legibility and coherence defects.
- PSY-216-03 is the closest to P1: a player pays 26 DA for a keeper who is then contradicted in the same cycle, and two tests pin opposite readings.
- PSY-216-01 is the highest-value P2: one stored string exists already and is simply never shown; fixing it lifts every coercive act.

### What would move the grade

- PSY-216-01 fixed: B− → B. The Debitum becomes a named consequence and the Wave-2 task is small and testable.
- PSY-216-03 fixed too: B → B+. The keeper economy stops contradicting itself.
- PSY-216-02 and -04 addressed: the seat would ask for a follow-up wave; the inner-cost question cannot be closed by copy alone.

## Wave-2 task

### W2-PSY-216-01 — Name the deed when the Debitum Cruentum comes due

- **Goal:** when a Debitum Cruentum settles, the reprisal names the recorded act and victim from its stored `label` instead of “the families remember”, and the same sentence is a note in the cycle digest — so the dark-triad player can connect the price to the act.
- **Files:** `src/game/atrocityDebt.ts`, `src/game/strategyEngine.ts`, `src/components/CycleLedgerDigest.tsx`, `src/components/RiteOfConsequence.tsx`, `src/App.tsx`, `src/game/atrocityDebt.test.ts`, and a new focused digest test file under `src/game/`.
- **Acceptance:** a coercive interrogation (`Interrogated <prisoner> with <technique>.`) reaching `dueCycle` settles to a reprisal containing that exact sentence; `buildCycleDigest(captureCycleSnapshot(before), after).notes` contains it; an empty or whitespace `label` falls back to today's line with no `undefined` and no doubled punctuation; `RiteOfConsequence` shows the label; `./node_modules/.bin/tsx --test src/game/atrocityDebt.test.ts <new test>` passes and `npm run lint` is clean.
- **Out of scope:** new debt kinds; rebalancing severity, suspicion or opposition; a new trauma state; the keeper contradiction (PSY-216-03); the rampage digest note (PSY-216-04); asceticism (PSY-216-05); Jungen seizure or Zersetzung paths.
- **Runner-up / next:** W2-PSY-216-02 — “Make the keeper gate and the keeper step agree at Berserk”: add the bloodlust ≥95 clause to `madchenKeeperFailing` (or let a funded full-time keeper suppress), update the pinning tests, and assert one shared state yields one verdict.

## Confidence

- **High for PSY-216-01:** `label` is written at `atrocityDebt.ts:43` and never read in `:53-111`; the debt probe reproduces the generic reprisal; the digest has no debt note in `buildCycleDigest`.
- **Medium for PSY-216-02:** the absence was established by grep, which cannot prove no indirect inner state exists (alignment and ethicalScore are reputation/alignment, not an aftermath state).
- **High for PSY-216-03:** the tsx probe shows `keeperFailing false` and one outburst in the same state, with `drains []`; both readings are also pinned by tests.
- **Medium-high for PSY-216-04:** read at code and data level; the rendered 10px line was not screenshotted.
- **Low-medium for PSY-216-05:** the decoupling is a grep-backed design observation, not a crash; the fix is a judgement call.
- **Unverified:** no browser, screenshot, `npm test`, `tsc` or fleet run was executed by this seat (peer 01's 318/318, exit 0, 3/3 are taken as reported); the digest was not rendered in a browser; doctrine beyond §8.6 was not re-read; the two probe scripts live only under `/tmp`.
- **Read-only footer:** Only file written is this report; no app/tests/git changes.
