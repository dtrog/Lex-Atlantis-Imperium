# Wave 8 — Seat 09: Eugenicist GLB (Magister Generis rebuilt)

## Verdict
**PASS.** The Eugenicist — Magister Generis — is rebuilt from the portrait plate as new
files and every numeric target is met: **332 objects · 16,802 tris · 22 materials ·
1.8493 m · 697,484 B GLB · 2 embedded 512px textures · mesh audit pass · scene audit pass**.
The new model is a clear step up from the old Magister: it moves from a red robe + round cap
to the plate's **dark green-grey outer robe over a damask-woven oxblood stole**, adds the
**round teal monocle lens with thin brass spectacles**, a **brass-framed skull clasp**, a
**crane charm and vial charm on the hip**, a doubled brow band and a silver swept quiff; the
calipers, open ledger, hands and old-man face are preserved and sharpened. Old Magister
files, tests and `ImperiumWorld3DView.tsx` were not touched.

## Deliverables (all new files)
| File | Bytes | SHA-256 (short) |
| :--- | ---: | :--- |
| `public/models/eugenicist_magister_generis.glb` | 697,484 | `2b8e00ae35978805…` |
| `scripts/blender/eugenicist_magister_generis.py` | 104,276 | `ef8300fe76f5f630…` |
| `docs/visuals/character_eugenicist_preview.png` (1200×1200, 64 samples) | 1,555,291 | `65a7cba8aa65188f…` |
| `scripts/blender/textures/char_eugenicist_oxblood_damask.jpg` (512², 45,191 B) | 45,191 | `93775a0116268b7b…` |
| `scripts/blender/textures/char_eugenicist_robe_damask.jpg` (512², 21,776 B) | 21,776 | `d5165399a5e8720a…` |
| `docs/gamedev-team/wave-8/09-eugenicist-glb.md` | this report | — |

Full hashes: GLB `2b8e00ae35978805fc4f6ebe0432e37bb8ff129585e70bf67846e5a8e02cb501`;
preview `65a7cba8aa65188f29e1e79bc908215d08a920bea0c04f49774cd28b86e6bfe5`;
script `ef8300fe76f5f6305cc1d1f945cb07f73e3fe8f68172b6a179778d84c896f49d`;
oxblood `93775a0116268b7b575e19e2bd3112233c4a5f393bfad27c32b8da0b868cf594`;
robe `d5165399a5e8720a56e5be912e5d91f4793f9d2313375b39ef4154a134643ab5`.

## Evidence inspected
- Plates read with `read_image`: `src/assets/images/office_eugenicist_magister_generis.jpg`
  (gaunt grey-haired scholar, brass brow band + round monocle, thin spectacles, green-grey
  outer robe over oxblood stole, brass calipers + open authorisation frame, brass vials).
- Old asset read with `read_image`: `docs/visuals/character_magister_preview.png`; old
  generator `scripts/blender/magister_generis.py`; old manifest
  `docs/blender/magister_generis_manifest.json` (objects 330, verts 8,244, tris 15,448,
  16 materials, height 1.7962 m, GLB 557,428 B, sha `324de882197c5e8d…`, mesh/scene pass).
- Skills loaded: `lex-blender-world-art`, `blender-modeling`, `lex-gamedev-team`.
- Build: shared-queue headless jobs, `blender_run(action='submit', kind='headless',
  script_file='scripts/blender/eugenicist_magister_generis.py', preload='workflow.audit',
  outdir='artifacts/blender-eugenicist')` — draft job `job-b11a1784-…` (`EUGENICIST_DRAFT=1`,
  800 px/24 spp), final jobs `job-276a0910-…`, then `job-cb2eaef8-…` (exact bytes below).
  Logs: `artifacts/blender-eugenicist/*job-cb2eaef8*.stdout.log`.
- GLB re-parsed independently with Python (`struct` + `json`): magic `glTF`, version 2,
  declared length = 697,484 = file size, JSON chunk 242,540 B, BIN chunk 454,916 B;
  1 scene, 332 nodes, 332 meshes, 22 materials, 2 textures, 2 images, 1 sampler (linear,
  mipmap); 5 primitives carry `TEXCOORD_0`; 0 animations, 0 skins, 0 cameras;
  `extensionsUsed: ["KHR_materials_emissive_strength"]`.
- Old files re-stat'ed after the build: `public/models/magister_generis.glb` 557,428 B,
  mtime 00:05; `scripts/blender/magister_generis.py` 102,504 B, mtime 00:04; old preview and
  manifest unchanged; old GLB sha `324de882197c5e8d…`.

## Model metrics vs targets and the old Magister
| Metric | Target | Old Magister | New Eugenicist | Verdict |
| :--- | :--- | ---: | ---: | :---: |
| Objects | ≤ ~360 | 330 | **332** | pass |
| Triangles | ≤ ~18k | 15,448 | **16,802** | pass |
| Vertices | — | 8,244 | 8,961 | — |
| Materials | ≤ 25 | 16 | **22** | pass |
| Textures / images | (embed encouraged) | 0 / 0 | **2 / 2** (JPEG, 66,967 B embedded) | pass |
| Height | 1.80–1.95 m | 1.7962 | **1.8493** | pass |
| GLB bytes | ≤ ~700 KB | 557,428 | **697,484** | pass |
| Bounds size (x,y,z) | — | 0.7606 × 0.7279 × 1.7962 | 0.7606 × 0.7358 × 1.8493 | — |
| minZ (grounding) | 0.0 | 0.0 | **0.0** | pass |
| Mesh audit | pass | pass | **pass** (0 nonpass of 332) | pass |

## What changed (plate-driven rebuild)
- **Robe colour & layering** — cassock is now dark green-grey wool; the open outer robe
  (Mantle) was lengthened from the waist to the knee (down to z 0.540, 338 mm half-width at
  the hem), with an 8 mm oxblood facing band down each front edge and an oxblood hood
  lining. Brass hem piping + edge piping and four pale-cyan hem studs mark the hem.
- **Oxblood damask stole** — replaces the old narrow red placket: a real ribbon down the
  centre front from z 1.548 to 0.280, widening to 150 mm at the foot, with brass piping on
  both edges, three signet studs up top, two bar clasps with cyan pins, six lower studs, a
  brass end bar with two drop tassels, and the **brass-framed skull clasp** (9 prims, scale
  0.62, bone skull + dark sockets + brass rim) at z 1.366.
- **Monocle & spectacles** — monocle lens enlarged from r 30.5 mm to **r 37.5 mm** and now
  uses the emissive pale-teal `MAT-CH-EUG-MonocleLens` (stronger glow than the old cyan
  glass); ring, iris ring, pupil, glint, knob and arm repositioned around it. New **thin
  brass spectacles** on the clear left eye: rim torus, bridge, temple arm to the ear, latch
  (4 objects).
- **Crane & vial charms** — hip chain now ends in a flat **brass crane pendant** (ring, bail,
  body, S-neck, head, beak, wing, tail, leg, foot = 10 objects) at the right-front hip, with
  a small cyan **vial charm** on a short chain beside it; the holster with two cyan vials on
  the belt is kept.
- **Head** — raised to 1.700 m centre (nod 9°, yaw 8°), neck lengthened; cheeks gaunter;
  swept hair cap widened (0.086 × 0.096 × 0.066), a single swept-back silver quiff + crown
  lock replace the old top locks (the blocky first-pass quiff was dialled back after
  viewing the draft preview).
- **Belt / collar / brooches** — oxblood standing collar with brass top trim, edge trim and
  studs; brass rosette brooches with cyan gems on both lapels; the cotton/relics cleanup
  leaves the belt, buckle, vials and book intact.
- **Calipers** scaled ×1.10 about the existing pivot (`CAL_SCALE`), so the hinge, legs,
  vernier bar and slider read more clearly against the larger stole.
- **Embedded textures** — `char_eugenicist_oxblood_damask.jpg` is a 512² crop
  (250,250–762,762) of `scripts/blender/textures/generated/oxblood_damask.jpg` (JPEG q40,
  45,191 B). `char_eugenicist_robe_damask.jpg` is the same crop converted to a dark
  green-grey tonal brocade (JPEG q80, 21,776 B). Both are wired as Image Texture →
  Base Color on `MAT-CH-EUG-OxbloodDamask` / `MAT-CH-EUG-RobeDamask`. The script
  box-projects world-space UVs (2.4 tiles/m robe, 3.6 tiles/m stole) onto the 5 objects
  that use them (Cassock, Mantle, MantleFacingL/R, Stole). `EUGENICIST_NOTEX=1` falls back
  to the procedural `MAT-CH-EUG-Oxblood` / `MAT-CH-EUG-Robe` colours; the script guards
  the texture load in a try/except.
- Unchanged in spirit from the old build: gaunt face volumes, brow band + crown arc + index
  plate, long hooked nose, open Bloodline Ledger with cyan sigil and redactions, skull
  finial, blood-drop red bookmark, the hands and boots.

## Audit & verification
- `AUDIT_MESH pass clean=True` — 332 objects, 16,802 tris, 0 boundary edges, 0 non-manifold
  edges, 0 degenerate faces, 0 loose verts, 0 self-intersections, 0 inverted normals,
  0 out-of-bounds, 0 empty objects, normals checked on all 332.
- `AUDIT_SCENE pass clean=True` — 333 objects (character + studio cyc), 16,998 tris, all
  counters 0.
- In-script `inspect_glb` re-reads POSITION buffers + node TRS: glTF 2, 332 mesh nodes,
  16,802 tris (matches the Blender tally), bounds Y-up.
- `CAMERA_FIT dist=3.490 worst_ndc=0.942 behind=0` — whole character in frame.
- Embedded images confirmed inside the GLB: `char_eugenicist_robe_damask` (image/jpeg,
  21,776 B, bufferView 156) and `char_eugenicist_oxblood_damask` (image/jpeg, 45,191 B,
  bufferView 437); textures 0→image 0, 1→image 1; both `baseColorTexture` entries present.
- All in-script targets printed PASS: objects≤360, tris≤18000, glb≤700KB, materials≤25,
  height 1.80–1.95, grounded, valid_glb, mesh_audit_pass, preview_ok, preview_1200.
- Preview reviewed at 1200² and at 3× crops (head, chest, hip) with `read_image` against the
  old preview and the plate; first draft (800 px) led to two fixes — softer quiff, and the
  stole skull raised from 1.326 to 1.366 so it no longer crowds the ledger skull — and a
  texture re-encode to bring the GLB under 700,000 B.
- Old GLB/script/preview/manifest were only read; their size, sha and mtimes are unchanged.
  No tests, docs guides, `ImperiumWorld3DView.tsx` or other GLBs were edited.

## Findings & honest limits
| ID | Sev | Evidence | Impact | Fix / note |
| :--- | :---: | :--- | :--- | :--- |
| N-01 | P2 | Preview: two skulls (stole clasp at z 1.366 + ledger finial) sit ~8 cm apart | Slightly busy chest read; the smaller brass-rimmed clasp is deliberate iconography | Lead can keep; removing `StoleSkull` is a 9-object edit if a single skull is preferred |
| N-02 | P2 | 332 render meshes in GLB | If the world view calls `addInkOutline(magister)` on the swap, expect ~300+ extra outline draws | See integration notes; outline cost is the known Wave-7 budget topic |
| N-03 | P3 | Textures are box-projected, not unwrapped | Brocade motif crosses seams on Mantle/Cassock at steep curvature | Acceptable at game distance; a UV unwrap is a future polish |
| N-04 | P3 | Oxblood JPEG is q40; gold pattern still reads clean at 512² and 3× zoom | Byte budget forced the re-encode | Could raise to q60 if ~5 KB more is available |
| N-05 | P3 | No Khronos `gltf-validator` binary was run | Third-party validator not exercised | Structural check done in-script + independent Python parse (chunks, counts, attributes, images) |
| N-06 | P3 | New script derives from the old generator; no manifest JSON is written | `magisterAsset.test.ts` stays pinned to the old manifest | Integration should add a new manifest/test; do not overwrite old files |
| N-07 | P3 | Static rigid shells overlap at joints by design (same convention as old) | `audit_mesh` is per shell, not inter-object interference | Documented; unchanged from old |

Other limits (same family as old): stylised low/mid-poly interpretation — silhouette,
palette and iconography matched, not a portrait likeness; static display model, no skeleton,
rig, armature or animation; preview studio floor/backdrop/lights are not in the GLB; cyan
vials and sigils are emissive glass accents, not transparent glass.

## Integration notes (for the lead; nothing wired by this seat)
- Runtime path: `/models/eugenicist_magister_generis.glb`; keep
  `/models/magister_generis.glb` as the fallback until the swap is tested.
- Load with `GLTFLoader` exactly as the Magister block (`ImperiumWorld3DView.tsx:2552–2585`),
  then `name = 'eugenicist_magister_generis_glb'`, set a distinct attribute
  (`data-eugenicist-loaded="1"`) and dispose on unmount. Coordinates: origin at feet centre
  on z=0 ground (Blender); glTF is Y-up, character faces +Z (Blender −Y); the old placement
  `position.set(meta.x + 0.32, 0.16, meta.z + 0.28); rotation.y = -0.28` still fits — the
  new figure is the same width (0.7606 m) and 5.3 cm taller (1.8493 m).
- Node names: all 332 mesh nodes are prefixed `GEO-CH-EUG-` (`GEO-CH-EUG-HeadBand`,
  `…CalPivotBoss`, `…LedgerSkull`, `…MonocleLens`, `…CraneBody`, `…Stole`, `…Collar`, …).
  Materials are all `MAT-CH-EUG-*`; emissive via `KHR_materials_emissive_strength`.
- New material names for any palette/lighting check: `MAT-CH-EUG-RobeDamask`,
  `MAT-CH-EUG-OxbloodDamask` (textured), the 20 others as in the script dictionary.
- Draw-call caution: 332 mesh nodes is +2 over the old 330, so the model itself is similar
  cost, but `addInkOutline()` on the swapped root will add outline geometry for every mesh;
  if the Round-14 outline budget is tight, merge by material (`CHAR-*`) or apply the outline
  only to silhouette carriers. Textured materials are 2 extra samplers.
- Rebuild: `blender_run(action='submit', kind='headless',
  script_file='scripts/blender/eugenicist_magister_generis.py', preload='workflow.audit',
  workdir='<repo>', outdir='artifacts/blender-eugenicist')` → writes the GLB and the
  1200×1200 preview. Draft: add `env={'EUGENICIST_DRAFT':'1'}` (800 px, 24 spp).
  Texture fallback: `env={'EUGENICIST_NOTEX':'1'}` (procedural colours, no embedded images).
  Deterministic constants only.
- Suggested next test (owned by lead, not this seat): a `src/game/eugenicistAsset.test.ts`
  pinning the new GLB bytes/sha, 332 objects, 16,802 tris, 22 materials, 2 embedded images,
  1.8493 m height and mesh/scene pass — mirroring `magisterAsset.test.ts` without touching it.

## Wave-2 task
### W2-EUG-01 — Wire the new Eugenicist GLB behind a marked swap
- **Goal:** the world view loads `/models/eugenicist_magister_generis.glb` in the Magister's
  slot with a visible `data-eugenicist-loaded="1"` marker and falls back to the old
  `magister_generis.glb` on failure, without regressing the Round-14 outline budget.
- **Files:** `src/components/ImperiumWorld3DView.tsx` (Magister loader block only),
  `src/game/eugenicistAsset.test.ts` (new), `tests/e2e/officina-rites.mjs` (marker only).
- **Acceptance:** asset test pins the GLB sha/size/tris/materials/height and passes;
  focused E2E shows the new GLB loaded and renders non-empty; draw-call number recorded
  before/after; fallback path exercised by renaming the URL in a test fixture; old
  `magister_generis.glb` and its manifest still untouched.
- **Out of scope:** rebuilding other Wave-8 cast GLBs, changing the Magister camera or
  offices pins, new save fields, full-screen overlays.
- **Runner-up / next:** if outline cost is too high, same goal with material-merged meshes
  (reduce 332 → ~22 nodes) and re-run this generator.

## Confidence
- **High** on numbers, hashes, audit states, embedding, old-file non-modification and
  preview framing — all read directly from the final job log, the re-parsed GLB and
  `stat`/`shasum`.
- **High** on visual improvement over the old Magister — compared old preview, final
  1200² preview and 3× crops with the portrait plate.
- **Medium** on third-party GLB validator cleanliness and on how the brocade box-mapped UVs
  read inside Three.js under the world's lighting; not yet loaded in the app.
- **Unverified:** no `ImperiumWorld3DView` wiring, no E2E, no `npm test`, no `gltf-validator`
  binary run; the report's W2-EUG-01 is a proposal, not executed.
- Only files written: the 5 new deliverables above (GLB, generator, 512² preview, two
  textures) and this report. No app, tests, guides, old Magister files or git changes.
