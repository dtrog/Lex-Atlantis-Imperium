# Wave 119 — Synthesis: the eleven voices of Zersetzung, wired

*Lead synthesis, 2026-12-25. An implementation wave after Wave 118's CONDITIONAL PASS. Three seats: seat-14 (Zersetzunger, engine), seat-08 (Programmer, UI/App), seat-01 (Red-team, read-only verification). The lead wrote the brief, refreshed the parity manifest, ran the gates and wrote this file.*

## Verdict

**CONDITIONAL PASS — the eleven-technique Zersetzung duel is now the live Junge path, priced once at the chosen technique's cost.**

Wave 118's number-one Wave-2 task **W2-ZERSETZUNG-118-01** is closed. `jungeStrike(campaign, heirId, targetId, 'zersetzung', techniqueId, gangBrotherId)` now hands the round to `resolveZersetzung` before any old flat path can run: the 60 DA / .55 chance / flat −40 `ZERSETZUNG_TRAUMA` Zersetzung is gone, and the school-wide 2-per-target cycle cap, humiliation, walking ghost, Asylum, gang brother and belief erosion are the resolver's. The Shadow Palette offers all eleven real techniques and the heir's own gang; the App passes both into the engine only for Zersetzung; torture is the untouched old path. The typecheck is clean, 293/293 unit files pass, parity is OK after the lead's manifest refresh, and seat-01's independent probe reproduced the default, named-technique, cap, refusal, ghost and legacy-bridge cases.

The condition: **no browser click has observed the new picker or its outcome**. UI evidence is server-rendered markup plus source assertions and seat-01's source read (no AppDriver run). Two low-severity edges also stand unfixed: F8 (a legacy graduate's gang share is counted after the auto-sealed rite's darkness rise, 28 → 7 share instead of 10 → 3) and F9 (`resolveZersetzung` has no rank guard of its own — only its gated `jungeStrike` caller enforces Elite today).

| Seat | Close state |
| :--- | :--- |
| 01 Red-team | PASS (conditional) — tsc 0, 293/293, probe A1–G2, 10 focused files green; F8/F9 low findings; parity drift reported lead-owned and fixed at close |
| 08 Programmer | PASS — `SchoolStrikeOptions`, 11-technique select, gang select, widened prop chain, App 6-argument only for Zersetzung; `jungenUi.test.ts` 11/11 |
| 14 Zersetzunger | PASS — `jungeStrike` branch at `src/game/jungeTargetOps.ts:451`, outcome at `:172`; old flat trauma deleted; 12 new cases; 3 Jungen tests re-derived |
| lead | brief + README row, parity manifest refresh after seat-01, integration tsc/unit/parity/gate, this synthesis and LEARNINGS |

## What landed

### The engine (seat-14, `src/game/jungeTargetOps.ts`)

- `jungeStrike` now reads `(campaign, heirId, targetId, method, techniqueId = 'simple_sabotage', gangBrotherId = null)` (`src/game/jungeTargetOps.ts:431-438`). After the heir, enrolment and `isGraduatedJunge` guards, the `method === 'zersetzung'` branch (`:451`) calls `resolveZersetzung(campaign, heirId, targetId, techniqueId, { gangBrotherId })` (`:455`) and returns the resolver's message plus `outcome.zersetzung` — the full `ZersetzungRoundOutcome` (`:456-475`, type `:172`). A refusal returns `state` by reference and no outcome.
- The branch sits **before** the method-table lookup, so the old cost, chance, seed, deed, auto-rite and `applyStrikeSuccess` cannot run a second time for Zersetzung. `ZERSETZUNG_TRAUMA`, `RELATIONSHIP_DELTA` and `withAffinity` are deleted. `JUNGE_STRIKE_METHOD_TABLE.zersetzung` is now only a label/default carrier (45 DA, .74, darkness 10, heat 8, fail heat 6). Torture below the branch is unchanged: 90 DA, old seed, one-strike gate, kill ledger.
- The rules the player now meets are the resolver's: eleven `ZERSETZUNG_ROUND_TECHNIQUES` rows; 2 attempts per target per cycle school-wide; mind-only targets (citizen or another heir — pet, beast, spouse, psychiatrist, prisoner, slave refuse); seeded roll `cycle|heir|target|zersetzung|technique|attemptsBefore`; humiliation 100 + psyche 0 = walking ghost kept on the roster, psyche 0 below that = Asylum and removed; a gang brother adds +25% erosion, 2 turns and the 25% darkness share. The legacy 'empty rites' graduate still auto-seals a Zersetzung (riteSealed true, darknessDelta 28) through the Wave 118 bridge.
- Tests: new `src/game/jungenZersetzung119.test.ts` (12 cases, 654 lines) covers the 4-arg default, named-technique prices (e.g. time_is_a_circle 85/.52/30 psyche/28 humiliation), slip cost/fail heat, 2-then-refuse cap and next-cycle reset, gang and outsider, ghost vs Asylum, guards, mind-only refusals and torture untouched. Re-derived: `jungeFairGame.test.ts` 14 cases, `jungenCareer.test.ts` 10, `jungenProof118.test.ts` 7 — old flat-40 expectations replaced from the table, not weakened.

### The Shadow Palette and App (seat-08)

- New exported `SchoolStrikeOptions = { techniqueId?: string; gangBrotherId?: string | null }` and pure `schoolStrikeOptions(...)` gate (`src/components/SchoolStrikePanel.tsx:34-76`): options exist only for `school === 'jungen' && method === 'zersetzung'`; the Mädchen blades send nothing.
- Jungen-only technique select `data-testid="jungen-zersetzung-technique-<heirId>"` (`src/components/SchoolStrikePanel.tsx:285-297`), 11 options built from `ZERSETZUNG_ROUND_TECHNIQUES`, default `simple_sabotage`; the option label and `jungen-zersetzung-choice-<heirId>` line show the row's own cost, chance, psyche and humiliation (`45 DA · 74% · psyche −8 · humiliation +6 · erosion 8` for the default).
- Gang call select `data-testid="jungen-gang-call-<heirId>"` (`:299-316`) appears only when the heir has resolvable gang brothers; first option is alone. The prop chain is widened through `JungenOperationsPanel.tsx:657` and `PolityView.tsx:441`; the App handler (`src/App.tsx:3982-4006`) calls the six-argument `jungeStrike` only for Zersetzung and the unchanged four-argument torture call otherwise. The intro copy now says Zersetzung is an eleven-technique duel on a mind, torture the blunt blade. Non-Elite buttons stay disabled.
- `src/game/jungenUi.test.ts` is 11/11 green (11 technique rows, default line, gang-only-when-gang, payload and App source hand-off). No palette token was changed.

### Integration and verification (lead and seat-01)

- seat-01 ran `./node_modules/.bin/tsc --noEmit` → 0, ten focused files → 10/10 files, 116 CASES, and `tsx --test src/game/*.test.ts` → **293/293 pass**. Its independent `/tmp/verify119.ts` probe (outside the repo) confirmed: one 45 DA debit and one deed/operation, `outcome.zersetzung` deep-equal to a direct resolver outcome, literal seeded roll, 85 DA time_is_a_circle, refusal by reference for non-graduate / unknown technique / thin purse, a cross-heir cap (heir_j attempt 0, heir_k attempt 1, third refused, cycle+1 reset), mind-only refusals, and the legacy-graduate auto-seal.
- seat-01's only process finding was the unrefreshed parity manifest (1 unregistered file, 4 renamed/rebased test files). The lead refreshed it with `/tmp/refresh-parity.mjs`: **293 files, 3148 cases, raw = lexical 30858, nameChecks 3148, problems 0 — PARITY OK**, then re-ran `npm test` → 293/293 pass and `tsc --noEmit` → 0.
- Reports: `docs/gamedev-team/wave-119/01-redteam-and-testing.md` (142 lines), `08-programmer.md` (138 lines), `14-zersetzung-officer.md` (145 lines); `00-brief.md` (10,223 chars) and this synthesis (63 lines). README row 119 was added; the manifest is in the tree. Final gate: `node scripts/gamedev-wave.mjs --wave 119 --implementation --require-synthesis --json` → exit 0, 3 reports, 0 missing, 0 issues, 0 warnings; gate parity and unit both green.

## Still open — do not mistake for shipped

- **No browser witness.** The click path (select → strike → toast → stage open; whether select state survives a re-render) is SSR/source-regex evidence only. No AppDriver run, no screenshot.
- **F8 (low).** In `src/game/zersetzungResolver.ts:604,643` the gang brother's 25% share is computed from the post-auto-rite `darknessDelta`. A legacy graduate with an empty rite ledger sees 28 darkness → gangDarkness 7 (striker 20 → 48, brother 0 → 7); a normal fully sealed Elite sees 10 → 3. Existing tests only pin the sealed case.
- **F9 (low, latent).** `resolveZersetzung` checks heir + enrolment but not `isGraduatedJunge` (`src/game/zersetzungResolver.ts:420-424`); the gate lives only in `jungeStrike` (`src/game/jungeTargetOps.ts:444-450`). No player path reaches the resolver directly today; a future caller could.
- **Test gap from the probe.** The cross-heir cap was proven by seat-01's /tmp probe, not by a committed unit case (the 12 new cases exercise one heir). A future case should lock it in.
- **Not in this wave.** The 20–40 line citadel duel dialogue and camera shot, the office writer `applyZersetzung` sharing this resolver, the ledger readout in the panel, Wave 118's witness beat / receipts / browser proof / mission audio / collar / bid queue are still deferred. Two unreachable `spec.id === 'zersetzung'` conditionals remain in the torture tail (`jungeTargetOps.ts:525,565`) — dead, tidy later.

## Wave 2 — the shortest next wave

1. **W2-RT-119-01** — the manifest refresh landed at this close; the remaining half is the browser proof: open the Jungen palette for an Elite, pick a named technique and a gang brother, click Zersetzung, and assert the chosen-cost single debit, resolver roll, toast/stage and cross-heir cap. In the same change guard `resolveZersetzung` with `isGraduatedJunge` (or document it internal-only), add the committed cross-heir cap case and the F8 legacy-graduate gang-share case.
2. **W2-ZERSETZUNG-119-01** — put the eleven-technique Zersetzung duel on the citadel camera and route the office writer (`applyZersetzung` in `propagandaEngine.ts`) through the same resolver.
3. **Carry Wave 118:** witness beat + school receipts on the glass; browser proof of the stage; mission audio heard proof; collar/contact clock; bid queue + purse; the seat-02 player-onboarding lane.

## Confidence

- **High** on the integrated state: `tsc --noEmit` 0, `npm test` 293/293 files, parity OK (293 files, 3148 cases, raw = lexical 30858, problems 0); the last tested edits precede this synthesis.
- **High** on the engine contract: 116 focused CASES green, seat-01's probe reproduced the debit, seed, cap, refusals and legacy bridge; the branch sits before the old path.
- **Medium-high** on the UI wiring: SSR markup, the pure option helper and source assertions are green and the types check, but a real click is Unverified.
- **Low/unverified** on F8 and F9: described above, not fixed this wave; the citadel duel staging and the office-writer unification are filed work, not shipped.
- No commit was made by the lead; the working tree remains dirty alongside earlier wave work.
