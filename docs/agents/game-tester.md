# Game Tester — QA Report

## Verdict

**Ship the save-schema hardening and the in-scope bug fixes; do not treat the E2E tier-1 run as green.** The persistence layer now has a real versioned migration chain, an exhaustive per-field normalizer (compile-time checked against `CampaignState`), and adversarial tests for old/future/corrupt saves. I proved and fixed **9 defects** inside my ownership boundary (saveSystem, actionGating, authority/family/vice/tavern engines) with failing-then-passing tests, and the reviewer pass on the new migration code caught 3 additional boundary defects which are also fixed and tested. I found **6 further defects** in engines outside my edit scope (lifeSimEngine, strategyEngine, familyRelationships, infrastructureThreats, imperialDictates) and left them documented with reproductions instead of touching another owner's files. Unit tests are green (**363 passing**) and the final `npm run lint` is clean (exit 0). During the session a concurrent agent transiently left `src/game/eugenicsGeneticsEngine.test.ts` type-invalid; it was fixed by its owner before final verification and no diagnostic was ever in my files. E2E tier 1 was **61/80 passed / 19 failed** with the failures concentrated in 3D-camera/animation timing and CDP flakiness under SwiftShader; a follow-up filtered run reproduced different results for the same tests, which indicates environment instability rather than a deterministic regression.

## Save-schema migration

### What was added (`src/game/saveSystem.ts`)

- **`SAVE_SCHEMA_VERSION = 3`** + `MIN_SUPPORTED_SAVE_VERSION = 1`, with a documented version history:
  - **v1** — bare `CampaignState` in the legacy single-slot autosave key (`lex_atlantis_imperium_save_v2`);
  - **v2** — the `SaveGamePayload` envelope still present in every shipped archive (`version: 2`, partial hand-written normalization);
  - **v3** — envelope + exhaustive per-field normalization + ordered migration registry.
- **`detectSaveVersion(raw)`** — reads a declared numeric `version`; an unversioned envelope containing `campaign` is treated as v2; a bare campaign as v1; anything else returns `null`.
- **`SAVE_MIGRATIONS` + `migrateSave(raw, fromVersion)`** — an ordered chain (`v1→v2` wraps the bare campaign in the envelope, `v2→v3` stamps the version), then `coerceSavePayload` validates the campaign, clamps theater/combat/label/`savedAt`, and runs `normalizeCampaign`. It never throws: future versions return a player-readable `"created by a newer version … vN … supports up to v3"` error, unsupported/non-integer versions and corrupt documents return a clear error.
- **`normalizeCampaign` (alias `normalizeCampaignState`)** — replaces the hand-maintained normalizer with a **`CAMPAIGN_FIELD_NORMALIZERS: Record<keyof CampaignState, …>` registry** (typed exhaustively, so adding a `CampaignState` field without a repair is a compile error). All **120 top-level fields** are backfilled/coerced: finite numbers for every arithmetic root, fresh arrays/objects for collections, enum guards for offices/themes/spouse moods/bond statuses, and deep repair of the nested structures engines dereference (`stats`, `characterStats` incl. luck, `civicSkills`, `resources`, `marketPrices`, `alignment`, `equipped`, `spouseState`, `viceState`, `tavernState`, `dynasty`, `arenaRecord`, `companionBond`, `eugenicsPolicy`, `powerPlants`, `slaves`, `pets`, `drugLabs`, `marketListings`, `autonomousAgents`, `swarms`, `activeAuthorityGrant`).
- **Structural gate relaxed deliberately**: `isValidCampaignState` now only requires `profile.name`, a non-empty `nations` list of records with string ids, and `dynasty`. Later-added fields can never brick an old save; unusable world state is still refused cleanly. That in turn needed `readArchive`/`record` hardening below.
- **Archive hardening**: every slot goes through the migration chain and its summary (`label`, `cycle`, `dinarii`, …) is rebuilt from the canonical payload, so a stale record header cannot disagree with the save. Each slot is isolated in its own `try` (one unreadable slot no longer hides its siblings); corrupt archives fall through to the legacy v1 mirror as before.
- **Future saves are not destroyed on downgrade**: `readUnsupportedSlots`/`mergeArchive` preserve slots whose schema is newer than this build when another slot is saved or deleted; an explicit save into that slot still overwrites it (tested).
- Persisted key names and JSON shape are **unchanged** (`lex_atlantis_imperium_slots_v2`, `lex_atlantis_imperium_save_v2`, `{ slotId: { …summary, payload } }`); v2 archives migrate on read and are rewritten as v3 on the next save.

### Tests added (`src/game/saveSystem.test.ts`, 7 → 20)

1. migration chain upgrades v1 and v2 documents to the current schema (and rejects unsupported versions);
2. old-shape save with 35 deleted fields, wrong types and `null` core numbers loads without throwing and ends in a fully defaulted valid state (every key present, all arithmetic finite, no `NaN` anywhere, collections arrays, corrupt authority grant revoked);
3. future-schema save is rejected with the clear "newer version" message and is ignored by the archive while loadable siblings survive;
4. corrupt archives/payloads (truncated JSON, `null`, `[]`, strings, bad payloads) fall back safely without throwing;
5. v2 archive is read through migration and rewritten as v3 **without changing persisted key names**;
6. fresh defaults are per-campaign objects (no shared mutable literals);
7. malformed nested collections (`swarms:[{}]`, `nations:[null]`, `arenaTournament:{}`, bad agents) are repaired or rejected cleanly, never throw;
8. one unreadable slot does not hide or delete valid siblings;
9. a future-schema slot survives unrelated saves and deletes (but is overwritten by an explicit save into it);
10. unversioned envelope is detected as v2, migrated and loaded via both import and archive paths;
11. unparseable `savedAt` sorts last instead of masquerading as the newest save;
12. slot-level `extraLaws` are adopted as `customImperialLaws` when the campaign has none;
13. full save→load round-trip equals the fully normalized campaign (modulo JSON dropping explicit `undefined`);
14-20. the original 7 persistence tests remain untouched and passing.

### Before → after risk

| Risk | Before | After |
|---|---|---|
| Future required field bricks old save | No version, no migration path; 33 `CampaignState` fields had no default | Versioned chain + exhaustive registry; missing/wrong-typed fields are repaired |
| Save written by a newer build | Silently deleted by the next save | Readable slots rejected gracefully; future slots preserved verbatim on unrelated writes |
| Import of a hand-edited file | Some malformed values survived into the live state; `loadMostRecentSave` could order on `NaN` | Rejected with a clear message or repaired; ordering is deterministic |
| One corrupt slot | Could hide all saves (whole archive loop in one `try`) | Only that slot is skipped |
| Nested entity corruption | Could throw in engines after load (`memberAgentIds`, `barterMaterials`, `assignedSlaveIds`, `fighters`) | Repaired to engine-safe shapes or nulled to "absent" |
| Deep entity contract (remaining risk) | — | Items inside `deeds`, `accusations`, `operatives`, `prisoners`, `swarmComms` are only checked to be objects, not field-validated (see Bugs found, NOT fixed #7) |

## Bugs proven & fixed

All fixes are in my edit scope; each was proven by a test that failed first, then passed after the fix. Tests live in the colocated files.

| Bug | Severity | File:line | Test | Fix |
|---|---|---|---|---|
| A temporary-authority grant with a corrupt/`NaN`/missing expiry never expired in `clearExpiredAuthority` (kept granting office powers forever if the assigned mission still matched), and `grantMissionAuthority` minted a grant from an `NaN` mission deadline | P2 (authority escalation) | `actionGating.ts:63-71,74-94,97-113` | `roleGating.test.ts` — "an authority grant with a corrupt expiry expires instead of becoming permanent authority" | Require `Number.isFinite(expiresCycle)` in `canPerformAction`; clear any unreadable grant in `clearExpiredAuthority`; bound a corrupt mission deadline to the current cycle |
| Household-event choices with a Dinarii cost were **free when broke**: `dinarii` was clamped to 0 after adding a negative delta, so "Fund the Feast (60 DA)" applied the full +18 affinity with 10 DA in the purse | P2 (economy exploit) | `familyLifeEngine.ts:431-441` | `familyLifeEngine.test.ts` — "a household choice that costs Dinarii is refused when the purse cannot pay" | Reject the choice up front when `dinarii + dinariiDelta < 0`; state untouched |
| Two household goals completing in the same cycle each received the **sum** of every completed goal's affinity reward (e.g. heir +10 became +22) | P3 | `familyLifeEngine.ts:99-136` | — "simultaneously completed household goals reward each owner their own affinity, not the sum" | Reward each owner their own `goal.rewardAffinity` |
| Targeting a nonexistent spouse fell through to the **slave** branch in the tavern (`serveDrink`, `treatAlcoholism`); a failed pour of an heir/slave also credited the till and consumed a drink before failing | P2 (wrong-target mutation + free money) | `tavernEngine.ts:99-160,174-217` | `tavernEngine.test.ts` — "serving or treating a spouse is refused when there is no spouse, not redirected to a slave" | Explicit per-target branches; resolve/validate target **before** payment/stock mutation; report unknown targets |
| Same wrong-target fallthrough in the vice economy (`consumeSubstance`, `treatDrugAddiction` could dose/treat a slave when asked for a nonexistent spouse, charging the 150 DA fee for the wrong person) | P2 | `viceEngine.ts:227-296,391-441` | `viceEngine.test.ts` — "dosing/treating a spouse with no spouse state is refused, not redirected to a slave" | Explicit branches; refuse the spouse target when `spouseState` is absent; validate before consuming a dose |
| A non-finite trade quantity (`NaN`) bypassed affordability/stock checks (`dinarii < NaN` is false) and wrote `NaN` into the treasury in tavern restock and vice buy/sell | P2 (NaN poison) | `tavernEngine.ts:74-92`; `viceEngine.ts:170-226` | `tavernEngine.test.ts` — "restocking with a non-finite quantity cannot poison the treasury with NaN"; `viceEngine.test.ts` — "non-finite quantities cannot poison the vice economy with NaN" | `Number.isFinite` quantity guard returning a rejection |
| Agent relationship affinity was clamped to **0..100** although `CitizenRelationship.affinity` is `-100..100`: one friendly chat snapped a hostile agent from -80 to 0, and striking a spouse at +10 was floored at 0 instead of -6 | P3 (relationship bands) | `authorityLifeEngine.ts:86-90,111-115`; `familyLifeEngine.ts:128-132,478-482,529-534`; `viceEngine.ts:413-417` | `authorityLifeEngine.test.ts` — "negative agent affinity stays negative after a friendly overture"; `familyLifeEngine.test.ts` — "striking a spouse can push relationship affinity below zero" | Clamp to `-100..100` consistently |
| Two incidents drawn in the same cycle for the same agent/kind shared one React/dedupe id (`incident_1_agent_mercator_spouse_dispute` ×2) | P3 | `authorityLifeEngine.ts:23-38` + 7 call sites | `authorityLifeEngine.test.ts` — "two incidents drawn in the same cycle never share an id" | Include the draw index in the incident id |
| `loadMostRecentSave` compared `new Date(savedAt).getTime()`, so a corrupt/hand-edited `savedAt` produced a `NaN` comparator and implementation-defined ordering (could pick the wrong save on "Continue") | P3 | `saveSystem.ts:1138-1150` | `saveSystem.test.ts` — "an unparseable savedAt sorts last instead of masquerading as the newest save" | `Date.parse` guard + epoch fallback for unreadable timestamps |
| **Introduced by this work, caught in review and fixed before landing:** `normalizeCampaign` threw on a structurally valid payload with `swarms:[{}]` (`memberAgentIds.includes`), which escaped `parseImportedSaveJson` as an uncaught exception and could hide sibling slots; future-schema slots were also deleted by unrelated saves | P1/P2 (import crash / data loss) | `saveSystem.ts` swarm normalizer, `readArchivedRecord`/`readArchive`, `readUnsupportedSlots`/`mergeArchive` | saveSystem tests #7/#8/#9 above | Filter swarm records without `memberAgentIds`, per-slot `try`, preserve future-schema slots on write, wrap `coerceSavePayload` so migration can never throw |

Additional save hardening covered by the migration tests: corrupt `marketListings`/`drugLabs` are repaired into iterable engine-safe shapes (`barterMaterials:{}`, `assigned*Ids:[]`, valid `produces`) so `lifeSimEngine` and `stepVice` cannot throw on a loaded save.

## Bugs found, NOT fixed

Left alone because the files are outside my ownership boundary; each is reproducible and ranked.

1. **P2 — `ascendAsHeir` ignores the heir's actual stats and breaks the documented 3–12 stat band.** `lifeSimEngine.ts:1250-1257,1281` computes `parent.characterStats[key] + heir.potentialStats[key]` with no clamp and never reads the displayed `heir.stats`, so parent stats are counted twice. Reproduction (tutored generation-2 heir): `ascended stats {might:24, intellect:13}` while the lineage UI shows `{might:11}`; compounds every generation. *Why not fixed:* `lifeSimEngine.ts` is not in my edit scope and the change affects succession balance.
2. **P2 — every `opposition` effect of an Imperial Dictate is silently discarded.** `strategyEngine.ts:1210` recomputes `oppositionPower = computeOppositionIndex(state)` after `applyDictateEffects`, throwing away the accumulated `oppositionDelta` (`:1108-1110,1184`); `computeOppositionIndex` (`:143-149`) derives only faction influence + notoriety. Verified: with stored opposition 40, every dictate (±3…6) leaves it at the derived 70. 7 of 46 dictates are affected. *Why not fixed:* strategyEngine is another agent's file.
3. **P3 — unexpected offspring always get `Martial` doctrine focus.** `familyRelationships.ts:47-56` keys the map on `'commander'|'jurist'|'shadow'|'merchant'`, but real agent roles are `'legifer'|'consiliarius_legalis'|'civis_merchant'|'custos_umbrae'|…`, so the `?? 'Martial'` fallback always wins (verified for five roles incl. merchant/jurist). *Why not fixed:* file outside scope.
4. **P3 — "Aid Their Mission" cannot complete a mission.** `lifeSimEngine.ts:486` uses `Math.min(99, progress + 25)` although autonomous missions complete at ≥100 and the UI promises +25%; a second aid reports +25% for zero gain (75 → 99 → 99). *Why not fixed:* outside scope.
5. **P3 — infrastructure attacks cannot breach data sanctuaries without a power plant, and re-sabotage already-halved plants as a no-op with a fresh "struck!" briefing.** `infrastructureThreats.ts:30` gates both branches on `powerPlants.length > 0` although the sanctuary branch only drains `energyStockpile`; `:42` sets `sabotaged: true` unconditionally. Verified: 0 sanctuary breaches in 200 threatened cycles with no plants; with one plant, 30 repeat hits on the same sabotaged plant. *Why not fixed:* outside scope.
6. **P3 (latent, reading-pinned) — `codex_civitatis` "The Good Path" has an inverted opposition amount.** `imperialDictates.ts:288` declares `{kind:'opposition', amount:-4}`; `applyDictateEffects` computes `oppositionPower - oppositionDelta`, so once bug #2 is fixed this benevolent law would *raise* opposition by 4. Currently masked by #2. *Why not fixed:* outside scope; needs an owner decision on intent.
7. **P3 (residual save risk) — deep entity contracts are not validated.** `deeds`, `accusations`, `operatives`, `prisoners`, `swarmComms`, `installedFeatures`, `architectHistory`, `standingMissions` and similar arrays are guaranteed to be arrays of objects, but their item fields are not checked. A hand-edited object such as `deeds:[{}]` will load and then produce `undefined` in deed/notoriety scans. I repaired the collections that demonstrably throw (`swarms`, `nations`, `marketListings`, `drugLabs`, `slaves`, `pets`, `autonomousAgents`, `arenaTournament`, `imperatorArenaDemand`), but full item-schema validation for every entity is a larger data-integrity task best done per engine. *Why not fixed:* scope/time vs. risk of over-filtering legitimate old shapes.

## Test coverage matrix

Measured with: untested = no colocated `*.test.ts` **and** not imported by any test file.

| Metric | Count |
|---|---|
| Engines/modules in `src/game` (non-test `.ts`) | **62** |
| Test files (`src/game/*.test.ts`) | **66** |
| Covered directly (colocated test file) | **47** |
| Covered indirectly (imported by another test file) | **8** — `access`, `actionGating`, `companionLore`, `data`, `familyRelationships`, `infrastructureThreats`, `lifeSimEngine`, `types` |
| Covered overall | **55 / 62 = 88.7%** |
| Uncovered | **7** — `audio`, `culturaeEngine`, `departments`, `expandedDoctrineLore`, `imperialDictates`, `lineageLaws`, `optimizedCodex` |

Of those 7, only `culturaeEngine.ts` is behaviour-bearing game logic (it is exercised indirectly through `createInitialCampaign`, but has no direct test); `audio.ts` is browser sound plumbing; `departments.ts`, `expandedDoctrineLore.ts`, `imperialDictates.ts`, `lineageLaws.ts`, `optimizedCodex.ts` are data/lookup modules. **Excluding data/audio modules, logic coverage is 56 of 57 modules (98%)**, with `culturaeEngine` the only gap. In my own scope all 7 modules are covered: `saveSystem` (20 tests), `actionGating` (indirect via `roleGating`, 6), `authorityLifeEngine` (4), `familyLifeEngine` (6), `viceEngine` (6), `tavernEngine` (3), `progressionGuide` (3).

## E2E result

**Exact command run:**

```
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader
```

**Actual outcome:** the runner completed and printed `Total: 61/80 passed, 19 failed (831.8s)`; the node process sets `exitCode = 1` on failures (the `| tail` wrapper in my harness reported the pipeline's status, not the runner's). By track: `baseline_interaction 24/34`, `r1_tactical_anim 8/17`, `r2_world3d_anim 19/19`, `r2_citadel_anim 8/8`, `r3_integration 2/2`. The app booted, the full 3D world/citadel WebGL suites passed, and the live `/api/llm-config` endpoint returned 200.

Visible failures in the captured tail: `T1-F12-04` "Tactical grid did not mount (after 20000ms)"; `T1-F15-01` Aether Spire camera preset did not change the view; `T1-F15-02`/`T1-F15-03` orbit/zoom pixel diffs below their 1.5%/0.5% thresholds (1.11%/0.23%); `T1-F16-04` Watch Demo timed out at 35 s; the remaining tactical failures were outside the truncated tail.

**Follow-up diagnostic (same command plus filter/JSON):**

```
node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter=r1_tactical_anim --json=/tmp/e2e-tactical.json
```

Result: `Total: 3/17 passed, 14 failed (691.2s)` — and 11 of the 14 failures are infrastructure, not game assertions: `CDP call timed out … Input.dispatchMouseEvent`, `CDP WebSocket closed`, `clickButton(Enter Gladiatorum Duel): target not found`. Only one is a genuine animation assertion (`T1-F4-04` board shake observed 0 transforms). Crucially, tests that **passed** in the first run failed in the second and vice versa (`T1-F1-02`, `T1-F2-02`, `T1-F4-05` passed; `T1-F1-03…F5-05` failed on CDP timeouts), while this rerun overlapped a CPU-heavy unit-test run.

**Honest conclusion:** E2E tier 1 is **not green and not reproducibly red** in this environment — it is blocked by headless-Chrome/SwiftShader flakiness (CDP disconnects, 15–20 s animation-mount timeouts, tiny compositor pixel diffs) under CPU contention. It is not a fake pass and I am not claiming one. There is no evidence these failures are caused by the changes in this session: they live in 3D camera/animation tracks, the tactical-grid mount and the demo overlay, and the runner also used the pre-existing `dist/` bundle (built before my edits; `dist/index.html` existed, so `--build` was not triggered). A clean re-run with a rebuilt `dist/` on an idle machine is the recommended next step.

## Final tree state

- **Unit tests: 363 / 363 passing** (`npm test`, exit 0, final run 07:11; duration 121.5 s — the suite normally runs in ~3 s, the machine was still under concurrent-agent load). My seven test files hold 48 tests total — **+24 new tests** over their pre-session count (saveSystem 7→20, familyLifeEngine 3→6, viceEngine 3→6, tavernEngine 1→3, authorityLifeEngine 2→4, roleGating 5→6; progressionGuide unchanged at 3). The 363 total also includes +10 tests added concurrently by another agent; the 329-test baseline was fully retained (no assertion was weakened or deleted).
- **Lint: CLEAN — `npm run lint` (`tsc --noEmit`) exit 0, no diagnostics** at final verification (07:11). Note the shared tree had a transient red window: the concurrently running `peaceful-mind` agent saved a type-invalid `src/game/eugenicsGeneticsEngine.test.ts` at 07:01 (`TS2352 … CharacterStats → Record<string, unknown>`); its owner fixed it at 07:09 and lint went green. That file is outside my edit scope and I did not touch it; `tsc --noEmit` was also exit 0 earlier in the session (06:46, 06:56) with all of my edits in place.
- No git write commands were run; no files deleted; no new npm dependencies; no forbidden file (`App.tsx`, `PolityView.tsx`, `CouncilView.tsx`, `WarTableView.tsx`, `TechTreeModal.tsx`, `docs/**` other than this report, `singleFlightCache.ts`, `disposeSceneResources.ts`, `threeDisposal.test.ts`) was edited. The programmer's earlier fixes (legacy-save repair, autosave-mirror retirement, `clamp()` NaN containment, secret redaction, propaganda log caps, single-flight cache, 3D disposal) are all preserved and still covered by their tests.
