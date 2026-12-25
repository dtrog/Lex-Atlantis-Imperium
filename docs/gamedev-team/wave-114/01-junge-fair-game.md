# Wave 114 — Atlantis Jungen: darkness roll and fair-game targets (Lane A)

## Verdict

**Complete.** The Atlantis Jungen now have their two missing direct verbs, mirroring the Atlantis Mädchen bloodlust die and arena ops through the same ledgers:

- `rollJungeDarkness(campaign, heirId, opts?)` — seeded 6–12 darkness rise via `hashUnit(\`${cycle}|${heirId}|junge-darkness-roll\`)`, applied through `addJungenDarkness` only, clamped at 100, refused (state untouched, message) for unknown or non-enrolled heirs. Returns `{ state, ok, roll, message }`.
- `jungeTargetList(campaign, heirId)` — the fair-game pool: citizens (named `autonomousAgents`, deduped against the consort), beasts and pets (split by `origin`), family (every heir except the executor, plus the consort), and the hired family psychiatrist (only while `familyPsychiatrist.hired`). Stable ids per entry: `{ id, name, kind }`.
- `jungeStrike(campaign, heirId, targetId, method)` — one `JUNGE_STRIKE_METHOD_TABLE` (`assassinate` / `zersetzung` / `torture` / `humiliate`) with cost/chance/darkness/heat/failHeat/deed per method; the seeded roll is `hashUnit(\`${cycle}|${heirId}|${targetId}|${method}|junge_strike\`)`; the coin is spent on the attempt either way. Effects are booked exclusively through the existing ledgers: `addJungenDarkness`, `jungen.heat` (clamped 0–100, fail heat on a slip), `recordDeed`/notoriety, `consumeSentient` for kills (heir, spouse), manual removal + `recordRemains` for citizens, pets/beasts and the psychiatrist, relationship ledgers (affinity/grievance/loyalty) for the non-lethal cruelties, and `propagandaBelief` for Zersetzung. Refuses (state untouched) unless the Junge has graduated — **Junge · Elite** — with per-refusal messages for unknown method, off-list target and a bare purse. Returns `{ state, ok, message, outcome }` with `{ roll, chance, success, darknessDelta, heatDelta, removed }`.

Gates: `npm run lint` exit 0; `./node_modules/.bin/tsx --test src/game/jungeFairGame.test.ts` — 14 cases, all pass. `src/game/jungeEngine.ts` itself is untouched (all new logic in `jungeTargetOps.ts`), and `src/game/saveSystem.ts` needed no change because the strike books the existing `operations` / `heat` / `darkness` fields of the Jungen record — no new save fields landed, and the `madchen` block is untouched (Lane B owns it today).

Contract notes for the synthesis:
- The 00-design doc gates the darkness die behind graduation; the lead's task message gates it behind enrolment. Lane A follows the lead's message (enrolment suffices, exactly mirroring the Mädchen bloodlust die) — flag this if the synthesis wants graduation gating instead.
- The strike itself stays behind graduation (Junge · Elite), per the design.
- Every roll is deterministic: the same campaign state yields the same die, so the roll is testable and replay-safe.

## Wave-2 task

W2-JUNGE-ROLL-114-01: follow the darkness roll and the fair-game strikes through a full save-export/import round-trip (JSON export → normalize → import → one more `jungeStrike` and `rollJungeDarkness`) and verify the seeded rolls stay identical and every strike ledger (heat, darkness, operations, remains, belief, notoriety) survives normalization byte-for-byte.

## Confidence

**High.** Both gate commands pass cleanly (tsc `--noEmit` with zero errors; 14/14 test cases). The strikes reuse the exact engine helpers the rest of the Jungen pipeline uses (`addJungenDarkness`, `heirJungenHeat`, `consumeSentient`, `recordDeed`, `recordRemains`, `addPropagandaBelief`), the deterministic hash mirrors `jungenMissionBoard` and `madchenOperations` seeding, and the tests cover every refusal, every target kind, both roll outcomes per method (seeded, never `Math.random`), and save normalization. Residual risk is limited to the design-vs-message gating discrepancy noted above and to Lane C's UI wiring, which has not started.

## Changed files

- `src/game/jungeTargetOps.ts` (new) — `rollJungeDarkness`, `jungeTargetList`, `jungeStrike`, `JUNGE_STRIKE_METHOD_TABLE`
- `src/game/jungeFairGame.test.ts` (new) — 14 CASES in the consolidated runner format
- `docs/gamedev-team/wave-114/01-junge-fair-game.md` (new) — this report

Untouched: `src/game/jungenEngine.ts`, `src/game/saveSystem.ts` (no new fields), `scripts/test-parity-manifest.json`, all Mädchen/Lane B files.
