# Wave 97 — Implementation report (t7)

- **Author:** engineer (game developer) · **Task:** t7 (attempt `bd3dcb24-3496-4e84-a9d5-511931cac054`) · **Wave:** 97 — "The Thumb Hears the Mob"
- **Brief:** [`docs/gamedev-team/wave-97/00-synthesis.md`](00-synthesis.md) (accepted items 1–3, implemented sequentially 1 → 2 → 3)
- **Tree:** uncommitted working tree on HEAD `a53b784` + Waves 94–96; **no commit made**, no peer work reverted, no seat report touched.
- **Result:** all three accepted items implemented; `npm run lint` → 0, `npm test` → 261 files / 261 pass / 0 fail, `npm run --silent test:parity` → **PARITY OK** (`files=261 raw=25276/25276 lexical=25276/25276 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0`).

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
- `src/game/verdictMemory.test.ts:288` — new case `'W2-PSY-97A: a thumb that obeys the cry for mercy is paid +8 satiety — +14 favour, above the mockery and the blade'`: calm crowd → chant `spare`, `chantMatched`, `chantFavour 6`, `satiety 8`, `favour 14`, `streak 0`, `applied.fervor 14`; same crowd `humiliate` → `12`, `slay` → `10`; strict-maximum loop over `recentChoices` in `[]`, `['humiliate']` ×1..3, `['slay']` ×1..3, `['spare']`, `['spare','spare']`; unchanged pins hold (`spare` on bored crowd −14, humiliate bored 22, slay baying 20, ladder/streak constants). File now 12 cases.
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
