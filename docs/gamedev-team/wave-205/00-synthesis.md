# Wave 205 — Synthesis: the bond break, played in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-PSY-204-01 closed (the bond-break half). In a real browser session, a shadow seizure with a sworn / 50+ citizen in reach breaks that relationship: affinity 90 → 50, `bondStatus` downgraded `Sworn Partner` → `Friend`, and the victim named in the chronicle "The shadow took him: Octavius Vex breaks Aurelia-VII".

## What landed

- `tests/e2e/jungen-seizure-bond-break-proof.mjs` (304 lines, focused, fleet 113/97): seeds one Junge heir (`heir_205` Octavius Vex, darkness 85, zersetzung + torture already sealed so the seizure seals nothing) plus a single citizen `agent_bond` Aurelia-VII (affinity 90, `Sworn Partner`); advances the cycle so the seizure fires; asserts affinity 90 → 50, `bondStatus` `Sworn Partner` → `Friend`, the citizen kept on the roll (citizens 1), psyche 0, disorder `Shadow-broken`, the chronicle headline "The shadow took him: Octavius Vex breaks Aurelia-VII", asylum 1.
- Screenshots: `docs/screenshots/wave-205-bond-before.png`, `wave-205-bond-after.png`, `wave-205-seizure-chronicle.png`.

## Limits

- Deterministic only — one heir, one citizen, one seeded 85-darkness advance; no `Math.random`.
- The stranger-only fallback (no invested citizen → nearest citizen removed) is unit-covered in Wave 204 but not yet browser-proven.
- The kept citizen's asylum flag is not surfaced in the UI.

## Evidence inspected

- Proof `EXIT 0` (~19 s), marker `WAVE205_JUNGEN_SEIZURE_BOND_BREAK_PROOF_OK`.
- `npm test` 316/316; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- The stranger-only fallback in the browser; the kept citizen's asylum flag in the UI.

## Wave-2 task

**W2-PSY-205-01 — Browser-prove the stranger-only fallback: with no invested citizen in reach (every citizen below 50 affinity and not sworn), a seizure at 85 darkness removes the nearest citizen rather than breaking a bond.**

## Confidence

High — the bond break is deterministic and was observed end-to-end in the browser.