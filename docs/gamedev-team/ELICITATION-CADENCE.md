# Elicitation cadence (anti-tunnel-vision)

## Purpose
Implementation waves work a playbook's **ranked backlog**. If the backlog is the only source of tasks,
the implementation/graphics/proof agents end up self-generating work and the game drifts — tunnel vision.
An **elicitation wave** is the counter: the sixteen expert seats review the game, write reports, and the lead
merges them into `docs/gamedev-team/wave-N/00-synthesis.md` (the playbook), ranked by criticality (P0 → P1 → P2).
Those ranked entries are the user stories, tasks and bugs that the following implementation waves then resolve.

## When to run an elicitation wave (whichever fires first)
1. **Interval trigger — every 5th wave.** Count wave numbers from the last elicitation wave: the 5th wave after it
   is the next elicitation wave (Wave 201 → 206 → 211 → 216 → 221 …). At most four implementation waves may
   intervene. Count wave numbers, not only implementation waves — do not add a fifth implementation wave.
2. **Exhaustion trigger — the playbook's P0/P1/P2 backlog is empty.** As soon as the current playbook has no
   open P0, P1 or P2 items left (only P3 / nice-to-have, or none), the next wave is an elicitation wave.

The **next wave after either trigger is an elicitation wave** (sixteen seats, sixteen persistent role-named
agents `redteam-testing` … `economist`). The same rule is written into `.agents/skills/lex-gamedev-team/SKILL.md`,
section **Elicitation cadence** — read the skill and this file before opening any wave.

## Playbook and backlog ledger
- The playbook = `docs/gamedev-team/wave-N/00-synthesis.md`. Its `## Backlog` section lists items with a stable
  id and a severity (P0/P1/P2).
- A running ledger `docs/gamedev-team/backlog-ledger.md` records each item: id, severity, source wave,
  status (open / done / retired), closing wave. Update it at every wave close so the exhaustion trigger is
  checkable instead of guesswork.
- Implementation waves close items by id and note which ids they closed in their own `00-synthesis.md`.

## Standing state
- Last full elicitation wave: **Wave 216** (16-seat review, 2026-12-26) — playbook `docs/gamedev-team/wave-216/00-synthesis.md`.
- Implementation waves since then: 0. The next block is waves 217–220 (four implementation waves) and the
  fifth wave after 216 is due: **Wave 221**.
- Next elicitation wave: **Wave 221**, or earlier if the Wave 216 P0/P1/P2 backlog empties.

## Breach on record
- Waves 207–215: nine implementation/proof waves ran with no sixteen-seat review after Wave 206. Wave 211
  was the due elicitation wave and was skipped; Wave 216 repairs the breach and restores the cadence.
- The previous Standing state (last elicitation 115, current implementation 200, next 201) was never updated
  after Wave 201 and `backlog-ledger.md` still listed the Wave 201 playbook. Both were rebuilt at Wave 216.