# The Atlantis Gamedevelopment Team

A rotating panel of specialist agents used to review and refine the game in short waves. Wave reports are read-only analyses written to `docs/gamedev-team/wave-<n>/`; the lead turns their recommendations into a prioritized plan and implements the top tasks in the following wave.

The mission: make the walkable 3D world of Atlantis the primary play surface — environment by environment and character by character — while shrinking the old 2D chrome and keeping the world mouse-clickable.

## Roster

The user requested fifteen perspectives (fourteen game-dev roles plus a DeepSeek Harness/AI engineer); overlapping ones were consolidated into ten seats so each report stays sharp and a Wave fits in one pass.

| Seat | Report | Covers |
| :--- | :--- | :--- |
| **Redteam + Testing** | `01-redteam-and-testing.md` | Adversarial QA, interaction/state breakage, accessibility, security, test gaps |
| **Gameplay + Onboarding** | `02-gameplay-and-onboarding.md` | First ten minutes, loop clarity, discoverability, 2D chrome vs 3D focus |
| **Psychologist + Player Personas** | `03-player-psychology-personas.md` | Criminal, sadistic and Machiavellian motives; moral feedback; in-world rituals |
| **Eugenicist** | `04-eugenicist-doctrine.md` | Breeding/heredity doctrine fidelity and its 3D laboratory/character expression |
| **Storyteller + Lore** | `05-storyteller-lore.md` | Narrative coherence, environmental storytelling, next districts/characters |
| **Art Director** | `06-art-director.md` | Ink-woodcut/cyberpunk visual language, readability, composition, next-district concept |
| **Art Refiner** | `07-art-refiner.md` | Hands-on geometry/material/lighting/label refinements for the current scene |
| **Programmer** | `08-programmer.md` | Architecture, input/raycast, performance, disposal, maintainability, testability |
| **Audio Engineer** | `09-audio-engineer.md` | Hostile score, crowd/iron ambience, SFX wiring, mix and synthesis recipes |
| **DeepSeek Harness + AI** | `10-deepseek-harness.md` | DSH workflow, agents/skills/plugins suggestions, AI-related game improvements |

Each report ends with **one concrete Wave-2 task** that the lead can implement in a few files.

## Waves

| Wave | Mode | Scope | Result |
| :--- | :--- | :--- | :--- |
| **1** | Review only | Ten specialists read the current docs, artwork, code and screenshots and write their findings. | `wave-1/` reports + `00-synthesis.md` |
| **2** | Implement | The lead turns the Wave 1 synthesis into code/doc/test changes — highest-impact items first, plus a 5-seat parallel implementation sprint. | W2-A..E, W2-AI-01, TTS, W2-F The Marble, **W2-G Officina Generis + Bloodline Ledger + Magister GLB**, **W2-H Three Dark Verbs + Broker's Scale**, W2-D audio remainder, W2-AI follow-through; `wave-2/00-synthesis.md`; next: Wave-3 validation follow-ups |
| **3** | Validate + build | Redteam and art validation of the integrated Wave-2 work; lead fixes P1 + truthfulness P2s; the next district built in parallel with the second character GLB. | `wave-3/01-wave2-validation.md` (conditional pass, 1 P1 fixed, 8 P2), `wave-3/02-art-validation.md` (33→47/100, top quick wins); **The Nocturne + Tapster GLB** built; 5 focused E2Es; P2 follow-ups open |
| **4** | Build + validate | Redteam review of Wave 3; build the Chancery of the Veil + The Margin GLB; harden the Three Dark Verbs (clamp-true applied deltas, confirm/disarm reducer + focus). | `wave-4/01-review.md` (conditional pass, no P0/P1, P2/P3); **Chancery + The Margin GLB**; `chancery-district.mjs`; rites reducer 9 tests / worldRites 28; **2128 tests**; open label-title / draw-call / 3D-pick P2s |
| **5** | Textures + stabilise | First image-mapped surfaces (Basilica rose decal cropped from the 2D plate, generated Atlantean marble backdrop); split the Marble E2E after the macOS BTM kill; close Wave-4/5 docs. | `basilica_rose_window.glb` + `atlantean_marble.jpg`; `texture-decal.mjs`; `marble-remains.mjs` + slimmed civic E2E; `wave-4/00-synthesis.md`; **2130 tests** |
| **6** | Textures + click truth | Six more image-mapped surfaces across five districts (Nocturne mural + bronze, arena sand, opus apron, damask banners, basalt columbarium); fix Wave-5 P1/P2s; prove a real canvas click selects a pickable. | `worldTextures.ts` + five generated sheets + `nocturne_bar_still.jpg`; `texture-expansion.mjs` + 4 captures; `world-click-pick.mjs`; `wave-6/*`; **2133 tests**, **10 focused E2Es** |
| **7** | Measure + close gates | District label legibility gate (12 px em target, 0 overlaps), draw-call/triangle telemetry baseline, texture seam audit with arena-sand adoption. | `wave-7/{01-label-gate,02-perf-budget,03-texture-depth}.md`; `world-label-legibility.mjs` + `world-perf-budget.mjs`; `seam_audit.py`; seam-fixed `arena_sand.jpg`; **2133 tests**, **12 focused E2Es** |
| **8** | Build + cast + optimise | **Sanctuarium Aetheris** + **Flamen Aetheris** GLB; a bespoke keeper GLB for each Doctrinal Office (Chemist, Psychiatrist, Executioner, Libitinarius, rebuilt Eugenicist); wire the ink-outline budget; review + docs. | `wave-8/{01-brief,02-flamen-glb,03-sanctuary,04-outline-lod,05-chemist-glb,06-psychiatrist-glb,07-executioner-glb,08-libitinarius-glb,09-eugenicist-glb,00-synthesis}.md`; `aether-sanctuary.mjs` + `office-cast.mjs`; overview **7,508→5,792 calls**; **2,148 tests**, **14 focused E2Es** |

## Toolkit

- **Skill:** [`lex-gamedev-team`](../../.agents/skills/lex-gamedev-team/SKILL.md) — seat roster, lifecycle, report contract, seat brief, DSH notes and gates. It appears in the DSH skill catalog as `lex-gamedev-team`.
- **Report + synthesis template:** [`REPORT_TEMPLATE.md`](REPORT_TEMPLATE.md)
- **Learnings ledger:** [`LEARNINGS.md`](LEARNINGS.md) — accepted, rejected, what failed, next wave.
- **Gate:** `npm run wave:check -- --wave 1 --require-synthesis` (or `--json`; `--root <dir>` for fixtures) — checks 10/10 reports, required headings, non-empty Wave-2 tasks, placeholders, local links and duplicates.

## After-the-wave checklist

1. `npm run wave:check -- --wave N` → PASS; read `LEARNINGS.md` + the synthesis.
2. Each accepted Wave-2 task has an owner, file list, acceptance, rollback.
3. Implement accepted tasks with disjoint scopes; no new 2D dashboards; no softening overlay.
4. `npm run lint`, focused `tsx --test`, `npm run build`, focused SwiftShader E2E, full `npm test`.
5. Append accepted / rejected / what held / what failed to `LEARNINGS.md`; update this wave log.

## Rules

- Reports are evidence-backed: file/line references, exact copy, measurements or concrete repro. No vague wishes.
- One Wave-2 task per seating, sized for a few files and one focused E2E.
- Reports never re-introduce the removed screen overlay (`world-ink-wash`); the ink-woodcut look must stay sharp and geometry/material/line based.
- Do not modify app code during review waves.
- Keep the 3D world primary: every recommendation should reduce 2D chrome or increase 3D presence/agency, not add another dashboard.
