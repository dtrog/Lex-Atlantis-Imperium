# Wave 1 — DeepSeek Harness & AI Workflow Review

> **Seat:** DeepSeek Harness / AI Workflow Engineer · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** can the gamedev wave be repeated without re-deriving it — skills, briefs, gates, memory, routing — and where can AI improve the walkable 3D city without adding another dashboard?

## Verdict

**Conditional pass — every ingredient is running; the repeatable playbook is not.** DSH 0.3.0-rc.4 is already doing the hard part: ten Wave-1 seats claim single-file tasks on a shared board while running as subagents (5 active of a 16 limit, depth ≤ 2), under a root goal and a web profile that allows four DeepSeek routes across two providers (`deepseek-account` / `deepseek-official` × `deepseek-flash` / `deepseek-v4-pro`). The same runtime also carries workflow orchestration, durable scheduling, a session-query backend, local skills and compaction — most of it unused by this wave.

What is missing is the layer that makes the *next* wave cheaper than this one: no `lex-gamedev-team` skill, no report template, no synthesis task (`00-synthesis.md` is promised by the README but absent, and no board task owns it), no deterministic check that ten reports exist with the required sections, no learnings ledger, and a README that still says "nine seats" and omits this tenth report. Seat briefs are copied prose and "read-only / write only your file" is advisory. None of this needs a plugin or approval: it is four repo files and one `npm run` command.

The game's AI stack is in better shape than the wave harness: four providers configured and healthy at sample time, ordered failover with cooldowns (a free OpenRouter model was active), 35 s fetch timeouts, refusal re-frame + oblivious oracle, and deterministic fallbacks on the sensitive endpoints. Its biggest gap is the **3D focus**: `ImperiumWorld3DView.tsx` contains zero `/api/` calls, the Trial of Spirit is authored rather than generated, and the companion drawer receives *no* campaign state while the Envoy receives 3.5 KB of it. The cheapest high-value fix is one shared "world card" plus an in-world failure line — not another panel.

**One-line priority:** P0 = the Wave Kit (skill + template + `wave:check` + synthesis task); P1 = companion/world grounding + in-world failure fallback, then Examinator flavour, cost/latency telemetry and prompt contract tests; P2 = praeco/ambient "whisper" as LLM garnish.

## Evidence inspected

- **DSH runtime** — `cordis_inspect` Host `Runtime.getVersion` → **0.3.0-rc.4**; `Config.listConfigs` → **253** live host entries; profile `web` at `~/.dsh/profiles/web`; GUI `http://127.0.0.1:3080`; game server listening on `127.0.0.1:3000`. Packaged Desktop install inside `app.asar`; `dsh-doc` loaded before any DSH claim.
- **Profile** — `~/.dsh/profiles/web/cordis.patch.yml` (43 lines): model allow-list 10–22, default model 23–28, subagent 29–33, presets 34–38, PTC 5–9, CUA 39–43. `package.json` lists 9 bundles (`dsh-base`, `dsh-web-app`, session-titles, auto-review, plugin-market, inspector, `dsh-plugin ^2.6.0`, ui-connectors, `dsh-blender-plugin`).
- **Live config inventory (host)** — includes `agent-team` + `tool-agent-team`, `subagent` + in-process spawn/fork, `workflow-ptc` + `tool-workflow`, `goal` + `tool-goal`, `schedule` + `tool-schedule`, `skill`/`skill-filesystem`, `token-meter`, `compaction-basic`, `session-query-sqlite`, `session-reference`, `experimental-inspector`, `cua-macos`.
- **Session surfaces** — skills catalog of 9 (incl. `dsh-doc`, `blender-modeling`, the two repo skills); `subagent`, `subagent_fork`, `send_message`, `list_agents`, `wait_agent`, `team_task_*`, `workflow`, `schedule_*`, `todo_write`. `list_agents` 22:56 → 5 running / limit 16; `list_subagent_models` → `deepseek-account` (`deepseek-flash`, `deepseek-v4-pro`) and `deepseek-official` authorized.
- **Shared board** — `team_task_list`: 16 tasks; **7–16** are the ten Wave-1 seats (01 redteam … 09 audio + this `10-deepseek-harness`), each with a report path and owner; **1–6** are completed implementation tasks from the preceding civic pass. task-16 claimed rev 1 → 2. No synthesis task and no `blocked_by` edges.
- **Skill files** — `.agents/skills/lex-civic-role-design/SKILL.md`, `.agents/skills/lex-blender-world-art/SKILL.md`: YAML `name`, `description`, `whenToUse` (1–6) then project rules; referenced by `docs/civic-life-and-quarter.md:308–310`.
- **Wave protocol** — `docs/gamedev-team/README.md` (39 lines): "nine seats" 9, roster 11–21, waves table 25–31 (`00-synthesis.md` 29), rules 33–39. Peer reports read in full/part: `09-audio-engineer.md` (186 lines) plus headings of 03, 04, 05, 06; sizes at 22:55: 27.8–36.4 KB. Reports were still landing during inspection.
- **AI docs** — `docs/ai-architecture-multi-llm-and-testing.md` (262 lines): §I router/refusals 13–29, §II companions 33–45, §III Architect/Judges 49–67, §IV swarms 71–133, §VI.5 wire contracts 181–196.
- **Server** — `server.ts` (2,675 lines): provider meta 107–230, call helper 400–465, text/JSON wrappers 467–610, LLM routes 921–1496, 1621–1795, 1894–2000, 2004–2152, 2189–2424, 2429–2606; `hasAnyConfiguredProvider` 234; news cache 1268–1269; security 2667.
- **Router/reframe** — `src/game/llmFailoverRouter.ts` (439 lines; ordering 284–438, classifier 63–157, cooldowns 93/117/133/148/155); `src/game/llmReframe.ts` (110 lines; `detectRefusal` 39–44, oracle 100–109); `src/game/singleFlightCache.ts`.
- **Client wiring** — `EnvoyDrawer.tsx` 188–213 (`gameContext`), 215–235 (POST, failover aside); `CompanionChatDrawer.tsx` 62–65 (`bond`, `stage`, `guidedStep`), 121–135 (POST, `data.reply || data.error`); one-line summaries at `CodexView.tsx:274`, `CouncilView.tsx:256`, `PolityView.tsx:894`, `SwarmCommandPanel.tsx:196`.
- **3D / Trial** — grep of `ImperiumWorld3DView.tsx` for `fetch(` or `/api/` → **0**; `VettingSpeechOverlay.tsx:133–154`; authored dockets `polityEngine.ts:28–130` + variants 134–221, seeded pick 231–247, `resolveVettingInquiries` 252–257; save validation `saveSystem.ts:1315–1326`; barker `arenaBarker.ts:18–49, 93–285`, used at `CombatArena3D.tsx:1389, 4821–4847`.
- **Tests** — counts: `llmFailoverRouter.test.ts` 10, `llmReframe.test.ts` 4, `companionGuide.test.ts` 9, `companionLore.test.ts` 14, `worldArchitect.test.ts` 9, `swarmEngine.test.ts` 11, `audienceEngine.test.ts` 6. E2E's only AI assertion is `GET /api/llm-config` → 200 (`tests/e2e/tier1-features.e2e.mjs:1808–1821`); app-driver passes `...process.env` (91–99). `docs.test.ts` scans top-level `docs/*.md` only, so `docs/gamedev-team/` is not gated by it.
- **Live `GET /api/llm-config`** (read-only, 22:55 CET): `activeProvider: openrouter`, `activeModel: nvidia/nemotron-3-ultra-550b-a55b:free`, `autoFailoverEnabled: true`; all 4 providers configured and healthy, zero consecutive failures. `.env` key names include `DEFAULT_LLM_PROVIDER` and per-provider `*_MODEL` overrides (values not inspected); the snapshot reports `openai.defaultModel: gemini-3.8-flash` and `custom_openai.defaultModel: deepseek-flash` — verify those against their base URLs.
- **Limits** — `plugin_manager` `list_plugins` was rejected (requires danger-full-access; approval disabled), so plugin inventory is the profile manifest + live config, with no installs attempted; `schedule_list` answered `subagent_session` ("A delegated subagent cannot use scheduled tasks"); no LLM call, unit test, E2E or UI interaction was run.

## Current harness map

| Layer | Available here | Used by Wave 1 |
| :--- | :--- | :--- |
| **Models** | `deepseek-account/deepseek-flash` default at `reasoningEffort: max`, `deepseek-v4-pro`, mirrors on `deepseek-official`; allow-list `cordis.patch.yml:10–28` | every seat inherits the one default; no per-seat routing observed |
| **Delegation** | `subagent`, `subagent_fork`, `send_message`, `list_agents`, `wait_agent`; `maxDepth: 2`, `maxActiveSubagents: 16` (patch 29–33) | 10 independent seats: 5 running, 5 inactive at 22:56 (lead separate); depth 1 |
| **Shared state** | `team_task_create/get/list/update` with `write_scopes`, `blocked_by`, revisions | 16 tasks, 10 seats, one report per task; no blockers, no synthesis task |
| **Orchestration** | `workflow` + `workflow-ptc` (persistent-in-memory, `scriptPersistence: false`) | not used; no workflow run visible to this seat |
| **Skills** | registry + filesystem provider; `.agents/skills/<name>/SKILL.md` with `name`/`description`/`whenToUse` | 2 repo skills (Blender art, civic roles); none for gamedev waves |
| **Goal** | root goal + `tool-goal`, event-sourced per session | reported in the lead's brief; no seat-level goals |
| **Schedule** | host `schedule` + `tool-schedule`; subagents get `subagent_session` | unavailable to seats; unused |
| **Memory** | session persistence, `session-query-sqlite`, `session-reference`, compaction | not used for cross-wave learning; reports are the only record |

**How the wave was actually run.** The lead creates one board task per seat (`description`, `writeScopes`) and sends matching chat briefs; the seat claims (task-16: rev 1 → in_progress, rev 2), reads, writes only its file, and self-completes. There is no shared outline: formats diverge (the audio report adds a "Read-only" footer; this report uses the lead's frozen headings). Reports are long — observed peers run 151–213 lines, 25.6–36.4 KB — each ending in one Wave-2 task and Confidence. The README states the rules in five bullets (33–39) but still advertises nine seats (9, 11–21) while ten exist.

**Structural gaps (what to fix first).**
1. **No synthesis owner.** README:29 promises `00-synthesis.md`; no board task, owner or template exists; after ten self-completions the lead must read ~300 KB and rank ten tasks by hand.
2. **No gate.** Completion is self-attested. Nothing checks 10/10 files, required sections, or that each Wave-2 task has files + acceptance; a missing report would surface only during synthesis.
3. **No reusable protocol.** The rules live in copied briefs, not in a discoverable skill; the next session re-derives the roster, evidence grammar and read-only conventions.
4. **Read-only is advisory.** `write_scopes` is an ownership hint, not a lock; `git status` also shows the pre-wave dirty tree, so "only my file changed" is honour-system.
5. **No durable learnings.** No decision/ledger artifact survives except ten long reports; Wave 2 and 3 will re-read instead of consulting a short accepted/rejected record.
6. **Unused leverage.** `workflow`, per-call pro-model routing and the session-query backend exist; scheduling needs approval, and the query backend needs its model-facing tool enabled (H10).

## Recommended agents / skills / plugins / workflows

Effort: **S** < ½ day, **M** ≈ 1 day. "Needs approval" = the user must authorise before this session may do it; everything else is a repo file (still subject to normal review).

| # | Change | Why | Effort | Risk | Needs approval? |
| :--- | :--- | :--- | :---: | :---: | :--- |
| H1 | **`lex-gamedev-team` local skill** — `.agents/skills/lex-gamedev-team/SKILL.md` with the existing frontmatter shape: roster (10 seats + lead), claim→read→write-one-file→complete lifecycle, report contract, seat-brief template, write-scope rules, synthesis steps, DSH tool notes | One discoverable source replaces copied prose; the next seat starts from the same rules; matches the two project skills already in the filesystem provider | S | Low | No — repo file |
| H2 | **Report + synthesis template** — `docs/gamedev-team/REPORT_TEMPLATE.md`: required headings, evidence grammar (`file:line` or command output), an explicit **Unverified** list, read-only footer; include a `00-synthesis.md` skeleton and Wave-2 task contract (goal / files / acceptance / out of scope / runner-up) | Peers already converge on Verdict → Evidence → Findings → Wave-2 task → Confidence; freeze it and bound reports at ~200 lines so synthesis stays cheap | S | Low | No |
| H3 | **`scripts/gamedev-wave.mjs` + `npm run wave:check -- --wave 1`** — dependency-free, offline: expected seat files present, required headings, non-empty Wave-2 task, leftover placeholders, broken local links; `--json` manifest; `--require-synthesis` gate | The only gate today is a human reading ten files; this turns "10/10 complete" into an exit code the lead can run before synthesis | M | Low | No |
| H4 | **Create the synthesis task now** — owner lead, `blocked_by` 7–16, deliverable `docs/gamedev-team/wave-1/00-synthesis.md`; accepted task lists owner/files/acceptance, rejected lists reason, conflicts resolved | README:29 promises the file but no task or owner exists; without it Wave 2 starts from ten unranked lists | S | Low | No — board change only |
| H5 | **Fix roster drift in `docs/gamedev-team/README.md`** — 10 seats incl. this one, drop "nine", link the skill/template/script, add a per-wave "after the wave" checklist | "Nine seats" (line 9) and the 9-row roster (11–21) contradict the 10 live seats and `10-deepseek-harness.md` | S | Low | No |
| H6 | **`docs/gamedev-team/LEARNINGS.md`** — append-only; one block per wave: accepted / rejected / what held / what failed / links to reports | Reports are large; a 20-line ledger is the memory Wave 2 and 3 actually need (and is searchable) | S | Low | No |
| H7 | **Freeze the seat-brief prompt** — role + single question + non-goals + read-first list + evidence rule + deliverable path + frozen headings + write scope + "report only, do not implement" + "state what you did not verify" + one Wave-2 task | The task description and chat brief currently duplicate prose; a frozen block removes omissions and makes seats comparable | S | Low | No |
| H8 | **Seat-aware routing** — per-call `model` on `subagent`/`subagent_fork`: keep breadth seats on default `deepseek-flash` (effort max); use `deepseek-v4-pro` for synthesis, redteam or architecture where judgment pays | The profile allows four routes (10–22) but all seats inherit one default; per-call selection needs no profile edit. Changing defaults/allow-list does | S | Low | No per call; **Yes** to change defaults |
| H9 | **Use `workflow` for synthesis extraction, not authoring** — read the ten reports, return schema `{report, verdict, wave2Task, files, confidence, conflicts}`; the lead writes `00-synthesis.md` | Read-only map over long reports is what the workflow tool is for; report writing stays on the filesystem + board where one-writer scopes matter | S–M | Low | No |
| H10 | **Optional plugins (recommendation only)** — `@deepseek-ai/dsh-tool-session-query` (session-query-sqlite is already configured), `@deepseek-ai/dsh-timeline`; cross-model reviewer via `dsh-subagent-claude-code` / `dsh-subagent-codex` if desired | Session search makes prior decisions recallable; timeline improves long-wave progress visibility; a cross-model redteam seat is a real diversity gain. None is needed for Wave 1 | M | Med | **Yes** — install/enable changes the profile; cross-model may need credentials |
| H11 | **Ask the user to schedule a wave reminder** — e.g. weekly `this_session`: "run `npm run wave:check -- --wave N`, read `LEARNINGS.md`, open `00-synthesis.md`"; optionally a monthly docs-drift audit | Host has durable scheduled tasks, but a delegated subagent gets `subagent_session`; automation is only safe when the user explicitly asks for it | S | Low | **Yes** — user-requested only |
| H12 | **Goal hygiene** — one root goal per wave campaign (review → implement → validate), no per-seat goals; after a resume, re-arm the goal; set `max_goal_rounds` if a campaign could loop | Keeps lead continuation bounded; seats are single-turn deliverables; avoids competing auto-continuation loops | S | Low | No — already in use |

**Seat-brief pattern (paste into future tasks).** (1) Role + one question; (2) non-goals — "review only, no app edits, no new overlays"; (3) read-first list of 3–6 named files + the relevant guide, not "read the repo"; (4) evidence rule — `file:line` or observed command output, anything not executed goes under *Unverified*; (5) exact deliverable path and frozen headings, ~150–250 lines; (6) one Wave-2 task with goal, files, acceptance, out of scope, runner-up; (7) footer — what was not done and "only file written is this report"; (8) "the lead owns synthesis" so seats do not edit the README or others' files.

**Agent/seat ideas.** A **continuity editor / synthesis seat** (lead-owned, or the H9 workflow) returning a conflict matrix and de-duplicated Wave-2 list; a recurring **AI surface owner** (this seat) that vets every new LLM endpoint against the rules in the next bullet; optional **cross-model redteam** via a different provider. Do not grow the review roster beyond ten without dropping a seat — overlapping advice is the main synthesis cost.

**Skill ideas beyond H1** (all S, repo-only, no approval): `lex-world-district-builder` (the contract for adding a 3D district: coordinates/landmark registry, raycast targets, colliders, tri budgets, manifest/preview, save and E2E anchors — pairs with `lex-blender-world-art`); `lex-art-review` (how to judge screenshots against `docs/civic-art-direction.md`: required eye-level/hero views, label budget, ink rules, what counts as evidence); `lex-ai-surface` (server-only keys, `runText/JsonWithAutoFailover`, deterministic fallback, context card, length caps, eval fixture — so the next AI feature cannot re-introduce a 2D chat dashboard).

**Verification gates (cheap, no install).** Before synthesis: `npm run wave:check -- --wave 1 --require-synthesis` plus `git status --short` showing nothing new outside `docs/gamedev-team/wave-1/` since the wave opened. For Wave 2: `npm run lint`, the focused `tsx --test` files, the one focused E2E, then the wave check again. Every accepted Wave-2 task names owner, files, acceptance and a rollback note; reject tasks whose file lists overlap another accepted task.

**Keep as-is.** `dsh-blender-plugin` already serves the 3D art loop; `plugin_manager` operations need approval in this profile and are not needed for this wave; do not enable `experimental-auto-review` for a read-mostly, approval-disabled review wave.

## AI-related game improvements

**What is already good — keep it.** One OpenAI-compatible path, server-only keys, 18 provider-spending routes (`server.ts`; doc wire table `docs/ai-architecture-multi-llm-and-testing.md:181–196`); ordered failover (preferred healthy → siblings → cooling last), a secondary model per provider and skipping account-wide failures (`llmFailoverRouter.ts:284–438`); 35 s fetch / 120 s attempt timeouts and 45 s / 5 min / 30 s cooldown classes (63–157); refusal re-frame + oblivious oracle with valid JSON never mistaken for a refusal (`server.ts:502–539, 585–610`; `llmReframe.ts:39–71, 100–109`); 60/min general and 12/min LLM rate tiers with loopback-only config. Judges and Swarm already distribute turns across providers (`server.ts:2070, 2086, 2493, 2516`) — the seed for seat-aware AI.

| Route (gameplay-facing) | Grounding today | Failure path today |
| :--- | :--- | :--- |
| `/api/chat` (Envoy) | client `gameContext` ≤ 3,500 chars (`server.ts:939`): cycle, dominance, dinarii, rivals, combat — no alignment, office/civic role, trust or district | 503 without a provider; 500 raw error text (975) |
| `/api/companion-chat` | **none** beyond companion name/order + player name (`server.ts:1724–1764`) | deterministic only when no provider is configured (1778–1785); 500 otherwise (1787–1789) |
| `/api/companion-lore` | one-line `campaignSummary` incl. ethics (`CodexView.tsx:274`) | authored/oracle fallback inside; outer 500 (1998) |
| `/api/audience` | `campaignSummary` (`CouncilView.tsx:256`) | deterministic council fallback (2336) |
| `/api/architect-propose` | `campaignSnapshot` + anomalies; 3 judges round-robin across providers (2070–2089) | 500 (2152) |
| `/api/swarm-deliberate` | `campaignSummary` + agents; per-agent `preferredProvider` (2493–2518) | deterministic offline protocol when no provider (2469); 500 on error (2604) |
| `/api/vetting-questions` | none | deterministic fallback (1718); **no client caller** |
| vetting-candidates, torture-act, family-chat, courtship-chat | caller context | deterministic fallback on failure |

### AI-1 (P0) — Give every voice the same short world card

`/api/chat` is grounded through a client-built `gameContext` (`EnvoyDrawer.tsx:188–213`; server caps it at 3,500 chars, `server.ts:939`), but that object has no ethics/alignment, office or civic role, trust, duty or district. `/api/companion-chat` gets **no** campaign state at all: only companion name/order, player name, history and message (`server.ts:1724–1764`; `CompanionChatDrawer.tsx:121–134`), though the drawer already computes `bond`, `stage` and `guidedStep` (62–65). The other AI callers each hand-write a different one-liner (`CodexView.tsx:274`, `CouncilView.tsx:256`, `PolityView.tsx:894`, `SwarmCommandPanel.tsx:196`).

**Change:** add a pure `buildAiContextCard(campaign, { maxChars: 1200 })` (`src/game/aiContext.ts`) emitting fixed lines — stage, office/title, civic role, current district/landmark, active duty + trust, Trial state, ethical standing band, cycle/dominance, one recent choice, the guided next step. Send it to `/api/companion-chat` as a new optional, server-clamped `campaignContext`; reuse the same card for `/api/chat` (replacing the ad-hoc object) and later for audience/swarm. Small, testable, no new endpoint. This is what makes the companion relevant to the world the player is actually standing in.

### AI-2 (P0) — An in-world failure line, never a raw provider error

`fallbackCompanionReply` exists (`server.ts:268`, used 1778–1785) but runs only when *no* provider is configured. With providers configured, a total failure returns a 500 whose body is the raw "All configured LLM providers failed (…)" text (1787–1789), and `CompanionChatDrawer` writes `data.reply || data.error` straight into the companion's speech log (133). Envoy likewise renders raw `err.message` as a message (284–286). Fifteen routes answer with raw `errMsg` 500s (975, 1036, 1091, 1147, 1209, 1259, 1412, 1430, 1496, 1787, 1889, 1998, 2152, 2424, 2604). Audience and torture already fall back deterministically (2336, 2413–2419); vetting has a deterministic catch (1718) and swarm an offline path only when no provider exists (2469).

**Change:** in the `/api/companion-chat` (and `/api/chat`) catch, return `fallbackCompanionReply`-style in-world text with `provider: 'deterministic-fallback'`; include `failoverNotice` in the payload; the drawer maps non-OK/network to an in-world line instead of server text. Low risk; directly protects the fiction the Oblivious Oracle was built for.

### AI-3 (P1) — Cost/latency visibility, per-endpoint caps, caching

`callOpenAiCompatibleChat` keeps only the message text (460–464): no `usage`, no latency, no counters anywhere in `server.ts`. The request body sets only model, messages and `response_format` (421–437) — no `max_tokens` or `temperature`. `GET /api/llm-config` exposes provider health only (805–826), and `activeLlmConfig` is in-memory (set at 228, reassigned at 902), so a restart reverts to the env default. Only the news auto-ingest uses `createSingleFlightCache` (1269); lore/history/vetting prompts are billed every time. The live snapshot shows env-overridden defaults (`openai.defaultModel: gemini-3.8-flash`, `custom_openai.defaultModel: deepseek-flash`) worth confirming against their base URLs.

**Change:** have the call helper return `{ text, usage?, latencyMs }`; keep a bounded in-memory metrics map (per provider/endpoint: calls, failovers, p50/p95 latency, tokens when upstream reports them; estimated cost only if prices are configured) and expose it read-only. Add explicit per-endpoint `maxTokens`/`temperature` starting values (chat ~400, JSON ~900) and test with a fake upstream. Wrap shared, non-personal prompts (e.g. `/api/historical-search` by query, `/api/vetting-questions` by seed; `/api/explain-lore` only by full context hash) in `createSingleFlightCache` — the helper was written for exactly this (its header 1–12). Do not cache chat/companion.

### AI-4 (P1) — Examinator-III is the one in-world AI surface worth wiring

`ImperiumWorld3DView.tsx` makes zero `/api/` calls; the in-world Trial calls `resolveVettingInquiries(campaign)` (`VettingSpeechOverlay.tsx:133–154`), which returns the persisted docket or the authored four (`polityEngine.ts:252–257`); dockets are seeded from two authored variants per pillar (231–247). `/api/vetting-questions` (`server.ts:1659–1722`) is an LLM docket generator with a deterministic fallback but **no caller** (grep: only `server.ts:1659, 1717` and `httpRateLimit.ts:80`). As written it accepts arbitrary `pillar` strings and emits non-persistent `vet_llm_question_<i>` ids; because passing is validated by id against the live docket (`saveSystem.ts:1315–1326`), regenerating questions between visits would silently un-complete a passed Trial.

**Change (safe):** keep the authored docket, ids, option semantics and pillars; use the LLM only for Examinator *flavour* — one short `examinatorReply` per option, generated once and persisted into the existing `vetting.inquiries` structure (`inquiry.options[i].examinatorReply`), with the authored line as fallback. If a full docket is wanted later, harden first: pillar whitelist, exactly one per pillar, stable pillar-keyed ids persisted when the docket is created. This keeps the opening 3D set piece authored-consistent and save-safe.

### AI-5 (P1) — Prompt contract tests and a small eval set

Unit coverage is router/reframe + engines (counts above); no HTTP-level fake-provider test hits any LLM endpoint, and the only E2E AI check is `GET /api/llm-config` = 200 (`tier1-features.e2e.mjs:1808–1821`). Prompt behaviour ("2–5 sentences", JSON keys, in-character, no lecturing) is enforced only by wording and slicing. **Change:** add a local fake OpenAI-compatible server (`node:http`, 127.0.0.1) and spawn `server.ts` against it (env wins over `.env` because `dotenv/config` does not override existing env; app-driver passes `...process.env`, `tests/e2e/app-driver.mjs:91–99`). Assert response shape, length caps, enum sanitisation, malformed JSON / 429 / refusal → reframe + fallback, and failover order. Add ~12 fixed campaign fixtures with a rubric (in-character, cites a clause, ≤ N words, uses a supplied world fact) run manually/paid, not in CI.

### AI-6 (P2) — Praeco and the 3D city: deterministic first, LLM as garnish

The arena barker is pure authored templates hashed by beat (`arenaBarker.ts:93–285`, used at `CombatArena3D.tsx:1389, 4821–4847`); there is no NPC dialogue system in `world3d`. Any LLM here needs a new cached endpoint, caps and a deterministic fallback, and its value is below AI-1/2. **Change (after AI-1/2):** at most one 1–2 sentence "whisper" per district entry or per bout, generated from the world card + current beat, cached by `(cycle, district, beat)` and falling back to the authored line; show it in the existing speech/barker boxes, never a new chat panel. No streaming, ≤ 1 request per entry.

**Guardrails for any AI change.** No new 2D AI panel — wire into an existing speech/barker/companion surface; no LLM-authored docket replacing authored ids without persistence and pillar hardening; no LLM in save validation; no raw provider error or refusal shown to the player; no caching of personal chat; no plugin install, auto-permission/auto-review enable or schedule without the user; no key or raw `process.env` in any prompt or client payload. Prompt/grounding changes need a unit test or source-contract test plus a listed *Unverified* note.

## Wave-2 task

### W2-HARNESS-01 — "The Wave Kit": `lex-gamedev-team` skill + report template + `wave:check` + synthesis task (P0)

**Goal:** the next review or implementation wave is launchable and checkable from repo files alone: one skill, one template, one `npm run wave:check`, one synthesis task. No app code, no profile changes, no installs, no network.

**Files (≈250–350 LOC including prose):**
1. `.agents/skills/lex-gamedev-team/SKILL.md` — same YAML frontmatter as the two existing repo skills; 10-seat roster + lead; wave lifecycle (claim → read → write one file → complete); report contract (the headings in this report, evidence grammar, Confidence, read-only footer); write-scope etiquette; seat-brief template; synthesis steps; DSH notes (subagent for seats, `workflow` for extraction, schedule only by lead/user, per-call model routing); explicit "no app edits in review waves, no new overlay".
2. `docs/gamedev-team/REPORT_TEMPLATE.md` — seat skeleton plus `00-synthesis.md` skeleton (accepted tasks with owner/files/acceptance, rejected with reason, conflicts, next-wave queue) and the Wave-2 task fields (goal / files / acceptance / out of scope / runner-up).
3. `scripts/gamedev-wave.mjs` + `package.json` script `wave:check` — `node scripts/gamedev-wave.mjs --wave 1 [--json] [--require-synthesis]`: expected report files, required headings, non-empty Wave-2 task, leftover placeholders, local link resolution, duplicate Wave-2 titles, length warning; exit 1 with a readable issue list; self-test on a temp fixture.
4. `docs/gamedev-team/README.md` — 10 seats incl. DSH & AI, drop "nine", link skill/template/script, Wave 1 result, "after the wave" checklist.
5. `docs/gamedev-team/LEARNINGS.md` — initial template + one Wave-1 entry.
6. Board-only step (no file): create the synthesis task owned by the lead, `blocked_by` 7–16, and have the lead write `docs/gamedev-team/wave-1/00-synthesis.md`.

**Acceptance:**
- `npm run wave:check -- --wave 1 --require-synthesis` exits 0 once 10/10 reports and `00-synthesis.md` exist; exits 1 listing missing files/headings when a fixture is incomplete; `--json` prints `{ wave, reports, missing, issues }`.
- The skill appears in a fresh DSH session's skill catalog next to `lex-blender-world-art` / `lex-civic-role-design` (verified in a new session; no profile edit).
- README lists 10 seats and no longer says "nine"; its links resolve; `docs.test.ts` stays green (it scans top-level `docs/*.md` only); `npm run lint` unchanged.
- `git diff --stat` touches only `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/{README,REPORT_TEMPLATE,LEARNINGS}.md`, `scripts/gamedev-wave.mjs`, `package.json`; no app code, no profile files, no installs, no new dependencies.

**Out of scope:** any AI feature change. **Runner-up if the lead wants product-facing AI this wave — W2-AI-01 "Every voice knows the city":** `src/game/aiContext.ts` + test, pass its card into `/api/companion-chat` and `/api/chat` (replacing Envoy's ad-hoc object), add an in-world fallback instead of 500s, update `CompanionChatDrawer.tsx` / `EnvoyDrawer.tsx`. It touches `src/` + `server.ts` only, so it can run beside W2-HARNESS-01 if the lead wants both; assign separate owners.

## Confidence

- **High** — DSH version, profile values, live config inventory, board state, README drift, LLM source wiring and line references, test counts, and the read-only `GET /api/llm-config` snapshot: read directly from runtime tools or files this session; `dsh-doc` was loaded first.
- **Medium** — effort estimates and the claim that a world card improves companion quality are design inferences, not measured; the `openai.defaultModel: gemini-3.8-flash` observation depends on env/base-URL intent I did not read; agent state (5 running) and wave files changed during inspection.
- **Unverified** — no LLM call, unit test, E2E or browser interaction was run; the lead's goal text and any workflow usage were not visible to this seat; `plugin_manager` listing was denied and `schedule_list` refused, so plugin availability beyond the profile manifest/config inventory is unconfirmed; whether a fresh session discovers the proposed `lex-gamedev-team` skill is a Wave-2 acceptance check.
- **Read-only:** the only file written is this report (`docs/gamedev-team/wave-1/10-deepseek-harness.md`); no app code, tests, profile config, plugins or git state were changed; task-16 is completed.
