# Wave 91 — Redteam + Testing Review

*Seat 01 · read-only red-team of the Mädchen first-blood path and the Wave 88–90 arena / trial / ascetic changes.*

- **HEAD read:** `38179203d3f20be6d6b57b0c241f13b90b62723a`, read 2026-12-24 00:56–01:06 +01:00.
- **Working tree at read:** only peers' uncommitted wave edits (`.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/README.md`, `scripts/gamedev-wave.mjs`, `src/game/gamedevWaveGate.test.ts`, new `docs/gamedev-team/wave-91/`). None were touched by this seat.
- **Scope:** user reports (1) first blood crashes from the Domus or the arena, (3) Mädchen missions always disabled; root-cause both, then red-team Wave 88–90 (`arenaTrial.ts`, `actaDiurna.ts`, `asceticEngine.ts`, combat/arena flows). No broad test-suite audit (seat 08 owns it).

## Verdict

**No P0 reproduced. Two P1s: the Thumb lies on a first-blood victory, and the "always disabled" Mädchen missions hide their reason. The reported crash did not reproduce from either launch surface at this HEAD.**

- **Crash, user report (1): not reproduced.**
  First blood completed from the Domus, from the arena card, and through the arena-supplied orphan fallback —
  three real-browser runs plus Node engine probes — with no thrown exception, no console error and no failed
  assertion. Both launch surfaces land on the same clean path: `victory` → first blood sealed (22 bloodlust,
  cycle recorded) → she is still not Elite. Details in the Evidence table and RT-03.
- **Disabled missions, user report (3): confirmed as a UI-truth defect (RT-02).**
  The three `madchen-op-*` buttons are hard-disabled by the Elite gate, their refusal lives only in a `title=`
  tooltip, and a girl who is not yet Elite has no mission here at all — only the separately styled "To the sand"
  CTA. A player reads that as "always disabled".
- **P1 truth bug found while reproducing (RT-01).**
  On a first-blood victory, **spare** and **humiliate** both delete the Unterkind from the orphanage, queue a
  corpse for the Libitinarius and write "her first kill — … died on the sand", while the verdict card promises
  "No blood is spilled" and "the fallen opponent lives".
- **Wave 88–90 red-team.**
  The arena trial ledger is internally sound (one completion latch, pending-only launch, `slay` refused);
  the ascetic engine has two P2 rule gaps (RT-07, RT-08). No P0 in `arenaTrial.ts`, `actaDiurna.ts` or `asceticEngine.ts`.
- **Not P0.** The official arena E2E later hit a CDP `Runtime.evaluate` timeout after the sabotage click, not at
  first blood (see Evidence). That is the harness flake its own header and `LEARNINGS.md:252` already record.

## Evidence inspected

- **Source read at HEAD 3817920:**
  - `src/App.tsx:1140–1260` (`launchCombatMission`), `:1290–1446` (`launchSpectatorBout`),
    `:2003–2019` (`handleSkipArenaTrial`), `:2157–2171` (`handleSpectacleVerdict`),
    `:3685–3689` (Mädchen callbacks), `:4220` (`onLaunchArenaTrial`).
  - `src/game/madchenBloodRites.ts` (whole file), `src/game/madchenEngine.ts:120–220`
    (`stepMadchenTraining`, `graduateMadchenIfReady`), `src/game/madchenOperations.ts` (whole file),
    `src/game/arenaTrial.ts` (whole file), `src/game/asceticEngine.ts:1–219`,
    `src/game/actionGating.ts:164–197`, `src/game/spectacleInterventions.ts:792–900`.
  - `src/game/strategyEngine.ts:3796–3915` (`applyCombatOutcomeBase`: trial + Mädchen branches),
    `src/game/combatEngine.ts:1002–1040`, `:1610–1642`.
  - `src/components/MadchenOperationsPanel.tsx:1–182`, `src/components/PolityView.tsx:4783–4786`,
    `:6200–6325`, `src/components/CombatArena3D.tsx:6820–6875`, `src/components/ImperiumWorld3DView.tsx:9025`,
    `src/game/arenaFinisher.ts` (finisher styles), `src/game/arenaShow.ts` (`startArenaShow`, `advanceArenaShow`).
  - Docs: `docs/madchen-blood-rites.md:8–40`, `docs/madchen-first-blood-to-knife.md:1–67`.
  - Tests read: `src/game/madchenBloodRites.test.ts`, `src/game/madchenOperations.test.ts`,
    `src/game/madchenEngine.test.ts`, `tests/e2e/madchen-arena-gameplay.mjs`, `tests/e2e/madchen-blood-rites.mjs`.

- **Browser evidence — AppDriver + headless Chrome; helper scripts live under `/tmp/w91/`, no workspace writes outside this report:**

  | Run | Surface / seed | Result |
  | --- | --- | --- |
  | `MADCHEN_E2E_SKIP_SHOTS=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/madchen-arena-gameplay.mjs` | Arena card; legacy `graduated:true` seed | Passed click → `data-arena-theatre="true"` → victory → verdict → conclude; asserted `firstBloodCycle 1`, `bloodlust 22`. Later failed at the **post-sabotage bombing** click: `CDP call timed out after 120000ms: Runtime.evaluate` (`tests/e2e/cdp-client.mjs:305`), EXIT 1. |
  | `node /tmp/w91/domus-first-blood.mjs` | Domus (`Polity → lineage`) → click `madchen-blood-rite-enter-heir_e2e_lyra`; non-graduated, 4 drills, 6 male + 1 female Unterkind (female first in roster) | Bill "Lyra Corvus vs Corrupted Brother" (female skipped) → victory at 14359 ms → `slay` → settled `{bloodlust:22, firstBloodCycle:1, rites:{completed:1,fatalities:1,humiliations:0}, graduated:false, dinarii:1334}`; `getErrors()` = `{"consoleErrors":[],"exceptions":[]}`. EXIT 0. |
  | `node /tmp/w91/arena-fallback.mjs` | Arena tab → `arena-bout-unterkind`; non-graduated, `unterkind: []` | Card title "… faces Unterkind Orphan, the Ludi's male" → bill "Lyra Corvus vs Unterkind Orphan" → victory at 14374 ms → `slay` → same settled state `{bloodlust:22, firstBloodCycle:1, completed:1, graduated:false}`; errors empty. EXIT 0. |

- **Node probes (`/tmp/w91/repro2.ts`, `/tmp/w91/spare_probe.ts`, run with `tsx`, read-only imports):**
  - All four verdicts (`slay`, `humiliate`, `spare`, `undefined`) × both victim sources never throw; 208 show steps to victory.
  - `gradeBout` before a Thumb: 36 (damnatio). After slay 46 (mediocre), humiliate 49, spare 35, undefined 36.
- **Not run (by design):**
  - full `npm test` and the broad E2E suite — seat 08 owns the test-suite audit;
  - the six-bout `tests/e2e/madchen-blood-rites.mjs` — it writes `.e2e-madchen-rites-handoff.json` into the workspace; its fixtures were re-checked statically and its first bout was reproduced by the Domus probe above.

## Findings

| ID | Sev | Evidence (file:line / command) | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| RT-01 | P1 | `strategyEngine.ts:3855,3861–3882` run on any Mädchen victory without reading the Thumb; `spectacleInterventions.ts:836–870` says the fallen lives | Spare/humiliate (and no Thumb) first blood → boy removed, remains queued, "her first kill — died on the sand", First Blood sealed | Gate roster removal, remains and kill-deed on `spectacleVerdict === 'slay'`; keep First Blood sealing on victory |
| RT-02 | P1 | `MadchenOperationsPanel.tsx:156–176` (`disabled={!ready.ok}`, reason only in `title`), `:88–103` (CTA), `madchenOperations.ts:181–205` (Elite gate) | Fresh girl: all 3 op buttons disabled, reason hover-only; after 1 real blood still disabled until Elite; "always disabled" is the fair reading | Inline refusal line + `aria-describedby`; show "next rite" requirements next to the disabled row; label or hide Elite-locked buttons |
| RT-03 | Info | Browser table above; `cdp.getErrors()` empty after both runs | Crash not reproduced from either surface; no stack, no heap, no console error. Only failure is the post-sabotage CDP timeout (2 clicks past first blood) | No code fix from here; ask for browser/build/GPU-death signature and whether a clean save also crashes |
| RT-04 | P2 | `madchenBloodRites.ts` `madchenBloodRiteRecord` (`legacyElite ? 4 : 0`); E2E printed "MÄDCHEN · ELITE ✓ … 1. FIRST BLOOD Sealed" at bloodlust 22 | Pre-rites Elite reports 4/4 sealed with an empty ledger; QA cannot tell earned from grandfathered | Expose a legacy flag/chip; seed real `bloodRites` when an E2E claims to prove the ladder |
| RT-05 | P2 | `madchenOperations.ts:113` — `firstBlood = firstBloodCycle === undefined && options?.firstBloodEligible !== false` | Default is **grant**: a caller omitting options opens first blood on any win | Require `options?.firstBloodEligible === true`; update unit callers accordingly |
| RT-06 | P2 | `strategyEngine.ts:3799–3805` — trial early return; ledger is written in `spectacleInterventions.ts:845–848` | Trial's post-combat outcome is discarded: no wounds, XP, kill credit or purse reach the campaign | Centralise the ledger writer or run the shared status/XP pass first if intended; add a unit test pinning the behaviour |
| RT-07 | P2 | `asceticEngine.ts` Empty Cup arm checks `lastPlayerDoseCycle` only when keeping; `viceEngine.ts:496–498`, `spectacleInterventions.ts:247–248` only stamp it; `normalizeAsceticVow` does not clamp `lastCycle` | Keep the vow, then dose the same cycle: streak and +5 Auctoritas stay banked; future `lastCycle` could block observances | Break/refuse on a dose while the vow is kept; clamp `lastCycle ≤ campaign.cycle`; test keep-then-dose |
| RT-08 | P2 | `asceticEngine.ts:190–196` — `earnsTitle = streak === ASCETIC_TITLE_STREAK` pays 25 DA + 2 Ethics on every reach of 3 | "One-time" reward repeats after any broken streak: 3-cycle triangle costs 40 DA, refunds 25 DA and pays +16 Auctoritas +2 Ethics each round | Latch the title reward (`titleAwarded`) or scale it after the first title; test the second completion |

### RT-01 · P1 — Spare and humiliate still kill, and the settlement claims a first kill

- **Repro:** `/tmp/w91/spare_probe.ts` — non-graduated "Sexta Vex", one male Unterkind "Branded Boy".
- **Verdict step:** `spectacleVerdict('spare')` succeeds with "The thumbs turn up — the mob respects mercy, and
  the court is quieter for it." `humiliate` says "No blood is spilled".
- **Settlement step:** `applyCombatOutcome` then gives `firstBloodCycle 1`, `bloodlust 22`,
  `rites {completed:1, fatalities:0, humiliations:0}` for spare — and **also**
  - `unterkind.length === 0` (`strategyEngine.ts:3855` filter),
  - one remains `{name:'Branded Boy', kind:'other', cause:"the Mädchen's first kill on the sand", cycle:1, location:'the marble'}` (`:3862–3866`),
  - deed `execution: Sexta Vex took her first kill — Branded Boy died on the sand.` (`:3868–3873`),
  - briefing "…took her first kill — Branded Boy lies on the sand. First Blood is sealed."
- **Humiliate** is identical plus `humiliations:1`, while the card promised mercy ("the fallen opponent lives",
  `spectacleInterventions.ts:836–870`). **No Thumb at all** (`undefined`, allowed because `combat-conclude` is not
  locked for `gladiator_games`) kills him too.
- **Why it was missed:** `madchenBloodRites.test.ts:126–128` only asserts the ledger functions ("a spare neither
  adds a fatality nor a humiliation") — never the roster, remains or deed from the settlement.
- **Fix:** the lethal triple is gated on `outcome.spectacleVerdict === 'slay'`. For spare, humiliate and undefined,
  keep the boy on the roll, queue no remains, use "defeated / yields" wording, keep `fatalities` slay-only and
  `humiliations` humiliate-only. Keep sealing First Blood on any victory (`docs/madchen-blood-rites.md:19`: "a spare
  … is a victory but no fatality or humiliation tick").

### RT-02 · P1 — "Mädchen missions are always disabled" is the UI's fault

- **What a fresh girl sees:** Domus card "Lyra Corvus Bloods 0/4 · Drills 4/4 NEXT: FIRST BLOOD", then three
  buttons — "Sabotage · 45 DA · 15 bloodlust", "Bombing · 90 DA · 25 bloodlust", "Assassination · 150 DA · 40
  bloodlust" — all `disabled`, with the reason only in `title`. The one enabled verb is
  "To the sand · win First Blood" in a different, gold-styled block.
- **Measured states:**
  - before first blood: all three ops disabled (op probe, Domus browser run);
  - after a real first blood (non-graduated, bloodlust 22): still all three disabled (Elite gate first in `madchenOperationReadiness`);
  - Elite at 22: sabotage enabled; bombing and assassination disabled with hover-only "Bombing needs 25 bloodlust (has 22). Win more arena bouts to feed the ledger." (official arena E2E after seeding `graduated:true`).
- **Fix:** a visible refusal line per girl (or under the row), `aria-describedby` / `aria-disabled` on the disabled
  buttons, a "Next rite: Second Blood — 0/1 slay · 0/1 humiliation · 22/30 bloodlust" requirement line, and either a
  "Unlocks at Elite" label or hiding the three ops behind "Elite at 4 bloods — N/4 sealed".

### RT-03 · Info — The crash did not reproduce; what was tried and what would settle it

- **Tried:** arena card launch (official E2E, graduated seed), Domus `madchen-blood-rite-enter-*` (non-graduated,
  mixed orphanage with the female first), arena card with `unterkind: []` (arena-supplied "Unterkind Orphan"),
  plus a Node matrix of all four verdicts × both victim sources. No `pageerror`, no exception, no engine throw.
- **What would end the ambiguity:** browser/version, whether the tab or GPU process died (not a JS error), the
  build hash the player ran, whether the save predates Wave 88, and whether non-Mädchen arena bouts crash too.
- **Lead, not finding:** `tests/e2e/madchen-blood-rites.mjs`'s own header records that this Mac's hardware GPU kills
  the browser GPU channel in the harness when a second WebGL arena is present ("GPU state invalid after
  WaitForGetOffsetInRange"). The Mädchen bout is also the only one loading `heir_female` with a halberd rig
  (`CombatArena3D.tsx:600–627, 746`). Headless Chrome cannot exercise that path.
- **Do not misattribute:** the official E2E's `Runtime.evaluate` timeout came after the sabotage click and after
  the first-blood assertions had passed; `LEARNINGS.md:252` lists this script as CDP-flaky under load.

### RT-04 — RT-08 in one paragraph each

- **RT-04 (P2) — Legacy Elite shows four sealed bloods.** `madchenBloodRiteRecord` sets `completed` to at least 4
  for any `graduated: true` heir, so the public arena E2E printed "Bloods 4/4 · Drills 4/4 MÄDCHEN · ELITE ✓ …
  1. FIRST BLOOD Sealed" next to "○ Bloodlust 22/30" with an empty `bloodRites` ledger. Grandfathering is intended
  (`docs/madchen-blood-rites.md:19`), but an unearned Elite currently looks exactly like an earned one.
- **RT-05 (P2) — First-blood eligibility defaults open.** `madchenOperations.ts:113` grants first blood unless the
  caller passes `firstBloodEligible: false`; only `strategyEngine.ts:3879` passes it. Flip the default to refuse
  (`=== true`) so a future caller cannot mint a first blood by omission.
- **RT-06 (P2) — The trial settlement path is invisible.** `strategyEngine.ts:3799–3805` early-returns for
  `arena_trial`, so wounds/XP/kill credit/purse are discarded and victory settles like defeat except for the
  ledger, which is written earlier in `spectacleVerdict` (`spectacleInterventions.ts:845–848`). If that is the
  design, say so in one line and pin it with a test; if not, run the shared status/XP pass before returning.
- **RT-07 (P2) — Empty Cup is only checked when kept.** Keeping the vow checks `lastPlayerDoseCycle !==
  campaign.cycle`; a dose afterwards (via `viceEngine.ts:496–498` or arena wine via
  `spectacleInterventions.ts:247–248`) neither clears nor breaks the banked streak/+5. `normalizeAsceticVow` also
  does not clamp `lastCycle` to `campaign.cycle`, so a future stamp could block observances.
- **RT-08 (P2) — The ascetic "one-time" reward repeats.** `asceticEngine.ts:190–196` pays 25 DA + 2 Ethics every
  time a live streak reaches 3, after any break. Alms 30 DA → Empty Cup 0 → Cold Lamp 10 costs 40 DA for +16
  Auctoritas; the 25 DA refund plus +2 Ethics can be farmed by skipping a cycle and repeating. Latch it or scale
  it after the first title.

## Wave-2 task

**W2-RED-91-01 — Make the first-blood Thumb truthful: spare and humiliate must not kill the Unterkind.**

- **Goal.** After a victorious Mädchen first-blood bout, only a `slay` Thumb may remove the male Unterkind from
  `campaign.unterkind`, queue him for the Libitinarius, or write the "first kill — died on the sand" deed and
  briefing. A `spare`, a `humiliate` and a conclusion with no Thumb leave the boy on the orphanage roll with no
  remains; First Blood still seals on the victory (per `docs/madchen-blood-rites.md:19`); `humiliations` increments
  only for `humiliate`, `fatalities` only for `slay`. The verdict-card text ("No blood is spilled", "the fallen
  opponent lives") becomes true.
- **Files.**
  - `src/game/strategyEngine.ts` — Mädchen victory branch in `applyCombatOutcomeBase`, `:3833–3882`.
  - `src/game/madchenBloodRites.test.ts` — new settlement-level tests.
  - Read-only companion for helpers if needed: `src/game/madchenBloodRites.ts`. Do not touch
    `spectacleInterventions.ts` verdict copy in this task.
- **Acceptance.**
  - New unit test in `src/game/madchenBloodRites.test.ts` on the real settlement: for a non-graduated enrolled
    heir with one male Unterkind, a victory with `spectacleVerdict: 'spare'` and with `'humiliate'` leaves
    `campaign.unterkind` unchanged and `campaign.remains` empty, records no `execution` deed, keeps
    `firstBloodCycle === 1`, and gives `rites.fatalities === 0` with `rites.humiliations` `0` / `1` respectively.
  - Same fixture with `'slay'`: the boy is removed, one remains is queued, the execution deed is recorded,
    `fatalities === 1`. An undefined verdict behaves like spare.
  - `./node_modules/.bin/tsx --test src/game/madchenBloodRites.test.ts src/game/madchenOperations.test.ts src/game/madchenEngine.test.ts` — all pass; then `npm test` — seat 08's baseline count plus the new tests, zero failures.
  - Report a grep check: "first kill" / "died on the sand" are unreachable for spare/humiliate.
- **Out of scope.** The E2E case `'spare'` in `tests/e2e/madchen-blood-rites.mjs` (no runner needed); any rework of
  the four-blood thresholds or of `recordMadchenArenaVictory` (RT-05 is a separate change); the disabled-button copy
  (RT-02); animations; docs prose beyond a one-line `docs/madchen-blood-rites.md` note if the lead wants it.
- **Runner-up.** RT-02 — inline refusal text + `aria-describedby` on the three disabled op buttons and a visible
  "next rite" requirement line in the same row (cheap, directly answers user report 3). Not chosen because seat
  03/10 already cover the disabled-button surface, whereas RT-01 needs engine work and has no other owner.

## Confidence

- **High.**
  - RT-01 — measured end-to-end from `applyCombatOutcome` with the exact campaign shape a first blood produces, and
    contradicted line-for-line by the verdict copy comments.
  - RT-02 — the DOM attribute and the readiness gate are read directly, and the browser probe observed the
    disabled state before first blood.
  - RT-03 — three clean browser runs plus the Node matrix, with the one flaky E2E failure located two clicks after
    the first-blood assertions.
- **Medium.**
  - RT-05 and RT-06 — code-read findings; the default/early-return behaviour is certain, the practical reach of
    RT-05 depends on future callers and of RT-06 on whether trials were meant to carry wounds or XP.
  - RT-07 and RT-08 — the rule gaps follow from reading the whole ascetic engine and its two `lastPlayerDoseCycle`
    writers; no UI probe was run for the Codex vow card.
- **Unverified.**
  - The player's crash (see RT-03); the hardware-GPU / WebGL-channel hypothesis is not testable in headless Chrome.
  - The official arena E2E's post-sabotage CDP timeout was not re-run (load-dependent flake per `LEARNINGS.md:252`).
  - The full `npm test` count and the six-bout E2E were not re-run by this seat.
  - No browser console exceptions or stacks existed to attach beyond the single timeout stack quoted above.

Only file written is this report. No app/tests/git changes.
