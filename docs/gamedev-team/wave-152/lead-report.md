# Wave 152 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-151-01 closed.** The new AppDriver proof `tests/e2e/zersetzung-cap-reset-proof.mjs` (433 lines) proves that the heir and slave Zersetzung captions at 2/2 refuse a third strike and that one HUD Advance Cycle → digest → Seal the Ledger returns both to 0/2 (two left) in cycle 2. 313/313 tests; tsc 0; parity OK; fleet 3/3; no source change.

## What landed

- `tests/e2e/zersetzung-cap-reset-proof.mjs` (433 lines), new: seeded Speculator with heir Octavius Vex (psyche 80) and slave Aelia the Bound (workRate 70, health 64), four cycle-1 Simple Sabotage records (two per target) → heir count `2/2` + Speculator edge → third click refused (`Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`), dinarii 1000, total 4, forTarget 2, psyche 80 → slave count `2/2`, no edge → third click refused, dinarii 1000, workRate 70, health 64 → HUD Advance Cycle → digest → Accept the Assignment → deed skipped → Return to the Imperium → Seal the Ledger → cycle 2: dinarii 1044, total 4, thisCycle 0, heir/slave counts `0/2 — 2 left this cycle.` → `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK` at 15.1 s.
- Six clean screenshots (1440×900, 519,435 / 515,818 / 512,304 / 282,326 / 294,387 / 280,305 B): `docs/screenshots/wave-152-heir-count-two.png`, `wave-152-heir-refused.png`, `wave-152-heir-reset.png`, `wave-152-slave-count-two.png`, `wave-152-slave-refused.png`, `wave-152-slave-reset.png`.
- Two proof fixes: the cycle advance pays income, so the refusal check now asserts `post.dinarii >= pre.dinarii` (it was 1044 vs 1000); `dismissToast()` clicks `button[aria-label="Dismiss notification"]` after each refusal screenshot because the toast lives 4200 ms (`App.tsx:808–813`) and otherwise bled into the later shots.
- Fleet manifest: `zersetzung-cap-reset-proof.mjs` focused, group `civic-domus-dark-verbs`; total 83 / focused 67; `tests/e2e/README.md` inventory, heading and group list updated and the manifest test passes 3/3.

## Evidence inspected

- `/tmp/wave152-proof3.log`: EXIT 0; boot 9.3 s, heir two 10.6, heir refused 11.0, slave two 11.5, slave refused 11.9, digest open 12.8, deed 13.4, return 13.7, digest top clear 14.1, after cycle 14.4, heir reset 14.4, slave reset 14.8, OK 15.1.
- `npm test` 313/313 (`/tmp/wave152-unit.log`); `npm run lint` 0; parity files=313 raw=32191 lexical=32191; fleet manifest 3/3; screenshot hit-tests all `clear`.
- Anchors: `propagandaEngine.ts:166` cap, `:204` count line, `:221` edge, `:514–527` refusal, `:525` message; `PolityView.tsx:5186,5190,5625,5629`; `App.tsx:808–813` toast lifetime.

## Unverified

- A landed strike after the reset (cycle 2 0/2 → 1/2) and a single-run 0 → 1 → 2 → reset walk; the other ten techniques; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-152-01 — Browser-prove the reset reopens the strike: after cycle 2 reads 0/2, one landed Simple Sabotage takes the heir to 1/2 and psyche 80 → 70.**

## Confidence

**High** on the 2/2 refusal and the cycle-boundary 0/2 (six screenshots, untouched numbers after refusal); **Medium** on the reopened count being spendable again until a browser proof lands the post-reset strike.
