# Wave 101 — Zersetzunger Review

Seat 14 · Zersetzunger. Read-only review, snapshot 2026-12-24 16:45–16:54 +01:00 at HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (`67a6d28`, 2026-12-24 08:04:55 +0100). The working tree was already dirty (peer wave-101 reports and unrelated edits); the only file written by this seat is this report. Read the Wave-98 seat-14 report, `docs/zersetzung-and-propaganda.md`, `src/game/propagandaEngine.ts` (`applyZersetzung`, `adjustStateControl`), `src/game/operativeEngine.ts` (`zersetzung` case, `stepOperatives`), `src/game/civicRolesEngine.ts` (`describeOperativeReadiness`), `src/game/saveSystem.ts` (stats and campaign normalisers), `src/game/strategyEngine.ts` (`advanceGlobalCycle`), `src/game/actionGating.ts`, `src/game/polityEngine.ts` (mission gates), the call sites in `src/App.tsx`, `src/components/PolityView.tsx` and `src/components/CouncilView.tsx`, and the two cited tests. Ran both test files plus two tsx probes kept in `/tmp/w101-zersetzung/` (never added to the repo).

## Verdict

**CONDITIONAL PASS — the one-rival-strike-per-cycle fix (W2-ZERSETZUNG-98-01) is in the kernel and holds, and rival schemes still count; the subversion loop is bounded but not yet legible.**

- **The fix is real.** `applyZersetzung` refuses a second rival-faction strike in a cycle before any cost, Shadow, deed or record (`src/game/propagandaEngine.ts:409-425`), and stamps `stats.rivalStrikeCycle = campaign.cycle` on the one that lands (`:569`). Eight same-cycle clicks: `true, false ×7`; 460 → 415 DA, Shadow 10 → 13, 1 scheme, 1 rival scheme, rival 78 → 69. An employed Zersetzer and a second Zersetzer are refused the same way; the stamp survives save normalisation; a legacy save at cycle 1 can strike once.
- **Rival schemes count.** The single successful strike adds `schemesExecuted + 1` and `rivalSchemesExecuted + 1` (`src/game/propagandaEngine.ts:558-571`). One rival strike now buys one Operations count, one deed and one record, at 45–95 DA (11 techniques, `src/game/propagandaEngine.ts:119-130`) and +3 Shadow. Nothing else in the tree writes the stamp.
- **Top finding, P2 (Z-101-01) — after the cap is spent the Zersetzer still reads ready:true.** `describeOperativeReadiness` (`src/game/civicRolesEngine.ts:534`, zersetzung branch `:581-630`) never consults `stats.rivalStrikeCycle`; `PolityView.tsx:2531` still prints "Zersetzer next strike: 65 DA/cycle · Pebble Counters → …" and `:2569` still prints its cadence, and the spawn row still shows Ready. A manual rival strike followed by `stepOperatives` charges 0 DA, writes 0 Shadow and 0 schemes, increments `missionsRun` and records the refusal as `lastResult`.
- **The employed Zersetzer pre-empts the player every cycle.** `advanceGlobalCycle` sets `cycle: campaign.cycle + 1` and then calls `stepOperatives` (`src/game/strategyEngine.ts:4588`, `:4659`), so the operative strikes at the top of the new cycle and the Council or Whisper rival click later in that cycle is refused with the guard message. Before hiring, the player can choose target and technique per click; after hiring, the only rival strike is the standing order.
- **Carried P2s are still live:** State Control pays Tyranny/Opposition on a no-op (Z-98-02); rival techniques all drop the same −9 except `character_assassination` −15 (Z-98-03); the PolityView Zersetzung (agent/heir/slave targets) still succeeds silently with its DA price only in a hover title (Z-98-04).
- **P3:** the stage gate is still caller-only (Z-98-05), and a malformed legacy save at cycle 0 without a stamp refuses its first rival strike because `0 === 0` (Z-101-06).
- **Checked green:** the two focused test files pass (24 + 20 cases); the diff since the Wave-98 snapshot touches only four files; the docs paragraph names the rule; non-rival targets are unaffected by the stamp.

## Evidence inspected

- **Snapshot:** `git rev-parse HEAD` → `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`. `git diff --stat e14e93d..HEAD` → `src/game/operativeEngine.test.ts` (+36), `src/game/propagandaEngine.test.ts` (+80), `src/game/propagandaEngine.ts` (+37), `docs/zersetzung-and-propaganda.md` (+1/−1). No other file changed since the Wave-98 baseline; `docs/gamedev-team/wave-101/` is already being populated by peer seats.
- **The guard:** `src/game/propagandaEngine.ts:409-425` — after the office, technique and target-kind checks (`:402-408`), before the DA check (`:426`):
  `const lastRivalStrike = campaign.stats?.rivalStrikeCycle;`
  `if (targetKind === 'rival_faction' && typeof lastRivalStrike === 'number' && Number.isFinite(lastRivalStrike) && lastRivalStrike === campaign.cycle) return { state: campaign, ok: false, message: 'A rival legation was already decomposed this cycle — the legation is watching until the next cycle.' };`
  The refusal returns the input campaign unchanged. The success path at `:558-571` writes `schemesExecuted + 1`, `rivalSchemesExecuted + 1` and `rivalStrikeCycle: campaign.cycle`; Shadow +3 is at `:433`; the rival drop is at `:447`.
- **Types / save:** `src/game/types.ts:3422-3423` declares `rivalStrikeCycle?: number`; `src/game/saveSystem.ts:601` normalises it with `finiteNumber(stats.rivalStrikeCycle, 0)`; the rival scheme counters are backfilled at `:581-605`; the cycle normaliser defaults to 1 at `:408`. `normalizeCampaign` demotes the office unless vetting is complete (`:1501-1526`), which is why the probes restore `currentOfficeId`/`vetting.completed` after normalising to test the stamp alone.
- **Operative:** `src/game/operativeEngine.ts:234-251` — `zersetzung` resolves `zersetzerTarget`, returns an idle note when no franchise is left, calls `applyZersetzung` with `currentOfficeId: 'custos_umbrae'` and the standing technique (default `pebble_counters`, 65 DA), restores the real office on success and returns the original campaign on failure. `stepOperatives` (`:393-403`) runs operatives in order and always increments `missionsRun`.
- **Cycle order:** `src/game/strategyEngine.ts:4588` `advanceGlobalCycle`; `nextFactions` at `:4611-4614` regrows non-disenfranchised rivals by +3; the cycle is advanced to `campaign.cycle + 1`; `stepOperatives` is called at `:4659` after that increment. The cycle tail accrues +10 suspicion when `alignment.tyranny >= 25` (`src/game/strategyEngine.ts:4655-4656`); neither the strike itself nor its Shadow +3 feeds suspicion (probe A: suspicion 0 after the strike at tyranny 10). `buildInterrogationCharges` (`:1360-1379`) turns `schemesExecuted >= 2` into §9.3 Sabotage and Shadow ≥ 25 into §12.3, but only once an interrogation is actually triggered.
- **Readiness and UI:** `src/game/civicRolesEngine.ts:581-630` checks ordered-target-gone, no-target and DA shortfall only, then returns `ready: true` with the target label. `src/components/PolityView.tsx:2527-2539` renders the `zersetzung-next-strike` line from `describeOperativeReadiness(campaign, 'zersetzung')`; `:2543-2589` renders the badge from the operative-aware call; `:3213` labels agent techniques with `{tech.name}` only (`title={tech.description}`). `src/components/CouncilView.tsx:1072-1132` is the rival picker: options show `({tech.costDinarii} DA)` and influence, Apply always calls `onApplyZersetzung` and sets the notice; it never reads the stamp. `grep rivalStrikeCycle src/**` → only `propagandaEngine.ts`, `saveSystem.ts`, `types.ts` (no component or test besides `propagandaEngine.test.ts:523`).
- **Other rival surfaces:** `src/App.tsx:1586-1595` `performWorldWhisper` toasts both failure and success; `:4724-4729` Council path sets `setCampaign(res.state)` and returns `{ok, message}` for the notice; `:3440-3443` PolityView path (agent/heir/slave targets) calls `showToast` only when `!res.ok`. `src/game/worldRites.ts:404` and `src/game/demoWalkthrough.ts:1354` also call `applyZersetzung`.
- **Gating:** `src/game/actionGating.ts:66` maps `zersetzung` to `custos_umbrae`, `:91` adds `speculator`; `canPerformAction` at `:95`; `canPerformStageGatedAction` at `:144`. `applyZersetzung` (`src/game/propagandaEngine.ts:402`) calls `canPerformAction` only. `src/game/polityEngine.ts:1368-1379` counts `schemesExecuted` toward `minMissions` (custos_umbrae 3 via vetting_agent; speculator 2 via legifer).
- **State Control:** `src/game/propagandaEngine.ts:586` `if (!Number.isFinite(delta) || delta === 0) return campaign;` and `:588-610` add alignment/opposition on each call independent of whether the clamp moved.
- **Focused tests (run):** `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/operativeEngine.test.ts` → pass 2 files, 0 fail. `propagandaEngine.test.ts:497-536` "Wave 99 — a rival legation is decomposed once per cycle, at full price only once" (460 → 415 DA, shadow +3, 1 scheme, 1 rival scheme, influence 69; 8th click refused with identical state; next cycle succeeds; non-rival target unaffected). `operativeEngine.test.ts:614-643` "Wave 99 — a Zersetzer stepped after a manual rival strike in the same cycle pays nothing" (`lastResult` = guard message, `missionsRun + 1`, next cycle pays 65).
- **Probes** (`/tmp/w101-zersetzung/probe.ts`, `probe2.ts`, run via `./node_modules/.bin/tsx` from the repo): `createInitialCampaign` with `dinarii: 460/5000`, `currentOfficeId: 'custos_umbrae'`, rival[0] influence 78; then the cases in the tables below. `probe2.ts` sets `vetting.completed = true` and restores the office after `normalizeCampaign` because the normaliser otherwise demotes an unvetted save.
- **Docs:** `docs/zersetzung-and-propaganda.md:56` now carries the one-rival-strike paragraph (wave 99 wording). The code comments and tests also say "Wave 99" while the task id is `W2-ZERSETZUNG-98-01`; cosmetic only.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :-- | :--: | :-- | :-- | :-- |
| Z-101-01 | **P2** | `src/game/civicRolesEngine.ts:581-630` never reads `stats.rivalStrikeCycle`; `PolityView.tsx:2531-2539` and `:2569-2575` print the readiness/cadence lines from it; `strategyEngine.ts:4659` steps operatives after the cycle increment; `CouncilView.tsx:1072-1132` never disables the spent rival strike. Probes B and C. | After a rival strike this cycle the badge still says `ready: true` ("Ordered target", "4 active factions"), `zersetzung-next-strike` still promises "65 DA/cycle"; spent-then-stepped Zersetzer: dinarii ±0, Shadow ±0, schemes ±0, `missionsRun + 1`, `lastResult` = guard message. Once hired, the operative fires first every cycle, so the player's manual Council/Whisper rival click always gets "already decomposed this cycle". Repro: spawn a Zersetzer at ≥ 4680 DA, `advanceGlobalCycle` → cycle 2, rival 78 → 72, stamp 2; `applyZersetzung(adv, rival, 'rival_faction', 'simple_sabotage')` → `ok:false` while `describeOperativeReadiness(adv, 'zersetzung', op)` is still `ready:true`. | W2-ZERSETZUNG-101-01. |
| Z-101-02 | **P2** | `src/game/propagandaEngine.ts:586-610` (carry-over Z-98-02, unchanged). Probe E. | At `stateControl: 100`, 8 × Tighten (+5) → control stays 100 but Tyranny 10 → 26 and Opposition 70 → 86. At `stateControl: 0`, 8 × Relax (−5) → control stays 0 but Tyranny 80 → 72 and Opposition 70 → 62. Free, unlimited alignment pump for whoever holds the office. | W2-ZERSETZUNG-101-02 (runner-up). |
| Z-101-03 | **P2** | `src/game/propagandaEngine.ts:447` `const drop = technique.id === 'character_assassination' ? 15 : 9;` (carry-over Z-98-03, unchanged). | Ten of eleven techniques are the same rival strike at the same −9; only the price differs — e.g. the cheaper rival technique is indistinguishable from the expensive one except DA. Tactical choice, not a subversion loop. | Bundle into the State Control task or a technique pass: rival targets should get a per-technique effect (drop, backlash, discovery risk) and a test asserting at least two distinct rival outcomes. |
| Z-101-04 | **P2** | `src/App.tsx:3440-3443` toasts only `!res.ok`; `PolityView.tsx:3213` button label is `{tech.name}` with cost only in `title`; `zersetzungRecords` has no reader in `src/components` (grep). Carry-over Z-98-04. | The PolityView Zersetzung on agents/heirs/slaves succeeds with no visible outcome, DA cost or Shadow cost; the only trace is buried records. The rival path (Council notice, Whisper echo) is better. | Included in W2-ZERSETZUNG-101-01: show the outcome and the price on every applied technique, not only the rival one. |
| Z-101-05 | P3 | `src/game/propagandaEngine.ts:402` calls `canPerformAction` only; `canPerformStageGatedAction` at `actionGating.ts:144` is not called. Probe F. | Fresh campaign (Trial of Spirit not completed) with `currentOfficeId: 'custos_umbrae'` forced: stage gate `allowed:false` ("Complete the Trial of Spirit (Vetting) before exercising imperial authority."), but `applyZersetzung` returns `ok:true`, influence 78 → 69. Normal play reaches the UI only after the gate; this is defence in depth. | Add a stage check inside `applyZersetzung` (and a refused-state test), or leave and explicitly document the UI-only contract. |
| Z-101-06 | P3 | `src/game/saveSystem.ts:601` defaults the stamp to 0 and the cycle normaliser accepts 0; probe H3. | A legacy save without the stamp at `cycle: 0` normalises to `rivalStrikeCycle: 0` and the first rival strike is refused with the "already decomposed" message. With `cycle: 1` the same save is allowed. Only hand-edited/corrupt saves hit this; `createInitialCampaign` starts at cycle 1. | Default the stamp to `-1` (never equals a valid cycle) or clamp cycle to ≥ 1, and add a normaliser test for the no-stamp save. |

### What the fix does, measured

| Case (probe) | Call | Result |
| :-- | :-- | :-- |
| A — eight same-cycle clicks, 460 DA, rival 78 | 8 × `applyZersetzung(c, rival, 'rival_faction', 'simple_sabotage')` | oks `true,false ×7`; DA 415; Shadow 13; deeds 1; records 1; influence 69; `schemesExecuted` 1; `rivalSchemesExecuted` 1; stamp 1; cycle 1; suspicion 0 |
| A — next cycle | same call on `{...state, cycle: 2}` | `ok:true`, influence 60, stamp 2 |
| B — hired Zersetzer, `advanceGlobalCycle` | 5000 DA → spawn (4740 left); cycle 1 → 2 | influence 72 (78 +3 −9); stamp 2; `schemesExecuted` 1; `lastResult` "Pebble Counters against High Commissioner Astrid Lindholm (-9 influence)."; `missionsRun` 1; readiness still `ready:true` |
| B — manual rival click after the operative struck | `applyZersetzung(adv, rival, 'rival_faction', 'simple_sabotage')` | `ok:false`, guard message, DA unchanged, readiness still `ready:true` |
| C — manual strike first, then `stepOperatives` | 5000 DA, one Zersetzer | manual `ok:true`; then DA ±0, Shadow ±0, schemes ±0, `missionsRun + 1`, lastResult = guard message; readiness stayed `ready:true` |
| D — two Zersetzers, one `stepOperatives` | 5000 DA at cycle 1 | DA −65 once; influence 78,70,64,68 → 69,70,64,68; schemes +1; first gets the strike, second gets the refusal |
| H1 — stamp survives save normalisation | struck state → `normalizeCampaign` → strike again | stamp 1, cycle 1, `ok:false` guard message |
| H2 — legacy save without stamp, cycle 1 | delete `stats.rivalStrikeCycle` → normalise | stamp 0, `ok:true` (first strike allowed) |
| H3 — legacy save without stamp, cycle 0 | delete stamp, cycle 0 → normalise | cycle 0, stamp 0, `ok:false` (Z-101-06) |
| H4 — non-rival after a rival strike | `applyZersetzung(struck, agent, 'agent', 'simple_sabotage')` | `ok:true`, psyche 100 → 92, stamp stays 1 |
| H — one manual strike per cycle, `advanceGlobalCycle` between | 78-start rival | before→after: 78→69, 72→63, 56→47, 50→41, 39→30, 33→24, 22→13, disenfranchised on the 7th cycle; 7 schemes, 315 DA spent, Shadow 31, suspicion 15. Other cycle systems also move influence (63→56, 47→50, 41→39, 30→33, 24→22), so the −6 net per cycle is not purely the +3 regen. |
| E — State Control | 8 × +5 at control 100; 8 × −5 at control 0 | Tyranny 10 → 26, Opposition 70 → 86; Tyranny 80 → 72, Opposition 70 → 62; control unchanged both times |
| F — stage gate | fresh campaign, office forced | gate `allowed:false`, `applyZersetzung` `ok:true`, influence 78 → 69 |

### Carry-over from Wave 98, seat 14

| Wave-98 item | Wave-98 state | Wave-101 state |
| :-- | :-- | :-- |
| Z-98-01 seven rival clicks in one cycle erased a rival | P1, probe-proven | **fixed** in the kernel: one rival_faction strike per cycle (`propagandaEngine.ts:409-425`, `:569`); no click faucet found in the six probe paths |
| Z-98-02 State Control pays on a no-op | P2 | unchanged (`:586-610`), probe E |
| Z-98-03 technique equality | P2 | unchanged (`:447`), rival drop 9 vs 15 |
| Z-98-04 success silent, cost hidden | P2 | unchanged on the PolityView path (`App.tsx:3440-3443`, `PolityView.tsx:3213`); rival path shows the message |
| Z-98-05 stage gate is caller-only | P3 | unchanged (`:402`), probe F |
| Proposed W2-ZERSETZUNG-98-01 | — | shipped as commit `67a6d28`; doc/tests label it "Wave 99" |

### What held

- The refusal is side-effect-free: same campaign object returned, no DA, no Shadow, no deed, no record, no stamp change; the message is the one in the guard.
- The stamp is set only by a successful rival-faction strike; the two-operatives case and the operative-plus-manual case both stop at one.
- Rival schemes count once per successful strike (`rivalSchemesExecuted` and `schemesExecuted` both +1) and no longer inflate from refused clicks.
- Save round-trip preserves the stamp; a legacy save at cycle 1 is accepted and allowed one strike; non-rival targets are not blocked by a rival strike.
- Focused tests pass (24 + 20 cases) and the diff since the Wave-98 baseline is limited to the four files listed above.

### The loop end to end after the fix

| Step | Where | After the fix |
| :-- | :-- | :-- |
| Reach the verb | `actionGating.ts:66`, `:91`; `polityEngine.ts:1368-1379` | Custos Umbrae (Vetting Agent, 3 missions) or Speculator (Legifer, 2 missions). `schemesExecuted` gains at most 1 per cycle from rival Zersetzung and 0 from refused clicks — the Operations count can no longer be farmed inside one cycle. |
| Pick the target | Council picker `CouncilView.tsx:1099-1112`; Whisper `App.tsx:1586`; PolityView `:3213` | The rival selector shows influence and each technique's DA in its options. Agent/heir/slave buttons show the technique name only; the price sits in `title`. |
| Pay | `propagandaEngine.ts:426-444` | 45–95 DA, Shadow +3; refused before any charge when the cycle's rival strike is spent. |
| Strike | `propagandaEngine.ts:445-455` | Rival −9 for every technique except Character Assassination −15; disenfranchised at ≤ 20. |
| Advance | `strategyEngine.ts:4611-4614`, `:4655-4659` | Rivals regrow +3 before an operative fires; the operative takes the new cycle's only rival strike; the player's later manual rival click is refused. |
| Read | `CouncilView.tsx:1128-1131`; `App.tsx:1586-1595`; `App.tsx:3440-3443` | Council notice and Whisper toast quote the message; the PolityView path is still silent on success; the readiness lines still say ready after the strike is spent. |

- The loop is **real**: seven one-per-cycle strikes at 45 DA each take a 78-influence rival to disenfranchisement and put seven schemes on the ledger (probe H). It is no longer a same-cycle faucet.
- The loop is **not self-explanatory**: the only places the cap is visible are the refusal message and the docs paragraph. The UI never shows the spent state before a click, and the operative's own readiness line contradicts it (probe B/C).
- The engine test mirrors the manual path only; no test covers the readiness badge or the operative-aware call after the stamp is set — the gap Z-101-01 closes.

### What a full PASS would need

- A truthful readiness/cadence line after the stamp is spent (Z-101-01), and a manual rival click that either succeeds or is visibly disabled before the click.
- State Control charges only when the clamp actually moves (Z-101-02).
- The PolityView Zersetzung path reports success and price (Z-101-04).

### Answer to the seat question

| Part of the question | Answer | Basis |
| :-- | :-- | :-- |
| Can a covert operator run a real subversion loop? | **Yes, bounded** — one rival strike and one rival scheme per cycle, 45–95 DA, +3 Shadow; seven cycles from a 78 rival to disenfranchisement in probe H. | probes A, D, H; `propagandaEngine.ts:409-425`, `:569` |
| Is it legible? | **Not yet** — the badge and cadence promise a strike after the cap is spent, and the employed operative pre-empts the player's manual click without saying so beforehand (Z-101-01, Z-101-04). | probes B, C; `civicRolesEngine.ts:581-630`; `PolityView.tsx:2531-2575` |
| Do rival schemes count? | **Yes, once per successful strike** — `schemesExecuted` and `rivalSchemesExecuted` both +1; refused clicks add nothing. | probe A, D; `propagandaEngine.ts:558-571`; `polityEngine.ts:1368-1379` |
| Is the W2-ZERSETZUNG-98-01 exploit sealed? | **Yes on every path probed** — same-cycle spam, operative-then-manual, two operatives, save round-trip, legacy cycle 1. | probes A, B, C, D, H1, H2 |

## Wave-2 task

### W2-ZERSETZUNG-101-01 — Make the spent rival strike visible and the Zersetzer readiness honest

- **Goal:** the one-rival-strike-per-cycle cap can be read before and after the click, and the Zersetzer badge never promises a strike it will not make. No engine rule changes: the guard in `applyZersetzung` and its message stay exactly as they are.
- **Files:**
  - `src/game/civicRolesEngine.ts` — in the `zersetzung` branch of `describeOperativeReadiness` (`:581-630`), after the target and DA checks, return `{ ready: false, targetLabel: 'Rival strike spent this cycle', cycleCostDinarii: cost, techniqueName, targetName }` when `campaign.stats?.rivalStrikeCycle === campaign.cycle`. Leave the other role branches alone.
  - `src/game/civicRolesEngine.test.ts` — cases: (1) after a successful rival strike, `describeOperativeReadiness(c, 'zersetzung')` and the operative-aware call both return `ready:false` with the new label; (2) after `advanceGlobalCycle(c)` they return `ready:true`; (3) a campaign whose stamp is from last cycle stays ready; (4) the other roles and the existing labels are unchanged.
  - `src/components/PolityView.tsx` — `:2531-2539` and the cadence at `:2569-2575` render the spent state (the badge from `readiness.ready`); `:3213` shows the DA price in the button label (`{tech.name} · {tech.costDinarii} DA`), not only in `title`.
  - `src/App.tsx` — the PolityView `onApplyZersetzung` (`:3440-3443`) must show the outcome and the price on success too (toast or a local notice quoting the message plus the DA spent and Shadow +3); keep the failure toast.
  - `src/components/CouncilView.tsx` — `:1072-1132`: when the stamp equals the cycle, show a line "One rival strike per cycle — spent this cycle" and disable Apply for rival targets; clear the notice on cycle change as today.
  - `src/game/saveSystem.ts` + `src/game/saveSystem.test.ts` — default the stamp to `-1` instead of `0` at `:601` (or reject cycle 0), and add a normaliser case: a pre-stamp save at cycle 0 without `rivalStrikeCycle` is allowed its first rival strike once. This closes Z-101-06.
  - `docs/zersetzung-and-propaganda.md:56` — one sentence: the cap is shown on the Zersetzer readiness line and the Council picker, and an employed Zersetzer uses the cycle's rival strike at the start of the cycle.
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/civicRolesEngine.test.ts src/game/propagandaEngine.test.ts src/game/operativeEngine.test.ts src/game/saveSystem.test.ts` → exit 0; the new readiness cases assert `ready:false` with `Rival strike spent this cycle` after a rival strike and `ready:true` after a cycle advance; with the cycle's rival strike spent, stepping a Zersetzer still leaves dinarii, Shadow, schemes and the stamp unchanged (re-run probe C as a test or a case).
  2. `describeOperativeReadiness(c, 'zersetzung', op)` for a campaign with the stamp from an earlier cycle is `ready:true`; the readiness of every other operative role is unchanged.
  3. Source side: `PolityView.tsx:3213` contains the price in the visible label; the PolityView callback `App.tsx:3440-3443` toasts on `res.ok` with the message and the DA/Shadow price; the Council block contains the spent line and disables Apply; `grep -n rivalStrikeCycle src/components` finds both new readers.
  4. `npm run lint` → exit 0. Do not claim the full suite green: three unrelated asset tests are red on this tree per seat 08.
  5. Only the listed files change (plus this task's test file); the guard text and return values in `src/game/propagandaEngine.ts:409-425` are byte-identical after the change.
- **Out of scope:** changing the one-per-cycle rule or its message; making the operative skip the cycle strike; State Control; technique rebalancing; the stage gate in the kernel; the rival-scheme counters.
- **Runner-up (if this slot is taken):** **W2-ZERSETZUNG-101-02 — Make State Control charge only for movement (unchanged from Wave 98).** In `adjustStateControl` (`src/game/propagandaEngine.ts:586-610`) compute `nextControl`, skip alignment/opposition unless `nextControl !== campaign.stateControl`, then add +2 Tyranny/+2 Opposition per +5 moved (and −1/−1 per −5 moved) proportionally to the movement actually applied. Add `src/game/propagandaEngine.test.ts` cases using probe E's numbers: 8 × Tighten at 100 changes neither Tyranny nor Opposition; one +5 from 95 changes both by 2; 8 × Relax at 0 changes neither; returning from the clamp accrues only once. Acceptance: the new cases pass, the existing 24 propagandaEngine cases stay green, `npm run lint` exit 0. Third in line: the rival technique pass (Z-101-03).

## Confidence

- **High** that the fix holds: the guard, stamp and scheme counters were read in `src/game/propagandaEngine.ts:409-425` and `:558-571`; four engine probes (A, D, H1, H2) reproduce the refusal, the single charge and the surviving stamp; the two focused test files pass.
- **High** that the readiness/UI does not know about the cap: the branch at `src/game/civicRolesEngine.ts:581-630` has no `rivalStrikeCycle` read, `grep` over `src/**` finds it only in `propagandaEngine.ts`, `saveSystem.ts` and `types.ts` (plus the one test), and probe B/C print `ready:true` after the strike is spent.
- **High** on the cycle ordering: `advanceGlobalCycle` increments the cycle and then calls `stepOperatives` (`strategyEngine.ts:4659`); probe B shows the operative strike at cycle 2 with the stamp at 2 and the manual click refused.
- **High** on the carried P2s: probe E reproduces the clamp numbers exactly; the drop constant and the PolityView toast/title branches are unchanged lines.
- **Medium** on the 7-cycle clock: probe H is one manual-strike run starting from an artificial 78 influence using the initial campaign; other cycle systems moved influence between strikes (63→56, 47→50, …), so the exact length of the disenfranchisement clock in live play is not predicted here.
- **Medium** on the UI read: `PolityView.tsx` and `CouncilView.tsx` were read at the cited lines and the callbacks followed into `App.tsx`, but no React render was executed.

### Unverified

- No browser, no WebGL, no E2E, no `smoke:verbs`; no React render or click on PolityView/CouncilView. UI claims rest on source reads of the cited lines.
- No full `npm test` and no `npm run lint` run by this seat; only the two focused test files. The seat-08 report's full-suite result (three asset-test failures) was not re-run here.
- No check of every office requirement's text against the docs; only `missionsWon` at `polityEngine.ts:1368-1379` and the list of `minMissions` values read earlier.
- No playthrough from a fresh save to Speculator/Custos Umbrae; the probes force `currentOfficeId` and `vetting.completed` to isolate the Zersetzung engine.
- Did not audit other rival-influence writers (blackmail, gather_intel, events) for bypassing the Zersetzung cap; the cap is scoped to `applyZersetzung` and those are separate verbs.
- Did not verify whether any real save on disk has `cycle: 0` (Z-101-06 is a normaliser probe only).
- Did not re-run the Wave-98 probes; its P2 claims are carried from the unchanged source lines plus this wave's probe E.

Only file written is this report. No app/tests/git changes.
