# Art Refiner Review — Wave 216

Seat 07 · Art Refiner · review only. Question: **What exact geometry/material/label fix buys the most detail?**

## Verdict

**CONDITIONAL PASS — grade C. No P0, no P1; four P2 findings, all still present in the tree at `5c90f73`.**

The biggest detail per keystroke is **AR216-01**: one deterministic civilian high-res body resolver replaces the five sex-to-body collapses (one helper plus four inline ternaries) that dress every free woman as the Mädchen Vanguard soldier, and the two palace Praetorian guards take the already-authored `praetoria_sentinel` body instead of `citizen`. The measured baseline is blunt: the seeded 21-agent city (8 female, 13 male) can show only two body ids, `citizen` and `vanguard`; all eight women, the one female councillor, the default female spouse and half the rival holograms wear the same soldier body.

- **What holds (keep):** `ancillaModelForSlaveUnit` (`livingCast.ts:662`) gives the slave cast seven deterministic clothed bodies; `heirModelIdForGender` (`:672`) is bespoke by sex; `HighResCastLibrary.preload()` (`:340`) already loads all 25 `HIGH_RES_CAST_MODELS` ids, so a body reroute adds no download.

- **What is untouched:** the same collapse at `livingCast.ts:611` with its callers `:696` / `:710`, plus `ImperiumWorld3DView.tsx:7979` / `:8018` / `:8070` / `:8263`. Wave 206's `W2-CIVIC-CAST-206-01` was never run and Waves 207–215 touched no 3D source.

- **Carried P2s re-verified, not assumed:** AR216-02, the Markus hologram material (`ImperiumWorld3DView.tsx:7124-7146`); AR216-03, the Slave Field label over bare floor (`:8178-8180`); plus the new AR216-04, the guards' shared palace pickable id (`:7963`).

- **Wrong tests to rewrite with the fix:** `src/game/livingCast.test.ts:112` asserts "a female ally gets the vanguard mesh" and `:146` asserts the female consort is vanguard. They pin the collapse and will fail — correctly — once it is removed.

### Scorecard at a glance

| Measure | Measured today | Acceptance target |
| :--- | :---: | :---: |
| Distinct high-res body ids across the 21-agent seed city | 2 (`citizen`, `vanguard`) | ≥6 (≥2 female, ≥4 male) |
| Female autonomous agents in `vanguard` | 8 / 8 | 0 |
| Arena default civilian branch for a female unit | `vanguard` (`CombatArena3D.tsx:1083`) | a civilian female body |
| Female authority seats in the wrong body | 1 / 1 (`council_ethics`) | 0 |
| Palace Praetorian guards in `citizen` | 2 / 2 | 0 (`praetoria_sentinel`) |
| New GLBs / downloads for the fix | — | 0 (pool is preloaded) |

## Evidence inspected

### Commands run (read-only)

- `wc -l src/components/world3d/livingCast.ts src/components/ImperiumWorld3DView.tsx src/game/livingCast.test.ts` → 788 / 11381 / 275 lines — the same lengths Wave 206 recorded.

- `git rev-parse --short HEAD` → `5c90f73`; `git log -1 --format='%h %s'` → `5c90f73 feat: add gamedev waves 206-215 reports, engine tests, and zersetzung proofs`.

- `git diff --stat 58bfaa8..HEAD -- src/` → 13 files, 562 insertions / 34 deletions: `CycleLedgerDigest.tsx`, `gamedevWaveGate.test.ts`, `imperatorCull(.test).ts`, `imperatorReplenish(.test).ts`, `jungenDigest208.test.ts`, `jungenEngine(.test).ts`, `jungenProof118.test.ts`, `jungenZersetzung119.test.ts`, `zersetzungResolver.ts`, `zersetzungSymmetricCap211.test.ts`. None is a 3D file: no diff under `src/components/world3d/`, none against `ImperiumWorld3DView.tsx`. So no Wave-206 art finding could have been closed by Waves 207–215.

- `grep -n "? 'vanguard' : 'citizen'\|genderModel" src/components/world3d/livingCast.ts src/components/ImperiumWorld3DView.tsx` → still hits `livingCast.ts:610,611,696,710` and `ImperiumWorld3DView.tsx:7979,8018,8070`; the rival branch is the index alternation at `:8263`. The collapse is intact.

- `./node_modules/.bin/tsx -e '<createInitialCampaign seed: Aurelia Vex, female, arbitrator>'` → `agents 21 female 8 male 13`; female ids `agent_aurelia, agent_vespera, agent_varied_1, agent_varied_2, agent_varied_5, agent_varied_6, agent_varied_10, agent_varied_12`; `spouseAgentId null`, `spouseName null`. This is the population the resolver has to serve.

- `grep -n 'W2-CIVIC-CAST' docs/gamedev-team/backlog-ledger.md` → `:28` and `:29` still `open`; the Wave-206 candidate exists only as an idea at `docs/gamedev-team/wave-206/00-synthesis.md:47`.

- `grep -n 'praetoria_sentinel' src` → city use only the arena mob at `ImperiumWorld3DView.tsx:3064`; the arena mapper at `CombatArena3D.tsx:1032,1039,1042` and the pool entry at `livingCast.ts:78,129`; no world guard uses it.

### Documents and source read

- `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `docs/gamedev-team/wave-206/07-art-refiner.md` (169 lines), `docs/gamedev-team/wave-206/00-synthesis.md`, `docs/gamedev-team/wave-215/00-synthesis.md`, `docs/gamedev-team/README.md:182-197` (Waves 206–215 rows), the Waves 207–215 tail of `docs/gamedev-team/LEARNINGS.md`, `docs/gamedev-team/wave-216/08-programmer.md`.

- `src/components/world3d/livingCast.ts:40-147` (pool + heights), `:329-475` (library), `:518-575` (attach), `:600-620`, `:688-715`.

- `src/components/ImperiumWorld3DView.tsx:2010-2050`, `:7090-7192`, `:7944-7968`, `:7974-8072`, `:8130-8239`, `:8380-8449`.

- `src/game/imperiumPopulation.ts:60-100` (authority seat genders), `:146-199` (hologram id + Slave Field constants and pose).

- `src/components/CombatArena3D.tsx:1000-1085` (arena mapping); `src/game/livingCast.test.ts:106-160` (assertions pinned to the collapse).

- Doctrine context re-read from Wave 206, not re-derived: canon is `doctrine/theory-codex/doctrine-prompt.json` (19 volumens), not the stale flattened `doctrine/*.md`.

### Waves 207–215 — what actually closed

Only shadow-custody and Zersetzung work. The README rows for Waves 206–215 say nothing about the living-cast body mapping, and the diff confirms it.

| Waves | What landed | 3D files touched |
| :--- | :--- | :---: |
| 207–210 | consort archive to the Mirror, seizure digest note, stranger fallback | none |
| 211–215 | shared twice-a-cycle Zersetzung cap + browser proofs; office closes under the Junge's strikes | none |
| 206 task W2-CIVIC-CAST-206-01 | filed as a candidate, never executed | none |

`docs/gamedev-team/wave-215/00-synthesis.md` records PASS once the office closed under the Junge's two strikes (proof exit 0, 15.1 s). That is an engine story, not an art change.

### What is strong (keep)

- `ancillaModelForSlaveUnit` (`livingCast.ts:662`) already hashes a unit id over seven clothed slave bodies (`ancilla_alba/oliva/umbra/bronze`, `guenevera`, `mercuria`, `jovia`). Do not re-file the slave cast; copy its FNV-1a determinism.

- `heirModelIdForGender` (`livingCast.ts:672`) is bespoke by sex: `heir_female` / `heir_male` are not collars of the generic soldier. Leave it alone.

- `HighResCastLibrary.preload()` (`livingCast.ts:340`, called at `ImperiumWorld3DView.tsx:2023`) already loads all 25 `HIGH_RES_CAST_MODELS` ids, including `praetoria_sentinel` (`:78`, height 1.9805 at `:129`) and `matrona_consort` (`:79`, height 1.7208 at `:130`). The fix re-uses clones from that library (`:518-536`) and adds no download.

- `CombatArena3D.tsx:1040-1042` already maps `praetorian` / `citadel_sentinel` to `praetoria_sentinel` and `:1050-1051` maps a female `spouse` to `matrona_consort`: the arena has the right per-archetype precedents. Its generic default is still the old collapse — `:1083` returns `vanguard` for a female citizen, pinned by `src/game/heirModels.test.ts:30` — so the resolver should replace that call too.

- The result is already observable: `data-highres-cast-loaded` at `ImperiumWorld3DView.tsx:2018`, `data-highres-cast-applied` / `-eligible` at `:8424-8425`. No new instrumentation is needed for acceptance.

### Repro path (read-only; not executed in a browser this seat)

1. Run the tsx seed above → 21 autonomous agents, 8 female, 13 male, no spouse.
2. Open `world3d`; read `data-highres-cast-loaded` (`:2018`) → the whole pool; read each `hires_cast_override` child's `userData.highResModel` (`livingCast.ts:529`) → in the citizen ring only `citizen` and `vanguard` appear.
3. Walk the Curia: `council_ethics` (female, `imperiumPopulation.ts:86`) stands in the Vanguard body through `:7979`.
4. At the palace steps, the two guards at `(±1.24, 1.3, −2.86)` (`:7955`) carry `userData.highResModel = 'citizen'` (`:7956`), not `praetoria_sentinel`.
5. Read `data-highres-cast-applied` / `-eligible` (`:8424-8425`) after the library settles.
6. Click a guard → the dossier opens as `Palatium Imperatoris & Civic Hologram` (the shared id at `:7963`).
7. Orbit to x −13, z 2.4 → the Slave Field label with no ground mesh beneath (`:8178-8180`).
8. Orbit to `(2.2, −2.0)` → Markus's teal hologram with a black ink outline (`:7146`).

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AR216-01 | **P2 (headline)** | `livingCast.ts:610-612`, `:696`, `:710`; `ImperiumWorld3DView.tsx:7956`, `:7979`, `:8018`, `:8070`, `:8263` | 8/8 female citizens, the one female councillor, the default spouse and half the rivals wear the Mädchen Vanguard; both Praetorian guards wear `citizen` while `praetoria_sentinel` sits unused in the city | One deterministic `civilianHighResModel()` over existing bodies; the guards take `praetoria_sentinel` |
| AR216-02 | P2 (material) | `ImperiumWorld3DView.tsx:7124-7146` | The Markus hologram is a black-outlined, depth-write-off x-ray ghost | Teal-tint albedo, additive/fresnel ghost or depth pre-pass, drop the ink outline on `highResHologram` |
| AR216-03 | P2 (geometry/label) | `ImperiumWorld3DView.tsx:8178-8180`, `:8370`; `imperiumPopulation.ts:161-164` | "Slave Field · Campus Servorum" floats 2.35 m over bare floor at x −13, z 2.4; no mesh exists at the site | Packed-dirt patch + two post-and-rope markers inside `SLAVE_FIELD_SITE` |
| AR216-04 | P2 (label/pickable) | `ImperiumWorld3DView.tsx:7963`, `:2469`, `:1303-1311` | Clicking either Praetorian guard opens the `Palatium Imperatoris & Civic Hologram` dossier | Give the two guards their own pickable id and dossier label |

**AR216-01 — the answer to the question.** The street-level detail is decided by one ternary repeated five times: `gender === 'female' ? 'vanguard' : 'citizen'` (`livingCast.ts:611`), repeated at `ImperiumWorld3DView.tsx:7979` (the Curia seats), `:8018` (free citizens), `:8070` (spouse) and `:8263` (rivals, as the sex-blind index alternation `idx % 2 === 0 ? 'citizen' : 'vanguard'`). `genderModel` is called for an ally at `livingCast.ts:696` and on the male branch of the enlisted-slave path at `:710`; female slaves already use the seven-body ancilla mapper, so the finding is about the free cast plus the default spouse.

Measured: the seeded campaign has 21 autonomous agents, 8 female and 13 male. Today all eight women are `vanguard` and all 13 men are `citizen` → exactly two distinct body ids for 21 people. From `imperiumPopulation.ts:64-100` the four authority seats are three male plus one female `council_ethics` → that councillor stands in the Mädchen Vanguard uniform (`:7979`). `spouseGender` defaults to `'female'` at `:8054`, so a fresh game's default spouse ("Lady Valeria") is vanguard at `:8070`. Rival holograms alternate vanguard by index at `:8263` regardless of sex. That is the single largest visible-detail loss in the living city, and it is one resolver away.

Pool headroom: the free-female set is two existing bodies, `matrona_consort` (`:79`) and `sovereign_female` (`:85`); the free-male set is `citizen`, `scribe`, `psychiatrist`, `executioner`, `sovereign_male`. So the honest reachable result without new art is at least two distinct female ids and four-plus distinct male ids — the point is to stop the one-body repetition, not to promise a hundred faces.

Arena bleed: the generic default in `skeletalModelForCombatUnit` at `CombatArena3D.tsx:1083` makes the same female → `vanguard` swap, pinned by `src/game/heirModels.test.ts:30`; the same resolver should replace it in the same pass, or the battle screen keeps telling the opposite story from the street.

**AR216-01b — the guards' one-word fix.** There are exactly two palace Praetorian guards: the loop `[-1.24, 1.24]` at `ImperiumWorld3DView.tsx:7948-7965`, each `buildArticulatedHumanoid({ archetype: 'praetorian' })`, and both overwrite the body with `'citizen'` at `:7956`. The dedicated `praetoria_sentinel` (`livingCast.ts:78`, 1.9805 m at `:129`) is taller than the 1.85 m default and is what the arena gives a `praetorian` (`CombatArena3D.tsx:1040-1042`); in the city it appears only as an arena mob (`ImperiumWorld3DView.tsx:3064`). Because `preload()` covers every pool key, switching the two guards costs no new request.

Tests that pin the old behaviour: `src/game/livingCast.test.ts:112` ("a female ally gets the vanguard mesh") and `:146` (the female consort is vanguard). Rewrite them in the same task, and add cases for determinism by agent id, the 8F/13M seed distribution, the `council_ethics` seat, and the two guards' `praetoria_sentinel` assignment.

**AR216-02 (carried, material).** The Markus GLB loads with the `hologram` default `false` (`ImperiumWorld3DView.tsx:7101`) and is passed `true` at the call (`:7180`). Every mesh then gets `transparent = true`, `opacity = 0.58`, `depthWrite = false`, `emissive = '#2BB8C4'`, `emissiveIntensity = 0.55` (`:7136-7140`) and `addInkOutline(model)` at `:7146` still draws the black silhouette. With `depthWrite:false` and no render-order or depth pre-pass, far faces draw through near faces: the ghost is x-ray and wears a line-art robe. Repro: orbit the palace-steps hologram at `(2.2, −2.0)` (`:7166-7181`). Fix: tint albedo toward teal, use an additive/fresnel or a depth pre-pass, and skip the ink outline when `model.userData.highResHologram` is set.

**AR216-03 (carried, geometry/label).** `:8178-8181` puts `slaveFieldLabelAnchor` at `(SLAVE_FIELD_SITE.x, 2.35, SLAVE_FIELD_SITE.z)` and adds "Slave Field · Campus Servorum". `SLAVE_FIELD_SITE = { x: -13.0, z: 2.4, w: 3.0, d: 2.8 }` (`imperiumPopulation.ts:161-164`) is otherwise only a pose constant (`slaveFieldPose`, `:172-196`) and a `data-world-slave-field` attribute (`:8370`) — no mesh exists at the site. Repro: orbit to x −13, z 2.4. Fix: a packed-dirt patch and two post-and-rope markers inside that rectangle; cheap, no new GLB.

**AR216-04 (new, label/pickable).** Both guards get `attachPickableTo(pickables, guardRig.root, 'entity_palace_holo')` (`:7963`), the same id as the palace group at `:2469`. That entity is the dossier `Palatium Imperatoris & Civic Hologram` (`:1303-1311`) and resolves to the Imperator's audience stage (`:822-830`). Picking a soldier should not read as picking a building. Fix: one new `entity_praetorian_guard` id plus a dossier entry shared by both guards, leaving `entity_palace_holo` to the palace.

### Ranked by detail per keystroke

1. **AR216-01** — five ternaries become one resolver, plus one word at `:7956`: re-bodies 21 citizens, the Curia ring, the spouse and the guard pair; zero new assets, no new download.
2. **AR216-02** — one hero model the player meets at the palace steps; a real material upgrade, but it touches the shared `loadStaticCharacterGlb` path.
3. **AR216-03** — a small ground patch plus post-and-rope meshes; makes a label into a place, few lines.
4. **AR216-04** — one pickable id and one dossier entry; label correctness, not visible geometry.

## Wave-2 task
### W2-CAST-216-01 — One civilian body resolver; give the Praetorians the Praetoria Sentinel

- **Goal:** replace the five world sex-to-body collapses (and the same arena default) with one exported, deterministic `civilianHighResModel()` over existing bodies (female → `matrona_consort` / `sovereign_female`; male → `citizen` / `sovereign_male` / `scribe` / `psychiatrist` / `executioner`), and map both palace Praetorian guards to the dedicated `praetoria_sentinel` body. Player-visible result: the female half of the city stops being one soldier, the arena stops repeating her too, and the two guards stop wearing the Veteran Citizen.

- **Files:**
  - `src/components/world3d/livingCast.ts` — replace `genderModel` (`:610-612`) with the exported resolver (FNV-1a over the agent id, like `ancillaModelForSlaveUnit` at `:662`), update `resolveLivingRetinue` (`:696`, `:710`).
  - `src/components/ImperiumWorld3DView.tsx` — call the resolver at `:7979`, `:8018`, `:8070`, `:8263`; change the guard assignment at `:7956` to `'praetoria_sentinel'`.
  - `src/components/CombatArena3D.tsx` — replace the default `gender === 'female' ? 'vanguard' : 'citizen'` at `:1083` with the resolver, seeded by `unit.id`.
  - `src/game/livingCast.test.ts` — rewrite the two pinned `vanguard` assertions (`:112`, `:146`) and add the acceptance cases below; `src/game/heirModels.test.ts:30` — rewrite the female-fighter assertion to a civilian female body.

- **Acceptance:**
  - The arena's generic citizen branch (`CombatArena3D.tsx:1083`) calls the same resolver; other arena archetype mappings and verdict clips are untouched.
  - `civilianHighResModel` never returns `vanguard` for a free non-Mädchen; heirs still go through `heirModelIdForGender` unchanged.
  - On the female-profile `createInitialCampaign` seed (21 agents: 8 female, 13 male) the mapping yields ≥2 distinct female and ≥4 distinct male ids; the same agent id maps to the same model on every call; the female `council_ethics` seat and the female ally in `resolveLivingRetinue` no longer use `vanguard`.
  - Both Praetorian guard rigs carry `userData.highResModel === 'praetoria_sentinel'`; after load, `data-highres-cast-loaded` (`:2018`) contains `praetoria_sentinel` and `data-highres-cast-applied` (`:8424`) still covers the eligible cast.
  - `./node_modules/.bin/tsx --test src/game/livingCast.test.ts` exits 0; `npm run lint` exits 0; `npm test` stays green (Wave 215 recorded 318/318).

- **Out of scope:** new or edited GLBs, Blender/GIMP, the seven ancilla bodies and the Humiliations rag-rip, the arena's other archetype mappings and its verdict clips, the hologram material (AR216-02), Slave Field ground (AR216-03), the guard pickable/dossier (AR216-04), camera, labels, any save field.

- **Runner-up:** `W2-HOLOGRAM-GHOST-216-01` — fix AR216-02: teal-tint albedo, additive/fresnel or depth pre-pass, drop the ink outline when `highResHologram` is set; then `W2-SLAVE-FIELD-GROUND-216-01` for AR216-03.

### Design notes for the implementer

- Seed the resolver with a stable id, never an array index: `seat.entityId` for `:7979`, `agent.id` for `:8018`, `spouseAgent?.id ?? 'spouse-default'` for `:8070`, `rival.id` for `:8263`, and `ally.id` for `livingCast.ts:696`. The same person then keeps the same body across roster reorders and saves (no new save field: hash the id).

- Use the same FNV-1a shape as `ancillaModelForSlaveUnit` (`livingCast.ts:662`), but over the five male / two female free bodies above. Do not put the seven ancilla ids in the free pool — they are the slave cast's own art (`CLOTHED_SLAVE_MODEL_IDS`, `:621`).

- Keep `vanguard` out of the free-cast resolver; the Mädchen role takes the `heir_female` body at `CombatArena3D.tsx:1019`, not `vanguard`. Changing `:8263` from an index alternation to the resolver also fixes a bug the sex ternary never had: an odd rival slot is currently vanguard regardless of the rival's gender.

- The guard change is deliberately independent of gender: `buildArticulatedHumanoid` at `:7950-7952` is called without a `gender`, so both guards take the one `praetoria_sentinel` body (1.9805 m, `:129`); no new import is needed because `HighResModelId` already includes it.

- Rollback is small: three files, no schema change, no gameplay effect. If the older, fixed tests must stay green on `main` until the change lands, gate the resolver behind its own cases rather than weakening `:112` / `:146` — they state the bug as a contract.

## Confidence

- **High** that the five collapses and both guard assignments are live: the anchors were reread at `5c90f73` and the grep output quoted above is from this session.

- **High** that Waves 207–215 closed no art item: the 13-file `src/` diff contains no 3D file.

- **Medium** that the proposed spread is the right taste call: the pool supports it, but the exact distribution is a design choice, and "sovereign" bodies for ordinary citizens may need the lead's sign-off.

- **Medium** for the AR216-02 / AR216-03 visual claims: read from source this session, not seen in a screenshot; AR216-04 is from code paths, not clicked in a browser.

- **Unverified:** no `npm test`, no `npm run lint`, no `npm run wave:check`, no browser/E2E run, no Blender run, and no image viewed by this seat this wave. The 318/318 and gate numbers above are Wave 215's claim, not my run. The seed-distribution numbers are acceptance targets, not measured results.

- Only file written is this report; no app/tests/git changes.