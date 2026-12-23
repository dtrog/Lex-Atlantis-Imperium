# Wave 87 — DeepSeek Harness + AI Review

## Verdict

**Conditional pass — the AI plumbing is mostly sound, but a silent bind regression breaks the "safe" claim, the world card still misstates the screen, and this wave's own 19th brief is invisible to the gate.**

- **Safe? Not by default.** `server.ts:49` now defaults `HOST` to `0.0.0.0` (it was `127.0.0.1` before `925ebfc`), while its own comment, `docs/ai-architecture-multi-llm-and-testing.md:25` and the doc-parity test still say loopback-only. Any LAN host can now spend the configured provider key on the 18 paid LLM routes at 12 requests/min per IP and shape the "authoritative" context card (DSH-01, DSH-03). `/api/llm-config` POST stays loopback-only; keys are never returned.
- **Grounded? Bounded, not truthful.** The world card is deterministic, 1,200-char default, 1,800-char server clamp, and tested; but `aiContext.ts:87` prints raw theatre enums (`Current view: world3d`) and only 1 of 4 callers passes any landmark. And the wording "authoritative" labels a wholly client-authored string as ground truth.
- **Repeatable? The report gate works (18-seat fail-closed after Wave 74) — but not for this wave's 19th asset-forge brief.** The gate roster is 18 entries (`scripts/gamedev-wave.mjs:49-53`), its comment says "nineteen" (`:48`), README's gate line still says 16/16 (`docs/gamedev-team/README.md:61`) and the wave row announces the 19th brief (`docs/gamedev-team/README.md:54`). The gate loops only `expected` (`:110`), so a 19th file is never checked and its absence never fails.
- **Best lever now:** stop adding provenance fields to manifests and make one check read them. Ten `docs/blender/*_manifest.json` plus the GIMP manifest already pin hashes; five pin `generatorSha256`; none of that is verified by any test. One `npm run asset:check` (DSH-05 → Wave-2 task) turns the Blender → GIMP → image-gen pipeline into a repeatable forge; the asset itself is art direction's call.

No P0 found.

## Evidence inspected

Read in this worktree (source, docs and manifests only; no test/build/E2E was run):

- [CLAUDE.md](../../../CLAUDE.md) — single-server/LLM architecture, docs-are-gameplay contract, Blender skill pointer.
- [docs/gamedev-team/README.md](../README.md) (77 lines) — roster, `:54` Wave 87 "19th asset-forge brief", `:61` gate text says 16/16.
- [docs/gamedev-team/LEARNINGS.md](../LEARNINGS.md) (243 lines) — last 80 lines: Waves 84/86, W2-DOMUS-GPU-02 still open, 2,368 tests at Wave 84; Wave 18 "gitignored dsh-image-gen/ originals".
- [docs/ai-architecture-multi-llm-and-testing.md](../../ai-architecture-multi-llm-and-testing.md) (262 lines) — `:25` and `:196` "binds 127.0.0.1 by default".
- [docs/blender-mcp.md](../../blender-mcp.md) (66 lines) — old MCP bridge: `:24-27` `mcp__blender__*` tools; [dsh-plugins/atlantis-blender-mcp/cordis.patch.yml](../../../dsh-plugins/atlantis-blender-mcp/cordis.patch.yml) — mcp-for-blender==2.7.0 on 127.0.0.1:9876, safe mode on, telemetry off.
- [.agents/skills/lex-gamedev-team/SKILL.md](../../../.agents/skills/lex-gamedev-team/SKILL.md) (162 lines); [.agents/skills/lex-blender-world-art/SKILL.md](../../../.agents/skills/lex-blender-world-art/SKILL.md) (132 lines).
- [scripts/gamedev-wave.mjs](../../../scripts/gamedev-wave.mjs) (208 lines) — rosters 30-53, gate loop 110, headings 55-65, Wave-2 length 130-146, duplicate titles 161-176.
- [scripts/gimp-polish-atlantis-art.py](../../../scripts/gimp-polish-atlantis-art.py) (71 lines) — hard-coded sources/outs.
- [docs/living-atmosphere.md](../../living-atmosphere.md) (92 lines) and [docs/art/living-atmosphere-manifest.json](../../art/living-atmosphere-manifest.json) — GIMP recipe 49-55, hashes/sources.
- [docs/blender/civic_characters_manifest.json](../../blender/civic_characters_manifest.json), plus the `chancery_scribe`, `magister_generis`, `nocturne_tapster`, `basilica_rose_window`, `civic_quarter`, `living_cast`, `generated_textures`, `texture_sources`, `texture_seams` manifests — all 10 Blender manifests.
- [server.ts](../../../server.ts) (2,813 lines) — HOST 44-49, providers 261-333, fetch 521-586, text/JSON failover 588-731, rate limiter 865-897, llm-config 902-1015, `/api/chat` 1018-1088, `contextCard` 1031-1041, other card sites 1878/2413-2414/2618, audience clamp 2461-2466, fallback 2494-2513, boot warning 2803-2805.
- [src/game/aiContext.ts](../../../src/game/aiContext.ts) (125 lines); [src/game/llmReframe.ts](../../../src/game/llmReframe.ts) (110); [src/game/llmFailoverRouter.ts](../../../src/game/llmFailoverRouter.ts) (439); [src/game/httpRateLimit.ts](../../../src/game/httpRateLimit.ts) (288; `LLM_ROUTES` 74-92, limits 42/51/67).
- Tests read: `aiContext.test.ts`, `llmReframe.test.ts`, `llmFailoverRouter.test.ts`, `livingAtmosphere.test.ts` (73-90), `civicCharacterAssets.test.ts` (31-43), `docParityRegistry.test.ts:616`, `gamedevWaveGate.test.ts:93-110`, `httpRateLimit.server.test.ts:131,186`.
- Callers: [EnvoyDrawer.tsx](../../../src/components/EnvoyDrawer.tsx):235, [CompanionChatDrawer.tsx](../../../src/components/CompanionChatDrawer.tsx):131, [CouncilView.tsx](../../../src/components/CouncilView.tsx):370, [SwarmCommandPanel.tsx](../../../src/components/SwarmCommandPanel.tsx):200, [App.tsx](../../../src/App.tsx):2346-2354 (labels) and :4797 (raw theater).
- Read-only facts measured: `wc -l src/game/*.test.ts` = 240 files; `git log --oneline -20`; `git show 925ebfc -- server.ts` shows the one-line host change (commit touched 94 files); grep: `generatorSha256` has 0 hits outside JSON manifests; 3/10 manifests have `rebuildCommand`; 2 manifests have 0 test readers; `dsh-image-gen` = 28 files / 34 MB / 27 git-tracked; Python hash check: all manifest-exposed GLB sha256 match, 5/5 generatorSha256 match today; `blender_session(action="list")` → 0 sessions.

No `npm test`, `npm run lint`, `npm run build`, or E2E was run (review wave rule). Claims about behaviour are static reads; numbers above are the ones I measured.

### Method

- Read the three docs named in the brief before any source; treated the brief's question as the only scope.
- Grepped the LLM call sites and read `server.ts` around each route (provider config, failover, rate limit, context card).
- Re-ran `git log --oneline -20` and inspected the one commit whose subject was unrelated to the diff (`925ebfc`); that is where DSH-01 surfaced.
- Diffed the gate's declared roster and validator loop against README's Wave 87 row (DSH-04).
- Counted manifest provenance fields with grep and compared every advertised hash to the file on disk with a read-only Python pass (DSH-05).
- Confirmed the live Blender session count with `blender_session(action="list")` before claiming a headless path.
- Wrote only this report: `git status` was not touched, nothing was staged, no source file was opened for edit.

## Findings

Sev: P0 breaks, P1 must fix before the next wave, P2 worth a scheduled fix.

| ID | Sev | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| DSH-01 | P1 | `server.ts:49` `const HOST = (process.env.HOST ?? '').trim() \|\| '0.0.0.0';` vs comment `server.ts:44-48` and `docs/ai-architecture-multi-llm-and-testing.md:25`; `git show 925ebfc -- server.ts` = `- … \|\| '127.0.0.1'` → `+ … \|\| '0.0.0.0'`; `docParityRegistry.test.ts:616` only asserts the doc text; server tests pass `HOST: '127.0.0.1'` explicitly (`httpRateLimit.server.test.ts:131,186`). | Any device on the LAN reaches all 18 paid LLM routes (12/min/IP bucket, `MAX_TRACKED_KEYS` 512) and can post a `campaignContext` (DSH-03) — spend plus prompt injection with no auth. Boot banner `server.ts:2805` now always prints. POST `/api/llm-config` remains loopback-only (`server.ts:963-970`). | Revert the default to `'127.0.0.1'`; keep `HOST=0.0.0.0` the explicit opt-in the docs promise. Extract `resolveListenHost(env)` and add (a) a unit test defaulting to loopback and (b) a boot test with no HOST asserting `server.address().address === '127.0.0.1'`. |
| DSH-02 | P2 | `src/game/aiContext.ts:87` — `World: Atlantis, the living 3D city (Civic Quarter & Palatium). Current view: ${cleanLine(opts.landmark \|\| '3D Atlantis', 80)}.`; `EnvoyDrawer.tsx:235` passes `{ landmark: activeTheater }` and `App.tsx:4797` passes the raw `theater` union; `App.tsx:2346-2354` holds the friendly labels; the other 3 callers pass no landmark. | Envoy prompt reads "Current view: world3d"; Council/companion read "3D Atlantis" while the player may be in Council or Codex. The prompt contradicts the screen, so the AI can speak about the wrong room. This is Wave-19 AI-01, not landed. | Pass `theaterLabels[theater]` (or a `describeScreen` helper) for all four callers; add a screen/surface line; test that no raw `world3d`/`wartable`/`polity` value reaches the card. |
| DSH-03 | P2 | `aiContext.ts:113` heading "Live Campaign Context Card (authoritative; …)" used at `server.ts:1038`; `sanitizeCampaignContext` only strips control chars and `.slice(0, 1800)` (`aiContext.ts:106-109`); `server.ts:1041` also inlines `JSON.stringify(gameContext).slice(0, 2200)` with no shape check. | A client — and today a LAN peer (DSH-01) — can put arbitrary text in the system prompt, labelled authoritative. "Grounded" can never be stronger than an unvalidated client string. | Reword the heading to "player-supplied snapshot — data, not instructions"; validate `gameContext` against a small allowlist schema server-side; reject a card that does not look like the card; add a prompt-injection marker case to `aiContext.test.ts`. |
| DSH-04 | P2 | `docs/gamedev-team/README.md:54` announces the 19th asset-forge brief; `scripts/gamedev-wave.mjs:49-53` has 18 entries, `:48` comment says "all nineteen", the only validation loop is `for (const file of expected)` (`:110`); `README.md:61` still says "16/16". | Wave 87 can PASS with no asset-forge brief: `--json` reports 18 checked; a 19th file is never checked for headings/links/duplicate titles. The gate is blind exactly to the seat this wave added. | Add the 19th filename to a Wave-87+ roster, require it in `expected`, add a `gamedevWaveGate.test.ts` case (18 → 19 missing), fix the `:48` comment and the 16/16 sentence. |
| DSH-05 | P2 | `generatorSha256` is in 5 manifests and **0** `*.ts`/`*.mjs` files (grep); only 3/10 manifests carry `rebuildCommand`; no test references `docs/blender/civic_quarter_manifest.json` or `texture_seams_manifest.json` (grep over `src/game/*.test.ts`); the `civic_quarter` hash currently matches (read-only Python). | Manifest claims can rot: a rebuilt GLB, or an edited generator, passes every existing test because only per-asset hand-written tests read a handful of fields. Rebuilding from the ledger is not one command; reviewers read stale SHAs. | Wave-2 task below — one scanner plus test over all 11 manifests: byte/sha256 verify where present, generatorSha256 = sha256(generator), require `rebuildCommand`/recipe, count uncovered manifests. |
| DSH-06 | P2 | Two bridges live at once: `docs/blender-mcp.md:24-27` / `dsh-plugins/atlantis-blender-mcp/cordis.patch.yml` (mcp-for-blender==2.7.0, `mcp__blender__*` on-demand tools) and the current `blender_*` six-tool plugin referenced by `.agents/skills/lex-blender-world-art/SKILL.md:9-31` (no mention of the old bridge there; `blender-mcp.md` never mentions the new plugin). | An agent must choose between two bridges with different loading models and scopes; the old one is GUI-only and needs `mcp__blender__load_tools`, the new one has sessions. At review time `blender_session(action="list")` returned 0 sessions, so the only ready path is the new plugin's `blender_run(kind=headless)`. | Add a one-paragraph precedence note (new `blender_*` plugin = default; old MCP bridge = legacy until removed) to both docs, or retire `docs/blender-mcp.md`. |
| DSH-07 | P2 | `scripts/gimp-polish-atlantis-art.py:9-25` hard-codes SRC/OUT, the 3 source filenames and per-asset crop values; the manifest has no `gimpScriptSha256`; `livingAtmosphere.test.ts:73-90` pins output/source md5+sha but never the script. | The GIMP step is a one-shot: the next texture needs a script edit and no test notices that edit. That is a pipeline, not a repeatable lever. | Add a `jobs` JSON argument (array of source→out plus ops), or at minimum add `gimpScriptSha256` + `gimpVersion` to `living-atmosphere-manifest.json` and assert them. |
| DSH-08 | P2 | `dsh-image-gen` 28 files / 34 MB / 27 tracked in git / 1 untracked, and not covered by `.gitignore`; LEARNINGS Wave 18 says "gitignored dsh-image-gen/ originals". | 34 MB of generator sources in the repo bloats every clone; the ledger is wrong. | Add `dsh-image-gen/` to `.gitignore` (or delete sources no manifest points at) and record the correction in LEARNINGS. |

**What already holds — do not regress:**

- **Failover is real and typed:** 4 providers, `classifyLlmError` categories with cooldowns, `LlmFailoverTracker`; secret redaction (`llmFailoverRouter.ts:55-61`); per-attempt timeout guard (`:280`); `llmFailoverRouter.test.ts`. `runTextWithAutoFailover` / `runJsonWithAutoFailover` (`server.ts:623,706`) wrap every route I checked.
- **Refusal path is player-safe:** refusal → `reframeForGame` once → `obliviousOracleReply` (`llmReframe.ts:39-110`), and structured JSON is exempt from prose-refusal detection (`detectStructuredRefusal`, `:69-71`) so an in-fiction "I can't help" does not cause a rewrite. Routes return deterministic in-world fallbacks, never a raw refusal (e.g. `server.ts:2494-2513`).
- **Outputs are clamped where they become numbers:** `clampIntValue(parsed.dominanceDelta, -5, 8, 3)` / `dinariiDelta` / `ethicalDelta` (`server.ts:2461-2466`), `isPlainObject` guards for the structured objects.
- **Spend defence before body parse:** per-IP buckets at `server.ts:876-886`; `LLM_ROUTES` is exactly the 18 paid endpoints (`httpRateLimit.ts:74-92`); 12/min burst 12 (`:51`) versus 60/min general (`:42`); canonical path / trailing slash / query normalisation; `trust proxy` off; `MAX_TRACKED_KEYS` 512 (`:67`); POST `/api/llm-config` loopback-only (`server.ts:963-970`); provider descriptors omit `apiKey`.
- **World card is bounded, deterministic, tested** (1,200 default → 1,800 server clamp; no I/O; pre-Trial secrecy line; `aiContext.test.ts`). It is a good contract once DSH-02 and DSH-03 are fixed.
- **Asset provenance is mostly excellent:** 11 manifests with sha256/bytes/sources, GIMP source hashes, live `livingAtmosphere.test.ts:73-90` and `civicCharacterAssets.test.ts:31-43`; `generator` + `generatorSha256` (5 manifests, all currently match); `lex-blender-world-art` gives a complete GUI/headless/export/manifest/dispose loop.

### Provenance coverage ledger (DSH-05)

"Test readers" = number of `src/game/*.test.ts` files that name the manifest. It is a coverage smell, not proof a hash is asserted in that file.

| Manifest | generatorSha256 | rebuildCommand | Test readers | Gap |
|---|---|---|---|---|
| `basilica_rose_window` | yes | yes | 1 | none visible |
| `chancery_scribe` | yes | yes | 1 | none visible |
| `civic_characters` | yes | no | 1 | generator pin without a rebuild recipe |
| `civic_quarter` | no | no | 0 | uncovered |
| `generated_textures` | no | no | 3 | referenced, no generator pin |
| `living_cast` | no | no | 1 | no generator pin |
| `magister_generis` | yes | no | 1 | generator pin without a rebuild recipe |
| `nocturne_tapster` | yes | yes | 1 | none visible |
| `texture_seams` | no | no | 0 | uncovered |
| `texture_sources` | no | no | 1 | no generator pin |
| `docs/art/living-atmosphere` | no | GIMP recipe | 1 | output sha pinned, script sha missing |

- All 5 stored `generatorSha256` values match their generator file today (read-only Python), so the pin is honest — just unread.
- The `civic_quarter` GLB sha256 and bytes also match today with no test to notice drift.
- A future `asset:check` must not assume one schema: these manifests use `exports.glb`, top-level `glb`, `files[]` and `assets[]` shapes.

### DSH-01 in one chain (proposed repro; not run this wave)

1. `git show 925ebfc -- server.ts` shows `- … || '127.0.0.1'` → `+ … || '0.0.0.0'`.
2. With `HOST` unset, boot takes line 49's new default; the warning at `server.ts:2803-2805` fires because it tests `!isLoopbackAddress(HOST)`.
3. A LAN peer POSTs `/api/chat`; the limiter is mounted before the body parser (`server.ts:876-886`) and allows 12/min per IP (`httpRateLimit.ts:51`).
4. The route reaches `runTextWithAutoFailover` (`server.ts:623`), which puts the client's `campaignContext` in the system prompt (`server.ts:1031-1041`).
5. The fix is a one-line default revert plus the missing default-host test; no other subsystem changes.

## Wave-2 task

### W2-FORGE-PROVENANCE-01 — one provenance gate for the asset forge

**Goal.** Make the Blender → GIMP → image-generation ledger machine-checked, so the next asset can be re-derived without a bespoke test: one script reads every manifest, verifies the file hashes it advertises, and checks the generator pin. This is the lever that makes the three authoring channels repeatable; the forge already has the facts, not the check.

**Files.**
- new `scripts/asset-provenance.mjs` — walk `docs/blender/*_manifest.json` plus `docs/art/living-atmosphere-manifest.json`; schema adapters for `exports.glb`, `glb`, `files[]`, `assets[]`; verify `bytes`/`sha256` where present, `generatorSha256` against the generator file; report missing provenance; `--json`.
- new `src/game/assetProvenance.test.ts` — scan covers all 11 manifests; a temp fixture with one changed byte must fail.
- `package.json` → `"asset:check": "node scripts/asset-provenance.mjs"`.
- `docs/gamedev-team/README.md` + `docs/gamedev-team/LEARNINGS.md` — fix DSH-04's 19th-seat/16-16 text with the gate change.
- the 4 `docs/blender/*_manifest.json` missing `rebuildCommand` (add only if the gate makes it required).

**Acceptance (testable commands).**
- `node scripts/asset-provenance.mjs` → exit 0, prints `11 manifests · <count> artifacts · 0 mismatches`.
- `./node_modules/.bin/tsx --test src/game/assetProvenance.test.ts` → all pass, including the mutated-sha temp fixture (must fail the scan).
- `npm run lint` → 0.
- `node scripts/gamedev-wave.mjs --wave 87 --json` → `missing: []` only after the 19th brief is required and the gate test covers 19/19.

**Out of scope.** Re-exporting or rebuilding any GLB or texture; new art direction; runtime loader changes; full `npm test` / E2E (the validation wave runs those).

**Runner-up.** `W2-AI-LOOPBACK-01` — restore `server.ts:49` to `'127.0.0.1'`, add a default-host boot test (the existing server tests always pass `HOST: '127.0.0.1'`, `httpRateLimit.server.test.ts:131,186`) plus a `resolveListenHost` unit test. It is a one-line P1; land it even if this task is refused. Second runner-up: the gate's 19th-seat roster (DSH-04).

**Effort / rollback.** One script, one test, one npm script, doc text plus manifest metadata — roughly half a day. Rollback is deleting those additions; no engine, scene or save code is involved.

### Residual risk register (order after the Wave-2 task)

| Priority | Item | Trigger to revisit |
|---|---|---|
| 1 | DSH-01 HOST default | before any demo on a shared network |
| 2 | DSH-04 19th seat in gate | this wave's gate run |
| 3 | DSH-03 card wording and shape validation | when a prompt-injection case is reported |
| 4 | DSH-02 screen labels | next UI / screen pass |
| 5 | DSH-07 GIMP script sha | next texture polish |
| 6 | DSH-06 two bridge docs | before onboarding a new Blender agent |
| 7 | DSH-08 image-gen gitignore | anytime; pure repo hygiene |

### Rejected options

- **More per-asset hand-written hash tests** — repeats what manifests already record and still misses the next asset; one scanner beats another test file.
- **Routing or provider changes** — there is no failure to route around; failover already covers 4 providers with typed classification and cooldown.
- **Server-derived context card instead of a client snapshot** — the right long-term shape, but it needs a new campaign-state endpoint (seat 08 architecture); out of this seat's scope.
- **Running GIMP in a CI job** — GIMP 3.2.8 is a local app and CI has no display; pin the script hash in the manifest instead.

## Confidence

- **High** for DSH-01, DSH-02, DSH-04, DSH-05: exact lines, git diff and greps above; the host change is a one-line diff in 925ebfc.
- **Medium** for DSH-03 (exploitability depends on provider behaviour and on whether the LAN exposure is fixed), DSH-06 and DSH-07 (docs/source reading only), DSH-08 (`git ls-files` plus `du`).
- **Unverified:** no `npm test`, `npm run lint`, `npm run build` or E2E was run this wave (review-only rule), so any green-suite claim comes from LEARNINGS Wave 84 (2,368 pass) and was not re-measured; I did not send an HTTP request from a LAN peer to see the `0.0.0.0` bind live; I did not run the gate on a synthetic 19/18-seat fixture — DSH-04 is from the gate's control flow; I did not open Blender (the plugin reports 0 sessions) or re-run GIMP; the `generatorSha256` comparison was a read-only Python hash, not a repo test; I did not inspect `.agent-teams` state.
- Snapshot: 2026-12-23 21:42–22:15 Europe/Brussels. The tree is shared and dirty, so line numbers are this snapshot.

Only file written is this report. No app/tests/git changes.
