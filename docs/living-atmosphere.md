# Living Atmosphere art + immersion pass

This pass adds an authored night layer to the walkable city without replacing any of its existing masonry, actors, landmarks, or texture work. Three generated image plates were tuned in GIMP and wired into the live Three.js world. The plates are ordinary JPG/PNG files, so the same artwork can be brought into a Blender scene when needed.

## What is alive now

| Plate | GIMP output | How the live world uses it |
|---|---|---|
| Eclipse night sky | [aether-eclipse-sky.jpg](../public/textures/living-atmosphere/aether-eclipse-sky.jpg) · 2048×1024 · 366,191 B | A radius-96 inside-out sky dome behind the city, with a subtle drift on the Y rotation. The eclipse corona, navy storm clouds, cyan ion mist and gold horizon sparks give the skyline a visual backplate instead of a flat navy void. |
| Tidal caustics | [tidal-caustics.jpg](../public/textures/living-atmosphere/tidal-caustics.jpg) · 1024×1024 · 519,864 B | The original ocean cylinder is re-textured with an sRGB map + emissive caustic map (roughness 0.27, metalness 0.42). A second additive plane at y=-0.286 drifts in the opposite direction and pulses its opacity between roughly 0.16 and 0.27. |
| Aquila civic broadcast | [aquila-hologram.png](../public/textures/living-atmosphere/aquila-hologram.png) · 1024×1024 · 902,770 B | A 2.05 m additive billboard at `[2.05, 4.7, -4.05]` near the palace orb. It turns to face the camera, fades in, bobs ±6.5 cm, and occasionally flickers. The black plate is designed for additive/screen blending, not alpha clipping. |

The animated layer also adds:

- 132 cyan/gold **aether motes** over the city island and 54 rising **arena embers** over the Amphitheatrum (reduced to 52 and 24 on software WebGL). Their drift, alpha pulses and ember loops are deterministic and stop when `prefers-reduced-motion` is set.
- Independent load states on `[data-world-canvas]`: `data-atmosphere-{sky,water,aquila}-loaded="1"`. A failed request sets its matching `-fallback` marker and leaves the base atmosphere running; no exception escapes.
- Full cleanup: geometry, materials, GPU textures, glint sprite, particle fields and all load-state attrs are released by `livingAtmosphere.dispose()` during world unmount.

Implementation: [livingAtmosphere.ts](../src/components/world3d/livingAtmosphere.ts). Mount, per-frame update, and disposal are in [ImperiumWorld3DView.tsx](../src/components/ImperiumWorld3DView.tsx).

## Immersive / full-screen controls

- **World:** an `Immersive Mode` button sits at the bottom-right of the 3D panel. It sets `data-immersive="true"` on the world root, makes the stage a fixed 100vw × 100dvh theater, hides the fast-travel strip, dossier, atlas and other page siblings, locks body scrolling and asks the browser to make the stage element truly full-screen.
- **Keyboard:** `F` opens the theater, `F` or `Escape` leaves it. Escape is captured before the App's global pause shortcut, so leaving the theater does not also open *Campaign Suspended*. Form controls and contenteditable fields ignore the shortcut.
- **Visible exit:** the same spot becomes `Exit Immersive`, with a small `F or Esc to leave` hint. Focus is a visible cyan ring; `aria-pressed` reflects state.
- **Anywhere in the app:** `Full Screen` buttons on the title screen and the persistent top HUD request browser fullscreen on `document.documentElement`. They switch label to `Exit Full Screen` and track `fullscreenchange`, with a WebKit-prefixed fallback. If the browser has no fullscreen API they hide after mount.

Styling is in [index.css](../src/index.css); shared browser-fullscreen hook/button in [FullscreenToggle.tsx](../src/components/FullscreenToggle.tsx).

### Verified geometry

The Chrome harness was 1440×900. After entering Immersive Mode:

- stage: 1440×900 at the viewport origin
- canvas: 1440×823 at the origin (the 77 px footer is the city-status strip)
- dossier `display: none`, body overflow `hidden`, exit button present
- after `Escape`: immersive=false, dossier restored, canvas returns to its 720 px document layout, enter button returns, and the pause dialog is absent
- after `F` then visible `Exit Immersive`: state returns to normal

The harness did **not** expose a `document.fullscreenElement` after the native request; the CSS theater is the verified full-viewport fallback. Native full-screen controls are wired in the normal browsers that allow them, but that top-layer path was not proven by this headless run.

| Normal overview | Immersive theater | Palace Aquila |
|---|---|---|
| ![Overview](screenshots/living-atmosphere-overview.png) | ![Immersive](screenshots/living-atmosphere-immersive.png) | ![Palace](screenshots/living-atmosphere-palace.png) |

## Art provenance and reproducibility

- Generator: DSH `generate_image` with `google-sub` / `gemini-3.1-flash-image` after the default Google channel reported depleted prepayment credits. The source generations are retained at `dsh-image-gen/image-9f973c45.jpg` (sky), `image-692cc4ed.jpg` (water), and `image-bc621f61.jpg` (Aquila).
- Polish: GIMP 3.2.8 via `python-fu-eval`, no interactive dialog. GIMP drawables received value levels (0.012–0.985, no crushed blacks), a controlled S-curve, saturation and print-scale unsharp mask. The 5504×3072 sky source was cropped at y=70 to 5504×2752 and scaled to 2048×1024. Output was exported as progressive JPEG at quality 0.93 (sky, water) and RGB PNG compression 9 (Aquila).
- Recipe: [gimp-polish-atlantis-art.py](../scripts/gimp-polish-atlantis-art.py). Run from the repository root:

```sh
/Applications/GIMP.app/Contents/MacOS/gimp-console -idf --console-messages \
  --batch-interpreter=python-fu-eval \
  -b "exec(open('scripts/gimp-polish-atlantis-art.py').read())" --quit
```

- Exact md5, SHA-256, byte sizes, dimensions, load markers and screenshot hashes: [living-atmosphere-manifest.json](art/living-atmosphere-manifest.json).

| Final plate | md5 |
|---|---|
| `aether-eclipse-sky.jpg` | `dbf29d035d8aa9d4d5f152783ae5c096` |
| `tidal-caustics.jpg` | `1967708b085f357726f7ab7061690716` |
| `aquila-hologram.png` | `5ab61ab8339e0d6a69c0f4ad83df97f6` |

## Verification

| Check | Result |
|---|---|
| `npm run lint` | pass (TypeScript `--noEmit`) |
| `npm run build` | pass; Vite reports the existing large-chunk warning (main JS 3.56 MB pre-gzip) |
| `node --import tsx --test src/game/livingAtmosphere.test.ts` | 3/3 pass: marker safety, file signatures/dimensions/hashes, mount/update/dispose/Escape wiring |
| full `npm test` | 2,269/2,269 pass |
| `node tests/e2e/living-atmosphere.mjs` | pass in real Chrome: 3/3 textures loaded, resources 366,491 / 520,164 / 903,070 transfer bytes, eye-level + overview + palace screenshots non-blank, immersive metrics and Escape/F/button paths pass; HUD + title fullscreen hooks present |

Notes: the E2E script takes 1440×900 viewport screenshots (headless Chromium rejected oversized screenshot clips). Screenshot bytes and colors change slightly frame-to-frame because the city animates; the file hashes in the manifest are for the captured run and are informational, not an equality gate in the automated test.

## If you want the same plates inside Blender

The game runtime is Three.js, so the delivered integration targets the actual walkable city. These files also import directly into Blender:

- **Sky:** World Shader → Environment Texture, Equirectangular projection. Use strength ≈0.8–1.2. Rotate the mapping about Z to place the eclipse behind the chosen establishing camera.
- **Water:** Image Texture → Base Color and Emission Color on a Principled BSDF; roughness ≈0.27, emission strength ≈0.3–0.6. Both color maps are sRGB. For motion, feed Texture Coordinate → Mapping Location with a slowly varying Z (after a flat-plane UV layout).
- **Aquila:** add a 2.05 m plane and connect the PNG through an Image Texture → Emission. Because it is black-keyed RGB rather than an alpha cutout, use an **Add / Screen** mix or a black-background key rather than Alpha Clip. Point the plane at the camera and keep it in front of the palace orb.

## Optional tools for the next polish pass (not installed)

- **BlenderMCP** (the Blender add-on from `ahujasid/blender-mcp`, used with a local MCP client): useful for conversational duplicate-object checks, lighting passes, camera previews and batch render control. It exposes code execution; bind to localhost, keep the socket on your LAN only, pin a reviewed commit and test on a copy of the `.blend`.
- **GIMP Python-Fu + GEGL** — already available here. For repeatable paint-overs/normal-map cleanup keep edits in GIMP drawables and export presets. A community GIMP MCP server can add tool-call access, but the built-in batch path above is deterministic and requires no extra trust surface.
- **Poly Haven / ambientCG** — for CC0 HDRI and PBR sets to complement the handmade plates; verify each asset's licence and download via their official API. Third-party MCP wrappers exist but vary in maintenance; prefer a pinned wrapper or a tiny local script.
- **Material Maker** (CC0 procedural PBR authoring) for animated water normal/roughness maps, and **glTF-Transform** + **KTX2/Basis Universal** when ready to ship compressed assets for the browser.
- The DSH CUA path was not available to drive GIMP interactively during this run (auto-review declined the CUA call). The polish was done in GIMP's own Python-Fu console instead; GIMP's interactive filters remain a good choice for manual brushwork or frequency-separation touch-ups.
