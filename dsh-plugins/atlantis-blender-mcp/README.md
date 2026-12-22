# Atlantis Blender bridge

Local DSH bundle that connects the agent to a live Blender GUI through a pinned MCP for Blender stdio server.

- **Tool namespace:** `blender` (serverName)
- **Launch:** `/Users/damientrog/.local/bin/uvx --python 3.11 mcp-for-blender==2.7.0`
- **Blender endpoint:** `127.0.0.1:9876`
- **Loading:** on-demand, so DSH first exposes `mcp__blender__load_tools` and keeps the rest of the catalog until requested.
- **Guardrails:** MCP Python safe mode on, MCP telemetry off, loopback endpoint only. No API keys or credentials live in this bundle.

Install this directory through **Plugins → Add plugin** in DSH. A fresh GUI Blender must be running with the MCP for Blender add-on enabled before calling a tool.

See [docs/DETAIL.md](docs/DETAIL.md) for use and limitations. The workspace guide is at [docs/blender-mcp.md](../../docs/blender-mcp.md).