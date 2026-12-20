# 49 · Acceptance review — Wave 42 *The Champions' True Names* + *The Keeper's Ledger* (Menagerie simplified)

- Task: t4 `[acceptance]`, read-only review; the only file written is this report.
- Reviewer: `designer` (read-only acceptance reviewer). Date: 2026-12-20, Europe/Brussels.
- Tree reviewed: `HEAD fd9bdc0` (`git status --short` empty). Inputs: t1/t2/t3 reports,
  plan reports [46](46-wave42-champions-true-names.md), [47](47-keepers-ledger-menagerie-simplified.md),
  [48](48-wave42-keepers-ledger-verification.md), diffs `7ca3045..ec74a92` (Menagerie + Wave 42 engine),
  `45bfb60` + `fd9bdc0` (external Command Deck / autofocus commits), current source, parity rows/checks,
  LA-44/LA-45 sources and GPU JSON evidence.
- Verdict: **ACCEPT** (all required items PASS; ranked non-blocking findings in §5).

## 1. Commands run by this review (read-only)

| Command | Result |
| :--- | :--- |
| `npm run lint` (`tsc --noEmit`) | **exit 0**, no diagnostics (18:13–18:14 CET) |
| `npm test` (`tsx --test src/game/*.test.ts`) | **exit 0** — tests 1941, pass 1941, fail 0, cancelled 0, skipped 0; log shows 160 `doc parity:` rows passing incl. `arena-rivals-true-names`, `arena-menagerie-keep-it-simple` |
| Independent `tsx` probe (`/tmp/t4-probe.ts`, 28 assertions, no repo writes) | **28/28 pass** — aliases, champion policy, plain card = 3 canonical champions, poultry card = 0, duplicates both orders, dead/alive/no-decision, alias merge math, legacy fold, 64-cap + full-tie newcomer eviction, corrupt crowd fold unchanged |

t4 did **not** run build or E2E (per task). E2E evidence in §4 is t3's GPU run on the 18:03 CET build.

## 2. Menagerie — *The Keeper's Ledger* (per item)

| # | Check | Result | Evidence |
| :--- | :--- | :--- | :--- |
| M1 | One primary CTA per beast, labels/disabled rule/handler unchanged | **PASS** | `src/components/PolityView.tsx:6341-6355` (`Adopt / Tame (${beast.costDinarii} DA)` :6354, `Deploy in 3D Battle` :6353, `Active 3D Combat Companion` :6351; `disabled` :6343 same as pre-change `7ca3045`) |
| M2 | One `Manage` toggle (`menagerie-manage-<id>`) per tamed beast, ARIA | **PASS** | `PolityView.tsx:6356` (`beast.tamed &&`), `:6369-6388` testid :6371, `aria-expanded` :6372, `aria-controls` :6373, `<span>Manage</span>` :6377; absent on untamed cards |
| M3 | Single-open + default collapsed | **PASS** | `PolityView.tsx:555` `useState<string \| null>(null)`; `:6374` `setManagePetId(current => current === beast.id ? null : beast.id)`; LA-44 asserts 0 drawers at boot, 1 open, old unmounted on switch, 0 after re-click (`tests/e2e/living-arena.e2e.mjs:13688,13772-13790,13836-13855`) |
| M4 | One grouped `menagerie-actions-<id>` region with the three groups | **PASS** | `PolityView.tsx:6389-6395` `role="region"`, id + testid :6391-6392, label :6394; Train & Gear `:6397-6410`; War-Stock `:6411-6494`; The House's Justice `:6495-6527`; group predicates `:6361-6364` render a group only with ≥1 action (LA-44: 2 groups on active hound, 3 after partner, `living-arena.e2e.mjs:13736,13806-13811`) |
| M5 | Every original action reachable, same label/cost/disabled/title/testid/handler | **PASS** | Removed pre-change block `7ca3045:PolityView.tsx` vs new drawer: Train/Arm/3D Lab `:6400-6408`; chemical/genetic/radioactive exposure `:6466-6474`; Clone + title + `!isLegionReady` `:6434-6446`; breed/cross-breed `:6419-6424`; Splice `:6429-6431`; hybrids slave/heir/spouse `:6477-6491`; Sell `:6499-6502`; Exile/Arena/Terminate + notice `:6506-6513`; Trade `:6520-6522`; five strains `:6448-6463` (`beast-experiment-${st.id}` :6454, disabled/title :6455-6456, handler :6457); `onExperimentBeast` wired `src/App.tsx:3185`; `EXPERIMENTAL_STRAINS` = 5 ids `src/game/beastLabEngine.ts:106-196` (`crimson_colossus`, `void_oracle`, `gilded_behemoth`, `carrion_maw`, `chitin_warden`) |
| M6 | Collapsed card button count small | **PASS** | Static: only 2 `<button>` between card start `PolityView.tsx:6278` and `isManaging` guard `:6389` (primary + Manage); all 19 action templates inside guard (parity check `docParityRegistry.test.ts:7772-7779`); runtime LA-44: untamed cards exactly 1 (`Adopt / Tame`), tamed exactly 2 (`living-arena.e2e.mjs:13691-13707`); t1 counts 27 collapsed vs 38 before / 39 open |
| M7 | `arena-menagerie`, every `menagerie-beast-card` keeps img + CharacterStage3D canvas | **PASS** | `PolityView.tsx:6255` section, `:6278-6280` card, `:6288-6292` `<img src={beastImg}>`, `:6293-6318` `<CharacterStage3D kind="beast" … fallbackImageSrc={beastImg}>` (unconditional); LA-44 cardCount 25 (`living-arena.e2e.mjs:13666`); t1 headless runtime confirmed img + canvas in all 25 |
| M8 | Header/3D Zoo intact, quick nav 4 buttons intact | **PASS*** | 3D Zoo `PolityView.tsx:6265-6267`; quick nav `:4761-4790` with `tournament`, `callings`, `offices`, `menagerie` and labels `Tournament`, `Callings`, `Office Practica`, `Menagerie`; LA-44 asserts order/labels/visible (`living-arena.e2e.mjs:13669-13687`). *Mounted only in the `all` arena view (`:4761`), which `?autostart=1` selects (`:544-549`); see F1 |
| M9 | `Adopt / Tame` visible for T3-14 | **PASS*** | Label `PolityView.tsx:6354`; untamed cards render only this CTA (LA-44 :13703-13706); T3-14 clicks `/Adopt \/ Tame/i` (`tests/e2e/tier3-combinations.e2e.mjs:395`), which matches; t1 runtime tamed the panther via the CTA. T3-14 itself was not re-run in t3's evidence (F2) |

## 3. Wave 42 — *The Champions' True Names* (per item)

| # | Check | Result | Evidence |
| :--- | :--- | :--- | :--- |
| W1 | Alias canonicalization: `The Retiarius` → `foe:retiarius-trident-master`; `Murmillo Champion` → `Murmillo Arena Champion`; `Wild Caspian Lion` → `Caspian Arena Lion` | **PASS** | Table `src/game/arenaFoes.ts:44-61`; slug map :74-82; `arenaRivalKeyForName` :95-98; `arenaRivalCanonicalName` :101-105; case/space stable via `arenaRivalSlug` :29-34; probe + `src/game/arenaRivalsTrueNames.test.ts:103-142` |
| W2 | Champion-only `arenaFoes`, incl. `roleTag` `champion` branded rivals; non-champions excluded | **PASS** | Policy `arenaFoes.ts:118-124` (`/\bchampion\b/i` on `roleTag`, canonical/alias name); 7 stock non-champions `:65-73`; filter `src/game/combatEngine.ts:3257-3260`, canonical key push `:3261-3266`; only the 5 champions/aliases + 7 non-champions appear as arena enemy names (`combatEngine.ts:730-1600`); plain card reports exactly the 3 canonical champions, `poultry_spectacle` reports none (probe; tests `:288-446`); branded Champion's Court `Lucius the Challenger` / Ludus Magni `Drusa Vell` reported under final names, replaced stock Murmillo not double-counted (`:387-446`) |
| W3 | Duplicate namesakes: one bout, any-survived, order-independent | **PASS** | Group merge `arenaFoes.ts:317-331` (`survived = report.survived !== false` :323, OR :326); house loss + survivor → one rival win; house win + survivor → no decision; all dead → one loss; probe + tests `:714-831` (all report orders and real duplicate-lion card) |
| W4 | 64 cap keeps strongest; tie-break wins → bouts → bestStreak → lastBoutCycle → insertion | **PASS** | `ARENA_RIVAL_LIMIT = 64` `arenaFoes.ts:24`; comparator :205-215; normalizer slice :296; record slice :364; `recordArenaRivals` evicts weakest not newest, full 64-way tie evicts newcomer (probe; tests `:576-710`) |
| W5 | `normalizeArenaRivals`: alias merge + stock non-champion drop | **PASS** | Stock drop by name slug or legacy key slug `arenaFoes.ts:245-247`; alias resolution name → legacy key `:248-252`; merge sums bouts/wins/losses, bestStreak max, currentStreak from newer `lastBoutCycle` (max on tie), newest lastBoutCycle `:258-284`; wired in save load `src/game/saveSystem.ts:1080`; probe (7 bouts, 5W/2L, best 3, current 3, canonical name) + tests `:450-572` |
| W6 | Legacy alias-keyed record folds into canonical rival on settle | **PASS** | `arenaFoes.ts:334-364` normalizes `campaign.arenaRivals` first, then records under canonical key/canonical name; probe (4 bouts, 2W/2L) + tests `:222-250`; LA-45 seeded `foe:the-retiarius` chip becomes `arena-rival-foe:retiarius-trident-master` (`living-arena.e2e.mjs:13939-13979`) |
| W7 | Corrupt crowd events/interventions don't throw; clean output unchanged | **PASS** | `src/game/crowdMoodEngine.ts:270-290`: `Array.isArray` guards on events :272 and interventions :279, skip non-object / kind-less :274-276, :281-283; probe: null/42/'x'/{}//{kind:7}/{kind:undefined}/[] in both arrays → no throw and deep-equal clean crowd; M5 tests `src/game/crowdMoodDefensive.test.ts:104,134,162` |
| W8 | Clean Sand H2 tests still pass | **PASS** | `npm test` log lines 116-122: H1/H1 control and H2 plain card / applyArenaRivalBoons / branded challenger / branded rival / settling consistency all ✔; note texts updated only (`docParityRegistry.ts:2534`) |
| W9 | Docs/parity consistent | **PASS** | `docs/arena-breeding-gambling.md:445` and `docs/pets-and-beasts.md:43`; cross-refs `docs/gameplay-complete-guide.md:458,464`, `docs/feature-overview-good-and-evil.md:141,177`, `DOCUMENTATION.md:56,58,187`; rows `docParityRegistry.ts:2956` (`arena-rivals-true-names`, owner `arenaFoes.ts`) and `:2987` (`arena-menagerie-keep-it-simple`, owner `PolityView.tsx`); checks `docParityRegistry.test.ts:7357,7708`; amended notes `:2477,2534,2553`; 160/160 parity rows pass |

## 4. Documentation, parity and E2E evidence reviewed

- Plan reports 46 (154 lines), 47 (128), 48 (211) are present, internally consistent with source lines and test counts (15 new tests in `arenaRivalsTrueNames.test.ts`; 3 M5 tests in `crowdMoodDefensive.test.ts`; 160 parity rows).
- t3 GPU E2E (no `--swiftshader`): `tests/e2e/keepers-ledger-true-names-la44-45-gpu.json` 2/2 pass
  (LA-44 2432 ms, LA-45 2206 ms; timestamp 17:03:33Z = 18:03:33 CET); control
  `keepers-ledger-true-names-control-la24-37-42-gpu.json` 3/3 pass; full LA run
  `keepers-ledger-true-names-la-full-gpu.json` 44/45 (only LA-33 flaked, passed isolated 1/1 on the same build).
- LA-44/LA-45 sources: `tests/e2e/living-arena.e2e.mjs:13556` and `:13862`; both run `resetAndBoot('?autostart=1')`.

## 5. Findings (ranked; none blocks the two deliverables)

1. **F1 — Medium (external, pre-release watch item).** The Arena Command Deck (`45bfb60`) defaults to
   `arenaView = 'hub'` on normal play (`PolityView.tsx:544-549`), so `arena-menagerie` and the 4-button
   `arena-quick-nav` are not mounted on the Arena landing screen until the player picks the **Menagerie**
   tab, the hub card, or **All details** (`:4708-4757`, `:4761`, `:6254`). LA-44's evidence depends on
   `?autostart=1` forcing `all`. Not introduced by t1/t2/t3 and documented in plan 48 §5; confirm the
   product owner accepts the extra click before release.
2. **F2 — Low (verification coverage gap, external edit).** E2E evidence predates `HEAD fd9bdc0`, whose
   `src/components/CombatArena3D.tsx` autofocus (+28 lines, `arena-stage`) and LA-46
   (`living-arena.e2e.mjs:13985`) were not in the 18:03 build; `npm test`/lint pass with them, but no E2E
   run in evidence covers LA-46/autofocus. Likewise T3-14 and `overhaul-playthrough` were not re-run by t3
   (static inspection only: their selectors still match under `?autostart=1`).
3. **F3 — Low (documented Wave 42 residuals).** `spectacleGrade` still weights raw `interventions.length`,
   so corrupt placeholders can add grade weight (never crash/NaN from `deriveCrowd`); `CombatArena3D` still
   reads raw `spectacleLedger`/`boutEvents` for display (plan 46 §8, plan 48 §5). Legacy non-champion names
   outside the seven stock names are not dropped by `normalizeArenaRivals`; new outcomes cannot produce them.
4. **F4 — Low (pre-existing flake).** LA-33 failed once in the full LA batch on a seed/autosave timing read
   and passed isolated 1/1 on the same build; unrelated to Menagerie or Rivals code paths.

## 6. By-design tradeoffs (accepted)

- Collapsed actions are **unmounted** (not hidden): future E2E/scripts must click `Manage` first; no existing
  E2E queried those chips (verified: only LA-44 and `overhaul-playthrough` reference the Menagerie cards).
- `managePetId` is local, unsaved view state and resets on unmount/remount; no persisted "last open drawer".
- Groups render only with ≥1 action (active hound without spouse/partner shows Train & Gear + War-Stock;
  all three appear once inactive or with a partner/spouse).

## 7. Final verdict

**ACCEPT.** Menagerie simplification (M1–M9) and Wave 42 True Names (W1–W9) satisfy the assigned
acceptance criteria on `HEAD fd9bdc0`; lint 0, unit tests 1941/1941, parity 160/160, and t3's GPU E2E
LA-44/LA-45 + controls are green. Findings F1–F4 are non-blocking and either external, documented, or
coverage notes for the release owner.
