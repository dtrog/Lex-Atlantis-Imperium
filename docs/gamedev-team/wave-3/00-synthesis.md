# Wave 3 — Synthesis (Validation + The Nocturne, 2026-12-22)

## Verdict

**Pass with open P2 follow-ups.** Two independent read-only seats validated the integrated Wave-2 work: **redteam/testing** (`01-wave2-validation.md`: conditional pass, no P0, 1 P1, 8 P2) and **art direction** (`02-art-validation.md`: 33 → 47/100 on the Wave-1 rubric; readability win real, value gate still not met). In parallel, the **Nocturne** world seat built the tavern/Vice Domus and the **tavern-glb** seat delivered the Tapster GLB.

The lead closed the P1 and the highest truthfulness P2s: the Gutter's Cut is now gated by the Trial of Spirit (`worldRites.ts` + test); the AI world card no longer reveals the Citizen role or claims a ready duty pre-Trial (`aiContext.ts`, also Palladium→Palatium); the lost fifth Eugenecist sigil was restored above the gene-vat (baseY on `officeAnimations`; parity test now expects the bespoke entry); label LOD gained safe-area culling and stronger district scale (2.8×/1.8×), the docs describe the three tiers and five district labels, and The Broker's Scale moved to `(-3.4, 8.5)`; the arena start cue is 1.15 s (0.28 s reduced motion). The Three Dark Verbs' full browser flow is now proven by `tests/e2e/dark-verbs-full.mjs`; Nocturne is proven by `tests/e2e/nocturne-district.mjs`; `docs/gamedev-team/wave-2/00-synthesis.md` and the Wave-2 headings were added so both wave gates pass.

**Still open (do not call Wave 2 sealed):** clamp-true offered deltas at bounds (panel copy now truthfully says nominal), draw-call measurement for the 330-mesh Magister, a pure confirm/disarm reducer + focus restore for WorldRitesPanel, a real 3D-pickable click in browser, value-gate lighting/background for overview + Asylum (art F-01/F-07), and TTS/audio feel on a real device.

## Wave-2 task

Promote the redteam's W3-VAL items as the Wave-4 implementation tasks: (1) **W3-VAL-02** — compute clamped deltas (or before→after) for all three rites and add boundary parity tests (trust 1, dominance 100, suspicion 0, ethical −100, tyranny 100, stability 0, rival influence 5, missing nation); (2) **W3-ART-01** — measure draw calls at the offices and Marble cameras and merge Magister static shells per material if over budget; (3) **W3-VAL-03** — extract a pure WorldRites confirm/disarm reducer, restore focus on auto-disarm/success, type `onPerformCivicDuty` to the real outcome, and add one 3D-pickable click proof; (4) art quick win F-07 (value gate: basalt/marble lift + background) and F-01 remaining (label mipmaps / overview title size); (5) one fresh review seat over the Nocturne district and the Wave-3 fixes before the next district/character.

## Confidence

**High** for the lead fixes: lint clean, full `npm test` **2106 pass**, build pass, and five focused E2Es pass (`nocturne-district`, `dark-verbs-full`, `officina-rites`, `civic-role-open-world`, `vetting-in-world`), with asset hashes checked against manifests and captures viewed. **Medium** for the art score/label pixel math (measured from captures, no live DOM audit) and for what remains unmeasured: real-GPU draw calls/frame time and real-device TTS/audio. No Wave-3 seat touched app code except the lead; the Nocturne seat owned the world view exclusively.
