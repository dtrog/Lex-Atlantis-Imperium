# Redteam + Testing Review

*Seat 01 · Wave 216 elicitation review (review only) · owner `redteam-testing`*

## Verdict

**CONDITIONAL PASS — grade C.** The tree is green on every gate this seat ran — `npm test` → `tests 318 / pass 318 / fail 0`, `npx tsc --noEmit` → exit 0, `node --test tests/e2e/fleet-manifest.test.mjs` → `tests 3 / pass 3` — and waves 207–215 really did close the Wave-206 seizure-archive cluster and both landed-strike directions of the Zersetzung cap. But the cap is not one shared counter: the office's count line and gate still read the ledger alone, so one slipped Junge attempt plus two landed office strikes spends three attempts on one citizen in one cycle. Two Wave-206 P2s (ledger eviction; cull-help floor) and two new P2s (a phantom gang member after a gang-brother seizure; bond wording on a stranger's digest note) reproduce at HEAD `5c90f73`, and the mixed-cap browser proof (`W2-ZER-215-01`) is still missing. No P0.

- **What holds (keep):** the Wave-207 consort archive path, the shared school-side count, all 318 unit tests, a clean typecheck, the 3/3 fleet manifest and the four landed-strike browser proofs.
- **What breaks (executed):** `src/game/propagandaEngine.ts:172-180` is still a ledger-only count; the office gate (`:536-543`) and count line (`:204-215`) never see a slipped Junge attempt, while the school gate reads that shared count (`src/game/zersetzungResolver.ts:530-536`, count at `:372-402`).
- **Correction to the earlier 55-line draft:** the cull floor is not untested. `src/game/imperatorCull.test.ts:366-372` asserts `canHelp: true` with `remaining === IMPERATOR_CULL_SURVIVORS`, and `:404` expects the drop to 2. The test pins the defect — it must be rewritten, not merely added.
- **Highest-value missing test:** a slip-then-office unit case asserting the office count line and refusal. It has to replace `src/game/zersetzungSymmetricCap211.test.ts:137-149`, which currently asserts both office strikes still succeed after a slip.

## Evidence inspected

### Read first

- `.agents/skills/lex-gamedev-team/SKILL.md`; `docs/gamedev-team/REPORT_TEMPLATE.md`.
- `docs/gamedev-team/wave-206/01-redteam-and-testing.md:91-96` (RT-206-05, RT-206-06), `:115-144` (its Wave-2 task); `docs/gamedev-team/wave-206/00-synthesis.md` (W2-ZER-206-01, W2-RT-206-01).
- `docs/gamedev-team/wave-215/00-synthesis.md:25-29` (the unverified mixed cap and W2-ZER-215-01); `docs/gamedev-team/README.md:188-197` (rows 206–215); `docs/gamedev-team/LEARNINGS.md` tail (Waves 206–215).
- Canon: `doctrine/theory-codex/doctrine-prompt.json` (19 volumens) per the Wave-206 correction. No claim below rests on the stale flattened `doctrine/*.md`.

### Tree and gates (this wave)

- `git rev-parse --short HEAD` → `5c90f73`; `git status --short` → ` M .agents/skills/lex-gamedev-team/SKILL.md`, ` M docs/gamedev-team/ELICITATION-CADENCE.md`, `?? docs/gamedev-team/wave-216/` (4 of 16 seat reports present at write time: 01, 02, 05, 08). No `src/` or `tests/` path modified.
- `npm test` → `ℹ tests 318`, `ℹ pass 318`, `ℹ fail 0` (40.2 s). `npx tsc --noEmit` → exit 0, no output. `node --test tests/e2e/fleet-manifest.test.mjs` → `tests 3 / pass 3 / fail 0`. `ls tests/e2e/*.mjs | wc -l` → 118.
- The stopped seat's draft was 55 lines (`wc -l`). This rewrite re-ran every probe and re-read every anchor before expanding it.
- `npm run --silent wave:check -- --wave 216 --json` → exit 1 with `missing` = the 12 other seats; this report appears in `reports` with all five headings true, 170 lines, and no issues or warnings.

### Executed repro probes (scratch files under `/tmp` only)

- `./node_modules/.bin/tsx /tmp/wave216-probe-cap.ts` — cycle 7, Speculator office, 1000 DA, one citizen `agent_a` (psyche 100), one graduated Junge `heir_j`: forced slip `{ unit: 0.99 }`, then two `applyZersetzung` calls and one more `resolveZersetzung`.
- `/tmp/wave216-probe-evict.ts` — 21 citizens, two office strikes each (42 records): the ledger slice leaves 40, the `agent_0` count reads 0, a third strike lands.
- `/tmp/wave216-probe-cull.ts` — 3 citizens at the floor, a blooded Mädchen, `imperatorCullHelpReadiness`, then help.
- `/tmp/wave216-probe-gang.ts` — `gang: ['heir_g']`, seize the gang brother, read the survivor's `jungenGangView`.
- `/tmp/wave216-probe-digestcopy.ts` — a stranger seizure headline → `jungenSeizureDigestNotes`.
- `/tmp/wave216-probe-mixedorder.ts` — the school-first mixed cap order (landed school strike, then office strike, then both refusals).
- No repository state was edited to force a result; verbatim stdout is in the transcripts block below the findings table.

### Source read (current working tree)

- `src/game/propagandaEngine.ts:26` (`ZERSETZUNG_LOG_LIMIT = 40`), `:172-180` (`zersetzungOfficeStrikesThisCycle`: ledger only), `:204-215` (`zersetzungStrikeCountLine`), `:536-543` (office gate), `:669` (`.slice(0, ZERSETZUNG_LOG_LIMIT)`).
- `src/game/zersetzungResolver.ts:372-402` (`zersetzungAttemptsThisCycle`: ledger + slipped school operations), `:530-536` (school gate), `:539-548` (gang-brother validation by existing heir), `:701` (citizen `targetKind` is `agent`).
- `src/game/jungenEngine.ts:1222-1263` (`commitSeizureVictim`), `:1237-1241` (consort archive via `consumeSentient(..., 'spouse', cause)`), `:1250-1252` (heir victim), `:1380-1387` (`jungenSeizureDigestNotes`; unconditional suffix at `:1387`).
- `src/game/imperatorCull.ts:46` (`IMPERATOR_CULL_SURVIVORS = 3`), `:342` (step floor), `:391-399` (`imperatorCullHelpVictim`), `:402-431` (`imperatorCullHelpReadiness`).
- `src/game/jungenBoardUi.ts:222-242` (`jungenGangView`; raw gang `:227`, size from `rawGang.length` `:240`); `src/game/beastLabEngine.ts:357` (heir filtered from `dynasty.heirs`, gang untouched); `src/game/saveSystem.ts:1880-1890` (load-time gang clean-up only); `src/components/CycleLedgerDigest.tsx:135` (appends seizure notes).

### Tests read

- `src/game/zersetzungSymmetricCap211.test.ts:86-149` (6 cases; slip case `:137-149`; the only mixed case `:115-124` is office-first).
- `src/game/zersetzungCount150.test.ts` (count-line tests read ledger records only; no slip reference). `grep -rn ZERSETZUNG_LOG_LIMIT src/game/*.test.ts` → no matches.
- `src/game/jungenEngine.test.ts:369-399` (gang-brother seizure; stops at the Asylum record, never reads the gang), `:487-546` (consort archive, two-Junge cap).
- `src/game/jungenDigest208.test.ts:67-101`; `src/game/imperatorCull.test.ts:356-424`; `src/game/jungenBoardUi.test.ts:354-408`.
- `tests/e2e/jungen-seizure-stranger-fallback-proof.mjs:34-35`, `:163-164`; `ls tests/e2e/` contains no mixed-cap proof.

### Closure ledger — what waves 207–215 actually changed

| Wave | Claim | This seat's read |
| :--- | :--- | :--- |
| 207 | consort archive via `consumeSentient(..., 'spouse', cause)` | Holds: `src/game/jungenEngine.ts:1237-1241`; the heir path removes the heir at `src/game/beastLabEngine.ts:357`. |
| 208–209 | digest names the bond; browser proof | Holds for the bond case (`src/game/jungenEngine.ts:1380-1387`, `src/components/CycleLedgerDigest.tsx:135`); the suffix over-reaches for strangers (RT-216-05). Proof not re-run. |
| 210 | stranger fallback proof | File exists and seeds affinity 10 / Acquaintance (`:163-164`); not re-run. |
| 211 | one shared `zersetzungAttemptsThisCycle` for both paths | Partial: the school gate reads it (`src/game/zersetzungResolver.ts:530-536`); the office gate (`src/game/propagandaEngine.ts:536-543`) still reads the ledger-only count. |
| 212–215 | landed-strike browser proofs, both directions, reopen/reclose | Files exist; not re-run. No mixed-cap proof. |
| 206 P2 | cull floor, ledger eviction | Untouched by 207–215; both reproduce (RT-216-02, RT-216-03). |

### What holds (keep)

- The Wave-207 spouse archive removes the old double-seizure cluster (Wave-206 RT-206-03/04): the consort is consumed through the sentient ledger and the heir path no longer leaves a second copy (`src/game/jungenEngine.ts:1237-1241`, `:1250-1252`; `src/game/jungenEngine.test.ts:487-546`).
- The school-side cap is genuinely shared and resets by cycle (`src/game/zersetzungResolver.ts:372-402`, `:530-536`); school-first and office-first landed orders both stop at 2 in probes.
- 318/318 unit tests, clean `tsc`, 3/3 fleet manifest (118 files on disk) and four landed-strike browser proofs are on disk.
- No `src/` or `tests/` file is modified in the working tree; the code matches HEAD `5c90f73`.

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| RT-216-01 | P1 | `src/game/propagandaEngine.ts:172-180` (ledger-only count), `:536-543` (gate), `:204-215` (count line) vs `src/game/zersetzungResolver.ts:372-402`; cap probe stdout; `src/game/zersetzungSymmetricCap211.test.ts:137-149` | One forced slip (`{ unit: 0.99 }`) then two `applyZersetzung` calls on `agent_a` in cycle 7 spends 3 attempts where the cap is 2: `after slip: success= false attempts= 1 records= 0`; the count line reads `Strikes this cycle: 0/2 — 2 left this cycle.`; both office strikes succeed; the school then refuses at `3 times this cycle`. The 211 slip case asserts both office strikes succeed — the suite locks the bug in. | Make `zersetzungAttemptsThisCycle` (target-kind aware) the only count: use it in `applyZersetzung`'s gate and in `zersetzungStrikeCountLine`; rewrite the 211 slip case to expect the office refusal after one slip plus one office strike. |
| RT-216-02 | P2 | `src/game/propagandaEngine.ts:26` (`ZERSETZUNG_LOG_LIMIT = 40`), `:669` (slice), `:172-180`; evict probe stdout | 21 citizens × 2 legal office strikes = 42 records; the 40-record slice drops `agent_0`'s two records; `attempts counted for agent_0 now: 0`, `agent_0 record still present? false`, and a third strike lands (psyche 80→70). RT-206-06 was static in Wave 206; now executed. | Keep a durable per-`{targetId, cycle}` tally (or another non-evicted counter) and add a regression that crosses record 40. |
| RT-216-03 | P2 | `src/game/imperatorCull.ts:391-399` (victim while `living.length > 0`), `:402-431` (readiness has no floor), floor only at `:342`; cull probe stdout; `src/game/imperatorCull.test.ts:366-372`, `:404` | At the documented floor of 3, readiness returns `{"canHelp":true,...,"remaining":3}`; help is accepted → `2 citizens left standing`; `citizens after: 2`. Repeating each cycle erodes below the floor while `stepImperatorCull` refuses at `:342`. The existing test asserts this: `ready.canHelp true` at `remaining === IMPERATOR_CULL_SURVIVORS` and `IMPERATOR_CULL_SURVIVORS - 1` after help. | Add a `living <= IMPERATOR_CULL_SURVIVORS` refusal before the `!victim` branch in both `imperatorCullHelpReadiness` and `imperatorCullHelpVictim`; rewrite the test to assert `canHelp: false` at the floor and an unchanged state. |
| RT-216-04 | P2 | `src/game/jungenEngine.ts:1250-1252` → `src/game/beastLabEngine.ts:357` removes the heir but not `jungen.gang`; `src/game/jungenBoardUi.ts:227-240`; `src/game/saveSystem.ts:1886-1890`; gang probe stdout | After a gang-brother seizure the survivor's `gang` is still `["heir_g"]`: `jungenGangView` lists `{id:"heir_g", name:"heir_g", rank:"Not of the Jungen"}` and `size: 1` until a reload re-normalises the save (`saveSystem.ts:1886-1890`). No bonus leaks (the resolver checks the brother exists at `src/game/zersetzungResolver.ts:539-548`). | Filter the victim id from every surviving heir's `jungen.gang` in `commitSeizureVictim` or `consumeSentient`; add a `jungenGangView` assertion after the gang-brother seizure. |
| RT-216-05 | P2 | `src/game/jungenEngine.ts:1387` appends the suffix to every seizure headline; `tests/e2e/jungen-seizure-stranger-fallback-proof.mjs:163-164` seeds affinity 10 / Acquaintance and its headline is `:35`; digestcopy probe stdout | A stranger seizure (no bond) is reported as `The shadow took him: Octavius Vex breaks Livia Silva — the Mirror has archived the bond.`; a gang-brother or guard seizure gets the same sentence. Copy and test-truth only; no state error. | Make the suffix a function of the victim class: bond wording for consort/invested seizures, a neutral sentence otherwise; add a stranger-seizure digest assertion. |
| RT-216-06 | P2 | `docs/gamedev-team/wave-215/00-synthesis.md:25-29` leaves W2-ZER-215-01 unproven; `src/game/zersetzungSymmetricCap211.test.ts:115-124` is the only mixed case and is office-first; mixedorder probe stdout; no `tests/e2e/` file name mentions mixed | The mixed cap is proven only at engine level (office-first unit case; school-first is a probe). No browser proof exercises one office strike plus one landed Shadow Palette strike to shared 2/2 and a refusal from both paths, so a UI-level regression in the shared count line/refusal would pass the suite. | Implement W2-ZER-215-01 as scoped: seed one office Simple Sabotage + one landed Junge Simple Sabotage on the same citizen in one cycle, assert `2/2` from outside, both refusals, no new record. |

### Probe transcripts (verbatim, HEAD `5c90f73`)

`/tmp/wave216-probe-cap.ts`

```text
after slip: success= false attempts= 1 records= 0
office count line after slip: Strikes this cycle: 0/2 — 2 left this cycle.
office strike 1: true | attempts now 2
office strike 2: true | attempts now 3 | records 2
office count line after 2 office strikes: Strikes this cycle: 2/2 — the next strike is refused until the next cycle.
school third attempt after slip+2 office: false | Aulus Testa has already been worked 3 times this cycle — the school leaves a target in peace until the next cycle.
TOTAL attempts spent on one target this cycle: 3
```

`/tmp/wave216-probe-evict.ts`

```text
records after 42 strikes: 40 (limit 40)
attempts counted for agent_0 now: 0
agent_0 record still present? false
agent_0 still a citizen? true psyche 80
third strike on agent_0 in same cycle: true | Simple Sabotage against citizen Citizen 0 (psyche 80→70). The Speculator's Commission adds +2 psyche.
```

`/tmp/wave216-probe-cull.ts`

```text
citizens before: 3
readiness at floor: {"canHelp":true,"reason":null,"cost":12,"affordable":true,"madchenId":"heir_blade","madchenName":"Sexta Vex","victimId":"agent_logician","victimName":"Logician-IV","remaining":3}
help ok: true | You lend Sexta Vex a hand: Logician-IV falls. 2 citizens left standing.
citizens after: 2
```

`/tmp/wave216-probe-gang.ts`

```text
before: gang = ["heir_g"] heirs = heir_j,heir_g
after: heirs = heir_j
after: gang = ["heir_g"]
after: view = {"members":[{"id":"heir_g","name":"heir_g","rank":"Not of the Jungen"}],"eligible":[],"size":1,"max":4,"full":false}
stale id in gang? true | gang len = 1
```

`/tmp/wave216-probe-digestcopy.ts`

```text
["The shadow took him: Octavius Vex breaks Livia Silva — the Mirror has archived the bond."]
```

`/tmp/wave216-probe-mixedorder.ts`

```text
school first landed: true | success true | attempts 1
office count line after school first: Strikes this cycle: 1/2 — 1 left this cycle.
office after school: true | attempts 2
second office after school: false | Aulus Testa has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.
second school after school+office: false | Aulus Testa has already been worked 2 times this cycle — the school leaves a target in peace until the next cycle.
```

### Missing tests, highest value first

- **RT-216-01:** no unit case reads `zersetzungStrikeCountLine` after a slip; the only slip case (`src/game/zersetzungSymmetricCap211.test.ts:137-149`) asserts the wrong half-symmetric rule. Add the 1/2 line and the office refusal.
- **RT-216-02:** no test crosses 40 ledger records; no assertion that a per-target count survives `slice(0, ZERSETZUNG_LOG_LIMIT)` at `src/game/propagandaEngine.ts:669`.
- **RT-216-03:** the floor test exists but asserts the breach (`src/game/imperatorCull.test.ts:366-372`, `:404`); it must be rewritten to expect refusal at `IMPERATOR_CULL_SURVIVORS`.
- **RT-216-04:** no test calls `jungenGangView` after a gang-brother seizure; `src/game/jungenEngine.test.ts:369-399` stops after the Asylum assertion and `src/game/jungenBoardUi.test.ts:354-408` uses hand-built states only.
- **RT-216-05:** `src/game/jungenDigest208.test.ts:67-101` uses bond-style headlines only; no test distinguishes a stranger seizure from a bond seizure.
- **RT-216-06:** no browser proof exists for the mixed cap; `docs/gamedev-team/wave-215/00-synthesis.md:29` leaves W2-ZER-215-01 open and the only mixed unit case is office-first.

## Wave-2 task

### W2-RT-216-01 — One shared Zersetzung counter: make the office refuse after a slipped Junge attempt

- **Goal:** the office's count line, gate and refusal read the same per-target counter as the school's gate, so one slipped Junge attempt plus one landed office strike is 2/2 and a third strike is refused from both paths.
- **Files:** `src/game/propagandaEngine.ts`, `src/game/zersetzungResolver.ts`, `src/game/zersetzungSymmetricCap211.test.ts`, new `src/game/zersetzungSharedCounter216.test.ts`.
- **Acceptance:** on the cycle-7 fixture (Speculator office, graduated `heir_j`, citizen `agent_a`, dinarii ≥ 1000): a forced slip (`resolveZersetzung` with `{ unit: 0.99 }`) then one landed `applyZersetzung` gives `zersetzungAttemptsThisCycle(..., 7) === 2`, the count line reads `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`, a second `applyZersetzung` returns `ok: false` with no new `zersetzungRecords` entry and unchanged dinarii, and a further school attempt also refuses. After the slip alone the count line reads `Strikes this cycle: 1/2 — 1 left this cycle.`; after a slip with zero office strikes one office strike still lands (2/2) and the next office strike refuses. Rewrite the `src/game/zersetzungSymmetricCap211.test.ts:137-149` slip case. Commands: `npm test` → all pass (≥ 318) and `npx tsc --noEmit` → exit 0.
- **Out of scope:** browser/E2E proof and fleet-manifest edits; the ledger-eviction tally (RT-216-02); cull help floor (RT-216-03); gang scrub (RT-216-04); digest copy (RT-216-05); changing the cap value of 2; the mixed-cap proof W2-ZER-215-01.
- **Runner-up / next:** RT-216-02 first — replace the truncated-ledger count with the durable per-`{targetId, cycle}` tally; then the unproven W2-ZER-215-01 mixed-cap browser proof.

## Confidence

- **High** for RT-216-01 through RT-216-05: each was reproduced with a `tsx` probe against this working tree this wave (stdout above) and every anchor was read directly.
- **High** for RT-216-06: the Wave-215 synthesis itself calls the mixed cap unverified and no mixed-cap proof exists in `tests/e2e/`; the school-first probe adds engine-level confidence, not browser proof.
- **High** that the gates are green: `npm test` 318/318, `npx tsc --noEmit` exit 0, fleet-manifest 3/3, HEAD `5c90f73`, working tree has no `src/` or `tests/` edits.
- **Medium** for the on-screen consequence of the wrong count line: inferred from `zersetzungStrikeCountLine`, not screenshotted.
- **Unverified:** no browser/E2E proof was re-run this wave (findings are engine-level and were reproduced headlessly); `npm run wave:check -- --wave 216 --json` exits 1 only on the 12 missing other seat reports (4 of 16 existed at write time) and reports no issue or warning for this file; no doctrine text was re-read this wave (the Wave-206 canon read is taken as given); probes live only under `/tmp`.
- **Read-only footer:** Only file written is this report; no app/tests/git changes.
