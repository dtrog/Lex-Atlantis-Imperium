# Wave 109 — Zersetzung Officer Review

## Verdict

**PASS with reservations.** The Jungen design (`docs/atlantis-jungen.md`, revision 2 as of
2026-12-25) is a faithful transposition of Zersetzung doctrine into a playable
heir-progression ladder. The five doctrinal grounds, all eleven techniques, the Exemplum
sine cruore walking-ghost outcome, and the Mädchen-darkness parallel are correctly
referenced. The new darkness meter (0–100), auto-satiate ceiling at 85, Psychiatrist
treatment cap (4 sessions, d6+3 reduction) and per-rite sealed `JungenMindRiteRecord`
booleans are sound mechanical innovations. However, three gaps will make Wave 110 feel like
a reskinned arena combat unless the dialogue engine, gang AI, and rival counterplay are
strengthened. A "cunning"→"darkness" terminology inconsistency persists in the gang-call and
rite-reward sections of the doc. One concrete Wave-2 task prescribed.

## Evidence inspected

- **`docs/atlantis-jungen.md`** (418 lines, revision 2) — the design doc under review: four
  mind rites, darkness meter with auto-satiate ceiling (lines 20–27, 83–122), Psychiatrist
  treatment cap (lines 105–113), Mädchen comparison table (lines 117–122), per-rite sealed
  `JungenMindRiteRecord` with `sealed: boolean` + provenance fields (lines 51–56),
  `JungenRecord` with `darkness`, `psychiatristSessions`, `gang`, `viceDoses`,
  `mindRites` (lines 58–80), gang system (lines 136–155), vice dosing (lines 157–177),
  3D Zersetzung dialogue engine (lines 179–220), humiliation gauge and walking ghost
  (lines 213–220), street combat (lines 222–238), torture/interrogation/splicing rites
  (lines 240–294), screen flow (lines 334–362), implementation plan (lines 377–385).

- **`docs/zersetzung-and-propaganda.md`** (316 lines) — the primary doctrinal manual: five
  grounds (lines 20–24), eleven `ZERSETZUNG_TECHNIQUES` with costs and psyche hits
  (lines 28–42), target effects (lines 45–53), `rival_faction` disenfranchisement at
  influence ≤ 20 (line 50), `Exemplum sine cruore` principle (line 5, line 25),
  office-gating (§II), State Security Commission (lines 60–79). Psychwar pipeline:
  broken minds → Asylum → enslavement/torture/experiment (§IX).

- **`src/game/operativeEngine.ts`** (403 lines) — `OPERATIVE_ARCHETYPES` Zersetzer entry
  at 260 DA, `Solutor Mentis` title, Stasi sourceRef (line 34). `directOperative`
  standing orders (lines 162–204). `stepOperatives` Zersetzung branch (lines 234–251):
  autonomous decomposition via `applyZersetzung`. First rival strike per cycle lock.

- **`src/game/tortureEngine.ts`** (363 lines) — `TORTURE_TECHNIQUES`: 10 methods from
  `cold_interrogation` to `gudjonsson_suggestibility`, KUBARK/Gudjonsson sourced
  (lines 36–46). `interrogatePrisoner` (lines 77–122), `makeExample` (lines 125–195),
  `beastInterrogation` (lines 202–246), `applyTortureAct` (lines 311–363).

- **`src/game/viceEngine.ts`** (783 lines) — Soma/Nectar/Dust substances (lines 23–28),
  `consumeSubstance` (lines 419–557), `CHEMIST_DOSE_DEPENDENCE = 12` (line 77), drug lab
  and worker assignment. Morphia is not yet in `SUBSTANCE_META`.

- **`src/game/psychwarEngine.ts`** (464 lines) — `WUNDERWAFFEN_CATALOG` (lines 57–260),
  `deployWonderWeapon` (lines 304–359), `enslaveInmate` (lines 362–399): Asylum → slave,
  `tortureInmate` (lines 402–434): Psychiatrist office, `experimentOnInmate`
  (lines 437–464).

- **`src/game/propagandaEngine.ts`** (lines 119–131) — `ZERSETZUNG_TECHNIQUES` array.
  `PSYCHE_HIT` map (lines 134–146): 8–30 range. `zersetzungPsycheHit()` (line 155).

- **`src/game/rivalSchemes.test.ts`** (253 lines) — imports `applyZersetzung`. No
  `rivalSchemes.ts` engine exists.

- **`docs/madchen-blood-rites.md`** (141 lines) — sequential ladder with rite-specific
  settlement metadata; the Jungen's per-rite sealed booleans mirror this proven pattern.

## Findings

### F1 · Dialogue template coverage is thin (medium)

**File:** `docs/atlantis-jungen.md:202–206` vs `src/game/propagandaEngine.ts:119–131`

Three scene templates are named (Character Assassination → Forum, Rumor Seeding → Nocturne,
Hiring Actors → staged betrayal). The other eight fall back to "a generic tree"
(line 399). Each technique carries a distinct `PSYCHE_HIT` (8–30) and cost (45–95 DA), but
only three have authored branches. A player picking Time Is a Circle (85 DA, psyche hit 30)
should see gaslighting — rearranged routines, denied memories — not a generic denunciation.
The technique selector is a price list without 11 distinct dialogue trees.

**Fix:** Author the three heaviest techniques (Time Is a Circle, Hiring Actors, Pebble
Counters) in Wave 110; lower-impact techniques share families (Intimidation + Dead Bird as
"menace" variants). Complete the set in Wave 112.

### F2 · Street combat fallback is explicitly CombatArena3D (medium)

**File:** `docs/atlantis-jungen.md:222–238`

Failed dialogue → `CombatArena3D` with Civic Quarter backdrop: same tile geometry, same
elemental combos (Overload Detonation, Thermal Shatter, Superconduct, Lex Annihilation),
same AP system. Scaling stats from Intellect/Cunning instead of Might/Agility is a variable
swap, not a different combat paradigm. A Junge street fight that plays identically to a
Mädchen arena bout or a siege will undermine "battle of the mind."

**Fix:** Remove elemental combos from street fights (no Aether conduits on the street).
Replace the AP ability bar with "dialogue gambits" (taunt, threaten, blackmail) that spend
darkness instead of energy. Let gang allies appear as dialogue boosters, not extra combat
units. Reserve CombatArena3D for the ambush path and make the ambush a Zersetzung trap,
not a field battle.

### F3 · Rival Zersetzung counter-engine does not exist (high)

**File:** No `src/game/rivalSchemes.ts` — only `rivalSchemes.test.ts` exists.
`docs/atlantis-jungen.md` does not address rival counter-Zersetzung.

Real Stasi decomposition was two-sided: dissidents counter-decomposed informants. A rival
faction Zersetzer should detect Jungen operations, deploy counter-techniques from the same
`ZERSETZUNG_TECHNIQUES` table, and force the player to split attention between attack and
defence.

**Fix:** Design `rivalSchemes.ts` in Wave 110. A rival faction with influence ≥ 40 and
Jungen heat ≥ 30 deploys one counter-technique per cycle, raising heat +8 and lowering
active Zersetzung dialogue confidence by 15. The player assigns a Junge to
counter-surveillance (80% detection, trading gang-up boost for defence).

### F4 · Gang boost is numeric, not qualitative (low)

**File:** `docs/atlantis-jungen.md:144–155`

Calling a gang member adds "+2 conversation turns and +25% belief-erosion" — a damage
multiplier, not a doctrinal contribution. Real Zersetzung operatives handled different
dimensions (one isolated socially, another spread rumors, a third planted the dead bird).

**Fix:** Let each called brother's technique compose with the active Junge's: two
techniques = a "combo" dialogue branch with a unique scene and a psyche hit at `sum of
PSYCHE_HIT × 0.75`. Rewards building a complementary gang.

### F5 · Vice dosing needs new engine path for darkness (low)

**File:** `docs/atlantis-jungen.md:157–177` vs `src/game/viceEngine.ts:419–557`

The dosing table uses Soma/Nectar/Dust/Morphia for temporary intellect boosts. Morphia is
not in `SUBSTANCE_META`. `consumeSubstance` adds `drugAddiction` and `affinity` but has no
stat-boost path — no temporary darkness or intellect modifier. The Junge dosing table
demands `JungenViceDose` on `JungenRecord` and a new engine path that modifies dialogue
stats for one mission.

**Fix:** Add `morphia` to `SUBSTANCE_META` in Wave 110. Extend `consumeSubstance` or
add `doseJungeWithVice` writing `JungenViceDose` with substance, bonus, duration, and
side-effect. `resolveJungenZersetzung` clears expired doses.

### F6 · "Cunning" terminology inconsistency with darkness (low)

**File:** `docs/atlantis-jungen.md` — lines 144–145, 154, 185–186, 199, 208, 239

The meter is now "darkness" (lines 20–27, 64–67, 83–122) but "cunning" persists in the
gang-call cost (line 145: "spend cunning to call in a gang member"), the gang reward
(line 154: "cunning reward"), the dialogue engine interfaces (line 199: "cunning gain"),
and the rite payouts (line 208: "pays cunning"; line 239: "cost: cunning"; line 252:
"cunning stat"). The doc should use "darkness" uniformly — a Junge "spends darkness to
call a brother," "gains darkness from a Zersetzung demolition," and the Mädchen comparison
table (line 117) should read "Darkness drives him to break the mind" (it already does).
This is a doc-level find-and-replace, not an engine bug — but it will confuse implementers.

**Fix:** Replace all remaining "cunning" references in `docs/atlantis-jungen.md` with
"darkness" where they refer to the Junge operational meter. Keep "cunning" only where it
refers to the base `stats.cunning` attribute (e.g. the enrolment gate at line 38,
intellect/cunning stat scaling).

### F7 · Walking ghost path reconciled with Asylum pipeline (resolved)

**File:** `docs/atlantis-jungen.md:20–31` vs `docs/zersetzung-and-propaganda.md:45–53`

Revision 2 now addresses this: "the Jungen breaks the mind: his victim is sent to the
Asylum a husk of the person they were, or is tortured to death underground" (lines 29–31).
The Mädchen comparison table confirms "Victim is sent to the Asylum a husk, or tortured to
death underground" (line 120). The walking ghost (humiliation 100, psyche 0) at line
218–220 is a Zersetzung endpoint — the target becomes a `Quaestor Animi` informant — which
sits alongside the Asylum path as an alternative, not a contradiction. Both honour Exemplum
sine cruore: the target is not killed, only rendered harmless.

**No action required.** The two endpoints (Asylum husk vs Quaestor Animi informant) are
complementary, not conflicting. Document their distinction in the Zersetzung manual §I.3
during Wave 110.

### F8 · Sequential rite gating is UI-only, not engine-enforced (low)

**File:** `docs/atlantis-jungen.md:133–134` vs `src/game/tortureEngine.ts:36–46`

The design says rites are sequential, but `interrogatePrisoner`, `applyTortureAct`, and
`beastInterrogation` do not check `jungen.mindRites.zersetzung?.sealed`. A player holding
the Torturer office can torture anyone — the Junge rite lock is on the Junge's card, not
the engine. With the new per-rite `sealed` booleans in `JungenMindRiteRecord` (lines
51–56), this is now checkable: gate the Junge-specific bonuses (darkness multiplier, vice
dosing, audience bonus) behind `mindRites.<rite>.sealed`.

**Fix:** Gate Junge participation bonuses behind the per-rite `sealed` flags. The
underlying engines remain usable by the player through their own office, but the Junge's
darkness multiplier and rite-specific benefits require the corresponding sealed boolean.

### F9 · Darkness auto-satiate needs victim-selection rules (low)

**File:** `docs/atlantis-jungen.md:92–103`

The shadow seizure at darkness ≥ 85 is well-defined in narrative ("The shadow took him")
but the victim-selection logic ("nearest present target — a fellow Junge in the gang, a
citizen on the street, a guard at post, the Psychiatrist herself") is underspecified for
implementation. Which entity is "nearest" when the Junge is between missions — in the
Domus, on the Polity card, mid-cycle? Does the Psychiatrist get priority if the Junge is
currently under treatment? Does a gang brother with higher darkness get targeted first?

**Fix:** Define `selectShadowSeizureTarget(campaign, jungeId)` in Wave 110: preference
order is (1) a gang brother with darkness ≥ 50, (2) the Psychiatrist if the Junge has
`psychiatristSessions ≥ 1`, (3) a random citizen in the Junge's current district,
(4) a random guard. If no target exists, the seizure fires next cycle. Document the
priority in the Jungen doc.

## Wave-2 task

**Subject:** `rivalSchemes.ts` — Counter-Zersetzung engine for rival factions

**Scope:** `src/game/rivalSchemes.ts` (new), `src/game/types.ts` (`RivalScheme`,
`RivalCounterTechnique` types), `src/game/propagandaEngine.ts` (reuse
`ZERSETZUNG_TECHNIQUES` and `PSYCHE_HIT`), `src/game/rivalSchemes.test.ts` (extend
existing suite).

**Objective:** A rival faction with influence ≥ 40 and detection threshold met (heat ≥ 30
on any enrolled Junge) deploys one Zersetzung counter-technique per cycle picked from
`ZERSETZUNG_TECHNIQUES`. Raises the Junge's heat +8, lowers active Zersetzung dialogue
confidence by 15, writes a `rival_scheme` deed. Player may assign a Junge to
counter-surveillance — trading gang-up boost for 80% detection and neutralization. A
neutralized scheme refunds 50% heat and inflicts no confidence penalty.

**Acceptance criteria:**
1. `stepRivalSchemes(campaign)` fires once per cycle per eligible rival (influence ≥ 40, a
   Junge with heat ≥ 30 exists).
2. Detected scheme picks random technique from `ZERSETZUNG_TECHNIQUES`, applies heat delta,
   logs `rival_scheme` deed with technique name and Junge id.
3. `assignJungeCounterSurveillance(campaign, jungeId)` sets `counterSurveillance: true`,
   consumed by `stepRivalSchemes`. Junge on counter-surveillance excluded from gang roster.
4. Counter-surveillance detection chance: 80%. Neutralized schemes: heat +4, no confidence
   penalty.
5. Unit test: no eligible rival → idle; heat 25 → idle; heat 35 → fires;
   counter-surveillance neutralization; gang-exclusion of surveilling Junge.
6. `npm run lint` and `npm test` must pass.

**Out of scope:** Rival schemes modifying dialogue trees or spawning enemy dialogue units.
Rival schemes targeting non-Jungen heirs. Darkness auto-satiate victim selection (F9).

## Confidence

**High** on doctrinal fidelity: all five grounds, all eleven techniques, Exemplum sine
cruore, and the Mädchen-darkness parallel are correctly cited. The new `JungenMindRiteRecord`
with per-rite sealed booleans, the darkness ceiling at 85, and the Psychiatrist treatment
cap at 4 sessions are mechanically sound and well-specified.

**Medium** on implementation readiness: three dialogue templates authored, street combat is
CombatArena3D without modification, no rival counter-engine exists, morphia is absent from
`viceEngine.ts`, "cunning" terminology inconsistency persists in gang/rite sections,
auto-satiate victim-selection is underspecified. All fixable in Wave 110 if findings are
addressed before `jungenEngine.ts` begins.

**Not verified:** The 3D scene backdrop (Civic Quarter alley, forum, tavern — lines
183–186) — no Blender scene or GLB file cited. The authored dialogue trees (20–40 lines,
line 185) do not exist yet. `jungenZersetzung.ts`, `jungenEngine.ts`, `jungenOperations.ts`
modules absent from repository — engine interfaces are design intent. Mädchen comparison
surfaces read as templates but internals not audited for reuse. E2E blueprints are specs,
not passing tests.

---

Only file written is this report. No app/tests/git changes.


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
