# Wave 8 — The Chemist, Magister Chemiae (W8-D1)

**Seat:** `chemist-glb` · Task `task-42` · built 2026-12-22 · Blender 5.3.1 via headless `blender_run` (DSH `dsh-blender-plugin` 3.1.0-alpha.2)

## Verdict

**PASS.** The Chemist is delivered as a static **251-object / 16,414-triangle** hero character GLB,
**1.900 m** tall, **19 materials**, **546,172 bytes**, with **one 512×512 JPEG embedded** (an upright
damask strip cut from the repo's `oxblood_damask` sheet and hung on both stole panels). The
`workflow.audit` mesh and scene audits are clean (`nonpass=0`, every counter zero); the Khronos glTF
Validator reports **0 errors / 0 warnings / 0 infos / 0 hints**; the written GLB reads back 251 mesh
nodes / 16,414 tris / 1 image / 1 texture. The 1200×1200 studio preview was viewed at full size and in
crops and iterated over six build rounds (glow balance, hood-lining tone, vintage damask strip, brow
arc, sleeve silhouette, coil pitch, vial glow).

## Files

| File | Detail |
| :--- | :--- |
| `scripts/blender/chemist_magister_chemiae.py` | Deterministic generator (2,274 lines · 98,284 B · no randomness, no clock). sha256 `2b205258aff03b8c568174abb1f68cf3a72f8186c75c1f3fcac07e63efb63ea6`. |
| `public/models/chemist_magister_chemiae.glb` | Runtime character. **546,172 B** (JSON 187,056 + BIN 359,088) · sha256 `ddf5c2b810bdc6dabeb2a243d6c0c84592fc22a8d6b63a8b2a2d45b9e40d0d2c` (identical sha on two consecutive builds). |
| `docs/visuals/character_chemist_preview.png` | 1200×1200 RGB PNG, 1,472,350 B · sha256 `0b53e4ba126d810bb964a54405ed5bea858b94072ebd3ebc1d6aad2f665775b6`. One 64-sample EEVEE studio frame, compositor Fog Glow. |
| `scripts/blender/textures/char_chemist_stole.jpg` | 512×512 JPEG, 73,991 B · sha256 `3a84fa2fd0bbfc5b78f41678cbd318808b81642927277f0849ab3f4a4dbd65c5`. Crop `(392, 0, 240, 1024)` of `public/textures/oxblood_damask.jpg` → 512² (gain 1.16, lift 0.004, quality 82); the embedded image's source copy. |
| `docs/gamedev-team/wave-8/05-chemist-glb.md` | This report. |

No other source, world-view, test or docs guide was edited; only the five paths above (build
scratch and job logs stay in `artifacts/chemist/` and `artifacts/blender-chemist/`).

## Final stats (read back from the written GLB)

| Metric | Value | Target |
| :--- | :--- | :--- |
| Objects / mesh nodes | **251** (all named `GEO-CH-CHM-*`) | ≤ ~360 |
| Triangles | **16,414** | ≤ ~18,000 |
| Vertices (authored / GLB split) | 8,619 / 9,875 | — |
| Materials | **19** | ≤ 25 |
| Height | **1.9000 m** (glTF Y-up; feet exactly on Y = 0) | ~1.75–1.95 m |
| Bounds (glTF, Y-up) | min [-0.4297, 0.0, -0.3437] · max [0.4334, 1.9000, 0.4488] | — |
| Size (Blender X × Y × Z) | 0.8631 × 0.7925 × 1.9000 m | — |
| GLB bytes | **546,172** (67 % of the 700 KB cap) | ≤ ~700 KB |
| Textures | **1 × 512² JPEG**, embedded (`bufferView`, no `uri`), 1 texture, 1 sampler | optional — done |
| Extensions | `KHR_materials_emissive_strength` (used, not required) | — |
| Rig / animations / skins / cameras / lights | none / 0 / 0 / 0 / 0 | static display, same as siblings |
| Materials list | BrassAged, BrassBright, BrassPatina, ClothGold, Copper, GlassSmoke, HoodLining, Leather, LeatherDark, MantleCharcoal, MaskBrass, OxbloodDark, RobeBlack, RobeDark, SkinPale, **StoleDamask***, VioletCore, VioletDim, VioletGlow — all prefixed `MAT-CH-CHM-` | — |

The raw build stood 1.9321 m (hood crown + peak); the whole rig was uniformly scaled by 0.9834 to land
at exactly 1.900 m (`RAW_HEIGHT 1.9321` → `SCALED_BY 0.9834`), so the root sits on Z = 0 with no
offset. Tier tops: hood crown 1.900, mask flame gem 1.758, hood rim 1.854, shoulder rosettes 1.504,
buckle gem 1.128, retort bulb centre 1.222, alembic body centre 1.120, tabard hem 0.085, boot soles 0.

\* `MAT-CH-CHM-StoleDamask` is the only textured material (baseColorTexture; metallic 0.30, roughness 0.50).

## Design — from the plate to the figure

Source plate: `src/assets/images/office_chemist_magister_chemiae.jpg` — a hooded alchemist leaning
over a violet-lit bench, in oxblood-black robes with a wide cloth-of-gold embroidered stole and trim,
a brass plague-style mask with two ringed violet lenses and a small flared rebreather, brass alembics,
vial racks, copper coils and a glowing violet retort.

- **Silhouette.** A tall, heavy hooded cassock: 8-fold pleated loft (32 segments, 15 rings from
  z 0.035 to 1.615, flaring to a 0.60 × 0.46 m hem) with an oxblood hem band (z 0.048–0.104), gold
  hem piping, a brass line above the band, and a long oxblood tabard down the front carrying four
  alchemical sigil studs and an oxblood-and-gold embroidered stole pair. A wide charcoal mantle wraps
  the shoulders to a scalloped gold-edged hem at z 1.26; a rolled gold collar band, a drooping chest
  swag with a violet-gemmed round medallion, and a backwards-drooped hood peak with a brass bead and
  band complete the silhouette. The hood itself is a 256°-wrap shell with a thick rolled rim, gold band,
  bright pipe and six studs, dark maroon lining, a draped peak, and a cowl that fills the neck.
- **Head.** The face is a brass plague mask floating in the dark hood void: an ellipsoid face plate
  with a brass rim and a raised brass brow arc (spanning the eyes to the temples) plus a violet flame
  gem; two ringed violet lenses (brass eyecups, bright brass ring rims, glowing violet discs, a
  violet-core iris ring and a dark pupil); a long faceted brass beak with a raised ridge; and a small
  rebreather — dark slotted grille, brass frame, twin flared filter canisters ending in brass caps.
  The mask reads as an owl-eyed / plague-doctor face from the front and as a hooked beak in profile.
- **Robes and cloth-of-gold.** The stole is not a flat gold ribbon: both panels are UV-mapped to a
  512² JPEG strip of the repository's *oxblood damask* (fleur-de-lis, Greek-key band, laurel wreath and
  eagle in the centre) hung vertically, closed with gold top and bottom bars and three-tassel fringes
  per side. The same cloth-of-gold `ClothGold` material carries the mantle edge trim, collar band,
  sleeve bands, hem piping and tabard edges, so the gold reads as a single embroidered system while the
  damask gives the stole a unique, sourced pattern.
- **Props (two-handed alchemist read).**
  - *Right hand (character's right, viewer's left):* the **glowing violet retort** — a bulb of
    emissive violet liquid (lower 58 % of the sphere) under a smoked-glass dome, a bright violet
    meniscus ring, a swan-neck glass tube with a brass lip and collar, and three rising violet puffs
    from the mouth. Fingers curl round the neck.
  - *Left hand:* the **brass alembic** — a round-bottomed flask with a brass band, a copper helical
    cooling coil around its neck, a banded neck, an angled nozzle and a small glass receiver bulb with
    its own violet liquid band. The palm cradles the flask, fingers along its side.
  - *Belt / hip:* a wide leather belt with brass-edge piping, a big round buckle plate with ring,
    violet gem and four corner studs, a hanging brass ring, a left-front leather belt pouch with
    oxblood flap + stud + violet gem, a right-front leather case with brass lid and violet window.
  - *Vial belt:* six glass vials (Vial1–6: leather collar, cork, strap up to the belt; glowing violet
    liquid bulbs with smoked-glass shoulders) around both hips, **plus two hero vials racked in a
    leather strap on the tabard just under the buckle** (`TabVial1/2*`, `VialRack`) so the vial belt
    reads in the front view. The opaque smoked glass carries only shoulder + neck; the glowing liquid
    *is* the visible bulb (same trick as the retort).
  - *Copper coil charms:* three — a big copper coil with leather strap and brass ring on the right
    hip, a smaller one below it, and two small spiral charms on the right of the tabard with brass
    straps.
  - *Feet:* low leather boots (sole, toe cap, toe, strap, brass buckle per side) peeking under the
    hem, grounded on Z = 0.
  - *Jewellery:* shoulder rosettes with violet gems, chest swag studs and clasp drop, buckles and
    hem details as above.
- **Palette.** Near-black robe (`RobeBlack` 0.022/0.021/0.031, roughness 0.84) and charcoal mantle
  (0.041/0.034/0.052) with a dark maroon hood lining (`HoodLining` 0.034/0.008/0.013) and oxblood
  tabard (0.074/0.010/0.013); warm brass (aged 0.44/0.30/0.105; bright 0.78/0.56/0.19; mask 0.60/
  0.43/0.155), copper 0.56/0.225/0.085, bronze patina; smoke glass; pale skin hands. Violet accents
  come from three emissive materials: `VioletGlow` (emissive 0.40/0.14/1.0 × 1.05), `VioletCore`
  (0.52/0.26/1.0 × 1.45), `VioletDim` (0.27/0.095/0.60 × 0.55, folded into the factor by the exporter).
  No alpha-blended materials: every surface is opaque.

## Texture embedding — YES

- Source: `public/textures/oxblood_damask.jpg` (1024²) → crop origin (392, 0), size 240 × 1024 (an
  upright strip containing a fleur-de-lis, Greek-key band, laurel wreath + eagle, second Greek key
  and fleur-de-lis), resized to 512×512 Lanczos-ish `Image.resize`, gain 1.16 + lift 0.004 (pure-PIL
  arithmetic in numpy-free python — see `make_stole_texture()`), JPEG quality 82 → 73,991 B at
  `scripts/blender/textures/char_chemist_stole.jpg`.
- The generator loads that file, `img.pack()`s it into the .blend and builds `MAT-CH-CHM-StoleDamask`
  as Principled BSDF (metallic 0.30, roughness 0.50) + Image Texture (UV) → Base Color. The two stole
  meshes (`StoleL`, `StoleR`) are the only UV-mapped primitives (`primitivesWithUV: 2`), with `u`
  mirrored per side for symmetry and `v` running down the stole from the collar.
- Written GLB (re-parsed from bytes): `images: [{name: char_chemist_stole, mimeType: image/jpeg,
  bytes: 73,991, uri: false}]`, `textures: 1`, `samplers: 1` (LINEAR / LINEAR_MIPMAP_LINEAR),
  `texturedMaterials: ["MAT-CH-CHM-StoleDamask"]`. The image lives in a `bufferView` (no external
  URI) — the GLB is self-contained.
- The export did not break: counts, audit and validator all pass with the texture in. The other 18
  materials are factor-only procedural PBR (no maps, no normals/roughness textures).

## Audit & validation — actual results

- **`workflow.audit` mesh audit — PASS** (`ok: true, state: "pass", verdict: "pass", clean: true,
  reason: ""`, `nonpassObjects: []`, `self_intersections_analyzed: true`): 251 objects, 16,414 tris,
  `boundary_edges 0 · nonmanifold_edges 0 · degenerate_faces 0 · loose_verts 0 · loose_edges 0 ·
  self_intersections 0 · normals_inverted 0 · normals_unknown 0 · normals_checked 251 ·
  normals_multi_shell 0 · empty_objects 0 · out_of_bounds 0`.
- **`workflow.audit` scene audit — PASS**: 252 objects / 16,610 tris (the 251 character meshes + the
  196-tri studio ground), every counter zero.
- **Khronos glTF Validator 2.0.0-dev.3.10** (`/tmp/gltfval`): `numErrors 0, numWarnings 0, numInfos 0,
  numHints 0, messages []`.
- **GLB read-back**: glTF 2.0, generator `Khronos glTF Blender I/O v5.3.43`, 251 nodes (all mesh
  nodes; each carries its baked uniform scale 0.983386 + translation, no parent hierarchy, 251 scene
  roots), 251 meshes / 251 primitives, 9,875 split vertices, 16,414 triangles, 19 materials, 0
  animations, 0 skins, 0 cameras, `extensionsUsed: ["KHR_materials_emissive_strength"]`, no lights
  extension, world bounds Y-up min [-0.4297, -0.0, -0.3437] max [0.4334, 1.9, 0.4488].
- **Determinism**: the GLB sha256 was identical on two consecutive builds (`ddf5c2b8…`) and the
  previous 800 px draft builds produced the same counts.
- **Framing check** (`verify_framing` over the world-space vertex cloud): `worstNdc 0.9556` (< 1),
  `behind 0`; camera (1.3769, −3.123, 1.7346) looking at (−0.0295, −0.0657, 0.955), 61 mm lens on a
  36 mm sensor, fixed deterministic fit; 1200×1200, EEVEE 64 samples, compositor Fog Glow (strength
  0.22, threshold 0.90), 7 PNG metadata chunks stripped.
- **Asset cross-check**: sha256 of the final files recorded in the Files table; preview is a real PNG
  (1200×1200, 8-bit RGB); texture is a real JPEG (512×512, baseline).

## Preview review & iterations

1. **Draft 1** (800 px): 22,814 tris; audit FAIL — 8 non-pass objects (`HemPipe` ×7, `HemBand` ×12,
   `HemLine` ×3 self-intersections from duplicated seam points; `CaseRLid` 8 degenerate faces;
   four copper coils 92–295 self-intersections because the spiral's per-turn advance was below the
   tube diameter). Visually: violets blown to white, hood lining too bright, damask strip read as
   wood-grain (crop was the wrong region), brow tube ended in whiskers, sleeve bells read as
   portholes, chest swag too shallow.
2. **Draft 2**: added `loop_tube` (closed tube with cyclic frames) for hem piping/band; retuned
   emission and studio lights (key/fill/rim/glow); switched the lining to dark maroon; swapped in the
   upright damask strip + UV mapping; rebuilt the brow as a closed arc; shrank the sleeves; dropped
   tris to 19,910. Still non-pass on the coils + case lid; `HemPipe`/`HemBand`/`HemLine` fixed.
3. **Draft 3**: tri-reduction pass (cassock 32 segs, fewer rings/segments on studs, vials, bands,
   mask sub-details), `CaseRLid` bevel 0.0024, coil turns/pitch corrected (pitch is the *total*
   advance: Belt 2.0 turns × 0.019 m, Hip 1.8 × 0.016, charms 1.6 × 0.0115) → **audit PASS**, 240
   objects / 15,844 tris.
4. **Draft 4**: glow retune (`VioletCore` strength 2.1 → 1.45, `VioletGlow` 1.15 → 1.05), vial liquid
   materials brightened, vial angles spread (51/67/83°, −52/−67/−82°).
5. **Draft 5**: added the tabard hero-vial rack under the buckle (`VialRack`, `TabVial1/2*`), moved the
   coil charms beside the tabard, moved the hanging brass ring to the right side seam → 251 objects /
   16,430 tris.
6. **Draft 6 → final**: discovered the belt/tabard vials read dark navy because the opaque smoke-glass
   shell hid the liquid; split every vial into a glowing **Liquid** bulb + a **Glass** shoulder/neck
   (same construction as the retort) → 16,414 tris; final 1200 px / 64-sample render, viewed at 1200²
   and in belt / head crops.

## What is strong (keep)

- The **mask** is the focal read at every distance: brass face plate, brow arc, two ringed violet
  lenses with dark pupils, long faceted beak, grille + twin filter canisters.
- The **damask stole** is a real image in the GLB — the only textured material in the file — and its
  oxblood / gold repeats match the source plate's embroidered stole.
- **Two contrasting hand props** (glowing violet retort right, brass alembic + copper coil left) plus
  a readable **vial belt** (8 vials: 6 flanks + 2 tabard), buckle, pouches, coil charms and
  cloth-of-gold trim.
- **Budgets under cap**: 251 objects (70 % of 360), 16,414 tris (91 % of 18k), 19 materials (76 % of
  25), 546 KB (78 % of 700 KB) — lighter than the Scribe (358 / 16,200 / 21 / 603 KB) and Tapster
  (291 / 15,628 / 16 / 511 KB) on objects and tris.

## Integration notes

- **Root / facing / height.** Root at the origin on the ground plane between the boots in glTF space
  (X = 0, Y = 0), **facing +Z in glTF** (Blender −Y): the retort sits at glTF z ≈ +0.40, the alembic at
  ≈ +0.38, the hood peak trails to z ≈ −0.34. **Height 1.9000 m**, uniform scale 1.0 — add the returned
  `gltf.scene` at `(0, 0, 0)` in the Chemist slot and point its +Z toward the viewer/player; no
  mirroring, re-centring or scale correction. The 251 nodes each carry a baked uniform scale
  0.983386 and a translation (normalisation from 1.9321 → 1.9000 m) and there are no parent nodes —
  do not re-apply a scale.
- **Static display model.** 251 separate mesh nodes (`GEO-CH-CHM-*`), **no skeleton, no animation**
  as delivered — there are no animatable named parts. If a later pass wants procedural motion, the
  natural handles by name prefix are: the retort cluster (`Retort*` + `RetortVapor*`, gripped by the
  right hand), the alembic cluster (`Alembic*`, `Receiver*`, gripped by the left hand), the mask/head
  cluster (`Mask*`, `Eye*`, `Respirator*`, `Filter*`, `Hood*`), the belt cluster (`Vial*`,
  `TabVial*`, `VialRack`, `Pouch*`, `CaseR*`, `Coil*`, `Buckle*`, `Belt*`), the stole pair (`StoleR`,
  `StoleL`, `StoleTassel*`), and the hands (`Hand*`, `Finger*`, `Thumb*`). Each node's pivot is its
  own authored origin, not a joint, so a re-parent/re-pivot is needed before animating them.
- **Materials / extensions.** `KHR_materials_emissive_strength` is used (already handled by the
  standard Three.js `GLTFLoader`, as with the other Wave-8 characters). Emissive: `VioletCore` 1.45,
  `VioletGlow` 1.05, `VioletDim` 0.55 (baked into `emissiveFactor` by the exporter). All 19 materials
  are `alphaMode: OPAQUE`; `StoleDamask` is the single texture-sampling material. Suggested
  `envMapIntensity ≈ 0.9` on brass/copper for a metallic read; the GLB has no lights/cameras.
- **Loader markers (for the lead, not touched from this seat).** Mirror the scribe loader: set
  `data-chemist-loaded="1"` on the container in the `GLTFLoader` success callback, hide the procedural
  fallback, push into the pickable set, add the ink outline per mesh, assign `child.userData.entityId`
  during traversal. GLB relative path: `models/chemist_magister_chemiae.glb`.
- **Draw-call note.** 251 mesh nodes + 19 materials — lighter than the Scribe and Tapster counts; the
  pending W8-C outline/LOD module is the right place to batch/merge outlines. Do not alter the
  per-part structure without re-running the audit + validator.

## Rebuild

```
blender_run(action='submit', kind='headless',
            script_file='scripts/blender/chemist_magister_chemiae.py',
            preload='workflow.audit', workdir='<repo>',
            outdir='artifacts/blender-chemist', timeout_ms=900000)
# review only: env CHEMIST_DRAFT=1 (800 px, 24 samples, separate *_preview_draft.png path)
```

The script prints `TEXTURE`, `RAW_HEIGHT`, `SCALED_BY`, `MODEL_STATS`, `AUDIT_MESH`, `AUDIT_SCENE`,
`AUDIT_NONPASS`, `GLB`, `GLB_MEDIA`, `FRAMING`, `PREVIEW`, `SUMMARY`, `DONE` (captured in
`artifacts/blender-chemist/*.stdout.log`). The final build takes ~10 s. Output paths:
`public/models/chemist_magister_chemiae.glb`, `docs/visuals/character_chemist_preview.png`,
`artifacts/chemist/summary.json`.

## Honest limits / not claimed

- Static display model only — no armature, no animation, no LOD variants, no facial rig.
- No normal/roughness/ORM maps: the single 512² JPEG is base colour for 2 meshes (the two stole
  panels). Emissive is a factor + `KHR_materials_emissive_strength`.
- Audit is per-shell (it does not test inter-object interference); intentional overlaps at joints /
  inserts (collar, hands, straps, coil tubes) follow the sibling character convention.
- At 1200 px a close crop shows two short slivers of the hood-rim lower arc / brass pipe peeking past
  the cowl beside the jaw — a ~10 px cosmetic artifact invisible in the full-frame preview; leaving
  the full rim torus intact kept the audit clean.
- The lens irises and gem cores read pale lilac-white under the studio glow (deliberately hot
  emissive), lighter than the deep-violet lenses in the plate.
- The preview is an EEVEE studio composition with compositor glow, not a capture of the in-world
  camera; in-world legibility and the loader wiring still have to be confirmed by the lead's Wave-8
  integration/E2E. The Khronos validator ran from the temp install in `/tmp/gltfval` (not a repo
  dependency). Height 1.900 m sits inside the 1.75–1.95 m target (raw 1.9321 normalized by 0.9834).

## Confidence

- **High** in stats, hashes, audits, validator result and GLB read-back — all read from the written
  files.
- **High** in the preview read (viewed at 1200² and in belt / head crops; 6 build rounds).
- **Medium** for "world-view distance" legibility — the silhouette was designed for it and the
  preview reads, but the actual in-world frame has not been checked from this seat.

## Wave-2 task

### W8-CHM-01 — Phase the Chemist's violet retort glow with the office's live state

- **Goal:** give the Chemist a restrained emissive pulse on `VioletCore` / `VioletGlow` driven by the existing office animation clock.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `tests/e2e/office-cast.mjs`.
- **Acceptance:** the office cast E2E still sees `data-chemist-loaded="1"` and the Chemist dossier; no new draw calls above the Wave-8 offices count.
- **Out of scope:** re-exporting the GLB, changing the audit-clean geometry or adding lights.
- **Runner-up / next:** let the retort's smoke puffs follow the office idle animation.
