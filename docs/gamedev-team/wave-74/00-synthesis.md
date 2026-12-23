# Wave 74 synthesis — the dark-gamers and the Psychiatrist

## What this wave is

At the user's direction the panel grows to **eighteen seats**. Wave 74 is a focused review, not a full eighteen-seat reading:

- **Seat 17 — Wicked / Sadistic / Machiavellian Gamers** (new) reads the whole wicked-playing surface: Notoriety, the Deeds Ledger, the torture chamber, propaganda, Zersetzung, the dark verbs and the Mädchen blade.
- **Seat 18 — Psychiatrist** (new) reads the mind as gameplay: `PsychState` writers and readers, the Asylum Isle ward, care, enslavement, the Ludi Asyli preview and the Psychiatrist office.
- **Seat 03 — Psychologist / personas** re-reads the household rites, the fateful roll and the two cinematics after the Wave 24–29 stakes-first work.
- **Seat 11 — Player kinds** re-reads whether the build now signposts the dark verbs the player kinds actually reach for.

The gate runs in `--implementation` mode: the eight-seat/ten-seat roster does not apply; the four present reports + this synthesis are validated, and every report carries the frozen headings.

## Verdicts in one line

| Seat | Verdict | The sentence to keep |
| --- | --- | --- |
| 17 — dark gamers | The dark path is built, priced and legible — one redemption verb lies. | "A clean ledger is a clean ledger": `requestNewIdentity` promises the brands are struck, but Notoriety and the chips still read the raw deeds. |
| 18 — Psychiatrist | A real loop with one working hinge on the sand. | The mind changes one mechanical thing (the arena statline) and never gets out of the ward: no discharge, and a state changed in the ward only reaches the sand. |
| 03 — Psychologist | The chamber now prices its wagers honestly — except one outcome is renamed on the last hop. | The wife's murder is staged as a mere discovery: `res.outcome === 'poisoned'` is coerced to `'caught'` in `App.tsx`; both cinematics still lock the player for 6.6 s. |
| 11 — Player kinds | The vice loop has a body and is invisible from inside the game. | `Take Soma`, `Your habit`, withdrawal and `Treat Your Own Addiction` are all live — and no guide step or objective has ever named the Vice & Labs tab or the player's own habit. |

## Accepted queue (implemented in this wave unless marked)

1. **W2-DARK-01 — A clean ledger is a clean ledger** *(seat 17; done in this wave)*.
   - `computeNotorietyFromDeeds(deeds, clearedStigmaDeeds?)` now skips the weight of cleared kinds, so a forged New Identity (and a Psychiatrist's absolution) actually lower Notoriety — and the Opposition it feeds.
   - `requestNewIdentity` and `clearSpouseStigma` recompute Notoriety from the cleared set; `recordDeed` keeps the cleared set in the arithmetic.
   - `saveSystem` repairs an old save that carried a cleared list with a stale Notoriety; the Deeds Ledger chips now render `computeBrands(campaign)` instead of a raw `deeds.filter(ethical < 0)`.
   - The deed rows themselves are never deleted — the history stays, the stigma clears.
   - Tests: `src/game/deedLaundering.test.ts` (5 tests, incl. `theft` surviving, reload repair, and no-cleared-set parity).
2. **W2-PSY-01 — Name the poison** *(seat 03; accepted)*: pass `res.outcome` verbatim; add `'poisoned'` to `AdulteryCeremonyInput.outcome`; stage a fatal branch in `domusCeremonyCopy` and `DomusCeremony3D`; make both the chamber and the Deed Cinema skippable (Escape/close after a short beat). Out of scope: new 3D assets, eugenics staging, arena verdicts.
3. **W2-KINDS-02 — Signpost the dark path** *(seat 11; accepted)*: copy-only guide work naming the Vice & Labs tab and the sovereign's own habit in the Stage-4 Domus-Hub step, one dark-signpost objective naming **The Broker's Scale — The Gutter's Cut**, and a Hegemon sentence naming the Operative Cadre / interrogation theatre. No gate, threshold or stage change.
4. **W2-PSYCH-01 — Discharge the cured** *(seat 18; accepted, runner-up first)*: a non-enslaved inmate at psyche 100 is discharged by the Psychiatrist back into their origin roster at `steady`, so the therapy ladder ends in a life and not a fee meter. Runner-up: the PSYCH-01 twin-care bug (`rehabilitateInmate` writes a source record the twin no longer stands for).

## Lead integration notes

- Report-only seats did no app/test/browser runs; every "verified" claim is a source read. The lead re-read the cited lines before accepting.
- The lead implemented **W2-DARK-01** while seat 18 was still reading; the seat-18 report and the accepted PSYCH task arrived later and were added to the queue above.
- Wave 74 has **no new full eighteen-seat gate run**; the next full review wave is the one that must satisfy `EXPANDED_74_SEATS` (all eighteen).

## Still open (carried forward)

- **W2-DARK-02** — `makeExample` is not role-bound and always uses the Torturer's `mirror_soul` technique; its deltas diverge from the executioner's `public_example`.
- **PSY-14 / PSY-15** — both rite cinematics still stage caught/hidden identically, and both lock the player for 6.6 s (W2-PSY-01 takes the skip and the poisoned branch; the caught/hidden blocking is still open).
- **PSY-16 (primary)** — the Alcoholic status film still shows a DEED WEIGHT / NOTORIETY row for a deed nothing records.
- **PSYCH-03/04** — psyche is a fee meter; `psychState` is read only by the arena statline.
- **DARK-03 / DARK-05** — domestic propaganda is technique-blind; autonomous operatives are not targetable (seat 11 owned).
- **W2-DOMUS-GPU-02** — the fourth Domus chamber stall remains open; relaunch-before-reseed is the workaround.

## Next wave

Land W2-PSY-01 and W2-KINDS-02, then the discharge verb and the twin-care one-liner. No new texture batch, no new 2D screens, no age gates, no full-screen softening overlay, and no blind renderer change for the Domus stage before its GPU root cause is measured.
