# Wave 2 — Synthesis (Implementation Sprint, 2026-12-21/22)

## Verdict

**Conditional pass → pass after the Wave-3 validation fixes.** Five parallel implementation seats (officina, audio-crowd, ai-contracts, rites, blender-magister) with disjoint write scopes delivered W2-G Officina Generis + Bloodline Ledger + Magister GLB, W2-H Three Dark Verbs + Broker's Scale, the W2-D audio remainder (whisper, crowd/verdict/laugh, race audio, ducking), the W2-AI-01 audience/swarm context follow-through, and the Nocturne Tapster GLB. The lead integrated the world-view seams and shipped the new E2Es `officina-rites.mjs`, `dark-verbs-full.mjs` and `nocturne-district.mjs`.

The Wave-3 redteam audit (`docs/gamedev-team/wave-3/01-wave2-validation.md`) found one P1 — the Gutter's Cut bypassed the Trial gate — and eight P2 truthfulness/consistency findings. The lead fixed the P1 (`gutterCutOffer` is now closed before `vetting.completed`, with a test), the stage-blind AI card (`buildAiContextCard` no longer reveals the Citizen role or a ready duty pre-Trial), the lost Eugenecist fifth sigil, the 3-tier label LOD documentation + safe-area/scaling, the Broker's Scale framing, the arena cue delay (1.15 s / 0.28 s reduced motion), and the stale docs/claims. Remaining P2s (clamped boundary deltas, 330-mesh draw-call measurement, a world-rites confirm-state reducer, real-world pickable clicks) are recorded in the validation report.

## Wave-2 task

Carry the remaining Wave-3 validation items as the next tasks: (1) make the Three Dark Verbs' shown deltas clamp-true at 0–100 bounds and add boundary parity tests for all three offers; (2) measure draw calls at the offices and Marble cameras (Magister = 330 meshes + outlines) and merge per-material static shells if over budget; (3) add a pure confirm/disarm reducer for `WorldRitesPanel` (focus restore on auto-disarm/success) and a 3D-pickable click proof; (4) add one world-view `labelKindFor` helper/tests instead of title regexes and keep the LOD docs matched to it. Then start the next district/character wave with a fresh review seat.

## Confidence

**High** on delivery and verification: `npm run lint` clean, full `npm test` 2106 pass (00:46), Wave-3 focused E2Es pass (`nocturne-district`, `dark-verbs-full`, `officina-rites`, `civic-role-open-world`, `vetting-in-world`), asset hashes match manifests, captures reviewed. **Medium** on real-device TTS/audio feel and frame-time (not measured on a real GPU), and on the pre-Trial Gutter path being browser-clicked end-to-end (unit-tested; the roster still lists the Broker, but the panel now refuses with the Trial reason).
