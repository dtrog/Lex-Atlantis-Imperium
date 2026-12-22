# Wave 8 — Executioner: Carnifex Imperii (W8-D3)

**Seat:** `executioner-glb` · Task `task-44` · built 2026-12-22 · Blender 5.3.1 (headless `blender_run`, DSH dsh-blender-plugin 3.1.0-alpha.2)

## Verdict

**PASS.** The Executioner — **Carnifex Imperii** — is delivered as a new static **237-object / 21,468-triangle** character GLB, **2.060 m to the helmet crown / 2.134 m overall with the axe poll spike**, **17 materials**, **680,584 bytes**, with **one 512×512 eagle-bronze texture embedded**. `workflow.audit` mesh and scene audits are **pass / clean=True** (all defect counters 0), the Khronos glTF Validator reports **0 errors / 0 warnings / 0 infos / 0 hints**, the GLB parses independently and imports round-trip with the same counts. The 1200×1200 preview was viewed with `read_image` and the figure was iterated four times (drafts v1–v4 + final). No rig, animation, camera or light is in the GLB.

The figure is the largest of the office characters: four-tiered pauldrons, a barrel-segment steel cuirass over the plate's black harness, a lamellar waist skirt with 13 leather pteruges, a floor-length oxblood cloak with a brass clasp, a brass face-mask (heavy brow, recessed dark eye sockets, nasal ridge, moustache, mouth-slit, jaw plates and a pointed bronze beard over the gorget), and a tall crescent-bladed bearded axe with an oxblood-wrapped haft carried diagonally across the body.

## Files

| File | Detail |
| :--- | :--- |
| `scripts/blender/executioner_carnifex_imperii.py` | Deterministic generator (2,152 lines · 93,595 B · sha256 `62940a7f2538089829d5ea2655203165352dcc5ce6ad199f17b3df18e9d28535`). No randomness, no clock. |
| `public/models/executioner_carnifex_imperii.glb` | Runtime character. **680,584 B** · sha256 `19810d2f5441fc28552ac8db05758ac2504e35d29bab43139ca5be03e0ff47c9`. |
| `docs/visuals/character_executioner_preview.png` | 1200×1200 RGB PNG (1,567,811 B · sha256 `bf22f61fa76059777a1c00c73ae8f630a77413373e3f82b3f38ad9f9bc725cca`). One 64-sample EEVEE studio frame, Fog Glow in compositor. |
| `scripts/blender/textures/char_executioner_eagle_512.jpg` | 512×512 RGB JPEG (64,467 B · sha256 `961d61d02d5e867d6ec0d006a4b31b69fc488cce71c6b618d5189aefd5dd700a`) — crop of `public/textures/gilded_bronze.jpg` (150, 140, 264, 264), also embedded in the GLB. |
| `docs/gamedev-team/wave-8/07-executioner-glb.md` | This report. |

No other source, world-view, test, guide or GLB was edited; the only other writes were transient job logs/artifacts under `artifacts/executioner-draft/`, `artifacts/executioner-draft-job/`, `artifacts/executioner-final-job/` and `/tmp`.

## Final stats (read back from the written GLB)

| Metric | Value | Target | Verdict |
| :--- | :--- | :--- | :---: |
| Objects / mesh nodes / meshes | **237 / 237 / 237** (all named `GEO-EX-CNF-*`) | ≤ ~420 | pass |
| Triangles (GLB index accessors) | **21,468** | ≤ ~22k | pass (97.6%) |
| Vertices (authored / GLB split) | 11,136 / 15,652 | — | — |
| Materials | **17** | ≤ 25 | pass |
| Height | **2.134 m overall incl. axe poll spike** · **2.0604 m to the helmet crown** (glTF Y-up; soles exactly on Y = 0) | 2.05–2.15 m | pass (both) |
| Bounds (glTF, Y-up) | min [-0.7816, 0.0, -0.5686] · max [0.6556, 2.134, 0.319] | — | — |
| Footprint incl. axe | 1.4372 m wide × 2.134 m tall × 0.8876 m deep | — | — |
| GLB bytes | **680,584** (JSON chunk 179,232 + BIN chunk 501,324 + 12 header + 16 padding) | ≤ ~850 KB | pass (80.1%) |
| Textures / images | **1 × 512² JPEG**, embedded in a bufferView (64,467 B) | optional — done | yes |
| Extensions | `extensionsUsed: []`, `extensionsRequired: []` | — | — |
| Nodes / root nodes | 237 nodes, 237 scene roots, every node carries scale 0.99729 | — | — |
| Accessors / bufferViews | 544 / 545 | — | — |
| Animations / skins / cameras | 0 / 0 / 0 | static display | — |

Geometry is authored at a raw 2.1398 m and normalised by `k = 0.997289` to **2.134 m overall** (`NORM_HEIGHT = 2.134`); the scale rides each node. The top vertex is the **axe poll spike** at 2.134 m (`GEO-EX-CNF-axe-poll-spike`); excluding the 24 `GEO-EX-CNF-axe-*` nodes the tallest point is the **helmet dome at 2.0604 m** — so the figure itself and the overall bounding box both sit inside the 2.05–2.15 m band. The lowest vertices are the sabaton soles at Z = 0.

**Parts by region (GLB tris):** legs/feet 46 objs · 4,264 tris; arms + pauldrons 56 · 4,120; torso/gorget/medallion 22 · 3,918; skirt/belt 54 · 3,586; cloak/clasp 13 · 2,350; head/mask 22 · 1,678; axe 24 · 1,552.

**Materials (17, all `MAT-EX-CNF-*`):** `SteelBlack`, `SteelPolished`, `SteelDull`, `SteelEdge`, `BrassMask`, `BrassBright`, `BrassDark`, `BrassPatina`, `EagleBronze` (textured), `EyeSocket`, `OxbloodCloth`, `OxbloodDeep`, `OxbloodHaftWrap`, `HaftCordDark`, `LeatherBlack`, `UmberLeather`, `MailCharcoal`. No emissive, no alpha, no transmission — Principled BSDF base colour / metallic / roughness only (plus the one base-colour image).

## Design — from the plate to the figure

Source plate: `src/assets/images/office_executioner_carnifex_imperii.jpg` (arena scene, 1376×768): a huge executioner in black steel plate and leather pteruges, oxblood cloak and sash, brass mask, big bearded axe across his chest, axe bit to his upper right. Read with `read_image` before building; the old manifest conventions and the sibling character scripts (chancery_scribe, nocturne_tapster, aether_flamen, eugenicist) were used for naming, audit and preview idioms.

- **Silhouette (hero read):** 2.0604 m to the helmet crown (2.134 m with the axe spike), ~1.134 m pauldron span (x = −0.567 … +0.567), deep barrel chest, wide studded belt, flared lamellar skirt, column-legs planted slightly apart, floor-length cloak; the crescent axe head sits up at the character's right shoulder, so the overall bounds grow to 1.437 m wide. Broad-shouldered and heavy — clearly the biggest office figure (sibling heights 1.80–1.94 m).
- **Head / brass stern mask:** black steel helmet bowl + brass circlet with side bosses over the brow; brass face plate on a dark steel skull wrapping to the nape, with **heavy smooth brow ridges, recessed dark almond eye sockets, projecting nasal ridge and nose base, cheekbone domes, a drooping moustache, a dark mouth-slit, two jaw plates, and a pointed patina-bronze beard built from a 6-ring loft plus three smooth strands** that hangs forward over the gorget. A studded brass gorget ring with two rail bands and front rivets sits under the mask; a steel neck column closes the gap.
- **Cuirass:** large domed steel plastron (lathe shell), three overlapping abdominal lames stepping in towards the waist, back plate, two pectoral bosses, sternum ridge, a gold-piped collar band, and a **round sternum medallion with the embedded eagle-and-laurel relief set in a bright brass ring with four rivets** — the one textured surface in the GLB.
- **Pauldrons / arms:** four overlapping steel tiers per shoulder on a steel core, bright brass top trims and rim rivets; rerebrace, elbow couter disc, vambrace with central ridge and two bright rings, flared wrist, charcoal mail upper sleeve, and articulated gauntlets (hand back, knuckle band, four fingers + thumb) closed around the haft at two heights. An oxblood **sash** runs from the right collarbone across the chest to the left hip under a brass clasp (two discs, three chain links, pin). A folded oxblood **shoulder drape** lies over the left pauldron.
- **Belt / lamellar skirt:** wide black leather belt with twin brass rails and studs, a square plate, a round bright buckle and boss; below it a pointed under-skirt, **two lamellar tiers** (16 short rectangular plates with rivets and brass-piped lower edges, backed by darker lamellar bands), side/back tassets, and **13 leather pteruges** in a front fan — alternating lengths, brass studs and brass-capped tips, each hanging 5–10° outward.
- **Legs:** cuisse, poleyn (knee disc with brass rim + stud), greave with a raised shin ridge and a top rim, leather thigh straps, sabatons with toe cap, instep bands and a beveled sole. Stance: boots a little apart, toes turned out ~6°.
- **Cloak:** a deep oxblood floor-length cloak built from two side panels that flare from the shoulders into a wide curved hem, a gathered back panel, a tall stand collar behind the head and the shoulder drape; shades from `OxbloodCloth` to `OxbloodDeep`; the hem sits ~0.04 m above the ground. Clasp chain and pin on the right collarbone.
- **Axe:** total length ≈1.74 m, haft Ø 0.076 m with a **helical oxblood cord wrap**, three ferrule rings and a brass pommel cap with butt spike; **tall crescent bearded bit** (steel blade body, raised cheek plate, brighter `SteelEdge` band following the crescent, two gilded inlay lozenges each face), socket with langets, two bright bands, a crown spike and a small poll spike; an oxblood lanyard knot and 13-segment ribbon hang from the socket. It runs diagonally from the left hip past the chest to the upper right, the blade head beside the right pauldron — the pose of the plate.
- **Studio (preview):** 1200×1200, camera direction `(-0.40, -1.0, 0.215)` relative to the look point, 62 mm lens, AgX Medium High Contrast, 64 EEVEE samples (ray-tracing), warm key at lower-left, cool fill, rim lights, a dedicated face key and axe key, amber backdrop glow; Fog Glow threshold 0.9 / size 7.0 / strength 0.20 in the compositor. The framing solver places all vertices inside the frame (`worst_ndc = 0.9567`, `behind = 0`). Seven PNG metadata text chunks were stripped after render.

## Texture embedding — YES

| glTF image | source crop | 512² JPEG | used by | TEXCOORD_0 |
| :--- | :--- | :---: | :--- | :---: |
| `char_executioner_eagle_512` | `public/textures/gilded_bronze.jpg` (150, 140, 264, 264) — one whole eagle/laurel/fasces panel | 64,467 B | `MAT-EX-CNF-EagleBronze` → `GEO-EX-CNF-sternum-medallion` | yes (only mesh) |

- Crop → 512×512, saved as `scripts/blender/textures/char_executioner_eagle_512.jpg` (JPEG q80) inside Blender, then packed into the material and exported.
- `inspect_texture_embedding` on the written GLB: `allImagesEmbedded: true`; 1 image (`image/jpeg`, `bufferView` present, no `uri`); 1 texture; 1 sampler; 1 textured material; **exactly one mesh carries `TEXCOORD_0`**, the other 236 meshes pay no texcoord bytes.
- UVs on the medallion are a planar XZ projection covering the round face so the border is hidden under the brass ring: the eagle, wreath and fasces read whole.
- Export flags: `export_texcoords=True`, `export_image_format="AUTO"`, `export_jpeg_quality=80`, with `export_extras=True`, `export_apply=True`, `export_yup=True`, `use_selection=True` (studio objects excluded).
- No normal / roughness / ORM maps — base colour only; all other surfaces are procedural Principled factors.

## Audit & validation — actual results

Final build job: **`job-e4d6a006-8ea9-4cb4-ae4f-9a672c394793`** (headless, 22.38 s harness / 20.4 s script; logs in `artifacts/executioner-final-job/dsh_headless_2026-12-22T01-45-18-277Z_job-e4d6a006-8ea9-4cb4-ae4f-9a672c394793.stdout.log`). Tool: `blender_run(action='submit', kind='headless', script_file='scripts/blender/executioner_carnifex_imperii.py', preload='workflow.audit', outdir='artifacts/executioner-final-job', workdir='<repo>')` — no env flags (final mode).

**`workflow.audit` mesh (character only, `self_intersect=true`) — `pass`, `clean=True`:**
237 objects · 21,468 tris · boundary_edges 0 · nonmanifold_edges 0 · degenerate_faces 0 · loose_verts 0 · self_intersections 0 · normals_inverted 0 · out_of_bounds 0 · empty_objects 0 · loose_edges 0 · normals_unknown 0 · normals_checked 237 · normals_multi_shell 0 · analysis_incomplete 0.

**`workflow.audit` scene (character + studio cyclorama, `summary_only=true`) — `pass`, `clean=True`:**
238 objects · 21,664 tris · the same zero counters · normals_checked 238.

**GLB checks on the written file (after the `asset.extras.executionerCarnifex` manifest was injected):**
- `validate_glb_structure`: `ok: true`, problems `[]` — glbBytes 680,584, JSON chunk 179,232 B, BIN chunk 501,324 B, 237 nodes, 237 meshes, 17 materials, 1 image, 1 texture, `extensionsUsed: []`.
- Independent Python re-parse (`struct` + `json`): magic `glTF`, version 2, declared length 680,584 = file size, chunks JSON/BIN as above; 544 accessors, 545 bufferViews; 237 scene roots; 0 animations / skins / cameras; one image with `bufferView` 539 and no `uri`; node/accessor triangle sum = 21,468; every node has scale 0.99729; world bounds recomputed from POSITION data = min [-0.7816, 0.0, -0.5686] max [0.6556, 2.134, 0.319]; highest vertex `GEO-EX-CNF-axe-poll-spike` at Y 2.13398, highest non-axe vertex `GEO-EX-CNF-helmet-dome` at Y 2.06040.
- **Khronos glTF Validator 2.0.0-dev.3.10** (npm `gltf-validator`, run from the existing `/tmp/gltfval` scratch install; not a repo dependency): `numErrors 0, numWarnings 0, numInfos 0, numHints 0, messages []`.
- **Round-trip import** of the written GLB into a fresh Blender scene: `ok: true`, 237 objects, 237 meshes, 21,468 tris, 17 materials, images `["char_executioner_eagle_512"]`.
- Camera framing gate: `dist=4.149`, `worst_ndc=0.9567`, `behind=0`, camera (-1.565, -3.659, 1.869), look (-0.054, 0.119, 1.057); `CONSTRAINT_PROBLEMS []` (tris 21,468 ≤ 22,500; objects 237 ≤ 420; materials 17 ≤ 25; bbox height 2.134 and figure crown 2.0604 both in 2.05–2.15; GLB 680,584 ≤ 850,000; preview 1,567,811 ≤ 1.8 MB; texture embedded; structure valid).
- Preview read back from disk: PNG 1200×1200 RGB, 1,567,811 B, sha256 `bf22f61f…`.
- `asset.extras.executionerCarnifex` carries asset id/title/wave/task, heightM, object/vertex/triangle/material counts, source art path, embedded texture path/source/crop/size, origin/facing strings and the rebuild invocation.

Audit scope note (same convention as `chancery_scribe`, `nocturne_tapster`, `aether_flamen`): checks are per closed shell; rigid parts are separate closed objects that overlap at joints by design. No inter-object interference test is claimed.

## Preview review & iterations

Draft renders were made at 800×800 / 24 samples into `artifacts/executioner-draft/` and reviewed with `read_image` plus head/axe/skirt crops; the final was rendered at 1200×1200 / 64 samples and reviewed full-size.

| Step | Job / file | What changed and why |
| :--- | :--- | :--- |
| v1 | `job-efec9275…` · `v1.png/.glb` | 237 objs, 21,532 tris, 693,800 B. Audit **fail**: 36 degenerate faces from oversized bevels on three boxes only 0.030 m thin (`buckle-plate`, `hand-back-L/R`). Visually: pteruges merged into a tan slab; mask features too small and over-lit; axe edge band a hairline; kinked lanyard; oxblood too bright; 21,532 tris was also close to budget. |
| v2 | `job-43e9e8d0…` · `v2.png/.glb` | Bevels 0.020→0.008 on those boxes; umber leather darkened and pteruges 0.060→0.047 m wide with real gaps, alternate lengths, radius +0.016; blade edge band inset ~0.05 m and thickened 0.038→0.046, `SteelEdge` brightened; lanyard rebuilt from 13 smooth samples; eye sockets, brow, moustache, jaw plates and nasal ridge enlarged/forward; key 430→390, face key 38→22, axe key 40→30; oxblood 0.165→0.135. **Audit pass**, 21,396 tris, 684,812 B. |
| v3 / v3b | `job-97f48d53…`, `job-bbaad41f…` | Face features switched from flat to smooth shading (leaf smooth=True), brow/nose slightly thinner, cheekbone domes pulled in. v3b = alternate front-left camera (`EXEC_CAM="0.62,-1.0,0.18"`): confirms the far side, pauldrons, cloak and belt read from the other side too (the blade only blows out there because of the axe key's angle; not the final camera). |
| v4 | `job-b8b75e6e…` · `v4.png/.glb` | The bronze beard was hidden inside the gorget; moved the loft forward (front now at y ≈ −0.147 at z 1.755) and its strands with it, so the pointed beard hangs over the gorget under the mask as in the plate. Head crop confirmed before the final. |
| final-a | `job-71196632…` | 1200² / 64 spp, medallion UV + embedded eagle texture, embedded `asset.extras`, audit, round-trip, framing gate — 21,468 tris, 680,580 B. Review of the numbers showed the 2.10 m bbox was actually set by the **axe poll spike**, leaving the figure crown at 2.028 m (below the 2.05 m floor). |
| **final** | `job-e4d6a006…` · **delivered files** | Height recentred: `NORM_HEIGHT` 2.10→2.134 → figure crown **2.0604 m**, overall bbox **2.134 m** (both inside 2.05–2.15 m); `figureCrownM` added to `EXEC_STATS`, the embedded manifest and the constraint gate (crown must also sit in 2.05–2.15). Rebuilt, re-audited, re-validated: 21,468 tris, **680,584 B**, 1200² preview 1,567,811 B. Rendered and re-read. |

**Read of the final 1200×1200 preview:** silhouette is unmistakably a huge armoured executioner — four-tiered pauldrons, big round eagle medallion, oxblood sash and cloak, layered lamellar waist, crescent axe blade and spike above the right shoulder; the brass mask reads as a stern long face with dark eye sockets and a projecting beard; the silver edge band now follows the blade's arc and separates it from the dark cheek plate; the pteruges show individual strips, studs and brass tips. Harsh white highlights on the mask and the axe edge are intentional brass/steel speculars; the mask is legible at full size.

## What is strong (keep)

- The plate's key read: black steel + oxblood + brass, huge pauldrons, lamellar skirt with leather pteruges, brass stern mask, tall crescent axe held across the body — all present and labelled in the node names.
- The one embedded texture is used where it means the most (the eagle roundel) and costs 64 KB and one texcoord-bearing mesh.
- Numbers are inside every budget: 237/420 objects, 21,468/22k tris, 17/25 materials, 680,584/850,000 B, 2.0604 m to the crown / 2.134 m overall.
- Deterministic, fixed constants only; full rebuild (build + audit + 1200² render + roundtrip) takes ~31 s.

## Integration notes

- **Height / root / facing:** **2.134 m overall; 2.0604 m to the helmet crown** (the difference is the axe poll spike); origin at the ground plane, centred between the boots (glTF **Y = 0** at the soles); **faces glTF +Z** (Blender −Y); character-left is **+X**. Scale 1.0 at the root — all authored geometry is already normalised (nodes carry scale 0.99729 from metres-as-authored). Bounding box (glTF Y-up): min [-0.7816, 0.0, -0.5686] · max [0.6556, 2.134, 0.319].
- **Load:** standard `GLTFLoader` from `three/examples/jsm/loaders/GLTFLoader.js` (dynamic import, as siblings). `gltf.scene` has **237 flat root mesh nodes** (no group node) — same convention as `chancery_scribe` (358 nodes / 21 mats) and `aether_flamen` (222 / 18); add it at position (0,0,0) and assign `userData.entityId` by traversal. The asset-level manifest is at `gltf.parser.json.asset.extras.executionerCarnifex` (source plate, texture crop, origin/facing, rebuild hint).
- **Slot fit:** with the axe the model spans 1.437 m wide × 0.888 m deep, so leave ~1.5 m of lateral clearance and aim any hero camera at ~1.05–1.45 m height; without the axe the body is ~1.13 m across the pauldrons. Turn `rotation.y` toward the viewer as the other office figures do (facing +Z by default).
- **Animatable parts:** **none authored** — no armature, no skin, no animation clips (0 skins / 0 animations in the GLB). Everything is static rigid shells. If a later animation pass wants a moving axe or saluting arm, the logical node sets are already separated by name: `GEO-EX-CNF-axe-*` (24 nodes, pivot at the butt ≈ (+0.40, 0.96, 0.24) in glTF space), `GEO-EX-CNF-L-*` / `R-*` (51 each: arm chain + leg chain), `GEO-EX-CNF-helmet/face/eye-*/brow-*/…` (22 head nodes). Wrap the desired set in a `THREE.Group` at the joint pivot before rotating — do not rotate individual nodes around their own origins.
- **Materials:** 17 `MeshStandardMaterial`s from Principled BSDF; `MAT-EX-CNF-EagleBronze` is the only textured material (one 512² JPEG, `map` only). No emissive/alpha/transmission, no KHR extensions used. `envMapIntensity ≈ 0.9` is a safe shared tweak if the scene env map is hot.
- **Draw calls / outline:** 237 separate mesh nodes + 17 materials (same convention as siblings). `addInkOutline(model)` works per mesh but adds outline work; if the W8-C outline/LOD module merges or instances nodes, re-run the Khronos validator / audit afterwards.
- **Files not touched:** `ImperiumWorld3DView.tsx`, tests, guides, `DOCUMENTATION.md`, sibling GLBs, `src/assets/images` (still exactly 97 plates), the source texture sheets in `public/textures/`.

## Rebuild

```
blender_run(action='submit', kind='headless',
            script_file='scripts/blender/executioner_carnifex_imperii.py',
            preload='workflow.audit', workdir='<repo>',
            outdir='artifacts/executioner-final-job')
# review only: env EXEC_DRAFT=1 (+ EXEC_LABEL=vN) → 800 px / 24 spp into artifacts/executioner-draft/
# alternate angle only: env EXEC_CAM='x,y,z'   (default -0.40,-1.0,0.215)
```

The script prints `TEXTURE_CROP`, `EXEC_STATS`, `GROUPS`, `MATERIALS`, `AUDIT_MESH_STATE` / `AUDIT_MESH_TOTALS`, `AUDIT_SCENE_STATE`, `TEXTURE_EMBED`, `GLB_VALID`, `EXPORTED`, `CAMERA_FIT`, `RENDERED`, `CONSTRAINT_PROBLEMS`, `SUMMARY`, `ROUNDTRIP` and `DONE_SECONDS`. It expects `workflow.audit` preloaded (K.api("workflow.audit")); without it the audits are skipped and the constraint gate warns. It writes the GLB, the preview, the 512 px texture JPEG and an embedded `asset.extras` manifest; the summary JSON it printed for this build is in `artifacts/executioner-final-job/*.stdout.log` (line `SUMMARY`).

## Honest limits / not claimed

- Static display model: no armature, no animation, no LOD variants, no morph targets. "Over the shoulder" is a held-across-the-body pose as in the plate, not a shoulder-rest pose.
- One base-colour texture only; no normal/roughness/ORM maps. Brass and steel shine come from Principled factors, not from baked maps.
- 21,468 tris is **97.6%** of the ~22k target and 680,584 B is **80.1%** of the ~850 KB target; the asset is finished but further detail needs a trim or an LOD pass first.
- Audit is per-shell; it does not test inter-object interference (intentional overlaps at joints/fascia follow the sibling character convention). Interference was not claimed.
- The preview is an EEVEE studio composition, not an in-world camera capture; in-world visibility and any test/E2E wiring are the lead's Wave-8 integration, not checked from this seat.
- The Khronos validator was run from a temp install under `/tmp/gltfval` and is not a repo dependency; `node validate.js` was run by hand on the final GLB.
- Heights and bounding boxes are in metres from the written GLB; the source plate has no calibration, so proportions were matched by eye, not by px_per_mm.

## Confidence

- **High** in stats, hashes, audit states, validator result, round-trip and framing — all re-read from the written files in this session.
- **High** in the preview read (final 1200² viewed full-size + 800² drafts, head/axe/skirt crops, and an alternate front-left camera).
- **Medium** for in-world-distance legibility — the silhouette was designed for it and reads at preview scale, but the actual in-world frame has not been checked from this seat.

## Wave-2 task

### W8-EXE-01 — Give the Executioner's axe a slow, readable in-world glint

- **Goal:** add a very low-cost highlight sweep or emissive pulse on the axe edge so the 2.13 m silhouette catches the eye at the offices camera without any new light.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `tests/e2e/office-cast.mjs`.
- **Acceptance:** `data-executioner-loaded="1"` and the Carnifex dossier still pass; offices perf stays at or below the Wave-8 4,001 calls; no console errors.
- **Out of scope:** altering the axe mesh, rigging the model, or touching the arena actors.
- **Runner-up / next:** use the same pulse for the Libitinarius censer ember.
