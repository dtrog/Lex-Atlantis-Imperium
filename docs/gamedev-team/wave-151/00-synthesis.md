# Wave 151 — Synthesis: the count line walks the house

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-150-01 closed.** A new AppDriver proof, `tests/e2e/zersetzung-heir-slave-proof.mjs` (355 lines), reads the shared Zersetzung count line and the Speculator edge in the real Polity Domus. A fresh heir and a fresh slave both show `Strikes this cycle: 0/2 — 2 left this cycle.`; after one landed Simple Sabotage each reads `1/2 — 1 left this cycle.`. The heir loses 10 psyche (100 → 90), the slave loses 8 health and gains 15 work (80 → 72, 40 → 55), both records land in the one ledger, and the heir is still 1/2 after the slave's strike. 313/313 tests, parity OK, tsc 0, fleet 3/3; no engine change.

## What landed

### The heir line (House & Heirs → Octavius Vex)

- `src/components/PolityView.tsx:5186` renders `zersetzung-count-heir_151`, `:5190` renders `zersetzung-edge-heir_151` inside the heir's `details`; `src/game/propagandaEngine.ts:204` `zersetzungStrikeCountLine` and `:221` `zersetzungSpeculatorEdgeLine` supply the text.
- At seed (1000 DA, one heir at psyche 100) the line is `Strikes this cycle: 0/2 — 2 left this cycle.` and the edge reads `Speculator's Commission: +2 psyche on this strike.` — the Speculator's Commission is named before the click (`docs/screenshots/wave-151-heir-count-zero.png`, 518,619 B, 1440×900).
- Clicking Simple Sabotage flips the line to `1/2 — 1 left this cycle.`, writes one record (`targetKind: heir`, `targetName: Octavius Vex`, `techniqueName: Simple Sabotage`), takes psyche 100 → 90 (base 8 + Speculator 2) and 45 DA (1000 → 955): screenshot `docs/screenshots/wave-151-heir-count-one.png` (518,499 B).
- The strike opens the 3D `deed-cinematic` overlay (`DeedCinematic3D.tsx:373`). The proof's `dismissDeed()` (`tests/e2e/zersetzung-heir-slave-proof.mjs:49`) waits up to 3000 ms for the skip control and clicks it — `DeedCinematic3D.tsx:73` arms the skip button after a 1000 ms beat — then asserts the overlay is gone before it touches the page again.

### The slave line (Servitude → Aelia the Bound)

- `src/components/PolityView.tsx:5625` renders `zersetzung-count-slave_151`; there is no edge line for a slave (`:5629` is guarded), and the proof asserts `zersetzung-edge-slave_151` is absent before and after the strike.
- Seed (health 80, workRate 40): `Strikes this cycle: 0/2 — 2 left this cycle.`; after one Simple Sabotage: `1/2 — 1 left this cycle.`, workRate 55, health 72, dinarii 910, record `targetKind: slave`. Screenshots `docs/screenshots/wave-151-slave-count-zero.png` (289,543 B) and `docs/screenshots/wave-151-slave-count-one.png` (281,021 B).
- After switching back to House & Heirs the heir is still `1/2 — 1 left this cycle.` — one shared per-target count per kind, not one shared global count.

### The browser proof (`tests/e2e/zersetzung-heir-slave-proof.mjs`, 355 lines)

- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-heir-slave-proof.mjs` → EXIT 0, prints `WAVE151_ZERSETZUNG_HEIR_SLAVE_PROOF_OK` at 15.5 s (`:348`). Log: `/tmp/wave151-proof7.log`.
- Seed: `vetting.completed` + `duelWon` true; `unlockedOfficeIds` adds `civis`, `legifer`, `speculator`; `currentOfficeId: speculator`; dinarii 1000; empty `zersetzungRecords`; one heir Octavius Vex (psyche 100) and one slave Aelia the Bound (health 80, workRate 40).
- Phases: boot → seed → lineage → heir-open → heir-strike → slave → slave-strike → heir-still-one. After each click it waits for the count text, then for the autosaved record in `localStorage` (the autosave write trails the DOM flip), then asserts the numbers.
- The proof drives the real Polity tabs (`polity-subtab-lineage`, `domus-subtab-family` / `domus-subtab-servitude`) and the real Simple Sabotage buttons inside the account's `details`; no direct engine call and no synthetic state write after the seed.
- Fleet: `tests/e2e/fleet-manifest.json` adds `{ file: 'zersetzung-heir-slave-proof.mjs', kind: 'focused', group: 'civic-domus-dark-verbs' }` → total 82, focused 66; `tests/e2e/README.md:8,51,68` follow; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.
- No `src/` file changed in this wave.

## Limits

- The 2/2 refusal is still proven only for the agent path (Wave 150); the heir and slave captions at 2/2 and the calm at the next cycle are read by unit tests, not by this browser run.
- Only Simple Sabotage is exercised here; the other ten office techniques are not.
- The count is asserted from text, not from a pixel diff; the four screenshots are the human-readable witness.
- No 3D-world mount this wave; the 3D-stage chips (W2-HARNESS-123-01) are unchanged.

## Evidence inspected

- `/tmp/wave151-proof7.log`: EXIT 0 at 15.5 s with heir zero 11.1 s, heir flip 11.5 s, heir one screenshot 13.3 s, slave zero 13.3 s, slave flip 13.7 s, slave one screenshot 15.5 s, `WAVE151_ZERSETZUNG_HEIR_SLAVE_PROOF_OK`.
- `npm test` 313/313 pass; `npm run lint` (tsc --noEmit) 0; `node scripts/test-parity.mjs` files=313 raw=32191 lexical=32191 nameChecks=3338 problems=0; fleet manifest 3/3.
- Screenshot sizes from `ls -la`: 518,619 / 518,499 / 289,543 / 281,021 B — all 1440×900.
- Read and checked: `PolityView.tsx:5186,5190,5625,5629`; `propagandaEngine.ts:204,221`; `DeedCinematic3D.tsx:73,408`; proof lines `:33–38,49,243–348`.

## Unverified

- Heir and slave at 2/2: no third-strike refusal in the browser, and no cycle-boundary reset to `0/2 — 2 left this cycle.`.
- The count line for the remaining ten techniques; no screenshot-diff assertion; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-151-01 — Browser-prove the heir and slave at 2/2: a third strike is refused and the next cycle returns 0/2 (two left).**

## Confidence

**High** that the heir and slave count lines and the fresh 0/2 → 1/2 transition work in a real browser (four screenshots, autosaved records, exact numbers); **Medium** that the same holds at the cap and across the cycle boundary until a proof reads them.
