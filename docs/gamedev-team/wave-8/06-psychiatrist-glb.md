# Wave 8 — Medicus Mentis, the Psychiatrist (W8-D2)

**Seat:** `psychiatrist-glb` · Task `task-43` · built 2026-12-22 · Blender 5.3.1 (headless `blender_run`, DSH `dsh-blender-plugin` 3.1.0-alpha.2)

## Verdict

**PASS.** Medicus Mentis is delivered as a static 351-object / 17,844-triangle hero character GLB,
1.9073 m tall, 22 materials, **679,236 bytes**, with **one 512×512 JPEG embedded** (crop of the repo's
`gilded_bronze` sheet). `workflow.audit` mesh and scene audits are clean (`nonpass=0`); the Khronos
glTF Validator reports **0 errors / 0 warnings / 0 infos / 0 hints**; the GLB round-trips through a
fresh Blender import with identical counts. The 1200×1200 studio preview was viewed and iterated
(the face, coat contrast, lighting and throat were rebuilt over several passes).

## Files

| File | Detail |
| :--- | :--- |
| `scripts/blender/psychiatrist_medicus_mentis.py` | Deterministic generator (2,389 lines · 104,333 B · no randomness, no clock). sha256 `ad56d8b0f85ab1e24988b0cb9da1687fb88cd3e65d7895b9bbe37346f1dd3545`. |
| `public/models/psychiatrist_medicus_mentis.glb` | Runtime character. **679,236 B** · sha256 `bcd291e16a9b9b339290c43c7ec82b745a91000f2a25ffdd31e92def3843ae43` (identical sha on repeated builds). |
| `docs/visuals/character_psychiatrist_preview.png` | 1200×1200 RGB PNG, 1,463,491 B · sha256 `dd7e517fd97068e3196a7fe0525c24004bf19985d0d901721030ffd24b192457`. One 64-sample EEVEE studio frame, glow in compositor. |
| `scripts/blender/textures/char_psychiatrist_gilded_bronze.jpg` | 512×512 JPEG, 87,394 B · sha256 `05abb17c87dd09ffffa64f22c6ab09fb4475f30316d085496dbaeb5bc12f728b`. Crop `(18, 18, 476, 476)` of `public/textures/gilded_bronze.jpg`; the embedded image's source copy. |
| `docs/gamedev-team/wave-8/06-psychiatrist-glb.md` | This report. |

No other source, world-view, test or docs guide was edited; only the five paths above. Transient job
logs/screens live in `artifacts/blender-psychiatrist/`.

## Final stats (read back from the written GLB)

| Metric | Value | Target |
| :--- | :--- | :--- |
| Objects / mesh nodes | **351** (all named `GEO-PSY-MM-*`) | ≤ ~360 |
| Triangles | **17,844** | ≤ ~18,000 |
| Vertices (authored / GLB split) | 9,506 / 12,202 | — |
| Materials | **22** | ≤ 25 |
| Height | **1.9073 m** (Y-up; feet exactly on Y = 0) | ~1.8–1.95 m |
| Bounds (glTF, Y-up) | min [-0.3626, 0.0, -0.2622] · max [0.4394, 1.9073, 0.4853] | — |
| Size (Blender X × Y × Z) | 0.802 × 0.7475 × 1.9073 m | — |
| GLB bytes | **679,236** (JSON 259,832 + BIN 419,376) | ≤ ~700 KB |
| Textures | **1 × 512² JPEG**, embedded (`bufferView`, no `uri`) | optional — done |
| Extensions | `KHR_materials_emissive_strength` (used, not required) | — |
| Rig / animations / skins / cameras / lights | none / 0 / 0 / 0 / 0 | static display, same as siblings |
| Materials list | BrassAged, BrassBright, BrassGilded*, BrassPatina, CoatCharcoal, CoatSlate, CoatSlateLight, DialVellum, EyeWhite, HairGrey, HairSilver, IrisBlue, Leather, LeatherDark, MindCyan, MindCyanBright, MindCyanDim, MirrorGlass, Pupil, SkinPale, SkinShadow, SpectacleLens — all prefixed `MAT-PSY-` | — |

The authored height is 1.9073 m and landed inside the 1.83–1.93 m band, so it was used directly
(`HEIGHT_IN_BAND raw=1.9073`; no rescale). The lowest geometry is the boot sole at Z = 0.0 exactly and
the top is `GEO-PSY-MM-HairCap` at 1.9073 m. Tier tops read back from the scene: hair 1.9073, temple
lens bezel 1.8867, collar 1.758, mirror rim 1.6221, dynamo 1.228.

\* `MAT-PSY-BrassGilded` is the only textured material.

## Design — from the plate to the figure

Source plate: `src/assets/images/office_psychiatrist_medicus_mentis.jpg` (gaunt physician-scientist in
profile: dark slate high-collared coat, brass headband carrying a round temple lens, wire spectacles,
a brass-rimmed blue neural mirror disc above a small brass dial/dynamo device on the desk).

- **Silhouette:** tall narrow slate-blue/charcoal frock coat — `CoatBody` pleated loft (10 folds, 28
  segments, rings 0.455 → 1.535 m with a flared hem), dark `UnderHem` lining peeking below, `HemTrim`
  brass hem piping, two hanging back tails (`TailL/R`), a raised double-breasted `Placket` with **16
  brass buttons** in two columns (8 rows), brass placket edge trims, two pocket flaps with buttons,
  an epaulette on each shoulder, and a leather belt with a round brass buckle (cyan cabochon).
- **Collar:** steep standing collar (angle-wrapped sheet, 21 columns, z 1.497 → **1.758 m**), dark
  slate outer, deep blue lining, brass top-edge piping and front edge trims, two brass collar clasps
  — it wings out behind the head and leaves the face fully open.
- **Head (no mask):** gaunt skull built from cranium, face mass, jaw and a slim blended chin; sharp
  cheekbone/jawline leaves; hollow cheek and temple shadows; long aquiline nose with hump, wings and
  nostrils; thin closed mouth with a small grey moustache; crow's feet, eye-bags, forehead lines,
  glabella furrows and age spots. Blue irises and pupils sit behind **open-wire brass spectacles**
  (two rims, bridge, temple arms, nose pads, very faint 9 %-alpha lenses so the eyes read through).
  Head group is scaled 1.09 and posed yaw +0.085 rad / roll −0.03 / nod +0.06 rad.
- **Swept grey hair:** faceted silver-grey cap plus swept-back leaves over the crown, side hair,
  a temple lock, sideburns, forelock and nape piece (alternating `HairGrey` / `HairSilver`).
- **Brass headband & temple lens:** wide brass brow band wrapped over the forehead, rear band link,
  crest bezel with cyan cabochon at the centre; on his left temple the **mirror/lens** — brass bezel
  torus, inner ring, dish, convex blue glass, glint, hinge and screw (top 1.8867 m).
- **Neural mirror (left hand, hero prop):** centre `(0.258, −0.398, 1.438)`; outer brass rim R 0.176
  with rivets, inner rim R 0.160, domed deep-blue glass disc, **textured gilded-bronze back disc**
  (UV planar), hub, vertical shaft with three grip rings, knurled bands, ferrule, finial and gem.
  The glass carries a faint mind-network: **15 glowing cyan nodes** (`MindNode0–14`), **17 link
  tubes** (`MindLink0–16`), concentric rings (outer, mid, hub ring + pupil hub) — reads as a neural
  constellation in the mirror. Top of rim 1.6221 m, held by the left hand at the shaft grip.
- **Brass dial / dynamo (right hand):** centre `(−0.228, −0.405, 1.100)`, yaw 16°: brass case
  0.19 × 0.08 × 0.12 m, **textured gilded front plate**, top and base plates, a vellum main dial
  (brass bezel, hub, cyan needle, 6 ticks), a smaller cyan gauge, two binding posts with beads/gems,
  a three-turn induction coil with knob, a side crank (shaft, arm, knob) and a leather handle.
- **Belt kit:** leather belt + round buckle, hip satchel with **textured gilded plaque**, flap,
  clasp and strap; two glass vials with cyan elixir and brass caps; a brass probe on a hanging chain.
- **Arms / hands:** slate sleeves with shoulder caps, elbow wraps, brass cuff bands, cuff buttons and
  sleeve seams; bare hands — left hand grips the mirror shaft (palm, wrist, four fingers + knuckles,
  thumb), right hand rests over the dynamo's coil and top edge.
- **Legs / boots:** dark trousers into tall black leather boots with two brass bands, buckle, strap,
  brass toe caps, heel and sole.
- **Three-quarter studio:** 1200², 62 mm lens, camera direction `(0.40, −1.0, 0.225)`, AgX Medium
  High Contrast, 64 EEVEE samples, darkened three-point rig (232 W key, 26 W fill, 400/410 W warm
  and cool rims, 50 W top, 20 W back, 11 W face fill, 9 W glow), world strength 0.24, Fog Glow
  threshold 0.9 / size 7.0 / strength 0.20. Camera fit `dist = 3.508`, `worst_ndc = 0.951`,
  `behind = 0` (all vertices inside the frame).

## Texture embedding — YES

| glTF image | source crop | 512² JPEG | used by | texture index |
| :--- | :--- | :--- | :--- | :---: |
| `char_psychiatrist_gilded_bronze` | `public/textures/gilded_bronze.jpg` (18, 18, 476, 476) | 87,394 B | `MAT-PSY-BrassGilded` → `GEO-PSY-MM-MirrorBack`, `GEO-PSY-MM-DynamoFace`, `GEO-PSY-MM-SatchelPlaque` | 0 |

- `inspect_texture_embedding` on the written GLB: `allImagesEmbedded: true`, 1 image
  (mimeType `image/jpeg`, `bufferView` present, no `uri`), 1 texture, 1 sampler
  (magFilter 9729 / minFilter 9987), 1 textured material (metallic 0.62, roughness 0.40);
  `TEXCOORD_0` is present on exactly the **3** meshes above — the other 348 meshes carry no UVs
  and pay no texcoord bytes.
- Export flags that make this work: `export_texcoords=True`, `export_image_format="AUTO"`,
  `export_jpeg_quality=80` (still `export_extras=True`, `export_apply=True`, `export_yup=True`,
  `use_selection=True`).
- UVs: planar XZ projection on `DynamoFace` and `SatchelPlaque`, planar XY on the mirror's back
  disc; the crop is the ornamental eagle/laurel relief so the dynamo face and satchel plaque read
  as embossed antique brass and the mirror back reads as a gilded plate.
- Fallback not needed: the embed exported and validated cleanly on every build.

## Audit & validation — actual results

**`workflow.audit` mesh (character only, `self_intersect=true`) — `pass`, `clean=True`, `nonpass=0`:**
351 objects · 17,844 tris · boundary_edges 0 · nonmanifold_edges 0 · degenerate_faces 0 ·
loose_verts 0 · self_intersections 0 · normals_inverted 0 · out_of_bounds 0 · empty_objects 0 ·
loose_edges 0 · normals_unknown 0 · normals_checked 351 · normals_multi_shell 0 ·
analysis_incomplete 0.

**`workflow.audit` scene (character + cyclorama, `summary_only=true`) — `pass`, `clean=True`:**
352 objects · 18,040 tris · same 0s across all categories · normals_checked 352.

**GLB checks (written file, after the embedded `asset.extras.psychiatristMedicusMentis` manifest was injected):**
- `inspect_glb`: glbVersion 2, generator Khronos glTF Blender I/O v5.3.43, 351 nodes / 351 mesh
  nodes / 351 meshes, 22 materials, 0 animations, 0 skins, 0 cameras, `KHR_materials_emissive_strength`
  used and not required, 268 non-identity nodes; worldBoundsYUp min [-0.3626, 0, -0.2622]
  max [0.4394, 1.9073, 0.4853].
- `validate_glb_structure`: `ok: true`, problems `[]` — JSON chunk 259,832 B, BIN chunk 419,376 B,
  1 image, 1 texture.
- **Khronos glTF Validator 2.0.0-dev.3.10** (npm `gltf-validator`, run from `/tmp/gltfval`, not added
  to the repo): `numErrors 0, numWarnings 0, numInfos 0, numHints 0, messages []`.
- **Round-trip import** of the written GLB into a fresh Blender scene: `ok: true`, 351 objects,
  351 meshes, 17,844 tris, 22 materials, images `["char_psychiatrist_gilded_bronze"]`.
- Independent GLB re-read: 351 nodes / 351 meshes / 22 materials, 1 image (bufferView 261,
  `image/jpeg`), 1 texture, 0 animations, 0 skins, 0 cameras, 1 scene, `extensionsUsed =
  ["KHR_materials_emissive_strength"]`, `extensionsRequired = []`.
- Camera framing gate (`verify_framing`): `dist=3.508`, `worst_ndc=0.951`, `behind=0`.
- `asset.extras.psychiatristMedicusMentis` carries: asset/title, generator path, Blender version,
  objects, triangles, materials count, heightM, `staticDisplayModel: true`, `skeleton: false`,
  `animations: 0`, `skins: 0`, textured material list, embedded texture description, background.
- PNG text metadata chunks were stripped (7 dropped) so the preview carries no stale Blender text.

Audit scope note (same convention as `chancery_scribe`, `nocturne_tapster`, `magister_generis`,
`aether_flamen`): checks are per closed shell; rigid parts are separate closed objects that overlap at
joints by design. No inter-object interference test is claimed.

## Preview review & iterations

Final preview: `docs/visuals/character_psychiatrist_preview.png` — viewed at 1200×1200 with
`read_image`, plus 4× head crops and a dynamo crop. Drafts rendered at 800²/24 samples and reviewed
(front and back via `PSYCH_CAM="-0.55,1.0,0.25"`).

Changes after review (in order):

1. **Grounding / transforms** — headband, temple lens and spectacles were authored head-local and
   landed under the floor (`minZ = −0.0994`); wrapped them in the head matrix (`_head_m()`), rebuild
   grounded at 0.0 (raw height 2.0002 → 1.9073 m at the time of the 1.09 head scale).
2. **Tri/byte budget pass** — 380 objects / 26,658 tris → **351 / 17,844** by trimming lathe/torus/
   tube segment counts globally, dropping dead parts and a handful of low-value rivets/ticks (see
   `## Honest limits`).
3. **Contrast & face lighting** — slate coat darkened (0.075→0.031), skin darkened, hair moved from
   near-white to true grey/silver, world + key/fill toned down, the 44 W face kicker cut to 11 W —
   the first render was washed out and the face unreadable. Spectacle lenses went 24 % → **9 % alpha**
   so the blue eyes read through; spectacle chain removed (it crossed the cheek).
4. **Face silhouette** — goatee removed (plate is clean-shaven); turtleneck/stock raised to cover
   the throat, throat ball shrunk; chin slimmed and pulled into the jaw so it no longer reads as a
   separate ball; head group scaled 1.09 so the face holds its own against the standing collar.
5. **Props** — dynamo face, mirror back and satchel plaque switched to the embedded gilded-bronze
   texture (UV planar), glow enabled in compositor, mirror glass emission balanced (0.42) so the
   cyan node network stays the brightest accent.
6. **Report plumbing** — `PROP_TOPS` is computed before the round-trip import (the round-trip resets
   the scene and had silently dropped the final `SUMMARY` log line); rebuild now prints it.

## What is strong (keep)

- Distinct silhouette from the siblings: tall slate frock coat with winged collar, swept silver hair,
  **headband + temple lens**, round wire spectacles and two large brass hand props — the **neural
  mirror** and the **dial dynamo** — so the role reads at world-view distance.
- Palette matches the plate and the other characters: slate/charcoal cloth, pale skin, aged brass,
  cyan emissive (`MindCyan*`, `MirrorGlass`, `IrisBlue`) — material names follow the `MAT-PSY-*`
  convention.
- Face reads: eyes, spectacles, brows, nose, moustache and hollow cheeks survive the 1200² and
  4× crop review; no mask, no veil.
- One small embed (87 KB) carries the antique-brass texture on three meshes without adding UVs to
  the rest; GLB stays 20 KB under the 700 KB cap.
- Deterministic: fixed constants only; rebuild ~19 s; the same GLB sha on repeated builds.

## Integration notes

- **Root:** origin at the feet on the ground plane between the feet (X = 0, Y = 0 in glTF), **faces
  +Z in glTF** (Blender faces −Y; the mirror and dynamo sit at glTF z ≈ +0.40 / +0.485). Height
  1.9073 m, scale 1.0 — no offset, rotation or scale correction required; add the returned
  `gltf.scene` at `position (0,0,0)` into the psychiatrist slot and point its +Z toward the player.
  No per-part mirroring or re-centering.
- **Static display model:** 351 separate mesh nodes (`GEO-PSY-MM-*`), **no skeleton, no animation**.
  There are no animatable parts as delivered. If a future pass wants procedural motion, the natural
  handles by name prefix are the mirror cluster (`Mirror*` + `Mind*` on the left hand), the dynamo
  cluster (`Dynamo*`, `Dial*`, `Gauge*`, `Crank*` on the right), and the head cluster
  (`Headband*`, `TempleLens*`, `Spectacle*`, `Hair*`) — but each node's pivot is its authored
  transform, not a joint, so a re-parent/re-pivot would be required first.
- **Extras:** the manifest is on the GLB root at `asset.extras.psychiatristMedicusMentis`; the 351
  nodes carry no per-node userData manifest.
- **Materials / extensions:** `KHR_materials_emissive_strength` (used, not required — the standard
  Three.js `GLTFLoader` already handles it, same as the other Wave-8 characters). Emissive mats:
  `MindCyanBright` 3.0, `MindCyan` 1.6, `MindCyanDim` 0.85, `MirrorGlass` 0.42, `IrisBlue` 0.35,
  `SpectacleLens` 0.08. Suggested `envMapIntensity ≈ 0.9` on the brass `MeshStandardMaterial`s.
  `MAT-PSY-SpectacleLens` is the one `alphaMode: BLEND` material (alpha 0.09) — keep `depthWrite`
  off as exported; it sits in front of each eye.
- **Loader markers (to be wired by the lead, not touched from this seat):** set
  `data-psychiatrist-loaded="1"` on the container only in the `GLTFLoader` success callback (mirrors
  `data-scribe-loaded`), hide the procedural fallback + its label on success, push the model into
  `staticPickables`, update `runtimeRef.current.pickableObjects`, call `addInkOutline(...)` per mesh
  as the scribe loader does, and assign `child.userData.entityId` during traversal.
- **Draw-call note:** 351 mesh nodes + 22 materials (sits beside `chancery_scribe` 358 / 21,
  `nocturne_tapster` 291 / 22, `magister_generis` ~ / 22). The pending W8-C outline/LOD module is
  the right place to batch or merge outlines; do not alter the GLB's per-part structure without
  re-running the validator + round-trip.

## Rebuild

```
blender_run(action='submit', kind='headless',
            script_file='scripts/blender/psychiatrist_medicus_mentis.py',
            preload='workflow.audit', workdir='<repo>',
            outdir='artifacts/blender-psychiatrist', timeout_ms=600000)
# review only: env PSYCH_DRAFT=1 (800 px, 24 samples)   ·   alternate angle: env PSYCH_CAM='x,y,z'
```

The script prints `PSYCH_START`, `HEIGHT_IN_BAND`, `AUDIT_MESH`, `AUDIT_SCENE`,
`TEXTURE_EMBEDDING`, `GLB_STRUCTURE`, `EXPORTED`, `CAMERA_FIT`, `RENDERED`, `GLB_FINAL`, `PROP_TOPS`,
`ROUNDTRIP` and a full `SUMMARY` JSON (captured in `artifacts/blender-psychiatrist/*.stdout.log`).
The build takes ~19 s; GLB and preview are deterministic across repeated runs.

## Honest limits / not claimed

- Static display model only — no armature, no animation, no LOD variants, no facial rig.
- No normal/roughness/ORM texture maps; the single 512² JPEG is base-colour only for 3 meshes.
  Emissive values are factors (`KHR_materials_emissive_strength`), which is what the glow reads.
- Budgets are tight: 17,844 tris is 99 % of the ~18k target, 679,236 B is 97 % of the ~700 KB cap,
  351 objects is 97.5 % of ~360. Any further embellishment needs a trim first.
- The embedded texture adds 87,394 B to the GLB and 1 material slot; the other 348 meshes use
  factor-only procedural materials (no maps).
- Audit is per-shell and does not test inter-object interference; intentional overlaps at
  joints/inserts follow the sibling character convention.
- The preview is an EEVEE studio composition, not a capture of the in-world camera; in-world
  visibility and the loader wiring still have to be confirmed by the lead's Wave-8 integration E2E.
- The Khronos validator was run from a temp install (`/tmp/gltfval`) and is not a repo dependency.
- Height 1.9073 m sits at the upper end of the 1.8–1.95 m target (no normalization rescale was
  needed).

## Confidence

- **High** in stats, hashes, audits, validator result and round-trip — all read back from the
  written files.
- **High** in the preview read (viewed at 1200² and in crops; 6 build rounds, 4 preview drafts).
- **Medium** for "world-view distance" legibility — the silhouette was designed for it and the
  preview reads, but the actual in-world frame has not been checked from this seat.

## Wave-2 task

### W8-PSY-01 — Animate the neural-lattice roundel as a slow scanning pulse

- **Goal:** add a small rotation/opacity pulse to the Psychiatrist's roundel mesh so the blue lattice reads as live scanning equipment in-world.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `tests/e2e/office-cast.mjs`.
- **Acceptance:** `data-psychiatrist-loaded="1"` and the Medicus Mentis dossier still pass; the frame remains stable with no new light or draw-call increase.
- **Out of scope:** new GLB geometry, texture rework, or changes to the Asylum actors.
- **Runner-up / next:** mirror the same clock on the Chemist's console dial.
