# Team Wave 91 — "The Blood and the Blade": synthesis

**Lead synthesis.** Sixteen specialist reports (the consolidated roster: seats 17–18 inside seat 03,
seat 19 inside seat 06) against HEAD `3817920`. Review only — no app/test edits by the seats.
Review gate: 16/16 reports, 0 missing, 0 issues. User-reported crash: **not reproduced**; two P1
truth bugs named instead. Next: an eight-owner Wave 92 implementation pass.

## One-paragraph read

Wave 91 measured the gap between what Lex Atlantis says and what it does on the sand. The story
the game tells is strong — Mädchen First Blood, the Ludi, the verdict — but the simulation still
lies in front of the player: on a first-blood victory, **spare and humiliate still kill the boy**;
the "mission" buttons are disabled with the reason only in a `title=`; the Arena's First Blood card
is enabled with no enrolled Mädchen and then fields **your own Unterkind**; the verdict strike
applies **zero** physical effect to the condemned and the victim's pose never changes; and the
Acta Diurna's brass board is still six static rules. The economy can still print money (loan →
embezzle; extortion pays +115 from nowhere), the Chemist can stack eight doses in one turn, and
suspicion can reach 100 without an interrogation ever opening. The user's reported crash **did not
reproduce** in three fresh browsers or the Node matrix; the only failure was the known CDP timeout
after the sabotage click. What can be done honestly: a ship-blocking critical-verb smoke, the
truth fixes, a real contact beat, and a documented asset pipeline for the reaction clips.

## Seat-by-seat readout

| # | Seat | Headline | Evidence | Wave-2 task | Disposition |
| :-- | :--- | :--- | :--- | :--- | :--- |
| 01 | Red team / testing | Crash not reproduced; first-blood Thumb lies; reasons only in `title=` | 3 browser runs, `exceptions: []`; `strategyEngine.ts:3855–3882` | **W2-RED-91-01** | **accepted → Wave 92** |
| 02 | Gameplay / onboarding | After Elite the guide drops the Mädchen; disabled reasons hidden; 3-bout wall | 4 drills → 6 bouts → Elite at BL 62; `MadchenOperationsPanel.tsx`, `progressionGuide.ts` | **W2-ONBOARD-01** | **accepted → Wave 92** |
| 03 | Psychologist (merged 17–18) | Payoff peaks before contact; no reaction; flat deltas; dark-triad voices not answered in the ledger | `PSY-91-01…04`; `CombatArena3D` timing | **W2-PSY-91A** | accepted, deferred |
| 04 | Eugenicist doctrine | Arena First Blood card fires with no Mädchen and fields your own Unterkind | `PolityView.tsx:6293–6318`; 97-step defeat | **W2-MADCHEN-FIRSTBLOOD-01** | **accepted → Wave 92** |
| 05 | Storyteller / lore | Acta board is six static brass rules while the dossier already has the live read | `ImperiumWorld3DView.tsx:4100–4182` | **W2-LORE-91-01** | **accepted → Wave 92** |
| 06 | Art Director (merged 19) | "Title card, not cinema": no body reaction; 190 px word; 5-row stack; clips brief | `CombatArena3D.tsx:3957–3965, 3998–4003` | **W2-LAST-BREATH-01** | **accepted → Wave 92 (clips only)** |
| 07 | Art refiner | Slash is an opaque white torus; victim pose identical from wind-up to settle | `combatVfx3d.ts:573,718–734,1448–1452`; 3.71 % white, 111 px | **W2-VERDICT-CONTACT-01** | **accepted → Wave 92** |
| 08 | Programmer | 81/251 test files pin source text; 10,053-line doc-parity monolith; duplicate row | `docParityRegistry.test.ts`, `docParityRegistry.ts:2403/:2729` | **W2-PROGRAMMER-91-01** | **accepted → Wave 92** |
| 09 | Audio engineer | Fanfare fires at `phase === 'victory'` before the verdict exists; one burst only | `CombatArena3D.tsx:1710–1723`; 17 voices eat the 40-voice budget | **W2-AUDIO-16** | accepted, deferred |
| 10 | Workflow / DSH | No automated browser smoke; gate blind to close-out waves; README/catalog drift | 73 AppDriver scripts outside `run-e2e.mjs`; waves 88–89 gate FAIL | **W2-VERB-SMOKE-01** | **accepted → Wave 92** |
| 11 | Player kinds | Ascetic Observances hidden behind Hegemon Chemist tab; Auctoritas has no consumer | `HouseholdHubPanel.tsx:92–94, 675` | **W2-PK-91-01** | accepted, deferred |
| 12 | Crime economics | Extortion prints +115 DA/click; pickpocket; embezzle–donate loop; Mädchen ladder net −55 stability | `lifeSimEngine.ts:606–614`; measured 680→12,180 | **W2-CRIME-ECON-91** | accepted, deferred |
| 13 | Chemist | No per-bout dose cap (8 in a turn); withdrawal gated on dealers only | `spectacleInterventions.ts:183–191`; attack 30→54 | **W2-CHEM-ARENA-TOLERANCE-91** | accepted, deferred |
| 14 | Zersetzung officer | Suspicion reaches 100 with no interrogation (direct writers bypass the check); interrogation is one-shot | `strategyEngine.ts:1388, 1394, 1419`; 9 exposures → 100 | **W2-ZERSETZUNG-91-01** | accepted, deferred |
| 15 | Propagandist | Arena verdict writes no chronicle/dispatch/belief — the city never hears it | `strategyEngine.ts:3577` | **W2-PROP-04** | accepted, deferred |
| 16 | Economist | Imperial Loan → Embezzle bridge: 460→10,460 DA in 10 rounds; idle +19,666 | `financeEngine.ts`; `/tmp/wave91-econ/probe3.ts` | **W2-ECON-91-01** | **accepted → Wave 92** |

## Cross-cutting themes

1. **The simulation must keep the promise the words make.** The Thumb, the Arena card, the verdict
   word and the Acta board all say something the state does not record. Fix truth before adding
   more theatre.
2. **Eligibility that is hidden is not a gate.** The user reads "always disabled" as a bug. Every
   refusal needs visible copy, an `aria-describedby` target, and a named next step.
3. **Payoff must sit on the blow.** Contact happens at 0.63–0.72 s; the slam peaks at 0.31 s; the
   fanfare fires at victory before the Thumb. All three are the same bug: the reward precedes the act.
4. **Façades leak state.** Extortion, the loan/embezzle bridge, the dose sliders and suspicion's
   direct writers do not share the checks their peers use. One authoritative helper per invariant.
5. **The test suite is not free.** Source-pin duplication is the tax; the doc-parity monolith is
   the debt; a critical-verb smoke is the missing signal that would have answered the crash report.
6. **The crash report is real to the player even if it does not reproduce here.** Ask for browser,
   build and save; add the smoke that fails on a real exception; never dress a hypothesis as a fix.

## Conflicts resolved

| Tension | Resolution |
| :--- | :--- |
| User: "crash" vs seat 01: no reproduction | Record "not reproduced" as the finding, not "user error". Accept the smoke guard now; no speculative renderer change. Ask for browser/build/save in the report. |
| Seat 01 vs seat 04 on the same First Blood | Frozen: the male Unterkind is the victim; only a real enrolled daughter is the fighter. Card fix and Thumb truth are separate owners with disjoint files. |
| Seat 02 vs seat 04 both naming `PolityView.tsx` | One owner (Mädchen ops) takes all PolityView/ops edits; the Arena card resolver rides with it. |
| Seat 06 wants clips, 07 wants contact VFX, 09 wants audio — all in `CombatArena3D.tsx` | Serialise. Wave 92 lands clips (assets only) + contact VFX. Audio waits for Wave 93; both report a conflict check. |
| Seat 08 wants a 10k-line test split while other test files grow | Disjoint file scope only (`docParityRegistry*.test.ts`); no other owner touches them. |
| Seat 16 finance wants `PolityView` button copy | Deferred copy; Wave 92 finance fix stays in `financeEngine.ts` + tests. |
| Wave 91 roster 16 vs wave plan "18" | User direction (m02439): 16 consolidated seats; historical 19-seat waves keep their roster. |

## Wave 92 execution plan (accepted, disjoint scopes)

**A · `firstblood-truth` — W2-RED-91-01.** Only `slay` removes the Unterkind, writes remains and the
kill deed; spare/humiliate/no-Thumb leave the boy, seal First Blood, and record no death. Scope:
`src/game/strategyEngine.ts` Mädchen first-blood block, new `src/game/firstBloodThumb.test.ts`.
Acceptance: settlement matrix (spare / humiliate / undefined / slay) as in `01-redteam-and-testing.md`.
Rollback: revert strategyEngine block + test. Out: RT-02 copy, E2E, thresholds.

**B · `madchen-ops` — W2-MADCHEN-FIRSTBLOOD-01 + W2-ONBOARD-01.** Pure
`resolveFirstBloodLaunch`; Arena card `disabled={!madchen}`, names the daughter; visible inline
refusal line + next-rung control; post-Elite guide branch; extend `madchen-arena-gameplay.mjs` to
the natural path. Scope: `madchenBloodRites.ts/.test.ts`, `App.tsx`, `PolityView.tsx`,
`MadchenOperationsPanel.tsx`, `progressionGuide.ts/.test.ts`, `tests/e2e/madchen-arena-gameplay.mjs`,
the two guides. Acceptance: the 4 assertions in `02-gameplay-and-onboarding.md` + 01/04 tests.
Rollback: revert those files. Out: strategyEngine, new screens.

**C · `verdict-cinema` — W2-VERDICT-CONTACT-01 (+ W2-TYPE-PLAQUE-01 if time).** Tapered translucent
slash, thin ring, soft sprite bursts, additive flinch on the fallen; cut the vignette/gradient,
2-row plaque. Scope: `scene3d/combatVfx3d.ts`, `scene3d/arenaEnvironment.ts`,
`scene3d/actorAnimator.ts`, `world3d/skinnedCastAnimation.ts`, `CombatArena3D.tsx` (verdict FX/FX
overlay only), `scene3dAnimation.test.ts`, `arenaFinisher.test.ts`. Acceptance: 07 acceptance
numbers + existing arena E2Es (`arena-fatality.mjs`, `arena-humiliation.mjs`). Rollback: revert
the five source files. Out: camera, props, light, audio, clips.

**D · `lastbreath-clips` — W2-LAST-BREATH-01 (Blender asset half).** Generate five armature-only
GLBs (two clips each) at ≤120 KB, 0 tris/textures, manifest; no loader/code edits this wave.
Scope: `scripts/blender/arena_lastbreath_clips.py`, `public/models/verdict/*.glb`,
`docs/blender/arena_lastbreath_manifest.json`, `04-lastbreath-clips.md`. Acceptance: files exist,
manifest hashes verify, `npm run asset:check` clean. Rollback: delete the new files. Out: wiring.

**E · `docparity-split` — W2-PROGRAMMER-91-01.** Split the 10,053-line `docParityRegistry.test.ts`
into three guide-domain files (no file >5,000 lines), remove the duplicate `arena-wounds-sand-remembers`
row, table-drive the 43 value-free source pins — every unique id/literal preserved. Scope:
`src/game/docParityRegistry.test.ts` (+ new `docParity*.test.ts`), `src/game/docParityRegistry.ts`.
Acceptance: `npm test` green with ≥2,543 tests, 163-ish doc-parity tests, import clean, no orphaned
helpers. Rollback: restore files from git. Out: other test files.

**F · `verb-smoke` — W2-VERB-SMOKE-01.** New `scripts/verb-smoke.mjs` + manifest:
`madchen-first-blood-domus`, `madchen-first-blood-arena`, `madchen-op-first`, `arena-fatality-show`,
plus `advance-cycle` and `enter-civic-quarter`; `npm run smoke:verbs [-- --json]`; enabled state,
real click, browser errors, expected-disabled classified separately. Scope: new script/manifest,
`package.json`, `.agents/skills/lex-gamedev-team/SKILL.md` checklist, `docs/gamedev-team/README.md`
checklist, `wave-92/06-verb-smoke.md`. Acceptance: as in `10-deepseek-harness.md` §Acceptance
(N ≥ 6 verbs, exit 0 on the fixed tree, guard proof at the pre-fix state recorded in the report).
Rollback: remove script + package script. Out: CI service.

**G · `finance-faucet` — W2-ECON-91-01.** Seal loan→embezzle, credit limit, refuse embezzle at the
ethics floor, debit 3 % interest from the fiscus into the debt. Scope: `src/game/financeEngine.ts`
(+ tests, new `financeEngineFaucet.test.ts`), one guide paragraph if needed. Acceptance: five
assertions in `16-economist.md`; existing finance/polity suites green. Rollback: revert finance
engine + tests. Out: PolityView copy, broader economy rebalance.

**H · `acta-board` — W2-LORE-91-01.** Live `actaDiurnaInscription(campaign)` (three face lines,
word-boundary clipping, war footing, pending dispatch), canvas texture on the Forum board,
re-ink on record change. Scope: `src/game/actaDiurna.ts`, `src/game/actaDiurna.test.ts`,
`src/components/world3d/ImperiumWorld3DView.tsx` (Acta slab only), new/updated tests,
`tests/e2e/city-story-truth.mjs` if needed. Acceptance: as in `05-storyteller-lore.md`; existing
`acta-diurna.mjs`/`city-story-truth.mjs` green with a screenshot. Rollback: revert the acta files
and slab. Out: new HUD panel, new state, 05 runner-up.

All eight are read-only outside their scope. Concurrent-agent work is visible; do not revert a
peer's files. If a scope collides with a changed file, stop and message the lead.

## Accepted, deferred to a later wave

`W2-PSY-91A` (satiety/chant/receipt, after cinema work), `W2-AUDIO-16` (needs `CombatArena3D`),
`W2-PK-91-01`, `W2-CRIME-ECON-91`, `W2-CHEM-ARENA-TOLERANCE-91`, `W2-ZERSETZUNG-91-01`,
`W2-PROP-04` (same strategyEngine region as A; land after A), `W2-TYPE-PLAQUE-01` if C does not
fit it, the runners-up: `W2-EUGENICS-LEDGER-02`, `W2-PROGRAMMER-91-02`, `W2-WAVE-GATE-02`,
`W2-CHEM-SUPPLY-91`, `W2-ZERSETZUNG-91-02`, `W2-PROP-05`, `W2-PSY-91B`.

## Rejected / not accepted as fixes

- A speculative WebGL renderer or GPU reset patch for the unreproduced crash — evidence does not
  support it; the smoke + an information request to the player is the honest next step.
- Any age gate or copy softening around Mädchen/Unterkind — canon stands (see LEARNINGS).
- New 2D screens or dashboards; the Wave-91 candidates are all in-world or in existing panels.
- Seat 12's "remove the crime verbs" framing — the accepted fix is truthful payment, not deletion.

## Confidence & limits

- Reproduced: first-blood Thumb truth, Arena card mislaunch, refusal copy, static board, slash
  geometry, dose stack, extortion/loan embezzle faucets, doc-parity duplication, gate failures.
- Measured but environment-sensitive: the arena E2E CDP timeout (host load, known flake).
- **Unverified:** the player-reported crash on a Windows/hardware-GPU browser; six-bout
  First-Blood E2E; full `npm test` on the HEAD after the Wave 91 report files (test baseline was
  2,544 pass at 00:52; gate 16/16 PASS; gate self-test 12/12; lint clean at m02477).
- Owners must re-measure their own numbers before claiming pass; a seat number is evidence, not a
  voucher.

