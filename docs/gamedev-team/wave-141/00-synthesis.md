# Wave 141 — Synthesis: seal the ledger, read the panel

Lead-solo implementation wave, 2026-12-25 (goal round 23). No seats were dispatched. It closes W2-ECON-140-01: the registered digest proof now clicks `Seal the Ledger`, asserts the closed state from the autosave, then reads the same settled ledger out of the Polity → lineage Jungen ledger panel in the live app and photographs it.

## Verdict

**PASS** — one Chrome launch, 15.0 s, ends `WAVE141_LEDGER_PANEL_PROOF_OK` and `WAVE140_DIGEST_ADVANCE_PROOF_OK`. After the digest screenshot the proof clicks the dialog's `Seal the Ledger` button, watches it disappear, reads the closed autosave (`digestOpen false`, `dialogs 0`, cycle 2, ledger cycle 2), opens the Jungen ledger `<details>`, and asserts the total, the heaviest-share sentence and both son lines against the same strings the digest printed. New screenshot: [docs/screenshots/wave-141-ledger-panel.png](../../screenshots/wave-141-ledger-panel.png) (1440×900, 304,612 bytes). No production source change. `npm test` 310/310, parity 310 files / 3315 cases / 32018 raw=lexical, tsc 0, fleet manifest 3/3.

## What landed

### The seal and the closed state (`tests/e2e/jungen-ledger-digest-proof.mjs:159–186`)

- Clicks the exact `Seal the Ledger` button inside the digest dialog (`src/components/CycleLedgerDigest.tsx:214–219`, `onClick={onDismiss}` → `src/App.tsx:5410` `setCycleDigest(null)`), waits up to 5 s for that dialog to disappear, sleeps 250 ms.
- Reads the closed state: `{ digestOpen: false, dialogs: 0, cycle: 2, ledgerCycle: 2 }` at 13.1 s — the settled ledger is still on the autosave after the seal.
- The assertion is the dialog's own button text (`/^Seal the Ledger$/i`), not a keyboard shortcut: Escape would have hit the digest's own listener (`App.tsx:2365`).

### The Jungen ledger panel in the same run (`tests/e2e/jungen-ledger-digest-proof.mjs:188–220`)

- `driver.clickNavTab(/^(Polity|Vetting.*)$/i)` at 13.8 s; if `[data-testid="jungen-panel"]` is not on screen, clicks `[data-testid="polity-subtab-lineage"]`; waits for the panel (14.3 s).
- Sets the `<details data-testid="jungen-ledger">` open and scrolls it into view; reads the four children:
  - `jungen-ledger-total`: `The shadow sends its bill: 70 DA of 70 DA heat; the street cools 20.`
  - `jungen-ledger-share`: `The heaviest share of the shadow's bill: Octavius Vex — 60 DA charged of 60 DA billed.`
  - `jungen-ledger-son-heir_140_a`: `Octavius Vex: heat 60 DA billed, 60 DA charged, cooled 10.`
  - `jungen-ledger-son-heir_140_b`: `Quintus Vex: heat 10 DA billed, 10 DA charged, cooled 10.`
- Asserts the share element's centre is the top hit at `elementFromPoint` (`clear`) and saves the screenshot at 15.0 s (`captureScreenshot` → `docs/screenshots/wave-141-ledger-panel.png`). Viewed: under `THE CONCILIUM UMBRAE · ATLANTIS JUNGEN`, the open `SHADOW LEDGER · CYCLE 2` block shows the bill, the share sentence and both son lines in that order.

### Bookkeeping

- The proof grew 161 → 228 lines; its header now names both screenshots and the Wave 141 stages; `SHOT_PANEL` is the new path constant (`:22`).
- No new unit test file, no production source change, parity manifest unchanged.
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs` → exit 0, log `/tmp/wave141-proof1.log`.

## Limits

- One Chrome launch: 15.0 s from AppDriver start to the final line — inside the macOS Chrome BTM window (~30 s), but the same proof has died at the 3D nav before (Wave 122/123); this path never mounts the 3D view again after the seal.
- The panel proof reads `textContent` and asserts visibility by `elementFromPoint`; it does not click anything in the panel (rows are `<li>` text).
- The closed-state assertion covers the dialog gone, zero dialogs and the autosaved cycle/ledger; it does not read `cycleDigest` directly (no QA hook).
- The 3D-stage technique/gang/ghost chip proof (W2-HARNESS-123-01) stays open; no new tests for the audio drone, murmur or other surfaces.
- The panel is seeded from the same fixture the wave 140 proof used (two enrolled sons); not a fresh human playthrough.

## Evidence inspected

- `tests/e2e/jungen-ledger-digest-proof.mjs:159–220` (new blocks), `:22`, 228 lines; `/tmp/wave141-proof1.log` — times: sealed 13.1 s, closed 13.1 s, polity nav 13.8 s, jungen-panel 14.3 s, panel screenshot 15.0 s.
- `src/components/CycleLedgerDigest.tsx:214–219`; `src/App.tsx:5410`; `src/components/JungenOperationsPanel.tsx:775`, `:811`, `:816`, `:821`, `:830`.
- `docs/screenshots/wave-141-ledger-panel.png` (1440×900, 304,612 B, viewed), `docs/screenshots/wave-140-live-digest-share.png` (rewritten 235,727 B — same digest frame).
- `npx tsc --noEmit` → 0; `npm test` → 310 pass / 0 fail (13.7 s); `node scripts/test-parity.mjs` → PARITY OK 310 files / 3315 cases / 32018 raw=lexical; `node --test tests/e2e/fleet-manifest.test.mjs` → 3 pass; `node --check` exit 0.

## Unverified

- Whether the seal holds after a reload (the ledger normalizer is unit-tested, not browser-proven after this click); a second cycle advance or the Escape path.
- The visible screenshot of the panel is a mid-scroll frame: the panel heading and ledger are in view, but the page top (household hub) is not part of the claim.
- The 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ECON-141-01 — Reload the sealed save in the same proof and confirm the Jungen ledger panel still reads the same share and son lines, then load a second settle to prove the ledger is replaced, not accumulated.**

## Confidence

**High** — the proof performs the real click and reads both the closed state and the rendered panel in one launch; the screenshot was viewed. **Medium** on durability beyond the in-memory run (reload and second settle are the next wave's work).
