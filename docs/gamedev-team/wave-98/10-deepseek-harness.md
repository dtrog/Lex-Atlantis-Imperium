# Wave 98 — DeepSeek Harness + AI Review

*Seat 10 — DeepSeek Harness + AI (workflow optimisation). Read-only consolidated review for Wave 98. **Snapshot:** HEAD `e14e93d` · 2026-12-24 06:39:23 Europe/Brussels · 63 dirty working-tree entries. Wave 98 was still landing: 5 seat reports at the first gate read (06:39:22), 6 at 06:40:42, 7 at 06:41:09. Last command 06:42. Probes live only in `/tmp/w98probe/`.*

## Verdict

**Conditional pass for the Wave-97 team cycle (C); FAIL for the automated gate's claim to enforce the written report contract.**

Holds (re-measured this seat):

- `node scripts/gamedev-wave.mjs --wave 97 --implementation --require-synthesis` → PASS · 9 checked · 0 missing · 0 issues; parity PASS `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0`.
- `--wave 87` → PASS 19/0/0; `--wave 91 --require-synthesis` → PASS 16/0/0. The 16-seat consolidated roster fails closed on absence: `--wave 98` at 06:39 → FAIL · 5 checked · 11 missing.
- `npm run --silent test:parity` → exit 0 with the same 261/25280/2654 summary; the gate now runs parity itself (`scripts/gamedev-wave.mjs:224–256`).
- AI grounding has one pure builder, `buildAiContextCard` (`src/game/aiContext.ts:53–104`), and four server routes re-clamp the client card (`server.ts:1032,1879,2414,2619`).

Fails (measured here):

- **The gate mints a PASS for 16 empty shells.** A 16-file fixture of 17–20-line stubs carrying only the five headings passes `node scripts/gamedev-wave.mjs --wave 98 --root /tmp/w98probe/root --require-synthesis` with `PASS · reports: 16 checked · missing: 0 · issues: 0`. No evidence anchor, no Findings table row, no Unverified list, no read-only footer and a deliberately wrong H1 all pass (H-01).
- The contract clauses seats are graded on — 150–250 lines, `file:line` evidence, Unverified list, footer — exist only in prose (`.agents/skills/lex-gamedev-team/SKILL.md:105–111`, `docs/gamedev-team/REPORT_TEMPLATE.md:7,45–46`); the gate never reads them (H-01, H-06).
- The gate never runs `npm test`, `npm run lint` or `npm run build`; it spawns only `test-parity.mjs` (H-02). "wave:check PASS" certifies document shape + static assertion counts, not a green suite.
- The placeholder regex is case-insensitive and has blocked real waves on a lowercase TAP summary word at least twice (`LEARNINGS.md:302,314,346`) while letting unfilled prose through (H-03).
- README's Toolkit parity summary is one wave stale and the wave table is still spliced at :51–53 (H-04).

What would lift the condition: **W2-HARNESS-REPORT-CONTRACT-01** below (the stub fixture must fail, Waves 87/91/97 must stay green), plus the small README corrections.

## Evidence inspected

**Snapshot and tree**

- `date` → 2026-12-24 06:40:42 CET (last command 06:42); `git rev-parse --short HEAD` → `e14e93d`; `git status --short | wc -l` → 63.
- `git diff --stat scripts/test-parity-manifest.json` → 1 file changed, 4 insertions(+), 4 deletions(−): baseline `assertCallsRaw/Lexical` 25276→25280 and the `src/game/verdictMemory.test.ts` row 261→265 (repair round 2).
- `ls docs/gamedev-team/wave-98/` → 02,03,04,05,07,08 at 06:40:42 (6 reports; 7 at 06:41:09); line counts 103–189 and moving.

**Gate commands re-run this seat**

| Command | Result |
| :-- | :-- |
| `node scripts/gamedev-wave.mjs --wave 87` | exit 0 · PASS · 19 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 91 --require-synthesis` | exit 0 · PASS · 16 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 97 --implementation --require-synthesis` | exit 0 · PASS · 9 checked · 0 missing · 0 issues |
| `node scripts/gamedev-wave.mjs --wave 98` (06:39) | exit 1 · FAIL · 5 checked · 11 missing |
| `npm run --silent test:parity` | exit 0 · `PARITY OK` · files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 problems=0 |

**Shortcut-report fixture probe (reproduces H-01)**

- Built `/tmp/w98probe/root/docs/gamedev-team/wave-98/`: the 16 canonical seat filenames, each a plain `.md` of 17–20 lines with the five frozen headings — `## Verdict` = "Good.", `## Evidence inspected` = "Nothing read. Filled after the read-only pass returns.", `## Findings` = "No findings.", an 80+-char `## Wave-2 task` line, `## Confidence` = "High." — plus a 40× "Accepted." `00-synthesis.md`.
- `node scripts/gamedev-wave.mjs --wave 98 --root /tmp/w98probe/root --require-synthesis` → **exit 0**, `gamedev-wave check · wave 98 · PASS` / `reports: 16 checked · missing: 0 · issues: 0`, 16 `ok` lines "(17–20 lines)".
- Mutations that still exit 0: seat 02's H1 replaced by `# Some other heading altogether`; seat 03 gaining a footer. The mutation that exited 1: appending a line containing the uppercase three-letter marker word plus " later?" → only issue `01-redteam-and-testing.md: leftover placeholder token`. Appending "XXX placeholder prose, lorem ipsum dolor sit amet." did **not** trip the regex.
- The gate's own unit fixture (`src/game/gamedevWaveGate.test.ts:47–68`) carries an Evidence anchor and a Findings row but no Unverified list and no footer, and it is the positive "a complete sixteen-seat expanded wave passes" case (`:189–198`).

**Scripts read**

- `scripts/gamedev-wave.mjs` (293 lines) in full: headings list :78–86; expected-roster branch :117–135; `--implementation` branch :134 (`present.filter(f => f !== '00-synthesis.md')`); Wave-2 body ≥80 chars :161–164; placeholder regex :167–169; local links :171–184; only the `lines > 300` warning :185–186; duplicate Wave-2 title :205; synthesis :211–221; parity spawn :224–256.
- `scripts/test-parity.mjs` (188 lines): count/name census against `scripts/test-parity-manifest.json`; never runs tests.
- `src/game/gamedevWaveGate.test.ts` (282 lines) in full — 12 CASES rows behind one `test()` wrapper at :264.

**README, ledger, skill**

- `docs/gamedev-team/README.md` (88 lines) in full: roster :13–28; wave rows :35–63; Toolkit gate bullet :70, parity bullet :71, asset bullet :72; "After-the-wave checklist" :74–80; rules :82–88.
- `docs/gamedev-team/LEARNINGS.md` tail (~:290–368; earlier sections by heading): :302, :314, :346 placeholder false positives; :348 Wave-96 "260 / 260 pass"; :363–365 Wave-97 entry; :366–368 open items.
- `.agents/skills/lex-gamedev-team/SKILL.md` (214 lines): report contract :105–111 (150–250 target, Unverified, footer, template pointer); lifecycle gates; DSH concurrency notes.
- `docs/gamedev-team/REPORT_TEMPLATE.md` (88 lines): :7 150–250 lines; :19 Evidence; :28 Findings columns; :45–46 Unverified + footer; :82–88 evidence grammar.

**Wave-97 artefacts**

- `08-lead-closeout.md` (69 lines) in full; `06-verification.md` :1–70 (rest by headings); `07-review.md` :1–50 (rest by headings); `00-synthesis.md` :1–60 (rest scanned).
- Wave-97 per-file contract scan: H1 `# Wave 97` in all 10 files; `Unverified` absent from `07-review.md` only; explicit footer phrase in `04-machiavellian.md` only; lines 69–230 — `06-verification` 104, `07-review` 143 and `08-lead-closeout` 69 sit below 150, and `05-documentary-writer` 154 / `05-implementation` 230 share prefix 05.
- Wave-87 19 seat files and Wave-91 16 seat files script-scanned: all carry H1 wave prefix, `Unverified`, a footer phrase, ≥4 `file:line` anchors; Wave-91 seats 05/06/13 have no Findings table row.

**AI grounding**

- `src/game/aiContext.ts` (125 lines) in full: `buildAiContextCard` :53–104; `sanitizeCampaignContext` :107–111 (drops control chars, trims, slices to `AI_CONTEXT_SERVER_MAX_CHARS = 1800`); `withCampaignContext` :115–124.
- `src/game/aiContext.test.ts`: last CASE (:125–143) is source-substring assertions on component/server text only.
- `server.ts` :1021–1064 `/api/chat` — `contextCard = sanitizeCampaignContext(campaignContext)` :1032, then `JSON.stringify(gameContext).slice(0, 2200)` into the system instruction :1041–1042; in-world deterministic fallback :1055–1065. `sanitizeCampaignContext` also at :1879, :2414, :2619; `withCampaignContext` at :2415 (`/api/audience`) and :2640 (`/api/swarm-deliberate`). Callers: `EnvoyDrawer.tsx:228–235`, `CompanionChatDrawer.tsx:131`, `CouncilView.tsx:370`, `SwarmCommandPanel.tsx:200`.
- `package.json` scripts :6–19; `ls .github/workflows` → absent; `.git/hooks` → sample files only.

**Not run here:** `npm test`, `npm run lint`, `npm run build`, `npm run smoke:verbs`, any E2E/Chrome/CDP/browser, Blender/GIMP, or any LLM call. Numbers quoted for those come from the Wave-97 reports, not from this seat.

## Findings

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| H-01 | P1 | Stub fixture (16 × 17–20 line reports, headings only, "Filled after the read-only pass returns.") → `--wave 98 --root /tmp/w98probe/root --require-synthesis` exit 0, `PASS · 16 checked · 0 issues`; wrong H1 and missing footer/Unverified also pass. Checks stop at `scripts/gamedev-wave.mjs:88–205` | The only automated gate cannot tell a real report from an empty shell; the whole contract is honour-only; a rushed wave can mint PASS | **W2-HARNESS-REPORT-CONTRACT-01** |
| H-02 | P1 | `scripts/gamedev-wave.mjs:22,224–256` spawns only `test-parity.mjs`; no lint/test/build run anywhere in the gate; README :79 step 4 lists them as manual; closeout :42 admits the lead did not re-run build/E2E | "gate PASS" certifies shape + static assertion counts; a red suite or type error would not stop it | Runner-up W2-HARNESS-LIVE-GATE-01 |
| H-03 | P2 | regex :167–169 is `/i`; LEARNINGS :302,:314,:346 record three real-wave false positives on a lowercase TAP summary word; probe: marker-word line fails, "Filled after…" and "lorem ipsum" pass | Gate is a false-positive magnet (waves rewritten to dodge it) and blind to unfinished prose | Same task: uppercase-only marker words + unfilled phrases |
| H-04 | P2 | README :71 says canonical parity stderr is `files=258 raw=24750/24750 … nameChecks=2620`; live is `files=261 raw=25280/25280 nameChecks=2654`. README :51 Wave-8 row after Wave 74, :52 blank line, :53 starts Wave 87. README :61 says Wave-96 close "261 tests … 25,276 calls"; LEARNINGS :348 says 260/260 and `wave-97/00-synthesis.md:28` says parity was red at 258 files/24750 (unregistered `verdictMemory.test.ts`) | "Docs are gameplay": the ledger contradicts the tool it quotes and the same wave carries three different counts; the wave table renders headerless | One small docs commit inside the W2 task (README :51–53, :61, :71) |
| H-05 | P2 | Parity = static census vs a manifest refreshed in the same change: `git diff` = 4 lines (25276→25280; `verdictMemory` 261→265). Round-1 refresh was wider than approved (closeout V97-04 "acknowledged", 2 renamed caseNames). `scripts/test-parity.mjs` never executes tests. Missing strict-max loop (R-01) passed parity at 25276/OK | Only human review caught the missing test; a vacuous `assert.ok(true)` would keep parity green. Manifest is working-tree, not a frozen baseline | Named follow-up (below); not in this W2 task |
| H-06 | P2 | `--implementation` validates any present `.md` except `00-synthesis.md` (:134). Wave-97 PASSES with 06-verification 104 lines, 07-review 143, 08-lead-closeout 69; two `05-*` files; closeout :63 admits R-04 open (arena-humiliation red after a concurrent `skinnedCastAnimation.ts` edit; clean run owed) | A focused review/implementation wave has no roster or depth floor at all; its PASS means "some markdown exists with 3 headings" | Keep `--implementation` green in the W2 task; warn (not fail) under 150 lines for seat reports |
| H-07 | P3 | `/api/chat` puts raw client `gameContext` JSON (:1041–1042, cap 2200) beside the clamped card; `aiContext.test.ts:125–143` asserts substrings, not card content; no post-generation check that answer numbers exist in the card | Groundedness is prompt-only; a client bug or stale field reaches the "authoritative" prompt unchecked | List keys the card covers; test `buildAiContextCard` output for state-change fidelity; no new route |
| H-08 | P3 | `npm run smoke:verbs` exists (package.json :14, `scripts/verb-smoke.mjs`, `tests/e2e/verb-smoke-manifest.mjs`) but only README :79 step 4 names it, conditional on "if a primary verb changed"; no CI workflow, no hook | Wave-91 F-01/F-02 are only half closed: the catcher exists, nothing runs it | Owner follow-up; not claimed here |

Contract clause vs what the gate actually enforces (SKILL.md :105–111, REPORT_TEMPLATE.md :7,45–46 against `scripts/gamedev-wave.mjs`):

| Contract clause | Enforced today | Probe result on the 16 stubs |
| :--- | :--- | :--- |
| H1 names the wave | no | `# Some other heading altogether` exits 0 |
| 150–250 lines | no (only `lines > 300` warning :185–186) | 17–20-line files pass |
| `## Verdict` heading | yes (:78) | present in stub |
| `## Evidence inspected` + `file:line` | heading only (:85); anchors never read | "Nothing read." passes |
| `## Findings` + table rows | heading only (:86) | "No findings." passes |
| `## Wave-2 task` ≥80 chars | yes (:161–164) | 80+-char line passes |
| Unverified list | no | absent passes |
| Read-only footer | no | absent passes |
| leftover placeholders | partial (:167–169) | unfilled phrase passes; lowercase TAP word fails |
| unique Wave-2 title | yes, first line only (:205) | distinct lines pass |

Reproduction recipe: 16 files under `<root>/docs/gamedev-team/wave-98/` named after the roster, each with the five headings and the stub bodies named in "Shortcut-report fixture probe", plus `00-synthesis.md` longer than 200 chars; then `node scripts/gamedev-wave.mjs --wave 98 --root <root> --require-synthesis`. Expected after W2-HARNESS-REPORT-CONTRACT-01: exit 1 naming H1 / Unverified / footer / evidence anchor for every stub file.

What holds and should be preserved:

- Roster fail-closed for full reviews is real: Wave 87 (19), Wave 91 (16), Wave 98 (16) all enforce the right seats; `--root` fixture mode works.
- Parity is wired into the gate and green at HEAD: `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654` (exit 0); the repaired wave-97 tree passes the gate 9/9 with 0 issues.
- The Wave-97 cycle itself did close a real gap with evidence: MORS cap 397→570 px measured, strict-max loop added at `verdictMemory.test.ts:312–331`, manifest updated in lockstep with the allowed 4-line diff. Review DID catch R-01 — the human gate works; the machine gate does not.

Brief checklist — question → answer:

| Question | Answer | Finding |
| :--- | :--- | :--- |
| Does the roster match the skill/README/gate? | Yes for full reviews: 16 seats from Wave 91, 19 for 87–90, 18 for 74–86; `--wave 98` asks for 16 files | OK |
| Does the gate enforce the report contract? | No. Only headings, ≥80-char Wave-2, marker regex, links, >300 warn | H-01, H-03, H-06 |
| Can a stub report pass? | Yes — 16 stubs of 17–20 lines PASS with `--require-synthesis` (exit 0) | H-01 |
| Does the gate run tests/lint/build? | Only `test-parity.mjs`; lint/test/build stay manual | H-02 |
| Is the parity manifest trustworthy? | It is a mutable working-tree ledger refreshed alongside tests; round 2 was clean (4-line diff), round 1 was wider than approved | H-05 |
| Was the Wave-97 review→synthesis→implementation flow sound? | Yes as recorded: 5 reviews → 3 accepted → implement → verify (attempt 1 needs revision) → review (attempt 1 needs revision) → repairs → both PASS. Team state itself is self-reported | H-06 |
| Are counts in the docs current? | No: README :71 stale; :61 vs LEARNINGS :348 vs synthesis :28 disagree | H-04 |
| AI groundedness (Envoy/audience/swarm)? | One deterministic card builder + 4 server clamps; prompt-only, no output check; `/api/chat` also passes raw `gameContext` | H-07 |
| Automatic catcher for primary-verb crashes? | None in the loop; `smoke:verbs` exists but manual and conditional | H-08 |

## Wave-2 task

### W2-HARNESS-REPORT-CONTRACT-01 — make `wave:check` enforce the report contract it advertises

- **Goal.** A full review wave can no longer PASS with stub reports. For full review waves only (`wave >= 19` and not `--implementation`), `scripts/gamedev-wave.mjs` fails closed on each seat report unless it has: (a) first line `# Wave <N> — …`; (b) at least one executed-evidence anchor matching a `file:line` token (e.g. `src/game/foo.ts:12`, `docs/x.md:4`, `tests/e2e/y.mjs:9`); (c) the word `Unverified` (case-insensitive); (d) a read-only footer matching `/only file [a-z]+ is this report|no app\/tests\/git/i`; (e) no placeholder regex hit, where marker words match **uppercase only** and the unfilled phrases `Filled after`, `to be filled`, `lorem ipsum` are added. Also emit a non-failing warning when a seat report is outside 150–250 lines. `--implementation` mode and historical waves stay green exactly as today.
- **Files.** `scripts/gamedev-wave.mjs` (contract checks + warning); `src/game/gamedevWaveGate.test.ts` (update the shared `report()` fixture at :47–68 to carry an Unverified line and footer; add negative cases: headings-only stub fails naming the missing clauses, each single-clause removal fails once, unfilled-phrase stub fails, compliant 16-report fixture still passes, Wave 87 and Wave 91 rosters still PASS); `scripts/test-parity-manifest.json` (refresh only the `gamedevWaveGate.test.ts` row and baseline sums); `docs/gamedev-team/README.md` (Toolkit gate bullet :70; fix :71 stale parity numbers to `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654`; delete blank line :52 so the Wave-8 row sits with its table); `.agents/skills/lex-gamedev-team/SKILL.md` :105–111 (name the four machine-enforced clauses). One owner; no other file.
- **Acceptance (commands).**
  1. `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` → exit 0, one test, all CASES rows passing, including ≥4 new rows (stub-fails, single-clause removals, compliant-passes, historical-rosters-still-pass).
  2. `node scripts/gamedev-wave.mjs --wave 87` → exit 0 PASS 19/0/0; `node scripts/gamedev-wave.mjs --wave 91 --require-synthesis` → exit 0 PASS 16/0/0; `node scripts/gamedev-wave.mjs --wave 97 --implementation --require-synthesis` → exit 0 PASS 9/0/0.
  3. Re-running this seat's stub fixture — `node scripts/gamedev-wave.mjs --wave 98 --root /tmp/w98probe/root --require-synthesis` (or the test's tmp copy) → **exit 1**, `issues` naming at least `H1`, `Unverified`, `footer`, `evidence anchor` for the stub files; the compliant fixture in the same test exits 0.
  4. `node --check scripts/gamedev-wave.mjs` → 0; `npm run --silent test:parity` → exit 0 (`summary.ok:true`, `problems:0`, new counts); `npm test` → **261 tests / 261 pass / 0 fail** (same 261 files; CASES rows are inside the single `gamedevWaveGate.test.ts` test).
  5. `node scripts/gamedev-wave.mjs --wave 98 --require-synthesis` after the lead's synthesis lands → PASS 16/0/0 with no new issue for the 16 landed seat reports (all already carry H1 prefix, Unverified, footer, ≥8 anchors at 06:40:42).
- **Out of scope.** No change to `--implementation` mode or its acceptance; no roster change; no edits to any seat report or to `00-synthesis.md`; no change to `scripts/test-parity.mjs` logic or the manifest refresh policy (H-05 follow-up); no test/lint/build execution inside the gate (runner-up); no app source, E2E, browser, Blender, or AI prompt work.
- **Runner-up.** **W2-HARNESS-LIVE-GATE-01 — let the gate run what it certifies.** Add `--run-checks` to `scripts/gamedev-wave.mjs`: after the existing checks, spawn `npm test` and `npm run lint` at the repo root (not under `--root` fixtures), fail closed on non-zero, and include `checks.tests` / `checks.lint` in `--json`; README :79 step 1 uses it and the lifecycle tells seats to quote it. Acceptance: `node scripts/gamedev-wave.mjs --wave 97 --implementation --require-synthesis --run-checks --json` exits 0 with `checks.tests.passed === 261`, `checks.lint.ok === true`; a red probe (one failing assertion injected and reverted) exits 1 naming the check; without the flag behaviour is byte-identical to today; `gamedevWaveGate.test.ts` gains one case for the non-zero path with a fake command. Ranked below the contract task because it costs ~15–25 s per gate run and does not stop a stub report; it does stop a green gate over a red suite.

## Confidence

**High** for everything measured this seat: the stub-fixture PASS (re-run, exit 0), gate PASS/FAIL outputs, parity summary, manifest diff, line counts and file scan of Waves 87/91/97/98, README/LEARNINGS line anchors, and the gate/parity/test source read in full. **Medium** for the "three different Wave-96 counts" reading (H-04): each number is exact where quoted, but the wave-96/test-parity wiring history was read from docs only. **Medium** for the AI-grounding read (H-07): code paths were read, no LLM was called and no answer was evaluated.

Unverified:

- Did not run `npm test`, `npm run lint`, `npm run build`, `npm run smoke:verbs`, any E2E/browser/CDP session, Blender/GIMP, or any LLM call. The 261/261, lint 0, build 0 and E2E results cited for Wave 97 are the verifier's/reviewer's/closeout's owners' runs as recorded in `06-verification.md`, `07-review.md`, `08-lead-closeout.md`, not mine.
- Did not re-verify the Wave-97 code, the MORS pixel box or the strict-max loop; I read the reports and the manifest diff only.
- AgentTeams state (8 members, 11 tasks, approval 04:46, attempt dispositions) is not inspectable from the repo; taken from `08-lead-closeout.md` and `00-synthesis.md`.
- Wave 98 was mid-flight during the read: report counts moved 5→6→7, line counts moved; gate snapshot is 06:39–06:41 and the five/seven landed reports were scanned, not read in full. H-01 does not claim any landed Wave-98 seat report is a stub — they carry Unverified, footer and anchors.
- Did not verify every historical wave 1–97 against the proposed new clauses; measured Waves 87 and 91 seat-by-seat plus the full Wave-97 set only.
- Did not test the proposed regexes (they are a design for the W2 task, not implemented here); a seeded false positive in historical reports after landing is possible, which is why acceptance requires Waves 87/91/97 to stay green.

Only file written is this report. No app/tests/git changes.
