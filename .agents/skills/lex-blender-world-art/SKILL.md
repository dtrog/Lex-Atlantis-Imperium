---
name: lex-blender-world-art
description: 'Blender pipeline for Lex Atlantis: Imperium GLB game assets and 3D open-world scene art — generator scripts, PBR/emissive materials, mobile/software-WebGL triangle budgets, manifests, and Three.js loading/disposal.'
whenToUse: 'Use when authoring, replacing or reviewing Blender-made 3D art for Lex Atlantis: Imperium (props, buildings, civic-quarter set dressing, island scenery) that ships as GLB under public/models, or when planning world coordinates, preview renders and asset manifests.'
---

# Lex Atlantis — Blender World Art

Repo-specific companion to the already-installed `blender-modeling` skill and the
`dsh-blender-plugin` tool set. Read/load `blender-modeling` first for the modeling
method (shape choice, blockout → detail, audits, evidence rules); this file only
covers how that work must land in this repository. Do not duplicate the full
modeling tutorial here.

## Pipeline

1. **Consult `blender-modeling`.** Call the `skill` tool with name
   `blender-modeling` before modeling. Follow its "check the catalog, do not guess
   ops" rule (`blender_op(op="catalog")` and family help before shape/audit/export
   ops), and call `blender_session(action="list")` to see whether a ready GUI
   session exists.
2. **Pick the channel.**
   - **GUI-first when a session exists:** iterate with `blender_py` + `blender_see`
     in small steps, keeping screenshots as evidence.
   - **No GUI session** (expected in headless/CI agents): submit a background job
     with `blender_run(action="submit", kind="headless", script_file=..., outdir=...)`,
     keep the returned job id, then `blender_run(action="wait", id=...)` and
     `blender_run(action="collect", id=...)` for logs and artifacts. GUI-only ops
     (`blender_op` plan ops, `blender_py`) are unavailable headless — put their
     equivalent into the generator script. Retired names such as `blender_rt_*` do
     not exist; use only the current six tools.
3. **Freeze the spec first.** One deterministic script per asset family under
   `scripts/blender/` (e.g. `scripts/blender/build_<asset>.py`). Put dimensions,
   origin, material slots, triangle budget and output paths in constants at the
   top. Re-running from a clean scene must reproduce the asset with no manual GUI
   steps, no timestamps in mesh/material data, no selection-state dependence and no
   network. No random seeds unless seeded from a fixed constant.
4. **Model and export.** Prefer `bpy.data`/`bmesh` for repeated headless builds.
   Use PBR materials (Principled BSDF base colour, metallic, roughness) with
   sparing emission for neon/aether accents. Export the runtime GLB to
   `public/models/<asset>.glb`: self-contained binary, +Y up, transforms applied,
   no cameras or lights. Split GLBs per reusable asset unless batching is a
   deliberate draw-call win.
5. **Produce evidence.** Render a preview (Workbench/EEVEE is enough) and write a
   manifest under `docs/visuals/` or `docs/blender/` listing: generator script, GLB
   path, byte size, md5, triangle/vertex counts, bbox min/max in metres, material
   slots, origin/facing convention and the exact command that rebuilt it. Every
   number must be computed from the generated files (recompute md5 after export).
6. **Wire runtime loading and disposal.** Load with `GLTFLoader` imported from
   `three/examples/jsm/loaders/GLTFLoader.js` (dynamic `import()` so the initial
   bundle stays small). On unmount or asset swap, traverse the loaded root and
   dispose every geometry, material and texture; `scene.remove()` alone leaks GPU
   memory. Do not dispose shared/cached resources twice.
7. **Verify before claiming success.** Run `npm run lint` and `npm test` (or the
   relevant colocated test with `./node_modules/.bin/tsx --test <file>`), then check
   the software-WebGL path still degrades gracefully (fewer segments/effects, no
   crash). See "Repo facts" below for test traps.

## Repo facts to respect

- **Axes and coordinates.** Three.js is +Y up; 1 unit ≈ 1 m. Main island centre:
  x=0, z=1.0. Former frontier island centre: x=0, z=-16.2
  (`src/components/ImperiumWorld3DView.tsx`). Island slabs have their top near
  y=0 (centre y=-0.35, 0.7 thick). Match this origin/facing convention and record
  it in the manifest; do not silently move the islands.
- **The gallery is exactly 97 plates.** `src/game/artworkCatalog.test.ts` asserts
  97 files in `src/assets/images` and 97 catalogued entries. Never add new files
  to `src/assets/images` for 3D work — put previews/manifests under
  `docs/visuals/` or `docs/blender/` instead.
- **Docs are tested gameplay.** `src/game/docs.test.ts` enforces exactly one H1
  per exposed document and only valid local `docs/*.md` links, and requires every
  `docs/*.md` guide to be listed in `DOCUMENTATION.md`. Any newly added guide must
  be registered there in the same change. Embedded images must resolve and be
  unique within their document. Manifests/previews are data artifacts, not new
  guides.
- **Colon in the cwd.** The workspace path contains `:`; never split shell or URL
  strings on `:` and keep `fs.strict: false` in `vite.config.ts`.
- **Software WebGL is a first-class path.** Existing 3D views detect software GL
  and lower segment counts. Keep triangle counts, unique materials and draw calls
  low; avoid always-on post-processing, shadows or heavy textures on that path.
  Degrade, never crash.
- **No invented runs.** Only report what you actually ran (Blender job ids, lint,
  tests). If a check was not run, say so.

## Working budgets (guidance — no repo-enforced constant yet)

- Hero building/prop: roughly ≤ 10–15k triangles; repeated street props ≤ 1–2k;
  a whole set-dressing batch ≤ ~50k.
- Merge static meshes per material where practical; reuse materials; keep
  textures around 512–1024 px; avoid dense subdivision and high-poly round detail.
- Prefer simple emissive materials over bloom; keep alpha cards few.

## Acceptance checklist

- [ ] `blender-modeling` consulted; `blender_session(action="list")` checked.
- [ ] Generator script lives in `scripts/blender/` and reruns from a clean scene.
- [ ] GLB is in `public/models/`, +Y up, transforms applied, no camera/lights,
      origin/facing matches the Three.js world convention above.
- [ ] PBR base colour/metallic/roughness set; emission only where intended.
- [ ] Preview + manifest (md5, bbox, triangles, slots, rebuild command) under
      `docs/visuals/` or `docs/blender/`.
- [ ] Client loads via `three/examples/jsm/loaders/GLTFLoader.js` and disposes
      geometries/materials/textures on unmount.
- [ ] Triangle budget suits mobile/software WebGL; fallback path still works.
- [ ] No new files in `src/assets/images` (97-plate tests untouched).
- [ ] Any new `docs/*.md` guide is listed in `DOCUMENTATION.md`; H1/link rules OK.
- [ ] `npm run lint` and `npm test` (or targeted tests) run and reported.

## Command examples

```text
# Is a GUI session ready? If not, use a headless job.
blender_session(action="list")

# Headless generation: the script writes public/models/<asset>.glb + manifest.
blender_run(action="submit", kind="headless",
            script_file="scripts/blender/build_forum_prop.py",
            outdir="artifacts/forum-prop-run",
            workdir=".")
blender_run(action="wait", id="<jobId>")
blender_run(action="collect", id="<jobId>", tail=4000)
```

```bash
npm run lint
npm test
./node_modules/.bin/tsx --test src/game/artworkCatalog.test.ts src/game/docs.test.ts
md5 public/models/forum_prop.glb
```

These are templates; do not label a command "verified" unless you actually ran it
in this session.
