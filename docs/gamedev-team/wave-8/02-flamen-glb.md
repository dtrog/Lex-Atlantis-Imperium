# Wave 8 — Flamen Aetheris, Keeper of the Coil (W8-B)

**Seat:** `aether-flamen-glb` · Task `task-40` · built 2026-12-22 · Blender 5.3.1 (headless `blender_run`, DSH dsh-blender-plugin 3.1.0-alpha.2)

## Verdict

**PASS.** Flamen Aetheris is delivered as a static 222-object / 17,096-triangle character GLB, 1.94 m tall, 18 materials, 649,496 bytes, with **both 512×512 textures embedded**. The `workflow.audit` mesh and scene audits are clean (`nonpass=0`) and the Khronos glTF Validator returns **0 errors, 0 warnings, 0 infos, 0 hints**. The 1200×1200 preview was viewed with `read_image` and iterated three times. The GLB loads round-trip and there is no rig, animation or camera in it.

## Files

| File | Detail |
| :--- | :--- |
| `scripts/blender/aether_flamen.py` | Deterministic generator (2,234 lines; no randomness, no clock). sha256 `580d5db88837767e68195fcc4bf148c5e57c6bde161ef9ef423197de69889537`. |
| `public/models/aether_flamen.glb` | Runtime character. **649,496 B** · sha256 `8c7571167a3f49b6ed1f11576e4fcefbd425565c1c854fe0bf85d784600cf488`. |
| `docs/visuals/character_aether_flamen_preview.png` | 1200×1200 RGB PNG (1,519,115 B · sha256 `f00f24d6e8bd8f8aed45ca02980a8d4d1f553ed24b629e6bd97d066ed3513d43`). One 2,225,000-sample EEVEE studio frame, glow in compositor. |
| `docs/gamedev-team/wave-8/02-flamen-glb.md` | This report. |

No other source, world-view, test or docs file was edited; only the four paths above (plus transient `artifacts/aether-flamen-*` job logs/screens).

## Final stats (read back from the written GLB)

| Metric | Value | Target |
| :--- | :--- | :--- |
| Objects / mesh nodes | 222 (all identity-free named `GEO-CH-FLM-*`) | ≤ ~350 |
| Triangles | 17,096 | ≤ ~18,000 |
| Vertices (authored / GLB split) | 8,914 / 10,946 | — |
| Materials | 18 | ≤ 25 |
| Height | **1.94 m** (Y-up; feet exactly on Y = 0) | ~1.8–2.0 m |
| Bounds (glTF, Y-up) | min [-0.3947, 0.0, -0.2734] · max [0.3917, 1.94, 0.3957] | — |
| GLB bytes | 649,496 | ≤ ~700 KB |
| Textures | **2 × 512² JPEG**, embedded in `bufferView`s | optional — done |
| Extensions | `KHR_materials_emissive_strength` (used, not required) | — |
| Rig / animations / cameras / lights | none / none / none / none | static display, same as siblings |
| Materials list | AetherCyan, AetherCyanBright, AetherGlass, BrassBright, BrassGold, BrassPatina, CodexBronze, CopeCharcoal, LeatherChar, LeatherDark, MaskBrass, MaskShadow, OxbloodDeep, OxbloodVelvet, RobeCharcoal, RobeCharcoalDark, StoleDamask, Vellum | — |

Geometry is authored at a raw 1.9975 m and scaled by `k = 0.971214` to 1.94 m (all transforms ride the nodes);
the low gate confirms `min Z = 0.0` (sabaton soles) and top = `HaloNode0` at 1.94 m.

## Design — from the plate to the figure

Source plate: `src/assets/images/lore_sanctuary_aether_1796066304415.jpg` (dark gothic vaults, gilded lamp-ribs with cyan glow, hooded priests in dark charcoal/oxblood vestments at glowing consoles).

- **Silhouette:** tall bell-shaped pleated cassock (10 folds, 32 segments) with an oxblood under-hem peeking below a dark hem band and gilded piping; a dagged charcoal cope with 9 points, gold-trimmed edges and a gold hem; wide sleeves ending in flared bell cuffs; pointed brass sabatons.
- **Head:** deep charcoal cowl with rolled rim, double gold pipe and edge trims; **brass mask** with lobe-shaped face plate, brow ridges, cheek plates, a vertical nose seam, a 3-bar mouth grille, a pointed chin guard, **two round cyan optics with bright brass rims and a cyan third eye** set in a dark lozenge, against a dark oxblood hood void. Head group scale 1.065 so the mask reads inside the cowl.
- **Crown / mitre band:** double torus band at z 1.872 with 8 gothic leaf spikes (front tallest at 0.086), three cyan cabochons.
- **Halo:** thin cyan ring (R 0.185) behind the cowl on a brass outer wheel (R 0.211) with 8 brass nodes and two strut bosses — reads as a cyan arc + gold wheel around the head from the front, fully visible from the back.
- **Collar:** brass gorget ring with 7 radiating leaf-cut points (front 0.08 m, back 0.118 m), studs and a cyan gem.
- **Oxblood stole:** two UV-mapped strips from the collar to the knees with a real **oxblood damask texture**, gold tubular edge trims, cyan embroidered coil roundels, gilded leaf ends and brass tassel beads.
- **Reliquary:** hanging brass lantern on a 3-link chain at the left hip (gothic roof, 4 posts, cyan glass, glowing cyan core, finial).
- **Belt:** leather cincture with gold edges, double-ring coil buckle with cyan core, four bright studs.
- **Codex Aetheris (left hand):** oxblood/brass-bound book with a **gilded-bronze cover texture**, brass corners, spine bands, rails, clasp, oxblood bookmark ribbon, a gilded coil emblem (two rings, core, 4 rays) over the cover, five glowing cyan glyph bars, and bright cyan page-block edges.
- **Hands / arms:** right arm raised in a two-finger benediction (brass thumb, index, middle; folded ring/little; knuckle cyan gem); left hand cradles the codex from below (palm, wrist, four fingers, thumb). The right shoulder cuff shows the oxblood ring inside the brass rim.
- **Three-quarter studio:** 1200², 62 mm lens, camera direction `(0.42, -1.0, 0.255)`, AgX Medium High Contrast, 64 EEVEE samples, gold key, cool fill, warm + cool rims, dedicated codex key/bounce, Fog Glow threshold 0.9 / size 7.5 / strength 0.26.

## Texture embedding — YES

Both textures come from the repo's generated sheets, cropped, resized and re-encoded inside Blender, then embedded by the glTF exporter:

| glTF image | source crop | 512² JPEG | used by | texture index |
| :--- | :--- | :--- | :--- | :---: |
| `AE_FLM_gilded_bronze` | `public/textures/gilded_bronze.jpg` (16, 16, 478, 478) | 77,395 B | `MAT-AE-FLM-CodexBronze` → `GEO-CH-FLM-CodexCover` | 0 |
| `AE_FLM_oxblood_damask` | `public/textures/oxblood_damask.jpg` (0, 0, 512, 512) | 84,222 B | `MAT-AE-FLM-StoleDamask` → `GEO-CH-FLM-StoleL`, `GEO-CH-FLM-StoleR` | 1 |

- `inspect_texture_embedding` on the written GLB: `allImagesEmbedded: true`, 2 images (mimeType `image/jpeg`, `bufferView` present, no `uri`), 2 textures, 1 sampler (magFilter 9729 / minFilter 9987), 2 textured materials; `TEXCOORD_0` is present on exactly 3 meshes (`GEO-CH-FLM-CodexCover`, `GEO-CH-FLM-StoleL`, `GEO-CH-FLM-StoleR`) — other meshes carry no UVs and pay no texcoord bytes.
- Export flags that make this work: `export_texcoords=True`, `export_image_format="AUTO"`, `export_jpeg_quality=80` (still `export_extras=True`, `export_apply=True`, `export_yup=True`, `use_selection=True`).
- Stole UVs tile the crop 0.150 m per repeat along the ribbon (`ribbon_uv`), codex cover UVs are a planar XZ projection (`planar_uv_xz`) so the greek-key border, laurel ring and aquila read whole.

## Audit & validation — actual results

**`workflow.audit` mesh (character only, `self_intersect=true`) — `pass`, `clean=True`, `nonpass=0`:**
222 objects · 17,096 tris · boundary_edges 0 · nonmanifold_edges 0 · degenerate_faces 0 · loose_verts 0 · self_intersections 0 · normals_inverted 0 · out_of_bounds 0 · empty_objects 0 · loose_edges 0 · normals_unknown 0 · normals_checked 222 · normals_multi_shell 0 · analysis_incomplete 0.

**`workflow.audit` scene (character + studio, `summary_only=true`) — `pass`, `clean=True`:**
223 objects · 17,292 tris · same 0s across all categories · normals_checked 223.

**GLB checks (written file, after the embedded `asset.extras.aetherFlamen` manifest was injected):**
- `inspect_glb`: glbVersion 2, generator Khronos glTF Blender I/O v5.3.43, 222 nodes / 222 mesh nodes / 222 meshes, 18 materials, 0 animations, 0 skins, 0 cameras, `KHR_materials_emissive_strength` used and not required; worldBoundsYUp min [-0.3947, 0, -0.2734] max [0.3917, 1.94, 0.3957].
- `validate_glb_structure`: `ok: true`, problems `[]` — json chunk 168,936 B, bin chunk 480,532 B, 2 images, 2 textures.
- **Khronos glTF Validator 2.0.0-dev.3.10** (npm `gltf-validator`, run from `/tmp/gltfval`, not added to the repo): `numErrors 0, numWarnings 0, numInfos 0, numHints 0, messages []`.
- **Round-trip import** of the written GLB into a fresh Blender scene: `ok: true`, 222 objects, 222 meshes, 17,096 tris, 18 materials, images `["AE_FLM_gilded_bronze", "AE_FLM_oxblood_damask"]`.
- Camera framing gate: `dist=3.654`, `worst_ndc=0.950`, `behind=0` (all vertices inside the 1200² frame).
- `asset.extras.aetherFlamen` carries: asset/title, generator path, Blender version, objects, vertices, triangles, heightM, materials count, `textureEmbedded: true`, texture image names, `coordinateSystem: "glTF Y-up; faces +Z; origin at feet on ground"`, `units: "metres"`, `rig: "none (static display model)"`.

Audit scope note (same convention as `chancery_scribe`, `nocturne_tapster`, `civic_characters`): checks are per closed shell; rigid parts are separate closed objects that overlap at joints by design. No inter-object interference test is claimed.

## Preview review & iterations

Final preview: `docs/visuals/character_aether_flamen_preview.png` — viewed at 1200×1200 with `read_image`, plus 360 px head/codex crops.
Drafts rendered at 800²/24 samples and reviewed (front-left, front-right, and back via `AETHER_CAM`): the back is clean (dagged gold-trimmed cope edge, back seam, halo, crown, belt), the opposite three-quarter confirms the mask, codex spine and reliquary read from both sides.

Changes after review:
1. **Charcoal contrast** — robe 0.030→0.024, robe_dark 0.012→0.010, cope 0.048→0.037 (deepened slate→charcoal so gold and cyan carry the read).
2. **Face** — added a dark oxblood `HoodVoid` behind the mask, scaled the head group 1.065×; the mask now fills the cowl opening and the cyan optics pop.
3. **Chin** — lowered/shrunk `NeckCowl` so it no longer buries the lower mask; the 3-bar mouth grille and chin guard are now visible.
4. **Codex** — glyph bars `cyan_dim`→`cyan`, page-block edges `cyan`→`cyan_bright`; glow size 7.0→7.5, strength 0.20→0.26. The "luminous" read is clear at 1200².
5. **Oxblood** — 0.170→0.112 red so the under-hem, cuff rings and bookmark read as oxblood rather than salmon under the warm rim.
6. Grounding fix: sabaton toe leaf raised (was −0.0044 m); height band 1.90–1.99 m so the raw 1.9975 m gets normalised to 1.94 m.

## What is strong (keep)

- Readable, distinct silhouette: 8-spike mitre band, halo wheel, collar rays, dagged cope, pointed stole ends and the big glowing codex — recognisable as the plate's machine-priest at world-view distance.
- The brass/charcoal/oxblood/cyan colour hierarchy matches the Sanctuarium plate and the other characters' material language (`MAT-AE-FLM-*` names, metallic brass, emissive `AetherCyan` family).
- Both embeds survived export without a single extra texcoord on the other 219 meshes; the GLB stays 50 KB under budget.
- Deterministic: fixed constants only; rebuild is ~12 s.

## Integration notes

- **Root:** origin at the feet on the ground plane, centred on X (0), **faces +Z in glTF** (Blender faces −Y). Height 1.94 m, scale 1.0 — no offset, rotation or scale correction required; add the returned `gltf.scene` at `position (0,0,0)` into the already-declared `aether_flamen_slot` (its `rotation.y = 0.06` already points it toward the walkway).
- **Marker suggestion:** set **`data-aether-flamen-loaded="1"`** on `containerRef.current` only inside the GLTFLoader success callback (mirrors `data-scribe-loaded="1"`); keep the procedural councillor fallback + its label on error, swap `aetherFlamenFallback.root.visible = false` and remove its label on success, push the model into `staticPickables`, update `runtimeRef.current.pickableObjects`, call `addInkOutline(model)` and `renderOnceRef.current?.()`.
- **Per-mesh material tweak:** `envMapIntensity = 0.9` on `MeshStandardMaterial`s, a note that the emissive `AetherCyan*` materials use `KHR_materials_emissive_strength` — the standard Three.js GLTFLoader already handles that extension (same as siblings).
- **Pick/label:** the 222 nodes are independent and ungrouped (222 mesh nodes); `child.userData.entityId` should be assigned in traversal as the scribe loader does. `userData` extras on the GLB root carry the manifest at `asset.extras.aetherFlamen`.
- **Draw-call note:** 222 separate mesh nodes + 18 materials (same convention as `chancery_scribe` 358 nodes / 21 materials). `addInkOutline` adds per-mesh outline work — the pending W8-C outline/LOD module is the right place to batch or merge this; do not alter the GLB's per-part structure without checking the validator again.

## Rebuild

```
blender_run(action='submit', kind='headless',
            script_file='scripts/blender/aether_flamen.py',
            preload='workflow.audit', workdir='<repo>',
            outdir='artifacts/aether-flamen-run')
# review only: env AETHER_DRAFT=1 (800 px, 24 spp, artifacts/aether-flamen-draft/)
# alternate angle only: env AETHER_CAM='x,y,z'
```

The script prints `MODEL_STATS`, `AUDIT_MESH`, `AUDIT_SCENE`, `TEXTURE_EMBEDDING`, `GLB_STRUCTURE`, `GLB_ROUNDTRIP`, `FLAMEN_MANIFEST_JSON` and `SUMMARY`; the manifest JSON it printed for this build was captured in `artifacts/aether-flamen-run/*.stdout.log` (the committed deliverable is the embedded `asset.extras` copy, since the write scope did not include `docs/blender/`).

## Honest limits / not claimed

- Static display model only — no armature, no animation, no LOD variants.
- No normal/roughness/ORM texture maps; the two 512² JPEGs are base-colour only. Emissive values are factors (`KHR_materials_emissive_strength`), which is what the bloom reads.
- 17,096 tris is 94% of the ~18k budget and 649,496 B is 93% of the ~700 KB budget; any further embellishment needs a trim first.
- Audit is per-shell and does not test inter-object interference; intentional overlaps at joints/inserts follow the sibling character convention.
- The preview is an EEVEE studio composition, not a capture of the in-world camera; in-world visibility still has to be confirmed by the lead's Wave-8 integration E2E.
- The Khronos validator was run from a temp install and is not a repo dependency.

## Confidence

- **High** in stats, hashes, audits, validator result and round-trip — all read back from the written files.
- **High** in the preview read (viewed 4 times, three camera angles, head/codex crops).
- **Medium** for "world-view distance" legibility — the silhouette was designed for it and the preview reads, but the actual in-world frame has not been checked from this seat.

## Wave-2 task

### W8-FLA-01 — Add a cheap in-world halo counter-rotation for the Flamen

- **Goal:** animate the existing halo/crescent back-ring as a slow idle beat in the world view without touching the exported GLB.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `src/game/aetherSanctuaryStory.ts`.
- **Acceptance:** `aether-sanctuary.mjs` still passes, the Flamen stays in frame, and the offices/overview perf captures do not regress above their Wave-8 counts.
- **Out of scope:** re-export, retopology, a new texture or rig.
- **Runner-up / next:** pulse the Codex core jewel through its existing emissive material.
