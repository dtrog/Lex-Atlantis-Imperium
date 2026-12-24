# Wave 91 — DeepSeek Harness Review

*Seat 10 — DeepSeek Harness + Workflow Optimisation. Read-only. Snapshot: HEAD `38179203d3f20be6d6b57b0c241f13b90b62723a` (`3817920`, 2026-12-24 00:54 +0100), first read 00:57–01:15 Europe/Brussels; working tree re-checked 01:20–01:25.*

- Working tree was already dirty at read: `M docs/gamedev-team/README.md`, `?? docs/gamedev-team/wave-91/` (lead edits).
- **Mid-read the lead's uncommitted edits landed on `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/README.md`, `scripts/gamedev-wave.mjs` and `src/game/gamedevWaveGate.test.ts`** (`git diff --stat` at 01:22: +81/−30 across four files): the team skill now defines a 16-seat consolidated Wave-91 roster (seats 17–18 merged into 03, 19 into 06) and the gate now expects 16 reports from Wave 91 while Waves 87–90 keep 19. Findings about those files are tagged `[resolved mid-read]` or `[still open at 01:22]`.
- Line anchors: README/skill/gate numbers are the 01:22 uncommitted tree (`README.md` 78 lines, `SKILL.md` 168, `gamedev-wave.mjs` 226); at first read they were 82 / 162 / 216, so an anchor may sit ±10 lines off the committed HEAD.
- Scope: gamedev-team process, skill, README log, gate script, LEARNINGS, tooling gaps, guards for shipped crashes and disabled CTAs. Read-only: this report is the only file written.

## Verdict

**Conditional pass (C+) for the written protocol; fail on the automated guard for this wave's user reports.**

What holds:
- 19/19 Wave 87 reports pass `wave:check`; all 19 carry an `Unverified` list and the read-only footer; pairwise 8-gram Jaccard is ≤0.005 — genuinely distinct content, not 19 paraphrases.
- The 19-seat roster and the 87→19 rule are pinned in `gamedevWaveGate.test.ts` (11 tests), and `asset:check` provenance is documented.
- `LEARNINGS.md` records Wave 88/89 substance with measured numbers; `wave-88/00-report.md` and `wave-89/00-report.md` are real close-out evidence, not stubs.

What fails:
- The pipeline checks **documents, not the product**. At this HEAD `npm test` is **2,544 pass / 0 fail in 25.2 s**, while the user reports a Domus/Arena first-blood crash and a permanently disabled Mädchen CTA.
- `npm test` never boots a browser. 73 standalone `AppDriver` E2E scripts exist, yet none is an npm script, none is in CI, and the nearest guard (`madchen-arena-gameplay.mjs`) is run by hand only.
- Record-keeping drifted: README skips Waves 88–89; the plan cites a Wave 90 that has no directory; the gate has no mode that accepts a lead close-out report; at HEAD the team skill still said **eighteen** seats and omitted seat 19 (the lead's uncommitted edit has now re-cut it to a 16-seat consolidated roster — see F-06).
- `gamedev-wave.mjs --wave 88 --json` → `ok:false` (19 missing seats) and `--wave 88/89 --implementation` FAIL on `00-report.md`/`00-wave-plan.md`: Waves 88–89 shipped without a passing gate verdict.

What would lift the condition:
- `npm run smoke:verbs` (W2-VERB-SMOKE-01 below) exists, fails on a pre-fix tree for the two symptoms, and is named in the team skill and README checklist.
- The skill seat list matches the roster the gate enforces, README has its 88/89 rows, LEARNINGS ends with a next-queue, and the gate can validate a close-out.

## Evidence inspected

Snapshot and commands:
- `git rev-parse HEAD` → `38179203d3f20be6d6b57b0c241f13b90b62723a`; `git log -1` → 2026-12-24 00:54:01 +0100; `git status --short` → `M docs/gamedev-team/README.md`, `?? docs/gamedev-team/wave-91/`.
- `npm test` (executed this seat) → `tests 2544 / pass 2544 / fail 0 / duration_ms 25220.8`, wall 25.8 s. Same pass count as the wave-plan baseline; ~6 s slower than the ~18.96 s recorded there (host-load dependent).

Gate probes (read-only, no writes):
- `node scripts/gamedev-wave.mjs --wave 87` → `PASS · 19 checked · 0 missing · 0 issues`.
- `--wave 88 --json` → `ok:false`, 19 missing seat reports.
- `--wave 88 --implementation --json` and `--wave 89 --implementation` → FAIL because `00-report.md` and `00-wave-plan.md` are judged as seat reports.
- `--wave 91` → FAIL, only `00-wave-plan.md` existed at the time (expected mid-wave).
- Re-check at 01:22 against the lead's uncommitted edits: `gamedev-wave.mjs:67,117` maps Wave ≥91 to `CONSOLIDATED_91_SEATS` (the 16 expanded seats); `SKILL.md:22` reads "The sixteen seats (plus lead; consolidated from Wave 91)"; `README.md:53–54` still lists only rows 87 and 91, with the same blank line at `README.md:52`; `git diff --stat docs/gamedev-team/LEARNINGS.md` → empty (unchanged); `gimpi-modeling/SKILL.md:50` still says `docs/assets`; `--wave 88 --implementation --json` still fails on `00-report.md`.

Documents read:
- `.agents/skills/lex-gamedev-team/SKILL.md` — 162 lines, read in full.
- `docs/gamedev-team/README.md` — 82 lines at read, read in full (78 after the lead's edit); `docs/gamedev-team/LEARNINGS.md` — 269 lines (lines 150–269 read; 1–149 scanned by heading).
- `scripts/gamedev-wave.mjs` — 216 lines at read, read in full (226 after the lead's edit); `src/game/gamedevWaveGate.test.ts` — 221 lines, 11 tests at :86–:213.
- `.agents/skills/gimpi-modeling/SKILL.md` — 119 lines, read; `package.json` scripts; `docs/gamedev-team/wave-91/00-wave-plan.md` — 74 lines.
- `docs/gamedev-team/wave-87/00-synthesis.md` — 140 lines, read; `wave-88/00-wave-plan.md` 68 lines, `wave-88/00-report.md` 241 lines, `wave-89/00-report.md` 186 lines, `wave-89/00-wave-plan.md` 132 lines.
- Wave 87 reports: all 19 — line counts 150–204, H1s, footers, `Unverified` presence, pairwise 8-gram Jaccard computed with a node one-liner (max 0.005).
- `ls docs/gamedev-team/` → no `wave-90/` directory exists.
- Not read in full: `docs/gamedev-team/REPORT_TEMPLATE.md`.

Code and test inventory:
- `tests/e2e/`: 83 `*.mjs` files; 73 (excluding `app-driver.mjs`) call `AppDriver.start`.
- `run-e2e.mjs` imports and registers tier1–4 + living-arena only: `register({` counts 80 + 86 + 20 + 8 + 46 = **240**; grep for `madchen-arena-gameplay` inside `run-e2e.mjs` → 0 hits.
- `package.json:6–17`: `lint`, `test`, `wave:check`, `asset:check` only — no `e2e`/`smoke` script; no `.github/workflows` directory.
- `tests/e2e/app-driver.mjs:499` `assertNoBrowserErrors()` consumes the CDP session's `consoleErrors`/`exceptions` (captured at `tests/e2e/cdp-client.mjs:145` `Runtime.exceptionThrown`) and exposes `checkWebGlErrors()` — the guard primitives already exist and are unused by any aggregate run.

Cross-references:
- `docs/gamedev-team/wave-88/00-report.md:185` gate claim; `wave-89/00-report.md:163` empty red-team line.
- `LEARNINGS.md:226` "24 focused E2Es"; entries at :237–:269 cover Wave 84/88/89 with no Wave 87.
- Not run: any E2E/browser, lint, build, Blender, GIMP or image generation — `npm test` was the only command executed.

## Findings

What already holds:
- The 19-seat roster is enforced for full review waves: 18-of-19 fails closed at Wave 87 per `gamedevWaveGate.test.ts:116`.
- Every Wave 87 report is 150–204 lines with the five frozen headings, an `Unverified` list and the read-only footer.
- The reports are not paraphrase-clones: max 8-gram Jaccard 0.005.
- Wave 88/89 close-outs contain real numbered evidence, and `asset:check` exists and is documented.
- The gaps are enforcement and drift, not absence of thought.

| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P1 | `package.json:6–17` has `lint`, `test`, `wave:check`, `asset:check` only — no `e2e`/`smoke` script; no `.github/workflows`; measured `npm test` **2,544/2,544 pass, 0 fail** at HEAD 3817920 while the user reports a crash + permanently disabled CTA | The only green signal a wave can cite is blind to the two reported symptoms; unit tests can be green with a shipped crash | W2-VERB-SMOKE-01 below |
| F-02 | P1 | 83 `tests/e2e/*.mjs`; 73 call `AppDriver.start`; `run-e2e.mjs` registers only 240 tests (tier1 80, tier2 86, tier3 20, tier4 8, living-arena 46); the scripts that exercise this wave's surfaces (`madchen-arena-gameplay.mjs`, `domus-ceremonies.mjs`, `arena-fatality.mjs`) are standalone and appear in no runner; `LEARNINGS.md:226` still says "24 focused E2Es" (Wave 21); `wave-88/00-report.md:17` admits "~33 other E2E files that only got `node --check`" | "Which E2E proves this change" is oral tradition; the fleet has no manifest, no required set and no count anyone can trust; regressions pass because nobody runs the exact script | A single named smoke manifest for critical verbs (W2 below); keep the long tail as opt-in |
| F-03 | P1 | [still open at 01:22] The README wave log jumps Wave **87 → 91** (`README.md:53–54`): Wave 88 (`wave-88/00-report.md`, 241 lines) and Wave 89 (`wave-89/00-report.md`, 186 lines, `LEARNINGS.md:255/:263`) have no README rows; no `docs/gamedev-team/wave-90/` exists, yet `wave-91/00-wave-plan.md:46` and `:49` still brief seats 01 and 04 to red-team "Wave 88–90 changes" / "after Waves 88–90"; `README.md:52` is a blank line between the 8-row and the 87/91 rows, splitting the table so `README.md:53–54` render without a header | The wave log contradicts LEARNINGS and the plan; the plan tells seats to red-team/review a wave that never happened; the 88–89 close-out trail is invisible to anyone reading README | Add 88 and 89 rows (mode: lead close-out, link to `00-report.md`), state Wave 90 was never opened or delete the references, remove the blank line at :52 or re-add a header row |
| F-04 | P1 | [still open at 01:22] `node scripts/gamedev-wave.mjs --wave 88 --json` → `ok:false`, 19 missing seats (`gamedev-wave.mjs:111–121` requires the full roster for any non-`--implementation` wave ≥74); `--wave 88 --implementation` and `--wave 89 --implementation` → FAIL on `00-report.md` ("missing required heading Wave-2 task/Confidence") and on `00-wave-plan.md` (all five headings) — re-confirmed after the lead's edit; `wave-88/00-report.md:185` says "Wave 88 is an implementation wave — no 18-seat gate applies"; `README.md:61` states the roster each wave is gated on (87–90 at 19/19), implying 88/89 passed a gate they cannot pass | Waves 88 and 89 shipped with **zero** gate verdict; a real 00-report close-out can never pass the only gate that exists; `--implementation` misclassifies meta files (`00-wave-plan.md`) as seat reports because `:123` filters only `00-synthesis.md` | W2-WAVE-GATE-02 (runner-up): add `--closeout` that validates `00-report.md`, exclude `00-*.md` from seat expectations in `--implementation`, and require at least one `NN-*.md` |
| F-05 | P2 | [still open at 01:22] `gamedev-wave.mjs` checks existence, 5 heading regexes, Wave-2 length ≥80 chars, a placeholder regex (`:156`), local links, duplicate Wave-2 titles (`:187–193`) and a >300-line warning (`:174`) only. No H1-vs-seat match, no `Unverified`/footer requirement, no HEAD/time stamp, no report hash. The placeholder regex at `:156` (four marker words, mustache doubles, bracketed PLACEHOLDER) does **not** match `wave-89/00-report.md:163` `*Filled after the read-only red-team pass returns.*`, an empty red-team section in the shipped close-out | An unfilled section passes as PASS; the gate cannot distinguish a fresh report from one edited after synthesis (a rerun is stateless); contract clauses (footer, Unverified, 150–250 lines) are unenforced — Wave 87 happens to comply, future waves may not | Add: non-empty required sub-sections (red-team), footer + `Unverified` presence, `Snapshot … HEAD <sha>` line, 150–300 line bounds, and a `--receipt` sha256 manifest written into `00-synthesis.md` so later edits are detected |
| F-06 | P2 | [resolved mid-read, residual gap] At HEAD `SKILL.md:3,22,50–55` said "eighteen specialist seats", "## The eighteen seats (plus lead)" and the Wave-74 18/18 rule, omitting Wave 87's seat 19 while the gate required 19 reports; at 01:22 the lead's uncommitted edit retitled it "The sixteen seats (plus lead; consolidated from Wave 91)" and `gamedev-wave.mjs:67,117` expects 16 reports from Wave 91. Residual: the 16-row table has no `19-asset-forge.md` row for re-running the still-19-seat Waves 87–90, and nothing checks that the merged seat reports actually contain the required labelled subsections (dark-triad gamers + Psychiatrist in seat 03; Asset Forge in seat 06) | At HEAD a lead following only the skill spawned 18 seats against a 19-seat gate; after the edit the 87–90 historical roster has no seat row, and the merge is on trust — seat 03 or 06 can omit the merged section and still pass 16/16 | Keep the consolidated edit; list `19-asset-forge.md` in the skill's historical 87–90 note; add a gate check that seat 03 and seat 06 reports mention their merged sections (`Dark-triad`/`Psychiatrist`, `Asset Forge`) for Wave ≥91 |
| F-07 | P2 | [still open at 01:22] `.agents/skills/gimpi-modeling/SKILL.md:50–51` says "`npm run asset:check` validates manifests under `docs/assets`" — `docs/assets` does not exist; 12 manifests live in `docs/blender` (11) and `docs/art` (1) per `README.md:62`; grep for `gimpi` in `lex-gamedev-team/SKILL.md` and `docs/gamedev-team/README.md` → 0 hits (only root `README.md` names it) | The forge seat is sent to a dead path, and seats have no pointer from the team protocol to the GIMP skill; after Wave 91 merges the forge into seat 06 that seat is even less likely to find it | Correct to `docs/blender/*_manifest.json` + `docs/art/*manifest*.json`; list `gimpi-modeling` in the team skill's DSH/Toolkit notes and `README.md:57–62` |
| F-08 | P2 | [still open at 01:22] `LEARNINGS.md`: no Wave 87 entry (Wave 84 at :237 then Wave 88 at :245), two separate Wave 89 sections (:255 "…forge provenance, 19-seat gate, loopback default" and :263 "Wave 89 (lead close-out) — the full seven-task wave"), and the file ends at :269 with no closing "next queue"; `README.md:60` promises LEARNINGS holds "accepted, rejected, what held, what failed, next wave"; README's wave log omits waves 22–86 outright | LEARNINGS is not the ledger the README promises; a lead opening Wave 91 cannot read the open queue from LEARNINGS and has to re-derive it from `wave-87/00-synthesis.md` | Append one canonical Wave 91 entry with a `Next queue` list; merge/annotate the duplicate Wave 89 sections; note the 22–86 gap is intentional or backfill a one-line index |
| F-09 | P2 | [still open at 01:22] The duplicate-Wave-2-title check (`gamedev-wave.mjs:187–193`) compares only the first heading-like line; the heading loop never checks the H1 says the right seat/wave; `--wave` accepts any integer without requiring the wave directory to be the newest or the README row to exist (the gate only reads `waveDir`; no README read anywhere in the file) | A seat can reuse another seat's H1, or a wave can pass the gate while missing from the README log entirely (as 88/89 did); "duplicate titles" only catches exact string reuse | Check H1 pattern `# Wave N — .* Review`, reject H1s repeated across seats; add `--with-ledger` that asserts a README row for N with a non-"in progress" result (after close-out) |
| OK-1 | — | `gamedevWaveGate.test.ts` 11 tests; Wave 87 `PASS · 19 checked · 0 missing · 0 issues`; all 19 reports have footer + Unverified; pairwise 8-gram max Jaccard 0.005 | — | Keep; these are the parts worth extending, not replacing |
| OK-2 | — | Wave 88/89 reports carry measured numbers and explicit Unverified sections; `asset:check` documented in `README.md:66`; a 19th seat exists in gate and README | — | Keep |

Brief checklist — question → answer:

| Brief question | Answer | Finding |
| :--- | :--- | :--- |
| README wave log missing 88, 89, 90 rows? | Yes — 88 and 89 have no rows, no `wave-90/` directory exists, and the Wave-91 plan cites "Waves 88–90" | F-03 |
| Skill stale seat names, count or gates? | At HEAD yes (eighteen seats, no `19-asset-forge` row); the lead's mid-read edit re-cuts it to a 16-seat consolidated roster; the merge is not gate-enforced | F-06 |
| Gate verifies distinct authorship or brief overlap? | No authorship attribution (seats are filenames) and no brief-overlap check; this seat measured 8-gram overlap itself (max 0.005 across Wave 87) | F-09 |
| Gate verifies report headers? | Yes — five regex headings and a Wave-2 section ≥80 chars; no footer, `Unverified` or HEAD-line check | F-05 |
| Gate verifies synthesis? | Only with `--require-synthesis`; otherwise a missing `00-synthesis.md` is a warning (`gamedev-wave.mjs:210`) | — |
| Is a rerun safe or recorded? | Stateless: a rerun recomputes from disk, hashes nothing and leaves no record, so post-synthesis edits are invisible | F-05 |
| Is LEARNINGS complete? | No Wave 87 entry, duplicate Wave 89 sections, no closing next queue | F-08 |
| Is the GIMP skill integrated? | Wrong manifest path and zero mentions in the team skill or team README | F-07 |
| Any automated guard for the reported crash or disabled CTA? | None in the ship path (no E2E/smoke npm script, no CI, 73 `AppDriver` scripts unregistered) | F-01, F-02 |

Gate semantics — what `scripts/gamedev-wave.mjs` actually enforces today:
- Fails closed on a missing seat report for the wave-number roster only (10 for waves 1/13; 16 for 19–73; 18 for 74–86; 19 for 87–90; 16 for ≥91), and nothing about whether seat content is independent of the brief.
- Requires the five headings, a Wave-2 body ≥80 chars, no placeholder tokens, no broken local links, and no duplicate first-line Wave-2 titles.
- Warns above 300 lines; never warns below 150. Checks the synthesis only behind `--require-synthesis`.
- Reads only `docs/gamedev-team/wave-N/` — never the README ledger, `LEARNINGS.md`, the skill, git state, or any product surface.

Suggested edits by file (for the owner of W2-WAVE-GATE-02 or the lead):
- `.agents/skills/lex-gamedev-team/SKILL.md:3,22` — done mid-read: now "sixteen seats (consolidated from Wave 91)". Residual: add the historical `19-asset-forge.md` note for Waves 87–90 and `gimpi-modeling` to the Toolkit.
- `.agents/skills/gimpi-modeling/SKILL.md:50–51` — replace `docs/assets` with the real manifest homes (`docs/blender/`, `docs/art/`).
- `docs/gamedev-team/README.md:52–54` — delete the stray blank line, add the 88 and 89 rows; correct the "Waves 88–90" wording in `wave-91/00-wave-plan.md:38,41`.
- `docs/gamedev-team/README.md:60` / `LEARNINGS.md` — make README's description of LEARNINGS true: one entry per wave plus a closing `Next queue`.
- `scripts/gamedev-wave.mjs:123` — exclude all `00-*.md` from seat expectations, not just `00-synthesis.md`; add a `--closeout` branch validating `00-report.md`.
- `scripts/gamedev-wave.mjs:126–176` — add H1, footer/`Unverified`, timestamp/HEAD and line-bound checks; extend the placeholder pattern or require non-empty sub-sections.
- `src/game/gamedevWaveGate.test.ts` — add fixtures: close-out PASS, plan-only `--implementation` PASS, placeholder-free contract coverage.

Smaller observations (no task claimed):
- `README.md:3` and the skill say reports are written by seats, but Waves 88/89 are lead-authored `00-report.md` close-outs with no seat files; the protocol has no documented third wave shape ("lead close-out"), which is why F-03/F-04 exist. Add one paragraph or ban the shape.
- `gamedev-wave.mjs:164–166` warns at >300 lines but never at <150; the brief's 150–250 range is unenforced (Wave 87 reports are 150–204, so fine today).
- `wave-91/00-wave-plan.md` baseline says 251 test files and `~18.96 s`; this run measured 25.2 s, so wall time is host-load dependent — quote the pass count (2,544), not the seconds, as the baseline.
- `LEARNINGS.md:261` says "Wave 87 added the 19th seat, so … Wave 87+ require 19" — but the skill grep for `19-asset-forge` under `.agents/skills/lex-gamedev-team/` returns 0 hits, so the lesson was not applied to the canonical skill.
- The 16-seat vs 19-seat history is correct in README (`README.md:65`) and gate tests pin 86→18, 87→19; the drift is confined to the skill text and README wave rows, which is cheap to fix.
- `wave-90` is cited by the plan but does not exist anywhere on disk; if the lead intended a private Wave 90 it left no report under `docs/gamedev-team/`.

## Wave-2 task

### W2-VERB-SMOKE-01 — a ship-blocking "critical verbs" smoke: enabled CTA, click, no crash

- **Goal.** Give the team one command that answers the only question this wave's user reports came down to: *if a player is eligible and clicks the primary CTA for a critical verb, does the app survive and advance?*
- **Manifest (fixed, small, named).** Start with the wave-91 symptoms:
  - `madchen-first-blood-domus` — Domus → send Mädchen to Arena first blood.
  - `madchen-first-blood-arena` — Arena → Mädchen first-blood bout.
  - `madchen-op-first` — Mädchen Operations → first legal op (the always-disabled CTA report).
  - `arena-fatality-show` — Arena show → fatality trigger.
  - Plus 2–4 highest-traffic verbs such as Advance Cycle and Enter Civic Quarter (the seat picks and records them in the report).
- **Procedure per verb.** Each verb boots the real app once through `tests/e2e/app-driver.mjs`, loads a canonical **eligible** seeded save, asserts the CTA exists and `!disabled`, clicks it, then asserts (a) `driver.assertNoBrowserErrors()` (already at `tests/e2e/app-driver.mjs:499`, backed by `Runtime.exceptionThrown` capture in `tests/e2e/cdp-client.mjs:145`) and (b) the next-state marker existing scripts already read (`data-combat-phase`, verdict/marker attributes, a campaign field in autosave).
- **Failure condition.** Any browser exception, `console.error`, WebGL error, missing CTA or still-disabled CTA is a failure. No screenshots by default.
- **CLI.** `npm run smoke:verbs` → `node scripts/verb-smoke.mjs`, with `--json`, `--only <id>` and optional `--shots <dir>`.
- **Files.** `scripts/verb-smoke.mjs` (new; uses `tests/e2e/app-driver.mjs` + a manifest, manifest inline or `tests/e2e/verb-smoke-manifest.mjs`), `package.json` (one `smoke:verbs` script), `.agents/skills/lex-gamedev-team/SKILL.md` (lifecycle step 5 and Verification gates: add `npm run smoke:verbs` after lint/build), `docs/gamedev-team/README.md` (After-the-wave checklist item 4), and `wave-91/00-wave-plan.md` lifecycle if the lead wants it next wave. No app code, no other docs.
- **Acceptance (commands).**
  1. `npm run smoke:verbs -- --json` on the fixed tree exits 0 and prints `{ "verbs": N, "passed": N, "failed": 0 }` (N ≥ 6; one entry per verb with `id`, `seed`, `selector`, `enabledBeforeClick`, `error`) in ≤ 120 s on the default GPU path; `--only madchen-op-first` runs one verb.
  2. **Guard proof at 3817920 / on a pre-fix tree (recorded before the crash and CTA fixes merge):** the same command exits 1 and names at least `madchen-first-blood-domus` (browser exception) and `madchen-op-first` (CTA `disabled=true` for an eligible seeded Mädchen) — it reproduces the two user reports instead of trusting them. If a symptom is fixed by another seat before this lands, replace that verb with the closest still-failing seed and record the choice in the report.
  3. A deliberately ineligible seed (e.g. Mädchen not graduated) is reported as `expected-disabled` and does not fail the run — the guard must distinguish "gated by design" from "dead CTA", so no test can be made green by hiding the button.
  4. `node --check scripts/verb-smoke.mjs`; `npm run lint` exit 0; `npm test` still `2,544 pass / 0 fail`; `npm run wave:check -- --wave 91 --require-synthesis` PASS.
  5. SKILL.md and README name the command in the post-change checklist; `grep -n "smoke:verbs" .agents/skills/lex-gamedev-team/SKILL.md docs/gamedev-team/README.md package.json` returns 3 hits.
- **Out of scope.** Fixing the Domus/Arena crash or the Mädchen disabled-CTA logic (those stay with the redteam/programmer seats and their own W2 items); changing any of the 83 existing E2E scripts or `run-e2e.mjs` tiers; new 2D UI; CI/service installation (no `.github` work in this task); committed screenshots; Blender/GIMP/image-gen work.
- **Runner-up.** **W2-WAVE-GATE-02** — make the gate honest about close-out waves and the ledger: add `--closeout` validating `00-report.md` (non-empty red-team section, HEAD/time line, Unverified, footer) and a README wave row; in `--implementation` ignore `00-*.md` and require ≥1 `NN-*.md`; fix the skill to 19 seats and add the `19-asset-forge.md` row; fix `gimpi-modeling/SKILL.md:50` path; add the missing Wave 88/89 README rows and correct the "Waves 88–90" references. Acceptance: `node scripts/gamedev-wave.mjs --wave 88 --closeout` and `--wave 89 --closeout` PASS, default `--wave 87` still PASS, `gamedevWaveGate.test.ts` gains tests for close-out and plan-only `--implementation`; `grep -c "nineteen" .agents/skills/lex-gamedev-team/SKILL.md` ≥ 1. Ranked below W2-VERB-SMOKE-01 because it prevents paperwork rot, not the next crash.

## Confidence

**Overall: high** for the measured gate behaviour, counts, script inventory and doc drift (all read first-hand or measured this seat); **medium** for the claim that a `smoke:verbs` run will reproduce the user's exact symptoms from a seed (no E2E was run here — the two reported paths already have focused scripts that exist and were not run by any gate).

Unverified:

- Did not run any E2E, browser, Chrome/CDP session, `npm run lint`, `npm run build`, Blender, GIMP or image generation. The only command run was `npm test` (plus read-only `gamedev-wave.mjs` probes and grep/node counting).
- Did not reproduce the Domus/Arena first-blood crash or the disabled Mädchen mission CTA from source; that belongs to the redteam/programmer seats. F-01's "unit suite is blind to it" is an inference from `npm test` not starting a browser and from there being no E2E npm script or CI — not a claim about the crashes' root cause.
- Did not inspect the body of all 83 E2E scripts: counts come from filename globs, `AppDriver` usage grep and `register({` counts; a script could be registered by another mechanism I did not see.
- Did not verify DSH runtime facts claimed by the team skill (`max 16 active, depth 2`, `deepseek-flash` default); not needed for the findings.
- Line numbers moved under the lead's concurrent edits: README/skill/gate anchors were re-read at 01:22 (tree dirty: the four files above plus untracked `wave-91/`), `00-wave-plan.md` at 01:25; re-check before editing. The gate's roster changed mid-read (19 → 16 for Wave 91), so any statement about "the skill says eighteen" describes the HEAD snapshot, not the current bytes.
- `README.md`'s "Wave 87 onward at 19/19" was verified only for a synthetic 87 fixture and the live Wave 87 PASS, not for every wave 87–91 (88/89 fail outright, as reported in F-04).

Only file written is this report. No app/tests/git changes.
