# Wave 102 — Lane B report

Lane B · w102-verdict · task-99 · W2-LORE-101-01 / W2-PROP-101A / W2-PSYCH-101-01 · 2026-12-24 · HEAD `eba98ea` · lane edits in the working tree (no commit made by this lane).

## Verdict

**PASS — the verdict reads as prose first, every number is one closed disclosure away, a trial verdict preaches its belief, the bronze Acta face prints the victim whole or not at all, and the inner cost is named where it is paid.**

- Top finding (B1): the auto-opened "The Verdict" sheet was a price list before this lane.
  - Three thumb captions carried favour/satiety/chant arithmetic; a patron −4, grade math and trial meta all sat in the default-visible face.
  - Now the default face is prose only, and every one of those figures lives in a single closed `<details data-testid="spectacle-verdict-reckoning">` ("Read the reckoning") directly above Conclude.
- B1 in one line: the three thumb buttons keep their exact labels, `data-*` attributes and testids.
  - `verdictFavourLine`, grade math, the trial meta line, the patron −4 price and the humiliate inner-cost sentence are all rendered only inside the closed disclosure.
- B2 top finding: `verdictActaFace` used to clip a long victim to its first word ("Wild Caspian Lion" → "Wild").
  - It now prints the whole name with the verdict tail when it fits, else the whole name without the tail, else a complete verdict-distinct sentence that shares no word with the name — never a fragment, never an ellipsis.
- B2 second finding: trial (`arena_trial`) spare/humiliate verdicts returned before `settleVerdictPropaganda`, so the city's belief never moved on a trial.
  - `strategyEngine.ts:3612` now settles the belief for trials as it already did for the arena (slay fear +2, spare trust +2, humiliate resentment +2).
  - The verdict's belief sentence is rendered on the victory receipt next to "The mob remembers".
- B3 top finding: a successful Manipulate took −6 Affinity while its toast and button copy named only Ethics.
  - Both now name Affinity; the Rite of Consequence diff now names Auctoritas, vow streak and vows-kept totals, and states in words when the Vow of the Empty Cup is voided or kept.
- Checks: focused suites all green on the final tree.
  - Passed: `voiceProse.test.ts` 8/8, `actaDiurna.test.ts` 19/19, `verdictMemory.test.ts` 12/12, `arenaVerdictCamera.test.ts` 16/16, `propagandaEngine.test.ts` 24/24, `spectacleInterventions.test.ts` 42/42 plus 17 other focused test files (23 files in all); `npx tsc --noEmit` exits 0.
  - Full `npm test`, build, parity and E2E were deliberately **not** run (task verify scope).
- Scope: display/prose only except the one-line trial belief settlement (the engine effect the brief asks for: "trial pays its +2").
  - No payout numbers changed; no other engine rule changed; `scripts/test-parity-manifest.json` was not edited; no peer work reverted.
- Two files outside the listed writeScopes were also edited and are flagged for the lead.
  - `src/components/RiteOfConsequence.tsx` — the Rite diff helper named in the B3 brief.
  - `src/game/verdictMemory.test.ts` — its trial pin asserted the pre-lane "returns the campaign unchanged" identity.

## Evidence inspected

- `docs/gamedev-team/wave-101/00-synthesis.md:53-72` — Lane B brief (B1/B2/B3 goals, files, acceptance, out of scope).
- `docs/gamedev-team/wave-101/05-storyteller-lore.md:107` (W2-LORE-101-01), `docs/gamedev-team/wave-101/15-propagandist.md:125` (W2-PROP-101A), `docs/gamedev-team/wave-101/03-player-psychology-personas.md:131` (W2-PSYCH-101-01) — the three seat findings.
- `team_task_get task-99` (revision 2) — writeScopes, frozen headings, report length 150–260 lines, verify = focused suites + `npm run lint`, no full `npm test` / build / parity / E2E.
- Pre-lane `src/components/CombatArena3D.tsx` verdict-sheet region (was ~7705–8062): the price sentences and `verdictFavourLine` were default-visible; `spectacle-verdict-belief` did not exist; patron ask said "…or the patron takes −4 favour."
- Pre-lane `src/game/actaDiurna.ts`: `clipVerdictVictimName` + `VICTIM_NAME_CONNECTORS` cut names at word boundaries to fit `ACTA_VERDICT_ACT_MAX = 44`.
- Pre-lane `src/game/strategyEngine.ts`: `applyArenaOutcomePost` began `const isArena = outcome.missionType === 'gladiator_games' || outcome.spectator === true; if (!isArena) return campaign;` so `arena_trial` never reached `settleVerdictPropaganda` (defined at `strategyEngine.ts:3799`).
- `src/game/propagandaEngine.ts` — `verdictBeliefDelta` (`:41`, slay fear +2, spare trust +2, humiliate resentment +2) and `verdictBeliefLine` (`:60`) already existed and are reused unchanged; `addPropagandaBelief` (`:72-87`).
- Pre-lane `src/game/lifeSimEngine.ts` manipulate: `nextAffinity = clampAff(nextAffinity - 6)` while the success summary at `:611` named Ethics only. `src/components/PolityView.tsx:3157` button copy named "· -11 Ethics" only.
- `src/components/RiteOfConsequence.tsx:42-121` — `diffConsequences(before, after)` is the shared state-diff consumed by the household Rite of Consequence; it nudged numeric fields through `push(label, n)` but had no vow/Auctoritas lines.
- `src/game/asceticEngine.ts:159-167` — `asceticAuctoritas(campaign)` (normalised, 0–100); `asceticVowOf` normaliser; Empty-Cup voiding gives back Auctoritas, streak step and stipend.
- `src/game/actaDiurna.test.ts` (pre-lane Wave 99 cases pinned the clipped "Wild"/fragment behaviour), `src/game/voiceProse.test.ts` (6-case consolidated runner), `src/game/verdictMemory.test.ts:583-615` (trial settlement identity pin), `src/game/arenaFinisher.test.ts:106` ("humiliate · rivals −2 atk / −1 arm" stays), `src/game/arenaTrial.test.ts` (lane A in flight).
- E2E copy pins (read only, not run): `tests/e2e/arena-verdict-auto.mjs:14,414,455,459`; `tests/e2e/arena-humiliation.mjs:95-105,151-168,175-191,268-271,528-537`.
- Report gate `scripts/gamedev-wave.mjs` — heading patterns, evidence anchor, "Unverified" word, read-only footer; sibling report `docs/gamedev-team/wave-102/04-server-clamp.md` for shape.

## Findings

### B1 — prose verdict face + closed reckoning (`src/components/CombatArena3D.tsx`)

| Lines (current) | Change |
|---|---|
| `src/components/CombatArena3D.tsx:7740-7748` | The sheet's close glyph is now `✕` (U+2715) instead of `×`; the `×` multiplier character no longer appears in the default-visible face. `data-testid="arena-overlay-close"` and `aria-label="Close verdict sheet"` unchanged. |
| `src/components/CombatArena3D.tsx:7815-7903` | Thumbs block: each button now carries only a prose label ("Spare the fallen — thumb up", "Slay the fallen — thumb down" or, on a trial, "The rite forbids the downward thumb", "Humiliate the fallen — thumb sideways"). No digit, arithmetic or favour word is in the visible label; the only remaining sentence is the patron ask "Give the thumb they named, or the patron will not forget." (`:7831`) and the chant forecast "— give the thumb they call for, and the tiers will remember it; deny them and they will not forget." (`:7844-7847`). All `data-favour`, `data-satiety`, `data-chant`, `data-chant-favour`, `data-verdict`, `data-required-verdict`, `data-defiance-favor`, `data-request-id`, `disabled`, `title` and testids are preserved for tests/E2E. |
| `src/components/CombatArena3D.tsx:7905-7921` | New `<details data-testid="spectacle-verdict-reckoning">` with `<summary>Read the reckoning</summary>` (closed by default), placed inside the actions column above `combat-conclude`. Holds the trial meta line at `:7916-7918` ("A nonlethal vetting rite · no purse · no XP · no career marked") and the grade math at `:7921-7939` (`spectacle-verdict-grade-math`, `arena-humiliation-reaction`). |
| `src/components/CombatArena3D.tsx:7940-8013` | The three prices (`spectacle-verdict-price-spare` `:7943`, `-price-slay` `:7963` arena / `:7983` trial, `-price-humiliate` `:7992`) moved inside the closed disclosure. The `verdictFavourLine` outputs (`-spare-favour` `:7949`, `-slay-favour` `:7969`, `-humiliate-favour` `:8001`) remain, with their testids, only under the disclosure. The former tooltip sentences are now rendered verbatim as muted `<div>` lines (`:7958`, `:7978`, `:8010`); the humiliate block keeps the summary "humiliate · rivals −2 atk / −1 arm" and now leads with "Humiliate — inner cost: −2 Ethics · +2 Dominance · +1 Tyranny." (`:7994-7997`). Patron refusal note "patron −4 if refused" stays per named thumb (`:7952-7956`, `:7972-7976`, `:8004-8008`). |
| `src/components/CombatArena3D.tsx:8015-8019` | `spectacle-verdict-patron-price` ("Give the thumb they named, or the patron takes −4 favour.") is inside the closed disclosure; the visible patron ask no longer quotes a number. |
| `src/components/CombatArena3D.tsx:8022-8079` | Receipt (`spectacle-verdict-receipt`) keeps every `data-*` and narrates the crowd in prose; a new belief line sits on it (B2 below). |
| `src/components/CombatArena3D.tsx:6086`, `:7341` | Removed the patron "will take −N favour" suffix from the pre-verdict HUD ask so the −4 price is not leaked outside the closed reckoning (the HUD still names the patron and the thumb they ask for). |

Notes for reviewers: the always-visible verdict header card (`spectacle-verdict`, grade label/latin/verdict line/imperator line/`spectacleResultLine`) is untouched — those strings are prose at runtime (`spectacleResultLine`, `:5135-5148`, contains no digits); the `crowdDemandResult` and wager blocks are pre-existing and not part of the B1 price list. The testid `spectacle-verdict-belief` appears once on the receipt; the reckoning holds all others once each in the `victory && onSpectacleVerdict` branch and the sheet keeps `data-favour`, `data-satiety`, `data-chant-favour`, `data-grade`, `data-spectacle`, `data-purse-bonus`, `data-verdict`, `data-favour-before`, `data-favour-after`, `data-applied-favour`, `data-chant-matched`.

### B2 — trial belief + whole-victim Acta face + belief on receipt

| File / lines | Change |
|---|---|
| `src/game/strategyEngine.ts:3608-3613` | `applyArenaOutcomePost` now starts with `if (outcome.missionType === 'arena_trial') return settleVerdictPropaganda(campaign, outcome);` so a trial spare/humiliate settles its belief exactly once (trust +2 / resentment +2; a refused slay never gets here and still writes nothing). The arena path below is untouched. |
| `src/game/actaDiurna.ts:207-219` | Wave 102 doc on `verdictActaFace`; `ACTA_VERDICT_ACT_MAX = 44` unchanged. |
| `src/game/actaDiurna.ts:235-291` | Deleted `clipVerdictVictimName` and `VICTIM_NAME_CONNECTORS`; added `VERDICT_FACE_FALLBACKS` (six whole-sentence acts per verdict: slay `Death takes its due` … spare `Mercy prevails` … humiliate `Laughter rings out` …), `nameWords` `:271-276`, `avoidsVictimName` `:279-283` (rejects any candidate sharing a ≥2-char word with the victim, and any ≥4-char substring), `verdictFaceFallback` `:286-291`. |
| `src/game/actaDiurna.ts:293-317` | `verdictActaFace(verdict, input, maxAct = 44)` new ladder: no victim → long fallback or `the foe` when it fits, else `null`; 1) `prefix + whole name + tail` if within limit; 2) `prefix + whole name` (tail dropped, name never split); 3) `verdictFaceFallback(verdict, name, limit)`; no part of a long name is printed when even the bare name cannot fit. Prefixes: slay `The arena claims `, spare `The sands spare `, humiliate `The sands mock `. No ellipsis. |
| `src/game/propagandaEngine.ts` | No change needed — `verdictBeliefDelta` / `verdictBeliefLine` pre-existed; the brief's file list was permissive here. `propagandaEngine.test.ts` already covers the belief lines and was not edited. |
| `src/components/CombatArena3D.tsx:113` | `import { verdictBeliefLine } from '../game/propagandaEngine';` |
| `src/components/CombatArena3D.tsx:8045-8047` | On the receipt: `<div data-testid="spectacle-verdict-belief" data-verdict-belief={verdictReceipt.choice}> {verdictBeliefLine(verdictReceipt.choice)} </div>` — the belief sentence is on the card itself (slay "The city watches the sand and learns to fear." / spare "…trust." / humiliate "…resentment." per the existing helper), for arena and trial alike. |

Handoff / stale pins outside the lane's write scope (not edited; must be refreshed by their owners or the lead):
- `tests/e2e/arena-verdict-auto.mjs:455` expects the visible patron ask "…or the patron takes −4 favour." (now the closed-disclosure sentence) and `:459` expects the visible note "patron −4 if refused" (now inside `<details>`); `:414` still passes because the bill's "−4 favour" is unchanged.
- `tests/e2e/arena-humiliation.mjs:166-168` expects each thumb chip's visible text to contain "favour ±N · satiety ±M · chant ±N"; chips are now prose (data attributes unchanged), so those three assertions need to read the closed reckoning instead. `:151` comment is stale likewise.

### B3 — the inner cost is visible at the moment of choice

| File / lines | Change |
|---|---|
| `src/game/lifeSimEngine.ts:611` | Manipulate success summary now ends `(-11 Ethical Score, -6 Affinity, +1 Ethical Debt, +1 Persuasion).` — the −6 Affinity the engine already applied at `:604` is named. Only this line of the shared file is lane B's; the other `lifeSimEngine.ts` hunks in `git diff` are lane A's heir work. |
| `src/components/PolityView.tsx:3157` | Manipulate button copy: `CHA+PRS · +Favor & up to 55 DA, once per cycle · -11 Ethics · -6 Affinity if it lands`. |
| `src/components/RiteOfConsequence.tsx:3` | `import { asceticAuctoritas, asceticVowOf } from '../game/asceticEngine';` |
| `src/components/RiteOfConsequence.tsx:79-95` | After the vow state diff: if `emptyCupKeep` disappeared → "The Vow of the Empty Cup is voided — its Auctoritas, streak step and stipend are given back."; if it appeared → "The Vow of the Empty Cup is kept this cycle."; else if `lastCycle` changed to `after.cycle` → "A vow is kept this cycle." Then numeric rows `Auctoritas` (`asceticAuctoritas(after) - asceticAuctoritas(before)`), `Vow streak` and `Vows kept (total)` from the simulated before/after state. Reads only. |

### Tests changed (not in `scripts/test-parity-manifest.json`; lead/parity owner must refresh it — parity was not run per brief)

- `src/game/voiceProse.test.ts:45` `victorySheetSource`, `:155` `jsxVisibleText`, `:184` `victorySheetDefaultText` — test-only JSX readers (default text drops `<details>…</details>` and comments, keeps text nodes and string literals).
- `src/game/voiceProse.test.ts:341-437` — new case **W2-PROP-101A** (B1): one closed reckoning before Conclude; default-visible sheet text has no arithmetic, digits, `+`, `%`, `×`, `−`, or favour/satiety/streak words; each thumb label is prose; the three former tooltip sentences appear word-for-word inside the reckoning; the humiliate block inside the reckoning carries `−2 Ethics`, `+2 Dominance`, `+1 Tyranny`, `−2 attack`, `−1 armour`; all testids exist once; belief line is on the receipt via `verdictBeliefLine(choice)`.
- `src/game/voiceProse.test.ts:439-489` — new case **W2-PSYCH-101-01** (B3): manipulate summary names `-6 Affinity` and `-11 Ethical Score`; PolityView button names `-6 Affinity`; runtime `diffConsequences` on synthetic before/after states yields the voided-vow sentence + `Auctoritas −5`, `Vow streak −1`, `Vows kept (total) −1`, and a kept vow yields `Auctoritas +5`, `Vow streak +1`; helper source reads `asceticAuctoritas(after) - asceticAuctoritas(before)`. Imports `diffConsequences` from `RiteOfConsequence` (`:10-11`).
- `src/game/voiceProse.test.ts:491` — runner renamed to "voiceProse.test.ts — 8 cases" (was 6; case 7 also added by this lane).
- `src/game/verdictMemory.test.ts:11,612-629` — trial settlement assertion now destructures `propagandaBelief`, asserts the rest of the campaign is unchanged, and asserts `addPropagandaBelief(beliefBefore, { resentment: 2 })` with the trial act not posted twice.
- `src/game/actaDiurna.test.ts:786` (renamed/extended: "Wave 99/102 — the Acta face carries the arena verdict, prints the victim whole once and stays ≤ 56 chars") and `:834-897` (new: "Wave 102 — the Acta face never prints a fragment of a victim name: whole once or none at all").
- Case counts for the manifest: `voiceProse.test.ts` 6 → 8 cases (two case names added/changed); `actaDiurna.test.ts` stays 19 cases (two names/assert bodies changed); `verdictMemory.test.ts` stays 12 cases (assert body shifted).

### Files this lane changed (all in the working tree, none committed)

- `src/components/CombatArena3D.tsx` — B1 prose face + closed reckoning, B2 receipt belief line and `verdictBeliefLine` import, HUD patron-price suffix removal. Other hunks in this shared file (dose tray, leitmotif) belong to lanes A and E.
- `src/game/strategyEngine.ts` — one added line: the `arena_trial` branch at `:3612`.
- `src/game/actaDiurna.ts` — whole-victim-or-none `verdictActaFace`; clipping helper removed.
- `src/components/PolityView.tsx` — Manipulate button copy at `:3157`.
- `src/game/lifeSimEngine.ts` — Manipulate success summary at `:611` only (the other hunks in this shared file are lane A's heir work).
- `src/components/RiteOfConsequence.tsx` — Rite diff vow/Auctoritas lines (outside listed writeScopes, required by B3 and flagged).
- `src/game/voiceProse.test.ts` — 6 → 8 cases and the test-only JSX readers.
- `src/game/actaDiurna.test.ts` — two face cases renamed/extended (19 cases).
- `src/game/verdictMemory.test.ts` — trial settlement pin rewritten (outside listed writeScopes, required by the trial-belief change and flagged).
- `docs/gamedev-team/wave-102/02-verdict-prose.md` — this report.
- Not touched: `scripts/test-parity-manifest.json`, `src/game/propagandaEngine.ts` (needed no change), any peer-owned test file.

### Commands run (final tree, HEAD `eba98ea` + working-tree lane edits)

- `./node_modules/.bin/tsx --test src/game/arenaVerdictCamera.test.ts src/game/actaDiurna.test.ts src/game/propagandaEngine.test.ts src/game/spectacleInterventions.test.ts src/game/voiceProse.test.ts` → 5 files pass (16 / 19 / 24 / 42 / 8 cases), fail 0.
- `./node_modules/.bin/tsx --test src/game/arenaFinisher.test.ts src/game/arenaVerdictFallen.test.ts src/game/firstBloodThumb.test.ts src/game/firstBloodAftermath.test.ts src/game/verdictMemory.test.ts src/game/arenaPatronage.test.ts src/game/spectacleGrade.test.ts src/game/arenaPlayability.test.ts src/game/arenaTrial.test.ts src/game/arenaPropaganda.test.ts src/game/domusCeremonyWiring.test.ts src/game/asceticEngine.test.ts src/game/verdictClips.test.ts` → 12 of 13 green on the first pass; the one failure was `verdictMemory.test.ts` (stale trial-identity pin, see Findings), fixed, then re-run 12/12 pass.
- `./node_modules/.bin/tsx --test src/game/npcSentiment.test.ts src/game/worldFirstOnboarding.test.ts src/game/propagandaFeedback.test.ts src/game/worldRites.test.ts src/game/worldRitesMachine.test.ts` → 5 files pass (5 / 5 / 2 / 28 / 9 cases), fail 0.
- Final re-run after the test edits: `./node_modules/.bin/tsx --test src/game/voiceProse.test.ts src/game/verdictMemory.test.ts src/game/actaDiurna.test.ts` → 3/3 pass (8 / 12 / 19 cases), fail 0.
- `npm run lint` (= `./node_modules/.bin/tsc --noEmit`) → exit 0 on the mid-lane tree and again on the final tree after all test edits.
- Not used as evidence in this lane: full `npm test` (a background run started before re-reading the verify scope was killed; no output is relied on), `npm run build`, `node scripts/test-parity.mjs`, E2E.

### Acceptance evidence against the brief

- B1 "default face has no arithmetic": `voiceProse.test.ts:341-437` extracts the real sheet's default-visible text (details and comments removed) and asserts no digit, `+`, `%`, `×`, `−` or favour/satiety/streak word; also asserts each thumb label is prose only. **Passed.**
- B1 "the reckoning is behind one closed disclosure": `voiceProse.test.ts` counts one `<details>` (`spectacle-verdict-reckoning`, summary "Read the reckoning") above Conclude and asserts every price/grade/trial/patron testid is inside it. **Passed.**
- B1 "existing testids preserved": listed under Findings B1; `voiceProse.test.ts` asserts exactly-once presence of each. **Passed.**
- B2 "trial pays its +2": `verdictMemory.test.ts:612-629` runs the real `applyCombatOutcome` on a trial humiliate and asserts belief resentment +2 with nothing else moved. **Passed.**
- B2 "face names the whole victim or none": `actaDiurna.test.ts:786,834-897` (19 cases green) covers whole-with-tail, whole-without-tail and no-fragment fallback; no clipping code remains in `actaDiurna.ts`. **Passed.**
- B2 "belief line sits on the victory receipt": `CombatArena3D.tsx:8045-8047`; asserted by `voiceProse.test.ts:341-437`. **Passed.**
- B3 "Rite diff lists vow/Auctoritas/streak lines": `RiteOfConsequence.tsx:79-95`; runtime `diffConsequences` asserted in `voiceProse.test.ts:439-489`. **Passed.**
- B3 "manipulate summary names Affinity": `lifeSimEngine.ts:611`, `PolityView.tsx:3157`; asserted in `voiceProse.test.ts:439-489`. **Passed.**
- B3 "humiliate inner costs on its face": `CombatArena3D.tsx:7992-7998` inside the closed reckoning; asserted by `voiceProse.test.ts:341-437`. **Passed.**
- Out of scope kept: no engine/payout change beyond trial belief settlement; no dossier rewrite; no receipt-number memory; no capped broadcast.

### Handoff checklist

- [ ] Lead / parity owner: refresh `scripts/test-parity-manifest.json` for the three test files above (new case names W2-PROP-101A, W2-PSYCH-101-01, the renamed Wave 99/102 + Wave 102 acta names, voiceProse 6→8 logical/registered cases, shifted assertions).
- [ ] Lead / E2E owner: update `tests/e2e/arena-verdict-auto.mjs:455,459` and `tests/e2e/arena-humiliation.mjs:166-168` to the new prose face (assert data attributes on chips, then open `spectacle-verdict-reckoning` for the numeric lines).
- [ ] Lead: note that `src/components/RiteOfConsequence.tsx` and `src/game/verdictMemory.test.ts` were edited although outside the listed writeScopes; they are required by the B3 Rite-diff brief and by the trial-belief change respectively.
- [ ] Integrator: review the combined `CombatArena3D.tsx` / `lifeSimEngine.ts` diff — lane B hunks are the ones listed above; dose-tray/leitmotif and heir hunks belong to lanes A and E.

## Wave-2 task

**W2-VERDICT-PROSE-102-02 — one shared verdict copy table and E2E coverage of the closed reckoning.**

- Why: the prose face and the closed reckoning now match, but the wording lives inline in a 400-line JSX block, and the two E2E files still pin the pre-lane price strings. A future copy edit can silently re-expose a number outside the disclosure.
- Scope: extract the verdict-face sentences, patron ask, chant forecast and reckoning copy into a small pure module (e.g. `src/game/verdictProse.ts`) consumed by `CombatArena3D.tsx`; keep every existing `data-testid`/`data-*` and the engine payout untouched; update the two E2E files above; add a focused unit test that renders the default-visible string list and asserts no digit/arithmetic for all three verdicts, all three patron-named cases, trial and arena.
- Acceptance: `voiceProse.test.ts` (or the new test) proves the prose-only default face from the shared table; the refreshed E2E copy checks pass against the real server; `npm run lint` exits 0; manifest refreshed.
- Non-goals: no payout/engine change, no receipt-number memory (W2-PSYCH-101-02 deferred), no capped broadcast (W2-PROP-101B deferred), no dossier rewrite.

## Confidence

**High** on B1's structure: the focused test parses the real sheet source, strips the closed `<details>` and comments, and asserts on the remaining JSX text nodes and string literals, plus the count and placement of each testid. **High** on B2's core logic: `verdictActaFace` is now a three-step ladder with no clipping path left in the file, and the new acta tests cover whole-name-with-tail, whole-name-without-tail, and no-fragment fallback cases; the trial belief line is asserted through the real `applyCombatOutcome` path in `verdictMemory.test.ts`. **High** on B3's engine/message side (the summary string is read directly; PolityView copy is asserted from source and the diff is exercised at runtime through `diffConsequences`). **Medium-high** on the claim that *every* runtime path of the default sheet is digit-free: `crowdDemandResult` / wager blocks are pre-existing strings outside this lane's copy and were not audited for digits; the quoted test fixture is the humiliate/arena case, not every chant or patron combination.

**Unverified in this lane:** full `npm test`, production build, `scripts/test-parity.mjs`, any E2E or browser run (the two E2E files are expected to fail on the old copy pins listed above until updated), and a live click-through of the new `<details>` disclosure. The paired verdict-receipt behaviour on a real trial save was checked through unit-level `applyCombatOutcome` and source assertions, not in a browser.

**What would change the verdict:** a failing focused suite or `tsc` diagnostic after peer integration; an E2E showing a number still visible outside the closed reckoning; an acta-face case where a victim-name word reappears in the fallback sentence; or a trial settlement that moves any field other than `propagandaBelief` (the updated `verdictMemory.test.ts:612-629` would catch this). Re-run `./node_modules/.bin/tsx --test src/game/voiceProse.test.ts src/game/actaDiurna.test.ts src/game/verdictMemory.test.ts` and `npm run lint` on the integrated tree before merge.

Read-only boundary: no app/tests/git changes outside the lane write scope except the two flagged files (`src/components/RiteOfConsequence.tsx`, `src/game/verdictMemory.test.ts`); `scripts/test-parity-manifest.json` not edited; no commit made by this lane. The only file written by this lane under `docs/` is this report (`docs/gamedev-team/wave-102/02-verdict-prose.md`).
