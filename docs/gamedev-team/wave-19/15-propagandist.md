# Wave 19 — Propagandist Review

**Seat:** Propagandist (15/16) · **Task:** task-74 · **Date:** 2026-12-22 · **Scope:** read-only audit (no Chrome/E2E, no full test run)
**Question:** Does information warfare change what the city believes — and can the player see it?

## Verdict

**Fail as a player-facing playstyle; conditional pass on the engine.** `propagandaEngine.ts` is deterministic, guarded and tested, and the realm's hidden numbers *do* move. But the information-war table is a mirage: eight techniques collapse to four effect vectors (White at 60 DA strictly dominates the 170 DA Memetic Warfare), 28 domestic clicks convert 1,680 DA into Dominance 100 / State Control 100 with *no* change in Tyranny or Opposition, the buttons never show their price or confirm a purchase, and neither the 3D city nor any Envoy/Companion AI brief is told that a propaganda campaign happened. Grade: **D+** for information warfare as a legible playstyle; the pieces worth keeping are real.

### The verdict in four bullets

- **Fix next: P-01 / P-02 / P-03.** Hidden feedback, dominant White, blind spending. They are small, pure-engine or War-Table edits and are directly testable; W2-PROP-01 below picks the feedback loop.
- **Sharpest absurdity:** "Memetic Warfare — Self-propagating ideas weaponized to colonize a population's mind" (170 DA) produces exactly the same +12 doctrine / −6 stability as "White Propaganda — Truthful broadcasts from an acknowledged Imperial source" (60 DA); both need 9 casts to saturate doctrine to 100 (measured).
- **Sharpest lie:** the "truthful" White technique raises State Control, brands you **Propagandist** as an unethical deed, and is the cheapest way to buy the surveillance state — while 28 broadcasts leave the Envoy's world card saying `Dominance 100%` and `Moral ledger: 36/100 (Honoured)` with no mention of control, fear or propaganda.
- **What is strong (keep):** the technique catalogue and its guide-parity test, refusal-before-charge guards, the bounded logs, the linked `markusBriefing` receipt, and the existing `computePublicMood` / `publicMoodLine` model (measured to shift trust→resentment→fear under broadcasts) that simply never reaches the screen.

### Scorecard

| Dimension | Grade | One-line why |
| :--- | :---: | :--- |
| Technique design | D | 8 buttons, 4 distinct outcomes, White cheapest on every target |
| Economy / balance | D− | 1,680 DA for 100% State Control with no tyranny/opposition bill; unlimited clicks |
| Feedback / legibility | F | No price, no success toast, no visible campaign log, no world narrative |
| Narrative reach | F | The 3D city and AI voices never learn that a campaign happened |
| Engineering hygiene | B− | Good guards, bounded logs, doc parity; stale CLAUDE.md and a 40-cap id collision |

## Evidence inspected

### Files and line ranges read

- `docs/gamedev-team/REPORT_TEMPLATE.md` (86 lines) — frozen headings, evidence grammar, Wave-2 fields.
- `docs/zersetzung-and-propaganda.md:77-112,275-280` — documented technique table, stage gate, domestic/foreign effects, state-control lever.
- `docs/civic-life-and-quarter.md:15-20,396-402` — War Table restored at Magistrate+, the current contract.
- `CLAUDE.md:9` — the stale "War Table tab is filtered out of the nav … `siege`/`assassination` launches are rejected" frame (see P-09).
- `src/game/propagandaEngine.ts` (all 452 lines) — `PROPAGANDA_TECHNIQUES` :37-46, `spreadPropaganda` :164-256, `applyZersetzung` :259-417, `adjustStateControl` :420-451, log caps :23-25.
- `src/game/cityChronicle.ts` (54 lines) — only `cityWarFooting` (:20-32), `rivalLegationLine` (:38-44), `houseShortName` (:50-54).
- `src/game/aiContext.ts` (121 lines) — `buildAiContextCard` :52-99; the lines sent to every LLM voice :83-93.
- `src/game/npcSentiment.ts:1-96` — `computePublicMood` :29-71 and `publicMoodLine` :77-95.
- `src/game/progressionGuide.ts:141-209,280-306,401-530` — stage derivation, theater allow-lists (`wartable` at Magistrate+ :205), guided next steps incl. Hegemon :511-527.
- `src/game/deedsEngine.ts:20-58` — `propaganda: { label: 'Spread propaganda', epithet: 'Propagandist', ethical: -10 }` :21, `recordDeed` / briefing overwrite :37-58.
- `src/game/stateSecurityEngine.ts:25-75` — `stateControlSuppression` :35-36, `stepStateSecurity`, `conductSurveillanceSweep`.
- `src/game/strategyEngine.ts:197-205,4435-4472` — `computeOppositionIndex`, control-driven suppression, mood piped into `markusBriefing`.
- `src/components/WarTableView.tsx:255-310,400-470,495-560,1005-1020,1146-1335,1680-1702` — flags :269-297, Markus dispatch :461-465, Covert block :1245-1334, Tighten/Relax :1259-1261.
- `src/components/EnvoyDrawer.tsx:185-235` — structured `gameContext` :190-210 and `buildAiContextCard` call :223.
- `src/App.tsx:4099-4175` — `onSpreadPropaganda` :4151-4157, `onAdjustStateControl` :4159-4162.
- `src/components/ImperiumWorld3DView.tsx` (8,534 lines, grep + HUD/dossier reads) — `statsLine` :836; only a `:223` comment mentions whisper/propaganda.
- `src/game/propagandaEngine.test.ts:1-120,336-355,415-454` — 20 tests, "distinct" check :113-118, guide-cost parity :336-355, 40-row caps :415-454.
- `tests/e2e/tier2-boundaries.e2e.mjs:1815-1850` — the one E2E touchpoint: Covert tab must show `White Propaganda` (:1835); nothing more.

### Commands run (all read-only, nothing written)

1. `./node_modules/.bin/tsx -e` — per-technique matrix: for each of the 8 techniques, `spreadPropaganda` on `'nation'`, `'rival_faction'`, `'atlantis'` from `{ ...createInitialCampaign(PROFILE), dinarii: 5000 }`; printed deltas and the black/deepfake shadow/tyranny stain. Result: see the matrix below.
2. `./node_modules/.bin/tsx -e` — 28 domestic White broadcasts in a loop; printed count, DA spent, final dominance/stateControl/tyranny/oppositionPower/notoriety. Result: `28 casts, 1,680 DA, dominance 100, stateControl 100, tyranny 10, opposition 70, notoriety 100`.
3. `./node_modules/.bin/tsx -e` — nation saturation with White vs Memetic until `doctrineSpread ≥ 100`. Result: both `cast: 9, doctrine: 100, stability: 21`; remaining dinarii 4,460 vs 3,470.
4. `./node_modules/.bin/tsx -e` — `computePublicMood`/`publicMoodLine` before and after 1/3/8/14/28 domestic broadcasts; `adjustStateControl(-8)` spam loops; `buildAiContextCard(saturatedCampaign)`; `computeOppositionIndex` before/after. Results in the runs table and findings.
5. Greps: `propagandaCampaigns|zersetzungRecords` in `src --include=*.tsx` → **0** files; `npcSentiment|computePublicMood` in `src --include=*.tsx` → **0** files; `stateControl` in `ImperiumWorld3DView.tsx` → none; `tests/e2e` for propaganda clicks → none.
6. `npm run wave:check -- --wave 19` → report parsed `ok`; overall `FAIL` only because sibling seats 11/12/13/16 and the synthesis do not exist yet.
7. **Not run:** Chrome/E2E, `npm test`, `npm run lint`. No test or app file was changed.

### Measured effect matrix (fresh campaign, 5,000 DA)

| Technique | Cost | Nation Δdoctrine / Δstability | Faction Δinfluence | Domestic ΔDom / ΔCtrl | Stain (Shadow/Tyranny) |
| :--- | ---: | :---: | ---: | :---: | :---: |
| White Propaganda | 60 | +12 / −6 | −8 | +3 / +4 | 0 / 0 |
| Gray Propaganda | 90 | +12 / −6 | −8 | +3 / +4 | 0 / 0 |
| Black Propaganda | 130 | +16 / −10 | −12 | +3 / +4 | +5 / +3 |
| Deepfake Persona | 160 | +16 / −10 | −12 | +3 / +4 | +5 / +3 |
| Rumor Campaign | 80 | +12 / −6 | −8 | +3 / +4 | 0 / 0 |
| Cultural Subversion | 140 | +22 / −6 | −8 | +3 / +4 | 0 / 0 |
| Active Measures | 150 | +12 / −6 | −8 | +3 / +4 | 0 / 0 |
| Memetic Warfare | 170 | +12 / −6 | −8 | +3 / +4 | 0 / 0 |

- Eight rows, four distinct outcome sets (12/−6, 16/−10, 22/−6; faction −8 vs −12; domestic always +3/+4). Five of eight nation rows are byte-for-byte identical; all eight domestic rows and all eight faction rows are identical apart from Black/Deepfake's extra −4.
- The stain is the only thing distinguishing Black/Deepfake/Popular kinds — and it is a *penalty* (`+5 Shadow`, `+3 Tyranny`), so it can never make them chosen over White for any target where White's effect is equal.

### Measured runs (beyond the matrix)

| Run | Result |
| :--- | :--- |
| 28 × domestic White from 5,000 DA | `28 casts · 1,680 DA · dom 18→100 · control 10→100 · tyranny 10→10 · opposition 70→70 · notoriety 0→100` |
| Opposition index (`computeOppositionIndex`) | `70 → 95` after notoriety 100; next cycle's formula: `round(70 + 25×0.25) − round(100/20) = 76 − 5 = 71` |
| Nation saturation, White vs Memetic | both 9 casts → `doctrine 100, stability 21`; 540 vs 1,530 DA (2.83×) |
| Public mood (`computePublicMood`) | start `trust 41 / fear 24 / resentment 41 (trust)` → 1 cast `40/26/41 (resentment)` → 28 casts `32/56/52 (fear)` |
| `publicMoodLine` at cycle 1 | `null` at start and `null` after 28 casts (fear 56 < 60 threshold) |
| AI world card after 28 casts | 622 chars; `/control|fear|propaganda|broadcast/i` → **false**; shows `Dominance 100%`, `Moral ledger: 36/100 (Honoured)`; notoriety 100 absent |
| Relax spam (`adjustStateControl(-8)`) | 10 calls → `tyranny 10→0, opposition 70→60, control 10→0`; 70 calls → `opposition 0` |

## Findings

### Findings and strengths table

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| S-01 | keep | `src/game/propagandaEngine.ts:37-69`; `src/game/propagandaEngine.test.ts:336-355` | 8 named, described techniques plus 11 Zersetzung techniques; a parity test keeps every guide cost equal to the engine cost | Keep the catalogue and parity test; extend parity to *effects* (see P-01) |
| S-02 | keep | `src/game/propagandaEngine.ts:170-177,186-188,204-206,252-254`; `src/game/propagandaEngine.test.ts:415-454` | Unknown technique/target and short funds are refused before any charge; summary + deed brand both survive in `markusBriefing`; both logs are capped at 40 newest | Preserve these guards while fixing P-03/P-08 |
| S-03 | keep | `src/game/stateSecurityEngine.ts:35-36`; `src/game/strategyEngine.ts:4443-4449`; `src/game/npcSentiment.ts:29-95` | State Control has real consumers — `−round(control/20)` Opposition per cycle — and a deterministic trust/fear/resentment model that already produces readable city lines | Surface `computePublicMood`/`publicMoodLine` in the world (P-04) |
| S-04 | keep | `src/components/WarTableView.tsx:459-465,1014,1252-1258` | Doctrine `NN/100` and the State Control bar are visible; the Markus dispatch shows the latest campaign summary | Keep; stop making the dispatch the only receipt |
| P-01 | P1 | `src/game/propagandaEngine.ts:190-218`; measured matrix above; `src/game/propagandaEngine.test.ts:113-118` | **Eight techniques, four effect vectors; White dominates.** Five of eight give the identical +12/−6 on a nation; *all eight* are identical for a faction (−8, or −12 for Black/Deepfake) and for Atlantis (+3/+4). Memetic (170 DA) = White (60 DA): 9 casts saturate doctrine at 540 vs 1,530 DA (2.83×). The "all distinct" test only asserts unique `id`s, not distinct effects. No information-war strategy exists — click the cheapest button | Give each kind its own axis (e.g. White: legitimacy/trust only; Gray/Rumor: faction influence at low cost; Black/Deepfake: stability + Shadow/Tyranny; Subversion: doctrine; Memetic: slow self-spreading doctrine with no stability damage); assert ≥4 unique `(doctrine, stability, influence, dominance, control, shadow)` vectors and no strictly dominated technique; or cut the menu to 3 |
| P-02 | P1 | `src/game/propagandaEngine.ts:219-226,249`; measured saturation; `src/game/strategyEngine.ts:197-205,4444-4449` | **Domestic broadcast buys the surveillance state with no blowback and no cap.** 28 × "Domestic Broadcast" (White, 60 DA) → Dominance 18→100, StateControl 10→100, Tyranny 10 (unchanged), Opposition 70 (unchanged); only Notoriety 0→100. Notoriety lifts the Opposition index 70→95, but State Control 100 suppresses 5/cycle, so the next cycle's formula gives `round(70 + 25×0.25) − 5 = 71` (+1). White's copy says "Truthful", yet it raises State Control and inscribes the unethical `Propagandist` deed (`deedsEngine.ts:21`). No per-cycle limit, no escalating price | Cap broadcasts to one per cycle or make cost escalate (`60 × 1.5^n`); give the "truthful" White technique no State Control and no `Propagandist` brand (or rename it); make fear-based techniques raise Opposition/Tyranny in proportion to control gained |
| P-03 | P1 | `src/components/WarTableView.tsx:1269-1279,1312-1329`; `src/App.tsx:4151-4157`; `src/game/propagandaEngine.ts:23,249` | **Blind spending, silent success.** Every propaganda button is `title={tech.description}` only — no DA cost anywhere in the block, no `disabled` when unaffordable, and the App handler toasts only on `!res.ok`. On success only `markusBriefing` changes (a single overwritten string, shown at the top dispatch `WarTableView.tsx:461-465`). `propagandaCampaigns` — the "Codex history" the engine comment names — has **0** references in any `*.tsx`. Repro: at Hegemon open War Table → Covert, click "Memetic Warfare": 170 DA vanish, no toast, no list entry; if the dispatch is scrolled off-screen, nothing in view confirms it | Label each button `Name · 60 DA` (from `tech.costDinarii`), set `disabled={campaign.dinarii < tech.costDinarii}`, toast `res.message` on success, and render the newest 2–3 `propagandaCampaigns` entries under the Covert block (or in the Codex). Test: unaffordable button disabled; a click yields a message and a log row |
| P-04 | P1 | `src/components/ImperiumWorld3DView.tsx:836` (+ grep of all 8,534 lines); `src/game/cityChronicle.ts:20-32`; `src/game/npcSentiment.ts:77-95`; `src/game/strategyEngine.ts:4464-4472` | **The city never hears the propaganda.** No TSX file references `computePublicMood`/`npcSentiment`; `ImperiumWorld3DView` reads neither `stateControl` nor `propagandaCampaigns` (only a comment at :223); its HUD tail is `Dom … · … DA · Ethics …`; `cityChronicle` knows only `stance === 'hostile'`. The mood *does* shift (measured trust→resentment→fear) but `publicMoodLine` is appended only to `markusBriefing` at cycle end and returns `null` unless intensity ≥ 60 or cycle % 4 === 0 — measured `null` after saturation on cycle 1. The city's visible narrative is propaganda-blind | Add a pure `cityMoodLine(campaign)` to `cityChronicle.ts` that always returns a line from `computePublicMood(...).dominant` (no intensity/cycle suppression), append it to the world HUD tail and the sovereign dossier `statsLine`; test it before/after 28 broadcasts. No new overlay |
| P-05 | P1 | `src/game/aiContext.ts:83-93`; `src/components/EnvoyDrawer.tsx:190-210`; measured card | **Envoy/Companion are briefed on a different sovereign.** The world card lists Stage/Cycle/Dominance, role, duty, trial, moral ledger, guided step — no State Control, Notoriety, mood, or last broadcast. Measured after 28 broadcasts: 622 chars, no mention of control/fear/propaganda; `Moral ledger: 36/100 (Honoured)` while Notoriety is 100. The Envoy's structured `gameContext` has dominance/opposition/dinarii but also no `stateControl`, `notoriety` or campaigns. Any question about the city's fear gets a generic answer | Add one bounded line to `buildAiContextCard`: `Public mood: trust 32 · fear 56 · resentment 52 (fear) · State Control 100% · Notoriety 100 · Last broadcast: White Propaganda …` (truncate summary to ~80 chars); add `stateControl`, `notoriety`, and the newest campaign to `gameContext`; test the saturation card contains them and stays ≤ 1200 chars |
| P-06 | P2 | `src/components/WarTableView.tsx:1259-1261`; `src/game/propagandaEngine.ts:420-451` | **The State Control lever is free, unlimited and asymmetric.** Tighten = +8 control, +2 Tyranny, +2 Opposition; Relax = −8 control, −1 Tyranny, −1 Opposition; both buttons have no cost or cycle cap. Measured: 10 Relax calls → Tyranny 10→0, Opposition 70→60; 70 calls → Opposition 0. Tighten-then-Relax nets +1 Tyranny/+1 Opposition for 0 control. Public-order stats are player-resettable by clicking | Limit to one adjustment per cycle (or charge 40 DA); make the deltas symmetric (or relax only Tyranny); unit-test a spam loop leaves Tyranny/Opposition non-zero and bounded |
| P-07 | P2 | `src/components/WarTableView.tsx:274`; `src/game/progressionGuide.ts:191-206,511-527`; `tests/e2e/tier2-boundaries.e2e.mjs:1835` | **Discoverability cliff.** War Table is in the nav from Magistrate (`progressionGuide.ts:205`) but `showPropaganda = isHegemon`; the Hegemon guided step and every campaign objective never mention propaganda/State Control; the only E2E asserts `White Propaganda` is *visible* in the Covert tab — no test clicks it or checks a result | Point the Hegemon guided step's CTA at `wartable` with a `Covert → Propaganda` hint (or add an objective); add one explanatory sentence in the Covert block; extend the existing E2E to click White once and assert a toast/dispatch and the log row |
| P-08 | P2 | `src/game/propagandaEngine.ts:238,380` | Record ids are ``prop_${cycle}_${length}`` / ``zers_${cycle}_${length}``; once the 40-row cap is reached `length` stays 40, so every later broadcast in the same cycle reuses the same id (e.g. `prop_5_40`). Invisible today only because the logs are never rendered | Derive the id from a monotonic counter (`campaign.stats` or highest existing suffix) or a stable hash; test the 41st record's id is unique |
| P-09 | P2 | `CLAUDE.md:9` vs `src/game/progressionGuide.ts:191-206`; `docs/civic-life-and-quarter.md:398-402` | **Stale project guidance.** `CLAUDE.md:9` still says "The War Table tab is filtered out of the nav and legacy `wartable` routes/saves redirect to `world3d` … new `siege`/`assassination` launches are rejected", contradicting the current Magistrate+ War Table contract. An agent trusting CLAUDE.md concludes propaganda is unreachable and deletes or ignores the only surface for this review | Rewrite the CLAUDE.md "Civic design frame" paragraph to the Magistrate+ War Table contract (civic doc §V is authoritative); add a source-guard test or a doc-parity assertion if cheap |
| P-10 | P2 | `docs/zersetzung-and-propaganda.md:87-99`; `src/game/propagandaEngine.ts:186-218` | **"Best Target" is fiction the engine does not honour.** The guide maps Gray→neutral, Black→hostile, Deepfake→rival leaders, White→domestic/allied, but `spreadPropaganda` never reads `nation.stance` — only `technique.kind` for magnitude. Measured: White on a hostile nation still gives +12 doctrine/−6 stability; Gray gives nothing White does not. The player is told a lie about the rules | Either enforce the stance/target mapping (e.g. White −50% on hostile, Black −50% on allied) or delete the "Best Target" column and say plainly that every technique works on every target |

### What to protect, in prose

- **The refusal-before-charge guards (S-02)** are the right pattern: `spreadPropaganda` validates technique, target kind, target existence and cost before returning `{ state: campaign, ok: false }` with the untouched state. Any fix that rewrites `spreadPropaganda` should keep those tests green.
- **The deed/briefing join (S-02)** is a deliberate save of a bug: `recordDeed` overwrites `markusBriefing` with its brand note, and `spreadPropaganda` re-joins `[summary, state.markusBriefing]` at `src/game/propagandaEngine.ts:252-254` so the player keeps both the effect and the brand. Do not "simplify" this away.
- **The mood model (S-03)** is already the "what the city believes" the seat brief asks about: trust/fear/resentment derived from ethics, State Control, Opposition, suspicion, hunger, tyranny, symbiosis and debt. It is the cheapest lever to make information warfare visible — no new simulation needed.
- **The guide-parity test (S-01)** pins all 19 technique costs between the guide and the engine; it is why this audit can quote exact prices without trusting the doc.

### Repros a reviewer can run (read-only, no browser)

1. Build a fresh campaign and call `spreadPropaganda(state, 'nation', state.nations[0].id, 'white_propaganda')`, then repeat with `'memetic_warfare'`: compare `doctrineSpread` and `stability` — identical deltas at 60 vs 170 DA.
2. Loop `spreadPropaganda(state, 'atlantis', 'atlantis', 'white_propaganda')` 28 times from 5,000 DA and print `dominance`, `stateControl`, `alignment.tyranny`, `oppositionPower`: `100 / 100 / 10 / 70`, same Tyranny and Opposition as the start.
3. After that loop call `buildAiContextCard(state)` and search for `/control|fear|propaganda|broadcast/i`: no match; the card still says `Moral ledger: 36/100 (Honoured)`.
4. Loop `adjustStateControl(state, -8)` ten times: Tyranny 10→0 while only 10 State Control is spent — no DA, no cooldown.
5. Search `src --include=*.tsx` for `propagandaCampaigns`: zero hits — the 40-row "Codex history" is written and saved but never shown.
6. At Hegemon open War Table → Covert in the source: the buttons pass `title={tech.description}` and nothing else; the DA cost exists only in the engine and the guide.

## Wave-2 task

### W2-PROP-01 — Vox Atlantis answers: prices, receipts, and a mood line the city actually speaks

- **Goal:** After any War Table propaganda or State Control action, the player can see what they paid, what changed, and what the city now believes — on the War Table itself, in the walkable city, and in the Envoy/Companion world card. No new screen: reuse the existing Covert block, the world HUD/dossier tail, and the existing AI card.
- **Files (write scope):** `src/game/cityChronicle.ts`; `src/game/cityChronicle.test.ts`; `src/game/aiContext.ts`; `src/game/aiContext.test.ts`; `src/components/ImperiumWorld3DView.tsx`; `src/components/WarTableView.tsx`; `src/App.tsx`; `tests/e2e/tier2-boundaries.e2e.mjs` (only the existing War Table block around :1835).
- **Acceptance:**
  1. `cityChronicle` exports `cityMoodLine(campaign): string` that wraps `computePublicMood` and is non-null for the default campaign, for a one-broadcast campaign, and for a 28-broadcast saturation campaign (measured moods: `trust 41/24/41` → `40/26/41` → `32/56/52`).
  2. `buildAiContextCard(saturatedCampaign)` contains `Public mood:`, `State Control 100%`, `Notoriety 100`, and `Last broadcast: White Propaganda`; still `≤ AI_CONTEXT_DEFAULT_MAX_CHARS` (1200) — the measured card was 622 chars before the extra line.
  3. In the War Table Covert block each propaganda button shows its cost (`White Propaganda · 60 DA`, `Memetic Warfare · 170 DA`), is `disabled` when `dinarii < costDinarii`, and a successful click toasts the engine's `summary`; the newest 2–3 `propagandaCampaigns` rows render under the block.
  4. The 3D world HUD tail or sovereign dossier displays `cityMoodLine`; changing it requires no overlay and no new pickable.
  5. Commands: `npm run lint` clean; `./node_modules/.bin/tsx --test src/game/cityChronicle.test.ts src/game/aiContext.test.ts src/game/propagandaEngine.test.ts src/game/npcSentiment.test.ts` → all pass; extended `tests/e2e/tier2-boundaries.e2e.mjs` (SWIFTSHADER fallback only if the host lacks a GPU) clicks White once and asserts a toast/summary, the log row, and the world mood line.
- **Out of scope:** rebalancing per-technique effects or costs (P-01/P-02 → runner-up), per-cycle caps, Hegemon gating, changing `computePublicMood` weights, new dashboards/overlays, live LLM calls, other seats' docs.
- **Runner-up / next:** **W2-PROP-02 — "Eight techniques, real choices, one campaign per cycle."** Add a table-driven effect matrix in `src/game/propagandaEngine.ts` so White/Gray/Black/Deepfake/Subversion/Memetic differ on at least four axes and no technique is strictly dominated (fixing P-01), cap domestic broadcasts to one per cycle or escalate cost (P-02), update the table in `docs/zersetzung-and-propaganda.md:87-103` and add dominance tests in `src/game/propagandaEngine.test.ts` (assert ≥4 unique effect vectors; assert Memetic ≠ White; assert `spreadPropaganda` refuses the second domestic cast in a cycle). Files: `propagandaEngine.ts`, `propagandaEngine.test.ts`, `docs/zersetzung-and-propaganda.md`, `WarTableView.tsx` copy.

### If only one change ships, ship this

- Put the price on the button and the receipt in the toast (`P-03`) — a five-line patch that makes every other finding visible to the player.
- Then add `cityMoodLine` to the world HUD tail (`P-04`) — one pure function plus one JSX string, testable without a browser.
- Leave technique rebalancing (P-01/P-02) to W2-PROP-02 so the feedback patch stays small and reviewable.

## Confidence

- **High — P-01, P02, P-03, P-05, P-06, P-08, P-10:** directly read in the named lines and reproduced with read-only `tsx -e` engine evaluations on `createInitialCampaign` (effect matrix, saturation, relax spam, AI card, Opposition index). Numbers in the findings are measured, not inferred; the next-cycle Opposition `71` in P-02 is arithmetic from `strategyEngine.ts:4464-4472` on the measured index 95.
- **Medium — P-04, P-07, P-09:** source-reading and grep counts, no browser was opened. The claim that the world "never speaks" rests on grep of `ImperiumWorld3DView.tsx` (no `stateControl`/`propagandaCampaigns`/`computePublicMood` reference) plus the fact that 0 TSX files use `npcSentiment`; another component could still echo the numbers indirectly through `markusBriefing`, which the War Table dispatch renders at `:461-465`.
- **Strength ratings** are static/source-level; S-03's consumer path (`stateControlSuppression` applied in the cycle step) was verified by reading `strategyEngine.ts:4443-4449`, not by advancing a cycle.
- **Unverified:** no Chrome/E2E (`tier2-boundaries.e2e.mjs` not run), no `npm test`, no `npm run lint`, no `npm run build`, no screenshot review, no LLM/Envoy response generated; no live play-through to Hegemon (the Hegemon UI state was inferred from `showPropaganda = isHegemon` and the E2E source). Exact real-save variance is unmeasured — all numbers come from a fresh `createInitialCampaign` with 5,000 DA.
- **Read-only footer:** Only file written is this report (`docs/gamedev-team/wave-19/15-propagandist.md`). No app/tests/git changes.
