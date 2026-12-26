---
name: lex-gamedev-team
description: 'Run a review → implement → validate wave with the Atlantis gamedevelopment team: sixteen specialist seats (Wave 91 consolidated roster), shared tasks, evidence-backed wave reports, a synthesis and a repeatable wiring/verification gate for 3D-world work in Lex Atlantis: Imperium.'
whenToUse: 'Use when planning, running or validating a gamedev review/implementation wave for Lex Atlantis: Imperium, when adding a specialist seat, writing a Wave report or synthesis, or checking wave completeness with npm run wave:check.'
---

# Lex Gamedev Team

Read [CLAUDE.md](../../../CLAUDE.md) for project commands/architecture and
[docs/gamedev-team/README.md](../../../docs/gamedev-team/README.md) for the current
roster and wave log. This skill is the repeatable protocol — it does not replace the
game's civic/art skills (`lex-civic-role-design`, `lex-blender-world-art`).

## Mission

Build the world of Atlantis in 3D **environment by environment and character by
character**, from the docs and 2D plates; make the walkable city the primary play
surface; shrink the old 2D chrome; keep the world mouse-clickable. No screen
overlay that softens the render; ink = geometry (`EdgesGeometry`), materials,
silhouette and lighting.

## The sixteen seats (plus lead; consolidated from Wave 91)

| Seat | File in `docs/gamedev-team/wave-N/` | Question |
| :--- | :--- | :--- |
| Redteam + Testing | `01-redteam-and-testing.md` | How can we break it? What test is missing? |
| Gameplay + Onboarding | `02-gameplay-and-onboarding.md` | Does the first ten minutes work? |
| Psychologist + Player Personas **+ merged 17–18** | `03-player-psychology-personas.md` | Do criminal / sadistic / Machiavellian players feel agency? Does the dark-triad payoff satisfy, and does the inner cost (trauma, bloodlust, asceticism, bonds) land? Since Wave 91 this seat also carries the former Wicked/Sadistic/Machiavellian Gamers and Psychiatrist briefs as labelled subsections |
| Eugenicist | `04-eugenicist-doctrine.md` | Is the heredity/breeding doctrine faithfully and safely staged? |
| Storyteller + Lore | `05-storyteller-lore.md` | Does the city tell the story? |
| Art Director **+ merged 19** | `06-art-director.md` | Does it read as ink-woodcut cyberpunk? Since Wave 91 this seat also carries the former Asset Forge brief (Blender/GIMP/image-gen rebuild recipe, provenance and manifest gate) |
| Art Refiner | `07-art-refiner.md` | What exact geometry/material/label fix buys the most detail? |
| Programmer | `08-programmer.md` | What is the technical truth (input, perf, architecture)? |
| Audio Engineer | `09-audio-engineer.md` | Can the city be heard — score, crowd, SFX, TTS? |
| DeepSeek Harness + AI | `10-deepseek-harness.md` | Is the workflow repeatable? Is the AI grounded and safe? |
| Player Kinds | `11-player-kinds.md` | Does each kind of player (sadist, vice-addict, tyrant, Machiavellian, eugenicist, ascetic, role-player) have a supported verb loop and identity? |
| Crime Economics | `12-crime-economics.md` | Does crime pay? Are the illicit sources, sinks and consequences closed, legible and tested? |
| Chemist | `13-chemist.md` | Are substances, dosing, poison, addiction, side effects and the Chemist office faithful as gameplay? |
| Zersetzunger | `14-zersetzung-officer.md` | Can a covert operator run a real, legible subversion loop — and do rival schemes count? |
| Propagandist | `15-propagandist.md` | Does information warfare change what the city believes, and can the player see it? |
| Economist | `16-economist.md` | Do treasury, trade, licences, fees and rations close as a sane economy? |
The first ten are the core panel (the original fourteen roles, consolidated).
At the user's direction, Wave 19 expanded the team with seats 11–16 so the panel
also hears the different player kinds, crime economics, the chemist, the
Zersetzunger, the propagandist and the economist; Wave 74 (user direction,
2026-12-23) added the dark-gamers triad seat and the dedicated Psychiatrist;
Wave 87 added the nineteenth seat, Asset Forge. These are distinct voices, not
synonyms to merge back into the core seats. At the user's direction
(2026-12-24) **Wave 91 consolidated the panel back to sixteen actors** to match
the sixteen-agent concurrency ceiling: seats 17–18 are merged into seat 03
(dark-triad gamers + Psychiatrist) and seat 19 (Asset Forge) into seat 06, each
kept as a labelled subsection of that seat's single report. Waves 87–90 keep
their historical nineteen-seat roster. A wave opened before the expansion
(Wave 1, 13–18) keeps its original ten-report roster; review waves from Wave 19
require all sixteen reports, from Wave 74 eighteen, from Wave 87 nineteen, and
from Wave 91 sixteen again (the consolidated roster). Implementation-only
follow-up waves (four seats, e.g. Wave 20) use the gate's `--implementation` flag
and validate their present reports; do not confuse them with review waves.

### Seat identities — the same sixteen agents, wave after wave (Wave 118)

The seats are **persistent agent identities**, not per-wave roles. Each is one agent named
`seat-01` … `seat-16` — lower-case, zero-padded, exactly the Wave 91 roster order and the
same numbers as its report file. The same sixteen agents write the review wave and then
implement their own findings in the implementation wave:

| Agent | Seat | Report file |
| :--- | :--- | :--- |
| `seat-01` | Redteam + Testing | `01-redteam-and-testing.md` |
| `seat-02` | Gameplay + Onboarding | `02-gameplay-and-onboarding.md` |
| `seat-03` | Psychologist + Player Personas (+ merged 17–18) | `03-player-psychology-personas.md` |
| `seat-04` | Eugenicist | `04-eugenicist-doctrine.md` |
| `seat-05` | Storyteller + Lore | `05-storyteller-lore.md` |
| `seat-06` | Art Director (+ merged 19) | `06-art-director.md` |
| `seat-07` | Art Refiner | `07-art-refiner.md` |
| `seat-08` | Programmer | `08-programmer.md` |
| `seat-09` | Audio Engineer | `09-audio-engineer.md` |
| `seat-10` | DeepSeek Harness + AI | `10-deepseek-harness.md` |
| `seat-11` | Player Kinds | `11-player-kinds.md` |
| `seat-12` | Crime Economics | `12-crime-economics.md` |
| `seat-13` | Chemist | `13-chemist.md` |
| `seat-14` | Zersetzunger | `14-zersetzung-officer.md` |
| `seat-15` | Propagandist | `15-propagandist.md` |
| `seat-16` | Economist | `16-economist.md` |

Rules:
- **Dispatch by seat, never by lane.** Lane / workstream letters (Lane A–E) group work
  for the lead; they are never agent names and never report filenames. The report keeps the
  seat filename (e.g. `docs/gamedev-team/wave-118/01-redteam-and-testing.md`).
- **Reuse the existing seat agent.** Send `send_message` to `seat-NN` with its role, the wave
  brief and its own previous findings — an idle seat wakes with the message. Do not spawn a
  fresh agent per wave or per lane (`lane-a`, `wave118-seat-01`): the name collision is
  rejected, and the role identity is lost. Spawn a seat only once per session, when it does
  not exist yet (name `seat-NN`, description = the seat's name), and reuse it from then on.
- **One owner per file.** The wave brief's Seat roster table says which seat owns which file
  slice; another seat that needs a change in an owned file writes it under `Wiring notes
  (lead)` in its report and builds a new pure module instead of editing.
- **Implementation waves are seat waves too:** each seat implements the finding of its own
  report; the lead integrates, runs the gate, and writes synthesis.

## Wave lifecycle

1. **Open the wave.** Lead writes/updates `docs/gamedev-team/README.md` (wave log).
   Create one shared task per seat with a disjoint `write_scopes` entry and
   `blocked_by` as needed. If a synthesis is scheduled, create a lead-owned task
   blocked by the seats, and create it before the seats start.
2. **Seat turn.** Claim the task (`team_task_get` → `team_task_update` claim with
   current revision) → read the read-first list → write **only** the one report
   file → complete the task. Reply with a short summary and path. A seat is
   **read-only** unless its task explicitly says implement.
3. **Gate before synthesis.** `npm run wave:check -- --wave N`.
   `npm run wave:check -- --wave N --require-synthesis` once the synthesis exists.
   `git status --short` should show nothing unexpected outside the wave folder
   (remember the pre-wave working tree may already be dirty). For a review wave
   from Wave 19 the gate fails closed on a missing seat (16/16; 18/18 from
   Wave 74; 19/19 for Waves 87–90; 16/16 again from Wave 91, the consolidated
   roster) and requires
   `Evidence inspected` and `Findings` as well as the three original frozen
   headings. For an implementation-only follow-up wave pass `--implementation`:
   `npm run wave:check -- --wave 20 --implementation --require-synthesis`;
   it validates the reports that exist instead of demanding the full roster.
4. **Synthesize.** Lead reads the reports, resolves conflicts, ranks accepted
   Wave-2 tasks (owner, files, acceptance, rollback), rejects with a reason, and
   writes `00-synthesis.md`. The Wave-2 queue goes in `LEARNINGS.md` too.
5. **Implement next wave.** Only accepted, disjoint file scopes. Run `npm run lint`,
   the focused `tsx --test` files, the one focused SwiftShader E2E, then the whole
   `npm test`, then `npm run --silent test:parity` (exit 0, `summary.ok: true`);
   capture screenshots via the E2E. If any primary verb changed or a
   fix should make a verb work, run the critical-verb smoke both ways:
   `npm run smoke:verbs -- --json` (whole manifest, exit 0) and
   `npm run smoke:verbs -- --only <id>` (one verb). Prefer one district/ritual per
   iteration. Do not re-introduce the old screen overlay.
   Dispatch by seat: `send_message` the same `seat-NN` agents that wrote the review,
   each with the slice it owns in the new brief's Seat roster (one owner per file);
   a lane is a workstream for the lead, not an agent name.
6. **Validate wave.** Redteam/Testing + the owning specialists re-review the
   changes; update `LEARNINGS.md` with what held/failed.

## Report contract (freeze these headings)

Every seat report starts with `# Wave N — <Seat> Review`. The gate enforces the `# Wave <N> — ` prefix for every seat report in a full review wave, then:

1. `## Verdict` — one paragraph + a grade/conditional pass; no vague praise.
2. `## Evidence inspected` — the actual files, images, commands and measurements. Full review waves must include at least one executed-evidence `file:line` anchor.
3. `## Findings` — a table with ID, severity (P0/P1/P2), evidence (`file:line` or
   command output), impact/repro, recommended fix. Include what is already strong.
4. `## Wave-2 task` — **at least one concrete task** with goal, files, acceptance,
   out of scope, and a runner-up when relevant. One seat, one task is enough.
5. `## Confidence` — high/medium/low and an explicit **Unverified** list (what you
   did not run) + a read-only footer ("only file written is this report" or "no app/tests/git changes").

Aim for 150–250 lines; the gate warns (does not fail) outside that range. Full review
waves are machine-checked on the H1 prefix, evidence anchor, the word `Unverified`
and the read-only footer. Placeholder marker words `TODO`, `TBD`, `FIXME` are checked
uppercase-only (`todo`/`tbd`/`fixme` in prose pass), `{{…}}` and `[PLACEHOLDER]`
always fail, and unfilled phrases ("Filled after", "to be filled", "lorem ipsum")
fail outside quoted or code text. `--implementation` waves and historical waves
already passing stay green. High signal beats prose. Never claim a test/browser/Blender
run you did not perform. Evidence grammar: `file:line`, exact copy, measured
numbers, or a URL/command. Use the template in
[`docs/gamedev-team/REPORT_TEMPLATE.md`](../../../docs/gamedev-team/REPORT_TEMPLATE.md).

## Seat brief template

```text
You are the <SEAT> on the Lex Atlantis: Imperium gamedev team, Wave N (review only).
Workspace: /Users/damientrog/antigravity/Lex-Atlantis-Imperium.
Claim shared task task-XX (team_task_get → team_task_update claim, current revision).
Read first: <3–6 named files + relevant guide>. Do not trust old narration — inspect.
Question: <one sharp question>. Non-goals: review only; no app/tests/other docs/git edits;
do not re-introduce a softening overlay.
Deliverable: ONLY write docs/gamedev-team/wave-N/<NN-seat>.md with the frozen headings
(Verdict / Evidence inspected / Findings / Wave-2 task / Confidence). One concrete
Wave-2 task, sized for a few files and one focused E2E. State what you did not verify.
Complete task-XX and reply with ≤10 lines + the path.
```

## Verification gates

- Before synthesis: `npm run wave:check -- --wave N --require-synthesis`; `--json`
  prints `{ wave, ok, reports, missing, issues, warnings, synthesis, parity, unit }`. Add
  `--implementation` for implementation-only follow-up waves (e.g. Wave 20).
  When `scripts/test-parity.mjs` + `scripts/test-parity-manifest.json` exist under
  `--root` the gate also runs the parity check and fails on a red run (reported as
  `parity: { ran, ok, exitCode, summary }`); fixture roots without them skip it,
  `--no-parity` opts out and `--parity` requires it.
- Unit fleet in the gate (Wave 102, W2-PROGRAMMER-101-01): when `--root` ships
  `src/game/*.test.ts` and `node_modules/.bin/tsx`, `wave:check` runs
  `tsx --test --test-reporter=tap <files>` and reports `unit: { ran, ok, exitCode,
  summary }`. PASS requires the runner to exit 0 and a green TAP summary: plan line
  equals trailing `# tests` equals the unit-file count (>0), `pass === tests`, and
  fail/cancelled/skipped/todo are 0 with no top-level `not ok`. A red suite blocks
  PASS. Unit files present without the runner fail closed; fixture roots with no unit
  fleet skip unit; `--no-unit` opts out, `--unit` requires the fleet and runner.
- After code changes: `npm run lint` → focused `tsx --test <files>` → `npm run build`
  → `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/<focused>.mjs` (default GPU path) → `npm test`
  → `npm run --silent test:parity` (exit 0).
  `SWIFTSHADER=1` is only an explicit fallback on hosts without a GPU; its lighting
  and outlines are not the player-visible tier.
- Test parity (`npm run --silent test:parity`, W2-TEST-95-01): `scripts/test-parity.mjs
  --json` re-checks every `src/game/*.test.ts` against the committed
  `scripts/test-parity-manifest.json` — per-file raw + lexical assertion counts, every
  original case name still a literal token, one CASES table with the original
  logical-case count, and the exact file census. Exit 0 with `summary.ok: true`;
  stdout is one JSON document (`summary.files/rawAssertions/baselineRawAssertions/
  lexicalAssertions/baselineLexicalAssertions/nameChecks/missingFiles/extraFiles/
  problems`), stderr carries the one-line summary
  `files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 ... problems=0`
  plus `PARITY OK`. Exit 1 names the drifting file(s) on stderr and in
  `summary.problems` / `missingFiles` / `extraFiles` when a CASES row or assertion is
  removed, a case name is lost, or a `src/game/*.test.ts` file appears/disappears.
  Wave 102 adds live bindings: row *i*'s name must equal the manifest's
  `caseNames[i]`; its second element must be a runnable callback (non-empty
  arrow/function, same-file helper expression, or same-file helper call); and the
  file must have exactly one top-level `test()` runner that iterates `CASES` and
  invokes `run()`. Renamed, swapped or gutted rows and deleted runners are rejected;
  `summary.caseRows/boundRows/runnableRows/runnerChecks` expose the coverage.
  `node scripts/test-parity-selftest.mjs` must pass: clean fixture green, deleted
  `test()`, gutted `() => {}` row, swapped names and `undefined` callback each rejected.
  Never refresh the manifest to turn a red parity run green — fix the test or get a
  lead decision.
- Critical-verb smoke (`npm run smoke:verbs`, W2-VERB-SMOKE-01): the manifest in
  `tests/e2e/verb-smoke-manifest.mjs` clicks the real primary CTA for the Mädchen
  First Blood entry, the Arena First Blood card, the first Mädchen operation, the
  arena fatality verdict, the HUD Advance Cycle button and the Civic Quarter
  landmark — plus one deliberately ineligible Mädchen seed that must stay
  disabled with a visible refusal reason. Every verb gets a fresh Chrome; a
  browser exception, console.error, WebGL error, missing CTA, disabled eligible
  CTA or dead next-state marker is `failed`; a gated-by-design seed is
  `expected-disabled` (never clicked, never a failure). `--json` is one JSON
  document on stdout — when piping through npm add `--silent` (`npm run --silent
  smoke:verbs -- --json`), otherwise npm prints its own two-line banner first.
  `--only <id>[,<id>]` runs a subset, `--out <file>` writes the JSON document to a
  file (pure even with npm's banner), `--shots <dir>` saves a PNG per verb. It is
  sequential by default (one fresh Chrome + server per verb; `--jobs 2` was tried
  on 2026-12-24 and both WebGL Chromes died with "CDP WebSocket closed", so >1 is
  experimental only). It never builds silently: it tests the current `dist` and
  warns when `dist/index.html` is older than `src`; pass `--build` to rebuild once
  upfront. Each verb is one `?autostart=1` boot; the seed (`hegemon: true` + its
  fixture) is written into the autosave and reloaded through the visible
  Save → Load Autosave dialog. `--guard-fixture` proves the classifier with no
  browser: synthetic browser exception, disabled eligible CTA, missing CTA, dead
  marker and gate-leak cases must come out `failed`; it exits 1 by design when
  the guard is intact.
- Keep a wave small enough that one focused E2E proves it. If an E2E flakes under
  SwiftShader, fix the test race (wait for real state), do not hand-wave it.
- Docs are gameplay: update `doctrine/civic-life-and-quarter.md`,
  `docs/dev/civic-art-direction.md`, `DOCUMENTATION.md` for new features; docs/parity
  tests must stay green. Reports under `docs/gamedev-team/` are not top-level
  guides and do not need a DOCUMENTATION directory row.

## DSH notes

- Seats: the persistent agents `seat-01` … `seat-16` (Wave 91 roster order, same
  numbers as their report files — see "Seat identities" above). Spawn each once
  per session (`subagent`, unique lower-case name, description = its seat) and
  reuse it for every wave with `send_message`. Max 16 active, depth 2. For a
  review wave, wake all seats concurrently and keep the lead free for synthesis.
  `workflow` is for fanning out/mapping many reports or read-only extraction, not
  for authoring files that need write scopes.
- Shared tasks: the lead creates them, seats claim/complete them; readiness
  never starts an owner — message the seat with `send_message` if needed.
- Use `deepseek-flash` (default, reasoning max) for breadth seats; per-call
  `deepseek-v4-pro` for synthesis/architecture/redteam if judgment pays.
- Scheduling and plugin installs need explicit user permission. Do not auto-install
  plugins; list recommendations and ask.
- Goals: one root goal per campaign (review → implement → validate); after a
  resume re-arm it; seats should not create their own goals.
- Keep `LEARNINGS.md` append-only and short: accepted, rejected, what held, what
  failed, next queue.

## Don't

- Don't let a seat edit app code in a review wave.
- Don't drop or merge the expanded voices (11–16) back into the core seats, and don't
  add a further seat without the user's direction. The one sanctioned merge is the
  user-directed Wave 91 consolidation: seats 17–18 live inside seat 03 and seat 19
  inside seat 06 — keep those labelled subsections.
- Don't write a report without `file:line`/measured evidence.
- Don't add a new 2D dashboard for an AI/world feature; wire it into the speech
  bubble, dossier, barker, companion drawer or world cue.
- Don't touch `world-ink-wash` (removed) or bake blur/vignette back into the 3D
  canvas; use sharp model-space ink lines and material/light detail.
