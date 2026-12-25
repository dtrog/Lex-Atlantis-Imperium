# Wave 109 — Eugenicist Doctrine Review

## Verdict

**needs_revision** — The Fourth Rite design in `docs/atlantis-jungen.md` (§Genetic splicing, lines 210–229) is **not faithful to the existing Officina Generis engine terrain**. The design describes a path that does not exist (`campaign.eugenics.hybrids[]`, beast-to-human splicing producing combat-stat hybrids), but a functionally equivalent path **already exists** (`hybridBreedSentient` in `src/game/beastLabEngine.ts:487`) that stores the result in `campaign.pets[]` instead. The design must be realigned to the live engine: the hybrid is a `BeastCompanion` pet, not a `campaign.eugenics.hybrids[]` entry. The five beast donors are **not balanced for hybrid creation** — they are arena-leash beasts from `UNLEASHED_BEASTS` (`src/game/spectacleInterventions.ts:672`) and have no `species`, `generation`, or `abilityId` fields required by `hybridBreedSentient`. The hybrid's three proposed uses (arena terror, Zersetzung weapon, household pet) each need different integration work; only the household-pet path is already wired through the existing `campaign.pets[]` pipeline.

## Evidence inspected

### 1. The design's claim: `campaign.eugenics.hybrids[]`

`docs/atlantis-jungen.md:222` (m00014:L222):
> produces a **hybrid** — a new entity under `campaign.eugenics.hybrids[]` with the beast's combat stats and the subject's name

**Finding: `campaign.eugenics` has no `hybrids[]` field.** A full-text search of `src/` for `eugenics\.hybrids\|hybrids\[\]` (m00028) returned **zero results** — the array does not exist anywhere in the codebase. The design is calling for a data model that has never been declared.

### 2. What `experimentGenetics` actually does

`src/game/eugenicsGeneticsEngine.ts:46–129` (m00022):

- Operates on an existing **slave**, not a prisoner/slave consumed as raw material
- Increments **one stat** by `+1` (domestic) or `+2` (foreign), capped at Splice Tier 3
- The subject **survives** (unless the 15–20% mutation roll kills them)
- **No beast is involved**, no hybrid is produced
- Cost: 80 DA + 20 energy
- Gate: `eugenicist` or `imperator` office

**Finding: `experimentGenetics` is a stat-refinement path that produces strains (improved slaves), not hybrids.** The design's claim that the existing path "produces strains, not hybrids" is accurate, but the design then invents a nonexistent hybrid path rather than using the one that exists.

### 3. The existing hybrid path: `hybridBreedSentient`

`src/game/beastLabEngine.ts:487–559` (m00058):

- Takes a **tamed beast** (`campaign.pets[]`) and a **sentient** (slave, heir, or spouse)
- **Consumes** the sentient via `consumeSentient()` — the human subject is removed from the campaign
- Produces a **`BeastCompanion`** in `campaign.pets[]` with:
  - `name`: `"Sentient Hybrid (Beast × Human)"`
  - `species`: `"Sentient Hybrid (beast.species × targetKind)"`
  - `tamed: true`, `loyalty: 45`
  - Stats derived from the beast: `maxHp +8`, `attack +3`, `armor +1`
  - Mutations: `['sentient_hybrid', 'cross_species']`
  - `generation: beast.generation + 1`
- Requires: `Genetic Splicing` tech researched, 300 DA
- Deed: `infanticide` (heir) or `eugenics` (slave/spouse)
- Ethical cost: −18, tyranny: +5

**Finding: `hybridBreedSentient` IS the hybrid path.** It consumes the subject, produces a hybrid with beast-derived stats, and is gated behind the Genetic Splicing research — the Officina Generis doctrine is already implemented in `beastLabEngine`, not `eugenicsGeneticsEngine`. The Junge design should wire the Fourth Rite to call `hybridBreedSentient(campaign, beastId, subjectId, 'slave')` rather than inventing a parallel `campaign.eugenics.hybrids[]` path.

### 4. The five SPECTACLE_BEASTS: arena-leash, not breeding stock

`src/game/spectacleInterventions.ts:79` (m00045):
```ts
export const SPECTACLE_BEASTS: readonly SpectacleBeast[] = ['wolf', 'lion', 'chimera', 'bear', 'hyena'];
```

These five are defined in `UNLEASHED_BEASTS` (`spectacleInterventions.ts:672–719`, m00053) as arena intervention spawns — they are combat units (`CombatUnit`), not `BeastCompanion` pets:

| Beast | HP | ATK | ARM | Cost (DA) | Arch |
|:---|:---|:---|:---|:---|:---|
| wolf | 64 | 15 | 2 | 180 | `dire_wolf` |
| lion | 88 | 19 | 3 | 220 | `arena_lion` |
| chimera | 120 | 23 | 5 | 300 | `arena_lion` |
| bear | 112 | 22 | 6 | 260 | `arena_lion` |
| hyena | 74 | 18 | 2 | 210 | `dire_wolf` |

**Finding: Beast balance is appropriate for arena unleash but irrelevant for hybrid creation.** `hybridBreedSentient` derives the hybrid's stats from the **beast companion's existing stats** (`beast.stats.maxHp`, `beast.stats.attack`, `beast.stats.armor`), not from these unleash stat blocks. The five SPECTACLE_BEASTS are `SpectacleBeast` string literals with no `stats` shape matching `BeastCompanion.stats`, no `species`, no `abilityId`, no `generation`, and no `id` — they cannot be passed to `hybridBreedSentient` without first being materialised as actual `BeastCompanion` pets. The Jungen design must either (a) use the player's **existing tamed pets** as donors, or (b) spawn beast companions for each of the five donors as a prerequisite.

### 5. Hybrid use: arena terror

The hybrid enters `campaign.pets[]` with `tamed: true` and `loyalty: 45`. The existing pet pipeline (`pets-and-beasts.md`, `combatEngine.ts` pet ally construction) already handles tamed pets as arena combatants. The `arenaShow` engine (`src/game/arenaShow.ts:429`) detects `beastArchetype` on any unit and treats it as a beast. A hybrid with `sentient_hybrid` and `cross_species` mutations is already eligible for the Ludi Monstrorum.

**Finding: Arena integration is already wired.** The design's "+15 fervor" claim is plausible but would need tuning — the existing spectacle grade system already accounts for beast presence via the crowd engine.

### 6. Hybrid use: Zersetzung weapon

The design claims (`atlantis-jungen.md:226`): "Deployed on a Zersetzung mission as a terror weapon (−30 target confidence)".

**Finding: No Zersetzung hybrid deployment path exists.** A search of `src/game/operativeEngine.ts` (the Zersetzer operative engine, m00014:L247) for any hybrid or pet deployment mechanic returned nothing — the operative's 11 techniques (`ZERSETZUNG_TECHNIQUES`) operate on rival citizens and factions through dialogue and scheme resolution, not beast deployment. This would need a new technique or a new intervention type in the Zersetzung conversation engine.

### 7. Hybrid use: household pet

The hybrid is already a `BeastCompanion` in `campaign.pets[]` — the Domus pet roster, the Polity beast card, and the household fear bonus are **already wired** through the existing pet pipeline (`pets-and-beasts.md`).

**Finding: Household pet path is complete.** The design's "+5 fear" is a domino effect of having a hybrid pet, not a new mechanic — existing pets already contribute to household fear through `stepVice` and `polityEngine`.

### 8. The Junge splicing overlay vs the existing gene-vat

The design says (`atlantis-jungen.md:239`): "The genetic splicing produces a combat-stat hybrid but does not animate the surgical procedure; the scene is the existing Officina Generis stage with a new splicing overlay."

**Finding: The existing `hybridBreedSentient` is a pure engine function with no scene.** The gene-vats announcement is a Markus briefing line; there is no "Officina Generis stage" in the current codebase. Adding a splicing overlay scene would be new UI work regardless of which engine function is called.

### 9. Cross-check: `spliceBeastGenetics` — a different operation

`src/game/beastLabEngine.ts:265–302` (m00033) exports `spliceBeastGenetics`, which adds the `genetic_splice` mutation to an existing beast companion and boosts its stats (`+6 ATK, +2 ARM, +18 HP`). Cost: 180 DA. Requires `Genetic Splicing` tech. **This function modifies a beast, not a human** — it is a beast-only operation and is irrelevant to the Jungen Fourth Rite, which splices beast genes into a human subject.

### 10. The hidden dependency: `GENETIC_SPLICING_TECH`

Both `hybridBreedSentient` and `spliceBeastGenetics` gate on `campaign.researchedTechs.includes(GENETIC_SPLICING_TECH)` (`beastLabEngine.ts`). The Jungen design (`atlantis-jungen.md:210–229`) makes no mention of this research requirement. A player without the Genetic Splicing tech would see the Fourth Rite CTA greyed out with no explanation unless the readiness gate explicitly surfaces the missing tech. The Mädchen blood-rites ladder (`docs/madchen-blood-rites.md`) shows a precedent: `madchenOperationReadiness` returns a `reason` string surfaced via `aria-describedby` on the disabled CTA. The Jungen engine should mirror this pattern.

### 11. Beast donor gap: SPECTACLE_BEASTS vs BeastCompanion

The design specifies a choice of five beast donors matching `SPECTACLE_BEASTS` (`wolf`, `lion`, `chimera`, `bear`, `hyena`). However:
- `SPECTACLE_BEASTS` are `SpectacleBeast` string union members used by `spectacleUnleashBeast()` to spawn enemy `CombatUnit` fighters on the sand during a show
- `hybridBreedSentient` takes a `beastId: string` pointing to a `BeastCompanion` in `campaign.pets[]`
- There is no function that materialises a `SpectacleBeast` into a `BeastCompanion`

**The five donor options the design promises do not exist as usable entities.** To offer the player a choice of wolf/lion/chimera/bear/hyena donors, the implementation must either:
- Spawn five `BeastCompanion` entries from the `UNLEASHED_BEASTS` stat blocks (mapping `hp→maxHp`, adding synthetic `species`, `abilityId`, `id`, `origin` fields), or
- Gate the rite to the player's existing tamed pets and present whatever beasts they own

The Mädchen parallel is instructive: the First Blood rite uses the Unterkind orphanage roster (`madchenFirstBloodOpponent()` in `src/game/madchenBloodRites.ts`), which is populated by the eugenics engine during normal play — the opponent already exists. The Jungen splicing rite has no equivalent pre-populated beast roster.

## Findings

| # | Severity | Problem | Required fix |
|:---|:---|:---|:---|
| F1 | **blocker** | `campaign.eugenics.hybrids[]` does not exist anywhere in the codebase. The design invents a data model that has never been declared (m00014:L222). A full-text search of `src/` for `eugenics\.hybrids\|hybrids\[\]` returned zero results (m00028). | Rewire the Fourth Rite to call `hybridBreedSentient(campaign, beastId, targetId, 'slave')` from `src/game/beastLabEngine.ts:487` and reference `campaign.pets[]` instead. |
| F2 | **blocker** | The five SPECTACLE_BEASTS (`wolf`/`lion`/`chimera`/`bear`/`hyena`) are `SpectacleBeast` string literals (`spectacleInterventions.ts:79`) with no `BeastCompanion.stats`, `species`, `abilityId`, `generation`, or `id` fields. They cannot be passed to `hybridBreedSentient` because that function requires a real `BeastCompanion` in `campaign.pets[]` (m00058:L496). | Either (a) spawn five `BeastCompanion` entries from the `UNLEASHED_BEASTS` stat blocks (`spectacleInterventions.ts:672–719`) as donor stock during Junge splicing prep, mapping `hp→maxHp` and adding synthetic `species`/`abilityId`/`id`/`origin` fields, or (b) use the player's existing tamed pets as donors and drop the five-beast choice from the design. |
| F3 | **high** | The design claims `experimentGenetics` "produces strains, not hybrids" (accurate, `eugenicsGeneticsEngine.ts:46–129`) but does not acknowledge that `hybridBreedSentient` (`beastLabEngine.ts:487`) already does exactly what the Fourth Rite needs — consuming a human subject and producing a hybrid with derived beast stats. The design's proposed `spliceBeast` operation is a near-duplicate of an existing, tested function. | Acknowledge `hybridBreedSentient` as the existing path and reconcile the design's data model (`hybrids[]` vs `pets[]`) and tech gate (F4). Do not build a parallel engine. |
| F4 | **medium** | `hybridBreedSentient` requires `Genetic Splicing` tech (`beastLabEngine.ts:493`), gating the Junge's graduation behind research the player may not have. The design (`atlantis-jungen.md:210–229`) makes no mention of this dependency. | Add the tech check to the Jungen Fourth Rite readiness gate with a visible reason string (mirroring `madchenOperationReadiness` from `madchenBloodRites.ts`), or waive it for Junge-supervised splicing (the Junge's Officina Generis access could count as holding the tech for this operation only). |
| F5 | **medium** | The Zersetzung hybrid deployment path (−30 target confidence) has no engine support. `operativeEngine.ts` has no hybrid/pet deployment mechanic — its 11 `ZERSETZUNG_TECHNIQUES` operate on rival citizens through dialogue and scheme resolution, not beast deployment (m00014:L247). | Defer to Wave 112 (3D Zersetzung dialogue scene) or add a new `deployHybridTerror` technique to `src/game/jungenZersetzung.ts`. |
| F6 | **medium** | `spliceBeastGenetics` (`beastLabEngine.ts:265`) and `hybridBreedSentient` (`beastLabEngine.ts:487`) are two distinct functions with confusingly similar names. The Junge design's "genetic splicing" language could refer to either, but `spliceBeastGenetics` modifies beasts (no human involved), while `hybridBreedSentient` consumes a human to create a hybrid pet. | Use `hybridBreedSentient` explicitly in the Jungen engine; add a clarifying note to the design that `spliceBeastGenetics` is for beast-only gene work (the Beastmaster's path), not the Junge's rite. |
| F7 | **low** | The hybrid's "beast's combat stats" claim (`atlantis-jungen.md:222`) is imprecise. `hybridBreedSentient` adds `+8 HP`, `+3 ATK`, `+1 ARM` to the beast's stats (`beastLabEngine.ts:530–534`) — the hybrid is stronger than the donor beast, not a 1:1 copy. | Clarify the stat derivation formula in the design: `hybrid.maxHp = beast.maxHp + 8`, `hybrid.attack = beast.attack + 3`, `hybrid.armor = beast.armor + 1`. |
| F8 | **low** | The mutagen dosage cost and the beast-tier scaling described in the design (`atlantis-jungen.md:217`) have no parallel in `hybridBreedSentient`, which costs a flat 300 DA. The viceEngine dosing table (`atlantis-jungen.md:98–105`) lists Morphia at "−15 psyche, +20 dependence" for splicing but `hybridBreedSentient` accepts no substance parameter. | Either add a `mutagenDose` parameter (with cost scaling by beast stats) to the Junge wrapper around `hybridBreedSentient`, or accept the flat 300 DA cost and note the Morphia dosing as a separate pre-splicing step (the Junge doses himself, not the subject). |

### 12. Mid-review update: darkness meter and per-rite sealed flags

During this review, the design was updated (`atlantis-jungen.md:20–27`, `51–56`, `83–122`; m00076, m00078, m00080) with the following changes relevant to the Fourth Rite:

- **`JungenMindRiteRecord`** (`atlantis-jungen.md:51–56`): Each rite now has a per-rite sealed flag with provenance fields. The splicing record is `splicing: { sealed: boolean; cycle: number; beastId: string; subjectId: string; mutagenId: string }` — this is good provenance and mirrors the Mädchen `bloodRite: N` metadata on `SpectatorBout`.
- **`darkness` meter** (0–100): Replaces `cunning` as the operational meter. Each point above 10 adds +0.3% Zersetzung belief erosion and +0.15% interrogation info yield. Darkness rises with every successful rite — including splicing.
- **Auto-satiate at darkness ≥ 85**: The Junge seizes control without the player's leave, breaks a mind (Zersetzung if they have beliefs, torture otherwise), and darkness resets by 25–50. The victim goes to the Asylum or is tortured to death. **Anyone is fair game** — fellow Junge, citizen, guard, the Psychiatrist herself.
- **Psychiatrist treatment**: Reduces darkness by `d6 + 3`, capped at 4 sessions per Junge. Beyond the cap, "the root cannot be reached."
- **The Mädchen parallel** (lines 119–122): The table comparing bloodlust to darkness correctly notes that the Psychiatrist can ease darkness while the Keeper restrains bloodlust physically.

**Impact on the Fourth Rite review:**
1. The `splicing.sealed` boolean and provenance fields (`beastId`, `subjectId`, `mutagenId`) are well-designed — they mirror the Mädchen pattern of per-rite sealed flags with settlement metadata.
2. The `beastId` field on the splicing record still faces F2 — it expects an id that must resolve to a `BeastCompanion` in `campaign.pets[]` for `hybridBreedSentient` to work, but SPECTACLE_BEASTS are string literals with no corresponding pet entries.
3. The darkness auto-satiate at 85 adds a risk dimension: the Junge could seize control during or immediately after the splicing rite, potentially attacking the Psychiatrist or a fellow Junge. This is narratively rich but requires engine support — `stepJungenDarkness(campaign)` must fire the shadow seizure as part of the cycle step, similar to `stepMadchenRampage` (`src/game/madchenRampage.ts`).
4. The `mutagenId` field on the splicing record is new — it implies a mutagen item or currency that does not exist in the current vice economy (the `SubstanceId` union is `soma | nectar | dust`).

## Findings

| # | Severity | Problem | Required fix |
|:---|:---|:---|:---|
| F1 | **blocker** | `campaign.eugenics.hybrids[]` does not exist anywhere in the codebase. The design invents a data model that has never been declared (`atlantis-jungen.md:286`, m00080:L286). A full-text search of `src/` for `eugenics\.hybrids\|hybrids\[\]` returned zero results (m00028). | Rewire the Fourth Rite to call `hybridBreedSentient(campaign, beastId, targetId, 'slave')` from `src/game/beastLabEngine.ts:487` and reference `campaign.pets[]` instead. |
| F2 | **blocker** | The five SPECTACLE_BEASTS (`wolf`/`lion`/`chimera`/`bear`/`hyena`) are `SpectacleBeast` string literals (`spectacleInterventions.ts:79`) with no `BeastCompanion.stats`, `species`, `abilityId`, `generation`, or `id` fields. They cannot be passed to `hybridBreedSentient` because that function requires a real `BeastCompanion` in `campaign.pets[]` (m00058:L496). The `splicing.beastId` provenance field (`atlantis-jungen.md:55`) cannot be populated from SPECTACLE_BEASTS alone. | Either (a) spawn five `BeastCompanion` entries from the `UNLEASHED_BEASTS` stat blocks (`spectacleInterventions.ts:672–719`) as donor stock during Junge splicing prep, mapping `hp→maxHp` and adding synthetic `species`/`abilityId`/`id`/`origin` fields, or (b) use the player's existing tamed pets as donors and drop the five-beast choice from the design. |
| F3 | **high** | The design claims `experimentGenetics` "produces strains, not hybrids" (accurate, `eugenicsGeneticsEngine.ts:46–129`) but does not acknowledge that `hybridBreedSentient` (`beastLabEngine.ts:487`) already does exactly what the Fourth Rite needs — consuming a human subject and producing a hybrid with derived beast stats. The design's proposed `spliceBeast` operation is a near-duplicate of an existing, tested function. | Acknowledge `hybridBreedSentient` as the existing path and reconcile the design's data model (`hybrids[]` vs `pets[]`) and tech gate (F4). Do not build a parallel engine. |
| F4 | **medium** | `hybridBreedSentient` requires `Genetic Splicing` tech (`beastLabEngine.ts:493`), gating the Junge's graduation behind research the player may not have. The design (`atlantis-jungen.md:278–288`) makes no mention of this dependency. | Add the tech check to the Jungen Fourth Rite readiness gate with a visible reason string (mirroring `madchenOperationReadiness` from `madchenBloodRites.ts`), or waive it for Junge-supervised splicing (the Junge's Officina Generis access could count as holding the tech for this operation only). |
| F5 | **medium** | The Zersetzung hybrid deployment path (−30 target confidence) has no engine support. `operativeEngine.ts` has no hybrid/pet deployment mechanic — its 11 `ZERSETZUNG_TECHNIQUES` operate on rival citizens through dialogue and scheme resolution, not beast deployment (`atlantis-jungen.md:314`). | Defer to Wave 112 (3D Zersetzung dialogue scene) or add a new `deployHybridTerror` technique to `src/game/jungenZersetzung.ts`. |
| F6 | **medium** | `spliceBeastGenetics` (`beastLabEngine.ts:265`) and `hybridBreedSentient` (`beastLabEngine.ts:487`) are two distinct functions with confusingly similar names. The Junge design's "genetic splicing" language could refer to either, but `spliceBeastGenetics` modifies beasts (no human involved), while `hybridBreedSentient` consumes a human to create a hybrid pet. | Use `hybridBreedSentient` explicitly in the Jungen engine; add a clarifying note to the design that `spliceBeastGenetics` is for beast-only gene work (the Beastmaster's path), not the Junge's rite. |
| F7 | **low** | The hybrid's "beast's combat stats" claim (`atlantis-jungen.md:286–287`) is imprecise. `hybridBreedSentient` adds `+8 HP`, `+3 ATK`, `+1 ARM` to the beast's stats (`beastLabEngine.ts:530–534`) — the hybrid is stronger than the donor beast, not a 1:1 copy. | Clarify the stat derivation formula in the design: `hybrid.maxHp = beast.maxHp + 8`, `hybrid.attack = beast.attack + 3`, `hybrid.armor = beast.armor + 1`. |
| F8 | **low** | The `mutagenId` field on `JungenMindRiteRecord.splicing` (`atlantis-jungen.md:55`) implies a mutagen item that does not exist in the current vice economy. The `SubstanceId` union (`viceEngine.ts:23`) is `soma | nectar | dust` — there is no `morphia` or `mutagen` substance. The Morphia dosing row in the Junge vice table (`atlantis-jungen.md:104`) references a substance that `consumeSubstance` (`viceEngine.ts:419`) cannot resolve. | Either (a) add `morphia` to the `SubstanceId` union and the `SUBSTANCE_META` table in `viceEngine.ts`, or (b) make `mutagenId` a reference to a custom `Mutagen` type defined in the Jungen engine, separate from the vice economy. |
| F9 | **low** | The darkness auto-satiate at 85 (`atlantis-jungen.md:94`) fires a shadow seizure that can target "anyone, including the Psychiatrist." If the seizure fires immediately after the splicing rite (which raises darkness), the player could lose control of the Junge before they see the hybrid's arena debut. | Add a grace period (1 cycle) after the Fourth Rite before the auto-satiate can fire, mirroring the Mädchen rampage which only fires at `bloodlust ≥ 90` after three sealed bloods. |

## Wave-2 task

**Task: Rewire the Jungen Fourth Rite to `hybridBreedSentient`**

- **Subject:** Reconcile Junge genetic splicing with `hybridBreedSentient`
- **Description:** Replace every reference to `campaign.eugenics.hybrids[]` with `campaign.pets[]` in `docs/atlantis-jungen.md` §Genetic splicing (line 286). Wire the Junge's Fourth Rite CTA to call `hybridBreedSentient(campaign, beastId, targetId, 'slave')` from `src/game/beastLabEngine.ts:487`. Decide on beast donors: either spawn five `BeastCompanion` entries from the `UNLEASHED_BEASTS` stat blocks as donor stock, or gate the rite to require at least one tamed pet. Add the `Genetic Splicing` tech check to the readiness gate. Document the stat derivation formula (`beast.stats + offset`). Define the `mutagenId` field on `JungenMindRiteRecord.splicing` — either add `morphia` to the vice economy `SubstanceId` union or create a Jungen-specific `Mutagen` type. Add the post-Fourth-Rite darkness auto-satiate grace period (1 cycle). Defer Zersetzung hybrid deployment to Wave 112.
- **In scope:** `docs/atlantis-jungen.md` (genetic splicing section), new Jungen engine file or `src/game/jungenEngine.ts` (Fourth Rite branch), `src/game/beastLabEngine.ts` (read-only, no changes — the Junge engine calls it).
- **Out of scope:** Zersetzung hybrid deployment, 3D splicing overlay scene, new `campaign.eugenics.hybrids[]` data model.

## Confidence

**High** on the engine mismatch (F1–F3 are file:line anchored).
**High** on the SPECTACLE_BEASTS gap (F2 — the type mismatch between `SpectacleBeast` string and `BeastCompanion` is unambiguous).
**Medium** on the Zersetzung integration (F5) — the operative engine is large and the search was grep-based, not a full function-by-function audit.
**Medium** on the darkness auto-satiate timing (F9) — the Mädchen rampage provides a precedent (`stepMadchenRampage` fires in the cycle step), but the Junge shadow seizure's trigger conditions need a dedicated engine function.
**Low** on the mutagen cost model (F7, F8) — these are design preferences, not engine defects, though the `mutagenId` field creates a new dependency on a nonexistent substance.

## Not verified

- Whether `beastId` can point to a non-existent pet (i.e., whether we can spawn a temporary beast companion for the splicing scene and discard it if unused) — `hybridBreedSentient` requires a real tamed pet in `campaign.pets[]`.
- The full `operativeEngine.ts` function surface beyond the 11 `ZERSETZUNG_TECHNIQUES` — the search (`grep` for `hybrid|pet|beast` in that file) was negative but a manual audit was not performed.
- The `+15 crowd fervor` arena bonus claim — the spectacle grade engine (`src/game/spectacleGrade.ts`) computes fervor from bout stats dynamically; a hybrid pet in the arena would feed that engine naturally, but the exact delta needs a seeded bout test.
- Whether the Junge's "graduation" should gate on the hybrid's creation or on some subsequent use (arena debut, Zersetzung deployment) — the design says "graduates Elite after the splicing resolves" but the existing `graduateJungenIfReady` does not exist yet.
- The Psychiatrist's `tortureInmate` and `experimentOnInmate` verbs (`src/game/psychwarEngine.ts:402–463`) as potential shadow-seizure targets — the asylum engine's `psychState` field travels with enslaved inmates, but a Junge breaking a fellow Junge's mind into the asylum requires a new path: `commitToAsylum(heirId, cause: 'jungen_shadow_seizure')`.


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
