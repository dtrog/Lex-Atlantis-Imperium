# Iteration 4 — Review round 1 (DOCS): t5 documents RF-1/RF-2/RF-3 and closes the canonical/512 parity row — one new false sentence needs a fix

- **Reviewer:** `reviewer` (t9, attempt `e0f6926c-4c53-4955-99bf-b70400ec97a0`), independent of t5.
- **Reviewed task:** t5 — Implementation (DOCS): Iteration 4 findings + deferred canonical/512 parity row
  (author `docs-engineer`; `impl-docs.md` = `05-docs.md`, byte-identical logs).
- **Date / tree:** 2026-12-23 22:36–22:44 CET, HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (unchanged;
  no commit). Shared working tree with peer streams active (102 status entries during the review; a peer
  **Wave 88** eugenics-shroud bullet sits above t5's Wave 87 in `DOCUMENTATION.md` — that is peer work, not
  t5's, and did not disturb Wave 87's position above Wave 86). Read-only on product code: the only file
  written by this review is this report (plus scratch probes under `/tmp/i4-docs-review/`).
- **Read:** `01-rf-revalidation.md`, `02-iteration-contracts.md` (§4 DOCS obligations D1–D6, §5 ownership),
  `impl-docs.md` (= `05-docs.md`), `impl-systems.md`, `07-verification-report.md`; working-tree diff of
  `DOCUMENTATION.md`, `doctrine/arena-breeding-gambling.md`, `doctrine/gameplay-complete-guide.md`,
  `doctrine/ai-architecture-multi-llm-and-testing.md`, `src/game/docParityRegistry.ts`,
  `src/game/docParityRegistry.test.ts`, `src/game/docs.test.ts`; and the implementing code in
  `src/game/arenaTraining.ts`, `src/game/saveSystem.ts`, `src/game/arenaHonour.ts`, `src/game/arenaFoes.ts`,
  `src/game/arenaWounds.ts`, `src/game/arenaFallen.ts`, `src/game/arenaGear.ts`, `src/game/strategyEngine.ts`,
  `src/game/raceEngine.ts`, `src/game/httpRateLimit.ts`, `src/game/beastLabEngine.ts`,
  `src/game/undertakerEngine.ts`, `src/game/types.ts`.

## Verdict: **needs_revision** — the documentation and the parity closure are substantially correct, but one
sentence **added by t5** states the opposite of what the engine does, and three further wording/test-precision
items should be fixed in the same small pass

| ID | Severity | Where | Problem in one line |
|---|---|---|---|
| DOC-R1-1 | medium | `doctrine/arena-breeding-gambling.md:818` | New parenthetical says a nominee already on the Cursus board "keeps its row and points"; the engine resets its `finishes` to `[0, 0, 0]` — the earlier points are forfeited |
| DOC-R1-2 | low | `doctrine/arena-breeding-gambling.md:806` | Two Decapitate cause strings are attributed to "Decapitate and Familicide"; Familicide actually writes a third, different string |
| DOC-R1-3 | low (carried: 07 F1) | `doctrine/arena-breeding-gambling.md:808`, `DOCUMENTATION.md:253`, `doctrine/gameplay-complete-guide.md:454` | Dead rival wording ("keeps its … points" / "keep their points") omits that it scores 0 in the round it dies |
| DOC-R1-4 | low (test strength) | `src/game/docParityRegistry.test.ts:688-698` | The 512-cap fake-clock block comments name the eviction victim (`k001`) but only `size()` is asserted; a wrong-victim regression would still pass |

Everything else checked passes: 180/180 docs + parity tests, ≥ 15 numeric/behavioural claims independently
re-derived (four of them by running the engines), the new parity row asserts real engine constants, the
V-1 wording is fixed, no pinned table was reflowed, each mechanic has one canonical owner, the archival voice
holds, and t5's diff is confined to docs/parity.

## 1. What the contract obliges (DOCS)

`02-iteration-contracts.md` §4 D1–D6: each of RF-1, RF-2, RF-3 recorded once in the living guide
(`doctrine/arena-breeding-gambling.md`), with the dose-collapse boundary and the Championship successor rule
(D1); the deferred parity row closed for canonical route matching + the 512 cap with the literal phrases the
registry pins (D2); moved source pins (`docParityRegistry.test.ts` settlement chain, the `(value, raw)` save
wrapper, registry notes) (D3); `docs.test.ts` Wave check and `DOCUMENTATION.md` Wave bullet + Band III /
architecture rows (D4/D5); V-1 wording fix of the over-broad "any unknown path" clause (D6). Scope: docs,
parity registry and its tests only; no product code, no `docs/plans/living-arena` edits, no peer logs, no
commit.

## 2. Gates re-run by this review

| Command | Result |
|---|---|
| `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **180 tests / 180 pass / 0 fail, exit 0** (includes the new `Wave 87 records the Iteration 4 arena/save fixes above Wave 86`) |
| `./node_modules/.bin/tsx /tmp/i4-docs-review/probe.mts` (my probe, 19 assertions on the engine, not on test strings) | **exit 0, 19/19** |
| `./node_modules/.bin/tsx /tmp/i4-docs-review/probe2.mts` (nomination of a fighter already on the board) | reproduced DOC-R1-1 (output below) |
| `git diff -- <guides> \| grep -E "^[-+]\|"` | **no table row changed** by t5 — pinned tables did not reflow |
| `git diff --stat -- <7 files>` | `DOCUMENTATION.md` 21 ±, `doctrine/arena-breeding-gambling.md` 14 ±, `doctrine/gameplay-complete-guide.md` 10 ±, `doctrine/ai-architecture-multi-llm-and-testing.md` 2 ±, `docParityRegistry.ts` 28 ±, `docParityRegistry.test.ts` +151, `docs.test.ts` +40 |

Reproduction of DOC-R1-1 (`/tmp/i4-docs-review/probe2.mts`: one slave on a fresh campaign roster, the beast
proclaimed champion, the slave's board row seeded with `finishes: [2, 0, 0]`, champion removed from
`campaign.pets`, then `nominateCursusChampion(state, 'slave:slave_x')`):

```
before {"key":"slave:slave_x","name":"X","house":false,"finishes":[2,0,0]}
nominate ok true X takes up the house colours for Round 1 of 3.
after  {"key":"slave:slave_x","name":"X","house":true,"finishes":[0,0,0]}
```

## 3. Acceptance criteria

| Criterion | Status | Evidence |
|---|---|---|
| ≥ 6 numeric/behavioural claims re-derived from code, every mismatch has both anchors | **passed** (mismatches recorded as DOC-R1-1..3, each with guide + code anchor; 14 claims verified — §4) | probes 1–9 below, code reads |
| New canonical/512 parity row exists and its test asserts engine constants | **passed** | `docParityRegistry.ts:195` `http-admission-limits` note/include; `docParityRegistry.test.ts:624-698` asserts `GENERAL_LIMIT` 60/1, `LLM_LIMIT` 12/0.2, `LLM_ROUTES.size === 18`, `MAX_TRACKED_KEYS === 512`, `RATE_LIMIT_IDLE_MS === 600000` and calls `canonicalRoutePath`/`isLlmRoute`/`RateLimiter` from `httpRateLimit.ts` (probe 9 confirms constants) |
| `DOCUMENTATION.md` rows match | **passed with note** | Wave 87 at `:37` directly above Wave 86 (`:38`; peer Wave 88 at `:36`); Band III rows for both guides; Wave 37/38/39/40 narrative paragraphs and the Wave 39 bullet corrected; the only precision gap is the rival wording (DOC-R1-3, `:253`) |
| `docs.test.ts` + parity pass | **passed** | 180/180, exit 0 |
| No pinned table reflowed | **passed** | diff has zero `+|-` table rows across the three guides |
| One canonical owner per mechanic | **passed** | RF-1 → `strategyEngine.ts`/guide "Fallen means off the roster"; RF-2 → `arenaTraining.ts`/`saveSystem.ts`/guide "No one is evicted for room"; RF-3 → `raceEngine.ts`/guide "Hazard deaths leave the roster"; `http-admission-limits` owns canonical route + 512; `arena-iteration-4-fallen-and-training` (`docParityRegistry.ts:2543`) added for the guide's literal phrases without duplicating numeric pins; stale "hazard maulings … from that race only" sentences are gone and now negatively pinned |
| V-1 nuance fixed or recorded | **passed** | `doctrine/ai-architecture-multi-llm-and-testing.md:25` now limits the general tier to paths that do not canonicalise to a paid route, says `/api//chat` is charged LLM as defence in depth though Express answers 404, and "it does not route the request"; absolute-form clause added; pinned by the `it does not route the request` regex and the parity assertions |
| Archive voice and satire hold | **passed** | new guide paragraphs stay in the neutral archival register ("the marble", "the circus track", "the Codex now matches the sand"); no tonal break introduced |
| Scope clean (docs/parity only, no plans/living-arena, no peer logs) | **passed** | t5's attributable diff is the 7 files listed in §2 plus `impl-docs.md`/`05-docs.md`; no product source, no `docs/plans/living-arena`, no peer logs; no commit; other tree dirt belongs to peers |

## 4. Claims re-derived independently (not read off the tests)

| # | Claim (doc anchor) | Re-derived evidence |
|---|---|---|
| 1 | Yard costs **30 DA** Lv1 then **+10 per level**, **+40 XP** (`doctrine/arena-breeding-gambling.md:473`) | `arenaTraining.ts:19-23`: `ARENA_TRAINING_XP = 40`, `ARENA_TRAINING_BASE_COST = 30`, `ARENA_TRAINING_LEVEL_COST = 10`, `ARENA_TRAINING_LIMIT = 64`, `ARENA_TRAINING_PER_CYCLE = 1`; `arenaTrainingCost(1)=30, (2)=40, (5)=70`; live call cost 30 and xp 40 |
| 2 | `normalizeArenaTraining(value, campaign?)` is roster-aware; a bare call keeps the 64 cap; orphans drop (`:492-502`) | `arenaTraining.ts:62` signature; loop `:67` `if (!owned && Object.keys(out).length >= ARENA_TRAINING_LIMIT) break;`; orphan `continue`; probe: 70-slave roster + `slave:ghost` + `beast:not_owned` → bare call 64 keys, with campaign 70 keys and both orphans dropped |
| 3 | 70th marker trains for the same 30 DA and nobody is evicted; a repeat is refused at the same state ref (`:487-490`) | probe: cycle 5, 70 markers, `dinarii 5000 → 4970`, cost 30, `xpGained 40`, `slave_bulk_0` still cycle 4, `slave_bulk_69` cycle 5; repeat → `ok:false`, same ref, message contains `has already trained this cycle.` (`arenaTraining.ts:193`) |
| 4 | Loader wrapper forwards the raw campaign (`:498`, `:503`) | `saveSystem.ts:1145` `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw)`; caller `:1384` passes `(cloned[key], cloned)` with `cloned` the deep clone before normalisation |
| 5 | Roster limits are 64 / 64 / 64 / 24 (`:505`) | `ARENA_CAREER_LIMIT = 64` (`arenaHonour.ts:25`), `ARENA_RIVAL_LIMIT = 64` (`arenaFoes.ts:24`, `normalizeArenaRivals` slice), `ARENA_WOUND_LIMIT = 64` (`arenaWounds.ts:38`), `ARENA_FALLEN_LIMIT = 24` (`arenaFallen.ts:22`, sliced at `:181`), `ARENA_LOADOUT_LIMIT = 64` (`arenaGear.ts:220`); probe: constants all four/wound + loadout confirmed, 70 careers → 64 rows, 70 valid loadouts → 64; 70 markers are **not** capped with a campaign |
| 6 | `applyArenaOutcomePost` removes the fallen before wounds, then careers → rivals → Wall → diplomacy (`:487`, `:505`) | `strategyEngine.ts:3722-3728`: `let withFallenRemoved = settled;` loop over `survived === false` reports; `const withWounds = applyArenaWounds(withFallenRemoved, outcome);` |
| 7 | `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` is idempotent; beast → remains `kind 'other'`, location `the marble`, clears `activePetId`; slave/child/spouse via `consumeSentient` with the same cause; ally/foe/unknown are no-ops (`:487-489`) | `strategyEngine.ts:3754`; probe: beast removal → remains `{kind:'other', location:'the marble', cause:'slain on the sand'}`, active pet cleared, second call returns the same reference; `ally:bout_x`, `foe:x`, `nope` return the same reference; `consumeSentient` (`beastLabEngine.ts:323`) records the remains and clears `activeSlaveId`/spouse state; default location `the marble` comes from `undertakerEngine.ts:31` |
| 8 | `resolveRace` sweeps hazard-dead (and dose-collapse, which writes no eulogy) through `removeRacerEntity(…, 'killed by a hazard at the Ludi Cursus')` and spreads the settled roster (`:487`, `:506`); house beast → remains `the circus track`; eulogy/`raceCareers` kept; rival skipped; decapitation victims are excluded by their eulogy (`:506`, `:509`) | `raceEngine.ts:1962-1970` (`hazardDeaths` filter, `settledRoster` loop), `:2002` `...settledRoster,` first spread; `removeRacerEntity` `:955` clear of `activePetId` + `recordRemains{kind:'other', location:'the circus track'}` for beast, `consumeSentient` for sentient; `:1073` decapitation still calls `removeRacerEntity` without a cause (default strings kept); `:1083` familicide heirs keep their own string; test `raceEngine.test.ts:1682-1686` asserts eulogy, races 1, wins 0; `:1709` remains location |
| 9 | A hazard-killed champion blocks the next round with `{name} can no longer run. Nominate a successor before Round N.`; `nominateCursusChampion` refuses while the champion can run with `The house does not change horses mid-Cursus.`; `listRaceEntrants` excludes the dead (`:818`) | `raceEngine.ts:718` and `:809` literals match; `listRaceEntrants` `:310-325` only living tamed pets / heirs / current spouse / slaves with `health > 0`; `startRace` `:782-812` refuses with the champion-absent message; test `raceEngine.test.ts:863-896` covers round 2 successor, fresh row `[0,0,0]`, refused live nomination, same message |
| 10 | General tier **60/min** (burst 60, 1/s), LLM tier **12/min** (burst 12, 0.2/s), idle **600000 ms**, **512** tracked keys, **18** paid routes, least-recently-seen eviction with lexicographic tie-break, existing address never evicted by its own request, absolute form stripped (`docs/ai-architecture…:25`, guide parity note) | `httpRateLimit.ts:42` `GENERAL_LIMIT`, `:51` `LLM_LIMIT`, `:54` `RATE_LIMIT_IDLE_MS = 10*60*1000`, `:67` `MAX_TRACKED_KEYS = 512`, `:74-92` `LLM_ROUTES` 18 entries, `canonicalRoutePath :111` (scheme host strip, query, fragment, lower-case, duplicate slash, trailing slash), `isLlmRoute :130`; probe: `canonicalRoutePath('https://host:8443/API/CHAT/?x=1#f') === '/api/chat'`, `isLlmRoute('/api//chat') === true`, `'/api/chatty' === false`, `'/api/docs' === false` |
| 11 | 512-cap fake-clock behaviour (`http-admission-limits` row) | probe on an `LLM_LIMIT` bucket: 512 fills, `k000` touched at t=1, `zzz` added at t=3 → size 512; `take('k000').remaining === 9` (existing → not evicted), `take('k001').remaining === 11` (fresh → `k001` was the victim); after `RATE_LIMIT_IDLE_MS + 10` the idle sweep empties to size 1 |
| 12 | V-1 wording (`doctrine/ai-architecture-multi-llm-and-testing.md:25`) | read in the working tree: the general tier is only paths that do **not** canonicalise to a paid route; `/api//chat` is charged LLM as defence in depth although Express would 404; "the limiter classifies and charges the canonicalised path; it does not route the request." |
| 13 | New registry row literal pins (`docParityRegistry.ts:2543-2553`) | includes `**Fallen means off the roster (Iteration 4).**`, `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')`, `**Hazard deaths leave the roster (Iteration 4).**`, `removeRacerEntity(settledRoster, entrant, 'killed by a hazard at the Ludi Cursus')`, `**No one is evicted for room (Iteration 4).**`, `normalizeArenaTraining(value, campaign)`, `ARENA_TRAINING_LIMIT` (`64`); owner `src/game/raceEngine.ts`. The signature regex matches `strategyEngine.ts:3754`; the variable name in the doc prose (`entrant`) vs code (`hazardDead`) is the only cosmetic difference |
| 14 | Wave ordering + `docs.test.ts` guard (`:365-395`) | Wave 87 at `DOCUMENTATION.md:37`, Wave 86 `:38`, peer Wave 88 `:36`; the new test checks Wave 87 above Wave 86, one line per bullet, the doc references and the three guide headings, and that the superseded eviction / "from that race only" sentences are absent; passes |

Not re-derived here because already covered by t6's independent probes and reported in
`07-verification-report.md`: the death/reload round-trip numbers (66 × 30 DA etc.) — t6 ran them
independently and its report is consistent with my engine probes.

## 5. Findings

### DOC-R1-1 — *medium* — new Championship successor parenthetical contradicts the engine
- **File:line:** `doctrine/arena-breeding-gambling.md:818` (new t5 text). Code: `src/game/raceEngine.ts:724-741`.
- **Problem:** the guide says `nominateCursusChampion` "accepts any living fighter from `listRaceEntrants` as
  the new champion and starts their row at finishes `[0, 0, 0]` (a fighter already on the board keeps its row
  and points)". The parenthetical is false. When the nominee already has a standings row,
  `raceEngine.ts:724-731` does
  `working.standings[existingIndex] = { ...working.standings[existingIndex], name: successor.name, house: true, finishes: [0, 0, 0] };`
  — the row object survives but its `finishes` (and therefore its points) are reset. My probe (§2) shows
  `[2,0,0] → [0,0,0]`. `nominateCursusChampion` is untouched by t3's diff (pre-existing behaviour), so the
  engine is not the defect; the new sentence is. A reader could believe a nominated ex-contender carries its
  earned points into the new champion run, which it does not.
- **Required fix:** make the sentence true — a fighter already on the board keeps/reuses its standings entry
  (name and house flag refreshed) but restarts at `finishes [0, 0, 0]`, forfeiting earlier points; or, if
  preserving the points is the intended product rule, stop calling that behaviour "unchanged" and raise it as
  a separate product change outside DOCS scope. No parity pin needs to move either way; do **not** add a pin
  that asserts the old wording.

### DOC-R1-2 — *low* — Familicide's real cause string is not the one attributed to it
- **File:line:** `doctrine/arena-breeding-gambling.md:806`. Code: `src/game/raceEngine.ts:969`, `:973-975`,
  `:1083`.
- **Problem:** "**Decapitate** and **Familicide** are unchanged: the victim leaves the realm at the
  intervention, with the cause strings `decapitated at the Ludi Cursus` / `killed at the Ludi Cursus`". Those
  two strings are `removeRacerEntity`'s defaults for Decapitate victims (beast `:969`, sentient `:973-975`).
  The Familicide branch never calls `removeRacerEntity`; at `:1083` it does
  `consumeSentient(next, heir.id, 'heir', 'killed in a public familicide at the Ludi Cursus')`. The statement
  is right about the sweep-exclusion mechanism (Familicide victims record eulogies and are not swept twice)
  and wrong about the string a Familicide victim carries.
- **Required fix:** attribute the two strings to Decapitate only and name Familicide's actual cause string
  (`killed in a public familicide at the Ludi Cursus`), or drop the two strings from the Familicide half of
  the sentence.

### DOC-R1-3 — *low* (carried from `07-verification-report.md` F1) — dead-rival wording still implies points for the round of death
- **File:line:** `doctrine/arena-breeding-gambling.md:808` ("keeps its standing row and points"),
  `DOCUMENTATION.md:253` ("rival keeps its standing row and points"), `doctrine/gameplay-complete-guide.md:454`
  ("rivals are skipped and keep their points"). Code: `src/game/raceEngine.ts:1779`, `:1803`.
- **Problem:** `placeOf` returns `0` for a dead entrant (`if (!ent || ent.alive === false) return 0;`), and
  `:1803` writes that `0` into `row.finishes[round - 1]`. The rival keeps its row and the points it earned
  earlier, but scores nothing in the round it dies. "Keeps its … points" without a temporal qualifier reads
  as if the death round paid out.
- **Required fix:** say "keeps its standing row and the points already earned (0 in the round it dies)" or
  equivalent in the three places. (Wave 87's top bullet at `DOCUMENTATION.md:37` — "a rival is skipped and
  keeps its standing row" — is already fine.)

### DOC-R1-4 — *low* (test strength, not a product defect) — the 512-cap fake-clock block names a victim it never asserts
- **File:line:** `src/game/docParityRegistry.test.ts:688-698` (comment and assertions in the
  `http-admission-limits` check).
- **Problem:** the comment says "At t=3 the eviction victim was k001 (k000 was touched at t=1, so k001 is
  …)", but after the `zzz` call the block only asserts `bucket.size() === MAX_TRACKED_KEYS`. If the engine
  evicted `k000` (the touched entry) instead of `k001`, the test would still pass. The engine itself is
  correct — my probe measured remaining 9 for the touched `k000` and 11 (fresh) for `k001` — so this is a
  pin-strength gap, not a behaviour failure.
- **Required fix:** assert the victim identity, e.g. via `LLM_LIMIT` bucket remaining counts (existing 9 vs
  fresh 11) or a helper that exposes tracked keys, so the lexicographic tie-break / "own request never
  evicts" claims the comment makes are actually enforced; alternatively remove the unasserted claim from the
  comment.

## 6. Non-blocking notes

- **Test-count snapshot (07 F2, INFO):** Wave 87's closing sentence cites `npm test 2430 tests pass` — a
  true snapshot at DOCS time. The final tree has 2431 because a peer Wave 88 test landed afterwards; not a
  docs defect. No fix required (editing the count later would itself become stale).
- **Duplicate logs (07 F3):** `impl-docs.md` and `05-docs.md` are byte-identical; same convention as t3/t4.
  Fine.
- **Cosmetic naming in the parity row:** the `arena-iteration-4-fallen-and-training` include pins
  `removeRacerEntity(settledRoster, entrant, 'killed by a hazard at the Ludi Cursus')` while the engine
  passes the loop variable `hazardDead`. It is a prose phrase in a docs-string pin, not an engine assertion;
  optional tidy only, no test change needed.
- **Peer wave interleaving:** a Wave 88 (eugenics-shroud) bullet sits at `DOCUMENTATION.md:36` above t5's
  Wave 87. The Wave 87-above-86 assertion still passes, and ordering above 88 is a peer concern, not t5's.

## 7. What is already correct (so the repair stays small)

The three accepted findings are each documented once, in the right places, with the right anchors:
RF-1 in the guide's "Fallen means off the roster (Iteration 4)" paragraph and the settlement-chain pins;
RF-2 in "No one is evicted for room (Iteration 4)" plus the save-hygiene lines and the roster-aware
training assertions; RF-3 in "Hazard deaths leave the roster (Iteration 4)" with the dose-collapse boundary
stated explicitly, the Championship dead-champion successor paragraph, and the historical "from that race
only" clause removed and negatively pinned. The deferred `http-admission-limits` row is a genuine closure:
it pins engine constants and behaviour, not just words. The V-1 rewrite in
`doctrine/ai-architecture-multi-llm-and-testing.md` is accurate and pinned. After the four edits above (three
prose sentences and one assertion), the docs task should be approvable without touching
`src/game/*.ts` production code or moving any other pin.

## 8. Reproduction quick reference

```bash
cd /Users/damientrog/antigravity/Lex-Atlantis-Imperium
git rev-parse --short HEAD        # ba28d8e
./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts   # 180/180, exit 0
./node_modules/.bin/tsx /tmp/i4-docs-review/probe.mts    # 19/19, exit 0 (engine claims 1-11)
./node_modules/.bin/tsx /tmp/i4-docs-review/probe2.mts   # DOC-R1-1: finishes [2,0,0] -> [0,0,0]
git diff -- doctrine/arena-breeding-gambling.md DOCUMENTATION.md doctrine/gameplay-complete-guide.md doctrine/ai-architecture-multi-llm-and-testing.md | grep -E '^[-+]\|'   # empty: no table reflow
```
