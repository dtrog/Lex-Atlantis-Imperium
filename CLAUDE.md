# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Lex Atlantis: Imperium — a dystopian Cyberpunk × Roman Empire grand strategy / tactical RPG running as a single-process web app: an Express server (`server.ts`, executed via `tsx`, no compile step) that serves a React 19 + TypeScript + Tailwind 4 + Three.js client. All game logic lives in plain TypeScript engines with zero React dependencies. All LLM features (Envoy chat, audiences, Architect & Judges, Swarm deliberations) call Google Gemini / OpenAI-compatible APIs strictly from the server.

**Civic design frame (current).** The walkable 3D city — `world3d`, with the Blender-built Civic Quarter across the north bridge and Examinator-III's in-world Trial of Spirit — is the main play surface from `vetting` up. Stage 1 answers Examinator-III's four authored inquiries in the FF7-style `VettingSpeechOverlay` speech bubble at the Gate of Initiation and launches the Regula Octava duel via `BattleTransition`; afterwards a Doctrinal Office resolves to one of seven civic roles (`civicRoleForOffice`), each with three authored duties taken at Civic Posts I–III or directly in `CivicRolePanel`. The 3D viewport is the full-width hero (dossier, roster and role panel sit below it). The **War Table** is stage-gated: hidden below Magistrate (legacy `wartable` routes/saves repair to `world3d`), and live again at **Magistrate+**, where `declareWar`, foreign `siege` / `assassination` campaigns (via the 3D AP `CombatArena3D`), tech licensing and AMS trade corridors sit alongside the role-bound **Civic Instruments** panel. `WarTableView`, `declareWar` and the foreign-affairs engines are therefore active play surfaces at that rank, not dormant compatibility code. Guides: `docs/civic-life-and-quarter.md` (roles/trial protocol) and `docs/civic-art-direction.md` (ink-woodcut look, character GLBs, speech/transition, audio). Role/duty rules: `.agents/skills/lex-civic-role-design/SKILL.md`; Blender asset pipeline: `.agents/skills/lex-blender-world-art/SKILL.md` (with the DSH `dsh-blender-plugin` `3.1.0-alpha.2` tools and `blender-modeling` skill; headless `blender_run` jobs build the GLBs).

## Commands

- `npm run dev` (or `npm start`) — dev server starting at port 3000 (Express + Vite middleware, no build step). A busy port auto-advances to the next free one (up to 40); HMR shares the main HTTP server, so multiple instances can run side by side.
- `npm run build` — production client build to `dist/`; serve with `NODE_ENV=production npm start`; `npm run clean` removes build output
- `npm run tidy` — quiet workspace cleanup (`scripts/clean-workspace.mjs`): deletes `.DS_Store` files (skipping `.git/` and `node_modules/`), `tests/e2e/*.log`, and `artifacts/blender-smoke/`; `npm run tidy -- --dry-run` lists candidates without deleting. Everything else is kept.
- `npm run lint` — typecheck via `tsc --noEmit`
- `npm test` — all unit tests: `tsx --test src/game/*.test.ts` (node:test)
- Single test: `./node_modules/.bin/tsx --test src/game/combatEngine.test.ts` (filter by name with `--test-name-pattern "..."`)
- E2E suite: `node tests/e2e/run-e2e.mjs [--tier=1|2|3|4] [--filter=<regex>] [--swiftshader] [--build] [--json=<path>]` — the AppDriver (`tests/e2e/app-driver.mjs`) spawns the real server on an ephemeral port and drives headless Chrome over CDP (canvas/WebGL sampling, PNG diffs). Use `--swiftshader` on machines without a GPU. In sandboxed agent/CI environments prefix `E2E_CHROME_NO_SANDBOX=1` (adds Chrome's `--no-sandbox`; opt-in, default runs keep the sandbox). Living-arena smoke tests: `--filter="LA-"`.

## Architecture

**One server, two hats.** `server.ts` (~77 KB) is a single file containing every `/api/*` endpoint (chat, audience, architect-propose, swarm-deliberate, docs, llm-config, …), the multi-LLM failover plumbing, and route registration. In dev it mounts Vite middleware; in production it statically serves `dist/`. Keep it as one file — that is the project convention.

**Client layout**
- `src/App.tsx` — the screen router: a single `campaign: CampaignState` held in `useState` (shape defined in `src/game/types.ts`), with a `screen` value switching between views. An autosave effect persists via `saveSystem` to localStorage whenever `campaign` changes while playing.
- `src/components/` — one file per screen/view (TitleScreen, PolityView, WarTableView, TacticalCombatView, CouncilView, CodexView, …). 3D scenes are decoupled: canvas React components plus plain-TS simulators in `components/world3d/`, `scene3d/`, `citadel3d/`.
- `src/game/` — the engine layer: pure TypeScript game logic (no React/JSX), one domain engine per system (strategyEngine, lifeSimEngine, combatEngine, polityEngine, swarmEngine, saveSystem, …). Unit tests are colocated as `*.test.ts` in this directory — `npm test` only picks up that glob.

**Multi-LLM plumbing**
- API keys stay server-side only (`.env`, template in `.env.example`); the client never holds keys — it selects provider/model at runtime via `GET/POST /api/llm-config`.
- `src/game/llmFailoverRouter.ts` is shared client/server code; every LLM call runs through automatic failover across configured providers.
- Refusal recovery (`src/game/llmReframe.ts`): satirical game content that gets refused is re-framed as fiction and retried once, then falls back to a deterministic in-character "oblivious oracle" reply — never surface a raw refusal to the player.

**Doctrine vs. Developer Docs (FORBIDDEN TO EVER ATTEMPT AGAIN).** `doctrine/*.md` are authoritative, conceptual, in-world imperial texts written in Markus Vellus's voice — **never** developer specifications. **FORBIDDEN TO EVER ATTEMPT AGAIN:** NEVER create or restore doc-parity tests (`docParity*`, `arenaDocParity*`, `docParityRegistry.ts`, `test-parity*`), NEVER write unit tests that assert on prose, DA costs, stat formulas, hex colors, palette gates, or UI hooks inside `doctrine/*.md`, and NEVER inject developer specs, DA tables, formulas, CSS pixels, or `data-testid` lists into `doctrine/*.md`. Developer/technical docs belong only under `docs/`.

**Save compatibility.** `saveSystem.ts` persists to localStorage (6 named slots + autosave, `[F5]` quicksave, JSON export/import). `CampaignState` changes must tolerate old saves — provide defaults/fallbacks or repair logic.

## Gotchas

- The workspace path contains a `:` (`Lex-Atlantis:-Imperium`), so `fs.strict: false` in `vite.config.ts` must stay.
- The `copy-unbundled-src-assets` vite plugin copies `src/assets` into `dist/` so root-relative `/src/assets/images/...` URLs (used by generated image outputs) resolve in production builds — do not remove.
- `DISABLE_HMR` (set by AI Studio) disables HMR/file watching to prevent flicker during agent edits — do not modify that config block.
- `@` path alias resolves to the repo root (e.g. `@/src/game/types`).
- Unit tests run through `tsx` (TS + ESM directly); keep them named `src/game/*.test.ts` or they won't run.
- `.antigravity/*.pbtxt` and `.aistudio/` are AI Studio project snapshots, not source — ignore them.
- Commits follow conventional style with scopes (e.g. `feat(swarms): …`, `fix: …`).

## Docs map

- `docs/ai-architecture-multi-llm-and-testing.md` — LLM routing/failover, Architect & 3-Seat Council of Judges, demo walkthrough & test strategy
- `docs/arena-breeding-gambling.md` — the Amphitheatrum economy: **one real-time, auto-resolved 3D arena show style** (`src/game/arenaShow.ts`; no player AP/turns), the live book, interventions, the Ludus Magni season and *Ludi Cursus*; 3D turn-based AP combat is only for non-arena missions (brawl, vetting; foreign siege/assassination at Magistrate+)
- `docs/civic-life-and-quarter.md` — the active civic-age contract: the in-world Trial of Spirit, seven roles from the 22 offices, 21 duties and 42 choices, XP ranks, trust, save normalisation, the screen flow, the Blender Civic Quarter provenance/audit, the stage-gated War Table restored at Magistrate+, `npm run tidy` and the local skills
- `docs/civic-art-direction.md` — ink-woodcut / gothic / crowd / hologram art direction, the three Blender character GLBs grown from 2D portraits (`scripts/blender/civic_characters.py`), the FF7-style speech overlay and battle transition, the *Vigil of Ash* / *Cruor* score, honest limits and rebuild
- `docs/feature-overview-good-and-evil.md` — complete feature index by good/evil path
- `docs/gameplay-complete-guide.md` — full player-facing mechanics reference
- Remaining `docs/*.md` are per-system guides (slavery, eugenics, beasts, Zersetzung & propaganda, swarms, missions, political manipulation, …)
