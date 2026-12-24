# Wave 97 — 03 psychologist: does the thumb's memory pull the player back?

**Seat:** Player psychologist (motivation, compulsion, pacing, agency) · Wave 97 · read-only review
**Tree:** HEAD `a53b784` + uncommitted Waves 94–96 (Wave 96 = "The Thumb Remembers", W2-PSY-91A)

## Verdict

**NEEDS REVISION — the ladder is fair, the mercy chant is a trap, and the mob's memory arrives one beat too late.**

**Satiety ladder: a fair diminishing return while the thumb matches the chant.**

- Obeyed totals are humiliate `22 → 16 → 12 → 10 → 10 → 10`, slay `20 → 16 → 12 → 10 → 10 → 10`
  (probe B, `/tmp/psy97-probe2.ts`; ladder `verdictMemory.ts:44-48`), never negative, floor `+10` net.
- Seven humiliate-obeying bouts in a row keep paying `+10` net with no cap loss
  (probe F: favour `22,16,12,10,10,10,10`, applied identical).
- Every price is printed on the button before the click and re-proved on the receipt; a disclosed price is not a punishment. The cut lands on the second repeat (raw satiety `16 → 10`, −38%; obeyed `22 → 16`, −27%).
- …but the ladder only bites for the player who does *not* obey the chant: at humiliate the obeyed chant and a fresh defied slay tie at the floor (`10 = 10`, probe D); at slay streak 3 a fresh, defied humiliate pays `12` against obeyed slay's `10` (`chant slay | obey slay 4 6 10 | defy humiliate 16 -4 12`).
- That is RT-97-02's alternation bypass seen from the felt side; I do not re-file it.

**Mercy chant — the one chant that asks for mercy — is the worst-paying thumb on the board.**

- Crowd `{fervor:55, boredom:0, bloodlust:28}` → chant `spare`; the three prices are spare `−4`
  (satiety `−10` + 6 "obeyed"), slay `+10`, humiliate `+12`:
  `P1 2 hits(8) + 2 defeats | crowd {"fervor":55,"boredom":0,"bloodlust":28} | chant=spare | spare: satiety -10 chant +6 => favour -4 | slay: satiety 14 chant -4 => favour 10 | humiliate: satiety 16 chant -4 => favour 12` (probe P1).
- On the one-enemy `child_ludus` card that state is reached with five clean hits of 10 damage and the kill (`hits=5 {"fervor":57,...} chant=spare`, probe I) and in 10 of 45 swept bout patterns (`tally of 45 patterns ... {"humiliate":35,"spare":10} of 45`, probe J).
- The banner at `CombatArena3D.tsx:7518` promises "obey the pre-thumb chant for +6 favour; ignore it and pay −4",
  the tooltip at `:7537` says "plus +6 when the tiers chant for mercy", and the receipt then reads
  `favour −4 = satiety −10 (streak 0) + 6 chant obeyed (“they would see mercy”)` (`:7630-7640`).
- A player who does as asked watches the meter fall.

**Anticipation: none. Pressure: only the imperative wording.**

- The chant and the three thumbs live in the same render block, gated on `combat.phase === 'victory' && onSpectacleVerdict` (`CombatArena3D.tsx:7506-7522`); a grep for the chant text finds no earlier cue.
- PSY-91-06 / W2-PSY-91A asked for a want the player can read and second-guess; it is readable only at the instant of choice.
- The HUD does expose the crowd's counters (`data-boredom`, `data-bloodlust`, `:7054-7066`), so the chant is in principle computable during the fight — but nothing in the bout says "the tiers are turning", and there is no clock in the block; "ignore it and pay −4" is the only pressure.

**Receipts and numbers do build a felt causal link.**

- The button chip (`favour +22 · satiety +16 · chant +6`), the `applied … — the meter holds 0–100` disclosure (`:7638-7640`) and the counter line `Crowd favour 40 → 62 · boredom 89 → 83 · bloodlust 15 → 13` (`:7643-7647`) are the strongest agency device in the wave: the player can check the machine.
- Two things weaken it: the word `streak 0` on the very first thumb (it counts prior repeats, `verdictMemory.ts:128-139`,
  and nothing shows what the mob remembers — `arenaVerdictHistory` is read only by the two preview memos, `:1764,1771`),
  and the fact that the most legible receipt in the game is the one that proves obedience cost you money.

**Moral and strategic loading: loaded on the buttons, flattened by the prices.**

- The buttons carry real weights (spare `+4 ethics · −2 dominance · −4 suspicion`, `:7543-7544`; slay `−6 ethics · +3 tyranny`, `:7573`; humiliate "rivals −2 atk / −1 arm" on the next card and no advertised ethics price, `:7594,7599`).
- The price list makes the jest the safe, lucrative obey when the crowd chants jest (`22` vs `10` vs `−14`), makes blood a real ethics-for-favour trade (`20` vs `12`), and makes the good thumb the worst choice exactly when the crowd names it.
- The best dilemma in the system is visible and honest: the Mädchen Second Blood ledger needs one slay and one humiliation
  (`madchenBloodRites.ts`; the next-rite line prints `Fatalities · slay verdicts 0/1 · Humiliations · mock verdicts 5/1 ✓`),
  so a player who obeys the jest chant is told exactly what is missing while the crowd never asks for it (probe K).
  Today the game then asks for mercy and fines them for giving it (bo6, below).

**Mädchen first blood: the seal is honest, the enrolment gate is not.**

- Victory seals First Blood for every verdict including spare (probe L: spared → `firstBloodSealedNow=true`, ladder `0→1`, bloodlust `0→22`; probe K: `humiliate` seals bo1). No invisible gate on the rite itself, and the shortfall is spelled out (`feedShortfall` "Feed the ledger — N wins to go", `MadchenOperationsPanel.tsx:216-238`).
- The invisible gate is one screen earlier: the "Atlantis Mädchen" enrol button renders only when `hasMadchenPotential(heir).potential` is true (`PolityView.tsx:4707`),
  and no component ever renders the engine's refusal reason (`madchenEngine.ts:30,34`; grep: only `.potential` is consumed).
- A daughter with MGT+AGI+RES `< 14` has no button, no reason, and the Ludi card still says "enrol a daughter".

**What would make "one more bout" likely:**

1. A crowd want that is visible while the bout is still undecided, so the thumb is a read rather than a reveal.
2. A remembered ledger the player can point at ("the mob remembers: jest ×3") so the streak is a possession they are reluctant to break rather than an unexplained `0`.
3. A mercy chant that pays, so the next bout's moral choice is a real trade instead of a fine.
- What does *not* pull: `repeat X sates from here` is a stopping cue. The one thing that currently pulls is the unfinished checklist on the next rite.

**First change: W2-PSY-97A — a mercy chant that pays.**

## Evidence inspected

- `src/game/verdictMemory.ts:26-75, 110-225` (read in full, 225 lines): chant thresholds/order `:119-124`, `verdictSatietyStreak` `:128-139` (spare always 0), ladder `:44-48`, `verdictPayout` `:167-225` (`chantMatched`/`chantFavour`/`favour = satiety + chantFavour`, `:173-175`).
- `src/game/verdictMemory.test.ts:184, 258-284, 442-444, 519-520` — `:280` pins `verdictPayout('spare', { crowd: calm }).favour === -10 + 6, 'mercy obeyed: −4'`.
- `src/components/CombatArena3D.tsx:630-647, 7506-7651`: banner `:7508-7521`; spare button + title `:7526-7554` (title `:7537`); slay `:7556-7582`; humiliate `:7583-7608`; receipt `:7612-7651`; HUD meters `:7054-7066`.
- `src/game/spectacleGrade.ts:187, 225` and `src/game/crowdMoodEngine.ts:116-149, 293-305`: the only routes by which the verdict reaches the persistent favour (via `peakFervor` → grade → band `−6,−2,4,8,12`), read to check whether the receipt is the whole story.
- `src/components/PolityView.tsx:4619` (heir stat line: MGT/AGI/INT/CHA/CUN/RES — no "grit"), `:4707-4716` (enrol button only when potential), `:6238-6330` (Ludi card, `arena-bout-unterkind` `:6305`, disabled text `:6330`, title `:6311`).
- `src/game/madchenEngine.ts:12-37, 63-70`; `src/game/madchenBloodRites.ts` (ledger; rites 1st `{0,0,0}`, 2nd `{30,1,1}`, 3rd `{45,2,2}`, 4th `{60,3,3}`; `recordMadchenBloodRiteBout` counts only the verdict given); `src/game/madchenOperations.ts:102-138` (`recordMadchenArenaVictory`, first-blood gain 0→22); `src/game/strategyEngine.ts:3911-3921` (`firstBloodEligible`), `:4708-4825` (`firstBloodAftermath`, verdict lines `:4755-4764`); `src/game/madchenYardStory.ts:96-104, 139, 168-176`.
- `src/components/MadchenOperationsPanel.tsx` (inline refusal reason + `feedShortfall`); `src/components/BattleSummary.tsx:88-165` (aftermath block: verdict, seal, heir XP, ladder, next rite, continue hint).
- `docs/arena-humiliation-verdict.md:16-20`; `docs/arena-breeding-gambling.md:274`; `tests/e2e/arena-humiliation.mjs:83-143, 168-179, 346-348, 507, 540-577` (bout 5 expects `satiety −10` for the spare at `:565-566`).
- Prior waves: `docs/gamedev-team/wave-91/03-player-psychology-personas.md` (PSY-91-04 → W2-PSY-91A; PSY-91-06: the player is never told what the mob wants from the thumb), `wave-92/02-madchen-ops.md` (fixed the disabled-operation reasons; does not mention the enrol predicate), `wave-95/00-synthesis.md`, `wave-96/02-test-parity-gate.md`, and today's `wave-97/01-historian.md`, `02-red-team.md` (RT-97-01/02/04/05), `04-machiavellian.md` — none of them files PSY-97-01 or PSY-97-05.
- Probes (mine, outside the repo, run from the repo root): `./node_modules/.bin/tsx /tmp/psy97-probe.ts` and `./node_modules/.bin/tsx /tmp/psy97-probe2.ts`. They build a fresh campaign + one female heir with grit 18, a `child_ludus` / `unterkind_practice` spectator bout (`createCombatEncounter` with `spectatorBout` exactly as `App.tsx:1340-1440` does), feed bout events, then call `deriveCrowd` → `verdictPayout` → `spectacleVerdict` → `buildCombatOutcome` → `applyCombatOutcome`. Sections cited: P1/P5 (crowd → chant → three payouts), B (ladder by prior streak), D–H (multi-bout loops through settlement), I/J (single-enemy win sweep), K/L (Mädchen first-blood path, `resolveFirstBloodLaunch`, verdicts incl. spare).
- Greps: `grep -n "boredom\|bloodlust" src/components/CombatArena3D.tsx`; `grep -rn "hasMadchenPotential" src` (7 non-test hits, none reads `.reason`); `grep -rn "arenaVerdictHistory" src/components` (only `:1764,1771`); `grep -n "Grit" src/components/*.tsx` (0 hits — grit is never labelled on an heir card).

## Findings

| ID | Sev | Evidence file:line/command | Impact | Recommended fix |
| --- | --- | --- | --- | --- |
| PSY-97-01 | **P1** | `verdictMemory.ts:44-48, 132, 173-175`; `CombatArena3D.tsx:7518, 7537, 7630-7640`; `tsx /tmp/psy97-probe.ts` P1; `tsx /tmp/psy97-probe2.ts` B, I, J | The mercy chant is a trap: obeying it pays `−4` (satiety `−10` + `6` "obeyed") and lowers the meter, while defying it pays `+12` (humiliate) or `+10` (slay). Reached by ≥5 clean hits + the kill on the one-enemy card; 10/45 swept patterns. Receipt: `favour −4 = satiety −10 (streak 0) + 6 chant obeyed (“they would see mercy”)`. | When `chant === 'spare'`, lift the spared thumb's satiety from `−10` to `+8` (`favour +14`, top of the board: `14 > 12 > 10`); keep `−10` for every un-chanted spare. It stays flat across repeats (spare has no ladder); the brake is the ledger, since a spare advances neither rite counter. Update pinned test `verdictMemory.test.ts:280` and the spare tooltip `:7537`. |
| PSY-97-02 | P2 | `CombatArena3D.tsx:7506-7522` (banner and buttons in one block, `phase === 'victory'`); grep for chant text → no earlier cue; HUD `:7054-7066` | The "pre-thumb" chant has no lead time: it appears with the thumbs, after the fight. No anticipation is built during the bout; "pressure" is only the words "obey … or pay −4" (there is no clock in the block). PSY-91-06 asked for a want the player can read and second-guess; today it is a reveal. | Surface the warning one beat earlier (victory beat, before the thumbs open) and, during the bout, show the live prediction from the current crowd snapshot (`verdictChant(crowd, demand)`) on the crowd meter ("the tiers are warming to mercy"); the pure function already exists. |
| PSY-97-03 | P2 | `CombatArena3D.tsx:7631-7632, 7646-7647`; `verdictMemory.ts:128-139`; probe B (`streak 0` on a first humiliate); `grep -rn arenaVerdictHistory src/components` → `:1764,1771` only | `streak 0` on the first thumb reads as "not counted" because it reports *prior* repeats, and the remembered history is never shown — the player is told "the mob remembers" but cannot see what. `repeat X sates from here` is a stopping cue, not a pull to go again. | Put the ledger on the receipt/verdict sheet ("the mob remembers: jest ×3 — a 4th still pays +4; a fresh slay would pay +14") and label the counter from the player's side ("0 repeats before this one · next repeat pays +10"). |
| PSY-97-04 | P2 | probe K bo1–bo6 (`tsx /tmp/psy97-probe2.ts`); `madchenBloodRites.ts` rite 2 `{30,1,1}`; `strategyEngine.ts:3911-3914`; `BattleSummary.tsx:88-165` | Mädchen route, no invisible gating on the rite: all three verdicts seal First Blood (probe L spare → `firstBloodSealedNow=true`), the seal shows in the aftermath, and the next-rite line names exact deficits. But obeying the crowd's jest chant five times leaves `Fatalities · slay verdicts 0/1` while `Humiliations 5/1 ✓`; at bo6 the crowd flips to mercy and the obedient spare costs `−4` and seals nothing (`ladder 1→1`). The visible slay requirement is good tension; the mercy inversion turns it into a fine on the moral thumb. | Keep the 1-slay requirement (it is the sharpest strategic hook in the system). Fix via PSY-97-01; then the mercy bout is a real trade: spare `+14` now, or slay for the ledger. Optionally add the stake to the next-rite line ("the tiers would see mercy — a slay here defies them, −4"). |
| PSY-97-05 | **P1** | `madchenEngine.ts:28-36` (reasons) vs `PolityView.tsx:4707` (button only if potential); grep `hasMadchenPotential` → `.reason` never rendered; `PolityView.tsx:6330, 4619`; `madchenYardStory.ts:174` via `ImperiumWorld3DView.tsx:1153` | Invisible gate / learned helplessness: a player whose only daughter has MGT+AGI+RES `< 14` (or whose heirs are all sons) sees no "Atlantis Mädchen" button on the heir card, while the Ludi card says "Fighter: none — enrol a daughter in the Atlantis Mädchen". The engine's refusal reasons are dead strings. Nothing on the heir card defines "grit"; only the 3D yard's stats line mentions "Grit standard: 14". The First Blood feature reads as broken. | Render the engine reason for every non-enrolled heir: a disabled chip "Atlantis Mädchen · her grit (11) is beneath 14 — MGT+AGI+RES" (or "girls only"); define grit on the yard line ("Grit 14 = MGT + AGI + RES"); when no heir qualifies, the Ludi card says so instead of "enrol a daughter". Same class as PSY-91-03, new predicate. |
| PSY-97-06 | P2 | `CombatArena3D.tsx:7518, 7633-7636`; `verdictMemory.ts:174` | The frame "obey / ignore … pay" turns a read into a command with a fine, and the receipt's "chant obeyed (+6)" reads as a reward even when the line totals `−4`. This is the wording that makes the mercy case feel like a bait-and-switch. | Speak as the tiers, not as a tariff: "The tiers chant “…”. They remember a thumb that matches (+6); they remember one that does not (−4)." When the total is negative, add the consequence in words ("the tiers do not thank mercy"). Mostly dissolved by PSY-97-01. |

### PSY-97-01 — detail (P1, the mercy chant pays less than defying it)

```
$ ./node_modules/.bin/tsx /tmp/psy97-probe.ts | sed -n 7p
P1 2 hits(8) + 2 defeats | crowd {"fervor":55,"boredom":0,"bloodlust":28} | chant=spare | spare: satiety -10 chant +6 => favour -4 | slay: satiety 14 chant -4 => favour 10 | humiliate: satiety 16 chant -4 => favour 12
$ ./node_modules/.bin/tsx /tmp/psy97-probe2.ts   # section I, one-enemy child_ludus win: k hits of 10 + the defeat
hits=4 {"fervor":53,"boredom":0,"bloodlust":18} chant=humiliate | spare:-14 slay:10 humiliate:22
hits=5 {"fervor":57,"boredom":0,"bloodlust":18} chant=spare | spare:-4 slay:10 humiliate:12
... hits=9 {"fervor":73,...} chant=spare | spare:-4 slay:10 humiliate:12
# section J: tally of 45 patterns (k 0..8 hits, w 0..4 whiffs, 1 defeat): {"humiliate":35,"spare":10} of 45
```

- The failure is not arithmetic: `verdictMemory.ts:173-175` correctly computes `satiety −10 + chantFavour +6 = favour −4`, the button chip shows it (`favour −4 · satiety −10 · chant +6`), and `applied` (`−4`) matches the clamp. The failure is the design: `spare` sits on a flat ladder `[-10,-10,-10,-10]` (`:45`) while the two other thumbs can be defied for `+10/+12`, so the chant's own ask is the only obedient option that loses.
- It is pinned, not accidental: `verdictMemory.test.ts:280` — `assert.equal(verdictPayout('spare', { crowd: calm }).favour, -10 + 6, 'mercy obeyed: −4')`, with `calm = {fervor:60,boredom:0,bloodlust:0}`. A fix must flip this assertion and the docs sentence "while spare stays −10" (`docs/arena-humiliation-verdict.md:16-20`, `docs/arena-breeding-gambling.md:274`).
- Multi-bout consequence on the Mädchen path (probe K, always obeying the chant, one enrolled female heir with grit 18 on the `unterkind_practice` card):
  - `bo 1 … chant=humiliate … favour=22 → ladder 0->1, bloodlust 0->22`; `bo 2 … favour=16 → ladder 1->1, bloodlust 22->30`; `bo 3 … favour=12`; `bo 4 … favour=10`; `bo 5 … favour=10 … bloodlust 46->54`.
  - `bo 6: crowd {"fervor":60,"boredom":0,"bloodlust":16} chant=spare satiety=-10 streak=0 favour=-4 applied={"fervor":-4,"boredom":2,"bloodlust":-8} | outcome.verdict=spare | firstBloodSealedNow=false sealed=true ladder 1->1`.
  - The mercy chant arrives exactly when the player has been trained for five bouts that obeying is right.
- The state recurs: in probe H (crowd `{55,0,28}`) every one of six bouts chants `spare`, so a flat `+14` for the obeyed mercy spare
  would be repeatable bout after bout. That is the intended shape — when the tiers themselves ask for mercy, mercy is what the house pays for;
  the brake is that a spare moves neither the Mädchen bloodlust ledger nor its slay/humiliation counters, so the "one more bout"
  appetite has to come from the ledger, not from a penalty.
- Interaction with RT-97-02 (red team: alternation resets the streak): the mercy fix is orthogonal — it changes only the `spare` choice's satiety when the chant is `spare`; it does not touch the streak rule. If both are taken in one wave they share `verdictMemory.ts` and `verdictMemory.test.ts`: sequence W2-RT97-VERDICT-SINGLE-WRITER-01 → W2-PSY-97A, or give one implementer both.

### PSY-97-02 / 03 — detail (anticipation and the ledger)

- `CombatArena3D.tsx:7506-7522`: the `spectacle-verdict-chant` banner and the three buttons are siblings inside the same `combat.phase === 'victory'` block; `verdictPreviews` (`:1763-1771`) is computed from the current crowd and history. Between the killing blow and this frame there is no chant text anywhere (only unrelated in-bout flavour lines at `:4871-4895`; the purchasable mob chant at `:7366-7390` is a different mechanic).
- The HUD does carry the inputs (`:7054-7066`), so a player who has read `verdictChant` can in theory predict it: bloodlust ≥ 50 → slay, boredom ≥ 40 → humiliate, fervour ≥ 55 → spare, else humiliate (`verdictMemory.ts:119-124`). That is inside knowledge, not felt anticipation.
- `streak` is the number of *prior* consecutive identical thumbs (`verdictMemory.ts:128-139`); the first humiliate of an account is printed `satiety +16 (streak 0)` and the second `(streak 1)`. There is no list of remembered verdicts in any component; the only consumer of `arenaVerdictHistory` outside the engine is the preview memo (`:1764,1771`). "The mob remembers" is therefore a claim the player cannot audit — twelve lines after a receipt that is otherwise fully auditable.

### PSY-97-05 — detail (the enrolment gate is invisible)

- `madchenEngine.ts:28-36` returns `{potential:false, reason:'The Atlantis Mädchen are girls only.'}` / `{…: 'Her grit (11) is beneath the Mädchen standard of 14.'}`. `grep -rn "hasMadchenPotential" src` → 7 non-test call sites; the only component (`PolityView.tsx:4707`) reads `.potential` as a boolean; none reads `.reason`. `enrollInMadchen` (`madchenEngine.ts:63-70`) would surface the reason if called — but the button that calls it does not exist for an ineligible heir.
- `PolityView.tsx:4707-4716`: the "Atlantis Mädchen" button is rendered only `!heir.madchen?.enrolled && hasMadchenPotential(heir).potential`; there is no `else`. The heir card prints `MGT … AGI … RES …` (`:4619`) but never the word grit or the sum; the only place 14 appears is the 3D yard board's `madchenYardStatsLine` (`madchenYardStory.ts:174`, wired at `ImperiumWorld3DView.tsx:1153`) and the yard trainer text `:139`. A player told by the Arena card `:6330` to "enrol a daughter in the Atlantis Mädchen" has no path from that sentence to the rule. This is the same learned-helplessness shape as PSY-91-03 (operation buttons without their reason), which wave 92 repaired with inline reasons + `feedShortfall`; the enrolment button is the remaining hidden predicate on the First-Blood route.

## Wave-2 task

**W2-PSY-97A — a mercy chant that pays: obeying "they would see mercy" must be the top-paying thumb for that crowd.**

- **Goal.** When the tiers chant for mercy (`verdictChant(...) === 'spare'`), make sparing the crowd's want as well as its price: the obeyed `spare` pays satiety `+8` (favour `+14`) instead of `−10 + 6`.
  Every other state keeps today's numbers (`spare` without a mercy chant stays `−10`, ignored stays `−14`; `humiliate` `22/16/12/10` obeyed; `slay` `20/16/12/10` obeyed).
  The obeyed mercy spare is flat `+14` across repeats (spare has no ladder); probe H shows the crowd can chant mercy bout after bout,
  so this is a repeatable reward with a real opportunity cost — a spare advances neither the Mädchen bloodlust ledger nor its slay/humiliation counters.
- **Files.**
  - `src/game/verdictMemory.ts` — `verdictPayout` (`:167-225`) and/or `verdictSatietyFavour` (`:142-149`): a mercy-chanted-spare branch (`chant === 'spare' && choice === 'spare'` → satiety `+8`). Keep the single-source-of-truth shape: `favour = satiety + chantFavour = 8 + 6 = 14` must stay literally true on the receipt.
  - `src/game/verdictMemory.test.ts` — flip `:280` (`'mercy obeyed: −4'` → `8 + 6`, and assert `14 > 12 > 10` for the three thumbs on the `calm` crowd); add a loop over `recentChoices` (`[]`, `['humiliate']` ×1..3, `['slay']` ×1..3, `['spare']`, `['spare','spare']`) asserting the obeyed mercy spare is strictly the highest favour; audit any other assertion that pins a mercy-chanted spare at `−10` (`:519-520`).
  - `tests/e2e/arena-humiliation.mjs:565-566` — if bout 5's chant is `spare`, update `'spare always pays satiety −10'` to the new expectation (leave the un-chanted `−10` assertion in `assertFavourFaces` intact).
  - `src/components/CombatArena3D.tsx:7537` — spare tooltip; `docs/arena-humiliation-verdict.md:16-20` and `docs/arena-breeding-gambling.md:274` — "while spare stays −10" gains its mercy-chant exception; the `:7518` banner may stay ("for +6 favour" remains the true bonus over `+8`).
- **Acceptance (commands).**
  - `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts` — green, with the new assertions: `verdictPayout('spare',{crowd}).favour === 14`, `satiety === 8`, `chantFavour === 6`; `verdictPayout('humiliate',{crowd}).favour === 12`; `verdictPayout('slay',{crowd}).favour === 10` for `crowd = {fervor:60,boredom:0,bloodlust:0}`; for the `recentChoices` loop the obeyed spare stays strictly the maximum. Unchanged pins: `verdictPayout('spare',{crowd: bored}).favour === -14`; `verdictPayout('humiliate',{crowd: bored}).favour === 22`; `verdictPayout('slay',{crowd: baying}).favour === 20`.
  - `./node_modules/.bin/tsx --test src/game/firstBloodThumb.test.ts src/game/arenaHumiliation.test.ts` — green (confirm no pinned mercy-spare value in the Mädchen first-blood matrix). `npm run lint` and `npm test` — green.
  - E2E when a browser is available: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter=arena-humiliation` — the bout-5 spare receipt must now show `chant obeyed` with `+14` (not `−4`), and `data-applied-favour === data-favour-after − data-favour-before` still holds.
- **Out of scope.** The streak/alternation rule (RT-97-02), chant-vs-demand precedence and bloodlust precedence (RT-97-04), the chant lead-time/ledger display (PSY-97-02/03), the Mädchen enrolment chip (PSY-97-05), the slay-floor `12 > 10` nuance, any new deed/chronicle, any audio work.
- **Runner-up.** **W2-PSY-97B — name the gate**: render `hasMadchenPotential(heir).reason` for every non-enrolled heir as a disabled "Atlantis Mädchen" chip (`PolityView.tsx:4707-4716`), add "Grit 14 = MGT + AGI + RES" to `madchenYardStatsLine` (`madchenYardStory.ts:174`), and make the Ludi card's disabled line (`PolityView.tsx:6330`) say when no daughter qualifies. Pure UI copy, one predicate, one test on the helper text.

## Confidence

High on PSY-97-01 and PSY-97-04: reproduced with the real engine calls in the same order the UI uses, and the arithmetic is the pure function's. High on PSY-97-05: the predicate and the dead `reason` strings are read directly from source and a grep. Medium-high on PSY-97-02, 03, 06: read from the render conditions and copy, not observed in a browser.

**Unverified.**

- No browser/E2E run in this seat; all "player sees / clicks" claims are from JSX and probe output, and the 10/45 chant frequency comes from a synthetic one-enemy bout generator, not recorded play.
- Whether E2E `arena-humiliation.mjs` bout 5 (`:566`, spare satiety `−10`) is a mercy-chanted spare is not known without running it; the W2 lists it conditionally.
- The slay-floor nuance (`obeyed slay 10` vs `fresh humiliate defied 12` at slay streak 3) was checked with the pure `verdictPayout` (`["slay","slay","slay"] chant slay | obey slay 4 6 10 | defy humiliate 16 -4 12`), not run through a slay-only loop's settlement.
- RT-97-01 (double `execution` deed / two remains on a Mädchen slay) makes that path noisier than my probe; I did not count deeds — not this seat.
- `madchenYardStatsLine` being visible in the walkable 3D yard is read at `ImperiumWorld3DView.tsx:1153` and not viewed in the world.
- Probes live in `/tmp/psy97-probe.ts` and `/tmp/psy97-probe2.ts` (outside the repository, not committed); their output is quoted above.

Only this report was written: `docs/gamedev-team/wave-97/03-psychologist.md`. No source, test or git state changed; no commit.
