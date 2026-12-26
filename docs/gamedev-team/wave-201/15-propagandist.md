# Wave 201 — Propagandist Review

## Verdict

Conditional pass (B−). Information warfare **does** change what the city believes, and the
player can see it. The domestic branch of `spreadPropaganda` writes a tiered `propagandaBelief`
(trust / fear / resentment) that is folded into `computePublicMood`; the result is rendered as a
live tally in the 3D HUD (`world3d-city-mood`) and the Codex, and the broadcast receipt prints the
per-craft belief delta. The tiering is real (60 DA white truth is not 170 DA memetic warfare), the
clamp and legacy-save tolerance are correct, and the three belief test files run 37/37 green.

What keeps this from a clean pass is depth, not wiring. The belief registers are **narrative-only**:
trust / fear / resentment have no mechanical consumer (no opposition, stability, revolt or compliance
effect), so a fear campaign changes a sentence, not behaviour — State Control and Dominance do all
the real work. And the only direct belief instrument (the domestic broadcast) is Hegemon-gated and
shows its cumulative effect on a different screen than the action. Legible, but inert at the edges.

Scope: this seat reviews the Vox Atlantis / domestic-belief loop only. Zersetzung, foreign
propaganda and the arena thumb are touched where they also move the city register, not re-reviewed.

## Evidence inspected

One white broadcast traced end-to-end (read, not simulated):

1. Player clicks `propaganda-domestic-white` → `onSpreadPropaganda('atlantis','atlantis','white_propaganda')`
   (`src/components/WarTableView.tsx:1306-1323`).
2. `spreadPropaganda` hits the `atlantis` branch, reads `DOMESTIC_PROPAGANDA_EFFECTS.white`,
   and writes `propagandaBelief.trust +3, resentment −1` (`src/game/propagandaEngine.ts:449-464`).
3. The receipt sentence gains `; belief: trust +3, resentment −1`
   (`src/game/propagandaEngine.ts:314-330`).
4. `computePublicMood` adds those registers into trust / fear / resentment and recomputes `dominant`
   (`src/game/npcSentiment.ts:43-46,48-80`).
5. The 3D HUD and Codex re-render `cityMoodLine(campaign)`
   (`src/components/ImperiumWorld3DView.tsx:10428-10431`, `src/components/CodexView.tsx:1094-1095`).

Files read end-to-end with line anchors:

- `src/game/propagandaEngine.ts:293-305` — `DOMESTIC_PROPAGANDA_EFFECTS` tiers the eight crafts:
  white `{dominance:5, stateControl:2, belief:{trust:3, fear:0, resentment:-1}}` vs memetic
  `{dominance:2, stateControl:6, belief:{trust:-4, fear:6, resentment:2}}`.
- `src/game/propagandaEngine.ts:449-464` — the `atlantis` branch spreads `effect.belief` into
  `state.propagandaBelief`, each axis clamped −100..100.
- `src/game/propagandaEngine.ts:314-330` — `domesticPropagandaSummary` appends
  `; belief: trust +3, resentment −1` to the receipt sentence.
- `src/game/propagandaEngine.ts:34-38` — `VERDICT_BELIEF_DELTAS` (slay +2 fear / spare +2 trust /
  humiliate +2 resentment) makes the sovereign's thumb a propaganda event, applied once at settlement.
- `src/game/propagandaEngine.ts:72-87` — `addPropagandaBelief` clamps each axis and treats a
  legacy/missing `propagandaBelief` as zeros without throwing.
- `src/game/npcSentiment.ts:43-46` — `computePublicMood` reads `belief?.trust/fear/resentment`
  through a `num()` guard (non-finite → 0).
- `src/game/npcSentiment.ts:48-80` — the three registers are folded **additively** into the
  trust / fear / resentment formula, then `dominant` is the max register (≥35) or `indifference`.
- `src/game/npcSentiment.ts:99-112` — `publicMoodLine` returns null unless
  `intensity >= 60 || cycle % 4 === 0`; it is wrapped by an always-spoken tally (below).
- `src/game/cityChronicle.ts:41-56` — `cityMoodLine` falls back to a live
  `trust N · fear N · resentment N` sentence so the city is never silent.
- `src/components/ImperiumWorld3DView.tsx:10428-10431` — `data-testid="world3d-city-mood"`
  renders `cityMoodLine(campaign)` in the 3D HUD.
- `src/components/CodexView.tsx:1094-1095` — `data-testid="codex-city-mood"` renders the same line.
- `src/components/WarTableView.tsx:283` — `showPropaganda = isHegemon` gates the whole section.
- `src/components/WarTableView.tsx:1306-1328` — the eight domestic broadcast buttons
  (`onSpreadPropaganda('atlantis','atlantis',tech.id)`); no belief readout beside them.
- `src/components/WarTableView.tsx:1391-1401` — the receipt renders `entry.summary`, which for
  domestic broadcasts carries the belief clause from `domesticPropagandaSummary`.
- `src/components/EnvoyDrawer.tsx:201` — `publicMood: computePublicMood(campaign).dominant` feeds
  the Envoy LLM prompt; `src/game/aiContext.ts:67` does the same for the AI context.
- `src/game/operativeEngine.ts:231` — the only operative-propagation call targets `'nation'`, never
  `'atlantis'`, so operatives do not move city belief on their own.

Belief is also written by neighbouring systems (grep, executed): `src/game/zersetzungResolver.ts:681`,
`src/game/madchenExecutions.ts:441`, `src/game/jungenMissionBoard.ts:1138`, `src/game/jungeTargetOps.ts:415`,
and `src/game/schoolReceipts.ts:382` all call `addPropagandaBelief` — so the register is a shared
cross-system axis, not a Vox Atlantis silo.

Executed command (read-only):

```
$ ./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/npcSentiment.test.ts src/game/cityChronicle.test.ts
tests 3 · pass 3 · fail 0 (24 + 5 + 8 cases, 608 ms)
```

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| P-01 | P2 | `npcSentiment.ts:29-91`; its only consumers are `aiContext.ts:67`, `EnvoyDrawer.tsx:201`, `strategyEngine.ts:4769`, `cityChronicle.ts:42`. | The city *says* it fears/trusts/resents but the registers move nothing mechanical — no opposition decay, stability, revolt chance or compliance. A 14× memetic campaign (fear +84) changes a HUD sentence, not behaviour. | Fold `dominant` or one register into a small mechanical term (resentment nudges `oppositionPower` up, fear suppresses it, trust lowers it) or a revolt/§4.2 threshold. Tiny and tested. |
| P-02 | P2 | `WarTableView.tsx:1276-1328` shows `stateControl` but no belief readout; the standing registers render only at `ImperiumWorld3DView.tsx:10428` / `CodexView.tsx:1094`. | Action and effect live on different screens: the player sees the one-line receipt delta (`WarTableView.tsx:1401`) but cannot read the cumulative trust/fear/resentment without leaving the War Table. | Render `cityMoodLine(campaign)` beside the "Propaganda → the domestic citizenry" label — pure function, no new state. |
| P-03 | P2 | `propagandaEngine.ts:293-305` deltas (+3..+6) are added raw while `npcSentiment.ts:48-80` neighbours are scaled (`ethical*0.3`, `opposition*0.3`, up to ±30). | A single broadcast is a whisper against the formula's base 50 and ±30 terms; the only way to move the dominant mood is to spam (memetic ×14 ≈ 5,100 DA, then the −100..100 clamp saturates). The lever is inaudible or saturating. | Scale the belief contribution (e.g. `beliefTrust * 1.5`) or raise per-craft belief deltas so one decisive broadcast is legible without 14 clicks; re-tune against `npcSentiment.test.ts`. |

**Already strong (keep).**

- The technique tiering is genuinely differentiated — `propagandaEngine.ts:293-305`, pinned by
  `propagandaEngine.test.ts:92-93` (white dominance > black; black stateControl > white).
- Clamping and corrupt/legacy-save tolerance are correct (`addPropagandaBelief`,
  `propagandaEngine.ts:72-87`; `num()` guard at `npcSentiment.ts:13`).
- The verdict-as-propaganda loop is clean and once-per-settlement (`VERDICT_BELIEF_DELTAS` plus
  `arenaPropaganda.test.ts:189` asserting exactly one belief delta per choice).
- The persistent `world3d-city-mood` and `codex-city-mood` surfaces mean belief is visible
  end-to-end already — what is missing is legibility-at-the-point-of-action and mechanical teeth,
  not the wiring.
- The belief axis is a single shared register across Zersetzung, Mädchen executions, school receipts
  and Vox Atlantis, so the city's memory is coherent rather than five parallel counters.

The three surfaces where the city's belief is read, ranked by persistence:

| Surface | What it shows | Evidence |
| :--- | :--- | :--- |
| 3D HUD chip | full `cityMoodLine` tally (trust · fear · resentment) + dominant mood, always | `ImperiumWorld3DView.tsx:10428-10431` |
| Codex dossier | the same `cityMoodLine` line, always | `CodexView.tsx:1094-1095` |
| Broadcast receipt | the per-craft delta only (`; belief: trust +3 …`), newest 3, transient | `WarTableView.tsx:1391-1401` + `propagandaEngine.ts:314-330` |
| Envoy / AI context | `dominant` as a word, fed to the LLM, not shown as a number to the player | `EnvoyDrawer.tsx:201`, `aiContext.ts:67` |

Net: the belief is *measured* everywhere and *visible* on the HUD/Codex, but the two direct-action
surfaces (receipt and Envoy) show either only the delta or only a word — which is exactly the
legibility gap P-02 closes.

## Wave-2 task

### W2-PROP-201-01 — Read the room at the microphone: a live belief gauge in the propaganda section

- **Goal:** The player sees the cumulative city belief (dominant mood + trust/fear/resentment) at the
  exact point they spend DA on a domestic broadcast, so the verb's standing effect is legible on the
  same screen as the action.
- **Files:** `src/components/WarTableView.tsx` (one line in the `showPropaganda` block near `:1306`,
  reusing an existing import of `cityMoodLine` from `../game/cityChronicle`); `src/game/cityChronicle.test.ts`
  only if a new pure helper is extracted. No engine, save, or type change.
- **Acceptance:**
  (1) at Hegemon rank the propaganda section renders `data-testid="propaganda-city-mood"` whose text
  equals `cityMoodLine(campaign)`;
  (2) after one `spreadPropaganda(campaign,'atlantis','atlantis','black_propaganda')` the rendered tally
  changes in the same view (fear up, trust down);
  (3) `tsx --test src/game/cityChronicle.test.ts` stays green and `npm run lint` exits 0;
  (4) no new state field; `propagandaBelief`, `computePublicMood` and `saveSystem` untouched.
- **Out of scope:** Making belief mechanical (P-01), rebalancing deltas (P-03), new panels/screens,
  the Envoy/aiContext wiring, anything outside `WarTableView.tsx` (and its test if a helper is extracted).
- **Runner-up / next:** W2-PROP-201-02 — give the dominant mood one mechanical consumer (e.g.
  resentment +N to `oppositionPower`, fear −N) with new `npcSentiment.test.ts` rows.

## Confidence

High on the wiring claim: I read the full belief pipeline end-to-end (`propagandaEngine.ts` →
`npcSentiment.ts` → `cityChronicle.ts` → `ImperiumWorld3DView.tsx` / `CodexView.tsx` /
`WarTableView.tsx`) and executed the three belief test files green (37/37). Medium on P-01's severity:
the inert-ness is a design observation, not a crash or exploit, and the mood does reach the Envoy's
prompt — I did not play through the Hegemon stage to observe the LLM prose myself.

- **Unverified:** `npm run lint`, the full `npm test` fleet, `npm run build`, and any browser E2E
  (no browser run this wave); the Envoy's actual generated prose given a `publicMood` context;
  in-game reachability of the Hegemon stage (read as source gating only); whether a second,
  non-WarTable surface already shows belief (only the HUD/Codex/receipt were found by grep).

Read-only review; no app/tests/git changes — only file written is this report.