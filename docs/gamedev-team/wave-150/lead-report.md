# Wave 150 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-149-01 closed.** The Coerce tab's Zersetzung block now prints the shared strike count and the Speculator's Commission edge beside the buttons for agent, heir and slave; a new AppDriver proof clicks a capped third strike, reads the refusal toast and the Polity overview's Zersetzung Ledger rows. New unit suite 7 cases; full suite 313/313.

## What landed

- `src/game/propagandaEngine.ts:204` `zersetzungStrikeCountLine`; :221 `zersetzungSpeculatorEdgeLine`.
- `src/components/PolityView.tsx`: count and edge lines in the agent Coerce details :3439 / :3443 (test ids `zersetzung-count-agent_aurelia`, `zersetzung-edge-agent_aurelia`); heir :5186 / :5190; slave :5625 / :5629.
- `src/game/zersetzungCount150.test.ts` (7 cases) new.
- `tests/e2e/zersetzung-office-proof.mjs` (207 lines) new: seeds the Speculator office chain and two records, reads the count/edge, clicks Simple Sabotage for the refusal toast, opens the Zersetzung Ledger. Screenshots docs/screenshots/wave-150-zersetzung-count.png and wave-150-zersetzung-ledger.png.
- Fleet manifest: `zersetzung-office-proof.mjs` focused (civic-domus-dark-verbs); total 81 / focused 65; README inventory, heading and group count updated.

## Evidence inspected

- Proof: `/tmp/wave150-proof4.log` EXIT 0 at 9.5 s, `/tmp/wave150-proof5.log` EXIT 0 at 14.4 s — both print `WAVE150_ZERSETZUNG_OFFICE_PROOF_OK`.
- `npx tsc --noEmit` 0; `npm test` 313/313; parity 313 files / 3338 cases / 32191 raw=lexical; fleet 3/3; build exit 0.
- Screenshot sizes: count 354,735 B; ledger 430,021 B (both 1440×900).

## Unverified

- Heir and slave count lines are source-asserted only; no fresh 0/2 → 1/2 transition in the browser; no 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-150-01 — Browser-prove the heir and slave count lines and a fresh target flipping from 0/2 (two left) to 1/2 after one landed strike.**

## Confidence

**High** on the agent Coerce block seen in a real browser and on the count/edge arithmetic; **Medium** on heir and slave presentation.
