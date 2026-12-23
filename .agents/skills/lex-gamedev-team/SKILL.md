---
name: lex-gamedev-team
description: 'Run a review → implement → validate wave with the Atlantis gamedevelopment team: eighteen specialist seats, shared tasks, evidence-backed wave reports, a synthesis and a repeatable wiring/verification gate for 3D-world work in Lex Atlantis: Imperium.'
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

## The eighteen seats (plus lead)

| Seat | File in `docs/gamedev-team/wave-N/` | Question |
| :--- | :--- | :--- |
| Redteam + Testing | `01-redteam-and-testing.md` | How can we break it? What test is missing? |
| Gameplay + Onboarding | `02-gameplay-and-onboarding.md` | Does the first ten minutes work? |
| Psychologist + Personas | `03-player-psychology-personas.md` | Do criminal / sadistic / Machiavellian players feel agency? |
| Eugenicist | `04-eugenicist-doctrine.md` | Is the heredity/breeding doctrine faithfully and safely staged? |
| Storyteller + Lore | `05-storyteller-lore.md` | Does the city tell the story? |
| Art Director | `06-art-director.md` | Does it read as ink-woodcut cyberpunk? |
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
| Wicked / Sadistic / Machiavellian Gamers | `17-wicked-sadistic-machiavellian-gamers.md` | Does the dark playstyle triad — wicked transgressor, sadist who savours suffering, Machiavellian schemer — each have a supported verb loop, honest trade-offs and an identity that answers back? |
| Psychiatrist | `18-psychiatrist.md` | Is the mind of Atlantis real — psyche states, asylum therapy, the court psychiatrist and the Psychiatrist office faithful as gameplay? |

The first ten are the core panel (the original fourteen roles, consolidated).
At the user's direction, Wave 19 expanded the team with seats 11–16 so the panel
also hears the different player kinds, crime economics, the chemist, the
Zersetzunger, the propagandist and the economist; Wave 74 (user direction,
2026-12-23) added the dark-gamers triad seat and the dedicated Psychiatrist.
These are distinct voices, not synonyms to merge back into the core seats. A
wave opened before the expansion (Wave 1, 13–18) keeps its original ten-report
roster; review waves from Wave 19 require all sixteen reports, and review waves
from Wave 74 require all eighteen. Implementation-only follow-up waves (four
seats, e.g. Wave 20) use the gate's `--implementation` flag and validate their present
reports; do not confuse them with review waves.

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
   from Wave 19 the gate fails closed on a missing seat (16/16, 18/18 from
   Wave 74) and requires
   `Evidence inspected` and `Findings` as well as the three original frozen
   headings. For an implementation-only follow-up wave pass `--implementation`:
   `npm run wave:check -- --wave 20 --implementation --require-synthesis`;
   it validates the reports that exist instead of demanding the full roster.
4. **Synthesize.** Lead reads the reports, resolves conflicts, ranks accepted
   Wave-2 tasks (owner, files, acceptance, rollback), rejects with a reason, and
   writes `00-synthesis.md`. The Wave-2 queue goes in `LEARNINGS.md` too.
5. **Implement next wave.** Only accepted, disjoint file scopes. Run `npm run lint`,
   the focused `tsx --test` files, the one focused SwiftShader E2E, then the whole
   `npm test`; capture screenshots via the E2E. Prefer one district/ritual per
   iteration. Do not re-introduce the old screen overlay.
6. **Validate wave.** Redteam/Testing + the owning specialists re-review the
   changes; update `LEARNINGS.md` with what held/failed.

## Report contract (freeze these headings)

Every seat report starts with `# Wave N — <Seat> Review`, then:

1. `## Verdict` — one paragraph + a grade/conditional pass; no vague praise.
2. `## Evidence inspected` — the actual files, images, commands and measurements.
3. `## Findings` — a table with ID, severity (P0/P1/P2), evidence (`file:line` or
   command output), impact/repro, recommended fix. Include what is already strong.
4. `## Wave-2 task` — **at least one concrete task** with goal, files, acceptance,
   out of scope, and a runner-up when relevant. One seat, one task is enough.
5. `## Confidence` — high/medium/low and an explicit **Unverified** list (what you
   did not run) + a read-only footer ("only file written is this report").

Aim for 150–250 lines. High signal beats prose. Never claim a test/browser/Blender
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
  prints `{ wave, ok, reports, missing, issues, warnings, synthesis }`. Add
  `--implementation` for implementation-only follow-up waves (e.g. Wave 20).
- After code changes: `npm run lint` → focused `tsx --test <files>` → `npm run build`
  → `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/<focused>.mjs` (default GPU path) → `npm test`.
  `SWIFTSHADER=1` is only an explicit fallback on hosts without a GPU; its lighting
  and outlines are not the player-visible tier.
- Keep a wave small enough that one focused E2E proves it. If an E2E flakes under
  SwiftShader, fix the test race (wait for real state), do not hand-wave it.
- Docs are gameplay: update `docs/civic-life-and-quarter.md`,
  `docs/civic-art-direction.md`, `DOCUMENTATION.md` for new features; docs/parity
  tests must stay green. Reports under `docs/gamedev-team/` are not top-level
  guides and do not need a DOCUMENTATION directory row.

## DSH notes

- Seats: `subagent` (or `subagent_fork`) with a unique lower-case name; max 16
  active, depth 2. For a review wave, spawn all seats concurrently and keep the
  lead free for synthesis. `workflow` is for fanning out/mapping many reports or
  read-only extraction, not for authoring files that need write scopes.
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
  add a further seat without the user's direction.
- Don't write a report without `file:line`/measured evidence.
- Don't add a new 2D dashboard for an AI/world feature; wire it into the speech
  bubble, dossier, barker, companion drawer or world cue.
- Don't touch `world-ink-wash` (removed) or bake blur/vignette back into the 3D
  canvas; use sharp model-space ink lines and material/light detail.
