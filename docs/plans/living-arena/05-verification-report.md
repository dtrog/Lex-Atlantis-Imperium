# 05 — Independent Verification Report: Living Arena Sprint

> **Verifier:** `verifier-2` (independent; no source, test, or doc files were modified — this report is the only file written)
> **Repo:** `/Users/damientrog/antigravity/Lex-Atlantis-Imperium` · branch `main` · HEAD `7b88ef7`
> **Date:** 2026-12-13
> **Node/npm:** v26.14.0 / 11.21.3
> **Environment note:** this verifier ran under a **restricted file/process sandbox**. That single fact governs the one gap below (browser E2E). Everything else was executed for real.

---

## 1. Verdict

### **PASS — conditional**

Every executable check passes: lint, full unit suite (1053/1053), production build, legacy-save compatibility, exactly-once resolution, lapse-once, living-world determinism, and file-scope hygiene. The new feature code is total, defensive, and documented consistently with its tests.

**One condition:** the mandated **browser E2E smoke could not run in this environment** (Chrome's sub-process sandbox is blocked by the verifier's own sandbox — see §3). This is an **environment limitation, not a product defect**, but it means the new DOM surfaces (`barker-box`, `crowd-meter`, `spectacle-verdict`, `world-inbox`) are verified by **code inspection + unit tests only**, never rendered in a real browser. **They must be re-run by an agent with full process-execution access before this verdict is treated as unconditional.**

No failing tests exist to report.

---

## 2. Command Results

| Command | Result | Timing | Notes |
|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | **exit 0** | **real 1.79 s** (user 2.83 s, sys 0.29 s) | Zero type errors. |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** | **real 5.22 s** (suite `duration_ms` 4974.46) | **tests 1053 · pass 1053 · fail 0** · cancelled 0 · skipped 0 · todo 0. |
| `npm run build` (`vite build`) | **exit 0** | **real 2.01 s** (vite self-report `built in 1.12 s`) | 171 modules transformed. `dist/assets/index-D21a9bYo.js` 2,619.73 kB (gzip 737.12 kB); `index-BwkNWS79.css` 122.54 kB (gzip 22.62 kB). One pre-existing warning: chunk > 500 kB. |

**Failing test names: none.**

Targeted re-run of the new engines (`livingWorldSave`, `livingWorldModel`, `livingWorldNations`, `livingWorldCharacters`):

> **tests 52 · pass 52 · fail 0 · duration_ms 152.03 (real 0.25 s)**

The build wrote only to `dist/`, which is gitignored (`.gitignore:3: dist/`) — no tracked file was dirtied.

---

## 3. E2E Smoke — BLOCKED BY VERIFIER SANDBOX (not a product failure)

### Command as specified
```
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader \
  --filter="AP-Only 3D Combat|Gladiator Games renders|Hotkeys 1-4|Save and Load mid-combat"
```

The filter **did match** tests (`[E2E] ... tests=3`), so no name-picking fallback was needed. The harness died before running any of them:

```
[E2E] Launching Lex-Atlantis: Imperium E2E Runner (tiers=1, swiftshader=true, build=false, tests=3)
[E2E] Fatal runner error: Error: CDP WebSocket closed while waiting for Runtime.enable (#1)
    at WebSocket.<anonymous> (file:///.../tests/e2e/cdp-client.mjs:175:22)
real 11.02
```

Reproduced identically on a narrowed filter (`--filter="Gladiator Games renders"`, `tests=1`, `real 12.21`, same `#1` error) — **deterministic, not flaky.**

### Root cause (proven, not inferred)
The harness launches `--headless=new` Chrome with a fresh temp `--user-data-dir`. It *does* obtain `DevTools listening on ws://…` and a page target, then the page socket dies at the first `Runtime.enable` — because Chrome's child processes cannot start. A direct probe of the same binary produced:

```
sandbox initialization failed: Operation not permitted
aperitif: Failed to initialize sandbox
ERROR:content/browser/gpu/gpu_process_host.cc:1034] GPU process exited unexpectedly: exit_code=6
ERROR:content/browser/network_service_instance_impl.cc:656] Network service crashed or was terminated, restarting service.
```

`GET /json/version` returns **200** (browser process fine), but the renderer/GPU/network services crash — so no page ever becomes inspectable. Chrome 159.0.8154.59.

**Conclusion:** the CDP failure is caused by Chrome being denied its own sandbox inside the verifier's sandbox. I did not request escalation (approval is disabled in this session) and I did not retry a fourth time.

### Mandated non-browser fallback — PASSED
Per instructions, I proved the app boots and serves on a **non-default port** instead:

| Step | Result |
|---|---|
| `PORT=3199 ./node_modules/.bin/tsx server.ts` | Listening after **~300 ms**; log: `Lex Atlantis: Imperium server running on http://127.0.0.1:3199` |
| `curl http://127.0.0.1:3199/` | **HTTP 200**, `Content-Type: text/html`, `Content-Length: 1572`; body is the real app shell (`<title>Lex Atlantis: Imperium</title>`, React-refresh + Vite client injected) |
| New modules fetched through the Vite dev transform | **all 200, zero transform errors**: `livingWorld/model.ts` (165,378 B), `livingWorld/step.ts` (27,216 B), `WorldDispatchInbox.tsx` (40,795 B), `arenaBarker.ts` (42,352 B), `crowdMoodEngine.ts` (23,387 B), `spectacleGrade.ts` (19,074 B), `App.tsx` (435,478 B) |
| Teardown | **PID 80659 killed; port 3199 confirmed closed; root no longer served** |

Non-fatal log line during the fallback: `WebSocket server error: Port 24678 is already in use`. This is **not** from my server — a **pre-existing** dev server (PID 74735, listening on `*:3000`, `*:24678`, `*:5000`, `*:7000`) was already running before I started. I **left it untouched** (it is not mine to kill). My server (PID 80659) is gone.

> Side effect to be aware of: that pre-existing server also explains the earlier "lockfile has changed" re-optimize line. Nothing about it was modified.

---

## 4. File-Scope Audit

`git status --short` was captured **before and after** all work and is **byte-identical** — this verification changed nothing.

### Modified (16)
| File | Δ | Assessment |
|---|---|---|
| `src/App.tsx` | +352 / −~ | HUD button, drawer mount, `resolveDispatch`, `settleArenaChallenge` call, `livingWorldDeps`, `spectacleGrade` memo. Expected. |
| `src/components/CombatArena3D.tsx` | +614 / −~ | Spectacle bill, crowd meter, Barker's Box, verdict card, show controls. Expected. |
| `src/game/spectacleInterventions.ts` | +445 | Three interventions. Expected. |
| `src/game/strategyEngine.ts` | +59 | `stepLivingWorld` wired into `advanceGlobalCycle`; graded purse/fame/boredom in `applyArenaOutcomePost`; `createEmptyLivingWorld` seeded. Expected. |
| `src/game/types.ts` | +278, **0 removed lines** | Purely additive (verified `git diff | grep '^-[^-]'` → empty). No breaking type change. |
| `src/game/saveSystem.ts` | **+3** | Imports `normalizeLivingWorld`, registers `livingWorld` normalizer. Minimal and correct. |
| `src/game/arenaCircuitEngine.ts` | **+1** | `arenaFame: counter(record?.arenaFame, 100)` backfill. Minimal. |
| `src/game/docParityRegistry.ts` | +26 | Two doc-parity entries (container limits, stage gates) — places docs under test. Good practice. |
| `src/game/spectacleInterventions.test.ts`, `arenaDocParity.test.ts`, `docParityRegistry.test.ts` | +237 / +60 / +50 | Test-only. Expected. |
| `DOCUMENTATION.md`, `docs/arena-breeding-gambling.md`, `docs/family-relationships.md`, `docs/feature-overview-good-and-evil.md`, `docs/gameplay-complete-guide.md` | docs | Expected ("docs are gameplay"). |

### New (17)
`src/game/livingWorld/{model,step,nationAgency,characterAgency}.ts` · `src/game/{arenaBarker,crowdMoodEngine,spectacleGrade}.ts` (+ colocated `.test.ts` for each) · `src/game/livingWorld{Model,Nations,Characters,Save}.test.ts` · `src/components/WorldDispatchInbox.tsx` · `docs/living-world-dispatches.md` · `docs/plans/` · `.agent-teams/living-arena-sprint/`.

The new test files add **81 `test(...)` cases** (`livingWorldCharacters` 10, `livingWorldModel` 16, `livingWorldNations` 10, `livingWorldSave` 16, `spectacleGrade` 10, `arenaBarker` 9, `crowdMoodEngine` 10).

### Protected paths — all confirmed untouched
| Path | Status |
|---|---|
| `dist/` | gitignored; rebuilt by `npm run build` but **untracked**. No committed artifact change. |
| `node_modules/` | untouched |
| `package.json` / lockfiles | **no diff** |
| `server.ts` | **no diff** |
| `demoWalkthrough.ts` | **no diff** (and no such tracked path changed) |
| Unrelated engines | No diff for `swarmEngine`, `combatEngine`, `polityEngine`, etc. Only the 16 files above moved. |
| `.agent-teams/living-arena-sprint/` | untracked — **expected sprint artifact**, per assignment |
| `docs/plans/` | untracked — **expected** |

**Nothing suspicious found.** The change set is tightly scoped to arena spectacle + living world + their docs/tests, with minimal, surgical edits to shared engines (`saveSystem` +3 lines, `arenaCircuitEngine` +1 line) and a strictly additive `types.ts`.

---

## 5. Save Compatibility

**Design is sound.** `saveSystem.ts` adds exactly one registry entry:
```ts
// The living world's own normalizer is total and never applies an effect.
livingWorld: (value) => normalizeLivingWorld(value),
```
and `ensureLivingWorld()` falls back to `normalizeLivingWorld(value)` for anything missing or malformed, returning a fresh `createEmptyLivingWorld()` for garbage. `isLivingWorldShape` short-circuits the healthy case (no allocation in render paths).

### Independent probe (executed via a throwaway script in `/tmp`, repo untouched)
A save with `livingWorld`, `arenaFame`, `crowdBoredom`, `spectacleVerdict` **and** `spectacleGrade` all deleted, loaded through the real `normalizeCampaign`:

| Check | Result |
|---|---|
| legacy fixture has NO `livingWorld` key | **PASS** |
| loads into a valid v1 container (`version:1`, arrays, finite `seq`) | **PASS** |
| `arenaFame` backfilled to a finite number (`0`) | **PASS** |
| `crowdBoredom` backfilled to a finite number (`0`) | **PASS** |
| `spectacleVerdict` absent/valid — never garbage | **PASS** |
| **no NaN/Infinity anywhere after load** | **PASS** |
| 12 further `advanceGlobalCycle` steps → **still no NaN** | **PASS** |
| `lastStepCycle` tracks `cycle` (13 == 13) | **PASS** |
| caps hold (live ≤ 8, history ≤ 20) | **PASS** |
| `normalizeLivingWorld` idempotent through a JSON round-trip | **PASS** |

`normalizeArenaRecord` backfills both `arenaFame` and `crowdBoredom` from a hand-built legacy record (`{fights, victories, glory, crowdFervor, spectacleHigh, contracts, rivalries}`) — **PASS**.

### NaN discipline in the new numeric code
- `model.ts` has a single `finiteNumber()` funnel (`isFiniteNumber(v) ? v : 0`) used by **every** apply path; `clamp`, `truncOr`, `countOr`, `cycleOr`, `uint32Or`, `deltaOr` all coerce. A corrupt stored effect cannot inject NaN (covered by test "a corrupt stored effect cannot inject NaN through a resolve").
- Normalization is **total**: my own deliberately malformed dispatch (missing `kind`) was **silently dropped rather than throwing** — exactly the documented behaviour.
- `gradeForSpectacle` is explicitly NaN-safe (`Number.isFinite(spectacle) ? spectacle : 0`) and tested.
- **Exception found → see Residual Risk #2** (`gradeBout` purse path).

---

## 6. Determinism & Idempotency

### Exactly-once by construction (verified)
`respondToWorldDispatch` refuses unless: the dispatch exists **in the live list**, `status === 'pending'`, the response id exists, and `worldResponseAvailability` passes. On success the status change lands in the *same* returned campaign, so a replay can only ever see a non-pending dispatch.

Executed against a forced valid `tribute_demand`:

| Check | Result |
|---|---|
| first answer accepted (`ok: true`) | **PASS** |
| **second, identical answer refused** — `"That dispatch is no longer before the throne."` | **PASS** |
| **a *different* answer to the same dispatch also refused** | **PASS** |
| purse **not** double-charged (320 == 320) | **PASS** |
| second answer returns **byte-identical** state | **PASS** |

`settleArenaChallenge` guards `status === 'accepted' && resolvedCycle === null`, so a second settlement (or settlement of a lapsed dispatch) is a no-op. `App.tsx` calls it once at combat end (`App.tsx:1170`).

### Lapse applied once (verified)
Forced a dispatch with `expiresCycle = 2`, then stepped twice:

| Check | Result |
|---|---|
| expired dispatch leaves the live list | **PASS** |
| recorded in `history` with `status: 'lapsed'` | **PASS** |
| lapse **not re-applied** on the next step | **PASS** |
| exactly **one** history record for that dispatch | **PASS** |

`enforceActiveCap` loops with a `guard` counter bounded by `maxActive` and re-reads state each pass — no unbounded loop, no double-lapse.

### Determinism
- **`livingWorld` is byte-deterministic**: two 10-cycle `stepLivingWorld` chains from identical input produce identical `JSON.stringify` output — **PASS**. The whole-container probe (`advanceGlobalCycle` twice) also produced **identical `livingWorld`**.
- Dispatches do generate: at stage `hegemon`, 10 steps → `seq: 15`, live 3, history 12, kinds `tribute_demand` + `npc_petition`.
- ⚠️ **Whole-campaign `advanceGlobalCycle` is not byte-identical** — but the diff is entirely **pre-existing** `swarmComms` entries (`$.swarmComms[*].id` / `.timestamp`, wall-clock `2026-…117Z` vs `…127Z`). `swarmEngine` is **not** in this sprint's diff. **Not a regression**, and it does not touch the living world.

`step.ts` order matches its docstring exactly: ensure → seed → expire → drift relations/bonds → one nation → one character → caps → `lastStepCycle`. It runs once, after `applyEndingState` and before the Chancery tail (`strategyEngine.ts:3806`), so a dispatch resolved this cycle cannot flip a terminal ending in place — as documented.

---

## 7. New-Surface Smoke

**Browser rendering could not be executed** (§3). I replaced it with a source-level audit plus the dev-server proof that every new module transforms and serves.

### Arena testids — present and correctly gated
| testid | Location | Gate |
|---|---|---|
| `crowd-meter` | `src/components/CombatArena3D.tsx:2604` | `{combat.spectacle && …}` |
| `barker-box` | `src/components/CombatArena3D.tsx:2661` | `{combat.spectacle && …}` |
| `spectacle-verdict` | `src/components/CombatArena3D.tsx:2866` | `combat.spectacle && (phase === 'victory' \|\| 'defeat')` |

All three carry live `data-*` attributes for assertions: `data-fervor` / `data-boredom` / `data-bloodlust` / `data-verdict` on the meter; `data-grade` / `data-spectacle` / `data-purse-bonus` / `data-verdict` on the verdict. Gating on `combat.spectacle` matches the assignment's "when applicable" — they appear for spectacle-enabled bouts only.

### Living-world surfaces — present and correctly gated
| testid | Location | Gate |
|---|---|---|
| `hud-world-inbox-btn` | `src/App.tsx:1666` | `progressionStage !== 'vetting' && !demoActive` |
| `world-inbox` | `src/components/WorldDispatchInbox.tsx:119` | mounted `App.tsx:3484`, `open={worldInboxOpen && !demoActive && progressionStage !== 'vetting'}` |

Also present: `hud-world-inbox-count` (with `data-count`), `world-inbox-backdrop`, `world-inbox-close`. The button carries `aria-expanded` and `aria-haspopup="dialog"`.

### Wiring verified by inspection
- `respondToWorldDispatch(...)` — `App.tsx:1093`; on `res.launch` it closes the drawer and launches the arena challenge.
- `settleArenaChallenge(...)` — `App.tsx:1170`, once, at combat resolution, before `setCampaign`.
- `livingWorldDeps` memoized from `deriveProgressionStage(campaign)` — `App.tsx:545`.
- HUD badge count from `pendingWorldDispatchCount(campaign)` — `App.tsx:1486`.
- `advanceGlobalCycle` integration — `strategyEngine.ts:3806`, exactly one `stepLivingWorld` call.

### Docs consistency
`docs/living-world-dispatches.md` limits table (3 unanswered / 8 live / 20 history / 2-cycle lapse / 64 relations / 32 bonds) **exactly** matches `WORLD_LIMITS` (`model.ts:51-65`), and `docParityRegistry.ts` **enforces this by test**. Stage gates documented (`magistrate` for nations, `citizen` for petitions, nothing at `vetting`) match `WORLD_STAGE_RANK` and the planners' guards.

---

## 8. Residual Risks

Ranked by importance.

### R1 — **HIGHEST: browser E2E unverified** (environment, not product)
No DOM/WebGL evidence that `barker-box`, `crowd-meter`, `spectacle-verdict`, `world-inbox` render, that the crowd meter animates, or that the gladiator 3D scene still works. Code inspection + 1053 unit tests + a clean Vite transform are strong but **not equivalent** to a rendered-browser assertion. **Action: an agent with full process access must run the originally specified E2E command and, ideally, a short CDP script asserting the five testids at the right stage.** This is the only thing standing between "conditional PASS" and "PASS".

### R2 — `gradeBout` can propagate NaN into the player's purse (**new code; latent**)
`clamp()` is `Math.max(lo, Math.min(hi, v))` and `Math.max(0, x)` — **neither sanitizes NaN**. If `combat.turn`, `enemiesDefeated` or `combosTriggered` were NaN, then:
- `spectacle` → `NaN` (`clamp(Math.max(legacy, weighted))`),
- `purse` → `NaN`, hence `bonusDinarii` → `NaN`,
- and `strategyEngine.ts:3010` does `dinarii: next.dinarii + (grade?.bonusDinarii ?? 0)` → **NaN written into the purse**, while `spectacleHigh` also becomes NaN.

Demonstrated: injecting NaN combat fields yielded `spectacle = NaN`, `bonusDinarii = NaN`.
Mitigations already present: `gradeForSpectacle` **is** NaN-safe (and tested); `combat.combosTriggered` is initialised to `0` and only incremented; `normalizeCampaign` repairs `dinarii` on the next save/load (so it self-heals).
Assessment: **needs corrupt in-memory combat state → not reachable through normal play**, and the pre-existing `applyArenaOutcomePost` already had the same `Math.min` weakness for `spectacleHigh`. But the sprint *added* a NaN path into `dinarii`, and **no test covers NaN for `gradeBout`**. Suggest a `finiteNumber` funnel (or `Number.isFinite` guard) in `gradeBout`, plus one NaN test.

### R3 — `deriveCrowd` docstring overclaims (**latent**)
Comment says "Legacy states with no events or no ledger return the seeded crowd and **never throw**", but the body is `for (const event of input.events)` with no fallback → `TypeError` when `events` is `undefined`. Not reachable today because the only caller (`App.tsx:534`) always passes `boutEvents`/`spectacleLedger` state arrays. Suggest `for (const event of input.events ?? [])` to make the comment true.

### R4 — `resolveDispatch` is not functional-update-safe (**low**)
`App.tsx:1091` reads `campaign` from the closure and calls `setCampaign(res.state)` (not the updater form). Two resolves within one render batch would both see `pending`; the last write wins, so there is **no double-apply of effects** (the resolver's guards hold and the state is replaced, not merged) — worst case is "last click wins" on which response landed. Very low severity; a `setCampaign(prev => …)` form would close it.

### R5 — Dispatch variety not observed live (**coverage note**)
In my 10-cycle probe only `tribute_demand` (N1) and `npc_petition` (C1) generated. `border_raid` (N2), `inter_nation_war` (N5), `npc_rivalry` (C2) and `arena_challenge` (C6) are gated behind hostility / war cooldown / arena conditions, so they are covered by **unit tests only**, not by observation. Also note dispatches are **stage-gated**: a fresh campaign produces **none** until `magistrate`, so an early-game E2E smoke will legitimately show an empty inbox — tests must advance the stage or seed a dispatch.

### R6 — Whole-campaign determinism (**pre-existing, informational**)
`advanceGlobalCycle` is not byte-reproducible because of `swarmComms` wall-clock ids/timestamps. Unrelated to this sprint (`swarmEngine` untouched), but it means any future "identical campaign ⇒ identical output" assertion at campaign granularity will fail.

---

## 9. What Would Change the Verdict

| Item | Effect |
|---|---|
| Run the specified tier-1 E2E command (Chrome allowed to sandbox) — 0 failures | Conditional PASS → **PASS** |
| Add a NaN guard + test in `gradeBout` (R2) | Removes the only genuine robustness gap in new code |
| Add `?? []` in `deriveCrowd` (R3) | Brings code in line with its own docstring |
| Convert `resolveDispatch` to the updater form (R4) | Closes the last theoretical UI-layer race |

---

## 10. Evidence Trail

- Commands run from repo root; timings via `/usr/bin/time -p`; exit codes checked on every call.
- Independent probes executed as throwaway `/tmp/*.ts` scripts via the repo's own `tsx` (repo file tree verified unchanged afterwards).
- Server lifecycle: started `PORT=3199`, curled, fetched 7 modules, killed PID 80659, confirmed port closed and no listener remains.
- Chrome probe process killed and its temp profile removed; port 9333 confirmed closed.
- Pre-existing dev server (PID 74735) deliberately left running — not created by this verification.
- `git status --short` identical before and after (16 modified, 17 new paths, nothing else).
