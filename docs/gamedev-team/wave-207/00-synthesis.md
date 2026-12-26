# Wave 207 — Synthesis: the shadow archives the bond, not a downgrade

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-RT-206-01 closed. The shadow-seizure bond break now follows the Mirror art (§16.1 Speculum Mentis) instead of the Wave 204 flat −40-to-Friend: the seized consort is archived off the roll and the marriage severed, and every other citizen is broken and taken from the roll, all committed to the Asylum.

## What landed

- `src/game/jungenEngine.ts` `commitSeizureVictim` (`:1222-1262`): consort branch → `consumeSentient(state, victim.id, "spouse", cause)`; non-consort branch → `recordRemains` + `autonomousAgents.filter`; both `withAsylumRecord`. Removed `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY` and the `computeBondStatus` import.
- `jungenEngine.test.ts` 13→14; `jungenProof118.test.ts` re-asserted to the archive; `tests/e2e/jungen-seizure-bond-break-proof.mjs` re-pointed to the archive.

## Limits

- Only the Mirror (default) break landed; the Oblivion (§16.5, Laesa Maiestas Spirituale) is a separate Sanctum-keyed penalty, deferred.
- One heir, one citizen, one seeded 85-darkness advance in the browser.

## Evidence inspected

- `npm test` 316/316; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.
- Browser proof `EXIT 0`, marker `WAVE207_JUNGEN_SEIZURE_MIRROR_ARCHIVE_PROOF_OK`.

## Unverified

- The Oblivion half; the severed bond's absence in the after-cycle digest (W2-PSY-206-01).

## Wave-2 task

**W2-PSY-206-01 — Surface the severed bond in the after-cycle digest and record the grief on the consort's spouseState, so the player reads that the Mirror took someone, not just that a debuff changed.**

## Confidence

High — the archive is deterministic and was observed end-to-end in the browser.
