# Zersetzunger Review

## Verdict

**Conditional pass — grade C+.** A covert operator can run a real, legible subversion loop — the office and the
Atlantis Jungen share eleven techniques, one per-target cap, one ledger and a cycle reset — and a landed rival
Zersetzung counts as an executed scheme toward the office gate. The count is still not one honest counter: after
a slipped Junge attempt the office path can land two more strikes on the same target in the same cycle while its
own count line says 0/2 (P1, already tasked by three seats), and after the once-per-cycle rival budget is spent
the Whisper preview still returns a ready −9 strike the engine refuses (P2, open since Wave 201).

- **Question 1 — is the loop real?** Yes. `applyZersetzung` (office) and `resolveZersetzung` (Junge) read the
  same eleven-row table (`src/game/propagandaEngine.ts:119-130`, `src/game/zersetzungResolver.ts:161-168`) and
  the same `ZERSETZUNG_TARGET_CYCLE_CAP = 2` (`src/game/propagandaEngine.ts:166`), share
  `campaign.zersetzungRecords`, and word the target as an heir, agent, slave or rival legation. Landed strikes
  cost DA, move Shadow and open the ledger; landed school strikes also move psyche, humiliation and belief.
  Cycle 7 reopens in cycle 8 (`src/game/zersetzungSymmetricCap211.test.ts:126-136`).
- **Question 2 — do rival schemes count?** Yes. A rival-faction strike increments `schemesExecuted` and
  `rivalSchemesExecuted` (`src/game/propagandaEngine.ts:677-691`); `checkOfficeEligibility` sums
  `schemesExecuted` into `missionsWon` (`src/game/polityEngine.ts:1376-1382`, label at `:1381`).
  `src/game/rivalSchemes.test.ts:75-90` passes: two rival schemes clear a rank-4 office that requires two
  Operations. A refusal leaves all counters and the ledger untouched (`src/game/rivalSchemes.test.ts:155-167`).
  `rivalSchemesExecuted` is only a save-migration marker (`src/game/saveSystem.ts:619-631`); the shared
  `schemesExecuted` is what the gate reads.
- **What keeps it conditional.** Z-01 (P1) reproduces the shared-cap escape; Z-02 and Z-03 (P2) are the
  still-open Wave-201 rival legibility rows `W2-ZER-201-01` and `W2-ZER-201-02`
  (`docs/gamedev-team/backlog-ledger.md:33-34`). The Wave-215 mixed-cap browser proof `W2-ZER-215-01` also
  remains missing (`docs/gamedev-team/wave-215/00-synthesis.md:29`; 01-redteam `RT-216-06`).

## Evidence inspected

- Canon: `doctrine/theory-codex/doctrine-prompt.json` vol. 18 §18.1(b) (misdirection, sabotage, disinformation),
  §18.4 (strategic chaos among rival powers, self-authorizing), §18.1(c) Veritas control; vol. 13 Manus Velium
  (the Whisper's soft arm).
- `src/game/propagandaEngine.ts:119-130` (eleven Zersetzung techniques), `:166` (cap 2), `:172-180`
  (`zersetzungOfficeStrikesThisCycle`, ledger only), `:204-215` (count line), `:497-696` (`applyZersetzung`),
  `:514-526` (one rival strike per cycle, global), `:536-543` (office cap gate), `:657-669` (record write),
  `:677-691` (rival-scheme counters).
- `src/game/zersetzungResolver.ts:372-402` (`zersetzungAttemptsThisCycle`: ledger plus slipped Junge
  operations), `:530-536` (school cap gate), `:493-562` (gate order), `:161-168` (shared technique table).
- `src/game/worldRites.ts:45-52` (`WhisperStatus`), `:386-421` (`measureWhisperApplied`, fallback on
  `!applied.ok` at `:404-405`), `:735-835` (`whisperOffer`; no `rivalStrikeCycle` read), `:769-774`
  (disenfranchised refusal; the last gate before the offer).
- `src/components/WorldRitesPanel.tsx:352` (offer call), `:496-524` (arm and seal), `:544-556` (gate copy),
  `:856-926` (ready card and confirm); `src/components/CouncilView.tsx:1094-1145` (rival Zersetzung panel, Apply
  at `:1127-1136`); `src/components/PolityView.tsx:3519`, `:5266`, `:5706` (the three per-target count-line
  reads); `src/components/ImperiumWorld3DView.tsx:1322` (Schemes Executed readout).
- `src/game/operativeEngine.ts:234-251` (the operative Zersetzer also calls `applyZersetzung` on a rival and
  shares the same global `rivalStrikeCycle` ceiling); `src/game/types.ts:3908-3910`,
  `src/game/saveSystem.ts:607-639` (durable counters and legacy backfill).
- Tests read: `src/game/zersetzungSymmetricCap211.test.ts:115-149` (mixed cap; the slip case at `:137-149`
  asserts the escape), `src/game/rivalSchemes.test.ts:52-90`, `:155-167`; `src/game/worldRites.test.ts`;
  `src/game/propagandaEngine.test.ts`; `src/game/zersetzungResolver.test.ts`;
  `src/game/zersetzungOffice149.test.ts`; `src/game/zersetzungLedger169.test.ts`;
  `src/game/zersetzungCount150.test.ts`.
- Prior reviews and peer seats: `docs/gamedev-team/wave-206/14-zersetzung-officer.md`,
  `docs/gamedev-team/wave-206/00-synthesis.md`, `docs/gamedev-team/wave-215/00-synthesis.md`,
  `docs/gamedev-team/wave-201/00-synthesis.md:49-50`, `README.md:188-197`, `LEARNINGS.md:1299-1372`; wave-216
  `08-programmer.md` F-01, `01-redteam-and-testing.md` RT-216-01 and RT-216-06, `12-deus-ex-machina.md` D-06.
- Commands run: `./node_modules/.bin/tsx --test` over the eight Zersetzung/Whisper files listed above →
  `tests 8 / pass 8 / fail 0` (104 cases: 24 propagandaEngine, 9 office149, 17 resolver, 6 ledger169, 7
  rivalSchemes, 6 symmetricCap211, 7 count150, 28 worldRites). `npx tsc --noEmit` → exit 0.
- Probes run (throwaway `/tmp` scripts, not committed): `./node_modules/.bin/tsx /tmp/z216_slip_repro.ts` and
  `./node_modules/.bin/tsx /tmp/z216_repro.ts`; stdout quoted under Z-01 and Z-02.
  `grep -rn rivalStrikeCycle src` → only `propagandaEngine.ts:514,688`, `types.ts:3910`, `saveSystem.ts:631`,
  plus tests; zero hits in `src/components/` and in `src/game/worldRites.ts`. `git status --porcelain` showed
  only team-owned docs/seat files.

## What is strong (keep)

- **One technique table, both operators.** `ZERSETZUNG_ROUND_TECHNIQUES` is a map of `ZERSETZUNG_TECHNIQUES`
  (`src/game/zersetzungResolver.ts:161-168`), so the office and the school cannot drift in price or name;
  `propagandaEngine.test.ts:383` pins eleven rows.
- **Landed strikes share the ledger and the cap.** `zersetzungAttemptsThisCycle` counts landed records for every
  target kind plus slipped school operations (`src/game/zersetzungResolver.ts:372-402`), so an office strike
  plus a landed school strike reach 2/2 and a third is refused from either path (`:115-124`); the cycle
  comparison reopens cleanly (`:126-136`).
- **Rival schemes are first-class Operations.** A rival strike increments both counters, satisfies a rank-4
  Operations prerequisite (`src/game/rivalSchemes.test.ts:75-90`), shows in the Chancellor dossier
  (`src/components/ImperiumWorld3DView.tsx:1322`), and a refusal is a pure no-op
  (`src/game/rivalSchemes.test.ts:155-167`).
- **Legible where target strikes are concerned.** The pre-click `Strikes this cycle: N/2` line lives beside the
  target buttons at `src/components/PolityView.tsx:3519`, `:5266`, `:5706`; the ledger labels its eight-record
  slice (`src/game/propagandaEngine.ts:235-244`).
- **The rival budget is genuinely global.** `rivalStrikeCycle` guards every rival-faction target for the whisper
  UI, the CouncilView panel and the operative Zersetzer (`src/game/propagandaEngine.ts:514-526`); the gap is
  that only the engine knows it before the click.

## Findings

| ID | Sev | Evidence (file:line or command output) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| Z-01 | P1 | `src/game/propagandaEngine.ts:172-180` ledger-only count drives the gate `:536-543` and count line `:204-215`, against the school counter `src/game/zersetzungResolver.ts:372-402`; `src/game/zersetzungSymmetricCap211.test.ts:137-149` pins the escape | One forced slip (`unit: 0.99`) then two `applyZersetzung` calls land: `attempts after slip+2 office= 3 ledger= 2` where the cap is 2, and the line still said `0/2 — 2 left`. Two slips then two office strikes → attempts 4. School refuses with “worked 3 times” | Read the shared `zersetzungAttemptsThisCycle` in the office gate and count line, replace the slip case's assertions with the refusal. Already tasked: `W2-PROG-216-01` (08-programmer F-01), `W2-RT-216-01` (01-redteam RT-216-01); 12-deus-ex-machina D-06. Not re-tasked here |
| Z-02 | P2 | `src/game/worldRites.ts:735-835` never reads `rivalStrikeCycle`; `:404-405` falls back to the nominal −9 when `applyZersetzung` refuses; guard at `src/game/propagandaEngine.ts:514-526` | After `applyZersetzung(...,'rival_faction','rumor_seeding')` → ok and `rivalStrikeCycle=1, cycle=1`, `whisperOffer(same) → status= ready, offer influenceAfter= 60, appliedDrop= 9`; `whisperOffer(other rival) → status= ready`; either click is refused by the engine. `W2-ZER-201-01` is still open | Gate `whisperOffer` on `stats.rivalStrikeCycle === campaign.cycle` directly after the disenfranchised check (`:769-774`), return `offer: null` with the engine's sentence and a new `WhisperStatus` member; add the two-rival probe as a unit case |
| Z-03 | P2 | `src/components/CouncilView.tsx:1094-1145` has no budget readout and its Apply button `:1127-1136` is never disabled; `grep -rn rivalStrikeCycle src/components` → 0 hits; `WorldRitesPanel.tsx:544-556`, `:856-926` show only the ready card; per-target lines exist only in PolityView | Before the first rival strike there is no `0/1` line and after it the Council panel lists every rival as if fresh; nothing says the ceiling is one per cycle across all rival legations and the operative path (`operativeEngine.ts:234-251`). `W2-ZER-201-02` is still open (wave-206 08-programmer's reconciliation at `:80` attributed this id to the per-target line, but wave-201 `:50` describes the rival ceiling) | On both surfaces print `Rival strikes this cycle: N/1` from the same helper that gates `whisperOffer`, disable rival Apply when spent, and say the budget is global. This is the Wave-2 task below |

**Z-01 detail (independently reproduced).** Fixture: cycle 7, office `speculator`, citizen `agent_a` (psyche
100), graduated `heir_j`. `resolveZersetzung(..., 'simple_sabotage', { unit: 0.99 })` →
`slip1 ok= true success= false attempts= 1 ledger= 0`; then
`countLine after slip1: Strikes this cycle: 0/2 — 2 left this cycle.` Then two `applyZersetzung` calls both
`ok= true` (psyche 100→90→80), `attempts after slip+2 office= 3 ledger= 2`, and the line now says
`2/2 — the next strike is refused until the next cycle.` The school then refuses:
`Aulus Testa has already been worked 3 times this cycle — the school leaves a target in peace until the next cycle.`
Two slips (`attempts= 2 ledger= 0`) followed by two office strikes give both `ok= true` and `attempts= 4`.
Cause: the office gate and the office count line call ledger-only `zersetzungOfficeStrikesThisCycle`
(`src/game/propagandaEngine.ts:172-180`), while the school counter includes slipped operations
(`src/game/zersetzungResolver.ts:372-402`). The Wave-211 answer made the school gate see office strikes but
never made the office gate see slips; `src/game/zersetzungSymmetricCap211.test.ts:137-149` asserts this
half-check as correct, so the suite is green on the defect. Fix ownership stays with the three seated tasks;
this seat only corroborates.

**Z-02 detail.** Fixture: cycle 1, `currentOfficeId: custos_umbrae`, four active rivals at 78/70/64/68
influence, 1000 DA. One `applyZersetzung(state, 'geneva_coalition', 'rival_faction', 'rumor_seeding')` →
`ok= true`, `Rumor Seeding against High Commissioner Astrid Lindholm (-9 influence).`,
`rivalStrikeCycle= 1 cycle= 1 influence= 69 disenfranchised= false`. Then
`whisperOffer(after, 'geneva_coalition')` →
`status= ready reason= offer influenceAfter= 60 appliedDrop= 9 appliedShadow= 3 appliedDA= 60`;
`whisperOffer(after, 'atlantic_hawks')` → `status= ready offer influenceAfter= 61`. Retrying either through the
engine →
`ok= false message= A rival legation was already decomposed this cycle — the legation is watching until the next cycle.`
The preview never sees the guard: `whisperOffer` has no `rivalStrikeCycle` read
(`src/game/worldRites.ts:735-835`), and its measured preview swallows the refused `applyZersetzung` call
into a nominal fallback (`:404-405`). `WhisperStatus` (`:45-52`) has no member for a spent cycle,
and the WorldRitesPanel gates only on `whisper.offer` (`src/components/WorldRitesPanel.tsx:496-502`,
`:544-556`). Net effect: the player is promised a `−9 influence · Shadow +3 · 60 DA` ready card and the
confirmation toast is simply the refusal; no state is lost, but the offer is a lie.

**Z-03 detail.** The other rival-strike surface, CouncilView's Zersetzung panel, lists every non-disenfranchised
rival (`src/components/CouncilView.tsx:1109-1114`) with no count or disabled state, then calls
`onApplyZersetzung` (`:1130`) and only shows the returned message (`:1138-1140`). Nothing in `src/components/`
reads `rivalStrikeCycle`, so the cap is invisible everywhere before the click. The per-target count line does
not cover rivals: it is wired only for agents, heirs and slaves (`src/components/PolityView.tsx:3519`, `:5266`,
`:5706`). The cap's shared scope — one strike per cycle across all rival legations and the operative Zersetzer
(`src/game/operativeEngine.ts:234-251`) — is documented in comments only
(`src/game/propagandaEngine.ts:510-513`).

## Wave-2 task

### W2-ZER-216-01 — Make the rival-strike preview honest and the once-per-cycle ceiling legible

- **Goal:** once any rival legation has been struck this cycle, `whisperOffer` stops returning a ready strike
  and both rival-strike surfaces show the one-per-cycle ceiling before the click, so the player never sees a −9
  preview the engine will refuse.
- **Files:** `src/game/worldRites.ts` (gate `whisperOffer` after the disenfranchised check at `:769-774`, extend
  `WhisperStatus` at `:45-52`, expose one shared rival-budget helper); `src/game/worldRites.test.ts`;
  `src/components/WorldRitesPanel.tsx` (gate copy `:544-556` plus its status pill map);
  `src/components/CouncilView.tsx` (readout near `:1094-1145`, disable Apply `:1127-1136`); a component test
  pinning the copy.
- **Acceptance:** cycle 1, a rival, ≥1000 DA: first `applyZersetzung(..., 'rival_faction', 'rumor_seeding')`
  succeeds; then `whisperOffer(state, struckId).status !== 'ready'`, `.offer === null`, `.reason` contains
  `A rival legation was already decomposed this cycle — the legation is watching until the next cycle.`; the
  same holds for a different active rival (the budget is global) and `applyZersetzung` still refuses both;
  setting `cycle` to 2 restores `ready`; `whisperOffer` never mutates its input. Both surfaces print `0/1`
  before and `1/1` after, and rival Apply is disabled when spent. Commands:
  `./node_modules/.bin/tsx --test src/game/worldRites.test.ts src/game/propagandaEngine.test.ts src/game/zersetzungSymmetricCap211.test.ts`,
  `npx tsc --noEmit`, then `npm test`.
- **Out of scope:** the Z-01 per-target slip accounting (`W2-PROG-216-01`, `W2-RT-216-01`); changing the
  one-per-cycle budget or its global scope; the operative Zersetzer's own UI beyond sharing the readout; browser
  proof of the mixed cap (`W2-ZER-215-01`).
- **Runner-up / next:** `W2-ZER-215-01` — browser-prove the mixed cap (one office Simple Sabotage plus one
  landed Shadow Palette strike reach 2/2 and a third is refused from both paths), per 01-redteam `RT-216-06` and
  `docs/gamedev-team/wave-215/00-synthesis.md:29`.
- **Why not the slip cap:** three seats already carry it; no other wave-216 seat names `whisperOffer` or the
  rival readout, and both are still-open Wave-201 ledger rows.

## Confidence

- **High** for Z-01 and Z-02: direct, re-runnable tsx probes against the current tree, quoted stdout above, and
  the named source lines agree; the focused suites (104 cases) and `tsc --noEmit` pass on the same tree.
- **High** for the rival-scheme answer: code path plus a passing named test
  (`src/game/rivalSchemes.test.ts:75-90`) and the no-op refusal assertion.
- **Medium** for Z-03: source reading and grep only; no component render was driven, so the precise
  copy/disabled treatment is a proposal, not a screenshot.
- **Unverified:** no browser E2E was run this wave — the mixed-cap browser proof `W2-ZER-215-01` is still
  absent, and no rendered screenshot of the Whisper/Council timing was taken. The full `npm test` fleet (other
  seats report 318/318) was not re-run by this seat; only the focused suites above. No full-campaign or
  save-normalization path was re-driven.
- **Unverified:** the exact Wave-216 synthesis is not written yet (no `00-synthesis.md` at read time), so
  dispositions above rest on the per-seat reports and ledger.

Only file written is this report; no app/tests/git changes.
