---
name: lex-gamedev-team
description: 'Run a review → implement → validate wave with the Atlantis gamedevelopment team: sixteen specialist seats (Wave 91 consolidated roster; Crime Economics folded into Economist and Markus Vellus added as the in-fiction author critic 2026-12-26), shared tasks, evidence-backed wave reports, a synthesis and a repeatable wiring/verification gate for 3D-world work in Lex Atlantis: Imperium.'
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
| Deus Ex Machina — Markus Vellus | `12-deus-ex-machina.md` | The in-fiction author critic, in character: Markus Vellus, Shadow Councillor and doctrinal writer/propagandist of Atlantis. Would he sign this city's propaganda — and where does he find it weak or off-message against his own doctrine? |
| Chemist | `13-chemist.md` | Are substances, dosing, poison, addiction, side effects and the Chemist office faithful as gameplay? |
| Zersetzunger | `14-zersetzung-officer.md` | Can a covert operator run a real, legible subversion loop — and do rival schemes count? |
| Propagandist | `15-propagandist.md` | Does information warfare change what the city believes, and can the player see it? |
| Economist **+ crime economics** | `16-economist.md` | Do treasury, trade, licences, fees and rations close as a sane economy — and does crime pay, with illicit sources, sinks and consequences closed, legible and tested? |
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
from Wave 91 sixteen again (the consolidated roster): the 2026-12-26 fold retired
Crime Economics into Economist, and the freed seat 12 was given to Markus Vellus
as the in-fiction author critic (Deus Ex Machina). Implementation-only
follow-up waves (four seats, e.g. Wave 20) use the gate's `--implementation` flag
and validate their present reports; do not confuse them with review waves.

### Seat identities — the same sixteen agents, wave after wave

The seats are **persistent agent identities**, not per-wave roles. Each seat is one agent named
by its **role name** — lower-case, hyphenated — matched to the seat number and report file
below. Use these role names as agent names (never `seat-NN`, a lane, or a wave prefix). The
same sixteen agents write the review wave and then implement their own findings in the
implementation wave:

| Agent | Seat | Report file |
| :--- | :--- | :--- |
| `redteam-testing` | Redteam + Testing | `01-redteam-and-testing.md` |
| `gameplay-onboarding` | Gameplay + Onboarding | `02-gameplay-and-onboarding.md` |
| `player-psychology` | Psychologist + Player Personas (+ merged 17–18) | `03-player-psychology-personas.md` |
| `eugenicist` | Eugenicist | `04-eugenicist-doctrine.md` |
| `storyteller-lore` | Storyteller + Lore | `05-storyteller-lore.md` |
| `art-director` | Art Director (+ merged 19) | `06-art-director.md` |
| `art-refiner` | Art Refiner | `07-art-refiner.md` |
| `programmer` | Programmer | `08-programmer.md` |
| `audio-engineer` | Audio Engineer | `09-audio-engineer.md` |
| `deepseek-harness` | DeepSeek Harness + AI | `10-deepseek-harness.md` |
| `player-kinds` | Player Kinds | `11-player-kinds.md` |
| `deus-ex-machina` | Deus Ex Machina — Markus Vellus | `12-deus-ex-machina.md` |
| `chemist` | Chemist | `13-chemist.md` |
| `zersetzunger` | Zersetzunger | `14-zersetzung-officer.md` |
| `propagandist` | Propagandist | `15-propagandist.md` |
| `economist` | Economist (+ crime economics) | `16-economist.md` |

Each seat's standing brief is `.agents/skills/lex-gamedev-team/seats/<agent-name>.md`
(role, question, report file, H1, how a review wave runs). **The agent reads its own
brief** — the lead's dispatch message only needs the wave number and the shared task
id, plus any wave-specific read-first files. Do not restate the role or question.

**Doctrine first, standing — and in character.** Every seat starts from the two
fundaments — the most important texts in this repository: `doctrine/theory-codex/doctrine-prompt.md`
(the 19-volumen Lex Atlantis codex) and `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt`
(the AI governance framework). Read these first, before any code, then the readable volumes in
`doctrine/*.md` (16 files: arena, the Jungen, eugenics, finance, lore, office practica,
servitude, Zersetzung, …). Several seats' questions are defined in those texts. The
`doctrine/theory-codex/doctrine-prompt.json` is the canonical machine copy with
line anchors; where the readable text disagrees with it, the JSON wins. Seat
briefs repeat this as step 3.

Rules:
- **Dispatch by seat, never by lane.** Lane / workstream letters (Lane A–E) group work
  for the lead; they are never agent names and never report filenames. The report keeps the
  seat filename (e.g. `docs/gamedev-team/wave-118/01-redteam-and-testing.md`).
- **Reuse the existing seat agent.** Send `send_message` to the role-named agent (e.g.
  `redteam-testing`) with its role, the wave brief and its own previous findings — an idle
  seat wakes with the message. Do not spawn a fresh agent per wave or per lane (`lane-a`,
  `wave118-seat-01`): the name collision is rejected, and the role identity is lost. Spawn a
  seat only once per session, when it does not exist yet (name = its role name, description =
  the seat's name), and reuse it from then on.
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
   current revision) → read your standing seat brief and the read-first list → read the
   two doctrine fundaments first (`doctrine/theory-codex/doctrine-prompt.md` and
   `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt`), then the
   `doctrine/*.md` volumes → write **only** the one report file → complete the task.
   Reply with a short summary and path. A seat is **read-only** unless its task
   explicitly says implement.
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
   `npm test`; capture screenshots via the E2E. If any primary verb changed or a
   fix should make a verb work, run the critical-verb smoke both ways:
   `npm run smoke:verbs -- --json` (whole manifest, exit 0) and
   `npm run smoke:verbs -- --only <id>` (one verb). Prefer one district/ritual per
   iteration. Do not re-introduce the old screen overlay.
   Dispatch by seat: `send_message` the same role-named agents that wrote the review
   (e.g. `redteam-testing`, `gameplay-onboarding`), each with the slice it owns in the
   new brief's Seat roster (one owner per file); a lane is a workstream for the lead,
   not an agent name.
6. **Validate wave.** Redteam/Testing + the owning specialists re-review the
   changes; update `LEARNINGS.md` with what held/failed.

## Elicitation cadence — the sixteen seats return every 5th wave

An **elicitation wave** is a full sixteen-seat review: all sixteen role-named agents
(`redteam-testing` … `economist`, see Seat identities) review the shipped game again, write their 16 reports, and the lead merges them
into `wave-N/00-synthesis.md` (the playbook, ranked P0 → P1 → P2 `## Backlog`).
Implementation waves only work that backlog; without the periodic review the team
drifts into tunnel vision.

- **Interval trigger — every 5th wave.** Count wave numbers from the last
  elicitation wave: the 5th wave after it is the next elicitation wave
  (Wave 201 → 206 → 211 → 216 → 221 …). At most four implementation waves intervene.
- **Exhaustion trigger — the playbook is empty.** When the current playbook has no
  open P0/P1/P2 item left, the next wave is the elicitation wave.
- **Before opening any wave, read `docs/gamedev-team/ELICITATION-CADENCE.md`** and
  check its Standing state (last elicitation, implementation waves since, next due
  wave). Update the Standing state and the ledger `docs/gamedev-team/backlog-ledger.md`
  at every wave close; the ledger is how the exhaustion trigger is checked.

## Report contract (freeze these headings)

Every seat report starts with `# <Role> Review` — the seat's role name plus `Review`, no
wave number (e.g. `# Redteam + Testing Review`, `# Storyteller + Lore Review`). The gate
enforces a role review H1 for every seat report in a full review wave, then:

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
Wave N. You are <agent-name> (seat NN, <Role>) on the Lex Atlantis: Imperium gamedev team.
Workspace: /Users/damientrog/antigravity/Lex-Atlantis-Imperium.
Read your standing seat brief first: .agents/skills/lex-gamedev-team/seats/<agent-name>.md
and the skill .agents/skills/lex-gamedev-team/SKILL.md. The brief has your role, question,
report file and contract — the lead does not restate them.
Claim shared task task-XX (team_task_get → team_task_update claim, current revision).
Read first: <3–6 named files + relevant guide>. Do not trust old narration — inspect.
Non-goals: review only; no app/tests/other docs/git edits; do not re-introduce a softening overlay.
Deliverable: ONLY write docs/gamedev-team/wave-N/<NN-seat>.md (150–250 lines, frozen
headings, role-only H1, ≥1 file:line anchor, Unverified, read-only footer, one concrete
Wave-2 task with a unique ### title). State what you did not verify.
Complete task-XX and reply with ≤10 lines + the path.
```

## Verification gates

- Before synthesis: `npm run wave:check -- --wave N --require-synthesis`; `--json`
  prints `{ wave, ok, reports, missing, issues, warnings, synthesis, parity, unit }`. Add
  `--implementation` for implementation-only follow-up waves (e.g. Wave 20).
- Unit fleet in the gate (Wave 102, W2-PROGRAMMER-101-01): when `--root` ships
  `src/game/*.test.ts` and `node_modules/.bin/tsx`, `wave:check` runs
  `tsx --test --test-reporter=tap <files>` and reports `unit: { ran, ok, exitCode,
  summary }`. PASS requires the runner to exit 0 and a green TAP summary: plan line
  equals trailing `# tests` equals the unit-file count (>0), `pass === tests`, and
  fail/cancelled/skipped/todo are 0 with no top-level `not ok`. A red suite blocks
  PASS. Unit files present without the runner fail closed; fixture roots with no unit
  fleet skip unit; `--no-unit` opts out, `--unit` requires the fleet and runner.
- After code changes: `npm run lint` → focused `tsx --test <files>` → `npm run build`
  → `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/<focused>.mjs` (default GPU path) → `npm test`.
  `SWIFTSHADER=1` is only an explicit fallback on hosts without a GPU; its lighting
  and outlines are not the player-visible tier.
- **FORBIDDEN TO EVER ATTEMPT AGAIN — No doc-parity tests & no developer specs in `doctrine/`:**
  `doctrine/*.md` are authoritative, conceptual, in-world imperial texts written in
  Markus Vellus's voice — **never** developer documentation. NEVER recreate
  `docParity*`, `arenaDocParity*`, `docParityRegistry.ts`, or `test-parity*` scripts;
  NEVER write unit tests that assert on prose, DA prices, stat formulas, hex color
  codes, palette gates, or UI hooks inside `doctrine/*.md`; and NEVER inject developer
  specs, DA tables, formulas, CSS pixels, or `data-testid` lists into `doctrine/*.md`.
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
  `docs/dev/civic-art-direction.md`, `DOCUMENTATION.md` for new features. Reports under
  `docs/gamedev-team/` are not top-level
  guides and do not need a DOCUMENTATION directory row.

## DSH notes

- Seats: the persistent role-named agents (`redteam-testing` … `economist` — see
  "Seat identities" above, same numbers as their report files). Spawn each once
  per session (`subagent`, name = the role name, description = its seat) and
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
  add a further seat without the user's direction. The sanctioned roster changes are
  (1) the user-directed Wave 91 consolidation — seats 17–18 live inside seat 03 and
  seat 19 inside seat 06 — keep those labelled subsections — (2) the 2026-12-26 fold
  of Crime Economics into Economist (seat 16), and (3) the 2026-12-26 addition of seat
  12, Deus Ex Machina — Markus Vellus, the in-fiction author critic.
- Don't write a report without `file:line`/measured evidence.
- Don't add a new 2D dashboard for an AI/world feature; wire it into the speech
  bubble, dossier, barker, companion drawer or world cue.
- Don't touch `world-ink-wash` (removed) or bake blur/vignette back into the 3D
  canvas; use sharp model-space ink lines and material/light detail.
