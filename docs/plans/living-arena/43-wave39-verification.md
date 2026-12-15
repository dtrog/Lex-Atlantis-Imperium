# 43 · Wave 39 Verification — The Ludus Roll-Call + H1 ridicule-victim fix

Independent verification performed by `integrator` (task t16, attempt
`58137146-976c-46b2-8100-22c27a3b4286`) on 2026-12-15 between 19:22Z and 19:38Z, at
**HEAD `668326c`** plus a working tree that other teams were editing concurrently.

**Overall verdict: Wave 39's acceptance items PASS.** The arena-scoped snapshot passes lint,
1797 / 1797 unit tests and the production build; LA-42 passes on the GPU path (single run
4004 ms) and the full `LA-` regression passes **42 / 42** (292.6 s, log + JSON saved in
`tests/e2e/`). Two gates need the captain's attention and are recorded in §6, not hidden:

1. The **shared main working tree's full `npm run lint` and `npm test` were RED** at
   19:26:10Z because another team (governance-roadmap / lex-iteration-3) has in-progress edits
   in non-arena files (`strategyEngine.ts:2996` TS2345; `actionGating.test.ts:59` 17 !== 16).
   Wave 39's files are green when isolated from those edits (S1 below). This is **not a Wave 39
   defect**, but the merged tree is not green until that team lands its work.
2. Wave 39's latest refinements are **uncommitted** on top of `668326c` and were being edited
   while this verification started (`20:21:56–20:23:15` local, 19:21:56–19:23:15Z); my first
   gate run caught a mid-edit mismatch that the concurrent engineer fixed at 20:23:07 local.
   All later runs pass.

## 1. Verification subject and snapshots

| Snapshot | Content | Used for |
| :--- | :--- | :--- |
| **HEAD** | `668326c` ("test: add wave 39 QA source sha256 checksums"); contains Wave 39 in `fd16a3a`, Clean Sand in `21a2a07`, docs in `c99fce3` | base of every run |
| **S1** (isolated) | `git archive HEAD` → `/tmp/t16-verify`, then overlaid the Wave 39 working-tree files: `src/App.tsx`, `src/components/PolityView.tsx`, `src/game/arenaFallen(.test).ts`, `arenaGear(.test).ts`, `arenaLedger(.test).ts`, `arenaTraining(.test).ts`, `docParityRegistry(.test).ts`, `docs/arena-breeding-gambling.md`, `docs/gameplay-complete-guide.md`, `DOCUMENTATION.md`; `node_modules` symlinked from the repo | frozen gate run (§3) |
| **M1 / M2 / M3** | the shared main working tree at 19:22:39Z / 19:26:10Z / 19:31:37–19:37:07Z | in-place gates, LA-42, full LA |

S1 sha256 prefixes (full hashes in `/tmp/t16-isolated-sha.txt`; checked again at 19:37:27Z):

```
74950c9aa79796f2  src/game/arenaFallen.ts
e6745cb7caae0a8c  src/game/arenaGear.ts
3155aa77611264ce  src/game/arenaLedger.ts
7c58beb25b2cc5b4  src/game/arenaTraining.ts
71ad8ecc2e11f8a3  src/game/docParityRegistry.ts
6cc43d4d6e9e47cd  src/App.tsx
2f41f2fac6c76a6e  src/components/PolityView.tsx
```

Environment: macOS 27.2.1, 8 logical CPUs, 16 GB, Node v26.14.0, npm 11.21.3. The repo lives
at `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`; S1 was run at `/tmp/t16-verify`
(same files, clean of other teams' WIP).

### What changed concurrently (context, not Wave 39)

- **Wave 39's own follow-up edits** (uncommitted, mtime 20:21:56–20:23:15 local):
  `arenaFallen.ts` (hybrid-twin release now also covers the `hybrid:` → `beast:` direction and
  applies to loadouts, training and wounds), `arenaGear.ts` (`unequipArenaWeapon` strips the
  twin too; message), `arenaLedger.ts` (zero-bout careers read as `null`; boon via
  `arenaEpithetBoonForKey`), `arenaTraining.ts` (cap eviction tie = insertion order),
  `PolityView.tsx` (`arena-rollcall-boon-<key>` testid; `†` before the name), `App.tsx`
  (`unequip` toast only on failure), plus matching test/doc additions
  (`arenaFallen.test.ts`, `arenaGear.test.ts`, `arenaLedger.test.ts`,
  `arenaTraining.test.ts`, `docParityRegistry(.test).ts`, the three docs).
- **Other teams' in-flight edits** seen in `git status` during the window: `actionGating.ts`,
  `actionGating.test.ts`, `data.ts`, `strategyEngine.ts`, `types.ts`, `tavernEngine.ts`,
  `saveSystem.ts` (accusation/intercessio normalizers — NOT the `arenaWeaponLoadouts` line),
  `CouncilView.tsx`, `WarTableView.tsx`, `raceEngine.ts`, `cursusChampionship.ts`,
  `docs/zersetzung-and-propaganda.md`, `docs/reviews/improvement-sprint-3/`. These are why
  M2's full lint/test are red (§3).
- `App.tsx`, `PolityView.tsx` and `docParityRegistry.ts` changed again at 20:30:51 local
  (other teams adding Cursus/Council/WarTable surfaces) **before** the full LA run launched at
  20:32:03 local; the arena core files (`arenaLedger`, `arenaFallen`, `arenaGear`,
  `arenaTraining`) were unchanged from S1 through the end of the E2E run (hash check
  19:37:27Z: only those three files differ from S1).
- External unrelated process: PID 21055 `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader
  --build` was alive from ≈18:48:15Z through the whole window (not a teammate's run, not
  killed). Another team's verifier ran GPU LA filters 19:26–19:31:32Z (its own log
  `/tmp/wave39-verifier-e2e-full.log`: 42 / 42 pass).

## 2. Diff / scope review (item 1)

`git status` / `git diff` at 19:27Z: the Wave 39 changes are confined to the brief's arena
scope — `arenaLedger.ts` (+test, new), `arenaGear.ts`, `arenaFallen.ts`, `arenaTraining.ts`,
`arenaHonour.ts`, `arenaFoes.ts`, `arenaWounds.ts`, `saveSystem.ts` (one line: loadout
normalizer), `combatEngine.ts` (H1 guard in the `arenaFighters` loop, alongside Clean Sand's
`isLudusFighterKey`), `PolityView.tsx` (armory block + props), `App.tsx` (unequip handler),
`docParityRegistry(.test).ts`, `arenaShow.ts`/`arenaCleanSand.test.ts` (Clean Sand, other
task), `tests/e2e/living-arena.e2e.mjs` (LA-42 appended), docs. No new save field:
`CampaignState` additions visible in `types.ts` belong to the governance team's
accusation/intercessio work, not Wave 39 (`arenaLedger.ts` is a pure read; no new optional
campaign key is introduced by Wave 39).

No racing/office file was reverted by Wave 39: `raceEngine.ts`, `CouncilView.tsx`,
`WarTableView.tsx`, `cursusChampionship.ts` are modified only by other teams (untested here);
the parity registry order is `arena-fallen-wall` → `arena-clean-sand` →
`arena-ludus-roll-call` (Clean Sand preserved). **Caveat:** because everything is uncommitted
in one shared tree, "Wave 39's diff" can only be reviewed per-file; S1 reconstructs it
explicitly (`HEAD` + the 15 Wave-39 files).

**Verdict: PASS (scope stays arena-scoped; other teams' files intact/unreverted).**

## 3. Lint / test / build evidence (item 2)

Commands were run sequentially in each snapshot (`npm run lint` → `npm test` →
`npm run build`), logs in `/tmp/t16-*.log`.

| Snapshot | `npm run lint` | `npm test` | `npm run build` |
| :--- | :--- | :--- | :--- |
| **M1** shared tree, 19:22:39–19:23:12Z | exit **0** | exit **1** — tests 1797, pass 1796, **fail 1**, duration 31183.34 ms. Failing: *a fresh fall releases the fighter gear (+ hybrid twin), wounds and training marker after the wall snapshot* (`arenaFallen.test.ts:283:10`) — actual wounds kept `hybrid:beast_molossian_hound:split_brow`, expected only `slave:s1:black_eye`. **Mid-edit state**: the concurrent Wave-39 engineer rewrote `arenaFallen.ts` at 20:23:07 local (during the run) to add the hybrid twin to the remove set; passes afterwards. | exit **0** (built in 8.65 s) |
| **M2** shared tree, 19:26:10–19:27:08Z | exit **1** — `src/game/strategyEngine.ts(2996,31): error TS2345: Argument of type 'ImperialLaw \| undefined' is not assignable to parameter of type 'Pick<ImperialLaw, "constitutional" \| "id"> \| null \| undefined'` (governance team's WIP; not an arena file) | exit **1** — tests 1797, pass 1796, **fail 1**, duration 42823.78 ms. Failing: *every gated action maps to an office* (`actionGating.test.ts:59:10`, `17 !== 16`, actual 17, expected 16) — governance team's WIP; not an arena test. | exit **0** — vite 8.4.0, `✓ 197 modules transformed`, `dist/assets/index-DYJaLFcD.css 134.73 kB`, `dist/assets/index-BKPO0esT.js 2,955.12 kB`, `✓ built in 3.67s` (only the pre-existing >500 kB chunk advisory) |
| **S1** isolated Wave-39 snapshot, 19:27:45–19:28:48Z | exit **0** — `tsc --noEmit`, no diagnostics | exit **0** — `ℹ tests 1797` · `ℹ pass 1797` · `ℹ fail 0` · `ℹ cancelled 0` · `ℹ skipped 0` · `ℹ todo 0` · `ℹ duration_ms 42150.597084`; every `✔` line = 1797 | exit **0** — `✓ 197 modules transformed`, `dist/index.html 1.41 kB`, `dist/assets/index-BoX9QUH_.css 133.98 kB`, `dist/assets/index-CzWHtJge.js 2,951.30 kB`, `✓ built in 3.68s` |

Note: the test count grew from the **1794** quoted in plan 42 to **1797** because the
concurrent Wave-39 engineer added tests after t15 reported (arenaLedger 6, arenaFallen 12,
arenaGear 13, arenaTraining 11 test cases at S1; targeted arena suites + `docParityRegistry`
all pass inside the 1797).

Relevant passing S1 test titles (from `/tmp/t16-iso-test.log`):
`arenaLedger returns one entry per living roster fighter in arenaTrainingOptions order`,
`arenaLedger is pure: it does not mutate the campaign and repeated calls deep-equal`,
`H1 — a fallen ridicule victim writes no career, wound or Wall name and adds no fervor`,
`ridicule-bout victims (ally:bout_*) never enter careers, the wall or wounds`,
`buildCombatOutcome leaves ally_bout_* ridicule units out of the arena fighter report`,
`unequipArenaWeapon strips only the chosen loadout and refuses unfitted or unknown keys`,
`unequipArenaWeapon strips the beast:/hybrid: twin fitting in both directions`,
`normalizeArenaWeaponLoadouts keeps only known kinds and weapon ids and drops corrupt shapes`,
`normalizeArenaWeaponLoadouts caps at 64 valid entries and corrupt leading rows never evict valid ones`,
`normalizeArenaTraining skips corrupt leading rows instead of evicting valid entries behind them`,
`trainArenaFighter at the 64-key cap evicts the oldest cycle so the fresh marker survives normalization`,
`arenaTrainingOptions requires the active beast to be tamed (legacy corrupt saves only)`,
`normalizeArenaCareers validates before capping…`, `normalizeArenaRivals validates before capping…`,
`normalizeArenaWounds validates before capping…`, `normalizeArenaFallen skips corrupt leading rows…`,
`doc parity: arena-ludus-roll-call`.

**Verdict: PASS for Wave 39 (S1: lint 0, 1797/1797, build 0). Shared-tree full gate at M2:
FAIL — external concurrent edits (see finding V39-F1).**

## 4. E2E evidence (item 3)

Contention checks before each attempt: `pgrep -fl 'run-e2[e]\.mjs|captur[e]-'`,
`pgrep -f 'headless=new|--headless'`, `uptime`.

| Attempt | Command | Time (UTC) | Result | Evidence |
| :--- | :--- | :--- | :--- | :--- |
| Other team's verifier (context only, not mine) | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-" --json=/tmp/wave39-verifier-e2e-full.json` | ended 19:31:32Z | **42 / 42 PASS** | `/tmp/wave39-verifier-e2e-full.log` tail: `Total: 42/42 passed, 0 failed`, `E2E_FULL_EXIT=0` |
| **LA-42 single, GPU** (mine, M3) | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-42" --json=/tmp/t16-la42-gpu.json` (no `--swiftshader`) | 19:31:37–19:31:55Z | **PASS 1 / 1**, exit **0**; LA-42 **4004 ms**, total 6.4 s | banner `tiers=1, swiftshader=false, build=false, tests=1`; `[1/1] PASS LA-42 [T1|LA|living_arena] (4004ms)`; saved copies `tests/e2e/wave39-la42-verify-gpu.log` / `.json` |
| **Full LA regression, GPU** (mine, M3) | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-" --json=tests/e2e/wave39-la-final-gpu.json > tests/e2e/wave39-la-final-gpu.log 2>&1` (no `--swiftshader`) | 19:32:03–19:37:07Z | **PASS 42 / 42**, exit **0**, **292.6 s** | `tests/e2e/wave39-la-final-gpu.log` + `.json` |

Full-run details (from `tests/e2e/wave39-la-final-gpu.json`, cross-checked against the log):
`timestamp 2026-12-15T19:36:56.264Z`, `swiftshader=false`, `totalDurationMs=292599`,
`total=42`, `passed=42`, `failed=0`, ids LA-01 … LA-42, **no result carries an `error`**.

```
[37/42] PASS LA-37 [T1|LA|living_arena] (3669ms)
[39/42] PASS LA-39 [T1|LA|living_arena] (2831ms)
[40/42] PASS LA-40 [T1|LA|living_arena] (1745ms)
[41/42] PASS LA-41 [T1|LA|living_arena] (3968ms)
[42/42] PASS LA-42 [T1|LA|living_arena] (4034ms)
=== E2E Summary ===
Total: 42/42 passed, 0 failed (292.6s)
  Tier 1: 42/42 passed (0 failed)     living_arena: 42/42 passed (0 failed)
```

LA-42's flow as executed (spec at `tests/e2e/living-arena.e2e.mjs:12997`): reset + boot →
seed autosave (active beast at `combatXp 90`, `gladius` fitted, `rib_wrap` wound, 2W/4B career;
ghost `slave:gone_daga` with loadout, wound, training marker, 1W/3B career and fallen record) →
load autosave → Polity → Arena → `arena-roll-call` renders → assert beast chip shows *the
Scarred*, `+1 attack, +2 spectacle, +2 fervor`, `Arena Gladius`, `Cracked Ribs`, `Lv 1`,
`90/100 XP`, `2W/4B`; ghost absent from Roll-Call, *Currently fitted* and *Wounds & the
Medicus* (no Medicus button for it); Daga's chip shows `fallen`, snapshot *the Shamed*, `1W/3B`
and no `arena-boon-slave:gone_daga`; beast keeps `arena-boon-beast:*` and a `Strip` button →
click `arena-unequip-beast:<id>` → poll autosave until `arenaWeaponLoadouts[petKey]` is absent →
assert `arena-fitted-beast:*` gone and chip reads `bare` without `Arena Gladius` →
`clearErrorsAndAssertClean('LA-42')`. Passed at 4004 ms (single) and 4034 ms (full), `error=null`.

**Host-contention caveat:** the host was **not strictly quiet**: external PID 21055 (full
tier-1 SwiftShader `--build`, started ≈18:48:15Z) stayed alive for the whole window (load
averages 14–54 on 8 CPUs), and another team's GPU LA run overlapped my wait. Both GPU runs
still passed with zero failures. The task's "quiet-host 42/42" is therefore satisfied in
result, with the contention documented rather than hidden.

**Verdict: LA-42 PASS (GPU, 4004 ms / 4034 ms). Full LA regression PASS 42 / 42 in 292.6 s
(GPU, contended host).**

## 5. Acceptance checklist — per-item verdicts

Checklist from `docs/plans/living-arena/41-next-iteration-brief.md` §c "Acceptance checklist"
plus the captain's H1 amendment and the t15 refinements.

| # | Item | Verdict | Evidence |
| :--- | :--- | :---: | :--- |
| 1 | `arenaLedger` / `arenaLedgerEntry` exist and match API/rules | **PASS** | `src/game/arenaLedger.ts:33-50` (`ArenaLedgerEntry`), `:56-90` (one entry per living `arenaTrainingOptions` fighter, wall keys skipped at `:61`, career null when absent/0 bouts, boon via `arenaEpithetBoonForKey` `:83`, weapon via `arenaWeaponForFighter`, active wounds in save order `:58,85`), `:93-99` (`arenaLedgerEntry` null for unknown/empty/fallen). Tests: `arenaLedger.test.ts` (6) pass in S1; LA-42 asserts the live chip. |
| 2 | Fresh fall releases gear (incl. hybrid twin), wounds, training after the wall snapshot; no-ops same reference; others untouched | **PASS** | `src/game/arenaFallen.ts:83-141` `pruneFallenFighterState` — remove set expanded to both `beast:`↔`hybrid:` twins `:93-97`, applied to loadouts `:99-109`, training `:111-121`, wounds `:123-132`; same reference when nothing changed `:134`. `recordArenaFallen` `:151-187` builds the wall snapshot (byname `:167-171`) and prunes fresh keys after `:179-186`; no fresh fall / no report returns `:153,178`. Tests in `arenaFallen.test.ts` (12) pass in S1, including the test that failed mid-edit at M1 and the hybrid-twin release. |
| 3 | Roll-Call panel with chips + empty state; equip dropdown, *Currently fitted*, *Wounds & the Medicus* living-only; Strip works & persists; Roll of Honour fallen marker + snapshot byname + no boon | **PASS** | `src/components/PolityView.tsx:5315-5384` panel (`arena-roll-call`, heading, chips `arena-rollcall-<fighterKey>` with name/byname/boon `arena-rollcall-boon-<key>`/weapon or `bare`/wounds with cycles/`Lv N · XP/next XP`/`W/B`/`trained this cycle`; empty state string present). Equip options from `arenaLedger(campaign)` `:5387`. *Currently fitted* `:5453-5490` iterates `arenaLedger(...).filter(entry => entry.weapon)` with `Strip` button `arena-unequip-<fighterKey>` `:5475-5476`. *Wounds & the Medicus* `:5492-5541` iterates living ledger entries only. Roll of Honour `:5542-5605`: fallen keys from `arenaFallenKeySet`, `†`, snapshot byname `snapshotByname`, `· fallen` span `arena-career-fallen-<key>`, boon span only when not fallen. `App.tsx:3031-3038` handler calls `unequipArenaWeapon(prev, key)` and stores `res.state` (autosaved; toast only on failure). Live proof: LA-42 GPU PASS (§4) — panel renders, ghost absent from all three living panels, Daga shows fallen/the Shamed/1W/3B with no boon, Strip removes the fitted chip and persists to the autosave, chip returns to `bare`. |
| 4 | `unequipArenaWeapon` + `normalizeArenaWeaponLoadouts` exist and are wired at `saveSystem.ts` | **PASS** | `src/game/arenaGear.ts:414` exports `ArenaArmoryResult`; `:203-222` `normalizeArenaWeaponLoadouts` (plain object only, `<kind>:<id>` with kind `beast|hybrid|spouse|child|slave|ally`, non-empty id, value a known `ArenaWeaponId`, validate-then-cap 64); `:491-517` `unequipArenaWeapon` (empty/unfitted → same reference + `ok:false`; otherwise a copy without only that key, plus the twin pair when either `beast:`/`hybrid:` is present). Wiring: `src/game/saveSystem.ts` `arenaWeaponLoadouts: (value) => normalizeArenaWeaponLoadouts(value)` — at line **1072** when re-checked at 19:38:17Z, line **1067** when first checked at 19:37Z, and 1027 in the brief: the line drifts as other teams insert lines earlier in the same file (their `saveSystem.ts` edits at 20:25:27 and later are accusation/intercessio normalizers, not this assignment). The assignment itself is unchanged from HEAD; verified by grep. Tests: gear tests (13) + LA-42 Strip persistence pass. |
| 5 | Validate-then-cap normalizers and capped training write hold; round-trip tests pass | **PASS** | `arenaTraining.ts:56-68` (cap check `:60` after validating), `arenaHonour.ts:106-134` (`:110`), `arenaFoes.ts:118-151` (`:122`), `arenaWounds.ts:122-151` (`:126`), `arenaFallen.ts:32-63` (`:37`) — each `if (out.length >= LIMIT) break;` before validation so corrupt leading rows never evict valid ones. `trainArenaFighter` `arenaTraining.ts:152-215`: normalizes the map first `:194`, at the 64-key cap with a new key evicts the oldest cycle (`:196-203`, comment ties = insertion order), writes the fresh marker `:204`. Tamed check `arenaTraining.ts:80` (`pet.tamed === true`). All round-trip/eviction/tamed tests pass in S1. |
| 6a | H1: ridicule victims (`ally_bout_*` units / `ally:bout_*` keys) never enter careers, wounds, fallen | **PASS** | `src/game/combatEngine.ts:3231-3234` skips non-Ludus keys and `ally:bout_*`/`ally_bout_*` before pushing `arenaFighters`; defensive guards in `arenaHonour.ts:153-154` (`recordArenaCareers`), `arenaFallen.ts:161-163` (`recordArenaFallen`), `arenaWounds.ts:246-248` (`planArenaWounds`). Tests pass in S1: `H1 — a fallen ridicule victim writes no career, wound or Wall name and adds no fervor`, `ridicule-bout victims (ally:bout_*) never enter careers, the wall or wounds`, `buildCombatOutcome leaves ally_bout_* ridicule units out of the arena fighter report`. |
| 6b | `npm run lint` clean; `npm test` green; `npm run build` green | **PASS (Wave 39, S1) / shared-tree full gate FAIL at M2 (external WIP)** | §3: S1 lint exit 0, 1797/1797 pass exit 0, build exit 0. Shared working tree M2: lint exit 1 (`strategyEngine.ts:2996`, governance WIP), test 1796/1797 (1 fail `actionGating.test.ts:59`, governance WIP), build exit 0. See V39-F1. |
| 7 | New parity row + updated `includes`; docs landed; registry tests green | **PASS** | `src/game/docParityRegistry.ts:2537` row `arena-ludus-roll-call` (doc `docs/arena-breeding-gambling.md`, owner `src/game/arenaLedger.ts`) with the brief's includes plus `arenaEpithetBoonLabel` testid, release sentence, H1 sentence and empty-state sentence; `arena-clean-sand` row preserved before it, `arena-fallen-wall` before that. Docs anchors: `docs/arena-breeding-gambling.md:460` subsection "The Ludus Roll-Call — one roster, one story (Wave 39)" (through the release/Strip/H1/save-hygiene paragraphs at 464–472), `docs/gameplay-complete-guide.md:450`, `docs/feature-overview-good-and-evil.md:143`, `DOCUMENTATION.md:52,174`, plan `docs/plans/living-arena/42-wave39-ludus-roll-call.md`. Registry tests: `docParityRegistry.test.ts` includes the `arena-ludus-roll-call` engine/source/doc pins; `✔ doc parity: arena-ludus-roll-call` passes in S1 (1797/1797 includes all parity rows). |
| 8 | LA-42 passes on GPU without `--swiftshader`; full `LA-` regression 42 / 42 | **PASS (contended host, GPU path)** | §4: LA-42 single 1/1 PASS 4004 ms (total 6.4 s, exit 0); full LA 42/42 PASS 292.6 s (exit 0), log/JSON `tests/e2e/wave39-la-final-gpu.{log,json}`; LA-42 4034 ms in the full run. External SwiftShader PID 21055 alive throughout; recorded as contention. |

## 6. Findings and residuals

No **Wave-39 code defect** was found. The following are recorded for the captain; V39-F1 is a
release gate issue owned by another team, not by Wave 39.

- **V39-F1 — Shared-tree lint/test RED from another team's in-flight work (severity: high for
  release, NOT a Wave 39 defect).** At 19:26:10Z `npm run lint` exits 1 at
  `src/game/strategyEngine.ts:2996` (`TS2345`, `ImperialLaw | undefined` vs
  `Pick<ImperialLaw, "constitutional" | "id">`), and `npm test` fails 1 of 1797 at
  `src/game/actionGating.test.ts:59` (`17 !== 16`). The failing files
  (`actionGating.ts/.test.ts`, `data.ts`, `strategyEngine.ts`, `types.ts`, `saveSystem.ts`
  accusation/intercessio hunks, plus `CouncilView.tsx`, `WarTableView.tsx`, `raceEngine.ts`,
  `tavernEngine.ts`, `cursusChampionship.ts`) are modified by governance-roadmap /
  lex-iteration-3 / other teams, not by Wave 39. **Required fix:** those teams finish and land
  their work; the release manager must re-run `npm run lint`, `npm test`, `npm run build` on
  the merged tree before committing. Wave 39's isolated S1 is green.
- **V39-F2 — Wave 39 refinements are uncommitted and were edited during verification
  (severity: medium, process).** `git status` on top of `668326c` shows the arena files,
  `App.tsx`, `PolityView.tsx`, `docParityRegistry.ts`, docs and plan 42 uncommitted; the
  concurrent Wave-39 engineer edited `arenaFallen(.test).ts` and the other arena files at
  20:21:56–20:23:15 local. My first in-place run (M1) caught the transient mismatch at
  `arenaFallen.test.ts:283` (hybrid wound row left behind) which their 20:23:07 edit fixed.
  **Required action:** the Wave 39 owner/release manager commits the arena-scoped diff and
  records the final HEAD; reviewers should review the working-tree arena diff, not only
  `fd16a3a`. Re-verify final HEAD after other teams' edits to `App.tsx` / `PolityView.tsx` /
  `docParityRegistry.ts` (they changed again at 20:30:51 local; the full GPU LA run launched
  after that and still passed 42 / 42).
- **V39-F3 — Cosmetic message in `unequipArenaWeapon` legacy twin-only case (severity: low).**
  `src/game/arenaGear.ts:504-510`: `fitted = loadouts[loadoutKey]` is `undefined` when the
  requested `beast:<id>` key is absent but its legacy `hybrid:<id>` twin is present; the
  function correctly removes the twin and returns `ok:true`, but `message` reads
  `Stripped undefined from beast:<id>.` (`getArenaWeapon(undefined)` → `undefined`,
  `arenaGear.ts:169-171`). Not user-visible because `App.tsx:3035` only toasts when
  `!res.ok`. **Required fix (optional, non-blocking):** read the weapon from
  `loadouts[present[0]]` for the message. No functional effect; no test asserts the message.
- **V39-F4 — Tie-break wording drift (severity: low, docs).** Brief §c line 50 and plan 42 line
  46 say the cap eviction tie is "key order"; the final code (`arenaTraining.ts:199-201`)
  evicts the first-inserted key (JS object insertion order, deterministic and preserved by
  `normalizeArenaTraining`), and the test pins that. **Required fix:** align plan 42's wording;
  no code change needed.
- **V39-F5 — Stale counts/line refs for reviewers (severity: info).** Plan 42 quotes "1794 /
  1794" and `saveSystem.ts:1027`; at S1 the suite is **1797 / 1797** (tests added by the
  follow-up edits) and the wiring was at `saveSystem.ts:1067`→**1072** during this closeout
  (other teams kept inserting lines earlier in that file). The brief's "67 / 67 targeted" was not re-run separately; the whole
  S1 suite (including all arena and parity tests) is 1797 / 1797.
- **V39-F6 — Host was not quiet (severity: info).** External PID 21055 (full tier-1
  `--swiftshader --build`, started ≈18:48:15Z, not a teammate's) ran for the entire window;
  another team's verifier ran GPU LA filters until 19:31:32Z. My LA-42 (4004 ms) and full LA
  (42 / 42, 292.6 s) still passed on the GPU path. No quiet-host SwiftShader re-run was made
  (none was requested for Wave 39); the external process was not touched or killed. Load
  averages were 14–54 on 8 CPUs during the runs.

## 7. Artifacts and commands run

- `tests/e2e/wave39-la-final-gpu.log` / `tests/e2e/wave39-la-final-gpu.json` — my full LA run
  (42 / 42, 292.6 s, `swiftshader=false`, timestamp 2026-12-15T19:36:56.264Z).
- `tests/e2e/wave39-la42-verify-gpu.log` / `.json` — my single LA-42 GPU run (1 / 1, 4004 ms,
  total 6.4 s, exit 0).
- Logs in `/tmp`: `t16-lint.log` + `t16-test.log` + `t16-build.log` (M1), `t16-lint2.log` +
  `t16-test2.log` + `t16-build2.log` (M2), `t16-iso-lint.log` + `t16-iso-test.log` +
  `t16-iso-build.log` (S1), `t16-isolated-sha.txt`, `t16-la-final.exit`.
- Isolated snapshot directory `/tmp/t16-verify` (HEAD `668326c` + Wave 39 files; disposable).

Commands (all run from the repo root unless noted):

```
npm run lint                 # M1 exit 0; M2 exit 1 (strategyEngine.ts:2996); S1 exit 0
npm test                     # M1 1796/1797 exit 1 (arenaFallen mid-edit); M2 1796/1797 exit 1 (actionGating); S1 1797/1797 exit 0
npm run build                # M1 exit 0; M2 exit 0; S1 exit 0
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-42" --json=/tmp/t16-la42-gpu.json    # exit 0, 1/1 PASS
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-" --json=tests/e2e/wave39-la-final-gpu.json > tests/e2e/wave39-la-final-gpu.log 2>&1   # exit 0, 42/42 PASS
```
