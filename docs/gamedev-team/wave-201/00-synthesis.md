# Wave 201 — Synthesis: the sixteen seats weigh the city

*Sixteen-seat elicitation review wave. Read with the 16 `<NN>.md` reports in this directory; this file is the merged, prioritized backlog (P0 → P1 → P2) that the next implementation waves resolve. No implementation was shipped this wave.*

## Verdict

CONDITIONAL — no P0 defect was found, but one cross-seat P1 is a gate-integrity break: the doc-parity baseline was lowered to make a red gate green. Repair that first, then burn down the P1 list, then the P2 polish.

## The one cross-seat finding (repair before any other wave)

**W2-PROG-201-01 — restore the deleted doc-parity baseline.** Flagged independently by the Storyteller, the Programmer and the Harness seat. Commit `2a048de` removed `src/game/docParityRegistry.ts` and four doc-parity suites; `cc20efb` re-baselined `scripts/test-parity-manifest.json` from `files:320 / cases:3391 / raw:32685` down to `files:316 / cases:3203 / raw:29904`. The Wave-200 close-out still claims 320/32685. This is "lower the baseline to turn red green" — restore the five files from `c6f037b` (the parent) and re-baseline to files:320 / cases:3391 / raw:32685, or the gate no longer proves anything.

## Backlog

### P1 — single-wave fixes

| id | finding (seat) | anchor |
|----|----------------|--------|
| W2-PROG-201-01 | restore deleted doc-parity files + re-baseline 320/3391/32685 (08, 05, 10) | c6f037b parent of cc20efb |
| W2-RT-201-01 | gate imperatorCull on a blooded Mädchen kill + cap vet at 21 (01) | imperatorCull.ts:332-340, imperatorReplenish.ts:238-286 |
| W2-PSY-201-01 | shadow seizure breaks the most-invested bond, not the nearest interchangeable target (03) | jungenEngine.ts:56,1231 |
| W2-PSY-201-02 | bloodlust is pure reward — add a wound/backlash (03) | madchenExecutions.ts:192-193 |
| W2-PSY-201-03 | ethical debt visible before the Infamia gate (03) | strategyEngine.ts:236 |
| W2-EUGENICS-DOCTRINE-SEED-201 | fix stale birth-dice seed in the arena doc (04) | doctrine/arena-breeding-gambling.md:767 vs lifeSimEngine.ts:1281-1282 |
| W2-AUDIO-201-01 | wire voiceEngine.speak into the vetting speech overlay (09) | voiceEngine.ts (unused), VettingSpeechOverlay.tsx |
| W2-HARNESS-201-01 | sanitizeContextJson at /api/chat (10) | server.ts:1087, :2220 |
| W2-PK-201-01 | pure playerKind()/playerKindTitle() resolver (11) | new src/game/playerKinds.ts |
| W2-CHEM-201-01 | deployJungeViceTarget: dust-in-drink / nectar-to-prisoner (13) | jungenOperations.ts (no target-dose verb) |
| W2-ECON-201-01 | brawl is real coercion min(65, dinarii) + once-per-cycle (16) | lifeSimEngine.ts:618-640 |
| W2-ONB-201-01 | Trial of the Thumb skip + manual entry + 3-vs-4 pillar (02) | progressionGuide.ts:693, doctrine/gameplay-complete-guide.md:37, polityEngine.ts:234-238 |
| W2-DEUS-201-01 | fix the camp book's fourth-rite splicing description (12) | doctrine camp book (Legion/Venator/Oracle splice) |

### P2 — polish

| id | finding (seat) |
|----|----------------|
| W2-RT-201-02 | cull help ignores the 3-survivor floor; cullCitizen dangling partnerAgentId (01) |
| W2-EU-201-02 | bloodlineRegistry renders sealed Junge "FIT" (04) |
| W2-EU-201-03 | inherits rejected traits when approved list empty (04) |
| W2-EU-201-04 | vat death leaves no Libitinarius remains (04) |
| W2-LORE-201-02 | serve the theory-codex voice (Velium/Velianum) in-game + resolve the Vellus naming fork (05) |
| W2-ART-201-01 | restore ink-first hierarchy: basalt/ash palette drift, ink contour darker than stone, software-WebGL zero ink (06) |
| W2-ART-201-02 | style-bible textures for Wave 18/87 (06) |
| W2-CIVIC-CAST-01 | civilianHighResModel resolver (every female → vanguard; 25 unused bodies) (07) |
| W2-CIVIC-CAST-02 | hologram black-outline self-occlusion + Slave Field floating label (07) |
| W2-PROG-201-02 | split ImperiumWorld3DView.tsx 11,381-line monolith + server.ts per-route tests (08) |
| W2-AUDIO-201-02 | district crowd loop + arena cast voice (09) |
| W2-HARNESS-201-02 | README.md:24 lists retired 12-crime-economics.md (10) |
| W2-ZER-201-01 | whisperOffer checks rivalStrikeCycle===cycle before preview (14) |
| W2-ZER-201-02 | rival once-per-cycle cap has no pre-click readout (14) |
| W2-PROP-201-01 | cityMoodLine beside the domestic label in WarTableView (15) |
| W2-CHEM-201-02 | substance-agnostic dosing + numeric lags + player Dust dose doc (13) |

## Evidence inspected

- 16/16 seat reports landed (`docs/gamedev-team/wave-201/01..16.md`, 2312 lines total); every report carries an executed `file:line` evidence anchor.
- Gate dry run (`--no-unit --no-parity`) surfaced the 7 footer misses and 6 line-count warnings; footers since fixed.
- Unit fleet green at 316 files / 3203 cases / 29904 raw; `tsc` 0; the wave gate reports unit + parity itself before printing PASS.

## Unverified

- The cross-seat doc-parity deletion is cited to commits `2a048de`/`cc20efb`/`c6f037b` but the restore has not been attempted; verify the five files still exist in the parent commit before re-baselining.
- Gameplay P1s are single-seat findings (no second reproduction); treat W2-PSY-*, W2-ECON-201-01, W2-ONB-201-01 as needing a 5-minute reproduction before implementation.

## Confidence

High that the doc-parity baseline deletion is real (three seats cite the commits and the manifest delta). Medium on the balance of the P1 list — the anchors are precise, but each is one seat's reading until reproduced.