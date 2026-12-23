# Wave 87 — Asset Forge (Blender · GIMP · Image-Gen) Brief

## Verdict

**Primary build — `W2-ECLIPSE-CATHEDRAL-01`: one Blender-authored "Eclipse Cathedral" in the empty centre gap of the skyline, textured by two generated plates that GIMP grades into albedo + emissive pairs.** A single 9.2 m-tall, 8.4 m-wide gothic-cyber nave with twin spires and a rose window at (0, −0.45, −32.0): ≤9,000 tris, 2 textured material slots, one new GLB. The 8 existing skyline towers, 44 pickables and every label stay exactly as measured.

Why this beats another facade sheet. 07 measured that six skyline boxes are 150,000 px of the 1157×705 canvas and that 80,558 (53.7 %) are near-black (`07-art-refiner.md:7`, `:35–36`). AR87-01 — a sheet on `skylineMat` — is the right cheap move, but it cannot change the silhouette: all eight are rectangular slabs under one shared 0x10121d material (`src/components/ImperiumWorld3DView.tsx:2196`). The centre gap is the only part of that 9.9 % of the frame where new geometry reads against the eclipse. This is one scripted GLB, so an implementation agent can use the already-proven headless path (`scripts/blender/civic_quarter.py`, `chancery_scribe.py`, manifest pattern) untouched. Each tool does what it is best at: the image model paints the façade, GIMP turns that paint into a shipped albedo + emissive pair, Blender supplies the depth and silhouette a sheet cannot.

Boundary: this is not a re-skin and it edits no tower material. If both skyline items are funded, land 07's W2-SKYLINE-01 first (about 20 lines, no GLB) and keep `eclipse_cathedral_wall.jpg` in the same prompt family so the two read as one city.

**Runner-up — `W2-AQUILA-VEXILLUM-01`** (below): four instanced vexillum standards at the bridge approach, generated aquila banner atlas + ~1.4k-tri GLB. Lower leverage because its screen share is a fraction of the centre gap's.

What the player sees: on first load of Imperium Overview the blank dome under the eclipse becomes a stepped, buttressed nave with two lit spires and a rose window — the only volumetric, textured building in the skyline. The change is confined to that ~11,600 px ROI; every pick target, label and control above the canvas is untouched. It also gives the city a real "gothic vertical" to point at when the camera walks the bridge.

It is deliberately small. One honest GLB with a manifest, a test, a loader attribute and a pixel gate is a pattern the next skyline building can copy; a 20-file city rebuild could not be verified in one wave.

## Evidence inspected

- Wave-87 peers: [07-art-refiner.md](07-art-refiner.md):7–36 (pixel measurements reused here), [06-art-director.md](06-art-director.md); `docs/gamedev-team/README.md` wave table and `LEARNINGS.md` tail (Wave-18 provider provenance; no new batch before the fit pass; Wave-84 headless-chamber light wedge).
- Direction and pipeline: [../../civic-art-direction.md](../../civic-art-direction.md) (palette, ink-outline law, budgets), [../../blender-mcp.md](../../blender-mcp.md), [../../atlantis-aether-eclipse.md](../../atlantis-aether-eclipse.md), [../../artwork-gallery.md](../../artwork-gallery.md), `.agents/skills/lex-blender-world-art/SKILL.md`.
- Models: `scripts/blender/` listing plus docstrings/export args of `civic_quarter.py`, `chancery_scribe.py`, `civic_characters.py`, `aether_flamen.py`, `atlantis_eclipse_preview.py`; `docs/blender/*.json` (10 manifests); all 29 `public/models/**/*.glb` parsed for triangles and embedded images.
- Wiring: `src/components/ImperiumWorld3DView.tsx` — skyline `:2194–2252`, eclipse `:2254`, texture loader `:1684–1718`, quarter clamp `:5425–5448`, Flamen loader `:5876–5934`, ink-budget ingest `:7666–7675`, dispose `:8304–8358`; `src/components/world3d/worldTextures.ts`, `worldTexturesWave18.ts`, `livingAtmosphere.ts`; `src/game/worldTexturePass.test.ts`, `worldTextures.test.ts`, `civicCharacterAssets.test.ts`, `aetherSanctuaryStory.test.ts`, `madchenYardStory.test.ts`; `tests/e2e/city-story-truth.mjs` (`EXPECTED_PICKABLES = 44`, `:28`) and `world-perf-budget.mjs`.
- Screenshots viewed: [world-war-footing-live.png](../../screenshots/world-war-footing-live.png), [living-atmosphere-immersive.png](../../screenshots/living-atmosphere-immersive.png), [civic-quarter-world-live.png](../../screenshots/civic-quarter-world-live.png), [palace-throne-live.png](../../screenshots/palace-throne-live.png), [texture-pass-asylum-live.png](../../screenshots/texture-pass-asylum-live.png); [atlantis-aether-eclipse.png](../../art/blender/atlantis-aether-eclipse.png) as the quality ceiling.
- Measured this brief (read-only Python over the working tree): manifest coverage (10/29 GLBs), triangle counts (max 23,716), embedded images, byte sizes, texture references, centre ROI baseline (below).

No `npm test`, build, E2E, Blender, GIMP or image generation was run for this brief.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AF-01 | P1 | `docs/blender/*.json` names 10 of 29 GLBs; 19 unpinned — incl. `aether_flamen.glb`, `chemist_magister_chemiae.glb`, `psychiatrist_medicus_mentis.glb`, `executioner_carnifex_imperii.glb`, `libitinarius_undertaker.glb`, `eugenicist_magister_generis.glb`, `madchen_vanguard.glb`, `heir_female.glb`, `heir_male.glb`, all 9 `public/models/rigged/*.glb` (Python scan) | No sha256/bytes/tri/bbox record → a bad re-export cannot be told from the pinned one; all six Wave-8 office/keeper GLBs lack a manifest pin | Manifest + test required for the new GLB below; backfilling the 19 is a separate wave |
| AF-02 | P1 | GLB sha/bytes are pinned only by `civicCharacterAssets.test.ts`, `chanceryScribeAsset.test.ts`, `magisterAsset.test.ts`, `nocturneTapsterAsset.test.ts`, `textureDecalAsset.test.ts`, `livingCast.test.ts`; the 19 unmanifested GLBs have no asset-level pin. `aetherSanctuaryStory.test.ts:402` is a source-string pin; `madchenYardStory.test.ts:210` is `existsSync` only; `heirModels.test.ts` never reads a `.glb` | New GLBs with no test can ship at any size/tri/material state; a load failure is only a console warning | New `src/game/eclipseCathedralAsset.test.ts` (below) parses the manifest and GLB JSON, not source strings |
| AF-03 | P2 | GLB triangle scan: `madchen_vanguard.glb` 23,716; `civic_quarter.glb` 22,112; `executioner_carnifex_imperii.glb` 21,468; `heir_female.glb` 18,324; `aether_flamen.glb` 17,096; 16 of 20 main GLBs exceed 15,000, against the skill's hero ≤10–15k | The budget is convention, not a gate; the skyline is viewed ~70 m away and needs far less | Pin the new asset to ≤9,000 tris in manifest and test; hero-budget audit later |
| AF-04 | P2 | `ImperiumWorld3DView.tsx:8304–8330` disposes geometry + `material.dispose()` only, and three.js does not free `material.map`/`emissiveMap`; only `basilica_rose_window.glb` maps are tracked (`:2398–2399`, disposed `:8333`). GLB scan: 7 other main GLBs carry 9 embedded images (aether_flamen 2, chemist 1, eugenicist 2, eugenics_shroud 1, executioner 1, libitinarius 1, psychiatrist 1) + 2 rigged copies | Each remount leaks those GPU textures — the new textured GLB would enlarge the leak | Push the new GLB's maps into a disposed array (or generalise the dispose traversal); the new test asserts the wiring exists |
| AF-05 | P2 | `worldTexturePass.test.ts:92` only asserts `buf.length > 50_000` (no max); 8 shipped top-level JPEGs are >1 MB (max `palace_porphyry.jpg` 1,293,447 B; `asylum_mindweb_mosaic.jpg` 1,275,238 B) | The next sheet can be arbitrarily large and still pass; decode cost is ~4 MB RGBA each | New test caps every new JPEG at 450,000 B; add an upper bound to the Wave-18 test separately |
| AF-06 | P2 (headline) | 6 skyline boxes = 150,000 px of the 1157×705 canvas, 80,558 near-black (53.7 %, mean luma 18.9); skyline share 9.9 % — `07-art-refiner.md:35–36`. One `skylineMat` 0x10121d at `:2196` shared by all 8 shells `:2211–2216` | Flat slabs at the centre of the most-read frame; a texture on 32 box faces keeps a box silhouette | This task: new geometry in the empty centre gap; leave 07's W2-SKYLINE-01 to the boxes |
| AF-07 | P2 | `:7529` replaces `asylumCourt.material` with `[rim, mosaicMat, rim]`; the material created anonymously at `:3431` is never disposed | One leaked material per world mount; a small but permanent leak in the texture pass | Dispose the replaced material in the callback or record it in a disposed list; the new loader keeps its own arrays |
| AF-08 | P2 | Return cleanup is a hand-kept list (`:8350–8358`); every loaded/fallback marker has to be added there | A missed marker leaves `data-…-loaded="1"` after remount → stale positive gate reading | Add both new markers to that list in the same edit |

Strengths to keep: the fog-free eclipse at `:2254–2287`, the `loadWorldTexture` loaded/fallback contract (`:1684–1718`), the `InkOutlineBudget` merge (`:7666–7674`, so adding outline to the new GLB costs no extra draw call after `renderOnceRef`), the Wave-18 asylum mindweb court, and the four Wave-18 texture fits.

## Wave-2 task

### Goal

`W2-ECLIPSE-CATHEDRAL-01` — add one fog-affected, textured gothic cathedral volume in the centre skyline gap so the default Imperium Overview no longer shows an empty dome between the two rear towers. Site `(0, −0.45, −32.0)` (far outside the `minZ = −24` walk bound), height 9.2 m, width 8.4 m, depth 4.6 m, front in local +Z. With the unchanged overview camera (`[2.5, 26, 36] → [2.4, 1.0, −4.2]`, FOV 44; `:439`, `:1580`) its top projects to canvas y≈69 (the eclipse rim bottoms at y≈64), its base to y≈184 and its width to ~108 px (x≈494–602). Nothing else in the frame changes.

Hard invariants: no new pickable (44 stays; `tests/e2e/city-story-truth.mjs:28`), no label, no new light, no change to camera, fog, eclipse or the 8 tower boxes.

### Files

- NEW `scripts/blender/eclipse_cathedral.py` — bpy generator (geometry, UVs, 2 materials, manifest write, GLB export).
- NEW `scripts/gimp/eclipse_cathedral_atlas.py` — GIMP 3 batch (grade → albedo/emissive → JPEGs).
- NEW `public/models/eclipse_cathedral.glb` — ≤9,000 tris, ≤500,000 B.
- NEW `public/textures/eclipse_cathedral_front.jpg` (768×1024, ≤450,000 B), `eclipse_cathedral_front_emissive.jpg` (768×1024, ≤250,000 B), `eclipse_cathedral_wall.jpg` (512×512, ≤260,000 B), `eclipse_cathedral_wall_emissive.jpg` (512×512, ≤120,000 B).
- NEW `docs/art/eclipse-cathedral/source_front.png`, `source_wall.png` (generated originals); `docs/visuals/eclipse_cathedral_preview.png`.
- NEW `docs/blender/eclipse_cathedral_manifest.json` — `generatorSha256`, `summary.{triangles,glbBytes,glbSha256,vertexCount,materialCount,bbox}`, texture shas, prompt/model, GIMP version + script sha, site, `pixelGate`, `rebuildCommand`, `honestLimits` (skyline-scale, front 3 faces detailed, no interior, no LOD).
- NEW `src/game/eclipseCathedralAsset.test.ts`.
- EDIT `src/components/ImperiumWorld3DView.tsx` — loader after `:2252` (before `:2254`); dispose array near `:8336`; markers in the cleanup list `:8350–8358`.
- EDIT `tests/e2e/city-story-truth.mjs` — assert `data-eclipse-cathedral-loaded === '1'` before the capture; keep `EXPECTED_PICKABLES = 44`.
- EDIT `docs/civic-art-direction.md` — one asset paragraph + rebuild command.

### Asset recipe — generate → GIMP → Blender → wire

**1. Generate (2 image calls, default provider/model; prompt + size only).** Write both into `docs/art/eclipse-cathedral/`.

- `source_front.png`, 1024×1024: *"Orthographic front elevation of a neo-Roman cyberpunk Gothic cathedral façade, full-bleed and symmetrical; ink-black basalt ashlar with deep relief, antique brass tracery, one great rose window above twin pointed-arch portals, columns of narrow lancets glowing honey-amber; ink woodcut linework, teal-black shadows, crimson pennants. Flat elevation, no perspective, no sky, no ground, no people, no lettering, no watermark, no border. The façade fills the whole image and touches all four edges."*
- `source_wall.png`, 512×512: *"Seamless horizontally tileable Gothic cathedral wall bay: ink-black basalt ashlar, two tall lancets glowing honey-amber, brass tracery ribs, one shallow buttress at each edge. Flat orthographic, no perspective, no sky, no ground, no text, no border. The bay repeats edge to edge."*
- Regenerate at most once per plate if the elevation has perspective, lettering or visible sky. Record provider, model, prompt and source sha256 in the manifest.

**2. GIMP (deterministic script; GIMP 3 CLI).** Invoke `scripts/gimp/eclipse_cathedral_atlas.py` with `gimp --no-interface --batch-interpreter python-fu-eval -b "exec(open('scripts/gimp/eclipse_cathedral_atlas.py').read())" --quit` (confirm the 3.x spelling with `gimp --help` first; the GUI equivalent is acceptable if the batch interpreter differs).

1. Load plate → flatten → scale front to 768×1024 and wall to 512×512 (Lanczos) → crop 8 px from every edge to drop generated borders.
2. Grade: Levels input 8 → 250, gamma 1.0; colour-balance shadows 5 % toward `#10121d`, highlights 2 % toward `#ffcf78`; 8-bit sRGB.
3. Export albedo `eclipse_cathedral_front.jpg` / `eclipse_cathedral_wall.jpg`, JPEG quality 82, 4:4:4; check bytes against the caps above.
4. Emissive: duplicate the graded layer → Desaturate (luma) → Levels 150 → 255 so only lit glass survives → colourise `#ffcf78` (front) / `#ffb04a` (wall) → 1 px Gaussian → export `*_emissive.jpg` at the same dimensions, quality 80.
5. Assert with PIL: front 768×1024, ≤450,000 B; emissive mean luma ≤30 % of albedo and max ≥200; write all four sha256 + byte sizes into the manifest.

**3. Blender (one deterministic script, one run, no randomness).** Run through the proven job path: `blender_run(action="submit", kind="headless", script_file="scripts/blender/eclipse_cathedral.py", preload="workflow.audit", workdir="<repo>", outdir="artifacts/blender-cathedral")`; never use the user's GUI. Author in Blender metres, Z up, front on −Y (the house convention in `civic_quarter.py`'s docstring); `export_yup=True` then puts the front on three.js +Z.

- Parts, all flat-shaded, no subsurf/bevel/modifiers left on: plinth 8.4×4.6×0.6; nave 4.6×3.2×5.6 with a gable prism; two west towers 1.5×1.5×7.4 capped by 4-sided spires to 9.2; central flèche; six flying-buttress struts; rose disc r=0.8 at z≈5.0; 14 lancet quads; six pinnacles. Target 4,500–7,000 tris, hard cap 9,000.
- UVs: front block maps 0–1 to `EclipseFront` (`front.jpg` + `front_emissive.jpg`); every side/tower face uses `EclipseWall` (`wall.jpg` + `wall_emissive.jpg`, RepeatWrapping, one tile per ~2 m). Names contain `Eclipse` so the loader can clamp; emission strength 1.6, roughness 0.72, metalness 0.18, single-sided.
- Export `bpy.ops.export_scene.gltf(...)` mirroring `chancery_scribe.py:1943–1958` but with `export_texcoords=True`, `export_materials='EXPORT'`, `export_yup=True`, `use_selection=True`, `export_apply=True`, `export_cameras=False`, `export_lights=False`, `export_animations=False`.
- Manifest from the exported GLB JSON: triangles, glbBytes, glbSha256, bbox, materialCount 2, image count; assert 0 cameras, 0 animations.
- Preview via the repo's existing preview path → `docs/visuals/eclipse_cathedral_preview.png`.

**4. Wire (exact seam).** After the tower `forEach` closes at `ImperiumWorld3DView.tsx:2252`, before the eclipse `:2254`:

```ts
let eclipseCathedralDisposed = false;
const eclipseCathedralTextures: THREE.Texture[] = [];
new GLTFLoader().load('/models/eclipse_cathedral.glb', (gltf) => {
  if (eclipseCathedralDisposed) return;
  const root = gltf.scene;
  root.name = 'eclipse_cathedral_glb';
  root.position.set(0, -0.45, -32.0);
  root.traverse(/* envMapIntensity 0.85; clamp emissiveIntensity when name includes 'Eclipse' to <=2.0;
                   collect material.map + emissiveMap into eclipseCathedralTextures */);
  addInkOutline(root);
  scene.add(root);
  containerRef.current?.setAttribute('data-eclipse-cathedral-loaded', '1');
  renderOnceRef.current?.();   // also feeds the ink budget (:7666-7675)
}, undefined, () => {
  containerRef.current?.setAttribute('data-eclipse-cathedral-fallback', '1');
  console.warn('Eclipse Cathedral GLB missing; the existing skyline holds.');
});
```

- In the return cleanup: set `eclipseCathedralDisposed = true`, dispose every `eclipseCathedralTextures` entry and `length = 0`, and add both markers to the manual removal list at `:8350–8358`.
- Do not add to `staticPickables`, add no label, no shadow, no light. On error the fallback is today's scene; no other path changes.

### Acceptance with testable commands

1. `npm run lint` — clean.
2. `./node_modules/.bin/tsx --test src/game/eclipseCathedralAsset.test.ts` — new test asserts: all five files exist; manifest sha256 matches the GLB + 4 JPEGs; GLB JSON has 1 scene, ≤9,000 triangles, 2 materials, 0 cameras, 0 animations, ≤4 images; bbox 8.4×9.2±0.15 m; each JPEG is real (FF D8), correct dimensions, bytes ≤ cap; manifest carries prompt/model/GIMP version/rebuild/GIMP sha.
3. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/city-story-truth.mjs` — still passes with `EXPECTED_PICKABLES = 44`, now also asserting `data-eclipse-cathedral-loaded="1"` before the capture.
4. **Centre-gap pixel gate** on the fresh `docs/screenshots/world-war-footing-live.png`, ROI canvas x 494–602, y 69–184 (= full-page 760,552–860,668; 11,600 px). Baseline measured this brief: mean luma 28.0, 65 % below luma 20, 232 px >120. After: mean luma ≥33, dark share ≤55 %, px >120 ≥600; changed-pixel diff vs. the committed before-shot ≥2,500 px at |Δluma| ≥30. Record the numbers in `pixelGate`.
5. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs` — run once on untouched HEAD, then after: draw calls ≤base+4, textures ≤base+4, triangles ≤base+9,000. Software-WebGL run must show no error; `-fallback` appears only when the GLB is absent.
6. `sha256sum public/models/eclipse_cathedral.glb` equals `summary.glbSha256`; `wc -c public/textures/eclipse_cathedral_*.jpg` matches the caps.

Never lower a threshold after seeing the capture; if the gate fails, raise emission or recalibrate the GIMP grade.

### Risks and mitigations

- Fog wash: at 72 m transmittance is 0.42, so the dark grade may read flatter than the GIMP preview. First remedy is emission (cap 2.0) or the grade — never the threshold.
- Bad generation (perspective, lettering): regenerate once per plate; if still wrong, ship a stone-only wall grade and let the Blender rose window carry the detail.
- Budget/time: two materials mean two draws and the ink outline is merged by budget. If the measured delta exceeds +4 draws, drop to one wall material and a front-only UV quad before cutting geometry.
- Coordinate error: author front on −Y; if the first capture shows the back, rotate yaw 180° at the site constant — do not move the site.

### Out of scope

- Re-texturing the 8 tower boxes (07's W2-SKYLINE-01), any `skylineMat`/`roofTileMat` change, the quarter / arena / domus shells.
- New lights, pickables, labels (44 must hold), walk-mask or camera/FOV changes, post-processing, a new sky, eclipse or sky-dome.
- Character faces or `DomusCeremony3D` (06's seat), skeletons/animation or LODs for this prop, normal maps.
- Backfilling the 19 manifests, texture byte-cap cleanup, any `src/assets/images` plate (97-plate test), or wider `DOCUMENTATION.md` edits.

### Runner-up

`W2-AQUILA-VEXILLUM-01` — at the north bridge approach: one Blender-built vexillum (brass pole 2.6 m, draco finial, 0.9×1.6 banner quad, ~1,400 tris) plus a generated 768×1024 aquila banner atlas graded in GIMP (albedo only, two-sided). Clone to four anchors just inside the bridge deck edge: `stoneBridge` is 2.8 wide × 6.2 long at (0, −0.1, −11.2) (`:1832–1833`), deck top y = 0.075; use (±1.15, 0.08, −9.2) and (±1.15, 0.08, −13.2). Same `GLTFLoader` pattern, `data-aquila-vexillum-loaded`, one manifest + test. Cheaper than the cathedral but affects only foreground columns and risks occluding path clicks; do it only after the cathedral is verified.

## Confidence

High: AF-01 to AF-05 and AF-07/08 come from direct file reads and read-only Python parses of the working tree (recorded in Findings). The site projection uses the existing camera constants and is arithmetic, not a capture.

`Unverified:`

- Image generation was not called. The default Google model may not return orthographic, lettering-free plates on the first try; the recipe allows one retry per plate.
- GIMP 3's `--batch-interpreter python-fu-eval` spelling and the PDB procedure names (`file-jpeg-export`, levels) were not executed; confirm with `gimp --help` or use the GUI equivalents.
- Blender was not run; `export_texcoords=True` and the emissive round-trip are assumed from the exporter options, not proven on this 5.x build.
- The projected extents (canvas x 494–602, y 69–184) are computed; if the first capture differs, move the site, not the gate thresholds.
- The pixel-gate numbers (mean ≥33, bright ≥600, 2,500 changed px) are set from the committed baseline screenshot and are unvalidated against a built asset.
- Draw-call / texture / triangle deltas were not measured (no E2E run); +4 / +4 / +9,000 are the contract to measure.
- Fog leaves ~42 % transmittance at this distance (`exp(−0.012×72)`), so the grade's legibility under fog is unmeasured; if it is too dark, increase emission, not the threshold.

Only file written is this report. No app/tests/git changes.
