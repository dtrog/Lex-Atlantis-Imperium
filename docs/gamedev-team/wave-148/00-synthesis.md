# Wave 148 — Synthesis: the fourth cycle survives the reload

Lead-solo witness wave, 2026-12-25 (goal round 30). No seats were dispatched. It closes W2-ECON-147-01: after the cycle-4 settle and Seal, reload to the title, load the autosave from Load Ledger, and reopen the cycle-4 digest from the Jungen ledger panel.

## Verdict

**PASS** — `tests/e2e/jungen-ledger-digest-proof.mjs` 725 → 796 lines, exit 0, `WAVE148_RELOADED_CYCLE4_DIGEST_OK` at ~21.9 s; screenshot `docs/screenshots/wave-148-cycle4-after-reload.png`. No production source change.

## What landed

### The reload after the cycle-4 settle (`tests/e2e/jungen-ledger-digest-proof.mjs:725–787`)

- After `WAVE147_CYCLE_FOUR_DIGEST_OK`, `phase = 'reload4'` calls `resetAndBoot('', { clearStorage: false })`, then the title's `Load Ledger` → `Load Autosave` path (never Quick Resume), and waits for the campaign nav (20.8 s).
- `afterReload4`: cycle 4, `lastCycleDigest.cycle` 4, `jungenCycleLedger.cycle` 4, aHeat 70, bHeat 20, and the stored digest notes deep-equal to the pre-reload notes.
- Polity → Domus & Lineage: the Jungen ledger panel is on screen and `[data-testid="jungen-reopen-digest"]` reads exactly **"Reopen the cycle 4 digest"** (21.3 s).
- Clicking it opens a dialog whose text is string-equal to `digest4` (the digest the settle showed before the reload); `elementFromPoint` is clear; screenshot at 21.9 s (1440×900, 178,196 B); Seal closes it → `WAVE148_RELOADED_CYCLE4_DIGEST_OK`.
- Run: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs` → exit 0, `/tmp/wave148-proof1.log`; timings: cold-loaded 20.8 s → reopen button 21.3 s → screenshot 21.9 s. Header comment gained the Wave 148 note.

### What changed

- Proof 725 → 796 lines (`SHOT_RELOAD4` at :32); new screenshot; no source change and no unit change.

## Limits

- The marker lands at ~21.9 s — 1.7 s more than Wave 147 and inside the ~30 s BTM wall with the same margin. Boot 9.2 s.
- One seeded fixture, one Chrome launch; only the autosave slot and the Load Ledger path; no Escape close, no fifth cycle.
- The digest still exists once; there is no archive of older cycles.

## Evidence inspected

- Anchors above; `/tmp/wave148-proof1.log` (afterReload4, reopen button after reload, WAVE148_…); screenshot viewed.
- `npx tsc --noEmit` 0; `npm test` 311/311; parity OK 311 files / 3321 cases / 32062; fleet 3/3.

## Unverified

- Escape/backdrop close, manual slot load, a fifth cycle, 3D-stage chips (W2-HARNESS-123-01), audio by ear.

## Wave-2 task

**W2-ZERSETZUNG-148-01 — Close the open Zersetzung split: give applyZersetzung a per-target cycle cap, render zersetzungRecords, make the Speculator edge real, and document the warrant costs.**

## Confidence

**High** — the reopened text is string-equal to the pre-reload digest and every saved field is read back.
