# Wave 115 — Machiavellian Review: The Two Schools Compared

Review seat 11 (task-165), Wave 115 "The Shadow Blueprint". Question: where does the Atlantis Jungen fall short of the
Atlantis Mädchen's design maturity (first blood, rites, the Elite badge, the keeper), and where does the doctrine
deliberately make the two different? Source-read review only: doctrine, engine source, save normalizer, panel source
and existing tests. Nothing was executed or edited except this report.

## Verdict

**Fail as a peer school — the Jungen's engines are heavy; his career is still a stub.** The Atlantis Mädchen is a
complete violent career: First Blood is a named bout with a card and a gate, the Elite badge is withheld until four
drills *and* four sealed bloods (`src/game/madchenTraining.ts:108-111`), her hunger has a visible Heat/Bloodlust
economy and a lock, and the Keeper turns consequences back on the house. The Atlantis Jungen has a real enrolment
gate and a serious tactics layer behind a graduated Elite, but the path to becoming that Elite is a bare four-cycle
timer, and most of what a Junge could *do* is unbuilt, unreachable, or has no consequence on the other end of the blade.

Where the Mädchen's maturity shows, in order of damage:

1. **Elite is a drill counter, not a rite.** `jungenGraduationReady` asks only `trainingCycles >= 4`
   (`src/game/jungenEngine.ts:123-128`); the four mind rites Zersetzung / torture / interrogation / splicing never
   gate it. Doctrine says the four rites "earn him the title Junge · Elite" (`doctrine/atlantis-jungen.md:12-13`).
   A tracked comment admits the rites "will be required by the rites lane when those verbs are wired"
   (`jungenEngine.ts:227-237`).
2. **Nothing can seal a rite.** `mindRites` is initialised to `{}` at enrolment (`jungenEngine.ts:155`) and then only
   read — by the save normalizer (`src/game/saveSystem.ts:1474-1475`) and the panel chips
   (`src/components/JungenOperationsPanel.tsx:159-177`), which therefore always render "unsealed". No engine writes
   `sealed: true`.
3. **A pre-Elite Junge has no productive verb at all.** The darkness die and the strike buttons are disabled until
   graduation (`src/components/SchoolStrikePanel.tsx:167,192`), `jungeStrike` itself refuses before Elite
   (`src/game/jungeTargetOps.ts:352-358`), and the mission board is Elite-locked too
   (`src/game/jungenMissionBoard.ts:684-692`). Graduation is automatic, so the "training" is dead time.
4. **The mission board (1,092 lines) is unreachable.** No component or App handler references it, and even if wired,
   `normalizeJungenRecord` rebuilds the record without `missionBoard` (`src/game/saveSystem.ts:1556-1572`), so it
   would be dropped on every load. The 113 closeout deferred this wiring to Wave 114; Wave 114 shipped without it.

Where the doctrine deliberately makes it different — and that difference is legitimate:

- **Sex and bar:** sons to the Jungen, daughters to the Mädchen (`jungenEngine.ts:95-110`, `madchenEngine.ts:36-45`);
  the Junge needs intellect + cunning ≥ 16 against her might + agility + resilience ≥ 14
  (`doctrine/atlantis-jungen.md:37-40`).
- **The weapon:** she kills bodies, he breaks minds — Asylum husk, tortured to death, Zersetzung (doctrine `:31-33`,
  `:105-110`). The Wave 115 fair-game split (Mädchen: assassinate/humiliate; Jungen: torture/zersetzung) is a
  consequence of this, not a regression (comment at `SchoolStrikePanel.tsx:45-47`).
- **The handler:** no Keeper for the Junge; a psychiatrist who eases up to four sessions and then "the root cannot be
  reached" (`jungenEngine.ts:261-315`, doctrine `:91-94`).
- **The vice sheet, gang, patron board:** Junge-only machinery (doctrine `:116-239`) with no Mädchen counterpart.
- **The payment:** graduation pays the same 30 DA + 5 glory for both (`jungenEngine.ts:176-203`,
  `madchenEngine.ts:98-140`).

So the design is allowed to differ in *what the school does*. It is not allowed to differ in *whether the school is
playable*. Today the Mädchen is a playable career; the Jungen is a timed waiting room with a very good engine behind
a locked door.

**Grade: FAIL (needs the Wave-2 career pass below before it is a school peers would respect).**

## Evidence inspected

Read only; line numbers are as of this review.

- Doctrine: `doctrine/atlantis-jungen.md` (12-13 rites→Elite; 31-33 fate of the victim; 37-40 eligibility; 52-53
  "cycle of his first demolition"; 60-66 darkness yield; 74-83 seizure at >85; 91-94 psychiatrist once per cycle;
  105-110 comparison table; 116-148 gang; 150-215 mission board; 217-239 vice dosing; 339-357 splicing as final
  rite; 359-375 graduation boons).
- Doctrine: `doctrine/madchen-blood-rites.md` (22 First Blood = first male Unterkind; 35 Elite = four drills + all
  four bloods; 41-47 aftermath card).
- Engines: `src/game/jungenEngine.ts` (95-110 potential; 123-128 graduation; 131-169 enrol; 176-203 award; 211-225
  drills; 227-237 comment; 243-259 darkness; 261-315 psychiatrist; 323-337 victim pick; 347-416 seizure).
  `src/game/jungeTargetOps.ts` (15 header promise; 33-34 unused imports; 84-114 two-method table; 117-120
  relationship deltas; 185-219 darkness die; 222-265 target list; 285-332 no-removal success; 341-453 strike).
  `src/game/jungenOperations.ts:52-56` (dose table) and `:80-182` (`doseJungeVice`).
  `src/game/jungenMissionBoard.ts` (595-692 ensure/lock; 747-820 methods/outbid; 881 resolve).
  `src/game/madchenEngine.ts` (16-28, 36-45, 65-68, 98-140, 156-182); `src/game/madchenTraining.ts:104-111`;
  `src/game/madchenBloodRites.ts:30,66-136,160-211,218-252,278-338`; `src/game/madchenOperations.ts:199-239,299,363-380`;
  `src/game/madchenExecutions.ts:169-196,380+`; `src/game/madchenKeeper.ts:32-43,51-58,152-187,260-282,297-308,386-504,516-597`.
- Wiring: `src/game/strategyEngine.ts:4833` (`checkJungenShadowSeizure(stepJungenTraining(withKeeper))`);
  `src/game/saveSystem.ts:1465-1572` (`normalizeJungenRecord`, returns without `missionBoard`).
- Panels: `src/components/SchoolStrikePanel.tsx` (9-10 header claim; 45-53 SCHOOL_METHODS; 58-81 bridges; 162-201
  Elite-gated rows and die; 240-241 header copy; 263 onRollDie only for Jungen). `src/components/JungenOperationsPanel.tsx`
  (94 drills; 102/159-177 rite chips; 179-201 psychiatrist button; 202-211 copy/ops; no heat display).
  `src/components/MadchenOperationsPanel.tsx` (64/78 heat+bloodlust; 77 first-blood line; 84-88 die gate; 104-168
  four bloods; 175-184 ladder). `src/App.tsx` (Jungen handlers around 3883-3916).
- Tests read, not run: `src/game/jungenEngine.test.ts:158-181` — "four training cycles graduate a Junge with the
  +30 DA purse and +5 glory, exactly once"; `:132-145` treats the rites table as data; `:230+` checks the 25-50
  darkness drop on seizure.
- Wave docs: `docs/gamedev-team/wave-110/00-synthesis.md` (admits no rite is playable and "Seizure victim fate
  (asylum/torture) is not wired"); `docs/gamedev-team/wave-113/03-lead-closeout.md` (board wiring deferred to 114);
  `docs/gamedev-team/wave-114/00-synthesis.md` (claims the table holds four methods — the code holds two).
- Greps: `mindRites` appears only in saveSystem, types, jungenEngine init/comment and the panel; `firstDemolitionCycle`
  only in types and the save normalizer; `doseJungeVice` has no UI caller; `jungenMission` has zero UI hits;
  `JUNGEN_MAX_GANG` has no engine/UI user.

## Findings

| ID | Sev | Evidence (`file:line`) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F1 | P1 | `src/game/jungenEngine.ts:123-128`, `:227-237` | Four drills alone grant "Junge · Elite"; rites are optional, so the whole rite layer can be deleted silently | Add `jungenRitesComplete(heir)` to the graduation predicate; migrate drill-only graduates |
| F2 | P1 | `src/game/jungenEngine.ts:155`; `JungenOperationsPanel.tsx:159-177` | `mindRites` is render-only; chips read "unsealed" forever; no rite verb exists | Four pure `seal…Rite` verbs writing provenance-tagged records the normalizer accepts |
| F3 | P1 | `SchoolStrikePanel.tsx:167,192`; `jungeTargetOps.ts:185-219,352-358` | Pre-Elite Junge has zero productive actions; UI over-gates the die vs its engine | Align the die gate with the engine; give the pre-Elite phase an act (F4) |
| F4 | P1 | `src/game/types.ts:609`; `saveSystem.ts:1556-1562` | `firstDemolitionCycle` never written — no first act, no card, no gate (mirror of First Blood) | Define the first demolition, write it once, gate the next rung |
| F5 | P1 | `src/game/jungenMissionBoard.ts:595-692`; `saveSystem.ts:1556-1572` | 1,092-line board has no UI caller and is dropped by the save normalizer | Round-trip `missionBoard` in the normalizer; wire handlers + panel block |
| F6 | P1 | `jungeTargetOps.ts:84-114,285-332,33-34`; `JungenOperationsPanel.tsx:245-251` | Only 2 methods (not 4), target never removed (`removed:false`), copy promises death | Ship lethal consequence or correct copy; test a kill if kills ship |
| F7 | P2 | `jungeTargetOps.ts:185-219,396-419`; `JungenOperationsPanel.tsx` (no heat line) | Seeded die is fine; Heat is written but never read, locked on, cooled or displayed | Show Heat; give it a lock threshold like the Mädchen's |
| F8 | P2 | `jungenEngine.ts:273-315`; `JungenOperationsPanel.tsx:179-201` | Psychiatrist is free and not cycle-gated, contrary to "once per training cycle" | Add `lastSessionCycle`; decide and apply a cost |
| F9 | P1 | `jungenEngine.ts:323-416` | Seizure writes chronicle only — victim untouched, heat 0, no deed/Asylum/wound | Book a consequence per victim type through existing ledgers |
| F10 | P2 | `jungeTargetOps.ts:352-358`; `jungenMissionBoard.ts:684-692` | Graduate boons (mentor, solo execution) do not exist; Mädchen gets legend knife +8 | Add a concrete graduate boon or trim the doctrine lines |
| F11 | P2 | `JungenOperationsPanel.tsx:202-206`; wave-114 synthesis | "Four mind drills complete" copy must follow F1; synthesis misstates the method table | Update copy with F1; errata for Wave 114 prose |

### F1 — P1 — Elite is granted at four cycles with zero sealed rites

`jungenGraduationReady()` returns `trainingCycles >= 4` (`src/game/jungenEngine.ts:123-128`); `stepJungenTraining` awards at four (`jungenEngine.ts:211-225`) and a test pins "four training cycles graduate" (`jungenEngine.test.ts:158-181`). The doctrine ties the title to the four rites (`doctrine/atlantis-jungen.md:12-13`). The Mädchen's analogue is a double gate — four discipline cycles *and* four bloods (`src/game/madchenTraining.ts:108-111`; `doctrine/madchen-blood-rites.md:35`). The code comment at `jungenEngine.ts:227-237` already names this as unfinished. **Close with:** a `jungenRitesComplete(heir)` term in the graduation predicate, plus a migration for existing drill-only graduated saves (mark or re-earn).

### F2 — P1 — `mindRites` is a render-only field: no engine ever seals a rite

The only write is `mindRites: {}` at enrolment (`src/game/jungenEngine.ts:155`). The panel reads `rites?.[kind]?.sealed` and paints sealed/unsealed chips (`src/components/JungenOperationsPanel.tsx:159-177`), so every Junge shows four unsealed circles forever. The normalizer knows how to validate a sealed rite (`src/game/saveSystem.ts:1474-1495`), but no producer exists. The only Zersetzung or torture present is the *target strike* in `jungeTargetOps.ts`, which writes darkness, heat, a deed and a relationship delta but never `mindRites`. Wave 110's synthesis says plainly that no rite is playable. **Close with:** four pure rite verbs writing provenance-tagged records (target/victim/beast ids as the normalizer expects), each tested for darkness/heat/deed booking.

### F3 — P1 — the pre-Elite Junge has no action; the die is Elite-gated in the UI but enrolment-gated in the engine

`SchoolStrikePanel.tsx:167` disables method buttons with `!elite`, and `:192` disables the darkness die with `!elite` (title: only a Junge · Elite may roll). `rollJungeDarkness` itself requires only enrolment (`src/game/jungeTargetOps.ts:185-219`); `jungeStrike` correctly requires Elite (`:352-358`). Meanwhile `doseJungeVice` has no UI caller, the mission board is Elite-locked and unreachable (F5), and the psychiatrist only *reduces* darkness and refuses at zero (`jungenEngine.ts:273-315`). A freshly enrolled Junge can do nothing but press "Psychiatrist" (useless at darkness 0) until four cycles elapse. The Mädchen's pre-Elite phase has verbs: win First Blood (a bout, via `onEnterMadchenBloodRite`), roll bloodlust once First Blood is sealed (`MadchenOperationsPanel.tsx:84-88`; engine refuses earlier at `madchenOperations.ts:299`), and reads an explicit "First blood: not yet" line (`MadchenOperationsPanel.tsx:77`). A new Jungen heir sees no such thing. **Close with:** align the UI gate with the engine for the darkness die (enrolment, not Elite), and add a first act (F4) — or, if the die is meant to need Elite, fix the engine and say so in doctrine.

### F4 — P1 — no "first demolition": `firstDemolitionCycle` is declared and saved, never written

`firstDemolitionCycle` appears only in `src/game/types.ts:609` and the save normalizer (`saveSystem.ts:1556-1562`). Doctrine says the ledger records "the cycle of his first demolition" (`doctrine/atlantis-jungen.md:52-53`), the mirror of the Mädchen's `firstBloodCycle` (`madchenOperations.ts:199-239`), which gates her hunger and executions (`madchenOperations.ts:299`, `madchenExecutions.ts:180,388`) and is a named bout versus a male Unterkind with a rite card (`madchenBloodRites.ts:66-136`). The Junge has no named first act, no card, no gate. **Close with:** a defined first demolition (target class, witnessed/immortalised) that writes the cycle once, gates the next rung, and gets an aftermath card like First Blood.

### F5 — P1 — the mission board is dead code: zero UI references, and the save normalizer drops it

The engine is 1,092 lines with patron classes, methods, perks, outbid and resolution (`src/game/jungenMissionBoard.ts:595-891`), gated to Elite (`:684-692`). No component or App handler imports it. `normalizeJungenRecord` returns a freshly built record (enrolled … viceDoses) at `src/game/saveSystem.ts:1556-1572` with no `missionBoard` key, so even a hand-wired board would vanish on the next load. The 113 closeout deferred the UI to Wave 114; 114's synthesis does not mention it. This is the single largest stranded asset of the school. **Close with:** preserve `missionBoard` through the normalizer, add it to the Junge types, then wire the two handlers (`onOutbidJungenMission` / `onResolveJungenMission`) through PolityView/App and a panel block, with a round-trip save test.

### F6 — P1 — a Junge strike cannot produce the shadow's fantasy, and the copy still promises what was cut

`JUNGE_STRIKE_METHOD_TABLE` holds exactly two methods, `zersetzung` and `torture` (`src/game/jungeTargetOps.ts:84-114`); the panel header still advertises "four methods answer: assassinate, Zersetzung, torture, humiliate" (`JungenOperationsPanel.tsx:245-251`) and SchoolStrikePanel's header says "Four methods answer for both schools" (`SchoolStrikePanel.tsx:9-10`) while its filter leaves the Junge two buttons (`:48-53`). Worse, `applyStrikeSuccess` always returns `removed: false` (`jungeTargetOps.ts:286-332`; comment "a Junge strike never removes its target", `:285`), and the `consumeSentient` / `recordRemains` imports at `:33-34` are never called, though the file header (`:15`) promises `consumeSentient` for kills and the doctrine's torture ends in death or an Asylum husk (`doctrine/atlantis-jungen.md:31-33`). The only wound is a relationship drop (zersetzung −6, torture −15; `jungeTargetOps.ts:117-120`) plus belief sliders. A "torture to death" button that leaves the victim alive and unmarked is where the Jungen reads as fake next to the Mädchen's executions. **Close with:** deliver lethal consequences for the highest-severity method (remove the target, book a body/deed/notoriety line) or stop advertising four methods and death; either way the UI copy must equal the table.

### F7 — P2 — the darkness die is seeded noise and Junge Heat has no reader

`rollJungeDarkness` hashes `cycle|heirId` (`jungeTargetOps.ts:185-219`), reproducible per cycle — defensible parity with `jungePsychiatristRoll` (`jungenEngine.ts:262-265`) — but the Mädchen's die is built into an economy (bloodlust spends, heat locks, `madchenOperations.ts:374`). The Junge's heat is written by strikes (`jungeTargetOps.ts:396-419`) and by the board, and read only for bookkeeping: no lock, no cooling, no display (the Junge panel has no heat line at all, `JungenOperationsPanel.tsx`). High heat costs the Junge nothing. **Close with:** display Heat in the Junge panel; give it a lock threshold like the Mädchen's.

### F8 — P2 — the Psychiatrist has no cycle gate and no cost, against doctrine

Doctrine: "can treat the Junge once per training cycle" (`doctrine/atlantis-jungen.md:91-94`). `treatJungeDarkness` gates only on the four-session lifetime cap and on darkness > 0, never on the cycle; the UI button is disabled only at the cap (`JungenOperationsPanel.tsx:179-201`). A player can burn all four sessions in one cycle, for free. Contrast the Keeper's per-cycle stipend and per-cycle step (`madchenKeeper.ts:516-597`). **Close with:** a `lastSessionCycle` field to enforce once-per-cycle, and decide the cost explicitly.

### F9 — P1 — the seizure takes a victim in the chronicle only; nobody bleeds

`checkJungenShadowSeizure` (`src/game/jungenEngine.ts:347-416`) chooses a victim by priority (gang brother → citizen → hired psychiatrist → palace watch, `:323-337`), drops the Junge's darkness 25-50, writes a `seizure` operation with `heatDelta: 0` and a chronicle line, and calls `markusBriefing` — then stops. The victim is not wounded, removed, turned or remembered; no Asylum, no relationship, no deed, no heat (`doctrine/atlantis-jungen.md:74-83`: "a fellow Junge in the gang, a citizen on the street, a guard at post, the Psychiatrist herself"). Wave 110's synthesis says so outright. Compare the Keeper's outburst table, which touches `imperialSuspicion`, `madchen.heat`, a sibling's `arenaWounds`, and `recordDeed` (`madchenKeeper.ts:386-504`). The Junge's signature catastrophe is a log line. **Close with:** pick a consequence per victim type (injury/death for citizens and the psychiatrist, gang loss for a brother, etc.) booked through existing ledgers plus a chronicle entry that states it.

### F10 — P2 — the graduate's promised boons do not exist

Doctrine: a graduate can train new Jungen (double speed) and take solo executions (`doctrine/atlantis-jungen.md:359-375`). No mentor logic exists (`isGraduatedJunge` is used only to gate `jungeStrike` and the mission board, `jungeTargetOps.ts:352-358`, `jungenMissionBoard.ts:684-692`). The Mädchen's graduate gets an actual boon: legend `knife` (`madchenEngine.ts:115`) and +8 combat when leading troops (`madchenEngine.ts:65-68`). The Junge's graduation is a badge and a purse. **Close with:** a concrete stat bonus for the graduate, or trim these lines from the doctrine.

### F11 — P2 — counts and labels: read the engine, not the panel or the synthesis

The panel says "Four mind drills complete — Junge · Elite" (`JungenOperationsPanel.tsx:202-206`), which is currently true (F1). If F1 is closed, this string must switch to a rite count like the Mädchen's "Bloods {sealed}/4 · Drills …" (`MadchenOperationsPanel.tsx:127`). The Wave 114 synthesis' claim of four Jungen methods is wrong against `jungeTargetOps.ts:84-114`; future gate reviewers should not trust synthesis prose over the table. **Close with:** the F1/F6 fixes and corrected Wave-114 errata in the next synthesis.

### What is already strong (keep)

The enrolment bar is a real filter and split by sex (`jungenEngine.ts:95-110`); the psychiatrist die is seeded and bounded (`:262-315`); the darkness ledger is single-entry through `addJungenDarkness` (`:243-259`); target listing includes citizens, pets/beasts, other heirs, the consort and the hired psychiatrist (`jungeTargetOps.ts:222-265`); the Wave 115 method split is honest about the doctrine (`SchoolStrikePanel.tsx:45-53`); and the Junge-only machinery (vice sheet, gang, patron board) is well-specified — it simply has no door to the player yet.

## Wave-2 task

### W2-JUNGEN-CAREER-115-01 — make the Jungen career playable, and make its blade bite

- **Goal:** by the end of the next wave a Junge can, without touching the Mädchen's engines, (a) see and take a real
  action before Elite, (b) earn Elite only through four sealed mind rites, and (c) carry an act through to a
  consequence on the victim.
- **Files (one agent, disjoint from the other Wave-115 seats):** `src/game/jungenEngine.ts`,
  `src/game/jungeTargetOps.ts`, `src/game/saveSystem.ts` (jungen block only),
  `src/components/JungenOperationsPanel.tsx`, `src/components/SchoolStrikePanel.tsx`, new engine
  `src/game/jungenRites.ts`, new test `src/game/jungenCareer.test.ts`. Do not edit `madchen*` engines or the parity
  manifest.
- **Acceptance:**
  1. `jungenGraduationReady` requires four drills AND four sealed rites; `jungenEngine.test.ts:158-181` is updated
     with a rites-missing negative case; an old save with `graduated: true` and no rites still loads and displays
     without crashing (treated as un-graduated or legacy-marked — choose and document).
  2. Four pure verbs exist — Zersetzung, interrogation, torture (with technique), splicing — each writing a
     provenance-tagged `mindRites[kind]` record that survives `normalizeJungenRecord` round-trip; each has its own
     test, darkness/heat/deed booking, and a message.
  3. The UI shows four rite chips that can actually turn sealed, and the panel's graduation copy follows the gate
     (F1/F11).
  4. `jungeStrike`'s table and both panel headers agree: either the lethal/maiming outcome ships (target removed or
     marked, booked through `consumeSentient`/`recordRemains` and a deed/notoriety/chronicle line) or the copy is
     corrected to two non-lethal methods; a test covers a kill if kills ship.
  5. `firstDemolitionCycle` is written by a defined first act and gates the next ladder rung; a test asserts it is
     set exactly once.
  6. The darkness die is usable per the engine's own enrolment gate (fix UI at `SchoolStrikePanel.tsx:192`, or fix
     the engine — one of them), and the Junge panel displays Heat.
- **Verify:** `npm run lint` exit 0; focused
  `./node_modules/.bin/tsx --test src/game/jungenCareer.test.ts src/game/jungenEngine.test.ts src/game/jungeFairGame.test.ts`;
  existing `jungenMissionBoard` tests stay green.
- **Out of scope for this task:** wiring the mission board UI and the normalizer `missionBoard` fix (separate Wave-2
  task `W2-JUNGEN-BOARD-115-02`, owner `src/game/jungenMissionBoard.ts`, `saveSystem.ts` normalizer, a new
  `JungenMissionBoardPanel.tsx`), and any change to the Mädchen's engines or the keeper.
- **Runner-up / next:** `W2-JUNGEN-BOARD-115-02` — round-trip `missionBoard` in the normalizer, add the two
  handlers through PolityView/App, add the board panel, and a save round-trip test. It is the second half of the same
  career and can run in parallel because its files do not overlap this task's.

## Confidence

- **High** on the code facts: every claim about `jungenGraduationReady`, the missing rite writers, the Elite-gated
  UI, the two-method table with `removed: false`, the dropped `missionBoard`, the never-written `firstDemolitionCycle`,
  and the no-consequence seizure is anchored to a line read in this session.
- **Medium** on the diagnosis being complete: this seat compared the named areas (first blood, rites, Elite badge,
  keeper, fair-game strikes, mission board) and did not audit every Jungen-adjacent engine (e.g. the full
  `jungenMissionBoard.ts` body or the test suite) line by line.
- **Unverified:** this seat ran no app, no browser, no `npm test`, no `npm run lint`. Everything above is a static
  source read (existing test names as quoted); whether the in-flight Wave 115 edits to `SchoolStrikePanel.tsx` and
  neighbouring files change the gates above, and whether the panels render the disabled states in a live browser, is
  unverified. One adjacent file (`SchoolStrikePanel.tsx`) was modified at 07:32:44 with a Wave 115 comment and was
  read in that state.

---

**Read-only footer:** Only file written is this report (`docs/gamedev-team/wave-115/11-player-kinds.md`, task-165
scope). No app/tests/git changes; no command that mutates the repository was run.