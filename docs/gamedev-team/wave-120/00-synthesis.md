# Wave 120 — Synthesis: the duel you can click

*Lead synthesis, 2026-12-25. An implementation wave after Wave 119's CONDITIONAL PASS. Four seats: seat-14 (Zersetzunger, engine), seat-08 (Programmer, stage), seat-10 (Harness, browser proof), seat-01 (Red-team, read-only verification). The lead wrote the brief, refreshed the parity manifest, ran the gates and wrote this file.*

## Verdict

**CONDITIONAL PASS — the Zersetzung duel now guards its own door, splits the gang share from the strike reward, and the walked stage can name the technique and the gang brother; the browser proof reaches the reloaded ledger, then stops at the Acta.**

Wave 119 left two edges and no browser witness. This wave closes both edges: `resolveZersetzung` refuses an enrolled non-graduate itself (F9), and the gang brother's 25% share is read from the strike's own 10-darkness award, not the post-auto-rite delta (F8: legacy 28 → 3, sealed Elite 10 → 3). The stage request gains optional `techniqueName` / `gangBrotherName`, the App passes them only for Zersetzung, and the world-stage overlay prints `world-stage-technique` / `world-stage-gang` when present. The re-derived AppDriver proof (`tests/e2e/jungen-shadow-proof.mjs`, 860 lines) now clicks the eleven-technique palette and reaches Quick Resume with the ledger intact — every assertion through the reload is green. It then dies on the pre-existing Acta phase at the 3D Imperium tab with CDP 1006, before the whisper or the stage chips are observed. seat-10 found the root cause and reordered the board wait at the last minute, but the reordered run was not executed (timeboxed by the lead).

The fleet manifest drift is closed (78 files / 62 focused, 3/3), the parity manifest is refreshed (294 files, 3155 cases, raw = lexical 30990, problems 0), `tsc --noEmit` is 0 and `npm test` is 294/294. No commit was made.

| Seat | Close state |
| :--- | :--- |
| 01 Red-team | PASS (conditional) — tsc 0, full suite 294/294, fleet 3/3; F9 guard :428-433, F8 share :508-509, cross-heir cap and no-coin refusal verified; blocking only the missing browser run; F4/F5/F6/F8 low findings; report 130 lines (revised after close with the final harness facts) |
| 08 Programmer | PASS — `techniqueName` / `gangBrotherName` on the stage request; App 4020-4033 spreads `outcome.zersetzung`; view 9910-9927 prints both chips; worldStageDirector 27 cases, jungenUi 12; report 132 lines |
| 10 Harness | PASS for manifest and ledger assertions, PARTIAL browser run — 860-line proof re-derived to the Wave 119 resolver, manifest 78/62; green through reload then CDP 1006 at the Acta; board wait reordered at :834-837 but not re-run; report 115 lines |
| 14 Zersetzunger | PASS — F9 rank guard, F8 post-strike share; new `jungenZersetzung120.test.ts` 5 cases; resolver suite re-derived 17; tsc 0; report 84 lines |
| lead | brief, parity refresh, F5 assertion fix, integration tsc/unit/fleet/parity/gate, this synthesis and LEARNINGS |

## What landed

### The engine (seat-14, `src/game/zersetzungResolver.ts`)

- **F9 — the rank guard is the resolver's own.** After the heir and enrolment checks (`:423-425`) and before the technique lookup (`:434`), `if (!isGraduatedJunge(heir)) return refuse(campaign, ...)` (`:426-433`) refuses an enrolled non-graduate with `"has not yet earned the Junge · Elite rank — the direct strike is a graduate's work."`. The production caller `jungeStrike` keeps its gate; a future direct caller can no longer bypass it.
- **F8 — the gang share is a quarter of the strike's award.** `ZERSETZUNG_GANG_DARKNESS_SHARE = 0.25` is now applied to `afterStrikeDark - beforeDark` measured around the `addJungenDarkness(...ZERSETZUNG_DARKNESS_REWARD)` call at `:503` (`:508-509`), before the auto-rite at `:515-524`; the brother is paid at `:657-662` (add at `:659`). A sealed Elite still splits 10 → 3; a legacy graduate whose empty rite ledger adds 18 now pays 3, not 7. Striker `darknessDelta` (`:620`) remains the full round delta.
- Tests: new `src/game/jungenZersetzung120.test.ts` (5 cases) — the F9 refusal (`:247`), legacy graduate + gang 28 → 3 (`:286`), sealed Elite 10 → 3 (`:315`), school-wide cross-heir cap (`:338`), refusals cost no coin (`:387`). The `zersetzungResolver.test.ts` fixtures were made graduates (`:131-134`, `:140`; 17 cases); its gang case now expects 28 → 3 (`:424-427`). 14 focused files, 174 cases pass before seat-01.

### The stage (seat-08, world + App)

- `src/game/worldStageDirector.ts`: optional `techniqueName` / `gangBrotherName` on `StageRequestInput` (`:177`, `:179`) and `StageRequest` (`:207`, `:209`), trimmed-or-undefined in `stageRequest` (`:251-252`). Site, clock and severity are unchanged; display only.
- `src/App.tsx:4020-4033`: `onJungeStrike` reads `outcome.zersetzung` only for `method === 'zersetzung'`, resolves `gangBrotherName` from `campaign.dynasty.heirs`, and spreads both into the stage request; torture and Mädchen unchanged.
- `src/components/ImperiumWorld3DView.tsx:9866-9867` puts `data-stage-technique` / `data-stage-gang` on the root; `:9910-9927` conditionally renders `<span data-testid="world-stage-technique">{techniqueName} · {targetName}</span>` (text `#8CF5E7`) and `<span data-testid="world-stage-gang">{gangBrotherName} stands with him</span>` (`#A4AEBF`). Both are absent when the request has no labels. A slipped Zersetzung (`ok:true, success:false`) intentionally still labels the attempt.
- Tests: `worldStageDirector.test.ts:153-193` new case (27 total), `jungenUi.test.ts:473-502` source-level hand-off case (12 total). The duplicated `data-stage-*` attributes on root and chips mean selectors should use the testids. No palette token changed.

### The browser proof (seat-10)

- `tests/e2e/jungen-shadow-proof.mjs` re-derived from Wave 116 to the Wave 119 resolver (696 → 860 lines): eleven-row ZERSETZUNG table, gang Titus Umbra +3 darkness, technique line `Simple Sabotage · 45 DA · 74% · psyche −8 · humiliation +6`, a real rite-target picker on `agent_aurelia`, and a deterministic predicted-success technique. `node --check` OK.
- `tests/e2e/fleet-manifest.json` gains the previously unregistered `world-stage-proof.mjs` at `:422`; counts total 78 / focused 62 / registered 248; `tests/e2e/README.md` counts fixed (13 → 14) and the command note added. Before: 2 pass / 1 fail; after: `node --test tests/e2e/fleet-manifest.test.mjs` **3 pass / 0 fail**.
- **Run 2 (`CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1`, `/tmp/jungen-shadow-proof-120b.log`)** is green through boot → seed → initial state → darkness roll → advance cycle → rite (Aurelia-VII, erosion 0, darkness 39) → strike (character_assassination on Gladiator-XI: psyche 82, humiliation 30, darkness 10, heat 8, gang +3, −90 DA) → deed → screenshot → Quick Resume reload (method zersetzung). It then dies on `clickNavTab(3D Imperium)` with CDP 1006. Same wall on the plain retry (`120d`); `SWIFTSHADER=1` died at seed (GPU state invalid). No run printed `JUNGEN_SHADOW_PROOF_OK`.
- **Root cause and late reorder.** The Acta board renders only when `selectedEntity.id === 'entity_acta_diurna'` (`ImperiumWorld3DView.tsx:10294`, `:10306`) and only the roster row selects it (`:10796-10797`); the proof waited for the board before clicking the row. seat-10 reordered the wait at `jungen-shadow-proof.mjs:834-837`, but the lead's timebox stopped a re-run. **Unverified:** the Acta Diurna whisper, the `world-stage-technique` / `world-stage-gang` chips (`:9912`, `:9921`), and `tests/e2e/world-stage-proof.mjs` (registered, never run).
- Wiring notes from seat-10: the README command should carry `CIVIC_E2E_BUILD=1` (`tests/e2e/app-driver.mjs:311-323` only builds on the flag, else the proof tests the previous dist); `onPerformJungenRite` (`App.tsx:4040-4075`) leaves `worldStageRequest` in state while the player is still in Polity — it would replay on a later 3D entry in the same session.

### Integration (lead)

- F5: the Wave 119 suite's stale share formula at `src/game/jungenZersetzung119.test.ts:408` now uses `Math.max(1, Math.round(ZERSETZUNG_DARKNESS_REWARD * ZERSETZUNG_GANG_DARKNESS_SHARE))` with the text `the brother takes a quarter of the strike reward (10 → 3)`; suite 12/12 pass.
- Parity manifest refreshed after all seats closed: **294 files, 3155 cases, raw = lexical 30990, nameChecks 3155, problems 0 — PARITY OK**. `npx tsc --noEmit` exit 0; `npm test` **294 files / 294 pass / 0 fail**; fleet-manifest test 3/3. Reports: 01 (130 lines, revised after close), 08 (132), 10 (115), 14 (84), `00-brief.md` (58) and this synthesis.

## Still open — do not mistake for shipped

- **No browser pass for the Acta whisper or the stage chips.** The proof is green through the Quick Resume reload only; the reordered board wait and `world-stage-proof.mjs` were never run. A green chain to the reload is not a green proof.
- **F4 (low).** At darkness 100 the strike awards 0 darkness but the `Math.max(1, ...)` floor still pays the gang brother +1 (probe: 100→0/gang 1, 99→1/1, 95→5/1; with both at 100 the brother gains 0). No test pins the cap; seat-01 asks for a ruling and unit case.
- **F6 (low).** `data-stage-technique` / `data-stage-gang` exist on both the stage root and the chips; use `data-testid`. Labels also render on a slipped attempt by design.
- **F8 (low; new in seat-01's final revision).** A named-target Zersetzung rite still seals `beliefErosion: 0`: the picker proof is only `{ targetId, targetName }` (`src/components/JungenOperationsPanel.tsx:239`) and the engine writes `Math.max(0, proof.beliefErosion ?? 0)` (`src/game/jungenEngine.ts:535`); the browser proof asserts that 0 at `jungen-shadow-proof.mjs:559`. It predates Wave 120 and does not weaken the duel's own erosion (the strike ledger reports 10); supply `proof.beliefErosion` from the picker or accept and document 0.
- **Wiring note (unfixed).** seat-10 and seat-01 both flag that `onPerformJungenRite` (`App.tsx:4040-4075`) leaves a `worldStageRequest` in state during Polity (set at `:4063-4072`, cleared only when the 3D view handles it at `:4597-4598`; the panel is in `PolityView.tsx:5176`) — a later 3D entry stages it, the same one-shot nonce as the strike duel. Not reproduced in a browser.
- Carried from Wave 118/119: the citadel duel staging, the office writer (`applyZersetzung`) sharing this resolver, the witness beat and receipts, mission audio, the collar/contact clock, the bid queue and seat-02 onboarding remain deferred. No commit was made.

## Wave 2 — the shortest next wave

- **W2-HARNESS-120-01** — re-run the reordered Acta hand-off (`jungen-shadow-proof.mjs:834-837`), confirm the whisper line renders, then run `world-stage-proof.mjs` and assert `world-stage-technique` and `world-stage-gang` during impact/hold, one stage per deed and camera restore. Document `CIVIC_E2E_BUILD=1` as the default command.
- **W2-RT-120-01** — finish the browser proof plus pin the 100-darkness gang floor; treat `onPerformJungenRite`'s leftover stage request as a finding.
- **W2-ZERSETZUNG-120-01** — make the citadel stage play the chosen technique, the gang brother and the walking-ghost ending in the walkable 3D world.

## Confidence

- **High** on the integrated state: `tsc --noEmit` 0, `npm test` 294/294, parity OK 294 files / 3155 cases, fleet 3/3; the last tested edits precede this synthesis.
- **High** on the engine edges: the F9 guard sits inside the resolver, the F8 share is measured before the auto-rite, and five new cases plus seat-01's independent read confirm both.
- **Medium** on the stage wiring: types, the pure director case and source assertions are green; no browser has observed the two chips.
- **Low / unverified** on the Acta whisper, the reordered board wait, `world-stage-proof.mjs`, and the leftover stage-request replay note. The wave closes CONDITIONAL for that reason.
