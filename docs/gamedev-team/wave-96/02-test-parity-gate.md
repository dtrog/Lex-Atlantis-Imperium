# Wave 96 — parity-gate Review: `test:parity` wired into the standing verification gate

Seat: parity-gate (Wave-96) · task-50 · W2-TEST-95-01 · 2026-12-24 · no commit.

## Verdict

**PASS — W2-TEST-95-01 is complete and independently evidenced.** `npm run --silent test:parity` exits 0, emits exactly one JSON document on stdout with `summary.ok: true` (`files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 missingFiles=0 extraFiles=0 problems=0`) and the human one-liner + `PARITY OK` on stderr. The command is now named in both the seat skill and the gamedev-team checklist, and `npm run wave:check` runs it by default whenever the checker and its committed manifest exist under `--root`, failing the gate on a red run. Both negative proofs passed and were byte-identically restored: deleting one CASES row from a consolidated test file gives exit 1 naming the file and the four compound diffs, and an unregistered `src/game/*.test.ts` gives exit 1 naming it under `extraFiles`. Standing checks after all edits: `npm test` 258/258 pass (0 fail, 13.6 s), `npm run lint` exit 0, `gamedevWaveGate.test.ts` 12/12 cases, wave-95 `wave:check` PASS with `parity: PASS`. The manifest was not touched (sha256 `579cc920…c89909`).

## Evidence inspected

- `scripts/test-parity.mjs` (188 lines), `scripts/consolidate-tests.mjs` (740 lines), `scripts/test-parity-manifest.json` — checker contract, tokenizer/CASES parsing, `summary` shape, frozen baseline `files=258 … nameChecks=2620`.
- `package.json` — script table; added `test:parity` at line 18 right after `test`.
- `scripts/gamedev-wave.mjs` (293 lines after edit) — report gate, `REQUIRED_HEADINGS`/`EXPANDED_HEADINGS`, Wave-2 title uniqueness, local-link check, `--json` shape, `--root` fixture path.
- `src/game/gamedevWaveGate.test.ts` (read only, not edited) — 12 gate cases spawned with `--root <tmpdir> --json`.
- `docs/gamedev-team/README.md` (Gate bullet, toolkit list, After-the-wave checklist item 4) and `.agents/skills/lex-gamedev-team/SKILL.md` (lifecycle step 5, Verification gates).
- `docs/gamedev-team/wave-95/*.md` (5 reports, used as the real-tree positive gate) and `docs/gamedev-team/LEARNINGS.md` (policy: never refresh parity manifest to green a red run).

Files changed (sha256 before → after; tracked diffstat 4 files, +98 −7):

| File | Change | sha256 before → after |
| --- | --- | --- |
| `package.json` | added `"test:parity": "node scripts/test-parity.mjs --json"` | `955cc8b7…44094` → `540d5fa1…14992` |
| `scripts/test-parity.mjs` | `--json` keeps JSON as the only stdout; summary, per-file detail and `PARITY OK`/`PARITY FAILED` now go to stderr; exit code logic unchanged | `686e117c…153c` → `76f30e10…72f66` |
| `scripts/gamedev-wave.mjs` | parity step spawned for `--root` when checker+manifest exist; `parity` added to JSON and human output; `--no-parity` opt-out, `--parity` opt-in; red run appended to `issues` | `e5ab28ab…0f5` → `b1dfb5fb…2e76` |
| `.agents/skills/lex-gamedev-team/SKILL.md` | step 5 + Verification gates: after `npm test` run `npm run --silent test:parity`; gate and parity contracts documented | `4f08db9d…18e1` → `1dc57025…c682` |
| `docs/gamedev-team/README.md` | Gate bullet notes parity step; new Test parity toolkit bullet; checklist item 4 adds parity + `problems=0` | `91834344…1a14` → `e6ac4848…7043` |
| `scripts/test-parity-manifest.json` | **unchanged** | `579cc920377211a891935158dae29cc12c38b7ac268ccc08669f68b369c89909` |

No edits were made under `src/`, `tests/`, or to the manifest. After the negatives all 258 `src/game/*.test.ts` hashes match the pre-probe snapshot (`diff` empty), i.e. no task-49 drift during this seat.

Exact positive outputs:

- `npm run --silent test:parity` → exit 0; stdout parses as JSON (`summary.ok=true`, `rows.length=258`); stderr:
  `files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 missingFiles=0 extraFiles=0 problems=0`
  `PARITY OK`
- `node scripts/test-parity.mjs` (human mode) → same two lines, exit 0.
- `npm run --silent wave:check -- --wave 95 --implementation --require-synthesis` → exit 0:
  `gamedev-wave check · wave 95 · PASS`, `reports: 5 checked · missing: 0 · issues: 0`,
  `parity: PASS · files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 missingFiles=0 extraFiles=0 problems=0`.
- `node scripts/gamedev-wave.mjs --wave 95 --implementation --require-synthesis --parity --json` → exit 0; `ok=true`, `parity={ran:true, ok:true, exitCode:0, files:258, raw:"24750/24750"}`.
- `… --no-parity --json` → exit 0; `ok=true`, `parity={ran:false, ok:null, reason:"skipped by --no-parity"}`.
- `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` → 1 test, 12 cases pass, 0 fail.
- `npm run lint` → exit 0 (`./node_modules/.bin/tsc --noEmit`, no diagnostics).
- `npm test` → exit 0, 14 s wall: `tests 258 / pass 258 / fail 0 / cancelled 0 / skipped 0`, `duration_ms 13649.314208`.

## Findings

| ID | Sev | Finding | Resolution |
| --- | --- | --- | --- |
| PG-01 | P1 | `--json` printed the human summary to stdout before the JSON document, so `npm run --silent test:parity` emitted `files=258 …` + `PARITY OK` + JSON and could not be piped to a JSON parser. | Fixed in `scripts/test-parity.mjs`: under `--json` stdout is the single JSON document; summary, per-file detail and status line move to stderr. JSON shape (`{summary, rows}`) is unchanged. |
| PG-02 | P1 | `wave:check` validated report structure only; a red parity run could still produce a green gate. | Fixed in `scripts/gamedev-wave.mjs`: when `scripts/test-parity.mjs` + `scripts/test-parity-manifest.json` exist under `--root`, the gate spawns the checker, records `parity: {ran, ok, exitCode, summary}` in `--json`, prints a parity line, and appends a failure to `issues` → exit 1. Fixtures/historical roots without the checker or manifest skip parity (gate self-tests stay green); `--no-parity` opts out; `--parity` requires it and fails when missing. |
| PG-03 | P2 | The standing checklist and skill did not name the parity command. | Fixed: SKILL lifecycle step 5 and both Verification gates bullets, README Gate bullet, Test parity toolkit bullet, checklist item 4 now name `npm run --silent test:parity` (exit 0, `summary.ok: true`, `problems=0`). |
| PG-04 | P2 | The gate's parity branch has no permanent unit assertions; it is evidenced only by the fixture runs below. `src/game/gamedevWaveGate.test.ts` is out of this seat's write scope, and adding cases would shift the frozen baseline. | Open follow-up — Wave-2 task W2-PARITY-96-01 with lead-approved baseline handling. |
| PG-05 | P3 | `npm run test:parity` without `--silent` interleaves npm's banner on stdout; only `--silent` stdout is pure JSON. `node scripts/test-parity.mjs --json` is always pure JSON. | Documented; automation should call `npm run --silent test:parity` (as written in SKILL/README). |
| PG-06 | P3 | Parity is a census: adding a legitimately new `src/game/*.test.ts` or new assertions will show as drift until the baseline is re-approved. | Expected; docs forbid refreshing the manifest to green a red run. task-49 caused no drift in this window (hashes identical). |

Negative proofs (each temporary edit restored and verified):

1. **Removed CASES row** — from `src/game/asceticEngine.test.ts` (last row, `W2-PK-01: the three vows are exported with stable ids, costs, and Auctoritas values`, 549 bytes). `npm run --silent test:parity` → **exit 1**; stderr:
   `files=258 raw=24746/24750 lexical=24746/24750 nameChecks=2620 missingFiles=0 extraFiles=0 problems=1`
   `  - src/game/asceticEngine.test.ts: raw assertions 194 != baseline 198; lexical assertions 194 != baseline 198; CASES entries 14 != baseline logical cases 15; case name missing or reduced (0/1): "W2-PK-01: the three vows are exported with stable ids, costs, and Auctoritas values"`
   `PARITY FAILED`
   JSON `summary.problems` carries the same four strings for that file, `ok=false`. Restore: sha256 `371e2729…fd41a` before, `e4fff591…c5a9` while edited, `371e2729…fd41a` after (`cmp` byte-identical to backup; only pre-existing uncommitted Wave-95 conversion diff in git).
2. **Unregistered test file** — temporarily created `src/game/__wave96_parity_probe__.test.ts` (87 bytes). `npm run --silent test:parity` → **exit 1**; stderr:
   `files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 missingFiles=0 extraFiles=1 problems=0`
   `  - unregistered test file: src/game/__wave96_parity_probe__.test.ts`
   `PARITY FAILED`
   JSON `summary.extraFiles=["src/game/__wave96_parity_probe__.test.ts"]`, `ok=false`. Probe removed; `ls src/game/*.test.ts | wc -l` = 258; snapshot hash diff empty.
3. **Gate fails on a red parity run** — fixture root `/tmp/wave96-gatefx` with copies of the wave-95 reports plus a stub `scripts/test-parity.mjs` (prints `ok:false`, `missingFiles:["src/game/gone.test.ts"]`, `problems:[{file:"src/game/asceticEngine.test.ts", problems:["raw assertions 194 != baseline 198"]}]`, exit 1). `node scripts/gamedev-wave.mjs --wave 95 --implementation --require-synthesis --root /tmp/wave96-gatefx` → **exit 1**, `issues: 1`, `parity: FAIL · files=258 raw=24746/24750 … missingFiles=1 extraFiles=0 problems=1`, and the only issue is `parity: test-parity.mjs exited 1 — missing test file src/game/gone.test.ts; src/game/asceticEngine.test.ts: raw assertions 194 != baseline 198`. All report checks stayed `ok`, so parity alone flipped the gate.
4. **Skip / require semantics** — fixture root `/tmp/wave96-gatefx-noscripts` without checker or manifest: default → exit 0, `ok:true`, `issues:[]`, `parity={ran:false, ok:null, reason:"checker or manifest not present under root"}`; with `--parity` → exit 1, the only issue is `parity: --parity was requested but scripts/test-parity.mjs or scripts/test-parity-manifest.json is missing under root` and `parity.ok=false`.

## Wave-2 task

### W2-PARITY-96-01 — Pin the wave-check parity branch with dedicated unit assertions

- Owner: Testing/redteam seat (Wave 97); files: `src/game/gamedevWaveGate.test.ts` (new cases) and `scripts/test-parity-manifest.json` (only the lead-approved baseline bump for the added assertions; any new test **file** also needs a manifest entry or parity's `extraFiles` census will reject it).
- Scope: add gate cases using `--root` fixtures that assert (a) a stub red `scripts/test-parity.mjs` turns `wave:check` into exit 1 with exactly one `parity:` issue and `--json` `parity.ok=false`, (b) a root without checker+manifest skips parity with `ran:false, ok:null` and stays exit 0, (c) `--parity` on that root fails with the "requested but … missing" issue, (d) `--no-parity` on the real-style root returns `ok:true, ran:false`, (e) a stub that prints non-JSON on stdout fails with the "produced no JSON summary" issue. Keep existing 12 gate cases untouched and passing.
- Acceptance: `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` passes with the new cases; `npm test` remains 0 fail; `npm run --silent test:parity` exits 0 with `summary.ok: true` after the manifest bump is reviewed and approved by lead; the manifest diff contains only the added counts/logical cases for `gamedevWaveGate.test.ts`; `npm run lint` exit 0; `npm run --silent wave:check -- --wave 95 --implementation` still PASS. Rollback: revert the added cases and the single manifest baseline entry in one commit.

## Confidence

**High** on the `test:parity` command contract, the documentation wiring, and parity's detection power: direct before/after command output, exit codes, JSON parses, and sha256-verified restoration after both negative proofs. **Medium-high** on the gate default-on behaviour: it is exercised on the real wave-95 tree and four fixture runs (red, skip, require, no-parity) with clean, isolated issues, but the branch has no permanent unit assertion yet (PG-04) and the wave-96 gate as a whole cannot be validated until the remaining 15 seat reports and `00-synthesis.md` exist.

Unverified:
- Full wave-96 `wave:check` pass (only `02-test-parity-gate.md` exists at the time of writing; the gate correctly reports the other seats missing).
- `npm run build` / E2E were not run: no runtime code or assets were touched (docs + scripts + package.json script entry only).
- No consumer other than `wave:check` was found reading `test-parity.mjs --json` stdout; the changed stream split was checked only against this repo's scripts.

Files written by this seat: `package.json`, `scripts/test-parity.mjs`, `scripts/gamedev-wave.mjs`, `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/README.md`, `docs/gamedev-team/wave-96/02-test-parity-gate.md`. Manifest untouched, no commit.
