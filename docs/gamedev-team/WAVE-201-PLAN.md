# Next iteration (Wave 201) — sixteen-seat review → prioritized backlog

> Persisted so the plan does not get lost. This review does **not** run in the current wave.
> It launches the moment the current AgentTeams implementation wave (Wave 200, team `atlantis-stage-197`) closes
> (integrator `t10` runs the verification gate, chronicler `t5` writes the wave report).

## What it is
The sixteen review experts are the *elicitation* step: they read the game, doctrine and working tree and
each writes one report. The lead then merges all sixteen into `docs/gamedev-team/wave-201/00-synthesis.md` —
the **playbook / prioritized backlog** ordered by criticality (P0 → P1 → P2) and importance.
Those entries are the user stories, tasks and bugs that are then resolved step by step, wave by wave,
by the implementation/graphics/proof agents already in use.

## Launch rules
- 16 fresh role-named agents in parallel (the 16-agent limit).
- Launch via subagents (`tools.subagent`), because an AgentTeams team caps at 8 members.
- Never reuse an implementer or graphics agent as a reviewer — new agents, named for their role.
- Review-only: each seat writes **only** `docs/gamedev-team/wave-201/<NN file>.md`.

## The sixteen seats
| # | name | role | file | question |
|---|------|------|------|----------|
| 01 | redteam-testing | Redteam + Testing | 01-redteam-and-testing.md | How can we break it? What test is missing? |
| 02 | gameplay-onboarding | Gameplay + Onboarding | 02-gameplay-and-onboarding.md | Does the first ten minutes work? |
| 03 | player-psychology | Psychologist + Player Personas (+17–18) | 03-player-psychology-personas.md | Do criminal/sadistic/Machiavellian players feel agency; does the dark-triad payoff and inner cost land? |
| 04 | eugenicist | Eugenicist | 04-eugenicist-doctrine.md | Is the heredity/breeding doctrine faithfully and safely staged? |
| 05 | storyteller-lore | Storyteller + Lore | 05-storyteller-lore.md | Does the city tell the story? |
| 06 | art-director | Art Director (+19) | 06-art-director.md | Does it read as ink-woodcut cyberpunk? (+ Asset Forge subsection) |
| 07 | art-refiner | Art Refiner | 07-art-refiner.md | What exact geometry/material/label fix buys the most detail? |
| 08 | programmer | Programmer | 08-programmer.md | What is the technical truth (input, perf, architecture)? |
| 09 | audio-engineer | Audio Engineer | 09-audio-engineer.md | Can the city be heard — score, crowd, SFX, TTS? |
| 10 | deepseek-harness | DeepSeek Harness + AI | 10-deepseek-harness.md | Is the workflow repeatable? Is the AI grounded and safe? |
| 11 | player-kinds | Player Kinds | 11-player-kinds.md | Does each player kind have a supported verb loop and identity? |
| 12 | deus-ex-machina | Deus Ex Machina — Markus Vellus | 12-deus-ex-machina.md | Does the game read as Atlantis propaganda the Shadow Councillor himself would sign — and where does Markus Vellus find it weak, off-message or unconvincing doctrine for his city? |
| 13 | chemist | Chemist | 13-chemist.md | Are substances, dosing, poison, addiction, side effects faithful? |
| 14 | zersetzunger | Zersetzunger | 14-zersetzung-officer.md | Can a covert operator run a legible subversion loop; do rival schemes count? |
| 15 | propagandist | Propagandist | 15-propagandist.md | Does information warfare change what the city believes? |
| 16 | economist | Economist (+ crime economics) | 16-economist.md | Do treasury, trade, licences, fees and rations close as a sane economy — and does crime pay, with sources/sinks/consequences closed? |

## Report contract (from `.agents/skills/lex-gamedev-team/SKILL.md`)
- H1 exactly `# Wave 201 — <Seat> Review`; frozen headings `## Verdict`, `## Evidence inspected`
  (≥1 executed-evidence file:line anchor), `## Findings` (ID, severity P0/P1/P2, evidence, impact/repro,
  recommended fix — include what is already strong), `## Wave-2 task` (≥1 concrete task: goal, files,
  acceptance, out of scope), `## Confidence` (high/medium/low + explicit Unverified list + read-only footer).
- 150–250 lines; no placeholder words (TODO/TBD/FIXME, `{{}}`, `[PLACEHOLDER]`).

## Gate
`node scripts/gamedev-wave.mjs --wave 201 --require-synthesis --json` (full review wave demands 16/16 reports).
