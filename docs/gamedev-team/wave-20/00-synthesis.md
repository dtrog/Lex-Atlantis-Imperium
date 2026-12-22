# Wave 20 synthesis — the truth pass after the sixteen-seat review

## What this wave did

Wave 19 accepted a truth-first queue. Wave 20 implemented its four P1 truth fixes, each owned by one seat and verified by the lead on a rebuilt client:

1. **W2-DOMUS-STRIKE-TRUTH-01** (`w20-strike`) — a Household Hub brawl now stages "The Blow Is Struck" with the deed and brand the engine recorded; a no-op slave order announces nothing; only `disciplineSpouse` can hold or backfire. Files: `domusCeremony.ts`, `HouseholdHubPanel.tsx`, narrow `App.tsx` call site, tests.
2. **W2-EUGENICS-TRUTH-01** (`w20-eugenics`) — the operating theatre's ledger uses the applied cost and clamped ethics/tyranny values; the consumed sentient leaves one named Libitinarius remain with a cause; THE FALLEN becomes an IN MEMORIAM using past tense at birth. Files: `beastLabEngine.ts`, `EugenicsExperiment3D.tsx`, `App.tsx`, tests, E2E, `docs/pets-and-beasts.md`.
3. **W2-ECON-01** (`w20-econ`) — Envoy licensing no longer bypasses the research ladder: roots are research-only, a licence needs a researched prerequisite, and the War Table select mirrors the filtered options. Files: `diplomacyEngine.ts`, `civicInstruments.ts`, `WarTableView.tsx`, 3 test files, 2 guides.
4. **W2-TEXFIT-01** (`w20-texfit`) — one sheet, one face: asylum mosaic only on the cap, a dedicated Palatium plinth repeat/material, brighter Chancery velvet, Mädchen repeat `[1,1]`, manifest face corrected. Files: `ImperiumWorld3DView.tsx`, `worldTexturesWave18.ts`, `worldTexturePass.test.ts`, E2E captures.

Lead also implemented **W2-GP-01** (the guide's Citizen CTA lands on the performable post): `GuideAnchor` gains `civic-role-panel`; a `focusDutyId` / `focusRequest` chain opens and scrolls the next ready duty; new tests cover the anchor chain; `onboarding-codex-handoff.mjs` Part C clicks "Open Civic Instruments", sees the next ready duty expanded and in view, and captures `onboarding-civic-duty-landing-live.png`.

## Lead integration notes

- Agent reports are implementation evidence; agents did not run Chrome. The lead rebuilt and ran the affected E2Es after all four landed.
- Two agent-side E2E assertions had drifted from the final copy: the slave-order third beat is now "The order was carried out", and the memorial line must read "took what remained". The lead fixed source/test/E2E and rebuilt; both scripts then passed.
- `civic-instruments.mjs`, `war-table-return.mjs`, `texture-pass.mjs` were re-run after the ECON/TEXFIT merges and passed. `onboarding-codex-handoff.mjs` passed with the new duty landing.
- Final freeze: `npm run lint` clean; full `npm test` **2,236 pass / 0 fail** (before the Wave 20 report files and the `--implementation` gate test); **23 focused E2Es** measured; docs + parity **184 pass**; 4 Wave 20 screenshots refreshed.

## Still open

- **W2-AUDIO-12** — Deed Cinema sound / Mädchen zone bed (not taken this wave).
- **W2-PALACE-01** — Palatium camera still misses the throne/Imperator.
- **W2-DOMUS-GPU-02** — the Domus chamber stall remains an honest bounded flake; the relaunch-before-reseed workaround is in place and the GPU root cause is not claimed solved.
- The larger Wave 19 queue (crime economics, player-as-addict, chem ledger, Zersetzung, propaganda, Mädchen art) remains for later waves.

## Next wave

Take the audio/palace tail, then the economy and player-kind P1s. No new texture batch, no new 2D screens, no age gates, and no blind renderer change for the Domus stage before its GPU root cause is measured.
