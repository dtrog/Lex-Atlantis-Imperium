# Wave 203 — Synthesis: the Imperator's cull needs a blooded blade

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`. Closes W2-RT-201-01 from the Wave 201 playbook.*

## Verdict

PASS — W2-RT-201-01 closed. `stepImperatorCull` (`src/game/imperatorCull.ts:336-344`) now refuses to fire unless an enrolled Mädchen has already taken First Blood — the cull answers the Mädchen's own slaughters, so a throne with no such blade never culls. `vetImperatorCandidate` (`src/game/imperatorReplenish.ts:240-258`) now refuses once the citizenry stands at its 21-citizen charter floor. Both guards are proven in unit tests; the full 320-test fleet, parity and tsc stay green.

## What landed

- `src/game/imperatorCull.ts` — `stepImperatorCull` gains a `findBloodedMadchen(campaign) === null` guard between the seat check and the ledger check, so a seated Imperator with no blooded Mädchen is returned unchanged (no cull, no ledger). Header and function doc comments name the blooded-Mädchen precondition.
- `src/game/imperatorReplenish.ts` — `vetImperatorCandidate` gains a `campaign.autonomousAgents.length >= IMPERATOR_POPULATION_FLOOR` guard after the seat check, refusing "The citizenry already stands at its charter floor of 21 — the Imperator has no vacant seat to fill by vetting." so vetting restores vacancies instead of swelling the roll past 21.
- `src/game/imperatorCull.test.ts` — the two advance-path cases now assert the no-blooded-Mädchen no-op and run the cull on `withMadchen(seated())`; 14 cases green.
- `src/game/imperatorReplenish.test.ts` — new case "vetting refuses once the citizenry stands at the 21-citizen floor"; 11 → 12 cases.

## Limits

- Two small guards; no new mechanics, UI, audio or assets. The cull is gated on the *presence* of a blooded Mädchen (First Blood taken), not on a per-cycle kill count — the red-team ask ("gate cull on blooded Mädchen kill") is honoured as a precondition, leaving `planImperatorCull` / `applyImperatorCull` ungated for any future world-driven cull.
- Unit-only verification; no browser/E2E proof (neither guard touches a runtime render path).

## Evidence inspected

- `./node_modules/.bin/tsx --test src/game/imperatorCull.test.ts src/game/imperatorReplenish.test.ts` → 14 + 12 cases pass.
- `npm test` → 320/320 pass, 0 fail.
- `node scripts/test-parity.mjs` → files=320 raw=32696/32696 lexical=32696/32696 cases=3392 problems=0 PARITY OK (manifest refreshed after the test edits).
- `npm run lint` → tsc exit 0.

## Unverified

- No browser proof; both changes are pure-engine guards covered by unit tests.

## Wave-2 task

**W2-PSY-201-01 — Make the shadow's cost a wound, not a debuff: when a Junge shadow-seizes (`src/game/jungenEngine.ts:1231`), the victim is the player's most-invested proximate bond (a sworn/50+ affinity citizen, a gang brother, a spouse or a family member when in reach), the seizure writes a named chronicle and a bond/grief cost (affinity −40, `bondStatus` downgraded), and it falls back to nearest-citizen only when no invested target is in reach.**

## Confidence

High — both guards are deterministic engine paths and the full fleet, parity and tsc are green.