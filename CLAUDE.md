# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Lex Atlantis: Imperium — a dystopian Cyberpunk × Roman Empire grand strategy / tactical RPG running as a single-process web app: an Express server (`server.ts`, executed via `tsx`, no compile step) that serves a React 19 + TypeScript + Tailwind 4 + Three.js client. All game logic lives in plain TypeScript engines with zero React dependencies. All LLM features (Envoy chat, audiences, Architect & Judges, Swarm deliberations) call Google Gemini / OpenAI-compatible APIs strictly from the server.

## Commands

- `npm run dev` (or `npm start`) — dev server starting at port 3000 (Express + Vite middleware, no build step). A busy port auto-advances to the next free one (up to 40); HMR shares the main HTTP server, so multiple instances can run side by side.
- `npm run build` — production client build to `dist/`; serve with `NODE_ENV=production npm start`; `npm run clean` removes build output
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

**Docs are gameplay.** `DOCUMENTATION.md` + `docs/*.md` are the authoritative feature specs and are rendered in-game from `/api/docs` (Codex → Documentation). When changing mechanics, update the matching guide(s) and the completeness table in `DOCUMENTATION.md`.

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
- `docs/arena-breeding-gambling.md` — the Amphitheatrum economy: **one real-time, auto-resolved 3D arena show style** (`src/game/arenaShow.ts`; no player AP/turns), the live book, interventions, the Ludus Magni season and *Ludi Cursus*; 3D turn-based AP combat is only for non-arena missions (siege, assassination, brawl, vetting)
- `docs/feature-overview-good-and-evil.md` — complete feature index by good/evil path
- `docs/gameplay-complete-guide.md` — full player-facing mechanics reference
- Remaining `docs/*.md` are per-system guides (slavery, eugenics, beasts, Zersetzung & propaganda, swarms, missions, political manipulation, …)
