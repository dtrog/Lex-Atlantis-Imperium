# Wave 13 synthesis — ten-seat review of the post-Wave-8 build

**Review-only wave · 2026-12-22 · status: 10/10 reports gated PASS; accepted queue below is NOT yet implemented.**

Wave 13 is the first independent review after Waves 9–12 (Civic Instruments, the War Table return, the eugenics theatre, Domus pets, the four Domus ceremonies). No app code was edited by the seats. Ten / ten reports pass `npm run wave:check -- --wave 13 --require-synthesis`.

## Seats at a glance

| Seat | Verdict | Strongest signal |
| :--- | :--- | :--- |
| Redteam + Testing (task-47) | conditional pass; lint 0, `npm test` 2,173 pass reproduced; no P0/P1 | F-01 P2: Domus copy ignores the engine outcome — caught adultery still says "No one saw.", backfired rod still says the lesson landed. |
| Gameplay + Onboarding (task-48) | conditional pass (C+) | The guided spine ignores Instruments, Hub, rites, Mädchen, eugenics; `first_research` opens the tech tree for every role while Instruments locks research to Archivist. |
| Psychologist + Personas (task-49) | **fail on consequence honesty**, pass on atmosphere | PSY-01/02 P1: adultery and backfired discipline report the same outcome line/ledger as success; ledger prints `ETHICS 0 TYRANNY 0` regardless. |
| Eugenicist (task-50) | conditional fail: doctrine faithful in ledger, unsafe where a child reaches the slab | **P1 safety**: Mädchen enrolment has no age gate; Ludi Unterkind is "Lethal for the child"; heir splice accepts any age and books "infanticide"/"Child Killer"; header copy sexualises pupils. |
| Storyteller + Lore (task-51) | no — the city still tells the Wave-8 story | World header / Citizen guide say "no war abroad" while the Magistrate War Table launches sieges; same rival is both a hologram and Hostile War; "Domus Domus Corvus". |
| Art Director (task-52) | conditional pass; world reads ink-woodcut, the two rite theatres do not | Stage mean luma 12.1–21.9; no ink outlines or textures in either stage; `CinematicOverlay` vignette/grain at `DomusCeremony3D.tsx:451` and `EugenicsExperiment3D.tsx:995`; actors 72–137 px. |
| Art Refiner (task-53) | measured repair list | The cast has no bodies rather than too little light: 1.23–1.38 m rigs, four of ten placements below the dais; lifting exposure would clip skin/table; Mädchen rig is red-cloak "Heir · Martial" vs ink-black/gold/sash plates. |
| Programmer (task-54) | conditional pass | Shared renderer leaks a 1024² shadow target per mount (lights never disposed in cleanup); E2E relaunches Chrome after 3 chambers; pet normalizer passes `dosed` verbatim → `lastPetDose` crash on garbage. |
| Audio Engineer (task-55) | pass with one loud gap | War Table heard; Civic Instruments half; eugenics theatre and all four Domus ceremonies silent for 7.6 s / 6.6 s; pets mute. |
| DSH + AI (task-56) | conditional pass (C+) | Waves 9–12 left no wave dirs/LEARNINGS; `wave:check` reports PASS with missing reports because it derives expected from present files; docs drift (CLAUDE.md, role skill, counts, E2E list); AI card has no knowledge of War Table/Instruments/pets. |

## Accepted queue (priority order)

1. **W2-MADCHEN-SAFETY-01 — adult gate + copy truth (Eugenicist, P1, blocks all Mädchen art).**
   Goal: age ≥18 for Mädchen enrolment, Ludi Unterkind and heir splice in `madchenEngine.ts` / `PolityView.tsx` / `EugenicsExperiment3D.tsx`; non-sexual copy rewrite; refusal tests. Files: `src/game/madchenEngine.ts` (+ test), `src/components/PolityView.tsx`, `src/components/EugenicsExperiment3D.tsx`, `src/App.tsx` (refusal), docs. Acceptance: under-18 heir refused with a clear message in all three paths; 18+ accepted; copy no longer references puberty/innocence/beauty; tests proving refusals. Rollback: revert these hunks; no save change.
2. **W2-DOMUS-TRUTH-01 — outcome-true Domus copy (Redteam F-01 + Psychologist PSY-01/02, P1; merges W2-DOMUS-02).**
   Goal: additive outcome fields from `attemptAdultery` / `disciplineSpouse`; branched `domusCeremonyCopy` for hidden/caught/poisoned adultery and landed/backfired discipline (grievance/brand); ledger shows the actual deltas. Files: `src/game/spouseDynamics.ts`, `src/game/domusCeremony.ts`, `src/App.tsx`, tests, `domus-ceremonies.mjs` (add caught + backfire fixtures), docs. Acceptance: probe cycles from reports produce matching copy/ledger; no "No one saw." when caught; backfire says the lesson failed. Rollback: pure copy/ledger patch.
3. **W2-INK-01 + W2-CAST-01 — Ink Stage Kit and cast measurement (Art Director + Art Refiner, P1 visual).**
   Extract the city's ink helper, apply to `DomusCeremony3D` and `EugenicsExperiment3D`, remove both soft `CinematicOverlay` passes; declared rig heights (sovereign 1.48, councillor 1.42, citizen 1.40 × scale); office rigs on the 0.34 m dais; delete y drops; discipline target at (1.15,1.15), 3.0 m rod; camera (0,3.2,9.5)→(0,1.45,0.55), FOV 40 (**use this camera, not INK-01's (0,3.0,7.4)** — it overshoots once cast is scaled); map 4–5 shipped textures; Mädchen coat `0x14161f`, halo `0x7ce0c9`, add sash/braid, label `Mädchen · Elite`. Files: `scene3d/inkOutline.ts` (new), both stage files, `rigFactory.ts`, `ImperiumWorld3DView.tsx`, tests, docs. Acceptance: stage mean luma ≥28 without clipping skin/table; actors ≥22% frame height; ink marker >0 default GPU / 0 on SwiftShader; no new assets; overview perf unchanged.
4. **W2-AUDIO-08 — shared sound spine for Domus + eugenics (Audio, P1 loud gap).**
   `playDomusCue(kind, beat)` / `playEugenicsBeat(beat)` in `audio.ts`, fired from the existing phase clocks; per-beat duck with re-arm (hold clamps 6000 ms < 6.6/7.6 s); fake-WebAudio tests + source-wiring asserts. Files: `src/game/audio.ts`, `src/components/DomusCeremony3D.tsx`, `src/components/EugenicsExperiment3D.tsx`, tests, docs.
5. **W2-MADCHEN-ART-01 — Mädchen vanguard GLB + training-yard set (Art Director runner-up; user-requested gap).**
   New `madchen_vanguard.glb` from the Vanguard plate, in-world training-yard set, world label `Mädchen · Elite`, tie to `madchenEngine`; adult framing only. Blocked by W2-MADCHEN-SAFETY-01. Files: `public/models/madchen_vanguard.glb`, generator, `ImperiumWorld3DView.tsx`, story module/test, E2E, docs.
6. **W2-GP-01 — teach the guide the new layers (Gameplay).** `getGuidedNextStep` / `handleSelectObjective` for Instruments, Hub, heir card, eugenics theatre; gate `opensTechTree` by the research instrument; `progressionGuide.test.ts`; one focused onboarding E2E.
7. **W2-STORY-01 — the city admits the war (Storyteller).** New pure `cityChronicle.ts`: world HUD + palace + rival legation + house short name ("Domus Corvus" not "Domus Domus Corvus"); progressionGuide copy ("no war abroad" removed); 1 unit + 1 E2E. Coordinate with W2-INK-01 on `ImperiumWorld3DView.tsx`.
8. **W2-DOMUS-GPU-01 — dispose per-mount renderer resources, single-session E2E (Programmer P-01/P-02).** Dispose shadow-casting lights/shadow targets per unmount and old renderer on context loss; delete the `relaunchBrowser()` block from `domus-ceremonies.mjs` and require five rites in one Chrome session.
9. **W2-TRUTH-01 — docs truth + `docsTruth.test.ts` (DSH).** Fix `CLAUDE.md`, role skill, `DOCUMENTATION.md:147`, README counts, art-guide E2E list (true count 18 incl. `domus-ceremonies.mjs`), `docs/family-relationships.md` DiceRollOverlay line; make the AI card theatre-aware. Also fix `wave:check` so missing reports cannot pass.
10. **W2-SAVE-01 — pets normalizer (Programmer P-03).** Clamp `tamed`/`dosed` in `saveSystem.ts:1065-1075`; test garbage `dosed` does not make `lastPetDose` throw.

## Rejected / deferred

- **Delete `BeastBreeding3D.tsx`** — rejected: it is still live (`App.tsx:304,3136,4721`). Only `DiceRollOverlay.tsx` is import-free; remove it under W2-TRUTH-01 docs/cleanup.
- **New 2D dashboards** — rejected by the mission. Every accepted task above edits existing overlays, world/copy, audio, or tests.
- **More exposure on the ceremonies** — rejected by Art Refiner measurement: skin/table already near clip; raise albedo/ink/scale instead.
- **Narrator TTS for the rites, theatre-aware world card (harder), wave:check roster hardening, spellings/counts beyond truth pass, Ludi Unterkind redesign** — deferred to Wave 15 / Wave 14 runner-ups; not rejected on merit.
- **Broad text polish / more labels** — deferred while P1 truth, safety and stage legibility are open.

## What the wave agrees on

- The **world** (War Table return, Civic Instruments, the office cast, textures, Sanctuarium) is in good shape; the **new ceremonial overlays** are the weak surface: dark, small figures, soft vignette, silent, and outcome-blind.
- The biggest *trust* bug is not visual: a comedy of dishonest copy — caught adultery and backfired discipline report success. Fix the engine/copy contract first.
- The Mädchen gap is real and user-requested: three plates, a red-coated "Heir · Martial" rig, no GLB, no set. Safety copy/age gates come before any new art around them.
- Review-only means **no unit/E2E conclusion was re-run universally**: redteam ran lint + full tests (2,173 pass), DSH measured tests, the other seats read source/screenshots. Art "after" numbers are camera arithmetic, not captures.

## Verification of this wave

- `npm run wave:check -- --wave 13` → 10 reports, 0 missing, 0 issues; `--require-synthesis` after this file.
- No app or test edits were made by the seats; only this wave folder and the lead's docs bookkeeping change.
- Reports: `01-redteam-and-testing.md` … `10-deepseek-harness.md`.

## Next action

Wave 14 starts with **W2-MADCHEN-SAFETY-01** (safety gate, quick), then **W2-DOMUS-TRUTH-01**, then the **Ink Stage Kit / cast** pair; parallel seats can take **W2-AUDIO-08** and **W2-TRUTH-01** with disjoint files. Mädchen GLB/yard follows the safety gate.
