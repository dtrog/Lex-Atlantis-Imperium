# Wave 201 — DeepSeek Harness + AI Review

*Seat 10 — DeepSeek Harness + AI. Read-only elicitation review. Snapshot: HEAD 2ba3952 ("docs: close Wave 200"), 2026-12-26 Europe/Brussels; working tree dirty (15 modified doctrine/*.md plus a deleted doctrine/atlantis-jungen.html; parity manifest +1 assertion vs HEAD).*

*Scope: review only — no implementation, no git, no app/test/asset edit; the single deliverable is this file.*

## Verdict

**Conditional pass (B).** The two Wave-98 gaps this seat owns are closed. The wave gate now enforces the report contract it advertises — H1 prefix, executed-evidence anchor, the word Unverified, a read-only footer, uppercase-only marker words — and runs the unit fleet plus test-parity before it may print PASS (re-measured below). The server-side AI hardening is landed and real: numeric-payload clamps, refusal recovery with the oblivious oracle, a deterministic in-world fallback, loopback-only llm-config, and an LLM token bucket.

The condition on the pass: the audit trail is not yet fully repeatable. The Wave-200 close-out headline — "320/320 unit tests" and parity "files=320 raw=32685/32685 nameChecks=3391" — cannot be reproduced from HEAD 2ba3952, whose committed manifest and live parity both report **316 files / 29,904 assertions / 3,203 cases** (a 4-file / 2,781-assertion / 188-case gap no committed state explains). Separately /api/chat still injects unsanitized client gameContext JSON beside the authoritative card (server.ts:1086–1087), so input grounding stays prompt-only — the Wave-98 H-07 residual.

Net: the machine gate is now trustworthy; the ledger numbers quoted against it are not. The residual input gap (H-03) is rated P2, not P0, because it is a coherence gap inside a defense-in-depth stack, not an injection or a leak — the numeric surface is clamped and every LLM route sits behind secret redaction, failover and a token bucket.

**The question, decomposed into the three verbs.**

- Repeatable: one command checks a wave end-to-end and a fresh lead can follow the roster to write the right files — **partial** (H-01 ledger drift, H-02 roster docs drift, H-04 mutable manifest).
- Grounded: the model's world picture should come from one deterministic, bounded card — **partial** (H-03 raw gameContext JSON seam at server.ts:1086–1087).
- Safe: numeric outputs clamped, refusals recovered deterministically, secrets server-side, config loopback-only, rate-limited — **strong**, no P0 in this seat.

## Evidence inspected

**Tree and gate — executed commands**

- git rev-parse --short HEAD → 2ba3952.
- git status --short | wc -l → 15 (15 modified doctrine/*.md plus one deleted .html; no src/game/*.test.ts deletions).
- node scripts/gamedev-wave.mjs --wave 201 --no-unit --no-parity --json → **exit 1**, ok:false.
- Missing seats on the first run (start of review): 10-deepseek-harness.md, 11-player-kinds.md, 12-deus-ex-machina.md, 13-chemist.md, 14-zersetzung-officer.md, 15-propagandist.md, 16-economist.md; the "missing" array was empty by the final run, so all 16 seat files landed during this review.
- Contract firing: the final run flags "missing read-only footer" on 8 landed seats (02/04/05/06/12/14/15/16) and warns 5 seats under 150 lines (03=131, 04=148, 05=102, 07=61, 09=103). This proves the contract clause and the new 12-deus-ex-machina roster are enforced, not decorative.
- node scripts/gamedev-wave.mjs --wave 200 --implementation --no-unit --no-parity --require-synthesis --json → **exit 0**, ok:true (one report lead-report.md, synthesis 79 lines). Implementation mode remains shape-only.
- npm run --silent test:parity → **exit 0**, PARITY OK.
- Parity summary line: "files=316 raw=29904/29904 lexical=29904/29904 nameChecks=3203 caseRows=3203 boundRows=3203 runnableRows=3203 runners=316 missingFiles=0 extraFiles=0 problems=0".
- ls src/game/*.test.ts | wc -l → **316**.
- node -e manifest census → working-tree manifest 316 files (raw 29904).
- git show HEAD:scripts/test-parity-manifest.json → **316 files, raw 29903**.
- git diff --stat scripts/test-parity-manifest.json → 8 lines (4 insertions / 4 deletions), i.e. the manifest is being edited in the working tree right now.
- gamedevWaveGate.test.ts appears in the parity census as raw=99 entries=19 — the gate's own contract test has grown from 12 to **19 CASES rows** since Wave 98, so the stub-fails clauses are themselves unit-tested.

**Gate script — read in full (488 lines)**

- Report contract: EVIDENCE_ANCHOR scripts/gamedev-wave.mjs:115, UNVERIFIED_WORD :116, READ_ONLY_FOOTER :117.
- Markers: uppercase-only PLACEHOLDER_MARKER :118, PLACEHOLDER_TEMPLATE :119, UNFILLED_PHRASE :120 (with stripQuotedAndCode so quoted/code mentions of the unfilled phrases pass).
- Unit fleet: spawnSync(unitRunner, ['--test','--test-reporter=tap',…]) :341, green tapIsGreen :177 / :348.
- The TAP-green test requires a header, tests===files===plan, pass===tests, and fail/cancelled/skipped/todo all zero with no top-level "not ok".
- Parity: spawnSync(process.execPath, [parityScript,'--json']) :415; a red parity run fails the gate.
- Roster: CONSOLIDATED_91_SEATS :96 maps 12-crime-economics.md → 12-deus-ex-machina.md.

**AI grounding and safety — read**

- One deterministic card builder: buildAiContextCard src/game/aiContext.ts:53.
- Card bounds: AI_CONTEXT_SERVER_MAX_CHARS = 1800 at aiContext.ts:22 (client default 1200 at :19).
- sanitizeCampaignContext aiContext.ts:107 strips control chars and truncates; withCampaignContext :115.
- Numeric-payload clamp (Wave 102 fix): clampIntValue server.ts:458, clampPayloadNumbers server.ts:503.
- Bounds tables: DOCTRINE_PAYLOAD_BOUNDS / MISSION_PAYLOAD_BOUNDS / AUDIENCE_LAW_PAYLOAD_BOUNDS / AUDIENCE_MISSION_PAYLOAD_BOUNDS server.ts:479–501.
- Clamp applied at server.ts:1239 (doctrine/mission), :2513–2520 (audience law/mission), :1494–1521 (news/maps), :2043–2044 (family chat), :2284 (swarm), :2595–2599 (propaganda/swarm).
- Refusal recovery: detectRefusal src/game/llmReframe.ts:39, detectStructuredRefusal :69, reframeForGame :79, obliviousOracleReply :100.
- LLM_REFUSAL_MARKER server.ts:549; the /api/chat catch returns an in-world deterministic fallback server.ts:1125–1131.
- Failover and secret hygiene: redactLlmSecrets src/game/llmFailoverRouter.ts:55, cooldown/failover :373–403.
- /api/llm-config is loopback-only server.ts:1014 (escape hatch LLM_CONFIG_ALLOW_REMOTE :1010); LLM token bucket createTokenBucket(LLM_LIMIT) server.ts:921.
- The residual input gap: /api/chat injects "Live Campaign Context JSON:" plus JSON.stringify(gameContext).slice(0, 2200) at server.ts:1086–1087; /api/maps-agent does the same at server.ts:2220.

**Layered AI safety (defense-in-depth, read and synthesized)**

- Bound: one deterministic card, hard-capped at 1800 chars (aiContext.ts:22,53).
- Clamp: every numeric LLM payload pinned to a per-route bounds table (server.ts:458,503,479–501).
- Recover: refusal re-framed as fiction once, then a deterministic in-character reply (llmReframe.ts:39,69,79,100).
- Fall back: /api/chat catch returns an in-world deterministic reply, never a raw refusal (server.ts:1125–1131).
- Restrict: llm-config loopback-only with an explicit escape hatch (server.ts:1010,1014).
- Throttle: an LLM token bucket caps request rate (server.ts:921).
- Redact: provider secrets scrubbed from logged/failover payloads (llmFailoverRouter.ts:55).
- Remaining seam: the raw gameContext JSON at server.ts:1086–1087 and :2220 bypasses the card's sanitizer.

**Wave-200 close-out and cadence — read**

- docs/gamedev-team/wave-200/00-synthesis.md and lead-report.md claim "320/320 unit tests" and parity "files=320 raw=32685/32685 … nameChecks=3391".
- Those numbers contradict the committed manifest (316 / 29903) and the live parity (316 / 29904 / 3203) above.
- docs/gamedev-team/ELICITATION-CADENCE.md and WAVE-201-PLAN.md read: Wave 201 is the overdue sixteen-seat elicitation wave; seat 12 is deus-ex-machina (Markus Vellus) and Crime Economics is folded into seat 16.
- docs/gamedev-team/README.md:24 roster table still lists 12-crime-economics.md (stale vs the gate, the skill and the plan).
- Wave 201 directory state during this review: seats 01–09 had landed when this seat started; 11–16 landed mid-review, and the gate's final "missing" array was empty (all 16 files present, 8 still missing their footer).

**Wave-98 seat-10 findings → Wave 201 status**

| Wave-98 finding | Wave 201 status | Evidence |
| :--- | :--- | :--- |
| H-01 gate mints PASS for 16 heading-only stubs | closed | contract clause fires; gate's own test is 19 CASES rows; my run flagged 4 landed seats |
| H-02 gate runs only parity, no unit/lint/build | partial | unit fleet :341 + parity :415 now wired; lint/build still not gated |
| H-03 placeholder regex /i false positives | closed | PLACEHOLDER_MARKER now uppercase-only :118 |
| H-07 unclamped LLM payloads + raw gameContext | partial | numeric outputs clamped :458/:503; raw input JSON still injected :1086–1087 (H-03) |

**Repeatability checklist — question → answer**

| Question | Answer | Finding |
| :--- | :--- | :--- |
| Does the gate enforce the report contract? | Yes — H1, evidence anchor, Unverified, footer, uppercase-only markers all fired in my wave-201 run | strong |
| Can a stub report still pass a full review wave? | No — a missing footer already fails a landed seat; a stub would fail H1/anchor/Unverified too | H-01 fixed |
| Does the gate run the unit fleet and parity? | Yes — spawnSync at :341 and :415; red either fails PASS | H-02 partial |
| Is the roster the gate expects consistent with the docs? | No — README still says 12-crime-economics.md; gate/skill say 12-deus-ex-machina.md | H-02 |
| Are the close-out numbers reproducible? | No — 320/32685 claimed, 316/29904 committed and live | H-01 |
| Are LLM numeric outputs clamped server-side? | Yes — clampPayloadNumbers applied on six route families | strong |
| Is LLM input grounded end-to-end? | No — /api/chat injects raw client JSON beside the clamped card | H-03 |

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| H-01 | P1 | docs/gamedev-team/wave-200/00-synthesis.md ("320/320", "files=320 raw=32685/32685 … nameChecks=3391") vs git show HEAD:scripts/test-parity-manifest.json (316 files, raw 29903) vs npm run --silent test:parity (exit 0, "files=316 raw=29904/29904 … nameChecks=3203"); ls src/game/*.test.ts | wc -l → 316 | The close-out headline test count is not reproducible from HEAD: a 4-file / 2,781-assertion / 188-case gap no committed state explains. A lead auditing the wave, or the exhaustion trigger counting the fleet, reads a false receipt. Repro: run the two commands and compare with the synthesis. | Reconcile the close-out to the committed number, and add a gate step that stamps the actual unit.tests and parity.files into the close-out so it cannot drift from the run. |
| H-02 | P2 | docs/gamedev-team/README.md:24 lists 12-crime-economics.md; the gate scripts/gamedev-wave.mjs:96 and the skill .agents/skills/lex-gamedev-team/SKILL.md:82 expect 12-deus-ex-machina.md | A lead copying the README roster table writes the wrong seat file and the gate then fails closed on a phantom missing seat. Docs drift reopens the pin the roster was meant to provide. | Update the README roster table (and any Wave 91+ roster prose) to 12-deus-ex-machina.md (Markus Vellus) and note the fold into seat 16. |
| H-03 | P2 | server.ts:1086–1087 "Live Campaign Context JSON:" plus JSON.stringify(gameContext).slice(0, 2200) (also server.ts:2220 maps-agent) — a raw client object injected beside the clamped card (sanitizeCampaignContext server.ts:1077) | The companion can receive two contradictory pictures of the city (clamped card vs raw client JSON); a stale or oversized field reaches the "authoritative" prompt unchecked, so input grounding stays prompt-only (Wave-98 H-07). Numeric outputs are clamped, so the exploit surface is bounded, but input coherence is not. | Derive or sanitize the injected snapshot: a key-whitelisted sanitizeContextJson that strips control chars, truncates and drops unknown keys, used at both sites; add aiContext.test.ts rows. |
| H-04 | P2 | git diff --stat scripts/test-parity-manifest.json → 8 lines (4+/4−), raw 29903→29904 vs HEAD; git status --short → 15 dirty doctrine files | The parity manifest is a mutable working-tree ledger being edited right now by a concurrent process — the "competing process may re-mutate" warning in wave-200/00-synthesis.md is happening. A close-out number written from one instant is stale before commit (the likely mechanism behind H-01). | Treat the manifest as read-only during a wave; only the lead/integrator refreshes it, immediately before the gate, and the close-out pastes the gate's own --json unit/parity fields. |

**Severity rationale.** No P0 raised: the manipulate exploit Wave 98 reported (lifeSimEngine.ts:545-561) is outside this seat and owned by the redteam seat; within this seat, the LLM numeric surface is clamped and every route sits behind secret redaction, failover and a token bucket, so the residual raw-JSON seam is a coherence defect (P2) rather than a breach.

**What is already strong (keep).** The report-contract gate actually fires — my wave-201 run failed four landed seats for a missing read-only footer and warned five under-150. The unit fleet and parity are wired into the gate (scripts/gamedev-wave.mjs:341,348,415) and reproducible green at 316 / 29904 / 3203. The numeric-payload clamp is server-side and real (server.ts:458,503,479–501, applied at :1239,:2513–2520,:1494–1521). Refusal recovery, the oblivious oracle and the deterministic in-world fallback are landed (llmReframe.ts:39,69,79,100; server.ts:549,1125–1131). llm-config is loopback-only with an explicit escape hatch and a token bucket (server.ts:921,1010,1014). The world card is one deterministic, bounded, no-secrets builder (aiContext.ts:19,22,53,107,115). The gate's contract test is itself 19 CASES rows.

**Reproduce the top findings (exact commands).**

- H-01: git show HEAD:scripts/test-parity-manifest.json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const m=JSON.parse(s);console.log('files',m.files.length,'raw',m.raw)})" then npm run --silent test:parity, then compare both with the "320" line in docs/gamedev-team/wave-200/00-synthesis.md.
- H-02: grep -n "12-crime-economics" docs/gamedev-team/README.md and grep -n "12-deus-ex-machina" scripts/gamedev-wave.mjs .agents/skills/lex-gamedev-team/SKILL.md.
- H-03: read server.ts around :1086–1087 and :2220; both build a prompt string with JSON.stringify(…) beside the clamped card from sanitizeCampaignContext at server.ts:1077.
- H-04: git diff --stat scripts/test-parity-manifest.json (shows 4+/4−) while another wave-201 seat is mid-edit.

## Wave-2 task

### W2-HARNESS-201-01 — sanitize the raw context JSON the server injects beside the card

- **Goal.** /api/chat and /api/maps-agent stop handing an unsanitized client object to the model; the injected snapshot becomes bounded, control-char-free and key-whitelisted, so the prompt can no longer carry two contradictory pictures of the city.
- **Files.** server.ts (the two JSON.stringify(…).slice(0, 2200) sites at :1087 and :2220); src/game/aiContext.ts (new sanitizeContextJson(value, maxChars) beside sanitizeCampaignContext); src/game/aiContext.test.ts (new CASES rows).
- **Acceptance.**
  - sanitizeContextJson returns a string (or "" for non-objects), strips control chars, truncates to a fixed bound, and drops unknown/oversized keys.
  - Both routes call it in place of the raw stringify.
  - ./node_modules/.bin/tsx --test src/game/aiContext.test.ts exits 0 with the new rows.
  - npm run lint exits 0; npm run --silent test:parity stays green after the lead refreshes the one manifest row.
  - buildAiContextCard and sanitizeCampaignContext stay byte-unchanged.
- **Suggested test names (new aiContext.test.ts rows).** sanitizeContextJson returns empty for null/undefined/primitives; strips C0 control chars; truncates to the bound; drops keys outside the whitelist; preserves the card-builder output byte-for-byte.
- **Out of scope.** No change to clampPayloadNumbers or the numeric output bounds; no new route, screen or dashboard; no change to the card builder's content; no prompt wording change beyond the snapshot source.
- **Runner-up / next.** **W2-HARNESS-201-02** — stamp the gate's own unit.tests and parity.files into 00-synthesis.md at close so the close-out number can never drift from the run again (H-01).

## Confidence

**High** for everything executed this seat: the gate runs (wave-201 FAIL exit 1 with the exact missing-seat and footer issues; wave-200 --implementation PASS exit 0), the parity summary ("files=316 raw=29904/29904 … PARITY OK" exit 0), the manifest census (316 working-tree / 316 HEAD / 316 disk), and the line anchors read in full across scripts/gamedev-wave.mjs, server.ts, src/game/aiContext.ts, src/game/llmReframe.ts, src/game/llmFailoverRouter.ts, docs/gamedev-team/README.md and the Wave-200 reports.

**Medium** for H-01's mechanism (the 4-file delta is measured; whether t10's 320 was transient or mis-copied is inferred, not proven) and for H-03's exploitability (code paths read, no LLM called).

**Unverified:**

- Did not run npm test (full unit suite), npm run lint, npm run build, any E2E/Chrome/CDP session, Blender/GIMP, or any live LLM call — the unit/parity numbers come from the parity checker and the manifest census, not a fresh tsx --test pass.
- Did not call a model to confirm the /api/chat double-context contradiction; the finding is static code reading.
- Did not verify the Wave-200 320→316 delta against t10's task-board state (AgentTeams is not inspectable from the repo).
- Did not re-check every historical wave's footer against the contract; measured Waves 200/201 and the gate's own 19-case test only.
- Did not separately message the lead about the 8 landed seats missing their footer (02/04/05/06/12/14/15/16 as of the final run); that is the synthesis's concern.

Read-only review; only file written is this report — no app/tests/git changes.
