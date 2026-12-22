# Wave 13 — DeepSeek Harness + AI Seat Review

## Verdict
**Conditional pass (C+) — the Wave Kit is real and repeatable; the post-Wave-8 execution skipped it, and the agent-facing truth is split.**

The Wave-8 artifacts still work (`npm run wave:check -- --wave 8 --require-synthesis` → PASS, 9 checked), and `aiContext` is small, bounded and wired on both sides. But four feature waves (Civic Instruments, War Table return, Eugenics theatre, Domus pets) left no wave folders, no seat reports and no `LEARNINGS.md` entries, and the gate passes with one report present. Worse for agents, `CLAUDE.md:9` and `lex-civic-role-design/SKILL.md:19` still tell every agent that the War Table is hidden/rejected while `progressionGuide.ts:194-198`, `App.tsx:2426`, `App.tsx:4002` and `DOCUMENTATION.md:36` say it is live at Magistrate+. Measured `npm test`: 2,173 pass / 0 fail; README says 2,166.

- **Keep:** `lex-gamedev-team` skill + `REPORT_TEMPLATE.md` + `scripts/gamedev-wave.mjs` + disjoint write scopes.
- **Fix first:** agent instructions and counts (W2-TRUTH-01), then the gate roster (runner-up), then the theatre-aware world card.
- **Blocking-grade:** the `wave:check` "exit code" assurance in `LEARNINGS.md:21` is no longer true for wave ≠ 1.

### The seat question, answered
- **Repeatable?** The recipe is; execution is not. Wave 8 passes, but no `docs/gamedev-team/wave-9..12/` directory exists and `LEARNINGS.md` stops at Wave 8 (line 167), so four shipping waves have no recorded review, synthesis or lessons. Wave 13 is the first redteam after Wave 8.
- **Agent/tooling drift?** Yes, at the gate: `scripts/gamedev-wave.mjs:64-70` derives the expected seat list from the files that exist, so `npm run wave:check -- --wave 13` reported PASS with `1 checked · missing: 0`.
- **Docs truth — War Table?** Three agent-facing sources and one in-game heading are stale (`CLAUDE.md:9`, `lex-civic-role-design/SKILL.md:19,165`, `DOCUMENTATION.md:147`); code, the civic guide and `DOCUMENTATION.md:36` agree on the Magistrate+ return.
- **Docs truth — DiceRollOverlay?** Retired and unimported, but `docs/family-relationships.md:342` still lists it as the live dice presentation.
- **Docs truth — counts?** Unit count: measured 2,173, README/DOCUMENTATION freeze say 2,166. Focused E2Es: the art guide's command list has 17 entries and omits `domus-ceremonies.mjs`, which two other docs call the 17th.
- **AI context?** Bounded and safe, but pre-Wave-9: hardcoded "Atlantis, the living 3D city" world line, raw-or-missing view landmark, and no knowledge of War Table availability, Civic Instruments, pets or eugenics.

## Evidence inspected
Read (actual files, not summaries and not prior narration):

- `docs/gamedev-team/README.md` (wave table lines 28–38, gate lines 76–85), `LEARNINGS.md` (ends line 167; no entries after Wave 8), `wave-8/00-synthesis.md` (line 54: no independent fresh review in Wave 8), `wave-8/01-brief.md` (57 lines).
- `.agents/skills/lex-gamedev-team/SKILL.md` (lines 64–77 report contract, line 102 verification gate), `docs/gamedev-team/REPORT_TEMPLATE.md`, `scripts/gamedev-wave.mjs` (full, 170 lines).
- `CLAUDE.md:9`; `DOCUMENTATION.md:34-39,51,146-149`; `README.md:41-49`; `docs/civic-life-and-quarter.md:15,223,289-291,360-366,443-450`; `docs/civic-art-direction.md:310,339,505-531`; `docs/family-relationships.md:342`; `docs/ai-architecture-multi-llm-and-testing.md:1-16,77,177-225,233-262`.
- `.agents/skills/lex-civic-role-design/SKILL.md:19,165` (180 lines total); `.agents/skills/lex-blender-world-art/SKILL.md` (132 lines; no War Table / DiceRollOverlay / wave-count claims).
- `src/game/aiContext.ts` (full, 120 lines); `src/game/aiContext.test.ts:30-115`; `src/game/aiRouteContracts.test.ts:28-50,69-89`; `src/game/progressionGuide.ts:185-235,292-470`.
- `src/game/diceRoll.ts` importers (`src/game/domusCeremony.ts:1`, `src/game/diceRoll.test.ts:3`); `src/components/DiceRollOverlay.tsx` (exists; no importer in `src`).
- `src/App.tsx:631-637,2178,2238-2245,2426,4002`; `src/components/EnvoyDrawer.tsx:31,223`; `CompanionChatDrawer.tsx:131`; `CouncilView.tsx:360`; `SwarmCommandPanel.tsx:200`; `server.ts:35,1044-1055,1867-1902,2366-2437,2605-2642`.
- `tests/e2e/domus-ceremonies.mjs` exists and is untracked.

Commands run and measured results:

- `npm test` → `tests 2173 / pass 2173 / fail 0 / cancelled 0 / skipped 0`, duration 37.4 s. Confirms 2,173 on the current tree.
- `npm run wave:check -- --wave 8 --require-synthesis` → PASS; "reports: 9 checked · missing: 0 · issues: 0"; counted `01-brief.md` as a seat report; warned only `04-outline-lod.md` 490 lines.
- `npm run wave:check -- --wave 13` at ~04:58 (mid-review) → **PASS "reports: 1 checked · missing: 0 · issues: 0"**; the one file was `04-eugenicist-doctrine.md` (135 lines).
- `npm run wave:check -- --wave 13` after this report was written → PASS "reports: 5 checked · missing: 0 · issues: 0"; accepted `09-audio-engineer.md` (115 lines) and this report (92 lines at that moment) with no line warning, and still reported `missing: 0`.
- `ls docs/gamedev-team` → `wave-1, wave-2, wave-3, wave-4, wave-6, wave-7, wave-8, wave-13` — no `wave-5`, no `wave-9..12`.
- `grep -n "^E2E_CHROME_NO_SANDBOX=1 node tests/e2e/" docs/civic-art-direction.md` → 17 lines, 511–527, ending `eugenics-cinematic.mjs`; `domus-ceremonies.mjs` absent.
- `grep -rn "DiceRollOverlay" src --include=*.ts --include=*.tsx` → only the component's own declaration.
- `git status --short`; `git log -1` → `73c8ba8 feat: add eugenics experiments, domus ceremonies, and arena calling boons`.

### Reproduce
```bash
npm test 2>&1 | tail -4                                    # expect tests 2173 / pass 2173 / fail 0
npm run wave:check -- --wave 8 --require-synthesis         # PASS · 9 checked · missing 0
npm run wave:check -- --wave 13                            # PASS · N checked · missing 0
ls docs/gamedev-team                                       # no wave-9..12 directories
grep -n "launches are rejected\|War Table tab is filtered" CLAUDE.md          # hit at line 9
grep -n "Never add conquest" .agents/skills/lex-civic-role-design/SKILL.md    # hit at line 19
grep -n "^E2E_CHROME_NO_SANDBOX=1 node tests/e2e/" docs/civic-art-direction.md | wc -l   # 17
grep -n "World: Atlantis" src/game/aiContext.ts src/game/aiContext.test.ts   # template + pins
grep -n "DiceRollOverlay" docs/family-relationships.md src/components/DiceRollOverlay.tsx
npm run lint 2>&1 | tail -3                                # NOT RUN in this review
```

### What the evidence does not support
- It does **not** support calling the War Table "removed" or "live everywhere": the code gates it by stage (`getAllowedTheatersForStage`), hidden below Magistrate, allowed at Magistrate/domus/hegemon. The old CLAUDE.md wording and a blanket "never siege" skill line are both wrong; neither the civic guide nor the code is.
- It does **not** show a code regression. `progressionGuide.ts:186-210` and `App.tsx` are internally consistent with each other and with `progressionGuide.test.ts`; all drift found here is in instructions, guides, or the gate script.
- It does **not** measure the focused E2Es. "17 pass" is a doc/LEARNINGS claim; only the *list length and membership* were measured here.

## Findings
| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| DSH-01 | P1 | `CLAUDE.md:9`: "The War Table tab is filtered out of the nav … new `siege`/`assassination` launches are rejected." vs `src/game/progressionGuide.ts:194-198` (`base = ['polity', 'world3d', 'wartable', 'council', 'codex', 'skills', 'armory']` at magistrate/domus/hegemon), `src/App.tsx:2426`, `App.tsx:4002`, `DOCUMENTATION.md:36`, `docs/civic-life-and-quarter.md:15,223` | The repo's "current design frame" is the first file every agent reads; an agent will treat the live War Table as a bug and "fix" it away, or refuse valid war work | Rewrite `CLAUDE.md:9` to the stage-gated contract: hidden below Magistrate, live at Magistrate+; point to `progressionGuide.ts:186-210` and civic guide §V; add a rule to update CLAUDE.md when a play surface returns |
| DSH-02 | P1 | `.agents/skills/lex-civic-role-design/SKILL.md:19` "**Never add conquest, invasion, world-map territory, foreign attack, siege or raid content**"; `:165` checklist forbids any duty implying siege | Role design is the active skill for civic work; its doctrine contradicts the restored, stage-gated War Table (`progressionGuide.ts:194-198`, `docs/civic-life-and-quarter.md:362-366`) and would block or mislabel valid work | Scope the ban explicitly to role verbs/duties/cards; add a carve-out: "the War Table and foreign campaigns are live at Magistrate+ and are not a role duty; see progressionGuide + civic guide §V" |
| DSH-03 | P1 | `DOCUMENTATION.md:147` (Stage 3 · magistrate, rendered in-game by Codex) says the War Table "is no longer a campaign nav entry … foreign `siege`/`assassination` launches are rejected" while `DOCUMENTATION.md:36` (Wave 60) says it was restored | A player at Magistrate+ reads the guide for their current stage and is told the tab in front of them does not exist; docs are gameplay per CLAUDE.md | Rewrite only line 147; leave `DOCUMENTATION.md:51` (Wave 45) as history |
| DSH-04 | P1 | `ls docs/gamedev-team` → no `wave-9..12`; `docs/gamedev-team/README.md:37-38` lists row 13 above row 8 and has no 9–12 rows; `LEARNINGS.md` ends at line 167 (Wave 8); `README.md:43` says Waves 9–12 shipped Civic Instruments, War Table return, Eugenics theatre, Domus pets; `DOCUMENTATION.md:34-37` has four full wave entries | Four consecutive feature waves bypassed the team's report → synthesis → LEARNINGS loop; the workflow's memory cannot be replayed and the W13 synthesis has no Wave-12 baseline; nothing records what held/failed for those waves | In `docs/gamedev-team/README.md`, state that Waves 9–12 were lead-only implementation waves; append one dated "Waves 9–12 (retro)" block to `LEARNINGS.md` (outcome, what held, what failed for each); fix the table order |
| DSH-05 | P1 | `scripts/gamedev-wave.mjs:64-70`: for `wave !== 1`, `expected = present.filter(f => f !== '00-synthesis.md')`; live wave-13 runs → PASS with 1 checked then 5 checked, `missing: 0` both times; W8 counted `01-brief.md` as a seat report | A wave with 1 of 10 seats (or only a brief) passes the "gate"; `LEARNINGS.md:21` "turns self-attested completion into an exit code" is false for every wave except 1 | Give the gate an explicit expected roster per wave (or `--expected-seats N`, default 10 for wave ≥ 9); print missing names; keep 01-brief/synthesis out of the count |
| DSH-06 | P2 | `scripts/gamedev-wave.mjs:29-33` `REQUIRED_HEADINGS = ['Verdict', 'Wave-2 task', 'Confidence']` vs `SKILL.md:64-70` five frozen headings; gate line check `:113-115` warns only above 300 lines vs contract 150–250 (`SKILL.md:77`); live wave-13 check accepted 115- and 92-line reports with no warning | A report with no `Evidence inspected` and no `Findings` table passes the gate; 1,200-line walls and 90-line stubs both pass silently | Add `Evidence inspected` and `Findings` to required headings; warn below 150 and above 250 lines (warn first, fail once the wave's own reports comply) |
| DSH-07 | P2 | Measured `npm test` 2,173 pass / 0 fail vs `README.md:43` "brings the suite to **2,166 passing tests**"; `docs/civic-life-and-quarter.md:289` already says 2,173; `DOCUMENTATION.md:34` says 2,166 | The README is the first number a new agent checks against `npm test`; a 7-test gap reads as unsynced or failing tests and invites a false "regression" hunt | Update `README.md:43` to 2,173; state in the same sentence the wave it was measured at |
| DSH-08 | P2 | `docs/civic-art-direction.md:511-527` lists 17 `node tests/e2e/…` commands and omits `domus-ceremonies.mjs`; `:339` says domus-ceremonies is "the 17th focused E2E (2,173 unit tests)"; `docs/civic-life-and-quarter.md:289` says "Focused E2E: 17 pass, including `domus-ceremonies.mjs`"; `README.md:43` says 17; `tests/e2e/domus-ceremonies.mjs` exists | "17" names three different sets: the command list excludes the file the other two say it includes. If the 17 listed pass and domus-ceremonies passes, the real focused count is 18 | Add the `domus-ceremonies.mjs` command to the list, recount (18), correct `:339` to "18th" and `README.md:43` to 18 — or say "17 listed + domus-ceremonies" in the civic guide; never both |
| DSH-09 | P2 | `src/components/DiceRollOverlay.tsx` exists with no importer in `src`; `src/game/diceRoll.ts` still imported by `src/game/domusCeremony.ts:1` and `diceRoll.test.ts:3`; `docs/family-relationships.md:342` lists "Deterministic dice presentation → `src/game/diceRoll.ts`, `src/components/DiceRollOverlay.tsx`"; `docs/civic-life-and-quarter.md:291` says the component is retired | Readers of the family-relationships doc trust a retired overlay as the live dice presentation; the live owner (Domus ceremony ledger) is undocumented there | Change the row to `src/game/domusCeremony.ts` (Domus ledger) and mark `DiceRollOverlay.tsx` retired (or delete it in an implement wave); keep `diceRoll.ts` as the pure roll helper |
| DSH-10 | P2 | `src/game/aiContext.ts:84` always emits `World: Atlantis, the living 3D city (Civic Quarter & Palatium). Current view: ${opts.landmark \|\| '3D Atlantis'}`; `CompanionChatDrawer.tsx:131`, `CouncilView.tsx:360`, `SwarmCommandPanel.tsx:200` call `buildAiContextCard(campaign)` with no landmark; `EnvoyDrawer.tsx:223` passes raw `activeTheater` though `aiContext.ts:27` documents "friendly landmark name"; `wartable` is an allowed theatre at Magistrate+ (`progressionGuide.ts:194-198`) | Every voice says the player is in the 3D city (or, for Envoy, `Current view: wartable`) even when the player is on the War Table; the model contradicts the screen | Pass a human view label (theatre → label map shared with the nav) or omit "Current view" when unknown; only assert the 3D city when the view is `world3d`; update the pinned tests |
| DSH-11 | P2 | Card fields `aiContext.ts:83-93` are stage/cycle/dominance/office/role/duty/trial/moral ledger/recent act/guided step; no Civic Instruments (research, licensing, trade), no War Table availability, no Domus pets/dosing, no eugenics; `getGuidedNextStep` (`progressionGuide.ts:292-470`) never returns `wartable`; `aiContext.test.ts:33,59,87` pin "Atlantis, the living 3D city" / "Civic Quarter & Palatium" | Post-Wave-8 systems are invisible to the AI, so the "grounded" voice cannot answer "what war options do I have?" at Magistrate+ and keeps steering play into the city; the tests lock the drift in | Add a `Surface:` line computed from `getAllowedTheatersForStage(campaign.stage)` (e.g. "War Table available"), a one-line civic-instruments/pets availability line, and update the pinned tests; keep the card under the 1800-char server clamp |
| DSH-12 | P2 | `.agents/skills/lex-gamedev-team/SKILL.md:102` prescribes `E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/<focused>.mjs` vs `LEARNINGS.md:27-30` (SWIFTSHADER=1 disables ink outlines, shadows, ACES, PMREM, fog, point lights; art score measured that fallback tier) and W6–W8 verification on the default GPU path | An agent following the active skill measures the fallback rendering tier and can accept a visual result that differs on the GPU players use | Make the default GPU path the gate command; list `SWIFTSHADER=1` only as an explicit fallback with the "screenshots not authoritative for lighting/outlines" caveat |
| DSH-13 | P3 | `README.md:43` "Wave 9–12" vs `DOCUMENTATION.md:34-37` "Wave 59/60/61/62"; `DOCUMENTATION.md:39` is the only row whose title says "Wave 57 — Wave 8"; no mapping table | Searches for "Wave 10" hit two different histories; "how many waves" is unanswerable without reading both files | Add a "Team wave ↔ feature wave" mapping table at the top of `docs/gamedev-team/README.md` (8 → 57, 9 → 59, 10 → 60, 11 → 61, 12 → 62, 13 → next) |

### Drift at a glance (source → what it says → what the tree says)
| Source | Claims today | Tree says | Verdict |
| :--- | :--- | :--- | :--- |
| `CLAUDE.md:9` | War Table filtered out; new siege/assassination launches rejected | `wartable` in the allowed list at Magistrate+ (`progressionGuide.ts:194-198`); view mounted at `App.tsx:4002` | Stale (DSH-01) |
| `DOCUMENTATION.md:147` | Stage 3 · magistrate: War Table no longer a nav entry | Same file `:36` (Wave 60): restored at Magistrate+ | Stale (DSH-03) |
| `lex-civic-role-design/SKILL.md:19,165` | Never add siege/raid content | War is live from Magistrate+; role duties never include it | Overbroad (DSH-02) |
| `docs/family-relationships.md:342` | DiceRollOverlay is the dice presentation | Component unimported; `domusCeremony.ts` ledger owns the rings | Stale (DSH-09) |
| `README.md:43` | 2,166 pass / 17 focused E2Es | Measured 2,173 pass; command list has 17 entries without domus-ceremonies | Stale count (DSH-07/08) |
| `docs/civic-art-direction.md:339` vs `:511-527` | Domus is the 17th focused E2E | The 17 listed exclude it; 18 with it | Self-contradiction (DSH-08) |
| `docs/gamedev-team/README.md:37-38` | Wave table goes 13 → 8 | No 9–12 rows, dirs or LEARNINGS entries | Gap (DSH-04) |
| `scripts/gamedev-wave.mjs:64-70` | `expected` derived from present files (wave ≠ 1) | 1-of-10 report passes; brief counted | Gate hole (DSH-05) |
| `LEARNINGS.md:21` | `wave:check` turns self-attestation into an exit code | True only for wave 1 | Overclaim (DSH-05) |
| `src/game/aiContext.ts:84` | World is the living 3D city; view optional | War Table is a live theatre at Magistrate+ | Frozen at Wave 2 (DSH-10) |
| `src/game/aiContext.test.ts:33,59,87` | Pins "living 3D city" / "Civic Quarter & Palatium" | Same | Locks drift (DSH-11) |
| `lex-gamedev-team/SKILL.md:102` | Verify with `SWIFTSHADER=1` | `LEARNINGS.md:27-30`: fallback tier; W6–W8 used default GPU | Contradiction (DSH-12) |

### What is strong (keep)
- **The kit itself holds.** `SKILL.md` (skill + read-first list + report contract), `REPORT_TEMPLATE.md`, `scripts/gamedev-wave.mjs` and shared-task write scopes are a repeatable recipe; Wave 8 still passes the gate and its reports sit in the 150–300-line band.
- **Honest limits are recorded.** `LEARNINGS.md:27-30` (SwiftShader rendering caveat), `:155-167` (what held, what failed) and `wave-8/00-synthesis.md:54` ("no independent fresh review") are the right behaviour and were the basis for this review.
- **`aiContext` is small and safe.** Deterministic template (`aiContext.ts:52-99`), `maxChars` clamp 240–2400 (`:59`), server-side `sanitizeCampaignContext` clamp at 1800 (`:102-105`) applied on all four LLM routes, regression tests pin the card and the route contract. DSH-10/11 are additive, not a rewrite.
- **Guides that were updated are accurate.** `docs/civic-life-and-quarter.md:15,223,360-366` and `DOCUMENTATION.md:36` correctly describe the Magistrate+ War Table; `src/game/progressionGuide.ts` implements it; `progressionGuide.test.ts` covers it.
- **The wave-13 seats that exist are on contract.** `04-eugenicist-doctrine.md` (135 lines), `06-art-director.md` (151), `08-programmer.md` (161), `09-audio-engineer.md` (115) pass the gate's mechanical checks (heading + Wave-2 task + local links).

### Checked, no drift found
- `docs/ai-architecture-multi-llm-and-testing.md` never mentions `aiContext` / world card, so nothing stale there; its War Table mentions (lines 77, 205, 225) predate the stage gate and are silent on when it is available — a P3 docs nit for the civic guide owners, not a claim conflict.
- `.agents/skills/lex-blender-world-art/SKILL.md` has no War Table / DiceRollOverlay / wave-count claims.
- `server.ts` route wiring for `campaignContext` is consistent; no missing `withCampaignContext` call found on the four routes.

## Wave-2 task
### W2-TRUTH-01 — Re-ground the agent-facing truth on the post-Wave-10 tree and lock it with a docs-truth test
- **Goal:** A new agent reading `CLAUDE.md`, the civic-role skill, README and the guides gets one consistent, current story: War Table live at Magistrate+ (hidden below), 2,173 unit tests, 18 focused E2Es including `domus-ceremonies.mjs`, `DiceRollOverlay` retired. A unit test fails on regression instead of another wave of prose edits.
- **Files (7, all prose except the new test):**
  - `CLAUDE.md:9` — replace the "filtered out of nav / launches are rejected" paragraph with the stage-gated contract (follow `progressionGuide.ts:186-210` + `docs/civic-life-and-quarter.md` §V).
  - `.agents/skills/lex-civic-role-design/SKILL.md:19,165` — scope the "never add conquest…" ban to role verbs/duties, add the Magistrate+ War Table carve-out.
  - `DOCUMENTATION.md:147` — rewrite the Stage 3 paragraph; leave historical wave rows alone.
  - `README.md:43` — 2,166 → 2,173; 17 → 18 focused E2Es.
  - `docs/civic-art-direction.md:339,511-527` — add the `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/domus-ceremonies.mjs` command; recount and fix the ordinal/statement.
  - `docs/family-relationships.md:342` — dice presentation owner → `src/game/domusCeremony.ts` ledger; mark `DiceRollOverlay.tsx` retired.
  - `src/game/docsTruth.test.ts` (new) — the lock.
- **Suggested shape of the test** (read files with `readFileSync(join(process.cwd(), ...))` like `docs.test.ts`; keep it under 120 lines, no new dependencies):
  1. `CLAUDE.md` contains neither `launches are rejected` nor `War Table tab is filtered out of the nav`; and it names `progressionGuide.ts`.
  2. `getAllowedTheatersForStage('magistrate')` includes `wartable`; `getAllowedTheatersForStage('citizen')` does not.
  3. The `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/` command list in `docs/civic-art-direction.md` has length 18 and includes `domus-ceremonies.mjs`; every listed file exists on disk.
  4. The stated focused-E2E total in `README.md` equals that list length (parse `18 focused E2Es` or export a constant).
  5. `docs/family-relationships.md` does not list `DiceRollOverlay` as a live owner.
  6. The role-design skill's ban line is scoped (matches `role verb`).
- **Acceptance:**
  - `npm test` passes and the printed count equals the number stated in `README.md:43` and `docs/civic-life-and-quarter.md:289` (2,173 at the freeze; update both together if the new test changes it).
  - `npm run lint` clean.
  - `npm run wave:check -- --wave 13 --require-synthesis` still PASS after the synthesis lands.
  - Each of the six assertions is shown to fail against a deliberate one-line mutation during review (or at least the gate item 3 is).
- **Out of scope:** no product-code changes, no E2E edits, no edits to historical `DOCUMENTATION.md` wave-table rows (Wave 45 line 51 stays as history), no edits to `docs/ai-architecture-multi-llm-and-testing.md` War Table history, no gate-script change (runner-up below).
- **Runner-up / next:**
  1. `W2-WAVE-01` — harden `scripts/gamedev-wave.mjs`: expected seat roster for wave ≥ 9 (or `--expected-seats`, default 10), require the two missing headings (`Evidence inspected`, `Findings`), warn outside 150–250 lines, exclude `01-brief.md` from the seat count. Add a fixture test for a 1-report wave failing.
  2. `W2-AI-01` — theatre-aware world card (DSH-10/11): human view label instead of `3D Atlantis`/`wartable`, `Surface:` availability line from `getAllowedTheatersForStage`, Civic Instruments/pets availability; update `aiContext.test.ts:33,59,87` and `aiRouteContracts.test.ts`.

### Why this task, and why the others wait
- Highest blast radius per edit: DSH-01/02/03 are read by every agent and shown to every player at the active stage; the correction is text plus one test.
- Durable without code risk: a `docsTruth.test.ts` turns the prose fixes into a failing test, so the next implement wave cannot quietly re-stale them; no gameplay file is touched.
- Small: 7 files, all prose except the new unit test; `npm test` + `npm run lint` are the only gates, so it fits an implement wave without an E2E budget.
- `W2-WAVE-01` is second on purpose: it changes tooling behaviour and needs its own fixture test; bundling it with prose edits would mix acceptance criteria.
- `W2-AI-01` is third because it shares the same theatre truth (`getAllowedTheatersForStage`) and its pinned tests; it is a product change that belongs in its own wave with a route-level check.

## Confidence
**High** on every `file:line` claim and on the measured results (`npm test` 2,173/0; wave-8 gate PASS 9; wave-13 gate PASS 1 → 5). **Medium** on the E2E count correction (18): the count of *listed commands* and the omission of `domus-ceremonies.mjs` are verified; whether all 18 E2Es pass right now was not verified here.

**Unverified (not run):**
- Any E2E (`node tests/e2e/*.mjs`, the focused list, or `run-e2e.mjs`) — no browser/WebGL session opened; the "17 pass / including domus-ceremonies" statement is read from `docs/civic-life-and-quarter.md:289` and LEARNINGS, not re-measured.
- `npm run lint` and `npm run build` — not run in this read-only review.
- The 2,166 figure in `DOCUMENTATION.md:34` was not independently re-run at the Wave 62 freeze; only the current tree was measured (2,173).
- No DeepSeek Harness runtime/plugin/profile check was performed; the "DSH" findings DSH-01..13 are repository-truth findings, not DSH-product findings. The DSH runtime tools (blender_*, workflow) were not used.
- Docs were audited by targeted grep/read, not a full sentence-by-sentence pass of every `docs/*.md`; other stale claims may exist.
- `docs/gamedev-team/wave-13/` was still being written by other seats during this review; the 1-report and 5-report gate results are snapshots, not the final wave state.
- The content of the other wave-13 seat reports was not audited (only their existence, line counts and gate status); the Wave-8 report bodies were consulted only for gate mechanics and synthesis claims.
- No live LLM provider (Gemini / OpenAI / Comfy) was called, so nothing here says how the card reads to a real model or which provider fails over; DSH-10/11 are static-template findings.
- `docs/ai-architecture-multi-llm-and-testing.md` was not checked line-by-line for numeric or route drift beyond the greps listed under Evidence inspected.

**Read-only footer:** only file written is this report (`docs/gamedev-team/wave-13/10-deepseek-harness.md`); no app, test, other doc or git edits.
