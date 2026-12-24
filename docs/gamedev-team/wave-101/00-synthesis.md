# Wave 101 — Synthesis: The City Rehearses (decision)

**Author:** lead · **Wave:** 101 — full sixteen-seat doctrinal review · **Inputs:** `docs/gamedev-team/wave-101/01`–`16` (seat reports) and `docs/gamedev-team/wave-99/00-synthesis.md` / `wave-100/05-lead-closeout.md` (what landed since).
**Written:** 2026-12-24 (Europe/Brussels), after all sixteen seats reported and the gate passed.
**Scope of this synthesis:** this file plus the README row and the LEARNINGS section. No source, test, asset or git change is made by this task.

## Decision

All sixteen seats reported. Gate: `node scripts/gamedev-wave.mjs --wave 101` → **PASS** 16 checked / 0 missing / 0 issues; parity PASS (files=262, raw=25804/25804, lexical=25804/25804, nameChecks=2696). One soft warning: `01-redteam-and-testing.md` is 63 lines (below the 150–250 target); it is a valid report, no action.

The re-check question — "did Waves 99–100 land intact?" — is answered **yes on the mechanics that shipped** (household upkeep, verdict memory / Acta face / patron named-thumb, Empty Cup void, Zersetzung one-strike cap, verdict keyboard dialog), with one scoped gap (the verdict dialog contract is fullscreen-only, `01`). The review's real yield is a cluster of **P1 truth/stranding/exploit/coherence defects** that Waves 99–100 did not address, plus a carried P1 (heredity) that has now been deferred for three waves.

**Accepted for Wave 102 — ten items, five lanes** (all ten are the wave's P1s; every P2/P3 is deferred):

| Lane | Items | Owner (seat) | Theme |
| :-- | :-- | :-- | :-- |
| A — engine truth | W2-ONBOARD-101-01, W2-CRIME-ECON-101A, W2-EUGENICS-HEREDITY-101-01, W2-PK-101-01 | 02, 12, 04, 11 | make the numbers true (stranding, debt, heredity, vice gate) |
| B — verdict prose | W2-LORE-101-01, W2-PROP-101A, W2-PSYCH-101-01 | 05, 15, 03 | make the verdict read human (prose, inner cost, belief) |
| C — process gate | W2-PROGRAMMER-101-01 | 08 | make `wave:check` certify an executed fleet |
| D — server clamp | W2-LLM-SCHEMA-CLAMP-101-01 | 10 | server-side clamp for LLM-authored payloads |
| E — audio voice | W2-AUDIO-101-01 | 09 | restore the spoken cast (or retract "Wired") |

**Rejected / deferred this wave** (reason): W2-ART-FREEZE-PROOF-101 (blocked on the peer's in-flight cast freeze; re-queue when `verdictClips.test.ts` is green), W2-TYPE-PLAQUE-01 (P2 display, folds naturally after the cast freeze), W2-CHEM-CUP-101 + W2-CHEM-SUPPLY-101 (Empty-Cup escrow P2; supply needs the vice owner's sign-off), W2-ZERSETZUNG-101-01 (P2 readiness/visibility), W2-ECON-101-01/02 (P2 fiscus outlay / visible ledger), W2-PROGRAMMER-101-02 (P2 timer/server-boot de-flake), W2-ONBOARD-101-02 (P2 defeat briefing), W2-LORE-101-02/03, W2-PSYCH-101-02, W2-PK-101-02, W2-CRIME-ECON-101B (P2), W2-AUDIO-98-01 (zone ambience, never accepted), W2-EUGENICS-LEDGER-101-02, W2-PROP-101B.

## Accepted briefs (Wave 102)

### Lane A — engine truth

**A1 · W2-ONBOARD-101-01 — floor the Trial seal so a sparing thumb cannot strand a new Civis.**
- Goal: a fresh player who follows the guide's first CTA and gives the *sparing* thumb ends at Dominance 16, seals +2 → 18, and is refused the Vetting Agent office ("Requires 20% Dominance (current: 18%)."). Humiliate (22) and skip (20) pass. Floor the seal so the documented floor holds.
- Files: `src/game/polityEngine.ts:1231` (`finalizeCitizenshipIfReady`), `src/game/worldFirstOnboarding.test.ts`, `src/game/arenaTrial.test.ts:91-121`, `docs/gameplay-complete-guide.md:79`.
- Acceptance: `dominance: Math.max(20, Math.min(100, campaign.dominance + 2))`; spare still records −2 in the trial ledger/receipt; one spare-path CASES row; focused suites exit 0.
- Out of scope: no change to the trial's dominance component, no change to any other verdict.

**A2 · W2-CRIME-ECON-101A — make coercion reach the debt door and the tithe unable to erase it.**
- Goal: Manipulate is now the safe dominant crime (+7,777 DA sweep, Ethics −100, `ethicalDebt` 0, suspicion identical, no Infamia ending). Add +1 `ethicalDebt` per successful manipulate; the tithe cannot restore Ethics while debt > 0; ethics-repair price scales with deficit.
- Files: `src/game/lifeSimEngine.ts` (manipulate path), `src/game/financeEngine.ts` / tithe call site, tests, `docs/crime-economics.md`.
- Acceptance (see `12-crime-economics.md`): +1 debt per success; tithe refused while debt > 0 (or restores 0); repair price scales; Infamia ending reachable by manipulation; existing 21/21 manipulate cases stay green.
- Out of scope: no change to manipulate's purse clamp (`min(55, purse)`), no other crime verbs.

**A3 · W2-EUGENICS-HEREDITY-101-01 — two-parent birth, name-independent dice, stable sex (third seating).**
- Goal: the spouse's six stats and identity never reach the child (`lifeSimEngine.ts:1219-1253` averages only luck); birth dice hash the typed name (`:1237`); sex is roster parity (`:1255`, `familyRelationships.ts:68`). Identical scope to the deferred Wave-98 task.
- Files: `src/game/lifeSimEngine.ts` (birth function), `src/game/familyRelationships.ts`, `src/game/bloodlineRegistry.ts` if present, their tests, `docs/eugenics-doctrine.md` + `docs/gameplay-complete-guide.md` (retract the false seed/identity promise).
- Acceptance: newborn stats vary with spouse stats (spouse 1 vs 20 differ); rename does not reroll the heir; a branded daughter does not force the next child female; a name-independent `birthOrdinal` stamp; focused suites + a fresh probe exit 0.
- Out of scope: no new trait system; no ledger/copy bundle (that is W2-EUGENICS-LEDGER-101-02, deferred).

**A4 · W2-PK-101-01 — close the vice gate on the sand (one shared stage predicate).**
- Goal: the Trial of the Thumb is a `spectacle` in `phase:'player'`, so the dose tray renders and `spectacleDose` accepts soma/nectar/alcohol at Vetting (probe: soma → habit 10, 3 somas → habit 30) while the home dose and Vice & Labs refuse below Hegemon/Chemist.
- Files: `src/game/spectacleInterventions.ts` (`spectacleDose`), the tray render in `src/components/CombatArena3D.tsx`, tests.
- Acceptance: a single shared stage predicate gates both the tray and `spectacleDose`; Vetting trial refuses doses; Hegemon/Chemist paths unchanged; focused suites exit 0.
- Out of scope: no change to the dose ladder/caps themselves.

### Lane B — verdict prose

**B1 · W2-LORE-101-01 — let the Thumbs speak prose; keep the reckoning one closed disclosure away.**
- Goal: the auto-open verdict sheet is a price list (`spare · +4 ethics · −2 dominance · −4 suspicion`, `slay · −6 ethics · +3 tyranny`, `humiliate · rivals −2 atk / −1 arm`, patron −4, chant +6/−4, tooltips, grade math). Move every number/tooltip/`verdictFavourLine`/grade into a closed `<details data-testid="spectacle-verdict-reckoning">`, leaving a default-visible prose Thumbs face.
- Files: `src/components/CombatArena3D.tsx` (verdict sheet region), pins listed in `05-storyteller-lore.md`.
- Acceptance: default face has no arithmetic; the reckoning is behind one closed disclosure; existing testids preserved; focused suites + E2E copy checks stay green.
- Out of scope: no engine/payout change; no dossier rewrite (W2-LORE-101-02/03 deferred).

**B2 · W2-PROP-101A — the verdict's sentence: trial pays, face names the whole victim, belief is on the card.**
- Goal: `ACTA_VERDICT_ACT_MAX=44` (`src/game/actaDiurna.ts:216`) clips spare/humiliate victims to a first name ("Wild Caspian Lion" → "Wild"; 11/18 cells); the trial (`arena_trial`) spare/humiliate leaves `propagandaBelief` undefined (`strategyEngine.ts:3608-3609,3899-3903`); the belief line lives only in the Veteran blurb and is gone after the next act.
- Files: `src/game/actaDiurna.ts`, `src/game/propagandaEngine.ts`, `src/game/strategyEngine.ts`, the victory receipt in `CombatArena3D.tsx`, tests.
- Acceptance: trial pays its +2; the face names the whole victim or none (whole-word clamp); the belief line sits on the victory receipt; focused suites + E2E exit 0.
- Out of scope: no capped broadcast (W2-PROP-101B deferred).

**B3 · W2-PSYCH-101-01 — make the inner cost visible at the moment of choice (display-only).**
- Goal: Manipulate's success silently takes −6 Affinity (copy/toast names only Ethics); a dose voids the Empty Cup but `diffConsequences` never shows the Auctoritas/streak return.
- Files: `src/game/lifeSimEngine.ts` (manipulate success toast), `src/components/PolityView.tsx` (manipulate summary/copy), the Rite diff helper, `CombatArena3D.tsx` receipt region.
- Acceptance: the Rite diff lists the vow/Auctoritas/streak lines; the manipulate summary names Affinity; humiliate inner costs on its face; no engine rule changes; parity unaffected.
- Out of scope: no receipt-number memory (W2-PSYCH-101-02 deferred).

### Lane C — process gate

**C1 · W2-PROGRAMMER-101-01 — make `wave:check` run the unit fleet and parity bind case names to live rows.**
- Goal: `scripts/gamedev-wave.mjs:274-307` prints PASS over a red `npm test` (259/262) because it runs parity only; `scripts/test-parity.mjs:127-152` counts tokens, not executed cases (`registeredCaseCount` unused; no `test-parity-selftest.mjs`; carry-over P-98-01).
- Files: `scripts/gamedev-wave.mjs`, `scripts/test-parity.mjs`, new `scripts/test-parity-selftest.mjs`, `docs/gamedev-team/README.md` + SKILL.md.
- Acceptance: the gate runs (or requires) the unit suite and only prints PASS over a green TAP summary; parity binds every case name to its row and a registered runner; the mutation selftest fails a deleted `test()` and gutted rows; historical waves 87/91/97/98/99/100 still pass; lint 0.
- Out of scope: no test-fleet content change.

### Lane D — server clamp

**D1 · W2-LLM-SCHEMA-CLAMP-101-01 — server-side clamp for LLM-authored doctrine, audience and mission payloads.**
- Goal: `/api/expand-doctrine` (`server.ts:1192-1200`) returns model JSON unvalidated; `CouncilView.tsx:288-291,311` clamps law deltas one-sided and leaves mission `bonusDinarii` unbounded (probe returned −100000/100000/500/999999 unchanged).
- Files: `server.ts` (clamp middleware for doctrine/audience/mission payloads), `CouncilView.tsx` (both-sided guards), a focused server test.
- Acceptance: out-of-range doctrine/law/mission numbers are clamped server-side to documented bounds; a probe with −100000/100000/999999 returns clamped values; focused test exit 0; lint 0.
- Out of scope: no change to judge-verdict default or failover (P2/P3, recorded not accepted).

### Lane E — audio voice

**E1 · W2-AUDIO-101-01 — make the spoken cast true again (restore the TTS wiring or retract "Wired").**
- Goal: the worktree has zero non-test `voiceEngine` call sites (removed from `App.tsx`, `VettingSpeechOverlay.tsx`, `ImperiumWorld3DView.tsx`) while `docs/civic-art-direction.md:671` still says **Wired**; also a hero-owned arena combo plays both `hero_motif` (`CombatArena3D.tsx:3538-3539`) and `imperator_motif` (`:3921-3924`) at once.
- Files: `src/game/voiceEngine.ts` / `src/game/audio.ts` / `src/components/*` wiring, `docs/civic-art-direction.md`.
- Acceptance: either the cast speaks again (voiceEngine wired to the speech overlays) or the doc claim is retracted; the arena combo plays one leitmotif, not both; focused audio suites (58 cases) stay green; lint 0.
- Out of scope: no zone-ambience work (W2-AUDIO-98-01 deferred), no new voices.

## Verification sequence (Wave 102)

After the five lanes land and the lead refreshes `scripts/test-parity-manifest.json`, run the verifier then the reviewer:
- `npm run lint` exit 0; `npm test` green; `npm run build` exit 0; `node scripts/test-parity.mjs` PARITY OK.
- `node scripts/gamedev-wave.mjs --wave 101 --require-synthesis` PASS (16/0/0) and `--wave 102 --implementation --require-synthesis` PASS.
- Focused suites for each lane; E2E (`arena-trial.mjs` spare variant, `arena-fatality.mjs`, `arena-humiliation.mjs`, `acta-diurna.mjs`, `arena-verdict-auto.mjs`; `E2E_CHROME_NO_SANDBOX=1`), honest CDP-1006 recording.
- No commit unless asked; peers' dirty worktree (cast-freeze GLBs, `verdictClips` cape) is out of scope and must not be reverted.

## Known residual / handed to review

- `verdictClips.test.ts` is red in the peer's in-flight worktree (`heir_female last_breath cape.quaternion` 0.0892 rad); not a Wave-102 item — do not fix, do not revert, record at review.
- `assetProvenance.test.ts` / `livingCast` GLB mismatches are the peer's cast rewrite, mid-flight; exclude from Wave-102 verification or mark as peer-caused.
- The lead has not fixed the unconditional verdict-chip clicks in `arena-animation-truth.mjs:564`, `arena-postfight.mjs:83`, `tier3-combinations.e2e.mjs:742`, `verb-smoke-manifest.mjs:379` (carried from Wave-99); lane B's receipt work may touch the verdict sheet, so confirm those clicks remain guarded or fix them at integration.
