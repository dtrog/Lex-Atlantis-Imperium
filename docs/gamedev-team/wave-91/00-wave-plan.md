# Wave 91 — "The Blood and the Blade" (full sixteen-actor review)

*Opened 2026-12-24 by the lead for the new `/goal` campaign cycle.*

## North star

A neo-Roman cyberpunk immersive 3D simulator and strategy game — fun, immersive,
graphically stunning and addictive. The walkable 3D world stays the primary play
surface; no new 2D dashboard bloat. Simplify, refactor, polish, test.

## Baseline at open

- Repository: `/Users/damientrog/antigravity/Lex-Atlantis-Imperium`.
- HEAD: `3817920` (2026-12-24), working tree clean at wave open.
- `npm test`: 2,544 tests, 2,544 pass, 0 fail, ~18.96 s.
- 251 test files in `src/game/`; the largest is `docParityRegistry.test.ts` at ~10,053 lines.
- Recent history to read: `02583c5` (fiscus pricing), `1bf9ab5` (wave-88 red-team follow-ups),
  `3817920` (Acta Diurna, arena trials, ascetic engine, asset provenance, gimpi skill).
- Waves 87–89 reports are the previous review/synthesis/implementation trail;
  Wave 89's seven accepted tasks and its close-out are in `docs/gamedev-team/wave-89/`.

## Fresh user reports this wave (must be handled by the seats, not assumed away)

1. Sending a Mädchen to the sand via Domus or the Arena for her first blood **crashes the game**.
2. **Fatalities and humiliations need more animation work.**
3. **Mädchen missions are always disabled** — the button to actually do them cannot be clicked.
4. Analyse the **massive unit-test suite** for optimisation and relevancy.
5. Iterate with the gamedev, Blender, GIMP and image-generation tooling; enrich the world,
   immerse the player, make the game addictive; consult criminal / sadistic / wicked /
   Machiavellian perspectives, game-dev experts, animation directors and implementors,
   artists and artistic directors, programmers, red-teamers and creative agents.
6. Optimise the team's own workflow, plugins, agents and skills.

## Roster (16 actors from Wave 91; gate requires 16/16)

At the user's direction (2026-12-24, m02439) the panel is consolidated from nineteen
to sixteen actors to match the sixteen-agent concurrency ceiling. The merged duties
are not dropped: former seats 17–18 (dark-triad gamers, Psychiatrist) are folded
into seat 03 and former seat 19 (Asset Forge) into seat 06, each as a labelled
subsection of that seat's single report. This wave therefore has **16 reports**
(`01`–`16`); `17-…`, `18-…` and `19-…` are not separate files. Waves 87–90 keep
their historical nineteen-seat roster.

| # | Seat | Report file | Distinct focus this wave |
| :-- | :--- | :--- | :--- |
| 01 | Redteam + Testing | `01-redteam-and-testing.md` | Reproduce the Mädchen first-blood crash (Domus + Arena paths) and the disabled mission buttons from source; red-team Wave 88–90 changes |
| 02 | Gameplay + Onboarding | `02-gameplay-and-onboarding.md` | First ten minutes; the Mädchen route from enrolment to Elite ops; why the mission CTA is unusable |
| 03 | Psychologist + Personas (+ merged seats 17–18: Wicked/Sadistic/Machiavellian Gamers, Psychiatrist) | `03-player-psychology-personas.md` | Addiction/immersion loop; arousal & payoff of fatality/humiliation; frustration of disabled verbs. **Merged:** why dark-triad payoffs lack addictive pull, transgressive-but-satirical consequences; inner cost — trauma, bloodlust, asceticism, bonds (see subsections) |
| 04 | Eugenicist | `04-eugenicist-doctrine.md` | Heredity/breeding doctrine and the Mädchen blood-rite link after Waves 88–90 |
| 05 | Storyteller + Lore | `05-storyteller-lore.md` | Arena spectacle narrative, Acta Diurna, environmental storytelling |
| 06 | Art Director (+ merged seat 19: Asset Forge — Blender · GIMP · Image-Gen) | `06-art-director.md` | Art direction for fatality/humiliation staging; what is missing to be graphically stunning. **Merged:** one concrete new arena animation/asset brief with generator path, budgets, provenance and acceptance |
| 07 | Art Refiner | `07-art-refiner.md` | Exact geometry/material/lighting/timing fixes for spectacle animation |
| 08 | Programmer | `08-programmer.md` | **Unit-test suite audit** (size, duplication, relevance, fragility, speed) + arena architecture |
| 09 | Audio Engineer | `09-audio-engineer.md` | Finisher/humiliation sound, crowd, sync with animation beats |
| 10 | DeepSeek Harness + AI | `10-deepseek-harness.md` | Workflow/plugins/skills/agents optimisation; AI grounding |
| 11 | Player Kinds | `11-player-kinds.md` | Does each kind still have a supported verb loop after recent changes? Dark triad especially |
| 12 | Crime Economics | `12-crime-economics.md` | Illicit loops after fiscus pricing, propaganda belief, reduced rations |
| 13 | Chemist | `13-chemist.md` | Substances, dosing, addiction, Chemist office after recent chem-ledger work |
| 14 | Zersetzunger | `14-zersetzung-officer.md` | Covert subversion loop after the dead-rival guard |
| 15 | Propagandist | `15-propagandist.md` | New eight domestic crafts + belief vector: does the city believe differently? |
| 16 | Economist | `16-economist.md` | Closed economy, dominant strategies, fiscus + ration changes |

## Lifecycle

1. Seats are read-only and write **only** their one report file under `docs/gamedev-team/wave-91/`.
   Each claims its shared task, cites `file:line` or measured evidence, and ends with one
   concrete Wave-2 task.
2. Lead gate: `npm run wave:check -- --wave 91 --require-synthesis` after synthesis.
3. Lead synthesis: rank accepted tasks; then a focused implementation wave (disjoint scopes),
   including asset work via the Blender/GIMP/image-gen pipeline.
4. Validate with lint, focused tests, build, focused E2E and full `npm test`. Record learnings.

## Rules

- No seat edits app code, tests, other docs or git state during the review.
- Do not trust old narration: read the current bytes; the tree may move under concurrent commits.
- Reports end with the read-only footer and an explicit **Unverified** list.
- The user's report of a crash or a disabled button is accepted as a symptom to investigate,
  not as a proven root cause — establish the exact repro and code path.
