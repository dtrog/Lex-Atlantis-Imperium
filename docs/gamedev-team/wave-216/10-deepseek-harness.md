# DeepSeek Harness + AI Review

**Seat 10 · Wave 216 · review only · tree read 2026-12-26 08:36–08:38 Europe/Brussels at HEAD `5c90f73` plus uncommitted Wave 216 prep**

## Verdict

**Conditional pass — grade C+.** The cadence rule is now written down but still unenforced: nine consecutive lead-solo waves (207–215) skipped the due Wave 211 elicitation and closed none of Wave 206's harness work, and the cadence file's claim that the backlog ledger was rebuilt at Wave 216 describes a file that was not touched. On the AI question the server-side safety rails hold — clamped payload numbers, re-derived chat roles, the refusal reframe — but grounding is still split across two prompt formats, and the 19-volumen theory-codex is still not reachable from the app.

**Repeatable? Documented, not yet enforced.**

- Wave 216's uncommitted re-sync fixes the most visible drift: the role-named H1 contract (`SKILL.md:168–171`), 16 seat briefs under `.agents/skills/lex-gamedev-team/seats/`, a role-named roster, and the record of the missed 211 review (`ELICITATION-CADENCE.md:35–37`).
- But the gate still accepts a wave-numbered H1 (H-06), the ledger is still the Wave 201 ledger (H-04), a stale `seat-01` … `seat-16` clause remains (H-05), and no gate backs the cadence rule (H-03).
- The result is a documented process whose enforcement lives in prose: the next lead can still skip an elicitation, skip the ledger, and pass the gate.

**AI grounded and safe? Safe at the edges, split at the core.**

- Safety rails that hold: `server.ts:503` (`clampPayloadNumbers`) and `server.ts:458` (`clampIntValue`) bound model-authored payloads; chat roles are re-derived rather than trusted (comment at `server.ts:1090`); `src/game/llmReframe.ts` owns refusal recovery; other prompt routes (companion-chat, audience, swarm at `server.ts:1930`, `:2465`, `:2672`) use only the clamped context card.
- What does not: `/api/chat` still appends a raw 2,200-char client JSON beside the clamped card (`server.ts:1087`); `/api/architect-propose` has only the raw snapshot (`server.ts:2220`); `/api/docs` serves no codex JSON (`server.ts:982`).
- Grounding is also not server-verifiable: the card and both raw blobs are composed in the browser (`EnvoyDrawer.tsx:190–234`, `CodexView.tsx:319–331`) and the server only strips control characters and slices to 1,800 chars (`aiContext.ts:106–108`). That is the architecture, noted as a limit rather than a new finding.
- No P0 was found: all findings are P1/P2 — prompt grounding and workflow enforcement — rather than an immediate secret-exposure or code-execution path in the reviewed files.

**What closed since Wave 206.** Only the Junge/Mirror bond and Zersetzung-symmetry chain (README rows 207–215). No `server.ts` commit exists in the range, so the raw seams and `/api/docs` are unchanged from what Wave 206 reported.

## Evidence inspected

**Documents and task state**

- `.agents/skills/lex-gamedev-team/SKILL.md` (mtime 08:35:59, after the lead's role-H1 edit), `.agents/skills/lex-gamedev-team/seats/deepseek-harness.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`.
- `docs/gamedev-team/wave-206/10-deepseek-harness.md`, `docs/gamedev-team/wave-206/00-synthesis.md`, `docs/gamedev-team/wave-215/00-synthesis.md`, `docs/gamedev-team/README.md:188–197`, `docs/gamedev-team/LEARNINGS.md` tail.
- `docs/gamedev-team/ELICITATION-CADENCE.md`, `docs/gamedev-team/backlog-ledger.md`, and the Wave-216 reports present at read time (01, 02, 05, 06, 08).
- `team_task_get task-10` → `in_progress`, revision 2, owner `deepseek-harness`, write scope only this report.

**Checks I ran against the question**

- Identity: `.agents/skills/lex-gamedev-team/seats/deepseek-harness.md` exists and `SKILL.md:168–171` states the role-only H1 — passes at 08:36.
- Seat names: `ELICITATION-CADENCE.md:17–18` still says `seat-01` … `seat-16` — fails (H-05).
- H1 enforcement: `scripts/gamedev-wave.mjs:249` accepts any line containing "Review", and the fixture is still wave-numbered — fails (H-06).
- Cadence: the every-5th rule is written at `ELICITATION-CADENCE.md:11–13`; wave 211 was skipped — fails (H-03).
- Ledger freshness: `backlog-ledger.md:3` still points to Wave 201 — fails (H-04).
- Closure truth: README rows 207–215 name no harness item, and `git log` shows no `server.ts` change — the closure record is accurate; the harness work is simply not in it.
- Wave-216 synthesis: no `docs/gamedev-team/wave-216/00-synthesis.md` at read time (task-17 pending) — not yet assessable.
- Read-only: all findings come from reading and two focused commands; the file list is under Confidence.

**Roster re-sync as read**

- `.agents/skills/lex-gamedev-team/seats/` holds 16 files; `seats/deepseek-harness.md` names the role, report path and `# DeepSeek Harness + AI Review`.
- `SKILL.md:168–171` now says `# <Role> Review` with no wave number. The duplicate owner block and the "docs/parity tests must stay green" line are gone from SKILL.md.
- `REPORT_TEMPLATE.md` starts its skeleton at `# <Role> Review`; its seat-brief preamble points at `.agents/skills/lex-gamedev-team/seats/<agent-name>.md`.

**Fixed since Wave 206 — verified, not re-reported**

- The contract now reads `# <Role> Review`, no wave number: `SKILL.md:168–171` (was Wave-206 F-01).
- 16 role-named seat briefs exist under `.agents/skills/lex-gamedev-team/seats/`, including this seat (was F-02).
- The duplicate "One owner per file" / "Implementation waves are seat waves" block visible earlier in the session is gone from SKILL.md (mtime 08:35:59).
- The retired "docs/parity tests must stay green" line is gone from SKILL.md; only the general prohibition at `SKILL.md:226–229` remains.
- The missed Wave 211 review is recorded at `ELICITATION-CADENCE.md:35–37`; the interval rule is at `:11–13`.
- The Wave-216 template preamble was added (`REPORT_TEMPLATE.md`, seat-brief pointer).

**What waves 207–215 actually closed (`README.md:189–197`)**

- 207 Mirror archive replaces the flat −40 bond break; 208 the digest names the severed bond; 209 browser proof of that note; 210 stranger fallback proof.
- 211 symmetric Zersetzung cap (office and Junge count one shared record list); 212–215 browser proofs: cap → reopen → reclose → office closed.
- No harness item is named in any row. `git diff --stat 58bfaa8..HEAD` → 110 files changed, 11454 insertions, 59 deletions; `server.ts` is not among them.

**Commands executed this session (short form)**

- `git log -6 --oneline` → HEAD `5c90f73` (2026-12-26 08:28:23 +0100), then `49499a9`, `58bfaa8`.
- `git log --oneline 58bfaa8..HEAD -- server.ts` → no output; the last commit touching `server.ts` is `9ed9d5f`, before Wave 206. The ledger's last commit is `49499a9`, before Wave 207.
- `grep -n 'JSON.stringify(gameContext)' server.ts` → 1087; `grep -n 'JSON.stringify(campaignSnapshot)' server.ts` → 2220; `grep -n 'readdirSync(docsDir)' server.ts` → 982.
- `grep -c 'theory-codex' server.ts` and `grep -c 'doctrine-prompt' server.ts` → 0 and 0. `doctrine/theory-codex/doctrine-prompt.json` exists (19 volumens) but has no server reader.
- `./node_modules/.bin/tsx --test src/game/docs.test.ts` → pass 1, fail 0 (the forbidden-parity guard is green).
- Its test title at `src/game/docs.test.ts:305` says "16 cases"; `grep -c '^  \[' src/game/docs.test.ts` → 12, matching the CASES array opened at `:26`.
- `ls scripts/test-parity*` → No such file or directory, while `scripts/gamedev-wave.mjs:14–19` still documents that checker and its flags.
- `stat -f '%Sm %N' -t '%H:%M:%S'` → SKILL.md 08:35:59, ELICITATION-CADENCE.md 08:29:32, backlog-ledger.md 03:58:11; `git status --short` shows the first two modified and the ledger untouched.

**Wave-206 harness carry-over (verified, not narrated)**

| Item | State at 08:36 | Evidence |
|---|---|---|
| W2-HARNESS-206-01 / 201-01 — clamp the LLM context seam | **open**; no server.ts commit since before Wave 206 | `server.ts:1087`, `server.ts:2220`; `git log --oneline 58bfaa8..HEAD -- server.ts` → empty |
| W2-HARNESS-206-03 — serve the canonical codex | **open** | `server.ts:982`; zero hits for `theory-codex` or `doctrine-prompt` in server.ts |
| Skill re-sync (206-01 part 2) | landed in the working tree at 08:35:59 | `SKILL.md:168–171`, `.agents/skills/lex-gamedev-team/seats/deepseek-harness.md` |

**Source read for the AI question (code, not runtime)**

- `server.ts` `/api/chat` 1071–1088; `/api/architect-propose` 2205–2224; `/api/docs` 970–985; the other card-only prompt routes at `server.ts:1930`, `:2465`, `:2672`.
- `src/game/aiContext.ts:24`, `:106–108`; `src/components/EnvoyDrawer.tsx:190–234`; `src/components/CodexView.tsx:319–331`; `src/game/expandedDoctrineLore.ts:1–16`.
- `aiContext.ts:106–108` strips control characters, trims and slices the card to `AI_CONTEXT_SERVER_MAX_CHARS = 1800` (`:24`) — a length clamp, not a semantic check. Both the card and the raw JSON are composed in the browser; the server has no campaign-state source of truth to validate them against.
- `src/components/EnvoyDrawer.tsx:234` posts `gameContext` and a `campaignContext` card together; `src/components/CodexView.tsx:319–331` posts the `campaignSnapshot` object plus anomalies to `/api/architect-propose`.

**Wave-216 peer titles at read (uniqueness check)**

- `W2-RT-216-01` — One shared Zersetzung counter (`docs/gamedev-team/wave-216/01-redteam-and-testing.md:155`).
- `W2-ONB-216-01` — One first step: make the Trial of Spirit lead (`02-gameplay-and-onboarding.md:118`).
- `W2-LORE-216-01` — Seal the Mirror (`05-storyteller-lore.md:117`).
- `W2-ART-216-01` — Close the provenance blind spot (`06-art-director.md:111`).
- `W2-PROG-216-01` — Count the Junge's slipped Zersetzung attempt (`08-programmer.md:129`).
- None overlaps `W2-HARNESS-216-01` below.

**Measurements (from this tree)**

- 0 commits touched `server.ts` between `58bfaa8` and HEAD `5c90f73`.
- 2 raw prompt seams remain: `server.ts:1087`, `server.ts:2220`.
- 16 top-level `doctrine/*.md` files feed the non-recursive `/api/docs` listing; the codex JSON sits in a subdirectory it never enters.
- 16 seat briefs; 5 Wave-216 seat reports present at read time (01, 02, 05, 06, 08).
- 29 ledger rows, all source wave 201; no row newer than 201.
- 9 implementation waves since the last elicitation (206 → 216), with the due wave 211 skipped.
- Test title says 16 cases; CASES has 12 entries.
- `git diff --stat 58bfaa8..HEAD` → 110 files changed, 11454 insertions, 59 deletions.

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| H-01 | P1 | `server.ts:1077`, `server.ts:1087`, `server.ts:2220`; `grep` gives 1087 and 2220; `git log 58bfaa8..HEAD -- server.ts` empty | `/api/chat` sends the clamped contextCard and then "Live Campaign Context JSON:" plus a 2,200-char slice of the client `gameContext`; `/api/architect-propose` sends only the raw `campaignSnapshot` slice and no card. The model can read two inconsistent versions of the same campaign, and a mid-JSON slice can end in a torn key. Repro: post `/api/chat` with a 5,000-char `gameContext.citizen`; the raw value appears beside the card. Carried W2-HARNESS-206-01. | Delete both raw `JSON.stringify(...).slice(...)` injections. Project an allow-listed snapshot through one exported helper in `src/game/aiContext.ts` and use it in both endpoints (W2-HARNESS-216-01 below). |
| H-02 | P1 | `server.ts:982`; `grep` for `theory-codex` or `doctrine-prompt` in server.ts → 0 hits; `src/game/expandedDoctrineLore.ts:1–16` | `/api/docs` enumerates only top-level `doctrine/*.md` (non-recursive), so the 19-volumen canonical `doctrine/theory-codex/doctrine-prompt.json` cannot be reached in the app; the lore header says only that it "draws on" the payload and cites no canonical-origin file. W2-HARNESS-206-03 is untouched. Repro: `GET /api/docs` and search the ids for doctrine-prompt. | Add an explicit codex JSON entry or route, or make the listing recursive; add a canonical-origin header comment at `expandedDoctrineLore.ts:1` pointing at `doctrine/theory-codex/doctrine-prompt.json`. |
| H-03 | P1 | `docs/gamedev-team/README.md:189–197`; `docs/gamedev-team/ELICITATION-CADENCE.md:35–37` | Waves 207–215 were all lead-solo implementation/proof; the due Wave 211 elicitation was skipped, so sixteen seats did not review for nine waves. Every row 207–215 closes only a W2-PSY or W2-ZER item; `server.ts` was not touched. Cadence exists as prose only: nothing in `scripts/gamedev-wave.mjs` rejects an implementation wave when the fifth has passed. | Enforce the interval in the gate: record the last elicitation wave and fail or loudly warn when an implementation wave would make it more than four since; print the next elicitation in the wave-close summary. Then reset the count at 216. |
| H-04 | P2 | `docs/gamedev-team/backlog-ledger.md:3`, `:15`; `ELICITATION-CADENCE.md:38–39`; ledger mtime 03:58:11; `git status --short` | The ledger still names the Wave 201 playbook as current; its rows are all 201-sourced (the `W2-HARNESS-201-01` line at :15 is still status open) and there are no Wave 206 or 216 rows. `ELICITATION-CADENCE.md:38–39` claims both standing state and ledger "were rebuilt at Wave 216", but the ledger is untouched and older than the cadence edit. The exhaustion trigger cannot be evaluated. | Rebuild the ledger before this wave closes: mark 207–215 closures, add the open W2-206 and W2-216 items with source wave and owner, and point line 3 at the 216 playbook. |
| H-05 | P2 | `docs/gamedev-team/ELICITATION-CADENCE.md:17–18`; `.agents/skills/lex-gamedev-team/seats/` has 16 files | After the role-name re-sync the cadence still says "sixteen persistent role-named agents `seat-01` … `seat-16`". The real identities are role names (`deepseek-harness`, …); a new lead following this clause would spawn the banned seat-NN names. | Replace the parenthetical with one pointer to `.agents/skills/lex-gamedev-team/seats/` as the single roster source. |
| H-06 | P2 | `scripts/gamedev-wave.mjs:249`; `src/game/gamedevWaveGate.test.ts:49` | The gate regex `/^#\s+\S.*\bReview\b/` accepts `# Wave 73 — Fixture Review`, and the gate fixture still is exactly that (`# Wave ${wave} — Fixture Review`). Nothing pins the newly written role-only, no-wave-number contract (`SKILL.md:168–171`); a seat could pass with the old H1. | Reject `/^#\s*Wave\b/` or match the roster role name, at minimum requiring `# <role> Review` from the seat brief; change the fixture to `# Fixture Review` and add a negative wave-numbered case. |
| H-07 | P2 | `scripts/gamedev-wave.mjs:14–19`, `:143–144`, `:409–413`, `:437`; `ls scripts/test-parity*` → no such file | Wave 206's parity residue remains: the header documents `scripts/test-parity.mjs` and `--no-parity`/`--parity`; both flags are parsed but never read; `parity` is always `{ran:false, ok:null, reason:'retired'}`; and line 437 reads `parity.summary` on that object (undefined). A reader is still told the flag exists. | Delete the stale header paragraph and the two unused flags; drop the `parity.summary` dereference and emit a single retired note or no parity field. |
| H-08 | P2 | `src/game/docs.test.ts:305` vs `:26`; `grep -c '^  \[' src/game/docs.test.ts` → 12 | The test title claims "docs.test.ts — 16 cases" while the CASES array holds 12 entries. Carried from Wave 206 F-05; a green run reports a false coverage number. | Build the name from `CASES.length` (`docs.test.ts — ${CASES.length} cases`) or correct the literal. |

**Finding notes**

- **H-01, why P1.** It is the one place where the prompt's statement of the world is not a single value: the card says "authoritative" (`server.ts:1084–1085`) while the raw slice follows. Any client field missing from the card can still bypass the card's bounds, and an LLM comparison of the two can manufacture a contradiction. The fix is small and self-contained (three lines plus a helper and a test); it has waited since Wave 201 (W2-HARNESS-201-01) and was the primary Wave-206 task.
- **H-01, bounds.** The slice is 2,200 chars and the card 1,800 max, both from the client body; neither is checked against live campaign state. Named fields from `gameContext` in the client: citizen, role, companion, activeTheater, cycle, dominancePct, oppositionPct, dinarii, stateControl, notoriety, publicMood, lastBroadcast, tradeRoutesCount, enactedLawsCount, rivalFactions, activeCombat (`EnvoyDrawer.tsx:190–228`).
- **H-02, why P1.** The Wave 206 canon finding said the 19-volumen JSON is the canonical source, not the flattened `.md`. The app's docs route cannot see a subdirectory and `expandedDoctrineLore.ts` cites no file. The player-facing lore and the served archive therefore still have no single origin. The JSON is in the tree (1,348 lines); the wiring is the whole gap.
- **H-03, why P1.** The breach is admitted in writing (`ELICITATION-CADENCE.md:35–37`) but the mechanism that let it happen is intact: a lead-solo wave passes the gate and no counter exists. Nine missed waves are the evidence that the policy alone did not hold. The fix belongs in the gate, not another paragraph.
- **H-04, why P2.** The stale ledger makes the exhaustion trigger uncheckable, so the next elicitation date is a guess from prose. It also contradicts the just-written cadence claim, which is worse than the stale rows themselves. It is lead-owned (task-17) and was still pending at read time.
- **H-05 and H-06, why P2.** Both are small text/enforcement contradictions created by the fast 08:35 re-sync: the cadence names old seat-NN identities and the gate cannot tell a role-named H1 from a wave-numbered one. Neither blocks play; both will re-create the drift if left.
- **H-07 and H-08, why P2.** Both are Wave-206 carry-overs (F-04, F-05) left behind by the partial re-sync. They do not affect the running game but teach the next reader a false contract (a non-existent parity checker; a 16-case count for 12 cases).
- **Method.** Evidence is current-tree line anchors plus command output; `git log` was used to prove closure status rather than trusting README or synthesis narration. The two uncommitted skill files were compared after the lead's edit, so the older H1/duplicate-block problems are not re-reported.

## Wave-2 task

### W2-HARNESS-216-01 — One allow-listed campaign snapshot for every LLM call: delete the raw gameContext and campaignSnapshot prompt injections

- **Goal.** Make the server build one bounded, allow-listed campaign snapshot per prompt so no LLM ever receives a raw client JSON blob beside the clamped card. Remove the raw `JSON.stringify(gameContext).slice(0, 2200)` at `server.ts:1087` and `JSON.stringify(campaignSnapshot).slice(0, 2200)` at `server.ts:2220`; route both `/api/chat` and `/api/architect-propose` through one shared `src/game/aiContext.ts` helper that picks only the named fields (cycle, office, role, public mood, resources, state-control figures, anomalies) and states that they are player-reported.
- **Files.** `server.ts` (`/api/chat` context block, `/api/architect-propose` prompt block); `src/game/aiContext.ts` (new exported helper beside `sanitizeCampaignContext`); new `src/game/aiContext.test.ts`. Nothing else.
- **Acceptance.** `grep -n 'JSON.stringify(gameContext)' server.ts` and the same for `campaignSnapshot` return no hits; both endpoints call the one helper and neither appends a second raw snapshot; the new test proves an unknown extra key (e.g. `injected: true`) and a 5,000-char string do not survive, and that a null or missing snapshot yields a neutral card; `npm run lint` exits 0; `./node_modules/.bin/tsx --test src/game/aiContext.test.ts src/game/docs.test.ts` passes; no new failures in `npm test`.
- **Out of scope.** No UI changes, no new LLM provider or failover configuration, no prompt persona rewrite, no doctrine prose or doc-parity test, no change to `/api/docs` or the ledger (see runner-up), no commitment of the Wave 216 working-tree edits.
- **Runner-up.** W2-HARNESS-206-03: serve `doctrine/theory-codex/doctrine-prompt.json` as the canonical source through `/api/docs` (or a small `/api/codex` route) and add the canonical-origin header at `src/game/expandedDoctrineLore.ts:1`. Rebuild `docs/gamedev-team/backlog-ledger.md:3` before closing 216 regardless.

## Confidence

**Confidence: moderate.** Every finding is anchored to the current working tree read at 08:36–08:38. Executed checks: `docs.test.ts` → 1 pass / 0 fail, plus the read-only greps, `git log`, `stat` and `ls` commands quoted above. The lead was editing SKILL.md, the cadence file and the template during the read (SKILL.md mtime 08:35:59); this report records their state at that moment and does not treat the older drafts as current. No Wave-216 synthesis or ledger rebuild existed at read time (task-17 pending).

**Unverified:** I did not run `npm test`, `npm run lint`, the production build, the E2E fleet, the Wave-216 gate itself, Blender, or any live LLM request; the prompt seam and `/api/docs` findings are code reading, not an observed model response. I did not open Chrome; no screenshot or runtime output backs this report. The claim that the backend cannot validate campaign state is from the code shape (card and raw JSON both built in the browser), not from an attempted tamper.

**Read-only footer.** Only file written is this report; no app/tests/git changes.
