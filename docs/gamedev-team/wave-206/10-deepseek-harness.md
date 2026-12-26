# DeepSeek Harness + AI Review

## Verdict

Conditional pass — grade B.

The Wave 202 doc-parity removal is complete and now self-enforcing. `scripts/test-parity.mjs` and
`scripts/test-parity-manifest.json` are absent from the tree, `package.json` carries no `test:parity`, and the
replacement guard `src/game/docs.test.ts` passed when I ran it this wave (exit 0, 13.6 ms). It asserts the
forbidden files stay gone and that `doctrine/*.md` stays free of hex colors, "Palette gates" and `data-testid`.
That half of "repeatable and safe" holds.

What does not hold is the workflow's self-consistency after role-naming and parity retirement. The skill that
should encode the workflow still teaches the Wave-118 `seat-01`…`seat-16` agent names and a
`# Wave N — <Seat> Review` H1, while the gate now requires a role-named `# <Role> Review` and the live agents
are role-named (`deepseek-harness`, `redteam-testing`, …). A fresh lead reading only the skill would
mis-dispatch to a non-existent `seat-NN` and write a format the lead did not ask for — and the gate's lenient
H1 regex (`^#\s+\S.*\bReview\b`, scripts/gamedev-wave.mjs:249) accepts both forms, so nothing fails closed.

The AI remains grounded only in prompt text: the raw seams `JSON.stringify(gameContext).slice(0, 2200)` at
server.ts:1086–1087 and `JSON.stringify(campaignSnapshot).slice(0, 2200)` at server.ts:2220 are still present
four waves after W2-HARNESS-201-01, so one prompt can carry a clamped card and a raw 2.2 KB JSON of the same
state that disagree. Safe, but not yet fully grounded.

The pass is conditioned on the lead applying F-01/F-02 (the skill re-sync) before the next implementation wave;
it does not extend to the Waves 203–205 game mechanics, which are outside this seat's lane and were not re-audited.

**The one DSH/skill improvement to name: re-sync the `lex-gamedev-team` skill to the gate — role-named H1,
role-named agent identities, and delete the parity references (SKILL.md:142, :64–66, :229–230).**

I name the re-sync rather than the raw-JSON seam because it is the higher-leverage fix: the skill is the onboarding
path every future seat and lead walks, so correcting it makes the next sixteen reports right by construction, while
the seam is one grounding gap. The seam is still the primary Wave-2 task below.

## Evidence inspected

All against HEAD 58bfaa8; working tree 29 dirty + untracked wave-201…206 dirs. This is a review-only seat: no
app/test/git write; commands are read-only except the two test/gate invocations, which write only to stdout.

Read-first honesty: CLAUDE.md (the updated "Doctrine vs Developer Docs (FORBIDDEN…)" version) and
.agents/skills/lex-gamedev-team/SKILL.md read in full; docs/gamedev-team/README.md and wave-201/00-synthesis.md
read in full; docs/gamedev-team/LEARNINGS.md is a long append-only ledger — I sampled the recent Wave 84/87+
entries rather than the full file.

Executed:
- `git log --oneline -8` → 58bfaa8 "chore: guard against doc-parity tests and doctrine dev-bloat (FORBIDDEN TO EVER ATTEMPT AGAIN)", 86c88a8 "permanently remove doc-parity test machinery", cc20efb "restore doctrine documents + refresh parity manifest", 2a048de "remove parity test suites", 2ba3952 "close Wave 200".
- `./node_modules/.bin/tsx --test src/game/docs.test.ts` → exit 0. Tap output: "docs.test.ts — 16 cases", "tests 1", "pass 1", "fail 0", "cancelled 0", "skipped 0", "todo 0", "duration_ms 106.515417". The Wave-202 FORBIDDEN guard is green.
- `node scripts/gamedev-wave.mjs --wave 206 --no-unit --json` → exit 1 (wave in progress). Nine reports landed (02–09, 11); seven missing (01, 10, 12, 13, 14, 15, 16); seat 02 missing its read-only footer; six line-count warnings (02, 03, 04, 05, 09, 11).
- Same gate JSON, verbatim: `"parity": {"ran": false, "ok": null, "reason": "retired"}` and `"unit": {"ran": false, "reason": "--no-unit"}` — parity is permanently retired, not "missing".
- `grep -n "JSON.stringify(gameContext)" server.ts` → one hit at :1087; `grep -n "JSON.stringify(campaignSnapshot)" server.ts` → one hit at :2220.
- `grep -nE "^\\s*\\[" src/game/docs.test.ts` → 13 matches; 12 are CASES entries (line 205 is a nested mermaid string array).

Read/grep (file:line anchors):
- scripts/gamedev-wave.mjs:34 — header "H1 `# <Role> Review` naming the seat role (no wave number)"; :249–250 — `if (!/^#\s+\S.*\bReview\b/.test(first))`; :408–413 — `parity = { ran:false, ok:null, reason:'retired' }`; :143–144 — dead `noParity`/`requireParity` flags.
- Gate regexes verbatim: EVIDENCE_ANCHOR `\b[A-Za-z0-9_./-]+\.[A-Za-z][A-Za-z0-9]*:\d+\b` (:115), UNVERIFIED_WORD `\bunverified\b` (:116), READ_ONLY_FOOTER `only file [a-z]+ is this report|no app/tests/git` (:117), PLACEHOLDER_MARKER uppercase todo/tbd/fixme word check (:118).
- scripts/gamedev-wave.mjs:14–19 — stale header still documents `scripts/test-parity.mjs --json`, `--no-parity`, `--parity`; :437 — `const p = parity.summary` (never set, `parity` has no `summary` key).
- server.ts:1086–1087 — `'Live Campaign Context JSON:', JSON.stringify(gameContext).slice(0, 2200)`; server.ts:2220 — `Live Campaign Snapshot: ${JSON.stringify(campaignSnapshot).slice(0, 2200)}`. Raw and unsanitized.
- .agents/skills/lex-gamedev-team/SKILL.md:64–65 verbatim: "Each is one agent named `seat-01` … `seat-16` — lower-case, zero-padded, exactly the Wave 91 roster order". SKILL.md:142 verbatim: "Every seat report starts with `# Wave N — <Seat> Review`. The gate enforces the `# Wave <N> — ` prefix for every seat report in a full review wave". SKILL.md:229–230 verbatim: "docs/parity tests must stay green".
- src/game/docs.test.ts:27–265 — CASES array (12 entries at :27, 50, 67, 75, 93, 119, 135, 164, 203, 212, 233, 253); :305 — `test('docs.test.ts — 16 cases', …)`; :269–303 — trailing case-description comments, four of them orphaned parity cases.
- docs/gamedev-team/README.md:24 — roster lists `12-deus-ex-machina.md` (W2-HARNESS-201-02 closed); :22 — seat 10 row "DeepSeek Harness + AI | 10-deepseek-harness.md | DSH workflow, agents/skills/plugins suggestions".
- `list_agents` — role-named Wave-201 agents (deepseek-harness, redteam-testing, gameplay-onboarding, player-psychology, eugenicist, storyteller-lore, art-director, art-refiner, programmer, audio-engineer, player-kinds, crime-economics, chemist, zersetzunger, propagandist, economist, deus-ex-machina) plus the old Wave-117 `seat-01`…`seat-16`.
- docs/gamedev-team/wave-201/00-synthesis.md — cross-seat P1 W2-PROG-201-01 "restore the deleted doc-parity baseline" (now forbidden by Wave 202); W2-HARNESS-201-01 (sanitizeContextJson) still open; W2-HARNESS-201-02 (README roster) closed.

Backlog delta versus Wave 201 (my own seat-10 findings): H-01 (unreproducible close-out parity 320/32685) is now
moot — the whole parity layer is gone; H-02 (README:24 stale crime-economics row) is fixed; H-04 (mutable parity
manifest) is moot — the manifest is gone; H-03 (raw JSON seam) is still open and is F-03 below.

Note on the H1 regex: the lenient pattern (gate:249) is a two-edged choice — it tolerates the old `# Wave N —`
format while the header and the error message both mandate `# <Role> Review`, which is exactly why F-01 cannot
fail closed today.

## Findings

| ID | Severity | Evidence | Impact + repro | Recommended fix |
| :--- | :--- | :--- | :--- | :--- |
| F-01 | P1 | SKILL.md:142 vs scripts/gamedev-wave.mjs:249–250, :34 | The skill teaches `# Wave N — <Seat> Review` and says the gate enforces the `# Wave <N> — ` prefix; the gate actually requires `# <Role> Review` with no wave number. Repro: read SKILL.md:142, then gate :249; they disagree, and the lenient regex accepts both, so no failure surfaces. | Rewrite the skill's report-contract section to `# <Role> Review`; keep the gate regex as a floor but make the skill the authoritative source of truth. |
| F-02 | P1 | SKILL.md:64–66, :92, :235–237 vs `list_agents` | The skill's "Seat identities" table names agents `seat-01`…`seat-16` and says to `send_message` to `seat-NN`; the live Wave-201+ agents are role-named. Repro: a new lead reads SKILL.md:92 and messages `seat-10`; no such agent exists — the real agent is `deepseek-harness`. | Update the seat-identity section to the role-named agent list; state that role names (not seat numbers) are the dispatch keys. |
| F-03 | P2 | server.ts:1086–1087, :2220 | Raw `JSON.stringify(gameContext)` / `JSON.stringify(campaignSnapshot)` (2.2 KB slice each) is still concatenated into the LLM prompt beside the clamped card. The model can read two inconsistent snapshots of the same campaign; grounding is prompt-only. W2-HARNESS-201-01 has been open four waves. | Route both injections through one sanitizer — reuse the existing card clamp or an explicit field allow-list — and delete the raw `JSON.stringify(...).slice(...)` from prompt construction. |
| F-04 | P2 | scripts/gamedev-wave.mjs:14–19, :143–144, :437; SKILL.md:229–230 | Parity was permanently retired (gate :408–413) but the header still documents `scripts/test-parity.mjs --json` and `--no-parity`/`--parity` semantics; the two flags are declared and never read; :437 reads a never-set `parity.summary`; the skill still says "docs/parity tests must stay green". Repro: a lead passes `--parity` and gets silent retirement, not fail-closed parity. | Delete the stale header block, the dead flags and the dead print field; replace with one line "doc-parity permanently retired (Wave 202)"; drop the skill's parity line. |
| F-05 | P2 | src/game/docs.test.ts:305 vs :27–265, :287–303 | The guard self-describes "16 cases" but the CASES array holds 12 entries; four trailing comments (:287–288 numeric parity, :290 aether-decay/beast parity, :292 renderer/audit parity, :297–303 iteration-4) describe the consolidated-away doc-parity cases. The guard still passes (exit 0), so this is cosmetic self-description drift. | Rename the test to the real count and delete the four orphaned comments. |
| F-06 | P2 | `list_agents` shows a `crime-economics` role-named agent still present | Crime Economics was folded into the Economist (README.md:9, seat 12 → Deus Ex Machina), but the pre-fold `crime-economics` agent still appears in the roster — a ghost 17th voice. Inactive, so no work is duplicated, but a future dispatcher might message it by mistake. | Remove or retire the stale `crime-economics` agent so the roster matches the 16-seat role-named panel exactly. |

Cross-cutting theme: every finding above is the same failure mode at a different layer — the role-naming and
doc-parity retirement were applied to the gate and the roster but not propagated to the skill, the gate's own header,
or the guard's self-description. The repeatability fix is one sweep, not six patches.

Severity rationale: F-01 and F-02 are P1 because they break the repeatability contract — the skill is the onboarding
path for every future seat and lead, and it now points them at non-existent agent names and a stale H1 format, so a
future wave would inherit the same mis-dispatch. F-03 through F-06 are P2 because they are quality/hygiene defects
that do not stop a wave from running (the gate still fires, the guard still passes, and the raw JSON does not leak a
key or crash).

Sixty-second check for the lead: `grep -n "Wave N —" .agents/skills/lex-gamedev-team/SKILL.md` (non-empty → F-01);
`grep -n "seat-01" .agents/skills/lex-gamedev-team/SKILL.md` (non-empty → F-02);
`grep -n "JSON.stringify(gameContext)" server.ts` (non-empty → F-03).

Already strong:
- The Wave-202 removal is complete and enforced — files gone, `docs.test.ts` guard green (verified this wave).
- The README roster row for seat 12 is fixed (README.md:24 now `12-deus-ex-machina.md`).
- The gate now enforces the read-only footer, a 150–250-line target and a role-named H1, and it actually fired this wave (seat 02 footer, six line-count warnings).
- The AI-safety scaffolding is real and test-pinned: docs.test.ts:212–232 asserts the ten-theater, Luck-band (3–9, fallback 6) and structured-refusal contracts, and src/game/llmReframe.ts never surfaces a raw refusal.

Backlog warning: wave-201/00-synthesis.md's cross-seat P1 W2-PROG-201-01 (restore doc-parity) is now FORBIDDEN by
the Wave-202 directive in CLAUDE.md — do not implement it. The synthesis is stale on that one point.

## Wave-2 task

Primary — W2-HARNESS-206-01: clamp the LLM context seam (carries forward and sharpens W2-HARNESS-201-01).

- Goal: remove the raw campaign JSON from every LLM prompt so the model receives one consistent, clamped snapshot.
- Why now: W2-HARNESS-201-01 has been open since Wave 201 and is the last remaining prompt-only grounding seam; closing it makes the AI input single-source and removes the only inconsistency between the card the player sees and the JSON the model reads.
- Files: server.ts (the chat-context block at :1086–1087 and the snapshot block at :2220), plus one shared sanitizer — a new src/game/llmContext.ts or an export from src/game/llmFailoverRouter.ts.
- Design: export one `sanitizedCampaignContext(campaign)` that returns the same allow-listed fields the clamped card already exposes and reuse it for BOTH the card and the injected prompt — one source, so the two can never disagree.
- Allow-list (concrete): nation, stage, civicRole, officeId, denarii, ethics, tyranny, dominance, householdCount, activeDuty, trust, darkness. Nothing else — no nested arrays, no raw citizen/roster ids, no internal engine state.
- Acceptance: (1) grep for `JSON.stringify(gameContext)` and `JSON.stringify(campaignSnapshot)` in server.ts returns zero hits; (2) the injected context is a single clamped/allow-listed object, not a raw slice; (3) `npm run lint` clean and `./node_modules/.bin/tsx --test src/game/docs.test.ts` still green (case 10 at :212–232 must not regress); (4) the clamped card and the injected snapshot derive from the same sanitizer.
- Verify: `grep -n "JSON.stringify(gameContext)\|JSON.stringify(campaignSnapshot)" server.ts` prints nothing; `npm run lint` exits 0; the docs guard exits 0.
- Definition of done: the lead's own grep verify passes, lint green, guard green, and the injected context equals the card's fields one-for-one.
- Out of scope: do not restore doc-parity/test-parity/parity-manifest machinery (forbidden); do not touch doctrine/*.md; do not change the existing clamped-card logic beyond pointing it at the shared sanitizer; no new UI; no new tests beyond the docs guard staying green.

Runner-up — W2-HARNESS-206-02: re-sync the skill and gate. Update SKILL.md:142 to `# <Role> Review`, replace the
`seat-01`…`seat-16` table at :62–95 with the role-named agent list, delete the :229–230 parity line; remove
scripts/gamedev-wave.mjs:14–19, :143–144 and :437 dead code; retire the `crime-economics` ghost agent.

## Confidence

High — on the measured facts: HEAD 58bfaa8, the dirty tree, the gate JSON (`parity` retired, `unit` skipped), the
docs.test.ts exit 0, and every file:line anchor above was read or executed this wave, not inherited from narration.

Medium — on the role-named agent roster: I confirmed the names via `list_agents`, but I did not verify each
role-named agent's file mapping 1:1 beyond the README roster table, so the exact dispatch names could drift.

Out of scope (not reviewed): the Wave 203 Imperator population floor/cull/replenishment, the Wave 204–205
shadow-seizure bond break, and the Zersetzung office suite are game-mechanics changes owned by other seats
(redteam, economist, zersetzunger); I did not re-audit them here.

Unverified: I did not run the full unit fleet (the gate was `--no-unit`), `npm run lint`, or `npm run build`; I did not
run any E2E or browser test; I did not launch Blender or the dev server; I did not observe the clamped card versus
the raw JSON at runtime (only the two source lines).

## Doctrine re-evaluation

The lead is right that the canonical constitution lives in doctrine/theory-codex/doctrine-prompt.md (1744 lines) and
doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt (348 lines) — and that no src/ file reads them. Verified this wave:

- Orphaned from serving. /api/docs (server.ts:980–982) lists only top-level doctrine/*.md via
  `fs.readdirSync(docsDir).filter((f) => f.toLowerCase().endsWith('.md'))` — non-recursive, so the theory-codex
  subdirectory is never listed and the .txt is excluded twice (subdirectory + extension). Repo-wide grep for
  `theory-codex`, `doctrine-prompt` (the file) and `Atlantis_AI_Governance` returns zero source readers; the only
  "doctrine-prompt" hit is the `gemini-doctrine-prompt` textarea id in CouncilView.tsx:1528.
- The served canon is a parallel transcript. src/game/expandedDoctrineLore.ts (444 lines) carries the shadow canon
  faithfully on the sections I sampled: Manus Velium themes (:106), Concilium Umbrae (:114), Elara Vance /
  Prima Speculatrix (:132), Shadow Treasury under the Manus Velium (:159), Codex Occultus (:173–177),
  GOVERNANCE_GENESIS_LORE (:183), IAC auditors and succession (:256–366), Markus Vellus chronicle (:373+).
- The LLM is grounded on the shadow canon, but from the transcript + inline prompt, not the codex.
  server.ts:2423–2430: `authorityId === 'manus_velium' ? 'You are Shadow Chancellor Markus Vellus, the permanent
  hidden master of the Imperium (§2.10 Concilium Umbrae)…'`. §2.10 Concilium Umbrae is doctrine-prompt.md:285;
  §13.6 Lex Consilii Veliani (Manus Velium) is :891; §A.10 Aerarium Umbrarum is :1203; the Codex Occultus is :1640–1737.
- The only fidelity test pins the wrong pair. doctrineFidelity.test.ts (246 lines) imports from
  expandedDoctrineLore.ts (:19) and its sole readFileSync target is server.ts (:145); nothing asserts the
  transcript matches the codex. A Wave-202 rule forbids prose-parity tests against doctrine, so the codex is
  currently unpinnable by test.

New finding F-07 (P1): the constitutional canon is dual-sourced with no fidelity pin — doctrine/theory-codex/
doctrine-prompt.md (canonical, unserved, untested) and src/game/expandedDoctrineLore.ts (served, tested, LLM-grounded)
can drift silently. This does not mean the AI is mis-grounded today (the transcript faithfully carries the shadow
council), but "grounded" is only verifiable against the transcript, never the true codex. It does not change the
overall verdict (still conditional pass, grade B) or F-01/F-02; it extends the pass condition.

Answer to the lead's question — should the theory-codex be the versioned/served canonical source? Yes. Make
doctrine/theory-codex/doctrine-prompt.md the single versioned source and close the gap by serving it: extend /api/docs
to include the theory-codex (recursive readdir or an explicit relPath entry) so the in-game Codex shows the full
constitution, and mark expandedDoctrineLore.ts as the served transcript with a canonical-origin header. Because
prose-parity tests are FORBIDDEN, the fix is a provenance + serving decision, not a new test.

Supplemental Wave-2 task — W2-HARNESS-206-03: make the theory-codex the served canonical source.

- Goal: one versioned source for constitutional doctrine, served and grounded from the same file.
- Files: server.ts (docs listing), src/game/expandedDoctrineLore.ts (canonical-origin header at :1).
- Acceptance: (1) `grep -n "theory-codex" server.ts` is non-empty (the codex is listed/served); (2) a
  canonical-origin pointer to doctrine/theory-codex/doctrine-prompt.md sits at expandedDoctrineLore.ts:1;
  (3) no prose-parity test is added (FORBIDDEN); (4) `npm run lint` stays clean.
- Out of scope: no doc-parity/test-parity restoration; no edits to doctrine/*.md prose; no prose, DA, or color assertions.

Read-only review — only file written is this report; no app, test, or git changes.