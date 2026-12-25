# Wave 109 — Player Kinds Review (Wicked + Vice Lens)

## Verdict

The Jungen design passes the Wicked + Vice-Addict player lens: all four dark-player kinds find
their core verb, each verb maps to a specified engine path, and the design is internally
consistent across the Zersetzung → Torture → Interrogation → Splicing ladder. The review is
**pass with blockers noted below** — the design is coherent but no implementation exists yet
(by design; this is the review wave). The gap is not in the spec but in the existing engine
surfaces: two of six referenced engines (`viceEngine.ts`, `tortureEngine.ts`) need parameter
extensions, and three entirely new engines (`jungenEngine.ts`, `jungenOperations.ts`,
`jungenZersetzung.ts`) must be built. The blocking surfaces are enumerated under Findings with
exact file:line anchors.

## Evidence inspected

| Artifact | Lines | Relevance |
| :--- | ---: | :--- |
| `docs/atlantis-jungen.md` | 1–352 | The Junge design: four mind rites, gang, vice-as-weapon, Zersetzung dialogue, screen flow |
| `docs/madchen-first-blood-to-knife.md` | 1–67 | The Mädchen player verbs (arena → bloodlust → covert ladder); the Junge mirror |
| `docs/madchen-blood-rites.md` | 1–141 | The four-blood ladder, Elite graduation, the Strike cinematic; structural template for Jungen rites |
| `src/game/viceEngine.ts` | 1–783 | Substance economy: `buySubstance`, `sellSubstance`, `consumeSubstance`, dosing, addiction, labs |
| `src/game/tortureEngine.ts` | 1–363 | `applyTortureAct` (graded act, LLM-graded), `interrogatePrisoner`, `makeExample`, `TORTURE_TECHNIQUES` (10 techniques) |
| `src/game/operativeEngine.ts` | 1–403 | Operative Cadre, `ZERSETZUNG_TECHNIQUES` (11 techniques), `applyZersetzung`, `stepOperatives` |

## Findings

### F1 — Sadist player: torture act with audience is specified but the engine surface is too narrow

The design at `docs/atlantis-jungen.md:174-188` describes a graded torture act where the
player selects **technique, subject, audience** (none / other Jungen / public) and **a vice to
dose the subject** for a tongue-loosening effect. The Junge's own `cunning` stat raises
`infoYield` by `cunning × 0.02`.

The existing `applyTortureAct` at `src/game/tortureEngine.ts:311-362` accepts **only**
`(campaign, targetNationId, result: TortureActResult)`. There is no `audience` parameter, no
`subjectId` parameter, no `subjectDoseId` parameter, and no cunning-scaling. The function is
also gated to the Torturer/Executioner/Imperator offices — a Junge performing the act will
need to bypass that gate or have the function extended with a `performer: 'sovereign' |
'junge'` discriminator.

**Blocked by:** `applyTortureAct` needs parameter extension for `audience`, `subjectId`,
`subjectDoseId`, and Junge cunning scaling. This is surfacing engineering, not a design
defect.

**Severity: blocker** — the sadist player's core verb (select technique, tool, crowd, watch
pain) has zero engine support today.

### F2 — Vice-addict player: substance economy is wired for dosing heirs, but Junge stat bonuses and vice-deployment are not

The substance economy at `src/game/viceEngine.ts:419-557` (`consumeSubstance`) supports
`target: 'heir'` with `targetId`, which covers dosing a Junge (a Junge is a `DynastyHeir`).
An heir dose today adds `drugAddiction: +12` and `affinity: +2` — no cunning boost, no
mission-scoped bonus.

The design's dosing table (`docs/atlantis-jungen.md:98-104`) maps Soma → +4 cunning /
Nectar → +6 / Dust → +8 / Morphia → +10, each with psyche/dependence/ethical-debt side
effects and a cost formula of `substance price × Junge cunning / 20`. None of this exists.

The vice-deployment mechanic (dose a target's drink before Zersetzung for −15 psyche roll,
slip nectar to a prisoner before interrogation for −30% resistance, half cost from the
Chemist's lab, Junge dependence rise of `DOSE_DEPENDENCE / 2`) is also entirely unbuilt.

**Blocked by:** `consumeSubstance` needs a `JungeViceDose` branch that writes temporary
cunning bonuses and `CHEMIST_DOSE_DEPENDENCE`-style addiction. The deployment side needs a
new function (`deployJungenVice`) that applies psyche/resistance penalties to targets.

**Severity: blocker** — the vice-addict player can dose a Junge today but gets no gameplay
effect from it. The core loop (dose → stat spike → mission advantage) is absent.

### F3 — Machiavellian player: gang management is entirely new, no engine surface exists

The design specifies gang membership (`JungenRecord.gang?: string[]`, up to 4), gang calls in
Zersetzung dialogue (+25% belief erosion), street combat (2-turn allied unit), and
interrogation (bad-cop role, resistance drop by `allyCunning × 0.3`). The lineage card offers
`Add to Gang` beside each enrolled Junge (`docs/atlantis-jungen.md:70-89`).

None of this exists in the codebase. The `DynastyHeir` type has no `gang` field on
`jungenRecord`. There is no `addToGang`, `callGangMember`, or `assignBadCop` function. The
Machiavellian player's verb (select brothers → assign roles → orchestrate gang hits) has zero
engine support.

**Blocked by:** new engine surface across `jungenEngine.ts` (gang roster), `jungenZersetzung.ts`
(call-in boost), and an interrogation extension (bad-cop resistance drop). No existing engine
can be extended — this is greenfield.

**Severity: blocker** — the Machiavellian loop is specified but entirely unimplemented.

### F4 — Tyrant player: Zersetzung interactive dialogue is a new engine, not the existing autonomous operative

The design calls for a **3D interactive dialogue scene** in the Civic Quarter with an
authored dialogue tree (20–40 lines), target emotional state (confidence 0–100), humiliation
gauge, and a walking-ghost outcome at psyche 0 (`docs/atlantis-jungen.md:113-154`). The new
engine `jungenZersetzung.ts` exports `startJungenZersetzung`, `stepJungenZersetzung`, and
`resolveJungenZersetzung`.

The existing Zersetzung is **not** this. `src/game/operativeEngine.ts:234-250` runs the
Zersetzer operative autonomously via `applyZersetzung` (from `propagandaEngine.ts`), which is
a deterministic dice-roll engine — not an interactive player dialogue, no authored trees, no
target confidence/humiliation gauges, no walking ghost. The 11 techniques
(`ZERSETZUNG_TECHNIQUES`) seed the dialogue tree templates, but the templates themselves
(Character Assassination → public denunciation at Forum, Rumor Seeding → Nocturne tavern,
Hiring Actors → staged betrayal) are unbuilt.

**Blocked by:** the entire `jungenZersetzung.ts` engine, plus a 3D dialogue scene component
(Civic Quarter alley/forum/tavern backdrop), plus authored dialogue trees per technique, plus
the humiliation gauge and walking-ghost citizen-pacification pipeline. None of this reuses the
existing Zersetzung code — it is a parallel, interactive system.

**Severity: blocker** — the tyrant player's core verb (break a citizen publicly in dialogue
and leave them a ghost) is a new, unbuilt engine.

### F5 — Verb-loop coverage: each kind has an identity, but all four loops are unimplemented

The design gives each dark-player kind a supported verb loop:

| Player kind | Core verb | Design locus | Implementation status |
| :--- | :--- | :--- | :--- |
| **Sadist** | Torture act with audience (technique, tool, crowd) | `docs/atlantis-jungen.md:174-188` | Not wired — `applyTortureAct` signature too narrow |
| **Vice-addict** | Dose Junge for stat spike, dose target to break | `docs/atlantis-jungen.md:91-111` | Partially wired — `consumeSubstance` reaches heirs, but no cunning bonus or deployment path |
| **Machiavellian** | Gang roster → call brother → orchestrate hit | `docs/atlantis-jungen.md:70-89` | Not wired — no gang engine exists |
| **Tyrant** | Zersetzung dialogue → break citizen → walking ghost | `docs/atlantis-jungen.md:113-154` | Not wired — entire `jungenZersetzung.ts` engine is new |

Each kind has a coherent identity and a specified verb loop in the design. None of the four
loops is implemented today. The closest is the vice-addict, whose `consumeSubstance('heir',
jungeId)` path technically resolves — but the dose has no gameplay effect beyond addiction.

### F6 — Structural mirror of the Mädchen ladder is sound

The Jungen design mirrors the Mädchen structure that `docs/madchen-blood-rites.md` and
`docs/madchen-first-blood-to-knife.md` document:
- Mädchen: four blood rites → Elite graduation → covert operations ladder (sabotage → bombing →
  assassination)
- Jungen: four mind rites → Elite graduation → repeatable rites with cunning/heat ledger

The existing Mädchen engines (`madchenEngine.ts`, `madchenOperations.ts`,
`madchenBloodRites.ts`) provide a proven template for the Jungen engines. The design's
decision to gate on `intellect + cunning ≥ 16` (two stats) instead of `might + agility +
resilience ≥ 14` (three stats) tightens the selection correctly — fewer male heirs qualify,
which is appropriate for the even darker Jungen path. The cunning/heat ledger mirrors the
bloodlust/heat ledger with identical decay mechanics.

### F7 — Existing engines the design depends on are stable

The referenced engines are production code, not stubs:

- `viceEngine.ts` (783 lines): full buy/sell/consume cycle, substance stock/price/dependence,
  lab production, withdrawal. The `consumeSubstance` path for `target: 'heir'` at line 532
  is the dosing surface the Junge system will extend. Stable.
- `tortureEngine.ts` (363 lines): 10 `TORTURE_TECHNIQUES`, `interrogatePrisoner`,
  `makeExample`, `beastInterrogation`, `applyTortureAct` with LLM grading and sanitization.
  The `TORTURE_TECHNIQUES` array at line 35 is the palette the Junge's torture rite will
  select from. Stable.
- `operativeEngine.ts` (403 lines): 9 operative archetypes, the Zersetzer with standing
  orders (`directOperative`, `zersetzerTechniqueId`, `zersetzerTarget`), autonomous
  `stepOperatives`. The `ZERSETZUNG_TECHNIQUES` are imported from `propagandaEngine.ts` and
  the 11 techniques at `operativeEngine.ts:133` seed the dialogue tree templates. Stable.

None of these engines need structural changes to support the Jungen — they need parameter
extensions and new callers, not rewrites.

## Wave-2 task

**Task subject:** Wire the Junge enrolment, training, and gang roster engine surfacing.

**Description:** Build `src/game/jungenEngine.ts` with `hasJungenPotential(heir)` /
`enrolJungen(campaign, heirId)` / `trainJungen(campaign, heirId, cycles)` and
`src/game/jungenOperations.ts` with `addToGang(campaign, jungeId, brotherId)` /
`removeFromGang(campaign, jungeId, brotherId)`. Add the `JungenRecord` type to
`src/game/types.ts` (mirrors the design at `docs/atlantis-jungen.md:37-56`). Wire the Domus
lineage CTA (`Send to the Jungen` beside `Send to the Mädchen` for male heirs meeting `intellect +
cunning ≥ 16`) and the Polity Jungen card with the gang roster. Add the cunning/heat
ledger (mirrors Mädchen bloodlust/heat with `decayJungenHeat` at −8 per cycle). Write
`src/game/jungenEngine.test.ts` with gate, enrolment, training cap, gang-add, gang-remove, and
heat-decay cases. Gate: `npm run lint` passes, `npm test` includes the new suite and passes.
Do NOT build the Zersetzung dialogue, torture act wiring, vice dosing bonuses, or the
interrogation/splicing rites — those are Wave-3.

**Why this task:** It establishes the structural skeleton the four player-kind loops hang off:
the sadist's Junge needs `enrolled: true` before the torture act, the Machiavellian's gang
roster needs `addToGang` before the call-in, the vice-addict's dosing target needs `jungen`
on the heir record, and the tyrant's Zersetzung dialogue needs `enrolled` and `trainingCycles
≥ 1`. This is the minimum viable surface for all four kinds.

## Confidence

**High** — the design passes the Wicked + Vice-Addict lens. The four dark-player kinds are
explicitly named and each gets a supported verb loop in the spec. The existing engine surfaces
that need extension (`viceEngine.ts:532`, `tortureEngine.ts:311`) have been read at the file
level and their parameter signatures are documented above. What reduces confidence from
*complete* is that the 3D dialogue scene component, the authored dialogue trees, and the
genetic splicing theatre are not yet designed at the engine level — the design doc describes
behaviour, not function signatures or component props. This is appropriate for Wave 109
(review) and should be sharpened in the prototype wave before full implementation.

### Did not verify

- `src/components/` integration points (Domus lineage CTA, Polity card render, Jungen card
  UI) — the design references existing component names but the actual DOM selectors and React
  prop contracts were not traced.
- The `jungenZersetzung.ts` dialogue tree seeding algorithm — described as mapping each of 11
  `ZERSETZUNG_TECHNIQUES` to a scene template, but the template format and authoring syntax
  are not specified.
- The street combat integration with `CombatArena3D` — the design says "reuse with Civic
  Quarter backdrop" but the arena's fighter-spawn API and allied-unit contracts were not read.
- The genetic splicing theatre — described as consuming the subject and producing a hybrid
  under `campaign.eugenics.hybrids[]`, but `eugenicsGeneticsEngine.ts` was not read to
  confirm the hybrid entity shape.
- The humiliation gauge's effect on citizen behaviour (walking ghost) — described as a flag
  seeding a "citizen-pacification pipeline" that is itself a follow-up wave; the citizen
  agent model (`autonomousAgents`) was not audited for a `psyche` or `humiliation` field.
- The `madchenEngine.ts` enrolment template was not diffed line-by-line against the Jungen
  design's proposed `jungenEngine.ts` structure — the mirror claim is based on the Mädchen
  docs' description, not a code audit.

***

*Wave 109, Seat 11 (Player Kinds) — read-only review. No code was changed. The task
deliverable is this file only.*


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
