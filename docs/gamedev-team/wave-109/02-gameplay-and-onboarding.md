# Wave 109 — Gameplay & Onboarding Review

## Verdict

**NEEDS REVISION.** The Jungen design is thorough as a systems document, but the path from "first ten minutes" to "the player discovered and launched a Zersetzung dialogue" has six gaps that would make it undiscoverable without reading the wiki. The Mädchen counterpart shipped with a Polity card, an arena CTA, a four-blood ladder with `sealed`/`active`/`locked` state chips, readable refusal reasons, and a Dossier with per-rung cost labels — none of that scaffolding exists on the Jungen side. The design doc assumes it without calling for it, and the new-player path stops at the Mädchen step with no Jungen branch. The design itself is sound; the onboarding is not.

## Evidence inspected

| Source | Lines | What it told me |
| :--- | ---: | :--- |
| `docs/atlantis-jungen.md` | 1–418 | Full design doc: selection gate (intellect+cunning ≥ 16), four mind rites, darkness meter, gang system, vice dosing, screen-flow diagram (9 steps), implementation plan across waves 109–113 |
| `docs/madchen-first-blood-to-knife.md` | 1–67 | Shipped Mädchen ladder: Dossier, bloodlust meter, arena CTA, three operations with per-rung cost labels, heat cooling, seven unit tests, one browser E2E |
| `docs/madchen-blood-rites.md` | 1–141 | Four-blood ladder with settlement-aftermath cards, `sealed`/`active`/`locked` state chips, readable refusal reasons, six fresh-browser proof run, First Blood aftermath card with continue hint |
| `src/game/madchenEngine.ts` | 1–193 | Enrolment template: `hasMadchenPotential()` gates on grit ≥ 14 with a named reason, `enrollInMadchen()` writes `madchen.enrolled`, `stepMadchenTraining()` advances discipline tree, `graduateMadchenIfReady()` latches Elite |
| `src/components/MadchenOperationsPanel.tsx` | 1–316 | Shipped Polity UI: `Bloods N/4 · Drills N/4`, state chips, per-rite `requirements` with met/unmet checkmarks, `To the sand · win First Blood` CTA, Dossier with per-rung `DA · bloodlust` labels, readable `aria-describedby` refusal text, execution targets with threshold labels, `Feed the ledger` hunger hint |
| `src/game/newPlayerPath.ts` | 1–381 | Five-step guided arc: vetted → vetting_agent → spouse → heirs → madchen. **No Jungen step exists.** The Mädchen step's `reward` is "A Mädchen of the Imperium — a veteran before her time." |
| `docs/gamedev-team/wave-105/newplayer-notes.md` | 1–102 | Shipped new-player path proof: 6 test cases, organic probe walkthrough, panel folds for mid-path saves, CTA routing through existing `handleSelectObjective` |
| `src/game/operativeEngine.ts` | 1–403 | Operative Cadre: Zersetzer with 11 techniques, `directOperative()` standing orders, `zersetzerTarget()` picker, `stepOperatives()` autonomous execution |
| `src/game/tortureEngine.ts` | 1–363 | `TORTURE_TECHNIQUES` (10 techniques), `capturePrisoner()`, `interrogatePrisoner()`, `makeExample()`, `beastInterrogation()`, `applyTortureAct()` with graded fallback |
| `src/game/viceEngine.ts` | 1–783 | Full substance economy: `buySubstance()`, `sellSubstance()`, `consumeSubstance()` (player/spouse/heir/slave targets only — no Junge target branch), `CHEMIST_DOSE_DEPENDENCE = 12`, `buildDrugLab()`, `assignLabWorker()` |

## Findings

### F-01 — No Domus lineage CTA exists for the Jungen (blocker, onboarding)

The design doc (lines 43–46) says the enrolment CTA appears "beside the Mädchen one, greyed with `hasJungenPotential(heir).reason` when the boy falls short." The Mädchen CTA is wired into the Domus lineage card today. The Jungen CTA is not. A boy with intellect 9 + cunning 8 (total 17) has no visible path in the game — the lineage card shows no "Send to the Jungen" button. The design requires `src/game/jungenEngine.ts` (which does not exist) to export `hasJungenPotential()` and `enrollInJungen()` before any UI can call them.

**Required fix:** Implement `src/game/jungenEngine.ts` with `hasJungenPotential()` (gating on `intellect + cunning ≥ 16`, gender male, not already enrolled/Mädchen) and `enrollInJungen()`. Wire the Domus lineage card CTA. This is the Wave 110 prototype scope and unlocks every downstream onboarding question.

### F-02 — The new-player path has no Jungen step (blocker, onboarding)

`newPlayerPath.ts:28` defines exactly five step ids: `vetted | vetting_agent | spouse | heirs | madchen`. There is no `jungen` step. A new player guided through the path will complete the Mädchen step and see "Path complete" — they will never be told about the Jungen. The design doc's screen flow (line 336) starts at "Domus → Lineage — the heir card shows `Send to the Jungen` beside `Send to the Mädchen`" but if the guided path never takes them back to the lineage card after the Mädchen step, the discovery window closes.

**Required fix:** Add a `jungen` step to `NEW_PLAYER_PATH_STEP_IDS` after `madchen` in Wave 110. The step is done when `heirs.some(h => h.jungen?.enrolled)`. Instruction copy should read the enrolment gate result (the intellect+cunning score, or the reason a boy is ineligible). The CTA should route to Domus & Lineage anchored on the heir card, mirroring the Mädchen step's routing.

### F-03 — No Polity card exists for the Jungen (blocker, discoverability)

The Mädchen has `MadchenOperationsPanel.tsx` (316 lines) rendering under the House & Heirs roster: `Bloods N/4 · Drills N/4`, state chips (`sealed`/`active`/`locked`), per-rite requirement checkmarks, an arena CTA, a bloodlust meter, and the Dossier with per-rung cost labels. The Jungen design calls for an equivalent card (lines 336–363 in the doc) showing `Drills N/4`, the four mind rites, a "Begin Demolition" CTA, and the gang roster — but no component exists. Without this card, the player has no place to see rite progress, launch a Zersetzung dialogue, or manage the gang.

The design doc's screen flow (line 336) lists nine steps, each with a Polity sub-tab destination, but step 3 ("Polity → Jungen → `Begin Demolition`") assumes a Jungen card that doesn't exist.

**Required fix:** Build `src/components/JungenOperationsPanel.tsx` in Wave 110–111, rendering beside or below the Mädchen panel. Show `Mind Rites N/4 · Drills N/4`, state chips per rite, the gang roster with an "Add to Gang" CTA, a darkness meter (mirroring the bloodlust meter), the vice dosing tray, and a "Begin Demolition" CTA for the first unfinished rite. Each locked rite must show its prerequisite reason as readable text (mirroring the Mädchen panel's `aria-describedby` pattern at `MadchenOperationsPanel.tsx:232-240`).

### F-04 — The four rites are clearly sequential on paper but gating is invisible in-game (high, discoverability)

The design doc (line 133) says "The rites are sequential: Zersetzung → Torture → Interrogation → Splicing." This is clear in prose. But the Mädchen counterpart proves what "clear to the player" actually requires: the `MadchenOperationsPanel` renders every blood rite as a `<li>` with `data-blood-rite-state="sealed"|"active"|"locked"`, a diamond/circle glyph per state, textual `Sealed`/`Active mission`/`Locked` labels, and per-rite `requirements` with ✓/○ checkmarks (`MadchenOperationsPanel.tsx:73-95`). A touchscreen player sees the locked rite's charge and the unmet requirement (e.g. "○ Bloodlust 25/30") without hovering.

The Jungen design says nothing about rendering the four rites in a card with the same fidelity. It names the rites (line 126-135) but does not specify state chips, glyphs, requirement checkmarks, or a `data-mind-rite-state` attribute for E2E testing. The player who enrols a boy needs to see "Zersetzung: Active mission — select a target and technique" and "Torture: Locked — seal Zersetzung first" — not inferred from a prose paragraph.

**Required fix:** In the Jungen card (F-03), render the four mind rites with the same `sealed`/`active`/`locked` state-chips and per-rite requirement checkmarks the Mädchen panel uses. The first rite (Zersetzung) should show "Select a rival citizen and a Zersetzung technique" as its charge. Each locked rite should name its prerequisite ("Seal Zersetzung first").

### F-05 — Gang-building CTA is described but its placement is underspecified (medium, discoverability)

The design doc says (line 141) "The player adds a brother to a gang via a one-click CTA in the lineage card; a boy cannot join two gangs." The Mädchen has no gang, so there is no UI precedent to follow. The doc's screen flow (step 9, line 361) says "the lineage card offers `Add to Gang` beside each enrolled Junge; the active Junge's card lists his gang with a `Call` CTA visible during missions." But "during missions" is ambiguous: the `Call` CTA needs to be visible inside the Zersetzung dialogue scene (a 3D interactive overlay) or in the street combat `CombatArena3D` — both of which are UI contexts the Mädchen panel never touches. The design does not say whether `Call` is a button on the Junge's card that highlights mid-mission, or an overlay button in the 3D scene.

**Required fix:** Specify exactly where the "Add to Gang" and "Call" CTAs render. "Add to Gang" belongs in the Jungen card (F-03) as a dropdown beside each enrolled Junge (excluding the active one). "Call" belongs as a button inside the Zersetzung dialogue overlay and the street-combat HUD — it should not require the player to leave the 3D scene to open a Polity sub-tab. The gang roster should be visible on the Junge's card whether or not a mission is active.

### F-06 — Vice dosing for Jungen needs a target branch that does not exist (medium, integration)

The design doc says (lines 160-161) "The player opens the Chemist's dosing tray, selects a Junge as the target, and pays the substance cost." `consumeSubstance()` (`viceEngine.ts:419-557`) accepts `target: 'player' | 'spouse' | 'heir' | 'slave'`. There is no `'junge'` target, no `targetId` branch for a Junge, and no temporary cunning-bonus side-effect. The dosing-tray UI (the Chemist's office practice card) has no "Select a Junge" picker.

The design also says a Junge can "deploy a vice against a target" (line 173-177) — dust into a rival's drink before Zersetzung, nectar to a prisoner before interrogation — with halved cost and the Junge's own dependence rising. This is not in `consumeSubstance` either.

**Required fix:** Extend `consumeSubstance()` with a `'junge'` target that takes a `targetId` (the heir's id, validated against `dynasty.heirs` where `jungen?.enrolled`). The dose writes `jungen.viceDoses[]` with the substance, the mission it boosts, the temporary cunning bonus, the duration, and the side effect from the design doc's substance table. The "deploy against target" path is a separate verb — `deployJungenVice(campaign, jungeId, targetId, substanceId)` — that applies psyche/resistance penalties to the target and adds `DOSE_DEPENDENCE / 2` to the Junge.

## Wave-2 task

**Task:** Wire the Jungen enrolment gate into the Domus lineage card and the new-player path.

**Files:** `src/game/types.ts` (add `JungenRecord` to `DynastyHeir`), new `src/game/jungenEngine.ts` (`hasJungenPotential`, `enrollInJungen`), `src/game/newPlayerPath.ts` (add `jungen` step after `madchen`), the Domus lineage card component (add `Send to the Jungen` CTA beside `Send to the Mädchen`).

**E2E:** `tests/e2e/jungen-enrolment.mjs` — seeds a male heir with intellect+cunning ≥ 16, asserts the lineage card shows `Send to the Jungen`, clicks it, asserts `jungen.enrolled: true`, and prints `JUNGEN_ENROLMENT_OK`. Exit 0.

**Non-goals:** The Jungen Polity card (F-03), the Zersetzung dialogue scene, the gang system, and vice dosing integration. This task only opens the door.

## Confidence

**High** on gaps F-01 through F-04 (the Domus CTA, the new-player path step, the Polity card, and the rite state chips are all proven missing by direct comparison with the shipped Mädchen counterpart). **Medium** on F-05 (the gang CTA placement is underspecified but the design intent is clear enough to implement). **Medium** on F-06 (the `consumeSubstance` target gap is confirmed by reading the function signature; the deploy-against-target path is a separate new verb).

**Not verified:** The Zersetzung dialogue tree seeding from `ZERSETZUNG_TECHNIQUES` (the design says 20–40 lines per technique — no tree exists to inspect). The street-combat `CombatArena3D` reuse with a Civic Quarter backdrop (no backdrop exists). The genetic splicing scene in the Officina Generis (no splicing overlay exists). The `psychwarEngine.ts` Zersetzung broadcasts (read but not reviewed for Jungen integration). The `src/components/scene3d/` infrastructure for 3D dialogue overlays (exists for the Civic Quarter but was not inspected for dialogue-ui readiness). No browser was launched — this is a code/doc review only.

---

*This file was written by the Wave 109 Gameplay & Onboarding seat. It is read-only for all other seats. Do not edit.*


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*


**Unverified:** no tests, builds, browser, audio or E2E run was executed for this read-only review.
