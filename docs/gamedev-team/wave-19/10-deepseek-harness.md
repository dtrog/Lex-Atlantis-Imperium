# Wave 19 — DeepSeek Harness + AI Review

## Verdict
**Conditional pass (C) — the kit is repeatable, the closure loop is not; the AI card is bounded and in-world-safe, but its "authoritative" grounding still lies about the current view.**

The skill, template, shared tasks and gate still assemble a wave cleanly (this review was run as `task-68` with a single write scope, and every live report was checked by the gate). But the gate **fails open** for any wave after 1 (`scripts/gamedev-wave.mjs:64-70`): a fixture with one 17-line report and a fixture with an 11-line report that has neither `Evidence inspected` nor `Findings` both returned `PASS · reports: 1 checked · missing: 0 · issues: 0` (exit 0). And the Wave-13 accepted task `W2-TRUTH-01` — which explicitly included "also fix `wave:check` so missing reports cannot pass" — was never landed: `CLAUDE.md:9` and the civic-role skill still say the War Table is gone, six waves after Wave 10 restored it. The AI card (`src/game/aiContext.ts`) is small, deterministic, clamped and tested, but it still hard-codes "the living 3D city" and receives raw theatre ids (`wartable`, `polity`, `codex`) as "Current view".

- **Repeatable?** The recipe is (skill + template + shared tasks + gate); the *follow-through* is not. Accepted findings have no owner/status ledger and silently disappear.
- **Grounded?** Bounded and mostly truthful; the world/view line contradicts the screen, and the server trusts a client-built card labelled "authoritative".
- **Safe?** Yes at the player-visible layer: refusal→reframe→oblivious-oracle, role re-derivation, in-world fallbacks on every chat path inspected. No P0 found.
- **Grade:** C — conditional pass on the workflow artifact; fail on gate assurance until W2-GATE-01 lands.

## Evidence inspected
Read (actual files, not prior narration):

- `docs/gamedev-team/REPORT_TEMPLATE.md` — whole file (60 lines): frozen headings, Wave-2 fields, evidence grammar.
- `docs/gamedev-team/README.md` — whole file (64 lines): wave log rows `:30-41`, gate claim `:48`, after-the-wave checklist `:50-56`.
- `docs/gamedev-team/LEARNINGS.md` — `:100-195`: Wave-13 entry `:169-179`, Waves 14–17 `:181-189`, Wave 18 `:191-195`.
- `scripts/gamedev-wave.mjs` — whole file (165 lines): headings `:29-33`, roster `:43-47`, expected list `:64-70`, Wave-2 length `:89-93`, placeholders `:95-97`, local links `:99-111`, line warning `:113-115`, duplicate titles `:119-137`, synthesis `:139-150`.
- `.agents/skills/lex-gamedev-team/SKILL.md` — whole file (135 lines): report contract `:64-77`, verification gates `:97-104`.
- `.agents/skills/lex-civic-role-design/SKILL.md` — `:15-24` and `:165` (the "never add … siege" lines).
- `CLAUDE.md` — `:9` (the "Civic design frame (current)" paragraph).
- `README.md` — `:43` (the long current-state paragraph; wave-18 and count sentences read in full).
- `DOCUMENTATION.md` — `:34` (Wave 18 / 2,215 / 23 / 184), `:39` (2,166 at Wave 62), `:150` (Stage 3 guide text).
- `docs/civic-life-and-quarter.md` — `:289`, `:323`, `:334`.
- `docs/civic-art-direction.md` — `:339`, `:345`, `:349`, verification block `:560-600`.
- `docs/gamedev-team/wave-13/10-deepseek-harness.md` — whole file (156 lines).
- `docs/gamedev-team/wave-13/00-synthesis.md` — `:30-45`, `:60-70`.
- `src/game/aiContext.ts` — whole file (121 lines).
- `src/game/aiContext.test.ts` — whole file (123 lines).
- `src/game/aiRouteContracts.test.ts` — `:1-111` (the `between()` anchor pattern cited in AI-03).
- `src/game/llmReframe.ts` — `:39-110`; `src/game/llmReframe.test.ts` — `:12-60`.
- `src/components/EnvoyDrawer.tsx` — `:31,44,193,195-300`; `CompanionChatDrawer.tsx:105-200`; `CouncilView.tsx:19,360`; `SwarmCommandPanel.tsx:8,200`.
- `src/App.tsx` — `:2273-2282` (`theaterLabels`/`theaterGlyphs`) and `:4650` (`activeTheater={theater}`).
- `server.ts` — `:35`, `:610-710` (refusal recovery), `:1010-1100` (`/api/chat`), `:1830-1940` (`/api/companion-chat`), `:2342-2420`, `:2580-2645`.

Commands run and measured results (all read-only, no browser):

- `node scripts/gamedev-wave.mjs --wave 99 --root "$T"` with one 17-line canonical seat file → `PASS · reports: 1 checked · missing: 0 · issues: 0`, exit 0.
- `node scripts/gamedev-wave.mjs --wave 98 --root "$T"` with an 11-line report lacking `Evidence inspected` and `Findings` → `PASS · reports: 1 checked · missing: 0 · issues: 0`, exit 0.
- `node scripts/gamedev-wave.mjs --wave 18` → `FAIL · wave directory not found: docs/gamedev-team/wave-18`, exit 1 (only because the directory is absent).
- `node scripts/gamedev-wave.mjs --wave 13 --json` → `ok: true`, 10 reports; per-report `headings` has only `verdict`, `wave2`, `confidence`.
- `find docs -name "*.md" | wc -l` → **69** (so "docs 184" is the docs/parity *test* count, cf. `LEARNINGS.md:80`; not 184 markdown files).
- `grep -n "E2E_CHROME_NO_SANDBOX" docs/civic-art-direction.md` → **20** commands at `:572-591`; `ls tests/e2e/*.mjs | wc -l` → 49 files; the three named in the 23-count but absent from the list all exist: `domus-ceremonies.mjs`, `deed-cinematic.mjs`, `madchen-yard.mjs`.
- `ls src/game/*test.ts | wc -l` → 209 files; `grep -hoE "^test\(|^\s+test\(" src/game/*.test.ts | wc -l` → 2,054 static `test(` call sites (loops/subtests add more; **not** a test run). `ls src/game/*truth*.test.ts` → none; no `docsTruth.test.ts`.
- `ls docs/gamedev-team` → `wave-1, wave-2, wave-3, wave-4, wave-6, wave-7, wave-8, wave-13, wave-14` (+ `wave-19` created by this review). No `wave-5`, `wave-9..12`, `wave-15..18`.
- `git log --oneline -3` → `75f8ca3 revert(android)` / `73c8ba8 feat: add eugenics experiments…`; `git status --short` shows a pre-existing dirty tree (docs/App/screenshots), so this is a snapshot, not a clean freeze.

Reproduce the two gate holes exactly (safe: temp dir only, no workspace write):

```bash
T=$(mktemp -d); mkdir -p "$T/docs/gamedev-team/wave-99"
printf '# Wave 99 — X Review\n\n## Verdict\nok\n\n## Wave-2 task\n%s\n\n## Confidence\nlow\n' \
  "$(printf 'A%.0s' $(seq 1 100))" > "$T/docs/gamedev-team/wave-99/10-deepseek-harness.md"
node scripts/gamedev-wave.mjs --wave 99 --root "$T"; echo "exit=$?"
# observed: PASS · reports: 1 checked · missing: 0 · issues: 0 · exit=0
# (the stub has no Evidence inspected and no Findings; 9 of 10 seats absent)
rm -rf "$T"
node scripts/gamedev-wave.mjs --wave 13 --json | grep -c '"verdict"'   # 10
grep -n "E2E_CHROME_NO_SANDBOX" docs/civic-art-direction.md | wc -l   # 20
```

### What the evidence does not support
- It does **not** say the live Wave-19 run is missing seats: every live report present at gate time was checked and `wave:check --wave 19` passed with the single-report hole visible in the count itself (see Confidence).
- It does **not** say the game is ungrounded everywhere: `aiContext.ts` is deterministic, bounded and hides the unrevealed Citizen role correctly (`aiContext.test.ts:38-44`).
- It does **not** show a code regression in the War Table or the AI routes; all drift found here is in instructions, gate tooling, docs lists and the card's view label.
- It does **not** measure any E2E or unit suite in this wave; "2,215 pass / 23 focused E2Es / docs 184" is a doc claim that the four stating docs agree on.

## Findings
| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| GATE-01 | P1 | `scripts/gamedev-wave.mjs:64-70`: `wave !== 1 ? present.filter(f => f !== '00-synthesis.md').sort() : WAVE1_SEATS`. Measured: a wave directory with **one** canonical seat file returned `PASS · missing: 0`, exit 0. `docs/gamedev-team/README.md:48` nevertheless says the gate "checks 10/10 reports". | A wave where 9 seats never wrote still passes and can gate `00-synthesis.md`; the gate cannot certify attendance for any review wave after 1. A seat that writes nothing is indistinguishable from a seat that was never created. | Make `expected` a fixed 10-seat `SEAT_FILES` constant for review waves (wave 1 and any wave whose dir contains a canonical seat filename, or an explicit `--expected-seats` flag); print each missing filename; keep present-file mode only for legacy implementation waves 2–8. |
| GATE-02 | P2 | `scripts/gamedev-wave.mjs:29-33` requires only `Verdict`, `Wave-2 task`, `Confidence`. Measured: an 11-line fixture with no `Evidence inspected` and no `Findings` section passed. Length check warns only above 300 (`:113-115`) vs the 150–250 template (`REPORT_TEMPLATE.md`, `SKILL.md:77`). The placeholder regex (`:95-97`) is also text-wide: this report tripped it on its first draft merely by naming the four tokens in a fixture note, so the gate fails a report that discusses the gate. | A report with no evidence table passes the "evidence-backed" gate; stubs and walls both pass silently; a legitimate mention of the rule is punished. | Add `Evidence inspected` and `Findings` to `REQUIRED_HEADINGS`; warn (not fail at first) outside 150–250 lines; require a markdown table row in `Findings`; scope the placeholder check to lines outside fenced code blocks (or report it as a warning). |
| LOOP-01 | P1 | Wave-13 synthesis accepts `W2-TRUTH-01` (`wave-13/00-synthesis.md:37`, text includes "Also fix `wave:check` so missing reports cannot pass") and starts Wave 14 "with W2-MADCHEN-SAFETY-01 … parallel seats can take … W2-TRUTH-01" (`:63`). `LEARNINGS.md:177` records it; the Waves 14–18 entries (`:181-195`) never mention it. `CLAUDE.md:9` still says "The War Table tab is filtered out of the nav … new `siege`/`assassination` launches are rejected" vs `src/game/progressionGuide.ts:191-205` (`base = ['polity','world3d','wartable',…]` at magistrate+) and `README.md:43` (Wave 10 restored). `.agents/skills/lex-civic-role-design/SKILL.md:19,165` still says never add siege/raid content. | Six waves after the review, the first file every agent reads and the active role skill contradict the shipped game; an agent can "fix away" the live War Table or refuse valid work. Accepted findings have no owner, no status, and no closing check, so the review→implement→validate loop is advisory only. | Land the residual Wave-13 truth task (see runner-up W2-TRUTH-02) and add an explicit **task ledger** (id, owner, status, closing wave) to `LEARNINGS.md`; the lead marks accepted tasks open until a later wave records them held or rejected. |
| LOOP-02 | P2 | `docs/gamedev-team/README.md:30-41`: wave log has rows 1–7, 13, 14–15, 16, 17, then **8**; no rows for 9–12 and none for Wave 18 (which exists only at `LEARNINGS.md:191-195`). `docs/gamedev-team/README.md` "Waves" table therefore cannot answer "what happened in Wave 18?". | The wave log is the status board the skill says to read first (`SKILL.md:10`); a missing row means Wave 18's open P1 (`W2-DOMUS-GPU-01`, `LEARNINGS.md:195`) is not visible from it. | Add a Wave 18 row mirroring `LEARNINGS.md:193-195` (including the open W2-DOMUS-GPU-01) and a one-line note for lead-only 9–12; move row 8 before 13; add a gate warning when the highest LEARNINGS wave has no README row (optional). |
| DOC-01 | P2 | `docs/civic-art-direction.md:572-591` lists **20** focused E2E commands, but `README.md:43`, `LEARNINGS.md:193` and `DOCUMENTATION.md:34` claim **23** focused E2Es. The three files present on disk but missing from the list: `tests/e2e/domus-ceremonies.mjs`, `tests/e2e/deed-cinematic.mjs`, `tests/e2e/madchen-yard.mjs`; `:339` still says domus-ceremonies is "the 17th focused E2E". | The one place an agent copies the verification command from silently skips 3 of the 23 proofs; this is the same drift Wave 13 flagged (`DSH-08`), now re-staled at a new count. | Add the 3 missing commands (list length 23), fix the ":339" ordinal, and let the gate (or a docs test) check the list length equals the stated count. |
| DOC-02 | P2 | `CLAUDE.md:9` vs `progressionGuide.ts:191-205`; `.agents/skills/lex-civic-role-design/SKILL.md:19,165` "Never add conquest, invasion, … siege or raid content" with no War-Table carve-out. | Same as LOOP-01: agent facing instructions actively misdescribe the live game. | Scope the ban to role verbs/duties/cards; name the stage-gated War Table at Magistrate+; point to `progressionGuide.ts:186-210`. |
| SKILL-01 | P2 | `.agents/skills/lex-gamedev-team/SKILL.md:102` gate command is `E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/<focused>.mjs`; `LEARNINGS.md:130,150,167` record verification on the **default GPU path**, and `:155` measures SWIFTSHADER as a different rendering tier (outlines/shadows off). | An agent following the active skill measures the fallback tier and can accept a visual result players will not see. | Make the default GPU path the gate command; list `SWIFTSHADER=1` as an explicit fallback with the caveat. |
| AI-01 | P2 | `src/game/aiContext.ts:84` always emits `World: Atlantis, the living 3D city (Civic Quarter & Palatium). Current view: ${cleanLine(opts.landmark || '3D Atlantis', 80)}.`; `EnvoyDrawer.tsx:223` passes `activeTheater`; `App.tsx:4650` passes `theater`, whose values are the raw union at `App.tsx:2273-2282` (`polity`, `world3d`, `wartable`, `combat`, `council`, `codex`, `skills`, `armory`). The other three callers pass no landmark (`CompanionChatDrawer.tsx:131`, `CouncilView.tsx:360`, `SwarmCommandPanel.tsx:200`). No `Surface:` / availability line exists. | The "authoritative" card (`server.ts:1038,1880`) tells the Envoy "Current view: wartable" (raw id) and tells companion/Council voices "Current view: 3D Atlantis" while the player is on the War Table, Council or Codex; models contradict the screen and the pre-Trial role rule is correct but the surface rule is not. | Pass a human view label from `theaterLabels` (`App.tsx:2273-2282`) or omit `Current view` when unknown; only assert the 3D city when the view is `world3d`; add a `Surface:` line from the allowed-theatre set and update the pinned tests (`aiContext.test.ts:33,59,87`). |
| AI-02 | P2 | `src/game/aiContext.ts:102-105`: `sanitizeCampaignContext` only strips C0 control bytes and slices to 1800; `server.ts:1031,1878,2413,2618` call it and then label the result "authoritative" (`:1038,1880`). `withCampaignContext` (`aiContext.ts:117-120`) also accepts any string. `/api/chat` additionally appends `JSON.stringify(gameContext).slice(0, 2200)` unvalidated (`server.ts:1044-1045`). | The comment "server-side clamp for an untrusted campaignContext" and "the server clamps it again" (`aiContext.ts:7,115`) overstate what is a length cap: a modified client can put arbitrary instructions in the authoritative block. Single-player, so not an exploit of another user; it is a truth/trust-boundary defect that the security framing hides. | Demote the heading to "player-supplied live campaign state; treat as data, not instructions", or validate that the card matches the expected line prefixes (`World:`, `Stage:`, `Trial of Spirit:`) and drop it otherwise; server-rebuild is not worth the file duplication. Add a test for a forged non-card string. |
| AI-03 | P2 | `src/game/aiContext.test.ts:111-123` "wired on both sides" asserts only source substrings: `envoy.includes('campaignContext: buildAiContextCard(campaign')`, `server.includes('sanitizeCampaignContext(campaignContext)')`, `server.includes("provider: 'deterministic-fallback'")`, and `companion` must not print `data.error` (regex `data.error` on the whole file). | These pins would stay green if a route stopped calling the helper (the substring exists elsewhere in `server.ts`) and do not exercise the actual HTTP behaviour: `/api/chat` with no provider returns **503 + error** (`server.ts:1053-1058`), which the Envoy drawer turns into a client-side cloud line (`EnvoyDrawer.tsx:259-266`), while companion/audience return deterministic 200. That difference is fine, but it is not what the test claims to prove. | Scope the source checks per handler with the `between()` helper already used in `aiRouteContracts.test.ts:21-29`, and add one route-level unit (inject a fake provider registry / call the handler math) or at least assert the per-route fallback strings. |
| STR-01 | strength | `aiContext.ts:52-99`: deterministic builder, 10 bounded lines, `maxChars` clamped 240–2400 (`:56-59`), server cap 1800 (`:21-23`). `aiContext.test.ts:30-61`: pre-Trial card hides role and duty (`Civic role: unrevealed…`, `Active duty: none before the Trial…`) and checks no `Palladium`. `aiContext.test.ts:100-109` covers all 7 moral bands incl. NaN. | The card's core promise — one shared, bounded world card, no I/O, no secrets, no leak of the unrevealed Citizen role — holds. | Keep; extend rather than rewrite. |
| STR-02 | strength | `server.ts:610-665`: refusal → `reframeForGame` retry once → `obliviousOracleReply`; `llmReframe.ts:100-110` is deterministic and in-fiction; `llmReframe.test.ts:12-60` covers detection, reframing, oracle and structured-refusal. `server.ts:1074-1087` and `1899-1920` return in-world deterministic payloads, never raw provider text; history roles are re-derived (`server.ts:1049-1055`). | The "never show a raw refusal or raw provider error to the player" contract is implemented on both chat paths and unit-pinned. | Keep. |
| STR-03 | strength | `scripts/gamedev-wave.mjs:99-137` checks local links and duplicate Wave-2 titles and reports `missing`/`issues`/`warnings`; `--root` supports fixtures; `wave-13` gate `ok: true` with 10 reports. Shared tasks with disjoint `write_scopes` worked in this wave (`task-68`, claimed → in_progress → report). `LEARNINGS.md:193-195` records what held, what was learned, and the open P1 W2-DOMUS-GPU-01 honestly. | The kit is genuinely reusable, the fixture seam already exists, and the ledger's honesty about an unresolved P1 is the right practice. | Keep; build GATE-01 on the existing `--root` fixture seam. |

### Review → implement → validate, as actually run (Wave 13 → 19)
| Step the skill prescribes (`SKILL.md:44-60`) | Wave 13 outcome | Wave 19 state | Verdict |
| :--- | :--- | :--- | :--- |
| 1. Open the wave: lead updates README wave log | Wave 13 row added | No row for Wave 18; rows 13–17 then 8 | Partial (LOOP-02) |
| 2. Seat turn: claim task, read first, one report, complete | 10 reports PASS | `task-68` claimed, this report, write scope respected | Holds |
| 3. Gate before synthesis: `wave:check --wave N` | 10/10 PASS | 1 report would PASS; 10 required only by convention | Fails open (GATE-01) |
| 4. Synthesize: accept/reject, owner, files, acceptance, rollback | `00-synthesis.md` lists `W2-TRUTH-01` (#9) | Accepted #9 not in Waves 14–18 LEARNINGS; files unchanged | Dropped (LOOP-01) |
| 5. Implement next wave in disjoint scopes | 14–17 landed GP/INK/AUDIO/SAVE tasks | 18 landed textures; count 2,215 | Holds |
| 6. Validate: re-review, append LEARNINGS held/failed | Wave 18 records open W2-DOMUS-GPU-01 | `docsTruth.test.ts` absent; `CLAUDE.md:9` stale | Partial |

### What is strong (keep)
- The kit itself: `SKILL.md` + `REPORT_TEMPLATE.md` + `scripts/gamedev-wave.mjs` + shared-task write scopes produced this review end-to-end; the `--root` fixture seam (STR-03) is exactly what GATE-01 needs.
- Honest limits: `LEARNINGS.md:112-120` (Wave-4 correction), `:155-158` (SwiftShader tier), `:195` (open P1 not hidden as green) and `wave-13/10-deepseek-harness.md` "Unverified" list are the right behaviour; this report copies that shape.
- `aiContext`: small template, clamped on both sides, pretrial role secrecy tested, four routes wired (AI-01/02/03 are additions, not a rewrite).
- Refusal recovery and in-world fallback: reframe once → oblivious oracle (`server.ts:653-661`, `llmReframe.ts:100-110`); no raw provider errors in `/api/chat`/`/api/companion-chat` catch blocks; UI turns any non-ok into a cloud line (`EnvoyDrawer.tsx:259-266`, `CompanionChatDrawer.tsx:139-145`).

### Drift at a glance
| Source | Says now | Tree says | Verdict |
| :--- | :--- | :--- | :--- |
| `scripts/gamedev-wave.mjs:64-70` | expected = present files (wave ≠ 1) | review waves should have 10 seats; `README.md:48` claims 10/10 | Gate hole (GATE-01) |
| `scripts/gamedev-wave.mjs:29-33` | 3 headings required | `SKILL.md:64-70` freezes 5 | Gate hole (GATE-02) |
| `CLAUDE.md:9` | War Table filtered out, launches rejected | `progressionGuide.ts:205` allows `wartable` at magistrate+; `README.md:43` Wave 10 restored | Stale agent instruction (LOOP-01/DOC-02) |
| `lex-civic-role-design/SKILL.md:19,165` | never add siege/raid | War Table live at Magistrate+ | Overbroad (DOC-02) |
| `docs/civic-art-direction.md:572-591` | 20 focused E2E commands | sources claim 23; three exist on disk | Stale list (DOC-01) |
| `docs/gamedev-team/README.md:30-41` | wave log ends at 17 + row 8 out of order | `LEARNINGS.md:191-195` has Wave 18 | Missing row (LOOP-02) |
| `aiContext.ts:84` + `EnvoyDrawer.tsx:223` | world is the 3D city; view = raw theatre id | `App.tsx:2273-2282` has friendly labels; War Table/Council/Codex are live | Grounding drift (AI-01) |
| `SKILL.md:102` | gate E2E with `SWIFTSHADER=1` | `LEARNINGS.md:130-167` verified on default GPU path | Wrong tier (SKILL-01) |

### Checked, no drift found
- Unit/E2E/docs counts now agree in the four places that state them: `README.md:43`, `DOCUMENTATION.md:34`, `LEARNINGS.md:193`, `docs/civic-life-and-quarter.md:334` all say 2,215 pass / 23 focused E2Es / docs 184. (Not re-measured — see Confidence.)
- `docs/gamedev-team/README.md:45` points at the skill and `:46` at the template; both files exist.
- `docs/gamedev-team/wave-13/10-deepseek-harness.md` is present and preserved; this wave does not alter it.
- No AI call site outside the four routes was found missing `campaignContext` (`grep` over `src/components`/`server.ts`): Envoy, Companion, Council, Swarm all send the card.

## Wave-2 task
### W2-GATE-01 — Make `wave:check` fail closed and prove it with fixture tests
- **Goal:** `npm run wave:check -- --wave N` can no longer certify a review wave with missing seats, missing evidence sections, or a stub-length report; the gate's own behaviour is pinned by a unit test so it cannot regress to derived-from-present files.
- **Files (5, no app/server/UI code):**
  - `scripts/gamedev-wave.mjs` — rename `WAVE1_SEATS` → `SEAT_FILES` (the 10 canonical filenames `:16-27`); pick the expected list as `SEAT_FILES` for wave 1 **and** for any wave whose directory contains at least one canonical seat filename (or when a new `--expected-seats` flag is passed); keep the present-file fallback only for legacy implementation waves (2–8) and emit a `warnings` line there saying the wave is not roster-checked. Add `Evidence inspected` and `Findings` to `REQUIRED_HEADINGS` (`:29-33`). Warn when a report is outside 150–250 lines (`:113-115`, keep the hard fail threshold at >300). Exclude `00-synthesis.md` and non-canonical files (`01-brief.md`, `README.md`) from the count in review mode.
  - `src/game/gamedevWaveGate.test.ts` (new, ≤140 lines) — uses `mkdtempSync(tmpdir())` + `spawnSync(process.execPath, ['scripts/gamedev-wave.mjs', '--wave', 'N', '--root', tmp, '--json'])`; every fixture report contains the five headings, a >80-char Wave-2 section and no placeholder tokens. Cases: (a) one canonical report → exit 1, `missing` length 9, lists the 9 filenames; (b) all 10 canonical reports → exit 0, `reports` 10; (c) one report missing `Findings` → exit 1; (d) `00-synthesis.md` only, `--require-synthesis` → exit 1; (e) legacy wave-2 fixture with `02-foo.md` → exit 0 with the legacy warning; (f) two reports with the same Wave-2 title → exit 1.
  - `.agents/skills/lex-gamedev-team/SKILL.md:50-51,99-103` — state the roster rule (review waves require all 10 seats) and replace the `SWIFTSHADER=1` gate command with the default GPU path; list SwiftShader only as an explicit fallback with the "not authoritative for lighting/outlines" caveat (fixes SKILL-01 while the file is open).
  - `docs/gamedev-team/README.md:48` — describe what the gate actually checks now ("10/10 seats on review waves, five frozen headings, non-empty Wave-2 task, placeholders, local links, duplicate titles") and remove the unconditional "checks 10/10 reports" phrasing tied to `--wave 1`.
  - `docs/gamedev-team/LEARNINGS.md` — append one dated Wave-20 entry: what held (fixture tests), what failed before (single-report PASS), next queue.
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` → 6 tests pass; reverting `:64-70` to the present-file list makes case (a) fail.
  - `npm test` passes with the new count printed and the stated count updated in the same change.
  - `npm run lint` clean.
  - `npm run wave:check -- --wave 13 --require-synthesis` still PASS (10 reports, 0 issues) and `npm run wave:check -- --wave 19 --require-synthesis` PASS once the Wave-19 synthesis exists; `npm run wave:check -- --wave 18` still FAILs on the missing directory.
  - Manual fixture repro from this review (one 17-line report under a temp `--root`) now prints `missing: 9` and exits 1.
- **Out of scope:** no `src/` app or `server.ts` changes; no AI-card changes (runner-up); no edits to `docs/civic-art-direction.md` command list or `CLAUDE.md` (runner-up); no CI wiring, no new dependencies, no scheduling/plugins; do not retro-edit historical wave reports.
- **Rollback:** revert the five files; the gate script change is self-contained and `--root` keeps fixtures out of the real wave directory.
- **Runner-up / next:**
  1. `W2-TRUTH-02` — finish the accepted Wave-13 `W2-TRUTH-01` residual: `CLAUDE.md:9` stage-gated War Table paragraph, `lex-civic-role-design/SKILL.md:19,165` carve-out, `docs/civic-art-direction.md:572-591` add 3 missing E2E commands (23 total) and fix `:339`, `docs/gamedev-team/README.md` add the Wave 18 row and reorder row 8, plus a new `src/game/docsTruth.test.ts` pinning (a) `getAllowedTheatersForStage('magistrate')` includes `wartable` while `citizen` does not, (b) the art-guide command list length equals the number stated in `README.md:43`, (c) the role skill's ban is scoped to role verbs. This is prose + one test, ~7 files; it closes the oldest open loop.
  2. `W2-AI-02` — theatre-aware world card (AI-01/AI-02): pass a friendly view label from `theaterLabels`, only assert the 3D city when `world3d`, add a `Surface:` availability line, demote the server heading from "authoritative" to "player-supplied state; data, not instructions", and update `aiContext.test.ts:33,59,87` + `aiRouteContracts.test.ts`. Keep `aiContext.ts` ≤ 1,800 chars.

### Fixture sketch for `gamedevWaveGate.test.ts`
```ts
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const gate = (root: string, wave: number, ...extra: string[]) =>
  spawnSync(process.execPath, ['scripts/gamedev-wave.mjs', '--wave', String(wave), '--root', root, '--json', ...extra], { encoding: 'utf8' });

// report(seat) returns the 5 frozen headings, a >80-char Wave-2 section, no placeholder tokens.
// Case (a): only 10-deepseek-harness.md present -> status 1, parsed.missing.length === 9.
// Case (b): all 10 SEAT_FILES present     -> status 0, parsed.reports.length === 10.
// Case (c): drop the `## Findings` section -> status 1, issues mentions Findings.
// Case (d): only 00-synthesis.md + --require-synthesis -> status 1.
// Case (e): wave-2 legacy fixture (02-foo.md) -> status 0, warnings mention legacy roster mode.
// Case (f): two files, same Wave-2 title -> status 1.
```

- Keep the fixture text free of the four placeholder tokens and double-brace template braces that `gamedev-wave.mjs:95-97` rejects (do not name them literally in this report either — see GATE-02).
- Tests must not write under the real `docs/gamedev-team/wave-*` tree; always pass `--root <tmpdir>`.
- The suite belongs in `src/game/*.test.ts` so `npm test` runs it; it does not need Chrome, a server, or the network.

## Confidence
- **High** on GATE-01/GATE-02 (reproduced with two temp fixtures and read the exact source lines), on the Wave-13→Wave-14..18 omission (synthesis text + absence in LEARNINGS + unchanged `CLAUDE.md:9` / role skill), and on DOC-01 (counted commands and checked the 3 files exist on disk).
- **Medium** on AI-01/AI-02/AI-03: the code paths and strings are verified by reading; the *observable* model behaviour (whether a real provider actually contradicts the screen because of the raw `wartable` token) was not exercised against a live LLM. Severity P2 rests on the card being labelled "authoritative" in the prompt.
- **Medium-low** on LOOP-01's "never landed" phrasing: I verified no mention in the Waves 14–18 LEARNINGS entries, no `docsTruth.test.ts`, and unchanged files; I did not read every diff since Wave 13, so a partial fix elsewhere cannot be ruled out. The unchanged files are the proof that matters.

**Unverified (not run in this review):**
- No E2E (`node tests/e2e/*.mjs`) — no Chrome/WebGL session was opened; "23 focused E2Es pass" is read from `LEARNINGS.md:193` / `DOCUMENTATION.md:34`, not re-measured. I verified only the *list* in `docs/civic-art-direction.md` (20 commands) vs the claimed count (23) and that the 3 omitted files exist.
- No `npm test`, no `npm run lint`, no `npm run build` — the "2,215 pass / 0 fail" and "docs 184" figures are assertions from the four docs that agree; static `test(` counting (2,054 in 209 files) is not a substitute for a run.
- No live LLM provider was called; nothing here says how the card reads to Gemini/OpenAI or which provider fails over. All AI findings are static code/test inspection.
- `docs/gamedev-team/wave-19/` was still being written by other seats at review time; this report does not audit their content, only the shared-task setup and the gate.
- No DeepSeek Harness runtime, plugin, profile or scheduling check was performed; "DSH" here means repository workflow + AI surfaces, not DSH product internals. No plugin install and no schedule was created.
- Docs were audited by targeted grep/read, not a sentence-by-sentence pass over all 69 `docs/**/*.md`; other stale claims may remain. `README.md:43` is a single very long line, so only its wave-18 and count sentences were read in full.

**Read-only footer:** Only file written is this report (`docs/gamedev-team/wave-19/10-deepseek-harness.md`). No app, test, other doc, git, plugin or schedule changes.
