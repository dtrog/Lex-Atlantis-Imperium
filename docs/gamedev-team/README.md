# The Atlantis Gamedevelopment Team

A rotating panel of specialist agents used to review and refine the game in short waves. Wave reports are read-only analyses written to `docs/gamedev-team/wave-<n>/`; the lead turns their recommendations into a prioritized plan and implements the top tasks in the following wave.

The mission: make the walkable 3D world of Atlantis the primary play surface — environment by environment and character by character — while shrinking the old 2D chrome and keeping the world mouse-clickable.

## Roster

The original fifteen perspectives (fourteen game-dev roles plus a DeepSeek Harness/AI engineer) were consolidated into ten core seats. At the user's direction, **Wave 19 expanded the panel to sixteen seats** so it also hears the different player kinds, crime economics, the chemist, the Zersetzunger, the propagandist and the economist. Those six are distinct voices, not aliases of the core seats. **Wave 74 added seats 17–18** (dark-gamers panel, Psychiatrist) and **Wave 87 added the nineteenth seat, Asset Forge**, which owns the offline art-pipeline brief and the provenance gate.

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
| **Player Kinds** | `11-player-kinds.md` | Sadist, vice/crime addict, tyrant, Machiavellian, eugenicist, ascetic and role-player: does each have a distinct supported verb loop, trade-off and identity? |
| **Crime Economics** | `12-crime-economics.md` | Illicit sources and sinks (vice, Zersetzung, poisons, gambling, corruption, slave trade): does crime pay, does it cost, and is the loop closed and tested? |
| **Chemist** | `13-chemist.md` | Substances, dosing, poison, addiction, side effects and the Chemist office as gameplay — faithful? represented? legible? |
| **Zersetzunger** | `14-zersetzung-officer.md` | Covert subversion as a playstyle: operative/propaganda/infiltration/schemes, feedback, legibility, gate credit |
| **Propagandist** | `15-propagandist.md` | Information warfare: does propaganda change what the city believes, and can the player see the narrative impact? |
| **Economist** | `16-economist.md` | Treasury flow, taxes/rations, trade, licences, research costs, office fees and the domus economy — closed, balanced, readable? |
| **Wicked / Sadistic / Machiavellian Gamers** | `17-wicked-sadistic-machiavellian-gamers.md` | Dark-triad play styles: does the game really support playing an evil, sadistic or Machiavellian ruler — verbs, feedback, identity? |
| **Psychiatrist** | `18-psychiatrist.md` | Clinical psychiatry: asylum, court psychiatrist and the Psychiatrist office — are psyche states real as gameplay? |
| **Asset Forge (Blender · GIMP · Image-Gen)** | `19-asset-forge.md` | Offline art pipeline: manifest/hash provenance, generator rebuild recipes, GLB/texture evidence and one concrete art-build brief (added in Wave 87). |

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
| **13** | Review + next tasks | Ten-seat redteam review of the post-Wave-8 build: War Table return, Civic Instruments, eugenics theatre, Domus pets + ceremonies, Mädchen gap. No P0; P1s: Mädchen age gate/copy, Domus outcome truth, dark/silent rites, GPU leak, docs drift. | `wave-13/{01-…10-…,00-synthesis}.md`; 10/10 gate PASS; **2,173 tests / 17 focused E2Es** measured; next: W2-MADCHEN-SAFETY-01, W2-DOMUS-TRUTH-01, W2-INK-01+W2-CAST-01, W2-AUDIO-08 |
| **14–15** | Implement + validate | Ink Stage Kit + cast scale; outcome-true Domus rites; shared rite sound spine; Deed Cinema; Mädchen Vanguard GLB + training yard. | `wave-14/02-madchen-vanguard-glb.md`; `domusCeremony.test.ts`; `deed-cinematic.mjs`, `madchen-yard.mjs`; **2,197 tests / 20 focused E2Es** |
| **16** | Story truth + hardening | `cityChronicle.ts`: Hostile War footing in the world; rival war line; short house names; Citizen guide no longer says "no war abroad"; W2-SAVE-01 pet save normalizer hardening. | `cityChronicle.test.ts`; `city-story-truth.mjs`; `saveSystem.test.ts`/`domusPets.test.ts`; **2,204 tests / 21 focused E2Es** |
| **17** | Onboarding layers | W2-GP-01: guide anchors, Domus/Mädchen steps, role-gated research and Tech Tree, War Table research gate; `TechTreeModal` test-id. | `progressionGuideLayers.test.ts` (6); `onboarding-codex-handoff.mjs`; two captures; **2,210 tests / 22 focused E2Es** |
| **18** | Textures + proof | Four more generated surfaces: Asylum mindweb court, Chancery veil wall, Mädchen drill floor, Palatium porphyry steps/plinth; separated Wave-18 loader pass with own manifest block and four captures. | `worldTexturesWave18.ts` + `worldTexturePass.test.ts`; `texture-pass.mjs`; `docs/screenshots/texture-pass-{asylum,chancery,madchen,palace}-live.png`; **2,215 tests / 23 focused E2Es** |
| **19** | Review (16 seats) | First sixteen-seat review of the post-Wave-18 build (seats 11–16 added at the user's direction: player kinds, crime economics, chemist, Zersetzunger, propagandist, economist): W18 textures, W17 onboarding, W16 story truth, W15 Deed Cinema, W14 ink/audio/domus-truth, War Table return; W2-DOMUS-GPU-01 flake under load. | `wave-19/{01-…16-…,00-synthesis}.md`; 16/16 gate PASS; **2,222 tests / 23 focused E2Es**; accepted: W2-DOMUS-STRIKE-TRUTH-01, W2-EUGENICS-TRUTH-01, W2-ECON-01, W2-TEXFIT-01, W2-GP-01, W2-AUDIO-12, W2-PALACE-01, W2-DOMUS-GPU-02; gate now fails closed for Wave 19+ (16 seats, five headings; 7 tests) |
| **20** | Implement + validate (truth pass) | Four accepted P1s landed: Hub strikes report the rolled outcome (W2-DOMUS-STRIKE-TRUTH-01), eugenics ledger/remains/tense (W2-EUGENICS-TRUTH-01), licence roots research-only + select mirror (W2-ECON-01), Wave 18 texture fit (W2-TEXFIT-01); lead's W2-GP-01 lands the Citizen CTA on the next performable post. | `wave-20/{00-synthesis,01-domus-strike-truth,04-eugenics-truth,07-texture-fit,16-econ-licensing}.md`; `--implementation` gate PASS (4 reports); **2,237 tests / 23 focused E2Es**; `onboarding-civic-duty-landing-live.png`; 8 gate tests |
| **21** | Implement + validate (lead follow-through) | Accepted W2-PALACE-01 and W2-AUDIO-12 landed: the Palatium throne room gets its dais, throne, cased basalt hall, portal/pilasters/lancets, based columns, basalt plinth with a framed porphyry inlay, controlled dome and three-quarter camera; Deed Cinema score (`playDeedCue` / `releaseDuck`) and the Mädchen Yard world cue. | `palaceStage.test.ts`; `palace-throne.mjs` → `palace-throne-live.png` (**216 px** subject, dome luma **82.7** / **3.1%** bright); `audio.ts`, `musicEngine.ts`; **2,243 tests / 24 focused E2Es** |
| **74** | Focused review — team expansion + dark/psych read | At the user's direction the panel grows to **eighteen seats**: seat 17 *Wicked / Sadistic / Machiavellian Gamers* and seat 18 *Psychiatrist*. Wave 74 is a focused review: the two new seats read the whole current dark-content and mind systems, with seats 03 (psychologist) and 11 (player kinds) re-reading their adjacent ground so no voice contradicts another; the gate runs with `--implementation` present-file validation and the synthesis records the reduced roster. | `wave-74/{03,11,17,18}-….md` + `00-synthesis.md`; `npm run wave:check -- --wave 74 --implementation --require-synthesis`; `gamedevWaveGate.test.ts` wave-74 roster test (18/18, +1) |
| **8** | Build + cast + optimise | **Sanctuarium Aetheris** + **Flamen Aetheris** GLB; a bespoke keeper GLB for each Doctrinal Office (Chemist, Psychiatrist, Executioner, Libitinarius, rebuilt Eugenicist); wire the ink-outline budget; review + docs. | `wave-8/{01-brief,02-flamen-glb,03-sanctuary,04-outline-lod,05-chemist-glb,06-psychiatrist-glb,07-executioner-glb,08-libitinarius-glb,09-eugenicist-glb,00-synthesis}.md`; `aether-sanctuary.mjs` + `office-cast.mjs`; overview **7,508→5,792 calls**; **2,148 tests**, **14 focused E2Es** |

| **87** | Full 19-seat review | First full nineteen-seat review: seats 1–18 review the build after the Wave 74 expansion, plus the 19th Asset Forge seat for the Blender/GIMP/image-gen pipeline. North star: neo-Roman cyberpunk immersive 3D simulator & strategy game — fun, immersive, graphically stunning, addictive. Reports in `wave-87/`; accepted queue in `00-synthesis.md`. | `wave-87/00-synthesis.md`; 19/19 gate PASS |

## Toolkit

- **Skill:** [`lex-gamedev-team`](../../.agents/skills/lex-gamedev-team/SKILL.md) — seat roster, lifecycle, report contract, seat brief, DSH notes and gates. It appears in the DSH skill catalog as `lex-gamedev-team`.
- **Report + synthesis template:** [`REPORT_TEMPLATE.md`](REPORT_TEMPLATE.md)
- **Learnings ledger:** [`LEARNINGS.md`](LEARNINGS.md) — accepted, rejected, what failed, next wave.
- **Gate:** `npm run wave:check -- --wave 19 --require-synthesis` (or `--json`; `--root <dir>` for fixtures) — expanded review waves fail closed on a missing seat and require the five report headings. The required roster is fixed by wave number: Wave 1 and 13 need their historical ten reports; Wave 19–73 fail closed at **16/16**; Wave 74–86 at **18/18** (seats 17–18 added); **Wave 87 onward at 19/19**, including `19-asset-forge.md` (the seat added in Wave 87). Implementation-only waves (four seats, e.g. Wave 20) declare `--implementation` and validate their present reports: `npm run wave:check -- --wave 20 --implementation --require-synthesis`. It also checks non-empty Wave-2 tasks, placeholders, local links and duplicate titles.
- **Asset provenance:** `npm run asset:check` (`scripts/asset-provenance.mjs`) scans every `*manifest*.json` under `docs/` — the Blender `*_manifest.json` files plus `docs/art/living-atmosphere-manifest.json` — and verifies each advertised `sha256`/`md5`/`bytes` against the file on disk, and `generatorSha256` (plus sibling builder/script pins) against the generator file. It prints `N manifests · M artifacts · X mismatches` and exits non-zero on a mismatch or missing referenced file. Manifests/claims that advertise no digest (`generator-sha256`, `rebuild-recipe`, `artifact-digest`, `no-artifacts`) are listed as **missing provenance warnings**, not silently passed; a superseded adoption record or screenshot hash drift is a labelled advisory, not a mismatch. Use `--json` for machine output, `--root <dir>` for fixtures, `--strict` to make warnings fatal. This is the offline gate for the forge pipeline (Blender · GIMP · image-gen); it never edits a manifest or rebuilds an asset.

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
