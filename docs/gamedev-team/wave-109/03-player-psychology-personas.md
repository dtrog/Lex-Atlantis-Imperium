# Wave 109 — Psychologist & Player Personas Review

**Date:** 2026-12-25 · **Seat:** 03 — Psychologist + Player Personas (Wicked / Sadistic / Machiavellian Gamers + Psychiatrist)  
**Design doc:** [`docs/atlantis-jungen.md`](../../atlantis-jungen.md) (updated with Darkness §, per-rite sealed booleans, Psychiatrist treatment)  
**Counterpart reference:** [`docs/madchen-first-blood-to-knife.md`](../../madchen-first-blood-to-knife.md), [`docs/madchen-blood-rites.md`](../../madchen-blood-rites.md)  
**Existing engines inspected:** [`src/game/operativeEngine.ts`](../../../src/game/operativeEngine.ts), [`src/game/tortureEngine.ts`](../../../src/game/tortureEngine.ts), [`src/game/viceEngine.ts`](../../../src/game/viceEngine.ts), [`src/game/psychwarEngine.ts`](../../../src/game/psychwarEngine.ts), [`docs/zersetzung-and-propaganda.md`](../../../docs/zersetzung-and-propaganda.md)

## Verdict

**Pass with confidence** — the Jungen design understands its target players and the Darkness update closes the largest gap from the original spec: a Junge-specific inner-cost gauge that rises with every rite, sharpens his techniques, and eventually seizes control. The four-rite ladder, the 3D Zersetzung dialogue with visible target confidence, the gang-up mechanic, the vice-as-weapon table, the humiliation gauge, and now the auto-satiate ceiling at darkness 85 each land for a distinct player motivation. Remaining gaps are implementation-wave deficiencies (authored dialogue depth, gang-loyalty stakes, walking-ghost spectacle), not design flaws.

## Evidence inspected

- `docs/atlantis-jungen.md:1–418` (updated) — full Wave 109 design: enrolment gate (`intellect+cunning ≥ 16`, line 39), **Darkness** (0–100) rising with rites and cruelty, +0.3% belief erosion / +0.15% info yield per point above 10 (lines 83-91), **auto-satiate at 85** — shadow seizure breaks nearest mind without player leave, anyone is fair game including the Psychiatrist (lines 93-103), **Psychiatrist treatment**: `d6+3` darkness reduction once per cycle, capped at 4 sessions — root cannot be reached (lines 105-113), **per-rite sealed booleans** in `JungenMindRiteRecord` (lines 51-56), **Mädchen executes / Jungen breaks** comparison (lines 115-122), gang system (up to 4, lines 136-155), vice dosing table (soma/nectar/dust/morphia, lines 164-177), Zersetzung conversation engine (lines 190-210), humiliation gauge (walking ghost, lines 215-220)
- `docs/madchen-first-blood-to-knife.md:1–67` — Mädchen covert ladder (sabotage/bombing/assassination, bloodlust-gated, lines 11-20), heat system (80-heat lock, 8-per-cycle cooling, lines 17-18), bloodlust tiers (Cold through Berserk, line 25)
- `docs/madchen-blood-rites.md:1–141` — four-blood ladder (Wave 104 rewrite, lines 19-24): First Blood (male Unterkind), Second Blood (double execution), Third Blood (beast + three Unterkind), Fourth Blood (near-berserk rampage at bloodlust ≥ 90)
- `docs/zersetzung-and-propaganda.md:1–316` — eleven Zersetzung techniques with exact psyche hits (`PSYCHE_HIT`, lines 42-43), `WILL FRACTURED` for hits ≥ 22, target effects (heir psyche → 0 → Asylum, line 54)
- `src/game/operativeEngine.ts:1–403` — Operative Cadre: Psychiatrist operative (lines 291-386): reform heals, tyranny breaks, commits heirs at psyche 0 to Asylum via `AsylumInmate` with `heirSnapshot` (lines 320-334)
- `src/game/tortureEngine.ts:1–363` — `TORTURE_TECHNIQUES` (9 techniques, lines 35-46), `applyTortureAct` (graded act, lines 311-362), `beastInterrogation` (lines 202-246)
- `src/game/viceEngine.ts:1–783` — substance economy, `CHEMIST_DOSE_DEPENDENCE = 12` (line 77), `consumeSubstance` for heir targets (lines 532-544), `stepVice` withdrawal drift (lines 117-305), `treatDrugAddiction` (lines 720-766)
- `src/game/psychwarEngine.ts:464` — `tortureInmate`, `enslaveInmate`, `experimentOnInmate` (asylum end-of-pipeline)

## Findings

### Player-motivation → mechanic map

| Player motivation | Design feature | Evidence | Verdict |
| :--- | :--- | :--- | :--- |
| Sadistic — watch a mind crack slowly | 3D Zersetzung dialogue, confidence 0–100, emotional state | `docs/atlantis-jungen.md:185-197` | Satisfied; authored depth is the open risk |
| Machiavellian — orchestrate others | Gang of up to 4, gang-up boosts, call cost | `docs/atlantis-jungen.md:136-155` | Satisfied; brothers lack independent agency |
| Wicked — puppet-master chemist | Vice dosing table, vice-as-weapon | `docs/atlantis-jungen.md:157-177` | Satisfied; must integrate with `viceEngine.ts` |
| Dark-triad — destroy character, not body | Humiliation gauge, walking ghost | `docs/atlantis-jungen.md:215-220` | Design satisfied; spectacle is a flag only |
| Psychiatrist — the inner cost | Darkness 0–100, auto-satiate 85, 4-session cap | `docs/atlantis-jungen.md:83-113` | Satisfied; closes the original inner-cost gap |
| Player — the price of power | Darkness bonus vs. seizure risk | `docs/atlantis-jungen.md:87-103` | Satisfied; tension is real and unavoidable |

### Wicked / Sadistic / Machiavellian Gamers

#### Sadistic — the Slow Erosion Loop

The Zersetzung dialogue (`docs/atlantis-jungen.md:179-220`) is the Jungen's primary verb. A 3D street scene with authored dialogue (20–40 lines, line 185) branching on player choice, with the target's `confidence` (0–100) and visible emotional state dropping in real time (line 197). Each of the eleven techniques maps to a distinct scene template: *Character Assassination* → public denunciation at the Forum; *Rumor Seeding* → whispered conversation in the Nocturne (lines 204-206). Success (confidence ≤ 0, line 208) cracks the target, optionally recruiting them as a `Quaestor Animi`.

This gets the shape right. Where the Mädchen's operations are a button click with a chance roll (`docs/madchen-first-blood-to-knife.md:16`), the Junge's Zersetzung is *a conversation the player steers*. The confidence meter and visible emotional state give sadistic players moment-by-moment feedback: watching the crack widen.

The updated **Darkness** system (lines 83-91) sharpens this: each point above 10 adds +0.3% belief erosion, so a darkness-50 Junge erodes belief 12% faster than a fresh one. The sadistic player is rewarded for *accumulating shadow* — the Junge becomes more effective at dismantling minds the more minds he dismantles. This is a self-reinforcing loop that sadistic players will chase.

**Risk: The generic fallback tree.** The design doc says dialogue trees are "seeded from ZERSETZUNG_TECHNIQUES" with a "fallback generic tree" (`docs/atlantis-jungen.md:399`). If the fallback covers more than 2–3 rare techniques, sadistic granularity collapses — *Time Is a Circle* (denying memories) must feel different from *Pebble Counters* (silent observers).

**Recommendation.** At least 8 of the 11 techniques need distinct authored branches by Wave 112. The generic fallback should cover at most *Pebble Counters*, *Simple Sabotage*, and *The Dead Bird*.

#### Machiavellian — the Orchestra Conductor

The gang system (`docs/atlantis-jungen.md:136-155`) gives the Machiavellian player up to 4 brothers to deploy as tools: +2 conversation turns with +25% belief erosion in Zersetzung, allied combat unit for 2 turns in street combat, "bad cop" resistance drop in interrogation. The caller pays cunning; the called brother earns a share (line 154). Strong design — the player *orchestrates*, not executes.

**Risk: Brothers are stat boosts.** The design doc notes "persistent gang AI is out of scope" (`docs/atlantis-jungen.md:403`). Called brothers are two-turn tactical tools with no individual ambition, rivalry, or betrayal vector. The Darkness auto-satiate at 85 (`docs/atlantis-jungen.md:93-103`) adds a new dimension here: a called brother whose own darkness is near the ceiling might seize *during* a joint mission — the player's instrument turns into a liability. This should be gated explicitly: at darkness ≥ 85, the gang-call CTA should carry a warning (`"This brother is on the edge — calling him may trigger a shadow seizure mid-mission."`).

**Recommendation.** Gang-loyalty gauge (0–100 per brother) as a natural Wave-111 addition. Called brothers gain loyalty on success, lose it on overuse or injury; at loyalty ≤ 20 they refuse the call or betray. Combine with the darkness-auto-satiate risk: a darkness-85+ brother called into a mission has a 30% chance to seize mid-scene against the caller.

#### Wicked — the Puppet-Master Chemist

The vice-as-weapon mechanic (`docs/atlantis-jungen.md:157-177`) is the Jungen's most distinctive wicked verb: dose the Junge for mission bonuses (soma `+4 cunning`, nectar `+6`, dust `+8`, morphia `+10`) or deploy vices against targets (dust in drink forces −15 psyche roll, nectar to prisoner lowers resistance 30%). The side-effects create meaningful tradeoffs.

**Risk 1: Standalone dosing table vs. existing vice engine.** The Junge dosing table defines its own bonuses and side-effects independently of `viceEngine.ts`. The existing engine has `CHEMIST_DOSE_DEPENDENCE = 12` (`src/game/viceEngine.ts:77`), `consumeSubstance` for heir targets (`src/game/viceEngine.ts:532-544`), and `stepVice` withdrawal drift. A Junge dosed through a standalone path is invisible to the existing vice economy — no withdrawal, no treatment, no dependence on the Chemist's ledger. The design doc's limits section (`docs/atlantis-jungen.md:409`) acknowledges this: "Vice dosing for Jungen extends the existing `consumeSubstance` path with a `targetId` branch."

**Risk 2: Perverse dosing cost.** The dose-cost formula (`substance price × Junge's current cunning / 20`, line 171) makes high-cunning Jungen *more expensive* to dose — punishing investment. Recommend capping at `substance price × 1.5` for graduated Jungen.

**Recommendation.** Wire the Junge dosing table into `consumeSubstance` (heir target, `src/game/viceEngine.ts:532-544`) so the existing dependence ledger, withdrawal drift, and `treatDrugAddiction` path apply. Keep the Junge-specific cunning bonus as a temporary mission buff on top.

#### Dark-Triad — the Humiliation Gauge (Walking Ghost)

The humiliation gauge (`docs/atlantis-jungen.md:215-220`) is the dark-triad endpoint: destroy character without martyrdom. At humiliation 100 / psyche 0, the target is a walking ghost — visible in the city but inert. The design doc explicitly states this is "seeded as a flag; the full citizen-pacification pipeline is a follow-up wave" (`docs/atlantis-jungen.md:411-413`).

**Risk: Ghost as flag, not spectacle.** A flag with no visible 3D-world effect is not a reward for the dark-triad player. The walking ghost needs a distinct Civic Quarter animation (slow gait, head down, NPCs avoiding them) and a Polity roster marker (`Ghost of <name>` with humiliation ledger tooltip) in the same wave as the Zersetzung dialogue (Wave 112).

### Psychiatrist

#### The Darkness Meter — Inner Cost as Power and Danger

The Darkness update (`docs/atlantis-jungen.md:83-113`) is the design's strongest psychological move and closes the largest gap in the original spec. Darkness 0–100 is the Junge's operational meter, rising with every successful rite and every gratuitous act of cruelty (line 86). Unlike the Mädchen's bloodlust — which gates operations and drives her to kill — darkness is a *dual-edged* resource: each point above 10 raises belief erosion (+0.3%) and intelligence yield (+0.15%), so the player *wants* a darker Junge. But darkness above 85 triggers the **shadow seizure** (lines 93-103): the Junge breaks a mind without the player's leave — a fellow Junge, a citizen, a guard, the Psychiatrist herself. Anyone is fair game.

This is the dark-triad mechanic the original spec was missing: the Junge who dismantles minds is himself dismantled by the shadow he cultivates. The player who chases the darkness bonus for higher Zersetzung yields is racing toward the auto-satiate ceiling. The shadow seizure is not a punishment — it is the logical endpoint of the sadistic feedback loop: the tool becomes the agent.

**What makes this work psychologically:**

1. **The bonus is genuine.** +0.3% belief erosion per point above 10 means a darkness-70 Junge has +18% belief erosion over a darkness-10 Junge. The difference is mechanically significant — enough that a min-maxing player will intentionally keep their Junge at darkness 60–80, riding the edge.

2. **The seizure is unavoidable at scale.** Four successful rites (Zersetzung at base darkness gain N, torture at M, interrogation at P, splicing at Q) plus gratuitous cruelty will push darkness past 85. The player can delay it with Psychiatrist treatment (d6+3 per session, up to 4 sessions, lines 107-108), but the 4-session cap means it is a stay of execution, not a cure. Every Junge who completes the four-rite ladder will eventually seize — the only question is whether the player manages him before or after graduation.

3. **The victim is personal.** "Anyone is fair game" (line 103) — the seizure targets the nearest present character: a fellow Junge in the gang, a citizen, a guard, the Psychiatrist. The player's own investment (a trained gang brother, a trusted operative) can be consumed by the Junge's shadow. This is the psychiatrist's worst-case scenario manifesting as gameplay: the patient destroys the doctor.

4. **The Mädchen comparison sharpens it.** The comparison table (`docs/atlantis-jungen.md:115-122`) frames this cleanly: "Bloodlust drives her to kill / Darkness drives him to break the mind"; "Fair game: anyone in reach / Fair game: anyone, including the Psychiatrist." Where the Mädchen's bloodlust is a combat meter that the Keeper can physically restrain, the Junge's darkness is a psychological meter that only the Psychiatrist can ease — and only four times.

#### Darkness thresholds at a glance

| Darkness | State | Belief-erosion bonus | Player-facing meaning |
| :---: | :--- | :--- | :--- |
| 0–10 | Innocent | 0% | No technique bonus; the baseline boy |
| 11–40 | Hardened | +0.3% … +9% | Riding the gain; a first Psychiatrist session erases most of it |
| 41–70 | Shadowed | +9% … +18% | The sweet spot: strong yield, still two sessions from the ceiling |
| 71–85 | At the edge | +18% … +22.5% | One bad rite from seizure; treatment budget nearly spent |
| **85** | **Shadow seizure** | — | Auto-satiate: breaks the nearest mind without player leave |
| 86–100 | Beyond reach | — | Post-seizure; resets 25–50, but 4 sessions are gone |

The curve is monotonic and the temptation is legible: every point of darkness buys effectiveness, and the only brake — four Psychiatrist sessions worth ~26 darkness — is finite. A player who pushes a Junge to darkness 70 and then treats him has bought +18% belief erosion for the rest of the game at the cost of two of four sessions. That is exactly the kind of dark-triad bargain that makes the mechanic feel like a decision rather than a stat.

**Open tuning question:** the design gives the multiplier but not the rite gains (it says "rises with every successful rite" without amounts, `docs/atlantis-jungen.md:86`). My Wave-2 task proposes concrete numbers (+18 Zersetzung, +12 Torture, +15 Interrogation, +20 Splicing) so that a full four-rite ladder lands a Junge near 65–75 darkness — the "shadowed" band — leaving the player one or two pushes from the ceiling. Those numbers must be tuned so the ceiling is reachable by a deliberate player within one cycle of graduation and not reachable accidentally in the first two rites.

#### The Psychiatrist — Easing the Shadow, Knowing the Limit

The Psychiatrist can treat the Junge once per training cycle, reducing darkness by `d6+3` (lines 107-108). After `psychiatristSessions ≥ 4`, treatment stops having effect — "the root cannot be reached" (line 110). The Junge belongs to the shadow alone beyond that point.

This is well-calibrated. With d6+3 averaging 6.5 points per session, four sessions can remove ~26 darkness total — roughly the accumulation from two rites plus some gratuitous cruelty. It is enough to pull a Junge back from the 85 ceiling once or twice but not indefinitely. The 4-session cap is the right number: enough to feel like genuine intervention, not enough to trivialize the darkness mechanic. A player who treats every training cycle will burn through all four sessions before the third rite is sealed; a player who saves them for emergencies can ride the edge longer.

**What the Psychiatrist subsection owes the player:**

1. **The treatment should be visible in the chronicle.** The existing Psychiatrist operative (`src/game/operativeEngine.ts:291-386`) already treats troubled heirs. A Junge treatment session should produce a chronicle entry quoting the darkness reduction: `"The Psychiatrist reached <name> — his darkness receded by 7 points (now 58). Two sessions remain."` The counter tells the player exactly what they are spending.

2. **The 4-session cap should be gated visibly.** The Junge's Polity card should show `Sessions: N/4` beside the darkness meter. When `psychiatristSessions ≥ 4`, the treatment CTA is greyed with `"The root cannot be reached."` — the same readable-refusal pattern the Mädchen Dossier uses for locked rungs (`docs/madchen-first-blood-to-knife.md:17`).

3. **The Psychiatrist-as-victim path must resolve cleanly.** If the shadow seizure targets the Psychiatrist (`docs/atlantis-jungen.md:112-113` — "the Psychiatrist herself is not immune"), two questions must be answered: (a) Does the Psychiatrist operative continue functioning as an autonomous agent? (If yes, from the Asylum? As a ghost? The existing `experimentOnInmate` in `psychwarEngine.ts` offers one answer — the Psychiatrist becomes an asylum inmate subject to the very experiments she once conducted.) (b) Can another Psychiatrist be spawned to replace her? The existing `spawnOperative` (`src/game/operativeEngine.ts:58-89`) spawns operatives by role without uniqueness checks — `committedCycle` on the AsylumInmate record would need to block re-spawning the same role while the original is institutionalized.

4. **The Psychiatrist operative should detect Junge darkness.** Currently the Psychiatrist's autonomous run (`src/game/operativeEngine.ts:291-386`) targets heirs with `disorder` or `psyche < 40`. If `jungen.darkness` is added to the heir record or if the Psychiatrist gets a Junge-specific diagnostic branch, a darkness-75+ Junge becomes a natural patient. Under reform the Psychiatrist treats him (-darkness, +affinity); under tyranny she accelerates his descent (+darkness, "The Psychiatrist sharpens his shadow — darkness now 82. The edge is near.").

#### Where the Mädchen Executes, the Jungen Breaks — Asylum Integration

The comparison table (`docs/atlantis-jungen.md:115-122`) frames the core asymmetry: "Victim dies clean on the blade / Victim is sent to the Asylum a husk, or tortured to death underground." This means the Junge's victims enter the existing asylum pipeline from `psychwarEngine.ts` — `tortureInmate`, `enslaveInmate`, `experimentOnInmate` — where the Mädchen's victims enter the undertaker's ledger. The design correctly routes Junge victims to the infrastructure that already exists for "broken minds," rather than creating a parallel victim pipeline.

The per-rite `JungenMindRiteRecord` (`docs/atlantis-jungen.md:51-56`) anchors each sealed rite to a specific victim ID, cycle, and technique — so the Chronicler, the Psychiatrist, and the player can trace every mind the Junge broke. This provenance is essential: the dark-triad player who has sealed four rites against four named victims has a *ledger*, not just a counter.

### Cross-Cutting Concern: Darkness vs. cunning — a stale second meter

The update makes **darkness** the operational meter, but the doc still spends and pays **cunning** in at least eight places: gang calls "cost: cunning" (`docs/atlantis-jungen.md:144`, `:234`); the bad-cop test uses the ally's cunning (`:259`); vice bonuses read `+4/+6/+8/+10 cunning` (`:166-169`); torture `infoYield` scales by `cunning × 0.02` (`:251-252`); Zersetzung "pays cunning" (`:199`, `:208`, `:274`); the card shows a "cunning ledger" (`:355`); and the Wave-110 plan still says `jungenOperations.ts (cunning/heat/operations ladder)` (`:382`). If darkness has replaced cunning as the meter, all of these are stale and the reader is looking at two words for the same number.

**Recommendation.** Either (a) keep darkness as the *pressure* gauge and cunning as the *spend/reward* currency, and say so in one sentence under the Darkness section — "darkness is not spent; cunning is"; or (b) drop cunning from the Junge card entirely and re-denominate the gang cost, vice bonus and torture yield in darkness points. Option (a) is cheaper and preserves the existing eleven-technique prose; option (b) is cleaner but touches ~10 lines. The engine must not ship with both meanings live.

The same sweep should catch the remaining "bloodlust" copy that was not renamed: `:355` ("mirroring the Mädchen bloodlust ledger") and `:382` ("cunning/heat/operations ladder") are the two places a reader would still see the old Mädchen template.

### Cross-Cutting Concern: The Two Psychiatrists

The design now has two Psychiatrist entities: (1) the autonomous operative (`src/game/operativeEngine.ts:291-386`, `Medicus Mentis`), and (2) the "Psychiatrist" who treats Junge darkness (a role described in the design doc, lines 105-113, not yet mapped to a specific mechanic). The design doc says "The Psychiatrist can treat the Junge" and "The Psychiatrist herself is not immune" — but does not specify whether this is the existing autonomous operative, a new office practice, a companion role, or a player verb. The existing Psychiatrist operative's `stepOperatives` path handles one heir per cycle; a per-Junge treatment verb with a session counter and a per-cycle limit is a different call pattern. Recommendation: specify in Wave 110 whether "the Psychiatrist" is the existing operative (add a `treatJunge` verb to its autonomous cycle), a new player practice (available when the player holds the Psychiatrist office or Imperator), or both (the operative treats autonomously, the player can also direct treatment from the Junge's Polity card).

## Wave-2 task

**Wire the Darkness mechanic, Psychiatrist treatment, and shadow seizure into `jungenEngine.ts`** — a single engine pass in Wave 110 that:

1. Implements `jungen.darkness` (0–100, default 10) in `JungenRecord`, rising by a fixed amount per sealed rite (Zersetzung +18, Torture +12, Interrogation +15, Splicing +20), by `+5` per gratuitous cruelty act (`applyTortureAct` without a mission objective), and by half the vice-dose side-effect psyche cost. Each point above 10 applies `beliefErosionMultiplier = 1 + (darkness - 10) × 0.003` and `infoYieldMultiplier = 1 + (darkness - 10) × 0.0015`.
2. Implements `treatJungeDarkness(campaign, jungeHeirId)` — reduces darkness by `d6+3`, increments `psychiatristSessions`. Refuses at `psychiatristSessions ≥ 4` with `"The root cannot be reached — treatment has no effect."` Gated once per training cycle.
3. Implements `checkJungenShadowSeizure(campaign): CampaignState` — called once per cycle after `stepOperatives`. For each Junge with `darkness ≥ 85`: select nearest valid target (fellow gang Junge, citizen, guard, Psychiatrist operative), execute one dark rite (Zersetzung if target has beliefs, torture otherwise), reset darkness by 25–50 (random), write chronicle entry `"The shadow took <name> — <victim> is broken beyond reach."`, commit victim to Asylum or record as tortured to death.
4. Wires the Per-rite `JungenMindRiteRecord` sealed booleans with provenance (target ID, cycle, technique) at rite completion.

**Acceptance:** `src/game/jungenEngine.test.ts` — darkness gain per rite (Zersetzung +18, Splicing +20), darkness multiplier (beliefErosion at darkness 50 = 1.12), treatment reduction (verify d6+3 range), 4-session cap refusal, shadow seizure at darkness 85 against gang brother, chronicle entry, victim committed to Asylum, darkness reset to 35–60. Per-rite sealed booleans with provenance match the rite that sealed them.

**In-scope:** `src/game/jungenEngine.ts`, `src/game/types.ts` (`JungenMindRiteRecord`, `jungen.darkness`, `jungen.psychiatristSessions`).  
**Out-of-scope:** authored Zersetzung dialogue trees, 3D scene, street combat, genetic splicing theatre, walking-ghost citizen 3D effect, gang-loyalty gauge, Psychiatrist-as-victim resolution (operative replacement), Vice dosing table integration (separate Wave-111 task).

## Confidence

**High** — the five lenses are addressed with specific evidence anchored to file:line references in the updated design doc and five engine files. The Darkness update closes the largest gap from the original spec: the Junge now has a psychological inner-cost gauge that sharpens his power, drives a player-visible ceiling, and seizes control without player leave. The Psychiatrist treatment (d6+3, capped at 4 sessions) is well-calibrated — enough to intervene, not enough to trivialize. Remaining gaps (authored dialogue depth, gang-loyalty stakes, walking-ghost 3D spectacle, the two-Psychiatrist dual-role question) are implementation-wave items, not design blockers.

**Not verified:** The Zersetzung dialogue tree authorship (the engine spec is reviewed, not the actual trees per technique); the 3D Civic Quarter backdrop for street combat (no Blender scene); the genetic splicing theatre (no code); the gang-call mechanic in live combat (no `CombatArena3D` integration code); the walking-ghost citizen 3D effect (explicitly follow-up, `docs/atlantis-jungen.md:411-413`); the per-rite darkness gain values (the engine spec gives multipliers and thresholds but the N/M/P/Q rite gains are placeholder estimates that need tuning during implementation).

---

_Seat 03 — Psychologist & Player Personas. Read-only review. No app, test, doc or git changes beyond this file._


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
