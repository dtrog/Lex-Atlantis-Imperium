# Wave 117 — Seat 15, Propagandist: the city never says what it saw

## Verdict

**Not yet — the blade is silent and the shadow only half speaks.** The two paths to Elite do not yet play as the doctrine's belief register describes.

- **Jungen: belief is wired, but never printed as an act.**
  - A graduated `jungeStrike` moves trust/resentment or fear (`src/game/jungeTargetOps.ts:442-444`) and the Acta whispers of its target (`src/game/jungenStory.ts:294-307`).
  - The mission board sums up to four named targets into a trust/fear/resentment delta (`src/game/jungenMissionBoard.ts:934-945`, `:969-971`).
  - But the board's operations are `kind: 'mission'` (`src/game/jungenMissionBoard.ts:1024-1033`) and only a kind containing `strike` earns a whisper (`src/game/jungenStory.ts:309-313`).
  - So the loudest belief-moving loop in the game — up to −8 trust / +4 fear / +12 resentment in one resolution from the zero-cost destroy_character method (`src/game/jungenMissionBoard.ts:187-200`) — leaves the Acta untouched.
- **Mädchen: the belief register is dead code.**
  - Both Strike Palette methods carry `belief: { trust: 0, fear: 0, resentment: 0 }` (`src/game/madchenOperations.ts:533`, `:548`).
  - The guard that would call `addPropagandaBelief` (`src/game/madchenExecutions.ts:437-440`) therefore cannot fire, and the success message's `beliefNote` is an empty string (`src/game/madchenExecutions.ts:525`).
  - Neither the covert operations (`src/game/madchenOperations.ts:403-481`) nor `madchenStrike` (`src/game/madchenExecutions.ts:370-455`) write a chronicle line.
  - Doctrine's "the ruler falls; the city knows exactly who was there" (`doctrine/atlantis-maedchen.md:44`) has no number and no sentence in the record.
- **Witness and silence are prose only.**
  - The gang — "they are witnesses" (`doctrine/jungen-manual.md:62`) — is read for a blurb and a stats line, never for belief, a whisper or a modifier (`src/game/jungenStory.ts:155-165`).
  - The torture audience choice (`doctrine/atlantis-jungen.md:301-315`) does not exist in code: grep for `audience|humiliat` over the Junge sources finds only the word "humiliation" inside a talk description (`src/game/jungenMissionBoard.ts:136`).
  - The 3D Zersetzung does show four observer silhouettes (`src/components/Zersetzung3D.tsx:135-158`), but that stage takes three strings and a close callback only (`src/components/Zersetzung3D.tsx:19-24`) and is reachable only from the generic PolityView technique demo (`src/components/PolityView.tsx:3291`).
  - The Mädchen's kill stage has two puppets and no crowd (`src/components/MadchenStrikeCinematic3D.tsx:151-181`), and the Strike Palette never opens it at all (`src/App.tsx:3885-3903`).
- **What can be reused:** the arena is the one place where a deed, a printed act, a belief delta and a sentence agree (`src/game/strategyEngine.ts:3841-3853`; `src/game/propagandaEngine.ts:35-60`). One Wave-2 task should give every landed school deed that same propaganda receipt.

## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md:1-82` — the question, the Wave-116 floor, the known openings, the report contract and the seat table (read in full).
- `doctrine/atlantis-maedchen.md:38-70` — the quiet ladder's three rungs and their "what the city is left with" column, the heat ledger, the Censor's Ledger, Dossier and the Strike.
- `doctrine/madchen-manual.md` — the crowd, the applause/heat line, the "they know exactly who was there" passages (read whole).
- `doctrine/atlantis-jungen.md:60-90`, `:268-282`, `:300-317` — darkness, the seizure ceiling, the humiliation factor and Acta poster, the torture audience choice.
- `doctrine/jungen-manual.md:62` — the four witnesses.
- `doctrine/zersetzung-and-propaganda.md` — the eleven techniques, the belief vectors, the line that an arena verdict moves the same register at settlement.
- `src/game/actaDiurna.ts` (618 lines) — `actaDiurnaBoard` `:482-513`, `newestActaChronicle` `:378-387`, `whisperIsNewerThanSource` `:396-405`, the bronze inscription `:538-593`, the crier `:600-603`, the veteran blurb `:606-612`.
- `src/game/jungenStory.ts` (364 lines) — whisper builder `:294-307`, `isLandedStrike` `:309-313`, `newestJungenStrike` `:330-355`, `jungenActaWhisper` `:361-363`, gang count `:155-165`.
- `src/game/jungeTargetOps.ts` (590 lines) — the strike method table `:89-119`, the zersetzung/torture success effects `:351-445`, `jungeStrike` `:455-589`.
- `src/game/jungenMissionBoard.ts` (1092 lines) — the method table `:131-201`, `jungenMissionTargetOutcome` `:755-805`, `resolveJungenMission` `:881-1057` (belief sum `:934-945`, deed `:960-966`, `addPropagandaBelief` `:969-971`, op push `:1019-1036`).
- `src/game/jungenEngine.ts` — the seizure chronicle `:600-613`, its single `polityChronicle` write `:633-636`, the gang `:645-682`.
- `src/game/madchenOperations.ts` (804 lines) — covert operations `:403-481`, the strike method table `:520-551`, the dead-method comment `:510`, familicide's Acta `:666-706`, its single use `:796`.
- `src/game/madchenExecutions.ts` (528 lines) — `madchenStrike` `:370-455`, the unreachable belief write `:437-440`, `madchenStrikeSuccessMessage` `:514-527`.
- `src/game/propagandaEngine.ts` — verdict deltas `:35-38`, `verdictBeliefLine` `:54-60`, `addPropagandaBelief` `:68-85`.
- `src/game/strategyEngine.ts:3804-3854` — `settleVerdictPropaganda` and the posted arena verdict act.
- `src/game/npcSentiment.ts:42-80`, `src/game/cityChronicle.ts:42-61` — how belief is folded into trust/fear/resentment and the spoken tally line.
- `src/components/SchoolStrikePanel.tsx` (313 lines) — the four methods `:48-53`, the buttons `:184-207`, the single inline notice `:285-296`.
- `src/components/MadchenStrikeCinematic3D.tsx` (378 lines) — beat timers `:33`, fixed camera `:59-100`, the two actors `:151-181`, the modal shell `:313-323`, its labels `:327-372`.
- `src/game/madchenStrikeCine.ts` — severity `:37-54`, execution and operation scenes `:80-135`.
- `src/components/Zersetzung3D.tsx` (401 lines) — props `:19-24`, the four shadow observers `:135-158`, its labels `:353-386`.
- `src/App.tsx:3836-3990`, `:5314-5318` — the Mädchen execution/operation/strike handlers, the Junge handlers, and the two overlay mounts.
- `src/components/PolityView.tsx:3291` — the only opener of Zersetzung3D.
- Tests read: `src/game/actaDiurna.test.ts:921-1005` (the whispered fifth line; the arena headline kept), `src/game/jungeFairGame.test.ts:302-320` (a zersetzung `jungeStrike` moves trust −1 and resentment +1), `src/game/jungenStory.test.ts:288-352` (whisper names the target, never a failed roll).
- Static method: grep for `addPropagandaBelief(` call sites, for `audience|humiliat` over the Junge engine and its panels, for `.gang` users, for `escalat`, and for `polityChronicle` in the Mädchen files. No browser run by this seat: E2E is unverified.
- Gate status: `docs/gamedev-team/wave-117/` held only `00-brief.md` when this seat wrote. The wave gate requires all sixteen seat files (`scripts/gamedev-wave.mjs:60-88`), so `node scripts/gamedev-wave.mjs --wave 117` cannot go green from this seat alone; the issue list was checked to confirm that none of its entries names this file.

## Findings

**F1 — Mädchen: the belief register is dead code.**
- `addPropagandaBelief(` has four call sites in `src/game`: the arena verdict (`src/game/strategyEngine.ts:3853`), a Junge strike (`src/game/jungeTargetOps.ts:443`), the mission board (`src/game/jungenMissionBoard.ts:970`), and `src/game/madchenExecutions.ts:439` — which no defined method can reach because `humiliate` and `assassinate` both carry a zero belief object (`src/game/madchenOperations.ts:533`, `:548`).
- The field's own comment admits the design gap: "Forum belief moved by the method (only Zersetzung moves it)" (`src/game/madchenOperations.ts:510`) — yet the Mädchen palette has no Zersetzung method (`src/components/SchoolStrikePanel.tsx:48-53`).
- The act the doctrine calls loudest — an assassination, "the ruler falls; the city knows exactly who was there" (`doctrine/atlantis-maedchen.md:44`) — is therefore the act with the least public effect: the success message even concatenates an empty `beliefNote` (`src/game/madchenExecutions.ts:525-526`).

**F2 — Mädchen: the Acta has no line for any covert work but one.**
- `performMadchenOperation` books its record, bloodlust, heat, notoriety and deed (`src/game/madchenOperations.ts:428-481`) but writes no `polityChronicle`; `madchenStrike` does the same (`src/game/madchenExecutions.ts:414-455`).
- The one Mädchen writer in the Acta path is familicide: `withFamilicideActa` (`src/game/madchenOperations.ts:688-706`) is spread in only at `:796`, and its headline says outright that the heir's hand "was not named" (`:683`).
- So sabotage, bombing, assassination, the strike palette and the humiliate method produce no printed act, while the arena verdict and the Junge whisper do.
- The player's only narrative is the overlay line — and the Strike Palette never shows the overlay (`src/App.tsx:3885-3903` sets no `strikeCine`), so the one visible result is a toast.

**F3 — Jungen: the mission board is the loudest belief pump and the Acta cannot see it.**
- Resolution burns in `beliefTotal` for every successful target (`src/game/jungenMissionBoard.ts:786-792`, `:934-941`), adds `fear +1, resentment +1` when escalated (`:942-945`), and clamps it through `addPropagandaBelief` (`:969-971`).
- Its operation records are `kind: 'mission'` (`:1024-1033`), and `isLandedStrike` requires the kind to include `strike` (`src/game/jungenStory.ts:309-313`); `newestJungenStrike` therefore never picks one (`:330-355`).
- The board is the first school loop that moves the city's belief in four digits at once and it still leaves no sentence.
- The patron titles go further: "The Witness Who Saw", "the watchman who was there" (`src/game/jungenMissionBoard.ts:264-268`) — a witness is a job title and a target list, nothing more.

**F4 — Jungen: one whisper, authorless, permanent.**
- The whisper is generated from the newest landed strike only (`src/game/jungenStory.ts:330-363`): torture → "is said to have fallen silent." (`:300`), zersetzung → "is said to have turned on their friends." (`:302`). It never names the Junge, the house, the school or a gang.
- It is a masterful piece of silence — the victim's change is given a human explanation, so the city never asks who did it — but the player gets no credit line.
- The only place the actor could be named is the seizure chronicle ("The shadow took him: X breaks Y", speakers `[junge.name]`; `src/game/jungenEngine.ts:600-613`), which is the act the player did not order.
- The whisper has no expiry: `jungenActaWhisper` has no cycle filter (`src/game/jungenStory.ts:361-363`), so a cycle-3 whisper is still cried at cycle 50 until a newer strike lands, and a torture whisper is still cried after the victim was killed and removed from the city (`src/game/jungeTargetOps.ts:365-380`).

**F5 — Witness is scenery, not a variable.**
- `addJungenGangBrother` caps four and appends an id (`src/game/jungenEngine.ts:645-682`); every other `.gang` read is presentation or save normalisation (`src/game/jungenStory.ts:155-165`, `src/game/jungenBoardUi.ts:220`, `src/game/saveSystem.ts:1660`).
- The confession in the manual — "They are not friends… they are witnesses. A whisper backed by four of my boys becomes a rumour; a rumour backed by the gang becomes the truth" (`doctrine/jungen-manual.md:62`) — has no multiplier, no extra whisper, no deterrence, no graduation effect.
- The doctrine's torture audience option (`doctrine/atlantis-jungen.md:301-315`) is absent from `src/game/jungeTargetOps.ts` and its callers.
- On stage the Zersetzung has four motionless silhouettes, one a Junge archetype (`src/components/Zersetzung3D.tsx:135-158`), but they are scenery in a string-only overlay (`:19-24`).

**F6 — The only carrier of belief is a tally, and it credits nothing.**
- `computePublicMood` adds belief straight into the three registers (`src/game/npcSentiment.ts:42-80`), and `cityMoodLine` falls back to `trust N · fear N · resentment N` when no authored mood line speaks (`src/game/cityChronicle.ts:42-61`).
- It is displayed on the world HUD (`src/components/ImperiumWorld3DView.tsx:9646`) and in the Codex (`src/components/CodexView.tsx:1095`).
- So a zersetzung strike does change a displayed number by exactly −1 trust / +1 resentment (`src/game/jungeTargetOps.ts:94-119`) — the same order as an arena slay's fear +2 (`src/game/propagandaEngine.ts:35-38`) — but nothing on that line says which deed moved it. The board prints the mood, not its cause.
- Worse, the line reads "The city still believes in the throne — …" (`src/game/cityChronicle.ts:54-56`) whenever trust dominates, so a −1 shift can change no sentence at all.

**F7 — The arena is the one complete propaganda circuit; copy it.**
- `settleVerdictPropaganda` books the delta and, exactly once, posts a `polityChronicle` entry with id `arena_verdict_settled_<cycle>_<len>_<verdict>`, speakers `['The Praeco', 'The Tiers']`, kind `arena`, and the verdict headline (`src/game/strategyEngine.ts:3841-3853`).
- `verdictBeliefLine` then prints the matching sentence (`src/game/propagandaEngine.ts:54-60`).
- That is the contract the doctrine asks of the school works: a stage over "the outcome the ledger has already written" (`doctrine/atlantis-maedchen.md:64-66`). No school deed has that pairing. Build the receipt API on this shape.

**F8 — Scale: the shadow now outweighs the arena, the blade counts zero.**
- One arena verdict moves one register by +2 (`src/game/propagandaEngine.ts:35-38`).
- One resolved board petition can move up to four targets × destroy_character `{trust: −2, fear: +1, resentment: +3}` (`src/game/jungenMissionBoard.ts:187-200`) → trust −8, fear +4, resentment +12, plus escalation's +1/+1 (`:942-945`).
- A Junge strike adds `{trust: −1, resentment: +1}` or `{fear: +2}` (`src/game/jungeTargetOps.ts:94-119`).
- A Mädchen sabotage, bombing, assassination or humiliate moves `0/0/0`. The city's belief is being rewritten most by the loop it never talks about, and the doctrine's loudest school is the only one that never speaks at all.

### Measured: register movement per deed (sum of the constants)

| Deed | trust | fear | resentment | Printed as an act today | Source |
| :--- | ---: | ---: | ---: | :--- | :--- |
| Arena slay | 0 | +2 | 0 | yes — `arena_verdict_settled_*` | `src/game/propagandaEngine.ts:35-38`, `src/game/strategyEngine.ts:3841-3853` |
| Arena spare | +2 | 0 | 0 | yes | `src/game/propagandaEngine.ts:35-38` |
| Arena humiliate | 0 | 0 | +2 | yes | `src/game/propagandaEngine.ts:35-38` |
| Junge strike, zersetzung | −1 | 0 | +1 | whisper only, no chronicle | `src/game/jungeTargetOps.ts:94-119`, `src/game/jungenStory.ts:294-307` |
| Junge strike, torture | 0 | +2 | 0 | whisper only, no chronicle | `src/game/jungeTargetOps.ts:94-119`, `src/game/jungenStory.ts:294-307` |
| Board talk, per target | −1 | 0 | +1 | no | `src/game/jungenMissionBoard.ts:132-145` |
| Board extort, per target | 0 | +1 | 0 | no | `src/game/jungenMissionBoard.ts:146-159` |
| Board intimidate, per target | 0 | +2 | 0 | no | `src/game/jungenMissionBoard.ts:160-172` |
| Board hire_actors, per target | −1 | 0 | +2 | no | `src/game/jungenMissionBoard.ts:173-186` |
| Board destroy_character, per target | −2 | +1 | +3 | no | `src/game/jungenMissionBoard.ts:187-200` |
| Board escalation | 0 | +1 | +1 | no | `src/game/jungenMissionBoard.ts:942-945` |
| Mädchen sabotage / bombing / assassination | 0 | 0 | 0 | no | `src/game/madchenOperations.ts:403-481` |
| Mädchen humiliate / assassinate (strike palette) | 0 | 0 | 0 | no | `src/game/madchenOperations.ts:533`, `:548` |
| Mädchen familicide | 0 | 0 | 0 | yes — the only Mädchen headline | `src/game/madchenOperations.ts:688-706`, `:717-796` |
| Junge seizure | 0 | 0 | 0 | yes — names the Junge | `src/game/jungenEngine.ts:600-613` |

The "zero" rows were checked by grepping `propagandaBelief` in `src/game/madchenOperations.ts` and `src/game/jungenEngine.ts`: no hit in either file. The verdict rows are the deltas `settleVerdictPropaganda` applies (`src/game/propagandaEngine.ts:35-38`); a deed's row is its per-success delta, before any clamping by `addPropagandaBelief` (`:68-85`).

**F9 — The Acta is a one-headline mirror; a receipt needs more lines.**
- `newestActaSource` takes the first non-empty chronicle headline (`src/game/actaDiurna.ts:416-436`); the board is a fixed set of four lines plus the whisper (`:509-511`); the bronze face carries three lines clipped to 56 characters (`:538-593`).
- The whisper wins the headline over the arena only when it is newer or same-cycle-and-not-naming-the-target (`:396-405`, `:378-387`).
- With one headline there is no history of the school's deeds, and a second act in the same cycle cannot be shown at all. The Wave-2 task should add receipt lines rather than try to squeeze both schools through one slot.

**F10 — One printed Junge act already names its actor; the seizure chronicle is the precedent.**
- `checkJungenShadowSeizure` prepends `['The shadow took him: …']` with speakers `[junge.name]`, kind `civic_life`, and slices the chronicle to 24 (`src/game/jungenEngine.ts:600-613`, `:633-636`). It is the only `polityChronicle` write in `jungenEngine.ts`.
- The city *can* print a Junge when he defies the sovereign; it never prints him when he obeys. That asymmetry is the exact gap the receipt should close.

**F11 — What the tests do and do not prove.**
- A zersetzung `jungeStrike` belief move is asserted (`src/game/jungeFairGame.test.ts:302-320`, numbers at `:319-320`); the Acta whisper is asserted (`src/game/actaDiurna.test.ts:921-1005`); the whisper's target naming is asserted (`src/game/jungenStory.test.ts:288-352`).
- No test asserts a belief change from the mission board or from any Mädchen strike; grep for `propagandaBelief` in `src/game/*.test.ts` returns only the arena, the `jungeStrike` case, propagandaEngine and npcSentiment files.
- A passing suite therefore cannot catch the dead Mädchen path.

**F12 — The only receipt the player actually sees is a toast.**
- `SchoolStrikePanel` renders a single inline notice paragraph from `onStrike`'s `res.message` (`src/components/SchoolStrikePanel.tsx:195-198`, `:285-296`).
- There is no history, witness or city attribution in that panel (`:266-296`); once the notice is replaced nothing in the player's view connects the deed to the mood line (`src/game/cityChronicle.ts:42-61`).
- A receipt that only exists in the `polityChronicle` array is a start, but the player must also be able to read it back: the Acta board and its crier (`src/game/actaDiurna.ts:482-513`, `:600-603`) are that surface.

## Wave-2 task

### The City Answers: one printed propaganda receipt for every landed school deed

Build the missing propaganda circuit that joins a landed deed to a printed Acta act and a stated belief delta, for both schools, reusing the arena's precedent (`src/game/strategyEngine.ts:3841-3853`, `src/game/propagandaEngine.ts:35-60`) and the existing whisper path (`src/game/actaDiurna.ts:378-405`, `:482-513`).

1. Add a pure `propagandaReceiptForDeed(...)` (new `src/game/propagandaReceipts.ts` or in `src/game/actaDiurna.ts`) that, for a landed Mädchen strike/execution/covert operation (assassinate, humiliate, sabotage, bombing, spectacle_execution, garrison_turn) and for a Junge strike, mind rite, seizure or resolved mission-board petition, returns one receipt: who the city believes did it (or that nobody knows), what it believes now (trust/fear/resentment delta), and one witness class (none / gang / public).
2. Extend `ActaDiurnaBoard` so the newest receipts appear as new lines (cap 3) without changing the existing four-line and five-line outputs when no receipt exists.
3. Make the Mädchen numbers real: give `MADCHEN_STRIKE_METHOD_TABLE.humiliate` resentment +2 and `.assassinate` fear +2 trust −1 (mirroring `slay/spare/humiliate` at `src/game/propagandaEngine.ts:35-38`), call `addPropagandaBelief` on success only in `madchenStrike` and once per covert operation on success, and write one `polityChronicle` entry per landed Mädchen work in the `arena_verdict_settled_*` shape.
4. Give the mission board's resolved `kind: 'mission'` operations a receipt too, printing the summed delta, and add a numeric witness effect: gang present on a landed Junge deed raises the whisper's belief shift (the four witnesses of `doctrine/jungen-manual.md:62`), none leaves today's authorless line.
5. Add unit tests for: one receipt per landed deed and its register delta; a failed roll yields none; a four-target board resolution prints the summed delta; the arena act and the five-line board are unchanged with no receipt; `npm run lint` and `npm test` green.

Out of scope: 3D stage, camera or cost changes (other seats own those).

## Confidence

- **High on the wiring facts.** Every claim about zero belief, dead guards, missing chronicle writes, the whisper's filter and the mood arithmetic is a direct read of the cited lines, rechecked by grep for `addPropagandaBelief(` call sites, `audience|humiliat`, `.gang`, `escalat`, and `polityChronicle` in the Mädchen files.
- **High on the doctrine quotes.** The quiet-ladder table (`doctrine/atlantis-maedchen.md:41-45`), the Strike (`:58-67`) and the witness line (`doctrine/jungen-manual.md:62`) were read verbatim.
- **Medium on the player-perception judgement in F6.** That a −1/+1 move is invisible to most players is inferred from the mood formula (`src/game/npcSentiment.ts:52-80`) and the tally text (`src/game/cityChronicle.ts:42-61`), not from a played session. Browser behaviour is unverified by this seat.
- **Unverified:** whether the world HUD's mood line updates mid-screen after a strike without a re-render trigger; whether any E2E covers the whisper's long-term persistence; and the state of the unit fleet on this machine, which the wave gate runs.
- **Low on nothing material;** the absolute magnitudes in F8 are sums of the constants at the cited lines and assume every target succeeds.

Only file written is this report. No app/tests/git changes.
