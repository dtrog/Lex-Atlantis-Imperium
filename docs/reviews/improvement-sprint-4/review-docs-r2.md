# Iteration 4 — Review round 2 (DOCS): t11 repairs all four DOC-R1 findings; verdict pass

- **Reviewer:** `reviewer` (t12, attempt `ebc9885a-7879-4460-b453-60dd9b3a7b9f`), independent of t11.
- **Reviewed task:** t11 — repair round 2 for the DOCS review (t9), owner `docs-engineer`.
- **Date / tree:** 2026-12-23 22:51–22:55 CET, HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (unchanged,
  no commit). Shared the working tree with peer streams; the repair-window mtimes (22:47) cover exactly t11's
  four files plus peer edits elsewhere.
- **Read:** `review-docs-r1.md` (my round-1 report), `02-iteration-contracts.md` (§4 D1–D6), `impl-docs.md`,
  `07-verification-report.md`; the repaired text in `doctrine/arena-breeding-gambling.md` (:806–:822),
  `DOCUMENTATION.md` (:37, :253), `doctrine/gameplay-complete-guide.md` (:454),
  `doctrine/ai-architecture-multi-llm-and-testing.md` (:25); the repaired test block
  `src/game/docParityRegistry.test.ts:672–723`; and the implementing code paths they cite
  (`raceEngine.ts:724–741, 969–975, 1068–1112, 1779, 1803`).

## Verdict: **pass** — every DOC-R1 finding is repaired truthfully against the engine, the registry pin now
enforces victim identity, gates are green, and scope is clean

No open findings. DOC-R1-1..DOC-R1-4 are all **resolved** (§2). The earlier r1 note "no table row changed" is
corrected in §4: the three guides have zero table-row changes; `DOCUMENTATION.md` has two peer-added Band III
rows and the two Band III rows t5 was contracted to update — no pinned parity table was reflowed, and the
parity suite passes.

## 1. Gates re-run by this review

| Command | Result |
|---|---|
| `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **180 tests / 180 pass / 0 fail, exit 0** (3.5 s) |
| `./node_modules/.bin/tsx /tmp/i4-docs-review/probe.mts` | **exit 0, 19/19** (engine claims unchanged; includes 512-cap victim: touched `k000` remaining 9, fresh `k001` 11) |
| `./node_modules/.bin/tsx /tmp/i4-docs-review/probe2.mts` | **exit 0**: nominee already on board — before `finishes [2,0,0]`, after nomination `[0,0,0]`; now exactly what the guide says |
| `git diff -- doctrine/arena-breeding-gambling.md doctrine/gameplay-complete-guide.md doctrine/ai-architecture-multi-llm-and-testing.md \| grep -cE '^[-+]\|'` | **0** per guide (no table touched) |
| `git diff -- DOCUMENTATION.md \| grep -cE '^[-+]\|'` | 6 lines: 2 peer-added Band III rows + the old/new of the two Band III rows t5 was asked to update (arena guide, multi-LLM guide); pinned tables untouched |
| `git rev-parse --short HEAD` | `ba28d8e` (unchanged; no commit) |

## 2. Finding resolution

| ID | r1 severity | Status | What t11 changed (verified in the tree) | Re-derived against the engine |
|---|---|---|---|---|
| DOC-R1-1 | medium | **resolved** | `doctrine/arena-breeding-gambling.md:818`: "starts their run at finishes `[0, 0, 0]` (a fighter already on the board keeps and reuses its standings entry with the name and house flag refreshed, but its finishes are reset — the points already earned from them are forfeited)" | `raceEngine.ts:724–731`: an existing row is spread forward with `name`, `house: true` and `finishes: [0, 0, 0]`; my `probe2.mts` reproduces `[2,0,0] → [0,0,0]`. Text now matches code. The next sentence — "The fallen ex-champion's standing row and the points it earned before its death stay on the board (it scores 0 in the round it dies) and it can still be crowned." — is also true: the nomination branch only rewrites the nominee's row; the posthumous-crowning test remains in `raceEngine.test.ts:898`. |
| DOC-R1-2 | low | **resolved** | `doctrine/arena-breeding-gambling.md:806`: Decapitate removes its target through `removeRacerEntity`'s defaults — `decapitated at the Ludi Cursus` for a beast/hybrid, `killed at the Ludi Cursus` for a slave, heir or spouse; Familicide removes every heir through `consumeSentient` with `killed in a public familicide at the Ludi Cursus` (and marks every house child on the track dead); both record eulogies that keep victims out of the settlement sweep | `raceEngine.ts:968–975` (defaults per kind), `:1076–1086` (`doomed = [...next.dynasty.heirs]`, `consumeSentient(..., 'killed in a public familicide at the Ludi Cursus')`, `addedEulogies = doomed.map(...)`, `recordDeed`), `:1108–1109` (`kind === 'familicide' && e.kind === 'child'` → `alive: false` on the track); Decapitate eulogy at `:1075`. Every clause matches. |
| DOC-R1-3 | low (carried 07 F1) | **resolved** | `doctrine/arena-breeding-gambling.md:808` "keeps its standing row and the points already earned (it scores 0 in the round it dies)"; `DOCUMENTATION.md:253` "keeps its standing row and the points already earned (it scores 0 in the round it dies)"; `doctrine/gameplay-complete-guide.md:454` "rivals are skipped: the fallen keeps its standing row and the points already earned (it scores 0 in the round it dies)". The Wave 40 successor paragraph at `:818/:822` was aligned in the same pass. | `raceEngine.ts:1779` `placeOf` returns `0` when `alive === false`; `:1803` writes that `0` into `row.finishes[round - 1]`, while earlier rounds' finishes stay. Accurate. |
| DOC-R1-4 | low (test strength) | **resolved** | `src/game/docParityRegistry.test.ts:672–723`: the misleading comment is gone; on the slow-refilling `LLM_LIMIT` bucket the block now asserts `take('v000').remaining === 10` at t=1, then after the cap eviction at t=3 asserts `take('v000').remaining === 9` ("v000 survived the eviction … a fresh bucket would report 11") and `take('v001').remaining === 11` ("v001 was the eviction victim and is now a fresh bucket … a survivor would report 10"), plus `size() === 512` | The assertion is non-vacuous: a wrong victim (evicting the touched `v000`) recreates a full bucket → `remaining` 11, failing the `9` assertion; evicting a stale key other than `v001` leaves `v001` with 9.6→9 remaining, failing the `11` assertion. My independent probe on the same constants measured survivor 9 / fresh 11. Engine and pin now agree. |

## 3. Acceptance criteria (round 2)

| Criterion | Status | Evidence |
|---|---|---|
| ≥ 6 numeric/behavioural claims across the changed guides checked against the implementing code; every mismatch has both anchors | **passed** | All 14 claims from r1 §4 re-checked after the edit: 180/180 docs+parity, `probe.mts` 19/19, `probe2.mts` matching the new nomination wording; the four repaired paragraphs re-derived clause-by-clause against `raceEngine.ts` in §2 above. No remaining mismatch. |
| New parity row for canonical route matching + the 512 cap exists and its test asserts engine constants | **passed** | `docParityRegistry.ts:195` `http-admission-limits`; `docParityRegistry.test.ts:624–723` asserts `GENERAL_LIMIT`, `LLM_LIMIT`, `LLM_ROUTES.size === 18`, `MAX_TRACKED_KEYS === 512`, `RATE_LIMIT_IDLE_MS === 600000`, drives `canonicalRoutePath`/`isLlmRoute` over 9 paid + 5 general spellings, the fake-clock cap, the idle sweep, and now the victim identity. |
| `DOCUMENTATION.md` rows match changed guides and registry rows | **passed** | Wave 87 at `:37` above Wave 86 `:38` (peer Wave 88 at `:36`); Band III rows for the arena guide and the multi-LLM guide carry the Iteration 4 summary; `:253` dead-rival wording fixed; the new registry row `arena-iteration-4-fallen-and-training` pins the guide's literal phrases and helper signature. |
| `docs.test.ts` + parity pass | **passed** | 180/180, exit 0 (includes the Wave 87 ordering/contents test and the strengthened cap assertion). |
| No pinned table reflowed; one canonical owner per mechanic | **passed** | The three guides have zero changed table rows. `DOCUMENTATION.md`'s 6 +/- table lines are two peer-added rows plus the two Band III rows the contract asked t5 to update (prose cells), not a pinned parity table. One owner per mechanic is unchanged from r1 (RF-1 strategy, RF-2 training/save, RF-3 race; `http-admission-limits` for canonical/512). |
| V-1 nuance fixed or recorded; archival voice and satire hold; scope clean (docs/parity only, no `docs/plans/living-arena`, no peer logs) | **passed** | `doctrine/ai-architecture-multi-llm-and-testing.md:25` still carries the corrected V-1 clause and is pinned by the `it does not route the request` regex (present in the test file and the row). Repaired paragraphs keep the neutral archival register. t11's four files: `doctrine/arena-breeding-gambling.md`, `DOCUMENTATION.md`, `doctrine/gameplay-complete-guide.md`, `src/game/docParityRegistry.test.ts` — no production code, no `docs/plans/living-arena`, no peer logs, no commit. |

## 4. Note correcting the r1 table-row line

The r1 report (§2) recorded "no table row changed" on the strength of a filtered grep that missed
`DOCUMENTATION.md`. The accurate statement: the three guides have zero `+|-` table lines; `DOCUMENTATION.md`
has two peer-added Band III rows (`doctrine/madchen-blood-rites.md`, `doctrine/doctrine-feedback-wave-two.md`) and
the two Band III rows t5 extended for the arena guide and the multi-LLM guide. Those two are the
"Band III/architecture rows" the contract asked t5 to update; they are prose cells, the pinned parity tables
in the guides are untouched, and the parity suite passes. No contract criterion was affected; the r1 verdict
and DOC-R1 findings are unchanged by this correction.

## 5. Scope audit for t11

- Files changed by the repair (mtime 22:47, text inspected here): `doctrine/arena-breeding-gambling.md`
  (:806–:822 paragraphs), `DOCUMENTATION.md` (:253 and `:37`-area Wave 87 references already in place),
  `doctrine/gameplay-complete-guide.md` (:454), `src/game/docParityRegistry.test.ts` (:672–:723). No production
  source, no `docs/ai-architecture…` change in this round (its mtime stays 22:07, t5), no new dependency.
- Working-tree noise during the window (e2e scripts, `dist/`, peer `officePractices.ts` / Wave 88 plan) is
  peer work, not t11's; I did not touch it. HEAD `ba28d8e`, no commit/reset.
- Only file written by this review: this report (`docs/reviews/improvement-sprint-4/review-docs-r2.md`).

## 6. Reproduction quick reference

```bash
cd /Users/damientrog/antigravity/Lex-Atlantis-Imperium
./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts   # 180/180, exit 0
./node_modules/.bin/tsx /tmp/i4-docs-review/probe.mts    # 19/19, exit 0
./node_modules/.bin/tsx /tmp/i4-docs-review/probe2.mts   # [2,0,0] -> [0,0,0], matches :818
git diff -- doctrine/arena-breeding-gambling.md doctrine/gameplay-complete-guide.md doctrine/ai-architecture-multi-llm-and-testing.md | grep -cE '^[-+]\|'   # 0
git diff -- DOCUMENTATION.md | grep -E '^[-+]\|' | wc -l   # 6 = 2 peer rows + 2 updated Band III rows (old+new)
```
