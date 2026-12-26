# Art Refiner Review

## Verdict

**Conditional pass (B). No P0/P1 — but the single highest-detail fix in the 3D Imperium has been open since Wave 200, and it is now worse than first filed because its root cause is a shared resolver rather than one inline line.**

Every free woman in the game still renders as the Mädchen Vanguard soldier, and every man as the single `Veteran Citizen`. That is the 21-citizen ring, the three council seats, the player's spouse, the council rivals, and the battle-bound retinue ally.

The root cause is `genderModel()` at `src/components/world3d/livingCast.ts:611`, which reads:

`return gender === 'female' ? 'vanguard' : 'citizen';`

It is called by `resolveLivingRetinue` (`livingCast.ts:696` ally, `:710` slave) — the path `spectacleInterventions.ts:452` uses for the real-time arena / battle-bound roster — and it is duplicated inline four times in `ImperiumWorld3DView.tsx` (`:7979` councillors, `:8018` citizens, `:8070` spouse, `:8263` rivals).

The 25-body `HIGH_RES_CAST_MODELS` pool already ships the two free-female civilian bodies (`matrona_consort` `:79`, `sovereign_female` `:85`) and five male bodies (`citizen`, `sovereign_male`, `scribe`, `psychiatrist`, `executioner`). The fix is a deterministic mapping over existing GLB clones — no Blender, no new asset.

I verified the 3D view's art path is byte-stable since the Wave-201 review: `wc -l` is still `11381` and the collapse sites sit at the same line numbers, so none of Waves 202–205 (doc-parity, the Imperator cull, the shadow-seizure bond break) touched art.

The one fix that buys the most detail is therefore **W2-CIVIC-CAST-206-01**: replace `genderModel` and the four inline sites with one deterministic `civilianHighResModel(agent)` resolver. It is a data-map change over already-merged clones, it touches the whole living city at once, and it deletes the most legible art lie in the build. The two secondary Wave-201 defects — the Markus hologram x-ray ghost and the floating Slave Field label — are also still open and unchanged.

Severity rationale: all three findings are P2 (cosmetic/semantic, deterministic, no crash, no save/state corruption). None blocks a build or a save; they degrade the legibility of the living city, which is the current main play surface, so the headline is the top polish item, not a gate risk.

## Evidence inspected

Read-only review of the current tree.

- `git rev-parse --short HEAD` → **58bfaa8** ("chore: guard against doc-parity tests and doctrine dev-bloat (FORBIDDEN TO EVER ATTEMPT AGAIN)").
- `git status --short` → 27 uncommitted paths, none of them 3D-art files.
- I wrote nothing outside this file; no git, app, test or asset change.

**Files read with executed anchors (this session):**

- `src/components/world3d/livingCast.ts` (788 lines):
  - `:53-142` — `HIGH_RES_CAST_MODELS` pool + per-body heights.
  - `:605-720` — `genderModel`, `ANCILLA_MODEL_IDS`, `CLOTHED_SLAVE_MODEL_IDS`, `ancillaModelForSlaveUnit`, `heirModelIdForGender`, `resolveLivingRetinue`.
- `src/components/ImperiumWorld3DView.tsx` (11,381 lines):
  - `:7095-7185` — `loadStaticCharacterGlb` hologram branch + the Markus GLB call.
  - `:8150-8190` — the slave-field label region.
- `docs/gamedev-team/wave-201/00-synthesis.md` — the backlog to build on; it still lists `W2-CIVIC-CAST-01` and `W2-CIVIC-CAST-02` as open P2.
- `docs/gamedev-team/wave-202/00-synthesis.md` … `wave-205/00-synthesis.md` — to confirm which tasks already shipped (doc-parity restore→permanent removal, Imperator cull gating, shadow-seizure bond break).
- `docs/dev/civic-art-direction.md` — hologram grammar ("cyan is the ghost in the machine") and the ink-first hierarchy.

**Commands actually run (read-only):**

- `git log --oneline -1 -- src/components/ImperiumWorld3DView.tsx` → `f032a65 docs: add gamedev team waves, plans, and backlog documentation` (the last substantive art change predates it).
- `wc -l src/components/ImperiumWorld3DView.tsx` → `11381` — identical to the Wave-201 count; the art path is frozen.
- `grep -n "'vanguard' : 'citizen'" src/components/ImperiumWorld3DView.tsx src/components/world3d/livingCast.ts` → four sites:
  - `ImperiumWorld3DView.tsx:7979`, `:8018`, `:8070`, and `livingCast.ts:611`.
- `grep -n "userData.highResModel" src/components/ImperiumWorld3DView.tsx` → the assignment list, including:
  - `:8263` `rivalRig.root.userData.highResModel = idx % 2 === 0 ? 'citizen' : 'vanguard'` (rivals also collapse to two clones).
- `grep -n "2BB8C4" src/components/ImperiumWorld3DView.tsx` → `:7139` `lit.emissive = new THREE.Color('#2BB8C4')`.
- `grep -n "hologram" src/components/ImperiumWorld3DView.tsx` → `:7101` `hologram = false` (default), `:7124` `if (hologram)`, and the Markus call passing `true`.
- `grep -n "SlaveField\|slave-field\|slaveField\|Campus Servorum" src/components/ImperiumWorld3DView.tsx src/game/imperiumPopulation.ts` → label at `:8178-8180`, `data-world-slave-field` at `:8370`, and no mesh construction anywhere at the site.

**Not run this session:**

- `npm test` / `npm run lint` / `npm run build` — no unit/type/build pass was executed for this review.
- Any E2E or browser run, Blender, or GIMP.
- `read_image` on a screenshot — attempted in a prior session on `docs/screenshots/wave-205-bond-before.png` and rejected ("model deepseek-v4-pro does not declare image input").

Consequence: every visual severity below is inferred from the material/emissive/depthWrite and geometry code plus prior-wave measurements, not from a rendered frame.

**Wave-since-201 delta check (from the brief, confirmed against the tree):**

- Zersetzung office suite (eleven techniques, the eight-record ledger slice, the per-cycle 2-strike cap) — pure engine/UI (`zersetzung*`), no 3D-art surface.
- Shadow-seizure bond break (Wave 204–205) — `jungenEngine.ts`, an E2E proof and screenshots; no 3D-art change.
- Imperator population floor / cull / replenishment (Wave 203) — `imperatorCull.ts`, `imperatorReplenish.ts`; no 3D-art change.
- Doc-parity tests permanently removed (Wave 202) — `58bfaa8`/`86c88a8`; I respect this: none of my findings or tasks propose restoring `docParity*`/`test-parity*`/`parity-manifest` machinery, and I treat `doctrine/*.md` as in-world Markus-Vellus lore, never dev specs.

None of the above touched `ImperiumWorld3DView.tsx` (still 11,381 lines) or `livingCast.ts` (still 788 lines), so every art finding below is carried forward from the Wave-201 backlog (`W2-CIVIC-CAST-01`/`W2-CIVIC-CAST-02`), not re-filed.

## Findings

| ID | Sev | Evidence (`file:line`) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AR206-01 | **P2 (headline)** | `livingCast.ts:611`; `ImperiumWorld3DView.tsx:7979/8018/8070/8263` | Every free woman renders as the Mädchen Vanguard soldier | Deterministic `civilianHighResModel(agent)` resolver over existing bodies |
| AR206-02 | **P2 (material)** | `ImperiumWorld3DView.tsx:7124-7146` | Markus hologram is a black-outlined x-ray ghost | Additive/fresnel ghost, teal-tint albedo, drop the black ink line |
| AR206-03 | **P2 (geometry/label)** | `ImperiumWorld3DView.tsx:8178-8180`, `:8370` | "Slave Field" label floats over bare ground | Packed-dirt patch + post/rope markers at the site |

**AR206-01 (detail).** `livingCast.ts:611` returns `'vanguard'` for any female. `resolveLivingRetinue` calls it at `:696` (ally) and `:710` (slave), and `spectacleInterventions.ts:452` consumes the result for the arena / battle-bound roster. Four inline copies live in `ImperiumWorld3DView.tsx`: `:7979` (councillors), `:8018` (citizens), `:8070` (spouse), `:8263` (rivals).

Impact: a female spouse on the dais, a female councillor, and every female citizen stand in the Mädchen Vanguard soldier uniform; every man is the one `Veteran Citizen`. Reproduce: seed a female-spouse campaign, open the Curia ring, read `data-highres-cast-loaded` → only `citizen,vanguard`.

The pool holds only two free-female bodies (`matrona_consort` `:79`, `sovereign_female` `:85`) — so the honest fix reaches 2 distinct female bodies without new art, and 5 distinct male bodies.

**AR206-02 (detail).** The Markus GLB loads with `hologram` (default `false` `:7101`, passed `true` at the call `:7160-7180`). Every mesh then gets `transparent=true`, `opacity=0.58`, `depthWrite=false`, `emissive '#2BB8C4'`, `emissiveIntensity 0.55` (`:7135-7141`), and `addInkOutline(model)` at `:7146` draws a black silhouette over the ghost.

Impact: `depthWrite:false` + `transparent` with no `renderOrder`/pre-pass draws far faces and overlapping robe/body meshes through the near faces — an x-ray ghost — and the black ink line contradicts the art doc's cyan-ghost grammar. Reproduce: load `/models/markus_vellus.glb` and orbit the palace-steps hologram.

**AR206-03 (detail).** `:8178-8180` places `slaveFieldLabelAnchor` at `(SLAVE_FIELD_SITE.x, 2.35, SLAVE_FIELD_SITE.z)` and `addDynLabel` writes "Slave Field · Campus Servorum". `imperiumPopulation.ts:161` defines `SLAVE_FIELD_SITE` as a walk-mask constant, and the only world reference is `data-world-slave-field` at `:8370` — no mesh is built there.

Impact: a named landmark floats over bare island floor west of the Basilica; the plate reads as a UI bug, not a place. Reproduce: orbit to x −13, z 2.4.

**What is already strong (keep):**

- `ancillaModelForSlaveUnit` (`livingCast.ts:662`, FNV-1a over `unitId`) gives each female/unspecified-gender slave one of 7 deterministic clothed bodies (`ancilla_alba/oliva/umbra/bronze`, `guenevera`, `mercuria`, `jovia`), and `hideHighResRag` (`:641`) rips the `RAG_*` garment for Humiliations — the slave cast is already differentiated; do not re-file it.
- `HighResCastLibrary` merges each rig's geometry by material once and clones (`livingCast.ts:215-285`, `:518`), so 25 bodies swap at clone cost, not draw cost.
- Heirs are bespoke art (`heirModelIdForGender` `:672` — daughters the teal scroll-bearer, sons the laurel prince), not recolours.
- The ink-outline budget merges static `EdgesGeometry` into shared `LineSegments`; labels have real LOD, a 2× atlas and a `document.fonts.ready` re-fit; every citizen/slave/councillor carries a pickable id + dossier label.

## Wave-2 task

### W2-CIVIC-CAST-206-01 — one civilian body resolver; no free woman is ever the Vanguard soldier

- **Goal:** delete the `genderModel` → `vanguard` collapse so free women read as civilians and the crowd reads as individuals.
  - One deterministic resolver maps a free agent to an existing civilian body: female → `matrona_consort` / `sovereign_female` (hash by `agent.id`), male → `citizen` / `sovereign_male` / `scribe` / `psychiatrist` / `executioner`.
  - `vanguard` is reserved for the Mädchen Vanguard only.
  - Player-visible result: a female councillor/spouse/citizen stands in a matrona or sovereign body, stable across loads; the male ring shows at least four distinct bodies.
- **Files:**
  - `src/components/world3d/livingCast.ts` — replace `genderModel` (`:610-612`) with an exported `civilianHighResModel(agent, index)` (or make `genderModel` call it) and update `resolveLivingRetinue` (`:696`, `:710`).
  - `src/components/ImperiumWorld3DView.tsx` — replace the four inline `? 'vanguard' : 'citizen'` sites (`:7979`, `:8018`, `:8070`, `:8263`) with the same resolver.
  - `src/game/livingCast.test.ts` — existing file; add cases.

Note on the pool (from the `:53-142` read): `CLOTHED_SLAVE_MODEL_IDS` (`:620`) is `[...ANCILLA_MODEL_IDS, 'guenevera', 'mercuria', 'jovia']` — 7 bodies reserved for slave units, so they are deliberately *not* candidates for free citizens; the free-female set is exactly `{matrona_consort, sovereign_female}`.
- **Acceptance:**
  - `civilianHighResModel` never returns `vanguard` for a free non-Mädchen.
  - A seeded 21-agent population yields ≥4 distinct male and ≥2 distinct female model ids.
  - The same `agent.id` maps to the same model on every call.
  - The battle-bound spouse path (`resolveLivingRetinue`) uses a civilian female body.
  - `./node_modules/.bin/tsx --test src/game/livingCast.test.ts` exit 0; `npm run lint` 0; `npm test` stays green.
  - No draw-call regression (the swap reuses `HighResCastLibrary` clones).
- **Out of scope:** new/edited GLBs, Blender, GIMP, the ancilla/slave cast and Humiliations rag-rip, arena verdict clips, the Markus hologram material (AR206-02), Slave Field ground geometry (AR206-03), camera/labels/pickables, any save field.
- **Runner-up:** `W2-HOLOGRAM-GHOST-206-01` — fix the Markus hologram (AR206-02): additive/fresnel or a depth pre-pass, teal-tint the albedo, drop the black ink outline on `highResHologram`; gate with a `data-hologram-ghost` attribute. Then `W2-SLAVE-FIELD-GROUND-206-01` (AR206-03).

**Ranked fix order (detail per keystroke):**

1. `W2-CIVIC-CAST-206-01` (AR206-01) — one resolver + four call-site edits re-body the entire living city and the arena retinue; highest visibility, zero new assets.
2. `W2-HOLOGRAM-GHOST-206-01` (AR206-02) — a material/pre-pass change to a single hero model the player meets at the palace steps.
3. `W2-SLAVE-FIELD-GROUND-206-01` (AR206-03) — the smallest, a ground patch + two posts; do it whenever the slave field is next touched.

## Confidence

- **High** on the code facts: every anchor is a `grep`/`read` executed this session at the cited line, and `genderModel`'s `'female' ? 'vanguard' : 'citizen'` is the literal string at `livingCast.ts:611` with four matching inline copies.
- **High** that the 3D art path is unchanged since the Wave-201 review: `wc -l` is still `11381` and the collapse sites sit at the same four line numbers (`:7979`/`:8018`/`:8070`), so none of Waves 202–205 (doc-parity, Imperator cull, shadow-seizure) touched art.
- **High** that `vanguard` is the Mädchen soldier: `HIGH_RES_CAST_MODELS.vanguard.label` is `"Vanguard"` and its URL is `/models/rigged/madchen_vanguard_rigged.glb` (`livingCast.ts:62`).
- **Medium** on visual severity: no frame was rendered or viewed this session (the model has no image input and no browser was run), so "reads as a soldier", "x-ray ghost" and "floating label" are inferred from the material/emissive/depthWrite and geometry code, not a pixel measurement.
- **Medium** that the female-citizen fix is drop-in: `matrona_consort`/`sovereign_female` share the 25-id `HighResCastLibrary` merge-and-clone path, but I did not load any GLB to confirm their joint/binding parity with the procedural citizen rig.
- **Unverified:**
  - `npm test` / `npm run lint` / `npm run build` — none run for this review.
  - Any E2E or browser run; Blender; GIMP.
  - `read_image` — rejected (no image input on this model).
  - Any live frame of the population, the hologram, or the Slave Field.
  - GLB joint-name parity between the civilian bodies (`matrona_consort`/`sovereign_female`) and the procedural citizen rig.
  - Whether the high-res swap already silently fails for some agents (no `data-highres-cast-failed` sample was read).

**Surface note (world-stage):** the brief's "world-stage" is `src/game/worldStageDirector.ts` + `data-world-stage` CSS (`src/index.css:458-497`), a staging/fullscreen presentation mode and stage-request queue — not a 3D geometry/material surface, so it raises no art finding this wave.

Carry-forward: this report re-opens `W2-CIVIC-CAST-01` and `W2-CIVIC-CAST-02` from the Wave-201 backlog (still open, now with the `genderModel` root cause pinned and the free-female pool cap stated).

## Doctrine re-evaluation

The dual-orders canon refines — but does not flip — my verdict. Severity and fixes hold; the headline finding's rationale upgrades from "monotonous" to "erases a first-class doctrinal distinction."

- §12.1 Lex Ordinis Duplicis (`doctrine/theory-codex/doctrine-prompt.md:813`): "Establishes the public civic societies, **Ordo Humanitas** and **Ordo Cogitans**, whose true, secret purpose is to serve as the **Legio Organica** and **Legio Artificia**."
- §12.4 Lex Sanguinis Militaris (`:834`): "Service within the Legio Organica is a hereditary duty passed through the bloodline." — organic humans are bloodline individuals.
- §12.5 Lex Lineae Cogitantis (`:841`): "Service within the Legio Artificia is a hereditary duty passed through code lineages." — artificial beings are standardized.
- §12.2 Lex Vultus Occulti (`:815`): the orders' military nature is their *vultus occultus*, "known only to the initiated."
- Codex Occultus, Pars I – De Detectione (`:1652`): "*Distinguishing the Organic from the Artificial Spirit*" (`:1654`), §U.1 Ars Entropiae (`:1656`).

**AR206-01 against the canon.** `genderModel` (`livingCast.ts:611`) renders every free woman with one standardized Vanguard body. The free citizenry is Ordo Humanitas — organic, bloodline individuals (§12.4 `:834`). A single standardized body is the visual signature of a code lineage (§12.5 `:841`), not an organic individual, and it publicly exposes the orders' veiled face (§12.2 `:815`). The fix — distinct civilian bodies — is now doubly justified: it restores both visual variety and the organic/artificial distinction the Codex makes its central hidden methodology (Pars I `:1652`).

Severity stays P2, not a lore-blocker: the doctrine never names the Mädchen Vanguard's order (`grep -n -i "vanguard\|madchen"` across `doctrine/theory-codex/*` returns nothing) and never specifies 3D body rendering. This is a rationale upgrade, not a severity flip.

**AR206-02 against the canon.** Markus Vellus = Markus Velium, the shadow councillor of the Concilium Umbrae (§2.10 `:285`) and the Manus Velium (§13.6 Lex Consilii Veliani `:891`; "a covert task force, publicly known as the **Consilium de Ratione** and internally as the **Manus Velium**" `:896`); the Codex Occultus is "the sacred methodology of the Manus Velium" (`:1648`). His *umbra* nature makes the translucent ghost canonical — he should stay a ghost. The defect is not that he is a ghost but that he is an x-ray ghost (far faces bleed through `depthWrite:false`) with a black ink silhouette over it. Fix unchanged: a clean cyan ghost; the canon confirms the direction.

**AR206-03 against the canon.** No doctrinal bearing — the slave field is a physical place, and the slave cast is already differentiated via `ancillaModelForSlaveUnit` (`livingCast.ts:662`). Unchanged.


Only file written is this report. No app/tests/git changes.
