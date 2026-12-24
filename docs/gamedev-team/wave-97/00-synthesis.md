# Wave 97 — Synthesis brief: the thumb must pay, sound like Rome and owe a name

**Author:** game-dev-lead · **Task:** t6 (attempt 1) · **Wave:** 97 — five review seats (01–05) → this brief → t7 implement → t8 verify → t9 review.
**Write scope of this synthesis:** `docs/gamedev-team/wave-97/00-synthesis.md` only. No source, test, doc or git change was made by this task.

## Decision

Accept **three** items for immediate implementation, in this order. One engineer (t7) delivers them in sequence 1 → 2 → 3; the shared files (`src/components/CombatArena3D.tsx`, `tests/e2e/arena-humiliation.mjs`, `docs/arena-humiliation-verdict.md`, `docs/arena-breeding-gambling.md`, `scripts/test-parity-manifest.json`) are therefore written by one hand, never in parallel.

| # | ID | Seat | Effort | Objective (one sentence) |
| :- | :--- | :--- | :--- | :--- |
| 1 | **W2-PSY-97A** | psychologist (`03-psychologist.md`, PSY-97-01, P1) | S — 0.5–1 h | When the tiers chant for mercy, the obeyed spare pays satiety +8 (favour 8 + 6 = 14) and is the best-paying thumb for that crowd, with every other payout unchanged. |
| 2 | **W2-VOICE-97-01** | documentary-writer (`05-documentary-writer.md`, DW-03/04/05/06) | M — 1.5–2.5 h | At the instant the thumb falls the player gets one name and one register: `MORS` on the verdict poster, a receipt that narrates what the mob felt instead of reciting arithmetic, a crowd shout instead of narrator prose, and a summary verdict line that does not repeat its own label. |
| 3 | **W2-MACH-97-01** | machiavellian (`04-machiavellian.md`, MACH-97-01, P1) | M/L — 2.5–4 h | Add a fourth, deterministic Ludus Magni patron condition `verdict`: a named patron pays for a specific thumb on its staged card; granting it pays the purse and favour, defying it costs `PATRON_DEFIANCE_FAVOR = 4` from that named agent's loyalty or nation's relation. |

**Not accepted as new work — RT-97-01 is already fixed in the working tree.** `src/game/spectacleInterventions.ts` (mtime 04:56:48, `executionDeed` at :895–900, :945, :1071–1089) now settles a Mädchen Unterkind slay through the real thumb once (no double `execution` deed, no double remains) and `src/game/verdictMemory.test.ts` carries its regression case. The lead re-ran `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/firstBloodThumb.test.ts` at 05:07: `tests 2 / pass 2 / fail 0`. The engineer keeps that fix untouched; the verifier re-runs those tests.

Everything else from the five reports is rejected/deferred with a one-line reason in the table further down.

**Why this trio.** PSY-97-01 is the only finding that changes a real incentive: today the loudest public request the game makes (the tiers chant "they would see mercy") is a trap — obeying pays −4, defying pays +10/+12 (lead probe, below). Fixing it is one branch in the single source of payout truth and it repairs the newest core loop. W2-VOICE-97-01 is the immersion hit at the peak frame of the 3D arena (the poster word and the receipt the player reads every verdict), and it is fenced by a machine-checked copy contract so it cannot drift back. W2-MACH-97-01 is the one strategic-depth addition: it turns the thumb from an anonymous counter move into a public debt to a named patron — the exact gap the Machiavellian seat measured. Together: smallest set that touches the addictive (1), immersive/graphically-stunning (2) and strategy-simulator (3) axes; total ≈ one engineer-day, one focused browser path.

## State entering the wave (lead-verified on this tree, 05:03–05:08)

| Check | Result |
| :--- | :--- |
| Working tree | base `a53b784`, dirty with uncommitted Wave-96 work; no commit; 316 status entries. The five Wave-97 reports pass the gate: `node scripts/gamedev-wave.mjs --wave 97 --implementation --no-parity` → `reports: 5 checked · missing: 0 · issues: 0` (the bare `--wave 97` 19/16-seat roster does not apply to this focused wave). |
| RT-97-01 | Already fixed in tree (above); `tsx --test src/game/verdictMemory.test.ts src/game/firstBloodThumb.test.ts` → 2 pass, 0 fail. The Mädchen E2E has **not** gained a real-thumb slay click — residual gap, see deferred table. |
| Parity before any Wave-97 change | `npm run --silent test:parity` → exit 1: `files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 missingFiles=0 extraFiles=1 problems=0` · `unregistered test file: src/game/verdictMemory.test.ts`. Wave-96 landed a new test file without a manifest row; no Wave-97 item caused this. See the lead decision below. |
| PSY-97-01 reproduced | Probe (`verdictPayout`, calm crowd `{fervor:60, boredom:0, bloodlust:0}`, `verdictChant(calm, null) = 'spare'`): `spare` satiety −10, chantFavour +6, **favour −4**, applied −4 · `humiliate` **+12** · `slay` **+10**. Obeying the crowd's mercy is the worst thumb. |
| VOICE-97-01 source facts re-read | `CombatArena3D.tsx:5774` poster word `{fatalityCine.kind === 'humiliation' ? 'HUMILIATION' : 'FATALITY'}`; banner `:7144` says `MORS`; barker `arenaBarker.ts:196` says `MORS! …`; receipt JSX `:7610–7657` (data attributes `data-verdict/streak/satiety/chant/chant-matched/chant-favour/favour/applied-favour/favour-before/favour-after`, testids `spectacle-verdict-receipt-favour` / `-crowd`, visible copy is the formula; header prints the raw enum `{verdictReceipt.choice}`); `arenaHumiliation.ts:30` `crowdLine: 'The tiers honk back in one glorious chorus!'`; `strategyEngine.ts:4759` `slay: 'Thumb down — the sand takes its tithe.'`; `BattleSummary.tsx:42–47` labels `'Thumb down' / 'Thumb up' / 'Thumb sideways' / 'No thumb given'` and `:100` renders label + `:106` the line. |
| MACH-97-01 source facts re-read | `arenaPatronage.ts:25` `PATRON_FAILURE_FAVOR = 2`; `:28` `CONDITIONS = ['victory','spectacle','crowd_demand']`; `:344` `favorEffect(request, met === true ? request.favor : -PATRON_FAILURE_FAVOR)`; `:353` same −2. `ArenaSeasonBoard.tsx` has no test file (only `docParityArena.test.ts` / `simpleTournamentUi.test.ts` mention it by name). |
| Already queued? | `docs/gamedev-team/LEARNINGS.md` has no Wave-96/97 entry and no `*-97-*` task id; `grep` for `PSY-97|MACH-97|VOICE-97|HIST-97|RT-97` in it returns nothing. None of the accepted IDs is already queued. The only pre-landed change is RT-97-01. |
| Not run by the lead | No `npm test`, no `npm run build`, no `npm run lint`, no browser/E2E run. Those belong to t7/t8. |
| Concurrent edits | While this brief was written the shared tree changed under it: `tests/e2e/arena-humiliation.mjs` mtime moved 05:04 → 05:06:43 and a `node tests/e2e/arena-humiliation.mjs` process was running (not the lead). Content of the accepted items was still unchanged at 05:07. **Re-read every file immediately before editing and never overwrite another actor's lines.** |

### Lead decision — parity manifest (needed by all three items)

`npm run --silent test:parity` is red on the tree before Wave-97 code only because Wave-96's `src/game/verdictMemory.test.ts` has no manifest row. Every accepted item adds test assertions (and item 2 adds one new test file), so a manifest change is unavoidable. **The lead approves this one, mechanical manifest update for Wave 97** — nothing wider:

- add rows for `src/game/verdictMemory.test.ts` (Wave-96 omission) and `src/game/voiceProse.test.ts` (new, item 2);
- refresh only the rows of test files this wave adds assertions to: `src/game/verdictMemory.test.ts`, `src/game/arenaPatronage.test.ts`, `src/game/arenaSeason.test.ts` (and `src/game/firstBloodThumb.test.ts` only if item 1 actually edits it);
- update `baseline.files` (+2), `registeredCases`, `assertCallsRaw`, `assertCallsLexical`, `logicalCases` to the new sums (today: 258 / 2601 / 24750 / 24750 / 2620; row keys: `assertCallsRaw`, `assertCallsLexical`, `caseNames`, `logicalCaseCount`, `registeredCaseCount`);
- never remove or rename an existing `caseNames` entry, never delete an existing case, never touch any other row.

After that `npm run --silent test:parity` must exit 0 with `summary.ok: true` (expected `files=260`). This is the only sanctioned manifest change; a second refresh to hide a failing assertion is not allowed.

---

## Accepted brief

### 1. W2-PSY-97A — The mercy chant pays

*Proposing seat:* psychologist · *Finding:* PSY-97-01 (P1) · *Effort:* S, 0.5–1 h, one source file.

**Objective.** When the tiers chant for mercy (`chant === 'spare'`) and the editor obeys with `spare`, that thumb pays satiety **+8** so the single-source total is **favour 8 + 6 = 14** — strictly better than `humiliate` (12) and `slay` (10) on the same crowd — while every other payout stays exactly on today's ladder.

**inScope (workspace-relative POSIX):**
- `src/game/verdictMemory.ts` — `verdictPayout` (the `chant === 'spare' && choice === 'spare'` branch; keep `favour === satiety + chantFavour`, `streak === 0` for spare, `applied` derived from `after − before`). `verdictSatietyFavour` / `VERDICT_SATIETY_LADDER.spare` stay the ladder authority.
- `src/game/verdictMemory.test.ts` — flip the `'mercy obeyed: −4'` pin (`verdictPayout('spare', { crowd: calm }).favour`) to `8 + 6`; add the strict-maximum loop over `recentChoices`.
- `src/components/CombatArena3D.tsx` — the spare button `title` copy only (currently "Favour pays −10 satiety, plus +6 when the tiers chant for mercy (−4 when they do not).").
- `src/game/firstBloodThumb.test.ts` — only if its matrix pins a mercy-chanted spare; otherwise leave untouched.
- `tests/e2e/arena-humiliation.mjs` — only the bout-5 spare expectation (the `'spare always pays satiety −10'` assertions): keep −10 when the chant is not `spare`, expect satiety 8 / favour 8 + chantFavour when it is.
- `docs/arena-humiliation-verdict.md`, `docs/arena-breeding-gambling.md` — the "spare stays −10" sentences gain the mercy-chant exception.
- `scripts/test-parity-manifest.json` — lead-approved update only (see above).

**outOfScope:** the satiety ladder's shape or the streak/alternation rule (RT-97-02); chant-vs-demand or bloodlust precedence (RT-97-04); chant lead-time banner, visible streak ledger (PSY-97-02/03); the Mädchen enrolment gate (PSY-97-05); any new deed, chronicle, audio, camera, or UI element.

**Acceptance (measurable):**
1. With `crowd = { fervor: 60, boredom: 0, bloodlust: 0 }`: `verdictPayout('spare', { crowd })` → `chant: 'spare'`, `satiety: 8`, `chantFavour: 6`, `favour: 14`, `streak: 0`, `applied.fervor: 14`; on the same crowd `humiliate` → `favour: 12` and `slay` → `favour: 10` (14 > 12 > 10).
2. For every `recentChoices` in `[]`, `['humiliate']` ×1..3, `['slay']` ×1..3, `['spare']`, `['spare','spare']` the obeyed mercy spare is still `satiety: 8`, `favour: 14` and strictly the maximum favour on that calm crowd (spare has no ladder).
3. Unchanged pins hold: `spare` on a bored crowd (chant `humiliate`) → −14; `humiliate` bored → 22; `slay` baying → 20; `VERDICT_SATIETY_LADDER.spare` is still `[-10,-10,-10,-10]`; `verdictSatietyStreak('spare', …)` is 0; `favour === satiety + chantFavour` on every payout the tests construct.
4. The spare tooltip states the mercy exception (no flat "−10 satiety" claim without it); both docs state "spare stays −10, except an obeyed mercy chant pays +8 satiety (+14 with the +6 chant)".
5. `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/firstBloodThumb.test.ts src/game/arenaHumiliation.test.ts src/game/spectacleInterventions.test.ts` → exit 0; `npm run lint` → 0; `npm test` → 0 fail; parity ok after the manifest update; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → exit 0 with bout-5 receipt consistent (`data-favour === data-satiety + data-chant-favour` and `data-applied-favour === data-favour-after − data-favour-before`).

**Verify commands:**
```sh
./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts
./node_modules/.bin/tsx --test src/game/firstBloodThumb.test.ts src/game/arenaHumiliation.test.ts src/game/spectacleInterventions.test.ts
npm run lint
npm test
npm run --silent test:parity
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs
```

---

### 2. W2-VOICE-97-01 — One verdict, one voice: MORS on the wall, no ledger in the mouth

*Proposing seat:* documentary-writer · *Findings:* DW-03, DW-04, DW-05, DW-06 (all High/Med) · *Effort:* M, 1.5–2.5 h.

**Objective.** At the verdict the player hears one name and one register — the city's: the death word on the 3D poster becomes `MORS` (what the banner and the praeco already say), the receipt narrates what the mob felt with every number left in the existing `data-*` attributes, the narrator-voiced crowd line becomes a shout, and the summary's verdict line stops repeating its own label.

**Scope resolution (the report's goal says "T1–T7", its Out-of-scope defers the Acta/crier/wind-up half):** W2-VOICE-97-01 locks **T4, T6, T7 only**. T1–T3 (Acta citations, crier tally, quoted-headline stop) and T5 (wind-up ≤ 7 words) belong to the deferred runner-up W2-VOICE-97-02 / DW-07 and must not ride along.

**inScope (workspace-relative POSIX):**
- `src/components/CombatArena3D.tsx` — the poster word at :5774 (`FATALITY` → `MORS`; `HUMILIATION` unchanged); the receipt block :7610–7657 **visible copy only** (header stops printing the raw enum; the two lines stop being a formula). Every `data-testid` and `data-*` attribute stays, with the same values.
- `src/game/arenaHumiliation.ts` — the `rubber_chicken` `crowdLine` only (must stop opening with a narrator subject: today "The tiers honk back in one glorious chorus!").
- `src/game/strategyEngine.ts` — `FIRST_BLOOD_VERDICT_LINES.slay` (:4759) and the other three lines only where they start with the label word ("Thumb down", "Thumb up", "Thumb sideways", "No thumb given").
- `src/components/BattleSummary.tsx` — :100–106 only if the line/label pairing needs it; the label stays visible.
- `src/game/voiceProse.test.ts` — **new**, consolidated single-`test()` + CASES format (parity requires the consolidation marker), holding T4/T6/T7.
- `tests/e2e/arena-fatality.mjs` — re-point the word assertion (`strike.wordText === 'FATALITY'` → `'MORS'`) and its message.
- `tests/e2e/arena-humiliation.mjs` — re-point the receipt **text** assertions only: `assertReceiptVerdict`'s `favourText` / `crowdText` checks and the later `'satiety +16'`, `Crowd favour … → …`, `'streak 1'` text checks become attribute-based or assert the new prose; **no numeric expectation may be weakened** (the `data-*` checks stay).
- `src/game/arenaVerdictCamera.test.ts` — only if a source regex pins the old word (the known pin is the font-size regex; change nothing else).
- `docs/arena-realtime-theatre-and-fatality.md`, `docs/arena-breeding-gambling.md`, `docs/arena-humiliation-verdict.md` — the lines naming the poster word / the receipt's arithmetic.
- `scripts/test-parity-manifest.json` — lead-approved update only (row for the new file + rows of any test file this item changes).

**outOfScope:** any change to reward math, balance, court favour, `spectacleVerdictPayout`, camera, timings or sound; no new overlay, panel, tooltip ribbon or other UI; no `data-testid`/`data-*` rename or removal; no rewrite of the barker's box, the six finisher styles or the other prop shouts; DW-01, DW-02, DW-07, DW-08, DW-09, DW-10, DW-11 and the crier/Acta/bronze half (runner-up W2-VOICE-97-02).

**Acceptance (measurable):**
1. `grep -n "'FATALITY'" src/components/CombatArena3D.tsx` prints nothing; the poster death word is `MORS` and equals the banner word (`:7144` `MORS`) and the praeco's word (`arenaBarker.ts:196`); the humiliation poster word is still `HUMILIATION`; `data-testid="arena-fatality-word"` and the duel testid are unchanged.
2. Visible receipt text (the JSX block, tags stripped) matches none of `/satiety|streak|meter holds|→|applied [+−-]?\d/` and the header shows no raw enum (`slay` / `spare` / `humiliate` as a lower-case token); in the DOM the receipt still carries `data-verdict`, `data-streak`, `data-satiety`, `data-chant`, `data-chant-matched`, `data-chant-favour`, `data-favour`, `data-applied-favour`, `data-favour-before`, `data-favour-after` and the two testids `spectacle-verdict-receipt-favour` / `spectacle-verdict-receipt-crowd` with the same numbers as before the change.
3. No `HUMILIATION_PROP_DEFS[].crowdLine` matches `/^(The|A|An)\s+(tiers|crowd|mob|sand)\b/i`; the rubber-chicken line is a shout; the strike overlay still wraps it as `The crowd roars with laughter — “{crowdLine}”`.
4. For every verdict in `FIRST_BLOOD_VERDICT_LINES`, the line does not start with its label word (`Thumb down`, `Thumb up`, `Thumb sideways`, `No thumb given`); the label is still rendered by `BattleSummary.tsx`.
5. `src/game/voiceProse.test.ts` exists in the consolidated format and asserts T4 (crowd lines), T6 (poster word === banner word === `MORS`; line does not start with the label), T7 (receipt text has no formula token; data attributes present); `./node_modules/.bin/tsx --test src/game/voiceProse.test.ts` exits 0. The engineer records the pre-change red probe (the same three regexes true on the old tree) in the completion note.
6. `npm run lint` → 0; `npm test` → 0 fail; parity → `summary.ok: true` after the lead-approved manifest update; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` → exit 0; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → exit 0; `npm run --silent smoke:verbs -- --only arena-fatality-show --json` → that verb not failed (after `npm run build`, which the verifier runs).
7. The three arena docs name `MORS` as the poster word and no longer promise visible arithmetic in the receipt (the numbers live in the data attributes; the thumbs' price chips before the fall are untouched).

**Verify commands:**
```sh
./node_modules/.bin/tsx --test src/game/voiceProse.test.ts src/game/arenaVerdictCamera.test.ts src/game/arenaHumiliation.test.ts src/game/firstBloodAftermath.test.ts
npm run lint
npm test
npm run build
npm run --silent test:parity
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs
npm run --silent smoke:verbs -- --only arena-fatality-show --json
```

---

### 3. W2-MACH-97-01 — The Patron's Thumb

*Proposing seat:* machiavellian · *Finding:* MACH-97-01 (P1) with MACH-97-02..04 as its motivation · *Effort:* M/L, 2.5–4 h.

**Objective.** Add a fourth deterministic Ludus Magni patron condition `verdict`: a named patron (an office-holding agent, or a foreign throne) posts a card before the bout asking for one specific thumb (`slay` | `humiliate` | `spare`); granting it on a victory pays the existing purse and `+favor` through the existing effect, defying it (another thumb, or no thumb given) pays nothing and takes `PATRON_DEFIANCE_FAVOR = 4` from that agent's loyalty or that nation's relation, with a note that names the refusal.

**inScope (workspace-relative POSIX):**
- `src/game/types.ts` — `ArenaPatronCondition` adds `'verdict'`; `ArenaPatronRequest.requiredVerdict?: SpectacleVerdict` (optional; absent on old rows).
- `src/game/arenaPatronage.ts` — `CONDITIONS` adds `'verdict'`; deterministic `generatePatronRequests` posts verdict cards at a lower rate than the other three and picks `requiredVerdict` from the existing seed (no RNG, no clock); `evaluatePatronRequest` outcome pick adds `spectacleVerdict`; a verdict request is met only by `victory === true && spectacleVerdict === requiredVerdict`; export `PATRON_DEFIANCE_FAVOR = 4`; `patronRequestEffect` uses 4 only for `condition === 'verdict' && met !== true` (other conditions stay −2); `patronRequestConditionLine` words the verdict condition with its thumb.
- `src/game/arenaSeason.ts` — `PATRON_CONDITIONS` adds `'verdict'`; `normalizeRequest` keeps `requiredVerdict` only on verdict rows and only when it is one of `spare | slay | humiliate` (old saves without the field round-trip unchanged; a bogus/missing value on a verdict row must never pay — fail closed); settlement passes `spectacleVerdict` from the outcome; the failure note distinguishes a refused thumb.
- `src/components/ArenaSeasonBoard.tsx` — only the Favor line (:391) so a verdict row shows the refusal price (e.g. `refused −4`); the condition line already comes from `patronRequestConditionLine`.
- `src/game/arenaPatronage.test.ts`, `src/game/arenaSeason.test.ts` — add cases inside the existing files (do not remove or rename an existing case, do not add another test file).
- `docs/arena-breeding-gambling.md` — the patron-conditions paragraph (:240 region) mentions the fourth `verdict` condition and its −4 refusal price.
- `scripts/test-parity-manifest.json` — lead-approved update only (refreshed rows for the two test files).

**outOfScope:** any change to verdict arithmetic, the satiety ladder, chant or `crowdMoodEngine`; `arenaRecord.crowdFervor` persistence (W2-MACH-97-02); `rivalFactions` influence or a Senate entity; `propagandaBelief` / Acta write; a new `SpectacleVerdict` value; a new screen, panel or overlay; changing the ordinary −2 failure price of the three existing conditions.

**Acceptance (measurable):**
1. `patronRequestEffect(verdictReq, true)` with an agent patron → player's `dinarii` pays exactly `payDinarii` and that agent gains `+favor`; with `false` → `agent.loyalty` moves by −4; the nation-patron form moves `relation.delta` by −4; an ordinary `spectacle` request that fails still moves −2; `PATRON_DEFIANCE_FAVOR === 4` is exported and used only for a failed `verdict` condition.
2. Evaluation: requiredVerdict `'spare'` is met by `{victory:true, spectacleVerdict:'spare'}` and failed by `{victory:true, spectacleVerdict:'slay'}`, by `{victory:true}` (no thumb), and by `{victory:false, spectacleVerdict:'spare'}`; a non-verdict request behaves exactly as before.
3. Generation is deterministic and seed-only: calling `generatePatronRequests` twice with the same inputs returns identical requests (including `requiredVerdict`); every generated verdict card carries one of `spare | slay | humiliate`; no `Math.random`/`Date` in the change.
4. Legacy/save safety: `normalizeArenaSeason` round-trips a stored request without `requiredVerdict` unchanged; a verdict row with a bogus or missing `requiredVerdict` is kept but can never be met (fails closed, no pay); old saves load.
5. Season settlement: a staged verdict patron card settled with the matching thumb → status `met`, purse paid, favour applied; with another thumb (or no thumb) → status `failed`, loyalty/relation −4, note names the refused thumb; settling the same card twice is a no-op (existing resolved guard).
6. `ArenaSeasonBoard.tsx` renders the refusal price for verdict rows and the required thumb in the condition line (source assertion in the test files or the engineer's completion note with `grep -n`).
7. `./node_modules/.bin/tsx --test src/game/arenaPatronage.test.ts src/game/arenaSeason.test.ts src/game/arenaSeasonIntegration.test.ts` → exit 0; `npm run lint` → 0; `npm test` → 0 fail; parity → `summary.ok: true` after the lead-approved manifest update.

**Verify commands:**
```sh
./node_modules/.bin/tsx --test src/game/arenaPatronage.test.ts src/game/arenaSeason.test.ts
./node_modules/.bin/tsx --test src/game/arenaSeasonIntegration.test.ts src/game/spectacleInterventions.test.ts
npm run lint
npm test
npm run --silent test:parity
```

---

## Rejected / deferred (one line each)

| Item (seat) | Decision | Reason |
| :--- | :--- | :--- |
| W2-RT97-VERDICT-SINGLE-WRITER-01 / RT-97-01 (red-team) | **Already in tree — not re-accepted** | `spectacleInterventions.ts` `executionDeed` + `verdictMemory.test.ts` case are in the working tree and green (2/2 at 05:07); re-accepting would double-book the work. |
| RT-97-01 residual: no real-thumb slay click in `tests/e2e/madchen-arena-gameplay.mjs` (red-team) | Deferred | The unit regression is in; the browser proof of the Mädchen slay path is a follow-up E2E patch, not one of the three. |
| W2-RT97-FINISHER-STAGGER-01 / RT-97-03 (red-team) | Deferred — first alternate | Tiny and audible (three finisher cues on the same instant), but not on the accepted trio's critical path; pick first if capacity remains. |
| RT-97-02 satiety ladder / alternating-thumb bypass (red-team) | Deferred | Balance redesign (total favour 142 vs 30 over 12 verdicts) needs a number sign-off and a rewrite of the pinned E2E bouts. |
| RT-97-04 chant overrides showman demand at bloodlust ≥ 50 (red-team) | Deferred | Unsettled design question (whose will does the crowd speak for) — not a mechanical fix. |
| RT-97-05 missing history sanitizer/E2E coverage (red-team) | Deferred | Pre-existing evidence gap; verifier re-runs what exists; new sanitizer test is a follow-up. |
| W2-HIST-97-01 missio ante mortem (historian, H-01 High) | Deferred | The right Roman fix but it rewrites the arena-show death/finish state machine (`arenaShow.ts` handleDeath/checkFinish, `spectacleVerdict` requiring victory) and needs its own wave and E2E proof — too structural to ride along. |
| W2-HIST-97-02 Latin cries (IUGULA!/MITTE! + gloss), name the editor, 'Forum Gazette' → Acta (historian) | Deferred | Strong runner-up, but it is a second copy pass over the same chant/voice strings; do it after W2-VOICE-97-01 settles so the lines are re-pointed once. |
| Hist-03/04/05 (editor unnamed, Acta "bronze notice board"/gazette, modern Acta prose) and Low findings | Deferred | Copy/register items; belong with W2-HIST-97-02 / W2-VOICE-97-02. |
| W2-PSY-97B / PSY-97-05 name the Mädchen enrolment gate (psychologist, P1) | Deferred — first alternate for the next wave | A real P1, but a different surface (`PolityView.tsx` enrolment chip + `madchenYardStory.ts` grit line) and not the verdict loop. |
| PSY-97-02 chant banner has no lead time (psychologist) | Deferred | Needs a new pre-victory display slot (UI placement decision), not a copy fix. |
| PSY-97-03 "streak 0" + no visible ledger (psychologist) | Deferred | Would add a new visible ledger surface — exactly what the VOICE pass is removing; needs a design that is not a dashboard. |
| PSY-97-04 Mädchen rite: obeying jest leaves slay 0/1 (psychologist) | Mostly resolved by item 1 | The mercy-flip fine disappears with PSY-97A; the jest-only balance is a separate tuning question. |
| PSY-97-06 "obey or pay" wording (psychologist) | Dissolved | The tooltip edit in item 1 and the receipt copy in item 2 rewrite the wording. |
| W2-MACH-97-02 persist `payout.applied` into `arenaRecord.crowdFervor` (machiavellian) | Deferred | One file, but it makes the crowd drift monotonically toward cruelty unless the satiety step is also carried — needs design sign-off on the numbers. |
| MACH-97-03..08 (no named political recipient beyond the new patron, Senate/rival factions, propaganda belief, etc.) | Deferred | Item 3 delivers the named recipient for the verdict; the wider political web is a later wave. |
| W2-VOICE-97-02 crier in sentences, no `§` citations in headlines, bronze casing (documentary-writer, DW-01/02/08/09/10/11) | Deferred | Touches the Wave-92 bronze contract, `actaDiurna.test.ts` and the `acta-diurna` E2E; it is the next voice pass after this one, not a ride-along. |
| DW-07 humiliation wind-ups 7–11 words (T5) (documentary-writer) | Deferred | Not part of W2-VOICE-97-01's accepted fences (T4/T6/T7); would rewrite eight authored wind-ups. |
| Wave-97 gate note: `node scripts/gamedev-wave.mjs --wave 97` without `--implementation` expects the 16-seat roster | Noted for t8/t9 | A focused wave must use `--implementation --require-synthesis`; the five assigned report names pass it (`reports: 5 checked · issues: 0` before this file existed). |

## Hand-off

- **Engineer (t7):** read this brief and the cited report sections; work only the inScope paths above, in the order 1 → 2 → 3; re-read each file before editing (the tree changed concurrently at 05:04–05:07); update the matching docs in the same change; do not commit; do not touch `docs/gamedev-team/wave-97/0[1-5]-*.md`; keep every existing `data-testid` / `data-*`; report each verify command with its real result and say what you did not run.
- **Verifier (t8):** run, in this order: `npm run lint`; the focused `tsx --test` files named in items 1–3; `npm test`; `npm run build`; `npm run --silent test:parity` (must be exit 0, `summary.ok: true`, `files=260`); `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs`; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs`; `npm run --silent smoke:verbs -- --only arena-fatality-show --json`; `git diff --check`; `npm run --silent wave:check -- --wave 97 --implementation --require-synthesis --no-parity`. Report exact counts and any unrun check as unrun.
- **Rollback:** no commit is made; each item is a path list in this brief — restore the tracked files with `git checkout -- <path>` (careful: the tree is dirty with Wave-96 work, so never `git checkout .`), delete `src/game/voiceProse.test.ts` if item 2 is rolled back, and revert only this wave's rows in `scripts/test-parity-manifest.json`.
- **Lead (t9):** review the final diff against this brief; the lead does not approve its own implementation.

## Confidence

**High** that the three accepted items are real, small-to-medium and independently testable on this tree: PSY-97-01 was reproduced by the lead's own probe (−4 vs +12/+10), the VOICE source lines were re-read at :5774 and :7610–7657, and the MACH touchpoints were re-read at `arenaPatronage.ts:25,28,344`. **Medium** on total wall time (VOICE re-pins E2E receipt text; MACH touches save normalisation). **Not verified by the lead:** no browser/E2E, no `npm test`, no `lint`, no `build`; the RT-97-01 runtime proof rests on its unit case and the pre-existing E2E was not observed to completion. The tree was being edited concurrently while this brief was written — re-read before editing.
