# Wave 150 — Synthesis: the count and the edge before the click

Lead-solo implementation wave, 2026-12-25 (goal round 32). No seats were dispatched. Closes W2-ZERSETZUNG-149-01: the Coerce tab's Zersetzung block now prints the shared per-target cycle count and the Speculator's Commission edge before the click, and a short AppDriver proof clicks a capped third strike and reads the Zersetzung Ledger.

## Verdict

**PASS** — `zersetzungStrikeCountLine` and `zersetzungSpeculatorEdgeLine` print beside the agent, heir and slave Zersetzung buttons; the authored agent block reads "Strikes this cycle: 2/2 — the next strike is refused until the next cycle." and "Speculator's Commission: +2 psyche on this strike.". A new `tests/e2e/zersetzung-office-proof.mjs` AppDriver proof clicks Simple Sabotage under the cap, reads the refusal toast and the Polity overview's Zersetzung Ledger rows. New `src/game/zersetzungCount150.test.ts` 7 cases; full suite 313/313; parity 313 files / 3338 cases / 32191 raw=lexical; tsc 0; fleet 3/3.

## What landed

### The count and the edge lines (`src/game/propagandaEngine.ts`)

- `zersetzungStrikeCountLine(campaign, targetId, targetKind)` (:204) counts `zersetzungOfficeStrikesThisCycle` (the same ledger the Wave 149 refusal reads) and prints `Strikes this cycle: N/2 — M left this cycle.`, or at the cap `Strikes this cycle: N/2 — the next strike is refused until the next cycle.`
- `zersetzungSpeculatorEdgeLine(officeId, targetKind)` (:221) returns "Speculator's Commission: +2 psyche on this strike." only for officeId `speculator` and an heir or citizen; null for rivals, slaves and every other office.

### Where the player sees it (`src/components/PolityView.tsx`)

- Agent Coerce details :3439 count, :3443 edge (`data-testid="zersetzung-count-agent_aurelia"` / `zersetzung-edge-agent_aurelia`); heir :5186 / :5190; slave :5625 / :5629. Import line 74.
- Both lines sit inside the opened details, after the "Zersetzung — Decompose …" summary and before the eleven technique buttons. The count is not a new counter: it reads `campaign.zersetzungRecords` for this cycle, target and kind.

### The browser proof (`tests/e2e/zersetzung-office-proof.mjs`, 207 lines)

- Boots the real app, opens Save, seeds the Speculator office (`unlockedOfficeIds` closed over civis → legifer → speculator), `vetting.completed = true`, 1000 DA and two Simple Sabotage records on Aurelia-VII for this cycle, then Load Autosave.
- Polity → Citizens → the Aurelia-VII roster row → Coerce & Crime → opens the Zersetzung details. Reads the count `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.` and the edge `Speculator's Commission: +2 psyche on this strike.`; screenshots [wave-150-zersetzung-count.png](../../screenshots/wave-150-zersetzung-count.png) (1440×900, 354,735 B).
- Clicks the Simple Sabotage technique button inside those details: the refusal toast "Aurelia-VII has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle." appears; localStorage still holds two records and at least 1000 DA.
- Switches to the Polity overview: the Zersetzung Ledger shows 2 records (`Simple Sabotage — Aurelia-VII (agent) · cycle 1` and its summary); screenshots [wave-150-zersetzung-ledger.png](../../screenshots/wave-150-zersetzung-ledger.png) (1440×900, 430,021 B). Marker `WAVE150_ZERSETZUNG_OFFICE_PROOF_OK`; exit 0 at 14.4 s (one earlier run at 9.5 s).
- Fleet manifest: entry `zersetzung-office-proof.mjs` (focused, group civic-domus-dark-verbs); counts total 81 → focused 65; README inventory, heading and the group count updated.

### Tests

- NEW `src/game/zersetzungCount150.test.ts` (7 cases): the count line walks 0 → 1 → 2 and names the refusal at the cap; other targets, kinds and cycles do not count; after two real `applyZersetzung` strikes the line reads the refusal and a third strike is refused by state reference (no record, no DA); the edge line only for the Speculator on heir and citizen; the Speculator really adds 2 psyche (time_is_a_circle 100 → 68 vs 100 → 70) and the message names the Commission; PolityView prints the count for agent, heir and slave and the edge for the agent inside the details; the printed promise is the same `ZERSETZUNG_TARGET_CYCLE_CAP = 2` the refusal enforces.
- Fleet: `node --test tests/e2e/fleet-manifest.test.mjs` 3/3 pass; `npx tsc --noEmit` 0; `npm test` 313/313; parity 313 files / 3338 cases / 32191 raw=lexical.

## Limits

- The browser proof seeds the two records and the Speculator office through the Save dialog (Load Autosave); it does not make the two real strikes first, and it never advances a fresh 0/2 target to 1/2.
- Only the agent Coerce block is clicked in the browser; the heir and slave count lines are source-asserted only (unit case 6).
- Seeded records read as strikes: the count trusts the saved ledger exactly as the refusal does.
- The run is one Chrome launch at 14.4 s (9.5 s on the previous run); the macOS BTM wall still bounds any longer flow, and the 3D-stage chip proof (W2-HARNESS-123-01) stays open.

## Evidence inspected

- Anchors: `propagandaEngine.ts:204,221`; `PolityView.tsx:74,3439,3443,5186,5190,5625,5629`; `saveSystem.ts:1917,1938–1943`; `polityEngine.ts:741` (speculator). Unit suite `src/game/zersetzungCount150.test.ts` (7 cases).
- Proof runs: `/tmp/wave150-proof4.log` (EXIT 0, 9.5 s) and `/tmp/wave150-proof5.log` (EXIT 0, 14.4 s, after the diagnostic block was removed). Both print `WAVE150_ZERSETZUNG_OFFICE_PROOF_OK`.
- Screenshots viewed: [wave-150-zersetzung-count.png](../../screenshots/wave-150-zersetzung-count.png) and [wave-150-zersetzung-ledger.png](../../screenshots/wave-150-zersetzung-ledger.png).
- `npx tsc --noEmit` 0; `npm test` 313/313 pass; parity 313 files / 3338 cases / 32191; fleet 3/3; build exit 0.

## Unverified

- No browser look at the heir or slave count line, no fresh 0/2 → 1/2 transition, no second-cycle reset seen in the browser (unit-pinned only).
- No ear or 3D-stage proof; the citadel chips remain browser-unverified (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-150-01 — Browser-prove the heir and slave count lines and a fresh target flipping from 0/2 (two left) to 1/2 after one landed strike.**

## Confidence

**High** on the count/edge wording and arithmetic (unit-pinned); **High** on the agent Coerce block seen in a real browser at 14.4 s; **Medium** on heir and slave presentation, which is source-asserted only.
