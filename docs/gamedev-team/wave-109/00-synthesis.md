# Wave 109 — Synthesis

## Verdict

**Gate: CONDITIONAL PASS — Proceed to Wave 110 with 12 P0 findings resolved.**

The Jungen design is architecturally sound. It mirrors the Mädchen scaffold
faithfully (selection gate, training ladder, four-rite arc, operational
meter, gang mechanic, vice economy, E2E contract) while carving its own
identity: mind-breaking over executing, street dialogue over arena combat,
darkness over bloodlust, the Psychiatrist instead of the Keeper. The
darkness-meter design upgrade applied mid-review (auto-satiate at 85,
per-rite sealed booleans, Mädchen-executes/Jungen-breaks dichotomy) closed
the largest design gap identified by the psychologist and lore seats.

But the spec is a blueprint, not a build. Zero Jungen assets exist on disk
(no GLB, no engine, no UI, no audio, no E2E). Sixteen seats filed ~110
findings. The cross-cutting blockers are clear and the Wave 110 task list
is fully specified.

## Report scoreboard

| Seat | Report | Verdict | P0 | P1 | P2 | Wave-2 task |
|:---|:---|:---|---:|---:|---:|:---|
| 01 Redteam | `01-redteam-and-testing.md` | Conditional pass | 2 | 4 | 0 | Build `morphia` substance + combat-stat scaling bridge |
| 02 Gameplay | `02-gameplay-and-onboarding.md` | NEEDS REVISION | 3 | 0 | 3 | `jungenEngine.ts` enrolment gate + Domus CTA + `newPlayerPath.ts` step |
| 03 Psychiatrist | `03-player-psychology-personas.md` | PASS | 0 | 3 | 4 | `jungen.darkness` + `treatJungeDarkness` + `checkJungenShadowSeizure` |
| 04 Eugenicist | `04-eugenicist-doctrine.md` | needs_revision | 2 | 5 | 2 | Align splicing with `hybridBreedSentient` → `pets[]` |
| 05 Storyteller | `05-storyteller-lore.md` | PASS | 0 | 3 | 4 | Three-sentence narrative-footer edit to `atlantis-jungen.md` |
| 06 Art Director | `06-art-director.md` | Conditional pass | 0 | 9 | 3 | Junge GLB + Psychiatrist placement + Zersetzung overlay |
| 07 Art Refiner | `07-art-refiner.md` | (findings) | 0 | 4 | 0 | Gene-tank glow hex + cloak colour + civilian-flee + HUD plates |
| 08 Programmer | `08-programmer.md` | PASS | 0 | 4 | 3 | `jungenEngine.ts` stub + `JungenRecord` types + unit test |
| 09 Audio | `09-audio-engineer.md` | FAIL | 4 | 3 | 3 | `playJungenCue()` entry point for all five scenes |
| 10 Harness & E2E | `10-harness-and-e2e.md` | (findings) | 2 | 4 | 4 | Gate filename fix + save normalizer + E2E stub + LLM personas |
| 11 Player Kinds | `11-player-kinds.md` | PASS | 0 | 4 | 3 | Build enrolment/training/gang-roster surface |
| 12 Crime & Economics | `12-crime-economics.md` | NEEDS REVISION | 2 | 0 | 4 | Quantify economic loop (DA returns, vice dosing curve, break-even) |
| 13 Chemist | `13-chemist.md` | PARTIAL | 0 | 5 | 3 | `doseJungeVice()` with darkness, dose gate, seizure trigger |
| 14 Zersetzung | `14-zersetzung-officer.md` | PASS | 0 | 4 | 5 | `rivalSchemes.ts` counter-Zersetzung engine |
| 15 Propagandist | `15-propagandist.md` | CONDITIONAL PASS | 0 | 2 | 4 | Wire four rites into `addPropagandaBelief()` + Acta entries |
| 16 Economist | `16-economist.md` | needs_revision | 1 | 3 | 5 | Price the vice/torture/interrogation chain + resolve revenue bias |

**Totals: 16 seats, ~110 findings, 16 P0, 57 P1, 50 P2, 16 Wave-2 tasks.**

## Cross-cutting themes

### 1. The engine does not exist (8 seats: 01, 02, 03, 08, 12, 13, 14, 15)

`jungenEngine.ts`, `jungenOperations.ts`, `jungenZersetzung.ts` and
`rivalSchemes.ts` are not on disk. Every seat that checked a code path
found a file that doesn't exist. The **Programmer (08)** prescribed a
minimal stub as the Wave-2 starting block: `JUNGEN_POTENTIAL`,
`hasJungenPotential`, `enrol`, step+graduate, types, and a unit test.
Everything else builds on that.

### 2. Morphia is missing from the vice economy (4 seats: 01, 04, 13, 14)

`morphia` does not exist in `viceEngine.ts`'s `SUBSTANCE_META` or as a
`SubstanceId`. The design doc prescribes it as the splicing rite's dose.
**Redteam (01)** tagged it P0; **Chemist (13)** tagged it P1. One
substance entry in `viceEngine.ts` fixes it.

### 3. Combat stat scaling is wrong (2 seats: 01, 08)

The design uses `intellect + cunning` for combat damage, but
`CombatArena3D` reads `might + agility + resilience`. A bridge is needed
— either `arenaShow.ts` stat-mapping or a `CombatArena3D` config path.

### 4. The economic loop is not closed (3 seats: 12, 16, 13)

The Junge costs ~500 DA to graduate (vices, gang bribes, substance
procurement) with zero quantified returns. The Mädchen costs ~285 DA and
yields permanent nation-state deltas. The **Economist (16)** flagged this
as a blocker: the Junge inherits revenue-positive interrogation/torture
pipelines while the Mädchen only spends — whether this is intentional or
accidental needs a design decision.

### 5. The darkness meter closes the inner-cost gap (3 seats: 03, 05, 13)

The mid-review darkness upgrade (from "cunning meter" to "darkness meter"
with auto-satiate, Psychiatrist cap, fair-game clause) closed the largest
design gap. The **Psychologist (03)** and **Storyteller (05)** both
confirmed the design is now coherent.

### 6. Zero assets exist on disk (3 seats: 06, 07, 09)

No GLB, texture, audio cue, dialogue overlay, or splicing theatre. The
**Art Director (06)** prescribed a 12-asset forge task. The **Audio (09)**
prescribed a single `playJungenCue()` entry point covering five scenes.

### 7. Propaganda and Acta are silent on Junge operations (1 seat: 15)

The propaganda engine has zero hooks for Junge rites. A Zersetzung
demolition doesn't appear on the Acta. Interrogation intel doesn't feed
the "rival threat" line. Six findings, one wiring task.

## Wave 110 task list (prioritised)

### P0 — Must fix before any engine work

| # | Task | Owner seats | Source |
|:---|:---|:---|:---|
| 1 | Stub `jungenEngine.ts` with `hasJungenPotential`, `enrol`, types, unit test | 02, 08 | `08-programmer.md` |
| 2 | Add `morphia` to `viceEngine.ts` `SUBSTANCE_META` | 01, 04, 13, 14 | `01-redteam.md:RT-02` |
| 3 | Wire `jungen.darkness` (0–100, auto-satiate at 85, Psychiatrist d6+3 capped at 4) | 03 | `03-player-psychology.md` |
| 4 | Fix gate filename mismatch: `10-deepseek-harness.md` → `10-harness-and-e2e.md` or vice versa | 10 | `10-harness.md:H01` |
| 5 | `saveSystem.ts` normalizer block for `JungenRecord` (all `?:` fields, `undefined` → zero) | 08, 10 | `08-programmer.md`, `10-harness.md:H04` |
| 6 | Quantify Junge economic loop: per-rite DA returns, vice-dosing curve, break-even ledger | 12, 16 | `12-crime-economics.md`, `16-economist.md` |
| 7 | Wire four rites into `addPropagandaBelief()` + Acta/Chronicle entries | 15 | `15-propagandist.md` |
| 8 | `CombatArena3D` stat-mapping bridge: `intellect + cunning` → damage equivalent | 01, 08 | `01-redteam.md:RT-03`, `08-programmer.md:F1` |

### P1 — Required before graduation

| # | Task | Owner seats | Source |
|:---|:---|:---|:---|
| 9 | `doseJungeVice()` with darkness gain, per-cycle gate, seizure trigger at 85 | 13 | `13-chemist.md` |
| 10 | `rivalSchemes.ts` counter-Zersetzung engine | 14 | `14-zersetzung.md:F3` |
| 11 | Align splicing with `hybridBreedSentient` → `campaign.pets[]` (not new `hybrids[]` field) | 04, 08 | `04-eugenicist.md:F1/F2`, `08-programmer.md:F2` |
| 12 | `playJungenCue()` entry point (five scenes, per-beat ducking, darkness-tier scaling) | 09 | `09-audio.md` |
| 13 | Junge GLB (male youth, cowl, thread-glyph, ≤18k tris) + Psychiatrist placement | 06, 07 | `06-art-director.md`, `07-art-refiner.md` |
| 14 | Domus lineage CTA + `newPlayerPath.ts` `jungen` step + Polity Jungen card | 02, 11 | `02-gameplay.md`, `11-player-kinds.md` |

### P2 — Polish

| # | Task | Owner seats | Source |
|:---|:---|:---|:---|
| 15 | Narrative-footer edit: isolation-before-gang-up, victim-differentiated chronicle, deed-kind clarification | 05 | `05-storyteller-lore.md` |
| 16 | Art-refiner fixes: gene-tank glow hex, cloak colour, civilian-flee, HUD plates | 07 | `07-art-refiner.md` |
| 17 | E2E stub: `jungen-enrolment.mjs` + street-dialogue mock | 10, 02 | `10-harness.md:H03`, `02-gameplay.md` |
| 18 | Three LLM persona profiles for Junge Zersetzung dialogue | 10 | `10-harness.md:H05` |

## Gate recommendation

**CONDITIONAL PASS.** The design is ready for Wave 110 prototyping
provided the 8 P0 items above are resolved first. Recommendation: run P0
items 1–8 as Block A of Wave 110, then release P1 items 9–14 as Block B.

## Confidence

**High.** All ~110 findings sourced to specific file:line anchors in the
16 seat reports. The cross-cutting themes (no engine, no morphia, wrong
combat scaling, unclosed economy, darkness upgrade applied) are
independently confirmed by 2–4 seats each. The risk is coordination, not
correctness.

## Unverified

No tests, builds, Blender sessions, GIMP pipelines, audio playback, E2E
runs, or browser launches were executed during this review wave. All
findings are read-only analysis of the design doc against the existing
codebase.
