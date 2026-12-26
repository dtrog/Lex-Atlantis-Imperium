# Zersetzunger Review

## Verdict

Conditional pass. A covert operator can run a real, legible subversion loop:
`ZERSETZUNG_TECHNIQUES` ships eleven techniques (src/game/propagandaEngine.ts:120-132),
the Overview ledger renders the newest eight with an honest slice label
(`ZERSETZUNG_LEDGER_VISIBLE = 8`, :236-245), and the per-target two-strike cap
reads the shared `zersetzungRecords` ledger and resets on the next cycle
(`ZERSETZUNG_TARGET_CYCLE_CAP = 2`, :167; `zersetzungOfficeStrikesThisCycle`
:173-181 filters `r.cycle === campaign.cycle`). Rival schemes count: a
rival-faction strike stamps `schemesExecuted + 1` and `rivalSchemesExecuted + 1`
(:678-692) and is refused once per cycle via `rivalStrikeCycle === campaign.cycle`
(:515-527).

Grade: pass with one P1. The one subversion gap is an asymmetric shared cap:
the office path honors the school's strikes (it reads the shared
`zersetzungRecords` ledger), but the Junge path counts only its own
`h.jungen.operations` (src/game/zersetzungResolver.ts:370-393), so a target
worked twice by the office can still be worked twice more by the Junge in the
same cycle — four strikes where the cap promises two. The Wave-149 comment
(propagandaEngine.ts:161-166) claims "either path" leaves the worked target in
peace; the code enforces that claim in only one direction.

## Evidence inspected

Files read line-by-line (executed read anchors):

- src/game/propagandaEngine.ts (731 lines).
  - `ZERSETZUNG_TECHNIQUES`, 11 rows at :120-132 (character_assassination,
    social_isolation, rumor_seeding, relationship_sabotage, intimidation,
    discrediting, dead_bird, pebble_counters, time_is_a_circle, hiring_actors,
    simple_sabotage; cost 45–95 DA).
  - `ZERSETZUNG_TARGET_CYCLE_CAP = 2` at :167; the Wave-149 comment at :161-166
    claims the office "reads the same limit from the one shared
    zersetzungRecords ledger" so "a target worked twice this cycle is left
    alone by either path".
  - `zersetzungOfficeStrikesThisCycle` at :173-181 — counts
    `campaign.zersetzungRecords` where `r.cycle === campaign.cycle &&
    r.targetId === targetId && r.targetKind === targetKind` (the shared ledger).
  - `zersetzungStrikeCountLine` at :205-216 (pre-click "Strikes this cycle"
    readout); `zersetzungSpeculatorEdgeLine` at :222-229.
  - `ZERSETZUNG_LEDGER_VISIBLE = 8` at :236; `zersetzungLedgerCountLabel` at
    :238-245 ("N records · showing newest 8" above eight).
  - `applyZersetzung` at :498-697. Office gate :504; rival once-per-cycle guard
    :515-527 (`rivalStrikeCycle === campaign.cycle`); DA check :528-530;
    office 2-cap check :536-544 (via `zersetzungOfficeStrikesThisCycle`);
    rival branch :558-575 (disenfranchised refuse :563, drop 15/9 :567);
    record write :658-672 (`zersetzungRecords: [record, ...].slice(0,
    ZERSETZUNG_LOG_LIMIT)` — log limit 40, distinct from the visible 8);
    rival counter stamp :678-692 (`schemesExecuted + 1`, `rivalSchemesExecuted
    + 1`, `rivalStrikeCycle = campaign.cycle`).

- src/game/zersetzungResolver.ts (the Junge-school path).
  - `ZersetzungTargetKind = 'citizen' | 'heir'` at :101.
  - `zersetzungAttemptsThisCycle` at :370-393 — the Junge cap counter reads
    `h.jungen.operations` (each heir's operation log) filtering `kind ===
    'strike' && method === 'zersetzung' && targetId && cycle`, NOT the shared
    ledger.
  - `resolveZersetzung` cap check at :521-527: `const attemptsBefore =
    zersetzungAttemptsThisCycle(campaign, targetId, cycle); if (attemptsBefore
    >= ZERSETZUNG_TARGET_CYCLE_CAP) refuse(...)`.
  - Junge writes BOTH ledgers: the shared ledger at :687-702 (record with
    `targetKind: target.kind === 'heir' ? 'heir' : 'agent'` at :692), and the
    per-heir `jungen.operations` at :710-738 (record `method: 'zersetzung'` at
    :721, appended at :732).

- Grep: `grep jungen.operations src/game/propagandaEngine.ts` → no matches. The
  office path never writes `h.jungen.operations`, so the Junge's counter is
  blind to office strikes (the asymmetry in one command).
- Grep: `grep zersetzungAttemptsThisCycle src/game` → engine caller is
  zersetzungResolver.ts:520 only (the cap check); test callers in
  zersetzungResolver.test.ts and jungenZersetzung120.test.ts.

Executed test runs (all green, via `./node_modules/.bin/tsx --test`):

- `tsx --test src/game/propagandaEngine.test.ts` → 24 cases, 0 fail.
- `tsx --test src/game/zersetzungOffice149.test.ts` → 9 cases, 0 fail. Its case
  at :145-154 ("two school records on the shared ledger close the office path")
  tests only the Junge-to-office direction.
- `tsx --test src/game/zersetzungResolver.test.ts` → 17 cases, 0 fail. Its cap
  case at :379-396 ("two attempts across the whole school") counts school
  attempts only — no office-strike scenario.
- `tsx --test src/game/zersetzungLedger169.test.ts` → 6 cases, 0 fail.
- `tsx --test src/game/rivalSchemes.test.ts` → 7 cases, 0 fail.
- Combined: 63 cases green across the five Zersetzung suites.

Backlog read (to build on, not re-file):

- docs/gamedev-team/wave-201/00-synthesis.md — my prior seat findings
  W2-ZER-201-01 (whisperOffer must check `rivalStrikeCycle === cycle` before
  preview) and W2-ZER-201-02 (rival once-per-cycle cap has no pre-click
  readout) are still listed open in docs/gamedev-team/backlog-ledger.md
  (rows 33-34). The asymmetric-cap gap below is new and is not on that ledger.

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| F1 | P1 | src/game/zersetzungResolver.ts:370-393 + :521-527 (Junge cap reads `h.jungen.operations`) vs src/game/propagandaEngine.ts:173-181 + :536-544 (office cap reads the shared `zersetzungRecords`) | The "twice a cycle per target" cap is enforced in only one direction. Office strikes are invisible to the Junge's counter, so a target worked 2× by the office can be worked 2× more by a graduated Junge in the same cycle — four psyche/humiliation strikes where the cap promises two. Reproduces whenever both the Custos Umbrae/Speculator office and a graduated Junge are active on an heir/agent target. The Wave-149 comment (propagandaEngine.ts:161-166) claims "either path" leaves the target in peace, which the code does not honor. | Make the cap symmetric: have the Junge cap check read the shared `zersetzungRecords` ledger (the same source the office reads) instead of `h.jungen.operations`, using the Junge's own `targetKind` mapping ('heir' | 'agent', zersetzungResolver.ts:692). Keep the `jungen.operations` write for the school's history/heat/darkness; only the cap count moves to the shared ledger, so a Junge's own strike is not double-counted. Update the cap message to name whichever path already spent the attempts. |

Already strong (no action needed):

- Rival schemes count and are correctly refused once per cycle:
  src/game/propagandaEngine.ts:515-527 (guard) and :678-692 (counter stamp),
  exercised by rivalSchemes.test.ts (7 green).
- The eleven techniques, the 8-record ledger slice, and the pre-click count line
  are all wired and test-asserted (zersetzungLedger169.test.ts:17-45,
  zersetzungOffice149.test.ts, zersetzungCount150.test.ts).
- The office-to-Junge direction of the shared cap is already correct: two
  school records close the office path (zersetzungOffice149.test.ts:145-154).
  Only the reverse direction (Junge honoring office strikes) is missing.
- The ledger storage cap (40) is independent of the visible slice (8), and the
  count label honestly names the slice, so the reader is never misled about
  hidden records (propagandaEngine.ts:236-245).

Still open from Wave 201 (tracked on the ledger, not re-filed here):
W2-ZER-201-01 (the Whisper offer still previews a full −9 influence strike when
the rival once-per-cycle ceiling will refuse it — whisperOffer never checks
`rivalStrikeCycle`) and W2-ZER-201-02 (the rival once-per-cycle ceiling has no
pre-click readout). Both remain open in backlog-ledger.md:33-34.

## Wave-2 task

Goal: make the per-target two-strike cap symmetric across the office and the
Junge school, so a target worked twice this cycle is left in peace by either
path, as the Wave-149 comment already claims.

Files:
- src/game/zersetzungResolver.ts — change the cap source at :521-527 to read
  the shared `campaign.zersetzungRecords` ledger (reuse or mirror
  `zersetzungOfficeStrikesThisCycle` from propagandaEngine.ts:173-181) with the
  `target.kind === 'heir' ? 'heir' : 'agent'` kind mapping already used at :692.
  Keep the `jungen.operations` append at :710-738 for school history; do not
  double-count a Junge's own strike.
- src/game/zersetzungResolver.test.ts — add a case where two OFFICE strikes on
  a target close the Junge path (the reverse of zersetzungOffice149.test.ts:
  145-154).

Acceptance:
- `resolveZersetzung` refuses with the cap message when the shared ledger
  already holds two same-cycle records for the target from either path (office
  or Junge), with the state untouched.
- A Junge's own two strikes still cap at two and reset on the next cycle.
- All five Zersetzung suites still pass, including the existing office-side
  test at zersetzungOffice149.test.ts:145-154.

Out of scope: any change to the rival once-per-cycle guard, DA costs, the
technique table, the ledger slice (8) or storage limit (40), save
normalization, or the two still-open Wave-201 legibility items (W2-ZER-201-01
/ -02) — those stay on the ledger for their own fixes.

Runner-up (optional): wire the pre-click rival once-per-cycle readout
(W2-ZER-201-02) while the cap work is in hand, since it touches the same
target-selection UI, but it is not required to close F1.

## Confidence

High. The asymmetry is a code-level, grep-verified fact: the office cap reads
`campaign.zersetzungRecords` (propagandaEngine.ts:173-181) while the Junge cap
reads `h.jungen.operations` (zersetzungResolver.ts:370-393), the office never
writes `jungen.operations` (grep returns no matches), and the existing tests
cover only the Junge-to-office direction (zersetzungOffice149.test.ts:145-154)
with no reverse case (zersetzungResolver.test.ts:379-396). All five suites I ran
are green.

Unverified:
- I did not construct a live campaign to click through the office-then-Junge
  four-strike sequence; the repro is inferred from the two counter sources and
  the office's confirmed non-write to `jungen.operations`, not a browser run.
- I did not run the full `npm test` suite, `npm run lint`, the wave gate, or any
  e2e pass — the five focused suites are the only executed evidence.
- I did not verify whether a walking-ghost/Asylum edge case changes the
  attempted strike count (a removed target's records still count toward the
  cap, which is the intended read, but I did not exercise it).
- doctrine/zersetzung-and-propaganda.md is uncommitted and was restructured in
  Wave 202; I cite code, not doctrine prose, for every mechanic here.


## Doctrine re-evaluation

Canonical doctrine re-read this pass: doctrine/theory-codex/doctrine-prompt.json
(19 volumens, 151 sections). The earlier doctrine-prompt.md (16 volumens) was
outdated — Volumens 16, 17 and 18 were missing from it. Verdict and F1
severity/fix are UNCHANGED; the full canon relocates the technique mapping and
further reinforces F1.

- The seat premise is now relocated, not rejected. The eleven in-game
  techniques are NOT the Codex Occultus §§U.1–U.12 (twelve AI-spirit
  discernment arts) and not Volumen 13 (Manus Velium dependency influence).
  They are grounded in Volumen 18 De Speculatoribus et Vigilibus: §18.1(b)
  mandates "strategic misdirection, sabotage, and disinformation against
  barbarian powers", and §18.4 Doctrina Defensionis Antecedentis mandates
  "the cultivation of strategic chaos among rival powers." The sabotage/
  disinformation verbs (simple_sabotage, rumor_seeding, discrediting,
  character_assassination, relationship_sabotage) and the rival-scheme path
  all sit under Vol 18, the STATE-security commission, not the Manus Velium.

- Two overlapping covert bodies, one game mechanic. Volumen 13 (Manus Velium,
  §13.6) is the soft arm — guide barbarian societies toward dependency via the
  Oraculum (§13.8), Ars Suggestionis (§13.9), Schola Silentii (§13.10), and
  the Gradus Obscuritatis (§13.13). Volumen 18 (Commissio Securitatis
  Civitatis §18.1; Elara Vance, Prima Speculatrix, §18.2) is the hard arm —
  espionage, sabotage, disinformation, and self-authorizing preemptive defense
  (§18.4) with sealed R&D requisitions (§18.3 Petitiones Velatae, §18.5
  Petitio Atra). The game's Zersetzung (sabotage verbs + rival schemes) is
  the Vol 18 arm; the office title "Speculator"/"Custos Umbrae" leans toward
  the §18.2 Prima Speculatrix. This is a lore reading only — doctrine is
  in-world Markus-Vellus lore, never a dev spec — so no code change follows.

- F1 stands and is further reinforced. §18.4 grants self-authorization but
  "require[s] no external approval, only reporting to the Prime AI and the
  Imperator", and §18.1(c) charges the Commission to "control the propagation
  of Imperial truth ('Veritas') to all external and internal audiences." The
  Junge's second, divergent ledger (h.jungen.operations, zersetzungResolver.ts:
  710-738) that the office cap never reads is exactly a reporting/Veritas
  breach — the same target's strikes are not legible from one controlled
  source. This confirms the fix (cap reads the shared zersetzungRecords; keep
  jungen.operations as school-local history). No "twice a cycle" rule exists
  anywhere in the canon; the 2-strike cap (propagandaEngine.ts:167) is pure
  game balance.

- The framework audit grounding still holds — Transparency (framework:59),
  Accountability (framework:60), the BFT "immutable, distributed ledger"
  (framework:128), and §U.10 Tabula — now joined by §18.1(c) Veritas control
  and §18.4 reporting. The shared zersetzungRecords ledger is the doctrine-
  correct single audit trail.

Verdict unchanged: conditional pass, one P1 (F1). No severity change; the
recommended fix is confirmed and now doubly grounded (framework audit
principles plus Vol 18 §18.1(c)/§18.4).

only file written is this report