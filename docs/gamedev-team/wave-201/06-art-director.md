# Wave 201 — Art Director (+19) Review

## Verdict

**Conditional pass (grade B).** The ink-woodcut grammar is genuinely live in the current tree:
ink is drawn as geometry (`EdgesGeometry` + `LineSegments`), not as a pixel wash, and there is no
softening screen overlay or vignette on the 3D canvas. The gothic skyline, brass law-metal, crimson
gore, cyan holo and the blood-red annular eclipse all match the style bible, and the Asset Forge
brief is the strongest part of this seat — 38 authored GLBs and a 21-sheet texture inventory are
provenance-gated by a passing manifest test. It is a *conditional* pass for three honest reasons:
(1) two of the seven core field tones drift from the canonical palette (basalt and ash marble render
lighter/purpler), (2) the ink contour colour is darker than the dark stone it outlines, so the
signature silhouette risks reading as faint on the dominant basalt/marble mass, and (3) the
software-WebGL fallback tier drops the ink entirely, making the signature look a hardware-only
promise that the parity E2E tier cannot see.

- Ink = geometry, verified in code: `addInkOutline` uses `EdgesGeometry(mesh.geometry, 26°)` and
  returns `0` on software WebGL — no blur, no `world-ink-wash`, no `EffectComposer`/`UnrealBloom`/vignette.
- Palette fidelity is ~5/7: brass `0xd4a44a`, terracotta `0x7c3626`, ink skyline `0x10121d`, crimson
  `0x641c24`, eclipse `0xff5c3c`/`0xc3372c` all match; basalt and ash marble drift.
- Asset Forge provenance is real and green: `assetProvenance.test.ts` passes 7/7 cases with sha256-gated manifests.

## Evidence inspected

- `src/components/scene3d/inkOutline.ts` — the shared ink-stage kit.
  - `createInkOutlineMaterial()` at `:36-43`: `LineBasicMaterial`, `color 0x05060b`, `transparent: true`,
    `opacity 0.68`, `depthWrite: false`.
  - `addInkOutline()` at `:47-63`: `new THREE.EdgesGeometry(mesh.geometry, 26°)` → `LineSegments` with
    `renderOrder = 2`, one child per mesh; `if (isSoftwareGl) return 0` at `:52`.
- `src/components/ImperiumWorld3DView.tsx:2064-2075` — comment `// Crisp ink-woodcut contour lines instead
  of a softening screen wash`; the shared `inkOutlineMaterial` and `addInkOutline` (wired to
  `addSharedInkOutline` from the same kit).
- `src/components/ImperiumWorld3DView.tsx:1910-1918` — `createSurfaceMat(color, roughness, metalness=0.1)`;
  `basaltMat = createSurfaceMat(0x2a2936, 0.82, 0.14)` (`:1915`), `marbleMat = createSurfaceMat(0x454154, 0.56, 0.18)`
  (`:1916`), `brassMat = createSurfaceMat(0xd4a44a, 0.32, 0.86)` (`:1917`), `roofTileMat = createSurfaceMat(0x7c3626, 0.72, 0.1)` (`:1918`).

- Palette reconciliation (canonical from `docs/dev/civic-art-direction.md` vs runtime constant):

  | Tone | Canonical | Runtime (`ImperiumWorld3DView.tsx`) | Verdict |
  | :--- | :--- | :--- | :--- |
  | Basalt / soot | `#1e1d26` | `0x2a2936` (`:1915`) | drift — lighter, more purple |
  | Ash marble | `#35313d` | `0x454154` (`:1916`) | drift — lighter, more purple |
  | Brass / gold | `#d4a44a` | `0xd4a44a` (`:1917`) | match |
  | Terracotta roof | `#7c3626` | `0x7c3626` (`:1918`) | match |
  | Ink skyline | `#10121d` | `0x10121d` (`:2477`) | match |
  | Crimson banner | `#641c24` | `0x641c24` (`:2478`) | match |
  | Holo cyan / emissive | `#3ee8d2` / `#22ccb8` | `0x3ee8d2` / `0x22ccb8` | match |
  | Eclipse rim / halo | `#ff5c3c` / `#c3372c` | `0xff5c3c` (`:2619`) / `0xc3372c` (`:2631`) | match |
- `src/components/ImperiumWorld3DView.tsx:2477-2478` — `skylineMat = createSurfaceMat(0x10121d, 0.95, 0.08)`,
  `skylineBannerMat = createSurfaceMat(0x641c24, 0.88, 0.05)`; the W2-SKYLINE-01 facade maps at `:2539-2544`.
- `src/components/ImperiumWorld3DView.tsx:2619,2631` — the procedural eclipse `eclipseRim` `0xff5c3c` and
  `eclipseHalo` `0xc3372c` survive intact (not replaced by the GIMP eclipse sky).
- `src/components/ImperiumWorld3DView.tsx:9029-9036,9690,9793` — `InkOutlineBudget` (merge static outlines
  into buckets) and `InkOutlineLodController` (per-frame `update(camera)`) ARE wired, despite the stale header.
- `src/components/world3d/inkOutlineBudget.ts` — merge/LOD helper; header still reads
  `Typical wiring (Round 14, not wired yet)`, which is now false.
- `src/components/world3d/worldTextures.ts` (Wave 6 six surfaces), `worldTexturesWave18.ts` (four more),
  `worldTexturesWave87.ts` (skyline gothic facade) — the three frozen, marker-gated texture manifests.
- `src/components/world3d/livingAtmosphere.ts` — GIMP-polished eclipse sky, tidal caustics and Aquila hologram,
  each with independent success/fallback `data-*` markers.
- `docs/dev/civic-art-direction.md` — the style bible: five ink-woodcut rules, the palette table, the eleven
  reference plates, and a Textures section that still documents only the Wave 5–6 surfaces.
- Asset Forge inventory (executed): `public/models/*.glb` = **38 GLBs**; `scripts/blender/*.py` = **35 generators**;
  `docs/blender/*.json` = **25 manifests** (sha256 + objects/verts/tris/bounds/materials each);
  `public/textures/*.jpg|png` = **21 sheets**.
- Command (executed): `./node_modules/.bin/tsx --test src/game/assetProvenance.test.ts` → `7 cases`, `pass 1 / fail 0`, ~8.8 s.
- Grep (executed): no `EffectComposer`/`UnrealBloom`/`Bokeh`/`SSAO`/`vignette`/`postprocess` in the world view;
  no `world-ink-wash` anywhere; `backdrop-blur` hits are UI panels only (speech bubbles, modals);
  `index.css` has no canvas `filter`/`mix-blend` rule.

## Findings

**Already strong (keep):** the ink line is real geometry, not a pixel wash, and the Asset Forge gate is the most
disciplined pipeline in this tree. Verified ink-woodcut elements, each read in code:

- Gothic horizon — eight ink-black skyline shells `0x10121d` with brass needles, lit lancets and one crimson
  banner each (`ImperiumWorld3DView.tsx:2477-2478`), plus the procedural blood-red annular eclipse
  (`:2619,2631`) that survives intact over the bay.
- Arena rites — dark blood pools `#65101b`, eight crimson pennants `#641c24`, a bobbing spectator mob, and the
  `PANEM ET CIRCENSES` hologram (documented in `docs/dev/civic-art-direction.md`, arena section).
- Holo family — `0x3ee8d2` appears 58× in the scene file (palace globe, BFT core, arena seal, speech accents),
  emissive `0x22ccb8`, violet `0xc792e8`; brass `0xd4a44a` appears 22×.
- No overlay — grep found no `EffectComposer`/`UnrealBloom`/`Bokeh`/`SSAO`/vignette on the world canvas and no
  `world-ink-wash`; the only `backdrop-blur` is on UI panels, not the 3D render.

Do not re-introduce a softening screen overlay.

| ID | Sev | Evidence (`file:line`) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P2 | `ImperiumWorld3DView.tsx:1915-1916` vs `docs/dev/civic-art-direction.md` palette table | Canonical basalt `#1e1d26` renders as `#2a2936` and ash marble `#35313d` as `#454154` — two of seven core tones lighter and more purple than the style bible. The nocturnal "ink first" floor lifts ~2 luminance steps; brass/cyan/crimson/ink-skyline/eclipse all match, so the drift is local but on the largest surfaces. | Reconcile the two constants to the canonical hex, or amend the palette table to the runtime values — one source of truth. Pin both in a small unit test. |
| F-02 | P2 | `scene3d/inkOutline.ts:36-43` vs `ImperiumWorld3DView.tsx:1915-1916` | The ink contour `0x05060b` at `0.68` opacity is *darker* than the basalt `0x2a2936`, marble `0x454154` and ink `0x10121d` it outlines. On dark stone the woodcut's darkest-first hierarchy inverts and the "crisp black silhouette" is near-invisible; it only reads against brass/gold. | Either lift the outline to a legible near-black (small emissive, or `0x1a1d2a` at full opacity) or lighten the field tones per F-01 — pick one so the ink line is always the darkest element on screen. |
| F-03 | P2 | `scene3d/inkOutline.ts:52` (`if (isSoftwareGl) return 0`) | The software-WebGL / SwiftShader tier renders **zero** ink contours, so the parity path the E2E fleet exercises cannot see the signature look and cannot regression-test it. By design (frame budget) but it makes the ink-woodcut read a hardware-only promise. | Add a cheap one-pass fallback (a handful of silhouette edges on the skyline/palace only) OR document an explicit "parity tier is un-inked" acceptance so the gate is honest. |
| F-04 | P2 | `docs/dev/civic-art-direction.md` Textures section vs `world3d/worldTexturesWave18.ts` + `worldTexturesWave87.ts` + `livingAtmosphere.ts` | The style bible documents only the Wave 5–6 surfaces (rose window, marble, six sheets), but the runtime also loads Wave 18 (four sheets), Wave 87 (skyline gothic facade), the `eclipse_cathedral.glb` textures and three living-atmosphere images. Provenance IS gated (`assetProvenance.test.ts` 7/7), but the canonical art doc's inventory has drifted. | Extend the Textures section with the Wave 18/87 and atmosphere sheets, their markers and sha256 provenance. |

### Asset Forge (merged seat 19)

The forge is the healthiest subsystem this seat reviewed. 38 authored GLBs carry per-asset
`docs/blender/*_manifest.json` records (sha256, objects/verts/tris/bounds, material list, generator script)
and 25 manifest files back 35 generator scripts; the texture side splits provenance into
`generated_textures_manifest.json` (provider `google-sub / gemini-3.1-flash-image`, per-file sha256) and
`texture_sources_manifest.json` (plate-crop rects). The gate is live, not aspirational:
`./node_modules/.bin/tsx --test src/game/assetProvenance.test.ts` → `7 cases, pass 1 / fail 0`. The one honest
limit: generated sheets are stated "seamless attempts", not tile-verified PBR sets, and they carry no
normal/roughness maps — the look is still colour/emission + a few albedo sheets, which is the right place
for this stylised art. Sample manifests verified by eye: `living_cast_manifest.json` (Blender 5.3.1, Y-up,
`sovereign_hound_highres.glb` sha256 `de23fb45…cad7`, 161 objects / 14,716 tris), `civic_quarter_manifest.json`
(413 objects / 22,112 tris, materials `MAT-CQ-Basalt/Brass/Crimson/HoloCyan/HoloViolet/LanternAmber`).

Texture inventory by wave: Wave 6 `WORLD_TEXTURES` (nocturne bar mural, gilded bronze, arena sand, marble opus,
oxblood damask, basalt ashlar), Wave 18 (`worldTexturesWave18.ts`: asylum mindweb mosaic, chancery veil velvet,
palace porphyry, madchen drill floor; the arena-banner and eugenics-shroud sheets belong to `CombatArena3D.tsx`, not the walkable city), Wave 87
(`skyline_gothic_facade.jpg`), and the living-atmosphere set (aether-eclipse sky, tidal caustics, aquila hologram).
Every sheet loads through the same marker pipeline and degrades to its flat-colour fallback on failure.

## Wave-2 task

### W2-ART-201-01 — Restore the ink-first hierarchy (palette + contour legibility)

- **Goal:** make the woodcut silhouette read on the dominant dark stone by aligning the field tones to the
  canonical palette (or the reverse) and ensuring the ink line is the darkest element on screen.
- **Files:** `src/components/ImperiumWorld3DView.tsx` (material constants `:1915-1918`, skyline `:2477-2478`,
  `inkOutlineMaterial` `:2067`), `src/components/scene3d/inkOutline.ts` (`createInkOutlineMaterial` `:36-43`),
  `docs/dev/civic-art-direction.md` (palette table).
- **Acceptance:**
  - basalt/marble constants match the canonical `#1e1d26`/`#35313d` OR the palette table is amended to the runtime
    values — a single source of truth, pinned by a new or extended unit test asserting the constants;
  - a focused test asserts the ink-outline colour is darker than the field materials it outlines (contrast delta
    ≥ the basalt/marble luma gap);
  - `npm run lint` and the focused `tsx --test` pass;
  - the palette table in the style bible is updated to match.
- **Out of scope:** no new textures, no GLB rebuild, no postprocessing/overlay, no software-WebGL outline (defer F-03).
- **Runner-up:** W2-ART-201-02 — document the Wave 18/87 + living-atmosphere sheets in `docs/dev/civic-art-direction.md`
  (closes F-04).

## Confidence

- **High** for the code-level grammar: ink-is-geometry, the no-overlay guarantee, the palette constants, the
  eclipse survival and the Asset Forge gate are all read directly from the files with exact anchors.
- **Medium** for the aesthetic verdict ("reads as ink-woodcut"): I could not view any render this seat — see Unverified.
- **Low** for F-02/F-03 visual impact, which depend on a rendered frame I could not inspect.

**Per finding:** F-01 high (both constants and the canonical table were read verbatim); F-02 medium (the two
colours are read, but the *visible* contrast depends on a rendered frame I could not inspect); F-03 high (the
`return 0` branch and its comment are unambiguous); F-04 high (the three texture manifests and the stale doc
section were both read).

**Unverified:** I did not run the E2E fleet or `npm run wave:check`; I did not measure draw calls / frame rate this
wave; I could not open any screenshot (`read_image` rejected — this model declares no image input), so the
`civic-role-quarter-live.png` / `wave-201-imperium-population.png` / texture captures are cited as documented
artifacts, not as frames I personally saw; the software-WebGL render and the F-02 contrast are therefore reasoned
from code, not observed.

Read-only review; no app/tests/git changes — only file written is this report.