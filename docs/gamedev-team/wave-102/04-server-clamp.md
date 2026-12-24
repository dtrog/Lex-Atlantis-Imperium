# Wave 102 — Lane D report

Lane D · w102-server · task-101 · W2-LLM-SCHEMA-CLAMP-101-01 · 2026-12-24 · HEAD `eba98ea` · lane edits swept into repo commit `c52a4d9` (17:14:52) by a concurrent repo commit, not by this lane.

## Verdict

**PASS — W2-LLM-SCHEMA-CLAMP-101-01 delivered. LLM-authored doctrine, law and mission numbers are now clamped on the server before the response leaves `/api/expand-doctrine` and `/api/audience`, and the CouncilView readers apply the same both-sided guard in case a legacy or direct payload bypasses the server.**

- Top finding: before this lane, mission mode returned `outcome.result` raw, so `bonusDinarii: 999999` reached the client untouched; audience `proposedLaw` / `commissionedMission` were returned raw too, and `/api/audience` top-level deltas were finite-checked but not bounded. The client's doctrine guard was one-sided (`Math.min(-6, …)`), so a positive `oppositionDelta: 500` passed. All three doors are closed.
- Server: a single additive helper `clampPayloadNumbers` (`server.ts:503-515`) copies the payload, replaces every present bounded key via the existing `clampIntValue` (`server.ts:458-469`), leaves unknown keys and missing keys alone. Four bound tables (`server.ts:478-496`) mirror the prompt schema lines.
- Call sites: `/api/expand-doctrine` (`server.ts:1237-1247`) clamps `outcome.result` with the doctrine or mission table; `/api/audience` clamps nested `proposedLaw` (`server.ts:2516-2518`) and `commissionedMission` (`server.ts:2519-2521`). Top-level audience deltas were already routed through `clampIntValue` (`server.ts:2513-2515`).
- Client: `clampGeneratedInt` (`src/components/CouncilView.tsx:60-74`) is a both-sided number/string guard with fallback; applied at doctrine (`:303-308`), generated mission (`:328`), audience law (`:416-420`), audience mission (`:445`) and audience top-level (`:462-464`).
- Focused real-server test: a loopback-only OpenAI-compatible stub feeds nine canned model payloads through the real server (`src/game/httpRateLimit.server.test.ts:294-452`); every out-of-range upper/lower probe, every non-numeric fallback and both nested audience payloads assert the exact clamped number.
- Checks: on the lane tree at 17:13 the focused server test passed 3 cases (6.25 s), nine other relevant files passed, and `npm run lint` exited 0. After the 17:14:52 sweep, re-runs on HEAD `eba98ea`: the focused server test still passes (2.05 s) and all nine related files pass, but `tsc --noEmit` now exits 1 with 8 peer-file diagnostics — `src/game/actaDiurna.test.ts:849` (TS2304 `Cannot find name 'ACTA_VERDICT_ACT_MAX'`) and `src/game/verdictClips.test.ts:94,100,128` (TS7053 `imperator` missing from `Record<HighResModelId, HighResCastModelMeta>`), zero in the three lane code files. See "Commands run".
- Scope kept: no refactor; only the four lane files were touched by this lane. `scripts/test-parity-manifest.json` was **not** edited; the lead must refresh it for the changed test file (counts below). At 17:14:52, after the code was edited and verified, a concurrent repo sweep commit `c52a4d9` captured the three code files together with peer work (`eba98ea` followed at 17:15:17); `git diff HEAD` for the three lane code files is empty, so the verified contents are what sits at HEAD.

## Evidence inspected

- `docs/gamedev-team/wave-101/00-synthesis.md:81-87` — the Wave 102 lane D brief: server clamp for LLM-authored doctrine/audience/mission payloads, both-sided client guards, a focused "out-of-range LLM numbers clamp" test, no manifest edit.
- Task brief from `team_task_get task-101` and the lead's lane message (server.ts is a single-file convention; minimal additive edits; report 150–260 lines with the frozen headings; reply ≤10 lines).
- Pre-change `server.ts`: `/api/expand-doctrine` returned `data: outcome.result` with no numeric validation; its prompt schema states doctrine bounds 110–220 / −25…−10 / −25…−10 / 6…14 / −2…4 and mission `bonusDinarii` 90–220. `/api/audience` prompt states top-level −5…8, −40…120, −10…10; law 90–200, 4–12, −18…−6, −18…−6; mission 100–220. Existing helpers `clampIntValue` and `isPlainObject` were reused unchanged.
- Pre-change `src/components/CouncilView.tsx`: doctrine cost clamped 90–250; `oppositionDelta` / `regulationDelta` used only `Math.min(-6, …)`; `dominanceDelta` only `Math.max(4, …)`; `ethicalDebtDelta` unbounded; generated mission `bonusDinarii` unbounded; audience law cost 80–220 and one-sided deltas; audience mission 90–240; audience top-level deltas finite-checked only.
- `src/game/httpRateLimit.server.test.ts` — existing consolidated harness: `waitForPort` / `stopServer` helpers, `CASES` table with H12 and H16 (90 s each), single top-level `test()` at `:455`. Spawned server uses `process.execPath --import tsx server.ts` with `PORT=0`, `HOST=127.0.0.1`, `DISABLE_HMR=true`.
- `server.ts` provider selection: `custom_openai` is active when `CUSTOM_OPENAI_BASE_URL` is set and the key is present or the URL is localhost/127.0.0.1; the request path is `${baseUrl}/chat/completions` and the response shape `{choices:[{message:{content}}]}`. LLM tier limit is 12/min; the new case makes 9 calls within budget.
- Existing tests read: `src/game/audienceEngine.test.ts`, `src/game/aiRouteContracts.test.ts`, `src/game/doctrineFidelity.test.ts`, `src/game/imperialMissionEngine.test.ts`, `src/game/missionPlannerEngine.test.ts`, `src/game/doctrineQuarantine.test.ts`, `src/game/chanceryVeil.test.ts`, `src/game/rivalSchemes.test.ts`, `src/game/constitutionalCore.test.ts` — all pass after the edit.
- `scripts/test-parity.mjs:116-165` and the manifest entry for `src/game/httpRateLimit.server.test.ts` — read only to compute the handoff counts; parity was not run and the manifest was not edited.
- Post-sweep git state: `git show c52a4d9:<file>` contains the new helper/call sites/test for all three code files; `git diff HEAD -- server.ts src/components/CouncilView.tsx src/game/httpRateLimit.server.test.ts` is empty. `scripts/test-parity-manifest.json` still carries the pre-lane 10 / 10 / 2 / 2 entry.
- Report gate `scripts/gamedev-wave.mjs:84-103,170-215` — required headings, Wave-2 length floor, executed-evidence anchor, the word "Unverified", footer pattern, no placeholder tokens.

## Findings

### What changed (lane files only)

| File / lines | Change |
|---|---|
| `server.ts:471-516` | New additive block: `NumericBound` type, four `*_PAYLOAD_BOUNDS` tables (`:478-496`), `clampPayloadNumbers` (`:503-515`). Nothing above or below was refactored. |
| `server.ts:1237-1247` | `/api/expand-doctrine`: `clampedData = clampPayloadNumbers(outcome.result, mode === 'mission' ? MISSION_PAYLOAD_BOUNDS : DOCTRINE_PAYLOAD_BOUNDS)`; response now sends `data: clampedData`. |
| `server.ts:2516-2521` | `/api/audience`: `proposedLaw` → `clampPayloadNumbers(parsed.proposedLaw, AUDIENCE_LAW_PAYLOAD_BOUNDS)`; `commissionedMission` → `clampPayloadNumbers(parsed.commissionedMission, AUDIENCE_MISSION_PAYLOAD_BOUNDS)`; null handling unchanged. |
| `src/components/CouncilView.tsx:59-74` | New `clampGeneratedInt(value, min, max, fallback)`: accepts finite number or numeric string, rounds, clamps both sides, falls back on `NaN`/empty/other. |
| `src/components/CouncilView.tsx:303-308,328,416-420,445,462-464` | All doctrine / generated mission / audience law / audience mission / audience top-level numbers routed through the guard. Fixed cost fields (`tradeMultiplierDelta`, `tyrannyDelta`, `shadowDelta`, `ethicalDebtDelta` on laws) untouched. |
| `src/game/httpRateLimit.server.test.ts:138-208,294-452,455` | New `startStubProvider` loopback HTTP stub (`:138-165`), probe builders `doctrineProbe` / `missionProbe` / `lawProbe` (`:167-208`), case `L1` (`:294-452`) and top-level test renamed to "3 cases" with 300 s timeout (`:455`). Existing H12/H16 bodies untouched. |

### Bounds table (min–max / fallback) — server and client agree

| Payload | Field | Bounds / fallback | Server table + line | Client call site |
|---|---|---|---|---|
| Doctrine | `dinariiCost` | 110–220 / 150 | `DOCTRINE_PAYLOAD_BOUNDS` `server.ts:479` | `CouncilView.tsx:303` |
| Doctrine | `oppositionDelta` | −25…−10 / −15 | `:480` | `:305` |
| Doctrine | `regulationDelta` | −25…−10 / −15 | `:481` | `:306` |
| Doctrine | `dominanceDelta` | 6–14 / 9 | `:482` | `:307` |
| Doctrine | `ethicalDebtDelta` | −2…4 / 1 | `:483` | `:308` |
| Mission | `bonusDinarii` | 90–220 / 150 | `MISSION_PAYLOAD_BOUNDS` `:486` | `:328` |
| Audience top | `dominanceDelta` | −5…8 / `fallback.dominanceDelta` | `clampIntValue` `:2513` | `:462` |
| Audience top | `dinariiDelta` | −40…120 / `fallback.dinariiDelta` | `:2514` | `:463` |
| Audience top | `ethicalDelta` | −10…10 / `fallback.ethicalDelta` | `:2515` | `:464` |
| Audience law | `dinariiCost` | 90–200 / 120 | `AUDIENCE_LAW_PAYLOAD_BOUNDS` `:489` | `:416` |
| Audience law | `dominanceDelta` | 4–12 / 8 | `:490` | `:420` |
| Audience law | `oppositionDelta` | −18…−6 / −12 | `:491` | `:418` |
| Audience law | `regulationDelta` | −18…−6 / −12 | `:492` | `:419` |
| Audience mission | `bonusDinarii` | 100–220 / 150 | `AUDIENCE_MISSION_PAYLOAD_BOUNDS` `:495` | `:445` |

Clamping is integer rounding via `clampIntValue` on the server and `Math.round` on the client. Bounds now equal the prompt schema numbers; the old client ranges (doctrine cost 90–250 and 90–240 for the audience mission) were wider than the schema and are deliberately replaced by the documented values.

### Semantics of the clamp (and what it does not do)

- **Enforcement order:** the server is authoritative. `outcome.result` is the already-extracted, failover-selected JSON object; clamping happens immediately before `res.json`, so the client never sees an out-of-range number from these routes. The client guard is defense in depth for direct, cached or legacy payloads.
- **Copy, not mutate:** `clampPayloadNumbers` shallow-copies the payload and only overwrites keys listed in the bound table. `clauseCode`, `title`, `latinPrinciple`, `description`, `verdict`, `speech`, `decreeSummary`, `provider`, `model` and every other field are passed through verbatim (asserted in L1 for `clauseCode`, law title and mission title).
- **Missing versus invalid:** for doctrine, mission and nested audience payloads a key absent from the model JSON stays absent; the CouncilView fallback fills it. A present key with `null`, an empty/whitespace string, a boolean, an array or an object yields the documented fallback. For the three top-level audience deltas the server always writes a number, using the existing fallbacks 3 / 40 / 0.
- **Numeric strings:** both helpers accept a non-empty string that `Number()` can convert (e.g. `"220.4"` → 220, `"-100000"` → the minimum bound); `"not-a-number"`, `"free money"` and `""` fall back. `NaN` and `Infinity` (not producible by strict JSON, but possible from internal callers) fall back too.
- **Fractional values:** rounded with `Math.round` before clamping, matching the pre-existing `clampIntValue` behaviour the top-level audience deltas already used.
- **Bounds are the schema, not a new balance pass:** every range equals the numbers already documented in the route prompts. No economy tuning was introduced; the fix only stops the model exceeding publisher intent.
- **Null nested objects:** `/api/audience` still returns `proposedLaw: null` / `commissionedMission: null` when the model supplies no plain object; `clampPayloadNumbers` is never called on a non-object.
- **Failover, rate limiting and deterministic fallbacks:** untouched. Deterministic local fallbacks already sit inside these bounds and are not re-clamped; only model-authored JSON passes through the new helper. The L1 case fits the 12/min LLM tier with 9 provider calls.
- **Single-file convention:** `server.ts` change is one helper block plus two call-site edits; no endpoints were split, renamed or refactored.
- **Not a schema validator:** wrong types for the non-numeric fields (`verdict`, `title`, `commissionedMission.targetNationId`, `missionType`) are outside this task; CouncilView's existing normalisation still handles those strings.

### Probe results — real `/api/expand-doctrine` and `/api/audience` through the stub

| Stub payload | Raw model number → response value |
|---|---|
| Doctrine upper | `dinariiCost 100000 → 220`; `oppositionDelta 999999 → -10`; `regulationDelta -100000 → -25`; `dominanceDelta 100000 → 14`; `ethicalDebtDelta 999999 → 4` |
| Doctrine lower | `dinariiCost -100000 → 110`; `oppositionDelta -100000 → -25`; `regulationDelta 100000 → -10`; `dominanceDelta -100000 → 6`; `ethicalDebtDelta -100000 → -2` |
| Doctrine invalid | `'not-a-number' → 150`; `null → -15`; `'' → -15`; `{} → 9`; `[] → 1` |
| Mission upper / lower / invalid | `999999 → 220`; `-100000 → 90`; `'free money' → 150` |
| Audience upper | top `999999 → 8`, `-100000 → -40`, `100000 → 10`; law `dinariiCost 999999 → 200`, `dominanceDelta -100000 → 4`, `oppositionDelta -100000 → -18`, `regulationDelta 100000 → -6`; mission `999999 → 220` |
| Audience lower | top `-100000 → -5`, `100000 → 120`, `-100000 → -10`; law `dinariiCost -100000 → 90`, `dominanceDelta 100000 → 12`, `oppositionDelta 999999 → -6`, `regulationDelta -100000 → -18`; mission `-100000 → 100` |
| Audience invalid | top `'x' → 3`, `null → 40`, missing → `0`; law `'x'` for all four fields → `120 / 8 / -12 / -12`; mission `'x' → 150` |

The L1 case also asserts non-numeric pass-through (`clauseCode` `§99.1 Lex Clamp`, law title `Probe Law`, mission title `Probe Mission`) and `stub.calls() === 9`, so the exact model JSON really traversed the real Express handler rather than a mock of the clamp. Only loopback traffic is used; the stub is closed and the child server is stopped in `finally`.

### Verification matrix

| Acceptance item | How it was checked | Result |
|---|---|---|
| Doctrine numbers clamped to documented bounds | L1 upper/lower probes on `/api/expand-doctrine` `kind: 'doctrine'` | Passed — 220 / −10 / −25 / 14 / 4 and 110 / −25 / −10 / 6 / −2 |
| Generated mission `bonusDinarii` clamped | L1 upper/lower/invalid mission probes | Passed — 220 / 90 / 150 |
| Audience top-level deltas clamped both sides | L1 upper/lower/invalid `/api/audience` probes | Passed — 8 / −5 / 3, −40 / 120 / 40, 10 / −10 / 0 |
| Audience nested law numbers clamped | L1 `proposedLaw` upper/lower/invalid probes | Passed — 200 / 90 / 120, 4 / 12 / 8, −18 / −6 / −12, −6 / −18 / −12 |
| Audience nested mission bonus clamped | L1 `commissionedMission` upper/lower/invalid probes | Passed — 220 / 100 / 150 |
| Both-sided client guards in CouncilView | Direct source review of `clampGeneratedInt` and all 14 call sites; `tsc --noEmit` exit 0 pre-sweep, only peer-file errors post-sweep | Static pass; no browser/DOM test (see Unverified) |
| Existing doctrine / audience / mission behaviour intact | Ten focused test files, listed under Commands run, including the post-sweep re-run | Passed |
| Report scope and frozen headings | This document; `wc -l` + heading/footer checks against the gate regexes | Passed (≥150 lines, all five headings plus H1, footer, Unverified) |

### Risks and mitigations

| Risk | Mitigation / status |
|---|---|
| Prompt bounds drift from the clamp tables later | Numbers are currently mirrored in three places by hand; W2 task below proposes one shared module and a drift test. |
| A model returns a numeric string or junk type | Both helpers accept numeric strings and round them; junk falls back to the schema default rather than becoming zero or NaN. |
| A legacy/direct response bypasses the server clamp | Client guard applies the same both-sided ranges and fallbacks at all five CouncilView read sites. |
| L1 exhausts the LLM rate limit or hangs | 9 of 12 calls per minute; per-case 90 s watchdog; ephemeral loopback port; child stopped and stub closed in `finally`. |
| Stub accidentally left in the test environment | Stub is created inside the single L1 case only, bound to `127.0.0.1:0`, and `closeAllConnections` runs at the end; H12/H16 never see it. |
| Parity gate fails on the edited test file | Expected: the manifest still records 2 cases / 10 assertions; handoff values are given above and the manifest is deliberately left to its owner. |

### Commands run

- `./node_modules/.bin/tsx --test src/game/httpRateLimit.server.test.ts` → **pass**: `✔ … — 3 cases (6252.8 ms)`, tests 1, pass 1, fail 0, `duration_ms 6552.15`.
- `./node_modules/.bin/tsx --test src/game/audienceEngine.test.ts src/game/aiRouteContracts.test.ts src/game/doctrineFidelity.test.ts` → **3 files pass** (6 cases each, 362 ms).
- `./node_modules/.bin/tsx --test src/game/imperialMissionEngine.test.ts src/game/missionPlannerEngine.test.ts src/game/doctrineQuarantine.test.ts src/game/chanceryVeil.test.ts src/game/rivalSchemes.test.ts src/game/constitutionalCore.test.ts` → **6 files pass** (9, 5, 1, 10, 7, 24 cases).
- `npm run lint` (17:13, before the sweep) → **exit 0** (plain `tsc --noEmit`, no diagnostics).
- **Post-sweep re-run on HEAD `eba98ea`:** the focused server test → pass, 3 cases (2049.8 ms), `duration_ms 2143.16`; the nine related files above → 9 files pass, 0 fail (535 ms); `./node_modules/.bin/tsc --noEmit` → **exit 1**, 8 diagnostic lines, all outside the lane: `src/game/actaDiurna.test.ts:849` TS2304 `Cannot find name 'ACTA_VERDICT_ACT_MAX'` (twice) and `src/game/verdictClips.test.ts:94,100,128` TS7053 `Property 'imperator' does not exist on type 'Record<HighResModelId, HighResCastModelMeta>'`. A grep of that output for `server.ts`, `CouncilView.tsx` or `httpRateLimit.server.test.ts` returns nothing.
- `git diff HEAD -- server.ts src/components/CouncilView.tsx src/game/httpRateLimit.server.test.ts` → empty, i.e. the lane code at HEAD is byte-identical to what passed before the sweep.
- Deliberately not run, per brief: full `npm test`, `npm run build`, `node scripts/test-parity.mjs`, E2E.

### Parity handoff (manifest not edited)

`src/game/httpRateLimit.server.test.ts` grew, so the committed manifest entry is stale. Current manifest values and post-edit counts computed read-only via `scripts/consolidate-tests.mjs` exports:

| Field | Manifest now | After this lane |
|---|---|---|
| `assertCallsRaw` | 10 | 69 |
| `assertCallsLexical` | 10 | 69 |
| `logicalCaseCount` / CASES entries | 2 | 3 |
| `registeredCaseCount` | 2 | 3 |
| `caseNames` | H12, H16 | H12, H16, `L1: the real server clamps LLM-authored doctrine, mission and audience numbers to schema bounds` |

The global baseline totals in the manifest also need their `+59` raw / `+59` lexical assertion shift. Lead / parity owner should refresh the manifest; `node scripts/test-parity.mjs` was not run so its final state is unverified here.

### Left untouched / notes

- No judge-verdict default change and no failover change (out of scope).
- `server.ts` top-level doctrine `missionType` / `targetNationId` strings are not validated server-side; client continues to normalise them. Not numeric payload bounds, so out of this lane.
- A cosmetic comment above `CASES` still says "Both real-server cases … 2 × 90s" after the third case was added; left as-is to keep the diff additive. Top-level test timeout is now 300 s (3 × 90 s + margin).
- Peer edits already present in the worktree were not inspected for ownership, reverted, or staged. This lane made no commit; the 17:14:52 sweep commit `c52a4d9` is external to it.

## Wave-2 task

**W2-LLM-SCHEMA-CLAMP-102-02 — one source of truth for the LLM payload bounds.** Today the same numbers live in three places: the prompt schema strings (`server.ts:1175-1187` and `/api/audience` prompt), the four server bound tables (`server.ts:478-496`), and the client call sites plus fallbacks (`src/components/CouncilView.tsx:303-308,328,416-420,445,462-464`). A future prompt edit can silently reopen the gap; a shared module would make drift a test failure instead of a runtime surprise.

- Scope: new `src/game/llmPayloadBounds.ts` exporting typed bounds and fallbacks for doctrine, generated mission, audience law, audience mission and audience top-level deltas; import it from `server.ts` and `CouncilView.tsx`; keep `clampPayloadNumbers` / `clampGeneratedInt` signatures unchanged.
- Acceptance: server tables and client call sites read the shared values; a focused test (e.g. `src/game/llmPayloadBounds.test.ts`) parses the prompt schema lines and fails when a prompt bound, server table or client bound differs; the existing L1 probe stays green; `npm run lint` exits 0.
- Also in Wave 2: lead refreshes `scripts/test-parity-manifest.json` for the L1 case and the `+59/+59` assertion shift; optionally re-word the stale "2 × 90s" comment; add a lightweight client unit test for `clampGeneratedInt` (currently only statically verified).
- Non-goals: new LLM features, prompt rewrites beyond bound literals, judge-verdict default, cross-provider failover, changing the actual numerical ranges.

### Handoff checklist

- [ ] Lead / parity owner: update `scripts/test-parity-manifest.json` (`assertCallsRaw` 10→69, `assertCallsLexical` 10→69, `logicalCaseCount` 2→3, `registeredCaseCount` 2→3, add the L1 case name; bump baseline totals).
- [ ] Lead: run `node scripts/test-parity.mjs --json` after the manifest refresh and confirm `problems:[]` for this file.
- [ ] Lead / peer owners: fix the two post-sweep lint-red test files (`src/game/actaDiurna.test.ts:849` TS2304; `src/game/verdictClips.test.ts:94,100,128` TS7053) so integrated `npm run lint` returns to exit 0.
- [ ] Wave 2 implementer: extract `src/game/llmPayloadBounds.ts` and pin prompt literals to it with a drift test.
- [ ] Wave 2 implementer: add a direct unit test for `clampGeneratedInt` (boundary, negative, decimal, numeric string, junk/undefined fallback).
- [ ] Release owner: run full `npm test`, production build and E2E on the integrated tree (not in this lane's brief).

## Confidence

**High** on the server path: nine real HTTP probes against a freshly spawned server, with a stub only at the provider boundary, assert exact lower/upper clamps, fallbacks, nested audience payloads, non-numeric pass-through and nine stub calls. **High** on tests: ten related test files pass on the post-sweep HEAD (focused server test 2.05 s; nine others 535 ms). **Integration caution:** `tsc --noEmit` was exit 0 at 17:13 before the sweep but now exits 1 on eight diagnostics in two peer-owned test files (`src/game/actaDiurna.test.ts:849`; `src/game/verdictClips.test.ts:94,100,128`); none touch the lane's three code files, so the lane's lint acceptance passed when measured but the integrated tree is currently lint-red for its owners to fix. **Medium-high** on the client guard: the code reads are direct and the bounds are pinned to the same table, but no DOM/browser or unit test executes `clampGeneratedInt`; its numeric-string conversion and rounding are statically checked only.

**Unverified in this lane:** full `npm test`, production build, `scripts/test-parity.mjs` (manifest intentionally untouched), E2E / CouncilView browser flow, and live Gemini/OpenAI provider responses (only a loopback OpenAI-compatible stub was exercised). The "real model returns valid JSON" path is unchanged and not re-tested here.

**What would change the verdict:** a new lint diagnostic in a lane file, or a failing L1 re-run after further peer edits; a manifest refresh that reports assertion/case-name drift outside the values above; an E2E showing CouncilView still accepts a legacy out-of-range value; or a prompt/table disagreement discovered by the Wave-2 drift test. Re-run `./node_modules/.bin/tsx --test src/game/httpRateLimit.server.test.ts` and `npm run lint` on the integrated tree before merge; the current post-sweep lint failure is entirely in peer files.

Read-only boundary: no app/tests/git changes outside the lane write scope; `scripts/test-parity-manifest.json` not edited; no commit made by this lane. Only doc written is this report (`docs/gamedev-team/wave-102/04-server-clamp.md`).
