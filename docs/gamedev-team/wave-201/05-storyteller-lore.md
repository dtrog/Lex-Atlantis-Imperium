# Wave 201 — Storyteller + Lore Review

**Seat** 05 — Storyteller + Lore · **Question** "Does the city tell the story?" · **Read** 2026-12-26 02:55–03:08 (Europe/Brussels).
The tree is not stable: peer agents mutated `doctrine/theory-codex/` while I read it (`codex-prompt.txt` → `doctrine-prompt.txt` → `doctrine-prompt.md`, grown 1,380 → 1,744 lines). Every `file:line` below was observed in this session.

## Verdict

**Conditional pass — the city tells the story richly and the Wave 98/99 voice fixes have landed, but the machine that kept the story faithful to the game has been deleted, and the city's most distinctive voice (Markus Vellus/Velium) now lives in an untracked, unserved theory layer.**

The served canon is the strongest it has ever been. `doctrine/lore-doctrine-and-culture.md` is a coherent constitution:

- the Volumina 0–XIX table (`:17–42`) and the five enforcement clauses (`:44–54`);
- the *Cursus Honorum* and abolished magistracies (`:56–64`) and the Census + *Damnatio Memoriae* (`:66–74`);
- the founding narrative (`:78–89`) and the succession protocol (`:120–130`);
- nine profiled *Culturae* chronicles, each with an Official Lesson and a *Commentarium Velianum* (`:141–188`);
- the Seven Pillars (`:196–207`), Ten Inquiries (`:214–225`), and the Oath (`:233–247`) — all narrated in Markus Vellus's voice (`:9`, `:53`, `:179`, `:249`).

In-game the bronze now fits the verdict (`verdictActaFace`, `actaDiurna.ts:317`), the Veteran speaks the belief line (`actaDiurna.ts:654–659`), and a landed Jungen strike raises a whispered Acta line naming the target (`jungenStory.ts:337`).

Three regressions threaten that story. First, commit `2a048de` deleted the four doc-parity suites and `docParityRegistry.ts` — 13,760 lines enforcing "docs are gameplay" fidelity — leaving 22 residual cases. Second, the full authorial voice (Markus Velium the philosopher, the *Manus Velium*, the *Commentarium Velianum*) is now being authored into `doctrine/theory-codex/doctrine-prompt.md` (1,744 lines), untracked and wired to no `src/` surface. Third, that authoring has already introduced a naming fork — **Vellus** (Magister Umbrae) vs **Velium** (philosopher) vs **Velianum** — that the served canon does not resolve.

**Grade: C+ / conditional pass.** Do not add a new narrative surface. Re-anchor the lore, serve the theory-codex or delete it, and fix the Vellus/Velium naming before it forks further.

**The brief's questions, answered.**

- *Does the city tell a story in 3D?* Yes — more than Wave 98: the bronze verdict face is authored, not clipped; the veteran speaks the belief line; the whisper posts in the Acta; the landmark plaques and the Markus hologram stand in the world.
- *Where does the story break?* No longer at the bronze (L-98-01 is fixed). It breaks at the enforcement layer (doc-parity deleted) and in the arena trial (the sand still cries `MORS!` on a nonlethal rite, S-05).
- *One vivid beat, no new dashboard.* See W2-LORE-201-01: re-anchor the lore, not a new surface.

## Evidence inspected

**Commands run (read-only) and their results:**

- `git rev-parse HEAD` → `cc20efbd1c6ce099fc733cfe998f9a7d87680e32`; `git log --oneline -8` → `cc20efb fix: restore doctrine documents destroyed by rogue doc pruning…`, `2a048de refactor: remove parity test suites and prune outdated documentation sections`, `f67247b`, `2ba3952 docs: close Wave 200`.
- `git status --short` → `M scripts/test-parity-manifest.json`, `M scripts/gamedev-wave.mjs`, `M src/game/gamedevWaveGate.test.ts`, `M .agents/skills/lex-gamedev-team/SKILL.md`, `M docs/gamedev-team/{ELICITATION-CADENCE,WAVE-201-PLAN,backlog-ledger}.md`, untracked `?? doctrine/theory-codex/` and `?? docs/gamedev-team/wave-201/`.
- `git show 2a048de --stat` → deleted `arenaDocParity.test.ts` (1,117), `docParityArena.test.ts` (4,665), `docParityCivic.test.ts` (3,307), `docParityRegistry.ts` (2,892), `docParityWorld.test.ts` (1,779) — 13,760 lines. `cc20efb --stat` restored the 12 pruned `doctrine/*.md` + `atlantis-jungen.html` but did **not** restore those four suites.
- `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts` → **25 cases, pass 1, fail 0** (52.9 ms).
- `ls src/game/*.test.ts | wc -l` → **316**; manifest `"files": 316` (Wave 200 close was 320 — exactly the four deleted suites).
- `grep -rn --include='*.ts' --include='*.tsx' 'theory-codex|Governance_Framework|doctrine-prompt|AI_Governance' src/` → **0 matches**.
- `grep -n 'verdictBeliefLine|VERDICT_BELIEF_LINES' src/game/propagandaEngine.ts` → `:53`, `:60`; `sed -n '53,64p'` → verbatim `VERDICT_BELIEF_LINES`: slay `"The city holds its breath; fear rises in the Forum."`, spare `"The city breathes easier; trust rises in the Forum."`, humiliate `"The city laughs, and mutters behind their hand; resentment rises in the Forum."`.
- `grep -n 'actaDiurnaVeteranBlurb' src/game/actaDiurna.ts` → `:654` (comment `:655` "Wave 99: after an arena verdict the veteran says what the city now believes"); `grep -n 'jungenActaFaceFor' src/game/jungenStory.ts` → `:337`.
- `grep -n 'MORS|arena_trial|trial' src/game/arenaBarker.ts` → only `:196` `'MORS! {target} was finished…'` — no trial branch.
- `grep -n 'Markus|Vellus|Velium|Velianum|Umbrae' doctrine/theory-codex/doctrine-prompt.md` → `Markus Velium` at `:1620,1626,1632`; `Manus Velium` at `:896,1208`; `Commentarium Velianum` at `:1608`; `Codex Occultus` at `:1640`.
- `wc -l doctrine/theory-codex/*` → `Atlantis_AI_Governance_Framework.txt` **348**, `doctrine-prompt.md` **1,744** (219 headings; 2,092 total, untracked).

**Files read in full or in part:** `doctrine/lore-doctrine-and-culture.md` (full, 254 lines — the served canon); `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` (head); `doctrine/theory-codex/doctrine-prompt.md` (Vellus/Velium passages + heading census); `docs/gamedev-team/{WAVE-201-PLAN,REPORT_TEMPLATE}.md`; `docs/gamedev-team/wave-98/{00-synthesis,05-storyteller-lore}.md`; `src/game/{actaDiurna,expandedDoctrineLore,companionLore,propagandaEngine}.ts`; `src/components/ImperiumWorld3DView.tsx` (landmark/plaque regions); `src/game/{doctrineFidelity.test,docs.test}.ts`.

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| S-01 | P1 | `git show 2a048de --stat`: `docParityRegistry.ts` 2,892, `docParityArena.test.ts` 4,665, `docParityCivic.test.ts` 3,307, `docParityWorld.test.ts` 1,779, `arenaDocParity.test.ts` 1,117 deleted. Residual `doctrineFidelity.test.ts:228` (6 cases), `docs.test.ts:274` (16 structural cases). Unit count 320→316; manifest `"files": 316`. | "Docs are gameplay" (CLAUDE.md) is unenforced. A future edit can delete a served Volumen § or a chronicle from `doctrine/*.md` and nothing fails — the story drifts from the simulation silently. `cc20efb` restored the prose but kept the suite removal, so the gap is committed. | Restore a focused doctrine-fidelity unit test pinning the load-bearing clauses (W2-LORE-201-01). Do not resurrect the 13,760-line wall. |
| S-02 | P2 | `?? doctrine/theory-codex/`; `doctrine-prompt.md` 1,744 lines / 219 headings; `grep` for `theory-codex|doctrine-prompt` in `src/` → 0 matches. | The richest narrative voice — Markus Velium the philosopher (`:1620–1632`), the *Manus Velium* (`:896,1208`), the *Commentarium Velianum* (`:1608`), the *Codex Occultus* (`:1640`) — is being authored into an untracked, unserved file. Players see none of it; nothing tests it; it can fork from the served canon. | Commit it and reference it from a served doc (Codex / `docs/dev/artwork-gallery.md`), or delete it. Pick one canon for the governance story. |
| S-03 | P2 | `doctrine/lore-doctrine-and-culture.md` uses **Markus Vellus** (`:5,9,53,179,249`) and **Manus Velium** (`:139,186`); `doctrine-prompt.md` introduces **Markus Velium** (`:1620,1626,1632`) and **Commentarium Velianum** (`:1608`). | The city's signature narrator has three near-identical name-stems (Vellus / Velium / Velianus) across two files, and the served canon never says whether the Magister Umbrae and the philosopher are one man. Quoting the voice becomes unreliable. | Choose one spelling (recommend Vellus for the man, Velianum for the commentary) and reconcile both files, with a test pin on the name. |
| S-04 | P2 | `actaDiurna.ts:43` `ACTA_DIURNA_CATEGORY = 'Forum Gazette';` (Wave 98 L-98-09 never landed). | The city's own civic artifact labels itself with a 17th-century Venetian word in a Roman diegesis. Cosmetic, but it is the print the storyteller's audience reads first. | Rename to `Acta` / `Forum Acts` and update the matching `actaDiurna.test.ts` pins. |
| S-05 | P2 | `arenaBarker.ts:196` `'MORS! {target} was finished — the mob will quote this for cycles.'`; `grep -n 'trial' src/game/arenaBarker.ts` → 0 hits (no `arena_trial` branch). Wave 98 L-98-02/W2-LORE-98-02 still open. | In the nonlethal Trial of the Thumb the Praeco still cries `MORS!` and narrates a finished opponent, then the thumb says `Spared!`. The player answers a rite already narrated as an execution. | Gate the kill/finisher beats of `deriveBoutBeats` on `arena_trial` (nonlethal yield lines; `MORS` for blood cards only). |

**Wave 98 → Wave 201 reconciliation (what landed, what stayed open):**

- W2-LORE-98-01 (verdict fits the bronze + crier says the consequence) → **LANDED**: `verdictActaFace` (`actaDiurna.ts:317`), `verdictBeliefLine` (`propagandaEngine.ts:60`), veteran wiring (`actaDiurna.ts:659`).
- L-98-01 (bronze clipped the verdict) → **CLOSED**; L-98-03 (belief was silent) → **CLOSED**.
- L-98-02 / W2-LORE-98-02 ("the trial never says MORS") → **STILL OPEN** (S-05).
- L-98-09 ("Forum Gazette" anachronism) → **STILL OPEN** (S-04).
- W2-VOICE-97-02 (statute citation in the cycle-1 headline) → **UNVERIFIED** (did not re-probe the default face).

**What is already strong (do not regress):**

- One verdict voice (`verdictActa`, `actaDiurna.ts:195`) feeding both thumb and settlement; `verdictActaFace` (`:317`) keeps victim + outcome within `ACTA_FACE_LINE_MAX = 56` (`:553`).
- `verdictBeliefLine` (`propagandaEngine.ts:60`) spoken by the Veteran (`actaDiurna.ts:659`).
- The whisper surface: `jungenActaFaceFor` (`jungenStory.ts:337`) + `whisperFaceHeadline`/`newestActaChronicle`/`whisperIsNewerThanSource` (`actaDiurna.ts:390–423`).
- The expanded canon is served and consumed: `expandedDoctrineLore.ts`, `companionLore.ts`, and six authored story files (`chanceryStory.ts` 427, `jungenStory.ts` 795, `aetherSanctuaryStory.ts` 236, `nocturneStory.ts` 302, `madchenYardStory.ts` 189, `marbleStory.ts` 74) all referenced by `src/App.tsx`.

## Wave-2 task

### W2-LORE-201-01 — Re-anchor the lore: restore a doctrine-fidelity gate and reconcile the theory-codex

- **Goal:** The city's constitution (`doctrine/*.md`) is its story; make that story single-sourced and machine-checked again. Restore one focused doctrine-fidelity unit test that fails when a served lore clause is removed, and resolve the untracked `doctrine/theory-codex/` (commit it and serve it, or delete it) so the tree has one canon and one Vellus/Velium spelling.
- **Files:** `src/game/doctrineFidelity.test.ts` (extend with ≥3 lore-clause pins: a Volumen § in `doctrine/lore-doctrine-and-culture.md`, a chronicle vignette in `src/game/expandedDoctrineLore.ts`, the `ACTA_DIURNA_CATEGORY` string and the `Markus Vellus` spelling); `scripts/test-parity-manifest.json` (lead-only refresh); `doctrine/theory-codex/` (commit `Atlantis_AI_Governance_Framework.txt` + `doctrine-prompt.md` and reference them from `docs/dev/artwork-gallery.md` or the Codex, or delete them).
- **Acceptance:** (1) `doctrine/theory-codex/` is either removed or committed and reachable from a served doc; (2) deleting a pinned clause (e.g. `§0.0 Accepta una, accepta omnia`) from `doctrine/lore-doctrine-and-culture.md` makes `doctrineFidelity.test.ts` fail; (3) `./node_modules/.bin/tsx --test src/game/doctrineFidelity.test.ts src/game/actaDiurna.test.ts` exit 0; (4) `npm run --silent test:parity` green at the refreshed count; (5) one spelling for the narrator (`Markus Vellus`) across both files.
- **Out of scope:** re-creating the 13,760-line doc-parity wall; changing any doctrine narrative voice or balance; new UI/GLB/SFX/E2E; re-adding the deleted `docParity*.test.ts` suites; editing `docs.test.ts`'s structural checks.
- **Runner-up:** W2-LORE-201-02 — land L-98-09: rename `ACTA_DIURNA_CATEGORY` from `Forum Gazette` to `Acta`/`Forum Acts` (`actaDiurna.ts:43`).
- **Runner-up 2:** W2-LORE-201-03 — land L-98-02/W2-LORE-98-02: gate the `arenaBarker.ts:196` `MORS!`/finisher pools on `arena_trial` so the nonlethal Trial never narrates a finished opponent.

## Confidence

**High** on the executed evidence: I ran `tsx --test src/game/actaDiurna.test.ts` (25 cases, green) and the `git show --stat` / `git status` / bounded `grep` commands above; every `file:line` in the Findings table was read or produced by a command in this session.

**Medium** on the theory-codex characterization: the file changed under me mid-review (`doctrine-prompt.txt` → `.md`, 1,380 → 1,744 lines), so its final shape, name, and intent are not fixed.

**Medium** on the severity of S-01: I confirmed the suites are deleted and the residual checks are structural rather than doctrinal, but I did not demonstrate a live drift — no failing run was produced by me.

**Unverified:**

- No browser, screenshot, or E2E: I did not watch the bronze re-ink, the veteran speak, or the whisper post in the 3D world.
- I did not run `npm test` (full 316-file fleet), `npm run lint`, `npm run --silent test:parity`, or `node scripts/gamedev-wave.mjs --wave 201` — no claim here rests on a full-suite result.
- I did not read every `doctrine/*.md` body line-by-line (only `lore-doctrine-and-culture.md` in full; the others via the prune/restore `--stat` and earlier wave notes).
- I did not read `doctrine-prompt.md` end-to-end (1,744 lines); I read the Vellus/Velium passages and the heading census, not every §.
- I did not verify whether `doctrine/theory-codex/` is consumed by any non-`src/` script, prompt loader, or external tool outside `src/`, `scripts/`, `docs/`, `.agents/`.
- I did not re-probe `actaDiurnaInscription`'s default face, so W2-VOICE-97-02 (statute citation `§9999.9999` in the cycle-1 headline) is neither confirmed fixed nor confirmed open.
- The working tree is concurrently edited by peer seats; the anchors above are the snapshot I read, not a promise about the tree seconds later.

Read-only review; no app/tests/git changes — only file written is this report.