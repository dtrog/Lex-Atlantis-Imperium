# Wave 8 — Libitinarius, Undertaker of the Marble (W8-D4)

**Seat:** `libitinarius-glb` · Task `task-45` · built 2026-12-22 · Blender 5.3.1 (headless `blender_run`, DSH `dsh-blender-plugin` 3.1.0-alpha.2)

## Verdict

**PASS.** The Libitinarius is delivered as a static 257-object / 16,792-triangle hero GLB, **1.98 m** tall, 15 materials, **547,576 bytes**, with **one 512×512 oxblood-damask texture embedded** for the stole. The `workflow.audit` mesh and scene audits are clean (`state=pass`, `clean=True`, `nonpass=0`), the Khronos glTF Validator returns **0 errors, 0 warnings, 0 infos, 0 hints**, and the written GLB re-imports into a fresh Blender scene unchanged. The 1200×1200 preview was viewed with `read_image` and iterated three times (a mesh-audit failure and a placement bug were found and fixed before the pass). There is no rig, animation, skin, camera or light in the file.

## Files

| File | Detail |
| :--- | :--- |
| `scripts/blender/libitinarius_undertaker.py` | Deterministic generator (2,249 lines, 95,926 B; fixed constants only, no randomness, no clock). sha256 `e6edfb6e7c8bf9ffd56e2ec6cadca16e042c4aa31a024af72486a086fa0d90f2`. |
| `public/models/libitinarius_undertaker.glb` | Runtime character. **547,576 B** · sha256 `3f979a743ab3f120fcb3af9f2a9bde747bba993d81ba5410097e5ffc9916d4d0`. |
| `docs/visuals/character_libitinarius_preview.png` | 1200×1200 RGB PNG (1,528,203 B · sha256 `ac355e49db45685ce80914b1b130fe028191ff384dce513fb2e5de61ee3aa058`). One EEVEE studio frame (64 samples), AgX Medium High Contrast, Fog Glow in the compositor. |
| `scripts/blender/textures/char_libitinarius_damask.jpg` | Optional texture asset allowed by the task: 512×512 RGB JPEG, 88,885 B, sha256 `3cd208d40c3f1a13fa21f704bfade207700cd2a1b54ccb9e77f7792cf2c16916`. The same bytes are the embedded GLB image. |
| `docs/gamedev-team/wave-8/08-libitinarius-glb.md` | This report. |

No other source, world-view, test, manifest or docs guide was edited. Only the five paths above were written, plus transient `artifacts/libitinarius-{draft,draft2,draft3,final}/*` job logs/draft previews. No `docs/blender/*.json` manifest was added because it was outside the write scope — the manifest is embedded at `asset.extras.libitinarius` and was printed to the final job log.

## Final stats (read back from the written GLB)

| Metric | Value | Target |
| :--- | :--- | :--- |
| Objects / mesh nodes | **257** (all named `GEO-CH-LIB-*`, one material each) | ≤ ~360 |
| Triangles | **16,792** | ≤ ~18,000 |
| Vertices (authored / GLB split) | 8,812 / 9,948 | — |
| Materials | **15** | ≤ 25 |
| Height | **1.98 m** (Y-up; feet exactly on Y = 0) | ~1.9–2.05 m |
| Bounds (glTF, Y-up) | min `[-0.6357, 0.0, -0.3053]` · max `[0.4468, 1.98, 0.4250]` | — |
| GLB bytes | **547,576** (JSON chunk 172,592 B · BIN chunk 374,956 B) | ≤ ~700 KB |
| Textures | **1 × 512² JPEG**, embedded in a `bufferView` (88,885 B) | optional — done |
| Extensions | `KHR_materials_emissive_strength` (used, not required) | — |
| Rig / animations / skins / cameras / lights | none / 0 / 0 / none / none | static display, like siblings |
| Materials (15) | `MAT-LIB-BrassBright`, `BrassGold`, `BrassPatina`, `EmberBright`, `IncenseSmoke`, `LeatherChar`, `LeatherDark`, `MantleCharcoal`, `MaskBrass`, `MaskShadow`, `OxbloodDeep`, `OxbloodVelvet`, `RobeBlack`, `RobeCharcoal`, `StoleDamask` | — |

Bounds note: the tall body itself is centred on X = 0 and stands within roughly ±0.32 m at the hem; the X span beyond that is the balance scale (character's right, −X) and the censer (character's left, +X); Z (glTF) = depth, front is +Z.

## Design — from the plate to the figure

Source plate: `src/assets/images/office_libitinarius_undertaker_of_the_marble.jpg` (1376×768) — a tall hooded undertaker in a black cassock, long gold-embroidered stole with tassels, serene brass face mask inside the hood, brass balance scale in a raised hand, burning censer, warm candle-gold light on marble. Same GLB is intended for the Doctrinal Offices and for The Marble.

- **Silhouette (tall, upright, distinct from Scribe/Flamen):** 1.98 m bell-shaped pleated cassock (8 folds, 40 segments, 830 tris, hem radius ≈ 0.32 m) with an oxblood under-hem peeking below a dark hem band with double gold piping (two braid tubes follow the pleat line); a 16 mm-thick shoulder mantle (copelet) open at the front ±24°, oxblood hem band, gold hem braid, edge trims, 8 box studs and two brass clasps with leaf points at the stole anchors; wide sleeves with flared cuffs (oxblood ring inside a bright brass rim, brass pipe) and pointed dark-leather sabatons with straps and soles.
- **Hood:** deep charcoal cowl (16 mm wrap sheet) with oxblood lining, separate crown loft rising to 1.98 m, rolled rim torus, an inner bright brass pipe and an outer dark pipe framing the opening, edge trims; an almost-black `HoodVoid` ellipsoid closes the interior behind the mask; a soft neck cowl sits below the chin.
- **Mask (brass, serene):** a closed brass shell loft (≈ 0.15 × 0.12 × 0.27 m) with a 7° head nod, long nose bridge with ridge/tip/nostrils, **closed-lid brass eyes** (lid leaves over recessed dark sockets with thin shadow lash lines), softened brow ridges, cheek plates with rivets, upper/lower lips with a dark mouth line and corners, a pointed chin guard, a small forehead seal, temple hinges and a **gilded tear** on the character's left cheek; a dark mask-back, brass mask neck and neck ring anchor it inside the hood.
- **Oxblood/damask stole:** two UV-mapped panels (`GEO-CH-LIB-StoleL/R`, 0.104 m wide, from the collar at z 1.60 down to z 0.516 — knee/shin height; 140 tris each, 72 verts) carrying the **embedded oxblood-damask texture** (0.118 m per repeat), four gold tubular edge trims, a central gold stem with 4 pairs of leaf embroidery on each panel, a lozenge near the top, a ring medallion with horizontal/vertical bars at the chest, a pointed leaf tip and **three gold tassels per panel** (thread + bead). The panels tuck over the mantle's front edge and fall free in front of the placket.
- **Chain of office / pendant:** 12-link brass chain swag anchored on two brass studs at the collar, with a drop pendant (ring, lozenge, dark stone) hanging at z ≈ 1.34 over the placket between the stole panels.
- **Belt / hip items:** dark leather cincture ring at z 1.075 with a framed brass buckle (frame, inset plate, boss), a hanging cincture cord with knot, beads and tassel at the left hip, and a small oxblood **ampulla** (vial, brass band, neck, cap, loop) in a hip cradle on the right.
- **Placket:** dark front panel with two gold pipes and five gold buttons below the belt line.
- **Arms / hands:** right arm raised to hold the scale handle at chest height (shoulder → elbow → wrist, bell cuff, leather-gloved fist of four curved finger tubes + thumb + brass glove band + knuckle stud); left arm lowered holding the censer chain (open hooked glove, four fingers + thumb, same cuff). Sleeve geometry is capped limb + elbow ellipsoid + shoulder cap.
- **Brass balance scale (right hand, −X):** 0.388 m beam with a **slight ≈ 5° tilt** (ends at z 1.504 / 1.542), centre boss with ring, finial with ball, a pointer needle, end rings, a vertical handle and pommel gripped by the fist; **two shallow bronze pans** (radius 0.064 m) each hung from its beam tip by three thin chain rods, rims tori, at z 1.288 (lower, left pan) and z 1.352; a small droplet **soul-weight** sits in the lower pan. The whole right hand + scale group is shifted 75 mm outward so the right pan reads in the chest gap instead of covering the stole centre.
- **Brass censer (left hand, +X):** hangs at ≈ 0.66 m by a 7-link brass chain plus two thin side rods from the left hand; apex ring, lid dome with collar and finial, **8 curved brass ribs** around a glowing **ember core** (`EmberBright`, emissive strength 4.0), base dish, stem and foot; **two thin smoke curls** (`IncenseSmoke`, emissive 0.10) rise from the lid to ≈ 1.12 m.
- **Palette / materials:** charcoal/black cloth (0.026–0.045 base, roughness 0.76–0.92), oxblood velvet and deep oxblood, golden brass family (BrassGold 0.55/0.39/0.12 m 0.90 r 0.36; BrassBright m 0.95 r 0.22; BrassPatina for patina), mask brass (m 0.93 r 0.26), leathers, two emissive ember materials and a warm-grey smoke material. Emission uses the `KHR_materials_emissive_strength` extension.
- **Three-quarter studio:** 1200², 62 mm lens, camera direction `(-0.30, -1.0, 0.205)` (front-right, slightly above; chosen so mask, scale, stole and censer all read), margin 1.045 → `dist 3.757`, **worst_ndc 0.953, behind 0**; warm gold key, dim cool fill, warm + cool rims, top/back lights, a dedicated small mask key and an ember bounce; cyclorama floor mat; AgX Medium High Contrast, exposure 0.12, Fog Glow threshold 0.9 / size 7.0 / strength 0.20.

## Texture embedding — YES

One base-colour texture, cropped and resized inside Blender from the repo's generated damask sheet, then embedded by the glTF exporter:

| glTF image | source crop | 512² JPEG | used by | texture index |
| :--- | :--- | :---: | :--- | :---: |
| `char_libitinarius_damask` | `public/textures/oxblood_damask.jpg` (128, 128, 768, 768) — central eagle-in-laurel damask medallion | 88,885 B | `MAT-LIB-StoleDamask` → `GEO-CH-LIB-StoleL`, `GEO-CH-LIB-StoleR` | 0 |

- `inspect_texture_embedding` on the written GLB: `allImagesEmbedded: true`; 1 image (`mimeType image/jpeg`, `bufferView` present, no `uri`), 1 texture, 1 sampler (magFilter 9729 / minFilter 9987), 1 textured material; `TEXCOORD_0` exists on exactly the 2 stole meshes — the other 255 meshes carry no UVs and pay no texcoord bytes.
- Export flags that make this work: `export_texcoords=True`, `export_image_format="AUTO"`, `export_jpeg_quality=80` (with `export_extras=True`, `export_apply=True`, `export_yup=True`, `use_selection=True`).
- Stole UVs (`ribbon_uv`) tile the crop 0.118 m per repeat along the ribbon, U across the strip; changing 0.150 → 0.118 made the round medallions read round.
- The crop is written to `scripts/blender/textures/char_libitinarius_damask.jpg` (quality 82, 88,885 B) and that exact file is loaded for embedding. It is an Imperium eagle/laurel damask in oxblood and gold, not a custom death-motif textile.
- The rest of the materials are procedural PBR (Principled factors only) — no normal, roughness or ORM maps.

## Audit & validation — actual results

**`workflow.audit` mesh (character only, 257 objects, `self_intersect=true`) — `pass`, `clean=True`, `nonpass=0`:**
257 objects · 16,792 tris · boundary_edges 0 · nonmanifold_edges 0 · degenerate_faces 0 · loose_verts 0 · self_intersections 0 · normals_inverted 0 · out_of_bounds 0 · empty_objects 0 · loose_edges 0 · normals_unknown 0 · normals_checked 257 · normals_multi_shell 0 · analysis_incomplete 0.

**`workflow.audit` scene (character + studio cyclorama, `summary_only=true`, `self_intersect=true`) — `pass`, `clean=True`:**
258 objects · 16,988 tris · the same zeros across all categories · normals_checked 258.

**GLB checks (written file, after the embedded `asset.extras.libitinarius` manifest was injected):**
- `inspect_glb`: glbVersion 2, generator Khronos glTF Blender I/O v5.3.43, 257 nodes / 257 mesh nodes / 257 meshes, 15 materials, 0 animations, 0 skins, 0 cameras, no lights extension; `KHR_materials_emissive_strength` used and not required; worldBoundsYUp min `[-0.6357, 0, -0.3053]` max `[0.4468, 1.98, 0.425]`.
- `validate_glb_structure`: `ok: true`, problems `[]` — JSON chunk 172,592 B, BIN chunk 374,956 B, 1 image, 1 texture.
- **Khronos glTF Validator 2.0.0-dev.3.10** (npm `gltf-validator`, run from `/tmp/gltfval`, not a repo dependency): `numErrors 0, numWarnings 0, numInfos 0, numHints 0, messages []`, `truncated false`.
- **Round-trip import** of the written GLB into a fresh Blender scene: `ok: true`, 257 objects, 257 meshes, 16,792 tris, 15 materials, images `["char_libitinarius_damask"]`.
- Camera framing gate: `dist=3.757`, `worst_ndc=0.953`, `behind=0` (every vertex inside the 1200² frame); the preview PNG had 7 tEXt/iTXt/tIME chunks stripped after render.
- `asset.extras.libitinarius` carries: asset, title, generator path + sha256, Blender version, objects, vertices, triangles, heightM, materials count, `textureEmbedded: true`, texture image names, `coordinateSystem: "glTF Y-up; faces +Z; origin at feet on ground"`, `units: "metres"`, `rig: "none (static display model)"`, `sourcePlate`.

Audit scope note (same convention as `chancery_scribe`, `nocturne_tapster`, `aether_flamen`): checks are per closed shell; rigid parts are separate closed objects that overlap at joints by design (sleeve in cuff, finger tubes around the scale handle, chain links, tassel threads in beads, ribs in the censer base). No inter-object interference test is claimed.

Jobs (shared queue, `blender_run` headless, `preload='workflow.audit'`):

| Run | Job id | Outcome |
| :--- | :--- | :--- |
| draft 1 | `job-350450c1-20b6-48b3-8fdf-3ee5c23b3b9a` | 314 objs / 20,410 tris — audit **fail** (4 self-intersections in two stole trims) |
| draft 2 | `job-17ac4add-5a94-40e5-8ad5-d116a4f8363e` | 257 objs / 16,762 tris — audits pass after the `front_y` fix |
| draft 3 | `job-62ea731a-b3cf-488b-a3bb-26a1a18225c1` | 257 objs / 16,792 tris — audits pass after the polish round |
| **final** | `job-ec43d64a-f2e1-461a-9de2-ee9de6b2cc77` | exit 0, 9.14 s script time — deliverables written, audits pass |

## Preview review & iterations

Final preview: `docs/visuals/character_libitinarius_preview.png` — viewed at 1200×1200 with `read_image`; drafts were rendered at 800²/24 samples and inspected with crops of the face and chest.

1. **Draft 1 — audit FAIL + wrong placement.** Mesh audit: 314 objects, 20,410 tris, 4 self-intersections in `GEO-CH-LIB-StoleTrimLA` and `GEO-CH-LIB-StoleTrimRB`; scene fail. The preview showed only one stole panel (apparently floating beside the body), the office chain ballooning to 69 links (4,416 tris) and the placket/belt/ampulla misplaced. Root cause: `_ring_at()` sliced the interpolated cassock table twice (`[1:6]` after `_interp_rows` had already dropped z), so `front_y()` unpacked `ry` as `rx`, `e` as `cy` and returned y ≈ +0.93 m for every z < 1.33 (behind the body); the stole trims jumped front → back and self-intersected. Fix: `_ring_at` → `[0:5]`. Objects dropped 314 → 257, tris 20,410 → 16,762, all audits pass.
2. **Draft 2 — read review.** Both stole panels now sit on the front with the damask medallions, gold leaf embroidery, medallions and tassels; the chain-of-office swag (12 links, 768 tris) and pendant read; the face crop confirmed brows, closed lids/lashes, nose, lips and chin. Critiques: right scale pan covered the stole centre, damask medallions looked vertically stretched, shoulder caps too puffy, brows a bit stern, smoke zig-zag, cool fill too blue.
3. **Draft 3 / final polish.** Right arm + hand + whole scale group shifted 75 mm outward and shoulders lowered / shoulder caps shrunk → the right pan reads in the chest gap and the pendant is visible; damask tile 0.150 → 0.118; gentler brows, thicker lids, smaller eye recesses; 8-point smooth smoke curls, thinner + dimmer (emission 0.35 → 0.10); fill 46 → 36 with a warmer tint; key warmed and raised 320 → 330. Final 1200² preview viewed: hood, brass mask, two damask stole panels, chain of office, belt, ampulla, balance scale in two pans, glowing censer with smoke, oxblood hem and sabatons all read at thumbnail size.

## What is strong (keep)

- Distinct hero silhouette: tallest-yet upright bell cassock with a wide hooded crown, framed brass mask and two bright instruments (scale raised at the chest, censer glowing at the hip) — reads differently from the wider stooped Scribe and from the cyan machine-priest Flamen.
- The stole is the visual anchor: a real embedded oxblood/eagle damask texture, gold trims, leaf embroidery, medallions and tassels on both panels, exactly the plate's read.
- Warm candle-gold hierarchy: the only saturated colours are brass/gold, oxblood, and the orange ember glow — the charcoal cassock/mantle stays neutral so gold carries the figure.
- Honest budget: 16,792 tris (93% of ~18k), 547,576 B (78% of ~700 KB), 257 objects (71% of 360), 15 materials (60% of 25), 1 embedded 512² texture.
- Deterministic single-script rebuild (≈ 9 s) from fixed constants, with built-in audit, GLB checks, framing gate, round-trip and manifest.

## Integration notes

- **Root / height / facing:** origin at the feet on the ground plane (min Y = 0), character centred on X (the body axis is x = 0), **faces +Z in glTF** (Blender −Y). Height **1.98 m**, scale 1.0 — no offset, rotation or scale correction required; add `gltf.scene` at (0,0,0) in the Doctrinal-Offices slot and in the Marble slot. X bounds are not symmetric because the scale (−0.636 m) and censer (+0.447 m) protrude — keep ~0.7 m side clearance.
- **Animatable parts:** **none authored** — static display model, no armature, no skin, no animation clips, no node hierarchy/empties. All 257 nodes are independent mesh nodes with baked transforms; gentle `rotation.y` sway / bob of the whole root is the only runtime animation implied. If a future rig wants separated parts, the scale (`ScaleBeamA/B`, `ScalePanL/R`, `ScaleChainL/R*`, `ScaleHandle`, `ScaleFinial`, `ScaleFinialBall`), the censer (`CenserChain-01…`, `CenserLid`, `CenserRib0-7`, `EmberCore`) and the office chain links are individual meshes.
- **Emissives:** `MAT-LIB-EmberBright` (4.0), `MAT-LIB-EmberGlow` (2.2) and `MAT-LIB-IncenseSmoke` (0.10) use `KHR_materials_emissive_strength`, which Three.js `GLTFLoader` already handles (same as Flamen's cyan). A cheap life effect is to pulse `emissiveIntensity` on those materials (and optionally scale the two `IncenseSmoke*` nodes).
- **Per-mesh material tweak:** `envMapIntensity = 0.9` on the `MeshStandardMaterial`s as for the other characters; the three metallic brass families benefit most.
- **Pick / label:** 257 independent mesh nodes; assign `child.userData.entityId` in the loader traversal as the scribe/flamen loaders do. `userData` extras on the GLB root carry the manifest at `asset.extras.libitinarius`.
- **Draw-call note:** 257 separate mesh nodes + 15 materials (between Flamen 222/18 and the Scribe convention 358/21). `addInkOutline` adds per-mesh outline work — the pending W8-C outline/LOD module is the right place to batch/merge; do not alter the per-part structure without re-running the validator.
- **Not edited here (per write scope):** `ImperiumWorld3DView.tsx`, tests, docs guides, other GLBs, `docs/blender/*.json`. Loading, slot placement and any E2E are the lead's integration step.

## Rebuild

```
blender_run(action='submit', kind='headless',
            script_file='scripts/blender/libitinarius_undertaker.py',
            preload='workflow.audit', workdir='<repo>',
            outdir='artifacts/libitinarius-final')
# review only: env LIB_DRAFT=1 (800 px, 24 spp → artifacts/libitinarius-draft/draft_preview.png)
# alternate angle only: env LIB_CAM='x,y,z'
```

The script prints `MODEL_STATS`, `TOP_OBJECTS` / `LOW_OBJECTS`, `AUDIT_MESH`, `AUDIT_SCENE`, `EXPORTED`, `TEXTURE_EMBEDDING`, `GLB_STRUCTURE`, `CAMERA_FIT`, `PNG_TEXT_METADATA_DROPPED`, `GLB_ROUNDTRIP`, `LIBITINARIUS_MANIFEST_JSON` and `SUMMARY`; the manifest JSON printed for this build was captured in `artifacts/libitinarius-final/*.stdout.log` (and is embedded as `asset.extras.libitinarius` in the GLB).

## Honest limits / not claimed

- Static display model only — no armature, no animation clips, no LOD variants.
- No normal/roughness/ORM texture maps; the single 512² JPEG is base colour only. The other materials are PBR factors + emission (the extension keeps the ember glow above 1.0).
- 16,792 tris is 93% of the ~18k budget and 547,576 B is 78% of the ~700 KB budget; 257 objects is 71% of the 360 guide. Further embellishment needs a trim first.
- The audit is per closed shell and does not test inter-object interference; intentional overlaps at joints/inserts follow the sibling character convention.
- The embedded damask is a reused Imperium eagle/laurel oxblood sheet crop (not a purpose-made funeral textile), and the face is a stylized mask (brow, closed lids, nose, lips, chin, tear), not a portrait of the plate.
- The preview is an EEVEE studio composition, not a capture of the in-world camera; in-world framing/scale in the Doctrinal Offices and at The Marble still need the lead's Wave-8 integration check.
- The Khronos validator was run from a temp install (`/tmp/gltfval`) and is not a repo dependency.

## Confidence

- **High** in stats, hashes, audit results, validator result, texture embedding and round-trip — all read back from the written files.
- **High** in the preview read (v1–v3 + face/chest crops + final 1200² viewed with `read_image`).
- **Medium** for "world-view distance" legibility and in-world placement — designed for it and clear in the studio frame, but the actual in-world frames were not checked from this seat.

## Wave-2 task

### W8-LIB-01 — Phase the Libitinarius censer glow and outline-batch his 257 nodes
- **Goal:** give the Marble office a small living detail from this GLB: pulse `MAT-LIB-EmberGlow` (2.2) / `MAT-LIB-EmberBright` (4.0) emissive intensity in the world-view animate loop, and fold the 257 per-mesh ink outlines into the Wave-8 static/dynamic outline budget where they are not already merged.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `src/components/world3d/inkOutlineBudget.ts`; the GLB itself should not need a rebuild.
- **Acceptance:** a focused E2E sees the Libitinarius GLB still loaded at The Marble and the Doctrinal Offices; the offices perf capture does not regress above its current measured 4,001 calls; lint, `npm test`, and `office-cast.mjs` pass.
- **Out of scope:** retexturing the model or changing the audit-clean geometry; no new save field.
- **Runner-up / next:** use the same phase hook for the Chemist violet vials; sample Asylum in the perf budget.
