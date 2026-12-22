# Atlantis Blender bridge

Connects DSH to a **live local Blender GUI** using a pinned MCP for Blender stdio server. This is a configuration-only bundle: it registers one MCP client entry named `blender` and adds no custom panels or pages.

## Before you use it

1. Open Blender normally so the MCP for Blender add-on is loaded. Blender 5.3.1 and add-on 2.11 were used for the Atlantis verification.
2. Confirm the add-on's socket is listening on `127.0.0.1:9876`. The add-on starts this socket from its GUI timer; a `--background` process does not start it.
3. Ask the agent to load `mcp__blender__get_addon_status` first, then `mcp__blender__get_scene_info`. DSH uses on-demand loading: the agent calls `mcp__blender__load_tools` with the raw tool names shown in the catalog.

The bundle never launches or restarts Blender. Restarting Blender closes the socket until the add-on starts it again; DSH can reconnect but cannot create the missing server.

## Tools and use

The examples the Atlantis workflow verified are `get_addon_status`, `get_scene_info`, `look` (viewport snapshots), and `execute_blender_code` (Python in the open scene). The server may also advertise asset generation and other tools according to installed libraries and account configuration. During Atlantis verification all asset libraries, 3D generators, media generators, and cloud render providers reported **off**.

Ask the agent to inspect the scene, frame a specific object, or render a viewport preview rather than asking it to change your open project without a backup. You can say: "Use the Atlantis Blender bridge. Check the add-on status and my scene, save a snapshot of the viewport, and load the eclipse sky as an image datablock."

## Safety and privacy

- `BLENDER_MCP_SAFE_MODE=1` applies the server's allowlist validator to Python sent through `execute_blender_code`. It blocks process, filesystem and network modules, `eval`, dunder escapes, script execution and preference/setup operators. It is a prompt-injection guard, **not** a sandbox around Blender; allowed scene mutations can still change the open project.
- `BLENDER_MCP_DISABLE_TELEMETRY=1` disables the MCP server telemetry client. The add-on also reported `telemetry_consent: false` in the live verification. Check the add-on preferences before enabling optional libraries or generators.
- The server connects to the loopback address only. The Blender add-on socket itself has no authentication, so do not expose port 9876 to a network.
- No credentials, API keys, or account tokens are stored in this bundle. The environment pins a local uvx launcher and the managed Python 3.11 runtime.

## Limits

- The MCP endpoint is the Blender GUI process, not the Three.js game runtime. The game assets at `public/textures/living-atmosphere/` can be loaded as images or shaders in Blender, but that does not back-port Blender node trees into the game.
- Tool schemas are loaded on demand to keep the DSH prompt small. If the catalog tool is not available yet, open a new session or confirm this bundle is installed and enabled.
- LICENSING: the bundle code is local workspace content. MCP for Blender is a third-party package (PyPI distribution `mcp-for-blender`, pinned 2.7.0); review its license and cloud-account terms before using paid generators or render services.

## Verification note

Pre-install checks on 22 Dec 2026: the JSON manifest, YAML patch, exported locale metadata, and original SVG icon passed local validation; the icon was rasterized in headless Chrome. The live MCP endpoint returned Blender 5.3.1 / add-on 2.11 / protocol 23 with `up_to_date: true`. See `docs/blender-mcp.md` in the Atlantis workspace for the full receipts and for the separate installation/activation result.