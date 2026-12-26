# Wave 201 — Gameplay + Onboarding Review

## Verdict

The first ten minutes work.
A fresh campaign lands in the 3D city (`world3d`, not the Polity panel), is steered by the guided CTA
through the Trial of Spirit — the four Examinator-III pillar inquiries answered in the
`VettingSpeechOverlay` speech balloon at the Gate of Initiation, then the Regula Octava 3D duel, then a
civic-role reveal and a duty post — and that entire arc is wired and unit-tested: 5/5
`worldFirstOnboarding`, 9/9 `vettingSpeechOverlayUi`, 4/4 `arenaTrial`, 10/10 `progressionGuide`,
6/6 `newPlayerPath`, and `npm run lint` is clean.
My Wave-98 P1 (the arena verdict never surfacing on non-trial shows) is fixed in-tree.
The remaining defects are three P2s: two onboarding-guidance gaps around the optional *Trial of the
Thumb* (it is the lead guided CTA with no skip affordance despite its own copy promising one, and it is
absent from the in-game manual), plus a Trial-of-Spirit pillar-count drift against the original
theory-codex (§9999.9999 names three pillars; the game ships four).
**Grade: B (conditional pass)** — the core loop ships; the optional pre-inquiry arena show needs a skip
button and a manual entry before I would call the onboarding guidance airtight.

## Evidence inspected

**Repository state.**
- `git rev-parse HEAD` → `cc20efbd1c6ce099fc733cfe998f9a7d87680e32`.
- `git log --oneline -5` → Wave 200 `c6f037b`, close `2ba3952`, arena doctrine `f67247b`,
  parity pruning `2a048de`, doctrine restore `cc20efb`. Worktree dirty with uncommitted Wave-201
  scaffolding; no `wave-201/` directory yet — this report is its first file.

**Files read.**
- `src/App.tsx` (screen router) — startNewCampaign sets theater `world3d`; `getGuidedNextStep` drives
  the guided CTA banner.
- `src/game/progressionGuide.ts` (1152 lines) — `deriveProgressionStage`, `getAllowedTheatersForStage`,
  and the vetting branch of `getGuidedNextStep`.
- `src/game/newPlayerPath.ts` (381 lines) — 5-step arc, step 1 = Trial of Spirit via `world3d`.
- `src/game/arenaTrial.ts` — `arenaTrialPending`, `recordArenaTrialVerdict`, `normalizeArenaTrialLedger`.
- `src/game/polityEngine.ts` — inquiry pillars assembled at `:234-238`.
- `src/game/strategyEngine.ts` — trial `'skipped'` settlement at `:3907-3916`.
- `src/components/VettingSpeechOverlay.tsx` (518 lines) — approach hint, question/verdict/duel/seal
  bubbles, `vetting-duel-cta-world`.
- `src/components/CombatArena3D.tsx` — verdict auto-open effect and the thumb-gated return.
- `src/components/ImperiumWorld3DView.tsx` — the Amphitheatrum trial CTA block.
- `doctrine/gameplay-complete-guide.md` (153 lines) — §II stage table and Trial of Spirit paragraph.
- `docs/gamedev-team/wave-98/00-synthesis.md` (playbook) and `wave-98/02-gameplay-and-onboarding.md`
  (my prior seat report).

**Commands executed (read-only).**
- `npm run lint` → exit 0 (`tsc --noEmit` clean).
- `./node_modules/.bin/tsx --test src/game/worldFirstOnboarding.test.ts src/game/progressionGuide.test.ts
  src/game/newPlayerPath.test.ts src/game/arenaTrial.test.ts src/game/vettingSpeechOverlayUi.test.ts`
  → 5 files, 0 failures.

**First-ten-minutes flow trace (as wired, not as narrated).**

| Step | Surface | Trigger / CTA |
| :--- | :--- | :--- |
| 1 · New campaign | `world3d` | `startNewCampaign` → theater `world3d` (worldFirstOnboarding case 1) |
| 2 · Optional: Trial of the Thumb | `combat` | `getGuidedNextStep` while `arenaTrialPending` (`progressionGuide.ts:693`) |
| 3 · Trial of Spirit — 4 inquiries | `world3d` speech | `VettingSpeechOverlay` `nearAgent`; pillars at `polityEngine.ts:234-238` |
| 4 · Regula Octava duel | `combat` | `allPassed && !duelWon` → `vetting-duel-cta-world` |
| 5 · Seal + civic role | `world3d` | duel won → `civic-role-reveal`; seal citizenship (+120 DA, +1 pt, +2% dom) |
| 6 · First duty | `world3d` civic post | `getGuidedNextStep` → "Walk the Civic Quarter as {role}" → next post |

**Onboarding test cases (worldFirstOnboarding.test.ts).**
1. `startNewCampaign` lands on `world3d`, not the Polity panel.
2. Winning the Regula Octava reveals the civic role and returns the player to the street
   (`civic-role-reveal` testid, duties list).
3. After sealing a duty, the next guided step is the next ready post in 3D (theater `world3d`, title
   `/^Take Post /`).
4. TTS wiring: no `voiceEngine` import in App, the speech overlay, or the world dossier.
5. A spared Trial of the Thumb still seals Civis at 20% Dominance (+120 DA).

**Guided-next-step titles (vetting branch of `getGuidedNextStep`).**
- `arenaTrialPending` → title "Trial of the Thumb", CTA "Enter the Trial of the Thumb", theater `combat`.
- `passed < 4` → title "Answer Examinator-III (n/4)", CTA "Face Examinator-III", theater `world3d`.
- `passed == 4 && !duelWon` → title "Enter the Regula Octava 3D Duel", theater `world3d`.
- `duelWon` → title "Seal Citizenship Record".

**Parity-suite deletion (context for ONB-201-02).** Commit `2a048de` removed the doc-parity suites:
`src/game/arenaDocParity.test.ts` (1117 lines), `docParityArena.test.ts` (4665), `docParityCivic.test.ts`
(3307), `docParityWorld.test.ts` (1779) and `docParityRegistry.ts` (2892) — about 14,300 lines of
enforcement gone. `cc20efb` restored the doctrine files and refreshed `scripts/test-parity-manifest.json`
(unit count now 316, down from 320), but no parity assertion now guards the onboarding arc.

**Theory-codex (original doctrine) read.**
- `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` (349 lines) — the Prime Directive / Charter /
  Imperial Advisory Council / Praetorian Guard / Imperial Succession source theory.
- `doctrine/theory-codex/doctrine-prompt.md` (69,868 bytes) — the full Lex Atlantis codex, Codex Morum,
  Atlantis Monetary System, Scholium Culturae, and the Markus Vellus voice. Note: the lead named this
  file `.txt`, but it is committed as `.md`.
- `doctrine/theory-codex/doctrine-prompt.md:1026` — canonical §9999.9999: the Trial of Spirit "shall include
  Ethical Confrontation, Doctrinal Understanding, and a Loyalty Inquiry" (three pillars named, no
  "Moral Character").
- `doctrine/theory-codex/doctrine-prompt.md:1013` — §15.4: after Nexus Completionis a target becomes
  "Civis Non Initiatus" and is summoned to the Trial of Spirit; refusal is treason.
- `doctrine/theory-codex/doctrine-prompt.md:1028-1035` — the *Regulae Gladiatorum Sodalitas* eight rules;
  rule 8 ("If this is your first time at Gladiatorum Sodalitas, you have to fight") is the source of the
  in-game duel name "Regula Octava" (the Eighth Rule).
- `server.ts:983-985` — `/api/docs` walks only the top-level `doctrine/*.md` via a non-recursive
  `fs.readdirSync(docsDir).filter(endsWith('.md'))`, so the `doctrine/theory-codex/` subdirectory is not
  served in the in-game Codex.

**Anchors cited in findings.**
- `src/game/polityEngine.ts:234-238` — `resolveVettingInquiries` assembles exactly `Ethical Confrontation`,
  `Doctrinal Understanding`, `Loyalty Inquiry`, `Moral Character`; matches `doctrine/gameplay-complete-guide.md:43`
  verbatim, so the manual's pillar list is not stale.
- `src/components/CombatArena3D.tsx:5994-6004` — auto-open verdict `useEffect` (comment `W2-ONB-99-01`) fires for
  every arena show at victory/defeat, guarded by `trialVerdictAutoOpenedRef`; no longer gated on `isArenaTrial`.
- `src/components/CombatArena3D.tsx:5509-5518` — `verdictThumbDue` holds both exits until a thumb is given;
  applied at `:6547` (gold-header Return) and `:8395` (outcome button).
- `src/components/ImperiumWorld3DView.tsx:10395-10403` — the world3d prompt renders only
  `Enter the Trial of the Thumb` and `Enter the Real-Time Show`; no skip/dismiss affordance.
- `src/game/strategyEngine.ts:3907-3916` — the `'skipped'` ledger is recorded only when an `arena_trial` combat
  resolves by defeat/abandon, never from a pre-entry skip action.

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| ONB-201-01 | P2 | `progressionGuide.ts:693` returns the Trial-of-the-Thumb step while `arenaTrialPending` (`arenaTrial.ts:17-18`) is true; its copy at `progressionGuide.ts:704-707` promises "Skip it and no coin is lost", yet `ImperiumWorld3DView.tsx:10395-10403` offers no skip and `strategyEngine.ts:3907-3916` only writes `'skipped'` on defeat/abandon. | A new player who follows the top guided CTA is funnelled into an optional full-length real-time arena show before the actual Trial of Spirit, with no way to dismiss the prompt except finishing the show or advancing a whole cycle. Repro: new campaign → guided banner reads "Enter the Trial of the Thumb" → no visible skip. | Add a skip/dismiss button at the offer (world3d prompt and the guided banner) that calls `recordArenaTrialVerdict(campaign, 'skipped')`; keep the "skip = no coin lost" promise true. |
| ONB-201-02 | P2 | `doctrine/gameplay-complete-guide.md:37` lists Stage 1 as "campaign start — the four inquiries + **Regula Octava**" with no Trial of the Thumb row, while `arenaTrialPending` (`arenaTrial.ts:17-18`) injects that show ahead of the inquiries at `progressionGuide.ts:693`. Enabled by `2a048de`, which deleted the doc-parity suites (`arenaDocParity.test.ts`, `docParityRegistry.ts`, etc.) that used to catch this drift. | The in-game Codex (served from `doctrine/` via `server.ts:980`) never explains the show the guided CTA leads with, so its nonlethal rules, once-per-campaign nature and skippability are invisible to the player. Repro: open Codex → Documentation → Complete Campaign Manual §II and compare with the guided CTA. | Add a Stage-1 bullet to `doctrine/gameplay-complete-guide.md` §II describing the optional, once-per-campaign, nonlethal Trial of the Thumb (spare/humiliate; skip costs nothing) and, with the Documentation seat, restore a minimal onboarding doc-parity assertion. |
| ONB-201-03 | P2 | `doctrine/theory-codex/doctrine-prompt.md:1026` (canonical §9999.9999) names three Trial-of-Spirit pillars — "Ethical Confrontation, Doctrinal Understanding, and a Loyalty Inquiry" — while the game ships four: `polityEngine.ts:234-238` and `doctrine/gameplay-complete-guide.md:43` both add "Moral Character". The theory-codex is also not served in-game (`server.ts:983-985` reads only top-level `doctrine/*.md`). | Verisimilitude drift: the manual's pillar list cannot be traced to the canonical law it cites, and the source codex is unreachable in the Codex. "Shall include" is non-exhaustive, so this is not a rule break. Repro: compare Codex → Complete Campaign Manual §II (four pillars) against the theory-codex §9999.9999 (three). | Reconcile: either add "Moral Character" to §9999.9999, or drop it from the engine+manual, and (with the Documentation seat) decide whether `doctrine/theory-codex/` should be surfaced in `/api/docs`. |

**Already strong.** The core vetting→civic loop is genuine: a fresh save lands on `world3d` not the Polity
panel, winning the Regula Octava reveals a civic role and returns the player to the street, sealing a duty
points the next guided step at the next ready post, and the spared-trial path still seals Civis at ≥20%
Dominance (all asserted in `worldFirstOnboarding.test.ts`).
The four pillar names are consistent between engine (`polityEngine.ts:234-238`) and manual
(`doctrine/gameplay-complete-guide.md:43`).
My Wave-98 P1 `ONB-98-07` is fixed: the verdict sheet now auto-opens for every arena show
(`CombatArena3D.tsx:5994-6004`) and both exits stay closed until a thumb is given (`verdictThumbDue` at
`CombatArena3D.tsx:5509-5518`, wired at `:6547` and `:8395`).

## Wave-2 task

**W2-ONB-201-01 — Make the Trial of the Thumb skippable and documented.**

- **Goal:** A new player can dismiss the optional pre-inquiry arena trial from the offer point (no full
  cycle or show required), and the in-game manual explains the trial it is being steered toward.
- **Files:** `src/components/ImperiumWorld3DView.tsx` (add a skip affordance next to
  `world3d-launch-arena-trial`, wired to a new `onSkipArenaTrial` prop); the owner component that passes
  `onLaunchArenaTrial` (add `recordArenaTrialVerdict(campaign, 'skipped')`); `src/game/progressionGuide.ts`
  (keep the skip wording accurate, and ensure the guided CTA advances to "Face Examinator-III" once skipped);
  `doctrine/gameplay-complete-guide.md` §II (Stage-1 bullet for the trial); colocated unit tests.
- **Acceptance:** (1) A `world3d-skip-arena-trial` button renders while `arenaTrialPending(campaign)` is true
  and, when clicked, sets `vetting.arenaTrial = { completed: true, verdict: 'skipped' }` and immediately
  advances the guided CTA to "Answer Examinator-III (0/4)" with theater `world3d`.
  (2) `arenaTrial.test.ts` gains a case asserting skip-from-offer flips `arenaTrialPending` to false and
  `canLaunchCombatMission(campaign, 'arena_trial')` is denied with /already faced/.
  (3) The manual §II names the Trial of the Thumb (nonlethal, once-per-campaign, spare/humiliate,
  skip = no coin) and the sentence stays true.
  (4) `npm run lint` and `npm test` pass.
- **Out of scope:** No change to the Regula Octava duel, the four inquiries, civic-role resolution, or the
  auto-open verdict fix; no restore of the deleted parity suites in this seat's task (coordinate with the
  Documentation seat); no new world maps or combat content.

## Confidence

**Medium.** Engine and component wiring for the ten-minute arc is verified by passing unit tests and direct
source reads, and lint is clean, so I am confident in the findings above. Confidence is capped at medium
because I did not run a live browser/E2E click-through, so the spatial, visual and timing behaviour of the
3D walk-up is inferred, not observed.

**Unverified:**
- Live browser click-through of the full first ten minutes (title → customize → world3d walk-up → `nearAgent`
  proximity flip → speech overlay → duel → seal → role panel); relied on `worldFirstOnboarding.test.ts`
  plus static reads.
- The in-world proximity trigger (`nearAgent`) that switches `VettingSpeechOverlay.tsx` from the approach
  hint to the question balloon — not exercised in a running app.
- WebGL load time and software-renderer fallback of the `world3d` hero on a real GPU-less/software-GL device.
- Whether the parallel `Enter the Real-Time Show` (`gladiator_games`) button during vetting
  (`actionGating.ts:178` allows it) confuses a first-time player; noted, not browser-verified.

Read-only review; no app/tests/git changes — only file written is this report.
