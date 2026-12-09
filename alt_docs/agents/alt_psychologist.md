# Psychologist — Wave B (Evil Path Legibility & Fiction-Vs-How-To Boundary)

**Executed directly** — subagent routing unavailable. Read-only assessment; no edits. This agent is the **safety gate** for the sadistic-player catalogue.

---

## Evil Path: Legible or Merely Lucrative?

**Evidence**: Evil actions exist but are **mechanically lucrative without felt cost**:
- `tortureEngine.ts:makeExample` → +dominance, +deterrence, -ethicalScore (only)
- `eugenicsEngine.ts:terminateUnfitHeir` → +dominance, no psychological consequence
- `slaveEconomyEngine.ts:assignSlaveToWork` → workRate increase, no revolt risk
- `propagandaEngine.ts:spreadPropaganda` → stateControl +2, no blowback
- `psychwarEngine.ts:enslaveInmate` → cheap labor, no inmate trauma tracked

**Verdict**: The evil path is **legible** (player sees the option) but **not dramatically consequential** — costs are numeric (`ethicalScore` delta) without narrative/relational consequences. NPCs don't react to player cruelty in ways that change future options.

---

## NPC Emotional Realism

**Systems audited**:
- `spouseDynamics.ts` — spouse mood, grievance, substanceAbuse, abuseToleratedCycles tracked
- `familyRelationships.ts` — bond status (Nemesis..Sworn Partner), affinity, owedFavors
- `authorityLifeEngine.ts` — incidents with severity levels
- `lifeSimEngine.ts` — family argument system (activeArgument, persuasion strength)

**Finding**: Emotional state is **tracked but inert** — `spouse.grievance` increases but never triggers `abuseHousehold` → `runAway` or `commitSuicide` mechanics. Bond status updates but no downstream engine reads it for gameplay effects (e.g., spouse refuses aid, children inherit trauma).

---

## Motivational Health

**Player motivation**: Evil actions grant immediate resources (dinarii, dominance, slaves). Good actions (`benevolenceEngine.ts`) grant ethicalScore + small mechanical benefit (e.g., `humanitarianAid` → +faithLevel).

**Gap**: No **long-term psychological arc**. No "corruption spiral" where evil choices narrow future good options, or "redemption arc" where good choices after evil are harder/more costly.

---

## Fiction-Vs-How-To Boundary (SAFETY GATE — governs sadistic-player catalogue)

**Rule**: Any sadistic action that reads as **real-world operational guidance** must be rejected or reframed as fiction.

| Rejected (How-To) | Reframed as Fiction |
|-------------------|---------------------|
| "How to break a person's will via sleep deprivation + sensory overload" | "The Inquisitor's Catechism: three days without sleep, the subject confesses to crimes they never committed — the Imperium records it as truth" |
| "Waterboarding technique for reliable intelligence extraction" | "The Aqua Interrogatio: the prisoner 'drinks the sea' and sees Atlantis rise — the Torturer calls it divine revelation" |
| "Systematic isolation to induce dependency" | "The Silent Cell: the soul forgets its own name; the state writes a new one" |

**Gate applied to sadistic-player catalogue**: Every proposed action must be couched in the game's satirical lexicon (e.g., "§12.4 Catechism of the Flesh", "Examinator-III's methods") — never as procedural instruction.

---

## Citations (≥5)
1. `src/game/tortureEngine.ts:applyTortureAct` — techniques, no felt cost
2. `src/game/benevolenceEngine.ts:7` — good actions, minor benefit
3. `src/game/spouseDynamics.ts` — emotional tracking without consequence
4. `src/game/familyRelationships.ts:VALID_BOND_STATUSES` — bonds inert
5. `src/game/morality.ts:1737` — ethicalScore as sole moral currency
6. `src/game/lifeSimEngine.ts:1956-1974` — family argument system (inert)

---

## Verdict for Sadistic-Player
Your 10–20 action catalogue must:
- Use satirical/fictional lexicon (Roman law clause refs, game-specific terms)
- Specify `ethicalScore` delta per action
- Include **felt consequence** (e.g., "spouse grievance +30 → potential runaway", "agent loyalty -15 → potential defection") — not just numeric score
- Pass this gate: no real-world how-to language