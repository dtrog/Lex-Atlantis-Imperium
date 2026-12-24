# Wave 93 — W2-PRUNE-93-01: retire six duplicated arenaDocParity wave tests after 115/115 assertion mapping

**Owner:** `test-prune` (task-34) · **Scope:** `src/game/arenaDocParity.test.ts`, `src/game/docParityArena.test.ts`, this report only. No production code, no registry edit, no commit.

## Verdict

**PASS.** The six duplicated wave-paragraph tests (Wave 10, 11, 12, 18, 19, 26) are deleted from `src/game/arenaDocParity.test.ts` after a **115/115 assertion map**: **100** asserts are covered by surviving `docParityArena.test.ts` engine checks, registry includes/patterns, or the `arena-mob-momentum-ui` pure pins in `docParityWorld.test.ts`; **15** assert call sites were carried into the matching existing `ENGINE_CHECKS` entries before deletion. **No new registry row was needed, no helper was deleted (all helpers are still used by the 22 remaining tests), and no surviving test was touched.**

- `npm test`: **tests 2568 / pass 2568 / fail 0 / skipped 0** (baseline 2,574 − 6 deleted tests).
- `tsx --test src/game/arenaDocParity.test.ts`: **22 pass, 0 fail**; `tsx --test src/game/docParityArena.test.ts`: **61 pass, 0 fail**.
- `npm run lint`: **exit 0**.
- Six removed titles (`grep -c` in `src/game`): **0**. `grep -c "^test(" src/game/arenaDocParity.test.ts` → **22**.
- `src/game/arenaDocParity.test.ts`: 28 tests / **1,447 lines → 22 tests / 1,091 lines** (inside the 1,093 ± 5 window). Arithmetic: −354 deleted test lines − 9 dead imports left behind by the deletion (3 `arenaShow` constants + the 6-line `arenaEnvironment` import block) + 7-line provenance note in the file header recording where the retired coverage lives = −356 net. `git diff --numstat` = **7 insertions, 363 deletions**; every insertion is the comment block, no code changed.

## Evidence inspected

- **HEAD:** `3817920` (dirty Wave 91/92/93 working tree at task start; never committed or reverted peer work).
- **Before shasums:** `arenaDocParity.test.ts` `d85e0929b4ab7c75b62a56b459d699907843d6a1` (1,447 lines, 28 tests); `docParityArena.test.ts` `9a30f64144f29e1c837d32fd9b20b3a731648483` (4,493 lines, 61 tests; untracked Wave-92 file).
- **After shasums:** `arenaDocParity.test.ts` `cc23180ba2ed6b2e15d5ef053917e2af453baecc` (1,091 lines, 22 tests); `docParityArena.test.ts` `a5a345eba7846ddac94e8575c378491a88aa9504` (4,576 lines, 61 tests).
- **Concurrency:** `test-speed`'s `sourceCache` memoisation in `docParityArena.test.ts:52-61` is preserved verbatim; only `ENGINE_CHECKS` bodies were extended. No other file was edited; `git status` shows only `src/game/arenaDocParity.test.ts` (modified) plus `src/game/docParityArena.test.ts` and `docs/gamedev-team/wave-93/` (untracked).
- **Method:** dumped `DOC_PARITY_REGISTRY` (163 entries) with `tsx` and checked each removed literal against the entry's `includes`/`patterns` **for the same doc** (substring-of-include semantics), then verified each identifier/runtime assertion against the executing `ENGINE_CHECKS` bodies and `docParityWorld.test.ts` `PURE_PINS` (`arena-mob-momentum-ui`, lines 1410-1431). Unmatched literals/runtime asserts were added to the fitting existing check first, and the six tests were deleted afterwards.
- **28 baseline titles, 22 kept:** the 16 early behavioural tests, Wave 14/15/16–22 trade/spectacle/office-practica paragraphs, Wave 26 fine-print, Wave 29 Asylum, Wave 38 Before the Dose. Deleted: the six Wave 10/11/12/18/19/26 titles at original lines 784, 837, 902, 1065, 1127, 1168.
- **Mapping evidence:** the per-assert census was mechanical (`assert.*` call sites counted in the HEAD bytes): W10 **27**, W11 **29**, W12 **9**, W18 **24**, W19 **10**, W26 **16** = **115**.

## Findings (Assertion map — 115/115)

Surviving targets are in `src/game/docParityArena.test.ts` (post-change line numbers) unless noted. "registry `<id>`" = the `DOC_PARITY_REGISTRY` entry for `docs/arena-breeding-gambling.md` which already asserts the literal via `includes`/`patterns` in the surviving generic doc loop (lines 4562-4575).

### Wave 10 — Mob Momentum / Crowd Surge / Imperial court (27/27)

| Removed asserts (old lines) | N | Surviving assertion |
|---|---:|---|
| 785, 790 `ARENA_SHOW_MOMENTUM_GAIN` / `ARENA_SHOW_SURGE` deepEqual | 2 | `arena-mob-momentum` check `docParityArena.test.ts:1004` (same tuples) |
| 805–817 13 doc tokens (constants, gain/loss row, exact messages, testids, `surgeActive && !stageHudHidden`, "The sand has settled", camera anchors, `31.9%`, `±0.47`) | 13 | registry `arena-mob-momentum`, `arena-mob-momentum-ui`, `arena-imperial-court` includes |
| 818–823 camera anchors and `BOX_SPOT_*` baselines (165/42/85) | 6 | `arena-imperial-court` check `docParityArena.test.ts:976` |
| 826–829 UI testids, `playArenaCrowd('cheer')`, `playArenaCue('war_horn')`, awe hook | 4 | `docParityWorld.test.ts:1410-1431` `PURE_PINS['arena-mob-momentum-ui']` |
| 802 heading exists; 830–834 four guarded `triggerImperatorReaction?.(` call sites | 2 | **CARRIED** into `arena-mob-momentum` check (`docParityArena.test.ts:1125-1133`): `doc.includes('### The Wave 10 Crowd Surge')` + count-4 regex |

### Wave 11 — Focus on the Sand / surge atmosphere (29/29)

| Removed asserts (old lines) | N | Surviving assertion |
|---|---:|---|
| 839, 842–852, 871–878, 879–889 doc heading/tokens (toggle testid, `aria-pressed`, both labels, class gate, mounted/display-only, preserved rail/momentum, `SURGE_FERVOR_BOOST = 0.22`, `setCrowdFervor`, "no new render loop, light, material or asset", local-only, non-arena gating) | 20 | registry `arena-focus-mode` / `arena-surge-atmosphere` includes |
| 869 loop over 13 hidden testids | 1 | 10 tokens covered by registry `arena-focus-mode`; **CARRIED** loop for the 3 remaining literals `arena-stage-bill`, `crowd-meter`, `barker-box` into `arena-focus-mode` check (`docParityArena.test.ts:1238-1245`) |
| 892–899 8 UI source asserts (constant, toggle testid, `aria-pressed`, labels, class gate, `ref={arenaRootRef}`, reduced-motion scroll, `momentumView?.surgeActive,` dep) | 8 | `arena-focus-mode` check `docParityArena.test.ts:1135` + `arena-surge-atmosphere` check `docParityArena.test.ts:1246` |

### Wave 12 — Eight Callings cross-link paragraph (9/9)

| Removed asserts (old lines) | N | Surviving assertion |
|---|---:|---|
| 925 `lg:col-span-12` | 1 | registry `arena-season-full-width` include (also carried below) |
| 904 heading; 908/909/910 every calling name/tradeName/spectacleName; 912 `docs/arena-callings.md`; 921 six launch categories; 923 payout formula; 924 `polity_arena` | 8 | **CARRIED** into `arena-callings-standing-and-ranks` check (`docParityArena.test.ts:1354-1381`): section extraction from `source('docs/arena-breeding-gambling.md')` + same 9 assertions (loops over exported `ARENA_CALLINGS`) |

### Wave 18 — full-width season board & gallery/details layout (24/24)

| Removed asserts (old lines) | N | Surviving assertion |
|---|---:|---|
| 1067 / 1081 heading exists (season + gallery) | 2 | registry `arena-season-full-width` / `arena-gallery-details` includes |
| 1078 season paragraph token loop (13 tokens) | 1 | 11 tokens covered by registry `arena-season-full-width`; **CARRIED** the 2 missing literals (`above the left 5-column Gladiator Games and the right 7-column Ludus column row`, `no season rule, engine value or save field changes`) into `arena-season-full-width` check (`docParityArena.test.ts:2904-2912`) |
| 1091 gallery paragraph token loop | 1 | registry `arena-gallery-details` includes |
| 1095, 1099–1104, 1106, 1108, 1109, 1123, 1124 mount, `lg:col-span-12`, `ArenaSeasonBoard`, the three callbacks, mounted once, after Ludi, above left section, not inside left section, `detailsOpen` state + `hidden={!detailsOpen}` | 12 | `arena-season-full-width` check `docParityArena.test.ts:2903` |
| 1111, 1113, 1116–1121 gallery testid inside `<details>`, `<summary>`, "Gallery of the sands", `ASSET_PATHS.gladiatorDuel`, `ArtPlateStrip`, plates, default-closed | 8 | `arena-gallery-details` check `docParityArena.test.ts:2934` |

### Wave 19 — quick nav & calling accordion paragraph (10/10)

| Removed asserts (old lines) | N | Surviving assertion |
|---|---:|---|
| 1157–1160 polity quick-nav testid, keyed testid, menagerie testid, smooth `scrollIntoView` | 4 | `arena-quick-nav` check `docParityArena.test.ts:2999` |
| 1162–1165 panel `arena-callings-about` testid, "How the Eight Callings work", toggle testid, `hidden={!isExpanded}` | 4 | `arena-callings-accordion` check `docParityArena.test.ts:2959` |
| 1129 paragraph exists; 1154 the 20-token breeding-guide paragraph loop | 2 | **CARRIED** into `arena-quick-nav` check (`docParityArena.test.ts:3023-3053`): `source('docs/arena-breeding-gambling.md')` paragraph slice + the same 20 `includes` assertions (registry only pinned these tokens against `docs/arena-callings.md`) |

### Wave 26 — Ludi Cursus Imperator favour rule (16/16)

| Removed asserts (old lines) | N | Surviving assertion |
|---|---:|---|
| 1170 heading exists | 1 | registry `race-favor-wave26` include |
| 1193 favour paragraph token loop | 1 | **CARRIED** the one uncovered literal `` `min(2 × spectacle, 59)` `` into `race-favor-wave26` check (`docParityArena.test.ts:4467-4470`); all other tokens covered by registry `race-favor-wave26` includes (message templates, `message`/`markusBriefing`, neutral-win phrase, `imperatorArenaFavor +2`, `docs/office-practica.md`, `§XIV`) |
| 1208 table loop (11 cases: NaN, 0, 24, 25, 100, 200, 250, -1, -26, -100, -250) | 1 | `race-favor-wave26` check `docParityArena.test.ts:4338` — 26-row table includes every removed case |
| 1243, 1244, 1246 neutral win ok / message / winner fixture | 3 | `race-favor-wave26` check neutral-win block |
| 1258–1262 9-case favour loop: ok, prizePaid, message, **inline `if (phrase) assert.ok(...markusBriefing)`**, clamped favour | 5 | `race-favor-wave26` check 9-case favour loop (same prize/message/briefing/clamp assertions) |
| 1268–1272 loss fixture winner, equal prizePaid for low/high favour, two "Race lost." messages, briefing excludes favour | 5 | `race-favor-wave26` check loss block |

### Carried-over summary (15 assert call sites → existing checks; no new registry row)

| Target `ENGINE_CHECKS` entry (line) | Carried from | New assertions added |
|---|---|---|
| `arena-mob-momentum` (1004) | W10 heading + count-4 reaction call sites | 2 |
| `arena-focus-mode` (1135) — signature now `(doc)` | W11 3 hidden-testids loop (`arena-stage-bill`, `crowd-meter`, `barker-box`) | 1 loop |
| `arena-callings-standing-and-ranks` (1294) | W12 entire paragraph contract (heading, 8×3 names, docs link, 6 categories, formula, stage gate, full-width) | 9 |
| `arena-season-full-width` (2903) — signature now `(doc)` | W18 2 missing paragraph literals | 2 |
| `arena-quick-nav` (2999) | W19 paragraph exists + 20-token paragraph loop | 2 |
| `race-favor-wave26` (4338) | W26 loss payout literal | 1 |

Carried = 2+1+8+1+2+1 = **15**; covered by existing surviving assertions = 25+28+1+23+8+15 = **100**; total = **115/115**.

## Wave-2 task

- **W2-PRUNE-93-01 — DONE (conditional on reviewer):** the six duplicated wave-paragraph tests are retired, 22 tests remain, mapping is 115/115 with 15 carries into existing checks. No new follow-up task was created by this worker.
- **Next queued (unchanged from audit, not started here):** W2-PRUNE-93-02 — `gamedevWaveGate.test.ts` roster-history relocation (12 tests / 259 lines) or the 21 dead-string negative pins; independent of this task.
- **Out of scope preserved:** `arenaPlayability.test.ts`, `docParityWorld.test.ts` `PURE_PINS`, `docParityRegistry.ts`, and all other 22 `arenaDocParity` tests were untouched.

## Confidence

- **High** on mapping completeness: every one of the 115 `assert.*` call sites in the six HEAD blocks was enumerated and tabulated; carries were added and executed (green) before deletion; the final suite/lint/standalone runs all pass.
- **High** on the 100 existing-coverage verdict: checked against exact registry entry `includes`/`patterns` for the same doc, plus executed engine checks and the `PURE_PINS` row — not bare literal grep.
- **High** on the line-count reconciliation: 1,447 − 354 (six tests) − 9 (dead imports, all no longer referenced by any remaining test) + 7 (header provenance note) = 1,091, inside the 1,093 ± 5 window. No helper or live import was removed; `git diff --numstat` shows 7 insertions (comment only) and 363 deletions.
- **Low** residual risk: carried paragraph checks remain literal `includes` parity assertions (same evidence style as before); they still need a manual doc+engine update when a wave paragraph is reworded, exactly as the retired tests did.
