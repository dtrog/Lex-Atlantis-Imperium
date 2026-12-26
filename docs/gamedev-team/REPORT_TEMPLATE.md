# Gamedev Team Report Template

Copy a seat skeleton into `docs/gamedev-team/wave-<N>/<NN-seat>.md`; copy the
synthesis skeleton into `00-synthesis.md`. The gate (`npm run wave:check`) expects
the frozen seat headings (Verdict / Evidence inspected / Findings / Wave-2 task /
Confidence) and a non-empty Wave-2 task; from Wave 19 it also requires all sixteen
seat reports (the ten core seats plus 11–16). Keep reports to 150–250 lines and
delete this instruction block in a real report.

Your identity is your agent name. Read your standing seat brief first:
`.agents/skills/lex-gamedev-team/seats/<agent-name>.md` — it names your seat, your
question, your report file and your H1 (`# <Role> Review`, never a wave number).

Before any code, start from the two fundaments: `doctrine/theory-codex/doctrine-prompt.md`
(the 19-volumen Lex Atlantis codex) and `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt`
(the AI governance framework). Then read the readable volumes in `doctrine/*.md`.
`doctrine/theory-codex/doctrine-prompt.json` is the canonical copy with line anchors.

## Seat report skeleton

```markdown
# <Role> Review

## Verdict
One paragraph: pass / conditional pass / fail + the single most important sentence.
Optional grade and 3 bullets.

## Evidence inspected
- Files/line ranges, images viewed with `read_image`, docs read.
- Commands run and their actual result (do not claim unrun checks).
- For measured claims: the number and how it was measured.

## What is strong (keep)
- The assets/systems worth protecting, with evidence.

## Findings
| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| S-01 | P1 | ... | ... | ... |

Severity: P0 crash/data loss/exploit · P1 breaks the primary loop · P2 real but
recoverable or a11y/test-truth.

## Wave-2 task
### W2-<AREA>-01 — <short title>
- **Goal:** ...
- **Files:** ...
- **Acceptance:** testable statements + commands.
- **Out of scope:** ...
- **Runner-up / next:** ...

## Confidence
- High / medium / low per finding and why.
- **Unverified:** what you did not run or could not see.
- Read-only footer: "Only file written is this report. No app/tests/git changes."
```

## Synthesis skeleton (`00-synthesis.md`)

```markdown
# Wave N Synthesis — The Atlantis Gamedevelopment Team

## One-paragraph verdict
## Seat-by-seat readout
| Seat | Headline | Evidence | Wave-2 task | Disposition (accepted / merged / deferred) |
| :--- | :--- | :--- | :--- | :--- |

## Cross-cutting themes
1. ...

## Conflicts resolved
| Tension | Resolution |
| :--- | :--- |

## Wave N+1 execution plan
**W2-A · <name>** — owner, files, acceptance, rollback.
...

## Confidence & limits
- What was measured vs inferred; what no seat verified.
```

## Wave-2 task fields every seat must supply

- **Goal** — the player-visible or engineering outcome in one sentence.
- **Files** — exact files/paths the lead may edit (no overlap with another accepted task).
- **Acceptance** — what must be true, which focused test/E2E proves it.
- **Out of scope** — prevents scope creep.
- **Runner-up** — the next best task if the first is not accepted.

## Evidence grammar

- `path:line` or `path:line-line` for a claim about code.
- Measured number + method ("2,873 draw calls/frame, M1, 1147×720, 60.3 rAF/s").
- Exact visible copy in backticks if it is a UI finding.
- A command and its actual summary (e.g. `npm test` → `2012 pass / 0 fail`).
- Anything not executed goes under **Unverified** — never imply a run that did not happen.