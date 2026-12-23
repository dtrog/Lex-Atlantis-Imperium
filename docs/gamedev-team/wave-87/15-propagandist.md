# Wave 87 — Propagandist Review

**Seat 15 of 18 · Wave 87 · review-only.** One question: *Does information warfare change what the city believes — and can the player see the narrative impact?* Scope: propaganda, mass belief and narrative manipulation only — not covert Zersetzung (seat 14), general lore (05) or the vice economy (12).

## Verdict

**PARTIAL — the player can see the needle move; the city is not persuaded.**

Wave 22's feedback loop is present and holds. The War Table prices and disables each broadcast, toasts the engine's own summary, records a newest-first Broadcast Receipt, and the HUD and Codex read a deterministically derived `cityMoodLine`. The Envoy's bounded context card carries `Public mood`, `State Control`, `Notoriety` and `Last broadcast`. That is a real, visible consequence, and it is wired.

What it is not is a belief model. `computePublicMood` never reads `dominance` — the number White propaganda raises most. Its only domestic input from a broadcast is the shared `stateControl` bump, which lowers trust and raises resentment: after two White presses (120 DA) the city line flips from "still believes" (41/28/41) to "mutters against the throne" (40/29/41). The Wave 80 tiered domestic matrix exists only in the engine — the War Table still has one **Domestic Broadcast · 60 DA** button hard-wired to white, so no other craft can be chosen at home. The foreign and rival menus still offer eight buttons for three and two outcome vectors respectively.

So: **information warfare is a visible State-Control lever with one button and one direction; it is not yet a strategic belief system.** Wave 19's D+ has gained a letter, not a pass.

**The answer in three beats.**

- **Belief: no.** The only domestic lever reachable is White; the only belief channel it opens is State Control; the model reads `dominance` nowhere. Two presses take trust 41 → 40 and flip the register to resentment.
- **Visibility: yes.** The loop gives a price, a toast, a receipt, a HUD line, a Codex line and an LLM context clause. A player can watch the numbers and the sentence change after a broadcast.
- **Strategy: no.** One domestic button, one direction (trust down), no per-cycle choice, and a free Relax toggle. The menu only looks strategic on the foreign/rival side, where eight labels still map to three/two outcome vectors.

**What the player actually does, step by step (source-traced).** Open the War Table (Magistrate+) → Covert Operations → "Domestic Broadcast · 60 DA" → `onSpreadPropaganda('atlantis','atlantis','white_propaganda')` → `spreadPropaganda` charges 60 DA, adds the record, returns `+5% Dominance, +2 State Control` → toast shows it → Receipts list prepends the row → HUD line re-renders from `computePublicMood`. Nothing else in the domestic loop exists after that click. That is one decision point, repeated; no choice of craft, target or intensity.

## Evidence inspected

- Docs: `CLAUDE.md`, `docs/gamedev-team/README.md`, `REPORT_TEMPLATE.md`, `LEARNINGS.md` (tail), `docs/zersetzung-and-propaganda.md` (all 311 lines), `docs/lore-doctrine-and-culture.md`, `docs/living-world-dispatches.md`, `docs/gameplay-complete-guide.md:440-470`, `docs/civic-life-and-quarter.md` §VII, `DOCUMENTATION.md` Wave 22 and Wave 80 entries, `docs/civic-art-direction.md:428-436`, and the Wave 19 Propagandist + Wave 74 DARK reports.
- Source read in full: `src/game/propagandaEngine.ts` (480 lines), `src/game/cityChronicle.ts` (78), `src/game/npcSentiment.ts` (91), `src/game/aiContext.ts` (125), `tests/e2e/propaganda-mood.mjs` (345).
- Targeted reads and greps: `src/components/WarTableView.tsx:1270-1425`, `src/App.tsx:4274-4305`, `ImperiumWorld3DView.tsx:8760-8772`, `CodexView.tsx:1087`, `stateSecurityEngine.ts:34-36`, `propagandaEngine.test.ts:44-78,440-470`, `propagandaFeedback.test.ts`, `cityChronicle.test.ts`, `npcSentiment.test.ts`, `tests/e2e/run-e2e.mjs`, README E2E list, all `propaganda|belief|narrative|doctrine|rumor|morale` hits in `src/game`.
- Commands actually run: `git log --oneline -20`; `grep`; and three read-only `./node_modules/.bin/tsx -e "…"` probes over `createInitialCampaign` → `spreadPropaganda` / `adjustStateControl` → `computePublicMood` / `cityMoodLine` / `buildAiContextCard` (starter save, all numbers below; `dinarii` seeded to 5000 for the spam probes).
- Deliberately **not** run: `npm test`, `npm run build`, `npm run lint`, any E2E, any browser. No app/tests/git writes.

**Cross-checks that came back clean (so this report does not over-claim).**

- `cityMoodLine` is a pure function of the campaign — deterministic, no `Math.random` in `cityChronicle.ts` or `npcSentiment.ts` — so a HUD line is reproducible from a save.
- `spreadPropaganda` validates, charges, records and clamps in that order; there is no success return that skips the write.
- `buildAiContextCard` clamps to `AI_CONTEXT_DEFAULT_MAX_CHARS = 1200` at `aiContext.ts:99-101`, and measured 786 chars after 45 broadcasts, so the card had 414 chars of headroom.
- `saveSystem.ts:886` normalises `propagandaCampaigns` through `objectArray`; a legacy save without the field stays readable.
- The three data-testids the E2E uses — `propaganda-domestic-white`, `propaganda-toast`, `propaganda-receipts` — all exist in source.

### Signal routing — who reads what (grep-verified)

| Signal | Consumed by | Where |
|---|---|---|
| `computePublicMood(campaign)` | `cityMoodLine` → HUD + Codex; Envoy context; `publicMoodLine` | [cityChronicle.ts:41](../../../src/game/cityChronicle.ts#L41), [CodexView.tsx:1087](../../../src/components/CodexView.tsx#L1087), [aiContext.ts:67](../../../src/game/aiContext.ts#L67) |
| `cityMoodLine(campaign)` | 3D HUD `world3d-city-mood` | [ImperiumWorld3DView.tsx:8766](../../../src/components/ImperiumWorld3DView.tsx#L8766) |
| `propagandaCampaigns[0]` | Envoy `Last broadcast` clause | [aiContext.ts:68](../../../src/game/aiContext.ts#L68) |
| `propagandaCampaigns` | receipts, 3 newest of 40 | [WarTableView.tsx:1376](../../../src/components/WarTableView.tsx#L1376) |
| `stateControl` | meter; suppression; Benevolence et al. | [stateSecurityEngine.ts:34-36](../../../src/game/stateSecurityEngine.ts#L34-L36), [strategyEngine.ts:4534](../../../src/game/strategyEngine.ts#L4534) |
| `dominance` | **not** referenced by `computePublicMood` | [npcSentiment.ts:29-70](../../../src/game/npcSentiment.ts#L29-L70) |

## Findings

| ID | Sev | Evidence (`file:line`) | Impact / repro | Recommended fix |
|---|---|---|---|---|
| P-01 | P1 | [WarTableView.tsx:1311-1322](../../../src/components/WarTableView.tsx#L1311-L1322): the only domestic control is one button, `data-testid="propaganda-domestic-white"`, hard-wired to `white_propaganda` at `:1319`. The nation menu above maps all eight `PROPAGANDA_TECHNIQUES` (`:1296-1307`). [propagandaEngine.ts:116-128](../../../src/game/propagandaEngine.ts#L116-L128) pays a tier for each of eight domestic kinds. | Seven domestic techniques (gray, rumor, subversion, black, deepfake, active_measures, memetic) are unreachable. The Wave 80 "craft" table is a unit-test-only artifact: the player cannot choose a craft at home, where "what the city believes" is measured. | Render all eight `PROPAGANDA_TECHNIQUES` for the domestic target (`data-testid="propaganda-domestic-<tech.id>"`, keep the legacy `propaganda-domestic-white`), price `tech.costDinarii`, same disabled/title pattern; an E2E assertion for eight buttons plus one dark-tier click. |
| P-02 | P1 | [npcSentiment.ts:40-58](../../../src/game/npcSentiment.ts#L40-L58): trust has `− control*0.1`, resentment `+ control*0.1`, and **no `dominance` term**. [propagandaEngine.ts:119](../../../src/game/propagandaEngine.ts#L119): White pays `dominance 5, stateControl 2`. Probe: starter 41/28/41 → after 1 White 41/29/41 → after 2 White **40/29/41, dominant `resentment`, line "The city mutters against the throne — trust 40 · fear 29 · resentment 41."** → after 45: 32/59/52. | The only reachable domestic craft is the one labelled "truthful", and it *lowers* trust because State Control is the only belief input it touches. "White truth sways most" (docs) is false in the belief model; the number it raises most is invisible to `computePublicMood`. Information warfare makes the city trust the throne less. | Give `DOMESTIC_PROPAGANDA_EFFECTS` a belief vector (white → trust; black/deepfake → fear) persisted on `CampaignState` (optional field, default 0) and read in `computePublicMood`; add a test asserting one White raises trust and one black raises fear more. |
| P-03 | P1 | [propagandaEngine.ts:458-478](../../../src/game/propagandaEngine.ts#L458-L478): the Tyranny/Opposition side effects run after `clamp(current + delta, 0, 100)` without checking that the meter moved. Probe: 80 × `adjustStateControl(s, -8)` from starter → stateControl 0, tyranny **0**, oppositionPower **0** (from 10/10/70). Buttons at [WarTableView.tsx:1288-1289](../../../src/components/WarTableView.tsx#L1288-L1289). | Relax is a free, unlimited win button: after two clicks at the floor every further click still removes −1 Tyranny and −1 Opposition. No DA, no per-cycle gate, no risk. The coercive half of information warfare is a click farm, not a choice. | Apply the side effects only when the meter actually changed (`next.stateControl !== current`); add a per-cycle limit and a symmetric price for Relax; test that repeated Relax at the floor is a no-op. |
| P-04 | P1 | [propaganda-mood.mjs:146](../../../tests/e2e/propaganda-mood.mjs#L146) expects `beforeControl + 4`; `:171` regex expects `+3% Dominance, +4 State Control`; `:181` asserts the same in the receipt. Current engine emits `+5% Dominance, +2 State Control` ([propagandaEngine.ts:119](../../../src/game/propagandaEngine.ts#L119), `:253`). Wave 80's proof line (`DOCUMENTATION.md:42`) names no E2E; the run recipe is still [civic-life-and-quarter.md:528](../../civic-life-and-quarter.md#L528) and the file is one of the 32 listed focused proofs. Captions still say "State Control 14/100" ([zersetzung-and-propaganda.md:119](../../zersetzung-and-propaganda.md#L119)). | The only browser proof of the feedback loop will time out at the first domestic click (a 6 s wait for a toast that will never say +4), and the screenshot numbers are stale. The loop's proof is red while the docs say green. | Update the three assertions to `+5% Dominance, +2 State Control` (or derive them from `DOMESTIC_PROPAGANDA_EFFECTS.white`), recompute `expectedControl`, refresh the captions/screenshots, then run `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/propaganda-mood.mjs`. |
| P-05 | P2 | No per-cycle gate exists in `spreadPropaganda` ([propagandaEngine.ts:189-255](../../../src/game/propagandaEngine.ts#L189-L255)). Probe: starter + 5000 DA, 45 White in one cycle → dominance 100, stateControl 100, notoriety 100; tyranny 10 and oppositionPower 70 **unchanged**; 2300 DA left; the mood is "fear" from 30 casts on. | 2700 DA buys both caps in a single cycle with no blowback to the crown. The "strategic lever" is a shopping spree: there is no limit forcing a choice. | Add a per-cycle domestic broadcast cap (optional `lastDomesticBroadcastCycle`, normalised in `saveSystem`) or an escalating cost; add Tyranny/opposition blowback as dominance saturates; test that a second same-cycle cast is refused. |
| P-06 | P2 | Foreign branch [propagandaEngine.ts:215-227](../../../src/game/propagandaEngine.ts#L215-L227): doctrine 22 subversion / 16 black·deepfake / 12 otherwise; stability −10 black·deepfake / −6 otherwise. Rival branch `:233-244`: −12 black·deepfake / −8 otherwise. Measured: 8 nation buttons → 3 outcome vectors; 8 rival buttons → 2. White 60 DA equals the +12/−6 vector of gray 90, rumor 80, active_measures 150 and memetic 170 — it strictly dominates four pricey labels. | Wave 80 never touched the foreign/rival menus: eight labels, three (two) outcomes. "Whose narrative to attack" is real; "which craft" is still a label. | Tier doctrine, stability and faction effects by kind (a `FOREIGN_PROPAGANDA_EFFECTS` analogue) with kind-specific stains; add a table test. |
| P-07 | P2 | [propagandaEngine.ts:266](../../../src/game/propagandaEngine.ts#L266): `id: prop_${campaign.cycle}_${(campaign.propagandaCampaigns?.length ?? 0)}`. After the 40-row cap the length stops growing; [WarTableView.tsx:1388](../../../src/components/WarTableView.tsx#L1388) uses `key={entry.id}`. Probe: 45 White in cycle 1 → 36 distinct ids among 40 rows; the top three are all `prop_1_40`. | Same-cycle spam after 40 creates duplicate React keys (and duplicate ledger ids); the newest receipts all share one key, so reconciliation can drop or mis-render rows. | Make ids unique: a monotonic `propagandaSerial` on `CampaignState` (normalised) or a counter from the max existing suffix; test `new Set(ids).size === ids.length` after 45 casts. |
| P-08 | P2 | [zersetzung-and-propaganda.md:89-98](../../zersetzung-and-propaganda.md#L89-L98) publishes a "Best Target" column (White "Domestic / allied", Black "Hostile nations", …); the nation branch only looks up `id` — [propagandaEngine.ts:209-227](../../../src/game/propagandaEngine.ts#L209-L227) never reads `stance`; every nation pays the same. | The guide the game itself renders promises targeting rules that do not exist; players spend 60–170 DA believing a "best" host matters when it is mechanically identical to any other. | Delete the "Best Target" column or implement it (scale/multiply by `nation.stance`, with an allied penalty) and test. |
| P-09 | P2 | [npcSentiment.ts:77-91](../../../src/game/npcSentiment.ts#L77-L91): the four authored mood lines are generic and only appear when intensity ≥ 60 or `cycle % 4 === 0`; none names a broadcast. Grep: zero `propaganda` hits under `src/game/livingWorld*`; the only broadcast-aware narrative is the name-only `Last broadcast:` clause at [aiContext.ts:94](../../../src/game/aiContext.ts#L94). Probe after 45 White: the HUD says only "The city obeys through fear — trust 32 · fear 59 · resentment 52." | The "narrative impact" is arithmetic plus a mood adjective, not a story: no dispatch, NPC line or event acknowledges what the player did. The same sentence would appear if an execution or a famine had moved the mood. | Make `cityMoodLine` read the newest `propagandaCampaigns[0]` (e.g. name the technique) or emit one chronicle/dispatch line per broadcast; test that the text changes with the technique. |

**What is already strong — keep this.**

- Wave 22 delivered the visible loop end-to-end: every button carries its DA price and a `Requires N DA` title ([WarTableView.tsx:1298-1322](../../../src/components/WarTableView.tsx#L1298-L1322)).
- The toast is the engine's real summary, not a canned line ([App.tsx:4278-4284](../../../src/App.tsx#L4278-L4284)).
- Receipts print cycle · technique → target · summary, newest first, three visible out of 40 kept ([WarTableView.tsx:1373-1400](../../../src/components/WarTableView.tsx#L1373-L1400)).
- The HUD ([ImperiumWorld3DView.tsx:8766](../../../src/components/ImperiumWorld3DView.tsx#L8766)), the Codex ([CodexView.tsx:1087](../../../src/components/CodexView.tsx#L1087)) and the Envoy card ([aiContext.ts:94](../../../src/game/aiContext.ts#L94)) all speak the same deterministic mood.
- The mood model is pure and tested; Wave 80's `DOMESTIC_PROPAGANDA_EFFECTS` is a clean four-tier table asserted at `propagandaEngine.test.ts:51-78`.
- `spreadPropaganda` refuses before charging, clamps both meters, stains black/deepfake (+5 Shadow, +3 Tyranny) and brands every cast; the context card measured 786 chars (under the 1200 cap) after 45 casts, so nothing truncated.

### Probe log (read-only tsx, this session)

Starter campaign (Valerius Corvus profile), `dinarii` set to 5000 for the spam loops.

```
// A. domestic White, 45 presses in cycle 1
n=1  dom 23  ctrl 12  tyr 10  opp 70  noto 5     mood 41/29/41  "still believes"
n=2  dom 28  ctrl 14  tyr 10  opp 70  noto 10    mood 40/29/41  dominant resentment
n=20 dom 100 ctrl 50  tyr 10  opp 70  noto 100   mood 37/42/46
n=30 dom 100 ctrl 70  tyr 10  opp 70  noto 100   mood 35/49/48
n=45 dom 100 ctrl 100 tyr 10  opp 70  noto 100   mood 32/59/52  "obeys through fear"
dinarii 2300 · 36 distinct ids / 40 · buildAiContextCard(s).length 786

// B. State Control at the floor
80 × adjustStateControl(s, -8) → ctrl 0 · tyranny 0 · oppositionPower 0   (started 10/10/70)

// C. Foreign kind products (starter state, per technique)
nation: subversion (22 doctrine, −6 stability) · black/deepfake (16, −10) · other six (12, −6)
faction: black/deepfake −12 · other six −8
```

The probes call pure exports only (`createInitialCampaign`, `spreadPropaganda`, `adjustStateControl`, `computePublicMood`, `cityMoodLine`, `buildAiContextCard`); no state is persisted and no file is written.

### Prior-wave ledger — Wave 19 finding → Wave 87 status

| Wave 19 finding | Wave 87 status |
|---|---|
| P-01 8 techniques → 4 vectors | **Half-fixed**: domestic tiered by Wave 80, but unreachable from the UI (P-01); foreign/rival still 3/2 vectors (P-06) |
| P-02 no per-cycle cap / no blowback | **Open** → P-05 (45 casts fill both caps; tyranny/opposition untouched) |
| P-03 blind spend (no price/disable/toast) | **Fixed** → Wave 22 price/title/toast |
| P-04 city never hears | **Fixed** → `cityMoodLine` HUD + Codex ([cityChronicle.ts:41](../../../src/game/cityChronicle.ts#L41)) |
| P-05 AI card blind | **Fixed** → [aiContext.ts:94](../../../src/game/aiContext.ts#L94) carries mood + last broadcast |
| P-06 state-control lever free | **Open** → P-03 (80 Relax → 0/0/0) |
| P-07 discoverability cliff | **Open**: `grep -i propaganda src/game/progressionGuide.ts` returns 0 hits |
| P-08 record id collision | **Open** → P-07 (36 distinct ids / 40 after 45 casts) |
| P-09 CLAUDE.md stale description | **Fixed** (CLAUDE.md now says the War Table is live at Magistrate+) |
| P-10 "Best Target" doc fiction | **Open** → P-08 |

### Design constraints for the Wave-2 implementer

- At the current formula, `+2 stateControl` costs −0.2 trust per White cast; a White belief term must more than cancel that (for example trust +2 gives a net +1.7). Avoid a flat big number — one cast must not arbitrarily flip the dominant register from the 41/28/41 baseline.
- Put the belief vector in the same table as cost: a per-kind sign matrix (white → trust; black/deepfake → fear) is enough. Any new field must be optional with default 0 for legacy saves.
- Do not break the Envoy card's 1200-char cap: a new line would be sliced by `aiContext.ts:99-101`. Check `buildAiContextCard` length in a test.
- Do not route belief through `dominance` directly — it is an empire-power stat read elsewhere.
- If a new field is added, normalise it beside `propagandaCampaigns` in `saveSystem.ts:886`.

**What would move the verdict to a pass.**

- All eight domestic techniques exposed, with at least three distinct belief outcomes sign-correct by kind.
- One White broadcast raises (or at minimum does not reduce) trust; a black one raises fear more than White.
- The per-cycle limit exists and the free State-Control floor is closed.
- The stale E2E is green again and its captions are re-shot.

## Wave-2 task

**W2-PROP-02 — Domestic craft in the player's hands: eight techniques, and a belief that answers the craft.**

- **Goal:** Give the domestic target all eight `PROPAGANDA_TECHNIQUES` in the War Table (replacing the white-only button), and make a domestic broadcast move the city's belief according to the craft paid for: White must not lose trust; the dark crafts must buy fear. This closes P-01 and P-02 and turns the Wave 80 table into a player-facing strategic choice.
- **Files:** `src/components/WarTableView.tsx` (domestic block `1311-1322`: loop `PROPAGANDA_TECHNIQUES`, per-tech price/disabled/title, id `propaganda-domestic-<tech.id>`, keep `propaganda-domestic-white` for white); `src/game/propagandaEngine.ts` (`DOMESTIC_PROPAGANDA_EFFECTS` `116-128` gains a belief vector); `src/game/npcSentiment.ts` (`computePublicMood` `29-70` reads it); `src/game/types.ts` and `src/game/saveSystem.ts` only if a new optional `propagandaBelief` field is added (default 0, legacy-safe); tests `src/game/propagandaEngine.test.ts`, `src/game/npcSentiment.test.ts`, `src/game/cityChronicle.test.ts`; `tests/e2e/propaganda-mood.mjs` (`146,171,179,181`); docs `docs/zersetzung-and-propaganda.md:102` and `docs/gameplay-complete-guide.md:469`.
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/npcSentiment.test.ts src/game/cityChronicle.test.ts` passes.
  2. A new pure test: starter campaign, one domestic `white_propaganda` → `computePublicMood(s).trust >= starter.trust` and `resentment <= starter.resentment`; one domestic `black_propaganda` → fear strictly greater than after White and trust strictly lower; a legacy save without the new field returns today's mood exactly.
  3. All eight `propaganda-domestic-<id>` buttons render with their `· N DA` price (one dark click yields its own summary/receipt via `spreadPropaganda('atlantis','atlantis','black_propaganda')`); `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/propaganda-mood.mjs` is green with totals read from `DOMESTIC_PROPAGANDA_EFFECTS.white` (no `+3`/`+4` literals) and captions match.
- **Out of scope:** foreign/rival tiering (P-06), the State Control Relax exploit (P-03), the per-cycle cap (P-05), the 40-cap id collision (P-07), the "Best Target" column (P-08), any new technique, price or Zersetzung change; no save-breaking field (optional defaults only).
- **Runner-up:** **W2-PROP-03 — the State Control lever gives its cynicism for free.** In `adjustStateControl` ([propagandaEngine.ts:448-480](../../../src/game/propagandaEngine.ts#L448-L480)) apply the Tyranny/Opposition side effects only when the meter moved and cap Relax at one per cycle; acceptance: `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts` with a probe showing 80 × `adjustStateControl(s,-8)` from starter ends at the same tyranny/opposition as the first time the floor is reached (not 0/0).

## Confidence

- **High** — the verdict and P-01–P-08. Every number is quoted from source read this session or from a read-only pure-function probe I ran; the stale E2E assertions are copied verbatim from the file.
- **Medium** — P-09 (narrative depth is a judgement about designed absence: the greps are exhaustive for `propaganda`, but "narrative" could live in LLM replies I did not sample).
- **Unverified — no commands run for these:** whether `npm test`, `npm run build`, `npm run lint` pass today (not run, forbidden by this seat).
- **Unverified — E2E outcome:** whether `propaganda-mood.mjs` actually fails end-to-end; inferred from its literal expectations vs. the engine's numbers, no browser run.
- **Unverified — screenshots:** the pixel content of `docs/screenshots/propaganda-mood-*.png` (captions read, images not opened).
- **Unverified — dominance scope:** whether other non-obvious code reads `dominance` as a belief proxy outside `computePublicMood` (grep found none in `npcSentiment.ts`/`cityChronicle.ts`).
- **Unverified — test coverage:** whether any console or parity test would catch the P-04 drift.
- **Scope assurance:** read-only seat; no app, test, screenshot or git tree changed.

---

Only file written is this report. No app/tests/git changes.
