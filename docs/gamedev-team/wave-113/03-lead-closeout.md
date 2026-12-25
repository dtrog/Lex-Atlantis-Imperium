# Wave 113 — Lead Close-out: The Shadow at Court

## Verdict
**PASS** — both Wave 113 lanes landed, consolidated and verified.

## Wave-2 task
W2-JUNGEN-PRESENCE-113-01 — the Junge Umbra holds his post at the east flank of the Atlantis Mädchen training yard, and the mission board waits for the UI wiring wave (see 03-simplified-ui.md of Wave 114).

## What landed
1. **Mission board** (`src/game/jungenMissionBoard.ts` + `src/game/jungenMissionBoard.test.ts`, report `01-jungen-board.md`): four seeded petitions per cycle, one per patron class, 2–4 named targets each, five methods per target (`talk`, `extort`, `intimidate`, `hire_actors`, `destroy_character`), seeded rolls via `hashUnit`, queue bid = dinarii + favour×25 + silence×10 + perks×40, `outbidJungenMission`, pro-rata rewards, effects only through existing ledgers (`addJungenDarkness`, `jungen.heat`, `addPropagandaBelief`, `recordDeed`, `relationship.owedFavors`, rival `influence`, `jungen.operations` kind `'mission'`). Additive `types.ts` fields (`JungenRecord.missionBoard?`, `'mission'` operation kind).
2. **Living cast** (`src/components/ImperiumWorld3DView.tsx` + `src/game/jungenStage.test.ts`, report `02-jungen-stage.md`): new cast entity `entity_jungen_umbra` ("Junge Umbra", category `Atlantis Jungen`, portrait `loreAtlantisJungenElite`, Civic Dossier action) on a basalt dais with violet thread inlay at `JUNGEN_UMBRA_SITE = { x: 9.78, z: 11.8 }`; the Blender-built `/models/jungen_umbra.glb` (196 nodes, 411,636 B, measured 1.72 m, grounded y=0) swaps in via the Flamen loader pattern with a procedural fallback, label and `data-jungen-umbra-loaded="1"`; clearances verified against the yard plinth, the Amphitheatrum wall and the island walk mask.

## Lead integration (verification)
- Converted both new test files to the CASES consolidation format (marker + single runner) so the parity gate accepts them: 15 + 4 cases.
- Refreshed `scripts/test-parity-manifest.json`: **276 files / 2,878 cases / 27,895 assertions**, PARITY OK.
- `npm run lint` exit 0; `npm test` **276/276 pass**; `npm run build` exit 0 (1.95 s).

## Deferred / notes
- UI wiring for the board (the two optional handlers `onOutbidJungenMission` / `onResolveJungenMission`) is folded into Wave 114's simplified UI lane rather than added to today's heavy panels.
- `saveSystem.ts` normalizer for `missionBoard` to be added with the Wave 114 `jungen` normalizer work.

## Confidence
High — engine pure and seeded, tests byte-pinned, live headless-Chrome capture of the staged Junge verified by the lane agent.
