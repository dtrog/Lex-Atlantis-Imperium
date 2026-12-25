# Wave 117 — Chemist: the black cabinet is a price list, not a loop

## Verdict

**FAIL — the Chemist's ingredients exist, but no mission consumes them.**

Read from the Chemist's angle, the doctrine describes one closed circuit: the player opens the Chemist's dosing tray, doses a Junge, and the dose sharpens the *next* named rite before it is spent (`doctrine/atlantis-jungen.md:221-235`); the fourth rite is a real Officina Generis splice with a beast donor, a living subject and a priced mutagen (`doctrine/atlantis-jungen.md:341-359`); the Magister Chemiae brews arena draughts for slaves and captives (`doctrine/office-practica.md:17-43`). Wave 116 shipped four hooks that look like this circuit from a distance — a dose table, a draught menu, a splicing seal, a sentient-hybrid breed — but they do not touch.

The dose is booked as permanent darkness at the moment of purchase (`src/game/jungenOperations.ts:168-169`), and nothing ever reads the pending record again (`src/game/types.ts:592-598`; `src/game/saveSystem.ts:1662-1672`). The splicing seal writes the heir's own id as both beast and subject, with an invented mutagen string and no cost (`src/game/jungenEngine.ts:331-337`), and the UI seals it with no proof at all (`src/App.tsx:3929-3944`; `src/components/JungenOperationsPanel.tsx:371-383`). The one code path that would attach a real target to a rite is gated behind graduation (`src/game/jungeTargetOps.ts:466-472`), while graduation requires all four rites (`src/game/jungenEngine.ts:146-151`) — so the mission-driven route can never seal the first rite. The Chemist is not required for any of it: the dosing tray checks only enrolment, stock and dinarii (`src/game/jungenOperations.ts:91,101-114`), not the office whose tray doctrine says it is (`doctrine/atlantis-jungen.md:221-224`).

Three doctrine features of the substance loop are entirely absent in code: dosing a target (dust in the rival's drink, nectar for a prisoner), the mid-fight dose, and the tongue-loosening dose of a torture subject (`doctrine/atlantis-jungen.md:237-241,293-315`). The Mädchen path carries no substance at all, and its one venom promise is a dead predicate (`src/game/madchenTraining.ts:147-152`). What is genuinely good: the substance numbers, price divisor, clamps and side-effects match doctrine to the digit (`src/game/jungenOperations.ts:52-56,109-123`); the Chemist draughts are implemented and feed the arena condition (`src/game/officePractices.ts:274-299,872`); and the eugenics theatre overlay with its glass gene-vats already exists to stage the splice (`src/components/EugenicsExperiment3D.tsx:438-452`). This seat's Wave-2 task takes the dose loop; the splice rebuild is seat 04's Wave-2 task and is not duplicated here.

Finding count: C1–C2 P0, C3–C5 P1, C6–C9 P2. Because seat 04 owns the splicing rebuild, the chemists' own Wave-2 lane is the dose/pending/office loop (C3, C5) with C1, C2 recorded as evidence for it.

What the doctrine loop looks like when it works:

1. The Chemist's tray opens only at Magister Chemiae; the player picks an enrolled Junge and a substance and pays `substance price × darkness / 20` (`doctrine/atlantis-jungen.md:221-235`).
2. The dose is pending, not spent: the darkness meter does not move at purchase (`src/game/types.ts:592-598` is the promised contract).
3. The Junge's next named rite is played as a mission in the 3D citadel — the camera goes to the target and the Zersetzung or torture resolves in the existing stage (`src/App.tsx:5318`), which should be able to show the dosed state (`src/components/Zersetzung3D.tsx:19-24` would need a prop).
4. On resolution the dose bonus and the rite's own rise are booked once and `consumedCycle` closes the entry (`src/game/jungenEngine.ts:339-362` books only the rise today).
5. Darkness then does its work: belief erosion and interrogation yield (`doctrine/atlantis-jungen.md:60-68`), seizure at 85 (`src/game/jungenEngine.ts:43`).
6. The fourth rite is a real Officina Generis operation on the eugenics theatre (the beast-lab hybrid, a paid mutagen, a consumed subject) as doctrine describes (`doctrine/atlantis-jungen.md:341-359,443-458`), not an instant button event.


## Evidence inspected

- `docs/gamedev-team/wave-117/00-brief.md` :7 question, :11-12 user directions, :34-37 known openings, :46-57 contract, :75 my seat row.
- `doctrine/atlantis-jungen.md` :60-68, :74-85 seizure, :118-127 four rites, :221-241 vice as weapon/tool, :293-315 combat and torture doses, :341-359 splicing, :363-365 graduation, :443-458 splice art, :500-501 links.
- `doctrine/jungen-manual.md` :64-70; `doctrine/atlantis-maedchen.md` and `doctrine/madchen-manual.md` (no substance mention anywhere); `doctrine/office-practica.md` :9, :17-23, :35-43, :83-84, :87.
- `src/game/jungenOperations.ts` read in full (:27, :52-56, :80-91, :95-133, :135-188, :191); `src/game/jungenEngine.ts` :34-58, :118-151, :154-224, :291-369, :375-391, :405-486, :563-683.
- `src/game/types.ts` :552, :563, :586-602, :627, :936-966; `src/game/saveSystem.ts` :845-847, :1469, :1633-1640, :1662-1672.
- `src/App.tsx` :3484-3486, :3904-3964, :4117-4152, :5304-5305, :5315, :5318; `src/components/PolityView.tsx` :4936, :7546, :7595-7605.
- `src/components/JungenOperationsPanel.tsx` :122-175, :261, :371-383, :429, :500-504; `src/game/jungenBoardUi.ts` :153, :160-190; `src/game/jungeTargetOps.ts` :455-476, :553-561.
- `src/components/Zersetzung3D.tsx` :19-24; greps of `src/game/jungeTargetOps.ts`, `src/game/jungenMissionBoard.ts`, `src/components/SchoolStrikePanel.tsx`, `src/components/MadchenStrikeCinematic3D.tsx` for vice/dose/substance/nectar/soma/chemo/poison.
- `src/game/viceEngine.ts` :18-27, :65-77, :95-111, :320, :367, :419, :564-616, :736, :784; `src/game/progressionGuide.ts` :314-325.
- `src/game/beastLabEngine.ts` :72, :263-304, :482-565; `src/game/diplomacyEngine.ts` :90-100; `src/game/raceEngine.ts` :155-156.
- `src/game/officePractices.ts` :195-203, :274-299, :872, :984-1028, :1135-1150; `src/game/civicRolesEngine.ts` :60-67, :367-383; `src/game/madchenTraining.ts` :49-52, :147-152.
- `src/components/EugenicsExperiment3D.tsx` :27-61, :438-452, :626-667, :691-716, :1031-1033; `src/game/eugenicsCinematic.test.ts` :43, :65-69.
- `src/game/jungenOperations.test.ts` :116-205, :269-283; suite names in `src/game/jungenEngine.test.ts`, `src/game/jungenBoardUi.test.ts` :248-330, `src/game/beastLabEngine.test.ts` :187-386, `src/game/diplomacyEngine.test.ts` :359-376.
- `scripts/gamedev-wave.mjs` :95-118, :216-309 (contract and title rule).

## Findings

### C1 — P0 — The splicing rite splices the heir into himself, free of charge

- **Evidence.** `src/game/jungenEngine.ts:331-337` fills `mindRites.splicing` from `proof.beastId || proof.targetId || heirId`, `proof.subjectId || heirId` and `proof.mutagenId || 'jungen_rite'`; `src/App.tsx:3929-3944` calls `performJungenRite(campaign, heirId, kind)` with no proof; `src/components/JungenOperationsPanel.tsx:371-383` passes only `(heir.id, nextStep.kind)`.

- **What happens.** Clicking the next-rite button on an enrolled Junge seals splicing with the heir as donor and subject, an imaginary mutagen id and zero cost, adds the full splicing rise of 20 darkness (`src/game/jungenEngine.ts:50-55,339-362`), and the rite counts toward graduation (`src/game/jungenEngine.ts:146-151`). No beast is checked out, no subject is consumed, no hybrid is created.

- **Meanwhile.** A real pure function exists — `hybridBreedSentient` (`src/game/beastLabEngine.ts:482-565`) requires the `genetic_splicing` tech, a tamed beast, a slave/heir/spouse, 300 DA, consumes the subject (`src/game/beastLabEngine.ts:515`) and pushes a hybrid pet (`src/game/beastLabEngine.ts:518-549`) — and the staging overlay is already mounted from `src/App.tsx:5304-5305`, fed by `src/App.tsx:4125-4152`. Neither is reachable from the Jungen rite.

- **Repro.** Enrol a Junge, drill four cycles, press the next-rite button four times (`src/components/JungenOperationsPanel.tsx:371-383`); the fourth seal reports success and graduation pays out (`src/game/jungenEngine.ts:195-224`) with no beast lab involved.

- **Fix.** Belongs to seat 04 (`docs/gamedev-team/wave-117/04-eugenicist-doctrine.md`, W2-EUGENICIST-117-01). A Jungen splice must go through the same beast-lab operation and only seal after it resolves.

### C2 — P0 — No rite can be earned through a real mission before graduation

- **Evidence.** `src/game/jungeTargetOps.ts:466-472` refuses `jungeStrike` for a non-graduate ("has not yet earned the Junge · Elite rank — the direct strike is a graduate's work"); `src/game/jungenEngine.ts:146-151` graduates only when `jungenRitesComplete(heir)` is true; the only auto-seal with a real target is inside the strike's success branch (`src/game/jungeTargetOps.ts:553-561`).

- **What happens.** The mission-driven seal is unreachable while rites are missing, and the proof-less button is the only route to the four seals. So no first rite ever carries a real target; the Zersetzung/torture states recorded by `performJungenRite` default to the heir itself (`src/game/jungenEngine.ts:325-330`). The mission loop described in the user's direction (Wave 117 brief :11-12) is inverted: the UI first, the fiction never.

- **Repro.** With a fresh enrolled Junge who has no rites, open the Zersetzung strike: `jungeStrike` returns the refusal at `src/game/jungeTargetOps.ts:466-472`. Only `src/App.tsx:3932` can seal.

- **Fix.** The rite seal should be a consequence of the resolved mission (strike success or board mission outcome), not a prerequisite gate; the graduate-only rule can guard the strike but then the first four rites need the mission path opened, or the strike gate relaxed for the current next rite.

### C3 — P1 — A bought dose is never spent; the darkness is booked at purchase

- **Evidence.** `src/game/jungenOperations.ts:168-169` calls `addJungenDarkness(withDose, heirId, spec.darkness)` inside `doseJungeVice`; the record promises the opposite (`src/game/types.ts:592`: "the dose is spent when that rite next resolves", `:597-598` `consumedCycle` missing while pending). Grep of `consumedCycle` in `src` matches only `src/game/types.ts:598`, `src/game/saveSystem.ts:1671-1672` and `src/game/jungenOperations.test.ts:132`; the only reader of `viceDoses` is `src/game/jungenBoardUi.ts:170-171` (usedThisCycle). `performJungenRite` (`src/game/jungenEngine.ts:291-369`) never touches `viceDoses`.

- **What happens.** Nectar's +6 is on the darkness meter immediately and permanently; the next Zersetzung gets no special bonus and the record never closes. The same for Soma +4 and Dust +8 (`src/game/jungenOperations.ts:52-56`).

- **Impact.** Darkness is the seizure meter. Buying a dose at darkness 80 puts the heir at 86, over the 85 threshold (`src/game/jungenEngine.ts:43`), and `checkJungenShadowSeizure` — called from `stepCycle` at `src/game/strategyEngine.ts:4833` — can seize him at the cycle roll before the rite the dose was bought for is ever performed. The player pays a substance price computed from the *pre-dose* darkness (`src/game/jungenOperations.ts:109-111`) for a bonus that is already embedded in the meter.

- **Also.** The engineering excuse — "one dose a cycle" (`src/game/jungenOperations.ts:96-99`, label `src/components/JungenOperationsPanel.tsx:135-137`) — is not in doctrine, which sets the duration by rite: 1 mission, 1 interrogation, 1 torture act (`doctrine/atlantis-jungen.md:228-230`). The test suite encodes the gap: `src/game/jungenOperations.test.ts:132` asserts `consumedCycle` is `undefined` "pending until its rite resolves" and no test ever resolves it.

- **Fix.** Is this seat's Wave-2 task (below).

### C4 — P1 — Vice as a weapon against a target, in the fight and in the torture cell, is missing

- **Evidence.** `doctrine/atlantis-jungen.md:237-241` (dust in a rival's drink: −15 on the Zersetzung psyche roll; nectar slipped to a prisoner: resistance −30%; DA cost halved because the Chemist's lab supplies it; the Junge's own dependence rises by half a normal dose); `:293-299` mid-fight dose for a one-turn stat spike; `:301-315` dosing a torture subject for tongue-loosening. Grep of `src/game/jungeTargetOps.ts` and `src/game/jungenMissionBoard.ts` for vice/dose/substance/nectar/soma/dust returns nothing; `Zersetzung3DProps` has only target and technique fields (`src/components/Zersetzung3D.tsx:19-24`); `src/components/SchoolStrikePanel.tsx` and `src/components/MadchenStrikeCinematic3D.tsx` do not mention a substance either.

- **What happens.** All chemicals flow one way, heir → own meter. The "chemist's lab supplies it, cost halved" rule (`doctrine/atlantis-jungen.md:240`) has no implementation, because there is no target-dosing action at all. The 3D Zersetzung stage has no prop through which a dosed target could be shown, so the in-world mission the wave asks for (`docs/gamedev-team/wave-117/00-brief.md:12`) cannot depict the Chemist's contribution yet.

- **Repro.** Nothing to press: no UI control, no engine function, no test names target dosing (grep above).

- **Fix.** Later wave: add `doseTargetVice(campaign, heirId, targetId, substance)` as a pending record mirrored from C3's pending-dose design, apply its modifiers inside the Zersetzung/interrogation/torture resolvers, halve the DA price when the Chemist office is held, and pass a `dosed` field to the 3D stage (`src/components/Zersetzung3D.tsx:19-24`).

### C5 — P1 — The Chemist is not in the dosing loop; the tray is open to any enrolled Junge in any rank

- **Evidence.** `doseJungeVice` gates only on enrolment (`src/game/jungenOperations.ts:91`), stock (`:101-106`) and dinarii (`:112-114`); the panel renders `JungenDoseBlock` unconditionally for enrolled heirs (`src/components/JungenOperationsPanel.tsx:429`, block `:122-175`); `src/game/jungenBoardUi.ts:160-190` computes options from usedThisCycle, stock and cost. No `currentOfficeId`, `vice_economy` or rank check appears in the function or options builder.

- **What happens.** `viceState` is seeded for every campaign by `initialViceState` (`src/game/viceEngine.ts:95-111`, through `src/game/saveSystem.ts:845-847`): a neutral save starts with soma 12, nectar 6, dust 0 — enough to dose every Junge from turn one. `vice_economy` unlocks only at `hegemon` (`src/game/progressionGuide.ts:320-325`), and `buildDrugLab` does honour both gates (`src/game/viceEngine.ts:575-579` requires `vice_economy` and the Chemist/Imperator office, then 600 DA at `:580`). The gating pattern exists; it was simply never applied to the tray. Doctrine calls it "the Chemist's dosing tray" (`doctrine/atlantis-jungen.md:221-224`).

- **Repro.** Any new campaign, spouse or heir with `jungen.enrolled`, stock > 0: the tray shows three buttons (`src/components/JungenOperationsPanel.tsx:122-175`) with no Chemist in office.

- **Fix.** Is this seat's Wave-2 task (below): gate in the engine and mirror the reason in `jungenDoseOptions`.

### C6 — P2 — Three 'chemist' surfaces do not share a substance, a target or a name

- **Evidence.** (a) The Magister Chemiae office breeds draughts — Fury/Serenity/Clarity — for a living slave or war captive only (`src/game/officePractices.ts:195-203,274-299`), previewed by `previewChemistOutcome` (`:872`) and applied to slaves (`:1026-1028`) or prisoners (`:1135-1150`); no heir/Junge branch exists. (b) The vice economy defines soma/nectar/dust (`src/game/viceEngine.ts:23-27`) and `CHEMIST_DOSE_DEPENDENCE` (`:77`). (c) `civicRolesEngine`'s guild role `chemist` "Nocturne Distiller" gives +5 Energy/cycle and synthesises Aether Batch for +25 Energy and −8 Vice Heat (`src/game/civicRolesEngine.ts:60-67,367-383`).

- **What happens.** A player told "Chemist" meets three different things: an office menu that cannot touch a Junge, a vial stock with no office window, and a guild role whose service is energy. No code path turns a draught into a Junge dose or applies the doctrine's lab discount (`doctrine/atlantis-jungen.md:240`). It is a naming and information-architecture cost, not a crash.

- **Fix.** One Chemist hub: surface the black cabinet inside the office context, name the tray as Chemist's, and reuse the draught condition vocabulary for any later Junge effect.

### C7 — P2 — No mutagen exists as an object; the beast lab's splice ignores the doctrine's donor and subject lists

- **Evidence.** `mutagenId` is a free string written from a default (`src/game/jungenEngine.ts:336`) and typed into the record (`src/game/types.ts:563`); no mutagen item is defined in `viceState` (`src/game/viceEngine.ts:23-27`) and `BeastCompanion` has no tier (`src/game/types.ts:936-966`). `hybridBreedSentient` requires the `genetic_splicing` tech and 300 DA (`src/game/beastLabEngine.ts:493-499`; tech cost 340 DA + 90 energy at `src/game/diplomacyEngine.ts:90-100`), accepts *any* tamed beast (`src/game/beastLabEngine.ts:496-497`) rather than the five spectacle species (`doctrine/atlantis-jungen.md:344-346`), and accepts only `slave | heir | spouse` (`src/game/beastLabEngine.ts:304`) — not the prisoner or captured enemy the doctrine names (`doctrine/atlantis-jungen.md:347`). The Polity buttons hardwire the first slave, first heir and the spouse (`src/components/PolityView.tsx:7595-7605`).

- **What happens.** The 'dosage scaling with the beast's tier' (`doctrine/atlantis-jungen.md:347-348`) has no data to scale on: the cost is flat 300 DA regardless of which beast is chosen.

- **Fix.** Add a mutagen stock and a tier on tamed beasts; widen the target kinds; replace the three hardwired buttons with a picker. Belongs to seat 04's splice lane as data-model work.

### C8 — P2 — A finished hybrid does nothing the doctrine promises

- **Evidence.** After `hybridBreedSentient` pushes the hybrid into `pets` (`src/game/beastLabEngine.ts:549`) and records the deed (`:551`), the only other consumer of the `sentient_hybrid` mutation is a +4 speed line (`src/game/raceEngine.ts:155-156`).

- **What happens.** Doctrine gives the hybrid three uses — arena unleashing +15 fervor, Zersetzung terror weapon −30 target confidence, Domus pet +5 fear (`doctrine/atlantis-jungen.md:355-359`). None is wired: grep for the mutation elsewhere is empty (`src/game/beastLabEngine.ts:518-538` is where it is born).

- **Fix.** A small follow-up in the same lane: expose the pet's `sentient_hybrid` mutation to the arena fervor and Zersetzung confidence hooks, and add a Domus fear tick.

### C9 — P2 — The Mädchen path has no substance, and the only venom promise is a dead predicate

- **Evidence.** `madchenVenomUnlocked` (`src/game/madchenTraining.ts:147-152`) is exported against the Venom discipline boon ('Level 1 unlocks the poisoning outcome for covert work', `:49-52`) and is not referenced by any other module (grep); `src/components/SchoolStrikePanel.tsx` and `src/components/MadchenStrikeCinematic3D.tsx` contain no vice/substance/poison identifiers. `doctrine/atlantis-maedchen.md` and `doctrine/madchen-manual.md` mention no substance either; the vice loop is Junge-only by canon (`doctrine/atlantis-jungen.md:221`).

- **What happens.** The asymmetry is doctrine-correct for vice, but it leaves the Chemist with no Mädchen surface at all; the dangling Venom boon promises a poisoning outcome that has no engine branch (grep of the Mädchen operation modules for `poison`).

- **Fix.** Either implement the Venom poisoning outcome or stop advertising it; and decide whether the Chemist should be the vector for it, which would give the office a second school to serve.

### The Chemist on screen in the 3D citadel — what exists, what a dosed mission would need

- The Zersetzung stage takes no substance state: `Zersetzung3DProps` is `{ targetName, techniqueId, techniqueName, onClose }` (`src/components/Zersetzung3D.tsx:19-24`), and it is mounted from `src/App.tsx:5318` alongside the Mädchen cinematic at `src/App.tsx:5315` rather than from the citadel's own frame. That is the same viewport gap seats 06 and 08 report; for the Chemist the missing piece is the `dosed` flag and the substance label fed from the resolving rite.
- The splice stage is the closest ready asset. `EugenicsExperiment3D` already has glass gene-vats and a phase timeline (`src/components/EugenicsExperiment3D.tsx:438-452,27-61`) and is mounted as the sentient-hybrid overlay from `src/App.tsx:5304-5305`, fed by `src/App.tsx:4125-4152`. Doctrine's splice art — cyan ring, mutagen drip, violet-to-black glyph (`doctrine/atlantis-jungen.md:443-458`) — is an art detail on that existing stage (`src/components/EugenicsExperiment3D.tsx:438-452`), not a new scene.
- A Chemist's own in-world beat (the alembics pavilion, `doctrine/office-practica.md:87`) has no 3D scene in this seat's reading. The Chemist's visible contribution to a mission is the dose marker on the target and the draught condition in the arena (`doctrine/office-practica.md:83-84`), not a new set.
- Net staging ask for this lane: no new asset. A `dosed` prop on the Zersetzung/interrogation/torture stage and the eugenics theatre reused for the splice rite; the camera-jump work itself belongs to the staging seats.

### Test gaps

- `src/game/jungenOperations.test.ts:116-205` tests purchase, side effects, the per-cycle refusal and pricing; no test performs a rite or asserts consumption, and `:132` fixes the opposite expectation (`consumedCycle` undefined).
- No test asserts that a Junge splice produces a hybrid or consumes a beast and subject; `src/game/jungenOperations.test.ts` and the Jungen engine tests stop at the seal record.
- `src/game/jungenBoardUi.test.ts:248-330` covers the tray states (stock, cost, used this cycle) but not any Chemist-office gate, because none exists to test.

### What is already strong (do not rebuild)

- **The dosing arithmetic is doctrine-exact.** `JUNGEN_DOSE_TABLE` (`src/game/jungenOperations.ts:52-56`) carries Nectar +6/−4/+12 dependence, Soma +4/−2, Dust +8/−8/−10 ethical, matching `doctrine/atlantis-jungen.md:228-230`; cost is `price × darkness / 20` via `JUNGEN_DOSE_COST_DIVISOR = 20` (`src/game/jungenOperations.ts:27,109-111`); psyche, dependence and ethical debt are clamped (`:116-123`), stock and DA are deducted (`:135-166`), and a dose still records its full bonus when darkness saturates (`src/game/jungenOperations.test.ts:137-142`).

- **The Chemist office draughts are real.** Three tinctures, target validation, preview, the two-dose/condition rule and the war-captive path all exist (`src/game/officePractices.ts:195-203,274-299,872,1026-1028,1135-1150`) and the arena reads conditions (`doctrine/office-practica.md:83-84`).

- **The splice stage is already built.** `EugenicsExperiment3D` has glass gene-vats (`src/components/EugenicsExperiment3D.tsx:438-452`), a sentient mode and a phase timeline (`:27-61,626-667`), and App mounts it as a full overlay (`src/App.tsx:5304-5305`). The pure breed function with subject consumption and a deterministic hybrid exists (`src/game/beastLabEngine.ts:482-565`). Only the Jungen rite does not use them (C1).

- **Graduation pays as doctrine says.** 30 DA and +5 glory on graduation, once (`src/game/jungenEngine.ts:37-38,195-224`; `doctrine/atlantis-jungen.md:363-365`).

## Wave-2 task

### Make a bought Junge dose stay pending and spend itself on its named rite, with the tray gated to the Chemist office

Turn the black cabinet from a permanent-darkness shop into the loop doctrine describes. In `doseJungeVice` (`src/game/jungenOperations.ts:80-188`) stop calling `addJungenDarkness` at purchase (`:168-169`); append the `viceDoses` entry as still pending and keep the side-effects, cost and stock deduction. Replace the one-dose-per-cycle refusal (`:96-99`) with a rule of at most one pending dose per rite kind — doctrine sets the duration per rite (1 mission, 1 interrogation, 1 torture act, `doctrine/atlantis-jungen.md:228-230`), not per cycle. Consume the dose inside `performJungenRite` (`src/game/jungenEngine.ts:291-369`): when a rite resolves, find the oldest pending entry whose `mission` equals that rite kind and has no `consumedCycle`, add its `bonus` in the same `addJungenDarkness` call as the rite's own rise, and set `consumedCycle` to the resolving cycle; leave other entries pending. Route every seal through this — the panel button (`src/components/JungenOperationsPanel.tsx:371-383`), the strike auto-seal (`src/game/jungeTargetOps.ts:553-561`) and any future call. Gate the tray (`src/components/JungenOperationsPanel.tsx:122-175,429`) on holding the Chemist office or passing the `vice_economy` stage gate, mirroring `src/game/viceEngine.ts:575-579` and `blockedViceAction` (`:18-21`); re-check the same condition inside `doseJungeVice` so the engine is authoritative, and surface a clear refusal in `jungenDoseOptions` (`src/game/jungenBoardUi.ts:160-190`). Files: `src/game/jungenOperations.ts`, `src/game/jungenEngine.ts`, `src/game/jungenBoardUi.ts`, `src/game/jungenOperations.test.ts`, `src/game/jungenEngine.test.ts`, and the panel/App wiring as needed (`src/components/JungenOperationsPanel.tsx`, `src/App.tsx`).

**Acceptance.** (1) A Nectar dose taken in cycle N leaves `heirJungenDarkness` unchanged until the next Zersetzung rite resolves; that rite books its own rise plus exactly +6 once and the entry's `consumedCycle` is N. (2) A dose whose `mission` is another rite stays pending and unconsumed; save/reload keeps both pending and consumed entries intact (the loader already round-trips `consumedCycle` at `src/game/saveSystem.ts:1662-1672`). (3) `doseJungeVice` refuses, with a message, when the campaign has neither the Chemist office nor an unlocked `vice_economy`; the tray is hidden or disabled with the same reason. (4) `dose still records full Dust bonus`-style saturation still holds; the test that currently asserts `consumedCycle` is `undefined` (`src/game/jungenOperations.test.ts:132`) is replaced by one that performs the matching rite and asserts the consumption; `npm test` is green.
**Out of scope.** Rebuilding the splicing rite, beast donor/subject/mutagen selection and the hybrid breed (seat 04's W2-EUGENICIST-117-01, `docs/gamedev-team/wave-117/04-eugenicist-doctrine.md`); target dosing, mid-fight dose and torture-subject dose (C4); Mädchen venom (C9); any new 3D asset or camera work.

## Confidence

- **High on the code facts.** Every claim above cites a line read in this working tree during the seat; the dose numbers, guards, branches and wiring were read directly in `src/game/jungenOperations.ts`, `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/game/types.ts`, `src/game/saveSystem.ts` and the cited UI files.
- **Medium on runtime behaviour.** The seizure sequence (80 → 86 → threshold 85 at the next `stepCycle`) is derived by reading `src/game/jungenEngine.ts:43,563` and `src/game/strategyEngine.ts:4833`; it was not observed in a running campaign.
- **Unverified by execution.** This seat did not run `npm test`, the app, an E2E path or the wave gate before writing this file, and did not play a Junge to Elite; the Wave 116 test floor (283 files / 2962 cases) is taken from the brief, not re-measured. `grep`-only absences (no vice references in the target/strike/Zersetzung files; `madchenVenomUnlocked` having no other caller) are stated as greps, not as proofs of unreachability by reflection.
- **Unverified by design.** Whether the lead adopts my pending-dose semantics (one pending per rite kind) over the shipped one-per-cycle cap is a canon call; art, audio and the in-world camera staging are other seats' lanes. Seat 04's report was read only for its Wave-2 title to avoid a duplicate; no other seat's findings are relied on.
- **What would raise confidence.** A unit test that doses, performs the matching rite, and asserts the darkness delta and `consumedCycle`; a browser run showing the tray disabled without the Chemist office; a save/reload round-trip of a pending dose.

Only file written is this report. No app/tests/git changes.
