# Iteration 4 — independent verification report (t6)

Verifier: `verifier` (t6, attempt `1e891053-fb5b-4872-9aa2-dcbbbe371eff`). Read-only on product code: the only
file written by this task is this report; all probes live under `/tmp/i4-verify/`. No live LLM endpoint was called.

- Tree verified: working tree on **HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`** (branch `main`), HEAD
  unchanged before and after the final gates, no new commit (`git reflog` top = `ba28d8e`). `git status --porcelain`
  = 95 entries, identical count before/after the final gates. The tree is shared with concurrent peer streams
  (see §7); the team-attributable subset is enumerated there.
- Method: read `01-rf-revalidation.md`, `02-iteration-contracts.md`, `impl-systems.md`, `impl-ui.md`, `impl-docs.md`,
  the combined diff and the changed code; then ran the gates, wrote fresh fixtures for each accepted finding,
  reverted only the team's hunks in a throwaway copy to prove the covering tests are red without them, sampled the
  docs against engine behaviour, probed the parity constants, attempted E2E once and audited the tree.

## Verdict

**PASS on all seven acceptance criteria**, with four non-blocking findings (one LOW docs-precision, one INFO
count snapshot, one LOW tidiness, one INFO peer scratch) and one unverified area: **E2E tier-1 could not run to
completion in this environment** (7/126 tests executed, all FAIL on CDP timeouts/closures; job terminated by
SIGTERM). No blocker for integration. No product defect was found in the three accepted fixes.

| # | Criterion | Verdict |
|---|---|---|
| 1 | Full gate on the combined tree: lint 0, full test pass, build success, HEAD recorded | **PASS** |
| 2 | Each accepted finding independently reproduced as fixed; covering tests red without the change | **PASS** |
| 3 | No new CampaignState field without normalizer default/repair; save round-trip; no id renamed; old saves load | **PASS** |
| 4 | Docs truthful; canonical/512 parity row exists and asserts engine constants; docs.test + docParityRegistry.test pass; DOCUMENTATION rows updated | **PASS** |
| 5 | E2E attempted honestly or marked environment-blocked with the exact error; no unobserved pass | **PASS (environment-blocked; see F5)** |
| 6 | Tree audit: paths attributable to t3–t5; no commits; no scratch; no new deps; pre-existing work intact | **PASS with qualification (peer scratch artifacts, F4)** |
| 7 | Report written with PASS/FAIL per criterion, residual risks, what could not be verified; read-only on product | **PASS** |

## 1. Gates (final combined tree)

Run 2026-12-23 22:28:20 – 22:29:06 CET at HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`.

| Command | Exit | Observed |
|---|---|---|
| `npm run lint` (`./node_modules/.bin/tsc --noEmit`) | **0** | no diagnostics (`/tmp/i4-verify-lint-final.log`) |
| `npm test` (`tsx --test src/game/*.test.ts`) | **0** | `ℹ tests 2431` / `ℹ suites 0` / `ℹ pass 2431` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 0`, duration 33054 ms (`/tmp/i4-verify-test-final.log`) |
| `npm run build` | **0** | `✓ built in 5.90s` (`/tmp/i4-verify-build-final.log`) |

An earlier run at 22:19:37 on the same HEAD gave the same outcomes (lint 0; 2431/2431 pass, 0 fail, 24 s; build 0,
3.60 s). Between the two runs a peer stream touched only eugenics files/screenshots (see §7); the final run above is
the combined-tree evidence. There is no "Test Files" summary line (`suites 0` is how this suite reports).

Targeted reruns on the final tree:
- `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts` → exit 0, tests 248 / pass 248 / fail 0.
- `./node_modules/.bin/tsx --test --test-name-pattern "RF-" src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts` → exit 0, tests 14 / pass 14 / fail 0.

## 2. Accepted findings — independent probes and red proof

Probes import the working-tree modules directly and do not reuse the new tests. Red proof: `/tmp/i4-verify/prefix2`
is a copy of the current `src/game` (symlinked `node_modules`) in which **only the team's hunks** were reversed —
`arenaTraining.ts` and `raceEngine.ts` back to their `HEAD` bytes (cold files), `saveSystem.ts` wrapper back to
`arenaTraining: (value) => normalizeArenaTraining(value)`, and in `strategyEngine.ts` the loop replaced by
`const withWounds = applyArenaWounds(settled, outcome);` with the new helper deleted. Running the covering tests on
that copy:

`tsx --test --test-name-pattern "RF-" src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts`
→ **exit 1, tests 14, pass 0, fail 14** (`/tmp/i4-verify/red-surgical.log`). A cruder copy with all four files at
`HEAD` gave the same 14/14. The 14 failures are the RF-1 (5, `arenaRetinueDeath.test.ts`), RF-2 (4,
`arenaTraining.test.ts`) and RF-3 (5, `raceEngine.test.ts`) tests, failing on their behavioural assertions (e.g.
"the fallen pet leaves pets", "every paid marker survives; none is evicted", "the dead slave leaves the roster",
"the hazard-killed slave gets one body", "the dead champion leaves the roster") or, for the helper-dependent RF-1
tests, because `removeFallenHouseFighter` is absent. So the covering tests fail without the change and pass with it.

### RF-1 — dead retinue fighter stays in the roster (P1) — FIXED

`/tmp/i4-verify/probe-rf1.ts` (exit 0), fresh campaign, real `createCombatEncounter` → `buildCombatOutcome` →
`applyCombatOutcome` (`gladiator_games`, non-spectator; pet/slave units at hp 0):
- Fallen pet on a victory card: `outcome.arenaFighters` reports `survived:false`; after settlement the pet is absent
  from `pets`, `activePetId` is `null`, the Training Yard no longer offers it and refuses a train call with the same
  reference, its loadout and training marker are released, one remains record is queued (`kind:'other'`,
  `cause:'slain on the sand'`), the Wall has it (`arenaFallenKeySet`; snapshot `bouts 3, wins 2`), and
  `arenaBoonSummaryForCombat` equals `ARENA_BOON_ZERO` (no arena boon for the dead). The next card does not field it.
- Fallen slave on a defeat card: absent from `slaves`, `activeSlaveId` no longer points at it (not that id), on the
  Wall, one remains record kind `slave`.
- Living pet on a card: stays in `pets` and stays active, no Wall entry.
- Idempotence: calling `removeFallenHouseFighter` twice returns the **same** reference on the second call and leaves
  one body; no-op returns the same campaign reference for `beast:nope`, `ally:x`, `foe:1`, `garbage`, `''`, `:x`,
  `slave:`. Spouse: helper clears `dynasty.spouseAgentId` and `spouseState`. (The heir/spouse/slave kind mapping to
  `consumeSentient` was read in the helper code, not separately exercised for heir remains in this probe.)
- `/tmp/i4-verify/probe-rf1-docs.ts` (exit 0): with a pre-existing career (`bouts 2, wins 2`), the fatal bout is still
  counted (`bouts 3, wins 2, lastBoutCycle 7`) and carved on the Wall; the pet body is
  `{kind:'other', cause:'slain on the sand', location:'the marble'}`.

### RF-2 — 64-key training cap double-charges (P1) — FIXED

`/tmp/i4-verify/probe-rf2.ts` (exit 0): fixture with 65 living slaves plus the active pet = **66** trainable
fighters (`ARENA_TRAINING_LIMIT` 64, cost 30 DA at Lv 1, +40 XP).
- Training all 66 in one cycle: **66 ok**, 66 markers, `dinarii` 1,000,000 → **998,020 = 1,000,000 − 66×30** — no
  fighter was charged twice; the marker count exceeds 64 without eviction.
- Repeating the first key: `ok:false`, "Brutus (Molossian War Hound) has already trained this cycle.", same state ref.
- `normalizeCampaign(JSON round-trip)`: 66 markers, 66 `trainedThisCycle`, repeat still refused (marker survives reload).
- Bare `normalizeArenaTraining(map)` (no campaign): **64 keys** (legacy validate-then-cap kept).
- Orphans: 64 ghost keys + `pet:5` + a live slave → `{pet:5, slave_live:5}`; `slave:ghost`, `ally:x`, `foe:1`, `''`,
  `beast:beast_unknown` dropped; a corrupt roster (`pets: {}`) does not throw and keeps the 65 slave markers; a
  missing `arenaTraining` repairs to `{}`. `saveSystem`'s `arenaTraining` wrapper forwards `(value, raw)` (read at
  `saveSystem.ts:1143-1145`).

### RF-3 — Ludi Cursus hazard deaths do not remove the dead (P1) — FIXED

`/tmp/i4-verify/probe-rf3.ts` (exit 0): fixture with `slave_vslow` "Pigritius" (agility 1, active), `slave_vfast`
"Grimus" (agility 20), active pet `beast:beast_molossian_hound`, `startRace(state, 'slave:slave_vslow', 10, true)`.
- Dead entrants reported by `lastRace.entrants` (`alive:false`): `slave:slave_vslow`, `slave:slave_vfast`,
  `rival:1`. After `resolveRace`: `slave_vslow` **absent from `slaves`**, `activeSlaveId` null; `listRaceEntrants`
  no longer offers it; `remains` has one `slave` body for it with cause `killed by a hazard at the Ludi Cursus`;
  `lastRace.eulogies` starts with `Pigritius,`; `raceCareers['slave:slave_vslow']` = `races: 1, wins: 0`; a new
  `startRace` with that key returns `ok:false` and the same state reference.
- The dead rival `rival:1` leaves no remains record; `removeRacerEntity` is guarded for `rival:*`.
- Pre-eulogised death (decapitation) is not double-bodied: after `decapitate` the beast leaves `pets` with one
  remains record (`decapitated at the Ludi Cursus`) and `resolveRace` leaves the remains count at 1.
- Cursus Championship: `proclaimCursusChampionship(camp,'slave:slave_vslow')` → `startRace(..., 10, true)` →
  `resolveRace`: the champion is `alive:false`, out of `slaves` and out of `listRaceEntrants`; championship `phase
  active`, `round 2`, `championKey` still `slave:slave_vslow` until a successor is named. Next
  `startRace(..., 'slave:slave_vslow', 10, false)` → `ok:false`, "Pigritius can no longer run. Nominate a successor
  before Round 2."; `nominateCursusChampion(state,'slave:slave_vfast')` → `ok:true`, "Celer takes up the house
  colours for Round 2 of 3."
- `/tmp/i4-verify/probe-pet.ts` (exit 0): with exactly one slow slave fielded (the t3-shaped fixture) the hound
  kills `slave:slave_vslow`, `beast:beast_molossian_hound` and `rival:1`; the pet leaves `pets`, `activePetId` is
  null, `listRaceEntrants` excludes it, one remains record `{kind:'other', cause:'killed by a hazard at the Ludi
  Cursus', location:'the circus track'}`; its `raceCareers` row stays (`races:1, wins:0`). With two agility-20 slaves
  the pet outran them and survived (not a failure—just a different field).
- `/tmp/i4-verify/probe-career.ts` (exit 0): dead Cursus champion keeps its `raceCareers` row
  (`races:1, wins:0, lastRaceCycle:3`), championship `lastResult {kind:'round', round:1, housePlace:0,
  pointsAwarded:0, placementPurse:0, …}`; body `{name:'Championus', kind:'slave', cause:'killed by a hazard at the
  Ludi Cursus', location:'the marble'}`.
- Dose-collapse boundary (`/tmp/i4-verify/probe-dose.ts`, exit 0): a second `dust` dose collapses the racer
  (`alive:false`, no eulogy and no remains at the dose, slave still on the roster). At `resolveRace` the collapsed
  slave is removed, `activeSlaveId` null, a eulogy is written, and the remains record is
  `{kind:'slave', cause:'killed by a hazard at the Ludi Cursus', location:'the marble'}` — exactly the boundary the
  guide (`doctrine/arena-breeding-gambling.md:807`) and Wave 87 describe: the sweep cannot distinguish it and the cause
  string is the hazard one. Documented, not a new defect.

## 3. Save compatibility

No new `CampaignState` field was introduced by Iteration 4 (diff of `src/game/types.ts` is peer-only: `bloodRites`,
`gender`, `spectacleVerdict`, `boutId`, `ChanceryVeilRecord`); the fixes reuse optional existing fields
(`arenaTraining`, `remains`, `raceCareers`, `lastRace`, `arenaFallen`, `arenaCareers`). No persisted id/field was
renamed. `/tmp/i4-verify/probe-save.ts` (exit 0):

- One campaign after 67 training sessions (65 slaves + slow slave + pet) and one hellhound race that killed
  `slave:slave_vslow`, `slave:slave_v0`, `slave:slave_v1` (67 markers → 64 living markers).
- `saveGameToSlot('slot_1', state, null, 'arena', [], 'i4 verify', storage)` with an in-memory `StorageLike` → `ok`,
  archive `{slot_1:{…}}` under `SAVE_ARCHIVE_KEY`, payload `version 3` (`SAVE_SCHEMA_VERSION 3`), 119,344 bytes.
- `loadGameFromSlot('slot_1', storage)`: **ROUNDTRIP PASS** — `arenaTraining` has 64 keys and deep-equals
  `normalizeCampaign(state)` (the three dead fighters' orphan markers are pruned on save, by design), `dinarii`,
  `slaves` (63), `activeSlaveId` (`null`), `pets` ids (25), `activePetId` (the pet lived → `beast_molossian_hound`
  matches the normalized reference), `remains` (3, all cause `killed by a hazard at the Ludi Cursus`, location
  `the marble`), `raceCareers`, `lastRace.entrants` `[key, alive]` all deep-equal. After reload a repeat training is
  refused and the dead slave is not offered.
- Legacy archive record downgraded to `version 2` with `arenaTraining`, `raceCareers`, `remains`, `lastRace`
  deleted still loads (normalizer defaults `arenaTraining: {}`, `arenaFallen` 0, valid `activePetId`).
- Legacy oversized map (80 ghost keys + a dead slave + the pet) loads as only `beast:beast_molossian_hound` — ghosts
  and dead keys dropped, living marker kept; roster-aware repair on load, no cap eviction of the living.

## 4. Docs truth sample (each claim probed, not just read)

| # | Claim (location) | Probe result |
|---|---|---|
| 1 | `normalizeArenaTraining(value, campaign)` keeps every offered fighter's marker uncapped, drops orphans, bare call caps 64 (`doctrine/arena-breeding-gambling.md:473,505`) | confirmed: 66/66 kept, bare 64, ghosts dropped (RF-2 probe) |
| 2 | Fallen pet leaves `pets`, `activePetId` cleared, one remains `other` at `the marble`; slave/heir/spouse via `consumeSentient`; no-op same ref for absent/unknown/`ally:*`/`foe:*`; one body; career + Wall kept (`:501`) | confirmed by `probe-rf1.ts` / `probe-rf1-docs.ts` (remains `{kind:'other', cause:'slain on the sand', location:'the marble'}`, career `bouts 2→3`, Wall carved) |
| 3 | Hazard deaths swept through `removeRacerEntity(settledRoster, entrant, 'killed by a hazard at the Ludi Cursus')`; pet leaves at `the circus track`; slave removed with same cause; rival skipped, no remains; eulogy + career stay; dead champion refused with `… can no longer run. Nominate a successor before Round N.` (`:807,817`) | confirmed by `probe-rf3.ts`, `probe-pet.ts`, `probe-career.ts`; observed message "Pigritius can no longer run. Nominate a successor before Round 2." |
| 4 | Dose-collapse gets no eulogy at the dose but is swept at settlement with the hazard cause string (Wave 87, `:807`) | confirmed by `probe-dose.ts` (remains cause is the hazard string, location `the marble`) |
| 5 | Canonical route matching (case, optional trailing slash, query/fragment, absolute form, defensive duplicate slashes), 18 paid routes, 60/1 general, 12/0.2 LLM, `MAX_TRACKED_KEYS = 512`, `RATE_LIMIT_IDLE_MS = 600000`, idle-sweep then least-recently-seen eviction, existing key never evicts itself (`doctrine/ai-architecture-multi-llm-and-testing.md:25`, registry note) | confirmed by `probe-parity.ts` against the engine (see §5) |
| 6 | "No new save fields and no UI change" (Wave 87) | confirmed for t3–t5: `types.ts` diff peer-only, no `src/components/**` or `src/App.tsx` team edits; t4 is a documented no-op |
| 7 | Wave 87 "npm test 2430 tests pass / 0 fail" (DOCUMENTATION.md:36) | true snapshot at DOCS time (impl-docs.md:125,138); final combined tree is 2431/2431 because a peer eugenics test landed after 22:13 (impl-docs.md:139) — F2 |

Residual doc imprecision — see **F1**: "a fallen rival keeps its standing row and points" is only true of the row
and earlier-earned finishes.

## 5. Parity row and tests

- `http-admission-limits` (docParityRegistry.ts ~:199-210; test `docParityRegistry.test.ts:624-695`) now pins the
  deferred canonical/512 work: includes the canonicalisation/absolute-form/512/LRU doc phrases; asserts
  `MAX_TRACKED_KEYS === 512` (:638), `RATE_LIMIT_IDLE_MS === 10*60*1000` (:639), `GENERAL_LIMIT` 60/1, `LLM_LIMIT`
  12/0.2, `LLM_ROUTES.size === 18`; `canonicalRoutePath` on 9 spellings incl. `http://host/api/chat` (:647-655);
  `isLlmRoute` true for 9 paid spellings and false for 5 general ones; fake-clock bucket: 512 keys fill the map, a
  513th is admitted with size staying 512, lexicographic tie eviction, one request after the idle window leaves only
  the caller (:672-694). `MAX_TRACKED_KEYS`/`RATE_LIMIT_IDLE_MS` are imported from `./httpRateLimit` (:43-44).
  Independent engine probe (`/tmp/i4-verify/probe-parity.ts`, exit 0): 18 routes, 60/1, 12/0.2, 512, 600000,
  `isLlmRoute` true for `/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`, `/api//chat`, `/api/chat///`,
  `/api/chat#x`, `http://host/api/chat`, `https://host:8443/API/CHAT/?x=1#f`; false for `/api/docs`,
  `/api/llm-config`, `/api/chatty`, `/api`, `/`, `/api/%63hat`; the 512-cap + idle-sweep behaviour holds.
- New row `arena-iteration-4-fallen-and-training` (docParityRegistry.ts new entry; test `:696-726`) asserts source
  pins for the RF-1 loop/default cause/`recordRemains`, RF-3 sweep string/predicate, `normalizeArenaTraining`
  signature, `export const ARENA_TRAINING_LIMIT = 64;`, the `saveSystem` wrapper `(value, raw)`, the guide headings,
  the absence of the stale "that race only" sentence. `ARENA_TRAINING_LIMIT` is also imported and asserted `=== 64`
  in the training rows (:116, :7985, :8382).
- Moved pins: settlement chain at `:7029` (`withFallenRemoved` → `applyArenaWounds` → careers → rivals → Wall →
  diplomacy), `:7197` `applyArenaWounds(withFallenRemoved, outcome)`; `arena-training-yard`, `arena-fallen-wall`,
  `arena-roll-of-honour` notes updated.
- `docs.test.ts:365-395+` new test "Wave 87 records the Iteration 4 arena/save fixes above Wave 86": Wave 87 exists,
  Wave 86 still present, Wave 87 index < Wave 86 index, single bullet with no other `- **Wave ` between, names the
  required tokens and the guide paragraphs. `docs.test.ts` and `docParityRegistry.test.ts` both pass in the final
  suite (248-test targeted run exit 0).
- `DOCUMENTATION.md`: Wave 87 bullet at :36 directly above peer Wave 86 (:37, peer row untouched); arena band row
  (:155) and ai-architecture row (:179) extended; Wave 39 summary bullet (:98), Wave 37–40 narrative paragraphs
  (:242, :244, :246, :250) corrected. `doctrine/gameplay-complete-guide.md` :452/:454/:456 corrected. (Scope note for
  t9: the gameplay guide and the Wave 37–40 narrative paragraphs are outside the two guides named in the contract's
  D-items, though they are the arena's own historical statements and the corrections are truthful per probes 1–4.)

## 6. E2E attempt (criterion 5)

Command (exactly once): `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` →
log `/tmp/i4-verify-e2e.log`. Result: **environment/CDP-blocked; not a pass.** The run started ("[E2E] Launching
Lex-Atlantis: Imperium E2E Runner (tiers=1, swiftshader=true, build=false, tests=126)") and executed 7 of 126 tests:
**7 FAIL, 0 PASS**, each 46–62 s:

| Test | Failure |
|---|---|
| T1-F1-01 | `CDP WebSocket closed while waiting for Runtime.evaluate (#12)` |
| T1-F1-02 | `Expected document.body.dataset.state === "playing" (after 8000ms) [lastErr: CDP call timed out after 15000ms: Runtime.evaluate]` |
| T1-F1-03 | same as T1-F1-02 |
| T1-F1-04 | `Test "T1-F1-04 Gladiator Games renders animated Murmillo, Retiarius, and Arena Lion in CombatArena3D" timed out after 35000ms` |
| T1-F1-05 | `CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#42)` |
| T1-F2-01 | `CDP WebSocket closed while waiting for Input.dispatchMouseEvent (#29)` |
| T1-F2-02 | `Expected UI buttons mounted (after 5000ms) [lastErr: CDP WebSocket closed while waiting for Runtime.evaluate (#10)]` |

The background job was then reported finished with **status killed, signal SIGTERM** (not issued by me; no
`E2E_EXIT` line was written). No leftover `run-e2e`/Chrome processes remain; `/Applications/Google Chrome.app` is
present. The page never reached `document.body.dataset.state === "playing"` within the harness's CDP budget, so the
failures are transport/boot timeouts in the headless environment (the tree is under concurrent heavy builds/tests),
not an assertion about Iteration 4 behaviour. **No E2E pass is claimed**; the UI was not exercised in a browser by
this task (the accepted findings carry no UI obligation, t4 is a recorded no-op).

## 7. Tree audit (criterion 6)

- **No commits.** HEAD is `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` before and after all work; reflog top is the same
  commit (20:51:11); status count 95 before and after the final gates.
- **Team-attributable paths (t3–t5, plus the t1/t2/t6 logs):**
  - Modified: `src/game/arenaTraining.ts` (48 lines changed), `src/game/raceEngine.ts` (18), `src/game/strategyEngine.ts`
    (104), `src/game/saveSystem.ts` (32), `src/game/arenaTraining.test.ts` (+106/−27), `src/game/raceEngine.test.ts`
    (+182), `src/game/docParityRegistry.ts` (28), `src/game/docParityRegistry.test.ts` (+147/−4),
    `src/game/docs.test.ts` (+40), `DOCUMENTATION.md` (18), `doctrine/arena-breeding-gambling.md` (14),
    `doctrine/ai-architecture-multi-llm-and-testing.md` (2), `doctrine/gameplay-complete-guide.md` (8).
  - New: `src/game/arenaRetinueDeath.test.ts` (252 lines, 21:43); `docs/reviews/improvement-sprint-4/` with
    `01-rf-revalidation.md` (42,688 B), `02-iteration-contracts.md` (56,623 B), `03-systems.md` = `impl-systems.md`
    (29,233 B, byte-identical), `04-ui.md` = `impl-ui.md` (15,248 B, identical), `05-docs.md` = `impl-docs.md`
    (23,283 B, identical), and this `07-verification-report.md`. `docs/reviews/` was untracked before.
  - No team file under `src/components/**`, `src/App.tsx`, `server.ts`, or dependency manifests. No team scratch in
    the repo: every probe and log I wrote lives under `/tmp/i4-verify/`.
- **Peer-stream paths (not t3–t5; same shared tree):** `README.md`, `doctrine/civic-art-direction.md`,
  `doctrine/civic-life-and-quarter.md`, `docs/gamedev-team/{LEARNINGS,README}.md`, 10 modified `docs/screenshots/*.png`,
  `src/App.tsx`, 10 `src/components/*.tsx` (CivicRolePanel, CodexView, CombatArena3D, CouncilView, DomusCeremony3D,
  EugenicsExperiment3D, ImperiumWorld3DView, MadchenOperationsPanel, OfficePracticesPanel, PolityView),
  `src/game/{arenaFinisher.test,civicRoleEngine(.test),combatEngine(.test),demoWalkthrough,domusCeremonyWiring.test,
  eugenicsEngine,eugenicsCinematic.test,heirModels.test,lifeSimEngine,madchenEngine(.test),madchenOperations(.test),
  officePractices,progressionGuide,spectacleInterventions(.test),spectatorGender.test,types}.ts` and the four
  `tests/e2e/{arena-humiliation,cdp-client,domus-ceremonies,eugenics-cinematic}.mjs`; untracked peer files:
  `.e2e-madchen-rites-handoff.json`, `docs/gamedev-team/wave-87/`, 6 `docs/screenshots/*-live.png`,
  `docs/visuals/eugenics_shroud_preview.png`, `dsh-image-gen/image-fdb3d816.jpg`, `public/models/eugenics_shroud.glb`,
  `public/textures/eugenics_oxblood_shroud.jpg`, `scripts/blender/eugenics_shroud.{blend,py}`,
  `scripts/blender/textures/char_eugenics_shroud_oxblood_512.jpg`, `src/game/{arenaVerdictCamera(.test),
  chanceryVeil(.test),characterTraits.test,madchenBloodRites(.test),strainPhenotype,wardReadback.test,
  wave40StrainPhenotype.test}.ts`, `tests/e2e/{_debug_shroud.mjs,chancery-veil.mjs,madchen-blood-rites.mjs}`; plus
  ignored `src/.DS_Store`, `docs/.DS_Store`. Attribution basis: topics are civic/madchen/eugenics/chancery work,
  impl-docs.md:4 records peers already edited these files, and the files newer than the DOCS log are all peer
  eugenics/screenshot/wave-87 files.
- **Pre-existing work intact:** `saveSystem.ts` still contains the peer `chanceryVeils` normalizer;
  `strategyEngine.ts` still contains the peer `bloodRites`/`spectacleVerdict` hunks; `types.ts` peer fields present;
  the whole suite including peer tests (madchen, chancery, eugenics) is green.
- **No new dependencies:** `git diff HEAD --stat -- package.json package-lock.json bun.lock` is empty; no `node_modules`
  changes by the team. `npm run build` wrote `dist/` (ignored build output, as the gate requires).
- **Scratch:** none from t3–t5 (F4 notes two peer artifacts).

## 8. Findings (non-blocking)

| ID | Severity | File:line | Problem | Suggested action |
|---|---|---|---|---|
| F1 | LOW (docs precision) | `doctrine/arena-breeding-gambling.md:807`, `DOCUMENTATION.md:250` | "a fallen rival keeps its standing row **and points**" — `raceEngine.ts:1777-1782` `placeOf` returns `0` for `alive === false` and `:1803` writes `row.finishes[round-1] = place`, so a hazard-killed rival keeps its row and earlier-earned finishes but earns **0 points in the round it dies** (probe: The Patrician's Tears, dead in round 1, `finishes:[0,0,0]`; row present). Pre-existing scoring, not touched by RF-3. | Rephrase to "keeps its standing row and any earlier points; earns none in the round it dies." |
| F2 | INFO | `DOCUMENTATION.md:36`; `impl-docs.md:125,139` | Wave 87 says "npm test 2430 tests pass"; the final combined tree is 2431/2431 because a peer eugenics test landed after DOCS's 22:13 run. True snapshot at its time. | None required; integrator may refresh the number or leave as a timestamped snapshot. |
| F3 | LOW (tidiness) | `docs/reviews/improvement-sprint-4/{03-systems,04-ui,05-docs}.md` | Three byte-identical copies of `impl-*.md` (~67 KB duplicated); 8 log files for 5 tasks. | Integrator may keep or drop the copies (contract naming is ambiguous). |
| F4 | INFO (tree) | `.e2e-madchen-rites-handoff.json`, `tests/e2e/_debug_shroud.mjs` | Two peer-stream scratch artifacts are untracked in the repo (plus ignored `.DS_Store`). They are **not** t3–t5's; team produced no repo scratch. | Integrator/peer owner cleans up before any commit. |
| F5 | INFO (environment) | E2E log `/tmp/i4-verify-e2e.log` | Tier-1 E2E environment-blocked: 7/126 executed, 7 FAIL 0 PASS on CDP timeouts/closures; job SIGTERM; no `E2E_EXIT`. No pass claimed. | Not a product defect signal; rerun E2E on a quiet machine/CI before release. |

## 9. Residual risks and what could not be verified

- **E2E / real browser UI** — not verified (F5). Only unit/integration tests and probes cover the behaviour; the UI
  is unchanged by contract (t4 no-op), but no browser pass exists for this tree from this task.
- **Live LLM endpoints** — not called (out of scope).
- **Historical red/green moments** of t3/t4/t5 — not re-run at their original times; I re-proved red on a throwaway
  copy with only the team's hunks reversed (14/14 fail) and green on the final tree (14/14 pass, full suite 2431).
  t3's intermediate full run (2428/2424/4, DOCS-owned pins) and t5's 2430/0 are consistent with my observations.
- **Peer-stream work** in the same tree (civic trust dividend, madchen rites, chancery veil, eugenics shroud, etc.) —
  not independently verified here beyond the full suite and the presence of its code; it is outside Iteration 4's
  accepted scope and attributed to peers.
- **Roster-aware pruning on save** drops training markers of fighters who died in the same cycle before the save
  (observed 67 → 64). This is the documented roster rule; it means a dead fighter's paid session is forgotten on
  reload — no live fighter loses a marker.
- **Dose-collapse cause label** — the remains ledger records `killed by a hazard at the Ludi Cursus` and location
  `the marble` for an overdose collapse; documented in the guide and Wave 87. No separate cause was introduced.
- **Dead rival scoring** — as F1: the row survives but the round's slot is 0 (pre-existing rule, untouched).
- **Wave 87 test count** is a point-in-time snapshot (F2); the live count may move with peer streams.

## 10. Reproduction

```
cd <repo>   # HEAD ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b
npm run lint; npm test; npm run build
./node_modules/.bin/tsx /tmp/i4-verify/probe-rf1.ts          # RF-1 (also probe-rf1-docs.ts)
./node_modules/.bin/tsx /tmp/i4-verify/probe-rf2.ts          # RF-2
./node_modules/.bin/tsx /tmp/i4-verify/probe-rf3.ts          # RF-3 (+ probe-pet.ts, probe-career.ts, probe-dose.ts)
./node_modules/.bin/tsx /tmp/i4-verify/probe-save.ts         # save round-trip + legacy
./node_modules/.bin/tsx /tmp/i4-verify/probe-parity.ts       # canonical route + 512 constants
# red proof: cd /tmp/i4-verify/prefix2 && ./node_modules/.bin/tsx --test --test-name-pattern "RF-" src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts
# E2E attempt log: /tmp/i4-verify-e2e.log
```

*Report written by `verifier` for t6; product code, docs and team state were not modified by this task.*
