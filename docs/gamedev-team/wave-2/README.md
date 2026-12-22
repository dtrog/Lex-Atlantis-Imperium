# Wave 2 — Implementation Sprint

Wave 2 turns the accepted Wave-1 recommendations into code. Unlike the review wave, the work is split into parallel implementation seats with **disjoint file ownership**; the lead owns integration, E2E, docs and final verification.

## What the lead completed before this sprint

| Work | Where | Evidence |
| :--- | :--- | :--- |
| **W2-A Input truth** | `worldSimulators.ts`, `ImperiumWorld3DView.tsx`, `VettingSpeechOverlay.tsx` | 2,044 unit tests, both E2Es |
| **W2-B World-first + Citizen reveal** | `App.tsx`, `PolityView.tsx`, `BattleSummary.tsx`, `CivicRolePanel.tsx`, `progressionGuide.ts` | `worldFirstOnboarding.test.ts`, E2E landing assert |
| **W2-C Repair pass** | `ImperiumWorld3DView.tsx`, `audio.ts` etc. | regenerated captures, E2Es |
| **W2-D World cue bus** | `audio.ts`, `musicEngine.ts`, `worldAudio.ts` | `worldAudio.test.ts`, `musicEngine` chord test |
| **W2-E Wave Kit** | `.agents/skills/lex-gamedev-team/`, `scripts/gamedev-wave.mjs`, `REPORT_TEMPLATE.md`, `LEARNINGS.md` | `npm run wave:check -- --wave 1 --require-synthesis` PASS |
| **W2-AI-01 core** | `aiContext.ts`, `server.ts`, `CompanionChatDrawer.tsx`, `EnvoyDrawer.tsx` | `aiContext.test.ts` (4) |
| **TTS engine + core wiring** | `voiceEngine.ts`, `VettingSpeechOverlay.tsx`, `App.tsx`, dossier Speak | 20 voice tests + wiring test |
| **W2-F The Marble** | `ImperiumWorld3DView.tsx`, `marbleStory.ts`, `worldSimulators.ts`, civic E2E | `marble-live.png`, zero/seeded remains assertions |

## Parallel implementation seats (all returned; lead integrated)

| Seat | Task | Owns (write scope) | Deliverable |
| :--- | :--- | :--- | :--- |
| **officina** | W2-G Officina Generis + Bloodline Ledger | `src/game/bloodlineRegistry.ts`, `bloodlineRegistry.test.ts`, `src/components/ImperiumWorld3DView.tsx` | Gene-vat/phrenology/ledger pavilion, `entity_bloodline_ledger`, live registry dossier, tests |
| **audio-crowd** | W2-D remainder | `audio.ts`, `musicEngine.ts`, `arenaAudio.ts`, `CombatArena3D.tsx`, `RaceTrack3D.tsx` + audio tests | `playWhisper`, crowd/humiliation cue wiring, race audio, ducking if cheap |
| **ai-contracts** | W2-AI-01 follow-through | `server.ts`, `CouncilView.tsx`, `SwarmCommandPanel.tsx`, `aiContext.test.ts` | World card sent to audience + swarm routes, clamped/injected, deterministic fallback preserved |
| **rites** | W2-H Three Dark Verbs | `src/game/worldRites.ts` + test, `src/components/WorldRitesPanel.tsx` + test, `src/App.tsx` | Pure offers with exact deltas, two-step-confirm panel, App callbacks |
| **blender-magister** | Magister Generis GLB | `scripts/blender/magister_generis.*`, `public/models/magister_generis.glb`, `docs/visuals/character_magister_preview.png`, `docs/blender/magister_generis_manifest.json` | Audited static character model from the Magister plate |

**Lead integration (done):** insert `WorldRitesPanel` + `entity_brokers_scale` if supplied, load/integrate `magister_generis.glb` at the eugenicist pavilion (replacing/adjacent the procedural Registrar), update docs (`civic-art-direction`, `civic-life-and-quarter`, `DOCUMENTATION`, `LEARNINGS`), run lint, full tests, build, both focused E2Es, and capture new evidence.

## Guardrails

- One writer per shared file; no seat edits another's scope.
- No new save fields or engine rule changes for W2-G/W2-H — presentational + existing callbacks only.
- W2-G: beast silhouette only in vats (never human bodies), children text-only, no real-world pseudoscience, no sexualised breeding; no new lights/textures.
- W2-H: exact engine deltas shown; no new mechanic; two-step confirm for irreversible verbs.
- Do not re-introduce the removed screen overlay or add a 2D AI dashboard.
- If a seat's work needs an integration edit outside its scope, it reports the exact contract; the lead performs it.


## Sprint result

- **officina** — produced `bloodlineRegistry.ts` (469 lines, 12 tests) and the in-place Officina Generis kit + Bloodline Ledger + `entity_bloodline_ledger`; all pinned office strings/coords/camera kept.
- **audio-crowd** — `playWhisper`, `duckMusic`/`musicEngine.duck`, arena crowd verdict/laugh hooks, RaceTrack ambience/horn/crowd/finish; 4 new audioEngine tests, arenaAudio 22→26.
- **ai-contracts** — audience + swarm routes accept and inject `campaignContext`; swarm fallback is deterministic EQUIVOCATE 200; tests `aiRouteContracts.test.ts` (6), `aiContext` 5.
- **rites** — `worldRites.ts` (22 tests), `WorldRitesPanel.tsx`, App `performWorldSentence`/`performWorldWhisper`; lead added props forwarding, Broker's Scale and panel mount in the dossier.
- **blender-magister** — `magister_generis.glb` 330 objs / 15,448 tris / 1.796 m / 557,428 B audit pass; preview + manifest; lead added the GLB loader beside the Bloodline Ledger.
- **Lead integration proof:** `tests/e2e/officina-rites.mjs` PASS, three focused E2Es PASS, full `npm test` 2096 PASS, `npm run lint` clean, docs 184 PASS. Screenshots: `officina-generis-live.png`, `dark-rites-live.png`.


## Verdict

**Conditional pass (see `00-synthesis.md` and `docs/gamedev-team/wave-3/01-wave2-validation.md`).** All five implementation seats returned and the lead integrated them; the new world features, GLBs and E2Es pass. One P1 (pre-Trial Gutter gate) and the stage-blind AI card were fixed after the redteam audit; remaining P2s are recorded in the Wave-3 validation report.

## Wave-2 task

The completed Wave-2 task is the implementation sprint itself: Officina Generis + Bloodline Ledger + Magister GLB, Three Dark Verbs + Broker's Scale, audio crowd/race/ducking, audience/swarm world-context grounding, and The Nocturne + Tapster GLB. Follow-ups are listed in `00-synthesis.md` §Wave-2 task.

## Confidence

High for code/tests/E2E at freeze (2106 unit tests, five focused browser E2Es, hashes verified); medium for real-GPU frame time and real-device TTS feel, which were not measured.
