# Elicitation cadence (anti-tunnel-vision)

## Purpose
Implementation waves work a playbook's **ranked backlog**. If the backlog is the only source of tasks,
the implementation/graphics/proof agents end up self-generating work and the game drifts — tunnel vision.
An **elicitation wave** is the counter: the sixteen expert seats review the game, write reports, and the lead
merges them into `docs/gamedev-team/wave-N/00-synthesis.md` (the playbook), ranked by criticality (P0 → P1 → P2).
Those ranked entries are the user stories, tasks and bugs that the following implementation waves then resolve.

## When to run an elicitation wave (whichever fires first)
1. **Interval trigger — every 5 implementation waves.** Count only implementation waves
   (the elicitation wave itself does not count). 5 is the default for this fast-moving project; raise to 10 if
   the waves become longer and steadier.
2. **Exhaustion trigger — the playbook's P0/P1/P2 backlog is empty.** As soon as the current playbook has no
   open P0, P1 or P2 items left (only P3 / nice-to-have, or none), the next wave is an elicitation wave.

The **next wave after either trigger is an elicitation wave** (sixteen seats, 16 parallel role-named agents).

## Playbook and backlog ledger
- The playbook = `docs/gamedev-team/wave-N/00-synthesis.md`. Its `## Backlog` section lists items with a stable
  id and a severity (P0/P1/P2).
- A running ledger `docs/gamedev-team/backlog-ledger.md` records each item: id, severity, source wave,
  status (open / done / retired), closing wave. Update it at every wave close so the exhaustion trigger is
  checkable instead of guesswork.
- Implementation waves close items by id and note which ids they closed in their own `00-synthesis.md`.

## Standing state
- Last full elicitation wave: **Wave 115** (16-seat review). We are overdue — many implementation waves have
  passed since, which is exactly the tunnel-vision risk this cadence removes.
- Current implementation wave: **Wave 200** (AgentTeams team `atlantis-stage-197`).
- Next elicitation wave: **Wave 201** (already planned, see `docs/gamedev-team/WAVE-201-PLAN.md`).
- After Wave 201: implementation waves 202–206 (5 waves); next elicitation at **Wave 207**, or earlier if the
  Wave 201 playbook's P0/P1/P2 backlog empties.
