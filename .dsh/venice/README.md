# Venice skill for DSH — setup state

Status: installed and verified (2026-12-23).

## Installed skill

`.agents/skills/venice/SKILL.md` — verbatim copy of https://venice.ai/skill.md
(15,875 bytes, SHA-256 `6facc4fed02b7cae105f921cf83ab9d9c05e92d04207e0bdc63dd5345d36db88`).
DSH reads this from the project skill root `<repo>/.agents/skills` (rank 200) in the
`<name>/SKILL.md` bundle layout; its frontmatter parses with `name: venice`.

Runtime check: a new session created after the preset change ("Greeting",
`session-54d6123a-1f9a-4375-8deb-30fcea3d3aa6`) has an `<available_skills>` section
with the `venice` entry (description included) in its recorded system prompt.

## Enable the skill loader in the active `blender-all` preset

The active `blender-all` preset (dsh-blender-plugin 0.9.2) did not mount the
preset-level skill plugins, so the skill catalog was absent.

`enable-blender-all-skill.sh` appended a full `preset-blender-all` override to
`~/.dsh/profiles/web/cordis.patch.yml` (backup:
`~/.dsh/profiles/web/cordis.patch.yml.bak.20261223-053414`).

It adds ONLY the two preset-level rows:

    - id: skill-filesystem
      name: '@deepseek-ai/dsh-skill-filesystem'
    - id: tool-skill
      name: '@deepseek-ai/dsh-tool-skill'

Do NOT add `@deepseek-ai/dsh-skill` here: that registry is provided by the host
composition (dsh-base). Adding it to the preset fails the preset load with
`skill (@deepseek-ai/dsh-skill): service "skills" has been registered at <SkillRegistry>`.

After reload, Settings → Agent presets loads `Blender 综合（建模 + 动画）` with no
error, and its configuration view lists `skill-filesystem` and `tool-skill`.

- DSH reloads the profile patch live; open a NEW session to get the skill
  (existing sessions keep their recorded preset).
- rollback: copy the backup back over `cordis.patch.yml`.
- The override is the full preset config, so re-apply after a dsh-blender-plugin
  upgrade to pick up the newest preset changes.

## Venice provider and credential

Configured in DSH Settings → Models (by the user, before the preset patch):

- `llm-pi-ai` provider `venice`, api `openai-completions`, baseURL
  `https://api.venice.ai/api/v1`, `apiKeyEnv: VENICE_API_KEY`, 146 models.
- credential `VENICE_API_KEY` stored in `~/.dsh/.credentials.yaml` (not in the repo).

Live check: a 1-token POST /chat/completions (model `venice-uncensored-1-2`) returned
HTTP 402 "Insufficient USD or Diem balance to complete request" — the key is
authenticated but the account has no credit. Add credit at
https://venice.ai/settings/api. `/billing/balance` returned 401 "Admin API key
required" (expected: this is an inference key).

## Optional: MCP tools (not configured)

- Venice MCP server: `npx -y --ignore-scripts @veniceai/mcp-server@0.3.2` with
  `VENICE_API_KEY` in env.
- Docs MCP (no key): https://docs.venice.ai/mcp
