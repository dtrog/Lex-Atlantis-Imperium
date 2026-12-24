# Wave 99 — Gate Contract Review

## Verdict

PASS for lane C's scoped change (W2-HARNESS-REPORT-CONTRACT-01): full review waves now fail closed on a stub report, while the gate's historical waves and `--implementation` mode keep their content pass. The gate unit test exits 0 with 18 cases (six new rows), `node --check` exits 0, `npm run lint` exits 0, Waves 87/91/97/98 pass the content gate with 0 issues, and the stub fixture exits 1 naming the five missing contract clauses. Full-wave invocations currently exit 1 only at the parity stage because other lanes changed test counts and the lead-owned manifest is not refreshed yet; `--no-parity` isolates the content result. `npm test` is not green at this report's write time for the same reason: the two failures are in peer-lane suites, not in the gate suite or any lane C file (details below).

## Evidence inspected

- `docs/gamedev-team/wave-98/00-synthesis.md:22` and `:117–135` — accepted item 7, objective, scope and acceptance.
- `docs/gamedev-team/wave-98/10-deepseek-harness.md:83`, `:107`, `:131–158` — H-01 stub reproduction and the full W2 contract brief.
- `scripts/gamedev-wave.mjs` (original 293 lines): `:84–87` headings, `:122` original `expandedWave`, `:139–189` per-report loop, `:167` original case-insensitive placeholder regex, `:185–186` old line warning. Post-change anchors: `:101–106` constants, `:109–114` quote/code strip, `:194–216` contract checks, `:231–237` length warning.
- `src/game/gamedevWaveGate.test.ts:47–70` shared `report()` fixture, `:93–104` helpers, `:268–400` six new CASES rows, `:413` single registered test now named `gamedevWaveGate.test.ts — 18 cases`.
- `docs/gamedev-team/README.md:50–53` (Wave-8 row joined back to its table), `:69` gate bullet, `:70` parity one-liner.
- `.agents/skills/lex-gamedev-team/SKILL.md:97`, `:100`, `:106–116` report contract wording now naming the machine-enforced clauses.
- Real report corpora read by the gate: `docs/gamedev-team/wave-87/19*.md` (19 seats), `wave-91` (16 seats + `00-synthesis.md`), `wave-97` (9 files under `--implementation`), `wave-98` (16 seats + `00-synthesis.md`).
- Tie-breaker evidence: `wave-91/10-deepseek-harness.md:78` and `wave-98/10-deepseek-harness.md:46,48,83,85,133` quote the unfilled phrases inside backticks/double quotes; a raw phrase scan would make Wave 98 fail, so the phrase check runs after stripping inline code and quoted spans.

## Findings

- **F-01 — Contract gate implemented.** `scripts/gamedev-wave.mjs:101–106` adds `EVIDENCE_ANCHOR`, `UNVERIFIED_WORD`, `READ_ONLY_FOOTER`, `PLACEHOLDER_MARKER`, `PLACEHOLDER_TEMPLATE`, `UNFILLED_PHRASE`; `:109–114` adds `stripQuotedAndCode`. Inside the per-report loop and only when `expandedWave` (`wave >= 19 && !implementation`, `:149`): H1 prefix (`:195–198`), anchor (`:199–201`), Unverified (`:202–204`), footer (`:205–207`), and unfilled phrase (`:213–215`). Exact issue names: `H1 must start with "# Wave <N> — <title>"`, `missing executed-evidence anchor (no file:line token found)`, `missing Unverified word in the report`, `missing read-only footer ("only file <x> is this report" or "no app/tests/git")`, `leftover placeholder token`, `unfilled placeholder phrase ("Filled after" / "to be filled" / "lorem ipsum")`.
- **F-02 — Placeholder polarity.** `PLACEHOLDER_MARKER` (`:104`) is case-sensitive and matches only uppercase marker words; lowercase prose and TAP summary words pass. Template markers remain case-insensitive (`:105`). Unfilled phrases are checked case-insensitively on the stripped text (`:213`), so a citation in code/quotes is not treated as an unfilled stub while bare prose is.
- **F-03 — Length is warn-only.** For expanded waves, `:231–237` emits a warning (not an issue) for seat reports outside 150–250 lines: `${file}: ${lines} lines (outside 150–250); seat report target is 150–250`. The old `>300` warning remains for non-expanded waves. Real wave 98 run produced 0 issues and no new warnings.
- **F-04 — Tests.** Shared fixture now carries a wave-correct H1, an `Unverified` sentence and the read-only footer (`src/game/gamedevWaveGate.test.ts:47–70`); all wave-specific fixtures pass their own wave number. Six new CASES rows: headings-only stub names all five failures (`:268`), each single-clause removal fails exactly once (`:304`), unfilled phrase fails while lowercase/quoted prose passes (`:323`), padded compliant 16-report fixture passes with no warnings (`:348`), waves 87/91 still pass (`:363`), outside-range line counts warn without failing (`:385`). Total CASES is now 18, assertions 95 (baseline 56) — the lead-owned manifest row must record 95/95 and 18 CASES.
- **F-05 — Docs fixed.** README blank line removed at `:52`; gate bullet `:69` names the contract clauses; parity one-liner `:70` now carries `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654`. SKILL.md `:97–116` names the four machine-enforced clauses, uppercase-only marker words, unfilled phrases and warn-only length. No line outside these regions was intentionally edited; README rows 97–98 were already working-tree changes when this lane started.
- **F-06 — Mid-wave parity is red, as expected.** `node scripts/gamedev-wave.mjs --wave 87` (no flag) exits 1 at `parity: FAIL`, reporting `src/game/gamedevWaveGate.test.ts` raw/lexical 95 vs baseline 56 and CASES 18 vs 12, plus `src/game/financeEngine.test.ts` 148 vs 112 / 20 vs 15; `--no-parity` exits 0 with the same content result. This lane did not edit `scripts/test-parity-manifest.json` (lead refreshes once after all lanes).
- **F-07 — Full suite not green at write time (outside lane).** Latest `npm test` (third run, log `/tmp/w99-gate-npm-test3.log`) exit 1: 261 tests / 259 pass / 2 fail. Failing suites: `src/game/assetProvenance.test.ts` (1 of 7 cases — `generatorSha256` mismatch for `docs/blender/immersive_cast_textures_manifest.json` → `scripts/gimp/immersive_cast_textures.py`; the earlier arena manifest mismatch cleared between runs) and `src/game/rivalSchemes.test.ts` (2 of 7 cases, e.g. "A rival legation was already decomposed this cycle"). Neither imports the gate or touches lane C files; `tsx --test src/game/gamedevWaveGate.test.ts` passes standalone. Re-run after peer lanes finish and the lead refreshes the manifest.

### Commands run (exit codes)

| Command | Exit | Result |
| :--- | :---: | :--- |
| `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` | 0 | 1 test pass, 18 CASES rows pass (all six new rows included) |
| `node --check scripts/gamedev-wave.mjs` | 0 | syntax OK |
| `npm run lint` | 0 | `tsc --noEmit` clean |
| `node scripts/gamedev-wave.mjs --wave 87 --no-parity` | 0 | PASS · 19 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 91 --require-synthesis --no-parity` | 0 | PASS · 16 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 97 --implementation --require-synthesis --no-parity` | 0 | PASS · 9 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 98 --require-synthesis --no-parity` | 0 | PASS · 16 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 98 --require-synthesis --root <stub tmp> --no-parity` | 1 | FAIL · 16 checked · 5 issues (H1, evidence anchor, Unverified, footer, unfilled phrase on `01-redteam-and-testing.md`) |
| `node scripts/gamedev-wave.mjs --wave 87` (with parity) | 1 | content PASS; parity FAIL on stale mid-wave manifest counts only |
| `npm test` | 1 | 261 tests · 259 pass · 2 fail, both peer-lane suites named in F-07 |

Stub fixture evidence (tmp copy of Wave 98 with one stub seat; screenshot links present so no unrelated broken links):
`H1 must start with "# Wave 98 — <title>" (found "# Wave 98 Stub Review")`; `missing executed-evidence anchor (no file:line token found)`; `missing Unverified word in the report`; `missing read-only footer ("only file <x> is this report" or "no app/tests/git")`; `unfilled placeholder phrase ("Filled after" / "to be filled" / "lorem ipsum")`.

## Wave-2 task

### W2-HARNESS-LIVE-GATE-01 — add `--run-checks` to `scripts/gamedev-wave.mjs` so a PASS also means the suite and lint ran
- **Goal:** After the existing report checks, `--run-checks` spawns `npm test` and `npm run lint` at the repository root (never under `--root` fixtures), fails closed on a non-zero exit with a named check, and adds `checks.tests` / `checks.lint` to the `--json` payload. Without the flag, gate behaviour and output stay unchanged.
- **Files:** `scripts/gamedev-wave.mjs`, `src/game/gamedevWaveGate.test.ts`, `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/README.md`.
- **Acceptance:** `node scripts/gamedev-wave.mjs --wave 97 --implementation --require-synthesis --run-checks --json` exits 0 with `checks.tests.passed === 261` and `checks.lint.ok === true`; a red probe (one injected failing assertion, then reverted) exits 1 naming the check; without the flag a fixture-root run exits 0 with no `checks` key; the gate test gains one fake-command non-zero path case.
- **Out of scope:** editing the test-parity baseline, running E2E/browser/Blender checks inside the gate, or changing roster parity.

## Confidence

High for the gate logic, its six new unit rows, the four real-wave content passes, the stub failure, the README/SKILL wording and the exact issue strings: each was read in the diff and rerun in this session. Medium for full-suite health: other lanes were still landing files, so `npm test` and full parity should be rerun on the settled tree.

Unverified:

- Full `npm test` 261/261 and `npm run test:parity` green on the settled tree (lead manifest refresh pending; see F-06/F-07).
- Waves 19–86 beyond the required 87/91/97/98 sample were not rerun; only the sampled historical waves are claimed green.
- No E2E/browser, Blender, GIMP, build or AI-prompt run was needed or performed for this gate-only change.

Only files written are this report and the scoped files. No commit. Gate footer: only file written is this report; no app/tests/git changes.
