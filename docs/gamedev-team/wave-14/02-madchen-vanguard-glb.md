# Wave 14 — Mädchen Vanguard, Officer of the Vanguard (W14-MADCHEN-GLB)

**Seat:** `madchen-glb` · Task `task-58` · built 2026-12-22 · Blender 5.3.1 (headless `blender_run`, DSH dsh-blender-plugin 3.1.0-alpha.2)

## Verdict

**PASS.** The adult Atlantis Mädchen Vanguard is delivered as a static 387-object / 23,716-triangle character GLB, 1.8629 m tall, 23 materials, 635,780 bytes, with **no textures** (all PBR factors). `workflow.audit` mesh and scene audits are clean (`nonpass=0`, 0 self-intersections), the Khronos glTF Validator reports **0 errors, 0 warnings, 0 infos, 0 hints**, and the GLB round-trips in Blender with identical counts and bounds. The 1200×1200 preview was viewed with `read_image` and the model was iterated four times (three 800² drafts incl. a back view + the final 1200² render).

## Files

| File | Detail |
| :--- | :--- |
| `scripts/blender/madchen_vanguard.py` | Deterministic generator (2,168 lines; fixed constants only, no randomness, no clock). 93,497 B · sha256 `7485a3403311e1dd582ba42b670dde7ae68d06bcf417e6a72a526371d3e28e5b`. |
| `public/models/madchen_vanguard.glb` | Runtime character. **635,780 B** · sha256 `accaaa1b16b6c275db1d72866d8e17628585b26bfb4cf816ac1b2dcc1a805250`. |
| `docs/visuals/character_madchen_vanguard_preview.png` | 1200×1200 8-bit RGB PNG, 1,475,578 B · sha256 `79bb1523d83263ec2b0a7d0b33412ce65e7c88f74391f5e9c16db1448d76318e`. EEVEE, 64 samples, Fog Glow compositor. |
| `docs/gamedev-team/wave-14/02-madchen-vanguard-glb.md` | This report. |

Only these four paths were written (plus transient files under `artifacts/madchen-vanguard/`: part sources, run logs, drafts, `manifest.json`, `khronos-validator.json`). No world view, game code, test, README, timeline or other doc was touched; no commit.

## Final stats (read back from the written GLB)

| Metric | Value | Target |
| :--- | :--- | :--- |
| Mesh nodes / meshes | 387 (all named `GEO-CH-MAD-*`) | ≤ 400 |
| Triangles | 23,716 | ≤ 25,000 |
| Vertices (authored / GLB split) | 12,558 / 13,638 | — |
| Materials | 23 (`MAT-MA-VGD-*`) | ≤ 26 |
| Height | **1.8629 m** (in band 1.84–1.90, no rescale needed) | 1.84–1.90 m |
| Bounds (glTF, Y-up) | min [-0.345, 0.0, -0.6764] · max [0.451, 1.8629, 0.2389] | — |
| Origin / facing | feet on Y=0 (`SoleL/R` = 0.0), body axis on X=Z=0, **faces +Z** unrotated; sword in the character's left hand (+X); holo ring behind (-Z) | — |
| GLB bytes | 635,780 (JSON chunk 260,296 · BIN chunk 375,456) | < ~1.2 MB |
| Textures | **none** — `imageCount 0`, `textureCount 0`, `meshesWithTexcoord0 0`, `allImagesEmbedded: true` | none or 1×512² |
| Extensions | `KHR_materials_emissive_strength` (used, not required); no lights extension | — |
| Rig / animations / skins / cameras | none / none / none / none | static model |
| Top / lowest object | `CrownBraid-08a` 1.8629 m / `SoleL`, `SoleR` 0.0 m | — |
| Generator | Khronos glTF Blender I/O v5.3.43; 213 nodes carry authored TRS | — |

Materials: BladeFuller, BladeSteel, BrassGuard, CoatInkWool, CoatLining, CrimsonDeep, CrimsonSash, EyeWhite, GoldBraid, GoldBright, GoldShadow, HairBraid, HairDark, HoloCyan, HoloCyanBright, HoloCyanDim, IrisGrey, LeatherBlack, LeatherCalf, Lips, PupilBrow, Skin, TrouserCharcoal.

Export flags: `export_format="GLB"`, `export_yup=True`, `export_apply=True`, `use_selection=True`, `export_materials="EXPORT"`, `export_normals=True`, `export_animations=False`, `export_cameras=False`, `export_lights=False`, `export_extras=True` (character objects only; the studio is never selected).

## Design — from the plate to the figure

Source plate: `src/assets/images/lore_atlantis_madchen_vanguard.jpg` (2720×1530; adult vanguard officer at centre, cyan holo circles over the city behind her). Adult elite only; no age cues, no sexualisation.

- **Silhouette:** long ink-black military coat — fitted double-breasted bodice (two columns of six gold buttons, gold frog bars, placket, gold side/back seams), **high standing collar** open at the front (27°–333°) with double gold rim, edge piping and studs over a gold stock, flared A-line skirt from waist to mid-shin with a 12° front split showing crimson lining and gold piping, hem trims, front-edge knots.
- **Gold shoulder honours:** **gold fringed epaulettes** (tilted pad, bright rim, plate, boss, crescent stud and 14 bullion tassels with bead heads each) plus a double **aiguillette** cord swept from the left epaulette to the chest buttons.
- **Crimson sash:** pleated crimson band at the waist with gold thread rings, round brass buckle (frame, plate, winged boss), deep-crimson fold, and two crimson tails with gold band + fringe hanging at the left hip.
- **Sword (left hand, point-down):** straight tapering steel blade with fuller (toe at 0.185 m above ground), brass crossguard with langet, quillons with knobs and a knuckle bow, leather-wrapped grip with three gold rings and ferrules, brass pommel with knob. Left gauntlet wraps fingers around the grip; right hand rests at the hip beside a leather **hip pouch** with flap, stud and strap.
- **Head:** stylized adult face at the house fidelity (almond eyes with socket, sclera, teal-grey iris, pupil, glint, lash lines and brows; leaf nose; lips; chin; ears), dark hair cap with bun and parted waves, a **coronet braid** of 17 two-strand plaited bead pairs arcing over the head, a **long side braid** of 21 plaited pairs over the left shoulder to mid-chest with a gold tie, tail and tip, and an **11-leaf brass laurel diadem** over the brow with a small cyan gem.
- **Cyan holo ring (one):** emissive ellipse R 0.32 m centred 0.38 m behind the torso at 1.70 m, tilted 24° — bright outer torus, two dim inner rings, 8 bright nodes and 8 tick dashes. Subtle from the front (halo arc behind the head/shoulder), full ring visible from behind.
- **Boots / gauntlets:** long dark leather boots (shaft to 0.57 m, folded cuff with gold rim, strap + gold buckle at 0.365 m, toe cap, sole) and black leather gauntlets with gold rims and chevrons.
- **Materials:** 23 Principled PBR factor materials (ink wool, black leather, dark hair, gold/brass family, crimson, steel, skin, emissive cyan family only). No textures, no UVs exported; emission strengths 2.2 / 4.5 / 1.0.
- **Studio:** 1200², 62 mm lens, camera direction `(0.42, -1.0, 0.255)` (three-quarter from the character's left), AgX Medium High Contrast, 64 EEVEE samples, Fog Glow threshold 0.9 / size 7.0 / strength 0.30, 8 area lights, dark blue-grey cyclorama.

## Audit & validation — actual results

- **`workflow.audit` mesh** (character only, `self_intersect=true`) — **pass, clean=True, nonpass=0**: 387 objects · 23,716 tris · boundary_edges 0 · nonmanifold_edges 0 · degenerate_faces 0 · loose_verts 0 · self_intersections 0 · normals_inverted 0 · out_of_bounds 0 · empty_objects 0 · loose_edges 0 · normals_unknown 0 · normals_checked 387 · normals_multi_shell 0 · analysis_incomplete 0.
- **`workflow.audit` scene** (character + studio, `summary_only=true`) — **pass, clean=True**: 388 objects · 23,912 tris · same zeros · normals_checked 388.
- **Khronos glTF Validator 2.0.0-dev.3.10** (npm `gltf-validator`, run from `/tmp/gltfval`, not a repo dependency) on the final GLB: `numErrors 0, numWarnings 0, numInfos 0, numHints 0, messages [], truncated false`.
- **`validate_glb_structure`** (own read-back): ok, problems `[]`; 387 nodes / 387 meshes / 23 materials / 0 images / 0 textures; GLB structure check passes.
- **Texture embedding check:** `imageCount 0`, `allImagesEmbedded: true` (vacuously — nothing to embed), no UVs on any mesh.
- **Round-trip import** of the written GLB into a fresh Blender scene: `ok: true`, 387 objects / 387 meshes, 23,716 tris, 23 materials, images `[]`; Blender Z-up bounds min [-0.345, -0.2389, 0.0] max [0.451, 0.6764, 1.8629], height 1.8629.
- **Camera framing gate:** dist 3.649, worst_ndc 0.955, behind 0 (all vertices inside the 1200² frame).
- `asset.extras.madchenVanguard` in the GLB carries asset/title/generator/Blender version/objects/vertices/triangles/heightM/materials/textureEmbedded:false/coordinateSystem/units/rig.
- Audit scope note (sibling convention): checks are per closed shell; rigid parts are separate closed objects overlapping at joints by design. No inter-object interference test is claimed.

## Preview review & iterations

1. **Draft 1** (800², 24 spp): silhouette read at first pass, but the audit failed — the two continuous gold sash-thread tubes were closed by repeating their first point, giving 2 self-intersections each. Crimson read salmon, skin was blown pale, the diadem was buried in the hair cap, boots barely showed under the hem, and the holo ring sat 0.43 m behind.
2. **Draft 2:** added a `closed_tube` helper (no duplicate seam) → audit pass, 0 self-intersections; crimson darkened (0.30→0.21 red), skin darkened (0.60→0.50) and the face key light cut 46→26 W; hem raised 0.265→0.30 m with the front split widened 9°→12° and the boot strap lowered to 0.365 m; hair cap lowered and the diadem lifted 1.788→1.812 m with 0.052 m leaves; holo ring brought closer (0.43→0.38 m behind). The laurel now read, but like a tall tiara.
3. **Back view** (`MADCHEN_CAM='-0.45,1.0,0.30'`, 800²): clean from behind — back seam, sash wrap, epaulette fringe curtain, full cyan ring, no holes or stray faces.
4. **Final** (1200², 64 spp): leaf lift 0.052→0.040 and span ±64°→±58° (smaller, wreath-like diadem), eye sclera dimmed and eye/iris slightly reduced (calmer expression). Final preview inspected at 1200×1200 with `read_image`: the high collar, two button columns, aiguillette, fringed epaulettes, crimson sash with buckle and tails, coronet + side braid, laurel diadem, gauntlets, long boots, point-down sword with brass guard and the cyan holo ring all read from the front 3/4.

## Integration notes

- Add `gltf.scene` at `(0,0,0)` with `rotation.y = 0` — the asset is already feet-on-Y=0, body-centred and **faces +Z**; only the lead's slot placement is needed. If a bbox-centred pivot is wanted, note the bbox centre is (0.053, y, -0.219) because the sword (+X) and the holo ring (-Z) extend past the body axis.
- Emissive cyan uses the standard optional `KHR_materials_emissive_strength` (Three.js GLTFLoader handles it, same as siblings); bump `envMapIntensity` on the gold/steel materials if the world env is dim. No textures to load or dispose.
- 387 separate mesh nodes → 387 draw calls before any batching; the outline/LOD merger is the right place to thin this if the world slot needs it.

## Rebuild

```
blender_run(action='submit', kind='headless',
            script_file='scripts/blender/madchen_vanguard.py',
            preload='workflow.audit', workdir='<repo>',
            outdir='artifacts/madchen-vanguard/run4-final')
# review only : env MADCHEN_DRAFT=1  -> 800 px / 24 spp into artifacts/madchen-vanguard/draft_preview.png
# alt camera  : env MADCHEN_CAM='x,y,z' (e.g. '-0.45,1.0,0.30' for the back)
```

The script prints `MODEL_STATS`, `AUDIT_MESH`, `AUDIT_SCENE`, `TEXTURE_EMBEDDING`, `GLB_STRUCTURE`, `GLB_ROUNDTRIP`, `MADCHEN_MANIFEST_JSON`, `SUMMARY` and hard-fails on height, triangle, object, material, grounding, structure or framing violations. Rebuild time ≈ 9.4 s.

## Honest limits / not claimed

- Static display model only — no armature, no animation, no LOD variants. Face and hands are stylized representative geometry (no facial rig, no hair strands, no finger rig), at the fidelity of the sibling characters; not a 1:1 likeness of the illustrated plate.
- 387 objects is 97% of the 400 cap and 23,716 tris is 95% of the 25k budget — little headroom for additions without merging/decimating first.
- No textures/UVs and no normal/roughness/ORM maps; all look is from PBR factors plus emissive cyan.
- Bounds are not symmetric around the origin (body axis is; sword and holo ring extend the bbox — centre X 0.053, Z −0.219).
- Audit is per closed shell and does not test inter-object interference; intentional overlaps at joints/inserts follow the sibling convention.
- The preview is an EEVEE studio composition, not an in-world capture. World-slot placement, training-yard set, lighting in the actual scene and attachment wiring were left to the lead per brief and were **not** verified from this seat. No lint/tests were run here because no TypeScript/game code was changed.
- Khronos validator was run from a temp install (`/tmp/gltfval`), not added to the repo.
