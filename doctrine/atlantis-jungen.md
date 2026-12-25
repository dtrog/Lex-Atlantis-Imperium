# The Atlantis Jungen — Cunning Sons, Gangs of the Mind

**Date:** 2026-12-25 · **Wave 109 design doc**  
**Counterpart:** [`docs/madchen-first-blood-to-knife.md`](madchen-first-blood-to-knife.md), [`docs/madchen-blood-rites.md`](madchen-blood-rites.md)  
**Existing engines:** `src/game/operativeEngine.ts` (Zersetzer operative, 11 techniques), `src/game/psychwarEngine.ts` (Zersetzung broadcasts), `src/game/tortureEngine.ts` (graded acts, interrogation), `src/game/viceEngine.ts` (substances, dosing), `src/game/madchenEngine.ts` (enrolment template)  
**Existing docs:** `docs/zersetzung-and-propaganda.md` (eleven techniques, five doctrinal grounds)

## Short answer

Where the Mädchen fights alone in the arena and kills clean, the Jungen
dismantle their targets' minds on the street. A boy of sufficient
intellect and cunning is selected for the *Concilium Umbrae* — the shadow
council of sons — and trained not in the blade but in the word, the vice,
the needle and the beast. Four milestones — Zersetzung, torture,
interrogation and genetic splicing — earn him the title *Junge* · *Elite*.
He does not fight alone: he calls other Jungen to gang up on a target, and
the player intervenes with vices, ally-slaying and street-level
humiliation.

Each Jungen carries a **darkness** meter — the shadow of his mind — that
rises with every rite. Higher darkness sharpens his techniques but tilts
him toward the wicked and the sadistic. Pass the ceiling and the Junge
seizes his own satisfaction: he breaks a mind without the player's leave —
a fellow Junge, a citizen, a guard, the Psychiatrist herself. The
Psychiatrist can ease the darkness, but every mind has a root she cannot
reach, and beyond it the Junge belongs to the shadow alone. Anyone is fair
game.

Where the Mädchen executes clean, the Jungen breaks the mind: his victim
is sent to the Asylum a husk of the person they were, or is tortured
to death underground while the Junge extracts what he wants.

## Selection — the mind before the muscle

A male heir is eligible for the Jungen if:

- `gender === 'male'`
- `stats.intellect + stats.cunning ≥ JUNGEN_POTENTIAL` (target 16, same
  rigour as MADCHEN_POTENTIAL = 14 for might+agility+resilience — two
  stats not three, so the gate is tight)
- not already enrolled, not already a Mädchen

The gate function lives in a new `src/game/jungenEngine.ts`, mirroring
`madchenEngine.ts`. The enrolment CTA appears in the Domus lineage card
beside the Mädchen one, greyed with `hasJungenPotential(heir).reason` when
the boy falls short.

A Junge carries `jungen?: JungenRecord` on `DynastyHeir`, with:

```ts
interface JungenMindRiteRecord {
  zersetzung?:    { sealed: boolean; cycle: number; targetId: string; beliefErosion: number };
  torture?:       { sealed: boolean; cycle: number; victimId: string; techniqueId: string };
  interrogation?: { sealed: boolean; cycle: number; prisonerId: string; infoYield: number; badCopHeirId?: string };
  splicing?:      { sealed: boolean; cycle: number; beastId: string; subjectId: string; mutagenId: string };
}

interface JungenRecord {
  enrolled: boolean;
  trainingCycles: number; // 0–4 (mind drills, not blade drills)
  graduated: boolean;
  /** Cycle of his first Zersetzung demolition; set once. */
  firstDemolitionCycle?: number;
  /** Darkness 0-100: the shadow of his mind. Rises with every successful rite and with gratuitous cruelty.
   *  The darker the Junge, the more effective his techniques — and the closer he is to seizing control.
   *  Each point above 10 raises Zersetzung belief erosion by 0.3% and interrogation info yield by 0.15%. */
  darkness?: number;
  /** How many times the Psychiatrist has treated this Junge. Each treatment reduces darkness
   *  by d6+3, but dark-treatment-cap 4 — after four sessions the root cannot be reached. */
  psychiatristSessions?: number;
  /** Imperial scrutiny 0-100: failed operations raise it (same cooling as Mädchen heat). */
  heat?: number;
  operations?: JungenOperationRecord[];
  /** Four cumulative mind rites with per-rite sealed flags and provenance (no hand-edited-save bypass). */
  mindRites?: JungenMindRiteRecord;
  /** The gang: other enrolled Jungen this one can call in combat/missions. Max JUNGEN_MAX_GANG=4. */
  gang?: string[]; // heirIds
  /** Vice ledger: what substances he's been given and their effects. */
  viceDoses?: JungenViceDose[];
}
```

## Darkness — the shadow of the mind

Every Junge carries a **darkness** meter (0–100), the parallel to the Mädchen
bloodlust. Darkness rises with every successful mind rite and with every
gratuitous act of cruelty beyond what the task demands. The darker the Junge,
the sharper his techniques — each point above 10 adds +0.3% belief erosion in
Zersetzung dialogue and +0.15% intelligence yield in interrogation — but the
closer he is to the edge.

### The auto-satiate ceiling

Darkness above **85** triggers the *shadow seizure*: the Junge breaks a mind
without the player's leave. The engine selects the nearest present target —
a fellow Junge in the gang, a citizen on the street, a guard at post, the
Psychiatrist herself — executes one dark rite against them (Zersetzung if they
have beliefs, torture otherwise), and the Junge's darkness resets by 25–50
points. The victim is sent to the Asylum a burnt-out husk, or is tortured to
death underground if they resist.

The player sees the result in the chronicle — "The shadow took him" — and
cannot undo it. Anyone is fair game.

### The Psychiatrist

The Psychiatrist can treat the Junge once per training cycle. Each session
reduces darkness by `d6 + 3`. But there is a **root that cannot be reached**:
after four sessions (`psychiatristSessions ≥ 4`), treatment stops having
effect. The Junge belongs to the shadow alone beyond that point.

The Psychiatrist herself is not immune — if her own Junge seizes her, she
joins the Asylum's patient rolls.

### Where the Mädchen executes, the Jungen breaks

| Mädchen | Jungen |
| :--- | :--- |
| Bloodlust drives her to *kill* | Darkness drives him to *break the mind* |
| Victim dies clean on the blade | Victim is sent to the Asylum a husk, or tortured to death underground |
| Physically restrained by the Keeper | Psychiatrist can ease the darkness — up to a point |
| Fair game: anyone in reach | Fair game: anyone, including the Psychiatrist |

## The four mind rites

| Rite | What happens | Player verbs |
| :--- | :--- | :--- |
| **Zersetzung** | The Junge and his gang (2+ other Jungen) break a rival citizen or faction figure through an interactive street dialogue — a 3D conversation battle with words, planted evidence and humiliation; the target's *beliefs* are eroded until they crack. | Choose dialogue lines, plant vice-laced gifts, call in another Junge mid-scene for a gang-up boost |
| **Torture** | The Junge performs a graded torture act on a prisoner or captured rival, with the player selecting technique, tool and audience. Scoring earns deterrence and information. | Select technique (from `TORTURE_TECHNIQUES`), dose the victim with a vice to loosen their tongue, bring in an audience for theatrical effect |
| **Interrogation** | The Junge breaks a high-value prisoner or rival agent via the full `interrogatePrisoner` pipeline, extracting intelligence that feeds the strategic map (foreign infiltration, rival schemes). | Supply vices to sharpen the Junge's intellect before the session, assign a second Junge as the "bad cop" |
| **Genetic Splicing** | In the Officina Generis, the Junge supervises the splicing of a beast's genes into a living prisoner or slave, creating a hybrid abomination as his graduation certification. | Choose the beast donor (wolf/lion/chimera/bear/hyena), select the human subject, dose with mutagens |

The rites are sequential: Zersetzung → Torture → Interrogation → Splicing.
Each rite unlocks a new verb the Junge can perform freely afterwards (repeatable).

## The gang — many against one

A Junge's **gang** is the set of other enrolled Jungen (up to 4) he can call
in missions. The gang is visible on his Polity card under the Mädchen
roster. The player adds a brother to a gang via a one-click CTA in the
lineage card; a boy cannot join two gangs. Gang size caps at
`JUNGEN_MAX_GANG = 4`.

In a Zersetzung dialogue or street fight, the active Junge can spend
darkness to call in a gang member for a one-turn boost:

- **Zersetzung dialogue:** +2 conversation turns with the ally's own
  dialogue lines and a `+25% belief-erosion` multiplier for that round
- **Street combat (3D turn-based AP, `CombatArena3D`):** the ally spawns
  as a friendly unit for 2 turns with the caller's scaled stats
- **Interrogation:** the ally plays "bad cop" — the target's resistance
  drops by `darkness × 0.003` for one question

A gang member called in earns a share of the darkness reward; the caller
pays the full cost.

## The mission board — a Junge's work

> Design note (owner request, 2026-12-25). Recorded here, not yet
> implemented: the engine is still the Wave 110 core (enrolment, darkness,
> psychiatrist). This section fixes the shape the next implementation
> wave builds toward.

A Junge's mission is **never one hand on one throat**. The board offers
work with **several named targets per mission** (typically 2–4), and the
player decides for each target which method to use — a chain of choices,
not a single roll. Each target carries its own **method menu**:

| Method | What it does to the target |
| :--- | :--- |
| **Talk (Zersetzung)** | erode belief through whispers, planted evidence and humiliation |
| **Extort** | empty a purse, hold a secret for coin |
| **Intimidate** | press a nerve, threaten a family, bend a witness |
| **Hire actors** | paid witnesses and demagogues turn the street against a name |
| **Destroy character** | leave a citizen unable to show their face in the Forum again |

**Who asks.** Missions can arrive *on request of the authorities*. Such a
request is seldom official: it is a personal matter dressed up as public
service — *destroy a jealous spouse*, *torture an adulterating spouse*,
*send a family member to the insane asylum after breaking them*. The
authority that asks pays in favour and silence, not always in denarii,
and will deny the connection if it is ever thrown back at them. Official
requests and private ones use the same board; only the reward and the
heat differ.

**Targets of interest.** The board's requests fall into familiar shapes.
A **political rival in the Council** — a magistrate the petitioner wants
unseated, a backer discredited before a vote, an enemy of the
petitioner's faction. A **neighbour dispute** — a shopkeeper crowding a
rival's stall, a household feuding over an inheritance, a name slandered
in the baths. And the authority's own private errands, above, where the
petitioner's name never touches the board. The player picks the mission
and the method for each target.

**Patronage — first come, first served.** The board is patronage, not a
contract. As long as the pay is right, the Junge serves first: the
request is answered in order of the purse and the perks. Reward is not
denarii alone — favour, silence, a keep position, an indulgence, a blind
eye from the watch — benefits and perks that outlast the deed.

**What the player can do.** Each mission exposes its targets and a menu
of methods. The player picks the mission, then the method for each
target, and can add extra evil and wickedness through the dialogue lines
and the method chosen — a Junge who merely *threatens* earns disdain; one
who breaks a marriage earns a legend.

| Lever | What it changes |
| :--- | :--- |
| Method per target | talk / extort / intimidate / hire actors / destroy character |
| Interaction lines | each line may raise darkness, heat, or belief erosion |
| Chain order | breaking the spouse before the authority's letter lands doubles the ruin |
| Extra wickedness | optional escalated acts (asylum, public humiliation, a vice in the cup) add darkness and notoriety |
| Patron | official request or personal, denied request — separate rewards and blowback |
| Council rival | a magistrate unseated, a vote flipped, a backer discredited before the Senate |
| Neighbour dispute | a stall, an inheritance, a slander — broken at the petitioner's price |
| Patronage | first come, first served — pay, favour and perks outbid the queue |

**The founder's view.** Markus Vellus counts the Jungen among his proudest
works: the **absolute elites** of Atlantis, the **magnum opus** of his
achievements for the Imperium — a shadow order whose graduates break minds
as cleanly as the Mädchen breaks bodies. To him the board is not street
work; it is the highest calling of the *Concilium Umbrae*, and every
broken target is a brick in his wall.

**Open questions for the next review:** whether the authority's personal
requests should be refused at a cost, and how a "chain" reads in the
Polity card without another dashboard.

## Vice as a weapon and a tool

Jungen are the only heirs who can be **dosed with vices to boost their
intellect**. The player opens the Chemist's dosing tray, selects a Junge
as the target, and pays the substance cost; the dose adds a temporary
bonus to the next mission:

| Substance | Bonus | Duration | Side effect |
| :--- | :--- | :--- | :--- |
| **Nectar** | +6 darkness for the next Zersetzung dialogue | 1 mission | −4 psyche, +12 dependence |
| **Soma** | +4 darkness for the next interrogation | 1 interrogation | −2 psyche |
| **Dust** | +8 darkness for the next torture act | 1 act | −8 psyche, −10 ethical debt |

No fourth substance: the three existing vices each keep their character —
Nectar the loosener (Zersetzung), Soma the restorative (interrogation), Dust
the rage (torture). Splicing takes no dose. The dose cost is the substance
price × the Junge's current darkness / 20.

Conversely, a Junge can **deploy a vice against a target**: dust into a
rival's drink before a Zersetzung encounter forces a psyche roll with −15;
nectar slipped to a prisoner before interrogation lowers their resistance
by 30%. The cost in DA is halved (the Chemist's lab supplies it), and the
Junge's own dependence rises by `DOSE_DEPENDENCE / 2`.

## Zersetzung — street battles with words

Where the Mädchen's operations are a button click with a chance roll, the
Jungen's Zersetzung is a **3D interactive dialogue scene** in the Civic
Quarter streets. The screen is a full-viewport 3D alley, forum or tavern
with the Junge, his called gang members, and the target citizen. The
dialogue is an authored tree (20–40 lines) branching on player choice,
with real `belief` and `psyche` deltas settling at the end.

### The conversation engine

`src/game/jungenZersetzung.ts` exports:

- `startJungenZersetzung(campaign, jungeId, targetId): JungenZersetzungSession` —
  build the dialogue tree, seed the scene, set the initial target state
- `stepJungenZersetzung(session, choiceId): JungenZersetzungStep` —
  advance one dialogue node; returns the next set of choices, the
  target's visible emotional state (confidence 0–100), and any gang-up
  opportunity
- `resolveJungenZersetzung(session): JungenZersetzungResult` —
  settle the target's belief erosion, the Junge's darkness gain, heat,
  and the deed record

The dialogue tree is seeded from `ZERSETZUNG_TECHNIQUES` — each technique
maps to a scene template (Character Assassination → public denunciation at
the Forum; Rumor Seeding → whispered conversation in the Nocturne; Hiring
Actors → a staged betrayal with a paid impostor). The player picks a
technique before the scene begins, and the dialogue branches reflect it.

A success (target confidence ≤ 0) pays darkness, writes a Zersetzung deed,
and optionally recruits the broken target as a `Quaestor Animi` (a
pacified informant who adds `+0.5` to future Zersetzung operations in
that district).

### The humiliation factor

The Junge wants to destroy character, not create martyrs. Every
Zersetzung scene carries a **humiliation gauge**: public ridicule,
planted evidence, and staged betrayals raise the target's `humiliation`,
which lowers their `psyche` (0–100) and their influence. A target at
humiliation 100 and psyche 0 is a walking ghost — they remain in the
city but do not act.

## Street combat — 3D turn-based AP outside the arena

When a Zersetzung target refuses to break, or when the player selects an
**ambush**, the Junge and his gang enter a `CombatArena3D` street fight
against the target and their retainers. The arena is a Civic Quarter
street with stalls, pillars and bystanders (non-combatants that flee on
first strike). The Junge's stats scale from his `stats.intellect` and
`stats.cunning` (not might/agility — the Jungen fight with wit, not
force), and his gang brothers spawn as allied units.

The player can:
- **Dose the Junge mid-fight** with a vice for a 1-turn stat spike
- **Call in another Junge** (cost: darkness)
- **Slay the target's allies** to isolate them before the dialogue resumes

A street fight victory returns to the Zersetzung dialogue with the target
at a reduced confidence threshold.

## Torture — the graded act with an audience

The Junge performs a graded torture act (`applyTortureAct`, already in
`tortureEngine.ts`) on a prisoner or captured rival. The player selects:
- The technique (from `TORTURE_TECHNIQUES`)
- The subject (any prisoner or a captured rival)
- An audience: none (clean), other Jungen (theatre bonus +15 deterrence),
  or public (maximum deterrence, ethical cost doubled)
- A vice to dose the subject for a tongue-loosening effect (halved
  `infoYield` from `coercive: true` techniques)

The Junge's own `darkness` meter raises the technique's `infoYield` by
`darkness × 0.02` (a darkness-50 Junge doubles the yield). A successful act
writes a torture deed marked `jungen-rite:2` and pays darkness.

## Interrogation — breaking the high-value target

The Junge leads the `interrogatePrisoner` pipeline on a prisoner or
captured rival agent. The player can:
- Assign a second Junge as the "bad cop" (the ally's darkness lowers
  resistance by `allyCunning × 0.3`)
- Dose the Junge with a vice for a darkness boost before the session
- Choose the interrogation technique (from `TORTURE_TECHNIQUES`):
  coercive (unreliable intel, atrocity debt) vs rapport-based (reliable
  intel, slower)
- Call in a gang member mid-session for a resistance-breaking
  intimidation beat

The extracted intelligence feeds:
- Foreign infiltration (the Spy Handler operative's network)
- Rival scheme detection (the `rivalSchemes` engine)
- Military intelligence (garrison power, upcoming attacks)

A successful interrogation writes an interrogation deed marked
`jungen-rite:3` and pays darkness.

## Genetic splicing — the beast within

The final rite takes place in the Officina Generis (the eugenics
theatre). The Junge selects:
- A beast donor: wolf, lion, chimera, bear or hyena (from the
  `SPECTACLE_BEASTS` catalog)
- A human subject: a prisoner, slave or captured enemy
- A mutagen dosage (cost in DA, scaling with the beast's tier)

The splicing is a single-cycle operation that consumes the subject and
produces a **hybrid** — a new entity under `campaign.eugenics.hybrids[]`
with the beast's combat stats and the subject's name. The Junge graduates
Elite after the splicing resolves.

The hybrid can be:
- Unleashed in the arena for a crowd-favour bonus (+15 fervor)
- Deployed on a Zersetzung mission as a terror weapon (−30 target
  confidence)
- Kept as a household pet (Domus tile, +5 fear)

## Milestone graduation

After all four rites are sealed, `graduateJungeIfReady(campaign, heirId)`
pays `JUNGEN_GRADUATE_REWARD_DA = 30` DA, `JUNGEN_GRADUATE_GLORY = 5`
glory, sets `graduated: true` and writes the **Junge · Elite** label.
The Polity card shows `Junge · Elite` beside the Mädchen roster.

A graduated Junge can:
- Lead Zersetzung missions solo (no gang required, but gang still
  available)
- Train new Jungen (the `trainingCycles` of an ungraduated brother advance
  2× when mentored)
- Execute a rival citizen without a gang-up (solo `performJungenExecution`)

## What already exists (do not rebuild)

- `src/game/operativeEngine.ts` — Zersetzer operative with 11 techniques,
  `ZERSETZUNG_TECHNIQUES`, `zersetzerTechniqueId`, `zersetzerTarget`,
  `directOperative`, `stepOperatives`
- `src/game/psychwarEngine.ts` — Zersetzung broadcasts, `deployWonderWeapon`,
  `tortureInmate`, `enslaveInmate`, `experimentOnInmate`
- `src/game/tortureEngine.ts` — `capturePrisoner`, `interrogatePrisoner`,
  `makeExample`, `beastInterrogation`, `applyTortureAct`, `TORTURE_TECHNIQUES`
- `src/game/viceEngine.ts` — full substance economy: buy, sell, consume, dose,
  `CHEMIST_DOSE_DEPENDENCE`, substance labels, lab, addiction treatment
- `src/game/madchenEngine.ts` — enrolment/gate/training/graduation template;
  the Jungen engine should mirror this structure but gate on
  `intellect + cunning` not `might + agility + resilience`
- `src/game/madchenOperations.ts` — bloodlust/heat/operations/readiness
  template; the Jungen operations engine mirrors this with `cunning` instead
  of `bloodlust`
- `src/components/CombatArena3D.tsx` — the 3D turn-based AP combat arena;
  street fights reuse this with a Civic Quarter backdrop
- `src/components/scene3d/` — the 3D scene infrastructure; Zersetzung
  dialogues render in the same Three.js world as the Civic Quarter
- `docs/zersetzung-and-propaganda.md` — the eleven techniques and five
  doctrinal grounds; the Jungen are its primary operators in the field

## Screen flow

1. **Domus → Lineage** — the heir card shows `Send to the Jungen` beside
   `Send to the Mädchen` for male heirs meeting the intellect/cunning gate
2. **Training cycles** (0–4) — the Polity card shows `Drills N/4` with a
   `Train Junge` CTA (costs 1 cycle per click, max 4)
3. **Zersetzung (First Mind Rite)** — Polity → Jungen → `Begin Demolition`
   launches the interactive street dialogue; the player selects a target
   (rival citizen or faction figure), a Zersetzung technique, and any gang
   brothers
4. **Torture (Second Mind Rite)** — the Junge's card offers `Perform
   Torture Act` with subject, technique and audience selectors; the act
   resolves in the 3D torture dungeon
5. **Interrogation (Third Mind Rite)** — `Interrogate Prisoner` with
   subject, technique, and optional bad-cop Junge; the session resolves
   through the existing `interrogatePrisoner` pipeline with Junge-specific
   bonuses
6. **Genetic Splicing (Fourth Mind Rite)** — `Splice Beast` opens the
   Officina Generis splicing scene; the Junge selects beast, subject and
   mutagen dose; the hybrid is created and the Junge graduates
7. **Post-graduation** — the Junge card shows `Junge · Elite` with the
   gang roster, the darkness ledger (mirroring the Mädchen bloodlust
   ledger), and repeatable missions for each unlocked rite
8. **Vice interventions** — the player doses a Junge from the Chemist's
   tray or the Junge's own card, selecting substance and mission target;
   the dose pays temporary darkness and a side-effect
9. **Gang management** — the lineage card offers `Add to Gang` beside each
   enrolled Junge; the active Junge's card lists his gang with a `Call`
   CTA visible during missions

## Live browser proof

A new `tests/e2e/jungen-street-dialogue.mjs` boots the production build,
seeds a male heir of sufficient intellect/cunning through the real Save
dialog, enrols him, runs him through one training cycle, launches his
first Zersetzung dialogue against a citizen, selects a technique, calls in
a gang brother, resolves the scene to a broken target, and verifies the
deed and darkness gain. Exit 0 with `JUNGEN_STREET_DIALOGUE_OK`.

Further E2Es per rite: `jungen-torture-act.mjs`,
`jungen-interrogation.mjs`, `jungen-splicing.mjs`, and a full-ladder
`jungen-four-rites.mjs`.

## Implementation plan — Wave 109 review, then waves

| Wave | Scope |
| :--- | :--- |
| **109** | Full 16-seat review of the design doc, the existing engines, and the implementation terrain. Seats 03, 11, 12, 13, 14 carry the user's explicit voice: sadistic, Machiavellian, wicked and vice-player advisor lenses. |
| **110** | Prototype the `jungenEngine.ts` (enrolment/gate/training), the `jungenOperations.ts` (darkness/heat/operations ladder), and the `jungenZersetzung.ts` conversation engine. Wire the Domus lineage CTA and the Polity Jungen card. Write the first E2E. |
| **111** | Wire the four rites: torture act, interrogation, genetic splicing. Build the gang system (add/call/boost). Integrate vice dosing for Jungen (Chemist tray → Junge target). Build the mission board (multi-target requests, extortion/intimidation/hired actors/character destruction, the authority's private errands). E2E per rite. **Art forge (parallel):** doc/illustration/model + integrator — the Junge acolyte GLB, the Zersetzung dialogue overlay, the splicing overlay, the Psychiatrist placement (see [`docs/atlantis-jungen-art.md`](atlantis-jungen-art.md)). |
| **112** | The 3D Zersetzung dialogue scene (Civic Quarter alley, authored dialogue trees, target emotional state, humiliation gauge). Street combat (CombatArena3D with Civic Quarter backdrop, allied gang units). Animations and the splicing theatre. |
| **113** | Validation wave: redteam review, E2E fleet, doc parity, gate. Close the Jungen cycle. |

## Checks to run

- `npm run lint`
- `npm test` — new suites under `src/game/jungenEngine.test.ts`, `jungenOperations.test.ts`, `jungenZersetzung.test.ts`
- `npm run build`
- Focused E2E per rite, then the full-ladder E2E
- `npm run --silent test:parity` (exit 0)
- `npm run wave:check -- --wave 109 --require-synthesis`

## Limits and unverified edges

- The Zersetzung dialogue trees are seeded from the eleven techniques; a
  fallback generic tree covers missing templates.
- Street combat reuses the existing `CombatArena3D`; the Civic Quarter
  backdrop is a new 3D scene, not a Blender build (a static environment
  with stalls/pillars, no new GLB).
- The gang-call mechanic in combat is two-turn allied units; persistent
  gang AI is out of scope for the first implementation.
- Genetic splicing produces a combat-stat hybrid but does not animate the
  surgical procedure; the scene is the existing Officina Generis stage
  with a new splicing overlay.
- Vice dosing for Jungen extends the existing `consumeSubstance` path with
  a `targetId` branch; the substance economy and dependence ledger are
  unchanged.
- The humiliation gauge and its effect on citizen behaviour (a walking
  ghost) are seeded as a flag; the full citizen-pacification pipeline is a
  follow-up wave.

See also: [`docs/madchen-first-blood-to-knife.md`](madchen-first-blood-to-knife.md),
[`docs/madchen-blood-rites.md`](madchen-blood-rites.md),
[`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md),
[`docs/gamedev-team/README.md`](gamedev-team/README.md).
