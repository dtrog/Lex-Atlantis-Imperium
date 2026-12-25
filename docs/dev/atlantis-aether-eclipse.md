# Atlantis · Aether Eclipse: the Blender establishing shot

![ATLANTIS · Aether Eclipse — a neon-lit civic island floating on tidal caustics under a ringed eclipse](art/blender/atlantis-aether-eclipse.png)

*ATLANTIS · Aether Eclipse — the 1600 × 900 EEVEE establishing frame. The eclipse, Aquila sky-hologram and caustic sea are the GIMP-polished Living Atmosphere plates, now working inside a real Blender scene with the existing Civic Quarter model.*

This pass uses the verified DSH BlenderMCP bridge to turn the [Living Atmosphere](living-atmosphere.md) artwork into a composed, recoverable **Blender master** rather than a standalone texture set. It is an **offline establishing still**: the playable Three.js world still runs its own live atmosphere described in that guide. The editable source is `docs/art/blender/atlantis-aether-eclipse.blend`, with a reproducible build script at `scripts/blender/atlantis_eclipse_preview.py` and machine-readable receipts in [atlantis-aether-eclipse-proof.json](art/blender/atlantis-aether-eclipse-proof.json).

## What is in the frame

| Layer | Authoring choice | Result |
|---|---|---|
| Civic Quarter | Existing `public/models/civic_quarter.glb` imported unchanged into collection **01 · CIVIC QUARTER (source GLB)** | **413 meshes**, 11,860 vertices and 22,112 triangles. Original bounds, names and materials kept. This is the same statutory quarter the game uses. |
| Island & causeway | A basalt upper terrace, a lower tidal quay, an inlaid causeway with 10 lanterns, bronze rings and cyan rune inlays | The isolated model now sits in a place with a foreground path, waterline and scale cues. |
| Tidal caustic pool | A 200 m plane using `tidal-caustics.jpg` as base colour + emission, with a noise bump; roughness **0.24**, metallic **0.42**, emission strength **0.56** | The sea reads as moving ocean light rather than a flat studio floor. |
| Aether Eclipse | An overscanned, camera-aligned 16:9 sky card using `aether-eclipse-sky.jpg`, plus the same plate as a low-strength world environment (0.34) | Eclipse, clouds and cyan aurora frame the spires, while ambient light keeps the edges coherent. |
| Aquila hologram | Camera-aligned additive plane, **3.4 m**, at `[5.07, −0.55, 8.6]`; luminance-keyed from `aquila-hologram.png` | The golden-teal eagle floats as a civic sigil above the right watchtower, still readable at the 1600 px master size. |
| Lights | Four area lights (warm key 1,900 W, moonlit fill 1,250 W, teal far-shore rim 1,150 W, violet east rim 850 W) plus seven practical points | Warm window pools against cool stone and bronze; 11 lights total. |
| Motes & embers | **64** ICP meshes: 42 teal aether motes and 22 amber embers, deterministic placement | Depth between camera, island and sky without an animated particle cache. |
| Glare | Blender compositor node group, Fog Glow at threshold **1.05**, size **8**, strength **0.34** | Lanterns, window bars and the hologram bloom without washing out the dark ocean. |

### Scene facts

- **File:** `docs/art/blender/atlantis-aether-eclipse.blend` — Blender 5.3.1, saved and reopened; 531 objects total: **519 meshes, 11 lights, 1 camera**. 7 collections. All three textures are packed (2048×1024 sky + two 1024×1024 maps).
- **Render:** 1600×900, 100%, EEVEE, 64 samples, AgX / Medium High Contrast, exposure 0.15. Output `docs/art/blender/atlantis-aether-eclipse.png`.
- **Camera:** `CAM · Aether Eclipse opening`, location `[9, −24, 5]`, targeting `[0, 0.2, 3]`, 30 mm lens on a 36 mm sensor, standing at frame 1.
- **Scene:** `ATLANTIS · Aether Eclipse`, Z-up, 1 unit = 1 m, −Y toward the opening camera.
- **Collections:** 01 Civic Quarter; 02 Island & Causeway (**39** meshes); 03 Tidal Caustic Pool (**1**); 04 Aether Eclipse (**1**); 05 Aquila Hologram (**1**); 06 Lights & Camera (**12** objects: 11 lights + camera); 07 Motes & Embers (**64**).

## From generated plate to Blender master

1. The three artworks were generated with DSH image generation and GIMP-polished in an earlier pass: crop and 2048×1024 downsample for the sky, gamma/level/curve shaping to recover the dark tonal range, a restrained saturation lift and unsharp mask for star, water and line definition. Exact source → final hashes are in the [Living Atmosphere manifest](art/living-atmosphere-manifest.json).
2. Through DSH's live `mcp__blender__execute_blender_code` tool, a fresh Blender 5.3.1 scene was loaded empty and the untouched Civic Quarter GLB imported. The builder added noise bump to stone and metal materials, built the terrace, quay and causeway, mapped the tide caustics, framed the eclipse card, and placed the additive Aquila and the 64 motes.
3. The same script added the light rig, a Fog Glow node group, camera and colour management. Low-resolution 800×450 previews drove the framing: the camera moved wider (lens 35 → 30 mm, further back), the Aquila moved above the right tower and shrank 4.8 → 3.4 m, the key/fill/rim lights were raised, and water emission was reduced 0.66 → 0.56 before the final 1600×900 render.
4. The final `.blend` was saved, textures packed, and rendered through `blender_run` as job `job-ffa989b4-6682-4a26-bda0-e4a5ba0a27b7` (exit 0, 14,907 ms). A separate headless reopen check (`job-135661c4-6b50-4088-9665-31a066e106e5`, exit 0, 1,000 ms) confirmed the scene, 531 objects, 64 samples, the camera, compositor and all three packed images.

### Edit or re-render

Open `docs/art/blender/atlantis-aether-eclipse.blend` in Blender 5.3+ and press **F12**. To change the build, edit the constants at the top of `scripts/blender/atlantis_eclipse_preview.py` (camera, `HOLO_LOC`, `HOLO_SIZE`, light energies) and send its body (calling `main()` explicitly) through the bridge, or run `blender -b -P scripts/blender/atlantis_eclipse_preview.py`. The script starts from an empty home file and writes its outputs to `docs/art/blender/`, so run it on a disposable window and keep the existing `.blend` if you want to preserve manual edits. The MCP send path is the one exercised here; the CLI branch is included for convenience and is not separately claimed as tested.

## Verification and honest limits

- The original Civic Quarter geometry and its previous audits remain untouched. The **new staging geometry was not sent through the DSH `audit_mesh` gates**; this is a composed art scene, not a new runtime or physically validated assembly.
- The result is a **still at frame 1** with procedural lights, materials, particles and a compositor — no keyframed performance, no GLB export of the staging, and no change to the game runtime.
- The source GLB and `.blend` are safe to rebuild independently. Re-rendering may shift anti-aliasing noise by a few bits; the [proof manifest](art/blender/atlantis-aether-eclipse-proof.json) records the delivered PNG hash (`a14c7d4dcc7444b62bdc659529389bfd`, 2,022,608 bytes).
- The bridge that authored it, its loopback-only guardrails, and removal steps are in [Atlantis Blender bridge](blender-mcp.md).

## Files

| File | Role |
|---|---|
| `docs/art/blender/atlantis-aether-eclipse.png` | Final 1600×900 still, 2,022,608 bytes, md5 `a14c7d4dcc7444b62bdc659529389bfd` |
| `docs/art/blender/atlantis-aether-eclipse.blend` | Editable, packed Blender master — 2,277,194 bytes, md5 `d4e2de94072baf707ac7d2a4fdeed42b` |
| `scripts/blender/atlantis_eclipse_preview.py` | Deterministic builder — 21,500 bytes, md5 `a74a66ff4619b35f162516c1d33934db` |
| `docs/art/blender/atlantis-aether-eclipse-proof.json` | Hashes, source provenance, scene facts, preview iterations, render and reopen receipts, and not-run limits |