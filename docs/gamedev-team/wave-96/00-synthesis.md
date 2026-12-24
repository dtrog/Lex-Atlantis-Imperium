# Team Wave 96 — The Thumb Remembers (lead close-out)

**Verdict: complete — the thumb now remembers, the finisher keeps its own score, and the city hears the verdict.** Four accepted tasks landed on the same tree: the verdict memory (`W2-PSY-91A`), the parity step inside the wave gate (`W2-TEST-95-01`), the finisher beat timeline and twelve new arena voices (`W2-AUDIO-16`), and the Acta Diurna act + belief move from every verdict (`W2-PROP-04`). The P1 the Wave-97 red team found while this wave was running — a Mädchen Unterkind slay writing the execution deed and the remains twice — was fixed inside task-49 and is regression-tested through the real thumb. Unit fleet: **260 tests / 260 pass / 0 fail**; lint and build exit 0; parity green after the single manifest refresh recorded in the Wave-97 implementation report.

## Delivered — implementation (tasks 49–52)

| Report | Owner | Task | Result |
| :--- | :--- | :--- | :--- |
| `01-verdict-memory.md` | verdict-memory | task-49 / W2-PSY-91A | **PASS.** New `src/game/verdictMemory.ts` (`verdictPayout` :167) is the one arithmetic source for all three thumbs: humiliate `16 → 10 → 6 → 4`, slay `14 → 10 → 6 → 4`, spare `−10`; a different thumb resets the streak; the pre-thumb chant pays `+6` obeyed / `−4` ignored. `campaign.arenaVerdictHistory` (last 3, normalized, legacy `[]`) survives reloads. The verdict overlay shows the numeric delta on all three buttons before the click, the chant above the Thumbs, and a receipt for every choice (`spectacle-verdict-receipt`). `withVerdictMemory` (`src/game/spectacleInterventions.ts`) writes history, the deed and one chronicle line once. **RT-97-01 fixed:** a Mädchen slay no longer double-writes the `execution` deed / remains (thumb skips both when `fighter.kind === 'madchen'`, settlement `applyArenaOutcomePost` is the single writer). 11 CASES rows; 5-bout `arena-humiliation.mjs` E2E. |
| `02-test-parity-gate.md` | parity-gate | task-50 / W2-TEST-95-01 | **PASS.** `"test:parity": "node scripts/test-parity.mjs --json"` in package.json; `--json` keeps stdout as one JSON document and sends the summary/detail to stderr; `scripts/gamedev-wave.mjs` now spawns the parity check whenever the checker + manifest exist (`--no-parity` opts out, `--parity` requires it; a red run fails the gate); SKILL + gamedev README document it. Positives and two negatives (removed row → exit 1 naming `asceticEngine.test.ts`; unregistered probe file → `extraFiles=1`); baseline manifest left byte-identical (`579cc920…c89909`). |
| `03-finisher-score.md` | finisher-score | task-51 / W2-AUDIO-16 | **PASS.** `finisherSoundTimeline(style, kind, propId?)` (`src/game/arenaFinisher.ts:331`) derives every beat from `s = round(finisherImpactDelay(style) × 1000)`: fatality gasp 0 → riser s−360 → contact s/s+18/s+36 → apex s+40 .95 → hush s+240 .5 → fall s+460 .95 → clatter s+480 .7 (not beast) → sting s+620 .8; humiliation gasp 0 → riser max(50, s−320) .4 → prop s .8 → laugh s+60 .85 → razz s+220 .8 → fall s+460 .45. `humiliationPropSound` maps the six props. `arenaAudio.ts` catalogue **37 → 49** (12 new cues) with `playArenaCue(cue, { volume?, delayMs? })` on the audio clock, priority headroom, music duck, `recentCues` last 16. `CombatArena3D.tsx` schedules the timeline, exposes `data-arena-audio-beats` (`riser,contact,apex,hush,fall,clatter` + `,sting` / `riser,prop,laugh,razz,fall`), and keeps the terminal fanfare for the spare only. E2E: fatality beats at strike 914 + spy 410 oscillators / 4 under `playArenaHorn` / ONE caller site; humiliation beats on "The Diaper of Shame", spy 398 / 4 / ONE. Docs: cue table in `docs/civic-art-direction.md`, the beat bullet in `docs/arena-breeding-gambling.md:75–76`. |
| `04-verdict-propaganda.md` | verdict-propaganda | task-52 / W2-PROP-04 | **PASS.** New `verdictActa(verdict, { fighter, victim, propLabel?, others? })` (`src/game/actaDiurna.ts:170`) — distinct ≤140-char headline per verdict, always naming the victim, `null` on unknown/absent. `VERDICT_BELIEF_DELTAS` (`src/game/propagandaEngine.ts:34`): slay `fear +2`, spare `trust +2`, humiliate `resentment +2`, clamped −100..100, legacy `undefined` → zero. `settleVerdictPropaganda` (`src/game/strategyEngine.ts:3794`, tail of `applyArenaOutcomePost` :3776) applies the belief **once at settlement** and posts an act only when the verdict action did not — net exactly ONE chronicle entry per verdict, its headline now authored via `verdictActa` in `withVerdictMemory` (`spectacleInterventions.ts:917`). New `src/game/arenaPropaganda.test.ts` 6 CASES rows through real public entries; `tests/e2e/acta-diurna.mjs:552–629` seeded-verdict assertion (newest act prints verbatim, body not leaked). One sentence in `docs/arena-breeding-gambling.md:274` and one in `docs/zersetzung-and-propaganda.md:103`. |

## Lead integration verification (fresh, after all four reports)

- `npm run lint` — exit 0.
- `npm test` — **260 tests / 260 pass / 0 fail / 0 cancelled / 0 skipped**, `duration_ms` 13,804.4 (05:23 lead run).
- `npm run build` — exit 0 (1.29 s; pre-existing >500 kB chunk-size warning only).
- `git diff --check` — clean.
- Parity and `wave:check --wave 96 --implementation --require-synthesis` — PASS after the engineer's single manifest refresh (Wave-97 implementation report); the refresh adds the three new test files (`verdictMemory.test.ts`, `arenaPropaganda.test.ts`, `voiceProse.test.ts`) and refreshes the rows this wave changed.
- Owner-run E2E: `arena-humiliation.mjs` 5 bouts ok:true 5 screenshots (verdict-memory and finisher-score runs); `arena-fatality.mjs` exit 0 with the exact fatality beats; `acta-diurna.mjs` exit 0, ok:true, pickables 45, venueOverlaps 0. The lead did not re-run these three scripts.

## What the wave closes

- **W2-PSY-91A** — the mob's memory: repeat verdicts sate, the chant is read before the thumb, the receipt shows the arithmetic, the deed/chronicle fires once.
- **W2-TEST-95-01** — the standing gate now runs assertion parity, so the 258-file baseline can no longer drift silently.
- **W2-AUDIO-16** — the finisher wind-up to the verdict is scored on the shared contact clock (was a 0-delay cue stack), with prop voice and held fanfare.
- **W2-PROP-04** — every arena verdict becomes one Acta Diurna act and a small belief move.
- **RT-97-01 (P1, found mid-wave by the Wave-97 red team)** — Mädchen slay no longer double-writes the execution deed / remains.

## Accepted / remaining queue (next wave)

- Wave 97 (team `lex-atlantis-wave-97`, approved 04:46): W2-PSY-97A (mercy-chant trap: spare satiety `+8` when the chant asks for spare), W2-VOICE-97-01 (one verdict one voice: FATALITY → MORS, receipt copy, no narrator lead, FIRST_BLOOD verdict lines), W2-MACH-97-01 (the patron's thumb: condition `'verdict'` + `requiredVerdict`, `PATRON_DEFIANCE_FAVOR = 4`), then verify + review.
- Deferred with reasons (wave-97/00-synthesis.md): HIST-97-01/02, RT-97-02 ladder bypass, RT-97-03 stagger, RT-97-04 chant precedence, RT-97-05 history sanitizer test, PSY-97-02/03, MACH-97-02, VOICE-97-02, DW-07.
- From wave-95: W2-ANIM-MOTION-PROOF-02, W2-VERDICT-POSTER-LIVE-01, W2-ARENA-CONTACT-PROBE-01.

## Open / caveats

- **Unverified by the lead:** the three E2E scripts (owner-run only); audible/perceptual output (fake AudioContext + oscillator spy, not a live listening test); spare and defeat terminal behaviour is regex-level only (no E2E for the spare horn); voice budgets are arithmetic, not a measured maximal-load; the newly written E2E beats assertions depend on the audio-clock spy.
- **No new save field** beyond `arenaVerdictHistory` (normalized, legacy `[]`); `propagandaBelief` legacy `undefined` is zero-safe.
- A verdict written straight into `arenaVerdictHistory` bypassing `withVerdictMemory` still gets an act at settle but with the two-field wording (no prop label).
- The wave's code was committed by a peer session as `501e822` at 05:22 (the `03-finisher-score.md` report was untracked at that moment and is included here).

## Confidence

**High** on the deterministic checks (lint/build 0, 260/260 unit tests, parity after the refresh) and on the four seat reports as written. **Medium** on the E2E evidence (owner-run, headless Chrome; one earlier fatality run failed on the seat's over-strict oscillator assertion and was corrected). **Unverified** items are named above rather than claimed.
