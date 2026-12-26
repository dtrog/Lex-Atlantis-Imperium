# Wave 146 — Synthesis: the settled digest survives the cold load

Lead-solo implementation wave, 2026-12-25 (goal round 28). No seats were dispatched. It closes W2-ECON-145-01: the Cycle Ledger Digest the player saw when a cycle settled is now stored with the campaign (`lastCycleDigest`), and after a cold load the Jungen ledger panel can open that same digest again.

## Verdict

**PASS** — the digest is persisted, normalised, reopened, rendered and closed again: typed seam + `src/game/jungenDigest146.test.ts` (6 cases) and the extended AppDriver proof `tests/e2e/jungen-ledger-digest-proof.mjs` 579 → 633 lines, exit 0, `WAVE146_REOPENED_DIGEST_OK` at 22.1 s with screenshot `docs/screenshots/wave-146-reopened-digest.png`.

## What landed

### Persisted digest seam

- `src/game/types.ts` — `SettledCycleDigest { cycle, rows: { label, text }[], notes: string[] }` and the optional `CampaignState.lastCycleDigest`.
- `src/components/CycleLedgerDigest.tsx` — `persistCycleDigest(campaign, digest)` returns a copy with `lastCycleDigest` set (no mutation).
- `src/App.tsx` — `performAdvance` builds the digest once: `const digest = buildCycleDigest(snapshot, next); setCycleDigest(digest); setCampaign(persistCycleDigest(next, digest));` and passes `onReopenCycleDigest={setCycleDigest}`.
- `src/game/saveSystem.ts` — `normalizeSettledCycleDigest(value)` (invalid cycle → null; rows label 120 / text 60, ≤24; notes ≤500 chars, ≤64; empty → null) and the `lastCycleDigest` map entry. Old saves and corrupt records normalise to `null`, never `undefined` (`saveSystem.test.ts:390`).
- `src/components/PolityView.tsx` — optional `onReopenCycleDigest` prop threaded to the panel.
- `src/components/JungenOperationsPanel.tsx` — `reopenableDigest = campaign.lastCycleDigest && campaign.lastCycleDigest.cycle === cycleNow ? campaign.lastCycleDigest : null`; inside `[data-testid="jungen-ledger"]` a button `data-testid="jungen-reopen-digest"` reading "Reopen the cycle N digest" calls the handler. Shown only when a same-cycle digest and a handler exist.

### AppDriver proof and screenshot

- `tests/e2e/jungen-ledger-digest-proof.mjs:573–624` — after `WAVE145_COLD_LOAD_LEDGER_OK`, `phase = 'reopen'`: DOM-click `[data-testid="jungen-reopen-digest"]`, wait for a Seal-the-Ledger dialog containing "Cycle 3 Settled", assert its text still carries the fee line, the share line and the two son lines; top-hit via `elementFromPoint`; screenshot **`docs/screenshots/wave-146-reopened-digest.png`** (1440×900, 174,688 B) at 22.1 s; click its own `Seal the Ledger`; dialog gone, `digestOpen: false`, cycle stays 3; `WAVE146_REOPENED_DIGEST_OK`.
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs` → exit 0, `/tmp/wave146-proof1.log` (booted 9.2 s → cold-loaded via Load Ledger 20.4 s → reopened digest screenshot 22.1 s).
- New `src/game/jungenDigest146.test.ts` (212 lines, 6 consolidated cases): persist copy, normaliser bounds, legacy null norm, SSR reopen-button gating, source wiring, save map.

### What changed

- `tests/e2e/jungen-ledger-digest-proof.mjs` 579 → 633 lines; new screenshot; new unit suite; source edits in types / CycleLedgerDigest / App / saveSystem / PolityView / JungenOperationsPanel.
- No fleet count change (the proof was already registered).

## Limits

- Same seeded two-son fixture, one Chrome launch; the reopen point is 22.1 s — inside the ~30 s BTM window, with less margin than Wave 145's 17.4 s.
- The reopen only exists while the digest's cycle equals the current cycle; a stale digest is not offered (by design, pinned by the SSR case).
- Only the autosave slot is loaded via Load Ledger; only the Seal button is used (not Escape, not a second reopen).

## Evidence inspected

- Anchors above; `/tmp/wave146-proof1.log` for `REOPENED_DIGEST_TEXT`, the 22.1 s screenshot line and `WAVE146_REOPENED_DIGEST_OK`.
- `npx tsc --noEmit` 0; `npm test` 311/311; `node scripts/test-parity.mjs` → files=311 raw=32062/32062 lexical=32062 nameChecks=3321 caseRows=3321 PARITY OK; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- Escape/backdrop close of the reopened digest, reopening twice in a row, a manual-slot cold load.
- 3D-stage chips (W2-HARNESS-123-01) and audio by ear.

## Wave-2 task

**W2-ECON-146-01 — Advance once more after the reopened digest and assert the stored digest is replaced by cycle 4's — the old cycle-3 digest is no longer offered and the new button names cycle 4.**

## Confidence

**High** on the persisted seam and the rendered reopen path; **Medium** on repeatability at the 22.1 s margin.
