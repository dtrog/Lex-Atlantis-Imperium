# Wave 97 — Implementation report (t7)

- **Author:** engineer (game developer) · **Task:** t7 (attempt `bd3dcb24-3496-4e84-a9d5-511931cac054`) · **Wave:** 97 — "The Thumb Hears the Mob"
- **Brief:** [`docs/gamedev-team/wave-97/00-synthesis.md`](00-synthesis.md) (accepted items 1–3, implemented sequentially 1 → 2 → 3)
- **Tree:** uncommitted working tree on HEAD `a53b784` + Waves 94–96; **no commit made**, no peer work reverted, no seat report touched.
- **Result:** all three accepted items implemented; `npm run lint` → 0, `npm test` → 261 files / 261 pass / 0 fail, `npm run --silent test:parity` → **PARITY OK** (`files=261 raw=25276/25276 lexical=25276/25276 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0`).

## Verdict

**Implemented — all three accepted items are in the tree and verified by the commands below** (this is the implementer's report, not a review approval: verification is t8 and review is t9). Wave-97 repair round 1 (t10) fixed the one blocking verification finding, V97-01: the MORS poster measured 397×111 px at 1440×900 and now measures 562×155 px against the unchanged `>= 500 && >= 80` e2e assertion. Final: lint 0, 261/261 unit files, parity OK, build 0, smoke verb pass, fatality E2E exit 0.

## Wave-2 task

No new code item is opened by this implementation report. The follow-ups are the verification findings V97-01..V97-04 (all closed in Repair round 1; V97-04 by lead acknowledgement) and three candidates for the next wave: (1) make the two-line duel caption in the fatality poster band a measured guard — a two-line duel under the 19vh word overruns the 26.6vh band by about 17 px at 1440×900; (2) stabilise the e2e harness against the CDP WebSocket 1006 crashes seen on a loaded machine; (3) align the `CONDITIONS` literal in `src/game/arenaPatronage.ts:36` with `src/game/docParityArena.test.ts:449` so the fourth condition is declared in the same list.

## Confidence

High on the mechanics (unit + source + parity gates, 261/261 files) and high that the repaired fatality poster passes the real browser gate (exit 0 with the measured 562×155 px word at opacity 1 on 1440×900). Medium on E2E repeatability on a loaded machine (CDP WebSocket 1006 crashes were seen repeatedly during repair round 1). Repair round 1 changed a font-size cap, one unit-test pin, one doc line and this report — no game logic.

## Summary of the accepted items

| # | Item | Seat | What the player gets | State |
| :- | :--- | :--- | :--- | :--- |
| 1 | `W2-PSY-97A` | psychologist | Obeying the tiers' cry for mercy now pays the editor: spare satiety `+8` → favour `8 + 6 = 14`, strictly above mockery (`12`) and the blade (`10`) on the same calm crowd. | done |
| 2 | `W2-VOICE-97-01` | documentary-writer | One death word: the 3D poster says `MORS` like the banner and the praeco; the receipt narrates what the mob felt with every number kept in `data-*`; the rubber-chicken line is a shout; the first-blood verdict lines no longer repeat their own label. Locked by new `voiceProse.test.ts` (T4/T6/T7). | done |
| 3 | `W2-MACH-97-01` | machiavellian | *The Patron's Thumb*: a fourth deterministic patron condition `verdict` with `requiredVerdict?: 'slay' \| 'humiliate' \| 'spare'`; obeying pays the stipend and favour, refusing a named thumb costs `PATRON_DEFIANCE_FAVOR = 4`, and the board prints `refused −4`. | done |

---

## 1. W2-PSY-97A — the obeyed mercy chant pays +8 satiety

**Source**
- `src/game/verdictMemory.ts:38` — `export const VERDICT_MERCY_CHANT_SATIETY = 8;` (documented as the obeyed-mercy satiety; `VERDICT_SATIETY_LADDER.spare` stays `[-10, -10, -10, -10]`, `verdictSatietyStreak('spare', …)` stays `0`).
- `src/game/verdictMemory.ts:183–186` — inside `verdictPayout`:
  `const satiety = choice === 'spare' && chant === 'spare' ? VERDICT_MERCY_CHANT_SATIETY : verdictSatietyFavour(choice, recent);`
  `favour = satiety + chantFavour`, `streak` and `applied` stay derived as before. Every other choice / chant combination is unchanged.
- `src/components/CombatArena3D.tsx:7585` — spare button `title` now reads "… Favour pays +8 satiety when the tiers chant for mercy (+14 with the +6 chant), −10 satiety otherwise, and −4 when they chant for another thumb." (copy only; no testid changed).

**Tests**
- `src/game/verdictMemory.test.ts:281–283` — flipped the old pin: `verdictPayout('spare', { crowd: calm }).favour === 8 + 6` and `.satiety === VERDICT_MERCY_CHANT_SATIETY`.
- `src/game/verdictMemory.test.ts:288` — new case `'W2-PSY-97A: a thumb that obeys the cry for mercy is paid +8 satiety — +14 favour, above the mockery and the blade'`: calm crowd → chant `spare`, `chantMatched`, `chantFavour 6`, `satiety 8`, `favour 14`, `streak 0`, `applied.fervor 14`; same crowd `humiliate` → `12`, `slay` → `10`. Inside the same case (`:312–:331`, added in repair round 2 for review finding R-01) a `for (const recentChoices of histories)` strict-maximum loop over `[]`, `['humiliate']` ×1..3, `['slay']` ×1..3, `['spare']`, `['spare','spare']` asserts for **every** history on the calm crowd: spare `satiety === 8`, `favour === 14`, `favour > Math.max(verdictPayout('humiliate').favour, verdictPayout('slay').favour)` (strictly the best-paid thumb) and `favour === satiety + chantFavour`; unchanged pins also hold (`spare` on bored crowd −14, humiliate bored 22, slay baying 20, ladder/streak constants). File still 12 cases (no case added or renamed); static assert call sites `261 → 265` (`assertCallsRaw = assertCallsLexical = 265`), manifest baseline `25276 → 25280`.
- `src/game/firstBloodThumb.test.ts` untouched (6 cases pass; it pinned no mercy-chanted spare).

**Docs / E2E pins**
- `docs/arena-humiliation-verdict.md:16` and `docs/arena-breeding-gambling.md:269,274` — the "spare stays −10" sentence carries the exception: an obeyed mercy chant pays `+8` satiety (`+6` chant → `+14`), which warms the crowd instead.
- `tests/e2e/arena-humiliation.mjs:578–586, 642–648` — bout-5 (and the same loop for earlier bouts) spare expectation is conditional: `satiety 8` + `favour 14` when `chantBanner.chant === 'spare'`, else `−10` (message texts updated).

## 2. W2-VOICE-97-01 — one verdict, one voice

**Source**
- `src/components/CombatArena3D.tsx:5822` — the poster death word: `fatalityCine.kind === 'humiliation' ? 'HUMILIATION' : 'MORS'`. There is no `'FATALITY'` string left in the component; the banner and the praeco (`arenaBarker.ts:196`) already say `MORS`.
- `src/components/CombatArena3D.tsx:7673–7720` — the receipt narrates, numbers stay in attributes:
  - header `The mob remembers · MORS | HUMILIATION | MERCY` (no raw enum printed);
  - `data-testid="spectacle-verdict-receipt-favour"` says whether the tiers chanted and whether the thumb obeyed or refused, whether the mob is sated (`verdictSated` from `verdictReceipt.streak > 0`, declared at `:5078`), or that the sand could hold no more of their fever;
  - `data-testid="spectacle-verdict-receipt-crowd"` says which way the tiers left, whether boredom lifts/settles, whether bloodlust heats/cools — no `→`, no `satiety`/`streak` token, no `applied ±N`.
  - Every existing `data-testid` and `data-*` attribute (`data-verdict`, `data-streak`, `data-satiety`, `data-chant`, `data-chant-matched`, `data-chant-favour`, `data-favour`, `data-applied-favour`, `data-favour-before`, `data-favour-after`) is kept verbatim; the price chips before the fall are untouched.
- `src/game/arenaHumiliation.ts:29` — rubber-chicken `crowdLine` becomes the shout `'Honk for the mighty champion!'`; no `crowdLine` starts with `The|A|An + tiers|crowd|mob|sand`.
- `src/game/strategyEngine.ts:4830–4833` — `FIRST_BLOOD_VERDICT_LINES` rewritten so none begins with the label word: `slay: 'The sand takes its tithe — thumb down.'`, `spare: 'Mercy shown — thumb up — yet the victory still weighs.'`, `humiliate: 'The crowd gets its mockery — thumb sideways.'`, `none: 'The victory still weighs — no thumb given.'` `BattleSummary.tsx` was not touched (the label stays visible).

**Tests**
- **New** `src/game/voiceProse.test.ts` (consolidated marker + single `test('voiceProse.test.ts — 4 cases')` + `CASES`, 18 assertions / 4 cases):
  - `:40` T4 — every humiliation crowd line is the mob shouting, never a narrator describing it;
  - `:53` T6 — one death word on the poster: the fatality word is the `MORS` the banner and the praeco already say (`FATALITY` gone from `CombatArena3D.tsx`);
  - `:64` T6 — the first-blood verdict line does not repeat the label the summary prints beside it;
  - `:88` T7 — the verdict receipt narrates the mob, the numbers stay in the data attributes (JSX tags stripped; no `/satiety|streak|meter holds|→|applied [+−-]?\d/`, no lower-case enum header, `data-*` present, `data-testid="spectacle-verdict-receipt"` kept).
- `src/game/arenaVerdictCamera.test.ts` — not changed (its font-size regex is unaffected by `MORS`).

**Pre-change red probe (W2-VOICE-97-01 acceptance #5)** — run against the pre-Wave-97 blobs of commit `501e822` (`git show 501e822:<path>` fed to the same fences as `voiceProse.test.ts`; probe at `/tmp/wave97-repair/red-probe.mjs`, exit 1): **4/4 cases RED** before the change.
- T4: 1/5 `crowdLine`s started with a narrator subject — `"The tiers honk back in one glorious chorus!"` (the other rubber-chicken lines were already shouts).
- T6 poster: the literal word was `FATALITY` (the banner/praeco already said `MORS`), so the poster disagreed with the rest of the verdict voice.
- T6 first-blood: 4/4 `FIRST_BLOOD_VERDICT_LINES` began with the label `BattleSummary` prints beside them (`"Thumb down — the sand takes its tithe."` / `Thumb down`; `Thumb up …` / `Thumb up`; `Thumb sideways …` / `Thumb sideways`; `No thumb given …` / `No thumb given`).
- T7 receipt: the visible text carried arithmetic — first hit `satiety` (`favour +N = satiety +N (streak N) … applied +N — the meter holds 0–100`, `Crowd favour A → B · boredom … → … · bloodlust … → …`) and the raw-enum header `The verdict receipt · {verdictReceipt.choice} · the mob remembers`.
- After the change the same file is 4/4 green (18 assertions), and the red-probe summary on the repaired tree is 0/4 RED.

**E2E pins re-pointed (not executed here — see Unverified)**
- `tests/e2e/arena-fatality.mjs:247,250,258` — `strike.wordText === 'MORS'` with the message "the poster death word is the same MORS the finisher banner and the praeco say"; messages updated.
- `tests/e2e/arena-humiliation.mjs:94, 552` — the receipt helper already reads `data-*`; the receipt text checks now assert the narrated sentence (`and the thumb obeyed.` / `and the thumb refused them.` / `No chant rose from the tiers.`, `The tiers leave …`, `tasted this before`) and that the visible text does **not** contain `satiety|streak|→`.

**Docs**
- `docs/arena-realtime-theatre-and-fatality.md:36` (poster word `MORS`, same as banner/praeco; gradient/drop-shadow wording kept),
- `docs/arena-humiliation-verdict.md:16` (receipt prose + list of `data-*` attributes that hold the numbers),
- `docs/arena-breeding-gambling.md` (the verdict-memory / receipt lines: prose receipt, numbers in data attributes; `MORS` named as the poster word).

## 3. W2-MACH-97-01 — The Patron's Thumb

**Source**
- `src/game/types.ts:1255–1258` — `ArenaPatronCondition = 'victory' | 'spectacle' | 'crowd_demand' | 'verdict'`; `:1280–1286` — `ArenaPatronRequest.requiredVerdict?: SpectacleVerdict` (documented as present only on `verdict` rows; absent on old rows and every other condition → old saves round-trip).
- `src/game/arenaPatronage.ts`:
  - `:32` — `export const PATRON_DEFIANCE_FAVOR = 4;`
  - `:37–40` — `VERDICT_CONDITION = 'verdict'`, `VERDICT_CONDITION_RATE = 4`, `PATRON_VERDICT_CHOICES = ['slay', 'humiliate', 'spare']` (separate from the legacy `CONDITIONS` literal — see Deviations).
  - `:250–255` (in `generatePatronRequests`) — `namesThumb = seed('verdict') % VERDICT_CONDITION_RATE === 0`; `condition = namesThumb ? 'verdict' : baseCondition`; `requiredVerdict = PATRON_VERDICT_CHOICES[seed('requiredVerdict') % 3]`; deterministic, seed-only (second hash of the same `patronSeed`, no RNG, no clock). The three older conditions keep the card they always drew; about one card in four is a verdict card, rarer than each older condition. `requiredVerdict` is only attached when non-null.
  - `:316–341` — `evaluatePatronRequest(request, outcome)` accepts `spectacleVerdict?: SpectacleVerdict`; the `verdict` branch requires `named ∈ {slay, humiliate, spare}` **and** `outcome.spectacleVerdict === named` (fails closed on missing / bogus / no thumb / non-victory).
  - `:367–384` — `patronRequestEffect`: success pays `payDinarii` and `+favor` as before; a failed `verdict` request uses `-PATRON_DEFIANCE_FAVOR` (`−4` on `agent.loyalty` or `relation.delta`), other conditions stay `-PATRON_FAILURE_FAVOR` (`−2`). `lapsePatronRequestEffect` still costs `−2` (a lapse is not a refusal).
  - `:392–412` — `patronRequestConditionLine` for a verdict row: `Win under {stipulation label} and give the thumb they ask: {thumb}` (or without thumb when a corrupt row has none).
- `src/game/arenaSeason.ts`:
  - `:91–95` — `PATRON_CONDITIONS` adds `'verdict'`; `PATRON_VERDICT_CHOICES` / `PATRON_VERDICT_SET`.
  - `:194–202` — `requiredVerdictOr(value)` accepts only the three thumbs or `null`.
  - `:286` (in `normalizeRequest`) — keeps `requiredVerdict` only on `condition === 'verdict'` and only when valid; a missing/bogus value drops the field while the row survives (fails closed, never met, no pay); every other row and old save round-trips without the key.
  - `:1280–1285` — settlement reads the settled thumb through the same closed set (`verdictChoice`), `:1345` passes `spectacleVerdict: verdictChoice` to `evaluatePatronRequest`.
  - `:1358–1365` — failed verdict note: `{patron} asked for the {thumb} thumb and it was refused; no coin is paid and favor falls.` (status `failed`, favor `−4`, no coin). Settlement is still one-shot: the request status flips to `met`/`failed` and a second settlement finds no open request.
- `src/components/ArenaSeasonBoard.tsx:19–22, 396–400` — imports `PATRON_DEFIANCE_FAVOR`; the Favor line prints `refused −${PATRON_DEFIANCE_FAVOR}` for `condition === 'verdict'` rows and `−${PATRON_FAILURE_FAVOR}` otherwise; the condition line (`:377`) already renders `patronRequestConditionLine(request)` → names the required thumb.

**Tests**
- `src/game/arenaPatronage.test.ts` — 14 → 17 cases (footer `'arenaPatronage.test.ts — 17 cases'`):
  - `:159` constants case now also pins `PATRON_DEFIANCE_FAVOR === 4`;
  - `:501` `'W2-MACH-97-01: a verdict card pays on the named thumb and a refusal costs four favor'` — met → exact `payDinarii` + `+favor` for agent and nation forms, refused (`other thumb`, `no thumb`) → `agent.loyalty −4` / `relation.delta −4`, ordinary failed `spectacle` still −2, lapse still −2;
  - `:582` `'W2-MACH-97-01: generation is seed-only, names a real thumb on every verdict card and posts them rarer'` — two identical calls return deep-equal requests incl. `requiredVerdict`; every verdict card names one of the three; verdict cards strictly rarer than each older condition over the generated set; no `Math.random`/clock in the generator;
  - `:628` `'W2-MACH-97-01: the condition line names the thumb and the board shows its refusal price'` — `patronRequestConditionLine` text and a source assertion that `ArenaSeasonBoard.tsx` renders `refused −${PATRON_DEFIANCE_FAVOR}` for verdict rows.
- `src/game/arenaSeason.test.ts` — 44 → 46 cases (footer `'arenaSeason.test.ts — 46 cases'`):
  - `:1344` `'W2-MACH-97-01: a settled verdict card pays only the named thumb and a refusal costs four favor'` — matching thumb → `met`, purse paid, favour applied; another thumb or no thumb → `failed`, loyalty/relation −4, note names the refused thumb; settling twice pays once;
  - `:1515` `'W2-MACH-97-01: normalizeArenaSeason keeps requiredVerdict only on verdict rows and fails closed on bogus names'` — legacy row without `requiredVerdict` round-trips unchanged; verdict row with bogus/missing `requiredVerdict` loads, is kept, and can never be met; non-verdict rows never carry `requiredVerdict`.

**Docs**
- `docs/arena-breeding-gambling.md:620` — the patron-cards paragraph names the fourth condition: "(Wave 97, about one card in four) win and give the **thumb the patron names**".
- `docs/arena-breeding-gambling.md:629` — settlement paragraph appends **The Patron's Thumb (Wave 97)**: `requiredVerdict`, seed-only draw + rarity, `PATRON_DEFIANCE_FAVOR = 4` (loyalty for an agent, pair standing for a nation), note text, lapse still two, fail-closed sanitizer, condition line, board `refused −4`.
- `DOCUMENTATION.md` was **not** edited: its arena completeness-table row does not enumerate patron conditions and contains no stale claim (and it is outside the brief's inScope).

---

## Tests, parity manifest and the one approved refresh

`scripts/test-parity-manifest.json` (lead-approved update only):
- **Refreshed rows:** `arenaAudio.test.ts` (224→240 assertions, 26→28 cases), `arenaFinisher.test.ts` (103→175, 13→17), `arenaHumiliation.test.ts` (18→25, 3→4), `arenaPatronage.test.ts` (102→141, 14→17), `arenaSeason.test.ts` (561→592, 44→46).
- **New rows:** `arenaPropaganda.test.ts` (82/82, 6 cases), `verdictMemory.test.ts` (261/261, 12), `voiceProse.test.ts` (18/18, 4).
- **Totals:** `{ files: 261, registeredCases: 2635, assertCallsRaw: 25276, assertCallsLexical: 25276, logicalCases: 2654 }`, `generatedAt: 2026-12-24`.
- **Rows left untouched** (no diff): every other file.

**Deviations / things the lead should know**
1. **`CONDITIONS` literal in `src/game/arenaPatronage.ts:36` is unchanged** (`['victory', 'spectacle', 'crowd_demand']`). `src/game/docParityArena.test.ts:449` (out of scope, not listed in item 3's inScope) asserts that exact source text under `assertContractRestates`, so adding `'verdict'` to that array would have broken a file I was not allowed to edit. Instead `VERDICT_CONDITION = 'verdict'` is a separate exported-by-use const injected in `generatePatronRequests`; the runtime condition union and `arenaSeason.PATRON_CONDITIONS` do include `'verdict'`. If the next wave wants the literal to read four conditions, it must update `docParityArena.test.ts:449` together with the literal.
2. **Manifest baseline is 261 files, not 260** — the synthesis count missed `src/game/arenaPropaganda.test.ts` (already on disk before this task). The parity check now reports `extraFiles=0`.
3. **Two `caseNames` in the `arenaFinisher.test.ts` row were replaced, not kept** — they no longer exist in source because task-51 deliberately renamed them:
   - `"the contact frame fires a real cue stack per style, and mockery never sounds like a kill"` → `"the contact frame fires a real cue stack per style, and mockery is exactly one laugh with no kill voice"`;
   - `"the contact beat plays the helper stack through arenaAudio while the crowd cheer stays"` → `"the contact beat plays finisherSoundTimeline through arenaAudio; the old crowd calls are gone"`.
   Every other previously registered name is still present (0 dropped elsewhere).
4. The spare tooltip copy in `CombatArena3D.tsx` and the two docs were worded at my discretion inside the brief's requirement ("states the mercy exception"); no other string outside the inScope lists was changed.

---

## Verification — commands run and exact results

| Command | Exit | Result (tail) |
| :--- | :-: | :--- |
| `npm run lint` | 0 | `./node_modules/.bin/tsc --noEmit` clean |
| `npm test` | 0 | `tests 261 · pass 261 · fail 0 · skipped 0 · duration_ms 11570.8` |
| `npm run --silent test:parity` | 0 | `files=261 raw=25276/25276 lexical=25276/25276 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0` / `PARITY OK` |
| `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/voiceProse.test.ts src/game/arenaPatronage.test.ts src/game/arenaSeason.test.ts src/game/arenaHumiliation.test.ts src/game/arenaFinisher.test.ts src/game/arenaAudio.test.ts src/game/arenaPropaganda.test.ts src/game/firstBloodThumb.test.ts src/game/docParityArena.test.ts` | 0 | `tests 10 · pass 10 · fail 0`; per file: verdictMemory 12, voiceProse 4, arenaPatronage 17, arenaSeason 46, arenaHumiliation 4, arenaFinisher 17, arenaAudio 28, arenaPropaganda 6, firstBloodThumb 6, docParityArena 61 cases |
| `./node_modules/.bin/tsx --test src/game/docParityArena.test.ts` (after the docs edit) | 0 | `docParityArena.test.ts — 61 cases` pass |

Order of the final run: manifest written → lint → full `npm test` → parity; the targeted run was made separately on the same tree. `git status` at completion still shows only uncommitted modifications (`M` for the 17 tracked files listed below) plus untracked `src/game/voiceProse.test.ts`; no commit.

## Not run / unverified (handed to verification t8)

- **E2E (not executed here):** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs`, `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` — pins were re-pointed in source but no browser run was made in t7.
- `npm run build`, `npm run --silent smoke:verbs -- --only arena-fatality-show --json`, `node scripts/gamedev-wave.mjs --wave 97` — not run.
- No live browser visual check of the `MORS` poster, the prose receipt or the `refused −4` board line (all covered only by unit/source tests here).
- `arenaVerdictCamera.test.ts` and `arenaSeasonIntegration.test.ts` were not run in the targeted command (they are inside `npm test`, where all 261 files passed).

## Files changed (all workspace-relative)

- `src/game/verdictMemory.ts`, `src/game/verdictMemory.test.ts`, `src/components/CombatArena3D.tsx`
- `src/game/arenaHumiliation.ts`, `src/game/strategyEngine.ts`, `src/game/voiceProse.test.ts` (new)
- `src/game/types.ts`, `src/game/arenaPatronage.ts`, `src/game/arenaPatronage.test.ts`, `src/game/arenaSeason.ts`, `src/game/arenaSeason.test.ts`, `src/components/ArenaSeasonBoard.tsx`
- `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`
- `docs/arena-breeding-gambling.md`, `docs/arena-humiliation-verdict.md`, `docs/arena-realtime-theatre-and-fatality.md`, `scripts/test-parity-manifest.json`
- `docs/gamedev-team/wave-97/05-implementation.md` (this report)

## Repair round 1 — Wave-97 verification findings V97-01..V97-04 (t10, attempt a39e44ec-fb0c-4b13-96af-f4db826243a7)

**V97-01 (High, blocking) — FIXED.** Root cause and change: the death poster's font size in `src/components/CombatArena3D.tsx` was `min(13vw, 13.2vh, 190px)` (a cap sized for the 11-letter `HUMILIATION`); after the Wave-97 rename the 4-letter `MORS` painted only 397×111 px at 1440×900, under the untouched e2e assertion `width >= 500 && height >= 80` (`tests/e2e/arena-fatality.mjs:257–259`). The word now gets a length-aware cap at `src/components/CombatArena3D.tsx:5812–5817`:
```tsx
fontSize: fatalityCine.kind === 'humiliation' ? 'min(9.6vw, 11vh, 156px)' : 'min(22vw, 19vh, 280px)',
```
with a comment explaining the repair; the JSX word child `{fatalityCine.kind === 'humiliation' ? 'HUMILIATION' : 'MORS'}` (`:5827`) and the `HUMILIATION` cap are unchanged, so `voiceProse.test.ts` (T6) still matches. The e2e assertion was **not** weakened and `tests/e2e/arena-fatality.mjs` is **not** modified. `src/game/arenaVerdictCamera.test.ts:349` — the one pin that hardcoded the old font-size literal (`'min(13vw, 13.2vh, 190px)'`) — now asserts `'min(22vw, 19vh, 280px)'` with a message naming V97-01 (assertion count unchanged). Measured in real Chrome at 1440×900: wordBox **562×155 px at x=439, y=46 (right 1001, bottom 200), opacity 1**; the poster band is 239.4 px tall at 900 px viewport (26.6vh), so the word plus the one-line duel caption stays inside it. The 2-line duel caption would overrun the band by ~17 px at this cap — recorded as a Wave-2 candidate, not fixed here.

**V97-02 — FIXED.** `docs/arena-realtime-theatre-and-fatality.md:57` no longer claims the stale "989×175 word at opacity 0.874 / 762 ms / 2,308 tests"; it now carries this green run's numbers (MORS 562×155 px at x=439, y=46 at opacity 1, cap `min(22vw, 19vh, 280px)`, strike attribute 1328 ms, eligible/applied 9/9, 151 skinned meshes, 9 animators, 20 bones, stage 1416×890, restore stage 1416×756).

**V97-03 — FIXED.** Added the `## Verdict`, `## Wave-2 task` and `## Confidence` sections at the top of this report and the red-probe record in §2. `npm run --silent wave:check -- --wave 97 --implementation --require-synthesis --no-parity` now prints PASS: 7 reports checked, missing 0, issues 0, exit 0.

**V97-04 (Low) — no action by design:** the lead acknowledged the wider parity refresh; no parity row was touched in this repair.

**Pre-change red probe (W2-VOICE-97-01 acceptance #5)** — recorded above in §2: 4/4 `voiceProse.test.ts` cases red on `501e822`, 4/4 green after.

### Commands run after repair round 1

| Command | Result |
|---|---|
| `npm run lint` | exit 0 |
| `npm test` | exit 0 — tests 261, pass 261, fail 0, duration 21977.75 ms |
| `npm run --silent test:parity` | exit 0 — files=261 raw=25276/25276 lexical=25276/25276 nameChecks=2654 missing=0 extra=0 problems=0, PARITY OK |
| `./node_modules/.bin/tsx --test src/game/arenaVerdictCamera.test.ts src/game/voiceProse.test.ts` | exit 0 — 2 files pass (18 cases) |
| `npm run build` | exit 0 — dist/assets/index-CuoU5xTJ.js 3,857.98 kB, index-rr6G578V.css 190.07 kB |
| `npm run smoke:verbs -- --only arena-fatality-show --json` | exit 0 — ok true, passed 1, status passed, durationMs 23944 |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` (attempt 2, after `npm run build`) | **exit 0** — ok:true; strike `{"word":"MORS","style":"imperial","move":"Imperial Judgment","duel":"Valerius Corvus executes Murmillo Arena Champion","wordBox":{"x":439,"y":46,"width":562,"height":155,"right":1001,"bottom":200},"opacity":1,"ritual":"0","stage":{"x":12,"y":0,"width":1416,"height":890},"scroll":{"top":0,"height":900,"client":900}}`, `strikeAt: 1328`; audio beats riser, contact, apex, hush, fall, clatter, sting; camera wind-up radius 5.76 → strike radius 7.26, fov 36.1; skinned eligible 9 / applied 9 / 151 meshes / 9 animators / 20 bones; restore stage 1416×756, ritual 0.08 |
| `npm run --silent wave:check -- --wave 97 --implementation --require-synthesis --no-parity` | exit 0 — PASS, 7 reports, issues 0 |

First fatality attempt ran without rebuilding and hit the expected stale-`dist` failure (wordBox 390×109 — `dist/` still held the pre-repair bundle); `npm run build` fixed that and the next run was green. Note line 54 above ("`arenaVerdictCamera.test.ts` — not changed") was the t7 position; repair round 1 updated its font-size pin, as described here.

### Humiliation e2e — not green in this round (environment transients)

`E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` was attempted 8 times during repair round 1; all 8 ended exit 1, none on an assertion about the repaired poster or any changed code. Machine load averaged 8–11 with a GIMP Python batch at 80%+ CPU and other agents' Chrome instances; short waits did not help, and the lead sent "stop waiting", so retries were stopped at that point.

| Attempt | Failure phase | Failure |
|---|---|---|
| 1 | bout 3 slay → conclude | `LivenessError: CDP WebSocket closed unexpectedly (code=1006)` |
| 2 | humiliation strike camera settle | `Error: a mocked victim left the defeated hold after the strike (after 5000ms)` (`arena-humiliation.mjs:378`) |
| 3 | bout 4 conclude | CDP 1006 |
| 4 | verdict → humiliate | CDP 1006 |
| 5 | shame writhe verdict clip | `AssertionError: the screencast delivered a frame whose capture time falls inside the rise window` (`arena-humiliation.mjs:308`) |
| 6 | humiliation strike camera settle | CDP 1006 |
| 7 | humiliation strike | `Error: the laughing crowd never moved while the HUMILIATION word was bright (after 2500ms)` (`arena-humiliation.mjs:324`) |
| 8 | bout 4 humiliate → conclude | CDP 1006 |

Every attempt that reached the strike measured the untouched `HUMILIATION` poster at 754–756×143 px, opacity 1, and its receipts read as expected (`favour 22 · satiety 16 · chant obeyed`). **Still owed: one green humiliation e2e run on a quieter machine — the verifier (t8 retry) should rerun it.** No source line touched by this repair affects the humiliation path except the shared ternary, whose HUMILIATION branch is byte-for-byte the old `min(9.6vw, 11vh, 156px)`.

## Repair round 2 — R-01 (t11, attempt 40926b0e-86be-4b75-a4d9-7216d8a06e51)

Review finding **R-01** (Medium, `07-review.md:65–98`) closed. No source or player-facing change: the payout behaviour was already right and was only missing its permanent regression loop and an accurate report sentence.

- `src/game/verdictMemory.test.ts:31` — `SpectacleVerdict` added to the `import type { … } from './types'` list.
- `src/game/verdictMemory.test.ts:312–331` — the brief's strict-maximum loop added **inside** the existing `W2-PSY-97A` case, directly after the ordering assertion (`:310`). Histories: `[]`, `['humiliate']` ×1..3, `['slay']` ×1..3, `['spare']`, `['spare','spare']` (9 histories); for each, on the calm crowd `verdictPayout('spare', { recentChoices, crowd: calm })` must give `satiety 8`, `favour 14`, `favour > Math.max(mockery.favour, blade.favour)` and `favour === satiety + chantFavour`. Case count unchanged at 12; no case added, renamed or reordered.
- `docs/gamedev-team/wave-97/05-implementation.md:41` — corrected: the sentence now says the loop lives inside the same case at `:312–:331`, lists what it asserts for each history, and records the new counts (261 → 265 static assert call sites; baseline 25276 → 25280).
- `scripts/test-parity-manifest.json` — **only** `files["src/game/verdictMemory.test.ts"]` updated (`assertCallsRaw` / `assertCallsLexical` 261 → 265, from `node scripts/consolidate-tests.mjs --scan --json`), plus the same delta on `baseline.assertCallsRaw` / `baseline.assertCallsLexical` (25276 → 25280). `caseNames` (12), `registeredCaseCount` 12 and `logicalCaseCount` 12 unchanged; no other row touched.

| Command (after the change) | Result |
|---|---|
| `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts` | exit 0 — `✔ verdictMemory.test.ts — 12 cases`, tests 1 (file runner) / pass 1 / fail 0, duration 214.7 ms; the loop executes 9 spare-crowd histories × 4 assertions = 36 runtime checks |
| `node scripts/consolidate-tests.mjs --scan --json` | `verdictMemory.test.ts`: `assertCallsRaw` 261 → 265, `assertCallsLexical` 261 → 265; aggregate 25276 → 25280 (files 261 unchanged) |
| `npm run --silent test:parity` | exit 0 — `PARITY OK`, `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0` |
| `npm run lint` | exit 0 |
| `npm test` | exit 0 — tests 261, pass 261, fail 0, duration_ms 12304.33 |
