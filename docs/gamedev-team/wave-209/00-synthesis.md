# Wave 209 — Synthesis: the digest names the severed bond in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-PSY-208-01 closed. The shadow-seizure proof now asserts, in a real browser, that the after-cycle digest renders "The shadow took him: Octavius Vex breaks Aurelia-VII — the Mirror has archived the bond." (the Wave 208 digest note), captured as `wave-209-digest-note.png`.

## What landed

- Extended `tests/e2e/jungen-seizure-bond-break-proof.mjs` (299 → 311 lines) with a `digest-note` phase and a `WAVE209_JUNGEN_SEIZURE_DIGEST_NOTE_PROOF_OK` marker.

## Limits

- The proof asserts one note shape on one seizure; the stranger-only fallback (no invested target) is still unit-covered only.

## Evidence inspected

- Proof EXIT 0 ~16 s; `npm test` 317/317; `tsc --noEmit` 0; fleet 3/3.

## Unverified

- The stranger-only fallback rendered in the browser.

## Wave-2 task

**W2-PSY-209-01 — Browser-prove the stranger-only fallback: with the Junge at the darkness ledge and no consort/sworn/50+ citizen in reach, one cycle advance still seizes the nearest citizen (recordRemains + removed from the roll + asylum), and the chronicle names her.**

## Confidence

High.