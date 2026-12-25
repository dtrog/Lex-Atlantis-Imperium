# Wave 115 — Gameplay + Onboarding Review

Seat 02 · task-156 · read 2026-12-25 (CET) · `HEAD e02c749`, worktree dirty (pre-wave) · read-only review of `doctrine/atlantis-jungen.md` against the shipped code. Question: *does the first ten minutes of the Jungen path work, and does the doctrine's fantasy — cunning sons, gangs of the mind, shadow before the word — reach the player?* Comparison baseline: the Mädchen flow, which shares the same rooms and rules.

## Verdict

**NOT READY — the engine is real, the player's path is a rumour.** Everything the doctrine sells is either (a) built but unreachable, or (b) absent with the UI still advertising it. A player can enrol a second son, pay the psychiatrist, roll the darkness die and press two strike buttons — and then nothing in the game ever asks anything else of him, tells him he can, or notices when he breaks someone. The four rites are cosmetic, the gang does not exist, and the Wave-113 mission board has zero callers. What exists is excellent: a thorough, deterministic engine and a genuinely unusual fantasy. The gap is wiring and truthfulness, not invention.

| Question | Verdict | One-line reason |
|---|---|---|
| Can a new player discover the Jungen? | Barely | In the in-game docs only (`DOCUMENTATION.md:47`); the 3D figure opens a generic Polity page; the guide never says the word "Jungen" (0 hits in `progressionGuide.ts`) |
| Can a player start in the first ten minutes? | No | `lineage` subtab exists only from stage `domus` (`progressionGuide.ts:259-273`); first son is always the *second* child |
| Can a player do a Junge's work? | No | Wave-113 mission board has no consumer in `src` (only an `heirJungenHeat` import); `missionBoard` is dropped by save normalisation |
| Does the doctrine's promise match the payoff? | No | Rites unsealed forever; gang has no writer; strike lowers affinity only; seizure changes narration, not the victim; stale "four methods" copy |
| Is the shared engine underneath sound? | Yes | Pure, seeded, documented, unit-tested; Wave-115 method split correctly implemented in `SCHOOL_METHODS` |

| Area | Grade | Note |
|---|---|---|
| Onboarding & discoverability | D | No guide step, no notification, no drawer entry point |
| First-ten-minutes reachability | F | Requires Domus stage, a spouse, two births and 100 DA before a son can be considered |
| Mission loop | D — engine A, wiring F | A complete board engine that no code path can ever show |
| Feedback & consequence | D | Player action changes a number on the boy, not the world or the victim |
| Copy truthfulness | C− | Winning new palette lands, but the summary paragraph still lists assassinate/humiliate and the psychiatrist is "himself" |
| Doctrine & docs | A− | In-game Documentation already serves the whole doctrine |

## Evidence inspected

Read in full: `doctrine/atlantis-jungen.md`, `doctrine/madchen-first-blood-to-knife.md` (comparison baseline), `src/game/jungenEngine.ts`, `src/game/jungenMissionBoard.ts`, `src/game/jungenOperations.ts`, `src/game/jungeTargetOps.ts`, `src/game/madchenExecutions.ts` (target list), `src/components/JungenOperationsPanel.tsx`, `src/components/SchoolStrikePanel.tsx`, the Jungen branch of `src/game/progressionGuide.ts`, `normalizeJungenRecord` in `src/game/saveSystem.ts`, the World3D entity table in `src/components/ImperiumWorld3DView.tsx`. Read the Wave-113 board report (`docs/gamedev-team/wave-113/01-jungen-board.md:62-86`) and Wave-114 simplified-UI report for the wiring asks that were never fulfilled.

Executed probes (no repo file written; inline `tsx -e`, read-only):

- `getAllowedPolitySubTabsForStage` on `'vetting'`, `'citizen'`, `'domus'` → `[]`, `['overview','citizens','offices','chronicle']`, adds `'lineage'` only at `'domus'` (`progressionGuide.ts:259-273`).
- `heirGenderForOrdinal(1)` → `female`, `(2)` → `male` (`lifeSimEngine.ts:1249-1251`).
- 4 000-seed simulation of the exact `heir` stat roll (`lifeSimEngine.ts:1306-1312`), spouse mind 6/6, player intellect/cunning 6/6 (identical result at 7/7 and 8/5 because of rounding buckets): a second son clears `intellect + cunning ≥ 16` (`jungenEngine.ts:31`) at **75.3 %** Jurisprudence, **76.7 %** Intrigue, **59.7 %** Commerce, **24.6 %** Martial.
- Greps: importers of `jungenMissionBoard` outside tests = 1 (`jungeTargetOps.ts:31`, for `heirJungenHeat`); `missionBoard` references outside engine/types/save = **0**; callers of `doseJungeVice` outside its file = **0**; `tests/e2e` files matching `jungen` = **0**; `Jungen` in `progressionGuide.ts` = **0**.
- `grep "sealed: true"` / writers of `mindRites` and `firstDemolitionCycle` beyond init+normalise = none.

Anchors were read at `HEAD e02c749`; no browser, server or E2E was started.

## Findings

| ID | Sev | Finding | Key anchor(s) |
|---|---|---|---|
| F-01 | **P0** | Wave-113 mission board is dead code: no UI, no App handler, no save persistence | `jungenMissionBoard.ts:646,815,881`; `jungeTargetOps.ts:31`; `saveSystem.ts:1466-1578` |
| F-02 | P1 | Four mind rites are never sealed; graduation is a 4-cycle timer | `jungenEngine.ts:124-128,155,211-225`; `JungenOperationsPanel.tsx:159-177` |
| F-03 | P1 | The gang of brothers does not exist — field initialised, never written | `jungenEngine.ts:44,157,323-329`; `saveSystem.ts:1531` |
| F-04 | P1 | Onboarding guide has zero Jungen steps (Mädchen has four branches) | `progressionGuide.ts:623-713` |
| F-05 | P1 | Not reachable in ten minutes: Domus gate → Magistrate gate → spouse → daughter first → 100 DA → 16-mind roll | `progressionGuide.ts:169-213,259-273`; `lifeSimEngine.ts:1249-1251,1270-1273`; `jungenEngine.ts:31,95-110` |
| F-06 | P1 | "Break the mind" leaves the victim unchanged; seizure writes narration only | `jungeTargetOps.ts:286-332`; `jungenEngine.ts:347-416` |
| F-07 | P1 | Copy advertises four methods (assassinate/humiliate) that Jungen do not have; "psychiatrist himself" | `JungenOperationsPanel.tsx:249-250`; `SchoolStrikePanel.tsx:239-243`; `SchoolStrikePanel.tsx:48-53` |
| F-08 | P2 | Target dropdown renders `t.detail`, but `jungeTargetList`/`madchenTargetList` return `kind` → "Name · " blank | `SchoolStrikePanel.tsx:153-156`; `jungeTargetOps.ts:53-57`; `madchenExecutions.ts:301-305` |
| F-09 | P2 | Darkness die locked for enrolled non-Elite in UI though the engine allows it | `SchoolStrikePanel.tsx:188-203`; `jungeTargetOps.ts:185-219` |
| F-10 | P2 | The only 3D Junge figure opens Polity with no anchor; its outfit text contradicts the doctrine palette | `ImperiumWorld3DView.tsx:1189-1207` |
| F-11 | P2 | No E2E covers any Jungen surface; only unit tests exist | `tests/e2e` (0 `jungen` files) |

### Doctrine promise vs shipped behaviour (one line each)

| Doctrine promise (§ of `doctrine/atlantis-jungen.md`) | Shipped behaviour | Status |
|---|---|---|
| A son with intellect + cunning ≥ 16 may be sent; sons only (35-56) | `hasJungenPotential` enforced (`jungenEngine.ts:95-110`); enrolment CTA in the family card (`PolityView.tsx:4785-4789`) | Built, but gated behind Domus + 2nd child |
| Four sequential mind rites, each unlocks a repeatable verb (104-127) | `mindRites` never sealed; no rite verbs; graduation = 4 drill cycles | **Missing** |
| Gang of up to 4 brothers, one-click CTA, call-in boosts (129-148) | `gang: []` never written; `JUNGEN_MAX_GANG` unused; no UI | **Missing** |
| 4 petitions / 4 patron classes, 5 methods, outbid, heat, perks (150-215) | Full Wave-113 engine; zero call sites; save drops `missionBoard` | **Built, unreachable** |
| Vice dosing as the vice lane (217-239) | `doseJungeVice` has 0 callers | **Built, unreachable** |
| Psychiatrist: d6 + 3, four sessions, darkness cost (89-101) | `treatJungen` wired (`App.tsx:3793`; `jungenEngine.ts:273-315`) | Built, wired |
| Darkness meter; above 85 a seizure takes a victim to the Asylum a husk or tortured to death (72-83, 217-239) | Seizure fires from `checkJungenShadowSeizure`, but only writes records/chronicle/briefing; victim state unchanged | **Narration only** |
| Zersetzung breaks the mind; torture breaks the body (31-33, 68-80) | Affinity −6 / −15; `removed: false` always | **Narration only** |
| Elite after all four rites + 30 DA + 5 glory (359-374) | Auto-graduate at 4 cycles; 30 DA + 5 glory paid | Wrong gate |
| A guide or route leads the player to the Concilium | No guide step; the 3D figure opens generic Polity | **Missing** |

### The first ten minutes, step by step (read from code)

1. New campaign at `vetting`: Polity subtabs are `[]`; the Jungen panel does not exist yet.
2. Pass vetting → `citizen`: subtabs `overview, citizens, offices, chronicle`; still no `lineage`.
3. The guide's text in this window is the Mädchen/Domus ladder; the word "Jungen" never appears.
4. Reach `domus` (requires vetting + Magistrate + spouse/heir/courtship/rank 3/dominance 28): `lineage` finally appears and with it `<JungenOperationsPanel>` at `PolityView.tsx:4910`.
5. Marry, then welcome a first child: 50 DA and a daughter — she cannot be a Junge (`heirGenderForOrdinal`, `lifeSimEngine.ts:1249-1251`).
6. Welcome a second child: another 50 DA; now a son. His mind clears 16 depending on doctrine focus (probe: 24.6 % Martial … 76.7 % Intrigue with mind-6 parents).
7. If eligible, `hasJungenPotential` shows the enrol CTA inside the heir card (`PolityView.tsx:4785-4789`). Enrol; the panel shows the darkness meter, psychiatrist, four unsealed rite chips, a die the UI locks until Elite, and a two-button strike palette.
8. Advance four cycles → Elite (30 DA + 5 glory) with the rite chips unchanged. The guide still says hold a Domus rite.
9. There is no next step: no petition, no gang, no guide line. The panel's only remaining advice is to strike someone, and striking someone changes only the boy's affinity numbers.

### F-01 (P0) — the board a Junge lives on cannot be reached
`jungenMissionBoard.ts` ships `ensureJungenMissionBoard` (:646), `jungenMissionCanServe` (:708), `outbidJungenMission` (:815) and `resolveJungenMission` (:881) — 4 petitions, 5 methods, weighted patronage bid, bribes, escalation, perks. No component or `App.tsx` handler calls any of them: the only non-test importer of the file is `jungeTargetOps.ts:31`, which takes `heirJungenHeat` for heat maths. `missionBoard` never appears in `src` outside engine/types/`normalizeJungenRecord`; that normaliser (`saveSystem.ts:1466-1578`) rebuilds the record from a field whitelist and does not carry `missionBoard`, so even a hand-set board would vanish on reload. `doseJungeVice` (`jungenOperations.ts:80`) likewise has no caller. The Wave-113 report's "Wiring asks" (`wave-113/01-jungen-board.md:62-86`) name the exact missing props and handlers — they were never added. **Impact:** the doctrine's core loop (choosing among methods and patrons for a boy's career) is 0 % playable; players see a darkness meter and two buttons and nothing else.
**Fix:** wire the board in `JungenOperationsPanel`/`PolityView`/`App.tsx` and normalise `missionBoard` — Wave-2 task below.

### F-02 (P1) — the four rites are a decoration, Elite is a timer
`JungenRecord.mindRites` is initialised `{}` (`jungenEngine.ts:155`), read by the panel (`JungenOperationsPanel.tsx:102,159-177`) and normalised (`saveSystem.ts:1474-1512`). No engine writer sets any rite to sealed; `firstDemolitionCycle` is read nowhere. Graduation only checks `trainingCycles >= JUNGEN_TRAINING_CYCLES` (`jungenEngine.ts:124-128`), awarded automatically by `stepJungenTraining` (:211-225) from the cycle step `checkJungenShadowSeizure(stepJungenTraining(withKeeper))` (`strategyEngine.ts:4833`). The engine comment (`jungenEngine.ts:227-231`) admits the rites "will be required by the rites lane when those verbs are wired". **Impact:** every graduate passes with four permanent `◇ Zersetzung · unsealed` chips on screen — the UI tells the player there are four rites and then contradicts itself by turning him Elite without them. Doctrine ("all four rites", §Elite) is unmet.

### F-03 (P1) — no gang is ever formed
`gang: []` is the only write (`jungenEngine.ts:157`). Reads exist only in `pickJungenSeizureVictim` (:323-329) and `saveSystem.ts:1531`; `JUNGEN_MAX_GANG = 4` (:44) is unused. There is no recruit verb, no CTA, no call-in boost, and no display of gang members. **Impact:** the doctrine's central social image — one boy and three brothers, "many against one", the gang's call-in powers — has no entry point even after Elite.

### F-04 (P1) — the guide never says "Jungen"
`progressionGuide.ts:623-713` contains only Mädchen branches (drilling; Elite blood rites; eligible "Send her to the Atlantis Mädchen" pointing at `madchen-operations-panel`/`domus-heir-card`/`madchen-blood-rites`). With an heir present and no Mädchen step pending, the guide falls through to **"Hold a rite in the Domus Hub"** (:710-713) — shown to a player whose son is eligible for the Concilium. There is no `jungen-panel` anchor in any component. `grep "Jungen" src/game/progressionGuide.ts` = 0 (the only shadow word is the rank name "Concilium Umbrae" at :749). **Impact:** the game's own onboarding sends every player down the Domus-rites path and never mentions the parallel school; discovery depends on scrolling the lineage column and noticing a card.

### F-05 (P1) — the first ten minutes cannot include a Junge
Chain, each link read and two probed: the family/lineage subtab (home of `<JungenOperationsPanel>` at `PolityView.tsx:4910`) appears only at stage `domus` (`progressionGuide.ts:259-273`; probe ✓). `deriveProgressionStage` (:169-213) requires vetting done, a Magistrate requirement (rank ≥ 2, dominance ≥ 26 or cycle ≥ 3), then either a spouse, an heir, a courtship, rank ≥ 3 or dominance ≥ 28. `welcomeHeir` refuses without a spouse (`lifeSimEngine.ts:1260-1262`); `heirGenderForOrdinal` makes the first child always a daughter and the first son always birth #2 (:1249-1251; probe ✓); each heir costs 50 DA (:1270-1273). So the earliest Jungen candidate costs two births / **100 DA** and two cycles, and still fails the mind standard 24.6 % of the time under Martial (probe above). **Impact:** the "first ten minutes" of the doctrine are not reachable by construction; a new player meets no Junge content at all in that window, and by the time Domus unlocks the guide is still describing Mädchen and Domus rites.

### F-06 (P1) — nobody is actually broken
`jungeStrike` succeeds into `applyStrikeSuccess` (`jungeTargetOps.ts:286-332`), which only applies a relationship-affinity delta (−6 Zersetzung, −15 torture; `RELATIONSHIP_DELTA` :117-120), heir affinity, pet loyalty or spouse grievance, plus global `propagandaBelief` counters, and returns `removed: false` unconditionally (:331; comment :285 "a Junge strike never removes its target"). `checkJungenShadowSeizure` (`jungenEngine.ts:347-416`) only increments darkness/operations, appends a `polityChronicle` entry and sets `markusBriefing`; the chosen victim's state is never altered. No asylum, no death, no per-target psyche or belief. **Impact:** the doctrine's promised outcomes — a husk sent to the Asylum, a target tortured to death, a mind bent by Zersetzung — do not exist. The player reads "Zersetzung lands" while the target carries on unchanged; this is the single biggest break in the fantasy after the unwired board.

### F-07 (P1) — the palette copy is stale and contradicts the buttons
Both the Jungen panel (`JungenOperationsPanel.tsx:249-250`) and the shared panel (`SchoolStrikePanel.tsx:239-243`) still print *"Four methods answer: assassinate, Zersetzung, torture, humiliate"*, and the psychiatrist is "the psychiatrist himself" (doctrine: she/her). The code the player uses has since Wave 115 only two Jungen methods (`SCHOOL_METHODS`, `SchoolStrikePanel.tsx:48-53`; `JUNGE_STRIKE_METHODS`, `jungeTargetOps.ts:84-87`: `zersetzung` cost 60 / 55 % / darkness 10 / heat 8; `torture` cost 90 / 50 % / darkness 12 / heat 15), so the text promises two buttons that do not render (assassinate, humiliate are Mädchen-only). **Impact:** a player wanting a clean kill is told he can assassinate and finds no such button; the first read of the palette is wrong.

### F-08 … F-11 (P2) — small breaks on the same surface
- **F-08** `SchoolStrikePanel.tsx:153-156` renders `{t.name} · {t.detail}`, but `jungeTargetList` returns `{id,name,kind}` (`jungeTargetOps.ts:53-57`; pushes :236-261) and `madchenTargetList` returns the same shape (`madchenExecutions.ts:301-305`). Every option shows a trailing blank; Citizen/Pet/Beast/Family/Consort/Psychiatrist cannot be told apart when names collide. Bridge casts (`SchoolStrikePanel.tsx:65-79`) hide the type mismatch.
- **F-09** the darkness-die button is `disabled={!elite}` (`SchoolStrikePanel.tsx:188-203`), while `rollJungeDarkness` only requires `enrolled` (`jungeTargetOps.ts:194-201`); the panel comment (:226) wrongly says the engine refuses before graduation. For the 4 drill cycles the one verb that works without a strike is locked.
- **F-10** the 3D entity `entity_jungen_umbra` (`ImperiumWorld3DView.tsx:1189-1207`) has `actionLabel: 'Open Civic Dossier'` and `actionTarget: { kind: 'theater', theater: 'polity' }` with no anchor — clicking the only visible Junge figure lands on the Polity overview, not the Jungen panel. Its description ("gold piping, crimson sash") contradicts the doctrine look (ink/basalt/soot, one shadow-violet thread; doctrine §Art direction).
- **F-11** `tests/e2e` has no `jungen*` file; unit suites exist (`jungenEngine.test.ts`, `jungenMissionBoard.test.ts`, `jungenOperations.test.ts`, `jungeFairGame.test.ts`, `jungenStage.test.ts`). The panel and its bridges have never been exercised in a browser, which is consistent with F-08/F-09 surviving the Wave-115 rework.

### What already works (do not rebuild)

- **The doctrine is already in the game.** `DOCUMENTATION.md:47` lists `doctrine/atlantis-jungen.md`, and `/api/docs` scans the `doctrine/` directory (`server.ts:980-987`) — a player who opens Codex → Documentation can read the entire design; the gap is between that page and the play surface.
- **The engine is worth wiring.** `jungenMissionBoard.ts` is pure and hash-seeded, redraws its four petitions per cycle, gives explicit refusal strings, separates target classes, and weights the queue by patronage (`jungenMissionBoard.ts:1-31,595-676,708-730`); `jungenEngine.ts` has deterministic rules for enrolment, psychiatrist sessions (d6 + 3, 4-session cap, `:273-315`) and darkness — all with unit coverage.
- **The Wave-115 method split is in the code.** `SCHOOL_METHODS` (`SchoolStrikePanel.tsx:48-53`) and `JUNGE_STRIKE_METHODS` (`jungeTargetOps.ts:84-87`) restrict the Jungen palette to Zersetzung and Torture, with cost/chance/darkness/heat per method (`jungeTargetOps.ts:89-114`); only the surrounding copy disagrees (F-07).
- **The core Jungen callbacks are wired.** `onEnrollJungen` (`App.tsx:3783`), `onTreatJungen` (:3793), `onRollJungeDarkness` (:3887), `onJungeStrike` (:3900) are passed through `PolityView.tsx:4910-4915`; enrolment CTA at `PolityView.tsx:4785-4789`. The board handlers can mirror this pattern exactly.
- **Five unit suites already document the rules** (listed in F-11) — they are the specification the Wave-2 UI should be read against.

### Compared with the Mädchen ladder (the baseline that works)

The Mädchen flow shows what "reaching the player" looks like, and makes the Jungen gap sharper. Her doctrine is a priced, sequential ladder — Sabotage 45 DA / 15 bloodlust, Bombing 90 / 25, Assassination 150 / 40, each gate named and the refusal stating both numbers (`doctrine/madchen-first-blood-to-knife.md:11-21`), with bloodlust **earned first** in the arena (First Blood +22, later wins +8, cap 100; :22). Her UI surface is wired end to end: four guide branches point at her panel (`progressionGuide.ts:623-703`, anchors `madchen-operations-panel`, `madchen-blood-rites`, `domus-heir-card`), a shared strike palette with target `kind`s (`madchenExecutions.ts:301-305`), and an E2E family (`tests/e2e/madchen-*.mjs`). The Jungen have the opposite shape: a fully written rulebook with no route to it, no guide branch, no E2E, an earnt-currency substitute that is a single d6 roll, and two advertised rungs that do not exist. The practical lesson for Wave 2 is to **copy the Mädchen wiring pattern** (guide → anchor → panel → E2E), not to invent a new one.

## Wave-2 task

### W2-JUNGEN-VISIBLE-115-01 — Put the Jungen path on the guide and wire the board it names
Closes **F-01, F-04, F-07, F-08, F-09**. Sized for one implementer, one cycle.

**Goal.** A player with an eligible son is told so by the in-game guide, opens the Jungen panel from that step, graduates him, and can see and resolve one petition on the Wave-113 board; nothing on that surface promises a method that does not exist.

**Files.**
- `src/game/progressionGuide.ts` — add three Jungen steps after the Mädchen branches, each only when no earlier guide step applies and the heir passes `hasJungenPotential`/is enrolled: (1) "Send him to the Concilium Umbrae" → anchor `jungen-panel`; (2) "The Jungen are drilling — {cycles}/4" → anchor `jungen-panel`; (3) Elite → "Assign him his first shadow work" → anchor `jungen-board`. Extend `progressionGuideLayers.test.ts` for the new branches and the gender/first-child edge cases.
- `src/components/JungenOperationsPanel.tsx` — replace the stale summary with the two Jungen methods and correct pronouns; add a `jungen-board` section rendered for Elite showing four petitions with patron/class, target `kind`, method selects (only the five in `JUNGE_MISSION_METHODS`), the outbid CTA, the escalate toggle, `jungenMissionBoardLock(...).reason` and `jungenMissionCanServe(...).reason` as disabled-state text, and the reward line.
- `src/components/SchoolStrikePanel.tsx` — per-school copy from `SCHOOL_METHODS` instead of the fixed "four methods" sentence; target option label uses `t.kind ?? ''`; enable the roll button for any enrolled Junge (matching `rollJungeDarkness`).
- `src/components/PolityView.tsx` + `src/App.tsx` — new optional `onOutbidJungenMission` / `onResolveJungenMission` props and handlers mirroring the `onTreatJungen` shape at `App.tsx:3793`, calling `outbidJungenMission` / `resolveJungenMission` and toasting the message.
- `src/game/saveSystem.ts` — normalise `missionBoard` per the Wave-113 "Save normalisation ask" (`wave-113/01-jungen-board.md:83-86`): keep valid `cycle/offers/resolutions/perks/patronFavours`, drop malformed to `undefined` so the board redraws.
- new `tests/e2e/jungen-first-shadow.mjs` — the single focused E2E (below), registered like the existing `madchen-*.mjs` runs.

**Acceptance.**
1. With a seeded campaign holding an eligible second son at stage `domus`, the guide shows "Send him to the Concilium Umbrae" and clicking it reveals the Jungen panel (anchor present).
2. Enrol → guide shows drills 0/4; advance four cycles → the same boy is Elite and the guide points at `jungen-board`; no rite chip has to be sealed for this to happen (either the chips stop claiming a requirement or remain purely descriptive in this task).
3. The board renders four petitions for an Elite Junge, only the queue leader is enabled, one petition is resolved with a real method cost, the outcome is toasted, and the same state survives a save→reload via `normalizeJungenRecord`.
4. The Jungen palette renders **only** Zersetzung and Torture buttons; the rendered summary text contains neither "assassinate" nor "humiliate"; the psychiatrist is "she".
5. Every target option shows a non-empty kind label; the darkness die is clickable for an enrolled non-Elite.
6. `tests/e2e/jungen-first-shadow.mjs` passes, and the touched unit suites (`progressionGuideLayers`, `jungenEngine`, `jungenMissionBoard`, `jungeFairGame`) stay green.

**Out of scope (do not grow this task).** Sealing the four rites with actual engine verbs; a gang recruitment system; making strikes or seizures mutate victim state; vice dosing; 3D figure or Blender work; new doctrine text. Those are the runner-up below.

**Runner-up: W2-JUNGEN-TRUTH-115-02 — "Say what is true, do what is said."** Close the remaining honesty gaps in one pass: either seal each of the four mind rites in `jungenEngine` (or remove the four chip claims and re-word graduation), recruit up to 4 gang members and show them, and make `jungeStrike` / `checkJungenShadowSeizure` alter the victim (Asylum `husk` on a broken mind at minimum, death for torture) instead of only the boy's dark meter; wire `doseJungeVice` to one Chemist/treat entry point. Acceptance is state-based: victim record changes; panel shows 4 gang names; no graduate can hold an unsealed rite marker. This is larger than a single Wave-2 slot and should follow the visibility task so it is not solved with invisible code again.

## Confidence

**High** on reachability, wiring and copy: every claim is a direct read of the named lines, backed by greps and the stage/gender probes executed against the repo. **Medium-high** on the eligibility percentages: the 4 000-seed probe reproduces the exact `heir` roll from `lifeSimEngine.ts:1306-1312` and `hasJungenPotential` (`jungenEngine.ts:95-110`) with a fixed spouse mind of 6/6 and player intellect/cunning 6/6, but it is a simulation, not a playthrough through `welcomeHeir`.

**Unverified**
- No browser, dev server or E2E was run in this seat: visual placement of the Jungen card, the guide card and the 3D figure, and the actual click→toast flow, were only read from source. The F-08/F-09 runtime behaviour is inferred from props/JSX types, not observed on screen.
- No unit suite was executed here; "unit-tested" reflects the presence of the five `jungen*.test.ts` files, not a green run in this seat.
- Reachability timings ("two cycles", "ten minutes") are derived from the stage thresholds and endowment cost; actual cycle duration and the player's real DA income were not measured.
- "No external consumer" for the mission board is scoped to grep over `src/` (App/components/engines); scripts, docs or generated code outside `src` were not searched.
- The doctrine's own art-direction claims (palette, outfit) were not checked against the GLB; only the 3D entity description string was.

Read-only review: the only file written is this report (`docs/gamedev-team/wave-115/02-gameplay-and-onboarding.md`); no app, test, or git changes. Probes were inline `tsx -e` only.
