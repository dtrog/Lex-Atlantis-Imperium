# Wave 216 — Synthesis: the sixteen seats return; the "shared" cap is still two counters

*Sixteen-seat elicitation review wave, the first since Wave 206 (the due Wave 211 review was skipped). Read with the 16 seat reports in this directory. No application code shipped this wave; the lead's only edits were the skill, the standing seat briefs, the cadence file and the ledgers.*

## Verdict

**CONDITIONAL — no P0.** All sixteen seats return a conditional pass (grades B+ to C), the tree is green (`npm test` 318/318, `tsc --noEmit` exit 0, `asset:check` 0 mismatches), and waves 207–215 did land the Mirror archive and both landed-strike directions of the cap. But four seats independently reproduce the same P1: the Wave 211 "shared" Zersetzung cap is two counters, and a slipped Junge attempt leaves the office line at 0/2 so one target can absorb three attempts in a cycle. Close that hole first; then the street-brawl faucet, the raw LLM snapshot seams, the Trial of Spirit's missing voice, the reversible Mirror archive, and the provenance blind spot.

## The cross-seat finding — the "shared" cap is still two counters

- **redteam-testing RT-216-01**, **programmer F-01** and **zersetzunger Z-01** independently reproduce it. `src/game/propagandaEngine.ts:172-180` counts ledger records only, while `src/game/zersetzungResolver.ts:372-402` counts ledger records **plus** slipped Junge attempts. The count line (`propagandaEngine.ts:204-215`) and the refusal (`:536-543`) read the ledger-only helper.
- After one forced slip (`{ unit: 0.99 }`: attempts 1, records 0) the office still prints `Strikes this cycle: 0/2 — 2 left this cycle.` and two `applyZersetzung` calls both succeed → three attempts where the cap is 2. Two slips then two office strikes → four attempts; the school refuses with `worked 3 times`.
- Worse: `src/game/zersetzungSymmetricCap211.test.ts:137-149` currently asserts that both office strikes succeed after a slip — the suite locks the bug in. Fix the gate and the test together.
- **One task: W2-PROG-216-01** (owner `programmer`). RT-216-01 and Z-01 are the same finding and are merged into it. Adjacent P2: **RT-216-02** — the 40-record `ZERSETZUNG_LOG_LIMIT` slice evicts the tally (21 citizens × 2 legal strikes = 42 records) and reopens the cap.

## Backlog

### P1 — accepted Wave-2 queue, ranked (owner = seat role name)

| # | id | task — owner | anchor |
|---|----|----------------|--------|
| 1 | W2-PROG-216-01 | One shared Zersetzung counter: office gate, count line and refusal read the same per-target attempts as the school — `programmer` (corroborated by `redteam-testing` RT-216-01, `zersetzunger` Z-01) | `propagandaEngine.ts:172-180,204-215,536-543`; `zersetzungResolver.ts:372-402`; `zersetzungSymmetricCap211.test.ts:137-149` |
| 2 | W2-ECON-216-01 | Close the brawl faucet: debit the victim's purse (capped) and guard once per citizen per cycle — `economist` | `lifeSimEngine.ts:627-628` |
| 3 | W2-HARNESS-216-01 | One allow-listed campaign snapshot per LLM call; delete the raw gameContext/campaignSnapshot injections — `deepseek-harness` | `server.ts:1087`, `:2220` |
| 4 | W2-AUDIO-216-01 | Let Examinator-III speak: wire voiceEngine to the Trial of Spirit bubble — `audio-engineer` | `voiceEngine.ts:1315`; `VettingSpeechOverlay.tsx` |
| 5 | W2-LORE-216-01 | Seal the Mirror: the archived stay archived; only a bond is called a bond — `storyteller-lore` | `benevolenceEngine.ts:317-351`; `jungenEngine.ts:1387` |
| 6 | W2-PK-216-01 | One `playerKind`/`playerKindTitle` resolver from deeds, titles, calling and tyranny — `player-kinds` | `deedsEngine.ts:108`; `asceticEngine.ts:203`; `types.ts:3452` |
| 7 | W2-ART-216-01 | Manifest the 16 live art files no manifest names; an unclaimed file must fail `asset:check` — `art-director` | `scripts/asset-provenance.mjs:79-98` |
| 8 | W2-DEUS-216-01 | Make the shadow's catechism tell the shadow's truth (seizure order, strains, cap, psychiatrist) — `deus-ex-machina` | `doctrine/atlantis-jungen.md:21`; `doctrine/jungen-manual.md:20` |
| 9 | W2-HARNESS-206-03 | Serve the 19-volumen `doctrine/theory-codex/doctrine-prompt.json` via `/api/docs` + canonical-origin header — `deepseek-harness` | `server.ts:982`; `expandedDoctrineLore.ts:1-16` |
| 10 | W2-EUGENICS-RESONANCE-216 | Give the §16.4 Trial of Resonance a deterministic score that binds succession — `eugenicist` | `doctrine-prompt.json:984`; `eugenicsEngine.ts:65-77` |
| 11 | W2-ZER-216-01 | Honest rival-strike preview and legible once-per-cycle rival ceiling — `zersetzunger` | `worldRites.ts:735-835`; `CouncilView.tsx:1094-1145` |
| 12 | W2-ONB-216-01 | One first step: the Trial of Spirit leads; delete the rival CTA and stale wording — `gameplay-onboarding` | `progressionGuide.ts:693`, `:711` |
| 13 | W2-PSY-216-01 | Name the deed when the Debitum Cruentum comes due — `player-psychology` | `atrocityDebt.ts:43` |
| 14 | W2-PROP-216-01 | Receipts quote the clamped actual delta the city took — `propagandist` | `propagandaEngine.ts:314-330` |
| 15 | W2-CHEM-216-01 | `deployJungeViceTarget`: the Junge's dose as a weapon on rival or prisoner — `chemist` | `doctrine/atlantis-jungen.md:64`; `jungenOperations.ts` |
| 16 | W2-CAST-216-01 | One civilian body resolver; Praetorians get `praetoria_sentinel` — `art-refiner` | `livingCast.ts:611`; `ImperiumWorld3DView.tsx:7979`, `:7956` |
| 17 | W2-HARNESS-216-03 | Gate-side cadence guard: warn or fail after four implementation waves with no elicitation — `deepseek-harness` | `scripts/gamedev-wave.mjs`; `ELICITATION-CADENCE.md` |

The first four are the recommended Wave 217 queue: one counter, the brawl faucet, the LLM snapshot clamp and the Gate's voice. Every accepted item carries its full owner-authored spec (Goal / Files / Acceptance / Out of scope / Runner-up) in that seat's `## Wave-2 task` section — implement from that text.

### Done or handled in-wave (no seat task)

- Cadence restored: Wave 216 resets the clock (next elicitation 221), the 207–215 breach is recorded (`ELICITATION-CADENCE.md`), the ledger is rebuilt (this wave), the skill is re-synced to role names and the gate contract, and the 16 standing seat briefs are written. Fixes H-04 and H-05.
- **Doctrine-first (new standing rule):** every seat brief and `SKILL.md` now tell the seat to read `doctrine/theory-codex/doctrine-prompt.md` and the 16 foundation volumes in `doctrine/*.md` first, before any code; `doctrine-prompt.json` is the canonical copy with line anchors. No report was rewritten for this.
- Closed by 207–215: W2-RT-206-01 (207), W2-PSY-206-01 (208), W2-ZER-206-01 (211, but see the hole above), and the six browser proofs W2-PSY-208-01, W2-PSY-209-01, W2-ZER-211-01, W2-ZER-212-01, W2-ZER-213-01, W2-ZER-214-01.
- Withdrawn: W2-PSY-206-02 — the bloodlust spend and keeper exist; the Wave 206 claim is withdrawn by this seat.

### Merged, rejected, deferred

- **RT-216-01** and **Z-01** duplicate **PROG F-01** → merged into W2-PROG-216-01; count them once in the ledger.
- **H-02 / S-04** are the same `/api/docs` gap → W2-HARNESS-206-03 (carried, rank 9).
- **S-03 / F-02 / RT-216-05** are the same stranger-digest wording → covered by W2-LORE-216-01's acceptance.
- **S-02** overlaps W2-LORE-216-01; its doctrine half is D-02 → W2-DEUS-216-01.
- **S-01** (Elara Vance / Commissio / Sanctum Umbrale) stays open as W2-LORE-206-01 (seat runner-up); deferred, not in the 217 queue.
- **W2-ZER-215-01** (mixed-cap browser proof) stays open (RT-216-06); the engine-level mixed case is the only mixed proof.
- **W2-HARNESS-206-01** is closed in part by the 216 skill re-sync; the LLM clamp half is W2-HARNESS-216-01.
- **W2-PROP-206-01** (office Zersetzung writes no belief, PROP-216-01) stays open; it is not in the 217 queue.
- Rejected as out of scope: any doc-parity test or canon edit beyond the marker fix; any new seat; any change to the cap value of 2 or to the seizure order.

### P2 — backlog, not scheduled

- **W2-RT-216-02** — 40-record `ZERSETZUNG_LOG_LIMIT` evicts the tally; 42 legal records reopen the cap (01).
- **W2-RT-216-03** — cull help allowed at floor 3; readiness has no floor (01).
- **W2-RT-216-04** — gang member survives a gang-brother seizure (01).
- **W2-RT-216-06** — mixed-cap browser proof W2-ZER-215-01 still missing (01).
- **W2-ONB-216-05** — missing `docs/civic-life-and-quarter.md` guide (02). (ONB-216-02/03/04 are acceptance items inside W2-ONB-216-01.)
- **W2-PSY-216-02** — no player trauma state (03); **W2-PSY-216-03** keeper contradiction at Berserk 97; **W2-PSY-216-04** rampage absent from digest; **W2-PSY-216-05** asceticism uncoupled from the dark path.
- **W2-EUGENICS-LEDGER-TRUTH-216** — bundle EU-216-02 (sealed Junge shown FIT), 03 (vat death leaves no remains), 04 (rejected trait inherited), 05 (cull clauseRef missing), 09 (eugenics deed mislabelled) (04).
- **EU-216-06** ever-blooded cull re-fires; **EU-216-07** reigns-but-does-not-rule tension; **EU-216-08** lineage purge escapes atrocity debt; **W2-EUGENICS-CULL-ANCHOR-206** still open (04).
- **S-05** ward misuses Speculum Mentis; **S-06** chronicle never names Asylum/Mirror (05).
- **W2-ART-206-01** thread palette / court triad still undocumented; **F-03** banned `#f08e8e` court accent; **F-04** 20 provenance warnings exit 0 (06).
- **F-03/F-04/F-05** programmer: 3D lifecycle debt (11,381-line `ImperiumWorld3DView.tsx`), pickable-list debt, no perf ceiling (08).
- **A-02** per-zone ambience absent; **A-03** arena actors sample-only; **A-04** mute not persisted (09).
- **H-06** gate H1 regex still accepts `# Wave 73 — Fixture Review`; **H-07** dead parity code; **H-08** docs.test.ts title says 16 cases, CASES holds 12 (10).
- **PK-216-03** sadist never called Sadist; **PK-216-04** identity buried in a `<details>`/slate; **PK-216-05** vice-addict has no title; **PK-216-06** mind-path kinds unlabelled (11).
- **D-03** psychiatrist seizure hires:false / asylum 0; **D-04** 'pacified informant' never implemented; **D-05** 'until nothing verifiable remains' vs cap 2; **D-06** Speculum Mentis naming (12).
- **C-02** household dose compound-agnostic; **C-03** sovereign drift timing; **C-05** slave health pre-drift; **C-06** captive preview (13).
- **PROP-216-02** belief narrative-only; **PROP-216-03** no decay/inoculation; **PROP-216-05** tally vanishes when city is loud; **PROP-216-06** War Table shows State Control only (15). **W2-PROP-206-01** (office Zersetzung writes no belief) open.
- **E-03** soft heat bill; **E-04** imperator replenish seed; **E-05** one-way amsTreasury; **E-06** §A.5/§A.10 contradiction; **E-07** 'Shadow treasury' label; **E-08** missing canon state funds; **W2-ECON-216-02** align in-game allocation with §A.5 (16).

## Evidence inspected

- 16/16 seat reports present in `docs/gamedev-team/wave-216/` (`01-redteam-and-testing.md` … `16-economist.md`); every report carries a `file:line` anchor, the frozen headings, and the read-only footer.
- Gate: `npm run wave:check -- --wave 216 --require-synthesis` — see the lead's gate receipt for the final numbers (unit fleet 318/318). Seat spot-checks: `npm test` 318/318, `tsc --noEmit` 0 (reported by redteam-testing, programmer; not re-run by the lead in this synthesis).
- Wave 206 closures re-read in the 207–215 syntheses; the playbook-to-ledger mapping rebuilt in `docs/gamedev-team/backlog-ledger.md`.
- Lead edits this wave: `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `docs/gamedev-team/ELICITATION-CADENCE.md`, the 16 files in `.agents/skills/lex-gamedev-team/seats/`, this file, the ledger and the README/LEARNINGS rows.

## Unverified

- Every P1 is the reporter's reading until reproduced by the implementation wave. The shared-counter repro was run by three seats on this tree; the brawl, LLM seam, voice, provenance and Mirror-reversal anchors were read, not re-executed here by the lead.
- No browser/E2E proof was run for this review wave; no app code changed.
- The Wave 216 doctrine-first reading instruction was added after all 16 reports were written; the reports' doctrine reads used `doctrine-prompt.json` (19 volumens) and are canon-grounded, but the new `doctrine/*.md` reading has not been exercised in a review yet.
- H-04/H-05 closure is bookkeeping only — the rebuilt ledger has not yet been read by a seat to confirm it matches the seat's own report.

## Confidence

High that the shared-counter defect is real (three seats, executed probes, an anchored and pinned test). Medium-high on the P1 order: anchors are precise, but most are one seat's reading. Medium on the provenance-blind-spot count and the Trial-of-Resonance design fit — both need the implementing seat to re-confirm the acceptance tests before they land.
