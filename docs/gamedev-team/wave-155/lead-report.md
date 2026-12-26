# Wave 155 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-154-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` 597 → 712 lines adds phase `heir-recap`: from 1/2 the heir's second cycle-2 Simple Sabotage reads 2/2, takes psyche 70 → 60 with `Paranoia`, affinity −20 → −40, dinarii 954 → 909, and writes a seventh record. A third click is refused by toast without changing anything. 313/313 tests; tsc 0; parity OK; fleet 3/3; no source change.

## What landed

- `tests/e2e/zersetzung-cap-reset-proof.mjs` (712 lines), extended after the Wave 154 `slave-restrike` checkpoint: House & Heirs → heir details 1/2 + edge → click Simple Sabotage → count flips to 2/2 → autosave holds cycle 2, dinarii 909, total 7, thisCycle 3, heirThisCycle 2, record `Simple Sabotage` / `targetKind: heir` / cycle 2 / summary `Simple Sabotage against your kin Octavius Vex (psyche 70→60, Paranoia). The Speculator's Commission adds +2 psyche.` → psyche 60, disorder `Paranoia`, affinity −40, mood Rebellious → deed skipped → screenshot → third click → refusal toast → state unchanged (909 DA, total 7, thisCycle 3, psyche 60, disorder Paranoia, caption 2/2) → screenshot.
- `docs/screenshots/wave-155-heir-cap-rearmed.png` (513,336 B, 1440×900): cycle 2, DA 909, 2/2 caption, edge line, Affinity −40.
- `docs/screenshots/wave-155-heir-refused-again.png` (513,642 B, 1440×900): the refusal toast over the 2/2 caption.
- Run: EXIT 0 at 19.9 s (boot 9.4 s), `/tmp/wave155-proof1.log`; prints `WAVE152_…`, `WAVE153_…`, `WAVE154_…` then `WAVE155_ZERSETZUNG_REARMED_CAP_PROOF_OK`.
- Fleet entry unchanged (same file, focused, group `civic-domus-dark-verbs`, total 83 / focused 67); no unit-test file and no `src/` change.

## Evidence inspected

- `/tmp/wave155-proof1.log`: heir recap count flipped 18.1, heir recap state 18.8, deed skipped 19.1, screenshot 19.5, recap refusal 19.5, screenshot 19.9, new marker 19.9; earlier phases still pass.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:325–330` `psycheDisorder` (≤60 → Paranoia), `:602` heir summary, `:564` psyche hit, `:130` cost 45 DA, `:204` count line, `:221` edge line; `PolityView.tsx:2983` and `ImperiumWorld3DView.tsx:10464–10465` are the only places a disorder label is rendered (not on the live heir card).

## Unverified

- The slave's cycle-2 cap re-arming after its restrike; the other ten techniques; a live heir's Paranoia in the Domus UI; a single-run 0 → 1 → 2 → refused → reset → 1 → 2 → refused walk; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-155-01 — Browser-prove the slave's cycle-2 cap re-arms too: after 1/2, a second Simple Sabotage reads 2/2, workRate 85 → 100, health 56 → 48, and a third click is refused.**

## Confidence

**High** on the heir's re-armed cap and refusal (real clicks, autosaved record, exact numbers, two screenshots); **Medium** for the slave until its cap is re-armed in a browser.
