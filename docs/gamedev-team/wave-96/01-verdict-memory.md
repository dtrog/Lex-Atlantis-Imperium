# Wave 96 — 01 verdict-memory: the thumb remembers (W2-PSY-91A)

Seat: verdict-memory · task-49 · W2-PSY-91A · 2026-12-24 · no commit.

## Verdict

**PASS — W2-PSY-91A delivered; RT-97-01 (P1) fixed inside the same task.**

- Every arena victory thumb (`humiliate` / `slay` / `spare`) writes `{ cycle, choice, victimName }` to `campaign.arenaVerdictHistory` (last 3 kept; `normalizeVerdictHistory` drops corrupt rows; legacy saves read as `[]`), so the mob's memory survives reloads and fresh browsers.
- Repeat verdicts sate: `humiliate` pays crowd favour `16 → 10 → 6 → 4` (then 4), `slay` `14 → 10 → 6 → 4`, `spare` always `−10`. A change of verdict resets the streak.
- Before the thumb, the tiers chant (`slay`: “the tiers bay for blood”, `humiliate`: “they want a jest”, `spare`: “they would see mercy”). Obeying the chant adds `+6` favour; ignoring it costs `−4`. One arithmetic source, `verdictPayout` (`src/game/verdictMemory.ts:167`), feeds the three button chips, the receipt and the crowd mutation.
- The receipt after the verdict shows the numeral chain: `favour +22 = satiety +16 (streak 0) + 6 chant obeyed (“they want a jest”)` and `Crowd favour 40 → 62 · boredom 89 → 83 · bloodlust 15 → 13 · repeat humiliate sates from here.`; a chronicle headline goes into `polityChronicle` (read by the Acta board as `chronicle.headline`).
- RT-97-01: a Mädchen Unterkind slay through the real thumb now records the execution deed and the remains exactly once (settlement `applyArenaOutcomePost` is the single writer; the legacy non-Mädchen slay path is unchanged). 11th case added at `src/game/verdictMemory.test.ts:555`.

**Checks on the final tree (2026-12-24 05:10):**
- `npm run lint` → exit 0.
- Focused `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts src/game/crowdMoodEngine.test.ts src/game/spectacleInterventions.test.ts src/game/saveSystem.test.ts src/game/firstBloodThumb.test.ts src/game/actaDiurna.test.ts` → 6 of 6 files pass (`verdictMemory.test.ts` now 11 cases; `firstBloodThumb.test.ts` 6).
- Full `npm test` → **257 pass, 2 fail of 259**, and both failures are outside this seat: `arenaAudio.test.ts` (`W2-AUDIO-16: playArenaCue honours { volume, delayMs } … crowd_hush tone scheduled at 10.285, expected 10.245`) and `arenaFinisher.test.ts` (`the contact frame fires a real cue stack per style… assert.ok(joke.length >= 2)`). `arenaAudio.ts` / `arenaFinisher.ts` were being written by the w96-audio / w96-prop seats at 05:08–05:10 (same minute as the run); neither file imports this seat's modules and both fail standalone without them loaded. Re-run after those seats land.
- Focused E2E `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` → **exit 0, `ok:true`**, 5 bouts, 5 live screenshots (attempt 18, 05:07–05:09).
- `node scripts/test-parity.mjs --json` → exit 1 only for `extraFiles:["src/game/verdictMemory.test.ts"]` (`missingFiles:[]`, `problems:[]`); `scripts/test-parity-manifest.json` deliberately untouched — **lead/task-50 must refresh it**.

## Evidence inspected

- `docs/gamedev-team/wave-91/03-player-psychology-personas.md` § “W2-PSY-91A — Let the mob remember: verdict satiety, pre-thumb chant, receipts + chronicle”.
- task-49 brief (`team_task_get`) DELIVER / VERIFY / WRITE-SCOPE; lead messages (RT-97-01 P1 request; the 05:05 status ping).
- `docs/gamedev-team/wave-97/02-red-team.md` RT-97-01 and `/tmp/wave97/probe-maedchen.ts`.
- Source read: `src/game/spectacleInterventions.ts` (`spectacleVerdict`, `withVerdictMemory`), `src/game/strategyEngine.ts:3850–3954` (Mädchen settlement, read-only), `src/game/crowdMoodEngine.ts` (`deriveCrowd`), `src/game/arenaShow.ts` (auto resolution never calls the thumb), `src/components/CombatArena3D.tsx` (verdict overlay, fatality cine), `src/game/types.ts`, `src/game/saveSystem.ts`, `src/game/actaDiurna.ts`, `src/App.tsx:2183` (the only `spectacleVerdict` call site — the player's thumb).
- Tests/E2E: the CASES runners `crowdMoodEngine.test.ts`, `saveSystem.test.ts`, `spectacleInterventions.test.ts`, `firstBloodThumb.test.ts`, `actaDiurna.test.ts`; `tests/e2e/arena-humiliation.mjs`, `arena-fatality.mjs`, `arena-return.mjs`, `madchen-arena-gameplay.mjs`, `app-driver.mjs`.
- Dirty worktree at HEAD `a53b784` (peer edits present, not reverted); report gate `scripts/gamedev-wave.mjs:77–89`.

## Findings

### What changed (this seat's files)

| File | Change |
|---|---|
| `src/game/verdictMemory.ts` (new, 225 lines) | `verdictChant`, `verdictSatietyStreak`, `verdictSatietyFavour`, `verdictPayout`, `normalizeVerdictHistory`, ladders + crowd deltas (single arithmetic source) |
| `src/game/types.ts` (+55) | `ArenaVerdictHistoryEntry` `:2628`, `VerdictPayout` `:2646`, `spectacleVerdictPayout?: VerdictPayout` `:2717`, `arenaVerdictHistory?` `:3587` |
| `src/game/saveSystem.ts` (+24) | `arenaVerdictHistory: (value) => normalizeVerdictHistory(value)` `:1204` (old saves → `[]` / trimmed) |
| `src/game/crowdMoodEngine.ts` (+22) | `deriveCrowd` uses the stamped `spectacleVerdictPayout.applied` when its `choice` matches `combat.spectacleVerdict`, else `LEGACY_VERDICT_DELTAS` (`:287–306`) |
| `src/game/spectacleInterventions.ts` (+280) | `verdictPayout` wiring + `spectacleVerdictPayout` stamp in all three branches (`:956–995`, `:1055`, `:1101`, `:1129`); `withVerdictMemory` `:888` (history append, chronicle entry, `arena_humiliation` deed, `execution` deed for non-Mädchen slay); RT-97-01 `executionDeed?: boolean` `:900`, slay branch `:1078–1089` |
| `src/components/CombatArena3D.tsx` (verdict overlay only: `:82`, `:626–640`, `:1763`, `:7508–7650`) | pre-thumb chant banner, numeric favour/satiety/chant chip on each of the three thumbs, receipt (`data-testid="spectacle-verdict-receipt"`) with favour equation + crowd line |
| `tests/e2e/arena-humiliation.mjs` (602 lines, +346) | 5-bout verdict-memory E2E (see below) |
| `src/game/verdictMemory.test.ts` (new, 640 lines) | 11 CASES rows |
| `docs/arena-breeding-gambling.md`, `docs/arena-humiliation-verdict.md` | short Wave-96 "verdict memory" paragraphs linking the module |
| `docs/screenshots/arena-humiliation-{windup,strike,strike-settled,restored}-live.png`, `docs/screenshots/arena-shame-writhe-live.png` | regenerated by the passing E2E run (now show the chips / receipt) |

`src/game/strategyEngine.ts` was **not** edited by this seat (its working-tree diff is pre-existing peer work); `scripts/test-parity-manifest.json` was not touched.

### The numbers — one source, `src/game/verdictMemory.ts`

| Verdict | 1st | 2nd | 3rd | 4th+ | Chant when the mob wants it | Obey / ignore |
|---|---|---|---|---|---|---|
| `humiliate` | +16 | +10 | +6 | +4 | “they want a jest” | +6 / −4 |
| `slay` | +14 | +10 | +6 | +4 | “the tiers bay for blood” | +6 / −4 |
| `spare` | −10 | −10 | −10 | −10 | “they would see mercy” | +6 / −4 |

- Ladder = `VERDICT_SATIETY_LADDER` (`:44`); history cap = `VERDICT_HISTORY_CAP = 3` (`:26`); `spare` always resets/keeps streak 0 (`verdictSatietyStreak` `:128`); a different non-spare choice resets the streak (`verdictSatietyFavour` `:142`).
- Chant = `verdictChant` (`:112`): crowd bloodlust ≥50 → slay; boredom ≥40 → humiliate; demand `showman` → humiliate; demand `first_blood` / `butcher` → slay; favour ≥55 → spare; otherwise humiliate. `VERDICT_CHANT_FAVOUR = 6`, `VERDICT_CHANT_IGNORED = 4`, `VERDICT_CHANT_LINES` (`:33`).
- `verdictPayout(choice, { recentChoices, crowd, demand })` (`:167`) → `{ choice, streak, satiety, chant, chantLine, chantMatched, chantFavour, favour = satiety + chantFavour, boredom, bloodlust, applied:{fervor,boredom,bloodlust} (clamped 0–100), before, after }`; with no crowd it returns `chant:null` and `applied.fervor = favour`.
- Crowd deltas `VERDICT_CROWD_DELTAS` (`:51`): humiliate `{boredom:−6, bloodlust:−2}`, slay `{boredom:−4, bloodlust:+6}`, spare `{boredom:+2, bloodlust:−8}`; `LEGACY_VERDICT_DELTAS` (`:61`) keeps old saves (no stamped payout) identical to the pre-Wave-96 crowd math. `deriveCrowd` (`crowdMoodEngine.ts:287–306`) takes the stamped `applied` iff `payout.choice === combat.spectacleVerdict`.
- The overlay renders the receipt only at `combat.phase === 'victory'` and only when the stamped `payout.choice` equals `combat.spectacleVerdict` (`verdictReceipt`); the verdict is stamped once in `spectacleVerdict` for all three branches.

### Deliverables → where

1. **Memory + normalizer** — `types.ts:2628` `ArenaVerdictHistoryEntry { cycle, choice, victimName }`; `types.ts:3587` `arenaVerdictHistory?: ArenaVerdictHistoryEntry[]`; `saveSystem.ts:1204`; `src/game/verdictMemory.ts:86` `normalizeVerdictHistory` (newest 3, tolerant of the legacy `victim` key, drops corrupt rows, trims names to 80 chars).
2. **Satiety ladder + pre-thumb chant + single payout** — module as above; `spectacleVerdict` computes `preCrowd = deriveCrowd(...)` then `payout = verdictPayout(choice, { recentChoices, crowd: preCrowd, demand: combat.crowdDemand ?? null })` and stamps it on the returned combat.
3. **UI** — `CombatArena3D.tsx:1763` `verdictPreviews` useMemo (same `verdictPayout` over the same history/crowd/demand); chant banner `data-testid="spectacle-verdict-chant"` (`:7508–7518`); on each thumb button `spectacle-verdict-{spare,slay,humiliate}`: `data-favour` / `data-satiety` / `data-chant` / `data-chant-favour` (undefined after the verdict) and a visible chip `spectacle-verdict-<id>-favour` reading `favour +22 · satiety +16 · chant +6`; receipt `data-testid="spectacle-verdict-receipt"` (`:7612–7650`) with `data-verdict`, `-satiety`, `-streak`, `-chant`, `-chant-matched`, `-chant-favour`, `-favour`, `-applied-favour`, `-favour-before`, `-after`-style crowd attrs, `spectacle-verdict-receipt-favour` text and `spectacle-verdict-receipt-crowd` text; `verdictFavourLine` `:633`.
4. **Receipts + chronicle** — `withVerdictMemory` (`spectacleInterventions.ts:888–955`) prepends a `PolityChronicleEntry` (`kind:'arena'`, id `arena_verdict_<cycle>_<n>_<choice>`, headline `Arena verdict — humiliate: <lead> as <propLabel>`, `… slay: <lead> is given to the Libitinarius`, `… spare: <lead> lives on the sand`) to `polityChronicle` (kept to 28), appends the history entry, records `recordDeed(next, 'arena_humiliation', …)` once for humiliate and the `execution` deed for slay unless `executionDeed === false`.
5. **Tests** — `src/game/verdictMemory.test.ts` (new, 640 lines, 11 CASES rows): ladder/streak, legacy-save normalizer, no-crowd payout, deeds once, chronicle headline + `actaDiurnaBoard` newest, payout→`deriveCrowd` parity, preview parity, markup/receipt source assertions, RT-97-01.
6. **E2E** — `tests/e2e/arena-humiliation.mjs` (602 lines): five consecutive bouts with real autosave and a fresh headless Chrome per bout after bout 1; asserts opened numbers on all three thumb faces, chant banner, receipt numeric chain for humiliate / humiliate / slay / spare, slay fatality-cine hidden-then-restored receipt, ladder 16 → 10 → 6, slay resetting the humiliate streak to a fresh 16, spare −10 with ignored chant, world return + restore, screenshots.

### RT-97-01 (P1) — Mädchen Unterkind slay double-count

- **Before**: the thumb's slay branch wrote `recordRemains` + `recordDeed('execution')`, then settlement (`applyArenaOutcomePost`, `strategyEngine.ts:3850–3954`) wrote both again → two bodies, two deeds for one kill.
- **Fix**: `withVerdictMemory` gains `executionDeed?: boolean` (`spectacleInterventions.ts:900`, branch guard `:945` `memory.choice === 'slay' && memory.executionDeed !== false`). The slay branch computes `const madchenUnterkind = combat.spectatorBout?.fighter?.kind === 'madchen'`, skips `recordRemains` when true and passes `executionDeed: !madchenUnterkind` (`:1078–1089`). `strategyEngine.ts` untouched; non-Mädchen thumbs unchanged; legacy in-flight saves that already carry the thumb's body still settle to one body + one deed (covered by the case).
- **Unit case** (`src/game/verdictMemory.test.ts:555`, 11th CASES row): real `spectacleVerdict('slay')` → after the thumb: history `['slay']`, arena chronicle headline, **no** execution deed, **no** remains; then `buildCombatOutcome` → `applyCombatOutcome`: exactly 1 execution deed (“Sexta Vex took her first kill — Branded Child RT-97-01 died on the sand.”), 1 remains, `unterkind []`, history still `['slay']`; a legacy seeded slay still settles to 1 deed + 1 remains; a humiliate writes 1 `arena_humiliation` deed, 0 execution deeds, 0 remains, and settlement keeps that.
- **Probe** (`/tmp/wave97/probe-maedchen.ts`, re-run after the fix): slay → after thumb deeds `''`, remains 0 → FINAL deeds `execution`, remains 1, `unterkind []`; spare → no deeds / no remains; humiliate → `arena_humiliation`, no remains.

### Measured 5-bout E2E (attempt 18, 2026-12-24 05:07–05:09, exit 0, `ok:true`)

Every bout after the first ran in a fresh Chrome relaunched from the real autosave (`HANDOFF label=bout N slots≈100–106 KB`), so the memory comes back from localStorage, not from in-page state.

| Bout | Choice | History before | Chant | Satiety (streak) | Chant | Favour | Crowd favour before → after |
|---|---|---|---|---|---|---|---|
| 1 | humiliate | (empty) | humiliate +6 | 16 (streak 0) | obeyed | 22 | 40 → 62 (boredom 89→83, bloodlust 15→13) |
| 2 | humiliate | [humiliate] | humiliate +6 | 10 (streak 1) | obeyed | 16 | 26 → 42 |
| 3 | slay | [humiliate, humiliate] | humiliate +6 | 14 (streak 0, reset) | ignored −4 | 10 | 34 → 44 (bloodlust 17→23, boredom 91→87) |
| 4 | humiliate | [hum, hum, slay] | humiliate +6 | 16 (streak 0 after slay) | obeyed | 22 | 36 → 58 |
| 5 | spare | [hum, slay, hum] | humiliate +6 | −10 (streak 0) | ignored −4 | −14 | 49 → 35 |

- `BOUT 3 OPEN` (before the thumb, restored from history): satiety `{hum:"6", slay:"14", spare:"-10"}`, favour `{hum:"12", slay:"10", spare:"-14"}` — the third humiliate is sated to +6, the slay is fresh at 14. `BOUT 5 OPEN` history `[humiliate, slay, humiliate]` proves the 3-entry cap and the spare's own −10 body.
- Bout 1 receipt: `favour +22 = satiety +16 (streak 0) + 6 chant obeyed (“they want a jest”)`; crowd line `Crowd favour 40 → 62 · boredom 89 → 83 · bloodlust 15 → 13 · repeat humiliate sates from here.`; arena grade 56 → 70.
- Bout 3 slay receipt (after the fatality cine hides the sheet and restores it): `favour +10 = satiety +14 (streak 0) − 4 chant ignored (they chanted “they want a jest”)`; crowd line `Crowd favour 34 → 44 · boredom 91 → 87 · bloodlust 17 → 23 · repeat slay sates from here.`
- Log: `/tmp/arena-humiliation-wave96.log` (attempt 18); `npm run build` exit 0 at 04:59 (before the run; the E2E-only edits after that are in the `.mjs`, not in `src/`).

### E2E harness lessons (kept in the file)

- `driver.waitFor` / `cdp.evaluate` stringify the predicate: closures become `ReferenceError` inside the page. Pass values through the args array.
- Wait for a real *visible* receipt: element present + `data-arena-overlay === 'verdict'` + bounding box > 2 px + computed visibility. A slay hides the sheet during the fatality cine — wait for the cine to start (`data-arena-fatality` / overlay `none`) before waiting for the restored receipt.
- In this sandbox the second arena show in the same Chrome is fragile (software GL / memory pressure); concluding + relaunching a fresh browser on the real autosave (as `madchen-arena-gameplay.mjs` does) makes the 5-bout run deterministic.

### Unverified / notes for the lead

- Full `npm test` was 257/259 at 05:10; the 2 failures are in peer-owned, in-flight `arenaAudio.*` / `arenaFinisher.*` (same-minute edits). They are not caused by this work; a re-run after those seats land is needed.
- Parity manifest not refreshed (`extraFiles: src/game/verdictMemory.test.ts`): task-50 / lead.
- `arena_trial` verdicts still refuse slay (existing behaviour, untouched); only victory-overlay paths get the memory.
- 4th-step ladder values (+4) are covered by unit cases / constants, not by the E2E (E2E exercises steps 1–3 and the reset after a different verdict).
- Report gate: required headings present; expanded headings (`## Evidence inspected`, `## Findings`) also included.

## Wave-2 task

| # | Task | Why / scope |
|---|---|---|
| 1 | Refresh `scripts/test-parity-manifest.json` for the new runner | task-50 owns parity wiring; parity exits 1 on `extraFiles` alone, `problems:[]` |
| 2 | Re-run `npm test` after w96-audio / w96-prop land and confirm 259/259 | two peer failures seen mid-flight: arenaAudio `W2-AUDIO-16` timing, arenaFinisher `joke.length >= 2` |
| 3 | Extend the E2E to a 4th consecutive humiliate (+4) and a `spare` → `humiliate` reset | E2E already covers 16→10→6 and the slay reset; 4th step only in unit cases |
| 4 | Optional UI polish: `aria-live` on the receipt; make the chant lines describe the mob's demand in the receipt for screen readers | accessibility, not in the brief |
| 5 | Surface `arenaVerdictHistory` beyond the chronicle headline (e.g. a Codex/Acta memory line) | discovery, not in the brief |

## Confidence

**High** on the engine: pure functions, a single arithmetic source, and measured E2E numbers that match the unit cases. **Medium-high** on the E2E as a repeatable sandbox gate (attempts 15–17 failed on flakiness or mid-flight script assertions; attempt 18 passed end-to-end in about two minutes with fresh-browser handoffs). **Medium** on full-suite colour until the two peer-owned test files settle. No commit made; this seat's edits are only in the files listed above.
