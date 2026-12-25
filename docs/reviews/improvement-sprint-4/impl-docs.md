# Iteration 4 — DOCS (t5): the Codex catches up with the sand

Owner: docs-engineer (t5, attempt `85e716e5-d303-4813-b5a7-d87c27a88635`).
Baseline: working tree on `ba28d8e` (shared, dirty — peers' edits to `strategyEngine.ts`, `raceEngine.ts`, `arenaTraining.ts`, `saveSystem.ts`, `docParityRegistry.ts/.test.ts`, `DOCUMENTATION.md`, `doctrine/gameplay-complete-guide.md` and the UI were already present; none reverted, no commit, no reset).
Inputs read: `docs/reviews/improvement-sprint-4/02-iteration-contracts.md` (§3 UI no-op, D1–D6), `impl-systems.md`, `impl-ui.md`, the code they describe (`strategyEngine.ts`, `raceEngine.ts`, `arenaTraining.ts`, `saveSystem.ts`, `httpRateLimit.ts`), and the guide text they change.

Scope of this log: mapping **item → guides → parity rows → docs.test evidence → unresolved mismatch**, plus the Wave numbering collision recorded by the captain.

Files changed by t5 (7 docs + this log pair):
- `DOCUMENTATION.md`
- `doctrine/arena-breeding-gambling.md`
- `doctrine/gameplay-complete-guide.md`
- `doctrine/ai-architecture-multi-llm-and-testing.md`
- `src/game/docParityRegistry.ts`
- `src/game/docParityRegistry.test.ts`
- `src/game/docs.test.ts`
- `docs/reviews/improvement-sprint-4/impl-docs.md` and its byte-identical contract-name copy `docs/reviews/improvement-sprint-4/05-docs.md`

No product code (`src/game/*.ts` other than the two parity files and `docs.test.ts`), no `src/components/**`, no `docs/plans/living-arena/**`, no peer logs, no commits/resets.

---

## 1. Accepted findings — where each is documented, once

All three accepted findings are P1, no new save field, no UI obligation (§3 of the contract → t4 logged a documented no-op). Their canonical home is `doctrine/arena-breeding-gambling.md` §III; the other guides state the mechanic once in their Wave summary bullet and link back, never re-derive a formula.

### RF-1 — a fallen house fighter leaves the roster on every arena card (dead retinue no longer stays active)

**Code truth re-read:** `src/game/strategyEngine.ts` — `applyArenaOutcomePost` starts `let withFallenRemoved: CampaignState = settled;` and loops `outcome.arenaFighters`; for every report with `survived === false` and a string `fighterKey` it calls `withFallenRemoved = removeFallenHouseFighter(withFallenRemoved, report.fighterKey);`. `const withWounds = applyArenaWounds(withFallenRemoved, outcome);` then the existing careers → rivals → Wall → diplomacy chain. Exported `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` returns the same reference for an invalid/colon-less key, an absent beast/hybrid/slave/heir/spouse, a spouse that is not `dynasty.spouseAgentId`, and any non-house key (`ally:*`, `foe:*`). A removed beast/hybrid filters `pets`, clears `activePetId` if equal, and queues one remains record `{ name, kind: 'other', cause }` (location default `the marble`); slave/child/spouse go through `consumeSentient` with kinds `slave` / `heir` / `spouse` and the same cause; a slave clears `activeSlaveId` if equal, a spouse clears the agent and `spouseState` (and swarms/courtship/accusations). Spectator cards already removed their victims in `applyCombatOutcomeBase`; the helper is idempotent, so a repeat settlement queues no second body.

**Canonical guide** — `doctrine/arena-breeding-gambling.md`:
- New paragraph after the existing `**Release on fall.**` paragraph: `**Fallen means off the roster (Iteration 4).**` — names the helper and its default cause, the call site (`applyArenaOutcomePost`, before `applyArenaWounds`), what leaves for beast/hybrid/slave/heir/spouse, what remains (career and Wall of Names), the same-reference no-ops (already removed, unknown, ally/foe), and the surfaces that stop offering the fighter (Training Yard, Roll-Call, `listRaceEntrants`).

**Summary rows updated (link back, no formula):**
- `DOCUMENTATION.md` Wave 87 bullet (RF-1 sentence) and Wave 38 narrative paragraph (appended sentence: `applyArenaOutcomePost` → `removeFallenHouseFighter` before `applyArenaWounds`).
- `doctrine/gameplay-complete-guide.md` Wave 38 bullet (one appended sentence with the call site, kinds, and that careers/Wall stay).

**Parity rows:**
- New row `arena-iteration-4-fallen-and-training` (`doc: doctrine/arena-breeding-gambling.md`) includes `**Fallen means off the roster (Iteration 4).**` and the signature literal `` `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` ``; `ENGINE_CHECKS['arena-iteration-4-fallen-and-training']` regex-pins the `strategyEngine.ts` loop and the exported helper's default cause.
- `arena-fallen-wall` note appended a one-line RF-1 pointer; its includes are unchanged.
- Moved source pin in `docParityRegistry.test.ts`, `arena-diplomacy-impressions` case: the settlement chain now starts `let withFallenRemoved: CampaignState = settled; … removeFallenHouseFighter(withFallenRemoved, report.fighterKey); … const withWounds = applyArenaWounds(withFallenRemoved, outcome); const withCareers = … const withRivals = … const withFallen = …` (the old pin started at `applyArenaWounds(settled, outcome)` and would have contradicted the new chain).

### RF-2 — the 64-key Training Yard cap cannot double-charge

**Code truth re-read:** `src/game/arenaTraining.ts` — `ARENA_TRAINING_XP = 40`, `ARENA_TRAINING_LIMIT = 64`, `ARENA_TRAINING_PER_CYCLE = 1`, `normalizeArenaTraining(value: unknown, campaign?: CampaignState)`: with no campaign it validates non-negative integer cycles and stops at `ARENA_TRAINING_LIMIT` entries (the legacy 64 cap); with a campaign it computes the offered-key set (`trainingCandidateKeys`: active **tamed** beast, existing consort in `autonomousAgents`, every heir, every living slave with `health > 0`) and keeps every offered marker with no length cap while dropping orphan keys. `trainArenaFighter` rejects unknown/already-trained/short-purse with the same state reference and then writes `training = { ...normalizeArenaTraining(campaign.arenaTraining, campaign), [fighterKey]: campaign.cycle }` — the old oldest-cycle eviction block is gone. `saveSystem.ts` line ~1145: `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw)`.

**Canonical guide** — `doctrine/arena-breeding-gambling.md` Training Yard section:
- `**No one is evicted for room (Iteration 4).**` paragraph: `trainArenaFighter` writes next to every current-roster marker; at a roster above 64 no paid marker is dropped and no fighter can be trained twice; `normalizeArenaTraining(value, campaign)` is roster-aware and uncapped and drops orphans; a bare `normalizeArenaTraining(value)` keeps the legacy validate-then-cap at `ARENA_TRAINING_LIMIT` (`64`).
- `**Save:**` bullet rewritten: optional `campaign.arenaTraining?: Record<string, number>`, non-negative integers, roster-aware/uncapped with the campaign (bare call keeps the 64-entry cap), `saveSystem`'s normalizer forwards the raw campaign, old saves read as never trained and orphan markers drop on load, no new save field.
- `**Save hygiene.**` — the superseded `trainArenaFighter … evicts the entry with the oldest cycle` sentence was replaced: the bare call caps at 64, `normalizeArenaTraining(value, campaign)` is roster-aware and uncapped, `normalizeArenaCareers` / `normalizeArenaRivals` / `normalizeArenaWounds` / `normalizeArenaFallen` validate before capping at `64 / 64 / 64 / 24`, and `trainArenaFighter` no longer evicts any marker. The `arenaWeaponLoadouts` 64-entry rule and the tamed-beast sentence are unchanged.

**Summary rows updated:**
- `DOCUMENTATION.md` Wave 87 bullet (RF-2 sentence), Wave 37 narrative paragraph (now says roster-aware/uncapped with the campaign, bare call still 64), the older Wave 39 Roll-Call summary bullet (stale five-normalizer + oldest-cycle eviction sentence replaced by four normalizers `64 / 64 / 64 / 24` + roster-aware training + no-eviction `trainArenaFighter`), and the Band III directory row for `doctrine/arena-breeding-gambling.md`.
- `doctrine/gameplay-complete-guide.md` Wave 37 bullet (replaces `normalizeArenaTraining cleans the optional save map`) and Wave 39 bullet (same stale sentence replaced).

**Parity rows:**
- `arena-training-yard` includes/note updated: the note now records roster-aware uncapped with campaign, bare 64 cap, `saveSystem` forwarding `(value, raw)`, no eviction, no new save field.
- `arena-roll-of-honour` note (:2569) — its stale `normalizeArenaTraining/Careers/Rivals/Wounds/Fallen … 64/64/64/64/24; trainArenaFighter at the 64-key cap evicts the oldest cycle` claim replaced by the correct normalizer list + roster-aware training + RF-1 removal.
- New row `arena-iteration-4-fallen-and-training` includes `` `normalizeArenaTraining(value, campaign)` `` and `` `ARENA_TRAINING_LIMIT` (`64`) ``; its `ENGINE_CHECKS` pins the `normalizeArenaTraining(value: unknown, campaign?: CampaignState)` signature, `ARENA_TRAINING_LIMIT = 64`, the `saveSystem` `(value, raw)` wrapper, and asserts the old `hazard maulings … that race only` sentence is absent.
- Moved source pin: the `saveSystem` regex in `arena-training-yard` is now `/arenaTraining: \(value, raw\) => normalizeArenaTraining\(value, raw\)/`.
- New deterministic assertions in the `arena-training-yard` check (after the existing bare-call `normalizeArenaTraining` case, which is kept): a 70-slave roster with 70 prior-cycle markers + two orphan keys (`slave:gone`, `beast:not_owned`) normalizes with the campaign to exactly the 70 living markers (first and last survive), bare call still returns 64; `trainArenaFighter(largeRoster, 'slave:slave_bulk_69')` at cycle 5 succeeds, leaves 70 markers, keeps `slave_bulk_0` at its old cycle, writes the fresh `5` for the 70th, charges one session; the repeated call for that 70th is refused with the same state reference.

### RF-3 — Ludi Cursus hazard deaths leave the roster

**Code truth re-read:** `src/game/raceEngine.ts` — `resolveRace` computes `hazardDeaths = entrants.filter((e) => e.alive === false && !existingEulogies.some((line) => line.startsWith(e.name + ',')))`, then `let settledRoster = campaign; for (const hazardDead of hazardDeaths) { settledRoster = removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus'); }` and spreads `...settledRoster` first in the returned state before the race ledger fields. `removeRacerEntity` skips `rival:*` (returns the same reference), removes beast/hybrid from `pets` (clears `activePetId`, records remains kind `other`, location `the circus track`, with the given cause) and routes slave/child/spouse through `consumeSentient` with that cause. Eulogies are still built from `hazardDeaths`; the fatal race still counts in `raceCareers`; `RIVALS` keep their standing rows and points; the dead house champion leaves `listRaceEntrants` so `startRace` refuses the next round until `nominateCursusChampion` names a living successor.

**Canonical guide** — `doctrine/arena-breeding-gambling.md` Ludi Cursus section:
- New paragraph `**Hazard deaths leave the roster (Iteration 4).**` replacing the old sentence that said maulings and overdose collapses "remove a racer from that race only": the sweep predicate (entrant `alive === false` with no already-recorded eulogy), the exact cause string `'killed by a hazard at the Ludi Cursus'`, what leaves for house beast (`pets`, active id, remains kind `other` at `the circus track`), slave/heir/spouse (`consumeSentient`), the rival exception (no remains, standing row + points kept), the eulogy and fatal career entry, the `startRace` refusal, the unchanged **Decapitate** / **Familicide** causes and eulogy exclusion, and the boundary sentence: a dose-collapse swept at settlement receives the same hazard cause string as a mauling — the remains ledger does not distinguish them.
- Championship entry paragraph: appended the dead-champion-as-successor rule (`startRace` refusal, `nominateCursusChampion` refusal while the champion can still run with the literal `{name} can still run. The house does not change horses mid-Cursus.`), the new row `[0,0,0]` / existing row keeps its points, the fallen ex-champion's row and points stay, and the dead rival's standing row and points stay.

**Summary rows updated:**
- `DOCUMENTATION.md` Wave 87 bullet (RF-3 sentence), Wave 40 Cursus narrative paragraph (appended the sweep sentence), Band III directory row for `doctrine/arena-breeding-gambling.md` and the row for `doctrine/ai-architecture-multi-llm-and-testing.md`.
- `doctrine/gameplay-complete-guide.md` Wave 38 bullet (appended one sentence on `resolveRace` → `removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus')`, rivals skipped and keeping points).

**Parity rows:**
- New row `arena-iteration-4-fallen-and-training` includes `**Hazard deaths leave the roster (Iteration 4).**` and `` `removeRacerEntity(settledRoster, entrant, 'killed by a hazard at the Ludi Cursus')` ``; its `ENGINE_CHECKS` pins the `raceEngine.ts` call and sweep predicate.
- Moved source pin in `docParityRegistry.test.ts`, `arena-wounds-sand-remembers` case: `/applyArenaWounds\(settled, outcome\)/` → `/applyArenaWounds\(withFallenRemoved, outcome\)/` (the spectator-path wound ordering now runs on the pruned campaign).

---

## 2. Deferred Iteration 3 parity hand-off — canonical route matching + the 512 hard cap (CLOSED)

The hand-off arrived via contract D4; `docs/reviews/improvement-sprint-3/impl-docs.md` is not present in this workspace (only `improvement-sprint-4/` exists), so the contract text was the source of truth for the deferred item.

**Guide fixed** — `doctrine/ai-architecture-multi-llm-and-testing.md` §Loopback Admission & Registry Lock:
- Added the absolute-form clause: an absolute-form request target (`http://host/api/chat`) has its scheme and authority stripped too.
- Fixed the V-1 over-broad wording "any unknown path": now only `/api/*` paths that do **not** canonicalise to one of the 18 paid routes stay general; a malformed spelling that canonicalises to a paid route (e.g. `/api//chat`, `/api/chat///`) is charged the LLM tier as defence in depth even though Express answers it `404` — "the limiter classifies and charges the canonicalised path; it does not route the request." Existing pinned literals for the canonicalisation sentence, the trailing-slash/query/fragment words and the 512 hard cap are untouched.
- The engine export `MAX_TRACKED_KEYS = 512` is already documented as "hard-capped at **512** tracked addresses" — the row now pins that literal.

**Parity row extended** — `http-admission-limits` (already owner `src/game/httpRateLimit.ts`): added includes for `canonicalises the path before the exact lookup`, `case-insensitive, with an optional trailing slash and any query or fragment stripped`, `an absolute-form request target (\`http://host/api/chat\`) has its scheme and authority stripped too`, `hard-capped at **512** tracked addresses`, `least-recently-seen address (ties broken by lexicographic key order) is evicted`; the note now records the refill rates (60/min burst 60 refill 1/s; 12/min burst 12 refill 0.2/s across 18 paid routes), the canonicalisation helper pair, the 512 cap, the 10-minute idle sweep and the defensive duplicate-slash case.

**Test extended** — `docParityRegistry.test.ts` `'http-admission-limits'`:
- Against `httpRateLimit.ts` constants: `MAX_TRACKED_KEYS === 512`, `RATE_LIMIT_IDLE_MS === 600000`; existing `GENERAL_LIMIT` (60, 1), `LLM_LIMIT` (12, 0.2), `LLM_ROUTES.has('/api/swarm-deliberate')`, `LLM_ROUTES.size === 18` kept.
- Canonical route matching (`canonicalRoutePath`): case-flip, trailing slash, query, fragment, duplicate slashes, trailing triple slash, absolute form `http://host/api/chat`, `https://host:8443/API/CHAT/?x=1#f` all resolve to `/api/chat`; `isLlmRoute` true for `/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`, `/api//chat`, `/api/chat///`, `/api/chat#x`, `http://host/api/chat`, `https://host:8443/API/CHAT/?x=1#f`; false for `/api/docs`, `/api/llm-config`, `/api/chatty`, `/api`, `/`.
- 512 cap against a fake clock and `createTokenBucket`: 512 distinct keys fill the map; touching `k000` at t=1 makes it newer; a 513th key `zzz` at t=3 is admitted, size stays 512, and the least-recently-seen `k001` (same-timestamp ties break lexicographically) is the one evicted, while `k000` survives; once the clock passes `RATE_LIMIT_IDLE_MS`, a new request sweeps idle entries and the size collapses to 1.
- Note recorded: the limiter is fed the request URL path, not `METHOD URL`; a `POST http://…` string is not an accepted spelling and is not asserted. Absolute-form targets (without a method prefix) are pinned.

**V-1/D-2 status:** fixed in the guide (see above), pinned by the new includes and the negative wording "does not route the request".

---

## 3. Wave numbering collision and its resolution

- `DOCUMENTATION.md` already carried a peer stream's `- **Wave 86 — Wave 39: trust pays a neighbourly dividend …**` bullet when t5 started, and peer edits continued while this task ran. Rather than renumber the peer or overwrite it, the Iteration 4 bullet was inserted **directly above Wave 86** and the captain confirmed: number it **Wave 87** and pin it in `docs.test.ts`.
- Pinned by a new `docs.test.ts` test `Wave 87 records the Iteration 4 arena/save fixes above Wave 86`: the Wave 87 bullet exists, sits immediately above `- **Wave 86 — Wave 39:`, is a single bullet (no other `- **Wave ` between them), and names `doctrine/arena-breeding-gambling.md`, `removeFallenHouseFighter`, `killed by a hazard at the Ludi Cursus`, `normalizeArenaTraining(value, campaign)`, `ARENA_TRAINING_LIMIT` and `http-admission-limits`; the guide carries the three `(Iteration 4)` headings; the superseded eviction/hazard sentences are gone from the master and the guide.
- Observation: the peer product stream also has an untracked `docs/gamedev-team/wave-87/` folder (seat review numbering, listed as wave 87 in `docs/gamedev-team/README.md`). That is a separate stream's numbering; it is untouched here and does not appear in `DOCUMENTATION.md`. No further Wave 87 exists in `DOCUMENTATION.md`.

---

## 4. Contradictions fixed (not invented)

1. **Training eviction at the cap** was still stated in four places after the RF-2 fix: `doctrine/arena-breeding-gambling.md` (Training Yard Save bullet + Save hygiene), `DOCUMENTATION.md` Wave 39 summary bullet, `doctrine/gameplay-complete-guide.md` Wave 39 bullet, plus the two registry notes (`arena-training-yard`, `arena-roll-of-honour`). All now state the roster-aware/uncapped-with-campaign rule, the bare-call 64 cap, and the no-eviction write.
2. **Hazard deaths "remove a racer from that race only"** in the Ludi Cursus paragraph contradicted RF-3; replaced by the new heading paragraph.
3. **"five arena normalizers … 64/64/64/64/24"** counted training among the fixed caps; split into the four capped normalizers (`64 / 64 / 64 / 24`) plus roster-aware training.
4. **Diplomacy chain pin** `applyArenaWounds(settled, outcome)` contradicted the new pre-wound removal; the pin now reads the `withFallenRemoved` chain. Same for the wound-path check.
5. **`saveSystem` training wrapper pin** `(value) => normalizeArenaTraining(value)` contradicted the new raw-campaign pass-through; now `(value, raw) => normalizeArenaTraining(value, raw)`.

---

## 5. docs.test + parity test evidence (final, after all edits)

- `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → **180 tests, 180 pass, 0 fail** (exit 0). Split: `docs.test.ts` 16/16 (including the new Wave 87 test), `docParityRegistry.test.ts` 164/164.
- Top-level docs rules re-verified green by that run: every `docs/*.md` listed in `DOCUMENTATION.md`, every master ref resolves, exactly one H1 per doc, internal links, artwork paths + the artwork gallery asset set, no retired names / boilerplate, S2.10 phrasing, mermaid rules, no `$$` / `\text{`.
- `npm run lint` → exit 0 (`tsc --noEmit`).
- `npm test` → **2430 tests, 2430 pass, 0 fail** (exit 0; 25.5 s). No pinned table was reflowed: edits were paragraph insertions/replacements; the hazard table and other tables are untouched.

## 6. Unresolved mismatch (recorded, docs made truthful; no product edit)

- **Dose-collapse is swept with the hazard cause string.** `doseRacer` sets `alive: false` on collapse without writing a eulogy, so `resolveRace`'s `hazardDeaths` predicate (`alive === false && no eulogy for that name`) matches; the collapsed racer leaves the roster through `removeRacerEntity(..., 'killed by a hazard at the Ludi Cursus')` and its Libitinarius remains record carries that cause even though the death was an overdose, not a mauling. Verified by a throw-away probe (`/tmp/i4docs/probe2.ts`) against the working tree: the overdosed slave `Tardus` is removed from `slaves`, `activeSlaveId` is nulled, the remains kind is `slave` with that cause, and the eulogy is written. This is a product-side cause/naming nuance inside the accepted RF-3 sweep (the behaviour — dead leave the roster — is correct); the guide now states the boundary explicitly rather than claiming a distinction the ledger does not make. Flagged for the review/verification stage, not fixed here (out of scope: `raceEngine.ts`).
- **Rival hazard deaths** still leave only the race (no remains, standing row and points unchanged) because `removeRacerEntity` returns the same reference for `rival:*`; documented in the guide and pinned only at the doc level. This is unchanged behaviour, not a contradiction.
- **`docs/reviews/improvement-sprint-3/impl-docs.md` absent** — the deferred canonical/512 hand-off was taken from the Iteration 4 contract (D4) instead; closed as described in §2.

---

## 7. Postscript — verification on the moving shared tree

- Final t5 state, scoped checks (22:17): `npm run lint` exit 0; `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → 180/180 pass, exit 0 (docs.test 16/16, parity 164/164).
- `npm test` on the completed docs state (22:12–22:13): **2430 tests / 2430 pass / 0 fail**, exit 0.
- Concurrent peer stream then added the eugenics-shroud wave (untracked `scripts/blender/eugenics_shroud.py`, `public/models/eugenics_shroud.glb`, `public/textures/eugenics_oxblood_shroud.jpg`; modified `src/game/eugenicsCinematic.test.ts` at 22:14:54, `eugenicsEngine.ts`, `tests/e2e/eugenics-cinematic.mjs`). A repeat full run at 22:15 and an isolated rerun at 22:17 gave **2431 tests / 2430 pass / 1 fail**: `src/game/eugenicsCinematic.test.ts:103` "the fallen beat drapes the Blender-built oxblood shroud GLB over the slab, with a flat fallback" — `AssertionError: the GUI generator never resets the factory startup` (`true !== false`, at test line 122; the untracked generator `scripts/blender/eugenics_shroud.py` contains `read_factory_settings`). That file, script and test are **outside t5's scope and were not touched by t5**; the failure was a transient peer-stream red test. Re-run after the peer stream settled (22:18): `npm run lint` exit 0; `npm test` → **2431 tests / 2431 pass / 0 fail**, exit 0 (23.3 s); `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → 180/180, exit 0. Final tree is fully green.
