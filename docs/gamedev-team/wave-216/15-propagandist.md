# Propagandist Review

*Seat 15 · Wave 216 elicitation review (review only) · owner `propagandist` · HEAD `5c90f73`*

## Verdict

**Conditional pass (B) — unchanged from Wave 206.** Information warfare still changes what the city
believes on two of its three loops — the domestic Vox Atlantis broadcast and the Junge school —
and the player can read the result in the 3D HUD, the Codex and the gazette. It changes the city's
*words and screens only*: no rule consumes the register. Waves 207–215 closed none of the
Wave-206 belief findings, and the three new findings are all about the seeing: the domestic
receipt quotes the tier's intended delta after the clamp instead of the move that happened; the
numeric tally vanishes the moment the city is loud; and the War Table panel where the dinarii is
spent shows State Control only.

- **What moves (keep):** the domestic crafts write the tiered `propagandaBelief` register
  (`src/game/propagandaEngine.ts:297-305`, `:458-462`); `computePublicMood` folds it into
  trust/fear/resentment (`src/game/npcSentiment.ts:44-79`); and a landed Junge strike writes it
  too (`src/game/zersetzungResolver.ts:691`) with an honest actual-delta note (`:219-233`).
- **What does not move (carried, unfixed):** office `applyZersetzung` writes no belief and its
  receipt carries no covert note (PROP-216-01).
- **What cannot change behaviour (carried, unfixed):** the mood reaches one AI prompt line, one
  sentence and one Envoy word; no mechanic reads it (PROP-216-02), and nothing decays or inoculates
  the register (PROP-216-03).
- **New this wave:** the receipt lies at the cap (PROP-216-04); the number is replaced by a
  sentence when loud (PROP-216-05); no belief readout in the War Table decision panel
  (PROP-216-06).

Six findings, all P2. None is a new regression: 207–215 changed the shared Zersetzung cap, the
seizure archive and the digest note only, and left every file named below unchanged since
`58bfaa8`.

## Evidence inspected

- `git rev-parse --short HEAD` → `5c90f73`; `git status --short` → the four modified
  `.agents`/`docs/gamedev-team` files plus the untracked wave-216 reports; this seat wrote nothing else.
- `git diff 58bfaa8 5c90f73 --stat --` the six belief files (`propagandaEngine.ts`, `npcSentiment.ts`,
  `cityChronicle.ts`, `WarTableView.tsx`, `ImperiumWorld3DView.tsx`, `CodexView.tsx`) → empty.
  - The closure range changed `src/game/zersetzungResolver.ts`, `src/game/jungenEngine.ts`,
    `src/components/CycleLedgerDigest.tsx` and tests; a `belief` grep over those diffs → no hit.
  - Wave 215's own synthesis (`docs/gamedev-team/wave-215/00-synthesis.md:7-29`) records its only
    closure as the reverse-direction cap proof.
- Focused unit run: `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts
  src/game/npcSentiment.test.ts src/game/cityChronicle.test.ts src/game/zersetzungResolver.test.ts`
  → 4 suites, 54 cases (24 + 5 + 8 + 17), 0 fail.
- Three read-only probes in `/tmp` re-run this wave for the numbers below:
  `prop216-probe.ts`, `prop216-probe2.ts`, `prop216-probe3.ts`.
- Greps:
  - non-test `computePublicMood` callers → `src/game/aiContext.ts:67`,
    `src/game/cityChronicle.ts:44`, `src/game/npcSentiment.ts:100`,
    `src/components/EnvoyDrawer.tsx:201` only;
  - `inocul` / `decayPropaganda` / `beliefDecay` in `src/` → 0 hits;
  - `mood` / `belief` / `trust` / `resentment` in `WarTableView.tsx` → no propaganda-panel hit
    (the three hits are unrelated court-ledger and reaction copy).

Pipeline read end-to-end this wave (current tree):

- `src/game/propagandaEngine.ts:293-305` — `DOMESTIC_PROPAGANDA_EFFECTS`: white
  `{trust:3, fear:0, resentment:-1}`, memetic `{trust:-4, fear:6, resentment:2}`, plus
  dominance and stateControl tiers.
- `src/game/propagandaEngine.ts:449-464` — the `atlantis` branch clamps each axis at
  `:458-462`, then calls `domesticPropagandaSummary(technique.name, effect)` at `:464`.
- `src/game/propagandaEngine.ts:314-330` — `domesticPropagandaSummary` formats the effect
  table, never the register before/after; it has no clamp awareness.
- `src/game/zersetzungResolver.ts:219-233` — `zersetzungBeliefNote(before, after, erosion)`
  derives the actual delta from the register and returns `belief: unchanged; erosion N`
  when nothing moved; used at `:693`.
- `src/game/zersetzungResolver.ts:691` — school belief write
  `addPropagandaBelief(next.propagandaBelief, scaleJungenBeliefMove(effect.belief, beliefScale))`.
- `src/game/propagandaEngine.ts:497-654` — office `applyZersetzung` body: no
  `addPropagandaBelief`, no `humiliation`, no `beliefErosion`; its receipts at `:574`,
  `:618`, `:642`, `:654` carry no belief note.
- `src/game/npcSentiment.ts:29-92` — `computePublicMood`: belief folds at `:56` (trust),
  `:63` (fear), `:76` (resentment); `dominant` at `:82-89`.
- `src/game/npcSentiment.ts:99-112` — `publicMoodLine`: null when `intensity < 60` and
  `cycle % 4 !== 0`, otherwise one of four authored sentences with no numbers.
- `src/game/cityChronicle.ts:41-56` — `cityMoodLine`: the authored line first, the
  `trust N · fear N · resentment N` tally only in the fallback.
- `src/components/ImperiumWorld3DView.tsx:10428-10431` — `data-testid="world3d-city-mood"`
  renders `cityMoodLine(campaign)`.
- `src/components/CodexView.tsx:1094-1095` — `data-testid="codex-city-mood"`;
  `src/game/actaDiurna.ts:510` repeats the line in the gazette board.
- `src/components/WarTableView.tsx:1269-1407` — the Propaganda panel: `stateControl` only
  at `:1278` (`data-testid="propaganda-state-control"`), domestic buttons `:1309-1328`,
  receipt list `:1381-1406` (`data-testid="propaganda-receipt"` at `:1394`, newest 3);
  the panel is Hegemon-gated at `:283`.
- `src/game/saveSystem.ts:952-959` — legacy normalization of `propagandaBelief`;
  `src/game/types.ts:133-139` — the register type.
- Canon, re-read in the canonical JSON (19 volumens): §18.1(c) Veritas "to all external and
  internal audiences" (`doctrine/theory-codex/doctrine-prompt.json:1035`); §18.4 semantic
  inoculation (`:1053`); §5.5 "Memoria temperanda est." (`:437`). No claim rests on the stale
  flattened `doctrine/*.md`.

What holds (keep):

- The domestic craft tiering is real and pinned (`src/game/propagandaEngine.test.ts:91-93`):
  white buys trust, memetic buys fear at the cost of trust.
- The school's belief note is honest before→after and says `unchanged` at the cap
  (`src/game/zersetzungResolver.ts:219-233`; pinned at `src/game/jungenBelief128.test.ts:236`).
- Clamping and legacy-save tolerance are correct (`src/game/propagandaEngine.ts:72-87`;
  `src/game/saveSystem.ts:952-959`).
- The standing belief is already visible on three surfaces: the 3D HUD, the Codex and the
  gazette line (`cityMoodLine`).

Carried Wave-206 findings — closure check against the current tree:

| Wave-206 item | Still open? | Current anchor |
| :--- | :---: | :--- |
| P-01 office Zersetzung writes no belief | yes | `src/game/propagandaEngine.ts:497-654` |
| P-02 belief is narrative-only | yes | `src/game/npcSentiment.ts:99-112`, consumers only |
| P-03 office receipt has no covert note | yes | `src/game/propagandaEngine.ts:574`, `:618`, `:642`, `:654` |
| P-04 no decay / inoculation | yes | additive `addPropagandaBelief` only (`propagandaEngine.ts:72-87`) |

Measured at HEAD `5c90f73` — `/tmp/prop216-probe.ts`, re-run this wave:

```text
after 30 memetic belief: {"trust":-100,"fear":100,"resentment":60} dominance 78 stateControl 100
Memetic Warfare broadcast across the Imperium (+2% Dominance, +6 State Control; belief: trust -4, fear +6, resentment +2).
before { trust: -100, fear: 100, resentment: 60 } after { trust: -100, fear: 100, resentment: 62 }
mood before { trust: 0, fear: 100, resentment: 100, dominant: 'fear' } mood after { trust: 0, fear: 100, resentment: 100, dominant: 'fear' }
cityMoodLine before: The streets are quiet in the way that costs money: patrols, informers, averted eyes.
cityMoodLine after:  The streets are quiet in the way that costs money: patrols, informers, averted eyes.
white receipt at caps: White Propaganda broadcast across the Imperium (+5% Dominance, +2 State Control; belief: trust +3, resentment -1).
belief: { trust: -97, fear: 100, resentment: 59 }  dominance now 83 stateControl 100
```

`/tmp/prop216-probe3.ts` (the loud-mood tally):

```text
initial mood: {"trust":41,"fear":28,"resentment":41,"dominant":"trust"} | line: The city still believes in the throne — trust 41 · fear 28 · resentment 41.
after 1 white: {"trust":44,"fear":29,"resentment":39,"dominant":"trust"} | line: The city still believes in the throne — trust 44 · fear 29 · resentment 39.
after 21 white: {"trust":100,"fear":43,"resentment":12,"dominant":"trust"} | line: The markets are loud with affection for the throne — a rare, fragile loyalty.
```

## Findings

| ID | Severity | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PROP-216-01 | P2 | Office `applyZersetzung` body `src/game/propagandaEngine.ts:497-654` has no `addPropagandaBelief`; the school writes it at `src/game/zersetzungResolver.ts:691`; office receipts `propagandaEngine.ts:574`, `:618`, `:642`, `:654` carry no belief clause; school note at `zersetzungResolver.ts:232`. | Carried from Wave 206 P-01/P-03, unfixed. Same eleven technique ids, two verbs, opposite belief effect: the office decomposes psyches, loyalty, influence and the ledger but leaves `propagandaBelief` untouched and says nothing about it, so the player cannot tell the city did not react. Repro: `applyZersetzung(...)` → `computePublicMood` unchanged. | Covert-by-design per §13.9 and §18.1(c): do not add a belief move; add `covert — no public belief move` to the four office summaries (W2-PROP-206-01, never landed). |
| PROP-216-02 | P2 | Non-test `computePublicMood` callers: `src/game/aiContext.ts:67`, `src/game/cityChronicle.ts:44`, `src/game/npcSentiment.ts:100` (`publicMoodLine`), `src/components/EnvoyDrawer.tsx:201`; no other consumer. | Carried from Wave 206 P-02, unfixed. Belief changes prose and screens only; no opposition, stability, revolt or compliance term reads trust/fear/resentment, so information warfare cannot change what the city does. | Fold `dominant` (or one register) into one mechanical term — e.g. resentment nudges `oppositionPower` — with new `npcSentiment.test.ts` rows. |
| PROP-216-03 | P2 | Every `propagandaBelief` writer is an additive `addPropagandaBelief` call (`propagandaEngine.ts:458`, `zersetzungResolver.ts:691`, plus five other writers); `inocul`/`decayPropaganda`/`beliefDecay` in `src/` → 0 hits; clamped ±100 at `propagandaEngine.ts:458-462` and `:72-87`. | Carried from Wave 206 P-04, unfixed. A monotonic ratchet: after 30 memetic broadcasts `propagandaBelief` is `{trust:-100, fear:100, resentment:60}` and never decays. No §5.5 forgetting (`doctrine-prompt.json:437`) and no §18.4 semantic inoculation (`:1053`). | Add a per-cycle decay / §18.4 inoculation term via a new writer called from the turn tick, with new `propagandaEngine.test.ts` rows. |
| PROP-216-04 | P2 | `domesticPropagandaSummary` (`propagandaEngine.ts:314-330`) formats the `effect` table (call at `:464`); no clamp awareness, unlike `zersetzungBeliefNote` (`zersetzungResolver.ts:219-233`). Probe: after 30 memetic broadcasts the receipt claims `trust -4, fear +6` while the register stays −100/100 and only resentment moves 60→62; `computePublicMood` before == after; at 100 stateControl the receipt still prints `+6 State Control`. | NEW. The receipt claims a change the city did not make. Repro: `/tmp/prop216-probe.ts`, `/tmp/prop216-probe2.ts` (stdout above). | Pass the before-register into `domesticPropagandaSummary`, derive the actual delta like `zersetzungBeliefNote`, and print `unchanged (at cap)` for clamped axes (also dominance / stateControl). |
| PROP-216-05 | P2 | `cityMoodLine` (`cityChronicle.ts:41-56`) returns the authored `publicMoodLine` first (`:42-43`); `publicMoodLine` (`npcSentiment.ts:99-112`) returns a sentence when `intensity >= 60` or `cycle % 4 === 0`; numeric tally only in the fallback (`cityChronicle.ts:44-55`); pinned by `cityChronicle.test.ts:169-170`. Probe: after 21 white broadcasts `trust 100 · fear 43 · resentment 12` renders as `The markets are loud with affection for the throne — a rare, fragile loyalty.` | NEW, a pinned design choice (the test asserts the tally is absent when loud). The exact belief numbers are withdrawn precisely when the city is loudest; at the ceiling the sentence no longer changes after a broadcast, so only the receipt reports that anything happened. | Append the `trust N · fear N · resentment N` tally after the authored sentence when loud (update the pin at `cityChronicle.test.ts:170`), or give the HUD and Codex a second numeric line. |
| PROP-216-06 | P2 | `src/components/WarTableView.tsx:1269-1407` shows `stateControl` only (`:1278`, `data-testid="propaganda-state-control"`); grep of the file for `mood`/`belief`/`trust`/`resentment` → no propaganda-panel hit; domestic buttons `:1309-1328`, receipts `:1381-1406`. | NEW. At the point the player spends 60–170 DA the panel shows State Control but not the belief register nor the mood sentence; to judge a broadcast they must leave the War Table and read the HUD or the Codex. The receipt then quotes the tier delta (PROP-216-04), not the state. | Render the current register (`computePublicMood(campaign)` trust/fear/resentment, same numbers as the HUD) inside the panel above the domestic buttons with a new `data-testid="propaganda-belief"`. |

Reading the table: PROP-216-01/02/03 are the Wave-206 findings, carried because none of waves
207–215 touched them (the only 216 candidates that overlap are the shared Zersetzung cap tasks,
which do not touch belief). PROP-216-04/05/06 are new this wave.

## Wave-2 task

### W2-PROP-216-01 — Quote the clamped belief delta the city actually took, not the tier's intent

- **Goal:** a domestic broadcast receipt names the belief and State Control movement that actually
  landed in the register, and says `unchanged (at cap)` for an axis that was clamped — never a
  delta the city did not take.
- **Files:** `src/game/propagandaEngine.ts` (pass the pre-broadcast register and stateControl into
  `domesticPropagandaSummary`; derive the actual per-axis delta); `src/game/propagandaEngine.test.ts`
  (extend the Wave-89 receipt block and add a capped-city case).
- **Acceptance:**
  1. on a fresh state every craft receipt stays byte-identical to today's string (the eight Wave-89
     pins at `propagandaEngine.test.ts:85-89` still describe the no-clamp path);
  2. after 30 `memetic_warfare` broadcasts (belief `{trust:-100, fear:100, resentment:60}`,
     stateControl 100) the 31st memetic receipt prints `resentment +2` and marks trust and fear
     `unchanged (at cap)` — no `trust -4`, no `fear +6`, no `+6 State Control`;
  3. a following white broadcast prints `trust +3`, `resentment -1`, and no claim for fear or
     stateControl (both pinned at 100), with `computePublicMood` before equal to after;
  4. `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/npcSentiment.test.ts
     src/game/cityChronicle.test.ts` green and `npm run lint` exit 0.
- **Out of scope:** changing `DOMESTIC_PROPAGANDA_EFFECTS` values or any cap; adding a belief move
  or the covert note to office Zersetzung (W2-PROP-206-01, still unlanded); a War Table belief
  readout (PROP-216-06); restoring the numeric tally when loud (PROP-216-05); a mechanical consumer
  or decay/inoculation (PROP-216-02/03); docs.
- **Runner-up / next:** W2-PROP-216-02 — add the current belief register readout to the War Table
  propaganda panel (`data-testid="propaganda-belief"`, from `computePublicMood`) above the domestic
  buttons, then append the numeric tally to the loud mood line; visibility only, no engine change.

## Confidence

- **High** for PROP-216-04: reproduced twice (`/tmp/prop216-probe.ts`, `/tmp/prop216-probe2.ts`)
  and read from `propagandaEngine.ts:314-330` and `:449-464`; the school's own `zersetzungBeliefNote`
  (`zersetzungResolver.ts:219-233`) already does the before→after the domestic path lacks.
- **High** for PROP-216-01, 02, 03: the code is unchanged since Wave 206 (the six-file diff from
  `58bfaa8` to `5c90f73` is empty) and the non-test consumer grep was re-run this wave.
- **High** for PROP-216-05 and 06: the probe stdout above and the War Table source read;
  PROP-216-05 is a pinned design choice (`cityChronicle.test.ts:170`), filed as a legibility
  limit, not a regression.
- **Medium** on player impact: no browser/E2E was run this wave; all UI claims are source reads,
  not screenshots.
- **Unverified:** full `npm test` (only the four focused suites were run, 54 cases), `npm run lint`,
  `npm run build`, the wave gate, the live 3D HUD and War Table screens, accessibility; whether any
  prose path treats `publicMood.dominant` as a gate (grep says no).
- **Read-only footer:** Only file written is this report; no app/tests/git changes.
