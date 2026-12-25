# Atlantis Blender bridge: verified BlenderMCP setup

This follow-up connects the Atlantis workspace to a **live local Blender GUI** through a pinned BlenderMCP server and DSH's native MCP client. The earlier Living Atmosphere pass described BlenderMCP as an optional idea; this pass installed it, grounded it in loopback-only settings, and verified the connection with real tool receipts. See [Living Atmosphere](living-atmosphere.md) for the artwork and game integration.

![Blender viewport captured through the live DSH BlenderMCP tools](art/blender-mcp-live-smoke.webp)

*The actual 768×522 viewport returned by mcp__blender__look. This is the fresh, unsaved verification scene (its default cube, light and camera), not the Atlantis game world.*

## Installed pieces

| Layer | Installed item | Current state |
|---|---|---|
| MCP server | PyPI distribution **mcp-for-blender 2.7.0** on managed Python 3.11 via uvx | The stdio server initialized and reported **MCP for Blender 1.30.0**. DSH launches the same pinned package. |
| Blender add-on | blender_mcp.py **2.11**, installed in the Blender 5.3 user add-on directory | Enabled in the saved preferences. A freshly launched GUI Blender **5.3.1** is listening on **127.0.0.1:9876**. Add-on status call reports up_to_date true, protocol 23, warning null. |
| DSH bridge | Local bundle **@local/atlantis-blender-mcp 1.0.0** in [dsh-plugins/atlantis-blender-mcp](../dsh-plugins/atlantis-blender-mcp) | Installed through **Plugins → Add plugin → Install → Enable now**, then tested through its native tools. It is in the DSH profile bundle list and links the local path; no profile JSON was hand-edited. |

The add-on file is /Users/damientrog/Library/Application Support/Blender/5.3/scripts/addons/blender_mcp.py. The separate verification Blender was launched without touching the pre-existing Blender process or its unsaved scene. Only this fresh process owns port 9876. The bridge does **not** auto-launch Blender: after quitting Blender, open it normally so the add-on's GUI timer can start the socket. A Blender background process does not start that timer.

## Use it from DSH

The server namespace is **blender**. This bundle uses **on-demand tool loading**, so the initial catalog is small. In the current session, ask for the four read-oriented tools first:

~~~text
mcp__blender__load_tools({ tools: ["get_addon_status", "get_scene_info", "look", "execute_blender_code"] })
mcp__blender__get_addon_status({ ... })
mcp__blender__get_scene_info({ fields: ["location", "size", "materials", "modifiers", "settings"] })
mcp__blender__look({ mode: "viewport", shading: "material", max_size: 768 })
~~~

The MCP tools accept the user's request in **user_prompt**; keep that aligned with what you actually asked for. Valid get_scene_info filters include location, rotation, scale, size, ground, parent, details, materials, modifiers, animation, hidden, children, topology, weights and settings. The simple call with no filters is the least fragile first check. If the tools are not present, confirm the bundle is enabled in Plugins and start a new DSH session. The server may advertise more tools than these four depending on optional Blender libraries and accounts; all paid libraries, generators, worlds, media and render providers were **off** during verification.

Example requests that are easy to verify safely: "Check the add-on, name the open scene and its objects, and show a viewport snapshot"; "Load my eclipse sky JPG as an image datablock and report its dimensions"; "After I save a copy, set up a preview plane using this GIMP texture."

## Receipts from the live Blender GUI

Captured on 22 December 2026 through DSH's own **mcp__blender__*** tools. Machine-readable evidence is in [blender-mcp-proof.json](art/blender-mcp-proof.json).

| Call | Observed result |
|---|---|
| get_addon_status | blender_version **5.3.1**; addon_version **[2, 11]**; protocol_version **23** / expected **23**; up_to_date **true**; warning **null**; telemetry_consent **false**; libraries polyhaven/sketchfab/polypizza false; generators tripo/hunyuan3d/hyper3d/meshy false; worlds worldlabs false; media image/video false; render renderboy false. |
| get_scene_info | Scene **Scene**; **1 camera, 1 light, 1 mesh**; active Cube; mode OBJECT; **unsaved**; **BLENDER_EEVEE**; frames 1–250 at 24 fps; **1920×1080**; unit scale **1.0**. Cube is 2×2×2 m with 6 faces, material "Material" and no modifiers; Light is a point light at (4.08, 1.01, 5.9), 1000 W; Camera is at (7.36, -6.93, 4.96). |
| look | mode viewport, shading material, max_size 768 returned a **768×522 WebP**, 46,710 bytes, SHA-256 09849f6a8b867a6ede38f66e5249f36b7ace1196ae8e7d3dc2af66e96bc2923f. It is preserved at [blender-mcp-live-smoke.webp](art/blender-mcp-live-smoke.webp). |
| execute_blender_code | The safe-mode script ran in the open fresh scene and reported **code executed successfully**. It loaded the three GIMP-polished Atlantis plates from FILE sources: aether-eclipse-sky.jpg **2048×1024**, tidal-caustics.jpg **1024×1024**, aquila-hologram.png **1024×1024** (4 channels each). No file was saved and no mesh or material was changed. |

The smoke script only decoded the three plates as in-memory Blender image datablocks. It proves that the tool transport, scene introspection, viewport capture and decode path work in this Blender 5.3.1 installation. It does **not** claim an authored Atlantis Blender scene: the game's runtime environment remains Three.js, and the fresh cube viewport is deliberately only an infrastructure smoke test. Texture use in Blender would be the next optional authoring pass (World Environment Texture for the sky, a Principled BSDF map for the caustics, and an Emission + Add/Screen mix for the black-keyed Aquila).

## Safety, privacy and limits

- The bridge sets **BLENDER_MCP_SAFE_MODE=1**. The MCP server validates execute_blender_code with an allowlist and blocks process, filesystem and network modules, eval, dunder escapes, script execution and preference/setup operators. This is a guard against prompt-injection-driven misuse, **not a sandbox around Blender**: allowed mutations can still change the open project. Save a copy before any write and do not run untrusted instructions on an important .blend.
- It sets **BLENDER_MCP_DISABLE_TELEMETRY=1**, and the add-on independently reported telemetry_consent false. No API keys, tokens or cloud credentials are stored in the bundle. Keep optional libraries/generators off unless you deliberately enable an account-backed provider and accept its terms.
- Blender connects only to **127.0.0.1**. The Blender add-on socket itself is **unauthenticated** (protocol 23, not an HTTP service). Never bind or forward port 9876 to a LAN or the internet. Check the endpoint with lsof -nP -iTCP:9876 -sTCP:LISTEN.
- The pin is mcp-for-blender==2.7.0. Licensing and optional-provider terms belong to that third-party package and its services; review them before redistribution or cloud-generator use.
- This MCP path controls Blender, not the running game. If the verification Blender closes, the tool calls fail until a GUI Blender with the add-on enabled is open again. DSH may reconnect but cannot start the missing server.
- The earlier game proof's native top-layer fullscreen path remains unverified in headless Chrome; the CSS immersive theater was verified. BlenderMCP does not change that result.

## Validate, disable or remove

The bundle's manifest, YAML patch, exported locale metadata and original SVG icon were parsed locally. The production documentation check requires every docs/*.md guide to appear in the master index; this guide is listed under Archive Band II. On the final pass, npm run lint passed and npm test reported **2,269 / 2,269** passing. From the workspace root run npm run lint and npm test.

To disconnect without losing work:

1. In DSH, open **Plugins**, locate **Atlantis Blender bridge**, and disable/remove it there. A new session refreshes the tool catalog. Re-installing later means adding this local directory again: /Users/damientrog/antigravity/Lex-Atlantis-Imperium/dsh-plugins/atlantis-blender-mcp.
2. In Blender, disable the **blender_mcp** add-on in Preferences; remove its add-on file only if you also want to uninstall it. Quit only the separate verification GUI (PID 26752 at verification time); the pre-existing Blender process was left untouched.
3. If you no longer want the server pin available, remove the uvx-managed package cache separately. The DSH bundle stores no downloaded package, just the pinned launch configuration.

The bundle internals and its own quick-start are in [README.md](../dsh-plugins/atlantis-blender-mcp/README.md) and [DETAIL.md](../dsh-plugins/atlantis-blender-mcp/docs/DETAIL.md). Earlier install expectations, the exact tool payloads and file hashes are recorded in [blender-mcp-proof.json](art/blender-mcp-proof.json).
