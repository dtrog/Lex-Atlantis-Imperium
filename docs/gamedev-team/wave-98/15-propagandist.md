# Wave 98 — Propagandist Review

*Seat 15 — Propagandist (Acta Diurna, belief, aerarium-language, Monument). Read-only consolidated review for Wave 98. **Snapshot:** HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0` · 63 dirty working-tree entries · read 2026-12-24 05:42–05:57 UTC (06:42–06:57 Europe/Brussels). Probes live only in `/tmp/w98prop/`; `docs/gamedev-team/wave-98/` held 13 seat files (`01`–`13`) when this seat started — `14`–`16` landed while it worked. Question: does the verdict and the craft change what the city believes — and can the player see it?*

## Verdict

**PARTIAL (grade C) — W2-PROP-04 landed the paperwork, not the whole belief lever.** On a sanctioned card (`gladiator_games`, with or without `spectator`) the thumb now writes one true Acta headline and moves `propagandaBelief` exactly once at settlement. But the **Trial of the Thumb** — `arena_trial`, the first and most-given verdict of every campaign — writes the headline, records its ledger, and **never moves belief at all**; and wherever the public mood is loud, or the cycle is a multiple of four, the move happens with **no change to any line the player can read**. No counter-propaganda, credibility term or decay exists (Wave-91 P-08 is still open); the register remains a one-way ratchet the player alone turns, at 60 DA per pull.

**Holds (re-probed through the public entry this seat):**

- `verdictActa` (`actaDiurna.ts:170–198`) yields three distinct ≤140-char headlines that name the victim and clip a long name with `…`; unknown/absent verdict → `null`.
- Sanctioned `child_ludus` card, fresh campaign: thumb → settle gives belief `{trust:0,fear:2,resentment:0}` (slay), `{trust:2,fear:0,resentment:0}` (spare), `{trust:0,fear:0,resentment:2}` (humiliate); chronicle stays at 4 entries (thumb posts one, settlement re-posts none); `actaDiurnaBoard(...).lines[2]` prints the verdictActa wording.
- Legacy save (no `propagandaBelief`, unknown verdict) stays byte-identical; clamping −100..100 is real (`arenaPropaganda.test.ts` 6 cases pass in 0.41 s).

**Fails (re-probed; findings below):**

- `arena_trial` spare/humiliate: headline posted, ledger `{completed:true, verdict:'spared'|'humiliated'}`, `propagandaBelief` still `undefined` after full settlement (P-98-01).
- In the trust-100 state White propaganda creates (and on every cycle divisible by 4), all three verdicts move the register but `cityMoodLine` is the **same sentence** before and after; the verdict receipt names crowd/chant and never belief (P-98-02).
- 34 White casts in one cycle take belief trust 0→100 for 2,040 DA; a 35th is still charged while its receipt claims "trust +3" that the clamp swallowed (P-98-03).

**Answer in four beats.**

- **Belief: real, single-writer, blind at the first thumb.** Two writers only: `spreadPropaganda`'s domestic branch (`propagandaEngine.ts:332–343`) and `settleVerdictPropaganda` (`strategyEngine.ts:3794–3844`). `settleVerdictPropaganda` is called only from `applyArenaOutcomePost`, which returns early for `arena_trial`; `applyCombatOutcomeBase`'s `arena_trial` branch (`:3899–3903`) keeps only the ledger.
- **Acta Diurna: the verdict now speaks.** The board's newest-act line is the verdictActa headline for all three thumbs; the trial hears the same line.
- **Legibility: the number hides exactly when it matters.** `cityMoodLine` (`cityChronicle.ts:41–46`) returns `publicMoodLine` verbatim whenever the top register is ≥ 60 or `cycle % 4 === 0` (`npcSentiment.ts:99–113`); only quieter turns show `trust N · fear N · resentment N`. No `.tsx` file reads `propagandaBelief`; the receipt is crowd-only (`CombatArena3D.tsx:7667–7720`).
- **Counter-propaganda: still absent.** Foreign/rival broadcasts never touch belief; nothing decays it; the only negative deltas come from the player's own dark crafts.

**What a pass would need (measured against the probes, not promised):**

- One trial path through `applyArenaOutcomePost` that lands the delta without a second Acta act or a second ledger row (P-98-01).
- A verdict line on the receipt or in the act that survives the loud-mood and cycle-4 gates (P-98-02).
- A price or cap under which 34 same-cycle broadcasts cannot happen without a counter-force (P-98-03) — carried as W2-PROP-98B, not this wave's scope.
- A single-act dedupe that does not depend on the verdict act sitting at `polityChronicle[0]` (P-98-04).

## Evidence inspected

**Snapshot / commands**

| Command | Result |
| :-- | :-- |
| `date -u +%Y-%m-%dT%H:%M:%SZ` | 2026-12-24T05:45:41Z |
| `git rev-parse HEAD` | e14e93d985c545f7b36413e2498ce67b5a6373d0 |
| `git status --short \| wc -l` | 63 dirty entries (parallel seats' edits; untouched) |
| `ls docs/gamedev-team/wave-98/` | 01…13 present, 15 absent at first read |
| `./node_modules/.bin/tsx --test src/game/arenaPropaganda.test.ts` | exit 0 · 1 file · 6 cases pass · 0 fail |
| `./node_modules/.bin/tsx /tmp/w98prop/probe1.ts` | trial verdict probe (P-98-01) |
| `./node_modules/.bin/tsx /tmp/w98prop/probe2.ts` | sanctioned-card mood/board probe (P-98-02) |
| `./node_modules/.bin/tsx /tmp/w98prop/probe3.ts` | interleaving probe (P-98-04), resentment scan (P-98-06) |
| `./node_modules/.bin/tsx /tmp/w98prop/probe4.ts` | 34-White cast probe, loud-mood probe (P-98-02/03) |
| `./node_modules/.bin/tsx /tmp/w98prop/probe5.ts` | trial verdict → `arenaVerdictHistory` probe (P-98-05) |

**Files read (lines are the ones cited, not a full inventory)**

- `src/game/strategyEngine.ts:3607–3848, 3893–4014` — `applyArenaOutcomePost` gate, `settleVerdictPropaganda`, `applyCombatOutcomeBase` trial branch.
- `src/game/spectacleInterventions.ts:900–1141` — `withVerdictMemory`, `spectacleVerdict` all three branches and trial gating.
- `src/game/propagandaEngine.ts:24–70, 140–345` — `VERDICT_BELIEF_DELTAS`, `verdictBeliefDelta`, `addPropagandaBelief`, domestic effects, `spreadPropaganda` gate.
- `src/game/actaDiurna.ts:126–198, 270–375` — `verdictActa`, board lines, inscription.
- `src/game/cityChronicle.ts:41–56`; `src/game/npcSentiment.ts:24–120` — mood line gate and register arithmetic.
- `src/game/verdictMemory.ts:20–45, 160–200`; `src/game/arenaTrial.ts:4–48` — satiety ladder, trial ledger.
- `src/game/arenaPropaganda.test.ts` (whole file, 316 lines); `src/game/arenaShow.ts:740–830` (start); `src/game/combatEngine.ts:3312, 3391` (outcome fields).
- `src/App.tsx:1220–1300, 1430–1520, 1880–1960, 2160–2215, 4318–4350`; `src/components/CombatArena3D.tsx:7660–7730`; `src/components/WarTableView.tsx:1298–1323`.
- `docs/arena-breeding-gambling.md:274`; `docs/zersetzung-and-propaganda.md:100–104`; `docs/doctrine-feedback-wave-two.md:66–74`; `docs/gamedev-team/wave-97/08-lead-closeout.md`; `docs/gamedev-team/wave-91/15-propagandist.md:22, 68, 129–140`; `docs/gamedev-team/wave-96/04-verdict-propaganda.md:5–52`; `docs/gamedev-team/LEARNINGS.md` tail.

**Signal routing — what changes at the thumb and at settlement (source reads + probes B/C)**

| Signal | Written by | Moves at the thumb | Moves at settlement | Visible in UI? |
| :-- | :-- | :-- | :-- | :-- |
| `propagandaBelief.{trust,fear,resentment}` | `settleVerdictPropaganda` (`strategyEngine.ts:3794–3844`) for `gladiator_games` only; `spreadPropaganda` domestic branch (`propagandaEngine.ts:332–343`) | never | +2 on the mapped axis, clamped −100..100 | **no** — `grep propagandaBelief src --include=*.tsx` → 0 matches |
| `publicMood` → `cityMoodLine(campaign)` | `computePublicMood` (`npcSentiment.ts`), `publicMoodLine` `:99–113` | can already move from the thumb itself (probe B: spare trust 35→36 before settlement) | follows the new trust | yes — `ImperiumWorld3DView.tsx:9462`, `CodexView.tsx:1095`; numeric tally only when top mood < 60 and cycle % 4 ≠ 0 |
| Acta act (`polityChronicle[0]`) | `verdictActa` → `withVerdictMemory` (`spectacleInterventions.ts:914–918`) | **posted here** | re-posted only when the thumb's act is not at the head | yes — `actaDiurnaBoard(campaign).chronicleLine` on the 3D notice board `world3d-acta-diurna` (`ImperiumWorld3DView.tsx:9639–9655`); `lines[2]` in the probe |
| victory receipt (`.arena-verdict-receipt`) | `CombatArena3D.tsx:7667–7720` | — | crowd register + chant line only | yes; **contains no belief field or line** |
| `arenaTrial` ledger `{completed, verdict, cycle}` | `arenaTrial.ts` (trial branch of `applyArenaOutcomePost`) | — | written | yes, trial panel |
| `arenaVerdictHistory` | `withVerdictMemory` always appends (`spectacleInterventions.ts:943–948`) | appended | unchanged | indirect — feeds satiety (`verdictMemory.ts:177–189`) |
| `polityChronicle` length | `withVerdictMemory` | 3 → 4 | 4 → 4 (dedupe holds while the thumb act is adjacent) | — |
| `stateControl` / `dominance` | `spreadPropaganda` domestic only | — | — | tech panel; verdicts never touch them |

**Call chain every probe drove (public entry; only a synthetic heir for `gladiator_games`, no internal locks broken)**

```ts
// /tmp/w98prop/probe1.ts — arena_trial chain (P-98-01), arguments elided
c0    = createInitialCampaign()
enc   = createCombatEncounter(c0.nations[0], 'arena_trial', c0)
show  = startArenaShow(...)                  // missionType 'arena_trial', spectator false
show  = {...show, phase: 'victory'}          // the phase the show's own end sets
thumb = spectacleVerdict(show, 'spare')      // thumb: posts the Acta headline, ledger not yet
outcome = buildCombatOutcome(...)            // verdict 'spare', missionType 'arena_trial'
next  = applyCombatOutcome(thumb, outcome)   // ledger written; next.propagandaBelief === undefined

// probe2/probe4 — the sanctioned card is the same chain with:
// missionType 'gladiator_games', spectator:true, spectatorBout:{category:'child_ludus', fighter: heir}
```

**Probe results the findings rest on**

| Probe | What it ran | Result |
| :-- | :-- | :-- |
| A1 trial spare | `createInitialCampaign` → `createCombatEncounter(nation,'arena_trial',c)` → `startArenaShow` → phase `victory` → `spectacleVerdict(...,'spare')` → `buildCombatOutcome` → `applyCombatOutcome` | thumb ok; top headline `The sands spare Murmillo Arena Champion — the thumbs turn up`; after settle `propagandaBelief === undefined`, ledger `{completed:true,verdict:'spared',cycle:1}`, chronicle 4→4; mood 35/24/42 → 36/24/42 (the thumb's own shift — belief is still `undefined`) |
| A2 trial humiliate | same, `'humiliate'` | top `The sands mock Murmillo Arena Champion as Cap and Bells (+2 more) — the crowd howls`; belief still `undefined`; ledger `humiliated`; mood 35/24/42 → 35/25/42 |
| B1–B3 sanctioned | `gladiator_games` + `{spectator:true, spectatorBout:{category:'child_ludus', fighter:heir}}`, same end-to-end path | belief `{0,2,0}` / `{2,0,0}` / `{0,0,2}`; chronicle 4→4; board line prints the verdictActa headline; mood after 32/27/43, 37/24/42, 33/25/44 |
| C loud state | 34 White casts at `atlantis`, then the three verdicts in the same state | belief trust 100 (mood 100/48/2, dominant trust); **all three** leave `cityMoodLine` byte-identical (`The markets are loud with affection for the throne — a rare, fragile loyalty.`) though mood moves (slay fear 48→51, humiliate resentment 2→4) |
| D cycle 4 | quiet fresh state with `cycle:4`, slay | mood 35/24/42 → 32/27/43, yet mood line identical (`The mood curdles…`); numbers hidden by `cycle % 4 === 0` |
| E spare coupling | sanction spare over `stateControl` 0..100 | resentment differs from the zero-belief counterfactual in **41 / 101** values (e.g. control 0: 41→40) |
| F interleave | insert one unrelated `polityChronicle` entry between thumb and settle | two verdict acts: `arena_verdict_settled_1_5_slay` + `arena_verdict_1_3_slay`; belief still +2 once |
| G white spam | `spreadPropaganda(c,'atlantis','atlantis','white_propaganda')` ×60 in one cycle | belief trust 100 at cast **34**; by cast 60 control 100, dominance 100, mood 100/56/0; 60 DA each; extra cast accepted, charged, and still says `trust +3, resentment -1` |
| H black spam | black ×30 | belief `{trust:-100,fear:100,resentment:30}`, mood 0/100/88, tyranny 100, shadow 160; no counter-force |
| I trial → ladder | trial humiliate, then `verdictPayout('humiliate', …)` | history `[{cycle:1,choice:'humiliate',victimName:'Murmillo Arena Champion'}]`; first real bout satiety **10**, not 16 |

**Adjacent observations (not scored separately)**

- **White is a three-lever ratchet, not only belief.** Probe G: 60 White casts also drove `stateControl` 10→100, `dominance` 18→100 and the mood to 100/56/0 for 3,600 DA (of a probe's 100,000). Black ×30 gave belief `{trust:−100,fear:100,resentment:30}`, mood 0/100/88, tyranny 100, shadow 160. No rival, law or decay reverses either.
- **The docs promise more than the engine delivers for the trial.** `docs/arena-breeding-gambling.md:274` and `docs/zersetzung-and-propaganda.md:103` state the verdict rule with no `arena_trial` exception, while `docs/doctrine-feedback-wave-two.md:66–74` describes the trial as nonlethal, slay-disabled and skippable and never mentions belief. A careful reader would conclude the trial moves the register.
- **The wave-96 report (`docs/gamedev-team/wave-96/04-verdict-propaganda.md`) records PASS** and mentions neither the trial exclusion nor the loud-mood legibility gate; the focused test has no trial case to catch either.
- **Show-clock effects** (the 4 s show clock racing a real player's click on the thumb, and reload between thumb and conclude) were not exercised; probes set `phase:'victory'` directly on the returned show state.

## Findings

| ID | Sev | Evidence | Impact / reproduction | Recommended fix |
| :-- | :-- | :-- | :-- | :-- |
| P-98-01 | **High** | `strategyEngine.ts:3607–3609` (`isArena` excludes `arena_trial`); `:3899–3903` (trial early return); `:3776` (only call site of `settleVerdictPropaganda`). Docs state the rule without exception: `docs/zersetzung-and-propaganda.md:103`, `docs/arena-breeding-gambling.md:274`. | **The Trial of the Thumb is belief-inert.** Probe A1/A2: the trial's spare/humiliate thumb posts the Acta headline via `withVerdictMemory`, records the trial ledger, and then `applyArenaOutcomePost` returns the campaign untouched — `propagandaBelief` remains `undefined`. The first verdict every campaign gives (the auto-opened vetting overlay) therefore never feeds trust (spare) or resentment (humiliate), while the Acta board and its docs say a verdict moves the register. `arenaPropaganda.test.ts` has no `arena_trial` case. | In `applyArenaOutcomePost`, before the `isArena` return: `if (outcome.missionType === 'arena_trial') return settleVerdictPropaganda(campaign, outcome);` (the ledger already ran in the base branch; the thumb's dedupe keeps one act). Add trial spare + humiliate cases to `arenaPropaganda.test.ts`; amend the two doc sentences to name the trial once. |
| P-98-02 | **High** | `npcSentiment.ts:99–113` (`intensity < 60 && cycle % 4 !== 0` else prose); `cityChronicle.ts:41–46`; `CombatArena3D.tsx:7667–7720` (receipt has no belief line); grep: **0** `.tsx` reads of `propagandaBelief`. | **The belief move is invisible in the state the propaganda system itself creates.** Probe C: after 34 Whites all three verdicts move the register (+2 mood points confirmed against a zero-belief counterfactual) yet `cityMoodLine` is byte-identical before/after for slay, spare and humiliate. Probe D: at cycle 4 even a quiet state hides a move that changed fear 24→27. Where the tally *is* shown (quiet turn), it mixes in the thumb's own drift (spare: trust 35→36 already at the thumb, before any settlement; 37 only after settle). So "the city believes the verdict" has no readable surface at the moment the player asks. | Add a pure `verdictBeliefLine(verdict)` (e.g. `The city believes: fear +2.`) beside `verdictBeliefDelta` and render it in the victory receipt as `data-testid="spectacle-verdict-belief"` with `data-verdict-belief`; optionally append it to the act body so the board also states the direction. No new state. |
| P-98-03 | **Medium** | `propagandaEngine.ts:273–345` (only the `dinarii < costDinarii` gate at `:284`; no AP / cooldown / per-cycle check); `App.tsx:4330–4336`; `WarTableView.tsx:1319` (`disabled={campaign.dinarii < tech.costDinarii}` only); `domesticPropagandaSummary` `:194–210` prints the nominal vector. | **Domestic craft is an uncapped ratchet and its receipt overstates a clamped gain.** Probe G: 34 White casts in the same cycle (cycle stays 5) take `propagandaBelief.trust` 0→100 and mood trust 35→100 for 2,040 DA; by 60 casts stateControl 100, dominance 100 too. No decay, no rival counter. The 35th cast is accepted, charges 60 DA and still reports `belief: trust +3, resentment -1` although trust is pinned at 100 (only resentment moved). Wave-91 P-08 stands. | Separate task beyond this wave's scope: one domestic broadcast per cycle (or a rising price for the second+ cast in the same cycle), and build the receipt from `before` vs `after` `addPropagandaBelief` so a clamped axis is never advertised as a gain. |
| P-98-04 | Medium | `strategyEngine.ts:3803–3813` — `postedByThumb` requires `polityChronicle[0].id` to start with `arena_verdict_`. | **Single-act dedupe is positional.** Probe F: one unrelated chronicle entry inserted between thumb and settlement makes settlement post a second verdict act (`arena_verdict_1_3_slay` and `arena_verdict_settled_1_5_slay`) with the same headline; belief still applies once. The live App's thumb→conclude window has no chronicle writer today, so this is a latent invariant, not a live duplicate. | Dedupe on content, not position: look for any `arena_verdict_` act at the head of the chronicle that matches this verdict (or record the act's id on the history row / a settlement marker), and cover the interleave in the test. |
| P-98-05 | Low | `spectacleInterventions.ts:943–948` always appends `arenaVerdictHistory`; `verdictMemory.ts:177–189` pays satiety from that history. Trial branch comment `strategyEngine.ts:3894–3898` ("a gesture of citizenship, not a war"). | **The nonlethal trial pre-spends the arena's satiety ladder.** Probe I: after a trial humiliate the history holds `{cycle:1, choice:'humiliate', victimName:'Murmillo Arena Champion'}`, so the first sanctioned bout's humiliate satiety is **10** instead of 16. The same verdict is already the one that never moves belief (P-98-01). Owner is likely seat 03; recorded here because it is a verdict-memory side effect. | Skip `arenaVerdictHistory` (and the deed) for `missionType === 'arena_trial'` via a `withVerdictMemory` flag, keeping the Acta act if P-98-01 lands. |
| P-98-06 | Low | `arenaPropaganda.test.ts:190–212` asserts spare leaves resentment equal to the counterfactual; `npcSentiment.ts:78–90` subtracts `trust*0.2` after belief is folded in. | **The "only +2 on one register" test is fixture-shaped.** Probe E: scanning `stateControl` 0..100 with the test's own fixture, spare's +2 trust also changes rounded resentment in 41/101 states (control 0: 41→40). The feature is fine (registers are allowed to couple); the assertion would fail any refactor that re-pins the fixture and misstates the contract. | Assert the register (`propagandaBelief.trust +2`) and that the mood then follows `computePublicMood`; do not assert untouched sibling registers. |

**Checked, holds, not a finding.** `verdictActa` distinctness/length/victim naming and `null` on unknown (`actaDiurna.ts:170–198`); exactly one chronicle entry for a sanctioned thumb across all three choices (probe B, chronicle 4→4); settlement-only belief for seeded outcomes without a thumb, clamp −100..100 and corrupt-value healing (all in `arenaPropaganda.test.ts`, 6 cases pass); the world's Acta Diurna notice board prints the newest act through `actaDiurnaBoard(campaign)` (`ImperiumWorld3DView.tsx:9639–9655`, `data-testid="world3d-acta-diurna"`), and the mood line is rendered from `cityMoodLine` at `ImperiumWorld3DView.tsx:9462` and `CodexView.tsx:1095`; `arena_trial` still refuses slay (`spectacleInterventions.ts:986–993`); `spreadPropaganda` has exactly one `.tsx` call site (`App.tsx:4331`) and `settleVerdictPropaganda` exactly one caller (`strategyEngine.ts:3776`).

## Wave-2 task

**W2-PROP-98A — The first thumb moves belief, and the verdict says so on its card.**

- **Goal:** Close the two measured holes in W2-PROP-04 so every verdict the game accepts (`arena_trial` spare/humiliate and `gladiator_games` slay/spare/humiliate) writes exactly one Acta act and exactly one belief delta at settlement, and the player can read that delta in the victory receipt (and the act body) without a diagnostic. Make the single-act dedupe position-independent while there.
- **Files:** `src/game/strategyEngine.ts` (`applyArenaOutcomePost` → delegate `arena_trial` to `settleVerdictPropaganda` before the `isArena` return; dedupe at `:3803–3813`); `src/game/propagandaEngine.ts` (new pure `verdictBeliefLine` next to `verdictBeliefDelta` at `:41`); `src/components/CombatArena3D.tsx` (receipt `:7667–7720`: a belief line with `data-testid="spectacle-verdict-belief"` / `data-verdict-belief`); `src/game/arenaPropaganda.test.ts`; `scripts/test-parity-manifest.json` (changed test row + baseline only); `docs/arena-breeding-gambling.md:274` and `docs/zersetzung-and-propaganda.md:103`. No other production file.
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/arenaPropaganda.test.ts` exits 0 with added cases: (a) the real `arena_trial` flow — `createCombatEncounter(nation,'arena_trial',c)` → `startArenaShow` → `phase:'victory'` → `spectacleVerdict('spare'|'humiliate')` → `buildCombatOutcome` → `applyCombatOutcome` — ends with `propagandaBelief` `{trust:2,fear:0,resentment:0}` / `{trust:0,fear:0,resentment:2}`, the trial ledger intact, exactly one `arena_verdict_` chronicle entry, and slay still refused; (b) the thumb itself still leaves `propagandaBelief` byte-identical; (c) one unrelated chronicle entry inserted between thumb and settlement yields exactly one verdict act; (d) `verdictBeliefLine('slay'|'spare'|'humiliate')` returns a non-empty ≤80-char line naming fear +2 / trust +2 / resentment +2 respectively, and unknown → `null`.
  2. `npm run lint` exits 0; `npm test` green; `npm run --silent test:parity` prints `PARITY OK` after refreshing only the changed test's manifest row and baseline (add assertions, do not rename cases).
  3. No new save field (`saveSystem` normalization untouched); outcomes with no verdict or an unknown verdict still leave chronicle and belief byte-identical (the existing legacy/no-verdict cases stay unchanged).
- **Out of scope:** the per-cycle domestic broadcast cap and clamp-aware broadcast receipt (P-98-03); counter-propaganda, credibility or decay; foreign/rival belief deltas; excluding the trial from `arenaVerdictHistory` (P-98-05 — seat 03's call); any technique, price, Zersetzung, verdict payout/satiety, or receipt copy beyond the new belief line.
- **Runner-up:** **W2-PROP-98B — a capped, honest broadcast.** One domestic broadcast per cycle, or a rising price for the second+ cast, enforced inside `spreadPropaganda`; and `domesticPropagandaSummary` computed from before/after belief so a clamped axis is never printed as a gain. Acceptance: `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts` with the 34-cast probe capped and one case where a saturated axis is omitted from the receipt.

## Confidence

**High** on P-98-01 and P-98-02: both reproduced end-to-end from the real public entry (`createInitialCampaign` → `createCombatEncounter` → `startArenaShow` → `spectacleVerdict` → `buildCombatOutcome` → `applyCombatOutcome`), with the sibling `gladiator_games` path proving the delta does land there for all three choices. **High** on P-98-03 (34-cast probe) and P-98-04 (interleave probe). **Medium** on P-98-05: the behaviour is measured, but which seat owns verdict memory is a team call. **Medium-high** on P-98-06 (101-value state scan).

**Unverified**

- No browser, E2E or live DOM: receipt text rendering, wrapping, contrast or screen-reader order were not observed; claims about `CombatArena3D.tsx` are source reads only.
- Full `npm test` (261 cases), `npm run lint`, `npm run build`, `npm run test:parity` and `wave:check` were not re-run here — only the focused `arenaPropaganda.test.ts` (6 cases pass). The 261-test count is wave-97's close-out figure, not this seat's run.
- Reload/save between thumb and conclude (does the trial/card settle after a reload?) was not exercised; only pure-state interleaving.
- Play balance: the 2,040 DA / 34 White figures come from a probe campaign given 100,000 DA; whether a normal campaign can afford that before the mood flips was not modelled.
- The disabled slay button and auto-opened trial overlay were not observed in a browser; the slay refusal is the engine message only.
- Gate/parity state while other Wave-98 seats are still landing reports is a moving target; not re-measured at write time.

Only file written is this report. No app/tests/git changes.
